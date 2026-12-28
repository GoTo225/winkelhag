import * as T from '../vendor/three.webgpu.js';
import { sea, seaAt, shore } from './sea.js';
import { G, Frame, K, M as WS, SOFT } from './geo.js';
import { FACH, MEHR, STUFE, WEIT } from './mass.js';
import { pieceMat, leafKeep, U, WL } from './shade.js';
import { hex, vary, rng, lerp, TAU, clamp, smooth, hyp, inside, FOOT, KLEIN, fbm, noise, mixc } from './util.js';
import { base } from './terrain.js';
import { deckt, MEHR as DECKER } from './harbor-plan.js';
import { join } from './land.js';
import { FLOWERS } from './parts.js';
export const TREES = {
  eiche: 'Eiche',
  birke: 'Birke',
  tanne: 'Tanne',
  pappel: 'Pappel',
  obst: 'Obstbaum',
  weide: 'Trauerweide',
  busch: 'Busch',
  fels: 'Felsen',
};
const bark = hex(0x6b4f38),
  norm = (v) => {
    const l = hyp(...v) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  },
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  // Laubfarben: Schatten blaugrün, Mitte, Lichtspitzen
  ramp = (p, v) => (v < 0.5 ? mixc(p[0], p[1], clamp(v * 2)) : mixc(p[1], p[2], clamp(v * 2 - 1))),
  pal = (a, b, c) => [hex(a), hex(b), hex(c)];
// Einzelnes Blatt: Stiel, Seite, Spitze, Seite. t = Richtung, n = Normale der Krone
export function blatt(g, p, t, n, len, wid, col, k = K.leaf, w = null) {
  const s = cross(n, t),
    m = add(p, t, len * 0.4);
  g.quad(p, add(m, s, wid), add(p, t, len), add(m, s, -wid), col, k, m, w, n);
}
// Krone als ein großer runder Körper mit weichen Beulen: dunkler Kern, darauf Blätter, die wie Schuppen nach außen zeigen
export function krone(g, r, c, R, o) {
  const B = [];
  for (let i = 0; i < o.b; i++) {
    const y = r.r(-0.35, 0.95),
      a = ((i + r() * 0.6) / o.b) * TAU,
      q = Math.sqrt(1 - y * y);
    B.push([[Math.cos(a) * q, y, Math.sin(a) * q], r.r(0.55, 1)]);
  }
  const at = (d, k = 1) => {
      let e = 1 - o.amp * 0.55;
      for (const [b, w] of B) e += o.amp * w * Math.exp((dot(b, d) - 1) * 5.5);
      e *= k;
      return [c[0] + d[0] * R[0] * e, c[1] + d[1] * R[1] * e * (d[1] < 0 ? (o.low ?? 0.88) : 1), c[2] + d[2] * R[2] * e];
    },
    dir = (y, a) => {
      const q = Math.sqrt(Math.max(0, 1 - y * y));
      return [Math.cos(a) * q, y, Math.sin(a) * q];
    },
    nrm = (d) => {
      const u = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
        v = cross(d, u),
        n = norm(cross(add(at(norm(add(d, u, 0.12))), at(d), -1), add(at(norm(add(d, v, 0.12))), at(d), -1)));
      return dot(n, d) < 0 ? n.map((e) => -e) : n;
    };
  const s0 = r() * 50,
    n = 9,
    m = 6;
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const y = (t) => Math.cos((t / m) * Math.PI),
        q = (i, j) => at(dir(y(j), (i / n) * TAU), 0.84),
        N = nrm(dir(y(j + 0.5), ((i + 0.5) / n) * TAU));
      g.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), ramp(o.p, 0.04 + 0.36 * (N[1] * 0.5 + 0.5)), K.leaf, c, 0, N);
    }
  for (let i = 0; i < o.n; i++) {
    const y = 1 - (2 * (i + 0.5)) / o.n,
      d = dir(clamp(y + r.r(-0.04, 0.04), -1, 1), i * 2.39996 + r.r(-0.12, 0.12)),
      N = nrm(d),
      q = r(),
      P = at(d, 0.86 + 0.2 * q),
      // gemeinsame Richtung in Büscheln, zur Spitze hin nach außen und oben
      e = noise(P[0] * 1.3 + s0, P[2] * 1.3 + P[1] * 1.1) * 5,
      f0 = [d[0] + Math.sin(e) * 0.75, (o.up ?? 0.25) + Math.cos(e) * 0.35, d[2] + Math.cos(e) * 0.75],
      t = norm(add(norm(add(f0, N, -dot(f0, N))), N, 0.3 + 0.35 * q)),
      z = noise(P[0] * 0.75 + s0, P[1] * 0.75 + P[2] * 0.75 + 9) - 0.5,
      v = 0.1 + 0.62 * (N[1] * 0.5 + 0.5) ** 1.15 + (q - 0.5) * 0.3 + z * 0.55,
      l = o.s * r.r(0.75, 1.3);
    blatt(g, add(P, t, -l * 0.4), t, norm(add(N, [r.r(-0.22, 0.22), r.r(-0.1, 0.22), r.r(-0.22, 0.22)])), l, l * (o.w ?? 0.175), vary(r, ramp(o.p, v), 0.1));
  }
  return { at, dir, nrm };
}
// Stamm mit Wurzelansatz, leicht gebogen, oben gegabelt
export function stamm(g, f, r, h, w, col, o = {}) {
  const n = 9,
    m = 5,
    a0 = r() * TAU,
    k = 3 + r.i(3),
    lx = o.lx ?? r.r(-0.28, 0.28),
    lz = o.lz ?? r.r(-0.28, 0.28),
    cen = (t) => [lx * t * t + 0.07 * Math.sin(t * 5 + a0), t * h, lz * t * t + 0.07 * Math.cos(t * 4 + a0)],
    q = (i, j) => {
      const t = j / m,
        a = (i / n) * TAU,
        y = t < 0.01 ? -0.35 : 0,
        fl = (o.fl ?? 1) * Math.exp(-t * h * 2.6),
        R = w * (1 - t * 0.38) * (1 + fl * (0.55 + 1.15 * Math.max(0, Math.cos((a - a0) * k)) ** 2)),
        c = cen(t);
      return f.p(c[0] + Math.sin(a) * R, c[1] + y, c[2] + Math.cos(a) * R);
    };
  g.qk = WS.wood; // gemalte Rinde
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const c = cen((j + 0.5) / m),
        v = (0.72 + 0.5 * ((j + 0.5) / m)) * (0.88 + 0.24 * ((i * 3) % 4 > 1));
      g.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), o.ring?.(j, i) || vary(r, col.map((e) => e * v), 0.08), 0, f.p(...c));
    }
  const top = cen(0.86),
    N = o.k ?? 4,
    sp = o.sp ?? 1.1,
    ri = o.ri ?? 1.1;
  // Äste bekommen die höchste Zufallszahl: in der Ferne fallen sie weg, siehe prep
  const zr = g.r;
  g.r = () => 1;
  for (let i = 0; i < N; i++) {
    const a = a0 + ((i + r() * 0.5) / N) * TAU,
      e = [top[0] + Math.sin(a) * sp * 0.5, top[1] + ri * 0.55, top[2] + Math.cos(a) * sp * 0.5],
      z = [e[0] + Math.sin(a) * sp * 0.5, e[1] + ri * 0.75, e[2] + Math.cos(a) * sp * 0.5];
    g.tube(f.p(...top), f.p(...e), w * 0.44, col, 5);
    g.tube(f.p(...e), f.p(...z), w * 0.27, col, 4);
    for (const b of [-0.9, 0.9]) g.tube(f.p(...e), f.p(e[0] + Math.sin(a + b) * sp * 0.5, e[1] + ri * r.r(0.4, 0.8), e[2] + Math.cos(a + b) * sp * 0.5), w * 0.17, col, 3);
  }
  g.r = zr;
  g.qk = 0;
  return cen(1);
}
// Kantiger Fels: Körper aus Schnittebenen, je Fläche ein heller Rand nach oben hin
// fuss: unten breit statt spitz, für Wände und alles, was aus dem Boden wächst. 2: dazu oben stumpf
export function kante(g, f, r, c, R, n, col, moss = 0.6, fuss = 0) {
  const E = fuss ? [[[0, -1, 0], 0.9]] : [];
  if (fuss > 1) E.push([norm([r.r(-0.22, 0.22), 1, r.r(-0.22, 0.22)]), 0.74]);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + r.r(-0.45, 0.45),
      y0 = clamp(1 - (2 * (i + 0.5)) / n + r.r(-0.18, 0.18), -1, 1),
      y = fuss && y0 < 0.2 ? r.r(0.02, 0.3) : y0,
      q = Math.sqrt(1 - y * y);
    E.push([[Math.cos(a) * q, y, Math.sin(a) * q], r.r(0.7, 0.98)]);
  }
  for (const [N, D] of E) {
    const u = norm(cross(N, Math.abs(N[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      v = cross(N, u);
    let P = [
      [-3, -3],
      [3, -3],
      [3, 3],
      [-3, 3],
    ].map(([i, j]) => add(add([N[0] * D, N[1] * D, N[2] * D], u, i), v, j));
    for (const [M_, L] of E) {
      if (M_ === N) continue;
      const O = [];
      P.forEach((p, i) => {
        const b = P[(i + 1) % P.length],
          x = dot(p, M_) - L,
          y = dot(b, M_) - L;
        if (x <= 0) O.push(p);
        if (x < 0 !== y < 0 && Math.abs(x - y) > 1e-9) O.push(add(p, add(b, p, -1), x / (x - y)));
      });
      P = O;
      if (P.length < 3) break;
    }
    if (P.length < 3) continue;
    const S = (p) => f.p(c[0] + p[0] * R[0], c[1] + p[1] * R[1], c[2] + p[2] * R[2]),
      Z = P.reduce((s, p) => add(s, p, 1 / P.length), [0, 0, 0]),
      I = P.map((p) => add(Z, add(p, Z, -1), 0.87)),
      o = f.p(...c),
      nn = (v) => {
        const a = norm([v[0] / R[0], v[1] / R[1], v[2] / R[2]]);
        return add(f.p(...a), f.p(0, 0, 0), -1);
      },
      up = N[1] * 0.5 + 0.5,
      k = vary(r, col.map((e, i) => e * (0.66 + 0.5 * up) * (i === 2 ? 1.12 - 0.2 * up : 1)), 0.09),
      gr = N[1] > 0.45 && r.is(moss) ? mixc(k, hex(0x66743a), r.r(0.35, 0.75)) : k,
      w = r() * 0.98;
    for (let i = 1; i < P.length - 1; i += 2) g.quad(S(I[0]), S(I[i]), S(I[i + 1]), S(I[Math.min(i + 2, P.length - 1)]), gr, 0, o, w, nn(N));
    P.forEach((p, i) => {
      const j = (i + 1) % P.length,
        e = add(add(p, P[j]), Z, -2),
        h = clamp(0.5 + e[1] * 0.9);
      g.quad(S(p), S(P[j]), S(I[j]), S(I[i]), k.map((v) => v * lerp(0.86, 1.4, h)), 0, o, w, nn(norm(add(N, e, 0.35))));
    });
  }
}
const FELS = [hex(0x8f8b78), hex(0x9a9078), hex(0x7f8580)];
const MK = {
  eiche(g, f, r) {
    const h = r.r(1.5, 2.1),
      p = [pal(0x1f4a46, 0x5a8540, 0xb9c27e), pal(0x1d4a40, 0x4c7d3c, 0xa6bb72), pal(0x23504a, 0x6a8f45, 0xc6c988)][r.i(3)],
      R = r.r(1.75, 2.15),
      t = stamm(g, f, r, h, 0.27, bark, { k: 4, sp: 1.35, ri: 1.2 });
    krone(g, r, f.p(t[0], h + R * 0.82, t[2]), [R, R * r.r(0.88, 1.04), R * r.r(0.86, 1.02)], { b: 6, amp: 0.34, n: 1450, s: 0.48, p });
    // kleiner Nebenast
    if (r.is(0.6)) {
      const a = r() * TAU;
      krone(g, r, f.p(t[0] + Math.sin(a) * R * 0.86, h + 0.35, t[2] + Math.cos(a) * R * 0.86), [0.85, 0.66, 0.85], { b: 3, amp: 0.3, n: 230, s: 0.4, p });
    }
  },
  birke(g, f, r) {
    const h = r.r(2.6, 3.2),
      p = pal(0x3a6448, 0x86a34c, 0xd6d58c),
      t = stamm(g, f, r, h, 0.13, hex(0xe2dccb), { fl: 0.45, k: 4, sp: 0.7, ri: 1.5, ring: (j, i) => ((j * 7 + i * 5) % 11 < 1 ? hex(0x5a5148) : j ? 0 : hex(0x6f675a)) });
    krone(g, r, f.p(t[0], h + 0.95, t[2]), [r.r(0.95, 1.15), r.r(1.75, 2.1), r.r(0.95, 1.12)], { b: 6, amp: 0.4, n: 720, s: 0.33, p, up: -0.35, low: 0.95 });
  },
  tanne(g, f, r) {
    const h = r.r(5, 6.8),
      p = [pal(0x163a3e, 0x2f5f48, 0x7fa06a), pal(0x15403c, 0x3a6a45, 0x90a968), pal(0x183845, 0x2f5c50, 0x7b9f78)][r.i(3)],
      n = 8 + r.i(3),
      W = r.r(1.45, 1.8),
      m = 8;
    stamm(g, f, r, h * 0.3, 0.2, bark, { k: 0, lx: 0, lz: 0 });
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1),
        y = 0.85 + t * (h - 1.5),
        R = W * (1 - t * 0.9) * r.r(0.92, 1.08),
        H = lerp(1.25, 0.8, t),
        ox = r.r(-0.06, 0.06),
        q = (i, e) => f.p(ox + Math.sin((i / m) * TAU) * e, e ? y + 0.02 : y + H, Math.cos((i / m) * TAU) * e);
      for (let i = 0; i < m; i++) {
        const a = ((i + 0.5) / m) * TAU;
        g.quad(q(i, 0), q(i, R * 0.78), q(i + 0.5, R * 0.8), q(i + 1, R * 0.78), ramp(p, 0.1), K.leaf, f.p(0, y + H * 0.4, 0), 0, norm([Math.sin(a), 0.55, Math.cos(a)]));
      }
      // drei Lagen Zweige: unten dunkel und weit, oben hell und kürzer
      for (const [ly, cnt, e0, fall, v] of [
        [0, 44, 0.62, -0.42, 0.22],
        [1, 38, 0.45, -0.36, 0.46],
        [2, 20, 0.18, -0.7, 0.66],
      ]) {
        const c = Math.round(cnt * (1 - t * 0.72));
        for (let i = 0; i < c; i++) {
          const a = ((i + r() * 0.8) / c) * TAU,
            d = [Math.sin(a), 0, Math.cos(a)],
            e = R * e0 * r.r(0.85, 1.1),
            l = R * 0.24 + r.r(0.32, 0.5);
          blatt(
            g,
            f.p(ox + d[0] * e, y + H * (1 - e / R) * 0.95 + 0.04 + ly * 0.03, d[2] * e),
            norm([d[0], fall + r.r(-0.1, 0.12), d[2]]),
            norm([d[0] * 0.8 + r.r(-0.2, 0.2), 0.62, d[2] * 0.8 + r.r(-0.2, 0.2)]),
            l,
            l * 0.18,
            vary(r, ramp(p, v + r.r(-0.1, 0.16) + t * 0.1), 0.1),
          );
        }
      }
    }
    for (let i = 0; i < 7; i++) blatt(g, f.p(0, h - 0.75, 0), norm([Math.sin(i) * 0.3, 1, Math.cos(i) * 0.3]), norm([Math.sin(i), 0.5, Math.cos(i)]), 0.62, 0.1, ramp(p, 0.6));
  },
  pappel(g, f, r) {
    const h = r.r(5.6, 7.4),
      p = pal(0x24503f, 0x5f8a40, 0xb6c274);
    stamm(g, f, r, 1.5, 0.19, bark, { lx: 0, lz: 0, k: 3, sp: 0.3, ri: h * 0.4 });
    krone(g, r, f.p(0, 0.9 + h * 0.4, 0), [r.r(0.72, 0.88), h * 0.55, r.r(0.72, 0.88)], { b: 7, amp: 0.26, n: 900, s: 0.36, p, up: 1.3, low: 0.8 });
  },
  obst(g, f, r) {
    const h = 1.3,
      w = r.i(3),
      p = [pal(0x235046, 0x5f8a42, 0xbcc584), pal(0x2a5344, 0x6f9448, 0xc9cc86), pal(0x1f4b42, 0x527f40, 0xacbd7a)][w],
      R = r.r(1.2, 1.45),
      t = stamm(g, f, r, h, 0.18, bark, { sp: 0.95, ri: 0.85 }),
      k = krone(g, r, f.p(t[0], h + R * 0.74, t[2]), [R, R * 0.92, R], { b: 5, amp: 0.34, n: 680, s: 0.38, p }),
      bl = w === 1 ? hex(0xf6e6dc) : hex(0xf2bccb);
    // Blüten sind nur im Frühling zu sehen, Früchte im Sommer und Herbst, siehe shade.js
    for (let i = 0; i < 400; i++) {
      const d = k.dir(r.r(-0.55, 1), r() * TAU),
        N = k.nrm(d);
      blatt(g, k.at(d, r.r(0.98, 1.1)), norm(cross(N, [r.r(-1, 1), 0.3, r.r(-1, 1)])), norm(add(N, [0, 0.25, 0])), 0.26, 0.11, vary(r, mixc(bl, hex(0xfff3ea), r() * 0.7), 0.1));
    }
    for (let i = 0; i < 24; i++) g.sphere(k.at(k.dir(r.r(-0.75, 0.7), r() * TAU), 1.03), 0.085, 0.085, 0.085, vary(r, [hex(0xb9382a), hex(0xd9982f), hex(0x8e2f4a)][w], 0.15), K.leaf, 5, 3);
  },
  weide(g, f, r) {
    const h = 2.2,
      p = pal(0x3a5f4a, 0x8aa050, 0xd2d08c),
      t = stamm(g, f, r, h, 0.3, bark, { sp: 1.3, ri: 1 }),
      c = f.p(t[0], h + 0.75, t[2]);
    krone(g, r, c, [1.55, 1.15, 1.5], { b: 5, amp: 0.25, n: 620, s: 0.42, p, up: -0.5, w: 0.17 });
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * TAU + r.r(-0.08, 0.08),
        R = r.r(1.15, 1.95),
        L = r.r(1.5, 2.7) * (1.25 - Math.abs(R - 1.5) * 0.4),
        d = [Math.sin(a), 0, Math.cos(a)],
        v0 = r.r(-0.12, 0.12) + (R - 1.4) * 0.35;
      for (let k = 0; k < 7; k++) {
        const e = k / 7,
          b = R + 0.24 * Math.sin(e * 2.6);
        blatt(
          g,
          [c[0] + d[0] * b, c[1] + 0.55 - (R - 1.1) * 0.5 - e * L, c[2] + d[2] * b],
          norm([d[0] * 0.2 + r.r(-0.3, 0.3), -1, d[2] * 0.2 + r.r(-0.3, 0.3)]),
          norm([d[0], 0.5 - e * 0.5, d[2]]),
          0.56,
          0.055,
          vary(r, ramp(p, 0.62 - e * 0.28 + v0), 0.12),
        );
      }
    }
  },
  busch(g, f, r) {
    const p = [pal(0x1f4a42, 0x527f3e, 0xaebd78), pal(0x2a5444, 0x67904a, 0xc4c98a), pal(0x23483f, 0x4d7646, 0x9db57c)][r.i(3)],
      b = r.is(0.6) ? [FLOWERS[r.i(5)], hex(0xf4ece0), hex(0xd98aa6)][r.i(3)] : null,
      n = 2 + r.i(2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + r(),
        R = i ? r.r(0.42, 0.55) : r.r(0.58, 0.74),
        k = krone(g, r, f.p(i ? Math.sin(a) * 0.55 : 0, R * 0.62, i ? Math.cos(a) * 0.55 : 0), [R, R * 0.92, R], { b: 5, amp: 0.36, n: i ? 170 : 260, s: 0.27, w: 0.16, p, up: 0.8, low: 0.9 });
      if (b)
        for (let j = 0; j < 16; j++) {
          const d = k.dir(r.r(0, 0.98), r() * TAU),
            N = k.nrm(d),
            u = norm(cross(N, [0.3, 0.2, 1])),
            c = vary(r, [Math.max(b[0], b[1] * 1.1), b[1], b[2]], 0.06);
          for (const e of [0, 1, 2]) blatt(g, k.at(d, 1.08), norm([0, 1, 2].map((i) => u[i] * [1, -0.5, -0.5][e] + cross(N, u)[i] * [0, 0.87, -0.87][e])), N, 0.12, 0.055, c);
        }
    }
  },
  fels(g, f, r) {
    const c = FELS[r.i(3)],
      a = r() * TAU,
      n = 2 + r.i(3);
    kante(g, f.sub(0, 0, 0, a), r, [0, r.r(0.3, 0.5), 0], [r.r(1.05, 1.4), r.r(0.95, 1.45), r.r(0.85, 1.1)], 15, vary(r, c, 0.06), 0.6, 1);
    for (let i = 0; i < n; i++) {
      const b = a + ((i + r() * 0.6) / n) * TAU,
        s = r.r(0.35, 0.72);
      kante(g, f.sub(Math.sin(b) * 1.15, 0, Math.cos(b) * 1.15, r() * 6), r, [0, s * 0.3, 0], [s * r.r(0.9, 1.3), s * r.r(0.8, 1.3), s], 11, vary(r, c, 0.08), 0.6, 1);
    }
  },
};
export const treeG = (k, seed) => {
  const g = new G(seed + 3);
  MK[k](g, new Frame(), rng(seed, k.length, k.charCodeAt(0)));
  return g;
};
export const deciduous = (k) => k !== 'tanne' && k !== 'fels';
const V = 4,
  KEEP = [1, 0.75, 0.55, 0.4, 0.28, 0.18, 0.12, 0.075, 0.045],
  WM = WEIT, // Meter, die das Bild der Baumschatten abdeckt
  WP = Math.round((1024 * WM) / 460), // seine Bildpunkte je Seite
  M = new T.Matrix4(),
  FR = new T.Frustum(),
  SP = new T.Sphere();
// Blätter nach Zufallszahl sortieren: so genügt je Entfernung der vordere Teil, der Rest schrumpft unsichtbar weg
function prep(g) {
  const A = g.attributes.aP.array,
    n = g.userData.n,
    w = (q) => (A[q * 16 + 3] / 32767) * 8,
    o = [...Array(n).keys()].map((q) => {
      const v = w(q),
        k = Math.floor(v);
      return [q, k === K.leaf || k === SOFT ? 1 + (v - k) / 0.98 : v - k > 0.9797 ? 1.21 : 0];
    });
  o.sort((a, b) => a[1] - b[1]);
  const I = g.index.array;
  o.forEach(([q], i) => I.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], i * 6));
  g.userData.keep = KEEP.map((k) => {
    const i = o.findIndex((e) => e[1] > 1 + k);
    return (i < 0 ? n : i) * 6;
  });
  g.userData.n = 0;
  return g;
}
export class Nature {
  constructor(scene) {
    this.s = scene;
    this.born = new Map();
    this.g = {};
    this.vis = [];
    this.own = [];
    this.draw = {};
    this.cast = {};
    this.key = '';
    this.weg = []; // gefällt: [Baum, ab wann, wie lange], schrumpfen noch kurz weiter
    this.mats = [pieceMat({ decid: 0, leaf: 1 }), pieceMat({ decid: 1, leaf: 1 }), pieceMat({ decid: 1, leaf: 1, bloom: 1 })];
    for (const k in TREES) for (let v = 0; v < V; v++) this.g[k + v] = prep(treeG(k, v + 1).geometry());
    this.wald();
  }
  // Wald rundherum: dichter Saum mit Buchten, dahinter Baumgruppen auf den Hügeln. In Zellen, damit das Aussortieren billig bleibt.
  wald() {
    const r = rng(12),
      C = new Map();
    this.wood = [];
    for (const [r0, r1, st, s0, s1] of [
      [61.5, 112, 4.8, 1.12, 1.7],
      [112, 225, 9.4, 1.7, 2.6],
      [225, 400, 15.5, 2.5, 3.8],
    ].map(([a, b, ...l]) => [a + MEHR, b + MEHR, ...l]))
      for (let i = -r1; i < r1; i += st)
        for (let j = -r1; j < r1; j += st) {
          const x = i + r() * st * 0.9,
            z = j + r() * st * 0.9,
            R = hyp(x, z),
            q = r();
          if (R < r0 || R > r1) continue;
          const d = fbm(x * 0.017 + 9, z * 0.017, 3) + smooth(96 + MEHR, 66 + MEHR, R) * 0.09;
          if (d < 0.44 && q > 0.05) continue;
          let h;
          const e = noise(x * 0.03 + 50, z * 0.03),
            k = d < 0.46 && R < 112 + MEHR && q < 0.6 ? 'busch' : e + q * 0.25 > 0.72 ? 'tanne' : r.p(['eiche', 'eiche', 'eiche', 'obst', 'birke', e < 0.35 ? 'pappel' : 'eiche']),
            t = this.rec(k + r.i(V), x, (h = base(x, z)) - 0.15, z, r() * TAU, r.r(s0, s1) * (k === 'busch' ? 1.5 : k === 'obst' ? 1.35 : k === 'tanne' ? 0.95 : 1)),
            c = Math.floor((Math.atan2(x, z) / TAU + 0.5) * 24 * FACH) + '|' + Math.floor(Math.log2((R - MEHR) / 60) * 2.5);
          t.h = h; // Boden ohne Meer
          this.wood.push(t);
          C.has(c) ? C.get(c).push(t) : C.set(c, [t]);
        }
    this.cells = [...C.values()].map((l) => {
      const b = new T.Box3(),
        v = new T.Vector3();
      for (const t of l) b.expandByPoint(v.set(t.x - t.r, t.cy - t.r, t.z - t.r)).expandByPoint(v.set(t.x + t.r, t.cy + t.r, t.z + t.r));
      return { l, s: b.getBoundingSphere(new T.Sphere()) };
    });
    // Baumkronen von oben: rot = Laubbäume, grün = alle. Für Schatten am Waldboden, Herbstlaub, Farne und Pilze
    [this.wb, this.wc] = [0, 1].map(() => {
      const c = document.createElement('canvas');
      c.width = c.height = WP;
      return c;
    });
    const b = this.wb.getContext('2d');
    b.fillStyle = '#000';
    b.fillRect(0, 0, WP, WP);
    b.globalCompositeOperation = 'lighter';
    for (const t of this.wood) this.spot(b, t, 1.25);
    const w = (this.wt = new T.CanvasTexture(this.wc));
    w.flipY = w.generateMipmaps = false;
    w.minFilter = T.LinearFilter;
    w.colorSpace = T.NoColorSpace;
    U.uWald.value = w;
    this.floor();
  }
  // Wo jetzt Meer oder Strand ist, steht kein Wald
  coast() {
    if (this.snr === sea.nr) return;
    this.snr = sea.nr;
    let neu = false;
    for (const t of this.wood) {
      const d = seaAt(t.x, t.z),
        n = d > -9 - 3 * t.s;
      neu ||= n !== !!t.nass;
      t.nass = n;
      const y = (sea.on ? shore(t.h, t.x, t.z) : t.h) - 0.15;
      t.cy += y - t.y;
      t.y = y;
    }
    this.key = null;
    if (!neu) return;
    const b = this.wb.getContext('2d');
    b.globalCompositeOperation = 'source-over';
    b.fillStyle = '#000';
    b.fillRect(0, 0, WP, WP);
    b.globalCompositeOperation = 'lighter';
    for (const t of this.wood) if (!t.nass) this.spot(b, t, 1.25);
    this.fk = this.key = this.gemalt = null;
  }
  spot(b, t, k = 1, P = WP) {
    if (/^(fels|busch)/.test(t.k)) return;
    const s = P / WM,
      x = (t.x / WM + 0.5) * P,
      z = (t.z / WM + 0.5) * P,
      R = Math.max(1.5, 2.6 * t.s * s * k * (t.k.startsWith('obst') ? 0.75 : 1)),
      g = b.createRadialGradient(x, z, 0, x, z, R),
      d = +!t.k.startsWith('tanne');
    g.addColorStop(0, `rgb(${200 * d},200,0)`);
    g.addColorStop(0.5, `rgb(${130 * d},120,0)`);
    g.addColorStop(1, 'rgb(0,0,0)');
    b.fillStyle = g;
    b.fillRect(x - R, z - R, 2 * R, 2 * R);
  }
  floor() {
    if (STUFE) return this.flicken();
    const b = this.wc.getContext('2d');
    b.globalCompositeOperation = 'copy';
    b.drawImage(this.wb, 0, 0);
    b.globalCompositeOperation = 'lighter';
    for (const t of this.own) this.spot(b, t);
    this.wt.needsUpdate = true;
    // grobes Abbild zum Nachschlagen
    const n = 230;
    this.wk ??= Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('2d', { willReadFrequently: true });
    this.wk.drawImage(this.wc, 0, 0, n, n);
    const D = this.wk.getImageData(0, 0, n, n).data;
    this.wt.px = (x, z) => D[(((z / WM + 0.5) * n) | 0) * n * 4 + (((x / WM + 0.5) * n) | 0) * 4 + 1] / 255;
    this.wt.nr = (this.wt.nr || 0) + 1;
  }
  // Große Karten: nur dort neu malen, wo ein Baum dazukam oder verschwand. Das grobe Abbild malt sich selbst, so muss niemand
  // das große Bild von der Grafikkarte zurückholen. wt.feld sammelt den Bereich für sieve in plants.js
  flicken() {
    const n = WM / 2,
      neu = new Map(this.own.map((t) => [t.id, t])),
      gleich = (a, b) => b && a.k === b.k && a.x === b.x && a.z === b.z && a.s === b.s,
      alt = this.gemalt;
    let B = null;
    const dazu = (t) => {
      const R = Math.max(3, 2.6 * t.s) + 2;
      B = join(B, [t.x - R, t.z - R, t.x + R, t.z + R]);
    };
    if (alt) {
      for (const [k, t] of neu) gleich(t, alt.get(k)) || dazu(t);
      for (const [k, t] of alt) gleich(t, neu.get(k)) || dazu(t);
      if (!B) return;
    } else {
      B = [-WM / 2, -WM / 2, WM / 2, WM / 2];
      this.grob ??= [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('2d', { willReadFrequently: true }));
      const b = this.grob[0];
      b.globalCompositeOperation = 'source-over';
      b.fillStyle = '#000';
      b.fillRect(0, 0, n, n);
      b.globalCompositeOperation = 'lighter';
      for (const t of this.wood) if (!t.nass) this.spot(b, t, 1.25, n);
      this.px = new Uint8Array(n * n);
    }
    this.gemalt = neu;
    const nah = this.own.filter((t) => t.x > B[0] - 9 && t.x < B[2] + 9 && t.z > B[1] - 9 && t.z < B[3] + 9);
    for (const [c, von, P] of [
      [this.grob[1], this.grob[0].canvas, n],
      [this.wc.getContext('2d'), this.wb, WP],
    ]) {
      const q = (v) => clamp((v / WM + 0.5) * P, 0, P),
        x = Math.floor(q(B[0])),
        y = Math.floor(q(B[1])),
        w = Math.ceil(q(B[2])) - x,
        h = Math.ceil(q(B[3])) - y;
      if (w < 1 || h < 1) continue;
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      c.globalCompositeOperation = 'source-over';
      c.drawImage(von, 0, 0);
      c.globalCompositeOperation = 'lighter';
      for (const t of nah) this.spot(c, t, 1, P);
      c.restore();
      if (P !== n) continue;
      const D = c.getImageData(x, y, w, h).data;
      for (let j = 0, a = 1; j < h; j++) for (let i = 0; i < w; i++, a += 4) this.px[(y + j) * n + x + i] = D[a];
    }
    const { px, wt } = this;
    wt.px = (x, z) => px[(((z / WM + 0.5) * n) | 0) * n + (((x / WM + 0.5) * n) | 0)] / 255;
    wt.feld = join(wt.feld, B);
    wt.nr = (wt.nr || 0) + 1;
    wt.needsUpdate = true;
  }
  // Aus der Liste ist er schon, im Bild sackt er noch zusammen
  faellt(it, ab, T) {
    const o = this.own.find((t) => t.id === it.id);
    if (!o) return;
    this.weg.push([{ ...o, id: undefined }, ab, T]);
    this.own = this.own.filter((t) => t !== o);
    this.vis = this.vis.filter((t) => t.id !== it.id);
    this.until = Math.max(this.until || 0, ab + T + 0.1);
  }
  stehen() {
    this.weg = [];
    this.key = null;
  }
  rec(k, x, y, z, a, s) {
    const b = this.g[k].boundingSphere;
    return { k, x, y, z, a, s, cy: y + b.center.y * s, r: (b.radius + 0.3) * s };
  }
  inst(map, key, k, lv, n) {
    let m = map[key];
    if (m && m.instanceMatrix.count >= n) return m;
    if (m) {
      this.s.remove(m);
      m.dispose();
      m.geometry.dispose();
    }
    // eigene Geometrie-Hülle wegen drawRange, Daten gemeinsam
    const g = new T.BufferGeometry(),
      o = this.g[k],
      d = +deciduous(k.slice(0, -1)),
      cast = map === this.cast;
    for (const a in o.attributes) g.setAttribute(a, o.attributes[a]);
    g.setIndex(o.index);
    g.setDrawRange(0, o.userData.keep[lv]);
    m = map[key] = new T.InstancedMesh(g, this.mats[k.startsWith('obst') ? 2 : d], Math.max(16, Math.ceil(n * 1.6)));
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false;
    m.castShadow = cast;
    m.receiveShadow = !cast;
    if (cast) {
      m.layers.set(1); // Ebene 1 wird nur in die Schattenkarte gezeichnet
    }
    m.count = 0;
    this.s.add(m);
    return m;
  }
  put(m, i, t, e = 1) {
    const s = t.s * e,
      c = Math.cos(t.a) * s,
      q = Math.sin(t.a) * s,
      E = m.instanceMatrix.array,
      o = i * 16,
      // jeder Baum etwas anders gestreckt
      u = 0.93 + ((t.a * 13.7) % 1) * 0.14;
    E[o] = c * u;
    E[o + 10] = c;
    E[o + 2] = -q * u;
    E[o + 8] = q;
    E[o + 5] = s * (0.9 + ((t.a * 7.3) % 1) * 0.2);
    E[o + 12] = t.x;
    E[o + 13] = t.y;
    E[o + 14] = t.z;
    E[o + 15] = 1;
  }
  fill(map, L) {
    for (const k in map) map[k].count = 0;
    for (const key in L) {
      const [k, lv] = key.split('|'),
        l = L[key],
        m = this.inst(map, key, k, +lv, l.length);
      l.forEach((t, i) => this.put(m, i, t, (t.e ?? 1) * (map === this.cast ? 1 : t.f)));
      m.count = l.length;
      m.instanceMatrix.needsUpdate = true;
    }
    for (const k in map) map[k].visible = map[k].count > 0;
  }
  // zone: Umkreise aller Änderungen seit dem letzten Mal, null heißt alles prüfen
  sync(w, now, zone = null) {
    this.spaet = false;
    this.coast();
    // Große Karten: Bäume abseits der Änderungen behalten ihr Ergebnis, bei Tausenden wäre jedes Prüfen beim Ziehen zu spüren
    const alt = STUFE && zone && this.stand,
      stand = STUFE && new Map(),
      fern = (t) => zone.every((b) => t.x < b[0] - 20 || t.x > b[2] + 20 || t.z < b[1] - 20 || t.z > b[3] + 20);
    this.vis = [];
    this.own = [];
    for (const f of DECKER) f.vor?.();
    const fest = w.items.filter((b) => FOOT[b.t] || KLEIN[b.t] === 2);
    for (const t of [...w.items, ...w.virt.values()]) {
      if (t.t !== 'tree') continue;
      const a = alt && alt.get(t.id);
      if (a && a.x === t.x && a.z === t.z && a.s === t.s && a.k === t.k && a.seed === t.seed && fern(t)) {
        stand.set(t.id, a);
        if (!a.o) continue;
        this.own.push(a.o);
        this.vis.push(t);
        continue;
      }
      if (stand) stand.set(t.id, { x: t.x, z: t.z, s: t.s, k: t.k, seed: t.seed, o: null });
      const y = w.T.h(t.x, t.z);
      if (
        y < WL - (t.k === 'fels' ? 1.2 : 0.05) ||
        (!t.of && w.mauer(t.x, t.z)) ||
        (t.k !== 'fels' && fest.some((b) => b.id !== t.of && inside(b, t.x, t.z, 0.45))) ||
        w.pathNear(t.x, t.z, 0.25) ||
        deckt(t.x, t.z)
      )
        continue;
      if (!this.born.has(t.id)) this.born.set(t.id, now);
      const o = this.rec(t.k + (t.seed % V), t.x, y - 0.06, t.z, (t.seed % 628) / 100, t.s);
      o.id = t.id;
      this.own.push(o);
      this.vis.push(t);
      if (stand) stand.get(t.id).o = o;
    }
    for (const f of DECKER) f.nach?.();
    this.stand = stand;
    if (this.born.size > 2000 + this.own.length) for (const id of this.born.keys()) if (!w.get(id)) this.born.delete(id);
    const k = STUFE ? 0 : this.own.map((t) => [t.k, t.x, t.z, t.s].join()).join();
    if (STUFE) this.floor();
    else if ((this.spaet = k !== this.fk && w.hand && this.fk && performance.now() - this.ft < 300)); // beim Ziehen seltener, world.tick holt es nach
    else if (k !== this.fk) {
      this.ft = performance.now();
      this.fk = k;
      this.floor();
    }
    this.until = now + 1.2;
    this.tick(now);
  }
  tick(now) {
    if (now > this.until + 0.1) return;
    const L = {};
    for (const t of this.own) {
      const a = clamp((now - this.born.get(t.id)) / 0.8);
      t.e = a <= 0 ? 0.001 : Math.max(0.001, 1 + 2.2 * (a - 1) ** 3 + 1.2 * (a - 1) ** 2);
      if (this.licht && !this.imLicht(t)) continue;
      (L[t.k + '|5'] ??= []).push(t);
    }
    if (this.weg.length) {
      this.weg = this.weg.filter(([, ab, T]) => now < ab + T);
      for (const [t, ab, T] of this.weg) {
        const u = clamp((now - ab) / T);
        t.e = Math.max(0.001, (1 - u * u) * (1 + 0.1 * Math.sin(u * 9)));
        (L[t.k + '|5'] ??= []).push(t);
      }
    }
    this.fill(this.cast, L);
    this.key = '';
  }
  // Große Karten: nur Bäume in die Schattenkarte, die in ihr zu sehen sind. l = Sonne, nach jedem Schwenk rufen
  schein(l) {
    if (!STUFE) return;
    const c = l.shadow.camera;
    c.position.copy(l.position);
    c.lookAt(l.target.position);
    c.updateMatrixWorld();
    this.licht = { e: c.matrixWorld.elements.slice(), p: l.target.position.clone(), r: c.right };
    const L = {};
    for (const t of this.own) if (this.imLicht(t)) (L[t.k + '|5'] ??= []).push(t);
    this.fill(this.cast, L);
  }
  imLicht(t) {
    const { e, p, r } = this.licht,
      x = t.x - p.x,
      y = t.cy - p.y,
      z = t.z - p.z,
      m = r + t.r + 1;
    return Math.abs(x * e[0] + y * e[1] + z * e[2]) < m && Math.abs(x * e[4] + y * e[5] + z * e[6]) < m;
  }
  // Sichtbare Bäume nach Entfernung in Stufen einteilen; near = [Abstand mit vollem Laub, kleinster Anteil], wl = Spiegelhöhe oder null
  view(cam, near, wl) {
    const e = cam.matrixWorld.elements,
      p = cam.position,
      key = [p.x, p.y, p.z, e[8], e[9], e[10]].map((v) => v.toFixed(2)).join() + near + wl + cam.aspect;
    if (key === this.key) return;
    this.key = key;
    U.uEye.value.copy(p);
    U.uLeaf.value.set(...near);
    FR.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, M.copy(cam.matrixWorld).invert()));
    const L = {},
      far = [near[0] * (near[0] > 70 ? 0.45 : 0.24), near[1] * 0.13],
      // Blickabstand: Bäume dicht vor der Kamera ducken sich weg, sonst verdecken sie das Dorf
      D = clamp(p.y / Math.max(0.05, e[9]), 5, 110),
      see = (x, y, z, r) => {
        SP.center.set(x, y, z);
        SP.radius = r;
        if (FR.intersectsSphere(SP)) return true;
        if (wl === null) return false;
        for (const h of wl) {
          SP.center.y = 2 * h - y;
          if (FR.intersectsSphere(SP)) return true;
        }
        return false;
      },
      one = (t, n) => {
        if (t.nass) return;
        if (!see(t.x, t.cy, t.z, t.r)) return;
        const d = Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z),
          k = leafKeep(d, n);
        t.f = smooth(D * 0.1 + t.r * 0.5, D * 0.3 + t.r * 0.5, Math.hypot(t.x - p.x, t.cy - p.y, t.z - p.z));
        if (t.f < 0.02) return;
        let v = KEEP.length - 1;
        while (v && KEEP[v] < k) v--;
        (L[t.k + '|' + v] ??= []).push(t);
      };
    for (const t of this.own) one(t, near);
    for (const [t] of this.weg) one(t, near);
    for (const { l, s } of this.cells) if (see(s.center.x, s.center.y, s.center.z, s.radius)) for (const t of l) one(t, far);
    this.fill(this.draw, L);
  }
}
