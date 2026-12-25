// Besondere Bauten: Kloster, Gasthof, Schmiede, Markthalle, Ruine, Steg.
// Jeder Bau würfelt zuerst seinen Grundriss, dann Dächer und Bögen, zuletzt den Kleinkram. Je Teil ein eigener Zufall.
import { G, Frame, wallMap, roundMap, rectSides, boxMap, K } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp, local, sample, noise } from './util.js';
import * as P from './parts.js';
import { mini, DECO } from './props.js';
import { WL } from './shade.js';
const { PAL, IRON, GOLD, LEAF } = P;
const RIPPLE = 5,
  SWING = 6,
  WINDDIR = 0.65,
  LINEN = hex(0xeee6d2),
  ROPE = hex(0xbfa878),
  BRONZE = hex(0xb07a34),
  CLOTHS = [hex(0xc23b2e), hex(0x2f6d8f), hex(0xd9a233), hex(0x55803a), hex(0x7a4a86), hex(0xe5dcc4)];
// ---------- Stoff und Schilder im Wind ----------
// wf(u,v) = 0 fest, 1 frei flatternd
export function cloth(g, at, nu, nv, col, anchor, wf, kind = RIPPLE) {
  const a = at(0, 0),
    b = at(1, 0),
    c = at(0, 1),
    x = [0, 1, 2].map((i) => b[i] - a[i]),
    y = [0, 1, 2].map((i) => c[i] - a[i]),
    n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]],
    l = hyp(...n) || 1,
    N = n.map((v) => v / l);
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const q = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ].map((e) => [e[0] / nu, e[1] / nv]),
        s = g.A.length;
      g.quad(...q.map((e) => at(...e)), col(i, j), K.cloth, null, 0, N);
      if (g.A.length > s) q.forEach((e, k) => g.A.splice(s + k * 4, 4, ...anchor, kind + 0.97 * clamp(wf(...e))));
    }
}
// Alles ab Ecke from schwingt um den Punkt h
function swing(g, from, h, len, s = 1) {
  const P = g.P,
    A = g.A;
  for (let i = from; i < P.length / 3; i++) A.splice(i * 4, 4, h[0], h[1], h[2], SWING + 0.97 * clamp(((h[1] - P[i * 3 + 1]) / len) * s));
}
export function flag(g, f, x, y, z, c, r, { h = 1.7, l = 1.2, w = 0.6, pole = true } = {}) {
  if (pole) {
    g.cyl(f, x, y, z, 0.035, 0.022, h, 5, PAL.wood[0]);
    g.sphere(f.p(x, y + h + 0.04, z), 0.06, 0.06, 0.06, GOLD, 0, 5, 4);
  }
  const p = f.p(x, y + h - 0.06, z),
    e = new Frame(p[0], p[1], p[2], WINDDIR + r.r(-0.25, 0.25)),
    s = r.i(4),
    c2 = r.p([GOLD, LINEN, c.map((v) => v * 0.45)]),
    pat = r.i(4),
    H = (u) => (s === 0 ? w * (1 - u * 0.93) : s === 1 ? w * (1 - u * 0.35) : w),
    N = 10;
  const at = (u, v) => {
    const b = s === 2 && u > 0.75 ? Math.max(0, 1 - Math.abs(v - 0.5) * 2) * (u - 0.75) * -l * 1.1 : 0;
    return e.p(0.02 + u * l + b, -(w - H(u)) / 2 - v * H(u) - u * u * 0.12, 0);
  };
  cloth(
    g,
    at,
    N,
    4,
    (i, j) =>
      pat === 0 ? (j % 4 < 2 ? c : c2) : pat === 1 ? (i === 3 || i === 2 || j === 1 || j === 2 ? c2 : c) : pat === 2 ? (i < 4 ? c2 : c) : i % 4 < 2 ? c : c2,
    p,
    (u) => u,
  );
}
// Wimpelkette zwischen zwei Punkten
export function bunting(g, a, b, r, cols = CLOTHS) {
  const L = hyp(b[0] - a[0], b[2] - a[2]),
    n = Math.max(3, Math.round(L / 0.42)),
    q = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(Math.PI * t) * L * 0.09, lerp(a[2], b[2], t)];
  for (let i = 0; i < n; i++) {
    const p = q(i / n),
      s = q((i + 1) / n);
    g.tube(p, s, 0.012, ROPE, 3);
    const c = r.p(cols),
      o = q((i + 0.5) / n);
    cloth(
      g,
      (u, v) => {
        const w = 0.42 * (1 - v * 0.96) * (0.5 - u);
        return [o[0] - ((b[0] - a[0]) / L) * w * 0.8, o[1] - v * 0.36, o[2] - ((b[2] - a[2]) / L) * w * 0.8];
      },
      2,
      3,
      () => c,
      o,
      (u, v) => v * 0.45,
    );
  }
}
// Wäscheleine
export function laundry(g, a, b, r) {
  const L = hyp(b[0] - a[0], b[2] - a[2]),
    q = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(Math.PI * t) * 0.16, lerp(a[2], b[2], t)];
  for (let i = 0; i < 6; i++) g.tube(q(i / 6), q((i + 1) / 6), 0.012, ROPE, 3);
  let t = 0.06;
  while (t < 0.9) {
    const w = r.r(0.4, 1.0) / L,
      h = r.r(0.45, 0.95),
      c = vary(r, r.is(0.6) ? LINEN : r.p(CLOTHS), 0.08),
      k = r.i(3),
      t1 = Math.min(0.95, t + w),
      t0 = t;
    const A = q((t0 + t1) / 2);
    cloth(
      g,
      (u, v) => {
        const m = k === 1 ? 1 - 0.35 * Math.sin(Math.PI * Math.min(1, v * 1.6)) : 1,
          e = q(lerp((t0 + t1) / 2, u < 0.5 ? t0 : t1, Math.abs(u - 0.5) * 2 * m));
        return [e[0], e[1] - v * h * (k === 2 && Math.abs(u - 0.5) < 0.01 ? 0.45 : 1), e[2]];
      },
      6,
      5,
      () => c,
      A,
      (u, v) => v * 0.8,
    );
    t = t1 + r.r(0.03, 0.12);
  }
}
// ---------- Steine ----------
// Reihen aus Steinen. ops: [{u, half(v)}], keep(u,v) = steht hier noch Mauer?
export function courses(g, m, L, v0, v1, c, r, { ops = [], keep = null, t = 0.34, row = 0.27, len = 0.5, both = true, step = 3 } = {}) {
  const n = Math.max(1, Math.round((v1 - v0) / row)),
    rh = (v1 - v0) / n,
    mo = [c[0] * 0.55, c[1] * 0.53, c[2] * 0.5];
  for (let i = 0; i < n; i++) {
    const a = v0 + i * rh,
      b = a + rh,
      mid = (a + b) / 2;
    let l = [[0, L]];
    for (const o of ops) {
      const w = o.half(mid);
      if (w <= 0) continue;
      l = l
        .flatMap(([p, q]) =>
          o.u + w <= p || o.u - w >= q
            ? [[p, q]]
            : [
                [p, o.u - w],
                [o.u + w, q],
              ],
        )
        .filter((x) => x[1] - x[0] > 0.03);
    }
    for (const [p, q] of l) {
      let u = p,
        run = null;
      const flush = (e) => {
        if (run === null) return;
        for (let k = 0, z = Math.max(1, Math.ceil((e - run) / step)); k < z; k++)
          g.hx(m, lerp(run, e, k / z), lerp(run, e, (k + 1) / z), a, b, -t, both ? 0 : -0.02, mo);
        run = null;
      };
      while (u < q - 0.02) {
        let e = u + len * r.r(0.55, 1.5);
        if (q - e < len * 0.45) e = q;
        const k = vary(r, c, 0.22),
          d = 0.035 + r() * 0.055;
        if (r.is(0.07)) k.forEach((x, j) => (k[j] *= [1.15, 0.98, 0.8][j]));
        if (!keep || keep((u + e) / 2, b)) {
          run ??= u;
          both
            ? g.hq(m, u + 0.012, e - 0.012, u + 0.012, e - 0.012, a + 0.012, b - 0.008, -t - d, d, k, 0, d, 0.02)
            : g.brick(m, u + 0.012, e - 0.012, a + 0.012, b - 0.01, -0.03, d, k);
        } else flush(u);
        u = e;
      }
      flush(q);
    }
  }
}
// Bogenform: e > 0 macht ihn spitz, c > 0 flach
export function mkArch(w, e = 0, c = 0) {
  const a = w / 2 + e,
    r = hyp(a, c),
    rise = Math.sqrt(r * r - e * e) - c;
  return {
    w,
    rise,
    half: (v) => (v <= 0 ? w / 2 : v >= rise ? 0 : Math.max(0, Math.sqrt(Math.max(0, r * r - (v + c) ** 2)) - e)),
    ring(g, m, u, v, th, o0, o1, col, keep = null) {
      const a0 = Math.atan2(c, a),
        a1 = Math.atan2(rise + c, e || 0.0001),
        n = Math.max(3, Math.round(((a1 - a0) * r) / 0.24));
      for (const s of [1, -1])
        for (let i = 0; i < n; i++) {
          let x = lerp(a0, a1, i / n),
            y = lerp(a0, a1, (i + 1) / n);
          const z = (x + y) / 2;
          if (keep && !keep(u + s * (Math.cos(z) * r - e), v + Math.sin(z) * r - c + 0.1)) continue;
          if (s < 0) [x, y] = [Math.PI - y, Math.PI - x];
          g.arc(m, u - s * e, v - c, r, r + th, x, y, 1, o0, o1, col);
        }
      if (e && (!keep || keep(u, v + rise + 0.1)))
        g.hq(m, u - 0.09, u + 0.09, u - 0.15, u + 0.15, v + rise - 0.03, v + rise + th + 0.08, o0, o1 + 0.03, col());
    },
  };
}
// Fenster mit Bogen in beliebiger Form
function lancet(g, m, u, v, w, h, e, r, lt, { mull = 1 } = {}) {
  const A = mkArch(w, e),
    s = v + h - A.rise,
    o = 0.1,
    id = r() * 0.98,
    pts = [];
  for (let i = 0; i <= 6; i++) pts.push([A.half((A.rise * i) / 6), s + (A.rise * i) / 6]);
  const GL = P.GLASS;
  g.quad(m.at(u - w / 2, v, o), m.at(u + w / 2, v, o), m.at(u + w / 2, s, o), m.at(u - w / 2, s, o), GL, K.glow, null, id);
  for (let i = 0; i < 6; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    g.quad(m.at(u - a[0], a[1], o), m.at(u + a[0], a[1], o), m.at(u + b[0], b[1], o), m.at(u - b[0], b[1], o), GL, K.glow, null, id);
  }
  const c = () => vary(r, lt, 0.12);
  A.ring(g, m, u, s, 0.17, -0.02, 0.19, c);
  for (const k of [-1, 1])
    for (let y = v; y < s - 0.05; y += 0.32)
      g.hx(
        m,
        u + k * (w / 2 + 0.085) - 0.085,
        u + k * (w / 2 + 0.085) + 0.085,
        y + 0.01,
        Math.min(s, y + 0.31),
        -0.02,
        0.18 + r() * 0.02,
        c(),
      );
  g.hx(m, u - w / 2 - 0.22, u + w / 2 + 0.22, v - 0.13, v, -0.02, 0.27, c());
  for (let i = 1; i <= mull; i++) {
    const x = u - w / 2 + (w * i) / (mull + 1);
    g.hx(m, x - 0.03, x + 0.03, v, s + A.rise * (mull === 1 ? 0.95 : 0.7), 0.08, 0.15, lt);
  }
  for (let y = v + 0.55; y < s; y += 0.55) g.hx(m, u - w / 2, u + w / 2, y - 0.015, y + 0.015, 0.09, 0.13, IRON);
}
// Bogengang. style: rund, doppel, pfeiler, wechsel
function arcade(
  g,
  m,
  L,
  { bay, e = 0, c = 0, fill = 0.74, top, par = 0.65, style = 'rund', gates = [], col, lt, r, t = 0.32, row = 0.24, skip = [] },
) {
  const n = Math.max(1, Math.round(L / bay)),
    bw = L / n,
    A = mkArch(bw * fill, e * bw, c * bw),
    sp = top - 0.34 - A.rise,
    k = () => vary(r, lt, 0.14),
    pw = bw * (1 - fill);
  const ops = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) * bw;
    ops.push({ u, half: (v) => A.half(v - sp) });
    A.ring(g, m, u, sp, 0.16, -t - 0.05, 0.07, k);
    if (par && !gates.includes(i)) {
      courses(g, { ...m, at: (x, v, o) => m.at(u - bw / 2 + x, v, o) }, bw, 0, par, col, r, { t: t - 0.04, row: 0.3, len: 0.45 });
      g.hx(m, u - bw / 2, u + bw / 2, par, par + 0.09, -t - 0.07, 0.09, k());
    }
  }
  courses(g, m, L, sp, top, col, r, { ops, t, row, len: 0.42 });
  g.hx(m, 0, L, top, top + 0.1, -t - 0.05, 0.08, k());
  for (let i = 0; i <= n; i++) {
    if (skip.includes(i)) continue;
    const u = clamp(i * bw, 0.12, L - 0.12),
      y0 = par ? par + 0.09 : 0,
      s = style === 'wechsel' ? (i % 2 ? 'rund' : 'pfeiler') : style,
      p = m.at(u, 0, -t / 2),
      p1 = m.at(u, 0, 1),
      f = new Frame(p[0], p[1], p[2], Math.atan2(p1[0] - p[0], p1[2] - p[2])),
      w = clamp(pw * 0.36, 0.09, 0.2);
    if (par && (gates.includes(i) || gates.includes(i - 1))) g.box(f, 0, 0, 0, w * 2.6, y0, t + 0.12, k());
    if (s === 'pfeiler') {
      const N = Math.max(2, Math.round((sp - y0) / 0.4));
      for (let j = 0; j < N; j++)
        g.box(f, 0, y0 + ((sp - y0) * j) / N, 0, pw * 0.82 + r() * 0.03, (sp - y0) / N - 0.012, t + r() * 0.03, k());
    } else {
      g.box(f, 0, y0, 0, w * 2.5, 0.1, s === 'doppel' ? t + 0.06 : w * 2.5, k());
      g.box(f, 0, sp - 0.2, 0, pw + 0.04, 0.2, t + 0.1, k());
      for (const z of s === 'doppel' ? [-t * 0.27, t * 0.27] : [0]) {
        const R = s === 'doppel' ? w * 0.68 : w;
        g.cyl(f, 0, y0 + 0.1, z, R, R * 0.88, sp - y0 - 0.38, 8, k(), 0, false);
        g.cyl(f, 0, sp - 0.3, z, R * 0.9, R * 1.6, 0.12, 8, k(), 0, false);
      }
    }
  }
  return { n, bw, sp };
}
export function rough(g, x, y, z, s, c, r, fl = 0.7) {
  const f = new Frame(x, y, z, r() * TAU),
    j = () => r.r(0.36, 0.56) * s,
    p = [];
  for (const h of [-0.3, 1])
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      p.push(f.p(a * j() * (h > 0 ? 0.85 : 1), h * s * fl * r.r(0.75, 1), b * j() * (h > 0 ? 0.85 : 1)));
  g.hex8(p, vary(r, c, 0.2));
}
// Pflaster: Platten mit unregelmäßigen Breiten
export function paving(g, f, x0, x1, z0, z1, y, c, r, s = 0.6, base = true) {
  if (x1 - x0 < 0.1 || z1 - z0 < 0.1) return;
  const up = [0, 1, 0];
  if (base)
    g.quad(
      f.p(x0, y - 0.03, z0),
      f.p(x1, y - 0.03, z0),
      f.p(x1, y - 0.03, z1),
      f.p(x0, y - 0.03, z1),
      c.map((v) => v * 0.45),
      0,
      null,
      null,
      up,
    );
  const n = Math.max(1, Math.round((z1 - z0) / s)),
    h = (z1 - z0) / n;
  for (let i = 0; i < n; i++) {
    let x = x0;
    while (x < x1 - 0.05) {
      let e = x + s * r.r(0.7, 1.7);
      if (x1 - e < s * 0.5) e = x1;
      const a = z0 + i * h,
        q = () => r() * 0.05 + 0.02,
        d = r() * 0.02,
        c1 = vary(r, c, 0.16);
      g.quad(f.p(x + q(), y + d, a + q()), f.p(e - q(), y + d, a + q()), f.p(e - q(), y + d, a + h - q()), f.p(x + q(), y + d, a + h - q()), c1, 0, null, null, up);
      x = e;
    }
  }
}
function base(g, f, w, d, ymin, y0, c, r) {
  for (const m of rectSides(f, w / 2, d / 2, 0))
    P.stone(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.08) }, m.L, -(y0 - ymin) - 0.5, 0.05, [], c, r, { t: 0.4, row: 0.4, len: 1 });
  g.box(
    f,
    0,
    -0.12,
    0,
    w + 0.1,
    0.13,
    d + 0.1,
    c.map((v) => v * 0.6),
  );
}
// ---------- Dach ----------
const sf = (f, k) => ({ x: f.x, y: f.y, z: f.z, r: f.r, p: (x, y, z) => f.p(x * k, y * k, z * k) });
export function roof(g, f, o, k = 1) {
  const s = { ov: 0.45, ox: 0.4, sag: 0, ...o };
  for (const n of ['L', 'D', 'y', 'ov', 'ox', 'sag']) s[n] /= k;
  const q = P.gableRoof(g, k === 1 ? f : sf(f, k), s);
  // re: halbe Länge des Firsts, Walme ziehen ihn ein
  return { re: Math.max(0, (s.L / 2 - (s.hip === 1 ? 0.85 : s.hip ? 0.42 : 0) * (s.D + s.ov)) * k), ridge: q.ridge * k, H: q.H * k, at: (x, z) => q.at(x / k, z / k) * k };
}
const tiles = (g, m, S, lim, kind, c, r, k = 1) =>
  P.tiles(g, { at: (u, v, o) => m.at(u * k, v * k, o * k) }, S / k, (v) => lim(v * k).map((x) => x / k), kind, c, r);
// Pultdach an einer Wand. ma, mb: 1 = Kehle, -1 = Grat, 0 = gerade
export function lean(g, m, u0, u1, y1, y0, run, st, r, { ma = 0, mb = 0, k = 1, kind = st.rk, col = st.rc } = {}) {
  const rise = y1 - y0,
    sl = hyp(run, rise),
    M = { at: (u, v, o) => m.at(u, y0 + (rise * v) / sl + (o * run) / sl, run * (1 - v / sl) + (o * rise) / sl) },
    lim = (v) => [u0 + ma * run * (1 - v / sl), u1 - mb * run * (1 - v / sl)];
  tiles(g, M, sl, lim, kind, col, r, k);
  for (const [e, u] of [
    [ma, u0],
    [mb, u1],
  ])
    if (!e) g.hx(M, u - 0.05, u + 0.05, 0, sl, -0.2, 0.09, vary(r, st.tc, 0.1));
}
// Zeltdach auf quadratischem Grund
export function pyramid(g, f, W, y, h, st, r, k = 1, curve = 0.16) {
  const sl = hyp(W, h);
  for (let s = 0; s < 4; s++) {
    const e = f.sub(0, 0, 0, (s * Math.PI) / 2);
    tiles(
      g,
      {
        at: (u, v, o) => {
          const t = v / sl,
            q = 1 - curve * Math.sin(Math.PI * t);
          return e.p((u - W) * q, y + h * t + (o * W) / sl, W * (1 - t) * q + (o * h) / sl);
        },
      },
      sl,
      (v) => [(W * v) / sl, 2 * W - (W * v) / sl],
      st.rk === 'stroh' ? 'schindel' : st.rk,
      st.rk === 'stroh' ? PAL.schindel[1] : st.rc,
      r,
      k,
    );
  }
}
function finial(g, f, x, y, z, r, st) {
  g.cyl(f, x, y - 0.15, z, 0.07, 0.03, 0.6, 5, IRON);
  const k = r.i(3);
  if (k === 0) {
    g.box(f, x, y + 0.3, z, 0.06, 0.7, 0.06, GOLD);
    g.box(f, x, y + 0.68, z, 0.4, 0.06, 0.06, GOLD);
  } else if (k === 1) {
    // Wetterhahn
    const e = new Frame(...f.p(x, y + 0.45, z), WINDDIR),
      m = boxMap(e);
    g.beam(m, -0.45, 0.05, 0.45, 0.05, 0.03, -0.015, 0.015, IRON);
    g.sphere(e.p(0.02, 0.3, 0), 0.2, 0.13, 0.05, GOLD, 0, 7, 4);
    g.beam(m, 0.12, 0.3, 0.24, 0.52, 0.1, -0.03, 0.03, GOLD);
    g.sphere(e.p(0.25, 0.54, 0), 0.07, 0.07, 0.04, hex(0xc23b2e), 0, 5, 4);
    for (const a of [0.42, 0.56, 0.68]) g.beam(m, -0.1, 0.3, -0.38, a, 0.07, -0.025, 0.025, GOLD);
  } else flag(g, f, x, y + 0.2, z, st.pt, r, { h: 1.1, l: 0.95, w: 0.45 });
}
function dormer(g, F, RF, x, sg, D, st, r, ctx) {
  const f = F.sub(0, 0, 0, sg > 0 ? 0 : Math.PI),
    z = D * 0.72,
    w = r.r(0.52, 0.7),
    h = r.r(0.85, 1.1),
    yb = RF.at(x * sg, z) - 0.05;
  if (ctx.hit(...f.p(x, yb + 1, z + 0.4))) return;
  const m = wallMap(f, x - w, z, x + w, z, yb);
  P.plaster(g, m, 2 * w, -0.3, h, [], st.pc, r, 9, 0.9);
  P.win(g, m, w, 0.2, 0.66, 0.6, r, { frame: st.tc });
  g.hx(m, -0.05, 0.09, -0.2, h, -0.4, 0.06, st.tc);
  g.hx(m, 2 * w - 0.09, 2 * w + 0.05, -0.2, h, -0.4, 0.06, st.tc);
  roof(g, f.sub(x, 0, z - 0.62, Math.PI / 2), {
    L: 1.3,
    D: w,
    y: yb + h,
    p: r.r(0.8, 1.3),
    ov: 0.2,
    ox: 0.22,
    kind: st.rk,
    col: st.rc,
    mat: 'putz',
    pc: st.pc,
    tc: st.tc,
    seed: r.i(1e6),
    winr: 0,
    ends: [0, 1],
  });
}
// Schließt die Lücke zwischen Giebelwand und Dach
function gableFill(g, F, RF, x, hd, y, c) {
  const s = Math.sign(x),
    N = 6,
    k = c.map((v) => v * 0.8);
  for (const e of [-1, 1])
    for (let i = 0; i < N; i++) {
      const a = (e * hd * i) / N,
        b = (e * hd * (i + 1)) / N,
        ya = Math.max(y, RF.at(x, a) - 0.2),
        yb = Math.max(y, RF.at(x, b) - 0.2),
        p = [];
      for (const o of [-0.26, -0.03]) p.push(F.p(x + s * o, y, a), F.p(x + s * o, y, b), F.p(x + s * o, yb, b), F.p(x + s * o, ya, a));
      g.hex8(p, k);
    }
}
// ---------- Flügel eines Hauses ----------
// F: Mitte des Grundrisses. Seiten wie rectSides: 0 vorn (+z), 1 rechts (+x), 2 hinten, 3 links
export function wing(g, F, o) {
  const {
      L,
      D,
      n = 1,
      fh = 2.55,
      st,
      R,
      ctx,
      k = 1,
      mats,
      walls = [1, 1, 1, 1],
      ops = [],
      avoid = [],
      jet = 0,
      y: yb = 0,
      ext = [0, 0],
      bay = 1.7,
      dens = 0.62,
    } = o,
    row = 0.27 * lerp(1, 1.5, clamp((k - 1) * 2)),
    len = 0.5 * lerp(1, 1.85, clamp((k - 1) * 2));
  let hw = L / 2,
    hd = D / 2,
    y = yb;
  const occ = [[], [], [], []];
  for (let i = 0; i < n; i++) {
    const m0 = mats[Math.min(i, mats.length - 1)],
      h = i ? fh : (o.fh0 ?? fh),
      S = rectSides(F, hw, hd, y);
    S.forEach((m, s) => {
      if (!walls[s]) return;
      const q = R(20, i, s),
        op = i ? [] : ops.filter((a) => a.s === s).map((a) => ({ u: a.u, v: -0.3, w: a.w, h: a.h + 0.3, arch: true }));
      if (m0 === 'stein') P.stone(g, m, m.L, 0, h, op, st.sc, q, { row, len });
      else if (m0 === 'holz') P.boards(g, m, m.L, 0, h, op, st.wc, q);
      else {
        P.plaster(g, m, m.L, 0, h, op, st.pc, q);
        if (!i && m0 === 'putz') P.stone(g, { ...m, at: (u, v, x) => m.at(u, v, x + 0.03) }, m.L, 0, 0.5, op, st.sc, q, { row: 0.25, len });
      }
      const nb = Math.max(1, Math.round(m.L / bay)),
        w = m.L / nb,
        bays = [];
      for (let b = 0; b < nb; b++) {
        const u = (b + 0.5) * w,
          c = m.at(u, 1.3, 0.7),
          blank =
            !R(21, i ? 1 : 0, s, b).is(o.densf ? o.densf(s, i) : dens) ||
            ctx.hit(...c) ||
            avoid.some((a) => a.s === s && (a.k === undefined || a.k === i) && Math.abs(a.u - u) < a.w / 2 + 0.55) ||
            op.some((a) => Math.abs(a.u - u) < a.w / 2 + 0.6);
        bays.push({ w, u, blank, sill: 0.92 });
      }
      if (m0 === 'fach') P.timber(g, m, m.L, h, bays, st.tc, R(23, i ? 1 : 0, s), st.bs);
      if (m0 === 'holz') for (const u of [0, m.L]) g.hx(m, u - 0.11, u + 0.11, 0, h, -0.05, 0.1, st.tc);
      if (m0 === 'putz' && i === n - 1) g.hx(m, -0.05, m.L + 0.05, h - 0.52, h - 0.38, -0.05, 0.08, vary(q, st.lt, 0.1));
      if (m0 === 'stein' || (m0 === 'putz' && st.quoin))
        for (const u of [0, m.L])
          for (let v = 0, j = 0, e = i === n - 1 ? h - 0.24 : h; v < e - 0.1; v += 0.42, j++) {
            const a = j % 2 ? 0.45 : 0.28,
              b = j % 2 ? 0.28 : 0.45;
            g.brick(m, u ? u - a : -0.1, u ? u + 0.1 : b, v + 0.01, Math.min(e, v + 0.41), -0.05, 0.11, vary(q, st.lt, 0.13));
          }
      for (const a of op) {
        const sp = a.v + a.h - a.w / 2;
        mkArch(a.w).ring(g, m, a.u, sp, 0.32, -0.3, 0.14, () => vary(q, st.lt, 0.16));
        for (const e of [-1, 1])
          for (let v = 0, j = 0; v < sp - 0.1; v += 0.4, j++) {
            const x = a.w / 2 + (j % 2 ? 0.3 : 0.42);
            g.brick(m, e < 0 ? a.u - x : a.u + a.w / 2, e < 0 ? a.u - a.w / 2 : a.u + x, v, Math.min(sp, v + 0.39), -0.3, 0.14, vary(q, st.lt, 0.16));
          }
      }
      for (const b of bays) {
        if (b.blank) continue;
        const t = R(22, i, s, b.u * 7);
        if (o.win) o.win(m, b.u, i, s, t, h);
        else if (m0 === 'stein')
          P.win(g, m, b.u, i ? 0.9 : 1.05, 0.7, t.r(0.95, 1.2), t, { sh: 0.075, kind: st.wk || (t.is(0.6) ? 'arch' : 'rect'), frame: st.lt });
        else
          P.win(g, m, b.u, i ? 0.92 : 1, w > 1.5 && t.is(0.35) ? 1.05 : 0.76, t.r(0.95, 1.15), t, {
            sh: 0,
            frame: st.tc,
            paint: st.shut ? st.pt : null,
            box: st.box && t.is(0.6),
          });
        occ[s].push({ u: b.u, v: y - yb + 0.9, w: 1.4, h: 1.2 });
      }
    });
    y += h;
    if (jet && i === 0 && n > 1) {
      hw += jet;
      hd += jet;
      for (const m of rectSides(F, hw, hd, y))
        for (let u = 0.25; u < m.L; u += 0.62) g.hx(m, u - 0.07, u + 0.07, -0.2, 0, -0.4, 0.02, vary(R(24), st.tc, 0.12));
    }
  }
  const ro = { p: 1.1, kind: st.rk, col: st.rc, hip: 0, ...o.roof },
    top = mats.at(-1),
    any = ext[0] || ext[1],
    RF = roof(
      g,
      F.sub((ext[0] - ext[1]) / 2, 0, 0),
      {
        L: 2 * hw + ext[0] + ext[1],
        D: hd,
        y,
        ends: [ext[0] ? 0 : 1, ext[1] ? 0 : 1],
        mat: top,
        pc: top === 'stein' ? st.sc : top === 'holz' ? st.wc : st.pc,
        tc: st.tc,
        seed: R(30).i(1e6),
        style: st.bs,
        ...ro,
        hip: any ? 0 : ro.hip,
      },
      k,
    );
  if (!ro.hip || any)
    [1, -1].forEach((e, i) => ext[i] || gableFill(g, F, RF, e * hw, hd, y, top === 'stein' ? st.sc : top === 'holz' ? st.wc : st.pc));
  return { S: rectSides(F, L / 2, D / 2, yb), y, RF, hw, hd, occ };
}
function style(it, R, { roofs, stone = 0.5 }) {
  const rk = it.roof || R(100).p(roofs),
    sc = PAL.stone[R(101).i(5)];
  return {
    rk,
    rc: it.rc ? PAL[rk][(it.rc - 1) % 5] : R(102).p(PAL[rk]),
    sc,
    lt: mixc(sc, PAL.plaster[3], 0.38),
    pc: it.wc ? PAL.plaster[(it.wc - 1) % 8] : R(103).p(PAL.plaster),
    tc: R(104).p(PAL.timber),
    wc: R(105).p(PAL.wood),
    pt: R(106).p(PAL.paint),
    bs: R(107).i(4),
    shut: R(108).is(0.5),
    box: R(109).is(0.55),
    quoin: R(110).is(0.6),
    stone: it.mat ? it.mat === 'stein' : R(111).is(stone),
  };
}
// Höchster Punkt unter dem Bau: Höfe dürfen nirgends im Boden stecken
function flat(it, ctx) {
  const f = new Frame(it.x, 0, it.z, it.rot || 0);
  let y = ctx.y0;
  for (let i = 0; i <= 6; i++)
    for (let j = 0; j <= 6; j++) {
      const p = f.p((i / 6 - 0.5) * it.w, 0, (j / 6 - 0.5) * it.d);
      y = Math.max(y, ctx.h(p[0], p[2]) + 0.02);
    }
  return y;
}
// Seite zum nächsten Weg
export function toPath(it, ctx) {
  let b = null;
  for (const p of ctx.paths)
    for (const q of p.pts) {
      const [x, z] = local(it, q.x, q.z),
        dx = Math.abs(x) - it.w / 2,
        dz = Math.abs(z) - it.d / 2,
        d = hyp(Math.max(0, dx), Math.max(0, dz));
      if (d < 7 && (!b || d < b.d - 0.01)) b = { d, x, z, s: dz > dx ? (z > 0 ? 0 : 2) : x > 0 ? 1 : 3 };
    }
  return b;
}
export const at = (m, u, o = 0.5, v = 0) => {
  const a = m.at(u, v, o),
    b = m.at(u, v, o + 1);
  return new Frame(a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2]));
};
// Kleinkram vor einer Wand
function clutter(g, ctx, m, r, list, { avoid = [], y0 = 0, n = 3, o = 0.55 } = {}) {
  for (let i = 0; i < n; i++) {
    const u = r.r(0.6, m.L - 0.6),
      k = r.p(list),
      p = m.at(u, 0, o);
    if (avoid.some((a) => Math.abs(a - u) < 1.3) || !ctx.free(p[0], p[2])) continue;
    const gy = ctx.h(p[0], p[2]);
    if (gy < WL + 0.2 || Math.abs(gy - y0) > 1.3) continue;
    avoid.push(u);
    const f = at(m, u, o),
      e = new Frame(f.x, gy, f.z, f.r);
    mini[k](g, e, r);
    if (r.is(0.5) && k !== 'bench' && k !== 'logs') mini[r.p(['barrel', 'crate', 'sack', 'pot'])](g, e.sub(0.66, 0, 0.06, r()), r);
  }
}
function bell(g, p, s) {
  const i = g.P.length / 3,
    f = new Frame(p[0], p[1], p[2]);
  g.cyl(f, 0, -0.62 * s, 0, 0.3 * s, 0.24 * s, 0.1 * s, 9, BRONZE, 0, false);
  g.cyl(f, 0, -0.53 * s, 0, 0.22 * s, 0.15 * s, 0.33 * s, 9, BRONZE, 0, false);
  g.cyl(f, 0, -0.21 * s, 0, 0.15 * s, 0.05 * s, 0.1 * s, 9, BRONZE);
  g.sphere(f.p(0, -0.64 * s, 0), 0.06 * s, 0.08 * s, 0.06 * s, IRON, 0, 5, 4);
  g.tube(f.p(0, -0.15 * s, 0), p, 0.03, IRON, 4);
  swing(g, i, p, 0.7 * s);
}
// Zeichen auf einem Schild, Mitte F, Blick +z
const EMBLEM = [
  (g, b) => {
    // Krug
    g.hx(b, -0.12, 0.1, -0.16, 0.12, -0.02, 0.02, GOLD);
    g.hx(b, -0.13, 0.11, 0.1, 0.17, -0.025, 0.025, hex(0xf5f0e0));
    g.arc(b, 0.12, -0.02, 0.06, 0.1, -1.5, 1.5, 4, -0.015, 0.015, GOLD);
  },
  (g, b) => g.arc(b, 0.03, 0, 0.1, 0.19, 0.7, 5.6, 9, -0.02, 0.02, GOLD),
  (g, b) => {
    // Sonne
    g.arc(b, 0, 0, 0.01, 0.1, 0, TAU, 8, -0.02, 0.02, GOLD);
    for (let i = 0; i < 8; i++) {
      const c = Math.cos(i * 0.785),
        s = Math.sin(i * 0.785);
      g.beam(b, c * 0.12, s * 0.12, c * 0.22, s * 0.22, 0.045, -0.02, 0.02, GOLD);
    }
  },
  (g, b) => {
    // Krone
    g.hx(b, -0.17, 0.17, -0.13, -0.05, -0.02, 0.02, GOLD);
    for (const x of [-0.14, 0, 0.14]) g.hq(b, x - 0.06, x + 0.06, x - 0.01, x + 0.01, -0.05, 0.14, -0.02, 0.02, GOLD);
  },
  (g, b, F) => {
    // Gans
    g.sphere(F.p(-0.03, -0.05, 0), 0.16, 0.1, 0.03, LINEN, 0, 7, 4);
    g.beam(b, 0.08, -0.03, 0.12, 0.15, 0.05, -0.02, 0.02, LINEN);
    g.beam(b, 0.12, 0.15, 0.21, 0.13, 0.05, -0.02, 0.02, hex(0xe08a2a));
  },
  (g, b) => {
    // Schlüssel
    g.arc(b, 0, 0.1, 0.05, 0.1, 0, TAU, 8, -0.02, 0.02, GOLD);
    g.hx(b, -0.025, 0.025, -0.2, 0.03, -0.02, 0.02, GOLD);
    g.hx(b, 0, 0.1, -0.2, -0.15, -0.02, 0.02, GOLD);
    g.hx(b, 0, 0.08, -0.1, -0.06, -0.02, 0.02, GOLD);
  },
  (g, b) => {
    // Hufeisen
    g.arc(b, 0, 0, 0.11, 0.18, -0.7, Math.PI + 0.7, 9, -0.02, 0.02, hex(0x9aa0a6));
  },
];
// Hängendes Schild, p = Aufhängung Mitte
function sign(g, p, rot, e, st, r) {
  const i = g.P.length / 3,
    F = new Frame(p[0], p[1] - 0.52, p[2], rot),
    b = boxMap(F),
    k = r.i(3),
    c = vary(r, r.is(0.5) ? st.wc : st.pt, 0.1);
  for (const x of [-0.2, 0.2]) g.tube(F.p(x, 0.25, 0), F.p(x, 0.52, 0), 0.012, IRON, 3);
  if (k === 0) {
    g.hx(b, -0.36, 0.36, -0.28, 0.28, -0.035, 0.035, c);
    g.hx(b, -0.4, 0.4, 0.26, 0.33, -0.05, 0.05, st.tc);
    g.hx(b, -0.4, 0.4, -0.33, -0.26, -0.05, 0.05, st.tc);
  } else if (k === 1) {
    g.arc(b, 0, 0, 0.01, 0.33, 0, TAU, 14, -0.035, 0.035, c);
    g.arc(b, 0, 0, 0.31, 0.37, 0, TAU, 14, -0.05, 0.05, IRON);
  } else {
    g.hq(b, -0.1, 0.1, -0.34, 0.34, -0.36, -0.05, -0.035, 0.035, c);
    g.hx(b, -0.34, 0.34, -0.05, 0.28, -0.035, 0.035, c);
    g.hx(b, -0.38, 0.38, 0.26, 0.32, -0.05, 0.05, st.tc);
  }
  for (const s of [0, Math.PI]) {
    const E = F.sub(0, 0, 0, s).sub(0, 0, 0.05);
    EMBLEM[e](g, boxMap(E), E);
  }
  swing(g, i, p, 0.9);
}
// ---------- Flügel rund um einen Hof ----------
// B[s] = {dep, rank, wall}. Liefert Lage und Dachverlängerung des Flügels s.
function lay(f, w, d, B, s) {
  const F = f.sub(0, 0, 0, (s * Math.PI) / 2),
    L = s % 2 ? d : w,
    H = (s % 2 ? w : d) / 2,
    b = B[s],
    nb = [B[(s + 1) % 4], B[(s + 3) % 4]],
    ext = [0, 0],
    e = [L / 2, L / 2];
  let ins = 0;
  nb.forEach((n, i) => {
    if (!n || n.wall || n.rank <= b.rank) return;
    e[i] = L / 2 - n.dep;
    ext[i] = n.dep / 2;
    ins = 0.42;
  });
  const D = b.dep - ins,
    x = (e[0] - e[1]) / 2,
    z = H - b.dep + D / 2;
  return { F: F.sub(x, 0, z), L: e[0] + e[1], D, ext, x };
}
// ---------- Kloster ----------
export const HERBS = [hex(0x6f8f4a), hex(0x4f7a34), hex(0x8fa36a), hex(0x7f9a86), hex(0x5d8a52), hex(0x9aa84a)];
export function herbBed(g, f, w, d, r, st, edge = r.i(3)) {
  // Rand: Bretter, Steine oder Flechtwerk
  g.box(f, 0, -0.05, 0, w - 0.1, 0.24, d - 0.1, hex(0x4a3423));
  if (edge === 1) {
    for (const m of rectSides(f, w / 2, d / 2, 0))
      for (let u = 0; u < m.L - 0.05; u += 0.28) g.brick(m, u + 0.01, Math.min(m.L, u + 0.27), -0.04, 0.22 + r() * 0.05, -0.14, 0.03, vary(r, st.lt, 0.18));
  } else {
    for (const m of rectSides(f, w / 2, d / 2, 0)) {
      g.hx(m, -0.02, m.L + 0.02, -0.04, 0.24, -0.06, 0.03, vary(r, PAL.wood[edge ? 1 : 0], 0.15));
      for (const u of [0.05, m.L - 0.05]) g.hx(m, u - 0.05, u + 0.05, -0.04, 0.32, -0.08, 0.05, vary(r, PAL.wood[1], 0.15));
    }
  }
  const along = w > d,
    L = along ? w : d,
    W = along ? d : w,
    n = Math.max(1, Math.round((L - 0.2) / 0.62)),
    e = along ? f : f.sub(0, 0, 0, Math.PI / 2);
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + 0.1 + ((i + 0.5) * (L - 0.2)) / n,
      k = r.i(5),
      c = r.p(HERBS);
    for (let z = -W / 2 + 0.28; z < W / 2 - 0.15; z += 0.42) {
      if (k < 2) g.puff(e.p(x, 0.32, z), 0.21, 13, c, 0.17);
      else if (k === 2) {
        g.puff(e.p(x, 0.26, z), 0.17, 7, c, 0.17);
        for (let j = 0; j < 5; j++) g.leaf(e.p(x + r.r(-0.15, 0.15), 0.42 + r() * 0.2, z + r.r(-0.15, 0.15)), 0.12, [0, 1, 0], hex(0x8a63c8), K.cloth);
      } else if (k === 3) {
        g.sphere(e.p(x, 0.3, z), 0.13, 0.12, 0.13, vary(r, hex(0x8fb068), 0.15), 0, 6, 4);
        for (let j = 0; j < 5; j++) g.leaf(e.p(x + Math.sin(j * 1.3) * 0.17, 0.27, z + Math.cos(j * 1.3) * 0.17), 0.26, [Math.sin(j * 1.3) * 0.4, 0.9, Math.cos(j * 1.3) * 0.4], vary(r, hex(0x7fa05a), 0.2), K.solid);
      } else {
        const fc = r.p(P.FLOWERS);
        g.puff(e.p(x, 0.25, z), 0.16, 6, c, 0.16);
        for (let j = 0; j < 4; j++) g.leaf(e.p(x + r.r(-0.15, 0.15), 0.4 + r() * 0.1, z + r.r(-0.15, 0.15)), 0.14, [0, 1, 0], fc, K.cloth);
      }
    }
  }
}
function lawn(g, f, x0, x1, z0, z1, y, r) {
  if (x1 - x0 < 0.2 || z1 - z0 < 0.2) return;
  y += 0.035;
  const c = hex(0x5f7d33);
  g.quad(f.p(x0, y, z0), f.p(x1, y, z0), f.p(x1, y, z1), f.p(x0, y, z1), c, 0, null, null, [0, 1, 0]);
  const n = Math.min(260, (x1 - x0) * (z1 - z0) * 7);
  for (let i = 0; i < n; i++) g.leaf(f.p(r.r(x0, x1), y + 0.04, r.r(z0, z1)), r.r(0.16, 0.28), [0, 1, 0], vary(r, c, 0.25), K.solid);
  for (let i = 0; i < n * 0.06; i++) g.leaf(f.p(r.r(x0, x1), y + 0.14, r.r(z0, z1)), 0.11, [0, 1, 0], r.p(P.FLOWERS), K.cloth);
}
export function courtTree(g, f, h, r) {
  const c = r.is(0.5) ? hex(0x5b8a30) : hex(0x6f9438),
    t = PAL.timber[3],
    q = [f.p(0, 0, 0), f.p(r.r(-0.15, 0.15), h * 0.42, r.r(-0.15, 0.15)), f.p(r.r(-0.3, 0.3), h * 0.68, r.r(-0.3, 0.3))];
  g.tube(q[0], q[1], 0.15, t, 6);
  g.tube(q[1], q[2], 0.1, t, 5);
  const bl = r.is(0.4) ? hex(0xf3c9d4) : r.is(0.5) ? hex(0xc8402e) : null;
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + r() * 0.5,
      p = f.p(Math.sin(a) * h * 0.21, h * r.r(0.6, 0.86), Math.cos(a) * h * 0.21);
    g.tube(q[1], p, 0.05, t, 4);
    g.puff(p, h * 0.22, 46, c, 0.34);
    if (bl) for (let j = 0; j < 7; j++) g.leaf([p[0] + r.r(-1, 1) * h * 0.2, p[1] + r.r(-1, 1) * h * 0.17, p[2] + r.r(-1, 1) * h * 0.2], 0.15, [0, 1, 0], bl, K.cloth);
  }
}
export function abbey(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 7, ...a),
    q = R(1),
    { w, d } = it,
    y0 = flat(it, ctx),
    f = new Frame(it.x, y0, it.z, it.rot || 0),
    st = style(it, R, { roofs: ['ziegel', 'ziegel', 'schiefer', 'schindel'], stone: 0.45 }),
    M = Math.min(w, d),
    k = clamp(Math.sqrt((w * d) / 85), 1, 1.7),
    h = clamp(it.h || 1, 1, 4),
    near = toPath(it, ctx),
    gs = near ? near.s : 0,
    wd = clamp(M * 0.1, 1.1, 1.6),
    W = (s) => (s % 2 ? d : w);
  st.wk = q.p(['arch', 'arch', 'rect', 'slit']);
  // Welche Seite trägt die Kapelle, was steht auf den anderen
  let cs = q.p([1, 2, 3, 1, 3]);
  cs = (gs + cs) % 4;
  if (W(cs) < W((cs + 1) % 4) * 0.72) cs = cs % 2 === gs % 2 ? (gs + 1) % 4 : (gs + 2) % 4;
  const B = [];
  for (let s = 0; s < 4; s++) {
    const t = R(2, s);
    if (s === cs) B[s] = { k: 'kapelle', dep: clamp(M * t.r(0.27, 0.34), 3, 5.4), rank: 10 };
    else {
      const hall = t.is(s === gs ? 0.5 : 0.68);
      B[s] = hall
        ? { k: 'haus', n: clamp(h - 1 + (t.is(0.55) ? 1 : 0), 1, 3), dep: clamp(M * t.r(0.19, 0.27), 2.3, 4.2), p: t.r(0.85, 1.35), rank: 0 }
        : { k: 'mauer', dep: 0.34, wall: 1, rank: 0 };
      if (hall) B[s].rank = B[s].n + B[s].dep * 0.05 + s * 0.001;
    }
  }
  for (const [a, b, L] of [
    [0, 2, d],
    [1, 3, w],
  ])
    for (let i = 0; i < 6 && B[a].dep + B[b].dep + 2 * wd + 2.7 > L; i++) {
      const x = [a, b].find((s) => B[s].k === 'haus');
      if (x !== undefined) B[x] = { k: 'mauer', dep: 0.34, wall: 1, rank: 0 };
      else for (const s of [a, b]) if (s === cs) B[s].dep = Math.max(2.6, B[s].dep * 0.88);
    }
  const X0 = -w / 2 + B[3].dep,
    X1 = w / 2 - B[1].dep,
    Z0 = -d / 2 + B[2].dep,
    Z1 = d / 2 - B[0].dep;
  base(g, f, w, d, ctx.ymin, y0, st.sc, R(3));
  paving(g, f, X0, X1, Z0, Z1, 0.09, mixc(st.lt, PAL.stone[2], 0.4), R(4), 0.62 * k);
  // Kapelle
  const nmax = Math.max(1, ...B.map((b) => b.n || 0)),
    CH = Math.max(4.3 + h * 0.7, 2.6 * nmax + 1.3),
    topW = 3.6,
    ae = q.p([0, 0, 0.12, 0.22, 0.35]),
    win = q.i(3),
    c = lay(f, w, d, B, cs),
    lt = () => vary(q, st.lt, 0.12);
  let ends = [1, 0].map((i) => ({ sg: i ? 1 : -1, free: !!B[(cs + (i ? 1 : 3)) % 4].wall }));
  if (q.is(0.5)) ends.reverse();
  const apse = ends.find((e) => e.free && c.D > 2.6 && q.is(0.8)),
    ar = apse ? c.D * 0.36 : 0,
    CF = c.F.sub(apse ? (-apse.sg * ar) / 1 / 2 : 0, 0, 0),
    CL = c.L - ar,
    front = apse ? -apse.sg : q.is(0.5) ? 1 : -1,
    fs = front > 0 ? 1 : 3,
    bl = q.p(['giebel', 'giebel', 'reiter', 'turm']),
    pitch = q.r(1.2, 1.7);
  const chap = wing(g, CF, {
    L: CL,
    D: c.D,
    n: 1,
    fh: CH,
    st,
    R: (...a) => R(10, ...a),
    ctx,
    k,
    mats: [st.stone || q.is(0.6) ? 'stein' : 'putz'],
    bay: q.r(1.9, 2.6),
    densf: (s) => (s % 2 ? 0 : 1),
    win: (m, u, i, s, t, H) => {
      if (s === 2) win ? P.win(g, m, u, H - 0.95, 0.72, 0, t, { kind: 'round', frame: st.lt }) : lancet(g, m, u, H - 1.35, 0.6, 1.0, ae * 0.6, t, st.lt, { mull: 0 });
      else if (win === 2) for (const e of [-0.42, 0.42]) lancet(g, m, u + e, 1.25, 0.52, H - 2, ae * 0.7, t, st.lt, { mull: 0 });
      else lancet(g, m, u, 1.2, win ? 0.7 : 0.95, H - 1.9, ae, t, st.lt, { mull: win ? 0 : 1 });
    },
    roof: { p: pitch, ov: 0.38, ox: 0.28, winr: 0 },
  });
  const nb = Math.max(2, Math.round(CL / 2.6));
  if (q.is(0.65))
    for (let i = 0; i <= nb; i++) {
      const m = chap.S[0],
        u = clamp((i * CL) / nb, 0.3, CL - 0.3);
      for (let j = 0; j < 3; j++)
        g.hq(m, u - 0.24, u + 0.24, u - 0.24, u + 0.24, j * CH * 0.28 - (j ? 0 : 0.6), (j + 1) * CH * 0.28, -0.02, 0.62 - j * 0.17, lt(), 0, 0.5 - j * 0.17);
    }
  if (apse) {
    const A = CF.sub((apse.sg * CL) / 2, 0, 0),
      m = roundMap(A, ar, ar, 1),
      H = CH * 0.78;
    P.stone(g, m, m.L, -(y0 - ctx.ymin) - 0.4, H, [], st.sc, R(11), { seg: 0.8, row: 0.36, len: 0.7 });
    for (const a of [-0.85, 0, 0.85]) lancet(g, m, (((apse.sg * Math.PI) / 2 + a + TAU) % TAU) * ar, 1.2, 0.45, H - 2, ae, R(12), st.lt, { mull: 0 });
    const zi = -c.D / 2,
      x0 = (apse.sg * CL) / 2,
      x1 = apse.sg * (CL / 2 + ar);
    courses(g, wallMap(CF, Math.max(x0, x1), zi + 0.3, Math.min(x0, x1), zi + 0.3, 0), ar, 0, 3.75, st.sc, R(12), { t: 0.3, row: 0.36, len: 0.7 });
    P.coneRoof(g, A, H, ar + 0.3, ar * 1.35, st.rk, st.rc, R(13), { fl: 0.06 });
  }
  // Giebelseite: Tür, Rosette, Glocken
  const gm = chap.S[fs],
    mid = gm.L / 2,
    seen = B[(cs + (front > 0 ? 1 : 3)) % 4].wall || !ctx.hit(...gm.at(mid, 1, 1));
  if (seen) {
    P.door(g, gm, mid, R(14), { w: 1.15, h: 2.35, paint: st.pt, stoneC: st.lt });
    P.win(g, gm, mid, CH - 1.15, clamp(c.D * 0.27, 0.8, 1.4), 0, R(15), { kind: 'round', frame: st.lt });
    P.lantern(g, gm, mid + 1.05, 1.7, q);
  }
  const RY = chap.RF.ridge;
  if (bl === 'giebel') {
    // Glockengiebel: Mauer über dem Dach mit ein bis drei Öffnungen
    const n = c.D > 3.6 ? 1 + q.i(3) : 1 + q.i(2),
      bw = 0.95,
      A = CF.sub(front * (CL / 2 - 0.02), RY - 0.75, 0, (front * Math.PI) / 2),
      Wd = n * bw + 0.5,
      ar1 = mkArch(0.6, ae * 0.5),
      m = wallMap(A, -Wd / 2, 0.2, Wd / 2, 0.2, 0),
      H = 2.15,
      ops = [];
    for (let i = 0; i < n; i++) {
      const u = Wd / 2 + (i - (n - 1) / 2) * bw;
      ops.push({ u, half: (v) => (v < 0.75 ? 0 : ar1.half(v - 1.45)) });
      ar1.ring(g, m, u, 1.45, 0.14, -0.5, 0.07, lt);
      bell(g, m.at(u, 1.5 + ar1.rise, -0.2), 0.62 + q() * 0.14);
    }
    courses(g, m, Wd, -0.9, H, st.sc, R(16), { ops, t: 0.4, row: 0.24, len: 0.42 });
    g.hx(m, -0.08, Wd + 0.08, H, H + 0.12, -0.52, 0.14, lt());
    if (q.is(0.6))
      roof(g, A.sub(0, H + 0.1, 0.0, 0), { L: Wd, D: 0.36, y: 0, p: 0.9, ov: 0.2, ox: 0.16, kind: st.rk === 'stroh' ? 'schindel' : st.rk, col: st.rc, mat: 'stein', pc: st.sc, tc: st.tc, seed: 4, winr: 0 });
    else for (let i = 0; i < 4; i++) g.hx(m, Wd / 2 - (Wd / 2) * (1 - i / 4), Wd / 2 + (Wd / 2) * (1 - i / 4), H + 0.12 + i * 0.2, H + 0.32 + i * 0.2, -0.44, 0.06, lt());
    finial(g, A, 0, H + 0.75, 0, q, st);
  } else if (bl === 'reiter') {
    const A = CF.sub(CL * q.r(-0.18, 0.18), 0, 0),
      s = 0.62,
      y = RY - 0.55;
    for (const m of rectSides(A, s, s, y)) {
      P.boards(g, m, 2 * s, -0.5, 0.75, [], st.wc, q);
      for (const u of [0.07, s, 2 * s - 0.07]) g.hx(m, u - 0.07, u + 0.07, 0.7, 1.75, -0.14, 0.03, st.tc);
      g.hx(m, -0.06, 2 * s + 0.06, 0.68, 0.8, -0.16, 0.08, st.tc);
      g.hx(m, -0.06, 2 * s + 0.06, 1.62, 1.78, -0.16, 0.08, st.tc);
    }
    bell(g, A.p(0, y + 1.7, 0), 0.6);
    const H = q.r(1.6, 3.4);
    pyramid(g, A, s + 0.3, y + 1.72, H, st, R(17), 1, 0.3);
    finial(g, A, 0, y + 1.72 + H, 0, q, st);
  } else {
    // Schlanker Turm an der Ecke der Kapelle
    const T = clamp(c.D * 0.52, 1.9, 2.9),
      A = CF.sub(front * (CL / 2 - T / 2 - 0.05), 0, c.D / 2 - T / 2 + 0.12),
      H = RY + q.r(0.4, 1.8),
      S = rectSides(A, T / 2, T / 2, 0);
    S.forEach((m, s) => {
      P.stone(g, m, T, -0.3, H, [], st.sc, R(18, s), { row: 0.38, len: 0.8 });
      for (const v of [CH, H - 0.2]) g.hx(m, -0.1, T + 0.1, v, v + 0.17, -0.05, 0.14, lt());
      const A1 = 0.62;
      lancet(g, m, T / 2, H - 1.75, A1, 1.35, ae, R(19), st.lt, { mull: 0 });
      if (s === 0) for (const v of [1.6, 3.3]) P.win(g, m, T / 2, v, 0.4, 0.8, q, { kind: 'slit', frame: st.lt });
    });
    const tp = q.i(3);
    if (tp === 2) {
      // Haube
      let r0 = T * 0.72,
        y = H;
      for (const [r1, dh] of [
        [T * 0.8, 0.35],
        [T * 0.66, 0.5],
        [T * 0.34, 0.45],
        [T * 0.16, 0.4],
        [0.04, 0.9],
      ]) {
        g.cyl(A, 0, y, 0, r0, r1, dh, 8, vary(q, st.rc, 0.12), 0, false);
        r0 = r1;
        y += dh;
      }
      finial(g, A, 0, y, 0, q, st);
    } else {
      const hh = T * (tp ? 1.9 : 0.85);
      pyramid(g, A, T / 2 + 0.3, H, hh, st, R(17), 1, 0.12);
      finial(g, A, 0, H + hh, 0, q, st);
    }
  }
  // Übrige Flügel
  const gateU = near ? clamp(gs === 0 ? near.x : gs === 1 ? -near.z : gs === 2 ? -near.x : near.z, -20, 20) : q.r(-1.5, 1.5),
    lo = (s) => -W(s) / 2 + B[(s + 3) % 4].dep,
    hi = (s) => W(s) / 2 - B[(s + 1) % 4].dep,
    gx = clamp(gateU, lo(gs) + wd + 0.9, Math.max(lo(gs) + wd + 0.9, hi(gs) - wd - 0.9));
  for (let s = 0; s < 4; s++) {
    if (s === cs) continue;
    const b = B[s],
      SF = f.sub(0, 0, 0, (s * Math.PI) / 2),
      H = (s % 2 ? w : d) / 2,
      t = R(30, s);
    if (b.k === 'haus') {
      const l = lay(f, w, d, B, s),
        op = [],
        av = [];
      if (s === gs) {
        op.push({ s: 0, u: gx - l.x + l.L / 2, w: 1.7, h: 2.35 }, { s: 2, u: l.L / 2 - (gx - l.x), w: 1.7, h: 2.35 });
      } else av.push({ s: 2, u: l.L / 2, w: 1.1, k: 0 });
      const wg = wing(g, l.F, {
        L: l.L,
        D: l.D,
        n: b.n,
        fh: 2.6,
        st,
        R: (...a) => R(31, s, ...a),
        ctx,
        k,
        mats: st.stone ? ['stein', t.is(0.4) ? 'fach' : 'stein'] : ['putz', t.is(0.35) ? 'fach' : 'putz'],
        ops: op,
        avoid: av,
        ext: l.ext,
        bay: t.r(1.5, 2.3),
        densf: (a, i) => (a === 2 ? (i ? (b.n > 1 && i * 2.6 + 0.8 > topW ? 0.8 : 0) : 0.35) : 0.75),
        roof: { p: b.p, hip: t.p([0, 0.5, 1]), ov: 0.4 },
      });
      if (s !== gs) P.door(g, wg.S[2], l.L / 2, t, { paint: t.is(0.5) ? st.pt : st.wc, stoneC: st.lt, h: 1.95, w: 0.95, v: 0.05 });
      if (b.n > 1 && l.D > 2.8 && t.is(0.6)) for (const x of [-0.25, 0.25]) dormer(g, l.F, wg.RF, x * l.L, 1, l.D / 2, st, R(32, s, x > 0 ? 1 : 0), ctx);
      if (t.is(0.75)) {
        const x = l.L * t.r(-0.3, 0.3),
          z = l.D * 0.12,
          yb = wg.RF.at(x, z) - 0.5;
        P.chimney(g, l.F, x, yb, z, wg.RF.ridge - yb + 0.5, t, st.sc);
      }
      if (s === gs) P.lantern(g, wg.S[0], op[0].u + 1.35, 1.8, t);
      if (t.is(0.4)) P.ivy(g, wg.S[0], wg.S[0].L, b.n * 2.4, t, false, [...wg.occ[0], ...op.map((o) => ({ u: o.u, v: 0, w: o.w + 0.8, h: 3 }))]);
      clutter(g, ctx, wg.S[0], R(33, s), ['bush', 'bush', 'pot', 'logs', 'barrel', 'bench'], { avoid: op.map((o) => o.u), y0, n: 3 });
    } else {
      // Nur Wandelgang mit Außenmauer
      const a = lo(s) - (B[(s + 3) % 4].wall ? 0.34 : 0),
        e = hi(s) + (B[(s + 1) % 4].wall ? 0.34 : 0),
        m = wallMap(SF, a, H - 0.04, e, H - 0.04, 0),
        ops = [],
        top = topW + 0.2;
      if (s === gs) {
        const A = mkArch(1.6, ae * 0.7),
          u = gx - a;
        ops.push({ u, half: (v) => A.half(v - 1.6) });
        A.ring(g, m, u, 1.6, 0.28, -0.4, 0.14, lt);
        for (const x of [-1, 1]) {
          g.hx(m, u + x * 0.98 - 0.2, u + x * 0.98 + 0.2, 0, 1.6, -0.4, 0.12, lt());
          const D = at(m, u + x * 0.8, -0.14).sub(0, 0, 0, x > 0 ? 1.95 : Math.PI - 1.95);
          for (let j = 0; j < 4; j++) g.box(D, 0.1 + j * 0.2, 0.05, 0, 0.19, 1.95 + (j < 2 ? 0 : 0.2), 0.07, vary(t, st.pt, 0.12));
          for (const v of [0.4, 1.5]) g.box(D, 0.4, v, 0, 0.8, 0.08, 0.1, IRON);
        }
        // Dach über dem Tor
        const z = H - 0.2,
          kd = t.i(3);
        if (kd < 2) {
          const gw = 2.5;
          for (const m2 of rectSides(SF.sub(gx, 0, z), gw / 2, 0.42, top)) P.stone(g, m2, m2.L, -0.9, kd ? 1.2 : 0.35, [], st.sc, t, {});
          if (kd) P.win(g, wallMap(SF, gx - gw / 2, z + 0.42, gx + gw / 2, z + 0.42, top), gw / 2, 0.15, 0.5, 0.7, t, { kind: 'arch', frame: st.lt });
          roof(g, SF.sub(gx, 0, z), { L: gw, D: 0.42, y: top + (kd ? 1.2 : 0.35), p: 1.15, ov: 0.42, ox: 0.3, kind: st.rk, col: st.rc, mat: 'stein', pc: st.sc, tc: st.tc, seed: 5, winr: 0 });
        }
        P.lantern(g, m, u + 1.35, 1.75, t);
      }
      const nw = Math.max(1, Math.round((e - a) / 2.4));
      if (t.is(0.6))
        for (let i = 0; i < nw; i++) {
          const u = ((i + 0.5) * (e - a)) / nw;
          if (s === gs && Math.abs(u + a - gx) < 1.6) continue;
          const A = mkArch(0.62, ae * 0.5);
          ops.push({ u, half: (v) => (v < 1.2 ? 0 : A.half(v - 1.9)) });
          A.ring(g, m, u, 1.9, 0.15, -0.38, 0.09, lt);
          g.hx(m, u - 0.42, u + 0.42, 1.08, 1.2, -0.4, 0.14, lt());
        }
      courses(g, m, e - a, 0, top, st.sc, R(35, s), { ops, t: 0.28, row: 0.28 * (k > 1.2 ? 1.2 : 1), len: 0.52 * (k > 1.2 ? 1.3 : 1) });
      // Mauerkrone mit Ziegeln
      for (let u = 0; u < e - a - 0.1; u += 0.42) g.hq(m, u, Math.min(e - a, u + 0.41), u, Math.min(e - a, u + 0.41), top, top + 0.16, -0.46, 0.15, vary(t, st.rc, 0.2), 0, -0.05);
      if (t.is(0.5)) P.ivy(g, m, e - a, top, t, t.is(0.4), ops.map((o) => ({ u: o.u, v: 0, w: 2, h: 3 })));
      clutter(g, ctx, m, R(33, s), ['bush', 'bush', 'pot', 'bench'], { avoid: s === gs ? [gx - a] : [], y0, n: 2 });
    }
  }
  // Kreuzgang
  const stl = q.p(['rund', 'doppel', 'pfeiler', 'wechsel', 'rund']),
    bay = q.r(1.15, 1.95),
    fill = q.r(0.7, 0.8),
    par = q.is(0.8) ? q.r(0.45, 0.75) : 0;
  for (let s = 0; s < 4; s++) {
    const SF = f.sub(0, 0, 0, (s * Math.PI) / 2),
      z = (s % 2 ? w : d) / 2 - B[s].dep,
      a = lo(s),
      b = hi(s),
      m = wallMap(SF, b, z, a, z, 0),
      mi = wallMap(SF, b - wd, z - wd, a + wd, z - wd, 0),
      n = Math.max(1, Math.round(mi.L / bay)),
      gi = s === gs ? clamp(Math.floor(((b - wd - gx) / mi.L) * n), 0, n - 1) : n >> 1;
    arcade(g, mi, mi.L, { bay, e: ae * 0.7, fill, top: 2.62, par, style: stl, gates: [gi], col: st.sc, lt: st.lt, r: R(40, s), row: 0.24 * (k > 1.2 ? 1.2 : 1) });
    lean(g, m, 0, m.L, topW, 2.62, wd + 0.38, st, R(41, s), { ma: 1, mb: 1, k: k * 0.95 });
    // Kräuter trocknen unter dem Dach
    const t = R(42, s);
    if (t.is(0.7)) {
      const u0 = wd + 0.2,
        u1 = m.L - wd - 0.2;
      g.tube(m.at(u0, 2.42, wd - 0.42), m.at(u1, 2.42, wd - 0.42), 0.014, ROPE, 3);
      for (let u = u0 + 0.3; u < u1; u += t.r(0.3, 0.75)) {
        const p = m.at(u, 2.2, wd - 0.42),
          c2 = t.p([...HERBS, hex(0x8a63c8), hex(0xc9a24a)]);
        for (let j = 0; j < 5; j++) g.leaf([p[0] + t.r(-0.07, 0.07), p[1] - j * 0.06, p[2] + t.r(-0.07, 0.07)], 0.2, [0, 0.4, 0.8], vary(t, c2, 0.2), K.cloth);
      }
    }
    if (t.is(0.6)) mini.bench(g, at(m, m.L * t.r(0.3, 0.4), 0.3, 0.1), t);
    P.lantern(g, m, m.L * 0.62, 1.75, t);
  }
  // Garten
  const x0 = X0 + wd + 0.04,
    x1 = X1 - wd - 0.04,
    z0 = Z0 + wd + 0.04,
    z1 = Z1 - wd - 0.04,
    cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    gw = x1 - x0,
    gd = z1 - z0,
    t = R(50),
    G0 = f.sub(cx, 0.1, cz),
    plan = Math.min(gw, gd) < 2.4 ? 'klein' : t.p(['kreuz', 'kreuz', 'beete', 'baum', 'rasen']);
  if (plan === 'kreuz' || plan === 'klein') {
    const p = plan === 'klein' ? 0.4 : 0.5,
      cr = plan === 'klein' ? 0.7 : 1.15;
    lawn(g, f, x0, x1, z0, z1, 0.1, t);
    paving(g, f, x0, x1, cz - p, cz + p, 0.17, st.lt, t, 0.45);
    paving(g, f, cx - p, cx + p, z0, z1, 0.18, st.lt, t, 0.45);
    const bw = gw / 2 - p - 0.3,
      bd = gd / 2 - p - 0.3;
    if (bw > 0.7 && bd > 0.7)
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const F = f.sub(cx + a * (p + bw / 2 + 0.12), 0.1, cz + b * (p + bd / 2 + 0.12));
          bw > 2.2 ? [-1, 1].forEach((e) => herbBed(g, F.sub((e * bw) / 4, 0, 0), bw / 2 - 0.14, bd, t, st)) : herbBed(g, F, bw, bd, t, st);
        }
    const ce = t.i(4);
    for (let i = 0; i < 12; i++) rough(g, ...G0.p(Math.sin(i * 0.524) * cr, 0, Math.cos(i * 0.524) * cr), 0.3, st.lt, t, 0.35);
    if (plan === 'klein') g.cyl(G0, 0, 0, 0, 0.3, 0.42, 0.7, 8, st.lt), mini.pot(g, G0.sub(0, 0.68, 0), t);
    else if (ce === 0) DECO.well(g, sfr(G0, 0.72), t);
    else if (ce === 1) {
      const m = roundMap(G0, 0.95, 0.95, 1);
      for (let i = 0; i < 12; i++) g.brick(m, (m.L * i) / 12, (m.L * (i + 1)) / 12, 0, 0.52, -0.22, 0.04, vary(t, st.lt, 0.12));
      g.cyl(G0, 0, 0, 0, 0.78, 0.78, 0.4, 12, hex(0x2f6f78));
      g.cyl(G0, 0, 0.3, 0, 0.16, 0.12, 0.8, 8, st.lt);
      g.cyl(G0, 0, 1.05, 0, 0.1, 0.42, 0.16, 10, st.lt);
      g.sphere(G0.p(0, 1.34, 0), 0.13, 0.15, 0.13, st.lt, 0, 7, 5);
    } else if (ce === 2) courtTree(g, G0, clamp(Math.min(gw, gd) * 0.7, 2.6, 4.5), t);
    else {
      for (let i = 0; i < 3; i++) g.box(G0, 0, i * 0.17, 0, 1 - i * 0.24, 0.18, 1 - i * 0.24, lt());
      g.box(G0, 0, 0.5, 0, 0.26, 1.1, 0.26, lt());
      g.box(G0, 0, 1.6, 0, 0.12, 0.8, 0.12, st.lt);
      g.box(G0, 0, 1.98, 0, 0.55, 0.12, 0.12, st.lt);
    }
  } else if (plan === 'beete') {
    paving(g, f, x0, x1, z0, z1, 0.11, hex(0xa8936c), t, 0.8);
    const al = gw > gd,
      A = al ? G0 : G0.sub(0, 0, 0, Math.PI / 2),
      L = al ? gw : gd,
      D = al ? gd : gw,
      n = Math.max(2, Math.floor(L / 1.55));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * L;
      if (D > 4)
        for (const e of [-1, 1]) herbBed(g, A.sub(x, 0, (e * (D - 0.6)) / 4), L / n - 0.6, (D - 0.6) / 2 - 0.6, t, st, 0);
      else herbBed(g, A.sub(x, 0, 0), L / n - 0.6, D - 0.9, t, st, 1);
    }
    DECO.bees(g, sfr(A.sub(-L / 2 + 0.6, 0, 0, Math.PI / 2), 0.6), t);
  } else {
    lawn(g, f, x0, x1, z0, z1, 0.1, t);
    if (plan === 'baum') {
      courtTree(g, G0, clamp(Math.min(gw, gd) * 1.05, 3, 6.4), t);
      for (let i = 0; i < 4; i++) mini.bench(g, G0.sub(0, 0, 0, (i * Math.PI) / 2).sub(0, 0, 0.75), t);
    } else {
      DECO.shrine(g, sfr(G0, 0.8), t);
      for (const a of [-1, 1]) for (const b of [-1, 1]) if (t.is(0.8)) mini.bush(g, f.sub(cx + (a * gw) / 2 - a * 0.7, 0.1, cz + (b * gd) / 2 - b * 0.7), t);
      if (gw > 4.4) herbBed(g, G0.sub(gw * 0.3, 0, 0), 0.9, gd * 0.55, t, st);
    }
  }
  const go = f.sub(0, 0, 0, (gs * Math.PI) / 2).p(gx, 0, (gs % 2 ? w : d) / 2 + 0.8);
  g.out.door = go;
  g.out.top = y0 + RY + 3;
  return g;
}
// Verkleinerter Rahmen für Einzelstücke
export const sfr = (f, k) => {
  const e = new Frame(f.x, f.y, f.z, f.r);
  const p = Frame.prototype.p;
  e.p = (x, y, z) => p.call(f, x * k, y * k, z * k);
  e.sub = (x, y, z, r = 0) => {
    const q = p.call(f, x * k, y * k, z * k);
    return sfr(new Frame(q[0], q[1], q[2], f.r + r), k);
  };
  return e;
};
// ---------- Gasthof ----------
function trough(g, f, r) {
  g.box(f, 0, 0.1, 0, 1.5, 0.4, 0.5, vary(r, PAL.wood[1], 0.1));
  g.box(f, 0, 0.44, 0, 1.36, 0.07, 0.38, hex(0x2f6f78));
  for (const x of [-0.6, 0.6]) g.box(f, x, 0, 0, 0.12, 0.54, 0.6, vary(r, PAL.wood[3], 0.1));
}
export function barrels(g, f, r) {
  const T = (x, y, z) => {
    const e = f.p(x, y, z),
      A = { p: (a, b, c) => f.p(x + c, y + a, z + b - 0.38) },
      c = vary(r, PAL.wood[r.i(2)], 0.15);
    g.cyl(A, 0, 0, 0, 0.24, 0.31, 0.38, 9, c, 0, false);
    g.cyl(A, 0, 0.38, 0, 0.31, 0.24, 0.38, 9, c);
    for (const v of [0.12, 0.6]) g.cyl(A, 0, v, 0, 0.285, 0.295, 0.05, 9, IRON, 0, false);
    return e;
  };
  for (let i = 0; i < 3; i++) T((i - 1) * 0.64, 0.31, 0);
  for (let i = 0; i < 2; i++) T((i - 0.5) * 0.64, 0.86, 0);
  if (r.is(0.6)) T(0, 1.4, 0);
}
// Treppe entlang u mit Wangen und Geländer; von u0 unten nach u1 oben (v0..v1), Tiefe o0..o1
export function steps(g, m, u0, u1, v0, v1, o0, o1, st, r) {
  const n = Math.max(3, Math.round((v1 - v0) / 0.23)),
    du = (u1 - u0) / n,
    dv = (v1 - v0) / n;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * du,
      b = a + du * 1.12;
    g.hx(m, Math.min(a, b), Math.max(a, b), v0 + (i + 1) * dv - 0.07, v0 + (i + 1) * dv, o0, o1, vary(r, st.wc, 0.16));
  }
  for (const o of [o0 + 0.03, o1 - 0.03]) g.beam(m, u0, v0 + 0.02, u1, v1 - 0.12, 0.2, o - 0.05, o + 0.05, st.tc);
  g.beam(m, u0, v0 + 1.02, u1, v1 + 0.95, 0.07, o1 - 0.08, o1, st.tc);
  for (let i = 0; i <= 5; i++) {
    const u = lerp(u0, u1, i / 5),
      v = lerp(v0, v1, i / 5);
    g.hx(m, u - 0.035, u + 0.035, v - 0.05, v + 0.98, o1 - 0.07, o1 - 0.01, st.tc);
  }
}
export function railing(g, m, u0, u1, v, o, st, kind, gap = null) {
  const L = u1 - u0;
  if (L < 0.2) return;
  const seg = gap
    ? [
        [u0, gap[0]],
        [gap[1], u1],
      ].filter((s) => s[1] - s[0] > 0.15)
    : [[u0, u1]];
  for (const [a, b] of seg) {
    g.hx(m, a, b, v + 0.92, v + 1.0, o - 0.09, o + 0.03, st.tc);
    g.hx(m, a, b, v + 0.12, v + 0.19, o - 0.07, o, st.tc);
    const n = Math.max(1, Math.round((b - a) / (kind === 1 ? 0.6 : 0.24)));
    for (let i = 0; i <= n; i++) {
      const u = a + ((b - a) * i) / n;
      if (kind === 1) {
        if (i < n) {
          const w = (b - a) / n;
          g.beam(m, u, v + 0.17, u + w, v + 0.94, 0.055, o - 0.06, o - 0.01, st.tc);
          g.beam(m, u, v + 0.94, u + w, v + 0.17, 0.055, o - 0.055, o - 0.005, st.tc);
        }
      } else if (kind === 2) g.hx(m, clamp(u - 0.09, a, b), clamp(u + 0.09, a, b), v + 0.14, v + 0.94, o - 0.06, o - 0.02, st.wc);
      else g.hx(m, u - 0.025, u + 0.025, v + 0.14, v + 0.94, o - 0.06, o - 0.01, st.tc);
    }
  }
}
export function inn(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 8, ...a),
    q = R(1),
    { w, d } = it,
    y0 = flat(it, ctx),
    f = new Frame(it.x, y0, it.z, it.rot || 0),
    st = style(it, R, { roofs: ['ziegel', 'ziegel', 'stroh', 'schindel', 'schiefer'], stone: 0.35 }),
    M = Math.min(w, d),
    k = clamp(Math.sqrt((w * d) / 85), 1, 1.45),
    h = clamp(it.h || 2, 1, 5),
    near = toPath(it, ctx),
    gs = near ? near.s : 0,
    W = (s) => (s % 2 ? d : w);
  // Grundriss: Haupthaus, Stall, vielleicht ein dritter Flügel, vorn offen, Zaun oder Tor
  const ms = (gs + q.p([2, 2, 1, 3])) % 4,
    ss = (gs + [1, 2, 3].filter((s) => (gs + s) % 4 !== ms)[q.i(2)]) % 4,
    ts = [0, 1, 2, 3].find((s) => s !== ms && s !== ss && s !== gs),
    front = q.p(['offen', 'zaun', 'tor', 'mauer', 'offen']),
    B = [];
  B[ms] = { k: 'haus', n: h, dep: clamp(M * q.r(0.36, 0.46), 3.2, 5.8), rank: 9 };
  B[ss] = { k: 'stall', n: q.is(0.3) && h > 1 ? 2 : 1, dep: clamp(M * q.r(0.25, 0.32), 2.3, 4), rank: 5 };
  B[ts] = q.is(0.45) && W((ts + 1) % 4) > 11 ? { k: 'anbau', n: Math.max(1, h - 1), dep: clamp(M * q.r(0.22, 0.32), 2.4, 4), rank: 6 } : { k: 'rand', dep: 0.24, wall: 1, rank: 0 };
  B[gs] = { k: front, dep: 0.24, wall: 1, rank: 0 };
  const lo = (s) => -W(s) / 2 + B[(s + 3) % 4].dep,
    hi = (s) => W(s) / 2 - B[(s + 1) % 4].dep,
    X0 = -w / 2 + B[3].dep,
    X1 = w / 2 - B[1].dep,
    Z0 = -d / 2 + B[2].dep,
    Z1 = d / 2 - B[0].dep;
  base(g, f, w, d, ctx.ymin, y0, st.sc, R(3));
  paving(g, f, X0, X1, Z0, Z1, 0.05, mixc(st.sc, hex(0x8f7a58), 0.45), R(4), 0.5 * k);
  const busy = [],
    C = (p, m = 0.9) => !busy.some((b) => hyp(b[0] - p[0], b[2] - p[2]) < b[3] + m),
    use = (p, m) => busy.push([...p, m]);
  const gu = near ? (gs === 0 ? near.x : gs === 1 ? -near.z : gs === 2 ? -near.x : near.z) : q.r(-1, 1),
    gx = clamp(gu, lo(gs) + 1.4, Math.max(lo(gs) + 1.4, hi(gs) - 1.4)),
    GF = f.sub(0, 0, 0, (gs * Math.PI) / 2),
    gz = W((gs + 1) % 4) / 2;
  for (let i = 0; i < 4; i++) use(GF.p(gx, 0, gz - i * 1.1), 0.8);
  // Haupthaus
  const l = lay(f, w, d, B, ms),
    v = q.is(0.5),
    mats = st.stone ? ['stein', q.p(['stein', 'fach', 'holz'])] : [q.p(['stein', 'fach', 'putz']), q.p(['fach', 'fach', 'putz'])],
    ulo = W(ms) / 2 - hi(ms) - (W(ms) / 2 - (l.x + l.L / 2)),
    cu = [Math.max(0.15, l.x + l.L / 2 - hi(ms)), Math.min(l.L - 0.15, l.x + l.L / 2 - lo(ms))],
    cl = cu[1] - cu[0],
    du = lerp(cu[0], cu[1], q.p([0.35, 0.5, 0.65])),
    gal = h > 1 && cl > 3.4 && q.is(0.85) ? q.p(['dach', 'dach', 'offen', 'laube']) : null,
    up = q.is(0.5) ? 1 : -1,
    fh = 2.6,
    ub = up > 0 ? cu[1] - 0.75 : cu[0] + 0.75;
  const H = wing(g, l.F, {
    L: l.L,
    D: l.D,
    n: h,
    fh,
    st,
    R: (...a) => R(10, ...a),
    ctx,
    k,
    mats,
    ext: l.ext,
    jet: !gal && mats[1] !== 'stein' && v ? q.r(0.14, 0.3) : 0,
    avoid: [{ s: 2, u: du, w: 1.3, k: 0 }, ...(gal ? [{ s: 2, u: ub, w: 0.9, k: 1 }] : [])],
    bay: q.r(1.5, 2.1),
    dens: 0.78,
    roof: { p: q.r(0.95, 1.5), hip: q.p([0, 0, 0.5, 1]), sag: q.r(0, 0.16) },
  });
  const m = H.S[2];
  P.door(g, m, du, R(11), { paint: st.pt, frame: st.tc, arch: mats[0] === 'stein', stoneC: st.lt, h: 2, w: 1.1, porch: !gal && q.is(0.5), roofC: PAL.schindel[q.i(5)], v: 0.05 });
  for (const e of [-1, 1]) if (q.is(0.8)) P.lantern(g, m, du + e * 0.98, 1.65, q);
  use(m.at(du, 0, 1), 1);
  // Galerie mit Treppe
  if (gal) {
    const a = cu[0],
      b = cu[1],
      dp = q.r(1.05, 1.3),
      rk = q.i(3),
      t = R(12),
      sl = Math.min(cl - 1.2, 3.1),
      s1 = up > 0 ? b - 1.15 : a + 1.15,
      s0 = s1 - up * sl;
    for (let i = 0, n = Math.round(cl / 0.3); i < n; i++) g.hx(m, a + (cl * i) / n + 0.006, a + (cl * (i + 1)) / n - 0.006, fh - 0.03, fh + 0.05, 0, dp, vary(t, st.wc, 0.16));
    g.hx(m, a, b, fh - 0.2, fh - 0.03, dp - 0.18, dp - 0.02, st.tc);
    const np = Math.max(2, Math.round(cl / 2.1)),
      yt = 2 * fh - 0.5;
    for (let i = 0; i <= np; i++) {
      const u = clamp(a + (cl * i) / np, a + 0.1, b - 0.1),
        onS = u > Math.min(s0, s1) - 0.1 && u < Math.max(s0, s1) + 0.1;
      if (Math.abs(u - du) > 0.75 || gal === 'dach') g.hx(m, u - 0.08, u + 0.08, 0, gal === 'offen' ? fh + 1 : yt, dp - 0.18, dp - 0.02, vary(t, st.tc, 0.08));
      if (!onS)
        for (const e of [-1, 1]) if (u + e * 0.6 > a && u + e * 0.6 < b) g.beam(m, u, fh - 0.75, u + e * 0.55, fh - 0.18, 0.09, dp - 0.14, dp - 0.06, st.tc);
    }
    railing(g, m, a, b, fh + 0.05, dp, st, rk, up > 0 ? [s1, b - 0.08 > s1 + 0.95 ? s1 + 0.95 : b] : [Math.max(a, s1 - 0.95), s1]);
    // Treppe vor der Galerie, oben ein kleines Podest
    steps(g, m, s0, s1, 0.05, fh + 0.03, dp + 0.04, dp + 0.98, st, t);
    g.hx(m, Math.min(s1, s1 + up), Math.max(s1, s1 + up), fh - 0.05, fh + 0.05, dp - 0.02, dp + 0.98, st.wc);
    for (const o of [dp + 0.9]) g.hx(m, s1 + up * 0.92 - 0.07, s1 + up * 0.92 + 0.07, 0, fh + 1, o - 0.07, o + 0.07, st.tc);
    railing(g, m, Math.min(s1, s1 + up), Math.max(s1, s1 + up), fh + 0.05, dp + 0.98, st, rk);
    for (let i = 0; i < 4; i++) use(m.at(lerp(s0, s1 + up * 0.5, i / 3), 0, dp + 0.5), 0.7);
    P.door(g, m, ub, t, { w: 0.85, h: 1.85, paint: st.wc, frame: st.tc, arch: false, v: fh + 0.05 });
    if (gal === 'dach') lean(g, m, a - 0.05, b + 0.05, Math.min(H.y - 0.1, 2 * fh + 0.35), yt - 0.05, dp + 0.35, st, R(13), { k });
    else if (gal === 'laube') {
      g.hx(m, a, b, yt - 0.02, yt + 0.12, dp - 0.18, dp - 0.02, st.tc);
      for (let u = a + 0.2; u < b; u += 0.55) g.hx(m, u - 0.05, u + 0.05, yt + 0.1, yt + 0.2, -0.05, dp + 0.3, st.tc);
      for (let i = 0; i < cl * 5; i++) g.puff(m.at(t.r(a, b), yt + 0.26, t.r(0.1, dp + 0.2)), 0.26, 9, hex(0x5b8230), 0.27);
      for (let i = 0; i < cl * 2; i++) {
        const p = m.at(t.r(a, b), yt - 0.06, t.r(0.3, dp));
        for (let j = 0; j < 4; j++) g.sphere([p[0], p[1] - j * 0.05, p[2]], 0.07 - j * 0.012, 0.05, 0.07 - j * 0.012, hex(0x5a3166), 0, 5, 3);
      }
      g.tube(m.at(a + 0.1, 0, dp + 0.05), m.at(a + 0.15, yt, dp), 0.06, PAL.timber[3], 5);
    }
    if (t.is(0.75) && gal !== 'offen') laundry(g, m.at(up > 0 ? a + 0.3 : s1 + 0.3, fh + 1.85, dp - 0.1), m.at(up > 0 ? s1 - 0.3 : b - 0.3, fh + 1.85, dp - 0.1), t);
    else if (t.is(0.7)) for (let i = 0; i < 3; i++) mini.pot(g, at(m, lerp(a, b, t.r(0.1, 0.9)), dp - 0.3, fh + 0.05), t);
    barrels(g, at(m, s1 - up * 0.35, dp + 0.45, 0.05), t);
  } else if (cl > 3) {
    const u = du + (du > (cu[0] + cu[1]) / 2 ? -2.1 : 2.1);
    mini.bench(g, at(m, clamp(u, cu[0] + 0.8, cu[1] - 0.8), 0.45, 0.05), q);
  }
  // Schornsteine, Gauben
  const nc = 1 + q.i(2);
  for (let i = 0; i < nc; i++) {
    const t = R(14, i),
      x = (i ? -1 : 1) * l.L * t.r(0.16, 0.38),
      z = l.D * t.r(-0.16, 0.16),
      yb = H.RF.at(x, z) - 0.5;
    P.chimney(g, l.F, x, yb, z, H.RF.ridge - yb + t.r(0.4, 0.9), t, t.is(0.5) ? PAL.ziegel[t.i(5)] : st.sc);
  }
  const nd = Math.floor((l.L - 1.4) / 2.7),
    dm = q.i(4);
  if (dm && l.D > 3.6)
    for (const s of [1, -1])
      for (let i = 0; i < nd; i++) {
        const t = R(15, i, s + 1);
        if (t.is(dm === 1 ? 0.85 : 0.45)) dormer(g, l.F, H.RF, ((i + 0.5) / nd - 0.5) * (l.L - 1.4) * s, s, l.D / 2, st, t, ctx);
      }
  if (q.is(0.4)) P.ivy(g, H.S[0], l.L, Math.min(h, 2) * 2.4, R(16), q.is(0.4), H.occ[0]);
  clutter(g, ctx, H.S[0], R(17), ['bush', 'pot', 'logs', 'barrel', 'bush'], { y0, n: 3 });
  // Stall
  const sl = lay(f, w, d, B, ss),
    t = R(20),
    sm = t.p(['holz', 'holz', 'stein']),
    SW = wing(g, sl.F, {
      L: sl.L,
      D: sl.D,
      n: B[ss].n,
      fh: 2.45,
      st: { ...st, shut: 0, box: 0 },
      R: (...a) => R(21, ...a),
      ctx,
      k,
      mats: B[ss].n > 1 ? [sm, 'holz'] : [sm],
      walls: [1, 1, 1, 1].map((x, i) => (i === 2 && B[ss].n === 1 ? 0 : x)),
      ext: sl.ext,
      densf: (s, i) => (s === 2 && !i ? 0 : 0.35),
      roof: { p: t.r(0.9, 1.2), hip: t.p([0, 0.5, 1]), ...(t.is(0.4) ? { kind: 'stroh', col: PAL.stroh[t.i(5)] } : {}) },
    }),
    sm2 = SW.S[2],
    sc = [Math.max(0.1, sl.x + sl.L / 2 - hi(ss)), Math.min(sl.L - 0.1, sl.x + sl.L / 2 - lo(ss))];
  const nst = Math.max(1, Math.round((sc[1] - sc[0]) / 1.7)),
    bw = (sc[1] - sc[0]) / nst;
  if (B[ss].n === 1) {
    P.boards(g, { at: (u, a, o) => sm2.at(u, a, o - 1.35) }, sl.L, 0, 2.4, [], PAL.timber[1], t, { w: 0.4 });
    g.hx(sm2, 0, sl.L, 2.25, 2.45, -0.2, 0.02, st.tc);
    if (sc[0] > 0.3) P.boards(g, sm2, sc[0], 0, 2.3, [], st.wc, t);
    if (sc[1] < sl.L - 0.3) P.boards(g, { at: (u, a, o) => sm2.at(sc[1] + u, a, o) }, sl.L - sc[1], 0, 2.3, [], st.wc, t);
  }
  for (let i = 0; i <= nst; i++) {
    const u = sc[0] + i * bw;
    if (B[ss].n === 1) {
      g.hx(sm2, u - 0.08, u + 0.08, 0, 2.3, -0.18, 0.02, vary(t, st.tc, 0.1));
      for (const e of [-1, 1]) if ((e > 0 ? i < nst : i > 0)) g.beam(sm2, u, 1.6, u + e * 0.5, 2.3, 0.1, -0.13, -0.03, st.tc);
    }
    if (i === nst) continue;
    const kk = t.i(4),
      c = u + bw / 2;
    if (kk < 2 || B[ss].n > 1) {
      // Halbtür, dahinter ein Pferdekopf
      P.boards(g, { at: (x, a, o) => sm2.at(c - bw * 0.42 + x, a, o + 0.02) }, bw * 0.84, 0.06, 1.15, [], st.pt, t);
      g.beam(sm2, c - bw * 0.38, 0.2, c + bw * 0.38, 1.05, 0.1, 0.04, 0.1, st.tc);
      if (kk === 0 && B[ss].n === 1) {
        const F = at(sm2, c, 0),
          hc = vary(t, t.p([hex(0x6b4226), hex(0x8a8177), hex(0x3d2a1e), hex(0xb08a58)]), 0.1);
        g.tube(F.p(0, 0.95, -0.5), F.p(0, 1.6, 0.05), 0.17, hc, 7);
        g.sphere(F.p(0, 1.66, 0.12), 0.13, 0.15, 0.17, hc, 0, 7, 5);
        g.tube(F.p(0, 1.62, 0.18), F.p(0, 1.42, 0.45), 0.09, hc, 6);
        for (const e of [-0.08, 0.08]) g.tube(F.p(e, 1.76, 0.02), F.p(e * 1.2, 1.92, 0.02), 0.03, hc, 4);
        for (let j = 0; j < 6; j++) g.leaf(F.p(0, 1.1 + j * 0.12, -0.5 + j * 0.1), 0.2, [0, 0.5, 0.8], hex(0x2a1c14), K.cloth);
      }
    } else if (kk === 2) mini.hay(g, sfr(at(sm2, c, -0.6), 0.75), t);
    else mini.logs(g, at(sm2, c, -0.7), t);
  }
  use(sm2.at((sc[0] + sc[1]) / 2, 0, 0.8), 0.5);
  {
    const F = at(sm2, lerp(sc[0], sc[1], t.r(0.3, 0.7)), 0.55, 0.05);
    if (C([F.x, 0, F.z], 0.3)) trough(g, F, t), use([F.x, 0, F.z], 0.9);
  }
  if (t.is(0.6) && B[ss].n === 1) {
    // Taubenschlag auf dem First
    const F = sl.F.sub(sl.L * t.r(-0.2, 0.2), SW.RF.ridge - 0.3, 0);
    for (const e of rectSides(F, 0.42, 0.42, 0)) {
      P.boards(g, e, 0.84, 0, 0.75, [], LINEN, t, { w: 0.2 });
      g.hx(e, 0.3, 0.54, 0.25, 0.52, 0.02, 0.05, P.DARK);
      g.hx(e, 0.1, 0.74, 0.16, 0.2, 0, 0.16, st.tc);
    }
    pyramid(g, F, 0.62, 0.72, 0.8, st, t);
  }
  // Dritter Flügel oder Rand
  for (const s of [ts, gs]) {
    const b = B[s],
      SF = f.sub(0, 0, 0, (s * Math.PI) / 2),
      Hz = W((s + 1) % 4) / 2,
      r = R(30, s);
    if (b.k === 'anbau') {
      const e = lay(f, w, d, B, s),
        A = wing(g, e.F, {
          L: e.L,
          D: e.D,
          n: b.n,
          fh: 2.5,
          st: { ...st, pc: r.is(0.4) ? r.p(PAL.plaster) : st.pc },
          R: (...a) => R(31, ...a),
          ctx,
          k,
          mats: [r.p(['stein', 'fach', 'putz']), r.p(['fach', 'holz', 'putz'])],
          ext: e.ext,
          avoid: [{ s: 2, u: e.L / 2, w: 1.1, k: 0 }],
          roof: { p: r.r(0.9, 1.4), hip: r.p([0, 0.5, 1]) },
        });
      P.door(g, A.S[2], e.L / 2, r, { paint: st.pt, frame: st.tc, stoneC: st.lt, h: 1.95, w: 0.95, v: 0.05 });
      use(A.S[2].at(e.L / 2, 0, 0.8), 0.8);
      const yb = A.RF.at(e.L * 0.2, 0) - 0.5;
      P.chimney(g, e.F, e.L * 0.2, yb, 0, A.RF.ridge - yb + 0.5, r, st.sc);
      continue;
    }
    const a = lo(s),
      e = hi(s),
      mm = wallMap(SF, a, Hz - 0.12, e, Hz - 0.12, 0),
      L = e - a,
      u = gx - a,
      gate = s === gs;
    if (b.k === 'offen' || (b.k === 'rand' && r.is(0.3))) continue;
    if (b.k === 'tor' || b.k === 'mauer') {
      const hh = r.r(1.5, 2.1),
        gw = 1.25;
      for (const [x0, x1] of [
        [0, u - gw - 0.2],
        [u + gw + 0.2, L],
      ])
        if (x1 - x0 > 0.3) {
          const M2 = { at: (x, y, o) => mm.at(x0 + x, y, o) };
          courses(g, M2, x1 - x0, 0, hh, st.sc, r, { t: 0.24 });
          for (let x = 0; x < x1 - x0 - 0.1; x += 0.4) g.hq(M2, x, Math.min(x1 - x0, x + 0.39), x, Math.min(x1 - x0, x + 0.39), hh, hh + 0.14, -0.36, 0.12, vary(r, st.rc, 0.2), 0, -0.05);
        }
      for (const x of [-1, 1]) {
        const c = u + x * (gw + 0.02);
        if (c < 0.1 || c > L - 0.1) continue;
        g.box(at(mm, c, -0.12), 0, -0.05, 0, 0.5, 3.0 - (b.k === 'mauer' ? 0.8 : 0), 0.5, vary(r, st.lt, 0.1));
        if (b.k === 'mauer') g.sphere(mm.at(c, 2.35, -0.12), 0.24, 0.24, 0.24, st.lt);
      }
      if (b.k === 'tor') {
        g.hx(mm, u - gw - 0.4, u + gw + 0.4, 2.75, 2.98, -0.26, 0.02, st.tc);
        for (const x of [-1, 1]) g.beam(mm, u + x * gw, 2.0, u + x * (gw - 0.7), 2.78, 0.13, -0.2, -0.04, st.tc);
        roof(g, SF.sub(gx, 0, Hz - 0.24), { L: 2 * gw + 0.7, D: 0.42, y: 2.98, p: r.r(0.8, 1.3), ov: 0.4, ox: 0.25, kind: st.rk, col: st.rc, mat: 'holz', pc: st.wc, tc: st.tc, seed: 3, winr: 0, sag: 0.05 });
        sign(g, mm.at(u, 2.72, -0.12), at(mm, 0).r, r.i(6), st, r);
      }
    } else {
      // Bretterzaun, Lücke am Eingang
      for (let x = 0.05; x < L; x += 0.21) {
        if (gate && Math.abs(x - u) < 1.3) continue;
        const v1 = 1.05 + r() * 0.12;
        g.hq(mm, x, x + 0.16, x + 0.05, x + 0.11, 0, v1, -0.05, 0, vary(r, st.wc, 0.2));
      }
      for (const [x0, x1] of gate
        ? [
            [0, u - 1.3],
            [u + 1.3, L],
          ]
        : [[0, L]])
        if (x1 - x0 > 0.2) for (const y of [0.3, 0.8]) g.hx(mm, x0, x1, y, y + 0.09, -0.12, -0.05, st.tc);
    }
  }
  // Schild am Eingang
  if (front !== 'tor') {
    const c = gx + (gx > 0 ? -1 : 1) * 1.75,
      F = GF.sub(c, 0, gz - 0.35),
      r = R(40),
      hh = 3.1;
    g.box(F, 0, -0.1, 0, 0.42, 0.45, 0.42, vary(r, st.lt, 0.1));
    g.box(F, 0, 0, 0, 0.17, hh, 0.17, st.tc);
    g.box(F, 0.5, hh - 0.3, 0, 1.2, 0.12, 0.12, st.tc);
    g.tube(F.p(0, hh - 0.85, 0), F.p(0.55, hh - 0.25, 0), 0.05, st.tc, 4);
    sign(g, F.p(0.68, hh - 0.32, 0), F.r, r.i(6), st, r);
    if (r.is(0.6)) flag(g, F, 0, hh, 0, st.pt, r, { h: 1.2, l: 1, w: 0.5 });
    use([F.x, 0, F.z], 0.6);
    if (front === 'offen' && r.is(0.7)) bunting(g, F.p(0, hh - 0.1, 0), m.at(du, Math.min(H.y, 5) - 0.3, gal ? 1.4 : 0.2), r, [st.pt, LINEN, GOLD]);
  }
  // Hof einrichten
  const r = R(50),
    things = [
      [1.35, (F) => mini.table(g, F, r)],
      [1.35, (F) => mini.table(g, F, r)],
      [1.3, (F) => (r.is(0.5) ? DECO.well(g, sfr(F, 0.8), r) : courtTree(g, F, 4.2, r))],
      [1.05, (F) => barrels(g, F, r)],
      [1.5, (F) => DECO.cart(g, sfr(F, 0.9), r)],
      [1.35, (F) => mini.table(g, F, r)],
      [0.8, (F) => (mini.crate(g, F, r), mini.sack(g, F.sub(0.6, 0, 0.1), r))],
      [0.9, (F) => mini.hay(g, sfr(F, 0.8), r)],
    ];
  for (const [m0, fn] of things)
    for (let i = 0; i < 14; i++) {
      if (X1 - X0 < 2 * m0 || Z1 - Z0 < 2 * m0) break;
      const p = f.p(r.r(X0 + m0, X1 - m0), 0.05, r.r(Z0 + m0, Z1 - m0));
      if (!C(p, m0)) continue;
      use(p, m0);
      fn(new Frame(p[0], p[1], p[2], f.r + (r.i(4) * Math.PI) / 2 + r.r(-0.3, 0.3)));
      break;
    }
  g.out.door = GF.p(gx, 0, gz + 0.8);
  g.out.top = y0 + H.RF.ridge + 0.6;
  return g;
}
// ---------- Schmiede ----------
// Großer gemauerter Schornstein mit Rauchfang
function stack(g, f, x, y, z, w, h, r, c, hood = 0) {
  let b = 0;
  const N = Math.round(h / 0.3);
  for (let i = 0; i < N; i++) {
    const t = (i * 0.3) / Math.max(0.1, hood),
      s = hood && t < 1 ? w * lerp(1.7, 1, t) : w * (1 - (i / N) * 0.12);
    const n = 2;
    for (let a = 0; a < n; a++)
      for (let e = 0; e < n; e++) g.box(f, x + (a - 0.5) * s * 0.5 + r() * 0.03, y + b, z + (e - 0.5) * s * 0.5 + r() * 0.03, s * 0.52, 0.29, s * 0.52, vary(r, c, 0.2));
    b += 0.3;
  }
  g.box(f, x, y + b, z, w * 1.2, 0.14, w * 1.2, vary(r, PAL.stone[1], 0.1));
  g.box(f, x, y + b + 0.14, z, w * 0.6, 0.12, w * 0.6, P.DARK);
  for (const a of [-1, 1]) for (const e of [-1, 1]) g.box(f, x + a * w * 0.42, y + b + 0.14, z + e * w * 0.42, 0.16, 0.34, 0.16, vary(r, c, 0.15));
  g.box(f, x, y + b + 0.46, z, w * 1.14, 0.09, w * 1.14, vary(r, PAL.stone[3], 0.1));
  g.out.smoke.push(f.p(x, y + b + 0.6, z), f.p(x + 0.12, y + b + 0.9, z));
}
function tools(g, m, u, v, r, L = 1.7) {
  // Werkzeugleiste an der Wand
  g.hx(m, u - L / 2, u + L / 2, v, v + 0.1, 0.0, 0.09, PAL.wood[0]);
  for (let x = u - L / 2 + 0.14; x < u + L / 2 - 0.05; x += r.r(0.2, 0.32)) {
    const k = r.i(5),
      s = r.r(0.4, 0.62);
    if (k === 0) g.arc(m, x, v - 0.12, 0.07, 0.115, Math.PI - 0.5, TAU + 0.5, 6, 0.06, 0.1, hex(0x7c8288));
    else {
      g.hx(m, x - 0.018, x + 0.018, v - s, v, 0.07, 0.105, k === 4 ? IRON : PAL.wood[1]);
      if (k === 1) g.hx(m, x - 0.1, x + 0.1, v - s, v - s + 0.1, 0.05, 0.14, IRON);
      if (k === 2) for (const e of [-1, 1]) g.beam(m, x, v - s * 0.5, x + e * 0.05, v - s, 0.03, 0.07, 0.1, IRON);
      if (k === 3) g.hq(m, x - 0.05, x + 0.05, x - 0.1, x + 0.1, v - s, v - s + 0.16, 0.06, 0.12, hex(0x7c8288));
    }
  }
}
function forge(g, f, r, st, top) {
  // Esse: Herd, Glut, Rauchfang bis über das Dach. Blick nach +z
  const c = r.is(0.5) ? PAL.ziegel[r.i(5)] : st.sc;
  for (const m of rectSides(f, 0.85, 0.6, 0)) P.stone(g, m, m.L, 0, 0.85, m === null ? [] : [], st.sc, r, { row: 0.21, len: 0.36, t: 0.2 });
  g.box(f, 0, 0.8, 0, 1.78, 0.1, 1.28, vary(r, st.lt, 0.1));
  g.arc(wallMap(f, -0.85, 0.6, 0.85, 0.6, 0), 0.85, 0.12, 0.26, 0.4, 0, Math.PI, 7, 0, 0.09, () => vary(r, st.lt, 0.15));
  g.box(f, 0, 0.0, 0.52, 0.5, 0.36, 0.14, P.DARK);
  g.box(f, 0, 0.9, 0.06, 1.0, 0.07, 0.72, hex(0xff6a18), K.fire);
  for (let i = 0; i < 16; i++) {
    const a = r() * TAU,
      R = 0.25 + r() * 0.28;
    rough(g, ...f.p(Math.sin(a) * R * 1.5, 0.93, 0.06 + Math.cos(a) * R), 0.17, hex(0x2a2320), r, 0.6);
  }
  for (let i = 0; i < 12; i++) g.leaf(f.p(r.r(-0.3, 0.3), 1.05 + r() * 0.22, 0.06 + r.r(-0.18, 0.18)), 0.24, [0, 1, 0], r.p([hex(0xffa028), hex(0xff6a12), hex(0xffd45a)]), K.fire);
  // Rauchfang auf Stützen
  for (const x of [-0.75, 0.75]) g.box(f, x, 0.9, -0.42, 0.2, 1.0, 0.24, vary(r, c, 0.12));
  g.box(f, 0, 0.9, -0.5, 1.6, 1.0, 0.16, vary(r, P.DARK, 0.2));
  g.hx(boxMap(f), -0.92, 0.92, 1.82, 2.0, -0.62, 0.52, st.tc);
  stack(g, f, 0, 2.0, -0.08, 0.92, top - 2.0, r, c, 1.1);
  g.out.lamps.push([...[f.p(0, 0, 1)].flatMap((p) => [p[0], p[2]]), 5.5]);
  g.out.fire.push([...f.p(0, 1.15, 0.5), 1]);
}
function anvil(g, f, r) {
  g.cyl(f, 0, 0, 0, 0.3, 0.26, 0.5, 9, vary(r, PAL.wood[1], 0.1));
  g.cyl(f, 0, 0.3, 0, 0.29, 0.285, 0.06, 9, IRON, 0, false);
  const c = hex(0x4a4d52),
    m = boxMap(f);
  g.hq(m, -0.16, 0.16, -0.09, 0.09, 0.5, 0.62, -0.1, 0.1, c);
  g.hx(m, -0.26, 0.22, 0.62, 0.76, -0.11, 0.11, c);
  g.hex8([f.p(0.22, 0.66, -0.09), f.p(0.52, 0.73, -0.01), f.p(0.52, 0.76, -0.01), f.p(0.22, 0.76, -0.09), f.p(0.22, 0.66, 0.09), f.p(0.52, 0.73, 0.01), f.p(0.52, 0.76, 0.01), f.p(0.22, 0.76, 0.09)], c);
  g.box(f, -0.05, 0.765, 0, 0.36, 0.03, 0.05, hex(0xff7a1e), K.fire);
  g.beam(m, -0.1, 0.82, 0.32, 0.92, 0.04, 0.05, 0.09, PAL.wood[0]);
  g.hx(m, -0.2, -0.08, 0.77, 0.89, 0.02, 0.12, IRON);
}
function bellows(g, f, r) {
  const c = hex(0x7a3f26);
  for (let i = 0; i < 4; i++) g.box(f, 0, 0.62 + i * 0.09, -0.35 + i * 0.02, 0.62 - (i % 2) * 0.08, 0.09, 0.8, vary(r, i % 2 ? c : c.map((v) => v * 0.7), 0.08));
  for (const y of [0.56, 0.98]) g.box(f, 0, y, -0.35, 0.68, 0.06, 0.9, PAL.wood[1]);
  g.tube(f.p(0, 0.78, 0.1), f.p(0, 0.86, 0.55), 0.05, IRON, 6);
  for (const x of [-0.28, 0.28]) g.box(f, x, 0, -0.35, 0.09, 0.6, 0.6, PAL.timber[1]);
  g.tube(f.p(0, 1.04, -0.7), f.p(0, 1.8, -0.9), 0.03, PAL.wood[0], 4);
}
export function smithy(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 9, ...a),
    q = R(1),
    st = style(it, R, { roofs: ['schindel', 'ziegel', 'schiefer', 'stroh', 'ziegel'], stone: 0.6 }),
    near = toPath(it, ctx),
    gs = near ? near.s : 0,
    w0 = gs % 2 ? it.d : it.w,
    d = gs % 2 ? it.w : it.d,
    y0 = ctx.y0,
    F0 = new Frame(it.x, y0, it.z, (it.rot || 0) + (gs * Math.PI) / 2),
    shed = w0 > 5.6 && R(17).is(0.5) ? (R(18).is(0.5) ? 1 : -1) : 0,
    w = shed ? w0 - 1.7 : w0,
    F = F0.sub(-shed * 0.85, 0, 0),
    h = clamp(it.h || 1, 1, 4),
    mats = st.stone ? ['stein', q.p(['fach', 'stein', 'holz'])] : [q.p(['holz', 'fach', 'stein']), 'fach'],
    fh = 2.65,
    lt = () => vary(q, st.lt, 0.12);
  // Bauform: Vordach, halb offenes Haus, offene Halle, Giebel zur Straße
  let kind = it.form || q.p(['vordach', 'halb', 'halle', 'giebel', 'bogen', 'vordach', 'halb', 'bogen', 'giebel']);
  if (kind === 'halb' && w < 5) kind = 'vordach';
  if (h > 1 && kind === 'halle') kind = q.p(['halb', 'giebel', 'bogen']);
  base(g, F0, w0, d, ctx.ymin, y0, st.sc, R(2));
  const sd = q.is(0.5) ? 1 : -1,
    post = (x, z, y1, c = 0.18) => {
      g.box(F, x, -0.02, z, c + 0.16, 0.24, c + 0.16, lt());
      g.box(F, x, 0.2, z, c, y1 - 0.2, c, vary(q, st.tc, 0.1));
    },
    brace = (x, z, y, dx, dz) => g.tube(F.p(x, y - 0.75, z), F.p(x + dx * 0.65, y - 0.06, z + dz * 0.65), 0.06, st.tc, 4);
  let work, back, RF, top, FX;
  const sub = (...a) => R(10, ...a);
  if (kind === 'vordach' || kind === 'giebel') {
    const bd = kind === 'giebel' ? d * 0.42 : d * q.r(0.48, 0.6),
      W = kind === 'giebel' ? w : w * (q.is(0.5) ? 1 : 0.94),
      open = d - bd,
      B = F.sub(0, 0, -d / 2 + bd / 2),
      dx = -sd * W * 0.28;
    if (kind === 'vordach') {
      const wg = wing(g, B, { L: W, D: bd, n: h, fh, st, R: sub, ctx, mats, avoid: [{ s: 0, u: W / 2 + dx, w: 1.1, k: 0 }, { s: 0, u: W / 2 + sd * W * 0.22, w: 2.4, k: 0 }], roof: { p: q.r(1, 1.5), hip: q.p([0, 0.5, 1]) } });
      const m = wg.S[0],
        ye = 2.05,
        yt = Math.min(fh - 0.02, 2.62) + (h > 1 ? 0.25 : 0),
        n = Math.max(2, Math.round(W / 2.4)),
        curl = q.is(0.3);
      for (let i = 0; i <= n; i++) {
        const x = lerp(-W / 2 + 0.12, W / 2 - 0.12, i / n);
        post(x, d / 2 - 0.16, ye);
        for (const e of [-1, 1]) if ((e > 0 && i < n) || (e < 0 && i > 0)) brace(x, d / 2 - 0.16, ye, e, 0);
      }
      g.box(F, 0, ye - 0.02, d / 2 - 0.16, W, 0.16, 0.16, st.tc);
      for (let i = 0; i <= n * 2; i++) {
        const u = lerp(0.1, W - 0.1, i / (n * 2));
        g.tube(m.at(u, yt - 0.12, 0), m.at(u, ye + 0.1, open - 0.1), 0.05, st.tc, 4);
      }
      lean(g, m, -0.25, W + 0.25, yt + 0.1, ye - 0.02 - (curl ? 0.12 : 0), open + 0.38, st, R(11), {});
      P.door(g, m, W / 2 + dx, q, { paint: st.pt, frame: st.tc, arch: mats[0] === 'stein', stoneC: st.lt, h: 1.85, w: 0.95 });
      RF = wg.RF;
      FX = B;
      top = RF.ridge + q.r(0.5, 1.2);
      work = F.sub(sd * W * 0.22, 0, -d / 2 + bd + 0.72);
      back = m;
      if (q.is(0.5)) dormer(g, B, RF, -sd * W * 0.22, 1, bd / 2, st, R(12), ctx);
    } else {
      // Giebel vorn, Obergeschoss über der offenen Werkstatt
      const n = Math.max(h, 1),
        A = F.sub(0, 0, 0, Math.PI / 2);
      const body = rectSides(B, W / 2, bd / 2, 0);
      body.forEach((m, s) => (mats[0] === 'stein' ? P.stone(g, m, m.L, 0, fh, [], st.sc, R(13, s)) : P.boards(g, m, m.L, 0, fh, [], st.wc, R(13, s))));
      for (const x of w > 4.8 ? [-1, -0.33, 0.33, 1] : [-1, 1]) post(x * (W / 2 - 0.13), d / 2 - 0.16, fh, 0.22);
      for (const x of [-1, 1]) {
        post(x * (W / 2 - 0.13), d / 2 - 0.16 - open / 2, fh, 0.2);
        brace(x * (W / 2 - 0.13), d / 2 - 0.16, fh, -x, 0);
        brace(x * (W / 2 - 0.13), d / 2 - 0.16, fh, 0, -1);
        g.box(F, x * (W / 2 - 0.13), fh - 0.2, 0, 0.2, 0.22, d, st.tc);
      }
      g.box(F, 0, fh - 0.2, d / 2 - 0.16, W, 0.22, 0.22, st.tc);
      g.box(F, 0, fh - 0.02, 0, W, 0.06, d, st.wc);
      const wg = n > 1 ? wing(g, A, { L: d, D: W, n: n - 1, fh, y: fh, st, R: sub, ctx, mats: ['fach'], roof: { p: q.r(1, 1.5), hip: q.p([0, 0.5]) } }) : null;
      RF = wg
        ? wg.RF
        : roof(g, A, { L: d, D: W / 2, y: fh, p: q.r(1.05, 1.5), kind: st.rk, col: st.rc, hip: q.p([0, 0.5]), mat: mats[0] === 'holz' ? 'holz' : 'fach', pc: mats[0] === 'holz' ? st.wc : st.pc, tc: st.tc, seed: it.seed, style: st.bs });
      FX = A;
      top = RF.ridge + q.r(0.4, 0.9);
      work = F.sub(sd * W * 0.2, 0, -d / 2 + bd + 0.72);
      back = body[0];
      P.door(g, back, W / 2 - sd * W * 0.3, q, { paint: st.pt, frame: st.tc, arch: mats[0] === 'stein', stoneC: st.lt, h: 1.85, w: 0.9 });
    }
  } else if (kind === 'halb' || kind === 'bogen') {
    // Wohnteil und offene Werkstatt unter einem Dach, oder ganz gemauert mit Bögen zur Straße
    const arches = kind === 'bogen',
      hw = arches ? 0 : w * q.r(0.42, 0.5),
      B = F.sub((-sd * (w - hw)) / 2, 0, 0),
      ow = w - hw,
      ox = (sd * hw) / 2,
      S = rectSides(B, hw / 2, d / 2, 0),
      S1 = rectSides(F, w / 2, d / 2, 0);
    if (!arches) S.forEach((m, s) => {
      const r = R(14, s),
        mm = mats[0];
      mm === 'stein' ? P.stone(g, m, m.L, 0, fh, [], st.sc, r) : mm === 'holz' ? P.boards(g, m, m.L, 0, fh, [], st.wc, r) : P.plaster(g, m, m.L, 0, fh, [], st.pc, r);
      if (mm === 'fach') P.timber(g, m, m.L, fh, [0, 1].map((i) => ({ w: m.L / 2, blank: !!(i || s === 0), sill: 0.92 })), st.tc, r, st.bs);
      const c = m.at(m.L * 0.27, 1.3, 0.7);
      if (s && !ctx.hit(...c)) P.win(g, m, m.L * 0.27, 1, 0.72, 1, r, { sh: mm === 'stein' ? 0.075 : 0, frame: mm === 'stein' ? st.lt : st.tc, paint: st.shut ? st.pt : null, kind: 'rect' });
    });
    if (!arches) P.door(g, S[0], hw / 2, q, { paint: st.pt, frame: st.tc, arch: mats[0] === 'stein', stoneC: st.lt, h: 1.95 });
    const bm = wallMap(F, ox + ow / 2, -d / 2, ox - ow / 2, -d / 2, 0),
      bk = wallMap(F, ox - ow / 2, -d / 2 + 0.02, ox + ow / 2, -d / 2 + 0.02, 0);
    courses(g, bm, ow, 0, fh, st.sc, R(15), { t: 0.3 });
    const px = ox + sd * (ow / 2 - 0.13),
      n = Math.max(1, Math.round(d / 2.6)),
      stoneP = q.is(0.35);
    if (arches) {
      arcade(g, S1[0], w, { bay: w / Math.max(1, Math.round(w / q.r(2.2, 3.2))), e: q.p([0, 0, 0.1]), fill: 0.8, top: fh - 0.3, par: 0, style: 'pfeiler', col: st.sc, lt: st.lt, r: R(19), t: 0.4 });
      for (const s of [1, 3]) {
        const A = mkArch(0.8),
          m = S1[s];
        courses(g, m, m.L, 0, fh, st.sc, R(15, s), { t: 0.32, ops: [{ u: m.L * 0.5, half: (v) => (v < 0.95 ? 0 : A.half(v - 1.7)) }] });
        A.ring(g, m, m.L * 0.5, 1.7, 0.2, -0.38, 0.12, lt);
        g.hx(m, m.L * 0.5 - 0.55, m.L * 0.5 + 0.55, 0.83, 0.95, -0.38, 0.16, lt());
      }
    }
    for (let i = 1; i <= n && !arches; i++) {
      const z = lerp(-d / 2, d / 2 - 0.15, i / n);
      stoneP ? g.box(F, px, 0, z, 0.5, fh - 0.18, 0.5, lt()) : post(px, z, fh - 0.18, 0.2);
      if (!stoneP && !arches) brace(px, z, fh - 0.15, 0, -1);
    }
    if (!stoneP) brace(px, d / 2 - 0.15, fh - 0.15, -sd, 0);
    if (q.is(0.5) && !arches) for (const m of [wallMap(F, px, d / 2 - 0.1, px, -d / 2, 0)]) courses(g, sd > 0 ? m : wallMap(F, px, -d / 2, px, d / 2 - 0.1, 0), d - 0.1, 0, 0.85, st.sc, R(16), { t: 0.3 });
    g.box(F, px, fh - 0.2, 0, 0.2, 0.2, d, st.tc);
    g.box(F, ox, fh - 0.2, d / 2 - 0.15, ow, 0.2, 0.2, st.tc);
    g.box(F, 0, fh - 0.02, 0, w, 0.06, d, st.wc);
    const long = w >= d * 0.8,
      A = long ? F : F.sub(0, 0, 0, Math.PI / 2),
      wg =
        h > 1
          ? wing(g, A, { L: long ? w : d, D: long ? d : w, n: h - 1, fh, y: fh, st, R: sub, ctx, mats: [mats[1]], roof: { p: q.r(1, 1.45), hip: q.p([0, 0.5, 1]) } })
          : null;
    RF = wg
      ? wg.RF
      : roof(g, A, { L: long ? w : d, D: (long ? d : w) / 2, y: fh, p: q.r(0.95, 1.4), kind: st.rk, col: st.rc, hip: q.p([0, 0.5, 1]), sag: q.r(0, 0.15), mat: 'holz', pc: st.wc, tc: st.tc, seed: it.seed, winr: 0 });
    FX = A;
    top = RF.ridge + q.r(0.4, 1);
    work = F.sub(ox, 0, -d / 2 + 0.75);
    back = bk;
  } else {
    // Offene Halle mit Rückwand
    const bm = wallMap(F, w / 2, -d / 2, -w / 2, -d / 2, 0);
    courses(g, bm, w, 0, fh, st.sc, R(15), { t: 0.32 });
    if (q.is(0.5)) courses(g, sd > 0 ? wallMap(F, w / 2 - 0.02, 0.1 * d, w / 2 - 0.02, -d / 2, 0) : wallMap(F, -w / 2 + 0.02, -d / 2, -w / 2 + 0.02, 0.1 * d, 0), d * 0.6, 0, fh, st.sc, R(16), { t: 0.32 });
    const nx = Math.max(1, Math.round(w / 2.7)),
      nz = Math.max(1, Math.round(d / 2.7));
    for (let i = 0; i <= nx; i++)
      for (let j = 1; j <= nz; j++) {
        if (i && i < nx && j < nz) continue;
        const x = lerp(-w / 2 + 0.15, w / 2 - 0.15, i / nx),
          z = lerp(-d / 2, d / 2 - 0.15, j / nz);
        post(x, z, fh - 0.15, 0.2);
        if (j === nz) for (const e of [-1, 1]) if ((e > 0 && i < nx) || (e < 0 && i)) brace(x, z, fh - 0.12, e, 0);
        if (!i || i === nx) brace(x, z, fh - 0.12, 0, -1);
      }
    for (const s of [-1, 1]) g.box(F, s * (w / 2 - 0.15), fh - 0.17, 0, 0.2, 0.2, d, st.tc);
    g.box(F, 0, fh - 0.17, d / 2 - 0.15, w, 0.2, 0.2, st.tc);
    const long = w >= d,
      A = long ? F : F.sub(0, 0, 0, Math.PI / 2);
    RF = roof(g, A, { L: long ? w : d, D: (long ? d : w) / 2, y: fh, p: q.r(0.8, 1.25), kind: st.rk, col: st.rc, hip: q.p([1, 1, 0.5]), mat: 'holz', pc: st.wc, tc: st.tc, seed: it.seed, winr: 0 });
    FX = A;
    top = RF.ridge + q.r(0.4, 0.9);
    work = F.sub(sd * w * 0.12, 0, -d / 2 + 0.95);
    back = wallMap(F, -w / 2, -d / 2 + 0.02, w / 2, -d / 2 + 0.02, 0);
  }
  if (shed) {
    // Schuppen an der Seite für Holz und Kohle
    const m = rectSides(F, w / 2, d / 2, 0)[shed > 0 ? 1 : 3],
      a = m.L * q.r(0, 0.2),
      b = m.L * q.r(0.78, 1),
      t = R(24),
      yh = Math.min(fh - 0.15, 2.5);
    lean(g, m, a, b, yh, 1.75, 1.75, st, t, { kind: t.is(0.5) ? 'schindel' : st.rk, ...(t.is(0.5) ? {} : { kind: 'schindel', col: PAL.schindel[t.i(5)] }) });
    for (let i = 0; i <= 2; i++) {
      const u = lerp(a + 0.12, b - 0.12, i / 2);
      g.hx(m, u - 0.08, u + 0.08, 0, 1.85, 1.38, 1.54, st.tc);
      if (kind === 'giebel' || kind === 'halle') g.hx(m, u - 0.08, u + 0.08, 0, yh, -0.1, 0.06, st.tc);
    }
    g.hx(m, a, b, 1.76, 1.9, 1.38, 1.54, st.tc);
    if (t.is(0.6)) P.boards(g, { at: (u, v, o) => m.at(a + u, v, o + 1.42) }, (b - a) * 0.5, 0, 1.7, [], st.wc, t);
    for (let i = 0; i < 3; i++) mini[t.p(['logs', 'logs', 'crate', 'sack', 'barrel'])](g, at(m, lerp(a + 0.6, b - 0.6, i / 2), 0.7), t);
  }
  forge(g, work, R(20), st, top);
  const r = R(21);
  paving(g, F0, -w0 / 2, w0 / 2, -d / 2, d / 2, 0.03, mixc(st.sc, hex(0x6d5a48), 0.5), r, 0.55);
  bellows(g, work.sub(-sd * 1.35, 0, 0.1, (sd * Math.PI) / 2), r);
  const front = d / 2 - (work.p(0, 0, 0), 0),
    wz = local({ x: F.x, z: F.z, rot: F.r }, work.x, work.z);
  anvil(g, F.sub(wz[0] + r.r(-0.3, 0.3), 0, clamp(wz[1] + 1.5, -9, d / 2 - 0.35), r.r(-0.4, 0.4)), r);
  // Abschreckfass
  const bf = F.sub(clamp(wz[0] + sd * 1.25, -w / 2 + 0.5, w / 2 - 0.5), 0, wz[1] + 0.5);
  mini.barrel(g, bf, r);
  g.cyl(bf, 0, 0.7, 0, 0.2, 0.2, 0.07, 8, hex(0x2f6f78));
  const bu = clamp(wz[0] - sd * 1.9 + back.L / 2 + (kind === 'halb' ? 0 : 0), 0.9, back.L - 0.9);
  if (Math.abs(bu - (wz[0] + back.L / 2)) > 1.2 || kind === 'halb') tools(g, back, kind === 'halb' ? back.L * (sd > 0 ? 0.8 : 0.2) : bu, 2.05, r, Math.min(1.6, back.L * 0.36));
  // Hufeisen am Balken
  const bmF = wallMap(F, -w / 2, d / 2 - 0.05, w / 2, d / 2 - 0.05, 0);
  for (let u = w * 0.3; u < w * 0.7; u += 0.36) g.arc(bmF, u, kind === 'vordach' ? 2.1 : fh - 0.12, 0.06, 0.1, -0.6, Math.PI + 0.6, 6, 0.02, 0.06, hex(0x868c92));
  // Schild
  {
    const m = kind === 'halb' ? wallMap(F, -w / 2, d / 2, w / 2, d / 2, 0) : bmF,
      u = kind === 'halb' ? w / 2 - sd * (w / 2 - 0.5) : w / 2 - sd * (w / 2 - 0.3),
      v = kind === 'giebel' ? 2.35 : 2.12;
    g.tube(m.at(u, v, -0.1), m.at(u, v, 1.0), 0.035, IRON, 4);
    g.tube(m.at(u, v - 0.4, 0), m.at(u, v, 0.55), 0.025, IRON, 4);
    sign(g, m.at(u, v, 0.62), F.r + Math.PI / 2, 6, st, r);
  }
  // Vor der Werkstatt
  const yard = [
      (e) => mini.wheel(g, e.sub(0, 0, 0, 0.3), r, 0.46),
      (e) => {
        // Schleifstein
        g.arc(boxMap(e), 0, 0.62, 0.03, 0.36, 0, TAU, 12, -0.06, 0.06, hex(0x9b978c));
        for (const z of [-0.16, 0.16]) for (const x of [-0.3, 0.3]) g.tube(e.p(x, 0, z), e.p(0, 0.62, z), 0.035, PAL.wood[1], 4);
        g.tube(e.p(0, 0.62, -0.25), e.p(0, 0.62, 0.3), 0.03, IRON, 5);
      },
      (e) => {
        // Kohlenhaufen
        for (let i = 0; i < 26; i++) {
          const a = r() * TAU,
            R = r() * 0.55;
          rough(g, ...e.p(Math.sin(a) * R, (0.55 - R) * 0.6, Math.cos(a) * R), r.r(0.16, 0.26), hex(0x26221f), r);
        }
        g.beam(boxMap(e), 0.3, 0.1, 0.75, 1.1, 0.05, 0.3, 0.35, PAL.wood[0]);
      },
      (e) => {
        // Fass mit Klingen
        mini.barrel(g, e, r);
        for (let i = 0; i < 5; i++) g.tube(e.p(r.r(-0.1, 0.1), 0.6, r.r(-0.1, 0.1)), e.p(r.r(-0.28, 0.28), 1.35, r.r(-0.28, 0.28)), 0.022, i % 2 ? hex(0xb8bec4) : PAL.wood[0], 4);
      },
      (e) => mini.crate(g, e, r),
      (e) => trough(g, e, r),
      (e) => mini.logs(g, e, r),
    ].sort(() => r() - 0.5),
    fm = wallMap(F, -w / 2, d / 2, w / 2, d / 2, 0),
    ny = Math.max(2, Math.round(w / 1.8));
  for (let i = 0; i < ny; i++) {
    const u = ((i + 0.5) * w) / ny + r.r(-0.2, 0.2),
      p = fm.at(u, 0, 0.75);
    if (!ctx.free(p[0], p[2]) || (kind !== 'halle' && Math.abs(u - w / 2 + sd * w * 0.28) < 0.8)) continue;
    const y = ctx.h(p[0], p[2]);
    if (y < WL + 0.2 || Math.abs(y - y0) > 1) continue;
    yard[i % yard.length](new Frame(p[0], y, p[2], F.r + r.r(-0.3, 0.3)));
  }
  P.lantern(g, fm, w * (sd > 0 ? 0.86 : 0.14), kind === 'vordach' ? 1.35 : 1.75, r);
  if (h > 1 && FX && R(23).is(0.5)) flag(g, F, w / 2 - 0.1, fh, d / 2, st.pt, r);
  g.out.door = F.p(0, 0, d / 2 + 0.8);
  g.out.top = y0 + top + 0.4;
  return g;
}
// ---------- Markthalle ----------
const GOODS = [hex(0xcf3a2c), hex(0x86a83c), hex(0xe58a2b), hex(0xe9d9a0), hex(0x7a4a86), hex(0xb9c96a)];
export function counter(g, f, r, st) {
  const w = r.r(1.5, 2.1),
    k = r.i(5);
  g.box(f, 0, 0.72, 0, w, 0.08, 0.8, vary(r, st.wc, 0.12));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(f, x * (w / 2 - 0.12), 0, z * 0.3, 0.09, 0.72, 0.09, st.tc);
  if (r.is(0.6)) {
    const c = r.p(CLOTHS);
    cloth(g, (u, v) => f.p((u - 0.5) * w, 0.79 - v * 0.6, 0.42), 8, 3, (i) => (i % 2 ? c : LINEN), f.p(0, 0.8, 0.42), (u, v) => v * 0.3);
  }
  if (k === 0)
    for (let i = 0; i < 4; i++) {
      const c = r.p(GOODS),
        x = -w / 2 + 0.25 + (i * (w - 0.5)) / 3;
      g.cyl(f, x, 0.8, 0, 0.17, 0.21, 0.13, 8, vary(r, hex(0xb98d50), 0.12));
      for (let j = 0; j < 7; j++) g.sphere(f.p(x + r.r(-0.11, 0.11), 0.96, r.r(-0.11, 0.11)), 0.075, 0.07, 0.075, vary(r, c, 0.15), 0, 5, 4);
    }
  else if (k === 1) for (let i = 0; i < 6; i++) g.sphere(f.p(-w / 2 + 0.2 + i * 0.27, 0.86, r.r(-0.15, 0.15)), 0.13, 0.09, 0.2, vary(r, hex(0xc98842), 0.15), 0, 7, 4);
  else if (k === 2)
    for (let i = 0; i < 6; i++) g.cyl(f, -w / 2 + 0.2 + i * 0.27, 0.8, r.r(-0.18, 0.18), 0.08, 0.12, r.r(0.18, 0.36), 8, vary(r, r.p([PAL.ziegel[2], hex(0x4d7f8a), hex(0xd8cfb8)]), 0.15));
  else if (k === 3) for (let i = 0; i < 6; i++) g.tube(f.p(-w / 2 + 0.2 + i * 0.26, 0.9, -0.32), f.p(-w / 2 + 0.2 + i * 0.26, 0.9, 0.32), 0.1, vary(r, r.p(CLOTHS), 0.1), 7);
  else {
    for (let i = 0; i < 3; i++) g.cyl(f, -w / 3 + (i * w) / 3, 0.8, 0, 0.2, 0.2, 0.13, 10, vary(r, hex(0xe8c96a), 0.1));
    // Waage
    g.tube(f.p(0.2, 0.8, 0.2), f.p(0.2, 1.3, 0.2), 0.02, GOLD, 4);
    g.tube(f.p(-0.05, 1.28, 0.2), f.p(0.45, 1.28, 0.2), 0.015, GOLD, 4);
    for (const x of [-0.05, 0.45]) g.cyl(f, x, 1.05, 0.2, 0.04, 0.1, 0.04, 7, GOLD);
  }
  if (r.is(0.5)) mini.crate(g, f.sub(w / 2 + 0.4, 0, 0, r()), r);
  if (r.is(0.4)) mini.sack(g, f.sub(-w / 2 - 0.3, 0, 0.1), r);
}
export function market(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 10, ...a),
    q = R(1),
    st = style(it, R, { roofs: ['ziegel', 'schiefer', 'schindel', 'ziegel', 'stroh'], stone: 0.3 }),
    swap = it.d > it.w,
    L = swap ? it.d : it.w,
    D = swap ? it.w : it.d,
    y0 = ctx.y0,
    f = new Frame(it.x, y0, it.z, (it.rot || 0) + (swap ? Math.PI / 2 : 0)),
    n = clamp((it.h || 1) - 1, 0, 3),
    H = q.r(2.75, 3.15),
    k = clamp(Math.sqrt((L * D) / 90), 1, 1.35),
    onPath = (x, z, m = 0.2) => {
      const p = f.p(x, 0, z);
      return ctx.paths.some((w) => w.pts.some((s) => hyp(s.x - p[0], s.z - p[2]) < w.w / 2 + m));
    },
    gy = (x, z) => {
      const p = f.p(x, 0, z);
      return ctx.h(p[0], p[2]) - y0;
    },
    stone = st.stone,
    tilt = q.r(0.55, 0.85);
  let free = true;
  // Boden aus Platten, folgt dem Gelände und lässt Wege frei
  const r = R(2);
  for (let x = -L / 2 + 0.35; x < L / 2; x += 0.62)
    for (let z = -D / 2 + 0.35; z < D / 2; z += 0.6) {
      const a = x + r.r(-0.06, 0.06),
        b = z + r.r(-0.06, 0.06);
      if (onPath(a, b, 0.25)) {
        free = false;
        continue;
      }
      if (r.is(0.05)) continue;
      const w = r.r(0.24, 0.31),
        e = r.r(0.23, 0.3);
      g.quad(
        ...[
          [-w, -e],
          [w, -e],
          [w, e],
          [-w, e],
        ].map(([u, v]) => {
          const p = f.p(a + u, 0, b + v);
          return [p[0], ctx.h(p[0], p[2]) + 0.05 + r() * 0.012, p[2]];
        }),
        vary(r, mixc(st.lt, st.sc, 0.5), 0.15),
        0,
        null,
        null,
        [0, 1, 0],
      );
    }
  // Stützen
  const nx = Math.max(2, Math.round(L / q.r(2.1, 3.1))),
    nz = Math.max(1, Math.round(D / 3)),
    ph = R(3).i(3),
    X = (i) => lerp(-L / 2 + 0.2, L / 2 - 0.2, i / nx),
    Z = (j) => lerp(-D / 2 + 0.2, D / 2 - 0.2, j / nz),
    S = rectSides(f, L / 2, D / 2, 0);
  if (stone) {
    const e = q.p([0, 0, 0.12, 0.25]),
      sty = q.p(['pfeiler', 'rund', 'wechsel', 'pfeiler']),
      bay = q.r(1.9, 2.8);
    S.forEach((m, s) => {
      const N = Math.max(1, Math.round(m.L / bay)),
        skip = [];
      for (let i = 0; i <= N; i++) {
        const [x, z] = local({ x: f.x, z: f.z, rot: f.r }, ...((p) => [p[0], p[2]])(m.at((i * m.L) / N, 0, -0.2)));
        if (i && i < N && onPath(x, z, 0.15)) skip.push(i);
      }
      arcade(g, m, m.L, { bay, e, fill: 0.78, top: H - 0.3, par: 0, style: sty, col: st.sc, lt: st.lt, r: R(4, s), t: 0.42, skip });
      for (let i = 0; i <= N; i++) if (!skip.includes(i)) g.box(at(m, clamp((i * m.L) / N, 0.15, m.L - 0.15), -0.2), 0, ctx.ymin - y0 - 0.3, 0, 0.6, y0 - ctx.ymin + 0.36, 0.6, vary(r, st.lt, 0.1));
    });
    if (D > 4.5)
      for (let i = 1; i < nx; i++) {
        if (onPath(X(i), 0)) continue;
        g.cyl(f, X(i), gy(X(i), 0) - 0.1, 0, 0.24, 0.2, H - gy(X(i), 0) - 0.1, 8, vary(r, st.lt, 0.08));
        g.cyl(f, X(i), H - 0.45, 0, 0.2, 0.42, 0.25, 8, st.lt);
      }
  } else {
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const x = X(i),
          z = Z(j),
          inner = i && i < nx && j && j < nz;
        if ((inner && i % 2) || onPath(x, z)) continue;
        const b = gy(x, z),
          w = 0.24;
        g.box(f, x, b - 0.4, z, 0.5, 0.75, 0.5, vary(r, st.lt, 0.12));
        if (ph === 1) {
          g.cyl(f, x, b + 0.35, z, 0.17, 0.13, H - b - 0.5, 8, vary(r, st.tc, 0.1));
          g.box(f, x, H - 0.32, z, 0.4, 0.14, 0.4, st.tc);
        } else {
          g.box(f, x, b + 0.35, z, w, H - b - 0.5, w, vary(r, st.tc, 0.1));
          if (ph === 2) for (const y of [0.6, 1.0]) g.box(f, x, b + y, z, w + 0.08, 0.08, w + 0.08, st.tc);
        }
        // Gebogene Kopfbänder
        for (const [dx, dz] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          if ((dx > 0 && i === nx) || (dx < 0 && !i) || (dz > 0 && j === nz) || (dz < 0 && !j)) continue;
          let p = null;
          for (let s = 0; s <= 3; s++) {
            const a = (s / 3) * (Math.PI / 2),
              u = (1 - Math.cos(a)) * tilt,
              v = H - 0.16 - (1 - Math.sin(a)) * tilt * 1.15,
              e = f.p(x + dx * (0.08 + u), v, z + dz * (0.08 + u));
            if (p) g.tube(p, e, 0.06, st.tc, 4);
            p = e;
          }
        }
      }
  }
  for (const s of S) g.hx(s, -0.05, s.L + 0.05, H - 0.2, H, -0.32, -0.06, vary(r, st.tc, 0.1));
  for (let i = 0; i <= nx; i++) g.box(f, X(i), H - 0.2, 0, 0.18, 0.2, D - 0.3, vary(r, st.tc, 0.1));
  let RF, top;
  if (n) {
    for (let x = -L / 2 + 0.3; x < L / 2; x += 0.66) g.box(f, x, H - 0.02, 0, 0.13, 0.14, D + 0.5, vary(r, st.tc, 0.15));
    g.box(f, 0, H + 0.1, 0, L, 0.08, D, st.wc);
    const jet = 0.3,
      big = q.is(0.5),
      wg = wing(g, f, {
        L: L + jet * 2,
        D: D + jet * 2,
        n,
        fh: 2.6,
        y: H + 0.14,
        st,
        R: (...a) => R(10, ...a),
        ctx,
        k,
        mats: [q.p(stone ? ['stein', 'putz', 'fach'] : ['fach', 'fach', 'holz'])],
        bay: q.r(1.2, 1.7),
        dens: 0.88,
        roof: { p: q.r(1.1, 1.6), hip: q.p([0, 0.5, 1]) },
      });
    RF = wg.RF;
    if (big)
      for (const s of [1, -1]) {
        const N = Math.max(1, Math.round(L / 4));
        for (let i = 0; i < N; i++) if (R(12, i, s + 1).is(0.8)) dormer(g, f, RF, ((i + 0.5) / N - 0.5) * L * 0.8 * s, s, D / 2 + jet, st, R(13, i, s + 1), ctx);
      }
    // Treppe an der Seite, wo Platz ist
    const m = S[q.is(0.5) ? 0 : 2],
      l = Math.min(m.L - 0.6, 3.9),
      p = m.at(m.L - 0.5 - l / 2, 0, 0.8);
    if (ctx.free(p[0], p[2], 0.6) && D > 0) {
      steps(g, m, m.L - 0.3 - l, m.L - 1.3, ctx.h(p[0], p[2]) - y0, H + 0.2, 0.38, 1.3, st, r);
      g.hx(m, m.L - 1.35, m.L - 0.2, H + 0.1, H + 0.2, 0.25, 1.3, st.wc);
      railing(g, m, m.L - 1.3, m.L - 0.2, H + 0.2, 1.3, st, 0);
      g.hx(m, m.L - 0.36, m.L - 0.2, ctx.h(p[0], p[2]) - y0 - 0.3, H + 1.2, 1.14, 1.3, st.tc);
      P.door(g, { at: (u, v, o) => m.at(u, v, o + 0.3) }, m.L - 0.8, r, { w: 0.85, h: 1.9, paint: st.pt, frame: st.tc, arch: false, v: H + 0.2 });
    }
    top = RF.ridge;
  } else {
    // Offener Dachstuhl in vier Formen
    const form = D > 4.4 ? q.p(['sattel', 'walm', 'doppel', 'quer', 'doppel']) : q.p(['sattel', 'walm', 'quer', 'kruppel']),
      opt = { kind: st.rk, col: st.rc, tc: st.tc, pc: st.wc, mat: 'holz', seed: it.seed, winr: 0 };
    if (form === 'doppel') {
      const run = Math.min(D * 0.3, 2),
        rise = run * q.r(0.75, 1.1),
        F = f.sub(0, 0, 0);
      const inn = rectSides(F, L / 2 - run, D / 2 - run, 0),
        up = q.r(0.45, 0.8);
      inn.forEach((m, s) => {
        lean(g, m, 0, m.L, H + rise, H - 0.12, run + 0.4, st, R(6, s), { ma: -1, mb: -1, k });
        P.boards(g, m, m.L, H + rise - 0.3, H + rise + up, [], st.wc, R(7, s));
        for (let u = 0.6; u < m.L - 0.4; u += 1.2) {
          g.hx(m, u - 0.2, u + 0.2, H + rise + 0.14, H + rise + up - 0.12, 0.03, 0.06, P.DARK);
          g.hx(m, u - 0.26, u + 0.26, H + rise + 0.06, H + rise + 0.14, 0.02, 0.09, st.tc);
        }
      });
      RF = roof(g, f, { ...opt, L: L - 2 * run, D: D / 2 - run, y: H + rise + up, p: q.r(1.1, 1.7), hip: q.p([0, 1, 0.5]), ov: 0.35 }, 1);
      for (let i = 1; i < nx; i++) for (const z of [-1, 1]) if (Math.abs(X(i)) < L / 2 - run) g.box(f, X(i), H - 0.1, z * (D / 2 - run), 0.16, rise + 0.3, 0.16, st.tc);
    } else {
      RF = roof(g, f, { ...opt, L, D: D / 2, y: H, p: q.r(0.95, 1.55), hip: form === 'walm' ? 1 : form === 'kruppel' ? 0.5 : 0, gw: q.is(0.5), sag: q.r(0, 0.2) }, k);
      for (let i = 0; i <= nx; i++) {
        g.tube(f.p(X(i), H, -D / 2 + 0.2), f.p(X(i), RF.ridge - 0.45, 0), 0.07, st.tc, 4);
        g.tube(f.p(X(i), H, D / 2 - 0.2), f.p(X(i), RF.ridge - 0.45, 0), 0.07, st.tc, 4);
      }
      if (form === 'quer') {
        const cw = Math.min(D * 0.5, L * 0.22),
          x = L * q.p([0, 0, -0.22, 0.22]);
        for (const s of [1, -1]) {
          const A = f.sub(x, 0, (s * (D / 2 + 0.25)) / 2, (-s * Math.PI) / 2);
          roof(g, A, { ...opt, L: D / 2 + 0.25, D: cw, y: H, p: clamp(((RF.ridge - H) / (cw + 0.4)) * 0.9, 0.8, 1.9), ov: 0.3, ox: 0.3, ends: [1, 0].map((v, i) => (s > 0 ? v : v)), mat: 'fach', pc: st.pc, style: st.bs }, 1);
        }
      }
    }
    top = RF.ridge;
  }
  // Dachreiter mit Glocke
  if (q.is(0.6)) {
    const s = 0.5,
      A = f.sub(n ? L * q.p([-0.2, 0, 0.2]) : 0, 0, 0),
      y = top - 0.5;
    for (const m of rectSides(A, s, s, y)) {
      P.boards(g, m, 2 * s, -0.4, 0.62, [], st.wc, q);
      for (const u of [0.06, 2 * s - 0.06]) g.hx(m, u - 0.06, u + 0.06, 0.6, 1.5, -0.12, 0.03, st.tc);
      g.hx(m, -0.05, 2 * s + 0.05, 0.58, 0.7, -0.14, 0.07, st.tc);
    }
    bell(g, A.p(0, y + 1.45, 0), 0.55);
    const hh = q.r(0.9, 2.2);
    pyramid(g, A, s + 0.28, y + 1.46, hh, st, R(8), 1, 0.25);
    finial(g, A, 0, y + 1.46 + hh, 0, q, st);
    top = y + 1.6 + hh;
  } else for (const s of RF.re > 0.8 ? [-1, 1] : [1]) if (q.is(0.7)) flag(g, f, s * Math.max(0, RF.re - 0.15), RF.ridge - 0.1, 0, st.pt, R(9, s + 1), { h: 1.3 });
  // Stände unter dem Dach
  const t = R(20),
    cx = Math.max(1, Math.floor((L - 0.6) / 2.6));
  for (let i = 0; i < cx; i++)
    for (const s of D > 4 ? [-1, 1] : [0]) {
      const x = ((i + 0.5) / cx - 0.5) * (L - 0.6) + t.r(-0.2, 0.2),
        z = (s * D) / 4 + t.r(-0.1, 0.1),
        e = R(21, i, s + 1);
      if (!e.is(0.82) || onPath(x, z, 1.0) || onPath(x - 0.9, z, 0.5) || onPath(x + 0.9, z, 0.5)) continue;
      const F = f.sub(x, gy(x, z), z, s < 0 ? Math.PI : 0);
      e.is(0.75) ? counter(g, F, e, st) : e.is(0.5) ? barrels(g, F, e) : [0, 1, 2].forEach((j) => mini[e.p(['sack', 'crate', 'barrel', 'sack'])](g, F.sub((j - 1) * 0.62, 0, e.r(-0.2, 0.2), e()), e));
    }
  for (const i of [0, nx]) if (!onPath(X(i), D / 2 - 0.2)) P.lantern(g, S[0], X(i) + L / 2, 1.75 + gy(X(i), D / 2), t);
  if (t.is(0.6)) for (const s of S.filter((s) => s.L > 4).slice(0, 2)) bunting(g, s.at(0.4, H - 0.35, 0.05), s.at(s.L - 0.4, H - 0.35, 0.05), t, [st.pt, GOLD, LINEN]);
  g.out.top = y0 + top + 0.6;
  return g;
}
// ---------- Ruine ----------
export function creeper(g, m, u, w, topf, r) {
  const c = r.is(0.3) ? hex(0x7d8a2e) : hex(0x3f6a24);
  for (let k = 0; k < 4; k++) {
    let a = u + r.r(-0.3, 0.3) * w,
      v = -0.2;
    while (v < topf(a) - 0.05 && v < 5) {
      v += 0.13;
      a += r.r(-0.15, 0.15);
      const p = m.at(a, v, 0.08),
        q = m.at(a, v, 1.08),
        N = [q[0] - p[0], 0.35, q[2] - p[2]];
      for (let i = 0; i < 4; i++) g.leaf(m.at(a + r.r(-0.35, 0.35), v + r.r(-0.1, 0.1), 0.06 + r() * 0.13), r.r(0.16, 0.27), N, vary(r, c, 0.3));
    }
  }
}
export function ruin(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 11, ...a),
    q = R(1),
    rd = !!it.r,
    w = rd ? it.r * 2 : it.w,
    d = rd ? it.r * 2 : it.d,
    y0 = ctx.y0,
    f = new Frame(it.x, y0, it.z, it.rot || 0),
    sc = PAL.stone[R(2).i(5)],
    lt = mixc(sc, PAL.plaster[3], 0.34),
    H = clamp(it.h || 2, 1, 6) * 1.55 + 0.9,
    lo = ctx.ymin - y0 - 0.5,
    S = it.seed % 997,
    ha = q() * TAU,
    hx = Math.sin(ha),
    hz = Math.cos(ha),
    c = () => vary(q, lt, 0.16),
    ground = (p) => ctx.h(p[0], p[2]);
  // Wie hoch steht die Mauer noch: an einer Ecke hoch, gegenüber fast weg, dazu Risse
  const topAt = (x, z, u) => {
    const t = clamp(0.5 + ((x / w) * hx + (z / d) * hz) * (rd ? 0.95 : 0.85)),
      nz = noise(u * 0.75 + S, S * 0.37),
      n2 = noise(u * 2.3 + S, 3 + S * 0.11);
    let v = H * (0.12 + 0.98 * t * t) * (0.62 + 0.62 * nz) + (n2 - 0.5) * 0.6;
    if (nz < 0.24) v *= 0.25;
    return Math.round(v / 0.27) * 0.27;
  };
  const kind = rd ? 'turm' : it.form || q.p(w * d > 34 ? ['kirche', 'kirche', 'haus', 'burg', 'bogen'] : ['haus', 'burg', 'haus', 'bogen']);
  const rubble = (p, n, s, r, sp = 0.9) => {
    for (let i = 0; i < n; i++) {
      const x = p[0] + r.r(-sp, sp),
        z = p[2] + r.r(-sp, sp);
      if (!ctx.free(x, z, 0.1)) continue;
      rough(g, x, ctx.h(x, z), z, s * r.r(0.5, 1.25), r.is(0.3) ? lt : sc, r);
    }
  };
  // Eine Mauer mit Öffnungen
  const wall = (m, id, opens, { t = 0.5, topf, row = 0.29, len = 0.55 } = {}) => {
    const r = R(10, id),
      ops = opens.map((o) => {
        const A = mkArch(o.w, o.e || 0, o.c || 0),
          sp = o.v + o.h - A.rise;
        return { ...o, A, sp, half: (v) => (v < o.v || v > o.v + o.h ? 0 : A.half(v - sp)) };
      });
    const keep = (u, v) => v <= topf(u) + 0.02;
    courses(g, m, m.L, lo, Math.max(...Array.from({ length: 24 }, (_, i) => topf(((i + 0.5) * m.L) / 24))), sc, r, {
      ops,
      keep: (u, v) => v < 0.1 || keep(u, v),
      t,
      row,
      len,
      step: m.round ? 0.8 : 3,
    });
    for (const o of ops) {
      const up = (u, v) => topf(u) >= v - 0.05;
      o.A.ring(g, m, o.u, o.sp, 0.26, -t - 0.06, 0.12, c, up);
      for (const s of [-1, 1])
        for (let v = o.v; v < o.sp - 0.1; v += 0.36) {
          const u = o.u + s * (o.w / 2 + 0.11);
          if (up(o.u + s * (o.w / 2 + 0.3), v + 0.3)) g.hx(m, u - 0.12, u + 0.12, v + 0.01, Math.min(o.sp, v + 0.35), -t - 0.06, 0.12 + r() * 0.02, c());
        }
      if (o.v > 0.3 && up(o.u, o.v)) g.hx(m, o.u - o.w / 2 - 0.15, o.u + o.w / 2 + 0.15, o.v - 0.13, o.v, -t - 0.1, 0.16, c());
      // Maßwerkrest
      if (o.tr && up(o.u, o.sp)) for (const x of o.tr > 1 ? [-0.17, 0.17] : [0]) g.hx(m, o.u + x * o.w - 0.05, o.u + x * o.w + 0.05, o.v, o.v + (o.h - 0.1) * r.r(0.35, 0.9), -t / 2 - 0.05, -t / 2 + 0.05, c());
    }
    // Schutt am Fuß, mehr wo viel fehlt
    for (let u = 0.4; u < m.L; u += 0.8) {
      const miss = clamp(1 - topf(u) / (H * 0.7));
      if (ops.some((o) => o.v < 0.2 && Math.abs(o.u - u) < o.w / 2 + 0.2)) continue;
      if (r.is(0.35 + miss * 0.5)) rubble(m.at(u, 0, r.is(0.5) ? 0.55 : -t - 0.55), 1 + r.i(1 + miss * 5), 0.36, r, 0.5);
    }
    for (let i = 0; i < 3; i++)
      if (r.is(0.55)) {
        const u = r.r(0.4, m.L - 0.4);
        if (topf(u) > 1) creeper(g, r.is(0.7) ? m : { at: (a, v, o) => m.at(a, v, -t - o) }, u, 0.8, (a) => (ops.some((o) => Math.abs(a - o.u) < o.w / 2) ? 0 : topf(a)), r);
      }
    // Gras auf der Krone
    for (let u = 0.2; u < m.L; u += 0.35) if (r.is(0.4) && topf(u) > 0.4 && !ops.some((o) => Math.abs(o.u - u) < o.w / 2 && topf(u) > o.v)) g.leaf(m.at(u, topf(u) + 0.06, -t * r()), 0.24, [0, 1, 0], vary(r, hex(0x6f8a35), 0.25), K.leaf);
  };
  const loc = (m, u, o = -0.25) => {
    const p = m.at(u, 0, o);
    return local({ x: f.x, z: f.z, rot: f.r }, p[0], p[2]);
  };
  const near = ctx.nearPath(it.x, it.z);
  let ds = 0;
  if (rd) {
    const r0 = it.r,
      m = roundMap(f, r0, r0 * 0.97, H),
      tf = (u) => {
        const [x, z] = loc(m, u);
        return topAt(x, z, u);
      };
    let du = q() * m.L;
    if (near) {
      const [x, z] = local(it, near.x, near.z);
      du = ((Math.atan2(x, z) + TAU) % TAU) * r0;
    }
    // Türsturz bleibt stehen, auch wenn ringsum alles fehlt
    const stay = q.is(0.7),
      topf = (u) => {
        const a = Math.abs(((u - du + m.L * 1.5) % m.L) - m.L / 2);
        return stay && a < 1.15 ? Math.max(tf(u), 2.9 - Math.max(0, a - 0.8)) : tf(u);
      },
      ops = [{ u: clamp(du, 0.6, m.L - 0.6), v: 0, w: Math.min(1.1, r0 * 0.7), h: 2.1 }],
      nw = 3 + q.i(3);
    for (let i = 0; i < nw * 2; i++) {
      const u = ((i + 0.5) * m.L) / nw / 2,
        v = i % 2 ? 1.2 : 3.4,
        a = Math.abs(((u - du + m.L * 1.5) % m.L) - m.L / 2);
      if ((a > 1.5 || v > 3) && R(12, i).is(0.7) && u > 0.5 && u < m.L - 0.5) ops.push({ u, v, w: v > 3 ? 0.65 : 0.3, h: v > 3 ? 1.3 : 0.9 });
    }
    wall(m, 1, ops, { topf });
    // Wendeltreppe an der Innenseite, Balkenlöcher mit Resten
    const r = R(13),
      ns = Math.min(34, Math.floor((H * 0.75) / 0.2)),
      a0 = du / r0 + 0.9;
    for (let i = 0; i < ns; i++) {
      const a = a0 + i * 0.17,
        u = ((a * r0) % m.L + m.L) % m.L;
      if (topf(u) < i * 0.2 + 0.5) break;
      const e = f.sub(0, i * 0.2 + 0.05, 0, a);
      g.box(e, 0, 0, r0 - 0.85, 0.34, 0.17, 0.8, vary(r, lt, 0.14));
      if (i > 2 && i % 3 === 0) g.box(e, 0, -0.25, r0 - 0.65, 0.2, 0.26, 0.4, vary(r, sc, 0.14));
    }
    for (let i = 0; i < 5; i++) {
      const a = ha + (i - 2) * 0.34,
        p = r.r(0.25, 0.9);
      if (topf((((a * r0) % m.L) + m.L) % m.L) > 3.2) g.tube(f.p(Math.sin(a) * (r0 - 0.2), 2.7, Math.cos(a) * (r0 - 0.2)), f.p(Math.sin(a) * (r0 - 0.2 - p), 2.62, Math.cos(a) * (r0 - 0.2 - p)), 0.09, hex(0x4a3a2c), 5);
    }
  } else {
    const M = rectSides(f, w / 2, d / 2, 0),
      long = w >= d ? 1 : 0; // Giebelseiten: 1 und 3 bei quer
    if (near) {
      const [x, z] = local(it, near.x, near.z);
      ds = Math.abs(x) / w > Math.abs(z) / d ? (x > 0 ? 1 : 3) : z > 0 ? 0 : 2;
    } else ds = q.i(4);
    const e = kind === 'kirche' ? q.r(0.1, 0.4) : q.p([0, 0, 0.15]),
      gone = q.is(0.45) ? (ds + 1 + q.i(3)) % 4 : -1,
      gab = kind === 'burg' ? -1 : (long ? [1, 3] : [0, 2])[+(long ? hx < 0 : hz < 0)];
    M.forEach((m, s) => {
      const r = R(14, s),
        ops = [];
      const gx = (u) => {
        const [x, z] = loc(m, u);
        let v = topAt(x, z, u + s * 17);
        if (s === gone) v = Math.min(v, 0.3 + noise(u + S, 1) * 0.7);
        if (s === gab) {
          // Der Giebel ragt höher auf
          const t = 1 - Math.abs(u - m.L / 2) / (m.L / 2),
            fl = H * 0.72 + t * m.L * 0.52 + (noise(u * 1.7 + S, 9) - 0.5) * 0.9;
          v = Math.max(v, fl * (noise(u * 0.5 + S, 5) < 0.3 ? 0.62 : 1));
        }
        if (kind === 'bogen' && (s % 2 === 1) === !!long && s !== gab) v = Math.min(v, 0.6);
        return Math.round(v / 0.29) * 0.29;
      };
      if (kind === 'kirche') {
        if (s === gab) {
          const ww = clamp(m.L * 0.42, 1.2, 2.8);
          ops.push({ u: m.L / 2, v: 1.5, w: ww, h: Math.max(2, H * 0.95 - 0.4), e: e * ww, tr: 2 });
        } else if ((s % 2 === 1) !== !!long) {
          const n = Math.max(1, Math.round(m.L / 2.6));
          for (let i = 0; i < n; i++) ops.push({ u: ((i + 0.5) * m.L) / n, v: 1.35, w: 0.95, h: Math.max(1.3, H * 0.62), e: e * 0.95, tr: r.is(0.5) ? 1 : 0 });
        }
      } else if (kind === 'bogen') {
        if (s === gab) {
          const ww = clamp(m.L * 0.3, 0.9, 2);
          ops.push({ u: m.L / 2, v: H * 0.42 + 0.8, w: ww, h: Math.max(1.4, H * 0.55), e: e * ww, tr: 1 });
        } else if ((s % 2 === 1) !== !!long) {
          const n = Math.max(1, Math.round(m.L / 2.5));
          for (let i = 0; i < n; i++) ops.push({ u: ((i + 0.5) * m.L) / n, v: 0, w: (m.L / n) * 0.68, h: Math.min(H * 0.8, 2.9), e: e * 1.2 });
        }
      } else {
        const n = Math.max(1, Math.round(m.L / 2.5));
        for (let k = 0; k * 2.4 + 2 < H + 1.5; k++)
          for (let i = 0; i < n; i++)
            if (r.is(0.62)) ops.push({ u: ((i + 0.5) * m.L) / n, v: k * 2.4 + 1.1, w: kind === 'burg' ? 0.4 : 0.78, h: 1.15, e, c: e ? 0 : r.p([0, 0.25]) });
      }
      if (s === ds && !(kind === 'bogen' && ops.length)) {
        const u = kind === 'kirche' && s === gab ? m.L * 0.5 : m.L * r.r(0.3, 0.7);
        for (let i = ops.length; i--; ) if (Math.abs(ops[i].u - u) < 1.3 && ops[i].v < 2.4) ops.splice(i, 1);
        ops.push({ u, v: 0, w: 1.3, h: 2.2, e: e * 0.8 });
      }
      const stay = ops.filter(() => q.is(0.35)),
        topf = (u) => {
          let v = gx(u);
          for (const o of stay) {
            const a = Math.abs(u - o.u);
            if (a < o.w / 2 + 0.5 && o.v < 2) v = Math.max(v, o.v + o.h + 0.55 - Math.max(0, a - o.w * 0.4) * 0.6);
          }
          return v;
        };
      wall(m, s, ops, { topf });
      // Strebepfeiler
      if (kind === 'kirche' && (s % 2 === 1) !== !!long)
        for (let i = 0, n = Math.max(1, Math.round(m.L / 2.6)); i <= n; i++) {
          const u = clamp((i * m.L) / n, 0.3, m.L - 0.3),
            h = Math.min(topf(u) * 0.86, H);
          for (let v = lo; v < h - 0.1; v += 0.36) g.hx(m, u - 0.24, u + 0.24, v, Math.min(h, v + 0.35), 0, 0.72 - Math.max(0, v) * 0.12, c());
        }
    });
    const r = R(15);
    // Eckturm der Burgruine
    if (kind === 'burg') {
      const sx = Math.sign(hx) || 1,
        sz = Math.sign(hz) || 1,
        T = clamp(Math.min(w, d) * 0.24, 0.9, 1.6),
        F = f.sub((sx * w) / 2 - sx * 0.3, 0, (sz * d) / 2 - sz * 0.3),
        m = roundMap(F, T, T * 0.96, 1),
        topf = (u) => Math.round((H * 1.25 * (0.55 + 0.75 * noise(Math.sin(u / T) * 1.4 + S, Math.cos(u / T) * 1.4 + 7))) / 0.29) * 0.29;
      wall(m, 7, [1, 2, 3, 4].map((i) => ({ u: (i * m.L) / 5, v: i % 2 ? 1.4 : 3.2, w: 0.3, h: 0.9 })), { topf, t: 0.4, len: 0.42 });
    }
    // Säulenreihe, teils umgestürzt
    if (kind === 'kirche' || (kind === 'bogen' && q.is(0.6))) {
      const L = long ? w : d,
        D = long ? d : w,
        A = long ? f : f.sub(0, 0, 0, Math.PI / 2),
        n = Math.max(2, Math.round(L / 2.6));
      for (const z of D > 5.4 ? [-1, 1] : [0])
        for (let i = 1; i < n; i++) {
          const p = A.p((i / n - 0.5) * L, 0, (z * D) / 5),
            y = ground(p),
            F = new Frame(p[0], y, p[2], A.r);
          g.box(F, 0, -0.3, 0, 0.72, 0.5, 0.72, c());
          const h = r.is(0.3) ? 0 : r.r(0.5, H * 0.75);
          let v = 0.2;
          for (; v < h; v += 0.55) g.cyl(F, r.r(-0.03, 0.03), v, r.r(-0.03, 0.03), 0.24, 0.235, 0.54, 9, c());
          if (h > H * 0.55) {
            g.cyl(F, 0, v, 0, 0.23, 0.38, 0.22, 9, c());
            g.box(F, 0, v + 0.2, 0, 0.75, 0.14, 0.75, c());
          } else {
            const a = r() * TAU;
            for (let j = 0; j < 2 + r.i(2); j++) {
              const e = [p[0] + Math.sin(a) * (0.75 + j * 0.68), 0, p[2] + Math.cos(a) * (0.75 + j * 0.68)];
              if (!ctx.free(e[0], e[2], 0.2)) break;
              const y1 = ctx.h(e[0], e[2]) + 0.16;
              g.tube([e[0] - Math.sin(a) * 0.27, y1, e[2] - Math.cos(a) * 0.27], [e[0] + Math.sin(a) * 0.27, y1 + r.r(-0.04, 0.04), e[2] + Math.cos(a) * 0.27], 0.23, c(), 9);
              for (const s of [-0.265, 0.265]) g.sphere([e[0] + Math.sin(a) * s, y1, e[2] + Math.cos(a) * s], 0.21, 0.21, 0.21, c(), 0, 7, 4);
            }
          }
        }
    }
    if (kind === 'haus') {
      // Kaminreste und verkohlte Balken
      const [x, z] = [(hx > 0 ? 1 : -1) * (w / 2 - 0.85), (hz > 0 ? -1 : 1) * d * 0.1],
        F = f.sub(x, 0, z, hx > 0 ? -Math.PI / 2 : Math.PI / 2),
        hh = H * 1.2;
      for (const s of [-0.6, 0.6]) for (let v = lo; v < 1.2; v += 0.3) g.box(F, s + r.r(-0.02, 0.02), v, 0, 0.4, 0.29, 0.6, c());
      for (let v = 1.2, i = 0; v < hh; v += 0.3, i++) {
        const s = Math.max(0.75, 1.7 - i * 0.16);
        if (v > hh - 1 && r.is(0.3)) continue;
        for (const e of [-1, 1]) g.box(F, (e * s) / 4 + r.r(-0.03, 0.03), v, -0.05, s / 2, 0.29, Math.max(0.55, 0.72 - i * 0.02), vary(r, r.is(0.4) ? lt : sc, 0.18));
      }
      for (let i = 0; i < 4; i++) {
        const a = f.p(r.r(-0.3, 0.3) * w, 0, r.r(-0.35, 0.35) * d),
          b = f.p(r.r(-0.45, 0.45) * w, 0, r.r(-0.45, 0.45) * d);
        g.tube([a[0], ground(a) + 0.1, a[2]], [b[0], ground(b) + r.r(0.2, 1.4), b[2]], 0.09, hex(0x3b2f27), 5);
      }
    }
  }
  // Was die Natur und die Leute daraus gemacht haben
  const r = R(20),
    P2 = (s = 0.32) => {
      const p = f.p(r.r(-s, s) * w, 0, r.r(-s, s) * d);
      return new Frame(p[0], ctx.h(p[0], p[2]), p[2], r() * TAU);
    };
  for (let i = 0; i < 3 + r.i(4); i++) rubble(Object.values(P2(0.4)).slice(0, 3), 2 + r.i(4), 0.4, r);
  for (let i = 0; i < 26; i++) {
    const F = P2(0.46);
    for (let j = 0; j < 4; j++) g.leaf(F.p(r.r(-0.2, 0.2), 0.12, r.r(-0.2, 0.2)), 0.32, [0, 1, 0], vary(r, hex(0x5f8431), 0.25), K.leaf);
    if (r.is(0.4)) g.leaf(F.p(0, 0.28, 0), 0.14, [0, 1, 0], r.p(P.FLOWERS), K.cloth);
  }
  const story = r.i(5),
    F = P2(0.16);
  if (story === 0 && Math.min(w, d) > 3.6) courtTree(g, F, r.r(3, 4.6), r);
  else if (story === 1 && Math.min(w, d) > 3.6) DECO.fire(g, sfr(F, 0.7), r);
  else if (story === 2) {
    // Vergessene Truhe
    g.box(F, 0, 0, 0, 0.8, 0.38, 0.5, PAL.wood[1]);
    g.tube(F.p(-0.4, 0.4, 0), F.p(0.4, 0.4, 0), 0.24, PAL.wood[0], 8);
    for (const x of [-0.25, 0.25]) g.box(F, x, 0, 0, 0.07, 0.65, 0.52, GOLD);
  } else if (story === 3) {
    mini.bush(g, F, r);
    mini.bush(g, P2(0.35), r);
  } else {
    const c2 = r.p(CLOTHS),
      e = f.p((hx * w) / 2.6, 0, (hz * d) / 2.6);
    flag(g, new Frame(e[0], ground(e), e[2]), 0, 0, 0, c2.map((v) => v * 0.8), r, { h: H * 1.1 + 1, l: 1.1, w: 0.7 });
  }
  g.out.top = y0 + H + 0.8;
  return g;
}
// ---------- Steg ----------
function hull(g, f, r, L, W, c, c2) {
  // Klinkerboot, Spitze in +x
  const n = 9,
    wd = (t) => W * (t < 0 ? 0.78 + 0.22 * (1 + t) * 1 : Math.pow(Math.max(0, 1 - t * t), 0.62)),
    sh = (t) => t * t * 0.26 + (t > 0.5 ? (t - 0.5) * 0.35 : 0);
  for (let i = 0; i < n; i++) {
    const a = -1 + (2 * i) / n,
      b = -1 + (2 * (i + 1)) / n;
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const p = (t, k, o = 0) => f.p(t * L, -0.18 + k * 0.2 + sh(t) * (k / 3) - o * 0.02, s * wd(t) * (0.58 + k * 0.14 + (o ? 0.03 : 0)));
        g.quad(p(a, k, 1), p(b, k, 1), p(b, k + 1), p(a, k + 1), vary(r, k === 2 ? c2 : c, 0.12));
      }
    g.quad(f.p(a * L, -0.02, -wd(a) * 0.66), f.p(b * L, -0.02, -wd(b) * 0.66), f.p(b * L, -0.02, wd(b) * 0.66), f.p(a * L, -0.02, wd(a) * 0.66), vary(r, c, 0.1), 0, null, null, [0, 1, 0]);
    for (const s of [-1, 1]) g.tube(f.p(a * L, 0.43 + sh(a), s * wd(a)), f.p(b * L, 0.43 + sh(b), s * wd(b)), 0.035, PAL.wood[2], 4);
  }
  g.quad(f.p(-L, -0.18, -wd(-1) * 0.58), f.p(-L, -0.18, wd(-1) * 0.58), f.p(-L, 0.66, wd(-1)), f.p(-L, 0.66, -wd(-1)), c);
  for (const x of [-0.45, 0.2]) g.box(f, x * L, 0.24, 0, 0.26, 0.05, wd(x) * 1.75, vary(r, PAL.wood[0], 0.1));
}
function boatAt(g, f, r, deep) {
  const c = PAL.wood[r.i(4)],
    c2 = r.p([...CLOTHS, ...PAL.paint, LINEN]),
    big = deep && r.is(0.6),
    L = big ? r.r(2.3, 2.7) : r.r(1.45, 1.85),
    W = big ? 0.98 : 0.64;
  hull(g, f, r, L, W, c, c2);
  if (big) {
    const h = r.r(3.6, 4.6);
    g.cyl(f, 0.15, 0, 0, 0.075, 0.05, h, 6, PAL.wood[0]);
    const sc = r.p([LINEN, hex(0xd8b98a), hex(0xb5532f), hex(0xc8a24a)]),
      st = r.is(0.4),
      c3 = r.p(CLOTHS);
    if (r.is(0.65)) {
      // Segel gesetzt, leicht gebläht
      const A = f.p(0.15, h * 0.95, 0);
      cloth(g, (u, v) => f.p(0.2 + Math.sin(v * Math.PI) * 0.4 * Math.sin(u * Math.PI), h * 0.95 - v * (h - 1.3), (u - 0.5) * (1.7 + v * 0.3)), 8, 8, (i) => (st && i % 2 ? c3 : sc), A, (u, v) => 0.12 + 0.35 * Math.sin(v * Math.PI));
      g.tube(f.p(0.15, h * 0.955, -0.95), f.p(0.15, h * 0.955, 0.95), 0.045, PAL.wood[1], 5);
    } else {
      const e = f.p(0.15, h * 0.8, -0.95),
        b = f.p(0.15, h * 0.8, 0.95);
      g.tube(e, b, 0.045, PAL.wood[1], 5);
      for (let i = 0; i < 6; i++) g.sphere(f.p(0.15, h * 0.8 - 0.09, -0.78 + i * 0.31), 0.1, 0.1, 0.19, vary(r, sc, 0.06), 0, 6, 4);
    }
    for (const [x, z] of [
      [L * 0.95, 0],
      [-L * 0.9, W * 0.7],
      [-L * 0.9, -W * 0.7],
    ])
      g.tube(f.p(0.15, h * 0.93, 0), f.p(x, 0.6, z), 0.012, ROPE, 3);
    flag(g, f, 0.15, h - 0.6, 0, r.p(CLOTHS), r, { h: 0.9, l: 0.8, w: 0.3 });
    mini.barrel(g, f.sub(-L * 0.62, 0, 0.2), r);
  } else if (r.is(0.6)) {
    for (const z of [-0.3, 0.3]) g.tube(f.p(-L * 0.6, 0.35, z), f.p(L * 0.5, 0.33, z * 0.7), 0.025, PAL.wood[2], 4);
  }
  if (r.is(0.5)) net(g, f.sub(big ? L * 0.5 : L * 0.35, 0.02, 0), 0.42, r);
}
function net(g, f, s, r) {
  // Zusammengelegtes Netz mit Schwimmern
  const c = r.p([hex(0x8a7f5a), hex(0x5d7a78), hex(0x9a6a45)]);
  for (let i = 0; i < 26; i++) {
    const a = r() * TAU,
      b = a + r.r(0.6, 1.6),
      R = s * r.r(0.3, 1);
    g.tube(f.p(Math.sin(a) * R, 0.04 + (s - R) * 0.6 + r() * 0.05, Math.cos(a) * R), f.p(Math.sin(b) * R, 0.04 + (s - R) * 0.6 + r() * 0.05, Math.cos(b) * R), 0.022, vary(r, c, 0.2), 3);
  }
  for (let i = 0; i < 6; i++) g.sphere(f.p(r.r(-s, s) * 0.8, 0.12, r.r(-s, s) * 0.8), 0.06, 0.05, 0.06, r.p([hex(0xd9772c), hex(0xe8dfc8)]), 0, 5, 4);
}
function pot(g, f, r) {
  // Hummerkorb
  const c = vary(r, hex(0xa98a58), 0.12);
  for (const x of [-0.36, -0.12, 0.12, 0.36]) {
    let p = null;
    for (let i = 0; i <= 5; i++) {
      const a = (i / 5) * Math.PI,
        e = f.p(x, Math.sin(a) * 0.34, Math.cos(a) * 0.25);
      if (p) g.tube(p, e, 0.018, c, 3);
      p = e;
    }
  }
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * Math.PI;
    g.tube(f.p(-0.38, Math.sin(a) * 0.33, Math.cos(a) * 0.24), f.p(0.38, Math.sin(a) * 0.33, Math.cos(a) * 0.24), 0.013, c, 3);
  }
  g.box(f, 0, -0.02, 0, 0.82, 0.04, 0.5, c);
}
export function jetty(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 12, ...a),
    q = R(1),
    W = it.w || 2,
    wc = PAL.wood[R(2).i(4)],
    tc = PAL.timber[R(3).i(5)],
    st = { wc, tc, pt: PAL.paint[R(4).i(7)], rk: q.p(['schindel', 'stroh', 'schindel', 'schiefer']), pc: PAL.plaster[0], sc: PAL.stone[1], lt: PAL.stone[2] };
  st.rc = PAL[st.rk][q.i(5)];
  let P0 = sample(it.pts, 0.5);
  const h = P0.map((p) => ctx.h(p.x, p.z));
  // Ende mit dem tieferen Wasser ist vorn
  if (h[0] + h[1] < h.at(-1) + h.at(-2)) {
    P0 = P0.slice().reverse();
    const T = P0[0].s;
    P0 = P0.map((p) => ({ ...p, s: T - p.s, tx: -p.tx, tz: -p.tz }));
    h.reverse();
  }
  const n = P0.length,
    L = P0[n - 1].s,
    dy = WL + 0.62 + q.r(0, 0.14);
  // Bohlenhöhe: über Wasser gleich hoch, an Land auf dem Boden
  let ys = P0.map((p, i) => {
    let m = h[i];
    for (const s of [-1, 1]) m = Math.max(m, ctx.h(p.x - p.tz * s * W * 0.5, p.z + p.tx * s * W * 0.5));
    return Math.max(dy, m + 0.1);
  });
  for (let k = 0; k < 6; k++) ys = ys.map((y, i) => Math.max(y, (ys[Math.max(0, i - 1)] + y + ys[Math.min(n - 1, i + 1)]) / 3));
  const pos = (s, o = 0) => {
      const i = clamp(Math.floor(s / 0.5), 0, n - 2),
        a = P0[i],
        b = P0[i + 1],
        t = clamp((s - a.s) / (b.s - a.s || 1), 0, 1.6),
        tx = lerp(a.tx, b.tx, Math.min(1, t)),
        tz = lerp(a.tz, b.tz, Math.min(1, t));
      return new Frame(lerp(a.x, b.x, t) - tz * o, lerp(ys[i], ys[i + 1], Math.min(1, t)), lerp(a.z, b.z, t) + tx * o, Math.atan2(-tz, tx));
    },
    dep = (p) => ctx.h(p.x, p.z);
  // Pfahl vom Grund bis über die Bohlen
  const pile = (F, x, z, up, r, w = 0.13) => {
    const p = F.p(x, 0, z),
      b = ctx.h(p[0], p[2]) - 0.5;
    g.cyl(new Frame(p[0] + r.r(-0.04, 0.04), b, p[2] + r.r(-0.04, 0.04)), 0, 0, 0, w * 1.12, w * 0.9, F.y + up - b, 7, vary(r, tc, 0.16));
  };
  const deck = (F, x0, x1, z0, z1, r) => {
    // Bohlen quer zu x
    for (let x = x0; x < x1 - 0.02; ) {
      const e = Math.min(x1, x + r.r(0.17, 0.26)),
        a = r.r(-0.07, 0.07),
        t = r.r(-0.02, 0.02),
        y = r() * 0.02;
      const p = [];
      for (const v of [-0.07, 0]) p.push(F.p(x + 0.01, v + y - t, z0 + a), F.p(e - 0.01, v + y - t, z0 + a), F.p(e - 0.01, v + y + t, z1 + a), F.p(x + 0.01, v + y + t, z1 + a));
      if (!r.is(0.025)) g.hex8(p, vary(r, r.is(0.12) ? PAL.wood[3] : wc, 0.2));
      x = e;
    }
  };
  const r = R(5);
  for (let s = 0; s < L - 0.02; ) {
    const e = Math.min(L, s + r.r(0.17, 0.25)),
      A = pos(s + 0.01),
      B = pos(e - 0.01),
      a = r.r(-0.08, 0.08),
      t = r.r(-0.018, 0.018),
      y = r() * 0.018,
      p = [];
    for (const v of [-0.07, 0]) p.push(A.p(0, v + y - t, -W / 2 + a), B.p(0, v + y - t, -W / 2 + a), B.p(0, v + y + t, W / 2 + a), A.p(0, v + y + t, W / 2 + a));
    if (!r.is(0.02)) g.hex8(p, vary(r, r.is(0.12) ? PAL.wood[3] : wc, 0.2));
    s = e;
  }
  // Pfähle, Querbalken, Geländer aus Seil oder Holz
  const step = q.r(1.7, 2.4),
    np = Math.max(1, Math.round(L / step)),
    rail = q.i(4), // 0 ohne, 1 Seil, 2 Holz einseitig, 3 Seil einseitig
    rs = q.is(0.5) ? 1 : -1,
    hi = q.r(0.55, 1.05);
  let prev = {};
  for (let i = 0; i <= np; i++) {
    const s = clamp((i * L) / np, 0.12, L - 0.12),
      F = pos(s),
      wet = dep(F) < WL + 0.05;
    g.box(F, 0, -0.24, 0, 0.16, 0.17, W + 0.3, vary(r, tc, 0.12));
    for (const o of [-1, 1]) {
      const R1 = (rail === 1 || (rail > 1 && o === rs)) && wet,
        up = R1 ? 0.95 : wet ? hi * r.r(0.6, 1.1) : 0.12;
      pile(F, 0, o * (W / 2 + 0.08), up, r);
      const T = F.p(0, 0.86, o * (W / 2 + 0.08));
      if (R1 && prev[o]) {
        if (rail === 2) for (const v of [0, -0.42]) g.tube([prev[o][0], prev[o][1] + v, prev[o][2]], [T[0], T[1] + v, T[2]], 0.045, vary(r, wc, 0.12), 5);
        else {
          let a = prev[o];
          for (let j = 1; j <= 5; j++) {
            const t = j / 5,
              b = [lerp(prev[o][0], T[0], t), lerp(prev[o][1], T[1], t) - Math.sin(Math.PI * t) * 0.16, lerp(prev[o][2], T[2], t)];
            g.tube(a, b, 0.024, ROPE, 4);
            a = b;
          }
        }
      }
      prev[o] = R1 ? T : null;
    }
  }
  for (const o of [-W * 0.32, W * 0.32]) for (let i = 0; i < n - 1; i++) g.tube(pos(P0[i].s, o).p(0, -0.16, 0), pos(P0[i + 1].s, o).p(0, -0.16, 0), 0.08, tc, 4);
  // Kopf: Plattform quer, längs oder keine
  const E = pos(L),
    t = R(6);
  let end = it.end || t.p(['kran', 'huette', 'netze', 'leer', 'netze']);
  const headW = end === 'huette' ? Math.max(W + 1.6, 4) : end === 'kran' ? Math.max(W + 0.8, 3) : t.is(0.6) ? W + t.r(1, 2.4) : 0,
    headL = end === 'huette' ? 3.2 : 2.3,
    side = t.p([0, 0, 0.5, -0.5]) * Math.max(0, headW - W),
    H0 = new Frame(E.x, ys[n - 1] + 0.012, E.z, E.r);
  if (headW) {
    deck(H0.sub(0, 0, 0, Math.PI / 2), -headW / 2 - side, headW / 2 - side, -0.05, headL, R(7));
    for (const x of [0.15, headL - 0.15]) {
      g.box(H0, x, -0.27, side, 0.16, 0.19, headW + 0.2, tc);
      for (const z of [-1, 0, 1]) if (z || headW > 3.4) pile(H0, x, side + z * (headW / 2 - 0.1), z && x > 1 ? 0.6 : 0.02, t);
    }
  }
  const HX = H0.sub(0, 0, side),
    hw = headW / 2;
  if (end === 'huette' && headW) {
    const F = HX.sub(headL / 2 + 0.25, 0, 0, (t.i(2) ? 1 : -1) * (Math.PI / 2)),
      w = Math.min(headW - 1.5, 2.6),
      dd = 1.9,
      S = rectSides(F, w / 2, dd / 2, 0),
      hh = 2.05;
    S.forEach((m, s) => {
      P.boards(g, m, m.L, 0, hh, [], t.is(0.5) && s === 9 ? st.pt : wc, R(8, s));
      for (const u of [0.05, m.L - 0.05]) g.hx(m, u - 0.07, u + 0.07, 0, hh, -0.06, 0.06, tc);
      if (s === 1 || s === 2) P.win(g, m, m.L / 2, 0.85, 0.6, 0.65, t, { frame: tc, paint: t.is(0.5) ? st.pt : null });
    });
    P.door(g, { at: (u, v, o) => S[3].at(u, Math.max(v, 0), Math.min(o, 0.18)) }, S[3].L / 2, t, { w: 0.8, h: 1.75, paint: st.pt, frame: tc, arch: false });
    const RF = roof(g, F, { L: w, D: dd / 2, y: hh, p: t.r(0.9, 1.4), ov: 0.34, ox: 0.3, kind: st.rk, col: st.rc, mat: 'holz', pc: wc, tc, seed: it.seed, winr: 0, hip: t.p([0, 0, 0.5]), sag: 0.06 });
    if (t.is(0.6)) P.chimney(g, F, w * 0.25, RF.ridge - 0.7, 0.3, 1, t, st.sc);
    // Rettungsring und Netz an der Wand
    g.arc(S[0], w * 0.3, 1.25, 0.16, 0.28, 0, TAU, 12, 0.03, 0.12, () => (t.is(0.5) ? LINEN : hex(0xc8402e)));
    netWall(g, S[0], w * 0.55, w * 0.95, 1.8, 0.7, t);
    P.lantern(g, S[3], S[3].L * 0.88, 1.5, t);
  } else if (end === 'kran' && headW) {
    const F = HX.sub(headL - 0.75, 0, hw - 0.6, t.r(-0.5, 0.5) - Math.PI / 4),
      hh = 3.1;
    g.box(F, 0, 0, 0, 0.6, 0.16, 0.6, tc);
    g.box(F, 0, 0, 0, 0.24, hh, 0.24, tc);
    g.tube(F.p(-0.6, hh - 0.1, 0), F.p(1.9, hh + 0.75, 0), 0.1, tc, 6);
    g.tube(F.p(0, hh - 1.2, 0), F.p(1.1, hh + 0.4, 0), 0.075, tc, 5);
    for (const [a, b] of [
      [-0.55, 0.5],
      [0.55, 0.5],
    ])
      g.tube(F.p(a, 0.1, 0), F.p(0, 1, 0), 0.06, tc, 4);
    // Tretrad klein und Last am Haken
    g.arc(boxMap(F.sub(0, 0, 0.32)), 0, 1.15, 0.34, 0.42, 0, TAU, 12, -0.09, 0.09, wc);
    for (let i = 0; i < 3; i++) {
      const a = i * 1.047;
      g.beam(boxMap(F.sub(0, 0, 0.32)), Math.cos(a) * -0.36, 1.15 - Math.sin(a) * 0.36, Math.cos(a) * 0.36, 1.15 + Math.sin(a) * 0.36, 0.05, -0.03, 0.03, wc);
    }
    const top = F.p(1.82, hh + 0.72, 0),
      from = g.P.length / 3,
      Lr = t.r(1.6, 2.3),
      C = new Frame(top[0], top[1] - Lr - 0.55, top[2], t());
    g.tube(top, [top[0], top[1] - Lr, top[2]], 0.018, ROPE, 4);
    t.is(0.5) ? mini.crate(g, C, t) : mini.sack(g, C, t);
    for (const x of [-0.2, 0.2]) g.tube(C.p(x, 0.5, 0), [top[0], top[1] - Lr + 0.15, top[2]], 0.014, ROPE, 3);
    swing(g, from, top, Lr + 0.6, 0.9);
    g.tube(F.p(0, 1.4, 0.32), F.p(-0.5, hh - 0.08, 0), 0.015, ROPE, 3);
  } else if (end === 'netze') {
    // Gestell zum Netze trocknen
    const F = headW ? HX.sub(headL - 0.45, 0, 0, Math.PI / 2) : pos(Math.max(0.6, L - 1.5), -W / 2 + 0.2),
      w = headW ? headW - 0.7 : 2.4;
    const m = wallMap(F, -w / 2, 0, w / 2, 0, 0);
    for (const u of [0, w]) {
      g.hx(m, u - 0.05, u + 0.05, 0, 1.95, -0.05, 0.05, tc);
      g.tube(m.at(u, 0, 0.35), m.at(u, 1.3, 0), 0.035, tc, 4);
    }
    g.tube(m.at(-0.15, 1.85, 0), m.at(w + 0.15, 1.88, 0), 0.045, wc, 5);
    netWall(g, m, 0.12, w - 0.12, 1.84, 1.35, t);
    // Fische an der Leine
    for (let i = 0; i < 5; i++) if (t.is(0.5)) g.sphere(m.at(0.3 + (i * (w - 0.6)) / 4, 1.62, 0.12), 0.05, 0.17, 0.09, hex(0xaebcc4), 0, 6, 5);
  }
  // Kisten, Körbe, Fässer am Rand, die Mitte bleibt frei
  const spots = [];
  for (let s = 1; s < L - 0.6; s += 1.1) if (W > 1.7) for (const o of [-1, 1]) spots.push(pos(s, o * (W / 2 - 0.33)));
  if (headW && end !== 'huette') for (const [a, b] of [[0.4, -1], [0.4, 1], [headL - 0.5, -1]]) spots.push(HX.sub(a, 0, b * (hw - 0.45)));
  spots.forEach((F, i) => {
    const e = R(30, i);
    if (!e.is(W > 2.5 ? 0.42 : 0.3) || dep(F) > WL + 0.4) return;
    const G0 = F.sub(0, 0.02, 0, e.r(-0.4, 0.4)),
      k = e.i(6);
    if (k === 0) mini.crate(g, G0, e), e.is(0.5) && mini.crate(g, sfr(G0.sub(0, 0.5, 0, 0.4), 0.8), e);
    else if (k === 1) mini.barrel(g, G0, e);
    else if (k === 2) pot(g, G0, e), e.is(0.6) && pot(g, G0.sub(0.05, 0.36, 0, 0.2), e);
    else if (k === 3) net(g, G0, 0.4, e);
    else if (k === 4) {
      // Fischkorb
      g.cyl(G0, 0, 0, 0, 0.2, 0.28, 0.28, 9, vary(e, hex(0xb98d50), 0.1));
      for (let j = 0; j < 8; j++) g.sphere(G0.p(e.r(-0.15, 0.15), 0.3, e.r(-0.15, 0.15)), 0.14, 0.04, 0.05, vary(e, hex(0xaebcc4), 0.15), 0, 6, 4);
    } else for (let j = 0; j < 3; j++) g.arc({ at: (u, v, o) => G0.p(u, j * 0.05 + o, v) }, 0, 0, 0.13, 0.22, 0, TAU, 9, 0, 0.05, vary(e, ROPE, 0.1));
  });
  // Laterne, Wimpel
  {
    const F = pos(Math.max(0.3, L - 0.25), (rs * (W + 0.16)) / 2);
    g.box(F, 0, 0, 0, 0.12, 2.35, 0.12, tc);
    P.lantern(g, { at: (u, v, o) => F.p(u, v, -rs * o) }, 0, 1.85, t);
    if (t.is(0.7)) flag(g, F, 0, 2.3, 0, st.pt, t, { h: 1.1, l: 0.95, w: 0.4 });
    if (h[0] > WL + 0.1 && t.is(0.55)) {
      const A = pos(0.3, (rs * (W + 0.16)) / 2);
      g.box(A, 0, 0, 0, 0.12, 2.35, 0.12, tc);
      if (L < 12) bunting(g, A.p(0, 2.25, 0), F.p(0, 2.25, 0), t);
      else P.lantern(g, { at: (u, v, o) => A.p(u, v, -rs * o) }, 0, 1.85, t);
    }
  }
  // Boote dort, wo es tief genug ist
  const used = [];
  let nb = 0;
  const want = 1 + Math.floor(L / 6) + (q.is(0.5) ? 1 : 0);
  for (let i = 0; i < 40 && nb < want; i++) {
    const e = R(40, i),
      s = e.r(1.6, L - (headW ? 1.8 : 0.4)),
      o = e.is(0.5) ? 1 : -1,
      F = pos(s, o * (W / 2 + 1.15)),
      deep = [-2.4, 0, 2.4].every((x) => [-0.9, 0.9].every((z) => ctx.h(...((p) => [p[0], p[2]])(F.p(x, 0, z))) < WL - 0.5)),
      ok = [-1.7, 0, 1.7].every((x) => [-0.6, 0.6].every((z) => ctx.h(...((p) => [p[0], p[2]])(F.p(x, 0, z))) < WL - 0.22));
    if (!ok || used.some((u) => u[0] === o && Math.abs(u[1] - s) < 4.6)) continue;
    // nicht unter die Bohlen einer Kurve
    if (P0.some((p) => hyp(p.x - F.x, p.z - F.z) < W / 2 + 0.85) || [-1.7, 1.7].some((x) => ((p) => P0.some((k) => hyp(k.x - p[0], k.z - p[2]) < W / 2 + 0.6))(F.p(x, 0, 0)))) continue;
    used.push([o, s]);
    nb++;
    const B = new Frame(F.x, WL + 0.12, F.z, F.r + (e.is(0.5) ? Math.PI : 0) + e.r(-0.1, 0.1));
    boatAt(g, B, e, deep);
    const a = pos(clamp(s + 1.2, 0.2, L - 0.2), o * (W / 2 + 0.05)).p(0, 0.15, 0),
      b = B.p(((B.r - F.r) % TAU > 1.5 ? -1 : 1) * 1.3, 0.45, 0);
    g.tube(a, [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.12, (a[2] + b[2]) / 2], 0.018, ROPE, 3);
    g.tube([(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.12, (a[2] + b[2]) / 2], b, 0.018, ROPE, 3);
  }
  // Leiter am Kopf
  if (t.is(0.6)) {
    const F = headW ? HX.sub(headL + 0.02, 0, -hw * 0.4) : H0.sub(0.03, 0, 0);
    for (const z of [-0.2, 0.2]) g.tube(F.p(0.05, 0.35, z), F.p(0.1, -1.4, z), 0.03, tc, 4);
    for (let i = 0; i < 6; i++) g.tube(F.p(0.07, 0.1 - i * 0.26, -0.2), F.p(0.07, 0.1 - i * 0.26, 0.2), 0.022, wc, 4);
  }
  g.out.top = E.y + 3;
  return g;
}
// Aufgehängtes Netz als Gitter, unten lose
function netWall(g, m, u0, u1, v, h, r) {
  const c = r.p([hex(0x8a7f5a), hex(0x5d7a78), hex(0x9a6a45)]),
    n = Math.max(3, Math.round((u1 - u0) / 0.2)),
    k = Math.max(2, Math.round(h / 0.2)),
    A = m.at((u0 + u1) / 2, v, 0.06),
    P1 = (a, b) => m.at(lerp(u0, u1, a), v - b * h * (1 - 0.18 * Math.sin(a * Math.PI * 3)), 0.06 + 0.05 * Math.sin(a * 9 + b * 3)),
    ln = (a, b, e, d, s) =>
      cloth(g, (x, y) => {
        const p = P1(lerp(a, e, x), lerp(b, d, x)),
          o = (y - 0.5) * 0.026;
        return s ? [p[0], p[1] + o, p[2]] : m.at(lerp(u0, u1, lerp(a, e, x)) + o, v - lerp(b, d, x) * h * (1 - 0.18 * Math.sin(a * Math.PI * 3)), 0.06 + 0.05 * Math.sin(a * 9 + lerp(b, d, x) * 3));
      }, 1, 1, () => c, A, (x) => lerp(b, d, x) * 0.5);
  for (let i = 0; i <= n; i++) for (let j = 0; j < k; j++) ln(i / n, j / k, i / n, (j + 1) / k, 0);
  for (let j = 1; j <= k; j++) for (let i = 0; i < n; i++) ln(i / n, j / k, (i + 1) / n, j / k, 1);
  for (let i = 0; i <= n; i += 2) g.sphere(P1(i / n, 0.02), 0.05, 0.045, 0.05, hex(0xd9772c), 0, 5, 4);
}
