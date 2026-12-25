// Kleine Werft auf dem Wasser: Flöße, Helling, Gerüst und Material, solange ein Schiff gebaut wird.
import * as T from 'three';
import { K } from './geo.js';
import { hex, rng, vary, lerp, clamp, TAU, hyp } from './util.js';
import { IRON } from './parts.js';
import { Werft, Z0, add3, dark } from './ships-hull.js';
const FRISCH = [0xd8b27a, 0xcaa268, 0xe0be8a, 0xbf9660].map(hex),
  ti = (t) => Math.max(1, Math.round((t + 20) * 250)),
  mo = (ty, du) => ty * 4096 + Math.round(du * 100);
export const dauer = (L) => clamp(2.1 + L * 0.36, 3, 9);
// Zeitplan des Schiffs: [Anteil, Bewegung, Dauer] je Fläche. Was -9 trägt, steht schon
export function plan(g, D) {
  const o = new Uint16Array(g.n * 8);
  g.at.forEach(([t, ty, du], q) => {
    const a = ti(t < -1 ? -9 : t * D * 0.86 + 0.15),
      b = mo(ty, du * clamp(D / 5, 0.8, 1.3));
    for (let i = q * 8; i < q * 8 + 8; i += 2) {
      o[i] = a;
      o[i + 1] = b;
    }
  });
  return new T.BufferAttribute(o, 2);
}
class Bau extends Werft {
  constructor(seed) {
    super(seed);
    this.L = [];
    this.on(0);
  }
  // kommt bei t mit Bewegung ty, geht bei t1: fällt nach außen (1), schwebt hoch (2), schrumpft (0)
  on(t, ty = 6, du = 0.4, t1 = 0, st = 1) {
    this.w = [ti(t), mo(ty, du), ti(t1), st * 4096];
    return this;
  }
  quad(...a) {
    const n = this.n;
    super.quad(...a);
    if (this.n > n) this.L.push(this.w);
  }
  aS() {
    const o = new Uint16Array(this.n * 16);
    this.L.forEach((w, q) => {
      for (let i = 0; i < 4; i++) o.set(w, q * 16 + i * 4);
    });
    return new T.BufferAttribute(o, 4);
  }
}
// H Rumpf, D Bauzeit, seiten: auf welcher Seite Platz ist. Rückgabe {g, jobs, mast}
export function werft(H, D, seiten, seed, hoch, mastH) {
  const g = new Bau(seed),
    r = rng(seed, 95),
    { L, B } = H,
    gross = L > 7,
    fw = L < 5 ? 0.95 : 1.45, // Breite des Floßes
    fl = L * (L < 5 ? 0.7 : 0.82),
    x0 = B / 2 + 0.28,
    jobs = [],
    fr = () => vary(r, r.p(FRISCH), 0.14),
    alt = () => vary(r, r.p([hex(0x7d6548), hex(0x6b5338), hex(0x927755)]), 0.14),
    weg = D * 0.93;
  // Querhölzer unter dem Rumpf: die Helling
  const n = Math.max(2, Math.round(L / 2.6));
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : lerp(-0.62, 0.62, i / (n - 1)),
      z = (t * L) / 2;
    g.on(0.02 * i, 4, 0.35, weg - 0.1, 0);
    for (const s of seiten) {
      g.balken([0, -0.2, z], [s * (x0 + 0.7), -0.06, z], 0.16, 0.14, alt());
      const b = H.p(s, t, 0.8, 0.05);
      g.on(0.08 + 0.02 * i, 3, 0.35, weg + r.r(0, 0.15), 1).balken([s * (x0 + 0.5), 0, z], b, 0.1, 0.1, fr(), [0, 0, 1]);
    }
  }
  for (const s of seiten) {
    // Floß aus Stämmen, darauf Bretter quer
    const m = Math.round(fw / 0.24);
    for (let i = 0; i < m; i++) {
      const x = s * (x0 + 0.12 + i * 0.24),
        e = r.r(-0.25, 0.25);
      g.on(0.02 + 0.03 * i, 6, 0.35, weg + 0.16 + i * 0.03, 1).holz([x, 0.02, -fl / 2 + e], [x, 0.02, fl / 2 + e], 0.13, 0.115, alt(), 7);
    }
    for (let z = -fl / 2 + 0.3; z < fl / 2; z += L < 5 ? 1.1 : 1.7) g.on(0.12, 4, 0.3, weg + 0.1, 1).box(Z0, s * (x0 + fw / 2 - 0.05), 0.13, z, fw, 0.05, 0.22, fr());
    if (!gross) {
      jobs.push({ job: 'hammer', s, x: x0 + 0.5, y: 0.16, z0: -L * 0.3, z1: L * 0.3 });
      continue;
    }
    // Gerüst: Ständer, Böden, Geländer, Streben
    const xa = x0 + 0.24,
      xb = xa + 0.92,
      k = Math.max(3, Math.round((L * 0.78) / 1.9)),
      Zp = (i) => lerp(-L * 0.4, L * 0.4, i / k),
      top = H.S(0) + (hoch ? 0.55 : 0.1),
      decks = top > 1.7 ? [0.95, top - 0.15] : [Math.max(0.75, top - 0.35)];
    for (let i = 0; i <= k; i++)
      for (const x of [xa, xb]) {
        const h = decks.at(-1) + (x === xb ? 0.95 : 0.25) + r.r(-0.08, 0.12);
        g.on(0.12 + i * 0.03, 3, 0.4, weg + r.r(0, 0.22), 1).holz([s * x, 0.1, Zp(i)], [s * (x + r.r(-0.03, 0.03)), h, Zp(i) + r.r(-0.04, 0.04)], 0.05, 0.042, fr(), 6);
      }
    decks.forEach((y, d) => {
      for (let i = 0; i < k; i++) {
        g.on(0.24 + d * 0.16 + i * 0.03, 4, 0.35, weg + r.r(0, 0.2), 1);
        for (let j = 0; j < 4; j++) g.box(Z0, s * lerp(xa, xb, (j + 0.5) / 4), y - 0.04 + r() * 0.012, (Zp(i) + Zp(i + 1)) / 2 + r.r(-0.06, 0.06), 0.21, 0.045, Zp(1) - Zp(0) + 0.14, fr());
        g.holz([s * xb, y + 0.5, Zp(i) - 0.1], [s * xb, y + 0.52, Zp(i + 1) + 0.1], 0.032, 0.03, fr(), 5);
        if (!d && i % 2 === 0) g.holz([s * xb, 0.15, Zp(i)], [s * xb, y - 0.05, Zp(i + 1)], 0.032, 0.03, fr(), 5);
      }
      for (let i = 0; i <= k; i++) g.holz([s * (xa - 0.12), y - 0.09, Zp(i)], [s * (xb + 0.12), y - 0.09, Zp(i)], 0.036, 0.036, fr(), 5);
      jobs.push({ job: 'hammer', s, x: (xa + xb) / 2 - 0.12, y: y + 0.01, z0: -L * 0.34, z1: L * 0.34, t0: 0.4 + d * 0.16 });
    });
    // Leiter außen
    const yl = decks.at(-1);
    g.on(0.34, 3, 0.35, weg, 1);
    const lz = Zp(k) - 0.35 * s;
    for (const e of [-0.18, 0.18]) g.holz([s * (xb + 0.42), 0.1, lz + e], [s * (xb + 0.05), yl + 0.5, lz + e], 0.026, 0.024, fr(), 5);
    for (let y = 0.3; y < yl + 0.4; y += 0.27) {
      const u = (y - 0.1) / (yl + 0.4);
      g.holz([s * (xb + 0.42 - 0.37 * u), y, lz - 0.18], [s * (xb + 0.42 - 0.37 * u), y, lz + 0.18], 0.018, 0.018, fr(), 4);
    }
    jobs.push({ job: 'traegt', s, x: xb + 0.35, y: 0.18, z0: -fl * 0.38, z1: fl * 0.38 });
  }
  // Material auf dem Floß: Bretterstapel, Teerfass mit Feuer, Sägebock
  const s = seiten[0] ?? 1,
    xm = x0 + fw * (gross ? 0.82 : 0.62),
    zm = -fl * 0.3;
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 3; i++) g.on(0.05 + j * 0.03, 4, 0.3, D * (0.45 + 0.12 * (3 - j)), 0).box(Z0, s * (xm - 0.2 + i * 0.2), 0.16 + j * 0.06, zm + r.r(-0.08, 0.08), 0.18, 0.05, Math.min(2.1, fl * 0.5), fr());
  const xt = s * (xm + 0.02),
    zt = fl * 0.36;
  g.on(0.14, 6, 0.35, weg + 0.12, 1);
  g.cyl(Z0, xt, 0.14, zt, 0.2, 0.22, 0.46, 9, dark(alt(), 0.8));
  for (const y of [0.22, 0.48]) g.cyl(Z0, xt, y, zt, 0.226, 0.226, 0.05, 9, IRON, 0, false);
  g.cyl(Z0, xt, 0.6, zt, 0.17, 0.17, 0.012, 9, [0.02, 0.018, 0.016]);
  g.holz([xt, 0.5, zt], [xt + 0.16 * s, 1.05, zt + 0.1], 0.02, 0.02, fr(), 5);
  if (L > 5) {
    const zk = zt - 0.75;
    g.on(0.2, 6, 0.35, weg + 0.12, 1);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      g.holz([xt + Math.sin(a) * 0.3, 0.15, zk + Math.cos(a) * 0.3], [xt, 0.92, zk], 0.02, 0.018, IRON, 4);
    }
    g.sphere([xt, 0.46, zk], 0.17, 0.14, 0.17, [0.05, 0.05, 0.055], 0, 8, 5);
    g.sphere([xt, 0.24, zk], 0.13, 0.09, 0.13, hex(0xff8a2a), K.glow, 6, 4);
  }
  // Taue, die den Mast aufrichten
  if (mastH) {
    g.on(D * 0.26, 6, 0.3, D * 0.62, 0);
    for (const q of seiten) for (const z of [-0.3, 0.3]) g.tau([0, mastH * 0.86, 0], [q * (x0 + fw - 0.1), 0.3, z * fl], 0.25, 0.024);
    jobs.push({ job: 'zieht', s, x: x0 + fw - 0.35, y: 0.18, z0: -fl * 0.3, z1: -fl * 0.3, t1: 0.6 });
  }
  return { g, jobs };
}
export { add3, hyp };
