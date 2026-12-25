import * as THREE from 'three';
import { createMonumentPlaqueTexture } from '../textures.js?v=4.1';
import { createInstancedBatch, mergeStaticGroupByMaterial } from '../batcher.js?v=4.1';

function createPlaqueMat(shared, { eyebrow, title, lines, accentHex, baseHex, borderHex, textHex }, tracker = null) {
  if (shared && typeof shared.createPlaqueMaterial === 'function') {
    const mat = shared.createPlaqueMaterial({ eyebrow, title, lines, accentHex });
    mat.emissiveIntensity = 0.34;
    return mat;
  }
  const tex = createMonumentPlaqueTexture({ eyebrow, title, lines, baseHex, borderHex, textHex });
  const mat = new THREE.MeshStandardMaterial({
    map: tex.map,
    emissive: new THREE.Color(borderHex),
    emissiveMap: tex.emissiveMap,
    emissiveIntensity: 0.34,
    roughness: 0.38,
    metalness: 0.15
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
    roughness: 0.15,
    metalness: 0.3,
    side: THREE.DoubleSide
  });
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
    opacity: 0.16,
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

function createQuantumArch(mats, span = 11.4, height = 8.4, accentEmissive = null, holoMat = null) {
  const { anodizedDarkMat, brushedTitaniumMat, frostedGlassMat, emissiveVioletMat, emissiveCyanMat } = mats;
  const emPrimary = accentEmissive || emissiveVioletMat;
  const grp = new THREE.Group();
  const half = span * 0.5 + 0.65;

  [-half, half].forEach(px => {
    const sign = Math.sign(px);
    // Obsidian tapered monolith pylon
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.3, height + 1.4, 1.5), anodizedDarkMat);
    core.position.set(px, (height + 1.4) * 0.5, 0);
    core.castShadow = true;
    core.receiveShadow = true;
    grp.add(core);

    // Chamfered brushed-titanium corner blades
    [-0.62, 0.62].forEach(dz => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, height + 2.2, 0.22), brushedTitaniumMat);
      fin.position.set(px + sign * 0.62, (height + 2.2) * 0.5, dz);
      fin.castShadow = true;
      grp.add(fin);
    });

    // Recessed vertical neural conduit light strip facing corridor
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.1, height - 0.6, 0.16), emPrimary);
    strip.position.set(px - sign * 0.66, height * 0.5, 0);
    grp.add(strip);

    // Upper glowing cyan cap beacon
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 0.32), emissiveCyanMat);
    cap.position.set(px, height + 1.85, 0);
    grp.add(cap);
  });

  // Cantilevered obsidian & brushed-titanium main lintel beam
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(span + 3.2, 0.72, 1.65), anodizedDarkMat);
  lintel.position.set(0, height + 0.36, 0);
  lintel.castShadow = true;
  grp.add(lintel);

  // Frosted-glass observation deck fin floating above lintel
  const glassCanopy = new THREE.Mesh(new THREE.BoxGeometry(span + 2.4, 0.22, 2.5), frostedGlassMat);
  glassCanopy.position.set(0, height + 1.02, 0);
  grp.add(glassCanopy);

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(span + 3.5, 0.14, 0.24), brushedTitaniumMat);
  topTrim.position.set(0, height + 1.24, 0.95);
  const topTrimBack = topTrim.clone();
  topTrimBack.position.z = -0.95;
  grp.add(topTrim, topTrimBack);

  // Glowing underside conduit channel
  const underLight = new THREE.Mesh(new THREE.BoxGeometry(span + 0.2, 0.08, 0.16), emissiveCyanMat);
  underLight.position.set(0, height - 0.04, 0);
  grp.add(underLight);

  // Holographic attention-matrix arch chevrons suspended beneath lintel
  if (holoMat) {
    const matrixBlade = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.86, 1.15), holoMat);
    matrixBlade.position.set(0, height - 0.68, 0);
    grp.add(matrixBlade);

    // Flanking corner knee-braces
    [-1, 1].forEach(s => {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.36), brushedTitaniumMat);
      brace.position.set(s * (span * 0.5 - 0.55), height - 0.62, 0);
      brace.rotation.z = s * 0.68;
      grp.add(brace);
    });
  }

  return grp;
}

export function buildSpace3Academia(scene, navigator, shared = {}) {
  const group = new THREE.Group();
  scene.add(group);

  const tracker = { materials: [], textures: [], disposables: [] };
  const trackMat = (m) => { tracker.materials.push(m); return m; };

  // Obsidian Neural Atelier Material Palette (from shared contract, with safe fallbacks)
  const obsidianFloorMat = shared.obsidianFloorMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x101521, roughness: 0.38, metalness: 0.28 }));
  const obsidianWallMat = shared.obsidianWallMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x0d111b, roughness: 0.48, metalness: 0.24 }));
  const obsidianMarbleMat = shared.obsidianMarbleMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x161d2c, roughness: 0.26, metalness: 0.22 }));
  const brushedTitaniumMat = shared.brushedTitaniumMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x8b98ad, roughness: 0.28, metalness: 0.86 }));
  const anodizedDarkMat = shared.anodizedDarkMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x141925, roughness: 0.32, metalness: 0.78 }));
  const frostedGlassMat = shared.frostedGlassMat || trackMat(new THREE.MeshPhysicalMaterial({ color: 0x1a2840, roughness: 0.16, metalness: 0.1, transparent: true, opacity: 0.56 }));
  const frostedGlassCyanMat = shared.frostedGlassCyanMat || trackMat(new THREE.MeshPhysicalMaterial({ color: 0x0e3a52, roughness: 0.14, metalness: 0.12, transparent: true, opacity: 0.58 }));
  const amberGoldMat = shared.amberGoldMat || trackMat(new THREE.MeshStandardMaterial({ color: 0xffb84d, roughness: 0.22, metalness: 0.90 }));
  const emissiveCyanMat = shared.emissiveCyanMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.65, roughness: 0.2 }));
  const emissiveVioletMat = shared.emissiveVioletMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x7b61ff, emissive: 0x7b61ff, emissiveIntensity: 1.55, roughness: 0.2 }));
  const emissiveAmberMat = shared.emissiveAmberMat || trackMat(new THREE.MeshStandardMaterial({ color: 0xffb84d, emissive: 0xffb84d, emissiveIntensity: 1.55, roughness: 0.2 }));
  const holoCyanMat = shared.holoCyanMat || makeHoloMat(shared, { color: 0x00f0ff, secondaryColor: 0x7b61ff, opacity: 0.62 }, 0x00f0ff, tracker);
  const holoVioletMat = shared.holoVioletMat || makeHoloMat(shared, { color: 0x7b61ff, secondaryColor: 0x00f0ff, opacity: 0.62 }, 0x7b61ff, tracker);
  const holoAmberMat = shared.holoAmberMat || makeHoloMat(shared, { color: 0xffb84d, secondaryColor: 0x00f0ff, opacity: 0.62 }, 0xffb84d, tracker);

  const archMats = { anodizedDarkMat, brushedTitaniumMat, frostedGlassMat, emissiveVioletMat, emissiveCyanMat };
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  // =========================================================================
  // 1. OBSIDIAN NEURAL PULSE FLOORS, STAIRS & WESTERN SHORTCUT VIADUCT
  //    (Strict non-overlapping slab topology matching WALK_ZONES!)
  // =========================================================================
  const floorBlocks = [
    { x: 0, y: 2.0, z: -39.5, sx: 23.0, sy: 0.8, sz: 8.0 },      // acad_south (y=2.4)
    { x: 0, y: 2.0, z: -51.75, sx: 24.0, sy: 0.8, sz: 16.5 },    // acad_central (y=2.4)
    { x: -18.25, y: 2.0, z: -51.25, sx: 12.5, sy: 0.8, sz: 21.5 }, // acad_west (y=2.4)
    { x: 18.25, y: 2.0, z: -51.25, sx: 12.5, sy: 0.8, sz: 21.5 },  // acad_east (y=2.4)
    { x: 0, y: 2.8, z: -66.5, sx: 21.6, sy: 0.8, sz: 8.0 }       // acad_ut_dais (y=3.2)
  ];
  group.add(createInstancedBatch(unitBox, obsidianFloorMat, floorBlocks, false, true));

  // Stepped Obsidian-Marble Stairs + Western Viaduct Deck
  const stairBlocks = [];
  const stairGlowStrips = [];
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const sy = THREE.MathUtils.lerp(2.45, 3.18, t);
    const sz = THREE.MathUtils.lerp(-59.8, -62.6, t);
    stairBlocks.push({ x: 0, y: sy - 0.14, z: sz, sx: 13.0, sy: 0.28, sz: 0.84 });
    stairGlowStrips.push({ x: 0, y: sy - 0.02, z: sz + 0.42, sx: 12.2, sy: 0.045, sz: 0.05 });
  }
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const sy = THREE.MathUtils.lerp(3.15, 1.48, t);
    const sz = THREE.MathUtils.lerp(-70.4, -76.6, t);
    stairBlocks.push({ x: 0, y: sy - 0.17, z: sz, sx: 10.0, sy: 0.34, sz: 0.8 });
    stairGlowStrips.push({ x: 0, y: sy - 0.02, z: sz - 0.4, sx: 9.2, sy: 0.045, sz: 0.05 });
  }
  const viaductGuardPosts = [];
  for (let i = 0; i < 13; i++) {
    const t = i / 12;
    const sy = THREE.MathUtils.lerp(2.38, 1.48, t);
    const sz = THREE.MathUtils.lerp(-62.0, -84.4, t);
    stairBlocks.push({ x: -21.5, y: sy - 0.24, z: sz, sx: 4.2, sy: 0.48, sz: 1.9 });
    stairGlowStrips.push({ x: -23.52, y: sy + 0.02, z: sz, sx: 0.08, sy: 0.05, sz: 1.85 });
    stairGlowStrips.push({ x: -19.48, y: sy + 0.02, z: sz, sx: 0.08, sy: 0.05, sz: 1.85 });
    if (i % 3 === 0) {
      viaductGuardPosts.push({ x: -23.5, y: sy + 0.55, z: sz, sx: 0.14, sy: 1.1, sz: 0.14 });
    }
  }
  group.add(createInstancedBatch(unitBox, obsidianMarbleMat, stairBlocks, true, true));
  group.add(createInstancedBatch(unitBox, emissiveCyanMat, stairGlowStrips, false, false));
  group.add(createInstancedBatch(unitBox, brushedTitaniumMat, viaductGuardPosts, false, false));

  // Ceremonial Obsidian-Titanium Floor Conduit Runners (Zero Z-Fighting at y=2.416)
  const runnerTitanium = [
    { x: -1.85, y: 2.416, z: -42.5, sx: 0.14, sy: 0.032, sz: 12.2 },
    { x: 1.85, y: 2.416, z: -42.5, sx: 0.14, sy: 0.032, sz: 12.2 },
    { x: -1.85, y: 2.416, z: -57.4, sx: 0.14, sy: 0.032, sz: 4.6 },
    { x: 1.85, y: 2.416, z: -57.4, sx: 0.14, sy: 0.032, sz: 4.6 },
    { x: -10.4, y: 2.416, z: -50.2, sx: 11.4, sy: 0.032, sz: 0.12 },
    { x: -10.4, y: 2.416, z: -52.8, sx: 11.4, sy: 0.032, sz: 0.12 },
    { x: 10.4, y: 2.416, z: -50.2, sx: 11.4, sy: 0.032, sz: 0.12 },
    { x: 10.4, y: 2.416, z: -52.8, sx: 11.4, sy: 0.032, sz: 0.12 }
  ];
  group.add(createInstancedBatch(unitBox, brushedTitaniumMat, runnerTitanium, false, true));

  const runnerVioletGlow = [
    { x: 0, y: 2.414, z: -41.5, sx: 0.16, sy: 0.025, sz: 11.0 },
    { x: -10.4, y: 2.414, z: -51.5, sx: 11.0, sy: 0.025, sz: 0.14 },
    { x: 10.4, y: 2.414, z: -51.5, sx: 11.0, sy: 0.025, sz: 0.14 },
    { x: 0, y: 3.214, z: -64.2, sx: 14.0, sy: 0.025, sz: 0.12 }
  ];
  group.add(createInstancedBatch(unitBox, emissiveVioletMat, runnerVioletGlow, false, false));

  // =========================================================================
  // 2. HOLOGRAPHIC ATTENTION-MATRIX ARCHWAYS (Wide Clear Spans)
  // =========================================================================
  const entryArch = createQuantumArch(archMats, 11.4, 8.6, emissiveVioletMat, holoVioletMat);
  entryArch.position.set(0, 2.4, -36.5);
  group.add(entryArch);

  [-11.9, 11.9].forEach((ax, i) => {
    const wingArch = createQuantumArch(
      archMats,
      8.6,
      7.2,
      i === 0 ? emissiveCyanMat : emissiveAmberMat,
      i === 0 ? holoCyanMat : holoAmberMat
    );
    wingArch.position.set(ax, 2.4, -51.5);
    wingArch.rotation.y = Math.PI / 2;
    group.add(wingArch);
  });

  // =========================================================================
  // 3. TOWERING AI RESEARCH MONOLITH TOWERS (10 Skyline Towers — Instanced!)
  // =========================================================================
  const towerSpecs = [
    // West flank monoliths
    { x: -27.2, z: -40.5, baseY: 1.5, h: 19.5, w: 3.2, accent: 'cyan' },
    { x: -27.5, z: -51.5, baseY: 1.5, h: 25.5, w: 3.8, accent: 'violet' },
    { x: -27.2, z: -62.5, baseY: 1.5, h: 21.0, w: 3.4, accent: 'cyan' },
    // East flank monoliths
    { x: 27.2, z: -40.5, baseY: 1.5, h: 19.5, w: 3.2, accent: 'violet' },
    { x: 27.5, z: -51.5, baseY: 1.5, h: 25.5, w: 3.8, accent: 'amber' },
    { x: 27.2, z: -62.5, baseY: 1.5, h: 21.0, w: 3.4, accent: 'violet' },
    // North Faculty Dais Mega-Spires (dramatic horizon focal backdrop!)
    { x: -14.0, z: -70.5, baseY: 2.0, h: 27.5, w: 3.6, accent: 'violet' },
    { x: 14.0, z: -70.5, baseY: 2.0, h: 27.5, w: 3.6, accent: 'cyan' },
    // South flanking sentinel towers (outside walk zone, framing entry)
    { x: -14.2, z: -36.5, baseY: 1.6, h: 15.0, w: 2.6, accent: 'violet' },
    { x: 14.2, z: -36.5, baseY: 1.6, h: 15.0, w: 2.6, accent: 'cyan' }
  ];

  const tCores = [];
  const tExoRibs = [];
  const tGlassDecks = [];
  const tCyanStrips = [];
  const tVioletStrips = [];
  const tAmberStrips = [];
  const tMasts = [];

  for (const tw of towerSpecs) {
    // Stepped obsidian-anodized monolith body (lower broad tier + upper tapered shaft)
    tCores.push({ x: tw.x, y: tw.baseY + tw.h * 0.28, z: tw.z, sx: tw.w, sy: tw.h * 0.56, sz: tw.w });
    tCores.push({ x: tw.x, y: tw.baseY + tw.h * 0.74, z: tw.z, sx: tw.w * 0.72, sy: tw.h * 0.44, sz: tw.w * 0.72 });

    // 4 Chamfered brushed-titanium corner exoskeleton blades
    const r = tw.w * 0.52;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      tExoRibs.push({
        x: tw.x + sx * r,
        y: tw.baseY + tw.h * 0.52,
        z: tw.z + sz * r,
        sx: 0.24,
        sy: tw.h * 1.04,
        sz: 0.24
      });
    });

    // Two cantilevered frosted-glass observation deck rings
    tGlassDecks.push({ x: tw.x, y: tw.baseY + tw.h * 0.54, z: tw.z, sx: tw.w * 1.48, sy: 0.36, sz: tw.w * 1.48 });
    tGlassDecks.push({ x: tw.x, y: tw.baseY + tw.h * 0.84, z: tw.z, sx: tw.w * 1.18, sy: 0.28, sz: tw.w * 1.18 });

    // Vertical glowing light conduits along inward-facing facades
    const stripBucket = tw.accent === 'cyan' ? tCyanStrips : (tw.accent === 'amber' ? tAmberStrips : tVioletStrips);
    const inwardX = tw.x < 0 ? tw.w * 0.51 : -tw.w * 0.51;
    stripBucket.push({ x: tw.x + inwardX, y: tw.baseY + tw.h * 0.46, z: tw.z, sx: 0.12, sy: tw.h * 0.82, sz: 0.22 });
    stripBucket.push({ x: tw.x, y: tw.baseY + tw.h * 0.52, z: tw.z + tw.w * 0.51, sx: 0.22, sy: tw.h * 0.85, sz: 0.12 });
    // Crown tip glow
    stripBucket.push({ x: tw.x, y: tw.baseY + tw.h + 2.35, z: tw.z, sx: 0.24, sy: 1.35, sz: 0.24 });

    // Brushed titanium antenna mast
    tMasts.push({ x: tw.x, y: tw.baseY + tw.h + 1.2, z: tw.z, sx: 0.18, sy: 2.6, sz: 0.18 });
  }

  group.add(createInstancedBatch(unitBox, anodizedDarkMat, tCores, true, true));
  group.add(createInstancedBatch(unitBox, brushedTitaniumMat, tExoRibs, true, true));
  group.add(createInstancedBatch(unitBox, frostedGlassCyanMat, tGlassDecks, false, false));
  group.add(createInstancedBatch(unitBox, brushedTitaniumMat, tMasts, false, false));
  if (tCyanStrips.length) group.add(createInstancedBatch(unitBox, emissiveCyanMat, tCyanStrips, false, false));
  if (tVioletStrips.length) group.add(createInstancedBatch(unitBox, emissiveVioletMat, tVioletStrips, false, false));
  if (tAmberStrips.length) group.add(createInstancedBatch(unitBox, emissiveAmberMat, tAmberStrips, false, false));

  // =========================================================================
  // 4. INSTANCED HOLOGRAPHIC DATA ARCHIVES & NEURAL LIGHT PYLONS (Set-Dressing)
  // =========================================================================
  const archiveSpots = [
    { x: -23.6, y: 4.5, z: -44.0, ry: Math.PI / 2 },
    { x: -23.6, y: 4.5, z: -59.0, ry: Math.PI / 2 },
    { x: 23.6, y: 4.5, z: -44.0, ry: -Math.PI / 2 },
    { x: 23.6, y: 4.5, z: -59.0, ry: -Math.PI / 2 },
    { x: -16.0, y: 4.5, z: -61.3, ry: 0 },
    { x: 16.0, y: 4.5, z: -61.3, ry: 0 }
  ];
  group.add(createInstancedBatch(new THREE.BoxGeometry(4.4, 4.2, 0.72), anodizedDarkMat, archiveSpots, true, true));
  const archiveGlass = archiveSpots.map(s => ({
    x: s.x + Math.sin(s.ry) * 0.36,
    y: s.y,
    z: s.z + Math.cos(s.ry) * 0.36,
    ry: s.ry
  }));
  group.add(createInstancedBatch(new THREE.BoxGeometry(4.0, 3.6, 0.08), frostedGlassMat, archiveGlass, false, false));
  const archiveBars = [];
  archiveSpots.forEach(s => {
    for (let row = 0; row < 4; row++) {
      archiveBars.push({
        x: s.x + Math.sin(s.ry) * 0.3,
        y: s.y - 1.2 + row * 0.8,
        z: s.z + Math.cos(s.ry) * 0.3,
        ry: s.ry
      });
    }
  });
  group.add(createInstancedBatch(new THREE.BoxGeometry(3.6, 0.07, 0.1), emissiveCyanMat, archiveBars, false, false));

  // 10 Architectural Neural Light Pylons framing the hall & wings
  const pylonCoords = [
    [-9.5, -45.5], [9.5, -45.5], [-9.5, -57.5], [9.5, -57.5],
    [-6.8, -45.0], [6.8, -45.0], [-6.8, -58.0], [6.8, -58.0],
    [-14.2, -43.5], [14.2, -43.5]
  ];
  const pylonBases = pylonCoords.map(([x, z]) => ({ x, y: 2.75, z }));
  const pylonShafts = pylonCoords.map(([x, z]) => ({ x, y: 4.15, z }));
  const pylonCrystals = pylonCoords.map(([x, z], i) => ({ x, y: 5.75, z, ry: i * 0.5 }));
  const pylonRings = pylonCoords.map(([x, z], i) => ({ x, y: 5.75, z, rx: 0.42, ry: i * 0.7 }));

  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.28, 0.42, 0.7, 6), obsidianMarbleMat, pylonBases, true, true));
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.08, 0.13, 2.6, 6), brushedTitaniumMat, pylonShafts, true, false));
  group.add(createInstancedBatch(new THREE.OctahedronGeometry(0.24, 0), emissiveCyanMat, pylonCrystals, false, false));
  group.add(createInstancedBatch(new THREE.TorusGeometry(0.42, 0.032, 6, 18), brushedTitaniumMat, pylonRings, false, false));

  // =========================================================================
  // 5. FOUR TOWERING CAREER & RESEARCH MONUMENTS + BESPOKE 3D SYMBOLS
  //    (Strict coordinate, collider & plaque text preservation!)
  // =========================================================================
  const workExhibits = [];

  // -------------------------------------------------------------------------
  // ROLE I [PRIOR ROLE] (-18.0, -51.5): ARIAZ HOLDING
  // Symbol: Tri-Subsidiary Network Cluster & Orbital Telemetry Beacon
  // -------------------------------------------------------------------------
  const ariazGrp = new THREE.Group();
  ariazGrp.position.set(-18.0, 2.4, -51.5);
  ariazGrp.rotation.y = 0.55;

  const ariazBase1 = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.45, 0.42, 8), obsidianMarbleMat);
  ariazBase1.position.y = 0.21;
  ariazBase1.receiveShadow = true;
  const ariazBase2 = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.05, 0.28, 8), anodizedDarkMat);
  ariazBase2.position.y = 0.56;
  const ariazRingFloor = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.045, 8, 32), emissiveCyanMat);
  ariazRingFloor.rotation.x = Math.PI / 2;
  ariazRingFloor.position.y = 0.06;
  ariazGrp.add(ariazBase1, ariazBase2, ariazRingFloor);

  // Towering obsidian & frosted-glass monument monolith backdrop
  const ariazMonolith = new THREE.Mesh(new THREE.BoxGeometry(4.5, 6.2, 0.32), anodizedDarkMat);
  ariazMonolith.position.set(0, 3.6, -1.22);
  ariazMonolith.castShadow = true;
  const ariazGlassWing = new THREE.Mesh(new THREE.BoxGeometry(5.1, 5.4, 0.14), frostedGlassCyanMat);
  ariazGlassWing.position.set(0, 4.1, -1.42);
  [-2.35, 2.35].forEach(rx => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 7.1, 0.42), brushedTitaniumMat);
    rib.position.set(rx, 4.0, -1.22);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.07, 6.4, 0.12), emissiveCyanMat);
    glow.position.set(rx * 0.94, 4.0, -1.0);
    ariazGrp.add(rib, glow);
  });
  ariazGrp.add(ariazMonolith, ariazGlassWing);

  const ariazMat = createPlaqueMat(shared, {
    eyebrow: 'WORK EXPERIENCE I  ·  PRIOR ROLE',
    title: 'ARIAZ HOLDING — IT SPECIALIST',
    lines: ['IT & Network Infrastructure for 3 Subsidiaries', 'Internal Networks, Web Services & Operations'],
    accentHex: '#00f0ff',
    baseHex: '#0b1420',
    borderHex: '#00f0ff',
    textHex: '#d8f8ff'
  }, tracker);
  const ariazSteleBack = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.3, 0.24), brushedTitaniumMat);
  ariazSteleBack.position.set(0, 2.0, -0.92);
  const ariazSteleFace = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.3), ariazMat);
  ariazSteleFace.position.set(0, 2.0, -0.92 + 0.124);
  ariazSteleFace.userData.dynamic = true;
  ariazGrp.add(ariazSteleBack, ariazSteleFace);

  // 3D Symbol: Tri-Subsidiary Network Cluster + Orbital Telemetry Beacon (elevated & unmistakable)
  const ariazKinetic = new THREE.Group();
  ariazKinetic.position.set(0, 4.55, 0.25);
  const ariazHolo = makeHoloMat(shared, { color: 0x00f0ff, secondaryColor: 0x7b61ff, opacity: 0.7 }, 0x00f0ff, tracker);
  const subPositions = [[-0.82, 0.0, 0.42], [0, 0.28, -0.58], [0.82, 0.12, 0.42]];
  subPositions.forEach(([tx, ty, tz], idx) => {
    const h = 1.15 + idx * 0.28;
    const subTower = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.25, h, 6), anodizedDarkMat);
    subTower.position.set(tx, ty + h * 0.5 - 0.65, tz);
    const subSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, h * 0.45, 6), frostedGlassCyanMat);
    subSleeve.position.set(tx, ty + h * 0.45 - 0.65, tz);
    const subNode = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), emissiveCyanMat);
    subNode.position.set(tx, ty + h - 0.52, tz);
    ariazKinetic.add(subTower, subSleeve, subNode);
  });
  // Triangulated holographic data-link bridge ring
  const ariazOrbit1 = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.045, 8, 32), brushedTitaniumMat);
  ariazOrbit1.rotation.x = Math.PI / 2 - 0.28;
  ariazOrbit1.userData.dynamic = true;
  const ariazOrbit2 = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.055, 8, 36), ariazHolo);
  ariazOrbit2.rotation.x = Math.PI / 2 + 0.35;
  ariazOrbit2.userData.dynamic = true;
  ariazKinetic.add(ariazOrbit1, ariazOrbit2);
  mergeStaticGroupByMaterial(ariazKinetic);
  ariazKinetic.userData.dynamic = true;
  ariazGrp.add(ariazKinetic);

  const ariazBeacon = makeBeacon(shared, 0x00f0ff, 12.5, 0.36, tracker);
  ariazBeacon.group.position.set(0, 4.8, 0.25);
  ariazGrp.add(ariazBeacon.group);

  group.add(ariazGrp);
  navigator.addCircleCollider(-18.0, -51.5, 2.25, 1.5, 6.0);
  navigator.addLightAnchor(-18.0, 5.4, -51.5, 0x00f0ff, 5.8, 14, false);
  workExhibits.push({
    x: -18.0, z: -51.5, pMat: ariazMat, kin: ariazKinetic, holo: ariazHolo,
    beacon: ariazBeacon, baseY: 4.55, wake: 0, rings: [ariazOrbit1, ariazOrbit2]
  });

  // -------------------------------------------------------------------------
  // ROLE II [CONTRACT PROJECT] (0, -51.5): STAGE-BASED RECOMMENDER LEAD
  // Symbol: Holographic Neural Brain-Lattice Prism & Multi-Stage Astrolabe
  // -------------------------------------------------------------------------
  const recMedallion = new THREE.Mesh(new THREE.CylinderGeometry(4.55, 4.7, 0.1, 8), obsidianMarbleMat);
  recMedallion.position.set(0, 2.45, -51.5);
  recMedallion.receiveShadow = true;
  const recMedRing1 = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.05, 8, 48), emissiveVioletMat);
  recMedRing1.rotation.x = Math.PI / 2;
  recMedRing1.position.set(0, 2.51, -51.5);
  const recMedRing2 = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.04, 8, 40), emissiveCyanMat);
  recMedRing2.rotation.x = Math.PI / 2;
  recMedRing2.position.set(0, 2.51, -51.5);
  const recPed1 = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.62, 0.58, 8), anodizedDarkMat);
  recPed1.position.set(0, 2.79, -51.5);
  recPed1.castShadow = true;
  const recPed2 = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.05, 0.42, 8), obsidianMarbleMat);
  recPed2.position.set(0, 3.29, -51.5);
  group.add(recMedallion, recMedRing1, recMedRing2, recPed1, recPed2);

  // 4 Sculpted Titanium-Glass Sky-Fins cradling the central Neural Prism
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const fx = Math.cos(a) * 1.95;
    const fz = -51.5 + Math.sin(a) * 1.95;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.4, 0.46), brushedTitaniumMat);
    fin.position.set(fx, 5.4, fz);
    fin.rotation.y = -a;
    fin.castShadow = true;
    const finGlow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 4.8, 0.1), i % 2 === 0 ? emissiveVioletMat : emissiveCyanMat);
    finGlow.position.set(Math.cos(a) * 1.72, 5.4, -51.5 + Math.sin(a) * 1.72);
    finGlow.rotation.y = -a;
    group.add(fin, finGlow);
  }

  // 3D Symbol: Neural Brain-Lattice Prism + 3-Stage Algorithmic Compass Rings
  const recKinetic = new THREE.Group();
  recKinetic.position.set(0, 5.85, -51.5);
  const recHolo = makeHoloMat(shared, { color: 0x7b61ff, secondaryColor: 0x00f0ff, opacity: 0.72, fresnelPower: 2.2 }, 0x7b61ff, tracker);

  const brainCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.56, 1), emissiveCyanMat);
  const brainShell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), recHolo);
  const brainWireMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: true, transparent: true, opacity: 0.48 }));
  const brainWire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.06, 1),
    brainWireMat
  );
  const recRing1Grp = new THREE.Group();
  const recRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.068, 10, 42), brushedTitaniumMat);
  recRing1Grp.add(recRing1);
  const recRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.055, 10, 36), amberGoldMat);
  recRing2.rotation.x = 0.85;
  const recRing3 = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.055, 8, 44), recHolo);
  recRing3.rotation.x = Math.PI / 2 - 0.35;

  // 6 Orbiting Stage-Sorting Nodes merged rigidly with outer ring (7 -> 3 draw calls!)
  for (let n = 0; n < 6; n++) {
    const na = (n / 6) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), n % 2 === 0 ? emissiveCyanMat : emissiveVioletMat);
    node.position.set(Math.cos(na) * 1.75, Math.sin(na) * 1.75, 0);
    recRing1Grp.add(node);
  }
  mergeStaticGroupByMaterial(recRing1Grp);
  recRing1Grp.userData.dynamic = true;
  recKinetic.add(brainCore, brainShell, brainWire, recRing1Grp, recRing2, recRing3);
  recKinetic.userData.dynamic = true;
  group.add(recKinetic);

  const recBeacon = makeBeacon(shared, 0x7b61ff, 15.5, 0.5, tracker);
  recBeacon.group.position.set(0, 6.2, -51.5);
  group.add(recBeacon.group);

  // Sleek Tilted Obsidian-Glass Plaque Lectern on South Rim (sibling frame + plane inside Group!)
  const recMat = createPlaqueMat(shared, {
    eyebrow: 'WORK EXPERIENCE II  ·  CONTRACT PROJECT',
    title: 'STAGE-BASED RECOMMENDER LEAD',
    lines: ['Full 0-to-100 Product & Personalization Lifecycle'],
    accentHex: '#7b61ff',
    baseHex: '#0d1222',
    borderHex: '#7b61ff',
    textHex: '#e6e0ff'
  }, tracker);
  const recPlaqueGrp = new THREE.Group();
  recPlaqueGrp.position.set(0, 3.05, -48.95);
  recPlaqueGrp.rotation.x = -0.35;
  const recPlaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(3.45, 1.75, 0.14), anodizedDarkMat);
  const recPlaque = new THREE.Mesh(new THREE.PlaneGeometry(3.26, 1.58), recMat);
  recPlaque.position.set(0, 0, 0.08);
  recPlaque.userData.dynamic = true;
  recPlaqueGrp.add(recPlaqueFrame, recPlaque);
  group.add(recPlaqueGrp);

  navigator.addCircleCollider(0, -51.5, 2.55, 1.5, 6.0);
  navigator.addLightAnchor(0, 6.2, -51.5, 0x7b61ff, 6.8, 17, false);
  workExhibits.push({
    x: 0, z: -51.5, pMat: recMat, kin: recKinetic, holo: recHolo,
    beacon: recBeacon, baseY: 5.85, wake: 0, rings: [recRing1Grp, recRing2, recRing3]
  });

  // -------------------------------------------------------------------------
  // ROLE III [CURRENT ROLE] (+18.0, -51.5): PERARIN PARS — Enterprise AI Core
  // Symbol: Sovereign Crystal Prism & Cascading Data-Tower Rings
  // -------------------------------------------------------------------------
  const parGrp = new THREE.Group();
  parGrp.position.set(18.0, 2.4, -51.5);
  parGrp.rotation.y = -0.55;

  const parBase1 = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.45, 0.42, 8), obsidianMarbleMat);
  parBase1.position.y = 0.21;
  parBase1.receiveShadow = true;
  const parBase2 = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.05, 0.28, 8), anodizedDarkMat);
  parBase2.position.y = 0.56;
  const parRingFloor = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.045, 8, 32), emissiveAmberMat);
  parRingFloor.rotation.x = Math.PI / 2;
  parRingFloor.position.y = 0.06;
  parGrp.add(parBase1, parBase2, parRingFloor);

  const parMonolith = new THREE.Mesh(new THREE.BoxGeometry(4.5, 6.2, 0.32), anodizedDarkMat);
  parMonolith.position.set(0, 3.6, -1.22);
  parMonolith.castShadow = true;
  const parGlassWing = new THREE.Mesh(new THREE.BoxGeometry(5.1, 5.4, 0.14), frostedGlassMat);
  parGlassWing.position.set(0, 4.1, -1.42);
  [-2.35, 2.35].forEach(rx => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 7.1, 0.42), amberGoldMat);
    rib.position.set(rx, 4.0, -1.22);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.07, 6.4, 0.12), emissiveAmberMat);
    glow.position.set(rx * 0.94, 4.0, -1.0);
    parGrp.add(rib, glow);
  });
  parGrp.add(parMonolith, parGlassWing);

  const parMat = createPlaqueMat(shared, {
    eyebrow: 'WORK EXPERIENCE III  ·  CURRENT ROLE',
    title: 'PERARIN PARS — IT SPECIALIST',
    lines: ['Enterprise IT Operations & Digital Services', 'AI-Aware Systems & Applied Tech Initiatives'],
    accentHex: '#ffb84d',
    baseHex: '#15120e',
    borderHex: '#ffb84d',
    textHex: '#fff3d6'
  }, tracker);
  const parSteleBack = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.3, 0.24), amberGoldMat);
  parSteleBack.position.set(0, 2.0, -0.92);
  const parSteleFace = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.3), parMat);
  parSteleFace.position.set(0, 2.0, -0.92 + 0.124);
  parSteleFace.userData.dynamic = true;
  parGrp.add(parSteleBack, parSteleFace);

  // 3D Symbol: Enterprise AI Sovereign Prism + 4 Cascading Data-Tower Rings
  const parKinetic = new THREE.Group();
  parKinetic.position.set(0, 4.65, 0.25);
  const parHolo = makeHoloMat(shared, { color: 0xffb84d, secondaryColor: 0x00f0ff, opacity: 0.72 }, 0xffb84d, tracker);
  const parCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), amberGoldMat);
  parCore.scale.set(0.76, 1.95, 0.76);
  const parOuterPrism = new THREE.Mesh(new THREE.OctahedronGeometry(0.76, 0), parHolo);
  parOuterPrism.scale.set(0.84, 2.15, 0.84);
  parKinetic.add(parCore, parOuterPrism);

  const parCascadeRings = [];
  for (let r = 0; r < 4; r++) {
    const rad = 1.18 - r * 0.16;
    const cRing = new THREE.Mesh(
      new THREE.TorusGeometry(rad, 0.04, 8, 28),
      r % 2 === 0 ? emissiveAmberMat : brushedTitaniumMat
    );
    cRing.rotation.x = Math.PI / 2;
    cRing.position.y = -0.65 + r * 0.45;
    parKinetic.add(cRing);
    parCascadeRings.push(cRing);
  }
  const parTiltOrbit = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.045, 8, 32), parHolo);
  parTiltOrbit.rotation.x = 0.75;
  parKinetic.add(parTiltOrbit);
  parKinetic.userData.dynamic = true;
  parGrp.add(parKinetic);

  const parBeacon = makeBeacon(shared, 0xffb84d, 12.5, 0.36, tracker);
  parBeacon.group.position.set(0, 4.9, 0.25);
  parGrp.add(parBeacon.group);

  group.add(parGrp);
  navigator.addCircleCollider(18.0, -51.5, 2.25, 1.5, 6.0);
  navigator.addLightAnchor(18.0, 5.4, -51.5, 0xffb84d, 5.8, 14, false);
  workExhibits.push({
    x: 18.0, z: -51.5, pMat: parMat, kin: parKinetic, holo: parHolo,
    beacon: parBeacon, baseY: 4.65, wake: 0, rings: [parTiltOrbit], cascadeRings: parCascadeRings
  });

  // -------------------------------------------------------------------------
  // TEACHING — NORTH ELEVATED DAIS (0, -66.5, Y: 3.2): AI FACULTY INSTRUCTOR
  // Symbol: Levitating Holographic Codex & Algorithmic Golden Compass Crown
  // -------------------------------------------------------------------------
  const teachGrp = new THREE.Group();
  teachGrp.position.set(0, 3.2, -66.5);

  const teachPed1 = new THREE.Mesh(new THREE.CylinderGeometry(2.28, 2.6, 0.52, 8), obsidianMarbleMat);
  teachPed1.position.y = 0.26;
  const teachPed2 = new THREE.Mesh(new THREE.CylinderGeometry(1.82, 2.08, 0.34, 8), anodizedDarkMat);
  teachPed2.position.y = 0.68;
  const teachGlowRing = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.045, 8, 36), emissiveAmberMat);
  teachGlowRing.rotation.x = Math.PI / 2;
  teachGlowRing.position.y = 0.06;
  teachGrp.add(teachPed1, teachPed2, teachGlowRing);

  // Tri-blade frosted-glass & titanium triumphal backdrop behind lectern
  const teachCenterBlade = new THREE.Mesh(new THREE.BoxGeometry(5.2, 7.6, 0.34), anodizedDarkMat);
  teachCenterBlade.position.set(0, 4.2, -1.2);
  teachCenterBlade.castShadow = true;
  const teachGlassBack = new THREE.Mesh(new THREE.BoxGeometry(6.4, 6.8, 0.14), frostedGlassCyanMat);
  teachGlassBack.position.set(0, 4.6, -1.45);
  teachGrp.add(teachCenterBlade, teachGlassBack);
  [-2.85, 2.85].forEach(bx => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 8.6, 0.45), amberGoldMat);
    frame.position.set(bx, 4.5, -1.2);
    const conduit = new THREE.Mesh(new THREE.BoxGeometry(0.08, 7.8, 0.14), emissiveCyanMat);
    conduit.position.set(bx * 0.92, 4.5, -0.96);
    teachGrp.add(frame, conduit);
  });

  const teachMat = createPlaqueMat(shared, {
    eyebrow: 'ACADEMIC INSTRUCTION & MENTORSHIP',
    title: 'AI FACULTY & NATIONAL INSTRUCTOR',
    lines: ['Allameh Tabataba’i Univ. Faculty · Media Literacy Assoc. · UAST'],
    accentHex: '#ffb84d',
    baseHex: '#121726',
    borderHex: '#ffb84d',
    textHex: '#fff6d6'
  }, tracker);
  const teachSteleBack = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.3, 0.26), amberGoldMat);
  teachSteleBack.position.set(0, 2.72, -0.88);
  const teachSteleFace = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.3), teachMat);
  teachSteleFace.position.set(0, 2.72, -0.88 + 0.134);
  teachSteleFace.userData.dynamic = true;
  teachGrp.add(teachSteleBack, teachSteleFace);

  // 3D Symbol: Levitating Frosted-Glass Holographic Codex (low front lectern) + Algorithmic Crown overhead
  const teachHolo = makeHoloMat(shared, { color: 0x00f0ff, secondaryColor: 0xffb84d, opacity: 0.72 }, 0x00f0ff, tracker);
  const teachKinetic = new THREE.Group();
  teachKinetic.position.set(0, 1.32, 0.92);
  teachKinetic.scale.setScalar(0.76);
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.32, 8), amberGoldMat);
  const bookL = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.32, 0.08), frostedGlassCyanMat);
  bookL.position.set(-0.48, 0, 0.14);
  bookL.rotation.y = 0.36;
  const bookR = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.32, 0.08), frostedGlassCyanMat);
  bookR.position.set(0.48, 0, 0.14);
  bookR.rotation.y = -0.36;
  const pageHoloL = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.16), teachHolo);
  pageHoloL.position.set(-0.47, 0, 0.2);
  pageHoloL.rotation.y = 0.36;
  const pageHoloR = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.16), teachHolo);
  pageHoloR.position.set(0.47, 0, 0.2);
  pageHoloR.rotation.y = -0.36;
  teachKinetic.add(spine, bookL, bookR, pageHoloL, pageHoloR);
  mergeStaticGroupByMaterial(teachKinetic);
  teachKinetic.userData.dynamic = true;
  teachGrp.add(teachKinetic);

  // Algorithmic Compass Crown soaring above Teaching Lectern
  const teachCrown = new THREE.Group();
  teachCrown.position.set(0, 5.75, 0.0);
  const crownOuter = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.06, 10, 36), amberGoldMat);
  crownOuter.rotation.x = Math.PI / 2 - 0.32;
  const crownInner = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 8, 28), teachHolo);
  crownInner.rotation.x = Math.PI / 2 + 0.42;
  const crownStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), emissiveAmberMat);
  teachCrown.add(crownOuter, crownInner, crownStar);
  teachCrown.userData.dynamic = true;
  teachGrp.add(teachCrown);

  const teachBeacon = makeBeacon(shared, 0xffb84d, 14.5, 0.44, tracker);
  teachBeacon.group.position.set(0, 5.8, 0);
  teachGrp.add(teachBeacon.group);

  group.add(teachGrp);
  navigator.addCircleCollider(0, -66.5, 2.3, 2.5, 6.5);
  navigator.addLightAnchor(0, 6.6, -66.5, 0xffb84d, 6.2, 16, false);

  // Twin Sculpted Dais Monolith Columns at EXACT collider coords (±7.2, -66.5, r=0.7)
  [-7.2, 7.2].forEach((cx, idx) => {
    const colGrp = new THREE.Group();
    colGrp.position.set(cx, 3.2, -66.5);
    const colCore = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 10.6, 8), anodizedDarkMat);
    colCore.position.y = 5.3;
    colCore.castShadow = true;
    const colGlass1 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.85, 8), frostedGlassCyanMat);
    colGlass1.position.y = 3.8;
    const colGlass2 = colGlass1.clone();
    colGlass2.position.y = 7.4;
    const colGlow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 9.6, 0.14), idx === 0 ? emissiveVioletMat : emissiveCyanMat);
    colGlow.position.set(idx === 0 ? 0.48 : -0.48, 5.2, 0);
    const colCrownRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.05, 8, 24), amberGoldMat);
    colCrownRing.rotation.x = Math.PI / 2;
    colCrownRing.position.y = 10.85;
    const colTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), emissiveAmberMat);
    colTip.position.y = 11.4;
    colGrp.add(colCore, colGlass1, colGlass2, colGlow, colCrownRing, colTip);
    group.add(colGrp);
    navigator.addCircleCollider(cx, -66.5, 0.7, 2.5, 6.5);
  });

  // Merge all static quantum arches, monument backdrops, pedestals, plaque backings & dais columns!
  mergeStaticGroupByMaterial(group);

  // =========================================================================
  // 6. REAL-TIME ANIMATION & BIOME CULLING / DISPOSAL CONTRACT
  // =========================================================================
  let teachWake = 0.2;

  return {
    group,
    boundsZ: [-86.0, -35.0],
    update(dt, time, heroPos) {
      for (let i = 0; i < workExhibits.length; i++) {
        const w = workExhibits[i];
        const d = Math.hypot(heroPos.x - w.x, heroPos.z - w.z);
        const targetWake = d < 8.0 ? 1.0 : 0.22;
        w.wake = THREE.MathUtils.lerp(w.wake, targetWake, Math.min(1, dt * 3.5));

        // Keep plaque text razor-sharp below bloom threshold (<= 0.62)!
        w.pMat.emissiveIntensity = 0.28 + w.wake * 0.34;
        w.kin.rotation.y += (0.48 + w.wake * 1.45) * dt;
        w.kin.position.y = w.baseY + Math.sin(time * 2.1 + i * 1.4) * 0.12 + w.wake * 0.22;

        if (w.holo && w.holo.uniforms && w.holo.uniforms.uHighlight) {
          w.holo.uniforms.uHighlight.value = w.wake;
        }
        if (w.beacon) {
          w.beacon.setWake(w.wake);
          w.beacon.update(time);
        }
        if (w.rings) {
          if (w.rings[0]) w.rings[0].rotation.z += (0.55 + w.wake * 1.1) * dt;
          if (w.rings[1]) w.rings[1].rotation.y -= (0.72 + w.wake * 1.3) * dt;
          if (w.rings[2]) w.rings[2].rotation.z -= (0.35 + w.wake * 0.75) * dt;
        }
        if (w.cascadeRings) {
          for (let r = 0; r < w.cascadeRings.length; r++) {
            const wave = Math.sin(time * 3.0 - r * 1.15);
            w.cascadeRings[r].position.y = -0.65 + r * 0.45 + wave * 0.08 * (0.6 + w.wake);
            const sc = 1.0 + wave * 0.06 * (0.5 + w.wake);
            w.cascadeRings[r].scale.set(sc, sc, 1);
          }
        }
      }

      const dTeach = Math.hypot(heroPos.x, heroPos.z - (-66.5));
      teachWake = THREE.MathUtils.lerp(teachWake, dTeach < 8.2 ? 1.0 : 0.2, Math.min(1, dt * 3.2));
      teachMat.emissiveIntensity = 0.28 + teachWake * 0.34;
      teachKinetic.position.y = 1.32 + Math.sin(time * 2.4) * 0.08 + teachWake * 0.16;
      teachKinetic.rotation.y = Math.sin(time * 0.85) * 0.18;
      teachCrown.rotation.y += (0.45 + teachWake * 1.2) * dt;
      crownInner.rotation.z -= (0.6 + teachWake * 1.0) * dt;
      teachCrown.position.y = 5.75 + Math.sin(time * 1.8) * 0.12 + teachWake * 0.2;
      if (teachHolo && teachHolo.uniforms && teachHolo.uniforms.uHighlight) {
        teachHolo.uniforms.uHighlight.value = teachWake;
      }
      teachBeacon.setWake(teachWake);
      teachBeacon.update(time);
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
