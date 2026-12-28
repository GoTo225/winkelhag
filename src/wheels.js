// Fuhrwerke auf breiten Wegen und Boote auf dem Wasser
import { Frame, K } from './geo.js';
import { Rig, ik } from './rig.js';
import { WL } from './shade.js';
import { hex, vary, rng, lerp, clamp, TAU, hyp, smooth } from './util.js';
import { STUFE, FACH } from './mass.js';
import { PAL, IRON } from './parts.js';
import { quad, pose4, K4, QB } from './beasts.js';
import { Q, stand, pose, HAND } from './figure.js';
import { cc, NN } from './nav.js';
import { spur, SEICHT } from './durchfahrt.js';
const Z0 = new Frame(),
  rr = (a, b) => a + Math.random() * (b - a),
  wrap = (d) => {
    d %= TAU;
    return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d;
  },
  CL = [0xc23b2e, 0x2f6d8f, 0xd9a233, 0x55803a, 0x7a4a86, 0xd9d0bc].map(hex);
// Wagen: 0 Kasten 1/2 Räder hinten 3/4 Räder vorn 5 Deichsel mit Vorderachse. Ursprung über der Hinterachse, vorn ist +z
const KIND = {
  karren: { R: 0.5, W: 0.52, ax: [0], hitch: 2.2, seat: [0, 1.02, 0.62], pull: 'pferd', n: 1 },
  heu: { R: 0.52, W: 0.55, ax: [0, 1.55], hitch: 3.55, seat: [0, 1.16, 1.5], pull: 'ochse', n: 1 },
  plane: { R: 0.48, W: 0.52, ax: [0, 1.4], hitch: 3.3, seat: [0, 1.05, 1.36], pull: 'pferd', n: 1 },
  faesser: { R: 0.46, W: 0.5, ax: [0, 1.3], hitch: 3.15, seat: [0, 1.02, 1.26], pull: 'pferd', n: 1 },
};
function wagon(kind, seed) {
  const g = new Rig(seed),
    r = rng(seed, 51),
    k = KIND[kind],
    w = vary(r, r.p(PAL.wood), 0.12),
    pt = r.is(0.5) ? r.p(CL) : w,
    long = k.ax.length > 1,
    z0 = long ? -0.62 : -0.95,
    z1 = long ? k.ax[1] + 0.35 : 0.75,
    y0 = k.R + 0.16,
    m = { at: (u, v, o) => [o, v, u] };
  g.on(0);
  for (let i = 0; i < 5; i++) g.box(Z0, -0.36 + i * 0.18, y0, (z0 + z1) / 2, 0.17, 0.06, z1 - z0, vary(r, w, 0.12));
  g.box(Z0, 0, k.R - 0.05, 0, k.W * 2, 0.1, 0.12, PAL.timber[0]);
  if (long) for (const x of [-0.2, 0.2]) g.box(Z0, x, k.R + 0.05, (z0 + z1) / 2, 0.08, 0.1, z1 - z0 - 0.2, PAL.timber[1]);
  const zb = long ? z1 - 0.62 : z1;
  if (kind === 'heu') {
    // Leiterwagen
    for (const e of [-1, 1]) {
      const X = (v) => e * (0.42 + v * 0.22);
      for (const v of [0.08, 0.42, 0.72]) g.tube([X(v), y0 + v, z0 - 0.1], [X(v), y0 + v, zb + 0.1], 0.028, vary(r, w, 0.1), 5);
      for (let i = 0; i < 9; i++) {
        const z = lerp(z0, zb, i / 8);
        g.tube([X(0.02), y0 + 0.02, z], [X(0.8), y0 + 0.8, z], 0.02, vary(r, w, 0.15), 4);
      }
    }
    const L = (zb - z0) / 2,
      c = hex(0xcfa54d);
    g.loft([[z0 + 0.02, 0.38, 0.3, y0 + 0.5], [z0 + 0.3, 0.52, 0.52, y0 + 0.62], [z0 + L, 0.56, 0.6, y0 + 0.68], [zb - 0.25, 0.5, 0.5, y0 + 0.6], [zb, 0.34, 0.28, y0 + 0.48]], 10, c.map((v) => v * 0.8), 0, 1);
    for (let i = 0; i < 230; i++) {
      const a = r() * TAU,
        t = r.r(-0.95, 0.95),
        R = Math.sqrt(1 - t * t * 0.55);
      g.leaf([Math.sin(a) * 0.55 * R, y0 + 0.66 + Math.cos(a) * 0.6 * R, z0 + L + t * L], 0.34, [Math.sin(a) * 0.6, 0.75, 0], vary(r, c, 0.24), 0);
    }
  } else {
    for (const e of [-1, 1]) for (let j = 0; j < 2; j++) g.box(Z0, e * (0.45 + j * 0.02), y0 + 0.06 + j * 0.17, (z0 + zb) / 2, 0.045, 0.16, zb - z0, vary(r, j ? pt : w, 0.1));
    for (const z of [z0, zb]) g.box(Z0, 0, y0 + 0.06, z, 0.92, 0.32, 0.05, vary(r, pt, 0.1));
    for (const e of [-1, 1]) for (const z of [z0 + 0.06, (z0 + zb) / 2, zb - 0.06]) g.box(Z0, e * 0.49, y0 - 0.04, z, 0.05, 0.46, 0.07, PAL.timber[1]);
  }
  if (kind === 'plane') {
    const c = hex(0xe8dfca),
      c2 = r.p(CL),
      n = 9;
    for (let j = 0; j < 7; j++) {
      const a = lerp(z0 - 0.12, zb + 0.1, j / 7),
        b = lerp(z0 - 0.12, zb + 0.1, (j + 1) / 7),
        s = (j) => 1 + (j % 2 ? -0.03 : 0.02) + (j === 0 || j === 7 ? 0.03 : 0),
        q = (i, z, k) => {
          const t = (i / n) * Math.PI;
          return [-Math.cos(t) * 0.52 * k, y0 + 0.34 + Math.sin(t) * 0.88 * k, z];
        };
      for (let i = 0; i < n; i++) g.quad(q(i, a, s(j)), q(i + 1, a, s(j)), q(i + 1, b, s(j + 1)), q(i, b, s(j + 1)), vary(r, j === 0 || j === 6 ? c2 : c, 0.04), 0, [0, y0 + 0.3, (a + b) / 2]);
    }
    for (let i = 0; i < 4; i++) g.sphere([r.r(-0.3, 0.3), y0 + 0.24, z0 + 0.25 + r() * 0.3], 0.18, 0.2, 0.17, vary(r, hex(0xbfa878), 0.15), 0, 7, 5);
  } else if (kind === 'faesser') {
    const L = zb - z0;
    for (let i = 0; i < 4; i++) {
      const x = i % 2 ? 0.22 : -0.22,
        z = z0 + 0.32 + (i >> 1) * 0.62,
        c = vary(r, PAL.wood[r.i(3)], 0.15);
      g.loft([[y0 + 0.07, 0.17, 0.17, z, x], [y0 + 0.36, 0.22, 0.22, z, x], [y0 + 0.66, 0.17, 0.17, z, x]], 9, (j) => (i) => c.map((v) => v * (i % 2 ? 0.9 : 1.08)));
      for (const y of [0.16, 0.54]) g.loft([[y0 + y, 0.2, 0.2, z, x], [y0 + y + 0.05, 0.207, 0.207, z, x]], 9, IRON);
    }
    if (r.is(0.7)) g.sphere([0.1, y0 + 0.82, z0 + 0.6], 0.2, 0.14, 0.26, vary(r, hex(0xbfa878), 0.1), 0, 7, 5);
  } else if (kind === 'karren') {
    const q = r.i(3),
      c = [hex(0xe07f22), hex(0x7fa85a), hex(0xb23b2c)][q];
    for (let i = 0; i < 34; i++) g.sphere([r.r(-0.35, 0.35), y0 + 0.2 + r() * 0.22, r.r(z0 + 0.12, z1 - 0.4)], q === 2 ? 0.09 : 0.14, q === 2 ? 0.09 : 0.115, q === 2 ? 0.09 : 0.14, vary(r, c, 0.2), 0, 7, 5);
  }
  // Kutschbock
  const [, sy, sz] = k.seat;
  g.box(Z0, 0, sy - 0.07, sz, 0.8, 0.06, 0.32, vary(r, w, 0.1));
  for (const x of [-0.32, 0.32]) g.box(Z0, x, y0, sz, 0.06, sy - 0.07 - y0, 0.22, PAL.timber[1]);
  g.box(Z0, 0, sy - 0.48, sz + 0.42, 0.7, 0.05, 0.26, w);
  // Deichsel oder Gabel
  if (long) {
    const f = k.ax[1],
      L = k.hitch - f + 0.45;
    g.on(5).box(Z0, 0, k.R * 0.9 - 0.05, 0, k.W * 2, 0.1, 0.12, PAL.timber[0]);
    for (const e of [-1, 1]) {
      g.tube([e * 0.2, k.R * 0.9 + 0.02, 0], [e * 0.37, y0 - 0.02, 0.5], 0.035, PAL.timber[1], 5);
      g.tube([e * 0.37, y0 - 0.02, 0.5], [e * 0.36, 0.86, L], 0.03, vary(r, w, 0.1), 5);
    }
    g.on(0);
  } else for (const e of [-1, 1]) g.tube([e * 0.36, y0 + 0.02, z1 - 0.05], [e * 0.36, 0.9, k.hitch + 0.45], 0.032, vary(r, w, 0.1), 5);
  // Laterne am Bock
  g.box(Z0, 0.45, sy + 0.12, sz - 0.12, 0.1, 0.15, 0.1, hex(0xffc868), K.glow);
  g.loft([[sy + 0.27, 0.08, 0.08, sz - 0.12, 0.45], [sy + 0.34, 0.01, 0.01, sz - 0.12, 0.45]], 4, IRON);
  g.box(Z0, 0.45, sy - 0.1, sz - 0.12, 0.03, 0.23, 0.03, IRON);
  // Räder
  for (let i = 0; i < k.ax.length * 2; i++) {
    g.on(1 + i);
    const R = i > 1 ? k.R * 0.9 : k.R,
      f = { at: (u, v, o) => [o, v, u] },
      c = vary(r, PAL.wood[1], 0.1);
    g.arc(f, 0, 0, R - 0.075, R - 0.012, 0, TAU, 14, -0.035, 0.035, c);
    g.arc(f, 0, 0, R - 0.014, R, 0, TAU, 14, -0.04, 0.04, IRON);
    const n = 8;
    for (let j = 0; j < n; j++) {
      const a = (j / n) * TAU;
      g.beam(f, 0, 0, Math.cos(a) * (R - 0.06), Math.sin(a) * (R - 0.06), 0.045, -0.018, 0.018, pt === w ? PAL.wood[0] : pt);
    }
    g.sphere([0, 0, 0], 0.09, 0.075, 0.075, PAL.timber[0], 0, 7, 5);
  }
  g.fill();
  return { g, k, kind };
}
function hull(g, r, L, W, c, c2, punt) {
  const n = 11,
    w = (t) => (punt ? W * (1 - 0.45 * Math.max(0, Math.abs(t) - 0.55) ** 1.2 * 1.6) : W * Math.sqrt(Math.max(0.012, 1 - Math.abs(t) ** 2.3))),
    b = (t) => (punt ? Math.max(0, Math.abs(t) - 0.62) * 0.75 : t * t * 0.2);
  for (let i = 0; i < n; i++) {
    const a = -1 + (2 * i) / n,
      e = -1 + (2 * (i + 1)) / n;
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const q = (t, k, o = 0) => [s * (w(t) * (0.62 + k * 0.13) - o), -0.16 + k * 0.15 + b(t), t * L],
          cc = vary(r, k === 2 ? c2 : c, 0.1);
        g.quad(q(a, k), q(e, k), q(e, k + 1), q(a, k + 1), cc, 0, [0, 0.1, (a + e) * 0.5 * L]);
        g.quad(q(a, k, 0.03), q(e, k, 0.03), q(e, k + 1, 0.03), q(a, k + 1, 0.03), cc.map((v) => v * 0.7));
      }
    const q = (t, s, y) => [s * w(t) * 0.7, y + b(t), t * L];
    g.quad(q(a, -1, -0.05), q(e, -1, -0.05), q(e, 1, -0.05), q(a, 1, -0.05), vary(r, c, 0.12).map((v) => v * 0.85), 0, null, null, [0, 1, 0]);
    // Dollbord
    for (const s of [-1, 1]) {
      const p = (t) => [s * w(t) * 1.0, 0.29 + b(t), t * L];
      g.tube(p(a), p(e), 0.026, c2.map((v) => v * 0.8), 4);
    }
  }
  if (punt) for (const s of [-1, 1]) g.box(Z0, 0, 0.0 + b(1) - 0.02, s * L, w(1) * 1.9, 0.3, 0.06, c2);
}
// 0 Rumpf 1/2 Riemen oder Stange
function boat(kind, seed) {
  const g = new Rig(seed),
    r = rng(seed, 61),
    c = vary(r, PAL.wood[r.i(3)], 0.12),
    c2 = r.p(CL.slice(0, 5));
  g.on(0);
  const L = kind === 'kahn' ? 2.05 : 1.55,
    W = kind === 'kahn' ? 0.56 : 0.6;
  hull(g, r, L, W, c, c2, kind === 'kahn');
  if (kind === 'kahn') {
    for (let i = 0; i < 3; i++) {
      const z = 0.95 - i * 0.55;
      i === 1
        ? g.loft([[-0.03, 0.2, 0.2, z], [0.22, 0.24, 0.24, z], [0.48, 0.19, 0.19, z]], 9, vary(r, PAL.wood[0], 0.1))
        : g.box(Z0, r.r(-0.08, 0.08), -0.03, z, 0.46, 0.34, 0.4, vary(r, PAL.wood[2], 0.12));
    }
    g.sphere([0.1, 0.36, 0.95], 0.18, 0.13, 0.2, hex(0xbfa878), 0, 7, 5);
    g.on(1).tube([0, -2.0, 0], [0, 1.35, 0], 0.024, PAL.wood[2], 6);
  } else {
    for (const z of [-0.72, 0.12, 0.85]) g.box(Z0, 0, 0.13, z, 0.98 - Math.abs(z) * 0.2, 0.05, 0.24, vary(r, c, 0.1));
    if (kind === 'fischer') {
      // Netz und Fang im Bug
      for (let i = 0; i < 9; i++) g.sphere([r.r(-0.2, 0.2), 0.04 + r() * 0.08, 0.95 + r.r(-0.15, 0.25)], 0.035, 0.03, 0.1, hex(0xb9c4c8), 0, 5, 4);
      g.sphere([0, 0.02, 0.5], 0.24, 0.12, 0.2, hex(0x9a8c6a), 0, 7, 4);
    } else {
      g.box(Z0, 0.15, 0.17, -1.05, 0.3, 0.2, 0.24, hex(0xb0834a));
      g.quad([0, 1.0, -1.45], [0, 1.0, -1.95], [0, 0.72, -1.88], [0, 0.72, -1.45], r.p(CL), K.cloth);
      g.tube([0, 0.2, -1.45], [0, 1.04, -1.45], 0.016, PAL.wood[1], 4);
    }
    for (const e of [1, 2]) {
      g.on(e).tube([0, 0.62, 0], [0, -0.85, 0], 0.02, PAL.wood[2], 5);
      g.box(Z0, 0, -1.28, 0, 0.02, 0.45, 0.13, vary(r, PAL.wood[2], 0.1));
    }
  }
  g.fill();
  return { g, kind, L };
}
export class Wheels {
  constructor(C, W, nav, crew) {
    this.C = C;
    this.W = W;
    this.nav = nav;
    const HC = [
      { c: hex(0x7a4a28), m: hex(0x2a1c14) },
      { c: hex(0xcfc4b4), m: hex(0xf0e9dc) },
      { c: hex(0x3a2a22), m: hex(0x1c1512) },
    ];
    // auf großen Karten mehr Wagen und Boote
    this.cars = ['karren', 'heu', 'plane', 'faesser', 'karren', 'plane', 'heu', 'karren'].slice(0, 4 + 2 * STUFE).map((kind, i) => {
      const w = wagon(kind, i * 7 + 301),
        k = w.k,
        an = quad(k.pull, i * 5 + 320, k.pull === 'pferd' ? HC[i % 3] : { c: i % 2 ? hex(0x9a5a34) : hex(0xb98a5e) });
      return { ...w, b: C.add(w.g, 6), hb: C.add(an.g, QB), man: crew[i], on: false, ph: Math.random(), v: 0, stop: 0, roll: 0, o: Math.random() * 40, tempo: k.pull === 'ochse' ? 0.75 : rr(1.0, 1.25), x: 0, z: 0, a: 0 };
    });
    this.boats = ['ruder', 'kahn', 'fischer', 'ruder', 'kahn', 'ruder', 'fischer', 'ruder'].slice(0, 4 + 2 * STUFE).map((kind, i) => {
      const b = boat(kind, i * 9 + 341);
      return { ...b, b: C.add(b.g, 3), man: crew[this.cars.length + i], on: false, x: 0, z: 0, a: 0, v: 0, t: 0, o: Math.random() * 40, st: 'neu' };
    });
  }
  // Fahrspur eines Wegs: rechts halten, Hindernissen ausweichen, an beiden Enden eine Wendeschleife, das Ganze geschlossen
  route(nav, p, R, lazy = 0.55) {
    const n = p.pts.length,
      br = nav.brk[this.W.paths.indexOf(p)] || [], // ein eben gebauter Weg ist im Netz noch nicht drin
      clr = (x, z, m = 5) => nav.d[nav.k(x, z)] >= m && nav.c[nav.k(x, z)] < 80,
      lane = (dir) => {
        const o = [];
        const want = Math.min(0.86, p.w / 2 - 0.62) * dir;
        let prev = null;
        for (let i = 0; i < n; i++) {
          const s = p.pts[i];
          let best = null,
            bc = 1e9;
          for (let j = -9; j <= 9; j++) {
            const u = want + j * 0.26,
              c = Math.abs(u - want) + (prev === null ? 0 : Math.abs(u - prev) * lazy);
            if (c >= bc || Math.abs(u) > p.w / 2 + 1.2 || (prev !== null && Math.abs(u - prev) > 0.6)) continue;
            const x = s.x - s.tz * u,
              z = s.z + s.tx * u;
            if (br[i] ? Math.abs(u) + 0.6 < p.w / 2 && nav.free(x, z) : clr(x, z)) {
              best = u;
              bc = c;
            }
          }
          o.push(best);
          prev = best;
        }
        return o;
      },
      A = lane(1),
      B = lane(-1);
    // längster durchgehend fahrbarer Abschnitt
    let best = [0, 0],
      s0 = 0;
    for (let i = 0; i <= n; i++) {
      const bad = i === n || A[i] === null || B[i] === null || (i > s0 && (Math.abs(A[i] - A[i - 1]) > 1.3 || Math.abs(B[i] - B[i - 1]) > 1.3));
      if (bad) {
        if (i - s0 > best[1] - best[0]) best = [s0, i];
        s0 = i + (i < n && (A[i] === null || B[i] === null) ? 1 : 0);
      }
    }
    const [a, b] = best;
    if (b - a < 44) return null;
    const sm = (l) => {
      let q = l.slice(a, b);
      for (let r = 0; r < 14; r++) q = q.map((v, i) => (q[Math.max(0, i - 1)] + v + q[Math.min(q.length - 1, i + 1)]) / 3);
      return q;
    };
    const la = sm(A),
      lb = sm(B),
      at = (i, u) => [p.pts[a + i].x - p.pts[a + i].tz * u, p.pts[a + i].z + p.pts[a + i].tx * u],
      m = b - a;
    // Wendeschleife (Tropfen): Radius R, links oder rechts herum
    const loop = (i, d) => {
      const s = p.pts[a + i],
        tx = s.tx * d,
        tz = s.tz * d;
      for (const e of [1, -1]) {
        const l = [],
          P = (u, v) => [s.x + tx * u - tz * v * e, s.z + tz * u + tx * v * e];
        // erst zur einen Seite, dann großer Bogen zurück
        for (let q = 0; q <= 60; q += 10) {
          const w = (q * Math.PI) / 180;
          l.push(P(Math.sin(w) * R, -R + Math.cos(w) * R));
        }
        for (let q = 10; q <= 300; q += 10) {
          const w = ((q - 60) * Math.PI) / 180;
          l.push(P(Math.sqrt(3) * R + Math.sin(w) * R, -Math.cos(w) * R + 0.0));
        }
        for (let q = 10; q <= 60; q += 10) {
          const w = ((60 - q) * Math.PI) / 180;
          l.push(P(Math.sin(w) * R, -R + Math.cos(w) * R));
        }
        if (l.every((c) => clr(c[0], c[1], 4) && Math.abs(nav.y(c[0], c[1]) - nav.y(s.x, s.z)) < 1.1)) return l;
      }
      return null;
    };
    let i1 = m - 1,
      L1 = null,
      i0 = 0,
      L0 = null;
    for (; i1 > m * 0.55 && !L1; i1 -= 2) L1 = loop(i1, 1);
    for (; i0 < m * 0.45 && !L0; i0 += 2) L0 = loop(i0, -1);
    if (!L1 || !L0 || i1 - i0 < 36) return null;
    i1 += 2;
    i0 -= 2;
    const raw = [];
    for (let i = i0 + 2; i <= i1 - 2; i++) raw.push(at(i, la[i] * smooth(0, 7, Math.min(i - i0, i1 - i))));
    raw.push(...L1);
    for (let i = i1 - 2; i >= i0 + 2; i--) raw.push(at(i, lb[i] * smooth(0, 7, Math.min(i - i0, i1 - i))));
    raw.push(...L0);
    // gleichmäßig neu abtasten und glätten
    let q = raw;
    for (let r = 0; r < 3; r++) q = q.map((v, i) => [(q[(i - 1 + q.length) % q.length][0] + v[0] * 2 + q[(i + 1) % q.length][0]) / 4, (q[(i - 1 + q.length) % q.length][1] + v[1] * 2 + q[(i + 1) % q.length][1]) / 4]);
    const o = [];
    let next = 0,
      s = 0;
    for (let i = 0; i < q.length; i++) {
      const c = q[i],
        e = q[(i + 1) % q.length],
        l = hyp(e[0] - c[0], e[1] - c[1]);
      if (l < 1e-4) continue;
      while (next < s + l) {
        const t = (next - s) / l;
        o.push([lerp(c[0], e[0], t), lerp(c[1], e[1], t)]);
        next += 0.25;
      }
      s += l;
    }
    if (o.some((c) => !nav.free(c[0], c[1]))) return null;
    return { l: o, id: p.id, n: o.length, R, two: p.w >= 2.7 };
  }
  // Strecken suchen auf dem neuen Wegenetz nav, die Wagen fahren solange auf den alten weiter
  *plan(nav) {
    const { W } = this,
      ps = W.paths.filter((p) => p.w >= 1.95 && p.pts.length > 50).sort((a, b) => b.w - a.w || b.pts.length - a.pts.length),
      R = [];
    for (const p of ps) {
      const r = this.route(nav, p, 1.95) || this.route(nav, p, 1.95, 1.3) || this.route(nav, p, 1.5) || this.route(nav, p, 1.5, 1.3);
      if (r) R.push(r);
      yield;
    }
    // lange Gespanne nur dort, wo Platz zum Wenden ist; auf breiten Straßen fahren mehrere und begegnen sich
    const cap = R.map((r) => (r.two ? Math.min(3 * FACH, Math.floor(r.n / 200)) || 1 : 1)),
      got = this.cars.map(() => null);
    for (const pass of [0, 1])
      this.cars.forEach((c, i) => {
        if (got[i]) return;
        const j = R.findIndex((r, j) => cap[j] > 0 && (pass || !got.includes(r)) && (r.R > 1.9 || c.k.hitch < 2.5));
        if (j < 0) return;
        cap[j]--;
        got[i] = R[j];
      });
    // zu enge Strecken teilen sich zwei Wagen nicht: nur einer auf einmal
    // das Messen ist teuer: nur wenn es gebraucht wird und sich die Strecken geändert haben
    let mass = '';
    const self = this;
    const messen = function* () {
      const l = [...new Set(got.filter(Boolean))],
        k = l.map((r) => R.indexOf(r)).join() + '.';
      if (k !== mass) yield* self.zones(l);
      mass = k;
    };
    for (let i = 0; i < got.length; i++) {
      const r = got[i];
      if (!r || !got.some((q, j) => j < i && q === r)) continue;
      yield* messen();
      if (r.big > r.n * 0.5) got[i] = null;
      yield;
    }
    yield* messen();
    yield;
    // Fahrbahnen und Wasser für die Boote gleich mit in den neuen Plan
    nav.road ??= new Uint8Array(NN * NN);
    nav.road.fill(0);
    for (const r of new Set(got))
      if (r)
        for (let i = 0; i < r.n; i += 2) {
          const [x, z] = r.l[i];
          for (let a = -1.25; a <= 1.25; a += 0.5) for (let b = -1.25; b <= 1.25; b += 0.5) nav.road[nav.k(x + a, z + b)] = 1;
        }
    // Fußgänger halten sich lieber am Rand
    for (let k = 0; k < NN * NN; k++) if (nav.road[k] && nav.c[k]) nav.c[k] += 5;
    yield;
    // Boote: nur Wasser mit genug Breite, Brücken und andere Boote sind Grenzen
    const sea = [];
    for (let k = 0; k < NN * NN; k += 3) if (nav.wd[k] >= 10 && nav.wgr[nav.wcomp[k]] > 260) sea.push(k);
    this.meer = sea;
    return got;
  }
  build(got) {
    const { nav } = this;
    this.hold = new Map();
    this.cars.forEach((c, i) => {
      const r = got[i];
      if (!r) {
        this.off(c);
        return;
      }
      const same = c.on && c.r?.id === r.id;
      c.r = r;
      if (same) {
        let b = 0,
          bd = 1e9;
        r.l.forEach((q, j) => {
          const j2 = (j + 1) % r.n,
            d = hyp(q[0] - c.hx, q[1] - c.hz) + (Math.sin(c.ha) * (r.l[j2][0] - q[0]) + Math.cos(c.ha) * (r.l[j2][1] - q[1]) < 0 ? 5 : 0);
          if (d < bd) {
            bd = d;
            b = j;
          }
        });
        c.s = b * 0.25;
        if (bd < 1.5) return;
      } else {
        c.on = false;
        const o = this.cars.filter((q) => q !== c && q.on);
        for (let j = 0; ; j++) {
          if (j > 60) return this.off(c);
          c.s = Math.random() * r.n * 0.25;
          this.P(r, c.s, q2);
          const z = this.inZone(c);
          if (!o.some((q) => hyp(q.hx - q2[0], q.hz - q2[1]) < 8 || this.inZone(q).some((e) => z.includes(e)))) break;
        }
      }
      this.reset(c);
    });
    this.sea = this.meer;
    const want = Math.min(this.boats.length, Math.max(Math.floor(this.sea.length / 60), nav.tore.length && this.sea.length > 30 ? 2 : 0));
    this.boats.forEach((b, i) => {
      if (i >= want) return this.offB(b);
      // wer gerade unter einer Brücke ist, fährt weiter, solange es sie noch gibt
      const alt = b.tor;
      b.tor = (b.on && alt && nav.tore.find((q) => hyp(q.x - alt.x, q.z - alt.z) < 0.8 && Math.abs(q.nx * alt.nx + q.nz * alt.nz) > 0.95)) || null;
      if (b.tor) {
        b.tor.wer = b;
        if (b.tor.nx * alt.nx + b.tor.nz * alt.nz < 0) b.ts = -b.ts;
        return;
      }
      b.plan = null;
      b.weg = null;
      if (b.on && nav.wd[nav.k(b.x, b.z)] >= SEICHT && !this.schute(b.x, b.z)) {
        if (b.st === 'fahr') b.t = 0;
        return;
      }
      for (let j = 0; j < 60; j++) {
        const k = this.sea[(Math.random() * this.sea.length) | 0],
          x = cc(k % NN),
          z = cc((k / NN) | 0);
        if (this.boats.some((q) => q !== b && q.on && hyp(q.x - x, q.z - z) < 9) || this.schute(x, z)) continue;
        // die ersten beiden dorthin, wo es unter Brücken hindurchgeht
        if (i < 3 && j < 40 && nav.tore.length && !nav.tore.some((t) => t.e.some((e) => nav.wcomp[nav.k(...e)] === nav.wcomp[k]))) continue;
        Object.assign(b, { x, z, a: Math.random() * TAU, on: true, st: 'neu', v: 0 });
        return;
      }
      this.offB(b);
    });
  }
  // eine Brücke ist weg: wer darüber fährt, wartet auf den neuen Plan
  runter() {
    for (const c of this.cars) if (c.on && c.r?.l.some((q) => this.nav.fehlt(q[0], q[1]))) this.off(c);
  }
  off(c) {
    c.on = false;
    this.C.hide(c.b, 6);
    this.C.hide(c.hb, QB);
    this.C.hide(c.man.b, 15);
  }
  offB(b) {
    this.gib(b);
    b.on = false;
    this.C.hide(b.b, 3);
    this.C.hide(b.man.b, 15);
  }
  P(r, s, o) {
    const u = (((s / 0.25) % r.n) + r.n) % r.n,
      i = u | 0,
      a = r.l[i],
      b = r.l[(i + 1) % r.n];
    o[0] = lerp(a[0], b[0], u - i);
    o[1] = lerp(a[1], b[1], u - i);
    return o;
  }
  // Strecken, auf denen sich zwei Gespanne berühren würden, über alle Spuren hinweg zusammengefasst
  *zones(rs) {
    const D = 1.5,
      G = new Map(),
      key = (x, z) => Math.floor(x / D) * 4096 + Math.floor(z / D),
      all = [],
      up = [],
      root = (i) => {
        while (up[i] !== i) i = up[i] = up[up[i]];
        return i;
      };
    for (const r of rs) {
      r.o = all.length;
      r.l.forEach((q, i) => {
        const k = key(q[0], q[1]);
        G.has(k) ? G.get(k).push(all.length) : G.set(k, [all.length]);
        up.push(all.length);
        all.push([q[0], q[1], r, i, 0]);
      });
    }
    for (let a = 0; a < all.length; a++) {
      if (a % 500 === 499) yield;
      const A = all[a];
      for (let i = -1; i < 2; i++)
        for (let j = -1; j < 2; j++)
          for (const b of G.get(key(A[0] + i * D, A[1] + j * D)) || []) {
            if (b <= a) continue;
            const B = all[b],
              d = Math.abs(A[3] - B[3]);
            if (hyp(A[0] - B[0], A[1] - B[1]) > D || (A[2] === B[2] && Math.min(d, A[2].n - d) < 44)) continue;
            A[4] = B[4] = 1;
            up[root(a)] = root(b);
          }
    }
    for (const r of rs) {
      // Lücken, in die kein Gespann passt, gehören dazu
      let last = -1;
      for (let i = 0; i < r.n * 2; i++) {
        const k = i % r.n;
        if (all[r.o + k][4] !== 1) continue;
        if (last >= 0 && i - last < 48)
          for (let j = last; j < i; j++) {
            all[r.o + (j % r.n)][4] ||= 2;
            up[root(r.o + (j % r.n))] = root(r.o + k);
          }
        last = i;
      }
    }
    for (const r of rs) {
      r.z = Int32Array.from({ length: r.n }, (_, i) => (all[r.o + i][4] ? root(r.o + i) : -1));
      const c = new Map();
      for (const z of r.z) if (z >= 0) c.set(z, (c.get(z) || 0) + 1);
      r.big = Math.max(0, ...c.values());
    }
  }
  inZone(c) {
    const o = [];
    for (let u = 1.2; u > -c.k.hitch - 1.6; u -= 0.7) {
      const z = c.r.z[(Math.floor((c.s + u) * 4) + c.r.n * 2) % c.r.n];
      if (z >= 0 && !o.includes(z)) o.push(z);
    }
    return o;
  }
  // Zugtier läuft auf der Spur, der Wagen wird an der Deichsel hinterhergezogen
  reset(c) {
    const a = [0, 0],
      b = [0, 0];
    c.on = true;
    this.P(c.r, c.s, a);
    this.P(c.r, c.s - c.k.hitch, b);
    c.hx = a[0];
    c.hz = a[1];
    c.ha = Math.atan2(a[0] - b[0], a[1] - b[1]);
    c.x = b[0];
    c.z = b[1];
    c.a = c.ha;
    c.v = 0;
    c.next = rr(5, 40);
  }
  blocked(c, i) {
    const p = [0, 0],
      z = this.stopAt;
    // beim Fest ist der Platz gesperrt
    if (z)
      for (let u = 0.8; u < 3.2; u += 0.8) {
        this.P(c.r, c.s + u, p);
        if (hyp(p[0] - z.x, p[1] - z.z) < z.R) return 1;
      }
    // enge Strecke: erst hinein, wenn sie frei ist, und sie behalten, bis das Ende heraus ist
    const H = this.hold,
      mine = this.inZone(c),
      n = c.r.n;
    for (const [e, o] of H) if (o === c && !mine.includes(e)) H.delete(e);
    for (const e of mine) if (!H.has(e) || !H.get(e).on) H.set(e, c);
    const nx = c.r.z[Math.floor((c.s + 1.6) * 4) % n];
    if (nx >= 0 && H.get(nx) !== c) {
      if (H.has(nx) && H.get(nx).on && (c.halt || 0) < 45) return 1;
      H.set(nx, c);
    }
    // wer vor einem steht oder langsamer fährt
    for (let j = 0; j < this.cars.length; j++) {
      const o = this.cars[j];
      if (o === c || !o.on) continue;
      for (let u = 1.2; u < 3.6; u += 0.8) {
        this.P(c.r, c.s + u, p);
        if (Math.min(hyp(o.hx - p[0], o.hz - p[1]), hyp(o.x - p[0], o.z - p[1]), hyp((o.x + o.hx) / 2 - p[0], (o.z + o.hz) / 2 - p[1])) < 1.3) {
          // gegenseitig blockiert: der mit der kleineren Nummer darf nach einer Weile weiter
          if (o.halt && j > i && c.halt > 5) continue;
          return 1;
        }
      }
    }
    if (c.wait > 7) return 0;
    // Leute direkt vor dem Tier
    const sx = Math.sin(c.ha),
      sz = Math.cos(c.ha);
    for (const h of this.people?.L || []) {
      if (h.st === 'heim' || h.st === 'tuer') continue;
      const dx = h.x - c.hx,
        dz = h.z - c.hz,
        u = dx * sx + dz * sz,
        v = Math.abs(dx * sz - dz * sx);
      if (u > 0.4 && u < 2.3 && v < 0.62) return 2;
    }
    return 0;
  }
  // Platz räumen: Wagen, die mitten drin stehen, warten draußen
  clear(z) {
    this.stopAt = z;
    const p = [0, 0];
    if (z)
      for (const c of this.cars)
        if (c.on && (hyp(c.hx - z.x, c.hz - z.z) < z.R + 0.5 || hyp(c.x - z.x, c.z - z.z) < z.R + 0.5))
          for (let j = 0; j < 60; j++) {
            c.s = Math.random() * c.r.n * 0.25;
            this.P(c.r, c.s, p);
            if (hyp(p[0] - z.x, p[1] - z.z) > z.R + 5 && !this.cars.some((q) => q !== c && q.on && (hyp(q.hx - p[0], q.hz - p[1]) < 7 || this.inZone(q).some((e) => this.inZone(c).includes(e))))) {
              this.reset(c);
              break;
            }
          }
  }
  tick(t, dt, env, people) {
    this.people = people;
    const list = (people.cars = this.act ??= []);
    list.length = 0;
    this.cars.forEach((c, i) => {
      if (!c.on) return;
      this.drive(c, i, t, dt, env);
      list.push(c.p1 ??= { x: 0, z: 0, a: 0 }, c.p2 ??= { x: 0, z: 0, a: 0 });
      Object.assign(c.p1, { x: c.hx, z: c.hz, a: c.ha });
      Object.assign(c.p2, { x: c.x + Math.sin(c.a) * 0.5, z: c.z + Math.cos(c.a) * 0.5, a: c.a });
      if (env.night > 0.4) people.glow.push([c.x + Math.sin(c.a) * c.k.seat[2], c.z + Math.cos(c.a) * c.k.seat[2], 3.2, c.y + 1]);
    });
    for (const b of this.boats) if (b.on) this.row(b, t, dt, env, people);
  }
  drive(c, i, t, dt, env) {
    const nav = this.nav,
      C = this.C,
      k = c.k,
      p = c.q ??= [0, 0];
    c.next -= dt;
    if (c.next < 0) {
      // ab und zu halten: abladen, plaudern, ausruhen. Nicht auf Brücken.
      const br = nav.pi[nav.k(c.hx, c.hz)];
      if (c.rest) {
        c.rest = 0;
        c.next = rr(20, 70);
      } else if (!this.inZone(c).length && c.r.z[Math.floor((c.s + 1.6) * 4) % c.r.n] < 0 && br >= 0 && !nav.brk[br][nav.pk[nav.k(c.hx, c.hz)]]) {
        c.rest = 1;
        c.next = rr(5, 16);
      } else c.next = 2;
    }
    const bl = this.blocked(c, i);
    c.wait = bl === 2 ? (c.wait || 0) + dt : bl ? c.wait || 0 : Math.max(0, (c.wait || 0) - dt * 0.4);
    c.halt = bl === 1 ? (c.halt || 0) + dt : 0;
    const want = bl || c.rest ? 0 : c.tempo * (env.night > 0.5 ? 0.85 : 1);
    c.v = lerp(c.v, want, Math.min(1, dt * (want ? 1.2 : 3.5)));
    if (c.v < 0.02 && !want) c.v = 0;
    c.s = (c.s + c.v * dt) % (c.r.n * 0.25);
    const ox = c.hx,
      oz = c.hz;
    this.P(c.r, c.s, p);
    c.hx = lerp(c.hx, p[0], Math.min(1, dt * 8 + (hyp(p[0] - ox, p[1] - oz) < 0.3 ? 1 : 0)));
    c.hz = lerp(c.hz, p[1], Math.min(1, dt * 8 + (hyp(p[0] - ox, p[1] - oz) < 0.3 ? 1 : 0)));
    this.P(c.r, c.s + 0.55, p);
    if (c.v > 0.01) c.ha += wrap(Math.atan2(p[0] - c.hx, p[1] - c.hz) - c.ha) * Math.min(1, dt * 5);
    // Anhänger
    const L = k.hitch,
      jx = c.hx - Math.sin(c.ha) * 0.35,
      jz = c.hz - Math.cos(c.ha) * 0.35,
      dx = jx - c.x,
      dz = jz - c.z,
      D = hyp(dx, dz) || 1,
      mv = D - (L - 0.35);
    c.x += (dx / D) * mv;
    c.z += (dz / D) * mv;
    c.a = Math.atan2(dx, dz);
    c.roll += mv / k.R;
    const sn = Math.sin(c.a),
      cs = Math.cos(c.a),
      wl = k.ax.length > 1 ? k.ax[1] : 0,
      y0 = nav.y(c.x, c.z),
      y1 = wl ? nav.y(c.x + sn * wl, c.z + cs * wl) : nav.y(c.hx, c.hz),
      ly = nav.y(c.x + cs * k.W, c.z - sn * k.W),
      ry = nav.y(c.x - cs * k.W, c.z + sn * k.W),
      pit = wl ? -Math.atan2(y1 - y0, wl) : -Math.atan2(y1 - y0, L),
      rol = clamp(Math.atan2(ly - ry, 2 * k.W), -0.2, 0.2) + (c.v > 0.1 ? Math.sin(c.roll * 2.3 + c.o) * 0.008 + Math.sin(c.roll * 5.1) * 0.005 : 0);
    c.y = lerp(c.y ?? y0, y0, Math.min(1, dt * 10));
    c.pit = lerp(c.pit ?? pit, pit, Math.min(1, dt * 6));
    C.set(c.b, c.x, c.y + 0.01, c.z, c.a, c.pit, rol, 1);
    // Vorderachse lenkt zum Zugtier hin
    if (wl) {
      const fx = c.x + sn * wl,
        fz = c.z + cs * wl;
      C.sub(c.b + 5, c.b, 0, 0, wl, clamp(wrap(Math.atan2(c.hx - fx, c.hz - fz) - c.a), -0.95, 0.95), 0, 0, 1);
    } else C.hide(c.b + 5);
    for (let w = 0; w < 4; w++) {
      if (w >= k.ax.length * 2) {
        C.hide(c.b + 1 + w);
        continue;
      }
      const R = w > 1 ? k.R * 0.9 : k.R;
      C.sub(c.b + 1 + w, w > 1 ? c.b + 5 : c.b, (w % 2 ? 1 : -1) * (k.W + 0.06), R, 0, 0, (c.roll * k.R) / R + w, 0, 1);
    }
    // Zugtier
    const ha = wl ? c.ha : c.a + clamp(wrap(c.ha - c.a), -0.22, 0.22),
      b4 = K4[k.pull],
      amp = c.v > 0.05 ? clamp(0.12 + c.v * 0.16, 0, 0.34) * b4.H : 0,
      hl = b4.zf,
      hs = Math.sin(ha),
      hc = Math.cos(ha),
      yf = nav.y(c.hx + hs * hl, c.hz + hc * hl),
      yb = nav.y(c.hx - hs * hl, c.hz - hc * hl),
      hy = (yf + yb) / 2;
    c.hy = lerp(c.hy ?? hy, hy, Math.min(1, dt * 12));
    if (amp) c.ph = (c.ph + (c.v * dt) / (4 * amp)) % 1;
    c.hp = lerp(c.hp || 0, c.v > 0.05 ? 0.08 + Math.sin(c.ph * TAU * 2) * 0.05 : c.rest ? 0.75 + Math.sin(t * 0.6 + c.o) * 0.35 : 0, Math.min(1, dt * 2));
    pose4(C, c.hb, b4, c.hx, c.hy, c.hz, ha, 1, c.ph, amp, {
      tilt: -Math.atan2(yf - yb, 2 * hl) * 0.9,
      hp: c.hp,
      hy: Math.sin(t * 0.4 + c.o) * 0.15,
      ty: Math.sin(t * 2.3 + c.o) * Math.max(0, Math.sin(t * 0.37 + c.o)) * 0.6,
      tp: k.pull === 'pferd' ? 0.28 : -0.05,
      bob: amp ? Math.abs(Math.sin(c.ph * TAU * 2)) * 0.02 : 0,
    });
    // Kutscher auf dem Bock mit Zügeln
    const m = c.man,
      q = stand(m.q);
    C.pt(c.b, k.seat[0], k.seat[1], k.seat[2], S);
    m.x = S[0];
    m.z = S[2];
    m.y = S[1] - 0.42 * m.s;
    m.a = c.a;
    q[Q.hy] = 0.42 + 0.06;
    q[Q.az] = 0.4;
    q[Q.bz] = 0.37;
    q[Q.ay] = q[Q.by] = 0.07;
    q[Q.ap] = q[Q.bp] = -0.15;
    q[Q.sp] = -1.15;
    q[Q.sl] = 0.72;
    q[Q.tp] = 0.12 + c.pit * 0.5 + Math.sin(c.roll * 2.3) * 0.02 * (c.v > 0.1);
    q[Q.pr] = -rol * 0.6 + Math.sin(c.roll * 1.7 + c.o) * 0.025 * (c.v > 0.1);
    q[Q.lx] = -0.09;
    q[Q.rx] = 0.09;
    q[Q.ly] = q[Q.ry] = 0.09 + (c.v > 0.1 ? Math.sin(c.ph * TAU * 2) * 0.015 : 0);
    q[Q.lz] = q[Q.rz] = 0.33;
    q[Q.ny] = Math.sin(t * 0.33 + c.o) * 0.5 + (c.rest ? Math.sin(t * 0.7) * 0.4 : 0);
    pose(C, m, q, env.cold && !m.robe);
  }
  // Liegt hier eine festgemachte Schute der Speicherstadt? [x, z, Richtung]
  schute(x, z) {
    return !!this.W.schuten?.some(([X, Z, a]) => {
      const s = Math.sin(a),
        c = Math.cos(a),
        u = clamp((x - X) * s + (z - Z) * c, -2.6, 2.6);
      return hyp(x - X - s * u, z - Z - c * u) < 1.7;
    });
  }
  // Durchfahrt freigeben
  gib(b) {
    for (const o of [b.tor, b.plan?.t]) if (o?.wer === b) o.wer = null;
    b.tor = b.plan = null;
  }
  // Nächste Brücke aussuchen, am liebsten nicht gleich wieder dieselbe
  zurBruecke(b) {
    const nav = this.nav,
      hier = nav.wcomp[nav.wnah(b.x, b.z)],
      l = [];
    if (hier === undefined || Math.random() < 0.15) return false;
    for (const t of nav.tore) {
      if (t.wer?.on || this.W.schiffe?.nah(t.x, t.z, 6) || (b.kind === 'kahn' && t.h < 1.2)) continue;
      const alt = b.letzt && hyp(t.x - b.letzt[0], t.z - b.letzt[1]) < 1;
      for (const s of [0, 1]) if (nav.wcomp[nav.k(...t.e[s])] === hier) l.push({ t, s, c: (alt ? 40 : 0) + hyp(t.e[s][0] - b.x, t.e[s][1] - b.z) + Math.random() * 12 });
    }
    l.sort((p, q) => p.c - q.c);
    const z = l[0];
    if (!z || (z.c > 40 && Math.random() < 0.6)) return false;
    const w = nav.wasserweg(b.x, b.z, ...z.t.e[z.s]);
    if (!w) return false;
    let d = 0;
    [[b.x, b.z], ...w].forEach((p, i, a) => i && (d += hyp(p[0] - a[i - 1][0], p[1] - a[i - 1][1])));
    b.plan = z;
    z.t.wer = b;
    b.weg = w;
    b.st = 'fahr';
    b.t = 20 + d * 3;
    return true;
  }
  row(b, t, dt, env, people) {
    const nav = this.nav,
      C = this.C;
    b.t -= dt;
    const far = (x, z) => !this.boats.some((q) => q !== b && q.on && hyp(q.x - x, q.z - z) < 6) && !this.W.schiffe?.nah(x, z);
    if (b.st === 'neu') {
      b.st = 'ruh';
      b.t = rr(0, 3);
    }
    if (b.t < 0) {
      if (b.st === 'ruh') {
        // meist lockt die nächste Brücke, sonst ein neues Ziel, zu dem freies Wasser führt
        for (let j = this.zurBruecke(b) ? 12 : 0; j < 12; j++) {
          const k = this.sea[(Math.random() * this.sea.length) | 0];
          if (k === undefined) break;
          const x = cc(k % NN),
            z = cc((k / NN) | 0),
            d = hyp(x - b.x, z - b.z);
          if (d < 4 || d > 26 || nav.wcomp[k] !== nav.wcomp[nav.k(b.x, b.z)] || !far(x, z) || this.schute(x, z)) continue;
          let ok = true;
          for (let u = 0.5; u < d && ok; u += 0.5) ok = nav.wd[nav.k(lerp(b.x, x, u / d), lerp(b.z, z, u / d))] >= SEICHT && (u < 2.5 || !this.schute(lerp(b.x, x, u / d), lerp(b.z, z, u / d)));
          if (!ok) continue;
          b.weg = [[x, z]];
          b.st = 'fahr';
          b.t = 60;
          break;
        }
        if (b.st === 'ruh') b.t = rr(1, 4);
      } else if (!b.tor) {
        b.st = 'ruh';
        this.gib(b);
        b.t = b.kind === 'fischer' ? rr(15, 45) : rr(2, 12);
      }
    }
    let go = 0;
    let ein = 0; // wie weit unter der Brücke
    if (b.tor) {
      // auf der Achse der Durchfahrt bleiben: immer auf einen Punkt kurz voraus zuhalten
      const o = b.tor,
        X = b.x - o.x,
        Z = b.z - o.z,
        u = (X * o.nx + Z * o.nz) * b.ts,
        U = (u + 1.4) * b.ts,
        V = spur(o, U),
        v = X * o.nz - Z * o.nx - spur(o, u * b.ts),
        e = wrap(Math.atan2(o.x + o.nx * U + o.nz * V - b.x, o.z + o.nz * U - o.nx * V - b.z) - b.a),
        vorn = this.boats.some((q) => q !== b && q.on && hyp(q.x - b.x - Math.sin(b.a) * 2.6, q.z - b.z - Math.cos(b.a) * 2.6) < 1.6) || this.W.schiffe?.nah(b.x + Math.sin(b.a) * 2.6, b.z + Math.cos(b.a) * 2.6, 0.9);
      b.st = 'fahr';
      b.w = lerp(b.w || 0, clamp(e * 1.3, -0.55, 0.55), Math.min(1, dt * 3));
      b.halt = vorn ? (b.halt || 0) + dt : 0;
      go = (vorn && b.halt < 8) || (u < -o.B - 0.8 && Math.abs(e) > 0.3) ? 0 : b.kind === 'kahn' ? 0.55 : 0.75;
      // kommt es nicht hinein, versucht es später eine andere
      b.vor = u < -o.B - 0.6 ? (b.vor || 0) + dt : 0;
      if (b.vor > 25 || (b.vor && u > -o.B - 1.2 && Math.abs(v) > 0.9)) {
        b.letzt = [o.x, o.z];
        this.gib(b);
        b.st = 'ruh';
        b.t = b.vor = 0;
      }
      ein = 1 - smooth(o.B + 0.7, o.B + 2.3, Math.abs(u));
      if (u > Math.abs(o.sv[b.ts > 0 ? 1 : 0].s)) {
        b.letzt = [o.x, o.z];
        this.gib(b);
        b.st = 'ruh';
        b.t = b.kind === 'fischer' ? rr(2, 12) : 0;
      }
    } else if (b.st === 'fahr') {
      const [tx, tz] = b.weg[0],
        dx = tx - b.x,
        dz = tz - b.z,
        d = hyp(dx, dz),
        e = wrap(Math.atan2(dx, dz) - b.a);
      b.w = lerp(b.w || 0, clamp(e * 0.9, -0.55, 0.55), Math.min(1, dt * 2));
      const nah = b.plan ? (b.weg.length > 1 ? 0.9 : 0.5) : 1.2;
      go = Math.abs(e) < (b.plan ? 0.3 : 0.5) && d > nah ? (b.kind === 'kahn' ? 0.55 : 0.75) : 0.0;
      if (b.plan && d < nah) {
        if (b.weg.length > 1) b.weg.shift();
        else {
          b.tor = b.plan.t;
          b.ts = b.plan.s ? -1 : 1;
        }
      } else if (d < nah || (!b.plan && !far(b.x + Math.sin(b.a) * 1.5, b.z + Math.cos(b.a) * 1.5))) b.t = Math.min(b.t, 0.01);
    } else b.w = lerp(b.w || 0, Math.sin(t * 0.13 + b.o) * 0.02, Math.min(1, dt));
    // Begegnung: nach rechts ausweichen, wer sich trotzdem zu nah kommt, gleitet auseinander
    for (const o of this.boats) {
      if (o === b || !o.on || b.tor) continue;
      const X = o.x - b.x,
        Z = o.z - b.z,
        d = hyp(X, Z) || 1,
        vor = (X * Math.sin(b.a) + Z * Math.cos(b.a)) / d;
      if (d < 4.5 && vor > 0.6 && go) b.w -= dt * 0.9;
      if (d > 2.3) continue;
      if (vor > 0.7) go *= 0.3;
      const p = (2.3 - d) * dt * 0.5,
        x = b.x - (X / d) * p,
        z = b.z - (Z / d) * p;
      if (nav.wd[nav.k(x, z)] >= 4) {
        b.x = x;
        b.z = z;
      }
    }
    // Riemen einziehen und unter niedrigen Bögen den Kopf einziehen
    b.ein = lerp(b.ein || 0, ein, Math.min(1, dt * 3));
    if (b.tor) b.tief = clamp(((b.kind === 'kahn' ? 2.15 : 1.65) - b.tor.h) / 0.45);
    b.duck = b.ein * (b.tief || 0);
    b.go = lerp(b.go || 0, b.st === 'fahr' && ein < 0.3 ? 1 : 0, Math.min(1, dt * 1.5));
    // Schlag: Tempo schwillt mit jedem Zug an
    const st = (b.ph = (b.ph || 0) + dt * (b.kind === 'kahn' ? 1.5 : 2.3) * (0.4 + b.go * 0.6)),
      pull = Math.max(0, Math.sin(st));
    b.v = lerp(b.v, go * (0.75 + pull * 0.5), Math.min(1, dt * 1.1));
    b.a += b.w * dt;
    const nx = b.x + Math.sin(b.a) * b.v * dt,
      nz = b.z + Math.cos(b.a) * b.v * dt;
    if (b.tor || nav.wd[nav.k(nx + Math.sin(b.a) * 0.8, nz + Math.cos(b.a) * 0.8)] >= SEICHT - 1 && (!this.schute(nx, nz) || this.schute(b.x, b.z))) {
      b.x = nx;
      b.z = nz;
    } else {
      b.v = 0;
      if (!b.plan) {
        b.st = 'ruh';
        b.t = Math.min(b.t, 1);
      } else if (nav.wd[nav.k(nx, nz)] >= SEICHT - 2 && Math.abs(b.w) < 0.1) {
        // Bug steht am Ufer: langsam weiter, der Weg selbst ist frei
        b.x += Math.sin(b.a) * 0.2 * dt;
        b.z += Math.cos(b.a) * 0.2 * dt;
      }
    }
    const y = WL + 0.06 + Math.sin(t * 1.1 + b.o) * 0.02,
      punt = b.kind === 'kahn';
    C.set(b.b, b.x, y, b.z, b.a, Math.sin(t * 0.9 + b.o) * 0.014 - b.v * 0.02 * pull, Math.sin(t * 1.3 + b.o * 2) * 0.025, 1);
    const m = b.man,
      q = stand(m.q),
      s = m.s;
    if (punt) {
      // hinten stehen und staken
      C.pt(b.b, 0.05, -0.04, -1.45, S);
      m.x = S[0];
      m.y = S[1];
      m.z = S[2];
      m.a = b.a + 0.25;
      const u = Math.sin(st) * b.go,
        v = Math.cos(st) * b.go;
      q[Q.ax] = -0.12;
      q[Q.bx] = 0.12;
      q[Q.az] = 0.12;
      q[Q.bz] = -0.1;
      q[Q.hy] = 0.68;
      q[Q.tp] = 0.12 + v * 0.16;
      q[Q.lx] = 0.1;
      q[Q.ly] = 0.42 + v * 0.12;
      q[Q.lz] = 0.22;
      q[Q.rx] = 0.24;
      q[Q.ry] = 0.12 + v * 0.1;
      q[Q.rz] = 0.22;
      const k = b.duck;
      if (k > 0.01) {
        // in die Hocke
        q[Q.hy] = lerp(q[Q.hy], 0.3, k);
        q[Q.tp] = lerp(q[Q.tp], 0.95, k);
        q[Q.np] = 0.3 * k;
        q[Q.ly] = lerp(q[Q.ly], 0.05, k);
        q[Q.ry] = lerp(q[Q.ry], 0.0, k);
      }
      pose(C, m, q, env.cold && !m.robe);
      HAND(C, m.b, -1, V);
      HAND(C, m.b, 1, S);
      F[0] = Math.sin(b.a);
      F[1] = 0;
      F[2] = Math.cos(b.a);
      const l = hyp(V[0] - S[0], V[1] - S[1], V[2] - S[2]) || 1;
      A[0] = S[0] + (V[0] - S[0]) / l;
      A[1] = S[1] + (V[1] - S[1]) / l;
      A[2] = S[2] + (V[2] - S[2]) / l;
      if (b.ein > 0.01) {
        // Stange flach übers Boot legen
        const k = b.ein;
        C.pt(b.b, 0.3, 0.36, -0.2, H1);
        C.pt(b.b, 0.12, 0.4, 0.78, H2);
        for (let i = 0; i < 3; i++) {
          S[i] = lerp(S[i], H1[i], k);
          A[i] = lerp(A[i], H2[i], k);
        }
        const l = hyp(A[0] - S[0], A[1] - S[1], A[2] - S[2]) || 1;
        for (let i = 0; i < 3; i++) A[i] = S[i] + (A[i] - S[i]) / l;
      }
      C.limb(b.b + 1, A, S, F, 1);
      C.M[(b.b + 1) * 12 + 3] = S[0];
      C.M[(b.b + 1) * 12 + 7] = S[1];
      C.M[(b.b + 1) * 12 + 11] = S[2];
      C.hide(b.b + 2);
    } else {
      // Ruderer sitzt mit dem Rücken zum Bug
      C.pt(b.b, 0, 0.18, 0.12, S);
      m.x = S[0];
      m.z = S[2];
      m.y = S[1] - 0.22 * s;
      m.a = b.a + Math.PI;
      const u = Math.sin(st) * b.go,
        v = Math.cos(st) * b.go;
      q[Q.hy] = 0.22 + 0.07;
      q[Q.az] = q[Q.bz] = 0.52;
      q[Q.ay] = q[Q.by] = 0.09;
      q[Q.ap] = q[Q.bp] = -0.5;
      q[Q.sp] = -1.3;
      q[Q.sl] = 0.7;
      q[Q.tp] = lerp(0.12 + v * 0.36, 1.12, b.duck);
      q[Q.np] = b.duck * 0.3;
      q[Q.lx] = -0.15;
      q[Q.rx] = 0.15;
      q[Q.ly] = q[Q.ry] = 0.12 - u * 0.05;
      q[Q.lz] = q[Q.rz] = 0.34;
      q[Q.ny] = Math.sin(t * 0.29 + b.o) * 0.5;
      const turn = clamp((b.w || 0) * 1.6, -0.7, 0.7);
      for (const e of [-1, 1]) {
        // Dolle am Bord, Riemen von der Hand durch die Dolle ins Wasser
        const sw = v * 0.5 * (1 - e * turn),
          dip = b.go > 0.1 ? u : -0.1;
        C.sub(b.b + (e < 0 ? 1 : 2), b.b, e * 0.56, 0.32, -0.28, 0, 0, 0, 1);
        C.pt(b.b, e * 0.56, 0.32, -0.28, S);
        const k = b.ein;
        C.pt(b.b, e * lerp(0.56 - 0.46, 0.5, k), 0.42 + dip * 0.1, lerp(-0.28 - sw * 0.42, 0.16, k) - b.duck * 0.12, V);
        // Hände greifen das Riemenende (links und rechts vertauscht, er sitzt rückwärts)
        C.pt(b.b, e * (0.56 + lerp(1, 0.12, k)), lerp(0.32 - 0.2 - dip * 0.22, 0.24, k), lerp(-0.28 + sw * 0.9, -1.27, k), A); // eingezogen liegt er am Rumpf an
        F[0] = Math.sin(b.a);
        F[1] = 0.3;
        F[2] = Math.cos(b.a);
        C.limb(b.b + (e < 0 ? 1 : 2), S, A, F, 1);
        const H = e < 0 ? hR : hL;
        H[0] = V[0];
        H[1] = V[1];
        H[2] = V[2];
      }
      // Handziele in den Rumpfraum: erst Rumpf stellen, dann umrechnen
      pose(C, m, q, false);
      for (const [H, i] of [
        [hL, Q.lx],
        [hR, Q.rx],
      ]) {
        const M = C.M,
          o = (m.b + 1) * 12,
          dx = H[0] - M[o + 3],
          dy = H[1] - M[o + 7],
          dz = H[2] - M[o + 11],
          s2 = s * s;
        q[i] = (M[o] * dx + M[o + 4] * dy + M[o + 8] * dz) / s2;
        q[i + 1] = (M[o + 1] * dx + M[o + 5] * dy + M[o + 9] * dz) / s2;
        q[i + 2] = (M[o + 2] * dx + M[o + 6] * dy + M[o + 10] * dz) / s2;
      }
      pose(C, m, q, env.cold && !m.robe);
    }
  }
}
const S = [0, 0, 0],
  V = [0, 0, 0],
  A = [0, 0, 0],
  F = [0, 0, 0],
  hL = [0, 0, 0],
  hR = [0, 0, 0],
  H1 = [0, 0, 0],
  H2 = [0, 0, 0],
  q2 = [0, 0];
