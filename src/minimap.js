import { WALK_ZONES, MAP_MARKERS, SPACES } from './worldConfig.js?v=4.1';

const GATE_SHORT = [
  { EN: 'GATE I · FOUNDATION', FA: 'دروازه ۱ · بنیادها' },
  { EN: 'GATE II · HERITAGE', FA: 'دروازه ۲ · میراث و تحصیل' },
  { EN: 'GATE III · RESEARCH', FA: 'دروازه ۳ · تجربه و تدریس' },
  { EN: 'GATE IV · FOUNDRY', FA: 'دروازه ۴ · کارگاه پروژه‌ها' },
  { EN: 'GATE V · LEGACY', FA: 'دروازه ۵ · افتخارات و میراث' }
];

const MARKER_FA = {
  cave_statue: 'تندیس پرچم‌دار',
  skill_python: 'پایتون و PyTorch',
  skill_mldl: 'یادگیری ماشین و عمیق',
  skill_cv: 'بینایی ماشین (Grad-CAM)',
  skill_rag: 'هوش عامل‌محور و RAG',
  iran_philosophy: 'فلسفه عصر فناوری',
  edu_stage1: 'کاردانی شبکه‌های رایانه‌ای',
  edu_stage2: 'کارشناسی توسعه وب',
  edu_stage3: 'دانشجوی MBA دانشگاه تهران',
  work_ariaz: 'هلدینگ آریاز',
  work_rec: 'رهبر سیستم توصیه‌گر',
  work_perarin: 'پرارین پارس (فعلی)',
  work_teaching: 'تدریس دانشگاهی هوش مصنوعی',
  proj_igp: 'پلتفرم چندوجهی IGP',
  proj_inversion: 'پژوهش Inversion Paradox',
  proj_speech: 'تبدیل گفتار فارسی آفلاین',
  proj_gradcam: 'تحلیل ضایعات پوستی (XAI)',
  rec_camx: 'رکورد CAMX (۹۳٫۴۳٪)',
  rec_sahifeh: 'صحیفه برهان و پسر AI',
  sacred_zulfiqar: 'ذوالفقار و نگین عقیق',
  sacred_quran: 'قرآن کریم و نهج‌البلاغه'
};

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
function toLangDigits(val, lang) {
  const str = String(val);
  return lang === 'FA' ? str.replace(/\d/g, d => FA_DIGITS[Number(d)]) : str;
}

const _rgbCache = new Map();
function parseHexRgb(hex) {
  let rgb = _rgbCache.get(hex);
  if (rgb) return rgb;
  const clean = (hex || '#00F0FF').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean;
  const num = parseInt(full, 16);
  rgb = [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  _rgbCache.set(hex, rgb);
  return rgb;
}

function hexToRgba(hex, alpha) {
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const MIN_DRAW_INTERVAL = 0.05; // 20Hz radar redraw cap (zero visual loss, -67% 2D canvas CPU!)

export class WorldMinimap {
  constructor(canvasEl, gateHeaderEl, progressEl, atlasGridEl, onTeleportToMarker) {
    this.canvas = canvasEl;
    this.ctx = canvasEl ? canvasEl.getContext('2d') : null;
    this.gateHeaderEl = gateHeaderEl;
    this.progressEl = progressEl;
    this.atlasGridEl = atlasGridEl;
    this.onTeleportToMarker = onTeleportToMarker;

    this.lang = 'EN';
    this.discovered = new Set();
    this.waypoint = null;
    this.hoveredMarker = null;
    this.lastHeroPos = null;
    this.lastActiveSpace = null;
    this._hitTargets = [];
    this.scale = 3.15; // High-clarity local zoom (~3.15 px per world meter)

    // Cached dimensions (updated via ResizeObserver — zero 60Hz clientWidth sync reflows!)
    this._cssW = 208;
    this._cssH = 208;
    this._dpr = Math.min(window.devicePixelRatio || 1, 2);
    this._resizeObserver = null;

    // Offscreen pre-baked static radar layers + cached gradients/sprites
    this._bgCache = null;
    this._fgCache = null;
    this._cacheKey = '';
    this._sweepGrad = null;
    this._coneGrad = null;
    this._haloSprites = new Map();

    // Throttle & dirty-guard state
    this._lastDrawTime = -Infinity;
    this._dirty = true;
    this._lastHeaderText = '';
    this._lastHeaderDir = '';
    this._lastProgressText = '';
    this._lastProgressDir = '';
    this._lastTooltipKey = '';

    this.tooltipEl = document.getElementById('radar-tooltip');
    this.tooltipTitleEl = document.getElementById('radar-tooltip-title');
    this.tooltipDistEl = document.getElementById('radar-tooltip-dist');
    this.tooltipHintEl = document.getElementById('radar-tooltip-hint');

    // Obsidian Neural Atelier biome palette (cyan / amber / violet / copper / emerald)
    this.biomeFill = {
      cave: 'rgba(0, 240, 255, 0.11)',
      iran: 'rgba(255, 184, 77, 0.14)',
      academia: 'rgba(123, 97, 255, 0.16)',
      industrial: 'rgba(255, 146, 60, 0.15)',
      garden: 'rgba(52, 211, 153, 0.15)'
    };
    this.biomeStroke = {
      cave: 'rgba(0, 240, 255, 0.36)',
      iran: 'rgba(255, 184, 77, 0.44)',
      academia: 'rgba(123, 97, 255, 0.48)',
      industrial: 'rgba(255, 159, 67, 0.46)',
      garden: 'rgba(52, 211, 153, 0.46)'
    };

    this._onClick = e => this._handleClick(e);
    this._onMouseMove = e => this._handleHover(e);
    this._onMouseLeave = () => this._clearHover();

    if (this.canvas) {
      this._cssW = this.canvas.clientWidth || 208;
      this._cssH = this.canvas.clientHeight || 208;
      this.canvas.addEventListener('click', this._onClick);
      this.canvas.addEventListener('mousemove', this._onMouseMove);
      this.canvas.addEventListener('mouseleave', this._onMouseLeave);

      if (typeof ResizeObserver !== 'undefined') {
        this._resizeObserver = new ResizeObserver(entries => {
          for (const entry of entries) {
            const cr = entry.contentRect;
            const nw = Math.max(64, Math.round(cr.width));
            const nh = Math.max(64, Math.round(cr.height));
            if (nw !== this._cssW || nh !== this._cssH) {
              this._cssW = nw;
              this._cssH = nh;
              this._cacheKey = '';
              this._dirty = true;
            }
          }
        });
        this._resizeObserver.observe(this.canvas);
      }
    }

    if (this.atlasGridEl) {
      this._renderAtlasDOM();
    }
  }

  _getHaloSprite(colorHex) {
    let spr = this._haloSprites.get(colorHex);
    if (spr) return spr;
    const size = 36;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const gctx = c.getContext('2d');
    const half = size * 0.5;
    const grad = gctx.createRadialGradient(half, half, 2, half, half, half);
    grad.addColorStop(0, hexToRgba(colorHex, 0.42));
    grad.addColorStop(1, hexToRgba(colorHex, 0));
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, size, size);
    this._haloSprites.set(colorHex, c);
    return c;
  }

  _ensureStaticCaches(w, h, dpr) {
    const key = `${w}x${h}@${dpr}`;
    if (this._cacheKey === key && this._bgCache && this._fgCache) return;
    this._cacheKey = key;

    const rw = Math.round(w * dpr);
    const rh = Math.round(h * dpr);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const radius = Math.min(cx, cy) - 3;

    // 1. Pre-baked static radar background: radial obsidian disc + range rings + crosshairs
    if (!this._bgCache) this._bgCache = document.createElement('canvas');
    this._bgCache.width = rw;
    this._bgCache.height = rh;
    const bctx = this._bgCache.getContext('2d');
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bctx.clearRect(0, 0, w, h);

    bctx.save();
    bctx.beginPath();
    bctx.arc(cx, cy, radius, 0, Math.PI * 2);
    bctx.clip();

    const bgGrad = bctx.createRadialGradient(cx, cy, 4, cx, cy, radius);
    bgGrad.addColorStop(0, '#0d1526');
    bgGrad.addColorStop(0.68, '#070b15');
    bgGrad.addColorStop(1, '#04070e');
    bctx.fillStyle = bgGrad;
    bctx.fillRect(0, 0, w, h);

    // Concentric Precision Range Rings & Subtle Axis Hairlines
    bctx.strokeStyle = 'rgba(0, 240, 255, 0.11)';
    bctx.lineWidth = 0.9;
    const rings = [radius * 0.30, radius * 0.60, radius * 0.86];
    for (let i = 0; i < rings.length; i++) {
      bctx.beginPath();
      bctx.arc(cx, cy, rings[i], 0, Math.PI * 2);
      bctx.stroke();
    }
    bctx.strokeStyle = 'rgba(0, 240, 255, 0.07)';
    bctx.beginPath();
    bctx.moveTo(cx - radius, cy);
    bctx.lineTo(cx + radius, cy);
    bctx.moveTo(cx, cy - radius);
    bctx.lineTo(cx, cy + radius);
    bctx.stroke();
    bctx.restore();

    // 2. Pre-baked static foreground bezel: gradient ring + 12 degree ticks + North pill
    if (!this._fgCache) this._fgCache = document.createElement('canvas');
    this._fgCache.width = rw;
    this._fgCache.height = rh;
    const fctx = this._fgCache.getContext('2d');
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fctx.clearRect(0, 0, w, h);

    const bezelGrad = fctx.createLinearGradient(0, 0, w, h);
    bezelGrad.addColorStop(0, 'rgba(0, 240, 255, 0.52)');
    bezelGrad.addColorStop(0.5, 'rgba(123, 97, 255, 0.36)');
    bezelGrad.addColorStop(1, 'rgba(255, 184, 77, 0.45)');
    fctx.strokeStyle = bezelGrad;
    fctx.lineWidth = 1.8;
    fctx.beginPath();
    fctx.arc(cx, cy, radius, 0, Math.PI * 2);
    fctx.stroke();

    fctx.strokeStyle = 'rgba(0, 240, 255, 0.32)';
    fctx.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r0 = i % 3 === 0 ? radius - 5 : radius - 3;
      fctx.beginPath();
      fctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      fctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      fctx.stroke();
    }

    // North Cardinal Indicator Pill
    fctx.fillStyle = '#070b15';
    fctx.beginPath();
    fctx.arc(cx, 8.5, 7, 0, Math.PI * 2);
    fctx.fill();
    fctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
    fctx.lineWidth = 1;
    fctx.stroke();
    fctx.fillStyle = '#00F0FF';
    fctx.font = '800 8.5px "JetBrains Mono", monospace';
    fctx.textAlign = 'center';
    fctx.textBaseline = 'middle';
    fctx.fillText('N', cx, 8.8);

    // 3. Cached reusable local gradients for sweep beam & player view cone
    if (this.ctx) {
      this._sweepGrad = this.ctx.createLinearGradient(0, 0, radius, 0);
      this._sweepGrad.addColorStop(0, 'rgba(0, 240, 255, 0.14)');
      this._sweepGrad.addColorStop(1, 'rgba(0, 240, 255, 0.01)');

      this._coneGrad = this.ctx.createRadialGradient(0, 0, 2, 0, 0, 40);
      this._coneGrad.addColorStop(0, 'rgba(0, 240, 255, 0.32)');
      this._coneGrad.addColorStop(0.6, 'rgba(123, 97, 255, 0.12)');
      this._coneGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    }
  }

  setLanguage(lang) {
    this.lang = lang === 'FA' ? 'FA' : 'EN';
    this._dirty = true;
    this._lastHeaderText = '';
    this._lastProgressText = '';
    this._lastTooltipKey = '';
    const isFA = this.lang === 'FA';
    const dir = isFA ? 'rtl' : 'ltr';
    if (this.tooltipEl) {
      this.tooltipEl.dir = dir;
      this.tooltipEl.classList.toggle('rtl', isFA);
    }
    if (this.atlasGridEl) this._renderAtlasDOM();
    if (this.hoveredMarker) this._updateTooltip(this.hoveredMarker);
    this._syncHeaderAndProgress(this.lastActiveSpace);
  }

  setHoverTooltipEl(el) {
    this.tooltipEl = el;
    if (el) {
      this.tooltipTitleEl = el.querySelector('#radar-tooltip-title') || this.tooltipTitleEl;
      this.tooltipDistEl = el.querySelector('#radar-tooltip-dist') || this.tooltipDistEl;
      this.tooltipHintEl = el.querySelector('#radar-tooltip-hint') || this.tooltipHintEl;
    }
  }

  _markerLabel(marker) {
    return this.lang === 'FA' ? (MARKER_FA[marker.id] || marker.short) : marker.short;
  }

  _pickTargetAt(clientX, clientY) {
    if (!this.canvas || !this.lastHeroPos) return null;
    const r = this.canvas.getBoundingClientRect();
    const px = clientX - r.left;
    const py = clientY - r.top;

    let best = null;
    let bestDist = 15;
    for (let i = 0; i < this._hitTargets.length; i++) {
      const t = this._hitTargets[i];
      const d = Math.hypot(px - t.sx, py - t.sy);
      if (d < bestDist) {
        bestDist = d;
        best = t.marker;
      }
    }
    return best;
  }

  _handleClick(e) {
    e.stopPropagation();
    const marker = this._pickTargetAt(e.clientX, e.clientY);
    if (!marker) return;
    this.waypoint = marker;
    this._dirty = true;
    if (typeof this.onTeleportToMarker === 'function') {
      // Full click-to-teleport parity directly from radar beacons & rim indicators!
      this.onTeleportToMarker(marker, true);
    }
  }

  _handleHover(e) {
    const marker = this._pickTargetAt(e.clientX, e.clientY);
    if (marker !== this.hoveredMarker) {
      this.hoveredMarker = marker;
      this._dirty = true;
      if (this.canvas) {
        this.canvas.style.cursor = marker ? 'pointer' : 'crosshair';
      }
    }
    this._updateTooltip(marker);
  }

  _clearHover() {
    if (this.hoveredMarker !== null) {
      this.hoveredMarker = null;
      this._dirty = true;
    }
    this._lastTooltipKey = '';
    if (this.canvas) this.canvas.style.cursor = 'crosshair';
    if (this.tooltipEl) this.tooltipEl.classList.remove('visible');
  }

  _updateTooltip(marker) {
    if (!this.tooltipEl) return;
    if (!marker || !this.lastHeroPos) {
      if (this._lastTooltipKey !== '') {
        this._lastTooltipKey = '';
        this.tooltipEl.classList.remove('visible');
      }
      return;
    }
    const distM = Math.hypot(marker.x - this.lastHeroPos.x, marker.z - this.lastHeroPos.z);
    const distRounded = distM.toFixed(1);
    const key = `${marker.id}|${distRounded}|${this.lang}`;
    if (key === this._lastTooltipKey) return;
    this._lastTooltipKey = key;

    const isFA = this.lang === 'FA';
    if (this.tooltipTitleEl) {
      this.tooltipTitleEl.textContent = this._markerLabel(marker);
    }
    if (this.tooltipDistEl) {
      this.tooltipDistEl.textContent = isFA
        ? `${toLangDigits(distRounded, 'FA')} متر`
        : `${distRounded}m`;
    }
    if (this.tooltipHintEl) {
      this.tooltipHintEl.textContent = isFA ? 'کلیک برای انتقال ↵' : 'Click to jump ↵';
    }
    this.tooltipEl.dir = isFA ? 'rtl' : 'ltr';
    this.tooltipEl.classList.toggle('rtl', isFA);
    this.tooltipEl.classList.add('visible');
  }

  markDiscovered(id) {
    if (!this.discovered.has(id)) {
      this.discovered.add(id);
      this._dirty = true;
      this._updateAtlasChecks();
    }
  }

  _renderAtlasDOM() {
    if (!this.atlasGridEl) return;
    const isFA = this.lang === 'FA';
    this.atlasGridEl.innerHTML = '';
    SPACES.forEach((sp, gateIdx) => {
      const col = document.createElement('div');
      col.className = 'atlas-col';
      const head = document.createElement('div');
      head.className = 'atlas-col-head';
      const gLabel = GATE_SHORT[gateIdx];
      head.textContent = gLabel ? (isFA ? gLabel.FA : gLabel.EN) : `GATE ${sp.gateNum} · ${sp.theme}`;
      col.appendChild(head);

      const items = MAP_MARKERS.filter(m => m.gate === gateIdx);
      items.forEach(m => {
        const done = this.discovered.has(m.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'atlas-item' + (done ? ' done' : '');
        btn.dataset.markerId = m.id;
        btn.innerHTML =
          `<span class="atlas-badge" style="background:${m.color}">${m.glyph}</span>` +
          `<span class="atlas-txt">${this._markerLabel(m)}</span>` +
          `<span class="atlas-chk">${done ? '✓' : '○'}</span>`;
        btn.addEventListener('click', e => {
          e.stopPropagation();
          this.waypoint = m;
          this._dirty = true;
          if (this.onTeleportToMarker) this.onTeleportToMarker(m, true);
        });
        col.appendChild(btn);
      });
      this.atlasGridEl.appendChild(col);
    });
  }

  _updateAtlasChecks() {
    if (!this.atlasGridEl) return;
    this.atlasGridEl.querySelectorAll('.atlas-item').forEach(el => {
      const id = el.dataset.markerId;
      const done = this.discovered.has(id);
      el.classList.toggle('done', done);
      const chk = el.querySelector('.atlas-chk');
      if (chk) chk.textContent = done ? '✓' : '○';
    });
  }

  _syncHeaderAndProgress(activeSpace) {
    const isFA = this.lang === 'FA';
    const dir = isFA ? 'rtl' : 'ltr';
    if (activeSpace && this.gateHeaderEl) {
      let idx = SPACES.indexOf(activeSpace);
      if (idx < 0 && activeSpace.id) idx = SPACES.findIndex(s => s.id === activeSpace.id);
      const gs = GATE_SHORT[idx];
      const nextText = gs
        ? (isFA ? gs.FA : gs.EN)
        : `GATE ${activeSpace.gateNum} · ${activeSpace.theme}`;
      if (nextText !== this._lastHeaderText || dir !== this._lastHeaderDir) {
        this._lastHeaderText = nextText;
        this._lastHeaderDir = dir;
        this.gateHeaderEl.dir = dir;
        this.gateHeaderEl.classList.toggle('rtl', isFA);
        this.gateHeaderEl.textContent = nextText;
      }
    }
    if (this.progressEl) {
      const found = toLangDigits(this.discovered.size, this.lang);
      const total = toLangDigits(MAP_MARKERS.length, this.lang);
      const nextProg = isFA
        ? `${found} از ${total} ایستگاه`
        : `${found} / ${total} Exhibits`;
      if (nextProg !== this._lastProgressText || dir !== this._lastProgressDir) {
        this._lastProgressText = nextProg;
        this._lastProgressDir = dir;
        this.progressEl.dir = dir;
        this.progressEl.classList.toggle('rtl', isFA);
        this.progressEl.textContent = nextProg;
      }
    }
  }

  draw(heroPos, heroAngle, activeSpace, time = 0) {
    if (!this.canvas || !this.ctx || !heroPos) return;
    this.lastHeroPos = heroPos;
    this.lastActiveSpace = activeSpace;

    // 20Hz throttle unless marked dirty (hover/lang/discovery/resize/first draw)
    if (!this._dirty && time - this._lastDrawTime < MIN_DRAW_INTERVAL) {
      return;
    }
    this._lastDrawTime = time;
    this._dirty = false;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this._cssW;
    const h = this._cssH;
    const rw = Math.round(w * dpr);
    const rh = Math.round(h * dpr);
    if (this.canvas.width !== rw || this.canvas.height !== rh) {
      this.canvas.width = rw;
      this.canvas.height = rh;
      this._cacheKey = '';
    }

    this._ensureStaticCaches(w, h, dpr);

    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const radius = Math.min(cx, cy) - 3;
    this._hitTargets.length = 0;

    // 1. Stamp pre-baked static radar disc + range rings + crosshairs (1 drawImage!)
    ctx.drawImage(this._bgCache, 0, 0, w, h);

    // Circular Holographic Radar Clip for dynamic overlay elements
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    // Subtle Rotating Holographic Radar Sweep Beam (reuses cached gradient)
    const sweepAngle = (time * 0.65) % (Math.PI * 2);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(sweepAngle);
    ctx.fillStyle = this._sweepGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, -0.34, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Walkable Zones, Bridges, Terraces & Shortcuts centered on hero
    for (let i = 0; i < WALK_ZONES.length; i++) {
      const z = WALK_ZONES[i];
      if (z.zMax < heroPos.z - 48 || z.zMin > heroPos.z + 48) continue;
      const sx = cx + (z.xMin - heroPos.x) * this.scale;
      const sy = cy + (z.zMin - heroPos.z) * this.scale;
      const sw = (z.xMax - z.xMin) * this.scale;
      const sh = (z.zMax - z.zMin) * this.scale;

      ctx.fillStyle = this.biomeFill[z.biome] || 'rgba(0, 240, 255, 0.12)';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = this.biomeStroke[z.biome] || 'rgba(0, 240, 255, 0.32)';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx + 0.5, sy + 0.5, Math.max(0, sw - 1), Math.max(0, sh - 1));
    }

    // Chahar Bagh Cyber-Garden Reflecting Pool when nearby (zero per-frame gradient alloc)
    if (Math.abs(heroPos.z - (-150.5)) < 48) {
      const px = cx + (0 - heroPos.x) * this.scale;
      const py = cy + (-150.5 - heroPos.z) * this.scale;
      const pr = 4.3 * this.scale;
      ctx.fillStyle = 'rgba(0, 240, 255, 0.24)';
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0, 240, 255, 0.22)';
      ctx.beginPath();
      ctx.arc(px, py, pr * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Identify nearest exhibit for crisp single-label display
    let closestId = null;
    let closestDist = Infinity;
    for (let i = 0; i < MAP_MARKERS.length; i++) {
      const m = MAP_MARKERS[i];
      const d = Math.hypot((m.x - heroPos.x) * this.scale, (m.z - heroPos.z) * this.scale);
      if (d < closestDist) {
        closestDist = d;
        closestId = m.id;
      }
    }

    const activeGateIdx = activeSpace ? SPACES.indexOf(activeSpace) : 0;
    let labelToDraw = null;

    ctx.font = '800 7.5px "JetBrains Mono", "Segoe UI", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Render all 21 Pulsing Holographic Beacons (using cached halo sprites!)
    for (let idx = 0; idx < MAP_MARKERS.length; idx++) {
      const m = MAP_MARKERS[idx];
      const dx = (m.x - heroPos.x) * this.scale;
      const dy = (m.z - heroPos.z) * this.scale;
      const distPx = Math.hypot(dx, dy);
      const isDone = this.discovered.has(m.id);
      const isWP = !!(this.waypoint && this.waypoint.id === m.id);
      const isHovered = !!(this.hoveredMarker && this.hoveredMarker.id === m.id);

      if (distPx < radius - 11) {
        const mx = cx + dx;
        const my = cy + dy;
        this._hitTargets.push({ marker: m, sx: mx, sy: my });

        // Soft pulsing beacon aura
        const pulsePhase = (time * 1.45 + idx * 0.42) % 1;
        if (!isDone || isWP || isHovered) {
          const ringR = 8.5 + pulsePhase * 8.5;
          const ringAlpha = ((1 - pulsePhase) * (isHovered || isWP ? 0.65 : 0.34)).toFixed(2);
          ctx.strokeStyle = hexToRgba(isHovered ? '#00F0FF' : m.color, ringAlpha);
          ctx.lineWidth = isHovered || isWP ? 1.6 : 1.1;
          ctx.beginPath();
          ctx.arc(mx, my, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Pre-baked glow halo sprite (zero per-frame radialGradient alloc!)
        const haloR = isHovered ? 16 : 12.5;
        const haloSprite = this._getHaloSprite(m.color);
        ctx.drawImage(haloSprite, mx - haloR, my - haloR, haloR * 2, haloR * 2);

        // Hover / Waypoint precision reticle ring
        if (isWP || isHovered) {
          ctx.strokeStyle = isHovered ? '#00F0FF' : '#FFB84D';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(mx, my, 11.5 + Math.sin(time * 5.5) * 1.2, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Core Holographic Beacon Node
        const nodeR = isHovered ? 9.2 : 8.0;
        ctx.fillStyle = '#090e1a';
        ctx.beginPath();
        ctx.arc(mx, my, nodeR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = hexToRgba(m.color, isDone ? 0.24 : 0.88);
        ctx.beginPath();
        ctx.arc(mx, my, nodeR - 1.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isDone ? '#34D399' : m.color;
        ctx.lineWidth = isDone ? 1.9 : 1.4;
        ctx.stroke();

        // Crisp Glyph inside Beacon
        ctx.fillStyle = isDone ? '#F8FAFC' : '#05070d';
        ctx.fillText(m.glyph, mx, my + 0.5);

        // Select single cleanest label (hovered > waypoint > nearest)
        if (isHovered) {
          labelToDraw = { m, mx, my, priority: 3 };
        } else if (isWP && (!labelToDraw || labelToDraw.priority < 2)) {
          labelToDraw = { m, mx, my, priority: 2 };
        } else if (m.id === closestId && (!labelToDraw || labelToDraw.priority < 1)) {
          labelToDraw = { m, mx, my, priority: 1 };
        }
      } else if (isWP || isHovered || (m.gate === activeGateIdx && !isDone)) {
        // Directional Rim Beacon Arrow (clickable & hoverable!)
        const ang = Math.atan2(dy, dx);
        const rx = cx + Math.cos(ang) * (radius - 8);
        const ry = cy + Math.sin(ang) * (radius - 8);
        this._hitTargets.push({ marker: m, sx: rx, sy: ry });

        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(ang);
        ctx.fillStyle = isHovered ? '#00F0FF' : (isWP ? '#FFB84D' : m.color);
        ctx.beginPath();
        ctx.moveTo(5.5, 0);
        ctx.lineTo(-4, -3.8);
        ctx.lineTo(-2.2, 0);
        ctx.lineTo(-4, 3.8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Center Directional Player Chevron + Cached Cyan View Cone (zero shadowBlur!)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-heroAngle + Math.PI);

    ctx.fillStyle = this._coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 40, -Math.PI * 0.72, -Math.PI * 0.28);
    ctx.closePath();
    ctx.fill();

    // Crisp luminous chevron (fast soft-glow outer stroke replacing expensive shadowBlur)
    ctx.beginPath();
    ctx.moveTo(0, -8.5);
    ctx.lineTo(6.2, 6.2);
    ctx.lineTo(0, 2.8);
    ctx.lineTo(-6.2, 6.2);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.34)';
    ctx.lineWidth = 4.4;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // Floating Label Pill on Priority Beacon (drawn above chevron, never occluded!)
    if (labelToDraw) {
      const { m, mx, my } = labelToDraw;
      const text = this._markerLabel(m);
      ctx.font = this.lang === 'FA'
        ? '600 9.5px "Vazirmatn", "Tahoma", sans-serif'
        : '600 9px "Inter", "Segoe UI", sans-serif';
      const tw = Math.min(radius * 1.5, ctx.measureText(text).width + 12);
      const lx = Math.max(8, Math.min(w - tw - 8, mx - tw * 0.5));
      const ly = my + 12 > h - 22 ? my - 26 : my + 11;

      ctx.fillStyle = 'rgba(7, 11, 20, 0.92)';
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(lx, ly, tw, 15, 5);
      } else {
        ctx.rect(lx, ly, tw, 15);
      }
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.fillStyle = '#F1F5F9';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, lx + tw * 0.5, ly + 7.8, tw - 6);
    }

    ctx.restore();

    // 2. Stamp pre-baked static outer bezel, 12 ticks & North pill (1 drawImage!)
    ctx.drawImage(this._fgCache, 0, 0, w, h);

    // Sync Header, Progress & Live Hover Distance (all dirty-guarded!)
    this._syncHeaderAndProgress(activeSpace);
    if (this.hoveredMarker) {
      this._updateTooltip(this.hoveredMarker);
    }
  }

  dispose() {
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (this.canvas) {
      this.canvas.removeEventListener('click', this._onClick);
      this.canvas.removeEventListener('mousemove', this._onMouseMove);
      this.canvas.removeEventListener('mouseleave', this._onMouseLeave);
    }
    this._haloSprites.clear();
    this._bgCache = null;
    this._fgCache = null;
  }
}
