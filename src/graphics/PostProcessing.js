import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

import { QUALITY_PRESETS } from './Renderer.js?v=4.1';
import { AtelierFilmOutputShader } from './Shaders.js?v=4.1';

/**
 * Single fused pass combining Obsidian Atelier film polish (velocity chromatic aberration,
 * shadow/highlight balance, cinematic vignette, display-space anti-banding dither)
 * directly with Three.js native AgX/ACES tone mapping & sRGB transfer.
 */
class AtelierFilmOutputPass extends Pass {
  constructor() {
    super();
    this.uniforms = THREE.UniformsUtils.clone(AtelierFilmOutputShader.uniforms);
    this.material = new THREE.RawShaderMaterial({
      name: AtelierFilmOutputShader.name,
      uniforms: this.uniforms,
      vertexShader: AtelierFilmOutputShader.vertexShader,
      fragmentShader: AtelierFilmOutputShader.fragmentShader
    });
    this.fsQuad = new FullScreenQuad(this.material);
    this._outputColorSpace = null;
    this._toneMapping = null;
  }

  render(renderer, writeBuffer, readBuffer) {
    this.uniforms.tDiffuse.value = readBuffer.texture;
    this.uniforms.toneMappingExposure.value = renderer.toneMappingExposure;

    if (
      this._outputColorSpace !== renderer.outputColorSpace ||
      this._toneMapping !== renderer.toneMapping
    ) {
      this._outputColorSpace = renderer.outputColorSpace;
      this._toneMapping = renderer.toneMapping;

      this.material.defines = {};
      if (THREE.ColorManagement.getTransfer(this._outputColorSpace) === THREE.SRGBTransfer) {
        this.material.defines.SRGB_TRANSFER = '';
      }

      if (this._toneMapping === THREE.LinearToneMapping) this.material.defines.LINEAR_TONE_MAPPING = '';
      else if (this._toneMapping === THREE.ReinhardToneMapping) this.material.defines.REINHARD_TONE_MAPPING = '';
      else if (this._toneMapping === THREE.CineonToneMapping) this.material.defines.CINEON_TONE_MAPPING = '';
      else if (this._toneMapping === THREE.ACESFilmicToneMapping) this.material.defines.ACES_FILMIC_TONE_MAPPING = '';
      else if (this._toneMapping === THREE.AgXToneMapping) this.material.defines.AGX_TONE_MAPPING = '';
      else if (this._toneMapping === THREE.NeutralToneMapping) this.material.defines.NEUTRAL_TONE_MAPPING = '';

      this.material.needsUpdate = true;
    }

    if (this.renderToScreen === true) {
      renderer.setRenderTarget(null);
      this.fsQuad.render(renderer);
    } else {
      renderer.setRenderTarget(writeBuffer);
      if (this.clear) {
        renderer.clear(renderer.autoClearColor, renderer.autoClearDepth, renderer.autoClearStencil);
      }
      this.fsQuad.render(renderer);
    }
  }

  dispose() {
    this.material.dispose();
    this.fsQuad.dispose();
  }
}

export class AtelierPostProcessing {
  constructor(atelierRenderer, scene, camera, initialQuality = 'ultra') {
    this.atelierRenderer = atelierRenderer.renderer ? atelierRenderer : null;
    this.renderer = atelierRenderer.renderer || atelierRenderer;
    this.scene = scene;
    this.camera = camera;
    this.quality = QUALITY_PRESETS[initialQuality] ? initialQuality : 'ultra';

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.useComposer = true;
    this.filmEnabled = true;
    this._currentSamples = -1;
    this._smoothChromatic = 0.0005;
    this.lastSceneStats = { drawCalls: 0, triangles: 0 };

    this.composer = null;
    this.renderPass = null;
    this.bloomPass = null;
    this.filmOutputPass = null;
    this.filmPass = null; // compatibility alias

    this._buildComposer(QUALITY_PRESETS[this.quality]);
    this.setQuality(this.quality);
  }

  _buildComposer(preset) {
    this._disposeComposer();

    const isWebGL2 = Boolean(this.renderer.capabilities.isWebGL2);
    const maxSamples = this.renderer.capabilities.maxSamples || 0;
    const samples = isWebGL2 ? Math.min(preset.msaaSamples || 0, maxSamples) : 0;
    this._currentSamples = samples;

    const dpr = this.renderer.getPixelRatio();
    const rt = new THREE.WebGLRenderTarget(
      this.width,
      this.height,
      {
        type: THREE.HalfFloatType,
        samples
      }
    );

    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.setPixelRatio(dpr);

    this.renderPass = new RenderPass(this.scene, this.camera);
    const origRenderPass = this.renderPass.render.bind(this.renderPass);
    this.renderPass.render = (renderer, writeBuffer, readBuffer, deltaTime, maskActive) => {
      origRenderPass(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
      const r = renderer.info.render;
      this.lastSceneStats.drawCalls = r.calls;
      this.lastSceneStats.triangles = r.triangles;
      if (this.atelierRenderer && this.atelierRenderer.setCapturedSceneStats) {
        this.atelierRenderer.setCapturedSceneStats(r.calls, r.triangles);
      }
    };

    // Half-resolution UnrealBloomPass (-75% Gaussian blur pixel fill, identical soft glow!)
    const halfW = Math.max(32, Math.floor(this.width * 0.5));
    const halfH = Math.max(32, Math.floor(this.height * 0.5));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(halfW, halfH),
      preset.bloomStrength,
      preset.bloomRadius,
      preset.bloomThreshold
    );

    // Ensure composer.setSize(w*dpr, h*dpr) ALWAYS sizes bloom mip chain at 0.5x resolution
    const origBloomSetSize = this.bloomPass.setSize.bind(this.bloomPass);
    this.bloomPass.setSize = (w, h) => {
      const bw = Math.max(32, Math.floor(w * 0.5));
      const bh = Math.max(32, Math.floor(h * 0.5));
      this.bloomPass.resolution.set(bw, bh);
      origBloomSetSize(bw, bh);
    };

    // NaN / Infinity armor before bloom mip chain so a stray non-finite texel can never poison bloom
    if (this.bloomPass.materialHighPassFilter && this.bloomPass.materialHighPassFilter.fragmentShader) {
      this.bloomPass.materialHighPassFilter.fragmentShader =
        this.bloomPass.materialHighPassFilter.fragmentShader.replace(
          'vec4 texel = texture2D( tDiffuse, vUv );',
          `vec4 texel = texture2D( tDiffuse, vUv );
          texel.r = (texel.r >= 0.0 && texel.r < 65000.0) ? min(texel.r, 12.0) : 0.0;
          texel.g = (texel.g >= 0.0 && texel.g < 65000.0) ? min(texel.g, 12.0) : 0.0;
          texel.b = (texel.b >= 0.0 && texel.b < 65000.0) ? min(texel.b, 12.0) : 0.0;`
        );
      this.bloomPass.materialHighPassFilter.needsUpdate = true;
    }

    // Fused Film Polish + AgX Tone Mapping + sRGB Output Pass (eliminates 1 full-screen HDR pass!)
    this.filmOutputPass = new AtelierFilmOutputPass();
    this.filmPass = this.filmOutputPass;

    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.filmOutputPass);

    // Sync exact dimensions across render targets and half-res bloom mip chain
    this.composer.setSize(this.width, this.height);
  }

  _disposeComposer() {
    if (!this.composer) return;
    if (this.bloomPass && this.bloomPass.dispose) this.bloomPass.dispose();
    if (this.filmOutputPass && this.filmOutputPass.dispose) this.filmOutputPass.dispose();
    this.composer.dispose();
    this.composer = null;
    this.bloomPass = null;
    this.filmOutputPass = null;
    this.filmPass = null;
  }

  setQuality(tier) {
    const preset = QUALITY_PRESETS[tier] || QUALITY_PRESETS.ultra;
    this.quality = preset.id;
    this.useComposer = Boolean(preset.bloom || preset.filmPass);
    this.filmEnabled = Boolean(preset.filmPass);

    if (!this.useComposer) {
      return preset;
    }

    const isWebGL2 = Boolean(this.renderer.capabilities.isWebGL2);
    const maxSamples = this.renderer.capabilities.maxSamples || 0;
    const targetSamples = isWebGL2 ? Math.min(preset.msaaSamples || 0, maxSamples) : 0;

    if (!this.composer || this._currentSamples !== targetSamples) {
      this._buildComposer(preset);
    }

    this.bloomPass.enabled = preset.bloom;
    this.bloomPass.strength = preset.bloomStrength;
    this.bloomPass.radius = preset.bloomRadius;
    this.bloomPass.threshold = preset.bloomThreshold;

    if (this.filmOutputPass) {
      this.filmOutputPass.enabled = true;
      this.filmOutputPass.uniforms.uFilmEnabled.value = this.filmEnabled ? 1.0 : 0.0;
    }
    this.resize(this.width, this.height);
    return preset;
  }

  resize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    if (!this.composer) return;
    const dpr = this.renderer.getPixelRatio();
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(this.width, this.height);
  }

  render(dt, elapsed = 0, playerSpeed = 0) {
    if (!this.useComposer || !this.composer) {
      if (this.atelierRenderer && this.atelierRenderer.clearCapturedSceneStats) {
        this.atelierRenderer.clearCapturedSceneStats();
      }
      this.renderer.render(this.scene, this.camera);
      this.lastSceneStats.drawCalls = this.renderer.info.render.calls;
      this.lastSceneStats.triangles = this.renderer.info.render.triangles;
      return;
    }

    if (this.filmOutputPass && this.filmEnabled) {
      this.filmOutputPass.uniforms.uTime.value = elapsed;
      const targetChroma = 0.00048 + THREE.MathUtils.clamp(playerSpeed / 7.0, 0, 1) * 0.00185;
      this._smoothChromatic = THREE.MathUtils.lerp(
        this._smoothChromatic,
        targetChroma,
        Math.min(1, (dt || 0.016) * 6.5)
      );
      this.filmOutputPass.uniforms.uChromatic.value = this._smoothChromatic;
    }

    this.composer.render(dt);
  }

  dispose() {
    this._disposeComposer();
  }
}
