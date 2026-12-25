import * as THREE from 'three';

import { SPACES, POINTS_OF_INTEREST } from './worldConfig.js?v=4.1';
import { WorldNavigator } from './navigation.js?v=4.1';
import { WorldMinimap } from './minimap.js?v=4.1';
import { HUD } from './ui/HUD.js?v=4.1';

import { AtelierRenderer } from './graphics/Renderer.js?v=4.1';
import { AtelierLighting } from './graphics/Lighting.js?v=4.1';
import { createSharedAtelierResources, ATELIER_PALETTE } from './graphics/Materials.js?v=4.1';
import { createAmbientDataMotes, createShockwaveRing } from './graphics/Shaders.js?v=4.1';
import { AtelierPostProcessing } from './graphics/PostProcessing.js?v=4.1';

import { HeroCharacter } from './character.js?v=4.1';
import { SoundEngine } from './audio.js?v=4.1';

import { buildSpace1Cave } from './spaces/space1_cave.js?v=4.1';
import { buildSpace2AncientIran } from './spaces/space2_iran.js?v=4.1';
import { buildSpace3Academia } from './spaces/space3_academia.js?v=4.1';
import { buildSpace4Industrial } from './spaces/space4_industrial.js?v=4.1';
import { buildSpace5PersianGarden } from './spaces/space5_garden.js?v=4.1';

// === Core DOM References ===
const canvas = document.getElementById('game-canvas');
const touchJoyEl = document.getElementById('touch-joystick');
const touchKnobEl = document.getElementById('touch-knob');
const minimapCanvas = document.getElementById('minimap-canvas');
const radarGate = document.getElementById('radar-gate');
const radarProgress = document.getElementById('radar-progress');
const radarTooltip = document.getElementById('radar-tooltip');
const oobeIntroEl = document.getElementById('oobe-intro');
let oobeHideTimer = 0;

// === Immutable Realm Spawn Table & Gate Accent Palette ===
const INITIAL_SPAWN = { x: 1.55, y: 0.0, z: 30.8, lookX: 0.0, lookZ: 27.5 };
const REALM_SPAWNS = [
  { x: 0.0, z: 32.0, y: 0.0, lz: 27.5 },
  { x: 0.0, z: 2.2, y: 1.8, lz: -14.0 },
  { x: 0.0, z: -39.5, y: 2.4, lz: -51.5 },
  { x: 0.0, z: -80.5, y: 1.5, lz: -95.5 },
  { x: 0.0, z: -128.5, y: 2.0, lz: -150.5 }
];
const GATE_ACCENT_COLORS = [
  ATELIER_PALETTE.cyan,
  ATELIER_PALETTE.amber,
  ATELIER_PALETTE.violet,
  ATELIER_PALETTE.amber,
  ATELIER_PALETTE.cyan
];

// === Critically Damped Spring Helper (SmoothDamp) ===
function smoothDampScalar(current, target, state, smoothTime, dt, maxSpeed = Infinity) {
  const st = Math.max(0.0001, smoothTime);
  const omega = 2.0 / st;
  const x = omega * dt;
  const exp = 1.0 / (1.0 + x + 0.48 * x * x + 0.235 * x * x * x);
  let change = current - target;
  const maxChange = maxSpeed * st;
  change = THREE.MathUtils.clamp(change, -maxChange, maxChange);
  const adjustedTarget = current - change;
  const temp = (state.v + omega * change) * dt;
  state.v = (state.v - omega * temp) * exp;
  let output = adjustedTarget + (change + temp) * exp;
  if ((target - current > 0) === (output > target)) {
    output = target;
    state.v = dt > 0.0001 ? (output - target) / dt : 0;
  }
  return output;
}

const _sdState = { v: 0 };
function smoothDampVec3(current, target, velVec, smoothTime, dt) {
  _sdState.v = velVec.x;
  current.x = smoothDampScalar(current.x, target.x, _sdState, smoothTime, dt);
  velVec.x = _sdState.v;

  _sdState.v = velVec.y;
  current.y = smoothDampScalar(current.y, target.y, _sdState, smoothTime, dt);
  velVec.y = _sdState.v;

  _sdState.v = velVec.z;
  current.z = smoothDampScalar(current.z, target.z, _sdState, smoothTime, dt);
  velVec.z = _sdState.v;
}

// === Audio Engine (Strict User-Gesture Guarded — Zero Autoplay Warnings) ===
const sound = new SoundEngine();

function hasBrowserUserActivation() {
  const ua = typeof window !== 'undefined' && window.navigator ? window.navigator.userActivation : null;
  if (ua) return Boolean(ua.isActive || ua.hasBeenActive);
  return true;
}

function hasActiveUserGesture() {
  const ua = typeof window !== 'undefined' && window.navigator ? window.navigator.userActivation : null;
  if (ua) return Boolean(ua.isActive);
  return false;
}

function ensureAudioStart(playEnterTone = false, fromGesture = false) {
  if (!fromGesture || !hasBrowserUserActivation()) return false;
  if (!sound.enabled) {
    const ok = sound.init({ autoUnmute: true, requireGesture: true });
    if (!ok) return false;
    if (hud) hud.setAudioMuted(sound.muted);
    if (playEnterTone && !sound.muted) sound.playUIClick('enter');
  } else if (!sound.muted && sound.ctx && sound.ctx.state === 'suspended') {
    sound.ctx.resume().catch(() => {});
  }
  return sound.enabled;
}

// === State Declarations ===
let currentQuality = 'ultra';
let activeSpaceIdx = 0;
let lastHudSpaceIdx = -1;
let activeSpaceObj = SPACES[0];
let activePoiId = null;
let lastNearestPoi = null;
let smoothRayHeight = INITIAL_SPAWN.y;
let controlsHintHidden = false;
let rafId = 0;
let disposed = false;

// FPS Smoothing Telemetry
let fpsAccumulator = 0;
let fpsFrames = 0;
let smoothedFps = 60;

// === HUD Controller ===
const hud = new HUD({
  onGateSelect: gateIdx => {
    ensureAudioStart(false, true);
    const sp = REALM_SPAWNS[Number(gateIdx)];
    if (sp) teleportHero(sp.x, sp.z, sp.y, sp.x, sp.lz);
  },
  onStationSelect: marker => {
    ensureAudioStart(false, true);
    teleportToMarker(marker);
  },
  onQualityChange: tier => {
    ensureAudioStart(false, true);
    applyQuality(tier);
  },
  onLanguageChange: lang => {
    ensureAudioStart(false, true);
    applyLanguage(lang);
  },
  onAudioToggle: () => {
    if (!hasBrowserUserActivation()) return sound.muted;
    const muted = sound.toggleMute();
    hud.setAudioMuted(muted);
    if (!muted) sound.playUIClick('toggle');
    return muted;
  },
  onIntroComplete: () => {
    // Only start AudioContext if triggered directly by a live user gesture (never on timer auto-finish!)
    if (hasActiveUserGesture()) {
      ensureAudioStart(false, true);
    }
    if (sound.enabled && !sound.muted) sound.playUIClick('enter');
    // Remove #oobe-intro from layout/compositor (display:none) once fade transition finishes
    if (oobeIntroEl) {
      const finalizeHide = () => {
        if (oobeIntroEl.classList.contains('hidden')) {
          oobeIntroEl.classList.add('oobe-gone');
        }
        if (oobeHideTimer) {
          clearTimeout(oobeHideTimer);
          oobeHideTimer = 0;
        }
      };
      oobeIntroEl.addEventListener('transitionend', e => {
        if (e.target === oobeIntroEl && e.propertyName === 'opacity') finalizeHide();
      }, { once: true });
      oobeHideTimer = window.setTimeout(finalizeHide, 1050);
    }
    // Fire a welcoming neural pulse beneath the hero on entering the Atelier
    shared.triggerPulse(hero.root.position, ATELIER_PALETTE.cyan);
    triggerShockwave(hero.root.position.x, hero.root.position.y, hero.root.position.z, ATELIER_PALETTE.cyan);
  },
  onUiClick: () => {
    ensureAudioStart(false, true);
    if (sound.enabled && !sound.muted) {
      sound.playUIClick('click');
    }
  }
});
hud.setAudioMuted(true);
hud.setPreloaderProgress(0.12, 'Initializing Obsidian Neural renderer...', 'در حال راه‌اندازی موتور گرافیکی...');

// === Decoupled AAA Graphics Pipeline ===
const atelierRenderer = new AtelierRenderer(canvas, currentQuality);
const renderer = atelierRenderer.renderer;

const scene = new THREE.Scene();
const lighting = new AtelierLighting(scene, renderer, currentQuality);
const shared = createSharedAtelierResources(renderer, currentQuality);

hud.setPreloaderProgress(0.32, 'Synthesizing Studio HDRI & neural shaders...', 'در حال ساخت نورپردازی استودیویی و شیدرها...');

// Cinematic 3/4 Perspective Camera
const BASE_FOV = 26.0;
const SPRINT_FOV = 28.5;
const POI_FOV_DELTA = -1.25;
const camera = new THREE.PerspectiveCamera(BASE_FOV, window.innerWidth / window.innerHeight, 0.5, 115);
const baseCamOffset = new THREE.Vector3(6.2, 16.5, 19.5);
const camTarget = new THREE.Vector3(0.0, 3.05, 27.6);
const camTargetVel = new THREE.Vector3();
const camPosVel = new THREE.Vector3();
const fovSpringState = { v: 0 };
let poiFocusBlend = 0;

// Heroic Gate I Flag-Bearer Monument Framing during Intro
camera.position.set(1.8, 5.15, 36.4);
camera.lookAt(camTarget);

const postProcessing = new AtelierPostProcessing(atelierRenderer, scene, camera, currentQuality);

// Ambient GPU Curl-Noise Data Motes
const ambientMotes = createAmbientDataMotes(260, { x: 44, y: 14, z: 48 });
scene.add(ambientMotes.points);

// Reusable Fresnel Shockwave Ring Pool (for POI Discovery & Teleportation)
const shockwavePool = [
  createShockwaveRing(ATELIER_PALETTE.cyan, 6.8),
  createShockwaveRing(ATELIER_PALETTE.violet, 6.8),
  createShockwaveRing(ATELIER_PALETTE.amber, 6.8)
];
shockwavePool.forEach(ring => scene.add(ring.mesh));
let shockwaveCursor = 0;

function triggerShockwave(x, y, z, colorHex = ATELIER_PALETTE.cyan) {
  const ring = shockwavePool[shockwaveCursor];
  shockwaveCursor = (shockwaveCursor + 1) % shockwavePool.length;
  ring.trigger(x, y, z, colorHex);
}

// === Build Immutable World Navigator & 5 Architectural Biomes ===
const navigator = new WorldNavigator();

hud.setPreloaderProgress(0.48, 'Sculpting Gate I & II · Foundations & Heritage...', 'در حال ساخت دروازه ۱ و ۲...');
const space1 = buildSpace1Cave(scene, navigator, shared);
const space2 = buildSpace2AncientIran(scene, navigator, shared);

hud.setPreloaderProgress(0.72, 'Sculpting Gate III & IV · Research & Foundry...', 'در حال ساخت دروازه ۳ و ۴...');
const space3 = buildSpace3Academia(scene, navigator, shared);
const space4 = buildSpace4Industrial(scene, navigator, shared);

hud.setPreloaderProgress(0.88, 'Sculpting Gate V · Obsidian Cyber-Garden...', 'در حال ساخت دروازه ۵ و چهارباغ آینده...');
const space5 = buildSpace5PersianGarden(scene, navigator, shared);
const allSpaces = [space1, space2, space3, space4, space5];

// === Biome Visibility & Per-Frame Update Culling Registry ===
const BIOME_CULL_MARGIN = 58;
const biomeEntries = allSpaces.map((space, idx) => {
  const cfg = SPACES[idx];
  const rawBounds = space && Array.isArray(space.boundsZ) && space.boundsZ.length >= 2
    ? space.boundsZ
    : [cfg.zEnd, cfg.zStart];
  const zMin = Math.min(rawBounds[0], rawBounds[1]);
  const zMax = Math.max(rawBounds[0], rawBounds[1]);
  return { space, zMin, zMax, visible: true };
});

function updateBiomeCulling(heroZ) {
  let visibilityChanged = false;
  for (let i = 0; i < biomeEntries.length; i++) {
    const entry = biomeEntries[i];
    const shouldBeVisible = heroZ >= entry.zMin - BIOME_CULL_MARGIN && heroZ <= entry.zMax + BIOME_CULL_MARGIN;
    if (entry.visible !== shouldBeVisible) {
      entry.visible = shouldBeVisible;
      visibilityChanged = true;
    }
    if (entry.space && entry.space.group && entry.space.group.visible !== shouldBeVisible) {
      entry.space.group.visible = shouldBeVisible;
      visibilityChanged = true;
    }
  }
  if (visibilityChanged) {
    lighting.forceShadowUpdate();
  }
}

// Quantized atmosphere cache (eliminates per-frame THREE.Color allocations in navigation.getAtmosphereAt)
let _lastAtmoKey = null;
let _cachedAtmo = null;
function getAtmosphereCached(z) {
  const key = Math.round(z * 4);
  if (key !== _lastAtmoKey || !_cachedAtmo) {
    _lastAtmoKey = key;
    _cachedAtmo = navigator.getAtmosphereAt(key * 0.25);
  }
  return _cachedAtmo;
}

// === Sculpted Obsidian-Titanium Neural Traveler ===
const hero = new HeroCharacter(scene, shared.particleTex, shared);
hero.root.position.set(INITIAL_SPAWN.x, INITIAL_SPAWN.y, INITIAL_SPAWN.z);
hero.angle = Math.atan2(INITIAL_SPAWN.lookX - INITIAL_SPAWN.x, INITIAL_SPAWN.lookZ - INITIAL_SPAWN.z);
hero.bodyPivot.rotation.y = hero.angle;
hero.scarfNodes.forEach(n => n.set(INITIAL_SPAWN.x, INITIAL_SPAWN.y + 1.38, INITIAL_SPAWN.z));

// === Holographic Ground Cursor Reticle ===
const reticleGroup = new THREE.Group();
const reticleOuterMat = new THREE.MeshBasicMaterial({
  color: ATELIER_PALETTE.cyan,
  transparent: true,
  opacity: 0.78,
  side: THREE.DoubleSide,
  depthWrite: false
});
const reticleOuter = new THREE.Mesh(new THREE.RingGeometry(0.30, 0.36, 32), reticleOuterMat);
reticleOuter.rotation.x = -Math.PI / 2;

const reticleInnerMat = new THREE.MeshBasicMaterial({
  color: ATELIER_PALETTE.amber,
  transparent: true,
  opacity: 0.72,
  side: THREE.DoubleSide,
  depthWrite: false
});
const reticleInner = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.18, 4), reticleInnerMat);
reticleInner.rotation.x = -Math.PI / 2;
reticleInner.position.y = 0.01;

reticleGroup.add(reticleOuter, reticleInner);
reticleGroup.visible = false;
scene.add(reticleGroup);

// === Upgraded Holographic Minimap ===
const minimap = new WorldMinimap(
  minimapCanvas,
  radarGate,
  radarProgress,
  null,
  (marker, shouldTeleport) => {
    ensureAudioStart(false, true);
    if (shouldTeleport) {
      if (sound.enabled && !sound.muted) sound.playUIClick('select');
      teleportToMarker(marker);
    }
  }
);
if (radarTooltip && typeof minimap.setHoverTooltipEl === 'function') {
  minimap.setHoverTooltipEl(radarTooltip);
}

// === Teleportation & Language / Quality Orchestration ===
function syncSpaceImmediate() {
  const atmo = getAtmosphereCached(hero.root.position.z);
  if (!atmo) return;
  activeSpaceIdx = atmo.spaceIndex;
  activeSpaceObj = SPACES[atmo.spaceIndex] || atmo.space;
  lighting.applyAtmosphere(atmo, 1.0);
  lastHudSpaceIdx = activeSpaceIdx;
  hud.setActiveSpace(activeSpaceObj, activeSpaceIdx);
}

function teleportHero(x, z, preferredY = null, lookAtX = null, lookAtZ = null, { silent = false } = {}) {
  const safe = navigator.teleportSafePoint(x, z, preferredY);
  hero.root.position.set(safe.x, safe.y, safe.z);
  hero.scarfNodes.forEach(n => n.set(safe.x, safe.y + 1.38, safe.z));

  if (lookAtX !== null && lookAtZ !== null) {
    hero.angle = Math.atan2(lookAtX - safe.x, lookAtZ - safe.z);
    hero.bodyPivot.rotation.y = hero.angle;
  }

  smoothRayHeight = safe.y;
  input.mouseActive = false;
  reticleGroup.visible = false;

  // Snap camera springs cleanly so cross-gate fast-travel has zero whip
  camTarget.set(safe.x * 0.84, safe.y + 0.95, safe.z - 0.6);
  camTargetVel.set(0, 0, 0);
  camera.position.copy(camTarget).add(baseCamOffset);
  camPosVel.set(0, 0, 0);
  camera.lookAt(camTarget);

  updateBiomeCulling(safe.z);
  syncSpaceImmediate();
  lighting.forceShadowUpdate();

  const accent = GATE_ACCENT_COLORS[activeSpaceIdx] ?? ATELIER_PALETTE.cyan;
  shared.triggerPulse(hero.root.position, accent);
  triggerShockwave(safe.x, safe.y, safe.z, accent);

  if (!silent) {
    sound.playTeleport();
  }
}

function teleportToMarker(marker) {
  if (!marker) return;
  hud.toggleAtlas(false);
  hud.closeExhibitModal();
  const poi = POINTS_OF_INTEREST.find(p => p.id === marker.id);
  const prefY = poi ? poi.y : null;
  const inwardX = Math.abs(marker.x) > 6 ? -Math.sign(marker.x) * 1.65 : 0;
  teleportHero(marker.x + inwardX, marker.z + 2.75, prefY, marker.x, marker.z);
}

function applyLanguage(lang) {
  const normalized = lang === 'FA' ? 'FA' : 'EN';
  allSpaces.forEach(sp => {
    if (sp && typeof sp.setLanguage === 'function') {
      sp.setLanguage(normalized);
    }
  });
  if (typeof minimap.setLanguage === 'function') {
    minimap.setLanguage(normalized);
  }
  hud.setActiveSpace(activeSpaceObj, activeSpaceIdx);
  if (lastNearestPoi) {
    hud.setActivePOI(lastNearestPoi);
  }
}

function applyQuality(tier) {
  const validTier = tier === 'high' || tier === 'performance' ? tier : 'ultra';
  currentQuality = validTier;
  atelierRenderer.setQuality(validTier);
  lighting.setQuality(validTier);
  shared.setQuality(validTier);
  postProcessing.setQuality(validTier);

  const moteRatio = validTier === 'ultra' ? 1.0 : validTier === 'high' ? 0.65 : 0.30;
  ambientMotes.setDensity(moteRatio);
  hud.setQuality(validTier, true);
  return currentQuality;
}

// === Input Handling (100% Preserved WASD/Arrows, Mouse Follow & Touch Joystick) ===
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const rayHit = new THREE.Vector3();

const input = {
  mouseActive: false,
  targetWorld: new THREE.Vector3(INITIAL_SPAWN.x, INITIAL_SPAWN.y, INITIAL_SPAWN.z),
  joyActive: false,
  joyId: null,
  joyOriginX: 0,
  joyOriginY: 0,
  joyX: 0,
  joyY: 0,
  keys: new Set()
};

function updateMouseTarget(clientX, clientY) {
  if (hud.introActive || hud.isModalOpen) {
    reticleGroup.visible = false;
    input.mouseActive = false;
    return;
  }
  pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  groundPlane.constant = -smoothRayHeight;
  raycaster.setFromCamera(pointerNDC, camera);
  if (raycaster.ray.intersectPlane(groundPlane, rayHit)) {
    input.targetWorld.copy(rayHit);
    input.mouseActive = true;
    const gy = navigator.groundHeightAt(rayHit.x, rayHit.z, hero.root.position.y);
    reticleGroup.position.set(rayHit.x, gy + 0.08, rayHit.z);
    reticleGroup.visible = true;
  }
}

function onPointerDown(e) {
  if (e.isTrusted) ensureAudioStart(false, true);
  if (hud.introActive || hud.isModalOpen) return;
  if (e.pointerType === 'touch' || e.pointerType === 'pen') {
    input.joyActive = true;
    input.joyId = e.pointerId;
    input.joyOriginX = e.clientX;
    input.joyOriginY = e.clientY;
    input.joyX = 0;
    input.joyY = 0;
    input.mouseActive = false;
    reticleGroup.visible = false;
    if (touchJoyEl && touchKnobEl) {
      touchJoyEl.style.left = `${e.clientX}px`;
      touchJoyEl.style.top = `${e.clientY}px`;
      touchKnobEl.style.transform = 'translate(0px, 0px)';
      touchJoyEl.classList.add('active');
    }
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  } else {
    updateMouseTarget(e.clientX, e.clientY);
  }
}

function onPointerMove(e) {
  if (input.joyActive && e.pointerId === input.joyId) {
    const dx = e.clientX - input.joyOriginX;
    const dy = e.clientY - input.joyOriginY;
    const maxR = 46;
    const len = Math.hypot(dx, dy);
    if (len > 4) {
      const clamped = Math.min(len, maxR);
      input.joyX = (dx / len) * (clamped / maxR);
      input.joyY = (dy / len) * (clamped / maxR);
      if (touchKnobEl) {
        touchKnobEl.style.transform = `translate(${input.joyX * maxR}px, ${input.joyY * maxR}px)`;
      }
    } else {
      input.joyX = 0;
      input.joyY = 0;
      if (touchKnobEl) touchKnobEl.style.transform = 'translate(0px, 0px)';
    }
  } else if (e.pointerType === 'mouse') {
    updateMouseTarget(e.clientX, e.clientY);
  }
}

function stopJoystick(e) {
  if (input.joyActive && e.pointerId === input.joyId) {
    input.joyActive = false;
    input.joyId = null;
    input.joyX = 0;
    input.joyY = 0;
    if (touchJoyEl) touchJoyEl.classList.remove('active');
  }
}

function onPointerLeave() {
  reticleGroup.visible = false;
  input.mouseActive = false;
}

function onKeyDown(e) {
  if (e.isTrusted) ensureAudioStart(false, true);
  if (hud.handleKeyDown(e)) {
    input.keys.clear();
    input.mouseActive = false;
    reticleGroup.visible = false;
    return;
  }
  input.keys.add(e.code);
}

function onKeyUp(e) {
  input.keys.delete(e.code);
}

function onWindowBlur() {
  input.keys.clear();
  input.mouseActive = false;
  reticleGroup.visible = false;
}

function onWindowResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  atelierRenderer.resize(w, h);
  postProcessing.resize(w, h);
}

canvas.addEventListener('pointerdown', onPointerDown);
canvas.addEventListener('pointermove', onPointerMove);
canvas.addEventListener('pointerup', stopJoystick);
canvas.addEventListener('pointercancel', stopJoystick);
canvas.addEventListener('mouseleave', onPointerLeave);
window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);
window.addEventListener('blur', onWindowBlur);
window.addEventListener('resize', onWindowResize);

// === Read-Only QA & Performance Debug Hook (`window.__AYANDEH_ENGINE__`) ===
const engineDebugAPI = {};
Object.defineProperties(engineDebugAPI, {
  quality: {
    enumerable: true,
    get: () => currentQuality
  },
  fps: {
    enumerable: true,
    get: () => Math.round(smoothedFps)
  },
  drawCalls: {
    enumerable: true,
    get: () => atelierRenderer.getRenderStats().drawCalls
  },
  triangles: {
    enumerable: true,
    get: () => atelierRenderer.getRenderStats().triangles
  },
  activeGate: {
    enumerable: true,
    get: () => activeSpaceObj ? `GATE ${activeSpaceObj.gateNum} · ${activeSpaceObj.id}` : 'GATE I · cave'
  },
  activeGateIndex: {
    enumerable: true,
    get: () => activeSpaceIdx
  },
  lang: {
    enumerable: true,
    get: () => hud.lang
  },
  discoveredCount: {
    enumerable: true,
    get: () => minimap.discovered.size
  },
  heroPosition: {
    enumerable: true,
    get: () => ({
      x: Number(hero.root.position.x.toFixed(2)),
      y: Number(hero.root.position.y.toFixed(2)),
      z: Number(hero.root.position.z.toFixed(2))
    })
  },
  capabilities: {
    enumerable: true,
    get: () => ({ ...atelierRenderer.capabilities })
  },
  teleportTo: {
    enumerable: true,
    value: (x, z, preferredY = null, lookAtX = null, lookAtZ = null) => {
      teleportHero(Number(x), Number(z), preferredY, lookAtX, lookAtZ, { silent: true });
      return {
        x: Number(hero.root.position.x.toFixed(2)),
        y: Number(hero.root.position.y.toFixed(2)),
        z: Number(hero.root.position.z.toFixed(2)),
        activeGate: engineDebugAPI.activeGate
      };
    }
  },
  setQuality: {
    enumerable: true,
    value: q => applyQuality(q)
  },
  setLanguage: {
    enumerable: true,
    value: lang => {
      hud.setLanguage(lang);
      return hud.lang;
    }
  },
  finishIntro: {
    enumerable: true,
    value: () => {
      hud.finishIntro();
      return !hud.introActive;
    }
  }
});
Object.freeze(engineDebugAPI);
Object.defineProperty(window, '__AYANDEH_ENGINE__', {
  value: engineDebugAPI,
  writable: false,
  configurable: false,
  enumerable: true
});

// === Complete Preloader & Start Intro ===
updateBiomeCulling(hero.root.position.z);
syncSpaceImmediate();
lighting.forceShadowUpdate();
hud.setPreloaderProgress(1.0, 'Obsidian Neural Atelier ready.', 'آتلیه آماده است.');
hud.startIntroSequence();

// === Main Loop Reusable Scratch Vectors (Zero GC Churn) ===
const clock = new THREE.Clock();
const camForward = new THREE.Vector3();
const camRight = new THREE.Vector3();
const worldUp = new THREE.Vector3(0, 1, 0);
const moveDir = new THREE.Vector3();
const desiredTarget = new THREE.Vector3();
const desiredCamPos = new THREE.Vector3();
const scaledCamOffset = new THREE.Vector3();
const poiWorldPos = new THREE.Vector3();
const introTarget = new THREE.Vector3();
const introCamPos = new THREE.Vector3();

function animate() {
  if (disposed) return;
  rafId = requestAnimationFrame(animate);

  const rawDt = clock.getDelta();
  const dt = Math.min(rawDt, 0.05);
  const elapsed = clock.elapsedTime;

  // Smoothed FPS telemetry
  if (rawDt > 0.0005 && rawDt < 0.5) {
    fpsAccumulator += rawDt;
    fpsFrames += 1;
    if (fpsAccumulator >= 0.4) {
      smoothedFps = THREE.MathUtils.lerp(smoothedFps, fpsFrames / fpsAccumulator, 0.45);
      fpsAccumulator = 0;
      fpsFrames = 0;
    }
  }

  smoothRayHeight = THREE.MathUtils.lerp(smoothRayHeight, hero.root.position.y, Math.min(1, dt * 6));

  // === 1. Player Movement (Immutable 6.5 m/s Speed & Controls Contract) ===
  let vx = 0;
  let vz = 0;
  const moveSpeed = 6.5;

  camera.getWorldDirection(camForward);
  camForward.y = 0;
  if (camForward.lengthSq() > 1e-6) camForward.normalize();
  camRight.crossVectors(camForward, worldUp).normalize();

  if (hud.introActive || hud.isModalOpen) {
    vx = 0;
    vz = 0;
    reticleGroup.visible = false;
  } else if (input.joyActive && (Math.abs(input.joyX) > 0.05 || Math.abs(input.joyY) > 0.05)) {
    moveDir.set(0, 0, 0)
      .addScaledVector(camRight, input.joyX)
      .addScaledVector(camForward, -input.joyY);
    vx = moveDir.x * moveSpeed;
    vz = moveDir.z * moveSpeed;
  } else if (input.keys.size > 0) {
    let kx = 0;
    let ky = 0;
    if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) kx -= 1;
    if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) kx += 1;
    if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) ky += 1;
    if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) ky -= 1;
    if (kx !== 0 || ky !== 0) {
      moveDir.set(0, 0, 0)
        .addScaledVector(camRight, kx)
        .addScaledVector(camForward, ky)
        .normalize();
      vx = moveDir.x * moveSpeed;
      vz = moveDir.z * moveSpeed;
      input.mouseActive = false;
      reticleGroup.visible = false;
    }
  } else if (input.mouseActive) {
    const dx = input.targetWorld.x - hero.root.position.x;
    const dz = input.targetWorld.z - hero.root.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.65) {
      const factor = Math.min(1, (dist - 0.5) / 1.5);
      vx = (dx / dist) * moveSpeed * (0.45 + factor * 0.55);
      vz = (dz / dist) * moveSpeed * (0.45 + factor * 0.55);
    }
  }

  const inputSpeed = Math.hypot(vx, vz);
  if (!controlsHintHidden && inputSpeed > 0.35) {
    controlsHintHidden = true;
    hud.hideControlsHint();
  }

  hero.update(dt, elapsed, vx, vz, navigator, speedRatio => {
    sound.playFootstep(activeSpaceIdx, speedRatio ?? (inputSpeed / moveSpeed));
  });

  const realizedSpeed = hero.smoothSpeed ?? inputSpeed;
  const speedNorm = THREE.MathUtils.clamp(realizedSpeed / moveSpeed, 0, 1.2);

  if (reticleGroup.visible) {
    reticleOuter.rotation.z = elapsed * 1.4;
    reticleInner.rotation.z = -elapsed * 2.2;
    const pulseScale = 1 + Math.sin(elapsed * 5.0) * 0.06;
    reticleGroup.scale.setScalar(pulseScale);
  }

  // === 2. Real-Time Shader Uniforms, Shockwaves & GPU Data Motes ===
  shared.update(dt, elapsed, hero.root.position, realizedSpeed);
  for (let i = 0; i < shockwavePool.length; i++) {
    shockwavePool[i].update(dt);
  }
  ambientMotes.update(elapsed, hero.root.position);

  // === 3. Biome Visibility Culling & Selective Biome Updates ===
  updateBiomeCulling(hero.root.position.z);
  for (let i = 0; i < biomeEntries.length; i++) {
    const entry = biomeEntries[i];
    if (entry.visible && entry.space && typeof entry.space.update === 'function') {
      entry.space.update(dt, elapsed, hero.root.position);
    }
  }

  // === 4. Quantized Biome Atmosphere & 3-Point Studio Lighting + 4-Slot Light Pool ===
  const atmo = getAtmosphereCached(hero.root.position.z);
  if (atmo) {
    activeSpaceIdx = atmo.spaceIndex;
    activeSpaceObj = SPACES[atmo.spaceIndex] || atmo.space;
    lighting.applyAtmosphere(atmo, dt);
    if (activeSpaceIdx !== lastHudSpaceIdx) {
      lastHudSpaceIdx = activeSpaceIdx;
      hud.setActiveSpace(activeSpaceObj, activeSpaceIdx);
    }
  }

  // === 5. POI Proximity Discovery, Shockwaves & Crystalline Audio Chimes ===
  let nearestPOI = null;
  let bestPoiDist = Infinity;
  let nearestAnyPoiDist = Infinity;

  for (let i = 0; i < POINTS_OF_INTEREST.length; i++) {
    const poi = POINTS_OF_INTEREST[i];
    const dy = Math.abs(hero.root.position.y - poi.y);
    if (dy >= 2.2) continue;
    const d = Math.hypot(hero.root.position.x - poi.x, hero.root.position.z - poi.z);
    if (d < nearestAnyPoiDist) nearestAnyPoiDist = d;
    if (d < poi.r && dy < 1.8 && d < bestPoiDist) {
      bestPoiDist = d;
      nearestPOI = poi;
    }
  }

  if (nearestPOI) {
    if (nearestPOI.id !== activePoiId) {
      const isFirstDiscovery = !minimap.discovered.has(nearestPOI.id);
      activePoiId = nearestPOI.id;
      lastNearestPoi = nearestPOI;

      minimap.markDiscovered(nearestPOI.id);
      hud.markDiscovered(nearestPOI.id);
      hud.setActivePOI(nearestPOI);

      const accent = GATE_ACCENT_COLORS[activeSpaceIdx] ?? ATELIER_PALETTE.cyan;
      poiWorldPos.set(nearestPOI.x, nearestPOI.y, nearestPOI.z);
      shared.triggerPulse(poiWorldPos, accent);
      triggerShockwave(poiWorldPos.x, poiWorldPos.y, poiWorldPos.z, accent);

      if (!hud.introActive) {
        sound.playStationUnlock(isFirstDiscovery);
      }
    }
  } else if (activePoiId !== null) {
    activePoiId = null;
    lastNearestPoi = null;
    hud.setActivePOI(null);
  }

  sound.updateByPosition(hero.root.position, activeSpaceIdx, dt, nearestAnyPoiDist, realizedSpeed);

  // === 6. Cinematic Critically-Damped Spring Camera + Velocity FOV + POI Focus Nudge ===
  if (hud.introActive) {
    introTarget.set(0.0, 3.05, 27.6);
    introCamPos.set(
      1.85 + Math.sin(elapsed * 0.35) * 0.85,
      5.1 + Math.sin(elapsed * 0.5) * 0.14,
      36.4 + Math.cos(elapsed * 0.35) * 0.45
    );
    smoothDampVec3(camTarget, introTarget, camTargetVel, 0.45, dt);
    smoothDampVec3(camera.position, introCamPos, camPosVel, 0.55, dt);
    poiFocusBlend = THREE.MathUtils.lerp(poiFocusBlend, 0, Math.min(1, dt * 4));
  } else {
    const focusGoal = nearestPOI ? 1.0 : 0.0;
    poiFocusBlend = THREE.MathUtils.lerp(poiFocusBlend, focusGoal, Math.min(1, dt * 3.2));

    // Gentle idle breathing fades out seamlessly while moving
    const idleWeight = 1.0 - THREE.MathUtils.clamp(speedNorm * 1.1, 0, 1);
    const breathX = Math.cos(elapsed * 0.65) * 0.045 * idleWeight;
    const breathY = Math.sin(elapsed * 0.92) * 0.06 * idleWeight;

    desiredTarget.set(
      hero.root.position.x * 0.84 + vx * 0.14 + breathX,
      hero.root.position.y + 0.98 + breathY,
      hero.root.position.z + vz * 0.14 - 0.6
    );

    // Smooth camera focus nudge toward active resume station monument
    if (nearestPOI && poiFocusBlend > 0.005) {
      const pull = poiFocusBlend * 0.28;
      desiredTarget.x = THREE.MathUtils.lerp(desiredTarget.x, nearestPOI.x, pull);
      desiredTarget.y = THREE.MathUtils.lerp(desiredTarget.y, nearestPOI.y + 1.35, pull * 0.75);
      desiredTarget.z = THREE.MathUtils.lerp(desiredTarget.z, nearestPOI.z, pull);
    }

    // Pull offset gently inward during station inspection
    const zoomScale = 1.0 - poiFocusBlend * 0.095;
    scaledCamOffset.copy(baseCamOffset).multiplyScalar(zoomScale);
    desiredCamPos.copy(desiredTarget).add(scaledCamOffset);
    desiredCamPos.y += breathY * 0.8;

    smoothDampVec3(camTarget, desiredTarget, camTargetVel, 0.22, dt);
    smoothDampVec3(camera.position, desiredCamPos, camPosVel, 0.28, dt);
  }

  // Velocity-based FOV kick (26° idle -> 28.5° sprinting, subtle tighten on POI focus)
  const targetFov = hud.introActive
    ? BASE_FOV
    : THREE.MathUtils.lerp(BASE_FOV, SPRINT_FOV, THREE.MathUtils.clamp(speedNorm, 0, 1)) + poiFocusBlend * POI_FOV_DELTA;
  const nextFov = smoothDampScalar(camera.fov, targetFov, fovSpringState, 0.28, dt);
  if (Math.abs(nextFov - camera.fov) > 0.002) {
    camera.fov = nextFov;
    camera.updateProjectionMatrix();
  }

  camera.lookAt(camTarget);

  // Update Texel-Snapped Shadows & 6-Slot Dynamic Light Pool
  lighting.update(camTarget, hero.root.position, navigator.lightAnchors, elapsed, dt);

  // === 7. Minimap & Telemetry Update ===
  minimap.draw(hero.root.position, hero.angle, activeSpaceObj, elapsed);
  const renderStats = atelierRenderer.getRenderStats();
  hud.updateTelemetry({
    x: hero.root.position.x,
    z: hero.root.position.z,
    fps: Math.round(smoothedFps),
    drawCalls: renderStats.drawCalls
  });

  // === 8. Render via Selective Bloom + Film Polish Pipeline ===
  postProcessing.render(dt, elapsed, realizedSpeed);
}

// === Clean Resource Disposal on Unload ===
function disposeAll() {
  if (disposed) return;
  disposed = true;
  if (rafId) cancelAnimationFrame(rafId);
  if (oobeHideTimer) {
    clearTimeout(oobeHideTimer);
    oobeHideTimer = 0;
  }

  canvas.removeEventListener('pointerdown', onPointerDown);
  canvas.removeEventListener('pointermove', onPointerMove);
  canvas.removeEventListener('pointerup', stopJoystick);
  canvas.removeEventListener('pointercancel', stopJoystick);
  canvas.removeEventListener('mouseleave', onPointerLeave);
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('blur', onWindowBlur);
  window.removeEventListener('resize', onWindowResize);

  for (let i = 0; i < allSpaces.length; i++) {
    if (allSpaces[i] && typeof allSpaces[i].dispose === 'function') {
      allSpaces[i].dispose();
    }
  }

  reticleOuter.geometry.dispose();
  reticleOuterMat.dispose();
  reticleInner.geometry.dispose();
  reticleInnerMat.dispose();
  shockwavePool.forEach(ring => ring.dispose());

  hud.dispose();
  minimap.dispose();
  hero.dispose();
  sound.dispose();
  ambientMotes.dispose();
  postProcessing.dispose();
  shared.dispose();
  lighting.dispose();
  atelierRenderer.dispose();
}

window.addEventListener('beforeunload', disposeAll);

animate();
