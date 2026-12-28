---
name: add-building
description: Add a building type to Winkelhag, or rework an existing one. Use when a new house, workshop, landmark or farm building should appear in the menu, or when a building gets new variants, looks wrong, or does not react to its neighbors.
---

# Add a building

A building is a **plan**: a pure function `(it, ctx) => G` that turns an item from the save file into geometry. The world calls it again whenever the item, its neighbors or the ground change. Same input, same building, always.

Player texts and comments in the code are German, documentation is English.

## Steps

### 1. Pick the area and a model to follow

Read the header of `src/extra.js`: it lists every hook an area can provide. Then find the existing building closest in size and shape and read its whole plan.

| Area | Menu group | Good model |
|---|---|---|
| `src/kapelle.js` | `bes` Landmarks | `kapelle`: door to the path, variants, light |
| `src/werk.js` | `werk` Crafts | `wagner` (simple), `wmuehle` (reacts to water, moving wheel) |
| `src/hof.js` | `hof` Farm | `backhaus` (small), `kelter` |
| `src/umland.js` | varies | `wacht` (round footprint), `zoll` (light version) |
| `src/gilde.js` | `werk`, `leben` Town life | `baecker` (moving parts, workers, light version) |
| `src/weite.js` | `hof`, `hafen` Harbor | `raeucherei` (reacts to the shore), `almhaus` (digs into a slope) |

A new area is one file exporting such an object, added to `EXTRA` in `src/extra.js`.

Done when you can name the area, the model, and what makes the new building recognizable from far away (its silhouette).

### 2. Write the plan

Build the silhouette first (footprint, walls, roof), register it (step 3), look at it (step 5), then add detail. Use shared parts so the building matches the village: `src/rathaus-teile.js` for whole storeys, roofs and the light version, `src/parts.js` for single walls, windows and doors, `src/werk-teile.js` for yards and goods, `src/gilde-teile.js` for people at work and embers, `src/harbor-parts.js` for jetties.

Import three.js from `../vendor/three.webgpu.js`: plans also run in a worker, which knows no import map.

Done when every rule under [Rules for plans](#rules-for-plans) holds.

### 3. Register it

- [ ] `build`, `names`, `menu` (with `bild`), `hoch` in the area object
- [ ] `panel`: one row of chips per variant the player may choose, first chip `[null, 'Zufall']`
- [ ] `FOOT` for a building, or `KLEIN` for an ornament (both in `src/util.js`). Without one of them, neighbors build through it
- [ ] `MIN` in `src/main.js` if the building needs more than 2.6 m to look right. The largest size is 22 m, round ones go from a radius of 1.2 to 4.5
- [ ] `FELD` (`feld` and `hausplatz` from `src/werk-teile.js`) if there is a yard, so the scaffolding surrounds the house only
- [ ] `offen` in the area object if people may walk across the plot
- [ ] At least two conversions of its own in `LISTE` in `src/umbau-art-liste.js`, the card with the building's name in the detail mode. Take modules from `src/umbau-art-wand.js`, `-dach.js` and `-hof.js`, choose what only this trade or building would have, and let the kinds differ in shape. `node tools/test.mjs conversions` fails while a type has fewer than two, see "Conversions of a building type" in `docs/TECHNICAL.md`
- [ ] Nothing for the eraser as long as the building uses the shared material: it is marked, crumbles in its own colors and resists by the size of its footprint. An item with its own moving meshes outside `W.M` needs a look at `bauten` in `src/radierer.js`
- [ ] English for every new text in `src/en.js`. Search for the German text first, many exist already
- [ ] The building in the README or `docs/TECHNICAL.md` if they list its area
- [ ] Optional: `src/gen.js` and `src/weiler.js`, so random villages use it. This changes what existing map codes produce, so ask the user first

Done when every box is ticked or deliberately skipped, and you can say why.

### 4. Let it react to its neighbors

Required for every building. A player who puts two of them side by side, or one beside a house, should see that they belong together.

| Neighbor | What to do |
|---|---|
| Same or related type | A rule in `verbund`, see below |
| Houses | List `'house'` in `mit` if a link suits, otherwise make sure picture `6-neighbors` shows nothing sticking out |
| Its trade and its surroundings | Goods, walls, gardens, paths: add the type to `von` or `zu` of a rule in `src/verbund-nachbar.js`, or a line in `FLUSS` in `src/verbund-waren.js` |
| Paths | Door, stairs and yard turn to `ctx.nearPath`. A link leaves paths open (`v.W.pathNear`) |
| Town walls | An honest footprint is enough: the wall ends at it, see below. Links never cross a wall |

`verbund: { type: rule }` in the area object describes what appears between two near buildings. It follows from their position alone, is not saved, and vanishes when one is pulled away. The header of `src/verbund.js` lists all fields. In short:

- `mit`: partner types, `weite`: largest gap in meters, `max`: links per building
- `plan(v)` decides cheaply and returns `{ weg, breit, hoch, an }`, or `null` if it does not work here. The world then rejects links through buildings, walls, trees and other links
- `bau(g, v, L)` builds it in world coordinates, with `v.R(stream)` for randomness and `v.frei(x, z, m)` before anything touches the ground
- Rules that come later (`rang`) only take what is left, and the preview follows from the plan. Details per kind of link: "Connections between buildings" in `docs/TECHNICAL.md`
- `an: [note, note]` arrives in the two plans as `ctx.verbund`, so a building can open its railing where a bridge docks. Export the docking places as a function of `(it, ctx)`, like `baumLage` in `src/waldhaus.js`

Reuse a rule from `src/verbund-boden.js` or `src/verbund-baum.js` where one fits: bridge, footbridge, covered passage, cloister, fence with gate, bunting, flower band, lantern path. Add the type to its list in `src/verbund-regeln.js`. If the building should stay alone, write `false` there with the reason.

A town wall works with the outline in `FOOT` (`w` and `d`, or `r`) and the height:

- Bring the walls to within about 0.5 m of the footprint where you can. A yard may be larger: `src/fort-hof.js` then builds a low wall from the end tower to the first house wall it finds in the plan. It counts as a wall from about 1.4 m width and 2.3 m height, so tents and posts do not
- Ask `ctx.hit(x, y, z)` before every window, door and bay. It knows houses, town walls and the wall walk
- Build from small parts: only parts below about 1.1 m radius are removed where they would stick into the wall
- By default the wall ends in a tower in front of the building. For a door from the wall walk into the building, add its wall height to `wandhoehe` in `src/fort-verbund.js` and allow it in `schnitte`
- Before you name a new field, search all types for it: walls, quays and links share short names such as `an`

Done when pictures `11-wall` and `11-wall-back` show the town wall meeting the building cleanly, and picture `10-connections` shows a link that suits the building at every distance where it says yes, or the type is `false` on purpose.

### 5. Check it in the game

```
node tools/building.mjs '{"t":"kapelle","w":5,"d":7,"h":2}'
```

Takes one to two minutes, longer with `--webgl`, and uses its own browser profile, so the player's maps are safe. Add `--webgl` for the fallback renderer, `--out` for the picture folder. Two can run at the same time. Let it finish by itself: a browser killed from outside looks like a crash of the game.

It checks determinism, numbers, registration, translations and the building site, and takes twelve pictures. **Look at every picture:**

| Picture | Look for |
|---|---|
| `1-variants` | Eight seeds: clearly different buildings, all recognizable as the same type |
| `2-front`, `3-back` | No gaps, no floating parts, no flicker where surfaces overlap, a back worth looking at |
| `4-night` | Lit windows, lamps where there are lanterns |
| `5-far` | Silhouette still readable |
| `6-neighbors` | Door to the path, nothing sticking into the houses beside it, foundation closed on the slope and at the water |
| `7-site-early`, `8-site-late` | Scaffolding fits around the building, parts appear bottom to top |
| `9-panel` | English labels, sensible choices |
| `10-connections` | Links between two of the same at 2, 5 and 8 m and beside a house: they end at the walls, nothing floats or cuts through |
| `11-wall`, `11-wall-back` | In the line of a town wall, leaning on it inside and outside: no gap, nothing sticking through |

Done when the script prints `PASSED` for WebGPU and `--webgl`, for the smallest and the largest size the player can drag, and you have found nothing to fix in the pictures.

## Rules for plans

### Randomness

- Every random choice comes from `rng(it.seed, area number, stream)`. Give each feature its own stream, like `R(42)` in `src/kapelle.js`. Then a new detail leaves all other choices, and every existing building, as they were.
- A player choice replaces the random one: `it.form ?? R(3).p([...])`.

### Saved maps

Items are the save format. `t` and field names stay forever. A new field is optional, and a missing one means "random", so old maps load unchanged.

### Ground and neighbors

- Origin is `new Frame(it.x, ctx.y0, it.z, it.rot || 0)`. `ctx.y0` is the floor level, above the highest ground most of the time. Take walls or a base down to `ctx.ymin`, use `ctx.h(x, z)` for single posts and steps.
- `ctx.nearPath(x, z)` gives the closest path for the door. Both `ctx.nearPath` and lists such as `ctx.bs` can be empty: the menu picture is built with `freeCtx` from `src/world.js`.
- Before placing barrels, fences and other small things outside the footprint, ask `ctx.free(x, z)`.
- `ctx.wet` says that there is water beside the building.

### What the plan reports in `g.out`

All positions are in world coordinates.

- `top`: height of the highest point, required
- `door`: a point just in front of the door. Villagers use it
- `lamps`: `[x, z, radius, y]`, `smoke`: `[x, y, z]`, `fire`: `[x, y, z, 0]`
- `anim`: moving parts with their own mesh, for example `{ k: 'teil', g, p, r, f }`. Buildings that have them are built on the main thread instead of the worker, so keep the plan light
- When `ctx.pic` is set, the menu picture is made: put moving parts into the building itself, or they are missing there

### Fields the side panel adds by itself

Every type in `FOOT` gets chips for roof (`it.roof`), roof color (`it.rc`) and plaster color (`it.wc`), both colors counted from 1. The plan honors them, or you add the type to the exceptions beside `FOOT[b]` in `src/main.js`. The height handle changes `it.h` (floors) unless the type is in `flach`.

### Surfaces

- The shader tints everything up to 0.75 m above the ground mossy brown. Brighten light paving first, like `hellauf` in `src/gilde-teile.js`.
- Keep surfaces that lie above each other at least 5 cm apart, otherwise they flicker from afar.
- A yard on a 22 m plot needs something to look at, like the planted beds in `fuelle` in `src/gilde-teile.js`.

### Weight

| | Triangles | Time per plan |
|---|---|---|
| Small (dovecote, bakehouse) | 5,000 to 10,000 | up to 10 ms |
| Normal (chapel, workshop) | 14,000 to 25,000 | 15 to 25 ms |
| Large (town hall, granary) | 28,000 to 40,000 | 30 to 50 ms |

A plan runs in one go and delays that frame, so spend triangles where the player looks. From about 25,000 on, add the type to `LEICHT` and leave out detail when `ctx.lo` is set; `Spar` in `src/umland-spar.js` does much of this. New materials are drawn once while loading, see "Graphics" in `docs/TECHNICAL.md`.

### Import order

Areas are loaded in a circle with `src/site.js` and `src/world.js`. Read tables from `src/extra.js` inside functions, never while a file loads: in the worker they may not exist yet, and the game then builds everything on the main thread without a visible error. Take shared tables (`FOOT`, `KLEIN`, `LEICHT`, `FELD`) from `src/util.js`.
