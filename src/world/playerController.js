/**
 * ELYSIUM — Responsive Third-Person Player Controller & Smooth Camera
 * Supports keyboard (WASD/Arrows + Shift + Space + J/Enter Attack) & mobile virtual joystick.
 * Matches Panel 4 framing: player visible from behind, camera behind and slightly above.
 */
import * as THREE from 'three';

export function createPlayerController({ dom, camera, getColliders }) {
  const pos = new THREE.Vector3(0, 0, 12.2);
  let yaw = 0; // 0 = facing north (-Z) directly toward the Fountain & Citadel!
  let vy = 0;
  let airborne = false;
  let running = false;
  let camYaw = 0;
  let camPitch = 0.08;
  let camDist = 5.7;

  const keys = new Set();
  const joy = { x: 0, y: 0 };
  let enabled = false;

  // Pointer-drag camera orbit on canvas
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  dom.addEventListener('pointerdown', (e) => {
    if (!enabled) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (!enabled || !dragging) return;
    camYaw -= (e.clientX - lastX) * 0.0065;
    camPitch = Math.max(0.06, Math.min(0.68, camPitch + (e.clientY - lastY) * 0.005));
    lastX = e.clientX;
    lastY = e.clientY;
  });
  window.addEventListener('pointerup', () => { dragging = false; });

  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (enabled && e.code === 'Space' && !airborne) {
      vy = 8.4;
      airborne = true;
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function update(dt, hero) {
    if (!enabled) return { speed: 0, running: false, pos, yaw };

    let ix = joy.x;
    let iz = joy.y;
    if (keys.has('KeyW') || keys.has('ArrowUp')) iz -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) iz += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;

    const joyLen = Math.hypot(joy.x, joy.y);
    const hasKeyMove = keys.has('KeyW') || keys.has('ArrowUp') || keys.has('KeyS') || keys.has('ArrowDown') || keys.has('KeyA') || keys.has('ArrowLeft') || keys.has('KeyD') || keys.has('ArrowRight');
    const len = Math.hypot(ix, iz);
    if (len > 1) { ix /= len; iz /= len; }

    // Analog joystick threshold: slight pull = WALK, pulled to boundary (>= 0.72) = RUN!
    const joyRun = joyLen >= 0.72;
    const isRun = running || keys.has('ShiftLeft') || keys.has('ShiftRight') || (joyRun && !hasKeyMove) || (joyRun && hasKeyMove);
    const walkSpd = 5.4;
    const runSpd = 9.6;

    let speed = 0;
    if (len > 0.08) {
      const sin = Math.sin(camYaw);
      const cos = Math.cos(camYaw);
      const mx = ix * cos + iz * sin;
      const mz = -ix * sin + iz * cos;
      const moveSpd = isRun
        ? runSpd
        : (joyLen > 0.08 && !hasKeyMove
            ? walkSpd * (0.45 + 0.55 * Math.min(1, joyLen / 0.72))
            : walkSpd);
      pos.x += mx * moveSpd * dt;
      pos.z += mz * moveSpd * dt;

      // Smoothly turn hero toward travel direction (-Z is forward!)
      const targetYaw = Math.atan2(-mx, -mz);
      let dYaw = targetYaw - yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      yaw += dYaw * Math.min(1, dt * 11);
      speed = moveSpd;
    }

    // Clamp inside Heaven plaza bounds & push out of fountain/pillars/citadel
    pos.x = Math.max(-28, Math.min(28, pos.x));
    pos.z = Math.max(-22, Math.min(24, pos.z));
    for (const c of getColliders()) {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const d = Math.hypot(dx, dz);
      const minR = c.r + 0.55;
      if (d < minR && d > 0.001) {
        pos.x = c.x + (dx / d) * minR;
        pos.z = c.z + (dz / d) * minR;
      }
    }

    // Vertical gravity & landing
    if (airborne || pos.y > 0) {
      vy -= 22 * dt;
      pos.y += vy * dt;
      if (pos.y <= 0) {
        pos.y = 0;
        vy = 0;
        airborne = false;
      }
    }

    if (hero) {
      hero.root.position.copy(pos);
      hero.root.rotation.y = yaw;
      hero.update(dt, { speed, running: isRun, airborne });
    }

    // Smooth camera behind & slightly above hero
    const lookTarget = new THREE.Vector3(pos.x, pos.y + 1.48, pos.z);
    const ch = Math.cos(camPitch) * camDist;
    const cy = Math.sin(camPitch) * camDist;
    const desiredCam = new THREE.Vector3(
      pos.x + Math.sin(camYaw) * ch,
      pos.y + 1.48 + cy,
      pos.z + Math.cos(camYaw) * ch
    );
    camera.position.lerp(desiredCam, Math.min(1, dt * 9));
    camera.lookAt(lookTarget);

    return { speed, running: isRun, pos, yaw };
  }

  return {
    setEnabled(v) { enabled = v; },
    setJoystick(x, y) { joy.x = x; joy.y = y; },
    setRunning(v) { running = v; },
    jump() { if (enabled && !airborne) { vy = 8.4; airborne = true; } },
    teleport(x, z, newYaw = 0, newCamYaw = 0) {
      pos.set(x, 0, z);
      yaw = newYaw;
      camYaw = newCamYaw;
      vy = 0;
      airborne = false;
    },
    getPos: () => pos,
    getYaw: () => yaw,
    update
  };
}
