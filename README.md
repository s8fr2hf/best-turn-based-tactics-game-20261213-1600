# Emberfall Tactics — Ashes of the Vale

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/s8fr2hf/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/s8fr2hf/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A three-chapter turn-based squad tactics game in the browser. Command the five
heroes of the Lantern Company — Warden, Longbow, Embermage, Lancer and
Dawnmender — across a burning vale: hold Ember Ford's bridge, relight the
Ninth Lantern's shrine, and face Malachar, the Ash Warlord, in the ash pits
of Kingsfall.

## How it plays

- **Terrain is the plan.** Forests grant cover and block sight, hills extend
  bow range, rivers funnel everyone onto bridges, ruins break lines of fire,
  and the shrine rewards whoever dares stand on it.
- **Preview every fight.** Click a foe to see hit chance, damage range, crit
  chance, the counterattack coming back, and the terrain reasons behind the
  numbers — before you commit. Misses explain themselves in the log.
- **Five classes, five abilities.** Bulwark guard, Arrow Rain, Fireburst with
  burning, Sweeping Charge knockback, and Renewal healing, all on cooldowns.
- **An enemy that thinks.** The ash-born weigh expected damage, kills, cover
  and exposure, focus your healer and captain, mend their own wounded, and
  blast clustered heroes. Press **T** to see their whole threat zone.
- **A campaign with stakes.** XP and levels, a squad upgrade chosen between
  chapters, permadeath for the fallen, and defeat if Captain Warden falls.
  Objectives escalate: rout, seize-or-rout, defeat the boss.
- **Mouse and keyboard.** Tab cycles heroes, arrows/WASD move the cursor,
  Enter confirms, Esc cancels, E ends the turn, G guards, U undoes a move.
  Seeded battles (`?seed=`) replay identically; synthesized WebAudio sound
  with a mute toggle; no network requests, no external assets.

## Run it

```sh
node serve.ts          # then open http://localhost:8080/
```

Or serve the `game/` directory with any static HTTP server and open
`game/index.html`. Node 22+ for `serve.ts` and for the hand-in program:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html`, `game/style.css` — page and lantern-lit styling
- `game/src/maps.js` — terrain rules and the three battlefields
- `game/src/units.js` — classes, abilities, XP and upgrades
- `game/src/pathfinding.js` — Dijkstra movement, range rings, line of sight, threat zone
- `game/src/combat.js` — strike profiles, previews, knockback, area effects
- `game/src/ai.js` — the enemy general's tile-and-target evaluation
- `game/src/render.js` — canvas terrain, class silhouettes, overlays, effects
- `game/src/hud.js` — turn order, unit card, preview panel, overlays
- `game/src/input.js`, `game/src/audio.js`, `game/src/rng.js`, `game/src/shots.js`
- `game/src/main.js` — game state, turn flow, chapter campaign
- `main.ts` — copies `game/` and `screenshots/` to the output and writes the dossier
- `screenshots/` — real renders of the game (`?shot=cover|title|boss|victory&seed=7`)

## License

MIT — see [LICENSE](LICENSE).
