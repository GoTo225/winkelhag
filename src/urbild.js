// Urbild einer Karte: Dinge und Boden, wie der Kartencode sie erzeugt. Damit stehen in Links nur die Unterschiede, siehe teilen.js.
// Läuft im Nebenfaden: das Erzeugen verstellt Meer und Gelände im Speicher und darf die offene Karte nicht berühren
import { STUFE } from './mass.js';
export const urbild = (karte) =>
  new Promise((ja, nein) => {
    const w = new Worker(new URL('./urbild-welt.js?gross=' + STUFE, import.meta.url), { type: 'module' }),
      ende = (f, v) => {
        clearTimeout(t);
        w.terminate();
        f(v);
      },
      t = setTimeout(() => ende(nein, Error('Urbild: Zeit')), 30000);
    w.onmessage = ({ data: d }) => (d.fehler ? ende(nein, Error('Urbild: ' + d.fehler)) : ende(ja, d));
    w.onerror = (e) => ende(nein, Error('Urbild: ' + e.message));
    w.postMessage(karte);
  });
