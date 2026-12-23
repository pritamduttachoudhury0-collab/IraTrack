# 3DBridge Tools — Zero-Dependency Pure-Node `.glb` 2.0 Generator Suite

Drop-in upgrade for **3DBridge** (`IraTrack/scripts/`) that adds **both**:
1. **Option 1 — Multi-View 3D Visual-Hull Carving (`img2glb.mjs --mode carve`)** + **Rotational Lathe (`--mode lathe`)**
2. **Option 2 — Parametric Organic Skeletal-Rigged Character Compiler (`rig2glb.mjs`)**

Zero npm dependencies, zero API keys, zero GPU required. Runs in <1 second in pure Node.js.

## Contents
- `lib/png.mjs` — Pure-Node 8-bit PNG decoder/encoder + alpha/corner flood-fill background masking
- `lib/glb.mjs` — Full glTF 2.0 binary (`.glb`) writer (multi-material PBR, embedded PNG textures, vertex colors, node hierarchies, `skins` / `inverseBindMatrices`, and keyframed `animations`)
- `lib/geom.mjs` — Organic modeling toolkit (`loftRings`, `superellipseRing`, `buildDrapedShell`, `buildHairLock` with parallel-transport frames, `buildLathe`, `buildSoftBlock`, `taubinSmooth`, smooth normals)
- `img2glb.mjs` — Upgraded CLI (`relief`, `extrude`, `voxel`, **`carve`**, **`lathe`**)
- `rig2glb.mjs` — Skeletal-rigged anime/celestial character compiler (`10` bones, `Idle`/`Walk`/`Run`/`Attack` clips, curved draped coats, embedded face & crest PNGs)

## Commands
```bash
# Option 1: Multi-view 3D visual-hull carve (front + side, optional back + top)
node img2glb.mjs --mode carve --front front.png --side side.png --size 48 --smooth 6 --tol 28 --out prop.glb

# Option 1: Rotational lathe prop (fountain | pillar | spire | custom --profile JSON)
node img2glb.mjs --mode lathe --preset fountain --segs 32 --out fountain.glb

# Backward-compatible embossed relief / extrude / voxel
node img2glb.mjs crest.png crest.glb --mode relief --size 128 --height 0.28

# Option 2: Skeletal-rigged .glb characters (with embedded face & back crest PNGs)
node rig2glb.mjs --hero male   --face face_male.png   --crest hero_back_crest.png --out kael.glb
node rig2glb.mjs --hero female --face face_female.png --crest hero_back_crest.png --out lyra.glb
```

## Generated Outputs (tested in ELYSIUM)
- `public/models/kael.glb` — 9,571 verts / 13,700 tris / 10 bones / 4 anims
- `public/models/lyra.glb` — 8,669 verts / 12,232 tris / 10 bones / 4 anims
- `public/models/celestial_chalice.glb` — 13,387 verts / 27,140 tris (carved from 2 PNGs)
