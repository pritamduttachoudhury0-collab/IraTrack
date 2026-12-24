/**
 * ELYSIUM — Cached Stylized PBR Texture & Normal Map Loader
 * Relative paths ('./textures/...') guarantee Playgama & HTML5 subpath safety.
 */
import * as THREE from 'three';

const loader = new THREE.TextureLoader();
const cache = new Map();

let ANISO = 8;
export function setMaxAnisotropy(n) {
  ANISO = Math.max(1, Math.min(4, n || 4));
  for (const tex of cache.values()) {
    tex.anisotropy = ANISO;
    tex.needsUpdate = true;
  }
}

export function loadTex(path, { repeatX = 1, repeatY = 1, srgb = true, clamp = false } = {}) {
  const key = `${path}|${repeatX}|${repeatY}|${srgb}|${clamp}`;
  if (cache.has(key)) return cache.get(key);
  const tex = loader.load(path);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = ANISO;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function makePbrSet(name, { repeatX = 4, repeatY = 4, roughness = 0.65, metalness = 0.0, normalScale = 0.85, color = 0xffffff, emissiveMap = null } = {}) {
  const opts = { repeatX, repeatY };
  const params = {
    color,
    map: loadTex(`./textures/${name}.jpg`, { ...opts, srgb: true }),
    normalMap: loadTex(`./textures/${name}_n.jpg`, { ...opts, srgb: false }),
    normalScale: new THREE.Vector2(normalScale, normalScale),
    roughness,
    metalness
  };
  if (emissiveMap) {
    params.emissive = new THREE.Color(0xff4a20);
    params.emissiveMap = loadTex(`./textures/${emissiveMap}.jpg`, { ...opts, srgb: true });
    params.emissiveIntensity = 1.65;
  }
  return new THREE.MeshStandardMaterial(params);
}
