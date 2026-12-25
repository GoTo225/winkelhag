// Kleinkram und Einzelstücke, jedes mit eigenem Zufall
import { Frame, boxMap, wallMap, roundMap, rectSides, K, M } from './geo.js';
import { hex, vary, rng, lerp, TAU, mixc, clamp } from './util.js';
import * as P from './parts.js';
const { PAL, IRON, GOLD } = P;
const hay = hex(0xd0a850),
  cloth = [hex(0xc23b2e), hex(0x2f6d8f), hex(0xd9a233), hex(0x55803a), hex(0x7a4a86), hex(0xd9d0bc)];
// Holzteile bekommen Maserung und weiche Kanten
const holz = (fn) => (g, ...a) => {
  const k = g.mk;
  g.mk = M.wood;
  fn(g, ...a);
  g.mk = k;
};
let lehne = true; // Bänke am Tisch haben keine Lehne
export const mini = {
  barrel(g, f, r) {
    P.cask(g, f, r, vary(r, PAL.wood[r.i(2)], 0.12));
  },
  crate: holz((g, f, r) => {
    const s = r.r(0.45, 0.65),
      h = s * 0.85,
      c = PAL.wood[r.p([0, 2, 2])];
    g.box(f, 0, 0.02, 0, s - 0.07, h - 0.09, s - 0.07, P.DARK);
    // Latten rundum, Pfosten in den Ecken
    for (let i = 0; i < 3; i++) {
      const y = (i * h) / 3 + 0.01,
        l = h / 3 - 0.03;
      for (const e of [-1, 1]) {
        g.box(f, 0, y, e * (s / 2 - 0.02), s, l, 0.04, vary(r, c, 0.18));
        g.box(f, e * (s / 2 - 0.02), y, 0, 0.04, l, s - 0.08, vary(r, c, 0.18));
      }
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(f, x * (s / 2 - 0.03), -0.01, z * (s / 2 - 0.03), 0.1, h + 0.03, 0.1, vary(r, PAL.wood[1], 0.15));
    if (r.is(0.6)) {
      const c = r.p([hex(0xc7402e), hex(0x7fa03a), hex(0xe0902f), hex(0xe9dfb8)]);
      for (let i = 0; i < 9; i++) g.sphere(f.p(r.r(-0.17, 0.17), h - 0.02, r.r(-0.17, 0.17)), 0.085, 0.08, 0.085, vary(r, c, 0.2), 0, 5, 4);
    }
  }),
  sack(g, f, r) {
    g.sphere(f.p(0, 0.27, 0), 0.27, 0.32, 0.24, vary(r, hex(0xbfa878), 0.15), 0, 8, 5);
    g.cyl(f, 0, 0.52, 0, 0.08, 0.13, 0.14, 6, vary(r, hex(0xbfa878), 0.15));
  },
  logs(g, f, r) {
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 7 - j; i++) {
        const x = (i - (6 - j) / 2) * 0.24,
          y = 0.12 + j * 0.2;
        g.tube(f.p(x, y, -0.32 - r() * 0.05), f.p(x, y, 0.32 + r() * 0.05), 0.12, vary(r, PAL.wood[r.i(3)], 0.2), 6);
        g.sphere(f.p(x, y, 0.33), 0.1, 0.1, 0.02, hex(0xc9a873), 0, 6, 3);
      }
  },
  bench: holz((g, f, r) => {
    const c = PAL.wood[r.i(4)],
      m = boxMap(f);
    for (const z of [-0.09, 0.1]) g.hq(m, -0.75, 0.75, -0.75, 0.75, 0.4, 0.47, z - 0.085, z + 0.085, vary(r, c, 0.12));
    for (const x of [-0.58, 0.58]) {
      g.hq(m, x - 0.05, x + 0.05, x - 0.04, x + 0.04, 0, 0.4, -0.15, 0.17, vary(r, c, 0.12), 0, 0.12);
      if (lehne) g.hex8([[-0.04, 0.3, -0.22], [0.04, 0.3, -0.22], [0.04, 0.95, -0.31], [-0.04, 0.95, -0.31], [-0.04, 0.3, -0.15], [0.04, 0.3, -0.15], [0.04, 0.95, -0.25], [-0.04, 0.95, -0.25]].map((p) => f.p(p[0] + x, p[1], p[2])), vary(r, c, 0.12));
    }
    if (lehne) for (const [y, z] of [[0.6, -0.2], [0.79, -0.225]]) g.box(f, 0, y, z, 1.5, 0.13, 0.035, vary(r, c, 0.12));
  }),
  table: holz((g, f, r) => {
    const c = PAL.wood[r.i(3)];
    for (let i = 0; i < 4; i++) g.box(f, 0, 0.7, (i - 1.5) * 0.19, 1.6 + r.r(-0.03, 0.03), 0.07, 0.18, vary(r, c, 0.14));
    for (const x of [-0.6, 0.6]) {
      const m = { at: (u, v, o) => f.p(x + o, v, u) };
      g.beam(m, -0.3, 0, 0.22, 0.7, 0.08, -0.04, 0.04, vary(r, c, 0.1));
      g.beam(m, 0.3, 0, -0.22, 0.7, 0.08, -0.035, 0.035, vary(r, c, 0.1));
    }
    g.box(f, 0, 0.3, 0, 1.2, 0.07, 0.06, vary(r, c, 0.1));
    lehne = false;
    for (const z of [-0.68, 0.68]) mini.bench(g, f.sub(0, 0, z), r);
    lehne = true;
    for (let i = 0; i < 4; i++) g.cyl(f, r.r(-0.6, 0.6), 0.78, r.r(-0.25, 0.25), 0.06, 0.07, 0.16, 7, vary(r, hex(0xb79a62), 0.2));
  }),
  pot(g, f, r) {
    g.cyl(f, 0, 0, 0, 0.15, 0.24, 0.32, 8, vary(r, PAL.ziegel[2], 0.15));
    const c = r.p(P.FLOWERS);
    g.puff(f.p(0, 0.48, 0), 0.26, 26, P.LEAF, 0.16);
    for (let i = 0; i < 8; i++) g.leaf(f.p(r.r(-0.24, 0.24), 0.52 + r() * 0.2, r.r(-0.24, 0.24)), 0.13, [0, 1, 0], c, K.cloth);
  },
  hay(g, f, r) {
    g.cyl(f, 0, 0, 0, 0.8, 0.7, 0.7, 10, hay, 0, false);
    for (let i = 0; i < 150; i++) {
      const a = r() * TAU,
        h = r(),
        R = 0.85 * (1 - h * 0.75);
      g.leaf(f.p(Math.sin(a) * R, 0.05 + h * 1.35, Math.cos(a) * R), 0.32, [Math.sin(a) * 0.7, 0.7, Math.cos(a) * 0.7], vary(r, hay, 0.22), K.solid);
    }
    g.cyl(f, 0, 0.6, 0, 0.68, 0.1, 0.75, 9, hay, 0, false);
  },
  wheel: holz((g, f, r, R = 0.42) => {
    const m = boxMap(f),
      c = PAL.wood[r.i(3)];
    g.arc(m, 0, R, R - 0.09, R - 0.015, 0, TAU, 12, -0.045, 0.045, () => vary(r, c, 0.12));
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 4 + 0.2;
      g.beam(m, -Math.cos(a) * R * 0.86, R - Math.sin(a) * R * 0.86, Math.cos(a) * R * 0.86, R + Math.sin(a) * R * 0.86, 0.05, -0.02, 0.02, vary(r, c, 0.1));
    }
    g.mk = 0;
    g.arc(m, 0, R, R - 0.02, R, 0, TAU, 12, -0.035, 0.035, IRON);
    g.arc(m, 0, R, 0, 0.085, 0, TAU, 6, -0.1, 0.1, vary(r, PAL.wood[1], 0.1));
    g.arc(m, 0, R, 0, 0.045, 0, TAU, 5, -0.12, 0.12, IRON);
  }),
  bush(g, f, r, c = P.LEAF) {
    g.puff(f.p(0, 0.4, 0), 0.55, 90, c, 0.24);
  },
};
const post = holz((g, f, x, z, h, c, w = 0.13) => g.box(f, x, 0, z, w, h, w, c));
export const DECO = {
  well(g, f, r) {
    const m = roundMap(f, 1, 1, 1),
      c = PAL.stone[r.i(5)];
    P.stone(g, m, m.L, -0.4, 0.95, [], c, r, { t: 0.3, seg: 0.7, len: 0.42 });
    for (let i = 0; i < 12; i++) g.brick(m, (m.L * i) / 12, (m.L * (i + 1)) / 12, 0.95, 1.1, -0.34, 0.1 + r() * 0.03, P.stoneC(r, c, 0.7));
    g.cyl(f, 0, -0.3, 0, 0.7, 0.7, 0.75, 12, hex(0x1c3a40));
    const t = PAL.timber[r.i(5)];
    for (const x of [-0.95, 0.95]) post(g, f, x, 0, 2.5, vary(r, t, 0.1), 0.16);
    g.tube(f.p(-0.95, 1.75, 0), f.p(0.95, 1.75, 0), 0.09, t, 6);
    g.tube(f.p(0, 1.7, 0), f.p(0, 1.25, 0), 0.018, hex(0xbfa878), 3);
    g.cyl(f, 0, 1.0, 0, 0.13, 0.17, 0.28, 8, PAL.wood[0]);
    const k = r.p(['ziegel', 'schindel', 'stroh']);
    P.gableRoof(g, f, {
      L: 2.1,
      D: 0.75,
      y: 2.4,
      p: 0.9,
      ov: 0.25,
      ox: 0.2,
      kind: k,
      col: PAL[k][r.i(5)],
      tc: t,
      pc: PAL.plaster[0],
      seed: r() * 1e6,
      gw: false,
    });
  },
  stall(g, f, r) {
    const t = PAL.timber[r.i(5)],
      c = cloth[r.i(5)],
      w = 2.6;
    for (const x of [-1, 1]) for (const z of [-1, 1]) post(g, f, (x * w) / 2, z * 0.85, z > 0 ? 2.1 : 2.65, vary(r, t, 0.12));
    g.box(f, 0, 0.55, 0.55, w, 0.1, 0.9, vary(r, PAL.wood[2], 0.1));
    g.box(f, 0, 0, 0.95, w, 0.6, 0.06, vary(r, PAL.wood[1], 0.1));
    const n = 10;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 4; j++) {
        const a = -w / 2 - 0.2 + ((w + 0.4) * i) / n,
          b = a + (w + 0.4) / n,
          z = (q) => -1.05 + (2.5 * q) / 4,
          y = (q) => 2.78 - (0.75 * q) / 4 - 0.1 * Math.sin((Math.PI * q) / 4);
        g.quad(f.p(a, y(j), z(j)), f.p(b, y(j), z(j)), f.p(b, y(j + 1), z(j + 1)), f.p(a, y(j + 1), z(j + 1)), i % 2 ? c : cloth[5], K.cloth);
        if (j === 3)
          g.quad(
            f.p(a, y(4), z(4)),
            f.p(b, y(4), z(4)),
            f.p(b - 0.04, y(4) - 0.26, z(4)),
            f.p(a + 0.04, y(4) - 0.26, z(4)),
            i % 2 ? c : cloth[5],
            K.cloth,
          );
      }
    const goods = [
      () => {
        for (let i = 0; i < 20; i++)
          g.sphere(
            f.p(r.r(-1.1, 1.1), 0.7, r.r(0.25, 0.85)),
            0.09,
            0.09,
            0.09,
            vary(r, r.p([hex(0xcf3a2c), hex(0x86a83c), hex(0xe58a2b)]), 0.1),
            0,
            6,
            4,
          );
      },
      () => {
        for (let i = 0; i < 7; i++) g.sphere(f.p(-1 + i * 0.33, 0.73, 0.55), 0.15, 0.1, 0.24, vary(r, hex(0xc98842), 0.15), 0, 7, 4);
      },
      () => {
        for (let i = 0; i < 8; i++) {
          const x = -1 + i * 0.28;
          g.cyl(
            f,
            x,
            0.65,
            0.4 + (i % 2) * 0.25,
            0.09,
            0.12,
            0.22 + r() * 0.15,
            8,
            vary(r, r.p([PAL.ziegel[2], hex(0x4d7f8a), hex(0xd8cfb8)]), 0.15),
          );
        }
      },
      () => {
        for (let i = 0; i < 8; i++) g.tube(f.p(-1.1 + i * 0.3, 0.72, 0.25), f.p(-1.1 + i * 0.3, 0.72, 0.9), 0.11, vary(r, cloth[r.i(6)], 0.1), 7);
      },
    ];
    r.p(goods)();
    mini.crate(g, f.sub(-1.75, 0, 0.7, r()), r);
    mini.barrel(g, f.sub(1.75, 0, 0.5), r);
    if (r.is(0.7)) mini.sack(g, f.sub(1.3, 0, 1.4), r);
    const l = boxMap(f.sub(0, 2, -0.6));
    P.lantern(g, { at: (u, v, o) => f.p(u, 2.2 + v - 0.3, -0.3 + o) }, 0.9, 0, r);
  },
  cart(g, f, r) {
    const c = PAL.wood[r.i(4)],
      m = boxMap(f);
    g.mk = M.wood;
    for (let i = 0; i < 5; i++) g.box(f, r.r(-0.03, 0.03), 0.62, (i - 2) * 0.205, 2, 0.07, 0.195, vary(r, c, 0.16));
    for (const x of [-0.7, 0.1, 0.8]) g.box(f, x, 0.54, 0, 0.1, 0.08, 1.1, vary(r, PAL.wood[1], 0.1));
    // Bordwände: zwei Bretter, nach außen geneigt, mit Rungen
    for (const e of [-1, 1]) {
      const q = { at: (u, v, o) => f.p(u, 0.69 + v, e * (0.52 + v * 0.28 + o)) };
      for (let k = 0; k < 2; k++) g.hex8([[-1, 0, 0], [1, 0, 0], [1, 1, 0], [-1, 1, 0], [-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]].map(([x, y, z]) => q.at(x * (1 + k * 0.02), k * 0.2 + y * 0.18, (e > 0 ? z : 1 - z) * 0.045)), vary(r, c, 0.16));
      for (const x of [-0.85, 0, 0.85]) g.hex8([[-1, 0, 0], [1, 0, 0], [1, 1, 0], [-1, 1, 0], [-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]].map(([a, y, z]) => q.at(x + a * 0.04, -0.12 + y * 0.62, 0.045 + (e > 0 ? z : 1 - z) * 0.05)), vary(r, PAL.wood[1], 0.1));
      mini.wheel(g, f.sub(0.1, 0, e * 0.76), r, 0.54);
    }
    g.box(f, -1, 0.7, 0, 0.05, 0.36, 1.08, vary(r, c, 0.15));
    g.mk = 0;
    g.tube(f.p(0.1, 0.54, -0.8), f.p(0.1, 0.54, 0.8), 0.04, IRON, 5);
    for (const z of [-0.35, 0.35]) g.tube(f.p(0.9, 0.62, z), f.p(2.3, 0.2, z * 0.8), 0.045, vary(r, c, 0.1), 5);
    g.tube(f.p(1.75, 0.37, -0.31), f.p(1.75, 0.37, 0.31), 0.035, vary(r, c, 0.1), 5);
    g.mk = M.box;
    const k = r.i(3);
    if (k === 0)
      for (let i = 0; i < 110; i++) g.leaf(f.p(r.r(-0.9, 0.9), 0.8 + r() * 0.6, r.r(-0.45, 0.45)), 0.34, [0, 1, 0], vary(r, hay, 0.2), K.solid);
    else if (k === 1) for (let i = 0; i < 3; i++) mini.barrel(g, f.sub(-0.6 + i * 0.6, 0.72, 0), r);
    else
      for (let i = 0; i < 22; i++)
        g.sphere(f.p(r.r(-0.8, 0.8), 0.85 + r() * 0.12, r.r(-0.38, 0.38)), 0.17, 0.14, 0.17, vary(r, hex(0xe07f22), 0.15), 0, 7, 4);
  },
  hay(g, f, r) {
    mini.hay(g, f, r);
    if (r.is(0.6)) mini.hay(g, f.sub(1.5, 0, 0.6, 1), r);
    g.tube(f.p(0.5, 0.2, 0.7), f.p(0.9, 1.8, 0.3), 0.03, PAL.wood[0], 4);
  },
  fountain(g, f, r) {
    const c = PAL.stone[r.i(5)],
      m = roundMap(f, 1.9, 1.9, 1);
    for (let i = 0; i < 2; i++) {
      const q = roundMap(f, 2.3 - i * 0.35, 2.3 - i * 0.35, 1);
      for (let k = 0; k < 20; k++) g.brick(q, (q.L * k) / 20, (q.L * (k + 1)) / 20, -0.3, 0.16 + i * 0.16, -0.6, 0.02, P.stoneC(r, c, 0.7));
    }
    P.stone(g, m, m.L, 0.3, 0.8, [], c, r, { t: 0.28, seg: 0.8 });
    for (let k = 0; k < 20; k++) g.brick(m, (m.L * k) / 20, (m.L * (k + 1)) / 20, 0.8, 0.93, -0.34, 0.08 + r() * 0.02, P.stoneC(r, c, 0.6));
    g.cyl(f, 0, 0.1, 0, 1.65, 1.65, 0.5, 20, hex(0x2f6f78));
    g.cyl(f, 0, 0.4, 0, 0.32, 0.2, 1.3, 8, vary(r, c, 0.1));
    g.cyl(f, 0, 1.6, 0, 0.2, 0.75, 0.25, 12, vary(r, c, 0.1));
    g.cyl(f, 0, 1.84, 0, 0.65, 0.65, 0.02, 12, hex(0x5fa3a8));
    const s = r.i(3);
    if (s === 0) {
      g.cyl(f, 0, 1.85, 0, 0.16, 0.1, 0.6, 8, c);
      g.sphere(f.p(0, 2.7, 0), 0.3, 0.3, 0.3, GOLD, 0, 10, 7);
    } else if (s === 1) {
      g.cyl(f, 0, 1.8, 0, 0.26, 0.13, 0.9, 8, vary(r, c, 0.05));
      g.sphere(f.p(0, 2.85, 0), 0.16, 0.19, 0.16, c);
      g.tube(f.p(0.12, 2.55, 0), f.p(0.5, 2.95, 0.1), 0.05, c);
      g.tube(f.p(0.5, 2.4, 0.1), f.p(0.5, 3.6, 0.1), 0.03, GOLD);
    } else {
      g.sphere(f.p(0, 2.15, 0), 0.22, 0.3, 0.36, c);
      g.cyl(f, 0, 2.2, 0.25, 0.12, 0.09, 0.5, 7, c);
      g.sphere(f.p(0, 2.78, 0.32), 0.12, 0.12, 0.2, c);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      for (let k = 0; k < 4; k++) {
        const t = k / 4,
          u = (k + 1) / 4,
          q = (t) => f.p(Math.sin(a) * (0.7 + t * 0.55), 1.85 + 0.25 * t - 1.45 * t * t, Math.cos(a) * (0.7 + t * 0.55));
        g.tube(q(t), q(u), 0.03, hex(0xbfe0e2), 3);
      }
    }
  },
  lamp(g, f, r) {
    const t = PAL.timber[r.i(5)];
    g.box(f, 0, -0.3, 0, 0.34, 0.5, 0.34, vary(r, PAL.stone[1], 0.1));
    post(g, f, 0, 0, 2.5, t, 0.13);
    P.lantern(g, { at: (u, v, o) => f.p(o, v, u) }, 0, 2.05, r);
    g.tube(f.p(0, 2, 0), f.p(0.36, 2.38, 0), 0.03, t, 4);
  },
  fire(g, f, r) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      g.sphere(f.p(Math.sin(a) * 0.62, 0.08, Math.cos(a) * 0.62), 0.17, 0.14, 0.15, vary(r, PAL.stone[1], 0.2), 0, 6, 4);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      g.tube(f.p(Math.sin(a) * 0.5, 0.05, Math.cos(a) * 0.5), f.p(0, 0.45, 0), 0.07, vary(r, hex(0x3a2619), 0.2));
    }
    for (let i = 0; i < 16; i++) {
      const a = r() * TAU,
        R = r() * 0.22;
      g.leaf(f.p(Math.sin(a) * R, 0.25 + r() * 0.45, Math.cos(a) * R), 0.3, [0, 1, 0], r.p([hex(0xffa028), hex(0xff6a12), hex(0xffd45a)]), K.fire);
    }
    for (const a of [0.5, 2.4, 4.4])
      g.tube(f.sub(0, 0, 0, a).p(-0.6, 0.2, 1.5), f.sub(0, 0, 0, a).p(0.6, 0.2, 1.5), 0.19, vary(r, PAL.wood[1], 0.15), 7);
    g.out.lamps.push([f.x, f.z, 6.5]);
    g.out.smoke.push(f.p(0, 0.8, 0));
    g.out.fire.push([...f.p(0, 0.55, 0), 0]);
  },
  bees(g, f, r) {
    g.box(f, 0, 0.4, 0, 2.3, 0.08, 0.6, PAL.wood[1]);
    for (const x of [-1, 1]) g.box(f, x, 0, 0, 0.1, 0.4, 0.4, PAL.wood[1]);
    for (let i = 0; i < 3; i++) {
      const x = -0.75 + i * 0.75;
      for (let k = 0; k < 5; k++) {
        const R = 0.3 * Math.cos((k / 5) * 1.35);
        g.cyl(f, x, 0.48 + k * 0.12, 0, R, 0.3 * Math.cos(((k + 1) / 5) * 1.35) + 0.02, 0.13, 9, vary(r, hay, 0.12));
      }
      g.box(f, x, 0.5, 0.28, 0.12, 0.08, 0.06, P.DARK);
    }
  },
  scare(g, f, r) {
    post(g, f, 0, 0, 1.9, PAL.wood[1], 0.09);
    g.tube(f.p(-0.75, 1.4, 0), f.p(0.75, 1.45, 0), 0.04, PAL.wood[1]);
    const c = cloth[r.i(5)];
    g.cyl(f, 0, 0.75, 0, 0.36, 0.2, 0.75, 8, c, K.cloth);
    g.sphere(f.p(0, 1.72, 0), 0.2, 0.22, 0.2, hay);
    g.cyl(f, 0, 1.85, 0, 0.36, 0.34, 0.04, 9, PAL.wood[1]);
    g.cyl(f, 0, 1.88, 0, 0.2, 0.06, 0.32, 8, PAL.wood[1]);
    for (const x of [-0.7, 0.7]) for (let i = 0; i < 6; i++) g.leaf(f.p(x, 1.4, 0), 0.22, [0, 1, 0], hay, K.cloth);
  },
  sign(g, f, r) {
    post(g, f, 0, 0, 2.1, PAL.timber[r.i(5)]);
    for (let i = 0; i < 3; i++) {
      const q = f.sub(0, 1.25 + i * 0.3, 0, r.r(-1.3, 1.3)),
        m = boxMap(q),
        c = vary(r, PAL.wood[r.i(4)], 0.1);
      g.hx(m, -0.15, 0.6, 0, 0.22, 0.05, 0.11, c);
      g.hex8(
        [
          [0.6, 0, 0.05],
          [0.76, 0.11, 0.05],
          [0.76, 0.11, 0.05],
          [0.6, 0.22, 0.05],
          [0.6, 0, 0.11],
          [0.76, 0.11, 0.11],
          [0.76, 0.11, 0.11],
          [0.6, 0.22, 0.11],
        ].map((p) => q.p(...p)),
        c,
      );
    }
    mini.bush(g, f.sub(0.3, -0.15, -0.3), r);
  },
  boat(g, f, r) {
    const c = PAL.wood[r.i(3)],
      n = 9,
      W = (t) => 0.62 * Math.sqrt(Math.max(0, 1 - t * t * 0.98));
    for (let i = 0; i < n; i++) {
      const a = -1 + (2 * i) / n,
        b = -1 + (2 * (i + 1)) / n;
      for (const s of [-1, 1])
        for (let k = 0; k < 3; k++) {
          const q = (t, k) => f.p(t * 1.7, -0.12 + k * 0.17 + t * t * 0.16, s * W(t) * (0.55 + k * 0.15));
          g.quad(q(a, k), q(b, k), q(b, k + 1), q(a, k + 1), vary(r, k === 2 ? cloth[r.i(1) + 1] : c, 0.12));
        }
      g.quad(
        f.p(a * 1.7, -0.02, -W(a) * 0.6),
        f.p(b * 1.7, -0.02, -W(b) * 0.6),
        f.p(b * 1.7, -0.02, W(b) * 0.6),
        f.p(a * 1.7, -0.02, W(a) * 0.6),
        vary(r, c, 0.1),
        0,
        null,
        null,
        [0, 1, 0],
      );
    }
    for (const x of [-0.7, 0.4]) g.box(f, x, 0.2, 0, 0.25, 0.06, 1, c);
    g.tube(f.p(-0.6, 0.34, -1.1), f.p(0.5, 0.36, 0.9), 0.035, PAL.wood[2], 4);
  },
  shrine(g, f, r) {
    const c = PAL.stone[r.i(5)];
    for (let i = 0; i < 3; i++) g.box(f, 0, i * 0.18 - 0.2, 0, 1.3 - i * 0.25, 0.36, 1.3 - i * 0.25, vary(r, c, 0.1));
    g.box(f, 0, 0.5, 0, 0.4, 1.3, 0.4, vary(r, c, 0.1));
    g.box(f, 0, 1.8, 0, 0.7, 0.16, 0.7, vary(r, c, 0.1));
    g.box(f, 0, 1.95, 0, 0.16, 1.1, 0.16, c);
    g.box(f, 0, 2.5, 0, 0.75, 0.16, 0.16, c);
    mini.pot(g, f.sub(0.55, 0.1, 0.5), r);
    mini.pot(g, f.sub(-0.55, 0.1, 0.5), r);
  },
};
export const DECOS = {
  well: 'Brunnen',
  fountain: 'Springbrunnen',
  stall: 'Marktstand',
  cart: 'Karren',
  lamp: 'Laterne',
  fire: 'Lagerfeuer',
  hay: 'Heuhaufen',
  bees: 'Bienenkörbe',
  scare: 'Vogelscheuche',
  sign: 'Wegweiser',
  boat: 'Boot',
  shrine: 'Steinkreuz',
};
// Felder: Reihen passen sich dem Rechteck und dem Boden an
export function field(it, ctx) {
  const g = new ctx.G(it.seed),
    r = rng(it.seed, 3),
    k = it.crop || ['weizen', 'kohl', 'wein', 'kuerbis', 'lavendel', 'sonne'][it.seed % 6],
    [w, d] = [it.w, it.d],
    alongX = w >= d,
    L = alongX ? w : d,
    W = alongX ? d : w,
    f = new Frame(it.x, 0, it.z, it.rot + (alongX ? 0 : Math.PI / 2)),
    gap = { weizen: 0.42, kohl: 0.8, wein: 1.7, kuerbis: 1.3, lavendel: 0.85, sonne: 0.9 }[k],
    n = Math.max(1, Math.floor(W / gap));
  const at = (x, z) => {
    const p = f.p(x, 0, z),
      y = ctx.h(p[0], p[2]);
    return y < -0.35 || !ctx.open(p[0], p[2]) ? null : new Frame(p[0], y, p[2], f.r);
  };
  for (let i = 0; i < n; i++) {
    const z = ((i + 0.5) * W) / n - W / 2;
    const st = { weizen: 0.24, kohl: 0.6, wein: 0.55, kuerbis: 1.2, lavendel: 0.32, sonne: 0.6 }[k];
    if (k === 'wein') {
      for (let x = -L / 2 + 0.2; x < L / 2; x += 2.2) {
        const q = at(x, z);
        if (q) post(g, q, 0, 0, 1.6, vary(r, PAL.wood[1], 0.15), 0.08);
      }
    }
    for (let x = -L / 2 + 0.2; x < L / 2 - 0.1; x += st) {
      const q = at(x + r.r(-0.08, 0.08), z + r.r(-0.06, 0.06));
      if (!q) continue;
      if (k === 'weizen') {
        for (let j = 0; j < 4; j++) {
          const a = r.r(-0.16, 0.16),
            b = r.r(-0.16, 0.16),
            h = r.r(0.75, 1.0),
            c = vary(r, hex(0xd9ac4a), 0.2);
          g.quad(q.p(a - 0.03, 0, b), q.p(a + 0.03, 0, b), q.p(a + 0.02, h, b), q.p(a - 0.02, h, b), c, K.cloth, null, null, [0, 1, 0]);
          g.quad(
            q.p(a - 0.05, h - 0.05, b),
            q.p(a, h - 0.1, b + 0.02),
            q.p(a + 0.05, h, b),
            q.p(a, h + 0.18, b),
            c.map((v) => v * 1.2),
            K.cloth,
            null,
            null,
            [0, 1, 0],
          );
        }
      } else if (k === 'kohl') {
        const c = r.is(0.25) ? hex(0x7a4a86) : hex(0x7fa85a);
        g.sphere(q.p(0, 0.14, 0), 0.15, 0.15, 0.15, c, 0, 6, 4);
        for (let j = 0; j < 8; j++) {
          const a = j * 0.8;
          g.leaf(
            q.p(Math.sin(a) * 0.2, 0.1, Math.cos(a) * 0.2),
            0.32,
            [Math.sin(a) * 0.4, 0.9, Math.cos(a) * 0.4],
            vary(
              r,
              c.map((v) => v * 0.8),
              0.2,
            ),
            K.solid,
          );
        }
      } else if (k === 'wein') {
        g.puff(q.p(0, 1.05, 0), 0.42, 26, hex(0x5b8230), 0.26);
        if (r.is(0.7)) for (let j = 0; j < 5; j++) g.sphere(q.p(r.r(-0.12, 0.12), 0.7 + j * 0.06, 0.3), 0.055, 0.055, 0.055, hex(0x56305f), 0, 5, 3);
      } else if (k === 'kuerbis') {
        const s = r.r(0.16, 0.34);
        g.sphere(q.p(0, s * 0.75, 0), s, s * 0.8, s, vary(r, hex(0xe07a1f), 0.15), 0, 9, 6);
        g.cyl(q, 0, s * 1.45, 0, 0.04, 0.03, 0.12, 5, P.LEAF);
        for (let j = 0; j < 7; j++) g.leaf(q.p(r.r(-0.6, 0.6), 0.08, r.r(-0.45, 0.45)), 0.34, [0, 1, 0], vary(r, P.LEAF, 0.25), K.solid);
      } else if (k === 'lavendel') {
        for (let j = 0; j < 7; j++) {
          const a = r.r(-0.17, 0.17),
            b = r.r(-0.2, 0.2),
            h = r.r(0.35, 0.55);
          g.quad(
            q.p(a - 0.04, 0, b),
            q.p(a + 0.04, 0, b),
            q.p(a + 0.03, h * 0.6, b),
            q.p(a - 0.03, h * 0.6, b),
            hex(0x6f8a5a),
            K.cloth,
            null,
            null,
            [0, 1, 0],
          );
          g.quad(
            q.p(a - 0.05, h * 0.6, b),
            q.p(a + 0.05, h * 0.6, b),
            q.p(a + 0.02, h, b),
            q.p(a - 0.02, h, b),
            vary(r, hex(0x7d5cc0), 0.2),
            K.cloth,
            null,
            null,
            [0, 1, 0],
          );
        }
      } else {
        const h = r.r(1.3, 1.8);
        g.tube(q.p(0, 0, 0), q.p(0.05, h, 0.05), 0.03, P.LEAF, 4);
        for (let j = 0; j < 4; j++) g.leaf(q.p(r.r(-0.15, 0.15), h * r.r(0.3, 0.8), r.r(-0.15, 0.15)), 0.34, [0, 1, 0], P.LEAF, K.cloth);
        const c = q.p(0.05, h, 0.1);
        for (let j = 0; j < 9; j++) {
          const a = (j / 9) * TAU;
          g.leaf([c[0] + Math.sin(a) * 0.17, c[1] + Math.cos(a) * 0.17, c[2] + 0.03], 0.2, [0, 0.5, 0.8], hex(0xf0b51d), K.cloth);
        }
        g.sphere(c, 0.11, 0.11, 0.06, hex(0x4d2d16), 0, 7, 4);
      }
    }
  }
  // Flechtzaun nur an den freien Seiten
  const hw = L / 2 + 0.25,
    hd = W / 2 + 0.25;
  for (const m of rectSides(f, hw, hd, 0)) {
    for (let u = 0; u < m.L; u += 1.4) {
      const a = m.at(u, 0, 0),
        b = m.at(Math.min(m.L, u + 1.4), 0, 0);
      if (!ctx.open(a[0], a[2]) || !ctx.open(b[0], b[2])) continue;
      const ya = ctx.h(a[0], a[2]),
        yb = ctx.h(b[0], b[2]);
      if (ya < -0.4 || yb < -0.4) continue;
      g.box(new Frame(a[0], ya - 0.2, a[2], r()), 0, 0, 0, 0.11, 1.05, 0.11, vary(r, PAL.wood[1], 0.2));
      if (u > m.L * 0.4 && u < m.L * 0.4 + 1.4) continue;
      for (const y of [0.32, 0.64]) g.tube([a[0], ya + y, a[2]], [b[0], yb + y + r.r(-0.05, 0.05), b[2]], 0.04, vary(r, PAL.wood[3], 0.2), 4);
    }
  }
  return g;
}
