// Detailmodus, runde Wände: ein Teil entsteht wie für eine gerade Wand und wird danach um den Turm gebogen.
// Flaches folgt der Rundung ganz. Was weit vorsteht (Vorbau, Freitreppe), schmiegt sich hinten an und bleibt vorn gerade.
// Gebogen wird in ebenen Streifen: innerhalb eines Streifens bleibt alles eben, so liegt Gemaltes nie hinter seinem Grund.
import { M } from './geo.js';
import { clamp, smooth } from './util.js';
const NAH = 0.4, // bis hierher zählt etwas als flach
  FERN = 1.3; // ab hier ist nichts mehr gekrümmt
// Abbildung um einen Turm mit Halbmesser R. p(x, z) => [x, z, Drehung]
export function bogen(R) {
  const s = clamp(Math.sqrt(R * 0.09), 0.26, 0.6), // Breite der Streifen
    ss = (s * s) / (8 * R),
    q = (i, z) => {
      const t = ((i - 0.5) * s) / R,
        a = Math.sin(t),
        b = Math.cos(t);
      z = Math.max(z, -0.85 * R) + ss;
      const n = Math.min(z, NAH),
        f = smooth(NAH, FERN, z);
      return [a * (R + n), b * (R + n) - R + z - n + f * (1 - b) * (R + n)];
    };
  return {
    s,
    p(x, z) {
      const i = Math.floor(x / s + 0.5),
        t = x / s + 0.5 - i,
        a = q(i, z),
        b = q(i + 1, z);
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, ((i * s) / R) * (1 - smooth(NAH, FERN, z))];
    },
  };
}
// Vieleck l aus [x, y, z, u, v] an x = k schneiden, e: 1 behält rechts, -1 links
const teile = (l, k, e) => {
  const o = [];
  for (let i = 0; i < l.length; i++) {
    const p = l[i],
      q = l[(i + 1) % l.length],
      a = (p[0] - k) * e,
      b = (q[0] - k) * e;
    if (a >= 0) o.push(p);
    if (a * b < 0) o.push(p.map((v, j) => v + ((q[j] - v) * a) / (a - b)));
  }
  return o;
};
// Alles in g biegen, das um den Ursprung gebaut ist: Wand bei z = 0, davor +z
export function biege(g, B) {
  const D0 = g.D,
    n0 = g.n,
    [P0, A0, N0, S0, W0] = D0,
    { s } = B;
  const neu = (n) => (g.D = g.D.map((o, i) => new o.constructor(n * [12, 16, 6, 1, 1][i])));
  let cap = Math.ceil(n0 * 1.4) + 64;
  neu(cap);
  g.n = 0;
  const viereck = (q, l, wn) => {
    if (g.n >= cap) {
      const alt = g.D;
      neu((cap *= 2)).forEach((o, i) => o.set(alt[i]));
    }
    const [P, A, N, S, W] = g.D,
      i = g.n++;
    let zm = 0;
    for (let j = 0; j < 4; j++) {
      const e = B.p(l[j][0], l[j][2]),
        a = q * 16 + j * 4,
        c = B.p(A0[a], A0[a + 2]);
      P.set([e[0], l[j][1], e[1]], i * 12 + j * 3);
      A.set([c[0], A0[a + 1], c[1], A0[a + 3]], i * 16 + j * 4);
      zm += l[j][2] / 4;
    }
    const t = wn(zm),
      c = Math.cos(t),
      f = Math.sin(t),
      x = N0[q * 6],
      z = N0[q * 6 + 2];
    N.set(N0.subarray(q * 6, q * 6 + 6), i * 6);
    N[i * 6] = x * c + z * f;
    N[i * 6 + 2] = z * c - x * f;
    S[i] = S0[q];
    W[i] = W0[q];
    return i;
  };
  for (let q = 0; q < n0; q++) {
    const l = [0, 1, 2, 3].map((j) => [P0[q * 12 + j * 3], P0[q * 12 + j * 3 + 1], P0[q * 12 + j * 3 + 2], +(j === 1 || j === 2), +(j > 1)]),
      x0 = Math.min(l[0][0], l[1][0], l[2][0], l[3][0]),
      x1 = Math.max(l[0][0], l[1][0], l[2][0], l[3][0]),
      i0 = Math.floor(x0 / s + 0.5 + 1e-4),
      i1 = Math.floor(x1 / s + 0.5 - 1e-4),
      xm = (x0 + x1) / 2,
      k = Math.floor(A0[q * 16 + 3]),
      w = W0[q];
    if (i1 <= i0 || k === 3 || k === 4 || x1 - x0 < 0.05) {
      viereck(q, l, (z) => B.p(xm, z)[2]);
      continue;
    }
    if (k === 1 || w > 4) {
      // Scheiben, Ziegel und gemalte Muster gehören zu einem Viereck: ganz lassen, so weit nach vorn wie der Untergrund
      let v = 0;
      const a = B.p(x0, 0),
        b = B.p(x1, 0);
      for (let i = i0 + 1; i <= i1; i++) {
        const c = B.p((i - 0.5) * s, 0),
          t = clamp((c[0] - a[0]) / (b[0] - a[0] || 1));
        v = Math.max(v, c[1] - a[1] - (b[1] - a[1]) * t);
      }
      viereck(q, v < 0.09 ? l.map((e) => [e[0], e[1], e[2] + v]) : l, (z) => B.p(xm, z)[2]);
      continue;
    }
    for (let i = i0; i <= i1; i++) {
      let o = l;
      if (i > i0) o = teile(o, (i - 0.5) * s, 1);
      if (i < i1) o = teile(o, (i + 0.5) * s, -1);
      if (o.length < 3) continue;
      // die Ecke unten links bleibt vorn, damit Maserung und Kanten richtig herum liegen
      let a = 0;
      for (let j = 1; j < o.length; j++) if (o[j][3] + o[j][4] < o[a][3] + o[a][4] - 1e-6) a = j;
      o = [...o.slice(a), ...o.slice(0, a)];
      for (let j = 1; j < o.length - 1; j += 2) {
        const e = viereck(q, [o[0], o[j], o[j + 1], o[j + 2] || o[j + 1]], (z) => B.p(i * s, z)[2]);
        if (w === M.box) g.D[4][e] = 0; // sonst hätte jeder Streifen eigene helle Kanten
      }
    }
  }
  const p = (e) => {
      const q = B.p(e[0], e[2]);
      e[0] = q[0];
      e[2] = q[1];
      return q[2];
    },
    o = g.out;
  for (const e of o.smoke) p(e);
  for (const e of o.fire) p(e);
  for (const e of o.lamps) {
    const q = B.p(e[0], e[1]);
    e[0] = q[0];
    e[1] = q[1];
  }
  for (const a of o.anim) {
    const e = [...a.p],
      t = p(e);
    Object.assign(a, { p: e, r: (a.r || 0) + t });
  }
}
