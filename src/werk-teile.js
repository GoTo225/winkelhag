// Baukasten der Werkstätten: Balken, offene Hallen, Zäune, Böden, Ware. Alles in Metern im Rahmen des Baus, +z ist vorn
import { G, Frame, wallMap, roundMap, rectSides, boxMap, K, M } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp } from './util.js';
import * as P from './parts.js';
import { mini } from './props.js';
import { WL } from './shade.js';
import { base, style, flat, toPath, roof, cloth, paving, courses } from './build2.js';
const { PAL, IRON } = P;
export const ROPE = hex(0xbfa878),
  WASSER = hex(0x2f6f78),
  HELL = hex(0x8fbcc0),
  FRISCH = [hex(0xc9a066), hex(0xb98d54), hex(0xd2ae78)],
  RINDE = [hex(0x86705a), hex(0x74624f), hex(0x93806a), hex(0x847868)],
  STIRN = hex(0xd0ab74),
  ERDE = hex(0xb8aa8e);
// Gemeinsamer Anfang: Sockel, Aussehen, Rahmen mit der Vorderseite zum Weg. seite: gewünschte Vorderseite, wenn kein Weg da ist
export function anfang(it, ctx, nr, o, seite = 0) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, nr, ...a),
    st = style(it, R, o),
    near = toPath(it, ctx),
    s = near ? near.s : seite,
    y0 = flat(it, ctx),
    w = s % 2 ? it.d : it.w,
    d = s % 2 ? it.w : it.d,
    F = new Frame(it.x, y0, it.z, (it.rot || 0) + (s * Math.PI) / 2);
  base(g, F, w, d, ctx.ymin, y0, st.sc, R(2));
  aufgang(g, ctx, F, w, d, st, R(3));
  g.out.door = F.p(0, 0, d / 2 + 0.8);
  return { g, R, q: R(1), st, near, s, y0, w, d, F };
}
// Liegt der Hof höher als die Wiese davor: Stufen in der Mitte der Vorderseite
function aufgang(g, ctx, F, w, d, st, r) {
  const y = (x, z) => ((p) => ctx.h(p[0], p[2]) - F.y)(F.p(x, 0, z));
  let k = 0;
  const b = Math.min(1.7, w * 0.4);
  while (k < 9 && y(0, d / 2 + 0.15 + k * 0.32) < -0.18 * (k + 1)) k++;
  if (!k || y(0, d / 2 + 0.6) + F.y < WL) return;
  const m = wallMap(F, -b / 2, d / 2, b / 2, d / 2, 0);
  for (let i = k; i > 0; i--)
    for (let j = 0; j < 3; j++)
      g.brick(m, (b * j) / 3 + 0.006, (b * (j + 1)) / 3 - 0.006, y(0, d / 2 + i * 0.32) - 0.4, -0.18 * i + 0.06 - r() * 0.015, 0, i * 0.32 + 0.12 + r() * 0.03, P.stoneC(r, st.lt, 0.5));
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// Kantholz zwischen zwei Punkten der Welt
export function bar(g, a, b, w, col, h = w, k = M.wood) {
  const X = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    l = hyp(...X) || 1,
    s = hyp(X[0], X[2]),
    z = s < l * 0.05 ? [1, 0, 0] : [-X[2] / s, 0, X[0] / s],
    y = cross(z, X).map((v) => v / l),
    o = (e, i, j) => [0, 1, 2].map((n) => e[n] + (z[n] * i * w) / 2 + (y[n] * j * h) / 2),
    mk = g.mk;
  g.mk = k;
  g.hex8([o(a, -1, -1), o(b, -1, -1), o(b, 1, -1), o(a, 1, -1), o(a, -1, 1), o(b, -1, 1), o(b, 1, 1), o(a, 1, 1)], col);
  g.mk = mk;
}
// Quader mit Maserung
export function klotz(g, f, x, y, z, sx, sy, sz, col) {
  const mk = g.mk;
  g.mk = M.wood;
  g.box(f, x, y, z, sx, sy, sz, col);
  g.mk = mk;
}
// Gebogenes Kopfband vom Ständer zum Balken
export function buege(g, F, x, y, z, dx, dz, l, col, c = 0.11) {
  let p = null;
  for (let s = 0; s <= 3; s++) {
    const a = (s / 3) * (Math.PI / 2),
      u = 0.06 + (1 - Math.cos(a)) * l,
      e = F.p(x + dx * u, y - (1 - Math.sin(a)) * l * 1.2, z + dz * u);
    if (p) bar(g, p, e, c, col);
    p = e;
  }
}
// Ständer auf einem Stein. ri: Richtungen der Kopfbänder
export function staender(g, F, x, z, y1, st, q, ri = [], { c = 0.21, y = 0, l = 0.62, stein = true } = {}) {
  if (stein) {
    const mk = g.mk;
    g.mk = M.stone;
    g.box(F, x, y - 0.06, z, c + 0.2, 0.34, c + 0.2, P.stoneC(q, st.lt, 0.5));
    g.mk = mk;
  }
  klotz(g, F, x, y + (stein ? 0.26 : 0), z, c, y1 - y - (stein ? 0.26 : 0), c, vary(q, st.tc, 0.12));
  for (const [dx, dz] of ri) buege(g, F, x + (dx * c) / 2, y1 - 0.02, z + (dz * c) / 2, dx, dz, l, vary(q, st.tc, 0.12));
}
// Offene Halle: Ständer rundum, Balken, Dachstuhl und Dach. x läuft mit dem First.
// zu: je Seite 0 offen, 1 Bretter, 0.5 halbhohe Bretter, 2 Stein, 3 Brüstung aus Stein. y: Höhe des Bodens
export function halle(g, F, o) {
  const { L, D, H, st, R, y = 0, zu = [0, 0, 0, 0], p = 1.05, hip = 0, ov = 0.5, rk = st.rk, rc = st.rc, mat = 'holz', feld = 2.7, seed = 1, sag = 0.05, stein = !y, ohne = null } = o,
    q = R(60),
    nx = Math.max(1, Math.round(L / feld)),
    nz = Math.max(1, Math.round(D / 3)),
    X = (i) => lerp(-L / 2 + 0.13, L / 2 - 0.13, i / nx),
    Z = (j) => lerp(-D / 2 + 0.13, D / 2 - 0.13, j / nz),
    e = y + H,
    S = rectSides(F, L / 2, D / 2, y);
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++) {
      if (i && i < nx && j && j < nz) continue;
      if (ohne?.(X(i), Z(j))) continue;
      const ri = [];
      if (!j || j === nz) {
        if (i < nx) ri.push([1, 0]);
        if (i) ri.push([-1, 0]);
      }
      if (!i || i === nx) {
        if (j < nz) ri.push([0, 1]);
        if (j) ri.push([0, -1]);
      }
      staender(g, F, X(i), Z(j), e - 0.16, st, q, ri, { y, stein });
    }
  for (const s of [-1, 1]) {
    klotz(g, F, 0, e - 0.2, s * (D / 2 - 0.13), L + 0.24, 0.2, 0.2, vary(q, st.tc, 0.1));
    klotz(g, F, s * (L / 2 - 0.13), e - 0.18, 0, 0.19, 0.19, D + 0.2, vary(q, st.tc, 0.1));
  }
  S.forEach((m, s) => {
    const z = zu[s];
    if (!z) return;
    if (z >= 2) courses(g, m, m.L, 0, z === 2 ? H - 0.2 : 0.85, st.sc, R(61, s), { t: 0.3 });
    else P.boards(g, m, m.L, 0, z === 1 ? H - 0.15 : 1.05, [], st.wc, R(61, s));
    if (z === 0.5) g.hx(m, 0, m.L, 1.03, 1.13, -0.13, 0.09, vary(q, st.tc, 0.1));
  });
  const RF = roof(g, F, { L, D: D / 2, y: e, p, hip, ov, ox: 0.42, sag, kind: rk, col: rc, mat, pc: mat === 'holz' ? st.wc : st.pc, tc: st.tc, seed, style: st.bs, winr: 0, gw: hip !== 1, ...o.dach });
  // Dachstuhl von unten
  for (let i = 0; i <= nx; i++) {
    const x = clamp(X(i), -Math.max(RF.re, 0.1), Math.max(RF.re, 0.1)),
      in0 = i && i < nx;
    if (in0) klotz(g, F, X(i), e - 0.18, 0, 0.17, 0.19, D - 0.2, vary(q, st.tc, 0.1));
    if (!in0 && hip === 1) continue;
    for (const s of [-1, 1]) bar(g, F.p(X(i), e - 0.02, s * (D / 2 - 0.2)), F.p(x, RF.ridge - 0.42, s * 0.06), 0.11, vary(q, st.tc, 0.1));
    if (in0) klotz(g, F, X(i), e, 0, 0.14, Math.max(0.2, RF.ridge - e - 0.45), 0.14, vary(q, st.tc, 0.1));
  }
  return { ...RF, S, X, Z, nx, nz, top: RF.ridge };
}
// Belegte Stellen im Hof, damit nichts ineinander steckt
export function plaetze(w, d) {
  const l = [];
  return {
    l,
    // Rechteck sperren
    eck(x0, x1, z0, z1) {
      l.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]);
    },
    kreis(x, z, r) {
      l.push([x - r, x + r, z - r, z + r]);
    },
    frei(x, z, a, b = a) {
      return Math.abs(x) + a <= w / 2 && Math.abs(z) + b <= d / 2 && !l.some((e) => x + a > e[0] && x - a < e[1] && z + b > e[2] && z - b < e[3]);
    },
    // freie Stelle suchen und belegen. a, b: halbe Größe, B: Bereich [x0, x1, z0, z1]
    such(r, a, b = a, B = [-w / 2, w / 2, -d / 2, d / 2], n = 26) {
      for (let i = 0; i < n; i++) {
        const x = r.r(B[0] + a, B[1] - a),
          z = r.r(B[2] + b, B[3] - b);
        if (B[1] - B[0] < 2 * a || B[3] - B[2] < 2 * b) return null;
        if (this.frei(x, z, a, b)) {
          this.eck(x - a, x + a, z - b, z + b);
          return [x, z];
        }
      }
      return null;
    },
  };
}
// Wo auf dem Grundstück das Haus steht: nur dort kommt das Gerüst hin, der Hof bleibt frei
const HAUS = new Map();
export const hausplatz = (it, f, w, d) => it.id !== undefined && HAUS.set(it.id, { f: new Frame(f.x, 0, f.z, f.r), hw: w / 2, hd: d / 2 });
export const feld = (it, S) => {
  const o = HAUS.get(it.id);
  if (!o || Math.hypot(o.f.x - it.x, o.f.z - it.z) > Math.hypot(it.w, it.d) / 2) return {};
  o.f.y = S.f.y;
  return { ...o };
};
// Kleinkram auf freien Stellen: Liste aus [Halbmesser, (Rahmen, Zufall) => {}]
export function streu(g, F, pl, r, list, n, B) {
  for (let i = 0; i < n; i++) {
    const [a, fn] = list[i % list.length],
      p = pl.such(r, a, a, B);
    if (p) fn(F.sub(p[0], 0.03, p[1], r.r(-0.5, 0.5) + (r.i(4) * Math.PI) / 2), r);
  }
}
export const kram = {
  sack: (g) => [0.32, (f, r) => mini.sack(g, f, r)],
  saecke: (g) => [
    0.62,
    (f, r) => {
      for (const [x, z, y] of [[-0.3, 0, 0], [0.28, 0.08, 0], [0, -0.4, 0], [0, -0.1, 0.42]]) mini.sack(g, f.sub(x, y, z, r() * 6), r);
    },
  ],
  fass: (g) => [0.36, (f, r) => mini.barrel(g, f, r)],
  kiste: (g) => [0.4, (f, r) => mini.crate(g, f, r)],
  topf: (g) => [0.3, (f, r) => mini.pot(g, f, r)],
  holz: (g) => [0.9, (f, r) => mini.logs(g, f, r)],
  bank: (g) => [0.8, (f, r) => mini.bench(g, f, r)],
};
// Boden des Hofs: Erde mit Halmen und Trittsteinen, Pflaster oder Bohlen
export function boden(g, F, x0, x1, z0, z1, art, st, r) {
  if (x1 - x0 < 0.2 || z1 - z0 < 0.2) return;
  if (art === 'stein') return paving(g, F, x0, x1, z0, z1, 0.05, mixc(st.lt, hex(0xa39274), 0.45), r, 0.6);
  if (art === 'bohlen') {
    const mk = g.mk;
    g.mk = M.wood;
    const n = Math.max(1, Math.round((z1 - z0) / 0.3));
    for (let i = 0; i < n; i++) {
      const a = lerp(z0, z1, i / n) + 0.008,
        b = lerp(z0, z1, (i + 1) / n) - 0.008,
        x = lerp(x0, x1, r.r(0.3, 0.7)),
        y = r() * 0.015;
      for (const [p, q] of [[x0, x - 0.006], [x + 0.006, x1]]) g.box(F, (p + q) / 2, 0.02, (a + b) / 2, q - p, 0.05 + y, b - a, vary(r, st.wc, 0.16));
    }
    g.mk = mk;
    return;
  }
  const c = art === 'dunkel' ? hex(0x3b2f26) : ERDE,
    up = [0, 1, 0],
    n = Math.max(1, Math.round((x1 - x0) / 0.9)),
    k = Math.max(1, Math.round((z1 - z0) / 0.9));
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      const X = (a) => lerp(x0, x1, a / n),
        Z = (a) => lerp(z0, z1, a / k);
      g.quad(F.p(X(i), 0.045, Z(j)), F.p(X(i + 1), 0.045, Z(j)), F.p(X(i + 1), 0.045, Z(j + 1)), F.p(X(i), 0.045, Z(j + 1)), vary(r, c, 0.07), 0, null, null, up);
    }
  const m = Math.min(90, (x1 - x0) * (z1 - z0) * 1.6);
  for (let i = 0; i < m; i++) {
    const x = r.r(x0 + 0.2, x1 - 0.2),
      z = r.r(z0 + 0.2, z1 - 0.2),
      a = r() * TAU,
      l = r.r(0.08, 0.26);
    if (i % 4)
      g.quad(F.p(x, 0.055, z), F.p(x + Math.sin(a) * l, 0.056, z + Math.cos(a) * l), F.p(x + Math.sin(a + 0.15) * l, 0.056, z + Math.cos(a + 0.15) * l), F.p(x + 0.02, 0.055, z + 0.02), vary(r, art === 'dunkel' ? hex(0x5b4632) : hex(0xb79a5e), 0.2), 0, null, null, up);
    else {
      const p = [];
      for (let e = 0; e < 4; e++) p.push(F.p(x + Math.sin(a + e * 1.57) * l * r.r(0.7, 1.2), 0.058, z + Math.cos(a + e * 1.57) * l * r.r(0.7, 1.2)));
      g.quad(...p, vary(r, mixc(c, st.lt, 0.5), 0.14), 0, null, null, up);
    }
  }
}
// Einfriedung: 0 keine, 1 Staketen, 2 Mauer, 3 Flechtzaun, 4 Querlatten
export function zaun(g, m, u0, u1, art, st, r) {
  const L = u1 - u0;
  if (!art || L < 0.5) return;
  if (art === 2) {
    courses(g, { ...m, at: (u, v, o) => m.at(u0 + u, v, o - 0.04) }, L, 0, 0.7, st.sc, r, { t: 0.26 });
    const n = Math.max(1, Math.round(L / 0.6)),
      mk = g.mk;
    g.mk = M.stone;
    for (let i = 0; i < n; i++) g.hx(m, u0 + (L * i) / n + 0.006, u0 + (L * (i + 1)) / n - 0.006, 0.7, 0.8 + r() * 0.03, -0.36, 0.02, P.stoneC(r, st.lt, 0.5));
    g.mk = mk;
    return;
  }
  const mk = g.mk,
    n = Math.max(1, Math.round(L / (art === 3 ? 0.55 : 1.5)));
  g.mk = M.wood;
  for (let i = 0; i <= n; i++) {
    const u = lerp(u0 + 0.06, u1 - 0.06, i / n);
    g.hx(m, u - 0.055, u + 0.055, -0.05, (art === 3 ? 0.86 : 1.05) + r() * 0.08, -0.17, -0.06, vary(r, st.tc, 0.15));
  }
  if (art === 3)
    for (let k = 0; k < 6; k++)
      for (let i = 0; i < n; i++) {
        const a = lerp(u0 + 0.06, u1 - 0.06, i / n),
          b = lerp(u0 + 0.06, u1 - 0.06, (i + 1) / n),
          s = (i + k) % 2 ? 0.045 : -0.045,
          v = 0.08 + k * 0.125;
        g.hx(m, a - 0.02, b + 0.02, v, v + 0.1, -0.135 + s, -0.095 + s, vary(r, RINDE[(i + k) % 4], 0.16));
      }
  else {
    for (const v of art === 1 ? [0.28, 0.78] : [0.3, 0.6, 0.9]) g.beam(m, u0, v + r.r(-0.02, 0.02), u1, v + r.r(-0.02, 0.02), 0.085, -0.09, -0.045, vary(r, st.tc, 0.12));
    if (art === 1) {
      const k = Math.round(L / 0.19);
      for (let i = 0; i < k; i++) {
        const u = u0 + ((i + 0.5) * L) / k;
        g.hq(m, u - 0.055, u + 0.055, u - 0.05, u + 0.05, 0.06, 0.95 + r() * 0.12, -0.045, -0.015, vary(r, st.wc, 0.16));
      }
    }
  }
  g.mk = mk;
}
// Stamm mit Rinde und hellen Schnittflächen
export function stamm(g, a, b, R, r, n = 8, c = null) {
  g.tube(a, b, R, vary(r, c || r.p(RINDE), 0.14), n);
  const l = hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1,
    d = [0, 1, 2].map((i) => (b[i] - a[i]) / l),
    X = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : ((h) => [-d[2] / h, 0, d[0] / h])(hyp(d[0], d[2])),
    Y = cross(d, X),
    h = vary(r, STIRN, 0.12);
  for (const [e, s] of [[a, -1], [b, 1]])
    for (const [k, o, t] of [[0.93, 0.004, 1], [0.5, 0.01, 0.84]]) {
      const p = [];
      for (let i = 0; i < 8; i++) p.push([0, 1, 2].map((j) => e[j] + d[j] * s * o + (X[j] * Math.cos((i * TAU) / 8) + Y[j] * Math.sin((i * TAU) / 8)) * R * k));
      const q = h.map((v) => v * t),
        N = d.map((v) => v * s);
      g.quad(p[0], p[1], p[2], p[3], q, 0, null, 0.3, N);
      g.quad(p[0], p[3], p[4], p[7], q, 0, null, 0.3, N);
      g.quad(p[4], p[5], p[6], p[7], q, 0, null, 0.3, N);
    }
}
// Stapel Stämme zwischen Pflöcken, Länge entlang x
export function stammlager(g, f, L, B, r, reihen = 3) {
  const R0 = 0.24,
    n = Math.max(2, Math.floor(B / (R0 * 2.05)));
  for (const x of [-L * 0.32, L * 0.32]) {
    klotz(g, f, x, 0, 0, 0.16, 0.13, B + 0.25, vary(r, PAL.timber[1], 0.12));
    for (const s of [-1, 1]) klotz(g, f, x, 0, s * (B / 2 + 0.06), 0.12, 0.75 + reihen * 0.17, 0.1, vary(r, PAL.timber[2], 0.12));
  }
  for (let j = 0; j < reihen; j++)
    for (let i = 0; i < n - j; i++) {
      const z = (i - (n - 1 - j) / 2) * R0 * 2.05,
        y = 0.13 + R0 + j * R0 * 1.76,
        k = L * r.r(0.46, 0.52),
        x = r.r(-0.12, 0.12),
        R = R0 * r.r(0.86, 1);
      stamm(g, f.p(x - k, y, z), f.p(x + k, y + r.r(-0.02, 0.02), z), R, r, 7);
    }
}
// Bretterstapel mit Leisten dazwischen, Länge entlang x
export function bretter(g, f, L, B, H, r, decke = false) {
  const mk = g.mk,
    n = Math.max(2, Math.round(B / 0.27)),
    k = Math.max(1, Math.round(H / 0.12)),
    c = r.p(FRISCH);
  g.mk = M.wood;
  for (const x of [-L * 0.36, L * 0.36]) g.box(f, x, 0, 0, 0.14, 0.14, B, vary(r, PAL.timber[1], 0.12));
  let l = L;
  for (let j = 0; j < k; j++) {
    const y = 0.14 + j * 0.115;
    if (j && j % 5 === 0) l *= r.r(0.84, 1);
    for (let i = 0; i < n; i++) {
      if (j === k - 1 && r.is(0.3)) continue;
      const x = r.r(-0.05, 0.05);
      g.box(f, x, y, (i - (n - 1) / 2) * (B / n), l * r.r(0.96, 1.02), 0.055, B / n - 0.025, vary(r, mixc(c, PAL.wood[3], j < k * 0.3 ? 0.35 : 0), 0.15));
    }
    if (j < k - 1) for (const x of [-l * 0.36, l * 0.36]) g.box(f, x, y + 0.055, 0, 0.06, 0.06, B * 0.96, vary(r, PAL.wood[1], 0.15));
  }
  if (decke) for (const s of [-1, 1]) g.hex8([[-L * 0.55, 0.2, 0], [L * 0.55, 0.2, 0], [L * 0.55, 0.02, s], [-L * 0.55, 0.02, s], [-L * 0.55, 0.26, 0], [L * 0.55, 0.26, 0], [L * 0.55, 0.08, s], [-L * 0.55, 0.08, s]].map(([x, y, z]) => f.p(x, 0.14 + k * 0.115 + y, z * (B / 2 + 0.15))), vary(r, PAL.schindel[1], 0.12));
  g.mk = mk;
}
// Offener Bottich aus Dauben mit Flüssigkeit
export function bottich(g, f, R, H, r, saft, c = PAL.wood[r.i(3)], { n = Math.max(10, Math.round(R * 16)), voll = 0.86, fuss = true } = {}) {
  const m = { at: (u, v, o) => f.p(Math.sin(u) * (R * (1 + (v / H) * 0.09) + o), v, Math.cos(u) * (R * (1 + (v / H) * 0.09) + o)) },
    mk = g.mk;
  g.mk = M.wood;
  for (let i = 0; i < n; i++) g.hq(m, (i / n) * TAU + 0.012, ((i + 1) / n) * TAU - 0.012, (i / n) * TAU + 0.012, ((i + 1) / n) * TAU - 0.012, 0, H + r() * 0.025, -0.07, 0.012, vary(r, c, 0.15));
  g.mk = mk;
  for (const v of H > 0.7 ? [0.12, 0.5, 0.86] : [0.2, 0.78]) {
    const a = R * (1 + v * 0.09) + 0.02;
    g.cyl(f, 0, H * v, 0, a, a + 0.004, 0.055, n, IRON, 0, false);
  }
  if (saft) {
    const y = H * voll;
    g.cyl(f, 0, y - 0.03, 0, R - 0.03, R * 1.06 - 0.05, 0.03, n, saft);
    // heller Glanz und Kringel vom Rühren
    for (let i = 0; i < 3; i++) {
      const a = r() * TAU,
        b = R * r.r(0.3, 0.75),
        l = r.r(0.5, 1.1);
      for (let k = 0; k < 3; k++) {
        const p = (t, o) => f.p(Math.sin(a + t) * (b + o), y + 0.006, Math.cos(a + t) * (b + o));
        g.quad(p((k * l) / 3, 0), p(((k + 1) * l) / 3, 0), p(((k + 1) * l) / 3, 0.035), p((k * l) / 3, 0.035), mixc(saft, [1, 1, 1], 0.28), 0, null, 0.3, [0, 1, 0]);
      }
    }
  }
}
// Gefäße: Halbmesser und Höhe je Ring, Größe 1
const FORM = {
  krug: [[0.26, 0], [0.4, 0.28], [0.41, 0.5], [0.23, 0.8], [0.27, 1]],
  topf: [[0.28, 0], [0.46, 0.3], [0.46, 0.55], [0.38, 0.72], [0.42, 0.8]],
  schale: [[0.18, 0], [0.42, 0.2], [0.52, 0.36]],
  vase: [[0.2, 0], [0.34, 0.45], [0.36, 0.7], [0.14, 1], [0.2, 1.15]],
  amphore: [[0.12, 0], [0.36, 0.5], [0.4, 0.85], [0.16, 1.15], [0.2, 1.35]],
  becher: [[0.2, 0], [0.24, 0.5]],
};
export const TON = [hex(0xb86b42), hex(0xa8573a), hex(0xc98a5c), hex(0x8f4a34), hex(0xd2a679)],
  GLASUR = [hex(0x2f6d8f), hex(0x3f7a5c), hex(0xd9a233), hex(0x7a4a34), hex(0xe5dcc4), hex(0x2f7d86)];
export function gefaess(g, f, x, y, z, s, r, { k = r.p(['krug', 'topf', 'vase', 'krug', 'topf', 'schale']), c = r.is(0.7) ? r.p(TON) : r.p(GLASUR), n = s > 0.5 ? 8 : 6 } = {}) {
  const F = FORM[k],
    c1 = vary(r, c, 0.12),
    c2 = r.is(0.4) ? vary(r, r.p(GLASUR), 0.1) : c1,
    b = F.length - 1;
  for (let i = 0; i < b; i++) g.cyl(f, x, y + F[i][1] * s, z, F[i][0] * s, F[i + 1][0] * s, (F[i + 1][1] - F[i][1]) * s, n, i >= b - 2 && b > 2 ? c2 : c1, 0, false);
  const [R, h] = [F[b][0] * s * 0.86, y + F[b][1] * s - 0.03 * s],
    p = (i) => f.p(x + Math.sin((i * TAU) / 6) * R, h, z + Math.cos((i * TAU) / 6) * R);
  for (const i of [0, 3]) g.quad(p(i), p(i + 1), p(i + 2), p(i + 3), c1.map((v) => v * 0.3), 0, null, 0.3, [0, 1, 0]);
  if ((k === 'krug' || k === 'amphore') && s > 0.3)
    for (const e of k === 'krug' ? [1] : [1, -1]) {
      const [t, u] = k === 'krug' ? [0.95, 0.45] : [1.25, 0.8];
      g.tube(f.p(x + e * 0.24 * s, y + t * s, z), f.p(x + e * 0.5 * s, y + (t - 0.12) * s, z), 0.04 * s, c1, 4);
      g.tube(f.p(x + e * 0.5 * s, y + (t - 0.12) * s, z), f.p(x + e * 0.4 * s, y + u * s, z), 0.04 * s, c1, 4);
    }
}
// Regal voller Gefäße an einer Wand
export function regal(g, m, u0, u1, H, r, st, { fach = 3, tief = 0.42, roh = false } = {}) {
  const mk = g.mk,
    L = u1 - u0,
    n = Math.max(1, Math.round(L / 1.3));
  g.mk = M.wood;
  for (let i = 0; i <= n; i++) {
    const u = lerp(u0 + 0.04, u1 - 0.04, i / n);
    g.hx(m, u - 0.035, u + 0.035, 0.03, H, 0.02, tief, vary(r, st.tc, 0.12));
  }
  const y = [...Array(fach)].map((_, i) => lerp(0.32, H - 0.42, fach > 1 ? i / (fach - 1) : 0.5));
  for (const v of [...y, H - 0.03]) g.hx(m, u0, u1, v - 0.045, v, 0.01, tief + 0.02, vary(r, st.wc, 0.14));
  g.mk = mk;
  const p0 = m.at(0, 0, 0),
    p1 = m.at(0, 0, 1),
    rot = Math.atan2(p1[0] - p0[0], p1[2] - p0[2]);
  y.forEach((v, j) => {
    const k = r.p(['krug', 'topf', 'schale', 'vase', null, null]),
      c = roh ? hex(0xb9a58a) : r.is(0.4) ? r.p(TON) : null,
      frei = (y[j + 1] ?? H) - v - 0.1;
    for (let u = u0 + 0.2; u < u1 - 0.14; ) {
      const s = Math.min(frei / 1.1, r.r(0.3, 0.44)),
        a = m.at(u, v, tief * 0.52);
      if (r.is(0.9)) gefaess(g, new Frame(a[0], a[1], a[2], rot + r.r(-0.6, 0.6)), 0, 0, 0, s, r, { ...(k ? { k } : {}), ...(c ? { c } : {}) });
      u += s * r.r(0.95, 1.25);
    }
  });
}
// Stoffbahn von der Kante a nach b hängend, unten frei. farbe(i, j) je Feld
export function bahn(g, a, b, len, farbe, r, { nu = 3, frei = 0.85, bausch = 0.1, saum = null } = {}) {
  const nv = Math.max(3, Math.round(len / 0.42)),
    d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    l = hyp(d[0], d[2]) || 1,
    n = [-d[2] / l, d[0] / l],
    ph = r() * 6,
    c = typeof farbe === 'function' ? farbe : () => farbe;
  cloth(
    g,
    (u, v) => {
      const o = bausch * Math.sin(u * 5 + ph) * v,
        s = 1 - 0.06 * v;
      return [a[0] + d[0] * (0.5 + (u - 0.5) * s) + n[0] * o, a[1] + d[1] * u - v * len, a[2] + d[2] * (0.5 + (u - 0.5) * s) + n[1] * o];
    },
    nu,
    nv,
    (i, j) => (saum && (j === nv - 1 || j === nv - 3) ? saum : c(i, j / nv)),
    [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    (u, v) => v * frei,
  );
}
// Bewegtes Teil als fertige Form: liegt um seine Achse, darf also unter null reichen
export const dreh = (w) => {
  const o = w.geometry();
  o.userData.tief = -99;
  return o;
};
// Fell im Umriss: Hals oben, vier Beine. at(u, v) mit u, v von 0 bis 1
const UMRISS = [0.34, 0.5, 0.98, 0.7, 0.64, 0.7, 1, 0.55, 0.16];
export const FELL = [hex(0x8a5a34), hex(0x6b4228), hex(0xb98a5a), hex(0xd8c4a0), hex(0x4a3226), hex(0xa8673a), hex(0xe6dac2)];
export function fell(g, at, r, { anker = null, frei = 0, c = r.p(FELL) } = {}) {
  const n = UMRISS.length - 1,
    fl = r.is(0.4) ? r.p([hex(0xe6dac2), hex(0x4a3226)]) : null,
    P1 = (u, v) => {
      const k = v * n,
        i = Math.min(n - 1, Math.floor(k)),
        w = lerp(UMRISS[i], UMRISS[i + 1], k - i);
      return at(0.5 + (u - 0.5) * w, v);
    };
  cloth(g, P1, 4, n, (i, j) => vary(r, fl && r.is(0.3) ? fl : i === 1 || i === 2 ? c : mixc(c, hex(0xd8c4a0), 0.16), 0.07), anker || at(0.5, 0), (u, v) => v * frei);
}
// Fell in einen Rahmen gespannt
export function fellrahmen(g, f, w, h, r) {
  const c = PAL.timber[r.i(5)],
    k = (x, y) => f.p(x, y, -y * 0.2);
  for (const s of [-1, 1]) {
    bar(g, k(s * w * 0.5, 0), k(s * w * 0.47, h + 0.15), 0.075, vary(r, c, 0.12));
    bar(g, k(-w * 0.58, s > 0 ? h : 0.32), k(w * 0.58, s > 0 ? h + 0.03 : 0.3), 0.07, vary(r, c, 0.12));
    bar(g, f.p(s * w * 0.48, h * 0.8, -h * 0.17), f.p(s * w * 0.42, 0, -h * 0.55), 0.055, vary(r, c, 0.12));
  }
  const at = (u, v) => ((p) => f.p(p[0], p[1], -p[1] * 0.2 + 0.03))([(u - 0.5) * w * 0.86, h - 0.12 - v * (h - 0.52)]);
  fell(g, at, r);
  for (const v of [0.12, 0.28, 0.5, 0.72, 0.86])
    for (const s of [0, 1]) {
      const i = Math.min(7, Math.floor(v * 8)),
        W = lerp(UMRISS[i], UMRISS[i + 1], v * 8 - i);
      g.tube(at(0.5 + (s - 0.5) * W, v), k((s ? 1 : -1) * w * 0.485, h - 0.12 - v * (h - 0.52) + (v < 0.5 ? 0.06 : -0.06)), 0.009, ROPE, 3);
    }
}
export function leiter(g, a, b, r, w = 0.36) {
  const X = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    h = hyp(X[0], X[2]) || 1,
    z = [(-X[2] / h) * w * 0.5, 0, (X[0] / h) * w * 0.5],
    q = (t, s) => [0, 1, 2].map((i) => a[i] + X[i] * t + z[i] * s),
    n = Math.round(hyp(...X) / 0.32);
  for (const s of [-1, 1]) bar(g, q(0, s), q(1, s), 0.06, vary(r, PAL.wood[0], 0.12));
  for (let i = 1; i < n; i++) g.tube(q(i / n, -1), q(i / n, 1), 0.02, PAL.wood[2], 4);
}
// Werkbank, Blick nach +z
export function werkbank(g, f, L, r, st) {
  klotz(g, f, 0, 0.76, 0, L, 0.1, 0.62, vary(r, st.wc, 0.1));
  for (const x of [-L / 2 + 0.14, L / 2 - 0.14]) for (const z of [-0.22, 0.22]) klotz(g, f, x, 0, z, 0.1, 0.77, 0.1, vary(r, st.tc, 0.12));
  klotz(g, f, 0, 0.2, 0, L - 0.2, 0.05, 0.46, vary(r, st.wc, 0.12));
  // Schraubstock, Hobel, Späne
  klotz(g, f, -L / 2 + 0.26, 0.6, 0.36, 0.3, 0.24, 0.07, vary(r, st.tc, 0.1));
  g.tube(f.p(-L / 2 + 0.26, 0.7, 0.3), f.p(-L / 2 + 0.26, 0.7, 0.56), 0.025, IRON, 5);
  klotz(g, f, 0.1, 0.86, 0.05, 0.34, 0.09, 0.09, vary(r, PAL.wood[0], 0.1));
  g.tube(f.p(0.18, 0.93, 0.05), f.p(0.2, 1.05, 0.05), 0.025, PAL.wood[1], 4);
  bar(g, f.p(L * 0.2, 0.89, -0.16), f.p(L * 0.46, 0.89, -0.05), 0.05, vary(r, FRISCH[2], 0.1), 0.05);
  for (let i = 0; i < 12; i++) g.leaf(f.p(r.r(-L / 2, L / 2), 0.05 + (i % 3 ? 0 : 0.82), r.r(-0.25, 0.6)), r.r(0.08, 0.15), [0, 1, 0], vary(r, FRISCH[2], 0.12), K.solid);
}
// Haufen aus Krümeln: Erde, Lehm, Späne, Rinde, Kohle
export function haufen(g, f, R, H, c, r, n = 40, s = 0.16) {
  g.cyl(f, 0, 0, 0, R * 0.92, R * 0.35, H * 0.62, 9, c.map((v) => v * 0.8));
  g.cyl(f, 0, H * 0.6, 0, R * 0.36, R * 0.05, H * 0.34, 7, c.map((v) => v * 0.9), 0, false);
  const m = M.stone,
    mk = g.mk;
  g.mk = m;
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      t = Math.sqrt(r()),
      e = f.sub(Math.sin(a) * R * t, H * (1 - t) * 0.92, Math.cos(a) * R * t, r() * 6),
      k = s * r.r(0.6, 1.3);
    g.box(e, 0, -k * 0.3, 0, k, k * r.r(0.4, 0.8), k * r.r(0.6, 1.1), vary(r, c, 0.2));
  }
  g.mk = mk;
}
export { boxMap, roundMap };
