import { imFluegel } from './fluegel.js';
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  lerp = (a, b, t) => a + (b - a) * t,
  smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
export const TAU = Math.PI * 2,
  hyp = Math.hypot;
export function rng(...s) {
  let a = 2166136261;
  for (const v of s) a = Math.imul(a ^ ((v * 7919) | 0), 16777619) ^ (a >>> 13);
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f();
  f.r = (a, b) => a + (b - a) * f();
  f.i = (n) => (f() * n) | 0;
  f.p = (l) => l[(f() * l.length) | 0];
  f.is = (p) => f() < p;
  return f;
}
const h2 = (x, y) => {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
export function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g);
  return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v);
}
export const fbm = (x, y, o = 4) => {
  let s = 0,
    a = 0.5,
    n = 0;
  for (; o--;) {
    s += a * noise(x, y);
    n += a;
    x = x * 2.03 + 17;
    y = y * 2.03 + 9;
    a *= 0.5;
  }
  return s / n;
};
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const hex = (h) => [lin((h >> 16) / 255), lin(((h >> 8) & 255) / 255), lin((h & 255) / 255)];
// Farbe leicht variieren: Helligkeit und ein Hauch Wärme
export const vary = (r, c, a = 0.18) => {
  const k = 1 + (r() - 0.5) * 2 * a,
    w = (r() - 0.5) * a * 0.5;
  return [c[0] * k * (1 + w), c[1] * k, c[2] * k * (1 - w)];
};
export const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export function chaikin(p, n = 2) {
  for (; n--;) {
    const q = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i],
        b = p[i + 1];
      q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    q.push(p.at(-1));
    p = q;
  }
  return p;
}
// Feste Ecken [x, z, 1]: Hilfspunkte dicht davor und dahinter halten den Knick eng
const sharp = (pts) =>
  pts.flatMap((p, i) => {
    if (!p[2] || !i || i === pts.length - 1) return [p];
    const at = (q) => {
      const l = hyp(q[0] - p[0], q[1] - p[1]) || 1,
        t = Math.min(0.45, 0.9 / l);
      return [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
    };
    return [at(pts[i - 1]), p, at(pts[i + 1])];
  });
// Linie gleichmäßig abtasten: {x,z,s,tx,tz}
export function sample(pts, step = 0.5) {
  const p = pts.length > 2 ? chaikin(pts.some((q) => q[2]) ? sharp(pts) : pts) : pts,
    o = [];
  let s = 0,
    next = 0;
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b] = [p[i], p[i + 1]],
      l = hyp(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-5) continue;
    while (next <= s + l) {
      const t = (next - s) / l;
      o.push({ x: lerp(a[0], b[0], t), z: lerp(a[1], b[1], t), s: next });
      next += step;
    }
    s += l;
  }
  const e = p.at(-1);
  if (!o.length || s - o.at(-1).s > 0.05) o.push({ x: e[0], z: e[1], s });
  o.forEach((q, i) => {
    const a = o[Math.max(0, i - 1)],
      b = o[Math.min(o.length - 1, i + 1)],
      l = hyp(b.x - a.x, b.z - a.z) || 1;
    q.tx = (b.x - a.x) / l;
    q.tz = (b.z - a.z) / l;
  });
  return o;
}
export const local = (b, x, z) => {
  const c = Math.cos(b.rot || 0),
    s = Math.sin(b.rot || 0),
    dx = x - b.x,
    dz = z - b.z;
  return [dx * c - dz * s, dx * s + dz * c];
};
// schwere Bauten, die beim Ziehen eine leichte Fassung haben (ctx.lo)
export const LEICHT = {};
export const FOOT = { house: 1, barn: 1, keep: 1, church: 1, tower: 1, mill: 1, abbey: 1, inn: 1, smithy: 1, ruin: 1, market: 1 };
export const FELD = {}; // art: (it, S) => Teil des Grundstücks, an dem Gerüst und Leute stehen
// Schmuck mit eigener Grundfläche, kein Gebäude: 2 hält Nachbarn auf Abstand, 1 steht nur sich selbst im Weg
export const KLEIN = {};
// Ein Ding als Text, ohne seine Verzierungen: die sind kein Teil des Bauplans, siehe zutat.js
export const kenn = (it) => JSON.stringify(it.zu ? { ...it, zu: undefined } : it);
export const half = (b) => (b.r ? [b.r, b.r] : [b.w / 2, b.d / 2]);
export function inside(b, x, z, m = 0) {
  if (b.fluegel && imFluegel(b, x, z, m)) return true;
  // weit weg: gar nicht erst drehen
  const e = b.r ? b.r + m + 0.01 : (b.w + b.d) / 2 + 2 * m + 0.01;
  if (Math.abs(x - b.x) > e || Math.abs(z - b.z) > e) return false;
  const [lx, lz] = local(b, x, z);
  if (b.r) return hyp(lx, lz) < b.r + m;
  return Math.abs(lx) < b.w / 2 + m && Math.abs(lz) < b.d / 2 + m;
}
