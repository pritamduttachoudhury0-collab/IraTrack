/**
 * ELYSIUM — Animated Celestial Fairies & Arch-Fairy Lumina
 * Styled in ART_BIBLE.md palette: pearlescent ivory, celestial gold & glowing sky-cyan wings.
 */
import * as THREE from 'three';

function makeWingPair(span = 0.28, color = 0xc8f6ff) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(span * 0.65, span * 0.72, span, span * 0.34);
  shape.quadraticCurveTo(span * 0.78, -span * 0.08, 0, -span * 0.06);
  const geo = new THREE.ShapeGeometry(shape, 10);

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
 * Arch-Fairy Lumina — Sculpted celestial guardian hovering above the Grand Hall dais.
 */
export function createArchFairy(glowTex) {
  const root = new THREE.Group();

  const robeMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    emissive: 0x62b8ff,
    emissiveIntensity: 0.32,
    roughness: 0.35,
    metalness: 0.1
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c84d,
    emissive: 0xb67d18,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.85
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffe4d0,
    roughness: 0.65
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x7fd8ff,
    emissive: 0x2a88e0,
    emissiveIntensity: 0.35,
    roughness: 0.4
  });

  const body = new THREE.Group();
  root.add(body);

  // Flowing gown skirt & torso
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.08, 14), robeMat);
  skirt.position.y = 1.0;
  skirt.castShadow = true;
  body.add(skirt);

  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 18), goldMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 1.38;
  body.add(sash);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.46, 12), robeMat);
  torso.position.y = 1.56;
  body.add(torso);

  // Stylized head (consistent ~1:3.4 chibi-heroic proportion)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), skinMat);
  head.position.y = 2.02;
  head.castShadow = true;
  body.add(head);

  // Painted anime-style glowing blue eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e5cd6 });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeMat);
    eye.scale.set(0.9, 1.25, 0.5);
    eye.position.set(s * 0.095, 2.0, 0.235);
    body.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint.position.set(s * 0.088, 2.025, 0.256);
    body.add(glint);
  }

  // Luminous celestial hair cap & back flow
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.295, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairTop.position.set(0, 2.06, -0.02);
  body.add(hairTop);
  const hairBack = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.92, 10), hairMat);
  hairBack.position.set(0, 1.66, -0.18);
  hairBack.rotation.x = 0.16;
  body.add(hairBack);

  // Floating golden halo crown
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 8, 24), goldMat);
  crown.rotation.x = Math.PI / 2 - 0.15;
  crown.position.set(0, 2.42, -0.04);
  body.add(crown);

  // Large iridescent butterfly wings
  const topWings = makeWingPair(0.95, 0xa8f2ff);
  topWings.group.position.set(0, 1.66, -0.18);
  const botWings = makeWingPair(0.62, 0xffe89e);
  botWings.group.position.set(0, 1.44, -0.18);
  botWings.group.rotation.z = 0.25;
  body.add(topWings.group, botWings.group);

  // Radiant ambient halo behind her
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x8ae8ff,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  aura.position.set(0, 1.62, -0.12);
  aura.scale.set(2.8, 2.8, 1);
  body.add(aura);

  let t = 0;
  function update(dt) {
    t += dt;
    body.position.y = 0.38 + Math.sin(t * 2.0) * 0.16;
    const flap = Math.sin(t * 7.5) * 0.32;
    topWings.left.rotation.y = 0.35 + flap;
    topWings.right.rotation.y = -0.35 - flap;
    botWings.left.rotation.y = 0.28 + flap * 0.8;
    botWings.right.rotation.y = -0.28 - flap * 0.8;
    crown.rotation.z += dt * 0.5;
  }

  return { root, update };
}
