import * as T from 'three';
import { G, Frame, K } from './geo.js';
import { pieceMat, WL } from './shade.js';
import { hex, vary, rng, lerp, TAU, clamp, hyp, inside, FOOT, fbm } from './util.js';
import { base } from './terrain.js';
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
const bark = hex(0x5d4632);
const MK = {
  eiche(g, f, r) {
    const h = r.r(1.7, 2.4),
      c = [hex(0x5a8a2a), hex(0x4a7a2c), hex(0x6b9433)][r.i(3)];
    limb(g, f, r, h, 0.26, bark);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + r(),
        R = i ? r.r(0.8, 1.35) : 0;
      g.puff(f.p(Math.sin(a) * R, h + (i ? r.r(0.1, 1.1) : 1.7), Math.cos(a) * R), r.r(0.85, 1.15), 85, c, 0.36);
    }
  },
  birke(g, f, r) {
    const h = r.r(2.6, 3.4),
      b = hex(0xddd8cc),
      lx = r.r(-0.3, 0.3);
    for (let k = 0; k < 5; k++) {
      const a = k / 5,
        c = (k + 1) / 5;
      g.tube(f.p(lx * a * a, h * a * 1.25, 0), f.p(lx * c * c, h * c * 1.25, 0), lerp(0.13, 0.05, a), vary(r, b, 0.12), 6);
      if (k) g.tube(f.p(lx * a * a, h * a * 1.25 - 0.05, 0), f.p(lx * a * a, h * a * 1.25 + 0.04, 0), lerp(0.138, 0.06, a), hex(0x2b2724), 6);
    }
    for (let i = 0; i < 7; i++) {
      const a = r() * TAU,
        v = i / 7,
        R = 0.65 * (1 - Math.abs(v - 0.4));
      g.puff(f.p(lx + Math.sin(a) * R, h * 0.62 + v * 2.2, Math.cos(a) * R), r.r(0.5, 0.75), 44, hex(0x8bab3e), 0.27);
    }
  },
  tanne(g, f, r) {
    const h = r.r(4.4, 6.2),
      c = [hex(0x2f5a34), hex(0x3a653a), hex(0x28503a)][r.i(3)];
    g.cyl(f, 0, -0.2, 0, 0.2, 0.1, h * 0.4, 6, bark, 0, false);
    const n = 8;
    for (let k = 0; k < n; k++) {
      const t = k / n,
        y = 0.7 + t * (h - 1),
        R = lerp(1.45, 0.22, t),
        m = Math.round(lerp(58, 14, t));
      for (let i = 0; i < m; i++) {
        const a = r() * TAU,
          q = Math.sqrt(r()),
          rr = R * (0.35 + 0.7 * q);
        g.leaf(
          f.p(Math.sin(a) * rr, y + 0.55 * (1 - q) - q * 0.12, Math.cos(a) * rr),
          r.r(0.3, 0.5),
          [Math.sin(a) * 0.55, 0.8, Math.cos(a) * 0.55],
          vary(
            r,
            c.map((v) => v * (0.55 + 0.6 * q)),
            0.2,
          ),
        );
      }
    }
    g.puff(f.p(0, h - 0.1, 0), 0.16, 8, c, 0.26, 1.8);
  },
  pappel(g, f, r) {
    const h = r.r(5.2, 7);
    g.cyl(f, 0, -0.2, 0, 0.18, 0.06, h * 0.8, 6, bark, 0, false);
    for (let i = 0; i < 9; i++) {
      const t = i / 9;
      g.puff(f.p(r.r(-0.1, 0.1), 1 + t * (h - 1.2), r.r(-0.1, 0.1)), lerp(0.72, 0.32, Math.abs(t - 0.25) * 1.3), 52, hex(0x5f8f30), 0.29, 1.25);
    }
  },
  obst(g, f, r) {
    const h = 1.35,
      w = r.i(3),
      c = w === 0 ? hex(0x5f8f33) : w === 1 ? hex(0x6b9a38) : hex(0x527f2c);
    limb(g, f, r, h, 0.17, bark);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU,
        R = i ? 0.68 : 0,
        p = f.p(Math.sin(a) * R, h + 0.55 + (i ? r.r(0, 0.4) : 0.6), Math.cos(a) * R);
      g.puff(p, 0.72, 58, c, 0.28);
      for (let j = 0; j < (w < 2 ? 9 : 22); j++) {
        const b = r() * TAU,
          y = r.r(-0.5, 0.7),
          q = [p[0] + Math.sin(b) * 0.7, p[1] + y * 0.6, p[2] + Math.cos(b) * 0.7];
        w < 2
          ? g.sphere(q, 0.085, 0.085, 0.085, vary(r, w ? hex(0xe0a030) : hex(0xc83428), 0.15), 0, 6, 4)
          : g.leaf(q, 0.24, [Math.sin(b) * 0.5, 0.7, Math.cos(b) * 0.5], vary(r, hex(0xf3b9cc), 0.1), K.cloth);
      }
    }
  },
  weide(g, f, r) {
    const h = 2.3;
    limb(g, f, r, h, 0.27, bark);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      g.puff(f.p(Math.sin(a) * 0.8, h + 0.9, Math.cos(a) * 0.8), 0.8, 46, hex(0x86a640), 0.32);
    }
    for (let i = 0; i < 52; i++) {
      const a = (i / 52) * TAU + r.r(-0.1, 0.1),
        R = r.r(1.2, 1.75),
        L = r.r(1.3, 2.5);
      for (let k = 0; k < 8; k++) {
        const t = k / 8;
        g.leaf(
          f.p(Math.sin(a) * (R + 0.2 * Math.sin(t * 3)), h + 1.15 - t * L, Math.cos(a) * (R + 0.2 * Math.sin(t * 3))),
          0.32 * (1 - t * 0.35),
          [Math.sin(a) * 0.7, 0.6, Math.cos(a) * 0.7],
          vary(
            r,
            hex(0x8fac45).map((v) => v * (1 - t * 0.3)),
            0.2,
          ),
        );
      }
    }
  },
  busch(g, f, r) {
    const c = [hex(0x4f7d2a), hex(0x64902f), hex(0x3e6b2c)][r.i(3)],
      b = r.is(0.55) ? FLOWERS[r.i(5)] : null;
    for (let i = 0; i < 3; i++) {
      const x = r.r(-0.45, 0.45),
        z = r.r(-0.45, 0.45),
        s = r.r(0.4, 0.62);
      g.puff(f.p(x, s * 0.75, z), s, 52, c, 0.25);
      if (b)
        for (let j = 0; j < 11; j++) {
          const a = r() * TAU,
            y = r.r(0.1, 0.9),
            q = Math.sqrt(1 - y * y) * s;
          g.leaf(
            f.p(x + Math.sin(a) * q, s * 0.75 + y * s * 0.85, z + Math.cos(a) * q),
            0.19,
            [Math.sin(a) * 0.6, 0.7, Math.cos(a) * 0.6],
            vary(r, b, 0.12),
            K.cloth,
          );
        }
    }
  },
  fels(g, f, r) {
    for (let i = 0; i < 4; i++) {
      const s = i ? r.r(0.25, 0.6) : r.r(0.7, 1),
        x = i ? r.r(-1, 1) : 0,
        z = i ? r.r(-1, 1) : 0,
        c = vary(r, hex(0x8f8a7e), 0.12),
        n = 7,
        m = 5,
        P = {},
        q = (i, j) =>
          (P[(i % n) + ',' + j] ??= (() => {
            const a = ((i % n) / n) * TAU,
              b = (j / m) * Math.PI,
              k = j === 0 || j === m ? 0.9 : r.r(0.78, 1.12);
            return f.p(x + Math.sin(b) * Math.cos(a) * s * k * 1.15, s * 0.3 + Math.cos(b) * s * 0.8 * k, z + Math.sin(b) * Math.sin(a) * s * k);
          })());
      const cc = f.p(x, s * 0.3, z);
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) g.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), vary(r, c, 0.1), 0, cc);
    }
  },
};
function limb(g, f, r, h, w, c) {
  g.cyl(f, 0, -0.3, 0, w * 1.5, w, 0.6, 7, c, 0, false);
  g.tube(f.p(0, 0.2, 0), f.p(r.r(-0.12, 0.12), h, r.r(-0.12, 0.12)), w * 0.92, c, 7);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + r();
    g.tube(f.p(0, h * 0.7, 0), f.p(Math.sin(a) * 0.85, h + 0.65, Math.cos(a) * 0.85), w * 0.42, c, 5);
  }
}
export const treeG = (k, seed) => {
  const g = new G(seed + 3);
  MK[k](g, new Frame(), rng(seed, k.length, k.charCodeAt(0)));
  return g;
};
export const deciduous = (k) => k !== 'tanne' && k !== 'fels';
const V = 4;
export class Nature {
  constructor(scene) {
    this.s = scene;
    this.m = {};
    this.far = {};
    this.born = new Map();
    this.mats = [pieceMat({ decid: 0 }), pieceMat({ decid: 1 })];
    for (const k in TREES)
      for (let v = 0; v < V; v++) {
        const g = treeG(k, v + 1).geometry();
        this.m[k + v] = this.inst(g, k, 64);
        this.m[k + v].userData.g = g;
      }
    // Waldrand rundherum
    const r = rng(12),
      L = {};
    let n = 0;
    for (let i = 0; i < 5200 && n < 1500; i++) {
      const a = r() * TAU,
        R = 64 + Math.pow(r(), 1.6) * 150,
        x = Math.sin(a) * R,
        z = Math.cos(a) * R;
      if (fbm(x * 0.02 + 9, z * 0.02) < 0.4) continue;
      const k = r.is(0.52) ? 'tanne' : r.p(['eiche', 'eiche', 'birke', 'pappel']);
      (L[k + r.i(V)] ??= []).push([x, base(x, z) - 0.15, z, r() * TAU, r.r(1.1, 1.9)]);
      n++;
    }
    for (const k in L) {
      const m = this.inst(this.m[k].userData.g, k.slice(0, -1), L[k].length);
      m.castShadow = false;
      m.receiveShadow = false;
      L[k].forEach((t, i) => this.put(m, i, ...t));
      m.count = L[k].length;
      m.instanceMatrix.needsUpdate = true;
    }
  }
  inst(g, k, n) {
    const m = new T.InstancedMesh(g, this.mats[+deciduous(k)], n);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    m.count = 0;
    this.s.add(m);
    return m;
  }
  put(m, i, x, y, z, a, s) {
    const c = Math.cos(a) * s,
      q = Math.sin(a) * s,
      e = m.instanceMatrix.array,
      o = i * 16;
    e.set([c, 0, -q, 0, 0, s, 0, 0, q, 0, c, 0, x, y, z, 1], o);
  }
  sync(w, now) {
    const by = {};
    this.vis = [];
    for (const t of w.items) {
      if (t.t !== 'tree') continue;
      const y = w.T.h(t.x, t.z);
      if (
        y < WL - (t.k === 'fels' ? 1.2 : 0.05) ||
        (t.k !== 'fels' && w.items.some((b) => FOOT[b.t] && inside(b, t.x, t.z, 0.45))) ||
        w.pathNear(t.x, t.z, 0.25)
      )
        continue;
      if (!this.born.has(t.id)) this.born.set(t.id, now);
      (by[t.k + (t.seed % V)] ??= []).push([t, y]);
      this.vis.push(t);
    }
    this.by = by;
    for (const k in this.m) {
      let m = this.m[k];
      const l = by[k] || [];
      if (l.length > m.instanceMatrix.count) {
        const g = m.userData.g;
        this.s.remove(m);
        m.dispose();
        m = this.m[k] = this.inst(g, k.slice(0, -1), l.length * 2);
        m.userData.g = g;
      }
      m.count = l.length;
    }
    this.until = now + 1.2;
    this.tick(now);
  }
  tick(now) {
    if (!this.by || now > this.until + 0.1) return;
    for (const k in this.by) {
      const m = this.m[k];
      this.by[k].forEach(([t, y], i) => {
        const a = clamp((now - this.born.get(t.id)) / 0.8),
          e = a <= 0 ? 0.001 : 1 + 2.2 * (a - 1) ** 3 + 1.2 * (a - 1) ** 2;
        this.put(m, i, t.x, y - 0.06, t.z, (t.seed % 628) / 100, t.s * Math.max(0.001, e));
      });
      m.instanceMatrix.needsUpdate = true;
    }
  }
}
