# Winkelhag

Ein ruhiges Bauspiel für mittelalterliche Dörfer, inspiriert von Tiny Glade. Kein Ziel, kein Geld, kein Verlieren.

**Starten:** Doppelklick auf `Winkelhag.cmd` (braucht Node und Chrome oder Edge). Ohne Internet spielbar.

- `src/land.js` Flüsse, Seen und Hügel als Dinge, die das Gelände formen. `src/terrain.js` lässt die Höhen weich in die neue Form gleiten
- `src/square.js` Plätze und alle Pflastermuster
- `src/sea.js` das Meer mit seiner Küste, `src/magic.js` Funken, Töne und Geisterhand beim Bauen
- `src/extra.js` Anschluss für eigene Bereiche: `src/fort.js` Befestigungen, `src/harbor.js` Hafen, `src/ships.js` Schiffe
- `src/church.js` Kirchen und Buntglasfenster (die Bilder im Glas malt `src/shade.js`)
- `src/house.js` Gebäude, `src/lines.js` Wege, Brücken, Mauern, Tore, `src/props.js` Deko und Felder, `src/nature.js` Bäume, `src/plants.js` Blumen, Schilf, Felsen, `src/fx.js` Rauch und Partikel, `src/birds.js` Vögel, `src/sky.js` und `src/post.js` Licht und Bildwirkung
- `src/world.js` erkennt, was sich in der Nachbarschaft ändert, und baut nur das neu
- `src/site.js` Baustelle: Bauablauf, Gerüst, Kran, Richtkranz. `src/crew.js` Bauleute, Staub und Hammerschläge
- `src/gen.js` Zufallsdorf, `src/life.js` Wetter, Rauch und der Takt fürs Leben im Dorf, `src/shade.js` und `src/post.js` Aussehen
- `src/people.js` und `src/figure.js` Leute, `src/beasts.js` Tiere, `src/wheels.js` Wagen und Boote, `src/festival.js` Dorffest, `src/nav.js` Wege zu Fuß, `src/rig.js` Gelenke, `src/audio.js` Klang
- `src/input.js` Maus, Finger, Tasten, `src/row.js` Häuserzeilen, `src/snap.js` Einrasten und Andocken, `src/handles.js` Griffe, `src/overlay.js` Umrisse
- `src/villages.js` und `src/saves.js` mehrere Dörfer, `src/guide.js` erste Schritte, `src/photo.js` Fotomodus
- Dörfer werden automatisch im Browserprofil (IndexedDB) gesichert, zusätzlich gehen sie als Datei. `#neu` in der Adresse startet frisch und rührt kein gesichertes Dorf an.
- `src/build2.js` Kloster, Gasthof, Schmiede, Markthalle, Ruine, Steg, `src/between.js` Verbindungen zwischen Häusern, `src/join.js` zusammengewachsene Häuser

three.js (MIT) und die Schriften Grenze Gotisch und Alegreya Sans (OFL) liegen in `vendor/`.
