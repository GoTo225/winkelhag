// Flügel eines Hauses oder einer Scheune: der Spieler zieht eine Wand heraus. Gemerkt am Haus als it.fluegel = [{ s, l, b, k?, h? }], höchstens einer je Seite:
// s Seite (0 vorn, 1 rechts, 2 hinten, 3 links), l Länge vor der Wand, b Breite, k Platz auf der Wand (-1 linkes Ende, 0 Mitte, 1 rechtes Ende),
// h Stockwerke, wenn weniger als das Haus. Jeder Flügel ist innen ein eigener Bauplan, der im Haus steckt: join.js verschneidet die Dächer
// genau wie bei zwei Häusern, die ineinander stehen. Nach außen bleibt es ein Ding. Hier stehen nur die Maße.
import { local, hyp, clamp } from './util.js';
export const KURZ = 1, // darunter verschwindet der Flügel wieder
  LANG = 12,
  // schmaler geht es nicht, in den Anbau einer Scheune muss ein Tor passen
  schmal = (it) => (it.t === 'barn' ? 3.6 : 2.4);
const gut = (f) => f && [0, 1, 2, 3].includes(f.s) && [f.l, f.b].every(Number.isFinite);
// Länge der Wand auf Seite s, und wie weit sie von der Mitte steht
export const wand = (it, s) => (s % 2 ? it.d : it.w);
const tief = (it, s) => (s % 2 ? it.w : it.d) / 2;
// Breiter als das Haus tief ist wird kein Flügel, sonst ragte sein First über den des Hauses
export const breit = (it, s) => Math.max(Math.min(schmal(it), wand(it, s)), Math.min(wand(it, s), Math.min(it.w, it.d) * 1.08));
// Flügel mit gültigen Maßen: u Mitte längs der Wand (nach rechts, von außen gesehen), t0 und t1 von der Hausmitte nach außen
export function fluegel(it) {
  if ((it.t !== 'house' && it.t !== 'barn') || !it.w || !Array.isArray(it.fluegel)) return [];
  const o = [];
  for (const f of it.fluegel) {
    if (!gut(f) || o.some((q) => q.s === f.s)) continue;
    const b = clamp(f.b, Math.min(schmal(it), wand(it, f.s)), breit(it, f.s)),
      l = clamp(f.l, KURZ, LANG),
      T = tief(it, f.s),
      // vor der Traufe bis unter den First, vor dem Giebel nur ein Stück hinein
      ein = it.d > it.w === !(f.s % 2) ? Math.min(1.2, T) : T * 1.4;
    o.push({ s: f.s, l, b, k: clamp(f.k || 0, -1, 1), h: clamp(Math.round(f.h || it.h), 1, it.h), u: (clamp(f.k || 0, -1, 1) * (wand(it, f.s) - b)) / 2, t0: T - ein, t1: T + l });
  }
  return o;
}
// Ort eines Punkts auf der Wand s in Hauskoordinaten: u längs, t nach außen
export const ort = (s, u, t) => [[u, t], [t, -u], [-u, -t], [-t, u]][s];
// Jeder Flügel als eigenes kleines Haus. haus: Kennung des Ganzen
export function teile(it) {
  const c = Math.cos(it.rot || 0),
    n = Math.sin(it.rot || 0);
  return fluegel(it).map((f) => {
    const [x, z] = ort(f.s, f.u, (f.t0 + f.t1) / 2);
    return { t: it.t, id: it.id + (f.s + 1) / 8, haus: it.id, seed: ((it.seed || 0) + 7919 * (f.s + 1)) | 0, x: it.x + x * c + z * n, z: it.z - x * n + z * c, w: f.b, d: f.t1 - f.t0, h: f.h, rot: (it.rot || 0) + (f.s * Math.PI) / 2 };
  });
}
// Steht der Punkt in einem der Flügel? m = Rand
export function imFluegel(it, x, z, m = 0) {
  if (!it.fluegel) return false;
  const [a, b] = local(it, x, z);
  return fluegel(it).some((f) => {
    const [u, t] = [[a, b], [-b, a], [-a, -b], [b, -a]][f.s];
    return Math.abs(u - f.u) < f.b / 2 + m && t > 0 && t < f.t1 + m;
  });
}
// Umkreis samt Flügeln
export const umkreis = (it) => it.r || Math.max(hyp(it.w, it.d) / 2, ...fluegel(it).map((f) => hyp(Math.abs(f.u) + f.b / 2, f.t1)));
// Umriss des ganzen Hauses im Umlauf, in Hauskoordinaten
export function eckpunkte(it, m = 0) {
  const o = [],
    F = fluegel(it);
  for (const s of [0, 1, 2, 3]) {
    const f = F.find((q) => q.s === s),
      T = tief(it, s) + m,
      W = wand(it, s) / 2 + m;
    o.push(ort(s, -W, T));
    if (f) o.push(...[[f.u - f.b / 2 - m, T], [f.u - f.b / 2 - m, f.t1 + m], [f.u + f.b / 2 + m, f.t1 + m], [f.u + f.b / 2 + m, T]].map(([u, t]) => ort(s, u, t)));
  }
  // doppelte Ecken, wo ein Flügel bündig abschließt
  return o.filter((p, i) => hyp(p[0] - o[(i + 1) % o.length][0], p[1] - o[(i + 1) % o.length][1]) > 1e-6);
}
// Breite und Tiefe samt Flügeln, für den Platz einer Kopie
export const spanne = (it) => [1, 0].map((q) => (q ? it.w : it.d) + fluegel(it).reduce((a, f) => a + (f.s % 2 === q ? 2 * f.l : 0), 0));
