import { createHud } from './ui/hud.js';
import { unlockAudio } from './audio/sfx.js';

const COLORS = ['#5ef0d3', '#8ab4ff', '#ffb454', '#ff6b8a', '#c792ea', '#a8ff78'];

export default async function start(bridge) {
  const hud = createHud(bridge.root);
  hud.hide();

  let highScore = (await bridge.save.get('highScore', 0)) | 0;
  let heroColor = await bridge.save.get('heroColor', COLORS[0]);
  let current = null;

  // ---------- title screen (game-owned, replaces all bridge chrome) ----------
  const title = document.createElement('div');
  Object.assign(title.style, {
    position: 'absolute', inset: '0', zIndex: '20', display: 'flex',
    flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    gap: '18px', background: 'radial-gradient(ellipse at 50% 30%, #0d1730 0%, #070b16 70%)',
    textAlign: 'center', padding: '24px'
  });
  title.innerHTML = `
    <div style="font-size:13px;letter-spacing:.35em;color:#5ef0d3;font-weight:800">3D BRIDGE</div>
    <div style="font-size:clamp(34px,8vw,58px);font-weight:900;letter-spacing:.06em;
      color:#fff;text-shadow:0 0 34px #5ef0d355">ORB RUNNER</div>
    <div class="best" style="font-size:14px;color:#7d8db3;letter-spacing:.14em">BEST — 0</div>
    <div class="swatches" style="display:flex;gap:10px;margin-top:4px"></div>
    <div class="play" style="display:flex;flex-direction:column;gap:10px;margin-top:10px;width:min(300px,80vw)"></div>
    <div class="foot" style="font-size:11.5px;color:#52618a;margin-top:14px;line-height:1.7">
      bridge v2 · saves to this device · token panel at <b style="color:#667599">/?bridge=1</b>
    </div>`;
  bridge.root.appendChild(title);

  const bestEl = title.querySelector('.best');
  const swatchBox = title.querySelector('.swatches');
  const playBox = title.querySelector('.play');

  function renderTitle() {
    bestEl.textContent = 'BEST — ' + highScore;
    swatchBox.innerHTML = '';
    for (const c of COLORS) {
      const b = document.createElement('button');
      Object.assign(b.style, {
        width: '34px', height: '34px', borderRadius: '50%', border: c === heroColor ? '3px solid #fff' : '2px solid #2a3b63',
        background: c, cursor: 'pointer', boxShadow: c === heroColor ? '0 0 14px ' + c : 'none'
      });
      b.onclick = () => { heroColor = c; bridge.save.set('heroColor', c); renderTitle(); };
      swatchBox.appendChild(b);
    }
    playBox.innerHTML = '';
    const mk = (label, fn) => {
      const b = document.createElement('button');
      b.textContent = label;
      Object.assign(b.style, {
        padding: '15px 18px', borderRadius: '12px', border: '1px solid #2a3b63',
        background: label.startsWith('▶') ? '#5ef0d3' : '#16233f',
        color: label.startsWith('▶') ? '#04221c' : '#cfe0ff',
        fontSize: '15px', fontWeight: '800', letterSpacing: '.1em', cursor: 'pointer', fontFamily: 'inherit'
      });
      b.onclick = fn;
      playBox.appendChild(b);
      return b;
    };
    mk('▶  PLAY ARENA', async () => { await enter(() => import('./world/arena.js').then(m => m.createArena(bridge, opts()))); });
    const sky = mk('◈  SKY REALM  ·  lazy chunk', async () => {
      sky.textContent = 'loading realm…';
      sky.disabled = true;
      try { await enter(() => import('./world/sky-realm.js').then(m => m.createSkyRealm(bridge, opts()))); }
      finally { sky.textContent = '◈  SKY REALM  ·  lazy chunk'; sky.disabled = false; }
    });
  }

  function opts() {
    return {
      hud,
      color: heroColor,
      onExit: leave,
      onBest: async (s) => { if (s > highScore) { highScore = s; await bridge.save.set('highScore', s); } }
    };
  }

  async function enter(factory) {
    unlockAudio();
    if (current) { current.dispose(); current = null; }
    title.style.display = 'none';
    hud.show();
    current = await factory();
  }

  function leave() {
    if (current) { current.dispose(); current = null; }
    hud.hide();
    title.style.display = 'flex';
    renderTitle();
  }

  renderTitle();
}
