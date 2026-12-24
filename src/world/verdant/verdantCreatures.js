/**
 * ELYSIUM — VERDANT REALM HIGH-DETAIL 3D CREATURE MODELS
 * Faithfully sculpted from the Verdant Realm Monster Design Sheet:
 *   1. Thornlings         2. Spore Sprites      3. Corrupted Wolves
 *   4. Root Guardians     5. Forest Stalkers    6. Spore Brutes
 *   7. Ancient Treants    8. Verdant Knights    9. Emerald Beetles
 *  10. Forest Harpies    11. Corrupted Stags   12. The Beast King (Corrupted + Purified Original Form!)
 * Every species has distinct anatomy, color palette, glowing runes, articulated animations & HP bar!
 */
import * as THREE from 'three';

function mkMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.rough ?? 0.72,
    metalness: opts.metal ?? 0.06,
    emissive: opts.em ?? 0x000000,
    emissiveIntensity: opts.emi ?? 0
  });
}

function makeHpBar(width = 1.4, y = 2.2) {
  const g = new THREE.Group();
  g.position.y = y;
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 0.16),
    new THREE.MeshBasicMaterial({ color: 0x0e1812, side: THREE.DoubleSide })
  );
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.06, 0.1),
    new THREE.MeshBasicMaterial({ color: 0x3ef088, side: THREE.DoubleSide })
  );
  fill.position.z = 0.01;
  g.add(bg, fill);
  return { group: g, fill, maxW: width - 0.06 };
}

function addBranchingAntler(parent, side, mat, emMat, scale = 1, x = 0.25, y = 0.65, z = 0) {
  const grp = new THREE.Group();
  grp.position.set(side * x, y, z);
  const main = new THREE.Mesh(new THREE.CylinderGeometry(0.032 * scale, 0.075 * scale, 1.05 * scale, 6), mat);
  main.position.set(side * 0.24 * scale, 0.44 * scale, 0);
  main.rotation.z = -side * 0.56;
  const tine1 = new THREE.Mesh(new THREE.ConeGeometry(0.048 * scale, 0.55 * scale, 5), emMat || mat);
  tine1.position.set(side * 0.5 * scale, 0.78 * scale, 0.06 * scale);
  tine1.rotation.z = -side * 0.35;
  const tine2 = new THREE.Mesh(new THREE.ConeGeometry(0.042 * scale, 0.46 * scale, 5), emMat || mat);
  tine2.position.set(side * 0.62 * scale, 0.52 * scale, -0.05 * scale);
  tine2.rotation.z = -side * 1.08;
  const tine3 = new THREE.Mesh(new THREE.ConeGeometry(0.038 * scale, 0.4 * scale, 5), emMat || mat);
  tine3.position.set(side * 0.22 * scale, 0.85 * scale, -0.04 * scale);
  tine3.rotation.z = -side * 0.14;
  grp.add(main, tine1, tine2, tine3);
  parent.add(grp);
  return grp;
}

export function createVerdantCreature(kind) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Shared palette matched directly to Monster Design Sheet
  const barkMid = mkMat(0x745034, { rough: 0.86 });
  const barkDark = mkMat(0x4b3320, { rough: 0.88 });
  const leafBright = mkMat(0x46b84e, { rough: 0.68 });
  const leafLush = mkMat(0x2d8a42, { rough: 0.74 });
  const leafLime = mkMat(0x88c83c, { rough: 0.65 });
  const wolfFur = mkMat(0x263230, { rough: 0.84 });
  const wolfMane = mkMat(0x1b2422, { rough: 0.86 });
  const ivoryWhite = mkMat(0xeaeae2, { rough: 0.55 });
  const knightArmor = mkMat(0xdfe6e0, { rough: 0.28, metal: 0.62 });
  const knightTeal = mkMat(0x1c7864, { rough: 0.35, metal: 0.42 });
  const goldTrim = mkMat(0xe8bd4c, { rough: 0.24, metal: 0.84 });
  const obsArmor = mkMat(0x1c1c28, { rough: 0.42, metal: 0.55 });
  const purpleCloth = mkMat(0x362448, { rough: 0.75 });
  const skinNoble = mkMat(0xe8c4a6, { rough: 0.62 });
  const emeraldGlow = mkMat(0x44ff9c, { em: 0x1ee874, emi: 1.5, rough: 0.16 });
  const cyanGlow = mkMat(0x4ef0e0, { em: 0x1cd2c4, emi: 1.45, rough: 0.16 });
  const beetleShell = mkMat(0x22b868, { rough: 0.18, metal: 0.72, em: 0x0b4a2a, emi: 0.28 });
  const beetleDark = mkMat(0x1a3026, { rough: 0.45, metal: 0.55 });
  const sporeCapMat = mkMat(0x2cc8a8, { rough: 0.38, em: 0x0e6e60, emi: 0.32 });

  const animParts = {};
  let hpBar = makeHpBar(1.35, 2.0);
  let radius = 0.75;
  let baseH = 0;

  if (kind === 'thornling') {
    // Chunky wooden imp w/ leafy ear-fronds, glowing green eyes & thick bark gauntlets
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.56, 8), barkMid);
    torso.position.y = 0.54; torso.castShadow = true;
    const loin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.22, 7), leafLush);
    loin.position.y = 0.34;
    const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), emeraldGlow);
    chestGem.position.set(0, 0.62, 0.26);
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 1), barkMid);
    head.position.y = 1.02; head.castShadow = true;
    // Glowing big oval eyes
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), emeraldGlow);
      eye.scale.set(1, 0.85, 0.55); eye.position.set(s * 0.13, 1.01, 0.32);
      // Leafy side ear fronds
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 4), leafBright);
      ear.scale.set(1, 1, 0.28); ear.position.set(s * 0.42, 1.08, 0); ear.rotation.z = -s * 1.15;
      // Head twig crest
      const twig = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.34, 4), barkDark);
      twig.position.set(s * 0.16, 1.38, -0.02); twig.rotation.z = -s * 0.45;
      const sprout = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), leafLime);
      sprout.position.set(s * 0.24, 1.5, -0.02);
      // Chunky bark arms + gauntlets
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, 0.22), barkDark);
      arm.position.set(s * 0.44, 0.54, 0.08); arm.rotation.z = s * 0.25;
      const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), barkMid);
      fist.position.set(s * 0.49, 0.32, 0.14);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.3, 6), barkDark);
      leg.position.set(s * 0.16, 0.15, 0);
      body.add(eye, ear, twig, sprout, arm, fist, leg);
      if (s === 1) animParts.armR = arm;
    }
    body.add(torso, loin, chestGem, head);
    hpBar = makeHpBar(1.1, 1.9);
    radius = 0.65;
  } else if (kind === 'spore_sprite') {
    // Plump pearly-white floating sprite with big glowing cyan-emerald spotted mushroom cap
    const bodyEgg = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), ivoryWhite);
    bodyEgg.scale.set(1, 1.05, 0.92); bodyEgg.position.y = 0.95; bodyEgg.castShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), sporeCapMat);
    cap.scale.set(1, 0.72, 1); cap.position.y = 1.28; cap.castShadow = true;
    const capRim = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.46, 0.12, 16), ivoryWhite);
    capRim.position.y = 1.26;
    // Glowing cyan spots on dome cap
    for (const [sx, sy, sz, sr] of [[0, 1.72, 0.36, 0.13], [-0.42, 1.56, 0.38, 0.11], [0.42, 1.56, 0.36, 0.1], [-0.24, 1.7, -0.34, 0.11], [0.28, 1.62, -0.32, 0.09]]) {
      const spot = new THREE.Mesh(new THREE.SphereGeometry(sr, 8, 6), cyanGlow);
      spot.scale.set(1, 0.5, 1); spot.position.set(sx, sy, sz);
      body.add(spot);
    }
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), cyanGlow);
      eye.position.set(s * 0.15, 0.96, 0.37);
      const stub = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.16, 4, 6), ivoryWhite);
      stub.position.set(s * 0.42, 0.9, 0.06); stub.rotation.z = -s * 0.9;
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), ivoryWhite);
      foot.position.set(s * 0.16, 0.56, 0.04);
      body.add(eye, stub, foot);
    }
    body.add(bodyEgg, cap, capRim);
    baseH = 0.25;
    hpBar = makeHpBar(1.15, 2.25);
    radius = 0.72;
  } else if (kind === 'corrupted_wolf') {
    // Sleek charcoal wolf predator w/ spiky mane, glowing jagged emerald runes & snarling fangs
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.95, 6, 10), wolfFur);
    torso.rotation.x = Math.PI / 2; torso.position.set(0, 0.72, 0); torso.castShadow = true;
    const mane = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), wolfMane);
    mane.scale.set(0.95, 1.05, 1.15); mane.position.set(0, 0.88, 0.45);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.42, 8), wolfFur);
    neck.position.set(0, 0.96, 0.62); neck.rotation.x = 0.65;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.48), wolfFur);
    head.position.set(0, 1.06, 0.86);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.38), wolfMane);
    snout.position.set(0, 0.98, 1.2);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.34), wolfMane);
    jaw.position.set(0, 0.86, 1.18); jaw.rotation.x = 0.28;
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 4), ivoryWhite);
    fang.position.set(-0.08, 0.91, 1.32); fang.rotation.x = Math.PI;
    const fang2 = fang.clone(); fang2.position.x = 0.08;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.78, 6), wolfMane);
    tail.position.set(0, 0.82, -0.82); tail.rotation.x = -1.2;
    // Glowing emerald rune scars along flank & shoulder
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 4), wolfMane);
      ear.position.set(s * 0.16, 1.32, 0.78); ear.rotation.x = 0.15;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), emeraldGlow);
      eye.position.set(s * 0.14, 1.12, 1.1);
      const rune1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.26, 0.08), emeraldGlow);
      rune1.position.set(s * 0.33, 0.8, 0.18); rune1.rotation.x = 0.5;
      const rune2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.06), emeraldGlow);
      rune2.position.set(s * 0.32, 0.7, -0.25); rune2.rotation.x = -0.4;
      for (const lz of [0.42, -0.42]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.62, 6), wolfFur);
        leg.position.set(s * 0.22, 0.31, lz); leg.castShadow = true;
        body.add(leg);
      }
      body.add(ear, eye, rune1, rune2);
    }
    animParts.tail = tail;
    body.add(torso, mane, neck, head, snout, jaw, fang, fang2, tail);
    hpBar = makeHpBar(1.35, 1.85);
    radius = 0.92;
  } else if (kind === 'root_guardian') {
    // Massive broad-shouldered horned bark titan w/ glowing green V-chest core & mossy gauntlets
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.18, 0.68), barkMid);
    torso.position.y = 1.65; torso.castShadow = true;
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.52, 0.55, 8), barkDark);
    waist.position.y = 0.95;
    const coreV = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), emeraldGlow);
    coreV.position.set(0, 1.72, 0.36);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.74, 0.54), barkDark);
    head.position.y = 2.48; head.castShadow = true;
    // Branching stag-antler horns w/ lush foliage
    for (const s of [-1, 1]) {
      addBranchingAntler(body, s, barkDark, leafBright, 1.05, 0.28, 2.75, 0);
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.06), emeraldGlow);
      eye.position.set(s * 0.14, 2.52, 0.28);
      const shoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), barkMid);
      shoulder.position.set(s * 0.88, 2.12, 0);
      const moss = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 6), leafLush);
      moss.scale.set(1.2, 0.65, 1); moss.position.set(s * 0.88, 2.44, 0);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.05, 0.42), barkDark);
      arm.position.set(s * 1.05, 1.38, 0.1);
      const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), barkMid);
      fist.position.set(s * 1.08, 0.74, 0.18);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.92, 0.44), barkDark);
      leg.position.set(s * 0.42, 0.46, 0);
      const waistVine = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.12), leafBright);
      waistVine.position.set(s * 0.34, 0.9, 0.32);
      body.add(eye, shoulder, moss, arm, fist, leg, waistVine);
      if (s === 1) animParts.armR = arm;
    }
    body.add(torso, waist, coreV, head);
    hpBar = makeHpBar(1.85, 3.85);
    radius = 1.25;
  } else if (kind === 'forest_stalker') {
    // Tall gaunt sinuous hunter w/ leaf-crest V-mask & elongated razor-clawed arms
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 1.15, 7), barkDark);
    torso.position.y = 1.55; torso.castShadow = true;
    const chestSeam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), emeraldGlow);
    chestSeam.position.set(0, 1.55, 0.18);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.62, 5), leafLush);
    head.rotation.x = Math.PI; head.position.set(0, 2.38, 0.04);
    const crestL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.75, 4), barkDark);
    crestL.position.set(-0.28, 2.65, -0.02); crestL.rotation.z = 0.52;
    const crestR = crestL.clone(); crestR.position.x = 0.28; crestR.rotation.z = -0.52;
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), emeraldGlow);
      eye.position.set(s * 0.1, 2.4, 0.22);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 1.48, 6), barkMid);
      arm.position.set(s * 0.44, 1.32, 0.12); arm.rotation.z = s * 0.16;
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 4), emeraldGlow);
      claw.position.set(s * 0.56, 0.48, 0.22); claw.rotation.x = Math.PI - 0.35;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 1.05, 6), barkDark);
      leg.position.set(s * 0.18, 0.52, 0);
      body.add(eye, arm, claw, leg);
      if (s === 1) animParts.armR = arm;
    }
    body.add(torso, chestSeam, head, crestL, crestR);
    hpBar = makeHpBar(1.35, 3.25);
    radius = 0.85;
  } else if (kind === 'spore_brute') {
    // Bulky mushroom juggernaut w/ wide spotted dome cap & hulking arms
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), barkDark);
    torso.scale.set(1.08, 1.15, 0.92); torso.position.y = 1.45; torso.castShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.18, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), sporeCapMat);
    cap.scale.set(1.08, 0.68, 1.08); cap.position.y = 2.45; cap.castShadow = true;
    for (const [sx, sz] of [[-0.5, 0.5], [0.55, 0.4], [0, -0.55]]) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 6), cyanGlow);
      sp.position.set(sx, 2.82, sz); body.add(sp);
    }
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, 0.45), ivoryWhite);
      arm.position.set(s * 1.12, 1.25, 0.12);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.72, 0.44), barkMid);
      leg.position.set(s * 0.44, 0.36, 0);
      body.add(arm, leg);
      if (s === 1) animParts.armR = arm;
    }
    body.add(torso, cap);
    hpBar = makeHpBar(1.85, 3.6);
    radius = 1.25;
  } else if (kind === 'ancient_treant') {
    // Towering oak guardian with SPREADING LEAFY TREE-CANOPY CROWN across shoulders & head!
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.72, 1.85, 9), barkDark);
    torso.position.y = 1.85; torso.castShadow = true;
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), emeraldGlow);
    heart.position.set(0, 1.95, 0.85);
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.9, 0.65), barkMid);
    face.position.set(0, 2.95, 0.18);
    // Wide lush spreading tree-canopy crown!
    const canopyMain = new THREE.Mesh(new THREE.IcosahedronGeometry(1.55, 1), leafLush);
    canopyMain.scale.set(1.55, 0.65, 1.05); canopyMain.position.set(0, 3.75, -0.05); canopyMain.castShadow = true;
    for (const s of [-1, 1]) {
      const sideCanopy = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 1), leafBright);
      sideCanopy.scale.set(1.2, 0.62, 1); sideCanopy.position.set(s * 1.85, 3.35, 0.05);
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.45, 7), barkDark);
      branch.position.set(s * 1.15, 2.92, 0); branch.rotation.z = -s * 0.92;
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.08), emeraldGlow);
      eye.position.set(s * 0.18, 2.98, 0.5);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.55, 0.58), barkMid);
      arm.position.set(s * 1.38, 1.55, 0.18); arm.castShadow = true;
      const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), barkDark);
      fist.position.set(s * 1.42, 0.68, 0.28);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.08, 0.58), barkDark);
      leg.position.set(s * 0.52, 0.54, 0);
      body.add(sideCanopy, branch, eye, arm, fist, leg);
      if (s === 1) animParts.armR = arm;
    }
    body.add(torso, heart, face, canopyMain);
    hpBar = makeHpBar(2.2, 4.95);
    radius = 1.65;
  } else if (kind === 'emerald_beetle') {
    // Iridescent glossy emerald-green domed carapace w/ golden rhino horn & 6 jointed legs!
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.86, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), beetleShell);
    shell.scale.set(0.95, 0.78, 1.35); shell.position.set(0, 0.48, -0.08); shell.castShadow = true;
    const goldSeam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 2.15), goldTrim);
    goldSeam.position.set(0, 0.78, -0.08);
    const thorax = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.68, 0.62, 10), beetleDark);
    thorax.rotation.x = Math.PI / 2; thorax.position.set(0, 0.55, 0.92);
    // Signature huge curved GOLDEN rhinoceros horn!
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.15, 7), goldTrim);
    horn.position.set(0, 0.78, 1.48); horn.rotation.x = 0.85;
    const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.48, 6), goldTrim);
    hornTip.position.set(0, 1.15, 1.88); hornTip.rotation.x = 0.25;
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), emeraldGlow);
      eye.position.set(s * 0.28, 0.62, 1.16);
      const mand = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 4), goldTrim);
      mand.position.set(s * 0.26, 0.42, 1.34); mand.rotation.x = Math.PI / 2 - 0.15; mand.rotation.z = s * 0.35;
      for (const lz of [-0.55, 0.05, 0.65]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.045, 0.72, 5), beetleDark);
        leg.position.set(s * 0.84, 0.32, lz); leg.rotation.z = s * 0.68;
        body.add(leg);
      }
      body.add(eye, mand);
    }
    body.add(shell, goldSeam, thorax, horn, hornTip);
    hpBar = makeHpBar(1.5, 1.95);
    radius = 1.15;
  } else if (kind === 'forest_harpy') {
    // Graceful winged fey warrior w/ wide layered emerald-to-chartreuse-gold feathered wings!
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.85, 8), knightTeal);
    torso.position.y = 1.55;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), leafLush);
    head.position.y = 2.15;
    const mask = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), skinNoble);
    mask.position.set(0, 2.12, 0.08);
    const wings = [];
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), emeraldGlow);
      eye.position.set(s * 0.09, 2.15, 0.26);
      const wing = new THREE.Group();
      wing.position.set(s * 0.24, 1.82, -0.08);
      const wInner = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.52, 0.08), leafLush);
      wInner.position.set(s * 0.55, 0.14, 0); wInner.rotation.z = s * 0.28;
      const wOuter = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.42, 0.06), leafLime);
      wOuter.position.set(s * 1.4, 0.42, 0); wOuter.rotation.z = s * 0.46;
      const wTips = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.05), goldTrim);
      wTips.position.set(s * 1.98, 0.58, 0); wTips.rotation.z = s * 0.58;
      wing.add(wInner, wOuter, wTips);
      body.add(eye, wing);
      wings.push(wing);
      // Golden raptor legs + talons
      const talon = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.62, 5), goldTrim);
      talon.position.set(s * 0.14, 0.92, 0.02);
      body.add(talon);
    }
    animParts.wings = wings;
    body.add(torso, head, mask);
    baseH = 0.85;
    hpBar = makeHpBar(1.45, 3.0);
    radius = 0.92;
  } else if (kind === 'corrupted_stag') {
    // Regal dark-charcoal deer w/ glowing green rune veins & MASSIVE branching crystal antlers!
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.98, 6, 10), wolfFur);
    torso.rotation.x = Math.PI / 2; torso.position.set(0, 1.15, 0); torso.castShadow = true;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.9, 8), wolfFur);
    neck.position.set(0, 1.65, 0.62); neck.rotation.x = 0.35;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.54), wolfFur);
    head.position.set(0, 2.08, 0.84);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 6), emeraldGlow);
      eye.position.set(s * 0.14, 2.12, 0.92);
      addBranchingAntler(body, s, emeraldGlow, cyanGlow, 1.18, 0.16, 2.16, 0.72);
      const rune = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.36, 0.07), emeraldGlow);
      rune.position.set(s * 0.34, 1.2, 0.12); rune.rotation.x = 0.4;
      for (const lz of [0.46, -0.46]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 1.05, 6), wolfFur);
        leg.position.set(s * 0.2, 0.52, lz); leg.castShadow = true;
        body.add(leg);
      }
      body.add(eye, rune);
    }
    body.add(torso, neck, head);
    hpBar = makeHpBar(1.45, 3.6);
    radius = 0.95;
  } else if (kind === 'verdant_knight') {
    // Broad ivory-white & gold sentinel w/ crested helm, cyan visor, emerald kite shield & sword!
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.92, 0.56), knightArmor);
    chest.position.y = 1.48; chest.castShadow = true;
    const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), emeraldGlow);
    chestGem.position.set(0, 1.54, 0.3);
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 0.5), knightArmor);
    helm.position.y = 2.22; helm.castShadow = true;
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 4), knightTeal);
    crest.position.set(0, 2.6, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.06), cyanGlow);
    visor.position.set(0, 2.22, 0.26);
    // HUGE Emerald-and-Gold Kite Shield
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.24, 0.14), knightTeal);
    shield.position.set(-0.68, 1.38, 0.32); shield.rotation.y = 0.24;
    const shieldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.34, 0.09), goldTrim);
    shieldTrim.position.set(-0.68, 1.38, 0.29); shieldTrim.rotation.y = 0.24;
    const shieldGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), emeraldGlow);
    shieldGem.position.set(-0.68, 1.44, 0.42);
    // Radiant Turquoise Broadsword
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.45, 0.05), cyanGlow);
    blade.position.set(0.68, 1.48, 0.45); blade.rotation.x = 0.65;
    for (const s of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), knightArmor);
      pauldron.position.set(s * 0.6, 1.84, 0);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.94, 0.34), knightArmor);
      leg.position.set(s * 0.24, 0.47, 0);
      body.add(pauldron, leg);
    }
    animParts.armR = blade;
    body.add(chest, chestGem, helm, crest, visor, shieldTrim, shield, shieldGem, blade);
    hpBar = makeHpBar(1.65, 3.15);
    radius = 1.05;
  } else if (kind === 'beast_king') {
    // --- DUAL-FORM BOSS: CORRUPTED OBSIDIAN TITAN -> ORIGINAL PURIFIED ROYAL KING! ---
    const corruptForm = new THREE.Group();
    const cChest = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.15, 1.25), obsArmor);
    cChest.position.y = 3.0; cChest.castShadow = true;
    const cWaist = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.15, 1.1, 8), purpleCloth);
    cWaist.position.y = 1.55;
    const cHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), emeraldGlow);
    cHeart.position.set(0, 3.15, 0.68);
    const cHelm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.92), obsArmor);
    cHelm.position.y = 4.62;
    const cCrown = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 6, 16), goldTrim);
    cCrown.rotation.x = Math.PI / 2; cCrown.position.y = 5.18;
    // Huge tattered royal cloak
    const cCape = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.6, 0.16), purpleCloth);
    cCape.position.set(0, 2.35, -0.78); cCape.rotation.x = 0.14;
    // Flaming emerald-cyan branching antlers!
    for (const s of [-1, 1]) {
      addBranchingAntler(corruptForm, s, obsArmor, emeraldGlow, 2.05, 0.42, 4.95, 0);
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.08), cyanGlow);
      eye.position.set(s * 0.22, 4.68, 0.48);
      const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.84, 0), obsArmor);
      pauldron.position.set(s * 1.55, 3.82, 0);
      const pSpike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 4), emeraldGlow);
      pSpike.position.set(s * 1.92, 4.48, 0); pSpike.rotation.z = -s * 0.55;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.15, 0.68), obsArmor);
      arm.position.set(s * 1.65, 2.35, 0.16); arm.castShadow = true;
      const fissure = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.12), emeraldGlow);
      fissure.position.set(s * 0.62, 2.85, 0.66); fissure.rotation.z = s * 0.35;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.55, 0.72), obsArmor);
      leg.position.set(s * 0.68, 0.78, 0);
      corruptForm.add(eye, pauldron, pSpike, arm, fissure, leg);
      if (s === 1) animParts.armR = arm;
    }
    // Sovereign emerald greatsword/scepter
    const scepter = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 4.4, 8), goldTrim);
    scepter.position.set(2.2, 2.65, 0.7);
    const sHead = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), cyanGlow);
    sHead.position.set(2.2, 4.95, 0.7);
    corruptForm.add(cChest, cWaist, cHeart, cHelm, cCrown, cCape, scepter, sHead);

    // --- ORIGINAL PURIFIED FORM (Noble Ivory & Emerald Forest King!) ---
    const pureForm = new THREE.Group();
    pureForm.visible = false;
    const pRobe = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.25, 3.3, 12), ivoryWhite);
    pRobe.position.y = 1.65; pRobe.castShadow = true;
    const pVest = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.7, 0.92), knightTeal);
    pVest.position.y = 2.85;
    const pTrim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.1, 0.98), goldTrim);
    pTrim.position.y = 1.75;
    const pMantle = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 8), leafLush);
    pMantle.scale.set(1.25, 0.45, 0.85); pMantle.position.y = 3.72;
    const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), skinNoble);
    pHead.position.y = 4.35;
    const pCrown = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.08, 6, 16), goldTrim);
    pCrown.rotation.x = Math.PI / 2; pCrown.position.y = 4.78;
    for (const s of [-1, 1]) {
      addBranchingAntler(pureForm, s, barkMid, goldTrim, 1.45, 0.36, 4.65, 0);
    }
    pureForm.add(pRobe, pVest, pTrim, pMantle, pHead, pCrown);

    body.add(corruptForm, pureForm);
    animParts.corruptForm = corruptForm;
    animParts.pureForm = pureForm;
    animParts.core = cHeart;
    hpBar = makeHpBar(3.2, 6.2);
    radius = 2.05;
  }

  root.add(hpBar.group);

  let phase = Math.random() * Math.PI * 2;
  let flashT = 0;

  return {
    root,
    body,
    radius,
    hpBar,
    animParts,
    setHpRatio(r) {
      const clamped = Math.max(0, Math.min(1, r));
      hpBar.fill.scale.x = Math.max(0.001, clamped);
      hpBar.fill.position.x = -(1 - clamped) * hpBar.maxW * 0.5;
      hpBar.fill.material.color.setHex(clamped > 0.5 ? 0x3ef088 : (clamped > 0.25 ? 0xf5b93a : 0xff4c54));
    },
    flashHit() { flashT = 0.16; },
    purify() {
      if (kind === 'beast_king' && animParts.corruptForm && animParts.pureForm) {
        animParts.corruptForm.visible = false;
        animParts.pureForm.visible = true;
      }
      hpBar.group.visible = false;
    },
    purifyBoss() {
      if (kind === 'beast_king' && animParts.corruptForm && animParts.pureForm) {
        animParts.corruptForm.visible = false;
        animParts.pureForm.visible = true;
      }
      hpBar.group.visible = false;
    },
    update(dt, { moving = false, attacking = false, stage = 1 } = {}) {
      phase += dt * (moving ? 9.5 : 3.2) * (stage > 1 ? 1.25 : 1);
      body.position.y = baseH + Math.abs(Math.sin(phase)) * (moving ? 0.14 : 0.04);
      if (animParts.wings) {
        const flap = Math.sin(phase * 1.45) * 0.52;
        animParts.wings[0].rotation.z = flap;
        animParts.wings[1].rotation.z = -flap;
      }
      if (animParts.tail) animParts.tail.rotation.y = Math.sin(phase * 1.2) * 0.35;
      if (animParts.armR) {
        animParts.armR.rotation.x = attacking ? -1.15 : Math.sin(phase) * (moving ? 0.34 : 0.08);
      }
      if (animParts.core) {
        animParts.core.material.emissiveIntensity = 1.4 + stage * 0.5 + Math.sin(phase * 2) * 0.35;
      }
      if (flashT > 0) {
        flashT = Math.max(0, flashT - dt);
        body.scale.setScalar(1 + flashT * 0.38);
      } else {
        body.scale.setScalar(1);
      }
    },
    lookAtCam(cam) {
      if (cam) hpBar.group.lookAt(cam.position);
    }
  };
}
