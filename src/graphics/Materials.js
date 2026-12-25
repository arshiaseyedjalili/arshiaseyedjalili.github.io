import * as THREE from 'three';
import {
  createObsidianFloorTextures,
  createBrushedMetalTextures,
  createObsidianMarbleTextures,
  createStoneTextures,
  createSoftParticleTexture,
  createMonumentPlaqueTexture
} from '../textures.js?v=4.1';
import {
  createNeuralPulseUniforms,
  injectNeuralPulseShader,
  patchFrostedGlassFresnel,
  patchFlagWindShader as _patchFlagWindShader,
  createGpuParticles as _createGpuParticles,
  createHologramMaterial as _createHologramMaterial,
  createVolumetricShaftMaterial as _createVolumetricShaftMaterial,
  createPlasmaFireMaterial,
  createShockwaveRing,
  createTowerBeacon
} from './Shaders.js?v=4.1';
import { QUALITY_PRESETS } from './Renderer.js?v=4.1';

export const ATELIER_PALETTE = {
  obsidianVoid: 0x07090f,
  obsidianSlate: 0x101521,
  titanium: 0x8b98ad,
  gunmetal: 0x1c2333,
  cyan: 0x00f0ff,
  violet: 0x7b61ff,
  amber: 0xffb84d,
  platinum: 0xe8ecf4
};

export function createSharedAtelierResources(rendererOrWrapper, initialQuality = 'ultra') {
  const renderer = rendererOrWrapper ? (rendererOrWrapper.renderer || rendererOrWrapper) : null;
  const maxAniso = renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy
    ? Math.min(8, renderer.capabilities.getMaxAnisotropy())
    : 8;

  const trackedTextures = [];
  const trackedMaterials = [];
  const timeUniforms = [];

  const trackTex = (tex) => {
    if (tex) {
      tex.anisotropy = maxAniso;
      trackedTextures.push(tex);
    }
    return tex;
  };
  const trackMat = (mat) => {
    if (mat) trackedMaterials.push(mat);
    return mat;
  };

  // Procedural High-Res PBR Texture Sets
  const floorTex = createObsidianFloorTextures(8, 8);
  const metalTex = createBrushedMetalTextures(2, 2);
  const marbleTex = createObsidianMarbleTextures(2, 2);
  const stoneTex = createStoneTextures();
  const particleTex = trackTex(createSoftParticleTexture());

  [
    floorTex.map, floorTex.normalMap, floorTex.roughnessMap, floorTex.metalnessMap,
    metalTex.map, metalTex.normalMap, metalTex.roughnessMap,
    marbleTex.map, marbleTex.normalMap, marbleTex.roughnessMap,
    stoneTex.rockMap, stoneTex.rockNormal, stoneTex.rockRoughness
  ].forEach(trackTex);

  // Shared Neural Pulse Ground Uniforms
  const neuralPulseUniforms = createNeuralPulseUniforms();

  // 1. Primary Obsidian Slate Neural-Pulse Floor Material
  const obsidianFloorMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xdce6f5,
    map: floorTex.map,
    normalMap: floorTex.normalMap,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughnessMap: floorTex.roughnessMap,
    roughness: 0.92, // scaled by roughnessMap (0.28..0.52)
    metalnessMap: floorTex.metalnessMap,
    metalness: 0.95  // scaled by metalnessMap (0.22..0.38)
  }));
  injectNeuralPulseShader(obsidianFloorMat, neuralPulseUniforms, {
    gridScale: 2.0,
    accentColor: ATELIER_PALETTE.cyan,
    secondaryColor: ATELIER_PALETTE.violet,
    intensity: 1.0,
    cacheKey: 'obsidian-floor-pulse'
  });

  // 2. Carved Architectural Obsidian Basalt Wall / Monolith Material
  const obsidianWallMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xd4dfef,
    map: stoneTex.rockMap,
    normalMap: stoneTex.rockNormal,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughnessMap: stoneTex.rockRoughness,
    roughness: 0.88,
    metalness: 0.24
  }));

  // 3. Polished Dark Veined Obsidian Marble (plinths, steps, architectural decks)
  const obsidianMarbleMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xe2ecfa,
    map: marbleTex.map,
    normalMap: marbleTex.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: marbleTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.22
  }));

  // 4. Museum-Grade Pale Platinum-Alabaster Marble (Flag-Bearer Statue & bright sculpture)
  const platinumMarbleMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0xe8ecf4,
    normalMap: stoneTex.rockNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughness: 0.34,
    metalness: 0.10,
    clearcoat: 0.38,
    clearcoatRoughness: 0.28,
    emissive: 0xdce8ff,
    emissiveIntensity: 0.08
  }));

  // 5. Precision Brushed Titanium / Architectural Gunmetal
  const brushedTitaniumMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x9aa9bf,
    map: metalTex.map,
    normalMap: metalTex.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: metalTex.roughnessMap,
    roughness: 0.82,
    metalness: 0.86
  }));

  // 6. Deep Anodized Dark Carbon-Gunmetal
  const anodizedDarkMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x1a2233,
    normalMap: metalTex.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: metalTex.roughnessMap,
    roughness: 0.86,
    metalness: 0.78
  }));

  // 7. Zero-Prepass Fresnel + Clearcoat Frosted Architectural Glass
  // Eliminates Three.js full-scene transmission pre-pass (half the draw calls, double the FPS!)
  const frostedGlassMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0x162438,
    roughness: 0.12,
    metalness: 0.15,
    transmission: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.9,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    side: THREE.FrontSide
  }));
  patchFrostedGlassFresnel(frostedGlassMat, {
    rimColor: 0x62e8ff,
    rimIntensity: 0.42,
    fresnelPower: 2.5,
    edgeOpacityBoost: 0.26,
    cacheKey: 'atelier-frosted-glass-v1'
  });

  const frostedGlassCyanMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0x103248,
    emissive: 0x00a8c8,
    emissiveIntensity: 0.18,
    roughness: 0.12,
    metalness: 0.15,
    transmission: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.95,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.FrontSide
  }));
  patchFrostedGlassFresnel(frostedGlassCyanMat, {
    rimColor: 0x00f0ff,
    rimIntensity: 0.56,
    fresnelPower: 2.3,
    edgeOpacityBoost: 0.28,
    cacheKey: 'atelier-frosted-glass-cyan-v1'
  });

  // 8. Brushed Warm Amber-Gold & Architectural Bronze Focal Metals
  const amberGoldMat = trackMat(new THREE.MeshStandardMaterial({
    color: ATELIER_PALETTE.amber,
    normalMap: metalTex.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.22,
    metalness: 0.90,
    emissive: 0x6b3d0a,
    emissiveIntensity: 0.14
  }));

  const bronzeMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xb87d3b,
    normalMap: metalTex.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.28,
    metalness: 0.85
  }));

  // 9. Selective-Bloom Bioluminescent Emissive Strip / Core Materials (above 0.86 threshold)
  const emissiveCyanMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x7df9ff,
    emissive: ATELIER_PALETTE.cyan,
    emissiveIntensity: 1.65,
    roughness: 0.18,
    metalness: 0.1
  }));

  const emissiveVioletMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xb7a6ff,
    emissive: ATELIER_PALETTE.violet,
    emissiveIntensity: 1.55,
    roughness: 0.2,
    metalness: 0.1
  }));

  const emissiveAmberMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffe0a3,
    emissive: ATELIER_PALETTE.amber,
    emissiveIntensity: 1.55,
    roughness: 0.2,
    metalness: 0.15
  }));

  // 10. Shared Animated Fresnel Hologram Materials (auto-ticked by shared.update)
  const registerTimeUniform = (u) => {
    if (u && !timeUniforms.includes(u)) {
      timeUniforms.push(u);
    }
    return u;
  };

  const createHologramMaterial = (opts = {}) => {
    const mat = trackMat(_createHologramMaterial(opts));
    registerTimeUniform(mat.uniforms.uTime);
    return mat;
  };

  const createVolumetricShaftMaterial = (colorHex = 0x00f0ff, opacity = 0.18) => {
    const mat = trackMat(_createVolumetricShaftMaterial(colorHex, opacity));
    registerTimeUniform(mat.uniforms.uTime);
    return mat;
  };

  const holoCyanMat = createHologramMaterial({
    color: ATELIER_PALETTE.cyan,
    secondaryColor: ATELIER_PALETTE.violet,
    opacity: 0.78
  });

  const holoVioletMat = createHologramMaterial({
    color: ATELIER_PALETTE.violet,
    secondaryColor: ATELIER_PALETTE.cyan,
    opacity: 0.78
  });

  const holoAmberMat = createHologramMaterial({
    color: ATELIER_PALETTE.amber,
    secondaryColor: 0xfff0c8,
    opacity: 0.76
  });

  // 11. Upgraded Legacy Keys (zero breakage for existing code paths)
  const fireMat = trackMat(createPlasmaFireMaterial());
  registerTimeUniform(fireMat.uniforms.uTime);

  const cedarMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x221a18,
    normalMap: metalTex.normalMap,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.62,
    metalness: 0.18
  }));

  // Helper: Create calibrated obsidian-glass holographic plaque material (stays below 0.86 bloom threshold!)
  const createPlaqueMaterial = ({
    eyebrow = '',
    title = '',
    lines = [],
    accentHex = '#00f0ff',
    rtl = false
  } = {}) => {
    const tex = createMonumentPlaqueTexture({
      eyebrow,
      title,
      lines,
      accentHex,
      borderHex: accentHex,
      rtl
    });
    trackTex(tex.map);
    trackTex(tex.emissiveMap);
    return trackMat(new THREE.MeshStandardMaterial({
      map: tex.map,
      emissive: 0xffffff,
      emissiveMap: tex.emissiveMap,
      emissiveIntensity: 0.56,
      roughness: 0.24,
      metalness: 0.22
    }));
  };

  const injectNeuralPulse = (mat, opts = {}) =>
    injectNeuralPulseShader(mat, neuralPulseUniforms, opts);

  const patchFlagWindShader = (mat, opts = {}) =>
    _patchFlagWindShader(mat, { uTime: neuralPulseUniforms.uTime, ...opts });

  const createGpuParticles = (opts = {}) =>
    _createGpuParticles({ uTime: neuralPulseUniforms.uTime, ...opts });

  const setQuality = (tier) => {
    const preset = QUALITY_PRESETS[tier] || QUALITY_PRESETS.ultra;
    const glassEnv = preset.id === 'performance' ? 1.35 : (preset.id === 'high' ? 1.7 : 1.9);

    frostedGlassMat.transmission = 0.0;
    frostedGlassMat.envMapIntensity = glassEnv;
    frostedGlassCyanMat.transmission = 0.0;
    frostedGlassCyanMat.envMapIntensity = glassEnv + 0.05;

    neuralPulseUniforms.uGridIntensity.value =
      preset.id === 'performance' ? 0.78 : (preset.id === 'high' ? 0.92 : 1.0);
  };

  setQuality(initialQuality);

  return {
    // Primary AAA Obsidian Neural Atelier PBR Materials
    obsidianFloorMat,
    obsidianWallMat,
    obsidianMarbleMat,
    platinumMarbleMat,
    brushedTitaniumMat,
    anodizedDarkMat,
    frostedGlassMat,
    frostedGlassCyanMat,
    amberGoldMat,
    bronzeMat,

    // Selective-Bloom Emissive & Fresnel Hologram Materials
    emissiveCyanMat,
    emissiveVioletMat,
    emissiveAmberMat,
    holoCyanMat,
    holoVioletMat,
    holoAmberMat,

    // Uniforms & Shader/Component Factories
    neuralPulseUniforms,
    createHologramMaterial,
    createVolumetricShaftMaterial,
    createShockwaveRing,
    createTowerBeacon,
    injectNeuralPulse,
    patchFlagWindShader,
    createGpuParticles,
    createPlaqueMaterial,
    registerTimeUniform,

    // Upgraded Backward-Compatible Legacy Keys
    rockMat: obsidianWallMat,
    stoneFloorMat: obsidianFloorMat,
    cedarMat,
    fireMat,
    particleTex,
    rockNormal: stoneTex.rockNormal,
    brushedNormal: metalTex.normalMap,

    // Per-frame & Lifecycle Hooks
    update(_dt, elapsed, heroPos, speed = 0) {
      neuralPulseUniforms.uTime.value = elapsed;
      if (heroPos) {
        neuralPulseUniforms.uPlayerPos.value.copy(heroPos);
      }
      neuralPulseUniforms.uPlayerSpeed.value = speed;

      for (let i = 0; i < timeUniforms.length; i++) {
        timeUniforms[i].value = elapsed;
      }
    },

    triggerPulse(worldPos, colorHex = ATELIER_PALETTE.cyan) {
      if (worldPos) {
        neuralPulseUniforms.uPulseOrigin.value.set(
          worldPos.x || 0,
          worldPos.y || 0,
          worldPos.z || 0
        );
      }
      neuralPulseUniforms.uPulseColor.value.set(colorHex);
      neuralPulseUniforms.uPulseTime.value = neuralPulseUniforms.uTime.value;
    },

    setQuality,

    dispose() {
      trackedMaterials.forEach(m => m.dispose());
      trackedTextures.forEach(t => t.dispose());
      trackedMaterials.length = 0;
      trackedTextures.length = 0;
      timeUniforms.length = 0;
    }
  };
}
