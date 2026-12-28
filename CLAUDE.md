# Winkelhag

A calm 3D building game for medieval villages. three.js on WebGPU, plain JavaScript modules, no build step, no packages. Setup and controls: [README.md](README.md). How it works inside and where things are: [docs/TECHNICAL.md](docs/TECHNICAL.md).

Before you design or judge anything the player sees or handles, a building, part, connection, tool or panel, read [docs/DESIGN.md](docs/DESIGN.md): where an idea belongs and the questions its pictures have to pass.

## Always

- **Maps live forever.** A map or saved game from any older version opens unchanged. New fields are optional, existing names and random streams stay.
- **Same input, same result.** Randomness comes from `rng(seed, …)`. The same map code gives the same map on every computer.
- **WebGPU first.** New graphics are written in TSL. WebGL 2 is only the automatic fallback and has to keep running.
- **Everything is made in code** and works offline: no downloaded models, textures or libraries.
- **Two languages.** Game texts are German in the code, informal "du", plain words, no dashes as punctuation, no emoji. Every text gets its English entry in `src/en.js`.
- **Documentation, skills and tools are English**, comments in `src/` are short and German.
- **No personal or company data** in files or commits, no attribution lines in commit messages. `tools/publish.mjs` checks this.
- **The player's own maps** are in `%LOCALAPPDATA%\Winkelhag`, the running game uses port 4517. Tests work on copies and leave both alone.

## Tools

Whatever has to run the same way every time is a script in `tools/`, and skills describe the judgment around it. Extend a script when a step repeats; keep it general by reading menus and buildings from the game and by checking what the player experiences.

| | |
|---|---|
| `node tools/test.mjs` | Plays the game and checks it. Names of single tests as arguments |
| `node tools/building.mjs '<item>'` | Checks and photographs one building |
| `node tools/details.mjs [part]` | Checks and photographs the parts of the detail mode |
| `node tools/stutter.mjs` | Measures stutters and names their causes |
| `node tools/version.mjs minor` | Gives a finished version its number and closes its part of `CHANGELOG.md` |
| `node tools/publish.mjs` | Checks commits, moves `main`, pushes, tags a new version |
