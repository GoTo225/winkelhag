// Gemeinsames für Kapellen, Friedhof, Steinkreis und die Häuser im Wald: Ausrichtung, Aussehen, Kleinkram auf der Wiese, Bäume
import { Frame, K, M, boxMap, wallMap } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp } from './util.js';
import * as P from './parts.js';
import { WL } from './shade.js';
import { stamm, krone } from './nature.js';
import { bell } from './build2.js';
export const { PAL, IRON, GOLD, DARK, LEAF, FLOWERS } = P;
export const WACHS = hex(0xf0e4c4),
  ERDE = hex(0x4a3423),
  MOOS = hex(0x66743a),
  FLAMME = [hex(0xffa028), hex(0xffd45a)],
  SEIL = hex(0xbfa878);
// Seite s zeigt nach vorn. Rahmen mit dem First entlang x, vorn ist die Giebelseite bei -x oder die Längsseite bei +z
export function richte(it, ctx, s) {
  const r = (it.rot || 0) + (s * Math.PI) / 2,
    [a, b] = s % 2 ? [it.d, it.w] : [it.w, it.d],
    giebel = a <= b;
  return { giebel, L: Math.max(a, b), D: Math.min(a, b), a, b, f: new Frame(it.x, ctx.y0, it.z, giebel ? r + Math.PI / 2 : r), F: new Frame(it.x, ctx.y0, it.z, r) };
}
export function aussehen(it, R, dach) {
  const rk = it.roof || R(100).p(dach),
    sc = PAL.stone[R(101).i(5)];
  return {
    rk,
    rc: it.rc ? PAL[rk][(it.rc - 1) % 5] : R(102).p(PAL[rk]),
    sc,
    lt: mixc(sc, PAL.plaster[3], 0.42),
    pc: it.wc ? PAL.plaster[(it.wc - 1) % 8] : R(103).p([0, 3, 3, 1, 7, 5].map((i) => PAL.plaster[i])),
    bc: R(107).p(PAL.brick),
    tc: R(104).p(PAL.timber),
    wc: R(105).p(PAL.wood),
    pt: R(106).p(PAL.paint),
  };
}
// Fundament ringsum, reicht am Hang bis unter die Wiese
export function sockel(g, S, sc, r, lo, top = 0.26) {
  for (const m of S) P.stone(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.1) }, m.L, lo, top, [], sc, r, { t: 0.38, row: 0.32, len: 0.6, seg: m.round ? 0.8 : 9 });
}
// Liegt die Wiese vor der Tür tiefer, führt eine Treppe aus vollen Stufen hinunter. y = Höhe von v 0, o0 = Abstand der ersten Stufe
export function treppe(g, ctx, m, u, w, v, o0, y, sc, r) {
  const tief = (o) => {
    const p = m.at(u, 0, o);
    return ctx.h(p[0], p[2]) - y;
  };
  if (tief(o0 + 0.4) > v - 0.34) return false;
  const mk = g.mk;
  g.mk = M.stone;
  for (let i = 0; i < 16; i++) {
    const o = o0 + i * 0.3 - (i ? 0 : 0.2),
      t = v - i * 0.2,
      b = w / 2 + 0.22 + i * 0.02,
      lo = Math.min(tief(o), tief(o0 + i * 0.3 + 0.32)) - 0.35;
    if (t < lo + 0.38) break;
    for (const k of [-1, 0, 1]) g.brick(m, u + (k - 0.98) * b * 0.667 + b * 0.32, u + (k + 0.98) * b * 0.667 - b * 0.32, t - 0.2, t, o, o0 + i * 0.3 + 0.34, P.stoneC(r, sc, 0.6));
    if (t - 0.2 > lo) g.hx(m, u - b + 0.04, u + b - 0.04, lo, t - 0.2, o, o0 + i * 0.3 + 0.31, vary(r, sc, 0.08));
  }
  g.mk = mk;
  return true;
}
// Etwas auf die Wiese stellen, wenn dort Platz ist
export function stell(g, ctx, F, x, z, rot, fn, pad = 0.35, dy = 1.3) {
  const p = F.p(x, 0, z);
  if (!ctx.free(p[0], p[2], pad)) return false;
  const y = ctx.h(p[0], p[2]);
  if (y < WL + 0.15 || Math.abs(y - F.y) > dy) return false;
  const e = new Frame(p[0], y, p[2], F.r + rot),
    q = [-0.6, 0.6].map((k) => ((v) => ctx.h(v[0], v[2]))(e.p(k, 0, 0)));
  // zu schräg für eine Bank
  e.steil = Math.abs(q[0] - q[1]) > 0.16;
  fn(e);
  return true;
}
// Rahmen, der sich nach oben hin neigt: a entlang x, b entlang z je Meter Höhe
export const neig = (f, a, b) => biege(f, (x, y, z) => [x + y * a, y, z + y * b]);
// Rahmen mit beliebiger Verbiegung w(x, y, z), auch für alles, was darin steht
export function biege(f, w) {
  const mk = (T, r) => {
    const o = T(0, 0, 0),
      q = f.p(...w(...o)),
      e = new Frame(q[0], q[1], q[2], f.r + r);
    e.p = (x, y, z) => f.p(...w(...T(x, y, z)));
    e.sub = (x, y, z, a = 0) => {
      const C = Math.cos(a),
        S = Math.sin(a);
      return mk((u, v, t) => T(x + u * C + t * S, y + v, z - u * S + t * C), r + a);
    };
    return e;
  };
  return mk((x, y, z) => [x, y, z], 0);
}
// ---------- Licht ----------
export function kerze(g, p, h, r, R = 0.03) {
  const f = new Frame(p[0], p[1], p[2]);
  g.cyl(f, 0, 0, 0, R, R * 0.9, h, 6, WACHS);
  for (let i = 0; i < 2; i++) g.leaf([p[0], p[1] + h + 0.045, p[2]], 0.1, [0, 1, 0], FLAMME[i], K.fire);
}
// Leuchtender Körper, der jeden Abend angeht
export function schein(g, f, x, y, z, a, h, col = hex(0xffc868)) {
  const q = (u, v, w) => f.p(x + (u * a) / 2, y + v * h, z + (w * a) / 2),
    C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  g.hex8([...C.map(([u, w]) => q(u, 0, w)), ...C.map(([u, w]) => q(u, 1, w))], col, K.glow, 0, 0.12 + g.r() * 0.3);
}
// Alles ab Fläche n1 leuchtet ruhig in seiner Farbe, ohne zu flackern
export function ruhig(g, n1) {
  for (let i = n1; i < g.n; i++) for (let k = 3; k < 16; k += 4) g.D[1][i * 16 + k] = K.fire;
}
// Grablicht: rotes Glas mit Deckel
export function grablicht(g, f, x, z, r, lampe = 0) {
  const c = r.p([hex(0xc22a22), hex(0xc22a22), hex(0xe9d9b0)]);
  schein(g, f, x, 0.02, z, 0.12, 0.15, c);
  g.box(f, x, 0.17, z, 0.13, 0.025, 0.13, GOLD);
  g.box(f, x, 0.195, z, 0.05, 0.03, 0.05, GOLD);
  if (lampe) {
    const p = f.p(x, 0, z);
    g.out.lamps.push([p[0], p[2], lampe, p[1]]);
  }
}
// Laterne an einem Seil, p = Aufhängung
export function haenger(g, p, l, r, R = 2.6, s = 1) {
  const f = new Frame(p[0], p[1] - l - 0.3 * s, p[2], r() * 3);
  g.tube(p, f.p(0, 0.36 * s, 0), 0.014, SEIL, 3);
  schein(g, f, 0, 0, 0, 0.17 * s, 0.22 * s);
  g.cyl(f, 0, 0.22 * s, 0, 0.16 * s, 0.02, 0.13 * s, 4, IRON, 0, false);
  g.box(f, 0, -0.03, 0, 0.2 * s, 0.035, 0.2 * s, IRON);
  for (const [x, z] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) g.box(f, x * 0.085 * s, 0, z * 0.085 * s, 0.025, 0.23 * s, 0.025, IRON);
  if (R) g.out.lamps.push([f.x, f.z, R, f.y]);
}
// ---------- Kreuze, Glocken, Dachreiter ----------
export function kreuz(g, f, x, y, z, k = 1, c = GOLD, t = 0.055) {
  g.box(f, x, y, z, t * k, 0.62 * k, t * k, c);
  g.box(f, x, y + 0.36 * k, z, t * k, t * k, 0.36 * k, c);
}
// Offene Glockenstube auf dem First, ff = Mitte auf dem First
export function reiter(g, ff, k, st, r, art = r.i(3)) {
  const n = art === 1 ? 4 : 8,
    o = n === 4 ? Math.PI / 4 : 0,
    a = (i, q) => [Math.sin((i / n) * TAU + o) * q * k, Math.cos((i / n) * TAU + o) * q * k],
    e = n === 4 ? 1.25 : 1;
  g.mk = M.schuppe;
  g.qk = M.tile;
  g.cyl(ff, 0, -0.5, 0, 0.5 * k, 0.46 * k, 0.5 + 0.8 * k, 8, vary(r, st.tc, 0.1));
  g.qk = 0;
  g.mk = M.wood;
  g.cyl(ff, 0, 0.8 * k, 0, 0.56 * k, 0.56 * k, 0.09, 8, st.lt);
  for (let i = 0; i < n; i++) {
    const p = a(i, 0.41 * e),
      q = a(i + 1, 0.41 * e);
    g.tube(ff.p(p[0], 0.85 * k, p[1]), ff.p(p[0], 1.72 * k, p[1]), 0.05 * k, st.tc, 4);
    g.tube(ff.p(p[0], 1.62 * k, p[1]), ff.p(q[0], 1.62 * k, q[1]), 0.045 * k, st.tc, 4);
    g.tube(ff.p(p[0], 1.08 * k, p[1]), ff.p(q[0], 1.08 * k, q[1]), 0.025 * k, st.tc, 4);
  }
  g.mk = M.box;
  g.box(ff, 0, 1.55 * k, 0, 0.8 * k, 0.08, 0.08, st.tc);
  bell(g, ff.p(0, 1.58 * k, 0), 0.72 * k);
  const h = [1.7, 1.15, 2.4][art] * k,
    rk = st.rk === 'stroh' ? 'schindel' : st.rk;
  P.coneRoof(g, ff, 1.66 * k, 0.68 * k * (n === 4 ? 1.12 : 1), h, rk, st.rk === 'stroh' ? PAL.schindel[1] : st.rc, r, { poly: n, fl: 0.1 });
  kreuz(g, ff, 0, 1.66 * k + h + 0.4, 0, 0.9);
  return 1.66 * k + h + 1;
}
// ---------- Pflanzen ----------
// Kräuterbündel, hängt kopfüber an p
const KRAUT = [hex(0x7f9a5a), hex(0x8a7ab8), hex(0xb9a45a), hex(0x5f7f45), hex(0xa85a4a), hex(0x9aa88a)];
export function bund(g, p, r, l = 0.42) {
  const c = r.p(KRAUT),
    s = r.r(0.8, 1.15);
  g.tube(p, [p[0], p[1] - 0.12, p[2]], 0.012, SEIL, 3);
  for (let i = 0; i < 3; i++) g.tube([p[0], p[1] - 0.1, p[2]], [p[0] + r.r(-0.05, 0.05), p[1] - 0.1 - l * 0.5, p[2] + r.r(-0.05, 0.05)], 0.014, vary(r, hex(0x7c7a4a), 0.2), 3);
  for (let i = 0; i < 11; i++) {
    const t = r();
    g.leaf([p[0] + r.r(-0.09, 0.09) * (0.5 + t), p[1] - 0.16 - t * l * s, p[2] + r.r(-0.09, 0.09) * (0.5 + t)], 0.15, [r.r(-1, 1), 0.3, r.r(-1, 1)], vary(r, c, 0.25), K.cloth);
  }
}
export function halme(g, p, r, n = 6, s = 0.26, c = hex(0x5f8431)) {
  for (let i = 0; i < n; i++) g.leaf([p[0] + r.r(-0.18, 0.18), p[1] + s * 0.35, p[2] + r.r(-0.18, 0.18)], s * r.r(0.8, 1.3), [0, 1, 0], vary(r, c, 0.25));
}
export function pilz(g, f, x, y, z, s, c, r, k = K.solid) {
  const a = r.r(-0.03, 0.03);
  g.cyl(f, x, y, z, 0.035 * s, 0.028 * s, 0.13 * s, 5, hex(0xe9dfc6));
  g.cyl(f, x + a, y + 0.11 * s, z, 0.105 * s, 0.075 * s, 0.045 * s, 7, c, k, false);
  g.cyl(f, x + a, y + 0.155 * s, z, 0.075 * s, 0.01, 0.05 * s, 7, c, k, false);
}
const L3 = (a, b, c) => [hex(a), hex(b), hex(c)];
export const LAUB = {
  eiche: L3(0x1f4a46, 0x5a8540, 0xb9c27e),
  linde: L3(0x24503f, 0x6a9142, 0xc8cb86),
  eibe: L3(0x14332f, 0x2f5a40, 0x6f9060),
  alt: L3(0x23504a, 0x71863c, 0xcdbf72),
};
// Alter Baum: knorriger Stamm, Krone aus mehreren Kugeln. h Stammhöhe, R Kronenradius
export function baum(g, f, r, h, R, art = 'eiche', n = 340 * R * R + 260) {
  const p = LAUB[art],
    w = 0.13 * R + 0.06;
  if (art === 'eibe') {
    const t = stamm(g, f, r, h, w, hex(0x6b4034), { k: 3, sp: R * 0.6, ri: R * 0.5 });
    krone(g, r, f.p(t[0], h + R * 0.55, t[2]), [R * 0.9, R * 1.15, R * 0.9], { b: 6, amp: 0.4, n, s: 0.34, p, up: -0.2, low: 0.75 });
    return;
  }
  const t = stamm(g, f, r, h, w, hex(0x6b4f38), { k: 4, sp: R * 0.75, ri: R * 0.6 }),
    a = r() * TAU;
  krone(g, r, f.p(t[0], h + R * 0.72, t[2]), [R, R * r.r(0.78, 0.92), R * r.r(0.88, 1.02)], { b: 6, amp: 0.38, n: Math.round(n * 0.78), s: 0.42, p });
  krone(g, r, f.p(t[0] + Math.sin(a) * R * 0.8, h + R * 0.3, t[2] + Math.cos(a) * R * 0.8), [R * 0.52, R * 0.42, R * 0.52], { b: 4, amp: 0.3, n: Math.round(n * 0.22), s: 0.36, p });
}
// Kahler, krummer Baum
export function kahl(g, f, r, h) {
  const c = hex(0x5c4a3e);
  stamm(g, f, r, h * 0.45, 0.17 + h * 0.02, c, { k: 0, lx: r.r(-0.3, 0.3), lz: r.r(-0.3, 0.3), fl: 1.3 });
  const ast = (p, a, e, l, w, t) => {
    const q = [p[0] + Math.sin(a) * Math.cos(e) * l, p[1] + Math.sin(e) * l, p[2] + Math.cos(a) * Math.cos(e) * l];
    g.tube(p, q, w, vary(r, c, 0.08), t > 2 ? 5 : 4);
    if (t) for (let i = 0, n = t > 2 ? 3 : 2; i < n; i++) ast(q, a + (i - (n - 1) / 2) * r.r(0.9, 1.6) + r.r(-0.3, 0.3), clamp(e + r.r(-0.6, 0.45), -0.15, 1.3), l * r.r(0.6, 0.8), w * 0.62, t - 1);
  };
  for (let i = 0, a = r() * TAU; i < 3; i++) ast(f.p(0, h * (0.32 + i * 0.05), 0), a + i * 2.1 + r.r(-0.4, 0.4), r.r(0.55, 1.05), h * 0.24, 0.1 + h * 0.01, 3);
}
// Trifft die Flächen n0 bis n1 eines Modells: von o in Richtung d (Länge 1), liefert den nächsten Punkt
export function treffer(g, n0, n1) {
  const X = g.D[0],
    Q = [];
  for (let i = n0; i < n1; i++)
    for (const [k1, k2] of [[3, 6], [6, 9]]) {
      const a = i * 12,
        p = [X[a], X[a + 1], X[a + 2]],
        e1 = [X[a + k1] - p[0], X[a + k1 + 1] - p[1], X[a + k1 + 2] - p[2]],
        e2 = [X[a + k2] - p[0], X[a + k2 + 1] - p[1], X[a + k2 + 2] - p[2]];
      Q.push([p, e1, e2, Math.max(e1[0] ** 2 + e1[1] ** 2 + e1[2] ** 2, e2[0] ** 2 + e2[1] ** 2 + e2[2] ** 2)]);
    }
  return (o, d) => {
    let best = 1e9;
    for (const [a, e1, e2, rr] of Q) {
      const s0 = o[0] - a[0],
        s1 = o[1] - a[1],
        s2 = o[2] - a[2],
        l0 = s0 * d[0] + s1 * d[1] + s2 * d[2];
      if (s0 * s0 + s1 * s1 + s2 * s2 - l0 * l0 > rr) continue;
      const p0 = d[1] * e2[2] - d[2] * e2[1],
        p1 = d[2] * e2[0] - d[0] * e2[2],
        p2 = d[0] * e2[1] - d[1] * e2[0],
        D = e1[0] * p0 + e1[1] * p1 + e1[2] * p2;
      if (Math.abs(D) < 1e-9) continue;
      const u = (s0 * p0 + s1 * p1 + s2 * p2) / D;
      if (u < -0.001 || u > 1.001) continue;
      const q0 = s1 * e1[2] - s2 * e1[1],
        q1 = s2 * e1[0] - s0 * e1[2],
        q2 = s0 * e1[1] - s1 * e1[0],
        w = (d[0] * q0 + d[1] * q1 + d[2] * q2) / D;
      if (w < -0.001 || u + w > 1.001) continue;
      const l = (e2[0] * q0 + e2[1] * q1 + e2[2] * q2) / D;
      if (l > 0 && l < best) best = l;
    }
    return best < 1e8 ? [o[0] + d[0] * best, o[1] + d[1] * best, o[2] + d[2] * best] : null;
  };
}
// ---------- Tiere, die nur dasitzen ----------
export function rabe(g, f, r, s = 1) {
  const c = hex(0x24262e),
    p = (x, y, z) => f.p(x * s, y * s, z * s);
  g.sphere(p(0, 0.14, 0), 0.085 * s, 0.1 * s, 0.085 * s, c, 0, 7, 5);
  g.sphere(p(0, 0.1, -0.1), 0.05 * s, 0.045 * s, 0.1 * s, c, 0, 6, 4);
  g.sphere(p(0, 0.27, 0.06), 0.06 * s, 0.06 * s, 0.065 * s, c, 0, 7, 5);
  g.tube(p(0, 0.265, 0.1), p(0, 0.245, 0.2), 0.018 * s, hex(0x4a4a48), 4);
  for (const x of [-1, 1]) {
    g.sphere(p(x * 0.035, 0.285, 0.105), 0.012 * s, 0.012 * s, 0.012 * s, GOLD, 0, 4, 3);
    g.tube(p(x * 0.035, 0, 0.01), p(x * 0.035, 0.07, 0), 0.01 * s, hex(0x3a3a38), 3);
  }
}
// ---------- Bank aus einem halben Stamm ----------
export function stammbank(g, f, r, l = 1.5) {
  const c = vary(r, PAL.wood[r.i(4)], 0.1),
    m = boxMap(f),
    mk = g.mk;
  g.mk = M.wood;
  g.hq(m, -l / 2, l / 2, -l / 2, l / 2, 0.38, 0.47, -0.19, 0.19, c);
  g.hq(m, -l / 2 + 0.03, l / 2 - 0.03, -l / 2, l / 2, 0.26, 0.38, -0.1, 0.1, c.map((v) => v * 0.8));
  for (const x of [-l * 0.33, l * 0.33]) g.box(f, x, -0.15, 0, 0.17, 0.42, 0.28, vary(r, PAL.wood[1], 0.12));
  g.mk = mk;
}
// Wand nach Art des Hauses, op = Löcher
export function wand(g, m, v0, v1, op, st, mat, r, lim = null) {
  if (mat === 'holz') P.boards(g, m, m.L, v0, v1, op, st.wc, r);
  else if (mat === 'putz' || mat === 'fach') P.plaster(g, m, m.L, v0, v1, op, st.pc, r, 9, 0.25, st.sc, mat === 'fach' ? 0 : 1);
  else P.mauer(g, m, m.L, v0, v1, op, st.sc, r, { st: { feld: 2, stein: 1, bruch: 0, ziegel: 3 }[mat] ?? 0, bc: st.bc, lim });
}
export { lerp, clamp, hyp, rng, TAU, vary, mixc, hex, Frame, K, M, P, WL, boxMap, wallMap };
