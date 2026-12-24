/**
 * ELYSIUM — Rigged GLB Hero Loader (powered by 3DBridge Tools rig2glb v2)
 * Loads ./models/kael.glb and ./models/lyra.glb via Three.js GLTFLoader with
 * AnimationMixer blending (Idle / Walk / Run / Attack), contact shadow, and slash FX.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
const cache = new Map();

const URL_MAP = {
  male: './models/kael.glb',
  female: './models/lyra.glb',
  guard: './models/guard.glb',
  villager_m: './models/villager_m.glb',
  villager_f: './models/villager_f.glb'
};

function loadTemplate(id) {
  const url = URL_MAP[id] || URL_MAP.male;
  if (!cache.has(url)) {
    cache.set(url, loader.loadAsync(url));
  }
  return cache.get(url);
}

export function createGLBHero(kind = 'male', shadowTex = null) {
  const root = new THREE.Group();
  // Inner holder rotated Math.PI because GLB faces +Z while ELYSIUM local forward is -Z
  const holder = new THREE.Group();
  holder.rotation.y = Math.PI;
  root.add(holder);

  if (shadowTex) {
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.65, depthWrite: false })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.02;
    root.add(sh);
  }

  const slashMat = new THREE.MeshBasicMaterial({
    color: 0xffe482,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending
  });
  const slashArc = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.55, 28, 1, Math.PI * 0.15, Math.PI * 0.85), slashMat);
  slashArc.rotation.x = Math.PI / 2;
  slashArc.position.set(0, 1.02, -0.5);
  root.add(slashArc);

  let mixer = null;
  let actions = {};
  let current = null;
  let attackTimer = 0;
  let ready = false;

  loadTemplate(kind).then((gltf) => {
    const cloned = cloneSkinned(gltf.scene);
    cloned.scale.setScalar(1.0);
    cloned.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        // Disable frustum culling on skinned meshes so wide animations never pop out
        o.frustumCulled = false;
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (m.map) { m.map.anisotropy = 8; m.map.needsUpdate = true; }
            if (m.normalMap) { m.normalMap.anisotropy = 8; m.normalMap.needsUpdate = true; }
            // Keep fabric/crest crisp & prevent harsh metallic washout under bright sun/bloom
            if (typeof m.metalness === 'number' && m.name && /cape|crest|robe|cloth|fabric|hair/i.test(m.name)) {
              m.metalness = Math.min(m.metalness, 0.08);
              m.roughness = Math.max(m.roughness ?? 0.65, 0.62);
            }
          }
        }
      }
    });
    holder.add(cloned);

    mixer = new THREE.AnimationMixer(cloned);
    for (const clip of gltf.animations) {
      actions[clip.name] = mixer.clipAction(clip);
    }
    if (actions.Idle) {
      actions.Idle.play();
      current = 'Idle';
    }
    ready = true;
  }).catch((err) => {
    console.error('Failed loading GLB hero', kind, err);
  });

  function switchTo(name, fade = 0.16) {
    if (!mixer || current === name || !actions[name]) return;
    const next = actions[name];
    next.reset().setEffectiveWeight(1).fadeIn(fade).play();
    if (current && actions[current]) actions[current].fadeOut(fade);
    current = name;
  }

  function update(dt, { speed = 0, running = false } = {}) {
    if (mixer) mixer.update(dt);
    if (attackTimer > 0) {
      attackTimer = Math.max(0, attackTimer - dt);
      const t = 1 - attackTimer / 0.38;
      slashMat.opacity = Math.sin(t * Math.PI) * 0.90;
      slashArc.rotation.z = -1.2 + t * 2.5;
      switchTo('Attack', 0.08);
      return;
    }
    slashMat.opacity = 0;
    if (speed > 0.25) switchTo(running ? 'Run' : 'Walk', 0.14);
    else switchTo('Idle', 0.2);
  }

  return {
    root,
    update,
    isReady: () => ready,
    triggerAttack: () => { attackTimer = 0.38; },
    setSwordVisible: () => {}
  };
}
