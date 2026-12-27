// Marktleute: Händlerstände in vielen Sorten und Backöfen im Freien.
import { hex, vary, rng, lerp, TAU } from './util.js';
import { flag, roof } from './build2.js';
import { mini } from './props.js';
import { haenger, gedeck } from './zierde-fest.js';
import * as Z from './zierde-teile.js';
const { K, P, PAL, IRON, GOLD, dreh, ast, balken, holz, steinig, mal, tuch, zacken } = Z;
export const STAND = [['obst', 'Obst'], ['gemuese', 'Gemüse'], ['brot', 'Brot'], ['kaese', 'Käse'], ['fisch', 'Fisch'], ['fleisch', 'Wurst'], ['blumen', 'Blumen'], ['tuch', 'Tuch'], ['toepfe', 'Töpfe'], ['gewuerz', 'Gewürze'], ['honig', 'Honig'], ['spiel', 'Spielzeug']],
  BAU = [[null, 'Zufall'], ['pult', 'Schrägdach'], ['giebel', 'Giebel'], ['huette', 'Hütte'], ['schirm', 'Schirm'], ['karren', 'Karren']],
  OFEN = [['lehm', 'Lehmofen'], ['haus', 'Backhaus'], ['doppel', 'Doppelofen'], ['pizza', 'Kuppel']];
const FRUCHT = [0xc7402e, 0x86a83c, 0xe58a2b, 0xe6bf3a, 0x7a3f6a, 0xd97a5a].map(hex),
  BROT = [0xc98842, 0xb8742f, 0xd9a860, 0x9a5f2c].map(hex),
  KAESE = [0xe9c25a, 0xf0d88a, 0xd99a3a, 0xb8482e].map(hex),
  GEWUERZ = [0xc8472a, 0xe0a32a, 0x7f6a2a, 0x8a4a2a, 0xd9742a, 0x5f7a3a].map(hex),
  kugel = (g, f, x, y, z, a, b, c, col, n = 7) => g.sphere(f.p(x, y, z), a, b, c, col, 0, n, 5);
// flache Kiste mit Ware, zum Kunden geneigt
function auslage(g, f, x, y, z, w, d, r, S, fn) {
  const F = Z.kipp(f.sub(x, y + 0.11, z), -0.3, 0, 0),
    c = vary(r, S.wc, 0.12);
  holz(g, () => {
    g.box(f, x, y, z - d * 0.4, w - 0.04, 0.2, 0.04, mal(c, 0.8));
    g.box(F, 0, 0, 0, w, 0.03, d, mal(c, 0.6));
    for (const e of [-1, 1]) g.box(F, 0, 0, e * (d / 2 - 0.015), w, 0.13, 0.03, c), g.box(F, e * (w / 2 - 0.015), 0, 0, 0.03, 0.13, d, mal(c, 0.9));
  });
  fn(F, w - 0.08, d - 0.08);
}
// Reihen gleicher Ware in einem Feld
const reihen = (w, d, s, fn) => {
  const n = Math.max(1, Math.round(w / s)),
    m = Math.max(1, Math.round(d / s));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) fn(((i + 0.5) / n - 0.5) * w, ((j + 0.5) / m - 0.5) * d, i, j);
};
// Früchte und Gemüse, je Art eine eigene Form
const PFLANZE = [
  (g, F, x, z, r, c) => kugel(g, F, x, 0.09, z, 0.055, 0.052, 0.055, vary(r, c, 0.13), 7),
  (g, F, x, z, r) => {
    // Kohl
    kugel(g, F, x, 0.11, z, 0.085, 0.075, 0.085, vary(r, hex(0x9ab86a), 0.1), 7);
    for (let i = 0; i < 4; i++) g.leaf(F.p(x + Math.sin(i * 1.57) * 0.06, 0.12, z + Math.cos(i * 1.57) * 0.06), 0.11, [Math.sin(i * 1.57) * 0.6, 0.8, Math.cos(i * 1.57) * 0.6], vary(r, hex(0x6f9a48), 0.15), K.solid);
  },
  (g, F, x, z, r) => {
    // Möhren mit Kraut
    ast(g, F, [[x, 0.08, z - 0.07, 0.022], [x, 0.09, z + 0.08, 0.005]], 5, vary(r, hex(0xe07a28), 0.12));
    g.leaf(F.p(x, 0.12, z - 0.1), 0.1, [0, 1, 0], hex(0x5c8f3a), K.solid);
  },
  (g, F, x, z, r) => {
    // Lauch
    ast(g, F, [[x, 0.09, z + 0.1, 0.024], [x, 0.09, z, 0.02], [x, 0.11, z - 0.1, 0.035, 0.012]], 5, (i) => (i ? hex(0x5f8a3f) : hex(0xeef0dc)));
  },
  (g, F, x, z, r) => {
    // Kürbis
    dreh(g, F, [[0.03, 0.05], [0.09, 0.07], [0.1, 0.12], [0.06, 0.17], [0, 0.16]], 12, vary(r, hex(0xdd7a22), 0.12), { x, z, falt: 0.12, nf: 6 });
    g.tube(F.p(x, 0.16, z), F.p(x + 0.02, 0.21, z), 0.014, hex(0x6a7a3a), 4);
  },
  (g, F, x, z, r) => {
    // Trauben
    for (let i = 0; i < 7; i++) kugel(g, F, x + r.r(-0.04, 0.04), 0.07 + r() * 0.05, z + r.r(-0.06, 0.06), 0.028, 0.028, 0.028, vary(r, hex(0x5f3a6e), 0.16), 5);
    g.leaf(F.p(x, 0.15, z - 0.05), 0.08, [0, 1, 0], hex(0x6f9a48), K.solid);
  },
];
function fisch(g, F, x, y, z, s, r, k = 0) {
  const c = vary(r, r.p([hex(0x9fb4bd), hex(0x7f98a6), hex(0xc98f80), hex(0xb8b79a)]), 0.1),
    q = (u, v, w) => (k ? [x + v, y - u, z + w] : [x + w, y + v, z + u]);
  ast(g, F, [[...q(-0.17 * s, 0, 0), 0.012 * s], [...q(-0.09 * s, 0, 0), 0.05 * s, 0.028 * s], [...q(0.02 * s, 0, 0), 0.055 * s, 0.032 * s], [...q(0.12 * s, 0, 0), 0.018 * s, 0.014 * s], [...q(0.2 * s, 0, 0), 0.06 * s, 0.006 * s]], 7, (i, j) => (j < 3 ? mal(c, 1.2) : c));
}
const topf = (g, f, x, y, z, s, r) => Z.krug(g, f, x, y, z, s, r);
// Ware auf der Theke im Feld ±W, z0 bis z1, Höhe y. hoch: Stange über der Theke für Hängendes, wand: hinten Regal
const WARE = {
  obst(g, f, o, r, S) {
    const n = Math.round((2 * o.W) / 0.46),
      a = r.i(6);
    for (let i = 0; i < n; i++) auslage(g, f, lerp(-o.W, o.W, (i + 0.5) / n), o.y, (o.z0 + o.z1) / 2, (2 * o.W) / n - 0.03, o.z1 - o.z0, r, S, (F, w, d) => reihen(w, d, i % 4 === 2 ? 0.16 : 0.115, (x, z) => PFLANZE[i % 4 === 2 ? 5 : 0](g, F, x, z, r, FRUCHT[(a + i) % 6])));
    for (const e of [-1, 1]) Z.korb(g, f, e * (o.W - 0.25), 0, o.z1 + 0.32, 0.24, 0.3, r), haufen(g, f, e * (o.W - 0.25), 0.27, o.z1 + 0.32, 0.2, r, FRUCHT[(a + 3 + e) % 6]);
  },
  gemuese(g, f, o, r, S) {
    const n = Math.round((2 * o.W) / 0.46),
      a = r.i(5);
    for (let i = 0; i < n; i++) auslage(g, f, lerp(-o.W, o.W, (i + 0.5) / n), o.y, (o.z0 + o.z1) / 2, (2 * o.W) / n - 0.03, o.z1 - o.z0, r, S, (F, w, d) => reihen(w, d, [0.17, 0.1, 0.09, 0.2, 0.115][(a + i) % 5], (x, z) => PFLANZE[[1, 2, 3, 4, 0][(a + i) % 5]](g, F, x, z, r, r.p([hex(0xb8322a), hex(0x7a3f6a), hex(0xd8c8a0)]))));
    for (let i = 0; i < 3; i++) PFLANZE[4](g, { p: (x, y, z) => f.p(-o.W + 0.3 + i * 0.3 + (x - 9) * 2.2, (y - 0.05) * 2.2, o.z1 + 0.3 + (z - 9) * 2.2) }, 9, 9, r);
    mini.sack(g, f.sub(o.W - 0.3, 0, o.z1 + 0.35), r);
    for (let i = 0; i < 6; i++) knolle(g, f, o.x0 - (i * 2 * o.x0) / 5, o.hoch - 0.12, o.zh, r, i);
  },
  brot(g, f, o, r) {
    const l = r.i(3);
    reihen(2 * o.W - 0.1, o.z1 - o.z0, 0.27, (x, z, i, j) => {
      const c = vary(r, BROT[(i + l) % 4], 0.1),
        Y = o.y,
        zz = (o.z0 + o.z1) / 2 + z;
      if ((i + l) % 4 === 0) ast(g, f, [[x, Y + 0.05, zz - 0.14, 0.03], [x, Y + 0.07, zz, 0.065, 0.06], [x, Y + 0.05, zz + 0.14, 0.03]], 8, (a, b) => (b === 2 && a % 2 ? hex(0xeed6a4) : c));
      else if ((i + l) % 4 === 1) kugel(g, f, x, Y + 0.05, zz, 0.12, 0.085, 0.12, c, 9), g.beam({ at: (u, v, e) => f.p(x + u, Y + 0.128 + e, zz + v) }, -0.06, -0.05, 0.06, 0.05, 0.02, 0, 0.012, hex(0xf0dcb0));
      else if ((i + l) % 4 === 2) for (let q = 0; q < 4; q++) kugel(g, f, x + (q % 2 ? 0.055 : -0.055), Y + 0.035, zz + (q < 2 ? 0.055 : -0.055), 0.052, 0.045, 0.052, c, 6);
      else g.arc({ at: (u, v, e) => f.p(x + u, Y + 0.01 + e, zz + v) }, 0, 0, 0.05, 0.11, 0, TAU, 9, 0, 0.055, c);
    });
    // Brezeln an der Stange, Stangenbrote im Korb
    for (let i = 0; i < 7; i++) {
      const m = { at: (u, v, e) => f.p(o.x0 - (i * 2 * o.x0) / 6 + u, o.hoch - 0.14 + v, o.zh + e) };
      g.arc(m, -0.04, 0, 0.035, 0.06, 0.3, 5.2, 7, -0.018, 0.018, BROT[1]);
      g.arc(m, 0.04, 0, 0.035, 0.06, -2.1, 2.8, 7, -0.018, 0.018, BROT[1]);
    }
    Z.korb(g, f, o.W - 0.28, 0, o.z1 + 0.32, 0.22, 0.42, r);
    for (let i = 0; i < 7; i++) ast(g, f, [[o.W - 0.28 + Math.sin(i) * 0.06, 0.2, o.z1 + 0.32 + Math.cos(i) * 0.06, 0.04], [o.W - 0.28 + Math.sin(i) * 0.14, 0.78 + r() * 0.1, o.z1 + 0.32 + Math.cos(i) * 0.14, 0.035]], 6, vary(r, BROT[0], 0.14));
    mini.sack(g, f.sub(-o.W + 0.3, 0, o.z1 + 0.33), r);
  },
  kaese(g, f, o, r, S) {
    const n = Math.round((2 * o.W) / 0.42);
    for (let i = 0; i < n; i++) {
      const x = lerp(-o.W, o.W, (i + 0.5) / n),
        R = r.r(0.13, 0.19),
        c = r.p(KAESE),
        m = 1 + r.i(3);
      for (let j = 0; j < m; j++) dreh(g, f, [[R * 0.94, o.y + j * 0.12], [R, o.y + 0.02 + j * 0.12], [R, o.y + 0.09 + j * 0.12], [R * 0.93, o.y + 0.115 + j * 0.12], [0, o.y + 0.115 + j * 0.12]], 12, vary(r, c, 0.07), { x, z: o.z0 + 0.22 });
      // angeschnittenes Stück davor
      const z = o.z1 - 0.2;
      g.box(f, x, o.y, z, 0.3, 0.02, 0.24, S.wc);
      for (let a = 0; a < 4; a++) {
        const q = [0.4 + a * 0.55, 0.9 + a * 0.55].map((b) => [Math.sin(b) * 0.13, Math.cos(b) * 0.13]);
        g.hex8([[x, o.y + 0.02, z], [x + q[0][0], o.y + 0.02, z + q[0][1]], [x + q[0][0], o.y + 0.1, z + q[0][1]], [x, o.y + 0.1, z], [x, o.y + 0.02, z - 0.004], [x + q[1][0], o.y + 0.02, z + q[1][1]], [x + q[1][0], o.y + 0.1, z + q[1][1]], [x, o.y + 0.1, z - 0.004]].map((p) => f.p(...p)), vary(r, c, 0.05));
      }
    }
    // Laibe zum Rollen und Käse am Band
    for (const e of [-1, 1]) dreh(g, Z.kipp(f.sub(e * (o.W - 0.35), 0, o.z1 + 0.2), -0.25), [[0.27, 0], [0.29, 0.03], [0.29, 0.14], [0.27, 0.17], [0, 0.17]], 14, vary(r, KAESE[r.i(3)], 0.06));
    for (let i = 0; i < 6; i++) {
      const x = o.x0 - (i * 2 * o.x0) / 5;
      g.tube(f.p(x, o.hoch, o.zh), f.p(x, o.hoch - 0.12, o.zh), 0.007, Z.SEIL, 3);
      dreh(g, f, [[0, o.hoch - 0.34], [0.07, o.hoch - 0.28], [0.075, o.hoch - 0.2], [0.025, o.hoch - 0.15], [0.035, o.hoch - 0.12], [0, o.hoch - 0.1]], 8, hex(0xe6cf8a), { x, z: o.zh });
    }
  },
  fisch(g, f, o, r, S) {
    const n = Math.round((2 * o.W) / 0.52);
    for (let i = 0; i < n; i++)
      auslage(g, f, lerp(-o.W, o.W, (i + 0.5) / n), o.y, (o.z0 + o.z1) / 2, (2 * o.W) / n - 0.03, o.z1 - o.z0, r, S, (F, w, d) => {
        // Eis, Farn und Fische
        for (let k = 0; k < 26; k++) kugel(g, F, r.r(-0.5, 0.5) * w, 0.05, r.r(-0.5, 0.5) * d, 0.035, 0.025, 0.035, vary(r, hex(0xe3eff0), 0.05), 4);
        reihen(w, d - 0.1, i % 3 === 1 ? 0.2 : 0.13, (x, z, a, b) => (i % 3 === 1 ? b % 2 === 0 && krebs(g, F, x, z, r) : (b * 0.13) % 0.36 < 0.13 && fisch(g, F, x, 0.095, z + 0.1, 1, r)));
      });
    for (let i = 0; i < 7; i++) {
      const x = o.x0 - (i * 2 * o.x0) / 6;
      g.tube(f.p(x, o.hoch, o.zh), f.p(x, o.hoch - 0.1, o.zh), 0.007, Z.SEIL, 3);
      fisch(g, f, x, o.hoch - 0.3, o.zh, 1.15, r, 1);
    }
    for (const e of [-1, 1]) {
      Z.eimer(g, f, e * (o.W - 0.25), 0, o.z1 + 0.3, r, S.wc, 1);
      for (let i = 0; i < 3; i++) fisch(g, f, e * (o.W - 0.25) + (i - 1) * 0.07, 0.28, o.z1 + 0.3, 0.8, r, 1);
    }
  },
  fleisch(g, f, o, r, S) {
    for (let i = 0; i < 9; i++) {
      const x = o.x0 - (i * 2 * o.x0) / 8,
        c = vary(r, r.p([hex(0x9a4030), hex(0x7a3428), hex(0xb05a42)]), 0.1);
      if (i % 3 === 1) {
        // Schinken
        dreh(g, f, [[0, o.hoch - 0.52], [0.1, o.hoch - 0.46], [0.13, o.hoch - 0.36], [0.08, o.hoch - 0.2], [0.03, o.hoch - 0.12], [0.035, o.hoch - 0.06], [0, o.hoch - 0.04]], 9, (j) => (j > 3 ? hex(0xeadfc6) : c), { x, z: o.zh });
      } else for (let k = 0; k < 3; k++) ast(g, f, [[x - 0.05, o.hoch - 0.02, o.zh, 0.012], [x - 0.07, o.hoch - 0.14 - k * 0.12, o.zh, 0.026], [x, o.hoch - 0.24 - k * 0.12, o.zh, 0.028], [x + 0.07, o.hoch - 0.14 - k * 0.12, o.zh, 0.026], [x + 0.05, o.hoch - 0.02, o.zh, 0.012]], 6, c);
    }
    reihen(2 * o.W - 0.2, o.z1 - o.z0, 0.34, (x, z, i, j) => {
      const Y = o.y,
        zz = (o.z0 + o.z1) / 2 + z,
        c = vary(r, r.p([hex(0x9a4030), hex(0xb8604a), hex(0x7a3428)]), 0.1);
      g.box(f, x, Y, zz, 0.3, 0.02, 0.26, vary(r, S.wc, 0.1));
      if ((i + j) % 3 === 0) for (let k = 0; k < 4; k++) ast(g, f, [[x - 0.12, Y + 0.045, zz + (k - 1.5) * 0.06, 0.012], [x, Y + 0.05, zz + (k - 1.5) * 0.06 + 0.01, 0.028], [x + 0.12, Y + 0.045, zz + (k - 1.5) * 0.06, 0.012]], 6, c);
      else if ((i + j) % 3 === 1) ast(g, f, [[x - 0.13, Y + 0.09, zz, 0.075], [x + 0.13, Y + 0.09, zz, 0.075]], 10, c), g.arc({ at: (u, v, e) => f.p(x + 0.131 + e, Y + 0.09 + v, zz + u) }, 0, 0, 0, 0.06, 0, TAU, 9, 0, 0.004, hex(0xe0a08a));
      else ast(g, f, [[x - 0.12, Y + 0.05, zz, 0.05, 0.04], [x, Y + 0.08, zz, 0.1, 0.07], [x + 0.12, Y + 0.06, zz, 0.05, 0.04]], 8, c);
    });
    P.cask(g, f.sub(o.W - 0.35, 0, o.z1 + 0.42), r, vary(r, S.wc, 0.1));
  },
  blumen(g, f, o, r, S) {
    const n = Math.round((2 * o.W) / 0.34),
      t = [[o.z0 + 0.14, 0.2], [o.z1 - 0.16, 0]];
    for (const [z, h] of t) {
      if (h) holz(g, () => g.box(f, 0, o.y, z, 2 * o.W - 0.06, h, 0.26, vary(r, S.wc, 0.1)));
      for (let i = 0; i < n; i++) strauss(g, f, lerp(-o.W, o.W, (i + 0.5) / n), o.y + h, z, 0.1, 0.17, r);
    }
    const m = Math.round((2 * o.W) / 0.42);
    for (let i = 0; i < m; i++) strauss(g, f, lerp(-o.W, o.W, (i + 0.5) / m), 0, o.z1 + 0.3 + (i % 2) * 0.1, 0.15, 0.32 + r() * 0.08, r, 1.35);
    for (let i = 0; i < 4; i++) {
      // Kränze an der Stange
      const x = lerp(-o.W, o.W, (i + 0.5) / 4),
        c = r.p(P.FLOWERS);
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * TAU,
          p = f.p(x + Math.sin(a) * 0.13, o.hoch - 0.2 + Math.cos(a) * 0.13, o.zh);
        g.leaf(p, 0.11, [0, 0.4, 1], vary(r, hex(0x55803a), 0.2), K.solid);
        if (k % 2) Z.blume(g, [p[0], p[1] + 0.02, p[2]], c, r, 0.09);
      }
    }
  },
  tuch(g, f, o, r) {
    const n = Math.round((2 * o.W) / 0.3);
    for (let i = 0; i < n; i++) {
      const x = lerp(-o.W, o.W, (i + 0.5) / n),
        m = 2 + r.i(3);
      if (i % 3 === 1) {
        // gefaltete Stapel
        for (let j = 0; j < m + 1; j++) for (const z of [0.18, 0.5]) if (z < o.z1 - o.z0) g.box(f, x + r.r(-0.01, 0.01), o.y + j * 0.055, o.z0 + z, 0.24, 0.05, 0.26, vary(r, r.p(Z.TUCH), 0.12));
      } else for (let j = 0; j < m; j++) Z.rolle(g, f, [x + (j - (m - 1) / 2) * 0.1, o.y + 0.055 + (j % 2) * 0.08, o.z0 + 0.03], [x + (j - (m - 1) / 2) * 0.1, o.y + 0.055 + (j % 2) * 0.08, o.z1 - 0.05], 0.055, r.p(Z.TUCH), r);
    }
    // Bahnen über der Kante und an der Stange
    for (let i = 0; i < 5; i++) {
      const x = lerp(-o.W, o.W, (i + 0.5) / 5),
        c = r.p(Z.TUCH),
        c2 = r.is(0.5) ? GOLD : Z.LEINEN,
        w = 0.17;
      if (i % 2) tuch(g, (u, v) => f.p(x + (u - 0.5) * 2 * w, o.hoch - v * 0.62, o.zh + Math.sin(u * 9 + i) * 0.03), 6, 5, (a, b) => (b > 3 ? c2 : c));
      else tuch(g, (u, v) => ((q) => f.p(x + (u - 0.5) * 2 * w, q < 0.3 ? o.y + 0.03 : o.y + 0.03 - (q - 0.3), q < 0.3 ? o.z1 + 0.05 - 0.3 + q : o.z1 + 0.06 + Math.sin(u * 8) * 0.015))(v * 0.85), 5, 8, (a, b) => (b === 6 ? c2 : a === 2 && i === 2 ? c2 : c));
    }
    const e = f.sub(o.W - 0.3, 0, o.z1 + 0.35);
    Z.korb(g, e, 0, 0, 0, 0.22, 0.3, r);
    for (let i = 0; i < 6; i++) g.tube(e.p(Math.sin(i) * 0.08, 0.1, Math.cos(i) * 0.08), e.p(Math.sin(i) * 0.16, 0.7 + r() * 0.2, Math.cos(i) * 0.16), 0.05, vary(r, r.p(Z.TUCH), 0.1), 7);
  },
  toepfe(g, f, o, r) {
    reihen(2 * o.W - 0.06, o.z1 - o.z0, 0.29, (x, z) => topf(g, f, x + r.r(-0.02, 0.02), o.y, (o.z0 + o.z1) / 2 + z, r.r(0.5, 0.85), r));
    const n = Math.round((2 * o.W) / 0.42);
    for (let i = 0; i < n; i++) topf(g, f, lerp(-o.W, o.W, (i + 0.5) / n), 0, o.z1 + 0.28 + (i % 2) * 0.12, r.r(1.0, 1.45), r);
    for (let i = 0; i < 6; i++) {
      // Teller und Krüge an der Stange
      const x = o.x0 - (i * 2 * o.x0) / 5;
      g.tube(f.p(x, o.hoch, o.zh), f.p(x, o.hoch - 0.08, o.zh), 0.007, Z.SEIL, 3);
      topf(g, f, x, o.hoch - 0.3, o.zh, 0.55, r);
    }
  },
  gewuerz(g, f, o, r, S) {
    reihen(2 * o.W - 0.06, o.z1 - o.z0, 0.27, (x, z, i, j) => {
      const c = vary(r, GEWUERZ[(i * 2 + j * 3) % 6], 0.08),
        zz = (o.z0 + o.z1) / 2 + z;
      dreh(g, f, [[0.09, o.y], [0.12, o.y + 0.11], [0.125, o.y + 0.13], [0.105, o.y + 0.12]], 9, vary(r, Z.JUTE, 0.1), { x, z: zz });
      g.cyl(f, x, o.y + 0.11, zz, 0.108, 0.01, 0.12, 9, c);
    });
    for (let i = 0; i < 3; i++) {
      const x = -o.W + 0.32 + i * 0.52;
      dreh(g, f, [[0.2, 0], [0.25, 0.14], [0.22, 0.36], [0.26, 0.42], [0.21, 0.4]], 10, vary(r, hex(0xc0a878), 0.1), { x, z: o.z1 + 0.32, falt: 0.03, nf: 5 });
      g.cyl(f, x, 0.36, o.z1 + 0.32, 0.2, 0.03, 0.12, 9, GEWUERZ[(i + 1) % 6]);
    }
    // Kräuterbüschel und Schoten
    for (let i = 0; i < 9; i++) {
      const x = o.x0 - (i * 2 * o.x0) / 8;
      if (i % 3 === 1) for (let k = 0; k < 6; k++) ast(g, f, [[x + (k % 2 ? 0.02 : -0.02), o.hoch - 0.05 - k * 0.055, o.zh, 0.016], [x + (k % 2 ? 0.07 : -0.07), o.hoch - 0.12 - k * 0.055, o.zh + 0.02, 0.004]], 4, vary(r, hex(0xc0281e), 0.1));
      else {
        const c = r.p([hex(0x6f8a4a), hex(0x8a7fa8), hex(0x9aa86a)]);
        for (let k = 0; k < 7; k++) g.leaf(f.p(x + r.r(-0.05, 0.05), o.hoch - 0.12 - r() * 0.2, o.zh + r.r(-0.04, 0.04)), 0.14, [0, 0.3, 1], vary(r, c, 0.2), K.solid);
      }
    }
    // Waage
    const X = 0.1,
      y = o.y + 0.02;
    g.cyl(f, X, y, o.z1 - 0.12, 0.07, 0.05, 0.02, 9, GOLD);
    g.tube(f.p(X, y, o.z1 - 0.12), f.p(X, y + 0.42, o.z1 - 0.12), 0.012, GOLD, 5);
    g.tube(f.p(X - 0.2, y + 0.38, o.z1 - 0.12), f.p(X + 0.2, y + 0.4, o.z1 - 0.12), 0.01, GOLD, 4);
    for (const e of [-1, 1]) {
      for (const q of [-0.06, 0.06]) g.tube(f.p(X + e * 0.2, y + 0.39, o.z1 - 0.12), f.p(X + e * 0.2 + q, y + 0.2, o.z1 - 0.12), 0.005, GOLD, 3);
      dreh(g, f, [[0.02, y + 0.17], [0.08, y + 0.2], [0.07, y + 0.2]], 9, GOLD, { x: X + e * 0.2, z: o.z1 - 0.12 });
    }
  },
  honig(g, f, o, r, S) {
    reihen(2 * o.W - 0.06, o.z1 - o.z0, 0.2, (x, z, i, j) => {
      const h = o.y + (j === 0 ? 0.12 : 0),
        zz = (o.z0 + o.z1) / 2 + z,
        c = r.p([hex(0xe2a02a), hex(0xc87a1c), hex(0xf0c65a)]);
      if (j === 0) g.box(f, x, o.y, zz, 0.21, 0.12, 0.2, S.wc);
      if (i % 5 === 2 && j) g.cyl(f, x, h, zz, 0.05, 0.045, 0.16, 8, hex(0xe8d08a)), g.sphere(f.p(x, h + 0.19, zz), 0.012, 0.03, 0.012, hex(0xffc868), K.glow, 5, 4);
      else {
        g.cyl(f, x, h, zz, 0.065, 0.065, 0.12, 9, c);
        dreh(g, f, [[0.08, h + 0.105], [0.068, h + 0.14], [0.03, h + 0.155], [0, h + 0.155]], 9, i % 2 ? S.fa : Z.LEINEN, { x, z: zz });
      }
    });
    // Bienenkörbe neben dem Stand
    for (const e of [-1, 1]) {
      const x = e * (o.W - 0.32);
      for (let i = 0; i < 6; i++) g.cyl(f, x, 0.02 + i * 0.075, o.z1 + 0.35, 0.26 * Math.sqrt(1 - (i / 6.6) ** 2), 0.26 * Math.sqrt(1 - ((i + 0.8) / 6.8) ** 2), 0.075, 11, vary(r, hex(0xd2ac5c), 0.07));
      g.arc({ at: (u, v, q) => f.p(x + u, 0.12 + v, o.z1 + 0.59 + q) }, 0, 0, 0, 0.045, 0, TAU, 7, 0, 0.02, P.DARK);
    }
    for (let i = 0; i < 5; i++) {
      const x = o.x0 - (i * 2 * o.x0) / 4;
      for (const q of [-0.04, 0.04]) g.tube(f.p(x, o.hoch, o.zh), f.p(x + q, o.hoch - 0.32, o.zh), 0.017, hex(0xeed9a0), 5);
    }
  },
  spiel(g, f, o, r, S) {
    // Holzpferdchen, Kreisel, Bälle, Puppen, Windräder
    reihen(2 * o.W - 0.1, o.z1 - o.z0, 0.31, (x, z, i, j) => {
      const e = f.sub(x, o.y, (o.z0 + o.z1) / 2 + z, r.r(-0.4, 0.4)),
        c = r.p(Z.TUCH),
        k = (i * 2 + j) % 5;
      if (k === 0) {
        ast(g, e, [[-0.09, 0.14, 0, 0.035], [0.04, 0.14, 0, 0.035], [0.1, 0.21, 0, 0.028], [0.1, 0.25, 0, 0.026], [0.16, 0.22, 0, 0.014]], 6, c);
        for (const u of [-0.08, 0.05]) for (const w of [-0.02, 0.02]) g.tube(e.p(u, 0.12, w), e.p(u, 0.03, w * 1.6), 0.012, c, 4);
        for (const w of [-0.045, 0.045]) for (const u of [-0.09, 0.07]) g.arc({ at: (a, b, q) => e.p(u + a, 0.03 + b, w + q) }, 0, 0, 0, 0.03, 0, TAU, 7, -0.006, 0.006, GOLD);
        g.box(e, -0.01, 0.025, 0, 0.24, 0.015, 0.07, S.wc);
      } else if (k === 1) {
        dreh(g, e, [[0.005, 0], [0.07, 0.07], [0.075, 0.09], [0.012, 0.11], [0.012, 0.17]], 9, (a) => [c, GOLD, c, S.wc][a]);
      } else if (k === 2) {
        dreh(g, e, Array.from({ length: 7 }, (_, a) => [Math.sin((a / 6) * Math.PI) * 0.075, 0.075 - Math.cos((a / 6) * Math.PI) * 0.075]), 10, (a, b) => (b % 2 ? c : Z.LEINEN));
      } else if (k === 3) {
        dreh(g, e, [[0.07, 0], [0.045, 0.12], [0.02, 0.14]], 9, (a, b) => (b % 3 ? c : GOLD));
        g.sphere(e.p(0, 0.18, 0), 0.045, 0.048, 0.045, hex(0xe8b48c), 0, 8, 6);
        g.sphere(e.p(0, 0.2, -0.012), 0.05, 0.045, 0.048, hex(0x6a4326), 0, 8, 5);
        for (const w of [-0.016, 0.016]) g.sphere(e.p(w, 0.182, 0.042), 0.006, 0.007, 0.005, P.DARK, 0, 4, 3);
      } else
        // Bauklötze
        for (let a = 0; a < 5; a++) g.box(e, [-0.06, 0.03, 0.0, -0.02, 0.09][a], [0, 0, 0.075, 0.15, 0][a], [0, 0.02, 0, 0, -0.07][a], 0.07, 0.07, 0.07, Z.TUCH[(a + i) % 7]);
    });
    for (let i = 0; i < 6; i++) windrad(g, f, o.x0 - (i * 2 * o.x0) / 5, o.hoch - 0.2, o.zh + 0.03, 0.13, r);
    const e = f.sub(o.W - 0.45, 0, o.z1 + 0.45, -0.7);
    // Schaukelpferd
    const c = vary(r, r.p([hex(0xe8dcc4), hex(0xa06a3c)]), 0.05);
    ast(g, e, [[-0.24, 0.42, 0, 0.09, 0.08], [0.1, 0.42, 0, 0.09, 0.08], [0.24, 0.6, 0, 0.065, 0.05], [0.25, 0.72, 0, 0.06, 0.045], [0.4, 0.66, 0, 0.032]], 8, c);
    for (const w of [-0.12, 0.12]) {
      for (const u of [-0.22, 0.12]) g.tube(e.p(u, 0.38, w * 0.5), e.p(u * 1.35, 0.09, w), 0.026, c, 5);
      g.arc({ at: (a, b, q) => e.p(a - 0.03, 0.95 + b, w + q) }, 0, 0, 0.88, 0.94, Math.PI + 1.05, TAU - 1.05, 8, -0.02, 0.02, S.fa);
    }
    g.box(e, -0.06, 0.49, 0, 0.2, 0.03, 0.17, S.fa);
    for (let i = 0; i < 6; i++) g.leaf(e.p(0.14 + i * 0.022, 0.58 + i * 0.04, 0), 0.1, [0, 0, 1], S.tc, K.solid);
  },
};
function haufen(g, f, x, y, z, R, r, c) {
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4,
      q = R * Math.sqrt(i / 17);
    kugel(g, f, x + Math.cos(a) * q, y + 0.05 + (1 - i / 17) * 0.07, z + Math.sin(a) * q, 0.056, 0.053, 0.056, vary(r, c, 0.14), 6);
  }
}
function knolle(g, f, x, y, z, r, i) {
  // Zöpfe aus Zwiebeln oder Knoblauch
  const c = i % 2 ? hex(0xb8743a) : hex(0xeee6d4);
  g.tube(f.p(x, y + 0.12, z), f.p(x, y - 0.3, z), 0.01, Z.SEIL, 3);
  for (let k = 0; k < 7; k++) kugel(g, f, x + (k % 2 ? 0.035 : -0.035), y - k * 0.045, z + (k % 3) * 0.015, 0.036, 0.034, 0.036, vary(r, c, 0.1), 5);
}
function krebs(g, F, x, z, r) {
  const c = vary(r, hex(0xc8482c), 0.1);
  kugel(g, F, x, 0.09, z, 0.06, 0.028, 0.045, c, 8);
  for (const e of [-1, 1]) {
    ast(g, F, [[x + e * 0.05, 0.085, z + 0.02, 0.01], [x + e * 0.08, 0.09, z + 0.07, 0.012], [x + e * 0.05, 0.09, z + 0.1, 0.02, 0.012]], 5, c);
    for (let i = 0; i < 3; i++) g.tube(F.p(x + e * 0.05, 0.085, z - i * 0.015), F.p(x + e * 0.095, 0.055, z - 0.01 - i * 0.03), 0.005, c, 3);
  }
}
export function strauss(g, f, x, y, z, R, h, r, k = 1) {
  const c = [r.p(P.FLOWERS), r.p(P.FLOWERS)],
    t = r.i(3);
  if (t === 0) Z.eimer(g, { p: (a, b, d) => f.p(x + (a - 9) * (R / 0.165), y + (b - 9) * (h / 0.28), z + (d - 9) * (R / 0.165)), sub: f.sub }, 9, 9, 9, r, PAL.wood[r.i(4)]);
  else dreh(g, f, [[R * 0.7, y], [R, y + h * 0.92], [R * 1.06, y + h], [R * 0.85, y + h * 0.9]], 9, t === 1 ? vary(r, r.p(Z.TON), 0.1) : hex(0x8f979c), { x, z });
  const Y = y + h + R * 0.75 * k,
    B = R * 1.35 * k;
  g.puff(f.p(x, Y, z), B, 13, r.p(Z.GRUEN), 0.13 * Math.max(1, k), 0.9);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      q = Math.sqrt((i + 0.5) / 13);
    Z.blume(g, f.p(x + Math.cos(a) * q * B, Y + (1 - q * q) * B * 0.8 + 0.03, z + Math.sin(a) * q * B), c[i % 2], r, 0.1 * Math.max(1, k * 0.9));
  }
}
function windrad(g, f, x, y, z, R, r) {
  const c = [r.p(Z.TUCH), r.p(Z.TUCH)],
    o = r() * 2;
  for (let i = 0; i < 4; i++) {
    const a = o + i * 1.571,
      q = (w, k) => f.p(x + Math.cos(w) * k * R, y + Math.sin(w) * k * R, z + (k > 0.5 && w > a + 0.3 ? 0.04 : 0));
    g.quad(q(a, 0), q(a, 1), q(a + 0.75, 1.05), q(a + 0.8, 0.35), c[i % 2], K.cloth);
  }
  g.sphere(f.p(x, y, z + 0.03), 0.02, 0.02, 0.02, GOLD, 0, 5, 4);
  g.tube(f.p(x, y, z - 0.01), f.p(x, y + 0.2, z - 0.01), 0.01, PAL.wood[0], 4);
}
// Zeichen des Händlers auf dem Schild
const ZEICHEN = {
  obst: (g, m) => (g.arc(m, 0, -0.01, 0, 0.09, 0, TAU, 10, 0, 0.03, hex(0xc7402e)), g.beam(m, 0, 0.07, 0.03, 0.14, 0.018, 0, 0.03, hex(0x584029)), g.beam(m, 0.03, 0.1, 0.1, 0.13, 0.045, 0, 0.03, hex(0x6f9a48))),
  gemuese: (g, m) => (g.hq(m, -0.015, 0.015, -0.055, 0.055, -0.14, 0.05, 0, 0.03, hex(0xe07a28)), g.hq(m, -0.03, 0.03, -0.09, 0.09, 0.05, 0.13, 0, 0.03, hex(0x5c8f3a))),
  brot: (g, m) => (g.arc(m, -0.05, 0, 0.04, 0.075, 0.3, 5.2, 8, 0, 0.03, BROT[1]), g.arc(m, 0.05, 0, 0.04, 0.075, -2.1, 2.8, 8, 0, 0.03, BROT[1])),
  kaese: (g, m) => (g.hq(m, -0.12, 0.12, 0.1, 0.12, -0.08, 0.08, 0, 0.03, KAESE[0]), [[0.02, -0.03], [0.07, 0.02], [0.08, -0.05]].forEach(([u, v]) => g.arc(m, u, v, 0, 0.018, 0, TAU, 6, 0.02, 0.034, KAESE[2]))),
  fisch: (g, m) => (g.arc(m, 0.03, 0, 0, 0.075, 0, TAU, 10, 0, 0.03, hex(0x5f8fa4)), g.hq(m, -0.13, -0.12, -0.04, -0.03, -0.07, 0.0, 0, 0.028, hex(0x3f6f84)), g.hq(m, -0.04, -0.03, -0.13, -0.12, 0, 0.07, 0, 0.028, hex(0x3f6f84))),
  fleisch: (g, m) => (g.arc(m, 0.03, 0, 0, 0.08, 0, TAU, 10, 0, 0.03, hex(0xa8483a)), g.beam(m, -0.03, 0, -0.12, 0, 0.03, 0, 0.03, Z.LEINEN)),
  blumen: (g, m) => (Array.from({ length: 6 }, (_, i) => g.arc(m, Math.sin(i * 1.047) * 0.065, Math.cos(i * 1.047) * 0.065, 0, 0.038, 0, TAU, 7, 0, 0.028, P.FLOWERS[1])), g.arc(m, 0, 0, 0, 0.04, 0, TAU, 8, 0, 0.036, GOLD)),
  tuch: (g, m) => (g.hx(m, -0.1, 0.1, -0.1, 0.1, 0, 0.026, hex(0x2f6d8f)), g.hx(m, -0.1, 0.1, -0.03, 0.03, 0, 0.032, GOLD)),
  toepfe: (g, m) => (g.hq(m, -0.05, 0.05, -0.09, 0.09, -0.12, 0, 0, 0.03, Z.TON[0]), g.hq(m, -0.09, 0.09, -0.045, 0.045, 0, 0.09, 0, 0.03, Z.TON[0]), g.hx(m, -0.06, 0.06, 0.09, 0.12, 0, 0.034, Z.TON[1])),
  gewuerz: (g, m) => (g.hq(m, -0.1, 0.1, -0.01, 0.01, -0.1, 0.1, 0, 0.03, GEWUERZ[0]), g.hx(m, -0.12, 0.12, -0.13, -0.09, 0, 0.034, hex(0x8a6540))),
  honig: (g, m) => Array.from({ length: 7 }, (_, i) => g.arc(m, i ? Math.sin(i * 1.047) * 0.078 : 0, i ? Math.cos(i * 1.047) * 0.078 : 0, 0, 0.038, 0, TAU, 6, 0, 0.03, i % 2 ? hex(0xe2a02a) : hex(0xc87a1c))),
  spiel: (g, m) => (g.arc(m, 0, 0, 0, 0.1, 0, TAU, 12, 0, 0.026, hex(0xc23b2e)), g.arc(m, 0, 0, 0, 0.1, 0.4, 1.6, 5, 0.01, 0.032, GOLD), g.arc(m, 0, 0, 0, 0.1, 3.5, 4.7, 5, 0.01, 0.032, GOLD)),
};
export function stand(it, ctx) {
  const g = new ctx.G(it.seed),
    S = Z.stil(it),
    r = rng(it.seed, 71),
    so = Z.sorte(it, STAND),
    ba = it.ba || rng(it.seed, 72).p(['pult', 'pult', 'giebel', 'huette', 'schirm', 'karren']),
    W = r.r(1.15, 1.4), // halbe Breite
    B = Z.boden(it, ctx, W, 0.9),
    f = B.f,
    st = [S.fa, S.fb],
    ty = () => vary(r, S.tc, 0.12),
    wy = () => vary(r, S.wc, 0.14),
    gy = (x, z) => ((p) => B.h(p[0], p[2]) - f.y)(f.p(x, 0, z)),
    y = 0.84,
    o = { W: W - 0.05, x0: -W + 0.22, y: y + 0.02, z0: 0.05, z1: 0.78, zh: 0.72, hoch: 2.05 };
  o.W = W - 0.06;
  const pf = (x, z, h, w = 0.1) => {
    const b = gy(x, z);
    balken(g, f, [x, b - 0.15, z], [x, h, z], w, w, ty());
  };
  let oben = 2.9;
  // Theke
  const theke = () => {
    holz(g, () => {
      for (let i = 0; i < 4; i++) g.box(f, 0, y - 0.05, o.z0 + ((i + 0.5) / 4) * (o.z1 - o.z0 + 0.06), 2 * W, 0.06, (o.z1 - o.z0 + 0.06) / 4 - 0.01, wy());
      const n = Math.round((2 * W) / 0.2),
        v = r.i(4),
        b = Math.min(gy(-W, o.z1), gy(W, o.z1), 0);
      if (v < 2) for (let i = 0; i < n; i++) g.box(f, lerp(-W, W, (i + 0.5) / n), b, o.z1 - 0.02, (2 * W) / n - 0.012, y - 0.06 - b, 0.035, vary(r, v ? (i % 2 ? S.pt : mal(S.pt, 1.15)) : S.wc, 0.1));
      else {
        for (const [x, q] of [[-W + 0.1, -0.02], [W - 0.1, -0.02], [-W + 0.1, 0.65], [W - 0.1, 0.65], [0, 0.65]]) g.box(f, x, gy(x, o.z0 + q) - 0.1, o.z0 + q + 0.03, 0.09, y - gy(x, o.z0 + q), 0.09, ty());
        if (v === 3) g.box(f, 0, 0.3, 0.42, 2 * W - 0.2, 0.05, 0.62, wy());
      }
      if (v === 2)
        tuch(g, (u, q) => f.p(lerp(-W - 0.03, W + 0.03, u), lerp(y + 0.012, 0.12, q), o.z1 + 0.05 + 0.025 * Math.sin(u * 40)), 16, 3, (i) => mal(S.pt, 0.9 + (i % 2) * 0.14));
      if (v > 0) zacken(g, (u) => f.p(lerp(-W - 0.03, W + 0.03, u), y + 0.01, o.z1 + 0.08), 11, 0.18, (i) => (i % 2 ? S.fa : GOLD), S.ri % 3);
      if (v === 3) for (let i = 0; i < 3; i++) mini.crate(g, f.sub(-W * 0.62 + i * W * 0.62, 0, 0.42), r);
    });
  };
  const stange = (x0, x1, z) => {
    g.tube(f.p(x0, o.hoch, z), f.p(x1, o.hoch, z), 0.02, S.wc, 5);
    o.zh = z;
    o.x0 = x0 + 0.25;
  };
  const schild = (x, yy, z) => {
    const m = { at: (u, v, q) => f.p(x + u, yy + v, z + q) },
      k = r.i(3);
    if (k === 0) g.arc(m, 0, 0, 0, 0.2, 0, TAU, 14, -0.02, 0.02, Z.LEINEN), g.arc(m, 0, 0, 0.19, 0.23, 0, TAU, 14, -0.03, 0.035, S.pt);
    else if (k === 1) Z.wappen(g, { at: (u, v, q) => m.at(u, v, q - 0.03) }, 0, 0, 0.44, 0.48, { i: () => 9 }, Z.LEINEN, GOLD);
    else g.hx(m, -0.27, 0.27, -0.18, 0.18, -0.02, 0.02, Z.LEINEN), g.hx(m, -0.3, 0.3, 0.16, 0.2, -0.03, 0.035, S.pt), g.hx(m, -0.3, 0.3, -0.2, -0.16, -0.03, 0.035, S.pt);
    ZEICHEN[so](g, { at: (u, v, q) => m.at(u * 1.1, v * 1.1, q + 0.022) });
  };
  if (ba === 'pult') {
    theke();
    const zt = 1.12,
      zb = -0.85,
      v = r.i(3);
    for (const x of [-W, W]) pf(x, 0.82, 2.2), pf(x, zb, 2.72);
    balken(g, f, [-W - 0.1, 2.72, zb], [W + 0.1, 2.72, zb], 0.09, 0.09, ty());
    balken(g, f, [-W - 0.1, 2.24, 0.82], [W + 0.1, 2.24, 0.82], 0.09, 0.09, ty());
    for (const x of [-W, W]) balken(g, f, [x, 2.74, zb], [x, 2.22, 0.9], 0.07, 0.08, ty()), balken(g, f, [x, 1.8, 0.8], [x * 0.72, 2.2, 0.8], 0.06, 0.06, ty());
    tuch(g, (u, q) => f.p(lerp(-W - 0.18, W + 0.18, u), lerp(2.92, 2.3, q) - 0.05 * Math.sin(q * Math.PI), lerp(zb - 0.12, zt, q)), 12, 5, (i) => (v === 2 ? (i % 4 < 2 ? st[0] : st[1]) : st[i % 2]));
    zacken(g, (u) => f.p(lerp(-W - 0.18, W + 0.18, u), 2.3, zt), 12, 0.24, (i) => (v === 2 ? (i % 4 < 2 ? st[0] : st[1]) : st[i % 2]), S.ri % 3);
    // Rückwand aus Stoff oder ein Regal
    if (r.is(0.5)) tuch(g, (u, q) => f.p(lerp(-W, W, u), lerp(2.66, 0.1, q), zb + 0.03 * Math.sin(u * 22)), 14, 3, (i) => mal(S.pt, 0.86 + (i % 2) * 0.12));
    else regal(zb + 0.12);
    stange(-W, W, 0.8);
    schild(0, 2.6, 1.06);
  } else if (ba === 'giebel') {
    theke();
    for (const x of [-W, W]) pf(x, 0.85, 2.2), pf(x, -0.85, 2.2);
    for (const z of [-0.85, 0.85]) balken(g, f, [-W - 0.05, 2.2, z], [W + 0.05, 2.2, z], 0.085, 0.09, ty());
    for (const x of [-W, W]) balken(g, f, [x, 2.2, -0.9], [x, 2.2, 0.9], 0.08, 0.09, ty()), balken(g, f, [x, 2.2, 0], [x, 2.86, 0], 0.08, 0.08, ty());
    const q = r.is(0.5); // First quer oder längs
    if (q) {
      for (const e of [-1, 1]) {
        tuch(g, (u, v) => f.p(lerp(-W - 0.2, W + 0.2, u), 2.9 - v * 0.72 - 0.05 * Math.sin(v * Math.PI), e * v * 1.12), 12, 4, (i) => st[i % 2]);
        zacken(g, (u) => f.p(lerp(-W - 0.2, W + 0.2, u), 2.18, e * 1.12), 12, 0.22, (i) => st[i % 2], S.ri % 3);
      }
      for (const e of [-1, 1]) g.quad(f.p(e * W, 2.22, -0.95), f.p(e * W, 2.22, 0.95), f.p(e * W, 2.86, 0.02), f.p(e * W, 2.86, -0.02), S.fa, K.cloth);
      schild(0, 2.6, 0.95);
    } else {
      balken(g, f, [0, 3.0, -1.0], [0, 3.0, 1.05], 0.07, 0.07, ty());
      for (const e of [-1, 1]) {
        tuch(g, (u, v) => f.p(e * v * (W + 0.25), 3.04 - v * 0.86 - 0.05 * Math.sin(v * Math.PI), lerp(-1.02, 1.12, u)), 8, 5, (i) => st[i % 2]);
        zacken(g, (u) => f.p(e * (W + 0.25), 2.18, lerp(-1.02, 1.12, u)), 8, 0.2, (i) => st[i % 2], S.ri % 3);
        tuch(g, (u, v) => f.p(lerp(-W, W, u), lerp(2.22, 2.22 + 0.78 * (1 - Math.abs(u * 2 - 1)), v), e * 0.92), 8, 1, (i) => mal(S.pt, 0.9 + (i % 2) * 0.12));
      }
      schild(0, 2.5, 1.02);
    }
    oben = 3.3;
    if (r.is(0.6)) for (const x of [-W, W]) flag(g, f, x, 2.3, 0.85, S.fa, r, { h: 0.8, l: 0.6, w: 0.3 });
    if (r.is(0.6)) regal(-0.8);
    stange(-W, W, 0.84);
  } else if (ba === 'huette') {
    // Bude aus Brettern mit Klappladen und echtem Dach
    const D = 0.86,
      n = Math.round((2 * W) / 0.2),
      bv = [S.pt, mal(S.pt, 1.12)],
      nat = r.is(0.45),
      brett = (m, L, a, b, k) => {
        for (let i = 0; i < k; i++) holz(g, () => g.hx(m, (L * i) / k + 0.004, (L * (i + 1)) / k - 0.004, a, b, -0.045, r() * 0.008, nat ? wy() : vary(r, bv[i % 2], 0.06)));
      },
      b = Math.min(gy(-W, D), gy(W, D), gy(-W, -D), gy(W, -D), 0) - 0.1;
    steinig(g, () => {
      for (const x of [-W + 0.12, 0, W - 0.12]) for (const z of [-D + 0.12, D - 0.12]) g.box(f, x, b - 0.1, z, 0.34, 0.2 - b, 0.34, P.stoneC(r, S.sc, 0.7));
    });
    g.box(f, 0, 0.05, 0, 2 * W, 0.06, 2 * D, S.wc);
    brett(Z.wallMap(f, -W, D, W, D), 2 * W, b + 0.12, y - 0.04, n);
    brett(Z.wallMap(f, W, -D, -W, -D), 2 * W, b + 0.12, 2.36, n);
    for (const e of [-1, 1]) brett(Z.wallMap(f, e * W, e * D, e * W, -e * D), 2 * D, b + 0.12, 2.36, 8);
    for (const x of [-W, W]) for (const z of [-D, D]) balken(g, f, [x, b + 0.1, z], [x, 2.38, z], 0.12, 0.12, ty());
    balken(g, f, [-W, 2.31, D], [W, 2.31, D], 0.12, 0.13, ty());
    holz(g, () => {
      for (let i = 0; i < 4; i++) g.box(f, 0, y - 0.05, 0.28 + i * 0.2, 2 * W + 0.12, 0.06, 0.19, wy());
    });
    o.z0 = 0.22;
    o.z1 = 0.98;
    zacken(g, (u) => f.p(lerp(-W, W, u), y - 0.05, 1.06), 11, 0.17, (i) => (i % 2 ? S.fa : GOLD), 1);
    // Klappladen steht als Vordach offen
    const kl = 0.75;
    for (let i = 0; i < n; i++) holz(g, () => g.hex8([[0, 2.06, D + 0.06], [1, 2.06, D + 0.06], [1, 2.16, D + kl], [0, 2.16, D + kl], [0, 2.1, D + 0.05], [1, 2.1, D + 0.05], [1, 2.2, D + kl - 0.01], [0, 2.2, D + kl - 0.01]].map(([u, v, z]) => f.p(lerp(-W + 0.06, W - 0.06, (i + u) / n), v, z)), nat ? wy() : vary(r, S.fa, 0.07)));
    for (const x of [-W + 0.12, W - 0.12]) g.tube(f.p(x, 1.5, D + 0.05), f.p(x, 2.12, D + kl - 0.08), 0.018, IRON, 5);
    const DF = dachlein(g, f, S, r, it, { L: 2 * W + 0.12, D: D + 0.05, y: 2.4, hip: r.p([0, 0, 0.5]) });
    regal(-D + 0.16);
    stange(-W + 0.1, W - 0.1, D - 0.12);
    o.hoch = 2.05;
    schild(0, 2.4, D + kl - 0.02);
    haenger(g, f.p(W - 0.2, 2.1, 0.2), 0.06, r, 3.2, 0);
    oben = 2.5 + DF.H;
  } else if (ba === 'schirm') {
    // runder Schirm hinter der Theke
    theke();
    const X = 0,
      R = W + 0.42,
      zz = 0.05,
      n = 16;
    ast(g, f, [[X, gy(X, zz - 0.15) - 0.2, zz - 0.15, 0.055], [X, 3.0, zz - 0.15, 0.04]], 8, S.wc);
    const q = (j, v) => {
      const a = (j / n) * TAU;
      return f.p(X + Math.sin(a) * R * v, 3.0 - 0.75 * v ** 1.5, zz - 0.15 + Math.cos(a) * R * v * 0.92);
    };
    for (let j = 0; j < n; j++) for (let k = 0; k < 4; k++) g.quad(q(j, (k + 1) / 4), q(j + 1, (k + 1) / 4), q(j + 1, k / 4), q(j, k / 4), st[(j >> 1) % 2], K.cloth);
    zacken(g, (u) => q(u * n, 1), n, 0.22, (j) => st[(j >> 1) % 2], S.ri % 3);
    for (let j = 0; j < 8; j++) g.tube(f.p(X, 2.2, zz - 0.15), q(j * 2, 0.72), 0.014, S.wc, 4);
    dreh(g, f, [[0.05, 3.0], [0.08, 3.06], [0.03, 3.1], [0.06, 3.16], [0, 3.24]], 8, GOLD, { x: X, z: zz - 0.15 });
    oben = 3.4;
    for (const x of [-W + 0.1, W - 0.1]) balken(g, f, [x, y, 0.1], [x, 1.86, 0.1], 0.06, 0.06, ty());
    o.hoch = 1.84;
    stange(-W + 0.05, W - 0.05, 0.1);
    schild(-W * 0.55, 0.45, 0.9);
    mini.crate(g, f.sub(W - 0.3, gy(W - 0.3, -0.6), -0.6), r);
  } else {
    // Karren auf zwei Rädern mit Markise
    const L = W;
    for (const e of [-1, 1]) mini.wheel(g, f.sub(e * (L - 0.28), gy(e * (L - 0.28), 0.86), 0.9), r, 0.4), mini.wheel(g, f.sub(e * (L - 0.28), gy(e * (L - 0.28), -0.1), -0.08), r, 0.4);
    for (const e of [-1, 1]) g.tube(f.p(e * (L - 0.28), 0.4, -0.1), f.p(e * (L - 0.28), 0.4, 0.92), 0.035, IRON, 6), balken(g, f, [e * (L - 0.28), 0.4, 0.4], [e * (L - 0.28), y - 0.2, 0.4], 0.12, 0.5, ty());
    holz(g, () => {
      for (let i = 0; i < 4; i++) g.box(f, 0, y - 0.08, o.z0 + (i + 0.5) * 0.19, 2 * W, 0.06, 0.18, wy());
      for (const z of [o.z0 - 0.02, o.z1 + 0.04]) for (let i = 0; i < 10; i++) g.box(f, lerp(-W, W, (i + 0.5) / 10), y - 0.22, z, (2 * W) / 10 - 0.01, 0.22, 0.03, vary(r, i % 2 ? S.pt : S.fa, 0.06));
      for (const e of [-1, 1]) g.box(f, e * W, y - 0.22, 0.42, 0.03, 0.24, 0.8, S.pt);
    });
    o.y = y - 0.01;
    for (const x of [-W + 0.05, W - 0.05]) for (const z of [0.0, 0.84]) balken(g, f, [x, y - 0.2, z], [x, z ? 2.02 : 2.3, z], 0.06, 0.06, ty());
    const m = (v) => [2.32 - 0.36 * v + 0.1 * Math.sin(v * Math.PI), lerp(-0.18, 1.12, v)];
    tuch(g, (u, v) => f.p(lerp(-W - 0.1, W + 0.1, u), ...m(v)), 12, 5, (i) => st[i % 2]);
    zacken(g, (u) => f.p(lerp(-W - 0.1, W + 0.1, u), ...m(1)), 12, 0.2, (i) => st[i % 2], S.ri % 3);
    zacken(g, (u) => f.p(lerp(-W - 0.1, W + 0.1, u), ...m(0)), 12, 0.16, (i) => st[i % 2], S.ri % 3);
    o.hoch = 1.92;
    stange(-W + 0.05, W - 0.05, 0.8);
    for (const e of [-0.28, 0.28]) balken(g, f, [W - 0.05, y - 0.12, 0.4 + e], [W + 0.75, y + 0.02, 0.4 + e], 0.05, 0.05, wy());
    g.tube(f.p(W + 0.72, y + 0.02, 0.1), f.p(W + 0.72, y + 0.02, 0.7), 0.025, S.wc, 6);
    schild(0, 2.2, 1.02);
    oben = 2.6;
  }
  function regal(z) {
    holz(g, () => {
      for (const v of [0.45, 1.0, 1.5]) g.box(f, 0, v, z, 2 * W - 0.16, 0.04, 0.26, wy());
      for (const x of [-W + 0.1, 0, W - 0.1]) g.box(f, x, gy(x, z) - 0.05, z, 0.05, 1.8, 0.24, ty());
    });
    for (const v of [0.49, 1.04, 1.54])
      for (let i = 0; i < 6; i++) {
        const x = lerp(-W + 0.25, W - 0.25, (i + 0.5) / 6) + r.r(-0.04, 0.04);
        if (so === 'tuch') for (let j = 0; j < 3; j++) g.box(f, x, v + j * 0.06, z, 0.28, 0.055, 0.2, vary(r, r.p(Z.TUCH), 0.1));
        else if (so === 'kaese') dreh(g, f, [[0.12, v], [0.13, v + 0.03], [0.12, v + 0.12], [0, v + 0.12]], 11, vary(r, r.p(KAESE), 0.07), { x, z });
        else if (so === 'brot') kugel(g, f, x, v + 0.06, z, 0.14, 0.08, 0.1, vary(r, r.p(BROT), 0.1), 8);
        else if (so === 'blumen') strauss(g, f, x, v, z, 0.07, 0.13, r);
        else if (so === 'honig') g.cyl(f, x, v, z, 0.06, 0.06, 0.14, 8, r.p([hex(0xe2a02a), hex(0xc87a1c)])), g.cyl(f, x, v + 0.14, z, 0.066, 0.05, 0.03, 8, S.fa);
        else if (so === 'spiel') i % 2 ? kugel(g, f, x, v + 0.08, z, 0.08, 0.08, 0.08, r.p(Z.TUCH), 9) : g.box(f, x, v, z, 0.13, 0.13, 0.13, r.p(Z.TUCH));
        else if (r.is(0.55)) Z.krug(g, f, x, v, z, r.r(0.5, 0.75), r);
        else Z.korb(g, f, x, v, z, 0.12, 0.13, r);
      }
  }
  WARE[so](g, f, o, r, S);
  // Laterne für den Abend
  if (ba !== 'huette') haenger(g, f.p(r.p([-1, 1]) * (W - 0.12), o.hoch, o.zh + 0.02), 0.04, r, 3.2, 0);
  const p = f.p(r.r(-0.4, 0.4), 0, -0.28),
    e = f.p(0, 0, -1.6);
  g.out.platz = [{ k: 'stand', x: p[0], z: p[2], a: f.r, e: [e[0], e[2]] }];
  for (const [i, u] of [-0.75, 0.05, 0.8].entries()) {
    const q = f.p(u, 0, 1.75 + (i % 2) * 0.15),
      w = f.p(u, 0, 2.1);
    g.out.platz.push({ k: 'markt', x: q[0], z: q[2], a: f.r + Math.PI + (1 - i) * 0.15, e: [w[0], w[2]] });
  }
  g.out.top = f.y + oben;
  return g;
}
// kleines Dach auf Balkenhöhe y, D = halbe Tiefe
export const dachlein = (g, f, S, r, it, o) => roof(g, f, { p: 1.1, ov: 0.28, ox: 0.22, kind: S.rk, col: PAL[S.rk][r.i(5)], tc: S.tc, pc: S.wc, mat: 'holz', seed: it.seed, gable: r.p([0, 3, 5]), ...o }, 0.55);
// ---------- Backöfen ----------
// Glut und Feuer in einer Öffnung bei z, Breite w
function glut(g, f, x, y, z, w, r) {
  g.box(f, x, y, z - 0.18, w, 0.03, 0.3, hex(0xff7a1e), K.glow);
  for (let i = 0; i < 4; i++) g.tube(f.p(x + r.r(-0.4, 0.4) * w, y + 0.05, z - 0.3), f.p(x + r.r(-0.4, 0.4) * w, y + 0.06, z - 0.04), 0.035, hex(0x2a1c14), 5);
  for (let i = 0; i < 12; i++) g.leaf(f.p(x + r.r(-0.4, 0.4) * w, y + 0.08 + r() * 0.14, z - 0.22 + r.r(-0.1, 0.1)), 0.17, [0, 1, 0], r.p([hex(0xffa028), hex(0xff6a12), hex(0xffd45a)]), K.fire);
  const p = f.p(x, y + 0.25, z + 0.35);
  g.out.lamps.push([p[0], p[2], 3.8, p[1]]);
  g.out.fire.push([...f.p(x, y + 0.12, z - 0.15), 0]);
}
// Bogen aus Keilsteinen vor einem dunklen Loch
function maul(g, m, u, v, w, h, r, c, o = 0.05) {
  g.arc(m, u, v + h - w / 2, 0, w / 2, 0, Math.PI, 8, o - 0.03, o, P.DARK);
  g.hx(m, u - w / 2, u + w / 2, v, v + h - w / 2, o - 0.03, o, P.DARK);
  for (let i = 0; i < 9; i++) steinig(g, () => g.arc(m, u, v + h - w / 2, w / 2, w / 2 + 0.13, (i / 9) * Math.PI + 0.02, ((i + 1) / 9) * Math.PI - 0.02, 1, o - 0.06, o + 0.06, P.stoneC(r, c, 0.6)));
  for (const e of [-1, 1]) for (let i = 0; i < 2; i++) steinig(g, () => g.hx(m, u + e * (w / 2 + 0.065) - 0.065, u + e * (w / 2 + 0.065) + 0.065, v + (i * (h - w / 2)) / 2 + 0.006, v + ((i + 1) * (h - w / 2)) / 2 - 0.006, o - 0.06, o + 0.06, P.stoneC(r, c, 0.6)));
}
function schieber(g, f, x, z, r, S) {
  g.tube(f.p(x, 0.02, z + 0.25), f.p(x, 1.9, z - 0.05), 0.018, S.wc, 5);
  g.hex8([[-0.11, 1.86, 0], [0.11, 1.86, 0], [0.13, 2.18, 0], [-0.13, 2.18, 0], [-0.11, 1.86, 0.02], [0.11, 1.86, 0.02], [0.13, 2.18, 0.02], [-0.13, 2.18, 0.02]].map((p) => f.p(x + p[0], p[1], z - 0.05 + p[2])), vary(r, S.wc, 0.1));
}
export function ofen(it, ctx) {
  const g = new ctx.G(it.seed),
    S = Z.stil(it),
    r = rng(it.seed, 73),
    so = Z.sorte(it, OFEN),
    B = Z.boden(it, ctx, 1.1),
    f = B.f,
    lehm = vary(r, r.p([hex(0xc79a6a), hex(0xd8c8a8), hex(0xb8845a), hex(0xe6dcc8)]), 0.05),
    ty = () => vary(r, S.tc, 0.12);
  let oben = 2.2;
  const sims = (F, y, w, d) => {
    for (let i = 0; i < 4; i++) steinig(g, () => g.box(F, ((i + 0.5) / 4 - 0.5) * w, y, 0, w / 4 - 0.012, 0.09, d, P.stoneC(r, S.sc, 0.5)));
  };
  const kuppel = (F, y, R, H) => {
    // Lehmkuppel, unten bauchig, mit Handstrichen und kleinen Rissen
    dreh(g, F, [[R * 0.96, y], [R, y + H * 0.2], [R * 0.95, y + H * 0.45], [R * 0.78, y + H * 0.72], [R * 0.45, y + H * 0.93], [0, y + H]], 18, (i, j) => mal(lehm, 0.94 + 0.1 * ((i * 7 + j * 5) % 5) * 0.25), { falt: 0.012, nf: 5 });
    if (S.ri % 2)
      for (let i = 0; i < 14; i++) {
        // bunte Scherben im Kranz
        const a = (i / 14) * TAU;
        if (Math.cos(a) > 0.75) continue;
        const m = { at: (u, v, o) => F.p(Math.sin(a) * (R * 0.985 + o) + Math.cos(a) * u, y + H * 0.36 + v, Math.cos(a) * (R * 0.985 + o) - Math.sin(a) * u) };
        g.arc(m, 0, 0, 0, 0.05, i, i + TAU, 4 + (i % 3), 0, 0.02, [S.fa, GOLD, Z.TON[2], Z.LEINEN][i % 4]);
      }
  };
  const rohr = (F, x, y, z, h) => {
    for (let i = 0; i < h / 0.14; i++) steinig(g, () => { for (const [a, b, w, d] of i % 2 ? [[-0.08, 0, 0.15, 0.32], [0.08, 0, 0.15, 0.32]] : [[0, -0.08, 0.32, 0.15], [0, 0.08, 0.32, 0.15]]) g.box(F, x + a, y + i * 0.14, z + b, w, 0.132, d, P.stoneC(r, S.sc, 0.7)); });
    g.box(F, x, y + h, z, 0.42, 0.07, 0.42, P.stoneC(r, S.sc, 0.3));
    g.box(F, x, y + h + 0.07, z, 0.2, 0.03, 0.2, P.DARK);
    g.out.smoke.push(F.p(x, y + h + 0.15, z));
  };
  const brote = (F, x, y, z, n) => {
    for (let i = 0; i < n; i++) g.sphere(F.p(x + (i % 3) * 0.24, y + 0.06, z + ((i / 3) | 0) * 0.2), 0.11, 0.075, 0.09, vary(r, r.p(BROT), 0.12), 0, 8, 5);
  };
  if (so === 'lehm' || so === 'pizza') {
    const R = so === 'pizza' ? 0.92 : r.r(0.72, 0.84),
      h = r.r(0.72, 0.86),
      ru = so === 'lehm';
    // Sockel mit Holzlager
    const m = ru ? Z.roundMap(f, R + 0.12, R + 0.12, 1) : null;
    if (ru) P.stone(g, m, m.L, B.tief - 0.2, h - 0.06, [], S.sc, r, { t: 0.3, row: 0.2, len: 0.32 });
    else for (const s of [0, 1, 2, 3]) { const q = Z.wallMap(f.sub(0, 0, 0, s * 1.571), -R - 0.12, R + 0.12, R + 0.12, R + 0.12); P.stone(g, q, q.L, B.tief - 0.2, h - 0.06, [], S.sc, r, { t: 0.3, row: 0.2, len: 0.36 }); }
    if (ru) g.cyl(f, 0, h - 0.08, 0, R + 0.17, R + 0.17, 0.09, 16, P.stoneC(r, S.sc, 0.3));
    else sims(f, h - 0.08, 2 * R + 0.36, 2 * R + 0.36);
    kuppel(f, h, R, R * r.r(0.95, 1.1));
    const F = f.sub(0, 0, 0),
      mm = Z.wallMap(F, -0.4, R - 0.1, 0.4, R - 0.1);
    maul(g, mm, 0.4, h + 0.02, 0.46, 0.44, r, S.sc, 0.1);
    glut(g, F, 0, h + 0.04, R + 0.06, 0.38, r);
    maul(g, Z.wallMap(F, -0.4, R + 0.08, 0.4, R + 0.08), 0.4, 0.02, 0.6, 0.5, r, S.sc, 0.06);
    for (let i = 0; i < 9; i++) g.tube(f.p(-0.2 + (i % 4) * 0.13 + ((i / 4) | 0) * 0.05, 0.08 + ((i / 4) | 0) * 0.12, R + 0.0), f.p(-0.2 + (i % 4) * 0.13 + ((i / 4) | 0) * 0.05, 0.08 + ((i / 4) | 0) * 0.12, R + 0.3), 0.06, vary(r, S.wc, 0.2), 6);
    // Brett vor dem Maul
    g.box(f, 0, h - 0.05, R + 0.28, 0.9, 0.07, 0.34, P.stoneC(r, S.sc, 0.3));
    rohr(f, 0, h + R * 0.72, -R * 0.35, r.r(0.6, 0.9));
    if (r.is(0.55) || so === 'pizza') {
      // Schutzdach auf vier Pfosten
      const W = R + 0.5;
      for (const x of [-W, W]) for (const z of [-W, W]) balken(g, f, [x, ((p) => B.h(p[0], p[2]) - f.y)(f.p(x, 0, z)) - 0.15, z], [x, 2.5, z], 0.12, 0.12, ty());
      for (const e of [-W, W]) balken(g, f, [-W - 0.1, 2.5, e], [W + 0.1, 2.5, e], 0.12, 0.13, ty()), balken(g, f, [e, 2.5, -W - 0.1], [e, 2.5, W + 0.1], 0.12, 0.13, ty());
      for (const x of [-1, 1]) for (const z of [-1, 1]) balken(g, f, [x * W, 2.05, z * W], [x * (W - 0.42), 2.46, z * W], 0.08, 0.08, ty()), balken(g, f, [x * W, 2.05, z * W], [x * W, 2.46, z * (W - 0.42)], 0.08, 0.08, ty());
      dachlein(g, f, S, r, it, { L: 2 * W + 0.12, D: W + 0.06, y: 2.6, p: 0.8, hip: r.p([0, 0.6]) });
      g.out.smoke.length = 0;
      rohr(f, 0, 2.7, -R * 0.35, 1.15);
      haenger(g, f.p(W - 0.05, 2.45, W + 0.1), 0.05, r, 3.4, 0);
      oben = 4.2;
    }
  } else if (so === 'haus') {
    // Backhaus: gemauerter Ofen unter steilem Dach, vorn offen
    const W = 1.15,
      D = 0.95,
      H = 1.95;
    for (const [a, b] of [[[W, -D], [-W, -D]], [[-W, -D], [-W, D * 0.2]], [[W, D * 0.2], [W, -D]]]) {
      const m = Z.wallMap(f, ...a, ...b);
      P.stone(g, m, m.L, B.tief - 0.2, H, [], S.sc, r, { t: 0.3, both: true });
    }
    const F = f.sub(0, 0, D * 0.2),
      m = Z.wallMap(F, -W, 0, W, 0);
    P.stone(g, m, m.L, B.tief - 0.2, H, [{ u0: W - 0.3, u1: W + 0.3, v0: 0.86, v1: 1.36, u: W, w: 0.6, v: 0.86, h: 0.5 }], S.sc, r, { t: 0.3 });
    maul(g, m, W, 0.9, 0.56, 0.5, r, S.sc, 0.1);
    glut(g, F, 0, 0.93, 0.14, 0.46, r);
    maul(g, m, W, 0.02, 0.62, 0.56, r, S.sc, 0.1);
    for (let i = 0; i < 9; i++) g.tube(F.p(-0.2 + (i % 4) * 0.13 + ((i / 4) | 0) * 0.05, 0.08 + ((i / 4) | 0) * 0.12, 0), F.p(-0.2 + (i % 4) * 0.13 + ((i / 4) | 0) * 0.05, 0.08 + ((i / 4) | 0) * 0.12, 0.26), 0.06, vary(r, S.wc, 0.2), 6);
    g.box(F, 0, 0.8, 0.2, 1.1, 0.08, 0.36, P.stoneC(r, S.sc, 0.3));
    for (const x of [-W + 0.05, W - 0.05]) {
      const z = D + 0.35;
      balken(g, f, [x, ((p) => B.h(p[0], p[2]) - f.y)(f.p(x, 0, z)) - 0.15, z], [x, H, z], 0.13, 0.13, ty());
      balken(g, f, [x, H - 0.45, z], [x * 0.6, H - 0.04, z], 0.08, 0.08, ty());
      balken(g, f, [x, H, -D], [x, H, z + 0.15], 0.13, 0.14, ty());
    }
    balken(g, f, [-W - 0.1, H, D + 0.35], [W + 0.1, H, D + 0.35], 0.13, 0.14, ty());
    dachlein(g, f.sub(0, 0, 0.16), S, r, it, { L: 2 * W + 0.12, D: D + 0.25, y: H + 0.1, p: 1.05, hip: r.p([0, 0, 0.5]) });
    rohr(f, W * 0.4 * r.p([-1, 1]), H + 0.3, -D * 0.55, 1.75);
    haenger(g, f.p(W - 0.2, H - 0.05, D + 0.4), 0.05, r, 3.4, 0);
    for (const x of [-W * 0.62]) {
      holz(g, () => g.box(f, x, 0.75, 0.62, 0.5, 0.05, 0.5, S.wc));
      for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) g.box(f, x + a, -0.1, 0.62 + b, 0.05, 0.86, 0.05, S.tc);
      brote(f, x - 0.13, 0.8, 0.5, 4);
    }
    oben = 4.2;
  } else {
    // zwei Kuppeln auf langer Bank, dazwischen der Kamin
    const R = 0.66,
      h = 0.72,
      W = 1.62;
    for (const [a, b] of [[[-W, 0.8], [W, 0.8]], [[W, 0.8], [W, -0.8]], [[W, -0.8], [-W, -0.8]], [[-W, -0.8], [-W, 0.8]]]) {
      const m = Z.wallMap(f, ...a, ...b);
      P.stone(g, m, m.L, B.tief - 0.2, h - 0.07, [], S.sc, r, { t: 0.3, row: 0.21, len: 0.36 });
    }
    for (let i = 0; i < 6; i++) steinig(g, () => g.box(f, ((i + 0.5) / 6 - 0.5) * (2 * W + 0.14), h - 0.08, 0, (2 * W + 0.14) / 6 - 0.012, 0.09, 1.76, P.stoneC(r, S.sc, 0.5)));
    for (const e of [-1, 1]) {
      const F = f.sub(e * 0.84, 0, -0.1);
      kuppel(F, h, R, R * r.r(0.9, 1.15));
      maul(g, Z.wallMap(F, -0.4, R - 0.1, 0.4, R - 0.1), 0.4, h + 0.02, 0.38, 0.38, r, S.sc, 0.1);
      if (e > 0 || r.is(0.5)) glut(g, F, 0, h + 0.04, R + 0.06, 0.32, r);
      else brote(F, -0.12, h, R + 0.12, 2);
      maul(g, Z.wallMap(f, -W, 0.8, W, 0.8), W + e * 0.84, 0.02, 0.5, 0.46, r, S.sc, 0.06);
      for (let i = 0; i < 7; i++) g.tube(F.p(-0.16 + (i % 4) * 0.11 + ((i / 4) | 0) * 0.05, 0.07 + ((i / 4) | 0) * 0.11, 0.78), F.p(-0.16 + (i % 4) * 0.11 + ((i / 4) | 0) * 0.05, 0.07 + ((i / 4) | 0) * 0.11, 1.06), 0.053, vary(r, S.wc, 0.2), 6);
    }
    rohr(f, 0, h, -0.35, 1.7);
    brote(f, -0.2, h, 0.5, 3);
    oben = 2.7;
  }
  // Drumherum: Brotschieber, Mehlsack, Holz, Tisch mit Teig
  const e = r.p([-1, 1]),
    q = B.auf(e * 1.75, 0.35, -e * 0.3);
  schieber(g, B.auf(-e * (so === 'doppel' ? 1.85 : 1.42), so === 'haus' ? 1.0 : 0.72), 0, 0, r, S);
  if (so !== 'doppel') {
    if (r.is(0.6)) {
      holz(g, () => {
        for (let i = 0; i < 3; i++) g.box(q, 0, 0.72, (i - 1) * 0.2, 0.9, 0.05, 0.19, vary(r, S.wc, 0.12));
        for (const x of [-0.38, 0.38]) for (const z of [-0.22, 0.22]) g.box(q, x, -0.1, z, 0.07, 0.82, 0.07, ty());
      });
      brote(q, -0.2, 0.77, -0.12, 5);
      gedeck(g, q, 0.32, 0.775, 0.1, r, 0);
    } else mini.sack(g, q, r), mini.sack(g, q.sub(0.05, 0, 0.5, 1), r);
  } else mini.sack(g, B.auf(e * 1.95, 0.2), r);
  mini.logs(g, B.auf(-e * (so === 'doppel' ? 2.2 : 1.85), -0.4, 1.4), r);
  const p = f.p(0, 0, so === 'haus' ? 1.1 : 1.55),
    w = f.p(0, 0, 2.2);
  g.out.platz = [{ k: 'markt', x: p[0], z: p[2], a: f.r + Math.PI, e: [w[0], w[2]] }];
  g.out.top = f.y + oben;
  return g;
}
