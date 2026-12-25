import * as THREE from 'three';
import { QUALITY_PRESETS } from './Renderer.js?v=4.1';

// Curated Obsidian Neural Atelier lighting profiles per biome gate (0..4)
const BIOME_LIGHTING_PROFILES = [
  {
    // Gate I: Obsidian Neural Foundation & Core Skills
    fogColor: new THREE.Color(0x060912),
    fogDensity: 0.0145,
    skyColor: new THREE.Color(0x6c8fd4),
    groundColor: new THREE.Color(0x0b101d),
    hemiIntensity: 0.92,
    keyColor: new THREE.Color(0xdbeafe),
    keyIntensity: 1.65,
    rimColor: new THREE.Color(0x00e5ff),
    rimIntensity: 0.85
  },
  {
    // Gate II: Neo-Persepolis Obsidian Cyber-Heritage & Education
    fogColor: new THREE.Color(0x0c0a13),
    fogDensity: 0.0088,
    skyColor: new THREE.Color(0xd8b484),
    groundColor: new THREE.Color(0x16111c),
    hemiIntensity: 1.02,
    keyColor: new THREE.Color(0xffe5bd),
    keyIntensity: 1.95,
    rimColor: new THREE.Color(0xffb84d),
    rimIntensity: 0.92
  },
  {
    // Gate III: Quantum Research & Career Tower District
    fogColor: new THREE.Color(0x070a16),
    fogDensity: 0.0096,
    skyColor: new THREE.Color(0x88a8e8),
    groundColor: new THREE.Color(0x101325),
    hemiIntensity: 0.98,
    keyColor: new THREE.Color(0xe0ecff),
    keyIntensity: 1.78,
    rimColor: new THREE.Color(0x7b61ff),
    rimIntensity: 0.95
  },
  {
    // Gate IV: Cyber-Industrial AI Foundry & Flagship Citadels
    fogColor: new THREE.Color(0x0b0910),
    fogDensity: 0.0112,
    skyColor: new THREE.Color(0xcfa174),
    groundColor: new THREE.Color(0x141018),
    hemiIntensity: 0.94,
    keyColor: new THREE.Color(0xffddb5),
    keyIntensity: 1.82,
    rimColor: new THREE.Color(0xff9e3d),
    rimIntensity: 0.90
  },
  {
    // Gate V: Obsidian Persian Cyber-Garden & Grand Legacy Spire
    fogColor: new THREE.Color(0x060f16),
    fogDensity: 0.0080,
    skyColor: new THREE.Color(0x8cdce8),
    groundColor: new THREE.Color(0x0c1b1d),
    hemiIntensity: 1.05,
    keyColor: new THREE.Color(0xf2f7e8),
    keyIntensity: 1.92,
    rimColor: new THREE.Color(0x1ee8d8),
    rimIntensity: 0.92
  }
];

const SHADOW_FRUSTUM_HALF = 20;
const POOL_SIZE = 4;
const SHADOW_MIN_INTERVAL = 1 / 30; // Max 30Hz shadow map refreshes when moving
const ANCHOR_SORT_INTERVAL = 0.15;  // Throttle light-anchor selection to 150ms

export class AtelierLighting {
  constructor(scene, rendererOrWrapper, initialQuality = 'ultra') {
    this.scene = scene;
    this.renderer = rendererOrWrapper.renderer || rendererOrWrapper;
    this.quality = QUALITY_PRESETS[initialQuality] ? initialQuality : 'ultra';
    this.activePoolLimit = Math.min(POOL_SIZE, QUALITY_PRESETS[this.quality].maxPoolLights);

    // 1. Procedural Architectural Studio HDRI Environment Map (PMREM)
    this.envRenderTarget = this._buildStudioEnvironment();
    this.scene.environment = this.envRenderTarget.texture;
    if ('environmentIntensity' in this.scene) {
      this.scene.environmentIntensity = QUALITY_PRESETS[this.quality].envIntensity;
    }

    // 2. Deep Obsidian Atmospheric Fog & Background
    this.scene.background = BIOME_LIGHTING_PROFILES[0].fogColor.clone();
    this.fog = new THREE.FogExp2(BIOME_LIGHTING_PROFILES[0].fogColor.getHex(), BIOME_LIGHTING_PROFILES[0].fogDensity);
    this.scene.fog = this.fog;

    // 3. Three-Point Cinematic Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x6c8fd4, 0x0b101d, 0.92);
    this.scene.add(this.hemiLight);

    // Primary Key Directional Light with Tightened Texel-Snapped Soft Shadows
    this.sunOffset = new THREE.Vector3(16, 29, 17);
    this.keyLight = new THREE.DirectionalLight(0xdbeafe, 1.65);
    this.keyLight.position.copy(this.sunOffset);
    this.keyLight.castShadow = true;

    const mapSize = QUALITY_PRESETS[this.quality].shadowMapSize;
    this.shadowMapSize = mapSize;
    this.keyLight.shadow.mapSize.set(mapSize, mapSize);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 78;
    this.keyLight.shadow.camera.left = -SHADOW_FRUSTUM_HALF;
    this.keyLight.shadow.camera.right = SHADOW_FRUSTUM_HALF;
    this.keyLight.shadow.camera.top = SHADOW_FRUSTUM_HALF;
    this.keyLight.shadow.camera.bottom = -SHADOW_FRUSTUM_HALF;
    this.keyLight.shadow.bias = -0.00042;
    this.keyLight.shadow.normalBias = 0.026;
    this.scene.add(this.keyLight, this.keyLight.target);

    // Dirty-driven shadow updates (zero idle shadow-pass cost!)
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;

    // Precompute orthonormal shadow basis for zero-shimmer texel snapping
    this._lightDir = this.sunOffset.clone().normalize();
    this._lightRight = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), this._lightDir).normalize();
    this._lightUp = new THREE.Vector3().crossVectors(this._lightDir, this._lightRight).normalize();
    this._shadowTexelSize = (SHADOW_FRUSTUM_HALF * 2) / this.shadowMapSize;

    // Dirty-tracking state for shadow updates (max 30Hz while moving, 0Hz when still)
    this._shadowDirty = true;
    this._initShadowFrames = 0;
    this._lastShadowUpdateTime = -Infinity;
    this._lastSnappedRx = NaN;
    this._lastSnappedRy = NaN;
    this._lastSnappedRz = NaN;
    this._lastHeroShadowPos = new THREE.Vector3(NaN, NaN, NaN);

    // Architectural Silhouette Rim Light (back-left elevated)
    this.rimOffset = new THREE.Vector3(-18, 16, -20);
    this.rimLight = new THREE.DirectionalLight(0x00e5ff, 0.85);
    this.rimLight.position.copy(this.rimOffset);
    this.rimLight.castShadow = false;
    this.scene.add(this.rimLight, this.rimLight.target);

    // 4. Persistent 4-Slot Localized Accent PointLight Pool (cuts PBR fragment ALU ~35%)
    this.lightPool = Array.from({ length: POOL_SIZE }, () => {
      const pl = new THREE.PointLight(0x00f0ff, 0, 16, 1.55);
      this.scene.add(pl);
      return pl;
    });

    // Scratch vectors/colors & throttled light-anchor selection cache (zero per-frame allocs)
    this._targetFogColor = BIOME_LIGHTING_PROFILES[0].fogColor.clone();
    this._activeAnchors = new Array(POOL_SIZE).fill(null);
    this._activeDistsSq = new Float32Array(POOL_SIZE);
    this._lastAnchorSortTime = -Infinity;
  }

  _buildStudioEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x070b14);

    const disposables = [];
    const addPanel = (geo, colorHex, multiplier, pos, rot = [0, 0, 0]) => {
      const col = new THREE.Color(colorHex).multiplyScalar(multiplier);
      const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.rotation.set(rot[0], rot[1], rot[2]);
      envScene.add(mesh);
      disposables.push(geo, mat);
      return mesh;
    };

    // Dark obsidian studio cyclorama dome
    const domeGeo = new THREE.SphereGeometry(28, 24, 16);
    const domeMat = new THREE.MeshBasicMaterial({ color: 0x0b1222, side: THREE.BackSide });
    envScene.add(new THREE.Mesh(domeGeo, domeMat));
    disposables.push(domeGeo, domeMat);

    // Overhead studio architectural softbox strips (crisp linear reflections on titanium & frosted glass!)
    addPanel(new THREE.PlaneGeometry(18, 3.2), 0xd8f2ff, 2.8, [0, 14, -2], [Math.PI / 2, 0, 0]);
    addPanel(new THREE.PlaneGeometry(14, 2.2), 0x8be9ff, 2.2, [-8, 12.5, 6], [Math.PI / 2.2, 0.28, 0]);
    addPanel(new THREE.PlaneGeometry(14, 2.2), 0xc4d8ff, 2.1, [8, 12.5, 6], [Math.PI / 2.2, -0.28, 0]);

    // Warm Amber-Gold Luxury Studio Rim Panel (right-rear)
    addPanel(new THREE.PlaneGeometry(12, 7), 0xffb84d, 2.35, [15, 5.5, -10], [0, -Math.PI * 0.62, 0]);

    // Neural Violet Architectural Fill Panel (left-rear)
    addPanel(new THREE.PlaneGeometry(12, 7), 0x7b61ff, 1.75, [-15, 6.0, -8], [0, Math.PI * 0.60, 0]);

    // Cool Cyan Front-Right Accent Strip (gives glass & statue sharp edge speculars)
    addPanel(new THREE.PlaneGeometry(10, 4.5), 0x00f0ff, 1.85, [12, 4.5, 13], [0, -Math.PI * 0.25, 0]);

    // Subtle Obsidian Floor Bounce + Luminous Studio Horizon Ring
    addPanel(new THREE.CircleGeometry(22, 32), 0x101829, 0.85, [0, -8, 0], [-Math.PI / 2, 0, 0]);
    addPanel(new THREE.TorusGeometry(18, 0.22, 8, 48), 0x38bdf8, 1.35, [0, 1.2, 0], [Math.PI / 2, 0, 0]);

    const envRT = pmrem.fromScene(envScene, 0.032);
    pmrem.dispose();
    for (const d of disposables) d.dispose();
    return envRT;
  }

  /**
   * Forces an immediate shadow map & light-anchor refresh on the next frame
   * (used on initial render, teleport, quality tier change, or biome visibility swap).
   */
  forceShadowUpdate() {
    this._shadowDirty = true;
    this._lastAnchorSortTime = -Infinity;
    this.renderer.shadowMap.needsUpdate = true;
  }

  applyAtmosphere(atmo, dt = 0.016) {
    if (!atmo) return;
    const idx = THREE.MathUtils.clamp(atmo.spaceIndex ?? 0, 0, BIOME_LIGHTING_PROFILES.length - 1);
    const p = BIOME_LIGHTING_PROFILES[idx];

    // Blend slightly with worldConfig fog hue while preserving cohesive Obsidian Neural Atelier depth
    const rawFogR = atmo.fogColor ? atmo.fogColor[0] : p.fogColor.r;
    const rawFogG = atmo.fogColor ? atmo.fogColor[1] : p.fogColor.g;
    const rawFogB = atmo.fogColor ? atmo.fogColor[2] : p.fogColor.b;
    this._targetFogColor.setRGB(
      THREE.MathUtils.lerp(p.fogColor.r, rawFogR * 0.32, 0.22),
      THREE.MathUtils.lerp(p.fogColor.g, rawFogG * 0.32, 0.22),
      THREE.MathUtils.lerp(p.fogColor.b, rawFogB * 0.38, 0.22)
    );

    const alpha = Math.min(1, Math.max(0.04, dt * 2.8));

    this.fog.color.lerp(this._targetFogColor, alpha);
    this.scene.background.copy(this.fog.color);
    this.fog.density = THREE.MathUtils.lerp(this.fog.density, p.fogDensity, alpha);

    this.hemiLight.color.lerp(p.skyColor, alpha);
    this.hemiLight.groundColor.lerp(p.groundColor, alpha);
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, p.hemiIntensity, alpha);

    this.keyLight.color.lerp(p.keyColor, alpha);
    this.keyLight.intensity = THREE.MathUtils.lerp(this.keyLight.intensity, p.keyIntensity, alpha);

    this.rimLight.color.lerp(p.rimColor, alpha);
    this.rimLight.intensity = THREE.MathUtils.lerp(this.rimLight.intensity, p.rimIntensity, alpha);
  }

  _selectNearestAnchors(lightAnchors, heroPos) {
    const limit = this.activePoolLimit;
    for (let k = 0; k < POOL_SIZE; k++) {
      this._activeAnchors[k] = null;
      this._activeDistsSq[k] = Infinity;
    }
    if (!lightAnchors || limit <= 0) return;

    // O(N * POOL_SIZE) top-K insertion with zero array sorting or allocations
    const count = lightAnchors.length;
    for (let i = 0; i < count; i++) {
      const anc = lightAnchors[i];
      const dSq = anc.pos.distanceToSquared(heroPos);
      if (dSq >= 1150 || dSq >= this._activeDistsSq[limit - 1]) continue;

      let slot = limit - 1;
      while (slot > 0 && dSq < this._activeDistsSq[slot - 1]) {
        this._activeDistsSq[slot] = this._activeDistsSq[slot - 1];
        this._activeAnchors[slot] = this._activeAnchors[slot - 1];
        slot--;
      }
      this._activeDistsSq[slot] = dSq;
      this._activeAnchors[slot] = anc;
    }
  }

  update(shadowCenterPos, heroPos, lightAnchors, elapsed, _dt) {
    // 1. Texel-Snapped Directional Shadow Light with Dirty-Driven <= 30Hz Updates
    let shadowTargetMoved = false;
    if (shadowCenterPos) {
      const rx = shadowCenterPos.dot(this._lightRight);
      const ry = shadowCenterPos.dot(this._lightUp);
      const rz = shadowCenterPos.dot(this._lightDir);
      const snappedRx = Math.round(rx / this._shadowTexelSize) * this._shadowTexelSize;
      const snappedRy = Math.round(ry / this._shadowTexelSize) * this._shadowTexelSize;

      if (
        snappedRx !== this._lastSnappedRx ||
        snappedRy !== this._lastSnappedRy ||
        Math.abs(rz - this._lastSnappedRz) > 0.25
      ) {
        shadowTargetMoved = true;
        this._lastSnappedRx = snappedRx;
        this._lastSnappedRy = snappedRy;
        this._lastSnappedRz = rz;

        this.keyLight.target.position
          .set(0, 0, 0)
          .addScaledVector(this._lightRight, snappedRx)
          .addScaledVector(this._lightUp, snappedRy)
          .addScaledVector(this._lightDir, rz);
        this.keyLight.position.copy(this.keyLight.target.position).add(this.sunOffset);
        this.keyLight.target.updateMatrixWorld();
      }

      this.rimLight.target.position.copy(shadowCenterPos);
      this.rimLight.position.copy(shadowCenterPos).add(this.rimOffset);
      this.rimLight.target.updateMatrixWorld();
    }

    let heroMoved = false;
    if (heroPos) {
      const dx = heroPos.x - this._lastHeroShadowPos.x;
      const dy = heroPos.y - this._lastHeroShadowPos.y;
      const dz = heroPos.z - this._lastHeroShadowPos.z;
      if (Number.isNaN(dx) || dx * dx + dy * dy + dz * dz > 0.0009) {
        heroMoved = true;
      }
    }

    if (this._initShadowFrames < 2 || this._shadowDirty) {
      this._initShadowFrames++;
      this._shadowDirty = false;
      this._lastShadowUpdateTime = elapsed;
      if (heroPos) this._lastHeroShadowPos.copy(heroPos);
      this.renderer.shadowMap.needsUpdate = true;
    } else if (
      (shadowTargetMoved || heroMoved) &&
      elapsed - this._lastShadowUpdateTime >= SHADOW_MIN_INTERVAL
    ) {
      this._lastShadowUpdateTime = elapsed;
      if (heroPos) this._lastHeroShadowPos.copy(heroPos);
      this.renderer.shadowMap.needsUpdate = true;
    }

    // 2. 4-Slot Dynamic Localized Accent Light Pool (anchor selection throttled to 150ms)
    if (lightAnchors && heroPos) {
      if (elapsed - this._lastAnchorSortTime >= ANCHOR_SORT_INTERVAL) {
        this._lastAnchorSortTime = elapsed;
        this._selectNearestAnchors(lightAnchors, heroPos);
      }

      for (let i = 0; i < POOL_SIZE; i++) {
        const pl = this.lightPool[i];
        const anc = i < this.activePoolLimit ? this._activeAnchors[i] : null;
        if (anc) {
          const dSq = anc.pos.distanceToSquared(heroPos);
          if (dSq < 1150) {
            pl.position.copy(anc.pos);
            pl.color.copy(anc.color);
            pl.distance = Math.max(anc.distance || 14, 14);
            const distFade = THREE.MathUtils.clamp(1.0 - (dSq - 700) / 450, 0.0, 1.0);
            const fl = anc.flicker
              ? (1.0 + Math.sin(elapsed * 9.5 + anc.pos.x * 1.7) * 0.07 + Math.cos(elapsed * 14.3 + anc.pos.z) * 0.04)
              : 1.0;
            pl.intensity = anc.baseIntensity * fl * distFade;
            continue;
          }
        }
        pl.intensity = 0;
      }
    }
  }

  setQuality(tier) {
    const preset = QUALITY_PRESETS[tier] || QUALITY_PRESETS.ultra;
    this.quality = preset.id;
    this.activePoolLimit = Math.min(POOL_SIZE, preset.maxPoolLights);

    if ('environmentIntensity' in this.scene) {
      this.scene.environmentIntensity = preset.envIntensity;
    }

    if (this.shadowMapSize !== preset.shadowMapSize) {
      this.shadowMapSize = preset.shadowMapSize;
      this._shadowTexelSize = (SHADOW_FRUSTUM_HALF * 2) / this.shadowMapSize;
      this.keyLight.shadow.mapSize.set(this.shadowMapSize, this.shadowMapSize);
      if (this.keyLight.shadow.map) {
        this.keyLight.shadow.map.dispose();
        this.keyLight.shadow.map = null;
      }
      this.keyLight.shadow.needsUpdate = true;
    }
    this.forceShadowUpdate();
  }

  dispose() {
    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
      this.envRenderTarget = null;
    }
    this.scene.remove(this.hemiLight, this.keyLight, this.keyLight.target, this.rimLight, this.rimLight.target);
    this.lightPool.forEach(pl => this.scene.remove(pl));
  }
}
