// Shared controls for every realm — desktop: WASD + pointer lock look.
// Phone: floating left stick (move) + right-side drag (look).
// The stick DOM is created here, inside `host` — nothing is baked into index.html.

const STICK_R = 55;

export function createControls(canvas, host) {
  const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const keys = Object.create(null);
  const stick = { active: false, id: -1, cx: 0, cy: 0, dx: 0, dy: 0 };
  const look = { id: -1, lx: 0, ly: 0, dx: 0, dy: 0 };
  let locked = false;
  const disposers = [];

  let base, knob;
  if (isTouch) {
    base = document.createElement('div');
    knob = document.createElement('div');
    Object.assign(base.style, { position: 'fixed', zIndex: 8, width: '110px', height: '110px', borderRadius: '50%',
      border: '2px solid #5ef0d355', background: '#5ef0d314', display: 'none', pointerEvents: 'none',
      transform: 'translate(-50%,-50%)', transition: 'opacity .15s' });
    Object.assign(knob.style, { position: 'fixed', zIndex: 8, width: '48px', height: '48px', borderRadius: '50%',
      background: '#5ef0d366', border: '2px solid #5ef0d3aa', display: 'none', pointerEvents: 'none',
      transform: 'translate(-50%,-50%)' });
    host.append(base, knob);
    disposers.push(() => { base.remove(); knob.remove(); });
  }

  const showStick = (x, y) => {
    stick.cx = x; stick.cy = y; stick.dx = 0; stick.dy = 0;
    base.style.display = knob.style.display = 'block';
    base.style.left = knob.style.left = x + 'px';
    base.style.top = knob.style.top = y + 'px';
  };
  const hideStick = () => {
    stick.active = false; stick.dx = stick.dy = 0;
    base.style.display = knob.style.display = 'none';
  };

  const onDown = (e) => {
    if (e.pointerType !== 'touch') return;
    e.preventDefault();
    if (!stick.active && e.clientX < innerWidth * 0.45) {
      stick.active = true; stick.id = e.pointerId; showStick(e.clientX, e.clientY);
    } else if (look.id === -1) {
      look.id = e.pointerId; look.lx = e.clientX; look.ly = e.clientY;
    }
  };
  const onMove = (e) => {
    if (e.pointerType !== 'touch') return;
    e.preventDefault();
    if (stick.active && e.pointerId === stick.id) {
      let dx = e.clientX - stick.cx, dy = e.clientY - stick.cy;
      const len = Math.hypot(dx, dy);
      if (len > STICK_R) { dx = (dx / len) * STICK_R; dy = (dy / len) * STICK_R; }
      stick.dx = dx / STICK_R; stick.dy = dy / STICK_R;
      knob.style.left = (stick.cx + dx) + 'px';
      knob.style.top = (stick.cy + dy) + 'px';
    } else if (e.pointerId === look.id) {
      look.dx += e.clientX - look.lx; look.dy += e.clientY - look.ly;
      look.lx = e.clientX; look.ly = e.clientY;
    }
  };
  const onUp = (e) => {
    if (stick.active && e.pointerId === stick.id) hideStick();
    if (e.pointerId === look.id) look.id = -1;
  };
  const onKey = (e) => { keys[e.code] = e.type === 'keydown'; };
  const onClick = () => { if (!isTouch) canvas.requestPointerLock?.(); };
  const onLockChange = () => { locked = document.pointerLockElement === canvas; };
  const onMouse = (e) => { if (locked) { look.dx += e.movementX; look.dy += e.movementY; } };
  const onBlur = () => { for (const k in keys) keys[k] = false; };

  if (isTouch) {
    canvas.addEventListener('pointerdown', onDown, { passive: false });
    canvas.addEventListener('pointermove', onMove, { passive: false });
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    disposers.push(() => {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
    });
  } else {
    canvas.addEventListener('click', onClick);
    document.addEventListener('pointerlockchange', onLockChange);
    document.addEventListener('mousemove', onMouse);
    document.addEventListener('keydown', onKey);
    document.addEventListener('keyup', onKey);
    addEventListener('blur', onBlur);
    disposers.push(() => {
      canvas.removeEventListener('click', onClick);
      document.removeEventListener('pointerlockchange', onLockChange);
      document.removeEventListener('mousemove', onMouse);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('keyup', onKey);
      removeEventListener('blur', onBlur);
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    });
  }

  return {
    isTouch,
    get pointerLocked() { return locked; },
    down(code) { return !!keys[code]; },
    // move: x = strafe (right+), y = forward (W/ stick up = +1), each in [-1, 1]
    getMove() {
      if (stick.active) return { x: stick.dx, y: -stick.dy };
      let x = 0, y = 0;
      if (keys.KeyW) y += 1;
      if (keys.KeyS) y -= 1;
      if (keys.KeyD) x += 1;
      if (keys.KeyA) x -= 1;
      const len = Math.hypot(x, y);
      return len > 1 ? { x: x / len, y: y / len } : { x, y };
    },
    // look deltas accumulated since last consume (px)
    consumeLook() {
      const d = { dx: look.dx, dy: look.dy };
      look.dx = 0; look.dy = 0;
      return d;
    },
    hint() {
      return isTouch
        ? 'left thumb: move · right thumb: look'
        : 'click to lock mouse · WASD move';
    },
    destroy() { disposers.forEach((fn) => fn()); }
  };
}
