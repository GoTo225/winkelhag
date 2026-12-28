// Tiere: Herden auf der Wiese, Hof- und Haustiere, Wild am Waldrand, Vögel und Fische am Wasser.
import * as T from '../vendor/three.webgpu.js';
import { Frame } from './geo.js';
import { Rig } from './rig.js';
import { WL } from './shade.js';
import { hex, vary, mixc, rng, lerp, clamp, TAU, hyp } from './util.js';
import { STUFE, FACH, MEHR, PLAY } from './mass.js';
import { cc, NN } from './nav.js';
const Z0 = new Frame(),
  D = hex(0x1a1512),
  rr = (a, b) => a + Math.random() * (b - a),
  pick = (l) => l[(Math.random() * l.length) | 0],
  wrap = (d) => {
    d %= TAU;
    return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d;
  };
// Höchster Punkt eines Modells senkrecht über x, z, unterhalb von top. Lotrecht geht das viel schneller als mit einem Raycaster
function lot(m, x, top, z) {
  const P = m.geometry.attributes.position?.array,
    I = m.geometry.index?.array;
  if (!P || !I) return null;
  x -= m.position.x;
  z -= m.position.z;
  top -= m.position.y;
  let y = -Infinity;
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3,
      b = I[i + 1] * 3,
      c = I[i + 2] * 3,
      ax = P[a] - x,
      bx = P[b] - x,
      cx = P[c] - x;
    if ((ax > 0 && bx > 0 && cx > 0) || (ax < 0 && bx < 0 && cx < 0)) continue;
    const az = P[a + 2] - z,
      bz = P[b + 2] - z,
      cz = P[c + 2] - z;
    if ((az > 0 && bz > 0 && cz > 0) || (az < 0 && bz < 0 && cz < 0)) continue;
    const u = bx * cz - cx * bz,
      v = cx * az - ax * cz,
      w = ax * bz - bx * az,
      s = u + v + w;
    if (!s || (u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue;
    const h = (P[a + 1] * u + P[b + 1] * v + P[c + 1] * w) / s;
    if (h <= top && h > y) y = h;
  }
  return y > -Infinity ? y + m.position.y : null;
}
// Vierbeiner: 0 Körper 1 Hals und Kopf 2 Schwanz 3.. je Bein oben und unten (HL VL HR VR)
export const QB = 11,
  BB = 6;
export const LAY = [0, 0.25, 0.5, 0.75];
const K4 = {
  schaf: { H: 0.4, u: 0.2, l: 0.2, zb: -0.2, zf: 0.2, w: 0.1, n: [0, 0.16, 0.3], v: 0.4, gr: 0.95 },
  ziege: { H: 0.42, u: 0.2, l: 0.22, zb: -0.2, zf: 0.2, w: 0.09, n: [0, 0.12, 0.3], v: 0.5, gr: 0.95 },
  kuh: { H: 0.72, u: 0.36, l: 0.36, zb: -0.46, zf: 0.42, w: 0.19, n: [0, 0.18, 0.62], v: 0.45, gr: 1.0 },
  schwein: { H: 0.27, u: 0.13, l: 0.14, zb: -0.24, zf: 0.24, w: 0.12, n: [0, 0.05, 0.4], v: 0.45, gr: 0.42 },
  hund: { H: 0.32, u: 0.16, l: 0.16, zb: -0.17, zf: 0.16, w: 0.065, n: [0, 0.07, 0.2], v: 1.2, gr: 0.7 },
  katze: { H: 0.19, u: 0.095, l: 0.095, zb: -0.12, zf: 0.12, w: 0.045, n: [0, 0.045, 0.14], v: 0.6, gr: 0.6 },
  reh: { H: 0.62, u: 0.3, l: 0.32, zb: -0.26, zf: 0.26, w: 0.085, n: [0, 0.1, 0.34], v: 0.7, gr: 1.5 },
  pferd: { H: 0.86, u: 0.42, l: 0.44, zb: -0.48, zf: 0.44, w: 0.16, n: [0, 0.16, 0.6], v: 1, gr: 1.2 },
  ochse: { H: 0.74, u: 0.37, l: 0.37, zb: -0.5, zf: 0.46, w: 0.21, n: [0, 0.2, 0.7], v: 0.8, gr: 0.8 },
};
export { K4 };
export function quad(kind, seed, o = {}) {
  const g = new Rig(seed),
    r = rng(seed, 31),
    k = K4[kind];
  const legs = (c, c2, a, b, hoof, hb = hoof) => {
    for (let i = 0; i < 4; i++) {
      const back = i % 2 === 0;
      g.on(3 + i * 2).loft(
        [
          [-k.u - 0.01, b, b],
          [0.02, a, a * (back ? 1.5 : 1.25), back ? 0.01 : 0],
          [0.08 + k.H * 0.12, a * 0.8, a * 1.3],
        ],
        7,
        c,
      );
      g.on(4 + i * 2).loft(
        [
          [-k.l + 0.045, b * 0.85, b * 0.85],
          [0.02, b, b * 1.05],
        ],
        6,
        c2,
      );
      g.loft(
        [
          [-k.l, b * 1.3, b * 1.5, b * 0.3],
          [-k.l + 0.055, b * 0.95, b],
        ],
        6,
        i % 2 ? hoof : hb,
      );
    }
  };
  const eyes = (x, y, z, s) => {
    for (const e of [-1, 1]) g.sphere([e * x, y, z], s * 0.6, s, s, D, 0, 5, 4);
  };
  let sc = o.s || 1;
  if (kind === 'schaf') {
    const w = o.black ? hex(0x3b322e) : vary(r, hex(0xeee7d6), 0.08),
      f = o.black || r.is(0.6) ? hex(0x332a26) : hex(0xd9cdb8);
    g.on(0);
    for (let i = 0; i < 64; i++) {
      const y = 1 - (2 * (i + 0.5)) / 64,
        a = i * 2.39996 + r() * 0.4,
        q = Math.sqrt(1 - y * y);
      g.sphere([Math.sin(a) * q * 0.19, 0.08 + y * 0.17, Math.cos(a) * q * 0.32], r.r(0.075, 0.105), 0.085, 0.09, vary(r, w, 0.09), 0, 5, 4);
    }
    g.on(1).loft([[-0.06, 0.07, 0.08, -0.02], [0.08, 0.085, 0.095, 0.07], [0.2, 0.075, 0.085, 0.06], [0.29, 0.045, 0.05, 0.03]], 8, f, 0, 1);
    for (let i = 0; i < 7; i++) g.sphere([r.r(-0.05, 0.05), 0.15 + r() * 0.03, r.r(-0.02, 0.09)], 0.05, 0.045, 0.05, vary(r, w, 0.09), 0, 5, 4);
    for (const e of [-1, 1]) g.sphere([e * 0.12, 0.09, 0.05], 0.062, 0.022, 0.032, f, 0, 5, 3);
    eyes(0.076, 0.1, 0.16, 0.02);
    g.on(2).sphere([0, -0.04, -0.02], 0.045, 0.08, 0.045, w, 0, 5, 4);
    legs(w.map((v) => v * 0.9), f, 0.055, 0.032, f);
  } else if (kind === 'ziege') {
    const c = vary(r, r.p([hex(0xe6dccb), hex(0x8a5a34), hex(0x4a3f3a), hex(0xb99467)]), 0.1),
      c2 = r.is(0.5) ? hex(0xefe8da) : c.map((v) => v * 0.6);
    g.on(0).loft([[-0.33, 0.06, 0.08, 0.08], [-0.25, 0.135, 0.15, 0.05], [0, 0.155, 0.17, 0.03], [0.22, 0.125, 0.155, 0.05], [0.33, 0.06, 0.08, 0.1]], 9, (j) => (i) => (j === 1 ? c2 : c), 0, 1);
    g.on(1).loft([[-0.02, 0.065, 0.075, -0.02], [0.1, 0.055, 0.06, 0.15], [0.16, 0.065, 0.07, 0.21], [0.33, 0.04, 0.045, 0.14]], 8, (j) => (j === 2 ? c2 : c), 0, 1);
    g.loft([[0.0, 0.004, 0.004, 0.27], [0.12, 0.022, 0.018, 0.27]], 5, c2);
    for (const e of [-1, 1]) {
      g.sphere([e * 0.1, 0.2, 0.12], 0.055, 0.018, 0.026, c, 0, 5, 3);
      for (let i = 0; i < 4; i++) {
        const q = (t) => [e * (0.03 + t * 0.03), 0.26 + Math.sin(t * 2) * 0.13, 0.14 - (1 - Math.cos(t * 2)) * 0.09];
        g.tube(q(i / 4), q((i + 1) / 4), 0.018 - i * 0.003, hex(0x6b5b48), 5);
      }
    }
    eyes(0.055, 0.21, 0.2, 0.017);
    g.on(2).loft([[0, 0.025, 0.025], [0.09, 0.012, 0.02, -0.03]], 5, c2);
    legs(c, c2, 0.048, 0.026, D);
  } else if (kind === 'kuh' || kind === 'ochse') {
    const c = vary(r, o.c || r.p([hex(0x7a4326), hex(0xe9e0d0), hex(0xa5683a), hex(0x3a2f2b), hex(0xc9a27a)]), 0.08),
      c2 = o.c ? c.map((v) => v * 0.75) : r.p([hex(0xefe8da), hex(0x2e2622), hex(0x8a4d2c)]),
      sp = [...Array(5)].map(() => [r.i(5), r.i(12), 1 + r.i(2), 2 + r.i(3)]),
      pat = o.c ? () => () => c : (j) => (i) => (sp.some((s) => j >= s[0] && j < s[0] + s[2] && (i - s[1] + 12) % 12 < s[3]) ? c2 : c),
      B = kind === 'ochse' ? 1.12 : 1;
    g.on(0).loft(
      [
        [-0.66, 0.1, 0.12, 0.14],
        [-0.58, 0.22 * B, 0.24, 0.05],
        [-0.3, 0.28 * B, 0.3 * B, 0.0],
        [0.05, 0.3 * B, 0.33 * B, -0.03],
        [0.35, 0.26 * B, 0.32 * B, 0.03],
        [0.58, 0.18 * B, 0.24 * B, 0.08],
        [0.68, 0.1, 0.13, 0.12],
      ],
      12,
      pat,
      0,
      1,
    );
    if (kind === 'kuh') g.sphere([0, -0.3, -0.28], 0.12, 0.09, 0.13, hex(0xe0a898), 0, 7, 5);
    g.on(1).loft([[-0.12, 0.14 * B, 0.19 * B, -0.04], [0.1, 0.12 * B, 0.15 * B, 0.1], [0.2, 0.12, 0.125, 0.15], [0.36, 0.1, 0.1, 0.08], [0.47, 0.095, 0.08, 0.02]], 9, (j) => (j === 2 ? c2 : c), 0, 1);
    g.sphere([0, 0.01, 0.48], 0.09, 0.07, 0.05, hex(0xd9a593), 0, 7, 5);
    for (const e of [-1, 1]) {
      g.sphere([e * 0.17, 0.18, 0.17], 0.085, 0.035, 0.045, c, 0, 6, 4);
      for (let i = 0; i < 4; i++) {
        const q = (t) => [e * (0.09 + Math.sin(t * 1.7) * 0.15), 0.25 + t * t * 0.17, 0.19 + t * 0.05];
        g.tube(q(i / 4), q((i + 1) / 4), 0.025 - i * 0.005, hex(0xe5dcc6), 6);
      }
      g.sphere([e * 0.035, 0.03, 0.525], 0.014, 0.018, 0.01, D, 0, 4, 3);
    }
    eyes(0.105, 0.16, 0.29, 0.026);
    if (kind === 'kuh' && r.is(0.6)) {
      g.loft([[-0.19, 0.06, 0.05, 0.02], [-0.1, 0.035, 0.03, 0.02]], 7, hex(0xc9a24e));
    }
    if (kind === 'ochse') g.on(0).box(Z0, 0, 0.33, 0.55, 0.62, 0.1, 0.12, hex(0x6f4a2b));
    g.on(2).loft([[-0.5, 0.012, 0.012, -0.06], [-0.1, 0.02, 0.02, -0.03], [0.02, 0.03, 0.03]], 5, c);
    g.sphere([0, -0.54, -0.06], 0.04, 0.09, 0.04, c.map((v) => v * 0.45), 0, 5, 4);
    legs(c, pat(3)(4), 0.1 * B, 0.05 * B, hex(0x2c2521));
  } else if (kind === 'schwein') {
    const c = vary(r, r.p([hex(0xe3a592), hex(0xd99a86), hex(0xb77c68)]), 0.08),
      c2 = r.is(0.5) ? hex(0x3f302b) : c;
    g.on(0).loft([[-0.42, 0.07, 0.08, 0.07], [-0.34, 0.17, 0.17, 0.03], [-0.05, 0.21, 0.205, 0.0], [0.2, 0.19, 0.19, 0.02], [0.4, 0.13, 0.14, 0.04]], 11, (j) => (i) => (j > 1 && (i * 7 + j * 3) % 5 < 2 ? c2 : c), 0, 1);
    g.on(1).loft([[-0.06, 0.13, 0.135, 0.0], [0.1, 0.115, 0.115, 0.0], [0.2, 0.065, 0.065, -0.03], [0.27, 0.062, 0.058, -0.035]], 9, c, 0, 1);
    g.sphere([0, -0.035, 0.272], 0.058, 0.052, 0.014, hex(0xd38474), 0, 8, 3);
    for (const e of [-1, 1]) {
      g.sphere([e * 0.022, -0.035, 0.285], 0.011, 0.014, 0.006, D, 0, 4, 3);
      g.quad([e * 0.05, 0.1, 0.05], [e * 0.13, 0.09, 0.03], [e * 0.13, 0.05, 0.16], [e * 0.06, 0.1, 0.12], c.map((v) => v * 0.85));
    }
    eyes(0.082, 0.045, 0.145, 0.014);
    g.on(2);
    for (let i = 0; i < 7; i++) {
      const q = (t) => [Math.sin(t * 9) * 0.03, 0.02 + Math.cos(t * 9) * 0.03, -t * 0.12];
      g.tube(q(i / 7), q((i + 1) / 7), 0.011, c, 4);
    }
    legs(c, c, 0.07, 0.04, hex(0x5a4038));
  } else if (kind === 'hund') {
    const c = vary(r, r.p([hex(0x8a5a32), hex(0x2c2624), hex(0xd8b98a), hex(0xeae2d2), hex(0x8b8178)]), 0.1),
      c2 = r.p([hex(0xf0e8da), c.map((v) => v * 0.55), c]),
      th = r.r(0.85, 1.2),
      fluf = r.is(0.35);
    g.on(0).loft([[-0.25, 0.04, 0.05, 0.05], [-0.19, 0.075 * th, 0.085, 0.03], [0, 0.07 * th, 0.08 * th, 0.035], [0.13, 0.09 * th, 0.115 * th, 0.01], [0.22, 0.06, 0.08, 0.05]], 9, (j) => (j === 2 ? c2 : c), 0, 1);
    if (fluf) for (let i = 0; i < 26; i++) g.sphere([r.r(-0.07, 0.07), r.r(-0.03, 0.11), r.r(-0.2, 0.2)], 0.05, 0.045, 0.055, vary(r, c, 0.12), 0, 5, 4);
    g.on(1).loft([[-0.03, 0.055 * th, 0.06 * th, 0.0], [0.06, 0.05 * th, 0.055, 0.09], [0.1, 0.07, 0.07, 0.13], [0.18, 0.055, 0.055, 0.12], [0.27, 0.03, 0.032, 0.09]], 8, (j) => (j === 3 ? c2 : c), 0, 1);
    g.sphere([0, 0.103, 0.273], 0.018, 0.015, 0.014, D, 0, 5, 4);
    const er = r.i(2);
    for (const e of [-1, 1])
      er ? g.sphere([e * 0.072, 0.115, 0.1], 0.018, 0.062, 0.035, c.map((v) => v * 0.75), 0, 5, 4) : g.loft([[0.16, 0.028, 0.018, 0.1, e * 0.045], [0.25, 0.004, 0.004, 0.095, e * 0.055]], 4, c.map((v) => v * 0.8));
    eyes(0.042, 0.148, 0.17, 0.013);
    g.loft([[-0.0, 0.062 * th, 0.05, 0.045], [0.03, 0.06 * th, 0.05, 0.05]], 8, r.p([hex(0xa33b2e), hex(0x35607f)]));
    g.on(2).loft([[0, 0.022, 0.022], [0.12, fluf ? 0.035 : 0.017, fluf ? 0.035 : 0.017, -0.05], [0.24, 0.006, 0.006, -0.05]], 5, c2 === c ? c : (j) => (j ? c2 : c));
    legs(c, c2, 0.042, 0.021, c2);
  } else if (kind === 'katze') {
    const k2 = r.i(4),
      c = [hex(0xc47a3a), hex(0x26221f), hex(0x8b8278), hex(0xefe7da)][k2],
      c2 = [hex(0x9a5522), hex(0x26221f), hex(0x5b544c), hex(0xc47a3a)][k2],
      w = r.is(0.6) ? hex(0xf2ebdf) : c;
    g.on(0).loft([[-0.17, 0.03, 0.035, 0.03], [-0.12, 0.055, 0.062, 0.015], [-0.03, 0.052, 0.058, 0.015], [0.03, 0.05, 0.056, 0.015], [0.09, 0.052, 0.062, 0.012], [0.16, 0.035, 0.045, 0.03]], 8, (j) => (j % 2 ? c2 : c), 0, 1);
    g.on(1).sphere([0, 0.055, 0.045], 0.056, 0.05, 0.053, c, 0, 8, 6);
    g.sphere([0, 0.038, 0.09], 0.026, 0.02, 0.018, w, 0, 6, 4);
    g.sphere([0, 0.048, 0.106], 0.007, 0.006, 0.006, hex(0xc77a72), 0, 4, 3);
    for (const e of [-1, 1]) {
      g.loft([[0.085, 0.022, 0.012, 0.04, e * 0.032], [0.135, 0.003, 0.003, 0.038, e * 0.038]], 4, c2);
      g.sphere([e * 0.024, 0.065, 0.092], 0.009, 0.011, 0.007, hex(0x7a9a3a), 0, 5, 4);
      g.sphere([e * 0.024, 0.065, 0.098], 0.003, 0.009, 0.003, D, 0, 4, 3);
    }
    g.on(2);
    for (let i = 0; i < 6; i++) {
      const q = (t) => [Math.sin(t * 2.2) * 0.03, Math.sin(t * 1.7) * 0.16, -t * 0.17];
      g.tube(q(i / 6), q((i + 1) / 6), 0.015 - i * 0.0008, i % 2 ? c2 : c, 5);
    }
    legs(c, w, 0.027, 0.0145, w);
  } else if (kind === 'reh') {
    const c = vary(r, o.fawn ? hex(0xb0703c) : hex(0x96602f), 0.08),
      be = hex(0xe2d0b0);
    g.on(0).loft([[-0.38, 0.05, 0.07, 0.07], [-0.3, 0.12, 0.14, 0.03], [-0.02, 0.125, 0.145, 0.0], [0.24, 0.115, 0.15, 0.02], [0.36, 0.06, 0.09, 0.08]], 9, (j) => (i) => (i > 2 && i < 6 ? be : c), 0, 1);
    g.sphere([0, 0.07, -0.37], 0.06, 0.08, 0.03, hex(0xf3ecde), 0, 7, 4);
    if (o.fawn) for (let i = 0; i < 16; i++) g.sphere([(i % 2 ? 1 : -1) * r.r(0.08, 0.115), r.r(0.0, 0.11), r.r(-0.26, 0.22)], 0.016, 0.016, 0.016, hex(0xf3ecde), 0, 4, 3);
    g.on(1).loft([[-0.04, 0.075, 0.09, -0.03], [0.08, 0.055, 0.065, 0.2], [0.13, 0.055, 0.06, 0.31], [0.19, 0.058, 0.06, 0.35], [0.3, 0.036, 0.036, 0.31], [0.36, 0.028, 0.026, 0.29]], 8, (j) => (j > 3 ? be : c), 0, 1);
    g.sphere([0, 0.295, 0.362], 0.021, 0.018, 0.012, D, 0, 5, 4);
    for (const e of [-1, 1]) {
      g.sphere([e * 0.095, 0.41, 0.13], 0.055, 0.032, 0.018, c, 0, 6, 4);
      if (o.stag) {
        const q = (t) => [e * (0.03 + Math.sin(t * 1.9) * 0.2), 0.4 + t * 0.44, 0.15 - Math.sin(t * 3) * 0.1];
        for (let i = 0; i < 6; i++) g.tube(q(i / 6), q((i + 1) / 6), 0.018 - i * 0.0018, hex(0x7a5c3c), 5);
        for (const t of [0.25, 0.5, 0.75]) {
          const a = q(t);
          g.tube(a, [a[0] + e * 0.02, a[1] + 0.1, a[2] + 0.13 - t * 0.08], 0.011, hex(0x9a7c58), 4);
        }
      }
    }
    eyes(0.054, 0.365, 0.21, 0.017);
    g.on(2).loft([[-0.09, 0.012, 0.012, -0.03], [0.02, 0.03, 0.025]], 5, hex(0xf3ecde));
    legs(c, c, 0.062, 0.025, D);
  } else if (kind === 'pferd') {
    const c = vary(r, o.c, 0.06),
      m = o.m;
    g.on(0).loft(
      [
        [-0.68, 0.09, 0.12, 0.12],
        [-0.58, 0.22, 0.25, 0.05],
        [-0.3, 0.245, 0.27, 0.0],
        [0.05, 0.235, 0.27, -0.01],
        [0.36, 0.225, 0.29, 0.02],
        [0.58, 0.15, 0.22, 0.08],
        [0.68, 0.08, 0.11, 0.1],
      ],
      12,
      c,
      0,
      1,
    );
    // Geschirr, auf der Koppel ohne
    if (!o.frei) g.loft([[0.4, 0.24, 0.31, 0.02], [0.47, 0.215, 0.29, 0.05]], 12, hex(0x4a2e1c), 0, 1);
    if (!o.frei) g.loft([[0.0, 0.245, 0.282, -0.01], [0.07, 0.245, 0.285, -0.008]], 12, hex(0x6b2f25), 0, 1);
    g.on(1).loft([[-0.12, 0.12, 0.2, -0.04], [0.06, 0.095, 0.15, 0.2], [0.16, 0.085, 0.115, 0.42], [0.24, 0.088, 0.1, 0.5], [0.4, 0.07, 0.08, 0.4], [0.55, 0.06, 0.062, 0.29]], 9, (j) => (j === 4 ? c.map((v) => v * 0.75) : c), 0, 1);
    for (const e of [-1, 1]) {
      g.loft([[0.57, 0.022, 0.02, 0.2, e * 0.05], [0.68, 0.004, 0.004, 0.21, e * 0.055]], 5, c);
      g.sphere([e * 0.03, 0.29, 0.595], 0.012, 0.014, 0.01, D, 0, 4, 3);
      if (!o.frei) g.tube([e * 0.062, 0.33, 0.5], [e * 0.09, 0.52, 0.22], 0.01, hex(0x4a2e1c), 4);
    }
    eyes(0.082, 0.47, 0.32, 0.022);
    if (r.is(0.6)) g.sphere([0, 0.45, 0.39], 0.026, 0.09, 0.05, hex(0xf2ebdf), 0, 6, 4);
    for (let i = 0; i < 20; i++) {
      const t = i / 20;
      g.sphere([r.r(-0.03, 0.05), 0.12 + t * 0.47, -0.1 + t * 0.24], 0.035, 0.075, 0.045, vary(r, m, 0.18), 0, 5, 4);
    }
    g.sphere([0, 0.58, 0.25], 0.04, 0.05, 0.07, m, 0, 5, 4);
    g.on(2).loft([[-0.62, 0.025, 0.03, -0.14], [-0.35, 0.065, 0.06, -0.13], [-0.05, 0.04, 0.04, -0.05], [0.03, 0.03, 0.03, 0.02]], 7, m);
    const wh = r.is(0.5) ? hex(0xeee6d8) : c.map((v) => v * 0.6);
    legs(c, c.map((v) => v * 0.85), 0.105, 0.05, D, D);
    for (let i = 0; i < 4; i++) g.on(4 + i * 2).loft([[-0.41, 0.075, 0.08], [-0.28, 0.05, 0.05]], 7, i < 2 || r.is(0.5) ? wh : c);
  }
  g.fill();
  return { g, s: sc };
}
// 0 Körper 1 Kopf 2/3 Beine 4/5 Flügel
export function bird(kind, seed, o = {}) {
  const g = new Rig(seed),
    r = rng(seed, 41);
  if (kind === 'huhn') {
    const c = vary(r, o.chick ? hex(0xf0cf5a) : r.p([hex(0xc98f4e), hex(0xf0e8da), hex(0x7a4022), hex(0x2f2a2a), hex(0xb56a34)]), 0.1),
      t = o.cock ? hex(0x1f4a3c) : c.map((v) => v * 0.6);
    g.on(0).loft([[-0.19, 0.03, 0.04, 0.11], [-0.12, 0.085, 0.1, 0.04], [0.02, 0.105, 0.115, 0.01], [0.12, 0.06, 0.08, 0.05]], 8, c, 0, 1);
    if (!o.chick)
      for (let i = 0; i < (o.cock ? 6 : 4); i++) {
        const x = (i - 1.5) * 0.02,
          h = o.cock ? 0.24 : 0.12;
        g.quad([x - 0.012, 0.06, -0.14], [x + 0.012, 0.06, -0.14], [x * 2 + 0.02, 0.08 + h, -0.23 - i * 0.012], [x * 2 - 0.02, 0.05 + h, -0.25 - i * 0.012], vary(r, t, 0.2));
      }
    g.on(1).loft([[-0.03, 0.05, 0.05], [0.09, 0.036, 0.036, 0.03], [0.14, 0.045, 0.047, 0.035], [0.19, 0.02, 0.022, 0.035]], 7, o.cock ? hex(0xd9923a) : c);
    g.loft([[0.07, 0.016, 0.014, 0.12], [0.125, 0.012, 0.01, 0.12]].map((q, i) => [q[3] - 0.05 + i * 0.05, 0.016 - i * 0.012, 0.012 - i * 0.009, 0.135]), 4, hex(0xe0a030), 0, 1);
    if (!o.chick) {
      for (let i = 0; i < 3; i++) g.sphere([0, 0.19 + (i === 1 ? 0.018 : 0) * (o.cock ? 1.6 : 1), 0.01 + i * 0.025], 0.009, o.cock ? 0.032 : 0.02, 0.016, hex(0xd0302a), 0, 5, 4);
      g.sphere([0, 0.1, 0.075], 0.01, 0.024, 0.012, hex(0xd0302a), 0, 5, 4);
    }
    for (const e of [-1, 1]) g.sphere([e * 0.04, 0.148, 0.055], 0.006, 0.01, 0.01, D, 0, 4, 3);
    for (const [i, e] of [
      [2, -1],
      [3, 1],
    ]) {
      g.on(i).tube([0, 0.02, 0], [0, -0.13, 0], 0.011, hex(0xd99a30), 4);
      for (const a of [-0.5, 0, 0.5]) g.tube([0, -0.125, 0], [Math.sin(a) * 0.05, -0.135, Math.cos(a) * 0.055], 0.007, hex(0xd99a30), 3);
      g.on(i + 2).sphere([e * 0.012, -0.03, -0.05], 0.018, 0.062, 0.1, c.map((v) => v * 0.8), 0, 6, 4);
    }
  } else {
    const sw = kind === 'schwan',
      S = sw ? 2.1 : 1,
      c = sw ? (o.chick ? hex(0x9b948a) : hex(0xf4f0e6)) : o.chick ? hex(0xc9a648) : o.drake ? hex(0x9b9184) : hex(0x7a5c3c);
    g.on(0).loft(
      [
        [-0.27, 0.02, 0.018, 0.13],
        [-0.17, 0.1, 0.075, 0.06],
        [0, 0.14, 0.1, 0.03],
        [0.14, 0.1, 0.085, 0.04],
        [0.2, 0.04, 0.045, 0.07],
      ].map((q) => q.map((v) => v * S)),
      9,
      (j) => (o.drake && j === 3 ? hex(0x5a3524) : c),
      0,
      1,
    );
    g.on(1);
    if (sw) {
      const q = (t) => [0, Math.sin(t * 1.7) * 0.3 + t * 0.16, Math.sin(t * 4.6) * 0.09 + t * 0.03];
      for (let i = 0; i < 8; i++) g.tube(q(i / 8), q((i + 1.1) / 8), 0.052 - i * 0.0022, c, 7);
      const h = q(1);
      g.sphere([0, h[1] + 0.01, h[2] + 0.04], 0.045, 0.045, 0.075, c, 0, 7, 5);
      g.loft([[h[2] + 0.09, 0.025, 0.022, h[1]], [h[2] + 0.2, 0.017, 0.009, h[1] - 0.03]], 6, o.chick ? hex(0x5a5550) : hex(0xe07a2a), 0, 1);
      if (!o.chick) g.sphere([0, h[1] + 0.03, h[2] + 0.1], 0.016, 0.018, 0.02, D, 0, 5, 4);
      for (const e of [-1, 1]) g.sphere([e * 0.038, h[1] + 0.022, h[2] + 0.07], 0.007, 0.009, 0.009, D, 0, 4, 3);
    } else {
      const hc = o.drake ? hex(0x1f6b45) : c;
      g.loft([[-0.03, 0.05, 0.055], [0.1, 0.035, 0.036, 0.03]], 7, o.drake ? hex(0xeae4d4) : c);
      g.sphere([0, 0.15, 0.045], 0.05, 0.052, 0.06, hc, 0, 8, 6);
      g.loft([[0.09, 0.026, 0.018, 0.138], [0.17, 0.028, 0.008, 0.125]], 6, hex(0xe0a030), 0, 1);
      for (const e of [-1, 1]) g.sphere([e * 0.043, 0.165, 0.065], 0.007, 0.01, 0.01, D, 0, 4, 3);
    }
    for (const [i, e] of [
      [4, -1],
      [5, 1],
    ])
      g.on(i).sphere([e * 0.02 * S, 0, -0.07 * S], 0.03 * S, 0.055 * S, 0.17 * S, sw ? c.map((v) => v * 0.96) : c.map((v) => v * 0.82), 0, 7, 5);
  }
  g.fill();
  return { g, s: o.chick ? (kind === 'huhn' ? 0.5 : kind === 'schwan' ? 0.5 : 0.48) : r.r(0.92, 1.08) };
}
// Beine und Rumpf eines Vierbeiners stellen
export function pose4(C, b, k, x, y, z, a, s, ph, amp, o) {
  const lie = o.lie || 0,
    sit = o.sit || 0,
    H = k.H * (1 - lie * 0.62) * s,
    by = y + H + (o.bob || 0) * s;
  C.set(b, x, by, z, a, (o.tilt || 0) - sit * 0.55, o.roll || 0, s);
  if (sit) C.M[b * 12 + 7] -= sit * k.H * 0.2 * s;
  C.sub(b + 1, b, k.n[0], k.n[1], k.n[2], o.hy || 0, (o.hp || 0) + sit * 0.45, 0, 1);
  C.sub(b + 2, b, 0, o.th ?? k.n[1], k.zb - (k.n[2] - k.zf) * 0.95, o.ty || 0, o.tp || 0, 0, 1);
  for (let i = 0; i < 4; i++) {
    const f = (ph + LAY[i]) % 1,
      back = i % 2 === 0;
    let u = 0,
      kn = 0,
      sy = 1;
    if (amp > 0.001) {
      if (f < 0.5) u = amp * (1 - 4 * f);
      else {
        const t = (f - 0.5) * 2;
        u = -amp + 2 * amp * t * t * (3 - 2 * t);
        kn = Math.sin(t * Math.PI) * 0.75;
      }
    }
    let th = Math.asin(clamp(u / k.H, -0.8, 0.8));
    if (!kn) sy = 1 / Math.cos(th);
    if (lie) {
      th = lerp(th, 1.3, lie);
      kn = lerp(kn, 2.6, lie);
      sy = 1;
    }
    if (sit) {
      th = back ? 0.8 * sit : -0.55 * sit;
      kn = back ? 2.65 * sit : 0;
      sy = back ? 1 : 1 + 0.12 * sit;
    }
    C.sub(b + 3 + i * 2, b, (i < 2 ? -1 : 1) * k.w, 0, back ? k.zb : k.zf, 0, -th, 0, 1, sy);
    C.sub(b + 4 + i * 2, b + 3 + i * 2, 0, -k.u, 0, 0, kn, 0, 1);
  }
}
// Größe einer Herde. Auf großen Karten gibt es je Art mehrere, FACH an der Zahl
const HERDE = { schaf: 14, ziege: 4, kuh: 5, schwein: 6, reh: 7, ente: 12, schwan: 5 };
export class Beasts {
  constructor(C, W, nav) {
    this.C = C;
    this.W = W;
    this.nav = nav;
    this.L = [];
    this.pool = {};
    const add = (k, n, f) => {
      this.pool[k] = [...Array(n)].map((_, i) => {
        const b4 = K4[k],
          m = f(i),
          o = { k, b: 0, s: m.s, b4, x: 0, y: 0, z: 0, a: 0, ph: Math.random(), o: Math.random() * 50, on: false, t: 0, go: 0, hp: 0, ...m.x };
        o.b = C.add(m.g, b4 ? QB : BB);
        return o;
      });
    };
    add('schaf', 14 * FACH, (i) => ({ ...quad('schaf', i + 3, { black: i % 6 === 4, s: i % 5 === 3 ? 0.58 : 0.92 + (i % 4) * 0.06 }), x: { kid: i % 5 === 3 } }));
    add('ziege', 4 * FACH, (i) => quad('ziege', i + 40, { s: i % 4 === 3 ? 0.6 : 0.95 + (i % 4) * 0.05 }));
    add('kuh', 5 * FACH, (i) => quad('kuh', i * 7 + 61, { s: i % 5 === 4 ? 0.62 : 0.94 + (i % 3) * 0.05 }));
    add('schwein', 6 * FACH, (i) => quad('schwein', i + 80, { s: i % 6 > 2 ? 0.48 : 1 + (i % 6) * 0.07 }));
    add('hund', 6 + 3 * STUFE, (i) => quad('hund', i * 3 + 90, { s: [1, 1.25, 0.72, 1.1, 0.85, 1.35][i % 6] }));
    add('katze', 7 + 4 * STUFE, (i) => quad('katze', i * 3 + 120, { s: 1.2 + (i % 3) * 0.1 }));
    add('reh', 7 * FACH, (n, i = n % 7) => quad('reh', n + 140, { stag: i === 0 || i === 4, fawn: i === 3 || i === 6, s: i === 3 || i === 6 ? 0.62 : i === 0 ? 1.18 : 1 }));
    add('huhn', 15 + 10 * STUFE, (i) => ({ ...bird('huhn', i + 160, { cock: i % 15 === 0 || i % 15 === 9, chick: i % 5 === 4 }), x: { kid: i % 5 === 4 } }));
    add('ente', 12 * FACH, (n, i = n % 12) => ({ ...bird('ente', n + 180, { drake: i % 5 === 1, chick: i % 5 > 1 && i < 10 }), x: { kid: i % 5 > 1 && i < 10 } }));
    add('schwan', 5 * FACH, (i) => ({ ...bird('schwan', i + 200, { chick: i % 5 > 1 }), x: { kid: i % 5 > 1 } }));
    // Fische mit Ring auf dem Wasser
    this.fish = [...Array(3)].map((_, i) => {
      const g = new Rig(220 + i),
        c = [hex(0xa9b4b8), hex(0xc98f5a), hex(0x8fa58a)][i];
      g.on(0).loft([[-0.17, 0.006, 0.012], [-0.08, 0.025, 0.045], [0.05, 0.035, 0.06], [0.17, 0.008, 0.012]], 7, c, 0, 1);
      g.quad([0, 0.01, -0.15], [0, 0.07, -0.25], [0, 0, -0.21], [0, -0.07, -0.25], c.map((v) => v * 0.7));
      for (const e of [1, 2]) {
        g.on(e);
        for (let j = 0; j < 20; j++) {
          const q = (j, R) => [Math.sin((j / 20) * TAU) * R, 0, Math.cos((j / 20) * TAU) * R];
          g.quad(q(j, 1), q(j + 1, 1), q(j + 1, 0.9), q(j, 0.9), hex(0xcfe4e6), 0, null, null, [0, 1, 0]);
        }
      }
      return { b: C.add(g, 3), t: -rr(1, 9), x: 0, z: 0, a: 0, h: 0.5 };
    });
    this.jobs = [];
    this.perch = new Map();
  }
  // freie Stellen suchen und Tiere verteilen; wer noch gut steht, bleibt
  // die Brücke unter den Pfoten ist weg: ans Ufer
  runter() {
    for (const b of this.L) {
      if (!b.on || b.pl || b.k === 'ente' || b.k === 'schwan' || !this.nav.fehlt(b.x, b.z)) continue;
      const e = this.nav.near(b.x, b.z, 60);
      if (e) [b.x, b.z] = e;
    }
  }
  build(people) {
    const { W, nav } = this,
      its = W.items,
      hs = its.filter((i) => i.t === 'house' || i.t === 'barn'),
      barns = its.filter((i) => i.t === 'barn'),
      homes = hs.length;
    this.water = [];
    this.deep = [];
    for (let k = 0; k < NN * NN; k += 7) {
      if (nav.wd[k] < 5) continue;
      this.water.push(k);
      if (nav.wd[k] >= 9 && nav.wsize[nav.wcomp[k]] > 150) this.deep.push(k);
    }
    const big = this.water.length;
    const want = {
      schaf: Math.min(14, 5 + homes),
      ziege: homes > 3 ? 4 : 0,
      kuh: barns.length ? Math.min(5, barns.length * 2) : 0,
      schwein: homes > 5 ? 6 : barns.length ? 4 : 0,
      hund: Math.min(this.pool.hund.length, Math.floor(homes / 5)),
      katze: Math.min(this.pool.katze.length, Math.ceil(homes / 3)),
      reh: 7 * FACH,
      huhn: homes ? Math.min(this.pool.huhn.length, 2 + homes) : 0,
      ente: big > 30 ? 12 : 0,
      schwan: this.deep.length > 25 ? 5 : 0,
    };
    // je 25 weitere Häuser oder reichlich mehr Wasser eine weitere Herde
    if (STUFE) {
      const m = 1 + Math.min(STUFE, Math.floor(homes / 25)),
        n = 1 + Math.min(STUFE, Math.floor(big / 900));
      for (const k of ['schaf', 'ziege', 'schwein']) if (want[k] === HERDE[k]) want[k] *= m;
      want.kuh = Math.min(5 * FACH, barns.length * 2);
      want.ente *= n;
      want.schwan *= n;
    }
    // Herdenmitten: offene Wiese mit Abstand zu Häusern
    this.herd ??= {};
    const open = (x, z, m) => nav.d[nav.k(x, z)] >= m && nav.pi[nav.k(x, z)] < 0 && nav.c[nav.k(x, z)] < 80;
    const find = (art, f, R, min) => Array.from({ length: FACH }, (_, i) => (want[art] > i * HERDE[art] ? such(art, i, f, R, min) : null));
    const such = (art, nr, f, R, min) => {
      const key = art + (nr || ''),
        h = this.herd[key];
      if (h && open(h.x, h.z, Math.min(min, 6)) && h.it === undefined) return h;
      let best = null,
        bs = -1;
      for (let i = 0; i < 160; i++) {
        const [x, z] = f();
        if (hyp(x, z) > PLAY || !open(x, z, min)) continue;
        let s = 0;
        for (let j = 0; j < 16; j++) s += open(x + Math.sin(j * 2.4) * R * Math.sqrt(j / 16), z + Math.cos(j * 2.4) * R * Math.sqrt(j / 16), 3);
        if (nr) for (let j = 0; j < nr; j++) {
          const o = this.herd[art + (j || '')]; // die andere Herde weidet woanders
          if (o && hyp(o.x - x, o.z - z) < 40) s -= 9;
        }
        if (art === 'reh') for (const b of hs) s -= hyp(b.x - x, b.z - z) < 13 ? 8 : 0;
        if (s > bs) {
          bs = s;
          best = { x, z, R };
        }
      }
      return (this.herd[key] = bs > 5 ? best : null);
    };
    const far = (a, b) => () => {
      const w = Math.random() * TAU,
        R = rr(a, b);
      return [Math.sin(w) * R, Math.cos(w) * R];
    };
    const byB = (l) => () => {
      const b = pick(l.length ? l : [{ x: 0, z: 0 }]),
        w = Math.random() * TAU,
        R = rr(5, 11);
      return [b.x + Math.sin(w) * R, b.z + Math.cos(w) * R];
    };
    const C = {
      schaf: find('schaf', far(14, 50 + MEHR), 6.5, 6),
      ziege: find('ziege', byB(hs), 4, 5),
      kuh: find('kuh', byB(barns), 6, 7),
      schwein: find('schwein', byB(barns.length ? barns : hs), 3.5, 5),
      reh: find('reh', far(49 + MEHR * 0.6, 59 + MEHR), 6, 6),
    };
    const zu = (k, i) => C[k]?.[(i / HERDE[k]) | 0];
    this.want = want;
    this.hens = hs;
    this.dogs = people;
    for (const k in this.pool) {
      const n = want[k] || 0;
      this.pool[k].forEach((b, i) => {
        let ok = i < n;
        if (ok && b.on) {
          if (k === 'ente' || k === 'schwan') ok = nav.wd[nav.k(b.x, b.z)] >= 4;
          else if (k === 'katze') ok = !b.pl ? !b.none && nav.free(b.x, b.z) : (this.perch.get(b.pl.id)?.key === W.M.get(b.pl.id)?.key && !!W.M.get(b.pl.id));
          else if (k !== 'hund') {
            const h = zu(k, i);
            ok = nav.free(b.x, b.z) && (!h || hyp(b.x - h.x, b.z - h.z) < h.R + 5);
          }
          if (!ok) b.on = false;
        }
        if (i >= n) b.on = false;
        else if (!b.on) this.spawn(b, i, zu(k, i));
        if (!b.on) this.C.hide(b.b, b.b4 ? QB : BB);
      });
    }
  }
  spawn(b, i, h) {
    const nav = this.nav,
      k = b.k;
    let x, z;
    b.pl = null;
    b.none = false;
    if (k === 'katze') return void this.jobs.push(() => this.roost(b, i));
    for (let j = 0; j < 40; j++) {
      if (k === 'ente' || k === 'schwan') {
        const l = k === 'schwan' ? this.deep : this.water;
        if (!l.length) return;
        const m = b.kid && this.lead(b);
        if (m?.on) {
          x = m.x + rr(-1.5, 1.5);
          z = m.z + rr(-1.5, 1.5);
        } else {
          const q = pick(l);
          x = cc(q % NN);
          z = cc((q / NN) | 0);
        }
        if (nav.wd[nav.k(x, z)] < (k === 'schwan' ? 5 : 4)) continue;
      } else if (k === 'hund') {
        const l = this.dogs?.L.filter((p) => !p.kid || i % 3 === 0),
          p = l?.[STUFE ? (i * 5 + 2) % (l.length || 1) : i * 5 + 2];
        if (!p) return;
        b.own = p;
        b.tr = [];
        x = p.x;
        z = p.z;
      } else if (k === 'huhn') {
        const m = b.kid && this.lead(b);
        const q = m?.on ? m : this.hens[(i * 3) % this.hens.length];
        if (!q) return;
        const R = m?.on ? 1 : 7;
        x = q.x + rr(-R, R);
        z = q.z + rr(-R, R);
        if (!nav.free(x, z) || nav.c[nav.k(x, z)] > 80) continue;
        b.h = { x, z, R: 3 };
      } else {
        if (!h) return;
        const a = Math.random() * TAU,
          R = Math.sqrt(Math.random()) * h.R;
        x = h.x + Math.sin(a) * R;
        z = h.z + Math.cos(a) * R;
        if (!nav.free(x, z) || nav.pi[nav.k(x, z)] >= 0 || nav.c[nav.k(x, z)] > 80 || nav.d[nav.k(x, z)] < 4) continue;
        if (this.pool[k].some((q) => q !== b && q.on && hyp(q.x - x, q.z - z) < (b.b4.H + 0.3) * 1.5)) continue;
        b.h = h;
      }
      b.x = x;
      b.z = z;
      b.a = b.ta = Math.random() * TAU;
      b.t = Math.random() * 6;
      b.md = 'gras';
      b.on = true;
      b.v = 0;
      return;
    }
  }
  // Küken und Junge halten sich an das letzte große Tier davor
  lead(b) {
    const l = this.pool[b.k];
    for (let i = l.indexOf(b) - 1; i >= 0; i--) if (!l[i].kid) return l[i];
    return l.find((q) => !q.kid);
  }
  // Katzen: First oder Mauerkrone mit Strahlen von oben abtasten
  roost(b, i) {
    const W = this.W,
      l = W.items.filter((q) => W.M.get(q.id)?.mesh && W.ready(q.id) && ((q.t === 'house' && (q.h || 1) < 4) || (q.t === 'wall' && q.kind === 'mauer' && q.h < 2.6 && q.pts.length > 1)));
    if (!l.length || i % 4 === 3) {
      // eine bleibt am Boden vor den Häusern
      const h = this.hens[i % Math.max(1, this.hens.length)],
        e = h && this.nav.near(h.x + rr(-6, 6), h.z + rr(-6, 6), 8);
      if (!e) return;
      Object.assign(b, { x: e[0], z: e[1], h: { x: e[0], z: e[1], R: 4 }, on: true, md: 'gras', t: 2, none: !l.length });
      return;
    }
    for (let n = 0; n < 4; n++) {
      const it = pick(l);
      if (this.pool.katze.some((q) => q.on && q.pl?.id === it.id)) continue;
      const m = W.M.get(it.id);
      let pts = this.perch.get(it.id);
      if (!pts || pts.key !== m.key) {
        const o = m.out,
          top = (o.top || 9) + 3,
          cand = [];
        if (it.t === 'house') {
          const f = new Frame(it.x, 0, it.z, it.rot || 0),
            swap = it.d > it.w,
            L = Math.max(it.w, it.d) / 2 - 0.5;
          for (let u = -L; u <= L; u += 0.4) {
            const p = f.p(swap ? 0 : u, 0, swap ? u : 0);
            cand.push([p[0], p[2]]);
          }
        } else for (let j = 0; j < it.pts.length - 1 && j < 3; j++) for (let u = 0.15; u < 0.9; u += 0.4 / Math.max(1, hyp(it.pts[j + 1][0] - it.pts[j][0], it.pts[j + 1][1] - it.pts[j][1]))) cand.push([lerp(it.pts[j][0], it.pts[j + 1][0], u), lerp(it.pts[j][1], it.pts[j + 1][1], u)]);
        const hit = [];
        let j = 0;
        // je Bild nur ein paar Strahlen
        const run = () => {
          if (!m.mesh) return; // Haus wurde inzwischen umgebaut
          for (let q = 0; q < 2 && j < Math.min(cand.length, 26); q++, j++) {
            const [x, z] = cand[j];
            const y = lot(m.mesh, x, top, z);
            hit.push(y === null ? null : [x, y, z]);
          }
          if (j < Math.min(cand.length, 26)) return void this.jobs.unshift(run);
          // längstes Stück ohne Sprung
          let best = [],
            c = [];
          for (const h of [...hit, null]) {
            if (h && c.length && Math.abs(h[1] - c.at(-1)[1]) < 0.16) c.push(h);
            else {
              if (c.length > best.length) best = c;
              c = h ? [h] : [];
            }
          }
          const y = this.W.T.h(it.x ?? cand[0][0], it.z ?? cand[0][1]);
          this.perch.set(it.id, Object.assign(best.length > 2 && best[0][1] > y + 0.7 ? best : [], { key: m.key, id: it.id }));
          this.jobs.push(() => this.roost(b, i));
        };
        this.jobs.push(run);
        return;
      }
      if (pts.length < 3) continue;
      const u = Math.random() * (pts.length - 1);
      Object.assign(b, { pl: pts, u, tu: u, on: true, md: pick(['sitz', 'lieg', 'sitz']), t: rr(4, 20), a: Math.random() * TAU });
      this.at(b);
      return;
    }
  }
  at(b) {
    const p = b.pl,
      i = clamp(b.u | 0, 0, p.length - 2),
      f = b.u - i;
    b.x = lerp(p[i][0], p[i + 1][0], f);
    b.y = lerp(p[i][1], p[i + 1][1], f);
    b.z = lerp(p[i][2], p[i + 1][2], f);
    return Math.atan2(p[i + 1][0] - p[i][0], p[i + 1][2] - p[i][2]);
  }
  tick(t, dt, env, ms = 1) {
    const { C, nav } = this,
      t0 = performance.now();
    while (this.jobs.length && performance.now() - t0 < ms * 0.3) this.jobs.shift()();
    // Hunde warten auf ihre Leute
    if ((this.dt = (this.dt || 0) + dt) > 1.5) {
      this.dt = 0;
      this.pool.hund.forEach((b, i) => !b.on && i < this.want.hund && this.spawn(b, i));
    }
    for (const k in this.pool)
      for (const b of this.pool[k]) {
        if (!b.on) continue;
        if (b.b4) {
          if (b.pl) this.roof(b, t, dt);
          else if (k === 'hund') this.dog(b, t, dt);
          else this.graze(b, t, dt, env);
        } else if (k === 'huhn') this.hen(b, t, dt, env);
        else this.swim(b, t, dt);
      }
    this.jump(t, dt);
  }
  face(b, a, dt, k) {
    const d = wrap(a - b.a);
    b.a += clamp(d * k, -2.6, 2.6) * dt;
    return d;
  }
  // gehen, ohne in Hindernisse zu laufen; Köpfe brauchen auch Platz
  move(b, v, dt, len) {
    const nav = this.nav,
      s = Math.sin(b.a),
      c = Math.cos(b.a),
      x = b.x + s * v * dt,
      z = b.z + c * v * dt,
      hx = x + s * len,
      hz = z + c * len;
    if (nav.free(x, z) && nav.free(hx, hz) && nav.c[nav.k(hx, hz)] < 80) {
      b.x = x;
      b.z = z;
      return true;
    }
    return false;
  }
  graze(b, t, dt, env) {
    const k = b.b4,
      h = b.h,
      nav = this.nav;
    b.t -= dt;
    if (b.t < 0) {
      const q = Math.random(),
        night = env.night > 0.5;
      const lie = b.k === 'schaf' || b.k === 'kuh' || b.k === 'reh' || b.k === 'ziege' || b.k === 'schwein' || b.k === 'katze';
      if (b.md === 'geh') b.md = lie && q < (night ? 0.55 : 0.12) ? 'lieg' : q < 0.72 ? 'gras' : 'schau';
      else b.md = b.md === 'lieg' && q < (night ? 0.8 : 0.4) ? 'lieg' : 'geh';
      b.t = b.md === 'geh' ? rr(1.5, 6) : b.md === 'lieg' ? rr(15, 50) : rr(3, 13);
      if (b.md === 'geh') {
        const m = b.kid && this.lead(b),
          to = m && m !== b ? { x: m.x, z: m.z, R: 1.3 } : h,
          d = hyp(b.x - to.x, b.z - to.z);
        b.ta = d > to.R ? Math.atan2(to.x - b.x, to.z - b.z) + rr(-0.5, 0.5) : b.a + rr(-1.4, 1.4);
        b.hop = b.kid && Math.random() < 0.5 ? 1 : 0;
      }
    }
    let v = 0;
    if (b.md === 'geh') {
      for (const q of this.pool[b.k])
        if (q !== b && q.on && !q.pl) {
          const dx = q.x - b.x,
            dz = q.z - b.z,
            d = hyp(dx, dz),
            m = (k.zf + k.n[2]) * (b.s + q.s) * 0.75;
          if (d < m && Math.sin(b.a) * dx + Math.cos(b.a) * dz > 0) b.ta += dt * 2.2 * (wrap(Math.atan2(dx, dz) - b.a) > 0 ? -1 : 1);
        }
      const d = Math.abs(this.face(b, b.ta, dt, 1.6));
      v = k.v * b.s * clamp(1.2 - d) * (b.hop ? 2.4 : 1) * (b.lazy ??= rr(0.8, 1.2));
      if (!this.move(b, v, dt, (k.n[2] + 0.3) * b.s)) {
        v = 0;
        b.ta = b.a + 1.2 * (b.o % 2 > 1 ? 1 : -1);
        b.stk = (b.stk || 0) + dt;
        if (b.stk > 4) {
          b.stk = 0;
          b.ta = Math.atan2(h.x - b.x, h.z - b.z);
          if (nav.free(b.x + Math.sin(b.ta) * dt * 2, b.z + Math.cos(b.ta) * dt * 2)) {
            b.x += Math.sin(b.ta) * dt * 2;
            b.z += Math.cos(b.ta) * dt * 2;
          }
        }
      } else b.stk = 0;
    }
    this.show(b, t, dt, v);
  }
  // Körper zeichnen: Boden, Neigung, Kopf, Schwanz
  show(b, t, dt, v, o = {}) {
    const k = b.b4,
      nav = this.nav,
      s = b.s,
      sn = Math.sin(b.a),
      cs = Math.cos(b.a);
    let y = b.y,
      tilt = 0;
    if (!b.pl) {
      const l = k.zf * s,
        yf = nav.y(b.x + sn * l, b.z + cs * l),
        yb = nav.y(b.x - sn * l, b.z - cs * l);
      y = (yf + yb) / 2;
      tilt = -Math.atan2(yf - yb, 2 * l) * 0.9;
      b.y = Math.abs(y - b.y) > 1 ? y : lerp(b.y, y, Math.min(1, dt * 12));
      y = b.y;
    }
    b.vv = lerp(b.vv || 0, v, Math.min(1, dt * 8));
    const amp = b.vv > 0.03 ? clamp(0.16 + (b.vv / s / k.H) * 0.13, 0, 0.42) * k.H : 0;
    if (amp) b.ph = (b.ph + (v * dt) / (4 * amp * s)) % 1;
    const want = b.md === 'gras' ? k.gr : b.md === 'schau' ? -0.12 : b.md === 'lieg' ? 0.12 : 0.12,
      ga = b.md === 'gras' ? Math.sin(t * 5.3 + b.o) * 0.035 + Math.sin(t * 0.7 + b.o) * 0.12 : Math.sin(t * 1.1 + b.o) * 0.05;
    b.hp = lerp(b.hp, (o.hp ?? want) + ga, Math.min(1, dt * 2.6));
    b.li = lerp(b.li || 0, b.md === 'lieg' ? 1 : 0, Math.min(1, dt * 2.5));
    b.si = lerp(b.si || 0, b.md === 'sitz' ? 1 : 0, Math.min(1, dt * 4));
    const tl = b.k === 'hund' ? 0.7 : b.k === 'katze' ? -0.25 : 0.08,
      wag = b.k === 'hund' ? Math.sin(t * (9 + b.s) + b.o) * (v > 0.2 || b.happy ? 0.6 : 0.15) : Math.sin(t * 1.9 + b.o) * Math.max(0, Math.sin(t * 0.43 + b.o)) * 0.7;
    pose4(this.C, b.b, k, b.x, y, b.z, b.a, s, b.ph, amp, {
      tilt,
      hp: b.hp,
      hy: o.hy ?? Math.sin(t * 0.37 + b.o * 3) * (b.md === 'gras' ? 0.25 : 0.55),
      ty: wag,
      tp: b.k === 'hund' ? -tl * 0.6 : b.k === 'katze' && b.li > 0.5 ? 0.9 : -0.12 + (b.k === 'katze' ? 0.25 * Math.sin(t * 1.3 + b.o) : 0),
      lie: b.li > 0.01 ? b.li : 0,
      sit: b.si > 0.01 ? b.si : 0,
      bob: (b.hop && v ? Math.abs(Math.sin(b.ph * TAU)) * 0.1 : 0) + (amp ? Math.abs(Math.sin(b.ph * TAU * 2)) * 0.012 : 0),
    });
  }
  roof(b, t, dt) {
    b.t -= dt;
    let v = 0;
    if (b.t < 0) {
      b.md = b.md === 'geh' ? pick(['sitz', 'lieg', 'schau']) : Math.random() < 0.6 ? 'geh' : pick(['sitz', 'lieg']);
      b.t = b.md === 'geh' ? 60 : rr(8, 40);
      if (b.md === 'geh') b.tu = Math.random() * (b.pl.length - 1.01);
    }
    const w = this.at(b);
    if (b.md === 'geh') {
      const d = b.tu - b.u;
      if (Math.abs(d) < 0.05) b.t = 0;
      const a = w + (d < 0 ? Math.PI : 0),
        e = this.face(b, a, dt, 5);
      if (Math.abs(e) < 0.3) {
        v = 0.45;
        b.u = clamp(b.u + (Math.sign(d) * Math.min(Math.abs(d), (v * dt) / 0.4)), 0, b.pl.length - 1.01);
      }
    } else if (b.md === 'lieg') this.face(b, w + (Math.abs(wrap(w - b.a)) > Math.PI / 2 ? Math.PI : 0), dt, 3);
    this.show(b, t, dt, v);
  }
  dog(b, t, dt) {
    const p = b.own,
      nav = this.nav;
    if (!this.dogs.L.includes(p)) {
      b.on = false;
      this.C.hide(b.b, QB);
      return;
    }
    if (p.st === 'heim') {
      // wartet draußen vor der Tür
      b.md = b.md === 'lieg' || b.t < 0 ? 'lieg' : 'sitz';
      b.t -= dt;
      b.happy = 0;
      return this.show(b, t, dt, 0);
    }
    // läuft der Spur seines Menschen nach, dadurch nie durch Wände
    const l = b.tr,
      q = l.at(-1);
    if (!q || hyp(q[0] - p.x, q[1] - p.z) > 0.35) l.push([p.x, p.z]);
    if (l.length > 160 || hyp(b.x - l[0][0], b.z - l[0][1]) > 9) {
      l.length = 0;
      const e = nav.near(p.x - Math.sin(p.a) * 1.1, p.z - Math.cos(p.a) * 1.1, 4);
      if (e) {
        b.x = e[0];
        b.z = e[1];
      }
    }
    const d = hyp(p.x - b.x, p.z - b.z);
    let v = 0;
    if (d > (b.run ? 1.05 : 1.7) && l.length) {
      b.run = 1;
      b.md = 'geh';
      while (l.length > 1 && hyp(l[0][0] - b.x, l[0][1] - b.z) < 0.4) l.shift();
      const e = Math.abs(this.face(b, Math.atan2(l[0][0] - b.x, l[0][1] - b.z), dt, 9));
      v = clamp((d - 0.7) * 1.3, 0.6, 2.7) * clamp(1.3 - e, 0.2, 1);
      const x = b.x + Math.sin(b.a) * v * dt,
        z = b.z + Math.cos(b.a) * v * dt;
      if (nav.free(x, z)) {
        b.x = x;
        b.z = z;
      } else {
        const D = hyp(l[0][0] - b.x, l[0][1] - b.z) || 1;
        b.x += ((l[0][0] - b.x) / D) * v * dt;
        b.z += ((l[0][1] - b.z) / D) * v * dt;
      }
      b.t = 0;
    } else {
      b.run = 0;
      b.t += dt;
      b.md = b.t < 1.5 ? 'schau' : b.t < 25 + (b.o % 9) ? 'sitz' : 'lieg';
      if (b.t < 1) this.face(b, Math.atan2(p.x - b.x, p.z - b.z), dt, 4);
    }
    b.happy = d < 1.6;
    this.show(b, t, dt, v, { hp: b.md === 'sitz' ? -0.15 : v > 1.8 ? 0.25 : undefined, hy: d < 2.2 && !b.run ? clamp(wrap(Math.atan2(p.x - b.x, p.z - b.z) - b.a), -0.9, 0.9) : undefined });
  }
  hen(b, t, dt, env) {
    const nav = this.nav,
      C = this.C;
    b.t -= dt;
    if (b.t < 0) {
      b.go = !b.go && Math.random() < 0.8 ? 1 : 0;
      b.t = b.go ? rr(0.4, 2) : rr(0.6, 4);
      b.fl = Math.random() < 0.06 ? 0.7 : 0;
      const m = (b.kid && this.lead(b)) || b.h,
        d = hyp(b.x - m.x, b.z - m.z);
      b.ta = d > (b.kid ? 0.9 : m.R || 3) ? Math.atan2(m.x - b.x, m.z - b.z) + rr(-0.4, 0.4) : b.a + rr(-1.6, 1.6);
    }
    let v = 0;
    if (b.go) {
      const d = Math.abs(this.face(b, b.ta, dt, 5));
      v = (b.kid ? 0.75 : 0.5) * clamp(1.3 - d);
      if (!this.move(b, v, dt, 0.25)) {
        b.ta = b.a + 1.5;
        v = 0;
      }
    }
    b.fl = Math.max(0, (b.fl || 0) - dt);
    const y = nav.y(b.x, b.z),
      s = b.s;
    b.ph = (b.ph + (v * dt) / (0.22 * s)) % 1;
    const w = b.ph * TAU,
      peck = !b.go ? clamp(Math.sin(t * 0.9 + b.o) * 3) * (0.75 + 0.45 * Math.sin(t * 9 + b.o * 3)) : 0;
    b.pk = lerp(b.pk || 0, peck, Math.min(1, dt * 14));
    C.set(b.b, b.x, y + 0.235 * s + b.fl * 0.12, b.z, b.a, b.pk * 0.55, v ? Math.sin(w) * 0.07 : 0, s);
    // Kopf ruckt beim Laufen vor
    C.sub(b.b + 1, b.b, 0, 0.065, 0.09 + (v ? Math.sin(w * 2) * 0.02 : 0), Math.sin(t * 1.3 + b.o) > 0.5 && !b.pk ? 0.6 : 0, b.pk * 1.35, 0, 1);
    for (const [i, e] of [
      [2, -1],
      [3, 1],
    ]) {
      const f = (b.ph + (e > 0 ? 0.5 : 0)) % 1,
        u = v ? (f < 0.5 ? 1 - 4 * f : -1 + (f - 0.5) * 4) : 0;
      C.set(b.b + i, b.x + Math.cos(b.a) * e * 0.045 * s, y + 0.135 * s + (v && f > 0.5 ? Math.sin((f - 0.5) * TAU) * 0.03 : 0), b.z - Math.sin(b.a) * e * 0.045 * s, b.a, -u * 0.4, 0, s);
      C.sub(b.b + i + 2, b.b, e * 0.095, 0.05, 0.02, 0, 0, b.fl ? e * (0.8 + Math.sin(t * 38) * 0.7) : 0, 1);
    }
  }
  swim(b, t, dt) {
    const nav = this.nav,
      C = this.C,
      sw = b.k === 'schwan',
      S = sw ? 2.1 : 1,
      erst = sw && this.pool.schwan[((this.pool.schwan.indexOf(b) / 5) | 0) * 5],
      m = b.kid ? this.lead(b) : sw && b !== erst ? erst : null,
      min = sw ? 5 : 4;
    b.t -= dt;
    if (b.t < 0) {
      b.t = rr(3, 11);
      b.md = Math.random() < 0.7 ? 'geh' : Math.random() < 0.5 && !b.kid ? 'tauch' : 'treib';
      b.ta = b.a + rr(-1.3, 1.3);
      b.sp = rr(0.5, 1);
      if (b.md === 'tauch') b.t = rr(1.6, 3.2);
    }
    let v = b.md === 'geh' ? (sw ? 0.42 : 0.38) * b.sp : 0.05;
    if (m?.on) {
      // im Gänsemarsch hinter der Mutter
      const i = this.pool[b.k].indexOf(b),
        j = b.kid ? i - this.pool[b.k].indexOf(m) : 1.6,
        x = m.x - Math.sin(m.a + Math.sin(t * 0.3 + i) * 0.25) * (0.42 * j + 0.15) * (sw ? 1.5 : 1),
        z = m.z - Math.cos(m.a + Math.sin(t * 0.3 + i) * 0.25) * (0.42 * j + 0.15) * (sw ? 1.5 : 1),
        d = hyp(x - b.x, z - b.z);
      if (d > 0.25) {
        b.ta = Math.atan2(x - b.x, z - b.z);
        v = clamp(d * 0.9, 0.1, 0.95);
      } else {
        b.ta = m.a;
        v = (m.v || 0) * 0.9;
      }
      if (b.kid) b.md = 'geh';
    }
    // Booten Platz machen
    for (const o of this.boats || [])
      if (o.on) {
        const dx = b.x - o.x,
          dz = b.z - o.z,
          d = hyp(dx, dz),
          R = 1.35 + 0.35 * S;
        if (d > R) continue;
        const w = Math.atan2(dx, dz);
        b.ta = w;
        v = Math.max(v, 0.7);
        const m = Math.min(1, (R - d) * 2) * dt * 1.1,
          x = b.x + Math.sin(w) * m,
          z = b.z + Math.cos(w) * m;
        if (nav.wd[nav.k(x, z)] >= min) {
          b.x = x;
          b.z = z;
        }
      }
    b.v = lerp(b.v || 0, v, Math.min(1, dt * 1.5));
    this.face(b, b.ta, dt, 1.4);
    const L = 0.35 * S,
      ok = (a) => nav.wd[nav.k(b.x + Math.sin(a) * (L + b.v * dt), b.z + Math.cos(a) * (L + b.v * dt))] >= min;
    if (ok(b.a)) {
      b.x += Math.sin(b.a) * b.v * dt;
      b.z += Math.cos(b.a) * b.v * dt;
    } else {
      // zur tieferen Seite abdrehen
      const at = (a) => nav.wd[nav.k(b.x + Math.sin(a) * L * 1.6, b.z + Math.cos(a) * L * 1.6)],
        s = at(b.a + 0.9) >= at(b.a - 0.9) ? 1 : -1;
      b.a += s * dt * 1.6;
      b.ta = b.a + s * 0.5;
      b.v *= 1 - dt;
    }
    b.dv = lerp(b.dv || 0, b.md === 'tauch' && !m?.kid ? 1 : 0, Math.min(1, dt * 3));
    const s = b.s,
      y = WL + (sw ? 0.0 : 0.005) + Math.sin(t * 1.7 + b.o) * 0.012;
    C.set(b.b, b.x, y, b.z, b.a, (sw ? 0.05 : 0.9) * b.dv + Math.sin(t * 1.3 + b.o) * 0.02, Math.sin(t * 1.1 + b.o * 2) * 0.03, s);
    C.sub(b.b + 1, b.b, 0, 0.09 * S, 0.14 * S, Math.sin(t * 0.5 + b.o) * 0.4 * (1 - b.dv), (sw ? 1.5 : 1.2) * b.dv + Math.sin(t * 0.8 + b.o) * 0.06, 0, 1);
    this.C.hide(b.b + 2, 2);
    const fl = Math.max(0, Math.sin(t * 0.11 + b.o * 5) - 0.985) * 60;
    for (const [i, e] of [
      [4, -1],
      [5, 1],
    ])
      C.sub(b.b + i, b.b, e * 0.1 * S, 0.075 * S, 0.02, 0, 0, fl > 0.05 ? e * (0.5 + Math.sin(t * 15) * 0.5) * Math.min(1, fl) : 0, 1);
  }
  jump(t, dt) {
    const C = this.C;
    for (const f of this.fish) {
      f.t += dt;
      if (f.t < 0) continue;
      if (!f.up) {
        if (!this.water?.length) {
          f.t = -5;
          continue;
        }
        const k = pick(this.water);
        f.x = cc(k % NN);
        f.z = cc((k / NN) | 0);
        f.a = Math.random() * TAU;
        const x = f.x + Math.sin(f.a) * 0.9,
          z = f.z + Math.cos(f.a) * 0.9;
        if (this.nav.wd[this.nav.k(x, z)] < 4) {
          f.t = -0.2;
          continue;
        }
        f.h = rr(0.35, 0.7);
        f.up = 1;
        f.t = 0;
      }
      const T = 0.75,
        u = f.t / T;
      if (u < 1) C.set(f.b, f.x + Math.sin(f.a) * 0.9 * u, WL - 0.12 + Math.sin(u * Math.PI) * f.h, f.z + Math.cos(f.a) * 0.9 * u, f.a, -1.1 + u * 2.2, u * 2, 1);
      else C.hide(f.b);
      for (const e of [0, 1]) {
        const w = (f.t - e * T * 0.94) / 1.3;
        if (w > 0 && w < 1) C.set(f.b + 1 + e, f.x + Math.sin(f.a) * 0.9 * e, WL + 0.03 - w * 0.022, f.z + Math.cos(f.a) * 0.9 * e, 0, 0, 0, 0.08 + w * 0.6);
        else C.hide(f.b + 1 + e);
      }
      if (f.t > 2.3) {
        f.up = 0;
        f.t = -rr(3, 16);
        this.C.hide(f.b, 3);
      }
    }
  }
}
