import * as THREE from 'three';
import { createAchaemenidTextures, createMonumentPlaqueTexture } from '../textures.js?v=4.1';
import { createVolumetricBeamMaterial, createPersianWaterMaterial } from '../shaders.js?v=4.1';
import { createInstancedBatch, mergeStaticGroupByMaterial } from '../batcher.js?v=4.1';
import { createGpuParticles } from '../graphics/Shaders.js?v=4.1';

/** Build a crisp obsidian-glass plaque material calibrated strictly below selective bloom threshold (0.86) */
function createAtelierPlaqueMaterial(shared, { eyebrow, title, lines, accentHex = '#ffb84d', baseHex = '#0b101d', textHex = '#f8f2dc', initialEmissive = 0.36 }, tracker = null) {
  if (shared && typeof shared.createPlaqueMaterial === 'function') {
    const mat = shared.createPlaqueMaterial({ eyebrow, title, lines, accentHex });
    if (mat && typeof mat.emissiveIntensity === 'number') {
      mat.emissiveIntensity = Math.min(0.60, initialEmissive);
    }
    return mat;
  }
  const tex = createMonumentPlaqueTexture({
    eyebrow,
    title,
    lines,
    baseHex,
    borderHex: accentHex,
    textHex
  });
  const mat = new THREE.MeshStandardMaterial({
    map: tex.map,
    emissive: new THREE.Color(accentHex),
    emissiveMap: tex.emissiveMap,
    emissiveIntensity: Math.min(0.60, initialEmissive),
    roughness: 0.30,
    metalness: 0.26
  });
  if (tracker) {
    tracker.textures.push(tex.map, tex.emissiveMap);
    tracker.materials.push(mat);
  }
  return mat;
}

/** Connect two 3D points with a sleek metallic or glowing link cylinder */
function createLinkRod(pA, pB, radius, mat) {
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), mat);
  mesh.position.copy(pA).add(pB).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return mesh;
}

/**
 * Procedural High-Res Obsidian Cyber-Persepolis Frieze Texture (1024x256)
 * Fuses carved dark basalt Achaemenid 12-petal rosettes with glowing cyan/gold circuit calligraphy.
 */
function createCyberPersepolisFriezeTexture() {
  const w = 1024, h = 256;
  const diffCanvas = document.createElement('canvas');
  const emisCanvas = document.createElement('canvas');
  diffCanvas.width = emisCanvas.width = w;
  diffCanvas.height = emisCanvas.height = h;
  const d = diffCanvas.getContext('2d');
  const e = emisCanvas.getContext('2d');

  // Deep obsidian basalt stone ground
  d.fillStyle = '#0e1320';
  d.fillRect(0, 0, w, h);
  e.fillStyle = '#000000';
  e.fillRect(0, 0, w, h);

  // Subtle carved basalt masonry bands
  d.fillStyle = '#151c2c';
  d.fillRect(0, 26, w, h - 52);

  // Top & bottom geometric gold + cyan circuit border bands
  [d, e].forEach((ctx, isEmis) => {
    ctx.strokeStyle = isEmis ? '#ffb84d' : '#d69c42';
    ctx.lineWidth = isEmis ? 4 : 6;
    ctx.beginPath();
    ctx.moveTo(0, 18); ctx.lineTo(w, 18);
    ctx.moveTo(0, h - 18); ctx.lineTo(w, h - 18);
    ctx.stroke();

    ctx.strokeStyle = isEmis ? '#00f0ff' : '#26a9c4';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 32); ctx.lineTo(w, 32);
    ctx.moveTo(0, h - 32); ctx.lineTo(w, h - 32);
    ctx.stroke();
  });

  // Circuit-calligraphy stepped geometric frets connecting 6 luminous Achaemenid rosettes
  const drawRosette = (ctx, cx, cy, r, ringCol, petalCol, coreCol) => {
    ctx.save();
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    for (let p = 0; p < 12; p++) {
      const a = (p / 12) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = petalCol;
      ctx.beginPath();
      ctx.ellipse(r * 0.54, 0, r * 0.30, r * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = coreCol;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.19, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  for (let i = 0; i < 6; i++) {
    const cx = 85 + i * 170;
    drawRosette(d, cx, 128, 60, '#e2a94c', '#b67d2e', '#00e5ff');
    drawRosette(e, cx, 128, 60, '#ffb84d', '#7a4d12', '#00f0ff');

    // Connecting glowing Persian stepped circuit lines between rosettes
    if (i < 5) {
      const x1 = cx + 64, x2 = cx + 106;
      [d, e].forEach((ctx, isEmis) => {
        ctx.strokeStyle = isEmis ? '#00f0ff' : '#2fbcd1';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x1, 128);
        ctx.lineTo(x1 + 12, 128);
        ctx.lineTo(x1 + 18, 96);
        ctx.lineTo(x2 - 18, 96);
        ctx.lineTo(x2 - 12, 128);
        ctx.lineTo(x2, 128);
        ctx.stroke();

        ctx.strokeStyle = isEmis ? '#ffb84d' : '#c9933c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x1 + 8, 158);
        ctx.lineTo(x2 - 8, 158);
        ctx.stroke();
      });
    }
  }

  const map = new THREE.CanvasTexture(diffCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;

  const emissiveMap = new THREE.CanvasTexture(emisCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.anisotropy = 8;

  return { map, emissiveMap };
}

/** Build a true fluted Neo-Persepolis Apadana column shaft geometry (concave classical flutes) */
function createFlutedColumnGeometry(topR = 0.40, botR = 0.48, height = 6.6, flutes = 16) {
  const radSegs = flutes * 3;
  const geo = new THREE.CylinderGeometry(topR, botR, height, radSegs, 1, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.05) {
      const ang = Math.atan2(z, x);
      // Taper flute depth near caps so shaft meets moldings cleanly
      const endFade = Math.min(1, Math.min(Math.abs(y - height * 0.5), Math.abs(y + height * 0.5)) / 0.35);
      const fluteIndent = 1.0 - (0.5 + 0.5 * Math.cos(ang * flutes)) * 0.075 * endFade;
      pos.setXYZ(i, x * fluteIndent, y, z * fluteIndent);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Build a classical Achaemenid bell-shaped column base LatheGeometry */
function createAchaemenidBellBaseGeometry() {
  const pts = [
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.76, 0.16),
    new THREE.Vector2(0.68, 0.24),
    new THREE.Vector2(0.62, 0.44),
    new THREE.Vector2(0.50, 0.64),
    new THREE.Vector2(0.54, 0.72),
    new THREE.Vector2(0.47, 0.80)
  ];
  return new THREE.LatheGeometry(pts, 20);
}

/** Build slender translucent Neo-Persian four-centered Pointed Arch light-rib curves (zero camera occlusion!) */
function createHoloPointedArchTubes(spanHalf = 3.55, archHeight = 2.65, tubeRadius = 0.055) {
  const rightCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(spanHalf, 0, 0),
    new THREE.Vector3(spanHalf, archHeight * 0.62, 0),
    new THREE.Vector3(spanHalf * 0.42, archHeight * 0.92, 0),
    new THREE.Vector3(0, archHeight, 0)
  );
  const leftCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-spanHalf, 0, 0),
    new THREE.Vector3(-spanHalf, archHeight * 0.62, 0),
    new THREE.Vector3(-spanHalf * 0.42, archHeight * 0.92, 0),
    new THREE.Vector3(0, archHeight, 0)
  );
  return {
    leftGeo: new THREE.TubeGeometry(leftCurve, 24, tubeRadius, 8, false),
    rightGeo: new THREE.TubeGeometry(rightCurve, 24, tubeRadius, 8, false)
  };
}

/**
 * Museum-Grade Obsidian-Titanium & Gold Winged Lamassu Guardian
 * Elevated from crude boxes to layered chamfered obsidian stone, gilded horned tiara,
 * and multi-feather golden & frosted-glass sweeping wings.
 */
function createCyberWingedLamassu({ obsidianMarbleMat, brushedTitaniumMat, anodizedDarkMat, amberGoldMat, frostedGlassCyanMat, emissiveCyanMat }, facingSign = 1) {
  const grp = new THREE.Group();

  // Tiered chamfered obsidian plinth with recessed glowing cyan inlay
  const plinth1 = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.34, 3.38), obsidianMarbleMat);
  plinth1.position.y = 0.17;
  plinth1.castShadow = true;
  plinth1.receiveShadow = true;
  const plinthCyan = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.06, 3.30), emissiveCyanMat);
  plinthCyan.position.y = 0.36;
  const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.34, 3.14), anodizedDarkMat);
  plinth2.position.y = 0.56;
  plinth2.castShadow = true;
  plinth2.receiveShadow = true;
  grp.add(plinth1, plinthCyan, plinth2);

  // Sculpted Guardian Body & Armored Chest
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.38, 2.38), obsidianMarbleMat);
  body.position.set(0, 1.54, -0.05);
  body.castShadow = true;
  const chestArmor = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 1.32, 10), brushedTitaniumMat);
  chestArmor.position.set(0, 1.56, 0.88);
  chestArmor.scale.set(0.95, 1.0, 0.65);
  chestArmor.castShadow = true;
  const chestGoldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.04, 8, 20), amberGoldMat);
  chestGoldTrim.position.set(0, 1.88, 1.12);
  chestGoldTrim.rotation.x = Math.PI * 0.35;
  grp.add(body, chestArmor, chestGoldTrim);

  // 4 Articulated Legs with Gilded Ankle Collars
  [[-0.44, 0.92], [0.44, 0.92], [-0.44, -0.92], [0.44, -0.92]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.98, 10), anodizedDarkMat);
    leg.position.set(lx, 1.06, lz);
    leg.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 10), amberGoldMat);
    cuff.position.set(lx, 0.78, lz);
    grp.add(leg, cuff);
  });

  // Sculpted Royal Head, Fluted Achaemenid Beard & Tiered Horned Gold Crown
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.36, 0.72, 12), brushedTitaniumMat);
  head.position.set(0, 2.36, 1.14);
  head.castShadow = true;
  const beard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.32), amberGoldMat);
  beard.position.set(0, 1.98, 1.36);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.16), emissiveCyanMat);
  visor.position.set(0, 2.46, 1.46);
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.42, 0.32, 12), amberGoldMat);
  crownBase.position.set(0, 2.86, 1.14);
  const crownTop = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.46, 0.22, 12), anodizedDarkMat);
  crownTop.position.set(0, 3.10, 1.14);
  const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), emissiveCyanMat);
  crownGem.position.set(0, 2.94, 1.56);
  grp.add(head, beard, visor, crownBase, crownTop, crownGem);

  // Multi-Layered Swept Golden & Frosted-Glass Wing Feathers (6 tiered sculptural blades!)
  const wingRoot = new THREE.Group();
  wingRoot.position.set(facingSign * 0.68, 2.02, 0.35);
  for (let f = 0; f < 6; f++) {
    const t = f / 5;
    const len = 1.35 + t * 1.18;
    const featherMat = f % 2 === 0 ? amberGoldMat : frostedGlassCyanMat;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.22, len), featherMat);
    blade.position.set(facingSign * (0.04 + f * 0.02), 0.12 + f * 0.18, -len * 0.42);
    blade.rotation.x = 0.26 + t * 0.22;
    blade.castShadow = true;
    wingRoot.add(blade);
  }
  const wingSpine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 2.1), brushedTitaniumMat);
  wingSpine.position.set(facingSign * 0.06, 0.42, -0.78);
  wingSpine.rotation.x = 0.38;
  wingRoot.add(wingSpine);
  grp.add(wingRoot);

  return grp;
}

/**
 * Floating Animated Geometric Persian Astrolabe / Faravahar-Inspired Holographic Crest
 * Crowned majestically above the Gate of All Nations archway.
 */
function buildFaravaharAstrolabeCrest({ amberGoldMat, brushedTitaniumMat, emissiveCyanMat, holoCyanMat, holoAmberMat }) {
  const root = new THREE.Group();

  // Central Counter-Rotating Astrolabe Rings + Glowing Sun Core
  const outerAstrolabe = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.065, 10, 36), amberGoldMat);
  const innerAstrolabe = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 8, 32), holoCyanMat);
  const sunCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), emissiveCyanMat);
  const sunCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), amberGoldMat);
  sunCrown.position.y = 1.08;
  sunCrown.scale.set(0.8, 1.5, 0.6);
  root.add(outerAstrolabe, innerAstrolabe, sunCore, sunCrown);

  // Symmetrical 3-Tiered Geometric Swept Wings (Gold, Titanium & Fresnel Cyan Hologram)
  const wingGrp = new THREE.Group();
  [-1, 1].forEach((side) => {
    const tiers = [
      { y: 0.26, len: 2.85, h: 0.20, mat: amberGoldMat },
      { y: 0.00, len: 2.45, h: 0.17, mat: brushedTitaniumMat },
      { y: -0.24, len: 1.98, h: 0.14, mat: holoCyanMat }
    ];
    tiers.forEach((tr) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(tr.len, tr.h, 0.12), tr.mat);
      bar.position.set(side * (0.85 + tr.len * 0.5), tr.y, 0);
      bar.rotation.z = side * 0.07;
      wingGrp.add(bar);

      // Tip diamond accents
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), tr.mat === holoCyanMat ? emissiveCyanMat : amberGoldMat);
      tip.scale.set(1.6, 0.7, 0.6);
      tip.position.set(side * (0.88 + tr.len), tr.y + 0.09, 0);
      wingGrp.add(tip);
    });

    // Lower sweeping geometric arc ribbon
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.036, 8, 20, Math.PI * 0.55), amberGoldMat);
    ribbon.position.set(side * 0.92, -0.78, 0);
    ribbon.rotation.z = side === 1 ? -Math.PI * 0.72 : -Math.PI * 0.82;
    wingGrp.add(ribbon);
  });

  // Geometric Tail Fan below Astrolabe Ring
  for (let i = -2; i <= 2; i++) {
    const tailFeather = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.88, 0.08), i === 0 ? holoAmberMat : amberGoldMat);
    tailFeather.position.set(i * 0.18, -1.08, 0);
    tailFeather.rotation.z = i * 0.14;
    wingGrp.add(tailFeather);
  }
  // Merge all 19 static geometric wing/tail bars into 2-4 draw calls!
  mergeStaticGroupByMaterial(wingGrp);
  root.add(wingGrp);
  root.userData.dynamic = true;

  return { root, outerAstrolabe, innerAstrolabe, sunCore, wingGrp };
}

/**
 * Build a Towering Neo-Persepolis Obsidian & Frosted-Glass Academic Stage Tower (5.4–6.5m tall!)
 * Crowned with a bespoke Knowledge Crystal Spire, Orbiting Golden Rings, and Domain-Specific Holographic Emblem.
 */
function buildAcademicStageTower({
  x, y, z, rotY,
  stageNum, status, degree, uni,
  accentHex, accentColor, stageKey, isApex = false,
  shared, mats, tracker
}) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;

  const {
    obsidianMarbleMat, brushedTitaniumMat, anodizedDarkMat,
    frostedGlassMat, frostedGlassCyanMat, amberGoldMat,
    emissiveCyanMat, emissiveAmberMat, emissiveTealMat,
    holoCyanMat, holoVioletMat, holoAmberMat
  } = mats;

  const stageGlowMat =
    accentColor === 0x00f0ff ? emissiveCyanMat :
    accentColor === 0xffb84d ? emissiveAmberMat :
    (emissiveTealMat || emissiveCyanMat);

  const towerH = isApex ? 5.65 : 4.85;

  // 1. Multi-Tier Octagonal Obsidian-Marble & Frosted-Glass Pedestal
  const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(2.02, 2.34, 0.34, 8), obsidianMarbleMat);
  ped1.position.y = 0.17;
  ped1.castShadow = true;
  ped1.receiveShadow = true;
  const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.94, 0.34, 8), anodizedDarkMat);
  ped2.position.y = 0.51;
  ped2.castShadow = true;
  ped2.receiveShadow = true;
  const pedGoldRim = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.032, 8, 32), amberGoldMat);
  pedGoldRim.rotation.x = Math.PI / 2;
  pedGoldRim.position.y = 0.68;
  const pedGlowRim = new THREE.Mesh(new THREE.TorusGeometry(2.08, 0.026, 8, 32), stageGlowMat);
  pedGlowRim.rotation.x = Math.PI / 2;
  pedGlowRim.position.y = 0.35;
  grp.add(ped1, ped2, pedGoldRim, pedGlowRim);

  // 2. Towering Neo-Persian Twin Rib Spire + Dark Frosted-Glass Illuminated Spine
  const spineGlass = new THREE.Mesh(new THREE.BoxGeometry(2.35, towerH, 0.24), frostedGlassMat);
  spineGlass.position.set(0, 0.66 + towerH / 2, -0.96);
  spineGlass.castShadow = true;
  const spineCoreStrip = new THREE.Mesh(new THREE.BoxGeometry(0.10, towerH - 0.3, 0.28), stageGlowMat);
  spineCoreStrip.position.set(0, 0.66 + towerH / 2, -0.96);
  grp.add(spineGlass, spineCoreStrip);

  [-1.34, 1.34].forEach((rx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, towerH + 0.4, 10), anodizedDarkMat);
    col.position.set(rx, 0.66 + (towerH + 0.4) / 2, -0.94);
    col.castShadow = true;
    const capGold = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.19, 0.22, 10), amberGoldMat);
    capGold.position.set(rx, 0.66 + towerH + 0.48, -0.94);
    const fluteStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, towerH - 0.2, 0.05), stageGlowMat);
    fluteStrip.position.set(rx, 0.66 + towerH / 2, -0.74);
    grp.add(col, capGold, fluteStrip);
  });

  // Neo-Persian Pointed Crown Crest uniting the Twin Pillars at top
  const crownL = createLinkRod(
    new THREE.Vector3(-1.34, 0.66 + towerH + 0.50, -0.94),
    new THREE.Vector3(0, 0.66 + towerH + 1.28, -0.94),
    0.095, amberGoldMat
  );
  const crownR = createLinkRod(
    new THREE.Vector3(1.34, 0.66 + towerH + 0.50, -0.94),
    new THREE.Vector3(0, 0.66 + towerH + 1.28, -0.94),
    0.095, amberGoldMat
  );
  const crownFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), stageGlowMat);
  crownFinial.scale.set(0.65, 2.0, 0.65);
  crownFinial.position.set(0, 0.66 + towerH + 1.72, -0.94);
  grp.add(crownL, crownR, crownFinial);

  // 3. Crisp Obsidian-Glass Bilingual-Grade Plaque (single-material backing + front plane -> 1 draw call!)
  const pMat = createAtelierPlaqueMaterial(shared, {
    eyebrow: `EDUCATION STAGE ${stageNum}  ·  ${status}`,
    title: degree,
    lines: [uni],
    accentHex,
    baseHex: '#0a101e',
    textHex: '#eef7ff',
    initialEmissive: 0.30
  }, tracker);
  const steleGrp = new THREE.Group();
  steleGrp.position.set(0, 1.88, -0.68);
  steleGrp.rotation.x = -0.10;
  const steleBack = new THREE.Mesh(new THREE.BoxGeometry(3.85, 2.10, 0.20), anodizedDarkMat);
  steleBack.castShadow = true;
  const steleFace = new THREE.Mesh(new THREE.PlaneGeometry(3.85, 2.10), pMat);
  steleFace.position.z = 0.104;
  steleFace.userData.dynamic = true;
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(3.98, 0.08, 0.26), amberGoldMat);
  topTrim.position.y = 1.07;
  const botTrim = new THREE.Mesh(new THREE.BoxGeometry(3.98, 0.08, 0.26), brushedTitaniumMat);
  botTrim.position.y = -1.07;
  steleGrp.add(steleBack, steleFace, topTrim, botTrim);
  grp.add(steleGrp);

  // 4. Cantilevered Holographic Pedestal Cup at Y = 3.22m supporting the Towering Knowledge Crystal Crest!
  const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.72, 0.16, 12), brushedTitaniumMat);
  cupBase.position.set(0, 3.16, 0.30);
  const cupRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.026, 8, 28), amberGoldMat);
  cupRing.rotation.x = Math.PI / 2;
  cupRing.position.set(0, 3.25, 0.30);
  grp.add(
    cupBase, cupRing,
    createLinkRod(new THREE.Vector3(-0.46, 3.14, 0.18), new THREE.Vector3(-1.22, 2.92, -0.84), 0.045, brushedTitaniumMat),
    createLinkRod(new THREE.Vector3(0.46, 3.14, 0.18), new THREE.Vector3(1.22, 2.92, -0.84), 0.045, brushedTitaniumMat)
  );

  // 5. BESPOKE HIGH-FIDELITY ACADEMIC KNOWLEDGE CRYSTAL SPIRE & DOMAIN EMBLEM (hovering at Y = 4.25m!)
  const crest = new THREE.Group();
  crest.position.set(0, isApex ? 4.45 : 4.22, 0.30);
  const animParts = {};

  // Central Tall Faceted Academic Knowledge Crystal Spire
  const spireH = isApex ? 1.55 : 1.25;
  const crystalOuter = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    isApex ? holoAmberMat : holoCyanMat
  );
  crystalOuter.scale.set(0.75, spireH / 0.84, 0.75);
  const crystalCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), stageGlowMat);
  crystalCore.scale.set(0.65, (spireH * 0.8) / 0.48, 0.65);

  // Orbiting Golden Knowledge Rings
  const goldRing1 = new THREE.Mesh(new THREE.TorusGeometry(isApex ? 0.96 : 0.82, 0.036, 10, 36), amberGoldMat);
  const goldRing2 = new THREE.Mesh(new THREE.TorusGeometry(isApex ? 0.76 : 0.64, 0.024, 8, 32), brushedTitaniumMat);
  goldRing2.rotation.x = Math.PI / 2.6;
  crest.add(crystalOuter, crystalCore, goldRing1, goldRing2);
  animParts.goldRing1 = goldRing1;
  animParts.goldRing2 = goldRing2;
  animParts.crystalCore = crystalCore;

  if (stageKey === 'networks') {
    // Stage 1: Computer Networks & Security — 6 Orbiting Network Topology Nodes + Packet Edges + Shield Ring
    const netGrp = new THREE.Group();
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pt = new THREE.Vector3(Math.cos(a) * 0.92, (i % 2 === 0 ? 0.24 : -0.24), Math.sin(a) * 0.92);
      pts.push(pt);
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), i % 2 === 0 ? emissiveCyanMat : amberGoldMat);
      node.position.copy(pt);
      netGrp.add(node);
    }
    for (let i = 0; i < 6; i++) {
      netGrp.add(createLinkRod(pts[i], pts[(i + 1) % 6], 0.014, holoCyanMat));
    }
    mergeStaticGroupByMaterial(netGrp);
    crest.add(netGrp);
    animParts.extraGrp = netGrp;
  } else if (stageKey === 'web') {
    // Stage 2: Web Development — Geodesic Meridian Web Globe + Floating Frosted-Glass Architecture Tiles
    const webGrp = new THREE.Group();
    const meridian1 = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.016, 8, 32), emissiveCyanMat);
    const meridian2 = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.016, 8, 32), emissiveCyanMat);
    meridian2.rotation.y = Math.PI / 2;
    const equator = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.018, 8, 32), amberGoldMat);
    equator.rotation.x = Math.PI / 2;
    webGrp.add(meridian1, meridian2, equator);

    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const tile = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.03), frostedGlassCyanMat);
      tile.position.set(Math.cos(a) * 1.02, Math.sin(k * 1.4) * 0.18, Math.sin(a) * 1.02);
      tile.rotation.y = -a + Math.PI / 2;
      webGrp.add(tile);
    }
    mergeStaticGroupByMaterial(webGrp);
    crest.add(webGrp);
    animParts.extraGrp = webGrp;
  } else {
    // Stage 3: UT MBA Candidate — Ascending Strategic Pyramid Rings + Golden Executive Crown Constellation
    const mbaGrp = new THREE.Group();
    [-0.48, 0.0, 0.48].forEach((ry, idx) => {
      const hexRing = new THREE.Mesh(new THREE.TorusGeometry(1.06 - idx * 0.22, 0.026, 6, 6), idx === 1 ? emissiveAmberMat : amberGoldMat);
      hexRing.rotation.x = Math.PI / 2;
      hexRing.position.y = ry;
      mbaGrp.add(hexRing);
    });
    const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.032, 8, 36), holoVioletMat);
    crownHalo.rotation.x = 0.55;
    mbaGrp.add(crownHalo);
    mergeStaticGroupByMaterial(mbaGrp);
    crest.add(mbaGrp);
    animParts.extraGrp = mbaGrp;
  }
  crest.userData.dynamic = true;
  grp.add(crest);

  // Vertical Sky Beacon on Tower Crown
  let beacon = null;
  if (shared && typeof shared.createTowerBeacon === 'function') {
    beacon = shared.createTowerBeacon(accentColor, isApex ? 13.0 : 10.0, isApex ? 0.42 : 0.32);
    beacon.group.position.set(0, 0.66 + towerH + 1.5, -0.94);
    beacon.group.userData.dynamic = true;
    grp.add(beacon.group);
    if (tracker) tracker.disposables.push(beacon);
  }

  return { grp, x, z, baseY: isApex ? 4.45 : 4.22, pMat, crest, animParts, beacon, wake: 0 };
}

export function buildSpace2AncientIran(scene, navigator, shared) {
  const { fireMat } = shared;
  const ach = createAchaemenidTextures();
  const cyberFrieze = createCyberPersepolisFriezeTexture();
  const group = new THREE.Group();
  scene.add(group);

  const tracker = { materials: [], textures: [], disposables: [] };
  const trackMat = (m) => { tracker.materials.push(m); return m; };
  Object.values(ach).forEach((t) => { if (t && typeof t.dispose === 'function') tracker.textures.push(t); });
  tracker.textures.push(cyberFrieze.map, cyberFrieze.emissiveMap);

  // Pull AAA Obsidian Neural Atelier materials from @architect's shared contract
  const obsidianFloorMat = shared.obsidianFloorMat || shared.stoneFloorMat;
  const obsidianWallMat = shared.obsidianWallMat || shared.rockMat;
  const obsidianMarbleMat = shared.obsidianMarbleMat || shared.obsidianWallMat || shared.rockMat;
  const brushedTitaniumMat = shared.brushedTitaniumMat || trackMat(new THREE.MeshStandardMaterial({
    color: 0x8b98ad, roughness: 0.28, metalness: 0.86
  }));
  const anodizedDarkMat = shared.anodizedDarkMat || trackMat(new THREE.MeshStandardMaterial({
    color: 0x141925, roughness: 0.32, metalness: 0.78
  }));
  const frostedGlassMat = shared.frostedGlassMat || trackMat(new THREE.MeshPhysicalMaterial({
    color: 0x1a253a, roughness: 0.16, metalness: 0.12, transparent: true, opacity: 0.72, clearcoat: 1.0
  }));
  const frostedGlassCyanMat = shared.frostedGlassCyanMat || frostedGlassMat;
  const amberGoldMat = shared.amberGoldMat || trackMat(new THREE.MeshStandardMaterial({
    color: 0xffb84d, roughness: 0.22, metalness: 0.90
  }));
  const emissiveCyanMat = shared.emissiveCyanMat || trackMat(new THREE.MeshStandardMaterial({
    color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.65, roughness: 0.2
  }));
  const emissiveAmberMat = shared.emissiveAmberMat || trackMat(new THREE.MeshStandardMaterial({
    color: 0xffb84d, emissive: 0xffb84d, emissiveIntensity: 1.55, roughness: 0.2
  }));
  const emissiveTealMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x00e5c3, emissive: 0x00e5c3, emissiveIntensity: 1.60, roughness: 0.20, metalness: 0.35
  }));
  const holoCyanMat = shared.holoCyanMat || trackMat(new THREE.MeshBasicMaterial({
    color: 0x00f0ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  }));
  const holoVioletMat = shared.holoVioletMat || trackMat(new THREE.MeshBasicMaterial({
    color: 0x7b61ff, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  }));
  const holoAmberMat = shared.holoAmberMat || trackMat(new THREE.MeshBasicMaterial({
    color: 0xffb84d, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  }));

  // Dark Fluted Basalt Material carrying carved Achaemenid stone normal detail
  const darkBasaltMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x151b28,
    normalMap: ach.stoneNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.42,
    metalness: 0.36
  }));

  // Obsidian Cyber-Persepolis Frieze Material (bioluminescent cyan & amber-gold geometric calligraphy)
  const cyberFriezeMat = trackMat(new THREE.MeshStandardMaterial({
    map: cyberFrieze.map,
    normalMap: ach.friezeNormal,
    normalScale: new THREE.Vector2(1.2, 1.2),
    emissive: 0xffffff,
    emissiveMap: cyberFrieze.emissiveMap,
    emissiveIntensity: 0.72,
    roughness: 0.38,
    metalness: 0.32
  }));

  const mats = {
    obsidianFloorMat, obsidianWallMat, obsidianMarbleMat, brushedTitaniumMat,
    anodizedDarkMat, frostedGlassMat, frostedGlassCyanMat, amberGoldMat,
    emissiveCyanMat, emissiveAmberMat, emissiveTealMat, holoCyanMat, holoVioletMat, holoAmberMat
  };

  const shaftMaterials = [];
  const makeShaftMat = (colorHex, opacity) => {
    const usesShared = shared && typeof shared.createVolumetricShaftMaterial === 'function';
    const m = usesShared
      ? shared.createVolumetricShaftMaterial(colorHex, opacity)
      : trackMat(createVolumetricBeamMaterial(colorHex, opacity));
    if (!usesShared) shaftMaterials.push(m);
    return m;
  };

  // =========================================================================
  // 1. OBSIDIAN NEURAL TERRACES, STAIRCASES & ROYAL CIRCUIT RUNNER (ZERO Z-FIGHTING!)
  // =========================================================================
  const floorBoxes = [
    { x: 0,     y: 1.4, z: -0.5,  sx: 20.5, sy: 0.8, sz: 7.4 },
    { x: 0,     y: 1.4, z: -14.2, sx: 24.5, sy: 0.8, sz: 21.0 },
    { x: -19.2, y: 2.4, z: -14.8, sx: 9.2,  sy: 0.8, sz: 19.0 },
    { x: 17.8,  y: 1.4, z: -14.8, sx: 12.0, sy: 0.8, sz: 19.0 },
    { x: 0,     y: 1.4, z: -27.8, sx: 17.5, sy: 0.8, sz: 7.4 }
  ];
  group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), obsidianFloorMat, floorBoxes, false, true));

  // Brushed-Titanium & Gold Architectural Edge Trim Band along Terrace Perimeters
  const edgeTrimBoxes = [
    { x: -14.6, y: 2.78, z: -14.8, sx: 0.16, sy: 0.10, sz: 19.0 },
    { x: 0,     y: 1.79, z: 3.16,  sx: 20.5, sy: 0.08, sz: 0.16 },
    { x: -10.2, y: 1.79, z: -0.5,  sx: 0.16, sy: 0.08, sz: 7.4 },
    { x: 10.2,  y: 1.79, z: -0.5,  sx: 0.16, sy: 0.08, sz: 7.4 },
    { x: 23.75, y: 1.79, z: -14.8, sx: 0.16, sy: 0.08, sz: 19.0 }
  ];
  group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), amberGoldMat, edgeTrimBoxes, false, true));

  // Batched Obsidian-Basalt Staircases (top landings recessed -0.02m for zero Z-fighting!)
  const stairSteps = [];
  const stairNosings = [];
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    const sy = THREE.MathUtils.lerp(0.14, 1.77, t);
    const sz = THREE.MathUtils.lerp(7.9, 3.35, t);
    stairSteps.push({ x: 0, y: sy - 0.17, z: sz, sx: 8.8, sy: 0.34, sz: 0.52 });
    stairNosings.push({ x: 0, y: sy + 0.005, z: sz + 0.24, sx: 8.5, sy: 0.035, sz: 0.045 });
  }
  [-12.0, -20.2].forEach((sz) => {
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      const sx = THREE.MathUtils.lerp(-12.2, -14.8, t);
      const sy = THREE.MathUtils.lerp(1.9, 2.77, t);
      stairSteps.push({ x: sx, y: sy - 0.17, z: sz, sx: 0.66, sy: 0.34, sz: 4.4 });
      stairNosings.push({ x: sx + 0.31, y: sy + 0.005, z: sz, sx: 0.045, sy: 0.035, sz: 4.2 });
    }
  });
  // East Pasargadae Aqueduct Causeway (shortcut_2_3)
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    const sy = THREE.MathUtils.lerp(1.78, 2.38, t);
    const sz = THREE.MathUtils.lerp(-24.4, -40.6, t);
    stairSteps.push({ x: 20.5, y: sy - 0.25, z: sz, sx: 4.2, sy: 0.50, sz: 1.55 });
    stairNosings.push({ x: 20.5, y: sy + 0.005, z: sz + 0.72, sx: 3.9, sy: 0.032, sz: 0.05 });
  }
  // North Staircase to Gate III (stair_2_3)
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const sy = THREE.MathUtils.lerp(1.85, 2.38, t);
    const sz = THREE.MathUtils.lerp(-31.3, -35.6, t);
    stairSteps.push({ x: 0, y: sy - 0.16, z: sz, sx: 10.4, sy: 0.32, sz: 0.96 });
    stairNosings.push({ x: 0, y: sy + 0.005, z: sz + 0.45, sx: 10.0, sy: 0.032, sz: 0.05 });
  }
  group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), darkBasaltMat, stairSteps));
  group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), amberGoldMat, stairNosings, false, false));

  // Royal Obsidian-Sapphire & Bioluminescent Circuit Ceremonial Runner
  const royalRunner = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.036, 26.0), obsidianMarbleMat);
  royalRunner.position.set(0, 1.818, -14.0);
  royalRunner.receiveShadow = true;
  group.add(royalRunner);

  const runnerTrimTransforms = [
    { x: -1.68, y: 1.825, z: -14.0, sx: 0.10, sy: 0.035, sz: 26.0 },
    { x: 1.68,  y: 1.825, z: -14.0, sx: 0.10, sy: 0.035, sz: 26.0 }
  ];
  group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), amberGoldMat, runnerTrimTransforms, false, false));

  const runnerCyanTransforms = [
    { x: -1.42, y: 1.824, z: -14.0, sx: 0.055, sy: 0.032, sz: 25.4 },
    { x: 1.42,  y: 1.824, z: -14.0, sx: 0.055, sy: 0.032, sz: 25.4 }
  ];
  group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), emissiveCyanMat, runnerCyanTransforms, false, false));

  // Stairway Rosette Cyber-Frieze Parapets & West Monolith Heritage Wall
  [-4.65, 4.65].forEach((px) => {
    const paraGrp = new THREE.Group();
    paraGrp.position.set(px, 1.4, 5.5);
    paraGrp.rotation.x = -0.32;
    const paraCore = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.25, 5.6), cyberFriezeMat);
    paraCore.castShadow = true;
    const paraCap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.12, 5.72), brushedTitaniumMat);
    paraCap.position.y = 1.15;
    const paraGold = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.05, 5.76), amberGoldMat);
    paraGold.position.y = 1.23;
    paraGrp.add(paraCore, paraCap, paraGold);
    group.add(paraGrp);
  });

  // West Terrace Obsidian Cyber-Heritage Wall with Dark Frosted-Glass Bays & Glowing Frieze
  const reliefWallGrp = new THREE.Group();
  reliefWallGrp.position.set(-23.8, 2.8, -14.8);
  const reliefBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.4, 17.6), darkBasaltMat);
  reliefBase.position.y = 2.2;
  reliefBase.castShadow = true;
  reliefBase.receiveShadow = true;
  const reliefGlassPanel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.6, 15.8), frostedGlassMat);
  reliefGlassPanel.position.set(0.46, 2.2, 0);
  const reliefFriezeBand = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.42, 16.8), cyberFriezeMat);
  reliefFriezeBand.position.set(0.10, 2.35, 0);
  const reliefCrown = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.24, 18.0), brushedTitaniumMat);
  reliefCrown.position.y = 4.48;
  const reliefGoldRail = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 18.1), amberGoldMat);
  reliefGoldRail.position.y = 4.64;
  reliefWallGrp.add(reliefBase, reliefGlassPanel, reliefFriezeBand, reliefCrown, reliefGoldRail);
  group.add(reliefWallGrp);

  // =========================================================================
  // 2. GRAND GATE OF ALL NATIONS — OPEN-SKY SPLIT-PYLON CYBER-HERITAGE PORTAL (Z = 0.0)
  // =========================================================================
  // Sightline-engineered flanking pylons (top y = 1.8 + 7.0 = 8.8m, strictly clear of SE 3/4 camera view into courtyard!)
  [-4.4, 4.4].forEach((gx, idx) => {
    const side = idx === 0 ? -1 : 1;
    const jambGrp = new THREE.Group();
    jambGrp.position.set(gx, 1.8, 0);

    const pylonH = 6.95;
    // Chamfered obsidian-basalt pylon core + frosted-glass calligraphic panels + titanium corner ribs
    const jambCore = new THREE.Mesh(new THREE.BoxGeometry(2.2, pylonH, 2.4), darkBasaltMat);
    jambCore.position.y = pylonH / 2;
    jambCore.castShadow = true;
    jambCore.receiveShadow = true;

    const jambGlass = new THREE.Mesh(new THREE.BoxGeometry(1.62, pylonH - 0.85, 2.52), frostedGlassMat);
    jambGlass.position.y = pylonH / 2;

    const jambFrieze = new THREE.Mesh(new THREE.BoxGeometry(2.30, 1.28, 2.50), cyberFriezeMat);
    jambFrieze.position.y = pylonH - 0.88;

    const jambCyanSlit = new THREE.Mesh(new THREE.BoxGeometry(0.08, pylonH - 1.1, 2.58), emissiveCyanMat);
    jambCyanSlit.position.y = pylonH * 0.46;

    // 4 brushed-titanium vertical corner armor ribs
    [[-1.08, -1.18], [1.08, -1.18], [-1.08, 1.18], [1.08, 1.18]].forEach(([rx, rz]) => {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.18, pylonH + 0.18, 0.18), brushedTitaniumMat);
      rib.position.set(rx, (pylonH + 0.18) / 2, rz);
      jambGrp.add(rib);
    });

    // Stepped golden cornice + inward cantilevered neo-Persian pointed corbel fin (stops cleanly at x = ±3.1)
    const jambCap = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.30, 2.74), amberGoldMat);
    jambCap.position.y = pylonH + 0.14;

    const corbelFin = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 1.65), brushedTitaniumMat);
    corbelFin.position.set(-side * 0.92, pylonH + 0.42, 0);
    corbelFin.rotation.z = side * 0.32;

    const pylonSpire = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), amberGoldMat);
    pylonSpire.scale.set(0.85, 1.85, 0.85);
    pylonSpire.position.y = pylonH + 0.88;

    const pylonGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), emissiveCyanMat);
    pylonGem.position.y = pylonH + 1.56;

    jambGrp.add(jambCore, jambGlass, jambFrieze, jambCyanSlit, jambCap, corbelFin, pylonSpire, pylonGem);
    group.add(jambGrp);

    navigator.addBoxCollider(gx - 1.2, gx + 1.2, -1.3, 1.3, 1.0, 5.0);

    // Sculpted Obsidian-Titanium & Gold Winged Lamassu Guardians
    const lamassu = createCyberWingedLamassu(mats, side);
    lamassu.position.set(gx * 0.72, 1.8, 1.85);
    group.add(lamassu);
    navigator.addBoxCollider(gx * 0.72 - 1.0, gx * 0.72 + 1.0, 0.3, 3.4, 1.0, 5.0);
  });

  // Slender Translucent Fresnel Holographic Neo-Persian Pointed-Arch Light-Ribs (ZERO opaque central lintel!)
  const archHoloCyan = shared && typeof shared.createHologramMaterial === 'function'
    ? shared.createHologramMaterial({ color: 0x00f0ff, secondaryColor: 0xffb84d, opacity: 0.22 })
    : trackMat(new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
  archHoloCyan.depthWrite = false;

  const archHoloGold = shared && typeof shared.createHologramMaterial === 'function'
    ? shared.createHologramMaterial({ color: 0xffb84d, secondaryColor: 0x00f0ff, opacity: 0.20 })
    : trackMat(new THREE.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.20, blending: THREE.AdditiveBlending, depthWrite: false }));
  archHoloGold.depthWrite = false;

  const primaryArch = createHoloPointedArchTubes(3.55, 2.55, 0.055);
  const innerArch = createHoloPointedArchTubes(3.32, 2.20, 0.032);
  const archRibGrp = new THREE.Group();
  archRibGrp.position.set(0, 1.8 + 6.90, 0);
  [-0.55, 0.55].forEach((zOff) => {
    const lRib = new THREE.Mesh(primaryArch.leftGeo, archHoloCyan);
    const rRib = new THREE.Mesh(primaryArch.rightGeo, archHoloCyan);
    lRib.position.z = rRib.position.z = zOff;
    archRibGrp.add(lRib, rRib);
  });
  const lInner = new THREE.Mesh(innerArch.leftGeo, archHoloGold);
  const rInner = new THREE.Mesh(innerArch.rightGeo, archHoloGold);
  archRibGrp.add(lInner, rInner);
  group.add(archRibGrp);

  // Airy Translucent Holographic Faravahar-Astrolabe Echo at Open Arch Apex (100% see-through, zero sightline block!)
  const gateHoloCrest = buildFaravaharAstrolabeCrest({
    amberGoldMat: archHoloGold,
    brushedTitaniumMat: archHoloCyan,
    emissiveCyanMat: archHoloCyan,
    holoCyanMat: archHoloCyan,
    holoAmberMat: archHoloGold
  });
  gateHoloCrest.root.position.set(0, 1.8 + 9.65, 0.0);
  gateHoloCrest.root.scale.setScalar(0.62);
  group.add(gateHoloCrest.root);

  // Grand Sculpted Gold, Titanium & Holographic Faravahar-Astrolabe Crest crowning the West Cyber-Heritage Wall!
  // Always framed dramatically behind the courtyard vista facing +X toward the SE 3/4 camera — zero occlusion possible!
  const faravahar = buildFaravaharAstrolabeCrest(mats);
  faravahar.root.position.set(-23.4, 2.8 + 6.45, -14.8);
  faravahar.root.rotation.y = Math.PI / 2;
  faravahar.root.scale.setScalar(1.18);
  group.add(faravahar.root);
  navigator.addLightAnchor(0, 1.8 + 8.6, 1.4, 0xffb84d, 7.5, 18, false);
  navigator.addLightAnchor(-21.2, 2.8 + 6.5, -14.8, 0xffb84d, 7.0, 16, false);

  // =========================================================================
  // 3. 12 GRAND FLUTED DARK-BASALT & TITANIUM APADANA COLUMNS (HEAVILY INSTANCED!)
  // =========================================================================
  const colPositions = [
    [-9.2, -6.5], [9.2, -6.5], [-9.2, -14.0], [9.2, -14.0], [-9.2, -21.5], [9.2, -21.5],
    [-4.5, -8.5], [4.5, -8.5], [-4.5, -19.5], [4.5, -19.5],
    [-6.0, -29.2], [6.0, -29.2]
  ];
  const baseTransforms = [];
  const shaftTransforms = [];
  const collarTransforms = [];
  const capGoldTransforms = [];
  const capCoreTransforms = [];
  const lightFluteTransforms = [];

  colPositions.forEach(([cx, cz]) => {
    baseTransforms.push({ x: cx, y: 1.8, z: cz });
    shaftTransforms.push({ x: cx, y: 1.8 + 4.10, z: cz });
    collarTransforms.push({ x: cx, y: 1.8 + 7.55, z: cz });
    capGoldTransforms.push({ x: cx, y: 1.8 + 8.15, z: cz });
    capCoreTransforms.push({ x: cx, y: 1.8 + 8.65, z: cz });
    // Glowing vertical amber-gold light flute on courtyard-facing side of each Apadana column
    const inDir = cx < 0 ? 1 : -1;
    lightFluteTransforms.push({ x: cx + inDir * 0.44, y: 1.8 + 4.10, z: cz, sx: 0.05, sy: 6.2, sz: 0.06 });
    navigator.addCircleCollider(cx, cz, 0.78, 1.0, 6.0);
  });

  group.add(createInstancedBatch(createAchaemenidBellBaseGeometry(), brushedTitaniumMat, baseTransforms));
  group.add(createInstancedBatch(createFlutedColumnGeometry(0.40, 0.48, 6.7, 16), darkBasaltMat, shaftTransforms));
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.58, 0.44, 0.46, 12), brushedTitaniumMat, collarTransforms));
  group.add(createInstancedBatch(new THREE.BoxGeometry(2.05, 0.72, 0.78), amberGoldMat, capGoldTransforms));
  group.add(createInstancedBatch(new THREE.OctahedronGeometry(0.26, 0), emissiveCyanMat, capCoreTransforms, false, false));
  group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), emissiveAmberMat, lightFluteTransforms, false, false));

  // =========================================================================
  // 4. TOWERING NEO-PERSIAN CITADEL SKYLINE TOWERS, ATASHDAN ALTARS & IMMORTAL GUARDS
  // =========================================================================
  const citadelTowers = [
    { x: -24.8, y: 2.8, z: -5.2,  h: 11.8, accent: 'cyan' },
    { x: -24.8, y: 2.8, z: -24.4, h: 12.6, accent: 'amber' },
    { x: 24.8,  y: 1.8, z: -5.2,  h: 11.4, accent: 'cyan' },
    { x: 24.8,  y: 1.8, z: -24.4, h: 12.4, accent: 'amber' },
    { x: -10.6, y: 1.8, z: -31.8, h: 14.2, accent: 'amber' },
    { x: 10.6,  y: 1.8, z: -31.8, h: 14.2, accent: 'cyan' }
  ];
  const ctLower = [];
  const ctUpper = [];
  const ctRings = [];
  const ctLanterns = [];
  const ctCoresCyan = [];
  const ctCoresAmber = [];
  const ctSpires = [];
  const ctStripsCyan = [];
  const ctStripsAmber = [];

  citadelTowers.forEach((t) => {
    const lH = t.h * 0.56;
    const uH = t.h * 0.30;
    ctLower.push({ x: t.x, y: t.y + lH / 2, z: t.z, sx: 1.38, sy: lH, sz: 1.38 });
    ctUpper.push({ x: t.x, y: t.y + lH + uH / 2, z: t.z, sx: 1.04, sy: uH, sz: 1.04 });
    ctRings.push({ x: t.x, y: t.y + lH, z: t.z, sx: 1.58, sy: 0.34, sz: 1.58 });
    ctRings.push({ x: t.x, y: t.y + lH + uH, z: t.z, sx: 1.24, sy: 0.28, sz: 1.24 });
    ctLanterns.push({ x: t.x, y: t.y + lH + uH + 0.96, z: t.z, sx: 1.02, sy: 1.60, sz: 1.02 });
    ctSpires.push({ x: t.x, y: t.y + lH + uH + 2.75, z: t.z, sx: 0.72, sy: 2.2, sz: 0.72 });

    const coreTr = { x: t.x, y: t.y + lH + uH + 0.96, z: t.z, sx: 0.42, sy: 0.95, sz: 0.42 };
    if (t.accent === 'cyan') ctCoresCyan.push(coreTr);
    else ctCoresAmber.push(coreTr);

    const dirX = t.x < -12 ? 1 : (t.x > 12 ? -1 : 0);
    const dirZ = t.z < -28 ? 1 : 0;
    const stripTr = {
      x: t.x + dirX * 1.44,
      y: t.y + t.h * 0.45,
      z: t.z + dirZ * 1.44,
      sx: dirX !== 0 ? 0.09 : 0.16,
      sy: t.h * 0.78,
      sz: dirZ !== 0 ? 0.09 : 0.16
    };
    if (t.accent === 'cyan') ctStripsCyan.push(stripTr);
    else ctStripsAmber.push(stripTr);
  });

  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.92, 1.06, 1, 8), darkBasaltMat, ctLower));
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.86, 0.96, 1, 8), anodizedDarkMat, ctUpper));
  group.add(createInstancedBatch(new THREE.CylinderGeometry(1.0, 1.0, 1, 8), amberGoldMat, ctRings));
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.88, 0.88, 1, 8), frostedGlassCyanMat, ctLanterns, false, false));
  group.add(createInstancedBatch(new THREE.ConeGeometry(1.0, 1.0, 8), amberGoldMat, ctSpires));
  if (ctCoresCyan.length) group.add(createInstancedBatch(new THREE.OctahedronGeometry(1, 0), emissiveCyanMat, ctCoresCyan, false, false));
  if (ctCoresAmber.length) group.add(createInstancedBatch(new THREE.OctahedronGeometry(1, 0), emissiveAmberMat, ctCoresAmber, false, false));
  if (ctStripsCyan.length) group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), emissiveCyanMat, ctStripsCyan, false, false));
  if (ctStripsAmber.length) group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), emissiveAmberMat, ctStripsAmber, false, false));

  // Ceremonial Obsidian-Titanium Atashdan Fire Altars (6 exact spots)
  const altarSpots = [
    { x: -3.8, y: 2.35, z: -4.2 }, { x: 3.8, y: 2.35, z: -4.2 },
    { x: -3.8, y: 2.35, z: -23.5 }, { x: 3.8, y: 2.35, z: -23.5 },
    { x: 14.5, y: 2.35, z: -8.5 }, { x: 14.5, y: 2.35, z: -20.5 }
  ];
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.40, 0.56, 1.12, 8), anodizedDarkMat, altarSpots));
  group.add(createInstancedBatch(
    new THREE.CylinderGeometry(0.54, 0.42, 0.16, 8),
    amberGoldMat,
    altarSpots.map((a) => ({ x: a.x, y: a.y + 0.56, z: a.z }))
  ));
  group.add(createInstancedBatch(
    new THREE.CylinderGeometry(0.46, 0.46, 0.42, 8, 1, true),
    frostedGlassCyanMat,
    altarSpots.map((a) => ({ x: a.x, y: a.y + 0.82, z: a.z })),
    false, false
  ));
  const sharedFireGeo = new THREE.PlaneGeometry(0.75, 1.08, 4, 6);
  altarSpots.forEach((a) => {
    const fl = new THREE.Mesh(sharedFireGeo, fireMat);
    fl.position.set(a.x, a.y + 0.96, a.z);
    fl.userData.dynamic = true; // Plasma fire shader scales local p.y -> keep per-altar local origin!
    group.add(fl);
  });

  // Stylized Obsidian-Gold Immortal Royal Guard Monoliths (8 exact spots, batched!)
  const guardSpots = [
    { x: -7.2,  y: 2.8, z: 2.2 },   { x: 7.2,  y: 2.8, z: 2.2 },
    { x: -11.2, y: 2.8, z: -6.5 },  { x: 11.2, y: 2.8, z: -6.5 },
    { x: -11.2, y: 2.8, z: -21.5 }, { x: 11.2, y: 2.8, z: -21.5 },
    { x: -21.5, y: 3.8, z: -9.5 },  { x: -21.5, y: 3.8, z: -20.0 }
  ];
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.30, 0.44, 1.95, 8), anodizedDarkMat, guardSpots));
  group.add(createInstancedBatch(
    new THREE.CylinderGeometry(0.24, 0.28, 0.46, 8),
    amberGoldMat,
    guardSpots.map((g) => ({ x: g.x, y: g.y + 1.18, z: g.z }))
  ));
  group.add(createInstancedBatch(
    new THREE.CylinderGeometry(0.036, 0.036, 3.35, 8),
    brushedTitaniumMat,
    guardSpots.map((g) => ({ x: g.x + (g.x < 0 ? 0.34 : -0.34), y: g.y + 0.55, z: g.z + 0.24 }))
  ));
  group.add(createInstancedBatch(
    new THREE.OctahedronGeometry(0.11, 0),
    emissiveAmberMat,
    guardSpots.map((g) => ({ x: g.x + (g.x < 0 ? 0.34 : -0.34), y: g.y + 2.30, z: g.z + 0.24, sy: 1.9 })),
    false, false
  ));

  // =========================================================================
  // 5. CENTRAL CYRUS-CYLINDER HERITAGE PHILOSOPHY ASTROLABE SPIRE (0, 1.8, -14.0)
  // =========================================================================
  const philGrp = new THREE.Group();
  philGrp.position.set(0, 1.8, -14.0);

  const philBase1 = new THREE.Mesh(new THREE.CylinderGeometry(2.34, 2.68, 0.34, 8), obsidianMarbleMat);
  philBase1.position.y = 0.17;
  philBase1.receiveShadow = true;
  philBase1.castShadow = true;

  const philBase2 = new THREE.Mesh(new THREE.CylinderGeometry(1.74, 2.02, 0.36, 8), anodizedDarkMat);
  philBase2.position.y = 0.52;
  philBase2.receiveShadow = true;

  const philGoldRing = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.038, 8, 36), amberGoldMat);
  philGoldRing.rotation.x = Math.PI / 2;
  philGoldRing.position.y = 0.35;

  const philCyanRing = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.026, 8, 36), emissiveCyanMat);
  philCyanRing.rotation.x = Math.PI / 2;
  philCyanRing.position.y = 0.71;

  // Inner frosted-glass illuminated core column inside the rotating Cyrus Cylinder
  const philInnerGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 2.4, 16), frostedGlassCyanMat);
  philInnerGlass.position.y = 1.88;
  philGrp.add(philBase1, philBase2, philGoldRing, philCyanRing, philInnerGlass);

  // Rotating Holographic Obsidian-Gold Cyrus Cylinder Drum (emissiveIntensity <= 0.60 for razor-sharp copy!)
  const philTex = createMonumentPlaqueTexture({
    eyebrow: 'CIVILIZATIONAL THESIS  ·  AYANDEH.AI',
    title: 'EDGE OF HUMANITY’S TECHNOLOGY',
    lines: [
      'Each generation inherits the achievements of those before it',
      'and moves the boundary of possibility forward.'
    ],
    baseHex: '#0d1424',
    borderHex: '#ffb84d',
    textHex: '#fff4d2'
  });
  tracker.textures.push(philTex.map, philTex.emissiveMap);
  const cylDrumMat = trackMat(new THREE.MeshStandardMaterial({
    map: philTex.map,
    emissive: 0xffb84d,
    emissiveMap: philTex.emissiveMap,
    emissiveIntensity: 0.56,
    side: THREE.DoubleSide,
    roughness: 0.34,
    metalness: 0.25
  }));
  const cylDrumGrp = new THREE.Group();
  cylDrumGrp.position.y = 1.92;
  const cylDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(1.40, 1.40, 1.48, 32, 1, true),
    cylDrumMat
  );
  const drumTopRing = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.048, 8, 36), amberGoldMat);
  drumTopRing.rotation.x = Math.PI / 2;
  drumTopRing.position.y = 0.74;
  const drumBotRing = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.048, 8, 36), brushedTitaniumMat);
  drumBotRing.rotation.x = Math.PI / 2;
  drumBotRing.position.y = -0.74;
  cylDrumGrp.add(cylDrum, drumTopRing, drumBotRing);
  cylDrumGrp.userData.dynamic = true;
  philGrp.add(cylDrumGrp);

  // Crowning Elevated Persian Armillary Sun-Astrolabe & Faceted Knowledge Spire (Y = 4.65m above terrace!)
  const astrolabeCrown = new THREE.Group();
  astrolabeCrown.position.y = 4.55;
  const astroRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.042, 10, 40), amberGoldMat);
  const astroRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.032, 8, 36), brushedTitaniumMat);
  astroRing2.rotation.x = Math.PI / 3;
  const astroRing3 = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.026, 8, 32), holoCyanMat);
  astroRing3.rotation.y = Math.PI / 3;
  const astroSpire = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), holoAmberMat);
  astroSpire.scale.set(0.75, 2.2, 0.75);
  const astroHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), emissiveCyanMat);
  astrolabeCrown.add(astroRing1, astroRing2, astroRing3, astroSpire, astroHeart);
  astrolabeCrown.userData.dynamic = true;
  philGrp.add(astrolabeCrown);

  let centralBeacon = null;
  if (shared && typeof shared.createTowerBeacon === 'function') {
    centralBeacon = shared.createTowerBeacon(0xffb84d, 12.0, 0.44);
    centralBeacon.group.position.set(0, 5.2, 0);
    centralBeacon.group.userData.dynamic = true;
    philGrp.add(centralBeacon.group);
    tracker.disposables.push(centralBeacon);
  }

  group.add(philGrp);
  navigator.addCircleCollider(0, -14.0, 2.5, 1.0, 6.0);
  navigator.addLightAnchor(0, 1.8 + 4.4, -14.0, 0xffb84d, 8.0, 18, false);

  // =========================================================================
  // 6. THREE TOWERING CHRONOLOGICAL ACADEMIC STAGE TOWERS (STAGES 1 -> 2 -> 3)
  // =========================================================================
  const eduSpecs = [
    {
      x: -19.0, y: 2.8, z: -14.5, rotY: 0.58,
      stageNum: 'I', status: 'COMPLETED',
      degree: 'ASSOC. COMPUTER NETWORKS',
      uni: 'UAST — Shahid Mohammad Rasool-Allah (Network Security)',
      accentHex: '#00f0ff', accentColor: 0x00f0ff, stageKey: 'networks', isApex: false
    },
    {
      x: 18.0, y: 1.8, z: -14.5, rotY: -0.58,
      stageNum: 'II', status: 'CURRENT STUDENT',
      degree: 'B.SC. WEB DEVELOPMENT',
      uni: 'University of Culture & Art — Branch 12',
      accentHex: '#00e5c3', accentColor: 0x00e5c3, stageKey: 'web', isApex: false
    },
    {
      x: 0, y: 1.8, z: -27.5, rotY: 0,
      stageNum: 'III', status: 'CURRENT STUDENT',
      degree: 'MBA CANDIDATE',
      uni: 'University of Tehran — College of Management',
      accentHex: '#ffb84d', accentColor: 0xffb84d, stageKey: 'mba', isApex: true
    }
  ];

  const eduMonuments = eduSpecs.map((spec) => {
    const tower = buildAcademicStageTower({ ...spec, shared, mats, tracker });
    group.add(tower.grp);
    navigator.addCircleCollider(spec.x, spec.z, 2.15, spec.y - 0.5, spec.y + 4.5);
    navigator.addLightAnchor(spec.x, spec.y + 3.6, spec.z, spec.accentColor, 6.2, 14, false);
    return tower;
  });

  // =========================================================================
  // 7. PASARGADAE DARK-MIRROR WATER BASIN, VOLUMETRIC SHAFTS & GPU MOTES
  // =========================================================================
  const basinWaterMat = trackMat(createPersianWaterMaterial(false));
  const basinWater = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 8.2, 8, 16), basinWaterMat);
  basinWater.rotation.x = -Math.PI / 2;
  basinWater.position.set(13.8, 1.855, -14.5);
  basinWater.userData.dynamic = true;
  group.add(basinWater);

  // Obsidian-Titanium Reflecting Pool Coping & Submerged Cyan Accent Strips
  const copingTransforms = [
    { x: 12.42, y: 1.88, z: -14.5, sx: 0.22, sy: 0.16, sz: 8.6 },
    { x: 15.18, y: 1.88, z: -14.5, sx: 0.22, sy: 0.16, sz: 8.6 },
    { x: 13.8,  y: 1.88, z: -10.3, sx: 2.98, sy: 0.16, sz: 0.22 },
    { x: 13.8,  y: 1.88, z: -18.7, sx: 2.98, sy: 0.16, sz: 0.22 }
  ];
  group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), brushedTitaniumMat, copingTransforms));
  const poolGlowTransforms = [
    { x: 12.56, y: 1.84, z: -14.5, sx: 0.05, sy: 0.04, sz: 8.1 },
    { x: 15.04, y: 1.84, z: -14.5, sx: 0.05, sy: 0.04, sz: 8.1 }
  ];
  group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), emissiveCyanMat, poolGlowTransforms, false, false));

  // Dramatic Volumetric Amber-Gold & Cyan Sky Shafts
  [
    { x: -5.5, y: 8.6, z: -11.5, col: 0xffb84d, op: 0.12, rz: -0.22 },
    { x: 5.5,  y: 8.6, z: -16.0, col: 0x00e5ff, op: 0.10, rz: -0.22 },
    { x: 0.0,  y: 9.2, z: -27.5, col: 0xffb84d, op: 0.13, rz: -0.14 }
  ].forEach((b) => {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 4.1, 15.5, 20, 1, true),
      makeShaftMat(b.col, b.op)
    );
    beam.position.set(b.x, b.y, b.z);
    beam.rotation.z = b.rz;
    beam.userData.dynamic = true;
    group.add(beam);
  });

  // GPU Floating Ambient Heritage-Data Micro-Motes (60 amber & cyan sparks, 0 CPU per-frame loop!)
  const sharedTimeUniform = shared && shared.neuralPulseUniforms ? shared.neuralPulseUniforms.uTime : null;
  const MOTE_COUNT = 60;
  const motePositions = new Float32Array(MOTE_COUNT * 3);
  const moteSeeds = new Float32Array(MOTE_COUNT * 3);
  const moteSizes = new Float32Array(MOTE_COUNT);
  const moteColors = new Float32Array(MOTE_COUNT * 3);
  const cGold = new THREE.Color(0xffb84d);
  const cCyan = new THREE.Color(0x00f0ff);
  for (let i = 0; i < MOTE_COUNT; i++) {
    motePositions[i * 3] = (Math.random() - 0.5) * 40;
    motePositions[i * 3 + 1] = 3.0 + Math.random() * 9.5;
    motePositions[i * 3 + 2] = -30.5 + Math.random() * 32.0;
    moteSeeds[i * 3] = Math.random() * Math.PI * 2;
    moteSeeds[i * 3 + 1] = 0.30 + Math.random() * 0.50;
    moteSeeds[i * 3 + 2] = Math.random();
    moteSizes[i] = 0.65 + Math.random() * 0.85;
    const col = i % 2 === 0 ? cGold : cCyan;
    moteColors[i * 3] = col.r;
    moteColors[i * 3 + 1] = col.g;
    moteColors[i * 3 + 2] = col.b;
  }
  const moteGpu = (shared && typeof shared.createGpuParticles === 'function')
    ? shared.createGpuParticles({
        positions: motePositions,
        seeds: moteSeeds,
        sizes: moteSizes,
        colors: moteColors,
        mode: 'float',
        sway: 0.60,
        swayY: 0.45,
        baseSize: 13.0,
        opacity: 0.78,
        softness: 4.2
      })
    : createGpuParticles({
        positions: motePositions,
        seeds: moteSeeds,
        sizes: moteSizes,
        colors: moteColors,
        mode: 'float',
        sway: 0.60,
        swayY: 0.45,
        baseSize: 13.0,
        opacity: 0.78,
        softness: 4.2,
        uTime: sharedTimeUniform
      });
  group.add(moteGpu.points);
  tracker.disposables.push(moteGpu);

  // Merge all static Lamassu, Gate of All Nations, parapets, relief wall, arch ribs & academic tower frames!
  mergeStaticGroupByMaterial(group);

  // =========================================================================
  // 8. PER-FRAME ANIMATION & BIOME CULLING / DISPOSAL CONTRACT
  // =========================================================================
  return {
    group,
    boundsZ: [-42.0, 9.0],
    update(dt, time, heroPos) {
      // Rotating Cyrus Cylinder & Crowning Sun-Astrolabe
      cylDrumGrp.rotation.y += 0.22 * dt;
      astroRing1.rotation.y = time * 0.42;
      astroRing1.rotation.x = Math.sin(time * 0.5) * 0.24;
      astroRing2.rotation.z = -time * 0.58;
      astroRing3.rotation.x = time * 0.72;
      astroSpire.rotation.y = -time * 0.45;
      astroHeart.rotation.y = time * 1.4;
      astrolabeCrown.position.y = 4.55 + Math.sin(time * 1.8) * 0.10;
      if (centralBeacon) {
        const dCenter = Math.hypot(heroPos.x, heroPos.z + 14.0);
        centralBeacon.setWake(dCenter < 9.5 ? 1.0 : 0.35);
        centralBeacon.update(time);
      }

      // Floating Faravahar-Astrolabe Monument Crest (West Wall) & Translucent Portal Apex Echo
      faravahar.root.position.y = 2.8 + 6.45 + Math.sin(time * 1.6) * 0.16;
      faravahar.outerAstrolabe.rotation.z = time * 0.35;
      faravahar.innerAstrolabe.rotation.z = -time * 0.62;
      faravahar.sunCore.rotation.y = time * 1.2;

      gateHoloCrest.root.position.y = 1.8 + 9.65 + Math.sin(time * 1.6 + 1.2) * 0.12;
      gateHoloCrest.outerAstrolabe.rotation.z = -time * 0.38;
      gateHoloCrest.innerAstrolabe.rotation.z = time * 0.66;
      gateHoloCrest.sunCore.rotation.y = -time * 1.1;

      // Water caustic shader & fallback shaft/particle time sync
      if (basinWaterMat.uniforms && basinWaterMat.uniforms.uTime) {
        basinWaterMat.uniforms.uTime.value = time;
      }
      for (let i = 0; i < shaftMaterials.length; i++) {
        const m = shaftMaterials[i];
        if (m.uniforms && m.uniforms.uTime) m.uniforms.uTime.value = time;
      }
      if (!sharedTimeUniform) {
        moteGpu.update(time);
      }

      // 3 Towering Academic Stage Exhibits — proximity wake & bespoke symbol choreography
      for (let ei = 0; ei < eduMonuments.length; ei++) {
        const m = eduMonuments[ei];
        const d = Math.hypot(heroPos.x - m.x, heroPos.z - m.z);
        m.wake = THREE.MathUtils.lerp(m.wake, d < 7.8 ? 1.0 : 0.22, Math.min(1, dt * 3.5));

        // Plaque stays strictly below 0.86 bloom threshold for razor-sharp readability
        m.pMat.emissiveIntensity = 0.26 + m.wake * 0.34;

        const spin = 0.52 + m.wake * 1.55;
        m.crest.rotation.y += spin * 0.65 * dt;
        m.crest.position.y = m.baseY + m.wake * 0.34 + Math.sin(time * 2.4 + m.x) * 0.09;

        m.animParts.goldRing1.rotation.x += spin * 0.72 * dt;
        m.animParts.goldRing2.rotation.z -= spin * 0.85 * dt;
        m.animParts.crystalCore.rotation.y -= spin * 1.2 * dt;
        if (m.animParts.extraGrp) {
          m.animParts.extraGrp.rotation.y -= spin * 0.48 * dt;
        }

        if (m.beacon) {
          m.beacon.setWake(m.wake);
          m.beacon.update(time);
        }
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
