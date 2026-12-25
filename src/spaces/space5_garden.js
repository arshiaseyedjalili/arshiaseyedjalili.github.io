import * as THREE from 'three';
import {
  createMonumentPlaqueTexture,
  createQuranPageTexture,
  createNahjCalligraphyTexture
} from '../textures.js?v=4.1';
import {
  createPersianWaterMaterial,
  createVolumetricBeamMaterial
} from '../shaders.js?v=4.1';
import { createInstancedBatch, mergeStaticGroupByMaterial } from '../batcher.js?v=4.1';
import { createGpuParticles } from '../graphics/Shaders.js?v=4.1';

function createPlaqueMat(shared, { eyebrow, title, lines, accentHex, baseHex, borderHex, textHex }, tracker = null) {
  if (shared && typeof shared.createPlaqueMaterial === 'function') {
    const mat = shared.createPlaqueMaterial({ eyebrow, title, lines, accentHex });
    mat.emissiveIntensity = 0.36;
    return mat;
  }
  const tex = createMonumentPlaqueTexture({ eyebrow, title, lines, baseHex, borderHex, textHex });
  const mat = new THREE.MeshStandardMaterial({
    map: tex.map,
    emissive: new THREE.Color(borderHex),
    emissiveMap: tex.emissiveMap,
    emissiveIntensity: 0.36,
    roughness: 0.38,
    metalness: 0.16
  });
  if (tracker) {
    tracker.textures.push(tex.map, tex.emissiveMap);
    tracker.materials.push(mat);
  }
  return mat;
}

function makeHoloMat(shared, opts, fallbackHex, tracker = null) {
  if (shared && typeof shared.createHologramMaterial === 'function') {
    const mat = shared.createHologramMaterial(opts);
    if (shared.registerTimeUniform && mat.uniforms && mat.uniforms.uTime) {
      shared.registerTimeUniform(mat.uniforms.uTime);
    }
    return mat;
  }
  const mat = new THREE.MeshStandardMaterial({
    color: fallbackHex,
    emissive: fallbackHex,
    emissiveIntensity: 1.35,
    transparent: true,
    opacity: 0.65,
    roughness: 0.14,
    metalness: 0.25,
    side: THREE.DoubleSide
  });
  if (tracker) tracker.materials.push(mat);
  return mat;
}

function makeShaftMat(shared, colorHex, opacity, tracker = null) {
  if (shared && typeof shared.createVolumetricShaftMaterial === 'function') {
    const mat = shared.createVolumetricShaftMaterial(colorHex, opacity);
    if (shared.registerTimeUniform && mat.uniforms && mat.uniforms.uTime) {
      shared.registerTimeUniform(mat.uniforms.uTime);
    }
    return mat;
  }
  const mat = createVolumetricBeamMaterial(colorHex, opacity);
  if (tracker) tracker.materials.push(mat);
  return mat;
}

function makeBeacon(shared, colorHex, height, radius, tracker = null) {
  if (shared && typeof shared.createTowerBeacon === 'function') {
    const b = shared.createTowerBeacon(colorHex, height, radius);
    b.group.userData.dynamic = true;
    if (tracker) tracker.disposables.push(b);
    return b;
  }
  const grp = new THREE.Group();
  grp.userData.dynamic = true;
  const beamGeo = new THREE.CylinderGeometry(radius * 0.25, radius, height, 12, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.y = height * 0.5;
  grp.add(beam);
  const b = {
    group: grp,
    setWake(v) { beamMat.opacity = 0.1 + v * 0.18; },
    update() {},
    dispose() { beamGeo.dispose(); beamMat.dispose(); }
  };
  if (tracker) tracker.disposables.push(b);
  return b;
}

export function buildSpace5PersianGarden(scene, navigator, shared = {}) {
  const group = new THREE.Group();
  scene.add(group);

  const tracker = { materials: [], textures: [], disposables: [] };
  const trackMat = (m) => { tracker.materials.push(m); return m; };
  const waterUniforms = [];

  // Midnight Obsidian Persian Cyber-Garden Palette
  const obsidianFloorMat = shared.obsidianFloorMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x0d131d, roughness: 0.34, metalness: 0.28 }));
  const obsidianMarbleMat = shared.obsidianMarbleMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x131b2a, roughness: 0.22, metalness: 0.24 }));
  const platinumMarbleMat = shared.platinumMarbleMat || trackMat(new THREE.MeshStandardMaterial({ color: 0xe6ebf4, roughness: 0.35, metalness: 0.12 }));
  const brushedTitaniumMat = shared.brushedTitaniumMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x8b98ad, roughness: 0.26, metalness: 0.88 }));
  const anodizedDarkMat = shared.anodizedDarkMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x111722, roughness: 0.30, metalness: 0.80 }));
  const frostedGlassMat = shared.frostedGlassMat || trackMat(new THREE.MeshPhysicalMaterial({ color: 0x13263a, roughness: 0.14, metalness: 0.10, transparent: true, opacity: 0.54 }));
  const frostedGlassCyanMat = shared.frostedGlassCyanMat || trackMat(new THREE.MeshPhysicalMaterial({ color: 0x0c3d52, roughness: 0.12, metalness: 0.14, transparent: true, opacity: 0.58 }));
  const amberGoldMat = shared.amberGoldMat || trackMat(new THREE.MeshStandardMaterial({ color: 0xffb84d, roughness: 0.20, metalness: 0.92 }));
  const emissiveCyanMat = shared.emissiveCyanMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.65, roughness: 0.2 }));
  const emissiveVioletMat = shared.emissiveVioletMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x7b61ff, emissive: 0x7b61ff, emissiveIntensity: 1.55, roughness: 0.2 }));
  const emissiveAmberMat = shared.emissiveAmberMat || trackMat(new THREE.MeshStandardMaterial({ color: 0xffb84d, emissive: 0xffb84d, emissiveIntensity: 1.60, roughness: 0.2 }));
  const holoCyanMat = shared.holoCyanMat || makeHoloMat(shared, { color: 0x00f0ff, secondaryColor: 0xffb84d, opacity: 0.65 }, 0x00f0ff, tracker);
  const holoAmberMat = shared.holoAmberMat || makeHoloMat(shared, { color: 0xffb84d, secondaryColor: 0x00f0ff, opacity: 0.65 }, 0xffb84d, tracker);
  const holoVioletMat = shared.holoVioletMat || makeHoloMat(shared, { color: 0x7b61ff, secondaryColor: 0x00f0ff, opacity: 0.62 }, 0x7b61ff, tracker);

  // Bespoke Cyber-Botanical Materials
  const cyberGardenBedMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x0a2526,
    roughness: 0.42,
    metalness: 0.26
  }));
  const crystalFoliageMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0x0d5c63,
    emissive: 0x063d4a,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.22,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    flatShading: true
  }));
  const crystalCanopyMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0x116b68,
    emissive: 0x0a4d52,
    emissiveIntensity: 0.48,
    roughness: 0.2,
    metalness: 0.18,
    clearcoat: 0.85,
    flatShading: true
  }));
  const emissiveEmeraldMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.55,
    roughness: 0.18
  }));

  // Glossy Dark Basalt Mirror Reflecting Water (upgraded shader + mirror sheen!)
  const waterFlatMat = trackMat(createPersianWaterMaterial(false));
  const waterfallMat = trackMat(createPersianWaterMaterial(true));
  if (waterFlatMat.uniforms && waterFlatMat.uniforms.uTime) waterUniforms.push(waterFlatMat.uniforms.uTime);
  if (waterfallMat.uniforms && waterfallMat.uniforms.uTime) waterUniforms.push(waterfallMat.uniforms.uTime);

  // Dark mirror basalt pool lining underneath transparent water to catch Studio HDRI reflections
  const basaltMirrorBedMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0x060b12,
    roughness: 0.06,
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04
  }));

  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  // =========================================================================
  // 1. MIDNIGHT OBSIDIAN CHARBAGH FLOORS, SANCTUARY STEPS & BRIDGES
  //    (Strict non-overlapping geometry matching WALK_ZONES!)
  // =========================================================================
  const obsidianFloors = [
    { x: 0, y: 1.6, z: -129.75, sx: 26.6, sy: 0.8, sz: 10.5 },   // garden_entry (y=2.0)
    { x: 0, y: 1.6, z: -150.4, sx: 54.0, sy: 0.8, sz: 30.8 },    // garden_main (y=2.0)
    { x: 0, y: 2.2, z: -176.0, sx: 23.6, sy: 0.8, sz: 13.6 }     // garden_quran (y=2.6)
  ];
  group.add(createInstancedBatch(unitBox, obsidianFloorMat, obsidianFloors, false, true));

  // Polished Obsidian-Marble Curbs, Sanctuary Steps, Approach Carpet & 4 Footbridges
  const marbleBlocks = [
    { x: 0, y: 2.66, z: -171.2, sx: 4.4, sy: 0.12, sz: 5.5 }
  ];
  const goldTrimStrips = [];
  for (let i = 0; i < 4; i++) {
    const t = i / 3;
    const sy = THREE.MathUtils.lerp(2.05, 2.6, t);
    const sz = THREE.MathUtils.lerp(-166.0, -169.3, t);
    marbleBlocks.push({ x: 0, y: sy - 0.125, z: sz, sx: 11.2, sy: 0.25, sz: 1.05 });
    goldTrimStrips.push({ x: 0, y: sy - 0.01, z: sz + 0.51, sx: 10.6, sy: 0.035, sz: 0.05 });
  }

  // 4 Charbagh Raised Obsidian Garden Curbs + Luminous Border Channels
  const cyanBorderStrips = [];
  [[-12.5, -141.5], [12.5, -141.5], [-12.5, -159.5], [12.5, -159.5]].forEach(([lx, lz]) => {
    marbleBlocks.push({ x: lx, y: 2.07, z: lz, sx: 18.5, sy: 0.14, sz: 11.4 });
    cyanBorderStrips.push({ x: lx, y: 2.155, z: lz - 5.55, sx: 18.1, sy: 0.03, sz: 0.07 });
    cyanBorderStrips.push({ x: lx, y: 2.155, z: lz + 5.55, sx: 18.1, sy: 0.03, sz: 0.07 });
    cyanBorderStrips.push({ x: lx - 9.08, y: 2.155, z: lz, sx: 0.07, sy: 0.03, sz: 11.0 });
    cyanBorderStrips.push({ x: lx + 9.08, y: 2.155, z: lz, sx: 0.07, sy: 0.03, sz: 11.0 });
  });

  // 4 Sleek Obsidian-Gold Footbridges across the reflecting canals
  [[0, -141.5, 0], [0, -159.5, 0], [-9.0, -150.5, Math.PI / 2], [9.0, -150.5, Math.PI / 2]].forEach(([bx, bz, rot]) => {
    marbleBlocks.push({ x: bx, y: 2.22, z: bz, sx: 3.8, sy: 0.18, sz: 3.0, ry: rot });
    goldTrimStrips.push({ x: bx, y: 2.32, z: bz, sx: 3.85, sy: 0.04, sz: 0.08, ry: rot });
  });
  group.add(createInstancedBatch(unitBox, obsidianMarbleMat, marbleBlocks, true, true));

  const lawnBeds = [
    { x: -12.5, y: 2.15, z: -141.5, sx: 17.9, sy: 0.06, sz: 10.8 },
    { x: 12.5, y: 2.15, z: -141.5, sx: 17.9, sy: 0.06, sz: 10.8 },
    { x: -12.5, y: 2.15, z: -159.5, sx: 17.9, sy: 0.06, sz: 10.8 },
    { x: 12.5, y: 2.15, z: -159.5, sx: 17.9, sy: 0.06, sz: 10.8 }
  ];
  group.add(createInstancedBatch(unitBox, cyberGardenBedMat, lawnBeds, false, true));
  group.add(createInstancedBatch(unitBox, emissiveCyanMat, cyanBorderStrips, false, false));
  group.add(createInstancedBatch(unitBox, emissiveAmberMat, goldTrimStrips, false, false));

  // =========================================================================
  // 2. GLOSSY DARK BASALT REFLECTING POOL, CYBER-FOUNTAIN & 4 CANALS (JUY)
  // =========================================================================
  const poolCurb = new THREE.Mesh(new THREE.CylinderGeometry(4.32, 4.54, 0.44, 8), obsidianMarbleMat);
  poolCurb.position.set(0, 2.16, -150.5);
  poolCurb.receiveShadow = true;
  const poolGoldRim = new THREE.Mesh(new THREE.TorusGeometry(4.24, 0.075, 8, 32), amberGoldMat);
  poolGoldRim.rotation.x = Math.PI / 2;
  poolGoldRim.position.set(0, 2.40, -150.5);
  const poolMirrorBed = new THREE.Mesh(new THREE.CircleGeometry(4.02, 24), basaltMirrorBedMat);
  poolMirrorBed.rotation.x = -Math.PI / 2;
  poolMirrorBed.position.set(0, 2.35, -150.5);
  const poolWater = new THREE.Mesh(new THREE.CircleGeometry(3.98, 24), waterFlatMat);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(0, 2.40, -150.5);
  poolWater.userData.dynamic = true;

  // Sculpted Obsidian-Gold-Glass Cyber-Fountain Spire
  const fBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.92, 0.95, 8), obsidianMarbleMat);
  fBase.position.set(0, 2.58, -150.5);
  const fBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.26, 0.58, 0.28, 12), frostedGlassCyanMat);
  fBowl.position.set(0, 3.12, -150.5);
  const fBowlRim = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.05, 8, 28), amberGoldMat);
  fBowlRim.rotation.x = Math.PI / 2;
  fBowlRim.position.set(0, 3.24, -150.5);
  const fSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, 0.95, 8), amberGoldMat);
  fSpire.position.set(0, 3.65, -150.5);
  const fPlume = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.52, 1.05, 12, 1, true), waterfallMat);
  fPlume.position.set(0, 4.22, -150.5);
  fPlume.userData.dynamic = true;
  const fountainHalo = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.04, 8, 36), holoCyanMat);
  fountainHalo.rotation.x = Math.PI / 2;
  fountainHalo.position.set(0, 3.85, -150.5);
  fountainHalo.userData.dynamic = true;

  group.add(poolCurb, poolGoldRim, poolMirrorBed, poolWater, fBase, fBowl, fBowlRim, fSpire, fPlume, fountainHalo);
  navigator.addCircleCollider(0, -150.5, 4.35, 1.5, 5.0);

  // Crossed Reflecting Canals (slight Y offset at intersection -> zero Z-fighting!)
  const nsCurb = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.12, 29.6), obsidianMarbleMat);
  nsCurb.position.set(0, 2.06, -150.4);
  const nsBed = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 29.0), basaltMirrorBedMat);
  nsBed.rotation.x = -Math.PI / 2;
  nsBed.position.set(0, 2.13, -150.4);
  const nsChannel = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 29.0), waterFlatMat);
  nsChannel.rotation.x = -Math.PI / 2;
  nsChannel.position.set(0, 2.155, -150.4);
  nsChannel.userData.dynamic = true;

  const ewCurb = new THREE.Mesh(new THREE.BoxGeometry(45.0, 0.11, 2.35), obsidianMarbleMat);
  ewCurb.position.set(0, 2.055, -150.5);
  const ewBed = new THREE.Mesh(new THREE.PlaneGeometry(44.4, 1.8), basaltMirrorBedMat);
  ewBed.rotation.x = -Math.PI / 2;
  ewBed.position.set(0, 2.125, -150.5);
  const ewChannel = new THREE.Mesh(new THREE.PlaneGeometry(44.4, 1.78), waterFlatMat);
  ewChannel.rotation.x = -Math.PI / 2;
  ewChannel.position.set(0, 2.15, -150.5);
  ewChannel.userData.dynamic = true;
  group.add(nsCurb, nsBed, nsChannel, ewCurb, ewBed, ewChannel);

  // =========================================================================
  // 3. EAST & WEST OBSIDIAN-GLASS CASCADE WATERWALLS + GPU MIST & FIREFLIES
  // =========================================================================
  [-25.8, 25.8].forEach(wx => {
    const sign = Math.sign(wx);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6.2, 9.4), anodizedDarkMat);
    wall.position.set(wx, 5.1, -150.5);
    wall.castShadow = true;
    const glassFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 6.8, 10.2), frostedGlassCyanMat);
    glassFrame.position.set(wx - sign * 0.55, 5.4, -150.5);
    const goldTop = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.25, 9.8), amberGoldMat);
    goldTop.position.set(wx, 8.32, -150.5);
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5.4), waterfallMat);
    fall.position.set(wx - sign * 0.78, 4.75, -150.5);
    fall.rotation.y = wx < 0 ? Math.PI / 2 : -Math.PI / 2;
    fall.userData.dynamic = true;
    [-2.4, 2.4].forEach(dz => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 5.4, 0.12), emissiveCyanMat);
      strip.position.set(wx - sign * 0.74, 4.75, -150.5 + dz);
      group.add(strip);
    });
    group.add(wall, glassFrame, goldTop, fall);
  });

  const sharedTimeUniform = shared && shared.neuralPulseUniforms ? shared.neuralPulseUniforms.uTime : null;
  const makeParticles = (opts) => (
    shared && typeof shared.createGpuParticles === 'function'
      ? shared.createGpuParticles(opts)
      : createGpuParticles({ uTime: sharedTimeUniform, ...opts })
  );

  // GPU Rising Waterfall Mist (40 particles, 0 CPU per-frame loop!)
  const MIST_COUNT = 40;
  const mPos = new Float32Array(MIST_COUNT * 3);
  const mSeeds = new Float32Array(MIST_COUNT * 3);
  const mSizes = new Float32Array(MIST_COUNT);
  for (let i = 0; i < MIST_COUNT; i++) {
    const side = i % 2 === 0 ? -24.5 : 24.5;
    mPos[i * 3] = side + (Math.random() - 0.5) * 1.4;
    mPos[i * 3 + 1] = 2.2 + Math.random() * 1.8;
    mPos[i * 3 + 2] = -150.5 + (Math.random() - 0.5) * 4.4;
    mSeeds[i * 3] = Math.random() * 6.28318;
    mSeeds[i * 3 + 1] = 0.35 + Math.random() * 0.4;
    mSeeds[i * 3 + 2] = Math.random();
    mSizes[i] = 0.8 + Math.random() * 0.5;
  }
  const mistGpu = makeParticles({
    positions: mPos,
    seeds: mSeeds,
    sizes: mSizes,
    mode: 'rise',
    color: 0x99f6ff,
    secondaryColor: 0x5be8ff,
    yMin: 2.1,
    yMax: 4.6,
    sway: 0.42,
    baseSize: 28.0,
    opacity: 0.28,
    softness: 1.9
  });
  group.add(mistGpu.points);
  tracker.disposables.push(mistGpu);

  // GPU Bioluminescent Golden-Cyan Sanctuary Fireflies (76 particles, 0 CPU per-frame loop!)
  const FIREFLY_COUNT = 76;
  const fPos = new Float32Array(FIREFLY_COUNT * 3);
  const fSeeds = new Float32Array(FIREFLY_COUNT * 3);
  const fSizes = new Float32Array(FIREFLY_COUNT);
  for (let i = 0; i < FIREFLY_COUNT; i++) {
    fPos[i * 3] = (Math.random() - 0.5) * 48;
    fPos[i * 3 + 1] = 2.8 + Math.random() * 2.4;
    fPos[i * 3 + 2] = -130 - Math.random() * 52;
    fSeeds[i * 3] = Math.random() * 6.28318;
    fSeeds[i * 3 + 1] = 0.48 + Math.random() * 0.72;
    fSeeds[i * 3 + 2] = Math.random();
    fSizes[i] = 0.65 + Math.random() * 0.75;
  }
  const fireflyGpu = makeParticles({
    positions: fPos,
    seeds: fSeeds,
    sizes: fSizes,
    mode: 'float',
    color: 0xffd56b,
    secondaryColor: 0x5be8ff,
    sway: 0.35,
    swayY: 0.72,
    baseSize: 12.0,
    opacity: 0.85,
    softness: 4.4
  });
  group.add(fireflyGpu.points);
  tracker.disposables.push(fireflyGpu);

  // =========================================================================
  // 4. INSTANCED OBSIDIAN-TITANIUM GEOMETRIC CYPRESS LIGHT-TOWERS (14)
  //    & BIOLUMINESCENT CRYSTAL CANOPY TREES (6) (Strict Exact Colliders!)
  // =========================================================================
  const cypressSpots = [
    [-7.2, -129.0, 1.1], [7.2, -129.0, 1.1],
    [-6.8, -137.0, 1.15], [6.8, -137.0, 1.15],
    [-21.5, -137.0, 1.25], [21.5, -137.0, 1.25],
    [-6.8, -163.5, 1.15], [6.8, -163.5, 1.15],
    [-21.8, -163.0, 1.3], [21.8, -163.0, 1.3],
    [-10.2, -172.0, 1.2], [10.2, -172.0, 1.2],
    [-10.2, -179.5, 1.25], [10.2, -179.5, 1.25]
  ];
  const trunkTransforms = [];
  const collarTransforms = [];
  const cypressCrystalTiers = [];
  const cypressCyanNodes = [];
  const cypressGoldTips = [];

  cypressSpots.forEach(([tx, tz, sc]) => {
    const gy = tz < -169 ? 2.6 : 2.0;
    trunkTransforms.push({ x: tx, y: gy + 2.6 * sc, z: tz, sx: sc * 0.85, sy: sc * 3.6, sz: sc * 0.85 });
    collarTransforms.push({ x: tx, y: gy + 0.35 * sc, z: tz, sx: sc * 1.4, sy: sc * 0.5, sz: sc * 1.4 });
    for (let tier = 0; tier < 4; tier++) {
      const rScale = (1.02 - tier * 0.2) * sc;
      const ty = gy + (2.05 + tier * 1.18) * sc;
      cypressCrystalTiers.push({ x: tx, y: ty, z: tz, sx: rScale, sy: sc * 0.92, sz: rScale, ry: tier * 0.52 });
      // Floating bioluminescent crystal shards orbiting each cypress tier
      const a = tier * 1.57 + tx * 0.2;
      cypressCyanNodes.push({
        x: tx + Math.cos(a) * rScale * 0.95,
        y: ty - 0.15 * sc,
        z: tz + Math.sin(a) * rScale * 0.95,
        s: 0.14 * sc,
        ry: a
      });
    }
    cypressGoldTips.push({ x: tx, y: gy + 6.55 * sc, z: tz, sx: 0.16 * sc, sy: 0.42 * sc, sz: 0.16 * sc });
    navigator.addCircleCollider(tx, tz, 0.72, gy - 0.5, gy + 4.5);
  });

  const planeSpots = [
    [-12.5, -137.5], [12.5, -137.5],
    [-22.5, -145.5], [22.5, -145.5],
    [-22.5, -156.0], [22.5, -156.0]
  ];
  const planeCanopies = [];
  planeSpots.forEach(([px, pz]) => {
    trunkTransforms.push({ x: px, y: 2.0 + 1.5, z: pz, sx: 1.25, sy: 2.2, sz: 1.25 });
    collarTransforms.push({ x: px, y: 2.28, z: pz, sx: 1.8, sy: 0.45, sz: 1.8 });
    planeCanopies.push({ x: px, y: 2.0 + 3.8, z: pz, s: 1.62 });
    cypressGoldTips.push({ x: px, y: 2.0 + 5.55, z: pz, sx: 0.24, sy: 0.34, sz: 0.24 });
    navigator.addCircleCollider(px, pz, 0.8, 1.5, 5.0);
  });

  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.14, 0.24, 1.4, 6), anodizedDarkMat, trunkTransforms, true, true));
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.28, 0.36, 0.55, 6), amberGoldMat, collarTransforms, true, true));
  group.add(createInstancedBatch(new THREE.ConeGeometry(0.98, 2.25, 6), crystalFoliageMat, cypressCrystalTiers, true, true));
  group.add(createInstancedBatch(new THREE.DodecahedronGeometry(1.0, 0), crystalCanopyMat, planeCanopies, true, true));
  group.add(createInstancedBatch(new THREE.OctahedronGeometry(1.0, 0), emissiveCyanMat, cypressCyanNodes, false, false));
  group.add(createInstancedBatch(new THREE.OctahedronGeometry(1.0, 0), emissiveAmberMat, cypressGoldTips, false, false));

  // Frosted-Glass & Gold Garden Lantern Bollards along the Charbagh Canals
  const gardenLampSpots = [
    { x: -3.2, y: 2.75, z: -138.0 }, { x: 3.2, y: 2.75, z: -138.0 },
    { x: -3.2, y: 2.75, z: -162.5 }, { x: 3.2, y: 2.75, z: -162.5 },
    { x: -11.5, y: 2.75, z: -148.0 }, { x: 11.5, y: 2.75, z: -148.0 },
    { x: -3.4, y: 3.35, z: -170.5 }, { x: 3.4, y: 3.35, z: -170.5 }
  ];
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.11, 0.18, 1.5, 6), anodizedDarkMat, gardenLampSpots, true, false));
  const lampGlassHoods = gardenLampSpots.map(l => ({ x: l.x, y: l.y + 0.96, z: l.z }));
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.24, 0.22, 0.55, 6), frostedGlassCyanMat, lampGlassHoods, false, false));
  const lampCores = gardenLampSpots.map(l => ({ x: l.x, y: l.y + 0.96, z: l.z, s: 0.16 }));
  group.add(createInstancedBatch(new THREE.OctahedronGeometry(1, 0), emissiveAmberMat, lampCores, false, false));

  // =========================================================================
  // 5. FROSTED-GLASS PERSIAN ENTRY ARCH & 6 SKYLINE OBSIDIAN MINARET SPIRES
  // =========================================================================
  const entrySpan = 12.2;
  [-entrySpan * 0.5, entrySpan * 0.5].forEach(ex => {
    const sign = Math.sign(ex);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.35, 8.6, 1.45), anodizedDarkMat);
    pier.position.set(ex, 6.3, -125.6);
    pier.castShadow = true;
    const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(0.2, 9.2, 1.6), amberGoldMat);
    goldEdge.position.set(ex - sign * 0.65, 6.5, -125.6);
    const cyanInlay = new THREE.Mesh(new THREE.BoxGeometry(0.08, 7.8, 0.14), emissiveCyanMat);
    cyanInlay.position.set(ex - sign * 0.74, 6.2, -125.6);
    group.add(pier, goldEdge, cyanInlay);
  });
  const entryLintel = new THREE.Mesh(new THREE.BoxGeometry(entrySpan + 2.4, 0.85, 1.5), anodizedDarkMat);
  entryLintel.position.set(0, 10.6, -125.6);
  const entryGlass = new THREE.Mesh(new THREE.BoxGeometry(entrySpan + 1.4, 0.28, 2.3), frostedGlassCyanMat);
  entryGlass.position.set(0, 11.2, -125.6);
  const entryCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), amberGoldMat);
  entryCrest.scale.set(0.7, 1.6, 0.7);
  entryCrest.position.set(0, 12.35, -125.6);
  group.add(entryLintel, entryGlass, entryCrest);

  // 6 Towering Perimeter Obsidian Persian Minaret-Spire Towers (Instanced!)
  const minaretSpecs = [
    { x: -29.2, z: -133.5, h: 21.5 }, { x: 29.2, z: -133.5, h: 21.5 },
    { x: -29.2, z: -166.5, h: 23.5 }, { x: 29.2, z: -166.5, h: 23.5 },
    { x: -15.5, z: -183.5, h: 25.5 }, { x: 15.5, z: -183.5, h: 25.5 }
  ];
  const minShafts = [];
  const minGalleries = [];
  const minGoldBands = [];
  const minCyanStrips = [];
  const minFinials = [];
  for (const m of minaretSpecs) {
    minShafts.push({ x: m.x, y: 1.5 + m.h * 0.5, z: m.z, sx: 2.6, sy: m.h, sz: 2.6 });
    minGalleries.push({ x: m.x, y: 1.5 + m.h * 0.72, z: m.z, sx: 3.5, sy: 2.4, sz: 3.5 });
    minGoldBands.push({ x: m.x, y: 1.5 + m.h * 0.62, z: m.z, sx: 3.7, sy: 0.28, sz: 3.7 });
    minGoldBands.push({ x: m.x, y: 1.5 + m.h + 0.2, z: m.z, sx: 2.9, sy: 0.35, sz: 2.9 });
    const inX = m.x < 0 ? 1.34 : -1.34;
    minCyanStrips.push({ x: m.x + inX, y: 1.5 + m.h * 0.45, z: m.z, sx: 0.12, sy: m.h * 0.78, sz: 0.2 });
    minFinials.push({ x: m.x, y: 1.5 + m.h + 2.4, z: m.z, sx: 0.45, sy: 2.8, sz: 0.45 });
  }
  group.add(createInstancedBatch(unitBox, anodizedDarkMat, minShafts, true, true));
  group.add(createInstancedBatch(unitBox, frostedGlassCyanMat, minGalleries, false, false));
  group.add(createInstancedBatch(unitBox, amberGoldMat, minGoldBands, false, false));
  group.add(createInstancedBatch(unitBox, emissiveCyanMat, minCyanStrips, false, false));
  group.add(createInstancedBatch(new THREE.OctahedronGeometry(1, 0), emissiveAmberMat, minFinials, false, false));

  // =========================================================================
  // 6. MONUMENT 1 (+16.5, -141.5): CAMX 93.43% BENCHMARK RECORD SPIRE
  //    (Exact collider: r=2.2, yMin=1.5, yMax=5.0)
  // =========================================================================
  const camxGrp = new THREE.Group();
  camxGrp.position.set(16.5, 2.15, -141.5);
  camxGrp.rotation.y = -0.5;

  const camxPed = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.35, 0.58, 8), obsidianMarbleMat);
  camxPed.position.y = 0.29;
  const camxRingFloor = new THREE.Mesh(new THREE.TorusGeometry(2.24, 0.045, 8, 32), emissiveAmberMat);
  camxRingFloor.rotation.x = Math.PI / 2;
  camxRingFloor.position.y = 0.06;
  const camxBackdrop = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5.8, 0.26), anodizedDarkMat);
  camxBackdrop.position.set(0, 3.3, -1.18);
  const camxGlassWing = new THREE.Mesh(new THREE.BoxGeometry(5.2, 5.2, 0.12), frostedGlassMat);
  camxGlassWing.position.set(0, 3.8, -1.36);
  [-2.35, 2.35].forEach(bx => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 6.6, 0.36), amberGoldMat);
    fin.position.set(bx, 3.7, -1.18);
    camxGrp.add(fin);
  });
  camxGrp.add(camxPed, camxRingFloor, camxBackdrop, camxGlassWing);

  const camxMat = createPlaqueMat(shared, {
    eyebrow: 'BENCHMARK RECORD  ·  2025–2026',
    title: 'CAMX FRAMEWORK — 93.43%',
    lines: ['Class-Attentive Mixup & Dynamic Layer Freezing', 'Intel Image Classification Benchmark'],
    accentHex: '#ffb84d',
    baseHex: '#101622',
    borderHex: '#ffb84d',
    textHex: '#fff5d6'
  }, tracker);
  const camxSteleBack = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.25, 0.26), amberGoldMat);
  camxSteleBack.position.set(0, 1.92, -0.92);
  const camxSteleFace = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.25), camxMat);
  camxSteleFace.position.set(0, 1.92, -0.92 + 0.134);
  camxSteleFace.userData.dynamic = true;
  camxGrp.add(camxSteleBack, camxSteleFace);

  // Towering Levitating Golden Accuracy Crystal Spire (clear above plaque!)
  const camxHolo = makeHoloMat(shared, { color: 0xffb84d, secondaryColor: 0x00f0ff, opacity: 0.74 }, 0xffb84d, tracker);
  const camxSpire = new THREE.Group();
  camxSpire.position.set(0, 4.65, 0.25);
  const spireCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), emissiveAmberMat);
  spireCrystal.scale.set(0.68, 2.05, 0.68);
  const spireHoloShell = new THREE.Mesh(new THREE.OctahedronGeometry(0.84, 0), camxHolo);
  spireHoloShell.scale.set(0.78, 2.2, 0.78);
  const spireRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.055, 8, 32), amberGoldMat);
  spireRing1.rotation.x = 0.65;
  const spireRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.045, 8, 36), camxHolo);
  spireRing2.rotation.x = -0.58;
  camxSpire.add(spireCrystal, spireHoloShell, spireRing1, spireRing2);
  camxSpire.userData.dynamic = true;
  camxGrp.add(camxSpire);

  const camxBeacon = makeBeacon(shared, 0xffb84d, 13.0, 0.4, tracker);
  camxBeacon.group.position.set(0, 4.8, 0.25);
  camxGrp.add(camxBeacon.group);

  group.add(camxGrp);
  navigator.addCircleCollider(16.5, -141.5, 2.2, 1.5, 5.0);
  navigator.addLightAnchor(16.5, 5.0, -141.5, 0xffb84d, 5.8, 14, false);

  // =========================================================================
  // 7. MONUMENT 2 (+16.5, -158.5): SAHIFEH BORHAN · “IRAN’S AI BOY” PAVILION
  //    (Exact collider: r=2.4, yMin=1.5, yMax=5.0)
  // =========================================================================
  const sahPav = new THREE.Group();
  sahPav.position.set(16.5, 2.15, -158.5);
  const sahFloor = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.55, 0.36, 8), obsidianMarbleMat);
  sahFloor.position.y = 0.18;
  const sahRingFloor = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.045, 8, 36), emissiveEmeraldMat);
  sahRingFloor.rotation.x = Math.PI / 2;
  sahRingFloor.position.y = 0.06;
  sahPav.add(sahFloor, sahRingFloor);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const cx = Math.cos(a) * 2.55;
    const cz = Math.sin(a) * 2.55;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 4.8, 8), anodizedDarkMat);
    col.position.set(cx, 2.55, cz);
    const colTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.22, 8), amberGoldMat);
    colTrim.position.set(cx, 4.85, cz);
    const colGlow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 4.2, 0.06), emissiveEmeraldMat);
    colGlow.position.set(cx * 0.92, 2.55, cz * 0.92);
    sahPav.add(col, colTrim, colGlow);
  }
  const sahDomeRing = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.1, 8, 32), amberGoldMat);
  sahDomeRing.rotation.x = Math.PI / 2;
  sahDomeRing.position.y = 4.95;
  const sahDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    frostedGlassCyanMat
  );
  sahDome.scale.set(1, 1.12, 1);
  sahDome.position.y = 4.95;
  const sahFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), amberGoldMat);
  sahFinial.scale.set(0.6, 1.9, 0.6);
  sahFinial.position.y = 8.25;
  sahPav.add(sahDomeRing, sahDome, sahFinial);

  const sahMat = createPlaqueMat(shared, {
    eyebrow: 'NATIONAL RECOGNITION & CULTURAL AI',
    title: 'SAHIFEH BORHAN · IRAN’S AI BOY',
    lines: ['RAG on Nahj al-Balagha · Modern Cultural AI Booth', 'Fars News Feature · Best Student Leader · Ayandeh Academy'],
    accentHex: '#34d399',
    baseHex: '#0d1b24',
    borderHex: '#34d399',
    textHex: '#e6fff5'
  }, tracker);
  const sahSteleGrp = new THREE.Group();
  sahSteleGrp.position.set(0, 1.65, -0.75);
  sahSteleGrp.rotation.y = -0.45;
  const sahSteleBack = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.2, 0.26), amberGoldMat);
  sahSteleBack.castShadow = true;
  const sahSteleFace = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.2), sahMat);
  sahSteleFace.position.z = 0.134;
  sahSteleFace.userData.dynamic = true;
  sahSteleGrp.add(sahSteleBack, sahSteleFace);
  sahPav.add(sahSteleGrp);

  const sahHolo = makeHoloMat(shared, { color: 0x34d399, secondaryColor: 0xffb84d, opacity: 0.72 }, 0x34d399, tracker);
  const sahPrism = new THREE.Group();
  sahPrism.position.set(-0.25, 3.65, 0.35);
  const sahCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), emissiveEmeraldMat);
  const sahShell = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), sahHolo);
  const sahHalo1 = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.05, 8, 28), amberGoldMat);
  sahHalo1.rotation.x = 0.65;
  const sahHalo2 = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.04, 8, 32), sahHolo);
  sahHalo2.rotation.x = -0.7;
  sahPrism.add(sahCore, sahShell, sahHalo1, sahHalo2);
  sahPrism.userData.dynamic = true;
  sahPav.add(sahPrism);

  const sahBeacon = makeBeacon(shared, 0x34d399, 12.5, 0.38, tracker);
  sahBeacon.group.position.set(0, 8.2, 0);
  sahPav.add(sahBeacon.group);

  group.add(sahPav);
  navigator.addCircleCollider(16.5, -158.5, 2.4, 1.5, 5.0);
  navigator.addLightAnchor(16.5, 5.0, -158.5, 0x34d399, 5.8, 14, false);

  // =========================================================================
  // 8. MONUMENT 3 (-16.5, -152.0): ZULFIQAR & AGATE RING SPIRITUAL SHRINE
  //    (Exact colliders: (-16.5, -154.8, r=2.0) & (-16.5, -149.2, r=1.2))
  // =========================================================================
  const zulfStele = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 2.08, 0.65, 8), obsidianMarbleMat);
  zulfStele.position.set(-16.5, 2.45, -154.8);
  const zulfRingBase = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.045, 8, 32), emissiveCyanMat);
  zulfRingBase.rotation.x = Math.PI / 2;
  zulfRingBase.position.set(-16.5, 2.18, -154.8);
  const zulfBack = new THREE.Mesh(new THREE.BoxGeometry(2.9, 4.8, 0.38), anodizedDarkMat);
  zulfBack.position.set(-16.5, 4.9, -155.15);
  const zulfGlassArch = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.4, 0.14), frostedGlassCyanMat);
  zulfGlassArch.position.set(-16.5, 5.1, -155.38);
  [-1.52, 1.52].forEach(dx => {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.4, 0.46), amberGoldMat);
    pilaster.position.set(-16.5 + dx, 5.1, -155.15);
    group.add(pilaster);
  });
  group.add(zulfStele, zulfRingBase, zulfBack, zulfGlassArch);
  navigator.addCircleCollider(-16.5, -154.8, 2.0, 1.5, 5.0);

  // Sculpted Zulfiqar Double-Tipped Platinum-Titanium Sword + Celestial Halo
  const zulfGrp = new THREE.Group();
  zulfGrp.position.set(-16.5, 4.7, -154.68);
  const crossGuard = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.15, 0.18), amberGoldMat);
  crossGuard.position.y = -0.78;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.62, 8), amberGoldMat);
  grip.position.y = -1.12;
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), emissiveAmberMat);
  pommel.position.y = -1.48;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.3, 0.08), platinumMarbleMat);
  blade.position.y = 0.42;
  const bladeCore = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.15, 0.11), emissiveCyanMat);
  bladeCore.position.y = 0.42;
  [-0.13, 0.13].forEach((tx, idx) => {
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.58, 4), platinumMarbleMat);
    tip.position.set(tx, 1.76, 0);
    tip.rotation.z = idx === 0 ? 0.24 : -0.24;
    zulfGrp.add(tip);
  });
  const zulfHalo = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.04, 8, 36), holoCyanMat);
  zulfHalo.position.set(0, 0.5, -0.15);
  zulfHalo.userData.dynamic = true;
  zulfGrp.add(crossGuard, grip, pommel, blade, bladeCore, zulfHalo);
  group.add(zulfGrp);

  const zulfBeacon = makeBeacon(shared, 0x00f0ff, 11.5, 0.34, tracker);
  zulfBeacon.group.position.set(-16.5, 5.5, -154.8);
  group.add(zulfBeacon.group);

  // Agate Ring Pedestal & Levitating Yemeni Crimson Agate Signet Ring
  const ringPed = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.18, 1.35, 8), obsidianMarbleMat);
  ringPed.position.set(-16.5, 2.75, -149.2);
  const ringPedTrim = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.045, 8, 28), amberGoldMat);
  ringPedTrim.rotation.x = Math.PI / 2;
  ringPedTrim.position.set(-16.5, 3.42, -149.2);

  const ringPivot = new THREE.Group();
  ringPivot.position.set(-16.5, 4.15, -149.2);
  const ringBand = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.105, 14, 28), brushedTitaniumMat);
  ringBand.rotation.x = 0.35;
  const agateBezel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.52), amberGoldMat);
  agateBezel.position.y = 0.34;
  const agateStoneMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: 0xb91c1c,
    emissive: 0x881313,
    emissiveIntensity: 0.95,
    roughness: 0.12,
    clearcoat: 1.0
  }));
  const agateStone = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.46), agateStoneMat);
  agateStone.position.y = 0.42;
  const ringOrbit = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.032, 8, 28), holoAmberMat);
  ringOrbit.rotation.x = Math.PI / 2 - 0.3;
  ringPivot.add(ringBand, agateBezel, agateStone, ringOrbit);
  ringPivot.userData.dynamic = true;
  group.add(ringPed, ringPedTrim, ringPivot);
  navigator.addCircleCollider(-16.5, -149.2, 1.2, 1.5, 5.0);
  navigator.addLightAnchor(-16.5, 5.2, -152.0, 0x00f0ff, 5.5, 14, false);

  // =========================================================================
  // 9. GRAND FINALE (0, -175.5, Y: 2.6): GRAND LEGACY CITADEL SPIRE,
  //    HASHT-BEHESHT SANCTUARY, HOLY QURAN & NAHJ AL-BALAGHA
  // =========================================================================
  const sanctPool = new THREE.Mesh(new THREE.CylinderGeometry(6.85, 7.1, 0.18, 8), obsidianMarbleMat);
  sanctPool.position.set(0, 2.69, -175.5);
  const sanctPoolRim = new THREE.Mesh(new THREE.TorusGeometry(6.75, 0.07, 8, 40), amberGoldMat);
  sanctPoolRim.rotation.x = Math.PI / 2;
  sanctPoolRim.position.set(0, 2.80, -175.5);
  const sanctBed = new THREE.Mesh(new THREE.CircleGeometry(6.35, 8), basaltMirrorBedMat);
  sanctBed.rotation.x = -Math.PI / 2;
  sanctBed.position.set(0, 2.77, -175.5);
  const sanctWater = new THREE.Mesh(new THREE.CircleGeometry(6.3, 8), waterFlatMat);
  sanctWater.rotation.x = -Math.PI / 2;
  sanctWater.position.set(0, 2.81, -175.5);
  sanctWater.userData.dynamic = true;
  const innerDais = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.78, 0.38, 8), obsidianMarbleMat);
  innerDais.position.set(0, 2.86, -175.5);
  const innerDaisRim = new THREE.Mesh(new THREE.TorusGeometry(3.52, 0.055, 8, 32), emissiveAmberMat);
  innerDaisRim.rotation.x = Math.PI / 2;
  innerDaisRim.position.set(0, 3.06, -175.5);
  group.add(sanctPool, sanctPoolRim, sanctBed, sanctWater, innerDais, innerDaisRim);

  // 8 Fluted Obsidian-Titanium & Gold Sanctuary Pavilion Columns (Instanced!)
  const pavColTransforms = [];
  const pavColGlows = [];
  const pavArchBridges = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cx = Math.cos(a) * 4.6;
    const cz = -175.5 + Math.sin(a) * 4.6;
    pavColTransforms.push({ x: cx, y: 6.1, z: cz });
    pavColGlows.push({ x: Math.cos(a) * 4.35, y: 6.1, z: -175.5 + Math.sin(a) * 4.35, ry: -a });
    const aNext = ((i + 1) / 8) * Math.PI * 2 + Math.PI / 8;
    const mx = (cx + Math.cos(aNext) * 4.6) * 0.5;
    const mz = (cz + (-175.5 + Math.sin(aNext) * 4.6)) * 0.5;
    pavArchBridges.push({ x: mx, y: 9.45, z: mz, ry: -((a + aNext) * 0.5) + Math.PI / 2 });
  }
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.24, 0.3, 6.8, 8), anodizedDarkMat, pavColTransforms, true, true));
  group.add(createInstancedBatch(new THREE.BoxGeometry(0.08, 6.2, 0.08), emissiveAmberMat, pavColGlows, false, false));
  group.add(createInstancedBatch(new THREE.BoxGeometry(3.45, 0.52, 0.42), frostedGlassCyanMat, pavArchBridges, false, false));

  // GRAND LEGACY CITADEL SPIRE (Multi-Tiered Obsidian, Frosted-Glass & Gold Tower -> 27m Apex!)
  const legacySpireGrp = new THREE.Group();
  legacySpireGrp.position.set(0, 9.6, -175.5);

  // Tier 1: Chamfered Obsidian-Gold Drum + Translucent Frosted-Glass Ribbed Celestial Dome
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.8, 0.95, 16), anodizedDarkMat);
  const drumGold1 = new THREE.Mesh(new THREE.TorusGeometry(4.78, 0.1, 8, 40), amberGoldMat);
  drumGold1.rotation.x = Math.PI / 2;
  drumGold1.position.y = -0.45;
  const drumGold2 = new THREE.Mesh(new THREE.TorusGeometry(4.62, 0.1, 8, 40), amberGoldMat);
  drumGold2.rotation.x = Math.PI / 2;
  drumGold2.position.y = 0.45;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(4.55, 24, 16, 0, Math.PI * 2, 0.22, Math.PI * 0.42),
    frostedGlassCyanMat
  );
  dome.scale.set(1, 1.15, 1);
  dome.position.y = 0.4;
  legacySpireGrp.add(drum, drumGold1, drumGold2, dome);

  // 8 Brushed-Gold Meridional Arch Ribs curving up the frosted dome into the central spire
  for (let r = 0; r < 8; r++) {
    const a = (r / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(4.62, 0.08, 6, 20, Math.PI * 0.44), amberGoldMat);
    rib.rotation.y = a;
    rib.position.y = 0.4;
    legacySpireGrp.add(rib);
  }

  // Tier 2: Soaring Tapered Multi-Tiered Obsidian, Frosted-Glass & Gold Spire Shaft
  const spireCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 2.25, 1.2, 8), anodizedDarkMat);
  spireCollar.position.y = 5.2;
  const spireShaftLower = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.55, 4.8, 8), anodizedDarkMat);
  spireShaftLower.position.y = 8.0;
  const spireGlassCore = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.28, 3.6, 8), frostedGlassCyanMat);
  spireGlassCore.position.y = 8.1;
  const spireShaftUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.85, 4.6, 8), amberGoldMat);
  spireShaftUpper.position.y = 12.2;
  legacySpireGrp.add(spireCollar, spireShaftLower, spireGlassCore, spireShaftUpper);

  // 4 Vertical Titanium-Gold Exoskeleton Spire Fins + Cyan Conduits
  for (let f = 0; f < 4; f++) {
    const fa = (f / 4) * Math.PI * 2 + Math.PI / 4;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 8.8, 0.55), brushedTitaniumMat);
    fin.position.set(Math.cos(fa) * 1.15, 9.2, Math.sin(fa) * 1.15);
    fin.rotation.y = -fa;
    const conduit = new THREE.Mesh(new THREE.BoxGeometry(0.08, 8.2, 0.12), f % 2 === 0 ? emissiveCyanMat : emissiveAmberMat);
    conduit.position.set(Math.cos(fa) * 1.44, 9.2, Math.sin(fa) * 1.44);
    conduit.rotation.y = -fa;
    legacySpireGrp.add(fin, conduit);
  }

  // TRIPLE COUNTER-ROTATING FRESNEL CELESTIAL RINGS (Crowning the Grand Legacy Spire!)
  const celestialRing1 = new THREE.Mesh(new THREE.TorusGeometry(4.25, 0.095, 10, 48), holoCyanMat);
  celestialRing1.position.y = 7.4;
  celestialRing1.rotation.x = Math.PI / 2 - 0.34;
  const celestialRing1Trim = new THREE.Mesh(new THREE.TorusGeometry(4.36, 0.04, 8, 48), amberGoldMat);
  celestialRing1.add(celestialRing1Trim);
  celestialRing1.userData.dynamic = true;

  const celestialRing2 = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.085, 10, 44), holoAmberMat);
  celestialRing2.position.y = 9.2;
  celestialRing2.rotation.x = Math.PI / 2 + 0.42;
  celestialRing2.userData.dynamic = true;

  const celestialRing3 = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.075, 10, 40), holoVioletMat);
  celestialRing3.position.y = 11.2;
  celestialRing3.rotation.x = Math.PI / 2 - 0.48;
  celestialRing3.userData.dynamic = true;
  legacySpireGrp.add(celestialRing1, celestialRing2, celestialRing3);

  // LEVITATING HOLOGRAPHIC 8-POINTED PERSIAN AI STAR EMBLEM AT APEX (world y ~ 25.0m!)
  const starEmblemGrp = new THREE.Group();
  starEmblemGrp.position.y = 15.4;
  const starCore1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), emissiveAmberMat);
  const starCore2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), amberGoldMat);
  starCore2.rotation.y = Math.PI / 4;
  starCore2.rotation.x = Math.PI / 4;
  const starHoloAura = new THREE.Mesh(new THREE.OctahedronGeometry(1.45, 0), holoCyanMat);
  const starHalo = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.055, 8, 36), holoAmberMat);
  starEmblemGrp.add(starCore1, starCore2, starHoloAura, starHalo);
  starEmblemGrp.userData.dynamic = true;
  legacySpireGrp.add(starEmblemGrp);

  group.add(legacySpireGrp);

  // Holy Quran Pedestal, Golden Rahle & Illuminated Pages (Exact Collider: 0, -175.5, r=1.6)
  const quranPed = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.4, 1.15, 8), obsidianMarbleMat);
  quranPed.position.set(0, 3.4, -175.5);
  const quranPedTrim = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.05, 8, 28), amberGoldMat);
  quranPedTrim.rotation.x = Math.PI / 2;
  quranPedTrim.position.set(0, 3.98, -175.5);
  group.add(quranPed, quranPedTrim);
  navigator.addCircleCollider(0, -175.5, 1.6, 2.0, 6.0);

  [-0.35, 0.35].forEach((_, idx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.65, 0.12), amberGoldMat);
    leg.position.set(0, 4.2, -175.5);
    leg.rotation.x = idx === 0 ? 0.52 : -0.52;
    group.add(leg);
  });

  const pageTex = createQuranPageTexture();
  tracker.textures.push(pageTex);
  const pageMat = trackMat(new THREE.MeshStandardMaterial({
    map: pageTex,
    emissive: 0xfff3d1,
    emissiveMap: pageTex,
    emissiveIntensity: 0.24,
    roughness: 0.62
  }));
  [-0.58, 0.58].forEach((px, idx) => {
    const cover = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 1.55), amberGoldMat);
    cover.position.set(px, 4.46, -175.5);
    cover.rotation.z = idx === 0 ? -0.28 : 0.28;
    const page = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.07, 1.44), pageMat);
    page.position.set(px * 0.98, 4.52, -175.5);
    page.rotation.z = idx === 0 ? -0.28 : 0.28;
    group.add(cover, page);
  });
  navigator.addLightAnchor(0, 6.8, -174.8, 0xffd984, 5.8, 16, false);

  // Dramatic Dual-Layer Volumetric Sanctuary Light Shaft pouring down onto the Holy Quran
  const quranShaftOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 3.25, 12.2, 24, 1, true),
    makeShaftMat(shared, 0xffe49e, 0.14, tracker)
  );
  quranShaftOuter.position.set(0, 9.0, -175.5);
  quranShaftOuter.userData.dynamic = true;
  const quranShaftInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 1.55, 13.5, 20, 1, true),
    makeShaftMat(shared, 0x00f0ff, 0.09, tracker)
  );
  quranShaftInner.position.set(0, 9.6, -175.5);
  quranShaftInner.userData.dynamic = true;
  group.add(quranShaftOuter, quranShaftInner);

  // Nahj al-Balagha Bilingual EN/FA Calligraphy Monolith (-7.4, 4.4, -173.4, exact collider r=2.1)
  const nahjENTex = createNahjCalligraphyTexture('EN');
  const nahjFATex = createNahjCalligraphyTexture('FA');
  tracker.textures.push(nahjENTex.map, nahjENTex.emissiveMap, nahjFATex.map, nahjFATex.emissiveMap);
  const nahjMat = trackMat(new THREE.MeshStandardMaterial({
    map: nahjENTex.map,
    emissive: 0xf4c059,
    emissiveMap: nahjENTex.emissiveMap,
    emissiveIntensity: 0.54,
    roughness: 0.42,
    metalness: 0.14
  }));
  const nahjGrp = new THREE.Group();
  nahjGrp.position.set(-7.4, 4.4, -173.4);
  nahjGrp.rotation.y = 0.52;
  const nahjSteleBack = new THREE.Mesh(new THREE.BoxGeometry(4.85, 2.9, 0.42), amberGoldMat);
  nahjSteleBack.castShadow = true;
  const nahjSteleFace = new THREE.Mesh(new THREE.PlaneGeometry(4.85, 2.9), nahjMat);
  nahjSteleFace.position.z = 0.214;
  nahjSteleFace.userData.dynamic = true;
  const nahjBase = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.45, 0.72), obsidianMarbleMat);
  nahjBase.position.y = -1.62;
  const nahjGlassCrown = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 0.65), frostedGlassCyanMat);
  nahjGlassCrown.position.y = 1.62;
  nahjGrp.add(nahjSteleBack, nahjSteleFace, nahjBase, nahjGlassCrown);
  group.add(nahjGrp);
  navigator.addCircleCollider(-7.4, -173.4, 2.1, 2.0, 6.0);

  // Merge all static fountain/canal curbs, waterwalls, entry arch, pavilions, Zulfiqar sword, Grand Legacy Spire & plaque backings!
  mergeStaticGroupByMaterial(group);

  // =========================================================================
  // 10. BILINGUAL SWITCH, BIOME CULLING / DISPOSAL & SANCTUARY ANIMATION LOOP
  // =========================================================================
  let camxWake = 0.22;
  let sahWake = 0.22;

  return {
    group,
    boundsZ: [-188.0, -124.0],
    setLanguage(lang) {
      const tex = lang === 'FA' ? nahjFATex : nahjENTex;
      nahjMat.map = tex.map;
      nahjMat.emissiveMap = tex.emissiveMap;
      nahjMat.needsUpdate = true;
    },
    update(dt, time, heroPos) {
      for (let i = 0; i < waterUniforms.length; i++) {
        waterUniforms[i].value = time;
      }
      if (!sharedTimeUniform) {
        mistGpu.update(time);
        fireflyGpu.update(time);
      }

      // Fountain halo subtle breathing rotation
      fountainHalo.rotation.z = time * 0.45;
      fountainHalo.position.y = 3.85 + Math.sin(time * 2.0) * 0.08;

      // Monument 1: CAMX Spire proximity wake
      const dCamx = Math.hypot(heroPos.x - 16.5, heroPos.z - (-141.5));
      camxWake = THREE.MathUtils.lerp(camxWake, dCamx < 8.0 ? 1.0 : 0.22, Math.min(1, dt * 3.2));
      camxMat.emissiveIntensity = 0.30 + camxWake * 0.32;
      camxSpire.rotation.y += (0.45 + camxWake * 1.25) * dt;
      camxSpire.position.y = 4.65 + Math.sin(time * 2.3) * 0.12 + camxWake * 0.2;
      spireRing1.rotation.z += (0.5 + camxWake * 0.9) * dt;
      spireRing2.rotation.z -= (0.4 + camxWake * 0.8) * dt;
      if (camxHolo && camxHolo.uniforms && camxHolo.uniforms.uHighlight) camxHolo.uniforms.uHighlight.value = camxWake;
      camxBeacon.setWake(camxWake);
      camxBeacon.update(time);

      // Monument 2: Sahifeh Borhan Pavilion proximity wake
      const dSah = Math.hypot(heroPos.x - 16.5, heroPos.z - (-158.5));
      sahWake = THREE.MathUtils.lerp(sahWake, dSah < 8.2 ? 1.0 : 0.22, Math.min(1, dt * 3.2));
      sahMat.emissiveIntensity = 0.30 + sahWake * 0.32;
      sahPrism.rotation.y += (0.35 + sahWake * 0.9) * dt;
      sahPrism.position.y = 3.65 + Math.sin(time * 2.1 + 1.0) * 0.1;
      sahHalo1.rotation.z += (0.5 + sahWake * 0.8) * dt;
      sahHalo2.rotation.z -= (0.45 + sahWake * 0.7) * dt;
      if (sahHolo && sahHolo.uniforms && sahHolo.uniforms.uHighlight) sahHolo.uniforms.uHighlight.value = sahWake;
      sahBeacon.setWake(sahWake);
      sahBeacon.update(time);

      // Monument 3: Zulfiqar & Agate Ring serene motion
      zulfHalo.rotation.z = time * 0.35;
      zulfBeacon.setWake(0.45 + Math.sin(time * 1.4) * 0.15);
      zulfBeacon.update(time);
      ringPivot.rotation.y = time * 0.62;
      ringPivot.position.y = 4.15 + Math.sin(time * 2.1) * 0.08;
      ringOrbit.rotation.z = -time * 0.9;

      // Grand Legacy Citadel Spire: Triple Counter-Rotating Celestial Rings + Levitating AI Star Emblem
      celestialRing1.rotation.z = time * 0.32;
      celestialRing2.rotation.z = -time * 0.46;
      celestialRing3.rotation.z = time * 0.64;
      starEmblemGrp.rotation.y = time * 0.55;
      starEmblemGrp.position.y = 15.4 + Math.sin(time * 1.7) * 0.22;
      starHalo.rotation.x = time * 0.48;
      starHalo.rotation.y = -time * 0.36;
    },
    dispose() {
      const disposedGeos = new Set();
      for (let i = 0; i < tracker.disposables.length; i++) {
        const d = tracker.disposables[i];
        if (d && typeof d.dispose === 'function') d.dispose();
      }
      group.traverse((obj) => {
        if (obj.geometry && !disposedGeos.has(obj.geometry)) {
          disposedGeos.add(obj.geometry);
          obj.geometry.dispose();
        }
      });
      for (let i = 0; i < tracker.textures.length; i++) {
        if (tracker.textures[i]) tracker.textures[i].dispose();
      }
      for (let i = 0; i < tracker.materials.length; i++) {
        if (tracker.materials[i]) tracker.materials[i].dispose();
      }
      if (group.parent) group.parent.remove(group);
    }
  };
}
