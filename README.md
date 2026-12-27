# Winkelhag

Ein ruhiges Bauspiel für mittelalterliche Dörfer, inspiriert von Tiny Glade. Kein Ziel, kein Geld, kein Verlieren.

**Starten:** Doppelklick auf `Winkelhag.cmd` (braucht Node und Chrome oder Edge). Ohne Internet spielbar.

**Maus:** links bauen und auswählen, Mausrad gedrückt dreht, Fensterrand oder rechts ziehen schiebt die Karte, Rechtsklick legt das Werkzeug weg, `Strg+S` sichert einen Spielstand.

## Grafik

Das Spiel zeichnet mit WebGPU (three.js 0.188, `WebGPURenderer`). Alle Shader sind in TSL geschrieben, GLSL gibt es nicht mehr. Fehlt WebGPU, läuft es auf WebGL 2 weiter, dort startet es beim ersten Mal langsamer, und statt Sonnenstrahlen gibt es gleichmäßigen Dunst. `#webgl` in der Adresse erzwingt diesen Weg zum Testen.

- `src/shade.js` Mauern, Dächer, Fenster, Licht und Schatten, dazu die gemeinsamen Werte `U`. `src/boden.js` Wiese, Pflaster und Wasser
- `src/post.js` Kantenglättung, Umgebungsschatten, Leuchten, Unschärfe, Farbstimmung. `src/fx-shade.js` und `src/festival-shade.js` Teilchen und Fest
- `src/gras.js` Gras und Blumen, `src/sieb.js` sortiert auf der Grafikkarte aus, was nicht im Bild ist
- Kartengröße: `src/mass.js` legt sie beim Laden fest (`?gross=1` und `?gross=2` zum Testen). Feste Radien heißen überall r + `MEHR`. Auf großen Karten prüfen Gras und kleine Pflanzen nur Gruppen zu 64 aus sichtbaren Kacheln (`auswahl` in `src/gras.js`, `waehle` in `src/plants.js`), Gelände, Kronenbild und Schattenbäume rechnen nur den geänderten oder sichtbaren Teil nach. Ein Rechenschritt darf höchstens acht Puffer haben
- `src/lod.js` lässt aus der Ferne weg, was man nicht sieht. `src/ruhe.js` frischt Ruhendes nicht in jedem Bild auf
- `src/post.js`, `src/ruhe.js` und `src/main.js` (Programme beim Laden nebeneinander übersetzen) greifen in das Innere von three.js 0.188 ein. Fehlt dort etwas, nehmen sie den normalen Weg. Nach einem Update von three.js alle drei prüfen
- Neue Werkstoffe beim Laden einmal mitzeichnen, sonst ruckelt ihr erster Auftritt (Beispiel: `vor` in `src/fx.js`)
- three.js wirft ein Programm weg, sobald niemand mehr damit gezeichnet wird. Darum bleiben die Steinchen aus `warm` in `src/world.js` unsichtbar liegen. Eckenwerte für Baustellen über `takt` (`src/geo.js`) anlegen, `Uint16Array` tauscht three.js beim Hochladen aus und baut das Programm dann doppelt
- Umbauten über mehrere Bilder (`plan` in `src/nav.js` und `src/wheels.js`) rechnen auf einem zweiten Satz Felder und tauschen am Ende in einem Zug. Was bei gleitendem Gelände entstand (`fliesst` in `src/world.js`), kommt bei Ruhe neu, sonst hinge die Form von der Zahl der Bilder ab
- Tiefe der Wände: `relief` in `src/shade.js` macht aus Höhen in Metern Kippung, Schatten und Farbe. Wie weit sie reicht, steht als `rel` je Stufe in `Q` (`src/main.js`), flott und WebGL 2 haben keine. Neue Höhen immer über `kipp` anschließen, dann stehen sie nur einmal im Programm
- `mat2` und `mat3` aus reinen Zahlen liest TSL zeilenweise, GLSL spaltenweise

## Dateien

- `src/land.js` Flüsse, Seen und Hügel als Dinge, die das Gelände formen. `src/terrain.js` lässt die Höhen weich in die neue Form gleiten
- `src/square.js` Plätze und alle Pflastermuster
- `src/sea.js` das Meer mit seiner Küste, `src/magic.js` Funken, Töne und Geisterhand beim Bauen
- `src/extra.js` Anschluss für eigene Bereiche: `src/fort.js` Befestigungen, `src/harbor.js` Hafen (`src/harbor-waren.js` die Arbeiter mit ihrer Ware, `src/ware.js` Säcke, Kisten, Fässer und Körbe), `src/ships.js` Schiffe
- `src/rathaus.js` Rathaus, Zunfthaus, Uhrturm, Badehaus, Kornhaus und Schule: `src/rathaus-bau.js` und `src/rathaus-stadt.js` bauen, `src/rathaus-teile.js` hat Giebel, Türme, Treppen, Lauben, Uhren und Zunftzeichen, `src/rathaus-front.js` gliedert Fronten und Hangsockel, `src/rathaus-sparen.js` spart Unsichtbares und kennt die leichte Fassung
- `src/zierde.js` Schmuck für Plätze, Höfe und Gärten: Auswahl, Sorten und Menü Deko. Gebaut wird in `src/zierde-brunnen.js` (Brunnen, Waschplatz), `src/zierde-denkmal.js`, `src/zierde-fest.js` (Linde, Maibaum, Bühne, Banner, Zelte), `src/zierde-markt.js` (Stände, Backofen) und `src/zierde-garten.js` (Lauben, Sitzplätze, Blumen, Holz, Wäsche, Tauben, Laternen), Bausteine in `src/zierde-teile.js`. Neue Art: eine Zeile in `ART`
- `src/umland.js` Brücken mit Aufbau und Bauten im Umland: `src/umland-bruecke.js` Krämerbrücke, gedeckte Brücke und Turmbrücke (Feld `ba` am Weg), `src/umland-aqua.js` Aquädukt, `src/umland-berg.js` Bergwerk und Steinbruch samt Gelände, `src/umland-bau.js` Wachturm und Zollhaus, `src/umland-spar.js` spart verdeckte Flächen und baut die leichte Fassung beim Ziehen
- `src/church.js` Kirchen und Buntglasfenster (die Bilder im Glas malt `src/shade.js`)
- `src/kapelle.js` stille Orte: Kapelle und Rundkapelle, dazu die Anmeldung für `src/stabkirche.js` Stabkirche mit Drachenköpfen, `src/friedhof.js` Friedhof und Steinkreis (folgen dem Gelände, kein Rohbau, siehe `offen` in `src/extra.js`), `src/waldhaus.js` Einsiedelei, Baumhaus und Hexenhaus. `src/kapelle-teile.js` Gemeinsames: Kerzen, Laternen, Dachreiter, alte Bäume, verbogene Rahmen
- `src/house.js` Gebäude, `src/lines.js` Wege, Brücken, Mauern, Tore, `src/props.js` Deko und Felder, `src/nature.js` Bäume, `src/plants.js` Blumen, Schilf, Felsen, `src/fx.js` Rauch und Partikel, `src/birds.js` Vögel, `src/sky.js` und `src/post.js` Licht und Bildwirkung
- `src/world.js` erkennt, was sich in der Nachbarschaft ändert, und baut nur das neu
- `src/site.js` Baustelle: Bauablauf, Gerüst, Kran, Richtkranz. `src/crew.js` Bauleute, Staub und Hammerschläge
- `src/gen.js` Zufallsdorf, `src/life.js` Wetter, Rauch und der Takt fürs Leben im Dorf, `src/shade.js` und `src/post.js` Aussehen
- `src/people.js` und `src/figure.js` Leute, `src/beasts.js` Tiere, `src/wheels.js` Wagen und Boote, `src/festival.js` Dorffest, `src/nav.js` Wege zu Fuß, `src/rig.js` Gelenke, `src/audio.js` Klang
- `src/input.js` Maus, Finger, Tasten, `src/row.js` Häuserzeilen, `src/snap.js` Einrasten und Andocken, `src/handles.js` Griffe, `src/overlay.js` Umrisse
- `src/villages.js` und `src/saves.js` Karten und Spielstände, `src/karten.js` Landschaften für neue Karten samt Skizze (alles gewöhnliche Dinge: Fluss, See, Hügel, Meer, Bäume), `src/guide.js` erste Schritte, `src/photo.js` Fotomodus, `src/vollbild.js` randloses Vollbild (F11, wird gemerkt)
- Karten werden automatisch im Browserprofil (IndexedDB) gesichert, zusätzlich gehen sie als Datei. Spielstände liegen in denselben Tabellen mit `art: 'stand'` und `von` (Karte). `#neu` in der Adresse startet frisch und rührt kein gesichertes Dorf an.
- `src/build2.js` Kloster, Gasthof, Schmiede, Markthalle, Ruine, Steg, `src/between.js` Verbindungen zwischen Häusern, `src/join.js` zusammengewachsene Häuser
- `src/werk.js` Handwerk: Menü, Auswahl und Gischt. Gebaut wird in `src/werk-wasser.js` (Wassermühle, Sägemühle), `src/werk-hof.js` (Töpferei, Färberei, Gerberei) und `src/werk-wald.js` (Köhlerei, Wagnerei), gemeinsame Bausteine in `src/werk-teile.js`
- `src/hof.js` Bauernhof: meldet alles an. `src/hof-plan.js` teilt Gutshof, Ställe, Garten und Obstwiese auf, `src/hof-haus.js` baut die Gebäude, `src/hof-garten.js` Hofplatz, Koppel, Beete und Obst, `src/hof-teile.js` Kleinteile (Zaun, Hoftor, Heu, Mist), `src/hof-leben.js` die Tiere in ihren Gehegen

three.js (MIT) und die Schriften Grenze Gotisch und Alegreya Sans (OFL) liegen in `vendor/`.
