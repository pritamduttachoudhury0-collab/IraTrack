/**
 * ELYSIUM — PERMANENT 3D ENVIRONMENT POLISH KIT (Playgama / HTML5 Mobile-Fast)
 * Reusable procedural modelling, noise displacement, GPU-instanced foliage,
 * custom GLSL animated water & waterfall shaders, volumetric sunbeams,
 * contact ambient occlusion, soft additive bloom halos & particle systems.
 */
import * as THREE from 'three';

function hash2(x, z, seed = 0) {
  const n = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Deterministic smooth 2D fBM noise (zero external deps, ultra-fast). */
export function fbm2(x, z, seed = 0) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let o = 0; o < 3; o++) {
    const px = x * freq;
    const pz = z * freq;
    const ix = Math.floor(px), iz = Math.floor(pz);
    const fx = px - ix, fz = pz - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz, seed + o * 13);
    const b = hash2(ix + 1, iz, seed + o * 13);
    const c = hash2(ix, iz + 1, seed + o * 13);
    const d = hash2(ix + 1, iz + 1, seed + o * 13);
    sum += (a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz) * amp;
    freq *= 2.05;
    amp *= 0.48;
  }
  return sum;
}

/**
 * Procedural noise displacement for natural rocks, cliffs, boulders & mountain peaks.
 */
export function displaceNoiseGeometry(geom, { amp = 0.35, freq = 0.85, seed = 1, yScale = 1, baseFlatY = null } = {}) {
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    if (baseFlatY !== null && vy <= baseFlatY) continue;
    const n = (fbm2(vx * freq + vy * 0.4, vz * freq - vy * 0.3, seed) - 0.5) * 2;
    const n2 = (fbm2(vz * freq * 1.4, vx * freq * 1.4, seed + 7) - 0.5) * 2;
    const k = 1 + n * amp;
    pos.setXYZ(i, vx * k, vy + n2 * amp * yScale, vz * k);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

let cachedAoTex = null;
export function getContactAoTexture() {
  if (cachedAoTex) return cachedAoTex;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, 'rgba(10, 22, 16, 0.55)');
  g.addColorStop(0.55, 'rgba(10, 22, 16, 0.24)');
  g.addColorStop(1, 'rgba(10, 22, 16, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  cachedAoTex = new THREE.CanvasTexture(c);
  return cachedAoTex;
}

let cachedGlowTex = null;
export function getSoftGlowTexture() {
  if (cachedGlowTex) return cachedGlowTex;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  g.addColorStop(0.28, 'rgba(255, 255, 255, 0.48)');
  g.addColorStop(0.65, 'rgba(255, 255, 255, 0.14)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  cachedGlowTex = new THREE.CanvasTexture(c);
  return cachedGlowTex;
}

export function createContactShadow(radius = 3.2, opacity = 0.52) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: getContactAoTexture(),
      transparent: true,
      opacity,
      depthWrite: false
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.025;
  return m;
}

/** Lightweight additive bloom halo sprite (mobile-safe cinematic glow). */
export function createGlowHalo(size = 3.5, color = 0x54ffaa, opacity = 0.42) {
  const mat = new THREE.SpriteMaterial({
    map: getSoftGlowTexture(),
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(size, size, 1);
  return sp;
}

/** Soft volumetric god-ray light shaft (cone with smooth vertical & edge fade). */
export function createVolumetricSunbeam(radiusTop = 2.4, radiusBot = 6.2, height = 22, color = 0xe8ffd6, opacity = 0.14) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity }
    },
    vertexShader: `
      precision mediump float;
      varying vec2 vUv;
      varying vec3 vNorm;
      varying vec3 vView;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNorm = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      precision mediump float;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNorm;
      varying vec3 vView;
      void main() {
        float edge = pow(abs(dot(vNorm, vView)), 1.6);
        float vert = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.52, vUv.y);
        gl_FragColor = vec4(uColor, edge * vert * uOpacity);
      }
    `
  });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBot, height, 18, 1, true), mat);
  return mesh;
}

/**
 * Custom GLSL Animated Water & Waterfall Shader (single lightweight draw call!).
 */
export function createAnimatedWaterShader({
  colorDeep = 0x0d7484,
  colorShallow = 0x38d6cf,
  foamColor = 0xe8fffa,
  flowSpeed = 1.0,
  isWaterfall = false,
  opacity = 0.86
} = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: isWaterfall ? THREE.DoubleSide : THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(colorDeep) },
      uShallow: { value: new THREE.Color(colorShallow) },
      uFoam: { value: new THREE.Color(foamColor) },
      uSpeed: { value: flowSpeed },
      uFall: { value: isWaterfall ? 1.0 : 0.0 },
      uOpacity: { value: opacity }
    },
    vertexShader: `
      precision mediump float;
      uniform float uTime;
      uniform float uSpeed;
      uniform float uFall;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        if (uFall < 0.5) {
          p.z += sin(p.x * 0.35 + uTime * 1.4 * uSpeed) * 0.05 + cos(p.y * 0.45 - uTime * 1.1 * uSpeed) * 0.04;
        }
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      precision mediump float;
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uFoam;
      uniform float uSpeed;
      uniform float uFall;
      uniform float uOpacity;
      varying vec2 vUv;

      float wave(vec2 uv, float t) {
        return sin(uv.x * 16.0 + t * 2.1) * cos(uv.y * 12.0 - t * 1.6) * 0.5 + 0.5;
      }

      void main() {
        float t = uTime * uSpeed;
        if (uFall > 0.5) {
          // Vertical cascading waterfall ribbons & plunging crest foam!
          float streak1 = sin(vUv.x * 26.0 + sin(vUv.y * 8.0 + t * 3.8) * 0.5) * 0.5 + 0.5;
          float streak2 = cos(vUv.x * 42.0 - t * 1.2) * 0.5 + 0.5;
          float rush = sin(vUv.y * 18.0 + t * 6.2) * 0.5 + 0.5;
          float foam = smoothstep(0.58, 0.92, streak1 * 0.6 + rush * 0.45);
          float topLip = smoothstep(0.84, 1.0, vUv.y);
          float botMist = smoothstep(0.24, 0.0, vUv.y);
          vec3 col = mix(uDeep, uShallow, 0.45 + 0.35 * streak2);
          col = mix(col, uFoam, clamp(foam * 0.55 + topLip * 0.65 + botMist * 0.72, 0.0, 1.0));
          gl_FragColor = vec4(col, uOpacity * (0.78 + 0.22 * foam));
        } else {
          // Horizontal river / stream with scrolling dual-octave caustics & edge shimmer
          float w1 = wave(vUv * vec2(2.6, 1.8) + vec2(t * 0.14, 0.0), t);
          float w2 = wave(vUv * vec2(4.2, 2.8) - vec2(t * 0.1, t * 0.08), t * 1.15);
          float caust = smoothstep(0.62, 0.92, w1 * 0.55 + w2 * 0.5);
          float edge = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
          vec3 col = mix(uDeep, uShallow, 0.35 + w1 * 0.45);
          col = mix(col, uFoam, caust * 0.48 + (1.0 - edge) * 0.32);
          gl_FragColor = vec4(col, uOpacity);
        }
      }
    `
  });
}

/**
 * Build rolling meadow terrain with procedural vertex-colored moss, soil & flat road/plaza mask!
 */
export function createSculptedTerrain({
  width = 160,
  depth = 310,
  segX = 56,
  segZ = 84,
  centerZ = -120,
  seed = 11
} = {}) {
  const geom = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geom.rotateX(-Math.PI / 2);
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cLush = new THREE.Color(0x3a8a44);
  const cMoss = new THREE.Color(0x286636);
  const cSun = new THREE.Color(0x62ab48);
  const cRock = new THREE.Color(0x526450);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const wz = pos.getZ(i) + centerZ;
    // Keep playable central road, village, grove, Rootlands floor, plaza & throne chamber FLAT!
    const roadClear = Math.max(0, Math.min(1, (Math.abs(x) - 14.5) / 18));
    const inVillage = wz < -40 && wz > -78 ? Math.max(0, Math.min(1, (Math.abs(x) - 21) / 16)) : 1;
    const inCave = x > 14 && x < 48 && wz < -98 && wz > -140 ? 0 : 1;
    const inWater = wz < -126 && wz > -142 ? 0 : 1;
    const inPlaza = wz < -186 ? Math.max(0, Math.min(1, (Math.abs(x) - 24) / 16)) : 1;
    const inStream = wz < -14 && wz > -22 ? 0 : 1;
    const flatMask = roadClear * inVillage * inCave * inWater * inPlaza * inStream;

    const n = fbm2(x * 0.055, wz * 0.055, seed);
    const y = -0.05 + flatMask * (Math.pow(n, 1.35) * 6.8 + (Math.abs(x) > 40 ? (Math.abs(x) - 40) * 0.16 : 0));
    pos.setY(i, y);

    // Paint organic sunlit grass -> deep moss -> rocky ridge transitions
    if (y > 4.2) tmp.copy(cMoss).lerp(cRock, Math.min(1, (y - 4.2) / 5.5));
    else if (n > 0.56) tmp.copy(cLush).lerp(cSun, Math.min(1, (n - 0.56) * 2.4));
    else tmp.copy(cMoss).lerp(cLush, n / 0.56);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  return geom;
}

/**
 * GPU-Instanced Foliage Builder — renders hundreds of grass tufts / flowers / rocks in 1 draw call!
 */
export function buildInstancedGrass(placements) {
  // Build a lush 3-blade splayed grass tuft (far more organic than a single cone!)
  const positions = [];
  const normals = [];
  const bladeAngles = [0, 2.094, 4.188];
  for (const ang of bladeAngles) {
    const lean = 0.24;
    const w = 0.12;
    const h = 0.68;
    const cx = Math.cos(ang), cz = Math.sin(ang);
    const px = -cz, pz = cx;
    const tipX = cx * lean, tipZ = cz * lean;
    positions.push(
      px * w, 0, pz * w,
      -px * w, 0, -pz * w,
      tipX, h, tipZ
    );
    normals.push(0, 0.7, 0.7, 0, 0.7, 0.7, 0, 0.85, 0.5);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(geom, mat, placements.length);
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const palette = [0x3d9946, 0x52b64e, 0x2f7d3a, 0x76c44a];
  placements.forEach((p, i) => {
    dummy.position.set(p.x, p.y || 0, p.z);
    dummy.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
    dummy.scale.set(p.s * 0.9, p.s * (0.75 + p.h * 0.65), p.s * 0.9);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    c.setHex(palette[i % palette.length]);
    mesh.setColorAt(i, c);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

export function buildInstancedFlowers(placements) {
  const geom = new THREE.DodecahedronGeometry(0.16, 0);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mesh = new THREE.InstancedMesh(geom, mat, placements.length);
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const palette = [0x6effb8, 0xffe878, 0xb8ffe8, 0x7cf0ff, 0xfff6d2];
  placements.forEach((p, i) => {
    dummy.position.set(p.x, 0.22 + (p.y || 0), p.z);
    dummy.rotation.set(0, p.ry || 0, 0);
    dummy.scale.setScalar(p.s || 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    c.setHex(palette[i % palette.length]);
    mesh.setColorAt(i, c);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

export function buildInstancedBoulders(placements, material) {
  const geom = displaceNoiseGeometry(new THREE.IcosahedronGeometry(1.0, 1), {
    amp: 0.34,
    freq: 1.15,
    seed: 29,
    yScale: 0.28
  });
  const mesh = new THREE.InstancedMesh(geom, material, placements.length);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  placements.forEach((p, i) => {
    dummy.position.set(p.x, p.y ?? 0.25, p.z);
    dummy.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
    dummy.scale.set(p.sx || p.s || 1, (p.sy || p.s || 1) * 0.72, p.sz || p.s || 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

/**
 * Lightweight GPU Particle System (fireflies, falling leaves, waterfall mist spray!).
 */
export function createParticleField({
  count = 80,
  color = 0xa8ffbe,
  size = 0.55,
  opacity = 0.75,
  bounds = { x0: -28, x1: 28, y0: 0.5, y1: 14, z0: -240, z1: 14 },
  mode = 'drift' // 'drift' | 'fall' | 'spray'
} = {}) {
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = bounds.x0 + Math.random() * (bounds.x1 - bounds.x0);
    pos[i * 3 + 1] = bounds.y0 + Math.random() * (bounds.y1 - bounds.y0);
    pos[i * 3 + 2] = bounds.z0 + Math.random() * (bounds.z1 - bounds.z0);
    vel[i * 3] = (Math.random() - 0.5) * (mode === 'spray' ? 1.8 : 0.7);
    vel[i * 3 + 1] = mode === 'fall' ? -(0.6 + Math.random() * 0.9) : (mode === 'spray' ? 1.4 + Math.random() * 1.6 : (Math.random() - 0.5) * 0.45);
    vel[i * 3 + 2] = (Math.random() - 0.5) * (mode === 'spray' ? 1.8 : 0.7);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    map: getSoftGlowTexture(),
    color,
    size,
    transparent: true,
    opacity,
    blending: mode === 'drift' ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: false
  });
  const points = new THREE.Points(geom, mat);
  points.frustumCulled = false;

  return {
    points,
    update(dt) {
      const a = geom.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const k = i * 3;
        a[k] += vel[k] * dt;
        a[k + 1] += vel[k + 1] * dt;
        a[k + 2] += vel[k + 2] * dt;
        if (a[k] < bounds.x0 || a[k] > bounds.x1) vel[k] = -vel[k];
        if (a[k + 2] < bounds.z0 || a[k + 2] > bounds.z1) vel[k + 2] = -vel[k + 2];
        if (mode === 'fall' && a[k + 1] < bounds.y0) a[k + 1] = bounds.y1;
        else if (mode === 'spray' && a[k + 1] > bounds.y1) {
          a[k] = bounds.x0 + Math.random() * (bounds.x1 - bounds.x0);
          a[k + 1] = bounds.y0;
          a[k + 2] = bounds.z0 + Math.random() * (bounds.z1 - bounds.z0);
        } else if (mode === 'drift' && (a[k + 1] < bounds.y0 || a[k + 1] > bounds.y1)) {
          vel[k + 1] = -vel[k + 1];
        }
      }
      geom.attributes.position.needsUpdate = true;
    }
  };
}
