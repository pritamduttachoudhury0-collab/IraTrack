/**
 * ELYSIUM — Phase 4 Combat System, Enemy AI, Telegraphed Attacks & Boss Fight
 * Features:
 * - Corrupted Wisps (3 trial enemies) & Rift Warden (Sanctuary Trial Mini-Boss)
 * - Patrol -> Chase -> Telegraphed Red Ring -> Attack Strike -> Stagger Knockback
 * - Forward melee cone hits, Starlight Slash AoE skill, Celestial Nova heal+shockwave
 * - Hitstop flash, spark particles, floating projected damage numbers & XP/loot callbacks
 */
import * as THREE from 'three';
import { getCrystalEnemyPbr, getGoldTrimPbr } from '../core/proceduralPbr.js';

function createEnemyMesh(isBoss, theme = null) {
  const g = new THREE.Group();
  const s = isBoss ? 1.85 : 1.0;

  const baseColor = theme?.body ?? (isBoss ? 0x2a1426 : 0x231a34);
  const emColor = theme?.em ?? (isBoss ? 0x8a102c : 0x521646);
  const eyeColor = theme?.eye ?? (isBoss ? 0xff422e : 0xff5ca8);
  const trimColor = theme?.trim ?? (isBoss ? 0xd99e3a : 0x9b4de0);
  const cryPbr = getCrystalEnemyPbr();
  const trimPbr = getGoldTrimPbr(2, 1);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(baseColor).offsetHSL(0, 0.12, 0.22),
    map: cryPbr.map,
    normalMap: cryPbr.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    emissive: emColor,
    emissiveMap: cryPbr.emissiveMap,
    emissiveIntensity: isBoss ? 1.45 : 1.05,
    roughness: 0.28,
    metalness: 0.42
  });
  const coreMat = new THREE.MeshBasicMaterial({ color: eyeColor });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    map: trimPbr.map,
    normalMap: trimPbr.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    emissive: emColor,
    emissiveIntensity: 0.42,
    metalness: 0.85,
    roughness: 0.24
  });

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.58 * s, 0), bodyMat);
  core.scale.set(0.95, 1.18, 0.95);
  core.position.y = 1.25 * s;
  core.castShadow = true;
  g.add(core);

  // Armored floating shoulder / halo shards
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76 * s, 0.065 * s, 8, 22), trimMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.25 * s;
  g.add(ring);

  // Glowing hostile eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085 * s, 8, 8), coreMat);
    eye.position.set(side * 0.2 * s, 1.38 * s, 0.44 * s);
    g.add(eye);
  }

  // Boss jagged crown horns
  if (isBoss) {
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16 * s, 0.58 * s, 6), trimMat);
      horn.position.set(side * 0.32 * s, 1.98 * s, 0.05);
      horn.rotation.z = -side * 0.38;
      g.add(horn);
    }
  }

  // Telegraphed ground attack danger ring
  const warnMat = new THREE.MeshBasicMaterial({
    color: 0xff2b2b,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const warnRing = new THREE.Mesh(new THREE.RingGeometry(0.3, isBoss ? 3.5 : 2.15, 28), warnMat);
  warnRing.rotation.x = -Math.PI / 2;
  warnRing.position.y = 0.06;
  g.add(warnRing);

  // Soft dark base contact ring
  const baseShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.68 * s, 20),
    new THREE.MeshBasicMaterial({ color: 0x160818, transparent: true, opacity: 0.45, depthWrite: false })
  );
  baseShadow.rotation.x = -Math.PI / 2;
  baseShadow.position.y = 0.025;
  g.add(baseShadow);

  return { group: g, core, ring, warnRing, warnMat, bodyMat };
}

export function createCombatSystem({ scene, camera, container, callbacks }) {
  const root = new THREE.Group();
  scene.add(root);

  const fxLayer = document.createElement('div');
  fxLayer.className = 'dmg-layer';
  container.appendChild(fxLayer);

  const enemies = [];
  const sparks = [];
  let t = 0;

  function spawnFloatText(worldPos, text, color = '#fff0a0', big = false) {
    const v = worldPos.clone();
    v.y += big ? 2.8 : 2.0;
    v.project(camera);
    if (v.z > 1) return;
    const x = (v.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
    const el = document.createElement('div');
    el.className = `dmg-num${big ? ' big' : ''}`;
    el.style.left = `${Math.round(x)}px`;
    el.style.top = `${Math.round(y)}px`;
    el.style.color = color;
    el.textContent = text;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 820);
  }

  function spawnSparks(pos, color = 0xffe070, count = 8) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 })
      );
      m.position.copy(pos);
      m.position.y += 1.0;
      const a = Math.random() * Math.PI * 2;
      const spd = 2.6 + Math.random() * 3.8;
      root.add(m);
      sparks.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: 2.0 + Math.random() * 3.2,
        vz: Math.sin(a) * spd,
        life: 0.42
      });
    }
  }

  function spawnWave() {
    clearEnemies();
    const spots = [
      [-9.5, 9.5],
      [9.5, 9.5],
      [0.0, 17.5]
    ];
    for (let i = 0; i < spots.length; i++) {
      addEnemy({ id: `wisp_${i}`, name: 'Corrupted Wisp', x: spots[i][0], z: spots[i][1], hp: 55, atk: 9, speed: 3.1, isBoss: false });
    }
  }

  function spawnBoss() {
    clearEnemies();
    addEnemy({
      id: 'rift_warden',
      name: 'Rift Warden',
      x: 0,
      z: 16.5,
      hp: 185,
      atk: 15,
      speed: 3.4,
      isBoss: true
    });
  }

  function spawnRealmBoss(realmId) {
    clearEnemies();
    const specs = {
      verdant: { id: 'king_verdant', name: 'Bramble Sovereign', hp: 240, atk: 17, speed: 3.6, theme: { body: 0x1d4022, em: 0x1ca84a, eye: 0x86ff9c, trim: 0x94c848 } },
      infernal: { id: 'king_infernal', name: 'Pyroclast Rex', hp: 290, atk: 21, speed: 3.9, theme: { body: 0x2c1412, em: 0xd6320e, eye: 0xffd24a, trim: 0xff7828 } },
      frozen: { id: 'king_frozen', name: 'Glacier Archon', hp: 330, atk: 23, speed: 3.7, theme: { body: 0x1a3d52, em: 0x28b8ec, eye: 0xdcfaff, trim: 0x8eeeff } },
      abyssal: { id: 'king_abyssal', name: 'Leviathan Regent', hp: 360, atk: 24, speed: 3.8, theme: { body: 0x10284c, em: 0x1f7aff, eye: 0x72f0ff, trim: 0x52b8ff } },
      forgotten: { id: 'king_forgotten', name: 'Monolith Warden', hp: 390, atk: 26, speed: 3.5, theme: { body: 0x423018, em: 0xc98a18, eye: 0xffea7a, trim: 0xf4c44e } },
      storm: { id: 'king_storm', name: 'Tempest Lord', hp: 420, atk: 28, speed: 4.1, theme: { body: 0x261a42, em: 0x9842ff, eye: 0xffe4ff, trim: 0xd09cff } },
      corrupted: { id: 'king_corrupted', name: 'Void Sovereign', hp: 520, atk: 32, speed: 4.2, theme: { body: 0x160a24, em: 0xb83eff, eye: 0xfff3ba, trim: 0xffdf7a } }
    };
    const cfg = specs[realmId];
    if (!cfg) return;
    addEnemy({
      id: cfg.id,
      name: cfg.name,
      x: 0,
      z: -4.5,
      hp: cfg.hp,
      atk: cfg.atk,
      speed: cfg.speed,
      isBoss: true,
      realmTag: realmId,
      theme: cfg.theme
    });
  }

  function spawnRealmMinions(realmId) {
    clearEnemies();
    const specs = {
      verdant: { prefix: 'vs', name: 'Verdant Sprite', hp: 65, atk: 10, speed: 3.2, theme: { body: 0x204d28, em: 0x1fa854, eye: 0x9cffb4, trim: 0x7be06c } },
      infernal: { prefix: 'cs', name: 'Cinder Sentinel', hp: 82, atk: 13, speed: 3.4, theme: { body: 0x381814, em: 0xb82e12, eye: 0xffbc42, trim: 0xff6828 } },
      frozen: { prefix: 'fs', name: 'Frost Stalker', hp: 96, atk: 14, speed: 3.4, theme: { body: 0x1c445c, em: 0x28a4d8, eye: 0xdcfaff, trim: 0x7ce8ff } },
      abyssal: { prefix: 'ts', name: 'Tide Sentinel', hp: 108, atk: 15, speed: 3.5, theme: { body: 0x122a4e, em: 0x1f68e0, eye: 0x72f0ff, trim: 0x4aa2ff } },
      forgotten: { prefix: 'dc', name: 'Dust Construct', hp: 118, atk: 16, speed: 3.3, theme: { body: 0x4a381c, em: 0xc28a1e, eye: 0xffe478, trim: 0xebb448 } },
      storm: { prefix: 'gs', name: 'Gale Spark', hp: 128, atk: 18, speed: 3.8, theme: { body: 0x2a1c48, em: 0x8a3cf0, eye: 0xffd8ff, trim: 0xc48aff } },
      corrupted: { prefix: 've', name: 'Void Echo', hp: 145, atk: 20, speed: 3.9, theme: { body: 0x1a0c2c, em: 0x9e30f0, eye: 0xfff0b2, trim: 0xe8c464 } }
    };
    const cfg = specs[realmId];
    if (!cfg) return;
    addEnemy({ id: `${cfg.prefix}_1`, name: cfg.name, x: -6.6, z: 3.4, hp: cfg.hp, atk: cfg.atk, speed: cfg.speed, isBoss: false, realmTag: realmId, theme: cfg.theme });
    addEnemy({ id: `${cfg.prefix}_2`, name: cfg.name, x: 6.6, z: 3.4, hp: cfg.hp, atk: cfg.atk, speed: cfg.speed, isBoss: false, realmTag: realmId, theme: cfg.theme });
  }

  function addEnemy({ id, name, x, z, hp, atk, speed, isBoss, realmTag = null, theme = null }) {
    const rig = createEnemyMesh(isBoss, theme);
    rig.group.position.set(x, 0, z);
    root.add(rig.group);
    enemies.push({
      id,
      name,
      hp,
      maxHp: hp,
      atk,
      speed,
      isBoss,
      realmTag,
      theme,
      baseEm: theme?.em ?? (isBoss ? 0x8a102c : 0x521646),
      homeX: x,
      homeZ: z,
      rig,
      hitFlash: 0,
      state: 'patrol', // patrol | chase | telegraph | cooldown
      stateTimer: 0,
      patrolPhase: Math.random() * 6.28,
      attackRange: isBoss ? 3.55 : 2.25
    });
  }

  function clearEnemies() {
    while (enemies.length) {
      const e = enemies.pop();
      root.remove(e.rig.group);
    }
  }

  function damageEnemy(enemy, amount, knockFrom, color = '#ffe878', isCrit = false) {
    enemy.hp = Math.max(0, enemy.hp - amount);
    enemy.hitFlash = 0.16;
    const dx = enemy.rig.group.position.x - knockFrom.x;
    const dz = enemy.rig.group.position.z - knockFrom.z;
    const d = Math.hypot(dx, dz) || 1;
    const kb = enemy.isBoss ? 0.55 : 1.2;
    enemy.rig.group.position.x += (dx / d) * kb;
    enemy.rig.group.position.z += (dz / d) * kb;

    spawnSparks(enemy.rig.group.position, isCrit ? 0x7ce8ff : 0xffe066, isCrit ? 12 : 7);
    spawnFloatText(enemy.rig.group.position, `${amount}${isCrit ? '!' : ''}`, color, isCrit);

    if (enemy.hp <= 0) {
      spawnSparks(enemy.rig.group.position, enemy.isBoss ? 0xff9248 : 0xc070ff, enemy.isBoss ? 22 : 12);
      const idx = enemies.indexOf(enemy);
      if (idx >= 0) enemies.splice(idx, 1);
      root.remove(enemy.rig.group);
      callbacks.onEnemyDefeated?.(enemy);
    }
  }

  function playerMeleeAttack(playerPos, playerYaw, atk) {
    const fwdX = -Math.sin(playerYaw);
    const fwdZ = -Math.cos(playerYaw);
    let hits = 0;
    for (const e of [...enemies]) {
      const dx = e.rig.group.position.x - playerPos.x;
      const dz = e.rig.group.position.z - playerPos.z;
      const d = Math.hypot(dx, dz);
      if (d <= (e.isBoss ? 4.3 : 3.6)) {
        const dot = (dx * fwdX + dz * fwdZ) / (d || 1);
        if (dot > -0.25 || d < 1.8) {
          damageEnemy(e, atk, playerPos, '#fff29c', false);
          hits += 1;
        }
      }
    }
    return hits;
  }

  function playerAoeSkill(playerPos, radius, amount, color = '#7ee8ff') {
    spawnSparks(playerPos, 0x86e8ff, 16);
    let hits = 0;
    for (const e of [...enemies]) {
      const d = Math.hypot(e.rig.group.position.x - playerPos.x, e.rig.group.position.z - playerPos.z);
      if (d <= radius) {
        damageEnemy(e, amount, playerPos, color, true);
        hits += 1;
      }
    }
    return hits;
  }

  function update(dt, playerPos, active) {
    t += dt;
    // Update spark particles
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        root.remove(s.mesh);
        sparks.splice(i, 1);
        continue;
      }
      s.vy -= 12 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.mesh.material.opacity = Math.max(0, s.life / 0.42);
    }

    if (!active) return;

    for (const e of enemies) {
      const ep = e.rig.group.position;
      const dx = playerPos.x - ep.x;
      const dz = playerPos.z - ep.z;
      const d = Math.hypot(dx, dz) || 0.001;

      // Subtle floating idle animation
      e.rig.core.position.y = (e.isBoss ? 2.3 : 1.25) + Math.sin(t * 3.1 + e.patrolPhase) * 0.14;
      e.rig.ring.position.y = e.rig.core.position.y;
      e.rig.ring.rotation.z += dt * (e.isBoss ? 1.8 : 2.6);
      e.rig.group.rotation.y = Math.atan2(dx, dz);

      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        e.rig.bodyMat.emissive.setHex(0xffffff);
        e.rig.bodyMat.emissiveIntensity = 1.6;
      } else {
        const enraged = e.isBoss && e.hp < e.maxHp * 0.5;
        e.rig.bodyMat.emissive.setHex(enraged ? 0xff2810 : e.baseEm);
        e.rig.bodyMat.emissiveIntensity = enraged ? 1.15 : 0.72;
      }

      if (e.state === 'patrol') {
        if (d < 16.5) {
          e.state = 'chase';
        } else {
          const px = e.homeX + Math.cos(t * 0.6 + e.patrolPhase) * 2.2;
          const pz = e.homeZ + Math.sin(t * 0.6 + e.patrolPhase) * 1.8;
          ep.x += (px - ep.x) * dt * 1.5;
          ep.z += (pz - ep.z) * dt * 1.5;
        }
        e.rig.warnMat.opacity = 0;
      } else if (e.state === 'chase') {
        if (d <= e.attackRange) {
          e.state = 'telegraph';
          e.stateTimer = e.isBoss ? 0.95 : 0.78;
        } else {
          ep.x += (dx / d) * e.speed * dt;
          ep.z += (dz / d) * e.speed * dt;
        }
        e.rig.warnMat.opacity = 0;
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        e.rig.warnMat.opacity = 0.36 + Math.sin(t * 24) * 0.16;
        if (e.stateTimer <= 0) {
          e.rig.warnMat.opacity = 0;
          if (d <= e.attackRange + 0.45) {
            spawnSparks(playerPos, 0xff4040, 6);
            spawnFloatText(playerPos, `-${e.atk}`, '#ff6868', false);
            callbacks.onPlayerHit?.(e.atk, ep);
          }
          e.state = 'cooldown';
          e.stateTimer = e.isBoss ? 1.15 : 1.0;
        }
      } else if (e.state === 'cooldown') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) e.state = 'chase';
      }

      // Keep enemies inside walkable plaza ring
      const er = Math.hypot(ep.x, ep.z);
      if (er > 24.5) { ep.x = (ep.x / er) * 24.5; ep.z = (ep.z / er) * 24.5; }
    }
  }

  function getActiveBoss() {
    const b = enemies.find((e) => e.isBoss);
    return b ? { name: b.name, hp: b.hp, maxHp: b.maxHp } : null;
  }

  return {
    root,
    spawnWave,
    spawnBoss,
    spawnRealmMinions,
    spawnRealmBoss,
    clearEnemies,
    playerMeleeAttack,
    playerAoeSkill,
    spawnFloatText,
    getActiveBoss,
    getEnemyCount: () => enemies.length,
    getEnemyPositions: () => enemies.map((e) => ({ x: e.rig.group.position.x, z: e.rig.group.position.z, isBoss: e.isBoss })),
    setVisible: (v) => { root.visible = v; fxLayer.style.display = v ? '' : 'none'; },
    update
  };
}
