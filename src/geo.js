// Baukasten: jedes Bauteil (Stein, Balken, Ziegel) ist ein eigener kleiner Körper in einer gemeinsamen Geometrie.
import * as T from 'three';
import { hyp, lerp, TAU, vary, rng } from './util.js';
export const K = { solid: 0, glow: 1, cloth: 2, leaf: 3, fire: 4 };
export class Frame {
  constructor(x = 0, y = 0, z = 0, r = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.r = r;
    this.c = Math.cos(r);
    this.s = Math.sin(r);
  }
  p(x, y, z) {
    return [this.x + x * this.c + z * this.s, this.y + y, this.z - x * this.s + z * this.c];
  }
  sub(x, y, z, r = 0) {
    const q = this.p(x, y, z);
    return new Frame(q[0], q[1], q[2], this.r + r);
  }
}
// Flächen: at(u,v,o) = entlang, hoch, nach außen
export const wallMap = (f, x0, z0, x1, z1, y = 0) => {
  const L = hyp(x1 - x0, z1 - z0),
    dx = (x1 - x0) / L,
    dz = (z1 - z0) / L;
  return { L, at: (u, v, o) => f.p(x0 + dx * u - dz * o, y + v, z0 + dz * u + dx * o) };
};
export const roundMap = (f, r0, r1, H, y = 0) => {
  const L = TAU * r0;
  return {
    L,
    round: 1,
    at: (u, v, o) => {
      const a = u / r0,
        r = lerp(r0, r1, v / H) + o;
      return f.p(Math.sin(a) * r, y + v, Math.cos(a) * r);
    },
  };
};
export const rectSides = (f, hw, hd, y) => [
  wallMap(f, -hw, hd, hw, hd, y),
  wallMap(f, hw, hd, hw, -hd, y),
  wallMap(f, hw, -hd, -hw, -hd, y),
  wallMap(f, -hw, -hd, -hw, hd, y),
];
export const boxMap = (f) => ({ at: (u, v, o) => f.p(u, v, o) });
const F = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [1, 2, 6, 5],
  [2, 3, 7, 6],
  [3, 0, 4, 7],
];
export class G {
  constructor(seed = 1) {
    this.P = [];
    this.N = [];
    this.C = [];
    this.A = [];
    this.I = [];
    this.r = rng(seed, 77);
    // Schnittregel verbundener Häuser, siehe join.js
    this.cut = null;
    this.part = '';
    this.nrm = null;
    this.out = { smoke: [], lamps: [], anim: [], fire: [] };
  }
  quad(a, b, c, d, col, k = 0, cen = null, w = null, nrm = null) {
    if (this.cut && !this.in) {
      const y = (a[1] + b[1] + c[1] + d[1]) / 4;
      if (this.cut((a[0] + b[0] + c[0] + d[0]) / 4, y, (a[2] + b[2] + c[2] + d[2]) / 4, y)) {
        if (w === null) this.r();
        return;
      }
    }
    let x = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]),
      y = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]),
      z = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
    if (x * x + y * y + z * z < 1e-12) {
      x = (c[1] - b[1]) * (d[2] - b[2]) - (c[2] - b[2]) * (d[1] - b[1]);
      y = (c[2] - b[2]) * (d[0] - b[0]) - (c[0] - b[0]) * (d[2] - b[2]);
      z = (c[0] - b[0]) * (d[1] - b[1]) - (c[1] - b[1]) * (d[0] - b[0]);
    }
    const l = hyp(x, y, z);
    if (l < 1e-9) return;
    x /= l;
    y /= l;
    z /= l;
    let flip = false;
    if (cen) {
      const mx = (a[0] + b[0] + c[0] + d[0]) / 4 - cen[0],
        my = (a[1] + b[1] + c[1] + d[1]) / 4 - cen[1],
        mz = (a[2] + b[2] + c[2] + d[2]) / 4 - cen[2];
      if (mx * x + my * y + mz * z < 0) {
        flip = true;
        x = -x;
        y = -y;
        z = -z;
      }
    } else cen = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
    if (nrm) [x, y, z] = nrm;
    if (w === null) w = this.r() * 0.98;
    const n = this.P.length / 3;
    for (const q of [a, b, c, d]) {
      this.P.push(q[0], q[1], q[2]);
      this.N.push(x, y, z);
      this.C.push(col[0], col[1], col[2]);
      const v = this.piv || cen;
      this.A.push(v[0], v[1], v[2], k + w);
    }
    flip ? this.I.push(n, n + 2, n + 1, n, n + 3, n + 2) : this.I.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  // Lange Teile genau abschneiden, kurze ganz oder gar nicht
  trim(p, col, k, from) {
    const l = hyp(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]),
      n = l > 0.75 ? Math.ceil(l / 0.2) : 1,
      yt = Math.max(p[0][1], p[2][1], p[3][1], p[7][1]),
      yu = Math.max(p[1][1], p[2][1], p[6][1]);
    let a = -1;
    const w = this.r() * 0.98;
    this.in = 1;
    const mix = (i, j, t) => [lerp(p[i][0], p[j][0], t), lerp(p[i][1], p[j][1], t), lerp(p[i][2], p[j][2], t)];
    for (let i = 0; i <= n; i++) {
      let off = i === n;
      if (!off) {
        const t = (i + 0.5) / n,
          m = [0, 1, 2].map((j) => ((p[0][j] + p[3][j] + p[4][j] + p[7][j]) * (1 - t) + (p[1][j] + p[2][j] + p[5][j] + p[6][j]) * t) / 4);
        off = this.cut(m[0], m[1], m[2], lerp(yt, yu, t));
      }
      if (!off && a < 0) a = i;
      if (off && a >= 0) {
        const s = a / n,
          e = i / n;
        // Reststücke behalten den Drehpunkt des ganzen Teils
        this.piv = [0, 1, 2].map((j) => p.reduce((t, q) => t + q[j] / 8, 0));
        this.hex8(s === 0 && e === 1 ? p : [mix(0, 1, s), mix(0, 1, e), mix(3, 2, e), mix(3, 2, s), mix(4, 5, s), mix(4, 5, e), mix(7, 6, e), mix(7, 6, s)], col, k, s > 0 || e < 1 ? 0 : from, w);
        a = -1;
      }
    }
    this.piv = null;
    this.in = 0;
  }
  hex8(p, col, k = 0, from = 0, w = null) {
    if (this.cut && !this.in) return this.trim(p, col, k, from);
    const c = [0, 0, 0];
    for (const q of p) {
      c[0] += q[0] / 8;
      c[1] += q[1] / 8;
      c[2] += q[2] / 8;
    }
    w ??= this.r() * 0.98;
    for (let i = from; i < 6; i++) {
      const f = F[i];
      this.quad(p[f[0]], p[f[1]], p[f[2]], p[f[3]], col, k, c, w);
    }
  }
  // Trapez auf einer Fläche: unten a0..b0, oben a1..b1
  hq(m, a0, b0, a1, b1, v0, v1, o0, o1, col, k = 0, o2 = o1, bev = 0, from = 0) {
    this.hex8(
      [
        m.at(a0, v0, o0),
        m.at(b0, v0, o0),
        m.at(b1, v1, o0),
        m.at(a1, v1, o0),
        m.at(a0 + bev, v0 + bev, o1),
        m.at(b0 - bev, v0 + bev, o1),
        m.at(b1 - bev, v1 - bev, o2),
        m.at(a1 + bev, v1 - bev, o2),
      ],
      col,
      k,
      from,
    );
  }
  hx(m, u0, u1, v0, v1, o0, o1, col, k = 0) {
    this.hq(m, u0, u1, u0, u1, v0, v1, o0, o1, col, k);
  }
  brick(m, u0, u1, v0, v1, o0, o1, col) {
    this.hq(m, u0, u1, u0, u1, v0, v1, o0, o1, col, 0, o1, Math.min(0.03, (v1 - v0) * 0.16), 1);
  }
  beam(m, ua, va, ub, vb, w, o0, o1, col) {
    const l = hyp(ub - ua, vb - va) || 1,
      x = ((-(vb - va) / l) * w) / 2,
      y = (((ub - ua) / l) * w) / 2;
    const q = (o) => [m.at(ua - x, va - y, o), m.at(ub - x, vb - y, o), m.at(ub + x, vb + y, o), m.at(ua + x, va + y, o)];
    this.hex8([...q(o0), ...q(o1)], col);
  }
  arc(m, uc, vc, r0, r1, a0, a1, n, o0, o1, col, k = 0) {
    for (let i = 0; i < n; i++) {
      const a = lerp(a0, a1, i / n) + 0.012,
        b = lerp(a0, a1, (i + 1) / n) - 0.012,
        f = (t, r, o) => m.at(uc + Math.cos(t) * r, vc + Math.sin(t) * r, o);
      this.hex8(
        [f(a, r0, o0), f(b, r0, o0), f(b, r1, o0), f(a, r1, o0), f(a, r0, o1), f(b, r0, o1), f(b, r1, o1), f(a, r1, o1)],
        typeof col === 'function' ? col() : col,
        k,
      );
    }
  }
  box(f, x, y, z, sx, sy, sz, col, k = 0) {
    const m = boxMap(f);
    this.hx(m, x - sx / 2, x + sx / 2, y, y + sy, z - sz / 2, z + sz / 2, col, k);
  }
  // Drehkörper
  cyl(f, x, y, z, r0, r1, h, n, col, k = 0, cap = true) {
    const c = f.p(x, y + h / 2, z),
      w = this.r() * 0.98,
      q = (a, r, v) => f.p(x + Math.sin(a) * r, y + v, z + Math.cos(a) * r);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU;
      this.quad(q(a, r0, 0), q(b, r0, 0), q(b, r1, h), q(a, r1, h), col, k, c, w);
      if (cap && r1 > 0.01) this.quad(f.p(x, y + h, z), q(a, r1, h), q((a + b) / 2, r1, h), q(b, r1, h), col, k, c, w);
    }
  }
  tube(a, b, r, col, n = 5) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = hyp(...d) || 1;
    d.forEach((_, i) => (d[i] /= l));
    let u = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const X = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]],
      lx = hyp(...X);
    X.forEach((_, i) => (X[i] /= lx));
    const Y = [d[1] * X[2] - d[2] * X[1], d[2] * X[0] - d[0] * X[2], d[0] * X[1] - d[1] * X[0]],
      c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      w = this.r() * 0.98;
    const q = (e, t) => [0, 1, 2].map((i) => e[i] + (X[i] * Math.cos(t) + Y[i] * Math.sin(t)) * r);
    for (let i = 0; i < n; i++) {
      const s = (i / n) * TAU,
        t = ((i + 1) / n) * TAU;
      this.quad(q(a, s), q(a, t), q(b, t), q(b, s), col, 0, c, w);
    }
  }
  leaf(c, s, n, col, k = K.leaf) {
    const r = this.r,
      a = r() * TAU,
      b = (r() - 0.5) * 2,
      X = [Math.cos(a) * s, b * s * 0.5, Math.sin(a) * s],
      Y = [-Math.sin(a) * s * 0.35 + n[0] * s * 0.3, s * 0.6, Math.cos(a) * s * 0.35 + n[2] * s * 0.3],
      e = (i, j) => [c[0] + X[0] * i + Y[0] * j, c[1] + X[1] * i + Y[1] * j, c[2] + X[2] * i + Y[2] * j];
    this.quad(e(-0.5, 0), e(0, -0.5), e(0.5, 0), e(0, 0.5), col, k, null, null, n);
  }
  // Laubkugel: viele Blättchen, Normalen von der Mitte weg
  puff(c, rad, n, col, s = 0.35, fl = 0.85, k = K.leaf) {
    const r = this.r;
    for (let i = 0; i < n; i++) {
      const y = r() * 2 - 1,
        a = r() * TAU,
        q = Math.sqrt(1 - y * y),
        d = [Math.cos(a) * q, y, Math.sin(a) * q],
        R = rad * (0.72 + 0.32 * r()),
        sh = 0.62 + 0.38 * (y * 0.5 + 0.5);
      const h = hyp(d[0], d[1] + 0.35, d[2]);
      this.leaf(
        [c[0] + d[0] * R, c[1] + d[1] * R * fl, c[2] + d[2] * R],
        s * r.r(0.7, 1.3),
        [d[0] / h, (d[1] + 0.35) / h, d[2] / h],
        vary(r, [col[0] * sh, col[1] * sh, col[2] * sh], 0.2),
        k,
      );
    }
  }
  sphere(c, rx, ry, rz, col, k = 0, n = 8, m = 6) {
    const w = this.r() * 0.98,
      q = (i, j) => {
        const a = (i / n) * TAU,
          b = (j / m) * Math.PI;
        return [c[0] + Math.sin(b) * Math.cos(a) * rx, c[1] + Math.cos(b) * ry, c[2] + Math.sin(b) * Math.sin(a) * rz];
      };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) this.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), col, k, c, w);
  }
  get empty() {
    return !this.I.length;
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3));
    g.setAttribute(
      'normal',
      new T.BufferAttribute(
        Int8Array.from(this.N, (v) => v * 127),
        3,
        true,
      ),
    );
    g.setAttribute('color', new T.Float32BufferAttribute(this.C, 3));
    g.setAttribute('aP', new T.Float32BufferAttribute(this.A, 4));
    g.setIndex(this.P.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.I, 1) : new T.Uint16BufferAttribute(this.I, 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}
