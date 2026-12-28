// Aus einem Weg oder einer Mauer ein Stück herausradieren, ohne dass sich der Rest rührt. Rechnet nur mit Punkten.
import { hyp, sample } from './util.js';
const KURZ = 1.3, // kürzere Reste gehen mit
  GENAU = 0.09, // so weit darf der Rest neben der alten Linie liegen
  NAH = 26; // weiter vom Schnitt weg ändert sich nichts
const neben = (p, a, b) => {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    t = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return hyp(a.x + dx * t - p.x, a.z + dz * t - p.z);
};
// so wenige Punkte wie möglich, höchstens e daneben
const duenn = (l, e) => {
  let m = e,
    k = 0;
  for (let i = 1; i < l.length - 1; i++) {
    const d = neben(l[i], l[0], l.at(-1));
    if (d > m) (m = d), (k = i);
  }
  return k ? [...duenn(l.slice(0, k + 1), e).slice(0, -1), ...duenn(l.slice(k), e)] : [l[0], l.at(-1)];
};
const rund = (q) => [Math.round(q.x * 1000) / 1000, Math.round(q.z * 1000) / 1000];
// Rest von Stelle i bis j der Kurve s. Fern vom Schnitt bleiben die eigenen Punkte, davor liegen neue auf der Kurve:
// so viele eigene wie möglich, solange die Linie dort bleibt, wo sie war. wo: Stelle jedes eigenen Punkts auf der Kurve
function rest(pts, wo, s, i, j) {
  const vorn = i > 0,
    hinten = j < s.length - 1,
    e = pts.map((_, k) => k).filter((k) => wo[k] >= i + (vorn ? 3 : 0) && wo[k] <= j - (hinten ? 3 : 0)),
    bau = (a, b) => {
      const E = e.slice(a, e.length - b),
        kurve = (u, v) => duenn(s.slice(u, v + 1), 0.03).map(rund);
      if (!E.length) return kurve(i, j);
      const v = wo[E[0]],
        n = wo[E.at(-1)],
        // von der Mitte zum nächsten Punkt an liegt die Kurve frei
        x = vorn ? Math.max(i, v - Math.max(4, (v - (wo[E[0] - 1] ?? 0)) >> 1)) : 0,
        y = hinten ? Math.min(j, n + Math.max(4, ((wo[E.at(-1) + 1] ?? s.length - 1) - n) >> 1)) : 0;
      return [...(vorn ? (x > i ? kurve(i, x) : [rund(s[i])]) : []), ...E.map((k) => [...pts[k]]), ...(hinten ? (y < j ? kurve(y, j) : [rund(s[j])]) : [])];
    },
    fehler = (l, ende) => {
      const q = sample(l, 0.5),
        L = q.at(-1).s;
      let m = 0;
      for (const p of q) {
        if ((ende ? L - p.s : p.s) > NAH) continue;
        // die Stelle auf der alten Kurve liegt etwa gleich weit vom Schnitt
        const k = Math.round((ende ? s[j].s - (L - p.s) : s[i].s + p.s) / 0.25);
        let d = 1e9;
        for (let n = Math.max(i, k - 16); n < Math.min(j, k + 16); n++) d = Math.min(d, neben(p, s[n], s[n + 1]));
        m = Math.max(m, d);
      }
      return m;
    };
  let a = 0,
    b = 0,
    l = bau(0, 0);
  if (l.length < 2) return [rund(s[i]), rund(s[j])];
  while (vorn && a + b < e.length && fehler(l, false) > GENAU) l = bau(++a, b);
  while (hinten && a + b < e.length && fehler(l, true) > GENAU) l = bau(a, ++b);
  return l;
}
// Linie ohne die Stellen, auf die weg(q) zutrifft. Liefert die Punkte der Reste, null: nichts getroffen
export function teile(pts, weg) {
  const s = sample(pts, 0.25),
    da = s.map((q) => !weg(q)),
    o = [];
  if (da.every(Boolean)) return null;
  // eigener Punkt -> nächste Stelle auf der Kurve, der Reihe nach
  let von = 0;
  const wo = pts.map((p, k) => {
    if (!k) return 0;
    if (k === pts.length - 1) return s.length - 1;
    let b = 1e9,
      j = von;
    for (let i = von; i < s.length; i++) {
      const d = hyp(s[i].x - p[0], s[i].z - p[1]);
      if (d < b) (b = d), (j = i);
      else if (d > b + 6) break;
    }
    return (von = j);
  });
  for (let i = 0; i < s.length; i++) {
    if (!da[i]) continue;
    let j = i;
    while (j + 1 < s.length && da[j + 1]) j++;
    if (s[j].s - s[i].s >= KURZ) o.push([rest(pts, wo, s, i, j), i, j]);
    i = j;
  }
  // Ein Ring bekommt nur eine Lücke und bleibt ein Stück
  const a = pts[0],
    z = pts.at(-1);
  if (o.length > 1 && hyp(a[0] - z[0], a[1] - z[1]) < 0.02 && !o[0][1] && o.at(-1)[2] === s.length - 1) {
    const e = o.pop()[0];
    e[e.length - 1] = [z[0], z[1], 1];
    o[0][0] = [...e, ...o[0][0].slice(1)];
  }
  return o.map((q) => q[0]);
}
