---
name: find-stutter
description: Find and remove stutters in Winkelhag. Use when the game hitches, loads slowly or drops frames, or to prove that a change did not make it slower.
---

# Find a stutter

The player feels the **longest frames**, not the average. A frame has 16 ms on a 60 Hz screen, 7 ms at 144 Hz.

## Steps

### 1. Measure

```
node tools/stutter.mjs --base <folder with the older version>
```

Make the older version with `git worktree add <folder> <commit>`. Without `--base` it measures only this copy. `--map dorf-gross-82` loads a full large map, `--only drag-castle` limits the report. Add a scene to `SCENES` if the stutter happens somewhere else.

The tool takes turns between both versions because the load of the computer drifts. When it prints `WARNING`, other programs distort the numbers: wait until the computer is quiet, or trust only what stays true in every round.

When no function of the game explains a long frame, the browser or Windows caused it. `page.trace(categories)` in `tools/browser.mjs` records what the graphics process does, and an almost empty page as a control shows whether the game is involved at all. `--show` measures in a visible window: ask the player first, it opens on their screen, which has to be unlocked.

Done when the table shows the stutter the player described, in the older version.

### 2. Name the cause

The tool lists what ran in the longest frames. Typical patterns:

| Pattern | Usual cause |
|---|---|
| `make`, `buildAny`, a plan's name | One building takes too long in one go, or neighbors are rebuilt although nothing about them changed |
| `raise`, `works`, `stages` | Setting up a building site |
| `post`, `mirror`, `spiegeln` | Too many objects drawn. Compare `__g.calls` and `__g.tris` |
| `ordnen`, `plan`, `route` | Walking routes rebuilt after a change |
| `toDataURL`, `getImageData`, reading pixels | Waiting for the graphics card. Move it to a worker or to a pause |
| Nothing of the game | Shader compiled on first use, memory cleanup, or another program |

Done when you can say which work happens in that frame, how long it takes and why it happens then.

### 3. Remove it

Cheapest first: skip work whose input is unchanged, spread it over frames, do it in a pause or while loading, simplify it, move it to a worker. The limit per frame lives in `World.tick`.

Work spread over frames must give the same result on fast and slow computers. "Rebuilds that span several frames" in `docs/TECHNICAL.md` explains how.

### 4. Prove it

- The table is better in **every** round for the scene in question and no worse in the others.
- The village still looks the same: `node tools/test.mjs tools surroundings villages`, then compare the pictures with those of the older version (`--root <folder>`).
- `node tools/building.mjs` passes for a building whose plan you touched.

Done when all three hold. Report the numbers of both versions, together with any `WARNING`.
