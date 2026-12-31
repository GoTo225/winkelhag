// Kirchen: Schiff, Turm, Chor und große Buntglasfenster. Jedes Stück lässt sich im Feld rechts oder mit den Griffen ändern.
import { G, Frame, wallMap, roundMap, rectSides, M, K, phase } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp, local } from './util.js';
import * as P from './parts.js';
import { mini } from './props.js';
const { PAL, IRON, GOLD, DARK } = P;
const pick = (it, k, l, r) => (it[k] ? l[(it[k] - 1) % l.length] : r.p(l));
export const BAU = { saal: 'Saal', kreuz: 'Kreuz', schiff: 'Basilika' },
  TURM = { west: 'Vorn', seite: 'Seitlich', zwei: 'Zwei Türme', mitte: 'Mitte', reiter: 'Dachreiter' },
  HELM = { spitz: 'Spitz', acht: 'Achteck', zwiebel: 'Zwiebel', zelt: 'Flach', sattel: 'Satteldach', zinnen: 'Zinnen' },
  CHOR = { rund: 'Rund', eck: 'Vieleck', gerade: 'Gerade' },
  FORM = { mass: 'Maßwerk', spitz: 'Spitzbogen', drei: 'Drillinge', rund: 'Rundbogen' },
  GLAS = { blau: 'Blau', rot: 'Rot', gruen: 'Grün', gold: 'Gold', lila: 'Violett', hell: 'Hell' },
  MOTIV = { rund: 'Medaillons', teppich: 'Teppich', figur: 'Heilige', blume: 'Blüten' };
const PALS = Object.keys(GLAS),
  MOT = { rund: 0, teppich: 1, figur: 2, blume: 4 };
// Kennzahl fürs Buntglas, siehe shade.js: Breite, Farben, Motiv
export const glas = (w, pal, mot) => 100 + clamp(Math.round(w * 10) - 2, 0, 29) * 30 + pal * 5 + mot;
const WHITE = [0.8, 0.8, 0.8];
// Fensteröffnung zum Ausschneiden aus der Wand
export const loch = (u, v, w, h, e) => {
  const A = P.mkArch(w, e * w),
    s = h - A.rise;
  return { u, v, w, h, e, A, s, half: (y) => (y <= s ? w / 2 : A.half(y - s)) };
};
const scheibe = (g, m, l, o, piv, code) => {
  g.piv = piv;
  g.qk = code;
  for (const q of l) g.quad(...q.map(([a, b]) => m.at(a, b, o)), WHITE, K.glow, null, 0.3);
  g.qk = 0;
  g.piv = null;
};
const kreis = (u, v, R, N = 12) => [...Array(N)].map((_, i) => [[u, v], ...[i, i + 0.5, i + 1].map((k) => [u + Math.cos((k / N) * TAU) * R, v + Math.sin((k / N) * TAU) * R])]);
// Großes Fenster: n Bahnen, darüber Maßwerk. k = Loch aus loch()
export const fenster = phase(function (g, m, k, r, { fr, form, pal, mot, n = 1 }) {
  const { u, v, w, A, s, e } = k,
    y = v + s,
    o = -0.15,
    bw = w / n,
    mk = g.mk,
    col = () => P.stoneC(r, fr, 0.5);
  for (let i = 0; i < n; i++) {
    const a = u - w / 2 + i * bw;
    scheibe(g, m, [[[a - 0.02, v - 0.03], [a + bw + 0.02, v - 0.03], [a + bw + 0.02, y], [a - 0.02, y]]], o, m.at(a + bw / 2, v + s / 2, o), glas(bw, n > 2 && i % 2 ? (pal + 1) % 5 : pal, mot));
  }
  const l = [];
  for (let i = 0; i < 6; i++) {
    const [a, b] = [(A.rise * i) / 6, (A.rise * (i + 1)) / 6],
      [p, q] = [A.half(a) + 0.02, A.half(b) + 0.02];
    l.push([[u - p, y + a], [u + p, y + a], [u + q, y + b], [u - q, y + b]]);
  }
  scheibe(g, m, l, o, m.at(u, y + A.rise * 0.4, o), glas(w, n > 1 ? (pal + 2) % 5 : pal, n > 1 ? 1 : mot === 2 ? 4 : mot));
  // Gewände: außen Keilsteine, innen eine zweite, schmale Stufe
  A.ring(g, m, u, y, w < 0.6 ? 0.12 : 0.2, -0.05, 0.13, col);
  A.ring(g, m, u, y, 0.05, -0.16, 0.06, fr, null, 0.32);
  for (const z of [-1, 1]) {
    if (w < 0.6) g.hx(m, u + z * (w / 2 + 0.05) - 0.06, u + z * (w / 2 + 0.05) + 0.06, v, y, -0.16, 0.12, vary(r, fr, 0.06));
    else P.quoins(g, m, u + (z * w) / 2, z, v, y, fr, r, { o0: -0.16, o1: 0.11, w: [0.17, 0.3], over: 0, h: 0.36 });
    g.hx(m, u + z * (w / 2) - 0.045, u + z * (w / 2) + 0.045, v, y, -0.16, 0.06, fr);
  }
  g.brick(m, u - w / 2 - (w < 0.6 ? 0.12 : 0.26), u + w / 2 + (w < 0.6 ? 0.12 : 0.26), v - 0.17, v, -0.16, 0.24, col());
  g.mk = M.stone;
  if (n > 1) {
    const B = P.mkArch(bw - 0.06, e * bw);
    for (let i = 0; i < n; i++) B.ring(g, m, u - w / 2 + (i + 0.5) * bw, y - B.rise * 0.45, 0.055, o, o + 0.13, fr, null, 0.3);
    for (let i = 1; i < n; i++) g.hx(m, u - w / 2 + i * bw - 0.04, u - w / 2 + i * bw + 0.04, v, y + B.rise * 0.3, o, o + 0.14, fr);
    // Rund mit Blättern im Bogenfeld
    const R = Math.min(w * 0.2, A.rise * 0.36);
    if (R > 0.16) {
      const c = y + A.rise * (e ? 0.52 : 0.56);
      scheibe(g, m, kreis(u, c, R, 8), o + 0.02, m.at(u, c, o + 0.02), glas(R * 2, pal, 3));
      g.arc(m, u, c, R, R + 0.055, 0, TAU, 12, o, o + 0.14, fr);
      if (R > 0.26) for (let i = 0; i < 6; i++) g.beam(m, u + Math.cos((i / 6) * TAU) * R * 0.4, c + Math.sin((i / 6) * TAU) * R * 0.4, u + Math.cos((i / 6) * TAU) * R, c + Math.sin((i / 6) * TAU) * R, 0.035, o, o + 0.1, fr);
    }
  }
  g.mk = mk;
  // Windeisen
  for (let z = v + 0.7; z < y - 0.3; z += 0.8) g.hx(m, u - w / 2, u + w / 2, z - 0.012, z + 0.012, o, o + 0.03, IRON);
}, 1);
// Rosenfenster: Blütenblätter aus Stein vor buntem Glas, liegt leicht vor der Wand
export const rose = phase(function (g, m, u, v, R, r, { fr, pal }) {
  const o = 0.12,
    n = R > 1.1 ? 12 : R > 0.65 ? 8 : 6,
    col = () => P.stoneC(r, fr, 0.5),
    mk = g.mk;
  scheibe(g, m, kreis(u, v, R + 0.02, 16), o, m.at(u, v, o), glas(R * 2, pal, 3));
  g.mk = M.stone;
  g.arc(m, u, v, R, R + 0.2, 0, TAU, 18, -0.02, 0.25, col);
  g.arc(m, u, v, R - 0.05, R + 0.03, 0, TAU, 20, 0, 0.31, fr);
  g.arc(m, u, v, R * 0.22, R * 0.22 + 0.06, 0, TAU, 10, o, o + 0.1, fr);
  const b = (R * 0.94 * Math.sin(Math.PI / n)) / (1 + Math.sin(Math.PI / n));
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU,
      c = Math.cos(a),
      s = Math.sin(a),
      q = R - b - 0.04;
    g.beam(m, u + c * R * 0.25, v + s * R * 0.25, u + c * (q - b * 0.6), v + s * (q - b * 0.6), 0.05, o, o + 0.09, fr);
    g.arc(m, u + c * q, v + s * q, b - 0.045, b, a - 2, a + 2, 7, o, o + 0.1, fr);
  }
  g.mk = mk;
}, 1);
// Portal: Bögen in Stufen, Säulchen, darüber ein kleiner Giebel
const portal = phase(function (g, m, u, r, { w, h, e, fr, paint, wim }) {
  P.door(g, m, u, r, { w, h, paint, stoneC: fr, goth: e });
  const mk = g.mk;
  g.mk = M.stone;
  for (let k = 1; k < 4; k++) {
    const A = P.mkArch(w + k * 0.3, e * (w + k * 0.3)),
      s = h - P.mkArch(w, e * w).rise,
      c = k % 2 ? mixc(fr, PAL.brick[1], 0.3) : fr;
    A.ring(g, m, u, s, 0.13, 0, 0.12 + k * 0.09, () => P.stoneC(r, c, 0.6));
    for (const z of [-1, 1]) {
      const x = u + z * (w / 2 + k * 0.15 + 0.06),
        q = m.at(x, 0, 0.06 + k * 0.09),
        f = new Frame(q[0], q[1], q[2]);
      g.cyl(f, 0, 0.12, 0, 0.06, 0.06, s - 0.24, 6, c);
      g.hx(m, x - 0.1, x + 0.1, s - 0.14, s + 0.02, 0, 0.16 + k * 0.09, fr);
      g.hx(m, x - 0.1, x + 0.1, -0.1, 0.13, 0, 0.16 + k * 0.09, fr);
    }
  }
  if (wim) {
    const y = h + 0.35,
      b = w / 2 + 0.75;
    for (const z of [-1, 1]) g.beam(m, u + z * b, y, u, y + b * 1.5, 0.16, 0.05, 0.42, fr);
    g.arc(m, u, y + b * 0.42, 0, 0.2, 0, TAU, 8, 0.1, 0.3, GOLD);
    const q = m.at(u, y + b * 1.5, 0.24);
    zier(g, new Frame(q[0], q[1], q[2]), fr);
  }
  g.mk = mk;
}, 1);
// Kreuzblume und Fiale
function zier(g, f, c, k = 1) {
  g.cyl(f, 0, -0.1, 0, 0.05 * k, 0.04 * k, 0.4 * k, 5, c);
  g.sphere(f.p(0, 0.22 * k, 0), 0.15 * k, 0.07 * k, 0.15 * k, c, 0, 6, 4);
  g.sphere(f.p(0, 0.4 * k, 0), 0.07 * k, 0.1 * k, 0.07 * k, c, 0, 5, 4);
}
export function fiale(g, f, c, h = 1.3, b = 0.2) {
  g.box(f, 0, -0.15, 0, b * 2, h * 0.35 + 0.15, b * 2, c);
  g.box(f, 0, h * 0.35, 0, b * 2.5, 0.07, b * 2.5, c);
  g.cyl(f, 0, h * 0.35 + 0.07, 0, b * 1.25, 0.03, h * 0.65, 4, c);
  zier(g, f.sub(0, h, 0), c, 0.55);
}
export function church(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, ...a),
    q = R(1),
    swap = it.d > it.w,
    L = Math.max(it.w, it.d),
    D1 = Math.min(it.w, it.d), // samt Querhaus
    // vom Spieler gezogen, siehe kirche-hand.js. Ohne qh ist alles wie immer
    arm = it.qh === undefined ? null : clamp(it.qh, 0, (D1 - 2.6) / 2),
    near = ctx.nearPath(it.x, it.z);
  let rot = it.rot + (swap ? Math.PI / 2 : 0);
  const um = it.vr ?? (near && local({ x: it.x, z: it.z, rot }, near.x, near.z)[0] > 0 ? 1 : 0); // vorn ist, wo der Weg vorbeikommt
  if (um) rot += Math.PI;
  const w1 = R(40),
    f = new Frame(it.x, ctx.y0, it.z, rot),
    // ohne Wahl ist jede Kirche aus Stein, mal Bruchstein, mal Quader
    mat = it.mat || 'stein',
    st = mat === 'ziegel' ? (w1.is(0.6) ? 4 : 3) : w1.i(2),
    sc = PAL.stone[q.i(5)],
    bc = pick(it, 'wc', PAL.brick, R(41)),
    lt = mixc(sc, PAL.plaster[3], 0.45),
    pc = pick(it, 'wc', PAL.plaster, R(2)),
    rk = it.roof || q.p(['schiefer', 'ziegel', 'schindel']),
    rc = pick(it, 'rc', PAL[rk], R(3)),
    tc = PAL.timber[q.i(5)],
    form = it.fs || R(20).p(['mass', 'mass', 'spitz', 'drei', 'rund']),
    e = form === 'rund' ? 0 : 0.42,
    pal = it.gl ? PALS.indexOf(it.gl) : -1,
    p0 = R(42).i(4),
    farbe = (i) => (pal < 0 ? [p0, (p0 + 1) % 5, (p0 + 4) % 5][Math.abs(i) % 3] : pal),
    mot = MOT[it.mo] ?? [0, 2, 1, 4][R(43).i(4)],
    H = 2.6 + it.h * 0.9,
    D0 = arm === null ? D1 : D1 - 2 * arm, // ohne Querhaus
    // Eine Kreuzkirche hat rund ums Schiff Platz für ihre Türme
    D = arm !== null && it.bo === 'kreuz' ? Math.min(D1, D0 / 0.64) : D0;
  const bau = it.bo || (D > 7.5 ? R(44).p(['schiff', 'schiff', 'kreuz']) : R(44).p(['saal', 'kreuz', 'saal'])),
    ts = it.ts || (D > 7 ? R(45).p(['west', 'zwei', 'zwei', 'seite', 'mitte']) : R(45).p(['west', 'west', 'seite', 'reiter'])),
    chor = it.ch || R(46).p(['eck', 'rund', 'gerade']),
    T = ts === 'zwei' ? clamp(D * 0.36, 1.7, 3.6) : ts === 'mitte' ? clamp(D * 0.4, 1.9, 4.2) : clamp(D * (bau === 'schiff' ? 0.46 : 0.56), 2.3, 5),
    dn = bau === 'schiff' ? D * 0.5 : bau === 'kreuz' ? (arm === null ? D * 0.64 : D0) : ts === 'seite' ? D - T * 0.6 : ts === 'zwei' ? D * 0.86 : D,
    sg = R(47).is(0.5) ? 1 : -1,
    zc = bau === 'saal' && ts === 'seite' ? (-sg * (D - dn)) / 2 : 0,
    hn = bau === 'schiff' ? H * 1.45 : H,
    vorn = ts === 'west' ? T * 0.86 : ts === 'zwei' ? 0.35 : 0.1,
    cd0 = dn * (chor === 'gerade' ? 0.42 : 0.4),
    cd = it.cl === undefined ? cd0 : clamp(it.cl, cd0, Math.max(cd0, L - vorn - 2.4)), // länger gezogen: vor der Rundung kommt ein gerades Stück
    nl = Math.max(2.4, L - vorn - cd),
    cx = -L / 2 + vorn + nl / 2,
    nf = f.sub(cx, 0, zc),
    lim2 = ctx.ymin - ctx.y0;
  g.fm = { rs: R(48).i(3), rp: 0, sd: it.seed };
  const wall = (m, l, v0, v1, t, op = [], lim = null) => {
      if (mat === 'putz') {
        P.stone(g, m, l, v0, Math.min(v1, v0 + 0.8), op, sc, t, { lim });
        if (v1 > v0 + 0.8) lim ? P.stone(g, m, l, v0 + 0.8, v1, op, sc, t, { lim }) : P.plaster(g, m, l, v0 + 0.8, v1, op, pc, t);
      } else P.mauer(g, m, l, v0, v1, op, sc, t, { st, bc, lim });
    },
    sims = (m, v, a = 0, b = m.L, o = 0.17) => g.hx(m, a - 0.1, b + 0.1, v - 0.1, v + 0.1, -0.05, o, vary(q, lt, 0.06)),
    dach = (fr, o) => P.gableRoof(g, fr, { p: 1.45, ov: 0.38, ox: 0.28, kind: rk, col: rc, mat: mat === 'putz' ? 'putz' : 'stein', pc: mat === 'putz' ? pc : sc, tc, X: { st, bc, sc, jk: 0 }, seed: it.seed, winr: 0, ...o }),
    sockel = (S, r, skip) => {
      for (const [i, m] of S.entries()) if (!skip?.[i]) P.stone(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.12) }, m.L, lim2 - 0.5, 0.3, [], sc, r, { t: 0.4, row: 0.34, len: 0.62, seg: m.round ? 0.9 : 9 });
    };
  // Fensterreihe einer Wand mit Strebepfeilern dazwischen
  let griff = null;
  const bahn = (m, v0, h, key, { frei = () => true, pf = 0, a = 0, b = m.L } = {}) => {
    const n = Math.max(1, Math.round((b - a) / (form === 'mass' ? 2.9 : form === 'drei' ? 3 : 2.5))),
      by = (b - a) / n,
      w = clamp({ mass: 1.6, drei: 1.95, spitz: 0.95, rund: 1.15 }[form] * (it.fw ?? 1), 0.4, by - (pf ? 0.7 : 0.45)),
      hh = clamp((h - v0 - 0.45) * (it.fh ?? 0.92), 0.7, h - v0 - 0.4),
      out = [],
      l = [];
    for (let i = 0; i < n; i++) {
      const u = a + (i + 0.5) * by;
      if (w < 0.4 || !frei(u) || ctx.hit(...m.at(u, (v0 + h) / 2, 0.7))) continue;
      if (form === 'drei' && w > 0.9) {
        // drei schlanke Fenster, das mittlere höher
        const b = w / 3 - 0.16;
        for (const k of [-1, 0, 1]) out.push([loch(u + (k * w) / 3, v0, b, hh * (k ? 0.82 : 1), e), i + k, 1]);
      } else out.push([loch(u, v0, w, Math.max(hh, w * 0.8), e), i, form === 'mass' ? clamp(Math.round(w / 0.52), 1, 5) : form === 'rund' && w > 1.3 ? 2 : 1]);
      l.push(u);
    }
    wall(m, m.L, 0, h, R(5, key), out.map((o) => o[0]));
    out.forEach(([k, i, n], j) => fenster(g, m, k, R(6, key, j), { fr: lt, form, pal: farbe(i + key), mot, n }));
    if (l.length && !griff) {
      const u = l[l.length >> 1];
      griff = m.at(u + w / 2, v0 + hh, 0.35);
    }
    if (pf)
      for (let i = 0; i <= n; i++) {
        const u = clamp(a + i * by, a + 0.27, b - 0.27);
        if (frei(u) && !ctx.hit(...m.at(u, 1, 0.8))) P.pier(g, m, u, 0.42, h * 0.88, lt, q, pf, lim2 - 0.4);
      }
    return { n, by };
  };
  // ---------- Querhaus: Lage bestimmen, bevor die Schiffswände kommen ----------
  const kr = arm === null ? bau === 'kreuz' : arm > 0,
    kw = clamp(dn * 0.82, 2, nl * 0.5),
    kx0 = ts === 'mitte' && !kr ? 0 : nl / 2 - kw / 2 - nl * 0.1,
    kl = [Math.min(kx0, -nl / 2 + kw / 2 + (ts === 'seite' ? T : 0) + 0.3), nl / 2 - kw / 2 - 0.3], // so weit lässt es sich verschieben
    kx = it.qx === undefined ? kx0 : clamp(it.qx * nl, ...kl),
    offen = (m) => (u) => {
      const p = m.at(u, 1, 0);
      return !kr || Math.abs(local({ x: nf.x, z: nf.z, rot: nf.r }, p[0], p[2])[0] - kx) > kw / 2 + 0.45;
    },
    // Fenster nicht hinter Türme
    turmfrei = (m) => (u) => {
      if (ts !== 'seite' && ts !== 'zwei') return true;
      const p = m.at(u, 1, 0),
        [x, z] = local({ x: f.x, z: f.z, rot: f.r }, p[0], p[2]);
      return x > -L / 2 + T + 0.4 || (ts === 'seite' && z * sg < D / 2 - T - 0.3);
    };
  // ---------- Schiff ----------
  const S = rectSides(nf, nl / 2, dn / 2, 0),
    sd = [S[0], S[2]];
  if (bau !== 'schiff') {
    sockel(S, R(4));
    sd.forEach((m, i) => bahn(m, 1.05, hn, i, { frei: (u) => offen(m)(u) && turmfrei(m)(u), pf: 0.55 }));
  } else {
    // Basilika: niedrige Seitenschiffe, darüber Fenster im hohen Mittelschiff und Strebebögen
    const sw = (D - dn) / 2,
      ha = H * 0.78,
      hw = ha + sw * 0.8;
    sockel(rectSides(nf, nl / 2, D / 2, 0), R(4));
    for (const [i, s] of [
      [0, 1],
      [1, -1],
    ]) {
      const m = i ? wallMap(nf, nl / 2, -D / 2, -nl / 2, -D / 2) : wallMap(nf, -nl / 2, D / 2, nl / 2, D / 2),
        c = sd[i],
        B = bahn(m, 0.95, ha, i, { frei: (u) => offen(m)(u) && turmfrei(m)(u), pf: 0.62 });
      // Obergaden
      const n = B.n,
        w = clamp(0.8 * (it.fw ?? 1), 0.4, B.by - 0.5),
        h2 = hn - hw - 0.75,
        op = [];
      if (h2 > 0.7) for (let k = 0; k < n; k++) if (offen(c)((k + 0.5) * B.by) && turmfrei(c)((k + 0.5) * B.by)) op.push(loch((k + 0.5) * B.by, hw + 0.35, w, Math.max(h2, w * 0.8), e));
      wall({ ...c, at: c.at }, c.L, ha - 0.2, hn, R(5, 7, i), op);
      op.forEach((k, j) => fenster(g, c, k, R(6, 7, i, j), { fr: lt, form, pal: farbe(j + 1), mot: mot === 2 ? 0 : mot, n: w > 0.95 ? 2 : 1 }));
      // Pultdach
      const x0 = nl / 2 + 0.22,
        len = hyp(sw + 0.35, hw - ha + 0.28);
      P.tiles(g, { at: (u, v, o) => {
        const t = v / len;
        return nf.p(s * (u - x0), lerp(ha - 0.2, hw, t) + o * 0.8, s * (D / 2 + 0.35 - t * (sw + 0.35) + o * 0.55));
      } }, len, () => [0, 2 * x0], rk, rc, R(9, i));
      sims(c, hw + 0.08, 0, c.L, 0.13);
      // Stirnwände unter dem Pultdach
      for (const z of [-1, 1]) {
        const a = [z * (nl / 2), s * (D / 2)],
          b = [z * (nl / 2), s * (dn / 2 - 0.1)],
          vor = s * z > 0,
          w = vor ? wallMap(nf, ...a, ...b) : wallMap(nf, ...b, ...a),
          k = (v) => clamp((v - ha + 0.15) / (hw - ha), 0, 1) * (sw + 0.1);
        wall(w, w.L, 0, hw - 0.1, R(5, 8, i, z + 1), [], (v) => (vor ? [k(v), w.L] : [0, w.L - k(v)]));
      }
      // Strebebögen
      if (e && hn - hw > 1.1)
        for (let k = 1; k < n; k++) {
          const x = s * (-nl / 2 + k * B.by),
            y = hn - 0.55 - (sw + 0.3) * 0.75,
            A = { at: (u, v, o) => nf.p(x + o, y + v * 0.75, s * (dn / 2 + u)) };
          if (!offen(m)(k * B.by) || !turmfrei(m)(k * B.by)) continue;
          g.mk = M.stone;
          g.arc(A, 0, 0, sw + 0.1, sw + 0.36, 0, Math.PI / 2, 7, -0.15, 0.15, () => P.stoneC(q, lt, 0.5));
          g.mk = M.box;
          fiale(g, nf.sub(x, 0, s * (D / 2 + 0.25)).sub(0, ha * 0.92, 0), lt, Math.max(1.2, y - ha + 1.5), 0.2);
        }
    }
  }
  const RF = dach(nf, { L: nl, D: dn / 2, y: hn, ends: [1, 1] });
  // ---------- Querhaus ----------
  if (kr) {
    const kf = nf.sub(kx, 0, 0, Math.PI / 2),
      Q = rectSides(kf, D1 / 2, kw / 2, 0),
      vorstand = D1 / 2 - (bau === 'schiff' ? D : dn) / 2;
    sockel(Q, R(4, 1));
    // Weit herausgezogen bekommen auch die Seiten der Arme Fenster
    for (const s of [0, 2])
      if (arm !== null && vorstand > 2.6) bahn(Q[s], 1.05, hn, 20 + s, { frei: (u) => Math.min(u, D1 - u) < vorstand - 0.5, pf: 0.5 });
      else wall(Q[s], Q[s].L, 0, hn, R(5, 20 + s));
    for (const s of [1, 3]) {
      const m = Q[s];
      if (kw > 2.6) {
        const w = clamp(kw * 0.42 * (it.fw ?? 1), 0.6, kw - 1.1),
          k = loch(kw / 2, 1.05, w, clamp((hn - 1.3) * (it.fh ?? 0.92), 1, hn - 1.35), e);
        wall(m, m.L, 0, hn, R(5, 20 + s), [k]);
        fenster(g, m, k, R(6, 20 + s), { fr: lt, form, pal: farbe(s), mot, n: form === 'spitz' ? 1 : clamp(Math.round(w / 0.55), 1, 4) });
      } else bahn(m, 1.05, hn, 20 + s);
      rose(g, m, kw / 2, hn + kw * 0.24, clamp(kw * 0.13, 0.28, 0.8), R(12, s), { fr: lt, pal: farbe(s + 1) });
      for (const u of [0.27, m.L - 0.27]) P.pier(g, m, u, 0.54, hn * 0.92, lt, q, 0.6, lim2 - 0.4);
    }
    const RQ = dach(kf, { L: D1, D: kw / 2, y: hn, seed: it.seed + 5 });
    for (const s of [-1, 1]) zier(g, kf.sub(s * (D1 / 2 + 0.2), RQ.ridge + 0.05, 0), lt, 1.1);
  }
  // ---------- Chor ----------
  const lc = chor === 'gerade' ? 0 : cd - cd0, // gerades Stück vor der Rundung
    af = nf.sub(nl / 2 + lc, 0, 0),
    hc = Math.min(H * 0.9, hn);
  if (chor === 'gerade') {
    const cw = dn * 0.7,
      cf = af.sub(cd / 2 - 0.1, 0, 0),
      C = rectSides(cf, cd / 2 + 0.1, cw / 2, 0),
      w = clamp(cw * 0.46 * (it.fw ?? 1), 0.6, cw - 0.9),
      k = loch(cw / 2, 1.05, w, clamp((hc - 1.2) * (it.fh ?? 0.92) + 0.25, 1, hc - 1.15), e);
    sockel(C, R(4, 2), { 3: 1 });
    for (const s of [0, 2]) cd > cd0 + 1.2 ? bahn(C[s], 1.05, hc, 30 + s, { pf: 0.5 }) : wall(C[s], C[s].L, 0, hc, R(5, 30 + s));
    wall(C[1], cw, 0, hc, R(5, 31), [k]);
    fenster(g, C[1], k, R(6, 31), { fr: lt, form, pal: farbe(2), mot, n: clamp(Math.round(w / 0.55), 1, 4) });
    rose(g, C[1], cw / 2, hc + cw * 0.24, clamp(cw * 0.12, 0.24, 0.7), R(12, 9), { fr: lt, pal: farbe(1) });
    dach(cf, { L: cd + 0.2, D: cw / 2, y: hc, seed: it.seed + 9, ends: [1, 0] });
    for (const u of [0.27, cw - 0.27]) P.pier(g, C[1], u, 0.5, hc * 0.9, lt, q, 0.6, lim2 - 0.4);
  } else {
    const ar = cd0,
      eck = chor === 'eck' || st > 2 || mat === 'putz',
      hr = Math.min(ar * 1.7, (hn + (RF.ridge - hn) * 0.92 - hc)),
      a = (i) => [Math.cos(Math.PI / 2 - (i * Math.PI) / 5) * ar, Math.sin(Math.PI / 2 - (i * Math.PI) / 5) * ar];
    if (eck) {
      const C = [...Array(5)].map((_, i) => wallMap(af, ...a(i), ...a(i + 1)));
      sockel(C, R(4, 2));
      C.forEach((m, i) => {
        const w = clamp(m.L * 0.5 * (it.fw ?? 1), 0.36, m.L - 0.36),
          k = loch(m.L / 2, 1.05, w, clamp((hc - 1.3) * (it.fh ?? 0.92), 0.8, hc - 1.3), e),
          da = m.L > 0.8 && !ctx.hit(...m.at(m.L / 2, 1.5, 0.7));
        wall(m, m.L, 0, hc, R(5, 30 + i), da ? [k] : []);
        if (da) fenster(g, m, k, R(6, 30 + i), { fr: lt, form, pal: farbe(i), mot, n: w > 1 ? 2 : 1 });
        sims(m, hc - 0.08);
        if (i) P.pier(g, { at: (u, v, o) => af.p(a(i)[0] * (1 + o / ar) - (u * a(i)[1]) / ar, v, a(i)[1] * (1 + o / ar) + (u * a(i)[0]) / ar) }, 0, 0.42, hc * 0.88, lt, q, 0.55, lim2 - 0.4);
      });
    } else {
      const am = roundMap(af, ar, ar, 1);
      sockel([am], R(4, 2));
      P.stone(g, am, am.L, 0, hc, [], sc, R(7), { seg: 0.8 });
      for (const t of [0.12, 0.25, 0.38]) P.win(g, am, t * am.L, 1.1, clamp(0.72 * (it.fw ?? 1), 0.4, ar * 0.55), clamp((hc - 1.5) * (it.fh ?? 0.92), 0.8, hc - 1.5), R(8), { kind: e ? 'gothic' : 'arch', frame: lt, lit: 0.3, mull: 0, lead: glas(0.72, farbe((t * 8) | 0), mot) });
      for (let i = 0; i < 14; i++) g.hx(am, (i / 28) * am.L, ((i + 1) / 28) * am.L, hc - 0.2, hc - 0.02, -0.05, 0.17, lt);
    }
    if (lc > 0.05) {
      const cf = nf.sub(nl / 2 + lc / 2 - 0.1, 0, 0),
        C = rectSides(cf, lc / 2 + 0.1, ar, 0);
      sockel(C, R(4, 3), { 1: 1, 3: 1 });
      for (const s of [0, 2]) {
        lc > 1.3 ? bahn(C[s], 1.05, hc, 40 + s, { pf: 0.5 }) : wall(C[s], C[s].L, 0, hc, R(5, 43 + s));
        sims(C[s], hc - 0.08, 0, C[s].L);
      }
      const p = (hr - 0.05) / (ar + 0.36);
      dach(cf, { L: lc + 0.2, D: ar, y: hc, p, ox: 0, seed: it.seed + 9, ends: [0, 0] });
    }
    P.coneRoof(g, af, hc - 0.05, ar + 0.36, hr, rk, rc, R(9), { fl: 0.05, poly: eck ? 10 : 0 });
  }
  // ---------- Türme ----------
  const turm = (tf, T, y0, TH, key, tor) => {
    const S = rectSides(tf, T / 2, T / 2, 0),
      sp = it.top || R(49).p(e ? ['spitz', 'spitz', 'acht', 'acht', 'zinnen', 'sattel'] : ['zwiebel', 'zelt', 'acht', 'sattel']);
    if (y0 <= 0) sockel(S, R(10, key));
    const bh = clamp(TH * 0.2, 1.3, 2.4),
      n = T > 2.6 ? 2 : 1,
      w = clamp((T / n) * 0.42, 0.45, 0.95);
    S.forEach((m, s) => {
      const op = [];
      for (let i = 0; i < n; i++) op.push(loch((T * (i + 1)) / (n + 1) + (n > 1 ? (i ? 0.08 : -0.08) * T : 0), TH - bh - 0.55, w, bh, e));
      // schmales Buntglas über dem Portal und an den freien Seiten
      const mitte = TH - bh - 2.2 - Math.max(y0, 1),
        lang = !tor && y0 <= 0 && s !== 1 && mitte > 2.4 && T > 1.9 ? loch(T / 2, 1.4, clamp(T * 0.24 * (it.fw ?? 1), 0.4, T - 1.1), clamp(mitte * 0.6, 1.2, 4), e) : null;
      if (lang) op.push(lang);
      wall(m, T, y0, TH, R(11, key, s), op);
      if (lang) fenster(g, m, lang, R(6, 50, key, s), { fr: lt, form, pal: farbe(s), mot, n: 1 });
      for (let i = 0; i < n; i++) schall(g, m, op[i], R(12, key, s, i), lt, tc);
      for (const u of [0, T]) P.quoins(g, m, u, u ? -1 : 1, Math.max(y0, 0), TH - 0.2, lt, q, { o1: 0.13, w: [0.3, 0.5], h: 0.45 });
      for (const v of [TH - bh - 0.85, TH - 0.12]) if (v > y0 + 0.4) sims(m, v, 0, T, 0.2);
      // Bogenfries unter der Traufe
      for (let i = 0, k = Math.round(T / 0.46); i < k; i++) g.arc(m, ((i + 0.5) * T) / k, TH - 0.36, T / k / 2 - 0.05, T / k / 2, 0, Math.PI, 3, 0, 0.13, lt);
      if (y0 <= 0 && T > 2.2 && (s === 3 || !(s & 1))) for (const u of [0.24, T - 0.24]) if (!ctx.hit(...m.at(u, 1, 0.8))) P.pier(g, m, u, 0.48, TH * 0.55, lt, q, 0.55, lim2 - 0.4);
      const y = TH - bh - 1.75;
      if (s !== 1 && T > 1.9 && y > (s === 3 && tor ? 5.6 : 3.4) && y > y0 + 1.2 && (key === 0 || s === 3)) uhr(g, m, T / 2, y, clamp(T * 0.15, 0.36, 0.6));
    });
    if (tor) {
      const m = S[3],
        ph = clamp(TH * 0.32, 2.3, 3),
        pw = clamp(T * 0.42, 1.1, 1.9);
      portal(g, m, T / 2, R(21), { w: pw, h: ph, e: e ? 0.3 : 0, fr: lt, paint: PAL.paint[q.i(7)], wim: 0 });
      const rr = clamp(T * 0.24, 0.45, 1.1),
        y = ph + rr + 0.95;
      if (y + rr < TH - bh - 1) rose(g, m, T / 2, y, rr, R(22), { fr: lt, pal: farbe(0) });
      g.out.door = m.at(T / 2, 0, 1);
      for (const k of [-1, 1]) P.lantern(g, m, T / 2 + k * (pw / 2 + 0.75), 1.8, q);
    }
    return helm(g, tf, S, T, TH, sp, key);
  };
  const helm = (g, tf, S, T, TH, sp, key) => {
    const eckig = (fn) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([a, b]) => fn(tf.sub((a * T) / 2, TH, (b * T) / 2)));
    let y = TH;
    if (sp === 'zwiebel') {
      const k = T / 2 + 0.1;
      S.forEach((m) => g.hx(m, -0.3, T + 0.3, TH - 0.05, TH + 0.16, -0.5, 0.3, lt));
      P.dome(g, tf, TH + 0.14, [[1.05, 0], [0.98, 0.14], [0.78, 0.3], [0.72, 0.42], [0.86, 0.58], [1.04, 0.82], [1.06, 1.05], [0.9, 1.3], [0.62, 1.52], [0.34, 1.72], [0.16, 1.95], [0.08, 2.3]].map(([a, b]) => [a * k, b * k]), rk === 'ziegel' ? hex(0x5e8f7c) : rc, R(14, key), 14);
      y = TH + 2.3 * k + 0.4;
    } else if (sp === 'acht') {
      // vier Giebel mit kleinen Rosen, dahinter der achteckige Helm
      S.forEach((m, s) => {
        const l = (v) => [(v - TH) / 1.56, T - (v - TH) / 1.56];
        wall(m, T, TH - 0.02, TH + T * 0.76, R(15, key, s), [], l);
        for (const z of [-1, 1]) g.beam(m, T / 2 + z * (T / 2 + 0.12), TH - 0.08, T / 2, TH + T * 0.83, 0.17, -0.3, 0.2, lt);
        rose(g, m, T / 2, TH + T * 0.26, T * 0.12, R(15, key, s, 1), { fr: lt, pal: farbe(s) });
        zier(g, tf.sub(...[[0, T / 2], [T / 2, 0], [0, -T / 2], [-T / 2, 0]][s].flatMap((v, i) => (i ? [TH + T * 0.85, v] : [v]))), lt);
      });
      P.coneRoof(g, tf, TH + 0.1, T * 0.56, T * 2.2, rk, rc, R(14, key), { fl: 0.02, poly: 8 });
      if (e) eckig((c) => fiale(g, c, lt, T * 0.62, 0.17));
      y = TH + T * 2.2 + 0.1;
    } else if (sp === 'sattel') {
      const RT = dach(tf.sub(0, 0, 0, Math.PI / 2), { L: T, D: T / 2, y: TH, ov: 0.3, ox: 0.05, gable: 1, mat: 'stein', pc: sc, seed: it.seed + 1 + key });
      y = RT.ridge + 0.1;
    } else if (sp === 'zinnen') {
      S.forEach((m, s) => P.battle(g, m, T, TH + 0.1, R(13, key, s), sc, { w: 0.5, gap: 0.4, form: R(16).i(4) }));
      eckig((c) => fiale(g, c, lt, 1.9, 0.24));
      P.coneRoof(g, tf, TH + 0.1, T * 0.4, T * 0.42, rk, rc, R(14, key), { fl: 0, poly: 8 });
      y = TH + T * 0.42 + 0.3;
    } else {
      const h = sp === 'spitz' ? T * 2.2 : T * 0.95,
        W = T / 2 + 0.34,
        sl = hyp(W, h),
        k = (t) => W * (1 - t) * (1 - 0.16 * Math.sin(Math.PI * t));
      for (let s = 0; s < 4; s++) {
        const ff = tf.sub(0, 0, 0, (s * Math.PI) / 2);
        P.tiles(g, { at: (u, v, o) => {
          const t = v / sl;
          return ff.p((u - W) * (k(t) / Math.max(0.001, W * (1 - t))), TH - 0.1 + h * t + (o * W) / sl, k(t) + (o * h) / sl);
        } }, sl, (v) => [(W * v) / sl, 2 * W - (W * v) / sl], rk, rc, R(14, key, s));
        // Dachhäuschen und Krabben an den Graten
        if (sp === 'spitz') {
          if (T > 2) {
            const z = k(0.17) - 0.02;
            g.box(ff, 0, TH + h * 0.12, z - 0.22, 0.5, 0.62, 0.5, tc);
            g.quad(ff.p(-0.17, TH + h * 0.12 + 0.1, z + 0.04), ff.p(0.17, TH + h * 0.12 + 0.1, z + 0.04), ff.p(0.17, TH + h * 0.12 + 0.52, z + 0.04), ff.p(-0.17, TH + h * 0.12 + 0.52, z + 0.04), DARK);
            g.cyl(ff, 0, TH + h * 0.12 + 0.6, z - 0.22, 0.46, 0.02, 0.6, 4, rc);
          }
          if (e) for (let i = 1; i < 7; i++) g.sphere(ff.p(k(i / 7.5) + 0.03, TH - 0.1 + (h * i) / 7.5, k(i / 7.5) + 0.03), 0.085, 0.11, 0.085, lt, 0, 5, 4);
        }
      }
      if (e && sp === 'spitz') eckig((c) => fiale(g, c, lt, T * 0.55 + 0.4, 0.18));
      y = TH + h;
    }
    g.box(tf, 0, y - 0.2, 0, 0.08, 1.5, 0.08, GOLD);
    g.box(tf, 0, y + 0.75, 0, 0.6, 0.08, 0.08, GOLD);
    return y;
  };
  const tk = it.th ?? 1,
    TH = (hn + RF.H * 0.72 + it.h * (ts === 'zwei' ? 1.1 : 1.4)) * tk;
  let top = RF.ridge,
    tp;
  if (ts === 'west') {
    const tf = f.sub(-L / 2 + T / 2, 0, zc);
    top = turm(tf, T, 0, Math.max(TH, hn + 2.4), 0, true);
    tp = tf;
  } else if (ts === 'zwei') {
    for (const s of [1, -1]) {
      const tf = f.sub(-L / 2 + T / 2, 0, s * (D / 2 - T / 2));
      // der zweite Turm ist manchmal etwas kleiner geblieben
      const y = turm(tf, T, 0, Math.max(TH, hn + 2.2) * (s < 0 && R(50).is(0.3) ? 0.88 : 1), s > 0 ? 0 : 1, false);
      if (s > 0) (top = y), (tp = tf);
    }
  } else if (ts === 'seite') {
    const tf = f.sub(-L / 2 + T / 2 + 0.5, 0, sg * (D / 2 - T / 2));
    top = turm(tf, T, 0, Math.max(TH, hn + 2.4), 0, false);
    tp = tf;
  } else if (ts === 'mitte') {
    tp = nf.sub(kx, 0, 0);
    top = turm(tp, T, hn - 0.4, Math.max(TH, RF.ridge + 2.1), 0, false);
  } else {
    // Dachreiter mit offener Glockenstube
    const k = clamp(0.75 + D * 0.05, 0.8, 1.4) * Math.sqrt(tk),
      ff = nf.sub(-nl * 0.3, RF.ridge - 0.4, 0),
      a = (i) => [Math.sin(i * 0.785) * 0.42 * k, Math.cos(i * 0.785) * 0.42 * k];
    g.cyl(ff, 0, -0.3, 0, 0.5 * k, 0.5 * k, 1.05 * k, 8, mat === 'putz' ? pc : tc);
    g.cyl(ff, 0, 0.75 * k, 0, 0.56 * k, 0.56 * k, 0.1, 8, lt);
    for (let i = 0; i < 8; i++) g.tube(ff.p(a(i)[0], 0.8 * k, a(i)[1]), ff.p(a(i)[0], 1.75 * k, a(i)[1]), 0.05 * k, tc, 4);
    g.sphere(ff.p(0, 1.3 * k, 0), 0.21 * k, 0.24 * k, 0.21 * k, GOLD, 0, 8, 5);
    P.coneRoof(g, ff, 1.7 * k, 0.68 * k, 2.3 * k * tk, rk, rc, R(17), { poly: 8 });
    top = RF.ridge - 0.4 + 1.7 * k + 2.3 * k * tk;
    tp = nf.sub(-nl * 0.3, 0, 0);
  }
  // ---------- Schauseite ohne Turm davor: Portal, Rose, Giebel ----------
  if (ts !== 'west') {
    const m = S[3],
      a = ts === 'zwei' ? D - 2 * T : ts === 'seite' && bau !== 'saal' ? dn * 0.75 : dn,
      u = dn / 2,
      ph = clamp(hn * 0.55, 2.2, 3.1),
      pw = clamp(a * 0.36, 1, 2),
      rr = clamp(Math.min(a * 0.26, hn * 0.3) * Math.sqrt(it.fw ?? 1), 0.45, 1.5);
    wall(m, dn, 0, hn, R(5, 40));
    portal(g, m, u, R(21), { w: pw, h: ph, e: e ? 0.3 : 0, fr: lt, paint: PAL.paint[q.i(7)], wim: e && a > 3.6 && hn > ph + 2.6 });
    const y = Math.max(ph + rr + 0.75, Math.min(hn + dn * 0.12, ph + rr + 1.7));
    rose(g, m, u, y, rr, R(22), { fr: lt, pal: farbe(0) });
    if (a > 5 && ts !== 'zwei')
      for (const k of [-1, 1]) {
        const l = loch(u + k * a * 0.33, 1.1, clamp(a * 0.12, 0.5, 1), hn - 1.9, e);
        fenster(g, { ...m, at: (a, b, o) => m.at(a, b, o + 0.26) }, l, R(23, k + 1), { fr: lt, form, pal: farbe(k + 1), mot, n: 1 });
      }
    for (const k of [-1, 1]) P.lantern(g, m, u + k * (pw / 2 + 0.75), 1.8, q);
    if (ts !== 'zwei') for (const k of [0.27, dn - 0.27]) if (ts !== 'seite' || (k < 1 ? -1 : 1) !== sg) P.pier(g, m, k, 0.54, hn * 0.9, lt, q, 0.65, lim2 - 0.4);
    zier(g, nf.sub(-nl / 2 - 0.2, RF.ridge + 0.05, 0), lt, 1.3);
    g.out.door = m.at(u, 0, 1);
  } else wall(S[3], dn, 0, hn, R(5, 40));
  wall(S[1], dn, 0, hn, R(5, 41));
  sims(S[0], hn - 0.42, 0, nl, 0.14);
  sims(S[2], hn - 0.42, 0, nl, 0.14);
  // Grabsteine auf der freien Seite
  for (let i = 0; i < 11; i++) {
    const t = R(15, i),
      s = t.is(0.5) ? 1 : -1,
      p = nf.p(t.r(-nl / 2, nl / 2), 0, s * (D1 / 2 + t.r(1.9, 4.4)));
    if (!ctx.free(p[0], p[2], 0.5)) continue;
    const gy = ctx.h(p[0], p[2]);
    if (gy < -0.2) continue;
    const e = new Frame(p[0], gy, p[2], rot + t.r(-0.15, 0.15)),
      c = vary(t, PAL.stone[1], 0.2);
    if (t.is(0.35)) {
      g.box(e, 0, -0.1, 0, 0.12, 0.95, 0.12, c);
      g.box(e, 0, 0.5, 0, 0.5, 0.12, 0.12, c);
    } else {
      g.box(e, 0, -0.1, 0, 0.46, 0.62, 0.13, c);
      g.cyl(e, 0, 0.4, 0, 0.2, 0.12, 0.18, 7, c);
    }
    if (t.is(0.4)) mini.pot(g, e.sub(0.4, -0.1, 0.2), t);
  }
  g.out.top = ctx.y0 + top + 1;
  // Griffe: Höhe am First, Turm an der Spitze, Fenster an der Ecke eines Fensters
  g.out.first = nf.p(nl * 0.12, RF.ridge + 0.9, 0);
  g.out.turm = tp.p(0, Math.min(top + 1.9, RF.ridge + 1.6), 0); // tief genug, um im Bild zu bleiben
  if (griff) g.out.fen = griff;
  // Was man herausziehen kann, für die Griffe in kirche-hand.js
  g.out.zug = { bo: bau, ts, ch: chor, vr: um, qh: kr ? (D1 - (bau === 'schiff' ? D : dn)) / 2 : 0, cl: cd, cl0: cd0, kx: nl ? kx / nl : 0, kl: kl.map((v) => v / nl), kw, nl, vorn };
  return g;
}
// Schallöffnung mit schrägen Brettern
const schall = phase(function (g, m, k, r, fr, tc) {
  const { u, v, w, A, s } = k;
  g.hx(m, u - w / 2 - 0.05, u + w / 2 + 0.05, v - 0.05, v + k.h, -0.27, -0.22, DARK);
  for (let y = 0.05; y < k.h - 0.14; y += 0.24) {
    const b = k.half(y + 0.1);
    if (b > 0.1) g.hq(m, u - b, u + b, u - b, u + b, v + y, v + y + 0.09, -0.2, 0.0, vary(r, tc, 0.12));
  }
  A.ring(g, m, u, v + s, 0.16, -0.05, 0.13, () => P.stoneC(r, fr, 0.5));
  for (const z of [-1, 1]) P.quoins(g, m, u + (z * w) / 2, z, v, v + s, fr, r, { o0: -0.16, o1: 0.11, w: [0.15, 0.26], over: 0, h: 0.34 });
  g.brick(m, u - w / 2 - 0.2, u + w / 2 + 0.2, v - 0.14, v, -0.16, 0.2, fr);
}, 1);
const uhr = phase(function (g, m, u, v, R) {
  g.arc(m, u, v, 0.02, R, 0, TAU, 16, 0, 0.14, PAL.plaster[3]);
  g.arc(m, u, v, R, R + 0.11, 0, TAU, 16, 0, 0.19, GOLD);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      k = i % 3 ? 0.82 : 0.72;
    g.beam(m, u + Math.cos(a) * R * k, v + Math.sin(a) * R * k, u + Math.cos(a) * R * 0.94, v + Math.sin(a) * R * 0.94, 0.045, 0.13, 0.17, IRON);
  }
  g.beam(m, u, v, u + R * 0.36, v + R * 0.42, 0.065, 0.14, 0.18, IRON);
  g.beam(m, u, v, u - R * 0.1, v + R * 0.75, 0.05, 0.14, 0.18, IRON);
}, 2);
export { fenster as glasfenster, rose as rosette, fiale as fiale2, zier as kreuzblume, schall as schallloch };
