import * as THREE from 'three';
import { createMonumentPlaqueTexture } from '../textures.js?v=4.1';
import { createInstancedBatch, mergeStaticGroupByMaterial } from '../batcher.js?v=4.1';
import { createGpuParticles } from '../graphics/Shaders.js?v=4.1';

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
    roughness: 0.42,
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
    roughness: 0.16,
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

// Precision brushed-titanium & amber-gold turbine gear wheel (23 meshes -> 2 merged draw calls!)
function createPrecisionTurbineRing(radius, teeth, thickness, rimMat, accentMat) {
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(new THREE.TorusGeometry(radius * 0.84, radius * 0.11, 10, 28), rimMat));
  grp.add(new THREE.Mesh(new THREE.TorusGeometry(radius * 0.58, radius * 0.045, 8, 24), accentMat));
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.26, thickness * 1.15, 12), rimMat);
  hub.rotation.x = Math.PI / 2;
  grp.add(hub);
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.62, radius * 0.085, thickness * 0.52), rimMat);
    spoke.rotation.z = (i * Math.PI) / 6;
    grp.add(spoke);
  }
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.18, radius * 0.18, thickness * 0.88), accentMat);
    tooth.position.set(Math.cos(a) * radius * 0.98, Math.sin(a) * radius * 0.98, 0);
    tooth.rotation.z = a;
    grp.add(tooth);
  }
  mergeStaticGroupByMaterial(grp);
  grp.userData.dynamic = true;
  return grp;
}

export function buildSpace4Industrial(scene, navigator, shared = {}) {
  const group = new THREE.Group();
  scene.add(group);

  const tracker = { materials: [], textures: [], disposables: [] };
  const trackMat = (m) => { tracker.materials.push(m); return m; };

  // Obsidian Neural Atelier Foundry Palette
  const obsidianFloorMat = shared.obsidianFloorMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x101521, roughness: 0.36, metalness: 0.32 }));
  const obsidianMarbleMat = shared.obsidianMarbleMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x161d2c, roughness: 0.28, metalness: 0.24 }));
  const brushedTitaniumMat = shared.brushedTitaniumMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x8b98ad, roughness: 0.28, metalness: 0.86 }));
  const anodizedDarkMat = shared.anodizedDarkMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x141925, roughness: 0.32, metalness: 0.82 }));
  const frostedGlassMat = shared.frostedGlassMat || trackMat(new THREE.MeshPhysicalMaterial({ color: 0x1a263a, roughness: 0.16, metalness: 0.12, transparent: true, opacity: 0.56 }));
  const frostedGlassCyanMat = shared.frostedGlassCyanMat || trackMat(new THREE.MeshPhysicalMaterial({ color: 0x0e3a52, roughness: 0.14, metalness: 0.12, transparent: true, opacity: 0.58 }));
  const amberGoldMat = shared.amberGoldMat || trackMat(new THREE.MeshStandardMaterial({ color: 0xffb84d, roughness: 0.22, metalness: 0.90 }));
  const bronzeMat = shared.bronzeMat || trackMat(new THREE.MeshStandardMaterial({ color: 0xb87d3b, roughness: 0.28, metalness: 0.85 }));
  const emissiveAmberMat = shared.emissiveAmberMat || trackMat(new THREE.MeshStandardMaterial({ color: 0xffb84d, emissive: 0xffb84d, emissiveIntensity: 1.65, roughness: 0.2 }));
  const emissiveCyanMat = shared.emissiveCyanMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.65, roughness: 0.2 }));
  const emissiveVioletMat = shared.emissiveVioletMat || trackMat(new THREE.MeshStandardMaterial({ color: 0x7b61ff, emissive: 0x7b61ff, emissiveIntensity: 1.55, roughness: 0.2 }));
  const emissiveEmeraldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.55, roughness: 0.2 }));
  const emissiveRoseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xff5588, emissive: 0xf43f5e, emissiveIntensity: 1.55, roughness: 0.2 }));

  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  // =========================================================================
  // 1. OBSIDIAN NEURAL PULSE FOUNDRY FLOORS (Zero Coplanar Overlap!)
  // =========================================================================
  const floorBlocks = [
    { x: 0, y: 1.1, z: -80.9, sx: 24.4, sy: 0.8, sz: 8.2 },     // ind_south (z: -85..-76.8, y=1.5)
    { x: 0, y: 1.1, z: -96.75, sx: 50.0, sy: 0.8, sz: 23.5 },   // ind_central/west/east (z: -108.5..-85.0, y=1.5)
    { x: 0, y: 1.1, z: -113.75, sx: 18.6, sy: 0.8, sz: 10.5 }   // ind_transition (z: -119..-108.5, y=1.5)
  ];
  group.add(createInstancedBatch(unitBox, obsidianFloorMat, floorBlocks, false, true));

  // Elevated Gunmetal Catwalks, Sky-Bridge & Ramps (Zero Coplanar Overlap!)
  const gunmetalDecks = [
    { x: -19.5, y: 3.18, z: -98.75, sx: 4.0, sy: 0.24, sz: 14.5 },  // ind_west_catwalk (y=3.3)
    { x: 19.5, y: 3.18, z: -98.75, sx: 4.0, sy: 0.24, sz: 14.5 },   // ind_east_catwalk (y=3.3)
    { x: 0, y: 3.18, z: -103.7, sx: 35.0, sy: 0.24, sz: 3.8 }       // ind_bridge (x: -17.5..17.5, y=3.3)
  ];
  const amberTrimStrips = [
    // Sky-bridge illuminated amber edge channels
    { x: 0, y: 3.31, z: -101.86, sx: 34.8, sy: 0.04, sz: 0.07 },
    { x: 0, y: 3.31, z: -105.54, sx: 34.8, sy: 0.04, sz: 0.07 },
    // Outer catwalk illuminated strips
    { x: -21.44, y: 3.31, z: -98.75, sx: 0.07, sy: 0.04, sz: 14.4 },
    { x: 21.44, y: 3.31, z: -98.75, sx: 0.07, sy: 0.04, sz: 14.4 },
    // Central foundry optical floor channels (y=1.52)
    { x: -6.5, y: 1.52, z: -95.5, sx: 0.42, sy: 0.04, sz: 18.0 },
    { x: 6.5, y: 1.52, z: -95.5, sx: 0.42, sy: 0.04, sz: 18.0 },
    { x: 0, y: 1.52, z: -86.2, sx: 13.4, sy: 0.04, sz: 0.22 },
    { x: 0, y: 1.52, z: -105.0, sx: 13.4, sy: 0.04, sz: 0.22 }
  ];

  // Ramps up to Catwalks (x = ±19.5, z = -85.4 .. -91.1)
  [-19.5, 19.5].forEach(cx => {
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      const sy = THREE.MathUtils.lerp(1.56, 3.27, t);
      const sz = THREE.MathUtils.lerp(-85.4, -91.1, t);
      gunmetalDecks.push({ x: cx, y: sy - 0.12, z: sz, sx: 4.0, sy: 0.24, sz: 0.85 });
      amberTrimStrips.push({ x: cx, y: sy - 0.01, z: sz + 0.42, sx: 3.6, sy: 0.04, sz: 0.05 });
    }
  });
  group.add(createInstancedBatch(unitBox, anodizedDarkMat, gunmetalDecks, true, true));

  // Brushed-titanium catwalk outer safety stanchions & bridge rail beams (outside walk surface)
  const bridgeStanchions = [];
  for (let bx = -16; bx <= 16; bx += 4) {
    bridgeStanchions.push({ x: bx, y: 3.72, z: -105.62, sx: 0.12, sy: 0.9, sz: 0.12 });
    bridgeStanchions.push({ x: bx, y: 3.72, z: -101.78, sx: 0.12, sy: 0.9, sz: 0.12 });
  }
  bridgeStanchions.push({ x: 0, y: 4.16, z: -105.62, sx: 34.4, sy: 0.08, sz: 0.08 });
  bridgeStanchions.push({ x: 0, y: 4.16, z: -101.78, sx: 34.4, sy: 0.08, sz: 0.08 });
  group.add(createInstancedBatch(unitBox, brushedTitaniumMat, bridgeStanchions, false, false));

  // Frosted-glass sky-bridge balustrade panels
  const bridgeGlass = [
    { x: 0, y: 3.72, z: -105.62, sx: 34.0, sy: 0.68, sz: 0.05 },
    { x: 0, y: 3.72, z: -101.78, sx: 34.0, sy: 0.68, sz: 0.05 }
  ];
  group.add(createInstancedBatch(unitBox, frostedGlassMat, bridgeGlass, false, false));

  // Transition Steps -> Gate V (stair_4_5) + East Botanical Shortcut Viaduct (shortcut_4_5)
  const transSteps = [];
  const transCyanGlow = [];
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const sy = THREE.MathUtils.lerp(1.48, 1.98, t);
    const sz = THREE.MathUtils.lerp(-109.0, -134.6, t);
    transSteps.push({ x: 21.0, y: sy - 0.24, z: sz, sx: 4.2, sy: 0.48, sz: 1.95 });
    transCyanGlow.push({ x: 18.96, y: sy + 0.02, z: sz, sx: 0.07, sy: 0.04, sz: 1.9 });
    transCyanGlow.push({ x: 23.04, y: sy + 0.02, z: sz, sx: 0.07, sy: 0.04, sz: 1.9 });
  }
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const sy = THREE.MathUtils.lerp(1.54, 1.98, t);
    const sz = THREE.MathUtils.lerp(-119.4, -124.1, t);
    transSteps.push({ x: 0, y: sy - 0.14, z: sz, sx: 11.2, sy: 0.28, sz: 0.95 });
    transCyanGlow.push({ x: 0, y: sy - 0.01, z: sz + 0.46, sx: 10.6, sy: 0.04, sz: 0.05 });
  }
  group.add(createInstancedBatch(unitBox, obsidianMarbleMat, transSteps, true, true));
  group.add(createInstancedBatch(unitBox, emissiveCyanMat, transCyanGlow, false, false));

  // =========================================================================
  // 2. SLEEK CHAMFERED STRUCTURAL GANTRIES & OPTICAL DATA PIPES
  //    (Spanning clear across the foundry from outside the walk zone!)
  // =========================================================================
  const gantryDark = [];
  const gantryTitanium = [];
  const gantryGlass = [];
  [-87.5, -96.0, -104.5].forEach(gz => {
    // Main overhead aerospace truss beam spanning x: [-26.2, 26.2] at y = 10.6
    gantryDark.push({ x: 0, y: 10.6, z: gz, sx: 53.0, sy: 0.56, sz: 0.72 });
    gantryTitanium.push({ x: 0, y: 11.15, z: gz, sx: 53.4, sy: 0.16, sz: 0.92 });
    gantryTitanium.push({ x: 0, y: 10.05, z: gz, sx: 53.4, sy: 0.16, sz: 0.92 });
    // Cantilevered frosted-glass overhead light fin
    gantryGlass.push({ x: 0, y: 10.6, z: gz + 0.56, sx: 36.0, sy: 0.85, sz: 0.1 });
    // Outer support columns safely outside x=±24.5 walk boundary!
    [-25.4, 25.4].forEach(gx => {
      gantryDark.push({ x: gx, y: 6.2, z: gz, sx: 1.05, sy: 9.8, sz: 1.05 });
      gantryTitanium.push({ x: gx, y: 6.2, z: gz + 0.55, sx: 0.22, sy: 10.2, sz: 0.16 });
      amberTrimStrips.push({ x: gx - Math.sign(gx) * 0.56, y: 6.2, z: gz, sx: 0.08, sy: 8.6, sz: 0.16 });
    });
    amberTrimStrips.push({ x: 0, y: 9.94, z: gz, sx: 44.0, sy: 0.07, sz: 0.12 });
  });
  group.add(createInstancedBatch(unitBox, anodizedDarkMat, gantryDark, true, true));
  group.add(createInstancedBatch(unitBox, brushedTitaniumMat, gantryTitanium, true, false));
  group.add(createInstancedBatch(unitBox, frostedGlassMat, gantryGlass, false, false));

  // Glowing Optical Data Pipes sweeping horizontally from Central Compute Cores
  const opticalPipes = [
    { x: -10.2, y: 1.72, z: -95.5, rz: Math.PI / 2, sy: 11.2 },
    { x: 10.2, y: 1.72, z: -95.5, rz: Math.PI / 2, sy: 11.2 },
    { x: 0, y: 7.4, z: -95.5, rz: Math.PI / 2, sy: 34.0 },
    { x: 0, y: 7.85, z: -95.5, rz: Math.PI / 2, sy: 34.0 }
  ];
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.14, 0.14, 1.0, 10), amberGoldMat, opticalPipes.slice(0, 3), true, false));
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 8), emissiveCyanMat, [opticalPipes[3]], false, false));

  // =========================================================================
  // 3. INSTANCED SKYLINE AI ENGINEERING CITADEL TOWERS (10 Mega-Spires!)
  // =========================================================================
  const citadelSpecs = [
    { x: -27.5, z: -82.0, baseY: 0.8, h: 20.5, w: 3.4, glow: 'amber' },
    { x: -27.8, z: -90.0, baseY: 0.8, h: 25.5, w: 3.9, glow: 'cyan' },
    { x: -27.8, z: -101.0, baseY: 0.8, h: 27.0, w: 4.1, glow: 'amber' },
    { x: -27.5, z: -110.0, baseY: 0.8, h: 21.0, w: 3.4, glow: 'amber' },
    { x: 27.5, z: -82.0, baseY: 0.8, h: 20.5, w: 3.4, glow: 'amber' },
    { x: 27.8, z: -90.0, baseY: 0.8, h: 25.5, w: 3.9, glow: 'emerald' },
    { x: 27.8, z: -101.0, baseY: 0.8, h: 27.0, w: 4.1, glow: 'amber' },
    { x: 27.5, z: -110.0, baseY: 0.8, h: 21.0, w: 3.4, glow: 'cyan' },
    // North Foundry Guardian Citadel Spires framing transition to Gate V
    { x: -13.2, z: -115.0, baseY: 0.8, h: 24.0, w: 3.5, glow: 'amber' },
    { x: 13.2, z: -115.0, baseY: 0.8, h: 24.0, w: 3.5, glow: 'cyan' }
  ];

  const cBodies = [];
  const cRibs = [];
  const cServerGlass = [];
  const cCrownMasts = [];
  const cCyanPipes = [];
  const cEmeraldPipes = [];

  for (const tw of citadelSpecs) {
    // Broad lower armored bunker base + tapered server monolith shaft
    cBodies.push({ x: tw.x, y: tw.baseY + tw.h * 0.25, z: tw.z, sx: tw.w, sy: tw.h * 0.5, sz: tw.w });
    cBodies.push({ x: tw.x, y: tw.baseY + tw.h * 0.72, z: tw.z, sx: tw.w * 0.74, sy: tw.h * 0.46, sz: tw.w * 0.74 });

    // Frosted-glass illuminated server core bay wrapping mid-section
    cServerGlass.push({ x: tw.x, y: tw.baseY + tw.h * 0.54, z: tw.z, sx: tw.w * 1.16, sy: tw.h * 0.22, sz: tw.w * 1.16 });

    // 4 Corner Brushed-Titanium Chamfered Exoskeleton Columns
    const r = tw.w * 0.52;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      cRibs.push({
        x: tw.x + sx * r,
        y: tw.baseY + tw.h * 0.52,
        z: tw.z + sz * r,
        sx: 0.28,
        sy: tw.h * 1.04,
        sz: 0.28
      });
    });

    // Vertical glowing optical conduit strips
    const inX = tw.x < 0 ? tw.w * 0.52 : -tw.w * 0.52;
    const stripArr = tw.glow === 'cyan' ? cCyanPipes : (tw.glow === 'emerald' ? cEmeraldPipes : amberTrimStrips);
    stripArr.push({ x: tw.x + inX, y: tw.baseY + tw.h * 0.48, z: tw.z, sx: 0.14, sy: tw.h * 0.86, sz: 0.26 });
    stripArr.push({ x: tw.x, y: tw.baseY + tw.h * 0.52, z: tw.z + tw.w * 0.52, sx: 0.24, sy: tw.h * 0.84, sz: 0.14 });
    stripArr.push({ x: tw.x, y: tw.baseY + tw.h + 2.4, z: tw.z, sx: 0.28, sy: 1.4, sz: 0.28 });

    // Crown antenna mast
    cCrownMasts.push({ x: tw.x, y: tw.baseY + tw.h + 1.15, z: tw.z, sx: 0.2, sy: 2.5, sz: 0.2 });
  }

  group.add(createInstancedBatch(unitBox, anodizedDarkMat, cBodies, true, true));
  group.add(createInstancedBatch(unitBox, brushedTitaniumMat, cRibs, true, false));
  group.add(createInstancedBatch(unitBox, frostedGlassMat, cServerGlass, false, false));
  group.add(createInstancedBatch(unitBox, amberGoldMat, cCrownMasts, false, false));
  group.add(createInstancedBatch(unitBox, emissiveAmberMat, amberTrimStrips, false, false));
  if (cCyanPipes.length) group.add(createInstancedBatch(unitBox, emissiveCyanMat, cCyanPipes, false, false));
  if (cEmeraldPipes.length) group.add(createInstancedBatch(unitBox, emissiveEmeraldMat, cEmeraldPipes, false, false));

  // =========================================================================
  // 4. CENTRAL TWIN AI SUPERCOMPUTE FOUNDRY REACTOR TOWERS (±2.7, -95.5)
  //    (Exact colliders: r=1.65, yMin=0.8, yMax=3.1)
  // =========================================================================
  const gears = [];
  const reactorBeacons = [];
  [-2.7, 2.7].forEach((bx, idx) => {
    const rGrp = new THREE.Group();
    rGrp.position.set(bx, 1.5, -95.5);

    // Armored hexagonal gunmetal reactor base
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.62, 1.45, 8), anodizedDarkMat);
    base.position.y = 0.725;
    base.castShadow = true;
    base.receiveShadow = true;
    rGrp.add(base);

    // Dark frosted-glass server core column revealing stacked glowing amber compute blades inside
    const glassJacket = new THREE.Mesh(new THREE.CylinderGeometry(1.26, 1.32, 4.6, 12), frostedGlassMat);
    glassJacket.position.y = 3.7;
    rGrp.add(glassJacket);

    const innerSpine = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 4.4, 8), anodizedDarkMat);
    innerSpine.position.y = 3.7;
    rGrp.add(innerSpine);

    for (let ring = 0; ring < 5; ring++) {
      const blade = new THREE.Mesh(
        new THREE.TorusGeometry(0.84, 0.06, 8, 24),
        ring % 2 === 0 ? emissiveAmberMat : emissiveCyanMat
      );
      blade.rotation.x = Math.PI / 2;
      blade.position.y = 2.0 + ring * 0.85;
      rGrp.add(blade);
    }

    // 4 Brushed-titanium vertical armored ribs around the glass reactor core
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 6.2, 0.24), brushedTitaniumMat);
      rib.position.set(Math.cos(a) * 1.32, 3.8, Math.sin(a) * 1.32);
      rib.rotation.y = -a;
      rGrp.add(rib);
    }

    // Glowing amber plasma viewport furnace core facing South (+Z)
    const viewport = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.22), emissiveAmberMat);
    viewport.position.set(0, 1.1, 1.38);
    const viewportFrame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.04, 0.16), amberGoldMat);
    viewportFrame.position.set(0, 1.1, 1.34);
    rGrp.add(viewportFrame, viewport);

    // Sculpted bronze & brushed-titanium dome crown + soaring optical chimney mast
    const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.38, 0.9, 8), bronzeMat);
    crownCap.position.y = 6.45;
    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 8, 28), amberGoldMat);
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.y = 6.9;
    const spirePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 4.6, 10), brushedTitaniumMat);
    spirePipe.position.y = 9.0;
    const spireTip = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.7, 10), emissiveAmberMat);
    spireTip.position.y = 11.45;
    rGrp.add(crownCap, crownRing, spirePipe, spireTip);

    const rBeacon = makeBeacon(shared, 0xffb84d, 9.0, 0.42, tracker);
    rBeacon.group.position.set(0, 11.5, 0);
    rGrp.add(rBeacon.group);
    reactorBeacons.push(rBeacon);

    group.add(rGrp);
    navigator.addCircleCollider(bx, -95.5, 1.65, 0.8, 3.1);

    // Precision Counter-Rotating Neural Turbine Gears on north face (merged 23 -> 2 draw calls!)
    const g = createPrecisionTurbineRing(1.92, 14, 0.32, brushedTitaniumMat, amberGoldMat);
    g.position.set(bx * 0.96, 4.85, -97.35);
    group.add(g);
    gears.push({ mesh: g, speed: idx === 0 ? 0.55 : -0.55 });
  });
  navigator.addLightAnchor(0, 4.6, -93.0, 0xffb84d, 8.8, 22, true);

  // GPU Rising Thermal-Data Amber Spark Plumes above Twin Reactors (0 CPU per-frame loop!)
  const sharedTimeUniform = shared && shared.neuralPulseUniforms ? shared.neuralPulseUniforms.uTime : null;
  const STEAM_COUNT = 44;
  const sPos = new Float32Array(STEAM_COUNT * 3);
  const sSeeds = new Float32Array(STEAM_COUNT * 3);
  const sSizes = new Float32Array(STEAM_COUNT);
  for (let i = 0; i < STEAM_COUNT; i++) {
    const side = i % 2 === 0 ? -2.7 : 2.7;
    sPos[i * 3] = side + (Math.random() - 0.5) * 0.55;
    sPos[i * 3 + 1] = 11.2 + Math.random() * 5.2;
    sPos[i * 3 + 2] = -95.5 + (Math.random() - 0.5) * 0.55;
    sSeeds[i * 3] = Math.random() * 6.28318;
    sSeeds[i * 3 + 1] = 1.35 + Math.random() * 0.9;
    sSeeds[i * 3 + 2] = Math.random();
    sSizes[i] = 0.75 + Math.random() * 0.55;
  }
  const steamGpu = (shared && typeof shared.createGpuParticles === 'function')
    ? shared.createGpuParticles({
        positions: sPos,
        seeds: sSeeds,
        sizes: sSizes,
        mode: 'rise',
        color: 0xffd180,
        secondaryColor: 0xff9d3b,
        yMin: 11.2,
        yMax: 16.5,
        sway: 0.30,
        baseSize: 22.0,
        opacity: 0.42,
        softness: 2.3
      })
    : createGpuParticles({
        positions: sPos,
        seeds: sSeeds,
        sizes: sSizes,
        mode: 'rise',
        color: 0xffd180,
        secondaryColor: 0xff9d3b,
        yMin: 11.2,
        yMax: 16.5,
        sway: 0.30,
        baseSize: 22.0,
        opacity: 0.42,
        softness: 2.3,
        uTime: sharedTimeUniform
      });
  group.add(steamGpu.points);
  tracker.disposables.push(steamGpu);

  // =========================================================================
  // 5. FOUR FLAGSHIP AI PROJECT CITADEL STATIONS + BESPOKE 3D HOLOGRAPHIC EMBLEMS
  //    (Strict coordinates, colliders, plaques & y=3.3 catwalk headroom safety!)
  // =========================================================================
  const labs = [];

  const makeLabStation = ({ x, z, rotY, eyebrow, title, line1, line2, colorHex, accentStr, labType }) => {
    const grp = new THREE.Group();
    grp.position.set(x, 1.5, z);
    grp.rotation.y = rotY;

    // Chamfered obsidian-gunmetal octagonal base + glowing perimeter ring
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.28, 0.42, 8), anodizedDarkMat);
    base1.position.y = 0.21;
    base1.castShadow = true;
    base1.receiveShadow = true;
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.92, 0.22, 8), obsidianMarbleMat);
    base2.position.y = 0.53;
    const baseRingMat =
      colorHex === 0x00f0ff ? emissiveCyanMat :
      colorHex === 0xffb84d ? emissiveAmberMat :
      colorHex === 0x34d399 ? emissiveEmeraldMat :
      emissiveRoseMat;
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(2.14, 0.042, 8, 32), baseRingMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.06;
    grp.add(base1, base2, baseRing);

    // Sleek Obsidian-Glass Plaque Frame (single-material backing + front plane -> 1 draw call!)
    const pMat = createPlaqueMat(shared, {
      eyebrow, title, lines: [line1, line2],
      accentHex: accentStr,
      baseHex: '#12151f',
      borderHex: accentStr,
      textHex: '#fff4e0'
    }, tracker);
    const steleGrp = new THREE.Group();
    steleGrp.position.set(0, 1.88, -0.82);
    steleGrp.rotation.x = -0.08;
    const steleBack = new THREE.Mesh(new THREE.BoxGeometry(3.98, 2.2, 0.24), brushedTitaniumMat);
    const steleTopGold = new THREE.Mesh(new THREE.BoxGeometry(3.98, 0.04, 0.25), amberGoldMat);
    steleTopGold.position.y = 1.11;
    const steleFace = new THREE.Mesh(new THREE.PlaneGeometry(3.98, 2.2), pMat);
    steleFace.position.z = 0.124;
    steleFace.userData.dynamic = true;
    steleGrp.add(steleBack, steleTopGold, steleFace);
    grp.add(steleGrp);

    // Flanking compact titanium plaque brackets
    [-2.06, 2.06].forEach(sx => {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.34, 0.32), amberGoldMat);
      bracket.position.set(sx, 1.88, -0.82);
      bracket.rotation.x = -0.08;
      grp.add(bracket);
    });

    // Holographic Emblem Material (per-station highlight uniform!)
    const secColor = labType === 'igp' ? 0xffb84d : (labType === 'fx' ? 0x00f0ff : (labType === 'speech' ? 0x00f0ff : 0xffb84d));
    const holoMat = makeHoloMat(shared, { color: colorHex, secondaryColor: secColor, opacity: 0.72, fresnelPower: 2.1 }, colorHex, tracker);

    // Elevated Towering Sculptural Holographic Emblem (y = 4.65m local -> world y = 6.15m, clear above y=3.3 catwalk & visible from afar!)
    const skyEmblem = new THREE.Group();
    skyEmblem.position.set(0, 4.65, 0.55);

    // Low foreground emitter projector ring on plinth
    const emitterPod = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 0.32, 8), brushedTitaniumMat);
    emitterPod.position.set(0, 0.78, 0.55);
    const emitterLens = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 12), baseRingMat);
    emitterLens.position.set(0, 0.96, 0.55);
    grp.add(emitterPod, emitterLens);

    const animParts = { bars: null, waves: null, scanPlane: null, outerRing: null, innerMesh: null };

    if (labType === 'igp') {
      // 1. IGP: Rotating Multi-Ring Multimodal Neural Engine Core
      const turbine = createPrecisionTurbineRing(1.22, 12, 0.24, brushedTitaniumMat, amberGoldMat);
      const holoOrbitGrp = new THREE.Group();
      holoOrbitGrp.rotation.x = 0.68;
      const holoOrbit = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.055, 10, 36), holoMat);
      holoOrbitGrp.add(holoOrbit);
      const neuralCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 1), emissiveCyanMat);
      const neuralCage = new THREE.Mesh(new THREE.IcosahedronGeometry(0.84, 0), holoMat);
      // 4 Modality Satellite Nodes (Chat, Vision, OCR, Voice) merged rigidly with orbit ring!
      for (let m = 0; m < 4; m++) {
        const ma = (m / 4) * Math.PI * 2;
        const sat = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), m % 2 === 0 ? emissiveAmberMat : emissiveCyanMat);
        sat.position.set(Math.cos(ma) * 1.62, Math.sin(ma) * 1.62, 0);
        holoOrbitGrp.add(sat);
      }
      mergeStaticGroupByMaterial(holoOrbitGrp);
      holoOrbitGrp.userData.dynamic = true;
      skyEmblem.add(turbine, holoOrbitGrp, neuralCore, neuralCage);
      animParts.outerRing = holoOrbitGrp;
      animParts.innerMesh = turbine;
    } else if (labType === 'fx') {
      // 2. Inversion Paradox: Cascading Golden Tensor Tower & Opposed Inverted Pyramids
      const topPyr = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.25, 4), holoMat);
      topPyr.position.y = 0.72;
      const botPyr = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.25, 4), amberGoldMat);
      botPyr.rotation.x = Math.PI;
      botPyr.position.y = -0.72;
      const bars = [];
      for (let b = -2; b <= 2; b++) {
        const bh = 0.65 + (2 - Math.abs(b)) * 0.28;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, bh, 0.18), b % 2 === 0 ? emissiveAmberMat : brushedTitaniumMat);
        bar.position.set(b * 0.38, 0, 0.55);
        skyEmblem.add(bar);
        bars.push(bar);
      }
      const fxRing = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.055, 8, 36), brushedTitaniumMat);
      fxRing.rotation.x = 0.45;
      skyEmblem.add(topPyr, botPyr, fxRing);
      animParts.bars = bars;
      animParts.outerRing = fxRing;
    } else if (labType === 'speech') {
      // 3. Offline Persian Speech-to-Text: Precision Optical Acoustic Radar Dish & Voice-Wave Array
      const dish = new THREE.Mesh(
        new THREE.SphereGeometry(1.05, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.38),
        brushedTitaniumMat
      );
      dish.rotation.x = Math.PI * 0.5;
      dish.position.z = -0.35;
      const dishRim = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.055, 8, 32), amberGoldMat);
      dishRim.position.z = 0.02;
      const voiceCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), emissiveEmeraldMat);
      voiceCore.position.z = 0.32;
      const waves = [];
      for (let w = 0; w < 4; w++) {
        const wave = new THREE.Mesh(new THREE.TorusGeometry(0.45 + w * 0.28, 0.045, 8, 28), w % 2 === 0 ? holoMat : emissiveEmeraldMat);
        wave.position.z = 0.35 + w * 0.28;
        skyEmblem.add(wave);
        waves.push(wave);
      }
      skyEmblem.add(dish, dishRim, voiceCore);
      animParts.waves = waves;
      animParts.innerMesh = voiceCore;
    } else {
      // 4. Skin Lesion Grad-CAM: Suspended Holographic Saliency Cube & Optical Scanner Lens
      const cubeFrame = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.22, 1.22), frostedGlassMat);
      const cubeHolo = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.32, 1.32), holoMat);
      const cubeCore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), emissiveRoseMat);
      const lensRing = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.065, 10, 36), amberGoldMat);
      lensRing.rotation.x = 0.55;
      const scanPlaneMat = trackMat(new THREE.MeshBasicMaterial({
        color: 0xff5588,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      }));
      const scanPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 1.65), scanPlaneMat);
      scanPlane.rotation.x = Math.PI / 2;
      skyEmblem.add(cubeFrame, cubeHolo, cubeCore, lensRing, scanPlane);
      animParts.scanPlane = scanPlane;
      animParts.outerRing = lensRing;
      animParts.innerMesh = cubeCore;
    }

    skyEmblem.userData.dynamic = true;
    grp.add(skyEmblem);

    // Vertical holographic projection light shaft connecting emitter pod to hovering emblem & skyward
    const beacon = makeBeacon(shared, colorHex, 13.5, 0.4, tracker);
    beacon.group.position.set(0, 1.0, 0.55);
    grp.add(beacon.group);

    group.add(grp);
    navigator.addCircleCollider(x, z, 2.15, 0.8, 3.1);
    navigator.addLightAnchor(x, 4.4, z, colorHex, 5.8, 13, false);
    labs.push({ x, z, pMat, kin: skyEmblem, holo: holoMat, beacon, animParts, labType, wake: 0 });
  };

  makeLabStation({
    x: -17.5, z: -90.0, rotY: 0.48,
    eyebrow: 'AI PRODUCT  ·  2025  ·  APACHE-2.0',
    title: 'INTERNATIONAL GYM PLATFORM',
    line1: 'Multimodal Fitness & Nutrition Architecture',
    line2: 'Memory Chat · Sentiment · CV · OCR · Voice',
    colorHex: 0x00f0ff, accentStr: '#00f0ff', labType: 'igp'
  });

  makeLabStation({
    x: -17.5, z: -101.0, rotY: 0.42,
    eyebrow: 'FINANCIAL ML  ·  2026  ·  RESEARCH',
    title: 'INVERSION PARADOX',
    line1: 'Systematic Prediction Inversion in Deep FX ML',
    line2: 'Problem Formulation & Pratrader Demo Testbed',
    colorHex: 0xffb84d, accentStr: '#ffb84d', labType: 'fx'
  });

  makeLabStation({
    x: 17.5, z: -90.0, rotY: -0.48,
    eyebrow: 'SPEECH AI  ·  LOCAL EXECUTION',
    title: 'OFFLINE PERSIAN SPEECH-TO-TEXT',
    line1: 'Zero Cloud API Dependency · Sovereign Voice Data',
    line2: 'Domestic Persian ASR Prototype',
    colorHex: 0x34d399, accentStr: '#34d399', labType: 'speech'
  });

  makeLabStation({
    x: 17.5, z: -101.0, rotY: -0.42,
    eyebrow: 'EXPLAINABLE AI  ·  COMPUTER VISION',
    title: 'SKIN LESION GRAD-CAM ANALYSIS',
    line1: 'Visual Saliency Attribution Maps for Human Review',
    line2: 'Research Prototype · Transparent Model Decisions',
    colorHex: 0xff5588, accentStr: '#ff5588', labType: 'gradcam'
  });

  // =========================================================================
  // 6. BIO-CYBER OBSIDIAN TRANSITION ARCHWAY -> GATE V (z = -114.5)
  // =========================================================================
  [-6.8, 6.8].forEach((tx, idx) => {
    const sign = Math.sign(tx);
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.5, 8.2, 1.5), anodizedDarkMat);
    pylon.position.set(tx, 5.6, -114.5);
    pylon.castShadow = true;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.22, 8.8, 1.65), amberGoldMat);
    rib.position.set(tx - sign * 0.72, 5.8, -114.5);
    const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 7.6, 0.16), emissiveEmeraldMat);
    glowStrip.position.set(tx - sign * 0.82, 5.6, -114.5);
    // Crystalline bioluminescent garden cluster heralding Gate V
    const crystalCluster = new THREE.Mesh(new THREE.DodecahedronGeometry(0.82, 0), frostedGlassCyanMat);
    crystalCluster.position.set(tx * 0.88, 2.25, -113.4 + idx * 0.4);
    const crystalHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), emissiveEmeraldMat);
    crystalHeart.position.copy(crystalCluster.position);
    crystalHeart.position.y += 0.35;
    group.add(pylon, rib, glowStrip, crystalCluster, crystalHeart);
  });
  const transCrown = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.95, 1.6), anodizedDarkMat);
  transCrown.position.set(0, 9.6, -114.5);
  const transGlass = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.25, 2.4), frostedGlassCyanMat);
  transGlass.position.set(0, 10.22, -114.5);
  const transLight = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.08, 0.16), emissiveCyanMat);
  transLight.position.set(0, 9.08, -114.5);
  group.add(transCrown, transGlass, transLight);

  // Merge all static twin-reactor frames, lab plinths/backings & bio-cyber transition archway!
  mergeStaticGroupByMaterial(group);

  // =========================================================================
  // 7. REAL-TIME FOUNDRY ANIMATION & BIOME CULLING / DISPOSAL CONTRACT
  // =========================================================================
  return {
    group,
    boundsZ: [-136.0, -76.0],
    update(dt, time, heroPos) {
      for (let i = 0; i < gears.length; i++) {
        gears[i].mesh.rotation.z += gears[i].speed * dt;
      }
      for (let i = 0; i < reactorBeacons.length; i++) {
        reactorBeacons[i].setWake(0.55 + Math.sin(time * 1.6 + i * Math.PI) * 0.2);
        reactorBeacons[i].update(time);
      }

      for (let i = 0; i < labs.length; i++) {
        const lb = labs[i];
        const d = Math.hypot(heroPos.x - lb.x, heroPos.z - lb.z);
        lb.wake = THREE.MathUtils.lerp(lb.wake, d < 7.8 ? 1.0 : 0.22, Math.min(1, dt * 3.5));

        // Keep readable plaque text crisp below selective bloom threshold (<= 0.62)
        lb.pMat.emissiveIntensity = 0.28 + lb.wake * 0.34;
        lb.kin.position.y = 4.65 + lb.wake * 0.28 + Math.sin(time * 2.2 + lb.z) * 0.12;

        if (lb.labType === 'speech') {
          lb.kin.rotation.y = Math.sin(time * 0.85) * 0.28;
        } else {
          lb.kin.rotation.y += (0.52 + lb.wake * 1.35) * dt;
        }

        if (lb.holo && lb.holo.uniforms && lb.holo.uniforms.uHighlight) {
          lb.holo.uniforms.uHighlight.value = lb.wake;
        }
        if (lb.beacon) {
          lb.beacon.setWake(lb.wake);
          lb.beacon.update(time);
        }

        const ap = lb.animParts;
        if (ap.outerRing) ap.outerRing.rotation.z += (0.65 + lb.wake * 1.1) * dt;
        if (ap.innerMesh) ap.innerMesh.rotation.z -= (0.8 + lb.wake * 1.2) * dt;
        if (ap.bars) {
          for (let b = 0; b < ap.bars.length; b++) {
            const s = 0.65 + 0.55 * Math.abs(Math.sin(time * (2.4 + lb.wake * 1.6) + b * 0.9));
            ap.bars[b].scale.y = s;
          }
        }
        if (ap.waves) {
          for (let w = 0; w < ap.waves.length; w++) {
            const phase = ((time * (0.9 + lb.wake * 0.8) + w * 0.25) % 1.0);
            const sc = 0.55 + phase * 0.85;
            ap.waves[w].scale.set(sc, sc, 1);
            ap.waves[w].position.z = 0.22 + phase * 1.25;
          }
        }
        if (ap.scanPlane) {
          ap.scanPlane.position.y = Math.sin(time * (2.2 + lb.wake * 1.4)) * 0.62;
        }
      }

      if (!sharedTimeUniform) {
        steamGpu.update(time);
      }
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
