// Hero: visible third-person capsule + orbit camera + movement.
// Shared by every realm; color comes from the character customizer.
import * as THREE from 'three';

export function createPlayer(scene, { color = '#5ef0d3', bounds = 77, start = [0, 1.0, 0] } = {}) {
  const geo = new THREE.CapsuleGeometry(0.5, 0.9, 6, 14);
  const mat = new THREE.MeshStandardMaterial({
    color, roughness: 0.35, metalness: 0.15,
    emissive: new THREE.Color(color).multiplyScalar(0.18)
  });
  const mesh = new THREE.Mesh(geo, mat);
  scene.add(mesh);

  const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 400);
  const pos = new THREE.Vector3(...start);
  const vel = new THREE.Vector3();
  let yaw = 0, pitch = 0.35, faceYaw = 0;
  mesh.position.copy(pos);

  const onResize = () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', onResize);

  const camTarget = new THREE.Vector3();
  const DIST = 7.5;

  function update(dt, controls) {
    const { dx, dy } = controls.consumeLook();
    yaw -= dx * 0.0024;
    pitch = Math.max(0.08, Math.min(1.2, pitch + dy * 0.0024));

    const move = controls.getMove();
    const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const want = new THREE.Vector3()
      .addScaledVector(fwd, move.y)
      .addScaledVector(right, move.x);
    if (want.lengthSq() > 1) want.normalize();
    want.multiplyScalar(9);
    vel.x += (want.x - vel.x) * Math.min(1, dt * 10);
    vel.z += (want.z - vel.z) * Math.min(1, dt * 10);
    pos.x += vel.x * dt;
    pos.z += vel.z * dt;

    // fell off the world?
    if (Math.abs(pos.x) > bounds || Math.abs(pos.z) > bounds) respawn();

    // face movement direction
    if (vel.lengthSq() > 1) {
      const target = Math.atan2(vel.x, vel.z);
      let d = target - faceYaw;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      faceYaw += d * Math.min(1, dt * 12);
    }
    mesh.position.copy(pos);
    mesh.rotation.y = faceYaw;

    // third-person orbit camera, smoothed
    camTarget.set(
      pos.x + Math.sin(yaw) * Math.cos(pitch) * DIST,
      pos.y + Math.sin(pitch) * DIST + 1.2,
      pos.z + Math.cos(yaw) * Math.cos(pitch) * DIST
    );
    camera.position.lerp(camTarget, 1 - Math.pow(0.0001, dt));
    camera.lookAt(pos.x, pos.y + 1.1, pos.z);
  }

  function respawn() {
    pos.set(...start);
    vel.set(0, 0, 0);
  }

  function setColor(hex) {
    mat.color.set(hex);
    mat.emissive.set(hex).multiplyScalar(0.18);
  }

  function dispose() {
    removeEventListener('resize', onResize);
    scene.remove(mesh);
    geo.dispose();
    mat.dispose();
  }

  return { mesh, camera, update, respawn, setColor, dispose, pos };
}
