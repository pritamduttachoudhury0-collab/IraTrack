/**
 * ELYSIUM — Stylized In-World Collectibles (Materials & Artefacts)
 * Placed around the Heaven plaza so players can physically pick up items
 * and see them appear in the matching Inventory category tab.
 */
import * as THREE from 'three';

const PICKUP_DEFS = [
  {
    id: 'pickup_sky_crystal_w',
    itemId: 'sky_crystal',
    qty: 1,
    label: 'Sky Crystal',
    category: 'Materials',
    x: -7.6,
    z: 6.2,
    kind: 'crystal'
  },
  {
    id: 'pickup_starlight_e',
    itemId: 'sky_shard',
    qty: 1,
    label: 'Starlight Shard',
    category: 'Materials',
    x: 7.8,
    z: 6.0,
    kind: 'shard'
  },
  {
    id: 'pickup_astrolabe_relic',
    itemId: 'astrolabe_relic',
    qty: 1,
    label: 'Sunlit Astrolabe Relic',
    category: 'Artefacts',
    x: 0.0,
    z: -14.8,
    kind: 'relic'
  }
];

function makeCrystalMesh(colorHex, emissiveHex) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: emissiveHex,
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.15
  });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mat);
  gem.scale.set(0.75, 1.32, 0.75);
  gem.castShadow = true;
  g.add(gem);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffe89c,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.54, 0.72, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.68;
  g.add(ring);

  g.userData.spin = gem;
  g.userData.ring = ring;
  return g;
}

function makeRelicMesh() {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c84d,
    emissive: 0xb67b14,
    emissiveIntensity: 0.55,
    roughness: 0.24,
    metalness: 0.82
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xaef0ff,
    emissive: 0x2ea0ff,
    emissiveIntensity: 1.25,
    roughness: 0.14,
    metalness: 0.1
  });

  const spin = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.055, 10, 28), goldMat);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 10, 24), goldMat);
  inner.rotation.x = Math.PI / 3;
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), coreMat);
  spin.add(outer, inner, gem);
  g.add(spin);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.85, 28),
    new THREE.MeshBasicMaterial({ color: 0xffe68a, transparent: true, opacity: 0.82, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.78;
  g.add(ring);

  g.userData.spin = spin;
  g.userData.ring = ring;
  return g;
}

export function createPickups(scene, initialCollected = []) {
  const group = new THREE.Group();
  scene.add(group);
  const collectedSet = new Set(initialCollected);
  const items = [];
  let t = 0;

  for (const def of PICKUP_DEFS) {
    const mesh = def.kind === 'relic'
      ? makeRelicMesh()
      : makeCrystalMesh(def.kind === 'shard' ? 0xc0f5ff : 0x7be0ff, 0x2c98ff);
    mesh.position.set(def.x, 1.02, def.z);
    mesh.visible = !collectedSet.has(def.id);
    group.add(mesh);
    items.push({ ...def, mesh });
  }

  function update(dt) {
    t += dt;
    for (const it of items) {
      if (!it.mesh.visible) continue;
      it.mesh.position.y = 0.96 + Math.sin(t * 2.4 + it.x) * 0.14;
      it.mesh.userData.spin.rotation.y += dt * (it.kind === 'relic' ? 1.4 : 1.7);
      if (it.kind === 'relic') it.mesh.userData.spin.rotation.z = Math.sin(t * 1.1) * 0.25;
      const pulse = 1 + Math.sin(t * 3.0 + it.z) * 0.08;
      it.mesh.userData.ring.scale.setScalar(pulse);
    }
  }

  function getNearby(pos, maxDist = 3.2) {
    let best = null;
    let bestD = maxDist;
    for (const it of items) {
      if (collectedSet.has(it.id)) continue;
      const d = Math.hypot(pos.x - it.x, pos.z - it.z);
      if (d < bestD) {
        bestD = d;
        best = it;
      }
    }
    return best ? { ...best, dist: bestD } : null;
  }

  function collect(pickupId) {
    const it = items.find((p) => p.id === pickupId);
    if (!it || collectedSet.has(pickupId)) return null;
    collectedSet.add(pickupId);
    it.mesh.visible = false;
    return it;
  }

  function resetCollected(nextIds = []) {
    collectedSet.clear();
    for (const id of nextIds) collectedSet.add(id);
    for (const it of items) {
      it.mesh.visible = !collectedSet.has(it.id);
    }
  }

  function setVisible(v) {
    group.visible = v;
  }

  function getActivePositions() {
    return items.filter((it) => !collectedSet.has(it.id)).map((it) => ({
      x: it.x,
      z: it.z,
      kind: it.kind
    }));
  }

  return { update, getNearby, collect, resetCollected, setVisible, getActivePositions };
}
