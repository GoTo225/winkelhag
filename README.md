# Winkelhag

Ein ruhiges Bauspiel für mittelalterliche Dörfer, inspiriert von Tiny Glade. Kein Ziel, kein Geld, kein Verlieren.

![Dorf im Abendlicht](docs/bilder/dorf.jpg)

Zieh mit der Maus Häuserzeilen, Stadtmauern, Flüsse und Burgen auf. Alles passt sich seiner Umgebung an: Häuser wachsen zusammen, Wege bekommen Brücken, Mauern bekommen Tore. Jedes Bauwerk sieht anders aus.

| | |
|---|---|
| ![Schloss auf einer Insel](docs/bilder/schloss.jpg) | ![Dorf bei Nacht](docs/bilder/nacht.jpg) |
| ![Dorf im Winter](docs/bilder/winter.jpg) | ![Baustelle mit Gerüst](docs/bilder/baustelle.jpg) |

## Einrichten

**Das brauchst du**

- Windows 10 oder 11
- [Node.js](https://nodejs.org) in der aktuellen LTS-Version (geprüft mit 24)
- Google Chrome oder Microsoft Edge in einer aktuellen Version
- eine Grafikkarte mit WebGPU. Fehlt WebGPU, läuft das Spiel auf WebGL 2 weiter, nur einfacher

Mehr musst du nicht installieren. Es gibt kein `npm install` und keinen Bauschritt, alle Bibliotheken liegen bei.

**1. Herunterladen**

```
git clone https://github.com/GoTo225/winkelhag.git
cd winkelhag
```

Das Repository ist privat, du brauchst also Zugriff. Ohne Git geht auch *Code › Download ZIP* auf GitHub.

**2. Starten**

Doppelklick auf `Winkelhag.cmd`. Das Spiel öffnet sich in einem eigenen Fenster. Der erste Start dauert etwas länger. Schließt du das Fenster, ist alles beendet. Internet brauchst du zum Spielen nicht.

**3. Aktualisieren**

```
git pull
```

Danach im Spiel einmal F5 drücken. Deine Karten bleiben erhalten.

**Andere Systeme:** `node server.mjs --no-open` startet nur den Server. Öffne dann `http://127.0.0.1:4517/` in Chrome oder Edge. Auf macOS und Linux ist das bisher nicht geprüft.

**Wenn etwas nicht klappt**

| Problem | Lösung |
|---|---|
| Im schwarzen Fenster steht, dass `node` nicht gefunden wurde | Node.js installieren und noch einmal starten |
| Es öffnet sich kein Spielfenster | Chrome oder Edge installieren, oder die Adresse oben von Hand öffnen |
| Es ruckelt | Oben auf das Reglersymbol klicken und eine niedrigere Bildqualität wählen |
| Es erscheint etwas anderes als das Spiel | Ein anderes Programm nutzt den Anschluss 4517. In der Eingabeaufforderung `set PORT=4600` eingeben, dann `node server.mjs`. Karten gehören zu ihrer Adresse und erscheinen unter dem neuen Anschluss nicht |

## Spielen

| Maus | Wirkung |
|---|---|
| Links | bauen, auswählen, aufziehen |
| Mausrad drücken und ziehen | Ansicht drehen und neigen |
| Maus am Rand oder rechts ziehen | Karte verschieben |
| Mausrad drehen | näher und weiter weg |
| Rechtsklick | Werkzeug weglegen |

`F11` Vollbild ohne Rand, `N` neue Karte, `Strg+S` Spielstand, `F` Fotomodus, `Strg+Z` rückgängig, `H` zeigt alle Tasten.

## Karten

![Neue Karte anlegen](docs/bilder/karten.jpg)

- **Landschaft und Größe wählen:** von der leeren Wiese über Küste und Insel bis zum fertigen Dorf.
- **Seed:** Eine Zahl oder ein beliebiges Wort bestimmt den Zufall. Der Kartencode, etwa `insel-gross-viele-482913`, enthält alle Angaben. Gleicher Code, gleiche Karte.
- **Spielstände:** Jede Karte kann beliebig viele haben. Gesichert wird außerdem laufend von selbst.

## Wo liegen meine Karten?

Im eigenen Browserprofil des Spiels unter `%LOCALAPPDATA%\Winkelhag`. Lösch diesen Ordner nicht, sonst sind sie weg. Unter *Karten* kannst du jede Karte als Datei sichern und auf einem anderen Rechner wieder öffnen.

## Technik

WebGPU mit three.js, alle Shader in TSL, reine JavaScript-Module ohne Bauschritt. Alle Modelle und Texturen entstehen im Code. Mehr dazu in [docs/TECHNIK.md](docs/TECHNIK.md).

three.js (MIT) und die Schriften Grenze Gotisch und Alegreya Sans (OFL) liegen in `vendor/`.
