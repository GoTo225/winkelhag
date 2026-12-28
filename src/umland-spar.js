// Sparsamer Bauplan für die Bauten im Umland: lässt Flächen weg, die nie jemand sieht, und kennt eine leichte Fassung fürs Ziehen
import { G, Frame, M } from './geo.js';
import { hex, vary, rng, mixc, hyp } from './util.js';
import * as P from './parts.js';
import { kante } from './nature.js';
export class Spar extends G {
  constructor(seed, leicht = false) {
    super(seed);
    this.leicht = leicht;
    this.flach = false; // Mörtel nur als vordere Fläche
    this.wand = -99; // bis zu dieser Höhe steckt alles mit negativer Tiefe in einer Hauswand
    this.gross = leicht ? 2 : 1;
    this.leer = 3;
    this.frei = false;
    this.re = null; // rechte Ecke des letzten Ziegels
  }
  hex8(p, col, k = 0, from = 0, w = null) {
    const mk = this.mk,
      ziegel = from === 1 && mk >= M.tile && mk <= M.pfanne;
    if (!ziegel && !(this.leicht && from === 1)) return super.hex8(p, col, k, from, w);
    const c = [0, 0, 0],
      in0 = this.in;
    for (const q of p) {
      c[0] += q[0] / 8;
      c[1] += q[1] / 8;
      c[2] += q[2] / 8;
    }
    if (this.cut && !in0) {
      let r = 0;
      for (const q of p) r = Math.max(r, (q[0] - c[0]) ** 2 + (q[2] - c[2]) ** 2);
      if (!this.cut.weit?.(c[0], c[2], Math.sqrt(r))) {
        this.re = null;
        return super.hex8(p, col, k, from, w);
      }
      this.in = 1;
    }
    w ??= this.same ? this.house() : this.r() * 0.98;
    this.h8 = 1;
    this.vo = 0x2000;
    this.quad(p[4], p[5], p[6], p[7], col, k, c, w);
    this.vo = 0;
    if (ziegel) {
      // Die obere Kante liegt unter der nächsten Reihe, die linke am Nachbarn
      this.quad(p[0], p[1], p[5], p[4], col, k, c, w);
      if (!this.leicht) {
        const e = this.re,
          a = p[0];
        this.quad(p[1], p[2], p[6], p[5], col, k, c, w);
        if (!e || Math.abs(e[0] - a[0]) + Math.abs(e[1] - a[1]) + Math.abs(e[2] - a[2]) > 0.1) this.quad(p[3], p[0], p[4], p[7], col, k, c, w);
        this.re = p[1];
      }
    }
    this.h8 = 0;
    this.in = in0;
  }
  // Liegt das Stück weit weg von jedem Nachbarn? Dann muss es niemand zuschneiden
  fern(a, b) {
    return !this.cut || !!this.in || !!this.cut.weit?.((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, hyp(a[0] - b[0], a[2] - b[2]) / 2 + 0.25);
  }
  hq(m, a0, b0, a1, b1, v0, v1, o0, o1, col, k = 0, o2 = o1, bev = 0, from = 0) {
    // Unterlage der Ziegel: nur Ober- und Unterseite, vorn an der Traufe auch die Kante
    if (!this.mk && !from && ((o0 === -0.13 && o1 === -0.03) || (o0 === -0.2 && o1 === -0.06)) && this.fern(m.at(a0, v0, o1), m.at(b1, v1, o1))) {
      const i = this.in;
      this.in = 1;
      this.vo = 0x2000;
      this.quad(m.at(a0, v0, o1), m.at(b0, v0, o1), m.at(b1, v1, o1), m.at(a1, v1, o1), col, k);
      this.vo = 0;
      this.quad(m.at(b0, v0, o0), m.at(a0, v0, o0), m.at(a1, v1, o0), m.at(b1, v1, o0), col, k);
      if (v0 < 0.01) this.quad(m.at(a0, v0, o0), m.at(b0, v0, o0), m.at(b0, v0, o1), m.at(a0, v0, o1), col, k);
      this.in = i;
      return;
    }
    // Rückseiten von Balken und Putz stecken in der Wand
    if (!from && !this.frei && this.wand > -99 && o0 < -0.015 && o0 + o1 > 0.005 && m.at(a0, v1, o0)[1] < this.wand) from = 1;
    super.hq(m, a0, b0, a1, b1, v0, v1, o0, o1, col, k, o2, bev, from);
  }
  hx(m, u0, u1, v0, v1, o0, o1, col, k = 0) {
    // an den Ecken achteckiger Türme stünde der Mörtel sonst vor den Steinen
    const rund = this.flach && m.round && !this.mk && o1 === -0.02;
    if (rund) o1 = -0.15;
    const a = this.flach && (rund || (!this.mk && o1 === -0.02) || (this.mk === M.putz && this.wand > -99 && o0 < -0.05 && o1 < 0.03)) && m.at(u0, v0, o1),
      c = a && m.at(u1, v1, o1);
    if (a && this.fern(a, c)) {
      const i = this.in;
      this.in = 1;
      this.vo = rund ? 0x6000 : 0x2000;
      this.quad(a, m.at(u1, v0, o1), c, m.at(u0, v1, o1), col, k);
      this.vo = 0;
      this.in = i;
    } else this.hq(m, u0, u1, u0, u1, v0, v1, o0, o1, col, k);
  }
  box(...a) {
    const f = this.frei;
    this.frei = true;
    super.box(...a);
    this.frei = f;
    return !this.n;
  }
}
// Bauplan eines Hauses, dessen Wände bis y reichen
export const hausplan = (y, leicht, gross = 1) =>
  class extends Spar {
    constructor(seed) {
      super(seed, leicht);
      this.wand = y;
      this.flach = true;
      this.gross = leicht ? 2 : gross;
    }
  };
// Mauer: hinter den Steinen reicht ein Blatt Mörtel. Beim Ziehen große Steine
export function mauer(g, m, L, v0, v1, c, r, o = {}) {
  if (g.leicht) o = { ...o, row: (o.row ?? 0.36) * 2.6, len: (o.len ?? 0.6) * 2.8 };
  const f = g.flach;
  g.flach = !o.both;
  P.masonry(g, m, L, v0, v1, c, r, o);
  g.flach = f;
}
// ---------- Felsbrocken ----------
// Ein paar Formen werden einmal geschnitten und dann gedreht, gestreckt und gefärbt
const FORM = new Map(),
  MOOS = hex(0x66743a);
const formen = (n, fuss) => {
  const k = n + (fuss ? 'f' : '');
  if (!FORM.has(k))
    FORM.set(
      k,
      Array.from({ length: 9 }, (_, i) => {
        const h = new G(i);
        kante(h, new Frame(), rng(i, n, 93), [0, 0, 0], [1, 1, 1], n, [1, 1, 1], 0, fuss);
        return Array.from({ length: h.n }, (_, q) => ({ p: [0, 1, 2, 3].map((e) => [...h.D[0].subarray(q * 12 + e * 3, q * 12 + e * 3 + 3)]), n: [...h.D[2].subarray(q * 6, q * 6 + 3)], c: [...h.D[2].subarray(q * 6 + 3, q * 6 + 6)], w: h.D[1][q * 16 + 3] }));
      }),
    );
  return FORM.get(k);
};
// y: Mitte über dem Rahmen, R: halbe Maße
export function fels(g, f, r, y, R, n, col, moos = 0, fuss = 0) {
  const o = f.p(0, y, 0),
    S = (p) => f.p(p[0] * R[0], y + p[1] * R[1], p[2] * R[2]);
  let w = -1,
    z = 0,
    gr = null;
  for (const q of r.p(formen(g.leicht ? 7 : n, fuss))) {
    if (q.w !== w) {
      w = q.w;
      z = r() * 0.98;
      gr = q.n[1] > 0.45 && r.is(moos) ? r.r(0.35, 0.75) : 0;
    }
    const x = q.n[0] / R[0],
      v = q.n[1] / R[1],
      u = q.n[2] / R[2],
      l = hyp(x, v, u) || 1,
      c = col.map((e, i) => e * q.c[i]);
    g.quad(S(q.p[0]), S(q.p[1]), S(q.p[2]), S(q.p[3]), gr ? mixc(c, MOOS, gr) : c, 0, o, z, [(x * f.c + u * f.s) / l, v / l, (-x * f.s + u * f.c) / l]);
  }
}
// ---------- Merken ----------
// Beim Ziehen bleiben fertige Häuser und Türme liegen und wandern nur mit
const lager = new Map();
export const gemerkt = (k, bau) => {
  let g = lager.get(k);
  if (!g) {
    if (lager.size > 60) lager.delete(lager.keys().next().value);
    lager.set(k, (g = bau()));
  }
  return g;
};
// ---------- Leichtes Haus fürs Ziehen ----------
export function leichtHaus(g, f, w, d, h, wand, dach, balken, r) {
  const H = h * 2.6,
    q = (x, y, z) => f.p(x, y, z),
    D = d / 2 + 0.35,
    p = 1.2,
    fi = H + D * p;
  g.box(f, 0, -0.05, 0, w, 2.6, d, h > 1 ? vary(r, P.PAL.stone[1], 0.1) : wand);
  if (h > 1) g.box(f, 0, 2.55, 0, w + 0.02, H - 2.55, d + 0.4, wand);
  for (const e of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const [a, b] = [i / 6, (i + 1) / 6],
        z = (t) => e * D * 1.1 * (1 - t),
        y = (t) => H - 0.15 + (fi - H + 0.15) * t,
        k = vary(r, dach, 0.12);
      g.quad(q(-w / 2, y(a) + 0.07, z(a)), q(w / 2, y(a) + 0.07, z(a)), q(w / 2, y(b), z(b)), q(-w / 2, y(b), z(b)), k, 0, q(0, H - 1, 0));
    }
    g.quad(q((e * w) / 2, H, -D), q((e * w) / 2, H, D), q((e * w) / 2, fi, 0), q((e * w) / 2, fi, 0), wand, 0, q(0, H, 0));
    for (let k = 0; k < h; k++) {
      const z = e * (d / 2 + (k ? 0.24 : 0.04));
      for (const x of [-0.24, 0.24]) {
        g.box(f, x * w, k * 2.6 + 0.8, z, 0.95, 1.15, 0.05, balken);
        g.box(f, x * w, k * 2.6 + 0.9, z + e * 0.02, 0.72, 0.95, 0.05, P.DARK);
      }
      if (k) g.box(f, 0, k * 2.6 - 0.05, z, w, 0.18, 0.08, balken);
    }
  }
}
