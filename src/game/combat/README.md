# src/game/combat/ — scaffold

Reserved for the RPG combat system. Suggested layout:

```
combat/
  system.js     turn/real-time combat loop
  skills.js     skill definitions + effects
  enemies.js    enemy archetypes, aggro, loot
  damage.js     damage formulas, crits, resistances
```

Import from realms (`src/game/world/`), keep it engine-agnostic:
combat code should never touch the DOM or the renderer directly —
take entities in, return events out (`onHit`, `onDefeat`), let the realm render them.
