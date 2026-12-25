import * as THREE from 'three';
import { mergeStaticGroupByMaterial } from './batcher.js?v=4.1';

function paintVertexColor(geometry, hexColor) {
  const pos = geometry.attributes.position;
  if (!pos) return geometry;
  const col = new THREE.Color(hexColor);
  const arr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    arr[i * 3] = col.r;
    arr[i * 3 + 1] = col.g;
    arr[i * 3 + 2] = col.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geometry;
}

function createContactShadowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size * 0.5;
  const grad = ctx.createRadialGradient(cx, cx, 4, cx, cx, cx);
  grad.addColorStop(0.0, 'rgba(2, 4, 10, 0.82)');
  grad.addColorStop(0.38, 'rgba(3, 6, 14, 0.56)');
  grad.addColorStop(0.72, 'rgba(3, 6, 14, 0.18)');
  grad.addColorStop(1.0, 'rgba(3, 6, 14, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMicroCarbonTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  // Subtle micro-brushed diagonal carbon-titanium weave
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const alt = ((x + y) >> 2) & 1;
      ctx.fillStyle = alt ? '#969ca8' : '#6c727e';
      ctx.fillRect(x, y, 4, 2);
      ctx.fillStyle = alt ? '#757b88' : '#8a909e';
      ctx.fillRect(x, y + 2, 4, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

function createBeveledPlateGeometry(points, depth = 0.05, bevel = 0.016) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 8
  });
  geo.center();
  return geo;
}

function createHolographicRibbonMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSpeed: { value: 0 },
      uColorCyan: { value: new THREE.Color(0x00f0ff) },
      uColorViolet: { value: new THREE.Color(0x7b61ff) },
      uColorAmber: { value: new THREE.Color(0xffb84d) }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSpeed;
      uniform vec3 uColorCyan;
      uniform vec3 uColorViolet;
      uniform vec3 uColorAmber;
      varying vec2 vUv;

      void main() {
        // vUv.x: 0 at collar anchor -> 1 at trailing tail tip
        // vUv.y: 0..1 across ribbon width
        float edgeDist = abs(vUv.y - 0.5) * 2.0;
        float coreMask = smoothstep(1.0, 0.25, edgeDist);
        float edgeFilament = smoothstep(0.62, 0.96, edgeDist) * smoothstep(1.0, 0.94, edgeDist);

        // Smooth bioluminescent gradient along ribbon length
        vec3 baseGrad = mix(uColorCyan, uColorViolet, smoothstep(0.08, 0.78, vUv.x));
        baseGrad = mix(baseGrad, uColorAmber, smoothstep(0.72, 1.0, vUv.x) * 0.35);

        // Flowing data-pulse packets rushing down the trail
        float flowRate = 2.6 + uSpeed * 4.2;
        float pulse1 = pow(0.5 + 0.5 * sin(vUv.x * 16.0 - uTime * flowRate), 4.0);
        float pulse2 = pow(0.5 + 0.5 * sin(vUv.x * 34.0 - uTime * (flowRate * 1.45) + vUv.y * 3.14), 6.0);
        float scanline = 0.86 + 0.14 * sin(vUv.x * 90.0 - uTime * 8.0);

        float energyBoost = 1.05 + uSpeed * 0.85;
        vec3 col = baseGrad * (0.68 + 0.65 * pulse1 + 0.38 * pulse2) * scanline * energyBoost;
        col += mix(uColorCyan, vec3(1.0), 0.35) * edgeFilament * (1.2 + uSpeed * 0.9);

        // Soft fade-in at collar & silky fade-out at tip
        float headFade = smoothstep(0.0, 0.06, vUv.x);
        float tailFade = pow(1.0 - vUv.x, 1.35);
        float alpha = (coreMask * 0.52 + edgeFilament * 0.88 + pulse1 * 0.22 * coreMask) * headFade * tailFade;
        alpha = clamp(alpha * (0.72 + uSpeed * 0.28), 0.0, 0.92);

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

export class HeroCharacter {
  constructor(scene, particleTexture, shared = null) {
    this.scene = scene;
    this.shared = shared;
    this.root = new THREE.Group();
    this.root.position.set(1.55, 0, 30.8);
    scene.add(this.root);

    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    this._ownedTextures = [];
    this._ownedGeometries = [];
    this._ownedMaterials = [];

    const trackGeo = g => { this._ownedGeometries.push(g); return g; };
    const trackMat = m => { this._ownedMaterials.push(m); return m; };
    const trackTex = t => { this._ownedTextures.push(t); return t; };

    const microMap = trackTex(createMicroCarbonTexture());
    const contactShadowTex = trackTex(createContactShadowTexture());

    // === Sculpted Obsidian-Titanium Physical Materials (clearcoat: 1.0, vertex-color batched!) ===
    const ARMOR_HEX = 0x0b0f18;
    const WEAVE_HEX = 0x182132;
    const TITANIUM_HEX = 0x6f7f96;
    const GUNMETAL_HEX = 0x263042;
    const GOLD_HEX = 0xffb84d;

    const heroObsidianMat = trackMat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      metalness: 0.42,
      roughness: 0.28,
      roughnessMap: microMap,
      clearcoat: 0.90,
      clearcoatRoughness: 0.14,
      reflectivity: 1.0
    }));

    const heroMetalMat = trackMat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      metalness: 0.90,
      roughness: 0.24,
      roughnessMap: microMap,
      clearcoat: 1.0,
      clearcoatRoughness: 0.14
    }));

    // Aliases for clean readability while sharing unified batched PBR materials
    const obsidianArmorMat = heroObsidianMat;
    const obsidianWeaveMat = heroObsidianMat;
    const titaniumMat = heroMetalMat;
    const darkGunmetalMat = heroMetalMat;
    const amberGoldMat = heroMetalMat;

    const paintGeo = (geo, hex) => trackGeo(paintVertexColor(geo, hex));
    const paintClone = (geo, hex) => trackGeo(paintVertexColor(geo.clone(), hex));

    this.neuralCyanMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x80f8ff,
      emissive: 0x00f0ff,
      emissiveIntensity: 1.45,
      roughness: 0.15,
      metalness: 0.1
    }));

    this.neuralVioletMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xb7a6ff,
      emissive: 0x7b61ff,
      emissiveIntensity: 1.25,
      roughness: 0.18,
      metalness: 0.1
    }));

    this.visorMat = trackMat(new THREE.MeshPhysicalMaterial({
      color: 0x081a28,
      emissive: 0x00f0ff,
      emissiveIntensity: 1.55,
      metalness: 0.2,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04
    }));

    // === 1. Grounded Soft Contact Shadow Decal + Subtle Kinetic Base Halo ===
    const shadowGeo = trackGeo(new THREE.PlaneGeometry(1.48, 1.48));
    const shadowMat = trackMat(new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.82,
      depthWrite: false
    }));
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.y = 0.024;
    this.contactShadow.renderOrder = 2;
    this.root.add(this.contactShadow);

    const baseRingGeo = trackGeo(new THREE.RingGeometry(0.42, 0.455, 36));
    this.baseHaloMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    }));
    this.baseHalo = new THREE.Mesh(baseRingGeo, this.baseHaloMat);
    this.baseHalo.rotation.x = -Math.PI / 2;
    this.baseHalo.position.y = 0.032;
    this.root.add(this.baseHalo);

    // === 2. Articulated Precision-Sculpted Legs & Armored Obsidian Greaves ===
    const thighLatheGeo = paintGeo(new THREE.LatheGeometry([
      new THREE.Vector2(0.068, -0.25),
      new THREE.Vector2(0.084, -0.14),
      new THREE.Vector2(0.095, -0.02),
      new THREE.Vector2(0.072, 0.04)
    ], 14), WEAVE_HEX);

    const shinLatheGeo = paintGeo(new THREE.LatheGeometry([
      new THREE.Vector2(0.056, -0.35),
      new THREE.Vector2(0.078, -0.27),
      new THREE.Vector2(0.084, -0.18),
      new THREE.Vector2(0.066, -0.15)
    ], 14), ARMOR_HEX);

    const kneeChevronGeo = paintGeo(createBeveledPlateGeometry([
      [0, 0.055],
      [0.058, 0.015],
      [0.044, -0.05],
      [0, -0.065],
      [-0.044, -0.05],
      [-0.058, 0.015]
    ], 0.035, 0.01), TITANIUM_HEX);

    const bootShellGeo = createBeveledPlateGeometry([
      [-0.068, -0.1],
      [0.068, -0.1],
      [0.074, 0.05],
      [0.045, 0.14],
      [-0.045, 0.14],
      [-0.074, 0.05]
    ], 0.085, 0.016);
    bootShellGeo.rotateX(Math.PI / 2);
    paintGeo(bootShellGeo, ARMOR_HEX);

    const shinPipeGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.16, 0.022));
    const heelTrimGeo = paintGeo(new THREE.BoxGeometry(0.11, 0.024, 0.045), GOLD_HEX);

    const makeLeg = side => {
      const grp = new THREE.Group();
      grp.position.set(side * 0.145, 0.44, 0);

      const thigh = new THREE.Mesh(thighLatheGeo, obsidianWeaveMat);
      thigh.castShadow = true;

      const shin = new THREE.Mesh(shinLatheGeo, obsidianArmorMat);
      shin.castShadow = true;

      const knee = new THREE.Mesh(kneeChevronGeo, titaniumMat);
      knee.position.set(0, -0.185, 0.074);

      const shinGlow = new THREE.Mesh(shinPipeGeo, this.neuralCyanMat);
      shinGlow.position.set(side * 0.065, -0.265, 0.02);

      const boot = new THREE.Mesh(bootShellGeo, obsidianArmorMat);
      boot.position.set(0, -0.37, 0.045);
      boot.castShadow = true;

      const heel = new THREE.Mesh(heelTrimGeo, amberGoldMat);
      heel.position.set(0, -0.385, -0.072);

      grp.add(thigh, shin, knee, shinGlow, boot, heel);
      return grp;
    };

    this.leftLeg = makeLeg(-1);
    this.rightLeg = makeLeg(1);
    this.bodyPivot.add(this.leftLeg, this.rightLeg);

    // === 3. Upper Body Group (for Subtle Stride Counter-Twist) ===
    this.upperBody = new THREE.Group();
    this.bodyPivot.add(this.upperBody);

    // Sculpted Tapered Lower Chassis & Tailored Split Obsidian Trench Coat
    const pelvisGeo = paintGeo(new THREE.LatheGeometry([
      new THREE.Vector2(0.17, 0.66),
      new THREE.Vector2(0.22, 0.78),
      new THREE.Vector2(0.215, 0.90),
      new THREE.Vector2(0.19, 0.94)
    ], 18), WEAVE_HEX);
    const pelvis = new THREE.Mesh(pelvisGeo, obsidianWeaveMat);
    pelvis.castShadow = true;
    this.upperBody.add(pelvis);

    // Curved Sculpted Split Trench Panels (2 rear flowing tails + 2 side flank plates)
    const backTailGeo = paintGeo(createBeveledPlateGeometry([
      [-0.11, 0.34],
      [0.11, 0.34],
      [0.17, -0.32],
      [0.04, -0.38],
      [-0.15, -0.30]
    ], 0.032, 0.01), ARMOR_HEX);

    const sideFlankGeo = paintGeo(createBeveledPlateGeometry([
      [-0.085, 0.24],
      [0.085, 0.24],
      [0.125, -0.26],
      [-0.10, -0.29]
    ], 0.028, 0.01), WEAVE_HEX);

    const flankTrimGeo = paintGeo(new THREE.BoxGeometry(0.018, 0.42, 0.022), TITANIUM_HEX);

    this.backCoatPanels = [];
    [-1, 1].forEach(side => {
      const tailPivot = new THREE.Group();
      tailPivot.userData.dynamic = true;
      tailPivot.position.set(side * 0.115, 0.88, -0.17);
      const tailMesh = new THREE.Mesh(backTailGeo, obsidianArmorMat);
      tailMesh.position.set(side * 0.03, -0.30, -0.04);
      tailMesh.rotation.y = side * 0.28;
      tailMesh.rotation.x = 0.14;
      tailMesh.castShadow = true;

      // Glowing neural hem edge along lower coat tail
      const hemAccent = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 0.018, 0.018)),
        side < 0 ? this.neuralCyanMat : this.neuralVioletMat
      );
      hemAccent.position.set(side * 0.04, -0.62, -0.09);
      hemAccent.rotation.y = side * 0.28;
      tailPivot.add(tailMesh, hemAccent);
      this.upperBody.add(tailPivot);
      this.backCoatPanels.push(tailPivot);

      const flank = new THREE.Mesh(sideFlankGeo, obsidianWeaveMat);
      flank.position.set(side * 0.23, 0.67, -0.01);
      flank.rotation.y = side * (Math.PI * 0.5 - 0.16);
      flank.rotation.z = -side * 0.14;
      flank.castShadow = true;

      const flankTrim = new THREE.Mesh(flankTrimGeo, titaniumMat);
      flankTrim.position.set(side * 0.255, 0.68, 0.07);
      flankTrim.rotation.z = -side * 0.14;
      this.upperBody.add(flank, flankTrim);
    });

    // Precision Brushed-Titanium Waist Harness + Holographic Buckle Core
    const beltGeo = paintGeo(new THREE.LatheGeometry([
      new THREE.Vector2(0.222, 0.86),
      new THREE.Vector2(0.236, 0.90),
      new THREE.Vector2(0.236, 0.95),
      new THREE.Vector2(0.218, 0.97)
    ], 20), GUNMETAL_HEX);
    const belt = new THREE.Mesh(beltGeo, darkGunmetalMat);
    const beltTrim = new THREE.Mesh(paintGeo(new THREE.TorusGeometry(0.236, 0.012, 8, 24), GOLD_HEX), amberGoldMat);
    beltTrim.rotation.x = Math.PI / 2;
    beltTrim.position.y = 0.925;

    const buckleHousing = new THREE.Mesh(
      paintGeo(createBeveledPlateGeometry([
        [0, 0.055], [0.07, 0], [0, -0.055], [-0.07, 0]
      ], 0.03, 0.008), TITANIUM_HEX),
      titaniumMat
    );
    buckleHousing.position.set(0, 0.925, 0.235);
    const buckleCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.032, 0)), this.neuralVioletMat);
    buckleCore.scale.set(1.1, 1.0, 0.5);
    buckleCore.position.set(0, 0.925, 0.256);
    this.upperBody.add(belt, beltTrim, buckleHousing, buckleCore);

    // === 4. Sculpted V-Tapered Torso + Bioluminescent Neural Core Chest ===
    const torsoLatheGeo = paintGeo(new THREE.LatheGeometry([
      new THREE.Vector2(0.19, 0.93),
      new THREE.Vector2(0.22, 1.04),
      new THREE.Vector2(0.265, 1.24),
      new THREE.Vector2(0.24, 1.36),
      new THREE.Vector2(0.14, 1.41)
    ], 20), WEAVE_HEX);
    const torsoCore = new THREE.Mesh(torsoLatheGeo, obsidianWeaveMat);
    torsoCore.scale.set(1.06, 1.0, 0.84);
    torsoCore.castShadow = true;
    this.upperBody.add(torsoCore);

    // Beveled Obsidian Breastplate
    const chestPlateGeo = paintGeo(createBeveledPlateGeometry([
      [0, 0.19],
      [0.21, 0.14],
      [0.24, 0.01],
      [0.15, -0.17],
      [0, -0.21],
      [-0.15, -0.17],
      [-0.24, 0.01],
      [-0.21, 0.14]
    ], 0.06, 0.018), ARMOR_HEX);
    const chestPlate = new THREE.Mesh(chestPlateGeo, obsidianArmorMat);
    chestPlate.position.set(0, 1.18, 0.185);
    chestPlate.rotation.x = -0.08;
    chestPlate.castShadow = true;
    this.upperBody.add(chestPlate);

    // Glowing Bioluminescent Neural Core Housing (Sternum)
    const coreHousing = new THREE.Group();
    coreHousing.position.set(0, 1.2, 0.236);
    coreHousing.rotation.x = -0.08;

    const coreBezel = new THREE.Mesh(paintGeo(new THREE.TorusGeometry(0.072, 0.014, 10, 24), TITANIUM_HEX), titaniumMat);
    const coreInnerHalo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.052, 0.008, 8, 20)), this.neuralVioletMat);
    coreInnerHalo.position.z = 0.008;

    this.chestCoreCrystal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.048, 1)), this.neuralCyanMat);
    this.chestCoreCrystal.scale.set(1, 1.15, 0.55);
    this.chestCoreCrystal.position.z = 0.014;
    this.chestCoreCrystal.userData.dynamic = true;

    this.chestCoreRing = new THREE.Mesh(paintGeo(new THREE.TorusGeometry(0.086, 0.007, 6, 6), GOLD_HEX), amberGoldMat);
    this.chestCoreRing.position.z = 0.012;
    this.chestCoreRing.userData.dynamic = true;

    coreHousing.add(coreBezel, coreInnerHalo, this.chestCoreCrystal, this.chestCoreRing);
    this.upperBody.add(coreHousing);

    // Dorsal Neural Spine Conduit (4 tiered obsidian-titanium vertebrae fins along the back — iconic 3/4 view detail!)
    const finBaseGeo = createBeveledPlateGeometry([
      [0, 0.045], [0.055, 0.015], [0.036, -0.045], [-0.036, -0.045], [-0.055, 0.015]
    ], 0.036, 0.008);
    const finTiGeo = paintClone(finBaseGeo, TITANIUM_HEX);
    const finArmorGeo = paintGeo(finBaseGeo, ARMOR_HEX);
    const cellGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.048, 0.022));
    for (let i = 0; i < 4; i++) {
      const y = 1.01 + i * 0.095;
      const z = -0.19 - Math.sin(i * 0.6) * 0.028;
      const fin = new THREE.Mesh(i % 2 === 0 ? finTiGeo : finArmorGeo, i % 2 === 0 ? titaniumMat : obsidianArmorMat);
      fin.position.set(0, y, z);
      fin.scale.set(1 - i * 0.06, 1, 1);
      const cell = new THREE.Mesh(cellGeo, i < 2 ? this.neuralVioletMat : this.neuralCyanMat);
      cell.position.set(0, y, z - 0.024);
      this.upperBody.add(fin, cell);
    }

    // High Architectural Obsidian Stand-Up Collar (thick double-walled Lathe -> merges into obsidianArmorMat!) + Cyan Rim
    const collarGeo = paintGeo(new THREE.LatheGeometry([
      new THREE.Vector2(0.24, 0.08),
      new THREE.Vector2(0.275, -0.08),
      new THREE.Vector2(0.262, -0.08),
      new THREE.Vector2(0.228, 0.08),
      new THREE.Vector2(0.24, 0.08)
    ], 20, Math.PI * 0.22, Math.PI * 1.56), ARMOR_HEX);
    const collar = new THREE.Mesh(collarGeo, obsidianArmorMat);
    collar.position.set(0, 1.42, -0.02);
    collar.castShadow = true;

    const collarGlowGeo = trackGeo(new THREE.TorusGeometry(0.242, 0.01, 8, 22, Math.PI * 1.52));
    const collarGlow = new THREE.Mesh(collarGlowGeo, this.neuralCyanMat);
    collarGlow.rotation.x = Math.PI / 2;
    collarGlow.rotation.z = Math.PI * 0.74;
    collarGlow.position.set(0, 1.495, -0.02);
    this.upperBody.add(collar, collarGlow);

    // Multi-Plate Swept Brushed-Titanium Shoulder Pauldrons
    const pauldronOuterGeo = paintGeo(new THREE.SphereGeometry(0.165, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), ARMOR_HEX);
    const pauldronInnerGeo = paintGeo(new THREE.SphereGeometry(0.135, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), TITANIUM_HEX);
    const pauldronSeamGeo = trackGeo(new THREE.TorusGeometry(0.155, 0.008, 6, 18, Math.PI * 0.85));
    const goldPinGeo = paintGeo(new THREE.OctahedronGeometry(0.03, 0), GOLD_HEX);

    [-1, 1].forEach(side => {
      const pGrp = new THREE.Group();
      pGrp.position.set(side * 0.315, 1.34, 0);
      pGrp.rotation.z = -side * 0.38;

      const outer = new THREE.Mesh(pauldronOuterGeo, obsidianArmorMat);
      outer.scale.set(1.12, 0.78, 1.24);
      outer.castShadow = true;

      const inner = new THREE.Mesh(pauldronInnerGeo, titaniumMat);
      inner.position.set(side * 0.035, -0.045, 0);
      inner.scale.set(1.05, 0.72, 1.15);

      const seam = new THREE.Mesh(pauldronSeamGeo, this.neuralCyanMat);
      seam.rotation.x = Math.PI / 2;
      seam.rotation.z = side > 0 ? -Math.PI * 0.425 : Math.PI * 0.575;
      seam.position.y = 0.025;

      const goldPin = new THREE.Mesh(goldPinGeo, amberGoldMat);
      goldPin.position.set(-side * 0.09, 0.02, 0.14);

      pGrp.add(outer, inner, seam, goldPin);
      this.upperBody.add(pGrp);
    });

    // === 5. Sculpted Aero-Obsidian Neural Helm & Dynamic Bioluminescent Visor ===
    this.headGroup = new THREE.Group();
    this.headGroup.userData.dynamic = true;
    this.headGroup.position.set(0, 1.54, 0);

    const helmLatheGeo = paintGeo(new THREE.LatheGeometry([
      new THREE.Vector2(0.095, -0.10),
      new THREE.Vector2(0.155, -0.04),
      new THREE.Vector2(0.195, 0.04),
      new THREE.Vector2(0.205, 0.13),
      new THREE.Vector2(0.18, 0.22),
      new THREE.Vector2(0.11, 0.285),
      new THREE.Vector2(0.001, 0.31)
    ], 22), ARMOR_HEX);
    const helmShell = new THREE.Mesh(helmLatheGeo, obsidianArmorMat);
    helmShell.scale.set(0.92, 1.0, 1.15);
    helmShell.position.set(0, -0.01, -0.025);
    helmShell.castShadow = true;

    // Brushed-Titanium Aero Dorsal Crest Fin (sleek front-to-back blade along Z)
    const crestGeo = createBeveledPlateGeometry([
      [-0.14, -0.02],
      [0.12, -0.03],
      [0.15, 0.02],
      [0.04, 0.075],
      [-0.12, 0.055],
      [-0.17, 0.01]
    ], 0.022, 0.006);
    crestGeo.rotateY(Math.PI / 2);
    paintGeo(crestGeo, TITANIUM_HEX);
    const helmCrest = new THREE.Mesh(crestGeo, titaniumMat);
    helmCrest.position.set(0, 0.275, -0.04);

    const crestLight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.012, 0.016, 0.23)), this.neuralVioletMat);
    crestLight.position.set(0, 0.312, -0.045);
    crestLight.rotation.x = -0.08;

    // Wrap-Around Curved Bioluminescent Visor Slit (centered on +Z front)
    const visorGeo = trackGeo(new THREE.CylinderGeometry(0.184, 0.174, 0.068, 22, 1, true, -Math.PI * 0.36, Math.PI * 0.72));
    const visorMesh = new THREE.Mesh(visorGeo, this.visorMat);
    visorMesh.position.set(0, 0.08, 0.028);

    // Precision Brow Rim + Side Ear Telemetry Vanes (centered on +Z front)
    const browGeo = paintGeo(new THREE.TorusGeometry(0.186, 0.013, 8, 20, Math.PI * 0.76), TITANIUM_HEX);
    const browRim = new THREE.Mesh(browGeo, titaniumMat);
    browRim.rotation.x = Math.PI / 2 + 0.1;
    browRim.rotation.z = Math.PI * 0.12;
    browRim.position.set(0, 0.125, 0.028);

    const earVaneGeo = paintGeo(createBeveledPlateGeometry([
      [0, 0.06], [0.032, 0.02], [0.02, -0.06], [-0.024, -0.04]
    ], 0.016, 0.005), TITANIUM_HEX);
    const earDotGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.045, 0.014));
    [-1, 1].forEach(side => {
      const vane = new THREE.Mesh(earVaneGeo, titaniumMat);
      vane.rotation.y = side * Math.PI / 2;
      vane.position.set(side * 0.188, 0.08, 0.0);
      const earDot = new THREE.Mesh(earDotGeo, this.neuralCyanMat);
      earDot.position.set(side * 0.195, 0.08, 0.005);
      this.headGroup.add(vane, earDot);
    });

    this.headGroup.add(helmShell, helmCrest, crestLight, visorMesh, browRim);
    this.upperBody.add(this.headGroup);

    // === 6. Articulated Arms + Obsidian-Titanium Neural Astrolabe Staff ===
    const upperArmGeo = paintGeo(new THREE.CapsuleGeometry(0.066, 0.18, 6, 12), WEAVE_HEX);
    const forearmGeo = paintGeo(new THREE.LatheGeometry([
      new THREE.Vector2(0.052, -0.36),
      new THREE.Vector2(0.068, -0.25),
      new THREE.Vector2(0.072, -0.18),
      new THREE.Vector2(0.058, -0.15)
    ], 12), ARMOR_HEX);
    const gauntletGlowGeo = trackGeo(new THREE.TorusGeometry(0.064, 0.008, 6, 16));
    const gauntletGoldGeo = paintClone(gauntletGlowGeo, GOLD_HEX);
    const handGeo = paintGeo(new THREE.SphereGeometry(0.056, 10, 10), GUNMETAL_HEX);

    this.leftArm = new THREE.Group();
    this.leftArm.userData.dynamic = true;
    this.leftArm.position.set(-0.34, 1.25, 0);
    const lUpper = new THREE.Mesh(upperArmGeo, obsidianWeaveMat);
    lUpper.position.y = -0.10;
    lUpper.castShadow = true;
    const lFore = new THREE.Mesh(forearmGeo, obsidianArmorMat);
    lFore.castShadow = true;
    const lWrist = new THREE.Mesh(gauntletGlowGeo, this.neuralCyanMat);
    lWrist.rotation.x = Math.PI / 2;
    lWrist.position.y = -0.31;
    const lHand = new THREE.Mesh(handGeo, darkGunmetalMat);
    lHand.position.y = -0.39;
    this.leftArm.add(lUpper, lFore, lWrist, lHand);
    this.upperBody.add(this.leftArm);

    this.rightArm = new THREE.Group();
    this.rightArm.userData.dynamic = true;
    this.rightArm.position.set(0.35, 1.25, 0);
    const rUpper = lUpper.clone();
    const rFore = lFore.clone();
    const rWrist = new THREE.Mesh(gauntletGoldGeo, amberGoldMat);
    rWrist.rotation.x = Math.PI / 2;
    rWrist.position.y = -0.31;
    const rHand = lHand.clone();
    this.rightArm.add(rUpper, rFore, rWrist, rHand);

    // Sculpted Titanium-Obsidian Neural Resonance Scepter
    const shaftGeo = paintGeo(new THREE.CylinderGeometry(0.024, 0.018, 1.44, 10), GUNMETAL_HEX);
    const staffShaft = new THREE.Mesh(shaftGeo, darkGunmetalMat);
    staffShaft.position.set(0.03, -0.02, 0.25);
    staffShaft.rotation.x = 0.2;
    staffShaft.castShadow = true;

    const staffCollar = new THREE.Mesh(paintGeo(new THREE.CylinderGeometry(0.044, 0.03, 0.14, 8), TITANIUM_HEX), titaniumMat);
    staffCollar.position.set(0.03, 0.62, 0.38);
    staffCollar.rotation.x = 0.2;

    // Twin Crescent Containment Prongs crowning the scepter
    const prongGeo = paintGeo(new THREE.TorusGeometry(0.115, 0.016, 8, 18, Math.PI * 1.15), TITANIUM_HEX);
    const staffProng = new THREE.Mesh(prongGeo, titaniumMat);
    staffProng.position.set(0.03, 0.72, 0.42);
    staffProng.rotation.y = Math.PI / 2;
    staffProng.rotation.z = -0.25;
    this.rightArm.add(staffShaft, staffCollar, staffProng);

    // Levitating Holographic Astrolabe Beacon (preserves lanternPivot/lanternOrb/lanternLight API)
    this.lanternPivot = new THREE.Group();
    this.lanternPivot.userData.dynamic = true;
    this.lanternPivot.position.set(0.03, 0.73, 0.49);

    this.astroRingA = new THREE.Mesh(paintGeo(new THREE.TorusGeometry(0.115, 0.009, 8, 24), GOLD_HEX), amberGoldMat);
    this.astroRingB = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.088, 0.007, 8, 20)), this.neuralCyanMat);
    this.astroRingB.rotation.x = Math.PI / 2;

    this.lanternOrbMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xdffeff,
      emissive: 0x00f0ff,
      emissiveIntensity: 1.9,
      roughness: 0.12,
      metalness: 0.1
    }));
    this.lanternOrb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.064, 1)), this.lanternOrbMat);

    const haloMat = trackMat(new THREE.SpriteMaterial({
      map: particleTexture || null,
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    this.lanternHalo = new THREE.Sprite(haloMat);
    this.lanternHalo.scale.set(0.75, 0.75, 1);
    this.lanternOrb.add(this.lanternHalo);

    this.lanternLight = new THREE.PointLight(0x38e8ff, 3.8, 11.5, 1.6);
    this.lanternOrb.add(this.lanternLight);

    this.lanternPivot.add(this.astroRingA, this.astroRingB, this.lanternOrb);
    this.rightArm.add(this.lanternPivot);
    this.upperBody.add(this.rightArm);

    // Merge rigid static sub-parts per bone group (51+ rigid meshes -> ~14-20 batched draw calls!)
    const boneGroups = [
      this.leftLeg,
      this.rightLeg,
      this.headGroup,
      this.leftArm,
      this.rightArm,
      this.upperBody
    ];
    for (let i = 0; i < boneGroups.length; i++) {
      const merged = mergeStaticGroupByMaterial(boneGroups[i], { disposeSourceGeometries: false });
      for (let g = 0; g < merged.mergedGeometries.length; g++) {
        this._ownedGeometries.push(merged.mergedGeometries[g]);
      }
    }

    // Safely dispose source geometries that were merged and are no longer referenced anywhere on the hero
    const activeHeroGeos = new Set();
    this.root.traverse(obj => {
      if (obj.geometry) activeHeroGeos.add(obj.geometry);
    });
    const keptGeos = [];
    for (let i = 0; i < this._ownedGeometries.length; i++) {
      const geo = this._ownedGeometries[i];
      if (activeHeroGeos.has(geo)) {
        keptGeos.push(geo);
      } else {
        geo.dispose();
      }
    }
    this._ownedGeometries = keptGeos;

    // === 7. Subtle Cyan Holographic Occlusion Silhouette Proxy ===
    const occMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.18,
      depthFunc: THREE.GreaterDepth,
      depthWrite: false
    }));
    const occBody = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.24, 1.15, 6, 12)), occMat);
    occBody.position.y = 0.92;
    occBody.renderOrder = 99;
    this.bodyPivot.add(occBody);

    // === 8. Luminous Holographic Ribbon Scarf / Motion Trail ===
    this.scarfCount = 14;
    this.scarfNodes = Array.from({ length: this.scarfCount }, () =>
      new THREE.Vector3(this.root.position.x, 1.38, this.root.position.z)
    );
    const scarfGeo = trackGeo(new THREE.BufferGeometry());
    const positions = new Float32Array(this.scarfCount * 2 * 3);
    const uvs = new Float32Array(this.scarfCount * 2 * 2);
    const indices = [];
    for (let i = 0; i < this.scarfCount; i++) {
      const u = i / (this.scarfCount - 1);
      uvs[i * 4 + 0] = u; uvs[i * 4 + 1] = 0;
      uvs[i * 4 + 2] = u; uvs[i * 4 + 3] = 1;
      if (i < this.scarfCount - 1) {
        const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    scarfGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    scarfGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    scarfGeo.setIndex(indices);

    this.scarfMat = trackMat(createHolographicRibbonMaterial());
    this.scarfMesh = new THREE.Mesh(scarfGeo, this.scarfMat);
    this.scarfMesh.frustumCulled = false;
    this.scarfMesh.renderOrder = 5;
    scene.add(this.scarfMesh);

    // === 9. Pre-Allocated 16-Particle Ring Buffer for Kinetic Step Motes (Zero GC / Zero Material Churn) ===
    this.dustGroup = new THREE.Group();
    scene.add(this.dustGroup);
    this.particleTexture = particleTexture;
    this._dustPoolSize = 16;
    this._dustCursor = 0;
    this.dustPuffs = [];
    for (let i = 0; i < this._dustPoolSize; i++) {
      const mat = trackMat(new THREE.SpriteMaterial({
        map: particleTexture || null,
        color: i % 3 === 0 ? 0x7b61ff : 0x00f0ff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.dustGroup.add(sprite);
      this.dustPuffs.push({
        sprite,
        mat,
        active: false,
        life: 0,
        vy: 0,
        vx: 0,
        vz: 0,
        initScale: 0.2,
        baseOpacity: 0.36
      });
    }

    // Reusable scratch vectors (zero per-frame allocations)
    this._anchor = new THREE.Vector3();
    this._tangent = new THREE.Vector3();
    this._side = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);

    // Public & Physics State
    this.angle = Math.PI;
    this.walkPhase = 0;
    this.lastStepHalf = 0;
    this.kindled = true;
    this.lanternSwing = 0;
    this.smoothSpeed = 0;
    this.prevSpeed = 0;
    this.smoothLeanPitch = 0;
    this.smoothBankRoll = 0;
    this.smoothTurnRate = 0;
  }

  spawnDust(x, y, z, speedRatio = 1) {
    const p = this.dustPuffs[this._dustCursor];
    this._dustCursor = (this._dustCursor + 1) % this._dustPoolSize;
    p.active = true;
    p.life = 1.0;
    p.initScale = 0.16 + speedRatio * 0.1;
    p.baseOpacity = 0.28 + speedRatio * 0.2;
    p.vy = 0.38 + Math.random() * 0.28;
    p.vx = (Math.random() - 0.5) * 0.25;
    p.vz = (Math.random() - 0.5) * 0.25;
    p.sprite.position.set(
      x + (Math.random() - 0.5) * 0.24,
      y + 0.06,
      z + (Math.random() - 0.5) * 0.24
    );
    p.sprite.scale.set(p.initScale, p.initScale, 1);
    p.mat.opacity = p.baseOpacity;
    p.sprite.visible = true;
  }

  update(dt, time, vx, vz, navigator, onStep) {
    const rawSpeed = Math.hypot(vx, vz);
    const speedRatio = THREE.MathUtils.clamp(rawSpeed / 6.5, 0, 1.3);
    const prevX = this.root.position.x;
    const prevZ = this.root.position.z;
    const curY = this.root.position.y;

    // Immutable movement & collision resolution contract
    const resolved = navigator.resolveMovement(prevX, prevZ, prevX + vx * dt, prevZ + vz * dt, curY);
    this.root.position.x = resolved.x;
    this.root.position.z = resolved.z;
    this.root.position.y = THREE.MathUtils.lerp(curY, resolved.y, Math.min(1, dt * 16));

    // Actual realized velocity (respects wall collisions so avatar stops leaning if blocked!)
    const realizedSpeed = dt > 0.0001
      ? Math.hypot(resolved.x - prevX, resolved.z - prevZ) / dt
      : 0;
    const effectiveSpeed = Math.min(rawSpeed, realizedSpeed * 1.15);
    const accel = dt > 0.0001 ? (effectiveSpeed - this.prevSpeed) / dt : 0;
    this.prevSpeed = effectiveSpeed;
    this.smoothSpeed = THREE.MathUtils.lerp(this.smoothSpeed, effectiveSpeed, Math.min(1, dt * 10));
    const normSpeed = THREE.MathUtils.clamp(this.smoothSpeed / 6.5, 0, 1.25);

    // Smooth responsive facing & turn-rate calculation for banking
    let turnDelta = 0;
    if (rawSpeed > 0.15) {
      const targetAngle = Math.atan2(vx, vz);
      let diff = targetAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      turnDelta = diff;
      this.angle += diff * Math.min(1, dt * 13);
    }

    this.smoothTurnRate = THREE.MathUtils.lerp(this.smoothTurnRate, turnDelta, Math.min(1, dt * 11));
    this.bodyPivot.rotation.y = this.angle;

    // Physics-based directional lean (pitch into speed + acceleration burst) & turn banking (roll)
    const accelLean = THREE.MathUtils.clamp(accel * 0.008, -0.06, 0.10);
    const targetPitch = normSpeed > 0.03 ? THREE.MathUtils.clamp(normSpeed * 0.19 + accelLean, -0.04, 0.28) : 0;
    const targetRoll = THREE.MathUtils.clamp(-this.smoothTurnRate * 0.24 * (0.4 + normSpeed * 0.8), -0.22, 0.22);

    this.smoothLeanPitch = THREE.MathUtils.lerp(this.smoothLeanPitch, targetPitch, Math.min(1, dt * 10));
    this.smoothBankRoll = THREE.MathUtils.lerp(this.smoothBankRoll, targetRoll, Math.min(1, dt * 11));
    this.bodyPivot.rotation.x = this.smoothLeanPitch;
    this.bodyPivot.rotation.z = this.smoothBankRoll;

    // Articulated Stride, Torso Counter-Twist, Head Anticipation & Coat Flow
    if (effectiveSpeed > 0.15) {
      this.walkPhase += dt * (4.8 + effectiveSpeed * 1.48);
      const s = Math.sin(this.walkPhase);
      const absS = Math.abs(s);

      this.bodyPivot.position.y = absS * (0.075 + normSpeed * 0.035);
      this.upperBody.rotation.y = s * 0.095 * normSpeed;
      this.headGroup.rotation.x = -this.smoothLeanPitch * 0.55;
      this.headGroup.rotation.y = THREE.MathUtils.clamp(this.smoothTurnRate * 0.35, -0.35, 0.35) - this.upperBody.rotation.y * 0.6;
      this.headGroup.rotation.z = -this.smoothBankRoll * 0.35;

      this.leftLeg.rotation.x = s * (0.68 + normSpeed * 0.16);
      this.rightLeg.rotation.x = -s * (0.68 + normSpeed * 0.16);
      this.leftArm.rotation.x = -s * (0.52 + normSpeed * 0.16);
      this.leftArm.rotation.z = -0.06 - normSpeed * 0.05;
      this.rightArm.rotation.x = s * 0.22 - 0.16;
      this.rightArm.rotation.z = 0.05 + normSpeed * 0.04;

      this.lanternSwing = THREE.MathUtils.lerp(this.lanternSwing, -0.24 + s * 0.12, Math.min(1, dt * 10));

      const half = Math.floor(this.walkPhase / Math.PI);
      if (half !== this.lastStepHalf) {
        this.lastStepHalf = half;
        this.spawnDust(this.root.position.x, this.root.position.y, this.root.position.z, normSpeed);
        if (onStep) onStep(normSpeed);
      }
    } else {
      const breathe = Math.sin(time * 2.1);
      this.bodyPivot.position.y = breathe * 0.022;
      this.upperBody.rotation.y = THREE.MathUtils.lerp(this.upperBody.rotation.y, Math.sin(time * 0.9) * 0.025, Math.min(1, dt * 6));
      this.headGroup.rotation.x = THREE.MathUtils.lerp(this.headGroup.rotation.x, breathe * 0.035, Math.min(1, dt * 8));
      this.headGroup.rotation.y = THREE.MathUtils.lerp(this.headGroup.rotation.y, Math.sin(time * 0.7) * 0.06, Math.min(1, dt * 6));
      this.headGroup.rotation.z = THREE.MathUtils.lerp(this.headGroup.rotation.z, 0, Math.min(1, dt * 8));

      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 0, Math.min(1, dt * 10));
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0, Math.min(1, dt * 10));
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, 0, Math.min(1, dt * 8));
      this.leftArm.rotation.z = THREE.MathUtils.lerp(this.leftArm.rotation.z, -0.04, Math.min(1, dt * 8));
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, Math.sin(time * 1.5) * 0.035 - 0.05, Math.min(1, dt * 8));
      this.rightArm.rotation.z = THREE.MathUtils.lerp(this.rightArm.rotation.z, 0.04, Math.min(1, dt * 8));
      this.lanternSwing = THREE.MathUtils.lerp(this.lanternSwing, Math.sin(time * 2.2) * 0.06, Math.min(1, dt * 6));
    }

    // Dynamic Split Coat Tail Trail Flare
    const coatFlare = 0.08 + normSpeed * 0.28;
    for (let i = 0; i < this.backCoatPanels.length; i++) {
      const panel = this.backCoatPanels[i];
      const flutter = Math.sin(time * (4.5 + normSpeed * 4.0) + i * 1.8) * (0.025 + normSpeed * 0.04);
      panel.rotation.x = THREE.MathUtils.lerp(panel.rotation.x, coatFlare + flutter, Math.min(1, dt * 10));
    }

    // Bioluminescent Neural Core, Visor & Astrolabe Velocity Intensification
    const pulse = 0.5 + 0.5 * Math.sin(time * (3.2 + normSpeed * 4.5));
    this.neuralCyanMat.emissiveIntensity = 1.25 + normSpeed * 1.45 + pulse * 0.28;
    this.neuralVioletMat.emissiveIntensity = 1.05 + normSpeed * 1.15 + (1 - pulse) * 0.22;
    this.visorMat.emissiveIntensity = 1.3 + normSpeed * 1.55 + pulse * 0.22;

    this.chestCoreRing.rotation.z += dt * (1.2 + normSpeed * 5.2);
    this.chestCoreCrystal.rotation.y = time * (1.1 + normSpeed * 2.4);

    // Holographic Astrolabe Gyroscope Animation
    this.lanternPivot.rotation.x = this.lanternSwing;
    this.lanternPivot.rotation.z = THREE.MathUtils.clamp(this.smoothTurnRate * 0.35, -0.35, 0.35);
    this.astroRingA.rotation.y = time * (1.6 + normSpeed * 2.4);
    this.astroRingA.rotation.x = Math.sin(time * 1.4) * 0.45;
    this.astroRingB.rotation.z = -time * (2.2 + normSpeed * 3.2);
    this.lanternOrb.rotation.y = -time * 1.8;

    const beaconPulse = 1 + Math.sin(time * 7.5) * 0.08 + normSpeed * 0.32;
    this.lanternLight.intensity = 3.8 * beaconPulse;
    this.lanternOrbMat.emissiveIntensity = 1.75 * beaconPulse;
    this.lanternHalo.scale.setScalar(0.68 + normSpeed * 0.26 + Math.sin(time * 5.0) * 0.05);

    // Contact Shadow & Kinetic Foot Ring Response
    const bobScale = 1 - Math.min(0.16, this.bodyPivot.position.y * 1.2);
    this.contactShadow.scale.setScalar(bobScale);
    this.baseHalo.scale.setScalar(0.95 + normSpeed * 0.22 + pulse * 0.04);
    this.baseHaloMat.opacity = 0.14 + normSpeed * 0.24 + pulse * 0.05;

    // Luminous Holographic Ribbon Scarf Verlet/Spring Trail Simulation
    const backDirX = -Math.sin(this.angle);
    const backDirZ = -Math.cos(this.angle);
    this._anchor.set(
      this.root.position.x + backDirX * 0.19,
      this.root.position.y + 1.39 + this.bodyPivot.position.y,
      this.root.position.z + backDirZ * 0.19
    );
    this.scarfNodes[0].copy(this._anchor);

    const segLen = 0.115 + normSpeed * 0.065;
    const followRate = Math.min(1, dt * (13 + normSpeed * 7));
    const sideDirX = Math.cos(this.angle);
    const sideDirZ = -Math.sin(this.angle);

    for (let i = 1; i < this.scarfCount; i++) {
      const prev = this.scarfNodes[i - 1];
      const cur = this.scarfNodes[i];
      const waveAmp = (0.022 + normSpeed * 0.028) * (i / this.scarfCount);
      const wave = Math.sin(time * (4.6 + normSpeed * 3.8) - i * 0.55) * waveAmp;
      const liftY = -0.026 * (1 - normSpeed * 0.65) + Math.cos(time * 5.2 - i * 0.45) * 0.011;

      const tx = prev.x + backDirX * segLen + sideDirX * wave;
      const tz = prev.z + backDirZ * segLen + sideDirZ * wave;
      const ty = Math.max(this.root.position.y + 0.18, prev.y + liftY);

      cur.x = THREE.MathUtils.lerp(cur.x, tx, followRate);
      cur.z = THREE.MathUtils.lerp(cur.z, tz, followRate);
      cur.y = THREE.MathUtils.lerp(cur.y, ty, Math.min(1, dt * 13));
    }

    // Tangent-aligned smooth ribbon mesh vertices (never twists on sharp turns!)
    const posAttr = this.scarfMesh.geometry.getAttribute('position');
    for (let i = 0; i < this.scarfCount; i++) {
      const n = this.scarfNodes[i];
      if (i === 0) {
        this._tangent.subVectors(this.scarfNodes[1], n);
      } else if (i === this.scarfCount - 1) {
        this._tangent.subVectors(n, this.scarfNodes[i - 1]);
      } else {
        this._tangent.subVectors(this.scarfNodes[i + 1], this.scarfNodes[i - 1]);
      }
      if (this._tangent.lengthSq() < 1e-6) {
        this._side.set(sideDirX, 0, sideDirZ);
      } else {
        this._tangent.normalize();
        this._side.crossVectors(this._tangent, this._up);
        if (this._side.lengthSq() < 1e-5) {
          this._side.set(sideDirX, 0, sideDirZ);
        } else {
          this._side.normalize();
        }
      }
      const taper = 1 - i / (this.scarfCount * 1.08);
      const halfW = (0.145 + normSpeed * 0.04) * taper;
      posAttr.setXYZ(i * 2, n.x - this._side.x * halfW, n.y, n.z - this._side.z * halfW);
      posAttr.setXYZ(i * 2 + 1, n.x + this._side.x * halfW, n.y, n.z + this._side.z * halfW);
    }
    posAttr.needsUpdate = true;

    this.scarfMat.uniforms.uTime.value = time;
    this.scarfMat.uniforms.uSpeed.value = normSpeed;

    // Update Pooled Luminous Step Motes (Zero allocations, zero material disposal)
    for (let i = 0; i < this._dustPoolSize; i++) {
      const p = this.dustPuffs[i];
      if (!p.active) continue;
      p.life -= dt * 1.85;
      if (p.life <= 0) {
        p.active = false;
        p.life = 0;
        p.sprite.visible = false;
        continue;
      }
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      const sc = p.initScale + (1 - p.life) * 0.28;
      p.sprite.scale.set(sc, sc, 1);
      p.mat.opacity = p.life * 0.36;
    }
  }

  dispose() {
    this.dustPuffs.length = 0;
    this.scene.remove(this.root);
    this.scene.remove(this.scarfMesh);
    this.scene.remove(this.dustGroup);
    for (const g of this._ownedGeometries) g.dispose();
    for (const m of this._ownedMaterials) m.dispose();
    for (const t of this._ownedTextures) t.dispose();
    this._ownedGeometries.length = 0;
    this._ownedMaterials.length = 0;
    this._ownedTextures.length = 0;
  }
}
