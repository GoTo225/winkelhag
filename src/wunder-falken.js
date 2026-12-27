// Falknerei: Rundvoliere, Greifenturm oder langes Vogelhaus, davor eine Wiese mit Falken auf ihren Blöcken
import { P, PAL, IRON, GOLD, DARK, M, K, B, Z, Frame, rectSides, wallMap, lerp, clamp, hyp, TAU, vary, mixc, hex, ast, dreh, holz, steinig, balken, mal, mauer, haus, start, form, auf, grund, bank, platz, sperr, lampe, greif, vogelart, block, bogensitz, kreist, flattert, mini, flag, flaeche, kreis, WL, STROH, LEDER, G } from './wunder-teile.js';
import { FOOT, LEICHT, FELD } from './util.js';
import { hausplatz, feld } from './werk-teile.js';
import { pyramid, lean } from './build2.js';
Object.assign(FOOT, { falknerei: 1 });
Object.assign(LEICHT, { falknerei: 1 });
FELD.falknerei = feld; // das Gerüst steht nur ums Haus, die Wiese bleibt frei
export const FALKEN = { voliere: 'Rundvoliere', turm: 'Greifenturm', halle: 'Vogelhaus' };
// Bodenfarbe: kurzer Rasen, Erde nur unter und vor den Häusern
const HOF = new Map();
export const falkenBoden = (it, { c1, poly }) => {
  const h = HOF.get(it.id);
  if (!h) return;
  poly(c1, h[0], 'rgb(0,95,0)');
  for (const p of h.slice(1)) poly(c1, p, 'rgb(0,60,0)');
};
const steht = (ctx, F, x, z) => ((p) => ctx.h(p[0], p[2]) - F.y)(F.p(x, 0, z));
// Rundes Gitterhaus mit Kuppel. kopf: 0 Kuppel, 1 Zwiebel, 2 Kegel
function voliere(g, ctx, f, rad, r, st, kopf, lo, hoch = 1) {
  const n = Math.max(8, Math.round(rad * 5)),
    H = clamp(1.5 + rad * 0.35, 1.7, 2.8),
    T = [rad * 1.02, rad * 1.35, rad * 1.25][kopf] * hoch,
    prof = (t) => (kopf === 0 ? [Math.cos((t * Math.PI) / 2), Math.sin((t * Math.PI) / 2)] : kopf === 1 ? [(1 - t) ** 0.55 * (1 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.25)) * (1 - t)), t] : [1 - t * 0.96, t + 0.1 * Math.sin(Math.PI * t)]),
    q = (a, t, o = 0) => ((e) => [Math.sin(a) * (e[0] * rad + o), 0.25 + H + e[1] * T, Math.cos(a) * (e[0] * rad + o)])(prof(t)),
    c = vary(r, st.pt, 0.05),
    c2 = mal(c, 0.8),
    ring = { L: TAU * rad, round: 1, at: (u, v, o) => f.p(Math.sin(u / rad) * (rad + o), v, Math.cos(u / rad) * (rad + o)) };
  mauer(g, ring, ring.L, lo, 0.3, st.sc, r, { t: 0.36, row: 0.3, len: 0.5, seg: 0.7 });
  // Sandboden
  for (let i = 0; i < 12; i++) g.quad(f.p(0, 0.16, 0), ...[0, 1, 2].map((k) => f.p(Math.sin(((i + k / 2) / 12) * TAU) * rad, 0.16, Math.cos(((i + k / 2) / 12) * TAU) * rad)), vary(r, hex(0xc9b083), 0.06));
  const tn = 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      b = ((i + 1) / n) * TAU,
      e = f.sub(Math.sin(a) * rad, 0, Math.cos(a) * rad, a);
    holz(g, () => g.box(e, 0, 0.25, 0, 0.1, H, 0.1, c));
    // Rippe der Kuppel
    ast(g, f, Array.from({ length: tn + 1 }, (_, k) => [...q(a, k / tn), 0.045, 0.05]), 4, c, { zu: 0 });
    // Gitter: gekreuzte Latten unten, Ringe und Stäbe oben
    const w = wallMap(f, Math.sin(a) * rad, Math.cos(a) * rad, Math.sin(b) * rad, Math.cos(b) * rad, 0),
      L = w.L ?? 2 * rad * Math.sin(Math.PI / n);
    if (i !== 0) {
      const m = 2;
      for (let k = 0; k < m; k++) {
        const v0 = 0.3 + (k * H) / m,
          v1 = 0.3 + ((k + 1) * H) / m;
        g.tube(w.at(0, v0, 0), w.at(L, v1, 0), 0.017, c2, 4);
        g.tube(w.at(L, v0, 0.02), w.at(0, v1, 0.02), 0.017, c2, 4);
      }
      for (const u of [0.33, 0.67]) g.tube(w.at(L * u, 0.3, 0), w.at(L * u, 0.25 + H, 0), 0.013, c2, 3);
    }
    for (const [y, s] of [[0.28, 0.13], [0.25 + H * 0.5, 0.07], [0.2 + H, 0.13]]) if (i || y > 1.8 || y < 0.3) balken(g, f, [Math.sin(a) * rad, y, Math.cos(a) * rad], [Math.sin(b) * rad, y, Math.cos(b) * rad], s, s, c);
    for (let k = 1; k < tn; k++) g.tube(f.p(...q(a, k / tn)), f.p(...q(b, k / tn)), 0.018, k % 2 ? c2 : GOLD, 3);
    if (rad > 1.6)
      for (let k = 0; k < tn - 2; k++) g.tube(f.p(...q((a + b) / 2, k / tn)), f.p(...q((a + b) / 2, (k + 1) / tn)), 0.013, c2, 3);
  }
  // Tür
  const a = Math.PI / n,
    e = f.sub(Math.sin(a) * rad, 0, Math.cos(a) * rad, a),
    hw = rad * Math.sin(Math.PI / n) - 0.06;
  holz(g, () => {
    for (const x of [-hw, 0, hw]) g.box(e, x, 0.3, 0.05, 0.05, 1.65, 0.05, st.tc);
    for (const y of [0.32, 1.1, 1.92]) g.box(e, 0, y, 0.05, hw * 2, 0.07, 0.05, st.tc);
  });
  g.sphere(e.p(hw - 0.08, 1.05, 0.11), 0.04, 0.04, 0.04, GOLD, 0, 5, 4);
  // Spitze mit goldenem Vogel
  const y = 0.25 + H + T;
  dreh(g, f, [[0.24, y - 0.1], [0.27, y], [0.1, y + 0.12], [0.06, y + 0.3], [0.12, y + 0.4], [0.02, y + 0.52]], 8, GOLD);
  const v = f.sub(0, y + 0.45, 0, r() * TAU);
  ast(g, v, [[0, 0, -0.3, 0.02], [0, 0.1, -0.05, 0.07], [0, 0.2, 0.12, 0.05], [0, 0.19, 0.24, 0.01]], 5, GOLD);
  for (const s of [-1, 1]) g.quad(v.p(0, 0.13, -0.1), v.p(0, 0.13, 0.1), v.p(s * 0.42, 0.42, 0.02), v.p(s * 0.36, 0.38, -0.16), GOLD);
  // Kletterbaum mit Vögeln
  const bh = H + T * 0.45,
    K_ = Math.max(2, Math.round(rad * 1.7));
  ast(g, f, [[0, 0.1, 0, 0.16], [0.05, bh * 0.4, 0.04, 0.12], [-0.04, bh * 0.75, 0, 0.08], [0.03, bh, 0.03, 0.04]], 6, hex(0x8a7458));
  for (let i = 0; i < K_; i++) {
    const w = i * 2.4 + 0.5,
      y = lerp(1.1, bh * 0.85, (i + 0.4) / K_),
      l = rad * r.r(0.5, 0.68),
      x = Math.sin(w) * l,
      z = Math.cos(w) * l;
    ast(g, f, [[0, y - 0.25, 0, 0.07], [x * 0.5, y - 0.02, z * 0.5, 0.05], [x, y, z, 0.035]], 5, hex(0x937c5e));
    greif(g, f.sub(x * 0.8, y + 0.02, z * 0.8, w + r.r(-0.5, 0.5)), r, { art: r.p(['falke', 'turm', 'habicht', 'uhu']), haube: false });
  }
  dreh(g, f, [[0.3, 0.15], [0.36, 0.28], [0.3, 0.27], [0, 0.23]], 9, P.stoneC(r, PAL.stone[3], 0.6), { x: rad * 0.5, z: -rad * 0.2 });
  sperr(g, f.p(0, 0, 0), rad + 0.15);
  const l = f.p(0, 0.25 + H * 0.96, 0);
  B.haenger(g, f.p(rad * 0.3, 0.3 + H + T * 0.75, rad * 0.3), T * 0.5, r, 4);
  return y + 0.9;
}
// Reck für mehrere Vögel mit Tuch darunter
function reck(g, e, L, r, n, y = 1.05) {
  const c = vary(r, PAL.wood[1], 0.1),
    t = r.p(Z.TUCH);
  holz(g, () => {
    for (const s of [-1, 1]) {
      g.box(e, s * L * 0.5, -0.1, 0, 0.09, y + 0.1, 0.09, c);
      g.box(e, s * L * 0.5, 0, 0, 0.12, 0.07, 0.5, c);
    }
  });
  g.tube(e.p(-L / 2 - 0.1, y + 0.02, 0), e.p(L / 2 + 0.1, y + 0.02, 0), 0.05, mal(c, 1.15), 6);
  for (let i = 0; i < 6; i++) g.quad(e.p(-L / 2 + 0.06 + (i / 6) * (L - 0.12), y - 0.02, 0.02), e.p(-L / 2 + 0.06 + ((i + 1) / 6) * (L - 0.12), y - 0.02, 0.02), e.p(-L / 2 + 0.06 + ((i + 1) / 6) * (L - 0.12), y - 0.5 - (i % 2) * 0.05, 0.03), e.p(-L / 2 + 0.06 + (i / 6) * (L - 0.12), y - 0.5 - ((i + 1) % 2) * 0.05, 0.03), i % 2 ? t : Z.LEINEN, K.cloth);
  for (let i = 0; i < n; i++) greif(g, e.sub((-0.5 + (i + 0.5) / n) * L + r.r(-0.06, 0.06), y + 0.06, 0, r.r(-0.35, 0.35)), r, { art: vogelart(r) });
}
// Handschuhe, Federspiel, Hauben an einem Brett
function geschirr(g, m, u, v, r) {
  holz(g, () => g.hx(m, u - 0.6, u + 0.6, v, v + 0.1, 0.03, 0.12, PAL.timber[1]));
  const n = [0, 1, 2, 3];
  for (const i of n) {
    const x = u - 0.45 + i * 0.3,
      k = (i + r.i(2)) % 3;
    if (k === 0) {
      const f = [m.at(x, v, 0.14), m.at(x, v - 0.2, 0.15), m.at(x + 0.02, v - 0.38, 0.15)];
      g.tube(f[0], f[1], 0.075, LEDER, 6);
      g.tube(f[1], f[2], 0.055, mal(LEDER, 1.25), 6);
      g.tube(f[1], m.at(x + 0.1, v - 0.28, 0.16), 0.022, mal(LEDER, 1.25), 4);
    } else if (k === 1) {
      g.tube(m.at(x, v, 0.14), m.at(x, v - 0.42, 0.14), 0.01, Z.SEIL, 3);
      for (const s of [-1, 1]) g.quad(m.at(x, v - 0.36, 0.15), m.at(x + s * 0.13, v - 0.5, 0.17), m.at(x + s * 0.09, v - 0.66, 0.16), m.at(x, v - 0.5, 0.15), s > 0 ? hex(0x9a8468) : hex(0x6d5a48));
    } else {
      g.arc(m, x, v - 0.14, 0.07, 0.1, 0, TAU, 8, 0.12, 0.14, hex(0x9a2a24));
      g.sphere(m.at(x, v - 0.26, 0.14), 0.045, 0.045, 0.045, GOLD, 0, 5, 4);
    }
  }
}
// Waage mit Gewichten auf einem Tisch, daneben ein Eimer
function wiegen(g, e, r) {
  mini.table(g, e, r);
  const y = 0.78;
  g.cyl(e, 0.2, y, 0, 0.12, 0.05, 0.06, 8, GOLD);
  g.tube(e.p(0.2, y, 0), e.p(0.2, y + 0.55, 0), 0.02, GOLD, 5);
  g.tube(e.p(-0.08, y + 0.5, 0), e.p(0.48, y + 0.56, 0), 0.016, GOLD, 4);
  for (const [x, h] of [[-0.08, 0.5], [0.48, 0.56]]) {
    for (const s of [-1, 1]) g.tube(e.p(x, y + h, 0), e.p(x + s * 0.1, y + h - 0.3, 0), 0.006, GOLD, 3);
    g.cyl(e, x, y + h - 0.33, 0, 0.06, 0.12, 0.04, 8, GOLD);
  }
  g.sphere(e.p(-0.38, y + 0.05, 0.05), 0.12, 0.05, 0.08, LEDER, 0, 6, 4);
  sperr(g, e.p(0, 0, 0), 0.75);
}
export function falknerei(it, ctx) {
  const { g, R, r, F, W, D, st } = start(it, ctx, 841, ['schindel', 'stroh', 'ziegel', 'schiefer']),
    fo = form(it, FALKEN, R(2), ['voliere', 'turm', 'halle', 'voliere']),
    h = clamp(it.h || 2, 1, 6),
    lo = Math.min(-0.3, ctx.ymin - ctx.y0 - 0.4),
    mat = R(3).p(fo === 'halle' ? ['holz', 'fach', 'fach'] : ['fach', 'holz', 'stein', 'putz']),
    klein = Math.min(W, D) < 4.2 || W < 5.6;
  let top = 4,
    tuer = null,
    wiese = [-W / 2 + 0.6, W / 2 - 0.6, D * 0.05, D / 2 - 0.4]; // Platz der Blöcke
  const erde = [];
  const sp = R(4).is(0.5) ? -1 : 1; // Seitentausch
  hausplatz(it, F, W, D);
  if (fo === 'voliere') {
    const rad = klein ? Math.min(W, D) / 2 - 0.12 : clamp(Math.min(W * 0.29, D * 0.44), 1.3, 3.6),
      x = klein ? 0 : sp * (W / 2 - rad - 0.1),
      z = klein ? 0 : D / 2 - rad - 0.15 - Math.max(0, D - 2 * rad - 0.3) * 0.35;
    const kopf = R(5).i(3);
    top = voliere(g, ctx, F.sub(x, 0, z), rad, R(6), st, kopf, lo, 1 + (h - 2) * 0.11);
    erde.push([F, x, z, rad]);
    tuer = F.p(x + 0.3, 0, z + rad + 0.6);
    if (!klein) {
      const w = clamp(W - 2 * rad - 0.6, 2.4, 9),
        d = clamp(D * 0.55, 2.3, 6),
        hx = -sp * (W / 2 - w / 2 - 0.05),
        hz = -D / 2 + d / 2 + 0.05,
        H = 2.35 + clamp(h - 2, 0, 1) * 2.1,
        f = F.sub(hx, 0, hz),
        A = haus(g, ctx, f, w, d, H, st, mat, R, 11, { lo, tuer: 0.5, giebel: w < d * 1.25, p: 1.25, fen: [1, 1, 1, 1] });
      hausplatz(it, f, w, d);
      erde.push([f, w, d]);
      top = Math.max(top, A.ridge + 0.9);
      P.chimney(g, f, w * 0.22 * sp, H + 0.4, -d * 0.18, A.ridge - H + 0.3, R(12), st.sc);
      g.out.smoke.push(f.p(w * 0.22 * sp, A.ridge + 1.1, -d * 0.18));
      P.lantern(g, A.front, A.front.L * 0.5 + 0.85, 1.75, R(13));
      if (w > 3.6) geschirr(g, A.front, A.front.L * 0.5 - 1.35, 1.6, R(14));
      tuer = f.p(0, 0, d / 2 + 0.7);
      B.treppe(g, ctx, A.front, A.front.L * 0.5, 1.1, 0.1, 0.3, F.y, st.sc, R(15));
      wiese = [-sp > 0 ? W / 2 - w : -W / 2 + 0.5, -sp > 0 ? W / 2 - 0.5 : -W / 2 + w, hz + d / 2 + 1.3, D / 2 - 0.35];
    }
  } else if (fo === 'turm') {
    const s = clamp(Math.min(W * 0.42, D * 0.6), 2, 3.6),
      x = klein ? 0 : sp * (W / 2 - s / 2 - 0.1),
      z = -D / 2 + s / 2 + 0.1 + (klein ? (D - s) * 0.3 : 0),
      H = 1.2 + h * 2.1,
      f = F.sub(x, 0, z),
      S = rectSides(f, s / 2, s / 2, 0),
      um = mat === 'holz' ? 'holz' : mat,
      hu = Math.min(H, 2.5); // unten immer Stein
    for (const [i, m] of S.entries()) {
      mauer(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.08) }, m.L, lo, hu, st.sc, R(21, i), { t: 0.4, row: 0.34, len: 0.6, op: i === 0 ? [{ u: s / 2, v: 0, w: 1, h: 2 }] : [] });
      P.quoins(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.08) }, 0, 1, 0, hu, st.lt, R(22, i));
      P.quoins(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.08) }, s, -1, 0, hu, st.lt, R(22, i));
      if (H > hu + 0.5) {
        const e = { ...m, at: (u, v, o) => m.at(u, v + hu, o) };
        B.wand(g, e, 0, H - hu, [], st, um, R(23, i));
        if (um === 'fach') P.timber(g, e, m.L, H - hu, [{ w: s / 2, blank: false, sill: 0.8 }, { w: s / 2, blank: true, sill: 0.8 }], st.tc, R(24, i), R(25).i(4), null);
        else holz(g, () => [0, s].forEach((u) => g.hx(e, u - 0.09, u + 0.09, 0, H - hu, -0.08, 0.12, st.tc)));
        holz(g, () => g.hx(e, -0.1, s + 0.1, -0.08, 0.1, -0.05, 0.17, st.tc));
        for (let y = 0.8; y + 1.1 < H - hu; y += 2.2) P.win(g, e, s * (um === 'fach' ? 0.25 : 0.5), y, 0.5, 0.8, R(26, i, y | 0), { frame: st.tc, paint: st.pt, kind: um === 'stein' ? 'arch' : 'rect', sh: um === 'stein' ? 0.075 : 0 });
      }
    }
    P.door(g, S[0], s / 2, R(27), { w: 0.95, h: 1.95, paint: st.pt, frame: st.tc, stoneC: st.lt });
    P.lantern(g, S[0], s / 2 + 0.78, 1.8, R(28));
    // offene Stube der Vögel
    const po = f.sub(0, H, 0),
      a = s / 2 + 0.34,
      hh = 2;
    holz(g, () => {
      for (let i = 0; i < 6; i++) g.box(po, 0, 0, -a + ((i + 0.5) * 2 * a) / 6, 2 * a, 0.1, (2 * a) / 6 - 0.015, vary(r, st.wc, 0.14));
      for (const [i, m] of rectSides(po, a, a, 0).entries()) {
        g.hx(m, -0.08, 2 * a + 0.08, -0.12, 0.02, -0.12, 0.08, st.tc);
        for (let u = 0.35; u < 2 * a; u += (2 * a - 0.7) / 3) balken(g, po, [0, 0, 0], [0, 0, 0], 0.001, 0.001, st.tc) || g.hx(m, u - 0.07, u + 0.07, -0.3, -0.1, -0.7, 0.16, st.tc);
        g.hx(m, 0, 2 * a, 0.86, 0.95, -0.06, 0.05, st.pt);
        g.hx(m, 0, 2 * a, 0.16, 0.23, -0.04, 0.03, st.tc);
        const n = Math.round(a * 5);
        for (let k = 1; k < n; k++) g.hx(m, (k * 2 * a) / n - 0.025, (k * 2 * a) / n + 0.025, 0.2, 0.88, -0.03, 0.02, k % 2 ? st.pt : st.tc);
        g.hx(m, 0, 2 * a, hh - 0.14, hh + 0.02, -0.12, 0.06, st.tc);
        for (const [u, e] of [[0.1, 1], [2 * a - 0.1, -1]]) g.beam(m, u, hh - 0.7, u + e * 0.6, hh - 0.12, 0.09, -0.08, 0.01, st.tc);
        if (i === 0 || i === 2) greif(g, po.sub((i ? -1 : 1) * s * 0.22, 0.95, (i ? -1 : 1) * a, i ? Math.PI : 0), r, { art: r.p(['adler', 'falke', 'uhu']) });
      }
      for (const u of [-1, 1]) for (const v of [-1, 1]) g.box(po, u * (a - 0.07), 0.02, v * (a - 0.07), 0.15, hh, 0.15, st.tc);
    });
    reck(g, po.sub(0, 0.1, 0, 0.4), s * 0.6, r, 2);
    B.haenger(g, po.p(0, hh + 0.3, 0), 0.5, r, 5.5);
    const ph = s * R(29).r(0.75, 1.15);
    pyramid(g, po, a + 0.35, hh - 0.08, ph, st, R(30), 1, R(31).r(0.05, 0.3));
    flag(g, po, 0, hh + ph - 0.25, 0, st.pt, R(32), { h: 1.3, l: 1.1 });
    top = H + hh + ph + 1.3;
    tuer = f.p(0, 0, s / 2 + 0.7);
    hausplatz(it, f, s, s);
    erde.push([f, s, s]);
    if (!klein) {
      // Stall mit Sitzstangen, vorn offen
      const w = clamp(W - s - 0.15, 2, 8),
        d = clamp(D * 0.42, 1.7, 3.4),
        q = F.sub(x - sp * (s / 2 + w / 2), 0, -D / 2 + d / 2 + 0.1),
        T = rectSides(q, w / 2, d / 2, 0),
        ho = 2.75,
        hv = 1.95;
      erde.push([q, w, d]);
      for (const i of [2, sp > 0 ? 3 : 1]) {
        const m = T[i];
        mauer(g, m, m.L, lo, 0.35, st.sc, R(33, i), { t: 0.36, row: 0.3 });
        P.boards(g, m, m.L, 0.35, i === 2 ? ho : hv + 0.05, [], st.wc, R(34, i));
      }
      mauer(g, T[0], w, lo, 0.12, st.sc, R(35), { t: 0.36, row: 0.3 });
      g.box(q, 0, -0.1, 0, w, 0.18, d - 0.1, hex(0xb09868));
      const n = Math.max(2, Math.round(w / 1.8));
      holz(g, () => {
        for (let i = 0; i <= n; i++) {
          const px = -w / 2 + 0.08 + (i * (w - 0.16)) / n;
          g.box(q, px, 0.05, d / 2 - 0.1, 0.14, hv - 0.02, 0.14, st.tc);
          if (i && i < n) g.box(q, px, 0.1, -0.1, 0.05, 1.5, d - 0.5, vary(r, st.wc, 0.1));
        }
        g.box(q, 0, hv - 0.08, d / 2 - 0.1, w, 0.16, 0.15, st.tc);
      });
      for (let i = 0; i < n; i++) {
        const px = -w / 2 + ((i + 0.5) * w) / n;
        reck(g, q.sub(px, 0.08, -d * 0.08), w / n - 0.75, r, 1 + (w / n > 1.7 ? r.i(2) : 0), 0.95);
      }
      lean(g, { L: w, at: (u, v, o) => q.p(-w / 2 + u, v, -d / 2 + o) }, -0.25, w + 0.25, ho + 0.15, hv, d + 0.45, st, R(36));
      const m = wallMap(q, -w / 2, d / 2 - 0.1, w / 2, d / 2 - 0.1, 0);
      P.lantern(g, m, 0.1, 1.5, r);
      if (w > 3) geschirr(g, { ...T[2], at: (u, v, o) => q.p(-w / 2 + u, v, -d / 2 + 0.05 + o) }, w / 2 - (w / n) * 0.5 + w / n, 1.75, r);
      sperr(g, q.p(0, 0, 0), Math.min(w, d) / 2);
      wiese = [-W / 2 + 0.6, W / 2 - 0.6, -D / 2 + Math.max(s, d) + 1.2, D / 2 - 0.35];
    } else wiese = [-W / 2 + 0.4, W / 2 - 0.4, z + s / 2 + 1.1, D / 2 - 0.2];
  } else {
    // lange Halle, vorn offen, am Ende ein Käfig mit flachem Gitterdach
    const kw = klein || W < 7.5 ? 0 : clamp(W * 0.26, 1.8, 3.4),
      w = W - 0.2 - kw,
      d = clamp(D * 0.5, 2, 4.6),
      x = sp * (kw / 2),
      q = F.sub(-x, 0, -D / 2 + d / 2 + 0.1),
      H = 2.5 + Math.max(0, h - 2) * 0.7,
      A = haus(g, ctx, q, w, d, H, st, mat, R, 41, { lo, tuer: null, fen: [0, 0, mat === 'holz' ? 0 : 1, 1], offen: 0, p: R(42).r(0.9, 1.35), hip: R(43).p([0, 0.5, 0, 1]), gable: R(44).p([2, 3, 4]) }),
      n = Math.max(2, Math.round(w / (w > 12 ? 2.7 : 2))),
      m = A.front;
    hausplatz(it, q, w, d);
    erde.push([q, w, d]);
    g.box(q, 0, -0.1, 0, w - 0.1, 0.22, d - 0.1, hex(0xb09868));
    holz(g, () => {
      for (let i = 0; i <= n; i++) {
        const u = clamp((i * w) / n, 0.1, w - 0.1);
        g.hx(m, u - 0.09, u + 0.09, 0.2, H, -0.12, 0.07, st.tc);
        for (const e of [-1, 1]) if (u + e * 0.7 > 0 && u + e * 0.7 < w) g.beam(m, u, H - 0.85, u + e * 0.65, H - 0.12, 0.11, -0.09, 0.03, st.tc);
        if (i && i < n) g.box(q, -w / 2 + u, 0.1, -0.15, 0.06, 1.7, d - 0.7, vary(r, st.wc, 0.1));
      }
      g.hx(m, 0, w, H - 0.2, H, -0.12, 0.1, st.tc);
      // niedrige Schranken in Farbe
      for (let i = 0; i < n; i++)
        if (i !== n >> 1) {
          g.hx(m, (i * w) / n + 0.08, ((i + 1) * w) / n - 0.08, 0.62, 0.71, -0.05, 0.03, st.pt);
          for (const e of [1, -1]) g.beam(m, ((i + 0.5 - e * 0.46) * w) / n, 0.22, ((i + 0.5 + e * 0.46) * w) / n, 0.62, 0.06, -0.03 + e * 0.012, 0.01 + e * 0.012, st.pt);
        }
    });
    for (let i = 0; i < n; i++) {
      const u = -w / 2 + ((i + 0.5) * w) / n;
      if (i === n >> 1) {
        geschirr(g, { at: (a, v, o) => q.p(u + a, v, -d / 2 + 0.06 + o) }, 0, 1.75, r);
        mini.sack(g, q.sub(u - 0.4, 0.12, -d * 0.28), r);
        const k = q.sub(u + 0.35, 0.12, -d * 0.25);
        mini.barrel(g, k, r);
      } else reck(g, q.sub(u, 0.12, r.r(-0.15, 0.2) * d * 0.4), w / n - 0.8, r, w / n > 1.7 ? 1 + r.i(2) : 1);
      if (i % 2 === 0) B.haenger(g, q.p(u, H - 0.1, d * 0.3), 0.45, r, 4.2);
    }
    // Dachreiter als Eulenloch
    const e = q.sub(w * 0.18 * sp, A.ridge - 0.35, 0);
    holz(g, () => {
      for (const u of [-1, 1]) for (const v of [-1, 1]) g.box(e, u * 0.36, 0, v * 0.36, 0.1, 1.15, 0.1, st.tc);
      g.box(e, 0, 0.38, 0, 0.86, 0.07, 0.86, st.wc);
      g.box(e, 0, -0.35, 0, 0.8, 0.72, 0.8, st.wc);
    });
    greif(g, e.sub(0, 0.45, 0), r, { art: r.p(['uhu', 'schnee']), haube: false });
    pyramid(g, e, 0.62, 1.1, 0.95, st, r, 0.6, 0.1);
    top = A.ridge + 2.4;
    tuer = q.p(-w / 2 + (((n >> 1) + 0.5) * w) / n, 0, d / 2 + 0.7);
    if (kw) {
      const e = F.sub(sp * (W / 2 - kw / 2 - 0.1), 0, -D / 2 + d * 0.62 + 0.1),
        a = kw / 2 - 0.08,
        b = d * 0.62 - 0.05,
        kh = 2.2,
        c = st.pt,
        T = rectSides(e, a, b, 0);
      erde.push([e, a * 2, b * 2]);
      for (const t of T) {
        mauer(g, t, t.L, lo, 0.28, st.sc, r, { t: 0.32, row: 0.3 });
        const k = Math.round(t.L / 0.9);
        for (let i = 0; i <= k; i++) holz(g, () => g.hx(t, (i * t.L) / k - 0.05, (i * t.L) / k + 0.05, 0.25, kh, -0.08, 0.02, c));
        for (let i = 0; i < k; i++)
          for (let j = 0; j < 2; j++) {
            const u0 = (i * t.L) / k,
              u1 = ((i + 1) * t.L) / k,
              v = 0.28 + j * 0.95;
            g.tube(t.at(u0, v, -0.03), t.at(u1, v + 0.95, -0.03), 0.016, mal(c, 0.8), 3);
            g.tube(t.at(u1, v, -0.03), t.at(u0, v + 0.95, -0.03), 0.016, mal(c, 0.8), 3);
          }
        holz(g, () => g.hx(t, -0.04, t.L + 0.04, kh - 0.06, kh + 0.08, -0.12, 0.05, c));
      }
      // Gitterdach als flaches Zelt
      for (let i = 0; i <= 8; i++) {
        const u = -1 + i / 4;
        for (const s of [-1, 1]) {
          balken(g, e, [u * a, kh, s * b], [u * a * 0.12, kh + 1.25, s * b * 0.12], 0.045, 0.045, i % 2 ? mal(c, 0.8) : c);
          balken(g, e, [s * a, kh, u * b], [s * a * 0.12, kh + 1.25, u * b * 0.12], 0.045, 0.045, i % 2 ? mal(c, 0.8) : c);
        }
      }
      g.sphere(e.p(0, kh + 1.4, 0), 0.2, 0.24, 0.2, GOLD, 0, 8, 6);
      ast(g, e, [[-a * 0.8, 0.9, -b * 0.5, 0.07], [0, 1.15, 0, 0.09], [a * 0.8, 1.55, b * 0.5, 0.06]], 5, hex(0x937c5e));
      greif(g, e.sub(0, 1.22, 0, 0.3), r, { art: 'adler', haube: false });
      greif(g, e.sub(a * 0.55, 1.45, b * 0.35, -0.4), r, { art: 'habicht', haube: false });
    }
    wiese = [-W / 2 + 0.6, W / 2 - 0.6, -D / 2 + Math.max(d, kw ? d * 1.24 : 0) + 1.2, D / 2 - 0.35];
  }
  g.out.door = tuer;
  // Boden fürs Malen merken
  const eck = (f, w, d) => flaeche(f, [[-w, -d], [w, -d], [w, d], [-w, d]]);
  if (it.id !== undefined) HOF.set(it.id, [eck(F, W / 2 + 0.1, D / 2 + 0.1), ...erde.map((e) => (e.length > 3 ? kreis(e[0], e[1], e[2], e[3] + 0.5) : eck(e[0], e[1] / 2 + 0.6, e[2] / 2 + 0.6)))]);
  // ---------- Wiese ----------
  const w = R(51),
    [x0, x1, z0, z1] = wiese,
    n = clamp(Math.floor((x1 - x0) / 1.45) + 1, 0, 7),
    reihen = z1 >= z0 ? 1 + Math.min(3, Math.floor((z1 - z0) / 2.6)) : 0;
  let gezeigt = 0;
  const liste = [];
  for (let j = 0; j < reihen; j++)
    for (let i = 0; i < n; i++) {
      const x = n < 2 ? (x0 + x1) / 2 : lerp(x0, x1, (i + (j % 2 ? 0.5 : 0)) / (n - (reihen > 1 ? 0.5 : 1) || 1)) + w.r(-0.15, 0.15),
        z = reihen > 1 ? lerp(z0, z1, 0.95 - (0.85 * j) / (reihen - 1)) : lerp(z0, z1, 0.75),
        p = F.p(x, 0, z);
      if (hyp(p[0] - tuer[0], p[2] - tuer[2]) < 0.75 || Math.abs(steht(ctx, F, x, z)) > 1.5 || ctx.h(p[0], p[2]) < WL + 0.1 || (reihen * n > 14 && w.is(0.4))) continue;
      liste.push([x, z]);
    }
  for (const [i, [x, z]] of liste.entries()) {
    const e = auf(ctx, F, x, z, w.r(-0.4, 0.4)),
      k = i === 1 && liste.length > 3 ? 9 : w.i(8);
    sperr(g, e.p(0, 0, 0), 0.35);
    if (k === 9) wiegen(g, e, w);
    else if (k < 2) bogensitz(g, e, w, { art: vogelart(w) });
    else if (k === 7 && liste.length > 2) {
      // Kiste mit Futter und ein Napf
      mini.crate(g, e, w);
      dreh(g, e, [[0.2, 0], [0.26, 0.12], [0.22, 0.11], [0, 0.07]], 8, hex(0x6a8a92), { x: 0.65 });
    } else {
      const art = vogelart(w);
      block(g, e, w, { art, haube: gezeigt ? undefined : false });
      if (!gezeigt++) flattert(g, ctx, e.sub(0, 0.52, 0), w, art);
    }
  }
  if (liste.length) {
    const p = F.p((x0 + x1) / 2, 0, (z0 + z1) / 2);
    platz(g, 'stand', p, F.r);
  }
  // Fahne mit goldenem Vogel am Eingang der Wiese
  if (W > 6 && D > 5) {
    const e = auf(ctx, F, -sp * (W / 2 - 0.25), D / 2 - 0.25);
    flag(g, e, 0, -0.1, 0, st.pt, R(52), { h: 3.4, l: 1.3, w: 0.8 });
    sperr(g, e.p(0, 0, 0), 0.2);
  }
  g.out.top = ctx.y0 + top;
  const c = F.p(0, 0, D * 0.2);
  kreist(g, ctx, [c[0], ctx.y0, c[2]], R(53), { R: clamp(Math.max(W, D) * 0.55, 3.2, 8), h: top + 2.2, art: R(54).p(['falke', 'falke', 'adler', 'habicht']), s: 1.55, tief: F.r, stoss: 0.78, pic: [W * 0.24, D * 0.1] });
  return g;
}
