// Apotheke mit Kräutergarten: offener Trockenboden voller Kräuter, Kolben in der Auslage, Brennblase und Stampfe im Garten
import * as T from './gelehrt-teile.js';
import { herbBed } from './build2.js';
import { zaun } from './werk-teile.js';
import { DECO } from './props.js';
const { P, B, G, Frame, K, M, PAL, IRON, GOLD, KUPFER, TAU, vary, lerp, clamp, hex, mixc, hyp, wallMap, rectSides, boxMap, holz, steinig, mini, bar, klotz } = T;
export const APOTHEKE = { giebel: 'Trockenboden', erker: 'Eckturm', glas: 'Glashaus' };
// Mörser mit Stößel
const moerser = (g) => (b, F, R) => {
  g.hq(b, -R * 0.42, R * 0.42, -R * 0.55, R * 0.55, -R * 0.35, R * 0.22, -0.055, 0.055, GOLD);
  g.hx(b, -R * 0.62, R * 0.62, R * 0.2, R * 0.31, -0.065, 0.065, GOLD);
  g.hq(b, -R * 0.42, R * 0.42, -R * 0.22, R * 0.22, -R * 0.56, -R * 0.35, -0.055, 0.055, GOLD);
  g.beam(b, -R * 0.02, R * 0.25, R * 0.42, R * 0.82, R * 0.17, -0.045, 0.045, GOLD);
};
// Offenes Geschoss, in dem Bündel hängen
function boden(g, F, hw, hd, y, H, st, r, c) {
  const S = rectSides(F, hw, hd, y),
    art = r.i(3);
  holz(g, () => g.box(F, 0, y - 0.06, 0, 2 * hw + 0.16, 0.12, 2 * hd + 0.16, vary(r, st.wc, 0.08)));
  S.forEach((m) => {
    const n = Math.max(2, Math.round(m.L / 1.35));
    holz(g, () => {
      for (let i = 0; i < n; i++) {
        const p = m.at((i * m.L) / n, 0, -0.09),
          f = new Frame(p[0], p[1], p[2], F.r);
        g.box(f, 0, 0, 0, 0.17, H, 0.17, vary(r, st.tc, 0.1));
        for (const e of [-1, 1]) if (i || e > 0) g.beam(m, (i * m.L) / n + e * 0.05, H - 0.5, (i * m.L) / n + e * 0.45, H - 0.08, 0.09, -0.14, -0.04, vary(r, st.tc, 0.1));
      }
      bar(g, m.at(0, H - 0.08, -0.09), m.at(m.L, H - 0.08, -0.09), 0.17, vary(r, st.tc, 0.1));
    });
    T.gelaender(g, T.hoeher(m, 0), 0.05, m.L - 0.05, 0.02, st, r, art, 0.62);
    T.leine(g, m.at(0.25, H - 0.2, -0.3), m.at(m.L - 0.25, H - 0.2, -0.3), r, 0.4, 0.5);
  });
  // innen eine zweite Reihe
  if (!c) for (const e of [-0.3, 0.3]) T.leine(g, F.p(-hw + 0.5, y + H - 0.15, e * hd), F.p(hw - 0.5, y + H - 0.15, e * hd), r, 0.6, 0.5);
}
// Brennblase aus Kupfer auf gemauertem Herd, tropft in ein Fass
function blase(g, f, r, st) {
  steinig(g, () => {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) {
      const a = ((i + (j % 2) * 0.5) / 9) * TAU;
      if (j < 2 && Math.cos(a) > 0.88) continue;
      g.box(f.sub(Math.sin(a) * 0.42, j * 0.19, Math.cos(a) * 0.42, a), 0, 0, 0, 0.29, 0.18, 0.2, P.stoneC(r, st.sc, 0.7));
    }
  });
  for (let i = 0; i < 9; i++) g.leaf(f.p(r.r(-0.18, 0.18), 0.1 + r() * 0.24, 0.3 + r.r(-0.14, 0.14)), 0.2, [0, 1, 0], [hex(0xffa028), hex(0xff6a12), hex(0xffd45a)][i % 3], K.fire);
  const c = () => vary(r, KUPFER, 0.06);
  for (const [y, a, b, h] of [[0.55, 0.3, 0.42, 0.14], [0.69, 0.42, 0.42, 0.22], [0.91, 0.42, 0.2, 0.18], [1.09, 0.2, 0.17, 0.16], [1.25, 0.17, 0.3, 0.14], [1.39, 0.3, 0.12, 0.2]]) g.cyl(f, 0, y, 0, a, b, h, 11, c(), 0, y > 1.3);
  g.cyl(f, 0, 0.78, 0, 0.44, 0.44, 0.05, 11, GOLD, 0, false);
  T.rohr(g, [f.p(0.08, 1.48, 0), f.p(0.5, 1.52, 0), f.p(0.95, 1.05, 0), f.p(0.95, 0.9, 0)], 0.05, r);
  mini.barrel(g, f.sub(0.95, 0, 0), r);
  T.kolben(g, f.p(0.55, 0.0, 0.42), 0.3, r);
  g.out.smoke.push(f.p(-0.1, 1.6, 0));
  T.licht(g, f.p(0, 0.4, 0.5), 3);
}
// Stampfe: der Stößel hängt an einer federnden Stange und tanzt im Steinmörser
function stampfe(g, f, r, st, pic) {
  steinig(g, () => {
    g.cyl(f, 0, 0, 0, 0.34, 0.3, 0.2, 10, st.lt);
    g.cyl(f, 0, 0.2, 0, 0.24, 0.42, 0.42, 10, vary(r, st.lt, 0.05));
  });
  g.cyl(f, 0, 0.59, 0, 0.33, 0.33, 0.035, 10, hex(0x6f8f4a));
  holz(g, () => {
    g.box(f, -1.0, -0.05, 0, 0.17, 2.1, 0.17, st.tc);
    for (const e of [-1, 1]) bar(g, f.p(-1, 0.05, e * 0.42), f.p(-1, 0.8, e * 0.06), 0.09, st.tc);
  });
  bar(g, f.p(-1.55, 1.85, 0), f.p(0.15, 2.32, 0), 0.075, vary(r, PAL.wood[2], 0.1));
  g.box(f, -1.5, 1.66, 0, 0.26, 0.26, 0.26, st.lt);
  const q = new G(7),
    o = new Frame();
  q.tube([0, 0.62, 0], [0, 1.6, 0], 0.014, T.SEIL, 3);
  q.mk = M.wood;
  q.cyl(o, 0, 0, 0, 0.15, 0.1, 0.3, 8, PAL.wood[2]);
  q.cyl(o, 0, 0.3, 0, 0.055, 0.05, 0.42, 6, PAL.wood[0]);
  q.tube([-0.2, 0.52, 0], [0.2, 0.52, 0], 0.03, PAL.wood[1], 5);
  const p = f.p(0, 0.5, 0);
  T.teil(g, q, p, f.r, (me, t, dt, v) => (me.position.y = p[1] + v.y + 0.3 * Math.abs(Math.sin(t * 2.2)) ** 0.7));
}
// Glashaus: weiße Sprossen über einer Mauer, darin Grünes
function glashaus(g, f, L, D, H, r, st) {
  const S = rectSides(f, L / 2, D / 2, 0),
    w = hex(0xe9ece0),
    p = 0.85,
    fi = H + (D / 2) * p,
    gl = hex(0x9fc4b8);
  S.forEach((m, s) => {
    P.stone(g, m, m.L, 0, 0.55, s === 0 ? [{ u: m.L / 2, v: 0, w: 0.9, h: 0.6 }] : [], st.sc, r, { t: 0.22, row: 0.24 });
    const n = Math.round(m.L / 0.62);
    for (let i = 0; i <= n; i++) {
      const u = (i * m.L) / n,
        y = s % 2 ? H + (D / 2 - Math.abs(u - D / 2)) * p : H;
      if (s === 0 && Math.abs(u - m.L / 2) < 0.4) continue;
      g.hx(m, u - 0.028, u + 0.028, 0.55, y, -0.1, -0.04, w);
    }
    for (const v of [0.57, 1.25, H]) if (s || v > 1.9) g.hx(m, 0, m.L, v - 0.03, v + 0.03, -0.11, -0.03, w);
    else for (const [a, b] of [[0, m.L / 2 - 0.45], [m.L / 2 + 0.45, m.L]]) g.hx(m, a, b, v - 0.03, v + 0.03, -0.11, -0.03, w);
  });
  // Tür, steht offen
  const t = f.sub(-0.45, 0, D / 2, -1.9);
  for (const [a, b, c, d] of [[0, 0.06, 0, 2], [0.8, 0.86, 0, 2], [0, 0.86, 1.94, 2], [0, 0.86, 0.9, 0.96], [0, 0.86, 0, 0.5]]) g.hx(boxMap(t), a, b, c, d, -0.03, 0.03, w);
  const n = Math.round(L / 0.62);
  for (const e of [-1, 1]) {
    for (let i = 0; i <= n; i++) bar(g, f.p(-L / 2 + (i * L) / n, H, (e * D) / 2), f.p(-L / 2 + (i * L) / n, fi, 0), 0.05, w, 0.05, 0);
    bar(g, f.p(-L / 2, (H + fi) / 2, (e * D) / 4), f.p(L / 2, (H + fi) / 2, (e * D) / 4), 0.045, w, 0.045, 0);
    // einzelne Scheiben spiegeln
    for (let i = 0; i < n; i++) for (const k of [0, 1]) if (r.is(0.42)) {
      const a = -L / 2 + (i * L) / n + 0.03,
        b = -L / 2 + ((i + 1) * L) / n - 0.03,
        q = (x, t) => f.p(x, lerp(H, fi, t) + 0.02, (e * D * (1 - t)) / 2);
      g.quad(q(a, k / 2 + 0.02), q(b, k / 2 + 0.02), q(b, k / 2 + 0.48), q(a, k / 2 + 0.48), vary(r, gl, 0.1), K.glow, null, 0.35);
    }
  }
  bar(g, f.p(-L / 2 - 0.05, fi, 0), f.p(L / 2 + 0.05, fi, 0), 0.09, w, 0.09, 0);
  for (const e of [-1, 1]) g.sphere(f.p((e * L) / 2, fi + 0.13, 0), 0.07, 0.09, 0.07, GOLD, 0, 6, 4);
  // Beete, Palme, Zitronen, Kürbisranke
  for (const e of [-1, 1]) {
    klotz(g, f, e * (L / 4 + 0.2), 0.55, -D * 0.22, L / 2 - 0.7, 0.07, D * 0.36, vary(r, PAL.wood[2], 0.1));
    for (let i = 0, k = Math.round(L / 0.8); i < k; i++) {
      const x = e * (0.55 + (i * (L / 2 - 0.8)) / Math.max(1, k - 1));
      g.cyl(f, x, 0.62, -D * 0.22, 0.09, 0.13, 0.2, 7, vary(r, PAL.ziegel[2], 0.12));
      g.puff(f.p(x, 0.95, -D * 0.22), 0.2, 9, vary(r, P.LEAF, 0.3), 0.2);
      if (r.is(0.6)) g.leaf(f.p(x, 1.12, -D * 0.22 + 0.1), 0.17, [0, 0.6, 0.6], r.p(P.FLOWERS), K.cloth);
    }
  }
  const c = f.sub(L * 0.28, 0, D * 0.2);
  g.cyl(c, 0, 0, 0, 0.2, 0.26, 0.4, 8, PAL.ziegel[2]);
  g.tube(c.p(0, 0.4, 0), c.p(0, 1.1, 0), 0.045, PAL.timber[3], 5);
  g.puff(c.p(0, 1.45, 0), 0.42, 34, hex(0x4f7a2c), 0.26);
  for (let i = 0; i < 7; i++) g.sphere(c.p(r.r(-0.35, 0.35), 1.45 + r.r(-0.3, 0.2), r.r(-0.35, 0.35)), 0.065, 0.075, 0.065, hex(0xf0c830), 0, 5, 4);
  T.licht(g, f.p(0, 1.6, 0), 3.5);
  B.haenger(g, f.p(0, fi - 0.05, 0), 0.4, r, 0, 0.9);
}
// Trockengestell: Rahmen mit Bündeln
function gestell(g, f, r, st, L = 1.7) {
  for (const e of [-1, 1]) for (const z of [-0.3, 0.3]) bar(g, f.p((e * L) / 2, 0, z), f.p((e * L) / 2, 1.55, 0), 0.07, vary(r, st.tc, 0.1));
  T.leine(g, f.p(-L / 2 - 0.15, 1.52, 0), f.p(L / 2 + 0.15, 1.52, 0), r, 0.28, 0.55);
  T.leine(g, f.p(-L / 2, 0.85, 0.15), f.p(L / 2, 0.85, 0.15), r, 0.32, 0.4);
}
export function apotheke(it, ctx) {
  const { g, R, st, F, w, d, y0 } = T.anfang(it, ctx, 701, ['ziegel', 'schiefer', 'ziegel', 'schindel']),
    fo = it.bo || R(2).p(['giebel', 'erker', 'glas']),
    sg = R(3).is(0.5) ? 1 : -1,
    n = clamp(it.h || 2, 1, 4),
    gl = fo === 'glas',
    hw = clamp(w * (fo === 'giebel' ? 0.48 : gl ? 0.44 : 0.58), 2.6, 6.4),
    hd = clamp(d * (fo === 'giebel' ? 0.72 : 0.58), 2.6, 6.2),
    hf = F.sub(sg * (-w / 2 + hw / 2 + 0.25), 0, d / 2 - hd / 2 - 0.6),
    fach = it.mat || R(4).p(['fach', 'fach', 'putz']),
    unten = R(5).p(['stein', 'putz', 'feld']),
    r = R(6),
    lad = R(7).is(0.55),
    hs = [2.75, 2.5, 2.4, 2.4].slice(0, fo === 'erker' && n === 1 ? 2 : n);
  // Tür außen, Auslage zum Garten hin
  const du = sg > 0 ? hw * 0.26 : hw * 0.74,
    au = hw - du,
    aw = clamp(hw * 0.4, 0.9, 1.9);
  const h = T.haus(g, hf, {
    L: hw, D: hd, hs, ms: [unten, fach], st, R, ctx, vor: hs.length > 1 ? 0.22 : 0,
    door: { s: 0, u: du, w: 1.05, h: 2.05 },
    win: (s, k, i, u, bw, L) => (!k && s === 0 ? null : R(8, k, s, i).is(s === 2 ? 0.5 : 0.78) && { kind: k || R(9).is(0.5) ? 'rect' : 'arch', paint: k && lad ? st.pt : null, box: !!k && s === 0 && R(10, i).is(0.6), h: k ? 1.1 : 1.15 }),
  });
  T.eingang(g, ctx, h.S[0], du, st, r, { hof: true, porch: R(11).p([0, 2, 3]), licht: 0, y0 });
  P.lantern(g, h.S[0], (du + au) / 2 + (sg > 0 ? -0.1 : 0.1), 1.75, r);
  T.auslage(g, h.S[0], au, 0.8, aw, 1.25, r, st, { stell: (p, i, j, H) => r.is(0.88) && T.kolben(g, p, H * r.r(0.55, 0.78), r) });
  T.schild(g, hs.length > 1 ? T.hoeher(rectSides(hf, h.hw, h.hd, 0)[0], 0) : h.S[0], sg > 0 ? hw - 0.3 : 0.3, hs.length > 1 ? 3.95 : 2.62, r, st, moerser(g), { R: 0.4 });
  // ---------- Dach ----------
  let y = h.y,
    top;
  if (fo === 'giebel') {
    const H = 1.55;
    boden(g, hf, h.hw - 0.1, h.hd - 0.1, y, H, st, R(12));
    y += H;
    const RF = T.dach(g, hf, { hw: h.hw, hd: h.hd, y, st, quer: true, p: R(13).r(1.15, 1.5), mat: 'holz', pc: st.wc, seed: it.seed, gable: R(14).p([4, 5, 2]), winr: 1, ov: 0.5 });
    top = RF.ridge + 0.9;
    P.chimney(g, hf, sg * -h.hw * 0.45, RF.ridge - 1.6, -h.hd * 0.4, 2.3, R(15), st.sc);
  } else if (fo === 'erker') {
    const RF = T.dach(g, hf, { hw: h.hw, hd: h.hd, y, st, p: R(13).r(1.05, 1.3), mat: fach === 'fach' ? 'fach' : 'putz', seed: it.seed, hip: R(14).p([0, 0.5]), winr: 1 });
    top = RF.ridge + 0.6;
    // runder Eckturm voller Kolben zum Garten hin
    const rr = clamp(hw * 0.24, 0.85, 1.35),
      tf = hf.sub(sg * h.hw, 0, h.hd - 0.1),
      H = y + 1.1,
      q = R(15),
      m = T.roundMap(tf, rr, rr, 1);
    P.stone(g, m, m.L, -0.02, 0.95, [], st.sc, q, { t: 0.25, seg: 0.7, row: 0.28 });
    g.cyl(tf, 0, 0.93, 0, rr + 0.1, rr + 0.1, 0.1, 14, st.lt);
    const nb = 9;
    for (let k = 0; k < hs.length; k++) {
      const v0 = k ? hs.slice(0, k).reduce((a, b) => a + b) + 0.75 : 1.03,
        v1 = k ? v0 + 1.35 : v0 + 1.45,
        v2 = k < hs.length - 1 ? hs.slice(0, k + 1).reduce((a, b) => a + b) + 0.75 : H;
      g.cyl(tf, 0, v0, 0, rr * 0.72, rr * 0.72, v1 - v0, 12, hex(0x5a4630), K.glow, false);
      for (let i = 0; i < nb; i++) {
        const a = ((i + 0.5) / nb) * TAU,
          p = tf.p(Math.sin(a) * rr, v0, Math.cos(a) * rr);
        if (inside(hf, p, h.hw, h.hd)) continue;
        holz(g, () => g.box(new Frame(p[0], p[1], p[2], tf.r + a), 0, 0, 0, 0.13, v1 - v0, 0.13, vary(q, st.pt, 0.08)));
        if (g.leicht) continue;
        for (const v of [0.03, 0.72]) for (const e of [0.28, 0.72]) {
          const b = ((i + 0.5 + e) / nb) * TAU,
            z = tf.p(Math.sin(b) * rr * 0.86, v0 + v, Math.cos(b) * rr * 0.86);
          if (!inside(hf, z, h.hw, h.hd)) T.kolben(g, z, q.r(0.4, 0.54), q);
        }
      }
      if (!g.leicht) g.cyl(tf, 0, v0 + 0.68, 0, rr * 0.98, rr * 0.98, 0.045, 14, st.wc);
      g.cyl(tf, 0, v1, 0, rr + 0.09, rr + 0.09, 0.14, 14, vary(q, st.tc, 0.08));
      if (v2 - v1 > 0.2) P.plaster(g, m, m.L, v1 + 0.14, v2, [], st.pc, q, 0.7);
      if (v2 < H) g.cyl(tf, 0, v2 - 0.12, 0, rr + 0.09, rr + 0.09, 0.13, 14, vary(q, st.tc, 0.08));
    }
    const rh = rr * q.r(2.4, 3.1);
    P.coneRoof(g, tf, H, rr + 0.32, rh, st.rk === 'stroh' ? 'schindel' : st.rk, st.rk === 'stroh' ? PAL.schindel[1] : st.rc, q, { fl: 0.16 });
    P.vane(g, tf, 0, H + rh + 0.3, 0, q);
    top = Math.max(top, H + rh + 1.6);
    T.licht(g, tf.p(0, 1.8, rr + 0.5), 3.5);
    // Trockenlaube unter der Traufe, vorn am Obergeschoss
    const O = rectSides(hf, h.hw, h.hd, hs[0])[0],
      L0 = sg > 0 ? 0.1 : rr + 0.15,
      L1 = sg > 0 ? O.L - rr - 0.15 : O.L - 0.1;
    if (L1 - L0 > 1) T.leine(g, O.at(L0, hs.slice(1).reduce((a, b) => a + b) - 0.22, 0.3), O.at(L1, hs.slice(1).reduce((a, b) => a + b) - 0.22, 0.3), q, 0.33, 0.45);
    P.chimney(g, hf, -sg * h.hw * 0.5, RF.ridge - 1.3, -h.hd * 0.3, 2.1, R(16), st.sc);
  } else {
    const RF = T.dach(g, hf, { hw: h.hw, hd: h.hd, y, st, quer: true, p: R(13).r(1.3, 1.7), mat: fach === 'fach' ? 'fach' : 'putz', seed: it.seed, gable: h.hw < 1.75 ? 3 : R(14).p([1, 6, 1]), ox: h.hw < 1.75 ? 0.35 : 0.04, winr: 1, X: { st: 0, bc: st.bc, sc: st.lt, jk: 0, band: 1 } });
    top = RF.ridge + 1;
    P.chimney(g, hf, -sg * h.hw * 0.45, RF.ridge - 1.7, -h.hd * 0.35, 2.4, R(16), st.sc);
  }
  // ---------- Garten ----------
  const q = R(30),
    x0 = -w / 2 + hw + 0.55, // gemessen von der Hausseite aus, mit sg gespiegelt
    x1 = w / 2 - 0.25,
    z0 = -d / 2 + 0.25,
    z1 = d / 2 - 0.25,
    X = (x) => sg * x,
    kies = hex(0xc9b48c),
    zart = R(31).p([1, 1, 3, 4, 2]);
  g.quad(F.p(-w / 2 + 0.1, 0.03, -d / 2 + 0.1), F.p(w / 2 - 0.1, 0.03, -d / 2 + 0.1), F.p(w / 2 - 0.1, 0.03, d / 2 - 0.1), F.p(-w / 2 + 0.1, 0.03, d / 2 - 0.1), kies, 0, null, 0.5, [0, 1, 0]);
  T.platten(g, F, X(-w / 2 + 0.15), X(x0 - 0.3), d / 2 - 0.65, d / 2 - 0.05, st, q, 0.5);
  for (let i = 0; i < (g.leicht ? 0 : 60); i++) g.leaf(F.p(q.r(-w / 2, w / 2), 0.045, q.r(-d / 2, d / 2)), 0.12, [0, 1, 0], vary(q, i % 3 ? kies : P.LEAF, 0.25), K.solid);
  const gw = x1 - x0,
    pl = [];
  if (gl && gw > 1.8) {
    const L = clamp(gw - 0.1, 1.8, 4.6),
      D = clamp(d * 0.42, 2, 3.4);
    glashaus(g, F.sub(X((x0 + x1) / 2), 0.02, z1 - D / 2 - 0.9), L, D, 1.9, R(32), st);
    pl.push([z0, z1 - D - 0.2]);
  } else pl.push([z0, z1 - 0.2]);
  // Beete beiderseits eines Wegs, vorn das Tor
  const [a, b] = pl[0],
    weg = gw > 2.5 ? 0.75 : 0,
    bb = weg ? (gw - weg) / 2 : gw - 0.1,
    vr = gl ? 0.5 : 1.3,
    m2 = Math.max(1, Math.round((b - a - vr) / 1.5)),
    bl = (b - a - vr) / m2,
    dinge = weg ? [q.i(2), 2 + q.i(2)] : [];
  if (bl > 0.6)
    for (let i = 0; i < m2; i++)
      for (const e of weg ? [0, 1] : [0]) {
        const x = weg ? (e ? x1 - bb / 2 : x0 + bb / 2) : (x0 + x1) / 2,
          z = a + (i + 0.5) * bl,
          k = i * 2 + e,
          f = F.sub(X(x), 0.03, z);
        if (m2 > 1 && k === dinge[0]) blase(g, f.sub(sg > 0 ? -0.3 : -0.3, 0, 0), q, st);
        else if (m2 > 1 && k === dinge[1]) stampfe(g, f.sub(0.45, 0, 0), q, st);
        else if (!g.leicht) herbBed(g, f, bb - 0.12, Math.min(bl - 0.32, 1.7), q, st);
      }
  // Zaun ringsum, wo kein Haus steht
  const ed = [
      wallMap(F, X(x0 - 0.3), z1 + 0.15, X(x1 + 0.15), z1 + 0.15, 0.02),
      wallMap(F, X(x1 + 0.15), z1 + 0.15, X(x1 + 0.15), z0 - 0.15, 0.02),
      wallMap(F, X(x1 + 0.15), z0 - 0.15, X(-w / 2 + 0.1), z0 - 0.15, 0.02),
      wallMap(F, X(-w / 2 + 0.1), z0 - 0.15, X(-w / 2 + 0.1), d / 2 - hd - 0.7, 0.02),
    ].map((m) => (sg > 0 ? m : { ...m, at: (u, v, o) => m.at(u, v, -o) })),
    tu = weg && !gl ? x0 + bb + weg / 2 - (x0 - 0.3) : ed[0].L * 0.5;
  zaun(g, ed[0], 0, tu - 0.5, zart, st, q);
  zaun(g, ed[0], tu + 0.5, ed[0].L, zart, st, q);
  for (const i of [1, 2, 3]) zaun(g, ed[i], 0, ed[i].L, zart, st, q);
  // Rosenbogen über dem Gartentor
  for (const e of [-1, 1]) for (const o of [-0.22, 0.12]) bar(g, ed[0].at(tu + e * 0.55, -0.1, o), ed[0].at(tu + e * 0.55, 1.75, o), 0.07, vary(q, st.tc, 0.1));
  for (let i = 0; i < 6; i++) {
    const A = (t) => ed[0].at(tu - Math.cos(t) * 0.55, 1.75 + Math.sin(t) * 0.5, -0.05),
      t = (i / 6) * Math.PI,
      p = A(t + 0.26);
    for (const o of [-0.17, 0.17]) g.tube(A(t).map((v, k) => v + (k === 2 ? o * F.c : k === 0 ? o * F.s : 0)), A(t + Math.PI / 6).map((v, k) => v + (k === 2 ? o * F.c : k === 0 ? o * F.s : 0)), 0.03, st.tc, 4);
    g.puff(p, 0.24, 11, P.LEAF, 0.2);
    for (let j = 0; j < 4; j++) g.leaf([p[0] + q.r(-0.2, 0.2), p[1] + q.r(-0.1, 0.22), p[2] + q.r(-0.2, 0.2)], 0.17, [0, 0.8, 0.4], hex(0xd8506a), K.cloth);
  }
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) g.puff(ed[0].at(tu + e * 0.55, 0.3 + i * 0.42, -0.05), 0.17, 6, P.LEAF, 0.18);
  // hinter dem Haus: Trockengestell oder Bienen
  const hz = d - hd - 0.9;
  if (hz > 1.1) {
    const f = F.sub(X(-w / 2 + hw / 2 + 0.2), 0.03, -d / 2 + hz / 2 + 0.1, Math.PI);
    if (R(33).is(0.6) || g.leicht) gestell(g, f, q, st, Math.min(hw - 1, 2.4));
    else DECO.bees(g, f, q);
  }
  // vor dem Haus
  for (const e of [-1, 1]) if (q.is(0.8)) mini.pot(g, hf.sub(du - hw / 2 + e * 0.95, 0.04, hd / 2 + 0.32), q);
  T.treppe(g, ctx, wallMap(F, -w / 2, d / 2, w / 2, d / 2, 0), hf === null ? 0 : w / 2 + sg * (-w / 2 + hw / 2 + 0.25) + du - hw / 2, 1.3, y0, st, q);
  g.out.door = hf.p(du - hw / 2, 0, hd / 2 + 1.2);
  g.out.top = y0 + top;
  return g;
}
const inside = (f, p, hw, hd) => {
  const [x, z] = T.local({ x: f.x, z: f.z, rot: f.r }, p[0], p[2]);
  return Math.abs(x) < hw - 0.02 && Math.abs(z) < hd - 0.02;
};
