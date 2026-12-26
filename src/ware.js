// Ware im Hafen: Sack, Kiste, Fass, Korb. Eine Form für Stapel, Hände und Kranhaken. Ursprung in der Mitte des Stücks.
import { Frame } from './geo.js';
import { hex, vary } from './util.js';
const Z = new Frame(),
  EISEN = hex(0x3c3b3d),
  HOLZ = [0xa9825a, 0x8d6a46, 0xb8945f].map(hex),
  JUTE = [0xbfa878, 0xc9b58a, 0xa8946a].map(hex),
  OBST = [0xc8452e, 0x86a83c, 0xe58a2b, 0xc98842, 0x9fb4bd].map(hex);
// Maße: b quer, h hoch, t tief
export const MASS = { sack: { b: 0.38, h: 0.29, t: 0.64 }, kiste: { b: 0.8, h: 0.42, t: 0.5 }, fass: { b: 0.5, h: 0.62, t: 0.5 }, korb: { b: 0.46, h: 0.24, t: 0.46 } };
export const ARTEN = Object.keys(MASS);
// Lage im Stapel vor der Wand: [quer, hoch], immer von unten nach oben gefüllt
export const STAPEL = {
  sack: [[-0.63, 0], [-0.21, 0], [0.21, 0], [0.63, 0], [-0.42, 1], [0, 1], [0.42, 1], [-0.21, 2], [0.21, 2]].map(([x, j]) => [x, 0.145 + j * 0.25]),
  kiste: [[-0.43, 0], [0.43, 0], [-0.43, 1], [0.43, 1], [0, 2]].map(([x, j]) => [x, 0.21 + j * 0.425]),
  fass: [-0.81, -0.27, 0.27, 0.81].map((x) => [x, 0.31]),
  korb: [[-0.75, 0], [-0.25, 0], [0.25, 0], [0.75, 0], [-0.5, 1], [0, 1], [0.5, 1]].map(([x, j]) => [x, 0.12 + j * 0.27]),
};
export function stueck(g, k, r, f = Z) {
  if (k === 'sack') {
    const c = vary(r, r.p(JUTE), 0.1);
    g.sphere(f.p(0, 0, 0), 0.19, 0.145, 0.3, c, 0, 8, 6);
    g.sphere(f.p(0, -0.03, 0.12), 0.18, 0.112, 0.16, c.map((v) => v * 0.95), 0, 7, 4);
    g.tube(f.p(0, 0.02, 0.27), f.p(0, 0.04, 0.33), 0.045, hex(0x6b4f30), 6);
    g.tube(f.p(0, 0.04, 0.33), f.p(0, 0.06, 0.38), 0.075, c, 6);
  } else if (k === 'kiste') {
    const c = r.p(HOLZ),
      { b, h, t } = MASS.kiste;
    g.box(f, 0, -h / 2 + 0.02, 0, b - 0.06, h - 0.05, t - 0.06, c.map((v) => v * 0.3));
    for (let i = 0; i < 3; i++) {
      const y = -h / 2 + (i * h) / 3 + 0.008,
        l = h / 3 - 0.018;
      for (const e of [-1, 1]) {
        g.box(f, 0, y, e * (t / 2 - 0.02), b, l, 0.035, vary(r, c, 0.16));
        g.box(f, e * (b / 2 - 0.02), y, 0, 0.035, l, t - 0.06, vary(r, c, 0.16));
      }
    }
    for (let i = 0; i < 4; i++) g.box(f, 0, h / 2 - 0.035, (i - 1.5) * (t / 4), b, 0.03, t / 4 - 0.012, vary(r, c, 0.16));
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(f, x * (b / 2 - 0.045), -h / 2, z * (t / 2 - 0.005), 0.08, h, 0.03, c.map((v) => v * 0.72));
  } else if (k === 'fass') {
    const c = vary(r, r.p(HOLZ), 0.1);
    g.cyl(f, 0, -0.31, 0, 0.2, 0.25, 0.31, 10, c);
    g.cyl(f, 0, 0, 0, 0.25, 0.2, 0.31, 10, c.map((v) => v * 1.06));
    for (const [y, R] of [[-0.27, 0.213], [-0.12, 0.239], [0.09, 0.241], [0.24, 0.218]]) g.cyl(f, 0, y, 0, R + 0.006, R + 0.006, 0.035, 10, EISEN);
    g.cyl(f, 0, 0.305, 0, 0.17, 0.17, 0.012, 10, c.map((v) => v * 0.7));
  } else {
    const c = vary(r, hex(0xb98d50), 0.12),
      o = r.p(OBST);
    g.cyl(f, 0, -0.12, 0, 0.165, 0.22, 0.21, 10, c);
    g.cyl(f, 0, 0.06, 0, 0.235, 0.235, 0.045, 10, c.map((v) => v * 0.78), 0, false);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        R = 0.17 * Math.sqrt(i / 9);
      g.sphere(f.p(Math.cos(a) * R, 0.1 + (i < 3 ? 0.02 : 0), Math.sin(a) * R), 0.055, 0.045, 0.06, vary(r, o, 0.2), 0, 6, 4);
    }
  }
}
