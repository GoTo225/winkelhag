# Technical notes

How Winkelhag works inside. For setup and playing, see the [README](../README.md).

File names, identifiers and code comments are in German. This page explains the important ones.

## Graphics

The game renders with WebGPU (three.js 0.188, `WebGPURenderer`). All shaders are written in TSL, there is no GLSL left. Without WebGPU the game runs on WebGL 2: the first start is slower, and even haze replaces the sun rays. Add `#webgl` to the address to force this path for testing.

- `src/shade.js`: walls, roofs, windows, light and shadow, plus the shared values `U`. `src/boden.js`: meadow, paving and water
- `src/post.js`: antialiasing, ambient occlusion, bloom, depth of field, color grading. `src/fx-shade.js` and `src/festival-shade.js`: particles and festival
- `src/gras.js`: grass and flowers. `src/sieb.js` culls whatever is out of view on the graphics card
- `src/lod.js` leaves out details you can't see from a distance. `src/ruhe.js` skips updating resting objects in every frame
- `src/post.js`, `src/ruhe.js` and `src/main.js` (compiling shader programs in parallel while loading) reach into three.js 0.188 internals. If something is missing there, they fall back to the normal path. Check all three after updating three.js
- Draw new materials once while loading, otherwise the game stutters when they first appear (example: `vor` in `src/fx.js`)
- three.js discards a shader program as soon as nothing uses it. That is why the pebbles from `warm` in `src/world.js` stay in the scene, invisible. Create vertex attributes for building sites with `takt` (`src/geo.js`). three.js replaces a `Uint16Array` during upload and would then build the program twice
- Rebuilds that span several frames (`plan` in `src/nav.js` and `src/wheels.js`) work on a second set of arrays and swap them in one step at the end. Anything built while the terrain was still moving (`fliesst` in `src/world.js`) is rebuilt once it rests, otherwise its shape would depend on the frame rate
- Wall depth: `relief` in `src/shade.js` turns heights in meters into tilt, shadow and color. `rel` in `Q` (`src/main.js`) sets how far away it is visible for each quality level. The lowest level (`flott`) and WebGL 2 don't use it. Always connect new heights through `kipp`, so that they appear only once in the program
- TSL reads `mat2` and `mat3` built from plain numbers row by row, GLSL reads them column by column

## Map size

- `src/mass.js` sets the map size: 0 normal, 1 large, 2 huge. It is fixed when the page loads, so the game reloads when you switch to a map of another size. For testing, add `?gross=1` or `?gross=2` to the address
- A fixed radius on the small map is that radius + `MEHR` on larger ones. Grass and small plants only check groups of 64 from visible tiles (`auswahl` in `src/gras.js`, `waehle` in `src/plants.js`), and terrain, tree crowns and trees are only recalculated where something changed
- `src/weit.js` merges resting buildings on large maps into one mesh per 48 m cell and shows it from far away, because every draw call costs time. It also skips buildings that can't be reflected in the water
- Never hard-code a distance from the center. What used to be "r meters from the center" is now `r + MEHR`
- On large maps, grass and small plants only check groups of 64 from visible tiles (`auswahl` in `src/gras.js`, `waehle` in `src/plants.js`). Terrain, the canopy image and shadow trees only recompute the part that changed or is visible
- A compute pass may use at most eight buffers

## Building without stutter

- `src/faden.js` and `src/faden-welt.js`: a web worker runs the building plans and the scaffolding. It keeps a copy of the world (items, terrain heights, squares) that `sync` in `src/world.js` updates with the changes. The main thread only puts the finished arrays into the scene. Cranes and winches come back as a note and get their moving parts there (`NEU` in `src/harbor-parts.js`). While a hand pulls a quay the worker also shapes the ground (`boden`), `mold` takes it over if both sides know the same items, otherwise it computes it itself
- The worker returns the neighborhood it saw. If it differs, the main thread builds the item itself, so the finished building never depends on timing. The main thread also takes over while the worker loads, after an error in it, for `FREI` items such as ships and for parts that move on their own (`teil`)
- Workers have no import map. Files in `src/` therefore import three.js by path: `../vendor/three.webgpu.js` and `../vendor/three.tsl.js`, never `three` or `three/tsl`
- A building plan may only use the item, `ctx` and what the worker knows. New global state that plans read has to be sent along in `lage`. What a plan leaves in `out` must be plain data
- While someone drags, ground masks, trees and the gaps between houses are updated in a different frame than `sync`
- While someone drags, `paint` in `src/world.js` only paints the masks around the dragged thing. Uploading them whole is cheap, uploading parts of them was measured to be much slower. The whole map follows when the hand rests or lets go. `node tools/test.mjs groundMask` compares both
- While a hand pulls a quay, a path or a wall that already stands, `W.sync(act, 'zug')` in `src/world.js` leaves roofs (`joins`) and connections (`verbund.sync`) to the next two frames, and the light pass `sync(act, false)` skips both. Areas the connections have not seen yet wait in `vzOffen`. `sync(act)` on release does everything at once, so the result does not depend on the number of frames. The test `pulledQuay` compares it with a map matched anew
- A house in the hand is rebuilt in the worker: the running job is finished and shown, then the next state follows (`folgt`). Until then the old model moves along if only its place changed (`mit`). Its own roof is matched in every pass, connections around it at most every 90 ms (`vbT`). The job remembers which shape it was sent with (`form`, `fluegel`), because the hand has moved on when it returns. The test `pulledHouse` checks this
- The shadow map is redrawn every few frames at rest, and in every frame while a hand pulls (`W.hand`) or a new model was put in or moved (`W.frisch`). Otherwise a moving roof stands in its own old shadow for a frame and flickers

## Memory

- Take a mesh that never comes back out of the scene with `entlasse` (`src/geo.js`), never with `remove` and `geometry.dispose()` alone. three.js keeps every mesh it has ever drawn in a list, together with the arrays of its geometry, until the mesh sends a `dispose` event. `geometry.dispose()` only empties the graphics card
- `entlasse` holds on to the last mesh of each material and vertex format until the next one leaves, because three.js would discard the shader program with it
- The test `memory` builds and removes a street again and again and counts what is left

## Files

**Core**

- `src/world.js` detects what changed in the neighborhood and rebuilds only that
- `src/extra.js`: the extension point for new areas such as fortifications, harbor or farm
- `src/input.js`: mouse, touch, keys. `src/row.js`: rows of houses. `src/snap.js`: snapping and docking. `src/handles.js`: handles. `src/overlay.js`: outlines
- `src/villages.js` and `src/saves.js`: maps and saved games. `src/karten.js`: landscapes for new maps, their previews and map codes. Landscapes consist of ordinary items: river, lake, hill, sea, trees
- `src/teilen.js`: a map as a link. Everything is compressed behind the `#`. The link holds the map code and only what differs from the map this code creates: untouched trees cost nothing, a moved tree costs its new position, items of the player are there in full with every digit, and the ground is a list of runs and differences. `src/urbild.js` and its worker `src/urbild-welt.js` create that original map again for sender and receiver, in a worker because creating a map changes the sea and the terrain in memory. Maps without a code are compared with the village everyone starts with, or sent whole
- A link is about 200 characters for an untouched landscape, 300 to 1,000 for a random village, a few thousand for a large map with a lot built by hand. Nothing is rounded: rounding every number of the player's items to a millimeter would save another fifth, but docked buildings compare their numbers exactly and other sizes could tip a window or a gap. Brotli would save about an eighth, Chrome cannot do it in `CompressionStream`
- Links are maps too and live forever: when a map code or `base` in `src/terrain.js` creates something else than before, the link needs a new version number and the old way has to stay. The test `shareRunning` opens fixed old links. A check number refuses links whose original came out differently, another one refuses links that are damaged or cut off. Text from a link is checked before it reaches the page
- Browsers may round the last digit of a sine differently, so in another browser an untouched tree can stand a fraction of a nanometer beside its place. The check of the original map ignores that
- `src/sprache.js` shows the game in English or German. The German texts in the code are the keys, `src/en.js` is the dictionary. Texts are translated only when they are shown (`hint`, `ask`, `chips`, toolbars, handles, `S.dim`), logic and saved data stay German. Add new texts to `src/en.js`. `?lang=en&sprachtest` in the address reports missing ones in the console
- `src/guide.js`: first steps. `src/photo.js`: photo mode. `src/vollbild.js`: borderless full screen (F11, remembered)

**Landscape**

- `src/land.js`: rivers, lakes and hills as items that shape the terrain. `src/terrain.js` moves the heights smoothly into the new shape
- `src/sea.js`: the sea and its coast. `src/square.js`: squares and all paving patterns
- `src/nature.js`: trees. `src/plants.js`: flowers, reeds, rocks
- `src/gen.js`: random village. On large maps `src/weiler.js` adds hamlets, farms and forest up to the edge

**Buildings**

How to add one, with rules and checks: [`.claude/skills/add-building/SKILL.md`](../.claude/skills/add-building/SKILL.md).

- `src/house.js`: houses. `src/eckturm.js`: their corner turrets. `src/between.js`: connections between houses. `src/join.js`: houses that have grown together
- `src/neues.js`: what is new for players, newest first. `guide.js` shows the latest as a card until it is clicked away (`neues` in the storage), the help lists all. The entry of the next version has `v: 'neu'`, `tools/version.mjs` puts the number in
- `src/fluegel.js`: wings of a house, dimensions and outline. `src/fluegel-bau.js`: builds house and wings into one model. `src/fluegel-hand.js`: the handles for them
- `src/verbund.js`: connections between other near buildings of a kind, see [below](#connections-between-buildings)
- `src/lines.js`: paths, bridges, walls, gates. `src/props.js`: decorations and fields
- `src/build2.js`: abbey, inn, smithy, market hall, ruin, jetty
- `src/church.js`: churches and stained glass windows (the pictures in the glass are painted by `src/shade.js`)
- `src/fort.js`: fortifications. `src/fort-verbund.js` works out how town walls meet buildings and each other, `src/fort-anbau.js` builds the pieces in between. `src/fort-hof.js` closes the gap where a building's outline is larger than its walls: a low yard wall runs from the end tower to the house wall, or along the edge of the yard. It finds the walls in the building's own plan (`ctx.bauplan`), so there is no list of buildings
- `src/fort-innen.js`: the town side of a wall: piers, relieving arches, arch frieze, posts under a wooden wall walk, tower doors, the ground floor of half towers, the inside of the wooden galleries. `src/fort-kram.js` furnishes the bays between them (`DINGE`: doors, firewood, spears, benches, goods, sheds, beds, a fountain)
- `src/harbor.js`: harbor. `src/harbor-waren.js`: dock workers and their goods. `src/ware.js`: sacks, crates, barrels and baskets. `src/ships.js`: ships
- `src/rathaus.js`: town hall, guild house, clock tower, bathhouse, granary and school. `src/rathaus-bau.js` and `src/rathaus-stadt.js` build them. `src/rathaus-teile.js`: gables, towers, stairs, arcades, clocks and guild signs. `src/rathaus-front.js`: facades and bases on slopes. `src/rathaus-sparen.js` saves hidden faces and provides the light version
- `src/zierde.js`: ornaments for squares, courtyards and gardens, their variants and the decoration menu. Built in `src/zierde-brunnen.js` (fountains, washing place), `src/zierde-denkmal.js` (monuments), `src/zierde-fest.js` (linden tree, maypole, stage, banners, tents), `src/zierde-markt.js` (stalls, oven) and `src/zierde-garten.js` (arbors, seats, flowers, wood, laundry, doves, lanterns), with parts from `src/zierde-teile.js`. A new kind is one line in `ART`
- `src/umland.js`: bridges with buildings on them, and buildings in the countryside. `src/umland-bruecke.js`: merchants' bridge, covered bridge and tower bridge (field `ba` on the path). `src/umland-aqua.js`: aqueduct. `src/umland-berg.js`: mine and quarry with their terrain. `src/umland-bau.js`: watchtower and customs house. `src/umland-spar.js` saves hidden faces and builds the light version while dragging
- `src/kapelle.js`: quiet places: chapel and round chapel. It also registers `src/stabkirche.js` (stave church with dragon heads), `src/friedhof.js` (graveyard and stone circle, which follow the terrain and have no shell stage, see `offen` in `src/extra.js`) and `src/waldhaus.js` (hermitage, tree house and witch's house). `src/kapelle-teile.js`: shared parts such as candles, lanterns, ridge turrets, old trees and crooked frames
- `src/werk.js`: crafts menu, selection and spray. Built in `src/werk-wasser.js` (watermill, sawmill), `src/werk-hof.js` (pottery, dye works, tannery) and `src/werk-wald.js` (charcoal burner, wheelwright), with shared parts in `src/werk-teile.js`
- `src/gilde.js`: guild houses: bakery, brewery, glassworks, ropewalk, bell foundry, mint. One file each (`src/gilde-*.js`), shared parts in `src/gilde-teile.js`
- `src/gelehrt.js`: knowledge and healing: apothecary, library, observatory, alchemist's tower, hospital, theater (`src/gelehrt-*.js`)
- `src/weite.js`: the countryside: beekeeper, hop kiln, alpine dairy, smokehouse, graduation works, forester's lodge (`src/weite-*.js`)
- `src/wunder.js`: games and wonders: falconry, tournament ground, hedge maze, jugglers' camp, stilt house, mushroom house (`src/wunder-*.js`)
- `src/hof.js` registers the farm. `src/hof-plan.js` lays out manor farm, stables, garden and orchard. `src/hof-haus.js`: buildings. `src/hof-garten.js`: yard, paddock, beds and fruit trees. `src/hof-teile.js`: small parts (fence, gate, hay, manure). `src/hof-leben.js`: animals in their enclosures

**Life and atmosphere**

- `src/site.js`: building site with construction sequence, scaffolding, crane and topping-out wreath. `src/crew.js`: builders, dust and hammer blows
- `src/people.js` and `src/figure.js`: people. `src/beasts.js`: animals. `src/birds.js`: birds. `src/wheels.js`: wagons and boats. `src/festival.js`: village festival
- `src/nav.js`: walking routes. `src/rig.js`: joints
- `src/life.js`: weather, smoke and the pace of village life. `src/fx.js`: smoke and particles. `src/sky.js`: light. `src/audio.js`: sound, `src/natur.js`: water, wind, birds and crickets, see "Sound"
- `src/magic.js`: sparkles, notes and the ghost hand while building

## The eraser

`src/radierer.js` is the tool that removes things. `src/input.js` only passes on press, move, release and cancel.

- **What lies under it.** `unter` returns a map from item to `null` (all of it) or to a piece of a line. The thing the ray hits comes first, then whatever has its center under the disc. Castles, town walls and the ground (rivers, lakes, the sea, hills, squares) only count when pointed at, and the ground only for a click, never while dragging. On a roof the disc lies on the roof
- **Marks.** `reibMat` in `src/radierer-shade.js` draws a second mesh with the geometry of the real one, so the hatching follows every beam. Its light and dark stripes keep the same width on the screen, whatever the light or the zoom. Things without a model of their own (trees, paths, fields, water) get the hatching from the outline in the SVG overlay. Building sites have only the outline
- **Resistance.** `zaeh` says how many seconds of rubbing a thing needs: none for trees and ornaments, up to 0.9 for a house, 1.2 for a castle. Moving counts 1.6 times. A press that does not move is a click and takes what was marked when it began, on release at the latest
- **Lines.** `teile` in `src/radierer-linie.js` cuts a piece out of the points of a path or wall. Away from the cut the original points stay, close to it new ones lie on the curve, and the result is compared with the old line. The first rest keeps the id, a ring stays one item. Bridges go as a whole. Decorated walls, converted walls and bridges with buildings on them are not cut, because their parts are placed relative to the whole item
- **Going.** The item leaves `W.items` at once. Its meshes leave `W.M` and collapse for up to 0.4 s before `W.drop`, trees do the same in `nature.js` (`faellt`). `W.sync` runs at most every 140 ms during a drag. Crumbs take their color from random corners of the model
- **Steps.** `mark` before the press, `save` after the release, `revert` after `abbruch`
- `W.pick` asks `src/strahl.js`, which tests boxes around groups of 32 quads before it tests faces. A ray through a village takes about 0.3 ms instead of 13

`node tools/test.mjs eraser` plays all of this.

## Walls and buildings

A town wall and the things around it connect by themselves. Nothing of it is saved: `layout` in `src/fort-plan.js` works it out from the positions on every sync, in the page and in the worker alike, and it disappears when something moves away.

The back of a wall reacts to what stands behind it. `layout` hands each piece optional fields: `wa` (a gate at its start or end), `ek` (room to keep free at inner corners), `hf` (houses whose yard reaches the wall) and `bl` (the stretch beside a leaning house, which that house's own piece furnishes). `WOHIN` in `src/fort-kram.js` turns them, and a street along the wall, into what stands in a bay. Everything there draws inside `extra()` with streams of its own, so the older parts of the wall keep their random numbers. Castles keep their own yards and leave this out.

- `bauwerke` lists every footprint a wall can meet. It only knows outline, height and sides, so a new building with an entry in `FOOT` takes part without any code of its own. A castle counts as one body
- `schnitte` cuts the wall where a building covers its center line. Houses, towers and keeps that are tall enough get a door from the wall walk (`an` on the wall piece, drawn by `pforte`). In front of everything else the wall ends in a tower. A house lower than the wall walk doesn't cut: the wall runs over it
- A house that is part of the wall gets a fortified outer shell (`fortb`), also on a corner. A building beside the wall gets `forta`: a bridge from the upper floor, small arches over the alley, lantern, sheds. Both carry `hid`, the id of the building they belong to. They appear when it is finished, and clicking them selects it
- Where two walls meet, the older one builds the tower (`nb` lists the arriving walls) and the other ends in it. A palisade always leaves the tower to the stone wall. Simple walls get a turret or a post
- `koerper` describes the space of a wall including the wall walk. `ctx.hit` asks it, so buildings leave out windows and doors there, and `raus` removes the small parts of any building that would stick into it
- `W.anhang` adds the house plan and the wall heights to the key that decides about rebuilding

### Wings of a house

A player pulls a wall out and the house grows a wing. It is saved on the house as `fluegel: [{ s, l, b, k?, h? }]`, at most one per side: `s` side (0 front, 1 right, 2 back, 3 left), `l` length in front of the wall, `b` width, `k` place along the wall (-1 and 1 flush with its ends, 0 the middle, so it survives resizing the house), `h` floors if fewer than the house. Without wings the field is missing and the house is built as before.

Inside, every wing is a small house of its own (`teile`) with an id between two whole numbers. `join.js` cuts its roof into the house the way it does for two houses standing in each other, so valleys, shared walls and the common look come from there. `fluegel-bau.js` then builds all parts into one model and decides what exists once: the door goes to the part nearest a path, short wings get no chimney. Outside of the building code there is only the one item. Whoever asks for its shape uses `inside`, `umkreis` or `eckpunkte` instead of `w` and `d`; town walls, people, links and outline do so.

### Pulling a church and a stretch of town wall

A church keeps its rectangle: `w` times `d` encloses everything, so neighbors and paths need to know nothing new. `src/kirche-hand.js` saves `qh` (how far the arms of the transept stand in front of the wall, 0 for none), `qx` (their place along the nave), `cl` (length of the choir) and `vr` (where the front is). The first pull also writes down `bo`, `ts` and `ch`, which were thrown from the seed and the size until then. The plan tells the handles its measures in `out.zug`. Without these fields a church is built as before.

Barns use the wings of houses, with wider limits (`schmal`) and a gate in every part. A castle is shaped by `src/burg-hand.js`: `out` is its outline `[[u, v, dh?]]` in its own coordinates, `dh` the extra height of the stretch up to the next corner, `iv` and `ig` the offset and size of the upper levels, `kh` the floors of the keep. `setze` refuses outlines that cross themselves or squeeze out an upper level. The test `shapesYard` plays both.

A point of a town wall may carry a sixth value: how much higher the stretch that starts there is than the whole wall. `hoch` in `src/fort-plan.js` reads it. The tower between two heights gets the higher one as if another wall arrived there (`nb`).

## Quays and the shore

`src/harbor-rast.js` finds the shoreline and the ends of neighboring quays and warehouses. It is used while drawing, while pulling handles and while moving.

- What it returns is the edge of the wall itself, saved with `fest: 1` and the land side in `k`: the wall stands exactly on `pts`. `src/harbor-ground.js` shapes the ground around it, fixed quays last, and leaves the ground of neighbors alone
- It follows the shoreline as it is seen (`T.Z`, with quays and warehouses in it), not the natural one (`T.Y`), so a quay goes around the mouth of a canal and ends at its neighbors
- Buildings with moving parts (`anim` with `k: 'teil'`, such as quays and warehouses) cannot come from the worker. It still builds them and answers with a fingerprint (`abdruck` in `src/geo.js`); if it equals the standing one, `W.gleich` keeps the mesh. While a dragged neighbour moves they wait (`ruckT`)
- Quays from older maps have no `fest` and look for their edge as before. Selecting one fixes the visible edge as its line
- The last mouse position counts when the button is released: moves are throttled, and the final one would be lost

## Decorating buildings

Double click, V or "Verschönern" opens the detail mode, in which the player puts parts such as doors, dormers and barrels on one building.

**Data.** `it.zu` is an optional list of `{ k, s, p, n, v?, g?, a? }`: catalog key, seed, position and direction in building coordinates (origin at the center on the ground, turned with `it.rot`), variant, size factor and rotation. Maps without it load as before. Entries with an unknown `k` stay in the file and are not shown.

**Rules**

- Parts never rebuild the building. Everything that compares buildings uses `kenn(it)` from `src/util.js`, the JSON of an item without `zu`. Use it for every new key too
- Parts sit on the finished model, found by rays, so a new building needs no preparation. Where a part sits is a function of the entry, the model and the ground. It is never written back, so the result does not depend on speed or build order
- When a building changes, its parts are seated again: along `n`, else at the nearest place that fits. A part without a place stays saved, is hidden and comes back when it fits
- While placing, a part that is too big for a low house shrinks by itself, and the size it was shown in is saved
- For an item built from several pieces, such as a castle, the parts belong to the whole item

**Files**

- `src/zutat-wand.js` (`WAND`): parts for walls. The entries are in `src/zutat-tuer.js` (doors, windows, stairs, porches) and `src/zutat-schmuck.js` (decoration)
- `src/zutat-dach.js` (`DACH`): on the slope (`dach`) and on the ridge (`first`). `src/zutat-boden.js` (`BODEN`): props, garden and animals
- `src/zutat-zunft.js` (`ZUNFT`: trades), `src/zutat-leben.js` (`LEBEN`: trade, farm, faith, learning, play), `src/zutat-ritter.js` (`RITTER`: knights): loose things that tell what a building is for. `eigen(types, key, …)` is `zutat(…)` plus the building types the part belongs to. `src/zutat-mehr.js` (`MEHR`): seasons, feasts and quiet corners for every building
- `src/zutat-eigen.js`: gathers these four. `eigene(it)` returns the parts that belong to a building; the bar shows them in the tab "Passend dazu" right after the conversions. Every part also stands in its ordinary group, so each one is there for every building. `AUCH` adds types to a part without touching its entry
- `src/zutat-leute.js`: people, animals and small helpers (`mann`, `kind`, `vier`, `tisch`, `schlaegt`). These figures are fixed parts of an object, not villagers who walk around. Knightly parts take the coat of arms of their castle from `z.S.wa`, made by `wappenfarben(it)`
- `src/zutat-teile.js`: `zutat(…)`, which makes an entry, and shared pieces such as steps, fruit baskets, lanterns, cats and swinging parts
- `src/zutat-ort.js`: rays through a grid of the model's faces, seating, search for the nearest place, and `rundung`, which measures the radius of a round wall
- `src/zutat-rund.js`: bends a finished wall part around a tower. Flat things follow the curve, what stands far out stays straight in front. Straight walls never get here
- `src/zutat-lauf.js`: high stairs and ramps on arches
- `src/zutat.js`: `W.zu` builds the parts, one merged mesh per building, time-sliced. Only the building being decorated has one mesh per part. Lamps, smoke and moving parts go the same way as those of buildings
- `src/detail.js`: the mode itself: camera, bar, preview, snapping, panel, keys and touch

### What is offered where

`src/passend.js` decides what the bar and the side panel offer for a thing, so a maypole gets no front door and a fence no dormer. `HAT` lists what a type is missing (walls, rooms, room for gates, roof, ridge, surfaces); a type without an entry gets everything, an ornament (`z…`) only what stands on the ground. A part finds its need from its place and group, so new parts need no entry. The plaster color appears where the finished model really carries plaster.

This only concerns the offer. Whatever is saved keeps being built and can be changed. A conversion that no longer suits its type gets `alt: 1` in `src/umbau-art-liste.js` instead of being removed, `wenn(it)` offers it for some variants only. A conversion that found no room on its picture is shown pale. `node tools/test.mjs offers` checks this.

### Drawn staircase

The part `treppenzug` is drawn along the walls. Its entry holds, besides the usual fields, `p` (foot), `w` (metres along the wall from the foot to the middle of the top landing, positive to the right when you look at the wall), `h` (height of the top landing) and optionally `u: 1` (starts on a landing at a door), `o: 1` (ends at a door that is already there) and `x` (bit 1: no railing at the end, bit 2: none at the start, because another staircase joins). The whole path follows from the entry, the model and the ground.

- `src/treppenzug-weg.js`: `koerper` samples the building into 10 cm cells, `plan` traces the outline of the walls, follows it from the foot around corners and curves, divides it into steps and landings and checks headroom, front doors, water and slope. What does not fit first gets lower, then shorter. A corner of about 90 degrees gets a landing, a flatter one wedge steps, a round wall winds without landings
- `src/zutat-treppenzug.js`: builds the kinds from the plan. New kinds go to the end
- `src/treppenzug-hand.js`: the gesture. It wraps the methods of `detail.js`. The preview is computed from the rounded entry that will be saved, so nothing moves on release. Neighbouring houses, town walls and trees only count here, not when a map is loaded
- `src/verbund-leben.js` sends villagers up `g.out.lauf`, they disappear behind the door for a moment and come back

`node tools/test.mjs staircase` plans and draws staircases on straight, round and octagonal walls and on a slope.

### Openings

`it.um.off = [{ k, s, p, n, v?, g?, rd? }]` are openings cut into a building: passages, arcades, alcoves, loggias, large windows and doors. `umbau.js` applies them to the finished model, so they work for every building that is one model with walls. The castle and the town wall are made from parts and do not offer them, nor do the hermitage, the mushroom house and the hay barn, see `geht` in `umbau-loch.js`.

- `src/umbau-loch.js`: finds the place (`passt`: wall all around, high and deep enough, ground not too steep, clear of other openings and of low eaves, a passage needs an exit and nothing in front of its mouths), makes the opening up to a quarter lower in low houses, or takes the next good place (`suche`). It removes windows and doors that are touched, as a whole with their frames, and walls up what is left of them in the material next to it. A front door takes its outside stairs along (`g.out.treppe`), and openings down to the ground stay out from behind stairs that remain. An opening that finds no place stays saved. What was built is in `g.out.loch`
- `src/umbau-loch-schnitt.js`: cuts the quads at the outline of the opening. Remains keep pivot, color and material, so nothing else pops up on a rebuild
- `src/umbau-loch-teile.js`: the catalog, one `loch(…)` entry with its kinds and `bau(z)`, which builds frame, reveal, ceiling, floor and furniture. What it builds has to close the hole: the test looks in from many angles
- `src/umbau-loch-hand.js`: bar, preview and panel. It wraps the methods of `detail.js`. The preview is the real model, built once on the main thread and cut again at each place

Quads behind the wall line carry `UNTER` (`src/geo.js`), their normals are half as long in the mesh, and the shader keeps snow off them.

`nav.js` treats passages as ways with their own floor height, and `input.js` lets paths end at their mouths. A path that leads to or through a passage belongs to it: `access` in `house.js` gives it neither a front door nor an archway of its own. Height `p[1]` is measured from the base of the house, openings down to the ground take it from the ground in front instead. `node tools/test.mjs openings` cuts every kind into three of eleven buildings and looks for gaps in the opening and in the wall around it.

To add a part, write one `zutat(…)` entry, add its texts to `src/en.js` and run `node tools/details.mjs <key>`. Bar, pictures, panel and tests read the catalogs. Never rename or remove a key or change the order of the kinds, saved maps point to them; new kinds go to the end. How, with rules and checks: [`.claude/skills/add-detail/SKILL.md`](../.claude/skills/add-detail/SKILL.md).

## Conversions of a building type

The first tab of the detail mode carries the name of the building and holds conversions that only suit its type: a cloister for the church, a drawbridge for the keep, sails for the mill.

**Data.** `it.um.ei` is an optional object `{ key: kind }` or `{ key: [kind, side] }`, kind counted from 1, side 1 to 4 for front, right, back and left. The key stays in saved maps for good. The order of the keys is the order in which they were chosen, and a later one never moves an earlier one. A missing or empty `um` builds exactly the old model.

**Rules**

- `buildAny` calls `nach(g, it, ctx)` from `src/umbau-art.js` on the finished model, in the page and in the worker. A conversion finds walls, eaves, ridge and door by rays (`Tast` in `src/umbau-art-teile.js`), so it fits every size and variant. No DOM, randomness only from the seed of the item
- `g.out.um` reports `ok` and `nein` (keys with and without a place), `boden` (areas on the meadow where grass and trees give way) and `wo` (the box of each, for the picture and the camera). A conversion without a place stays saved and appears as soon as it fits
- Each conversion is tried exactly first and then leniently, across buttresses and ledges. `sonst` in the list names a different one for buildings where neither works
- Corner turrets of a house are the exception to feeling with rays: `house.js` sees `ei.tuermchen`, picks the corners with `lage` from `src/eckturm.js`, keeps windows, dormers, gutters and ivy away from them and leaves the places in `g.out.eck`. `ecktuermchen` builds there. The turrets that rich houses have by themselves come from the same file
- `kopf` conversions replace the top of a tower. They come first, everything else is placed on the new model
- For an item built from several pieces, such as a castle, `an(part)` picks the pieces and `teile` in `src/umbau-art.js` hands `um` on to them. The key of the whole decides about the look, `von` on the piece names the type of the whole
- Resting on a picture changes the item for a moment without an undo step. Everything that ends the hover puts the old value back. With `W.sanft` set during `W.sync(it)` the changed building is built in the worker, so hovering drops no frames
- Gates of a castle carry `g.out.tor`; `torzug`, `fallgatter` and `torwache` work on the real opening and leave the way through free

**Files:** `src/umbau-art-liste.js` (which type has what), `src/umbau-art-wand.js` (on walls), `-dach.js` (on roofs and towers), `-hof.js` (yards, rings around small things, rafts, and what stands in them), `-leiste.js` (tab, pictures, panel). `node tools/test.mjs conversions` counts that no type is left with fewer than two, builds them twice, and plays through the card.

## Surfaces

In the detail mode the player gives walls, roof and wood of a building a new material or only a new color, one side at a time or all at once.

- Saved with the item: `it.um.fl.l = [{ o, m?, c?, a?, p?, n?, r?, x? }]`, explained at the top of `src/umbau-flaeche.js`. The last entry that fits wins. An entry with `p` and `n` means one side, measured in the building's own frame, so it survives moving and turning. Never rename or remove a key of `STOFFE` or `FARBEN`, saved maps point to them
- Nothing in the plans knows about surfaces. While a building is drawn, `g.wt` notes what a face is for (`TEILWERK` in `src/geo.js`: wall, mortar behind stones, boards, skin, beam, roof deck, tile, door, shutter), and it ends up in `D[3]` from bit 8 on. Plans that draw their own walls without a note are recognized by material and direction. After the plan `nach()` gives the faces new colors and marks, moves backings forward and removes the stones, boards or tiles in front
- Pivots stay as they are. That way a new color swaps silently and only what is really new, such as corner stones or grass, pops up
- The patterns are painted in `src/shade-flaeche.js`: `hoehe()` returns height, a random value per stone, joint and one extra value for a place on the wall, `farbton()` paints with them, and `relief()` in `src/shade.js` turns the same height into light and shadow (WebGPU only). Marks 100 to 255 belong to surfaces (`FL` in `src/geo.js`), round walls add 100. Patterns are measured in world meters and repeat every 8 meters along the wall, the offset in the vertex random centers motifs and lets them run around a tower. Everything fades to its mean color before it could flicker
- Castles and town walls consist of many pieces. `erbe()` hands each piece the entries near it, so one click on a tower rebuilds that tower and not the castle
- The preview in `src/umbau-flaeche-wahl.js` is the real building: the plan without surfaces is kept, and each move of the pointer only repaints a copy. After the click it stays until the worker has delivered, and the finished building replaces it without popping up (`W.stumm`)

New material: one entry in `STOFFE`, a number in `FL`, a branch in `hoehe()` and `farbton()`, the name in `src/en.js`. Bar, pictures and the test `surfaces` read the list.

## Connections between buildings

Tree houses hang rope bridges between them, farm buildings share a yard, town houses lean on flying arches. `src/verbund.js` does this for every type with a rule in `verbund` (see `src/extra.js`). Houses and barns have their own, older system (`src/join.js`, `src/fuge.js`, `src/between.js`).

- Nothing is saved. After every `sync`, `Verbund` looks for pairs near what changed, asks the rule for a plan, and accepts the nearest first: at most `max` per building, none crossing another, passing through a building, wall or tree, or running almost parallel to a neighbor. Same map, same links
- The meshes are built on the main thread once both buildings are finished, at most 4 ms per frame begin a new one, and less often while someone drags. They grow in a short wave, except while loading
- A building can react: the notes in `an` reach its plan as `ctx.verbund` and are part of its key, also in the worker. Only a changed note rebuilds the building, so angles and positions in it are rounded
- Rules that need the real wall (`tasten`) feel for it with rays against the finished meshes (`fuehler` in `src/verbund-boden.js`), because a footprint often includes a yard
- `g.out.lauf` is a walkway above the ground. `src/verbund-leben.js` lets people stroll there, since `src/nav.js` knows only one height per spot
- `src/verbund-regeln.js` lists which types use which rule, `src/verbund-baum.js` builds what hangs in trees, `src/verbund-boden.js` everything else, `src/verbund-haus.js` what leads from a tree house to ordinary buildings, and three files what joins neighbors of different kinds:
  - `src/verbund-nachbar.js`: castle walls, monastery gates and gardens, remains between ruins, market sails, field gates, stairs on a slope, yards between houses, paths to chapels and ornaments, loading tracks to the quay
  - `src/verbund-waren.js`: goods between trades that live off each other. `FLUSS` says who sends what to whom (mill, baker, flour) and by which ways: cart, barrel run, chute, ropeway, log pipe or rails. Distance, height and the seed pick one of them
  - `src/verbund-hof.js`: the yard between three houses, with a well, fountain, linden or trough in the middle
- Rules between two groups of types are listed in `nachbarn` of an area: `{ n, von: [types], zu: [types], ... }`, otherwise like any rule. They have `rang: 2`, so on old maps they only fill what stood empty. A pair that has a link already gets none, except by a rule with `neben: true`, whose plan sees `v.alt` and keeps to the side. Gaps that `src/between.js` fills are left to it (`zwischen` in `src/verbund.js`)
- `gruppen` holds rules for more than two buildings. Such a rule finds its groups itself (`finde`) and comes before the neighbors
- The preview (`ahnung`) runs the same search on a copy with the building at the mouse added, so it shows what will really come. A rule may draw its own lines with `skizze(v, L)`, otherwise they follow from `weg`, `breit`, `hoch` and `tor`. `Between.ahnung` does the same for the older links between houses. `src/input.js` asks at most every 70 ms
- A building's own outside stairs are part of its mesh, not of its footprint. The stairs on a slope check the finished mesh (`belegt`) and move aside
- Tree houses reach houses, barns, towers, town walls, mills, lookouts and stilt houses. These rules have `rang: 1`: they are planned after all others and only take what is left, so links between tree houses stay as they were. A new tall building with an open platform joins them by an entry in `hochZiele` (`src/verbund-haus.js`) and in the `mit` of `baumHoch`. The plan picks the end from the shape of the building alone (upper storey, gable, a dormer with a door, wall walk, gallery). The door is a mesh of its own on the finished wall, so the house is not rebuilt. Only then does `suche` feel for a quiet spot, up to 1.8 m to the side and 1 m higher, and covers a window it cannot avoid. If nothing fits, a gate closes the railing and a line with bunting, laundry or lanterns hangs across
- Only the town wall, mills, lookouts and stilt houses open their railing, by the notes in `an`. `wer` sends a note to another id, here to the piece of the town wall

## Sound

Everything is synthesized, there are no recordings.

- `bei(x, z, fn)` in `src/audio.js` plays whatever `fn` starts from a place in the world: left or right as seen on the screen, duller with distance. It takes one of ten slots in turn. Long sounds that move, such as water and the dance band, own a slot and follow with `stelle()`
- `tick` mixes by height (`view.d`), `umsicht` counts trees and houses around the view, a few hundred per call
- There is no music. `src/natur.js` makes water, birds, crickets and noise
- Water is built from air bubbles, because they are what you hear in a brook. Each is a short tone of `3 / r` Hz that dies away, small ones high, large ones low. `Vorrat` fills long stores with them, a little per call. `Lage` plays overlapping pieces of a store from random places at random speeds, so nothing repeats
- `gewaesser` finds the closest water and a second one in another direction. A river gurgles or trickles, `ort01` decides by place. Lakes and the sea lap
- Every bird sits in a real tree, sings its verse a few times, is silent and moves on. A cricket keeps its own pitch and pace
- Building answers with wood. Bells ring only from a church or a ship

## Saving

Maps are saved automatically in the browser profile (IndexedDB) and can also be saved as files. Saved games are in the same tables, marked with `art: 'stand'` and `von` (the map they belong to). Add `#neu` to the address for a fresh start that doesn't touch any saved map.

## Lettering and typeface

- `tools/schrift.mjs` draws the typeface from pen strokes (`src/strich.js`) and writes everything in `schrift/`. Change the script, never the files. It has the characters of German, English and the common European accents. Anything else falls back to the system font: add a new character there first
- `src/namenszug.js` draws the name. `male(z, t)` paints the picture after `t` seconds, `Infinity` is the finished one. `z` is a canvas or writes SVG, so the loading screen, the corner of the game and the README share one drawing. `runde(z, u)` is an endless loop, `node tools/logo.mjs` writes it as the GIF in the README
- The loading screen is painted in its own worker (`src/faden-name.js`, started by `src/auftakt.js`), because the main thread is blocked for seconds while loading. With reduced motion it shows the finished picture. A program compiled in a blocking way still freezes it, because the browser's graphics process shows nothing meanwhile. So while loading, everything is ordered with the `Async` calls: `laden.an` in `src/sieb.js` takes the promises, and the game waits for them before it shows itself

## Content from strangers

Maps arrive as files and links. Neither can run code:

- They are only ever parsed as JSON. `checkItems` in `src/saves.js` checks the shape, `src/teilen.js` also refuses markup and giant sizes in links, a map code of another size, and more than 24 MB unpacked. The map of a foreign code is created in a worker that is stopped after 30 seconds
- The policy in the head of `index.html` lets the browser run only the game's own files. It holds a hash of each inline script: the test `files` fails if a script changes without its hash
- Text from a map is escaped or stripped before it reaches `innerHTML`

## Testing

The scripts in `tools/` drive the installed Chrome or Edge with a throwaway profile and need no packages. `node tools/test.mjs` plays through the whole game, `tools/browser.mjs` is the shared driver. The skills in `.claude/skills/` describe how to add a building, release a version and find a stutter.
