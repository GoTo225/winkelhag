// Detailmodus: hoch gelegene Treppen und Rampen. Statt eines Blocks bis zum Boden trägt sie Mauerwerk mit Bögen,
// die mit dem Lauf steigen. Breite w, der Lauf geht gerade von der Wand weg (o nach außen, v hoch).
import { P, stoneC, steinig, lerp, clamp, stufen } from './zutat-teile.js';
import { bruestung } from './rathaus-teile.js';
export const HOCH = 1.5; // ab dieser Höhe lohnen Bögen
// Seite des Laufs: u nach außen, o zur Seite. e: -1 links, 1 rechts
const seite = (m, w, e) => ({ at: (u, v, o) => m.at(e * (w / 2 + o), v, u) });
// Mauerwerk unter der Linie (o0, y0) bis (o1, y1), davor waagrecht ab der Wand
function unterbau(z, w, o0, o1, y0, y1) {
  const { g, m, r, S } = z,
    D = 0.16, // so dick liegen Stufen und Platten obenauf
    V = seite(m, w, -1),
    tief = (o) => Math.min(z.h(-w / 2, o), z.h(0, o), z.h(w / 2, o)),
    top = (u) => lerp(y0, y1, clamp((u - o0) / (o1 - o0))) - D,
    un = Math.min(y1, tief(0.3), tief((o0 + o1) / 2), tief(o1)) - 0.35,
    pf = 0.42,
    op = [],
    bogen = (a, b) => {
      const c = (a + b) / 2,
        oben = top(b - pf / 2) - 0.42,
        gr = Math.max(tief(a), tief(c), tief(b)),
        R = Math.min((b - a - pf) / 2, oben - gr - 0.3);
      if (R < 0.3) return;
      const k = oben - R - un; // Kämpfer über der Unterkante
      op.push({ u: c, w: 2 * R, v: un, h: oben - un, R, sp: oben - R, half: (y) => (y < k ? R : Math.sqrt(Math.max(0, R * R - (y - k) ** 2))) });
    },
    n = Math.max(1, Math.round((o1 - o0) / 1.75));
  if (o0 > 0.95) bogen(-0.1, o0 + 0.12);
  for (let i = 0; i < n; i++) bogen(lerp(o0, o1, i / n), lerp(o0, o1, (i + 1) / n));
  const gross = clamp((y0 - y1 - 2) / 5);
  P.stone(g, V, o1, un, y0 - D, op, S.sc, r, {
    both: true,
    t: w,
    row: lerp(0.3, 0.5, gross),
    len: lerp(0.62, 0.95, gross),
    // eine halbe Lage tiefer, sonst stoßen die Ecken der Lagen durch Stufen und Platten
    lim: (v) => [-0.1, clamp(o0 + ((y0 - D - v - 0.22) / (y0 - y1)) * (o1 - o0), 0, o1)],
  });
  steinig(g, () => {
    for (const o of op) {
      g.arc(V, o.u, o.sp, o.R - 0.01, o.R + 0.24, 0, Math.PI, Math.max(5, Math.round(o.R * 11)), -w - 0.09, 0.09, () => stoneC(r, S.lt, 0.5));
      // Kämpfersteine
      for (const s of [-1, 1]) g.hx(V, o.u + s * (o.R + 0.09) - 0.14, o.u + s * (o.R + 0.09) + 0.14, o.sp - 0.13, o.sp, -w - 0.12, 0.12, stoneC(r, S.lt, 0.4));
    }
  });
}
// Treppe von der Schwelle bis zum Boden. podest: Tiefe des Absatzes vor der Tür, gel: Art der Brüstung, fuss: runde Stufen unten
export function hochtreppe(z, { w = 1.35, podest = 0, gel = 1, fuss = false }) {
  const { g, m, r, S } = z,
    T = 0.28,
    o0 = podest || 0.42;
  // der Boden am Ende des Laufs zählt, nicht der an der Wand
  let H1 = z.tief;
  for (let i = 0; i < 4; i++) H1 = Math.max(0.6, -z.h(0, o0 + (H1 / 0.19) * T));
  const n = Math.round(H1 / 0.19),
    hs = H1 / n,
    k = fuss ? n - 3 : n, // so viele Stufen hat der gerade Lauf
    o1 = o0 + (k - 1) * T,
    y1 = -k * hs;
  unterbau(z, w, o0, o1 + T, 0, y1);
  steinig(g, () => {
    for (let i = 0; i < k; i++) {
      const a = i ? o0 + (i - 1) * T - 0.03 : -0.12,
        b = i ? o0 + i * T : o0,
        x = r.r(-0.25, 0.25);
      for (const [p, q] of [[-w / 2 - 0.05, x], [x, w / 2 + 0.05]]) g.hx(m, p + 0.004, q - 0.004, -i * hs - (i ? hs + 0.3 : 0.45), -i * hs - r() * 0.008, a, b, stoneC(r, S.lt, 0.45));
    }
  });
  if (fuss) stufen({ ...z, m: { ...m, at: (u, v, o) => m.at(u, v + y1, o + o1) }, h: (x, o) => z.h(x, o + o1) - y1 }, w, 0.02, { art: 1 });
  for (const e of [-1, 1]) {
    const V = seite(m, w, e),
      yb = -(k - 1) * hs;
    bruestung(g, V, 0.02, 0, o0, 0, 0.05, { lt: S.lt }, r, gel, 0.85);
    bruestung(g, V, o0, 0, o1 - 0.05, yb, 0.05, { lt: S.lt }, r, gel, 0.85);
    // Pfosten am Knick und am Ende
    steinig(g, () => {
      for (const [u, y, h] of [[o0, 0, 1.0], [o1, yb, 1.02]]) {
        g.hx(V, u - 0.13, u + 0.13, y - 0.1, y + h, -0.2, 0.07, stoneC(r, S.lt, 0.4));
        g.hx(V, u - 0.17, u + 0.17, y + h, y + h + 0.08, -0.24, 0.11, stoneC(r, S.lt, 0.4));
      }
    });
  }
  return { o1, y: -(k - 1) * hs + 1.1, w };
}
// Rampe aus Platten auf Bögen
export function hochrampe(z, w, L, y1) {
  const { g, m, r, S } = z,
    n = Math.max(4, Math.round(L / 0.55));
  unterbau(z, w, 0.12, L, 0, y1);
  const y = (o) => lerp(0, y1, clamp((o - 0.12) / (L - 0.12)));
  steinig(g, () => {
    for (let i = 0; i < n; i++) {
      const p = i ? (i * L) / n : -0.12,
        q = ((i + 1) * L) / n,
        x = r.r(-0.3, 0.3);
      for (const [a, b] of [[-w / 2, x], [x, w / 2]]) {
        const P8 = (o, d) => [m.at(a + 0.005, y(o) - d, o), m.at(b - 0.005, y(o) - d, o)],
          [A, B] = [P8(p + 0.004, 0.45), P8(p + 0.004, 0)],
          [C, E] = [P8(q - 0.004, 0.45), P8(q - 0.004, 0)];
        g.hex8([A[0], A[1], B[1], B[0], C[0], C[1], E[1], E[0]], stoneC(r, S.lt, 0.55));
      }
      // Randsteine halten den Karren
      for (const e of [-1, 1]) g.beam(seite(m, w, e), Math.max(0, p), y(p) + 0.04, q - 0.01, y(q) + 0.04, 0.2, -0.12, 0.06, stoneC(r, S.lt, 0.5));
    }
  });
}
