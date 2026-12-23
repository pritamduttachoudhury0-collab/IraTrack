# ELYSIUM: THE FALL OF HEAVEN — Phase 2 Technical Report

**Scope:** Mobile Controls, Multi-Touch Input, Third-Person Camera, Small Inventory with Collectibles, Pause Menu, and Mobile Responsiveness.  
**Preserved:** All Phase 1 characters (`Kael`, `Lyra`), Heaven Beautiful/Destroyed dual-state city, NPCs, GLB assets, and `docs/ART_BIBLE.md` visual direction.

---

## 1. Root Cause of Multi-Touch & Orientation Issues

1. **Single-Pointer Camera Collision (Fixed):** The original camera drag tracked a single boolean `dragging` flag without storing `pointerId`. On mobile touchscreens, touching the left movement joystick and then touching/dragging the right camera caused pointer events to interfere, cancel, or lose track of which finger owned which control.
2. **Browser Gesture / Pinch-Zoom Interference (Fixed):** Without `touch-action: none`, `overscroll-behavior: none`, `user-scalable=no`, and non-passive multi-touch `touchstart`/`touchmove` handlers, placing two fingers on screen triggered native browser pinch-zoom or viewport panning.
3. **Orientation & Viewport Shifting (Fixed):** Fixed `vh` sizing and unguarded portrait rotation allowed accidental upright rotation or browser URL-bar shifts to clip/misalign the HUD.
4. **Modal Input Bleed (Fixed):** Opening Inventory or Pause previously did not block joystick/camera input or force-release held pointers.

---

## 2. Implemented Features

### Multi-Touch Controls (`src/world/playerController.js`, `src/ui/hud.js`)
- **Left Thumb — Analog 360° Movement Joystick:** Independent `joyId` tracking with `setPointerCapture` / `releasePointerCapture` / `lostpointercapture`. Slight pull = walk; outer boundary (`>= 0.72`) = run. Stops propagation and resets safely on `pointercancel`, `blur`, `visibilitychange`, or modal open.
- **Right Thumb — Independent Camera Rotation:** Dedicated `camPointerId` tracking on the canvas. Touch/pen inputs in the left `40%` of the viewport are ignored so the joystick side never hijacks the camera.
- **Simultaneous Input:** Both pointers run independently so the player can run forward or diagonally while rotating the camera horizontally and vertically, and release either finger without affecting the other.
- **Action Buttons:** Dedicated **Jump** button (`Space`), **Attack** button (`F`), **Run** toggle, **Bag** button (`B`/`I`), and contextual **Talk / Collect** button (`E`) that appears only when near an NPC or collectible pickup. **Attack** no longer triggers NPC dialogue.
- **Gesture & Orientation Lock:** Viewport lock (`minimum-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover`), `100dvh` fixed layout, `env(safe-area-inset-*)` HUD anchoring, non-passive multi-touch pinch blockers, `manifest.webmanifest` (`display: "fullscreen"`, `orientation: "landscape"`), `screen.orientation.lock('landscape')` when supported inside fullscreen, and a **Rotate to Landscape** overlay guard whenever upright.

### Third-Person Camera (`src/world/playerController.js`)
- Smooth character follow (`camDist: 5.9 m`), clamped vertical pitch (`0.05`–`0.72 rad`), ground clearance floor (`y >= 0.75`).
- Exact horizontal **ray–cylinder anti-clipping pull-in** against world colliders (Citadel, Fountain, Side Arches, Trees) to prevent the camera entering structures.
- Adjustable **Camera Sensitivity** (`0.4×`–`2.0×`) and **Invert Vertical Camera** toggle, persisted in `elysium_save_v1`.

### Bag Inventory & Collectibles (`src/core/inventory.js`, `src/world/pickups.js`, `src/ui/hud.js`)
- Blue-and-gold celestial Inventory panel matching `docs/ART_BIBLE.md` and the mockup HUD.
- Shows **character portrait**, **character name**, **capacity (`X / 12`)**, **4×3 slot grid** with empty slots, icons, quantities, selected-item details, and **Use** button for consumables.
- Categories: **Bag (All)**, **Materials**, **Quest**, and **Artefacts**.
- **In-World Collectibles (3):** `Sky Crystal` (`Materials`, west plaza), `Starlight Shard` (`Materials`, east plaza), and `Sunlit Astrolabe Relic` (`Artefacts`, behind the fountain), plus `Guard Orders` (`Quest`, from talking to the Royal Guard). Pickups appear as dots on the minimap, auto-collect within `1.6 m` or prompt **Collect** within `3.2 m`, and persist in `localStorage`.

### Pause Menu & Audio (`src/ui/hud.js`, `src/core/audio.js`)
- Sub-views: **Resume**, **Settings** (Camera Sensitivity, Invert Y, Fullscreen), **Controls** (touch + keyboard guide), **Audio Settings** (Master Volume, SFX toggle, Ambient Music toggle), **Heaven State Toggle** (Phase 1 Beautiful/Destroyed preview), and **Return to Main Menu**.
- Lightweight zero-asset Web Audio synth plays subtle celestial chimes for pickups, talking, jump lift, sword swing, UI taps, and an ambient pad.
- Blocks all gameplay movement/camera input while Pause or Inventory is open.

---

## 3. Verification Scope & Distinction

- **Automated / Simulated Testing (Playwright Chromium with touch emulation & SwiftShader WebGL):**
  - Verifies simultaneous two-finger movement + camera rotation, diagonal movement + rotation, independent release of either finger, anti-clipping distance pull-in, Jump, contextual Talk/Collect, Inventory open/close + category tabs + collecting world items, Pause Menu views + input blocking + settings persistence, multiple Android landscape viewports (`915×412`, `844×390`, `667×375`), portrait guard (`390×844`), gesture/viewport meta locks, and zero JS console/page errors.
- **Physical-Device Testing Status:** Not yet performed on a physical Android handset or iOS Safari device. Synthetic `PointerEvent` emulation verifies application-level tracking and layout, but real hardware testing is still recommended to confirm OEM touch-controller palm rejection, fullscreen orientation lock behavior, and mobile GPU frame pacing.

---

## 4. Remaining Known Issues / Deferred Items
- `screen.orientation.lock('landscape')` is blocked by iOS Safari and non-fullscreen browser tabs; the portrait **Rotate to Landscape** overlay handles those cases cleanly.
- Physical Android device QA remains pending after deployment.
- Minor Phase 1 visual polish deferred: Lyra back crest metallic sheen adjustment and unused `celestial_chalice.glb` geometry refinement.
