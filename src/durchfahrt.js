// Durchfahrten unter Brücken. Beim Bau meldet jede Brücke ihre Öffnungen (g.out.durch), das Wasserraster prüft,
// ob dort tiefes Wasser ist, und die Boote fahren hindurch.
import { WL } from './shade.js';
import { hyp } from './util.js';
export const SEICHT = 6; // Abstand zum Ufer (Zellen mal 3), den ein Ruderboot braucht
export const FREI = 0.98; // so viel Luft über dem Wasser braucht ein Ruderer, der sich duckt
// Ungerade Zahl von Bögen: Ein Pfeiler in der Flussmitte ließe keinem Boot Platz
export const boegen = (L, weite) => 2 * Math.max(0, Math.round((L / weite - 1) / 2)) + 1;
// Öffnung zwischen a und b entlang des Wegs, B halbe Breite der Brücke, unter(u): Höhe der Unterkante in der Welt
export function oeffnung(g, m, a, b, B, unter) {
  const l = [];
  for (let u = a + 0.95; u <= b - 0.95 + 1e-6; u += 0.4) {
    const h = Math.min(unter(u - 0.28), unter(u), unter(u + 0.28)) - WL;
    if (h < FREI || Math.min(unter(u - 0.75), unter(u + 0.75)) - WL < 0.55) continue;
    const q = m.at(u, 0, 0);
    l.push([q[0], q[2], h]);
  }
  if (!l.length) return;
  const p = m.at((a + b) / 2, 0, -1),
    q = m.at((a + b) / 2, 0, 1),
    d = hyp(q[0] - p[0], q[2] - p[2]) || 1;
  (g.out.durch ??= []).push({ l, w: b - a, nx: (q[0] - p[0]) / d, nz: (q[2] - p[2]) / d, B });
}
// Welche Öffnungen taugen? nav: Raster mit fertigem Wasserabstand wd und tiefem Grund w0.
// Ergebnis je Tor: Mitte x, z, Richtung nx, nz, Höhe h und auf beiden Seiten eine Stelle e[0], e[1], an der Boote ansetzen.
// s, v dazu: wie weit draußen und wie weit neben der Achse sie liegt, denn der Fluss läuft oft schräg unter der Brücke durch
export function* tore(W, nav) {
  const T = [];
  for (const p of W.paths)
    for (const o of W.M.get(p.id)?.out?.durch || []) {
      yield; // jede Brücke in einem eigenen Häppchen
      let best = null;
      const aus = o.B + 0.6;
      for (const [x, z, h] of o.l) {
        const at = (s, v) => nav.k(x + o.nx * s + o.nz * v, z + o.nz * s - o.nx * v),
          frei = (s, v) => [-0.5, 0, 0.5].every((e) => nav.w0[at(s, v + e)] > 0 && (Math.abs(s) < o.B + 1.2 || nav.wd[at(s, v + e)] > 0));
        let ok = true;
        for (let s = -aus; s <= aus && ok; s += 0.3) ok = frei(s, 0);
        if (!ok) continue;
        const e = [-1, 1].map((r) => {
          let b = null;
          for (let s = aus + 0.7; s < o.B + 5; s += 0.4)
            for (let v = -3; v <= 3; v += 0.5) {
              const d = nav.wd[at(r * s, v)],
                c = Math.min(d, 11) * 0.5 - Math.abs(v) * 0.8 - s * 0.6;
              if (d < SEICHT || Math.abs(v) > (s - aus) * 0.9 + 0.1 || (b && c <= b.c)) continue;
              let k = true;
              for (let t = 0; t <= 1 && k; t += 0.125) k = frei(r * (aus + (s - aus) * t), v * t);
              if (k) b = { c, s: r * s, v };
            }
          return b;
        });
        if (!e[0] || !e[1]) continue;
        const c = e[0].c + e[1].c + Math.min(h, 2) * 3;
        if (!best || c > best.c) best = { c, x, z, h, w: o.w, B: o.B, aus, nx: o.nx, nz: o.nz, id: p.id, sv: e, e: e.map(({ s, v }) => [x + o.nx * s + o.nz * v, z + o.nz * s - o.nx * v]), wer: null };
      }
      if (best) T.push(best);
    }
  return T;
}
// Abstand von der Achse, den ein Boot bei u halten soll
export const spur = (t, u) => {
  const e = t.sv[u > 0 ? 1 : 0],
    a = Math.abs(u) - t.aus;
  return a <= 0 ? 0 : (e.v * Math.min(1, a / (Math.abs(e.s) - t.aus)));
};
