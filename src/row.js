// Häuserzeilen: aus einer gezogenen Linie wird eine Reihe zusammengewachsener Häuser. Rechnet nur, baut nichts.
import { rng, hyp, clamp, inside, sample, FOOT } from './util.js';
import { MEHR } from './mass.js';
import { WL } from './shade.js';
import * as J from './join.js';
export const STREET = 0.55, // Abstand Hauswand zu Wegrand
  LEAST = 3.5; // schmaler wird kein Haus in der Zeile
const MAX = 44,
  STEP = 0.25,
  STILL = 0.06; // kleinere Knicke gleicht die Zeile aus
// Handlinie glätten. Nur die letzten Punkte bewegen sich noch, alles davor bleibt liegen
export const curve = (raw) =>
  sample(
    raw.map((p, i) => {
      const a = raw[i - 1],
        b = raw[i + 1];
      return !a || !b || p[2] ? p : [(a[0] + p[0] * 2 + b[0]) / 4, (a[1] + p[1] * 2 + b[1]) / 4];
    }),
    STEP,
  );
// Linie seitlich versetzen. k: 1 links, -1 rechts der Laufrichtung
export const beside = (pts, off, k) => pts.map((p) => ({ x: p.x - p.tz * off * k, z: p.z + p.tx * off * k, tx: p.tx, tz: p.tz }));
// Straße neben p: Bauflucht auf dieser Seite, dazu die Stelle darauf
export function street(W, p, reach = 3.6) {
  let b = null;
  for (const q of W.paths)
    q.pts.forEach((s, i) => {
      const d = hyp(s.x - p.x, s.z - p.z) - q.w / 2;
      if (d < (b ? b.d : reach)) b = { d, q, i, k: (p.x - s.x) * -s.tz + (p.z - s.z) * s.tx > 0 ? 1 : -1 };
    });
  return b;
}
export const nearest = (pts, p) => {
  let m = 0,
    b = 1e9;
  pts.forEach((s, i) => {
    const d = hyp(s.x - p.x, s.z - p.z);
    if (d < b) {
      b = d;
      m = i;
    }
  });
  return m;
};
// Vordere Hausecke in der Nähe: dort geht eine Zeile weiter
export function frontCorner(W, p, reach = 1.9) {
  let b = null;
  for (const o of W.items) {
    if (o.t !== 'house' || !o.w) continue;
    const c = Math.cos(o.rot || 0),
      s = Math.sin(o.rot || 0);
    for (const e of [-1, 1]) {
      const u = (e * o.w) / 2,
        v = o.d / 2,
        x = o.x + u * c + v * s,
        z = o.z - u * s + v * c,
        d = hyp(x - p.x, z - p.z);
      if (d < (b ? b.d : reach)) b = { d, x, z, rot: o.rot || 0, o };
    }
  }
  return b;
}
// Maße und Zufallszahl des i-ten Hauses. Stehen fest, sobald sie einmal gewürfelt sind
export function plots(seed, o) {
  const l = [];
  return (i) => {
    while (l.length <= i) {
      const n = l.length,
        r = rng(seed, n, 71),
        a = l[n - 1],
        b = l[n - 2],
        q = { w: r.p([4.5, 5, 5.6, 6.2, 7]) + r.r(-0.3, 0.4), d: r.r(5.6, 7.6), up: r.p([-1, 0, 0, 0, 1, 1]), in: r.is(0.3) ? r.r(0.05, 0.22) : 0 };
      if (a && Math.abs(a.w - q.w) < 0.5) q.w += q.w > 5.6 ? -0.9 : 0.9;
      if (a && b && a.up === q.up && b.up === q.up) q.up = q.up > 0 ? 0 : 1;
      const it = (s) => ({ ...o, w: q.w, d: q.d, h: 2 + q.up, seed: s });
      let best = 9;
      for (let k = 0; k < 9; k++) {
        const s = r.i(1e6),
          v = J.kin && a ? J.kin(it(s), a.it) + (b ? J.kin(it(s), b.it) * 0.5 : 0) : 0;
        if (v < best) {
          best = v;
          q.it = it(s);
        }
        if (!v) break;
      }
      l.push(q);
    }
    return l[i];
  };
}
// Passt das Haus hierhin? mine: Dinge dieser Zeile, own: Weg, an dem sie steht
function fits(W, it, mine, own, done) {
  const T = W.T,
    c = Math.cos(it.rot),
    s = Math.sin(it.rot),
    at = (u, v) => [it.x + u * c + v * s, it.z - u * s + v * c],
    a = it.w / 2 - 0.5,
    b = it.d / 2 - 0.5,
    P = [];
  for (const u of [-1, 0, 1]) for (const v of [-1, -0.3, 0.4, 1]) P.push(at(u * a, v * b));
  if (P.some((p) => hyp(p[0], p[1]) > 64 + MEHR)) return false;
  for (const p of [at(0, 0), at(-a, b), at(a, b)]) if (T.h(p[0], p[1]) < WL - 0.15) return false;
  const near = (o) => hyp(o.x - it.x, o.z - it.z) < 24;
  for (const o of W.items)
    if (FOOT[o.t] && !mine.has(o.id) && near(o) && (P.some((p) => inside(o, p[0], p[1])) || inside(it, o.x, o.z))) return false;
  for (const o of done) if (P.some((p) => inside(o, p[0], p[1], -0.35))) return false;
  for (const p of W.paths) if (!mine.has(p.id) && p.pts.some((q) => near(q) && inside(it, q.x, q.z, p.id === own ? -0.35 : p.w / 2 - 0.25))) return false;
  for (const o of W.items) if (o.t === 'wall' && o.pts.length > 1 && sample(o.pts, 0.8).some((q) => near(q) && inside(it, q.x, q.z, -0.6))) return false;
  return true;
}
// Häuser entlang der Bauflucht line aufreihen. k: auf welcher Seite die Vorderseiten liegen
export function lots(W, line, k, { plot, o, h, mine, own, done = [] }) {
  const out = [];
  let A = line[0],
    j = 0,
    ang = null;
  const end = line.length - 1;
  for (let i = 0; i < MAX && j < end; ) {
    const q = plot(i),
      put = (w) => {
        let n = j;
        while (n < end && hyp(line[n].x - A.x, line[n].z - A.z) < w) n++;
        const B = line[n],
          l = hyp(B.x - A.x, B.z - A.z);
        if (l < LEAST) return null;
        let a = Math.atan2(B.z - A.z, B.x - A.x);
        if (ang !== null) {
          const t = Math.atan2(Math.sin(a - ang), Math.cos(a - ang));
          if (Math.abs(t) < STILL) a = ang;
          else if (Math.abs(t) > 1.2) return null;
        }
        const ux = Math.cos(a),
          uz = Math.sin(a),
          nx = -uz * k,
          nz = ux * k,
          W0 = Math.min(w, l),
          back = q.d / 2 + (n < end || w === q.w ? q.in : 0);
        return {
          n,
          a,
          to: { x: A.x + ux * W0, z: A.z + uz * W0 },
          it: { ...o, x: A.x + (ux * W0) / 2 - nx * back, z: A.z + (uz * W0) / 2 - nz * back, rot: Math.atan2(nx, nz), w: W0, d: q.d, h: clamp(h + q.up, 1, 6), seed: q.it.seed },
        };
      };
    let g = put(q.w);
    if (g && !fits(W, g.it, mine, own, [...done, ...out])) {
      g = put(LEAST + 0.2);
      if (g && !fits(W, g.it, mine, own, [...done, ...out])) g = null;
    }
    if (g) {
      out.push(g.it);
      A = g.to;
      j = g.n;
      ang = g.a;
      i++;
    } else {
      // Kreuzung, Wasser oder Nachbar: weiterrücken
      j = Math.min(end, j + 2);
      A = line[j];
      ang = null;
    }
  }
  return out;
}
