/**
 * ELYSIUM — High-Craft Seamless Procedural PBR Texture Generator
 * Generates crisp 512x512 CanvasTexture sets (albedo + Sobel normalMap + roughnessMap + emissiveMap)
 * deterministically at zero network/bundle cost, cached globally for max GPU efficiency.
 */
import * as THREE from 'three';

let MAX_ANISO = 8;
export function setProceduralAnisotropy(n) {
  MAX_ANISO = Math.max(1, Math.min(4, n || 4));
}

const pbrCache = new Map();
const texCache = new Map();

// Fast deterministic PRNG (Mulberry32)
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Tileable value noise grid
function makeNoiseField(size, period, seed) {
  const rand = mulberry32(seed);
  const grid = new Float32Array(period * period);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const gy = (y / size) * period;
    const y0 = Math.floor(gy) % period;
    const y1 = (y0 + 1) % period;
    const fy = gy - Math.floor(gy);
    const sy = fy * fy * (3 - 2 * fy);
    for (let x = 0; x < size; x++) {
      const gx = (x / size) * period;
      const x0 = Math.floor(gx) % period;
      const x1 = (x0 + 1) % period;
      const fx = gx - Math.floor(gx);
      const sx = fx * fx * (3 - 2 * fx);
      const a = grid[y0 * period + x0];
      const b = grid[y0 * period + x1];
      const c = grid[y1 * period + x0];
      const d = grid[y1 * period + x1];
      out[y * size + x] = (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
    }
  }
  return out;
}

function makeFbm(size, seed, octaves = [4, 8, 16, 32, 64]) {
  const res = new Float32Array(size * size);
  let amp = 0.5;
  let norm = 0;
  octaves.forEach((p, idx) => {
    const f = makeNoiseField(size, p, seed + idx * 131);
    for (let i = 0; i < res.length; i++) res[i] += f[i] * amp;
    norm += amp;
    amp *= 0.52;
  });
  for (let i = 0; i < res.length; i++) res[i] /= norm;
  return res;
}

// Tileable cellular Voronoi edge distance (great for flagstones, ice cracks, basalt plates, magma!)
function makeVoronoi(size, cells, seed) {
  const rand = mulberry32(seed);
  const ptsX = new Float32Array(cells * cells);
  const ptsY = new Float32Array(cells * cells);
  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      const idx = gy * cells + gx;
      ptsX[idx] = gx + 0.14 + rand() * 0.72;
      ptsY[idx] = gy + 0.14 + rand() * 0.72;
    }
  }
  const edge = new Float32Array(size * size);
  const cellId = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const fy = (y / size) * cells;
    const cy = Math.floor(fy);
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells;
      const cx = Math.floor(fx);
      let d1 = 9e9, d2 = 9e9, id = 0;
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const nx = ((cx + ox) % cells + cells) % cells;
          const ny = ((cy + oy) % cells + cells) % cells;
          const i = ny * cells + nx;
          let px = ptsX[i] + (cx + ox - nx);
          let py = ptsY[i] + (cy + oy - ny);
          const d = Math.hypot(fx - px, fy - py);
          if (d < d1) { d2 = d1; d1 = d; id = i / (cells * cells); }
          else if (d < d2) { d2 = d; }
        }
      }
      edge[y * size + x] = Math.min(1, d2 - d1);
      cellId[y * size + x] = id;
    }
  }
  return { edge, cellId };
}

function finalizeTex(canvas, { repeatX = 1, repeatY = 1, srgb = true, clamp = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = MAX_ANISO;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function heightToNormalCanvas(height, size, strength = 2.6) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (height[y * size + xp] - height[y * size + xm]) * strength;
      const dy = (height[yp * size + x] - height[ym * size + x]) * strength;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const o = (y * size + x) * 4;
      d[o]     = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      d[o + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      d[o + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function pixelsToCanvas(size, painter) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  painter(img.data, size);
  ctx.putImageData(img, 0, 0);
  return c;
}

const clamp255 = (v) => Math.max(0, Math.min(255, Math.round(v)));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

function buildSet(key, size, repeatX, repeatY, genFn) {
  const effSize = Math.min(size, 256); // 256 tiled 6-8x with max anisotropy = crisp 1:1 texel density + 4x faster boot!
  const cacheKey = `${key}|${repeatX}|${repeatY}`;
  if (pbrCache.has(cacheKey)) return pbrCache.get(cacheKey);
  const raw = genFn(effSize);
  const out = {
    map: finalizeTex(raw.albedo, { repeatX, repeatY, srgb: true }),
    normalMap: finalizeTex(heightToNormalCanvas(raw.height, effSize, raw.strength ?? 3.0), { repeatX, repeatY, srgb: false }),
    roughnessMap: raw.rough ? finalizeTex(raw.rough, { repeatX, repeatY, srgb: false }) : null,
    emissiveMap: raw.emissive ? finalizeTex(raw.emissive, { repeatX, repeatY, srgb: true }) : null
  };
  pbrCache.set(cacheKey, out);
  return out;
}

/** Brushed Engraved Celestial Gold Trim */
export function getGoldTrimPbr(rx = 2, ry = 2) {
  return buildSet('gold_trim', 256, rx, ry, (S) => {
    const fbm = makeFbm(S, 101, [4, 16, 32]);
    const h = new Float32Array(S * S);
    const albedo = pixelsToCanvas(S, (d) => {
      for (let y = 0; y < S; y++) {
        const streak = Math.sin(y * 0.55) * 0.08 + Math.sin(y * 1.9) * 0.05;
        const border = (y % 64 < 3 || y % 64 > 61) ? 0.25 : 0;
        for (let x = 0; x < S; x++) {
          const i = y * S + x;
          const n = fbm[i];
          const v = 0.78 + n * 0.24 + streak - border;
          h[i] = Math.max(0, Math.min(1, 0.5 + streak * 0.6 + n * 0.3 - border * 1.2));
          const o = i * 4;
          d[o] = clamp255(242 * v);
          d[o + 1] = clamp255(194 * v);
          d[o + 2] = clamp255(84 * v);
          d[o + 3] = 255;
        }
      }
    });
    const rough = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const rv = clamp255(lerp(36, 95, 1 - h[i]));
        d[i * 4] = rv; d[i * 4 + 1] = rv; d[i * 4 + 2] = rv; d[i * 4 + 3] = 255;
      }
    });
    return { albedo, height: h, rough, strength: 1.8 };
  });
}

/** Deeply Furrowed Warm Bark */
export function getBarkPbr(rx = 2, ry = 3) {
  return buildSet('bark', 256, rx, ry, (S) => {
    const fbm = makeFbm(S, 211, [4, 8, 16, 32]);
    const h = new Float32Array(S * S);
    const albedo = pixelsToCanvas(S, (d) => {
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const i = y * S + x;
          const ridge = Math.abs(Math.sin((x / S) * Math.PI * 16 + fbm[i] * 3.8));
          const moss = smoothstep(0.68, 0.9, fbm[((y + 32) % S) * S + x]);
          h[i] = ridge * 0.72 + fbm[i] * 0.28;
          const o = i * 4;
          d[o] = clamp255(lerp(lerp(56, 118, h[i]), 62, moss * 0.55));
          d[o + 1] = clamp255(lerp(lerp(36, 80, h[i]), 118, moss * 0.65));
          d[o + 2] = clamp255(lerp(lerp(22, 52, h[i]), 54, moss * 0.45));
          d[o + 3] = 255;
        }
      }
    });
    return { albedo, height: h, strength: 4.2 };
  });
}

/** Verdant Mossy Flagstones */
export function getVerdantFloorPbr(rx = 7, ry = 7) {
  return buildSet('verdant_floor', 512, rx, ry, (S) => {
    const fbm = makeFbm(S, 307);
    const vor = makeVoronoi(S, 6, 313);
    const h = new Float32Array(S * S);
    const albedo = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const crack = smoothstep(0.0, 0.08, vor.edge[i]);
        const n = fbm[i];
        const mossMask = smoothstep(0.18, 0.02, vor.edge[i]) + smoothstep(0.62, 0.88, n) * 0.45;
        const m = Math.max(0, Math.min(1, mossMask));
        const stoneBase = lerp(0.55, 0.95, vor.cellId[i] * 0.45 + n * 0.55);
        h[i] = crack * (0.58 + n * 0.35);
        const o = i * 4;
        d[o] = clamp255(lerp(148 * stoneBase, 44 + n * 48, m));
        d[o + 1] = clamp255(lerp(168 * stoneBase, 128 + n * 62, m));
        d[o + 2] = clamp255(lerp(132 * stoneBase, 52 + n * 38, m));
        d[o + 3] = 255;
      }
    });
    const rough = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const rv = clamp255(lerp(225, 165, h[i]));
        d[i * 4] = rv; d[i * 4 + 1] = rv; d[i * 4 + 2] = rv; d[i * 4 + 3] = 255;
      }
    });
    return { albedo, height: h, rough, strength: 3.4 };
  });
}

/** Infernal Scorched Basalt with Glowing Magma Cracks */
export function getInfernalBasaltPbr(rx = 6, ry = 6) {
  return buildSet('infernal_basalt', 512, rx, ry, (S) => {
    const fbm = makeFbm(S, 409);
    const vor = makeVoronoi(S, 7, 421);
    const h = new Float32Array(S * S);
    const albedo = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const lava = smoothstep(0.08, 0.015, vor.edge[i]);
        const n = fbm[i];
        h[i] = (1 - lava) * (0.48 + n * 0.45);
        const ash = lerp(30, 74, n * 0.7 + vor.cellId[i] * 0.3);
        const o = i * 4;
        d[o] = clamp255(lerp(ash + 6, 255, lava));
        d[o + 1] = clamp255(lerp(ash - 4, 118 + n * 92, lava));
        d[o + 2] = clamp255(lerp(ash - 2, 26, lava));
        d[o + 3] = 255;
      }
    });
    const emissive = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const lava = smoothstep(0.085, 0.012, vor.edge[i]);
        const heat = lava * (0.72 + fbm[i] * 0.45);
        const o = i * 4;
        d[o] = clamp255(255 * heat);
        d[o + 1] = clamp255(112 * heat * heat);
        d[o + 2] = clamp255(22 * heat * heat);
        d[o + 3] = 255;
      }
    });
    return { albedo, height: h, emissive, strength: 4.0 };
  });
}

/** Swirling Molten Lava Sea (animated UV scroll!) */
export function getLavaSeaPbr(rx = 4, ry = 4) {
  return buildSet('lava_sea', 256, rx, ry, (S) => {
    const fbm = makeFbm(S, 457, [3, 6, 12, 24]);
    const h = new Float32Array(S * S);
    const albedo = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const n = fbm[i];
        const hot = smoothstep(0.28, 0.78, n);
        h[i] = n;
        const o = i * 4;
        d[o] = clamp255(lerp(98, 255, hot));
        d[o + 1] = clamp255(lerp(20, 198, Math.pow(hot, 1.35)));
        d[o + 2] = clamp255(lerp(8, 48, Math.pow(hot, 2.2)));
        d[o + 3] = 255;
      }
    });
    return { albedo, height: h, strength: 2.0 };
  });
}

/** Frozen Fractured Glacial Ice */
export function getFrozenIcePbr(rx = 5, ry = 5) {
  return buildSet('frozen_ice', 512, rx, ry, (S) => {
    const fbm = makeFbm(S, 509);
    const vor = makeVoronoi(S, 5, 521);
    const h = new Float32Array(S * S);
    const albedo = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const vein = smoothstep(0.05, 0.008, vor.edge[i]);
        const n = fbm[i];
        const facet = vor.cellId[i] * 0.25;
        h[i] = (1 - vein) * (0.62 + n * 0.3);
        const o = i * 4;
        d[o] = clamp255(lerp(132 + n * 65 + facet * 55, 232, vein));
        d[o + 1] = clamp255(lerp(204 + n * 42 + facet * 25, 252, vein));
        d[o + 2] = clamp255(lerp(236 + n * 18, 255, vein));
        d[o + 3] = 255;
      }
    });
    const rough = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const vein = smoothstep(0.05, 0.008, vor.edge[i]);
        const rv = clamp255(lerp(26, 175, Math.max(vein, fbm[i] * 0.35)));
        d[i * 4] = rv; d[i * 4 + 1] = rv; d[i * 4 + 2] = rv; d[i * 4 + 3] = 255;
      }
    });
    return { albedo, height: h, rough, strength: 3.1 };
  });
}

/** Abyssal Seabed with Glowing Bioluminescent Caustics */
export function getAbyssalSeabedPbr(rx = 6, ry = 6) {
  return buildSet('abyssal_bed', 512, rx, ry, (S) => {
    const fbm = makeFbm(S, 601);
    const vor = makeVoronoi(S, 8, 613);
    const h = new Float32Array(S * S);
    const albedo = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const caust = smoothstep(0.11, 0.015, vor.edge[i]);
        const n = fbm[i];
        h[i] = n * 0.72 + (1 - caust) * 0.25;
        const o = i * 4;
        d[o] = clamp255(lerp(16 + n * 20, 74, caust));
        d[o + 1] = clamp255(lerp(42 + n * 38, 198, caust));
        d[o + 2] = clamp255(lerp(82 + n * 48, 255, caust));
        d[o + 3] = 255;
      }
    });
    const emissive = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const caust = smoothstep(0.095, 0.01, vor.edge[i]);
        const o = i * 4;
        d[o] = clamp255(36 * caust);
        d[o + 1] = clamp255(168 * caust);
        d[o + 2] = clamp255(255 * caust);
        d[o + 3] = 255;
      }
    });
    return { albedo, height: h, emissive, strength: 2.8 };
  });
}

/** Bioluminescent Coral Texture */
export function getCoralPbr(rx = 2, ry = 2) {
  return buildSet('coral', 256, rx, ry, (S) => {
    const fbm = makeFbm(S, 643, [6, 12, 24]);
    const h = new Float32Array(S * S);
    const albedo = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const n = fbm[i];
        const pore = smoothstep(0.32, 0.72, n);
        h[i] = pore;
        const o = i * 4;
        d[o] = clamp255(lerp(22, 68, pore));
        d[o + 1] = clamp255(lerp(72, 168, pore));
        d[o + 2] = clamp255(lerp(158, 242, pore));
        d[o + 3] = 255;
      }
    });
    return { albedo, height: h, strength: 3.4 };
  });
}

/** Forgotten Golden Desert Sandstone & Carved Ashlar Blocks */
export function getSandstonePbr(rx = 6, ry = 6) {
  return buildSet('sandstone', 512, rx, ry, (S) => {
    const fbm = makeFbm(S, 709);
    const h = new Float32Array(S * S);
    const albedo = pixelsToCanvas(S, (d) => {
      for (let y = 0; y < S; y++) {
        const blockH = Math.max(16, Math.round(S / 8));
        const row = Math.floor(y / blockH);
        const mortY = (y % blockH < 2) ? 1 : 0;
        const offX = (row % 2) * blockH;
        for (let x = 0; x < S; x++) {
          const i = y * S + x;
          const mortX = ((x + offX) % (blockH * 2) < 2) ? 1 : 0;
          const mort = Math.max(mortX, mortY);
          const ripple = Math.sin((y / S) * Math.PI * 24 + fbm[i] * 2.5) * 0.12;
          const n = fbm[i];
          h[i] = (1 - mort) * (0.55 + n * 0.35 + ripple);
          const v = lerp(0.76, 1.08, n + ripple * 0.5) * (mort ? 0.58 : 1.0);
          const o = i * 4;
          d[o] = clamp255(214 * v);
          d[o + 1] = clamp255(168 * v);
          d[o + 2] = clamp255(94 * v);
          d[o + 3] = 255;
        }
      }
    });
    return { albedo, height: h, strength: 3.4 };
  });
}

/** Storm Etched Slate with Violet Lightning Fissures */
export function getStormSlatePbr(rx = 6, ry = 6) {
  return buildSet('storm_slate', 512, rx, ry, (S) => {
    const fbm = makeFbm(S, 809);
    const vor = makeVoronoi(S, 7, 821);
    const h = new Float32Array(S * S);
    const albedo = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const arc = smoothstep(0.055, 0.009, vor.edge[i]);
        const n = fbm[i];
        h[i] = (1 - arc) * (0.5 + n * 0.42);
        const o = i * 4;
        d[o] = clamp255(lerp(42 + n * 38, 214, arc));
        d[o + 1] = clamp255(lerp(36 + n * 32, 152, arc));
        d[o + 2] = clamp255(lerp(72 + n * 48, 255, arc));
        d[o + 3] = 255;
      }
    });
    const emissive = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const arc = smoothstep(0.055, 0.008, vor.edge[i]);
        const o = i * 4;
        d[o] = clamp255(184 * arc);
        d[o + 1] = clamp255(104 * arc);
        d[o + 2] = clamp255(255 * arc);
        d[o + 3] = 255;
      }
    });
    return { albedo, height: h, emissive, strength: 3.8 };
  });
}

/** Corrupted Mirror-Obsidian with Gold & Amethyst Cracks */
export function getVoidObsidianPbr(rx = 5, ry = 5) {
  return buildSet('void_obsidian', 512, rx, ry, (S) => {
    const fbm = makeFbm(S, 907);
    const vor = makeVoronoi(S, 6, 919);
    const h = new Float32Array(S * S);
    const albedo = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const crack = smoothstep(0.055, 0.008, vor.edge[i]);
        const n = fbm[i];
        const isGold = n > 0.56 ? 1 : 0;
        h[i] = (1 - crack) * (0.58 + n * 0.35);
        const o = i * 4;
        d[o] = clamp255(lerp(20 + n * 24, isGold ? 255 : 196, crack));
        d[o + 1] = clamp255(lerp(14 + n * 18, isGold ? 228 : 96, crack));
        d[o + 2] = clamp255(lerp(42 + n * 34, isGold ? 132 : 255, crack));
        d[o + 3] = 255;
      }
    });
    const emissive = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const crack = smoothstep(0.055, 0.008, vor.edge[i]);
        const isGold = fbm[i] > 0.56 ? 1 : 0;
        const o = i * 4;
        d[o] = clamp255((isGold ? 255 : 178) * crack);
        d[o + 1] = clamp255((isGold ? 216 : 64) * crack);
        d[o + 2] = clamp255((isGold ? 112 : 255) * crack);
        d[o + 3] = 255;
      }
    });
    const rough = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const rv = clamp255(lerp(24, 118, fbm[i]));
        d[i * 4] = rv; d[i * 4 + 1] = rv; d[i * 4 + 2] = rv; d[i * 4 + 3] = 255;
      }
    });
    return { albedo, height: h, rough, emissive, strength: 3.4 };
  });
}

/** Faceted Rune-Engraved Crystal Texture for Enemies & All 8 Bosses */
export function getCrystalEnemyPbr() {
  return buildSet('crystal_enemy', 256, 1, 1, (S) => {
    const fbm = makeFbm(S, 1013, [4, 8, 16]);
    const vor = makeVoronoi(S, 5, 1019);
    const h = new Float32Array(S * S);
    const albedo = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const facetEdge = smoothstep(0.08, 0.01, vor.edge[i]);
        const v = lerp(0.76, 1.15, vor.cellId[i] * 0.6 + fbm[i] * 0.4) + facetEdge * 0.28;
        h[i] = (1 - facetEdge * 0.4) * (0.55 + vor.cellId[i] * 0.4);
        const c = clamp255(218 * v);
        d[i * 4] = c; d[i * 4 + 1] = c; d[i * 4 + 2] = c; d[i * 4 + 3] = 255;
      }
    });
    const emissive = pixelsToCanvas(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const glow = smoothstep(0.065, 0.006, vor.edge[i]);
        const g = clamp255(255 * glow);
        d[i * 4] = g; d[i * 4 + 1] = g; d[i * 4 + 2] = g; d[i * 4 + 3] = 255;
      }
    });
    return { albedo, height: h, emissive, strength: 4.0 };
  });
}

/** Ornate Cathedral Stained-Glass Window Texture (Grand Hall!) */
export function getStainedGlassTex() {
  if (texCache.has('stained_glass')) return texCache.get('stained_glass');
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#ffe998');
  grad.addColorStop(0.24, '#7be8ff');
  grad.addColorStop(0.65, '#3b9eff');
  grad.addColorStop(1, '#1a3b96');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Diamond leadlight lattice
  ctx.strokeStyle = 'rgba(20,30,58,0.65)';
  ctx.lineWidth = 4;
  for (let y = -256; y < 768; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y + 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(256, y); ctx.lineTo(0, y + 256); ctx.stroke();
  }
  // Radiant golden rose medallion
  const cx = 128, cy = 152;
  const rGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 78);
  rGrad.addColorStop(0, '#ffffff');
  rGrad.addColorStop(0.45, '#ffe684');
  rGrad.addColorStop(1, 'rgba(96,214,255,0)');
  ctx.fillStyle = rGrad;
  ctx.beginPath(); ctx.arc(cx, cy, 78, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8ba4a';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
    ctx.lineTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62);
    ctx.stroke();
  }
  const tex = finalizeTex(c, { srgb: true, clamp: true });
  texCache.set('stained_glass', tex);
  return tex;
}

/** Woven Sapphire Royal Carpet with Embroidered Gold Filigree */
export function getRoyalCarpetTex() {
  if (texCache.has('royal_carpet')) return texCache.get('royal_carpet');
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#183e94';
  ctx.fillRect(0, 0, 256, 512);
  // Subtle woven grain
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = 0; y < 512; y += 4) ctx.fillRect(0, y, 256, 1);
  for (let x = 0; x < 256; x += 4) ctx.fillRect(x, 0, 1, 512);
  // Ornate gold double-trim borders & center diamond motif
  ctx.strokeStyle = '#ecc258';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 0, 232, 512);
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 0, 204, 512);
  for (let y = 64; y < 512; y += 128) {
    ctx.fillStyle = '#204eb8';
    ctx.beginPath();
    ctx.moveTo(128, y - 42); ctx.lineTo(176, y); ctx.lineTo(128, y + 42); ctx.lineTo(80, y); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2cc64';
    ctx.beginPath(); ctx.arc(128, y, 8, 0, Math.PI * 2); ctx.fill();
  }
  const tex = finalizeTex(c, { repeatX: 1, repeatY: 4, srgb: true });
  texCache.set('royal_carpet', tex);
  return tex;
}

/** Crisp Carved Arcane Rune Ring for Boss Arenas */
export function getRuneRingTex(hexColor = '#70ffaa') {
  const key = `rune_ring_${hexColor}`;
  if (texCache.has(key)) return texCache.get(key);
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const cx = S / 2, cy = S / 2;
  ctx.clearRect(0, 0, S, S);
  ctx.strokeStyle = hexColor;
  ctx.shadowColor = hexColor;
  ctx.shadowBlur = 14;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, 224, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 198, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 128, 0, Math.PI * 2); ctx.stroke();
  // Star / glyph spokes
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.lineWidth = i % 3 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 198, cy + Math.sin(a) * 198);
    ctx.lineTo(cx + Math.cos(a) * 224, cy + Math.sin(a) * 224);
    ctx.stroke();
    if (i % 6 === 0) {
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 128, cy + Math.sin(a) * 128);
      ctx.lineTo(cx + Math.cos(a) * 198, cy + Math.sin(a) * 198);
      ctx.stroke();
    }
  }
  const tex = finalizeTex(c, { srgb: true, clamp: true });
  texCache.set(key, tex);
  return tex;
}
