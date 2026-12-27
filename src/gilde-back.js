// Bäckerei: Stadthaus mit Laden und mächtigem Ofen, der aus der Seitenwand wölbt
import * as Q from './gilde-teile.js';
const { hex, vary, lerp, clamp, TAU, mixc, P, B2, T, K, M, PAL, IRON, GOLD, DARK, wallMap, stoneC, holz, stein, sims, Frame, klotz, bar } = Q;
const MEHL = hex(0xe9dfca),
  STROH = hex(0xc9a55c);
export const BAECK = { giebel: 'Hoher Giebel', eck: 'Eckturm', laube: 'Bogenlaube' };
// Offener Laden: Theke mit Broten, dahinter Regal im warmen Licht, darüber ein Vordach
function laden(O, m, u, v, w, h, r, { stoff = 1 } = {}) {
  const { g, st } = O,
    t = 0.95;
  Q.nische(g, m, u, v, w, h, t, mixc(st.wc, hex(0xc99a5c), 0.5), 4.5);
  Q.phase(() => {
    holz(g, () => {
      for (const e of [-1, 1]) g.hx(m, u + e * (w / 2 + 0.07) - 0.08, u + e * (w / 2 + 0.07) + 0.08, v - 0.05, v + h + 0.05, -0.25, 0.13, st.tc);
      g.hx(m, u - w / 2 - 0.22, u + w / 2 + 0.22, v + h, v + h + 0.17, -0.25, 0.16, st.tc);
      // Regal
      for (const y of [0.36, 0.72]) if (y < h - 0.2) g.hx(m, u - w / 2, u + w / 2, v + h * y - 0.04, v + h * y, -t + 0.03, -t + 0.32, vary(r, st.wc, 0.1));
      // Theke, nach vorn geklappt
      g.hx(m, u - w / 2 - 0.1, u + w / 2 + 0.1, v - 0.07, v, -0.35, 0.62, vary(r, st.wc, 0.1));
      for (const e of [-1, 1]) g.beam(m0(m, u + e * (w / 2 - 0.12)), 0.02, v - 0.6, 0.52, v - 0.06, 0.07, -0.035, 0.035, st.tc);
    });
    for (const [y, o] of [[0, 0.3], [0.36, -t + 0.18], [0.72, -t + 0.18]]) if (y < 0.1 || y < h - 0.2) Q.brote(g, B2.at(m, u, o, v + h * y), w * 0.94, r, y ? { reihen: 1 } : { reihen: 2, t: 0.34 });
    if (stoff) Q.markise(g, m, u - w / 2 - 0.25, u + w / 2 + 0.25, v + h + 0.62, 1.15, r);
  }, 2)(g);
}
// Ebene quer zur Wand bei u
const m0 = (m, u) => ({ at: (a, b, o) => m.at(u + o, b, a) });
// Backofen: Steinsockel, Ziegelbauch, Kuppel. Das Ofenloch schaut nach vorn, der Schieber fährt aus und ein
function backofen(O, E, R, w, r, nr) {
  const { g, st, R: Z } = O,
    f = E,
    c = st.bc,
    h0 = 0.78,
    h1 = Math.max(1.75, R * 1.05),
    top = h1 + R * 0.86;
  const m = Q.roundMap(f, R + 0.12, R + 0.1, h0);
  if (g.lo) g.cyl(f, 0, -0.1, 0, R + 0.12, R + 0.1, h0 + 0.1, 12, st.sc);
  else P.stone(g, m, m.L, -0.3, h0, [], st.sc, Z(nr), { row: 0.3, len: 0.6, seg: 0.8 });
  stein(g, () => {
    const n = Math.round(R * 8);
    for (let i = 0; i < n; i++) g.brick(m, (m.L * i) / n + 0.01, (m.L * (i + 1)) / n - 0.01, h0, h0 + 0.12, -0.3, 0.1, stoneC(r, st.lt, 0.5));
  });
  const kup = [[R, h0 + 0.1], [R * 1.03, h1 * 0.75], [R, h1]];
  for (let i = 1; i < 7; i++) kup.push([Math.max(0.12, R * Math.cos((i / 6.4) * Math.PI * 0.5)), h1 + (top - h1) * Math.sin((i / 6.4) * Math.PI * 0.5)]);
  Q.ringe(g, f, Q.profil(kup, 0.27), 0.42, c, r);
  // Eisenbänder und Pfeiler halten den Bauch
  for (const y of [h0 + 0.42, h1 - 0.12]) g.cyl(f, 0, y, 0, R * 1.03 + 0.05, R * 1.03 + 0.05, 0.07, 22, IRON, 0, false);
  for (const a of [0.95, 1.9, 2.75, -0.95, -1.9]) {
    const e = f.sub(0, 0, 0, a);
    stein(g, () => {
      for (let i = 0; i < 4; i++) g.box(e, 0, -0.2 + i * ((h1 + 0.1) / 4), R - 0.02, 0.36, (h1 + 0.1) / 4 - 0.012 + (i ? 0 : 0.2), 0.62 - i * 0.11, stoneC(r, st.lt, 0.5));
    });
  }
  // Ofenloch in einer kleinen Vorlage
  const bw = Math.min(1.7, R * 1.5),
    v = wallMap(f, -bw / 2, R + 0.24, bw / 2, R + 0.24, 0),
    lw = Math.min(0.95, bw * 0.6);
  if (g.lo) g.box(f, 0, 0, R, bw, 2.05, 0.5, c);
  else {
    P.masonry(g, v, bw, -0.2, 2.0, c, r, { t: 0.4, row: 0.21, len: 0.4, seg: 1, tint: 0.5 });
    for (const e of [-1, 1]) {
      const s = e > 0 ? wallMap(f, bw / 2, R + 0.24, bw / 2, R - 0.4, 0) : wallMap(f, -bw / 2, R - 0.4, -bw / 2, R + 0.24, 0);
      P.masonry(g, s, s.L, -0.2, 2.0, c, r, { t: 0.2, row: 0.21, len: 0.4, tint: 0.5 });
    }
    stein(g, () => {
      for (let i = 0; i < 3; i++) g.box(f, 0, 2.0 + i * 0.13, R - 0.12, bw + 0.2 - i * 0.36, 0.13, 0.95 - i * 0.12, stoneC(r, st.lt, 0.4));
    });
  }
  Q.glutloch(g, Q.vor(v, 0.08), bw / 2, 0.98, lw, 0.66, r, st.lt, { R: 5.5 });
  // Aschenloch mit Klappe
  g.hx(v, bw / 2 - 0.22, bw / 2 + 0.22, 0.12, 0.52, 0.05, 0.08, DARK);
  g.hx(v, bw / 2 - 0.16, bw / 2 + 0.16, 0.16, 0.24, 0.08, 0.1, hex(0xff6a18), K.fire);
  // Backschieber mit Laib fährt ins Feuer und wieder heraus
  Q.teil(O, f.sub(0, 1.09, R + 0.42), (w, e) => {
    w.mk = M.wood;
    w.box(e, 0, 0, 0.1, 0.36, 0.025, 0.5, PAL.wood[2]);
    w.mk = 0;
    w.tube(e.p(0, 0.015, 0.3), e.p(0, 0.08, 1.75), 0.022, PAL.wood[2], 5);
    for (const x of [-0.08, 0.08]) w.sphere(e.p(x, 0.07, 0.05 + x), 0.09, 0.06, 0.1, hex(0xc98840), 0, 7, 5);
  }, (me, t, dt, v2) => {
    const s = 0.5 + 0.5 * Math.sin(t * 0.7),
      z = 0.62 * s * s * (3 - 2 * s);
    me.position.set(f.p(0, 0, 0)[0] + v2.x + Math.sin(f.r) * (R - 0.15 + z), f.y + 1.09 + v2.y + 0.02 * s, f.p(0, 0, 0)[2] + v2.z + Math.cos(f.r) * (R - 0.15 + z));
  });
  Q.phase(() => Q.person(g, f.sub(0.12, 0, R + 2.05, Math.PI + 0.1), O.R(nr + 1), { re: [0.1, 1.12, 0.36], li: [-0.12, 1.17, 0.12], art: 'schurze', c: MEHL, hut: 1, beug: 0.12 }), 2)(g);
  return top;
}
// Hoher gemauerter Schornstein, unten breit
function schlot(O, f, x, y, z, h, w, r) {
  const { g, st } = O,
    c = st.mat === 'ziegel' ? st.bc : st.sc,
    a = h * 0.42;
  P.stack(g, f, x, y, z, a, w * 1.5, w * 1.35, r, c);
  stein(g, () => {
    for (let i = 0; i < 3; i++) g.box(f, x, y + a + i * 0.16, z, w * (1.42 - i * 0.16), 0.16, w * (1.28 - i * 0.1), stoneC(r, st.lt, 0.4));
  });
  P.stack(g, f, x, y + a + 0.45, z, h - a - 0.45, w, w, r, c);
  for (const v of [0.35, 0.62]) stein(g, () => g.box(f, x, y + lerp(a, h, v), z, w + 0.16, 0.12, w + 0.16, stoneC(r, st.lt, 0.4)));
  P.crown(g, f, x, y + h, z, w, w, r.p([0, 1, 2]), r, c);
}
// Sackaufzug am Giebel: Balken mit Rolle, der Sack fährt auf und ab
export function aufzug(O, m, u, v, v0, r, was) {
  const { g, st } = O;
  holz(g, () => {
    g.hx(m, u - 0.09, u + 0.09, v, v + 0.2, -0.3, 1.35, st.tc);
    g.beam(m0(m, u), 0.05, v - 0.7, 0.85, v + 0.04, 0.12, -0.05, 0.05, st.tc);
  });
  g.cyl(B2.at(m, u, 1.15, v - 0.24), 0, 0, 0, 0.1, 0.1, 0.12, 8, IRON);
  const p = m.at(u, v - 0.18, 1.15),
    l = v - 0.2 - v0,
    f = new Frame(p[0], p[1], p[2], O.F.r),
    hoch = (t) => {
      const q = (t * 0.055 + st.X.orn * 0.13) % 1;
      return q < 0.35 ? Q.lerp(0, 1, q / 0.35) : q < 0.5 ? 1 : q < 0.85 ? Q.lerp(1, 0, (q - 0.5) / 0.35) : 0;
    },
    y = (t) => -l + (l - 0.95) * ((s) => s * s * (3 - 2 * s))(hoch(t));
  if (O.ctx.pic) {
    g.tube(f.p(0, 0, 0), f.p(0, -l * 0.5, 0), 0.018, STROH, 4);
    return was(g, f.sub(0, -l * 0.5 - 0.85, 0));
  }
  Q.teil(O, f, (w, e) => w.tube(e.p(0, -1, 0), e.p(0, 0, 0), 0.018, STROH, 4), (me, t) => (me.scale.y = -y(t) - 0.72));
  Q.teil(O, f, (w, e) => was(w, e), (me, t, dt, v2) => {
    me.position.y = f.y + v2.y + y(t);
    me.rotation.y = f.r + 0.3 * Math.sin(t * 0.6);
  });
}
export const sack = (r) => (w, e) => {
  w.sphere(e.p(0, 0.3, 0), 0.27, 0.32, 0.24, vary(r, hex(0xcdb98a), 0.1), 0, 8, 5);
  w.cyl(e, 0, 0.56, 0, 0.07, 0.13, 0.16, 6, hex(0xbfa878));
};
export function baecker(it, ctx) {
  const O = Q.beginn(it, ctx, 741, { mats: ['fach', 'putz', 'ziegel', 'stein', 'fach'] }),
    { g, R, L, D, F, st, q } = O,
    n = clamp(it.h || 2, 1, 4),
    form = it.bo || Q.reihum(it, ['giebel', 'eck', 'laube']),
    sg = q.p([-1, 1]),
    r = R(3),
    OR = clamp(Math.min(L * 0.19, D * 0.24), 0.95, 2.2),
    vorn = clamp(D * 0.2, 1, 2.6), // Platz vor dem Laden
    W = Math.min(L - OR * 1.45 - 0.2, 12),
    Dh = Math.min(D - vorn, 12),
    H = F.sub((-sg * (L - W)) / 2 + sg * 0.05, 0, -D / 2 + Dh / 2 + 0.05),
    hx = (-sg * (L - W)) / 2,
    fh = 2.65,
    fach = st.mat === 'fach',
    unten = fach ? R(4).p(['putz', 'stein', 'ziegel']) : st.mat,
    mats = [unten, ...Array(n - 1).fill(st.mat)],
    hs = [2.95, ...Array(n - 1).fill(fh)],
    pl = Q.plaetze(L, D);
  Q.grund(O, 'stein');
  Q.hausplatz(it, H, W, Dh);
  pl.eck(hx - W / 2, hx + W / 2, -D / 2, -D / 2 + Dh + 1.0);
  const tw = 1.05,
    lw = clamp(W * 0.42, 1.2, 3),
    tu = W / 2 - sg * (W / 2 - 0.85), // Tür an der freien Ecke
    lu = clamp(W / 2 + sg * (W * 0.16), lw / 2 + 0.3, W - lw / 2 - 0.3),
    eck = form === 'eck' && W > 3.4,
    laube = form === 'laube' && Dh > 4,
    lt = laube ? clamp(Dh * 0.27, 1.3, 2) : 0;
  const turmU = W / 2 - sg * (W / 2), // Ecke des Turms
    TR = clamp(W * 0.2, 0.95, 1.5);
  let top, B;
  const oeff = (m) => [{ u: tu, v: 0.03, w: tw, h: 2.15, arch: true, tuer: 1, zu: 1 }, { u: lu, v: 0.95, w: lw, h: 1.2 }].filter((o) => o.u > 0 && m);
  if (laube) {
    // Erdgeschoss zurückgesetzt, vorn eine Bogenreihe
    const E = H.sub(0, 0, -lt / 2),
      vm = wallMap(H, -W / 2, Dh / 2, W / 2, Dh / 2, 0),
      nb = Math.max(2, Math.round(W / 2.1));
    const B0 = Q.koerper(O, E, W, Dh - lt, [hs[0]], [unten], { fen: (i, s) => ({ n: s ? Math.max(1, Math.round((s % 2 ? Dh - lt : W) / 2.6)) : 0 }), extra: (i, s, m) => (s ? [] : oeff(m)) });
    T.bogen(g, vm, W, hs[0], st, R(20), { n: nb, mat: unten });
    for (const e of [-1, 1]) {
      const s = e > 0 ? wallMap(H, W / 2, Dh / 2, W / 2, Dh / 2 - lt, 0) : wallMap(H, -W / 2, Dh / 2 - lt, -W / 2, Dh / 2, 0);
      T.bogen(g, s, lt, hs[0], st, R(21, e + 1), { n: 1, mat: unten, pf: 0.5 });
    }
    g.box(H, 0, hs[0] - 0.12, Dh / 2 - lt / 2, W - 0.4, 0.1, lt, st.wc);
    laden(O, B0.S0[0], lu, 0.95, lw, 1.2, R(22), { stoff: 0 });
    Q.tuer(O, B0.S0[0], tu, tw, 2.15, R(23), { stufe: 0 });
    B = Q.koerper(O, H, W, Dh, hs.slice(1), mats.slice(1), { y0: hs[0], fen: () => ({}), jet: 0, nr: 214 });
    if (n === 1) B = { ...B, y: hs[0], w: W / 2, d: Dh / 2, W, D: Dh };
    if (n > 1) sims(g, vm, hs[0], 0, W, 0.16, st.lt, r);
  } else {
    B = Q.koerper(O, H, W, Dh, hs, mats, {
      jet: fach ? 0.18 : 0,
      fen: (i, s) => (i || s ? { n: s % 2 === 0 && i ? undefined : Math.max(1, Math.round((s % 2 ? Dh : W) / 2.4)) } : { n: 0 }),
      extra: (i, s, m) => (i || s ? [] : oeff(m)),
      zu: (i, s, u) => (s === (sg > 0 ? 1 : 3) && i < 1) || (eck && s === 0 && Math.abs(u - turmU) < TR + 0.5) || (eck && s === (sg > 0 ? 3 : 1) && (sg > 0 ? u > Dh - TR - 0.5 : u < TR + 0.5)),
    });
    laden(O, B.S0[0], lu, 0.95, lw, 1.2, R(22));
    Q.tuer(O, B.S0[0], tu, tw, 2.15, R(23), { stufe: 0 });
  }
  // Dach
  const p = clamp(R(5).r(1.15, 1.5) * (7 / Math.max(6.5, form === 'giebel' ? W : Dh)), 0.85, 1.55),
    V = wallMap(H, -B.w, B.d, B.w, B.d, 0);
  let DD;
  if (form === 'giebel') {
    const schau = !fach && R(6).is(0.8);
    DD = Q.dach(O, H, B, { p, quer: 1, ends: schau ? [1, 1] : [1, 1], ox: schau ? 0.02 : 0.4, gable: R(7).p([3, 5, 2]) });
    top = DD.ridge;
    if (schau) top = Math.max(top, T.schau(g, Q.vor(V, 0.1), B.w, B.y, B.w, DD.ridge - B.y - 0.1, R(8).p(['treppe', 'volute', 'welle']), st, (...a) => R(30, ...a), { ctx }).top);
    if (n > 1 || p * B.w > 3.4) aufzug(O, Q.vor(V, schau ? 0.12 : fach ? 0.1 : 0.05), B.w + sg * (B.w - 0.5), B.y + (schau ? -0.15 : -0.2), 0.1, r, sack(r));
  } else {
    DD = Q.dach(O, H, B, { p, hip: form === 'eck' ? R(6).p([1, 0.5]) : R(6).p([0, 0.5, 0]), gable: R(7).p([3, 5, 2]) });
    top = DD.ridge;
    if (form === 'laube' && W > 4) {
      // Zwerchhaus mit Mehlaufzug
      const zw = clamp(W * 0.2, 0.9, 1.5);
      const z = T.zwerch(g, H, sg * -W * 0.05, B.d, zw, B.y - 0.02, 1.7, 1.25, st, (...a) => R(31, ...a), { art: fach ? 'fach' : R(8).p(['treppe', 'welle', 'volute']), tiefe: B.d, ctx, luke: 1, win: 0 });
      top = Math.max(top, z.top);
      const zm = wallMap(H, sg * -W * 0.05 - zw, B.d, sg * -W * 0.05 + zw, B.d, 0);
      holz(g, () => {
        g.hx(zm, zw - 0.45, zw + 0.45, B.y + 0.35, B.y + 1.4, -0.02, 0.03, DARK);
        for (const e of [-1, 1]) g.hx(zm, zw + e * 0.7 - 0.24, zw + e * 0.7 + 0.24, B.y + 0.33, B.y + 1.42, 0.06, 0.12, vary(r, st.pt, 0.1));
        g.hx(zm, zw - 0.55, zw + 0.55, B.y + 1.4, B.y + 1.54, 0, 0.12, st.tc);
      });
      aufzug(O, zm, zw, B.y + 1.75, 0.1, r, sack(r));
    }
  }
  if (eck) {
    // Rundes Ecktürmchen auf Kragsteinen, oben die goldene Brezel
    const e = H.sub(-sg * (W / 2 - TR * 0.3), 0, Dh / 2 - TR * 0.3),
      y0 = n > 1 ? 2.75 : 2.4,
      th = B.y - y0 + 1.0,
      t = R(32),
      ho = [Math.max(1.6, th)];
    stein(g, () => {
      for (let i = 0; i < 4; i++) g.cyl(e, 0, y0 - 0.9 + i * 0.225, 0, TR * (0.45 + i * 0.15), TR * (0.6 + i * 0.15), 0.22, 10, stoneC(t, st.lt, 0.4), 0, false);
    });
    const RB = Q.rundbau(O, e, TR, 8, ho, [fach ? 'fach' : st.mat], { y0, nr: 260, fen: (i, s, m) => (ctx.hit(...m.at(m.L / 2, y0 + 1, 0.5)) ? null : { w: 0.5, h: 1.05, v: ho[0] - 1.65 }) });
    T.kegeldach(g, e, RB.y - 0.02, TR + 0.34, TR * 2.7, st.rk === 'stroh' ? 'schindel' : st.rk, st.rc, t, { poly: 8, fl: 0.12 });
    const by = RB.y + TR * 2.7 + 0.95;
    Q.phase(() => {
      g.cyl(e, 0, by - 0.9, 0, 0.04, 0.03, 0.75, 5, IRON);
      const k = e.sub(0, by + 0.12, 0, -sg * 0.2);
      Q.brezel(g, Q.boxMap(k), 0.46, GOLD, 0.15);
    }, 2)(g);
    top = Math.max(top, by + 0.5);
  }
  // Ofen mit Schlot
  const oz = Dh / 2 - OR - (laube ? lt : 0) - 0.3 - Math.max(0, (Dh - (laube ? lt : 0) - 2 * OR) * 0.18),
    of = H.sub(sg * (W / 2 + OR * 0.42), 0, oz);
  const ot = backofen(O, of, OR, W, R(40), 41);
  const sw = clamp(OR * 0.55, 0.62, 1.05);
  schlot(O, of, -sg * OR * 0.1, ot - 0.75, -OR * 0.25, Math.max(DD.ridge + 0.9 - ot + 0.75, 3), sw, R(43));
  top = Math.max(top, DD.ridge + 1.8);
  const ox = hx + sg * (W / 2 + OR * 0.42),
    ozz = -D / 2 + Dh / 2 + oz;
  pl.eck(ox - OR - 0.3, ox + OR + 0.3, ozz - OR - 0.4, ozz + OR + 2.6);
  // Goldene Brezel am Ausleger
  const bu = clamp((tu + lu) / 2 + (laube ? 0 : sg * 0.1), 0.35, W - 0.35),
    bm = laube ? wallMap(H, -W / 2, Dh / 2, W / 2, Dh / 2, 0) : Q.vor(B.S0[0], fach && n > 1 ? 0.18 : 0),
    bv = laube ? 3.35 : 3.75;
  Q.phase(() => {
    const u = laube ? W / 2 + sg * -W * 0.42 : bu;
    g.tube(bm.at(u, bv, 0), bm.at(u, bv, 1.45), 0.035, IRON, 5);
    g.tube(bm.at(u, bv - 0.7, 0), bm.at(u, bv, 1.0), 0.025, IRON, 4);
    g.arc(m0(bm, u), 0.42, bv - 0.2, 0.1, 0.135, 0, TAU, 9, -0.015, 0.015, IRON);
    g.sphere(bm.at(u, bv, 1.5), 0.06, 0.06, 0.06, GOLD, 0, 6, 4);
    const von = g.n * 4,
      h = bm.at(u, bv, 0.9);
    g.tube(h, bm.at(u, bv - 0.22, 0.9), 0.015, IRON, 3);
    Q.brezel(g, { at: (a, b, o) => bm.at(u + o, bv - 0.62 + b, 0.9 + a) }, 0.42, GOLD, 0.16);
    B2.swing(g, von, h, 1.1);
  }, 2)(g);
  // Hof und Kleinkram
  Q.phase(() => {
    const hv = R(50),
      hm = B.S0[2];
    // Brennholz hinter dem Ofen
    const pz = ozz - OR - 0.55;
    if (pz + D / 2 > 0.7) Q.holzstoss(g, F.sub(ox + sg * 0.1, 0.05, pz - 0.2), Math.min(OR * 1.7, 2.6), 1.15, hv);
    // Tisch mit frischem Brot vor dem Laden
    const tl = Math.min(1.6, L / 2 - 0.6),
      s = pl.such(hv, tl / 2, 0.4, [-L / 2, L / 2, -D / 2 + Dh + 0.6, D / 2 - 0.1]);
    if (s) {
      const e = F.sub(s[0], 0.05, s[1]);
      klotz(g, e, 0, 0.7, 0, tl, 0.06, 0.68, vary(hv, st.wc, 0.1));
      for (const x of [-1, 1]) klotz(g, e, x * (tl / 2 - 0.15), 0, 0, 0.09, 0.7, 0.55, st.tc);
      Q.brote(g, e.sub(0, 0.77, 0), tl * 0.92, hv, { reihen: 2 });
    }
    const k = [
      [0.55, (f, r) => { for (const [x, z, y] of [[-0.25, 0, 0], [0.27, 0.08, 0], [0.02, 0.02, 0.42]]) sack(r)(g, f.sub(x, y, z)); }],
      [0.35, (f, r) => Q.fass(g, f, r)],
      [0.36, (f, r) => { Q.fass(g, f, r, 0.8); }],
      [0.42, (f, r) => { g.cyl(f, 0, 0, 0, 0.26, 0.36, 0.42, 10, hex(0xb98d50)); for (let i = 0; i < 6; i++) Q.laib(g, f, Math.sin(i * 1.05) * 0.2, 0.42, Math.cos(i * 1.05) * 0.2, i, r, 0.9); Q.laib(g, f, 0, 0.5, 0, 1, r); }],
      [0.35, (f, r) => sack(r)(g, f)],
      [0.4, (f, r) => Q.mini.pot(g, f, r)],
    ];
    Q.fuelle(O, pl, hv, Q.misch(k, hv), clamp(Math.round((L * D - W * Dh) / 5), 2, 34));
    // Tauben picken Krumen
    for (let i = 0; i < 5; i++) {
      const s2 = pl.such(hv, 0.14, 0.14, [-L / 2, L / 2, -D / 2 + Dh, D / 2]);
      if (s2 && !g.lo) taube(g, F.sub(s2[0], 0.06, s2[1], hv() * 6), hv);
    }
    void hm;
  }, 2)(g);
  Q.hofstufen(O, clamp(hx - W / 2 + tu, -L / 2 + 0.9, L / 2 - 0.9), 1.5, R(51));
  g.out.top = O.y0 + top;
  return g;
}
export function taube(g, f, r) {
  const c = vary(r, r.p([hex(0x8a94a0), hex(0xb8b4ac), hex(0x6a7078)]), 0.1);
  g.sphere(f.p(0, 0.11, 0), 0.06, 0.06, 0.11, c, 0, 6, 4);
  g.sphere(f.p(0, 0.15 - r() * 0.07, 0.13), 0.035, 0.035, 0.04, c.map((v) => v * 0.7), 0, 5, 4);
  g.box(f, 0, 0.09, -0.14, 0.06, 0.02, 0.1, c.map((v) => v * 0.6));
  g.box(f, 0, 0, 0, 0.05, 0.06, 0.02, hex(0xb8553a));
}
