// Brauerei: Sudhaus mit Kupferkessel und Dampflaterne, ein Riesenfass als Schankstube oder ein Biergarten unter Kastanien
import * as Q from './gilde-teile.js';
import { baum } from './kapelle-teile.js';
import { aufzug } from './gilde-back.js';
const { hex, vary, lerp, clamp, TAU, mixc, P, B2, T, PAL, IRON, GOLD, DARK, wallMap, rectSides, stoneC, holz, stein, sims, Frame, klotz, bar } = Q;
export const BRAU = { sud: 'Sudhaus', fass: 'Riesenfass', garten: 'Biergarten' };
// Laterne auf dem First, aus der es dampft: Lamellen, eigenes Dach. y Höhe des Firsts
function dampflaterne(O, f, W, y, r) {
  const { g, st } = O,
    H = W * 0.95;
  holz(g, () => {
    g.box(f, 0, y - 0.9, 0, W, 1.0, W, mixc(st.wc, st.tc, 0.45));
    g.box(f, 0, y + 0.1, 0, W * 0.8, H, W * 0.8, DARK);
    for (const m of rectSides(f, W / 2, W / 2, y)) {
      g.hx(m, -0.06, W + 0.06, 0, 0.14, -0.1, 0.07, vary(r, st.tc, 0.1));
      g.hx(m, -0.06, W + 0.06, H - 0.06, H + 0.08, -0.1, 0.07, vary(r, st.tc, 0.1));
      g.hx(m, 0, 0.13, 0.1, H, -0.13, 0.03, st.tc);
      const n = g.lo ? 3 : Math.max(4, Math.round(H / 0.2));
      for (let i = 0; i < n; i++) {
        const v = 0.16 + ((H - 0.3) * i) / n;
        g.hq(m, 0.13, W, 0.13, W, v, v + 0.05, -0.12, 0.02, vary(r, st.wc, 0.14), 0, 0.02);
        g.hex8([m.at(0.12, v + 0.12, -0.12), m.at(W, v + 0.12, -0.12), m.at(W, v + 0.15, -0.12), m.at(0.12, v + 0.15, -0.12), m.at(0.12, v, 0.03), m.at(W, v, 0.03), m.at(W, v + 0.03, 0.03), m.at(0.12, v + 0.03, 0.03)], vary(r, st.wc, 0.14));
      }
    }
  });
  T.zeltdach(g, f, W / 2 + 0.3, y + H + 0.05, W * 0.75, st, r, 1, 0.2);
  g.cyl(f, 0, y + H + W * 0.75 - 0.1, 0, 0.05, 0.03, 0.5, 5, IRON);
  g.sphere(f.p(0, y + H + W * 0.75 + 0.45, 0), 0.11, 0.13, 0.11, GOLD, 0, 7, 5);
  for (const e of [-1, 1]) g.out.smoke.push(f.p(e * W * 0.55, y + H * 0.75, W * 0.2));
  g.out.smoke.push(f.p(0, y + H * 0.8, -W * 0.5));
  return y + H + W * 0.75 + 0.6;
}
// Girlande aus Laternen zwischen zwei Punkten
function lichter(g, a, b, r, n) {
  if (g.lo) return;
  const q = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(Math.PI * t) * 0.45, lerp(a[2], b[2], t)];
  let p = a;
  for (let i = 1; i <= n + 1; i++) {
    const e = q(i / (n + 1));
    g.tube(p, e, 0.014, hex(0x4a3a28), 3);
    p = e;
    if (i > n) break;
    const f = new Frame(e[0], e[1] - 0.3, e[2], i);
    const i0 = g.n;
    g.box(f, 0, 0, 0, 0.15, 0.2, 0.15, [Q.SCHEIN, hex(0xf0a050), hex(0xf6e0a0)][i % 3], Q.K.glow);
    void i0;
    g.cyl(f, 0, 0.2, 0, 0.13, 0.02, 0.1, 4, IRON, 0, false);
    if (i % 2) g.out.lamps.push([e[0], e[2], 3, e[1] - 0.2]);
  }
}
// Sudhalle: hoher Raum, durch große Bögen sieht man den Kessel. Liefert die Oberkante der Wand
function sudhalle(O, H, W, D, hh, mat, r, { boegen = [0, 1, 3] } = {}) {
  const { g, st, R, ctx } = O,
    bw = clamp(W * 0.5, 1.5, 2.9),
    KR = clamp(Math.min(W, D) * 0.24, 0.72, 1.75);
  const B = Q.koerper(O, H, W, D, [hh], [mat], {
    nr: 270,
    fen: (i, s, m) => (boegen.includes(s) ? { n: 0 } : { w: 0.8, h: hh - 2, v: 1.1, n: Q.achsen(m.L, 2) }),
    extra: (i, s, m) => (boegen.includes(s) && m.L > 2.6 ? [{ u: m.L / 2, v: s ? 0.85 : 0.03, w: Math.min(bw, m.L - 1.1), h: Math.min(hh - 0.7, (s ? 2 : 2.8) + bw * 0.12), arch: true, b: 1 }] : []),
  });
  for (const s of boegen) {
    const m = B.S0[s];
    if (m.L <= 2.6) continue;
    const w = Math.min(bw, m.L - 1.1),
      v = s ? 0.85 : 0.03,
      h = Math.min(hh - 0.7, (s ? 2 : 2.8) + bw * 0.12),
      A = P.mkArch(w),
      sp = v + h - A.rise;
    A.ring(g, m, m.L / 2, sp, 0.24, -0.27, 0.13, () => stoneC(r, st.lt, 0.5));
    for (const e of [-1, 1]) P.quoins(g, m, m.L / 2 + (e * w) / 2, e, v, sp, st.lt, r, { o0: -0.27, o1: 0.12, w: [0.2, 0.34], over: 0.02, h: 0.4 });
    if (s) g.brick(m, m.L / 2 - w / 2 - 0.2, m.L / 2 + w / 2 + 0.2, v - 0.14, v, -0.3, 0.2, stoneC(r, st.lt, 0.5));
    g.brick(m, m.L / 2 - 0.13, m.L / 2 + 0.13, sp + A.rise - 0.02, sp + A.rise + 0.36, -0.1, 0.2, stoneC(r, st.lt, 0.4));
    // Glas im Bogen oben, unten offen
    if (!g.lo && s) for (const x of [-0.17, 0.17]) g.hx(m, m.L / 2 + x * w - 0.03, m.L / 2 + x * w + 0.03, v, sp + A.rise * 0.8, -0.16, -0.1, IRON);
    if (s === 0) for (const e of [-1, 1]) P.lantern(g, m, m.L / 2 + e * (w / 2 + 0.45), 1.95, r);
  }
  // Innen: heller Boden, dunkle Rückwand, Kessel im Schein
  B2.paving(g, H, -W / 2 + 0.2, W / 2 - 0.2, -D / 2 + 0.2, D / 2 + 0.02, 0.06, mixc(st.lt, st.bc, 0.35), r, g.lo ? 2 : 0.8);
  const kz = D / 2 - KR * 1.2 - Math.min(0.9, D * 0.14),
    hals = Q.kessel(O, H.sub(0, 0.06, kz), KR, r, { rohr: hh + 0.4, feuer: 1 });
  const lp = H.p(0, 2.2, D * 0.2);
  g.out.lamps.push([lp[0], lp[2], 6, lp[1]]);
  // Warmes Licht an der Rückwand
  const bk = wallMap(H, -W / 2 + 0.3, -D / 2 + 0.3, W / 2 - 0.3, -D / 2 + 0.3, 0);
  g.quad(bk.at(0, 0, -0.02), bk.at(bk.L, 0, -0.02), bk.at(bk.L, hh, -0.02), bk.at(0, hh, -0.02), mixc(st.pc, DARK, 0.45));
  Q.schein(g, bk, bk.L * 0.12, bk.L * 0.88, 0.9, hh * 0.72, 0, hex(0xe8a858));
  g.box(H, 0, hh - 0.1, 0, W - 0.3, 0.1, D - 0.3, st.wc.map((v) => v * 0.6));
  void hals;
  void R;
  void ctx;
  // Braumeister rührt
  if (D > 3.6) {
    const e = H.sub(-KR - 0.75, 0.06, kz + 0.1, Math.PI / 2 - 0.1);
    Q.phase(() => {
      Q.person(g, e, O.R(272), { re: [0.12, 1.35, 0.35], li: [-0.1, 1.05, 0.3], hut: 1, art: 'schurze' });
      if (!g.lo) g.tube(e.p(0.14, 1.75, 0.55), e.p(-0.14, 0.7, 0.15), 0.025, PAL.wood[2], 4);
    }, 2)(g);
  }
  return { ...B, KR };
}
export function brauer(it, ctx) {
  const O = Q.beginn(it, ctx, 742, { roofs: ['ziegel', 'ziegel', 'schiefer', 'schindel'], mats: ['ziegel', 'ziegel', 'stein', 'putz', 'fach'] }),
    { g, R, L, D, F, st, q } = O,
    n = clamp(it.h || 2, 1, 4),
    r = R(3),
    sg = q.p([-1, 1]),
    fach = st.mat === 'fach',
    fest = fach ? 'ziegel' : st.mat,
    pl = Q.plaetze(L, D),
    hv = R(50);
  let form = it.bo || Q.reihum(it, ['sud', 'fass', 'garten']),
    top = 5;
  if (form === 'garten' && D < 7.4) form = it.bo ? 'garten' : 'sud';
  Q.grund(O, form === 'garten' ? 'erde' : 'stein');
  const faesser = (x, z, l, k = 1, lagen = 2) => (Q.phase(() => Q.fasslager(g, F.sub(x, 0.05, z), l, hv, { k, lagen: g.lo ? 1 : lagen }), 2)(g), pl.eck(x - l / 2, x + l / 2, z - 0.5, z + 0.5));
  const luke = (m, u, v) =>
    holz(g, () => {
      g.hx(m, u - 0.55, u + 0.55, v, v + 1.35, 0.06, 0.1, DARK);
      for (const e of [-1, 1]) {
        g.hx(m, u + e * 0.62 - 0.07, u + e * 0.62 + 0.07, v - 0.1, v + 1.45, 0, 0.16, st.tc);
        g.hx(m, u + e * 0.98 - 0.27, u + e * 0.98 + 0.27, v + 0.02, v + 1.35, 0.1, 0.16, vary(r, st.pt, 0.1));
      }
      g.hx(m, u - 0.8, u + 0.8, v + 1.35, v + 1.5, 0, 0.2, st.tc);
      g.hx(m, u - 0.7, u + 0.7, v - 0.12, v, 0, 0.34, st.tc);
    });
  const fassware = (w, e) => (P.cask(w, { p: (x, y, z) => e.p(y - 0.38, 0.32 + z, x) }, Q.rng(7), PAL.wood[0]), void 0);
  if (form === 'sud') {
    // Turmartiges Sudhaus mit steilem Dach, daneben das niedrigere Malzhaus
    const vorn = clamp(D * 0.16, 0.5, 2.4),
      Dh = Math.min(D - vorn, 11),
      SW = clamp(L * 0.5, 3.1, 7.5),
      MW = Math.min(L - SW, 11),
      hh = 3.7 + SW * 0.12 + (n > 2 ? 0.8 : 0),
      x0 = -(SW + MW) / 2,
      sx = sg > 0 ? x0 + SW / 2 : -x0 - SW / 2,
      mx = sg > 0 ? x0 + SW + MW / 2 : -x0 - SW - MW / 2,
      SD = Math.min(Dh, SW * 1.15),
      sz = -D / 2 + Dh - SD / 2,
      MD = Dh * 0.84,
      mz = -D / 2 + MD / 2 + 0.05,
      A = F.sub(sx, 0, sz),
      E = F.sub(mx, 0, mz);
    Q.hausplatz(it, F, L, Math.min(D, 14));
    pl.eck(sx - SW / 2, sx + SW / 2, sz - SD / 2, sz + SD / 2 + 0.9);
    pl.eck(mx - MW / 2, mx + MW / 2, mz - MD / 2, mz + MD / 2 + 0.4);
    const B = sudhalle(O, A, SW, SD, hh, fest, r, { boegen: sg > 0 ? [0, 3] : [0, 1] });
    // oben ein Kranz aus Fenstern
    const H2 = Q.koerper(O, A, SW, SD, [n > 1 ? 1.9 : 1.1], [fach ? 'fach' : st.mat], { y0: hh, nr: 276, jet: 0, fen: (i, s) => ({ w: 0.6, h: 0.85, v: 0.6, n: n > 1 && s !== 2 ? Q.achsen(SW, 1.4) : 0 }) });
    rectSides(A, SW / 2, SD / 2, 0).forEach((m) => sims(g, m, hh, 0, m.L, 0.18, st.lt, r));
    const p = clamp((R(5).r(1.35, 1.75) * 6) / Math.max(5.5, SW), 1, 1.8),
      RF = Q.dach(O, A, H2, { p, hip: 1, ov: 0.42 }),
      lw = clamp(SW * 0.28, 1, 1.9);
    top = dampflaterne(O, A, lw, RF.ridge - lw * 0.62, r);
    // Malzhaus
    const mn = Math.max(1, n - 1 + (n > 2 ? 0 : R(6).i(2) && n > 1 ? 1 : 0)),
      hs = [2.7, ...Array(mn - 1).fill(2.4)],
      quer = MW < MD * 0.9 || R(7).is(0.4),
      MB = Q.koerper(O, E, MW, MD, hs, [fest, ...Array(mn - 1).fill(st.mat)], { nr: 280, fen: (i, s) => (s === (sg > 0 ? 3 : 1) ? { n: 0 } : { n: s % 2 ? Q.achsen(MD, 2.6) : Q.achsen(MW, 2.1) }), extra: (i, s, m) => (i || s ? [] : [{ u: m.L / 2, v: 0.03, w: Math.min(1.9, m.L - 0.9), h: 2.2, arch: true, tuer: 1, zu: 1 }]), jet: fach ? 0.12 : 0, zu: (i, s, u, b, m) => s === 0 && quer && Math.abs(u - m.L / 2) < 1.2 && i === mn - 1 && i > 0 });
    const MR = Q.dach(O, E, MB, { p: clamp(7 / Math.max(6, quer ? MW : MD), 0.8, 1.3), quer, gable: R(8).p([3, 5, 2]), hip: 0, winr: 0 });
    Q.tuer(O, MB.S0[0], MW / 2, Math.min(1.9, MW - 0.9), 2.2, r, { stufe: 0 });
    if (!g.lo) Q.kamin(O, MR, MR.rl * -0.2 * sg, MR.rd * 0.35, 0.8);
    // Fassaufzug: im Giebel oder am Zwerchhaus
    if (quer) {
      const m = wallMap(E, -MB.w, MB.d, MB.w, MB.d, 0);
      Q.phase(() => luke(m, MB.w, MB.y + 0.15), 1)(g);
      aufzug(O, m, MB.w, Math.min(MB.y + 2.05, MR.ridge - 0.5), 0.1, r, fassware);
    } else {
      const zw = clamp(MW * 0.22, 0.85, 1.3),
        z = T.zwerch(g, E, 0, MB.d, zw, MB.y - 0.02, 1.75, 1.2, st, (...a) => R(31, ...a), { art: fach ? 'fach' : R(8).p(['treppe', 'spitz']), tiefe: MB.d, ctx, luke: 1, win: 0 });
      const m = wallMap(E, -zw, MB.d, zw, MB.d, 0);
      Q.phase(() => holz(g, () => { g.hx(m, zw - 0.45, zw + 0.45, MB.y + 0.3, MB.y + 1.4, 0, 0.04, DARK); g.hx(m, zw - 0.6, zw + 0.6, MB.y + 1.4, MB.y + 1.55, 0, 0.14, st.tc); }), 1)(g);
      aufzug(O, m, zw, MB.y + 1.78, 0.1, r, fassware);
      top = Math.max(top, z.top);
    }
    Q.phase(() => T.ausleger(g, wallMap(A, -SW / 2, SD / 2, SW / 2, SD / 2, 0), sg > 0 ? SW - 0.35 : 0.35, Math.min(hh - 0.3, 3.7), 'krug', st, R(33)), 2)(g);
    // Fässer vor dem Malzhaus
    const fl = Math.min(MW * 0.42, 2.7);
    if (D / 2 - (mz + MD / 2) > 0.9 && MW > 3.4) faesser(mx + sg * (MW / 2 - fl / 2 - 0.1), mz + MD / 2 + 0.55, fl, 0.9);
    Q.hofstufen(O, sx, 2, R(51));
    void B;
  } else if (form === 'fass') {
    // Ein Riesenfass liegt neben dem Haus, im Deckel sitzt die Tür zur Schankstube
    const FR = clamp(Math.min(L * 0.225, D * 0.3), 1.35, 3.1),
      FL = Math.min(D - 1.4, FR * 2.5),
      fx = sg * (L / 2 - FR - 0.25),
      vorn = clamp(D * 0.22, 1.3, 3),
      fz = -D / 2 + vorn * 0 + FL / 2 + Math.max(0.2, (D - vorn - FL) * 0.8),
      HW = Math.min(L - 2 * FR - 0.75, 9),
      HD = Math.min(D - vorn, 10),
      hx = fx - sg * (FR + 0.35 + HW / 2),
      E = F.sub(hx, 0, -D / 2 + HD / 2 + 0.05),
      f = F.sub(fx, 0.34, fz);
    Q.hausplatz(it, F, L, Math.min(D, 13));
    pl.eck(hx - HW / 2, hx + HW / 2, -D / 2, -D / 2 + HD + 0.9);
    pl.eck(fx - FR - 0.2, fx + FR + 0.2, fz - FL / 2 - 0.2, fz + FL / 2 + 1.2);
    // Lagerböcke aus Stein
    stein(g, () => {
      for (const z of [-FL * 0.3, FL * 0.3]) for (const e of [-1, 1]) {
        g.box(f, e * FR * 0.62, -0.3, z, FR * 0.5, 0.3 + FR * 0.27, 0.55, stoneC(r, st.sc, 0.5));
        g.box(f, e * FR * 0.86, -0.3, z, FR * 0.3, 0.3 + FR * 0.52, 0.5, stoneC(r, st.sc, 0.5));
      }
      g.box(f, 0, -0.3, FL * 0.44 + 0.25, Math.min(FR * 1.3, 2.6), 0.32, 0.9, stoneC(r, st.lt, 0.4));
      g.box(f, 0, -0.3, FL * 0.44 + 0.95, Math.min(FR * 1.3, 2.6), 0.15, 0.55, stoneC(r, st.lt, 0.4));
    });
    Q.riesenfass(O, f, FR, FL, r, { n: g.lo ? 10 : 20 });
    const m = wallMap(f, -FR, FL * 0.44, FR, FL * 0.44, 0),
      th = Math.min(2.1, FR * 1.28);
    Q.phase(() => {
      P.door(g, m, FR, r, { w: clamp(FR * 0.62, 0.95, 1.4), h: th, v: Math.max(0.03, FR * 0.09), paint: st.pt, frame: st.tc, arch: true, stoneC: mixc(st.wc, st.tc, 0.5), step: false });
      for (const e of [-1, 1]) P.win(g, m, FR + e * FR * 0.57, FR * 0.98, FR * 0.3, FR * 0.3, r, { kind: 'round', frame: st.lt });
      if (FR > 1.6) {
        // Querbalken mit Wappen und Zapfhahn
        holz(g, () => g.hx(m, FR * 0.24, FR * 1.76, FR * 0.09 + th + 0.28, FR * 0.09 + th + 0.45, 0, 0.1, st.tc));
        T.relief(g, Q.vor(m, 0.03), FR, FR * 0.09 + th + 0.45 + FR * 0.2, FR * 0.29, 'krug', st, R(34));
      }
      P.lantern(g, m, FR + FR * 0.42, 1.75, r);
      P.lantern(g, m, FR - FR * 0.42, 1.75, r);
    }, 1)(g);
    // Kleines Schindeldach reitet auf dem Fass, daraus der Kamin
    const ry = f.y - F.y + 2 * FR - 0.1;
    const sat = T.satteldach(g, F.sub(fx, 0, fz, -Math.PI / 2), { L: FL * 0.62, D: FR * 0.62, y: ry - FR * 0.14, p: 0.75, ov: 0.25, ox: 0.2, kind: 'schindel', col: st.rk === 'schindel' ? st.rc : PAL.schindel[R(9).i(5)], mat: 'holz', pc: st.wc, tc: st.tc, seed: it.seed, winr: 0 });
    P.chimney(g, F.sub(fx, 0, fz), 0, sat.ridge - 0.5, -FL * 0.12, 1.15, r, st.bc);
    // Brauhaus dahinter
    const hs = [2.75, ...Array(Math.max(1, n) - 1).fill(2.5)],
      quer = HW < HD,
      MB = Q.koerper(O, E, HW, HD, hs, [fest, ...Array(hs.length - 1).fill(st.mat)], {
        nr: 280,
        jet: fach ? 0.15 : 0,
        fen: (i, s) => ({ n: s === (sg > 0 ? 1 : 3) && !i ? 0 : s % 2 ? Q.achsen(HD, 2.4) : i ? undefined : s ? Q.achsen(HW, 2.4) : 0 }),
        extra: (i, s, m) => (i || s ? [] : [{ u: m.L / 2, v: 0.03, w: Math.min(2.1, m.L - 0.8), h: 2.3, arch: true }]),
        zu: (i, s, u, b, m) => s === 0 && quer && i === hs.length - 1 && i > 0 && Math.abs(u - m.L / 2) < 1.2,
      });
    // offenes Tor zum Kessel
    const tm = MB.S0[0],
      tw = Math.min(2.1, HW - 0.8);
    P.mkArch(tw).ring(g, tm, HW / 2, 2.33 - tw / 2, 0.22, -0.27, 0.13, () => stoneC(r, st.lt, 0.5));
    for (const e of [-1, 1]) P.quoins(g, tm, HW / 2 + (e * tw) / 2, e, 0.03, 2.33 - tw / 2, st.lt, r, { o0: -0.27, o1: 0.12, w: [0.2, 0.32], over: 0.02 });
    Q.nische(g, tm, HW / 2, 0.06, tw, 2.3, Math.min(2.6, HD * 0.6), mixc(st.pc, DARK, 0.4), 5);
    Q.kessel(O, B2.at(tm, HW / 2, -Math.min(1.35, HD * 0.33), 0.06), Math.min(0.72, tw * 0.36), r, { feuer: 1 });
    const MR = Q.dach(O, E, MB, { p: clamp((7.5 / Math.max(6.5, quer ? HW : HD)) * 1.15, 0.85, 1.5), quer, gable: R(8).p([3, 5, 2]), hip: quer ? 0 : R(8, 1).p([0, 0.5]), winr: 0 });
    top = Math.max(MR.ridge, sat.ridge + 1);
    const lw = clamp(HW * 0.2, 0.75, 1.3);
    top = Math.max(top, dampflaterne(O, MR.RFF.sub(0, 0, 0, 0), lw, MR.ridge - 0.1, r));
    if (quer && (hs.length > 1 || MR.ridge > 5)) {
      const vm = wallMap(E, -MB.w, MB.d, MB.w, MB.d, 0);
      Q.phase(() => luke(vm, MB.w, MB.y + 0.12), 1)(g);
      aufzug(O, vm, MB.w, Math.min(MB.y + 1.95, MR.ridge - 0.45), 2.6, r, fassware);
    }
    Q.hofstufen(O, fx, 1.6, R(51));
  } else {
    // Biergarten: Haus hinten, vorn Tische unter einer Kastanie, seitlich die offene Sudhütte
    const HD = clamp(D * 0.36, 2.9, 7.5),
      SW = clamp(L * 0.32, 2.4, 4.6),
      HW = Math.min(L, 14),
      E = F.sub(0, 0, -D / 2 + HD / 2 + 0.05),
      hz = -D / 2 + HD,
      hs = [2.75, ...Array(n - 1).fill(2.5)];
    Q.hausplatz(it, E, HW, HD);
    pl.eck(-HW / 2, HW / 2, -D / 2, hz + 0.9);
    const tu = HW / 2 - sg * HW * 0.12,
      MB = Q.koerper(O, E, HW, HD, hs, [fest, ...Array(n - 1).fill(st.mat)], { nr: 280, jet: fach ? 0.16 : 0, fen: (i, s) => ({ n: s % 2 ? Q.achsen(HD, 2.4) : i ? undefined : Q.achsen(HW, 2.3), box: 0.7 }), extra: (i, s) => (i || s ? [] : [{ u: tu, v: 0.03, w: 1.3, h: 2.2, arch: true, tuer: 1, zu: 1 }]), zu: (i, s, u, b, m) => s === 0 && !i && (sg > 0 ? u > m.L - SW * 0.9 : u < SW * 0.9) });
    Q.tuer(O, MB.S0[0], tu, 1.3, 2.2, r, { stufe: 0 });
    const MR = Q.dach(O, E, MB, { p: clamp(7.5 / Math.max(5.5, HD), 0.9, 1.4), hip: R(8).p([0, 0.5, 1]), gable: R(8, 1).p([3, 5, 2]) });
    top = MR.ridge + 1.2;
    Q.kamin(O, MR, -sg * HW * 0.3, -HD * 0.1, 0.9);
    Q.phase(() => T.ausleger(g, Q.vor(MB.S0[0], fach && n > 1 ? 0.15 : 0), clamp(tu - sg * 0.95, 0.3, HW - 0.3), 3.6, 'krug', st, R(33)), 2)(g);
    if (HW > 6 && n < 4) for (const e of HW > 9 ? [-1, 1] : [0]) T.gaube(g, E, MR, e * HW * 0.2, 1, HD / 2, st, R(35, e + 1), ctx);
    // Sudhütte
    const sx = sg * (L / 2 - SW / 2 - 0.15),
      sz = hz + SW / 2 + 0.25,
      A = F.sub(sx, 0, sz),
      hh = 2.9,
      KR = clamp(SW * 0.26, 0.6, 1.05);
    pl.eck(sx - SW / 2, sx + SW / 2, sz - SW / 2, sz + SW / 2 + 0.3);
    const HB = Q.halle(O, A, SW, SW, hh, { dachAn: 0, feld: SW });
    T.zeltdach(g, A, SW / 2 + 0.45, hh - 0.15, SW * 0.62, st, r, 1, 0.14);
    dampflaterne(O, A, clamp(SW * 0.28, 0.75, 1.1), hh + SW * 0.45, r);
    void HB;
    B2.paving(g, A, -SW / 2, SW / 2, -SW / 2, SW / 2, 0.075, mixc(st.lt, st.bc, 0.3), r, g.lo ? 2 : 0.6);
    Q.kessel(O, A.sub(0, 0.08, 0), KR, r, { feuer: 1, rohr: hh + 0.6 });
    // Baum und Tische
    const B = [-L / 2 + 0.2, L / 2 - 0.2, hz + 0.9, D / 2 - 0.15],
      gw = L - SW - 0.4,
      bx = -sg * (L / 2 - gw / 2) + sg * gw * 0.1,
      bz = (hz + 0.9 + D / 2) / 2 + 0.1,
      kr = clamp(Math.min(gw * 0.36, (D / 2 - hz) * 0.5), 1.2, 2.9);
    if (!g.lo) Q.phase(() => baum(g, F.sub(bx, 0.03, bz), R(36), 2.7 + kr * 0.25, kr, 'linde', Math.round(200 * kr * kr + 160)), 2)(g);
    else g.sphere(F.p(bx, 4, bz), kr, kr * 0.8, kr, hex(0x5a8540), 0, 7, 5);
    pl.kreis(bx, bz, 0.4);
    const tl = clamp(gw * 0.28, 1.3, 2.2),
      zahl = clamp(Math.floor((gw * (D / 2 - hz)) / 7.5), 1, 14);
    Q.phase(() => {
      for (let i = 0; i < zahl; i++) {
        const s = pl.such(hv, tl / 2 + 0.12, 0.88, B, 40);
        if (!s) continue;
        Q.tafel(g, F.sub(s[0], 0.05, s[1]), tl, hv);
        for (const e of [-1, 1]) (g.out.seats ??= []).push({ x: F.p(s[0] + e * tl * 0.2, 0, s[1] + e * 0.66)[0], y: O.y0 + 0.52, z: F.p(s[0] + e * tl * 0.2, 0, s[1] + e * 0.66)[2], a: F.r + (e > 0 ? Math.PI : 0), t: true });
      }
      // Lichterketten vom Haus zu Masten am Rand
      const mast = (x, z) => (klotz(g, F, x, 0, z, 0.13, 3.1, 0.13, st.tc), g.sphere(F.p(x, 3.15, z), 0.09, 0.09, 0.09, GOLD, 0, 6, 4), F.p(x, 3.0, z)),
        a = mast(-sg * (L / 2 - 0.2), D / 2 - 0.2),
        b = mast(sg * (L / 2 - SW - 0.45), D / 2 - 0.2);
      lichter(g, a, b, hv, clamp(Math.round(gw / 1.2), 2, 7));
      lichter(g, F.p(-sg * (HW / 2 - 0.3), 2.95, hz + 0.25), a, hv, clamp(Math.round((D / 2 - hz) / 1.2), 2, 6));
      lichter(g, F.p(sg * (HW / 2 - SW - 0.45), 2.95, hz + 0.25), b, hv, clamp(Math.round((D / 2 - hz) / 1.2), 2, 6));
    }, 2)(g);
    if (D / 2 - sz - SW / 2 > 1.3) faesser(sx, D / 2 - 0.65, Math.min(SW, 2.9), 0.9);
    Q.hofstufen(O, -sg * SW * 0.5, 1.6, R(51));
  }
  const rest = [
    [0.4, (f, r) => Q.fass(g, f, r, 1.05)],
    [0.42, (f, r) => { for (const [x, z] of [[-0.18, 0], [0.24, 0.1]]) { g.sphere(f.p(x, 0.28, z), 0.24, 0.3, 0.22, vary(r, hex(0xcdb98a), 0.1), 0, 7, 5); g.cyl(f, x, 0.52, z, 0.07, 0.12, 0.12, 6, hex(0xbfa878)); } }],
    [0.42, (f, r) => Q.liegefass(g, f, r, 1)],
    [0.5, (f, r) => { g.cyl(f, 0, 0, 0, 0.42, 0.46, 0.55, 12, vary(r, PAL.wood[2], 0.1), 0, false); for (const y of [0.1, 0.42]) g.cyl(f, 0, y, 0, 0.455, 0.46, 0.05, 12, IRON, 0, false); g.cyl(f, 0, 0.44, 0, 0.42, 0.42, 0.03, 12, hex(0xe8d8a8)); }],
    [0.36, (f, r) => Q.mini.crate(g, f, r)],
  ];
  Q.phase(() => Q.fuelle(O, pl, hv, Q.misch(rest, hv), clamp(Math.round((L * D) / 16), 2, form === 'garten' ? 8 : 26)), 2)(g);
  void bar;
  void TAU;
  g.out.top = O.y0 + top;
  return g;
}
