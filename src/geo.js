// Baukasten: jedes Bauteil (Stein, Balken, Ziegel) ist ein eigener kleiner Körper in einer gemeinsamen Geometrie.
import * as T from 'three';
import { hyp, lerp, TAU, vary, rng } from './util.js';
export const K = { solid: 0, glow: 1, cloth: 2, leaf: 3, fire: 4 };
// Stoff mit eigenem Angelpunkt (cen) weht wie eine Fahne: fest am Angelpunkt, weiter weg immer stärker.
// Stoff ohne Angelpunkt und Stoffkörper flattern nur leicht (SOFT).
const SOFT = 5;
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
    // je Viereck 22 Zahlen: 4 Ecken, Normale, Farbe, Angelpunkt, Art + Zufall
    this.D = new Float32Array(22 * 1024);
    this.n = 0;
    this.r = rng(seed, 77);
    this.out = { smoke: [], lamps: [], anim: [], fire: [] };
  }
  quad(a, b, c, d, col, k = 0, cen = null, w = null, nrm = null) {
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
    } else {
      cen = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
      if (k === K.cloth) k = SOFT;
    }
    if (nrm) [x, y, z] = nrm;
    if (w === null) w = this.r() * 0.98;
    let D = this.D,
      o = this.n++ * 22;
    if (o + 22 > D.length) {
      const old = D;
      D = this.D = new Float32Array(D.length * 2);
      D.set(old);
    }
    if (flip) {
      const t = b;
      b = d;
      d = t;
    }
    for (const q of [a, b, c, d]) {
      D[o++] = q[0];
      D[o++] = q[1];
      D[o++] = q[2];
    }
    D[o++] = x;
    D[o++] = y;
    D[o++] = z;
    D[o++] = col[0];
    D[o++] = col[1];
    D[o++] = col[2];
    D[o++] = cen[0];
    D[o++] = cen[1];
    D[o++] = cen[2];
    D[o++] = k + w;
  }
  hex8(p, col, k = 0, from = 0) {
    const c = [0, 0, 0];
    for (const q of p) {
      c[0] += q[0] / 8;
      c[1] += q[1] / 8;
      c[2] += q[2] / 8;
    }
    const w = this.r() * 0.98;
    if (k === K.cloth) k = SOFT;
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
    if (k === K.cloth) k = SOFT;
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
    if (k === K.cloth) k = SOFT;
    const w = this.r() * 0.98,
      q = (i, j) => {
        const a = (i / n) * TAU,
          b = (j / m) * Math.PI;
        return [c[0] + Math.sin(b) * Math.cos(a) * rx, c[1] + Math.cos(b) * ry, c[2] + Math.sin(b) * Math.sin(a) * rz];
      };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) this.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), col, k, c, w);
  }
  get empty() {
    return !this.n;
  }
  // 32 Byte je Ecke. aP = Abstand zum Angelpunkt / 16, (Art + Zufall) / 8
  geometry() {
    const g = new T.BufferGeometry(),
      n = this.n,
      D = this.D,
      P = new Float32Array(n * 12),
      N = new Int8Array(n * 16),
      C = new Uint16Array(n * 16),
      A = new Int16Array(n * 16),
      I = new (n * 4 > 65535 ? Uint32Array : Uint16Array)(n * 6),
      H = T.DataUtils.toHalfFloat,
      one = H(1),
      l = 32767 / 16,
      cl = (v) => (v > 32767 ? 32767 : v < -32767 ? -32767 : v);
    let x0 = 1e9,
      y0 = 1e9,
      z0 = 1e9,
      x1 = -1e9,
      y1 = -1e9,
      z1 = -1e9;
    for (let q = 0; q < n; q++) {
      const o = q * 22,
        nx = D[o + 12] * 127,
        ny = D[o + 13] * 127,
        nz = D[o + 14] * 127,
        r = H(D[o + 15]),
        v = H(D[o + 16]),
        b = H(D[o + 17]),
        cx = D[o + 18],
        cy = D[o + 19],
        cz = D[o + 20],
        w = Math.ceil((D[o + 21] * 32767) / 8);
      for (let i = 0; i < 4; i++) {
        const p = o + i * 3,
          e = q * 16 + i * 4,
          t = q * 12 + i * 3,
          x = D[p],
          y = D[p + 1],
          z = D[p + 2];
        P[t] = x;
        P[t + 1] = y;
        P[t + 2] = z;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
        N[e] = nx;
        N[e + 1] = ny;
        N[e + 2] = nz;
        C[e] = r;
        C[e + 1] = v;
        C[e + 2] = b;
        C[e + 3] = one;
        A[e] = cl((cx - x) * l);
        A[e + 1] = cl((cy - y) * l);
        A[e + 2] = cl((cz - z) * l);
        A[e + 3] = w;
      }
      const a = q * 4,
        i = q * 6;
      I[i] = I[i + 3] = a;
      I[i + 1] = a + 1;
      I[i + 2] = I[i + 4] = a + 2;
      I[i + 5] = a + 3;
    }
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(N, 4, true));
    g.setAttribute('color', new T.Float16BufferAttribute(C, 4));
    g.setAttribute('aP', new T.BufferAttribute(A, 4, true));
    g.setIndex(new T.BufferAttribute(I, 1));
    g.boundingBox = new T.Box3(new T.Vector3(x0, y0, z0), new T.Vector3(x1, y1, z1));
    const s = (g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere()));
    s.radius += 0.4;
    g.userData.n = n;
    return g;
  }
}
