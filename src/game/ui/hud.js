// Game-owned HUD — lives inside the game, styled by the game, never by the bridge.
export function createHud(root) {
  if (!document.getElementById('ghud-style')) {
    const s = document.createElement('style');
    s.id = 'ghud-style';
    s.textContent = `
      .ghud{position:absolute;inset:0;pointer-events:none;z-index:10;font-family:inherit}
      .ghud .score{position:absolute;top:14px;left:50%;transform:translateX(-50%);
        font-size:26px;font-weight:800;color:#5ef0d3;text-shadow:0 0 18px #5ef0d366}
      .ghud .toast{position:absolute;top:62px;left:50%;transform:translateX(-50%);
        font-size:15px;font-weight:700;color:#ffb454;opacity:0;transition:opacity .25s;
        text-shadow:0 0 14px #ffb45455;background:#0006;padding:5px 12px;border-radius:99px}
      .ghud .hint{position:absolute;bottom:16px;left:50%;transform:translateX(-50%);
        font-size:12.5px;color:#7d8db3;letter-spacing:.05em;background:#0006;
        padding:6px 13px;border-radius:99px;max-width:92vw;text-align:center;transition:opacity .3s}
      .ghud .exit{position:absolute;top:14px;left:14px;pointer-events:auto;
        background:#101a30dd;color:#8ab4ff;border:1px solid #2a3b63;border-radius:10px;
        padding:9px 14px;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit;z-index:11}
      .ghud .exit:hover{border-color:#5ef0d3;color:#5ef0d3}
    `;
    document.head.appendChild(s);
  }

  const el = document.createElement('div');
  el.className = 'ghud';
  el.innerHTML = '<div class="score"></div><div class="toast"></div><div class="hint"></div>';
  root.appendChild(el);

  const scoreEl = el.querySelector('.score');
  const toastEl = el.querySelector('.toast');
  const hintEl = el.querySelector('.hint');
  let toastTimer = 0;

  return {
    el,
    show() { el.style.display = ''; },
    hide() { el.style.display = 'none'; },
    setScore(v) { scoreEl.textContent = v; },
    hint(text) { hintEl.textContent = text; hintEl.style.opacity = 1; },
    fadeHint() { hintEl.style.opacity = 0; },
    toast(msg) {
      toastEl.textContent = msg;
      toastEl.style.opacity = 1;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toastEl.style.opacity = 0; }, 1400);
    },
    exitButton(onExit) {
      const b = document.createElement('button');
      b.className = 'exit';
      b.textContent = '← Title';
      b.onclick = onExit;
      el.appendChild(b);
      return b;
    },
    destroy() { el.remove(); }
  };
}
