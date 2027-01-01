// Was ist neu? Nach einem Update einmal als kleine Karte, in der Hilfe zum Nachlesen.
// Nur was man ausprobieren kann, kurz und aus Sicht der Spieler, neueste Fassung zuerst. Alles andere steht in CHANGELOG.md.
// v: 'neu' steht für die nächste Fassung, tools/version.mjs setzt die Nummer ein
import { VERSION } from './version.js';
export const NEUES = [
  {
    v: '1.5.0',
    l: [
      ['Scheunen formen', 'Wähl eine Scheune aus und zieh am Pfeil einer Wand. Der neue Flügel bekommt ein eigenes Tor.'],
      ['Festungen umbauen', 'Klick ein Stück Mauer an, dann schiebst du es oder ziehst es höher. Ein Plus setzt eine neue Ecke.'],
      ['Obere Burg versetzen', 'Klick die obere Burg an und schieb sie durch den Hof. Auch der Bergfried wächst, wenn du an ihm ziehst.'],
    ],
  },
  {
    v: '1.4.0',
    l: [
      ['Kirchen formen', 'Zieh die Seitenwand heraus, dann wächst ein Querhaus. Am Ende ziehst du den Chor länger.'],
      ['Stadtmauern formen', 'Klick ein Stück Mauer an. Du kannst es verschieben und für sich allein höher machen.'],
    ],
  },
  {
    v: '1.3.0',
    l: [
      ['Häuser mit Flügeln', 'Wähl ein Haus aus und zieh am Pfeil einer Wand. Hineinschieben nimmt den Flügel wieder weg.'],
      ['Stadtmauern von innen', 'Die Seite zum Dorf hat jetzt Bögen, Stützen und Fenster. Davor stehen Brennholz, Bänke und Obstbäume.'],
    ],
  },
  {
    v: '1.2.0',
    l: [
      ['Radierer', 'Er zeigt vorher, was verschwindet. Klick nimmt es weg, Ziehen radiert.'],
      ['Klänge der Natur', 'Bäche, Wind und Vögel kommen von dort, wo du sie siehst.'],
    ],
  },
  {
    v: '1.1.0',
    l: [
      ['Durchgänge und Fenster', 'Beim Verschönern schneidest du Öffnungen in ein Gebäude. Ein Weg findet von selbst hindurch.'],
      ['Umbauten', 'Fast jedes Gebäude hat eigene, zum Beispiel sechs Flügel für die Mühle.'],
    ],
  },
];
// Ohne Nummer liegt das Neue knapp über der jetzigen Fassung
const NEU = VERSION + '.1',
  zahl = (v) => [0, 1, 2, 3].reduce((a, i) => a * 1000 + (+String(v === 'neu' ? NEU : v).split('.')[i] || 0), 0);
// Das merkt sich das Spiel, wenn jemand die Karte gesehen hat
export const STAND = NEUES[0].v === 'neu' ? NEU : VERSION;
// Was seit der Fassung alt dazukam. Wer noch nie etwas gesehen hat, bekommt nur das Neueste
export const seit = (alt) => (alt ? NEUES.filter((n) => zahl(n.v) > zahl(alt)) : NEUES.slice(0, 1));
