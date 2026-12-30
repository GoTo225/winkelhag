// Was der Spieler an welchem Ding angeboten bekommt. Ein Maibaum braucht keine Haustür, ein Zaun keine Gaube.
// Hier steht nur, was die Leiste und das Feld rechts zeigen. Was schon gesetzt und gespeichert ist, bleibt und lässt sich weiter ändern.
import { M } from './geo.js';
// w: Wand für Schmuck, h: Haus mit Räumen dahinter (Fenster, kleine Türen, Öffnungen), t: hoch genug für Tore und Vorbauten,
// d: Dach, auf dem Gauben Platz haben, f: First oder Spitze, o: Flächen für neue Oberflächen
const ALLES = 'whtdfo',
  HAT = {
    // Bauten, denen etwas fehlt
    ruin: 'whto',
    market: 'wdfo',
    werft: 'wdfo',
    heuschober: 'wdfo',
    wacht: 'whdfo',
    baumhaus: 'whdfo',
    stelzenhaus: 'whdfo',
    bruch: 'wdfo',
    koehler: 'fo',
    mole: 'wdf',
    aqua: 'wo',
    terr: 'wo',
    friedhof: 'wo',
    wall: (it) => (['zaun', 'hecke'].includes(it.kind) ? '' : 'wo'),
    fleet: 'wo',
    // Plätze, Gärten und Ufer
    ...Object.fromEntries(['moat', 'obstwiese', 'bauerngarten', 'irrgarten', 'turnier', 'gauklerlager', 'steinkreis', 'kai', 'anleger', 'jetty', 'hafenkran'].map((t) => [t, ''])),
    // Zierde: manches trägt ein Dach mit Spitze oder besteht aus Stein
    zBrunnen: 'o',
    zDenkmal: 'o',
    zZieh: 'fo',
    zOfen: 'fo',
    zPavillon: 'fo',
    zWasch: 'f',
    zLaube: 'f',
  },
  // Hängt an Räumen, Traufen und Decken, nicht an einer freien Mauer
  RAUM = new Set(['regenrinne', 'markise', 'flaschenzug', 'uhr']),
  // Braucht viel Wand
  GROSS = new Set(['haustuer', 'doppeltuer', 'ladentuer', 'torbogen', 'scheunentor', 'aussentreppe', 'treppenzug', 'windfang', 'laube', 'erker', 'balkon']),
  TUER = new Set(['Türen und Tore', 'Fenster', 'Treppen und Vorbauten']);
export function hat(it, was) {
  const h = HAT[it.t] ?? (it.t[0] === 'z' && it.t[1] === it.t[1]?.toUpperCase() ? '' : it.t === 'deco' ? (['well', 'fountain', 'shrine'].includes(it.k) ? 'o' : '') : ALLES);
  return (typeof h === 'function' ? h(it) : h).includes(was);
}
// Gehört das Teil aus dem Katalog an dieses Ding?
export function passend(it, t) {
  if (t.ort === 'boden') return true;
  if (t.ort === 'dach') return hat(it, 'd');
  if (t.ort === 'first') return hat(it, 'f');
  if (GROSS.has(t.k)) return hat(it, 't');
  return TUER.has(t.gruppe) || RAUM.has(t.k) ? hat(it, 'h') : hat(it, 'w');
}
// ---------- Feld rechts ----------
const OHNEDACH = new Set(['ruin', 'bauerngarten', 'pilzhaus', 'turnier', 'koehler', 'gauklerlager', 'leuchtturm', 'irrgarten', 'obstwiese']);
export const dachwahl = (it) => !OHNEDACH.has(it.t) && !(it.t === 'tower' && it.top === 'zinnen');
// Trägt das fertige Modell Putz? Nur dann ändert die Putzfarbe etwas. null: steht noch nicht
const PUTZ = new WeakMap();
export function putz(g) {
  const C = g?.attributes.color?.array;
  if (!C) return null;
  let p = PUTZ.get(g);
  if (p === undefined) {
    let n = 0;
    for (let q = 3, e = g.userData.n * 16; q < e && n < 9; q += 16) if (Math.abs(C[q]) - 1 === M.putz) n++;
    PUTZ.set(g, (p = n > 8));
  }
  return p;
}
