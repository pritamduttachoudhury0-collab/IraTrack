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
const ICON_JUMP = `<svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V6"/><path d="M6.5 11.5L12 6l5.5 5.5"/><path d="M7 20.5h10"/></svg>`;
const ICON_TALK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 14a3 3 0 0 1-3 3H8l-5 4V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8z"/><circle cx="8.5" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="10" r="1" fill="currentColor" stroke="none"/></svg>`;
const ICON_ROTATE = `<svg viewBox="0 0 64 64" fill="none" stroke="#ffe694" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><rect x="18" y="10" width="28" height="44" rx="5"/><line x1="28" y1="47" x2="36" y2="47"/><path d="M52 24a20 20 0 0 1-6 22"/><polyline points="48 40 46 46 52 46"/></svg>`;
const ICON_HOLY = `<svg viewBox="0 0 24 24" fill="none" stroke="#ffe68c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12,2 15,9 22,12 15,15 12,22 9,15 2,12 9,9" fill="rgba(255,224,110,0.28)"/></svg>`;
const ICON_SKILL1 = `<svg viewBox="0 0 24 24" fill="none" stroke="#9cf2ff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18C8 10 14 6 20 5"/><path d="M6 20C10 14 15 10 21 9" opacity="0.65"/><circle cx="19" cy="6" r="1.5" fill="#fff"/></svg>`;
const ICON_SKILL2 = `<svg viewBox="0 0 24 24" fill="none" stroke="#ffe484" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4" fill="rgba(255,230,130,0.45)"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>`;
const ICON_PORTAL = `<svg viewBox="0 0 24 24" fill="none" stroke="#9cf2ff" stroke-width="2.2"><ellipse cx="12" cy="12" rx="7" ry="9"/><ellipse cx="12" cy="12" rx="3.4" ry="5" stroke="#ffe68c" stroke-width="1.8"/></svg>`;
const ICON_DASH = `<svg viewBox="0 0 24 24" fill="none" stroke="#62ff9e" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" fill="rgba(52,240,136,0.28)"/><path d="M12 7l2.5 4.5L12 16l-2.5-4.5L12 7z" fill="#d8ffe6"/></svg>`;

const TABS = [
  { id: 'bag', label: 'Bag', icon: ITEM_ICONS.bag },
  { id: 'materials', label: 'Materials', icon: ITEM_ICONS.shard },
  { id: 'quest', label: 'Quest', icon: ITEM_ICONS.scroll },
  { id: 'artefacts', label: 'Artefacts', icon: ITEM_ICONS.relic }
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
          <div class="hud-bar xp" title="Experience"><i data-role="xp" style="width:0%"></i></div>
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

    <div class="hud-boss hidden" data-role="boss-bar">
      <div class="hud-boss-head">
        <b data-role="boss-name">Rift Warden</b>
        <span data-role="boss-hp-txt">185 / 185</span>
      </div>
      <div class="hud-boss-track"><i data-role="boss-fill" style="width:100%"></i></div>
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
        <button class="hud-round-btn holy-btn" data-role="holy" type="button" title="Holy Bag (H)">
          ${ICON_HOLY}
        </button>
        <button class="hud-round-btn portal-btn hidden" data-role="portal" type="button" title="Portal Sanctum (P)">
          ${ICON_PORTAL}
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
      <button class="hud-act dash hidden" data-role="dash" type="button" title="Verdant Dash (Q)">
        ${ICON_DASH}
        <em class="cd-txt" data-role="cd-dash"></em>
      </button>
      <button class="hud-act skill1" data-role="skill1" type="button" title="Starlight Slash (1 · 12 MP)">
        ${ICON_SKILL1}
        <em class="cd-txt" data-role="cd1"></em>
      </button>
      <button class="hud-act skill2" data-role="skill2" type="button" title="Celestial Nova (2 · 18 MP)">
        ${ICON_SKILL2}
        <em class="cd-txt" data-role="cd2"></em>
      </button>
      <button class="hud-act jump" data-role="jump" type="button" title="Jump (Space)">
        ${ICON_JUMP}
      </button>
      <button class="hud-act attack" data-role="attack" type="button" title="Attack (F)">
        ${ICON_SWORD_BTN}
      </button>
    </div>

    <div class="hurt-vignette hidden" data-role="hurt"></div>
    <div class="fall-flash hidden" data-role="fall"></div>

    <button class="hud-interact hidden" data-role="interact" type="button">
      <span class="hud-interact-ico">${ICON_TALK}</span>
      <span class="hud-interact-txt">
        <b data-role="interact-label">Talk</b>
        <small data-role="interact-sub">Royal Guard</small>
      </span>
      <kbd>E</kbd>
    </button>

    <div class="hud-hint">Left: Joystick (Edge = Run) · Right Drag: Camera · Space Jump · F Attack · E Talk · B Bag</div>
  `;
  container.appendChild(root);

  // Portrait orientation lock guard (shown only if device rotates upright)
  const orientGuard = document.createElement('div');
  orientGuard.className = 'orient-guard hidden';
  orientGuard.innerHTML = `
    <div class="orient-card">
      <div class="orient-ico">${ICON_ROTATE}</div>
      <h2>Rotate to Landscape</h2>
      <p>ELYSIUM is designed for horizontal two-thumb gameplay. Turn your phone sideways or tap below to lock fullscreen landscape.</p>
      <button class="orient-btn" data-role="orient-fs" type="button">Fullscreen Landscape</button>
    </div>
  `;
  container.appendChild(orientGuard);

  // Toast message
  const toastEl = document.createElement('div');
  toastEl.className = 'hud-toast hidden';
  container.appendChild(toastEl);

  // Exact mockup Inventory Panel + Character Portrait/Name & Capacity (floats on right side so hero stays visible!)
  const bagModal = document.createElement('div');
  bagModal.className = 'inv-overlay hidden';
  bagModal.innerHTML = `
    <div class="inv-panel">
      <div class="inv-corner-bag">${ITEM_ICONS.bag}</div>
      <div class="inv-head">
        <h2>Inventory</h2>
        <span class="inv-cap" data-role="inv-cap">4 / 12</span>
        <button class="inv-close" data-role="bag-close" type="button" aria-label="Close">✕</button>
      </div>
      <div class="inv-hero-row">
        <img class="inv-hero-pic" data-role="inv-portrait" alt="Hero" />
        <div class="inv-hero-meta">
          <b data-role="inv-name">Kael</b>
          <small data-role="inv-sub">Celestial Guard · Lv. 1</small>
        </div>
      </div>
      <div class="inv-tabs" data-role="inv-tabs"></div>
      <div class="inv-grid" data-role="bag-grid"></div>
      <div class="inv-divider"></div>
      <div class="inv-detail" data-role="bag-detail"></div>
    </div>
  `;
  container.appendChild(bagModal);

  // Phase 2 Pause Menu (Resume, Settings, Controls, Audio, Heaven Toggle, Return to Main Menu)
  const pauseModal = document.createElement('div');
  pauseModal.className = 'modal-backdrop hidden';
  pauseModal.innerHTML = `
    <div class="modal-panel pause-panel">
      <div class="modal-head">
        <h2 data-role="pause-title">PAUSED</h2>
        <button class="modal-close" data-role="pause-close" type="button">✕</button>
      </div>

      <div class="pause-view" data-view="main">
        <div class="pause-list">
          <button class="pause-btn primary" data-act="resume" type="button">Resume <small>Esc</small></button>
          <button class="pause-btn" data-act="open-settings" type="button">Settings <small>Camera</small></button>
          <button class="pause-btn" data-act="open-controls" type="button">Controls <small>Touch / Keys</small></button>
          <button class="pause-btn" data-act="open-audio" type="button">Audio Settings <small>Volume</small></button>
          <button class="pause-btn" data-act="toggle-heaven" type="button">
            <span data-role="heaven-label">Preview Destroyed Heaven</span><small>Same City</small>
          </button>
          <button class="pause-btn" data-act="select" type="button">Return to Main Menu <small>Select Hero</small></button>
          <button class="pause-btn danger" data-act="open-reset" type="button">Reset Game <small>New Journey</small></button>
        </div>
      </div>

      <div class="pause-view hidden" data-view="reset">
        <p class="pause-warn">Erase your saved progress (story, crystals, bag &amp; realm upgrades) and restart from the very beginning?</p>
        <div class="pause-list">
          <button class="pause-btn danger" data-act="confirm-reset" type="button">Yes, Reset &amp; Start Fresh <small>New Game</small></button>
          <button class="pause-btn primary" data-act="back-main" type="button">Cancel</button>
        </div>
      </div>

      <div class="pause-view hidden" data-view="settings">
        <div class="setting-row">
          <label for="cam-sens">Camera Sensitivity <b data-role="sens-val">1.0×</b></label>
          <input id="cam-sens" data-role="cam-sens" type="range" min="0.4" max="2.0" step="0.1" value="1.0" />
        </div>
        <label class="setting-toggle">
          <span>Invert Vertical Camera</span>
          <input data-role="invert-y" type="checkbox" />
        </label>
        <div class="pause-list">
          <button class="pause-btn" data-act="fullscreen" type="button"><span data-role="fs-label">Enter Fullscreen</span><small>Screen</small></button>
          <button class="pause-btn primary" data-act="back-main" type="button">Back</button>
        </div>
      </div>

      <div class="pause-view hidden" data-view="controls">
        <ul class="ctrl-list">
          <li><b>Left Thumb</b> — Joystick (360° walk; push to edge to run)</li>
          <li><b>Right Thumb</b> — Drag on right side to rotate camera</li>
          <li><b>Jump / Space</b> — Jump over plaza obstacles</li>
          <li><b>Sword / F</b> — Melee swing attack</li>
          <li><b>Talk / Collect / E</b> — Contextual button when near NPC or item</li>
          <li><b>Bag / B</b> — Open or close Inventory</li>
          <li><b>Pause / Esc</b> — Open this menu</li>
        </ul>
        <button class="pause-btn primary" data-act="back-main" type="button">Back</button>
      </div>

      <div class="pause-view hidden" data-view="audio">
        <div class="setting-row">
          <label for="aud-vol">Master Volume <b data-role="vol-val">70%</b></label>
          <input id="aud-vol" data-role="aud-vol" type="range" min="0" max="1" step="0.05" value="0.7" />
        </div>
        <label class="setting-toggle">
          <span>Sound Effects (SFX)</span>
          <input data-role="aud-sfx" type="checkbox" checked />
        </label>
        <label class="setting-toggle">
          <span>Ambient Music</span>
          <input data-role="aud-music" type="checkbox" checked />
        </label>
        <button class="pause-btn primary" data-act="back-main" type="button">Back</button>
      </div>
    </div>
  `;
  container.appendChild(pauseModal);

  const portraitImg = root.querySelector('[data-role="portrait"]');
  const lvEl = root.querySelector('[data-role="lv"]');
  const hpFill = root.querySelector('[data-role="hp"]');
  const mpFill = root.querySelector('[data-role="mp"]');
  const xpFill = root.querySelector('[data-role="xp"]');
  const bossBar = root.querySelector('[data-role="boss-bar"]');
  const bossName = root.querySelector('[data-role="boss-name"]');
  const bossHpTxt = root.querySelector('[data-role="boss-hp-txt"]');
  const bossFill = root.querySelector('[data-role="boss-fill"]');
  const objTitle = root.querySelector('[data-role="obj-title"]');
  const objProg = root.querySelector('[data-role="obj-prog"]');
  const bagBtn = root.querySelector('[data-role="bag"]');
  const holyBtn = root.querySelector('[data-role="holy"]');
  const portalBtn = root.querySelector('[data-role="portal"]');
  const runBtn = root.querySelector('[data-role="run"]');
  const dashBtn = root.querySelector('[data-role="dash"]');
  const cdDashEl = root.querySelector('[data-role="cd-dash"]');
  const skill1Btn = root.querySelector('[data-role="skill1"]');
  const skill2Btn = root.querySelector('[data-role="skill2"]');
  const cd1El = root.querySelector('[data-role="cd1"]');
  const cd2El = root.querySelector('[data-role="cd2"]');
  const hurtEl = root.querySelector('[data-role="hurt"]');
  const fallEl = root.querySelector('[data-role="fall"]');
  const fsBtn = root.querySelector('[data-role="fullscreen"]');
  const fsLabel = pauseModal.querySelector('[data-role="fs-label"]');
  const mapCv = root.querySelector('[data-role="map"]');
  const mapCtx = mapCv.getContext('2d');
  const invTabs = bagModal.querySelector('[data-role="inv-tabs"]');
  const invCap = bagModal.querySelector('[data-role="inv-cap"]');
  const invPortrait = bagModal.querySelector('[data-role="inv-portrait"]');
  const invName = bagModal.querySelector('[data-role="inv-name"]');
  const invSub = bagModal.querySelector('[data-role="inv-sub"]');
  const bagGrid = bagModal.querySelector('[data-role="bag-grid"]');
  const bagDetail = bagModal.querySelector('[data-role="bag-detail"]');
  const heavenLabel = pauseModal.querySelector('[data-role="heaven-label"]');
  const pauseTitle = pauseModal.querySelector('[data-role="pause-title"]');
  const camSensInput = pauseModal.querySelector('[data-role="cam-sens"]');
  const sensVal = pauseModal.querySelector('[data-role="sens-val"]');
  const invertYInput = pauseModal.querySelector('[data-role="invert-y"]');
  const audVolInput = pauseModal.querySelector('[data-role="aud-vol"]');
  const volVal = pauseModal.querySelector('[data-role="vol-val"]');
  const audSfxInput = pauseModal.querySelector('[data-role="aud-sfx"]');
  const audMusicInput = pauseModal.querySelector('[data-role="aud-music"]');
  const joyEl = root.querySelector('[data-role="joy"]');
  const knobEl = root.querySelector('[data-role="joy-knob"]');
  const joyModeEl = root.querySelector('[data-role="joy-mode"]');
  const jumpBtn = root.querySelector('[data-role="jump"]');
  const interactBtn = root.querySelector('[data-role="interact"]');
  const interactLabelEl = root.querySelector('[data-role="interact-label"]');
  const interactSubEl = root.querySelector('[data-role="interact-sub"]');
  const orientFsBtn = orientGuard.querySelector('[data-role="orient-fs"]');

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
        try { screen.orientation?.unlock?.(); } catch {}
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
        else showToast('Fullscreen not supported on this browser.');
        // Lock to landscape when allowed (Android Chrome in fullscreen!)
        try { await screen.orientation?.lock?.('landscape'); } catch {}
      }
    } catch {
      showToast('Tap again or allow fullscreen permission.');
    }
    syncFullscreenUI();
    syncOrientationGuard();
  }
  function syncOrientationGuard() {
    const isPortrait = window.innerHeight > window.innerWidth * 1.05;
    orientGuard.classList.toggle('hidden', !isPortrait);
  }
  document.addEventListener('fullscreenchange', () => { syncFullscreenUI(); syncOrientationGuard(); });
  document.addEventListener('webkitfullscreenchange', () => { syncFullscreenUI(); syncOrientationGuard(); });
  window.addEventListener('resize', syncOrientationGuard);
  window.addEventListener('orientationchange', () => setTimeout(syncOrientationGuard, 120));
  window.visualViewport?.addEventListener('resize', syncOrientationGuard);
  orientFsBtn.addEventListener('click', toggleFullscreen);

  function syncState() {
    const s = state.get();
    const def = getCharacterDef(s.characterId);
    portraitImg.src = def.portrait;
    invPortrait.src = def.portrait;
    invName.textContent = def.name;
    invSub.textContent = `Celestial Guard · Lv. ${s.level}`;
    lvEl.textContent = `Lv. ${s.level}`;
    hpFill.style.width = `${Math.round((s.hp / s.maxHp) * 100)}%`;
    mpFill.style.width = `${Math.round((s.mp / s.maxMp) * 100)}%`;
    xpFill.style.width = `${Math.min(100, Math.round(((s.xp || 0) / (s.xpNext || 100)) * 100))}%`;
    objTitle.textContent = s.objective.text;
    objProg.textContent = `${s.objective.done} / ${s.objective.total}`;
    portalBtn.classList.toggle('hidden', !(s.flags?.heavenFallen));
    heavenLabel.textContent = s.heavenState === 'destroyed'
      ? 'Restore Beautiful Heaven'
      : 'Preview Destroyed Heaven';

    const cfg = s.settings || {};
    const sens = typeof cfg.camSensitivity === 'number' ? cfg.camSensitivity : 1.0;
    camSensInput.value = String(sens);
    sensVal.textContent = `${sens.toFixed(1)}×`;
    invertYInput.checked = Boolean(cfg.invertY);
    const vol = typeof cfg.masterVolume === 'number' ? cfg.masterVolume : 0.7;
    audVolInput.value = String(vol);
    volVal.textContent = `${Math.round(vol * 100)}%`;
    audSfxInput.checked = cfg.sfxEnabled !== false;
    audMusicInput.checked = cfg.musicEnabled !== false;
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
    const totalUsed = inventory.getItems().length;
    invCap.textContent = `${totalUsed} / ${inventory.capacity}`;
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
      const label = TABS.find((t) => t.id === activeTab)?.label || activeTab;
      bagDetail.innerHTML = `
        <div class="inv-detail-txt">
          <b>Empty</b>
          <p>No items in ${label} yet. Explore the plaza to collect discoveries.</p>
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
  function drawMinimap(playerPos, playerYaw, heavenState, guardPos, pickupDots = [], extra = {}) {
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

    // Collectible dots (cyan = Materials, bright gold = Artefacts)
    if (!ruined && Array.isArray(pickupDots)) {
      for (const dot of pickupDots) {
        mapCtx.fillStyle = dot.kind === 'relic' ? '#ffdf64' : '#64e8ff';
        mapCtx.strokeStyle = '#14305a';
        mapCtx.lineWidth = 1.2;
        mapCtx.beginPath();
        mapCtx.arc(cx + dot.x * scale, cy + dot.z * scale * 0.8, dot.kind === 'relic' ? 4.4 : 3.4, 0, Math.PI * 2);
        mapCtx.fill();
        mapCtx.stroke();
      }
    }

    // Grand Hall Portal dot (outside plaza) OR Lumina dot (inside Grand Hall)
    if (extra.zone === 'hall') {
      mapCtx.strokeStyle = 'rgba(130, 108, 72, 0.7)';
      mapCtx.lineWidth = 2;
      mapCtx.strokeRect(cx - 14 * scale, cy - 19 * scale * 0.8, 28 * scale, 38 * scale * 0.8);
      if (extra.luminaPos) {
        mapCtx.fillStyle = '#7ce8ff';
        mapCtx.beginPath();
        mapCtx.arc(cx + extra.luminaPos.x * scale, cy + extra.luminaPos.z * scale * 0.8, 5.5, 0, Math.PI * 2);
        mapCtx.fill();
      }
    } else if (extra.hallDoorPos && !ruined) {
      mapCtx.fillStyle = '#ffffff';
      mapCtx.strokeStyle = '#d49a1e';
      mapCtx.lineWidth = 2.2;
      mapCtx.beginPath();
      mapCtx.arc(cx + extra.hallDoorPos.x * scale, cy + extra.hallDoorPos.z * scale * 0.8, 5.6, 0, Math.PI * 2);
      mapCtx.fill();
      mapCtx.stroke();
    }

    // Enemy dots (violet/crimson)
    if (Array.isArray(extra.enemyDots)) {
      for (const ed of extra.enemyDots) {
        mapCtx.fillStyle = ed.isBoss ? '#ff2c2c' : '#c044ff';
        mapCtx.strokeStyle = '#240822';
        mapCtx.lineWidth = 1.4;
        mapCtx.beginPath();
        mapCtx.arc(cx + ed.x * scale, cy + ed.z * scale * 0.8, ed.isBoss ? 5.8 : 4.0, 0, Math.PI * 2);
        mapCtx.fill();
        mapCtx.stroke();
      }
    }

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
    e.stopPropagation();
    e.preventDefault();
    if (joyId !== null) return;
    joyId = e.pointerId;
    try { joyEl.setPointerCapture?.(e.pointerId); } catch {}
    updateJoy(e.clientX, e.clientY);
  }, { passive: false });
  joyEl.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyId) return;
    e.stopPropagation();
    e.preventDefault();
    updateJoy(e.clientX, e.clientY);
  }, { passive: false });
  // Safe release helper for joystick (called on pointerup/cancel/blur/modal open)
  function resetJoy() {
    joyId = null;
    knobEl.style.transform = '';
    joyEl.classList.remove('is-run', 'is-walk');
    joyModeEl.textContent = '';
    callbacks.onJoystick?.(0, 0);
  }
  const endJoy = (e) => {
    if (e.pointerId !== joyId) return;
    try { joyEl.releasePointerCapture?.(e.pointerId); } catch {}
    resetJoy();
  };
  joyEl.addEventListener('pointerup', endJoy);
  joyEl.addEventListener('pointercancel', endJoy);
  joyEl.addEventListener('lostpointercapture', endJoy);
  window.addEventListener('blur', resetJoy);
  document.addEventListener('visibilitychange', () => { if (document.hidden) resetJoy(); });

  // Pause sub-view switcher
  const PAUSE_TITLES = { main: 'PAUSED', settings: 'SETTINGS', controls: 'CONTROLS', audio: 'AUDIO SETTINGS', reset: 'RESET GAME' };
  function setPauseView(viewName) {
    pauseTitle.textContent = PAUSE_TITLES[viewName] || 'PAUSED';
    pauseModal.querySelectorAll('.pause-view').forEach((v) => {
      v.classList.toggle('hidden', v.dataset.view !== viewName);
    });
  }

  // Action buttons & modal state (automatically blocks gameplay input while open!)
  const notifyModalState = () => {
    const blocked = !bagModal.classList.contains('hidden') || !pauseModal.classList.contains('hidden');
    if (blocked) resetJoy();
    callbacks.onModalChange?.(blocked);
  };
  const openBag = (tabId = null) => {
    if (tabId) activeTab = tabId;
    pauseModal.classList.add('hidden');
    bagModal.classList.remove('hidden');
    bagBtn.classList.add('active');
    renderBag();
    notifyModalState();
  };
  const closeBag = () => {
    bagModal.classList.add('hidden');
    bagBtn.classList.remove('active');
    notifyModalState();
  };
  const openPause = (view = 'main') => {
    bagModal.classList.add('hidden');
    bagBtn.classList.remove('active');
    pauseModal.classList.remove('hidden');
    setPauseView(view);
    syncState();
    syncFullscreenUI();
    notifyModalState();
  };
  const closePause = () => {
    pauseModal.classList.add('hidden');
    notifyModalState();
  };

  bagBtn.addEventListener('click', () => (bagModal.classList.contains('hidden') ? openBag() : closeBag()));
  holyBtn.addEventListener('click', () => callbacks.onOpenHolyBag?.());
  portalBtn.addEventListener('click', () => callbacks.onOpenPortal?.());
  root.querySelector('[data-role="pause"]').addEventListener('click', () => openPause('main'));
  fsBtn.addEventListener('click', toggleFullscreen);
  bagModal.querySelector('[data-role="bag-close"]').addEventListener('click', closeBag);
  pauseModal.querySelector('[data-role="pause-close"]').addEventListener('click', closePause);

  runBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
  runBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    runToggled = !runToggled;
    runBtn.classList.toggle('active', runToggled);
    callbacks.onRunToggle?.(runToggled);
  });
  skill1Btn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    callbacks.onSkill?.(1);
  });
  skill2Btn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    callbacks.onSkill?.(2);
  });
  jumpBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    callbacks.onJump?.();
  });
  const attackBtn = root.querySelector('[data-role="attack"]');
  attackBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    callbacks.onAttack?.();
  });
  interactBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
  interactBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onInteract?.();
  });

  // Pause buttons & live settings bindings
  pauseModal.querySelector('[data-act="resume"]').addEventListener('click', closePause);
  pauseModal.querySelector('[data-act="open-settings"]').addEventListener('click', () => setPauseView('settings'));
  pauseModal.querySelector('[data-act="open-controls"]').addEventListener('click', () => setPauseView('controls'));
  pauseModal.querySelector('[data-act="open-audio"]').addEventListener('click', () => setPauseView('audio'));
  pauseModal.querySelector('[data-act="open-reset"]').addEventListener('click', () => setPauseView('reset'));
  pauseModal.querySelector('[data-act="confirm-reset"]').addEventListener('click', () => {
    try { localStorage.removeItem('elysium_save_v1'); } catch {}
    window.location.href = `${window.location.pathname}?reset=1`;
  });
  pauseModal.querySelectorAll('[data-act="back-main"]').forEach((btn) => {
    btn.addEventListener('click', () => setPauseView('main'));
  });
  pauseModal.querySelector('[data-act="fullscreen"]').addEventListener('click', toggleFullscreen);
  pauseModal.querySelector('[data-act="toggle-heaven"]').addEventListener('click', () => {
    closePause();
    callbacks.onToggleHeaven?.();
  });
  pauseModal.querySelector('[data-act="select"]').addEventListener('click', () => {
    closePause();
    callbacks.onOpenSelect?.();
  });

  camSensInput.addEventListener('input', () => {
    const v = parseFloat(camSensInput.value);
    sensVal.textContent = `${v.toFixed(1)}×`;
    callbacks.onSettingsChange?.({ camSensitivity: v });
  });
  invertYInput.addEventListener('change', () => {
    callbacks.onSettingsChange?.({ invertY: invertYInput.checked });
  });
  audVolInput.addEventListener('input', () => {
    const v = parseFloat(audVolInput.value);
    volVal.textContent = `${Math.round(v * 100)}%`;
    callbacks.onSettingsChange?.({ masterVolume: v });
  });
  audSfxInput.addEventListener('change', () => {
    callbacks.onSettingsChange?.({ sfxEnabled: audSfxInput.checked });
  });
  audMusicInput.addEventListener('change', () => {
    callbacks.onSettingsChange?.({ musicEnabled: audMusicInput.checked });
  });

  dashBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    callbacks.onDash?.();
  });
  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (root.classList.contains('hidden')) return;
    if (e.code === 'KeyB' || e.code === 'KeyI') {
      bagModal.classList.contains('hidden') ? openBag() : closeBag();
    } else if (e.code === 'KeyF') {
      callbacks.onAttack?.();
    } else if (e.code === 'KeyQ') {
      callbacks.onDash?.();
    } else if (e.code === 'KeyE') {
      callbacks.onInteract?.();
    } else if (e.code === 'Digit1') {
      callbacks.onSkill?.(1);
    } else if (e.code === 'Digit2') {
      callbacks.onSkill?.(2);
    } else if (e.code === 'KeyH') {
      callbacks.onOpenHolyBag?.();
    } else if (e.code === 'KeyP') {
      callbacks.onOpenPortal?.();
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
  syncOrientationGuard();
  renderBag();

  let currentInteractKey = '';
  function setInteractPrompt(prompt) {
    const key = prompt ? `${prompt.label}|${prompt.sub || ''}` : '';
    if (key === currentInteractKey) return;
    currentInteractKey = key;
    if (!prompt) {
      interactBtn.classList.add('hidden');
      return;
    }
    interactLabelEl.textContent = prompt.label || 'Talk';
    interactSubEl.textContent = prompt.sub || '';
    interactBtn.classList.remove('hidden');
  }

  // Death / Respawn modal
  const deathModal = document.createElement('div');
  deathModal.className = 'modal-backdrop hidden';
  deathModal.innerHTML = `
    <div class="modal-panel" style="width:min(330px,90vw);text-align:center">
      <h2 style="color:#ff7272;font-family:Georgia,serif">FALLEN IN BATTLE</h2>
      <p style="font-size:13px;color:#d6e2f5;margin:6px 0 12px">The celestial light calls you back to the Fountain of Heaven.</p>
      <button class="pause-btn primary" data-act="respawn" type="button" style="justify-content:center">Respawn at Fountain</button>
    </div>
  `;
  container.appendChild(deathModal);
  deathModal.querySelector('[data-act="respawn"]').addEventListener('click', () => {
    deathModal.classList.add('hidden');
    callbacks.onRespawn?.();
    notifyModalState();
  });

  let hurtTimer = 0;
  function triggerHurtFlash() {
    hurtEl.classList.remove('hidden');
    clearTimeout(hurtTimer);
    hurtTimer = setTimeout(() => hurtEl.classList.add('hidden'), 260);
  }
  function triggerFallFlash() {
    fallEl.classList.remove('hidden');
    setTimeout(() => fallEl.classList.add('hidden'), 1200);
  }
  function setBoss(boss) {
    if (!boss) {
      bossBar.classList.add('hidden');
      return;
    }
    bossBar.classList.remove('hidden');
    bossName.textContent = boss.name;
    bossHpTxt.textContent = `${Math.ceil(boss.hp)} / ${boss.maxHp}`;
    bossFill.style.width = `${Math.max(0, Math.round((boss.hp / boss.maxHp) * 100))}%`;
  }
  function setSkillCooldowns(c1, c2) {
    skill1Btn.classList.toggle('cooling', c1 > 0);
    skill2Btn.classList.toggle('cooling', c2 > 0);
    cd1El.textContent = c1 > 0 ? c1.toFixed(1) : '';
    cd2El.textContent = c2 > 0 ? c2.toFixed(1) : '';
  }
  function setDashState(unlocked, cd = 0) {
    dashBtn.classList.toggle('hidden', !unlocked);
    dashBtn.classList.toggle('cooling', cd > 0);
    cdDashEl.textContent = cd > 0 ? cd.toFixed(1) : '';
  }
  function showDeath() {
    closeBag();
    closePause();
    deathModal.classList.remove('hidden');
    notifyModalState();
  }

  return {
    setVisible(v) {
      root.classList.toggle('hidden', !v);
      if (!v) setInteractPrompt(null);
    },
    setInteractPrompt,
    setBoss,
    setSkillCooldowns,
    setDashState,
    triggerHurtFlash,
    triggerFallFlash,
    showDeath,
    openBag,
    closeBag,
    openPause,
    closePause,
    showToast,
    syncState,
    drawMinimap
  };
}
