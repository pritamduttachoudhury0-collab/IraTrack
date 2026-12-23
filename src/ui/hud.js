/**
 * ELYSIUM — Gameplay HUD, Analog Walk/Run Joystick, Fullscreen Toggle & Inventory Panel
 * Pixel-matched to user's reference mockup (file_00000000f9748211a213bb594924fe50.png).
 */
import { getCharacterDef } from '../core/characters.js';
import { ITEM_ICONS } from '../core/inventory.js';

const ICON_HEART = `<svg viewBox="0 0 24 24" fill="url(#hRed)" stroke="#590a0e" stroke-width="1.4"><path d="M12 21s-7.5-4.7-9.6-9.2C.9 8.4 2.7 4.5 6.8 4.2c2.1-.2 3.9 1 5.2 2.7 1.3-1.7 3.1-2.9 5.2-2.7 4.1.3 5.9 4.2 4.4 7.6C19.5 16.3 12 21 12 21z"/><defs><linearGradient id="hRed" x1="2" y1="4" x2="22" y2="21" gradientUnits="userSpaceOnUse"><stop stop-color="#ff6b6b"/><stop offset="1" stop-color="#c91822"/></linearGradient></defs></svg>`;
const ICON_DIAMOND = `<svg viewBox="0 0 24 24" fill="url(#dBlue)" stroke="#0d3d85" stroke-width="1.4"><polygon points="12,2 21,12 12,22 3,12"/><polygon points="12,2 16,12 12,22 8,12" fill="rgba(210,248,255,0.45)"/><defs><linearGradient id="dBlue" x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse"><stop stop-color="#8be6ff"/><stop offset="1" stop-color="#196ee8"/></linearGradient></defs></svg>`;
const ICON_RUN = `<svg viewBox="0 0 24 24" fill="#ffffff"><circle cx="15.5" cy="4.8" r="2.1"/><path d="M11.6 7.4l3.3 1.4 2.8 3.1a1.2 1.2 0 1 1-1.7 1.7l-2.1-2.2-1.2 2.4 2.7 2.2c.4.3.5.8.4 1.3l-1 4.1a1.2 1.2 0 1 1-2.3-.6l.8-3.1-2.8-2.2-1.7 3.3a1.2 1.2 0 0 1-1.6.5L3.6 18a1.2 1.2 0 1 1 1.1-2.1l2.7 1.4 1.9-3.9 1.1-2.7-1.9.7-1.4 2.2a1.2 1.2 0 1 1-2-1.3l1.7-2.7c.2-.3.5-.5.8-.6l3.4-1.3c.2-.1.4-.1.6 0z"/></svg>`;
const ICON_SWORD_BTN = `<svg viewBox="0 0 64 64" fill="none">
  <path d="M49 11l4 4-26 26-8 3 3-8L49 11z" fill="url(#swBlade)" stroke="#eaf4ff" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M27 33l21-21" stroke="rgba(255,255,255,0.75)" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M17 33l14 14" stroke="#ffffff" stroke-width="4.2" stroke-linecap="round"/>
  <path d="M21 43l-8 8" stroke="#dceaff" stroke-width="4.5" stroke-linecap="round"/>
  <circle cx="11.5" cy="52.5" r="3.4" fill="#ffffff"/>
  <defs><linearGradient id="swBlade" x1="20" y1="40" x2="52" y2="12" gradientUnits="userSpaceOnUse"><stop stop-color="#c4daf5"/><stop offset="0.5" stop-color="#ffffff"/><stop offset="1" stop-color="#d8ecff"/></linearGradient></defs>
</svg>`;
const ICON_FULL_ENTER = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>`;
const ICON_FULL_EXIT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/></svg>`;

const TABS = [
  { id: 'bag', label: 'Bag', icon: ITEM_ICONS.bag },
  { id: 'items', label: 'Items', icon: ITEM_ICONS.sword },
  { id: 'materials', label: 'Materials', icon: ITEM_ICONS.shard },
  { id: 'quest', label: 'Quest', icon: ITEM_ICONS.scroll }
];

export function createHud({ container, state, inventory, callbacks }) {
  const root = document.createElement('div');
  root.className = 'hud-root hidden';
  root.innerHTML = `
    <div class="hud-tl">
      <div class="hud-vitals">
        <div class="hud-portrait"><img data-role="portrait" alt="Hero Portrait" /></div>
        <div class="hud-bars">
          <div class="hud-lv-row"><span data-role="lv">Lv. 1</span></div>
          <div class="hud-bar-wrap hp">
            <span class="hud-bar-ico">${ICON_HEART}</span>
            <div class="hud-bar hp"><i data-role="hp" style="width:100%"></i></div>
          </div>
          <div class="hud-bar-wrap mp">
            <span class="hud-bar-ico">${ICON_DIAMOND}</span>
            <div class="hud-bar mp"><i data-role="mp" style="width:100%"></i></div>
          </div>
        </div>
      </div>
      <div class="hud-obj">
        <div class="hud-obj-mark">
          <svg viewBox="0 0 36 44" fill="none">
            <circle cx="18" cy="18" r="16" fill="#ffd94a" stroke="#182036" stroke-width="2.2"/>
            <rect x="15" y="7" width="6" height="14" rx="3" fill="#182036"/>
            <circle cx="18" cy="26.2" r="3" fill="#182036"/>
            <ellipse cx="18" cy="39.5" rx="9" ry="3" fill="none" stroke="#ffd94a" stroke-width="2.4"/>
          </svg>
        </div>
        <div class="hud-obj-txt">
          <b data-role="obj-title">Talk to the Guard</b>
          <small data-role="obj-prog">0 / 1</small>
        </div>
      </div>
    </div>

    <div class="hud-tr">
      <div class="hud-minimap"><canvas width="180" height="180" data-role="map"></canvas></div>
      <div class="hud-tr-btns">
        <button class="hud-round-btn" data-role="pause" type="button" title="Pause">
          <span class="pause-bars"><i></i><i></i></span>
        </button>
        <button class="hud-round-btn" data-role="fullscreen" type="button" title="Fullscreen">
          ${ICON_FULL_ENTER}
        </button>
      </div>
    </div>

    <div class="hud-joy" data-role="joy">
      <div class="hud-joy-inner"></div>
      <div class="hud-joy-knob" data-role="joy-knob"></div>
      <span class="hud-joy-mode" data-role="joy-mode"></span>
    </div>

    <div class="hud-br">
      <button class="hud-bag-btn" data-role="bag" type="button" title="Inventory (B)">
        ${ITEM_ICONS.bag}
      </button>
      <button class="hud-act run" data-role="run" type="button" title="Run / Sprint">
        ${ICON_RUN}
      </button>
      <button class="hud-act attack" data-role="attack" type="button" title="Attack (F)">
        ${ICON_SWORD_BTN}
      </button>
    </div>

    <div class="hud-hint">WASD / Joystick (Edge = Run) · Shift Run · Space Jump · F Attack · B Bag</div>
  `;
  container.appendChild(root);

  // Toast message
  const toastEl = document.createElement('div');
  toastEl.className = 'hud-toast hidden';
  container.appendChild(toastEl);

  // Exact mockup Inventory Panel (floats on right side so hero stays visible!)
  const bagModal = document.createElement('div');
  bagModal.className = 'inv-overlay hidden';
  bagModal.innerHTML = `
    <div class="inv-panel">
      <div class="inv-corner-bag">${ITEM_ICONS.bag}</div>
      <div class="inv-head">
        <h2>Inventory</h2>
        <button class="inv-close" data-role="bag-close" type="button" aria-label="Close">✕</button>
      </div>
      <div class="inv-tabs" data-role="inv-tabs"></div>
      <div class="inv-grid" data-role="bag-grid"></div>
      <div class="inv-divider"></div>
      <div class="inv-detail" data-role="bag-detail"></div>
    </div>
  `;
  container.appendChild(bagModal);

  // Pause Modal (Beautiful <-> Destroyed Heaven toggle!)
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
        <button class="pause-btn" data-act="bag" type="button">Open Inventory <small>B / I</small></button>
        <button class="pause-btn" data-act="fullscreen" type="button"><span data-role="fs-label">Enter Fullscreen</span><small>Screen</small></button>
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
  const hpFill = root.querySelector('[data-role="hp"]');
  const mpFill = root.querySelector('[data-role="mp"]');
  const objTitle = root.querySelector('[data-role="obj-title"]');
  const objProg = root.querySelector('[data-role="obj-prog"]');
  const bagBtn = root.querySelector('[data-role="bag"]');
  const runBtn = root.querySelector('[data-role="run"]');
  const fsBtn = root.querySelector('[data-role="fullscreen"]');
  const fsLabel = pauseModal.querySelector('[data-role="fs-label"]');
  const mapCv = root.querySelector('[data-role="map"]');
  const mapCtx = mapCv.getContext('2d');
  const invTabs = bagModal.querySelector('[data-role="inv-tabs"]');
  const bagGrid = bagModal.querySelector('[data-role="bag-grid"]');
  const bagDetail = bagModal.querySelector('[data-role="bag-detail"]');
  const heavenLabel = pauseModal.querySelector('[data-role="heaven-label"]');
  const joyEl = root.querySelector('[data-role="joy"]');
  const knobEl = root.querySelector('[data-role="joy-knob"]');
  const joyModeEl = root.querySelector('[data-role="joy-mode"]');

  let toastTimer = 0;
  let activeTab = 'bag';
  let selectedItemId = 'health_potion';
  let runToggled = false;

  function showToast(msg, ms = 2800) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), ms);
  }

  function syncFullscreenUI() {
    const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    fsBtn.innerHTML = isFs ? ICON_FULL_EXIT : ICON_FULL_ENTER;
    fsBtn.classList.toggle('active', isFs);
    fsBtn.title = isFs ? 'Exit Fullscreen' : 'Fullscreen';
    if (fsLabel) fsLabel.textContent = isFs ? 'Exit Fullscreen' : 'Enter Fullscreen';
  }

  async function toggleFullscreen() {
    try {
      const el = document.documentElement;
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
        else showToast('Fullscreen not supported on this browser.');
      }
    } catch {
      showToast('Tap again or allow fullscreen permission.');
    }
    syncFullscreenUI();
  }
  document.addEventListener('fullscreenchange', syncFullscreenUI);
  document.addEventListener('webkitfullscreenchange', syncFullscreenUI);

  function syncState() {
    const s = state.get();
    const def = getCharacterDef(s.characterId);
    portraitImg.src = def.portrait;
    lvEl.textContent = `Lv. ${s.level}`;
    hpFill.style.width = `${Math.round((s.hp / s.maxHp) * 100)}%`;
    mpFill.style.width = `${Math.round((s.mp / s.maxMp) * 100)}%`;
    objTitle.textContent = s.objective.text;
    objProg.textContent = `${s.objective.done} / ${s.objective.total}`;
    heavenLabel.textContent = s.heavenState === 'destroyed'
      ? 'Restore Beautiful Heaven'
      : 'Preview Destroyed Heaven';
  }

  function getFilteredItems() {
    const all = inventory.getItems();
    if (activeTab === 'bag') return all;
    return all.filter((it) => it.tab === activeTab);
  }

  function renderTabs() {
    invTabs.innerHTML = '';
    for (const tab of TABS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `inv-tab${activeTab === tab.id ? ' active' : ''}`;
      btn.innerHTML = `<span class="inv-tab-ico">${tab.icon}</span><small>${tab.label}</small>`;
      btn.addEventListener('click', () => {
        activeTab = tab.id;
        renderBag();
      });
      invTabs.appendChild(btn);
    }
  }

  function renderBag() {
    renderTabs();
    const items = getFilteredItems();
    let sel = items.find((i) => i.id === selectedItemId) || items[0] || null;
    if (sel) selectedItemId = sel.id;

    bagGrid.innerHTML = '';
    for (let i = 0; i < inventory.capacity; i++) {
      const it = items[i];
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = `inv-slot${it ? ' filled' : ''}${it && sel && it.id === sel.id ? ' selected' : ''}`;
      if (it) {
        slot.title = it.name;
        slot.innerHTML = `<span class="inv-item-ico">${ITEM_ICONS[it.icon] || ''}</span><em class="inv-qty">${it.qty}</em>`;
        slot.addEventListener('click', () => {
          selectedItemId = it.id;
          renderBag();
        });
      }
      bagGrid.appendChild(slot);
    }

    if (!sel) {
      bagDetail.innerHTML = `
        <div class="inv-detail-txt">
          <b>Empty</b>
          <p>No items in ${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} yet.</p>
        </div>`;
    } else {
      bagDetail.innerHTML = `
        <div class="inv-detail-ico">${ITEM_ICONS[sel.icon] || ''}</div>
        <div class="inv-detail-txt">
          <b>${sel.name}</b>
          <p>${sel.description}</p>
        </div>
        ${sel.usable ? `<button class="inv-use-btn" data-use="${sel.id}" type="button">Use</button>` : ''}
      `;
      const useBtn = bagDetail.querySelector('[data-use]');
      if (useBtn) {
        useBtn.addEventListener('click', () => {
          inventory.useItem(sel.id);
          showToast(`Used ${sel.name}!`);
        });
      }
    }
  }

  // Real-time circular parchment compass minimap matching mockup!
  function drawMinimap(playerPos, playerYaw, heavenState, guardPos) {
    const W = mapCv.width;
    const cx = W / 2;
    const cy = W / 2;
    const scale = 2.4;
    const ruined = heavenState === 'destroyed';

    mapCtx.clearRect(0, 0, W, W);
    const bg = mapCtx.createRadialGradient(cx, cy, 12, cx, cy, W * 0.52);
    if (ruined) {
      bg.addColorStop(0, '#4e2624');
      bg.addColorStop(1, '#2a1214');
    } else {
      bg.addColorStop(0, '#efe3c6');
      bg.addColorStop(0.75, '#ddd0b2');
      bg.addColorStop(1, '#c3b28f');
    }
    mapCtx.fillStyle = bg;
    mapCtx.fillRect(0, 0, W, W);

    // Subtle concentric compass rings & crosshair lines
    mapCtx.strokeStyle = ruined ? 'rgba(220, 86, 62, 0.45)' : 'rgba(130, 108, 72, 0.45)';
    mapCtx.lineWidth = 1.6;
    for (const r of [14, 28, 42]) {
      mapCtx.beginPath();
      mapCtx.arc(cx, cy, r * (W / 100) * 0.9, 0, Math.PI * 2);
      mapCtx.stroke();
    }
    mapCtx.beginPath();
    mapCtx.moveTo(cx, 0); mapCtx.lineTo(cx, W);
    mapCtx.moveTo(0, cy); mapCtx.lineTo(W, cy);
    mapCtx.stroke();

    // Soft fountain dot
    mapCtx.fillStyle = ruined ? 'rgba(255,68,52,0.8)' : 'rgba(84,186,245,0.65)';
    mapCtx.beginPath();
    mapCtx.arc(cx, cy - 6.5 * scale * 0.8, 6.5, 0, Math.PI * 2);
    mapCtx.fill();

    // Guard quest dot
    if (guardPos && !ruined) {
      mapCtx.fillStyle = '#ffd84a';
      mapCtx.strokeStyle = '#5c420c';
      mapCtx.lineWidth = 1.5;
      mapCtx.beginPath();
      mapCtx.arc(cx + guardPos.x * scale, cy + guardPos.z * scale * 0.8, 5, 0, Math.PI * 2);
      mapCtx.fill();
      mapCtx.stroke();
    }

    // Crisp bright cyan directional player arrow
    const px = cx + playerPos.x * scale;
    const py = cy + playerPos.z * scale * 0.8;
    mapCtx.save();
    mapCtx.translate(px, py);
    mapCtx.rotate(-playerYaw);
    mapCtx.fillStyle = '#38b6ff';
    mapCtx.strokeStyle = '#1b3556';
    mapCtx.lineWidth = 2.4;
    mapCtx.beginPath();
    mapCtx.moveTo(0, -13);
    mapCtx.lineTo(10, 11);
    mapCtx.lineTo(0, 5.5);
    mapCtx.lineTo(-10, 11);
    mapCtx.closePath();
    mapCtx.fill();
    mapCtx.stroke();
    mapCtx.restore();
  }

  // Virtual Analog Joystick: slight pull = WALK, outer boundary (>= 0.72) = RUN!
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
    const nx = dx / maxR;
    const ny = dy / maxR;
    const mag = Math.hypot(nx, ny);
    const isJoyRun = mag >= 0.72;
    joyEl.classList.toggle('is-run', isJoyRun);
    joyEl.classList.toggle('is-walk', mag >= 0.1 && !isJoyRun);
    joyModeEl.textContent = isJoyRun ? 'RUN' : (mag >= 0.1 ? 'WALK' : '');
    callbacks.onJoystick?.(nx, ny);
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
    joyEl.classList.remove('is-run', 'is-walk');
    joyModeEl.textContent = '';
    callbacks.onJoystick?.(0, 0);
  };
  joyEl.addEventListener('pointerup', endJoy);
  joyEl.addEventListener('pointercancel', endJoy);

  // Action buttons & modal state
  const openBag = () => {
    pauseModal.classList.add('hidden');
    bagModal.classList.remove('hidden');
    bagBtn.classList.add('active');
    renderBag();
  };
  const closeBag = () => {
    bagModal.classList.add('hidden');
    bagBtn.classList.remove('active');
  };
  const openPause = () => {
    closeBag();
    pauseModal.classList.remove('hidden');
    syncState();
    syncFullscreenUI();
  };
  const closePause = () => pauseModal.classList.add('hidden');

  bagBtn.addEventListener('click', () => (bagModal.classList.contains('hidden') ? openBag() : closeBag()));
  root.querySelector('[data-role="pause"]').addEventListener('click', openPause);
  fsBtn.addEventListener('click', toggleFullscreen);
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
  pauseModal.querySelector('[data-act="fullscreen"]').addEventListener('click', toggleFullscreen);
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
  syncFullscreenUI();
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
