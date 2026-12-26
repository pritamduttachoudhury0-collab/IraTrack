// WebAudio SFX — decoded once, replayed cheaply.
let ctx = null;
const cache = new Map();

export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { /* no audio */ }
}

export async function playPickup(url) {
  if (!ctx) return;
  try {
    let buf = cache.get(url);
    if (!buf) {
      const ab = await fetch(url).then((r) => r.arrayBuffer());
      buf = await ctx.decodeAudioData(ab);
      cache.set(url, buf);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start();
  } catch { /* sfx are optional */ }
}
