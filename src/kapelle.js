// Stille Orte: Kapelle, Rundkapelle, Stabkirche, Friedhof, Steinkreis, Einsiedelei, Baumhaus, Hexenhaus.
// Hier stehen die Anmeldung und die beiden Kapellen, das andere in stabkirche.js, friedhof.js und waldhaus.js
import { G, rectSides, roundMap, phase } from './geo.js';
import { FOOT } from './util.js';
import { mini } from './props.js';
import { fenster, loch, rose, glas, fiale, GLAS } from './church.js';
import { bell, toPath, at } from './build2.js';
import * as B from './kapelle-teile.js';
import { stabkirche } from './stabkirche.js';
import { friedhof, steinkreis, friedhofWege } from './friedhof.js';
import { einsiedelei, baumhaus, hexenhaus } from './waldhaus.js';
const { P, PAL, IRON, GOLD, M, K, Frame, rng, lerp, clamp, hyp, TAU, vary, mixc, hex, wallMap, boxMap } = B;
Object.assign(FOOT, { kapelle: 1, rundkap: 1, stabkirche: 1, einsiedel: 1, baumhaus: 1, hexenhaus: 1 });
const PALS = Object.keys(GLAS);
// Buntglas einer Kapelle: Farben, Bilder, Bogenform
const fensterlook = (it, R) => {
  const pal = it.gl ? PALS.indexOf(it.gl) : -1,
    p0 = R(42).i(5);
  return { farbe: (i) => (pal < 0 ? [p0, (p0 + 1) % 5, (p0 + 3) % 5][Math.abs(i) % 3] : pal), mot: R(43).p([0, 2, 1, 4]), e: R(44).p([0, 0.42, 0.42]) };
};
// ---------- Glockengiebel: Mauer mit Bogen und Glocke auf dem Giebel ----------
const glockengiebel = phase(function (g, f, x, y, w, st, r, zwei) {
  const h = w * (zwei ? 1.15 : 1.5),
    m = wallMap(f, x, -w / 2, x, w / 2, y),
    n = zwei ? 2 : 1,
    bw = zwei ? w * 0.27 : w * 0.46,
    op = Array.from({ length: n }, (_, i) => loch(w * (zwei ? (i ? 0.73 : 0.27) : 0.5), 0.62, bw, h - 0.95, 0));
  P.masonry(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.2) }, w, 0, h, st.sc, r, { op, t: 0.4, both: true, row: 0.27, len: 0.46, rough: 0.5 });
  for (const o of op) {
    o.A.ring(g, m, o.u, o.v + o.s, 0.12, -0.25, 0.27, () => P.stoneC(r, st.lt, 0.5));
    bell(g, m.at(o.u, o.v + o.s + bw * 0.2, 0), bw * 1.15);
  }
  // kleines Dach darüber
  const pt = g.part;
  P.gableRoof(g, f.sub(x, 0, 0), { L: 0.5, D: w / 2, y: y + h, p: 0.95, ov: 0.13, ox: 0.1, kind: st.rk === 'stroh' ? 'schindel' : st.rk, col: st.rk === 'stroh' ? PAL.schindel[1] : st.rc, mat: 'stein', pc: st.sc, tc: st.tc, seed: 5, winr: 0, wob: 0.02 });
  g.part = pt;
  B.kreuz(g, f, x, y + h + w * 0.5 + 0.12, 0, 1, IRON);
  return y + h + w * 0.5 + 0.8;
}, 2);
// Freistehender Glockenstuhl
function glockenstuhl(g, f, st, r) {
  const mk = g.mk;
  g.mk = M.wood;
  for (const x of [-0.6, 0.6]) {
    g.box(f, x, -0.3, 0, 0.17, 2.75, 0.17, vary(r, st.tc, 0.1));
    for (const z of [-1, 1]) g.tube(f.p(x, 0, z * 0.62), f.p(x, 1.25, z * 0.05), 0.055, vary(r, st.tc, 0.1), 5);
    g.box(f, x, -0.1, 0, 0.13, 0.13, 1.35, vary(r, st.tc, 0.1));
  }
  g.box(f, 0, 2.18, 0, 1.6, 0.14, 0.14, vary(r, st.tc, 0.1));
  for (const x of [-1, 1]) g.tube(f.p(x * 0.55, 1.75, 0), f.p(x * 0.2, 2.2, 0), 0.04, st.tc, 4);
  g.mk = mk;
  bell(g, f.p(0, 2.2, 0), 1);
  P.gableRoof(g, f, { L: 1.4, D: 0.5, y: 2.42, p: 1, ov: 0.2, ox: 0.18, kind: 'schindel', col: PAL.schindel[r.i(5)], tc: st.tc, pc: st.wc, seed: r.i(1e5), gw: false });
}
// Rückwand und Altar, sichtbar hinter dem Gitter einer Wegkapelle
function altar(g, f, w, st, r) {
  const b = mixc(st.pt, PAL.plaster[3], 0.35);
  g.quad(f.p(-w / 2, 0, -0.02), f.p(w / 2, 0, -0.02), f.p(w / 2, 2.2, -0.02), f.p(-w / 2, 2.2, -0.02), b, 0);
  for (let i = 0; i < 9; i++) g.leaf(f.p(r.r(-0.45, 0.45) * w, r.r(1.35, 2.05), 0.02), 0.09, [0, 0, 1], GOLD, K.solid);
  g.box(f, 0, 0, 0.3, Math.min(1.3, w * 0.75), 0.86, 0.5, vary(r, st.lt, 0.06));
  g.box(f, 0, 0.86, 0.3, Math.min(1.45, w * 0.85), 0.07, 0.6, vary(r, st.lt, 0.06));
  g.box(f, 0, 0.93, 0.3, 0.42, 0.012, 0.62, hex(0xf3ecda));
  B.kreuz(g, f, 0, 0.94, 0.2, 1);
  for (const x of [-0.42, -0.26, 0.26, 0.42]) if (Math.abs(x) < w * 0.36) B.kerze(g, f.p(x, 0.94, 0.35 + r.r(-0.08, 0.08)), r.r(0.12, 0.26), r);
  const p = f.p(0, 0, 0.8);
  g.out.lamps.push([p[0], p[2], 2.6, p[1] + 1]);
}
export const KAPELLE = { saal: 'Saal', apsis: 'Rund', vorhalle: 'Vorhalle', winkel: 'Anbau', weg: 'Am Weg' },
  GLOCKE = { reiter: 'Dachreiter', giebel: 'Am Giebel', stuhl: 'Daneben', ohne: 'Keine' };
export function kapelle(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 21, ...a),
    q = R(1),
    near = toPath(it, ctx),
    A = B.richte(it, ctx, near ? near.s : it.w >= it.d ? 1 : 0),
    { f, L, D, giebel } = A,
    mat = it.mat || R(2).p(['feld', 'putz', 'fach', 'putz', 'feld', 'stein', 'ziegel']),
    st = B.aussehen(it, R, mat === 'fach' ? ['ziegel', 'schindel', 'stroh', 'ziegel'] : ['ziegel', 'schiefer', 'schindel', 'schiefer']),
    { farbe, mot, e } = fensterlook(it, R),
    H = 1.75 + (it.h || 2) * 0.42 + D * 0.06,
    lo = ctx.ymin - ctx.y0 - 0.5,
    lt = st.lt,
    steinig = mat !== 'fach' && mat !== 'putz';
  g.fm = { rs: R(3).i(3), rp: 0, sd: it.seed };
  let bo = it.bo || R(4).p(L < 4.3 || D < 2.9 ? ['weg', 'saal', 'weg'] : D < 3.8 ? ['saal', 'apsis', 'vorhalle', 'apsis'] : ['winkel', 'apsis', 'vorhalle', 'apsis', 'winkel']);
  if (!giebel && (bo === 'weg' || bo === 'vorhalle')) bo = L > 4.3 ? 'apsis' : 'saal';
  const vo = bo === 'vorhalle' ? clamp(L * 0.24, 0.9, 1.9) : bo === 'weg' ? 0.12 : 0.06,
    an = bo === 'winkel' ? clamp(D * 0.3, 1.1, 1.8) : 0,
    dn = D - an,
    ar = bo === 'apsis' ? dn * 0.38 : 0,
    nl = L - vo - ar * 0.98,
    sg = giebel && R(5).is(0.5) ? -1 : 1, // Anbau hinten oder an einer Seite
    nf = f.sub((vo - ar * 0.98) / 2, 0, (an / 2) * sg),
    S = rectSides(nf, nl / 2, dn / 2, 0),
    p = q.r(1.15, 1.6),
    gb = steinig ? R(6).p([0, 0, 1, 0]) : R(6).p([0, 5, 3]),
    gk = it.gk || R(7).p(L < 3.6 ? ['reiter', 'giebel', 'ohne'] : steinig ? ['reiter', 'giebel', 'giebel', 'reiter', 'stuhl'] : ['reiter', 'reiter', 'reiter', 'stuhl']),
    door = giebel ? 3 : 0,
    du = giebel ? dn / 2 : nl * (nl > 4 ? 0.3 : 0.5),
    dw = clamp(dn * 0.3, 0.92, 1.25),
    dh = Math.min(H - 0.12, 2.15);
  B.sockel(g, S, st.sc, R(8), lo);
  // ---------- Wände und Fenster ----------
  const form = R(9).p(['mass', 'spitz', 'spitz', 'rund']),
    offen = bo === 'weg' && loch(dn / 2, 0.12, clamp(dn * 0.56, 1.1, 2.4), Math.min(H - 0.2, 2.5), e);
  const al = clamp(nl * q.r(0.45, 0.62), 1.8, nl - 0.3), // der Anbau: Länge und Anfang
    au = R(26).is(0.5) ? 0.12 : nl - al - 0.12;
  S.forEach((m, s) => {
    const n = Math.max(1, Math.round((m.L - 0.3) / (m.L < 3 ? 2.6 : 2.05))),
      bw = m.L / n,
      seite = s % 2 === 0,
      us = [...Array(n)].map((_, i) => (i + 0.5) * bw).filter((u) => seite && !(s === door && Math.abs(u - du) < dw / 2 + 0.75) && !(an && s === (sg > 0 ? 2 : 0) && u > au - 0.5 && u < au + al + 0.5) && !ctx.hit(...m.at(u, 1.6, 0.7))),
      op = [];
    if (s === door && offen) op.push(offen);
    const w = clamp(bw * 0.4, 0.45, 0.85),
      h = clamp(H - 1.35, 0.7, 2.4);
    if (mat !== 'fach') for (const u of us) op.push(loch(u, 0.95, w, h, form === 'rund' ? 0 : e));
    B.wand(g, m, 0, H, op, st, mat, R(10, s));
    if (mat === 'fach') {
      P.timber(g, m, m.L, H, [...Array(n)].map((_, i) => ({ w: bw, u: (i + 0.5) * bw, blank: !us.includes((i + 0.5) * bw), sill: 0.92 })), st.tc, R(11, s), R(12).i(4), s === door && !offen ? { u: du, w: dw + 0.3, h: dh } : null);
      us.forEach((u, i) => P.win(g, m, u, 1, clamp(bw * 0.4, 0.5, 0.9), clamp(H - 1.5, 0.6, 1.5), R(13, s, i), { frame: st.tc, lead: glas(0.7, farbe(i + s), mot), lit: 0.3, box: R(14, s, i).is(0.3) }));
    } else
      op.forEach((k, i) => {
        if (k !== offen) fenster(g, m, k, R(13, s, i), { fr: lt, form, pal: farbe(i + s), mot, n: w > 0.7 && form === 'mass' ? 2 : 1 });
      });
    if (mat === 'putz' || mat === 'ziegel') for (const u of [0, m.L]) P.quoins(g, m, u, u ? -1 : 1, 0.26, H - (an && s === (sg > 0 ? 2 : 0) ? 0.55 : 0.1), lt, R(15, s, u ? 1 : 0), { o1: 0.12, w: [0.24, 0.4], h: 0.38 });
    // Strebepfeiler an größeren Steinkapellen
    if (seite && steinig && L > 5.6 && R(16).is(0.7)) for (let i = 0; i <= n; i++) {
      const u = clamp(i * bw, 0.22, m.L - 0.22);
      if (!(an && s === (sg > 0 ? 2 : 0)) && !(s === door && Math.abs(u - du) < 1) && !ctx.hit(...m.at(u, 1, 0.6))) P.pier(g, m, u, 0.4, H * 0.86, lt, R(17, s, i), 0.42, lo);
    }
    g.hx(m, -0.06, m.L + 0.06, H - 0.14, H - 0.02, -0.05, 0.14, steinig || mat === 'putz' ? lt : st.tc);
  });
  const RF = P.gableRoof(g, nf, {
    L: nl, D: dn / 2, y: H, p, ov: 0.36, ox: gb === 1 ? 0.04 : 0.3, kind: st.rk, col: st.rc, gable: gb, hip: gb || !giebel || gk === 'giebel' ? 0 : R(18).p([0, 0, 0.5]),
    mat: mat === 'fach' ? 'fach' : mat === 'putz' ? 'putz' : 'stein', pc: steinig ? st.sc : st.pc, tc: st.tc, style: R(12).i(4),
    X: { st: { feld: 2, stein: 1, ziegel: 3 }[mat] ?? 0, bc: st.bc, sc: st.sc, jk: 0, band: 1 + R(19).i(5) }, seed: it.seed, winr: 0,
  });
  // Rosen in den Giebeln
  const y1 = RF.ridge - H;
  for (const s of [1, 3]) {
    const rr = clamp(dn * 0.1, 0.24, 0.5);
    if (s === 1 && ar) continue;
    if (y1 > rr * 2 + 0.7) rose(g, S[s], dn / 2, H + rr + 0.28 + (y1 - 2 * rr) * 0.12, rr, R(20, s), { fr: lt, pal: farbe(s) });
  }
  let top = RF.ridge + 0.5;
  // ---------- Chor ----------
  if (ar) {
    const af = nf.sub(nl / 2 - 0.05, 0, 0),
      hc = H * 0.86,
      eck = mat !== 'feld' && R(21).is(0.6),
      a = (i) => [Math.cos(Math.PI / 2 - (i * Math.PI) / 5) * ar, Math.sin(Math.PI / 2 - (i * Math.PI) / 5) * ar];
    if (eck || mat === 'fach') {
      const C = [...Array(5)].map((_, i) => wallMap(af, ...a(i), ...a(i + 1)));
      B.sockel(g, C, st.sc, R(22), lo);
      C.forEach((m, i) => {
        const w = clamp(m.L * 0.5, 0.32, 0.7),
          k = m.L > 0.55 && i % 2 ^ 1 && !ctx.hit(...m.at(m.L / 2, 1.5, 0.6)) ? loch(m.L / 2, 1, w, clamp(hc - 1.35, 0.6, 1.8), e) : null;
        B.wand(g, m, 0, hc, k && mat !== 'fach' ? [k] : [], st, mat, R(23, i));
        if (mat === 'fach') {
          P.timber(g, m, m.L, hc, [{ w: m.L, blank: true, sill: 0.92 }], st.tc, R(24, i), 0);
          if (k) P.win(g, m, m.L / 2, 1, w, clamp(hc - 1.5, 0.5, 1.2), R(24, i), { frame: st.tc, lead: glas(w, farbe(i), mot), lit: 0.3 });
        } else if (k) fenster(g, m, k, R(24, i), { fr: lt, form: 'spitz', pal: farbe(i), mot, n: 1 });
      });
    } else {
      const am = roundMap(af, ar, ar, 1);
      B.sockel(g, [am], st.sc, R(22), lo);
      if (mat === 'putz') P.plaster(g, am, am.L, 0, hc, [], st.pc, R(23), 0.5);
      else P.mauer(g, am, am.L, 0, hc, [], st.sc, R(23), { st: 2, seg: 0.6 });
      for (const t of [0.13, 0.25, 0.37]) P.win(g, am, t * am.L, 1, clamp(ar * 0.36, 0.34, 0.6), clamp(hc - 1.5, 0.6, 1.8), R(24, (t * 50) | 0), { kind: e ? 'gothic' : 'arch', frame: lt, lit: 0.3, mull: 0, lead: glas(0.5, farbe((t * 8) | 0), mot) });
    }
    P.coneRoof(g, af, hc - 0.04, ar + 0.3, Math.min(ar * 1.5, RF.ridge - hc - 0.1), st.rk, st.rc, R(25), { fl: 0.06, poly: eck ? 10 : 0 });
  }
  // ---------- Anbau: Sakristei unter einem Pultdach ----------
  if (an) {
    const m = S[sg > 0 ? 2 : 0],
      l = al,
      u0 = au,
      c = m.at(u0 + l / 2, 0, an / 2 - 0.05),
      sf = new Frame(c[0], c[1], c[2], nf.r + (sg > 0 ? Math.PI : 0)),
      T = rectSides(sf, l / 2, an / 2 - 0.05, 0),
      hs = Math.min(H - 0.75, 1.75),
      am2 = mat === 'fach' ? 'fach' : R(27).is(0.3) ? 'holz' : mat;
    B.sockel(g, [T[0], T[1], T[3]], st.sc, R(28), lo);
    for (const s of [0, 1, 3]) {
      const w = T[s],
        lim = (v) => (s === 0 ? [0, w.L] : ((k) => (s === 1 ? [k * w.L, w.L] : [0, w.L * (1 - k)]))(clamp((v - hs) / (H - 0.25 - hs))));
      if (am2 === 'holz') P.boards(g, w, w.L, 0, s ? H - 0.25 : hs, [], st.wc, R(29, s), { lim: s ? (u) => lerp(hs, H - 0.3, s === 1 ? u / w.L : 1 - u / w.L) : null });
      else {
        B.wand(g, w, 0, hs, [], st, am2, R(29, s));
        if (am2 === 'fach') P.timber(g, w, w.L, hs, [{ w: w.L, blank: true, sill: 0.8 }], st.tc, R(30, s), 1);
        if (s) P.stone(g, w, w.L, hs, H - 0.3, [], am2 === 'putz' || am2 === 'fach' ? mixc(st.sc, st.pc, 0.5) : st.sc, R(31, s), { lim });
      }
    }
    const ov = 0.28,
      run = an + ov,
      ri = H - 0.1 - hs,
      sl = hyp(run, ri);
    P.tiles(g, { at: (u, v, o) => sf.p(u - l / 2 - 0.2, hs - 0.12 + (ri * v) / sl + (o * run) / sl, an / 2 - 0.05 + ov - (run * v) / sl + (o * ri) / sl) }, sl, () => [0, l + 0.4], st.rk, st.rc, R(32));
    if (!ctx.hit(...T[0].at(l * 0.7, 1, 0.6))) {
      const q0 = T[0].at(l * 0.3, 0, 0.5);
      // am steilen Hang ein Fenster statt der Tür
      if (ctx.h(q0[0], q0[2]) < ctx.y0 - 0.6) P.win(g, T[0], l * 0.3, 0.85, 0.5, 0.6, R(33), { frame: am2 === 'fach' || am2 === 'holz' ? st.tc : lt, sh: am2 === 'fach' || am2 === 'holz' ? 0 : 0.075 });
      else P.door(g, T[0], l * 0.3, R(33), { w: 0.78, h: 1.6, paint: st.pt, frame: st.tc, arch: am2 !== 'fach' && am2 !== 'holz', stoneC: lt });
      if (l > 2.1) P.win(g, T[0], l * 0.74, 0.85, 0.5, 0.6, R(34), { frame: am2 === 'fach' || am2 === 'holz' ? st.tc : lt, sh: am2 === 'fach' || am2 === 'holz' ? 0 : 0.075 });
    }
  }
  // ---------- Eingang ----------
  const m = S[door],
    t = R(35);
  if (offen) {
    const k = offen,
      y = k.v + k.s,
      inn = nf.sub(nl / 2 - 0.5, 0.12, 0, -Math.PI / 2);
    k.A.ring(g, m, k.u, y, 0.24, -0.27, 0.13, () => P.stoneC(t, lt, 0.5));
    for (const z of [-1, 1]) P.quoins(g, m, k.u + (z * k.w) / 2, z, k.v, y, lt, t, { o0: -0.27, o1: 0.12, w: [0.2, 0.34], over: 0, h: 0.36 });
    // innen heller Putz, Boden, Altar
    for (const s of [0, 2]) g.hx(S[s], 0.1, nl - 0.1, 0.1, H, -0.33, -0.29, mixc(st.pc, PAL.plaster[3], 0.6));
    g.box(nf, 0, 0, 0, nl - 0.3, 0.12, dn - 0.4, vary(t, lt, 0.05));
    g.box(nf, 0, H - 0.1, 0, nl - 0.2, 0.06, dn - 0.4, st.wc);
    altar(g, inn, dn - 0.7, st, t);
    // schmiedeeisernes Gitter, ein Flügel steht offen
    g.piv = null;
    for (const z of [-1, 1]) {
      const w = k.w / 2 - 0.05,
        o = m.at(k.u + (z * k.w) / 2, k.v, -0.1),
        oo = m.at(k.u, k.v, -0.1),
        gf = new Frame(o[0], o[1], o[2], Math.atan2(o[0] - oo[0], o[2] - oo[2]) + Math.PI / 2 + z * (z > 0 ? 1.15 : 0.06)),
        gm = boxMap(gf),
        hh = k.s * 0.62;
      for (let i = 0; i <= 6; i++) g.hx(gm, (i * w) / 6 - 0.012, (i * w) / 6 + 0.012, 0.06, hh + (i % 6 ? 0.12 + 0.05 * (i % 2) : 0), -0.012, 0.012, IRON);
      for (const v of [0.12, hh * 0.5, hh]) g.hx(gm, 0, w, v - 0.016, v + 0.016, -0.018, 0.018, IRON);
      for (let i = 0; i < 3; i++) g.arc(gm, (w * (i + 0.5)) / 3, hh * 0.76, 0.05, 0.075, 0, TAU, 8, -0.01, 0.01, GOLD);
    }
    if (!B.treppe(g, ctx, m, k.u, k.w, 0.06, 0.12, ctx.y0, lt, R(45))) for (let i = 0; i < 2; i++) g.brick(m, k.u - k.w / 2 - 0.25 + i * 0.1, k.u + k.w / 2 + 0.25 - i * 0.1, -0.5, -0.04 + i * 0.15, -0.2, 0.62 - i * 0.3, P.stoneC(t, lt, 0.4));
  } else {
    const tp = B.treppe(g, ctx, m, du, dw, -0.02, bo === 'vorhalle' ? vo : 0.1, ctx.y0, lt, R(45));
    P.door(g, m, du, t, { step: !tp, w: dw, h: dh, paint: st.pt, frame: st.tc, arch: mat !== 'fach' || t.is(0.4), stoneC: lt, goth: e ? 0.3 : 0, porch: bo === 'vorhalle' ? 0 : mat === 'fach' ? 3 : t.p([0, 3, 2, 0]), roofC: st.rk === 'stroh' ? undefined : st.rc });
    // Nische mit einem Licht neben der Tür
    const nu = du + (t.is(0.5) ? 1 : -1) * (dw / 2 + 0.72);
    if (nu > 0.4 && nu < m.L - 0.4 && mat !== 'fach') {
      g.quad(m.at(nu - 0.15, 1.05, 0.095), m.at(nu + 0.15, 1.05, 0.095), m.at(nu + 0.15, 1.55, 0.095), m.at(nu - 0.15, 1.55, 0.095), B.DARK);
      P.mkArch(0.3).ring(g, m, nu, 1.5, 0.09, 0, 0.17, lt, null, 0.3);
      g.brick(m, nu - 0.22, nu + 0.22, 0.95, 1.05, 0, 0.26, lt);
      B.kerze(g, m.at(nu, 1.05, 0.18), 0.12, t);
    }
  }
  if (bo === 'vorhalle') {
    // Vorhalle aus Holz auf einer kleinen Mauer
    const pf = nf.sub(-nl / 2 - vo / 2, 0, 0),
      pw = Math.min(dn * 0.84, dw + 2.2),
      ph = Math.min(H - 0.1, 2.1),
      T = rectSides(pf, vo / 2, pw / 2, 0);
    B.sockel(g, [T[0], T[2], T[3]], st.sc, R(36), lo, 0.06);
    g.box(pf, 0, -0.12, 0, vo, 0.16, pw, vary(t, lt, 0.05));
    for (const s of [0, 2]) {
      P.stone(g, T[s], vo, 0, 0.72, [], st.sc, R(37, s), { t: 0.24, both: true });
      g.brick(T[s], -0.05, vo, 0.72, 0.8, -0.3, 0.08, lt);
      g.mk = M.wood;
      for (let i = 0; i < 3; i++) g.hx(T[s], vo * (0.25 + 0.25 * i) - 0.03, vo * (0.25 + 0.25 * i) + 0.03, 0.8, ph, -0.16, -0.08, vary(t, st.tc, 0.12));
      g.mk = M.box;
    }
    g.mk = M.wood;
    for (const z of [-1, 1]) {
      g.box(pf, -vo / 2 + 0.12, 0, z * (pw / 2 - 0.12), 0.18, ph, 0.18, vary(t, st.tc, 0.1));
      g.tube(pf.p(-vo / 2 + 0.12, ph - 0.62, z * (pw / 2 - 0.15)), pf.p(-vo / 2 + 0.12, ph, z * (pw / 2 - 0.62)), 0.055, st.tc, 4);
      g.box(pf, 0, ph - 0.02, z * (pw / 2 - 0.12), vo, 0.16, 0.17, vary(t, st.tc, 0.1));
      mini.bench(g, pf.sub(0.1, 0.04, z * (pw / 2 - 0.45), z > 0 ? Math.PI : 0), rng(it.seed, 5));
    }
    g.box(pf, -vo / 2 + 0.12, ph - 0.02, 0, 0.17, 0.17, pw, vary(t, st.tc, 0.1));
    g.mk = M.box;
    P.gableRoof(g, pf, { L: vo, D: pw / 2, y: ph + 0.12, p: Math.min(p, (RF.ridge - ph - 0.7) / (pw / 2 + 0.2)), ov: 0.22, ox: 0.2, kind: st.rk, col: st.rc, gable: 3, mat: 'holz', pc: st.wc, tc: st.tc, seed: it.seed + 7, winr: 0, ends: [0, 1] });
    B.haenger(g, pf.p(-vo / 2 + 0.12, ph + 0.02, 0), 0.02, t, 3, 0.85);
  } else if (!offen) for (const k of [-1, 1]) {
    const u = du + k * (dw / 2 + (k > 0 ? 0.55 : 0.55));
    if (u > 0.25 && u < m.L - 0.25 && (k > 0 || t.is(0.4))) P.lantern(g, m, u, 1.65, t);
  }
  g.out.door = m.at(du, 0, 1 + (bo === 'vorhalle' ? vo : 0));
  // ---------- Glocke ----------
  if (gk === 'reiter') {
    const k = clamp(0.5 + dn * 0.09, 0.62, 1.05);
    top = Math.max(top, RF.ridge - 0.22 + B.reiter(g, nf.sub(-nl * (L > 5 ? 0.3 : ar ? 0.18 : 0.12), RF.ridge - 0.22, 0), k, st, R(38)));
  } else if (gk === 'giebel') top = Math.max(top, glockengiebel(g, nf, -nl / 2 + 0.1, RF.ridge - 0.62, clamp(dn * 0.3, 0.8, 1.5), st, R(38), dn > 4 && R(39).is(0.5)));
  if (gk !== 'giebel' && gb !== 1) B.kreuz(g, nf, nl / 2 + 0.2, RF.ridge - 0.05, 0, 0.9, IRON);
  // ---------- Umgebung ----------
  const v = R(40),
    F = A.F,
    hw = A.a / 2,
    hd = A.b / 2;
  if (gk === 'stuhl') B.stell(g, ctx, F, (v.is(0.5) ? 1 : -1) * (hw + 1.1), hd * 0.4, v.r(-0.2, 0.2), (e) => glockenstuhl(g, e, st, v), 0.7);
  for (const k of [-1, 1]) {
    B.stell(g, ctx, F, k * Math.min(hw - 0.3, 1.5), hd + 0.6, 0, (e) => (v.is(0.7) ? mini.pot(g, e, v) : null), 0.25);
    if (v.is(0.6)) B.stell(g, ctx, F, k * (hw + 0.75), v.r(-0.5, 0.3) * hd, (k * Math.PI) / 2, (e) => (v.is(0.5) && !e.steil ? mini.bench(g, e, v) : mini.bush(g, e, v)), 0.5);
  }
  // Wegkreuz mit Grablichtern
  if (v.is(0.55)) B.stell(g, ctx, F, (v.is(0.5) ? 1 : -1) * (hw + 0.9), hd + v.r(0.2, 0.9), v.r(-0.3, 0.3), (e) => {
    g.mk = M.stone;
    g.box(e, 0, -0.2, 0, 0.62, 0.34, 0.5, P.stoneC(v, st.sc, 0.6));
    g.box(e, 0, 0.14, 0, 0.42, 0.16, 0.34, P.stoneC(v, st.sc, 0.6));
    g.box(e, 0, 0.3, 0, 0.15, 1.15, 0.13, lt);
    g.box(e, 0, 1.05, 0, 0.66, 0.15, 0.125, lt);
    g.mk = M.box;
    for (const x of [-0.2, 0.05, 0.22]) B.grablicht(g, e.sub(x, 0, 0.36 + v.r(0, 0.1)), 0, 0, v, x > 0.1 ? 1.6 : 0);
    for (let i = 0; i < 12; i++) g.leaf(e.p(v.r(-0.35, 0.35), 0.12 + v() * 0.12, v.r(0.28, 0.5)), 0.13, [0, 1, 0], v.p(P.FLOWERS), K.cloth);
  }, 0.5);
  if (steinig || mat === 'putz') for (const s of [0, 1, 2]) if (s !== door && !(s === 1 && ar) && !(an && s === (sg > 0 ? 2 : 0)) && R(41, s).is(0.45)) P.ivy(g, S[s], S[s].L, H * 0.8, R(42, s), R(42, s, 1).is(0.4), [...Array(6)].map((_, i) => ({ u: ((i + 0.5) * S[s].L) / Math.max(1, Math.round((S[s].L - 0.3) / 2.05)), v: 0.6, w: 1, h: 2.2 })));
  g.out.top = ctx.y0 + top;
  return g;
}
// ---------- Rundkapelle ----------
export const RUND = { rund: 'Rund', acht: 'Achteckig', umgang: 'Mit Umgang', konche: 'Kleeblatt' };
// Dach als Ring um einen Kern: r0 außen unten, r1 innen oben
function ringdach(g, f, y0, y1, r0, r1, st, r, n = 0) {
  const S = hyp(r0 - r1, y1 - y0),
    U = TAU * r0;
  P.tiles(g, { at: (u, v, o) => {
    const t = v / S,
      a = u / r0,
      R = lerp(r0, r1, t) * P.eck(a, n) + (o * (y1 - y0)) / S;
    return f.p(Math.sin(a) * R, lerp(y0, y1, t) + (o * (r0 - r1)) / S, Math.cos(a) * R);
  } }, S, () => [0, U], st.rk, st.rc, r, true);
}
export function rundkapelle(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 23, ...a),
    r0 = it.r,
    near = ctx.nearPath(it.x, it.z),
    a0 = near ? Math.atan2(near.x - it.x, near.z - it.z) : it.rot || 0,
    f = new Frame(it.x, ctx.y0, it.z, a0),
    q = R(1),
    mat = it.mat || R(2).p(['putz', 'feld', 'stein', 'putz', 'ziegel']),
    st = B.aussehen(it, R, ['schiefer', 'ziegel', 'schindel', 'schiefer']),
    { farbe, mot, e } = fensterlook(it, R),
    bo = it.bo || R(3).p(r0 < 1.75 ? ['rund', 'acht'] : r0 < 2.5 ? ['rund', 'acht', 'konche', 'acht'] : ['umgang', 'acht', 'konche', 'umgang', 'rund']),
    lo = ctx.ymin - ctx.y0 - 0.5,
    lt = st.lt,
    hs = (it.h || 2) * 0.5;
  if (st.rk === 'stroh') Object.assign(st, { rk: 'schindel', rc: PAL.schindel[1] });
  g.fm = { rs: R(4).i(3), rp: 0, sd: it.seed };
  const n = bo === 'acht' || (bo === 'umgang' && R(5).is(0.5)) || (bo === 'konche' && mat === 'ziegel') ? 8 : 0,
    kr = bo === 'umgang' ? r0 * 0.6 : bo === 'konche' ? r0 * 0.7 : r0, // Kern
    H = (bo === 'umgang' ? 2.7 + hs * 1.1 : 1.8 + hs) + kr * 0.12,
    HU = 1.75 + hs * 0.3; // Traufe des Umgangs
  // Mauerring: rund oder aus acht Wänden, Tür vorn in der Mitte
  const ring = (rad, y0, y1, key, wo) => {
    const li = [];
    if (n) {
      const Ra = rad / Math.cos(Math.PI / 8),
        c = (i) => [Math.sin(((i - 0.5) / 8) * TAU) * Ra, Math.cos(((i - 0.5) / 8) * TAU) * Ra];
      for (let i = 0; i < 8; i++) li.push(wallMap(f, ...c(i), ...c(i + 1), 0));
    } else {
      const m = roundMap(f, rad, rad, 1);
      li.push({ ...m, at: (u, v, o) => m.at(u, v, o) });
    }
    if (y0 <= 0) B.sockel(g, li, st.sc, R(6, key), lo);
    li.forEach((m, i) => {
      const w = R(7, key, i),
        op = n ? wo(m, i, w).filter(Boolean) : [];
      if (n) B.wand(g, m, y0, y1, op.map((o) => o.k), st, mat, w);
      else if (mat === 'putz') P.plaster(g, m, m.L, y0, y1, [], st.pc, w, 0.5);
      else P.mauer(g, m, m.L, y0, y1, [], st.sc, w, { st: mat === 'feld' ? 2 : mat === 'stein' ? 1 : 0, seg: 0.6 });
      op.forEach((o, j) => fenster(g, m, o.k, R(8, key, i, j), { fr: lt, form: 'spitz', pal: farbe(i + j), mot, n: o.n || 1 }));
      if (n) {
        if (mat !== 'fach') P.quoins(g, m, 0, 1, Math.max(0.26, y0), y1 - 0.1, lt, R(9, key, i), { o1: 0.11, w: [0.2, 0.32], over: 0.05, h: 0.36 });
        g.hx(m, -0.08, m.L + 0.08, y1 - 0.15, y1 - 0.02, -0.05, 0.16, lt);
      }
    });
    if (!n) {
      const m = li[0];
      for (let i = 0; i < 20; i++) {
        g.hx(m, (i / 20) * m.L, ((i + 1) / 20) * m.L, y1 - 0.18, y1 - 0.02, -0.05, 0.17, vary(q, lt, 0.05));
        if (y1 > 2.4 && i % 2) g.arc(m, ((i + 0.5) / 20) * m.L, y1 - 0.36, 0.1, 0.15, 0, Math.PI, 3, 0, 0.12, lt);
      }
      wo(m, 0, R(7, key, 9)).forEach((o, j) => o && P.win(g, m, ((o.u % m.L) + m.L) % m.L, o.v, o.w, o.h, R(8, key, j), { kind: o.kind || (e ? 'gothic' : 'arch'), frame: lt, lit: 0.3, mull: 0, lead: glas(o.w, farbe(j), o.kind ? 3 : mot) }));
    }
    return li;
  };
  const wf = clamp(kr * 0.3, 0.42, 0.8),
    // Fenster ringsum, um = Anzahl, vorn bleibt die Tür
    um = (v, h, w, k, vorn = 0) => (m, i) =>
      n
        ? !vorn && i === 0 ? [] : i % (m.L < 1.1 ? 2 : 1) ? [] : m.L > w + 0.35 && !ctx.hit(...m.at(m.L / 2, v + 0.5, 0.6)) ? [{ k: loch(m.L / 2, v, w, h, e) }] : []
        : [...Array(k)].map((_, j) => (vorn || j ? { u: (j / k) * m.L, v, w, h } : null)).filter((o) => o && !ctx.hit(...m.at(o.u, v + 0.5, 0.6)));
  let tuer, tr;
  if (bo === 'umgang') {
    // niedriger Umgang, darüber ragt der Kern mit eigenen Fenstern auf
    tuer = ring(r0 - 0.1, 0, HU, 1, um(0.8, HU - 1.2, clamp(r0 * 0.16, 0.36, 0.55), Math.max(6, Math.round(r0 * 2.4))))[0];
    tr = r0 - 0.1;
    const y1 = HU + (r0 - kr) * 0.85;
    ringdach(g, f, HU - 0.18, y1, r0 + 0.22, kr, st, R(10), n);
    ring(kr, HU - 0.1, Math.max(H, y1 + 1.15), 2, um(y1 + 0.28, Math.max(H, y1 + 1.15) - y1 - 0.55, wf, 8, 1));
  } else {
    tuer = ring(kr, 0, H, 1, um(0.95, clamp(H - 1.45, 0.7, 2.6), wf, Math.max(5, Math.round(kr * 2.4))))[0];
    tr = kr;
  }
  const HK = bo === 'umgang' ? Math.max(H, HU + (r0 - kr) * 0.85 + 1.15) : H;
  if (bo === 'konche') {
    // drei halbrunde Nischen mit eigenem Dach
    for (const a of [Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const rr = kr * 0.52,
        cf = f.sub(Math.sin(a) * (r0 - rr), 0, Math.cos(a) * (r0 - rr), a),
        m = roundMap(cf, rr, rr, 1),
        hk = H * 0.7,
        w = R(11, (a * 9) | 0);
      if (ctx.hit(...cf.p(0, 1, rr + 0.4))) continue;
      B.sockel(g, [m], st.sc, w, lo);
      if (mat === 'putz') P.plaster(g, m, m.L, 0, hk, [], st.pc, w, 0.5);
      else P.mauer(g, m, m.L, 0, hk, [], st.sc, w, { st: mat === 'feld' ? 2 : 1, seg: 0.5 });
      for (let i = 0; i < 12; i++) g.hx(m, (i / 12) * m.L, ((i + 1) / 12) * m.L, hk - 0.15, hk - 0.02, -0.05, 0.14, lt);
      for (const t of rr > 0.9 ? [-0.14, 0, 0.14] : [0]) P.win(g, m, ((t + 1) % 1) * m.L + (t ? 0 : 0.001), 0.95, clamp(rr * 0.36, 0.34, 0.6), clamp(hk - 1.45, 0.5, 1.6), w, { kind: e ? 'gothic' : 'arch', frame: lt, lit: 0.3, mull: 0, lead: glas(0.5, farbe((a * 3) | 0), mot) });
      P.coneRoof(g, cf, hk - 0.04, rr + 0.26, rr * 1.35, st.rk, st.rc, w, { fl: 0.05 });
    }
  }
  if (n && bo === 'acht' && r0 > 1.7 && R(12).is(0.65)) {
    // Strebepfeiler an den Ecken, oben mit kleinen Fialen
    const Ra = kr / Math.cos(Math.PI / 8);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * TAU,
        c = f.sub(Math.sin(a) * Ra, 0, Math.cos(a) * Ra, a);
      if (ctx.hit(...c.p(0, 1, 0.5))) continue;
      P.pier(g, boxMap(c), 0, 0.34, H * 0.84, lt, R(13, i), 0.42, lo);
      if (e) fiale(g, c.sub(0, H * 0.84 - 0.1, 0.14), lt, 0.85, 0.12);
    }
  }
  // ---------- Dach und Laterne ----------
  const haube = R(14).is(bo === 'konche' ? 0.55 : 0.35),
    lr = clamp(kr * 0.22, 0.32, 0.62),
    W = kr + 0.34,
    hd = W * (haube ? 0.86 : q.r(0.85, 1.25));
  let yl;
  if (haube) {
    // Kuppel: runde Haube bis an den Fuß der Laterne
    const N = 9,
      pr = [...Array(N + 1)].map((_, i) => {
        const t = (i / N) * 1.36;
        return [Math.max(lr * 0.9, W * Math.cos(t)), hd * Math.sin(t) * 1.02];
      }),
      kupfer = R(15).is(0.35) ? hex(0x5e8f7c) : st.rc;
    P.dome(g, f, HK - 0.05, pr, kupfer, R(16), n ? 16 : 22);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * TAU;
      for (let j = 0; j < N; j++) g.tube(f.p(Math.sin(a) * (pr[j][0] + 0.05), HK - 0.03 + pr[j][1], Math.cos(a) * (pr[j][0] + 0.05)), f.p(Math.sin(a) * (pr[j + 1][0] + 0.05), HK - 0.03 + pr[j + 1][1], Math.cos(a) * (pr[j + 1][0] + 0.05)), 0.05, kupfer.map((v) => v * 0.7), 4);
    }
    yl = HK + pr[N][1] - 0.1;
  } else {
    P.coneRoof(g, f, HK - 0.05, W, hd, st.rk, st.rc, R(16), { fl: 0.09, poly: n });
    yl = HK + hd * (1 - lr / W) * 0.94 - 0.12;
  }
  // Laterne: Buntglas ringsum, leuchtet nachts über das Dorf
  const lh = clamp(kr * 0.42, 0.75, 1.35),
    lf = f.sub(0, yl, 0);
  g.cyl(lf, 0, -0.35, 0, lr + 0.13, lr + 0.1, 0.5, 8, lt);
  g.cyl(lf, 0, 0.15, 0, lr + 0.17, lr + 0.17, 0.08, 8, lt);
  for (let i = 0; i < 8; i++) {
    const c = (k) => [Math.sin(((i + k) / 8) * TAU) * lr, Math.cos(((i + k) / 8) * TAU) * lr],
      m = wallMap(lf, ...c(0), ...c(1), 0.23);
    g.piv = m.at(m.L / 2, lh / 2, 0);
    g.qk = glas(Math.max(0.2, m.L), farbe(i), 1);
    g.quad(m.at(0, 0, 0), m.at(m.L, 0, 0), m.at(m.L, lh, 0), m.at(0, lh, 0), [0.8, 0.8, 0.8], K.glow, null, 0.3);
    g.piv = null;
    g.qk = 0;
    g.hx(m, -0.045, 0.045, 0, lh, -0.03, 0.06, vary(q, lt, 0.05));
    P.mkArch(m.L * 0.7, 0).ring(g, m, m.L / 2, lh - m.L * 0.42, 0.05, -0.01, 0.05, lt, null, 0.3);
  }
  g.cyl(lf, 0, 0.23 + lh, 0, lr + 0.16, lr + 0.19, 0.09, 8, lt);
  const lk = R(17).i(3),
    lc = haube && R(15).is(0.35) ? hex(0x5e8f7c) : st.rc;
  let yt;
  if (lk === 0) {
    const k = lr + 0.14;
    P.dome(g, lf, 0.3 + lh, [[1.1, 0], [0.95, 0.12], [0.82, 0.3], [0.98, 0.6], [1, 0.85], [0.72, 1.2], [0.36, 1.5], [0.14, 1.95]].map(([a, b]) => [a * k, b * k]), lc, R(18), 10);
    yt = 0.3 + lh + 1.95 * k + 0.4;
  } else {
    const h = (lk === 1 ? 1.1 : 2.3) * (lr + 0.3);
    P.coneRoof(g, lf, 0.3 + lh, lr + 0.3, h, st.rk, lc, R(18), { fl: 0.1, poly: 8 });
    yt = 0.3 + lh + h + 0.35;
  }
  B.kreuz(g, lf, 0, yt, 0, 1);
  // ---------- Eingang ----------
  const t = R(20),
    dw = clamp(tr * 0.42, 0.9, 1.3),
    dh = Math.min((bo === 'umgang' ? HU : H) - 0.15, 2.15),
    dm = n ? tuer : { L: 4, at: (u, v, o) => tuer.at(u < 2 ? tuer.L + (u - 2) : u - 2, v, o) },
    du = n ? tuer.L / 2 : 2;
  const tp = B.treppe(g, ctx, dm, du, dw, -0.02, 0.1, ctx.y0, lt, R(45));
  P.door(g, dm, du, t, { step: !tp, w: dw, h: dh, paint: st.pt, frame: st.tc, stoneC: lt, goth: e ? 0.3 : 0, porch: t.p([3, 0, 3, 2]), roofC: st.rc });
  for (const k of [-1, 1]) if (n ? tuer.L > dw + 0.7 : 1) P.lantern(g, dm, du + k * (dw / 2 + 0.5), 1.6, t);
  g.out.door = f.p(0, 0, tr + 1);
  // ---------- Umgebung ----------
  const v = R(21);
  for (let i = 0; i < 7; i++) {
    const a = ((i + 0.75 + v.r(-0.2, 0.2)) / 7) * TAU,
      k = v.p(['pot', 'bush', 'bench', 'pot', 'bush', '']);
    if (k && Math.abs(Math.sin(a / 2)) > 0.25) B.stell(g, ctx, f, Math.sin(a) * (r0 + 0.72), Math.cos(a) * (r0 + 0.72), a, (e) => mini[k === 'bench' && e.steil ? 'bush' : k](g, e, v), 0.4);
  }
  if (mat !== 'fach' && !n && v.is(0.5)) P.ivy(g, { ...tuer, at: (u, v, o) => tuer.at(u + tuer.L * 0.3, v, o) }, tuer.L * 0.4, H * 0.8, v, v.is(0.4));
  g.out.top = ctx.y0 + yl + yt + 0.5;
  return g;
}
// ---------- Anmeldung ----------
const wahl = (o, t = 'Zufall') => [[null, t], ...Object.entries(o)],
  WAENDE = [[null, 'Zufall'], ['feld', 'Feldstein'], ['stein', 'Quader'], ['putz', 'Putz'], ['fach', 'Fachwerk'], ['ziegel', 'Backstein']];
export const KAPELLEN = {
  build: { kapelle, rundkap: rundkapelle, stabkirche, friedhof, steinkreis, einsiedel: einsiedelei, baumhaus, hexenhaus },
  names: { kapelle: 'Kapelle', rundkap: 'Rundkapelle', stabkirche: 'Stabkirche', friedhof: 'Friedhof', steinkreis: 'Steinkreis', einsiedel: 'Einsiedelei', baumhaus: 'Baumhaus', hexenhaus: 'Hexenhaus' },
  hoch: {
    kapelle: (i) => 4 + (i.h || 2) * 0.42 + Math.min(i.w, i.d) * 0.5,
    rundkap: (i) => 4 + (i.h || 2) * 0.5 + i.r * 1.2,
    stabkirche: (i) => 6 + (i.h || 2) * 0.7 + Math.min(i.w, i.d) * 0.7,
    friedhof: () => 1.4,
    steinkreis: () => 2.5,
    einsiedel: () => 4.5,
    baumhaus: (i) => 6 + (i.h || 3) * 0.4,
    hexenhaus: (i) => 4.5 + (i.h || 1) * 0.6,
  },
  // 1: die Wiese bleibt stehen, 2: auch kein Rohbau, beim Ziehen gleich fertig zu sehen
  offen: { friedhof: 2, steinkreis: 2, baumhaus: 1, einsiedel: 1 },
  menu: {
    bes: [
      { name: 'Kapelle', kind: 'box', o: { t: 'kapelle', h: 2 }, w: 4.2, d: 6, pic: { w: 3.8, d: 5.2, bo: 'apsis', mat: 'putz', gk: 'reiter', roof: 'ziegel', seed: 11 } },
      { name: 'Rundkapelle', kind: 'round', o: { t: 'rundkap', h: 2 }, r: 2.3, pic: { bo: 'acht', mat: 'putz' } },
      { name: 'Stabkirche', kind: 'box', o: { t: 'stabkirche', h: 2 }, w: 7.5, d: 9.5 },
      { name: 'Friedhof', kind: 'box', o: { t: 'friedhof' }, w: 9.5, d: 8, pic: { w: 6.4, d: 5.4 } },
      { name: 'Steinkreis', kind: 'round', o: { t: 'steinkreis', h: 2 }, r: 3.4, pic: { bo: 'tore' } },
      { name: 'Einsiedelei', kind: 'box', o: { t: 'einsiedel', h: 2 }, w: 7, d: 6 },
      { name: 'Baumhaus', kind: 'round', o: { t: 'baumhaus', h: 3 }, r: 3 },
      { name: 'Hexenhaus', kind: 'box', o: { t: 'hexenhaus', h: 1 }, w: 5.4, d: 4.6 },
    ],
  },
  panel: {
    kapelle(it, { chips }) {
      chips('bo', wahl(KAPELLE), 'Bauform');
      chips('mat', WAENDE, 'Wände');
      chips('gk', wahl(GLOCKE), 'Glocke');
      chips('gl', wahl(GLAS), 'Glas');
    },
    rundkap(it, { chips }) {
      chips('bo', wahl(RUND), 'Bauform');
      chips('mat', WAENDE.filter((w) => w[0] !== 'fach'), 'Wände');
      chips('gl', wahl(GLAS), 'Glas');
    },
    stabkirche(it, { chips }) {
      chips('bo', wahl({ lang: 'Lang', mitte: 'Hoher Turm', kreuz: 'Kreuz' }), 'Bauform');
      chips('hz', wahl({ teer: 'Geteert', braun: 'Braun', rot: 'Rotbraun', grau: 'Silbergrau' }), 'Holz');
      chips('ug', [[null, 'Zufall'], [0, 'Ohne'], [1, 'Mit']], 'Umgang');
    },
    friedhof(it, { chips }) {
      chips('zn', wahl({ stein: 'Mauer', eisen: 'Eisen', holz: 'Holz', hecke: 'Hecke' }), 'Zaun');
      chips('tr', wahl({ dach: 'Mit Dach', bogen: 'Bogen', pfeiler: 'Pfeiler' }), 'Tor');
      chips('mi', wahl({ kreuz: 'Hochkreuz', gruft: 'Gruft', baum: 'Alter Baum' }), 'Mitte');
      chips('bm', [[null, 'Zufall'], [0, 'Keine'], [1, 'Laub'], [2, 'Eiben'], [3, 'Kahl']], 'Bäume');
    },
    steinkreis(it, { chips }) {
      chips('bo', wahl({ ring: 'Ring', tore: 'Tore', doppel: 'Doppelt', schnecke: 'Schnecke' }), 'Form');
      chips('lf', wahl({ blau: 'Blau', gruen: 'Grün', gold: 'Gold', lila: 'Violett' }), 'Leuchten');
      chips('mi', wahl({ altar: 'Altarstein', baum: 'Weißdorn', feuer: 'Feuerschale', quelle: 'Quelle' }), 'Mitte');
      chips('h', [[1, 'Klein'], [2, 'Mittel'], [3, 'Hoch'], [4, 'Riesig']], 'Steine');
    },
    einsiedel(it, { chips }) {
      chips('bo', wahl({ gras: 'Grasdach', lehne: 'Am Fels', hoehle: 'Im Fels' }), 'Bauform');
      chips('mat', [[null, 'Zufall'], ['feld', 'Feldstein'], ['holz', 'Holz'], ['fach', 'Fachwerk']], 'Wände');
    },
    baumhaus(it, { chips }) {
      chips('bo', wahl({ einer: 'Ein Baum', stock: 'Zwei Decks', paar: 'Hängebrücke' }), 'Bauform');
      chips('lb', wahl({ eiche: 'Eiche', linde: 'Linde', alt: 'Goldgrün' }), 'Laub');
      chips('au', wahl({ wendel: 'Treppe', leiter: 'Leiter' }), 'Aufgang');
    },
    hexenhaus(it, { chips }) {
      chips('bo', wahl({ hut: 'Spitzhut', kate: 'Schiefe Kate', turm: 'Mit Turm', stelzen: 'Auf Stelzen' }), 'Bauform');
      chips('mat', [[null, 'Zufall'], ['fach', 'Fachwerk'], ['putz', 'Putz'], ['holz', 'Holz'], ['feld', 'Feldstein']], 'Wände');
    },
  },
  measure: { rundkap: (i) => (i.r * 2).toFixed(1).replace('.', ',') + ' m breit', steinkreis: (i) => (i.r * 2).toFixed(1).replace('.', ',') + ' m breit', baumhaus: (i) => 'Krone ' + Math.round(i.r * 2.2) + ' m breit' },
  paint: {
    friedhof(it, { c1, line }) {
      const w = friedhofWege(it);
      for (const l of w.zaun) line(c1, l, 0.7, 'rgb(0,120,0)');
      for (const l of w.wege) {
        line(c1, l, 1.5, 'rgb(60,0,0)');
        line(c1, l, 0.8, 'rgb(130,60,0)');
      }
    },
    steinkreis(it, { c1, dot }) {
      dot(c1, it.x, it.z, it.r * 0.8, '60,40,0');
    },
  },
};
