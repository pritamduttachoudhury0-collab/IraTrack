# ELYSIUM: THE FALL OF HEAVEN — Art Bible & Permanent Visual Standards

**Primary Visual Authority:** Supplied 4-panel reference image (`Character Selection` · `Heaven Beautiful` · `Heaven Destroyed` · `Third-Person Mobile RPG HUD`).  
Every character, NPC, monster king, boss, building, weapon, terrain surface, VFX, portal, crystal, and UI screen in every future phase MUST follow these exact measurable rules.

---

## 1. Visual Pillar
- **Style:** Stylized 3D fantasy RPG — **Roblox-inspired chunky bevelled proportions** fused with **cute anime-inspired painted faces** and **rich sunlit fantasy PBR surfaces**.
- **Forbidden:** Photorealistic humans, realistic gore/grime, flat untextured plastic primitives, inconsistent cartoon outlines, or unrelated dark-fantasy geometry.

## 2. Character Proportion Standards (Meters, `-Z` Forward)
| Class | Total Height | Head Width × Height | Torso | Limbs | Notes |
|---|---|---|---|---|---|
| **Male Player (`Kael`)** | `1.92 m` | `0.62 × 0.56 m` (chibi-heroic `~1:3.4`) | `0.66 × 0.62 m` | Chunky bevelled cylinders/boxes (`0.22 m` wide) | Fixed messy spiky espresso-black hair, white-navy-gold longcoat with golden 8-point back star crest |
| **Female Player (`Lyra`)** | `1.84 m` | `0.60 × 0.54 m` (`~1:3.4`) | `0.58 × 0.58 m` | Slender-chunky bevelled limbs (`0.19 m` wide) | Fixed long flowing dark brown hair + soft bangs, white-gold dress with royal-blue gem & split longcoat skirt |
| **NPC Villagers / Guards** | `1.82–1.96 m` | Same ratio (`0.58–0.62 m`) | Same ratio | Same bevelled construction | Identical painted `512×512` anime eyes/brows/blush style |
| **Seven Monster Kings / Bosses** | `3.2–6.5 m` | Scaled stylized proportions | Chunky armored silhouettes | Distinct corrupted glow accents | Must share the exact bevelled shading & PBR brushwork language |

## 3. Master Color Palette
### Celestial Heaven (Beautiful State)
- **Ivory Marble:** `#f5f1e6` (primary architecture), `#e9e2d2` (plaza tiles)
- **Celestial Gold:** `#e2b955` (trim/rings), `#c89a36` (shadowed gold), `#ffe79e` (emissive highlight)
- **Royal Sapphire:** `#1d4da8` (banners/UI buttons), `#2b69c8` (spires), `#10244a` (UI glass)
- **Heavenly Light:** `#7ce0ff` / `#d6f6ff` (beam & central astrolabe crystal)
- **Meadow & Foliage:** `#5da045` / `#7ec45a` (lush painterly leaf clusters)
- **Sky Zenith → Horizon:** `#2c74d6` → `#9fd4ff` → `#eaf6ff`

### Destroyed Heaven (Corrupted State — SAME Layout!)
- **Charred Stone:** `#382e30` / `#282022` (soot-stained original ivory masonry)
- **Fracture Crimson:** `#c91f28` (beam/orb), `#ff4a2a` (fissures/fires), `#5a0f18` (torn banners)
- **Aged Tarnished Gold:** `#9e7a3a` (surviving metal trim)
- **Ash Sky Zenith → Horizon:** `#21070b` → `#8a1820` → `#d64a2c`

## 4. Material & Texture Budgets (Playgama / HTML5 Mobile Safe)
- **Max Seamless Tile Size:** `512 × 512 px` `.jpg` albedo + Sobel normal map (`*_n.jpg`).
- **Max Character Face / UI Portrait:** `512 × 512 px` procedural CanvasTexture (faces) · `256 × 256 px` `.jpg` (HUD portraits).
- **Lighting Rig:**
  - Beautiful: Hemisphere (`#cce8ff` sky / `#d8c9a8` bounce, `1.15`) + Warm Sun Directional (`#fff4dc`, `1.85`, soft PCF shadows `2048×2048` desktop / `1024×1024` mobile) + gentle sky fog (`#cfe9ff`, `95–260 m`).
  - Destroyed: Hemisphere (`#b0403a` / `#281414`, `0.70`) + Crimson Directional (`#ff7452`, `1.25`) + flickering fire PointLights + crimson haze fog (`#3c1218`, `45–165 m`).
- **Tone Mapping:** `ACESFilmicToneMapping`, exposure `1.04` (Beautiful) / `0.92` (Destroyed).
- **Roughness Ranges:** Ivory marble `0.55–0.72` · Gold trim `0.26–0.36`, `metalness: 0.78` · Roof tiles `0.36` · Foliage `0.85` · Rock `0.88`.

## 5. UI & HUD Design System
- **Panels:** Translucent deep navy `rgba(14, 28, 56, 0.78)` with `1.5–2 px` warm gold border `#e2b955` and soft inner bevel.
- **Buttons:** Royal-blue gradient (`#2d68d8 → #163b8a`) with crisp gold rim (`#f0cc70`) and diamond accent markers.
- **HUD Safe Margins (884×390 mobile landscape & desktop):**
  - Top-Left: Circular hero portrait (`58 px`), `Lv. 1`, red HP bar (`#e24a42`), blue MP bar (`#3b9cf0`), and `! Objective (0/1)` pill beneath.
  - Top-Right: Circular parchment/stone **Minimap** (`92–112 px`) with live facing arrow + circular `||` **Pause** button.
  - Bottom-Left: Translucent circular **Virtual Joystick** (`96–112 px`).
  - Bottom-Right: Compact **Bag** icon button (with item badge), **Run** dash icon, and **Sword Attack** button.

## 6. Global Consistency Contract for Phases 2+
- All 7 realms (*Verdant, Infernal, Frozen, Abyssal, Forgotten, Storm, Corrupted*) may change sky/ground/accent palettes, foliage types, and architecture motifs, **but must keep:**
  - The same bevelled geometry craft & `512px` painterly PBR brushwork.
  - The same hero/NPC head-to-body ratio (`~1:3.4`) and `CanvasTexture` eye/expression style.
  - The same navy-and-gold UI glassmorphism, icons, and third-person camera distance/height.
  - `docs/ART_BIBLE.md` as the single source of truth checked during every visual QA pass.
