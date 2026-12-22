# public/assets — binary asset home

Everything here is served verbatim at `/assets/**`.

```
models/    .glb / .gltf  characters, capes, castles, vehicles, bosses
textures/  .png / .jpg / .ktx2  skins, skyboxes, UI art
audio/     .wav / .mp3 / .ogg  music, SFX, ambience
```

Rules for agents:

- **Never inline binaries into a push** — commit the file here and load it with
  `bridge.assets.url('models/hero.glb')` + `GLTFLoader`.
- Small files: commit directly via the GitHub Contents API (base64).
  Large files (>50 MB): Git LFS or Supabase Storage (keep the URL in a small JSON next to it).
- `scripts/gen-assets.mjs` regenerates the demo set (`--force` to overwrite);
  committed copies win — the generator only fills gaps.
- Mint models from any PNG: `node scripts/img2glb.mjs in.png models/out.glb --mode relief|extrude|voxel` (zero deps).
- Keep total repo weight sane: compress textures (KTX2/WebP), prefer Draco/meshopt for .glb.
