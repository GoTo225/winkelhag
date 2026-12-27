// Orte ohne Haus: Friedhof und Steinkreis. Beide folgen dem Gelände, jeder Stein steht für sich
import { G, wallMap, rectSides } from './geo.js';
import { toPath, at } from './build2.js';
import { glas, rose } from './church.js';
import { kante } from './nature.js';
import { mini } from './props.js';
import { U } from './shade.js';
import * as B from './kapelle-teile.js';
const { P, PAL, IRON, GOLD, WL, M, K, Frame, rng, lerp, clamp, hyp, TAU, vary, mixc, hex, boxMap } = B;
const STEIN = [hex(0x9a968a), hex(0x8b8d88), hex(0xa59a84), hex(0x7d8184), hex(0xb0a892)];
// Wege und Mauerlinie für die Bodenmaske: ein Kreuz aus Kies
export function friedhofWege(it) {
  const f = new Frame(it.x, 0, it.z, it.rot || 0),
    a = it.w / 2,
    b = it.d / 2,
    p = (x, z) => ((q) => ({ x: q[0], z: q[2] }))(f.p(x, 0, z));
  return { zaun: [[p(-a, -b), p(a, -b), p(a, b), p(-a, b), p(-a, -b)]], wege: [[p(0, -b), p(0, b)], ...(it.w > 5 && it.d > 5 ? [[p(-a, 0), p(a, 0)]] : [])] };
}
// ---------- Grabsteine: f am Boden, vorn ist +z ----------
const inschrift = (g, m, v0, v1, w, o, r, c) => {
  for (let v = v1; v > v0; v -= 0.085) {
    const b = w * r.r(0.55, 1);
    g.hx(m, -b / 2, b / 2, v, v + 0.024, o - 0.02, o + 0.006, c);
  }
};
// Platte mit geformtem Kopf: rund, spitz, geschweift
function platte(g, m, w, h, t, kopf, c) {
  const s = h - w * [0.5, 0.72, 0.42][kopf],
    n = kopf === 1 ? 4 : 5,
    fn = [(x) => Math.sqrt(Math.max(0, 1 - x * x)), (x) => (1 - Math.abs(x)) ** 0.62, (x) => (Math.abs(x) > 0.62 ? 0.34 : 0.55 + 0.45 * Math.cos((x / 0.62) * 1.57))][kopf],
    H = (x) => s + (h - s) * fn(x);
  g.hq(m, -w / 2, w / 2, -w / 2, w / 2, -0.3, s, -t / 2, t / 2, c);
  for (let i = -n; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n,
      q = (x, v, o) => m.at((x * w) / 2, v, o);
    g.hex8([q(a, s, -t / 2), q(b, s, -t / 2), q(b, H(b), -t / 2), q(a, H(a), -t / 2), q(a, s, t / 2), q(b, s, t / 2), q(b, H(b), t / 2), q(a, H(a), t / 2)], c);
  }
}
export function grabstein(g, f, r, art) {
  const c = vary(r, r.p(STEIN), 0.08),
    d = c.map((v) => v * 0.62),
    hell = c.map((v) => v * 1.12),
    e = B.neig(f, r.r(-0.1, 0.1), r.r(-0.1, 0.05)),
    m = boxMap(e),
    s = r.r(0.88, 1.12),
    mk = g.mk;
  g.mk = M.stone;
  if (art < 3) {
    const w = r.r(0.5, 0.68) * s,
      h = r.r(0.78, 1.08) * s,
      t = 0.13;
    g.box(f, 0, -0.25, 0, w + 0.2, 0.33, 0.32, vary(r, c, 0.1));
    platte(g, m, w, h, t, art, c);
    if (r.is(0.6)) {
      // Zeichen: Kreuz oder Kranz
      const v = h * 0.7;
      if (r.is(0.5)) {
        g.hx(m, -0.022, 0.022, v - 0.12, v + 0.1, 0.04, t / 2 + 0.02, hell);
        g.hx(m, -0.075, 0.075, v + 0.02, v + 0.06, 0.04, t / 2 + 0.02, hell);
      } else g.arc(m, 0, v, 0.06, 0.095, 0, TAU, 9, 0.04, t / 2 + 0.02, hell);
    }
    inschrift(g, m, h * 0.24, h * 0.52, w * 0.66, t / 2 + 0.004, r, d);
  } else if (art === 3 || art === 4) {
    // Kreuz auf Stufen, 4: mit Ring
    const h = r.r(1.05, 1.4) * s,
      w = 0.13;
    g.box(f, 0, -0.25, 0, 0.66, 0.36, 0.46, vary(r, c, 0.08));
    g.box(f, 0, 0.11, 0, 0.44, 0.15, 0.32, vary(r, c, 0.08));
    g.hq(m, -w * 0.75, w * 0.75, -w / 2, w / 2, 0.2, h, -0.06, 0.06, c);
    g.hx(m, -0.32 * s, 0.32 * s, h * 0.7, h * 0.7 + w, -0.055, 0.055, c);
    if (art === 4) g.arc(m, 0, h * 0.7 + w / 2, 0.17 * s, 0.235 * s, 0, TAU, 16, -0.04, 0.04, hell);
    g.sphere(m.at(0, h * 0.7 + w / 2, 0.06), 0.045, 0.045, 0.03, hell, 0, 6, 4);
  } else if (art === 5) {
    // Obelisk
    const h = r.r(1.25, 1.75) * s;
    g.box(f, 0, -0.25, 0, 0.62, 0.4, 0.62, vary(r, c, 0.08));
    g.box(f, 0, 0.15, 0, 0.46, 0.3, 0.46, vary(r, c, 0.08));
    g.box(f, 0, 0.45, 0, 0.52, 0.06, 0.52, hell);
    const q = (x, y, z) => e.p(x, y, z),
      a = 0.16,
      b = 0.1;
    g.hex8([q(-a, 0.5, -a), q(a, 0.5, -a), q(b, h, -b), q(-b, h, -b), q(-a, 0.5, a), q(a, 0.5, a), q(b, h, b), q(-b, h, b)], c);
    g.hex8([q(-b, h, -b), q(b, h, -b), q(0.005, h + 0.16, -0.005), q(-0.005, h + 0.16, -0.005), q(-b, h, b), q(b, h, b), q(0.005, h + 0.16, 0.005), q(-0.005, h + 0.16, 0.005)], hell);
    inschrift(g, boxMap(f), 0.2, 0.36, 0.32, 0.235, r, d);
  } else if (art === 6) {
    // Säule mit Urne und Tuch
    g.box(f, 0, -0.25, 0, 0.6, 0.38, 0.6, vary(r, c, 0.08));
    g.box(f, 0, 0.13, 0, 0.42, 0.5, 0.42, c);
    g.box(f, 0, 0.63, 0, 0.52, 0.07, 0.52, hell);
    for (const [y, a, b, h] of [[0.7, 0.09, 0.06, 0.08], [0.78, 0.06, 0.15, 0.14], [0.92, 0.15, 0.16, 0.08], [1.0, 0.17, 0.07, 0.08], [1.08, 0.05, 0.03, 0.08]]) g.cyl(e, 0, y * s, 0, a, b, h * s, 9, c);
    inschrift(g, boxMap(f), 0.22, 0.5, 0.28, 0.215, r, d);
  } else if (art === 7) {
    // schmiedeeisernes Kreuz auf einem Findling
    kante(g, f, r, [0, 0.06, 0], [0.34, 0.28, 0.26], 9, c, 0.8, 1);
    const h = 1.12 * s;
    g.mk = M.box;
    g.hx(m, -0.018, 0.018, 0.2, h, -0.018, 0.018, IRON);
    g.hx(m, -0.27, 0.27, h * 0.74, h * 0.74 + 0.036, -0.018, 0.018, IRON);
    g.arc(m, 0, h * 0.74 + 0.018, 0.11, 0.135, 0, TAU, 12, -0.012, 0.012, IRON);
    for (const [u, v] of [[-0.27, h * 0.74 + 0.018], [0.27, h * 0.74 + 0.018], [0, h]]) g.sphere(m.at(u, v, 0), 0.036, 0.036, 0.036, GOLD, 0, 5, 4);
    for (const k of [-1, 1]) for (const l of [-1, 1]) g.arc(m, k * 0.1, h * 0.74 + 0.018 + l * 0.1, 0.055, 0.072, 0, TAU, 8, -0.01, 0.01, IRON);
  } else if (art === 8) {
    // Holzkreuz mit kleinem Dach
    const w = vary(r, PAL.wood[r.i(3)], 0.1),
      h = 1.15 * s;
    g.mk = M.wood;
    g.hx(m, -0.05, 0.05, -0.3, h, -0.035, 0.035, w);
    g.hx(m, -0.25, 0.25, h * 0.62, h * 0.62 + 0.09, -0.03, 0.045, w);
    for (const k of [-1, 1]) g.beam(m, 0, h + 0.06, k * 0.34, h * 0.8, 0.045, -0.12, 0.12, w.map((v) => v * 0.75));
  } else {
    // Findling mit glatter Tafel
    kante(g, f, r, [0, 0.36, 0], [0.42 * s, 0.52 * s, 0.24], 13, c, 0.7, 1);
    g.hx(boxMap(f), -0.17, 0.17, 0.3, 0.58, 0.1, 0.235, hell);
    inschrift(g, boxMap(f), 0.33, 0.52, 0.24, 0.24, r, d);
  }
  g.mk = mk;
  // Moos und Halme am Fuß
  for (let i = 0; i < 4; i++) B.halme(g, f.p(r.r(-0.35, 0.35), 0, r.r(-0.18, 0.24)), r, 3, 0.2);
  if (r.is(0.4) && art < 3) for (let i = 0; i < 7; i++) g.leaf(m.at(r.r(-0.26, 0.26), r.r(0.04, 0.3), 0.08), 0.08, [0, 0.3, 1], vary(r, B.MOOS, 0.2));
}
// Beet vor dem Stein: Erde mit Kante, Blumen, Lichtern
function beet(g, f, r, l, lampe) {
  const w = 0.62,
    k = r.i(5);
  if (k < 3) {
    if (k) for (const S of rectSides(f, w / 2 + 0.05, l / 2 + 0.05, 0).entries()) {
      const [, m] = S;
      g.hx(m, 0, m.L, -0.25, 0.13, -0.08, 0, vary(r, STEIN[r.i(5)], 0.08));
    }
    // leicht gewölbt
    const q = (x, z) => f.p((x * w) / 2, 0.09 + 0.1 * (1 - x * x) * (1 - z * z), (z * l) / 2),
      c = k === 2 ? hex(0x5b7a34) : B.ERDE;
    for (let i = -1; i < 1; i++) for (let j = -1; j < 1; j += 0.5) g.quad(q(i, j), q(i, j + 0.5), q(i + 1, j + 0.5), q(i + 1, j), vary(r, c, 0.12), 0, null, null, [0, 1, 0]);
    for (const m of rectSides(f, w / 2, l / 2, 0)) g.quad(m.at(0, -0.3, 0), m.at(m.L, -0.3, 0), m.at(m.L, 0.09, 0), m.at(0, 0.09, 0), c);
    const fc = [r.p(P.FLOWERS), r.p(P.FLOWERS)],
      n = 8 + r.i(12);
    for (let i = 0; i < n; i++) {
      const x = r.r(-0.24, 0.24),
        z = r.r(-0.42, 0.42) * l;
      g.leaf(f.p(x, 0.17, z), 0.15, [0, 1, 0], vary(r, hex(0x55762f), 0.2));
      if (r.is(0.75)) g.leaf(f.p(x, 0.26 + r() * 0.05, z), 0.12, [0, 1, 0.3], fc[i % 2], K.cloth);
    }
  } else if (k === 3) {
    // liegende Platte
    g.mk = M.stone;
    const c = vary(r, STEIN[r.i(5)], 0.08);
    g.hx(boxMap(f), -w / 2 - 0.04, w / 2 + 0.04, -0.3, 0.13, -l / 2, l / 2, c);
    g.hx(boxMap(f), -w / 2 + 0.04, w / 2 - 0.04, 0.13, 0.17, -l / 2 + 0.08, l / 2 - 0.08, c.map((v) => v * 1.1));
    g.mk = M.box;
    g.hx(boxMap(f), -0.025, 0.025, 0.17, 0.185, -l * 0.3, l * 0.3, c.map((v) => v * 0.7));
    g.hx(boxMap(f), -0.14, 0.14, 0.17, 0.185, -l * 0.17, -l * 0.17 + 0.05, c.map((v) => v * 0.7));
  } else for (let i = 0; i < 6; i++) B.halme(g, f.p(r.r(-0.3, 0.3), 0, r.r(-0.4, 0.4) * l), r, 4, 0.24);
  if (r.is(0.6)) B.grablicht(g, f.sub(r.r(-0.2, 0.2), k === 3 ? 0.16 : k < 3 ? 0.1 : 0, l * 0.36), 0, 0, r, lampe);
}
// ---------- Mauer, Gitter, Holz oder Hecke Stück für Stück am Hang ----------
function zaun(g, ctx, F, a, b, art, st, r, tor) {
  const S = rectSides(F, a / 2, b / 2, 0),
    h = (m, u) => {
      const p = m.at(u, 0, 0);
      return ctx.h(p[0], p[2]) - F.y;
    },
    ok = (m, u) => {
      const p = m.at(u, 0, 0);
      return ctx.free(p[0], p[2], 0.1) && ctx.h(p[0], p[2]) > WL + 0.1;
    },
    hh = { stein: 1.05, eisen: 0.42, holz: 0, hecke: 0 }[art],
    bc = STEIN[r.i(5)],
    pfosten = (m, u, k = 1) => {
      const p = m.at(u, 0, -0.17),
        e = new Frame(p[0], ctx.h(p[0], p[2]), p[2], F.r);
      if (!ok(m, u)) return;
      g.mk = M.stone;
      if (art === 'stein' || art === 'eisen') {
        const H = art === 'stein' ? 1.28 * k : 1.35 * k;
        for (let v = -0.6, i = 0; v < H - 0.05; v += 0.34, i++) g.box(e, 0, v, 0, 0.5 + (i % 2) * 0.03, Math.min(0.33, H - v), 0.5 + ((i + 1) % 2) * 0.03, P.stoneC(r, st.lt, 0.5));
        g.box(e, 0, H, 0, 0.64, 0.09, 0.64, vary(r, st.lt, 0.06));
        if (k > 1 || art === 'eisen') g.sphere(e.p(0, H + 0.23, 0), 0.17, 0.17, 0.17, vary(r, st.lt, 0.06), 0, 9, 7);
        else g.cyl(e, 0, H + 0.09, 0, 0.36, 0.02, 0.2, 4, vary(r, st.lt, 0.06), 0, false);
      } else {
        g.mk = M.wood;
        g.box(e, 0, -0.5, 0, 0.15, 1.65, 0.15, vary(r, st.wc, 0.1));
        g.cyl(e, 0, 1.15, 0, 0.12, 0.02, 0.12, 4, st.wc, 0, false);
      }
      g.mk = M.box;
    };
  S.forEach((m, s) => {
    const G0 = s === 0 ? [m.L / 2 - tor / 2, m.L / 2 + tor / 2] : null,
      stk = [];
    // Stücke, an der Torseite bleibt die Mitte frei
    const teile = (u0, u1) => {
      const k = Math.max(1, Math.round((u1 - u0) / 2.1));
      for (let i = 0; i < k; i++) stk.push([lerp(u0, u1, i / k), lerp(u0, u1, (i + 1) / k)]);
    };
    if (G0) teile(0, G0[0]), teile(G0[1], m.L);
    else teile(0, m.L);
    pfosten(m, 0.17, 1);
    stk.forEach(([u0, u1], i) => {
      const us = [0, 0.25, 0.5, 0.75, 1].map((t) => lerp(u0, u1, t));
      if (!us.every((u) => ok(m, clamp(u, 0.2, m.L - 0.2)))) return;
      const hs = us.map((u) => h(m, u)),
        lo = Math.min(...hs) - 0.45,
        hi = (Math.max(...hs) + hs[2]) / 2,
        L = u1 - u0,
        q = { L, at: (u, v, o) => m.at(u0 + u, v, o) },
        z = rng(g.seed ?? 1, s, i, (u0 * 10) | 0);
      for (let u = u0 + 0.3; u < u1; u += 0.65) {
        const p = m.at(u, 0, -0.17);
        g.out.obst.push([p[0], p[2], 0.3]);
      }
      if (hh) {
        // an einer Stelle ist die alte Mauer etwas niedriger
        const flach = art === 'stein' && z.is(0.16) ? 0.3 : 0,
          top = hi + hh - flach;
        P.masonry(g, q, L, lo, top, bc, z, { t: 0.34, both: true, row: 0.24, len: 0.46, rough: 1.1 });
        for (let u = 0; u < L - 0.02; u += 0.56) if (!flach || z.is(0.75)) g.brick(q, u + 0.01, Math.min(L, u + 0.55), top, top + 0.09, -0.42, 0.08, P.stoneC(z, st.lt, 0.5));
        if (art === 'stein' && z.is(0.45)) P.ivy(g, { L, at: (u, v, o) => q.at(u, v + hi, o) }, L, hh * 0.95, z, z.is(0.3));
        for (let j = 0; j < 6; j++) B.halme(g, m.at(lerp(u0, u1, z()), hs[2], z.is(0.5) ? 0.12 : -0.46), z, 3, 0.22);
        if (art === 'eisen') {
          const v0 = top + 0.09,
            nn = Math.max(3, Math.round(L / 0.19));
          for (const v of [v0 + 0.08, v0 + 0.62]) g.hx(q, 0.02, L - 0.02, v, v + 0.03, -0.19, -0.15, IRON);
          for (let j = 0; j < nn; j++) {
            const u = ((j + 0.5) * L) / nn,
              t = v0 + 0.8 + (j % 2) * 0.07;
            g.hx(q, u - 0.012, u + 0.012, v0, t, -0.182, -0.158, IRON);
            const p = q.at(u, t, -0.17);
            g.cyl(new Frame(p[0], p[1], p[2], F.r), 0, 0, 0, 0.032, 0.002, 0.1, 4, j % 4 ? IRON : GOLD, 0, false);
          }
        }
      } else if (art === 'holz') {
        g.mk = M.wood;
        const y = (u) => lerp(hs[0], hs[4], u / L);
        for (const v of [0.32, 0.78]) g.beam(q, 0, y(0) + v, L, y(L) + v, 0.075, -0.2, -0.14, vary(z, st.wc, 0.1));
        const nn = Math.max(3, Math.round(L / 0.2));
        for (let j = 0; j < nn; j++) {
          const u = ((j + 0.5) * L) / nn + z.r(-0.02, 0.02),
            t = y(u) + 1 + z.r(-0.07, 0.07);
          g.hq(q, u - 0.055, u + 0.055, u - 0.055 + z.r(-0.02, 0.02), u + 0.055, y(u) - 0.05, t, -0.14, -0.1, vary(z, st.wc, 0.16));
        }
        g.mk = M.box;
      } else {
        // Hecke: dunkler Kern, darauf Laub
        const y = (u) => lerp(hs[0], hs[4], u / L),
          c = hex(0x3c6130);
        g.hex8([q.at(0, y(0) - 0.3, -0.42), q.at(L, y(L) - 0.3, -0.42), q.at(L, y(L) + 0.92, -0.38), q.at(0, y(0) + 0.92, -0.38), q.at(0, y(0) - 0.3, 0.06), q.at(L, y(L) - 0.3, 0.06), q.at(L, y(L) + 0.92, 0.02), q.at(0, y(0) + 0.92, 0.02)], hex(0x2a4526));
        for (let j = 0; j < L * 62; j++) {
          const u = z() * L,
            k = z.i(5),
            v = k > 3 ? 0.98 : z.r(0.02, 0.98);
          g.leaf(q.at(u, y(u) + v, k > 3 ? z.r(-0.42, 0.06) : k % 2 ? 0.09 : -0.45), 0.2, k > 3 ? [0, 1, 0] : [q.at(0, 0, k % 2 ? 1 : -1)[0] - q.at(0, 0, 0)[0], 0.35, q.at(0, 0, k % 2 ? 1 : -1)[2] - q.at(0, 0, 0)[2]], vary(z, mixc(c, hex(0x86a24a), v * 0.5), 0.22));
        }
      }
      if (u1 < m.L - 0.1 && !(G0 && Math.abs(u1 - G0[0]) < 0.01) && art !== 'hecke') pfosten(m, u1, 0.94);
    });
  });
}
// ---------- Tor ----------
function torhaus(g, ctx, F, b, w, art, st, r) {
  const p = F.p(0, 0, b / 2 - 0.17),
    y = ctx.h(p[0], p[2]),
    f = new Frame(p[0], y, p[2], F.r),
    m = boxMap(f),
    x0 = w / 2 + 0.02;
  if (y < WL + 0.1 || !ctx.free(p[0], p[2], -0.3)) return false;
  for (const k of [-1, 1]) {
    const o = f.p(k * (x0 + 0.1), 0, 0);
    g.out.obst.push([o[0], o[2], 0.34]);
  }
  g.box(f, 0, -0.3, 0, w - 0.1, 0.34, 0.6, vary(r, st.lt, 0.05));
  let hl = 2.1;
  if (art === 'dach') {
    // überdachtes Tor aus Holz mit zwei Bänken
    for (const k of [-1, 1]) {
      P.stone(g, wallMap(f, k * x0 - k * 0.0 - 0.2, 0.75, k * x0 + 0.2, 0.75, 0), 0.4, -0.6, 0.62, [], st.sc, r, { t: 0.35 });
      g.mk = M.stone;
      g.box(f, k * x0, -0.6, 0, 0.4, 1.22, 1.5, P.stoneC(r, st.sc, 0.3));
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.box(f, k * x0, -0.1 + j * 0.24, -0.56 + i * 0.375, 0.47, 0.225, 0.36, P.stoneC(r, st.sc, 0.7));
      g.box(f, k * x0, 0.62, 0, 0.54, 0.08, 1.64, vary(r, st.lt, 0.06));
      g.mk = M.wood;
      for (const z of [-0.58, 0.58]) {
        g.box(f, k * x0, 0.7, z, 0.15, 1.45, 0.15, vary(r, st.tc, 0.1));
        g.tube(f.p(k * x0, 1.62, z), f.p(k * (x0 - 0.5), 2.14, z), 0.05, st.tc, 4);
      }
      g.tube(f.p(k * x0, 0.72, 0.5), f.p(k * x0, 1.7, -0.5), 0.045, st.tc, 4);
      g.tube(f.p(k * x0, 0.72, -0.5), f.p(k * x0, 1.7, 0.5), 0.045, st.tc, 4);
      g.box(f, k * x0, 2.13, 0, 0.17, 0.15, 1.6, vary(r, st.tc, 0.1));
      g.mk = M.box;
    }
    g.mk = M.wood;
    for (const z of [-0.58, 0.58]) g.box(f, 0, 2.12, z, 2 * x0 + 0.5, 0.15, 0.16, vary(r, st.tc, 0.1));
    g.mk = M.box;
    P.gableRoof(g, f, { L: 2 * x0 + 0.2, D: 0.78, y: 2.28, p: 1.05, ov: 0.26, ox: 0.3, kind: st.rk, col: st.rc, gable: 3, mat: 'holz', pc: st.wc, tc: st.tc, hip: r.is(0.5) ? 0.45 : 0, seed: r.i(1e5), winr: 0 });
    B.kreuz(g, f, 0, 3.15, 0, 0.9, IRON);
    B.haenger(g, f.p(0, 2.2, 0), 0.05, r, 3.2);
    hl = 1.5;
  } else {
    const H = art === 'bogen' ? 2.0 : 1.75;
    for (const k of [-1, 1]) {
      const x = k * (x0 + 0.14);
      g.mk = M.stone;
      for (let v = -0.6, i = 0; v < H - 0.02; v += 0.36, i++) g.box(f, x, v, 0, 0.56 + (i % 2) * 0.05, Math.min(0.35, H - v), 0.56 + ((i + 1) % 2) * 0.05, P.stoneC(r, st.lt, 0.6));
      g.box(f, x, H, 0, 0.72, 0.11, 0.72, vary(r, st.lt, 0.06));
      g.mk = M.box;
      if (art === 'pfeiler') {
        if (r.is(0.5) || k > 0) B.schein(g, f.sub(x, H + 0.11, 0), 0, 0.04, 0, 0.22, 0.3), g.cyl(f, x, H + 0.45, 0, 0.24, 0.03, 0.18, 4, IRON, 0, false), g.box(f, x, H + 0.11, 0, 0.27, 0.05, 0.27, IRON), g.out.lamps.push([f.p(x, 0, 0)[0], f.p(x, 0, 0)[2], 2.4, y + H]);
        else g.sphere(f.p(x, H + 0.31, 0), 0.22, 0.22, 0.22, vary(r, st.lt, 0.05), 0, 10, 8);
      }
    }
    if (art === 'bogen') {
      const R = x0 + 0.1,
        n = 11;
      for (let i = 0; i < n; i++) {
        const a = (j) => Math.PI * (1 - j / n);
        g.arc(m, 0, H + 0.1, R - 0.2, R + 0.24 + (i === 5 ? 0.12 : 0), a(i + 1) , a(i), 1, -0.27, 0.27, P.stoneC(r, st.lt, 0.6));
      }
      B.kreuz(g, f, 0, H + R + 0.42, 0, 1.2, vary(r, st.lt, 0.05), 0.12);
      P.lantern(g, { at: (u, v, o) => m.at(u, v, o + 0.28) }, x0 + 0.14, 1.35, r);
      hl = H - 0.1;
    }
  }
  // zwei Flügel, einer steht offen
  for (const k of [-1, 1]) {
    const e = f.sub(k * (x0 - 0.12), 0, 0, k > 0 ? Math.PI : 0),
      auf = k < 0 ? 1.2 : -0.12,
      q = boxMap(e.sub(0, 0.12, 0, auf)),
      l = x0 - 0.16;
    if (art === 'dach' || st.holz) {
      g.mk = M.wood;
      for (const v of [0.12, 0.8]) g.hx(q, 0, l, v, v + 0.09, -0.025, 0.02, st.wc);
      g.beam(q, 0.03, 0.17, l - 0.03, 0.84, 0.08, -0.02, 0.015, st.wc);
      for (let i = 0; i < 5; i++) g.hx(q, (i / 5) * l + 0.02, ((i + 0.72) / 5) * l + 0.02, 0, 1.0 + 0.16 * Math.sin((i / 4) * 1.57), 0.02, 0.05, vary(r, st.wc, 0.14));
      g.mk = M.box;
    } else {
      const n = 6,
        T = (u) => hl * 0.72 + 0.3 * Math.sin((u / l) * 1.57);
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * l;
        g.hx(q, u - 0.014, u + 0.014, 0, T(u), -0.014, 0.014, IRON);
        g.sphere(q.at(u, T(u) + 0.03, 0), 0.026, 0.045, 0.026, GOLD, 0, 5, 4);
        if (i < n) {
          g.beam(q, u, T(u) - 0.1, u + l / n, T(u + l / n) - 0.1, 0.035, -0.016, 0.016, IRON);
          g.arc(q, u + l / n / 2, hl * 0.36, 0.05, 0.068, 0, TAU, 8, -0.01, 0.01, i % 2 ? GOLD : IRON);
        }
      }
      for (const v of [0.05, hl * 0.3, hl * 0.42]) g.hx(q, 0, l, v, v + 0.028, -0.017, 0.017, IRON);
    }
  }
  return true;
}
// ---------- Gruft ----------
function gruft(g, ctx, f, w, l, st, r) {
  const S = rectSides(f, w / 2, l / 2, 0),
    H = 2.05,
    c = mixc(st.lt, STEIN[r.i(5)], 0.4),
    lo = -1.2;
  B.sockel(g, S, c, r, lo, 0.24);
  S.forEach((m, s) => {
    P.masonry(g, m, m.L, 0.2, H, c, r, { row: 0.4, len: 0.8, rough: 0.4 });
    P.quoins(g, m, 0, 1, 0.24, H, st.lt, r, { o1: 0.09, w: [0.22, 0.32], h: 0.4 });
    P.quoins(g, m, m.L, -1, 0.24, H, st.lt, r, { o1: 0.09, w: [0.22, 0.32], h: 0.4 });
    g.hx(m, -0.12, m.L + 0.12, H - 0.02, H + 0.16, -0.1, 0.18, st.lt);
    if (s % 2) P.win(g, m, m.L / 2, 1, 0.36, 0.55, r, { kind: 'gothic', frame: st.lt, lit: 0.3, mull: 0, lead: glas(0.4, r.i(5), 1) });
  });
  P.gableRoof(g, f.sub(0, 0, 0, Math.PI / 2), { L: l, D: w / 2, y: H + 0.16, p: 0.72, ov: 0.2, ox: 0.2, kind: 'schiefer', col: PAL.schiefer[r.i(5)], mat: 'stein', gable: 1, pc: c, tc: st.tc, X: { st: 1, sc: c, jk: 0, band: 1 }, seed: r.i(1e5), winr: 0 });
  rose(g, S[0], w / 2, H + 0.16 + w * 0.15, Math.min(0.2, w * 0.1), r, { fr: st.lt, pal: r.i(5) });
  // Tür mit zwei Säulen
  P.door(g, S[0], w / 2, r, { w: 0.8, h: 1.7, v: 0.1, paint: hex(0x3e5a50), frame: st.lt, stoneC: st.lt, step: true });
  for (const k of [-1, 1]) {
    const x = k * 0.72;
    if (Math.abs(x) > w / 2 - 0.05) continue;
    g.cyl(f, x, -0.3, l / 2 + 0.24, 0.17, 0.17, 0.55, 8, st.lt);
    g.cyl(f, x, 0.25, l / 2 + 0.24, 0.11, 0.095, H - 0.45, 10, st.lt);
    g.cyl(f, x, H - 0.2, l / 2 + 0.24, 0.1, 0.18, 0.18, 8, st.lt);
    B.grablicht(g, f.sub(k * 0.5, 0.28, l / 2 + 0.42), 0, 0, r, k > 0 ? 2.2 : 0);
  }
  B.kreuz(g, f, 0, H + 0.16 + w * 0.36 + 0.12, l / 2 + 0.1, 1, st.lt, 0.1);
  P.ivy(g, S[3], l, H, r, r.is(0.5));
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const p = f.p((i * w) / 3, 0, (j * l) / 3);
    g.out.obst.push([p[0], p[2], 0.55]);
  }
}
export function friedhof(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 27, ...a),
    near = toPath(it, ctx),
    { F, a, b } = B.richte(it, ctx, near ? near.s : 0),
    q = R(1),
    st = B.aussehen(it, R, ['schindel', 'schiefer', 'ziegel']),
    A = a * b,
    zn = it.zn || R(2).p(['stein', 'stein', 'eisen', 'stein', 'holz', 'hecke']),
    tr = it.tr || R(3).p(zn === 'holz' ? ['dach'] : zn === 'eisen' ? ['pfeiler', 'bogen'] : ['dach', 'bogen', 'pfeiler', 'dach']),
    mi = it.mi || R(4).p(A > 52 ? ['kreuz', 'gruft', 'gruft', 'baum'] : ['kreuz', 'baum']),
    ba = it.bm ?? R(5).p([1, 1, 2, 3]),
    tw = clamp(a * 0.26, 1.3, 1.9),
    belegt = [], // [x, z, Radius] im Rahmen
    quer = it.w > 5 && it.d > 5,
    frei = (x, z, m) => belegt.every((o) => hyp(o[0] - x, o[1] - z) > o[2] + m);
  g.fm = { rs: 0, rp: 0, sd: it.seed };
  g.seed = it.seed;
  g.out.obst = [];
  st.lt = mixc(st.lt, STEIN[R(6).i(5)], 0.35);
  zaun(g, ctx, F, a, b, zn, st, R(7), tw + 0.75);
  torhaus(g, ctx, F, b, tw, tr, st, R(8));
  const p0 = F.p(0, 0, b / 2 + 1);
  g.out.door = p0;
  // ---------- Mitte ----------
  const v = R(9),
    mz = quer ? 0 : -b * 0.18;
  if (mi === 'gruft') {
    const w = clamp(a * 0.26, 1.7, 2.6),
      l = clamp(b * 0.28, 1.7, 3),
      z = -b / 2 + l / 2 + 0.75;
    if (B.stell(g, ctx, F, 0, z, 0, (e) => gruft(g, ctx, e, w, l, st, R(10)), w / 2, 1.5)) belegt.push([0, z, Math.max(w, l) / 2 + 0.35], [0, z + l / 2 + 0.5, 0.8]);
  }
  if (mi === 'kreuz' || (mi === 'gruft' && quer && A > 90)) {
    const g1 = (e) => {
      g.mk = M.stone;
      for (let i = 0; i < 3; i++) g.cyl(e, 0, -0.5 + (i ? 0.5 + (i - 1) * 0.2 + 0.2 : 0), 0, 0.95 - i * 0.24, 0.93 - i * 0.24, i ? 0.2 : 0.7, 8, vary(v, st.lt, 0.07));
      g.box(e, 0, 0.6, 0, 0.44, 0.5, 0.44, st.lt);
      g.box(e, 0, 1.1, 0, 0.54, 0.08, 0.54, st.lt);
      const m = boxMap(e);
      g.hq(m, -0.13, 0.13, -0.09, 0.09, 1.18, 3.1, -0.09, 0.09, st.lt);
      g.hx(m, -0.52, 0.52, 2.42, 2.62, -0.085, 0.085, st.lt);
      g.arc(m, 0, 2.52, 0.27, 0.37, 0, TAU, 20, -0.06, 0.06, vary(v, st.lt, 0.05));
      for (const [x, y] of [[-0.52, 2.52], [0.52, 2.52], [0, 3.12]]) g.sphere(m.at(x, y, 0), 0.12, 0.12, 0.1, st.lt, 0, 7, 5);
      g.mk = M.box;
      for (let i = 0; i < 5; i++) B.grablicht(g, e, Math.sin(i * 1.26 + 0.4) * 0.56, Math.cos(i * 1.26 + 0.4) * 0.56, v, i ? 0 : 3);
      const o = e.p(0, 0, 0);
      g.out.obst.push([o[0], o[2], 1]);
    };
    // die Lichter stehen auf der obersten Stufe
    if (B.stell(g, ctx, F, 0, mz, 0, (e) => g1(e), 0.8)) belegt.push([0, mz, 1.35]);
  }
  if (mi === 'baum' && B.stell(g, ctx, F, 0, mz, 0, (e) => {
    const RR = clamp(Math.min(a, b) * 0.3, 1.5, 3);
    B.baum(g, e, R(11), 1.5 + RR * 0.42, RR, ba === 2 ? 'eibe' : it.seed % 2 ? 'linde' : 'eiche');
    // Rundbank
    for (let i = 0; i < 8; i++) {
      const s = e.sub(0, 0, 0, (i * TAU) / 8);
      g.mk = M.wood;
      for (const z of [0.72, 0.88]) g.box(s, 0, 0.42, z, z * 0.83, 0.05, 0.14, vary(v, st.wc, 0.12));
      g.box(s, 0, -0.1, 0.8, 0.09, 0.52, 0.26, vary(v, st.tc, 0.1));
      g.mk = M.box;
    }
    const o = e.p(0, 0, 0);
    g.out.obst.push([o[0], o[2], 1]);
  }, 0.8)) belegt.push([0, mz, 1.4]);
  // ---------- Alte Bäume am Rand ----------
  const nb = ba ? clamp(Math.round(A / 34), 1, 5) - (mi === 'baum' ? 1 : 0) : 0;
  for (let i = 0; i < nb; i++) {
    const t = R(12, i),
      k = [[-1, -1], [1, -1], [1, 1], [-1, 1]][(i + (it.seed % 4)) % 4],
      RR = clamp(Math.min(a, b) * t.r(0.16, 0.23), 1, 2),
      x = k[0] * (a / 2 - 0.95 - t() * 0.4),
      z = i > 3 ? 0.9 : k[1] * (b / 2 - 0.95 - t() * 0.4);
    if (!frei(x, z, 0.5)) continue;
    if (B.stell(g, ctx, F, x, z, t() * TAU, (e) => {
      if (ba === 3) B.kahl(g, e, t, 3 + RR * 0.9);
      else if (ba === 2) B.baum(g, e, t, 0.9 + RR * 0.3, RR * 0.85, 'eibe', 760);
      else B.baum(g, e, t, 1.4 + RR * 0.5, RR, t.p(['eiche', 'linde', 'alt']));
      const o = e.p(0, 0, 0);
      g.out.obst.push([o[0], o[2], 0.45]);
    }, 0.5, 2.2)) belegt.push([x, z, 0.62]);
  }
  // ---------- Gräber in Reihen, jede Reihe etwas anders ----------
  const dz = q.r(1.95, 2.25),
    nz = Math.max(1, Math.floor((b - 1.7) / dz)),
    z0 = (-nz * dz) / 2 + (b - 1.7 - nz * dz) * 0,
    weg = 0.72;
  let n = 0,
    lampen = 0,
    rabe = 0;
  for (let j = 0; j < nz; j++) {
    const z = z0 + j * dz + 0.45; // hier steht der Stein, das Beet liegt davor
    for (const s of [-1, 1]) {
      const breit = a / 2 - 0.62 - weg,
        nx = Math.floor(breit / 1.12 + 0.12);
      for (let i = 0; i < nx; i++) {
        const t = R(20, j, s + 1, i),
          x = s * (weg + ((i + 0.5) * breit) / nx) + t.r(-0.09, 0.09),
          zz = z + t.r(-0.13, 0.13),
          l = Math.min(1.25, dz - 0.75);
        if (t.is(0.12)) continue;
        if (quer && Math.abs(zz + 0.35) < 0.95 && Math.abs(zz + 0.35) > -1 && (zz > -0.55 || zz + 0.35 + l > -0.5) && zz < 0.62) continue;
        if (!frei(x, zz + 0.1, 0.35) || !frei(x, zz + 0.9, 0.4)) continue;
        const o = F.p(x, 0, zz + l * 0.65);
        if (!ctx.free(o[0], o[2], 0.3)) continue;
        B.stell(g, ctx, F, x, zz, t.r(-0.09, 0.09), (e) => {
          const art = t.p([0, 1, 2, 0, 1, 3, 4, 5, 6, 7, 7, 8, 9, 3, 2]);
          grabstein(g, e, t, art);
          const y = ctx.h(o[0], o[2]);
          if (Math.abs(y - e.y) < 0.32) beet(g, new Frame(o[0], (y + e.y) / 2 + 0.01, o[2], e.r), t, l, lampen < 7 && t.is(0.45) ? (lampen++, 1.5) : 0);
          const w = e.p(0, 0, 0);
          g.out.obst.push([w[0], w[2], 0.32]);
          if (rabe < 2 && t.is(0.12) && (art === 5 || art < 2)) {
            rabe++;
            B.rabe(g, e.sub(0, art === 5 ? 0.56 : 0.98, art === 5 ? 0.2 : 0, t.r(-1, 1)), t);
          }
          n++;
        }, 0.25, 3);
      }
    }
  }
  // Kleines am Weg: Bank, Gießkannen am Brunnenstein
  const u = R(30);
  for (const k of [-1, 1]) if (quer && frei(k * (a / 2 - 0.75), 0, 0.5)) B.stell(g, ctx, F, k * (a / 2 - 0.72), 0, (-k * Math.PI) / 2, (e) => (k > 0 ? e.steil || mini.bench(g, e, u) : wasserstein(g, e, u, st)), 0.3);
  for (let i = 0; i < 4; i++) {
    const x = u.r(-0.46, 0.46) * a,
      z = u.r(-0.46, 0.46) * b;
    if (Math.abs(x) > 1 && Math.abs(z) > 1 && frei(x, z, 0.4)) B.stell(g, ctx, F, x, z, 0, (e) => [0, 1, 2].forEach((j) => B.pilz(g, e, Math.sin(j * 2) * 0.18, 0, Math.cos(j * 2) * 0.18, u.r(0.7, 1.2), hex(0xb0673a), u)), 0.2);
  }
  return g;
}
function wasserstein(g, f, r, st) {
  g.mk = M.stone;
  g.box(f, 0, -0.3, 0, 0.95, 0.8, 0.6, P.stoneC(r, st.lt, 0.5));
  for (const m of rectSides(f, 0.5, 0.32, 0)) g.hx(m, 0, m.L, 0.44, 0.6, -0.12, 0, vary(r, st.lt, 0.06));
  g.box(f, 0, -0.3, -0.42, 0.3, 1.55, 0.26, vary(r, st.lt, 0.06));
  g.mk = M.box;
  g.box(f, 0, 0.5, 0, 0.76, 0.05, 0.4, hex(0x3f7f8c));
  g.tube(f.p(0, 1.02, -0.3), f.p(0, 1, -0.06), 0.028, IRON, 5);
  for (const x of [0.72, 0.98]) {
    const e = f.sub(x, 0, r.r(-0.1, 0.2), r() * 3);
    g.cyl(e, 0, 0, 0, 0.12, 0.1, 0.24, 8, hex(0x6e7f7a));
    g.tube(e.p(0.1, 0.06, 0), e.p(0.3, 0.27, 0), 0.018, hex(0x6e7f7a), 4);
    g.tube(e.p(-0.1, 0.05, 0), e.p(-0.05, 0.33, 0), 0.014, hex(0x6e7f7a), 4);
  }
}
// ---------- Steinkreis ----------
const LICHT = { blau: [hex(0x3aa8ff), hex(0x8fe6ff)], gruen: [hex(0x2fd08a), hex(0xa8ffd0)], gold: [hex(0xffa838), hex(0xffe08a)], lila: [hex(0xa05cff), hex(0xe0b4ff)] };
// Zeichen auf den Steinen, als Linienzüge in einem Feld von -1 bis 1
const ZEICHEN = [
  [...Array(15)].map((_, i) => [Math.cos(i * 0.62) * (0.12 + i * 0.058), Math.sin(i * 0.62) * (0.12 + i * 0.058)]), // Spirale
  [[-0.5, -1], [-0.5, 1], [0.6, 0.45], [-0.5, -0.1]],
  [[-0.6, -1], [-0.6, 0.6], [0, 1], [0.6, 0.6], [0.6, -1]],
  [[0, -1], [0, 1], null, [-0.7, 0.2], [0, 0.85], [0.7, 0.2]],
  [[-0.7, -0.7], [0.7, 0.7], null, [-0.7, 0.7], [0.7, -0.7], null, [-0.9, 0], [0.9, 0]],
  [[0, 1], [0.75, 0], [0, -1], [-0.75, 0], [0, 1], null, [-0.3, 0], [0.3, 0]],
  [[-0.7, 0.9], [0.1, 0.35], [-0.4, 0], [0.7, -0.9]],
];
export function steinkreis(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 29, ...a),
    r0 = it.r,
    q = R(1),
    near = ctx.nearPath(it.x, it.z),
    a0 = near ? Math.atan2(near.x - it.x, near.z - it.z) : (it.rot || 0) + 0.4,
    bo = it.bo || R(2).p(r0 < 2.4 ? ['ring', 'schnecke'] : r0 < 3.6 ? ['ring', 'tore', 'schnecke', 'tore'] : ['tore', 'doppel', 'doppel', 'schnecke']),
    mi = it.mi || R(3).p(r0 < 2 ? ['altar', 'feuer'] : ['altar', 'altar', 'baum', 'feuer', 'quelle']),
    li = LICHT[it.lf || R(4).p(['blau', 'gruen', 'blau', 'lila', 'gold'])],
    HS = 0.75 + (it.h || 2) * 0.48 + r0 * 0.08,
    col = [hex(0x8f8b7c), hex(0x83888a), hex(0x9a9078), hex(0x7a7f78)][R(5).i(4)],
    L = new G(it.seed), // leuchtende Zeichen
    ur = [it.x, ctx.h(it.x, it.z), it.z],
    lo = (p) => [p[0] - ur[0], p[1] - ur[1], p[2] - ur[2]],
    F = new Frame(...ur, a0),
    // ein Ort auf der Wiese, oder nichts
    ort = (x, z, rot, m = 0.3) => {
      const p = F.p(x, 0, z);
      if (!ctx.free(p[0], p[2], m)) return null;
      const y = ctx.h(p[0], p[2]);
      return y < WL + 0.05 ? null : new Frame(p[0], y, p[2], F.r + rot);
    },
    obst = (f, r) => g.out.obst.push([f.x, f.z, r]);
  // Zeichen auf die Vorderseite (+z) malen
  const zeichen = (f, hit, v, s, k) => {
    const o0 = f.p(0, 0, 0),
      z1 = f.p(0, 0, 1),
      d = [o0[0] - z1[0], 0, o0[2] - z1[2]];
    let last = null;
    const zug = [];
    // kurze Stücke, damit der Strich jeder Kante folgt
    ZEICHEN[k].forEach((e, i, l) => {
      const v = l[i - 1];
      if (e && v) for (let n = Math.ceil((hyp(e[0] - v[0], e[1] - v[1]) * s) / 0.09), j = 1; j < n; j++) zug.push([lerp(v[0], e[0], j / n), lerp(v[1], e[1], j / n)]);
      zug.push(e);
    });
    for (const e of zug) {
      if (!e) {
        last = null;
        continue;
      }
      const p = f.p(e[0] * s, v + e[1] * s, 0),
        h = hit([p[0] - d[0] * 3, p[1], p[2] - d[2] * 3], d),
        t = h && [h[0] - d[0] * 0.026, h[1], h[2] - d[2] * 0.026];
      if (t && last) {
        L.tube(lo(last), lo(t), 0.024, li[0], 3);
        g.tube(last.map((v, i) => v + d[i] * 0.024), t.map((v, i) => v + d[i] * 0.024), 0.018, col.map((v) => v * 0.5), 3); // am Tag nur eine Rille
        B.ruhig(L, L.n - 3);
      }
      last = t;
    }
  };
  // aufrechter Stein: w breit, h hoch, t dick, das Gesicht nach +z
  const stein = (f, r, w, h, t, k = -1, tief = 0.35) => {
    const e = B.neig(f, r.r(-0.07, 0.07), r.r(-0.09, 0.05)),
      n0 = g.n,
      R0 = (h + tief) / 1.64;
    g.mk = M.stone;
    kante(g, e, r, [0, h - R0 * 0.74, 0], [w / 1.8, R0, t / 1.8], 13, vary(r, col, 0.1), 0.85, 2);
    g.mk = M.box;
    const hit = B.treffer(g, n0, g.n);
    if (k >= 0) zeichen(e, hit, h * r.r(0.5, 0.64), Math.min(w * 0.36, 0.36), k);
    // Moos klettert von unten hoch, Farn und Halme am Fuß
    for (let i = 0; i < 14; i++) {
      const a = r() * TAU,
        d = [Math.sin(a), 0, Math.cos(a)],
        p = e.p(0, r() ** 2 * h * 0.75 + 0.03, 0),
        c = hit([p[0] + d[0] * 3, p[1], p[2] + d[2] * 3], d.map((v) => -v));
      if (c) for (let j = 0; j < 3; j++) g.leaf([c[0] + d[0] * 0.03 + r.r(-0.07, 0.07), c[1] + r.r(-0.08, 0.08), c[2] + d[2] * 0.03 + r.r(-0.07, 0.07)], r.r(0.12, 0.2), [d[0], 0.6, d[2]], vary(r, i % 3 ? hex(0x73893a) : hex(0x97a552), 0.2));
    }
    for (let i = 0; i < 5; i++) {
      const a = r() * TAU;
      B.halme(g, f.p((Math.sin(a) * w) / 1.7, 0, (Math.cos(a) * t) / 1.5), r, 4, r.r(0.2, 0.36), i % 2 ? hex(0x5f8431) : hex(0x6f8f3a));
    }
    obst(f, Math.max(w, t) / 2 + 0.05);
  };
  let z = 0;
  const nz = () => (it.seed + z++ * 3) % ZEICHEN.length;
  // Tor aus zwei Steinen und einem Balken, x quer, Gesicht nach +z
  const tor = (f, r, w, h, balken = true) => {
    const s = [-1, 1].map((k) => {
        const p = f.p(k * w * 0.36, 0, 0);
        return ctx.free(p[0], p[2], 0.2) ? new Frame(p[0], ctx.h(p[0], p[2]), p[2], f.r) : null;
      }),
      top = Math.max(...s.map((e) => (e ? e.y : -99))) + h;
    if (!s[0] || !s[1]) return s.forEach((e) => e && stein(e, r, w * 0.4, h * 0.8, w * 0.3, nz()));
    s.forEach((e) => stein(e, r, w * 0.38, top - e.y, w * 0.3, nz(), 0.35));
    if (!balken) return;
    const e = new Frame(f.x, top - 0.04, f.z, f.r + r.r(-0.04, 0.04));
    g.mk = M.stone;
    kante(g, e, r, [0, 0.17, 0], [w * 0.66, 0.24, w * 0.21], 13, vary(r, col, 0.1), 0.9, 2);
    g.mk = M.box;
    for (let i = 0; i < 18; i++) g.leaf(e.p(r.r(-0.5, 0.5) * w, 0.33 + r() * 0.04, r.r(-0.13, 0.13) * w), r.r(0.12, 0.22), [0, 1, 0], vary(r, B.MOOS, 0.25));
    for (let i = 0; i < 4; i++) {
      // Ranken hängen herab
      const x = r.r(-0.45, 0.45) * w;
      for (let v = 0; v < r.r(0.2, 0.6); v += 0.07) g.leaf(e.p(x + r.r(-0.03, 0.03), 0.2 - v, w * 0.2), 0.12, [0, 0.4, 1], vary(r, hex(0x5a7a34), 0.25));
    }
  };
  // Runde aus n Orten, vorn bleibt eine Lücke zum Weg
  const runde = (rad, n, fn, luecke = true) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU,
        r = R(10, (rad * 10) | 0, i);
      if (luecke && Math.min(a, TAU - a) < Math.PI / n - 0.01 + 0.02 && n > 6) continue;
      const f = ort(Math.sin(a) * rad, Math.cos(a) * rad, a + Math.PI, 0.3);
      if (f) fn(f, r, i);
    }
  };
  g.out.obst = [];
  const rs = r0 - 0.35;
  if (bo === 'ring') {
    const n = Math.max(6, Math.round((TAU * rs) / 1.55));
    runde(rs, n, (f, r, i) => {
      if (r.is(0.1) && i) {
        // umgefallen
        g.mk = M.stone;
        kante(g, f, r, [0, 0.12, 0.3], [0.32, 0.26, HS * 0.42], 13, vary(r, col, 0.1), 1, 1);
        g.mk = M.box;
        for (let j = 0; j < 8; j++) g.leaf(f.p(r.r(-0.2, 0.2), 0.36, 0.3 + r.r(-0.4, 0.4) * HS), 0.16, [0, 1, 0], vary(r, B.MOOS, 0.2));
        obst(f, 0.4);
      } else stein(f, r, r.r(0.62, 0.98), HS * r.r(0.68, 1.12), r.r(0.36, 0.52), nz());
    });
  } else if (bo === 'schnecke') {
    // die Steine werden zur Mitte hin immer größer
    const n = Math.round(7 + r0 * 2.4);
    let a = 0.55;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1),
        rad = lerp(rs, Math.min(rs * 0.42, 1.7) + 0.3, t),
        r = R(11, i),
        f = ort(Math.sin(a) * rad, Math.cos(a) * rad, a + Math.PI, 0.2);
      if (f) stein(f, r, lerp(0.36, 0.95, t) * r.r(0.9, 1.1), lerp(0.4, HS * 1.15, t) * r.r(0.93, 1.07), lerp(0.24, 0.42, t), t > 0.3 || i % 2 ? nz() : -1);
      a += lerp(0.85, 1.4, t) / rad;
    }
  } else {
    const n = Math.max(5, Math.round((TAU * rs) / 2.35)),
      w = Math.min(1.95, (TAU * rs) / n / 1.12);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        r = R(12, i),
        f = ort(Math.sin(a) * rs, Math.cos(a) * rs, a + Math.PI, 0.1);
      // vorn steht immer ein ganzes Tor, hier und da fehlt ein Balken
      if (f) tor(f, r, i ? w : w * 1.08, HS * (i ? r.r(0.94, 1.03) : 1.1) + 0.25, !i || !r.is(0.24));
    }
    if (bo === 'doppel' || r0 > 4.4) {
      const ri = rs * 0.56,
        k = Math.max(5, Math.round((TAU * ri) / 1.25));
      // Hufeisen aus schlanken Steinen, offen zum Weg
      for (let i = 0; i < k; i++) {
        const a = lerp(0.85, TAU - 0.85, i / (k - 1)),
          r = R(13, i),
          f = ort(Math.sin(a) * ri, Math.cos(a) * ri, a + Math.PI, 0.2);
        if (f) stein(f, r, r.r(0.42, 0.56), HS * (0.62 + 0.5 * Math.sin((i / (k - 1)) * Math.PI)), 0.34, nz());
      }
    }
  }
  // ---------- Mitte ----------
  const m = R(20),
    c = ort(0, 0, 0, 0.3);
  if (c) {
    if (mi === 'altar') {
      g.mk = M.stone;
      const n0 = g.n;
      for (const x of [-0.45, 0.45]) kante(g, c, m, [x, 0.16, 0], [0.24, 0.42, 0.34], 11, vary(m, col, 0.1), 0.6, 1);
      kante(g, c, m, [0, 0.62, 0], [0.98, 0.18, 0.56], 16, vary(m, col.map((v) => v * 1.1), 0.05), 0.35, 1);
      g.mk = M.box;
      // Zeichen liegt oben auf der Platte
      const hit = B.treffer(g, n0, g.n);
      let last = null;
      for (const e of ZEICHEN[0]) {
        const p = c.p(e[0] * 0.38, 3, e[1] * 0.38),
          h = hit(p, [0, -1, 0]);
        if (h && last) {
          const n1 = L.n;
          L.tube(lo([last[0], last[1] + 0.036, last[2]]), lo([h[0], h[1] + 0.036, h[2]]), 0.022, li[0], 3);
          B.ruhig(L, n1);
          g.tube(last, h, 0.017, col.map((v) => v * 0.5), 3);
        }
        last = h;
      }
      for (const [x, y] of [[-0.62, 0.2], [0.62, -0.15], [0.52, 0.22]]) {
        const h = hit(c.p(x, 3, y), [0, -1, 0]);
        if (h) B.kerze(g, h, m.r(0.1, 0.22), m, 0.035);
      }
      g.out.lamps.push([c.x, c.z, 2.4, c.y + 0.8]);
      obst(c, 0.9);
    } else if (mi === 'baum') {
      // Weißdorn in Blüte, Bänder an den Zweigen
      const RR = clamp(r0 * 0.34, 0.9, 1.8),
        t = 1.1 + RR * 0.35;
      B.baum(g, c, m, t, RR, 'linde');
      for (let i = 0; i < 130 * RR; i++) {
        // Blüten in kleinen Büscheln
        const a = m() * TAU,
          y = m.r(-0.15, 1),
          k = Math.sqrt(1 - y * y) * RR * m.r(1.02, 1.2),
          o = c.p(Math.sin(a) * k, t + RR * (0.72 + y * 0.86), Math.cos(a) * k);
        for (let j = 0; j < 3; j++) g.leaf([o[0] + m.r(-0.08, 0.08), o[1] + m.r(-0.08, 0.08), o[2] + m.r(-0.08, 0.08)], 0.12, [Math.sin(a), y + 0.3, Math.cos(a)], m.p([hex(0xfdf6ee), hex(0xf9dfe0), hex(0xf6ead2)]), K.cloth);
      }
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7,
          k = RR * m.r(0.65, 0.92),
          p = c.p(Math.sin(a) * k, t + RR * 0.28 + m.r(-0.1, 0.2), Math.cos(a) * k),
          b = m.p([hex(0xc84a3e), hex(0x3f7fb8), hex(0xe6b63e), hex(0xf0e8d6)]);
        for (let j = 0; j < 4; j++) g.leaf([p[0], p[1] - j * 0.13, p[2]], 0.15, [Math.sin(a), 0.1, Math.cos(a)], b, K.cloth);
      }
      obst(c, 0.45);
    } else if (mi === 'feuer') {
      g.mk = M.stone;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        kante(g, c.sub(Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62, a), m, [0, 0.06, 0], [0.24, 0.2, 0.18], 9, vary(m, col, 0.14), 0.4, 1);
      }
      g.mk = M.wood;
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26;
        g.tube(c.p(Math.sin(a) * 0.4, 0.05, Math.cos(a) * 0.4), c.p(-Math.sin(a) * 0.05, 0.48, -Math.cos(a) * 0.05), 0.06, vary(m, hex(0x4a3426), 0.2), 5);
      }
      g.mk = M.box;
      for (let i = 0; i < 26; i++) {
        const v = m();
        g.leaf(c.p(m.r(-0.24, 0.24) * (1 - v), 0.18 + v * 0.75, m.r(-0.24, 0.24) * (1 - v)), 0.3 * (1.15 - v), [0, 1, 0], mixc(li[0], li[1], m()), K.fire);
      }
      g.out.lamps.push([c.x, c.z, 4, c.y + 0.6]);
      obst(c, 0.75);
    } else {
      // Quelle in einem Ring aus Steinen
      g.mk = M.stone;
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * TAU;
        kante(g, c.sub(Math.sin(a) * 0.86, 0, Math.cos(a) * 0.86, a), m, [0, 0.05, 0], [0.28, m.r(0.2, 0.34), 0.2], 9, vary(m, col, 0.14), 0.7, 1);
      }
      kante(g, c.sub(0, 0, -0.78), m, [0, 0.35, 0], [0.42, 0.62, 0.3], 13, vary(m, col, 0.1), 0.8, 1);
      g.mk = M.box;
      for (let i = 0; i < 12; i++) {
        const a = (j) => ((i + j) / 12) * TAU,
          p = (j, k) => c.p(Math.sin(a(j)) * k, 0.12, Math.cos(a(j)) * k);
        g.quad(p(0, 0), p(0, 0.76), p(1, 0.76), p(1, 0), hex(0x2f7f94), 0, null, null, [0, 1, 0]);
      }
      const n1 = L.n;
      for (const k of [0.28, 0.5]) for (let i = 0; i < 16; i++) {
        const p = (j) => lo(c.p(Math.sin(((i + j) / 16) * TAU) * k, 0.145, Math.cos(((i + j) / 16) * TAU) * k));
        L.tube(p(0), p(1), 0.014, li[1], 3);
      }
      B.ruhig(L, n1);
      obst(c, 0.95);
    }
  }
  // Hexenring aus Pilzen, die Hüte leuchten nachts
  const pz = R(21),
    rp = mi === 'baum' ? Math.max(0.8, r0 * 0.3) : clamp(r0 * 0.52, 1.15, 2.2);
  if (bo !== 'schnecke' && bo !== 'doppel')
    for (let i = 0, n = Math.round(rp * 9); i < n; i++) {
      const a = (i / n) * TAU + pz.r(-0.1, 0.1),
        k = rp + pz.r(-0.12, 0.12),
        s = pz.r(0.7, 1.5),
        f = ort(Math.sin(a) * k, Math.cos(a) * k, 0, 0.1);
      if (!f || Math.abs(Math.sin(a / 2)) < 0.12) continue;
      B.pilz(g, f, 0, 0, 0, s, pz.is(0.4) ? hex(0xb84a34) : hex(0xcfb48a), rng(it.seed, i));
      const n1 = L.n;
      for (let j = 0; j < 5; j++) L.leaf(lo(f.p(Math.sin(j * 2.5) * 0.05 * s, 0.2 * s, Math.cos(j * 2.5) * 0.05 * s)), 0.06 * s, [0, 1, 0], li[1], K.fire);
      B.ruhig(L, n1);
    }
  // Trittsteine zur Mitte
  for (let i = 0; i < 4; i++) {
    const f = ort(q.r(-0.15, 0.15), lerp(r0 + 0.3, 1.5, i / 4), q.r(-0.4, 0.4), 0.05);
    if (f && bo !== 'schnecke') g.cyl(f, 0, -0.12, 0, 0.33, 0.29, 0.17, 7, vary(q, col, 0.12));
  }
  // ---------- Leuchten: jeden Abend erscheint Strich um Strich ----------
  if (!ctx.pic) {
    const ph = it.seed % 7;
    if (L.n) {
      const N = L.n * 6;
      g.out.anim.push({ k: 'teil', g: L, p: ur, r: 0, f: (me, t) => {
        const n = U.uNight.value,
          k = clamp((n - 0.12) / 0.6);
        me.castShadow = false;
        me.visible = k > 0.01;
        me.geometry.setDrawRange(0, Math.ceil((k * N) / 6) * 6);
      } });
    }
    // Funken ziehen langsam im Kreis
    for (const s of [0, 1]) {
      const W = new G(it.seed + s),
        r = R(30, s);
      for (let i = 0; i < Math.round(7 + r0 * 2.2); i++) {
        const a = r() * TAU,
          k = r0 * r.r(0.25, 1.05),
          p = [Math.sin(a) * k, r.r(0.5, HS + 1), Math.cos(a) * k],
          d = r.r(0.05, 0.09);
        W.sphere(p, d * 0.5, d * 0.5, d * 0.5, li[(i + s) % 2], K.fire, 5, 4);
      }
      B.ruhig(W, 0);
      g.out.anim.push({ k: 'teil', g: W, p: ur, r: 0, f: (me, t, dt, v) => {
        const n = clamp((U.uNight.value - 0.25) / 0.5);
        me.castShadow = false;
        me.visible = n > 0.02;
        me.rotation.y = (s ? -0.07 : 0.1) * t + ph;
        me.position.y = ur[1] + (v?.y || 0) + 0.22 * Math.sin(t * 0.6 + ph + s * 2);
        me.scale.setScalar(Math.max(0.01, n));
      } });
    }
  }
  return g;
}
