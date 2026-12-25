import * as THREE from 'three';
import { createMonumentPlaqueTexture } from '../textures.js?v=4.1';
import { createVolumetricBeamMaterial } from '../shaders.js?v=4.1';
import { createInstancedBatch, mergeStaticGroupByMaterial } from '../batcher.js?v=4.1';
import { patchFlagWindShader, createGpuParticles } from '../graphics/Shaders.js?v=4.1';

// Reusable scratch matrix for zero-GC tally pylon animation
const _tallyMat4 = new THREE.Matrix4();

/** Build a crisp obsidian-glass plaque material calibrated strictly below selective bloom threshold (0.86) */
function createAtelierPlaqueMaterial(shared, { eyebrow, title, lines, accentHex = '#00f0ff', baseHex = '#0b101c', textHex = '#eaf6ff', initialEmissive = 0.42 }, tracker = null) {
  if (shared && typeof shared.createPlaqueMaterial === 'function') {
    const mat = shared.createPlaqueMaterial({ eyebrow, title, lines, accentHex });
    if (mat && typeof mat.emissiveIntensity === 'number') {
      mat.emissiveIntensity = Math.min(0.62, initialEmissive);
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
    emissiveIntensity: Math.min(0.62, initialEmissive),
    roughness: 0.28,
    metalness: 0.25
  });
  if (tracker) {
    tracker.textures.push(tex.map, tex.emissiveMap);
    tracker.materials.push(mat);
  }
  return mat;
}

/** Build a high-res holographic-silk royal obsidian, cyan & gold AYANDEH.AI banner texture */
function createBannerClothTexture() {
  const w = 1024, h = 584;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Deep obsidian-sapphire velvet silk gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#070c1a');
  bg.addColorStop(0.45, '#0c1d3d');
  bg.addColorStop(0.82, '#0a2d4a');
  bg.addColorStop(1, '#08172b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Fine woven silk sheen bands
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0, 240, 255, 0.025)' : 'rgba(255, 184, 77, 0.018)';
    ctx.fillRect(0, (i * h) / 24, w, h / 24);
  }

  // Subtle geometric neural circuit filigree in background
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const yOff = 84 + i * 104;
    ctx.beginPath();
    ctx.moveTo(64, yOff);
    ctx.lineTo(190, yOff);
    ctx.lineTo(222, yOff + (i % 2 === 0 ? 22 : -22));
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w - 64, yOff);
    ctx.lineTo(w - 190, yOff);
    ctx.lineTo(w - 222, yOff + (i % 2 === 0 ? 22 : -22));
    ctx.stroke();
  }

  // Ornate Double Gold & Bioluminescent Cyan Frame
  ctx.strokeStyle = '#ffb84d';
  ctx.lineWidth = 12;
  ctx.strokeRect(22, 22, w - 44, h - 44);
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.72)';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(44, 44, w - 88, h - 88);

  // Corner gold & cyan diamond ornaments
  const corners = [[62, 62], [w - 62, 62], [62, h - 62], [w - 62, h - 62]];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 13);
    ctx.lineTo(cx + 13, cy);
    ctx.lineTo(cx, cy + 13);
    ctx.lineTo(cx - 13, cy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#00f0ff';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing Persian 8-Pointed Star-Astrolabe Emblem (top center)
  const sx = w * 0.5, sy = h * 0.34, rOut = 92, rIn = 40;
  const glow = ctx.createRadialGradient(sx, sy, 6, sx, sy, 148);
  glow.addColorStop(0, 'rgba(0, 240, 255, 0.42)');
  glow.addColorStop(0.45, 'rgba(255, 184, 77, 0.25)');
  glow.addColorStop(1, 'rgba(0, 240, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, 148, 0, Math.PI * 2);
  ctx.fill();

  // Subtle astrolabe orbital ring around emblem
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sx, sy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? rOut : rIn;
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    const px = sx + Math.cos(a) * r;
    const py = sy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const starGrad = ctx.createLinearGradient(sx, sy - rOut, sx, sy + rOut);
  starGrad.addColorStop(0, '#fff3c4');
  starGrad.addColorStop(0.5, '#ffb84d');
  starGrad.addColorStop(1, '#d97706');
  ctx.fillStyle = starGrad;
  ctx.fill();
  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Cyan neural core jewel inside star
  ctx.beginPath();
  ctx.arc(sx, sy, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#00f0ff';
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Monumental Crisp AYANDEH.AI Lettering
  ctx.fillStyle = '#f8fbff';
  ctx.font = '800 84px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 240, 255, 0.45)';
  ctx.shadowBlur = 14;
  ctx.fillText('AYANDEH.AI', w * 0.5, h * 0.69);

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#7de8ff';
  ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PERSIAN HERITAGE  ·  FUTURE OF AI', w * 0.5, h * 0.835);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Connect two 3D joints with a smooth tapered sculpted limb segment */
function createLimb(pA, pB, rA, rB, mat, radialSegs = 16) {
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rB, rA, len, radialSegs), mat);
  mesh.position.copy(pA).add(pB).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Connect two 3D points with a glowing synapse or tether cylinder */
function createEnergyLink(pA, pB, radius, mat) {
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), mat);
  mesh.position.copy(pA).add(pB).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return mesh;
}

/** Build Sculpted Flowing Platinum-Marble Cape cascading heroically behind the standing figure */
function createSculptedCapeGeometry() {
  const segU = 26, segV = 20;
  const positions = new Float32Array((segU + 1) * (segV + 1) * 3);
  const indices = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = Math.max(0, Math.min(1, iv / segV)); // 0 = shoulders, 1 = sweeping bottom hem
    for (let iu = 0; iu <= segU; iu++) {
      const u = Math.max(0, Math.min(1, iu / segU)); // 0 = left edge, 1 = right edge
      const s = (u - 0.5) * 2; // -1..1

      const halfWidth = 0.44 + v * 0.48;
      const windSweepX = -Math.pow(v, 1.42) * 0.54; // sweeps dynamically back-left balancing the right-side flag
      const ripple =
        Math.sin(s * Math.PI * 2.8 + v * 1.6) * (0.028 + v * 0.072) +
        Math.cos(s * Math.PI * 5.0 - v * 2.2) * (0.012 * v);

      const x = s * halfWidth + windSweepX;
      const y = 2.10 - v * 1.66 + Math.sin(u * Math.PI) * 0.055;
      const z = -0.17 - Math.pow(v, 1.12) * 0.56 - (1 - s * s) * 0.11 + ripple;

      const idx = iv * (segU + 1) + iu;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = (iv + 1) * (segU + 1) + iu;
      const c = (iv + 1) * (segU + 1) + iu + 1;
      const d = iv * (segU + 1) + iu + 1;
      indices.push(a, b, c, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Museum-Grade AAA Heroic Standing Flag-Bearer Statue (Arshia's Monument in Gate I)
 * Precision-sculpted white-platinum marble & brushed-titanium standing figure with
 * flowing cape, diagonal gilded sash, raised arm gripping a tall titanium-gold spear
 * flagpole, and animated holographic-silk AYANDEH.AI royal banner.
 */
function buildFlagBearerStatue({
  marbleMat,
  titaniumMat,
  anodizedMat,
  goldMat,
  emissiveCyanMat,
  frostedGlassMat,
  shared,
  tracker
}) {
  const root = new THREE.Group();

  // 1. Chamfered Obsidian-Titanium Sculptural Plinth & Platinum Heroic Stance Terrace
  const plinthBase = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.12, 0.22, 16), anodizedMat);
  plinthBase.position.y = 0.11;
  plinthBase.castShadow = true;
  plinthBase.receiveShadow = true;

  const plinthGoldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.028, 10, 32), goldMat);
  plinthGoldTrim.rotation.x = Math.PI / 2;
  plinthGoldTrim.position.y = 0.22;

  const plinthCyanLine = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.016, 8, 32), emissiveCyanMat);
  plinthCyanLine.rotation.x = Math.PI / 2;
  plinthCyanLine.position.y = 0.09;

  const stanceTerrace = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.88, 0.15, 16), marbleMat);
  stanceTerrace.position.y = 0.285;
  stanceTerrace.receiveShadow = true;
  root.add(plinthBase, plinthGoldTrim, plinthCyanLine, stanceTerrace);

  // 2. Heroic Contrapposto Stance — Sculpted Armored Boots, Greaves, Knees & Thighs
  const lAnkle = new THREE.Vector3(-0.22, 0.37, 0.17);
  const lKnee  = new THREE.Vector3(-0.21, 0.87, 0.13);
  const lHip   = new THREE.Vector3(-0.16, 1.35, 0.02);

  const rAnkle = new THREE.Vector3(0.24, 0.37, -0.10);
  const rKnee  = new THREE.Vector3(0.21, 0.87, -0.05);
  const rHip   = new THREE.Vector3(0.16, 1.35, -0.02);

  const makeBoot = (pos, rotY) => {
    const bGrp = new THREE.Group();
    bGrp.position.copy(pos);
    bGrp.rotation.y = rotY;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.09, 0.38), anodizedMat);
    sole.position.set(0, 0.025, 0.06);
    const vamp = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), titaniumMat);
    vamp.scale.set(0.92, 0.68, 1.48);
    vamp.position.set(0, 0.065, 0.08);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.102, 0.16, 14), titaniumMat);
    cuff.position.set(0, 0.14, 0.0);
    const ankleRing = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.015, 8, 20), goldMat);
    ankleRing.rotation.x = Math.PI / 2;
    ankleRing.position.set(0, 0.19, 0.0);
    bGrp.add(sole, vamp, cuff, ankleRing);
    return bGrp;
  };
  root.add(makeBoot(lAnkle, -0.18), makeBoot(rAnkle, 0.24));
  root.add(
    createLimb(lAnkle, lKnee, 0.094, 0.115, marbleMat),
    createLimb(lKnee, lHip, 0.116, 0.152, marbleMat),
    createLimb(rAnkle, rKnee, 0.094, 0.115, marbleMat),
    createLimb(rKnee, rHip, 0.116, 0.152, marbleMat)
  );
  // Sculpted Titanium Knee Guards
  [lKnee, rKnee].forEach((k) => {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.114, 14, 12), marbleMat);
    cap.position.copy(k);
    const guard = new THREE.Mesh(new THREE.OctahedronGeometry(0.088, 1), titaniumMat);
    guard.scale.set(0.95, 1.15, 0.6);
    guard.position.set(k.x, k.y, k.z + 0.095);
    root.add(cap, guard);
  });

  // 3. Fluted Draped Classical Tunic Skirt + Gilded Hem Trim + Armored Sash Belt
  const skirtPts = [
    new THREE.Vector2(0.44, 0.84),
    new THREE.Vector2(0.38, 1.04),
    new THREE.Vector2(0.32, 1.24),
    new THREE.Vector2(0.27, 1.39),
  ];
  const skirtGeo = new THREE.LatheGeometry(skirtPts, 32);
  const sPos = skirtGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i), y = sPos.getY(i), z = sPos.getZ(i);
    const ang = Math.atan2(z, x);
    const depth = (1.39 - y) * 0.068;
    const pleat = 1 + Math.sin(ang * 12) * depth;
    sPos.setXYZ(i, x * pleat * 1.08, y, z * pleat * 0.84);
  }
  skirtGeo.computeVertexNormals();
  const skirt = new THREE.Mesh(skirtGeo, marbleMat);
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  root.add(skirt);

  // Subtle gilded geometric trim on skirt hem
  const skirtHem = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.018, 8, 32), goldMat);
  skirtHem.rotation.x = Math.PI / 2;
  skirtHem.scale.set(1.06, 0.84, 1.0);
  skirtHem.position.set(0, 0.85, 0);
  root.add(skirtHem);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.292, 0.055, 12, 28), titaniumMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.08, 0.78, 1.0);
  belt.position.set(0, 1.38, 0.01);

  const bucklePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.055, 8), goldMat);
  bucklePlate.rotation.x = Math.PI / 2;
  bucklePlate.position.set(0, 1.38, 0.26);
  const buckleJewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), emissiveCyanMat);
  buckleJewel.position.set(0, 1.38, 0.295);
  root.add(belt, bucklePlate, buckleJewel);

  // 4. Sculpted Heroic Torso, Brushed-Titanium Shoulder Pauldrons & Diagonal Gilded Sash
  const torsoPts = [
    new THREE.Vector2(0.25, 1.37),
    new THREE.Vector2(0.285, 1.57),
    new THREE.Vector2(0.37, 1.85),
    new THREE.Vector2(0.41, 2.04),
    new THREE.Vector2(0.25, 2.15),
    new THREE.Vector2(0.125, 2.19),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 28);
  torsoGeo.scale(1.18, 1.0, 0.69);
  const torso = new THREE.Mesh(torsoGeo, marbleMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  root.add(torso);

  // Sculpted Brushed-Titanium Collar Gorget & Layered Pauldrons
  const gorget = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.036, 10, 24), titaniumMat);
  gorget.rotation.x = Math.PI / 2 + 0.18;
  gorget.scale.set(1.18, 0.9, 1.0);
  gorget.position.set(0, 2.13, 0.04);
  root.add(gorget);

  [-1, 1].forEach((side) => {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), titaniumMat);
    pauldron.position.set(side * 0.43, 2.03, 0.01);
    pauldron.rotation.z = -side * 0.48;
    pauldron.scale.set(1.05, 0.92, 1.12);
    pauldron.castShadow = true;
    const pRim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.014, 8, 22), goldMat);
    pRim.position.set(side * 0.44, 1.98, 0.01);
    pRim.rotation.x = Math.PI / 2;
    pRim.rotation.y = side * 0.48;
    root.add(pauldron, pRim);
  });

  // Diagonal Ceremonial Gilded Sash & 8-Pointed Star Shoulder Medallion Clasp
  const sashCore = createLimb(
    new THREE.Vector3(-0.35, 2.06, 0.17),
    new THREE.Vector3(0.25, 1.40, 0.22),
    0.056, 0.056, anodizedMat, 12
  );
  const sashGoldEdge = createLimb(
    new THREE.Vector3(-0.33, 2.07, 0.195),
    new THREE.Vector3(0.27, 1.41, 0.24),
    0.022, 0.022, goldMat, 10
  );
  const shoulderClasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 1), goldMat);
  shoulderClasp.scale.set(1.12, 1.12, 0.48);
  shoulderClasp.position.set(-0.34, 2.06, 0.21);
  const claspCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), emissiveCyanMat);
  claspCore.position.set(-0.34, 2.06, 0.25);
  root.add(sashCore, sashGoldEdge, shoulderClasp, claspCore);

  // 5. Sweeping Sculpted Flowing Platinum-Marble Cape
  const capeMat = marbleMat.clone();
  capeMat.side = THREE.DoubleSide;
  if (tracker) tracker.materials.push(capeMat);
  const cape = new THREE.Mesh(createSculptedCapeGeometry(), capeMat);
  cape.castShadow = true;
  cape.receiveShadow = true;
  root.add(cape);

  // 6. Noble Sculpted Platinum-Marble Head (Gazing slightly upward toward the horizon)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.118, 0.21, 16), marbleMat);
  neck.position.set(0, 2.25, 0.02);
  root.add(neck);

  const headGrp = new THREE.Group();
  headGrp.position.set(0, 2.49, 0.04);
  headGrp.rotation.set(-0.10, 0.12, 0);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.198, 24, 20), marbleMat);
  cranium.scale.set(0.86, 1.10, 0.96);
  cranium.castShadow = true;
  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.136, 0.094, 0.145, 16), marbleMat);
  jaw.position.set(0, -0.10, 0.04);
  jaw.scale.set(0.95, 1.0, 0.92);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.112, 8), marbleMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, -0.01, 0.192);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.042, 0.072), marbleMat);
  brow.position.set(0, 0.048, 0.155);
  const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.208, 20, 16), marbleMat);
  hairCrown.scale.set(0.93, 0.83, 1.04);
  hairCrown.position.set(0, 0.076, -0.03);
  const hairCrest = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 12), marbleMat);
  hairCrest.scale.set(1.22, 0.66, 1.12);
  hairCrest.position.set(0.02, 0.172, 0.04);
  // Delicate gilded laurel/diadem accent around crown
  const diadem = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.012, 8, 28), goldMat);
  diadem.rotation.x = Math.PI / 2 - 0.18;
  diadem.position.set(0, 0.095, 0.01);
  headGrp.add(cranium, jaw, nose, brow, hairCrown, hairCrest, diadem);
  root.add(headGrp);

  // 7. Left Arm (Poised Heroically on Hip/Belt with Brushed-Titanium Gauntlet)
  const lShoulder = new THREE.Vector3(-0.44, 2.02, 0.0);
  const lElbow    = new THREE.Vector3(-0.58, 1.66, 0.04);
  const lWrist    = new THREE.Vector3(-0.34, 1.40, 0.21);
  root.add(
    createLimb(lShoulder, lElbow, 0.106, 0.088, marbleMat),
    createLimb(lElbow, lWrist, 0.086, 0.070, titaniumMat)
  );
  [lShoulder, lElbow].forEach((j, idx) => {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(idx === 0 ? 0.115 : 0.088, 14, 12), idx === 0 ? marbleMat : titaniumMat);
    sp.position.copy(j);
    root.add(sp);
  });
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.074, 14, 12), marbleMat);
  lHand.position.copy(lWrist);
  root.add(lHand);

  // 8. Right Arm (Raised Heroically Gripping the Tall Titanium-Gold Spear Flagpole!)
  const rShoulder = new THREE.Vector3(0.44, 2.02, 0.02);
  const rElbow    = new THREE.Vector3(0.64, 1.96, 0.26);
  const rHandPos  = new THREE.Vector3(0.70, 2.46, 0.36);
  root.add(
    createLimb(rShoulder, rElbow, 0.108, 0.090, marbleMat),
    createLimb(rElbow, rHandPos, 0.088, 0.072, titaniumMat)
  );
  [rShoulder, rElbow].forEach((j, idx) => {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(idx === 0 ? 0.118 : 0.090, 14, 12), idx === 0 ? marbleMat : titaniumMat);
    sp.position.copy(j);
    root.add(sp);
  });
  // Clenched sculpted fist gripping flagpole
  const rFist = new THREE.Mesh(new THREE.SphereGeometry(0.090, 14, 12), titaniumMat);
  rFist.scale.set(1.06, 1.16, 1.06);
  rFist.position.copy(rHandPos);
  root.add(rFist);

  // 9. Tall Brushed-Titanium & Gold Spear Flagpole + Animated Holographic-Silk Banner
  const poleX = rHandPos.x;
  const poleZ = rHandPos.z;
  const poleHeight = 4.38;
  const poleMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, poleHeight, 16), titaniumMat);
  poleMesh.position.set(poleX, 0.24 + poleHeight / 2, poleZ);
  poleMesh.castShadow = true;
  root.add(poleMesh);

  // Decorative gold grip collars & bottom counter-weight pommel
  [0.32, 2.25, 2.66, 3.82].forEach((gy) => {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.07, 14), goldMat);
    collar.position.set(poleX, gy, poleZ);
    root.add(collar);
  });
  const pommel = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.18, 8), goldMat);
  pommel.rotation.x = Math.PI;
  pommel.position.set(poleX, 0.18, poleZ);
  root.add(pommel);

  // Ornate Persian Spearhead Finial with glowing cyan diamond crystal core
  const poleTopY = 0.24 + poleHeight;
  const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), goldMat);
  finialOrb.position.set(poleX, poleTopY + 0.07, poleZ);
  const spearBlade = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.50, 8), goldMat);
  spearBlade.position.set(poleX, poleTopY + 0.39, poleZ);
  const spearCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), emissiveCyanMat);
  spearCore.scale.set(0.75, 1.85, 0.75);
  spearCore.position.set(poleX, poleTopY + 0.29, poleZ);
  const crossRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.022, 10, 24), goldMat);
  crossRing.rotation.x = Math.PI / 2;
  crossRing.position.set(poleX, poleTopY - 0.04, poleZ);
  const glassCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.14, 12), frostedGlassMat);
  glassCollar.position.set(poleX, poleTopY - 0.12, poleZ);
  root.add(finialOrb, spearBlade, spearCore, crossRing, glassCollar);

  // Hanging golden braided tassels (merged into 1 dynamic draw call)
  const tasselGrp = new THREE.Group();
  tasselGrp.position.set(poleX, poleTopY - 0.06, poleZ);
  const tasselL = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.036, 0.38, 8), goldMat);
  tasselL.position.set(-0.08, -0.20, 0.04);
  tasselL.rotation.z = -0.18;
  const tasselR = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.036, 0.42, 8), goldMat);
  tasselR.position.set(0.07, -0.22, -0.04);
  tasselR.rotation.z = 0.15;
  tasselGrp.add(tasselL, tasselR);
  mergeStaticGroupByMaterial(tasselGrp);
  tasselGrp.userData.dynamic = true;
  root.add(tasselGrp);

  // GPU-Animated 3D Holographic-Silk Banner Cloth anchored flush at flagpole (u = 0, ZERO CPU vertex loop!)
  const flagW = 2.42;
  const flagH = 1.38;
  const flagSegX = 36;
  const flagSegY = 16;
  const flagGeo = new THREE.PlaneGeometry(flagW, flagH, flagSegX, flagSegY);
  flagGeo.translate(flagW / 2, 0, 0);
  flagGeo.computeBoundingSphere();
  if (flagGeo.boundingSphere) flagGeo.boundingSphere.radius += 0.55;

  const bannerTex = createBannerClothTexture();
  const flagMat = new THREE.MeshPhysicalMaterial({
    map: bannerTex,
    emissive: 0x165c8a,
    emissiveMap: bannerTex,
    emissiveIntensity: 0.46, // strictly below 0.86 bloom threshold so AYANDEH.AI reads razor-sharp!
    roughness: 0.34,
    metalness: 0.22,
    clearcoat: 0.55,
    clearcoatRoughness: 0.28,
    side: THREE.DoubleSide
  });
  const sharedTimeUniform = shared && shared.neuralPulseUniforms ? shared.neuralPulseUniforms.uTime : null;
  if (shared && typeof shared.patchFlagWindShader === 'function') {
    shared.patchFlagWindShader(flagMat, { flagW, flagH, windAmp: 1.0 });
  } else {
    patchFlagWindShader(flagMat, { flagW, flagH, uTime: sharedTimeUniform, windAmp: 1.0 });
  }
  if (tracker) {
    tracker.textures.push(bannerTex);
    tracker.materials.push(flagMat);
  }

  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(poleX + 0.025, poleTopY - flagH / 2 - 0.16, poleZ);
  flagMesh.rotation.y = -0.22; // angled heroically toward the 3/4 SE camera
  flagMesh.castShadow = true;
  flagMesh.userData.dynamic = true;
  root.add(flagMesh);

  function updateFlag(time) {
    if (!sharedTimeUniform && flagMat.userData.uFlagTime) {
      flagMat.userData.uFlagTime.value = time;
    }
    tasselGrp.rotation.z = Math.sin(time * 2.6) * 0.08;
  }

  return { group: root, updateFlag };
}

/**
 * Build a Towering Multi-Tier Obsidian & Frosted-Glass Skill Tower (4.6–5.4m tall!)
 * Crowned with an unmistakable bespoke multi-part animated 3D symbol per domain.
 */
function buildSkillTower({
  x, z, rotY,
  eyebrow, title, line1, line2,
  tallies, shrineType, accentHex, accentColor,
  shared, mats, tracker
}) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rotY;

  const {
    obsidianMarbleMat, brushedTitaniumMat, anodizedDarkMat,
    frostedGlassMat, frostedGlassCyanMat, amberGoldMat,
    emissiveCyanMat, emissiveVioletMat, emissiveAmberMat, emissiveTealMat,
    holoCyanMat, holoVioletMat, holoAmberMat
  } = mats;

  const domainGlowMat =
    accentColor === 0x00f0ff ? emissiveCyanMat :
    accentColor === 0x7b61ff ? emissiveVioletMat :
    accentColor === 0xffb84d ? emissiveAmberMat :
    (emissiveTealMat || emissiveCyanMat);

  // 1. Multi-Tier Chamfered Obsidian & Brushed-Titanium Dais (0 -> 0.56m)
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(2.26, 2.52, 0.28, 8), obsidianMarbleMat);
  base1.position.y = 0.14;
  base1.receiveShadow = true;
  base1.castShadow = true;

  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 2.02, 0.28, 8), anodizedDarkMat);
  base2.position.y = 0.42;
  base2.receiveShadow = true;
  base2.castShadow = true;

  const daisRing = new THREE.Mesh(new THREE.TorusGeometry(2.06, 0.032, 8, 32), domainGlowMat);
  daisRing.rotation.x = Math.PI / 2;
  daisRing.position.y = 0.29;

  const goldBezelRing = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.025, 8, 32), amberGoldMat);
  goldBezelRing.rotation.x = Math.PI / 2;
  goldBezelRing.position.y = 0.56;
  grp.add(base1, base2, daisRing, goldBezelRing);

  // 2. Towering Twin Brushed-Titanium Architectural Buttress Pylons + Frosted-Glass Spine (up to 4.8m!)
  const spineHeight = 4.45;
  const glassSpine = new THREE.Mesh(new THREE.BoxGeometry(2.15, spineHeight, 0.22), frostedGlassMat);
  glassSpine.position.set(0, 0.54 + spineHeight / 2, -1.08);
  glassSpine.castShadow = true;
  grp.add(glassSpine);

  // Recessed central luminous vertical neural data conduit inside spine
  const spineStrip = new THREE.Mesh(new THREE.BoxGeometry(0.09, spineHeight - 0.35, 0.26), domainGlowMat);
  spineStrip.position.set(0, 0.54 + spineHeight / 2, -1.08);
  grp.add(spineStrip);

  [-1.24, 1.24].forEach((bx) => {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.32, spineHeight + 0.35, 0.44), anodizedDarkMat);
    pylon.position.set(bx, 0.54 + (spineHeight + 0.35) / 2, -1.06);
    pylon.castShadow = true;
    pylon.receiveShadow = true;

    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.10, spineHeight + 0.62, 0.54), brushedTitaniumMat);
    fin.position.set(bx + (bx < 0 ? -0.14 : 0.14), 0.54 + (spineHeight + 0.62) / 2, -1.02);
    fin.castShadow = true;

    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.045, spineHeight - 0.2, 0.05), domainGlowMat);
    strip.position.set(bx, 0.54 + spineHeight / 2, -0.83);
    grp.add(pylon, fin, strip);
  });

  // Cantilevered Crown Arch Bridge uniting the twin buttresses at Y = 5.05m
  const crownBeam = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.22, 0.56), brushedTitaniumMat);
  crownBeam.position.set(0, 5.18, -1.02);
  crownBeam.castShadow = true;
  const crownAccent = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.055, 0.60), amberGoldMat);
  crownAccent.position.set(0, 5.31, -1.02);
  const spireTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), domainGlowMat);
  spireTip.scale.set(0.6, 1.9, 0.6);
  spireTip.position.set(0, 5.75, -1.02);
  grp.add(crownBeam, crownAccent, spireTip);

  // 3. Crisp Obsidian-Glass Holographic Plaque (single-material backing + front plane -> 1 draw call!)
  const plaqueMat = createAtelierPlaqueMaterial(shared, {
    eyebrow,
    title,
    lines: [line1, line2],
    accentHex,
    baseHex: '#0a0f1c',
    textHex: '#eef8ff',
    initialEmissive: 0.30
  }, tracker);
  const steleFrame = new THREE.Group();
  steleFrame.position.set(0, 1.58, -0.78);
  steleFrame.rotation.x = -0.12;

  const steleBack = new THREE.Mesh(new THREE.BoxGeometry(3.48, 1.92, 0.18), anodizedDarkMat);
  steleBack.castShadow = true;

  const steleFace = new THREE.Mesh(new THREE.PlaneGeometry(3.48, 1.92), plaqueMat);
  steleFace.position.z = 0.094;
  steleFace.userData.dynamic = true;

  // Brushed-titanium + gold bevel rails framing plaque
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.08, 0.24), brushedTitaniumMat);
  topRail.position.y = 0.98;
  const botRail = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.08, 0.24), amberGoldMat);
  botRail.position.y = -0.98;
  steleFrame.add(steleBack, steleFace, topRail, botRail);
  grp.add(steleFrame);

  // 4. Physical 3D Rising Brushed-Titanium & Glowing Tally Pylons (InstancedMesh: 2 draw calls per tower!)
  const tallyMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.45
  });
  if (tracker) tracker.materials.push(tallyMat);

  const tallySheathInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 0.56, 0.15), brushedTitaniumMat, tallies);
  const tallyTipInst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.085, 0), tallyMat, tallies);
  tallySheathInst.userData.dynamic = true;
  tallyTipInst.userData.dynamic = true;
  const tallyCoords = [];
  for (let i = 0; i < tallies; i++) {
    const a = THREE.MathUtils.lerp(-0.92, 0.92, i / Math.max(1, tallies - 1));
    const tx = Math.sin(a) * 1.96;
    const tz = Math.cos(a) * 1.66;
    tallyCoords.push({ x: tx, z: tz });
    _tallyMat4.makeTranslation(tx, 0.30, tz);
    tallySheathInst.setMatrixAt(i, _tallyMat4);
    _tallyMat4.makeScale(0.85, 1.55, 0.85);
    _tallyMat4.setPosition(tx, 0.66, tz);
    tallyTipInst.setMatrixAt(i, _tallyMat4);
  }
  tallySheathInst.instanceMatrix.needsUpdate = true;
  tallyTipInst.instanceMatrix.needsUpdate = true;
  tallySheathInst.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 1.4), 3.0);
  tallyTipInst.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 1.4), 3.0);
  grp.add(tallySheathInst, tallyTipInst);

  // 5. Elevated Pedestal Emitter Ring supporting the Bespoke 3D Crown Symbol (Y = 3.68m!)
  const emitterBase = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.76, 0.16, 12), brushedTitaniumMat);
  emitterBase.position.set(0, 2.74, 0.22);
  const emitterGlow = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.028, 8, 28), domainGlowMat);
  emitterGlow.rotation.x = Math.PI / 2;
  emitterGlow.position.set(0, 2.83, 0.22);
  // Twin slim diagonal struts linking emitter pedestal back to the spine
  grp.add(
    emitterBase,
    emitterGlow,
    createEnergyLink(new THREE.Vector3(-0.48, 2.72, 0.12), new THREE.Vector3(-1.12, 2.48, -0.92), 0.045, brushedTitaniumMat),
    createEnergyLink(new THREE.Vector3(0.48, 2.72, 0.12), new THREE.Vector3(1.12, 2.48, -0.92), 0.045, brushedTitaniumMat)
  );

  // 6. BESPOKE HIGH-FIDELITY ANIMATED 3D SYMBOL (hovering prominently at Y = 3.75m!)
  const kinetic = new THREE.Group();
  kinetic.position.set(0, 3.78, 0.22);
  const subAnim = {};

  if (shrineType === 'python') {
    // PYTHON & PYTORCH: Dual Intertwined Glowing Cyan/Amber Tensor DNA-Helix Tower + Stacked Matrix Plates
    const helixGrp = new THREE.Group();
    const coreGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.62, 16), frostedGlassCyanMat);
    helixGrp.add(coreGlass);

    const steps = 10;
    const sphereGeo = new THREE.SphereGeometry(0.088, 12, 10);
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const y = (t - 0.5) * 1.48;
      const ang = t * Math.PI * 2.5;
      const rad = 0.44;
      const p1 = new THREE.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
      const p2 = new THREE.Vector3(-Math.cos(ang) * rad, y, -Math.sin(ang) * rad);

      const n1 = new THREE.Mesh(sphereGeo, emissiveCyanMat);
      n1.position.copy(p1);
      const n2 = new THREE.Mesh(sphereGeo, emissiveAmberMat);
      n2.position.copy(p2);
      const rung = createEnergyLink(p1, p2, 0.022, brushedTitaniumMat);
      helixGrp.add(n1, n2, rung);
    }

    // 3 Stacked Floating Luminous Neural Matrix Plates
    const matrixPlates = [];
    [-0.56, 0.0, 0.56].forEach((py, idx) => {
      const pGrp = new THREE.Group();
      pGrp.position.y = py;
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.18 - idx * 0.12, 0.036, 1.18 - idx * 0.12), frostedGlassCyanMat);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.82 - idx * 0.08, 0.020, 8, 4), idx % 2 === 0 ? amberGoldMat : emissiveCyanMat);
      rim.rotation.x = Math.PI / 2;
      rim.rotation.z = Math.PI / 4;
      pGrp.add(plate, rim);
      kinetic.add(pGrp);
      matrixPlates.push(pGrp);
    });

    mergeStaticGroupByMaterial(helixGrp);
    helixGrp.userData.dynamic = true;
    kinetic.add(helixGrp);
    subAnim.helixGrp = helixGrp;
    subAnim.matrixPlates = matrixPlates;

  } else if (shrineType === 'mldl') {
    // MACHINE & DEEP LEARNING: Multi-Layer Suspended Frosted-Glass Neural Network Pyramid + Synapse Beams + Orbiting Data Prism
    const layers = [
      { y: -0.58, size: 1.32, coords: [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]] },
      { y: 0.02,  size: 0.96, coords: [[-0.32, 0], [0.32, 0], [0, -0.32], [0, 0.32]] },
      { y: 0.56,  size: 0.56, coords: [[0, 0]] }
    ];
    const nodeGeo = new THREE.SphereGeometry(0.085, 12, 10);
    const layerPts = [];

    layers.forEach((L, lIdx) => {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(L.size, 0.045, L.size), frostedGlassMat);
      slab.position.y = L.y;
      const border = new THREE.Mesh(new THREE.TorusGeometry(L.size * 0.72, 0.018, 8, 4), lIdx === 1 ? emissiveVioletMat : emissiveCyanMat);
      border.rotation.x = Math.PI / 2;
      border.rotation.z = Math.PI / 4;
      border.position.y = L.y;
      kinetic.add(slab, border);

      const pts = [];
      L.coords.forEach(([nx, nz]) => {
        const pt = new THREE.Vector3(nx, L.y + 0.05, nz);
        pts.push(pt);
        const node = new THREE.Mesh(nodeGeo, lIdx === 2 ? emissiveAmberMat : (lIdx === 1 ? emissiveVioletMat : emissiveCyanMat));
        node.position.copy(pt);
        kinetic.add(node);
      });
      layerPts.push(pts);
    });

    // Glowing Synapse Beams interconnecting layers
    for (let li = 0; li < layerPts.length - 1; li++) {
      for (const pA of layerPts[li]) {
        for (const pB of layerPts[li + 1]) {
          kinetic.add(createEnergyLink(pA, pB, 0.015, li === 0 ? holoCyanMat : holoVioletMat));
        }
      }
    }

    // Orbiting Fresnel Data Prism & Golden Ring at Apex
    const apexRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.028, 8, 32), amberGoldMat);
    apexRing.position.y = 0.58;
    apexRing.rotation.x = 0.45;
    apexRing.userData.dynamic = true;
    const dataPrism = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), holoVioletMat);
    dataPrism.position.set(0, 0.95, 0);
    dataPrism.userData.dynamic = true;
    kinetic.add(apexRing, dataPrism);
    // Merge all 35 static neural pyramid slabs, nodes & 20 synapse links rotating with kinetic!
    mergeStaticGroupByMaterial(kinetic);
    subAnim.apexRing = apexRing;
    subAnim.dataPrism = dataPrism;

  } else if (shrineType === 'cv') {
    // COMPUTER VISION & ROBOTICS: Precision Gimbaled Optical Iris Tower + Multi-Ring Cyan Scanner Beams
    const outerGimbal = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.055, 10, 32), brushedTitaniumMat);
    const innerGimbal = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.042, 10, 28), amberGoldMat);

    const irisAssembly = new THREE.Group();
    // 8 Mechanical Aperture Shutter Blades arranged radially
    const bladeGeo = new THREE.BoxGeometry(0.26, 0.09, 0.045);
    for (let b = 0; b < 8; b++) {
      const ang = (b / 8) * Math.PI * 2;
      const blade = new THREE.Mesh(bladeGeo, anodizedDarkMat);
      blade.position.set(Math.cos(ang) * 0.42, Math.sin(ang) * 0.42, 0);
      blade.rotation.z = ang + 0.58;
      irisAssembly.add(blade);
    }

    // Multi-Element Optical Sapphire Lens & Frosted Collar
    const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 8, 24), emissiveCyanMat);
    const lensCore = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 16), holoCyanMat);
    lensCore.scale.set(1.0, 1.0, 0.48);
    const pupil = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 1), emissiveCyanMat);
    irisAssembly.add(lensRing, lensCore, pupil);

    // Projecting Holographic Cyan Scanner Cone & Concentric Target Rings
    const scanCone = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.15, 20, 1, true), holoCyanMat);
    scanCone.rotation.x = -Math.PI / 2;
    scanCone.position.z = 0.72;
    const targetRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.016, 8, 28), emissiveCyanMat);
    targetRing1.position.z = 0.88;
    const targetRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.012, 8, 28), amberGoldMat);
    targetRing2.position.z = 1.16;
    irisAssembly.add(scanCone, targetRing1, targetRing2);
    mergeStaticGroupByMaterial(irisAssembly);
    irisAssembly.userData.dynamic = true;
    outerGimbal.userData.dynamic = true;
    innerGimbal.userData.dynamic = true;

    kinetic.add(outerGimbal, innerGimbal, irisAssembly);
    subAnim.outerGimbal = outerGimbal;
    subAnim.innerGimbal = innerGimbal;
    subAnim.irisAssembly = irisAssembly;

  } else {
    // GENERATIVE & AGENTIC AI: Iridescent Fresnel Neural Constellation Core + 5 Polyhedral Agent Satellites + Golden Gyroscope
    const coreShell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), holoVioletMat);
    const coreHeart = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), emissiveAmberMat);

    const gyro1 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.026, 8, 32), amberGoldMat);
    const gyro2 = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.022, 8, 32), brushedTitaniumMat);
    gyro2.rotation.x = Math.PI / 3;
    const gyro3 = new THREE.Mesh(new THREE.TorusGeometry(0.90, 0.018, 8, 32), emissiveCyanMat);
    gyro3.rotation.y = Math.PI / 3;

    const satGrp = new THREE.Group();
    const satMats = [emissiveCyanMat, emissiveVioletMat, emissiveAmberMat, holoCyanMat, holoAmberMat];
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * Math.PI * 2;
      const elev = Math.sin(k * 1.9) * 0.34;
      const rad = 0.96;
      const pos = new THREE.Vector3(Math.cos(ang) * rad, elev, Math.sin(ang) * rad);
      const sat = new THREE.Mesh(new THREE.OctahedronGeometry(0.135, 0), satMats[k]);
      sat.position.copy(pos);
      const tether = createEnergyLink(new THREE.Vector3(0, 0, 0), pos, 0.012, holoVioletMat);
      satGrp.add(sat, tether);
    }

    mergeStaticGroupByMaterial(satGrp);
    satGrp.userData.dynamic = true;
    kinetic.add(coreShell, coreHeart, gyro1, gyro2, gyro3, satGrp);
    subAnim.gyro1 = gyro1;
    subAnim.gyro2 = gyro2;
    subAnim.gyro3 = gyro3;
    subAnim.satGrp = satGrp;
    subAnim.coreHeart = coreHeart;
  }
  kinetic.userData.dynamic = true;
  grp.add(kinetic);

  // 7. Subtle Sky Tower Beacon anchored at Crown
  let beacon = null;
  if (shared && typeof shared.createTowerBeacon === 'function') {
    beacon = shared.createTowerBeacon(accentColor, 9.5, 0.34);
    beacon.group.position.set(0, 5.4, -1.02);
    beacon.group.userData.dynamic = true;
    grp.add(beacon.group);
    if (tracker) tracker.disposables.push(beacon);
  }

  return {
    grp, plaqueMat, tallyMat, tallySheathInst, tallyTipInst, tallyCoords,
    kinetic, subAnim, shrineType, beacon, x, z, wake: 0, prevWake: -1
  };
}

export function buildSpace1Cave(scene, navigator, shared) {
  const { fireMat } = shared;
  const group = new THREE.Group();
  scene.add(group);

  const tracker = { materials: [], textures: [], disposables: [] };
  const trackMat = (m) => { tracker.materials.push(m); return m; };

  // Pull AAA Obsidian Neural Atelier materials from @architect's shared contract (with graceful fallbacks)
  const obsidianFloorMat = shared.obsidianFloorMat || shared.stoneFloorMat;
  const obsidianWallMat = shared.obsidianWallMat || shared.rockMat;
  const obsidianMarbleMat = shared.obsidianMarbleMat || shared.obsidianWallMat || shared.rockMat;
  const platinumMarbleMat = shared.platinumMarbleMat || trackMat(new THREE.MeshStandardMaterial({
    color: 0xe8ecf4,
    normalMap: shared.rockNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    emissive: 0xdce8ff,
    emissiveIntensity: 0.14,
    roughness: 0.36,
    metalness: 0.12
  }));
  const brushedTitaniumMat = shared.brushedTitaniumMat || trackMat(new THREE.MeshStandardMaterial({
    color: 0x8b98ad, roughness: 0.28, metalness: 0.86
  }));
  const anodizedDarkMat = shared.anodizedDarkMat || trackMat(new THREE.MeshStandardMaterial({
    color: 0x141925, roughness: 0.32, metalness: 0.78
  }));
  const frostedGlassMat = shared.frostedGlassMat || trackMat(new THREE.MeshPhysicalMaterial({
    color: 0x1b263b, roughness: 0.16, metalness: 0.12, transparent: true, opacity: 0.72, clearcoat: 1.0
  }));
  const frostedGlassCyanMat = shared.frostedGlassCyanMat || frostedGlassMat;
  const amberGoldMat = shared.amberGoldMat || trackMat(new THREE.MeshStandardMaterial({
    color: 0xffb84d, roughness: 0.22, metalness: 0.90
  }));
  const emissiveCyanMat = shared.emissiveCyanMat || trackMat(new THREE.MeshStandardMaterial({
    color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.65, roughness: 0.2
  }));
  const emissiveVioletMat = shared.emissiveVioletMat || trackMat(new THREE.MeshStandardMaterial({
    color: 0x7b61ff, emissive: 0x7b61ff, emissiveIntensity: 1.55, roughness: 0.2
  }));
  const emissiveAmberMat = shared.emissiveAmberMat || trackMat(new THREE.MeshStandardMaterial({
    color: 0xffb84d, emissive: 0xffb84d, emissiveIntensity: 1.55, roughness: 0.2
  }));
  const emissiveTealMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x00e5c3, emissive: 0x00e5c3, emissiveIntensity: 1.55, roughness: 0.22, metalness: 0.35
  }));
  const holoCyanMat = shared.holoCyanMat || trackMat(new THREE.MeshBasicMaterial({
    color: 0x00f0ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  }));
  const holoVioletMat = shared.holoVioletMat || trackMat(new THREE.MeshBasicMaterial({
    color: 0x7b61ff, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  }));
  const holoAmberMat = shared.holoAmberMat || trackMat(new THREE.MeshBasicMaterial({
    color: 0xffb84d, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  }));

  const mats = {
    obsidianFloorMat, obsidianWallMat, obsidianMarbleMat, platinumMarbleMat,
    brushedTitaniumMat, anodizedDarkMat, frostedGlassMat, frostedGlassCyanMat,
    amberGoldMat, emissiveCyanMat, emissiveVioletMat, emissiveAmberMat, emissiveTealMat,
    holoCyanMat, holoVioletMat, holoAmberMat
  };

  // Helper to create volumetric shafts using @architect's upgraded shader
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
  // 1. OBSIDIAN CARBON-SLATE NEURAL PULSE FLOOR & ARCHITECTURAL CIRCUIT INLAY
  // =========================================================================
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 32), obsidianFloorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 21.5);
  floor.receiveShadow = true;
  group.add(floor);

  // Subtle recessed architectural titanium walkway rails & bioluminescent circuit conduits
  const cyanConduitTransforms = [
    { x: -5.9, y: 0.018, z: 20.85, sx: 11.2, sy: 0.03, sz: 0.14, ry: -0.27 },
    { x: -5.9, y: 0.018, z: 17.10, sx: 11.2, sy: 0.03, sz: 0.14, ry: 0.34 },
    { x: 5.9,  y: 0.018, z: 20.85, sx: 11.2, sy: 0.03, sz: 0.14, ry: 0.27 },
    { x: 5.9,  y: 0.018, z: 17.10, sx: 11.2, sy: 0.03, sz: 0.14, ry: -0.34 },
    { x: -0.45, y: 0.018, z: 23.4, sx: 0.09, sy: 0.03, sz: 6.8,  ry: 0 },
    { x: 0.45,  y: 0.018, z: 23.4, sx: 0.09, sy: 0.03, sz: 6.8,  ry: 0 },
    { x: -0.55, y: 0.018, z: 13.8, sx: 0.10, sy: 0.03, sz: 8.6,  ry: 0 },
    { x: 0.55,  y: 0.018, z: 13.8, sx: 0.10, sy: 0.03, sz: 8.6,  ry: 0 }
  ];
  group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), emissiveCyanMat, cyanConduitTransforms, false, false));

  const goldConduitTransforms = [
    { x: 0, y: 0.020, z: 23.4, sx: 0.18, sy: 0.032, sz: 6.4, ry: 0 },
    { x: 0, y: 0.020, z: 13.8, sx: 0.20, sy: 0.032, sz: 8.4, ry: 0 },
    { x: -3.2, y: 0.016, z: 27.5, sx: 2.2, sy: 0.028, sz: 0.10, ry: 0 },
    { x: 3.2,  y: 0.016, z: 27.5, sx: 2.2, sy: 0.028, sz: 0.10, ry: 0 }
  ];
  group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), amberGoldMat, goldConduitTransforms, false, true));

  // Volumetric Cyan & Neural-Violet Sky Shafts descending into the Atelier
  const cyanShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 3.8, 14.0, 24, 1, true),
    makeShaftMat(0x00e5ff, 0.16)
  );
  cyanShaft.position.set(0.3, 6.4, 27.5);
  cyanShaft.rotation.z = -0.10;
  cyanShaft.userData.dynamic = true;
  group.add(cyanShaft);

  const violetShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 3.1, 13.5, 20, 1, true),
    makeShaftMat(0x7b61ff, 0.11)
  );
  violetShaft.position.set(-0.6, 6.2, 26.1);
  violetShaft.rotation.z = 0.09;
  violetShaft.userData.dynamic = true;
  group.add(violetShaft);

  const reactorShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 2.5, 11.5, 20, 1, true),
    makeShaftMat(0x00d8ff, 0.10)
  );
  reactorShaft.position.set(0, 5.5, 19.2);
  reactorShaft.userData.dynamic = true;
  group.add(reactorShaft);

  // =========================================================================
  // 2. CENTERPIECE HEROIC STANDING FLAG-BEARER MONUMENT AT (0, 27.5)
  // =========================================================================
  const statueMon = new THREE.Group();
  statueMon.position.set(0, 0, 27.5);

  // Multi-tier chamfered Obsidian & Frosted-Glass Pedestal with Gold-Inlaid Trim
  const pedStep1 = new THREE.Mesh(new THREE.CylinderGeometry(2.02, 2.28, 0.26, 8), obsidianMarbleMat);
  pedStep1.position.y = 0.13;
  pedStep1.receiveShadow = true;
  pedStep1.castShadow = true;

  const pedStepRing = new THREE.Mesh(new THREE.TorusGeometry(2.06, 0.028, 8, 32), emissiveCyanMat);
  pedStepRing.rotation.x = Math.PI / 2;
  pedStepRing.position.y = 0.27;

  const pedStep2 = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.74, 0.22, 8), anodizedDarkMat);
  pedStep2.position.y = 0.37;
  pedStep2.receiveShadow = true;

  const pedPillar = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.38, 1.06, 8), obsidianWallMat);
  pedPillar.position.y = 1.00;
  pedPillar.castShadow = true;
  pedPillar.receiveShadow = true;

  // Frosted-glass architectural sleeve + 8 brushed-titanium vertical chamfer ribs around pedestal
  const pedGlassSleeve = new THREE.Mesh(new THREE.CylinderGeometry(1.26, 1.40, 0.94, 8), frostedGlassMat);
  pedGlassSleeve.position.y = 1.00;

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.08, 0.14), brushedTitaniumMat);
    rib.position.set(Math.cos(a) * 1.32, 1.00, Math.sin(a) * 1.32);
    rib.rotation.y = -a;
    statueMon.add(rib);
  }

  const pedCapGold = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.24, 0.16, 8), amberGoldMat);
  pedCapGold.position.y = 1.60;
  const pedCapGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.20, 1.30, 0.10, 8), frostedGlassCyanMat);
  pedCapGlass.position.y = 1.71;
  statueMon.add(pedStep1, pedStepRing, pedStep2, pedPillar, pedGlassSleeve, pedCapGold, pedCapGlass);

  // Standing Heroic Flag-Bearer Sculpture
  const flagBearer = buildFlagBearerStatue({
    marbleMat: platinumMarbleMat,
    titaniumMat: brushedTitaniumMat,
    anodizedMat: anodizedDarkMat,
    goldMat: amberGoldMat,
    emissiveCyanMat,
    frostedGlassMat: frostedGlassCyanMat,
    shared,
    tracker
  });
  flagBearer.group.position.y = 1.74;
  flagBearer.group.scale.setScalar(1.07);
  statueMon.add(flagBearer.group);

  // Crisp Luminous ARSHIA SEYEDJALILI Obsidian-Glass Plaque framed in Titanium & Gold
  const statuePlaqueMat = createAtelierPlaqueMaterial(shared, {
    eyebrow: 'AI SPECIALIST  ·  TEHRAN, IRAN',
    title: 'ARSHIA SEYEDJALILI',
    lines: ['IRAN’S AI BOY  ·  AI RESEARCHER & ENGINEER'],
    accentHex: '#ffb84d',
    baseHex: '#0a0e1a',
    textHex: '#fff5d6',
    initialEmissive: 0.56
  }, tracker);
  const statuePlaqueGrp = new THREE.Group();
  statuePlaqueGrp.position.set(0, 1.00, 1.42);
  statuePlaqueGrp.rotation.x = -0.17;
  const statuePlaqueMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.54, 1.36), statuePlaqueMat);
  statuePlaqueMesh.userData.dynamic = true;
  const plaqueBack = new THREE.Mesh(new THREE.BoxGeometry(2.68, 1.48, 0.10), anodizedDarkMat);
  plaqueBack.position.z = -0.06;
  const plaqueTopTrim = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.06, 0.14), amberGoldMat);
  plaqueTopTrim.position.set(0, 0.74, -0.02);
  const plaqueBotTrim = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.06, 0.14), brushedTitaniumMat);
  plaqueBotTrim.position.set(0, -0.74, -0.02);
  statuePlaqueGrp.add(statuePlaqueMesh, plaqueBack, plaqueTopTrim, plaqueBotTrim);
  statueMon.add(statuePlaqueGrp);

  // Double Counter-Rotating Holographic Fresnel Astrolabe Halo Rings behind Statue
  const outerHaloGrp = new THREE.Group();
  outerHaloGrp.position.set(0, 4.46, -0.66);
  const outerHaloRing = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.052, 10, 48), brushedTitaniumMat);
  const outerHaloGold = new THREE.Mesh(new THREE.TorusGeometry(2.48, 0.024, 8, 48), amberGoldMat);
  outerHaloGrp.add(outerHaloRing, outerHaloGold);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const isCardinal = i % 3 === 0;
    const tick = new THREE.Mesh(
      isCardinal ? new THREE.OctahedronGeometry(0.12, 0) : new THREE.BoxGeometry(0.05, 0.18, 0.05),
      isCardinal ? amberGoldMat : emissiveCyanMat
    );
    tick.position.set(Math.cos(a) * 2.38, Math.sin(a) * 2.38, 0);
    tick.rotation.z = a - Math.PI / 2;
    outerHaloGrp.add(tick);
  }
  mergeStaticGroupByMaterial(outerHaloGrp);
  outerHaloGrp.userData.dynamic = true;
  statueMon.add(outerHaloGrp);

  const innerHaloGrp = new THREE.Group();
  innerHaloGrp.position.set(0, 4.46, -0.62);
  const innerHoloRing = new THREE.Mesh(new THREE.TorusGeometry(1.94, 0.075, 10, 48), holoCyanMat);
  const innerFineRing = new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.018, 8, 40), emissiveCyanMat);
  innerHaloGrp.add(innerHoloRing, innerFineRing);
  innerHaloGrp.userData.dynamic = true;
  statueMon.add(innerHaloGrp);

  const orbitHalo = new THREE.Mesh(new THREE.TorusGeometry(2.74, 0.032, 8, 48), holoVioletMat);
  orbitHalo.position.set(0, 4.46, -0.64);
  orbitHalo.rotation.x = 0.42;
  orbitHalo.userData.dynamic = true;
  statueMon.add(orbitHalo);

  group.add(statueMon);
  navigator.addCircleCollider(0, 27.5, 2.0, -1, 6);
  // Folded statueKeyLight cleanly into pooled LightAnchor (eliminates 1 permanent world-wide PointLight!)
  navigator.addLightAnchor(0.75, 5.2, 30.35, 0xfff1d8, 15.5, 17, false);
  navigator.addLightAnchor(0, 4.4, 25.8, 0x00e5ff, 6.0, 14, false);

  // =========================================================================
  // 3. CENTRAL NEURAL PLASMA CORE REACTOR AT (0, 19.2)
  // =========================================================================
  const reactorGrp = new THREE.Group();
  reactorGrp.position.set(0, 0, 19.2);

  const reactorDais = new THREE.Mesh(new THREE.CylinderGeometry(2.42, 2.74, 0.24, 8), obsidianMarbleMat);
  reactorDais.position.y = 0.12;
  reactorDais.receiveShadow = true;

  const reactorRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.12, 10, 24), anodizedDarkMat);
  reactorRing.rotation.x = Math.PI / 2;
  reactorRing.position.y = 0.30;

  const reactorCyanStrip = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.028, 8, 32), emissiveCyanMat);
  reactorCyanStrip.rotation.x = Math.PI / 2;
  reactorCyanStrip.position.y = 0.25;

  const reactorBedMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x0a2538, emissive: 0x00e5ff, emissiveIntensity: 1.85, roughness: 0.2
  }));
  const reactorBed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.94, 0.12, 16),
    reactorBedMat
  );
  reactorBed.position.y = 0.27;
  reactorGrp.add(reactorDais, reactorRing, reactorCyanStrip, reactorBed);

  // 6 Canted Frosted-Glass Containment Petals + Brushed-Titanium Structural Cradles
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const petalGrp = new THREE.Group();
    petalGrp.rotation.y = a;

    const petalGlass = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.38, 0.08), frostedGlassCyanMat);
    petalGlass.position.set(0, 0.98, 1.18);
    petalGlass.rotation.x = -0.22;

    const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.48, 0.14), brushedTitaniumMat);
    cradle.position.set(0, 0.94, 1.24);
    cradle.rotation.x = -0.22;

    const tipNode = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), i % 2 === 0 ? emissiveCyanMat : emissiveAmberMat);
    tipNode.position.set(0, 1.66, 1.39);

    petalGrp.add(petalGlass, cradle, tipNode);
    reactorGrp.add(petalGrp);
  }

  // Animated Plasma Flame Sheets (merged centered around local y=0 -> 1 draw call!) + Levitating Holographic Plasma Core
  const flameGrp = new THREE.Group();
  flameGrp.position.set(0, 1.22, 0);
  for (let i = 0; i < 3; i++) {
    const flame = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.95, 6, 10), fireMat);
    flame.rotation.y = (i / 3) * Math.PI;
    flameGrp.add(flame);
  }
  mergeStaticGroupByMaterial(flameGrp);
  flameGrp.userData.dynamic = true;
  reactorGrp.add(flameGrp);

  const plasmaShell = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 1), holoCyanMat);
  plasmaShell.position.y = 1.28;
  plasmaShell.userData.dynamic = true;
  const plasmaHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), emissiveAmberMat);
  plasmaHeart.position.y = 1.28;
  plasmaHeart.userData.dynamic = true;
  reactorGrp.add(plasmaShell, plasmaHeart);

  // Counter-Rotating Telemetry Gyro Rings around Plasma Reactor
  const reactorGyro1 = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.032, 8, 36), brushedTitaniumMat);
  reactorGyro1.position.y = 1.32;
  reactorGyro1.userData.dynamic = true;
  const reactorGyro2 = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.026, 8, 36), holoCyanMat);
  reactorGyro2.position.y = 1.32;
  reactorGyro2.userData.dynamic = true;
  const reactorGyroGold = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.022, 8, 28), amberGoldMat);
  reactorGyroGold.position.y = 1.32;
  reactorGyroGold.userData.dynamic = true;
  reactorGrp.add(reactorGyro1, reactorGyro2, reactorGyroGold);

  group.add(reactorGrp);
  navigator.addCircleCollider(0, 19.2, 1.2, -1, 5);
  navigator.addLightAnchor(0, 2.2, 19.2, 0x00e5ff, 8.5, 20, true);
  navigator.addLightAnchor(0, 1.5, 19.2, 0xff9a2e, 6.5, 14, true);

  // GPU Swirling Data Embers around Plasma Core Reactor (48 particles, 0 CPU per-frame loop!)
  const sharedTimeUniform = shared && shared.neuralPulseUniforms ? shared.neuralPulseUniforms.uTime : null;
  const makeParticles = (opts) => (
    shared && typeof shared.createGpuParticles === 'function'
      ? shared.createGpuParticles(opts)
      : createGpuParticles({ uTime: sharedTimeUniform, ...opts })
  );

  const EMBER_COUNT = 48;
  const emberPositions = new Float32Array(EMBER_COUNT * 3);
  const emberSeeds = new Float32Array(EMBER_COUNT * 3);
  const emberSizes = new Float32Array(EMBER_COUNT);
  const emberColors = new Float32Array(EMBER_COUNT * 3);
  const cCyan = new THREE.Color(0x00f0ff);
  const cAmber = new THREE.Color(0xffb84d);
  for (let i = 0; i < EMBER_COUNT; i++) {
    emberPositions[i * 3] = 0;
    emberPositions[i * 3 + 1] = 0.45 + Math.random() * 4.4;
    emberPositions[i * 3 + 2] = 19.2;
    emberSeeds[i * 3] = Math.random() * Math.PI * 2;
    emberSeeds[i * 3 + 1] = 0.72 + Math.random() * 0.95;
    emberSeeds[i * 3 + 2] = 0.18 + Math.random() * 0.68;
    emberSizes[i] = 0.65 + Math.random() * 0.85;
    const col = i % 2 === 0 ? cCyan : cAmber;
    emberColors[i * 3] = col.r;
    emberColors[i * 3 + 1] = col.g;
    emberColors[i * 3 + 2] = col.b;
  }
  const emberGpu = makeParticles({
    positions: emberPositions,
    seeds: emberSeeds,
    sizes: emberSizes,
    colors: emberColors,
    mode: 'swirl',
    center: { x: 0, y: 0, z: 19.2 },
    yMin: 0.42,
    yMax: 4.9,
    swirlSpeed: 0.9,
    baseSize: 13.5,
    opacity: 0.92,
    softness: 4.5
  });
  group.add(emberGpu.points);
  tracker.disposables.push(emberGpu);

  // =========================================================================
  // 4. FOUR TOWERING CORE SKILL STAGE SHRINES (EXACT COORDINATES & COLLIDERS!)
  // =========================================================================
  const shrines = [
    buildSkillTower({
      x: -11.8, z: 22.5, rotY: 0.52,
      eyebrow: 'CORE SKILL I  ·  NEURAL FOUNDATION',
      title: 'PYTHON & PYTORCH',
      line1: 'Custom Training Loops & Layer Freezing',
      line2: 'Production AI & Scientific Computing',
      tallies: 6, shrineType: 'python',
      accentHex: '#00f0ff', accentColor: 0x00f0ff,
      shared, mats, tracker
    }),
    buildSkillTower({
      x: -11.8, z: 15.0, rotY: 0.42,
      eyebrow: 'CORE SKILL II  ·  LEARNING ARCHITECTURES',
      title: 'MACHINE & DEEP LEARNING',
      line1: 'Boundary-Aware Representation Learning',
      line2: 'Data Augmentation & Financial ML',
      tallies: 6, shrineType: 'mldl',
      accentHex: '#7b61ff', accentColor: 0x7b61ff,
      shared, mats, tracker
    }),
    buildSkillTower({
      x: 11.8, z: 22.5, rotY: -0.52,
      eyebrow: 'CORE SKILL III  ·  VISUAL PERCEPTION',
      title: 'VISION · OPENCV · GRAD-CAM',
      line1: 'Explainable Image Classification',
      line2: 'Saliency Attribution & OCR Pipelines',
      tallies: 5, shrineType: 'cv',
      accentHex: '#00e5c3', accentColor: 0x00e5c3,
      shared, mats, tracker
    }),
    buildSkillTower({
      x: 11.8, z: 15.0, rotY: -0.42,
      eyebrow: 'CORE SKILL IV  ·  REASONING & SYSTEMS',
      title: 'NLP · RAG · AGENTIC AI',
      line1: 'Semantic Retrieval & Multi-Perspective RAG',
      line2: 'Recommender Systems & Offline Speech AI',
      tallies: 6, shrineType: 'rag',
      accentHex: '#ffb84d', accentColor: 0xffb84d,
      shared, mats, tracker
    })
  ];
  shrines.forEach((s) => {
    group.add(s.grp);
    navigator.addCircleCollider(s.x, s.z, 2.25, -1, 5);
    navigator.addLightAnchor(s.x * 0.85, 3.2, s.z, s.shrineType === 'rag' ? 0xffb84d : (s.shrineType === 'mldl' ? 0x7b61ff : 0x00f0ff), 5.8, 14, false);
  });

  // =========================================================================
  // 5. TOWERING OBSIDIAN NEURAL ARCHITECTURAL PERIMETER & SKYLINE TOWERS (BATCHED!)
  // =========================================================================
  // Keep Southern boundary low sculptural balustrades (z > 34) so the 3/4 SE camera NEVER occludes!
  const southCurbTransforms = [
    { x: 0,    y: 0.55, z: 35.6, sx: 14.5, sy: 1.1, sz: 1.4 },
    { x: -9.8, y: 0.72, z: 34.4, sx: 6.4,  sy: 1.44, sz: 1.5, ry: 0.25 },
    { x: 9.8,  y: 0.72, z: 34.4, sx: 6.4,  sy: 1.44, sz: 1.5, ry: -0.25 }
  ];
  group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), obsidianMarbleMat, southCurbTransforms));

  const southTrimTransforms = southCurbTransforms.map((t) => ({
    x: t.x, y: t.y + t.sy * 0.5 + 0.06, z: t.z, sx: t.sx + 0.12, sy: 0.12, sz: t.sz + 0.12, ry: t.ry || 0
  }));
  group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), brushedTitaniumMat, southTrimTransforms));

  // 8 Towering Stepped Obsidian Neural Skyline Towers flanking West, East & North Courtyard
  const towerSites = [
    { x: -18.5, z: 27.6, h: 10.5, accent: 'cyan' },
    { x: -18.8, z: 19.6, h: 13.4, accent: 'violet' },
    { x: -18.4, z: 11.4, h: 11.6, accent: 'cyan' },
    { x: 18.5,  z: 27.6, h: 9.8,  accent: 'amber' },
    { x: 18.8,  z: 19.6, h: 12.8, accent: 'cyan' },
    { x: 18.4,  z: 11.4, h: 11.6, accent: 'violet' },
    { x: -10.8, z: 9.2,  h: 12.4, accent: 'cyan' },
    { x: 10.8,  z: 9.2,  h: 12.4, accent: 'amber' }
  ];

  const towerLower = [];
  const towerUpper = [];
  const towerCollars = [];
  const towerGlassBays = [];
  const towerStripsCyan = [];
  const towerStripsViolet = [];
  const towerStripsAmber = [];
  const towerAntennas = [];
  const towerCrownGems = [];

  towerSites.forEach((ts) => {
    const lowerH = ts.h * 0.54;
    const upperH = ts.h * 0.46;
    towerLower.push({ x: ts.x, y: lowerH / 2, z: ts.z, sx: 1.38, sy: lowerH, sz: 1.38 });
    towerUpper.push({ x: ts.x, y: lowerH + upperH / 2, z: ts.z, sx: 1.02, sy: upperH, sz: 1.02 });
    towerCollars.push({ x: ts.x, y: lowerH, z: ts.z, sx: 1.56, sy: 0.32, sz: 1.56 });
    towerCollars.push({ x: ts.x, y: ts.h, z: ts.z, sx: 1.24, sy: 0.28, sz: 1.24 });
    // Frosted-glass upper cladding sleeve cleanly outside towerUpper (radius ~1.10 > 0.96)
    towerGlassBays.push({ x: ts.x, y: lowerH + upperH * 0.48, z: ts.z, sx: 1.12, sy: upperH * 0.74, sz: 1.12 });

    // Glowing vertical data strips cleanly projecting on courtyard-facing facade (outside lower & upper radii)
    const faceDirX = ts.x < -12 ? 1 : (ts.x > 12 ? -1 : 0);
    const faceDirZ = ts.z < 11 ? 1 : 0;
    const stripTr = {
      x: ts.x + faceDirX * 1.46,
      y: ts.h * 0.50,
      z: ts.z + faceDirZ * 1.46,
      sx: faceDirX !== 0 ? 0.09 : 0.16,
      sy: ts.h * 0.86,
      sz: faceDirZ !== 0 ? 0.09 : 0.16
    };
    if (ts.accent === 'violet') towerStripsViolet.push(stripTr);
    else if (ts.accent === 'amber') towerStripsAmber.push(stripTr);
    else towerStripsCyan.push(stripTr);

    towerAntennas.push({ x: ts.x, y: ts.h + 1.45, z: ts.z, sx: 0.11, sy: 2.8, sz: 0.11 });
    towerCrownGems.push({ x: ts.x, y: ts.h + 2.95, z: ts.z, sx: 0.22, sy: 0.44, sz: 0.22 });
  });

  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.92, 1.04, 1, 8), obsidianWallMat, towerLower));
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.84, 0.94, 1, 8), anodizedDarkMat, towerUpper));
  group.add(createInstancedBatch(new THREE.CylinderGeometry(1.0, 1.0, 1, 8), brushedTitaniumMat, towerCollars));
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.96, 0.98, 1, 8), frostedGlassMat, towerGlassBays, false, false));
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.24, 0.90, 1, 6), amberGoldMat, towerAntennas, false, false));
  group.add(createInstancedBatch(new THREE.OctahedronGeometry(1, 0), emissiveCyanMat, towerCrownGems, false, false));
  if (towerStripsCyan.length) group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), emissiveCyanMat, towerStripsCyan, false, false));
  if (towerStripsViolet.length) group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), emissiveVioletMat, towerStripsViolet, false, false));
  if (towerStripsAmber.length) group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), emissiveAmberMat, towerStripsAmber, false, false));

  // Chamfered Obsidian Perimeter Wall Fins linking the outer West & East towers
  const wallFinTransforms = [
    { x: -18.2, y: 2.8, z: 23.6, sx: 1.1, sy: 5.6, sz: 5.8 },
    { x: -18.2, y: 2.8, z: 15.5, sx: 1.1, sy: 5.6, sz: 5.8 },
    { x: 18.2,  y: 2.8, z: 23.6, sx: 1.1, sy: 5.6, sz: 5.8 },
    { x: 18.2,  y: 2.8, z: 15.5, sx: 1.1, sy: 5.6, sz: 5.8 },
    { x: -14.6, y: 2.6, z: 10.2, sx: 5.6, sy: 5.2, sz: 1.1, ry: 0.16 },
    { x: 14.6,  y: 2.6, z: 10.2, sx: 5.6, sy: 5.2, sz: 1.1, ry: -0.16 }
  ];
  group.add(createInstancedBatch(new THREE.BoxGeometry(1, 1, 1), obsidianWallMat, wallFinTransforms));

  // Courtyard Chamfered Colonnade Neural Lamp-Pylons (exact preserved pillar collider locations!)
  const pylonCoords = [
    { x: -4.8, z: 29.2, h: 3.9 }, { x: 4.8, z: 29.2, h: 3.4 },
    { x: -5.4, z: 18.8, h: 3.6 }, { x: 5.4, z: 18.8, h: 3.8 },
    { x: -8.2, z: 27.5, h: 2.9 }, { x: 8.2, z: 27.5, h: 2.9 },
    { x: -4.8, z: 8.4,  h: 5.4, wide: 1.45 }, { x: 4.8, z: 8.4, h: 5.4, wide: 1.45 }
  ];
  const pylonShafts = [];
  const pylonCaps = [];
  const pylonLanterns = [];
  const pylonCores = [];

  pylonCoords.forEach((p) => {
    const w = p.wide || 1.0;
    pylonShafts.push({ x: p.x, y: p.h * 0.44, z: p.z, sx: 0.44 * w, sy: p.h * 0.88, sz: 0.44 * w });
    pylonCaps.push({ x: p.x, y: p.h * 0.88, z: p.z, sx: 0.56 * w, sy: 0.18, sz: 0.56 * w });
    pylonLanterns.push({ x: p.x, y: p.h + 0.18, z: p.z, sx: 0.36 * w, sy: 0.62, sz: 0.36 * w });
    pylonCores.push({ x: p.x, y: p.h + 0.18, z: p.z, sx: 0.14 * w, sy: 0.42, sz: 0.14 * w });
  });
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.86, 1.0, 1, 8), anodizedDarkMat, pylonShafts));
  group.add(createInstancedBatch(new THREE.CylinderGeometry(1.0, 0.88, 1, 8), brushedTitaniumMat, pylonCaps));
  group.add(createInstancedBatch(new THREE.CylinderGeometry(0.85, 0.85, 1, 8), frostedGlassCyanMat, pylonLanterns, false, false));
  group.add(createInstancedBatch(new THREE.OctahedronGeometry(1, 0), emissiveCyanMat, pylonCores, false, false));

  [[-4.8, 29.2], [4.8, 29.2], [-5.4, 18.8], [5.4, 18.8], [-4.8, 8.4], [4.8, 8.4]].forEach(([px, pz]) => {
    navigator.addCircleCollider(px, pz, 0.65, -1, 5);
  });

  // Open-Sky Split-Pylon North Neural Gateway Portal at Z = 8.4 (zero sightline occlusion into Gate II!)
  const archGrp = new THREE.Group();
  archGrp.position.set(0, 0, 8.4);

  // Twin cantilevered brushed-titanium & gold inward wing corbels crowning the ±4.8m gateway pylons
  [-1, 1].forEach((side) => {
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.34, 1.25), brushedTitaniumMat);
    corbel.position.set(side * 4.45, 5.82, 0);
    corbel.rotation.z = -side * 0.24;
    corbel.castShadow = true;

    const corbelGold = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.09, 1.32), amberGoldMat);
    corbelGold.position.set(side * 4.45, 6.02, 0);
    corbelGold.rotation.z = -side * 0.24;

    const spireFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), emissiveCyanMat);
    spireFinial.scale.set(0.7, 2.0, 0.7);
    spireFinial.position.set(side * 4.8, 6.62, 0);

    archGrp.add(corbel, corbelGold, spireFinial);
  });

  // Slender translucent Fresnel holographic energy arch rib spanning the open sky (opacity <= 0.20, depthWrite: false)
  const portalHoloMat = shared && typeof shared.createHologramMaterial === 'function'
    ? shared.createHologramMaterial({ color: 0x00f0ff, secondaryColor: 0xffb84d, opacity: 0.20 })
    : trackMat(new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.20, blending: THREE.AdditiveBlending, depthWrite: false }));
  portalHoloMat.depthWrite = false;

  const portalArcCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-4.1, 5.9, 0),
    new THREE.Vector3(0, 7.6, 0),
    new THREE.Vector3(4.1, 5.9, 0)
  );
  const portalArcMesh = new THREE.Mesh(new THREE.TubeGeometry(portalArcCurve, 32, 0.055, 8, false), portalHoloMat);
  portalArcMesh.userData.dynamic = true;
  const thresholdGlow = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.028, 0.16), emissiveCyanMat);
  thresholdGlow.position.set(0, 0.022, 0);
  archGrp.add(portalArcMesh, thresholdGlow);
  group.add(archGrp);

  // Telemetry Sentinel Obelisks (upgraded from primitive sentinels)
  const sentinelSpots = [
    { x: -11.5, z: 28.2 }, { x: 11.5, z: 28.2 },
    { x: -3.2,  z: 11.4 }, { x: 3.2,  z: 11.4 }
  ];
  group.add(createInstancedBatch(
    new THREE.CylinderGeometry(0.32, 0.48, 2.0, 8),
    obsidianMarbleMat,
    sentinelSpots.map((s) => ({ x: s.x, y: 1.0, z: s.z }))
  ));
  group.add(createInstancedBatch(
    new THREE.CylinderGeometry(0.38, 0.34, 0.14, 8),
    brushedTitaniumMat,
    sentinelSpots.map((s) => ({ x: s.x, y: 2.04, z: s.z }))
  ));
  group.add(createInstancedBatch(
    new THREE.OctahedronGeometry(0.32, 0),
    holoCyanMat,
    sentinelSpots.map((s) => ({ x: s.x, y: 2.65, z: s.z, sy: 1.55 })),
    false, false
  ));

  // Faceted Obsidian-Cyan Energy Crystals flanking outer courtyard alcoves
  const crysTransforms = [
    { x: -15.4, y: 1.1, z: 25.0, sx: 0.42, sy: 2.2, sz: 0.42, rz: 0.18 },
    { x: -14.8, y: 0.85, z: 25.6, sx: 0.30, sy: 1.6, sz: 0.30, rz: -0.22 },
    { x: -15.4, y: 1.1, z: 12.8, sx: 0.42, sy: 2.1, sz: 0.42, rz: 0.15 },
    { x: 15.4,  y: 1.1, z: 25.0, sx: 0.42, sy: 2.2, sz: 0.42, rz: -0.18 },
    { x: 14.8,  y: 0.85, z: 25.6, sx: 0.30, sy: 1.6, sz: 0.30, rz: 0.22 },
    { x: 15.4,  y: 1.1, z: 12.8, sx: 0.42, sy: 2.1, sz: 0.42, rz: -0.15 }
  ];
  group.add(createInstancedBatch(new THREE.OctahedronGeometry(0.52, 0), holoCyanMat, crysTransforms, false, false));

  // GPU Floating Ambient Atelier Micro-Particles (56 cyan/violet/amber motes, 0 CPU per-frame loop!)
  const MOTE_COUNT = 56;
  const motePositions = new Float32Array(MOTE_COUNT * 3);
  const moteSeeds = new Float32Array(MOTE_COUNT * 3);
  const moteSizes = new Float32Array(MOTE_COUNT);
  const moteColors = new Float32Array(MOTE_COUNT * 3);
  const cViolet = new THREE.Color(0x7b61ff);
  for (let i = 0; i < MOTE_COUNT; i++) {
    motePositions[i * 3] = (Math.random() - 0.5) * 30;
    motePositions[i * 3 + 1] = 1.2 + Math.random() * 8.5;
    motePositions[i * 3 + 2] = 10.0 + Math.random() * 23.0;
    moteSeeds[i * 3] = Math.random() * Math.PI * 2;
    moteSeeds[i * 3 + 1] = 0.35 + Math.random() * 0.55;
    moteSeeds[i * 3 + 2] = Math.random();
    moteSizes[i] = 0.6 + Math.random() * 0.9;
    const col = i % 3 === 0 ? cViolet : (i % 3 === 1 ? cCyan : cAmber);
    moteColors[i * 3] = col.r;
    moteColors[i * 3 + 1] = col.g;
    moteColors[i * 3 + 2] = col.b;
  }
  const moteGpu = makeParticles({
    positions: motePositions,
    seeds: moteSeeds,
    sizes: moteSizes,
    colors: moteColors,
    mode: 'float',
    sway: 0.55,
    swayY: 0.42,
    baseSize: 12.0,
    opacity: 0.78,
    softness: 4.2
  });
  group.add(moteGpu.points);
  tracker.disposables.push(moteGpu);

  // Merge all static architectural, pedestal, statue, shrine-frame & reactor meshes by material!
  mergeStaticGroupByMaterial(group);

  // =========================================================================
  // 6. PER-FRAME ANIMATION & BIOME CULLING / DISPOSAL CONTRACT
  // =========================================================================
  return {
    group,
    boundsZ: [5.5, 37.5],
    update(dt, time, heroPos) {
      // Flag-Bearer Tassels & Double Counter-Rotating Astrolabe Halos (Banner waves 100% on GPU!)
      flagBearer.updateFlag(time);
      outerHaloGrp.rotation.z = time * 0.28;
      innerHaloGrp.rotation.z = -time * 0.52;
      orbitHalo.rotation.z = time * 0.18;
      orbitHalo.rotation.y = Math.sin(time * 0.4) * 0.25;

      // Central Neural Plasma Reactor Gyroscopes & Core Pulse
      reactorGyro1.rotation.x = time * 0.75;
      reactorGyro1.rotation.y = time * 0.52;
      reactorGyro2.rotation.x = -time * 0.58;
      reactorGyro2.rotation.z = time * 0.68;
      reactorGyroGold.rotation.y = -time * 1.05;
      reactorGyroGold.rotation.x = Math.PI * 0.35 + Math.sin(time * 1.4) * 0.22;
      plasmaShell.rotation.y = time * 0.9;
      plasmaShell.rotation.x = time * 0.45;
      plasmaHeart.rotation.y = -time * 1.6;
      const coreScale = 1.0 + Math.sin(time * 3.8) * 0.10;
      plasmaHeart.scale.setScalar(coreScale);

      // Fallback volumetric shaft & GPU particle time sync (no-op when driven by shared uTime)
      for (let i = 0; i < shaftMaterials.length; i++) {
        const m = shaftMaterials[i];
        if (m.uniforms && m.uniforms.uTime) m.uniforms.uTime.value = time;
      }
      if (!sharedTimeUniform) {
        emberGpu.update(time);
        moteGpu.update(time);
      }

      // 4 Towering Core Skill Stage Shrines — proximity wake + bespoke symbol choreography
      for (let si = 0; si < shrines.length; si++) {
        const s = shrines[si];
        const d = Math.hypot(heroPos.x - s.x, heroPos.z - s.z);
        const target = d < 7.4 ? 1.0 : 0.20;
        s.wake = THREE.MathUtils.lerp(s.wake, target, Math.min(1, dt * 3.6));

        // Plaque stays strictly below 0.86 bloom threshold for razor-sharp readability
        s.plaqueMat.emissiveIntensity = 0.24 + s.wake * 0.38;
        s.tallyMat.emissiveIntensity = 0.55 + s.wake * 1.25;

        const spinRate = 0.42 + s.wake * 1.35;
        s.kinetic.position.y = 3.78 + s.wake * 0.28 + Math.sin(time * 2.2 + s.x) * 0.08;

        if (s.shrineType === 'python') {
          s.subAnim.helixGrp.rotation.y += spinRate * dt;
          const plates = s.subAnim.matrixPlates;
          for (let idx = 0; idx < plates.length; idx++) {
            plates[idx].rotation.y += (idx % 2 === 0 ? -0.45 : 0.65) * (0.6 + s.wake) * dt;
          }
        } else if (s.shrineType === 'mldl') {
          s.kinetic.rotation.y += spinRate * 0.72 * dt;
          s.subAnim.apexRing.rotation.z = time * 0.85;
          s.subAnim.dataPrism.rotation.y = -time * 1.6;
          s.subAnim.dataPrism.position.y = 0.94 + Math.sin(time * 3.0) * 0.08;
        } else if (s.shrineType === 'cv') {
          s.subAnim.outerGimbal.rotation.y = Math.sin(time * 0.9 + s.z) * 0.55;
          s.subAnim.innerGimbal.rotation.x = Math.cos(time * 1.15) * 0.32;
          s.subAnim.irisAssembly.rotation.z += spinRate * 0.65 * dt;
          s.subAnim.irisAssembly.rotation.y = Math.sin(time * 0.9 + s.z) * 0.45;
        } else {
          s.subAnim.gyro1.rotation.x += spinRate * 0.9 * dt;
          s.subAnim.gyro1.rotation.y += spinRate * 0.6 * dt;
          s.subAnim.gyro2.rotation.z -= spinRate * 0.75 * dt;
          s.subAnim.gyro3.rotation.x -= spinRate * 0.55 * dt;
          s.subAnim.satGrp.rotation.y += spinRate * 0.85 * dt;
          s.subAnim.coreHeart.rotation.y -= spinRate * 1.4 * dt;
        }

        if (s.beacon) {
          s.beacon.setWake(s.wake);
          s.beacon.update(time);
        }

        // Dirty-checked instanced tally rise (zero matrix uploads when settled!)
        if (Math.abs(s.wake - s.prevWake) > 0.0005) {
          s.prevWake = s.wake;
          const coords = s.tallyCoords;
          for (let idx = 0; idx < coords.length; idx++) {
            const rise = Math.max(0, Math.min(1, s.wake * 1.4 - idx * 0.12));
            const ty = 0.28 + rise * 0.46;
            const c = coords[idx];
            _tallyMat4.makeTranslation(c.x, ty, c.z);
            s.tallySheathInst.setMatrixAt(idx, _tallyMat4);
            _tallyMat4.makeScale(0.85, 1.55, 0.85);
            _tallyMat4.setPosition(c.x, ty + 0.36, c.z);
            s.tallyTipInst.setMatrixAt(idx, _tallyMat4);
          }
          s.tallySheathInst.instanceMatrix.needsUpdate = true;
          s.tallyTipInst.instanceMatrix.needsUpdate = true;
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
