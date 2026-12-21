// Realm 1 — Orb Runner: collect green, dodge red, beat your best.
import * as THREE from 'three';
import { createPlayer } from '../hero/player.js';
import { createControls } from '../../input/touch.js';
import { playPickup } from '../audio/sfx.js';

export function createArena(bridge, { hud, color, onExit, onBest }) {
  const canvas = document.createElement('canvas');
  bridge.root.appendChild(canvas);
  const isTouch = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b16);
  scene.fog = new THREE.Fog(0x070b16, 30, 95);
  scene.add(new THREE.HemisphereLight(0x8ab4ff, 0x0a0f1e, 0.9));
  const sun = new THREE.DirectionalLight(0xffffff, 1.35);
  sun.position.set(14, 30, 10);
  scene.add(sun);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(170, 170),
    new THREE.MeshStandardMaterial({ color: 0x0c1428, roughness: 0.95, metalness: 0.05 })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  scene.add(new THREE.GridHelper(170, 64, 0x1d2f55, 0x131e3a));

  const player = createPlayer(scene, { color, bounds: 82 });
  const controls = createControls(canvas, bridge.root);

  // orbs
  const orbGeo = new THREE.IcosahedronGeometry(0.42, 0);
  const orbMat = new THREE.MeshStandardMaterial({ color: 0x5ef0d3, emissive: 0x1de9b6, emissiveIntensity: 1.6 });
  const orbs = [];
  function placeOrbs(n) {
    orbs.forEach((o) => scene.remove(o));
    orbs.length = 0;
    for (let i = 0; i < n; i++) {
      const o = new THREE.Mesh(orbGeo, orbMat);
      o.position.set((Math.random() - 0.5) * 80, 1.1 + Math.random() * 1.4, (Math.random() - 0.5) * 80);
      scene.add(o);
      orbs.push(o);
    }
  }
  placeOrbs(10);

  // hazards
  const hazGeo = new THREE.BoxGeometry(1.5, 1.5, 1.5);
  const hazMat = new THREE.MeshStandardMaterial({ color: 0xff4d6d, emissive: 0xd11a3a, emissiveIntensity: 1.1 });
  const hazards = [];
  for (let i = 0; i < 7; i++) {
    const h = new THREE.Mesh(hazGeo, hazMat);
    h.userData = {
      axis: i % 2 ? 'x' : 'z',
      fixed: (Math.random() - 0.5) * 70,
      span: 22 + Math.random() * 28,
      speed: 0.5 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      y: 1 + Math.random() * 0.6
    };
    scene.add(h);
    hazards.push(h);
  }

  let score = 0;
  hud.setScore(0);
  hud.hint(controls.hint() + ' · collect green, dodge red');
  const exitBtn = hud.exitButton(onExit);

  const resize = () => renderer.setSize(innerWidth, innerHeight, false);
  addEventListener('resize', resize);
  resize();

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    player.update(dt, controls);

    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i];
      o.rotation.y += dt * 2;
      o.position.y += Math.sin(t * 3 + i) * dt * 0.4;
      if (o.position.distanceTo(player.pos) < 1.6) {
        scene.remove(o);
        orbs.splice(i, 1);
        score++;
        hud.setScore(score);
        hud.toast('+1');
        playPickup(bridge.assets.url('audio/pickup.wav'));
        onBest?.(score);
        if (orbs.length === 0) { hud.toast('ALL ORBS! reshuffling…'); placeOrbs(10); }
      }
    }

    for (const h of hazards) {
      const u = h.userData;
      const off = Math.sin(t * u.speed + u.phase) * u.span;
      if (u.axis === 'x') h.position.set(off, u.y, u.fixed);
      else h.position.set(u.fixed, u.y, off);
      h.rotation.x += dt;
      h.rotation.y += dt * 0.7;
      if (h.position.distanceTo(player.pos) < 1.9) {
        hud.toast('HIT! score reset');
        score = 0;
        hud.setScore(0);
        player.respawn();
      }
    }

    renderer.render(scene, player.camera);
  });

  return {
    dispose() {
      renderer.setAnimationLoop(null);
      removeEventListener('resize', resize);
      controls.destroy();
      exitBtn.remove();
      player.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      });
      renderer.dispose();
      canvas.remove();
    }
  };
}
