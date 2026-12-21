import { createSave } from './bridge/save.js';
import { mountTokenPanel } from './bridge/token.js';

const params = new URLSearchParams(location.search);

const bridge = {
  version: '2.0.0',
  root: document.getElementById('root'),
  save: createSave('game:orb-runner'),
  assets: { url: (p) => '/assets/' + String(p).replace(/^\/+/, '') },
  token: null
};

// Bridge chrome lives here, never in the game: summoned only.
const panel = mountTokenPanel();
bridge.token = { open: panel.open, close: panel.close };
window.Bridge = bridge;

if (params.has('bridge')) panel.open();
addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.shiftKey && e.code === 'KeyB') { e.preventDefault(); panel.toggle(); }
});

try {
  const { default: start } = await import('./game/index.js');
  await start(bridge);
  document.getElementById('boot')?.remove();
} catch (err) {
  console.error('[3dbridge] boot failed:', err);
  const boot = document.getElementById('boot');
  if (boot) {
    boot.style.color = '#ff6b8a';
    boot.style.textTransform = 'none';
    boot.innerHTML = '<div style="max-width:80vw;text-align:center;letter-spacing:0;font-weight:600">' +
      'boot failed<br><small style="color:#7d8db3">' + String(err && err.message || err) + '</small></div>';
  }
}
