/**
 * 3DBridge Tools — Pure-Node glTF 2.0 Binary (.glb) Writer (zero dependencies)
 * Supports multi-material PBR meshes, embedded PNG textures, vertex colors,
 * full node hierarchies, skeletal skinning (JOINTS_0 / WEIGHTS_0 + IBM),
 * and keyframed glTF animations (translation, rotation, scale).
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const GL = {
  FLOAT: 5126,
  UNSIGNED_SHORT: 5123,
  UNSIGNED_INT: 5125,
  ARRAY_BUFFER: 34962,
  ELEMENT_ARRAY_BUFFER: 34963
};

export function mat4Identity() {
  return [1, 0, 0, 0,  0, 1, 0, 0,  0, 0, 1, 0,  0, 0, 0, 1];
}

export function mat4FromTRS(t = [0, 0, 0], q = [0, 0, 0, 1], s = [1, 1, 1]) {
  const [x, y, z, w] = q;
  const x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2;
  const yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;
  const [sx, sy, sz] = s;
  return [
    (1 - (yy + zz)) * sx, (xy + wz) * sx, (xz - wy) * sx, 0,
    (xy - wz) * sy, (1 - (xx + zz)) * sy, (yz + wx) * sy, 0,
    (xz + wy) * sz, (yz - wx) * sz, (1 - (xx + yy)) * sz, 0,
    t[0], t[1], t[2], 1
  ];
}

export function mat4Mul(a, b) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      o[c * 4 + r] =
        a[0 * 4 + r] * b[c * 4 + 0] +
        a[1 * 4 + r] * b[c * 4 + 1] +
        a[2 * 4 + r] * b[c * 4 + 2] +
        a[3 * 4 + r] * b[c * 4 + 3];
    }
  }
  return o;
}

/** Invert a rigid TRS matrix (column-major) */
export function mat4InvertRigid(m) {
  const r00 = m[0], r10 = m[1], r20 = m[2];
  const r01 = m[4], r11 = m[5], r21 = m[6];
  const r02 = m[8], r12 = m[9], r22 = m[10];
  const tx = m[12], ty = m[13], tz = m[14];
  return [
    r00, r01, r02, 0,
    r10, r11, r12, 0,
    r20, r21, r22, 0,
    -(r00 * tx + r10 * ty + r20 * tz),
    -(r01 * tx + r11 * ty + r21 * tz),
    -(r02 * tx + r12 * ty + r22 * tz),
    1
  ];
}

export function quatFromEulerXYZ(rx, ry, rz) {
  const c1 = Math.cos(rx / 2), s1 = Math.sin(rx / 2);
  const c2 = Math.cos(ry / 2), s2 = Math.sin(ry / 2);
  const c3 = Math.cos(rz / 2), s3 = Math.sin(rz / 2);
  return [
    s1 * c2 * c3 + c1 * s2 * s3,
    c1 * s2 * c3 - s1 * c2 * s3,
    c1 * c2 * s3 + s1 * s2 * c3,
    c1 * c2 * c3 - s1 * s2 * s3
  ];
}

/**
 * Builder class for constructing a valid GLB 2.0 binary file.
 */
export class GLBBuilder {
  constructor() {
    this.chunks = []; // array of Buffers
    this.byteOffset = 0;
    this.bufferViews = [];
    this.accessors = [];
    this.images = [];
    this.textures = [];
    this.materials = [];
    this.meshes = [];
    this.nodes = [];
    this.skins = [];
    this.animations = [];
    this.sceneNodes = [];
    this.samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }];
  }

  _align4(buf) {
    const pad = (4 - (buf.length % 4)) % 4;
    return pad ? Buffer.concat([buf, Buffer.alloc(pad)]) : buf;
  }

  addBufferView(buf, target = undefined) {
    const aligned = this._align4(buf);
    const bv = { buffer: 0, byteOffset: this.byteOffset, byteLength: buf.length };
    if (target !== undefined) bv.target = target;
    this.chunks.push(aligned);
    this.byteOffset += aligned.length;
    const idx = this.bufferViews.length;
    this.bufferViews.push(bv);
    return idx;
  }

  addAccessor(typedArray, componentType, type, { target, minMax = false } = {}) {
    const raw = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
    const bvIdx = this.addBufferView(raw, target);
    const compPerType = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type];
    const count = typedArray.length / compPerType;
    const acc = { bufferView: bvIdx, componentType, count, type };
    if (minMax && count > 0) {
      const min = new Array(compPerType).fill(Infinity);
      const max = new Array(compPerType).fill(-Infinity);
      for (let i = 0; i < count; i++) {
        for (let k = 0; k < compPerType; k++) {
          const v = typedArray[i * compPerType + k];
          if (v < min[k]) min[k] = v;
          if (v > max[k]) max[k] = v;
        }
      }
      acc.min = min;
      acc.max = max;
    }
    const idx = this.accessors.length;
    this.accessors.push(acc);
    return idx;
  }

  addPNGTexture(pngBuf, { clamp = false } = {}) {
    const bvIdx = this.addBufferView(Buffer.from(pngBuf));
    const imgIdx = this.images.length;
    this.images.push({ bufferView: bvIdx, mimeType: 'image/png' });
    let samplerIdx = 0;
    if (clamp) {
      samplerIdx = this.samplers.length;
      this.samplers.push({ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 });
    }
    const texIdx = this.textures.length;
    this.textures.push({ sampler: samplerIdx, source: imgIdx });
    return texIdx;
  }

  addMaterial({
    name = 'mat',
    baseColor = [1, 1, 1, 1],
    metallic = 0,
    roughness = 0.55,
    baseColorTex = undefined,
    emissive = undefined,
    emissiveTex = undefined,
    doubleSided = false,
    alphaMode = undefined,
    alphaCutoff = undefined
  } = {}) {
    const pbr = {
      baseColorFactor: baseColor,
      metallicFactor: metallic,
      roughnessFactor: roughness
    };
    if (baseColorTex !== undefined) pbr.baseColorTexture = { index: baseColorTex };
    const mat = { name, pbrMetallicRoughness: pbr };
    if (emissive) mat.emissiveFactor = emissive;
    if (emissiveTex !== undefined) mat.emissiveTexture = { index: emissiveTex };
    if (doubleSided) mat.doubleSided = true;
    if (alphaMode) mat.alphaMode = alphaMode;
    if (alphaCutoff !== undefined) mat.alphaCutoff = alphaCutoff;
    const idx = this.materials.length;
    this.materials.push(mat);
    return idx;
  }

  addPrimitive(geom, materialIdx) {
    const attributes = {
      POSITION: this.addAccessor(new Float32Array(geom.pos), GL.FLOAT, 'VEC3', { target: GL.ARRAY_BUFFER, minMax: true }),
      NORMAL: this.addAccessor(new Float32Array(geom.nrm), GL.FLOAT, 'VEC3', { target: GL.ARRAY_BUFFER })
    };
    if (geom.uv && geom.uv.length) {
      attributes.TEXCOORD_0 = this.addAccessor(new Float32Array(geom.uv), GL.FLOAT, 'VEC2', { target: GL.ARRAY_BUFFER });
    }
    if (geom.col && geom.col.length) {
      attributes.COLOR_0 = this.addAccessor(new Float32Array(geom.col), GL.FLOAT, 'VEC3', { target: GL.ARRAY_BUFFER });
    }
    if (geom.joints && geom.joints.length) {
      attributes.JOINTS_0 = this.addAccessor(new Uint16Array(geom.joints), GL.UNSIGNED_SHORT, 'VEC4', { target: GL.ARRAY_BUFFER });
      attributes.WEIGHTS_0 = this.addAccessor(new Float32Array(geom.weights), GL.FLOAT, 'VEC4', { target: GL.ARRAY_BUFFER });
    }
    const maxIdx = geom.pos.length / 3;
    const idxArr = maxIdx > 65535 ? new Uint32Array(geom.idx) : new Uint16Array(geom.idx);
    const idxComp = maxIdx > 65535 ? GL.UNSIGNED_INT : GL.UNSIGNED_SHORT;
    const indices = this.addAccessor(idxArr, idxComp, 'SCALAR', { target: GL.ELEMENT_ARRAY_BUFFER });
    return { attributes, indices, material: materialIdx };
  }

  addMesh(name, primitives) {
    const idx = this.meshes.length;
    this.meshes.push({ name, primitives });
    return idx;
  }

  addNode({ name, translation, rotation, scale, mesh, skin, children } = {}) {
    const node = {};
    if (name) node.name = name;
    if (translation) node.translation = translation;
    if (rotation) node.rotation = rotation;
    if (scale) node.scale = scale;
    if (mesh !== undefined) node.mesh = mesh;
    if (skin !== undefined) node.skin = skin;
    if (children && children.length) node.children = children;
    const idx = this.nodes.length;
    this.nodes.push(node);
    return idx;
  }

  /**
   * Add a skin from joint node indices and their bind-pose world matrices.
   */
  addSkin(name, jointNodeIndices, worldBindMatrices, skeletonRootNodeIdx) {
    const ibmFlat = new Float32Array(jointNodeIndices.length * 16);
    for (let i = 0; i < jointNodeIndices.length; i++) {
      const inv = mat4InvertRigid(worldBindMatrices[i]);
      ibmFlat.set(inv, i * 16);
    }
    const ibmAcc = this.addAccessor(ibmFlat, GL.FLOAT, 'MAT4');
    const idx = this.skins.length;
    this.skins.push({ name, joints: jointNodeIndices, inverseBindMatrices: ibmAcc, skeleton: skeletonRootNodeIdx });
    return idx;
  }

  /**
   * Add keyframed animation clip.
   * tracks: [{ node, path: 'rotation'|'translation'|'scale', times: [...], values: [...] }]
   */
  addAnimation(name, tracks) {
    const samplers = [];
    const channels = [];
    for (const tr of tracks) {
      const input = this.addAccessor(new Float32Array(tr.times), GL.FLOAT, 'SCALAR', { minMax: true });
      const type = tr.path === 'rotation' ? 'VEC4' : 'VEC3';
      const output = this.addAccessor(new Float32Array(tr.values), GL.FLOAT, type);
      const sIdx = samplers.length;
      samplers.push({ input, interpolation: tr.interpolation || 'LINEAR', output });
      channels.push({ sampler: sIdx, target: { node: tr.node, path: tr.path } });
    }
    this.animations.push({ name, samplers, channels });
  }

  build() {
    const doc = {
      asset: { version: '2.0', generator: '3DBridge-Tools img2glb/rig2glb' },
      scene: 0,
      scenes: [{ nodes: this.sceneNodes }],
      nodes: this.nodes,
      meshes: this.meshes,
      materials: this.materials,
      accessors: this.accessors,
      bufferViews: this.bufferViews,
      buffers: [{ byteLength: this.byteOffset }]
    };
    if (this.images.length) { doc.images = this.images; doc.textures = this.textures; doc.samplers = this.samplers; }
    if (this.skins.length) doc.skins = this.skins;
    if (this.animations.length) doc.animations = this.animations;

    const jsonStr = JSON.stringify(doc);
    let jsonBuf = Buffer.from(jsonStr, 'utf8');
    const jPad = (4 - (jsonBuf.length % 4)) % 4;
    if (jPad) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jPad, 0x20)]);

    const binBuf = Buffer.concat(this.chunks);
    const total = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
    const out = Buffer.alloc(total);
    out.writeUInt32LE(0x46546c67, 0); // 'glTF'
    out.writeUInt32LE(2, 4);
    out.writeUInt32LE(total, 8);
    out.writeUInt32LE(jsonBuf.length, 12);
    out.writeUInt32LE(0x4e4f534a, 16); // 'JSON'
    jsonBuf.copy(out, 20);
    const bOff = 20 + jsonBuf.length;
    out.writeUInt32LE(binBuf.length, bOff);
    out.writeUInt32LE(0x004e4942, bOff + 4); // 'BIN\0'
    binBuf.copy(out, bOff + 8);
    return out;
  }

  write(path) {
    mkdirSync(dirname(path), { recursive: true });
    const buf = this.build();
    writeFileSync(path, buf);
    return buf.length;
  }
}
