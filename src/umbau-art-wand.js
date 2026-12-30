// Eigene Umbauten an der Wand: Anbauten, Öfen, Erker, Bögen, Treppen, Türmchen, Kräne, Wasserräder.
import * as U from './umbau-art-teile.js';
import { INHALT } from './umbau-art-hof.js';
import * as GT from './gilde-teile.js';
import * as WT from './werk-teile.js';
import * as KT from './kapelle-teile.js';
import * as ZI from './zierde-teile.js';
import * as GL from './gelehrt-teile.js';
import * as B2 from './build2.js';
import { glasfenster, loch } from './church.js';
import { eckturm } from './eckturm.js';
const { M, P, PAL, RT, TAU, WL, boxMap, wallMap, rectSides, roundMap, hex, vary, lerp, clamp, hyp, mixc, stoneC, Frame, TUCH, LAST, stueck, boden, leuchte, licht, pult, sattel, kegel, staender, kopfband, hang } = U,
  { IRON, GOLD, DARK } = P,
  { polyMap } = P,
  LEIN = hex(0xf0e8d2),
  NACHT = [0.012, 0.01, 0.009];
const gyL = (z, f) => ({ gy: (p) => z.T.grund(p) - f.y, y0: f.y, tief: Math.min(0, hang(z, f, 2, 2)[0]) }),
  mauer = (z, m, L, v0, v1, op = [], mat = z.S.mat === 'fach' || z.S.mat === 'holz' ? 'stein' : z.S.mat, o = {}) => RT.wand(z.g, m, L, v0, v1, mat, op, z.S, z.r, o),
  // Zeichen in Gold auf einer Scheibe
  zeichen = (z, m, u, v, s, art) => RT.relief(z.g, m, u, v, s, art, z.S, z.r);
// ---------- Anbau: offene Halle unter Pultdach ----------
export function anbau(z, { was, b = 4.2, t = 2.9, h = 2.7, art = 'stein', seiten = [1, 3, 2, 0], schild, zu = 0, rauch = 0, kind, weg, nass }) {
  let p, k;
  for (k of [1, 0.85, 0.7]) if ((p = z.T.wand({ b: b * k, v0: 0.5, v1: h - 0.1, t: t * k + 0.3, seiten, wo: z.wo, eben: 0.7, weg, nass }))) break;
  if (!p) for (k of [1, 0.85, 0.7]) if ((p = z.T.rand({ b: b * k, v0: 0.5, v1: h - 0.1, t: t * k + 0.3, seiten, wo: z.wo, eben: 0.7, weg, nass }))) break;
  if (!p) return false;
  (b *= k), (t *= k);
  const { g, S, r } = z,
    H = hang(z, p.f, b, t);
  if (H[1] - H[0] > 1.8) return false;
  const y = boden(z, p.f, b, t, { art, z0: -p.tief - 0.1 }),
    f = p.f.sub(0, y, 0),
    // so hoch, wie die Wand es hergibt
    v = (() => {
      if (p.los) return h;
      for (let q = h + 0.9; q > h - 0.3; q -= 0.2) if (z.T.wand({ b: b * 0.9, v0: q - 0.4, v1: q + y, t: 0.5, seiten: [p.s], eben: 0.8, hoch: 1 })) return q;
      return h - 0.1;
    })(),
    vl = Math.max(2.05, v - 0.95);
  z.T.nimm(p.f, b, t, 0, v + y);
  pult(z, f, b, t, v, vl, { kind, zb: -p.tief - 0.05 });
  const n = Math.max(1, Math.round(b / 2.6)),
    m = boxMap(f);
  g.mk = M.wood;
  g.hx(m, -b / 2 - 0.1, b / 2 + 0.1, vl - 0.3, vl - 0.08, t - 0.28, t - 0.06, S.tc);
  g.hx(m, -b / 2, b / 2, v - 0.28, v - 0.08, -p.tief, 0.09, S.tc);
  g.mk = M.box;
  for (let i = 0; i <= n; i++) {
    const x = lerp(-b / 2 + 0.12, b / 2 - 0.12, i / n);
    staender(z, f, x, t - 0.17, 0, vl - 0.26, 0.2);
    for (const e of [-1, 1]) if (i + e >= 0 && i + e <= n) kopfband(z, { at: (u, w, o) => m.at(u, w, t - 0.17 + o) }, x + e * 0.08, vl - 0.3, e, 0.55);
  }
  if (p.los) {
    // Ohne Haus dahinter eine eigene Rückwand
    P.boards(g, wallMap(f, b / 2, 0.02, -b / 2, 0.02, 0), b, 0, v - 0.25, [], S.wc, r, {});
    P.boards(g, wallMap(f, -b / 2, 0.16, b / 2, 0.16, 0), b, 0, v - 0.3, [], S.wc, r, {});
    for (const e of [-1, 1]) staender(z, f, e * (b / 2 - 0.12), 0.12, 0, v - 0.2, 0.2);
  }
  // Seitenwände: 1 halb hoch aus Brettern, 2 gemauert
  if (zu) for (const e of [-1, 1]) {
    const q = e > 0 ? wallMap(f, b / 2, t - 0.2, b / 2, -0.1, 0) : wallMap(f, -b / 2, -0.1, -b / 2, t - 0.2, 0);
    if (zu === 1) P.boards(g, q, t - 0.1, 0, 1.15, [], S.wc, r, {});
    else mauer(z, q, t - 0.1, -0.1, vl - 0.2, [], undefined, { t: 0.22 });
  }
  INHALT[was](z, f.sub(0, 0, 0.12), b - 0.55, t - 0.4, 1);
  leuchte(z, f.p(0, vl - 0.35, t * 0.75), 4.5);
  if (schild) RT.ausleger(g, { at: (u, w, o) => f.p(b / 2 - 0.1 + o, w, t - 0.17 - u) }, 0, vl - 0.02, schild, S, r, 0.95);
  if (rauch) {
    const e = f.sub(-b / 2 + 0.55, 0, 0.3);
    P.stack(g, e, 0, 0, 0, v + 1.6, 0.62, 0.55, r, S.sc);
    P.crown(g, e, 0, v + 1.6, 0, 0.62, 0.55, 1, r, S.sc);
  }
  return true;
}
// ---------- Backofen: gewölbter Ofen mit Kamin ----------
export function ofen(z, { R = 1.25, seiten = [1, 3, 2, 0], ware = 'brot', dach = 1 }) {
  const b = R * 2 + 0.7,
    t = R * 2 + 1.5,
    o = { b, v0: 0.4, v1: 2, t, seiten, wo: z.wo, eben: 0.8 },
    p = z.T.wand(o) || z.T.rand(o);
  if (!p) return false;
  const { g, S, r } = z,
    H = hang(z, p.f, b, t);
  if (H[1] - H[0] > 1.6) return false;
  const y = boden(z, p.f, b, t, { z0: -p.tief - 0.1 }),
    f = p.f.sub(0, y, R + 0.05),
    warm = mixc(S.bc, hex(0xc98a62), 0.5);
  z.T.nimm(p.f, b, t, 0, 3.4);
  g.mk = M.stone;
  // Sockel mit Holznische
  const N = 12,
    q = polyMap(f, R + 0.12, R + 0.12, 1, 0, N);
  for (let j = 0; j < 3; j++) for (let i = 0; i < N * 1.5; i++) g.brick(q, ((i + (j % 2) / 2) / (N * 1.5)) * q.L + 0.004, ((i + 1 + (j % 2) / 2) / (N * 1.5)) * q.L - 0.004, j * 0.28 - 0.03, (j + 1) * 0.28 - 0.03, -0.3, r() * 0.03, stoneC(r, S.sc, 0.5));
  g.cyl(f, 0, 0.8, 0, R + 0.24, R + 0.2, 0.1, 18, S.lt);
  g.mk = M.box;
  // Haube aus Lehm und Ziegeln
  const pr = [[1, 0.9], [1.0, 1.15], [0.93, 1.5], [0.76, 1.82], [0.5, 2.04], [0.22, 2.14], [0, 2.16]].map(([a, v]) => [a * R, 0.9 + (v - 0.9) * Math.min(1.1, R)]);
  ZI.dreh(g, f, pr, 18, (i, j) => vary(r, (i + j) % 5 === 0 ? S.bc : warm, 0.1), { mark: M.putz });
  const m = wallMap(f, -1, R * 0.93, 1, R * 0.93, 0);
  // Mund mit Vorbau
  for (const e of [-1, 1]) for (let j = 0; j < 4; j++) g.brick(m, 1 + e * 0.52 - 0.14, 1 + e * 0.52 + 0.14, 0.9 + j * 0.16, 1.05 + j * 0.16, -0.5, 0.2, stoneC(r, S.lt, 0.4));
  GT.glutloch(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.12) }, 1, 0.98, 0.74, 0.66, r, S.lt, { R: 5, ring: 0.17, bank: 1 });
  GT.holzstoss(g, f.sub(0, 0, R + 0.05), 0.8, 0.6, r);
  // Kamin zur Wand hin
  const e = f.sub(0, 0, -R * 0.55),
    top = clamp(z.T.oben - f.y + 0.4, 3, 4.6);
  P.stack(g, e, 0, 1.4, 0, top - 1.4, 0.56, 0.5, r, S.sc);
  P.crown(g, e, 0, top, 0, 0.56, 0.5, 0, r, S.sc);
  if (dach) {
    // Dach aus Ziegeln auf zwei Ständern über dem Bäcker
    const d = f.sub(0, 0, R * 0.2);
    for (const x of [-1, 1]) for (const w of [-R * 0.7, R + 0.65]) staender(z, d, x * (R + 0.12), w, 0, 2.5, 0.17);
    g.mk = M.wood;
    for (const x of [-1, 1]) g.box(d, x * (R + 0.12), 2.48, 0.3, 0.16, 0.17, R * 2 + 1.2, S.tc);
    g.mk = M.box;
  }
  if (ware === 'brot') {
    GT.person(g, f.sub(R * 0.55, 0, R + 0.72, Math.PI * 0.92), r, { re: [0.16, 1.1, 0.42], li: [-0.16, 1.16, 0.3] });
    const a = f.p(R * 0.45, 1.12, R + 1.0),
      c = f.p(0.1, 1.1, R + 0.15);
    g.tube(a, c, 0.025, S.wc, 5);
    stueck(z, 'brotkorb', 'Brot', f.sub(-R * 0.75, 0, R + 0.7));
  } else if (ware === 'glas') {
    GT.person(g, f.sub(R * 0.55, 0, R + 0.75, Math.PI * 0.95), r, { re: [0.12, 1.35, 0.42], li: [-0.12, 1.42, 0.3] });
    g.tube(f.p(R * 0.45, 1.42, R + 0.55), f.p(0.1, 1.2, R + 0.12), 0.02, IRON, 5);
    GL.kolben(g, f.p(-R * 0.8, 0, R + 0.7), 0.6, r);
  } else stueck(z, 'holzstoss', 'Korb Scheite', f.sub(-R * 0.8, 0, R + 0.65));
  return true;
}
// ---------- Erker mit großem goldenem Zeichen ----------
export function erker(z, { zeichen: k, b = 2, t = 0.95, seiten = [0, 1, 3, 2], rund = 0, hoch = 0, mat: ma }) {
  const { g, S, r } = z;
  let p = null,
    v0;
  for (v0 of hoch ? [3.1, 2.7, 2.4, 2] : [2.75, 2.45, 3.1, 2.1]) if ((p = z.T.wand({ b, v0: v0 - 0.3, v1: v0 + 1.7, t: t + 0.2, seiten, wo: z.wo, eben: 0.45, hoch: 1, weg: false }))) break;
  if (!p) return false;
  const f = p.f.sub(0, v0, 0),
    h = 1.75,
    mat = ma || S.mat,
    holz = mat === 'holz',
    lt = S.gf,
    n = 5,
    zb = -p.tief;
  z.T.nimm(p.f, b, t, v0 - 0.7, v0 + 3);
  // Umriss: dreiseitig oder rund
  const Q = rund ? [...Array(n + 1)].map((_, i) => ((a) => [Math.sin(a) * b * 0.5, Math.cos(a) * t])(lerp(-Math.PI / 2, Math.PI / 2, i / n))) : [[-b / 2, zb], [-b / 2, t * 0.3], [-b * 0.27, t], [b * 0.27, t], [b / 2, t * 0.3], [b / 2, zb]];
  if (rund) Q.unshift([-b / 2, zb]), Q.push([b / 2, zb]);
  // Fuß: läuft nach unten zu
  g.mk = M.stone;
  const K = [[1, 0], [0.92, -0.18], [0.7, -0.45], [0.36, -0.68], [0.12, -0.86]];
  for (let j = 0; j < K.length - 1; j++)
    for (let i = 0; i < Q.length - 1; i++) {
      const w = (q, [s, y]) => f.p(q[0] * s, y, q[1] < 0 ? q[1] : q[1] * s);
      g.qk = holz ? M.wood : M.stone;
      g.quad(w(Q[i], K[j + 1]), w(Q[i + 1], K[j + 1]), w(Q[i + 1], K[j]), w(Q[i], K[j]), holz ? vary(r, S.wc, 0.12) : stoneC(r, S.lt, 0.25), 0, f.p(0, -0.2, -0.6));
      g.qk = 0;
    }
  for (let i = 0; i < Q.length - 1; i++) {
    const m = wallMap(f, ...Q[i], ...Q[i + 1], 0),
      L = m.L,
      fen = L > 0.5 && (i || !rund) && i < Q.length - 1 && !(i === 0 || i === Q.length - 2);
    g.mk = holz ? M.wood : M.stone;
    g.hx(m, -0.05, L + 0.05, -0.02, 0.14, -0.15, 0.09, S.lt);
    g.hx(m, -0.06, L + 0.06, h - 0.02, h + 0.14, -0.15, 0.13, lt);
    g.mk = M.box;
    mauer(z, m, L, 0.12, h, [], mat === 'fach' ? 'putz' : mat, { t: 0.16 });
    if (fen) P.win(g, m, L / 2, 0.55, Math.min(0.8, L - 0.24), 0.98, r, { kind: mat === 'fach' || mat === 'holz' ? 'rect' : 'arch', frame: lt, cols: 1, lead: M.raute });
    g.mk = M.wood;
    if (mat === 'fach') for (const u of [0, L]) g.hx(m, u - 0.07, u + 0.07, 0.1, h, -0.12, 0.05, S.tc);
    g.mk = M.box;
  }
  P.flowerBox(g, wallMap(f, -b * 0.27, t, b * 0.27, t, 0), b * 0.27, 0.42, b * 0.5, r);
  // Haube
  const e = f.sub(0, h + 0.12, 0),
    D = (s, y, o = 0) => Q.map((q) => [q[0] * s, y, q[1] < 0 ? q[1] : q[1] * s + o]),
    R = rund ? [D(1.18, 0), D(1.05, 0.2), D(0.86, 0.48), D(0.55, 0.75), D(0.2, 0.95), D(0.03, 1.15)] : [D(1.16, 0), D(0.93, 0.24), D(0.7, 0.55), D(0.4, 1), D(0.03, 1.45)];
  g.qk = M.tile;
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < Q.length - 1; i++) g.quad(e.p(...R[j][i]), e.p(...R[j][i + 1]), e.p(...R[j + 1][i + 1]), e.p(...R[j + 1][i]), vary(r, S.ku, 0.09), 0, e.p(0, 0.2, -0.8));
  g.qk = 0;
  g.sphere(e.p(0, rund ? 1.2 : 1.5, 0.02), 0.1, 0.12, 0.1, GOLD, 0, 7, 5);
  // Zeichen hängt groß darunter und davor
  if (k) RT.ausleger(g, { at: (u, v, o) => f.p(b / 2 + 0.05 + u, v, o) }, 0.05, h * 0.35, k, S, r, t + 0.75);
  if (k) {
    const m = wallMap(f, -b * 0.27, t, b * 0.27, t, 0);
    RT.ZEICHEN[k](g, { at: (u, v, o) => m.at(b * 0.27 + u * 1.9, h + 0.62 + v * 1.9, 0.06 + o * 1.4) });
  }
  licht(z, f.p(0, 1, t + 0.5), 3.2);
  return true;
}
// Weintraube mit Blatt
RT.ZEICHEN.traube ??= (g, b, c = GOLD) => {
  const [A, B] = [b.at(0, 0, 0), b.at(0, 0.065, 0)],
    k = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); // so groß wie das ganze Zeichen
  for (const [v, n] of [[0.08, 4], [-0.02, 3], [-0.12, 2], [-0.21, 1]]) for (let i = 0; i < n; i++) g.sphere(b.at((i - (n - 1) / 2) * 0.115, v, 0), k, k, k, c, 0, 7, 5);
  g.hx(b, -0.016, 0.016, 0.12, 0.27, -0.016, 0.016, hex(0x6b4a2b));
  for (const e of [-1, 1]) g.hex8([b.at(0, 0.15, -0.012), b.at(e * 0.09, 0.12, -0.012), b.at(e * 0.21, 0.2, -0.012), b.at(e * 0.08, 0.25, -0.012), b.at(0, 0.15, 0.012), b.at(e * 0.09, 0.12, 0.012), b.at(e * 0.21, 0.2, 0.012), b.at(e * 0.08, 0.25, 0.012)], hex(0x5f8f3a));
};
// Bauchige Flasche mit Korken, fehlt unter den Zunftzeichen
RT.ZEICHEN.flasche ??= (g, b, c = GOLD) => {
  g.hq(b, -0.2, 0.2, -0.24, -0.19, -0.05, 0.05, -0.05, 0.05, c);
  for (const [u, v, h] of [[0.2, -0.19, 0.18], [0.14, -0.01, 0.07], [0.06, 0.06, 0.12]]) g.hx(b, -u, u, v, v + h, -0.05, 0.05, v < -0.1 ? hex(0x3fa58f) : c);
  g.hx(b, -0.045, 0.045, 0.18, 0.25, -0.035, 0.035, hex(0x8a5f38));
};
// ---------- Schaufenster ----------
export function schaufenster(z, { ware = 'brote', b = 3, seiten = [0, 1, 3, 2], schild }) {
  const { g, S, r } = z,
    h = 2.25;
  let p = null;
  for (const k of [1, 0.8]) if ((p = z.T.wand({ b: b * k + 0.5, v0: 0.4, v1: 2.75, t: 1.5, seiten, wo: z.wo, eben: 0.35 }))) { b *= k; break; }
  if (!p) return false;
  const y = Math.max(0.1, hang(z, p.f, b, 1.4)[1] + 0.06),
    f = p.f.sub(0, y, 0),
    m = wallMap(f, -b / 2, 0, b / 2, 0, 0),
    d = 0.55; // so weit ragt der Laden vor
  z.T.nimm(p.f, b + 0.5, 1.5, 0, 3.1);
  boden(z, p.f, b + 0.5, 1.45, { z0: -p.tief, max: y });
  // Kasten vor der Wand: Sockel, Pfosten, Bogen, tiefe Nische mit warmem Licht
  g.mk = M.stone;
  for (let u = 0; u < b - 0.01; u += b / 5) g.brick(m, u + 0.005, u + b / 5 - 0.005, -0.4, 0.72, -p.tief, d, stoneC(r, S.lt, 0.4));
  g.mk = M.wood;
  g.hx(m, -0.12, b + 0.12, 0.72, 0.82, -p.tief, d + 0.3, S.wc);
  for (const u of [0, b]) g.hx(m, u - 0.12, u + 0.12, 0.8, h + 0.1, -p.tief, d, S.gf);
  g.hx(m, -0.18, b + 0.18, h, h + 0.24, -p.tief, d + 0.06, S.gf);
  g.mk = M.box;
  GT.nische(g, { at: (u, v, o) => m.at(u, v, o + d - 0.04) }, b / 2, 0.82, b - 0.2, h - 0.82, d + 0.1, hex(0x7a5636), 4.5);
  for (const u of [0.33, 0.67]) g.hx(m, b * u - 0.035, b * u + 0.035, 1.72, h, d - 0.1, d - 0.02, S.gf);
  g.hx(m, 0.1, b - 0.1, 1.68, 1.75, d - 0.1, d - 0.02, S.gf);
  for (let i = 0; i < 3; i++) P.win(g, { at: (u, v, o) => m.at(u, v, o + d - 0.12) }, b * (i + 0.5) / 3, 1.76, b / 3 - 0.12, h - 1.82, r, { frame: S.gf, cols: 1, lead: M.klar, deep: 0.01 });
  const e = f.sub(0, 0.82, d * 0.55);
  if (ware === 'brote') {
    GT.brote(g, e, b - 0.6, r, { reihen: 2, t: 0.24 });
    for (let i = 0; i < 4; i++) GT.brezel(g, { at: (u, v, o) => e.p(lerp(-b * 0.35, b * 0.35, i / 3) + u, 0.68 + v, o - 0.05) }, 0.17, hex(0xb9732f), 0.12);
  } else {
    const n = Math.round((b - 0.4) / 0.36);
    for (let i = 0; i < n; i++) {
      const x = lerp(-b / 2 + 0.3, b / 2 - 0.3, i / (n - 1)),
        c = vary(r, TUCH[(i + z.sd) % TUCH.length], 0.1);
      if (ware === 'glas') GL.kolben(g, e.p(x, 0, (i % 2) * 0.16), r.r(0.42, 0.62), r);
      else if (ware === 'toepfe') WT.gefaess(g, e, x, 0, (i % 2) * 0.16, r.r(0.32, 0.5), r);
      else if (ware === 'buecher') g.box(e, x, 0, 0, 0.22, r.r(0.3, 0.45), 0.3, c);
      else if (ware === 'gold') (g.cyl(e, x, 0, 0, 0.1, 0.1, 0.05 + (i % 3) * 0.07, 9, GOLD), i % 3 === 0 && g.sphere(e.p(x, 0.4, -0.1), 0.1, 0.12, 0.1, GOLD, 0, 8, 6));
      else if (ware === 'tuch') g.cyl({ ...e, p: (a, v, w) => e.p(x + a, 0.13 + w, v) }, 0, -0.2, 0, 0.13, 0.13, 0.5, 10, c);
      else if (ware === 'kerzen') KT.kerze(g, e.p(x, 0, (i % 2) * 0.14), r.r(0.16, 0.34), r, 0.045);
      else if (ware === 'kaese') g.cyl(e, x, 0, (i % 2) * 0.12, 0.17, 0.17, 0.16, 11, vary(r, hex(0xe0b04a), 0.12));
      else g.sphere(e.p(x, 0.14, 0), 0.15, 0.15, 0.15, c, 0, 8, 6);
    }
  }
  GT.markise(g, { at: (u, v, o) => m.at(u, v, o + d) }, -0.2, b + 0.2, h + 0.42, 1, r, S.fa, 0.5);
  if (schild) RT.ZEICHEN[schild](g, { at: (u, v, o) => m.at(b / 2 + u * 1.7, h + 0.86 + v * 1.7, o * 1.3 + 0.12) });
  return true;
}
// ---------- Kirche und Kloster ----------
export function apsis(z, { R = 1.9, seiten = [2, 1, 3, 0], h = 3.6 }) {
  const { g, S, r } = z;
  let p = null;
  for (const k of [1, 0.8, 0.62]) if ((p = z.T.wand({ b: R * 2 * k, v0: 0.5, v1: h * (0.5 + k / 2) + 0.6, t: R * k + 0.2, seiten, wo: z.wo, eben: 1 }))) { (R *= k), (h *= 0.5 + k / 2); break; }
  if (!p) return false;
  const f = p.f,
    N = R > 1.6 ? 7 : 5,
    Q = [...Array(N + 1)].map((_, i) => ((a) => [Math.sin(a) * R, Math.cos(a) * R])(lerp(-Math.PI / 2, Math.PI / 2, i / N))),
    lo = hang(z, f, R * 2, R)[0] - 0.4;
  z.T.nimm(f, R * 2, R, 0, h + 2);
  Q.unshift([-R, -p.tief]);
  Q.push([R, -p.tief]);
  for (let i = 0; i < Q.length - 1; i++) {
    const m = wallMap(f, ...Q[i], ...Q[i + 1], 0),
      L = m.L,
      F = i && i < Q.length - 2;
    const w = Math.min(0.62, L - 0.5),
      k = F && loch(L / 2, 1.05, w, h - 1.5, 1.05);
    mauer(z, m, L, lo, h, k ? [k] : [], undefined, { t: 0.3 });
    if (k) glasfenster(g, m, k, r, { fr: S.lt, pal: (z.sd + i) % 5 | 0, mot: i % 3 });
    RT.sims(g, m, 0.7, -0.04, L + 0.04, 0.12, S.lt, r, 0.14);
    RT.sims(g, m, h, -0.05, L + 0.05, 0.2, S.lt, r, 0.2);
    if (F && i > 1) {
      g.mk = M.stone;
      const e = new Frame(...f.p(Q[i][0], 0, Q[i][1]), f.r + Math.atan2(Q[i][0], Q[i][1]));
      for (let y = lo, j = 0; y < h * 0.7; j++) {
        const y1 = Math.min(h * 0.7, y + r.r(0.32, 0.44));
        g.box(e, 0, y, 0.06, 0.24 - (j % 2) * 0.02, y1 - y - 0.01, 0.42, stoneC(r, S.lt, 0.4));
        y = y1;
      }
      g.hq(boxMap(e), -0.12, 0.12, -0.12, 0.12, h * 0.7, h * 0.7 + 0.35, -0.12, 0.26, stoneC(r, S.lt, 0.3), 0, 0.02);
      g.mk = M.box;
    }
  }
  // halbes Kegeldach
  const H = R * 1.05,
    rn = Math.round(hyp(R, H) / 0.26);
  g.qk = M.tile;
  for (let j = 0; j < rn; j++)
    for (let i = 0; i < Q.length - 1; i++) {
      const w = (q, k) => f.p(q[0] * (1 - k) * 1.13, h + 0.1 + k * H, q[1] < 0 ? q[1] : q[1] * (1 - k) * 1.13);
      const c = vary(r, S.c2, 0.13);
      for (let u = 0; u < 3; u++) {
        const a = (k) => [lerp(Q[i][0], Q[i + 1][0], k), lerp(Q[i][1], Q[i + 1][1], k)];
        g.quad(w(a(u / 3), j / rn - 0.02), w(a((u + 1) / 3), j / rn - 0.02), w(a((u + 1) / 3), (j + 1) / rn), w(a(u / 3), (j + 1) / rn), vary(r, c, 0.1), 0, f.p(0, h - 1, -1));
      }
    }
  g.qk = 0;
  KT.kreuz(g, f, 0, h + H + 0.05, 0.05, 0.75);
  licht(z, f.p(0, 2, R + 0.6), 4);
  return true;
}
// Schwibbögen: Pfeiler vor der Wand mit Bogen und Fiale
export function strebebogen(z, { hoch = 4.6, t = 2 }) {
  const { g, S, r, T } = z,
    seiten = T.e[2] - T.e[0] > T.e[3] - T.e[1] ? [0, 2] : [1, 3]; // an den langen Seiten
  let da = 0;
  for (const s of z.wo ? [z.wo - 1] : seiten) {
    const l = [];
    for (const v of [hoch, hoch * 0.8, hoch * 0.62]) {
      T.wand({ b: 0.7, v0: 0.6, v1: v, t: t + 0.4, seiten: [s], eben: 0.6, sammeln: l, weg: true });
      if (l.length > 1) { l.v = v; break; }
      l.length = 0;
    }
    if (!l.length) continue;
    l.sort((a, b) => a.u - b.u);
    let u0 = -99;
    const n = clamp(Math.round((l.at(-1).u - l[0].u) / 2.9) + 1, 2, 6),
      W = [];
    for (let i = 0; i < n; i++) {
      const w = lerp(l[0].u, l.at(-1).u, i / (n - 1)),
        q = l.reduce((a, b) => (Math.abs(b.u - w) < Math.abs(a.u - w) ? b : a));
      if (Math.abs(q.u - w) < 0.5 && q.u - u0 > 1.5 && T.frei(q.f, 0.7, t + 0.3)) (W.push(q), (u0 = q.u));
    }
    for (const q of W) {
      const f = q.f,
        v = l.v,
        lo = T.grund(f.p(0, 0, t)) - f.y - 0.5,
        m = { at: (o, y, x) => f.p(x, y, o) };
      T.nimm(f, 0.7, t + 0.35, 0, v);
      g.mk = M.stone;
      // Pfeiler in drei Absätzen
      for (const [a, b, d, w] of [[lo, v * 0.36, 1.05, 0.7], [v * 0.36, v * 0.62, 0.8, 0.6], [v * 0.62, v * 0.86, 0.62, 0.52]]) {
        for (let y = a, i = 0; y < b - 0.02; i++) {
          const e = Math.min(b, y + r.r(0.34, 0.46));
          g.box(f, 0, y, t - d / 2 + 0.35, w - (i % 2) * 0.03, e - y - 0.01, d - (i % 2) * 0.03, stoneC(r, S.sc, 0.5));
          y = e;
        }
        g.box(f, 0, b - 0.02, t - d / 2 + 0.35, w + 0.12, 0.12, d + 0.12, stoneC(r, S.lt, 0.3));
      }
      // Fiale
      const e = f.sub(0, v * 0.86 + 0.08, t + 0.05);
      g.box(e, 0, 0, 0, 0.42, 0.55, 0.42, stoneC(r, S.lt, 0.3));
      g.cyl(e, 0, 0.55, 0, 0.29, 0.02, 1.15, 4, stoneC(r, S.lt, 0.3));
      g.sphere(e.p(0, 1.74, 0), 0.1, 0.12, 0.1, S.lt, 0, 6, 4);
      // Bogen zur Wand
      let a = null;
      const N = 7;
      for (let i = 0; i <= N; i++) {
        const k = i / N,
          b = [lerp(t - 0.05, -0.25, k), lerp(v * 0.72, v * 0.98, Math.sin((k * Math.PI) / 2))];
        if (a) {
          g.hex8([m.at(a[0], a[1] - 0.17, -0.17), m.at(b[0], b[1] - 0.17, -0.17), m.at(b[0], b[1] + 0.2, -0.17), m.at(a[0], a[1] + 0.2, -0.17), m.at(a[0], a[1] - 0.17, 0.17), m.at(b[0], b[1] - 0.17, 0.17), m.at(b[0], b[1] + 0.2, 0.17), m.at(a[0], a[1] + 0.2, 0.17)], stoneC(r, i % 2 ? S.lt : S.sc, 0.35), 0, 1);
        }
        a = b;
      }
      g.box(f, 0, v * 0.86, 0.02, 0.5, v * 0.14 + 0.18, 0.2, stoneC(r, S.lt, 0.3));
      g.mk = M.box;
      da++;
    }
  }
  return da > 0;
}
export function rosette(z, { R = 1.5, seiten = [0, 2, 1, 3] }) {
  const { g, S, r } = z;
  let p = null;
  // Hat der Giebel schon eine Rosette, wird sie gegen eine größere getauscht
  for (const o of z.T.glas().sort((a, b) => b.R - a.R)) {
    if (z.T.B.some((q) => hyp(q.f.x - o.p[0], q.f.z - o.p[2]) < 1 && q.y1 > o.p[1] && q.y0 < o.p[1])) continue;
    const a = Math.atan2(o.n[0], o.n[2]),
      s = ((Math.round((a - z.F.r) / (Math.PI / 2)) % 4) + 4) % 4;
    if (z.wo ? s !== z.wo - 1 : p && seiten.indexOf(p.s) <= seiten.indexOf(s)) continue;
    const f = new Frame(o.p[0], z.F.y, o.p[2], a),
      q = z.T.s(f.p(0, o.p[1] - z.F.y - o.R - 0.55, 2), [-o.n[0], 0, -o.n[2]], 4);
    if (!q) continue;
    p = { f: f.sub(0, 0, 2 - q.t), s, v: o.p[1] - z.F.y, tief: 0.2, R: o.R };
  }
  if (p) {
    // so groß, wie Wand und Dach es zulassen
    R = Math.min(R, p.R * 1.45);
    for (; R > p.R * 1.02; R *= 0.93) if ([0, 1, 2, 3, 4, 5, 6, 7].every((i) => { const h = z.T.s(p.f.p(Math.cos(i * 0.785) * R * 1.3, p.v + Math.sin(i * 0.785) * R * 1.3, 2), ((e) => [e[0] - p.f.x, 0, e[2] - p.f.z])(p.f.p(0, 0, -1)), 4); return h && Math.abs(h.t - 2) < 0.42; })) break;
    const w = p.f,
      v = p.v;
    z.weg((x, y, u) => {
      const a = (x - w.x) * w.c - (u - w.z) * w.s,
        b = (x - w.x) * w.s + (u - w.z) * w.c;
      return b > -0.3 && b < 0.7 && hyp(a, y - w.y - v) < Math.max(p.R + 0.22, R * 1.2);
    });
  }
  if (!p) q: for (const k of [1, 0.8, 0.62, 0.48]) for (const v of [4.6, 4, 3.4, 5.4, 6.4]) if ((p = z.T.wand({ b: R * 2 * k + 0.3, v0: v - R * k, v1: v + R * k, t: 0.5, seiten, wo: z.wo, eben: 0.45, hoch: 1, tuer: false, mitte: 1, weg: false }))) { R *= k; p.v = v; break q; }
  if (!p) return false;
  const m = { at: (u, v, o) => p.f.p(u, p.v + v, o) },
    N = R < 1.25 ? 8 : 12, // in einer kleinen Rose bliebe zwischen den Speichen kein Glas zu sehen
    glas = [hex(0x2f6fd0), hex(0xd8362f), hex(0xf5b82e), hex(0x35a566), hex(0x8f52c4)],
    k = () => stoneC(r, S.lt, 0.35);
  z.T.nimm(p.f, R * 2 + 0.6, 0.5, p.v - R - 0.3, p.v + R + 0.3);
  g.mk = M.stone;
  g.arc(m, 0, 0, 0, R * 1.02, 0, TAU, 24, -p.tief, 0.07, S.sc.map((v) => v * 0.6));
  for (let i = 0; i < 24; i++) g.arc(m, 0, 0, R, R * 1.17, (i / 24) * TAU + 0.01, ((i + 1) / 24) * TAU - 0.01, 1, -p.tief, 0.24, k());
  for (let i = 0; i < 24; i++) g.arc(m, 0, 0, R * 1.17, R * 1.3, ((i + 0.5) / 24) * TAU, ((i + 1.5) / 24) * TAU, 1, -p.tief, 0.14, k());
  const feld = (pts, i) => {
    g.qk = M.klar;
    g.piv = m.at(0, 0, 0.09);
    g.quad(...pts.map(([a, q]) => m.at(Math.cos(a) * q, Math.sin(a) * q, 0.09)), glas[i % 5], 1, null, 0.4 + 0.1 * (i % 5));
    g.piv = null;
    g.qk = 0;
  };
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU,
      b = ((i + 1) / N) * TAU,
      c = (a + b) / 2;
    feld([[a, R * 0.28], [b, R * 0.28], [b, R * 0.66], [a, R * 0.66]], i * 2 + 1);
    feld([[a, R * 0.66], [b, R * 0.66], [b, R], [a, R]], i % 2 ? 0 : 1);
    g.mk = M.stone;
    g.beam(m, Math.cos(a) * R * 0.26, Math.sin(a) * R * 0.26, Math.cos(a) * R, Math.sin(a) * R, 0.05 * Math.sqrt(R), 0.05, 0.19, k());
    // Kleeblattbogen am Ende jedes Feldes
    const q = Math.sin(TAU / N / 2) * 0.72;
    g.arc(m, Math.cos(c) * R * 0.72, Math.sin(c) * R * 0.72, R * (q - 0.035), R * (q + 0.02), c - 1.57, c + 1.57, 8, 0.05, 0.17, k());
  }
  for (let i = 0; i < 6; i++) feld([[(i / 6) * TAU, 0.01], [(i / 6) * TAU, R * 0.24], [((i + 0.5) / 6) * TAU, R * 0.24], [((i + 1) / 6) * TAU, R * 0.24]], 2);
  g.arc(m, 0, 0, R * 0.23, R * 0.285, 0, TAU, 14, 0.05, 0.21, k());
  g.mk = M.box;
  licht(z, m.at(0, 0, 0.9), 4);
  return true;
}
// Bogengang entlang der Wand
export function kreuzgang(z, { b = 7, t = 2.2, seiten = [1, 3, 2, 0], garten = 1 }) {
  const { g, S, r } = z;
  let p = null;
  for (const k of [1, 0.8, 0.62, 0.45]) if ((p = z.T.wand({ b: b * k, v0: 0.5, v1: 3.1, t: t + (garten ? 1.4 : 0.3), seiten, wo: z.wo, eben: 0.8 }))) { b *= k; break; }
  if (!p) return false;
  const H = hang(z, p.f, b, t);
  if (H[1] - H[0] > 1.7) return false;
  const y = boden(z, p.f, b, t, { z0: -p.tief - 0.1 }),
    f = p.f.sub(0, y, 0),
    top = 2.35,
    m = wallMap(f, -b / 2, t, b / 2, t, 0),
    n = Math.max(2, Math.round(b / 1.55));
  z.T.nimm(p.f, b, t + (garten ? 1.3 : 0), 0, 3.4);
  RT.bogen(g, m, b, top, S, r, { n, mat: S.mat === 'fach' || S.mat === 'holz' ? 'stein' : S.mat, e: 0.18, pf: 0.42, v0: -0.05 });
  RT.sims(g, m, top, 0, b, 0.14, S.lt, r, 0.16);
  for (const e of [-1, 1]) {
    const q = e > 0 ? wallMap(f, b / 2, t, b / 2, -0.1, 0) : wallMap(f, -b / 2, -0.1, -b / 2, t, 0),
      A = P.mkArch(1.1);
    mauer(z, q, t + 0.1, -0.05, 2.9, [{ u: t / 2 + (e > 0 ? -0.05 : 0.05), v: 0, w: 1.15, h: 2, arch: true }], undefined, { t: 0.3, lim: (v) => (v < top ? [0, t + 0.1] : e > 0 ? [((v - top) / 0.85) * t, t + 0.1] : [0, t + 0.1 - ((v - top) / 0.85) * t]) });
    A.ring(g, q, t / 2 + (e > 0 ? -0.05 : 0.05), 2 - A.rise, 0.17, -0.32, 0.07, () => stoneC(r, S.lt, 0.4));
  }
  pult(z, f, b, t, top + 0.95, top + 0.12, { zb: -p.tief - 0.05, ov: 0.28 });
  for (let i = 0; i < n; i += 2) leuchte(z, f.p(((i + 0.5) / n - 0.5) * b, top - 0.05, t * 0.5), 3.4, 0.9);
  GT.person(g, f.sub(-b * 0.2, 0, t * 0.5, 1.5), r, { re: [0.12, 1.15, 0.32], li: [-0.12, 1.15, 0.32], art: 'kittel', c: hex(0x5a4632) });
  if (garten) for (let i = 0; i < n; i++) {
    const e = f.sub(((i + 0.5) / n - 0.5) * b, 0, t + 0.75),
      gy = z.T.grund(e.p(0, 0, 0)) - e.y;
    if (z.c.free(e.x, e.z, 0.2)) ZI.busch(g, e.p(0, gy + 0.25, 0), 0.36, r, { n: 18, b: 14 });
  }
  return true;
}
// ---------- Türme und Treppen ----------
export function treppenturm(z, { R = 1.05, mehr = 1.2, seiten = [1, 3, 0, 2], helm = 'kegel', tuer = 1 }) {
  const { g, S, r } = z;
  let p = null;
  for (const k of [1, 0.82]) for (const v of [4.4, 3.2, 2.4]) if (!p && (p = z.T.wand({ b: R * 1.5 * k, v0: 0.5, v1: v, t: R * 1.7 * k + 0.2, seiten, wo: z.wo, eben: 0.9, mitte: -0.12 }))) R *= k;
  if (!p) return false;
  const H = hang(z, p.f, R * 2, R * 2),
    f = p.f.sub(0, 0, R * 0.62),
    h = Math.max(3.6, z.T.oben - p.f.y > 9 ? 6.4 : (z.T.oben - p.f.y) * 0.62 + mehr),
    lo = H[0] - 0.5,
    e = f.sub(0, lo, 0),
    m = roundMap(e, R + 0.06, R, h - lo, 0),
    mat = S.mat === 'fach' || S.mat === 'holz' ? 'stein' : S.mat;
  z.T.nimm(p.f, R * 2, R * 1.7, 0, h + 3);
  // Fenster steigen mit der Treppe
  const op = [];
  for (let i = 0, a = -0.6; lo + 1.6 + i * 1.15 < h - 1; i++) op.push({ u: (((a + i * 0.75 + TAU) % TAU) / TAU) * m.L, v: H[1] - lo + 1.7 + i * 1.15, w: 0.34, h: 0.75, arch: true });
  mauer(z, m, m.L, 0, h - lo, [], mat, { t: 0.26, seg: 0.6 });
  for (const o of op) if (o.v + 0.9 < h - lo) P.win(g, m, o.u, o.v, o.w, o.h, r, { kind: 'arch', frame: S.lt, lead: M.klar, mull: 0 });
  for (const v of [0.45 - lo + H[1], h - lo]) for (let i = 0; i < 12; i++) RT.sims(g, m, v, (i / 12) * m.L, ((i + 1) / 12) * m.L, v > 1.5 ? 0.17 : 0.1, S.lt, r, 0.17);
  if (tuer) P.door(g, wallMap(f, -0.6, R + 0.03, 0.6, R + 0.03, H[1] + 0.05), 0.6, r, { w: 0.8, h: 1.8, paint: S.pt, frame: S.tc, stoneC: S.lt });
  const d = f.sub(0, h + 0.08, 0);
  if (helm === 'zwiebel') P.dome(g, d, 0, [[1.18, 0], [1.02, 0.15], [0.8, 0.3], [0.78, 0.42], [1, 0.72], [1.06, 1.0], [0.9, 1.3], [0.55, 1.6], [0.2, 1.95], [0.05, 2.3]].map(([a, b]) => [a * R, b * R]), S.ku, r, 14);
  else kegel(z, d, 0, R + 0.32, R * 2.5, { flag: S.fa });
  licht(z, f.p(0, 1.6, R + 0.8), 3);
  return true;
}
// Erkertürmchen an der Hausecke, oben
export function ecktuermchen(z, { R = 0.72, n = 2, hoch = 3, helm = 'kegel' }) {
  const { g, S, r, T } = z,
    { F, e } = T;
  let da = 0;
  if (z.eck) {
    // Wohnhaus: der Bauplan hat die Ecken schon freigehalten, siehe house.js
    for (const [i, t] of z.eck.l.entries()) {
      const f = new Frame(...t.f);
      // ein früher gewählter Umbau behält seinen Platz
      if (T.B.some((q) => q.y1 > f.y - 0.6 && q.y0 < f.y + t.H && [0, t.R * 0.8].some((o) => [-1, 0, 1].some((a) => ((p) => {
        const [u, v] = [(p[0] - q.f.x) * q.f.c - (p[2] - q.f.z) * q.f.s, (p[0] - q.f.x) * q.f.s + (p[2] - q.f.z) * q.f.c];
        return Math.abs(u) < q.b / 2 && v > -0.2 && v < q.t;
      })(f.p(a * o, 0, o)))))) continue;
      T.B.push({ f: f.sub(0, 0, -t.R), b: t.R * 2, t: t.R * 2, y0: f.y - 1, y1: f.y + t.H + 0.5 });
      eckturm(g, t, z.eck.X, z.R(2, i), { ...z.eck, helm, ku: S.ku });
      licht(z, f.p(0, 1, t.R + 0.5), 2.6);
      da++;
    }
    return da > 0;
  }
  for (const [i, [x, y]] of [[1, 1], [-1, 1], [1, -1], [-1, -1]].entries()) {
    if (da >= n || (z.wo && ![[0, 1], [0, 2], [2, 3], [1, 3]][z.wo - 1].includes(i))) continue;
    // Ecke suchen: von außen über die Schräge
    const a = F.sub((x * (e[2] - e[0])) / 2 + (e[0] + e[2]) / 2, 0, (y * (e[3] - e[1])) / 2 + (e[1] + e[3]) / 2),
      dir = Math.atan2(x, y),
      f0 = new Frame(a.x, F.y, a.z, F.r + dir).sub(0, 0, 1.2),
      gy = T.grund(f0.p(0, 0, 0)) - F.y;
    let v = null,
      d = 0;
    for (const w of [hoch + 0.6, hoch, hoch - 0.6]) {
      const h = [0, 0.8, 1.5].map((k) => T.s(f0.p(0, gy + w + k - 0.7, 0), ((q) => [q[0] - f0.x, 0, q[2] - f0.z])(f0.p(0, 0, -1)), 4));
      if (h.every((k) => k && k.t < 3.4) && Math.abs(h[0].t - h[2].t) < 0.7) { (v = w), (d = Math.min(...h.map((k) => k.t))); break; }
    }
    if (v === null) continue;
    const f = f0.sub(0, gy + v, -d - 0.12);
    if (z.c.hit(...f.p(0, 0.4, R + 0.1))) continue;
    T.B.push({ f: f.sub(0, 0, -R), b: R * 2, t: R * 2, y0: f.y - 1, y1: f.y + 3 });
    const h = 1.9,
      N = 12,
      m = roundMap(f, R, R, h, 0);
    ZI.dreh(g, f, [[0.06, -1.05], [0.2, -0.98], [0.24, -0.86], [0.5, -0.42], [0.86, -0.12], [1.12, -0.06], [1.12, 0.06], [1, 0.08]].map(([q, w]) => [q * R, w]), N, () => stoneC(r, S.lt, 0.25), { mark: M.stone });
    mauer(z, m, m.L, 0.05, h, [], S.mat === 'fach' ? 'putz' : undefined, { t: 0.18, seg: 0.5 });
    for (const k of [-0.95, 0, 0.95]) P.win(g, m, ((k + TAU) % TAU) * R, 0.55, 0.36, 0.9, r, { kind: 'arch', frame: S.lt, lead: M.klar, mull: 0 });
    for (let k = 0; k < 10; k++) RT.sims(g, m, h, (k / 10) * m.L, ((k + 1) / 10) * m.L, 0.13, S.lt, r, 0.14);
    if (helm === 'zinnen') P.battle(g, roundMap(f, R + 0.06, R + 0.06, 1, h), TAU * (R + 0.06), 0.35, r, S.sc, { w: 0.34, gap: 0.24, h: 0.4, t: 0.25 }), g.cyl(f, 0, h, 0, R, R, 0.12, N, S.lt);
    else if (helm === 'zwiebel') P.dome(g, f, h + 0.08, [[1.25, 0], [1.05, 0.15], [0.8, 0.32], [0.95, 0.65], [1.05, 0.95], [0.85, 1.3], [0.4, 1.7], [0.08, 2.2]].map(([q, w]) => [q * R, w * R]), S.ku, r, 12);
    else kegel(z, f, h + 0.05, R + 0.26, R * 2.6);
    licht(z, f.p(0, 1, R + 0.5), 2.6);
    da++;
  }
  return da > 0;
}
// Freitreppe an der Wand hinauf zu einer Laube auf Säulen
export function hochlaube(z, { b = 2.6, l = 3.4, h = 2.5, holz = 0, seiten = [0, 1, 3, 2], art = 2 }) {
  const { g, S, r } = z,
    t = 1.55;
  let p = null;
  for (const k of [1, 0.85]) if ((p = z.T.wand({ b: (b + l) * k, v0: 0.6, v1: h + 1.9, t: t + 0.4, seiten, wo: z.wo, eben: 0.6 }))) { (b *= k), (l *= k); break; }
  if (!p) return false;
  const H = hang(z, p.f, b + l, t);
  if (H[1] - H[0] > 1.2) return false;
  // Treppe führt von der Seite hinauf, an der mehr Platz bleibt
  const s = p.u > 0 ? 1 : -1,
    f = p.f.sub(0, H[1] + 0.05, 0),
    x = s * (b + l) / 2 - (s * b) / 2,
    m = boxMap(f),
    lo = H[0] - H[1] - 0.45,
    x0 = x - (s * b) / 2,
    x1 = x0 - s * l;
  z.T.nimm(p.f, b + l, t, 0, h + 3.2);
  if (holz) {
    B2.steps(g, m, x1, x0, 0, h, 0.12, t - 0.15, S, r);
    g.mk = M.wood;
    g.hx(m, x - b / 2, x + b / 2, h - 0.2, h, -p.tief, t, S.wc);
    for (const e of [-1, 1]) staender(z, f, x + e * (b / 2 - 0.14), t - 0.15, lo + 0.4, h + 2.15, 0.19);
    for (const e of [-1, 1]) kopfband(z, { at: (u, v, o) => m.at(u, v, t - 0.15 + o) }, x + e * (b / 2 - 0.2), h - 0.18, -e, 0.7);
    B2.railing(g, m, x - b / 2 + 0.1, x + b / 2 - 0.1, h, t, S, art % 3);
    g.hx(m, x - b / 2 - 0.1, x + b / 2 + 0.1, h + 2.1, h + 2.3, t - 0.26, t - 0.05, S.tc);
    g.mk = M.box;
  } else {
    // Bogen unter dem Podest
    const w = wallMap(f, x - b / 2, t, x + b / 2, t, 0),
      A = P.mkArch(b * 0.56),
      v = h - 0.6 - A.rise;
    mauer(z, w, b, lo, h, [{ u: b / 2, v: lo, w: b * 0.56, h: v - lo + A.rise, half: (q) => A.half(Math.max(0, q - v + lo)) }], undefined, { t: 0.4 });
    A.ring(g, w, b / 2, v, 0.2, -0.42, 0.09, () => stoneC(r, S.lt, 0.4));
    const sd = s > 0 ? wallMap(f, x + b / 2, t, x + b / 2, -p.tief, 0) : wallMap(f, x - b / 2, -p.tief, x - b / 2, t, 0);
    mauer(z, sd, t + p.tief, lo, h, [], undefined, { t: 0.3 });
    g.hx(m, x - b * 0.42, x + b * 0.42, lo, h - 0.3, 0.02, 0.05, NACHT);
    g.mk = M.stone;
    g.hx(m, x - b / 2 - 0.08, x + b / 2 + 0.08, h - 0.06, h + 0.08, -p.tief, t + 0.1, S.lt);
    g.mk = M.box;
    RT.lauf(g, m, x1, x0, h, 0.08, t, gyL(z, f), S, r, art);
    RT.bruestung(g, m, x - b / 2 + 0.1, h + 0.06, x + b / 2 - 0.1, h + 0.06, t, S, r, art);
    for (const e of [-1, 1]) GL.saeule(g, f, x + e * (b / 2 - 0.18), h + 0.05, t - 0.2, 0.12, 2.1, S.lt, r);
    g.mk = M.stone;
    g.hx(m, x - b / 2 - 0.05, x + b / 2 + 0.05, h + 2.12, h + 2.36, t - 0.4, t + 0.03, S.lt);
    g.mk = M.box;
  }
  P.door(g, { at: (u, v, o) => m.at(u, v + h + 0.02, o) }, x, r, { w: 0.95, h: 1.95, paint: S.pt, frame: S.tc, stoneC: S.lt, arch: !holz, step: false });
  pult(z, f.sub(x, h, 0), b, t, 3, 2.32, { zb: -p.tief - 0.05, ov: 0.25, ox: 0.16 });
  leuchte(z, f.p(x, h + 2.2, t * 0.6), 4);
  RT.wappen(g, m, x, h - 0.3 + (holz ? 0.15 : 0), 0.5, r, t + 0.05);
  return true;
}
// Säulenvorhalle mit Giebel
export function portikus(z, { b = 3.6, t = 1.9, h = 3, zeichen: k, seiten = [0, 1, 3, 2] }) {
  const { g, S, r, T } = z;
  let p = null;
  // am liebsten vor die Tür
  const D = T.tuer;
  if (D && !z.wo) for (const k2 of [1, 0.8, 0.66]) {
    p = T.wand({ b: b * k2, v0: 0.5, v1: h * 0.9, t: t + 0.4, seiten: [0, 1, 2, 3], eben: 0.9, tuer: false, mitte: 0, sammeln: (T._l = []) });
    const q = T._l.map((e) => [e, ((o) => hyp(o[0] - e.f.x, o[2] - e.f.z))(T.F.p(D[0], 0, D[1]))]).sort((a, c) => a[1] - c[1])[0];
    p = q && q[1] < 0.9 ? q[0] : null;
    if (p) { b *= k2; p.tor = 1; break; }
  }
  if (!p) for (const k2 of [1, 0.8]) if ((p = T.wand({ b: b * k2, v0: 0.5, v1: h, t: t + 0.4, seiten, wo: z.wo, eben: 0.7 }))) { b *= k2; break; }
  if (!p) return false;
  const H = hang(z, p.f, b, t);
  if (H[1] - H[0] > 1.4) return false;
  const y = boden(z, p.f, b, t, { z0: -p.tief - 0.05, auf: 0.12 }),
    f = p.f.sub(0, y, 0),
    n = b > 3 ? 4 : 2,
    m = boxMap(f);
  T.nimm(p.f, b, t, 0, h + 2);
  for (let i = 0; i < n; i++) GL.saeule(g, f, lerp(-b / 2 + 0.3, b / 2 - 0.3, i / (n - 1)), 0, t - 0.32, 0.17, h - 0.3, S.lt, r, 10);
  g.mk = M.stone;
  g.hx(m, -b / 2, b / 2, h - 0.3, h + 0.08, t - 0.58, t - 0.05, S.lt);
  for (const e of [-1, 1]) g.hx(m, e * (b / 2 - 0.25) - 0.22, e * (b / 2 - 0.25) + 0.22, h - 0.3, h + 0.08, -p.tief, t - 0.3, S.lt);
  g.hx(m, -b / 2 + 0.2, b / 2 - 0.2, h - 0.02, h + 0.06, -p.tief, t - 0.3, S.lt.map((v) => v * 0.8));
  g.mk = M.box;
  sattel(z, f.sub(0, 0, t / 2 - 0.1, Math.PI / 2), t + 0.1, b / 2 + 0.05, h + 0.06, { p: 0.72, ov: 0.2, ox: 0.12, mat: 'putz' });
  if (k) zeichen(z, { at: (u, v, o) => m.at(u, v, o + t - 0.02) }, 0, h + b * 0.16, clamp(b * 0.2, 0.5, 0.75), k);
  if (!p.tor) P.door(g, { at: (u, v, o) => m.at(u, v, o + 0.02) }, 0, r, { w: 1.2, h: 2.2, paint: S.pt, frame: S.tc, stoneC: S.lt, step: false });
  for (const e of [-1, 1]) leuchte(z, f.p(e * b * 0.26, h - 0.35, t * 0.5), 3.4);
  return true;
}
// ---------- Weinlaube ----------
export function weinlaube(z, { b = 4.4, t = 2.6, was = 'tische', art = 'wein', seiten = [1, 3, 0, 2] }) {
  const { g, S, r } = z;
  let p = null;
  for (const k of [1, 0.82, 0.66]) if ((p = z.T.wand({ b: b * k, v0: 0.5, v1: 2.3, t: t + 0.2, seiten, wo: z.wo, eben: 0.9 }))) { b *= k; break; }
  if (!p) for (const k of [1, 0.82, 0.66]) if ((p = z.T.rand({ b: b * k, v0: 0.5, v1: 2.3, t: t + 0.2, seiten, wo: z.wo, eben: 0.9 }))) { b *= k; break; }
  if (!p) return false;
  const H = hang(z, p.f, b, t);
  if (H[1] - H[0] > 1.6) return false;
  const y = boden(z, p.f, b, t, { art: 'stein', z0: -p.tief - 0.1 }),
    f = p.f.sub(0, y, 0),
    h = 2.45,
    n = Math.max(2, Math.round(b / 1.7)),
    B = { wein: [hex(0x6f8f3a), hex(0x55803a), hex(0x7f9a3a)], rosen: [hex(0x4f7a34), hex(0x5d8a3c)], hopfen: [hex(0x7fa040), hex(0x94b04e)], herbst: [hex(0xb8482a), hex(0xd98a3a), hex(0x8f3a2a)] }[art];
  z.T.nimm(p.f, b, t, 0, h + 0.4);
  g.mk = M.wood;
  for (let i = 0; i <= n; i++) {
    const x = lerp(-b / 2 + 0.1, b / 2 - 0.1, i / n);
    g.mk = M.wood;
    staender(z, f, x, t - 0.14, 0, h, 0.13);
    if (p.los) staender(z, f, x, 0.14, 0, h, 0.13);
    g.mk = M.wood;
    g.box(f, x, h + 0.1, (t - p.tief) / 2 + 0.12, 0.09, 0.12, t + p.tief + 0.35, vary(r, S.tc, 0.1));
  }
  for (const o of [0.12, t * 0.5, t - 0.14]) g.box(f, 0, h, o, b + 0.3, 0.11, 0.1, vary(r, S.tc, 0.1));
  g.mk = M.box;
  const N = z.lo ? 160 : Math.round(b * t * 34);
  for (let i = 0; i < N; i++) g.leaf(f.p(r.r(-b / 2 - 0.1, b / 2 + 0.1), h + 0.26 + r() * 0.16 - 0.1 * Math.abs(r() - 0.5), r.r(-0.02, t + 0.15)), r.r(0.2, 0.32), [r.r(-0.7, 0.7), 1, r.r(-0.7, 0.7)], vary(r, r.p(B), 0.16));
  for (let i = 0; i <= n; i++) for (let j = 0; j < 22; j++) g.leaf(f.p(lerp(-b / 2 + 0.1, b / 2 - 0.1, i / n) + r.r(-0.16, 0.16), r() * h, t - 0.14 + r.r(-0.1, 0.18)), r.r(0.15, 0.24), [r.r(-0.6, 0.6), 0.5, 1], vary(r, r.p(B), 0.16));
  // Trauben, Rosen oder Hopfendolden
  for (let i = 0, k = Math.round(b * 4); i < k; i++) {
    const q = f.p(r.r(-b / 2 + 0.2, b / 2 - 0.2), h - 0.12, r.r(0.3, t));
    if (art === 'rosen') for (let j = 0; j < 4; j++) g.leaf([q[0] + r.r(-0.2, 0.2), q[1] + 0.48 + r() * 0.1, q[2] + r.r(-0.2, 0.2)], 0.17, [r.r(-0.5, 0.5), 1, r.r(-0.5, 0.5)], vary(r, r.p([hex(0xe87ba0), hex(0xd8392f), hex(0xf3efe6)]), 0.1), 2);
    else for (let j = 0; j < 6; j++) g.sphere([q[0] + r.r(-0.06, 0.06), q[1] - j * 0.045 + 0.05, q[2] + r.r(-0.06, 0.06)], 0.05, 0.05, 0.05, vary(r, art === 'hopfen' ? hex(0xa8c060) : hex(0x5a3a78), 0.15), 0, 5, 3);
  }
  INHALT[was](z, f.sub(0, 0, 0.1), b - 0.4, t - 0.4, 1);
  leuchte(z, f.p(0, h - 0.05, t * 0.5), 4.5);
  return true;
}
// ---------- Kamin außen ----------
export function schlot(z, { seiten = [1, 3, 2, 0], b = 1.3, mehr = 1, rohre = 1, feuer = 0 }) {
  const { g, S, r } = z,
    p = z.T.wand({ b: b + 0.1, v0: 0.4, v1: 2.4, t: 1.1, seiten, wo: z.wo, eben: 0.7, mitte: 0.02 });
  if (!p) return false;
  const lo = hang(z, p.f, b, 1)[0] - 0.4,
    f = p.f.sub(0, 0, 0.42),
    top = z.T.oben - p.f.y > 11 ? 8 : Math.max(4, Math.min(z.T.oben - p.f.y + 0.2, 7.4)) + mehr * 0.4,
    vs = clamp(top * 0.42, 1.7, 3);
  z.T.nimm(p.f, b, 0.95, 0, top);
  g.hx(boxMap(p.f), -b / 2 + 0.1, b / 2 - 0.1, lo, vs, -p.tief - 0.15, 0.2, S.sc.map((v) => v * 0.8));
  P.stack(g, f, 0, lo, 0, vs - lo, b, 0.92, r, S.sc);
  g.mk = M.stone;
  for (let i = 0; i < 4; i++) g.box(f, 0, vs + i * 0.2, -i * 0.045, lerp(b, 0.72, (i + 0.6) / 4), 0.2, lerp(0.92, 0.62, (i + 0.6) / 4), stoneC(r, S.lt, 0.4));
  g.mk = M.box;
  P.stack(g, f, 0, vs + 0.8, -0.13, top - vs - 0.8, 0.7, 0.6, r, S.sc);
  g.hx(boxMap(f), -0.3, 0.3, vs, Math.min(top - 0.4, vs + 1.6), -0.6 - p.tief, -0.38, S.sc.map((v) => v * 0.8));
  P.crown(g, f, 0, top, -0.13, 0.7, 0.6, rohre ? 3 : 1, r, S.sc);
  if (feuer) GT.glutloch(g, wallMap(f, -0.5, 0.47, 0.5, 0.47, 0), 0.5, hang(z, p.f, b, 1)[1] + 0.35, 0.66, 0.8, r, S.lt, { R: 5, ring: 0.16 });
  return true;
}
// ---------- Kran an der Wand ----------
export function kran(z, { last = 'kiste', seiten = [0, 1, 3, 2], hoch = 5, haus = 1, l = 1.9 }) {
  const { g, S, r } = z,
    b = 1.7;
  let p = null,
    v;
  for (v of [hoch, hoch - 0.8, hoch - 1.6, 2.9]) if ((p = z.T.wand({ b, v0: v - 1.2, v1: v + 0.7, t: l + 0.3, seiten, wo: z.wo, eben: 0.5, hoch: 1, weg: false, mitte: 0.3, last: l }))) break;
  if (!p) {
    const q = z.T.rand({ b: 1.8, t: l + 1.6, seiten, wo: z.wo });
    if (!q) return false;
    z.T.nimm(q.f, 1.8, l + 1.4, 0, 5);
    // Kein Platz an der Wand: ein Drehkran auf eigenem Fuß davor
    const y = boden(z, q.f, 1.8, 1.8, { z0: 0 }),
      f = q.f.sub(0, y, 0.85),
      m = { at: (o, h, x) => f.p(x, h, o) },
      e = l + 0.35;
    g.mk = M.wood;
    for (const a of [0, 1]) g.box(f.sub(0, 0, 0, (a * Math.PI) / 2 + 0.785), 0, 0, 0, 1.9, 0.18, 0.2, S.tc);
    g.box(f, 0, 0, 0, 0.3, 4, 0.3, S.tc);
    for (let i = 0; i < 4; i++) g.beam({ at: (o, h, x) => f.sub(0, 0, 0, i * 1.571 + 0.785).p(x, h, o) }, 0.85, 0.12, 0.12, 1.25, 0.13, -0.06, 0.06, vary(r, S.tc, 0.1));
    g.beam(m, -1, 3.75, e + 0.15, 4.35, 0.24, -0.11, 0.11, S.tc);
    g.beam(m, 0.1, 2.3, e * 0.68, 4.05, 0.15, -0.06, 0.06, S.tc);
    g.mk = M.stone;
    g.box(f, 0, 3.35, -0.95, 0.6, 0.5, 0.45, stoneC(r, S.sc, 0.4));
    g.mk = M.box;
    // Haspel mit Kurbel
    g.tube(f.p(-0.5, 1.05, 0.28), f.p(0.5, 1.05, 0.28), 0.13, S.wc, 9);
    for (const x of [-1, 1]) g.tube(f.p(x * 0.5, 1.05, 0.28), f.p(x * 0.5, 1.4, 0.28), 0.03, IRON, 4), g.tube(f.p(x * 0.5, 1.4, 0.28), f.p(x * 0.72, 1.4, 0.28), 0.03, IRON, 4);
    g.tube(f.p(0, 1.15, 0.36), f.p(0, 4.05, e * 0.72), 0.02, hex(0xbfa878), 3);
    g.arc({ at: (a, h, o) => m.at(e + a, 4.08 + h, o) }, 0, 0, 0.03, 0.17, 0, TAU, 12, -0.05, 0.05, S.wc);
    U.seil(z, f.p(0, 3.95, e), 1.7, LAST[last]);
    GT.person(g, f.sub(0.75, 0, 0.75, -2.7), r, { re: [0.05, 1.3, 0.42], li: [-0.25, 1.2, 0.36] });
    kegel(z, f, 4.3, 0.55, 0.6, { poly: 4 });
    return true;
  }
  const f = p.f.sub(0, v, 0),
    m = { at: (o, y, x) => f.p(x, y, o) },
    d = haus ? 0.95 : 0;
  z.T.nimm(p.f, b, l, 0.4, v + 2);
  if (haus) {
    // Kranstube aus Brettern
    const w = 0.78,
      hh = 1.45;
    g.mk = M.wood;
    g.box(f, 0, -0.14, d / 2 - p.tief / 2, w * 2 + 0.16, 0.14, d + p.tief, S.tc);
    for (const e of [-1, 1]) g.beam(m, 0, -1.15, d - 0.06, -0.1, 0.15, e * (w - 0.1) - 0.07, e * (w - 0.1) + 0.07, vary(r, S.tc, 0.1));
    for (const e of [-1, 1]) P.boards(g, e > 0 ? wallMap(f, w, d, w, -p.tief, 0) : wallMap(f, -w, -p.tief, -w, d, 0), d + p.tief, 0, hh, [], S.wc, r, {});
    P.boards(g, wallMap(f, -w, d, w, d, 0), w * 2, 0, hh + 0.75, [{ u: w, v: 0.02, w: 0.86, h: 1.3 }], S.wc, r, { lim: (u) => hh + 0.95 * (1 - Math.abs(u - w) / w) });
    g.mk = M.box;
    g.hx(boxMap(f), -0.5, 0.5, 0, 1.36, d - 0.3, d - 0.25, NACHT);
    for (const e of [-1, 1]) { g.mk = M.wood; g.hx(boxMap(f), e * 0.68 - 0.24, e * 0.68 + 0.24, 0.05, 1.3, d + 0.02, d + 0.07, S.pt); g.mk = M.box; }
    sattel(z, f.sub(0, 0, (d - p.tief) / 2, Math.PI / 2), d + p.tief, w, hh, { p: 1.25, k: 0.55, ov: 0.2, ox: 0.14, gable: 0, ends: [0, 0] });
  }
  // Ausleger mit Rolle
  const y = haus ? 1.52 : 0.35,
    e = l + d * 0.4;
  g.mk = M.wood;
  g.beam(m, -p.tief - 0.3, y, e + 0.15, y + 0.06, 0.24, -0.11, 0.11, S.tc);
  if (!haus) for (const x of [-1, 1]) g.beam(m, 0, y - 0.95, e * 0.7, y - 0.05, 0.13, x * 0.04 - 0.05, x * 0.04 + 0.05, S.tc);
  g.mk = M.box;
  g.arc({ at: (a, w, o) => m.at(e + a, y - 0.22 + w, o) }, 0, 0, 0.03, 0.17, 0, TAU, 12, -0.05, 0.05, S.wc);
  const unten = z.T.grund(f.p(0, 0, e)) - f.y;
  U.seil(z, f.p(0, y - 0.35, e), clamp(-unten * 0.42, 0.7, 2.6), LAST[last]);
  if (haus) GT.person(g, f.sub(0, 0, d - 0.22), r, { re: [0.16, 1.2, 0.36], li: [-0.16, 1.25, 0.36] });
  licht(z, f.p(0, 0.8, d + 0.5), 3);
  return true;
}
// ---------- Wasser ----------
// Tor mit Stufen hinunter zum Wasser, sonst zu einem kleinen Becken
export function wassertor(z, { b = 2.6, was = 'boot' }) {
  const { g, S, r, T } = z;
  let p = null,
    nass = 0;
  const l = [];
  T.wand({ b: b + 0.6, v0: 0.4, v1: 2.4, t: 2.6, wo: z.wo, seiten: [0, 1, 2, 3], eben: 0.8, nass: true, sammeln: l });
  for (const q of l) {
    const h = z.c.h(...((e) => [e[0], e[2]])(q.f.p(0, 0, 3)));
    q.k = h < WL - 0.05 ? 2 - Math.abs(q.u) * 0.05 : -q.w;
    if (!p || q.k > p.k) p = q;
  }
  if (!p) return false;
  nass = p.k > 1;
  const f = p.f,
    m = wallMap(f, -b / 2, 0, b / 2, 0, 0),
    A = P.mkArch(b * 0.72),
    v = 2.1 - A.rise + 0.35,
    lo = Math.min(hang(z, f, b, 2.4)[0], WL - f.y) - 0.5;
  T.nimm(f, b + 0.6, 2.6, 0, 3);
  // Torbau vor der Wand
  g.mk = M.stone;
  mauer(z, { at: (u, w, o) => m.at(u, w, o + 0.32), L: b }, b, lo, 3, [{ u: b / 2, v: lo, w: b * 0.72, h: v - lo + A.rise, half: (y) => A.half(Math.max(0, y - v + lo)) }], undefined, { t: 0.32 + p.tief });
  for (const e of [-1, 1]) g.hx(m, b / 2 + e * (b / 2) - 0.04, b / 2 + e * (b / 2) + 0.04, lo, 3, -p.tief, 0.3, S.sc);
  A.ring(g, m, b / 2, v, 0.26, 0, 0.44, () => stoneC(r, S.lt, 0.4));
  RT.sims(g, { at: (u, w, o) => m.at(u, w, o + 0.32) }, 3, 0, b, 0.14, S.lt, r, 0.18);
  g.hx(m, b * 0.14, b * 0.86, lo, v + 0.05, 0.02, 0.05, NACHT);
  g.arc(m, b / 2, v, 0, b * 0.36, 0, Math.PI, 8, 0.02, 0.05, NACHT);
  g.mk = M.wood;
  // Fallgatter halb oben
  for (let i = 0; i < 7; i++) g.hx(m, b / 2 + (i / 6 - 0.5) * b * 0.66 - 0.035, b / 2 + (i / 6 - 0.5) * b * 0.66 + 0.035, v - 0.15, v + A.half ? v + Math.sqrt(Math.max(0.02, 1 - ((i / 6 - 0.5) * 1.84) ** 2)) * A.rise * 0.95 : v, 0.12, 0.2, S.tc);
  for (const y of [0.05, 0.45]) g.hx(m, b * 0.16, b * 0.84, v + y, v + y + 0.08, 0.1, 0.22, S.tc);
  g.mk = M.box;
  pult(z, f.sub(0, 0, 0), b, 0.4, 3.75, 3.2, { zb: -p.tief - 0.05, ov: 0.3, ox: 0.12, k: 0.55, sparren: false });
  leuchte(z, f.p(0, v + A.rise - 0.05, 0.75), 4);
  if (nass) {
    // Rampe aus Bohlen ins Wasser mit Pollern
    g.mk = M.wood;
    for (let i = 0; i < 9; i++) {
      const o = 0.3 + i * 0.27,
        y = Math.max(WL - f.y + 0.12, hang(z, f, b * 0.7, 0.8)[1] + 0.06);
      g.box(f, 0, y - 0.07, o + 0.12, b * 0.78, 0.07, 0.25, vary(r, S.wc, 0.14));
      if (i % 4 === 0) for (const e of [-1, 1]) g.cyl(f, e * b * 0.41, z.c.h(...((q) => [q[0], q[2]])(f.p(e * b * 0.41, 0, o))) - f.y - 0.3, o + 0.1, 0.1, 0.09, y + 0.75 - (z.c.h(...((q) => [q[0], q[2]])(f.p(e * b * 0.41, 0, o))) - f.y - 0.3), 7, S.tc);
    }
    g.mk = M.box;
  } else {
    const y = boden(z, f, b, 2.3, { z0: 0.3 });
    INHALT[was](z, f.sub(0, y, 0.45), b, 1.8, 0);
  }
  return true;
}
// Wasserrad mit Rinne. Wo kein Bach ist, steht es in einem gemauerten Becken
export function wasserrad(z, { R = 1.75, seiten = [1, 3, 2, 0] }) {
  const { g, S, r, T } = z;
  let p = null;
  for (const k of [1, 0.85, 0.7]) if ((p = T.wand({ b: R * 2 * k + 0.4, v0: 0.6, v1: Math.min(2.4, R * 1.5), t: 1.6, seiten, wo: z.wo, eben: 0.7, nass: true }))) { R *= k; break; }
  p ||= T.rand({ b: R * 2 + 0.4, t: 1.6, seiten, wo: z.wo, nass: true });
  if (!p) return false;
  const f = p.f,
    H = hang(z, f, R * 2, 1.5),
    y = Math.max(H[1] + 0.05, WL - f.y + 0.05),
    b = R * 2 + 0.3,
    ay = y + R * 0.84,
    o = 0.78;
  T.nimm(f, b, 1.6, 0, R * 2 + 0.6);
  // Becken
  for (const m of [wallMap(f, -b / 2, 1.45, b / 2, 1.45, 0), wallMap(f, b / 2, 1.45, b / 2, 0, 0), wallMap(f, -b / 2, 0, -b / 2, 1.45, 0)]) for (let u = 0; u < m.L - 0.05; u += 0.6) g.brick(m, u + 0.004, Math.min(m.L, u + 0.596), H[0] - 0.4, y + 0.28, -0.24, 0.02 + r() * 0.03, stoneC(r, S.lt, 0.5));
  for (let i = 0; i < 5; i++) g.quad(f.p(lerp(-b / 2, b / 2, i / 5) + 0.1, y + 0.12, 1.25), f.p(lerp(-b / 2, b / 2, (i + 1) / 5) - 0.02, y + 0.12, 1.25), f.p(lerp(-b / 2, b / 2, (i + 1) / 5) - 0.02, y + 0.12, -0.05), f.p(lerp(-b / 2, b / 2, i / 5) + 0.1, y + 0.12, -0.05), vary(r, hex(0x5f9ca4), 0.06), 0, null, null, [0, 1, 0]);
  g.out.anim.push({ k: 'wheel', p: f.p(0, ay, o), r: f.r, R });
  // Welle und Lagerstein
  g.tube(f.p(0, ay, -p.tief - 0.2), f.p(0, ay, 1.32), 0.13, S.tc, 8);
  g.mk = M.stone;
  g.box(f, 0, H[0] - 0.4, 1.34, 0.5, ay - H[0] + 0.24, 0.24, stoneC(r, S.lt, 0.4));
  g.mk = M.wood;
  // Rinne auf Stützen
  const v = ay + R + 0.1;
  for (const e of [-1, 1]) g.box(f, -b * 0.36, v, o + e * 0.32, b * 0.72, 0.28, 0.06, S.wc);
  g.box(f, -b * 0.36, v - 0.05, o, b * 0.72, 0.06, 0.68, S.wc);
  for (const w of [-0.28, 0.28]) g.box(f, -b * 0.62, H[0] - 0.3, o + w, 0.13, v - H[0] + 0.28, 0.13, S.tc);
  g.mk = M.box;
  g.quad(f.p(-b * 0.72, v + 0.16, o + 0.28), f.p(-0.02, v + 0.14, o + 0.28), f.p(-0.02, v + 0.14, o - 0.28), f.p(-b * 0.72, v + 0.16, o - 0.28), hex(0x7fb4bc), 0, null, null, [0, 1, 0]);
  for (let i = 0; i < 3; i++) ZI.strahl(g, f.p(-0.02, v + 0.12, o - 0.2 + i * 0.2), f.p(R * 0.55, ay + R * 0.6, o - 0.2 + i * 0.2), 0.05, r, 0.07);
  return true;
}
// ---------- Brauerei und Wirtshaus ----------
export function kesselhaus(z, { R = 0.95, seiten = [1, 3, 2, 0], n = 1 }) {
  const { g, S, r } = z,
    b = n * (R * 2.7) + 0.5,
    t = R * 2.9;
  let p = null,
    k;
  for (k of [1, 0.85, 0.7]) if ((p = z.T.wand({ b: b * k, v0: 0.5, v1: 2.2, t: t * k, seiten, wo: z.wo, eben: 0.8 }))) break;
  if (!p) for (k of [1, 0.85, 0.7]) if ((p = z.T.rand({ b: b * k, v0: 0.5, v1: 2.2, t: t * k, seiten, wo: z.wo, eben: 0.8 }))) break;
  if (!p) return false;
  R *= k;
  const H = hang(z, p.f, b * k, t * k);
  if (H[1] - H[0] > 1.6) return false;
  const y = boden(z, p.f, b * k, t * k, { art: 'ziegel', z0: -p.tief - 0.1 }),
    f = p.f.sub(0, y, 0);
  z.T.nimm(p.f, b * k, t * k, 0, 4);
  for (let i = 0; i < n; i++) {
    const e = f.sub(((i + 0.5) / n - 0.5) * b * k, 0, R * 1.4),
      top = GT.kessel(z.O, e, R, r, { feuer: 1 });
    // Kupferrohr zurück ins Haus
    GL.rohr(g, [e.p(0, top - 0.1, 0), e.p(0, top + 0.35, 0), e.p(0, top + 0.5, -0.2), e.p(0, p.los ? 0.1 : top + 0.35, -R * 1.4 - p.tief + (p.los ? 0.25 : 0))], R * 0.13, r);
    g.out.smoke.push(e.p(0.1, top + 0.7, 0));
    licht(z, e.p(0, 1.2, R + 0.9), 4);
  }
  GT.person(g, f.sub(b * k * 0.36, 0, t * k * 0.82, -2.4), r, { re: [0.2, 1.3, 0.36], li: [-0.16, 1.15, 0.34] });
  GT.fass(g, f.sub(-b * k * 0.38, 0, t * k * 0.85), r);
  return true;
}
// Riesenfass mit Tür: man geht durch den Deckel hinein
export function fasshaus(z, { R = 1.45, L = 2.5, seiten = [1, 3, 0, 2] }) {
  const { g, S, r } = z,
    b = R * 2 + 0.4;
  let p = null,
    k;
  for (k of [1, 0.85, 0.7]) if ((p = z.T.wand({ b: b * k, v0: 0.5, v1: R * 1.9 * k, t: L * k + 0.9, seiten, wo: z.wo, eben: 0.9 }))) break;
  if (!p) for (k of [1, 0.85, 0.7]) if ((p = z.T.rand({ b: b * k, v0: 0.5, v1: R * 1.9 * k, t: L * k + 0.9, seiten, wo: z.wo, eben: 0.9 }))) break;
  if (!p) return false;
  (R *= k), (L *= k);
  const H = hang(z, p.f, b * k, L);
  if (H[1] - H[0] > 1.5) return false;
  const y = boden(z, p.f, b * k, L + 0.75, { z0: -p.tief - 0.1 }),
    f = p.f.sub(0, y + 0.1, 0);
  z.T.nimm(p.f, b * k, L + 0.75, 0, R * 2 + 0.5);
  GT.riesenfass(z.O, f.sub(0, 0, L / 2 - p.tief * 0.5), R, L + p.tief, r, { n: 20 });
  g.mk = M.wood;
  for (const o of [0.35, L - 0.4]) for (const e of [-1, 1]) g.hq(boxMap(f), e * R * 0.75 - 0.35, e * R * 0.75 + 0.35, e * R * 0.75 - 0.05 + e * 0.12, e * R * 0.75 + 0.05 + e * 0.12, -0.1, R * 0.6, o - 0.12, o + 0.12, S.tc);
  g.mk = M.box;
  const m = { at: (u, v, o) => f.p(u, v, o + L * 0.94 - p.tief * 0.06 + 0.02) };
  P.door(g, m, 0, r, { w: 0.86 * k + 0.1, h: Math.min(1.9, R * 1.35), paint: S.pt, frame: S.tc, stoneC: S.lt, v: 0.1 });
  for (const e of [-1, 1]) P.win(g, m, e * R * 0.6, R * 0.85, 0.36, 0.36, r, { kind: 'round', frame: S.tc, lead: M.klar });
  zeichen(z, m, 0, R * 1.62, 0.36 * k + 0.05, 'krug');
  leuchte(z, f.p(R * 0.55, R * 1.62, L + 0.35), 3.6);
  if (!z.lo) GT.fass(g, f.sub(-R * 0.86, -0.1, L + 0.45), r, 0.85);
  return true;
}
// ---------- Burg ----------
// Zugbrücke mit Graben vor einem Torbogen
export function zugbruecke(z, { b = 2.7, l = 3, seiten = [0, 1, 3, 2] }) {
  const { g, S, r, T } = z;
  let p = null;
  if (T.tuer && !z.wo) {
    const l2 = [];
    T.wand({ b, v0: 0.6, v1: 3, t: l + 0.4, seiten: [0, 1, 2, 3], eben: 1, tuer: false, sammeln: l2 });
    const D = T.F.p(T.tuer[0], 0, T.tuer[1]),
      q = l2.map((e) => [e, hyp(D[0] - e.f.x, D[2] - e.f.z)]).sort((a, c) => a[1] - c[1])[0];
    if (q && q[1] < 1.3) p = q[0];
  }
  p ||= T.wand({ b, v0: 0.6, v1: 3, t: l + 0.4, seiten, wo: z.wo, eben: 0.9 });
  if (!p) return false;
  const H = hang(z, p.f, b, l);
  if (H[1] - H[0] > 1.4) return false;
  const y = H[1] + 0.1,
    f = p.f.sub(0, y, 0),
    m = boxMap(f),
    A = P.mkArch(1.7),
    h = 2.75;
  T.nimm(p.f, b + 0.4, l + 0.2, 0, 4.4);
  // Graben: gemauerter Rand, dunkles Wasser
  const w = b + 0.5;
  for (const q of [wallMap(f, -w / 2, l - 0.25, w / 2, l - 0.25, 0), wallMap(f, w / 2, l - 0.25, w / 2, 0, 0), wallMap(f, -w / 2, 0, -w / 2, l - 0.25, 0)]) for (let u = 0; u < q.L - 0.05; u += 0.62) g.brick(q, u + 0.004, Math.min(q.L, u + 0.616), H[0] - H[1] - 0.45, 0.02, -0.26, 0.03 + r() * 0.03, stoneC(r, S.sc, 0.5));
  g.quad(f.p(-w / 2 + 0.2, -0.07, l - 0.45), f.p(w / 2 - 0.2, -0.07, l - 0.45), f.p(w / 2 - 0.2, -0.07, -0.05), f.p(-w / 2 + 0.2, -0.07, -0.05), hex(0x3f6a70), 0, null, null, [0, 1, 0]);
  // Torgewände vor der Wand
  g.mk = M.stone;
  for (const e of [-1, 1]) for (let v = -0.3; v < h + 0.9; v += 0.42) g.box(f, e * 1.12, v, 0.1 - p.tief / 2, 0.52 + r() * 0.04, 0.41, 0.5 + p.tief, stoneC(r, S.sc, 0.5));
  A.ring(g, { at: (u, v, o) => m.at(u, v, o) }, 0, h - A.rise, 0.28, -p.tief, 0.36, () => stoneC(r, S.lt, 0.4));
  g.box(f, 0, h + 0.2, 0.1 - p.tief / 2, 2.8, 0.62, 0.5 + p.tief, stoneC(r, S.sc, 0.3));
  P.battle(g, wallMap(f, -1.45, 0.34, 1.45, 0.34, 0), 2.9, h + 1.05, r, S.sc, { w: 0.42, gap: 0.3, h: 0.45, t: 0.34 });
  g.mk = M.box;
  g.hx(m, -0.85, 0.85, 0, h - A.rise, -0.02, 0.03, NACHT);
  g.arc(m, 0, h - A.rise, 0, 0.85, 0, Math.PI, 8, -0.02, 0.03, NACHT);
  // Fallgatter
  for (let i = 0; i < 5; i++) g.hx(m, (i - 2) * 0.32 - 0.035, (i - 2) * 0.32 + 0.035, h - A.rise - 0.35, h - 0.12 - Math.abs(i - 2) * 0.13, 0.06, 0.13, IRON);
  for (const v of [-0.1, 0.25]) g.hx(m, -0.82, 0.82, h - A.rise + v, h - A.rise + v + 0.06, 0.05, 0.14, IRON);
  // Brücke, liegt über dem Graben
  g.mk = M.wood;
  for (let i = 0; i < 10; i++) g.box(f, 0, 0.05, 0.42 + (i + 0.5) * ((l - 0.4) / 10), 1.85, 0.1, (l - 0.4) / 10 - 0.015, vary(r, S.wc, 0.16));
  for (const e of [-1, 1]) {
    g.box(f, e * 0.88, 0.02, l / 2 + 0.2, 0.14, 0.2, l - 0.4, S.tc);
    // Wippbaum und Kette
    g.beam({ at: (o, v, x) => f.p(x, v, o) }, -0.1, h + 0.25, l * 0.62, h + 0.75, 0.16, e * 0.62 - 0.08, e * 0.62 + 0.08, S.tc);
    const a = f.p(e * 0.62, h + 0.72, l * 0.6),
      c = f.p(e * 0.86, 0.16, l - 0.15),
      n = 13;
    for (let i = 0; i < n; i++) g.tube(a.map((v, k) => lerp(v, c[k], (i + 0.08) / n)), a.map((v, k) => lerp(v, c[k], (i + 0.92) / n)), i % 2 ? 0.03 : 0.045, IRON, 4);
  }
  g.mk = M.box;
  RT.wappen(g, m, 0, h + 0.55, 0.62, r, 0.37);
  for (const e of [-1, 1]) stueck(z, 'fackel', 'Fackel', f.sub(e * 1.12, 1.7, 0.36));
  return true;
}
// Fallgatter im offenen Torbogen, halb hochgezogen: darunter geht man weiter hindurch. o: das Tor aus fort-bau.js
export function fallgatter(z) {
  const { g } = z,
    o = z.tor;
  if (!o) return false;
  const f = new Frame(o.x, o.y, o.z, o.r),
    m = { at: (u, v, a) => f.p(u, v, o.dz - 0.55 + a) },
    R = o.w / 2,
    sp = o.oh - R,
    rund = (u) => sp + Math.sqrt(Math.max(0, R * R - u * u)),
    v0 = Math.max(1.95, o.oh - 1.25),
    n = Math.max(3, Math.round(o.w / 0.36));
  g.mk = M.box;
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n - 0.5) * o.w * 0.97,
      h = rund(Math.abs(u) + 0.05);
    if (h < v0 + 0.1) continue;
    g.hx(m, u - 0.04, u + 0.04, v0, h, 0, 0.08, IRON);
    // Spitze
    g.hx(m, u - 0.022, u + 0.022, v0 - 0.13, v0, 0.018, 0.062, IRON);
  }
  for (let v = v0 + 0.14; v < o.oh - 0.12; v += 0.36) {
    const e = v < sp ? R - 0.02 : Math.sqrt(Math.max(0, R * R - (v - sp) ** 2)) - 0.03;
    if (e > 0.2) g.hx(m, -e, e, v, v + 0.07, -0.02, 0.1, IRON);
  }
  return true;
}
// Zugbrücke genau im Tor: Bohlen vor dem Bogen, links und rechts davon Wasser im gemauerten Becken, Wippbäume und Ketten
export function torzug(z, { l = 3 }) {
  const { g, S, r, T, it } = z,
    o = z.tor;
  if (!o) return false;
  const f = new Frame(o.x, o.y, o.z, o.r),
    a = o.dz + 0.02,
    e0 = it.fo === 'doppel' ? 2.3 : a + 0.15, // vor den beiden Türmen beginnt das Wasser
    e1 = e0 + l,
    w = o.w - 0.25,
    H = [-1, 0, 1].flatMap((u) => [0, 0.5, 1].map((v) => ((p) => z.c.h(p[0], p[2]))(f.p((u * w) / 2, 0, lerp(e0, e1, v)))));
  if (Math.max(...H) > o.y + 0.35 || Math.min(...H) < o.y - 0.8) return false;
  fallgatter(z);
  g.mk = M.wood;
  const n = Math.round((e1 - a) / 0.3);
  for (let i = 0; i < n; i++) g.box(f, 0, -0.06, a + ((i + 0.5) * (e1 - a)) / n, w, 0.14, (e1 - a) / n - 0.015, vary(r, S.wc, 0.16));
  for (const s of [-1, 1]) {
    g.box(f, s * (w / 2 + 0.02), -0.08, (a + e1) / 2, 0.16, 0.26, e1 - a, S.tc);
    // Wippbaum über dem Bogen, Kette bis zur vorderen Ecke
    const u = s * (w / 2 - 0.02),
      h = o.oh + 0.5;
    g.beam({ at: (q, v, x) => f.p(x, v, q) }, o.dz - 0.2, h, o.dz + 1.9, h + 0.45, 0.17, u - 0.09, u + 0.09, S.tc);
    const p = f.p(u, h + 0.36, o.dz + 1.8),
      q = f.p(u, 0.16, e1 - 0.15),
      k = Math.round(hyp(p[0] - q[0], hyp(p[1] - q[1], p[2] - q[2])) / 0.24);
    for (let i = 0; i < k; i++) g.tube(p.map((v, j) => lerp(v, q[j], (i + 0.05) / k)), p.map((v, j) => lerp(v, q[j], (i + 0.95) / k)), i % 2 ? 0.03 : 0.045, IRON, 4);
    // Becken neben den Bohlen
    if (it.mo) continue;
    const b = 2.3,
      c = f.sub(s * (w / 2 + 0.12 + b / 2), 0, e0),
      G = hang(z, c, b, l);
    if (G[1] - G[0] > 0.9 || !T.frei(c, b - 0.5, l, 0, 1, { weg: false })) continue;
    const y = G[1] + 0.16,
      B = c.sub(0, y, 0),
      K = [[-b / 2, 0], [b / 2, 0], [b / 2, l], [-b / 2, l]];
    g.mk = M.stone;
    for (let i = 0; i < 4; i++) {
      const [A0, A1] = [K[i], K[(i + 1) % 4]],
        L = hyp(A1[0] - A0[0], A1[1] - A0[1]),
        t = new Frame(...B.p((A0[0] + A1[0]) / 2, 0, (A0[1] + A1[1]) / 2), B.r - Math.atan2(A1[1] - A0[1], A1[0] - A0[0])),
        m = Math.round(L / 0.6);
      for (let j = 0; j < m; j++) g.box(t, ((j + 0.5) / m - 0.5) * L, G[0] - y - 0.3, 0, L / m - 0.015, y - G[0] + 0.3 + r() * 0.03, 0.34, stoneC(r, S.lt, 0.4));
    }
    g.mk = M.box;
    g.quad(B.p(-b / 2, -0.09, l), B.p(b / 2, -0.09, l), B.p(b / 2, -0.09, 0), B.p(-b / 2, -0.09, 0), hex(0x3f6a70), 0, null, null, [0, 1, 0]);
    T.nimm(c, b, l, 0, 2);
    g.mk = M.wood;
  }
  return true;
}
// Hölzerner Umgang rund um den Kopf, mit Dach. rund: folgt runden Türmen, sonst dem Rechteck
export function hurde(z, { dach = 1, art = 2, tief = 0.95, hoch = 0.8 }) {
  const { g, S, r, T, it } = z,
    f0 = T.F,
    y = Math.min(z.oben ?? (T.oben - f0.y) * hoch, z.deckel - f0.y - (dach ? 2.9 : 1.6));
  if (it.r && !it.pts) {
    const q = T.rund(y, 0, 0);
    if (q.min < 0.6 || q.max - q.min > 0.9) return false;
    const R = q.max,
      f = f0.sub(0, y, 0),
      N = Math.max(10, Math.round(R * 6));
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU,
        b = ((i + 1) / N) * TAU,
        Q = R + tief,
        m = wallMap(f, Math.sin(a) * Q, Math.cos(a) * Q, Math.sin(b) * Q, Math.cos(b) * Q, 0),
        e = f.sub(0, 0, 0, a);
      if (z.c.hit(...f.p(Math.sin(a) * Q, 0.4, Math.cos(a) * Q))) continue;
      g.mk = M.wood;
      g.beam({ at: (o, v, x) => e.p(x, v, o) }, q.min - 0.25, -0.95, Q - 0.1, -0.08, 0.14, -0.07, 0.07, vary(r, S.tc, 0.1));
      g.box(e, 0, -0.14, (q.min + Q) / 2 - 0.1, 0.15, 0.14, Q - q.min + 0.25, vary(r, S.tc, 0.1));
      g.hex8([[q.min - 0.2, a], [Q, a], [Q, b], [q.min - 0.2, b]].map(([R1, t]) => f.p(Math.sin(t) * R1, 0, Math.cos(t) * R1)).concat([[q.min - 0.2, a], [Q, a], [Q, b], [q.min - 0.2, b]].map(([R1, t]) => f.p(Math.sin(t) * R1, 0.07, Math.cos(t) * R1))), vary(r, S.wc, 0.14), 0, 1);
      if (art === 2) P.boards(g, m, m.L, 0.02, 1.0, [], S.wc, r, { w: 0.24 });
      else GL.gelaender(g, m, 0, m.L, 0.05, S, r, art, 0.9);
      g.mk = M.wood;
      if (dach) g.box(e, 0, 0.05, Q - 0.07, 0.13, 2, 0.13, S.tc);
      if (dach) g.hx(m, -0.02, m.L + 0.02, 1.95, 2.08, -0.14, 0, S.tc);
      g.mk = M.box;
      if (dach) {
        const p = (t, R1, v) => f.p(Math.sin(t) * R1, v, Math.cos(t) * R1),
          K = 5;
        g.qk = M.tile;
        for (let k = 0; k < K; k++) {
          const w = (u) => [lerp(Q + 0.32, q.min - 0.1, u), lerp(1.9, 2.75, u)],
            [A, B] = [w(k / K - 0.03), w((k + 1) / K)];
          for (const h of [0, 1]) g.quad(p(lerp(a, b, h / 2), ...A), p(lerp(a, b, (h + 1) / 2), ...A), p(lerp(a, b, (h + 1) / 2), ...B), p(lerp(a, b, h / 2), ...B), vary(r, S.c2, 0.16), 0, f.p(0, 0, 0));
        }
        g.quad(p(a, Q + 0.3, 1.88), p(b, Q + 0.3, 1.88), p(b, q.min - 0.1, 2.68), p(a, q.min - 0.1, 2.68), S.wc.map((v) => v * 0.6), 0, f.p(0, 9, 0));
        g.qk = 0;
      }
    }
    for (let i = 0; i < 3; i++) {
      const e = f.sub(0, 0, 0, i * 2.1 + 0.3);
      if (!dach) {
        // ohne Dach hängen sie an einem eigenen Pfosten am Geländer
        g.mk = M.wood;
        g.box(e, 0, 0, R + tief - 0.1, 0.1, 2.15, 0.1, S.tc);
        g.box(e, 0, 2.05, R + tief - 0.33, 0.08, 0.08, 0.6, S.tc);
        g.mk = M.box;
      }
      leuchte(z, e.p(0, dach ? 1.85 : 2.03, R + (dach ? tief * 0.6 : tief - 0.52)), 3);
    }
    z.T.B.push({ f: f.sub(0, 0, -R - tief), b: 2 * R + 2 * tief, t: 2 * R + 2 * tief, y0: f.y - 0.7, y1: f.y + 2.4 });
    return true;
  }
  let da = 0;
  for (const s of z.wo ? [z.wo - 1] : [0, 1, 2, 3]) {
    let p = null,
      b;
    const L = (s % 2 ? T.e[3] - T.e[1] : T.e[2] - T.e[0]) - 0.3;
    for (const k of [1, 0.8, 0.6, 0.45]) for (const v of [y, y * 0.9, y * 0.8, y * 0.7, y * 0.6, y * 0.48]) if (!p && v > 2.2 && (p = T.wand({ b: L * k, v0: v - 0.9, v1: v + 0.2, t: tief + 0.1, seiten: [s], eben: 0.6, hoch: 1, weg: false }))) (b = L * k), (p.v = v);
    if (!p || b < 1.8) continue;
    const f = p.f.sub(0, p.v, 0),
      m = wallMap(f, -b / 2, tief, b / 2, tief, 0),
      n = Math.max(2, Math.round(b / 1.2));
    T.nimm(p.f, b, tief, p.v - 0.9, p.v + 2.6);
    g.mk = M.wood;
    for (let i = 0; i <= n; i++) {
      const x = lerp(-b / 2 + 0.08, b / 2 - 0.08, i / n);
      g.beam({ at: (o, v, u) => f.p(x + u, v, o) }, -p.tief, -0.95, tief - 0.08, -0.08, 0.14, -0.07, 0.07, S.tc);
      g.box(f, x, -0.14, (tief - p.tief) / 2, 0.15, 0.14, tief + p.tief, S.tc);
      if (dach) g.box(f, x, 0.05, tief - 0.08, 0.13, 1.95, 0.13, S.tc);
    }
    g.box(f, 0, 0, (tief - p.tief) / 2, b, 0.07, tief + p.tief, S.wc);
    if (art === 2) {
      P.boards(g, m, b, 0.05, 1.05, [], S.wc, r, { w: 0.24 });
      for (const e of [-1, 1]) P.boards(g, e > 0 ? wallMap(f, b / 2, tief, b / 2, 0, 0) : wallMap(f, -b / 2, 0, -b / 2, tief, 0), tief, 0.05, 1.05, [], S.wc, r, { w: 0.24 });
    } else GL.gelaender(g, m, 0, b, 0.05, S, r, art, 0.9);
    g.mk = M.box;
    if (dach) {
      g.mk = M.wood;
      g.hx(m, -0.05, b + 0.05, 1.93, 2.08, -0.16, 0, S.tc);
      g.mk = M.box;
      pult(z, f, b, tief, 2.8, 2.1, { zb: -p.tief - 0.05, ov: 0.3, ox: 0.15 });
      leuchte(z, f.p(0, 1.9, tief * 0.5), 3.4);
    }
    if (art !== 2) for (let i = 0; i < n; i++) if (i % 2 === 0) P.flowerBox(g, m, ((i + 0.5) / n) * b, 0.75, 0.9, r);
    da++;
  }
  return da > 0;
}
// Hoher Schaugiebel als Zwerchhaus an der Traufe
export function giebelhaus(z, { art = 'treppe', w = 1.7, uhr = 0, seiten = [0, 1, 3, 2], luke = 0, mat, hz = 0.9 }) {
  const { g, S, T } = z,
    R = T.first();
  if (!R || R.L < 2 * w * 0.7) return false;
  for (const k of [1, 0.8, 0.62, 0.5]) for (const e of z.wo ? [z.wo - 1] : seiten) for (const x0 of [0, 0.22, -0.22, 0.38, -0.38]) {
    const s = ((e % 4) + 4) % 4,
      q = [1, -1].map((d) => [d, Math.round(((((d > 0 ? R.f : R.f.sub(0, 0, 0, Math.PI)).r - T.F.r) % TAU) + TAU) / (Math.PI / 2)) % 4]).find((d) => d[1] === s);
    if (!q) continue;
    const W = w * k,
      x = x0 * R.L;
    if (x0 && Math.abs(x) + W > R.L / 2 + 0.3) continue;
    const d = (q[0] > 0 ? R.f : R.f.sub(0, 0, 0, Math.PI)).sub(x, 0, 0);
    // Traufe suchen: von First nach außen, bis das Dach aufhört
    let zt = null;
    const D = [];
    for (let x = 0.4; x < 9; x += 0.2) {
      const t = T.dach(d, 0, x);
      if (!t || t.y < -(x * Math.tan(R.neig)) - 0.7) { zt = x - 0.2; break; }
      D.push(t.y);
    }
    if (!zt || zt < 1) continue;
    // kein anderer Giebel, keine Gaube und kein Kamin daneben
    if ([-1.05, 1.05].some((e) => [0.35, 0.65, 0.9].some((k) => (T.dach(d, e * W, zt * k)?.y ?? -9) - (T.dach(d, 0, zt * k)?.y ?? 0) > 0.5))) continue;
    const wand = [-0.7, 0, 0.7].map((x) => {
        const o = d.p(x * W, -zt * Math.tan(R.neig) - 0.7, zt + 1.5),
          c = d.p(0, 0, -1);
        const h = T.s(o, [c[0] - d.x, 0, c[2] - d.z], 3.4);
        return h ? zt + 1.5 - h.t : null;
      }),
      zf = wand.includes(null) ? null : Math.max(...wand);
    if (zf === null || zf - Math.min(...wand) > 0.5) continue;
    const y0 = -zf * Math.tan(R.neig),
      f = d.sub(0, 0, 0);
    if (z.c.hit(...d.p(0, y0, zf + 0.6)) || T.B.some((b) => b.y1 > d.y + y0 && hyp(b.f.x - d.p(0, 0, zf)[0], b.f.z - d.p(0, 0, zf)[2]) < W + b.b / 2)) continue;
    T.nimm(Object.assign(d.sub(0, 0, zf - 0.4), { y: d.y + y0 }), W * 2 + 0.4, 0.9, -0.6, 4);
    const tiefe = Math.min(zf + 0.2, (hz * k + 1.2 * W) / Math.tan(R.neig) + 0.6);
    RT.zwerch(g, f, 0, zf + 0.12, W, y0, hz * k, 1.25, S, (...n) => z.R(77, ...n), { art, mat: mat || (S.mat === 'fach' && art !== 'fach' ? 'putz' : S.mat === 'holz' ? 'putz' : S.mat), uhr, ctx: z.c, tiefe, luke });
    licht(z, f.p(0, y0 + 0.6, zf + 0.9), 3);
    return true;
  }
  return false;
}
// Glockenspiel: Figurenlauf unter einem goldenen Bogen
export function glockenspiel(z, { b = 2.5, seiten = [0, 1, 3, 2] }) {
  const { g, S, r, T } = z;
  let p = null,
    v,
    k;
  q: for (k of [1, 0.85, 0.7]) for (v of [3.3, 2.9, 4, 2.5]) if ((p = T.wand({ b: b * k, v0: v - 0.4, v1: v + 1.8 * k, t: 1.2, seiten, wo: z.wo, eben: 0.45, hoch: 1, weg: false, mitte: 0.25 }))) break q;
  if (!p) return false;
  b *= k;
  const f = p.f.sub(0, v, 0),
    m = wallMap(f, -b / 2, 0, b / 2, 0, 0),
    h = 1.75 * k,
    d = 0.62;
  T.nimm(p.f, b + 0.3, 1.1, v - 0.8, v + 3);
  g.mk = M.stone;
  for (const [w, y] of [[1, 0], [0.86, -0.17], [0.62, -0.36]]) g.box(f, 0, y - 0.17, (d * w - p.tief) / 2, b * w + 0.1, 0.18, d * w + p.tief, stoneC(r, S.lt, 0.3));
  g.mk = M.box;
  const A = P.mkArch(b * 0.9);
  // Rückwand blau mit Sternen
  g.hx(m, b * 0.05, b * 0.95, 0, h - 0.3, -p.tief, 0.07, hex(0x27477a));
  g.arc(m, b / 2, h - 0.3, 0, b * 0.45, 0, Math.PI, 14, -p.tief, 0.07, hex(0x27477a));
  for (let i = 0; i < 16; i++) GL.stern(g, { at: (u, w, o) => m.at(b * (0.14 + ((i * 0.381) % 1) * 0.72) + u, h * (0.45 + ((i * 0.27) % 1) * 0.55) + w, 0.08 + o) }, 0.075, GOLD, 6, 0.01);
  for (const e of [0.04, 0.96]) GL.saeule(g, f, (e - 0.5) * b, 0, d * 0.7, 0.07, h - 0.3, S.lt, r, 8);
  A.ring(g, { at: (u, w, o) => m.at(u, w, o) }, b / 2, h - 0.3, 0.17, -p.tief, d * 0.95, () => mixc(stoneC(r, S.lt, 0.3), GOLD, 0.25));
  // Figuren auf der Bahn
  const c = [hex(0xb8322e), hex(0x2f6d8f), hex(0x55803a), hex(0xd9a233), hex(0x7a4a86)];
  for (let i = 0; i < 5; i++) {
    const e = f.sub((i / 4 - 0.5) * b * 0.66, 0.02, d * (0.5 + 0.18 * Math.sin((i / 4) * Math.PI)), (i / 4 - 0.5) * -0.5);
    GT.person(g, ZI.gross(e, 0.46 * k + 0.04), r, { art: i === 2 ? 'kleid' : i % 2 ? 'wache' : 'schurze', c: c[i], re: i === 2 ? [0.3, 1.7, 0.2] : [0.3, 1.1, 0.25] });
    if (i === 2) RT.ZEICHEN.krone(g, { at: (u, w, o) => e.p(u * 0.42, (1.76 * 0.46 + 0.05) * k + w * 0.42, o) });
  }
  // Glocken im Bogen darüber
  const y = h - 0.3 + A.rise + 0.35;
  g.mk = M.wood;
  for (const e of [-1, 1]) g.beam(m, b / 2 + e * b * 0.36, y - 0.62, b / 2 + e * b * 0.3, y + 0.55, 0.11, 0.16, 0.28, S.tc);
  g.hx(m, b * 0.12, b * 0.88, y + 0.5, y + 0.64, 0.05, 0.4, S.tc);
  g.mk = M.box;
  for (let i = 0; i < 5; i++) GT.glocke(g, m.at(b * (0.26 + i * 0.12), y + 0.52, 0.22), 0.13 + 0.025 * Math.abs(i - 2), r, { joch: 0, schwing: 0.7 });
  pult(z, f, b * 0.86, 0.5, y + 1.02, y + 0.7, { zb: -p.tief, ov: 0.18, ox: 0.1, k: 0.45, sparren: false, kind: 'schiefer', col: S.ku });
  licht(z, f.p(0, 1, 1.2), 4.5);
  return true;
}
// Hölzerne Galerie im Obergeschoss, voller Blumen
export function galerie(z, { b = 5, t = 1.1, seiten = [0, 1, 3, 2], art = 0, dach = 1, wasche = 0 }) {
  const { g, S, r, T } = z;
  let p = null,
    v,
    k;
  q: for (k of [1, 0.8, 0.62, 0.45]) for (v of [2.75, 2.5, 3.1, 2.2]) if ((p = T.wand({ b: b * k, v0: v - 0.3, v1: v + (dach && !T.mild ? 1.9 : 0.9), t: t + 0.1, seiten, wo: z.wo, eben: 0.55, hoch: 1, weg: false }))) break q;
  if (!p) return false;
  b *= k;
  const f = p.f.sub(0, v, 0),
    m = wallMap(f, -b / 2, t, b / 2, t, 0),
    n = Math.max(2, Math.round(b / 1.5));
  T.nimm(p.f, b, t, v - 0.9, v + 2.6);
  g.mk = M.wood;
  for (let i = 0; i <= n; i++) {
    const x = lerp(-b / 2 + 0.09, b / 2 - 0.09, i / n);
    g.box(f, x, -0.2, (t - p.tief) / 2, 0.16, 0.16, t + p.tief + 0.1, S.tc);
    kopfband(z, { at: (o, w, u) => f.p(x + u, w, o) }, 0, -0.18, 1, Math.min(0.75, t * 0.8), 0.13);
    g.mk = M.wood;
    if (dach) g.box(f, x, 0, t - 0.09, 0.13, 2.05, 0.13, S.tc);
  }
  for (let i = 0; i < 5; i++) g.box(f, 0, -0.05, lerp(-p.tief, t, (i + 0.5) / 5), b, 0.06, (t + p.tief) / 5 - 0.012, vary(r, S.wc, 0.14));
  GL.gelaender(g, m, 0, b, 0, S, r, art, 0.92);
  for (const e of [-1, 1]) GL.gelaender(g, e > 0 ? wallMap(f, b / 2, t, b / 2, 0, 0) : wallMap(f, -b / 2, 0, -b / 2, t, 0), 0, t, 0, S, r, art, 0.92);
  g.mk = M.wood;
  if (dach) g.hx(m, -0.05, b + 0.05, 1.98, 2.14, -0.17, 0.02, S.tc);
  g.mk = M.box;
  if (dach) {
    // Bögen zwischen den Pfosten
    for (let i = 0; i < n; i++) for (const e of [0, 1]) kopfband(z, { at: (u, w, o) => m.at(u, w, o - 0.09) }, ((i + e) / n) * (b - 0.18) + 0.09, 2.02, e ? -1 : 1, 0.45, 0.1);
    pult(z, f, b, t, 2.75, 2.16, { zb: -p.tief - 0.05, ov: 0.3, ox: 0.16 });
  }
  P.door(g, { at: (u, w, o) => f.p(u, w, o) }, 0, r, { w: 0.85, h: 1.85, paint: S.pt, frame: S.tc, arch: false, step: false });
  for (let i = 0; i < n; i++) if (!wasche || i % 2) P.flowerBox(g, m, ((i + 0.5) / n) * b, 0.8, b / n - 0.35, r);
  if (wasche) B2.laundry(g, f.p(-b / 2 + 0.2, 1.7, t + 0.12), f.p(b / 2 - 0.2, 1.7, t + 0.12), r);
  leuchte(z, f.p(b * 0.3, 1.85, t * 0.5), 3.4);
  return true;
}
// Hängebrücke von der Wand zu einem eigenen Ausguck im Baum
export function haengebruecke(z, { l = 4.2, seiten = [1, 3, 0, 2] }) {
  const { g, S, r, T, it } = z,
    { F } = T;
  let best = null;
  const v = (z.oben ?? (T.oben - F.y) * 0.5);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU,
      s = Math.round(a / (Math.PI / 2)) % 4,
      k = (z.wo ? [z.wo - 1] : seiten).indexOf(s);
    if (k < 0) continue;
    const d = F.sub(0, 0, 0, a),
      q = d.p(0, 0, -1),
      h = T.s(d.p(0, v + 0.05, 9), [q[0] - d.x, 0, q[2] - d.z], 9),
      R = h ? 9 - h.t : it.r || 2,
      e = d.sub(0, 0, R + l);
    if (z.c.hit(e.x, F.y + 1, e.z) || z.c.hit(e.x, F.y + v + 0.5, e.z) || !z.c.free(e.x, e.z, 0.5) || z.c.h(e.x, e.z) < WL || z.c.hit(...d.p(0, v + 0.5, R + l / 2))) continue;
    if (!best || k < best.k) best = { k, d, R, e };
  }
  if (!best) return false;
  const { d, R, e } = best,
    gy = T.grund(e.p(0, 0, 0));
  e.y = gy;
  const hh = F.y + v - 0.25 - gy,
    f = e.sub(0, hh, 0, Math.PI),
    Q = 1.15;
  if (hh < 1.2) return false;
  T.B.push({ f: d.sub(0, 0, R), b: 1.4, t: l + 1.4, y0: F.y + v - 0.8, y1: F.y + v + 2.4 });
  // Baum mit Plattform
  KT.baum(g, e, r, hh + 2.1, 1.75, 'eiche', 420);
  g.qk = M.wood;
  g.cyl(e, 0, -0.3, 0, 0.34, 0.24, hh + 0.8, 9, hex(0x6b4f38));
  g.qk = 0;
  const N = 8;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * TAU,
      b = ((i + 1.5) / N) * TAU,
      m = wallMap(f, Math.sin(a) * Q, Math.cos(a) * Q, Math.sin(b) * Q, Math.cos(b) * Q, 0);
    g.mk = M.wood;
    g.beam({ at: (o, w, x) => f.sub(0, 0, 0, a).p(x, w, o) }, 0.2, -0.9, Q - 0.1, -0.06, 0.12, -0.05, 0.05, S.tc);
    if (i !== N - 1) GL.gelaender(g, m, 0, m.L, 0.05, S, r, 0, 0.85);
    g.mk = M.box;
  }
  g.mk = M.wood;
  for (let i = 0; i < 9; i++) {
    const x = lerp(-Q, Q, (i + 0.5) / 9),
      w = Math.sqrt(Math.max(0.05, (Q * 1.02) ** 2 - x * x));
    g.box(f, x, -0.02, 0, (Q * 2) / 9 - 0.012, 0.07, w * 2, vary(r, S.wc, 0.15));
  }
  // Brücke: Planken an durchhängenden Seilen
  const A = d.p(0, v, R - 0.1),
    B = f.p(0, 0.03, Q - 0.05),
    n = 17,
    at = (t, x, y = 0) => {
      const p = A.map((w, i) => lerp(w, B[i], t));
      return [p[0] + d.c * x, p[1] - Math.sin(t * Math.PI) * 0.42 + y, p[2] - d.s * x];
    };
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n + 0.006, (i + 1) / n - 0.006],
      c = vary(r, S.wc, 0.16);
    g.hex8([at(a, -0.42, -0.05), at(a, 0.42, -0.05), at(b, 0.42, -0.05), at(b, -0.42, -0.05), at(a, -0.42), at(a, 0.42), at(b, 0.42), at(b, -0.42)], c, 0, 1);
  }
  g.mk = M.box;
  for (const x of [-0.45, 0.45])
    for (let i = 0; i < 10; i++) {
      g.tube(at(i / 10, x, 0.85), at((i + 1) / 10, x, 0.85), 0.025, hex(0xbfa878), 4);
      g.tube(at((i + 0.5) / 10, x, 0), at((i + 0.5) / 10, x, 0.85), 0.012, hex(0xbfa878), 3);
    }
  leuchte(z, f.p(0.5, 1.7, 0.3), 3.4);
  g.tube(f.p(0.5, 1.7, 0.3), f.p(0.3, 2.3, 0.1), 0.02, IRON, 4);
  return true;
}
// Rutsche oder Wendeltreppe von oben bis zum Boden rund um einen runden Bau
export function wendel(z, { was = 'rutsche', hoch = 0.5, runden = 0.9, breit = 0.8 }) {
  const { g, S, r, T, it } = z,
    { F } = T,
    H = z.oben ?? (T.oben - F.y) * hoch,
    st = was === 'treppe',
    n = Math.max(st ? 14 : 12, Math.round(st ? H / 0.21 : H * 5)),
    a0 = T.tuer ? Math.atan2(T.tuer[0], T.tuer[1]) + 0.65 : 0.6;
  let l = null;
  for (const s of [1, -1]) for (const o of [0, 0.7, 1.4, 2.1, 2.8, 3.5]) {
    if (l) break;
    const q = [];
    let ok = true;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        a = a0 + s * (o + t * runden * TAU),
        d = F.sub(0, 0, 0, a),
        y = lerp(0.3, H, t),
        w = d.p(0, 0, -1);
      let R = it.r || 1.5;
      for (const e of [0.05, 0.6, 1.2]) {
        const h = T.s(d.p(0, y + e, R + 5), [w[0] - d.x, 0, w[2] - d.z], R + 5);
        if (h) R = Math.max(R * 0.6, R + 5 - h.t);
      }
      R = clamp(R, 0.6, (it.r || 1.5) + 2.2);
      const p = d.p(0, 0, R + breit * 0.6);
      if (z.c.hit(p[0], F.y + y, p[2]) || (t < 0.35 && (!z.c.free(p[0], p[2], 0.1) || z.c.h(p[0], p[2]) < WL))) ok = false;
      q.push([a, R]);
    }
    if (ok) l = q;
  }
  if (!l) return false;
  // Halbmesser glätten, sonst springt die Bahn
  for (let k = 0; k < 10; k++) l = l.map((q, i) => [q[0], Math.max(q[1], ((l[i - 1] || q)[1] + (l[i + 1] || q)[1]) / 2)]);
  const y0 = T.grund(F.p(Math.sin(l[0][0]) * (l[0][1] + breit), 0, Math.cos(l[0][0]) * (l[0][1] + breit))) - F.y + (st ? 0 : 0.25),
    p = (i, w, dy = 0) => F.p(Math.sin(l[i][0]) * (l[i][1] + w), lerp(y0, H, (i / n) ** (st ? 1 : 1.12)) + dy, Math.cos(l[i][0]) * (l[i][1] + w));
  g.mk = M.wood;
  for (let i = 0; i < n; i++) {
    const c = vary(r, st ? S.wc : hex(0xc08a50), 0.12),
      q = (w0, w1, a, b, k) => g.hex8([p(i, w0, a), p(i, w1, a), p(i + 1, w1, a), p(i + 1, w0, a), p(i, w0, b), p(i, w1, b), p(i + 1, w1, b), p(i + 1, w0, b)], k, 0, 1);
    if (st) {
      const y = p(i, 0)[1],
        e = (j, w, d) => ((u) => [u[0], y + d, u[2]])(p(j, w));
      g.hex8([e(i, -0.1, 0), e(i, breit, 0), e(i + 1, breit, 0), e(i + 1, -0.1, 0), e(i, -0.1, 0.08), e(i, breit, 0.08), e(i + 1, breit, 0.08), e(i + 1, -0.1, 0.08)], c, 0, 1);
      g.tube(e(i, breit - 0.05, 0.08), e(i, breit - 0.05, 0.98), 0.025, S.tc, 4);
      g.tube(e(i, breit - 0.05, 0.98), p(i + 1, breit - 0.05, 0.98), 0.035, S.tc, 5);
      if (i % 3 === 0) g.tube(e(i, -0.15, -0.55), e(i, breit * 0.8, -0.02), 0.05, S.tc, 5);
    } else {
      q(0.02, breit, -0.06, 0, c);
      q(-0.04, 0.03, -0.08, 0.3, S.pt);
      q(breit - 0.02, breit + 0.05, -0.08, 0.3, S.pt);
      if (i % 5 === 2) {
        const a = p(i, breit * 0.5, -0.06),
          gy = T.grund(a);
        if (a[1] - gy > 0.25 && a[1] - gy < 5) {
          g.tube([a[0], gy - 0.3, a[2]], a, 0.07, S.tc, 6);
        }
      }
    }
  }
  g.mk = M.box;
  if (!st && !z.lo) {
    // Ein Kind rutscht
    const i = Math.round(n * 0.45),
      q = p(i, breit / 2, 0.02),
      a = p(i - 1, breit / 2);
    GT.person(g, ZI.gross(new Frame(q[0], q[1] - 0.35, q[2], Math.atan2(a[0] - q[0], a[2] - q[2])), 0.6), r, { re: [0.4, 1.9, 0.1], li: [-0.4, 1.9, 0.1], c: S.fa });
  }
  return true;
}
