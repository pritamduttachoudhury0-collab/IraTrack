/**
 * ELYSIUM — Permanent Gameplay HUD, Circular Minimap, Pause Menu & Simple Bag Inventory
 * Matches Panel 4 visual design system (navy-gold fantasy RPG UI).
 */
import { getCharacterDef } from '../core/characters.js';
import { ITEM_ICONS } from '../core/inventory.js';

const ICON_BAG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l1 12H5L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M9 13h6"/></svg>`;
const ICON_RUN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="15" cy="4.5" r="2"/><path d="M6 19l3.5-5 3.5 2 2-5-3-1.5-3.5 2.5"/><path d="M13 16l2.5 5"/><path d="M15 9.5l4-1"/></svg>`;
const ICON_SWORD = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/></svg>`;

export function createHud({ container, state, inventory, callbacks }) {
  const root = document.createElement('div');
  root.className = 'hud-root hidden';
  root.innerHTML = `
    <div class="hud-tl">
      <div class="hud-vital-card">
        <div class="hud-portrait"><img data-role="portrait" alt="Hero Portrait" /></div>
        <div class="hud-bars">
          <div class="hud-lv-row"><span data-role="lv">Lv. 1</span><small data-role="name">Kael</small></div>
          <div class="hud-bar hp"><i data-role="hp" style="width:100%"></i></div>
          <div class="hud-bar mp"><i data-role="mp" style="width:100%"></i></div>
        </div>
      </div>
      <div class="hud-obj">
        <div class="hud-obj-badge">!</div>
        <div class="hud-obj-txt">
          <b data-role="obj-title">Talk to the Guard</b>
          <small data-role="obj-prog">0 / 1</small>
        </div>
      </div>
    </div>

    <div class="hud-tr">
      <button class="hud-pause-btn" data-role="pause" type="button" title="Pause">||</button>
      <div class="hud-minimap"><canvas width="160" height="160" data-role="map"></canvas></div>
    </div>

    <div class="hud-joy" data-role="joy">
      <div class="hud-joy-knob" data-role="joy-knob"></div>
    </div>

    <div class="hud-br">
      <button class="hud-act bag" data-role="bag" type="button" title="Bag">
        ${ICON_BAG}
        <span class="hud-bag-badge" data-role="bag-count">0</span>
      </button>
      <button class="hud-act run" data-role="run" type="button" title="Run / Sprint">${ICON_RUN}</button>
      <button class="hud-act attack" data-role="attack" type="button" title="Attack">${ICON_SWORD}</button>
    </div>

    <div class="hud-hint">WASD / Joystick Move · Shift Run · Space Jump · F Attack · B Bag</div>
  `;
  container.appendChild(root);

  // Toast message
  const toastEl = document.createElement('div');
  toastEl.className = 'hud-toast hidden';
  container.appendChild(toastEl);

  // Bag Inventory Modal (simple 6x2 grid + inspector)
  const bagModal = document.createElement('div');
  bagModal.className = 'modal-backdrop hidden';
  bagModal.innerHTML = `
    <div class="modal-panel">
      <div class="modal-head">
        <div><h2>BAG <small data-role="bag-cap">0 / 12</small></h2></div>
        <button class="modal-close" data-role="bag-close" type="button">✕</button>
      </div>
      <div class="bag-grid" data-role="bag-grid"></div>
      <div class="bag-detail" data-role="bag-detail"></div>
    </div>
  `;
  container.appendChild(bagModal);

  // Pause Modal (includes Beautiful <-> Destroyed Heaven toggle!)
  const pauseModal = document.createElement('div');
  pauseModal.className = 'modal-backdrop hidden';
  pauseModal.innerHTML = `
    <div class="modal-panel" style="width:min(380px,92vw)">
      <div class="modal-head">
        <h2>PAUSED</h2>
        <button class="modal-close" data-role="pause-close" type="button">✕</button>
      </div>
      <div class="pause-list">
        <button class="pause-btn primary" data-act="resume" type="button">Resume Game <small>Esc</small></button>
        <button class="pause-btn" data-act="bag" type="button">Open Bag <small>B / I</small></button>
        <button class="pause-btn" data-act="toggle-heaven" type="button">
          <span data-role="heaven-label">Preview Destroyed Heaven</span><small>Same City</small>
        </button>
        <button class="pause-btn" data-act="select" type="button">Character Select <small>Switch Hero</small></button>
      </div>
    </div>
  `;
  container.appendChild(pauseModal);

  const portraitImg = root.querySelector('[data-role="portrait"]');
  const lvEl = root.querySelector('[data-role="lv"]');
  const nameEl = root.querySelector('[data-role="name"]');
  const hpFill = root.querySelector('[data-role="hp"]');
  const mpFill = root.querySelector('[data-role="mp"]');
  const objTitle = root.querySelector('[data-role="obj-title"]');
  const objProg = root.querySelector('[data-role="obj-prog"]');
  const bagCountEl = root.querySelector('[data-role="bag-count"]');
  const runBtn = root.querySelector('[data-role="run"]');
  const mapCv = root.querySelector('[data-role="map"]');
  const mapCtx = mapCv.getContext('2d');
  const bagGrid = bagModal.querySelector('[data-role="bag-grid"]');
  const bagDetail = bagModal.querySelector('[data-role="bag-detail"]');
  const bagCap = bagModal.querySelector('[data-role="bag-cap"]');
  const heavenLabel = pauseModal.querySelector('[data-role="heaven-label"]');

  let toastTimer = 0;
  let selectedBagIdx = 0;
  let runToggled = false;

  function showToast(msg, ms = 2800) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), ms);
  }

  function syncState() {
    const s = state.get();
    const def = getCharacterDef(s.characterId);
    portraitImg.src = def.portrait;
    lvEl.textContent = `Lv. ${s.level}`;
    nameEl.textContent = def.name;
    hpFill.style.width = `${Math.round((s.hp / s.maxHp) * 100)}%`;
    mpFill.style.width = `${Math.round((s.mp / s.maxMp) * 100)}%`;
    objTitle.textContent = s.objective.text;
    objProg.textContent = `${s.objective.done} / ${s.objective.total}`;
    heavenLabel.textContent = s.heavenState === 'destroyed'
      ? 'Restore Beautiful Heaven'
      : 'Preview Destroyed Heaven';
  }

  function renderBag() {
    const items = inventory.getItems();
    bagCountEl.textContent = String(items.length);
    bagCap.textContent = `${items.length} / ${inventory.capacity}`;
    if (selectedBagIdx >= items.length) selectedBagIdx = Math.max(0, items.length - 1);

    bagGrid.innerHTML = '';
    for (let i = 0; i < inventory.capacity; i++) {
      const it = items[i];
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = `bag-slot${it ? ' filled' : ''}${it && i === selectedBagIdx ? ' selected' : ''}`;
      if (it) {
        slot.style.color = it.color;
        slot.innerHTML = `${ITEM_ICONS[it.icon] || ''}<span>${it.name}</span>${it.qty > 1 ? `<em class="bag-qty">×${it.qty}</em>` : ''}`;
        slot.addEventListener('click', () => {
          selectedBagIdx = i;
          renderBag();
        });
      }
      bagGrid.appendChild(slot);
    }

    if (items.length === 0) {
      bagDetail.innerHTML = `<div class="bag-detail-txt"><b>Your Bag is empty</b><p>Explore Elysium to collect relics, potions, and materials.</p></div>`;
    } else {
      const it = items[selectedBagIdx];
      bagDetail.innerHTML = `
        <div class="bag-detail-icon" style="color:${it.color}">${ITEM_ICONS[it.icon] || ''}</div>
        <div class="bag-detail-txt">
          <small>${it.category}</small>
          <b>${it.name}${it.qty > 1 ? ` ×${it.qty}` : ''}</b>
          <p>${it.description}</p>
        </div>
        ${it.usable ? `<button class="bag-use-btn" data-use="${it.id}" type="button">Use</button>` : ''}
      `;
      const useBtn = bagDetail.querySelector('[data-use]');
      if (useBtn) {
        useBtn.addEventListener('click', () => {
          inventory.useItem(it.id);
          showToast(`Used ${it.name}!`);
        });
      }
    }
  }

  // Real-time circular compass minimap
  function drawMinimap(playerPos, playerYaw, heavenState, guardPos) {
    const W = mapCv.width;
    const cx = W / 2;
    const cy = W / 2;
    const scale = 2.1; // world meters -> px
    const ruined = heavenState === 'destroyed';

    mapCtx.clearRect(0, 0, W, W);
    mapCtx.fillStyle = ruined ? '#3c2224' : '#e8dcc0';
    mapCtx.fillRect(0, 0, W, W);

    // Plaza golden rings
    mapCtx.strokeStyle = ruined ? 'rgba(200, 74, 52, 0.55)' : 'rgba(182, 146, 72, 0.65)';
    mapCtx.lineWidth = 2;
    for (const r of [6.6, 14.8, 24]) {
      mapCtx.beginPath();
      mapCtx.arc(cx, cy - 0, r * scale, 0, Math.PI * 2);
      mapCtx.stroke();
    }

    // Citadel silhouette at north (-Z)
    mapCtx.fillStyle = ruined ? '#261416' : '#c6d6ee';
    mapCtx.fillRect(cx - 28, cy - 38 * scale * 0.65 - 10, 56, 22);

    // Fountain center
    mapCtx.fillStyle = ruined ? '#d43628' : '#4cc8ff';
    mapCtx.beginPath();
    mapCtx.arc(cx, cy - 4 * scale * 0.85, 7, 0, Math.PI * 2);
    mapCtx.fill();

    // Guard quest dot
    if (guardPos && !ruined) {
      mapCtx.fillStyle = '#ffd84d';
      mapCtx.beginPath();
      mapCtx.arc(cx + guardPos.x * scale, cy + guardPos.z * scale * 0.85, 4.5, 0, Math.PI * 2);
      mapCtx.fill();
    }

    // Player blue directional arrow
    const px = cx + playerPos.x * scale;
    const py = cy + playerPos.z * scale * 0.85;
    mapCtx.save();
    mapCtx.translate(px, py);
    mapCtx.rotate(-playerYaw);
    mapCtx.fillStyle = '#2d88ff';
    mapCtx.strokeStyle = '#ffffff';
    mapCtx.lineWidth = 2;
    mapCtx.beginPath();
    mapCtx.moveTo(0, -8);
    mapCtx.lineTo(6, 7);
    mapCtx.lineTo(0, 4);
    mapCtx.lineTo(-6, 7);
    mapCtx.closePath();
    mapCtx.fill();
    mapCtx.stroke();
    mapCtx.restore();
  }

  // Virtual Joystick pointer handling
  const joyEl = root.querySelector('[data-role="joy"]');
  const knobEl = root.querySelector('[data-role="joy-knob"]');
  let joyId = null;
  function updateJoy(clientX, clientY) {
    const rect = joyEl.getBoundingClientRect();
    const ox = rect.left + rect.width / 2;
    const oy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - ox;
    let dy = clientY - oy;
    const d = Math.hypot(dx, dy);
    if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
    knobEl.style.transform = `translate(${dx}px, ${dy}px)`;
    callbacks.onJoystick?.(dx / maxR, dy / maxR);
  }
  joyEl.addEventListener('pointerdown', (e) => {
    joyId = e.pointerId;
    joyEl.setPointerCapture?.(e.pointerId);
    updateJoy(e.clientX, e.clientY);
  });
  joyEl.addEventListener('pointermove', (e) => {
    if (e.pointerId === joyId) updateJoy(e.clientX, e.clientY);
  });
  const endJoy = (e) => {
    if (e.pointerId !== joyId) return;
    joyId = null;
    knobEl.style.transform = '';
    callbacks.onJoystick?.(0, 0);
  };
  joyEl.addEventListener('pointerup', endJoy);
  joyEl.addEventListener('pointercancel', endJoy);

  // Action buttons
  const openBag = () => { pauseModal.classList.add('hidden'); bagModal.classList.remove('hidden'); renderBag(); };
  const closeBag = () => bagModal.classList.add('hidden');
  const openPause = () => { bagModal.classList.add('hidden'); pauseModal.classList.remove('hidden'); syncState(); };
  const closePause = () => pauseModal.classList.add('hidden');

  root.querySelector('[data-role="bag"]').addEventListener('click', openBag);
  root.querySelector('[data-role="pause"]').addEventListener('click', openPause);
  bagModal.querySelector('[data-role="bag-close"]').addEventListener('click', closeBag);
  pauseModal.querySelector('[data-role="pause-close"]').addEventListener('click', closePause);

  runBtn.addEventListener('click', () => {
    runToggled = !runToggled;
    runBtn.classList.toggle('active', runToggled);
    callbacks.onRunToggle?.(runToggled);
  });
  root.querySelector('[data-role="attack"]').addEventListener('click', () => callbacks.onAttack?.());

  pauseModal.querySelector('[data-act="resume"]').addEventListener('click', closePause);
  pauseModal.querySelector('[data-act="bag"]').addEventListener('click', openBag);
  pauseModal.querySelector('[data-act="toggle-heaven"]').addEventListener('click', () => {
    closePause();
    callbacks.onToggleHeaven?.();
  });
  pauseModal.querySelector('[data-act="select"]').addEventListener('click', () => {
    closePause();
    callbacks.onOpenSelect?.();
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (root.classList.contains('hidden')) return;
    if (e.code === 'KeyB' || e.code === 'KeyI') {
      bagModal.classList.contains('hidden') ? openBag() : closeBag();
    } else if (e.code === 'KeyF') {
      callbacks.onAttack?.();
    } else if (e.code === 'Escape') {
      if (!bagModal.classList.contains('hidden')) closeBag();
      else if (!pauseModal.classList.contains('hidden')) closePause();
      else openPause();
    }
  });

  state.onChange(syncState);
  inventory.onChange(() => {
    renderBag();
    state.setBag(inventory.serialize());
  });
  syncState();
  renderBag();

  return {
    setVisible(v) { root.classList.toggle('hidden', !v); },
    openBag,
    closeBag,
    openPause,
    closePause,
    showToast,
    syncState,
    drawMinimap
  };
}
