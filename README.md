# Winkelhag

A calm building game for medieval villages. No goals, no money, no way to lose.

**[Play it in the browser](https://goto225.github.io/winkelhag/)**, best in a current Chrome or Edge on a computer with a mouse. Your maps stay in your browser; save them as a file to move them to another computer.

![Village in the evening light](docs/bilder/dorf.jpg)

Draw rows of houses, town walls, rivers and castles with the mouse. You decide where things go, the game works out how they fit together.

## Highlights

### Buildings connect

![A row of houses that have grown together](docs/bilder/zeile.jpg)

Put houses next to each other and they grow into one row, with roofs that meet, shared chimneys and interlocking stonework. Leave a gap and the game fills it with a garden wall, a gate or a covered passage. Neighbors live off each other too: flour slides from the mill to the baker, barrels roll from the brewer to the inn, and three houses around a free spot share a well. Move a building away and the connection disappears again.

| | |
|---|---|
| ![A house that has become part of the town wall](docs/bilder/mauerhaus.jpg) | ![Tree houses with rope bridges](docs/bilder/baumdorf.jpg) |
| **A house in the town wall** gets a fortified front and doors to the wall walk | **Tree houses** hang rope bridges, slides and platforms between them. Towers, chapels, stilt houses and many others connect in their own way |

### Decorate every building

![Detail mode with a decorated house](docs/bilder/detail.jpg)

Double-click a building and place details directly on it: doors, archways, dormers, bay windows, balconies, stairs, chimneys, lanterns, barrels, a stork's nest or a sleeping cat. There are 91 parts in more than 400 kinds. Each one finds its place on wall, roof or ground by itself, and moves along when you move the building.

### Everything reacts to its surroundings

| | |
|---|---|
| ![A town gate where the road meets the wall](docs/bilder/tor.jpg) | ![A bridge and water wheels on the river](docs/bilder/bruecke.jpg) |
| **A road through a town wall** creates a gate with towers | **A road across a river** becomes a bridge. Houses by the water can get a water wheel |

A road through a house turns into an archway. Boats pass under bridges that are high enough.

### Watch it being built

![Building site with scaffolding and workers](docs/bilder/baustelle.jpg)

Timber frames go up first, then walls and roofs. Workers climb the scaffolding, carry material and hang a wreath on the finished roof.

### No two buildings look the same

![Castle on an island](docs/bilder/schloss.jpg)

![Town life, crafts, farms and wonders along four streets](docs/bilder/vielfalt.jpg)

Every building is created in code, with its own roof, facade and small details. There is a lot to build: houses, castles, churches, harbors, farms, workshops, bridges and gardens, but also a tournament ground, a glassworks, an observatory, a hedge maze and a mushroom house.

### A living world

| | |
|---|---|
| ![Village at night](docs/bilder/nacht.jpg) | ![Village in winter](docs/bilder/winter.jpg) |

Villagers, animals, wagons and boats go about their day. You choose the time of day, the season and the weather.

### A new map whenever you like

Generate landscapes from an empty meadow to a finished village. Each map has a fixed size. The area you can build on is a circle about 120 m (normal), 260 m (large) or 410 m (huge) across. Every map has a code that brings it back or lets you share it.

---

The game speaks English and German. It starts in your browser's language. To switch, press `H` and click *Deutsch* or *English*.

## Setup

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
- **Saved games:** each map can have as many as you like. The game also saves by itself all the time.

## Where are my maps?

In the game's own browser profile at `%LOCALAPPDATA%\Winkelhag`. Don't delete this folder, or your maps are gone. Under *Maps* you can save any map as a file and open it on another computer.

## Technology

WebGPU with three.js, all shaders written in TSL, plain JavaScript modules without a build step. All models and textures are created in code. More in [docs/TECHNICAL.md](docs/TECHNICAL.md).

three.js (MIT) and the fonts Grenze Gotisch and Alegreya Sans (OFL) are in `vendor/`.
