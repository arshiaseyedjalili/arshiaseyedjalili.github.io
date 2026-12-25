import * as THREE from 'three';

function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function finalizeTexture(tex, isSRGB = true, repeatX = 1, repeatY = 1) {
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Sobel heightmap -> True RGB Tangent-Space Normal Map for deep tactile 3D surfaces
export function heightCanvasToNormalTexture(heightCanvas, strength = 2.6, repeatX = 1, repeatY = 1) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const wx = (x + w) % w;
    const wy = (y + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1), t = sample(x, y - 1), tr = sample(x + 1, y - 1);
      const l  = sample(x - 1, y),                           r  = sample(x + 1, y);
      const bl = sample(x - 1, y + 1), b = sample(x, y + 1), br = sample(x + 1, y + 1);

      const dX = ((tr + 2 * r + br) - (tl + 2 * l + bl)) * strength;
      const dY = ((bl + 2 * b + br) - (tl + 2 * t + tr)) * strength;
      const dZ = 1.0;
      const invLen = 1 / Math.hypot(dX, dY, dZ);

      const idx = (y * w + x) * 4;
      dst[idx]     = Math.round((-dX * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dY * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dZ * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return finalizeTexture(new THREE.CanvasTexture(outCanvas), false, repeatX, repeatY);
}

/**
 * High-Res Obsidian Slate & Carbon-Composite PBR Floor Texture Set
 * Generates synchronized albedo, normal, roughness (0.28..0.52), and metalness (0.22..0.38) maps.
 */
export function createObsidianFloorTextures(repeatX = 8, repeatY = 8) {
  const size = 512;
  const diffC = document.createElement('canvas');
  const hgtC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  const metalC = document.createElement('canvas');
  diffC.width = hgtC.width = roughC.width = metalC.width = size;
  diffC.height = hgtC.height = roughC.height = metalC.height = size;

  const dCtx = diffC.getContext('2d');
  const hCtx = hgtC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const mCtx = metalC.getContext('2d');

  // Deep obsidian recessed joint grooves
  dCtx.fillStyle = '#090d16';
  dCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#181818';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#929292'; // matte grooves
  rCtx.fillRect(0, 0, size, size);
  mCtx.fillStyle = '#383838';
  mCtx.fillRect(0, 0, size, size);

  const tiles = 4;
  const step = size / tiles;

  for (let row = 0; row < tiles; row++) {
    for (let col = 0; col < tiles; col++) {
      const x = col * step;
      const y = row * step;
      const pad = 4;
      const seed = hash2D(row * 13 + col * 5, col * 17 + row);
      const base = 16 + Math.floor(seed * 11);

      // Honed obsidian slate slab with subtle diagonal specular variation
      const grad = dCtx.createLinearGradient(x, y, x + step, y + step);
      grad.addColorStop(0, `rgb(${base + 4}, ${base + 8}, ${base + 18})`);
      grad.addColorStop(0.5, `rgb(${base + 1}, ${base + 4}, ${base + 12})`);
      grad.addColorStop(1, `rgb(${base + 5}, ${base + 9}, ${base + 20})`);
      dCtx.fillStyle = grad;
      dCtx.fillRect(x + pad, y + pad, step - pad * 2, step - pad * 2);

      // Precision chamfered rim highlight
      dCtx.strokeStyle = 'rgba(130, 175, 220, 0.08)';
      dCtx.lineWidth = 1.5;
      dCtx.strokeRect(x + pad + 1.5, y + pad + 1.5, step - pad * 2 - 3, step - pad * 2 - 3);

      // Subtle architectural micro-carbon weave inside each tile
      dCtx.fillStyle = 'rgba(255, 255, 255, 0.018)';
      for (let wy = y + pad + 4; wy < y + step - pad - 2; wy += 6) {
        dCtx.fillRect(x + pad + 3, wy, step - pad * 2 - 6, 1);
      }

      // Crisp beveled slab height profile
      hCtx.fillStyle = '#747474';
      hCtx.fillRect(x + pad - 1, y + pad - 1, step - pad * 2 + 2, step - pad * 2 + 2);
      const hVal = 185 + Math.floor(seed * 35);
      hCtx.fillStyle = `rgb(${hVal}, ${hVal}, ${hVal})`;
      hCtx.fillRect(x + pad + 2, y + pad + 2, step - pad * 2 - 4, step - pad * 2 - 4);

      // Calibrated PBR roughness (0.28..0.48 -> 72..124) & metalness (0.24..0.38 -> 62..97)
      const rVal = 74 + Math.floor(seed * 48);
      rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
      rCtx.fillRect(x + pad + 1, y + pad + 1, step - pad * 2 - 2, step - pad * 2 - 2);

      const mVal = 64 + Math.floor(seed * 32);
      mCtx.fillStyle = `rgb(${mVal}, ${mVal}, ${mVal})`;
      mCtx.fillRect(x + pad + 1, y + pad + 1, step - pad * 2 - 2, step - pad * 2 - 2);
    }
  }

  // Fine mineral & brushed micro-texture grain across all channels
  for (let i = 0; i < 3600; i++) {
    const px = hash2D(i * 1.13, i * 0.71) * size;
    const py = hash2D(i * 2.31, i * 1.57) * size;
    const w = 1.5 + hash2D(i, 9.1) * 4.5;
    const h = 1.0 + hash2D(i, 4.7) * 1.5;
    const light = hash2D(i, 3.3) > 0.52;

    dCtx.fillStyle = light ? 'rgba(140, 175, 220, 0.032)' : 'rgba(2, 4, 9, 0.16)';
    dCtx.fillRect(px, py, w, h);
    hCtx.fillStyle = light ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
    hCtx.fillRect(px, py, w, h);
    rCtx.fillStyle = light ? 'rgba(138,138,138,0.18)' : 'rgba(68,68,68,0.18)';
    rCtx.fillRect(px, py, w, h);
  }

  return {
    map: finalizeTexture(new THREE.CanvasTexture(diffC), true, repeatX, repeatY),
    normalMap: heightCanvasToNormalTexture(hgtC, 2.8, repeatX, repeatY),
    roughnessMap: finalizeTexture(new THREE.CanvasTexture(roughC), false, repeatX, repeatY),
    metalnessMap: finalizeTexture(new THREE.CanvasTexture(metalC), false, repeatX, repeatY)
  };
}

/**
 * Directional Brushed Titanium / Anodized Gunmetal PBR Texture Set
 */
export function createBrushedMetalTextures(repeatX = 2, repeatY = 2) {
  const size = 512;
  const diffC = document.createElement('canvas');
  const hgtC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  diffC.width = hgtC.width = roughC.width = size;
  diffC.height = hgtC.height = roughC.height = size;

  const d = diffC.getContext('2d');
  const h = hgtC.getContext('2d');
  const r = roughC.getContext('2d');

  d.fillStyle = '#8d99ae';
  d.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  r.fillStyle = '#4c4c4c';
  r.fillRect(0, 0, size, size);

  // Fine horizontal anisotropic brushed titanium streaks
  for (let i = 0; i < 1800; i++) {
    const y = hash2D(i * 1.9, 3.1) * size;
    const x = hash2D(i * 0.7, 7.3) * size;
    const len = 35 + hash2D(i * 2.1, 1.3) * 180;
    const bright = hash2D(i * 3.7, 5.9) > 0.48;

    d.fillStyle = bright ? 'rgba(235, 244, 255, 0.08)' : 'rgba(25, 34, 52, 0.09)';
    d.fillRect(x, y, len, 1.2);
    h.fillStyle = bright ? 'rgba(210, 210, 210, 0.14)' : 'rgba(55, 55, 55, 0.14)';
    h.fillRect(x, y, len, 1.2);
    r.fillStyle = bright ? 'rgba(64, 64, 64, 0.22)' : 'rgba(98, 98, 98, 0.22)';
    r.fillRect(x, y, len, 1.2);
  }

  // Subtle architectural panel seam
  d.strokeStyle = 'rgba(12, 18, 30, 0.35)';
  d.lineWidth = 2;
  d.strokeRect(1, 1, size - 2, size - 2);
  h.strokeStyle = '#282828';
  h.lineWidth = 3;
  h.strokeRect(1, 1, size - 2, size - 2);

  return {
    map: finalizeTexture(new THREE.CanvasTexture(diffC), true, repeatX, repeatY),
    normalMap: heightCanvasToNormalTexture(hgtC, 1.65, repeatX, repeatY),
    roughnessMap: finalizeTexture(new THREE.CanvasTexture(roughC), false, repeatX, repeatY)
  };
}

/**
 * Dark Veined Polished Obsidian Marble PBR Texture Set
 */
export function createObsidianMarbleTextures(repeatX = 2, repeatY = 2) {
  const size = 512;
  const diffC = document.createElement('canvas');
  const hgtC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  diffC.width = hgtC.width = roughC.width = size;
  diffC.height = hgtC.height = roughC.height = size;

  const d = diffC.getContext('2d');
  const h = hgtC.getContext('2d');
  const r = roughC.getContext('2d');

  const bg = d.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#0d111c');
  bg.addColorStop(0.5, '#131928');
  bg.addColorStop(1, '#0b0f18');
  d.fillStyle = bg;
  d.fillRect(0, 0, size, size);
  h.fillStyle = '#909090';
  h.fillRect(0, 0, size, size);
  r.fillStyle = '#3c3c3c'; // sleek honed marble (~0.24 roughness)
  r.fillRect(0, 0, size, size);

  // Elegant mineral silver-cyan & faint gold veins
  for (let v = 0; v < 22; v++) {
    const startX = hash2D(v * 3.1, 1.2) * size;
    const isGold = v % 7 === 0;
    d.strokeStyle = isGold ? 'rgba(255, 184, 77, 0.14)' : 'rgba(130, 170, 215, 0.11)';
    d.lineWidth = 0.8 + hash2D(v, 4.4) * 2.2;
    h.strokeStyle = 'rgba(115, 115, 115, 0.35)';
    h.lineWidth = d.lineWidth;
    r.strokeStyle = 'rgba(95, 95, 95, 0.35)';
    r.lineWidth = d.lineWidth;

    [d, h, r].forEach((ctx) => {
      ctx.beginPath();
      let cx = startX;
      ctx.moveTo(cx, 0);
      for (let y = 0; y <= size; y += 24) {
        cx += Math.sin(y * 0.025 + v * 1.9) * 14 + (hash2D(v, y) - 0.5) * 8;
        ctx.lineTo(cx, y);
      }
      ctx.stroke();
    });
  }

  return {
    map: finalizeTexture(new THREE.CanvasTexture(diffC), true, repeatX, repeatY),
    normalMap: heightCanvasToNormalTexture(hgtC, 1.4, repeatX, repeatY),
    roughnessMap: finalizeTexture(new THREE.CanvasTexture(roughC), false, repeatX, repeatY)
  };
}

export function createStoneTextures() {
  // Carved Architectural Obsidian Basalt Monolith Rock
  const size = 512;
  const rDiff = document.createElement('canvas');
  const rHeight = document.createElement('canvas');
  const rRough = document.createElement('canvas');
  rDiff.width = rHeight.width = rRough.width = size;
  rDiff.height = rHeight.height = rRough.height = size;
  const rd = rDiff.getContext('2d');
  const rh = rHeight.getContext('2d');
  const rr = rRough.getContext('2d');

  rd.fillStyle = '#0e1320';
  rd.fillRect(0, 0, size, size);
  rh.fillStyle = '#707070';
  rh.fillRect(0, 0, size, size);
  rr.fillStyle = '#787878';
  rr.fillRect(0, 0, size, size);

  for (let i = 0; i < 110; i++) {
    const y = hash2D(i * 1.7, 2.3) * size;
    const bh = 6 + hash2D(i * 3.1, 8.9) * 22;
    const v = 14 + Math.floor(hash2D(i * 5.3, 4.1) * 18);
    rd.fillStyle = `rgba(${v}, ${v + 4}, ${v + 14}, 0.65)`;
    rd.fillRect(0, y, size, bh);
    const hv = 55 + Math.floor(hash2D(i * 2.7, 9.4) * 145);
    rh.fillStyle = `rgba(${hv}, ${hv}, ${hv}, 0.6)`;
    rh.fillRect(0, y, size, bh);
    const rv = 84 + Math.floor(hash2D(i * 4.3, 1.9) * 62);
    rr.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.55)`;
    rr.fillRect(0, y, size, bh);
  }

  // Architectural vertical basalt fractures
  for (let i = 0; i < 14; i++) {
    const x = hash2D(i * 6.7, 3.3) * size;
    rd.fillStyle = 'rgba(4, 6, 12, 0.55)';
    rd.fillRect(x, 0, 2, size);
    rh.fillStyle = '#202020';
    rh.fillRect(x, 0, 3, size);
  }

  return {
    rockMap: finalizeTexture(new THREE.CanvasTexture(rDiff), true, 3, 2),
    rockNormal: heightCanvasToNormalTexture(rHeight, 3.2, 3, 2),
    rockRoughness: finalizeTexture(new THREE.CanvasTexture(rRough), false, 3, 2)
  };
}

export function createAchaemenidTextures() {
  // Neo-Persepolis Obsidian Cyber-Heritage Basalt Ashlar + Gilded Rosette Frieze
  const size = 512;
  const diff = document.createElement('canvas');
  const hgt = document.createElement('canvas');
  diff.width = hgt.width = size;
  diff.height = hgt.height = size;
  const d = diff.getContext('2d');
  const h = hgt.getContext('2d');

  // Subtle gilded bronze-amber mortar joints between dark basalt-obsidian blocks
  d.fillStyle = '#33281c';
  d.fillRect(0, 0, size, size);
  h.fillStyle = '#1c1c1c';
  h.fillRect(0, 0, size, size);

  const rows = 4;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 3;
    const cw = size / cols;
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off;
      const y = r * rh;
      const tone = Math.floor(hash2D(r + 3, c + 9) * 16);
      d.fillStyle = `rgb(${24 + tone}, ${26 + tone}, ${36 + Math.floor(tone * 1.15)})`;
      d.fillRect(x + 4, y + 4, cw - 8, rh - 8);
      d.strokeStyle = 'rgba(255, 184, 77, 0.22)';
      d.lineWidth = 1.5;
      d.strokeRect(x + 6, y + 6, cw - 12, rh - 12);

      h.fillStyle = `rgb(${182 + tone}, ${182 + tone}, ${182 + tone})`;
      h.fillRect(x + 4, y + 4, cw - 8, rh - 8);
    }
  }

  const stoneMap = finalizeTexture(new THREE.CanvasTexture(diff), true, 3, 3);
  const stoneNormal = heightCanvasToNormalTexture(hgt, 2.9, 3, 3);

  // Obsidian & Burnished Gold 12-Petal Persepolis Rosette Frieze
  const fDiff = document.createElement('canvas');
  const fHgt = document.createElement('canvas');
  fDiff.width = fHgt.width = 1024;
  fDiff.height = fHgt.height = 256;
  const fd = fDiff.getContext('2d');
  const fh = fHgt.getContext('2d');
  fd.fillStyle = '#111622';
  fd.fillRect(0, 0, 1024, 256);
  fh.fillStyle = '#383838';
  fh.fillRect(0, 0, 1024, 256);

  // Top & bottom gilded circuit borders
  fd.fillStyle = '#d99a3e';
  fd.fillRect(0, 14, 1024, 6);
  fd.fillRect(0, 236, 1024, 6);
  fd.fillStyle = 'rgba(0, 240, 255, 0.45)';
  fd.fillRect(0, 26, 1024, 2);
  fd.fillRect(0, 228, 1024, 2);
  fh.fillStyle = '#e0e0e0';
  fh.fillRect(0, 14, 1024, 6);
  fh.fillRect(0, 236, 1024, 6);

  const drawRosette = (ctx, cx, cy, r, col, petalCol, centerCol) => {
    ctx.save();
    ctx.strokeStyle = col;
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
      ctx.ellipse(r * 0.52, 0, r * 0.34, r * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = centerCol;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  for (let i = 0; i < 6; i++) {
    const cx = 85 + i * 170;
    drawRosette(fd, cx, 128, 66, '#ffb84d', '#b88236', '#00d8ec');
    drawRosette(fh, cx, 128, 66, '#ffffff', '#d8d8d8', '#ffffff');
  }
  const friezeMap = finalizeTexture(new THREE.CanvasTexture(fDiff), true);
  const friezeNormal = heightCanvasToNormalTexture(fHgt, 3.2);

  return { stoneMap, stoneNormal, friezeMap, friezeNormal };
}

export function createPersianTileTexture() {
  // Midnight Obsidian & Bioluminescent Cyan-Gold Girih Geometry Tile
  const size = 512;
  const c = document.createElement('canvas');
  const h = document.createElement('canvas');
  c.width = h.width = size;
  c.height = h.height = size;
  const ctx = c.getContext('2d');
  const hctx = h.getContext('2d');

  ctx.fillStyle = '#091224';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#404040';
  hctx.fillRect(0, 0, size, size);

  const step = 128;
  for (let gx = 0; gx < size; gx += step) {
    for (let gy = 0; gy < size; gy += step) {
      const cx = gx + step / 2, cy = gy + step / 2;
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(gx + 6, gy + 6, step - 12, step - 12);
      hctx.fillStyle = '#a8a8a8';
      hctx.fillRect(gx + 6, gy + 6, step - 12, step - 12);

      for (let k = 0; k < 2; k++) {
        ctx.save();
        hctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((k * Math.PI) / 4);
        hctx.translate(cx, cy);
        hctx.rotate((k * Math.PI) / 4);
        const s = step * 0.27;
        ctx.fillStyle = k === 0 ? '#0d2b45' : '#11213d';
        ctx.strokeStyle = k === 0 ? '#ffb84d' : '#00d4e8';
        ctx.lineWidth = 2.5;
        ctx.fillRect(-s, -s, s * 2, s * 2);
        ctx.strokeRect(-s, -s, s * 2, s * 2);
        hctx.fillStyle = '#ececec';
        hctx.fillRect(-s, -s, s * 2, s * 2);
        ctx.restore();
        hctx.restore();
      }
      ctx.fillStyle = '#7ceeff';
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return {
    map: finalizeTexture(new THREE.CanvasTexture(c), true, 2, 2),
    normalMap: heightCanvasToNormalTexture(h, 2.5, 2, 2)
  };
}

export function createIndustrialTextures() {
  // Precision Machined Carbon-Gunmetal Foundry Plates with Amber Rivets
  const size = 512;
  const c = document.createElement('canvas');
  const h = document.createElement('canvas');
  c.width = h.width = size;
  c.height = h.height = size;
  const ctx = c.getContext('2d');
  const hctx = h.getContext('2d');

  ctx.fillStyle = '#0d111a';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#181818';
  hctx.fillRect(0, 0, size, size);

  const step = 128;
  for (let x = 0; x < size; x += step) {
    for (let y = 0; y < size; y += step) {
      ctx.fillStyle = '#171d2b';
      ctx.fillRect(x + 4, y + 4, step - 8, step - 8);
      ctx.strokeStyle = 'rgba(139, 152, 173, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 6, y + 6, step - 12, step - 12);

      hctx.fillStyle = '#9a9a9a';
      hctx.fillRect(x + 4, y + 4, step - 8, step - 8);

      [[14, 14], [step - 14, 14], [14, step - 14], [step - 14, step - 14]].forEach(([rx, ry]) => {
        ctx.fillStyle = '#c8893c';
        ctx.beginPath();
        ctx.arc(x + rx, y + ry, 4.5, 0, Math.PI * 2);
        ctx.fill();
        hctx.fillStyle = '#ffffff';
        hctx.beginPath();
        hctx.arc(x + rx, y + ry, 4.5, 0, Math.PI * 2);
        hctx.fill();
      });
    }
  }

  return {
    map: finalizeTexture(new THREE.CanvasTexture(c), true, 4, 4),
    normalMap: heightCanvasToNormalTexture(h, 3.0, 4, 4)
  };
}

export function createGardenTextures() {
  // Midnight Obsidian Basalt Pavers + Nocturnal Emerald Cyber-Garden Moss
  const s = 512;
  const sc = document.createElement('canvas');
  const sh = document.createElement('canvas');
  sc.width = sh.width = s;
  sc.height = sh.height = s;
  const sd = sc.getContext('2d');
  const shm = sh.getContext('2d');

  sd.fillStyle = '#0c141d';
  sd.fillRect(0, 0, s, s);
  shm.fillStyle = '#242424';
  shm.fillRect(0, 0, s, s);

  const step = 128;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const x = c * step + ((r % 2) * 32) % 64;
      const y = r * step;
      const v = Math.floor(hash2D(r + 5, c + 13) * 14);
      sd.fillStyle = `rgb(${24 + v}, ${32 + v}, ${42 + v})`;
      sd.fillRect(x + 4, y + 4, step - 8, step - 8);
      sd.strokeStyle = 'rgba(0, 240, 255, 0.14)';
      sd.lineWidth = 1.5;
      sd.strokeRect(x + 6, y + 6, step - 12, step - 12);

      shm.fillStyle = `rgb(${180 + v}, ${180 + v}, ${180 + v})`;
      shm.fillRect(x + 4, y + 4, step - 8, step - 8);
    }
  }
  const stoneMap = finalizeTexture(new THREE.CanvasTexture(sc), true, 6, 5);
  const stoneNormal = heightCanvasToNormalTexture(sh, 2.8, 6, 5);

  const gc = document.createElement('canvas');
  gc.width = gc.height = 512;
  const gd = gc.getContext('2d');
  gd.fillStyle = '#0b2220';
  gd.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const x = hash2D(i * 1.1, 2.7) * 512;
    const y = hash2D(i * 3.3, 5.1) * 512;
    const tone = hash2D(i * 2.1, 7.9);
    if (tone < 0.48) gd.fillStyle = '#0f2d2a';
    else if (tone < 0.86) gd.fillStyle = '#16453f';
    else if (tone < 0.96) gd.fillStyle = '#20635a';
    else gd.fillStyle = tone < 0.985 ? '#38e8d8' : '#ffb84d';
    gd.fillRect(x, y, 3.0, 3.0);
  }
  const grassMap = finalizeTexture(new THREE.CanvasTexture(gc), true, 4, 3);

  return { stoneMap, stoneNormal, grassMap };
}

export function createLibraryFloorTexture() {
  // Quantum Research District Obsidian-Indigo Inlaid Floor
  const s = 512;
  const c = document.createElement('canvas');
  const h = document.createElement('canvas');
  c.width = h.width = s;
  c.height = h.height = s;
  const ctx = c.getContext('2d');
  const hctx = h.getContext('2d');
  ctx.fillStyle = '#0a0e1a';
  ctx.fillRect(0, 0, s, s);
  hctx.fillStyle = '#242424';
  hctx.fillRect(0, 0, s, s);
  const step = 128;
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const check = (r + col) % 2 === 0;
      ctx.fillStyle = check ? '#131a2c' : '#0f1524';
      ctx.fillRect(col * step + 4, r * step + 4, step - 8, step - 8);
      ctx.strokeStyle = check ? 'rgba(123, 97, 255, 0.25)' : 'rgba(0, 240, 255, 0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(col * step + 10, r * step + 10, step - 20, step - 20);
      hctx.fillStyle = check ? '#dcdcdc' : '#bcbcbc';
      hctx.fillRect(col * step + 4, r * step + 4, step - 8, step - 8);
    }
  }
  return {
    map: finalizeTexture(new THREE.CanvasTexture(c), true, 5, 5),
    normalMap: heightCanvasToNormalTexture(h, 2.4, 5, 5)
  };
}

// Smooth 30-point strictly monotonic polar control contour around throat center (u0=0.50, v0=0.55)
export const BUST_POLAR_CENTER = { u: 0.50, v: 0.55 };
export const BUST_POLAR_CTRL = [
  [0.658, 0.550], [0.692, 0.495], [0.726, 0.435], [0.748, 0.355],
  [0.742, 0.245], [0.712, 0.140], [0.630, 0.052], [0.520, 0.024],
  [0.415, 0.046], [0.335, 0.108], [0.290, 0.185], [0.282, 0.262],
  [0.254, 0.325], [0.252, 0.380], [0.280, 0.452], [0.302, 0.505],
  [0.318, 0.550], [0.275, 0.602], [0.155, 0.675], [0.055, 0.755],
  [0.105, 0.845], [0.235, 0.918], [0.365, 0.952], [0.500, 0.962],
  [0.635, 0.952], [0.765, 0.918], [0.895, 0.845], [0.945, 0.755],
  [0.845, 0.665], [0.720, 0.600]
];

const _ctrlPolar = BUST_POLAR_CTRL.map(([u, v]) => {
  const dx = u - BUST_POLAR_CENTER.u;
  const dy = -(v - BUST_POLAR_CENTER.v);
  let ang = Math.atan2(dy, dx);
  if (ang < 0) ang += Math.PI * 2;
  return { ang, r: Math.hypot(dx, dy) };
});

export function bustMaxRadiusAtAngle(theta) {
  const twoPi = Math.PI * 2;
  let a = ((theta % twoPi) + twoPi) % twoPi;
  const n = _ctrlPolar.length;

  let idx = n - 1;
  for (let i = 0; i < n; i++) {
    const a0 = _ctrlPolar[i].ang;
    const a1 = i === n - 1 ? _ctrlPolar[0].ang + twoPi : _ctrlPolar[i + 1].ang;
    const testA = (i === n - 1 && a < _ctrlPolar[0].ang) ? a + twoPi : a;
    if (testA >= a0 && testA <= a1) {
      idx = i;
      const t = (testA - a0) / Math.max(1e-6, a1 - a0);
      const r0 = _ctrlPolar[(idx - 1 + n) % n].r;
      const r1 = _ctrlPolar[idx].r;
      const r2 = _ctrlPolar[(idx + 1) % n].r;
      const r3 = _ctrlPolar[(idx + 2) % n].r;
      const t2 = t * t, t3 = t2 * t;
      return 0.5 * (
        (2 * r1) +
        (-r0 + r2) * t +
        (2 * r0 - 5 * r1 + 4 * r2 - r3) * t2 +
        (-r0 + 3 * r1 - 3 * r2 + r3) * t3
      );
    }
  }
  return _ctrlPolar[0].r;
}

const LUT_SIZE = 2048;
const _rMaxLUT = new Float32Array(LUT_SIZE);
for (let i = 0; i < LUT_SIZE; i++) {
  _rMaxLUT[i] = bustMaxRadiusAtAngle((i / LUT_SIZE) * Math.PI * 2);
}
function fastBustMaxRadius(dy, dx) {
  let a = Math.atan2(dy, dx);
  if (a < 0) a += Math.PI * 2;
  const idx = Math.min(LUT_SIZE - 1, Math.floor((a / (Math.PI * 2)) * LUT_SIZE));
  return _rMaxLUT[idx];
}

export function glassesRimMaskAt(u, v) {
  const tilt = 0.055;
  const ct = Math.cos(tilt), st = Math.sin(tilt);

  const dxL = u - 0.422, dyL = v - 0.353;
  const rxL = (dxL * ct + dyL * st) / 0.094;
  const ryL = (-dxL * st + dyL * ct) / 0.068;
  const rL = Math.hypot(rxL, ryL);
  const rimL = Math.max(0, 1 - Math.abs(rL - 1.0) / 0.095);

  const dxR = u - 0.633, dyR = v - 0.370;
  const rxR = (dxR * ct + dyR * st) / 0.090;
  const ryR = (-dxR * st + dyR * ct) / 0.066;
  const rR = Math.hypot(rxR, ryR);
  const rimR = Math.max(0, 1 - Math.abs(rR - 1.0) / 0.095);

  let bridge = 0;
  if (u >= 0.510 && u <= 0.548) {
    const bv = 0.347 + ((u - 0.510) / 0.038) * 0.008;
    bridge = Math.max(0, 1 - Math.abs(v - bv) / 0.011);
  }
  return Math.max(rimL, rimR, bridge * 0.85);
}

export function createArshiaStoneLikenessMaps(onDetailFieldReady) {
  const w = 1024, h = 1024;
  const albedoCanvas = document.createElement('canvas');
  const heightCanvas = document.createElement('canvas');
  albedoCanvas.width = heightCanvas.width = w;
  albedoCanvas.height = heightCanvas.height = h;
  const aCtx = albedoCanvas.getContext('2d');
  const hCtx = heightCanvas.getContext('2d');

  aCtx.fillStyle = '#dcd5c7';
  aCtx.fillRect(0, 0, w, h);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, w, h);

  const stoneAlbedo = finalizeTexture(new THREE.CanvasTexture(albedoCanvas), true);
  const stoneNormal = finalizeTexture(new THREE.CanvasTexture(heightCanvas), false);

  const img = new Image();
  img.onload = () => {
    const tmp = document.createElement('canvas');
    tmp.width = w; tmp.height = h;
    const tCtx = tmp.getContext('2d');

    const cropX = img.width * 0.216;
    const cropW = img.width * 0.618;
    const cropY = img.height * 0.030;
    const cropH = img.height * 0.920;
    tCtx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, w, h);

    const src = tCtx.getImageData(0, 0, w, h).data;
    const lumBuf = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const idx = i * 4;
      lumBuf[i] = (0.299 * src[idx] + 0.587 * src[idx + 1] + 0.114 * src[idx + 2]) / 255;
    }

    const dSize = 128;
    const detailGrid = new Float32Array(dSize * dSize);
    for (let gy = 0; gy < dSize; gy++) {
      const py = Math.min(h - 1, Math.round((gy / (dSize - 1)) * (h - 1)));
      for (let gx = 0; gx < dSize; gx++) {
        const px = Math.min(w - 1, Math.round((gx / (dSize - 1)) * (w - 1)));
        const cLum = lumBuf[py * w + px];
        const xL = Math.max(0, px - 14), xR = Math.min(w - 1, px + 14);
        const yU = Math.max(0, py - 14), yD = Math.min(h - 1, py + 14);
        const avg = 0.25 * (lumBuf[yU * w + px] + lumBuf[yD * w + px] + lumBuf[py * w + xL] + lumBuf[py * w + xR]);
        detailGrid[gy * dSize + gx] = cLum - avg;
      }
    }

    const aImg = aCtx.createImageData(w, h);
    const hImg = hCtx.createImageData(w, h);
    const ad = aImg.data;
    const hd = hImg.data;

    for (let y = 0; y < h; y++) {
      const v = y / (h - 1);
      const dy = -(v - BUST_POLAR_CENTER.v);
      for (let x = 0; x < w; x++) {
        const u = x / (w - 1);
        const dx = u - BUST_POLAR_CENTER.u;
        const r = Math.hypot(dx, dy);
        const rMax = fastBustMaxRadius(dy, dx);
        const insideFade = THREE.MathUtils.clamp((rMax - r) / 0.028, 0, 1);

        const p = y * w + x;
        const idx = p * 4;
        const rawL = lumBuf[p];
        const xL = Math.max(0, x - 7), xR = Math.min(w - 1, x + 7);
        const yU = Math.max(0, y - 7), yD = Math.min(h - 1, y + 7);
        const surround = 0.25 * (lumBuf[yU * w + x] + lumBuf[yD * w + x] + lumBuf[y * w + xL] + lumBuf[y * w + xR]);
        const highFreq = (rawL - surround) * insideFade;

        const lum = THREE.MathUtils.lerp(0.76, rawL, insideFade);
        const rimBoost = glassesRimMaskAt(u, v) * 0.16 * insideFade;
        const faceFocus = Math.exp(-(Math.pow((u - 0.52) / 0.24, 2) + Math.pow((v - 0.38) / 0.28, 2)));
        const grain = (hash2D(x * 1.1, y * 1.1) - 0.5) * 0.026 * (1 - faceFocus * 0.65);

        const liftedLum = Math.pow(Math.max(0, lum), 0.68);
        const stoneShade = 0.56 + liftedLum * 0.42 + highFreq * 0.48 + rimBoost + grain;

        ad[idx]     = Math.min(248, Math.max(112, Math.round(stoneShade * 230)));
        ad[idx + 1] = Math.min(241, Math.max(107, Math.round(stoneShade * 221)));
        ad[idx + 2] = Math.min(226, Math.max(98,  Math.round(stoneShade * 205)));
        ad[idx + 3] = 255;

        const hVal = 0.5 + (highFreq * 1.45 + (liftedLum - 0.55) * 0.36 + rimBoost * 1.35) * insideFade + grain * 0.5;
        const hv = Math.min(255, Math.max(0, Math.round(hVal * 255)));
        hd[idx] = hd[idx + 1] = hd[idx + 2] = hv;
        hd[idx + 3] = 255;
      }
    }
    aCtx.putImageData(aImg, 0, 0);
    hCtx.putImageData(hImg, 0, 0);

    const normTex = heightCanvasToNormalTexture(heightCanvas, 3.2);
    stoneNormal.image = normTex.image;
    stoneAlbedo.needsUpdate = true;
    stoneNormal.needsUpdate = true;

    if (onDetailFieldReady) {
      onDetailFieldReady({ dSize, detailGrid });
    }
  };
  img.src = './assets/arshia_portrait.webp?v=4.1';

  return { stoneAlbedo, stoneNormal };
}

/**
 * Upgraded Obsidian-Glass Holographic Monument Plaque Texture
 * Crisp razor-sharp typography on smoked obsidian glass with architectural corner brackets
 * and calibrated emissive channel (legible and clean under selective bloom!).
 */
export function createMonumentPlaqueTexture({
  eyebrow = '',
  title = '',
  lines = [],
  baseHex = '#090d16',
  borderHex = '#00f0ff',
  textHex = '#f1f5f9',
  accentHex = null,
  rtl = false
}) {
  const w = 1024, h = 560;
  const diff = document.createElement('canvas');
  const emis = document.createElement('canvas');
  diff.width = emis.width = w;
  diff.height = emis.height = h;
  const d = diff.getContext('2d');
  const e = emis.getContext('2d');

  const accent = accentHex || borderHex || '#00f0ff';

  // Deep smoked obsidian-glass gradient surface
  const bg = d.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#070a12');
  bg.addColorStop(0.5, '#0c1220');
  bg.addColorStop(1, '#080c16');
  d.fillStyle = bg;
  d.fillRect(0, 0, w, h);

  // Subtle architectural glass diagonal sheen + micro-grid
  d.fillStyle = 'rgba(255, 255, 255, 0.024)';
  d.beginPath();
  d.moveTo(0, 0);
  d.lineTo(w * 0.56, 0);
  d.lineTo(w * 0.34, h);
  d.lineTo(0, h);
  d.closePath();
  d.fill();

  d.strokeStyle = 'rgba(148, 184, 224, 0.045)';
  d.lineWidth = 1;
  for (let gx = 64; gx < w; gx += 64) {
    d.beginPath(); d.moveTo(gx, 28); d.lineTo(gx, h - 28); d.stroke();
  }
  for (let gy = 64; gy < h; gy += 64) {
    d.beginPath(); d.moveTo(28, gy); d.lineTo(w - 28, gy); d.stroke();
  }

  e.fillStyle = '#000000';
  e.fillRect(0, 0, w, h);

  const drawFitted = (ctx, txt, x, y, weight, size, maxW, fontStack) => {
    let s = size;
    ctx.font = `${weight} ${s}px ${fontStack}`;
    while (ctx.measureText(txt).width > maxW && s > 18) {
      s -= 2;
      ctx.font = `${weight} ${s}px ${fontStack}`;
    }
    ctx.fillText(txt, x, y);
  };

  const titleFont = rtl
    ? '"Vazirmatn", "Tahoma", "Segoe UI", system-ui, sans-serif'
    : '"Space Grotesk", "Inter", "Segoe UI", system-ui, sans-serif';
  const monoFont = rtl
    ? '"Vazirmatn", "Tahoma", system-ui, sans-serif'
    : '"JetBrains Mono", "Consolas", "Segoe UI", monospace';

  [d, e].forEach((ctx, idx) => {
    const isEmis = idx === 1;

    // Outer hairline titanium-glass frame
    ctx.strokeStyle = isEmis ? accent : 'rgba(200, 220, 245, 0.25)';
    ctx.lineWidth = isEmis ? 2.5 : 3;
    ctx.strokeRect(22, 22, w - 44, h - 44);

    // Top luminous header accent bar
    ctx.fillStyle = accent;
    ctx.fillRect(22, 22, w - 44, isEmis ? 5 : 6);

    // Architectural corner L-brackets
    const br = 34;
    ctx.strokeStyle = accent;
    ctx.lineWidth = isEmis ? 5 : 7;
    const corners = [
      [22, 22, 1, 1],
      [w - 22, 22, -1, 1],
      [22, h - 22, 1, -1],
      [w - 22, h - 22, -1, -1]
    ];
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * br);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * br, cy);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = rtl ? 'rtl' : 'ltr';

    // Eyebrow badge text
    ctx.fillStyle = accent;
    if (isEmis) { ctx.shadowColor = accent; ctx.shadowBlur = 6; }
    drawFitted(ctx, eyebrow, w / 2, 102, 700, 23, w - 130, monoFont);

    // Main Title (crisp white-platinum for effortless readability)
    ctx.shadowBlur = isEmis ? 4 : 0;
    ctx.fillStyle = isEmis ? '#e8f4ff' : (textHex || '#f8fafc');
    drawFitted(ctx, title, w / 2, 182, 800, 46, w - 116, titleFont);

    // Tapered central divider rule
    ctx.shadowBlur = 0;
    const divGrad = ctx.createLinearGradient(140, 0, w - 140, 0);
    divGrad.addColorStop(0, 'rgba(0,0,0,0)');
    divGrad.addColorStop(0.2, accent);
    divGrad.addColorStop(0.8, accent);
    divGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = divGrad;
    ctx.fillRect(140, 234, w - 280, 3);

    // Body lines
    ctx.fillStyle = isEmis ? '#c9daf0' : '#d6e3f5';
    const startY = lines.length === 1 ? 335 : 300;
    const lineGap = lines.length > 2 ? 52 : 62;
    lines.forEach((ln, i) => {
      drawFitted(ctx, ln, w / 2, startY + i * lineGap, 600, 27, w - 128, titleFont);
    });
  });

  return {
    map: finalizeTexture(new THREE.CanvasTexture(diff), true),
    emissiveMap: finalizeTexture(new THREE.CanvasTexture(emis), true)
  };
}

export function createQuranPageTexture() {
  const w = 1024, h = 768;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f5ecd4';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#0e2850';
  ctx.lineWidth = 24;
  ctx.strokeRect(30, 30, w - 60, h - 60);
  ctx.strokeStyle = '#e0aa3e';
  ctx.lineWidth = 8;
  ctx.strokeRect(48, 48, w - 96, h - 96);
  ctx.strokeRect(66, 66, w - 132, h - 132);

  ctx.fillStyle = '#123868';
  ctx.fillRect(100, 96, w - 200, 86);
  ctx.strokeStyle = '#f2c864';
  ctx.lineWidth = 4;
  ctx.strokeRect(100, 96, w - 200, 86);

  ctx.fillStyle = '#fdf0c4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 34px "Tahoma", "Segoe UI", serif';
  ctx.fillText('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', w / 2, 139);

  ctx.lineCap = 'round';
  for (let row = 0; row < 11; row++) {
    const y = 235 + row * 42;
    ctx.strokeStyle = 'rgba(212, 160, 56, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(110, y + 14);
    ctx.lineTo(w - 110, y + 14);
    ctx.stroke();
    ctx.strokeStyle = '#241b12';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    for (let x = 130; x <= w - 130; x += 22) {
      const wave = Math.sin(x * 0.14 + row * 1.3) * 5;
      if (x === 130) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
  return finalizeTexture(new THREE.CanvasTexture(c), true);
}

export function createNahjCalligraphyTexture(lang = 'EN') {
  const w = 1024, h = 600;
  const diff = document.createElement('canvas');
  const emis = document.createElement('canvas');
  diff.width = emis.width = w;
  diff.height = emis.height = h;
  const d = diff.getContext('2d');
  const e = emis.getContext('2d');

  const bg = d.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#070e1d');
  bg.addColorStop(0.5, '#0b182e');
  bg.addColorStop(1, '#081120');
  d.fillStyle = bg;
  d.fillRect(0, 0, w, h);
  e.fillStyle = '#000000';
  e.fillRect(0, 0, w, h);

  [d, e].forEach((ctx, idx) => {
    const glow = idx === 1;
    ctx.strokeStyle = '#ffb84d';
    ctx.lineWidth = glow ? 5 : 9;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = glow ? 3 : 5;
    ctx.strokeRect(44, 44, w - 88, h - 88);

    if (glow) { ctx.shadowColor = '#ffb84d'; ctx.shadowBlur = 7; }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = glow ? '#ffe6a3' : '#e0b458';

    if (lang === 'FA') {
      ctx.direction = 'rtl';
      ctx.font = '700 30px "Vazirmatn", "Tahoma", "Segoe UI", serif';
      ctx.fillText('«هُمْ عَيْشُ الْعِلْمِ، وَمَوْتُ الْجَهْلِ، يُخْبِرُكُمْ حِلْمُهُمْ عَنْ عِلْمِهِمْ»', w / 2, 125);
      ctx.fillStyle = glow ? '#9bf4ff' : '#85dbe8';
      ctx.font = '700 28px "Vazirmatn", "Tahoma", "Segoe UI", sans-serif';
      ctx.fillText('آنان مایه حیات دانش و مرگ نادانی‌اند؛', w / 2, 225);
      ctx.fillText('بردباری‌شان از دانش آنان خبر می‌دهد،', w / 2, 285);
      ctx.fillText('ظاهرشان از باطنشان، و سکوتشان از حکمت گفتارشان.', w / 2, 345);
      ctx.fillStyle = glow ? '#ffd070' : '#c8a052';
      ctx.font = '700 24px "Vazirmatn", "Tahoma", "Segoe UI", sans-serif';
      ctx.fillText('امیرالمؤمنین علی (ع) — نهج‌البلاغه، خطبه ۲۳۹ (ترجمه محمد دشتی)', w / 2, 465);
    } else {
      ctx.direction = 'ltr';
      ctx.font = '700 23px "Space Grotesk", "Segoe UI", system-ui, sans-serif';
      ctx.fillText('SACRED SANCTUARY · PURSUIT OF KNOWLEDGE & WISDOM', w / 2, 120);
      ctx.fillStyle = glow ? '#9bf4ff' : '#85dbe8';
      ctx.font = '600 28px "Space Grotesk", "Segoe UI", system-ui, sans-serif';
      ctx.fillText('“They are life for knowledge and death for ignorance.', w / 2, 225);
      ctx.fillText('Their forbearance tells you of their knowledge,', w / 2, 285);
      ctx.fillText('their outer self of their inner self, and their silence of wisdom.”', w / 2, 345);
      ctx.fillStyle = glow ? '#ffd070' : '#c8a052';
      ctx.font = '700 21px "JetBrains Mono", "Segoe UI", system-ui, sans-serif';
      ctx.fillText('IMAM ALI (AS) — NAHJ AL-BALAGHA, SERMON 238 (239 SUBHI AL-SALIH)', w / 2, 465);
    }
  });

  return {
    map: finalizeTexture(new THREE.CanvasTexture(diff), true),
    emissiveMap: finalizeTexture(new THREE.CanvasTexture(emis), true)
  };
}

export function createSoftParticleTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(210,245,255,0.82)');
  g.addColorStop(0.62, 'rgba(120,210,255,0.28)');
  g.addColorStop(1, 'rgba(0,180,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return finalizeTexture(new THREE.CanvasTexture(c), true);
}
