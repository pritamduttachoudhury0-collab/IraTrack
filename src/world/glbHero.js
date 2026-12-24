/**
 * ELYSIUM — Rigged GLB Hero Loader + Forged Celestial Broadsword & 3-Phase Cleave Slash
 * Attaches a detailed glowing celestial sword directly to the hero's hand (player heroes only),
 * and animates a weighty wind-up -> explosive cleave ribbon -> follow-through strike!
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

/**
 * Forged Celestial Broadsword (blade, glowing fuller, winged crossguard, leather grip, diamond pommel).
 */
function buildCelestialSword() {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    metalness: 0.92,
    roughness: 0.16,
    emissive: 0x7bc8ff,
    emissiveIntensity: 0.25
  });
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xe6f6ff });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf6c84d,
    metalness: 0.88,
    roughness: 0.24,
    emissive: 0x9a6d14,
    emissiveIntensity: 0.25
  });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x1e3878, roughness: 0.72 });
  const gemMat = new THREE.MeshBasicMaterial({ color: 0x5eeeff });

  // Leather grip & diamond pommel
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.28, 8), gripMat);
  grip.position.y = 0.0;
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), goldMat);
  pommel.position.y = -0.17;
  const pomGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), gemMat);
  pomGem.position.y = -0.17;

  // Winged celestial crossguard
  const guardCore = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.075, 0.085), goldMat);
  guardCore.position.y = 0.15;
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.18, 4), goldMat);
    wing.position.set(s * 0.2, 0.19, 0);
    wing.rotation.z = -s * 1.15;
    g.add(wing);
  }
  const guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), gemMat);
  guardGem.position.set(0, 0.15, 0.052);

  // Fluted broadsword blade + sharp glowing tip
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.96, 0.032), steelMat);
  blade.position.y = 0.66;
  blade.castShadow = true;
  const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.78, 0.04), gemMat);
  fuller.position.y = 0.59;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.26, 4), edgeMat);
  tip.scale.set(1, 1, 0.35);
  tip.rotation.y = Math.PI / 4;
  tip.position.y = 1.27;

  g.add(grip, pommel, pomGem, guardCore, guardGem, blade, fuller, tip);
  return g;
}

export function createGLBHero(kind = 'male', shadowTex = null) {
  const isPlayerHero = kind === 'male' || kind === 'female';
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

  // Forged sword mounted DIRECTLY inside ArmR bone once GLB loads!
  // Blade stays constant & straight HORIZONTAL forward along his hand, moving 100% locked to ArmR.
  const swordHolder = new THREE.Group();
  const swordMesh = isPlayerHero ? buildCelestialSword() : null;
  if (swordMesh) {
    // Rotate blade +Y onto +Z (forward out of hero's hand inside holder which is flipped Math.PI)
    swordMesh.rotation.set(Math.PI / 2, 0, 0);
    swordHolder.add(swordMesh);
  }
  let armRBone = null;

  // --- AEGIS OF THE VERDANT GUARDIAN (Worn on BACK; swings forward w/ 7 Spikes on Verdant Dash!) ---
  const shieldPivot = new THREE.Group();
  let shieldSpikes = [];
  let shieldCenterGem = null;
  let shieldEquipped = false;
  if (isPlayerHero) {
    const sWood = new THREE.MeshStandardMaterial({ color: 0x3f2818, roughness: 0.72 });
    const sStone = new THREE.MeshStandardMaterial({ color: 0x6c7568, roughness: 0.8 });
    const sGold = new THREE.MeshStandardMaterial({ color: 0xf4c84d, metalness: 0.88, roughness: 0.25 });
    const sGemMat = new THREE.MeshStandardMaterial({ color: 0x34f088, emissive: 0x1ee874, emissiveIntensity: 0.85, roughness: 0.16 });

    const bodyPlate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.02, 0.11), sWood);
    bodyPlate.castShadow = true;
    const tipLower = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.34, 4), sWood);
    tipLower.scale.set(1.3, 1, 0.28); tipLower.rotation.x = Math.PI; tipLower.position.y = -0.66;
    const rimTop = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.11, 0.14), sStone);
    rimTop.position.y = 0.52;
    const goldCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.96, 0.13), sGold);
    const goldCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.13), sGold);
    goldCrossH.position.y = 0.12;
    // Glowing green veins running across wood
    const veinMat = new THREE.MeshBasicMaterial({ color: 0x4cff98 });
    for (const s of [-1, 1]) {
      const sideGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), sGemMat);
      sideGem.position.set(s * 0.24, 0.34, 0.08);
      const vein = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.52, 0.125), veinMat);
      vein.position.set(s * 0.18, -0.08, 0); vein.rotation.z = s * 0.26;
      shieldPivot.add(sideGem, vein);
    }
    shieldCenterGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), sGemMat);
    shieldCenterGem.position.set(0, 0.12, 0.1);
    shieldPivot.add(bodyPlate, tipLower, rimTop, goldCrossV, goldCrossH, shieldCenterGem);

    // 7 retractable magical wooden-emerald spikes bursting forward during Verdant Dash!
    const spikeMat = new THREE.MeshStandardMaterial({ color: 0x48e88a, emissive: 0x1ee874, emissiveIntensity: 1.2, roughness: 0.35 });
    const spCoords = [[0, 0.12], [-0.24, 0.32], [0.24, 0.32], [-0.26, -0.14], [0.26, -0.14], [0, 0.44], [0, -0.34]];
    for (const [sx, sy] of spCoords) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.68, 5), spikeMat);
      sp.rotation.x = Math.PI / 2;
      sp.position.set(sx, sy, 0.34);
      sp.scale.set(1, 0.01, 1);
      sp.visible = false;
      shieldPivot.add(sp);
      shieldSpikes.push(sp);
    }

    // Default rest pose: equipped proudly on player's BACK!
    shieldPivot.position.set(0, 1.15, 0.34);
    shieldPivot.rotation.set(0, 0, 0);
    shieldPivot.visible = false;
    root.add(shieldPivot);
  }

  // Double-layered luminous cleave ribbon for crisp visual impact
  const slashOuterMat = new THREE.MeshBasicMaterial({
    color: 0xffd65e,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const slashInnerMat = new THREE.MeshBasicMaterial({
    color: 0xe6f8ff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const slashGroup = new THREE.Group();
  slashGroup.position.set(0, 1.05, -0.42);
  const slashOuter = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.85, 28, 1, Math.PI * 0.08, Math.PI * 0.95), slashOuterMat);
  slashOuter.rotation.x = Math.PI / 2;
  const slashInner = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.58, 24, 1, Math.PI * 0.16, Math.PI * 0.78), slashInnerMat);
  slashInner.rotation.x = Math.PI / 2;
  slashGroup.add(slashOuter, slashInner);
  root.add(slashGroup);

  let mixer = null;
  let actions = {};
  let current = null;
  let attackTimer = 0;
  let swingDir = 1;
  let ready = false;
  let swordVisible = isPlayerHero;

  loadTemplate(kind).then((gltf) => {
    const cloned = cloneSkinned(gltf.scene);
    cloned.scale.setScalar(1.0);
    cloned.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.frustumCulled = false;
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (m.map) { m.map.anisotropy = 4; m.map.needsUpdate = true; }
            if (m.normalMap) { m.normalMap.anisotropy = 4; m.normalMap.needsUpdate = true; }
            if (typeof m.metalness === 'number' && m.name && /cape|crest|robe|cloth|fabric|hair/i.test(m.name)) {
              m.metalness = Math.min(m.metalness, 0.08);
              m.roughness = Math.max(m.roughness ?? 0.65, 0.62);
            }
          }
        }
      }
    });
    holder.add(cloned);

    // Anchor forged Celestial Broadsword DIRECTLY inside the real Right Arm bone!
    if (swordMesh) {
      cloned.traverse((o) => {
        if (o.name === 'ArmR') armRBone = o;
      });
      if (armRBone) {
        // Hand grip offset relative to shoulder bone ArmR (y down arm, z forward) — gleams cleanly beside right hip, straight horizontal!
        swordHolder.position.set(kind === 'female' ? -0.10 : -0.14, kind === 'female' ? -0.40 : -0.44, 0.08);
        swordHolder.rotation.set(0, -0.16, 0);
        armRBone.add(swordHolder);
      } else {
        swordHolder.position.set(0.38, 0.96, -0.18);
        root.add(swordHolder);
      }
    }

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

  let dashAnimTimer = 0;
  let bobT = 0;
  function update(dt, { speed = 0, running = false } = {}) {
    bobT += dt;
    if (mixer) mixer.update(dt);

    // --- 8-BEAT SIGNATURE VERDANT DASH SHIELD POSE (prep -> forward -> spikes -> lunge -> retract!) ---
    if (shieldPivot && shieldEquipped) {
      shieldPivot.visible = true;
      if (dashAnimTimer > 0) {
        dashAnimTimer = Math.max(0, dashAnimTimer - dt);
        const p = 1 - dashAnimTimer / 0.62; // 0..1 across full dash
        if (p < 0.18) {
          // Preparation crouch & shield whips forward!
          const w = p / 0.18;
          holder.position.y = -0.18 * w;
          shieldPivot.position.set(0, THREE.MathUtils.lerp(1.15, 1.02, w), THREE.MathUtils.lerp(0.34, -0.78, w));
          shieldPivot.rotation.set(0, Math.PI * w, 0);
          if (shieldCenterGem) shieldCenterGem.material.emissiveIntensity = 0.85 + w * 2.2;
        } else if (p < 0.72) {
          // Explosive straight lunge with 7 emerald spikes extended forward!
          const sExt = Math.min(1, (p - 0.18) / 0.1);
          holder.position.y = -0.16;
          shieldPivot.position.set(0, 1.0, -0.92);
          shieldPivot.rotation.set(0, Math.PI, 0);
          for (const sp of shieldSpikes) {
            sp.visible = true;
            sp.scale.set(1, 0.2 + sExt * 1.15, 1);
            sp.position.z = 0.18 + sExt * 0.34;
          }
          if (shieldCenterGem) shieldCenterGem.material.emissiveIntensity = 3.2;
        } else {
          // Recovery: spikes retract & shield returns smoothly to back!
          const r = (p - 0.72) / 0.28;
          holder.position.y = -0.16 * (1 - r);
          shieldPivot.position.set(0, THREE.MathUtils.lerp(1.0, 1.15, r), THREE.MathUtils.lerp(-0.92, 0.34, r));
          shieldPivot.rotation.set(0, Math.PI * (1 - r), 0);
          for (const sp of shieldSpikes) {
            sp.scale.set(1, Math.max(0.01, (1 - r) * 1.2), 1);
            sp.visible = r < 0.92;
          }
          if (shieldCenterGem) shieldCenterGem.material.emissiveIntensity = THREE.MathUtils.lerp(3.2, 0.85, r);
        }
      } else {
        holder.position.y = 0;
        shieldPivot.position.set(0, 1.15 + Math.sin(bobT * 2.4) * 0.02, 0.34);
        shieldPivot.rotation.set(0, 0, 0);
        for (const sp of shieldSpikes) sp.visible = false;
        if (shieldCenterGem) shieldCenterGem.material.emissiveIntensity = 0.85;
      }
    }

    if (attackTimer > 0) {
      attackTimer = Math.max(0, attackTimer - dt);
      const t = 1 - attackTimer / 0.42;
      // Weighty 3-phase HORIZONTAL cleave keeping sword 100% LOCKED in ArmR hand bone!
      if (swordMesh) swordMesh.visible = swordVisible;
      if (t < 0.24) {
        // Wind-up: rotate right shoulder back, torso coils right
        const w = t / 0.24;
        holder.rotation.y = Math.PI - swingDir * 0.48 * w;
        slashOuterMat.opacity = 0;
        slashInnerMat.opacity = 0;
      } else if (t < 0.68) {
        // Explosive horizontal cleave sweep + glowing arc ribbon
        const p = (t - 0.24) / 0.44;
        const ease = 1 - Math.pow(1 - p, 2.3);
        holder.rotation.y = Math.PI + swingDir * (-0.48 + ease * 1.18);
        const op = Math.sin(p * Math.PI);
        slashOuterMat.opacity = op * 0.95;
        slashInnerMat.opacity = op * 0.88;
        slashGroup.rotation.z = swingDir * (-1.35 + ease * 2.7);
        slashGroup.rotation.x = 0.08 * swingDir;
      } else {
        // Smooth follow-through & recovery back to forward stance
        const r = (t - 0.68) / 0.32;
        holder.rotation.y = Math.PI + swingDir * 0.70 * (1 - r);
        slashOuterMat.opacity = Math.max(0, (1 - r) * 0.38);
        slashInnerMat.opacity = 0;
      }
      // Keep sword firmly horizontal in hand while ArmR plays Attack swing
      if (armRBone) {
        // Counter-pitch ArmR X slightly so blade always cuts crisp & horizontal to ground!
        const armSwing = t < 0.24
          ? -(t / 0.24) * 0.95
          : t < 0.68
            ? -0.95 + ((t - 0.24) / 0.44) * 0.25
            : -0.70 * (1 - (t - 0.68) / 0.32);
        swordHolder.rotation.set(armSwing * 0.35, 0, 0);
      }
      switchTo('Attack', 0.06);
      // After mixer.update() runs, override ArmR yaw slightly for wide crisp horizontal arc
      if (armRBone) {
        const sweep = t < 0.24
          ? -0.9 * swingDir * (t / 0.24)
          : t < 0.68
            ? swingDir * (-0.9 + (1 - Math.pow(1 - (t - 0.24) / 0.44, 2.2)) * 2.05)
            : swingDir * 1.15 * (1 - (t - 0.68) / 0.32);
        armRBone.rotation.x = -Math.PI * 0.42;
        armRBone.rotation.y = sweep;
        armRBone.rotation.z = 0.14;
      }
      return;
    }

    // Smooth resting idle/walk/run: sword stays CONSTANT & HORIZONTAL inside ArmR hand bone!
    holder.rotation.y = Math.PI;
    slashOuterMat.opacity = 0;
    slashInnerMat.opacity = 0;
    if (swordMesh) {
      swordMesh.visible = swordVisible;
      // Keep sword straight horizontal to the ground by canceling ArmR's tiny idle/run pitch swing!
      if (armRBone) {
        swordHolder.rotation.set(-armRBone.rotation.x, 0, -armRBone.rotation.z * 0.5);
      }
    }

    if (speed > 0.25) switchTo(running ? 'Run' : 'Walk', 0.14);
    else switchTo('Idle', 0.2);
  }

  return {
    root,
    update,
    isReady: () => ready,
    triggerAttack: () => {
      swingDir = -swingDir;
      attackTimer = 0.42;
    },
    setSwordVisible: (v) => { swordVisible = Boolean(v); },
    setShieldEquipped: (v) => { shieldEquipped = Boolean(v); if (shieldPivot) shieldPivot.visible = Boolean(v); },
    triggerDashAnim: () => { dashAnimTimer = 0.62; }
  };
}
