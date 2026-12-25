import * as THREE from 'three';

export const QUALITY_PRESETS = {
  ultra: {
    id: 'ultra',
    maxDpr: 1.5,
    shadowMapSize: 2048,
    shadowEnabled: true,
    bloom: true,
    bloomStrength: 0.40,
    bloomRadius: 0.55,
    bloomThreshold: 0.86,
    filmPass: true,
    msaaSamples: 4,
    transmission: false,
    envIntensity: 1.18,
    moteDensity: 1.0,
    maxPoolLights: 4
  },
  high: {
    id: 'high',
    maxDpr: 1.25,
    shadowMapSize: 1536,
    shadowEnabled: true,
    bloom: true,
    bloomStrength: 0.32,
    bloomRadius: 0.48,
    bloomThreshold: 0.88,
    filmPass: true,
    msaaSamples: 2,
    transmission: false,
    envIntensity: 1.04,
    moteDensity: 0.65,
    maxPoolLights: 4
  },
  performance: {
    id: 'performance',
    maxDpr: 1.0,
    shadowMapSize: 1024,
    shadowEnabled: true,
    bloom: false,
    bloomStrength: 0.0,
    bloomRadius: 0.0,
    bloomThreshold: 1.0,
    filmPass: false,
    msaaSamples: 0,
    transmission: false,
    envIntensity: 0.88,
    moteDensity: 0.30,
    maxPoolLights: 3
  }
};

export class AtelierRenderer {
  constructor(canvas, initialQuality = 'ultra') {
    this.canvas = canvas;
    this.quality = QUALITY_PRESETS[initialQuality] ? initialQuality : 'ultra';

    // Feature-detect WebGPU for diagnostics while running the vendored r170 WebGL2 production path
    const hasWebGPU = typeof navigator !== 'undefined' && 'gpu' in navigator;

    // Disable redundant default-backbuffer MSAA when EffectComposer handles MSAA directly
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false
    });

    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.toneMapping = THREE.AgXToneMapping !== undefined
      ? THREE.AgXToneMapping
      : THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    const caps = this.renderer.capabilities;
    this.capabilities = {
      hasWebGPU,
      backend: 'webgl2',
      isWebGL2: Boolean(caps.isWebGL2),
      maxAnisotropy: caps.getMaxAnisotropy ? caps.getMaxAnisotropy() : 8,
      maxSamples: caps.maxSamples || 0
    };

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = 1;
    this._hasCapturedSceneStats = false;
    this._capturedDrawCalls = 0;
    this._capturedTriangles = 0;

    this.setQuality(this.quality);
    this.resize(this.width, this.height);
  }

  setCapturedSceneStats(drawCalls, triangles) {
    this._hasCapturedSceneStats = true;
    this._capturedDrawCalls = drawCalls;
    this._capturedTriangles = triangles;
  }

  clearCapturedSceneStats() {
    this._hasCapturedSceneStats = false;
  }

  getPreset(tier = this.quality) {
    return QUALITY_PRESETS[tier] || QUALITY_PRESETS.ultra;
  }

  setQuality(tier) {
    const preset = QUALITY_PRESETS[tier] || QUALITY_PRESETS.ultra;
    this.quality = preset.id;
    this.dpr = Math.min(window.devicePixelRatio || 1, preset.maxDpr);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.shadowMap.enabled = preset.shadowEnabled;
    this.renderer.setSize(this.width, this.height, false);
    return preset;
  }

  resize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    const preset = this.getPreset();
    this.dpr = Math.min(window.devicePixelRatio || 1, preset.maxDpr);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.width, this.height, false);
  }

  getRenderStats() {
    const info = this.renderer.info;
    return {
      drawCalls: this._hasCapturedSceneStats ? this._capturedDrawCalls : info.render.calls,
      triangles: this._hasCapturedSceneStats ? this._capturedTriangles : info.render.triangles,
      textures: info.memory.textures,
      geometries: info.memory.geometries
    };
  }

  dispose() {
    this.renderer.dispose();
  }
}
