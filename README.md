# Winkelhag

Ein ruhiges Bauspiel für mittelalterliche Dörfer, inspiriert von Tiny Glade. Kein Ziel, kein Geld, kein Verlieren.

**Starten:** Doppelklick auf `Winkelhag.cmd` (braucht Node und Chrome oder Edge). Ohne Internet spielbar.

- `src/house.js` Gebäude, `src/lines.js` Wege, Brücken, Mauern, Tore, `src/props.js` Deko und Felder, `src/nature.js` Bäume
- `src/world.js` erkennt, was sich in der Nachbarschaft ändert, und baut nur das neu
- `src/gen.js` Zufallsdorf, `src/life.js` Leute, Tiere, Wetter, `src/shade.js` und `src/post.js` Aussehen
- Das Dorf wird automatisch im Browserprofil gespeichert, zusätzlich geht es als Datei.

three.js (MIT) und die Schriften Grenze Gotisch und Alegreya Sans (OFL) liegen in `vendor/`.
