// Wassermühle und Sägemühle: Rad am Fluss oder unter einem hölzernen Gerinne
import { G, Frame, wallMap, rectSides, boxMap, K, M } from './geo.js';
import { hex, vary, lerp, clamp, TAU, mixc, hyp } from './util.js';
import * as P from './parts.js';
import { mini } from './props.js';
import { WL } from './shade.js';
import { wing, roof, lean, courses, creeper, dormer, swing, tools } from './build2.js';
import { hausplatz, anfang, bar, klotz, staender, halle, plaetze, streu, kram, boden, zaun, stamm, stammlager, bretter, haufen, leiter, dreh, ROPE, WASSER, HELL, FRISCH, STIRN } from './werk-teile.js';
const { PAL, IRON } = P,
  MOOS = hex(0x55663a),
  NASS = hex(0x4a3a2c);
// Mühlrad um den Punkt (0, 0, 0), Achse nach außen. oben: Kästen für Wasser von oben, sonst Schaufeln
function rad(g, m, R, b, r, oben, vor, zur) {
  const mk = g.mk,
    n = Math.round(R * (oben ? 7.5 : 6.5)),
    seg = Math.max(12, n),
    holz = (k = 0) => mixc(vary(r, r.p([PAL.timber[1], PAL.wood[1], PAL.timber[3]]), 0.12), r.is(0.35) ? MOOS : NASS, k * r.r(0.35, 0.7));
  g.mk = M.wood;
  for (const z of [-b / 2, b / 2]) {
    g.arc(m, 0, 0, R - 0.17, R, 0, TAU, seg, z - 0.045, z + 0.045, () => holz(1));
    if (!oben) g.arc(m, 0, 0, R * 0.62, R * 0.62 + 0.13, 0, TAU, seg, z - 0.04, z + 0.04, () => holz(0.6));
    const sp = R > 1.9 ? 8 : 6;
    for (let i = 0; i < sp; i++) {
      const a = ((i + 0.5) / sp) * TAU;
      g.beam(m, Math.cos(a) * 0.1, Math.sin(a) * 0.1, Math.cos(a) * (R - 0.1), Math.sin(a) * (R - 0.1), 0.12, z - 0.035, z + 0.035, holz(0.3));
    }
  }
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      q = (t, rr) => [Math.cos(t) * rr, Math.sin(t) * rr],
      brett = (p0, p1, d, c) => {
        const l = hyp(p1[0] - p0[0], p1[1] - p0[1]),
          x = (-(p1[1] - p0[1]) / l) * d,
          y = ((p1[0] - p0[0]) / l) * d,
          e = (p, s, o) => m.at(p[0] + x * s, p[1] + y * s, o);
        g.hex8([e(p0, -1, -b / 2), e(p1, -1, -b / 2), e(p1, 1, -b / 2), e(p0, 1, -b / 2), e(p0, -1, b / 2), e(p1, -1, b / 2), e(p1, 1, b / 2), e(p0, 1, b / 2)], c);
      };
    if (oben) {
      // Boden des Kastens und schräge Schaufel
      brett(q(a, R * 0.76), q(a + TAU / n, R * 0.76), 0.022, holz(0.8));
      brett(q(a, R * 0.76), q(a + 0.32 * (oben > 0 ? 1 : -1), R * 0.985), 0.025, holz(1));
    } else {
      brett(q(a, R * 0.68), q(a, R * 1.05), 0.028, holz(1));
      if (R > 1.7) brett(q(a, R * 0.56), q(a, R * 0.7), 0.05, holz(0.5));
    }
  }
  // Welle mit Eisenringen
  const k = 9,
    w = R > 1.8 ? 0.2 : 0.16,
    achs = (r0, z0, z1, c) => {
      for (let i = 0; i < k; i++) {
        const [a, e] = [(i / k) * TAU, ((i + 1) / k) * TAU],
          p = (t, z) => m.at(Math.cos(t) * r0, Math.sin(t) * r0, z);
        g.quad(p(a, z0), p(e, z0), p(e, z1), p(a, z1), c, 0, m.at(0, 0, (z0 + z1) / 2), 0.4);
        if (z1 > 0) g.quad(m.at(0, 0, z1), p(a, z1), p(e, z1), p(e, z1), c, 0, m.at(0, 0, 0), 0.4);
      }
    };
  achs(w, -zur, vor, PAL.timber[2]);
  for (const z of [-b / 2 - 0.12, b / 2 + 0.1]) achs(w + 0.03, z, z + 0.07, IRON);
  achs(0.06, vor - 0.02, vor + 0.2, IRON);
  g.mk = mk;
}
// Seite des Grundrisses mit tiefem Wasser: {s, u, o} oder null
export function wasserseite(it, ctx) {
  const f = new Frame(it.x, 0, it.z, it.rot || 0),
    S = rectSides(f, it.w / 2, it.d / 2, 0);
  let b = null;
  if (!ctx.wet && !S.some((m) => [0.3, 0.5, 0.7].some((t) => ((p) => ctx.h(p[0], p[2]) < WL - 0.18)(m.at(m.L * t, 0, 3))))) return null;
  S.forEach((m, s) => {
    for (const t of [0.5, 0.36, 0.64])
      for (let o = 0.75; o < 3.3; o += 0.3) {
        const e = o + (s === 0 ? 0.4 : 0) + Math.abs(t - 0.5) * 2;
        if (b && b.e <= e) break;
        const l = Math.min(1.3, m.L * 0.3);
        if ([-l, 0, l].every((x) => [-0.35, 0.45].every((z) => ((p) => ctx.h(p[0], p[2]) < WL - 0.18 && ctx.free(p[0], p[2], 0.1))(m.at(m.L * t + x, 0, o + z))))) {
          b = { e, s, t, o };
          break;
        }
      }
  });
  return b;
}
// Vorderseite, wenn kein Weg da ist: so, dass das Rad an der Seite sitzt
const vorn = (nass, it) => (nass ? (nass.s + (it.seed % 2 ? 1 : 3)) % 4 : 0);
// Rad an der Wand m. u: Stelle, o: Abstand der Mitte. e: Richtung der Wand nach hinten. bo: Boden, y0: Höhe des Hofs
function radwerk(g, ctx, m, W, st, r) {
  const { u, o, R, cy, e, nass } = W,
    b = clamp(R * 0.36, 0.55, 0.95),
    spin = nass ? (W.fl ? 1 : -1) : e,
    c = m.at(u, cy, o),
    n = m.at(u, cy, o + 1),
    rot = Math.atan2(n[0] - c[0], n[2] - c[2]),
    vor = b / 2 + 0.34,
    zur = o + 0.1,
    X = { at: (a, v, z) => m.at(u + a, cy + v, o + z) };
  if (ctx.pic) rad(g, X, R, b, r, nass ? 0 : spin, vor, zur);
  else {
    const w = new G((r() * 1e6) | 0);
    rad(w, { at: (a, v, z) => [a, v, z] }, R, b, r, nass ? 0 : spin, vor, zur);
    const v = 0.95 / R;
    g.out.anim.push({ k: 'teil', g: dreh(w), p: c, r: rot, f: (me, t, dt) => (me.rotation.z += dt * v * spin) });
  }
  // Loch in der Wand mit Steinkranz
  const mk = g.mk;
  g.arc(m, u, cy, 0.0, 0.34, 0, TAU, 8, -0.05, 0.1, P.DARK);
  g.mk = M.stone;
  g.arc(m, u, cy, 0.33, 0.55, 0, TAU, 9, -0.05, 0.16, () => P.stoneC(r, st.lt, 0.5));
  g.mk = mk;
  const oa = o + vor + 0.05,
    grund = (a, z) => ((p) => ctx.h(p[0], p[2]) - W.y0)(m.at(u + a, 0, z)),
    B = (p, q, w0, c0 = st.tc, h = w0) => bar(g, m.at(u + p[0], p[1], p[2]), m.at(u + q[0], q[1], q[2]), w0, vary(r, c0, 0.12), h);
  if (nass) {
    const wl = WL - W.y0,
      lo = (a) => grund(a, oa) - 0.3,
      hi = cy - 0.12;
    // Bock im Wasser
    for (const s of [-1, 1]) B([s * 0.62, lo(s * 0.62), oa + 0.12], [s * 0.3, hi, oa], 0.17, NASS);
    B([-0.55, hi, oa], [0.55, hi, oa], 0.2, st.tc);
    B([-0.5, lerp(wl, hi, 0.4), oa + 0.06], [0.5, lerp(wl, hi, 0.4), oa + 0.06], 0.1, st.tc);
    klotz(g, g0(m, u, oa), 0, hi + 0.1, 0, 0.42, 0.1, 0.24, vary(r, st.tc, 0.1));
    // Schussgerinne: Bohlenwände und Schütz auf der Seite, von der das Wasser kommt
    const s = -spin,
      a0 = s * (R * 0.5),
      a1 = s * (R + 1.5);
    for (const z of [o - b / 2 - 0.16, o + b / 2 + 0.16]) {
      for (const a of [a0, (a0 + a1) / 2, a1]) B([a, grund(a, z) - 0.3, z], [a, wl + 0.62, z], 0.13, NASS);
      for (const v of [-0.2, 0.06, 0.32]) B([a0 - s * 0.1, wl + v, z], [a1 + s * 0.1, wl + v, z], 0.07, r.is(0.4) ? MOOS : NASS, 0.24);
    }
    const as = s * (R + 0.75);
    for (const z of [o - b / 2 - 0.16, o + b / 2 + 0.16]) B([as, wl, z], [as, wl + 1.35, z], 0.13);
    B([as, wl + 1.3, o - b / 2 - 0.32], [as, wl + 1.3, o + b / 2 + 0.32], 0.14);
    for (let i = 0; i < 3; i++) B([as, wl + 0.18 + i * 0.2, o - b / 2 - 0.08], [as, wl + 0.18 + i * 0.2, o + b / 2 + 0.08], 0.05, PAL.wood[1], 0.19);
    B([as, wl + 0.5, o], [as, wl + 1.75, o], 0.09);
    // Laufbohle vom Ufer
    if (o > 1.05) {
      const z1 = o - b / 2 - 0.2;
      for (const d of [-0.16, 0.16]) B([as + d, wl + 0.92, -0.1], [as + d, wl + 0.92, z1 + 0.2], 0.28, PAL.wood[0], 0.06);
    }
    g.out.gischt = [[...m.at(u - s * R * 0.75, wl + 0.05, o), b], [...m.at(u + s * R * 0.7, wl + 0.05, o), b * 0.6]];
    // weiße Kämme am Rad
    for (let i = 0; i < 16; i++) {
      const p = m.at(u - s * r.r(R * 0.35, R * 1.5), wl + 0.035, o + r.r(-b * 0.6, b * 0.6)),
        l = r.r(0.12, 0.34);
      g.leaf(p, l, [0, 1, 0], mixc(HELL, [1, 1, 1], r.r(0.3, 0.8)), K.cloth);
    }
    if (W.dach) {
      const top = cy + R + 0.32,
        run = oa + 0.45,
        a = R + 0.35;
      lean(g, m, u - a, u + a, top + run * 0.55, top, run, st, r, { kind: st.rk === 'stroh' ? 'stroh' : 'schindel', col: st.rk === 'stroh' ? st.rc : PAL.schindel[r.i(5)] });
      for (const x of [-a + 0.15, a - 0.15]) {
        B([x, grund(x, oa + 0.2) - 0.3, oa + 0.2], [x, top + 0.02, oa + 0.2], 0.16);
        B([x, top + run * 0.55 - 0.1, 0], [x, top - 0.02, oa + 0.3], 0.1);
      }
      B([-a, top, oa + 0.2], [a, top, oa + 0.2], 0.15);
    }
    return { b, oa };
  }
  // Trocken: gemauerte Radstube, darüber das Gerinne aus Holz
  const T0 = Math.max(0.06, o - b / 2 - 0.42),
    T1 = o + b / 2 + 0.42,
    l0 = R + 0.42,
    wasser = (x0, x1, z0, z1, v) => g.quad(m.at(x0, v, z0), m.at(x1, v, z0), m.at(x1, v, z1), m.at(x0, v, z1), WASSER, 0, null, 0.3, [0, 1, 0]);
  {
    const f = g0(m, u, (T0 + T1) / 2),
      hw = l0 + 0.15,
      hd = (T1 - T0) / 2;
    rectSides(f, hw, hd, 0).forEach((s) => courses(g, s, s.L, 0, 0.5, st.sc, r, { t: 0.24 }));
    g.mk = M.stone;
    rectSides(f, hw, hd, 0.5).forEach((s) => {
      const k = Math.max(2, Math.round(s.L / 0.6));
      for (let i = 0; i < k; i++) g.hx(s, (s.L * i) / k + 0.006, (s.L * (i + 1)) / k - 0.006, 0, 0.1 + r() * 0.02, -0.3, 0.05, P.stoneC(r, st.lt, 0.5));
    });
    g.mk = mk;
    wasser(u - hw + 0.2, u + hw - 0.2, T0 + 0.2, T1 - 0.2, 0.36);
    // Lager außen auf der Mauer
    for (const s of [-1, 1]) B([s * 0.42, 0.55, oa], [s * 0.18, cy - 0.14, oa], 0.15);
    B([-0.4, cy - 0.12, oa], [0.4, cy - 0.12, oa], 0.17);
    for (let i = 0; i < 12; i++) g.leaf(m.at(u - e * r.r(0, R), 0.4, o + r.r(-b / 2, b / 2)), r.r(0.12, 0.3), [0, 1, 0], mixc(HELL, [1, 1, 1], r.r(0.3, 0.8)), K.cloth);
  }
  const v = cy + R + 0.16, // Boden der Rinne
    a0 = -e * 0.12,
    k = Math.min(0.32, b * 0.42);
  let a1 = e * W.lang,
    berg = false;
  // Steigt hinten ein Hang an, kommt das Wasser von dort
  for (let i = 1; i < 14 && !berg; i++) {
    const p = m.at(u + a1 + e * i * 0.6, 0, o);
    if (!ctx.free(p[0], p[2], 0.4)) break;
    if (ctx.h(p[0], p[2]) - W.y0 > v - 0.25) {
      a1 += e * (i * 0.6 + 0.3);
      berg = true;
    }
  }
  const turm = berg ? 0 : 0.62,
    aE = a1 - e * turm * 1.5,
    fall = (a) => v + 0.05 * Math.abs(a - a0) * 0.35;
  for (const [z, w, h, y] of [[o, k * 2 + 0.1, 0.06, 0], [o - k, 0.06, 0.3, 0.14], [o + k, 0.06, 0.3, 0.14]]) B([a0, fall(a0) + y, z], [aE, fall(aE) + y, z], w, r.is(0.5) ? NASS : PAL.wood[1], h);
  for (let a = Math.abs(a0) + 0.5; a < Math.abs(aE); a += 1.1) B([e * a, fall(a) + 0.34, o - k - 0.1], [e * a, fall(a) + 0.34, o + k + 0.1], 0.07);
  g.quad(m.at(u + a0, fall(a0) + 0.17, o - k), m.at(u + aE, fall(aE) + 0.17, o - k), m.at(u + aE, fall(aE) + 0.17, o + k), m.at(u + a0, fall(a0) + 0.17, o + k), mixc(WASSER, HELL, 0.35), 0, null, 0.3, [0, 1, 0]);
  // Wasser fällt aufs Rad
  const N = 6,
    q = (t, z) => {
      const x = a0 - e * t * (0.35 + t * 0.55) * R * 0.75;
      return m.at(u + x, fall(a0) + 0.17 - t * 0.1 - t * t * R * 0.95, o + z * k * (1 - 0.25 * t));
    };
  for (let i = 0; i < N; i++)
    for (let j = 0; j < 3; j++) {
      const [z0, z1] = [(j / 3) * 2 - 1, ((j + 1) / 3) * 2 - 1];
      g.quad(q(i / N, z0), q(i / N, z1), q((i + 1) / N, z1), q((i + 1) / N, z0), mixc(HELL, [1, 1, 1], (i / N) * 0.5 + r() * 0.25), K.cloth);
    }
  g.out.gischt = [[...m.at(u - e * R * 0.8, cy - R * 0.2, o), b * 0.6], [...m.at(u - e * R * 0.5, 0.45, o), b]];
  // Böcke unter der Rinne
  const nb = Math.max(1, Math.round((Math.abs(aE) - R - 0.3) / 1.9));
  for (let i = 0; i < nb; i++) {
    const a = e * lerp(R + 0.62, Math.abs(aE) - (berg ? 0.5 : 0.35), nb > 1 ? i / (nb - 1) : 0.5),
      y = fall(Math.abs(a)) - 0.05,
      s = 0.1 + y * 0.055;
    for (const z of [-1, 1]) {
      const zz = o + z * (k + s);
      B([a, Math.max(-0.1, grund(a, zz)) - (Math.abs(a) > W.lang ? 0.4 : 0), zz], [a, y, o + z * k * 0.8], 0.14);
    }
    B([a, y, o - k - 0.18], [a, y, o + k + 0.18], 0.14);
    if (y > 1.8) B([a, y * 0.35, o - k - s * 0.6], [a, y * 0.75, o + k + s * 0.35], 0.08);
  }
  // Quellturm: gemauert, oben ein Becken unter einem Dächlein
  if (!berg) {
    const t = turm + 0.08,
      f = g0(m, u + a1 - e * t, o),
      h = fall(aE) + 0.42;
    rectSides(f, t, t, 0).forEach((s, i) => {
      const f1 = { ...s, at: (a, y, z) => s.at(lerp(a, s.L / 2, (y / h) * 0.1), y, z - (y / h) * 0.07) };
      P.stone(g, f1, s.L, -0.1, h, [], st.sc, r, { t: 0.2 });
      if (i === 0 || i === 2) P.win(g, f1, s.L / 2, h * 0.45, 0.26, 0.42, r, { kind: 'arch', frame: st.lt });
    });
    g.mk = M.stone;
    g.box(f, 0, h, 0, t * 2 + 0.02, 0.1, t * 2 + 0.02, P.stoneC(r, st.lt, 0.4));
    g.mk = mk;
    g.box(f, 0, h + 0.09, 0, t * 1.5, 0.03, t * 1.5, mixc(WASSER, HELL, 0.3));
    for (const x of [-1, 1]) for (const z of [-1, 1]) klotz(g, f, x * (t - 0.12), h + 0.08, z * (t - 0.12), 0.13, 0.85, 0.13, vary(r, st.tc, 0.1));
    roof(g, f, { L: t * 2, D: t, y: h + 0.86, p: r.r(1, 1.5), hip: r.p([1, 1, 0]), ov: 0.24, ox: 0.22, kind: st.rk === 'stroh' ? 'stroh' : 'schindel', col: st.rk === 'stroh' ? st.rc : PAL.schindel[1], mat: 'holz', pc: st.wc, tc: st.tc, seed: 5, winr: 0 });
  }
  return { b, oa, T1 };
}
// Rahmen auf dem Boden vor der Wand m, x entlang der Wand
const g0 = (m, u, o, v = 0) => {
  const a = m.at(u, v, o),
    b = m.at(u, v, o + 1);
  return new Frame(a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2]));
};
// Kranerker: Bretterkasten vor der Wand, Seil mit Sack
function kranerker(g, m, u, v, st, r, RF) {
  const t = 0.95,
    w = 0.62,
    h = 1.55,
    f = g0(m, u, 0, v),
    back = RF ? -1.6 : -0.1;
  const S = [wallMap(f, -w, t, w, t, 0), wallMap(f, w, t, w, back, 0), wallMap(f, -w, back, -w, t, 0)];
  S.forEach((s, i) => P.boards(g, s, s.L, 0, h, [], st.wc, r));
  for (const x of [-w, w]) klotz(g, f, x, -0.1, t - 0.02, 0.12, h + 0.1, 0.12, vary(r, st.tc, 0.1));
  P.win(g, S[0], w, 0.45, 0.5, 0.6, r, { frame: st.tc });
  klotz(g, f, 0, -0.1, t / 2, 2 * w + 0.1, 0.1, t + 0.1, vary(r, st.tc, 0.1));
  for (const x of [-w + 0.05, w - 0.05]) bar(g, f.p(x, -1.0, 0.05), f.p(x, -0.06, t - 0.12), 0.12, vary(r, st.tc, 0.1));
  roof(g, f.sub(0, 0, (t + back) / 2 + 0.06, Math.PI / 2), { L: t - back, D: w, y: h, p: 1.15, ov: 0.24, ox: 0.2, kind: st.rk === 'stroh' ? 'schindel' : st.rk, col: st.rk === 'stroh' ? PAL.schindel[1] : st.rc, mat: 'holz', pc: st.wc, tc: st.tc, seed: 7, winr: 0, ends: [1, 0] });
  const top = f.p(0, -0.05, t * 0.55),
    len = clamp(v * r.r(0.35, 0.65), 0.6, 3.2),
    i = g.P.length / 3;
  g.tube(top, [top[0], top[1] - len, top[2]], 0.018, ROPE, 4);
  mini.sack(g, new Frame(top[0], top[1] - len - 0.62, top[2], 0.4), r);
  swing(g, i, top, len + 0.6, 0.8);
}
function muehlstein(g, f, r, R = 0.55, lehnt = true) {
  const e = lehnt ? { at: (a, v, o) => f.p(a, v * 0.96 + R * 0.96, o - v * 0.22) } : { at: (a, v, o) => f.p(a, o + 0.12, -v) },
    c = P.stoneC(r, PAL.stone[1], 0.4),
    mk = g.mk;
  g.mk = 0;
  g.arc(e, 0, 0, 0.1, R, 0, TAU, 14, -0.1, 0.1, c);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    g.beam(e, Math.cos(a) * 0.14, Math.sin(a) * 0.14, Math.cos(a + 0.22) * R * 0.95, Math.sin(a + 0.22) * R * 0.95, 0.035, 0.09, 0.105, c.map((v) => v * 0.7));
  }
  g.arc(e, 0, 0, R, R + 0.03, 0, TAU, 14, -0.05, 0.05, IRON);
  g.mk = mk;
}
function muellerkarre(g, f, r) {
  const c = r.p(PAL.wood);
  for (const s of [-1, 1]) {
    mini.wheel(g, f.sub(s * 0.62, 0, 0, Math.PI / 2), r, 0.42);
    bar(g, f.p(s * 0.42, 0.52, -0.8), f.p(s * 0.36, 0.62, 1.7), 0.08, vary(r, c, 0.12));
    klotz(g, f, s * 0.47, 0.56, -0.1, 0.06, 0.3, 1.45, vary(r, c, 0.12));
  }
  for (let i = 0; i < 5; i++) klotz(g, f, 0, 0.55, -0.68 + i * 0.29, 0.92, 0.05, 0.27, vary(r, c, 0.15));
  g.tube(f.p(-0.7, 0.42, 0), f.p(0.7, 0.42, 0), 0.045, IRON, 5);
  klotz(g, f, 0, 0, 1.45, 0.07, 0.6, 0.07, vary(r, c, 0.1));
  for (const [x, z, y] of [[-0.2, -0.45, 0], [0.22, -0.3, 0], [0, 0.15, 0], [0.02, -0.3, 0.36]]) mini.sack(g, f.sub(x, 0.58 + y, z, r() * 6), r);
}
// ---------- Wassermühle ----------
export function wmuehle(it, ctx) {
  const nass = wasserseite(it, ctx),
    A = anfang(it, ctx, 31, { roofs: ['schindel', 'ziegel', 'stroh', 'schiefer', 'ziegel', 'schindel'], stone: 0.6 }, vorn(nass, it)),
    { g, R, q, st, F, w, d, y0 } = A,
    n = clamp(it.h || 2, 1, 4),
    fh = 2.55,
    ws = nass ? (nass.s - A.s + 4) % 4 : q.is(0.5) ? 1 : 3,
    sg = ws === 1 ? 1 : ws === 3 ? -1 : 1,
    b = nass ? 0 : clamp(w * 0.36, 1.95, 2.5), // Streifen fürs Rad
    wh = Math.min(w - b, 13),
    hd = Math.min(d, wh > 8 ? 8.4 : 9.5), // was tiefer ist, wird Hof
    HF = F.sub(nass && ws % 2 ? (sg * (w - wh)) / 2 : (-sg * (w - wh - b)) / 2 - (sg * b) / 2, 0, -d / 2 + hd / 2),
    mats = st.stone ? ['stein', q.p(['fach', 'stein', 'putz', 'holz'])] : [q.p(['stein', 'fach', 'stein']), q.p(['fach', 'holz'])];
  let form = it.form || q.p(['giebel', 'quer', 'turm', 'anbau', 'giebel', 'quer', 'turm']);
  if (form === 'turm' && wh < 5) form = 'giebel';
  if (form === 'anbau' && (wh < 5.8 || n < 2)) form = 'quer';
  if (form === 'giebel' && wh > 8.5) form = 'quer';
  if (form === 'quer' && wh < hd * 0.6) form = 'giebel';
  const S = rectSides(HF, wh / 2, hd / 2, 0),
    pl = plaetze(w, d),
    top0 = n * fh,
    sub = (...a) => R(10, ...a),
    dq = R(4);
  boden(g, F, -w / 2, w / 2, -d / 2, d / 2, q.p(['stein', 'stein', 'erde']), st, R(5));
  const hx = local0(F, HF);
  pl.eck(hx[0] - wh / 2, hx[0] + wh / 2, hx[1] - hd / 2, hx[1] + hd / 2);
  if (!nass) pl.eck(sg * (w / 2), sg * (w / 2 - b), -d / 2, d / 2);
  // Rad: am Wasser so tief, dass es eintaucht
  const m = S[ws],
    rr = clamp(Math.min((hd - (nass ? 0.4 : 2.1)) / (nass ? 2.1 : 2.5), 1 + n * 0.45), 1.1, 2.7),
    cy = nass ? WL - y0 + rr - 0.32 : rr + 0.3,
    e = ws === 1 ? 1 : -1,
    W = nass
      ? { u: 0, o: nass.o, R: rr, cy, e, nass, y0, fl: R(6).is(0.5), dach: R(6, 1).is(0.4) && cy + rr + 1.6 < top0 }
      : { u: ws === 1 ? rr + 0.55 : m.L - rr - 0.55, o: b * 0.47, R: rr, cy, e, y0, lang: hd - rr - 0.6 };
  if (nass) {
    // Stelle am Umriss auf die Hauswand übertragen
    const p = rectSides(new Frame(it.x, 0, it.z, it.rot || 0), it.w / 2, it.d / 2, 0)[nass.s];
    const c = p.at(p.L * nass.t, 0, nass.o),
      o0 = m.at(0, 0, 0),
      ux = m.at(1, 0, 0),
      ox = m.at(0, 0, 1);
    W.u = clamp((c[0] - o0[0]) * (ux[0] - o0[0]) + (c[2] - o0[2]) * (ux[2] - o0[2]), Math.min(rr * 0.8, m.L / 2), Math.max(m.L - rr * 0.8, m.L / 2));
    W.o = (c[0] - o0[0]) * (ox[0] - o0[0]) + (c[2] - o0[2]) * (ox[2] - o0[2]);
  }
  radwerk(g, ctx, m, W, st, R(7));
  const meid = (s) => (s === ws ? [{ s, u: W.u, w: rr * 2 + 0.3, k: 0 }, ...(cy + rr > fh ? [{ s, u: W.u, w: rr * 1.5, k: 1 }] : [])] : []),
    p = clamp(q.r(1.05, 1.5) * (7 / Math.max(7, hd)), 0.8, 1.5),
    hip = q.p([0, 0, 0.5, 1]);
  hausplatz(it, HF, wh, hd);
  let RF,
    tu,
    top,
    V = S[0]; // Wand mit der Tür
  const sterm = (a) => a.map((o) => ({ ...o, s: (o.s + 3) % 4 })); // Seiten im gedrehten Rahmen
  if (form === 'giebel') {
    tu = wh / 2 + dq.p([-1, 1]) * Math.min(wh * 0.22, 1.4);
    const wg = wing(g, HF.sub(0, 0, 0, Math.PI / 2), { L: hd, D: wh, n, fh, st, R: sub, ctx, mats, jet: n > 1 && mats[1] !== 'stein' ? q.p([0, 0.22]) : 0, avoid: sterm([{ s: 0, u: tu, w: 1.2, k: 0 }, ...(n > 1 ? [{ s: 0, u: wh / 2, w: 1.5, k: n - 1 }] : []), ...meid(ws)]), roof: { p, hip: n > 1 ? [hip, 0] : hip, ...(n > 1 ? { winr: 0 } : {}) } });
    RF = wg.RF;
    if (n > 1) kranerker(g, { ...S[0], at: (u, v, o) => S[0].at(u, v, o + (wg.hd - wh / 2)) }, wh / 2, top0 - 1.0, st, R(8));
    top = RF.ridge;
  } else if (form === 'quer' || form === 'anbau') {
    const ab = form === 'anbau' ? clamp(wh * 0.36, 2.2, 4) : 0,
      s2 = ws === 1 ? -1 : 1,
      L = wh - ab,
      f1 = HF.sub((-s2 * ab) / 2, 0, 0),
      kr = n > 1 && L > 3.6;
    tu = L / 2 + dq.p([-1, 1]) * L * 0.24;
    const off = (o) => ({ ...o, u: o.s === 0 ? o.u - (s2 < 0 ? ab : 0) : o.s === 2 ? o.u - (s2 > 0 ? ab : 0) : o.u }),
      wg = wing(g, f1, { L, D: hd, n, fh, st, R: sub, ctx, mats, avoid: [{ s: 0, u: tu, w: 1.2, k: 0 }, ...(kr ? [{ s: 0, u: L / 2, w: 1.6, k: n - 1 }] : []), ...meid(ws).map(off)], roof: { p, hip, sag: q.r(0, 0.12) } });
    RF = wg.RF;
    if (kr) kranerker(g, wg.S[0], L / 2, top0 - 0.75, st, R(8), RF);
    if (ab) {
      const dn = Math.max(1, n - 1),
        bd = hd * q.r(0.66, 0.86),
        f2 = HF.sub((s2 * L) / 2, 0, (-(hd - bd) / 2) * q.p([1, -1]));
      wing(g, f2, { L: ab, D: bd, n: dn, fh, st, R: (...a) => R(11, ...a), ctx, mats: [q.p(['stein', 'holz', 'fach'])], walls: s2 > 0 ? [1, 1, 1, 0] : [1, 0, 1, 1], ext: s2 > 0 ? [0, 0.6] : [0.6, 0], roof: { p: p * 0.95, hip: 0 } });
    }
    if (L > 6 && q.is(0.6)) for (const s of [-1, 1]) if (!kr || s) dormer(g, f1, RF, s * L * 0.3, q.p([1, 1, -1]), hd / 2, st, R(12, s + 1), ctx);
    tu += s2 < 0 ? ab : 0;
    top = RF.ridge;
  } else {
    // Haus und höherer Turm auf der Seite abseits vom Rad
    const tw = clamp(wh * 0.42, 2.5, 4),
      s2 = ws === 1 ? -1 : 1,
      L = wh - tw,
      td = Math.min(hd, tw * q.r(1, 1.25)),
      rk = 0.85, // das Haus steht hinter dem Turm zurück, so treffen sich die Dächer nicht
      hk = hd - rk,
      f1 = HF.sub((-s2 * tw) / 2, 0, -rk / 2),
      vz = (hd - td) * 0.5,
      off = (o) => ({ ...o, u: o.s === 1 ? o.u - rk : o.u });
    V = rectSides(f1, L / 2, hk / 2, 0)[0];
    tu = L / 2;
    const wg = wing(g, f1, { L, D: hk, n, fh, st, R: sub, ctx, mats, avoid: [{ s: 0, u: tu, w: 1.2, k: 0 }, ...meid(ws).map(off)], roof: { p, hip: s2 > 0 ? [0, hip] : [hip, 0] } });
    const f2 = HF.sub((s2 * L) / 2, 0, vz),
      nt = n + 1,
      t2 = wing(g, f2, { L: tw, D: td, n: nt, fh, st, R: (...a) => R(11, ...a), ctx, mats: ['stein', ...Array(nt - 1).fill(q.p(['stein', 'stein', mats[1]])), q.p(['holz', 'fach', 'fach'])].slice(0, nt - 1).concat(q.p(['holz', 'fach', 'fach'])), jet: 0, avoid: [{ s: 0, u: tw / 2, w: 1.5, k: nt - 1 }], roof: { p: q.r(1.2, 1.9), hip: 1 }, bay: 1.9 });
    kranerker(g, t2.S[0], tw / 2, nt * fh - 1.05, st, R(8));
    RF = wg.RF;
    top = Math.max(RF.ridge, t2.RF.ridge);
  }
  const r = R(20);
  P.door(g, V, tu, dq, { paint: st.pt, frame: st.tc, arch: mats[0] === 'stein', stoneC: st.lt, h: 1.98, porch: n > 1 ? dq.p([0, 0, 2, 1]) : 0, roofC: st.rk === 'schindel' ? st.rc : undefined });
  P.lantern(g, V, clamp(tu + 0.95, 0.4, V.L - 0.3), 1.55, r);
  // Mühlsteine, Säcke und Bank an der Wand; der Rest im Hof
  const wand = hd < d - 1.1,
    vm = V;
  if (wand) {
    const l = [(f) => muehlstein(g, f.sub(0, 0, 0.1), r, 0.5), (f) => mini.sack(g, f, r), (f) => mini.bench(g, f, r), (f) => mini.barrel(g, f, r), (f) => muehlstein(g, f.sub(0, 0, 0.1), r, 0.6)];
    let i = r.i(5);
    for (let u = 0.8; u < vm.L - 0.6; u += 1.25) {
      if (Math.abs(u - tu) < 1.35 || r.is(0.15)) continue;
      const f = g0(vm, u, 0.4, 0.03);
      l[i++ % 5](f);
      const x = local0(F, f);
      pl.kreis(x[0], x[1], 0.6);
    }
    const dx = local0(F, g0(vm, tu, 1));
    pl.eck(dx[0] - 0.8, dx[0] + 0.8, dx[1] - 1, d / 2);
    const k = plaetzeB(w, d, hd);
    streu(g, F, pl, r, [[1.15, (f) => muellerkarre(g, f, r)], kram.saecke(g), [0.7, (f) => muehlstein(g, f, r, 0.62, false)], kram.fass(g), kram.kiste(g), kram.saecke(g), kram.sack(g), kram.topf(g)], clamp(Math.round(((d - hd) * w) / 5), 2, 12), k);
    const za = q.p([0, 0, 1, 2, 4]);
    if (za) zaunrund(g, F, w, d, d - hd, za, st, r, nass ? ws : -1);
  } else
    for (let i = 0; i < 4; i++) {
      // kein Hof: Kleinkram auf der Wiese vor der Tür
      const u = r.r(0.5, vm.L - 0.5),
        c = vm.at(u, 0, 0.55);
      if (Math.abs(u - tu) < 1.2 || !ctx.free(c[0], c[2]) || Math.abs(ctx.h(c[0], c[2]) - y0) > 0.7 || ctx.h(c[0], c[2]) < WL + 0.2 || !pl.frei(u * 3, 90 + i, 0)) {
        if (Math.abs(u - tu) < 1.2) continue;
      }
      if (!ctx.free(c[0], c[2]) || Math.abs(ctx.h(c[0], c[2]) - y0) > 0.7 || ctx.h(c[0], c[2]) < WL + 0.2 || (A.vor ??= []).some((a) => Math.abs(a - u) < 1)) continue;
      A.vor.push(u);
      const f = new Frame(c[0], ctx.h(c[0], c[2]), c[2], HF.r);
      [() => muehlstein(g, f, r, 0.48), () => mini.sack(g, f, r), () => mini.barrel(g, f, r), () => mini.pot(g, f, r)][i](f);
    }
  if (q.is(0.5)) creeper(g, S[2], wh * r.r(0.3, 0.7), wh * 0.3, () => Math.min(top0 - 0.4, 3.6), r);
  g.out.top = y0 + top + 0.4;
  return g;
}
const plaetzeB = (w, d, hd) => [-w / 2 + 0.1, w / 2 - 0.1, -d / 2 + hd + 0.1, d / 2 - 0.15];
// Lage eines Rahmens im Rahmen F
export const local0 = (F, f) => {
  const x = f.x - F.x,
    z = f.z - F.z;
  return [x * F.c - z * F.s, x * F.s + z * F.c];
};
// Zaun um den vorderen Hof der Tiefe t, vorn mit Einfahrt. ohne: Seite ohne Zaun
export function zaunrund(g, F, w, d, t, art, st, r, ohne = -1, tor = 2) {
  const S = rectSides(F, w / 2, d / 2, 0);
  const a = clamp(w / 2 - tor / 2, 0, w);
  zaun(g, S[0], 0, a, art, st, r);
  zaun(g, S[0], a + tor, w, art, st, r);
  if (ohne !== 1) zaun(g, S[1], 0, t, art, st, r);
  if (ohne !== 3) zaun(g, S[3], d - t, d, art, st, r);
}
// ---------- Sägemühle ----------
// Säge zwischen zwei Ständern; der Rahmen mit den Blättern läuft auf und ab
function gatter(g, ctx, F, H, st, r, blatt) {
  const b = 0.72,
    q = () => vary(r, st.tc, 0.12);
  for (const s of [-1, 1]) {
    klotz(g, F, 0, 0, s * b, 0.26, H, 0.24, q());
    for (const e of [-1, 1]) bar(g, F.p(e * 0.75, 0.04, s * b), F.p(e * 0.1, 1.1, s * b), 0.13, q());
  }
  klotz(g, F, 0, 0, 0, 0.3, 0.2, 2 * b + 0.6, q());
  klotz(g, F, 0, H - 0.24, 0, 0.26, 0.24, 2 * b + 0.5, q());
  const w = ctx.pic ? g : new G(7),
    f = ctx.pic ? F : new Frame(0, 0, 0),
    E = ctx.pic ? 0.25 : 0,
    hh = Math.min(1.75, H - 1.05);
  for (const y of [0.35, 0.35 + hh]) klotz(w, f, 0, y + E, 0, 0.12, 0.13, 2 * b - 0.26, vary(r, PAL.wood[0], 0.1));
  for (const s of [-1, 1]) klotz(w, f, 0, 0.35 + E, s * (b - 0.19), 0.11, hh, 0.1, vary(r, PAL.wood[0], 0.1));
  for (let i = 0; i < blatt; i++) {
    const z = (i - (blatt - 1) / 2) * 0.17,
      m = { at: (u, v, o) => f.p(u, v + E, z + o) },
      c = hex(0xc4cbd0);
    w.hx(m, -0.07, 0.04, 0.42, 0.35 + hh, -0.009, 0.009, c);
    for (let k = 0; k < Math.round((hh - 0.2) / 0.13); k++) w.hq(m, 0.04, 0.05, 0.04, 0.1, 0.48 + k * 0.13, 0.58 + k * 0.13, -0.008, 0.008, c);
  }
  if (!ctx.pic) {
    const y = F.y;
    g.out.anim.push({ k: 'teil', g: dreh(w), p: [F.x, F.y, F.z], r: F.r, f: (me, t, dt, v) => (me.position.y = y + v.y + 0.26 + 0.24 * Math.sin(t * 5.2)) });
  }
}
// Schlitten mit Stamm, der langsam durch die Säge wandert
function schlitten(g, ctx, F, x0, x1, l, r) {
  const w = ctx.pic ? g : new G(9),
    f = ctx.pic ? F.sub((x0 + x1) / 2, 0, 0) : new Frame(0, 0, 0),
    R = 0.33;
  for (const s of [-1, 1]) klotz(w, f, 0, 0.5, s * 0.33, l, 0.11, 0.12, vary(r, PAL.wood[1], 0.1));
  for (const x of [-l / 2 + 0.2, l / 2 - 0.2]) {
    klotz(w, f, x, 0.5, 0, 0.16, 0.16, 0.82, vary(r, PAL.timber[1], 0.1));
    for (const s of [-1, 1]) bar(w, f.p(x, 0.62, s * 0.38), f.p(x, 0.86, s * 0.3), 0.04, IRON, 0.05, 0);
  }
  stamm(w, f.p(-l / 2 + 0.05, 0.64 + R, 0), f.p(l / 2 - 0.05, 0.64 + R, 0), R, r, 10, hex(0x7a6248));
  // schon gesägt: helle Fläche oben und Fugen
  const m = { at: (u, v, o) => f.p(u, 0.64 + R * 2 - 0.09 + o, v) };
  w.hx(m, -l / 2 + 0.04, l / 2 - 0.04, -0.2, 0.2, -0.1, 0.0, vary(r, FRISCH[2], 0.05));
  for (const v of [-0.085, 0, 0.085]) w.hx(m, -l / 2 + 0.03, -0.1, v - 0.008, v + 0.008, -0.02, 0.004, hex(0x5a4228));
  if (!ctx.pic) {
    const p = F.p(0, 0, 0),
      ph = r() * 30;
    g.out.anim.push({
      k: 'teil',
      g: dreh(w),
      p,
      r: F.r,
      f: (me, t, dt, v) => {
        const k = ((t + ph) % 34) / 34,
          x = lerp(x0, x1, k < 0.82 ? k / 0.82 : (1 - k) / 0.18),
          q = F.p(x, 0, 0);
        me.position.set(q[0] + v.x, q[1] + v.y, q[2] + v.z);
      },
    });
  }
}
// Sägebock für zwei: Stamm hoch auf dem Gerüst, lange Säge dazwischen
function handsaege(g, ctx, F, l, r, st) {
  const y = 1.75;
  for (const x of [-l * 0.36, l * 0.36]) {
    for (const s of [-1, 1]) bar(g, F.p(x + 0.1, 0, s * 0.85), F.p(x, y, s * 0.3), 0.16, vary(r, st.tc, 0.1));
    klotz(g, F, x, y - 0.12, 0, 0.18, 0.18, 1.3, vary(r, st.tc, 0.1));
    bar(g, F.p(x + 0.05, 0.6, -0.7), F.p(x + 0.05, 0.6, 0.7), 0.1, vary(r, st.tc, 0.1));
  }
  for (const s of [-1, 1]) bar(g, F.p(-l * 0.36, 0.3, s * 0.78), F.p(l * 0.36, 1.35, s * 0.46), 0.09, vary(r, st.tc, 0.1));
  const R = 0.3;
  stamm(g, F.p(-l / 2, y + 0.06 + R, 0), F.p(l / 2, y + 0.06 + R, 0), R, r, 10, hex(0x7a6248));
  const m = { at: (u, v, o) => F.p(u, y + 0.06 + R * 2 - 0.08 + o, v) };
  g.hx(m, -l / 2 + 0.03, l / 2 - 0.03, -0.17, 0.17, -0.1, 0, vary(r, FRISCH[2], 0.05));
  g.hx(m, -l / 2 + 0.02, 0.1, -0.01, 0.01, -0.02, 0.005, hex(0x5a4228));
  for (const z of [-0.5, 0.5]) klotz(g, F, 0, y + 0.02, z, l * 0.8, 0.06, 0.28, vary(r, st.wc, 0.1));
  leiter(g, F.p(l * 0.44, 0, 1.15), F.p(l * 0.36, y + 0.1, 0.62), r);
  const w = ctx.pic ? g : new G(11),
    f = ctx.pic ? F.sub(0.12, y + 0.3, 0) : new Frame(0, 0, 0),
    k = { at: (u, v, o) => f.p(u + v * 0.14, v, o) };
  w.hx(k, -0.09, 0.06, -1.15, 1.25, -0.009, 0.009, hex(0xc4cbd0));
  for (let i = 0; i < 15; i++) w.hq(k, 0.06, 0.07, 0.06, 0.12, -1.05 + i * 0.15, -0.94 + i * 0.15, -0.008, 0.008, hex(0xc4cbd0));
  for (const v of [-1.2, 1.28]) w.tube(f.p(v * 0.14, v, -0.28), f.p(v * 0.14, v, 0.28), 0.03, PAL.wood[0], 5);
  if (!ctx.pic) {
    const p = F.p(0.12, y + 0.3, 0);
    g.out.anim.push({ k: 'teil', g: dreh(w), p, r: F.r, f: (me, t, dt, v) => (me.position.y = p[1] + v.y + 0.3 * Math.sin(t * 2.6)) });
  }
  haufen(g, F.sub(0.1, 0, 0), 0.6, 0.3, hex(0xd6b27a), r, 26, 0.09);
}
export function saege(it, ctx) {
  const nass = wasserseite(it, ctx),
    A = anfang(it, ctx, 33, { roofs: ['schindel', 'schindel', 'ziegel', 'stroh', 'schiefer'], stone: 0.25 }, nass ? (nass.s + 2) % 4 : it.d > it.w * 1.25 ? 1 : 0),
    { g, R, q, st, y0 } = A,
    quer = A.w >= A.d * 0.98,
    F = quer ? A.F : A.F.sub(0, 0, 0, Math.PI / 2),
    vs = quer ? 0 : 3, // Vorderseite im gedrehten Rahmen
    L = quer ? A.w : A.d,
    D = quer ? A.d : A.w,
    n = clamp(it.h || 1, 1, 3),
    ws = nass ? (((nass.s - A.s + 4) % 4) + (quer ? 0 : 3)) % 4 : 2,
    rinne = !nass && D > 6.6,
    b = rinne ? 2.1 : 0,
    r = R(20);
  let form = it.form || q.p(['halle', 'haus', 'schopf', 'kammer', 'halle', 'haus', 'kammer']);
  if (n > 1) form = 'haus';
  if (form === 'kammer' && L < 7) form = 'halle';
  // Aufteilung der Länge: Stämme, Halle, Bretter
  const dr = q.is(0.5) ? 1 : -1,
    la = L > 6.4 ? clamp(L * 0.22, 1.7, 3.6) : 0,
    lb = L > 9 ? clamp(L * 0.19, 1.7, 3.4) : 0,
    HL = Math.min(L - la - lb, 11),
    HD = clamp(D - b, 3.2, D > 8 + b ? 5.4 : 6.2),
    hx = dr * (-L / 2 + la + HL / 2) * 1,
    hz = -D / 2 + b + HD / 2,
    HF = F.sub(hx, 0, hz),
    H = 3.05,
    pl = plaetze(L, D);
  boden(g, F, -L / 2, L / 2, -D / 2, D / 2, 'erde', st, R(5));
  boden(g, F, hx - HL / 2, hx + HL / 2, hz - HD / 2, hz + HD / 2, 'bohlen', st, R(6));
  pl.eck(hx - HL / 2, hx + HL / 2, hz - HD / 2, hz + HD / 2);
  hausplatz(it, HF, HL, HD);
  // Dach und Wände
  const ka = form === 'kammer' ? clamp(HL * 0.36, 2.3, 4) : 0,
    p = clamp(q.r(0.85, 1.2), 0.7, 1.2),
    zu = [0, 0, form === 'halle' ? q.p([0, 1, 0.5]) : 1, 0];
  let RF;
  if (form === 'schopf') {
    // Pultdach: vorn hoch, hinten niedrig
    const nx = Math.max(1, Math.round(HL / 2.7)),
      hi = H + clamp(HD * 0.28, 0.7, 1.6),
      X = (i) => lerp(-HL / 2 + 0.13, HL / 2 - 0.13, i / nx);
    for (let i = 0; i <= nx; i++) {
      const ri = [...(i < nx ? [[1, 0]] : []), ...(i ? [[-1, 0]] : [])];
      staender(g, HF, X(i), HD / 2 - 0.13, hi - 0.1, st, q, ri);
      staender(g, HF, X(i), -HD / 2 + 0.13, H - 0.45, st, q, ri);
      bar(g, HF.p(X(i), hi - 0.02, HD / 2 + 0.3), HF.p(X(i), H - 0.4, -HD / 2 - 0.2), 0.16, vary(q, st.tc, 0.1));
      bar(g, HF.p(X(i), H - 0.7, -HD / 2 + 0.2), HF.p(X(i), H - 0.7, HD / 2 - 0.2), 0.14, vary(q, st.tc, 0.1));
    }
    for (const [z, y] of [[HD / 2 - 0.13, hi - 0.24], [-HD / 2 + 0.13, H - 0.6]]) klotz(g, HF, 0, y, z, HL + 0.3, 0.2, 0.2, vary(q, st.tc, 0.1));
    const M1 = wallMap(HF, HL / 2 + 0.4, HD / 2 + 0.55, -HL / 2 - 0.4, HD / 2 + 0.55, 0);
    const run = HD + 1,
      f1 = (hi - H + 0.35) / (HD - 0.26);
    lean(g, M1, 0, HL + 0.8, hi + 0.12 + f1 * 0.68, hi + 0.12 + f1 * 0.68 - f1 * run, run, st, R(11));
    P.boards(g, wallMap(HF, HL / 2, -HD / 2, -HL / 2, -HD / 2, 0), HL, 0, H - 0.6, [], st.wc, R(12));
    const s = q.p([-1, 1]),
      M2 = s > 0 ? wallMap(HF, HL / 2, HD / 2, HL / 2, -HD / 2, 0) : wallMap(HF, -HL / 2, -HD / 2, -HL / 2, HD / 2, 0);
    P.boards(g, M2, HD, 1.2, hi, [], st.wc, R(13), { lim: (u) => ((t) => lerp(H - 0.5, hi - 0.12, t))(s > 0 ? 1 - u / HD : u / HD) });
    RF = { ridge: hi + 0.5, top: hi + 0.5, re: 0 };
  } else if (form === 'haus' || n > 1) {
    // Boden mit Stube über der offenen Säge
    const S1 = rectSides(HF, HL / 2, HD / 2, 0),
      nx = Math.max(1, Math.round(HL / 2.8)),
      nz = Math.max(1, Math.round(HD / 3.2));
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        if (i && i < nx && j && j < nz) continue;
        const ri = [];
        if (!j || j === nz) ri.push(...(i < nx ? [[1, 0]] : []), ...(i ? [[-1, 0]] : []));
        if (!i || i === nx) ri.push(...(j < nz ? [[0, 1]] : []), ...(j ? [[0, -1]] : []));
        staender(g, HF, lerp(-HL / 2 + 0.14, HL / 2 - 0.14, i / nx), lerp(-HD / 2 + 0.14, HD / 2 - 0.14, j / nz), H - 0.2, st, q, ri, { c: 0.24 });
      }
    for (const s of [-1, 1]) {
      klotz(g, HF, 0, H - 0.24, s * (HD / 2 - 0.14), HL, 0.24, 0.24, vary(q, st.tc, 0.1));
      klotz(g, HF, s * (HL / 2 - 0.14), H - 0.24, 0, 0.24, 0.24, HD, vary(q, st.tc, 0.1));
    }
    for (let x = -HL / 2 + 0.4; x < HL / 2; x += 0.75) klotz(g, HF, x, H - 0.12, 0, 0.13, 0.15, HD + 0.5, vary(q, st.tc, 0.14));
    g.box(HF, 0, H + 0.01, 0, HL, 0.06, HD, st.wc);
    if (zu[2]) P.boards(g, S1[2], S1[2].L, 0, H - 0.2, [], st.wc, R(12));
    const wg = wing(g, HF, { L: HL + 0.3, D: HD + 0.3, n: Math.max(1, n - 1), fh: 2.35, y: H + 0.05, st, R: (...a) => R(10, ...a), ctx, mats: [q.p(['holz', 'holz', 'fach'])], dens: 0.5, roof: { p, hip: q.p([0, 0.5, 1]), sag: q.r(0, 0.15) } });
    RF = wg.RF;
    if (HL > 5 && q.is(0.5)) dormer(g, HF, RF, q.r(-0.2, 0.2) * HL, 1, HD / 2, st, R(13), ctx);
  } else {
    RF = halle(g, HF, { L: HL, D: HD, H, st, R, zu, p, hip: q.p([0, 0, 0.5, 1]), seed: it.seed, sag: q.r(0, 0.14) });
    if (ka) {
      // geschlossene Kammer unter demselben Dach
      const x = dr * (HL / 2 - ka / 2),
        kf = HF.sub(x, 0, 0),
        S1 = rectSides(kf, ka / 2 - 0.02, HD / 2 - 0.02, 0),
        mt = st.stone ? 'stein' : q.p(['fach', 'holz', 'stein']);
      S1.forEach((m, s) => {
        const t = R(14, s),
          tuer = s === (dr > 0 ? 3 : 1),
          op = [];
        if (mt === 'stein') P.stone(g, m, m.L, 0, H - 0.18, op, st.sc, t);
        else if (mt === 'holz') P.boards(g, m, m.L, 0, H - 0.18, op, st.wc, t);
        else {
          P.plaster(g, m, m.L, 0, H - 0.18, op, st.pc, t);
          const k = Math.max(1, Math.round(m.L / 1.6));
          P.timber(g, m, m.L, H - 0.18, [...Array(k)].map(() => ({ w: m.L / k, blank: true, sill: 0.9 })), st.tc, t, st.bs);
        }
        const c = m.at(m.L / 2, 1.3, 0.6);
        if (tuer) P.door(g, m, m.L * 0.3, t, { paint: st.pt, frame: st.tc, arch: mt === 'stein', stoneC: st.lt, h: 1.9, w: 0.9, step: false });
        else if (s !== 2 && !ctx.hit(...c)) P.win(g, m, m.L / 2, 1.0, 0.8, 0.95, t, { frame: mt === 'stein' ? st.lt : st.tc, sh: mt === 'stein' ? 0.075 : 0, paint: st.shut ? st.pt : null, box: st.box });
      });
      const c = S1[2];
      P.wallStack(g, c, ka / 2, 0, H - 0.4, RF.ridge + 0.7, R(15), st.sc);
      g.out.smoke.push(((v) => [v[0], v[1] + 0.35, v[2]])(c.at(ka / 2, RF.ridge + 0.7, 0.3)));
    }
  }
  // Säge
  const sx = ka ? (-dr * ka) / 2 : 0,
    sl = HL - ka,
    sF = HF.sub(sx, 0.08, HD > 4 ? -HD * 0.08 : 0),
    gross = HD > 3.6 && sl > 3.4;
  if (nass || rinne || gross) {
    gatter(g, ctx, sF, H - 0.28, st, r, r.p([1, 3, 3, 4]));
    const lo = la ? Math.min(la - 0.2, 1.6) : 0,
      l = clamp(sl * 0.62, 2, 4.2),
      x0 = -sl / 2 - lo,
      x1 = sl / 2;
    for (const s of [-1, 1]) {
      const a = dr > 0 ? x0 : -x1,
        e = dr > 0 ? x1 : -x0;
      klotz(g, sF, (a + e) / 2, 0.32, s * 0.33, e - a, 0.17, 0.14, vary(r, st.tc, 0.1));
      for (let i = 0; i <= 4; i++) {
        const x = lerp(a + 0.12, e - 0.12, i / 4);
        if (Math.abs(x) > 0.5) klotz(g, sF, x, -0.06, s * 0.33, 0.13, 0.4, 0.13, vary(r, st.tc, 0.12));
      }
    }
    const kx = Math.max(0, (x1 - x0 - l) / 2 - 0.15),
      mid = ((x0 + x1) / 2) * dr;
    schlitten(g, ctx, sF, mid - dr * kx, mid + dr * kx, l, r);
    haufen(g, sF.sub(0.25, -0.05, 0.05), 0.55, 0.28, hex(0xd6b27a), r, 26, 0.09);
  } else handsaege(g, ctx, sF, clamp(sl * 0.78, 2.4, 4), r, st);
  // Rad
  if (nass || rinne) {
    const M0 = rectSides(F, L / 2, D / 2, 0)[ws],
      Hm = nass ? M0 : wallMap(HF, HL / 2, -HD / 2, -HL / 2, -HD / 2, 0),
      rr = clamp(Math.min(nass ? M0.L * 0.3 : (HL - 2.2) / 2.5, 1.15 + n * 0.3), 1.05, 2),
      cy = nass ? WL - y0 + rr - 0.32 : rr + 0.3,
      e = dr > 0 ? -1 : 1;
    let u, o;
    if (nass) {
      u = M0.L * nass.t;
      o = nass.o;
    } else {
      u = e > 0 ? rr + 0.6 : HL - rr - 0.6;
      o = b * 0.46;
    }
    radwerk(g, ctx, Hm, { u, o, R: rr, cy, e, nass, y0, lang: HL - rr - 0.7, fl: R(6).is(0.5), dach: false }, st, R(7));
    // Lager für die Welle am Haus
    if (nass) for (const s of [-1, 1]) klotz(g, g0(Hm, u + s * 0.42, -0.1), 0, 0, 0, 0.16, Math.max(0.4, cy + 0.3), 0.2, vary(r, st.tc, 0.1));
    if (rinne) pl.eck(-L / 2, L / 2, -D / 2, -D / 2 + b);
  }
  // Stammlager und Bretter
  const zl = (x, l, fn) => {
    if (l) fn(x, l);
  };
  zl(-dr * (L / 2) + dr * (la / 2), la, (x, l) => {
    // Stämme quer zur Säge, frei bleibt die Bahn des Schlittens
    const z0 = hz + (HD > 4 ? -HD * 0.08 : 0) + 0.75,
      tief = D / 2 - z0 - 0.15;
    if (tief > 1.3) {
      const k = tief > 5 ? 2 : 1;
      for (let i = 0; i < k; i++) {
        const t = tief / k;
        stammlager(g, F.sub(x, 0.03, z0 + (i + 0.5) * t, l > 2.6 ? 0 : 0), l * 0.94, Math.min(t - 0.35, 2.8), r, r.p([2, 3, 3]));
      }
    }
    pl.eck(x - l / 2, x + l / 2, -D / 2, D / 2);
  });
  zl(dr * (L / 2) - dr * (lb / 2), lb, (x, l) => {
    const k = Math.max(1, Math.floor(D / 1.7));
    for (let i = 0; i < k; i++) {
      const z = lerp(-D / 2 + b * 0.5, D / 2, (i + 0.5) / k);
      if (r.is(0.12)) continue;
      bretter(g, F.sub(x, 0.03, z, r.r(-0.03, 0.03)), l * 0.92, Math.min(1.25, (D / k) * 0.75), r.r(0.5, 1.5), r, r.is(0.35));
    }
    pl.eck(x - l / 2, x + l / 2, -D / 2, D / 2);
  });
  // Hof vor der Halle
  const B = [-L / 2 + 0.1, L / 2 - 0.1, hz + HD / 2 + 0.05, D / 2 - 0.1],
    ty = B[3] - B[2];
  if (ty > 1.5) {
    const l = [[1.15, (f) => bretter(g, f.sub(0, 0, 0, 0), 2.1, 0.9, r.r(0.4, 1.1), r)], [0.95, (f) => stammlager(g, f, 1.75, 1.2, r, 2)], kram.holz(g), [0.8, (f) => haufen(g, f, 0.7, 0.55, hex(0xd6b27a), r, 40, 0.1)], [0.75, (f) => hackklotz(g, f, r)], kram.kiste(g), kram.fass(g)];
    streu(g, F, pl, r, l, clamp(Math.round((ty * L) / 5), 1, 12), B);
  }
  // Werkzeug und Bretter am Ständer
  const vm = rectSides(HF, HL / 2, HD / 2, 0)[0];
  for (let i = 0; i < 4; i++) {
    const u = 0.25 + i * 0.16;
    bar(g, vm.at(u, 0.05, 0.42), vm.at(u + 0.05, 2.5 - i * 0.12, 0.04), 0.15, vary(r, FRISCH[i % 3], 0.1), 0.035);
  }
  if (zu[2] === 1 && HD > 3.4) tools(g, wallMap(HF, -HL / 2, -HD / 2 + 0.02, HL / 2, -HD / 2 + 0.02, 0), HL / 2 + sx - sl * 0.25, 2.1, r, Math.min(1.7, sl * 0.4));
  P.lantern(g, vm, HL - 0.14, 1.6, r);
  if (vs) g.out.door = A.F.p(0, 0, A.d / 2 + 0.8);
  g.out.top = y0 + RF.ridge + 0.5;
  return g;
}
export function hackklotz(g, f, r) {
  stamm(g, f.p(0, 0, 0), f.p(0, 0.55, 0), 0.3, r, 9);
  bar(g, f.p(0.02, 0.6, 0), f.p(0.45, 1.1, 0.1), 0.045, vary(r, PAL.wood[0], 0.1));
  g.hx(boxMap(f), -0.1, 0.1, 0.5, 0.72, -0.025, 0.025, hex(0x9aa0a6));
  for (let i = 0; i < 7; i++) {
    const a = r() * TAU,
      e = f.sub(Math.sin(a) * r.r(0.4, 0.68), 0.06, Math.cos(a) * r.r(0.4, 0.68), r() * 6);
    klotz(g, e, 0, 0, 0, 0.4, 0.1, 0.13, vary(r, STIRN, 0.15));
  }
}
