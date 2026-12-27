// Bauernhof, Häuser: Stall, Scheune, Hühnerhaus, Schweinestall, Backhaus, Kelter, Heuschober, Taubenturm.
// Vorn ist +z. Jede Form baut nach Breite und Tiefe, das Aussehen kommt aus stil()
import { Frame, wallMap, rectSides, boxMap, K, M } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp } from './util.js';
import * as P from './parts.js';
import { mini, DECO } from './props.js';
import { base, lean, toPath, at, sfr, creeper, barrels, dormer, paving, steps, pyramid } from './build2.js';
import { stil, wand, stueck, dunkel, boxentuer, scheunentor, heuluke, streu, fluegel, angel, rahmen, bar, holz, steinig, misthaufen, gabel, hofdach, rampe, sohle, kugel, kiesel, eimer, heu, heuhaufen, traenke, raufe, schubkarre, sprossen, obstkorb, taube, storchennest, hackklotz, wandwerkzeug, HEU, STROH, WEISS, WASSER } from './hof-teile.js';
const { PAL, IRON, DARK } = P;
const Q = Math.PI / 2;
// Haus in Trauflage. F: Mitte, L entlang x. mats, ops, fen je Seite: vorn, rechts, hinten, links
function haus(g, F, { L, D, h, st, r, mats, ops = [[], [], [], []], fen = [0, 0, 0, 0], dach = {}, laden = null, frei = [null, null, null, null], w = [1, 1, 1, 1], sill = 1, gr = [0.6, 0.62], box = 0, y = 0, ecken = true, gm = null }) {
  const S = rectSides(F, L / 2, D / 2, y);
  S.forEach((m, i) => w[i] && wand(g, m, h, st, r, { mat: mats[i], ops: ops[i], fen: fen[i], laden, frei: frei[i] || (() => true), sill, gr, box, ecken }));
  const top = gm || mats[1],
    RF = hofdach(g, F, {
      L,
      D: D / 2,
      y: y + h,
      p: 1.05,
      kind: st.rk,
      col: st.rc,
      mat: top === 'ziegel' ? 'stein' : top,
      pc: top === 'stein' ? st.sc : top === 'ziegel' ? st.bc : top === 'holz' ? st.wc : st.pc,
      tc: st.tc,
      seed: r.i(1e6),
      style: st.bs,
      winr: 0,
      gable: st.rk === 'stroh' && st.gb !== 3 ? 0 : st.gb,
      sag: st.rk === 'stroh' ? 0 : r.r(0, 0.09),
      ov: st.rk === 'stroh' ? 0.6 : 0.5,
      ...dach,
    });
  return { S, RF };
}
// Reihe von n Öffnungen in der Mitte einer Wand
const reihe = (L, n, w, h, x = {}) => [...Array(n)].map((_, i) => ({ u: (L * (i + 0.5)) / n, v: 0, w, h, ...x }));
const aussen = (ctx, m, L) => (u) => !ctx.hit(...m.at(u, 1.4, 0.7));
// Dachreiter mit Glocke oder Lüftung
function reiter(g, F, RF, st, r, x = 0) {
  const y = RF.ridge - 0.35,
    w = 0.42,
    f = F.sub(x, y, 0);
  holz(g, () => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(f, a * w, 0, b * w, 0.13, 1.15, 0.13, vary(r, st.tc, 0.1));
    for (const m of rectSides(f, w, w, 0)) {
      g.hx(m, 0, 2 * w, 0.95, 1.1, -0.06, 0.06, vary(r, st.tc, 0.1));
      for (let k = 0; k < 3; k++) g.hx(m, 0, 2 * w, 0.18 + k * 0.17, 0.3 + k * 0.17, -0.04, 0.04, vary(r, st.wc, 0.14));
    }
  });
  g.sphere(f.p(0, 0.78, 0), 0.14, 0.15, 0.14, hex(0xb8892e), 0, 8, 5);
  pyramid(g, f, w + 0.24, 1.08, 0.95, st, r);
  P.vane(g, f, 0, 2.05, 0, r);
}
// ---------- Stall ----------
export function stall(g, F, it, ctx, st, r) {
  const { w, d } = it,
    art = it.tier || 'pferd',
    fa = it.form ?? r.p(w < d * 0.95 ? ['giebel', 'giebel', 'fach'] : ['laube', 'fach', 'traufe', 'laube', 'giebel']),
    form = fa === 'giebel' && w > 8.5 ? 'traufe' : fa === 'laube' && d < 4.2 ? 'traufe' : fa,
    stein = it.mat || (st.stone ? r.p(['stein', 'stein', 'ziegel', 'putz']) : r.p(['putz', 'holz', 'stein'])),
    arch = stein !== 'holz' && r.is(0.45),
    oh = 2.3,
    luke = r.is(0.7),
    aus = {};
  let RF, S, H = 2.75, G2 = F;
  if (form === 'giebel') {
    // Giebel nach vorn: Heuluke über den Boxen
    G2 = F.sub(0, 0, 0, -Q);
    const n = Math.max(1, Math.floor((w - 0.7) / 1.85)),
      sm = Math.max(1, Math.floor((d - 1) / 2.4)),
      so = r.is(0.6) ? reihe(d, sm, 1.15, oh, { arch }) : [];
    ({ RF, S } = haus(g, G2, { L: d, D: w, h: H, st, r, mats: [stein, stein, stein, stein], ops: [so, reihe(w, n, 1.2, oh, { arch }), [], []], fen: [so.length ? 0 : 0.8, 0, 0.7, 0.5], frei: rectSides(G2, d / 2, w / 2, 0).map((m) => aussen(ctx, m)), dach: { p: clamp(5.6 / w, 0.85, 1.3), ox: 0.65 }, gm: r.is(0.4) ? 'fach' : null }));
    for (const o of reihe(w, n, 1.2, oh, { arch })) boxentuer(g, S[1], o, st, r, art);
    for (const o of so) boxentuer(g, S[0], o, st, r, art);
    if (w > 3.6) heuluke(g, S[1], w / 2, H + 0.35, st, r, { w: Math.min(1.1, w * 0.2), h: Math.min(1.15, RF.H * 0.35) });
    aus.front = S[1];
    aus.tuer = reihe(w, n, 1.2, oh);
  } else {
    const kn = form === 'fach' ? 1.15 : 0, // Kniestock aus Fachwerk
      lb = form === 'laube' ? clamp(d * 0.24, 1.15, 1.6) : 0,
      n = Math.max(1, Math.floor((w - 0.5) / 2.05)),
      B = F.sub(0, 0, -lb / 2),
      D = d - lb,
      op = reihe(w, n, 1.22, oh, { arch });
    H = kn ? 2.55 : 2.75;
    const W = rectSides(B, w / 2, D / 2, 0),
      se = r.is(0.5) ? [{ u: D / 2, v: 0, w: 1.15, h: 2.15, arch }] : [];
    if (kn) {
      W.forEach((m, i) => wand(g, m, H, st, r, { mat: stein, ops: i ? (i === 1 ? se : []) : op, fen: i ? 0.7 : 0, frei: aussen(ctx, m), ecken: true }));
      const u = rectSides(B, w / 2 + 0.06, D / 2 + 0.06, H),
        lk = n > 1 ? [{ u: w * (n % 2 ? 0.5 : 0.25), v: 0.13, w: 0.95, h: 0.85 }] : [];
      u.forEach((m, i) => {
        g.hx(m, -0.05, m.L + 0.05, -0.1, 0.12, -0.2, 0.1, vary(r, st.tc, 0.1));
        wand(g, m, kn, st, r, { mat: 'fach', ops: i ? [] : lk, rand: false });
      });
      for (const o of lk) heuluke(g, u[0], o.u, o.v, st, r, { w: o.w, h: o.h, kran: false });
      RF = hofdach(g, B, { L: w + 0.12, D: D / 2 + 0.06, y: H + kn, p: r.r(0.8, 1), ov: 0.6, kind: st.rk, col: st.rc, mat: 'fach', pc: st.pc, tc: st.tc, seed: r.i(1e6), style: st.bs, winr: 0, gable: st.rk === 'stroh' ? 3 : st.gb, hip: r.p([0, 0, 0.42]) });
      S = W;
    } else if (lb) {
      // Laubengang: das Dach läuft vorn über die Pfosten
      wand(g, W[0], H, st, r, { mat: stein, ops: op });
      wand(g, W[2], H, st, r, { mat: stein, fen: 0.7, frei: aussen(ctx, W[2]) });
      const FS = rectSides(F, w / 2, d / 2, 0);
      for (const e of [1, 3]) wand(g, W[e], H, st, r, { mat: stein, ops: e === 1 ? se : [], fen: 0.6, frei: aussen(ctx, W[e]) });
      RF = hofdach(g, F, { L: w, D: d / 2, y: H, p: clamp(6.2 / d, 0.8, 1.15), ov: 0.45, kind: st.rk, col: st.rc, mat: 'holz', pc: st.wc, tc: st.tc, seed: r.i(1e6), style: st.bs, winr: 0, gable: st.rk === 'stroh' ? 0 : st.gb, hip: r.p([0, 0.42, 0]) });
      holz(g, () => {
        const k = n + 1,
          z = d / 2 - 0.14;
        g.box(F, 0, H - 0.2, z, w + 0.1, 0.24, 0.2, vary(r, st.tc, 0.1));
        g.box(F, 0, H - 0.04, (z + W[0].at(0, 0, 0)[1] * 0 + D / 2 - lb / 2) / 2, w - 0.1, 0.04, lb, vary(r, st.wc.map((v) => v * 0.7), 0.1));
        for (let i = 0; i < k; i++) {
          const x = lerp(-w / 2 + 0.12, w / 2 - 0.12, i / (k - 1));
          g.box(F, x, 0.12, z, 0.19, H - 0.3, 0.19, vary(r, st.tc, 0.1));
          steinig(g, () => g.box(F, x, -0.3, z, 0.36, 0.46, 0.36, P.stoneC(r, st.lt, 0.4)));
          for (const e of [-1, 1]) if (i + e >= 0 && i + e < k) bar(g, F.p(x + e * 0.08, H - 0.78, z), F.p(x + e * 0.6, H - 0.14, z), 0.11, 0.11, vary(r, st.tc, 0.1));
          bar(g, F.p(x, H - 0.1, z), F.p(x, H - 0.1, z - lb), 0.13, 0.13, vary(r, st.tc, 0.1));
        }
      });
      paving(g, F, -w / 2, w / 2, d / 2 - lb, d / 2, 0.03, st.lt, r, 0.7);
      S = W;
    } else {
      const lk = [];
      ({ RF, S } = haus(g, F, { L: w, D: d, h: H, st, r, mats: [stein, stein, stein, stein], ops: [op, se, lk, []], fen: [0, 0.5, 0.7, 0.6], frei: W.map((m) => aussen(ctx, m)), dach: { p: clamp(6 / d, 0.95, 1.35), hip: r.p([0, 0, 0.42, 1]) }, gm: r.is(0.45) ? 'fach' : null }));
      // Heugaube über der Mitte
      if (luke && RF.H > 2.2) gaube(g, F, RF, n % 2 ? 0 : (-w / n) * 0.5, d / 2, st, r);
    }
    for (const o of op) boxentuer(g, S[0], o, st, r, art);
    for (const o of se) boxentuer(g, S[1], o, st, r, art);
    aus.front = S[0];
    aus.tuer = op;
    aus.vor = lb;
    G2 = B;
  }
  if (r.is(0.35)) reiter(g, form === 'laube' ? F : G2, RF, st, r, r.r(-0.12, 0.12) * w);
  else if (r.is(0.3) && RF.re > 1) storchennest(g, (form === 'laube' ? F : G2).p(RF.re * 0.8, RF.ridge + 0.05, 0), r);
  // Laterne und Hufeisen zwischen den Türen
  const t = aus.tuer,
    m = aus.front;
  if (t.length > 1) {
    P.lantern(g, m, (t[0].u + t[1].u) / 2, 1.75, r);
    if (t.length > 2) wandwerkzeug(g, m, (t[1].u + t[2].u) / 2, 1.55, r);
  }
  for (const o of t) streu(g, m, o.u, 1.1, r, 7);
  if (r.is(0.4)) P.ivy(g, S[3], S[3].L, H, r, r.is(0.4), []);
  aus.RF = RF;
  g.out.top = F.y + RF.ridge + 0.5;
  g.out.door = m.at(t[0].u, 0, 1);
  return aus;
}
// Gaube mit Heuluke auf der Traufseite
function gaube(g, F, RF, x, z0, st, r) {
  const w = 0.75,
    z = z0 - 0.05,
    yb = RF.at(x, z) - 0.25,
    h = 1.55,
    m = wallMap(F, x - w, z, x + w, z, yb);
  P.boards(g, m, 2 * w, -0.1, h, [], st.wc, r);
  for (const e of [-1, 1]) {
    const a = wallMap(F, x + e * w, z - (e > 0 ? 0 : 1.7), x + e * w, z - (e > 0 ? 1.7 : 0), yb);
    P.boards(g, a, 1.7, -0.1, h, [], st.wc, r);
  }
  holz(g, () => { for (const u of [0, 2 * w]) g.hx(m, u - 0.08, u + 0.08, -0.15, h, -0.08, 0.09, st.tc); });
  hofdach(g, F.sub(x, 0, z - 0.95, Q), { L: 2.1, D: w, y: yb + h, p: 0.95, ov: 0.26, ox: 0.35, kind: st.rk, col: st.rc, mat: 'holz', pc: st.wc, tc: st.tc, seed: r.i(1e6), winr: 0, ends: [0, 1] });
  heuluke(g, m, w, 0.3, st, r, { w: 0.85, h: 0.95 });
}
// ---------- Scheune ----------
export function scheune(g, F, it, ctx, st, r) {
  const { w, d } = it,
    f0 = it.form ?? r.p(w < d * 0.95 ? ['giebel'] : ['quer', 'remise', 'quer', 'giebel', 'remise']),
    form = f0 === 'giebel' && w > 9 ? 'quer' : f0 === 'remise' && w < 6.4 ? 'quer' : f0,
    unten = it.mat || r.p(['stein', 'holz', 'fach', 'stein', 'ziegel']),
    H = clamp(3.1 + (w * d) / 90, 3.2, 4.1);
  if (st.ms === 2 && w > 13) st = { ...st, ms: 0 }; // lange Wände aus größeren Steinen
  let RF, S, G2 = F, m, tor;
  if (form === 'giebel') {
    G2 = F.sub(0, 0, 0, -Q);
    tor = { u: w / 2, v: 0, w: clamp(w * 0.5, 1.9, 3.1), h: 2.95, arch: unten !== 'holz' && unten !== 'fach' && r.is(0.6) };
    const so = [{ u: d * 0.5, v: 0, w: 1.1, h: 2.1 }];
    ({ RF, S } = haus(g, G2, { L: d, D: w, h: H, st, r, mats: [unten, unten, unten, unten], ops: [d > 5 ? so : [], [tor], [], []], fen: [0, 0, 0.45, 0.4], sill: 1.7, gr: [0.5, 0.5], frei: rectSides(G2, d / 2, w / 2, 0).map((k) => aussen(ctx, k)), dach: { p: clamp(7 / w, 0.95, 1.35), ox: 0.7, hip: r.p([0, 0.42, 0]) }, gm: r.is(0.6) ? 'holz' : null }));
    m = S[1];
    if (d > 5) fluegel(g, angel(S[0], d / 2 - 0.55, 0.04, 1, 0, -0.06), 1, 1.08, 2.04, r, st.tor, st.hell);
    if (d > 5) dunkel(g, S[0], d / 2, 0, 1.1, 2.1, 0.2);
    heuluke(g, m, w / 2, H + 0.3, st, r, { w: 1.05, h: Math.min(1.2, RF.H * 0.34) });
  } else {
    const re = form === 'remise' ? clamp(w * 0.36, 2.6, 4.6) : 0,
      sd = it.spiegel ? -1 : 1,
      B = F.sub((-sd * re) / 2, 0, 0),
      L = w - re,
      W = rectSides(B, L / 2, d / 2, 0);
    tor = { u: L * (re ? 0.5 : r.p([0.5, 0.5, 0.36, 0.64])), v: 0, w: clamp(L * 0.42, 2, 3.2), h: 2.95, arch: unten !== 'holz' && unten !== 'fach' && r.is(0.5) };
    const nt = L > 7.5 && !re ? [{ u: tor.u > L / 2 ? L * 0.17 : L * 0.83, v: 0, w: 1.05, h: 2.1 }] : [];
    W.forEach((k, i) => wand(g, k, H, st, r, { mat: unten, ops: i ? [] : [tor, ...nt], fen: i ? 0.45 : 0.3, sill: 1.75, gr: [0.5, 0.5], frei: aussen(ctx, k) }));
    RF = hofdach(g, F, { L: w, D: d / 2, y: H, p: clamp(7 / d, 0.95, 1.35), ov: st.rk === 'stroh' ? 0.65 : 0.55, kind: st.rk, col: st.rc, hip: r.p([0, 0.42, 0.42, 1]), mat: unten === 'fach' ? 'fach' : 'holz', pc: unten === 'fach' ? st.pc : st.wc, tc: st.tc, seed: r.i(1e6), style: st.bs, winr: 0, sag: st.rk === 'stroh' ? 0 : 0.08, gable: st.rk === 'stroh' ? 3 : st.gb });
    for (const o of nt) {
      dunkel(g, W[0], o.u, 0, o.w, o.h, 0.2);
      fluegel(g, angel(W[0], o.u - 0.52, 0.04, 1, 0, -0.06), 1, 1.02, 2.04, r, st.tor, st.hell);
    }
    m = W[0];
    S = W;
    if (re) {
      // Remise: offene Wagenhalle unter demselben Dach
      const E = F.sub(sd * (w / 2 - re / 2), 0, 0),
        R4 = rectSides(E, re / 2, d / 2, 0);
      wand(g, R4[2], H, st, r, { mat: 'holz' });
      wand(g, R4[sd > 0 ? 1 : 3], H, st, r, { mat: 'holz', fen: 0.4, sill: 1.75, gr: [0.5, 0.5], frei: aussen(ctx, R4[sd > 0 ? 1 : 3]) });
      const n = re > 3.6 ? 3 : 2;
      holz(g, () => {
        g.box(E, 0, H - 0.22, d / 2 - 0.12, re, 0.26, 0.22, vary(r, st.tc, 0.1));
        for (let i = 0; i < n; i++) {
          const x = lerp(-re / 2 + 0.1, re / 2 - 0.1, i / (n - 1));
          g.box(E, x, -0.2, d / 2 - 0.12, 0.22, H, 0.22, vary(r, st.tc, 0.1));
          for (const e of [-1, 1]) if (i + e >= 0 && i + e < n) bar(g, E.p(x + e * 0.08, H - 0.95, d / 2 - 0.12), E.p(x + e * 0.72, H - 0.18, d / 2 - 0.12), 0.13, 0.13, vary(r, st.tc, 0.1));
        }
        for (let z = -d / 2 + 0.4; z < d / 2; z += 0.9) g.box(E, 0, H - 0.12, z, re, 0.13, 0.13, vary(r, st.tc, 0.12));
      });
      for (let i = 0; i < 80; i++) heu(g, E.p(r.r(-0.45, 0.45) * re, 0.035, r.r(-0.45, 0.45) * d), [0, 1, 0], r, STROH);
      // Wagen, Holz, Leiter
      DECO.cart(g, sfr(E.sub(0, 0.02, -d * 0.05, 0), Math.min(0.95, re / 3)), r);
      const lg = E.sub(0, 0, -d / 2 + 0.55);
      mini.logs(g, lg.sub(0.7, 0, 0), r);
      mini.logs(g, lg.sub(-0.75, 0, 0), r);
      if (re > 3.4) heuhaufen(g, sfr(E.sub(sd * (re / 2 - 0.8), 0, d / 2 - 1.1), 0.75), r);
    }
    if (r.is(0.55) && RF.H > 2.4 && (!re || L > 4)) gaube(g, F, RF, (re ? (-sd * re) / 2 : 0) + tor.u - L / 2, d / 2, st, r);
  }
  scheunentor(g, m, tor, st, r, it.zu ? 0 : undefined);
  if (r.is(0.35) && RF.re > 1) storchennest(g, G2.p(RF.re * (r.is(0.5) ? 0.75 : -0.75), RF.ridge + 0.05, 0), r);
  else if (r.is(0.3)) reiter(g, G2, RF, st, r);
  P.lantern(g, m, tor.u + tor.w / 2 + 0.45, 2, r);
  g.out.top = F.y + RF.ridge + 0.5;
  g.out.door = m.at(tor.u, 0, 1);
  return { front: m, tuer: [tor], RF };
}
// ---------- Hühnerhaus ----------
export function huehnerhaus(g, F, it, ctx, st, r) {
  const w = Math.min(it.w, 4.6),
    d = Math.min(it.d, 3.2),
    form = it.form ?? r.p(['stelze', 'stein', 'wagen', 'stelze']),
    loch = (m, u, v) => {
      // Schlupfloch mit Schieber
      g.hx(m, u - 0.19, u + 0.19, v, v + 0.42, -0.02, 0.035, DARK);
      rahmen(g, m, { u, v, w: 0.38, h: 0.42 }, st, r, { t: 0.07, o: 0.08 });
      holz(g, () => g.hx(m, u - 0.18, u + 0.18, v + 0.34, v + 0.72, 0.045, 0.075, vary(r, st.tor, 0.1)));
    },
    leiter = (a, b) => {
      holz(g, () => {
        bar(g, a, b, 0.34, 0.05, vary(r, PAL.wood[2], 0.1));
        for (let i = 1; i < 8; i++) {
          const p = [0, 1, 2].map((j) => lerp(a[j], b[j], i / 8)),
            f = new Frame(p[0], p[1] + 0.03, p[2], F.r);
          g.box(f, 0, 0, 0, Math.abs(Math.cos(Math.atan2(b[0] - a[0], b[2] - a[2]) - F.r)) > 0.7 ? 0.34 : 0.05, 0.04, Math.abs(Math.cos(Math.atan2(b[0] - a[0], b[2] - a[2]) - F.r)) > 0.7 ? 0.05 : 0.34, vary(r, PAL.wood[1], 0.12));
        }
      });
    };
  let RF, y = 0, S;
  if (form === 'stein') {
    const mat = r.p(['stein', 'putz', 'ziegel']),
      dw = 0.8;
    base(g, F, w, d, ctx.ymin, F.y, st.sc, r);
    ({ RF, S } = haus(g, F, { L: w, D: d, h: 1.95, st, r, mats: [mat, mat, mat, mat], ops: [[{ u: w - 0.8, v: 0, w: dw, h: 1.7 }], [], [], []], fen: [0, 0.7, 0.6, 0.7], sill: 0.95, gr: [0.45, 0.42], dach: { p: 1.05, ov: 0.42, ox: 0.35, hip: r.p([0, 0.42]) } }));
    fluegel(g, angel(S[0], w - 0.8 - dw / 2, 0.04, 1, 0, -0.06), 1, dw - 0.03, 1.62, r, st.tor, st.hell);
    dunkel(g, S[0], w - 0.8, 0, dw, 1.7, 0.2);
    const n = w > 3 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const u = 0.55 + i * 0.75;
      loch(S[0], u, 0.62);
      leiter(S[0].at(u, 0.02, 1.15), S[0].at(u, 0.63, 0.06));
    }
  } else {
    const wag = form === 'wagen',
      L = wag ? Math.min(w - 0.5, 3.4) : w,
      D = wag ? Math.min(d, 2) : d - 0.2;
    y = wag ? 0.78 : 0.95;
    holz(g, () => {
      if (!wag) {
        const nx = L > 3 ? 3 : 2;
        for (let i = 0; i < nx; i++)
          for (const e of [-1, 1]) {
            const x = lerp(-L / 2 + 0.14, L / 2 - 0.14, i / (nx - 1)),
              z = e * (D / 2 - 0.14),
              p = F.p(x, 0, z),
              hy = ctx.h(p[0], p[2]) - F.y;
            steinig(g, () => g.box(F, x, hy - 0.3, z, 0.34, 0.42, 0.34, P.stoneC(r, st.sc, 0.5)));
            g.box(F, x, hy + 0.1, z, 0.16, y - hy - 0.1, 0.16, vary(r, st.tc, 0.12));
            if (i + 1 < nx) bar(g, F.p(x, hy + 0.2, z), F.p(x + (L - 0.28) / (nx - 1), y - 0.08, z), 0.07, 0.09, vary(r, st.tc, 0.12));
          }
      } else {
        for (const x of [-L * 0.3, L * 0.3]) for (const e of [-1, 1]) mini.wheel(g, F.sub(x, -0.02, e * (D / 2 - 0.02)), r, 0.42);
        for (const x of [-L * 0.3, L * 0.3]) g.box(F, x, 0.34, 0, 0.14, 0.14, D, vary(r, st.tc, 0.1));
        for (const e of [-0.12, 0.12]) bar(g, F.p(-L / 2, 0.62, e * 2), F.p(-L / 2 - 1.05, 0.22, e * 0.4), 0.09, 0.09, vary(r, PAL.wood[1], 0.1));
        for (const z of [-0.6, 0.6]) g.box(F, 0, 0.5, z * D * 0.5, L, 0.14, 0.13, vary(r, st.tc, 0.1));
      }
      g.box(F, 0, y - 0.13, 0, L + 0.1, 0.14, D + 0.1, vary(r, st.tc, 0.1));
    });
    ({ RF, S } = haus(g, F, { L, D, h: 1.35, y, st: { ...st, wc: r.is(0.5) ? mixc(st.pt, st.wc, 0.35) : st.wc }, r, mats: ['holz', 'holz', 'holz', 'holz'], fen: [0, 0.8, 0.7, 0.8], sill: 0.6, gr: [0.42, 0.4], laden: r.is(0.5) ? st.pt : null, dach: { p: 1, ov: 0.35, ox: 0.3, gable: 3 } }));
    fluegel(g, angel(S[0], L - 1, 0.02, 1, 0, 0.06), 1, 0.72, 1.18, r, st.tor, st.hell);
    const n = L > 2.7 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const u = 0.45 + i * 0.7;
      loch(S[0], u, 0.06);
      if (!i) leiter(S[0].at(u, 0.03 - y, 1.5), S[0].at(u, 0.05, 0.06));
      else holz(g, () => g.hx(S[0], u - 0.4, u + 0.4, -0.08, 0, 0.02, 0.36, vary(r, PAL.wood[2], 0.1)));
    }
    // Legenester außen an der Seite
    const m = S[1];
    if (D > 1.4)
      holz(g, () => {
        g.hx(m, 0.2, D - 0.2, 0.08, 0.5, 0.03, 0.42, vary(r, st.wc, 0.1));
        g.hex8([m.at(0.14, 0.5, 0.5), m.at(D - 0.14, 0.5, 0.5), m.at(D - 0.14, 0.72, 0.03), m.at(0.14, 0.72, 0.03), m.at(0.14, 0.55, 0.52), m.at(D - 0.14, 0.55, 0.52), m.at(D - 0.14, 0.77, 0.03), m.at(0.14, 0.77, 0.03)], vary(r, st.tor, 0.1));
      });
  }
  if (r.is(0.7)) P.vane(g, F, RF.re * 0.6, RF.ridge + 0.1, 0, r);
  g.out.top = F.y + RF.ridge + 0.6;
  g.out.door = S[0].at(S[0].L - 0.7, 0, 1);
  return { front: S[0], tuer: [{ u: S[0].L - 0.7, w: 0.8 }], RF };
}
// ---------- Schweinestall ----------
export function schweinehaus(g, F, it, ctx, st, r) {
  const { w, d } = it,
    form = it.form ?? r.p(['pult', 'sattel', 'rund', 'sattel']),
    mat = it.mat || r.p(['stein', 'putz', 'fach', 'ziegel', 'stein']),
    n = Math.max(1, Math.floor((w - 0.3) / 1.65)),
    op = reihe(w, n, 0.95, 1.25, { arch: form === 'rund' && mat !== 'fach' }),
    S = rectSides(F, w / 2, d / 2, 0);
  let top;
  if (form === 'pult') {
    const h1 = 1.85,
      h2 = 2.85;
    wand(g, S[0], h1, st, r, { mat, ops: op });
    wand(g, S[2], h2, st, r, { mat, fen: 0.7, sill: 1.5, gr: [0.5, 0.4], frei: aussen(ctx, S[2]) });
    for (const e of [1, 3]) {
      wand(g, S[e], h1, st, r, { mat, fen: 0 });
      // schräges Stück aus Brettern
      const m = S[e],
        k = Math.round(d / 0.24);
      holz(g, () => {
        for (let i = 0; i < k; i++) {
          const a = (i * d) / k,
            b = ((i + 1) * d) / k,
            y = (u) => h1 + (h2 - h1) * (e === 1 ? u / d : 1 - u / d);
          g.hq(m, a + 0.006, b - 0.006, a + 0.006, b - 0.006, h1 - 0.05, Math.min(y(a), y(b)), -0.05, 0.03 + r() * 0.015, vary(r, st.wc, 0.14));
          g.hx(m, a, b, h1 - 0.05, Math.max(y(a), y(b)), -0.09, -0.04, DARK);
        }
        g.hx(m, 0, d, h1 - 0.09, h1 + 0.05, -0.05, 0.07, st.tc);
      });
    }
    const B = wallMap(F, -w / 2 - 0.35, -d / 2 - 0.3, w / 2 + 0.35, -d / 2 - 0.3, 0);
    lean(g, B, 0, w + 0.7, h2 + 0.22, h1 - 0.1, d + 0.85, { ...st, rk: st.rk === 'stroh' ? 'schindel' : st.rk, rc: st.rk === 'stroh' ? PAL.schindel[1] : st.rc }, r);
    holz(g, () => { for (let x = -w / 2 + 0.1; x <= w / 2; x += 0.8) bar(g, F.p(x, h2 - 0.02, -d / 2 - 0.2), F.p(x, h1 - 0.12, d / 2 + 0.42), 0.09, 0.11, vary(r, st.tc, 0.1)); });
    top = h2 + 0.5;
  } else {
    const { RF } = haus(g, F, { L: w, D: d, h: 1.95, st, r, mats: [mat, mat, mat, mat], ops: [op, [], [], []], fen: [0, 0.6, 0.7, 0.6], sill: 1, gr: [0.5, 0.42], frei: S.map((m) => aussen(ctx, m)), dach: { p: r.r(0.85, 1.1), ov: 0.45, hip: form === 'rund' ? 1 : r.p([0, 0.42]) }, gm: r.is(0.5) ? 'holz' : null });
    top = RF.ridge + 0.4;
    if (r.is(0.4)) reiter(g, F, RF, st, r);
  }
  for (const o of op) {
    dunkel(g, S[0], o.u, 0, o.w, o.h, 0.75);
    const auf = r.is(0.7) ? 1.7 + r() * 0.7 : 0;
    fluegel(g, angel(S[0], o.u - o.w / 2, 0.05, 1, -auf, auf ? 0.13 : -0.05), 1, o.w - 0.03, o.arch ? 0.85 : o.h - 0.08, r, st.tor, st.hell);
    streu(g, S[0], o.u, 0.9, r, 14);
  }
  g.out.top = F.y + top;
  g.out.door = S[0].at(op[0].u, 0, 1);
  return { front: S[0], tuer: op };
}
// ---------- Brot und Backhaus ----------
export function brot(g, f, r, art = r.i(3)) {
  const c = vary(r, r.p([hex(0xb9732f), hex(0xc98840), hex(0x9a5a26)]), 0.12),
    hell = hex(0xe6c58c);
  if (art === 0) {
    g.sphere(f.p(0, 0.075, 0), 0.17, 0.1, 0.17, c, 0, 9, 6);
    for (const e of [-0.05, 0.05]) {
      bar(g, f.p(-0.1, 0.165, e), f.p(0.1, 0.165, e), 0.018, 0.016, hell);
      bar(g, f.p(e, 0.165, -0.1), f.p(e, 0.165, 0.1), 0.018, 0.016, hell);
    }
  } else if (art === 1) {
    g.sphere(f.p(0, 0.075, 0), 0.24, 0.085, 0.115, c, 0, 9, 6);
    for (const e of [-0.12, -0.04, 0.04, 0.12]) bar(g, f.p(e - 0.03, 0.15 - Math.abs(e) * 0.09, -0.05), f.p(e + 0.03, 0.15 - Math.abs(e) * 0.09, 0.05), 0.02, 0.016, hell);
  } else {
    g.arc({ at: (u, v, o) => f.p(u, o, v) }, 0, 0, 0.07, 0.16, 0, TAU, 9, 0, 0.09, c);
  }
}
// Brett voller Brote, L entlang x
export function brotbrett(g, f, L, r, leinen = r.is(0.5)) {
  holz(g, () => {
    g.box(f, 0, -0.05, 0, L, 0.05, 0.46, vary(r, PAL.wood[2], 0.1));
    for (const x of [-1, 1]) for (const z of [-0.18, 0.18]) if (f.y !== undefined) g.box(f, x * (L / 2 - 0.08), -0.78, z, 0.07, 0.74, 0.07, vary(r, PAL.wood[1], 0.1));
  });
  if (leinen) g.box(f, 0, 0, 0, L * 0.94, 0.014, 0.4, vary(r, hex(0xeee6d2), 0.05));
  const n = Math.floor(L / 0.46);
  for (let i = 0; i < n; i++) brot(g, f.sub(((i + 0.5) / n - 0.5) * L * 0.94, 0.01, r.r(-0.05, 0.05), r.r(-0.3, 0.3)), r);
}
// Ofenloch in einer Wand: Steinbogen, Glut, Bank
function ofenloch(g, m, u, st, r, v = 0.95, w = 0.85) {
  const A = P.mkArch(w);
  g.hx(m, u - w / 2, u + w / 2, v, v + 0.34, -0.62, -0.55, DARK);
  g.hx(m, u - w / 2 + 0.02, u + w / 2 - 0.02, v + 0.02, v + A.rise * 0.62 + 0.12, 0.012, 0.02, DARK);
  g.hx(m, u - w * 0.36, u + w * 0.36, v + 0.03, v + 0.13, 0.02, 0.05, hex(0xff6a18), K.fire);
  for (let i = 0; i < 14; i++) g.leaf(m.at(u + r.r(-0.32, 0.32) * w, v + 0.14 + r() * 0.22, 0.05), 0.2, [0, 0.4, 1], r.p([hex(0xffa028), hex(0xff6a12), hex(0xffd45a)]), K.fire);
  g.arc(m, u, v, 0, w / 2, 0, Math.PI, 7, 0.0, 0.018, DARK);
  A.ring(g, m, u, v, 0.22, 0, 0.16, () => P.stoneC(r, mixc(st.bc, st.lt, 0.3), 0.6));
  steinig(g, () => {
    g.hx(m, u - w / 2 - 0.4, u + w / 2 + 0.4, v - 0.16, v, -0.05, 0.42, P.stoneC(r, st.lt, 0.4));
    for (const e of [-1, 1]) g.hx(m, u + e * (w / 2 + 0.12) - 0.13, u + e * (w / 2 + 0.12) + 0.13, -0.2, v - 0.16, 0, 0.32, P.stoneC(r, st.sc, 0.5));
  });
  // Aschenloch
  g.hx(m, u - 0.24, u + 0.24, 0.12, 0.5, 0.01, 0.03, DARK);
  g.out.lamps.push([...((p) => [p[0], p[2]])(m.at(u, 0, 1)), 4.5]);
  g.out.fire.push([...m.at(u, v + 0.25, 0.25), 1]);
}
// Backschieber an der Wand
function schieber(g, a, b, r) {
  g.tube(a, b, 0.024, vary(r, PAL.wood[2], 0.1), 5);
  const d = [0, 1, 2].map((i) => b[i] - a[i]),
    l = hyp(...d);
  bar(g, b, b.map((v, i) => v + (d[i] / l) * 0.46), 0.3, 0.03, vary(r, PAL.wood[2], 0.1));
}
export function backhaus(it, ctx) {
  const g = new ctx.G(it.seed),
    r = rng(it.seed, 5),
    st = stil(it, ['ziegel', 'ziegel', 'stroh', 'schindel']),
    F = new Frame(it.x, sohle(it, ctx), it.z, it.rot || 0),
    { w, d } = it,
    form = it.form ?? ['giebel', 'kuppel', 'fach'][rng(it.seed, 6).i(3)],
    mat = it.mat || r.p(['stein', 'stein', 'putz']);
  g.fm = st.fm;
  base(g, F, w, d, ctx.ymin, F.y, st.sc, r);
  let RF, f = F, m;
  const kamin = (E, x, y0, z, hoch) => P.chimney(g, E, x, y0, z, hoch, r, st.ms ? st.bc : st.sc);
  if (form === 'kuppel') {
    // Offene Laube, darunter der runde Lehmofen
    const H = 2.35,
      z = d / 2 - 0.14,
      R = Math.min(w * 0.3, d * 0.3, 1.45),
      E = F.sub(w > d ? -w * 0.14 : 0, 0, -d / 2 + R + 0.35);
    paving(g, F, -w / 2, w / 2, -d / 2, d / 2, 0.02, st.lt, r, 0.62);
    const n = w > 5 ? 3 : 2;
    holz(g, () => {
      for (const e of [-1, 1]) {
        g.box(F, 0, H - 0.18, e * z, w + 0.1, 0.22, 0.2, vary(r, st.tc, 0.1));
        for (let i = 0; i < n; i++) {
          const x = lerp(-w / 2 + 0.14, w / 2 - 0.14, i / (n - 1));
          g.box(F, x, 0, e * z, 0.2, H - 0.1, 0.2, vary(r, st.tc, 0.1));
          for (const s of [-1, 1]) if (i + s >= 0 && i + s < n) bar(g, F.p(x + s * 0.08, H - 0.75, e * z), F.p(x + s * 0.55, H - 0.12, e * z), 0.11, 0.11, vary(r, st.tc, 0.1));
        }
      }
      for (let i = 0; i < n; i++) g.box(F, lerp(-w / 2 + 0.14, w / 2 - 0.14, i / (n - 1)), H - 0.02, 0, 0.18, 0.18, d - 0.1, vary(r, st.tc, 0.1));
    });
    RF = hofdach(g, F, { L: w, D: d / 2, y: H + 0.05, p: clamp(4.6 / d, 0.8, 1.15), ov: 0.45, kind: st.rk, col: st.rc, hip: r.p([0, 1, 0.42]), mat: 'holz', pc: st.wc, tc: st.tc, seed: r.i(1e6), winr: 0, gable: st.gb });
    // Sockel und Kuppel
    const k = { L: TAU * (R + 0.1), round: 1, at: (u, v, o) => E.p(Math.sin(u / (R + 0.1)) * (R + 0.1 + o), v, Math.cos(u / (R + 0.1)) * (R + 0.1 + o)) };
    P.stone(g, k, k.L, 0, 0.8, [], st.sc, r, { row: 0.27, len: 0.45 });
    const c = r.p([hex(0xc9a27a), hex(0xd9cbb2), hex(0xb8835c)]);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 18; j++) {
        const q = (a, b) => ((t, s) => E.p(Math.sin(s) * Math.cos(t) * R, 0.8 + Math.sin(t) * R * 0.92, Math.cos(s) * Math.cos(t) * R))((a / 6) * Q, (b / 18) * TAU);
        g.quad(q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j), c, 0, E.p(0, 0.7, 0));
      }
    const v = wallMap(E, -0.75, R - 0.02, 0.75, R - 0.02, 0);
    P.stone(g, v, 1.5, 0, 1.75, [{ u: 0.75, v: 0.95, w: 0.7, h: 0.62, arch: true }], st.bc, r, { row: 0.2, len: 0.36, t: 0.4 });
    ofenloch(g, v, 0.75, st, r, 0.95, 0.72);
    const oben = RF.at(E.x === F.x ? 0 : 0, -d / 2 + R * 0.7 + 0.35);
    P.stack(g, E, 0, 0.8 + R * 0.75, -R * 0.35, oben - R * 0.75 - 0.3, 0.56, 0.56, r, st.sc);
    kamin(E, 0, oben - 0.2, -R * 0.35, Math.max(1, RF.ridge - oben + 0.75));
    if (w > 3.9) {
      brotbrett(g, F.sub(w / 2 - 0.55, 0.85, -d * 0.1, Q), Math.min(d * 0.6, 2.2), r);
      mini.logs(g, F.sub(w / 2 - 1.35, 0.02, -d / 2 + 0.6), r);
    }
    m = rectSides(F, w / 2, d / 2, 0)[0];
    schieber(g, F.p(-w / 2 + 0.35, 0.05, d / 2 - 0.35), F.p(-w / 2 + 0.2, 2.0, d / 2 - 0.2), r);
    mini.sack(g, F.sub(-w / 2 + 0.5, 0.02, -d * 0.2), r);
    g.out.door = m.at(m.L * 0.5, 0, 0.8);
  } else {
    // Haus mit Giebel zum Weg, der Ofen heizt durch die Giebelwand
    const vor = clamp(d * 0.27, 0.9, 1.5),
      fach = form === 'fach',
      D = d - vor,
      H = 2.35;
    f = F.sub(0, 0, 0, -Q);
    const B = f.sub(-vor / 2, 0, 0),
      S = rectSides(B, D / 2, w / 2, 0),
      uo = w > 3.4 ? w * 0.33 : w / 2,
      tu = w > 3.4 ? [{ u: w * 0.76, v: 0, w: 0.95, h: 2 }] : [],
      wm = fach ? 'fach' : mat;
    S.forEach((k, i) => wand(g, k, H, st, r, { mat: i === 1 && fach ? 'stein' : wm, ops: i === 1 ? tu : i === 0 && !tu.length ? [{ u: D / 2, v: 0, w: 0.95, h: 2 }] : [], fen: i === 1 ? 0 : 0.85, laden: st.shut ? st.pt : null, box: 0.5, frei: aussen(ctx, k) }));
    for (const o of tu) {
      dunkel(g, S[1], o.u, 0, o.w, o.h, 0.5);
      fluegel(g, angel(S[1], o.u - o.w / 2, 0.04, 1, 0, -0.06), 1, o.w - 0.04, 0.98, r, st.tor, st.hell);
      fluegel(g, angel(S[1], o.u - o.w / 2, 1.06, 1, r.is(0.6) ? -2.2 : 0, r.is(0.6) ? 0.12 : -0.06), 1, o.w - 0.04, 0.9, r, st.tor, st.hell);
    }
    if (!tu.length) {
      dunkel(g, S[0], D / 2, 0, 0.95, 2, 0.2);
      fluegel(g, angel(S[0], D / 2 - 0.47, 0.04, 1, 0, -0.06), 1, 0.92, 1.92, r, st.tor, st.hell);
    }
    RF = hofdach(g, f, { L: d, D: w / 2, y: H, p: clamp(4.6 / w, 0.95, 1.4), ov: 0.42, ox: 0.4, kind: st.rk, col: st.rc, hip: [r.p([0, 0.42]), 0], mat: fach ? 'fach' : r.is(0.5) ? 'holz' : mat, pc: fach || mat === 'putz' ? st.pc : st.sc, tc: st.tc, seed: r.i(1e6), style: st.bs, winr: 0, gable: st.gb });
    ofenloch(g, S[1], uo, st, r);
    // Vordach auf Pfosten
    holz(g, () => {
      for (const e of [-1, 1]) {
        g.box(F, e * (w / 2 - 0.12), 0, d / 2 - 0.14, 0.19, H, 0.19, vary(r, st.tc, 0.1));
        bar(g, F.p(e * (w / 2 - 0.16), H - 0.7, d / 2 - 0.14), F.p(e * (w / 2 - 0.75), H - 0.05, d / 2 - 0.14), 0.11, 0.11, vary(r, st.tc, 0.1));
        g.box(F, e * (w / 2 - 0.12), H - 0.12, d / 2 - vor / 2, 0.16, 0.18, vor, vary(r, st.tc, 0.1));
      }
      g.box(F, 0, H - 0.12, d / 2 - 0.14, w, 0.2, 0.2, vary(r, st.tc, 0.1));
    });
    paving(g, F, -w / 2, w / 2, d / 2 - vor, d / 2, 0.02, st.lt, r, 0.6);
    // Backofen buckelt hinten hinaus oder seitlich hoch
    kamin(f, -d * 0.12, RF.at(-d * 0.12, 0) - 0.5, w * 0.12, 1.45);
    schieber(g, S[1].at(uo + 0.75, 0.04, 0.3), S[1].at(uo + 0.68, 1.95, 0.07), r);
    // Backhausbrett unter dem Fenster an der Seite, Holz an der anderen
    const L = Math.min(D - 0.5, 2.4);
    holz(g, () => g.hx(S[2], D / 2 - L / 2, D / 2 + L / 2, 1.88, 1.94, 0, 0.62, vary(r, st.tc, 0.1)));
    for (const e of [-0.5, 0.5]) if (D > 2.6) mini.logs(g, at(S[2], D / 2 + e * 1.6, 0.42), r);
    if (tu.length) brotbrett(g, at(S[1], uo - (w > 4.4 ? 0.1 : 0), vor - 0.32, 0.8), Math.min(w * 0.42, 1.7), r);
    m = S[1];
    if (st.gb !== 1) P.lantern(g, S[1], tu.length ? tu[0].u - 0.72 : uo + 0.7, 1.7, r);
    g.out.door = m.at(tu[0]?.u ?? uo, 0, vor + 0.6);
  }
  // Vor dem Haus: Hackklotz, Mehlsäcke, Bank
  aussenrum(g, F, it, ctx, r, [(e) => hackklotz(g, e, r), (e) => (mini.sack(g, e, r), mini.sack(g, e.sub(0.5, 0, 0.1, 1), r)), (e) => brotbrett(g, e.sub(0, 0.8, 0), 1.35, r), (e) => mini.bench(g, e, r)], it.bank ? 0 : 2);
  g.out.top = F.y + RF.ridge + 1.6;
  (g.out.platz ??= []).push({ k: 'stand', x: g.out.door[0], z: g.out.door[2], a: F.r + Math.PI, e: F.p(0, 0, d / 2 + 2) });
  return g;
}
// Kleinkram an den Ecken vor dem Haus, je auf seinem Boden, nur wo Platz ist
function aussenrum(g, F, it, ctx, r, L, n = 2) {
  const { w, d } = it,
    P4 = [[w / 2 + 0.7, d / 2 - 0.7, Q], [-w / 2 - 0.7, d / 2 - 0.7, -Q], [w / 2 + 0.75, -d / 2 + 1, Q], [-w / 2 - 0.75, -d / 2 + 1, -Q]];
  for (let i = P4.length; i-- > 1; ) {
    const j = r.i(i + 1);
    [P4[i], P4[j]] = [P4[j], P4[i]];
  }
  for (const [x, z, a] of P4) {
    if (n <= 0) return;
    const p = F.p(x, 0, z),
      y = ctx.h(p[0], p[2]);
    if (!ctx.free(p[0], p[2]) || y < 0.1 || Math.abs(y - F.y) > 0.8) continue;
    r.p(L)(new Frame(p[0], y, p[2], F.r + a));
    n--;
  }
}
// ---------- Kelter ----------
// Baumkelter: langer Baum, Spindel, Bottich. L entlang x
function baumkelter(g, f, L, r, st) {
  const c = PAL.timber[r.i(4)],
    x0 = -L / 2,
    xs = L / 2 - 0.45,
    xb = -L * 0.12,
    y = 1.75;
  (g.out.obst ??= []).push([...((p) => [p[0], p[2]])(f.p(xb, 0, 0)), 1]);
  holz(g, () => {
    // Ständer hinten, Baum aus zwei Balken
    for (const e of [-1, 1]) {
      g.box(f, x0 + 0.3, 0, e * 0.42, 0.24, 2.35, 0.24, vary(r, c, 0.1));
      bar(g, f.p(x0 + 0.1, 1.72, e * 0.16), f.p(L / 2, 2.0, e * 0.16), 0.27, 0.34, vary(r, c, 0.12));
      bar(g, f.p(x0 + 0.3, 0.1, e * 0.42), f.p(x0 + 0.95, 1.1, e * 0.42), 0.12, 0.12, vary(r, c, 0.1));
      g.box(f, xs - 0.38, 0, e * 0.55, 0.16, 2.2, 0.16, vary(r, c, 0.1));
    }
    for (const v of [0.05, 1.3, 2.2]) g.box(f, x0 + 0.3, v, 0, 0.28, 0.2, 1.1, vary(r, c, 0.1));
    g.box(f, xs - 0.38, 2.15, 0, 0.2, 0.18, 1.35, vary(r, c, 0.1));
    // Schwelle und Biet
    for (const e of [-1, 1]) g.box(f, xb, 0, e * 0.6, 1.9, 0.26, 0.24, vary(r, c, 0.1));
    for (let i = 0; i < 7; i++) g.box(f, xb + (i - 3) * 0.25, 0.26, 0, 0.24, 0.12, 1.55, vary(r, PAL.wood[0], 0.12));
    for (const m of rectSides(f.sub(xb, 0, 0), 0.88, 0.78, 0.36)) g.hx(m, 0, m.L, 0, 0.16, -0.05, 0.05, vary(r, c, 0.1));
    // Pressklötze
    for (let k = 0; k < 3; k++) g.box(f, xb, 1.28 + k * 0.13, 0, 0.9 - k * 0.12, 0.12, 0.3, vary(r, PAL.wood[k % 3], 0.12));
  });
  // Korb mit Trester
  const n = 16,
    R = 0.62;
  holz(g, () => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        e = f.sub(xb + Math.sin(a) * R, 0.38, Math.cos(a) * R, a);
      g.box(e, 0, 0, 0, 0.19, 0.78, 0.045, vary(r, PAL.wood[2], 0.14));
    }
    g.cyl(f, xb, 1.18, 0, 0.6, 0.6, 0.1, 14, vary(r, c, 0.1));
  });
  for (const v of [0.52, 0.98]) g.cyl(f, xb, v, 0, R + 0.035, R + 0.035, 0.05, 16, IRON, 0, false);
  g.cyl(f, xb, 0.42, 0, 0.56, 0.56, 0.72, 12, hex(0x4a1f3a));
  // Spindel mit Stein
  g.cyl(f, xs, 0.55, 0, 0.1, 0.1, 1.75, 8, vary(r, PAL.wood[2], 0.1));
  for (let i = 0; i < 9; i++) g.cyl(f, xs, 1.02 + i * 0.13, 0, 0.125, 0.125, 0.045, 8, PAL.wood[1], 0, false);
  steinig(g, () => {
    g.cyl(f, xs, 0.06, 0, 0.5, 0.46, 0.52, 11, P.stoneC(r, st.sc, 0.4));
    g.cyl(f, xs, 0.52, 0, 0.44, 0.4, 0.08, 11, P.stoneC(r, st.sc, 0.4));
  });
  holz(g, () => { for (const a of [0.5, 0.5 + Q]) bar(g, f.p(xs - Math.sin(a) * 0.75, 0.82, -Math.cos(a) * 0.75), f.p(xs + Math.sin(a) * 0.75, 0.82, Math.cos(a) * 0.75), 0.08, 0.08, vary(r, PAL.wood[1], 0.1)); });
  // Rinne und Bütte mit Most
  g.tube(f.p(xb, 0.42, 0.75), f.p(xb, 0.36, 1.05), 0.05, PAL.wood[1], 5);
  g.tube(f.p(xb, 0.36, 1.04), f.p(xb, 0.24, 1.12), 0.03, hex(0x7a2448), 4);
  buette(g, f.sub(xb, 0, 1.2), r, 0.32, 0.34, hex(0x7a2448));
}
export function buette(g, f, r, R = 0.55, h = 0.7, inhalt = null) {
  const c = vary(r, PAL.wood[r.i(3)], 0.1),
    n = 14;
  holz(g, () => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        b = ((i + 0.94) / n) * TAU,
        q = (t, s, y) => f.p(Math.sin(t) * s, y, Math.cos(t) * s),
        k = vary(r, c, 0.12);
      g.hex8([q(a, R * 0.88 - 0.05, 0), q(b, R * 0.88 - 0.05, 0), q(b, R - 0.05, h), q(a, R - 0.05, h), q(a, R * 0.88, 0), q(b, R * 0.88, 0), q(b, R, h), q(a, R, h)], k);
    }
  });
  for (const t of [0.2, 0.75]) g.cyl(f, 0, h * t, 0, R * lerp(0.88, 1, t) + 0.012, R * lerp(0.88, 1, t + 0.06) + 0.012, 0.045, n, IRON, 0, false);
  g.cyl(f, 0, 0.02, 0, R * 0.84, R * 0.93, h * 0.75, n, inhalt || DARK);
  (g.out.obst ??= []).push([f.x, f.z, R]);
}
const TRAUBE = [hex(0x4a2358), hex(0x5c2a4a), hex(0x9fb04a), hex(0x34284f)];
function traube(g, p, r, c, s = 1) {
  for (let i = 0; i < 7; i++) kugel(g, [p[0] + r.r(-0.05, 0.05) * s, p[1] - i * 0.032 * s, p[2] + r.r(-0.05, 0.05) * s], 0.045 * s, 0.045 * s, 0.045 * s, vary(r, c, 0.15));
}
// Weinstock an einer Wand oder Säule, dann waagerecht über den Türen
function wandwein(g, m, u, L, h, r, tc) {
  let v = 0,
    a = u;
  const leaf = (x, y) => {
    for (let i = 0; i < 6; i++) g.leaf(m.at(x + r.r(-0.3, 0.3), y + r.r(-0.26, 0.26), 0.09 + r() * 0.16), r.r(0.2, 0.32), ((p, q) => [q[0] - p[0], 0.4, q[2] - p[2]])(m.at(x, y, 0), m.at(x, y, 1)), vary(r, r.is(0.12) ? hex(0xb0702c) : hex(0x5f8a30), 0.26));
    if (r.is(0.4)) traube(g, m.at(x + r.r(-0.2, 0.2), y - 0.12, 0.24), r, tc);
  };
  let p = m.at(a, -0.1, 0.12);
  while (v < h) {
    v += 0.3;
    a = u + Math.sin(v * 2.1) * 0.07;
    const q = m.at(a, v, 0.1);
    g.tube(p, q, 0.05 * (1 - v / h / 2), hex(0x5a4632), 5);
    p = q;
    if (v > h * 0.45) leaf(a, v);
  }
  for (const e of [-1, 1])
    for (let x = 0; x < L; x += 0.27) {
      const X = u + e * x;
      if (X < 0.15 || X > m.L - 0.15) break;
      leaf(X, h + Math.sin(X * 1.9) * 0.1);
    }
}
function fassreihe(g, m, u0, u1, r, z = 0.6, doppelt = true) {
  // Liegende Fässer auf Lagerhölzern, Böden nach vorn
  const n = Math.floor((u1 - u0) / 0.92);
  if (n < 1) return;
  holz(g, () => { for (const o of [z - 0.22, z + 0.25]) g.hx(m, u0, u0 + n * 0.92, 0, 0.12, o - 0.07, o + 0.07, vary(r, PAL.timber[1], 0.1)); });
  const eins = (u, v) => {
    const c = vary(r, PAL.wood[r.i(3)], 0.12),
      q = (a, R, o) => m.at(u + Math.sin(a) * R, v + Math.cos(a) * R, o),
      N = 12,
      P5 = [[0.34, z - 0.46], [0.41, z - 0.16], [0.41, z + 0.16], [0.34, z + 0.46]],
      M5 = m.at(u, v, z),
      ring = (R, a, b, c) => { for (let i = 0; i < N; i++) g.quad(q((i / N) * TAU, R, a), q(((i + 1) / N) * TAU, R, a), q(((i + 1) / N) * TAU, R, b), q((i / N) * TAU, R, b), c, 0, M5); };
    holz(g, () => { for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) g.quad(q((i / N) * TAU, ...P5[j]), q(((i + 1) / N) * TAU, ...P5[j]), q(((i + 1) / N) * TAU, ...P5[j + 1]), q((i / N) * TAU, ...P5[j + 1]), vary(r, c, 0.1), 0, M5); });
    // Reifen, vorn mit Kante, dann der Boden aus Dauben
    for (const o of [z - 0.17, z + 0.12]) ring(0.424, o, o + 0.05, IRON);
    ring(0.378, z + 0.33, z + 0.47, IRON);
    const B = (a, R, o) => q(a, R, o);
    for (let i = 0; i < N; i++) g.quad(B((i / N) * TAU, 0.378, z + 0.47), B(((i + 1) / N) * TAU, 0.378, z + 0.47), B(((i + 1) / N) * TAU, 0.325, z + 0.47), B((i / N) * TAU, 0.325, z + 0.47), IRON, 0, M5);
    holz(g, () => {
      for (let i = 0; i < 6; i++) {
        const y = (k) => -0.33 + (k * 0.66) / 6,
          x = (k) => Math.sqrt(Math.max(0, 0.335 ** 2 - y(k) ** 2));
        g.quad(m.at(u - x(i), v + y(i), z + 0.42), m.at(u + x(i), v + y(i), z + 0.42), m.at(u + x(i + 1), v + y(i + 1) - 0.008, z + 0.42), m.at(u - x(i + 1), v + y(i + 1) - 0.008, z + 0.42), vary(r, c, 0.12).map((x) => x * 1.12), 0, M5);
      }
    });
    g.hx(m, u - 0.035, u + 0.035, v - 0.26, v - 0.19, z + 0.42, z + 0.56, PAL.wood[2]);
  };
  for (let i = 0; i < n; i++) eins(u0 + 0.46 + i * 0.92, 0.53);
  if (doppelt) for (let i = 0; i < n - 1; i++) if (r.is(0.75)) eins(u0 + 0.92 + i * 0.92, 1.25);
}
export function kelter(it, ctx) {
  const g = new ctx.G(it.seed),
    r = rng(it.seed, 5),
    st = stil(it, ['ziegel', 'schiefer', 'ziegel', 'schindel']),
    F = new Frame(it.x, sohle(it, ctx), it.z, it.rot || 0),
    { w, d } = it,
    f0 = it.form ?? ['halle', 'keller', 'winkel'][rng(it.seed, 6).i(3)],
    form = f0 === 'winkel' && w < 7 ? 'halle' : f0,
    tc = r.p(TRAUBE),
    mat = it.mat || r.p(['stein', 'putz', 'stein']);
  g.fm = st.fm;
  base(g, F, w, d, ctx.ymin, F.y, st.sc, r);
  let RF, f = F, m;
  if (form === 'halle') {
    // Offene Presshalle mit Steinpfeilern, hinten das Fasslager
    const H = 3.05,
      S = rectSides(F, w / 2, d / 2, 0),
      n = Math.max(2, Math.round(w / 3.1) + 1),
      z = d / 2 - 0.28;
    paving(g, F, -w / 2 + 0.3, w / 2 - 0.3, -d / 2 + 0.3, d / 2, 0.02, st.lt, r, 0.68);
    for (const i of [1, 2, 3]) wand(g, S[i], H, st, r, { mat, fen: 0.5, sill: 1.5, gr: [0.55, 0.6], frei: aussen(ctx, S[i]) });
    // Rückseite der Wände innen dunkel und verputzt
    for (const i of [1, 2, 3]) g.hx(S[i], 0.25, S[i].L - 0.25, 0, H, -0.36, -0.29, st.pc.map((v) => v * 0.75));
    for (let i = 0; i < n; i++) {
      const x = lerp(-w / 2 + 0.28, w / 2 - 0.28, i / (n - 1));
      P.stack(g, F, x, 0, z, H - 0.42, 0.52, 0.52, r, st.lt);
      steinig(g, () => g.box(F, x, H - 0.48, z, 0.68, 0.16, 0.68, P.stoneC(r, st.lt, 0.4)));
      holz(g, () => { for (const e of [-1, 1]) if (i + e >= 0 && i + e < n) bar(g, F.p(x + e * 0.2, H - 0.85, z), F.p(x + e * 0.85, H - 0.2, z), 0.14, 0.14, vary(r, st.tc, 0.1)); });
    }
    holz(g, () => {
      g.box(F, 0, H - 0.3, z, w, 0.32, 0.3, vary(r, st.tc, 0.1));
      for (let x = -w / 2 + 0.5; x < w / 2; x += 1.3) g.box(F, x, H - 0.05, 0, 0.18, 0.2, d - 0.3, vary(r, st.tc, 0.1));
    });
    RF = hofdach(g, F, { L: w, D: d / 2, y: H, p: clamp(6 / d, 0.85, 1.2), kind: st.rk, col: st.rc, hip: r.p([0, 0, 0.42, 1]), mat: mat === 'putz' ? 'fach' : 'stein', pc: mat === 'putz' ? st.pc : st.sc, tc: st.tc, seed: r.i(1e6), style: st.bs, winr: 0, gable: st.gb });
    baumkelter(g, F.sub(w > 6 ? -w * 0.1 : 0, 0.05, d * 0.06), Math.min(w - 1.2, 4.6), r, st);
    fassreihe(g, wallMap(F, -w / 2 + 0.5, -d / 2 + 0.35, w / 2 - 0.5, -d / 2 + 0.35, 0.04), 0, w - 1, r, 0.55, d > 4.5);
    m = S[0];
    wandwein(g, m, 0.3, w * 0.62, H - 0.62, r, tc);
    if (r.is(0.6) && RF.H > 2) dormer(g, F, RF, 0, 1, d / 2, st, r, ctx);
    g.out.door = m.at(w / 2, 0, 0.6);
  } else {
    // Keller unten, Winzerstube oben: großes Kellertor, Treppe zum Eingang
    const lw = form === 'winkel' ? w - clamp(w * 0.36, 2.6, 4) : w,
      E = F.sub(-(w - lw) / 2, 0, 0),
      sock = form === 'keller' ? 2.5 : 0,
      giebel = lw < d * 1.05 && form === 'keller';
    if (form === 'keller') {
      f = giebel ? F.sub(0, 0, 0, -Q) : F;
      const [L, D] = giebel ? [d, w] : [w, d],
        S = rectSides(f, L / 2, D / 2, 0),
        k = giebel ? 1 : 0,
        ml = S[k].L,
        tr = ml > 5.6,
        tor = { u: tr ? ml * 0.3 : ml / 2, v: 0, w: Math.min(1.9, ml * 0.4), h: 2.05, arch: true };
      S.forEach((q, i) => wand(g, q, sock, st, r, { mat: 'stein', ops: i === k ? [tor] : [], fen: i === k ? 0 : 0.4, sill: 1.3, gr: [0.42, 0.36], frei: aussen(ctx, q) }));
      const U = rectSides(f, L / 2 + 0.1, D / 2 + 0.1, sock),
        om = r.p(['fach', 'fach', 'putz']),
        td = tr ? { u: ml * 0.72, v: 0, w: 1, h: 2, arch: false } : null;
      U.forEach((q, i) => {
        g.hx(q, -0.08, q.L + 0.08, -0.14, 0.08, -0.35, 0.09, vary(r, st.tc, 0.1));
        wand(g, q, 2.4, st, r, { mat: om, ops: i === k && td ? [td] : [], fen: 0.75, laden: st.pt, box: 0.7, sill: 0.85, gr: [0.72, 0.95], frei: aussen(ctx, q) });
      });
      RF = hofdach(g, f, { L: L + 0.2, D: D / 2 + 0.1, y: sock + 2.4, p: clamp(6.5 / D, 0.95, 1.3), kind: st.rk, col: st.rc, hip: r.p([0, 0, 0.42]), mat: om, pc: st.pc, tc: st.tc, seed: r.i(1e6), style: st.bs, winr: 0.8, gable: st.gb });
      m = S[k];
      // Kellertor halb offen, dahinter Fassböden
      dunkel(g, m, tor.u, 0, tor.w, tor.h, 1.5);
      for (const e of [-1, 1]) fluegel(g, angel(m, tor.u + (e * tor.w) / 2, 0.05, -e, -2 - r() * 0.3, 0.14), -e, tor.w / 2 - 0.03, 1.6, r, st.tor, st.hell);
      g.arc(m, tor.u, 0.85, 0, 0.62, 0, TAU, 14, -0.7, -0.6, vary(r, PAL.wood[0], 0.1));
      g.arc(m, tor.u, 0.85, 0.6, 0.68, 0, TAU, 14, -0.72, -0.56, IRON);
      g.hx(m, tor.u - 0.05, tor.u + 0.05, 0.3, 0.42, -0.6, -0.42, PAL.wood[2]);
      if (td) {
        // Treppe an der Wand hoch zum Podest
        const x0 = td.u - 0.75,
          n = 11,
          b = 0.95;
        steinig(g, () => {
          for (let i = 0; i < n; i++) {
            const hh = (sock * (i + 1)) / n,
              a = ml + 0.0 + 1.6 - ((i + 1) * (ml + 1.6 - x0 - 1.6)) / n;
            const e = a + (ml - x0) / n + 0.02;
            g.hx(m, a, e, -0.5, hh - 0.1, 0.02, b - 0.04, st.sc.map((v) => v * 0.55));
            for (let v = -0.5; v < hh - 0.14; ) {
              const y = Math.min(hh - 0.12, v + r.r(0.24, 0.4));
              g.brick(m, a + 0.012, e - 0.012, v + 0.012, y - 0.012, 0.03, b - 0.02 + r() * 0.03, P.stoneC(r, st.sc, 0.7));
              v = y;
            }
            g.hx(m, a - 0.05, e, hh - 0.12, hh, 0.02, b + 0.05, P.stoneC(r, st.lt, 0.5));
          }
          g.hx(m, x0, x0 + 1.6, sock - 0.24, sock, 0.02, b + 0.08, P.stoneC(r, st.lt, 0.4));
          g.hx(m, x0, x0 + 0.3, -0.5, sock - 0.2, 0.02, b, P.stoneC(r, st.sc, 0.4));
          g.hx(m, x0 + 1.2, x0 + 1.6, -0.5, sock - 0.2, 0.02, b - 0.02, P.stoneC(r, st.sc, 0.4));
        });
        holz(g, () => {
          const o = b - 0.02;
          g.beam(m, x0 + 1.6, sock + 0.95, ml + 1.55, 0.95 + 0.2, 0.09, o - 0.05, o + 0.05, vary(r, st.tc, 0.1));
          g.hx(m, x0, x0 + 1.6, sock + 0.9, sock + 0.99, o - 0.05, o + 0.05, vary(r, st.tc, 0.1));
          for (let i = 0; i <= 8; i++) {
            const u = lerp(x0 + 0.05, ml + 1.5, i / 8),
              y = u < x0 + 1.6 ? sock : lerp(sock, 0.2, (u - x0 - 1.6) / (ml - x0 - 0.05));
            g.hx(m, u - 0.04, u + 0.04, y - 0.05, y + 0.95, o - 0.04, o + 0.04, vary(r, st.tc, 0.12));
          }
        });
        dunkel(g, U[k], td.u + 0.1, 0, td.w, td.h, 0.3);
        fluegel(g, angel(U[k], td.u - td.w / 2, 0.02, 1, 0, -0.06), 1, td.w - 0.03, 1.94, r, st.tor, st.hell);
      }
      P.chimney(g, f, L * 0.22, RF.at(L * 0.22, -D * 0.14) - 0.4, -D * 0.14, 1.7, r, st.sc);
      wandwein(g, m, tor.u - tor.w / 2 - 0.55, ml * (tr ? 0.42 : 0.9), sock + 0.05, r, tc);
      // Fässer daneben
      const a = tor.u + tor.w / 2 + 0.5;
      if (!tr) fassreihe(g, m, Math.max(a, ml - 1.1), ml + 0.1, r, 0.6, false);
      else if (td.u - 0.75 - a > 0.6) mini.barrel(g, at(m, (a + td.u - 0.75) / 2, 0.5), r);
      g.out.door = m.at(tor.u, 0, 0.8);
    } else {
      const H = 2.85,
        tor = { u: lw * 0.42, v: 0, w: 1.9, h: 2.35, arch: true };
      ({ RF } = haus(g, E, { L: lw, D: d, h: H, st, r, mats: [mat, mat, mat, mat], ops: [[tor], [{ u: d * 0.4, v: 0, w: 1.05, h: 2.1, arch: true }], [], []], fen: [0.8, 0, 0.6, 0.6], laden: st.pt, gr: [0.68, 0.9], sill: 1.05, box: 0.6, frei: rectSides(E, lw / 2, d / 2, 0).map((q) => aussen(ctx, q)), dach: { p: clamp(6.4 / d, 0.95, 1.3), winr: 0.7 }, gm: r.is(0.5) ? 'fach' : null }));
      const S = rectSides(E, lw / 2, d / 2, 0);
      m = S[0];
      scheunentor(g, m, { ...tor }, st, r, 2.2, false);
      fassreihe(g, { ...m, at: (u, v, o) => m.at(u, v, o - 1.75) }, tor.u - 0.95, tor.u + 0.95, r, 0.6);
      dunkel(g, S[1], d * 0.4, 0, 1.05, 2.1, 0.2);
      fluegel(g, angel(S[1], d * 0.4 - 0.52, 0.03, 1, 0, -0.06), 1, 1, 1.6, r, st.tor, st.hell);
      // Pergola mit Weinlaub, darunter die Presse
      const pw = w - lw,
        X = F.sub(w / 2 - pw / 2, 0, 0),
        y = 2.5;
      paving(g, X, -pw / 2, pw / 2, -d / 2, d / 2, 0.02, st.lt, r, 0.66);
      const nz = Math.max(2, Math.round(d / 2.2) + 1);
      for (let i = 0; i < nz; i++) {
        const z = lerp(-d / 2 + 0.2, d / 2 - 0.2, i / (nz - 1));
        P.stack(g, X, pw / 2 - 0.22, 0, z, y - 0.1, 0.36, 0.36, r, st.lt);
        holz(g, () => g.box(X, 0.05, y + 0.12, z, pw + 0.5, 0.15, 0.13, vary(r, st.tc, 0.12)));
      }
      holz(g, () => {
        g.box(X, pw / 2 - 0.22, y - 0.06, 0, 0.2, 0.19, d + 0.3, vary(r, st.tc, 0.1));
        for (let x = -pw / 2 + 0.3; x < pw / 2; x += 0.55) g.box(X, x, y + 0.26, 0, 0.07, 0.07, d + 0.3, vary(r, st.tc, 0.14));
      });
      const A = pw * d;
      for (let i = 0; i < A * 26; i++) g.leaf(X.p(r.r(-0.52, 0.55) * pw, y + 0.32 + r() * 0.2 - (r.is(0.1) ? 0.35 : 0), r.r(-0.53, 0.53) * d), r.r(0.24, 0.38), [r.r(-0.3, 0.3), 1, r.r(-0.3, 0.3)], vary(r, r.is(0.1) ? hex(0xb0702c) : hex(0x5f8a30), 0.26));
      for (let i = 0; i < A * 0.9; i++) traube(g, X.p(r.r(-0.46, 0.46) * pw, y + 0.1, r.r(-0.48, 0.48) * d), r, tc, 1.15);
      let q = X.p(pw / 2 + 0.05, 0, d / 2 - 0.15);
      for (let i = 1; i < 7; i++) {
        const n = X.p(pw / 2 + 0.05 + Math.sin(i) * 0.06, (i * (y + 0.3)) / 6, d / 2 - 0.15 + Math.cos(i * 1.7) * 0.05);
        g.tube(q, n, 0.055, hex(0x5a4632), 5);
        q = n;
      }
      baumkelter(g, X.sub(-0.15, 0.05, 0, Q), Math.min(d - 0.6, 4.2), r, st);
      P.chimney(g, E, -lw * 0.25, RF.at(-lw * 0.25, d * 0.12) - 0.4, d * 0.12, 1.6, r, st.sc);
      wandwein(g, m, 0.35, lw * 0.5, H - 0.5, r, tc);
      g.out.door = m.at(tor.u, 0, 0.8);
    }
  }
  if (it.leer !== 1)
    aussenrum(
      g, F, it, ctx, r,
      [
        (e) => buette(g, e, r, 0.5, 0.6, tc),
        (e) => (obstkorb(g, e, r, tc), obstkorb(g, e.sub(0.55, 0, 0.15, 1), r, tc)),
        (e) => (mini.barrel(g, e, r), mini.barrel(g, e.sub(0.62, 0, 0.1, 1), r)),
        (e) => (buette(g, e, r, 0.42, 0.5, tc), obstkorb(g, e.sub(0.75, 0, 0), r, tc)),
      ],
      3,
    );
  g.out.top = F.y + RF.ridge + 1;
  return g;
}
// ---------- Heuschober ----------
const pilz = (g, F, x, z, y, ctx, r, st) => {
  // Mausstein: schlanker Fuß mit breiter Platte
  const p = F.p(x, 0, z),
    b = ctx.h(p[0], p[2]) - F.y;
  steinig(g, () => {
    g.cyl(F, x, b - 0.4, z, 0.25, 0.14, y - b + 0.24, 8, P.stoneC(r, st.sc, 0.5));
    g.cyl(F, x, y - 0.17, z, 0.17, 0.33, 0.07, 10, P.stoneC(r, st.lt, 0.5));
    g.cyl(F, x, y - 0.1, z, 0.33, 0.22, 0.1, 10, P.stoneC(r, st.lt, 0.5));
  });
};
function halme(g, at, n, r) {
  for (let i = 0; i < n; i++) {
    const [p, N] = at();
    heu(g, p, N, r);
  }
}
export function heuschober(it, ctx) {
  const g = new ctx.G(it.seed),
    r = rng(it.seed, 5),
    st = stil(it, ['schindel', 'stroh', 'schindel', 'ziegel']),
    F = new Frame(it.x, ctx.y0, it.z, it.rot || 0),
    { w, d } = it,
    f0 = it.form ?? ['stadel', 'speicher', 'rute', 'schraeg'][rng(it.seed, 6).i(4)],
    form = f0 === 'speicher' && Math.min(w, d) < 3 ? 'stadel' : f0,
    c = r.p([PAL.wood[1], PAL.wood[3], mixc(PAL.wood[1], hex(0x8a8379), 0.55), PAL.timber[2]]);
  g.fm = st.fm;
  const y = form === 'rute' ? 0.35 : 0.85 + r() * 0.3,
    raster = (L, D, fn) => {
      const nx = Math.max(2, Math.round(L / 2.2) + 1),
        nz = Math.max(2, Math.round(D / 2.4) + 1);
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) fn(lerp(-L / 2 + 0.25, L / 2 - 0.25, i / (nx - 1)), lerp(-D / 2 + 0.25, D / 2 - 0.25, j / (nz - 1)));
    };
  let top;
  if (form === 'rute') {
    // Heuberg unter einem Dach, das an vier Ruten auf und ab geht
    const vi = w > 6.5 ? 3 : 2,
      hoch = 3.1 + Math.min(w, d) * 0.28,
      dy = hoch - r.r(0.3, 1),
      R = Math.min(w, d);
    raster(w, d, (x, z) => pilz(g, F, x, z, y, ctx, r, st));
    holz(g, () => {
      for (let z = -d / 2 + 0.12; z < d / 2; z += 0.32) g.box(F, 0, y + 0.12, z, w - 0.1, 0.09, 0.27, vary(r, c, 0.14));
      for (const z of [-d / 2 + 0.25, 0, d / 2 - 0.25]) g.box(F, 0, y, z, w, 0.15, 0.17, vary(r, c, 0.1));
      for (let i = 0; i < vi; i++)
        for (const e of [-1, 1]) {
          const x = lerp(-w / 2 + 0.1, w / 2 - 0.1, i / (vi - 1)),
            p = F.p(x, 0, e * (d / 2 - 0.02)),
            b = ctx.h(p[0], p[2]) - F.y;
          g.box(F, x, b - 0.4, e * (d / 2 - 0.02), 0.19, hoch - b + 1, 0.19, vary(r, c, 0.12));
          for (let k = 0; k < 5; k++) g.box(F, x, hoch - 1.6 + k * 0.42, e * (d / 2 + 0.09), 0.05, 0.05, 0.12, DARK);
          g.tube(F.p(x - 0.16, dy - 0.13, e * (d / 2 - 0.02)), F.p(x + 0.16, dy - 0.13, e * (d / 2 - 0.02)), 0.035, IRON, 5);
        }
    });
    // Heu, oben gewölbt
    const hh = dy - y - 0.75,
      nx = 14,
      q = (i, j) => {
        const a = (i / nx) * TAU,
          t = [0, 0.35, 0.72, 0.93, 1][j],
          k = [0.88, 1, 0.96, 0.66, 0][j],
          cx = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.5,
          cz = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5;
        return F.p(cx * (w / 2 - 0.28) * k, y + 0.2 + hh * t, cz * (d / 2 - 0.28) * k);
      };
    for (let j = 0; j < 4; j++) for (let i = 0; i < nx; i++) g.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), vary(r, HEU, 0.14).map((v) => v * 0.8), 0, F.p(0, y, 0));
    halme(g, () => {
      const a = r() * nx,
        j = r() ** 0.8 * 3.6,
        i = a | 0,
        J = j | 0,
        s = a - i,
        t = j - J,
        A = q(i, J), B = q(i + 1, J), C = q(i + 1, J + 1), D = q(i, J + 1),
        p = [0, 1, 2].map((k) => lerp(lerp(A[k], B[k], s), lerp(D[k], C[k], s), t)),
        o = F.p(0, y + 1, 0);
      return [p, [(p[0] - o[0]) / R, J > 1 ? 1 : 0.25, (p[2] - o[2]) / R]];
    }, Math.min(1500, w * d * 62), r);
    if (Math.abs(w - d) < 1.4 && st.rk !== 'ziegel') P.coneRoof(g, F, dy, Math.max(w, d) * 0.62, Math.max(w, d) * 0.55, st.rk, st.rc, r, { poly: 8 });
    else hofdach(g, F, { L: w, D: d / 2, y: dy, p: 0.75, ov: 0.35, ox: 0.35, hip: 1, kind: st.rk, col: st.rc, tc: st.tc, pc: st.wc, mat: 'holz', seed: r.i(1e6), winr: 0 });
    top = Math.max(hoch + 1, dy + d * 0.7);
    sprossen(g, boden(F, ctx, w * 0.22, d / 2 + 0.95), F.p(w * 0.22, y + hh * 0.85, d / 2 - 0.12), r);
  } else {
    const speicher = form === 'speicher',
      schr = form === 'schraeg' ? 0.32 : 0,
      B = speicher ? F.sub(0, 0, -0.45) : F,
      D = speicher ? d - 0.9 : d,
      [L0, D0] = [w - schr * 2, D - schr * 2],
      H = speicher ? 2.6 : 2 + Math.min(w, D) * 0.1;
    raster(L0, D0, (x, z) => pilz(g, B, x, z, y, ctx, r, st));
    holz(g, () => {
      for (const z of [-D0 / 2 + 0.25, D0 / 2 - 0.25]) g.box(B, 0, y, z, L0 + 0.5, 0.22, 0.24, vary(r, c, 0.1));
      g.box(B, 0, y + 0.18, 0, L0, 0.1, D0, vary(r, c, 0.1));
    });
    const Y = y + 0.27;
    if (speicher) {
      // Kornspeicher mit Laube und Treppe
      const mt = r.p(['fach', 'holz', 'fach']),
        tu = { u: w * 0.5, v: 0, w: 0.95, h: 1.95 };
      const { RF } = haus(g, B, { L: w, D, h: H, y: Y, st, r, mats: [mt, mt, mt, mt], ops: [[tu], [], [], []], fen: [0, 0.6, 0.5, 0.6], sill: 1.1, gr: [0.4, 0.4], laden: st.pt, dach: { p: clamp(3.4 / D, 0.7, 0.95), ov: 1, hip: r.p([0, 0.42, 1]) } }),
        m = rectSides(B, w / 2, D / 2, Y)[0];
      dunkel(g, m, tu.u, 0, tu.w, tu.h, 0.3);
      fluegel(g, angel(m, tu.u - 0.47, 0.03, 1, 0, -0.06), 1, 0.92, 1.88, r, st.tor, st.hell);
      holz(g, () => {
        for (let k = 0; k < 4; k++) g.hx(m, -0.05, w + 0.05, -0.12, -0.02, 0.03 + k * 0.22, 0.23 + k * 0.22, vary(r, c, 0.12));
        for (let i = 0; i <= 4; i++) {
          const u = lerp(0.08, w - 0.08, i / 4);
          g.hx(m, u - 0.07, u + 0.07, -0.25, i % 2 ? 0.95 : H - 0.85 * clamp(3.4 / D, 0.7, 0.95) - 0.1, 0.78, 0.92, vary(r, st.tc, 0.12));
          if (!(i % 2)) bar(g, m.at(u, -0.9, 0.05), m.at(u, -0.14, 0.8), 0.1, 0.1, vary(r, st.tc, 0.1));
        }
        g.hx(m, 0, w, 0.88, 0.97, 0.8, 0.9, vary(r, st.tc, 0.1));
        for (let u = 0.2; u < w; u += 0.17) if (Math.abs(u - w * 0.5) > 0.55) g.hx(m, u - 0.05, u + 0.05, -0.02, 0.88, 0.83, 0.87, vary(r, st.wc, 0.14));
      });
      sprossen(g, boden(F, ctx, 0, d / 2 + 0.85), m.at(w / 2, -0.03, 0.92), r, 0.7);
      for (const e of [-0.3, 0.32]) mini.sack(g, sfr(at(m, w / 2 + w * e, 0.36, 0), 0.8), r);
      top = RF.ridge;
    } else {
      // Stadel aus Stangen, das Heu quillt durch die Ritzen. schr: Wände nach außen geneigt
      const tw = Math.min(1.5, w * 0.36);
      g.hex8([B.p(-L0 / 2 + 0.22, Y, -D0 / 2 + 0.22), B.p(L0 / 2 - 0.22, Y, -D0 / 2 + 0.22), B.p(w / 2 - 0.24, Y + H - 0.15, -D / 2 + 0.24), B.p(-w / 2 + 0.24, Y + H - 0.15, -D / 2 + 0.24), B.p(-L0 / 2 + 0.22, Y, D0 / 2 - 0.22), B.p(L0 / 2 - 0.22, Y, D0 / 2 - 0.22), B.p(w / 2 - 0.24, Y + H - 0.15, D / 2 - 0.24), B.p(-w / 2 + 0.24, Y + H - 0.15, D / 2 - 0.24)], HEU.map((v) => v * 0.55));
      const rund = r.is(0.55),
        n = Math.round(H / 0.29);
      for (let s = 0; s < 4; s++) {
        const Lu = s % 2 ? D0 : L0,
          hv = s % 2 ? L0 / 2 : D0 / 2,
          E = B.sub(0, 0, 0, s * Q),
          m = { L: Lu, at: (u, v, o) => E.p((u - Lu / 2) * (1 + ((v / H) * schr * 2) / Lu), Y + v, hv + (v / H) * schr + o) };
        holz(g, () => {
          for (let i = 0; i < n; i++) {
            const v = (i * H) / n + (s % 2) * 0.145,
              seg = s === 0 ? [[-0.16, Lu / 2 - tw / 2], [Lu / 2 + tw / 2, Lu + 0.16]] : [[-0.16, Lu + 0.16]];
            if (v + 0.2 > H + 0.12) continue;
            for (const [a, b] of i > n - 2 ? [[-0.16, Lu + 0.16]] : seg)
              if (rund) g.tube(m.at(a, v + 0.09, 0), m.at(b, v + 0.09, 0), 0.095, vary(r, c, 0.16), 6);
              else g.hx(m, a, b, v, v + 0.18, -0.07, 0.07, vary(r, c, 0.16));
          }
          if (s === 0) for (const e of [-1, 1]) g.hx(m, Lu / 2 + (e * tw) / 2 - 0.07, Lu / 2 + (e * tw) / 2 + 0.07, 0, H - 0.25, -0.1, 0.13, vary(r, c, 0.1));
        });
        halme(g, () => [m.at(r() * Lu, (Math.floor(r() * n) * H) / n + 0.23, 0.02), ((p, q) => [q[0] - p[0], 0.5, q[2] - p[2]])(m.at(0, 0, 0), m.at(0, 0, 1))], Lu * 40, r);
        if (s === 0) {
          halme(g, () => [m.at(Lu / 2 + r.r(-0.48, 0.48) * tw, r() * H * 0.86, r() * 0.22), ((p, q) => [q[0] - p[0], 0.6, q[2] - p[2]])(m.at(0, 0, 0), m.at(0, 0, 1))], 220, r);
          halme(g, () => [m.at(Lu / 2 + r.r(-0.7, 0.7) * tw, -0.05 - r() * y * 0.95, 0.15 + r() * 0.5), [0, 1, 0.3]], 60, r);
          sprossen(g, boden(F, ctx, tw * 0.9, d / 2 + 0.8), m.at(Lu / 2 + tw * 0.8, H * 0.55, 0.12), r);
        }
      }
      const RF = hofdach(g, B, { L: w, D: D / 2, y: Y + H, p: clamp(4.4 / D, 0.7, 1.15), ov: 0.55, ox: 0.55, kind: st.rk, col: st.rc, mat: 'holz', pc: c, tc: st.tc, seed: r.i(1e6), winr: 0, gable: st.rk === 'schindel' ? r.p([3, 2, 0]) : 0, hip: r.p([0, 0, 0.42]) });
      if (st.rk === 'schindel' && r.is(0.7))
        // Steine beschweren die Schindeln
        steinig(g, () => {
          for (const e of [-1, 1])
            for (let x = -w / 2 + 0.3; x < w / 2; x += 0.95) {
              const z = e * D * 0.3;
              const q = B.p(x, RF.at(x, z) + 0.12, z);
              kiesel(g, q, 0.17, 0.1, 0.15, P.stoneC(r, st.sc, 0.8));
            }
        });
      top = RF.ridge;
    }
  }
  // Heu am Boden, Gabel, Karre
  aussenrum(g, F, it, ctx, r, [(e) => (heuhaufen(g, e, r), gabel(g, e.sub(0.25, 0.95, 0.2), r)), (e) => schubkarre(g, e, r, 2), (e) => heuhaufen(g, sfr(e, 0.8), r)], 2);
  g.out.top = F.y + top;
  return g;
}
const boden = (F, ctx, x, z) => {
  const p = F.p(x, 0, z);
  return [p[0], ctx.h(p[0], p[2]) + 0.02, p[2]];
};
// ---------- Taubenturm ----------
export function taubenturm(it, ctx) {
  const g = new ctx.G(it.seed),
    r = rng(it.seed, 5),
    st = stil(it, ['ziegel', 'schiefer', 'schindel', 'stroh']),
    R = it.r,
    F = new Frame(it.x, ctx.y0, it.z, it.rot || 0),
    f0 = it.form ?? ['rund', 'eckig', 'acht', 'stelze'][rng(it.seed, 6).i(4)],
    form = f0,
    hoch = 2.6 + (it.h || 2) * 1.35,
    sitz = [],
    mat = it.mat || r.p(['stein', 'putz', 'stein', 'ziegel']);
  g.fm = st.fm;
  const loch = (m, u, v, brett = true) => {
    g.arc(m, u, v + 0.13, 0, 0.11, 0, Math.PI, 5, 0.02, 0.045, DARK);
    g.hx(m, u - 0.11, u + 0.11, v, v + 0.13, 0.02, 0.045, DARK);
    if (brett) holz(g, () => g.hx(m, u - 0.2, u + 0.2, v - 0.06, v - 0.01, 0, 0.27, vary(r, st.tc, 0.12)));
    if (r.is(0.24)) sitz.push([m, u, v]);
  };
  const n0 = form === 'eckig' ? 4 : form === 'acht' ? 8 : 0;
  let top, du = 0;
  const near = ctx.nearPath(it.x, it.z);
  let ang = 0;
  if (near && near.d < R + 8) ang = Math.atan2(near.x - it.x, near.z - it.z) - F.r;
  if (form === 'rund') {
    const bat = R * 0.1,
      m = P.polyMap(F, R, R - bat, hoch, 0),
      Rr = (v) => R - (bat * v) / hoch;
    du = ((ang + TAU * 2) % TAU) * R;
    P.stone(g, m, m.L, ctx.ymin - ctx.y0 - 0.5, mat === 'putz' ? 0.8 : hoch, [], st.sc, r, { len: 0.45, row: 0.3 });
    if (mat !== 'stein') P.plaster(g, { ...m, at: (u, v, o) => m.at(u, v, o - 0.02) }, m.L, mat === 'putz' ? 0.8 : 0.8, hoch, [], st.pc, r, 0.55);
    // Gesimse als Marderschutz, darüber die Löcher in Reihen
    const yb = hoch * 0.52;
    for (const v of [yb, hoch - 0.14]) for (let i = 0; i < 20; i++) g.brick(m, (m.L * i) / 20, (m.L * (i + 1)) / 20, v - 0.08, v + 0.08, -0.05, 0.17, P.stoneC(r, st.lt, 0.5));
    const rows = Math.max(2, Math.floor((hoch - yb - 0.6) / 0.52)),
      per = Math.max(5, Math.round(m.L / 0.75));
    for (let k = 0; k < rows; k++) for (let i = 0; i < per; i++) loch(m, (((i + (k % 2) / 2) / per) * m.L) % m.L, yb + 0.35 + k * 0.52);
    P.door(g, m, du, r, { paint: st.pt, stoneC: st.lt, h: 1.75, w: Math.min(0.85, R * 0.75) });
    if (st.rk === 'stroh' || r.is(0.6)) P.coneRoof(g, F, hoch - 0.05, Rr(hoch) + 0.42, R * r.r(1.35, 2), st.rk, st.rc, r, {});
    else P.dome(g, F, hoch, [[1.22, 0], [1.12, 0.35], [0.85, 0.75], [0.5, 1.05], [0.2, 1.25], [0, 1.6]].map(([a, b]) => [a * R, b * R]), st.rc, r, 14);
    top = hoch + R * 1.7;
    laterne2(g, F, top - R * 0.32, r, st);
  } else {
    const W = R * (form === 'acht' ? 0.95 : 0.82),
      stz = form === 'stelze',
      poly = form === 'acht' ? 8 : 4,
      a0 = Math.round(ang / (TAU / poly)) * (TAU / poly),
      E = F.sub(0, 0, 0, a0),
      ap = form === 'acht' ? W * Math.cos(Math.PI / 8) : W,
      hw = form === 'acht' ? W * Math.sin(Math.PI / 8) : W,
      seiten = (A, H2, y) => [...Array(poly)].map((_, i) => wallMap(E.sub(0, 0, 0, (i * TAU) / poly), -H2, A, H2, A, y));
    let y = 0;
    const yk = stz ? hoch * 0.55 : hoch * 0.5,
      kh = hoch - yk;
    if (stz) {
      // Kammer auf Pfosten
      holz(g, () => {
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            const x = a * (W * 0.78), z = b * (W * 0.78),
              p = E.p(x * 1.2, 0, z * 1.2),
              q = ctx.h(p[0], p[2]) - F.y;
            steinig(g, () => g.box(E, x * 1.2, q - 0.3, z * 1.2, 0.42, 0.45, 0.42, P.stoneC(r, st.sc, 0.5)));
            bar(g, E.p(x * 1.2, q + 0.1, z * 1.2), E.p(x, yk, z), 0.2, 0.2, vary(r, st.tc, 0.1));
          }
        for (let i = 0; i < 4; i++) {
          const e = E.sub(0, 0, 0, i * Q);
          for (const s of [-1, 1]) bar(g, e.p(s * W * 0.88, yk * 0.36, W * 0.88), e.p(-s * W * 0.8, yk * 0.9, W * 0.8), 0.1, 0.12, vary(r, st.tc, 0.1));
        }
        g.box(E, 0, yk - 0.16, 0, W * 2 + 0.3, 0.2, W * 2 + 0.3, vary(r, st.tc, 0.1));
      });
      const e = E.p(0, 0, W * 1.7);
      sprossen(g, [e[0], ctx.h(e[0], e[2]), e[2]], E.p(0, yk, W + 0.18), r);
      if (r.is(0.6)) heuhaufen(g, sfr(E.sub(-0.1, 0, -0.1), 0.62), r);
    } else {
      const S = seiten(ap, hw, 0);
      S.forEach((m, i) => {
        P.stone(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.05) }, m.L, ctx.ymin - ctx.y0 - 0.5, 0.05, [], st.sc, r, { t: 0.3 });
        const op = i ? [] : [{ u: hw, v: 0, w: Math.min(0.82, hw * 1.25), h: 1.75, arch: true }];
        wand(g, m, yk, st, r, { mat, ops: op, ecken: poly === 4, rand: true, fen: i && poly === 4 ? 0.5 : 0, sill: 0.95, gr: [0.4, 0.5] });
        for (const o of op) {
          dunkel(g, m, o.u, 0, Math.min(o.w, 0.6), o.h, 0.2);
          fluegel(g, angel(m, o.u - o.w / 2 + 0.01, 0.03, 1, 0, -0.07), 1, o.w - 0.02, o.h - o.w * 0.3, r, st.tor, st.hell);
        }
      });
    }
    // Obere Kammer etwas vorgekragt, Fachwerk oder Bretter
    const vk = stz ? 0 : 0.16,
      T2 = seiten(ap + vk, poly === 8 ? (ap + vk) * Math.tan(Math.PI / 8) : hw + vk, yk),
      om = stz ? r.p(['holz', 'fach', 'holz']) : r.p(['fach', 'fach', 'holz']);
    T2.forEach((m, i) => {
      if (vk) {
        g.hx(m, -0.04, m.L + 0.04, -0.12, 0.1, -0.4, 0.05, vary(r, st.tc, 0.1));
        for (let u = 0.15; u < m.L; u += 0.5) g.hx(m, u - 0.06, u + 0.06, -0.26, -0.1, -0.3, 0.02, vary(r, st.tc, 0.1));
      }
      if (om === 'fach' && m.L > 0.8) {
        P.plaster(g, m, m.L, 0, kh, [], st.pc, r);
        P.timber(g, m, m.L, kh, [...Array(Math.max(1, Math.round(m.L / 0.95)))].map((_, j, a) => ({ w: m.L / a.length, u: ((j + 0.5) * m.L) / a.length, blank: true, sill: kh * 0.3 })), st.tc, r, 0);
      } else {
        P.boards(g, m, m.L, 0, kh, [], st.wc, r);
        holz(g, () => { for (const u of [0, m.L]) g.hx(m, u - 0.07, u + 0.07, 0, kh, -0.05, 0.08, vary(r, st.tc, 0.1)); });
      }
      const nl = Math.max(1, Math.floor((m.L - 0.25) / 0.52)),
        rows = Math.max(1, Math.floor((kh - 0.35) / 0.66));
      for (let k = 0; k < rows; k++) for (let j = 0; j < nl; j++) loch({ ...m, at: (u, v, o) => m.at(u, v, o + 0.03) }, ((j + 0.5) * m.L) / nl, 0.38 + (k * (kh - 0.4)) / rows, poly === 4 || m.L > 0.6);
    });
    y = hoch;
    if (poly === 8) P.coneRoof(g, F.sub(0, 0, 0, a0 + Math.PI / 8), y - 0.03, (ap + vk) / Math.cos(Math.PI / 8) + 0.38, R * r.r(1.3, 2), st.rk, st.rc, r, { poly: 8 });
    else if (r.is(0.6)) pyramid(g, E, W + vk + 0.42, y - 0.1, W * r.r(1.3, 2.1), st, r);
    else {
      const RF = hofdach(g, E, { L: 2 * (W + vk), D: W + vk, y, p: 1.15, ov: 0.35, ox: 0.35, kind: st.rk, col: st.rc, mat: om, pc: om === 'fach' ? st.pc : st.wc, tc: st.tc, seed: r.i(1e6), winr: 0, gable: st.rk === 'stroh' ? 0 : r.p([0, 3, 5]) });
      sitz.push([{ at: (u, v, o) => E.p(u, RF.ridge + 0.06, 0) }, r.r(-0.6, 0.6) * W, 0], [{ at: (u) => E.p(u, RF.ridge + 0.06, 0) }, r.r(-0.6, 0.6) * W, 0]);
    }
    top = y + W * 1.9;
    P.lantern(g, stz ? { at: (u, v, o) => E.p(W * 0.8 + u, v, W * 0.8 + o) } : seiten(ap, hw, 0)[0], stz ? 0 : poly === 4 ? hw * 2 - 0.25 : hw * 1.8, stz ? 1.5 : 1.7, r);
  }
  for (const [m, u, v] of sitz.slice(0, 9)) {
    const p = m.at(u, v, 0.17),
      q = m.at(u, v, 1.17);
    taube(g, p, Math.atan2(q[0] - p[0], q[2] - p[2]) + r.r(-0.9, 0.9), r);
  }
  // Futter am Boden, ein paar Tauben picken
  for (let i = 0; i < 4; i++) {
    const a = ang + F.r + r.r(-1.3, 1.3),
      l = R + r.r(0.7, 1.7),
      x = it.x + Math.sin(a) * l, z = it.z + Math.cos(a) * l;
    if (ctx.free(x, z) && ctx.h(x, z) > 0.1) taube(g, [x, ctx.h(x, z) + 0.01, z], r() * TAU, r);
  }
  g.out.top = F.y + top;
  return g;
}
// Kleine Flughaube auf dem Kegel
function laterne2(g, F, y, r, st) {
  P.vane(g, F, 0, y + 0.35, 0, r);
}
// ---------- Teile von Höfen ----------
const ART = { stall, scheune, huehnerhaus, schweinehaus };
export function hofbau(it, ctx) {
  const g = new ctx.G(it.seed),
    r = rng(it.seed, 5),
    st = stil(it),
    F = new Frame(it.x, it.k === 'huehnerhaus' ? ctx.y0 : sohle(it, ctx), it.z, it.rot || 0);
  g.fm = st.fm;
  g.out.lo = ctx.lo;
  if (it.k !== 'huehnerhaus') base(g, F, it.w, it.d, ctx.ymin, F.y, st.sc, r);
  const a = ART[it.k](g, F, it, ctx, st, r);
  if (it.k !== 'huehnerhaus' && a?.front) rampe(g, a.front, a.tuer, ctx, st, rng(it.seed, 15), a.vor || 0);
  return g;
}
