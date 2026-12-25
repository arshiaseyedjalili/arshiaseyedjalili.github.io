// Procedural Obsidian Neural Atelier Web Audio Soundscape Engine (Zero External Files)

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.muted = true; // Muted by default until first user interaction or explicit unmute
    this.userExplicitlyMuted = false;

    this.master = null;
    this.compressor = null;
    this.noiseBuffer = null;
    this.pinkBuffer = null;

    // Continuous Spatial Ambient Layers
    this.ambientPadGain = null;
    this.ambientPadFilter = null;
    this.poiHarmonicGain = null;
    this.poiHarmonicOscA = null;
    this.poiHarmonicOscB = null;

    this.windGain = null;
    this.fireGain = null;
    this.steamGain = null;
    this.waterGain = null;

    this._activeSources = [];
    this.stepCooldown = 0;
    this._lastChimeTime = 0;
  }

  _hasUserActivation() {
    const ua = typeof window !== 'undefined' && window.navigator ? window.navigator.userActivation : null;
    if (ua) return Boolean(ua.isActive || ua.hasBeenActive);
    return true;
  }

  init({ autoUnmute = true, requireGesture = true } = {}) {
    if (requireGesture && !this._hasUserActivation()) {
      return false;
    }

    if (this.ctx) {
      if (this.ctx.state === 'suspended' && this._hasUserActivation()) {
        this.ctx.resume().catch(() => {});
      }
      if (autoUnmute && !this.userExplicitlyMuted && this.muted) {
        this.setMuted(false, false);
      }
      return true;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      this.ctx = new AudioCtx();
    } catch {
      return false;
    }

    // Soft-knee dynamics limiter prevents clipping when chimes, whooshes & footsteps overlap
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 4;
    this.compressor.attack.value = 0.006;
    this.compressor.release.value = 0.18;

    this.master = this.ctx.createGain();
    const shouldSound = autoUnmute && !this.userExplicitlyMuted;
    this.muted = !shouldSound;
    this.master.gain.value = this.muted ? 0.0 : 0.44;
    this.master.connect(this.compressor);
    this.compressor.connect(this.ctx.destination);

    // Pre-generate Reusable White & Pink Noise Buffers
    const sampleRate = this.ctx.sampleRate;
    const len = sampleRate * 2;

    this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
    const wData = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      wData[i] = Math.random() * 2 - 1;
    }

    this.pinkBuffer = this.ctx.createBuffer(1, len, sampleRate);
    const pData = this.pinkBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.028 * w) / 1.028;
      pData[i] = last * 2.4;
    }

    // === 1. Velvety Obsidian Neural Harmonic Drone (D2 + A2 + E3 warm fifths) ===
    this.ambientPadFilter = this.ctx.createBiquadFilter();
    this.ambientPadFilter.type = 'lowpass';
    this.ambientPadFilter.frequency.value = 260;
    this.ambientPadFilter.Q.value = 0.9;

    this.ambientPadGain = this.ctx.createGain();
    this.ambientPadGain.gain.value = 0.065;
    this.ambientPadFilter.connect(this.ambientPadGain).connect(this.master);

    const padFreqs = [73.42, 110.0, 164.81]; // D2, A2, E3 open atelier voicing
    padFreqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = idx === 1 ? -4 : idx === 2 ? 5 : 0;
      const g = this.ctx.createGain();
      g.gain.value = idx === 0 ? 0.48 : idx === 1 ? 0.28 : 0.16;
      osc.connect(g).connect(this.ambientPadFilter);
      osc.start();
      this._activeSources.push(osc);
    });

    // Subtle slow LFO breathing on the neural drone filter
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 48;
    lfo.connect(lfoGain).connect(this.ambientPadFilter.frequency);
    lfo.start();
    this._activeSources.push(lfo);

    // === 2. POI Proximity Harmonic Resonance Layer (swells gently near active stations) ===
    const poiFilter = this.ctx.createBiquadFilter();
    poiFilter.type = 'bandpass';
    poiFilter.frequency.value = 880;
    poiFilter.Q.value = 1.6;

    this.poiHarmonicGain = this.ctx.createGain();
    this.poiHarmonicGain.gain.value = 0.0;
    poiFilter.connect(this.poiHarmonicGain).connect(this.master);

    this.poiHarmonicOscA = this.ctx.createOscillator();
    this.poiHarmonicOscA.type = 'sine';
    this.poiHarmonicOscA.frequency.value = 293.66; // D4

    this.poiHarmonicOscB = this.ctx.createOscillator();
    this.poiHarmonicOscB.type = 'sine';
    this.poiHarmonicOscB.frequency.value = 440.0; // A4
    this.poiHarmonicOscB.detune.value = 3;

    this.poiHarmonicOscA.connect(poiFilter);
    this.poiHarmonicOscB.connect(poiFilter);
    this.poiHarmonicOscA.start();
    this.poiHarmonicOscB.start();
    this._activeSources.push(this.poiHarmonicOscA, this.poiHarmonicOscB);

    // === 3. Spatial Biome Textures ===
    // 3a. High-altitude Atelier Air / Breeze
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = this.pinkBuffer;
    windSrc.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 240;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.09;
    windSrc.connect(windFilter).connect(this.windGain).connect(this.master);
    windSrc.start();
    this._activeSources.push(windSrc);

    // 3b. Gate I Plasma Reactor Warmth
    const fireBuf = this.ctx.createBuffer(1, len, sampleRate);
    const fData = fireBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const spark = Math.random() < 0.0014 ? (Math.random() * 2 - 1) * 0.65 : 0;
      fData[i] = (Math.random() * 2 - 1) * 0.07 + spark;
    }
    const fireSrc = this.ctx.createBufferSource();
    fireSrc.buffer = fireBuf;
    fireSrc.loop = true;
    const fireFilter = this.ctx.createBiquadFilter();
    fireFilter.type = 'bandpass';
    fireFilter.frequency.value = 780;
    fireFilter.Q.value = 1.2;
    this.fireGain = this.ctx.createGain();
    this.fireGain.gain.value = 0.0;
    fireSrc.connect(fireFilter).connect(this.fireGain).connect(this.master);
    fireSrc.start();
    this._activeSources.push(fireSrc);

    // 3c. Gate IV Precision Foundry Air & Turbine Shimmer
    const steamSrc = this.ctx.createBufferSource();
    steamSrc.buffer = this.pinkBuffer;
    steamSrc.loop = true;
    const steamFilter = this.ctx.createBiquadFilter();
    steamFilter.type = 'bandpass';
    steamFilter.frequency.value = 460;
    steamFilter.Q.value = 1.8;
    this.steamGain = this.ctx.createGain();
    this.steamGain.gain.value = 0.0;
    steamSrc.connect(steamFilter).connect(this.steamGain).connect(this.master);
    steamSrc.start();
    this._activeSources.push(steamSrc);

    // 3d. Gate V Chahar Bagh Reflecting Pool Water Stream
    const waterSrc = this.ctx.createBufferSource();
    waterSrc.buffer = this.pinkBuffer;
    waterSrc.loop = true;
    const waterFilter = this.ctx.createBiquadFilter();
    waterFilter.type = 'bandpass';
    waterFilter.frequency.value = 780;
    waterFilter.Q.value = 0.7;
    this.waterGain = this.ctx.createGain();
    this.waterGain.gain.value = 0.0;
    waterSrc.connect(waterFilter).connect(this.waterGain).connect(this.master);
    waterSrc.start();
    this._activeSources.push(this.waterSrc = waterSrc);

    this.enabled = true;
    return true;
  }

  setMuted(m, isUserAction = true) {
    this.muted = Boolean(m);
    if (isUserAction) {
      this.userExplicitlyMuted = this.muted;
    }
    if (this.master && this.ctx) {
      if (!this.muted && this.ctx.state === 'suspended' && this._hasUserActivation()) {
        this.ctx.resume().catch(() => {});
      }
      this.master.gain.setTargetAtTime(this.muted ? 0.0 : 0.44, this.ctx.currentTime, 0.06);
    }
  }

  toggleMute() {
    if (!this.enabled) {
      this.userExplicitlyMuted = false;
      const ok = this.init({ autoUnmute: true, requireGesture: true });
      if (!ok) return this.muted;
      this.setMuted(false, true);
      return false;
    }
    this.setMuted(!this.muted, true);
    return this.muted;
  }

  updateByPosition(heroPos, spaceIndex, dt, nearestPoiDist = Infinity, heroSpeed = 0) {
    if (this.stepCooldown > 0) this.stepCooldown -= dt;
    if (!this.enabled || !this.ctx) return;

    const t = this.ctx.currentTime;

    // Spatial biome mixes
    const dReactor = Math.hypot(heroPos.x, heroPos.z - 19.2);
    const fireLevel = spaceIndex === 0 ? Math.max(0.015, 0.14 * (1 - Math.min(1, dReactor / 15))) : 0.0;
    const steamLevel = spaceIndex === 3 ? 0.095 : 0.0;
    const waterLevel = spaceIndex === 4 ? 0.16 : (heroPos.z < -114 && spaceIndex === 3 ? 0.045 : 0.0);

    // Subtle biome harmonic color (shifts lowpass warmth & POI harmonic pitch cleanly per gate)
    const biomeCutoffs = [250, 320, 390, 290, 440];
    const biomePoiRoots = [293.66, 329.63, 392.0, 261.63, 440.0]; // D4, E4, G4, C4, A4
    const baseCutoff = biomeCutoffs[spaceIndex] ?? 280;
    const speedLift = Math.min(1, heroSpeed / 6.5) * 90;

    // Gentle harmonic swell when approaching an active POI station
    const poiProximity = Number.isFinite(nearestPoiDist)
      ? Math.max(0, 1 - nearestPoiDist / 8.5)
      : 0;
    const poiGainTarget = poiProximity * poiProximity * 0.085;
    const poiRoot = biomePoiRoots[spaceIndex] ?? 293.66;

    this.ambientPadFilter.frequency.setTargetAtTime(baseCutoff + speedLift + poiProximity * 180, t, 0.25);
    this.ambientPadGain.gain.setTargetAtTime(0.06 + poiProximity * 0.025, t, 0.25);
    this.poiHarmonicGain.gain.setTargetAtTime(poiGainTarget, t, 0.22);
    this.poiHarmonicOscA.frequency.setTargetAtTime(poiRoot, t, 0.4);
    this.poiHarmonicOscB.frequency.setTargetAtTime(poiRoot * 1.498, t, 0.4);

    this.fireGain.gain.setTargetAtTime(fireLevel, t, 0.2);
    this.steamGain.gain.setTargetAtTime(steamLevel, t, 0.25);
    this.waterGain.gain.setTargetAtTime(waterLevel, t, 0.3);
  }

  // Velocity-scaled precision obsidian/titanium footsteps
  playFootstep(spaceIndex = 0, speedRatio = 1.0) {
    if (!this.enabled || this.muted || !this.ctx || this.stepCooldown > 0) return;
    const clampedSpeed = Math.max(0.35, Math.min(1.3, speedRatio));
    this.stepCooldown = Math.max(0.18, 0.29 - clampedSpeed * 0.06);

    const t = this.ctx.currentTime;

    // Layer 1: Tight obsidian sub-step body thud
    const bodyOsc = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    bodyOsc.type = spaceIndex === 3 ? 'triangle' : 'sine';
    const baseFreq = (spaceIndex === 3 ? 148 : spaceIndex === 4 ? 105 : 122) + (Math.random() - 0.5) * 18;
    bodyOsc.frequency.setValueAtTime(baseFreq * (0.9 + clampedSpeed * 0.16), t);
    bodyOsc.frequency.exponentialRampToValueAtTime(42, t + 0.058);

    const vol = (0.042 + clampedSpeed * 0.036);
    bodyGain.gain.setValueAtTime(0.0001, t);
    bodyGain.gain.linearRampToValueAtTime(vol, t + 0.005);
    bodyGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.068);
    bodyOsc.connect(bodyGain).connect(this.master);
    bodyOsc.start(t);
    bodyOsc.stop(t + 0.075);

    // Layer 2: Crisp obsidian-glass / brushed-metal micro-heel tap transient
    if (this.noiseBuffer) {
      const clickSrc = this.ctx.createBufferSource();
      clickSrc.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      const clickFreqs = [1850, 1450, 2250, 2650, 1650];
      bp.frequency.value = (clickFreqs[spaceIndex] ?? 1850) + (Math.random() - 0.5) * 260;
      bp.Q.value = 3.6;

      const clickGain = this.ctx.createGain();
      clickGain.gain.setValueAtTime(0.0001, t);
      clickGain.gain.linearRampToValueAtTime(0.028 * clampedSpeed, t + 0.003);
      clickGain.gain.exponentialRampToValueAtTime(0.0005, t + 0.032);

      clickSrc.connect(bp).connect(clickGain).connect(this.master);
      clickSrc.start(t, Math.random() * 1.2, 0.04);
    }
  }

  // Crisp, subtle sci-fi glass UI clicks (buttons, toggles, atlas, language, quality)
  playUIClick(variant = 'click') {
    if (!this.enabled || this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const oscOver = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 600;

    let f0 = 1320;
    let f1 = 1760;
    let dur = 0.055;
    let peak = 0.075;

    if (variant === 'toggle') {
      f0 = 980; f1 = 1480; dur = 0.068; peak = 0.08;
    } else if (variant === 'close') {
      f0 = 1120; f1 = 740; dur = 0.062; peak = 0.065;
    } else if (variant === 'enter') {
      f0 = 587.33; f1 = 1174.66; dur = 0.24; peak = 0.11;
    }

    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.7);

    oscOver.type = 'triangle';
    oscOver.frequency.setValueAtTime(f0 * 2.01, t);
    oscOver.frequency.exponentialRampToValueAtTime(f1 * 2.01, t + dur * 0.6);

    const overGain = this.ctx.createGain();
    overGain.gain.value = 0.22;

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0005, t + dur);

    osc.connect(hp);
    oscOver.connect(overGain).connect(hp);
    hp.connect(gain).connect(this.master);

    osc.start(t);
    oscOver.start(t);
    osc.stop(t + dur + 0.01);
    oscOver.stop(t + dur + 0.01);
  }

  // Tactile sci-fi spatial phase-shift teleport whoosh + crystalline arrival
  playTeleport() {
    if (!this.enabled || this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;

    // 1. Filtered airy whoosh sweep
    if (this.pinkBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.pinkBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 2.2;
      bp.frequency.setValueAtTime(240, t);
      bp.frequency.exponentialRampToValueAtTime(2400, t + 0.18);
      bp.frequency.exponentialRampToValueAtTime(340, t + 0.52);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, t);
      nGain.gain.linearRampToValueAtTime(0.22, t + 0.11);
      nGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.56);

      noise.connect(bp).connect(nGain).connect(this.master);
      noise.start(t, Math.random() * 0.5, 0.6);
    }

    // 2. Smooth sub-spatial drop
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(190, t);
    sub.frequency.exponentialRampToValueAtTime(52, t + 0.28);
    subGain.gain.setValueAtTime(0.0001, t);
    subGain.gain.linearRampToValueAtTime(0.14, t + 0.025);
    subGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.32);
    sub.connect(subGain).connect(this.master);
    sub.start(t);
    sub.stop(t + 0.35);

    // 3. Crystalline arrival harmonic ping
    const ping = this.ctx.createOscillator();
    const pingGain = this.ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(880, t + 0.12);
    ping.frequency.exponentialRampToValueAtTime(1174.66, t + 0.24);
    pingGain.gain.setValueAtTime(0.0001, t + 0.12);
    pingGain.gain.linearRampToValueAtTime(0.07, t + 0.14);
    pingGain.gain.exponentialRampToValueAtTime(0.0005, t + 0.55);
    ping.connect(pingGain).connect(this.master);
    ping.start(t + 0.12);
    ping.stop(t + 0.58);
  }

  // Warm crystalline chime when unlocking/activating a resume station
  playStationUnlock(isFirstDiscovery = true) {
    if (!this.enabled || this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    if (t - this._lastChimeTime < 0.35) return;
    this._lastChimeTime = t;

    // First-time discovery: lush 4-note D-add9 crystalline arpeggio; revisit: gentle 2-note glass chord
    const notes = isFirstDiscovery
      ? [587.33, 880.0, 1174.66, 1318.51] // D5, A5, D6, E6
      : [587.33, 880.0];

    notes.forEach((freq, idx) => {
      const onset = t + idx * 0.068;
      const dur = isFirstDiscovery ? 0.92 - idx * 0.08 : 0.48;
      const peak = (isFirstDiscovery ? 0.085 : 0.05) * (1 - idx * 0.12);

      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const overGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, onset);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2.0, onset);
      overGain.gain.setValueAtTime(0.16, onset);
      overGain.gain.exponentialRampToValueAtTime(0.001, onset + dur * 0.45);

      gain.gain.setValueAtTime(0.0001, onset);
      gain.gain.linearRampToValueAtTime(peak, onset + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0004, onset + dur);

      osc.connect(gain);
      overtone.connect(overGain).connect(gain);
      gain.connect(this.master);

      osc.start(onset);
      overtone.start(onset);
      osc.stop(onset + dur + 0.03);
      overtone.stop(onset + dur + 0.03);
    });
  }

  dispose() {
    for (const src of this._activeSources) {
      try { src.stop(); } catch {}
    }
    this._activeSources.length = 0;
    if (this.ctx) {
      try { this.ctx.close(); } catch {}
      this.ctx = null;
    }
    this.enabled = false;
  }
}
