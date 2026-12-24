/**
 * ELYSIUM — Graceful Sculpted Fairies & Beautiful Arch-Fairy Lumina
 * Full articulated arms, forearms, delicate glowing hands, layered starlight gown,
 * braided celestial silver-blue hair, tiara crown, expressive eyes & blush,
 * iridescent double butterfly-angel wings, and soft hovering motion.
 */
import * as THREE from 'three';

function makeWingPair(span = 0.28, color = 0xc8f6ff, opacity = 0.72) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(span * 0.35, span * 0.92, span * 1.05, span * 0.78, span * 1.0, span * 0.28);
  shape.bezierCurveTo(span * 0.92, -span * 0.1, span * 0.45, -span * 0.22, 0, -span * 0.06);
  const geo = new THREE.ShapeGeometry(shape, 14);

  const left = new THREE.Mesh(geo, mat);
  const right = new THREE.Mesh(geo, mat);
  right.scale.x = -1;
  g.add(left, right);
  return { group: g, left, right };
}

export function createFairySwarm(scene, specs, glowTex) {
  const root = new THREE.Group();
  scene.add(root);
  const fairies = [];
  let t = 0;

  for (const sp of specs) {
    const f = new THREE.Group();
    const coreColor = sp.color ?? 0x9ef0ff;
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.11 * (sp.scale || 1), 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    f.add(body);

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex,
      color: coreColor,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    halo.scale.setScalar(0.88 * (sp.scale || 1));
    f.add(halo);

    const wings = makeWingPair(0.32 * (sp.scale || 1), sp.wingColor ?? 0xd8fbff);
    wings.group.position.set(0, 0.03, -0.02);
    f.add(wings.group);

    root.add(f);
    fairies.push({
      group: f,
      wings,
      halo,
      cx: sp.x,
      cy: sp.y,
      cz: sp.z,
      rx: sp.rx ?? 1.8,
      rz: sp.rz ?? 1.4,
      ry: sp.ry ?? 0.35,
      speed: sp.speed ?? 0.75,
      phase: sp.phase ?? Math.random() * Math.PI * 2
    });
  }

  function update(dt) {
    t += dt;
    for (const f of fairies) {
      const a = t * f.speed + f.phase;
      const nx = f.cx + Math.cos(a) * f.rx;
      const nz = f.cz + Math.sin(a * 1.3) * f.rz;
      const ny = f.cy + Math.sin(a * 2.1) * f.ry;
      f.group.position.set(nx, ny, nz);
      f.group.rotation.y = Math.atan2(Math.cos(a * 1.3) * f.rz * 1.3, -Math.sin(a) * f.rx);
      const flap = Math.sin(t * 22 + f.phase) * 0.55;
      f.wings.left.rotation.y = 0.28 + flap;
      f.wings.right.rotation.y = -0.28 - flap;
    }
  }

  return { root, update, setVisible: (v) => { root.visible = v; } };
}

/**
 * Elder Lumina — Beautiful celestial Arch-Fairy with sculpted arms, delicate hands,
 * flowing layered starlight gown, cascading silver-azure hair, golden tiara,
 * expressive sparkling eyes, blush, and radiant iridescent double wings.
 */
export function createArchFairy(glowTex) {
  const root = new THREE.Group();

  const robeOuterMat = new THREE.MeshStandardMaterial({
    color: 0xf7fbff,
    emissive: 0x8ed2ff,
    emissiveIntensity: 0.24,
    roughness: 0.36,
    metalness: 0.08
  });
  const robeInnerMat = new THREE.MeshStandardMaterial({
    color: 0xbde8ff,
    emissive: 0x4caeff,
    emissiveIntensity: 0.28,
    roughness: 0.42
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf6cf62,
    emissive: 0xc28a1c,
    emissiveIntensity: 0.42,
    roughness: 0.22,
    metalness: 0.88
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffe6d4,
    roughness: 0.62
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0xb8e6ff,
    emissive: 0x4ea6f2,
    emissiveIntensity: 0.26,
    roughness: 0.38
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0xeaf6ff,
    emissive: 0x7bc8ff,
    emissiveIntensity: 0.2,
    roughness: 0.42
  });

  const body = new THREE.Group();
  root.add(body);

  // Flowing double-layered starlight gown
  const outerSkirt = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.18, 20), robeOuterMat);
  outerSkirt.position.y = 0.96;
  outerSkirt.castShadow = true;
  const innerSkirt = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.24, 16), robeInnerMat);
  innerSkirt.position.y = 0.9;
  const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.03, 8, 28), goldMat);
  hemTrim.rotation.x = Math.PI / 2;
  hemTrim.position.y = 0.39;
  const waistSash = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.042, 8, 20), goldMat);
  waistSash.rotation.x = Math.PI / 2;
  waistSash.position.y = 1.44;
  // Front ribbon drape
  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.04), goldMat);
  ribbon.position.set(0, 1.06, 0.36);
  ribbon.rotation.x = -0.26;
  body.add(outerSkirt, innerSkirt, hemTrim, waistSash, ribbon);

  // Sculpted bodice, delicate collar & neck
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.44, 14), robeOuterMat);
  torso.position.y = 1.64;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.032, 8, 18), goldMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.85;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.16, 10), skinMat);
  neck.position.y = 1.92;
  body.add(torso, collar, neck);

  // --- GRACEFUL ARTICULATED ARMS, SLEEVES, BRACERS & HANDS ---
  const arms = [];
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.22, 1.78, 0.0);

    // Puffed celestial silk shoulder cap
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), sleeveMat);
    shoulder.add(puff);

    // Upper arm
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.3, 10), skinMat);
    upper.position.set(s * 0.08, -0.15, 0.04);
    upper.rotation.z = s * 0.48;
    upper.rotation.x = -0.35;
    shoulder.add(upper);

    // Elbow & graceful outward forearm welcoming gesture
    const elbow = new THREE.Group();
    elbow.position.set(s * 0.18, -0.27, 0.12);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.038, 0.28, 10), skinMat);
    forearm.position.set(s * 0.09, -0.05, 0.12);
    forearm.rotation.x = Math.PI * 0.36;
    forearm.rotation.z = -s * 0.38;
    elbow.add(forearm);

    // Draped gossamer sleeve cuff
    const cuff = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.18, 10), sleeveMat);
    cuff.position.set(s * 0.07, -0.02, 0.08);
    cuff.rotation.x = Math.PI * 0.36;
    elbow.add(cuff);

    // Gold wrist bangle
    const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 6, 12), goldMat);
    bangle.position.set(s * 0.14, -0.08, 0.2);
    bangle.rotation.x = Math.PI / 2;
    elbow.add(bangle);

    // Sculpted palm + delicate fingers reaching slightly outward & upward
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skinMat);
    hand.scale.set(0.85, 0.65, 1.25);
    hand.position.set(s * 0.18, -0.09, 0.25);
    elbow.add(hand);

    // Tiny luminous star-spark hovering softly above her open palm
    const orb = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: 0xaef6ff, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    orb.position.set(s * 0.19, 0.02, 0.28);
    orb.scale.setScalar(0.32);
    elbow.add(orb);

    shoulder.add(elbow);
    body.add(shoulder);
    arms.push({ shoulder, elbow, side: s });
  }

  // Sculpted graceful head + expressive sparkling eyes + soft blush + smile
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.255, 20, 16), skinMat);
  head.position.y = 2.18;
  head.castShadow = true;
  body.add(head);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1b64e0 });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xffa4b6, transparent: true, opacity: 0.5 });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), eyeMat);
    eye.scale.set(0.95, 1.25, 0.5);
    eye.position.set(s * 0.092, 2.16, 0.222);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint.position.set(s * 0.084, 2.185, 0.244);
    const lash = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.014, 0.02), new THREE.MeshBasicMaterial({ color: 0x1f2b48 }));
    lash.position.set(s * 0.092, 2.21, 0.232);
    lash.rotation.z = s * -0.14;
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.036, 10), blushMat);
    blush.position.set(s * 0.145, 2.11, 0.214);
    blush.rotation.y = s * 0.45;
    body.add(eye, glint, lash, blush);
  }
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.028, 0.007, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xc96278 })
  );
  smile.position.set(0, 2.09, 0.236);
  smile.rotation.z = Math.PI;
  body.add(smile);

  // Flowing cascading silver-azure hair, side-framing locks & crown tiara
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.278, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairTop.position.set(0, 2.21, -0.02);
  const hairBack = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.15, 14), hairMat);
  hairBack.position.set(0, 1.72, -0.19);
  hairBack.rotation.x = 0.2;
  body.add(hairTop, hairBack);

  for (const s of [-1, 1]) {
    const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.028, 0.56, 8), hairMat);
    lock.position.set(s * 0.23, 1.98, 0.08);
    lock.rotation.z = -s * 0.16;
    lock.rotation.x = 0.12;
    body.add(lock);
  }

  // Celestial golden tiara + floating halo crown
  const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 22, Math.PI), goldMat);
  tiara.position.set(0, 2.38, 0.1);
  tiara.rotation.x = -0.3;
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), new THREE.MeshBasicMaterial({ color: 0x7cf2ff }));
  gem.position.set(0, 2.46, 0.25);
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 8, 28), goldMat);
  haloRing.rotation.x = Math.PI / 2 - 0.18;
  haloRing.position.set(0, 2.66, -0.05);
  body.add(tiara, gem, haloRing);

  // Iridescent double butterfly-angel wings (large luminous top + golden lower!)
  const topWings = makeWingPair(1.18, 0xb6f4ff, 0.72);
  topWings.group.position.set(0, 1.78, -0.2);
  const botWings = makeWingPair(0.76, 0xffeaa2, 0.65);
  botWings.group.position.set(0, 1.5, -0.2);
  botWings.group.rotation.z = 0.24;
  body.add(topWings.group, botWings.group);

  // Soft radiant celestial aura
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x90eaff,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  aura.position.set(0, 1.72, -0.14);
  aura.scale.set(3.2, 3.2, 1);
  body.add(aura);

  let t = 0;
  function update(dt) {
    t += dt;
    body.position.y = 0.34 + Math.sin(t * 1.9) * 0.14;
    const flap = Math.sin(t * 6.8) * 0.28;
    topWings.left.rotation.y = 0.35 + flap;
    topWings.right.rotation.y = -0.35 - flap;
    botWings.left.rotation.y = 0.26 + flap * 0.8;
    botWings.right.rotation.y = -0.26 - flap * 0.8;
    haloRing.rotation.z += dt * 0.42;
    // Gentle welcoming arm sway
    for (const a of arms) {
      a.shoulder.rotation.x = Math.sin(t * 1.6 + a.side * 0.5) * 0.08;
      a.elbow.rotation.z = a.side * Math.sin(t * 1.4) * 0.06;
    }
  }

  return { root, update };
}
