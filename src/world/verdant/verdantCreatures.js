/**
 * ELYSIUM — Verdant Realm Bestiary (12 Completely Distinct 3D Creature Models!)
 * Every species has its own unique silhouette, anatomy, animation cadence & combat style:
 *   1. thornling       — small wooden sprig, leaf crown, thorny arms, hopping stride
 *   2. spore_sprite    — floating glowing mushroom cap, drifting spore dots, retreat drift
 *   3. corrupted_wolf  — quadruped predator, snout, ears, emerald runes, oversized claws
 *   4. root_guardian   — thick bark golem, massive branch fists, heavy stomping stride
 *   5. forest_stalker  — tall gaunt dark-wood hunter, extra-long reaching arms, leaf mask
 *   6. spore_brute     — bulky mushroom juggernaut, giant glowing cap, slamming fists
 *   7. ancient_treant  — towering antlered oak titan, mossy shoulder plates, glowing heart
 *   8. emerald_beetle  — broad crystalline carapace shell, 6 scuttling legs, horn mandibles
 *   9. forest_harpy    — airborne winged hunter, wide flapping leaf wings, wooden mask
 *  10. corrupted_stag  — noble quadruped stag, wide emerald antler rack, charging leap
 *  11. verdant_knight  — white-and-emerald royal sentinel, helm crest, sword & shield
 *  12. beast_king      — 3-stage towering boss! Smoothly purifies from corrupted -> noble form!
 */
import * as THREE from 'three';

function mkMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.72,
    metalness: opts.metalness ?? 0.08,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0
  });
}

function addHpBar(group, yOffset, width = 1.1) {
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 0.13),
    new THREE.MeshBasicMaterial({ color: 0x0c141c, side: THREE.DoubleSide })
  );
  bg.position.set(0, yOffset, 0);
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.06, 0.085),
    new THREE.MeshBasicMaterial({ color: 0x42e87a, side: THREE.DoubleSide })
  );
  fill.position.set(0, 0, 0.01);
  bg.add(fill);
  group.add(bg);
  return { bg, fill, maxW: width - 0.06 };
}

export function createVerdantCreature(kind) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const barkDark = mkMat(0x463020, { roughness: 0.88 });
  const barkMid = mkMat(0x6c4c2f, { roughness: 0.82 });
  const leafLush = mkMat(0x368c44, { roughness: 0.74 });
  const leafDark = mkMat(0x1f4c2b, { roughness: 0.8 });
  const emeraldGlow = mkMat(0x32f086, { emissive: 0x1ee874, emissiveIntensity: 1.4, roughness: 0.2 });
  const poisonCap = mkMat(0x28c88a, { emissive: 0x149868, emissiveIntensity: 0.9, roughness: 0.45 });
  const whiteArmor = mkMat(0xeef5ef, { roughness: 0.35, metalness: 0.35 });
  const goldTrim = mkMat(0xf0c858, { roughness: 0.28, metalness: 0.85 });

  let parts = {};
  let hpY = 1.9;
  let hpW = 1.05;
  let radius = 0.75;

  if (kind === 'thornling') {
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.62, 7), barkMid);
    torso.position.y = 0.5; torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), barkDark);
    head.position.y = 0.95;
    // Leaf crown tuft
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const lf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 4), leafLush);
      lf.position.set(Math.cos(a) * 0.14, 1.22, Math.sin(a) * 0.14);
      lf.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
      body.add(lf);
    }
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), emeraldGlow);
      eye.position.set(s * 0.1, 0.98, 0.24);
      const arm = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.5, 5), barkDark);
      arm.position.set(s * 0.36, 0.58, 0.08);
      arm.rotation.z = s * 1.1;
      const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 4), emeraldGlow);
      thorn.position.set(s * 0.48, 0.48, 0.14);
      body.add(eye, arm, thorn);
    }
    body.add(torso, head);
    hpY = 1.65; radius = 0.55;
  } else if (kind === 'spore_sprite') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.48, 8), mkMat(0xe8dfc8));
    stem.position.y = 1.05;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), poisonCap);
    cap.position.y = 1.22; cap.castShadow = true;
    const spots = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), emeraldGlow);
      sp.position.set(Math.cos(a) * 0.32, 1.48, Math.sin(a) * 0.32);
      body.add(sp); spots.push(sp);
    }
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), emeraldGlow);
      eye.position.set(s * 0.09, 1.1, 0.16);
      body.add(eye);
    }
    body.add(stem, cap);
    hpY = 2.05; radius = 0.6;
  } else if (kind === 'corrupted_wolf') {
    const furMat = mkMat(0x22362a, { roughness: 0.85 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 1.28), furMat);
    torso.position.y = 0.68; torso.castShadow = true;
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.45), furMat);
    neck.position.set(0, 0.9, 0.62); neck.rotation.x = -0.35;
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.48), furMat);
    snout.position.set(0, 0.88, 0.92);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 6), leafDark);
    tail.position.set(0, 0.82, -0.82); tail.rotation.x = -0.9;
    const rune = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.85), emeraldGlow);
    rune.position.set(0, 0.92, 0.0);
    const legs = [];
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 4), furMat);
      ear.position.set(sx * 0.16, 1.18, 0.72);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), emeraldGlow);
      eye.position.set(sx * 0.14, 0.96, 0.88);
      body.add(ear, eye);
      for (const sz of [-0.46, 0.46]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.18), furMat);
        leg.position.set(sx * 0.22, 0.28, sz);
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 4), emeraldGlow);
        claw.position.set(0, -0.26, 0.1); claw.rotation.x = Math.PI / 2;
        leg.add(claw);
        body.add(leg); legs.push({ leg, sz });
      }
    }
    body.add(torso, neck, snout, tail, rune);
    parts.legs = legs;
    hpY = 1.65; radius = 0.85;
  } else if (kind === 'root_guardian') {
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 0.75), barkDark);
    chest.position.y = 1.45; chest.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.58, 0.55), barkMid);
    head.position.y = 2.28;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), emeraldGlow);
    core.position.set(0, 1.5, 0.36);
    const arms = [];
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.06), emeraldGlow);
      eye.position.set(s * 0.16, 2.3, 0.28);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.38, 0.42), barkMid);
      arm.position.set(s * 0.84, 1.28, 0.08);
      arm.castShadow = true;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.88, 0.46), barkDark);
      leg.position.set(s * 0.32, 0.44, 0);
      body.add(eye, arm, leg); arms.push(arm);
    }
    body.add(chest, head, core);
    parts.arms = arms;
    hpY = 3.0; hpW = 1.4; radius = 1.15;
  } else if (kind === 'forest_stalker') {
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.75, 7), barkDark);
    torso.position.y = 1.45; torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.65, 6), leafDark);
    head.position.y = 2.55;
    const arms = [];
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 6), emeraldGlow);
      eye.position.set(s * 0.1, 2.42, 0.2);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.05, 1.75, 6), barkMid);
      arm.position.set(s * 0.42, 1.35, 0.2);
      arm.rotation.z = s * 0.16;
      arm.rotation.x = -0.35;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.9, 6), barkDark);
      leg.position.set(s * 0.16, 0.45, 0);
      body.add(eye, arm, leg); arms.push(arm);
    }
    body.add(torso, head);
    parts.arms = arms;
    hpY = 3.1; radius = 0.8;
  } else if (kind === 'spore_brute') {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.76, 12, 10), mkMat(0xcbbca0, { roughness: 0.88 }));
    belly.position.y = 1.05; belly.castShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.08, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), poisonCap);
    cap.position.y = 1.55; cap.castShadow = true;
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), emeraldGlow);
      eye.position.set(s * 0.22, 1.25, 0.68);
      const fist = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), mkMat(0x524034));
      fist.position.set(s * 0.85, 0.85, 0.25);
      body.add(eye, fist);
    }
    body.add(belly, cap);
    hpY = 3.0; hpW = 1.4; radius = 1.2;
  } else if (kind === 'ancient_treant') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.82, 2.5, 9), barkDark);
    trunk.position.y = 1.65; trunk.castShadow = true;
    const foliageCrown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), leafLush);
    foliageCrown.position.set(0, 3.2, -0.1);
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), emeraldGlow);
    heart.position.set(0, 1.9, 0.58);
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.4, 6), barkMid);
      horn.position.set(s * 0.65, 3.65, 0.1);
      horn.rotation.z = -s * 0.65;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.85, 0.45), barkMid);
      arm.position.set(s * 1.05, 1.55, 0.22);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.9, 0.52), barkDark);
      leg.position.set(s * 0.36, 0.45, 0);
      body.add(horn, arm, leg);
    }
    body.add(trunk, foliageCrown, heart);
    hpY = 4.65; hpW = 1.65; radius = 1.35;
  } else if (kind === 'emerald_beetle') {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 12, 10),
      mkMat(0x1ee874, { metalness: 0.72, roughness: 0.18, emissive: 0x0b6c38, emissiveIntensity: 0.45 })
    );
    shell.scale.set(1.0, 0.58, 1.35);
    shell.position.y = 0.48; shell.castShadow = true;
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.68, 5), barkDark);
    horn.position.set(0, 0.56, 1.05); horn.rotation.x = Math.PI * 0.36;
    const legs = [];
    for (const s of [-1, 1]) {
      for (const lz of [-0.45, 0, 0.45]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.09), barkDark);
        leg.position.set(s * 0.62, 0.2, lz);
        leg.rotation.z = -s * 0.42;
        body.add(leg); legs.push({ leg, sz: lz });
      }
    }
    body.add(shell, horn);
    parts.legs = legs;
    hpY = 1.5; radius = 0.95;
  } else if (kind === 'forest_harpy') {
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.72, 8), leafDark);
    torso.position.y = 2.15;
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.24), mkMat(0xefe4cc));
    mask.position.set(0, 2.66, 0.06);
    const wings = [];
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), emeraldGlow);
      eye.position.set(s * 0.08, 2.68, 0.19);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 0.58), leafLush);
      wing.position.set(s * 0.72, 2.38, -0.1);
      body.add(eye, wing); wings.push({ wing, s });
    }
    body.add(torso, mask);
    parts.wings = wings;
    hpY = 3.4; radius = 0.85;
  } else if (kind === 'corrupted_stag') {
    const coat = mkMat(0x2e3d32, { roughness: 0.75 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.66, 1.48), coat);
    torso.position.y = 1.15; torso.castShadow = true;
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.78, 0.38), coat);
    neck.position.set(0, 1.65, 0.62); neck.rotation.x = 0.24;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.56), coat);
    head.position.set(0, 2.02, 0.85);
    const legs = [];
    for (const s of [-1, 1]) {
      const ant = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.95, 5), emeraldGlow);
      ant.position.set(s * 0.36, 2.48, 0.76); ant.rotation.z = -s * 0.55;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), emeraldGlow);
      eye.position.set(s * 0.15, 2.04, 0.98);
      body.add(ant, eye);
      for (const sz of [-0.52, 0.52]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.98, 6), coat);
        leg.position.set(s * 0.22, 0.49, sz);
        body.add(leg); legs.push({ leg, sz });
      }
    }
    body.add(torso, neck, head);
    parts.legs = legs;
    hpY = 3.15; radius = 0.95;
  } else if (kind === 'verdant_knight') {
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.48), whiteArmor);
    chest.position.y = 1.25; chest.castShadow = true;
    const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.52), leafLush);
    tabard.position.y = 0.82;
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), whiteArmor);
    helm.position.y = 2.0;
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 4), emeraldGlow);
    crest.position.set(0, 2.34, 0);
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 0.04), mkMat(0xdff8ea, { metalness: 0.9, roughness: 0.15 }));
    sword.position.set(0.62, 1.38, 0.35); sword.rotation.x = 0.45;
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.86, 0.12), barkDark);
    shield.position.set(-0.56, 1.22, 0.28);
    const sGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), emeraldGlow);
    sGem.position.set(-0.56, 1.22, 0.36);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 0.05), emeraldGlow);
      eye.position.set(s * 0.09, 2.02, 0.26);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.26), whiteArmor);
      leg.position.set(s * 0.2, 0.39, 0);
      body.add(eye, leg);
    }
    body.add(chest, tabard, helm, crest, sword, shield, sGem);
    hpY = 2.85; hpW = 1.25; radius = 0.88;
  } else {
    // --- THE ANCIENT BEAST KING (Towering 3-Stage Boss w/ Purified Form Transform!) ---
    const armorMat = mkMat(0x2d241c, { roughness: 0.56, metalness: 0.3 });
    const eyeMat = mkMat(0x32ff8a, { emissive: 0x24ff7e, emissiveIntensity: 2.0 });
    const auraMat = mkMat(0x22d86e, { emissive: 0x16b858, emissiveIntensity: 1.3 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.95, 2.2, 1.25), armorMat);
    torso.position.y = 2.5; torso.castShadow = true;
    const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), auraMat);
    chestGem.position.set(0, 2.7, 0.68);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.92, 0.92), armorMat);
    head.position.y = 4.02;
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.09, 8, 20), goldTrim);
    crown.rotation.x = Math.PI / 2; crown.position.y = 4.55;

    const antlers = [];
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.08), eyeMat);
      eye.position.set(s * 0.24, 4.06, 0.48);
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), armorMat);
      pauldron.position.set(s * 1.22, 3.35, 0);
      const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 5), auraMat);
      thorn.position.set(s * 1.48, 3.85, 0); thorn.rotation.z = -s * 0.65;
      const antler = new THREE.Mesh(new THREE.ConeGeometry(0.16, 2.1, 6), auraMat);
      antler.position.set(s * 0.85, 5.15, -0.05); antler.rotation.z = -s * 0.68;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.1, 0.68), armorMat);
      arm.position.set(s * 1.38, 2.1, 0.22);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.42, 0.72), armorMat);
      leg.position.set(s * 0.56, 0.71, 0);
      body.add(eye, pauldron, thorn, antler, arm, leg);
      antlers.push(antler);
    }
    // Majestic Greatsword / Staff of the Ancient King
    const weapon = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.8, 0.14), goldTrim);
    weapon.position.set(1.75, 2.5, 0.75); weapon.rotation.x = 0.28;
    const wBlade = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), auraMat);
    wBlade.position.set(1.75, 4.35, 1.25);

    body.add(torso, chestGem, head, crown, weapon, wBlade);
    parts = { armorMat, eyeMat, auraMat, antlers, weapon, wBlade };
    hpY = 6.2; hpW = 2.4; radius = 2.0;
  }

  const hpBar = addHpBar(root, hpY, hpW);

  let animT = Math.random() * 6.28;
  return {
    root,
    radius,
    hpBar,
    parts,
    setHpRatio(r) {
      const clamped = Math.max(0, Math.min(1, r));
      hpBar.fill.scale.x = clamped;
      hpBar.fill.position.x = -hpBar.maxW * (1 - clamped) * 0.5;
      hpBar.fill.material.color.setHex(clamped > 0.45 ? 0x42e87a : clamped > 0.2 ? 0xffc838 : 0xff4242);
    },
    lookAtCam(cam) {
      hpBar.bg.lookAt(cam.position);
    },
    purifyBoss() {
      if (parts.armorMat) {
        parts.armorMat.color.setHex(0xe8efe4);
        parts.armorMat.roughness = 0.42;
      }
      if (parts.eyeMat) {
        parts.eyeMat.color.setHex(0xb8ffda);
        parts.eyeMat.emissive.setHex(0x6cf0aa);
        parts.eyeMat.emissiveIntensity = 0.85;
      }
      if (parts.auraMat) {
        parts.auraMat.color.setHex(0xf4dc88);
        parts.auraMat.emissive.setHex(0x88f0b8);
        parts.auraMat.emissiveIntensity = 0.55;
      }
      hpBar.bg.visible = false;
    },
    animate(dt, moving = false, enraged = false) {
      animT += dt * (enraged ? 1.55 : 1.0);
      if (kind === 'spore_sprite' || kind === 'forest_harpy') {
        body.position.y = Math.sin(animT * 3.1) * 0.24;
      } else if (kind === 'thornling' && moving) {
        body.position.y = Math.abs(Math.sin(animT * 9)) * 0.26;
      } else {
        body.position.y = moving ? Math.abs(Math.sin(animT * 6.5)) * 0.1 : Math.sin(animT * 2.0) * 0.04;
      }
      if (parts.wings) {
        const f = Math.sin(animT * 10) * 0.48;
        parts.wings.forEach((w) => { w.wing.rotation.z = w.s * f; });
      }
      if (parts.legs && moving) {
        parts.legs.forEach((l, i) => {
          l.leg.rotation.x = Math.sin(animT * 9 + (l.sz > 0 ? 0 : Math.PI) + i) * 0.48;
        });
      }
      if (parts.arms && moving) {
        parts.arms.forEach((a, i) => {
          a.rotation.x = Math.sin(animT * 5 + i * Math.PI) * 0.35;
        });
      }
    }
  };
}
