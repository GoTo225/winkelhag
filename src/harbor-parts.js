// Bauteile für den Hafen: Poller, Kran, Netze, Fischstand, Treppen, Spanten. Jedes Teil bekommt Bauplan g, Rahmen f und Zufall r
import { G, Frame, boxMap, wallMap, K, M } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp, smooth } from './util.js';
import * as P from './parts.js';
import { mini } from './props.js';
import { cloth, net, pot, netWall } from './build2.js';
import { U } from './shade.js';
import { MASS, stueck } from './ware.js';
export { cloth, net, pot, netWall };
const { PAL, IRON, GOLD } = P;
export const ROPE = hex(0xbfa878),
  TEER = hex(0x3a322b),
  TANG = [hex(0x4c5a36), hex(0x5a6040), hex(0x3f4c38)],
  FISCH = hex(0xaebcc4),
  LEIN = hex(0xeee6d2),
  STREIF = [hex(0xc23b2e), hex(0x2f6d8f), hex(0xd9a233), hex(0x55803a), hex(0x2f7d86), hex(0xb5532f)];
export const holz = (g, f) => {
  const k = g.mk;
  g.mk = M.wood;
  f();
  g.mk = k;
};
export const steinig = (g, f) => {
  const k = g.mk;
  g.mk = M.stone;
  f();
  g.mk = k;
};
// Balken zwischen zwei Punkten, rechteckig
export function bar(g, a, b, w, h, col) {
  const X = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    l = hyp(...X) || 1,
    q = hyp(X[0], X[2]),
    z = q / l < 0.08 ? [1, 0, 0] : [-X[2] / q, 0, X[0] / q],
    y = [(z[1] * X[2] - z[2] * X[1]) / l, (z[2] * X[0] - z[0] * X[2]) / l, (z[0] * X[1] - z[1] * X[0]) / l],
    o = (e, i, j) => [0, 1, 2].map((k) => e[k] + (z[k] * i * w) / 2 + (y[k] * j * h) / 2);
  g.hex8([o(a, -1, -1), o(b, -1, -1), o(b, 1, -1), o(a, 1, -1), o(a, -1, 1), o(b, -1, 1), o(b, 1, 1), o(a, 1, 1)], col);
}
// Durchhängendes Seil
export function seil(g, a, b, hang, r = 0.022, n = 5, col = ROPE) {
  let p = a;
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(Math.PI * t) * hang, lerp(a[2], b[2], t)];
    g.tube(p, q, r, col, 4);
    p = q;
  }
}
// Aufgerolltes Tau
export function rolle(g, f, r, R = 0.24) {
  const c = vary(r, ROPE, 0.12),
    n = 2 + r.i(2);
  for (let j = 0; j < n; j++) g.arc({ at: (u, v, o) => f.p(u, j * 0.055 + o, v) }, 0, 0, R - 0.1, R - r() * 0.02, 0, TAU, 9, 0, 0.055, vary(r, c, 0.08));
}
// Poller: Stein, Holz oder Eisen, oft mit Tau
export function poller(g, f, r, art = r.i(3)) {
  if (art === 0) {
    steinig(g, () => {
      const c = P.stoneC(r, PAL.stone[1], 0.5);
      g.cyl(f, 0, -0.05, 0, 0.19, 0.15, 0.42, 8, c);
      g.cyl(f, 0, 0.36, 0, 0.2, 0.17, 0.13, 8, c);
    });
  } else if (art === 1)
    holz(g, () => {
      g.cyl(f, 0, -0.1, 0, 0.17, 0.15, 0.62, 8, vary(r, PAL.timber[2], 0.12));
      g.box(f, 0, 0.3, 0, 0.62, 0.09, 0.09, vary(r, PAL.timber[0], 0.1));
    });
  else {
    g.cyl(f, 0, -0.05, 0, 0.13, 0.11, 0.36, 8, IRON);
    g.cyl(f, 0, 0.29, 0, 0.19, 0.17, 0.09, 8, IRON);
  }
  if (r.is(0.55)) {
    g.arc({ at: (u, v, o) => f.p(u, 0.1 + o, v) }, 0, 0, 0.17, 0.23, 0, TAU, 9, 0, 0.12, vary(r, ROPE, 0.1));
    if (r.is(0.6)) rolle(g, f.sub(0.5, 0, 0.05), r);
  }
}
// Laterne auf Pfosten; out: Richtung, in die der Arm zeigt
export function laterne(g, f, r, h = 2.35, art = 0) {
  if (art) {
    // gusseisern, wie an feinen Uferstraßen
    g.cyl(f, 0, 0, 0, 0.13, 0.08, 0.3, 8, IRON);
    g.cyl(f, 0, 0.3, 0, 0.05, 0.035, h - 0.3, 6, IRON);
    const e = f.sub(0, h, 0);
    g.cyl(e, 0, -0.02, 0, 0.05, 0.14, 0.06, 6, IRON);
    g.cyl(e, 0, 0.04, 0, 0.1, 0.15, 0.27, 6, hex(0xffc868), K.glow);
    g.cyl(e, 0, 0.31, 0, 0.19, 0.03, 0.15, 6, IRON);
    g.sphere(e.p(0, 0.5, 0), 0.035, 0.05, 0.035, IRON, 0, 5, 4);
    const p = e.p(0, 0.15, 0);
    g.out.lamps.push([p[0], p[2], 4, p[1]]);
  } else {
    holz(g, () => {
      g.box(f, 0, -0.1, 0, 0.13, h + 0.1, 0.13, vary(r, PAL.timber[1], 0.1));
      bar(g, f.p(0, h - 0.55, 0), f.p(0, h - 0.12, 0.32), 0.07, 0.07, PAL.timber[1]);
      g.box(f, 0, h - 0.12, 0.14, 0.09, 0.09, 0.56, PAL.timber[1]);
    });
    P.lantern(g, { at: (u, v, o) => f.p(u, v, o) }, 0, h - 0.5, r);
  }
}
// Leiter an einer Wand, f liegt auf der Oberkante, +z zeigt vom Bau weg
export function leiter(g, f, up, tief, r) {
  holz(g, () => {
    for (const x of [-0.22, 0.22]) bar(g, f.p(x, up, 0.02), f.p(x, -tief, 0.08), 0.07, 0.07, vary(r, PAL.timber[1], 0.1));
    for (let y = up - 0.15; y > -tief; y -= 0.28) bar(g, f.p(-0.24, y, 0.05), f.p(0.24, y, 0.05), 0.05, 0.05, vary(r, PAL.wood[0], 0.12));
  });
}
// Fische
export const fisch = (g, p, r, s = 1, a = r() * TAU) => {
  const c = vary(r, r.is(0.25) ? hex(0xc98f7a) : FISCH, 0.16),
    f = new Frame(p[0], p[1], p[2], a),
    q = (u, v, w) => f.p(u * s, v * s, w * s);
  g.sphere(p, 0.055 * s + Math.abs(Math.cos(a)) * 0.1 * s, 0.04 * s, 0.055 * s + Math.abs(Math.sin(a)) * 0.1 * s, c, 0, 6, 4);
  g.quad(q(-0.11, 0.005, 0), q(-0.21, 0.01, 0.07), q(-0.18, 0.012, 0), q(-0.21, 0.01, -0.07), c.map((v) => v * 0.8), 0, null, null, [0, 1, 0]);
};
// Korb, voll mit Fisch oder leer
export function korb(g, f, r, voll = r.is(0.7)) {
  g.cyl(f, 0, 0, 0, 0.21, 0.29, 0.28, 9, vary(r, hex(0xb98d50), 0.12));
  g.cyl(f, 0, 0.24, 0, 0.3, 0.3, 0.05, 9, vary(r, hex(0x9a7340), 0.1), 0, false);
  if (voll) for (let j = 0; j < 7; j++) fisch(g, f.p(r.r(-0.15, 0.15), 0.3 + r() * 0.03, r.r(-0.15, 0.15)), r);
}
// Stand mit gestreiftem Dach. +z ist die Kundenseite
export function fischstand(g, f, r) {
  const w = 2.3,
    d = 1.35,
    c = r.p(STREIF),
    tc = vary(r, PAL.wood[r.i(3)], 0.1),
    y1 = 2.15,
    y0 = 2.62;
  holz(g, () => {
    for (const x of [-w / 2, w / 2]) {
      g.box(f, x, 0, d / 2, 0.09, y1, 0.09, tc);
      g.box(f, x, 0, -d / 2, 0.09, y0, 0.09, tc);
      bar(g, f.p(x, y0 - 0.02, -d / 2 - 0.1), f.p(x, y1 - 0.06, d / 2 + 0.3), 0.07, 0.08, tc);
    }
    for (const [z, y] of [[-d / 2, y0], [d / 2, y1]]) g.box(f, 0, y - 0.06, z, w + 0.1, 0.08, 0.08, tc);
    // Tresen, leicht zum Kunden geneigt
    for (let i = 0; i < 4; i++) g.hex8([[-w / 2, 0.78 - i * 0.035, 0.02 + i * 0.17], [w / 2, 0.78 - i * 0.035, 0.02 + i * 0.17], [w / 2, 0.75 - i * 0.035, 0.18 + i * 0.17], [-w / 2, 0.75 - i * 0.035, 0.18 + i * 0.17], [-w / 2, 0.83 - i * 0.035, 0.02 + i * 0.17], [w / 2, 0.83 - i * 0.035, 0.02 + i * 0.17], [w / 2, 0.8 - i * 0.035, 0.18 + i * 0.17], [-w / 2, 0.8 - i * 0.035, 0.18 + i * 0.17]].map((p) => f.p(...p)), vary(r, tc, 0.14));
    for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) for (const z of [0.1, 0.6]) g.box(f, x, 0, z, 0.08, 0.72, 0.08, tc);
    g.box(f, 0, 0.3, 0.35, w - 0.2, 0.05, 0.5, tc);
  });
  const st = 9;
  cloth(g, (u, v) => f.p((u - 0.5) * (w + 0.4), lerp(y0 + 0.02, y1 - 0.1, v) + 0.05 * Math.sin(u * Math.PI * 4) * v, lerp(-d / 2 - 0.12, d / 2 + 0.42, v)), st, 4, (i) => vary(r, i % 2 ? c : LEIN, 0.05), f.p(0, y0, -d / 2), (u, v) => 0.06 + 0.1 * v * Math.sin(u * Math.PI));
  // Zackenrand vorn
  for (let i = 0; i < st; i++) {
    const a = (i / st - 0.5) * (w + 0.4),
      b = ((i + 1) / st - 0.5) * (w + 0.4),
      z = d / 2 + 0.42,
      y = y1 - 0.1 + 0.03;
    cloth(g, (u, v) => f.p(lerp(a, b, 0.5 + (u - 0.5) * (1 - v * 0.55)), y - v * 0.26, z), 1, 2, () => (i % 2 ? c : LEIN), f.p((a + b) / 2, y, z), (u, v) => v * 0.6);
  }
  // Ware in flachen Kisten
  for (let i = 0; i < 4; i++) {
    const x = -w / 2 + 0.33 + (i * (w - 0.6)) / 3,
      e = f.sub(x, 0.79, 0.34);
    holz(g, () => {
      g.box(e, 0, 0, 0, 0.5, 0.04, 0.56, vary(r, PAL.wood[2], 0.12));
      for (const k of [-1, 1]) {
        g.box(e, k * 0.24, 0, 0, 0.03, 0.12, 0.56, vary(r, PAL.wood[2], 0.12));
        g.box(e, 0, 0, k * 0.27, 0.5, 0.12, 0.03, vary(r, PAL.wood[2], 0.12));
      }
    });
    const k = r.i(3);
    for (let j = 0; j < 8; j++) {
      const p = e.p(r.r(-0.17, 0.17), 0.09 + r() * 0.03, r.r(-0.2, 0.2));
      if (k < 2) fisch(g, p, r, 1.05, f.r + r.r(-0.3, 0.3) + Math.PI / 2);
      else g.sphere(p, 0.06, 0.035, 0.05, vary(r, r.p([hex(0x5b5560), hex(0xc9b39a)]), 0.15), 0, 5, 4);
    }
  }
  // Leine mit Trockenfisch
  for (let i = 0; i < 6; i++) if (r.is(0.75)) g.sphere(f.p(-w / 2 + 0.35 + (i * (w - 0.7)) / 5, y0 - 0.32, -d / 2 + 0.05), 0.045, 0.17, 0.08, vary(r, hex(0xb59a72), 0.12), 0, 6, 5);
  korb(g, f.sub(w / 2 + 0.42, 0, 0.35), r);
  if (r.is(0.6)) mini.barrel(g, f.sub(-w / 2 - 0.42, 0, 0.1), r);
}
// Gestell mit trocknenden Netzen, entlang x
export function netzgestell(g, f, r, w = 2.6) {
  const m = wallMap(f, -w / 2, 0, w / 2, 0, 0),
    c = vary(r, PAL.wood[r.i(4)], 0.1);
  holz(g, () => {
    for (const u of [0, w]) {
      for (const o of [-0.45, 0.45]) bar(g, m.at(u, 0, o), m.at(u, 2.05, -o * 0.1), 0.07, 0.07, c);
      bar(g, m.at(u, 0.7, -0.32), m.at(u, 0.7, 0.32), 0.05, 0.05, c);
    }
    bar(g, m.at(-0.25, 1.95, 0), m.at(w + 0.25, 1.98, 0), 0.08, 0.08, c);
  });
  netWall(g, m, 0.1, w - 0.1, 1.93, 1.4, r);
  if (r.is(0.7)) net(g, f.sub(r.r(-0.6, 0.6), 0, 0.7), 0.38, r);
}
// Stapel aus Kisten, Fässern, Säcken. n: wie viel
export function waren(g, f, r, n = 1) {
  const k = r.i(6),
    q = (x, z, y = 0) => f.sub(x, y, z, r.r(-0.25, 0.25));
  if (k === 0) {
    for (const [x, z] of [[-0.62, 0], [0.05, 0.06], [0.72, -0.04]]) mini.crate(g, q(x, z), r);
    if (n > 0.4) mini.crate(g, q(-0.28, 0, 0.5), r);
    if (n > 0.7) mini.sack(g, q(0.55, 0, 0.5), r);
  } else if (k === 1) {
    for (const [x, z] of [[-0.66, 0.1], [0, -0.2], [0.68, 0.05]]) mini.barrel(g, q(x, z), r);
    if (n > 0.5) mini.barrel(g, q(-0.32, 0.55), r);
    if (n > 0.6) mini.barrel(g, q(0.02, -0.06, 0.72), r);
  } else if (k === 2) {
    // Säcke auf einer Pritsche
    holz(g, () => {
      for (let i = 0; i < 5; i++) g.box(f, -0.8 + i * 0.4, 0, 0, 0.36, 0.09, 1, vary(r, PAL.wood[2], 0.16));
    });
    for (let i = 0; i < 6; i++) mini.sack(g, q(-0.72 + (i % 3) * 0.7, i < 3 ? -0.22 : 0.26, 0.07), r);
    if (n > 0.5) for (const x of [-0.35, 0.35]) mini.sack(g, q(x, 0, 0.5), r);
  } else if (k === 3) {
    mini.crate(g, q(-0.7, 0), r);
    mini.barrel(g, q(0, 0.05), r);
    mini.sack(g, q(0.58, 0.15), r);
    korb(g, q(0.15, 0.75), r);
  } else if (k === 4) {
    for (let i = 0; i < 2 + 2 * n; i++) pot(g, f.sub(-0.55 + (i % 2) * 0.95, (i >> 1) * 0.36, 0, r.r(-0.15, 0.15)), r);
    rolle(g, f.sub(0.1, 0, 0.62), r, 0.3);
  } else {
    // Bretter und Stämme, längs gestapelt
    holz(g, () => {
      for (const x of [-0.75, 0.75]) g.box(f, x, 0, 0, 0.12, 0.12, 0.95, PAL.timber[1]);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) g.box(f, r.r(-0.06, 0.06), 0.12 + j * 0.075, -0.36 + i * 0.24, 2.3, 0.065, 0.21, vary(r, hex(0xc9a066), 0.16));
    });
    (g.out.obst ??= []).push([f.x, f.z, 0.8, f.y]);
  }
}
// ---------- Tretkran ----------
const krone = (g, y0, x1, y1, r, tc) => {
  // Ausleger mit Streben, zeigt nach +z
  const f = new Frame();
  bar(g, f.p(0, y0, -0.9), f.p(0, y1, x1), 0.2, 0.24, tc);
  bar(g, f.p(0, y0 - 1.1, 0.35), f.p(0, lerp(y0, y1, 0.66), x1 * 0.6), 0.14, 0.14, vary(r, tc, 0.08));
  bar(g, f.p(0, y0 - 0.75, -0.75), f.p(0, y0 + 0.02, -0.75), 0.13, 0.13, tc);
};
// Drehkran mit zwei Treträdern. big = 1 am Kai, 0.72 klein auf Stegen
export function kran(g, f, seed, { pic = false, big = 1, tc = null, dach = null, last: block = null } = {}) {
  const r = rng(seed, 401),
    k = big,
    T = tc || r.p([PAL.timber[1], PAL.timber[3], PAL.timber[0]]),
    W = r.p([PAL.wood[0], PAL.wood[2], PAL.wood[3]]),
    rc = dach || r.p([PAL.schindel[0], PAL.schindel[3], PAL.schiefer[1], PAL.ziegel[0]]),
    rk = PAL.schindel.includes(rc) ? 'schindel' : PAL.schiefer.includes(rc) ? 'schiefer' : 'ziegel',
    hb = 1.25; // Höhe des Drehkranzes
  // fester Fuß: runder Steinsockel, darauf ein Kreuz aus Balken
  const e = (y) => new Frame(f.x, f.y + y * k, f.z, f.r),
    sc = PAL.stone[r.i(5)];
  steinig(g, () => {
    const n = 11;
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < n; i++) {
        const R = (1.02 - j * 0.09) * k,
          a = ((i + j * 0.5) / n) * TAU + 0.02,
          b = ((i + 1 + j * 0.5) / n) * TAU - 0.02,
          y = j * 0.3 * k,
          p = [];
        for (const v of [y, y + 0.29 * k]) p.push(f.p(Math.sin(a) * R * 0.5, v, Math.cos(a) * R * 0.5), f.p(Math.sin(b) * R * 0.5, v, Math.cos(b) * R * 0.5), f.p(Math.sin(b) * R, v, Math.cos(b) * R), f.p(Math.sin(a) * R, v, Math.cos(a) * R));
        g.hex8(p, P.stoneC(r, sc, 0.8));
      }
    g.cyl(f, 0, 0.8 * k, 0, 0.7 * k, 0.62 * k, 0.14 * k, 12, vary(r, sc, 0.1));
  });
  holz(g, () => g.cyl(e(0), 0, 0.9 * k, 0, 0.55 * k, 0.55 * k, (hb - 0.9) * k, 12, T));
  // Oberteil: eigener Bauplan um die Drehachse
  const top = new G(seed + 1),
    o = new Frame(),
    H = 2.7,
    w = 0.62,
    q = rng(seed, 402);
  top.mk = M.wood;
  top.box(o, 0, 0, 0, 1.55, 0.16, 2.5, T);
  for (const x of [-w, w]) for (const z of [-0.95, 0.45]) top.box(o, x, 0.12, z, 0.15, H - 0.12, 0.15, vary(q, T, 0.1));
  for (const x of [-w, w]) {
    bar(top, o.p(x, 0.2, 0.42), o.p(x, H - 0.3, -0.9), 0.1, 0.11, vary(q, T, 0.1));
    top.box(o, x, H - 0.1, -0.25, 0.15, 0.15, 1.75, T);
  }
  for (const z of [-0.95, 0.45]) top.box(o, 0, H - 0.1, z, 1.5, 0.14, 0.14, T);
  // Verbretterung oben, darunter offen, damit man die Räder sieht
  for (const [z, s] of [[-1.03, -1], [0.53, 1]]) {
    const m = s > 0 ? wallMap(o, -w - 0.08, z, w + 0.08, z, 0) : wallMap(o, w + 0.08, z, -w - 0.08, z, 0);
    P.boards(top, m, m.L, s > 0 ? 1.9 : 1.3, H, [], W, q);
  }
  for (const s of [-1, 1]) P.boards(top, { at: (u, v, d) => o.p(s * (w + 0.08 + d), v, -1 + u) }, 1.5, 1.95, H, [], W, q);
  top.mk = M.box;
  P.gableRoof(top, new Frame(0, 0, -0.25, Math.PI / 2), { L: 1.7, D: 0.82, y: H, p: 1.15, ov: 0.3, ox: 0.28, kind: rk, col: rc, mat: 'holz', pc: W, tc: T, seed: seed + 3, winr: 0 });
  top.mk = M.wood;
  const TX = 4.1,
    TY = H + 1.85;
  bar(top, o.p(0, H - 0.85, -0.7), o.p(0, TY, TX), 0.2, 0.25, T);
  bar(top, o.p(0, 0.9, 0.45), o.p(0, lerp(H - 0.85, TY, 0.62), lerp(-0.7, TX, 0.62)), 0.13, 0.15, vary(q, T, 0.08));
  for (const x of [-0.13, 0.13]) bar(top, o.p(x, H - 0.2, 0.55), o.p(x * 0.8, TY - 0.04, TX - 0.05), 0.06, 0.09, vary(q, T, 0.1));
  // Achse der Räder und Rolle an der Spitze
  bar(top, o.p(-1.3, 1.2, -0.25), o.p(1.3, 1.2, -0.25), 0.14, 0.14, T);
  top.mk = M.box;
  top.arc({ at: (u, v, d) => o.p(d, TY + v, TX + u) }, 0, 0, 0.03, 0.2, 0, TAU, 9, -0.07, 0.07, IRON);
  top.tube(o.p(0, TY + 0.2, TX), o.p(0, H + 0.2, 0.2), 0.022, ROPE, 4);
  top.tube(o.p(0, H + 0.2, 0.2), o.p(0, 1.35, -0.2), 0.022, ROPE, 4);
  // Laterne und Wetterfahne
  top.out.lamps = [];
  P.lantern(top, { at: (u, v, d) => o.p(w + 0.1, v, 0.5 + d) }, 0, 1.75, q);
  // Tretrad
  const rad = new G(seed + 5),
    m = { at: (u, v, d) => [d, v, u] },
    RR = 1.02;
  rad.mk = M.wood;
  for (const x of [-0.24, 0.24]) {
    rad.arc(m, 0, 0, RR - 0.12, RR, 0, TAU, 16, x - 0.035, x + 0.035, () => vary(q, W, 0.12));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      rad.beam(m, 0, 0, Math.cos(a) * (RR - 0.08), Math.sin(a) * (RR - 0.08), 0.07, x - 0.025, x + 0.025, T);
    }
  }
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU,
      b = ((i + 0.8) / 20) * TAU,
      f8 = (t, R) => [Math.cos(t) * R, Math.sin(t) * R];
    const p = [];
    for (const R of [RR - 0.1, RR - 0.055]) p.push([-0.24, f8(a, R)[1], f8(a, R)[0]], [0.24, f8(a, R)[1], f8(a, R)[0]], [0.24, f8(b, R)[1], f8(b, R)[0]], [-0.24, f8(b, R)[1], f8(b, R)[0]]);
    rad.hex8(p, vary(q, W, 0.16));
  }
  // Last am Haken: Seil von der Rolle hinab, unten ein Netz mit Ware
  const last = new G(seed + 7),
    L = new Frame();
  last.box(L, 0, 0.72, 0, 0.12, 0.17, 0.09, IRON);
  last.tube([0, 0.74, 0], [0.05, 0.64, 0], 0.02, IRON, 5);
  const haken = last.n * 6, // nur der Haken, ohne Ware
    art = ['kiste', 'fass', 'sack'][q.i(3)],
    hw = MASS[art].h;
  // im Steinbruch hängt ein behauener Block am Haken
  if (block) steinig(last, () => last.box(L, 0, 0, 0, 0.62, 0.44, 0.48, block));
  else stueck(last, art, q, L.sub(0, hw / 2, 0));
  for (const x of [-0.26, 0.26]) for (const z of [-0.2, 0.2]) last.tube([x, 0.02, z], [0, 0.74, 0], 0.014, ROPE, 3);
  // Seil von der Rolle zum Haken, wird auf Länge gezogen
  const seil_ = new G(3);
  seil_.tube([0, -1, 0], [0, 0, 0], 0.022, ROPE, 4);
  const y0 = hb * k,
    state = (t) => {
      // Ablauf: heben, zum Wasser drehen, senken, heben, zurück
      const T0 = 34,
        u = ((t + (seed % 97)) % T0) / T0,
        s = (a, b) => smooth(a, b, u),
        a = lerp(-1.35, 0.12, s(0.14, 0.34) - s(0.64, 0.84)) + 0.03 * Math.sin(t * 0.7),
        h = lerp(0.12, 1, s(0.0, 0.14) - s(0.36, 0.48) + s(0.52, 0.64) - s(0.86, 0.98));
      return { a, h };
    },
    ruh = { a: -0.25, h: 0.42 };
  let now = { ...ruh };
  const len = TY - 0.25,
    y1 = f.y + y0 + (TY - 1.3) * k, // Boden der Last ganz oben
    tip = () => y1 - (1 - Math.min(1, now.h)) * (len - 0.5) * k;
  if (pic) {
    // Bildchen: alles in einem Stück
    const put = (h, x, y, z) => {
      for (const D of [0, 1])
        for (let i = 0, A = h.D[D], st = D ? 4 : 3; i < h.n * (D ? 16 : 12); i += st) [A[i], A[i + 1], A[i + 2]] = f.p(A[i] * k + x, A[i + 1] * k + y, A[i + 2] * k + z);
      for (let i = 0, A = h.D[2]; i < h.n * 6; i += 6) [A[i], A[i + 2]] = [A[i] * f.c + A[i + 2] * f.s, A[i + 2] * f.c - A[i] * f.s];
      g.add(h);
    };
    put(rad, 1.02 * k, y0 + 1.2 * k, -0.25 * k);
    put(top, 0, y0, 0);
    return;
  }
  const own = { a: ruh.a, wob: 0 };
  // Griff für die Hafenarbeiter: soll {a, y} führt den Kran, sonst dreht er von selbst. voll: hängt Ware am Haken?
  const Kr = { x: f.x, z: f.z, y: f.y, yr: f.y + y0, r: f.r, k, R: TX * k, art, soll: null, voll: true, a: now.a, u: tip(), w: 0, roll: 0, oben: y1 };
  if (!block) (g.out.krane ??= []).push(Kr);
  const step = (t, dt) => {
    if (own.t === t) return;
    own.t = t;
    const s = Kr.soll ? { a: Kr.soll.a, h: 1 - (y1 - Kr.soll.y) / ((len - 0.5) * k) } : U.uNight.value > 0.5 ? ruh : state(t),
      q = 1 - Math.exp(-dt * 2.2),
      h0 = now.h;
    if (Kr.soll) {
      // gleichmäßig wie von Hand, sanft an und aus
      own.va = lerp(own.va || 0, clamp((s.a - now.a) * 1.6, -0.42, 0.42), q);
      own.vh = lerp(own.vh || 0, clamp((s.h - now.h) * 2.4, -0.3, 0.26), q);
      now.a += own.va * dt;
      now.h += own.vh * dt;
    } else {
      now.a += (s.a - now.a) * q;
      now.h += (s.h - now.h) * q;
      own.va = own.vh = 0;
    }
    own.roll = (own.roll || 0) + (now.h - h0) * 14;
    Kr.w = dt > 0 ? ((now.h - h0) * 14) / dt : 0;
    Kr.a = now.a;
    Kr.u = tip();
  };
  // von: damit entsteht der Kran noch einmal, wenn der Kai im Nebenfaden gebaut wurde, siehe krane
  const von = ['kran', f.x, f.y, f.z, f.r, seed, { big, tc, dach, last: block }],
    teil = (h, tun, sc = k) => g.out.anim.push({ von, k: 'teil', g: h, p: [f.x, f.y + y0, f.z], r: f.r, s: sc, f: tun });
  teil(top, (me, t, dt) => {
    step(t, dt);
    me.rotation.y = f.r + now.a;
  });
  for (const x of [-1.02, 1.02])
    teil(rad, (me, t, dt, e) => {
      step(t, dt);
      const a = f.r + now.a;
      me.rotation.set(own.roll || 0, a, 0);
      me.position.set(e.x + f.x + (x * Math.cos(a) - 0.25 * Math.sin(a)) * k, e.y + f.y + y0 + 1.2 * k, e.z + f.z + (-x * Math.sin(a) - 0.25 * Math.cos(a)) * k);
    });
  // über dem Boden schwingt die Last kaum noch
  const pendel = (t) => 0.03 * Math.sin(t * 1.3 + seed) * (Kr.soll ? clamp((Kr.u - Kr.soll.y) * 1.5) : 1);
  const gl = k < 0.85 ? k : 1; // am großen Kran hängen Stücke in voller Größe
  teil(
    last,
    (me, t, dt, e) => {
      step(t, dt);
      const a = f.r + now.a,
        sw = pendel(t);
      me.position.set(e.x + f.x + (Math.sin(a) * TX + Math.cos(a) * sw) * k, e.y + Kr.u, e.z + f.z + (Math.cos(a) * TX - Math.sin(a) * sw) * k);
      me.rotation.y = a + (Kr.soll ? 0 : 0.2 * Math.sin(t * 0.5));
      me.geometry.setDrawRange(0, Kr.voll || !Kr.soll ? Infinity : haken);
    },
    gl,
  );
  teil(
    seil_,
    (me, t, dt, e) => {
      step(t, dt);
      const a = f.r + now.a,
        o = f.y + y0 + (TY - 0.06) * k;
      me.castShadow = false;
      me.position.set(e.x + f.x + Math.sin(a) * TX * k, e.y + o, e.z + f.z + Math.cos(a) * TX * k);
      me.scale.y = Math.max(0.05, o - Kr.u - 0.86 * gl);
    },
    1,
  );
  (g.out.obst ??= []).push([f.x, f.z, (k > 0.8 ? 1.5 : 1.15) * k, f.y]); // die Bühne dreht sich über den Sockel hinaus
  g.out.top = Math.max(g.out.top || 0, f.y + (hb + TY + 0.6) * k);
}
// Bewegte Teile lassen sich nicht aus dem Nebenfaden herüberreichen. Krane und Winden kommen als Zettel und entstehen hier neu
export const zettel = (anim) => anim.filter((a, i) => !a.von || anim[i - 1]?.von !== a.von).map((a) => (a.von ? { k: 'neu', von: a.von } : a));
// Wie die Teile wieder entstehen: Name → f(Bauplan, …Angaben). speicher-haus.js trägt die Winde ein
export const NEU = { kran: (h, x, y, z, r, seed, o) => kran(h, new Frame(x, y, z, r), seed, o) };
export function auspacken(out) {
  if (!out.anim.some((a) => a.k === 'neu')) return;
  const h = new G(1);
  out.anim = out.anim.flatMap((a) => {
    if (a.k !== 'neu') return a;
    const [was, ...v] = a.von;
    h.out.anim = [];
    NEU[was](h, ...v);
    return h.out.anim;
  });
  if (out.krane) out.krane = h.out.krane;
}
// ---------- Schiffsrumpf ----------
// Klinkerrumpf mit Bug in +z. auf: wie weit die Planken schon hinaufreichen (links, rechts), spant: Spanten zeigen
export function rumpf(g, f, r, { L = 3.4, B = 1.15, H = 1.15, auf = [1, 1], spant = true, c = hex(0xc49a62), c2 = c } = {}) {
  const bw = (t) => B * (t > 0 ? Math.pow(Math.max(0, 1 - t ** 2.2), 0.62) : 0.55 + 0.45 * Math.pow(Math.max(0, 1 - Math.abs(t) ** 2.6), 0.7)),
    kiel = (t) => (t > 0.55 ? (t - 0.55) ** 1.7 * 1.5 : t < -0.8 ? (-0.8 - t) * 0.5 : 0) * H,
    sh = (t) => H * (1 + 0.22 * t * t + (t > 0 ? 0.14 * t : 0)),
    at = (t, q, s, o = 0) => {
      const w = bw(t) * Math.pow(q, 0.52) + o,
        k = kiel(t);
      return f.p(s * w, k + (sh(t) - k) * (q < 0.35 ? q * 0.72 : 0.252 + (q - 0.35) * 1.151), t * L);
    },
    N = 14,
    n = 8;
  holz(g, () => {
    // Kiel, Steven
    for (let i = 0; i < N; i++) {
      const a = -1 + (2 * i) / N,
        b = -1 + (2 * (i + 1)) / N,
        p = f.p(0, kiel(a) - 0.06, a * L),
        q = f.p(0, kiel(b) - 0.06, b * L);
      bar(g, p, q, 0.13, 0.17, vary(r, c, 0.08));
    }
    bar(g, f.p(0, kiel(1) - 0.1, L), f.p(0, sh(1) + 0.28, L * 1.05), 0.13, 0.17, vary(r, c, 0.08));
    bar(g, f.p(0, 0, -L), f.p(0, sh(-1) + 0.12, -L * 1.02), 0.12, 0.14, vary(r, c, 0.08));
    if (spant)
      for (let i = 0; i <= 11; i++) {
        const t = -0.94 + (i * 1.82) / 11;
        for (const s of [-1, 1]) {
          let p = null;
          for (let j = 0; j <= 6; j++) {
            const q = at(t, j / 6, s, -0.05);
            if (j === 6) q[1] += 0.12;
            if (p) bar(g, p, q, 0.075, 0.09, vary(r, c, 0.1));
            p = q;
          }
        }
        if (i % 3 === 1) bar(g, at(t, 0.86, -1, -0.04), at(t, 0.86, 1, -0.04), 0.09, 0.07, vary(r, c, 0.1));
      }
    for (const s of [-1, 1]) {
      const m = Math.round(n * auf[s > 0 ? 1 : 0]);
      for (let k = 0; k < m; k++) {
        const kc = vary(r, k === n - 1 ? c2 : c, 0.12),
          e0 = k === m - 1 && m < n ? r.i(4) : 0; // die oberste Planke ist noch kurz
        for (let i = e0; i < N; i++) {
          const a = -1 + (2 * i) / N,
            b = -1 + (2 * (i + 1)) / N,
            q0 = k / n,
            q1 = (k + 1.12) / n;
          g.hex8([at(a, q0, s, 0), at(b, q0, s, 0), at(b, Math.min(1.02, q1), s, 0), at(a, Math.min(1.02, q1), s, 0), at(a, q0, s, 0.055), at(b, q0, s, 0.055), at(b, Math.min(1.02, q1), s, 0.02), at(a, Math.min(1.02, q1), s, 0.02)], vary(r, kc, 0.04));
        }
      }
      if (auf[s > 0 ? 1 : 0] > 0.98) for (let i = 0; i < N; i++) bar(g, at(-1 + (2 * i) / N, 1.03, s, 0.02), at(-1 + (2 * (i + 1)) / N, 1.03, s, 0.02), 0.1, 0.07, vary(r, c2, 0.08));
    }
    // Spiegel am Heck
    const S = [];
    for (let j = 0; j <= 5; j++) S.push([at(-1, j / 5, -1), at(-1, j / 5, 1)]);
    if (auf[0] > 0.3) for (let j = 0; j < 5 * auf[0] - 0.5; j++) g.quad(S[j][0], S[j][1], S[j + 1][1], S[j + 1][0], vary(r, c, 0.1));
  });
  return { at, sh, bw, L };
}
// Kleines Ruderboot auf dem Wasser oder kieloben an Land
export function boot(g, f, r, um = false) {
  const c = vary(r, PAL.wood[r.i(4)], 0.1),
    c2 = r.p([...STREIF, LEIN, c]),
    e = um
      ? (() => {
          const q = new Frame(f.x, f.y, f.z, f.r),
            p = Frame.prototype.p;
          q.p = (x, y, z) => p.call(q, x, 0.62 - y, z);
          return q;
        })()
      : f;
  rumpf(g, e, r, { L: 1.55, B: 0.6, H: 0.55, spant: false, c, c2 });
  if (um) return;
  holz(g, () => {
    for (const z of [-0.7, 0.15]) g.box(f, 0, 0.3, z, 0.98, 0.05, 0.22, vary(r, PAL.wood[0], 0.1));
    for (let i = 0; i < 4; i++) g.box(f, -0.27 + i * 0.18, 0.1, -0.1, 0.16, 0.03, 2.1, vary(r, c, 0.12));
    for (const x of [-0.2, 0.2]) bar(g, f.p(x, 0.4, -1.1), f.p(x * 1.3, 0.42, 1.1), 0.045, 0.045, PAL.wood[2]);
  });
  if (r.is(0.5)) net(g, f.sub(0, 0.14, 0.75), 0.28, r);
}
// Seetang an Mauer und Pfählen, knapp über dem Wasser
export function tang(g, p, n, r) {
  for (let i = 0; i < 3; i++) g.leaf([p[0] + r.r(-0.08, 0.08), p[1] - 0.05 - i * 0.07, p[2] + r.r(-0.08, 0.08)], 0.2, n, vary(r, r.p(TANG), 0.2), K.solid);
}
export { P, PAL, IRON, GOLD, mini, G, Frame, boxMap, wallMap, K, M };
