// Münze: befestigter Bau mit rundem Schatzturm, Gittern, Wache und Prägewerk, dessen Balken hin und her schwingt
import * as Q from './gilde-teile.js';
const { hex, vary, lerp, clamp, TAU, mixc, P, B2, T, K, M, PAL, IRON, GOLD, DARK, wallMap, rectSides, stoneC, holz, stein, sims, Frame, klotz } = Q;
export const MUENZE = { rund: 'Schatzturm', hof: 'Wehrhof', kuppel: 'Goldkuppel' };
const SILBER = hex(0xc8ccd0),
  gold = (r) => vary(r, r.is(0.85) ? GOLD : SILBER, 0.12);
// Große Münze mit Rand und Krone in der Wand m
function muenzbild(g, m, u, v, s, r, st, art = 'krone') {
  const n = g.lo ? 12 : 22;
  g.arc(m, u, v, 0, s, 0, TAU, n, 0.02, 0.1, GOLD);
  g.arc(m, u, v, s * 0.86, s, 0, TAU, n, 0.1, 0.15, mixc(GOLD, [1, 0.9, 0.6], 0.3));
  if (!g.lo) for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    g.hx(m, u + Math.sin(a) * s * 0.76 - 0.02, u + Math.sin(a) * s * 0.76 + 0.02, v + Math.cos(a) * s * 0.76 - 0.02, v + Math.cos(a) * s * 0.76 + 0.02, 0.1, 0.13, mixc(GOLD, [1, 0.9, 0.6], 0.4));
  }
  const h = mixc(GOLD, DARK, 0.25);
  if (art === 'krone') {
    g.hx(m, u - s * 0.4, u + s * 0.4, v - s * 0.36, v - s * 0.14, 0.1, 0.15, h);
    for (let i = -2; i <= 2; i++) g.quad(m.at(u + (i - 0.5) * s * 0.17, v - s * 0.14, 0.14), m.at(u + (i + 0.5) * s * 0.17, v - s * 0.14, 0.14), m.at(u + (i * 1.12 + 0.05) * s * 0.18, v + s * (i % 2 ? 0.2 : 0.4), 0.14), m.at(u + (i * 1.12 - 0.05) * s * 0.18, v + s * (i % 2 ? 0.2 : 0.4), 0.14), h);
  } else {
    g.hx(m, u - s * 0.07, u + s * 0.07, v - s * 0.5, v + s * 0.5, 0.1, 0.15, h);
    g.hx(m, u - s * 0.36, u + s * 0.36, v - s * 0.02, v + s * 0.13, 0.1, 0.15, h);
  }
}
// Gitter vor einer Öffnung, Stäbe bauchen aus
function gitter(g, m, u, v, w, h, o = 0.17) {
  const n = g.lo ? 2 : Math.max(3, Math.round(w / 0.2));
  for (let i = 0; i <= n; i++) {
    const x = u - w / 2 + (i * w) / n;
    g.hx(m, x - 0.02, x + 0.02, v - 0.03, v + h, o, o + 0.04, IRON);
  }
  for (const y of g.lo ? [0.5] : [0.08, 0.5, 0.92]) g.hx(m, u - w / 2 - 0.08, u + w / 2 + 0.08, v + h * y - 0.02, v + h * y + 0.02, o - 0.02, o + 0.05, IRON);
}
// Prägewerk: Spindel mit schwingendem Balken und zwei schweren Kugeln
export function presse(O, f, r, { leute = 1 } = {}) {
  const { g, st } = O;
  stein(g, () => {
    g.box(f, 0, 0, 0, 0.95, 0.36, 0.75, stoneC(r, st.lt, 0.4));
    g.box(f, 0, 0.36, 0, 0.7, 0.3, 0.55, stoneC(r, st.lt, 0.4));
  });
  for (const x of [-0.27, 0.27]) g.box(f, x, 0.66, 0, 0.13, 0.95, 0.24, IRON);
  g.box(f, 0, 1.52, 0, 0.75, 0.2, 0.32, hex(0x4a4e54));
  g.box(f, 0, 0.66, 0, 0.3, 0.08, 0.26, hex(0x6a6e74));
  g.cyl(f, 0, 0.74, 0, 0.07, 0.07, 0.02, 8, GOLD);
  Q.teil(O, f.sub(0, 1.72, 0), (w, e) => {
    w.cyl(e, 0, -0.85, 0, 0.055, 0.055, 1.05, 7, hex(0x8a9096));
    w.box(e, 0, 0.12, 0, 1.9, 0.07, 0.09, IRON);
    for (const x of [-0.95, 0.95]) w.sphere(e.p(x, 0.155, 0), 0.16, 0.16, 0.16, hex(0x4a4e54), 0, 8, 6);
    w.sphere(e.p(0, 0.27, 0), 0.07, 0.07, 0.07, GOLD, 0, 6, 4);
  }, (me, t) => {
    const k = (t * 0.45) % 1,
      s = k < 0.18 ? 1 - (k / 0.18) ** 2 : ((q) => q * q * (3 - 2 * q))((k - 0.18) / 0.82);
    me.rotation.y = f.r + 0.5 + s * 1.7;
    me.position.y += 0;
  });
  if (leute && !g.lo) {
    Q.phase(() => Q.person(g, f.sub(0, 0, 0.95, Math.PI), r, { re: [0.12, 0.85, 0.4], li: [-0.12, 0.85, 0.36], beug: 0.18 }), 2)(g);
  }
}
function truhe(g, f, r, offen = r.is(0.7), s = 1) {
  const c = PAL.wood[r.i(2)],
    q = f;
  g.mk = M.wood;
  g.box(q, 0, 0, 0, 0.8 * s, 0.4 * s, 0.5 * s, vary(r, c, 0.1));
  g.mk = 0;
  for (const x of [-0.3, 0, 0.3]) g.box(q, x * s, -0.005, 0, 0.06 * s, 0.415 * s, 0.52 * s, IRON);
  const d = (a) => { // Deckel als halbe Tonne
    const e = { at: (u, v, o) => ((y, z) => q.p(o, 0.4 * s + y, z))(...(offen ? [0.06 + u * 0.9 * 0 + (0.25 * s + u) , -0.25 * s - v] : [v, u])) };
    g.arc(e, 0, 0, 0, 0.26 * s, 0, Math.PI, 5, -0.4 * s, 0.4 * s, a);
  };
  g.mk = M.wood;
  d(vary(r, c, 0.1));
  g.mk = 0;
  if (!offen) return g.box(q, 0, 0.33 * s, 0.26 * s, 0.12 * s, 0.14 * s, 0.04, GOLD);
  g.box(q, 0, 0.36 * s, 0, 0.7 * s, 0.06 * s, 0.42 * s, GOLD);
  for (let i = 0; i < 14; i++) muenze(g, q.sub(r.r(-0.28, 0.28) * s, 0.42 * s + r() * 0.05, r.r(-0.15, 0.15) * s, r() * 6), r, 0.075, r.r(-0.6, 0.6));
}
const muenze = (g, f, r, R = 0.07, k = 0) => g.cyl({ p: (x, y, z) => f.p(x, y + x * k * 0.5, z) }, 0, 0, 0, R, R, 0.022, 7, gold(r));
function stapel(g, f, r, n = 5) {
  for (let i = 0; i < n; i++) {
    const [x, z] = [r.r(-0.25, 0.25), r.r(-0.18, 0.18)],
      h = 0.06 + r() * 0.2;
    g.cyl(f, x, 0, z, 0.06, 0.06, h, 7, gold(r));
  }
}
// Schilderhaus mit Wache
function wache(O, f, r, haus = 1) {
  const { g, st } = O;
  if (haus) {
    const c = [mixc(st.pt, [1, 1, 1], 0.05), Q.LEIN];
    g.mk = M.wood;
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) klotz(g, f, s * 0.5, 0.05 + i * 0.36, -0.1, 0.07, 0.355, 0.85, c[i % 2]);
    for (let i = 0; i < 6; i++) klotz(g, f, 0, 0.05 + i * 0.36, -0.5, 1.02, 0.355, 0.06, c[(i + 1) % 2]);
    g.mk = 0;
    T.zeltdach(g, f.sub(0, 0, -0.08), 0.68, 2.2, 0.85, st, O.R(320), 1, 0.05);
    g.sphere(f.p(0, 3.12, -0.08), 0.09, 0.1, 0.09, GOLD, 0, 6, 4);
  }
  Q.phase(() => {
    Q.person(g, f.sub(0, 0.02, haus ? 0.12 : 0), r, { art: 'wache', c: st.pt, re: [0.36, 1.15, 0.16], li: [-0.24, 0.92, 0.12] });
    if (g.lo) return;
    const e = f.sub(0.36, 0, haus ? 0.28 : 0.16);
    g.tube(e.p(0, 0.02, 0), e.p(0, 2.15, 0), 0.022, PAL.wood[1], 5);
    g.hex8([e.p(-0.02, 1.8, 0), e.p(0.22, 1.72, 0), e.p(0.22, 1.72, 0.02), e.p(-0.02, 1.8, 0.02), e.p(-0.02, 2.05, 0), e.p(0.16, 2.12, 0), e.p(0.16, 2.12, 0.02), e.p(-0.02, 2.05, 0.02)], SILBER);
    g.tube(e.p(0, 2.1, 0), e.p(0, 2.5, 0), 0.02, SILBER, 4);
  }, 2)(g);
}
// Runder Turm: Schlitze, Gitterfenster, Kranz mit Zinnen, darin das Dach
function schatzturm(O, f, R0, hs, r, { nr = 250, tuer = 0, dachH = R0 * 1.5, gold: gd = 0, kranz = 1 } = {}) {
  const { g, st, ctx } = O,
    N = R0 > 1.7 ? 12 : 8,
    mat = st.mat === 'putz' ? 'putz' : st.mat;
  if (!g.lo) P.stone(g, Q.roundMap(f, R0 / Math.cos(Math.PI / N) + 0.28, R0 / Math.cos(Math.PI / N) + 0.06, 1.0), TAU * R0, -0.3, 1.0, tuer ? [{ u: 0, w: 1.6, v: -1, h: 3 }] : [], st.lt, O.R(nr + 5), { row: 0.36, len: 0.7, seg: 0.8 });
  const B = Q.rundbau(O, f, R0, N, hs, hs.map(() => mat), {
    nr,
    ecken: N === 8,
    fen: (i, s, m) => (!i && tuer && s === 0 ? null : (s + i) % 2 || ctx.hit(...m.at(m.L / 2, 1, 0.6)) ? null : { w: Math.min(0.55, m.L - 0.4), h: i ? 0.95 : 0.7, v: i ? 0.85 : 1.55, kind: 'arch' }),
  });
  let y = 0;
  hs.forEach((h, i) => {
    B.S.forEach((m, s) => {
      if ((s + i) % 2 || (!i && tuer && s === 0) || ctx.hit(...m.at(m.L / 2, 1, 0.6))) return;
      gitter(g, m, m.L / 2, y + (i ? 0.85 : 1.55), Math.min(0.55, m.L - 0.4), i ? 0.95 : 0.7);
    });
    y += h;
  });
  let top = B.y;
  if (kranz) {
    const RK = R0 + 0.32,
      LK = 2 * RK * Math.tan(Math.PI / N);
    for (let s = 0; s < N; s++) {
      const m = wallMap(f.sub(0, 0, 0, (s * TAU) / N), -LK / 2, RK, LK / 2, RK, 0);
      stein(g, () => { if (!g.lo) for (const u of [0.2, 0.5, 0.8]) g.hx(m, LK * u - 0.1, LK * u + 0.1, B.y - 0.42, B.y - 0.02, -0.36, -0.04, stoneC(r, st.lt, 0.4)); });
      if (g.lo) g.hx(m, 0, LK, B.y - 0.05, B.y + 0.6, -0.3, 0, st.sc);
      else P.masonry(g, m, LK, B.y - 0.04, B.y + 0.62, mat === 'ziegel' ? st.bc : st.sc, r, { t: 0.32, row: 0.24, len: 0.45 });
      P.battle(g, m, LK, B.y + 0.62, r, st.lt, { w: 0.42, h: 0.5, gap: 0.34 });
    }
    top = B.y + 1.1;
  }
  const dy = kranz ? B.y + 0.15 : B.y - 0.04,
    dr = kranz ? R0 - 0.02 : R0 + 0.4;
  if (gd) {
    goldkuppel(O, f, dr, dy, r);
    top = dy + dr * 1.75;
  } else {
    if (dachH) T.kegeldach(g, f, dy, dr, dachH, st.rk === 'stroh' ? 'ziegel' : st.rk, st.rc, O.R(nr + 7), { poly: N, fl: kranz ? 0 : 0.1 });
    top = Math.max(top, dy + dachH + 0.7);
    zeichen(O, f, dy + dachH);
  }
  return { ...B, top };
}
// Goldene Münze auf der Spitze, dreht sich im Wind
function zeichen(O, f, y, s = 0.42) {
  const { g } = O;
  g.cyl(f, 0, y - 0.25, 0, 0.05, 0.035, 0.75, 5, IRON);
  g.sphere(f.p(0, y + 0.2, 0), 0.12, 0.09, 0.12, GOLD, 0, 7, 5);
  Q.teil(O, f.sub(0, y + 0.5 + s, 0), (w, e) => {
    const m = Q.boxMap(e);
    w.arc(m, 0, 0, 0, s, 0, TAU, 14, -0.035, 0.035, GOLD);
    for (const o of [-0.055, 0.035]) w.arc(m, 0, 0, s * 0.8, s, 0, TAU, 14, o, o + 0.02, mixc(GOLD, [1, 0.9, 0.6], 0.4));
  }, (me, t) => (me.rotation.y = f.r + 0.7 * Math.sin(t * 0.35)));
}
function goldkuppel(O, f, R, y, r) {
  const { g, st } = O,
    hell = mixc(GOLD, [1, 0.93, 0.7], 0.28),
    N = g.lo ? 10 : 20;
  const pr = [[1.04, 0], [1.05, 0.14], [1.0, 0.18], [1.02, 0.4], [0.94, 0.66], [0.78, 0.9], [0.54, 1.1], [0.27, 1.22]].map(([a, b]) => [a * R, y + b * R]);
  Q.dreh(g, f, pr, N, (i, j) => (i < 2 ? st.lt : j % 2 ? vary(r, GOLD, 0.06) : vary(r, hell, 0.05)));
  // Rippen
  if (!g.lo) for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU;
    for (let i = 2; i < pr.length - 1; i++) g.tube(f.p(Math.sin(a) * pr[i][0], pr[i][1], Math.cos(a) * pr[i][0]), f.p(Math.sin(a) * pr[i + 1][0], pr[i + 1][1], Math.cos(a) * pr[i + 1][0]), 0.045, mixc(GOLD, DARK, 0.18), 4);
  }
  const l = y + 1.2 * R,
    w = R * 0.24;
  g.cyl(f, 0, l, 0, w, w, R * 0.34, 8, Q.SCHEIN, K.glow, false);
  for (let k = 0; k < 8; k++) g.box(f.sub(0, 0, 0, ((k + 0.5) * TAU) / 8), 0, l, w + 0.01, 0.07, R * 0.34, 0.07, st.lt);
  g.cyl(f, 0, l + R * 0.34, 0, w * 1.4, w * 0.15, R * 0.24, 10, GOLD);
  const p = f.p(0, l + 0.3, 0);
  g.out.lamps.push([p[0], p[2], 5, p[1]]);
  zeichen(O, f, l + R * 0.58, clamp(R * 0.17, 0.26, 0.42));
}
// Offene Prägestube hinter einem vergitterten Bogen in der Wand m
function stube(O, m, u, w, h, tief, r) {
  const { g, st } = O,
    A = P.mkArch(w),
    sp = 0.03 + h - A.rise;
  Q.nische(g, m, u, 0.06, w, h - 0.03, tief, mixc(st.pc, hex(0xc99a5c), 0.35), 5);
  A.ring(g, m, u, sp, 0.24, -0.27, 0.14, () => stoneC(r, st.lt, 0.5));
  for (const e of [-1, 1]) P.quoins(g, m, u + (e * w) / 2, e, 0.03, sp, st.lt, r, { o0: -0.27, o1: 0.12, w: [0.2, 0.34], over: 0.02 });
  presse(O, Q.B2.at(m, u, -tief * 0.48, 0.06), r, { leute: 0 });
  // Fallgitter halb hochgezogen
  const n = g.lo ? 3 : Math.max(4, Math.round(w / 0.24));
  for (let i = 1; i < n; i++) {
    const x = -w / 2 + (i * w) / n,
      t = sp - 0.03 + Math.sqrt(Math.max(0, (w / 2) ** 2 - x * x)) * (A.rise / (w / 2));
    g.hx(m, u + x - 0.022, u + x + 0.022, sp - 0.25, t, -0.1, -0.05, IRON);
  }
  for (const y of [sp - 0.08, sp + A.rise * 0.42]) g.hx(m, u - w * 0.46, u + w * 0.46, y, y + 0.045, -0.11, -0.04, IRON);
}
function eisentuer(O, m, u, w, h, r) {
  const { g } = O;
  Q.tuer(O, m, u, w, h, r, { stufe: 0 });
  if (g.lo) return;
  for (const y of [0.35, 0.95, 1.55]) if (y < h - 0.3) for (let i = 0; i < 5; i++) g.sphere(m.at(u + (i / 4 - 0.5) * (w - 0.35), 0.03 + y, 0.09), 0.035, 0.035, 0.03, GOLD, 0, 5, 3);
}
export function muenzhaus(it, ctx) {
  const O = Q.beginn(it, ctx, 746, { roofs: ['ziegel', 'schiefer', 'schiefer', 'ziegel'], mats: ['stein', 'stein', 'ziegel', 'putz'] }),
    { g, R, L, D, F, st, q } = O,
    n = clamp(it.h || 2, 1, 4),
    r = R(3),
    hv = R(50),
    sg = q.p([-1, 1]),
    form = it.bo || Q.reihum(it, ['rund', 'hof', 'kuppel']),
    pl = Q.plaetze(L, D);
  if (st.mat === 'fach' || st.mat === 'holz') st.mat = 'stein';
  st.q0 = 1; // große Quader: wehrhaft und sparsam
  let top = 7;
  Q.grund(O, 'stein');
  Q.hausplatz(it, F, L, D);
  const zugfen = (S, y, v, w, h, k) => S.forEach((m, s) => k(s) && Array.from({ length: k(s) }, (_, i) => gitter(g, m, ((i + 0.5) * m.L) / k(s), y + v, w, h)));
  if (form === 'rund') {
    const vorn = clamp(D * 0.14, 0.5, 2.5),
      TR = clamp(Math.min(L * 0.25, (D - vorn) * 0.36), 1.25, 3.9),
      tx = sg * (L / 2 - TR - 0.5),
      tz = D / 2 - vorn - TR - 0.2,
      FW = Math.min(L - TR * 1.75 - 0.6, 11),
      FD = Math.min(D - vorn - 0.6, 10),
      hx = tx - sg * (TR * 0.72 + FW / 2),
      H = F.sub(hx, 0, -D / 2 + FD / 2 + 0.1),
      hs = [2.85, ...Array(Math.max(1, n - 1) - 1).fill(2.5)],
      hoch = [3.1, ...Array(n).fill(2.35)];
    pl.kreis(tx, tz, TR + 0.5);
    pl.eck(hx - FW / 2, hx + FW / 2, -D / 2, -D / 2 + FD + 0.5);
    const TB = schatzturm(O, F.sub(tx, 0, tz), TR, hoch, R(10), { dachH: TR * R(5).r(1.3, 1.9), gold: R(6).is(0.35) });
    top = TB.top + 1.2;
    const bw = Math.min(2.4, FW * 0.45),
      tu = FW / 2 - sg * -1 * 0 - sg * (FW / 2 - 0.8),
      bu = clamp(FW / 2 + sg * FW * 0.1, bw / 2 + 0.5, FW - bw / 2 - 0.5),
      eng = FW < 3.6;
    const HB = Q.koerper(O, H, FW, FD, hs, hs.map(() => st.mat), {
      fen: (i, s, m) => ({ n: s === (sg > 0 ? 1 : 3) || (!i && !s) ? 0 : Q.achsen(m.L, 2.1), w: 0.65, h: 0.95, v: 1.2 }),
      extra: (i, s) => (i || s ? [] : [...(eng ? [] : [{ u: tu, v: 0.03, w: 1.05, h: 2.1, arch: true, tuer: 1, zu: 1 }]), { u: eng ? FW / 2 : bu, v: 0.03, w: bw, h: 2.3, arch: true }]),
    });
    hs.forEach((h, i) => zugfen(rectSides(H, FW / 2, FD / 2, 0), i ? 2.85 + (i - 1) * 2.5 : 0, 1.2, 0.65, 0.95, (s) => (s === (sg > 0 ? 1 : 3) || (!i && !s) ? 0 : Q.achsen(s % 2 ? FD : FW, 2.1))));
    stube(O, HB.S0[0], eng ? FW / 2 : bu, bw, 2.3, Math.min(2.6, FD * 0.6), r);
    if (!eng) eisentuer(O, HB.S0[0], tu, 1.05, 2.1, r);
    const stufig = R(7).is(0.5),
      RF = Q.dach(O, H, HB, { p: clamp(6 / Math.max(5, FD), 0.8, 1.3), hip: stufig ? 0 : 1, winr: 0, ends: [1, 1] });
    top = Math.max(top, RF.ridge + 0.6);
    Q.kamin(O, RF, -sg * FW * 0.25, -FD * 0.12, 1);
    if (hs.length > 1 || FW > 3) Q.phase(() => muenzbild(g, HB.S0[0], eng ? FW / 2 : bu, hs.length > 1 ? 2.85 + 1.0 : 2.62, hs.length > 1 ? 0.55 : 0.3, r, st, R(8).p(['krone', 'kreuz'])), 1)(g);
    const wx = clamp(hx + (eng ? 0 : tu - FW / 2) + sg * 0, -L / 2 + 0.7, L / 2 - 0.7),
      wz = D / 2 - 0.75;
    if (vorn > 1) (wache(O, F.sub(wx - sg * 0.0, 0.05, wz - 0.1), hv), pl.kreis(wx, wz, 0.8));
    Q.hofstufen(O, clamp(hx + bu - FW / 2, -L / 2 + 1, L / 2 - 1), 1.7, R(51));
  } else if (form === 'hof') {
    // Zinnenmauer rings um den Hof, Torhaus vorn, Rundturm hinten in der Ecke, Prägehalle an der Rückwand
    const mh = 2.7 + n * 0.25,
      t = 0.45,
      TR = clamp(Math.min(L, D) * 0.19, 1.1, 3),
      tx = sg * (L / 2 - TR - 0.35),
      tz = -D / 2 + TR + 0.35,
      GW = clamp(L * 0.3, 2.3, 4),
      GD = clamp(D * 0.2, 1.5, 2.8),
      gx = -sg * L * 0.08,
      ww = L / 2 - 0.3,
      wd = D / 2 - 0.35;
    const M4 = rectSides(F, ww, wd, 0);
    M4.forEach((m, s) => {
      const luecke = s ? [] : [{ u: gx + ww, v: -1, w: GW - 0.4, h: 9 }];
      T.wand(g, m, m.L, 0, mh, st.mat, luecke, st, R(12, s), { t });
      // Innenseite und Krone
      const seg = s ? [[0, m.L]] : [[0, gx + ww - GW / 2 + 0.2], [gx + ww + GW / 2 - 0.2, m.L]];
      for (const [a, b] of seg) {
        g.quad(m.at(b, 0, -t), m.at(a, 0, -t), m.at(a, mh, -t), m.at(b, mh, -t), st.mat === 'ziegel' ? st.bc : st.mat === 'putz' ? st.pc : st.sc);
        stein(g, () => { for (let u = a; u < b - 0.05; u += 0.8) g.hx(m, u + 0.01, Math.min(b, u + 0.8) - 0.01, mh, mh + 0.12, -t - 0.06, 0.08, stoneC(r, st.lt, 0.4)); });
        P.battle(g, T.ab(m, a), b - a, mh + 0.12, r, st.lt, { w: 0.5, h: 0.55, gap: 0.42 });
      }
      if (!g.lo && s && s !== 2) for (let u = 2.2; u < m.L - 1.5; u += 3) B2.at && P.lantern(g, m, u, 1.9, r);
    });
    // Eckpfeiler mit goldenen Kugeln
    for (const [x, z] of [[-1, 1], [1, 1], [-sg, -1]]) {
      const e = F.sub(x * (ww - 0.1), 0, z * (wd - 0.1));
      if (g.lo) g.box(e, 0, 0, 0, 0.9, mh + 0.7, 0.9, st.sc);
      else for (const m of rectSides(e, 0.45, 0.45, 0)) P.masonry(g, m, 0.9, -0.2, mh + 0.75, st.lt, r, { t: 0.2, row: 0.32, len: 0.5 });
      T.zeltdach(g, e, 0.6, mh + 0.75, 0.75, st, R(13, x + 1, z + 1), 1, 0);
      g.sphere(e.p(0, mh + 1.62, 0), 0.14, 0.14, 0.14, GOLD, 0, 8, 6);
    }
    // Torhaus
    const G0 = F.sub(gx, 0, wd - GD / 2 + 0.2),
      ghs = [3, 2.1],
      gw = Math.min(1.7, GW - 0.8);
    const GB = Q.koerper(O, G0, GW, GD, ghs, [st.mat, st.mat], { nr: 276, fen: (i, s) => (i && s % 2 === 0 ? { n: Q.achsen(GW, 1.3), w: 0.55, h: 0.9, v: 0.7 } : { n: 0 }), extra: (i, s) => (i || s % 2 ? [] : [{ u: GW / 2, v: 0.03, w: gw, h: 2.45, arch: true }]) });
    for (const s of [0, 2]) {
      const m = GB.S0[s],
        A = P.mkArch(gw),
        sp = 2.48 - A.rise;
      A.ring(g, m, GW / 2, sp, 0.24, -0.27, 0.13, () => stoneC(r, st.lt, 0.5));
      for (const e of [-1, 1]) P.quoins(g, m, GW / 2 + (e * gw) / 2, e, 0.03, sp, st.lt, r, { o0: -0.27, o1: 0.12, w: [0.2, 0.32], over: 0.02 });
      if (!s) {
        for (let i = 1; i < 6; i++) g.hx(m, GW / 2 - gw / 2 + (i * gw) / 6 - 0.025, GW / 2 - gw / 2 + (i * gw) / 6 + 0.025, sp - 0.1, 2.45, -0.2, -0.14, IRON);
        g.hx(m, GW / 2 - gw / 2, GW / 2 + gw / 2, sp + 0.05, sp + 0.11, -0.21, -0.13, IRON);
        for (const e of [-1, 1]) P.lantern(g, m, GW / 2 + e * (gw / 2 + 0.33), 1.9, r);
        Q.phase(() => muenzbild(g, m, GW / 2, 3.12, 0.5, r, st, R(8).p(['krone', 'kreuz'])), 2)(g);
      }
    }
    for (const x of [-1, 1]) {
      const k = x > 0 ? wallMap(G0, gw / 2, -GD / 2 + 0.2, gw / 2, GD / 2 - 0.2, 0) : wallMap(G0, -gw / 2, GD / 2 - 0.2, -gw / 2, -GD / 2 + 0.2, 0);
      g.quad(k.at(0, 0, 0), k.at(k.L, 0, 0), k.at(k.L, 2.6, 0), k.at(0, 2.6, 0), st.sc.map((v) => v * 0.75), 0, G0.p(x * 40, 1, 0));
      g.quad(k.at(k.L, 0, 0), k.at(0, 0, 0), k.at(0, 2.6, 0), k.at(k.L, 2.6, 0), st.sc.map((v) => v * 0.75), 0, G0.p(x * 40, 1, 0));
    }
    g.box(G0, 0, 2.5, 0, GW - 0.4, 0.08, GD - 0.4, st.wc.map((v) => v * 0.6));
    const GR = Q.dach(O, G0, GB, { p: 1.15, hip: R(7).p([1, 0]), winr: 0, ov: 0.35, ox: 0.3 });
    pl.eck(gx - GW / 2, gx + GW / 2, wd - GD - 0.7, D / 2);
    // Schatzturm mit Goldkuppel oder Kegel
    const TB = schatzturm(O, F.sub(tx, 0, tz), TR, [2.9, ...Array(n).fill(2.3)], R(10), { tuer: 1, dachH: TR * 1.7, gold: R(6).is(0.5) });
    eisentuer(O, wallMap(F.sub(tx, 0, tz), -1, TR, 1, TR, 0), 1, Math.min(0.95, 2 * TR * Math.tan(Math.PI / (TR > 1.7 ? 12 : 8)) - 0.12), 2, r);
    pl.kreis(tx, tz, TR + 0.7);
    top = Math.max(TB.top + 1.2, GR.ridge + 0.5);
    // Prägehalle
    const hl = L - 2 * TR - 1.6,
      hd = clamp(D * 0.28, 1.9, 4.2),
      px = tx - sg * (TR + 0.3 + hl / 2),
      pz = -wd + t + hd / 2;
    if (hl > 1.8) {
      const m = wallMap(F, px - hl / 2, pz - hd / 2 + 0.02, px + hl / 2, pz - hd / 2 + 0.02, 0),
        y1 = Math.min(mh + 0.1, 3.2);
      T.schleppdach(g, m, 0, hl, y1, 2.2, hd + 0.3, st, R(15), { ma: 0, mb: 0 });
      holz(g, () => {
        const k = Q.achsen(hl, 2.4);
        for (let i = 0; i <= k; i++) klotz(g, F, px - hl / 2 + 0.12 + ((hl - 0.24) * i) / k, 0.05, pz + hd / 2 - 0.1, 0.18, 2.1, 0.18, vary(r, st.tc, 0.1));
        klotz(g, F, px, 2.02, pz + hd / 2 - 0.1, hl, 0.2, 0.18, st.tc);
      });
      for (let i = 0, k = clamp(Math.floor(hl / 2.6), 1, 3); i < k; i++) {
        const x = px + ((i + 0.5) / k - 0.5) * hl;
        presse(O, F.sub(x, 0.05, pz - 0.05), R(16, i), { leute: hd > 2.2 });
        const p = F.p(x, 1.8, pz + 0.3);
        g.out.lamps.push([p[0], p[2], 4.5, p[1]]);
        g.box(F.sub(x + 0.85, 1.55, pz), 0, 0, 0, 0.16, 0.22, 0.16, Q.SCHEIN, K.glow);
      }
      pl.eck(px - hl / 2, px + hl / 2, -D / 2, pz + hd / 2 + 0.5);
    }
    pl.eck(-L / 2, L / 2, wd - t - 0.35, D / 2);
    pl.eck(-L / 2, L / 2, -D / 2, -wd + t + 0.35);
    pl.eck(-L / 2, -ww + t + 0.35, -D / 2, D / 2);
    pl.eck(ww - t - 0.35, L / 2, -D / 2, D / 2);
    const s = pl.such(hv, 0.65, 0.65);
    if (s) wache(O, F.sub(s[0], 0.05, s[1]), hv);
    Q.hofstufen(O, gx, 1.9, R(51));
  } else {
    // Würfel mit Goldkuppel, vier Ecktürmchen und Portal
    const vorn = clamp(D * 0.16, 0.8, 3),
      BW = Math.min(L - 0.7, 12.5),
      BD = Math.min(D - vorn - 0.3, 12.5),
      H = F.sub(0, 0, -D / 2 + BD / 2 + 0.3),
      hs = [3.1, ...Array(Math.max(1, n) - 1).fill(2.5)],
      tr = clamp(Math.min(BW, BD) * 0.12, 0.5, 1.15);
    pl.eck(-BW / 2 - 0.4, BW / 2 + 0.4, -D / 2, -D / 2 + BD + 0.7);
    const bw = clamp(BW * 0.24, 1.2, 2.2),
      weit = BW > 5.6,
      B = Q.koerper(O, H, BW, BD, hs, hs.map(() => st.mat), {
        fen: (i, s, m) => ({ n: !i && !s ? 0 : Q.achsen(m.L - 1, 2), w: 0.65, h: 1.1, v: 1.15 }),
        extra: (i, s, m) => (i || s ? [] : [{ u: m.L / 2, v: 0.03, w: bw, h: 2.5, arch: true, tuer: 1, zu: 1 }, ...(weit ? [-1, 1].map((e) => ({ u: m.L / 2 + e * BW * 0.29, v: 0.03, w: Math.min(1.9, BW * 0.2), h: 2.3, arch: true })) : [])]),
        zu: (i, s, u, b, m) => u < tr + 0.55 || u > m.L - tr - 0.55 || (s === 0 && i === 1 && Math.abs(u - m.L / 2) < 0.7),
      });
    hs.forEach((h, i) => rectSides(H, BW / 2, BD / 2, 0).forEach((m, s) => {
      const k = !i && !s ? 0 : Q.achsen(m.L - 1, 2);
      for (let j = 0; j < k; j++) {
        const u = ((j + 0.5) * m.L) / k;
        if (u > tr + 0.55 && u < m.L - tr - 0.55 && !(s === 0 && i === 1 && Math.abs(u - m.L / 2) < 0.7)) gitter(g, m, u, (i ? 3.1 + (i - 1) * 2.5 : 0) + 1.15, 0.65, 1.1);
      }
    }));
    if (weit) for (const e of [-1, 1]) stube(O, B.S0[0], BW / 2 + e * BW * 0.29, Math.min(1.9, BW * 0.2), 2.3, Math.min(2.4, BD * 0.4), R(16, e + 1));
    eisentuer(O, B.S0[0], BW / 2, bw, 2.5, r);
    // Giebel über dem Tor mit Münze
    const pm = B.S0[0],
      pb = bw / 2 + 0.6;
    stein(g, () => {
      g.hx(pm, BW / 2 - pb, BW / 2 + pb, 2.86, 3.04, 0, 0.42, st.lt);
      for (const e of [-1, 1]) g.beam(Q.vor(pm, 0), BW / 2 + e * (pb + 0.06), 3.06, BW / 2, 3.06 + pb * 0.62, 0.17, 0, 0.44, st.lt);
      for (const e of [-1, 1]) for (let k = 0; k < 5; k++) g.cyl(B2.at(pm, BW / 2 + e * (pb - 0.17), 0.28, 0), 0, 0.03 + k * 0.565, 0, 0.17 - k * 0.006, 0.165 - k * 0.006, 0.56, 9, vary(r, st.lt, 0.05));
    });
    if (hs.length > 1) Q.phase(() => muenzbild(g, pm, BW / 2, 4.55, 0.55, r, st, R(8).p(['krone', 'kreuz'])), 1)(g);
    // Zinnenkranz und flaches Dach
    const y = B.y;
    for (const m of rectSides(H, BW / 2 + 0.16, BD / 2 + 0.16, 0)) {
      if (g.lo) g.hx(m, 0, m.L, y - 0.05, y + 0.5, -0.3, 0, st.lt);
      else P.masonry(g, m, m.L, y - 0.02, y + 0.5, st.lt, r, { t: 0.34, row: 0.26, len: 0.6 });
      P.battle(g, m, m.L, y + 0.5, r, st.lt, { w: 0.5, h: 0.5, gap: 0.42 });
      sims(g, m, y - 0.02, 0, m.L, 0.14, st.lt, r);
    }
    g.box(H, 0, y - 0.05, 0, BW - 0.2, 0.2, BD - 0.2, mixc(st.sc, DARK, 0.2));
    // Tambour und Kuppel
    const KR = Math.min(BW, BD) * 0.33,
      th = 1.0 + KR * 0.25,
      TB = Q.rundbau(O, H, KR, 8, [th + 0.15], [st.mat === 'putz' ? 'putz' : 'stein'], { y0: y, nr: 262, fen: () => ({ w: Math.min(0.6, KR * 0.4), h: th - 0.65, v: 0.35 }) });
    goldkuppel(O, H, KR / Math.cos(Math.PI / 8), TB.y, r);
    top = TB.y + KR * 2.6;
    // Ecktürme
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const e = H.sub(x * (BW / 2 - tr * 0.35), 0, z * (BD / 2 - tr * 0.35)),
        E = Q.rundbau(O, e, tr, 8, [y + 1.35], [st.mat], { nr: 330 + x * 3 + z, ecken: 0, y0: 0, weg: (i, s) => ((a) => a[0] * x < -0.3 && a[1] * z < -0.3)([Math.sin((s * TAU) / 8), Math.cos((s * TAU) / 8)]) });
      sims(g, wallMap(e, -tr, tr, tr, tr, 0), y + 1.28, 0, 0.01, 0.1, st.lt, r);
      T.kegeldach(g, e, E.y - 0.02, tr + 0.24, tr * 2.4, st.rk === 'stroh' ? 'ziegel' : st.rk, st.rc, R(18, x + 1, z + 1), { poly: 8, fl: 0.08 });
      g.sphere(e.p(0, E.y + tr * 2.4 + 0.1, 0), 0.13, 0.15, 0.13, GOLD, 0, 7, 5);
    }
    if (vorn > 1.2) for (const e of L > 6 ? [-1, 1] : [1]) {
      const x = e * Math.min(L / 2 - 0.75, bw / 2 + 1.5 + (weit ? BW * 0.3 : 0));
      wache(O, F.sub(x, 0.05, D / 2 - 0.8), R(17, e + 1));
      pl.kreis(x, D / 2 - 0.8, 0.8);
    }
    Q.hofstufen(O, 0, 2.2, R(51));
  }
  // Truhen, Münzstapel, Säcke, Karren mit Barren
  Q.phase(() => {
    const tisch = (f, r) => {
      klotz(g, f, 0, 0.66, 0, 1.1, 0.06, 0.62, vary(r, st.wc, 0.1));
      for (const x of [-0.42, 0.42]) klotz(g, f, x, 0, 0, 0.09, 0.66, 0.5, st.tc);
      stapel(g, f.sub(-0.22, 0.72, 0), r, 5);
      g.box(f, 0.34, 0.72, 0, 0.3, 0.05, 0.22, hex(0xe8dcc0));
      stapel(g, f.sub(0.1, 0.72, 0.05), r, 3);
    };
    const barren = (f, r) => { for (let i = 0; i < 9; i++) klotz(g, f, ((i % 3) - 1) * 0.24 * (1 - Math.floor(i / 6) * 0.3), Math.floor(i / 3) * 0.11, 0, 0.2, 0.1, 0.55 - Math.floor(i / 3) * 0.1, vary(r, i % 4 ? GOLD : SILBER, 0.08)); };
    Q.fuelle(O, pl, hv, Q.misch([
      [0.5, (f, r) => truhe(g, f, r, true)],
      [0.66, tisch],
      [0.45, barren],
      [0.36, (f, r) => { g.sphere(f.p(0, 0.2, 0), 0.2, 0.22, 0.18, vary(r, hex(0x9a6a40), 0.1), 0, 8, 5); g.cyl(f, 0, 0.36, 0, 0.06, 0.11, 0.12, 6, hex(0x9a6a40)); for (let i = 0; i < 6; i++) muenze(g, f.sub(r.r(-0.32, 0.32), 0.01, r.r(0.15, 0.36)), r); }],
      [0.48, (f, r) => truhe(g, f, r, false)],
      [0.36, (f, r) => Q.fass(g, f, r, 0.9)],
    ], hv), clamp(Math.round((L * D) / 16), 3, 20));
  }, 2)(g);
  void Frame; void lerp;
  g.out.top = O.y0 + top;
  return g;
}
