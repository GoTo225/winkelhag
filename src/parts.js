// Bauteile: Mauerwerk, Fachwerk, Dächer, Fenster, Türen.
import { Frame, wallMap, roundMap, rectSides, K } from './geo.js';
import { hex, vary, mixc, rng, lerp, clamp, TAU, hyp } from './util.js';
export const PAL = {
  stone: [hex(0xa79c88), hex(0x9a9690), hex(0xb5a184), hex(0x8d8a7c), hex(0xb09a8c)],
  plaster: [hex(0xe9dcc0), hex(0xe3c388), hex(0xd99f7a), hex(0xf0ebdd), hex(0xc6cda9), hex(0xb9c9cf), hex(0xd98b62), hex(0xe6cfc0)],
  timber: [hex(0x4a3222), hex(0x5e4027), hex(0x39302a), hex(0x6f4a2b), hex(0x5b2f22)],
  wood: [hex(0x8a6540), hex(0x745238), hex(0x9b7b55), hex(0x7d7060)],
  ziegel: [hex(0xac5236), hex(0x96402f), hex(0xbd6d42), hex(0x74403a), hex(0xad8264)],
  schiefer: [hex(0x56626e), hex(0x4a525a), hex(0x66707a), hex(0x4d5f63), hex(0x5d5866)],
  stroh: [hex(0xc29a52), hex(0xb08a4a), hex(0xa58a5c), hex(0xcaa964), hex(0x94804f)],
  schindel: [hex(0x7b6248), hex(0x8d7a63), hex(0x6a5140), hex(0x6b6a4a), hex(0x97826a)],
  paint: [hex(0x3f6b5c), hex(0x8e2f2a), hex(0x35557a), hex(0xb9822f), hex(0x5b4a78), hex(0x55702f), hex(0x2f7d86)],
};
export const IRON = hex(0x2c2b2d),
  GOLD = hex(0xd9a23a),
  GLASS = hex(0x2c3f4a),
  DARK = hex(0x1d1712),
  LEAF = hex(0x4d7a26);
export const FLOWERS = [hex(0xd8392f), hex(0xe87ba0), hex(0xf2c230), hex(0xf3efe6), hex(0x8a5cc4)];
// Abschnitte einer Reihe ohne die Öffnungen
function spans(a, b, v, op) {
  let l = [[a, b]];
  for (const o of op) {
    if (v < o.v || v > o.v + o.h) continue;
    let w = o.w / 2;
    if (o.arch) {
      const s = o.v + o.h - o.w / 2;
      if (v > s) w = Math.sqrt(Math.max(0, w * w - (v - s) ** 2));
    }
    l = l.flatMap(([p, q]) =>
      o.u + w <= p || o.u - w >= q
        ? [[p, q]]
        : [
            [p, o.u - w],
            [o.u + w, q],
          ].filter((x) => x[1] - x[0] > 0.03),
    );
  }
  return l;
}
export function stone(g, m, L, v0, v1, op, c, r, { t = 0.28, row = 0.27, len = 0.5, lim = null, both = false, seg = 9, rough = 1 } = {}) {
  const n = Math.max(1, Math.round((v1 - v0) / row)),
    rh = (v1 - v0) / n,
    mo = [c[0] * 0.55, c[1] * 0.53, c[2] * 0.5];
  for (let i = 0; i < n; i++) {
    const a = v0 + i * rh,
      b = a + rh,
      mid = (a + b) / 2,
      [la, lb] = lim ? lim(mid) : [0, L];
    if (lb - la < 0.05) continue;
    for (const [p, q] of spans(la, lb, mid, op)) {
      for (let k = 0, z = Math.ceil((q - p) / seg); k < z; k++) g.hx(m, lerp(p, q, k / z), lerp(p, q, (k + 1) / z), a, b, -t, both ? 0.0 : -0.02, mo);
      let u = p;
      while (u < q - 0.02) {
        let e = u + len * r.r(0.55, 1.5);
        if (q - e < len * 0.45) e = q;
        const k = vary(r, c, 0.22),
          d = 0.035 + r() * 0.055 * rough;
        if (r.is(0.07)) k.forEach((x, j) => (k[j] *= [1.15, 0.98, 0.8][j]));
        both
          ? g.hq(m, u + 0.012, e - 0.012, u + 0.012, e - 0.012, a + 0.012, b - 0.01, -t - d, d, k, 0, d, 0.02)
          : g.brick(m, u + 0.012, e - 0.012, a + 0.012, b - 0.01, -0.03, d, k);
        u = e;
      }
    }
  }
}
export function plaster(g, m, L, v0, v1, op, c, r, seg = 9, t = 0.25) {
  const cuts = [...new Set([v0, v1, ...op.flatMap((o) => [o.v, o.v + o.h])])].filter((v) => v >= v0 && v <= v1).sort((a, b) => a - b);
  for (let i = 0; i < cuts.length - 1; i++)
    for (const [p, q] of spans(0, L, (cuts[i] + cuts[i + 1]) / 2, op))
      for (let k = 0, z = Math.ceil((q - p) / seg); k < z; k++) g.hx(m, lerp(p, q, k / z), lerp(p, q, (k + 1) / z), cuts[i], cuts[i + 1], -t, 0, c);
  // abgeplatzter Putz zeigt Stein
  if (r.is(0.4) && v1 - v0 > 1.5 && !m.round) {
    const u = r.r(0.4, L - 0.9),
      v = v0 + r.r(0.1, 0.7);
    for (let i = 0; i < 7; i++) {
      const a = u + r.r(-0.35, 0.35),
        b = v + (i % 4) * 0.2;
      if (a > 0.2 && a < L - 0.5 && !op.some((o) => Math.abs(o.u - a) < o.w))
        g.brick(m, a, a + r.r(0.2, 0.36), b, b + 0.17, -0.02, 0.025, vary(r, PAL.stone[2], 0.2));
    }
  }
}
export function boards(g, m, L, v0, v1, op, c, r, { lim = null, w = 0.24 } = {}) {
  const n = Math.max(2, Math.round(L / w)),
    bw = L / n;
  for (let i = 0; i < n; i++) {
    const u = i * bw,
      k = vary(r, c, 0.2);
    let top0 = v1,
      top1 = v1;
    if (lim) {
      top0 = lim(u);
      top1 = lim(u + bw);
    }
    if (Math.max(top0, top1) <= v0 + 0.02) continue;
    if (op.some((o) => Math.abs(o.u - u - bw / 2) < o.w / 2)) continue;
    const d = r() * 0.035,
      b = v0 - r() * 0.06;
    g.hex8(
      [
        m.at(u + 0.008, b, -0.18),
        m.at(u + bw - 0.008, b, -0.18),
        m.at(u + bw - 0.008, Math.max(b, top1), -0.18),
        m.at(u + 0.008, Math.max(b, top0), -0.18),
        m.at(u + 0.008, b, d),
        m.at(u + bw - 0.008, b, d),
        m.at(u + bw - 0.008, Math.max(b, top1), d),
        m.at(u + 0.008, Math.max(b, top0), d),
      ],
      k,
    );
  }
}
export function timber(g, m, L, h, bays, c, r, style) {
  const w = 0.17,
    o = 0.055,
    q = () => vary(r, c, 0.16);
  g.hx(m, -0.06, L + 0.06, 0, w, -0.05, o + 0.02, q());
  g.hx(m, -0.06, L + 0.06, h - w, h, -0.05, o + 0.03, q());
  g.hx(m, -0.06, w, 0, h, -0.05, o + 0.03, q());
  g.hx(m, L - w, L + 0.06, 0, h, -0.05, o + 0.03, q());
  let u = 0;
  bays.forEach((b, i) => {
    const e = u + b.w;
    if (i) g.hx(m, u - w / 2, u + w / 2, w, h - w, -0.03, o, q());
    const a = u + w * 0.5,
      z = e - w * 0.5,
      B = (p, s, x, y, k = w * 0.85) => g.beam(m, p, s, x, y, k, -0.03, o - 0.012, q());
    if (b.blank) {
      if (style === 0) B(a, w, z, h - w);
      else if (style === 1) {
        B(a, w, z, h - w);
        B(a, h - w, z, w);
      } else if (style === 2) {
        B(a, h * 0.5, z, h * 0.5);
        B(a, w, (a + z) / 2, h * 0.5);
        B(z, w, (a + z) / 2, h * 0.5);
      } else if (style === 4) {
        // Wilder Mann
        const c = (a + z) / 2;
        g.hx(m, c - w / 2, c + w / 2, w, h - w, -0.03, o, q());
        B(c, h * 0.32, a, h * 0.72);
        B(c, h * 0.32, z, h * 0.72);
        B(c, h * 0.5, a, w);
        B(c, h * 0.5, z, w);
      } else if (style === 5) {
        // Fischgrat
        for (let k = 0; k < 3; k++) {
          const v = lerp(w, h - w - 0.55, k / 2);
          B(a, v, (a + z) / 2, v + 0.5, w * 0.6);
          B(z, v, (a + z) / 2, v + 0.5, w * 0.6);
        }
      } else if (style === 6) {
        // Riegel und kleine Kreuze
        for (const v of [0.36, 0.68]) B(a, h * v, z, h * v);
        B(a, w, z, h * 0.36, w * 0.65);
        B(a, h * 0.36, z, w, w * 0.65);
      } else if (style === 7) {
        const c = (a + z) / 2;
        g.hx(m, c - w / 2, c + w / 2, w, h - w, -0.03, o, q());
        B(a, h * 0.5, z, h * 0.5);
        B(i % 2 ? c : a, h * 0.5, i % 2 ? z : c, h - w, w * 0.7);
      } else {
        B(a, h * 0.55, z, h * 0.55);
        B(a, h * 0.55, a + (z - a) * 0.5, h - w);
        B(z, h * 0.55, a + (z - a) * 0.5, h - w);
        B(a, h * 0.55, a + (z - a) * 0.5, w);
        B(z, h * 0.55, a + (z - a) * 0.5, w);
      }
    } else {
      B(a, b.sill, z, b.sill);
      if (style === 6 || style === 4) {
        B(a, w, z, b.sill, w * 0.55);
        B(a, b.sill, z, w, w * 0.55);
      } else if (style === 5) {
        const c = (a + z) / 2,
          v = (w + b.sill) / 2;
        for (const [p, s, x, y] of [
          [a, v, c, b.sill],
          [c, b.sill, z, v],
          [z, v, c, w],
          [c, w, a, v],
        ])
          B(p, s, x, y, w * 0.55);
      } else if (style === 1) {
        B(a, w, (a + z) / 2, b.sill, w * 0.6);
        B(z, w, (a + z) / 2, b.sill, w * 0.6);
      } else if (style === 3)
        for (let k = 1; k < 4; k++) {
          const x = lerp(a, z, k / 4);
          g.hx(m, x - 0.05, x + 0.05, w, b.sill, -0.03, o - 0.02, q());
        }
    }
    u = e;
  });
}
const flower = (g, m, u, v, o, r) => {
  const p = m.at(u, v, o),
    n = m.at(u, v, o + 1).map((x, i) => x - p[i]);
  n[1] = 0.7;
  const l = hyp(...n);
  g.leaf(
    p,
    0.13,
    n.map((x) => x / l),
    r.p(FLOWERS),
    K.cloth,
  );
};
export function win(g, m0, u, v, w, h, r, { kind = 'rect', cols = 2, frame, paint = null, box = false, lit = null, sh = kind === 'rect' ? 0 : 0.075 } = {}) {
  const glow = K.glow,
    m = sh ? { ...m0, at: (a, b, o) => m0.at(a, b, o > 0 ? o + sh : o) } : m0;
  const id = lit ?? r() * 0.98,
    o = 0.03,
    P = (a, b, c, d) => {
      g.quad(m.at(a, c, o), m.at(b, c, o), m.at(b, d, o), m.at(a, d, o), GLASS, glow, null, id);
    };
  const f = frame,
    t = 0.075;
  if (kind === 'rect') {
    P(u - w / 2, u + w / 2, v, v + h);
    for (const s of [-1, 1]) g.hx(m, u + (s * w) / 2 - t / 2, u + (s * w) / 2 + t / 2, v - 0.04, v + h + 0.04, -0.02, 0.1, f);
    g.hx(m, u - w / 2 - 0.1, u + w / 2 + 0.1, v + h, v + h + t * 1.3, -0.02, 0.13, f);
    g.hx(m, u - w / 2 - 0.12, u + w / 2 + 0.12, v - t * 1.3, v, -0.02, 0.17, f);
    for (let i = 1; i < cols; i++) {
      const x = u - w / 2 + (w * i) / cols,
        q = cols > 2 ? 0.045 : 0.022;
      g.hx(m, x - q, x + q, v, v + h, 0.02, 0.07, f);
    }
    const n = h > 1 ? 3 : 2;
    for (let i = 1; i < n; i++) g.hx(m, u - w / 2, u + w / 2, v + (h * i) / n - 0.018, v + (h * i) / n + 0.018, 0.02, 0.06, f);
  } else if (kind === 'arch') {
    const R = w / 2,
      s = v + h - R;
    P(u - R, u + R, v, s);
    const N = 8;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI,
        b = ((i + 1) / N) * Math.PI,
        q = (x) => m.at(u + Math.cos(x) * R, s + Math.sin(x) * R, o);
      g.quad(m.at(u, s, o), q(a), q((a + b) / 2), q(b), GLASS, glow, null, id);
    }
    g.arc(m, u, s, R, R + 0.16, 0, Math.PI, 7, -0.02, 0.11, () => vary(r, f, 0.15));
    for (const k of [-1, 1])
      for (let y = v; y < s - 0.05; y += 0.3)
        g.hx(m, u + k * (R + 0.08) - 0.08, u + k * (R + 0.08) + 0.08, y + 0.01, Math.min(s, y + 0.29), -0.02, 0.1 + r() * 0.02, vary(r, f, 0.15));
    g.hx(m, u - R - 0.2, u + R + 0.2, v - 0.12, v, -0.02, 0.18, vary(r, f, 0.1));
    g.hx(m, u - 0.025, u + 0.025, v, v + h, 0.02, 0.07, IRON);
    g.hx(m, u - R, u + R, s - 0.02, s + 0.02, 0.02, 0.06, IRON);
  } else if (kind === 'round') {
    const N = 12,
      R = w / 2;
    for (let i = 0; i < N; i += 1) {
      const a = (i / N) * TAU,
        b = ((i + 1) / N) * TAU,
        q = (x) => m.at(u + Math.cos(x) * R, v + Math.sin(x) * R, o);
      g.quad(m.at(u, v, o), q(a), q((a + b) / 2), q(b), GLASS, glow, null, id);
    }
    g.arc(m, u, v, R, R + 0.15, 0, TAU, 10, -0.02, 0.1, () => vary(r, f, 0.15));
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 4;
      g.beam(m, u - Math.cos(a) * R, v - Math.sin(a) * R, u + Math.cos(a) * R, v + Math.sin(a) * R, 0.045, 0.02, 0.06, f);
    }
  } else {
    g.quad(m.at(u - 0.09, v, 0.095), m.at(u + 0.09, v, 0.095), m.at(u + 0.09, v + h, 0.095), m.at(u - 0.09, v + h, 0.095), DARK, glow, null, id);
    for (const s of [-1, 1]) g.hx(m, u + s * 0.17 - 0.08, u + s * 0.17 + 0.08, v - 0.05, v + h + 0.05, -0.02, 0.13, vary(r, f, 0.12));
    g.hx(m, u - 0.28, u + 0.28, v + h, v + h + 0.16, -0.02, 0.14, vary(r, f, 0.12));
  }
  if (paint)
    for (const s of [-1, 1]) {
      const a = u + s * (w / 2 + 0.06),
        b = a + s * w * 0.48,
        c = vary(r, paint, 0.1);
      g.hx(m, Math.min(a, b), Math.max(a, b), v - 0.02, v + h + 0.02, 0.01, 0.065, c);
      for (const y of [0.2, 0.8])
        g.hx(m, Math.min(a, b) + 0.02, Math.max(a, b) - 0.02, v + h * y - 0.03, v + h * y + 0.03, 0.06, 0.085, [c[0] * 0.7, c[1] * 0.7, c[2] * 0.7]);
    }
  if (box) {
    g.hx(m, u - w / 2 - 0.05, u + w / 2 + 0.05, v - 0.28, v - 0.08, 0.08, 0.32, vary(r, PAL.wood[1], 0.1));
    for (let i = 0; i < 16; i++) {
      const a = u + r.r(-w / 2, w / 2),
        b = v - 0.06 + r() * 0.14;
      if (i % 2) g.puff(m.at(a, b - 0.04, 0.2), 0.09, 4, LEAF, 0.13);
      else flower(g, m, a, b + 0.03, 0.2 + r.r(-0.08, 0.12), r);
    }
  }
}
export function door(g, m0, u, r, { w = 1.05, h = 2.05, paint, frame, arch = true, stoneC = PAL.stone[0], porch = 0, roofC, v = 0, step = true } = {}) {
  const m = { ...m0, at: (a, b, o) => m0.at(a, b, o > 0 ? o + 0.075 : o) },
    n = 5,
    s = arch ? v + h - w / 2 : v + h;
  for (let i = 0; i < n; i++) {
    const a = u - w / 2 + (w * i) / n,
      b = a + w / n,
      x = (a + b) / 2 - u,
      t = arch ? s + Math.sqrt(Math.max(0.01, (w * w) / 4 - x * x)) : v + h;
    g.hx(m, a + 0.008, b - 0.008, v, t, -0.02, 0.035 + r() * 0.015, vary(r, paint, 0.16));
  }
  if (arch) {
    g.arc(m, u, s, w / 2, w / 2 + 0.24, 0, Math.PI, 9, -0.02, 0.13, () => vary(r, stoneC, 0.18));
    for (const k of [-1, 1])
      for (let y = v, i = 0; y < s - 0.05; y += 0.34, i++) {
        const e = i % 2 ? 0.2 : 0.3;
        g.brick(
          m,
          k < 0 ? u - w / 2 - e : u + w / 2,
          k < 0 ? u - w / 2 : u + w / 2 + e,
          y + 0.01,
          Math.min(s, y + 0.33),
          -0.02,
          0.13,
          vary(r, stoneC, 0.18),
        );
      }
  } else {
    for (const k of [-1, 1]) g.hx(m, u + k * (w / 2 + 0.06) - 0.08, u + k * (w / 2 + 0.06) + 0.08, v, v + h + 0.05, -0.02, 0.13, frame);
    g.hx(m, u - w / 2 - 0.25, u + w / 2 + 0.25, v + h, v + h + 0.2, -0.02, 0.15, frame);
  }
  for (const y of [0.35, h * 0.62]) g.hx(m, u - w / 2 + 0.03, u + w * 0.32, v + y, v + y + 0.07, 0.03, 0.065, IRON);
  g.hx(m, u + w * 0.3, u + w * 0.38, v + h * 0.46, v + h * 0.46 + 0.12, 0.03, 0.11, GOLD);
  for (let i = 0; i < (step ? 2 : 0); i++)
    g.brick(
      m,
      u - w / 2 - 0.25 + i * 0.12,
      u + w / 2 + 0.25 - i * 0.12,
      v - 0.5,
      v - 0.02 - (1 - i) * 0.16 + 0.02,
      -0.05,
      0.75 - i * 0.32,
      vary(r, stoneC, 0.12),
    );
  if (porch) {
    const y = v + h + 0.45;
    for (const k of [-1, 1]) {
      g.beam(m, u + k * (w / 2 + 0.3), y - 0.6, u + k * (w / 2 + 0.3), y + 0.02, 0.1, 0.0, 0.12, frame);
      const a = m.at(u + k * (w / 2 + 0.3), y - 0.55, 0.1),
        b = m.at(u + k * (w / 2 + 0.3), y - 0.02, 0.85);
      g.tube(a, b, 0.05, frame, 4);
    }
    const q = (x) => ({ at: (U, V, O) => m.at(U, y + 0.62 - V * 0.55 + O * 0.8, V * 0.83 + O * 0.5) }),
      M = q();
    tiles(g, { at: (U, V, O) => M.at(U, 1.15 - V, O) }, 1.15, () => [u - w / 2 - 0.5, u + w / 2 + 0.5], 'schindel', roofC || PAL.schindel[0], r);
  }
}
export function lantern(g, m, u, v, r) {
  const a = m.at(u, v + 0.35, 0),
    b = m.at(u, v + 0.35, 0.42),
    c = m.at(u, v + 0.02, 0.42);
  g.tube(a, b, 0.022, IRON, 4);
  const f = new Frame(c[0], c[1], c[2]);
  g.box(f, 0, 0, 0, 0.17, 0.24, 0.17, hex(0xffc868), K.glow);
  g.cyl(f, 0, 0.24, 0, 0.15, 0.01, 0.12, 4, IRON, 0, false);
  g.box(f, 0, -0.03, 0, 0.2, 0.04, 0.2, IRON);
  g.out.lamps.push([c[0], c[2], 3.6, c[1]]);
}
// Ziegelreihen auf einer geneigten Fläche
export function tiles(g, m, S, lim, kind, c, r, round = false) {
  const T = { ziegel: [0.36, 0.27, 0.05], schiefer: [0.34, 0.24, 0.028], stroh: [0.62, 0.17, 0.11], schindel: [0.42, 0.21, 0.045] }[kind],
    n = Math.max(1, Math.round(S / T[0])),
    h = S / n,
    th = T[2],
    deck = [c[0] * 0.45, c[1] * 0.42, c[2] * 0.4],
    st = kind === 'stroh';
  for (let i = 0; i < n; i++) {
    const v0 = i * h,
      v1 = v0 + h,
      [a0, b0] = lim(v0),
      [a1, b1] = lim(v1 - 0.001);
    const z = round ? 14 : Math.max(1, Math.ceil((b0 - a0) / 4));
    for (let k = 0; k < z; k++)
      g.hq(m, lerp(a0, b0, k / z), lerp(a0, b0, (k + 1) / z), lerp(a1, b1, k / z), lerp(a1, b1, (k + 1) / z), v0, v1, st ? -0.2 : -0.12, 0, deck);
    const L = b0 - a0,
      cnt = Math.max(round ? 5 : 1, Math.round(L / T[1])),
      off = i % 2 ? 0.5 : 0;
    const row = vary(r, c, 0.05);
    for (let j = -(off ? 1 : 0); j < cnt; j++) {
      let p = clamp((j + off) / cnt),
        q = clamp((j + 1 + off) / cnt);
      if (q - p < 0.02 / Math.max(L, 1)) continue;
      if (!st && r.is(0.006)) continue;
      const k = vary(r, row, st ? 0.2 : 0.24),
        j0 = st ? r() * 0.12 : r() * 0.03,
        l = th * (1 + r() * 0.7),
        gp = st ? -0.01 : 0.008;
      if (!st && r.is(0.08)) k.forEach((x, y) => (k[y] = x * [0.75, 0.86, 0.66][y]));
      g.hq(
        m,
        lerp(a0, b0, p) + gp,
        lerp(a0, b0, q) - gp,
        lerp(a1, b1, p) + gp,
        lerp(a1, b1, q) - gp,
        v0 - h * 0.18 - j0,
        v1,
        -0.01,
        l + 0.035,
        k,
        0,
        0.02,
        0,
        1,
      );
    }
  }
}
export function gableRoof(
  g,
  f,
  {
    L,
    D,
    y,
    p = 1.1,
    ov = 0.45,
    ox = 0.4,
    kind = 'ziegel',
    col,
    hip = 0,
    sag = 0,
    up = 0, // Dach etwas höher als die Mauerkrone
    mat = 'putz',
    pc,
    tc,
    seed = 1,
    winr = 1,
    style = 0,
    sides = [1, 1],
    ends = [1, 1],
    gw = true,
    add = [0, 0], // Verlängerung am Giebel (geschlossene Zeile)
    ext = [0, 0], // Dach läuft weiter in den Nachbarn hinein
    gable = 0, // 0 glatt, 1 Treppengiebel, 2 Freigespärre, 3 gekreuzte Windbretter, 4 Kranbalken
    clear = null,
  },
) {
  const r = rng(seed, 31),
    W = D + ov,
    H = p * W,
    S = hyp(W, H),
    fl = kind === 'stroh' ? 0.0 : 0.045 * H,
    ye = y + up - p * ov + 0.05 + fl * Math.sin((Math.PI * ov) / W),
    X = L / 2 + ox,
    sg = hyp(1, p),
    hp = Array.isArray(hip) ? hip : [hip, hip],
    pt0 = g.part,
    pt = (k) => (g.part = pt0 === 'roof' ? k : pt0);
  const prof = (t) => H * t - fl * Math.sin(Math.PI * t),
    sg2 = (x, t) => -sag * Math.max(0, Math.cos(((x / X) * Math.PI) / 2)) * Math.max(0, (t - (ov + 0.2) / W) / (1 - (ov + 0.2) / W)), // Traufe bleibt gerade
    E = hp.map((h) => (h === 1 ? W * 0.85 : W * 0.42)),
    th = hp.map((h) => (h === 1 ? 0 : h ? 0.58 : 2));
  const cut = (t, i) => (hp[i] && t > th[i] ? (E[i] * (t - th[i])) / (1 - th[i]) : 0),
    slope = (s, xa) => ({
      at: (u, v, o) => {
        const t = v / S,
          x = xa + u * s;
        return f.p(x, ye + prof(t) + sg2(x, t) + o / sg, s * (W * (1 - t) + (o * p) / sg));
      },
    });
  [1, -1].forEach((s, i) => {
    if (!sides[i]) return;
    const a = s > 0 ? 1 : 0;
    tiles(g, slope(s, -X * s), S, (v) => [cut(v / S, a), 2 * X - cut(v / S, 1 - a)], kind, col, r);
  });
  const edge = kind === 'stroh' ? mixc(col, tc, 0.35) : tc,
    step = gable === 1 && kind !== 'stroh';
  for (const e of [0, 1]) {
    const s = e ? -1 : 1,
      m = add[e] || ext[e],
      q = rng(seed, 33, e),
      xe = X + add[e];
    if (m) {
      // Verlängerung mit eigener Reihe, das vorhandene Dach bleibt, wie es ist
      const seg = (x0, x1, k) => {
        if (x1 - x0 < 0.03) return;
        pt(k);
        for (const z of [1, -1]) if (sides[z > 0 ? 0 : 1]) tiles(g, slope(z, s * z > 0 ? s * x0 : s * x1), S, () => [0, x1 - x0], kind, col, q);
        ridge(s * x0, s * x1, q);
        pt('roof');
      };
      seg(X, xe, 'roof');
      if (ext[e]) seg(xe, L / 2 + add[e] + ext[e], 'xtd' + e);
    }
    if (hp[e] === 1 || !ends[e]) continue;
    pt('end' + e);
    const N = 5,
      tm = Math.min(1, th[e]);
    if (!step || hp[e])
      for (const z of [1, -1]) {
        if (!sides[z > 0 ? 0 : 1]) continue;
        const M = slope(z, 0);
        for (let k = 0; k < N; k++)
          g.hx(
            M,
            s * z * xe - 0.06,
            s * z * xe + 0.06,
            (S * tm * k) / N,
            (S * tm * (k + 1)) / N,
            -0.24,
            kind === 'stroh' ? 0.16 : 0.1,
            vary(r, edge, 0.1),
          );
        if (gable === 3 && !hp[e]) g.hx(M, s * z * xe - 0.05, s * z * xe + 0.05, S - 0.1, S + 0.55, -0.16, 0.08, vary(q, edge, 0.1));
      }
    if (gable === 2 && !hp[e] && D > 1.6) {
      // Freigespärre vor dem Giebel
      const x = s * (xe - 0.08),
        v = H * 0.62,
        w = W * 0.33 - 0.2;
      g.box(f, x, ye + v - 0.08, 0, 0.13, 0.15, 2 * w, tc);
      g.box(f, x, ye + v - 0.5, 0, 0.13, H - v + 0.35, 0.13, tc);
      for (const z of [-1, 1]) g.tube(f.p(x, ye + v, z * w * 0.1), f.p(x, ye + H * 0.86, z * W * 0.13), 0.05, tc, 4);
    }
    pt('roof');
  }
  for (const e of [0, 1])
    if (hp[e]) {
      const s = e ? -1 : 1,
        m = {
          at: (u, v, o) => {
            const t = v / S,
              q = (t - th[e]) / (1 - th[e]),
              n = hyp(H * (1 - th[e]), E[e]);
            return f.p(
              s * (X - E[e] * q + (o * H * (1 - th[e])) / n),
              ye + prof(t) + sg2(X - E[e] * q, t) + (o * E[e]) / n,
              (u - W) * s * -1,
            );
          },
        },
        k0 = th[e] * S;
      tiles(
        g,
        { at: (u, v, o) => m.at(u, v + k0, o) },
        S - k0,
        (v) => [(W * (v + k0)) / S, 2 * W - (W * (v + k0)) / S],
        kind,
        col,
        r,
      );
    }
  // First
  function ridge(x0, x1, r) {
    if (x0 > x1) [x0, x1] = [x1, x0];
    const N = Math.max(x1 - x0 > 1 ? 3 : 1, Math.round((x1 - x0) / 0.34));
    for (let i = 0; i < N; i++) {
      const a = lerp(x0, x1, i / N),
        b = lerp(x0, x1, (i + 1) / N),
        ya = ye + H + sg2(a, 1),
        yb = ye + H + sg2(b, 1),
        k = vary(r, kind === 'stroh' ? mixc(col, [0.2, 0.13, 0.07], 0.3) : col, 0.2),
        w = kind === 'stroh' ? 0.3 : 0.17,
        d = kind === 'stroh' ? 0.16 : 0.09;
      g.hex8(
        [
          f.p(a, ya - w * 0.7, -w),
          f.p(b + 0.03, yb - w * 0.7, -w),
          f.p(b + 0.03, yb - w * 0.7, w),
          f.p(a, ya - w * 0.7, w),
          f.p(a, ya + d, -w * 0.4),
          f.p(b + 0.03, yb + d * 1.2, -w * 0.4),
          f.p(b + 0.03, yb + d * 1.2, w * 0.4),
          f.p(a, ya + d, w * 0.4),
        ],
        k,
      );
    }
  }
  ridge(-X + (hp[1] ? E[1] : 0), X - (hp[0] ? E[0] : 0), r);
  // Giebel
  if (gw)
    [1, -1].forEach((s, i) => {
      if (!ends[i] || hp[i] === 1) return;
      pt('end' + i);
      const xe = s * (L / 2 + add[i]),
        m = s > 0 ? wallMap(f, xe, D, xe, -D, y) : wallMap(f, xe, -D, xe, D, y),
        top = (ye + H * Math.min(1, th[i]) - y) * 0.985,
        gd = 0.1 + 0.045 * H * (kind === 'stroh' ? 0 : 1) + (mat === 'stein' ? 0.17 : 0) - up,
        hw = (v) => D * Math.max(0, 1 - (v + gd) / (p * D)),
        lim = (v) => [D - hw(v), D + hw(v)];
      const nr = m.at(D, 0, 1),
        n0 = m.at(D, 0, 0);
      g.nrm = [nr[0] - n0[0], nr[2] - n0[2]];
      if (mat === 'stein') stone(g, m, 2 * D, 0, top, [], pc, r, { lim });
      else if (mat === 'holz')
        boards(g, m, 2 * D, 0, top, [], pc, r, { lim: (u) => Math.min(top, Math.max(0, (1 - Math.abs(u - D) / D) * p * D - gd)) });
      else {
        const n = 6;
        for (let k = 0; k < n; k++) {
          const a = (top * k) / n,
            b = (top * (k + 1)) / n;
          g.hq(m, ...lim(a), ...lim(b), a, b, -0.2, 0, pc);
        }
        if (mat === 'fach') {
          const q = () => vary(r, tc, 0.15),
            h2 = Math.min(1.75, top * 0.5);
          if (top > 1.2) {
            g.hx(m, ...lim(h2), h2 - 0.08, h2 + 0.08, -0.03, 0.055, q());
            const w2 = hw(h2);
            for (const k of D > 2.2 ? [-0.55, 0, 0.55] : [0]) {
              if (k === 0 && winr) continue;
              const u = D + k * D;
              g.hx(m, u - 0.08, u + 0.08, 0, Math.min(h2, (1 - Math.abs(k)) * p * D), -0.03, 0.05, q());
            }
            if (style % 2) for (const k of [-1, 1]) g.beam(m, D + k * w2 * 0.92, h2 * 0.1, D + k * w2 * 0.35, h2, 0.13, -0.03, 0.045, q());
            if (style % 4 === 2) for (const k of [-1, 1]) g.beam(m, D + k * w2 * 0.3, h2, D + k * hw(top * 0.8), top * 0.8, 0.12, -0.03, 0.045, q());
            if (style === 5 || style === 6)
              for (const k of [-1, 1]) {
                g.beam(m, D + k * D * 0.3, 0.1, D + k * D * 0.62, h2 * 0.75, 0.12, -0.03, 0.045, q());
                g.beam(m, D + k * D * 0.62, 0.1, D + k * D * 0.3, h2 * 0.9, 0.12, -0.03, 0.04, q());
              }
            if (top > 2.4) g.hx(m, D - 0.08, D + 0.08, h2, top * 0.97, -0.03, 0.05, q());
          }
        }
      }
      if (step && !hp[i]) {
        // Treppengiebel: Mauer steigt in Stufen über das Dach
        const q = rng(seed, 34, i),
          c = mat === 'stein' ? pc : PAL.stone[2],
          n = Math.max(3, Math.round(D / 0.62)),
          w = D / n;
        for (const k of [-1, 1])
          for (let j = 0; j < n; j++) {
            const a = D + k * (D - j * w),
              b = a - k * w,
              t = (j + 1) * w * p + 0.32,
              v0 = Math.max(-0.25, j * w * p - 0.55),
              l = Math.min(a, b),
              h = Math.max(a, b);
            for (let v = v0; v < t - 0.02; v += 0.3)
              g.brick(m, l + 0.01, h - 0.01, v, Math.min(t, v + 0.29), -0.34, 0.09 + q() * 0.03, vary(q, c, 0.16));
            g.hx(m, l - 0.05, h + 0.05, t, t + 0.1, -0.39, 0.15, vary(q, mixc(c, PAL.plaster[3], 0.3), 0.1));
          }
        g.hx(m, D - 0.22, D + 0.22, D * p + 0.3, D * p + 0.75, -0.3, 0.1, vary(q, c, 0.12));
        g.hx(m, D - 0.28, D + 0.28, D * p + 0.75, D * p + 0.85, -0.35, 0.15, vary(q, mixc(c, PAL.plaster[3], 0.3), 0.1));
      }
      if (winr && top > 1.5 && (!clear || clear(m, D, 0.55, 0.8, 0.9))) {
        const w = 0.6,
          fr = mat === 'stein' ? PAL.stone[0] : tc;
        if (gable === 4 && top > 2.2 && i === (seed & 1)) {
          // Ladeluke mit Kranbalken
          door(g, m, D, rng(seed, 35), { w: 0.85, h: 1.25, paint: PAL.wood[1], frame: tc, arch: false, v: 0.25, step: false });
          const v = Math.min(top - 0.35, 2.35);
          g.beam({ at: (a, b, o) => m.at(D + o, b, a) }, -0.2, v, 0.95, v, 0.15, -0.075, 0.075, tc);
          g.tube(m.at(D, v, 0.82), m.at(D, v - 1.15, 0.82), 0.016, PAL.wood[2], 4);
          const b = m.at(D, v - 1.5, 0.82);
          g.sphere([b[0], b[1] + 0.18, b[2]], 0.2, 0.22, 0.2, PAL.stroh[3], 0, 7, 5);
        } else if (D > 1.4) {
          if (D > 2.5 && style % 3 === 1)
            for (const k of [-0.42, 0.42]) win(g, m, D + k, 0.55, w * 0.85, 0.8, r, { kind: mat === 'stein' ? 'arch' : 'rect', frame: fr });
          else win(g, m, D, 0.55, w, 0.75, r, { kind: mat === 'stein' ? 'arch' : 'rect', frame: fr });
        }
        if (top > 3.2 && hp[i] === 0) win(g, m, D, top * 0.62, 0.42, 0.42, r, { kind: 'round', frame: fr });
      }
      g.nrm = null;
    });
  g.part = pt0;
  return {
    ridge: ye + H,
    at: (x, z) => {
      const i = x > 0 ? 0 : 1;
      return (
        ye + prof(clamp(Math.min(1 - Math.abs(z) / W, hp[i] ? th[i] + ((1 - th[i]) * (X - Math.abs(x))) / E[i] : 1))) + sg2(x, 0.7)
      );
    },
    S,
    H,
    W,
    ye,
    X,
  };
}
// Vieleck statt Kreis: Faktor für den Radius beim Winkel a
export const eck = (a, n) => {
  if (!n) return 1;
  const s = TAU / n,
    b = (((a % s) + s) % s) - s / 2;
  return (Math.cos(s / 2) / Math.cos(b)) * 1.05;
};
export const polyMap = (f, r0, r1, H, y = 0, n = 0) => {
  const m = roundMap(f, r0, r1, H, y);
  if (!n) return m;
  return {
    ...m,
    at: (u, v, o) => {
      const a = u / r0,
        r = lerp(r0, r1, v / H) * eck(a, n) + o;
      return f.p(Math.sin(a) * r, y + v, Math.cos(a) * r);
    },
  };
};
// Haube aus gedrehtem Profil [Radius, Höhe] (Zwiebel, Glocke), mit Schindelreihen
export function dome(g, f, y, prof, col, r, n = 12) {
  for (let i = 0; i < prof.length - 1; i++) {
    const [r0, y0] = prof[i],
      [r1, y1] = prof[i + 1],
      row = vary(r, col, 0.06),
      off = i % 2 ? 0.5 : 0,
      q = (a, R, v) => f.p(Math.sin((a / n) * TAU) * R, y + v, Math.cos((a / n) * TAU) * R),
      c = f.p(0, y + (y0 + y1) / 2 - (r1 > r0 ? -0.3 : 0.3), 0);
    for (let j = 0; j < n; j++) g.quad(q(j + off, r0 + 0.03, y0), q(j + 1 + off, r0 + 0.03, y0), q(j + 1 + off, r1, y1), q(j + off, r1, y1), vary(r, row, 0.2), 0, c);
  }
  const [, t] = prof.at(-1);
  g.cyl(f, 0, y + t - 0.1, 0, 0.09, 0.04, 0.5, 6, IRON);
  g.sphere(f.p(0, y + t + 0.45, 0), 0.11, 0.11, 0.11, GOLD, 0, 6, 4);
}
// Wetterfahne mit Hahn
export function vane(g, f, x, y, z, r) {
  const a = r() * 6,
    q = f.sub(x, y, z, a);
  g.cyl(q, 0, -0.2, 0, 0.03, 0.02, 1.1, 5, IRON);
  g.box(q, 0, 0.5, 0, 0.75, 0.035, 0.035, IRON);
  g.box(q, 0.36, 0.43, 0, 0.14, 0.17, 0.02, GOLD);
  g.sphere(q.p(0, 1.02, 0), 0.17, 0.12, 0.03, GOLD, 0, 7, 5);
  g.sphere(q.p(0.15, 1.16, 0), 0.07, 0.08, 0.03, GOLD, 0, 6, 4);
  for (let i = 0; i < 3; i++) g.sphere(q.p(-0.17 - i * 0.03, 1.06 + i * 0.07, 0), 0.1, 0.05, 0.02, GOLD, 0, 5, 4);
}
export function coneRoof(g, f, y, R, H, kind, col, r, { fl = 0.12, flag = null, poly = 0 } = {}) {
  const S = hyp(R, H),
    m = {
      at: (u, v, o) => {
        const t = v / S,
          a = u * TAU,
          q = R * (1 - t) * (1 - fl * Math.sin(Math.PI * t)) * eck(a, poly) + (o * H) / S;
        return f.p(Math.sin(a) * q, y + H * t + (o * R) / S, Math.cos(a) * q);
      },
    };
  const n = Math.round(S / 0.38);
  const mm = { at: (u, v, o) => m.at(u / (TAU * R), v, o) };
  // je Reihe eigene Breite, damit die Ziegel zur Spitze hin nicht schrumpfen
  const h = S / n,
    deck = col.map((x) => x * 0.42);
  for (let i = 0; i < n; i++) {
    const t = i / n,
      c = TAU * R * (1 - t),
      k = Math.max(6, Math.round(c / 0.3)),
      row = vary(r, col, 0.05);
    const dn = poly ? poly * 2 : 14;
    for (let j = 0; j < dn; j++) g.hq(m, j / dn, (j + 1) / dn, j / dn, (j + 1) / dn, i * h, (i + 1) * h, -0.1, 0, deck, 0, 0, 0, 1);
    for (let j = 0; j < k; j++) {
      const a = (j + (i % 2) * 0.5) / k,
        b = a + 1 / k;
      g.hq(
        m,
        a + 0.02 / k,
        b - 0.02 / k,
        a + 0.02 / k,
        b - 0.02 / k,
        i * h - h * 0.18 - r() * 0.03,
        (i + 1) * h,
        -0.01,
        (kind === 'stroh' ? 0.13 : 0.075) + r() * 0.03,
        vary(r, row, 0.22),
        0,
        0.02,
        0,
        1,
      );
    }
  }
  g.cyl(f, 0, y + H - 0.12, 0, 0.11, 0.05, 0.45, 6, IRON);
  if (flag) banner(g, f, 0, y + H + 0.2, 0, flag);
  else g.sphere(f.p(0, y + H + 0.42, 0), 0.1, 0.1, 0.1, GOLD, 0, 6, 4);
}
// Fahne: feines Tuch, am Mast befestigt (Drehpunkt = Mast, dort bewegt es sich nicht). Form und Zeichen nach Farbe und Ort
const FL = hex(0xf1e6c8);
export function banner(g, f, x, y, z, c, h = 1.5, l = 1.15) {
  g.cyl(f, x, y, z, 0.035, 0.025, h, 5, PAL.wood[0]);
  const s = rng((f.x * 91) | 0, (f.z * 57) | 0, (y * 31) | 0),
    sh = s.p(['wimpel', 'schwalbe', 'schwalbe', 'platz', 'zunge']),
    em = s.i(6),
    c2 = s.is(0.55) ? FL : s.p([GOLD, s.p(PAL.paint)]),
    NX = 9,
    NY = 4,
    hh = Math.min(sh === 'wimpel' ? 0.62 : 0.78, h * 0.42),
    top = y + h - 0.08;
  // Umriss: obere und untere Kante je Spalte
  const lo = (t) => (sh === 'wimpel' ? lerp(0, 0.47, t) : sh === 'zunge' && t > 0.55 ? 0.5 - 0.5 * Math.sqrt(Math.max(0, 1 - ((t - 0.55) / 0.45) ** 2)) : 0),
    q = (i, j) => {
      const t = i / NX,
        v = lerp(lo(t), 1 - lo(t), j / NY),
        e = sh === 'schwalbe' ? Math.max(0, (t - 0.55) / 0.45) * 0.42 * (1 - Math.abs(v - 0.5) * 2) : 0;
      return f.p(x + 0.03 + l * (t - e), top - v * hh, z + 0.05 * Math.sin(t * 5) * t);
    };
  const col = (t, v) => {
    if (em === 0) return v < 0.5 ? c : c2;
    if (em === 1) return Math.abs(v - 0.5) < 0.17 || (t > 0.26 && t < 0.44) ? c2 : c;
    if (em === 2) return hyp((t - 0.4) * 1.5, v - 0.5) < 0.3 ? c2 : c;
    if (em === 3) return (t < 0.44) !== v < 0.5 ? c : c2;
    if (em === 4) return v < 0.26 || v > 0.74 ? c2 : c;
    return Math.abs(t * 1.3 - v) < 0.22 ? c2 : c;
  };
  for (let i = 0; i < NX; i++)
    for (let j = 0; j < NY; j++) {
      const a = f.p(x + 0.03, top - ((j + 0.5) / NY) * hh, z),
        k = col((i + 0.5) / NX, (j + 0.5) / NY);
      const Q = [q(i, j + 1), q(i + 1, j + 1), q(i + 1, j), q(i, j)],
        n0 = f.p(0, 0, 0),
        n1 = f.p(0, 0, 1);
      g.quad(...Q, k, K.cloth, a, 0.1, [n1[0] - n0[0], 0, n1[2] - n0[2]]);
    }
  g.sphere(f.p(x, y + h + 0.04, z), 0.06, 0.06, 0.06, GOLD, 0, 5, 4);
}
export function battle(g, m, L, v, r, c, { w = 0.62, h = 0.68, t = 0.38, gap = 0.5, out = 0.12, both = false, form = 0 } = {}) {
  const n = Math.max(2, Math.round(L / (w + gap))),
    s = L / n;
  stone(g, m, L, v - 0.32, v, [], c, r, { t: t, row: 0.32, len: 0.6, seg: m.round ? 0.9 : 9 });
  for (let i = 0; i < Math.ceil(L / 0.55); i++) {
    const u = ((i + 0.5) * L) / Math.ceil(L / 0.55);
    g.hx(m, u - 0.1, u + 0.1, v - 0.6, v - 0.3, -0.02, out + 0.06, vary(r, c, 0.15));
  }
  for (let k = 0, z = Math.ceil(L / (m.round ? 0.9 : 4)); k < z; k++)
    g.hx(m, (L * k) / z, (L * (k + 1)) / z, v, v + 0.3, -t + 0.1, out, vary(r, c, 0.08));
  for (let i = 0; i < n; i++) {
    const a = i * s + (s - w) / 2;
    g.brick(m, a, a + w, v + 0.3, v + 0.3 + h * 0.5, -t + 0.1, out, vary(r, c, 0.16));
    g.hx(m, a, a + w, v + 0.3, v + 0.3 + h, -t + 0.12, out - 0.02, vary(r, c, 0.16));
    merlon(g, m, a, w, v + 0.3 + h, -t + 0.12, out - 0.02, vary(r, c, 0.12), form);
  }
}
// Aufsatz einer Zinne: 0 Platte, 1 Spitze, 2 Schwalbenschwanz, 3 rund
export function merlon(g, m, a, w, v, o0, o1, c, form) {
  if (form === 1) g.hq(m, a - 0.04, a + w + 0.04, a + w * 0.42, a + w * 0.58, v, v + w * 0.55, o0 - 0.04, o1 + 0.04, c);
  else if (form === 2) {
    g.hq(m, a, a + w * 0.5, a - 0.03, a + w * 0.22, v, v + 0.34, o0, o1, c);
    g.hq(m, a + w * 0.5, a + w, a + w * 0.78, a + w + 0.03, v, v + 0.34, o0, o1, c);
  } else if (form === 3) {
    const R = w / 2;
    for (let i = 0; i < 5; i++) {
      const p = (k, o) => m.at(a + R - Math.cos((k / 5) * Math.PI) * R, v + Math.sin((k / 5) * Math.PI) * R * 0.75, o),
        b = (o) => m.at(a + R, v - 0.05, o);
      g.hex8([b(o0), p(i, o0), p(i + 1, o0), b(o0), b(o1), p(i, o1), p(i + 1, o1), b(o1)], c);
    }
  } else g.hq(m, a - 0.05, a + w + 0.05, a - 0.02, a + w + 0.02, v, v + 0.12, o0 - 0.05, o1 + 0.07, c);
}
export function chimney(g, f, x, y0, z, h, r, c) {
  const k = rng((x * 97) | 0, (h * 131) | 0).i(5);
  if (k === 1) {
    // schlank mit Dächlein
    for (let y = 0; y < h + 0.2; y += 0.27) g.box(f, x + r() * 0.02, y0 + y, z + r() * 0.02, 0.52, 0.26, 0.52, vary(r, c, 0.2));
    g.box(f, x, y0 + h + 0.2, z, 0.68, 0.09, 0.68, vary(r, PAL.stone[1], 0.1));
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      g.box(f, x + a * 0.22, y0 + h + 0.29, z + b * 0.22, 0.1, 0.24, 0.1, vary(r, c, 0.15));
    const q = f.sub(x, y0 + h + 0.53, z);
    g.cyl(q, 0, 0, 0, 0.55, 0.02, 0.36, 4, vary(r, PAL.ziegel[1], 0.12));
    g.out.smoke.push(f.p(x, y0 + h + 0.8, z));
    return;
  }
  if (k === 2) {
    // runder Feldsteinkamin
    for (let y = 0, i = 0; y < h; y += 0.24, i++)
      for (let j = 0; j < 7; j++) {
        const a = ((j + (i % 2) * 0.5) / 7) * TAU;
        g.box(f.sub(x + Math.sin(a) * 0.25, y0 + y, z + Math.cos(a) * 0.25, a), 0, 0, 0, 0.27, 0.23, 0.22, vary(r, PAL.stone[2], 0.2));
      }
    g.cyl(f, x, y0 + h, z, 0.44, 0.4, 0.12, 9, vary(r, PAL.stone[1], 0.1));
    g.cyl(f, x, y0 + h + 0.12, z, 0.2, 0.15, 0.4, 8, vary(r, PAL.ziegel[2], 0.15));
    g.out.smoke.push(f.p(x, y0 + h + 0.55, z));
    return;
  }
  if (k === 3) {
    // breiter Kamin mit drei Tonröhren und Absatz
    for (let y = 0; y < h; y += 0.26)
      for (const a of [-0.36, 0, 0.36]) g.box(f, x + a + r() * 0.02, y0 + y, z + r() * 0.02, 0.37, 0.25, 0.56, vary(r, c, 0.2));
    g.box(f, x, y0 + h * 0.62, z, 1.2, 0.1, 0.68, vary(r, c, 0.1));
    g.box(f, x, y0 + h, z, 1.24, 0.12, 0.72, vary(r, PAL.stone[1], 0.1));
    for (const s of [-0.36, 0, 0.36]) g.cyl(f, x + s, y0 + h + 0.12, z, 0.12, 0.09, 0.3 + 0.1 * r(), 7, vary(r, PAL.ziegel[0], 0.15));
    g.out.smoke.push(f.p(x, y0 + h + 0.5, z));
    return;
  }
  for (let y = 0; y < h; y += 0.26)
    for (const [a, b] of [
      [-0.17, -0.14],
      [0.17, -0.14],
      [-0.17, 0.14],
      [0.17, 0.14],
    ])
      g.box(f, x + a + r() * 0.02, y0 + y, z + b + r() * 0.02, 0.35, 0.25, 0.3, vary(r, c, 0.2));
  g.box(f, x, y0 + h, z, 0.86, 0.12, 0.78, vary(r, PAL.stone[1], 0.1));
  for (const s of [-0.16, 0.16]) g.cyl(f, x + s, y0 + h + 0.12, z, 0.13, 0.1, 0.35, 7, vary(r, PAL.ziegel[0], 0.15));
  g.out.smoke.push(f.p(x, y0 + h + 0.5, z));
}
export function ivy(g, m, L, h, r, bloom = false, avoid = []) {
  let u = r.r(0.3, L - 0.3),
    n = 16 + r.i(16);
  const c = r.is(0.3) ? hex(0x7d8a2e) : hex(0x3f6a24);
  for (let k = 0; k < 3; k++) {
    let a = u + r.r(-0.6, 0.6),
      v = 0;
    const top = h * r.r(0.45, 1);
    while (v < top) {
      v += 0.13;
      a += r.r(-0.16, 0.16);
      a = clamp(a, 0.1, L - 0.1);
      if (avoid.some((o) => Math.abs(o.u - a) < o.w / 2 + 0.12 && v > o.v - 0.1 && v < o.v + o.h + 0.1)) continue;
      const p = m.at(a, v, 0.08),
        q = m.at(a, v, 1.08),
        w = [q[0] - p[0], 0.35, q[2] - p[2]];
      const sp = 0.42 * (1 - (v / h) * 0.55);
      for (let i = 0; i < 5; i++) {
        const e = m.at(clamp(a + r.r(-sp, sp), 0.02, L - 0.02), v + r.r(-0.1, 0.1), 0.06 + r() * 0.13);
        g.leaf(e, r.r(0.15, 0.26), w, vary(r, c, 0.3));
      }
      if (bloom && r.is(0.5)) g.leaf(m.at(a + r.r(-sp, sp), v, 0.2), 0.15, w, r.p(FLOWERS), K.cloth);
    }
  }
}
