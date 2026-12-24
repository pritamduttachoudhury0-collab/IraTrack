/**
 * ELYSIUM — Dual-State Painted Sky Dome Shader & Ambient Atmospheric Particles
 * Beautiful: Sunlit cerulean sky with soft warm cumulus clouds + golden motes.
 * Destroyed: Swirling blood-crimson storm sky with dark ash clouds + rising embers.
 */
import * as THREE from 'three';

const SKY_VERT = `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = `
  uniform float uTime;
  uniform float uRuin; // 0 = beautiful, 1 = destroyed
  uniform float uCustom; // 0 = Heaven dual-state, 1 = Realm custom palette
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHoriz;
  uniform vec3 uCloud;
  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p *= 2.04;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, 0.0, 1.0);

    // Beautiful Heaven sky palette (vivid Panel-2 sapphire azure + sunlit cumulus clouds!)
    vec3 bZenith = vec3(0.03, 0.24, 0.78);
    vec3 bMid    = vec3(0.14, 0.50, 0.94);
    vec3 bHoriz  = vec3(0.58, 0.84, 1.00);
    vec3 bCol = mix(bHoriz, bMid, pow(h, 0.38));
    bCol = mix(bCol, bZenith, pow(h, 1.05));

    // Destroyed Heaven crimson storm palette (vivid Panel-3 blazing scarlet!)
    vec3 dZenith = vec3(0.18, 0.01, 0.02);
    vec3 dMid    = vec3(0.68, 0.04, 0.04);
    vec3 dHoriz  = vec3(1.00, 0.18, 0.07);
    vec3 dCol = mix(dHoriz, dMid, pow(h, 0.42));
    dCol = mix(dCol, dZenith, pow(h, 1.12));

    vec3 cCol = mix(uHoriz, uMid, pow(h, 0.42));
    cCol = mix(cCol, uZenith, pow(h, 1.08));

    vec3 col = mix(mix(bCol, dCol, uRuin), cCol, uCustom);

    // Layered drifting cumulus / storm clouds
    if (dir.y > 0.01) {
      vec2 uv = dir.xz / (dir.y + 0.22);
      float c = fbm(uv * 1.45 + vec2(uTime * 0.015, uTime * 0.008));
      float c2 = fbm(uv * 2.8 - vec2(uTime * 0.02, -uTime * 0.01));
      float cloud = smoothstep(0.46, 0.78, c * 0.72 + c2 * 0.34);
      cloud *= smoothstep(0.01, 0.22, dir.y);

      vec3 bCloud = mix(vec3(0.88, 0.94, 1.0), vec3(1.0, 0.98, 0.94), c2);
      vec3 dCloud = mix(vec3(0.32, 0.05, 0.06), vec3(0.96, 0.24, 0.14), smoothstep(0.28, 0.88, c2));
      vec3 rCloud = mix(uCloud * 0.65, uCloud * 1.15, c2);
      vec3 clCol = mix(mix(bCloud, dCloud, uRuin), rCloud, uCustom);
      col = mix(col, clCol, cloud * (0.62 + 0.18 * uRuin));
    }

    // Distant celestial sun / fractured halo behind citadel (-Z)
    vec3 glowDir = normalize(vec3(0.0, 0.36, -0.93));
    float gAmt = pow(max(dot(dir, glowDir), 0.0), mix(14.0, 10.0, uRuin));
    vec3 sunCol = mix(mix(vec3(0.85, 0.94, 1.0), vec3(1.0, 0.24, 0.12), uRuin), uHoriz, uCustom);
    col += sunCol * gAmt * mix(0.26, 0.68, max(uRuin, uCustom * 0.6));

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createSkyAndParticles(scene) {
  const skyUniforms = {
    uTime: { value: 0 },
    uRuin: { value: 0 },
    uCustom: { value: 0 },
    uZenith: { value: new THREE.Color(0x0c2448) },
    uMid: { value: new THREE.Color(0x1f5296) },
    uHoriz: { value: new THREE.Color(0x52a8ff) },
    uCloud: { value: new THREE.Color(0x98d4ff) }
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(320, 32, 20),
    new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false
    })
  );
  scene.add(sky);

  // Ambient floating golden light motes (Beautiful) / rising fire embers (Destroyed)
  const COUNT = 90;
  const pos = new Float32Array(COUNT * 3);
  const vel = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 62;
    pos[i * 3 + 1] = Math.random() * 20;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 68;
    vel[i] = 0.4 + Math.random() * 1.1;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.26,
    color: 0xfff0b0,
    transparent: true,
    opacity: 0.78,
    depthWrite: false
  });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  let targetRuin = 0;

  return {
    setDestroyed(isDestroyed, instant = true) {
      skyUniforms.uCustom.value = 0;
      targetRuin = isDestroyed ? 1 : 0;
      if (instant) skyUniforms.uRuin.value = targetRuin;
      pMat.color.setHex(isDestroyed ? 0xff5a22 : 0xfff2b8);
      pMat.size = isDestroyed ? 0.34 : 0.24;
    },
    setCustomSky({ zenith, mid, horiz, cloud, moteColor = 0xfff0b0, moteSize = 0.28 }) {
      skyUniforms.uZenith.value.setHex(zenith);
      skyUniforms.uMid.value.setHex(mid);
      skyUniforms.uHoriz.value.setHex(horiz);
      skyUniforms.uCloud.value.setHex(cloud);
      skyUniforms.uCustom.value = 1;
      pMat.color.setHex(moteColor);
      pMat.size = moteSize;
    },
    clearCustomSky() {
      skyUniforms.uCustom.value = 0;
    },
    update(dt) {
      skyUniforms.uTime.value += dt;
      skyUniforms.uRuin.value += (targetRuin - skyUniforms.uRuin.value) * Math.min(1, dt * 4);

      const arr = pGeo.attributes.position.array;
      const spd = targetRuin ? 2.4 : 0.65;
      for (let i = 0; i < COUNT; i++) {
        arr[i * 3 + 1] += vel[i] * spd * dt;
        arr[i * 3] += Math.sin(skyUniforms.uTime.value * 0.8 + i) * dt * 0.25;
        if (arr[i * 3 + 1] > 22) arr[i * 3 + 1] = 0.2;
      }
      pGeo.attributes.position.needsUpdate = true;
    }
  };
}
