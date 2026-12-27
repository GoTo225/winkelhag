// Glockengießerei: hohe Halle mit Gießgrube und Kran, Glocke im Holzstuhl oder Tretradkran. Schmelzofen mit rundem Schlot
import * as Q from './gilde-teile.js';
const { hex, vary, lerp, clamp, TAU, mixc, P, B2, T, K, M, PAL, IRON, GOLD, DARK, BRONZE, wallMap, rectSides, stoneC, holz, stein, sims, Frame, klotz, bar } = Q;
export const GIESSER = { halle: 'Hohe Halle', stuhl: 'Glockenstuhl', kran: 'Tretradkran' };
const LEHM = hex(0xa87a52);
// Schmelzofen: runder Ziegelbau mit Kuppel und hohem Schlot, Mund nach +z
function schmelzofen(O, f, R, H, r) {
  const { g, st } = O,
    c = mixc(st.bc, hex(0x9a4a34), 0.3);
  const h1 = Math.max(1.7, R * 1.15),
    s = R * 0.36;
  if (!g.lo) P.stone(g, Q.roundMap(f, R + 0.14, R + 0.1, 0.6), TAU * R, -0.3, 0.6, [], st.sc, O.R(301), { row: 0.3, len: 0.6, seg: 0.8 });
  Q.ringe(g, f, Q.profil([[R, 0.5], [R, h1], [R * 0.85, h1 + R * 0.35], [R * 0.55, h1 + R * 0.62], [s, h1 + R * 0.75], [s * 0.96, H * 0.8], [s * 0.8, H]], 0.3), 0.44, c, r, { russ: 0.6 });
  for (const y of [0.95, h1 - 0.1]) g.cyl(f, 0, y, 0, R + 0.06, R + 0.06, 0.08, 20, IRON, 0, false);
  for (const y of [lerp(h1 + R, H, 0.35), lerp(h1 + R, H, 0.75)]) stein(g, () => g.cyl(f, 0, y, 0, s + 0.1, s + 0.08, 0.13, 12, st.lt));
  stein(g, () => g.cyl(f, 0, H - 0.05, 0, s * 0.8 + 0.06, s * 0.8 + 0.14, 0.22, 12, st.lt, 0, false));
  g.out.smoke.push(f.p(0, H + 0.25, 0), f.p(s * 0.3, H + 0.2, 0));
  Q.glutloch(g, wallMap(f, -1, R + 0.05, 1, R + 0.05, 0), 1, 0.7, Math.min(0.9, R * 0.85), 0.8, r, st.lt, { R: 6 });
  Q.flammen(g, f.p(0, H + 0.1, 0), s * 0.35, 0.3, 5, r, 0.24);
}
// Rinne voll flüssiger Bronze von a nach b
function rinne(g, a, b, st, r) {
  const d = Math.hypot(b[0] - a[0], b[2] - a[2]),
    n = Math.max(2, Math.round(d / 0.55)),
    w = Math.atan2(b[0] - a[0], b[2] - a[2]);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      f = new Frame(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), w);
    stein(g, () => { for (const s of [-1, 1]) g.box(f, s * 0.19, -0.12, 0, 0.14, 0.24, d / n - 0.02, stoneC(r, st.lt, 0.45)); });
    g.box(f, 0, -0.1, 0, 0.26, 0.13, d / n + 0.01, i % 2 ? hex(0xff8a20) : hex(0xffa838), K.fire);
  }
  const p = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.8, (a[2] + b[2]) / 2];
  g.out.lamps.push([p[0], p[2], 4.5, p[1]]);
}
// Gießgrube: gemauerter Rand, unten glimmt die Form
function grube(O, f, R, r) {
  const { g, st } = O,
    k = Math.max(9, Math.round(R * 9));
  g.cyl(f, 0, 0.02, 0, R, R, 0.03, 18, hex(0x2a1c14));
  g.cyl(f, 0, 0.1, 0, R * 0.62, R * 0.6, 0.02, 14, hex(0x7a2a0a), K.fire);
  g.cyl(f, 0, 0.17, 0, R * 0.36, R * 0.34, 0.02, 12, hex(0xff8a24), K.fire);
  stein(g, () => {
    for (let i = 0; i < k; i++) {
      const e = f.sub(0, 0, 0, (i / k) * TAU);
      g.box(e, 0, -0.1, R + 0.08, (TAU * R) / k + 0.02, 0.42 + r() * 0.04, 0.34, stoneC(r, st.lt, 0.5));
    }
  });
  Q.flammen(g, f.p(0, 0.2, 0), R * 0.35, 0.2, 7, r, 0.2);
  const p = f.p(0, 0.9, 0);
  g.out.lamps.push([p[0], p[2], 5, p[1]]);
}
// Glockenform aus Lehm mit Eisenbändern
function form(g, f, s, r) {
  const c = vary(r, LEHM, 0.1);
  Q.dreh(g, f, [[1.08, 0], [1.05, 0.3], [0.86, 0.9], [0.8, 1.5], [0.66, 1.8], [0.3, 1.95], [0.02, 1.97]].map(([a, b]) => [a * s, b * s]), g.lo ? 8 : 12, () => vary(r, c, 0.08));
  for (const [a, y] of [[1.08, 0.2], [0.9, 0.85], [0.83, 1.4]]) g.cyl(f, 0, y * s, 0, a * s + 0.02, a * s, 0.06, 12, IRON, 0, false);
}
// Fertige Glocke auf dem Boden, auf Hölzern
function stehglocke(g, f, s, r) {
  for (const x of [-0.6, 0.6]) klotz(g, f, x * s, 0, 0, 0.14, 0.12, 2 * s, PAL.wood[1]);
  Q.glocke(g, f.p(0, 0.12 + 1.9 * s, 0), s, r, { joch: 0, schwing: 0, drehung: f.r });
}
// Glocke am Seil, wird langsam gehoben und gesenkt. p Rolle, tief: Weg nach unten
function hebeglocke(O, p, tief, s, r) {
  const f = new Frame(p[0], p[1], p[2], O.F.r),
    hub = clamp(tief - 2.1 * s - 0.6, 0.2, 2.2),
    y = (t) => -(tief - 2.1 * s - 0.35) + hub * (0.5 - 0.5 * Math.cos(t * 0.16)),
    rr = O.R(310);
  if (O.ctx.pic) {
    O.g.tube(f.p(0, 0, 0), f.p(0, y(8), 0), 0.03, Q.HANF, 4);
    return Q.glocke(O.g, f.p(0, y(8), 0), s, r, { schwing: 0, drehung: f.r });
  }
  Q.teil(O, f, (w, e) => { for (const x of [-0.05, 0.05]) w.tube(e.p(x, -1, 0), e.p(x, 0, 0), 0.026, Q.HANF, 4); }, (me, t) => (me.scale.y = -y(t)));
  Q.teil(O, f, (w, e) => Q.glocke(w, e.p(0, 0, 0), s, rr, { schwing: 0 }), (me, t, dt, v) => {
    me.position.y = f.y + v.y + y(t);
    me.rotation.y = f.r + 0.12 * Math.sin(t * 0.37);
    me.rotation.z = 0.02 * Math.sin(t * 1.1);
  });
}
function giesserhaus(O, H, W, D, n, r, { torB = 1.4, nr = 280, quer = 0, zu } = {}) {
  const { g, st, R } = O,
    fach = st.mat === 'fach',
    hs = [2.75, ...Array(n - 1).fill(2.45)],
    B = Q.koerper(O, H, W, D, hs, [fach ? 'ziegel' : st.mat, ...Array(n - 1).fill(st.mat)], { nr, jet: fach ? 0.15 : 0, zu, fen: (i, s) => ({ n: s % 2 ? Q.achsen(D, 2.3) : i || s ? Q.achsen(W, 2.1) : 0 + (W > 4.6 ? Q.achsen(W, 2.1) : 0) }), extra: (i, s) => (i || s ? [] : [{ u: W / 2, v: 0.03, w: Math.min(torB, W - 0.7), h: 2.2, arch: true, tuer: 1, zu: 1 }]) });
  Q.tuer(O, B.S0[0], W / 2, Math.min(torB, W - 0.7), 2.2, r, { stufe: 0 });
  const RF = Q.dach(O, H, B, { p: clamp(6.5 / Math.max(5, quer ? W : D), 0.85, 1.35), quer, gable: R(8).p([3, 5, 2]), hip: R(8, 1).p([0, 0.5, 0]), winr: 0 });
  Q.phase(() => {
    // Glocke als Zunftzeichen
    const m = Q.vor(B.S0[0], fach && n > 1 ? 0.15 : 0),
      u = clamp(W / 2 + torB / 2 + 0.55, 0.3, W - 0.3);
    g.tube(m.at(u, 3.35, 0), m.at(u, 3.35, 0.95), 0.03, IRON, 4);
    Q.glocke(g, m.at(u, 3.32, 0.75), 0.24, r, { joch: 0, c: GOLD, schwing: 1.4 });
  }, 2)(g);
  return { B, RF };
}
export function giesser(it, ctx) {
  const O = Q.beginn(it, ctx, 745, { roofs: ['ziegel', 'ziegel', 'schiefer', 'schindel'], mats: ['ziegel', 'stein', 'fach', 'ziegel', 'putz'] }),
    { g, R, L, D, F, st, q } = O,
    n = clamp(it.h || 2, 1, 4),
    r = R(3),
    hv = R(50),
    sg = q.p([-1, 1]),
    form_ = it.bo || Q.reihum(it, ['halle', 'stuhl', 'kran']),
    fest = st.mat === 'fach' ? 'ziegel' : st.mat,
    pl = Q.plaetze(L, D);
  let top = 7;
  Q.grund(O, form_ === 'halle' ? 'stein' : 'dunkel');
  Q.hausplatz(it, F, L, D);
  if (form_ === 'halle') {
    // Hohes Mittelschiff mit Obergaden, seitlich niedrige Schiffe. Vorn ein großer Bogen
    const vorn = clamp(D * 0.17, 0.7, 3),
      BD = Math.min(D - vorn, 15),
      BL = Math.min(L, 15),
      MW = clamp(BL * 0.56, 3.6, 8),
      SW = (BL - MW) / 2,
      hh = 4.3 + n * 0.75 + MW * 0.1,
      H = F.sub(0, 0, -D / 2 + BD / 2 + 0.05),
      bw = Math.min(MW - 1, 4.6),
      bh = Math.min(hh - 0.9, bw * 0.5 + 2.7),
      A = P.mkArch(bw, bw * 0.12);
    pl.eck(-BL / 2, BL / 2, -D / 2, -D / 2 + BD + 0.4);
    const B = Q.koerper(O, H, MW, BD, [hh], [fest], {
      nr: 270,
      gesims: 1,
      fen: (i, s, m) => (s === 0 ? { n: 0 } : s === 2 ? { n: 2, h: 2, v: 1.2 } : { n: Q.achsen(m.L, 2), v: hh - 1.65, h: 1.05, w: 0.75 }),
      extra: (i, s, m) => (s ? [] : [{ u: m.L / 2, v: 0.03, w: bw, h: bh, arch: true }]),
    });
    const m = B.S0[0],
      sp = 0.03 + bh - P.mkArch(bw).rise;
    P.mkArch(bw).ring(g, m, MW / 2, sp, 0.3, -0.28, 0.16, () => stoneC(r, st.lt, 0.5));
    void A;
    for (const e of [-1, 1]) {
      P.quoins(g, m, MW / 2 + (e * bw) / 2, e, 0.03, sp, st.lt, r, { o0: -0.28, o1: 0.14, w: [0.26, 0.42], over: 0.02 });
      P.lantern(g, m, MW / 2 + e * (bw / 2 + 0.34), 2.1, r);
    }
    // Innenraum
    const inn = mixc(st.pc, DARK, 0.5);
    for (const [s, w] of [[2, MW], [1, BD], [3, BD]]) {
      const k = rectSides(H, MW / 2 - 0.3, BD / 2 - 0.3, 0)[s];
      void w;
      g.quad(k.at(0, 0, 0), k.at(k.L, 0, 0), k.at(k.L, hh, 0), k.at(0, hh, 0), inn, 0, H.p(0, 90, 0));
      g.quad(k.at(k.L, 0, -0.02), k.at(0, 0, -0.02), k.at(0, hh, -0.02), k.at(k.L, hh, -0.02), inn);
    }
    const rm = wallMap(H, -MW / 2 + 0.4, -BD / 2 + 0.36, MW / 2 - 0.4, -BD / 2 + 0.36, 0);
    Q.schein(g, rm, rm.L * 0.1, rm.L * 0.9, 1.2, hh * 0.75, 0, hex(0xd88a48));
    const GR = clamp(MW * 0.22, 0.65, 1.5),
      gz = BD / 2 - GR - 0.75,
      s = GR * 0.72;
    grube(O, H.sub(0, 0.06, gz), GR, r);
    // Laufkran mit Katze
    holz(g, () => {
      for (const e of [-0.45, 0.45]) klotz(g, H, 0, bh + 0.05, gz + e, MW - 0.4, 0.3, 0.2, vary(r, st.tc, 0.1));
      klotz(g, H, 0, bh + 0.35, gz, 0.7, 0.2, 1.3, vary(r, st.wc, 0.1));
      for (const e of [-1, 1]) bar(g, H.p(e * (MW / 2 - 0.4), bh - 1, gz), H.p(e * (MW / 2 - 1.3), bh + 0.05, gz), 0.18, st.tc);
    });
    hebeglocke(O, H.p(0, bh + 0.15, gz), bh + 0.05, s, r);
    // Ofen hinten im Schiff, die Rinne führt zur Grube
    const oz = -BD / 2 + 1.5;
    if (BD > 6 && !g.lo) {
      const of = H.sub(-sg * MW * 0.22, 0.06, oz);
      Q.ringe(g, of, Q.profil([[0.95, 0], [0.95, 1.6], [0.6, 2.2], [0.4, 2.4]], 0.3), 0.44, st.bc, r);
      Q.glutloch(g, wallMap(of, -1, 1, 1, 1, 0), 1, 0.7, 0.8, 0.8, r, st.lt, { R: 6 });
      rinne(g, of.p(0.2, 0.5, 1.2), H.p(-sg * GR * 0.6, 0.42, gz - GR * 0.9), st, r);
    }
    if (BD > 5) Q.phase(() => Q.person(g, H.sub(sg * (GR + 0.6), 0.06, gz + 0.2, -sg * 1.3), hv, { re: [0.15, 1.35, 0.35], li: [-0.15, 1.2, 0.3] }), 2)(g);
    // Dach mit Rauchlaterne
    const RF = Q.dach(O, H, B, { p: clamp(6.6 / MW, 0.85, 1.35), quer: 1, gable: R(8).p([3, 5, 2]), winr: 0 });
    top = RF.ridge + 0.8;
    const V = wallMap(H, -MW / 2, BD / 2, MW / 2, BD / 2, 0);
    Q.phase(() => T.relief(g, Q.vor(V, 0.12), MW / 2, hh + MW * 0.17, clamp(MW * 0.11, 0.36, 0.7), R(9).p(['krone', 'stern', 'waage']), st, R(34)), 1)(g);
    if (hh - bh > 1.6) sims(g, m, bh + 0.75, 0, MW, 0.16, st.lt, r);
    // Seitenschiffe
    for (const e of SW > 0.8 ? [-1, 1] : []) {
      const S = H.sub(e * (MW / 2 + SW / 2), 0, -BD * 0.04),
        sh = 2.55,
        sd = BD * 0.92,
        offen = SW > 1.5;
      Q.koerper(O, S, SW, sd, [sh], [fest], { nr: 290 + e, weg: [e > 0 ? 3 : 1], fen: (i, k) => (k === (e > 0 ? 3 : 1) ? { n: 0 } : { n: Q.achsen(k % 2 ? sd : SW, 2.1), w: 0.65 }), extra: (i, k, w) => (k || !offen ? [] : [{ u: w.L / 2, v: 0.03, w: Math.min(1.1, SW - 0.7), h: 2.05, arch: true, tuer: 1, zu: 1 }]) });
      if (offen) phaseTuer(O, S, SW, sd, r);
      const w = e > 0 ? wallMap(H, MW / 2, sd / 2 - BD * 0.04, MW / 2, -sd / 2 - BD * 0.04, 0) : wallMap(H, -MW / 2, -sd / 2 - BD * 0.04, -MW / 2, sd / 2 - BD * 0.04, 0);
      const y1 = Math.min(hh - 1.8, sh + SW * 0.75);
      T.schleppdach(g, w, -0.25, w.L + 0.25, y1, sh - 0.12, SW + 0.4, st, R(36, e + 1));
    }
    // Schlot hinter dem Ofen
    const cx = -sg * (MW / 2 + Math.min(SW / 2, 1)),
      cz = -D / 2 + 1.1;
    if (SW > 0.8) {
      Q.ringe(g, F.sub(cx, 0, cz), Q.profil([[0.62, 1.6], [0.5, top * 0.75], [0.42, top + 0.7]], 0.34), 0.42, st.bc, r, { russ: 0.6 });
      stein(g, () => g.cyl(F, cx, top + 0.66, cz, 0.46, 0.54, 0.2, 12, st.lt, 0, false));
      g.out.smoke.push(F.p(cx, top + 0.95, cz));
      top += 1;
    } else g.out.smoke.push(H.p(0, RF.ridge + 0.2, -BD * 0.2));
    Q.hofstufen(O, 0, 2.2, R(51));
  } else if (form_ === 'stuhl') {
    // Riesige Glocke im offenen Stuhl vorn, dahinter Haus und Ofen
    const HD = clamp(D * 0.36, 2.6, 7),
      OR = clamp(Math.min(L * 0.15, HD * 0.38), 0.8, 1.5),
      HW = Math.min(L - 2 * OR - 0.6, 12),
      hx = -sg * (L - HW) / 2 + sg * 0.05,
      ox = hx + sg * (HW / 2 + OR + 0.25),
      { RF } = giesserhaus(O, F.sub(hx, 0, -D / 2 + HD / 2 + 0.05), HW, HD, n, r, {}),
      hz = -D / 2 + HD;
    top = RF.ridge + 1.6;
    pl.eck(hx - HW / 2, hx + HW / 2, -D / 2, hz + 0.9);
    const of = F.sub(ox, 0.05, hz - OR - 0.1);
    schmelzofen(O, of, OR, top, r);
    pl.eck(ox - OR - 0.2, ox + OR + 0.2, -D / 2, hz + 1.1);
    // Stuhl
    const tief = D / 2 - hz - 1.1,
      SB = clamp(Math.min(L * 0.62, tief * 1.15), 2.2, 6.2),
      s = SB * 0.27,
      sh = 2.2 * s + 1.0,
      sx = clamp(-sg * (L * 0.12), -(L - SB) / 2 + 0.3, (L - SB) / 2 - 0.3),
      sz = hz + 1.05 + Math.min(tief, SB * 0.8) / 2,
      S = F.sub(sx, 0.05, sz),
      sd = Math.min(tief - 0.2, SB * 0.62),
      c = () => vary(r, st.tc, 0.12);
    pl.eck(sx - SB / 2 - 0.3, sx + SB / 2 + 0.3, sz - sd / 2 - 0.3, sz + sd / 2 + 0.3);
    stein(g, () => { for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(S, x * SB * 0.46, -0.1, z * sd * 0.46, 0.62, 0.42, 0.62, stoneC(r, st.lt, 0.5)); });
    holz(g, () => {
      for (const x of [-1, 1]) {
        for (const z of [-1, 1]) {
          bar(g, S.p(x * SB * 0.46, 0.3, z * sd * 0.46), S.p(x * SB * 0.4, sh, z * sd * 0.3), 0.27, c());
          bar(g, S.p(x * SB * 0.44, sh * 0.42, z * sd * 0.43), S.p(x * SB * 0.4, sh * 0.95, -z * sd * 0.1), 0.15, c());
          bar(g, S.p(x * SB * 0.41, sh - 0.9 * s, z * sd * 0.33), S.p(x * SB * 0.2, sh, z * sd * 0.3), 0.17, c());
        }
        bar(g, S.p(x * SB * 0.44, sh * 0.4, -sd * 0.42), S.p(x * SB * 0.44, sh * 0.4, sd * 0.42), 0.18, c());
        bar(g, S.p(x * SB * 0.4, sh, -sd * 0.42), S.p(x * SB * 0.4, sh, sd * 0.42), 0.26, c());
      }
      for (const z of [-0.3, 0.3]) klotz(g, S, 0, sh + 0.1, z * sd, SB * 1.02, 0.26, 0.24, c());
      klotz(g, S, 0, sh - 0.02, 0, SB * 0.86, 0.32, 0.36, c());
    });
    Q.glocke(g, S.p(0, sh, 0), s, r, { schwing: 0.55 });
    // Kleines Dach darüber
    const RS = T.satteldach(g, S, { L: SB * 0.98, D: sd * 0.5, y: sh + 0.36, p: 0.95, ov: 0.45, ox: 0.35, kind: st.rk, col: st.rc, mat: 'holz', pc: st.wc, tc: st.tc, seed: it.seed + 5, winr: 0 });
    top = Math.max(top, RS.ridge + 0.5);
    const lp = S.p(0, 1.6, sd / 2 + 0.4);
    g.out.lamps.push([lp[0], lp[2], 5, lp[1]]);
    if (!g.lo) for (const x of [-1, 1]) P.lantern(g, wallMap(S, -SB / 2, sd * 0.43, SB / 2, sd * 0.43, 0), SB / 2 + x * SB * 0.44, 1.7, r);
    // Glöckner am Seil
    const e = S.sub(sg * SB * 0.4, 0, sd * 0.5 + 0.35, -sg * Math.PI * 0.5);
    if (!g.lo) {
      Q.phase(() => Q.person(g, e, hv, { re: [0.06, 1.6, 0.3], li: [-0.04, 1.35, 0.3] }), 2)(g);
      g.tube(e.p(0, 1.0, 0.32), S.p(sg * SB * 0.12, sh - 0.1, 0.1), 0.02, Q.HANF, 4);
    }
    // Grube mit Rinne am Ofen, wenn Platz ist
    const GR = clamp(Math.min(L * 0.11, 1.1), 0.55, 1.1),
      gx = clamp(ox, -L / 2 + GR + 0.4, L / 2 - GR - 0.4),
      gz = hz + 1.2 + GR;
    if (pl.frei(gx, gz, GR + 0.2)) {
      grube(O, F.sub(gx, 0.05, gz), GR, r);
      rinne(g, of.p(0, 0.55, OR + 0.45), F.p(gx, 0.4, gz - GR * 0.95), st, r);
      pl.kreis(gx, gz, GR + 0.4);
    }
    Q.hofstufen(O, clamp(sx, -L / 2 + 1, L / 2 - 1), 1.8, R(51));
  } else {
    // Hof mit Grube, darüber ein Drehkran mit Tretrad. Haus schmal an der Seite
    const HW = clamp(L * 0.36, 2.3, 5.5),
      HD = Math.min(D - 0.9, 10),
      hx = -sg * (L / 2 - HW / 2 - 0.05),
      { RF } = giesserhaus(O, F.sub(hx, 0, -D / 2 + HD / 2 + 0.05), HW, HD, n, r, { quer: HW < HD, torB: 1.2 }),
      x0 = Math.min(hx + sg * (HW / 2), 99),
      hofB = L - HW - 0.1,
      cx = x0 + (sg * hofB) / 2,
      OR = clamp(Math.min(hofB * 0.27, D * 0.17), 0.8, 1.9),
      GR = clamp(Math.min(hofB * 0.23, D * 0.14), 0.6, 1.5),
      gz = D / 2 - GR - clamp(D * 0.08, 0.45, 1.6),
      ofx = x0 + sg * (OR + 0.35),
      of = F.sub(ofx, 0.05, -D / 2 + OR + 0.3);
    pl.eck(hx - HW / 2, hx + HW / 2, -D / 2, -D / 2 + HD + 0.8);
    schmelzofen(O, of, OR, RF.ridge + 1.5, r);
    pl.kreis(ofx, -D / 2 + OR + 0.3, OR + 0.4);
    grube(O, F.sub(cx, 0.05, gz), GR, r);
    pl.kreis(cx, gz, GR + 0.35);
    rinne(g, of.p(0, 0.6, OR + 0.45), F.p(lerp(ofx, cx, 0.8), 0.42, gz - GR * 0.9), st, r);
    pl.eck(Math.min(ofx, cx) - 0.3, Math.max(ofx, cx) + 0.3, -D / 2, gz);
    // Kran: Mast mit Ausleger über der Grube, Tretrad an der Seite
    const mz = clamp(gz - GR - 1.35, -D / 2 + 1.2, 99),
      mx = clamp(cx + sg * Math.min(hofB * 0.3, 2.6), -L / 2 + 0.9, L / 2 - 0.9),
      kh = 4.1 + n * 0.45 + GR,
      C = F.sub(mx, 0.05, mz),
      wa = Math.atan2(cx - mx, gz - mz),
      al = Math.hypot(cx - mx, gz - mz),
      J = C.sub(0, 0, 0, wa),
      WR = clamp(hofB * 0.17, 0.75, 1.35),
      c = () => vary(r, st.tc, 0.12);
    stein(g, () => g.cyl(C, 0, -0.1, 0, 0.72, 0.6, 0.42, 10, stoneC(r, st.lt, 0.4)));
    holz(g, () => {
      klotz(g, J, 0, 0.3, 0, 0.36, kh, 0.36, c());
      for (const e of [0.8, 2.4, 3.95, 5.5]) bar(g, C.p(Math.sin(e) * 1.05, 0, Math.cos(e) * 1.05), C.p(Math.sin(e) * 0.12, 1.9, Math.cos(e) * 0.12), 0.16, c());
      bar(g, J.p(0, kh - 0.9, -1.0), J.p(0, kh + 0.7, al + 0.35), 0.26, c(), 0.3);
      bar(g, J.p(0, kh * 0.52, 0.1), J.p(0, kh + 0.25, al * 0.62), 0.2, c());
      bar(g, J.p(0, kh - 0.85, -0.95), J.p(0, kh * 0.6, -0.1), 0.16, c());
      // Schindeldach über dem Mast
    });
    Q.schirm(O, J.sub(0, 0, 0), 6, 0.95, kh + 0.15, 0.03, kh + 1.0, R(37), { kind: 'schindel', col: PAL.schindel[1] });
    g.cyl({ p: (x, y, z) => J.p(y, kh + 0.55 + z, al + x) }, 0, -0.1, 0, 0.17, 0.17, 0.2, 9, IRON);
    const s = GR * 0.8;
    hebeglocke(O, J.p(0, kh + 0.4, al), kh + 0.1, s, r);
    g.tube(J.p(0, kh + 0.65, al - 0.15), J.p(0, kh - 0.4, -0.5), 0.028, Q.HANF, 4);
    // Tretrad
    const wf = J.sub(0, WR + 0.18, -1.05 - 0.0);
    g.tube(J.p(0, kh - 0.4, -0.5), wf.p(0, 0.15, 0), 0.028, Q.HANF, 4);
    holz(g, () => { for (const x of [-0.55, 0.55]) for (const e of [-1, 1]) bar(g, wf.p(x, -WR - 0.15, e * WR * 0.6), wf.p(x, 0.12, 0), 0.13, c()); });
    Q.teil(O, wf, (w, e) => {
      w.mk = M.wood;
      const k = g.lo ? 10 : 16,
        p = (a, R2, x) => e.p(x, Math.cos(a) * R2, Math.sin(a) * R2);
      for (let i = 0; i < k; i++) {
        const [a, b] = [(i / k) * TAU, ((i + 1) / k) * TAU];
        for (const x of [-0.42, 0.34]) w.hex8([p(a, WR - 0.13, x), p(b, WR - 0.13, x), p(b, WR - 0.13, x + 0.08), p(a, WR - 0.13, x + 0.08), p(a, WR, x), p(b, WR, x), p(b, WR, x + 0.08), p(a, WR, x + 0.08)], vary(r, PAL.wood[1], 0.12));
        w.hex8([p(a + 0.03, WR - 0.16, -0.38), p(b - 0.03, WR - 0.16, -0.38), p(b - 0.03, WR - 0.16, 0.38), p(a + 0.03, WR - 0.16, 0.38), p(a + 0.03, WR - 0.12, -0.38), p(b - 0.03, WR - 0.12, -0.38), p(b - 0.03, WR - 0.12, 0.38), p(a + 0.03, WR - 0.12, 0.38)], vary(r, PAL.wood[2], 0.12));
      }
      for (const x of [-0.38, 0.38]) for (let i = 0; i < 3; i++) w.tube(p((i / 6) * TAU, WR - 0.1, x), p((i / 6) * TAU + Math.PI, WR - 0.1, x), 0.035, PAL.wood[2], 4);
      w.mk = 0;
      w.tube(e.p(-0.65, 0, 0), e.p(0.65, 0, 0), 0.06, IRON, 6);
    }, (me, t) => {
      me.rotation.order = 'YXZ';
      me.rotation.x = 2.4 * Math.sin(t * 0.16);
    });
    pl.kreis(mx, mz, 1.3);
    top = Math.max(RF.ridge + 2, kh + 1.4);
    Q.phase(() => Q.person(g, F.sub(cx - sg * (GR + 0.5), 0.05, gz + 0.1, sg * 1.4), hv, { re: [0.2, 1.4, 0.35], li: [-0.15, 1.1, 0.35] }), 2)(g);
    Q.hofstufen(O, clamp(cx, -L / 2 + 1, L / 2 - 1), 1.8, R(51));
  }
  // Ware und Zeug
  Q.phase(() => {
    const k = Q.misch([
      [0.7, (f, r) => form(g, f, 0.52, r)],
      [0.62, (f, r) => stehglocke(g, f, 0.44, r)],
      [0.5, (f, r) => stehglocke(g, f, 0.32, r)],
      [0.55, (f, r) => { for (let i = 0; i < 9; i++) klotz(g, f, ((i % 3) - 1) * 0.32, Math.floor(i / 3) * 0.13, 0, 0.27, 0.12, 0.8 - Math.floor(i / 3) * 0.05, vary(r, r.is(0.6) ? hex(0xb4633a) : hex(0xb8bcc0), 0.12)); }],
      [0.55, (f, r) => { g.cyl(f, 0, 0, 0, 0.52, 0.08, 0.4, 9, hex(0x2c2826)); for (let i = 0; i < 6; i++) g.sphere(f.p(r.r(-0.35, 0.35), 0.15, r.r(-0.35, 0.35)), 0.1, 0.09, 0.1, hex(0x211e1d), 0, 5, 3); }],
      [0.36, (f, r) => { g.cyl(f, 0, 0, 0, 0.3, 0.33, 0.45, 10, PAL.wood[1], 0, false); g.cyl(f, 0, 0.36, 0, 0.3, 0.3, 0.03, 10, LEHM); g.tube(f.p(0, 0.3, 0), f.p(0.25, 0.95, 0.1), 0.022, PAL.wood[2], 4); }],
      [0.5, (f, r) => stehglocke(g, f, 0.26, r)],
    ], hv);
    Q.fuelle(O, pl, hv, k, clamp(Math.round((L * D) / 13), 3, 24));
  }, 2)(g);
  void B2; void BRONZE;
  g.out.top = O.y0 + top;
  return g;
}
function phaseTuer(O, S, W, D, r) {
  Q.tuer(O, wallMap(S, -W / 2, D / 2, W / 2, D / 2, 0), W / 2, Math.min(1.1, W - 0.7), 2.05, r, { stufe: 0 });
}
