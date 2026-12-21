# src/game/vehicles/ — scaffold

Reserved for cars/bikes/mounts. Suggested layout:

```
vehicles/
  registry.js   unlock state (bridge.save) → vehicle list
  controller.js shared driving physics (reuse src/input/touch.js for steering)
  car.js / bike.js / mount.js  per-vehicle tuning + meshes
```

Vehicles are loaded with `import()` on first use (one chunk per vehicle class),
and their meshes/materials go through `public/assets/models/`.
