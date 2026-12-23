/**
 * ELYSIUM — Phase 2 Third-Person Player Controller & Multi-Touch Camera
 * - Left side: 360° analog movement joystick (independent pointerId in hud.js).
 * - Right side: Smooth third-person camera rotation (independent camPointerId here).
 * - Anti-clipping ray/cylinder pull-in against world colliders + ground height clamp.
 * - Adjustable sensitivity, Invert Y, modal input blocking & safe blur/cancel cleanup.
 */
import * as THREE from 'three';

export function createPlayerController({ dom, camera, getColliders }) {
  const pos = new THREE.Vector3(0, 0, 12.2);
  let yaw = 0; // 0 = facing north (-Z) directly toward the Fountain & Citadel
  let vy = 0;
  let airborne = false;
  let running = false;

  let camYaw = 0;
  let camPitch = 0.14;
  let camDist = 5.9;
  let camSensitivity = 1.0;
  let invertY = false;
  let zoneClamp = null;
  let cameraClamp = null;
  let floorHeightFn = null;

  const keys = new Set();
  const joy = { x: 0, y: 0 };
  let enabled = false;
  let inputBlocked = false;

  // Dedicated per-pointerId camera rotation tracking (never collides with joystick finger!)
  let camPointerId = null;
  let lastX = 0;
  let lastY = 0;

  function clearActiveInputs() {
    camPointerId = null;
    joy.x = 0;
    joy.y = 0;
    keys.clear();
  }

  dom.addEventListener('pointerdown', (e) => {
    if (!enabled || inputBlocked) return;
    if (camPointerId !== null) return;
    // Reserve left 40% strictly for the movement joystick on touch/pen devices
    const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
    if (isTouch && e.clientX < window.innerWidth * 0.40) return;

    camPointerId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    try { dom.setPointerCapture?.(e.pointerId); } catch {}
  }, { passive: true });

  dom.addEventListener('pointermove', (e) => {
    if (!enabled || inputBlocked || e.pointerId !== camPointerId) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    const sensX = 0.0068 * camSensitivity;
    const sensY = 0.0052 * camSensitivity;
    camYaw -= dx * sensX;
    camPitch = Math.max(0.05, Math.min(0.72, camPitch + (invertY ? -dy : dy) * sensY));
    lastX = e.clientX;
    lastY = e.clientY;
  }, { passive: true });

  const endCamPointer = (e) => {
    if (e.pointerId !== camPointerId) return;
    camPointerId = null;
    try { dom.releasePointerCapture?.(e.pointerId); } catch {}
  };
  dom.addEventListener('pointerup', endCamPointer, { passive: true });
  dom.addEventListener('pointercancel', endCamPointer, { passive: true });
  dom.addEventListener('lostpointercapture', endCamPointer, { passive: true });

  window.addEventListener('blur', clearActiveInputs);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearActiveInputs();
  });

  window.addEventListener('keydown', (e) => {
    if (!enabled || inputBlocked) return;
    keys.add(e.code);
    if (e.code === 'Space' && !airborne) {
      e.preventDefault();
      vy = 8.4;
      airborne = true;
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  // Exact horizontal ray-cylinder intersection to pull camera in front of buildings/fountain/trees
  function computeSafeCameraDistance(pivot, dir, maxDist) {
    const cols = getColliders ? getColliders() : [];
    const minDist = 2.05;
    const camPad = 0.65;
    const hLen = Math.hypot(dir.x, dir.z);
    if (hLen < 1e-4) return maxDist;
    const ux = dir.x / hLen;
    const uz = dir.z / hLen;
    let safeDist = maxDist;

    for (const c of cols) {
      const px = c.x - pivot.x;
      const pz = c.z - pivot.z;
      const proj = px * ux + pz * uz;
      if (proj <= 0) continue; // obstacle is in front of hero, not behind toward camera
      const maxH = safeDist * hLen;
      const perpSq = px * px + pz * pz - proj * proj;
      const limitR = c.r + camPad;
      if (perpSq < limitR * limitR) {
        const hitH = proj - Math.sqrt(limitR * limitR - perpSq);
        if (hitH < maxH) {
          const hitDist = Math.max(minDist, hitH / hLen);
          if (hitDist < safeDist) safeDist = hitDist;
        }
      }
    }
    return Math.max(minDist, safeDist);
  }

  function update(dt, hero) {
    if (!enabled) return { speed: 0, running: false, pos, yaw, airborne };

    let ix = inputBlocked ? 0 : joy.x;
    let iz = inputBlocked ? 0 : joy.y;
    if (!inputBlocked) {
      if (keys.has('KeyW') || keys.has('ArrowUp')) iz -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) iz += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
    }

    const joyLen = inputBlocked ? 0 : Math.hypot(joy.x, joy.y);
    const hasKeyMove = !inputBlocked && (
      keys.has('KeyW') || keys.has('ArrowUp') ||
      keys.has('KeyS') || keys.has('ArrowDown') ||
      keys.has('KeyA') || keys.has('ArrowLeft') ||
      keys.has('KeyD') || keys.has('ArrowRight')
    );
    const len = Math.hypot(ix, iz);
    if (len > 1) { ix /= len; iz /= len; }

    // Analog joystick threshold: slight pull = WALK, outer boundary (>= 0.72) = RUN
    const joyRun = joyLen >= 0.72;
    const isRun = running || (!inputBlocked && (keys.has('ShiftLeft') || keys.has('ShiftRight'))) || joyRun;
    const walkSpd = 5.4;
    const runSpd = 9.6;

    let speed = 0;
    if (len > 0.08) {
      const analogScale = hasKeyMove ? 1 : (isRun ? 1 : Math.max(0.32, Math.min(1, joyLen / 0.72)));
      speed = (isRun ? runSpd : walkSpd) * analogScale;
      const sin = Math.sin(camYaw);
      const cos = Math.cos(camYaw);
      const wx = ix * cos + iz * sin;
      const wz = -ix * sin + iz * cos;
      pos.x += wx * speed * dt;
      pos.z += wz * speed * dt;

      const targetYaw = Math.atan2(-wx, -wz);
      let dyaw = targetYaw - yaw;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      yaw += dyaw * Math.min(1, dt * 11);
    }

    // Zone bounds clamp (rectangular Grand Hall vs circular Heaven Plaza)
    if (zoneClamp) {
      zoneClamp(pos);
    } else {
      const maxR = 26.5;
      const pr = Math.hypot(pos.x, pos.z);
      if (pr > maxR) {
        pos.x = (pos.x / pr) * maxR;
        pos.z = (pos.z / pr) * maxR;
      }
    }

    // Cylindrical prop collisions (fountain, arches, citadel, trees)
    const cols = getColliders ? getColliders() : [];
    for (const c of cols) {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const d = Math.hypot(dx, dz);
      const minD = c.r + 0.55;
      if (d < minD && d > 0.001) {
        pos.x = c.x + (dx / d) * minD;
        pos.z = c.z + (dz / d) * minD;
      }
    }

    // Vertical gravity & jump (respects stepped dais floor height!)
    const groundY = floorHeightFn ? floorHeightFn(pos.x, pos.z) : 0;
    if (airborne || pos.y > groundY) {
      vy -= 21 * dt;
      pos.y += vy * dt;
      if (pos.y <= groundY) {
        pos.y = groundY;
        vy = 0;
        airborne = false;
      }
    } else {
      pos.y = groundY;
    }

    if (hero) {
      hero.root.position.copy(pos);
      hero.root.rotation.y = yaw;
      hero.update(dt, { speed, running: isRun, airborne });
    }

    // Smooth third-person camera with anti-clipping collision pull-in & ground clamp
    const lookTarget = new THREE.Vector3(pos.x, pos.y + 1.48, pos.z);
    const ch = Math.cos(camPitch);
    const cy = Math.sin(camPitch);
    const camDir = new THREE.Vector3(Math.sin(camYaw) * ch, cy, Math.cos(camYaw) * ch);
    const safeDist = computeSafeCameraDistance(lookTarget, camDir, camDist);

    const desiredCam = new THREE.Vector3(
      lookTarget.x + camDir.x * safeDist,
      Math.max(0.75, lookTarget.y + camDir.y * safeDist),
      lookTarget.z + camDir.z * safeDist
    );
    camera.position.lerp(desiredCam, Math.min(1, dt * 10));
    if (cameraClamp) cameraClamp(camera.position);
    camera.lookAt(lookTarget);

    return { speed, running: isRun, pos, yaw, airborne, camDist: safeDist };
  }

  return {
    setEnabled(v) {
      enabled = v;
      if (!v) clearActiveInputs();
    },
    setInputBlocked(v) {
      inputBlocked = v;
      if (v) clearActiveInputs();
    },
    setSensitivity(v) {
      camSensitivity = Math.max(0.4, Math.min(2.0, Number(v) || 1.0));
    },
    setInvertY(v) {
      invertY = Boolean(v);
    },
    setZoneClamp(fn) {
      zoneClamp = fn || null;
    },
    setCameraClamp(fn) {
      cameraClamp = fn || null;
    },
    setFloorHeight(fn) {
      floorHeightFn = fn || null;
    },
    setJoystick(x, y) {
      if (inputBlocked) return;
      joy.x = x;
      joy.y = y;
    },
    setRunning(v) { running = v; },
    jump() {
      if (enabled && !inputBlocked && !airborne) {
        vy = 8.4;
        airborne = true;
        return true;
      }
      return false;
    },
    teleport(x, z, newYaw = 0, newCamYaw = 0) {
      pos.set(x, 0, z);
      yaw = newYaw;
      camYaw = newCamYaw;
      vy = 0;
      airborne = false;
    },
    getPos: () => pos,
    getYaw: () => yaw,
    getCamYaw: () => camYaw,
    getCamPitch: () => camPitch,
    isCameraDragging: () => camPointerId !== null,
    getCameraDistance: () => camera.position.distanceTo(new THREE.Vector3(pos.x, pos.y + 1.48, pos.z)),
    update
  };
}
