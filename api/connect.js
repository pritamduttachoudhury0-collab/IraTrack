const crypto = require('crypto');

function safeEqual(a, b) {
  const ba = Buffer.from(String(a), 'utf8');
  const bb = Buffer.from(String(b), 'utf8');
  if (ba.length !== bb.length || ba.length === 0) return false;
  return crypto.timingSafeEqual(ba, bb);
}

module.exports = (req, res) => {
  const origin = `https://${req.headers.host}`;
  const token = (req.query && req.query.token) || '';
  const expected = process.env.BRIDGE_TOKEN || '';
  const registered = expected.length > 0;
  const bound = registered && token.length > 0 && safeEqual(token, expected);

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (registered && !bound) {
    res.statusCode = 401;
    return res.end(JSON.stringify({ tool: '3DBridge', error: 'invalid_token' }));
  }

  res.statusCode = 200;
  res.end(JSON.stringify({
    tool: '3DBridge',
    version: 2,
    registered,
    token_bound: bound,
    viewer: origin + '/',
    repo: {
      provider: 'github',
      org: 'pritamduttachoudhury0-collab',
      name: '3D-Bridge-',
      branch: 'main',
      repoId: '1505278017'
    },
    build: {
      tool: 'vite',
      install: 'npm install',
      command: 'npm run build',
      output: 'dist',
      note: 'prebuild runs scripts/gen-assets.mjs (idempotent binary asset generator)'
    },
    layout: {
      entry: 'src/main.js dynamically imports src/game/index.js (default export: async (bridge) => {})',
      game: 'src/game/** — hero/, world/, ui/, audio/, combat/, vehicles/ (one folder per system)',
      shell: 'src/bridge/** (save, token panel), src/input/** (shared controls)',
      assets: 'public/assets/{models,textures,audio} served at /assets/**',
      functions: 'api/*.js (Vercel serverless)'
    },
    push: {
      method: 'github_git',
      steps: [
        'Push ONLY the changed files to branch main (GitHub Contents API with a token, or git push).',
        'Vercel builds automatically if createDeployments is enabled; otherwise call create_deployment with git_source {type:"github", ref:"main", repoId:"1505278017"}.',
        'Commit binary assets (.glb/.png/.wav) directly under public/assets/ — never inline them.',
        'Mint models from images: node scripts/img2glb.mjs art.png public/assets/models/x.glb --mode relief|extrude|voxel, then commit the .glb.',
        'Lazy realms: dynamic import() from src/game/index.js so each realm becomes its own chunk.'
      ]
    },
    save: {
      api: 'bridge.save.get/set/remove — async, JSON-serialized, localStorage-backed, namespaced 3dbridge:*',
      swap: 'keep signatures; replace body with Supabase client for cloud saves'
    },
    modelGen: {
      script: 'scripts/img2glb.mjs — zero-dependency image → GLB (node scripts/img2glb.mjs <in.png> <out.glb>)',
      modes: {
        relief: 'smooth luminance heightfield — terrain, plaques, medallions (default)',
        extrude: 'flat silhouette slab — alpha cutout or --threshold luminance — logos, icons',
        voxel: 'quantized stepped columns (--steps N) — blocky pixel-art look'
      },
      options: '--size N grid resolution (default 128), --height H relief depth (default 0.28), --threshold T (default 0.5), --steps N (default 6)',
      input: '8-bit non-interlaced PNG; convert other formats first: magick in.jpg out.png',
      output: 'GLB with per-vertex colors — load with GLTFLoader from bridge.assets.url("models/<name>.glb")'
    },
    tokenPanel: 'open /?bridge=1 or press Ctrl+Shift+B',
    contract: {
      entry: 'src/game/index.js default export receives bridge {version, root, save, assets, token}',
      realm: 'each realm owns canvas+renderer and returns {dispose()}; load lazily via import()'
    },
    ...(registered ? {} : {
      register: {
        steps: [
          'create_env_var: project_id=3dbridge, key=BRIDGE_TOKEN, value=<the token from the message>, target=[production,preview], type=plain',
          'create_deployment: redeploy so the env var applies (env changes need a new deployment)'
        ]
      }
    })
  }));
};
