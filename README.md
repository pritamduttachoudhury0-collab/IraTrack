# 3DBridge — v2 contract

Playable 3D games, pushed by an Arena agent, hosted on Vercel + GitHub.

**Live:** https://3dbridge.vercel.app
**Repo:** `pritamduttachoudhury0-collab/3D-Bridge-` (branch `main`)
**Token panel:** open `/?bridge=1` or press `Ctrl+Shift+B`

## Layout

```
index.html              thin boot (no game chrome)
vite.config.mjs         Vite build + local /api/connect preview
vercel.json             buildCommand/outputDirectory (matches project settings)
api/connect.js          serverless: token gate + push manifest
scripts/gen-assets.mjs  prebuild: generates binary demo assets (idempotent)
public/assets/          binary assets: models/ textures/ audio/ → served at /assets/**
src/
  main.js               boot: root, save, token panel, dynamic-imports the game
  bridge/
    save.js             async localStorage save API (Supabase-swappable)
    token.js            token panel (summoned, never baked into the game)
  input/touch.js        shared controls: WASD+pointerlock (desktop), stick+drag (phone)
  game/
    index.js            game entry: title screen, realm router, save/load
    ui/hud.js           game-owned HUD (score/toast/hint)
    hero/player.js      player mesh + camera + movement
    world/arena.js      realm 1: Orb Runner
    world/sky-realm.js  realm 2: lazily imported (code-split chunk)
    audio/sfx.js        WebAudio pickups
    combat/ vehicles/   scaffolds for the big project
```

## Game contract

`src/game/index.js` default-exports:

```js
export default async function start(bridge) { ... }
```

`bridge` = `{ version, root, save, assets, token }`

- `bridge.root` — fullscreen DOM element; the game owns everything inside it
- `bridge.save` — `await save.get(key, fallback)` / `await save.set(key, value)` / `await save.remove(key)`
  (JSON, namespaced `3dbridge:*`, localStorage today; swap the body for Supabase later — signatures stay async)
- `bridge.assets.url('models/hero.glb')` → `/assets/models/hero.glb`
- `bridge.token.open()` — programmatic access to the bridge token panel

Realm pattern (lazy loading):

```js
const { createSkyRealm } = await import('./world/sky-realm.js'); // own chunk
const realm = await createSkyRealm(bridge, { hud, onExit });
// later: realm.dispose();
```

Every realm owns its canvas/renderer and must implement `dispose()`.

## Pushing (agents)

1. Change files under the repo (only the ones that changed).
2. Push to `main` (GitHub Contents API with a token, or git).
3. Vercel builds: `npm install` → `npm run build` (= `prebuild` generates assets, then `vite build`) → serves `dist/`.
   If auto-deploy is off (`gitProviderOptions.createDeployments: disabled`), trigger with
   `create_deployment` + `git_source {type:"github", ref:"main", repoId:"1505278017"}`.
4. `GET /api/connect?token=<BRIDGE_TOKEN>` returns this manifest; wrong/missing token → 401 once a token is bound.

Binary assets (`.glb`, textures, audio) live in `public/assets/**` and are committed as-is —
or regenerate the demo set with `node scripts/gen-assets.mjs --force`.

## Model generation (image → 3D)

Any PNG becomes a game-ready GLB — zero dependencies, no API keys:

```bash
node scripts/img2glb.mjs art.png public/assets/models/art.glb --mode relief     # smooth heightfield — terrain, plaques
node scripts/img2glb.mjs logo.png public/assets/models/logo.glb --mode extrude  # flat silhouette slab — logos, icons
node scripts/img2glb.mjs sprite.png public/assets/models/blocky.glb --mode voxel --steps 6   # blocky pixel-art
```

- Options: `--size N` grid resolution (default 128), `--height H` relief depth, `--threshold T` extrude cut, `--steps N` voxel levels
- Input: 8-bit non-interlaced PNG (convert first: `magick in.jpg out.png`)
- Output: `.glb` with per-vertex colors → commit to `public/assets/models/`, load with `GLTFLoader` + `bridge.assets.url(...)`
- Proven live: `public/assets/models/dragon-crest.glb` (minted from concept art, floating in the sky realm)

## Auth

- `BRIDGE_TOKEN` is a Vercel env var (production+preview). `/api/connect` timing-safe-compares it.
- If unregistered: response includes `register` steps (set env var + redeploy).
- The token never ships to the browser; the panel only ever holds *your* copy for the connect message.
