---
name: add-detail
description: Add a part to Winkelhag's detail mode, or rework one. Use when the player should be able to put something new on a building, such as a door, dormer, sign, stair, barrel or animal, or when a part gets new kinds, floats, leaves gaps or looks wrong on some walls or roofs.
---

# Add a part to the detail mode

A part is one entry in a catalog. The player puts it on any wall, roof, ridge or spot of ground of any building, so it cannot know what is behind it. Same input, same part, always.

A new material or color for walls, roofs or wood is not a part: see "Surfaces" in `docs/TECHNICAL.md`.

Player texts and comments in the code are German, documentation is English.

## Steps

### 1. Pick the catalog and a model to follow

| Place (`ort`) | File | Good model |
|---|---|---|
| `wand`, doors, windows, stairs, porches | `src/zutat-tuer.js` | `hintertuer` (simple), `aussentreppe` (reaches the ground) |
| `wand`, decoration | `src/zutat-schmuck.js` | `strebe`, `wandmalerei` |
| `dach` | `src/zutat-dach.js` | `giebelgaube` (cuts into the slope), `kamin` (smoke) |
| `first` | `src/zutat-dach.js` | `wetterhahn` (moving part) |
| `boden` | `src/zutat-boden.js` | `kuebel`, `huehner` |
| `boden`, `wand`: things of a trade, knights | `src/zutat-zunft.js`, `src/zutat-leben.js`, `src/zutat-ritter.js` | `brotbrett`, `steinmetz` (person at work), `burgbanner` (coat of arms) |
| seasons, feasts, quiet corners | `src/zutat-mehr.js` | `wintertanne`, `girlande` |

Parts of a trade are written with `eigen('baecker mill', key, …)`: the named types show it in their tab "Passend dazu", all others find it in its group. Every type has at least three. People and animals come from `src/zutat-leute.js`.

Something that changes one type of building itself is a conversion, not a part: see "Conversions of a building type" in `docs/TECHNICAL.md`.

Check that no part covers the idea already: a new kind of an existing part is often the better answer.

Done when you can name the place, the model and three to six kinds that differ in shape, not only in color.

### 2. Write the entry

```js
zutat('kuebel', 'Pflanzkübel', GP, 'boden', [0.9, 1.4], [['Blumen', 'blume'], ['Buchskugel', 'kugel']], (z) => { … }, [0.6, 1.6])
```

Key, name, group, place, `[width, height, lower edge]`, kinds as `[name, value]`, drawing function, smallest and largest size. The lower edge counts from the point the player aims at: `-0.6` for a window held at its middle. The drawing function gets `z`, described above `zutat` in `src/zutat-teile.js`. Always draw for a flat wall: on round towers `zutat` bends the finished part. `z.rund` is the radius there and 0 on straight walls.

Use shared pieces from there first, then `src/zierde-teile.js`, `src/parts.js` and `src/rathaus-teile.js`, so the part matches the village.

Done when every rule under [Rules for parts](#rules-for-parts) holds.

### 3. Add the English texts

Name, group and every kind in `src/en.js`. Search for the German text first: if it exists with another meaning, choose another German word.

Done when `node tools/details.mjs <key> --check` reports no missing English.

### 4. Look at it

```
node tools/details.mjs kuebel --night
```

Takes one key, several with commas, or a place. Without a name it does all parts. `--night` takes the pictures by night, `--check` skips them, `--out` sets the picture folder.

Then put it on real buildings in the game: half-timbered, stone, a round tower, thatch, a steep roof and a slope, low and high on the wall, at the smallest and the largest size.

| Look for | Usual cause |
|---|---|
| Gap between part and wall | Frame does not reach 10 to 15 cm into the wall. Round walls curve away at the sides |
| Part floats or is buried on a slope | Feet use 0 instead of `z.h(x, z)` |
| Stairs or a slab under an upstairs door | `z.tief` not checked, use `tuerort` and `stufen` |
| Dormer shows on the other side of the roof | Last argument of `zutat`, the height above the slope, is missing |
| Dark lantern at night | No `lampe` or `hlaterne` |
| Flicker from afar | Surfaces closer than 5 cm above each other |

Done when the script prints `PASSED` and you have found nothing to fix in the pictures, by day and by night.

## Rules for parts

- **Saved maps** store the key and the number of the kind. Never rename or remove a key or reorder kinds. New kinds go to the end.
- **Randomness** comes from `z.r`, or from `z.R(n)` for a feature added later, so existing parts stay as they were.
- **Colors** come from `z.S`, the colors of the building: `tc` timber, `wc` wood, `sc` stone, `lt` light stone, `pc` plaster, `pt` paint, `k2` and `c2` roof kind and color. Missing ones are filled in.
- **Size** is applied by `zutat`. Draw at size 1, and do not use the size yourself.
- **Moving parts**: `schwing` for things that hang and sway, `regt` for things with their own mesh. `z.still` asks for a version without motion, `regt` handles it.
- **Weight**: 100 to 1,500 triangles and less than 2 ms. The script lists heavier parts and fails above 3,800 triangles or 4 ms. A player may place dozens of them.

## Openings in walls

Passages, arcades, alcoves and windows cut into the wall are not `zutat(…)` parts. Add a `loch(…)` entry or a kind in `src/umbau-loch-teile.js`, build everything that closes the hole (reveal, ceiling, floor, back wall), reach back by `z.sag` with the frame for round walls, add the texts to `src/en.js`, then run `node tools/test.mjs openings`. New kinds go to the end of the list: the position is saved.
