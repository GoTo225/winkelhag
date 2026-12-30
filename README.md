# Winkelhag

<img src="schrift/winkelhag.gif" width="640" alt="The name Winkelhag in illuminated letters with vines, roses and two birds">

A calm building game for medieval villages. No goals, no money, no way to lose.

**[Play it in the browser](https://goto225.github.io/winkelhag/)**, no download and no account needed. Best in a current Chrome or Edge on a computer with a mouse. You can also [run it on your own computer](#browser-or-local).

![Village in the evening light](docs/bilder/dorf.jpg)

Draw rows of houses, town walls, rivers and castles with the mouse. You decide where things go, the game works out how they fit together.

- **188 things to build**, from the garden fence to the castle, and every one looks different each time
- **Buildings that notice each other** and grow bridges, gates, yards and trades between them
- **A detail mode** in which you cut passages, change walls and roofs and decorate to your heart's content
- **A living village** with workers, traders, animals, boats, seasons and weather
- **Nothing is a stored model.** Every beam, tile and stone is created in code while you build

## What makes it special

### Buildings connect

![A row of houses that have grown together](docs/bilder/zeile.jpg)

Put houses next to each other and they grow into one row, with roofs that meet, shared chimneys and interlocking stonework. Leave a gap and the game fills it with a garden wall, a gate or a covered passage. While you drag a building, fine golden lines show what it is about to join. Move it away and the connection disappears again.

| | |
|---|---|
| ![Mill, bakery and brewery side by side](docs/bilder/gilde.jpg) | ![Three houses around a linden tree](docs/bilder/hof.jpg) |
| **Trades live off each other.** Flour travels from the mill to the baker, barrels roll from the brewer to the inn. 21 trades deliver to their neighbors | **Three houses around a free spot** share a paved yard with a well, a fountain or a linden tree |
| ![A house that has become part of the town wall](docs/bilder/mauerhaus.jpg) | ![Tree houses with rope bridges](docs/bilder/baumdorf.jpg) |
| **A house in the town wall** gets a fortified front and doors to the wall walk | **Tree houses** hang rope bridges, slides and platforms between them, even over to a tower or the town wall |

### Make every building your own

![The same house four times, each one rebuilt differently](docs/bilder/vierhaeuser.jpg)

These four are the same house. Double-click any building to get close, then change what you like. Rest the mouse on something and you see it on your building right away, click and it stays.

![Detail mode with a passage under the pointer](docs/bilder/detail.jpg)

- **Openings:** passages, arcades, alcoves, loggias, wall fountains, large windows. People really walk through a passage
- **Surfaces:** 30 materials and 23 colors for walls, roofs and wood, on one side or all around. A dice finds combinations that suit each other
- **Conversions that fit the building:** 349 of them for 106 types. The mill can have six sails, the baker a giant pretzel, the town hall a grand staircase
- **Details:** 184 parts in more than 700 kinds, from dormers and balconies to a stork's nest, a knight's tent or a snowman. The ones that suit a building come first. Each finds its place by itself and moves along with the building

| | |
|---|---|
| ![Church with flying buttresses and a cloister](docs/bilder/kirche.jpg) | ![Keep with a drawbridge at night](docs/bilder/zugbruecke.jpg) |
| **Church** with flying buttresses, a rose window and a cloister | **Keep** with a drawbridge, wooden galleries and corner turrets |

### Everything reacts to its surroundings

| | |
|---|---|
| ![A town gate where the road meets the wall](docs/bilder/tor.jpg) | ![A bridge and water wheels on the river](docs/bilder/bruecke.jpg) |
| **A road through a town wall** creates a gate with towers | **A road across a river** becomes a bridge. Houses by the water can get a water wheel |

A road through a house turns into an archway. Boats pass under bridges that are high enough. Quays follow the shore exactly where you draw them.

### Watch it being built

![Building site with scaffolding and workers](docs/bilder/baustelle.jpg)

Timber frames go up first, then walls and roofs. Workers climb the scaffolding, carry material and hang a wreath on the finished roof.

### No two buildings look the same

![Castle on an island](docs/bilder/schloss.jpg)

![Town life, crafts, farms and wonders along four streets](docs/bilder/vielfalt.jpg)

Every building gets its own roof, facade and small details. There are houses, castles, churches, harbors, farms, workshops, bridges and gardens, but also a tournament ground, a glassworks, an observatory, a hedge maze and a mushroom house.

### A living world

| | |
|---|---|
| ![Village at night](docs/bilder/nacht.jpg) | ![Village in winter](docs/bilder/winter.jpg) |

Villagers, animals, wagons and boats go about their day. You choose the time of day, the season and the weather. Zoom in and you hear hammering, voices and animals from where they are, zoom out and the wind takes over. Along a river the water gurgles, a little different at every bend.

### A new map whenever you like

Generate landscapes from an empty meadow to a finished village. Each map has a fixed size. The area you can build on is a circle about 120 m (normal), 260 m (large) or 410 m (huge) across. Every map has a code that brings it back or lets you share it.

## Browser or local?

Both are the same game with the same buildings.

| | In the browser | On your computer |
|---|---|---|
| **Start** | [Open the page](https://goto225.github.io/winkelhag/) | Download once, then double-click `Winkelhag.cmd` |
| **You need** | A current Chrome or Edge | Windows, Chrome or Edge, and Node.js |
| **Internet** | Needed to open the page | Only for the download |
| **Version** | The latest numbered release | The newest tested state, often a little ahead |
| **Window** | A browser tab, `F11` for full screen | Its own window without browser bars, `F11` for full screen |
| **Graphics card** | The browser picks one. On laptops with two that can be the slower one | Asks for the faster one |
| **Your maps** | In this browser. Clearing its site data deletes them | In the game's own folder, apart from your browser |

Try it in the browser first. If you build a lot, use the local version: your maps are safer there. To move a map from one to the other, save it as a file under *Maps* and open it there.

---

The game speaks English and German. It starts in your browser's language. To switch, press `H` and click *Deutsch* or *English*.

## Setup on your computer

**Requirements**

- Windows 10 or 11
- [Node.js](https://nodejs.org), current LTS version (tested with 24)
- An up-to-date Google Chrome or Microsoft Edge
- A graphics card with WebGPU support. Without WebGPU the game falls back to WebGL 2 with simpler graphics

That is all. There is no `npm install` and no build step, all libraries are included.

**1. Download**

```
git clone https://github.com/GoTo225/winkelhag.git
cd winkelhag
```

Without Git, use *Code › Download ZIP* on GitHub.

**2. Start**

Double-click `Winkelhag.cmd`. The game opens in its own window. The first start takes a little longer. Closing the window stops everything. You don't need an internet connection to play.

**3. Update**

```
git pull
```

Then press F5 once in the game. Your maps are kept. `main` holds the newest tested state. Numbered versions are under [Releases](https://github.com/GoTo225/winkelhag/releases), what they bring is in [CHANGELOG.md](CHANGELOG.md), and *Help* shows which one is running. The website always runs the latest release.

**Other systems:** `node server.mjs --no-open` starts only the server. Then open `http://127.0.0.1:4517/` in Chrome or Edge. This has not been tested on macOS or Linux.

**Troubleshooting**

| Problem | Solution |
|---|---|
| The black window says that `node` was not found | Install Node.js and start again |
| No game window opens | Install Chrome or Edge, or open the address above yourself |
| The game stutters | Click the slider icon at the top (*Graphics quality*) to switch to a lower graphics quality |
| Something other than the game appears | Another program is using port 4517. In a command prompt, run `set PORT=4600` and then `node server.mjs`. Maps belong to their address, so they won't show up under the new port |

## How to play

| Mouse | Action |
|---|---|
| Left button | Build, select, drag out |
| Hold the wheel and drag | Rotate and tilt the view |
| Move to the screen edge, or drag with the right button | Move the map |
| Turn the wheel | Zoom |
| Right click | Put the tool away |

| Key | Action |
|---|---|
| `F11` | Borderless full screen |
| `N` | New map |
| `Ctrl+S` | Save the game |
| `Ctrl+Z` | Undo |
| `F` | Photo mode |
| Double click or `V` | Decorate the building |
| `H` | Show all keys |

## Maps

![Creating a new map](docs/bilder/karten.jpg)

- **Landscape and size:** choose anything from an empty meadow to a coast, an island or a finished village.
- **Seed:** a number or any word decides how the map turns out. The map code, such as `island-large-many-482913`, contains every setting. The same code gives the same map, in both languages.
- **Share by link:** the share button under *Maps* or *Saved games* copies a link that contains the whole map. Whoever opens it gets their own copy, and nothing is uploaded. A link from the local version leads to that same computer, so sharing with others needs a hosted copy of the game. The link holds your changes to the generated map, so it is short for a new map and grows with what you build, to a few thousand characters for a big village. If a messenger cuts one off, send the map as a file instead.
- **Saved games:** each map can have as many as you like. The game also saves by itself all the time.

## Where are my maps?

**Local version:** in the game's own browser profile at `%LOCALAPPDATA%\Winkelhag`. Don't delete this folder, or your maps are gone.

**In the browser:** in the browser's storage for the page. They are gone when you clear the site data, and a private window forgets them when you close it.

In both, under *Maps* you can save any map as a file and open it on another computer.

## Technology

WebGPU with three.js, all shaders written in TSL, plain JavaScript modules without a build step. All models and textures are created in code. More in [docs/TECHNICAL.md](docs/TECHNICAL.md).

three.js (MIT) in `vendor/` is the only thing from others. The lettering and the typeface are drawn by `tools/schrift.mjs`.
