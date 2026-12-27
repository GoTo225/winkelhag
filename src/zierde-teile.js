// Bausteine für den Schmuck am Platz: geschwungene Körper, Figuren, Pferde, Tücher, Wasserstrahlen, Kleinkram.
import { Frame, K, M, boxMap, wallMap, roundMap } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp } from './util.js';
import * as P from './parts.js';
import { WL } from './shade.js';
export const { PAL, IRON, GOLD, LEAF, FLOWERS } = P;
export const TUCH = [hex(0xc23b2e), hex(0x2f6d8f), hex(0xd9a233), hex(0x55803a), hex(0x7a4a86), hex(0xc8663a), hex(0x3d8a80)],
  LEINEN = hex(0xeee6d2),
  SEIL = hex(0xbfa878),
  BRONZE = hex(0x6f8f7a),
  GRUEN = [hex(0x4d7a26), hex(0x5b8a30), hex(0x3f6a24), hex(0x6f9438)],
  NASS = hex(0x478f94),
  GISCHT = hex(0xd3eaea),
  JUTE = hex(0xbfa878);
const OBEN = [0, 1, 0];
export const mal = (c, k) => c.map((v) => v * k);
// Aussehen aus dem Zufall des Dings, fc = gewählte Stofffarbe
export function stil(it) {
  const r = rng(it.seed, 41);
  return {
    sc: PAL.stone[r.i(5)],
    tc: PAL.timber[r.i(5)],
    wc: PAL.wood[r.i(4)],
    pt: PAL.paint[r.i(7)],
    rk: r.p(['schindel', 'schindel', 'ziegel', 'schiefer', 'stroh']),
    ri: r.i(5),
    fa: TUCH[((it.fc || 0) + 6) % 7],
    ...(it.fc ? {} : { fa: TUCH[r.i(7)] }),
    fb: r.is(0.75) ? LEINEN : r.p([GOLD, hex(0xf3d9a0)]),
  };
}
// Sorte: gewählt oder gewürfelt
export const sorte = (it, l) => (it.so && l.some((s) => s[0] === it.so) ? it.so : rng(it.seed, 40).p(l)[0]);
// Stand am Hang: oben genug, dass nichts im Boden steckt, y0 und tiefster Punkt darunter
export function boden(it, ctx, a, b = a) {
  const rot = richtung(it, ctx),
    f = new Frame(it.x, 0, it.z, rot),
    h = (x, z) => Math.max(ctx.h(x, z), WL - 0.15),
    l = [h(it.x, it.z)];
  for (let i = 0; i < 8; i++) {
    const p = f.p(Math.sin((i / 8) * TAU) * a, 0, Math.cos((i / 8) * TAU) * b);
    l.push(h(p[0], p[2]));
  }
  const mx = Math.max(...l),
    av = l.reduce((x, y) => x + y) / l.length;
  f.y = av * 0.5 + mx * 0.5;
  return { f, tief: Math.min(...l) - f.y, h, auf: (x, z, r = 0) => ((p) => new Frame(p[0], h(p[0], p[2]), p[2], f.r + r))(f.p(x, 0, z)) };
}
// Rundes hat keine Vorderseite aus der Hand: zum Weg, sonst nach Zufall
export function richtung(it, ctx) {
  if (it.rot !== undefined) return it.rot;
  const q = ctx.nearPath?.(it.x, it.z);
  return q && q.d > 0.3 ? Math.atan2(q.x - it.x, q.z - it.z) : (it.seed % 628) / 100;
}
// Rahmen, in dem alles k mal so groß ist (kleine Dächer mit kleinen Ziegeln)
export const gross = (f, k) => ({ x: f.x, y: f.y, z: f.z, r: f.r, gk: k * (f.gk || 1), p: (x, y, z) => f.p(x * k, y * k, z * k), sub: (x, y, z, r = 0) => gross(f.sub(x * k, y * k, z * k, r), k) });
// Rahmen, um eine Querachse bei (y, z) nach hinten gekippt
export const kipp = (f, a, y = 0, z = 0) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return { x: f.x, y: f.y, z: f.z, r: f.r, p: (X, Y, Z) => f.p(X, y + (Y - y) * c + (Z - z) * s, z + (Z - z) * c - (Y - y) * s) };
};
// Rahmen, seitlich geneigt
export const neig = (f, a) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return { x: f.x, y: f.y, z: f.z, r: f.r, p: (X, Y, Z) => f.p(X * c - Y * s, X * s + Y * c, Z) };
};
// Geschwungener Körper durch Punkte [x, y, z, r quer, r hoch]
export function ast(g, f, pts, n, col, { k = 0, zu = 1, mark = 0 } = {}) {
  if (pts.some((p) => p[3] > 0.12)) n = Math.round(n * 1.5);
  const gk = f.gk || 1, // in einem großen oder kleinen Rahmen wächst auch die Dicke mit
    Q = pts.map((p) => f.p(p[0], p[1], p[2])),
    N = Q.length,
    piv = g.piv,
    qk = g.qk,
    w = g.r() * 0.98,
    R = [];
  let X = null;
  for (let i = 0; i < N; i++) {
    const a = Q[Math.max(0, i - 1)],
      b = Q[Math.min(N - 1, i + 1)],
      t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = hyp(...t) || 1;
    t.forEach((_, j) => (t[j] /= l));
    let x = Math.abs(t[1]) < 0.86 ? [-t[2], 0, t[0]] : X || (Math.abs(t[1]) > 0.999 ? [1, 0, 0] : [-t[2], 0, t[0]]);
    const d = x[0] * t[0] + x[1] * t[1] + x[2] * t[2];
    x = x.map((v, j) => v - t[j] * d);
    const lx = hyp(...x) || 1;
    x = x.map((v) => v / lx);
    if (X && x[0] * X[0] + x[1] * X[1] + x[2] * X[2] < 0) x = x.map((v) => -v);
    X = x;
    const y = [t[1] * x[2] - t[2] * x[1], t[2] * x[0] - t[0] * x[2], t[0] * x[1] - t[1] * x[0]],
      rx = pts[i][3] * gk,
      ry = (pts[i][4] ?? pts[i][3]) * gk;
    R.push(Array.from({ length: n }, (_, j) => ((c, s) => [0, 1, 2].map((e) => Q[i][e] + x[e] * c * rx + y[e] * s * ry))(Math.cos((j / n) * TAU), Math.sin((j / n) * TAU))));
  }
  const cc = Q[N >> 1];
  g.piv = piv || cc;
  g.qk = mark;
  g.soft = +(k === K.cloth);
  const c = typeof col === 'function' ? col : () => col;
  for (let i = 0; i < N - 1; i++) {
    const m = [0, 1, 2].map((e) => (Q[i][e] + Q[i + 1][e]) / 2);
    for (let j = 0; j < n; j++) g.quad(R[i][j], R[i][(j + 1) % n], R[i + 1][(j + 1) % n], R[i + 1][j], c(i, j), k, m, w);
  }
  if (zu)
    for (const [e, o] of [[0, 1], [N - 1, N - 2]]) {
      if ((pts[e][3] || 0) < 0.015) continue;
      for (let j = 0; j < n; j += 2) g.quad(Q[e], R[e][j], R[e][(j + 1) % n], R[e][(j + 2) % n], c(Math.min(e, N - 2), j), k, Q[o], w);
    }
  g.piv = piv;
  g.qk = qk;
  g.soft = 0;
}
// Drehkörper aus Profil [r, y]: außen hinauf, über den Rand, innen hinab. falt: Falten oder Riefen
export function dreh(g, f, prof, n, col, { x = 0, z = 0, falt = 0, nf = 6, qx = 1, qz = 1, k = 0, mark = 0, off = 0, rad = null } = {}) {
  const piv = g.piv,
    qk = g.qk,
    w = g.r() * 0.98,
    q = (a, i) => {
      const [r, y, b = 1] = prof[i],
        R = r * (1 + falt * b * Math.cos(a * nf)) * (rad ? rad(a) : 1);
      return f.p(x + Math.sin(a) * R * qx, y, z + Math.cos(a) * R * qz);
    },
    c = typeof col === 'function' ? col : () => col;
  g.piv = piv || f.p(x, (prof[0][1] + prof.at(-1)[1]) / 2, z);
  g.qk = mark;
  g.soft = +(k === K.cloth);
  for (let i = 0; i < prof.length - 1; i++) {
    const d0 = prof[i][0] < 0.004,
      d1 = prof[i + 1][0] < 0.004;
    for (let j = 0; j < n; j++) {
      const a = ((j + off) / n) * TAU,
        b = ((j + 1 + off) / n) * TAU;
      if (d0 && d1) continue;
      g.quad(q(a, i), q(b, i), q(b, i + 1), q(a, i + 1), c(i, j), k, null, w);
    }
  }
  g.piv = piv;
  g.qk = qk;
  g.soft = 0;
}
// Weiches Tuch aus einer Fläche at(u, v)
export function tuch(g, at, nu, nv, col, { k = K.cloth, m = 0 } = {}) {
  const qk = g.qk;
  g.qk = m;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) g.quad(at(i / nu, j / nv), at((i + 1) / nu, j / nv), at((i + 1) / nu, (j + 1) / nv), at(i / nu, (j + 1) / nv), typeof col === 'function' ? col(i, j) : col, k);
  g.qk = qk;
}
// Fransen oder Zacken am Rand eines Tuchs. von at(u) hängt es h nach unten
export function zacken(g, at, n, h, col, form = 0) {
  for (let i = 0; i < n; i++) {
    const a = at(i / n),
      b = at((i + 1) / n),
      m = [0, 1, 2].map((e) => (a[e] + b[e]) / 2),
      d = (p, y) => [p[0], p[1] - y, p[2]],
      c = typeof col === 'function' ? col(i) : col;
    if (form === 0) g.quad(a, b, d(m, h), d(m, h), c, K.cloth);
    else if (form === 1) {
      const e = (t) => [0, 1, 2].map((j) => lerp(a[j], b[j], t));
      g.quad(a, b, d(e(0.97), h * 0.6), d(e(0.03), h * 0.6), c, K.cloth);
      g.quad(d(e(0.03), h * 0.6), d(e(0.97), h * 0.6), d(e(0.72), h), d(e(0.28), h), c, K.cloth);
    } else g.quad(a, b, d([0, 1, 2].map((j) => lerp(a[j], b[j], 0.93)), h), d([0, 1, 2].map((j) => lerp(a[j], b[j], 0.07)), h), c, K.cloth);
  }
}
// Holzteile mit Maserung
export const holz = (g, fn) => {
  const k = g.mk;
  g.mk = M.wood;
  fn();
  g.mk = k;
};
export const steinig = (g, fn) => {
  const k = g.mk;
  g.mk = M.stone;
  fn();
  g.mk = k;
};
// Kantholz zwischen zwei Punkten im Rahmen
export function balken(g, f, a, b, w, h, col) {
  const p = f.p(...a),
    q = f.p(...b),
    t = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
    l = hyp(...t) || 1,
    s0 = Math.abs(t[1]) / l > 0.95 ? ((u, v) => [v[0] - u[0], 0, v[2] - u[2]])(f.p(0, 0, 0), f.p(1, 0, 0)) : [-t[2], 0, t[0]],
    ls = hyp(...s0) || 1,
    s = s0.map((v) => v / ls),
    u = [(s[1] * t[2] - s[2] * t[1]) / l, (s[2] * t[0] - s[0] * t[2]) / l, (s[0] * t[1] - s[1] * t[0]) / l],
    e = (o, i, j) => [0, 1, 2].map((k) => o[k] + (s[k] * i * w) / 2 + (u[k] * j * h) / 2);
  holz(g, () => g.hex8([e(p, -1, -1), e(q, -1, -1), e(q, 1, -1), e(p, 1, -1), e(p, -1, 1), e(q, -1, 1), e(q, 1, 1), e(p, 1, 1)], col));
}
// Pfosten mit Fuß und Kopf, unten bis in den Boden
export const pfosten = (g, f, x, z, y0, y1, w, col) => holz(g, () => g.box(f, x, y0, z, w, y1 - y0, w, col));
// Seitenflächen eines Vielecks
export const ecken = (f, R, n, y = 0, off = 0.5) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i - off) / n) * TAU,
      b = ((i + 1 - off) / n) * TAU;
    return wallMap(f, Math.sin(a) * R, Math.cos(a) * R, Math.sin(b) * R, Math.cos(b) * R, y);
  });
// Runde Wand mit geschweiftem Grundriss: rad(a) = Halbmesser
export const schweif = (f, R, rad, y = 0) => ({ L: TAU * R, round: 1, at: (u, v, o) => ((a, r) => f.p(Math.sin(a) * r, y + v, Math.cos(a) * r))(u / R, rad(u / R) + o) });
// Trittstufen rundum aus einzelnen Platten
export function stufen(g, f, R, n, tief, c, r, { h = 0.17, b = 0.38, rad = null } = {}) {
  for (let i = 0; i < n; i++) {
    const q = R + (n - 1 - i) * b,
      m = rad ? schweif(f, q, (a) => rad(a) + q - R) : roundMap(f, q, q, 1),
      N = Math.max(10, Math.round((TAU * q) / 0.62)),
      of = r();
    for (let j = 0; j < N; j++) g.brick(m, ((j + of) * m.L) / N, ((j + 1 + of) * m.L) / N, i ? (i - 0.2) * h : tief - 0.25, (i + 1) * h + r() * 0.012, -b - 0.12, r() * 0.02, P.stoneC(r, c, 0.7));
  }
  return n * h;
}
// Wasserfläche mit Ringen
export function wasser(g, f, y, R, r, { rad = null, N = 24, c = NASS } = {}) {
  const T = [0, 0.3, 0.62, 0.86, 1],
    q = (a, t) => ((s) => f.p(Math.sin(a) * s, y + 0.012 * Math.sin(t * 17), Math.cos(a) * s))(t * (rad ? rad(a) * (R / rad.R) : R)),
    piv = g.piv,
    w = g.r() * 0.98;
  g.piv = f.p(0, y, 0);
  for (let i = 0; i < 4; i++) {
    const k = mal(mixc(c, hex(0xb4dcd6), [0.5, 0.25, 0.4, 0.15][i]), 1);
    for (let j = 0; j < N; j++) g.quad(q((j / N) * TAU, T[i + 1]), q(((j + 1) / N) * TAU, T[i + 1]), q(((j + 1) / N) * TAU, T[i]), q((j / N) * TAU, T[i]), vary(r, k, 0.07), 0, null, w, OBEN);
  }
  g.piv = piv;
}
// Wasserstrahl von a nach b, h = Bogen nach oben. Er zittert leicht, wo er auftrifft, schäumt es
export function strahl(g, a, b, h, r, d = 0.032) {
  const n = 7,
    q = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t * t) + h * 4 * t * (1 - t), lerp(a[2], b[2], t)],
    l = hyp(b[0] - a[0], b[2] - a[2]) || 1,
    s = [-(b[2] - a[2]) / l, (b[0] - a[0]) / l];
  for (let i = 0; i < n; i++) {
    const p = q(i / n),
      e = q((i + 1) / n),
      w0 = d * (1 + (i / n) * 0.9),
      w1 = d * (1 + ((i + 1) / n) * 0.9),
      c = mixc(hex(0x9fd0d4), GISCHT, i / n);
    g.quad([p[0] - s[0] * w0, p[1], p[2] - s[1] * w0], [p[0] + s[0] * w0, p[1], p[2] + s[1] * w0], [e[0] + s[0] * w1, e[1], e[2] + s[1] * w1], [e[0] - s[0] * w1, e[1], e[2] - s[1] * w1], c, K.cloth);
    g.quad([p[0], p[1] - w0, p[2]], [p[0], p[1] + w0, p[2]], [e[0], e[1] + w1, e[2]], [e[0], e[1] - w1, e[2]], c, K.cloth);
  }
  for (let i = 0; i < 7; i++) g.leaf([b[0] + r.r(-0.11, 0.11), b[1] + 0.02 + r() * 0.05, b[2] + r.r(-0.11, 0.11)], 0.075, OBEN, GISCHT, K.cloth);
}
// ---------- Pflanzen ----------
export function blume(g, p, c, r, s = 0.13) {
  g.leaf(p, s * r.r(0.8, 1.2), OBEN, vary(r, c, 0.12), K.cloth);
}
// Blühender Busch: Laub mit Blüten obenauf. cs = Blütenfarben
export function busch(g, p, R, r, { cs = FLOWERS, n = 26, b = 12, c = null, fl = 0.75, s = 0.17 } = {}) {
  g.puff(p, R, n, c || r.p(GRUEN), s, fl);
  for (let i = 0; i < b; i++) {
    const y = r() * 1.1 - 0.1,
      a = r() * TAU,
      q = Math.sqrt(Math.max(0, 1 - y * y));
    blume(g, [p[0] + Math.cos(a) * q * R * 1.02, p[1] + y * R * fl * 1.05 + 0.02, p[2] + Math.sin(a) * q * R * 1.02], r.p(cs), r, s * 0.85);
  }
}
// Rosen ranken an einer Linie entlang: at(t) = Punkt
export function rosen(g, at, L, r, cs, { d = 0.2, dicht = 9, s = 0.19, bl = 0.34 } = {}) {
  const n = Math.max(2, Math.round(L * dicht)),
    c = r.p(GRUEN);
  for (let i = 0; i < n; i++) {
    const p = at((i + r()) / n),
      e = [r.r(-d, d), r.r(-d, d), r.r(-d, d)],
      q = [p[0] + e[0], p[1] + e[1], p[2] + e[2]],
      l = hyp(e[0], e[1] + 0.12, e[2]) || 1;
    g.leaf(q, s * r.r(0.75, 1.3), [e[0] / l, (e[1] + 0.12) / l, e[2] / l], vary(r, c, 0.26));
    if (r.is(bl)) {
      const o = 1.15,
        k = vary(r, r.p(cs), 0.1),
        b = [p[0] + e[0] * o, p[1] + e[1] * o, p[2] + e[2] * o];
      g.leaf(b, 0.13, OBEN, k, K.cloth);
      g.leaf(b, 0.1, OBEN, mal(k, 0.78), K.cloth);
    }
  }
}
// Krone aus Laubballen
export function krone(g, p, R, r, c, { fl = 0.8, n = 60, s = 0.4 } = {}) {
  g.puff(p, R, n, c, s, fl);
}
// ---------- Gefäße ----------
export function eimer(g, f, x, y, z, r, c = PAL.wood[0], voll = 0) {
  dreh(g, f, [[0.12, y], [0.165, y + 0.28], [0.145, y + 0.28], [0.13, y + 0.2]], 9, () => vary(r, c, 0.14), { x, z });
  for (const [v, R] of [[0.05, 0.132], [0.2, 0.158]]) g.cyl(f, x, y + v, z, R, R + 0.004, 0.03, 9, IRON, 0, false);
  g.cyl(f, x, y + 0.19, z, 0.13, 0.13, 0.01, 9, voll ? hex(0x5fa3a8) : P.DARK);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI,
      b = ((i + 1) / 5) * Math.PI;
    g.tube(f.p(x + Math.cos(a) * 0.155, y + 0.27 + Math.sin(a) * 0.15, z), f.p(x + Math.cos(b) * 0.155, y + 0.27 + Math.sin(b) * 0.15, z), 0.01, IRON, 3);
  }
}
export function korb(g, f, x, y, z, R, h, r, c = hex(0xb98d50)) {
  const H = 4;
  for (let i = 0; i < H; i++) g.cyl(f, x, y + (i * h) / H, z, R * (0.78 + (0.22 * i) / H), R * (0.81 + (0.22 * (i + 1)) / H), h / H, 10, mal(vary(r, c, 0.1), i % 2 ? 0.86 : 1), 0, false);
  g.cyl(f, x, y + h - 0.02, z, R * 1.06, R * 1.06, 0.04, 10, mal(c, 0.75), 0, false);
  g.cyl(f, x, y + h * 0.6, z, R * 0.92, R * 0.92, 0.01, 10, mal(c, 0.4));
}
const KRUG = [
  [[0.09, 0], [0.15, 0.1], [0.15, 0.2], [0.08, 0.3], [0.075, 0.36], [0.1, 0.39], [0.06, 0.37]],
  [[0.1, 0], [0.13, 0.05], [0.16, 0.18], [0.12, 0.3], [0.09, 0.33], [0.105, 0.36], [0.07, 0.33]],
  [[0.06, 0], [0.07, 0.03], [0.17, 0.1], [0.2, 0.17], [0.17, 0.165], [0.05, 0.06]],
  [[0.1, 0], [0.11, 0.24], [0.125, 0.26], [0.095, 0.25]],
  [[0.12, 0], [0.19, 0.12], [0.18, 0.26], [0.1, 0.4], [0.12, 0.45], [0.08, 0.43]],
];
export const TON = [hex(0xa8593a), hex(0xc07a4a), hex(0x4d7f8a), hex(0xd8cfb8), hex(0x6b7f4a), hex(0x8a4a38)];
export function krug(g, f, x, y, z, s, r, i = r.i(5), c = r.p(TON)) {
  const k = vary(r, c, 0.12),
    b = r.p([mal(k, 0.62), hex(0xe9dfc4), k]),
    q = r.i(3) + 1;
  dreh(g, f, KRUG[i].map(([R, v]) => [R * s, y + v * s]), 9, (j) => (j === q ? b : k), { x, z });
  if (i < 2 || i === 4) {
    const a = r() * TAU,
      [c0, s0] = [Math.sin(a), Math.cos(a)];
    for (const [r0, y0, r1, y1] of [[0.08, 0.34, 0.2, 0.3], [0.2, 0.3, 0.19, 0.2], [0.19, 0.2, 0.14, 0.15]]) g.tube(f.p(x + c0 * r0 * s, y + y0 * s, z + s0 * r0 * s), f.p(x + c0 * r1 * s, y + y1 * s, z + s0 * r1 * s), 0.016 * s, k, 3);
  }
}
// Kübel und Töpfe für Pflanzen. Gibt die Höhe der Erde zurück
export function kuebel(g, f, x, y, z, R, h, r, k = r.i(4), st = {}) {
  const c = st.wc || PAL.wood[1];
  if (k === 0) {
    // halbes Fass
    dreh(g, f, [[R * 0.82, y], [R, y + h], [R * 0.88, y + h], [R * 0.86, y + h * 0.8]], 12, () => vary(r, c, 0.16), { x, z });
    for (const v of [0.16, 0.68]) g.cyl(f, x, y + v * h, z, R * lerp(0.82, 1, v) + 0.012, R * lerp(0.82, 1, v + 0.12) + 0.012, h * 0.12, 12, IRON, 0, false);
  } else if (k === 1) {
    const t = vary(r, r.p(TON.slice(0, 2)), 0.1);
    dreh(g, f, [[R * 0.6, y], [R * 0.68, y + 0.03], [R * 0.9, y + h * 0.76], [R * 1.06, y + h * 0.8], [R * 1.06, y + h], [R * 0.9, y + h], [R * 0.84, y + h * 0.8]], 12, (i) => (i === 3 ? mal(t, 0.86) : t), { x, z });
  } else if (k === 2) {
    // Stein, geschweift
    const t = vary(r, st.sc || PAL.stone[1], 0.08);
    dreh(g, f, [[R * 0.7, y], [R * 0.7, y + h * 0.1], [R * 0.42, y + h * 0.2], [R * 0.45, y + h * 0.32], [R * 0.95, y + h * 0.6], [R * 0.98, y + h * 0.85], [R * 1.1, y + h * 0.9], [R * 1.1, y + h], [R * 0.92, y + h], [R * 0.88, y + h * 0.8]], 12, (i) => mal(t, i % 2 ? 0.93 : 1.03), { x, z });
  } else {
    // Kasten aus Brettern
    const e = R * 0.86;
    holz(g, () => {
      for (const m of [wallMap(f.sub(x, 0, z), -e, e, e, e, y), wallMap(f.sub(x, 0, z), e, e, e, -e, y), wallMap(f.sub(x, 0, z), e, -e, -e, -e, y), wallMap(f.sub(x, 0, z), -e, -e, -e, e, y)]) {
        for (let i = 0; i < 3; i++) g.hx(m, 0.02, m.L - 0.02, h * (0.06 + i * 0.3), h * (0.34 + i * 0.3), -0.05, 0, vary(r, c, 0.16));
        g.hx(m, -0.045, 0.05, 0, h * 1.02, -0.05, 0.03, vary(r, st.tc || PAL.timber[1], 0.1));
      }
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.sphere(f.p(x + u * e, y + h * 1.08, z + v * e), 0.05, 0.055, 0.05, st.tc || PAL.timber[1], 0, 6, 4);
    });
  }
  g.cyl(f, x, y + h * 0.78, z, R * 0.88, R * 0.88, 0.02, 12, hex(0x4a3423));
  return y + h * 0.8;
}
// ---------- Figuren ----------
// Mensch aus Stein oder Bronze, 1.75 hoch mal s. o: kl robe|ruestung|rock, kopf, re, li = Hände [x, y, z], gold = Farbe des Zierrats
export function mensch(g, F, s, col, r, o = {}) {
  const f = s === 1 ? F : gross(F, s),
    c = (k = 0.06) => vary(r, col, k),
    d = mal(col, 0.8),
    au = o.gold || GOLD,
    sitz = o.sitz;
  if (!sitz) {
    if (o.kl === 'ruestung' || o.kl === 'rock') {
      for (const e of [-1, 1]) {
        const v = e === (o.bein || 1) ? 0.1 : -0.03;
        ast(g, f, [[e * 0.1, 0.92, 0, 0.115], [e * 0.13, 0.7, v * 0.6, 0.1], [e * 0.14, 0.5, v, 0.075], [e * 0.15, 0.32, v * 0.7, 0.08], [e * 0.15, 0.07, v * 0.4, 0.05], [e * 0.16, 0.03, v * 0.4 + 0.12, 0.05, 0.035]], 7, c());
        if (o.kl === 'ruestung') g.sphere(f.p(e * 0.14, 0.51, v + 0.02), 0.085 * s, 0.08 * s, 0.085 * s, c(), 0, 6, 4);
      }
      dreh(g, f, [[0.27, 0.62], [0.22, 0.85], [0.165, 1.0], [0.16, 1.06]], 12, (i, j) => (o.kl === 'rock' && j % 2 ? d : c(0.03)), { falt: 0.07, nf: 6, qz: 0.8 });
    } else dreh(g, f, [[0.33, 0, 1.6], [0.29, 0.14, 1.3], [0.24, 0.5, 1], [0.19, 0.86, 0.5], [0.16, 1.03, 0.1]], 28, (i, j) => mal(col, 0.94 + 0.09 * Math.cos((j / 28) * TAU * 7) + (r() - 0.5) * 0.05), { falt: 0.1, nf: 7, qz: 0.82 });
    g.cyl(f, 0, 1.01, 0, 0.17, 0.17, 0.05, 10, au === col ? d : au, 0, false);
  }
  // Brust, Hals, Kopf
  dreh(g, f, [[0.16, 1.02], [0.18, 1.16], [0.215, 1.32], [0.19, 1.42], [0.085, 1.475], [0.06, 1.5], [0.058, 1.56]], 14, () => c(0.03), { qz: 0.72 });
  g.sphere(f.p(0, 1.625, 0.01), 0.088 * s, 0.115 * s, 0.1 * s, c(0.03), 0, 9, 7);
  g.sphere(f.p(0, 1.61, 0.108), 0.016 * s, 0.026 * s, 0.018 * s, c(0.03), 0, 5, 3);
  const k = o.kopf || 'haar';
  if (k === 'krone' || k === 'haar' || k === 'heilig' || k === 'bart') g.sphere(f.p(0, 1.645, -0.025), 0.1 * s, 0.112 * s, 0.1 * s, mal(col, 0.88), 0, 8, 6);
  if (k === 'krone' || k === 'bart') ast(g, f, [[0, 1.575, 0.08, 0.06, 0.03], [0, 1.5, 0.11, 0.055, 0.035], [0, 1.4, 0.13, 0.02]], 6, mal(col, 0.86));
  if (k === 'krone') {
    g.cyl(f, 0, 1.69, 0, 0.1, 0.105, 0.05, 10, au, 0, false);
    for (let i = 0; i < 6; i++) g.cyl(f, Math.sin((i / 6) * TAU) * 0.1, 1.73, Math.cos((i / 6) * TAU) * 0.1, 0.025, 0.004, 0.07, 4, au, 0, false);
  } else if (k === 'helm') {
    dreh(g, f, [[0.115, 1.56], [0.12, 1.66], [0.09, 1.74], [0.03, 1.79], [0, 1.8]], 10, () => c(0.05));
    g.box(f, 0, 1.615, 0.1, 0.17, 0.02, 0.05, P.DARK);
    ast(g, f, [[0, 1.78, 0.02, 0.02, 0.03], [0, 1.9, -0.05, 0.035, 0.06], [0, 1.86, -0.18, 0.035, 0.07], [0, 1.68, -0.24, 0.015]], 6, au);
  } else if (k === 'hut') {
    g.cyl(f, 0, 1.69, 0, 0.19, 0.17, 0.025, 10, c());
    g.cyl(f, 0, 1.71, 0, 0.1, 0.07, 0.1, 8, c());
  } else if (k === 'haube') g.sphere(f.p(0, 1.66, -0.03), 0.115 * s, 0.12 * s, 0.115 * s, mal(col, 1.1), 0, 8, 6);
  else if (k === 'heilig') {
    const m = { at: (u, v, q) => f.p(u, 1.66 + v, -0.11 + q) };
    g.arc(m, 0, 0, 0.13, 0.175, 0, TAU, 12, -0.01, 0.01, au);
  }
  // Arme: Schulter, Ellbogen, Hand
  for (const e of [-1, 1]) {
    const h = (e > 0 ? o.re : o.li) || [e * 0.24, 0.9, 0.06],
      a = [e * 0.2, 1.38, 0],
      m = [lerp(a[0], h[0], 0.5) + e * 0.07, lerp(a[1], h[1], 0.5) - 0.06, lerp(a[2], h[2], 0.5) - 0.05],
      w = o.kl === 'robe' || !o.kl ? 1.35 : 1;
    ast(g, f, [[...a, 0.075], [...m, 0.062 * w], [lerp(m[0], h[0], 0.8), lerp(m[1], h[1], 0.8), lerp(m[2], h[2], 0.8), 0.05 * w]], 7, c(0.05));
    g.sphere(f.p(...h), 0.045 * s, 0.05 * s, 0.045 * s, c(0.04), 0, 6, 4);
    if (o.kl === 'ruestung') g.sphere(f.p(e * 0.205, 1.4, 0), 0.1 * s, 0.085 * s, 0.1 * s, c(), 0, 7, 5);
  }
  if (o.mantel) {
    const lang = sitz ? 0.75 : 0.06;
    tuch(
      g,
      (u, v) => {
        const b = lerp(0.2, sitz ? 0.42 : 0.34, v),
          x = (u - 0.5) * 2;
        return f.p(x * b, lerp(1.43, lang, v), -0.1 - 0.07 * v - (sitz ? v * v * 0.5 : v * v * 0.12) + Math.abs(x) * 0.09 * (1 - v) - 0.035 * Math.cos(x * 9) * v);
      },
      8,
      5,
      (i) => mal(o.mantel === 1 ? col : o.mantel, i % 2 ? 0.86 : 1),
      { k: K.solid },
    );
  }
  return f;
}
// Dinge in der Hand der Figur. h = Hand im Rahmen f
export function inHand(g, f, was, h, col, r, au = GOLD) {
  const t = (a, b, q, c, n = 5) => g.tube(f.p(h[0] + a[0], h[1] + a[1], h[2] + a[2]), f.p(h[0] + b[0], h[1] + b[1], h[2] + b[2]), q, c, n);
  if (was === 'schwert') {
    balken(g, f, [h[0], h[1] + 0.05, h[2]], [h[0], h[1] + 0.95, h[2] + 0.05], 0.055, 0.016, mal(col, 1.15));
    t([0, -0.08, 0], [0, 0.06, 0], 0.02, au);
    balken(g, f, [h[0] - 0.12, h[1] + 0.06, h[2]], [h[0] + 0.12, h[1] + 0.06, h[2]], 0.03, 0.03, au);
    g.sphere(f.p(h[0], h[1] - 0.1, h[2]), 0.032, 0.032, 0.032, au, 0, 6, 4);
  } else if (was === 'schwert0') {
    // gesenkt, Spitze am Boden
    balken(g, f, [h[0], h[1] - 0.05, h[2]], [h[0], 0.03, h[2] + 0.02], 0.055, 0.016, mal(col, 1.12));
    balken(g, f, [h[0] - 0.13, h[1] - 0.05, h[2]], [h[0] + 0.13, h[1] - 0.05, h[2]], 0.03, 0.03, au);
    t([0, -0.05, 0], [0, 0.12, 0], 0.02, au);
    g.sphere(f.p(h[0], h[1] + 0.14, h[2]), 0.035, 0.035, 0.035, au, 0, 6, 4);
  } else if (was === 'stab') {
    t([0, -h[1] + 0.02, 0], [0, 0.72, 0], 0.02, au, 5);
    const m = { at: (u, v, q) => f.p(h[0] + u, h[1] + v, h[2] + q) };
    g.arc(m, 0.07, 0.72, 0.055, 0.09, -1.2, 3.3, 9, -0.018, 0.018, au);
  } else if (was === 'dreizack') {
    t([0, -h[1] + 0.02, 0], [0, 0.62, 0], 0.02, au, 5);
    t([-0.13, 0.62, 0], [0.13, 0.62, 0], 0.018, au, 4);
    for (const x of [-0.13, 0, 0.13]) g.cyl(f, h[0] + x, h[1] + 0.62, h[2], 0.02, 0.003, 0.22, 5, au, 0, false);
  } else if (was === 'fahne') {
    t([0, -0.5, 0], [0, 1.35, 0], 0.018, au, 5);
    tuch(g, (u, v) => f.p(h[0], h[1] + 1.3 - v * 0.42 * (1 - u * 0.4) - u * 0.12, h[2] - 0.02 - u * 0.75), 6, 3, (i, j) => (j === 1 ? mal(col, 0.8) : mal(col, 1.05)), { k: K.solid });
    g.sphere(f.p(h[0], h[1] + 1.4, h[2]), 0.035, 0.05, 0.035, au, 0, 6, 4);
  } else if (was === 'schild') {
    const m = { at: (u, v, q) => f.p(h[0] + u, h[1] + v, h[2] + 0.05 + q) };
    wappen(g, m, 0, 0, 0.34, 0.46, r, col, au);
  } else if (was === 'waage') {
    t([-0.2, 0.1, 0], [0.2, 0.1, 0], 0.013, au, 4);
    t([0, 0, 0], [0, 0.16, 0], 0.013, au, 4);
    for (const x of [-0.2, 0.2]) {
      for (const e of [-0.06, 0.06]) t([x, 0.1, 0], [x + e, -0.14, 0], 0.005, au, 3);
      dreh(g, f, [[0.01, h[1] - 0.18], [0.07, h[1] - 0.14], [0.06, h[1] - 0.14]], 8, au, { x: h[0] + x, z: h[2] });
    }
  } else if (was === 'buch') {
    g.box(f, h[0], h[1] - 0.02, h[2] + 0.03, 0.2, 0.26, 0.06, mal(col, 0.86));
    g.box(f, h[0] - 0.01, h[1] - 0.005, h[2] + 0.03, 0.2, 0.23, 0.045, mal(col, 1.2));
  } else if (was === 'krug') {
    krug(g, f, h[0], h[1] - 0.05, h[2] + 0.05, 1, r, 0, col);
  } else if (was === 'laute') {
    ast(g, f, [[h[0] - 0.25, h[1] - 0.12, h[2] + 0.06, 0.03], [h[0] - 0.12, h[1] - 0.06, h[2] + 0.06, 0.12, 0.07], [h[0], h[1], h[2] + 0.05, 0.08, 0.05], [h[0] + 0.1, h[1] + 0.05, h[2] + 0.04, 0.022], [h[0] + 0.4, h[1] + 0.2, h[2], 0.022]], 7, mal(col, 0.9));
  } else if (was === 'kranz') g.arc({ at: (u, v, q) => f.p(h[0] + u, h[1] + v, h[2] + q) }, 0, 0.1, 0.07, 0.115, 0, TAU, 10, -0.025, 0.025, au);
}
// Wappenschild auf einer Fläche: Rand, Feld und Zeichen
export function wappen(g, m, u, v, w, h, r, col, au = GOLD) {
  const a = w / 2,
    c2 = mal(col, 0.72),
    q = (k, o0, o1, c) => {
      g.hq(m, u - a * k, u + a * k, u - a * k, u + a * k, v - h * 0.1 * k, v + h * 0.5 * k, o0, o1, c);
      g.hq(m, u - a * 0.12 * k, u + a * 0.12 * k, u - a * k, u + a * k, v - h * 0.5 * k, v - h * 0.1 * k, o0, o1, c);
    };
  q(1, 0, 0.04, au);
  q(0.84, 0.03, 0.055, col);
  const k = r.i(5);
  if (k === 0) {
    g.hx(m, u - a * 0.12, u + a * 0.12, v - h * 0.38, v + h * 0.4, 0.05, 0.07, au);
    g.hx(m, u - a * 0.8, u + a * 0.8, v + h * 0.1, v + h * 0.22, 0.05, 0.07, au);
  } else if (k === 1) g.beam(m, u - a * 0.7, v - h * 0.1, u + a * 0.75, v + h * 0.38, h * 0.16, 0.05, 0.07, c2);
  else if (k === 2) for (const [x, y] of [[-0.35, 0.2], [0.35, 0.2], [0, -0.15]]) g.arc(m, u + a * x, v + h * y, 0.005, w * 0.12, 0, TAU, 6, 0.05, 0.075, au);
  else if (k === 3) {
    for (let i = 0; i < 3; i++) g.hx(m, u - a * (0.8 - i * 0.18), u + a * (0.8 - i * 0.18), v + h * (0.28 - i * 0.22), v + h * (0.38 - i * 0.22), 0.05, 0.07, c2);
  } else if (k === 4) {
    // Turm
    g.hx(m, u - a * 0.35, u + a * 0.35, v - h * 0.2, v + h * 0.2, 0.05, 0.075, au);
    for (const x of [-0.35, 0, 0.35]) g.hx(m, u + a * (x - 0.12), u + a * (x + 0.12), v + h * 0.2, v + h * 0.32, 0.05, 0.075, au);
    g.hx(m, u - a * 0.1, u + a * 0.1, v - h * 0.2, v, 0.07, 0.08, c2);
  }
}
// Pferd, Rist 1.6 hoch mal s. pose: 0 steht, 1 schreitet, 2 steigt
export function pferd(g, F, s, col, r, { pose = 1, decke = null, au = GOLD } = {}) {
  let f = s === 1 ? F : gross(F, s);
  if (pose === 2) f = kipp(f, 0.52, 0, -0.6);
  const c = () => vary(r, col, 0.05),
    d = mal(col, 0.82);
  ast(g, f, [[0, 1.26, -0.92, 0.1, 0.12], [0, 1.31, -0.84, 0.22, 0.25], [0, 1.31, -0.62, 0.3, 0.34], [0, 1.27, -0.28, 0.29, 0.34], [0, 1.23, 0.05, 0.29, 0.34], [0, 1.27, 0.36, 0.28, 0.37], [0, 1.33, 0.58, 0.23, 0.33], [0, 1.36, 0.72, 0.13, 0.2]], 12, c);
  ast(g, f, [[0, 1.4, 0.46, 0.17, 0.33], [0, 1.62, 0.7, 0.145, 0.25], [0, 1.85, 0.86, 0.115, 0.18], [0, 2.02, 0.97, 0.095, 0.13]], 9, c);
  ast(g, f, [[0, 2.08, 0.9, 0.08, 0.1], [0, 2.05, 1.03, 0.098, 0.13], [0, 1.93, 1.17, 0.085, 0.11], [0, 1.78, 1.29, 0.058, 0.07], [0, 1.7, 1.35, 0.06, 0.062], [0, 1.67, 1.375, 0.045, 0.045]], 8, c);
  for (const e of [-1, 1]) {
    ast(g, f, [[e * 0.055, 2.12, 0.92, 0.032], [e * 0.062, 2.19, 0.93, 0.03, 0.02], [e * 0.06, 2.27, 0.95, 0.006]], 5, c());
    g.sphere(f.p(e * 0.09, 2.03, 1.08), 0.018, 0.02, 0.018, P.DARK, 0, 5, 3);
  }
  // Mähne in Strähnen, Schopf
  for (let i = 0; i < 7; i++) {
    const t = i / 6,
      y = lerp(2.12, 1.62, t),
      z = lerp(0.86, 0.42, t);
    ast(g, f, [[0.01, y + 0.05, z, 0.035, 0.07], [0.09 + t * 0.03, y - 0.06, z - 0.01, 0.028, 0.065], [0.15 + t * 0.03, y - 0.24, z + 0.03, 0.008, 0.03]], 5, mal(d, 0.9 + (i % 2) * 0.16));
  }
  ast(g, f, [[0, 1.4, -0.86, 0.055], [0, 1.4, -1.0, 0.075, 0.09], [0.02, 1.14, -1.14, 0.095, 0.1], [0.03, 0.8, -1.13, 0.08], [0.02, 0.5, -1.02, 0.015]], 7, (i, j) => (j % 2 ? d : mal(d, 1.15)));
  const bein = (p) => ast(g, f, p, 7, c());
  for (const e of [-1, 1]) {
    const v = pose === 1 && e > 0 ? 0.2 : 0,
      x = e * 0.16;
    bein([[x, 1.24, -0.62, 0.13, 0.22], [x * 1.06, 0.94, -0.58 + v * 0.4, 0.1, 0.15], [x, 0.66, -0.72 + v * 0.7, 0.062, 0.085], [x, 0.58, -0.75 + v * 0.8, 0.058, 0.07], [x, 0.2, -0.68 + v, 0.042, 0.048], [x, 0.13, -0.65 + v, 0.055, 0.06], [x, 0.09, -0.62 + v, 0.06, 0.065], [x, 0.005, -0.59 + v, 0.075, 0.085]]);
    const heb = pose === 2 || (pose === 1 && e < 0);
    if (heb) bein([[x, 1.16, 0.46, 0.1, 0.16], [x, 0.98, 0.72, 0.078, 0.1], [x, 0.9, 0.88, 0.068, 0.075], [x, 0.68, 0.84, 0.045, 0.05], [x, 0.56, 0.76, 0.05], [x, 0.5, 0.68, 0.072, 0.065]]);
    else bein([[x, 1.16, 0.46, 0.1, 0.16], [x, 0.86, 0.5, 0.075, 0.09], [x, 0.62, 0.51, 0.062, 0.068], [x, 0.5, 0.5, 0.045, 0.052], [x, 0.2, 0.5, 0.042, 0.046], [x, 0.12, 0.52, 0.055, 0.058], [x, 0.005, 0.56, 0.075, 0.085]]);
  }
  if (decke) {
    // Schabracke mit Borte
    const at = (u, v) => {
      const a = (u - 0.5) * 3.3,
        z = lerp(-0.5, 0.32, v);
      return f.p(Math.sin(a) * (0.33 + Math.max(0, Math.abs(a) - 1.5) * 0.03), 1.27 + Math.cos(a) * (0.37 - Math.max(0, Math.abs(a) - 1.4) * -0.22), z);
    };
    tuch(g, at, 12, 4, (i, j) => (i === 0 || i === 11 || j === 0 || j === 3 ? au : decke), { k: K.solid });
  }
  // Zaumzeug
  for (const e of [-1, 1]) {
    g.tube(f.p(e * 0.075, 1.76, 1.29), f.p(e * 0.15, 1.72, 0.62), 0.011, au, 3);
    g.tube(f.p(e * 0.15, 1.72, 0.62), f.p(e * 0.06, 1.8, 0.24), 0.011, au, 3);
  }
  g.cyl({ p: (x, y, z) => f.p(x, 1.77 + z * 0.7, 1.28 + z * 0.6 + y) }, 0, -0.015, 0, 0.075, 0.075, 0.03, 8, au, 0, false);
  return f;
}
// Löwe, sitzend, 1.3 hoch mal s
export function loewe(g, F, s, col, r, au = GOLD) {
  const f = gross(F, s),
    c = () => vary(r, col, 0.03),
    d = mal(col, 0.8);
  ast(g, f, [[0, 0.24, -0.4, 0.12, 0.12], [0, 0.34, -0.28, 0.2, 0.24], [0, 0.58, -0.06, 0.22, 0.26], [0, 0.82, 0.12, 0.21, 0.25], [0, 0.98, 0.18, 0.16, 0.18]], 14, c);
  for (const e of [-1, 1]) {
    ast(g, f, [[e * 0.13, 0.8, 0.2, 0.09, 0.12], [e * 0.15, 0.42, 0.28, 0.07], [e * 0.15, 0.1, 0.28, 0.06], [e * 0.15, 0.05, 0.38, 0.075, 0.05]], 7, c());
    ast(g, f, [[e * 0.17, 0.32, -0.27, 0.09, 0.18], [e * 0.23, 0.27, -0.05, 0.085, 0.13], [e * 0.24, 0.06, 0.02, 0.075, 0.055], [e * 0.24, 0.05, 0.16, 0.07, 0.045]], 7, c());
    g.sphere(f.p(e * 0.11, 1.32, 0.2), 0.045 * s, 0.055 * s, 0.03 * s, c(), 0, 6, 4);
    g.sphere(f.p(e * 0.06, 1.2, 0.41), 0.02 * s, 0.02 * s, 0.015 * s, P.DARK, 0, 5, 3);
  }
  // Mähne: zwei Kränze aus Zotteln
  for (const [n, R, y, z] of [[11, 0.24, 1.08, 0.18], [9, 0.19, 1.12, 0.28]])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        [x, v] = [Math.sin(a), Math.cos(a)];
      ast(g, f, [[x * R * 0.5, y + v * R * 0.5, z, 0.07], [x * R, y + v * R * 0.95, z - 0.03, 0.075], [x * R * 1.3, y + v * R * 1.15 - 0.07, z - 0.08, 0.012]], 5, mal(d, 0.9 + (i % 3) * 0.1));
    }
  g.sphere(f.p(0, 1.14, 0.3), 0.15 * s, 0.155 * s, 0.14 * s, c(), 0, 9, 6);
  ast(g, f, [[0, 1.1, 0.34, 0.1, 0.09], [0, 1.08, 0.48, 0.075, 0.07], [0, 1.09, 0.51, 0.04]], 7, c());
  g.box(f, 0, 1.1, 0.51, 0.05, 0.03, 0.03, P.DARK);
  ast(g, f, [[0.05, 0.12, -0.52, 0.035], [0.3, 0.06, -0.48, 0.035], [0.42, 0.1, -0.2, 0.03], [0.4, 0.2, -0.08, 0.06], [0.38, 0.26, 0, 0.02]], 6, d);
}
// Adler mit offenen Schwingen, 1 hoch mal s
export function adler(g, F, s, col, r) {
  const f = gross(F, s),
    d = mal(col, 0.8);
  ast(g, f, [[0, 0.12, -0.18, 0.05, 0.03], [0, 0.28, -0.08, 0.1, 0.11], [0, 0.5, 0.02, 0.14, 0.15], [0, 0.68, 0.06, 0.1, 0.11], [0, 0.8, 0.08, 0.075], [0, 0.86, 0.12, 0.05]], 8, () => vary(r, col, 0.06));
  ast(g, f, [[0, 0.85, 0.14, 0.035], [0, 0.84, 0.22, 0.022], [0, 0.79, 0.24, 0.004]], 5, d);
  for (const e of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const t = i / 6,
        x0 = e * (0.1 + t * 0.42),
        y0 = 0.6 + Math.sin(t * 2.3) * 0.26;
      ast(g, f, [[x0, y0, -0.02, 0.05, 0.03], [x0 + e * (0.05 + t * 0.12), y0 - 0.22, -0.08, 0.055, 0.018], [x0 + e * (0.06 + t * 0.2), y0 - 0.48 + t * 0.12, -0.12, 0.01]], 4, i % 2 ? d : col);
    }
    ast(g, f, [[e * 0.08, 0.6, 0, 0.06], [e * 0.3, 0.82, -0.02, 0.05], [e * 0.55, 0.78, -0.04, 0.03]], 6, col);
    ast(g, f, [[e * 0.06, 0.3, 0.02, 0.04], [e * 0.07, 0.06, 0.04, 0.025], [e * 0.07, 0.02, 0.1, 0.025]], 5, d);
  }
  for (let i = -1; i < 2; i++) ast(g, f, [[i * 0.03, 0.2, -0.12, 0.035, 0.02], [i * 0.09, 0, -0.26, 0.03, 0.012]], 4, d);
}
// Taube, sitzend
export function taube(g, f, x, y, z, a, r) {
  const F = f.sub(x, y, z, a),
    c = vary(r, r.p([hex(0xf1eee6), hex(0xe8e4da), hex(0x9aa3ac), hex(0xb7a090)]), 0.06);
  ast(g, F, [[0, 0.09, -0.19, 0.03, 0.012], [0, 0.09, -0.08, 0.045, 0.045], [0, 0.1, 0.01, 0.06, 0.065], [0, 0.15, 0.07, 0.035], [0, 0.2, 0.09, 0.03], [0, 0.21, 0.125, 0.012]], 6, c);
  g.box(F, 0, 0, 0.01, 0.05, 0.05, 0.015, hex(0xc8684a));
}
// Rollen aus Stoff, Bretterstapel und dergleichen
export function rolle(g, f, a, b, R, col, r) {
  g.tube(f.p(...a), f.p(...b), R, vary(r, col, 0.08), 8);
  const k = f.p(...b),
    d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    l = hyp(...d);
  g.tube(k, f.p(b[0] + (d[0] / l) * 0.02, b[1] + (d[1] / l) * 0.02, b[2] + (d[2] / l) * 0.02), R * 0.55, mal(col, 0.6), 6);
}
export const platte = (f) => boxMap(f);
export { Frame, K, M, boxMap, wallMap, roundMap, P };
