/**
 * 3DBridge Tools — Pure-Node Organic Geometry Sculpting Library
 * Provides lofted organic cross-sections, smooth curved hair/cloth ribbons,
 * rotational lathe, beveled polygon extrusions, Catmull-Rom interpolation,
 * Taubin smoothing, smooth vertex normals, and skeletal weight binding.
 */

export function v3(x = 0, y = 0, z = 0) { return [x, y, z]; }
export function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
export function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
export function vScale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
export function vCross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
export function vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
export function vNorm(a) {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
export function lerp(a, b, t) { return a + (b - a) * t; }

/** Catmull-Rom spline interpolation for array of 3D points */
export function catmullRom3(pts, samples) {
  const n = pts.length;
  if (n < 2) return pts.slice();
  const out = [];
  for (let i = 0; i <= samples; i++) {
    const u = (i / samples) * (n - 1);
    const seg = Math.min(n - 2, Math.floor(u));
    const t = u - seg;
    const p0 = pts[Math.max(0, seg - 1)];
    const p1 = pts[seg];
    const p2 = pts[Math.min(n - 1, seg + 1)];
    const p3 = pts[Math.min(n - 1, seg + 2)];
    const t2 = t * t, t3 = t2 * t;
    out.push([
      0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      0.5 * ((2 * p1[2]) + (-p0[2] + p2[2]) * t + (2 * p0[2] - 5 * p1[2] + 4 * p2[2] - p3[2]) * t2 + (-p0[2] + 3 * p1[2] - 3 * p2[2] + p3[2]) * t3)
    ]);
  }
  return out;
}

/** Create empty geometry buffer */
export function newGeom() {
  return { pos: [], nrm: [], uv: [], idx: [], joints: [], weights: [] };
}

/** Compute area-weighted smooth vertex normals */
export function computeSmoothNormals(geom) {
  const nVerts = geom.pos.length / 3;
  geom.nrm = new Array(nVerts * 3).fill(0);
  for (let i = 0; i < geom.idx.length; i += 3) {
    const a = geom.idx[i] * 3, b = geom.idx[i + 1] * 3, c = geom.idx[i + 2] * 3;
    const ax = geom.pos[a], ay = geom.pos[a + 1], az = geom.pos[a + 2];
    const e1x = geom.pos[b] - ax, e1y = geom.pos[b + 1] - ay, e1z = geom.pos[b + 2] - az;
    const e2x = geom.pos[c] - ax, e2y = geom.pos[c + 1] - ay, e2z = geom.pos[c + 2] - az;
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    geom.nrm[a] += nx; geom.nrm[a + 1] += ny; geom.nrm[a + 2] += nz;
    geom.nrm[b] += nx; geom.nrm[b + 1] += ny; geom.nrm[b + 2] += nz;
    geom.nrm[c] += nx; geom.nrm[c + 1] += ny; geom.nrm[c + 2] += nz;
  }
  for (let i = 0; i < nVerts; i++) {
    const o = i * 3;
    const l = Math.hypot(geom.nrm[o], geom.nrm[o + 1], geom.nrm[o + 2]) || 1;
    geom.nrm[o] /= l; geom.nrm[o + 1] /= l; geom.nrm[o + 2] /= l;
  }
  return geom;
}

/** Merge src geometry into dst with optional transform & uniform/callback skin weight */
export function appendGeom(dst, src, { skinFn = null, offset = [0, 0, 0] } = {}) {
  const base = dst.pos.length / 3;
  const nVerts = src.pos.length / 3;
  for (let i = 0; i < nVerts; i++) {
    const o = i * 3;
    const px = src.pos[o] + offset[0];
    const py = src.pos[o + 1] + offset[1];
    const pz = src.pos[o + 2] + offset[2];
    dst.pos.push(px, py, pz);
    dst.nrm.push(src.nrm[o], src.nrm[o + 1], src.nrm[o + 2]);
    dst.uv.push(src.uv[i * 2] ?? 0, src.uv[i * 2 + 1] ?? 0);
    if (skinFn) {
      const [j, w] = skinFn(px, py, pz);
      dst.joints.push(j[0], j[1], j[2], j[3]);
      dst.weights.push(w[0], w[1], w[2], w[3]);
    } else if (src.joints && src.joints.length) {
      dst.joints.push(src.joints[i * 4], src.joints[i * 4 + 1], src.joints[i * 4 + 2], src.joints[i * 4 + 3]);
      dst.weights.push(src.weights[i * 4], src.weights[i * 4 + 1], src.weights[i * 4 + 2], src.weights[i * 4 + 3]);
    }
  }
  for (let i = 0; i < src.idx.length; i++) dst.idx.push(src.idx[i] + base);
  return dst;
}

/**
 * Superellipse cross-section helper (p=2 is ellipse, p=4..6 is soft bevelled Roblox/anime block!)
 */
export function superellipseRing(rx, rz, p = 2, segs = 20, { y = 0, cx = 0, cz = 0, pleatAmp = 0, pleatFreq = 0, pinchBack = 0 } = {}) {
  const ring = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const sx = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / p);
    const sz = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / p);
    const wave = pleatAmp ? 1 + pleatAmp * Math.sin(a * pleatFreq) : 1;
    const x = cx + sx * rx * wave;
    let z = cz + sz * rz * wave;
    if (pinchBack && sa < 0) z *= (1 - pinchBack * Math.abs(sa));
    ring.push([x, y, z]);
  }
  return ring;
}

/**
 * Loft smoothly through a stack of closed 3D rings (each ring has same vertex count).
 * Generates clean cylindrical UVs, optional rounded bottom/top caps, and smooth normals.
 */
export function loftRings(rings, { capBottom = true, capTop = true, closeLoop = false, flipWinding = false } = {}) {
  const g = newGeom();
  const nRings = rings.length;
  const nSeg = rings[0].length;
  const stride = nSeg + 1;

  for (let r = 0; r < nRings; r++) {
    const v = r / Math.max(1, nRings - 1);
    const ring = rings[r];
    for (let s = 0; s <= nSeg; s++) {
      const p = ring[s % nSeg];
      g.pos.push(p[0], p[1], p[2]);
      g.nrm.push(0, 1, 0);
      g.uv.push(s / nSeg, v);
    }
  }
  const addTri = (a, b, c) => flipWinding ? g.idx.push(a, b, c) : g.idx.push(a, c, b);
  const segCount = closeLoop ? nRings : nRings - 1;
  for (let r = 0; r < segCount; r++) {
    const r2 = (r + 1) % nRings;
    for (let s = 0; s < nSeg; s++) {
      const a = r * stride + s;
      const b = r2 * stride + s;
      addTri(a, a + 1, b);
      addTri(a + 1, b + 1, b);
    }
  }

  const addCap = (ring, invert) => {
    let cx = 0, cy = 0, cz = 0;
    for (const p of ring) { cx += p[0]; cy += p[1]; cz += p[2]; }
    cx /= nSeg; cy /= nSeg; cz /= nSeg;
    const cIdx = g.pos.length / 3;
    g.pos.push(cx, cy, cz); g.nrm.push(0, invert ? -1 : 1, 0); g.uv.push(0.5, 0.5);
    const base = g.pos.length / 3;
    for (let s = 0; s <= nSeg; s++) {
      const p = ring[s % nSeg];
      g.pos.push(p[0], p[1], p[2]); g.nrm.push(0, invert ? -1 : 1, 0); g.uv.push(0.5 + 0.5 * Math.cos((s / nSeg) * Math.PI * 2), 0.5 + 0.5 * Math.sin((s / nSeg) * Math.PI * 2));
    }
    for (let s = 0; s < nSeg; s++) {
      const i0 = base + s, i1 = base + s + 1;
      if (invert !== flipWinding) g.idx.push(cIdx, i1, i0);
      else g.idx.push(cIdx, i0, i1);
    }
  };
  if (capBottom && !closeLoop) addCap(rings[0], true);
  if (capTop && !closeLoop) addCap(rings[nRings - 1], false);
  return computeSmoothNormals(g);
}

/**
 * Smooth open curved draped garment panel (front-split celestial longcoat / flowing cape / skirt wing!)
 * Sweeps along an arc of angles [angStart..angEnd] and vertical profile stations [{y, rx, rz, flareZ, waveAmp, waveFreq}].
 * Solid double-walled shell with rounded gold-trim-friendly edge thickness!
 */
export function buildDrapedShell(stations, { angStart = -Math.PI * 0.72, angEnd = Math.PI * 0.72, uSegs = 28, thickness = 0.032, trimOnly = false, trimBand = 0.06 } = {}) {
  const g = newGeom();
  const vCount = stations.length;
  const uCount = uSegs + 1;

  // Compute outer & inner grids
  const outer = [], inner = [];
  for (let iv = 0; iv < vCount; iv++) {
    const st = stations[iv];
    const vFrac = iv / Math.max(1, vCount - 1);
    const oRow = [], iRow = [];
    for (let iu = 0; iu < uCount; iu++) {
      const uFrac = iu / uSegs;
      const ang = lerp(angStart, angEnd, uFrac);
      const wave = (st.waveAmp || 0) * Math.sin(uFrac * Math.PI * (st.waveFreq || 5));
      const rx = st.rx + wave * Math.cos(ang);
      const rz = st.rz + wave * Math.sin(ang);
      const x = Math.sin(ang) * rx;
      const z = Math.cos(ang) * rz + (st.shiftZ || 0);
      const y = st.y + (st.hemDip ? st.hemDip * Math.pow(Math.sin(uFrac * Math.PI), 1.5) : 0);
      const nx = Math.sin(ang), nz = Math.cos(ang);
      oRow.push([x + nx * (thickness * 0.5), y, z + nz * (thickness * 0.5), uFrac, vFrac]);
      iRow.push([x - nx * (thickness * 0.5), y, z - nz * (thickness * 0.5), uFrac, vFrac]);
    }
    outer.push(oRow); inner.push(iRow);
  }

  const pushGrid = (grid, flip) => {
    const base = g.pos.length / 3;
    for (let iv = 0; iv < vCount; iv++) {
      for (let iu = 0; iu < uCount; iu++) {
        const p = grid[iv][iu];
        g.pos.push(p[0], p[1], p[2]); g.nrm.push(0, 1, 0); g.uv.push(p[3], p[4]);
      }
    }
    for (let iv = 0; iv < vCount - 1; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        if (trimOnly) {
          const vF = iv / (vCount - 1);
          const uF = iu / uSegs;
          const isEdge = uF < trimBand || uF > 1 - trimBand || vF > 1 - trimBand * 1.4;
          if (!isEdge) continue;
        }
        const a = base + iv * uCount + iu;
        const b = a + uCount;
      if (!flip) g.idx.push(a, b, a + 1, a + 1, b, b + 1);
      else g.idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  };
  pushGrid(outer, false);
  pushGrid(inner, true);

  // Stitch left, right & bottom rims so coat edges have real crisp rounded thickness!
  const stitchEdge = (ptsA, ptsB, flip) => {
    const base = g.pos.length / 3;
    for (let i = 0; i < ptsA.length; i++) {
      const a = ptsA[i], b = ptsB[i];
      g.pos.push(a[0], a[1], a[2], b[0], b[1], b[2]);
      g.nrm.push(0, 1, 0, 0, 1, 0);
      const t = i / Math.max(1, ptsA.length - 1);
      g.uv.push(0, t, 1, t);
    }
    for (let i = 0; i < ptsA.length - 1; i++) {
      const k = base + i * 2;
      if (!flip) g.idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      else g.idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  };
  stitchEdge(outer.map((r) => r[0]), inner.map((r) => r[0]), false);
  stitchEdge(outer.map((r) => r[uSegs]), inner.map((r) => r[uSegs]), true);
  stitchEdge(outer[vCount - 1], inner[vCount - 1], true);

  return computeSmoothNormals(g);
}

/**
 * Smooth tapered organic anime hair lock / curved horn / trim ribbon along 3D Catmull-Rom curve.
 * Oriented cleanly using parallel-transport frames (zero ugly Frenet twist flips!).
 */
export function buildHairLock(ctrlPts, { wStart = 0.08, wMid = 0.11, wEnd = 0.012, thick = 0.52, segs = 14, radial = 10, upHint = [0, 0, 1] } = {}) {
  const spine = catmullRom3(ctrlPts, segs);
  const g = newGeom();
  const stride = radial + 1;

  // Parallel transport frame so cross-section never twists suddenly
  let tangPrev = vNorm(vSub(spine[1], spine[0]));
  let side = vCross(tangPrev, upHint);
  if (Math.hypot(...side) < 1e-4) side = vCross(tangPrev, [1, 0, 0]);
  side = vNorm(side);
  let norm = vNorm(vCross(side, tangPrev));

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = spine[i];
    const tang = i < segs ? vNorm(vSub(spine[i + 1], p)) : tangPrev;
    // Rotate frame minimally
    const axis = vCross(tangPrev, tang);
    const axisLen = Math.hypot(...axis);
    if (axisLen > 1e-5) {
      const k = vScale(axis, 1 / axisLen);
      const ang = Math.acos(Math.max(-1, Math.min(1, vDot(tangPrev, tang))));
      const rot = (v) => {
        const c = Math.cos(ang), s = Math.sin(ang);
        const kd = vDot(k, v);
        return vAdd(vAdd(vScale(v, c), vScale(vCross(k, v), s)), vScale(k, kd * (1 - c)));
      };
      side = vNorm(rot(side));
      norm = vNorm(rot(norm));
    }
    tangPrev = tang;

    const r = t < 0.30
      ? lerp(wStart, wMid, t / 0.30)
      : lerp(wMid, wEnd, Math.pow((t - 0.30) / 0.70, 1.15));

    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      // Slightly creased teardrop ridge for crisp anime hair gleam!
      const ridge = 1 + 0.08 * Math.cos(a * 2);
      const cx = Math.cos(a) * r * ridge;
      const cy = Math.sin(a) * r * thick;
      g.pos.push(
        p[0] + side[0] * cx + norm[0] * cy,
        p[1] + side[1] * cx + norm[1] * cy,
        p[2] + side[2] * cx + norm[2] * cy
      );
      g.nrm.push(0, 1, 0);
      g.uv.push(j / radial, t);
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * stride + j;
      const b = a + stride;
      g.idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return computeSmoothNormals(g);
}

/** Rotational lathe sculptor around +Y axis from profile [[r, y], ...] */
export function buildLathe(profile, segs = 24) {
  const rings = profile.map(([r, y]) => superellipseRing(Math.max(0.001, r), Math.max(0.001, r), 2, segs, { y }));
  return loftRings(rings, { capBottom: true, capTop: true });
}

/** Rounded box / ellipsoid / gem helper built via superellipse loft */
export function buildSoftBlock(rx, ry, rz, { pXZ = 3.6, pY = 3.2, rings = 10, segs = 20, cy = 0 } = {}) {
  const stack = [];
  for (let i = 0; i <= rings; i++) {
    const phi = -Math.PI / 2 + (i / rings) * Math.PI;
    const cp = Math.cos(phi), sp = Math.sin(phi);
    const rr = Math.max(0.003, Math.pow(Math.max(0, Math.abs(cp)), 2 / pY));
    const yy = cy + Math.sign(sp) * Math.pow(Math.abs(sp), 2 / pY) * ry;
    stack.push(superellipseRing(rx * rr, rz * rr, pXZ, segs, { y: yy }));
  }
  return loftRings(stack, { capBottom: true, capTop: true });
}

/**
 * Taubin volume-preserving mesh smoothing (eliminates voxel stair-stepping without shrinking!)
 */
export function taubinSmooth(geom, iters = 6, lambda = 0.5, mu = -0.53) {
  const n = geom.pos.length / 3;
  const adj = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < geom.idx.length; i += 3) {
    const a = geom.idx[i], b = geom.idx[i + 1], c = geom.idx[i + 2];
    adj[a].add(b); adj[a].add(c);
    adj[b].add(a); adj[b].add(c);
    adj[c].add(a); adj[c].add(b);
  }
  const tmp = new Float32Array(n * 3);
  const step = (k) => {
    for (let i = 0; i < n; i++) {
      const nb = adj[i];
      if (!nb.size) { tmp[i * 3] = geom.pos[i * 3]; tmp[i * 3 + 1] = geom.pos[i * 3 + 1]; tmp[i * 3 + 2] = geom.pos[i * 3 + 2]; continue; }
      let sx = 0, sy = 0, sz = 0;
      for (const j of nb) { sx += geom.pos[j * 3]; sy += geom.pos[j * 3 + 1]; sz += geom.pos[j * 3 + 2]; }
      const inv = 1 / nb.size;
      const o = i * 3;
      tmp[o] = geom.pos[o] + k * (sx * inv - geom.pos[o]);
      tmp[o + 1] = geom.pos[o + 1] + k * (sy * inv - geom.pos[o + 1]);
      tmp[o + 2] = geom.pos[o + 2] + k * (sz * inv - geom.pos[o + 2]);
    }
    for (let i = 0; i < n * 3; i++) geom.pos[i] = tmp[i];
  };
  for (let it = 0; it < iters; it++) { step(lambda); step(mu); }
  return computeSmoothNormals(geom);
}
