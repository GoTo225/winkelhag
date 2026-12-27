// Töpferei, Färberei und Gerberei: Werkhaus mit Hof
import { G, Frame, wallMap, roundMap, rectSides, K, M } from './geo.js';
import { hex, vary, lerp, clamp, TAU, mixc } from './util.js';
import * as P from './parts.js';
import { mini } from './props.js';
import { wing, lean, creeper, dormer, railing, cloth } from './build2.js';
import { hausplatz, anfang, bar, klotz, staender, halle, plaetze, streu, kram, boden, bottich, gefaess, regal, bahn, fell, fellrahmen, FELL, haufen, ROPE, TON, GLASUR, RINDE } from './werk-teile.js';
import { local0, zaunrund } from './werk-wasser.js';
const { PAL, IRON } = P,
  g0 = (m, u, o, v = 0) => {
    const a = m.at(u, v, o),
      b = m.at(u, v, o + 1);
    return new Frame(a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2]));
  },
  sterm = (a) => a.map((o) => ({ ...o, s: (o.s + 3) % 4 }));
// Werkhaus: quer oder mit dem Giebel nach vorn. Liefert Wände, Tür und Dach
function werkhaus(g, ctx, HF, w, d, n, st, R, { mats, giebel = false, tu = null, avoid = [], dens = 0.62, p, hip, fh = 2.55, porch, roofo = {} }) {
  const q = R(30);
  tu ??= w / 2 + q.p([-1, 1]) * Math.min(w * 0.24, 1.8);
  const av = [{ s: 0, u: tu, w: 1.2, k: 0 }, ...avoid],
    jet = n > 1 && mats[1] && mats[1] !== 'stein' ? q.p([0, 0.2, 0.25]) : 0,
    ro = { p: p ?? clamp(q.r(1, 1.45) * (7 / Math.max(7, giebel ? w : d)), 0.8, 1.5), hip: hip ?? q.p([0, 0, 0.5, 1]), sag: q.r(0, 0.12), ...roofo },
    wg = giebel ? wing(g, HF.sub(0, 0, 0, Math.PI / 2), { L: d, D: w, n, fh, st, R: (...a) => R(10, ...a), ctx, mats, jet, dens, avoid: sterm(av), roof: ro }) : wing(g, HF, { L: w, D: d, n, fh, st, R: (...a) => R(10, ...a), ctx, mats, jet, dens, avoid: av, roof: ro }),
    S = rectSides(HF, w / 2, d / 2, 0);
  P.door(g, S[0], tu, q, { paint: st.pt, frame: st.tc, arch: mats[0] === 'stein', stoneC: st.lt, h: 1.98, porch: porch ?? q.p([0, 0, 2, 1]), roofC: st.rk === 'schindel' ? st.rc : undefined });
  P.lantern(g, S[0], clamp(tu + (tu > w / 2 ? -0.95 : 0.95), 0.3, w - 0.3), 1.55, q);
  return { S, tu, RF: wg.RF, wg, jet, top: wg.RF.ridge };
}
function kamin(g, S, L, st, RF, R, s = 2, t = 0.7) {
  const m = S[s],
    top = RF.ridge + 0.6;
  P.wallStack(g, m, m.L * t, 0, 1.9, top, R(40), st.sc);
  const p = m.at(m.L * t, top + 0.35, 0.3);
  g.out.smoke.push(p);
}
// ---------- Töpferei ----------
// Brennofen, Schürloch nach +z. Liefert die Höhe
function ofen(g, f, R, art, st, r) {
  const c = r.p([PAL.brick[0], PAL.brick[1], PAL.brick[2], PAL.brick[4]]),
    mk = g.mk,
    loch = (z, w, h) => {
      const m = wallMap(f, -w, z, w, z, 0),
        A = P.mkArch(w);
      g.box(f, 0, 0.12, z - 0.34, w * 0.9, h * 0.72, 0.3, P.DARK);
      g.box(f, 0, 0.14, z - 0.12, w * 0.76, 0.1, 0.24, hex(0xff6a18), K.fire);
      for (let i = 0; i < 9; i++) g.leaf(f.p(r.r(-0.3, 0.3) * w, 0.22 + r() * 0.24, z - 0.1 + r.r(-0.06, 0.06)), 0.24, [0, 1, 0], r.p([hex(0xffa028), hex(0xff6a12), hex(0xffd45a)]), K.fire);
      A.ring(g, m, w, h - A.rise, 0.2, -0.3, 0.13, () => P.stoneC(r, c, 0.5));
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.brick(m, w + s * (w / 2 + 0.1) - 0.11, w + s * (w / 2 + 0.1) + 0.11, ((h - A.rise) * i) / 3, ((h - A.rise) * (i + 1)) / 3 - 0.01, -0.3, 0.12 + r() * 0.02, P.stoneC(r, c, 0.5));
      g.out.lamps.push([...((p) => [p[0], p[2]])(f.p(0, 0, z + 0.7)), 4.2, f.y + 0.6]);
      g.out.fire.push(f.p(0, 0.5, z + 0.1));
      for (let i = 0; i < 6; i++) bar(g, f.p(w + 0.35 + (i % 3) * 0.13, 0.08 + ((i / 3) | 0) * 0.13, z + 0.1), f.p(w + 0.35 + (i % 3) * 0.13, 0.08 + ((i / 3) | 0) * 0.13, z + 0.75), 0.11, vary(r, PAL.wood[i % 3], 0.15));
    },
    ring = (prof, n) => {
      // Mauerkörper aus Ziegeln, Ring für Ring
      for (let i = 0; i < prof.length - 1; i++) {
        const [r0, y0] = prof[i],
          [r1, y1] = prof[i + 1],
          m = { at: (u, v, o) => ((t) => f.p(Math.sin(u) * (lerp(r0, r1, t) + o), y0 + (y1 - y0) * t, Math.cos(u) * (lerp(r0, r1, t) + o)))(v) },
          k = Math.max(7, Math.round(n * (0.5 + (r0 + r1) / 4 / R)));
        for (let j = 0; j < k; j++) {
          const a = ((j + (i % 2) * 0.5) / k) * TAU,
            b = a + TAU / k;
          g.mk = M.stone;
          g.hq(m, a + 0.012 / r0, b - 0.012 / r0, a + 0.012 / r0, b - 0.012 / r0, 0.02, 0.985, -0.16, r() * 0.022, P.stoneC(r, mixc(c, hex(0x3a2a24), i > prof.length - 4 ? 0.45 : r() * 0.12), 0.4), 0, r() * 0.022, 0, 1);
        }
        g.mk = 0;
        g.cyl(f, 0, y0, 0, r0 - 0.03, r1 - 0.03, y1 - y0, 12, c.map((v) => v * 0.45), 0, false);
      }
      g.mk = mk;
    };
  let h;
  if (art === 'flasche') {
    h = R * 3.1;
    const p = [];
    for (let i = 0; i <= Math.round(h / 0.27); i++) {
      const t = i / Math.round(h / 0.27);
      p.push([R * (t < 0.36 ? 1 + 0.1 * Math.sin((t / 0.36) * Math.PI) : lerp(1, 0.3, Math.pow(Math.sin(((t - 0.36) / 0.64) * Math.PI * 0.5), 0.8))), t * h]);
    }
    ring(p, Math.round(R * 13));
    const b = p.at(-1)[0];
    for (let i = 0; i < 8; i++) g.brick({ at: (u, v, o) => f.p(Math.sin(u) * (b + o), h + v, Math.cos(u) * (b + o)) }, (i / 8) * TAU, ((i + 1) / 8) * TAU, 0, 0.14, -0.14, 0.08, P.stoneC(r, st.lt, 0.5));
    // Eisenreifen liegen auf den Steinen
    for (const t of [0.2, 0.42]) {
      const a = p[Math.round(t * (p.length - 1))][0] + 0.03;
      g.cyl(f, 0, t * h - 0.03, 0, a, a, 0.06, 20, IRON, 0, false);
    }
  } else if (art === 'kuppel') {
    h = R * 1.35;
    const n = Math.max(6, Math.round((R * 1.9) / 0.27)),
      p = [[R, 0], [R * 1.02, 0.3], [R * 1.0, 0.55]];
    for (let i = 1; i <= n - 2; i++) {
      const a = (i / (n - 1)) * Math.PI * 0.5;
      p.push([Math.max(0.24, R * Math.cos(a)), 0.55 + (h - 0.55) * Math.sin(a)]);
    }
    ring(p, Math.round(R * 13));
    const y = p.at(-1)[1] - 0.1;
    P.stack(g, f, 0, y, 0, R * 0.95, 0.5, 0.5, r, c);
    P.crown(g, f, 0, y + R * 0.95, 0, 0.5, 0.5, r.i(3), r, c);
    h = y + R * 0.95 + 0.3;
  } else {
    // langer Ofen: Tonne mit Schornstein am Ende
    const l = R * 2.5,
      n = 9,
      hw = R * 0.86;
    h = R * 1.05;
    for (const z of [-l / 2 + 0.3, l / 2 - 0.3]) void z;
    const k = Math.max(4, Math.round(l / 0.42));
    for (let i = 0; i < n; i++)
      for (let j = 0; j < k; j++) {
        const q = (t) => [-Math.cos(t * Math.PI) * hw, Math.pow(Math.sin(t * Math.PI), 0.75) * h],
          a = q(i / n),
          b = q((i + 1) / n),
          o = (i % 2) * 0.5,
          z0 = lerp(l / 2, -l / 2, clamp((j + o - 0.5) / k)),
          z1 = lerp(l / 2, -l / 2, clamp((j + o + 0.5) / k)),
          s = 1 + r() * 0.025;
        if (z0 - z1 < 0.02) continue;
        g.mk = M.stone;
        g.hex8([f.p(a[0] * 0.85, a[1] * 0.85, z0), f.p(a[0] * 0.85, a[1] * 0.85, z1), f.p(b[0] * 0.85, b[1] * 0.85, z1), f.p(b[0] * 0.85, b[1] * 0.85, z0), f.p(a[0] * s, a[1] * s, z0 - 0.01), f.p(a[0] * s, a[1] * s, z1 + 0.01), f.p(b[0] * s, b[1] * s, z1 + 0.01), f.p(b[0] * s, b[1] * s, z0 - 0.01)], P.stoneC(r, c, 0.45));
      }
    for (const s of [1, -1]) {
      const m = s > 0 ? wallMap(f, -hw, l / 2, hw, l / 2, 0) : wallMap(f, hw, -l / 2, -hw, -l / 2, 0);
      P.masonry(g, m, 2 * hw, 0, h, c, r, { t: 0.2, row: 0.2, len: 0.36, seg: 0.5, lim: (v) => ((x) => [hw - x, hw + x])(hw * Math.sqrt(Math.max(0, 1 - Math.pow(clamp(v / h), 2.6)))) });
    }
    g.mk = mk;
    P.stack(g, f, 0, 0, -l / 2 - 0.25, h * 2.1, 0.62, 0.62, r, c);
    P.crown(g, f, 0, h * 2.1, -l / 2 - 0.25, 0.62, 0.62, r.i(3), r, c);
    loch(l / 2 + 0.03, 0.62, Math.min(0.95, h * 0.72));
    g.out.smoke.push(f.p(0, h * 2.1 + 0.4, -l / 2 - 0.25));
    return h * 2.1;
  }
  loch(R + 0.08, 0.64, Math.min(1.05, R * 0.85));
  // zugesetzte Tür zum Beschicken
  const m = roundMap(f, R + 0.02, R + 0.02, 1, 0.1),
    A = P.mkArch(0.7);
  A.ring(g, m, m.L * 0.31, 0.95, 0.15, -0.1, 0.12, () => P.stoneC(r, st.lt, 0.5));
  g.mk = M.stone;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) g.hx(m, m.L * 0.31 - 0.34 + j * 0.34, m.L * 0.31 - 0.01 + j * 0.34, i * 0.22, i * 0.22 + 0.21, -0.05, 0.05 + r() * 0.03, P.stoneC(r, hex(0x9a7358), 0.5));
  g.mk = mk;
  g.out.smoke.push(f.p(0, h + 0.12, 0));
  return h;
}
// Brett auf Böcken mit Rohlingen
function trockenbrett(g, f, L, r, st, c = hex(0xb9a58a)) {
  for (const x of [-L * 0.36, L * 0.36]) for (const s of [-1, 1]) bar(g, f.p(x, 0, s * 0.26), f.p(x, 0.68, s * 0.08), 0.075, vary(r, st.tc, 0.12));
  for (const z of [-0.14, 0.14]) klotz(g, f, 0, 0.68, z, L, 0.05, 0.26, vary(r, st.wc, 0.12));
  const k = r.p(['krug', 'topf', 'vase', 'schale']);
  for (let i = 0, n = Math.round(L / 0.34); i < n; i++) for (const z of [-0.14, 0.15]) if (r.is(0.9)) gefaess(g, f, ((i + 0.5) / n - 0.5) * L, 0.73, z + r.r(-0.02, 0.02), r.r(0.28, 0.33), r, { k, c, n: 6 });
}
// Drehscheibe mit Topf, dreht sich
function scheibe(g, ctx, f, r, st) {
  for (const s of [-1, 1]) for (const z of [-1, 1]) klotz(g, f, s * 0.42, 0, z * 0.36, 0.09, 0.78, 0.09, vary(r, st.tc, 0.1));
  for (const s of [-1, 1]) klotz(g, f, 0, 0.72, s * 0.34, 0.98, 0.07, 0.2, vary(r, st.wc, 0.1));
  g.cyl(f, 0, 0.12, 0, 0.36, 0.36, 0.08, 14, vary(r, PAL.wood[1], 0.1));
  klotz(g, f, 0, 0.44, -0.78, 0.62, 0.07, 0.3, vary(r, st.wc, 0.1));
  for (const s of [-1, 1]) klotz(g, f, s * 0.25, 0, -0.78, 0.07, 0.45, 0.24, vary(r, st.tc, 0.1));
  const w = ctx.pic ? g : new G(3),
    e = ctx.pic ? f.sub(0, 0.2, 0) : new Frame();
  w.cyl(e, 0, 0, 0, 0.05, 0.05, 0.62, 6, IRON);
  w.cyl(e, 0, 0.6, 0, 0.24, 0.24, 0.05, 12, PAL.wood[0]);
  gefaess(w, e, 0, 0.65, 0, 0.42, r, { k: r.p(['krug', 'vase', 'topf']), c: hex(0xa8886a), n: 9 });
  w.leaf(e.p(0.17, 0.85, 0), 0.06, [0, 1, 0], hex(0xd8c8b0), K.solid);
  if (!ctx.pic) g.out.anim.push({ k: 'teil', g: w, p: f.p(0, 0.2, 0), r: f.r, f: (me, t, dt) => (me.rotation.y += dt * 5) });
}
export function toepfer(it, ctx) {
  const A = anfang(it, ctx, 35, { roofs: ['ziegel', 'ziegel', 'stroh', 'schindel', 'ziegel'], stone: 0.35 }),
    { g, R, q, st, F, w, d, y0 } = A,
    n = clamp(it.h || 1, 1, 3),
    r = R(20),
    seite = w > d * 1.35 && w > 7, // Haus neben dem Hof statt dahinter
    sg = q.p([-1, 1]);
  let hw = seite ? clamp(w * 0.52, 3.6, 9) : Math.min(w, 13),
    hd = seite ? Math.min(d - 1.5, 7) : clamp(d * 0.46, 2.8, 6.5);
  const klein = w * d < 34 || w < 4.8 || d < 5.4;
  if (klein) hd = clamp(d * 0.5, 2.3, 3.4);
  const HF = F.sub(seite ? (-sg * (w - hw)) / 2 : 0, 0, -d / 2 + hd / 2),
    [hx, hz] = local0(F, HF),
    pl = plaetze(w, d),
    mats = st.stone ? ['stein', q.p(['fach', 'putz'])] : [q.p(['putz', 'fach', 'putz', 'stein']), 'fach'],
    halb = n === 1 && hw > 4.4 && q.is(0.4),
    laube = !halb,
    lt = 1.45; // Tiefe der Laube
  boden(g, F, -w / 2, w / 2, -d / 2, d / 2, q.p(['erde', 'erde', 'stein']), st, R(5));
  pl.eck(hx - hw / 2, hx + hw / 2, hz - hd / 2, hz + hd / 2);
  hausplatz(it, HF, hw, hd);
  let S, tu, RF;
  if (halb) {
    // Stube und offene Werkstatt unter einem Dach
    RF = halle(g, HF, { L: hw, D: hd, H: 2.7, st, R, zu: [0, 0, 2, 0], p: q.r(1, 1.35), hip: q.p([0, 0.5, 1]), seed: it.seed, mat: mats[0] === 'fach' ? 'fach' : 'holz' });
    const kw = hw * 0.48,
      kf = HF.sub((-sg * (hw - kw)) / 2, 0, 0);
    S = rectSides(HF, hw / 2, hd / 2, 0);
    rectSides(kf, kw / 2 - 0.02, hd / 2 - 0.02, 0).forEach((m, s) => {
      const t = R(14, s),
        H = 2.52,
        tr = s === 0;
      if (mats[0] === 'stein') P.stone(g, m, m.L, 0, H, [], st.sc, t);
      else P.plaster(g, m, m.L, 0, H, [], st.pc, t);
      const k = Math.max(1, Math.round(m.L / 1.5));
      if (mats[0] === 'fach') P.timber(g, m, m.L, H, [...Array(k)].map(() => ({ w: m.L / k, blank: true, sill: 0.9 })), st.tc, t, st.bs, tr ? { u: m.L * 0.5, w: 1.05, h: 1.95 } : null);
      if (tr) P.door(g, m, m.L * 0.5, t, { paint: st.pt, frame: st.tc, arch: mats[0] === 'stein', stoneC: st.lt, h: 1.95, w: 0.95 });
      else if (s !== (sg > 0 ? 1 : 3) && !ctx.hit(...m.at(m.L / 2, 1.3, 0.6))) P.win(g, m, m.L / 2, 1, 0.76, 0.95, t, { frame: mats[0] === 'stein' ? st.lt : st.tc, sh: mats[0] === 'stein' ? 0.075 : 0, paint: st.pt, box: st.box });
    });
    tu = hw / 2 - (sg * (hw - kw)) / 2;
    const x = (sg * kw) / 2,
      ow = hw - kw,
      bk = wallMap(HF, x - ow / 2 + 0.1, -hd / 2 + 0.03, x + ow / 2 - 0.2, -hd / 2 + 0.03, 0);
    regal(g, bk, 0.1, bk.L - 0.1, 2.2, R(15), st, { fach: 4 });
    scheibe(g, ctx, HF.sub(x, 0.05, hd * 0.12), r, st);
  } else {
    const W = werkhaus(g, ctx, HF, hw, hd, n, st, R, { mats, giebel: !seite && hw < 5.4 && q.is(0.5), tu: hw / 2 - sg * Math.min(hw * 0.28, 2.4), avoid: [{ s: 0, u: hw / 2 + sg * hw * 0.18, w: hw * 0.55, k: 0 }], porch: 0 });
    ({ S, tu, RF } = W);
    // Laube mit Regal vor der Wand
    const u0 = sg > 0 ? tu + 0.85 : 0.1,
      u1 = sg > 0 ? hw - 0.1 : tu - 0.85,
      m = S[0];
    if (u1 - u0 > 1.2) {
      lean(g, m, u0 - 0.2, u1 + 0.2, 2.5, 1.98, lt + 0.3, st, R(11), { kind: st.rk, col: st.rc });
      const k = Math.max(1, Math.round((u1 - u0) / 2.2));
      for (let i = 0; i <= k; i++) {
        const [x, z] = local0(F, g0(m, lerp(u0 + 0.1, u1 - 0.1, i / k), lt));
        staender(g, F, x, z, 2.0, st, r, [...(i < k ? [[1, 0]] : []), ...(i ? [[-1, 0]] : [])], { c: 0.16, l: 0.45 });
      }
      bar(g, m.at(u0, 1.98, lt), m.at(u1, 1.98, lt), 0.15, vary(r, st.tc, 0.1));
      regal(g, m, u0 + 0.05, u1 - 0.05, 1.95, R(15), st, { fach: 3 });
      if (u1 - u0 > 2.4) scheibe(g, ctx, g0(m, lerp(u0, u1, 0.5), 1.02, 0.04), r, st);
      const a = local0(F, m && g0(m, (u0 + u1) / 2, lt / 2));
      pl.eck(a[0] - (u1 - u0) / 2 - 0.1, a[0] + (u1 - u0) / 2 + 0.1, a[1] - lt / 2, a[1] + lt / 2 + 0.15);
    }
    if (!klein) kamin(g, S, hw, st, RF, R, 2, 0.5 + sg * 0.2);
    if (n < 3 && hw > 5 && q.is(0.5)) dormer(g, HF, RF, -sg * hw * 0.2, 1, hd / 2, st, R(12), ctx);
  }
  const dx = local0(F, g0(S[0], tu, 1));
  pl.eck(dx[0] - 0.65, dx[0] + 0.65, dx[1] - 1.1, dx[1] + 1.2);
  // Ofen im Hof
  const B = seite ? [sg > 0 ? hx + hw / 2 : -w / 2, sg > 0 ? w / 2 : hx - hw / 2, -d / 2, d / 2] : [-w / 2, w / 2, hz + hd / 2 + (halb ? 0.2 : 0), d / 2],
    bw = B[1] - B[0],
    bd = B[3] - B[2];
  let art = it.form || q.p(['flasche', 'kuppel', 'lang', 'flasche', 'kuppel']);
  const kr = clamp(Math.min(bw * (seite ? 0.34 : 0.2), bd * 0.36), 0.68, 1.9);
  if (art === 'lang' && bd < kr * 3.4) art = 'kuppel';
  const ko = kr + (art === 'lang' ? 0.1 : 0.2),
    kz = art === 'lang' ? kr * 1.45 : kr + 0.2,
    ox = seite ? (B[0] + B[1]) / 2 : -sg * (w / 2 - ko - 0.1) * (halb ? -1 : 1),
    oz = seite ? B[2] + kz + (art === 'lang' ? 0.5 : 0.1) : B[3] - Math.max(kz + 0.5, bd * 0.5),
    of = F.sub(ox, 0.03, Math.min(oz, B[3] - kz - 0.75), seite ? 0 : 0);
  pl.eck(ox - ko - 0.3, ox + ko + 0.45, of && local0(F, of)[1] - kz - (art === 'lang' ? 0.5 : 0), local0(F, of)[1] + kz + 0.95);
  const oh = ofen(g, of, kr, art, st, R(21));
  if (seite && bd > kz * 2 + 5 && q.is(0.6)) {
    const p2 = F.sub(ox + bw * 0.1, 0.03, local0(F, of)[1] + kz * 2 + 2.4, 0);
    const [x, z] = local0(F, p2);
    if (z + 2 < d / 2) {
      ofen(g, p2, kr * 0.7, 'kuppel', st, R(22));
      pl.eck(x - kr, x + kr, z - kr, z + kr + 0.9);
    }
  }
  const ton = r.p(TON),
    l = [
      [0.85, (f) => trockenbrett(g, f, 1.6, r, st)],
      [0.6, (f) => { for (let i = 0; i < 7; i++) { const a = i * 0.95, b = i ? 0.38 : 0; gefaess(g, f, Math.sin(a) * b, 0, Math.cos(a) * b, r.r(0.4, 0.62), r); } }],
      [0.72, (f) => haufen(g, f, 0.68, 0.5, hex(0x9a6a4a), r, 34, 0.17)],
      [0.42, (f) => gefaess(g, f, 0, 0, 0, 0.85, r, { k: 'amphore', c: ton })],
      [0.8, (f) => trockenbrett(g, f, 1.5, r, st, r.p(TON))],
      kram.holz(g),
      [0.5, (f) => bottich(g, f, 0.4, 0.5, r, hex(0x9c7a5c))],
      [0.4, (f) => gefaess(g, f, 0, 0, 0, 0.75, r, { k: 'krug', c: r.p(GLASUR) })],
      kram.topf(g),
      kram.bank(g),
    ].map((e) => [e, r()]).sort((a, b) => a[1] - b[1]).map((e) => e[0]);
  streu(g, F, pl, r, l, clamp(Math.round((bw * bd) / 2.6), 2, 22), B);
  // Töpfe an der Wand neben der Tür
  for (const s of [-1, 1]) {
    const u = tu + s * 0.85;
    if (u > 0.2 && u < hw - 0.2) {
      const f = g0(S[0], u, 0.28, 0.04);
      gefaess(g, f, 0, 0, 0, r.r(0.5, 0.75), r, { k: r.p(['amphore', 'krug', 'vase']) });
    }
  }
  const za = klein ? 0 : q.p([0, 1, 2, 3, 4]);
  if (za) seite ? zaunrund(g, F, w, d, d, za, st, r) : zaunrund(g, F, w, d, d - hd, za, st, r);
  if (q.is(0.4)) creeper(g, S[seite ? (sg > 0 ? 3 : 1) : 2], S[2].L * 0.3, 2, () => 2.4, r);
  g.out.top = y0 + Math.max(RF.ridge, oh) + 0.5;
  return g;
}
// ---------- Färberei ----------
export const STOFFE = {
  bunt: [hex(0xc23b2e), hex(0x2f5f9f), hex(0xe0a42c), hex(0x4f8a42), hex(0x7a3f86), hex(0xd9703a)],
  blau: [hex(0x24447c), hex(0x3a6ea5), hex(0x6fa3c8), hex(0xb9d3de), hex(0x2b5a78), hex(0xe5e6dc)],
  rot: [hex(0x9e2430), hex(0xc8433a), hex(0xd97a52), hex(0xe7b08a), hex(0x7c1f3a), hex(0xeedfc8)],
  gruen: [hex(0x3f6b3a), hex(0x7d9a3a), hex(0xc9b43c), hex(0x5c8f7a), hex(0xe3dcae), hex(0x2f5a4c)],
};
// zwei Farben: Bahn mit Verlauf, Streifen oder glatt
const muster = (r, C) => {
  const a = vary(r, r.p(C), 0.06),
    b = r.is(0.6) ? mixc(a, hex(0xf3ead6), r.r(0.35, 0.7)) : r.p(C),
    k = r.i(5);
  return k === 0 ? (i, v) => mixc(a, b, v) : k === 1 ? (i) => (i % 2 ? b : a) : k === 2 ? (i, v) => (v > 0.7 ? b : a) : k === 3 ? (i, v) => (Math.floor(v * 8) % 2 ? a : b) : () => a;
};
// Hohes Trockengestell, Länge entlang x
function gestell(g, F, L, H, r, st, C, { reihen = 1, breit = 0.95 } = {}) {
  const n = Math.max(1, Math.round(L / 2.6)),
    y = () => vary(r, st.tc, 0.12);
  for (let k = 0; k < reihen; k++) {
    const z = (k - (reihen - 1) / 2) * 1.15,
      h = H - (reihen > 1 ? Math.abs(k - (reihen - 1) / 2) * 0.35 : 0);
    for (let i = 0; i <= n; i++) {
      const x = lerp(-L / 2 + 0.1, L / 2 - 0.1, i / n);
      klotz(g, F, x, 0, z, 0.15, h + 0.12, 0.15, y());
      if (!k || k === reihen - 1) for (const s of reihen > 1 ? [k ? 1 : -1] : [-1, 1]) bar(g, F.p(x, 0, z + s * 0.62), F.p(x, h * 0.42, z), 0.1, y());
      if (reihen > 1 && k < reihen - 1) bar(g, F.p(x, h - 0.25, z), F.p(x, h - 0.25, z + 1.15), 0.1, y());
    }
    g.tube(F.p(-L / 2 - 0.15, h, z), F.p(L / 2 + 0.15, h, z), 0.055, y(), 6);
    for (let i = 0; i < n; i++) {
      const x0 = lerp(-L / 2 + 0.1, L / 2 - 0.1, i / n) + 0.14,
        x1 = lerp(-L / 2 + 0.1, L / 2 - 0.1, (i + 1) / n) - 0.14,
        m = Math.max(1, Math.round((x1 - x0) / breit));
      for (let j = 0; j < m; j++) {
        if (r.is(0.08)) continue;
        const a = lerp(x0, x1, j / m) + 0.04,
          b = lerp(x0, x1, (j + 1) / m) - 0.04,
          c = muster(r, C),
          l = h * r.r(0.62, 0.86);
        // vorn und hinten über die Stange gelegt
        bahn(g, F.p(a, h + 0.06, z + 0.05), F.p(b, h + 0.06, z + 0.05), l, c, r);
        if (r.is(0.75)) bahn(g, F.p(b, h + 0.06, z - 0.05), F.p(a, h + 0.06, z - 0.05), l * r.r(0.4, 0.95), c, r);
      }
    }
  }
}
// Mast mit Kranz, von dem lange Bahnen nach außen zu Pflöcken laufen
function tuchmast(g, F, R, H, r, st, C) {
  g.tube(F.p(0, 0, 0), F.p(0, H + 0.6, 0), 0.12, vary(r, st.tc, 0.1), 8);
  g.sphere(F.p(0, H + 0.7, 0), 0.14, 0.14, 0.14, P.GOLD, 0, 8, 6);
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4 + 0.4;
    bar(g, F.p(Math.sin(a) * 0.8, 0, Math.cos(a) * 0.8), F.p(0, 1.2, 0), 0.1, vary(r, st.tc, 0.1));
  }
  g.cyl(F, 0, H - 0.05, 0, 0.42, 0.42, 0.08, 12, vary(r, PAL.wood[0], 0.1));
  const n = Math.max(6, Math.round(R * 3.1));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      c = muster(r, [C[i % C.length]]),
      w0 = 0.12,
      w1 = Math.min(0.42, ((R * TAU) / n) * 0.36),
      e = [Math.sin(a), Math.cos(a)],
      at = (u, v) => {
        const k = lerp(w0, w1, v) * (u * 2 - 1),
          q = lerp(0.4, R, v),
          y = lerp(H, 0.75, v) - Math.sin(v * Math.PI) * H * 0.13;
        return F.p(e[0] * q + e[1] * k, y, e[1] * q - e[0] * k);
      };
    cloth(g, at, 2, 9, (x, y) => c(x, y / 9), at(0.5, 0), (u, v) => Math.sin(v * Math.PI) * 0.8);
    klotz(g, F.sub(e[0] * (R + 0.05), 0, e[1] * (R + 0.05), a), 0, 0, 0, 0.09, 0.85, 0.09, vary(r, st.tc, 0.12));
    g.tube(F.p(e[0] * R, 0.75, e[1] * R), F.p(e[0] * (R + 0.05), 0.72, e[1] * (R + 0.05)), 0.02, ROPE, 3);
  }
}
// Kessel über dem Feuer
function kessel(g, f, r, saft) {
  const m = roundMap(f, 0.62, 0.56, 0.6);
  P.stone(g, m, m.L, -0.05, 0.55, [], PAL.stone[r.i(5)], r, { t: 0.2, len: 0.34, row: 0.2, seg: 0.6 });
  g.box(f, 0, 0.02, 0.54, 0.4, 0.34, 0.12, P.DARK);
  g.box(f, 0, 0.03, 0.56, 0.32, 0.08, 0.14, hex(0xff6a18), K.fire);
  for (let i = 0; i < 6; i++) g.leaf(f.p(r.r(-0.13, 0.13), 0.12 + r() * 0.14, 0.62), 0.16, [0, 1, 0], r.p([hex(0xffa028), hex(0xff6a12)]), K.fire);
  g.cyl(f, 0, 0.5, 0, 0.42, 0.56, 0.34, 12, hex(0x7a4a34), 0, false);
  g.cyl(f, 0, 0.82, 0, 0.58, 0.58, 0.04, 12, hex(0x9a6242), 0, false);
  g.cyl(f, 0, 0.74, 0, 0.5, 0.53, 0.03, 12, saft);
  bar(g, f.p(-0.1, 0.7, 0.1), f.p(0.35, 1.75, -0.25), 0.05, vary(r, PAL.wood[0], 0.1));
  g.out.smoke.push(f.p(0, 0.85, 0));
  g.out.lamps.push([...((p) => [p[0], p[2]])(f.p(0, 0, 1)), 2.6, f.y + 0.5]);
}
export function faerber(it, ctx) {
  const A = anfang(it, ctx, 37, { roofs: ['ziegel', 'schindel', 'schiefer', 'ziegel', 'stroh'], stone: 0.35 }),
    { g, R, q, st, F, w, d, y0 } = A,
    n = clamp(it.h || 2, 1, 4),
    r = R(20),
    C = STOFFE[it.fa] || STOFFE[q.p(['bunt', 'bunt', 'blau', 'rot', 'gruen'])],
    seite = w > d * 1.35 && w > 7.5,
    sg = q.p([-1, 1]),
    hw = seite ? clamp(w * 0.46, 3.6, 8.5) : Math.min(w, 12),
    hd = seite ? Math.min(d, 7) : clamp(d * 0.42, 2.8, 6),
    HF = F.sub(seite ? (-sg * (w - hw)) / 2 : 0, 0, -d / 2 + hd / 2),
    [hx, hz] = local0(F, HF),
    pl = plaetze(w, d),
    mats = st.stone ? ['stein', q.p(['fach', 'fach', 'putz'])] : [q.p(['stein', 'putz', 'fach']), 'fach'],
    fh = 2.55;
  let form = it.form || q.p(['gestell', 'boden', 'mast', 'gestell', 'boden']);
  boden(g, F, -w / 2, w / 2, -d / 2, d / 2, q.p(['stein', 'erde', 'stein']), st, R(5));
  pl.eck(hx - hw / 2, hx + hw / 2, hz - hd / 2, hz + hd / 2);
  hausplatz(it, HF, hw, hd);
  let S, tu, top;
  const B = seite ? [sg > 0 ? hx + hw / 2 : -w / 2, sg > 0 ? w / 2 : hx - hw / 2, -d / 2, d / 2] : [-w / 2, w / 2, hz + hd / 2, d / 2],
    bw = B[1] - B[0],
    bd = B[3] - B[2];
  if (form === 'mast' && Math.min(bw, bd) < 4) form = 'gestell';
  if (form === 'boden') {
    // Offener Trockenboden unter dem Dach, die Bahnen hängen an der Wand herab
    const W = haus0(g, ctx, HF, hw, hd, Math.max(1, n - 1), st, R, mats, fh),
      yb = Math.max(1, n - 1) * fh,
      Q = hw >= hd,
      ho = Q ? HF : HF.sub(0, 0, 0, Math.PI / 2),
      [a, b] = Q ? [hw, hd] : [hd, hw];
    g.box(HF, 0, yb - 0.02, 0, hw + 0.7, 0.08, hd + 0.7, st.wc);
    for (const m of rectSides(HF, hw / 2, hd / 2, yb)) for (let u = 0.2; u < m.L; u += 0.62) g.hx(m, u - 0.06, u + 0.06, -0.16, -0.02, -0.3, 0.34, vary(r, st.tc, 0.12));
    const RF = halle(g, ho, { L: a + 0.5, D: b + 0.5, H: 2.35, y: yb + 0.06, st, R, p: clamp(q.r(0.95, 1.4) * (7 / Math.max(7, b)), 0.75, 1.4), hip: q.p([0, 0.5, 1]), ov: 0.55, seed: it.seed, feld: 2.1, sag: q.r(0, 0.12) }),
      SS = rectSides(HF, hw / 2 + 0.25, hd / 2 + 0.25, yb + 0.06);
    ({ S, tu } = W);
    SS.forEach((m, s) => {
      railing(g, m, 0.1, m.L - 0.1, 0, 0, st, q.i(3));
      if (ctx.hit(...m.at(m.L / 2, -1, 0.6))) return;
      g.tube(m.at(0, 1.98, 0.16), m.at(m.L, 1.98, 0.16), 0.045, vary(r, st.tc, 0.1), 5);
      // lange Bahnen außen über das Geländer
      const k = Math.max(1, Math.floor((m.L - 0.4) / 0.92));
      for (let i = 0; i < k; i++) {
        const u = ((i + 0.5) / k) * (m.L - 0.3) + 0.15,
          x = Math.abs(u - 0.25 - tu) < 1 && s === 0;
        if (r.is(s === 2 ? 0.45 : 0.16)) continue;
        const l = x ? r.r(1.3, 2.1) : r.r(1.6, 1.98 + Math.min(yb - 0.6, 3.4));
        bahn(g, m.at(u - 0.36, 2.0, 0.24), m.at(u + 0.36, 2.0, 0.24), l, muster(r, C), r, { bausch: 0.07 });
      }
    });
    top = RF.ridge;
  } else {
    const W = werkhaus(g, ctx, HF, hw, hd, n, st, R, { mats, giebel: hw < 5.2 && q.is(0.6), fh });
    ({ S, tu } = W);
    top = W.top;
    if (hw > 5 && q.is(0.5)) dormer(g, HF, W.RF, (tu > hw / 2 ? -1 : 1) * hw * 0.2, 1, hd / 2, st, R(12), ctx);
    // Stangen an der Wand
    if (n > 1)
      for (const s of [0, seite ? (sg > 0 ? 1 : 3) : 1]) {
        const m = S[s];
        for (let u = 0.9; u < m.L - 0.5; u += 1.7) {
          if (ctx.hit(...m.at(u, 3, 1)) || r.is(0.35)) continue;
          const v = 2 * fh - 0.42;
          g.tube(m.at(u, v, 0), m.at(u, v + 0.1, 1.25), 0.04, vary(r, st.tc, 0.1), 5);
          bahn(g, m.at(u, v + 0.03, W.jet + 0.3), m.at(u, v + 0.12, 1.2), r.r(1.7, v - 2.0 > 1.7 ? v - 1.9 : 1.9), muster(r, C), r);
        }
      }
  }
  kamin(g, S, hw, st, { ridge: top }, R, 2, 0.32);
  const dx = local0(F, g0(S[0], tu, 1));
  pl.eck(dx[0] - 0.65, dx[0] + 0.65, dx[1] - 1.1, dx[1] + 1.1);
  // Bottiche an der Hauswand entlang
  const v = R(21),
    vm = seite ? S[sg > 0 ? 1 : 3] : S[0],
    platz = seite ? bw : bd;
  if (platz > 1.4)
    for (let u = 0.75; u < vm.L - 0.6; ) {
      const R0 = v.r(0.46, 0.66),
        f = g0(vm, u + R0 - 0.5, R0 + 0.3, 0.04),
        [x, z] = local0(F, f);
      if (pl.frei(x, z, R0 + 0.05)) {
        pl.kreis(x, z, R0 + 0.12);
        const c = v.p(C);
        v.is(0.28) ? kessel(g, f, v, c) : bottich(g, f, R0, v.r(0.62, 0.86), v, mixc(c, [0, 0, 0], 0.18));
        if (v.is(0.55)) {
          // Rührstab oder Tuch über dem Rand
          if (v.is(0.5)) bar(g, f.p(0.1, 0.45, 0), f.p(0.5, 1.75, 0.2), 0.05, vary(v, PAL.wood[0], 0.1));
          else bahn(g, f.p(-0.25, 0.92, R0 + 0.06), f.p(0.25, 0.92, R0 + 0.06), 0.7, c, v, { frei: 0.3, nu: 2 });
        }
      }
      u += R0 * 2 + v.r(0.1, 0.5);
    }
  // Gestelle oder Mast im Hof
  if (form === 'mast') {
    const mr = clamp(Math.min(bw, bd) / 2 - 0.35, 1.6, 4.4),
      mx = seite ? (B[0] + B[1]) / 2 + sg * 0.1 : 0,
      mz = B[3] - mr - 0.2;
    if (pl.frei(mx, mz, mr * 0.7)) {
      tuchmast(g, F.sub(mx, 0.03, mz), mr, clamp(mr * 1.5, 3.6, 6), R(22), st, C);
      pl.kreis(mx, mz, mr + 0.15);
    }
  } else {
    const H = clamp(2.9 + n * 0.35, 3.1, 4.4),
      x0 = B[0] + 0.25 + (seite && sg > 0 ? 1.5 : 0),
      x1 = B[1] - 0.25 - (seite && sg < 0 ? 1.5 : 0),
      z0 = B[2] + (seite ? 0.8 : 1.75),
      z1 = B[3] - 0.8,
      quer = x1 - x0 >= (z1 - z0) * 0.8 && z1 >= z0 - 0.2,
      t = R(22);
    if (quer) {
      const zl = Math.max(1, Math.min(4, 1 + Math.floor((z1 - z0) / 2.3)));
      for (let k = 0; k < zl; k++) {
        const z = zl > 1 ? lerp(z0, z1, k / (zl - 1)) : z1,
          // Lücke vor der Tür
          l = x1 - x0,
          L = l > 4.6 ? l * t.r(0.6, 0.72) : l * 0.9,
          s = dx[0] > (x0 + x1) / 2 ? -1 : 1,
          x = (x0 + x1) / 2 + (s * (l - L)) / 2;
        gestell(g, F.sub(x, 0.03, z), L, H - (k % 2) * 0.3, t, st, C, { reihen: 1 });
        pl.eck(x - L / 2 - 0.2, x + L / 2 + 0.2, z - 0.6, z + 0.6);
      }
    } else if (z1 - z0 > 1.4) {
      const l = z1 - z0 + 0.6,
        k = Math.max(1, Math.min(3, Math.floor((x1 - x0) / 2.2)));
      for (let i = 0; i < k; i++) {
        const x = k > 1 ? lerp(x0 + 0.6, x1 - 0.6, i / (k - 1)) : (sg > 0 ? x1 - 0.6 : x0 + 0.6);
        if (Math.abs(x - dx[0]) < 0.9 && !seite) continue;
        gestell(g, F.sub(x, 0.03, (z0 + z1) / 2, Math.PI / 2), l, H - (i % 2) * 0.3, t, st, C);
        pl.eck(x - 0.6, x + 0.6, (z0 + z1) / 2 - l / 2, (z0 + z1) / 2 + l / 2);
      }
    }
  }
  // Farben in Körben, Tuchballen, Handwagen
  const l = [
    [0.55, (f) => { for (let i = 0; i < 3; i++) { const e = f.sub((i - 1) * 0.36, 0, (i % 2) * 0.32), c = r.p(C); g.cyl(e, 0, 0, 0, 0.15, 0.2, 0.26, 8, vary(r, hex(0xb08a54), 0.12), 0, false); g.sphere(e.p(0, 0.25, 0), 0.18, 0.12, 0.18, c, 0, 8, 4); } }],
    [0.62, (f) => ballen(g, f, r, C)],
    [0.55, (f) => bottich(g, f, 0.48, 0.55, r, mixc(r.p(C), [0, 0, 0], 0.18))],
    kram.fass(g),
    [0.62, (f) => ballen(g, f, r, C)],
    kram.sack(g),
    kram.kiste(g),
    kram.topf(g),
  ];
  streu(g, F, pl, r, l, clamp(Math.round((bw * bd) / 6), 1, 10), B);
  if (q.is(0.35) && bw > 3) zaunrund(g, F, w, d, seite ? d : d - hd, q.p([1, 2, 4]), st, r);
  g.out.top = y0 + top + 0.5;
  return g;
}
// Mauern ohne Dach: Untergeschosse für einen offenen Boden
function haus0(g, ctx, HF, w, d, n, st, R, mats, fh) {
  const q = R(30),
    tu = w / 2 + q.p([-1, 1]) * Math.min(w * 0.24, 1.8),
    S = rectSides(HF, w / 2, d / 2, 0);
  for (let k = 0; k < n; k++)
    rectSides(HF, w / 2, d / 2, k * fh).forEach((m, s) => {
      const mt = mats[Math.min(k, 1)],
        t = R(31, k, s),
        nb = Math.max(1, Math.round(m.L / 1.7)),
        bw = m.L / nb,
        dr = !k && s === 0 ? { u: tu, w: 1.15, h: 2 } : null,
        bays = [...Array(nb)].map((_, b) => {
          const u = (b + 0.5) * bw;
          return { w: bw, u, blank: !t.is(0.62) || (dr && Math.abs(tu - u) < 1.15) || ctx.hit(...m.at(u, 1.3, 0.7)), sill: 0.92 };
        });
      if (mt === 'stein') P.stone(g, m, m.L, 0, fh, [], st.sc, t);
      else {
        P.plaster(g, m, m.L, 0, fh, [], st.pc, t);
        if (!k) P.stone(g, { ...m, at: (u, v, x) => m.at(u, v, x + 0.03) }, m.L, 0, 0.45, [], st.sc, t, { row: 0.25 });
      }
      if (mt === 'fach') P.timber(g, m, m.L, fh, bays, st.tc, t, st.bs, dr);
      for (const b of bays) if (!b.blank) P.win(g, m, b.u, 1, 0.74, 1, t, { frame: mt === 'stein' ? st.lt : st.tc, sh: mt === 'stein' ? 0.075 : 0, kind: mt === 'stein' && t.is(0.5) ? 'arch' : 'rect', paint: st.shut && mt !== 'stein' ? st.pt : null });
    });
  P.door(g, S[0], tu, q, { paint: st.pt, frame: st.tc, arch: mats[0] === 'stein', stoneC: st.lt, h: 1.98 });
  P.lantern(g, S[0], clamp(tu + (tu > w / 2 ? -0.95 : 0.95), 0.3, w - 0.3), 1.55, q);
  return { S, tu };
}
function ballen(g, f, r, C) {
  for (const x of [-0.42, 0.42]) klotz(g, f, x, 0, 0, 0.1, 0.1, 0.95, vary(r, PAL.wood[1], 0.12));
  for (const [z, y] of [[-0.3, 0.26], [0, 0.26], [0.3, 0.26], [-0.15, 0.52], [0.15, 0.52]]) {
    const c = vary(r, r.p(C), 0.08),
      a = f.p(-0.52, y, z),
      b = f.p(0.52, y, z);
    g.tube(a, b, 0.15, c, 9);
    for (const s of [-1, 1]) {
      const m = { at: (u, v, o) => f.p(s * (0.525 + o), y + v, z + u) };
      g.arc(m, 0, 0, 0.02, 0.135, 0, TAU, 7, -0.01, 0.004, mixc(c, [1, 1, 1], 0.25));
    }
  }
}
// ---------- Gerberei ----------
const LOHE = [hex(0x5a3a22), hex(0x6b4a2a), hex(0x4a2f20), hex(0x8a7a5a), hex(0x3f3a2c)];
// Grube im Boden mit Bohlenrand, rund oder eckig
function grube(g, f, a, b, r, st, rund) {
  const c = r.p(LOHE);
  if (rund) {
    bottich(g, f, a, 0.3, r, c, PAL.wood[r.i(3)], { voll: 0.55 });
    return;
  }
  for (const s of [-1, 1]) {
    klotz(g, f, 0, -0.02, s * b, 2 * a + 0.24, 0.24, 0.16, vary(r, st.tc, 0.12));
    klotz(g, f, s * a, -0.02, 0, 0.16, 0.22, 2 * b, vary(r, st.tc, 0.12));
  }
  g.box(f, 0, 0.02, 0, 2 * a, 0.08, 2 * b, c);
  // Häute im Sud, manche Gruben halb mit Brettern bedeckt
  for (let i = 0; i < 2; i++) {
    const x = r.r(-0.5, 0.5) * a,
      z = r.r(-0.4, 0.4) * b,
      l = r.r(0.25, 0.4);
    g.quad(f.p(x - l, 0.112, z - l * 0.6), f.p(x + l * 0.8, 0.112, z - l * 0.8), f.p(x + l, 0.112, z + l * 0.7), f.p(x - l * 0.7, 0.112, z + l * 0.6), vary(r, r.p(FELL), 0.1), 0, null, 0.3, [0, 1, 0]);
  }
  if (r.is(0.35)) for (let i = 0; i < 3; i++) klotz(g, f, -a + 0.18 + i * 0.3, 0.22, 0, 0.27, 0.05, 2 * b + r.r(0.1, 0.4), vary(r, st.wc, 0.14));
}
// Schabebaum mit Fell
function schabebaum(g, f, r) {
  const n = 5,
    c = r.p(FELL);
  for (let i = 0; i < n; i++) {
    const a = ((i - (n - 1) / 2) / n) * 2.2;
    bar(g, f.p(Math.sin(a) * 0.24, 0.12 + Math.cos(a) * 0.12, 0.75), f.p(Math.sin(a) * 0.24, 0.85 + Math.cos(a) * 0.14, -0.55), 0.13, vary(r, PAL.wood[1], 0.12), 0.05);
  }
  for (const s of [-1, 1]) bar(g, f.p(s * 0.3, 0, -0.6), f.p(s * 0.12, 0.85, -0.45), 0.09, vary(r, PAL.timber[1], 0.1));
  const at = (u, v) => ((a) => f.p(Math.sin(a) * 0.29, lerp(0.92, 0.3, v) + Math.cos(a) * 0.16, lerp(-0.6, 0.55, v)))((u - 0.5) * 2.7);
  fell(g, at, r, { c });
  bar(g, f.p(-0.35, 0.86, 0.05), f.p(0.35, 0.86, 0.05), 0.045, IRON, 0.03, 0);
}
// Galerie vor der Wand mit Geländer, Dach und Häuten
function galerie(g, ctx, m, u0, u1, v, tief, st, r, { dach = true, fh = 2.35 } = {}) {
  const L = u1 - u0,
    n = Math.max(1, Math.round(L / 1.9)),
    c = () => vary(r, st.tc, 0.12);
  for (let i = 0; i <= n; i++) {
    const u = lerp(u0 + 0.08, u1 - 0.08, i / n);
    g.mk = M.wood;
    g.hx(m, u - 0.08, u + 0.08, v - 0.2, v - 0.02, -0.1, tief + 0.08, c());
    g.hx(m, u - 0.07, u + 0.07, v, v + fh - 0.35, tief - 0.13, tief + 0.01, c());
    g.mk = M.box;
    bar(g, m.at(u, v - 0.95, 0.04), m.at(u, v - 0.16, tief * 0.8), 0.12, c());
    for (const s of [-1, 1]) if ((s > 0 && i < n) || (s < 0 && i)) bar(g, m.at(u, v + fh - 0.85, tief - 0.06), m.at(u + s * 0.42, v + fh - 0.42, tief - 0.06), 0.09, c());
  }
  g.mk = M.wood;
  const k = Math.max(2, Math.round(tief / 0.28));
  for (let i = 0; i < k; i++) g.hx(m, u0, u1, v - 0.02, v + 0.04, (tief * i) / k + 0.005, (tief * (i + 1)) / k - 0.005, vary(r, st.wc, 0.14));
  g.hx(m, u0 - 0.05, u1 + 0.05, v + fh - 0.42, v + fh - 0.26, tief - 0.15, tief + 0.03, c());
  g.mk = M.box;
  railing(g, m, u0, u1, v + 0.03, tief + 0.02, st, r.i(3));
  if (dach) lean(g, m, u0 - 0.25, u1 + 0.25, v + fh + 0.12, v + fh - 0.3, tief + 0.38, st, r);
  // Häute an der Stange
  g.tube(m.at(u0, v + fh - 0.52, tief + 0.12), m.at(u1, v + fh - 0.52, tief + 0.12), 0.035, c(), 5);
  for (let u = u0 + 0.5; u < u1 - 0.35; u += r.r(0.85, 1.15)) {
    if (r.is(0.12)) continue;
    const w = r.r(0.72, 0.92),
      l = r.r(1.15, 1.7),
      a = m.at(u, v + fh - 0.52, tief + 0.14);
    fell(g, (x, y) => m.at(u + (x - 0.5) * w, v + fh - 0.5 - y * l, tief + 0.15 + Math.sin(x * 4 + u) * 0.03), r, { anker: a, frei: 0.55 });
  }
}
export function gerber(it, ctx) {
  const A = anfang(it, ctx, 39, { roofs: ['ziegel', 'ziegel', 'schindel', 'schiefer'], stone: 0.4 }),
    { g, R, q, st, F, w, d, y0 } = A,
    n = clamp(it.h || 2, 1, 4),
    r = R(20),
    fh = 2.55,
    seite = w > d * 1.5 && w > 8,
    sg = q.p([-1, 1]),
    hw = seite ? clamp(w * 0.55, 4, 11) : Math.min(w, 13),
    hd = seite ? Math.min(d, 7.5) : clamp(d * 0.52, 3, 7.5),
    HF = F.sub(seite ? (-sg * (w - hw)) / 2 : 0, 0, -d / 2 + hd / 2),
    [hx, hz] = local0(F, HF),
    pl = plaetze(w, d),
    mats = st.stone ? ['stein', q.p(['fach', 'holz'])] : [q.p(['stein', 'putz', 'fach']), 'fach'];
  let form = it.form || q.p(['laube', 'boden', 'winkel', 'laube', 'boden']);
  if (form === 'winkel' && (seite || w < 7 || d < 6.5)) form = 'laube';
  boden(g, F, -w / 2, w / 2, -d / 2, d / 2, q.p(['stein', 'erde', 'stein']), st, R(5));
  pl.eck(hx - hw / 2, hx + hw / 2, hz - hd / 2, hz + hd / 2);
  hausplatz(it, HF, hw, hd);
  let S, tu, top;
  const gt = clamp(hd * 0.2, 0.85, 1.15);
  if (form === 'boden') {
    // Offene Trockenböden: ein oder zwei luftige Geschosse unter dem Dach
    const k = Math.max(1, n - 1),
      W = haus0(g, ctx, HF, hw, hd, k, st, R, mats, fh),
      yb = k * fh,
      Q = hw >= hd,
      ho = Q ? HF : HF.sub(0, 0, 0, Math.PI / 2),
      [a, b] = Q ? [hw, hd] : [hd, hw];
    ({ S, tu } = W);
    g.box(HF, 0, yb - 0.02, 0, hw + 0.8, 0.08, hd + 0.8, st.wc);
    for (const m of rectSides(HF, hw / 2, hd / 2, yb)) for (let u = 0.2; u < m.L; u += 0.62) g.hx(m, u - 0.06, u + 0.06, -0.16, -0.02, -0.3, 0.38, vary(r, st.tc, 0.12));
    const RF = halle(g, ho, { L: a + 0.6, D: b + 0.6, H: 2.2, y: yb + 0.06, st, R, p: clamp(q.r(1, 1.45) * (7 / Math.max(7, b)), 0.8, 1.45), hip: q.p([0, 0.5, 0.5, 1]), ov: 0.6, seed: it.seed, feld: 1.9, sag: q.r(0, 0.1) });
    rectSides(HF, hw / 2 + 0.3, hd / 2 + 0.3, yb + 0.06).forEach((m, s) => {
      const e = q.i(2);
      if (e) {
        // Lattenrost: Luft kommt durch, Regen nicht
        for (let v = 0.12; v < 0.95; v += 0.17) g.hx(m, 0.05, m.L - 0.05, v, v + 0.1, -0.05, -0.01, vary(r, st.wc, 0.14));
      } else railing(g, m, 0.1, m.L - 0.1, 0, 0, st, q.i(3));
      if (ctx.hit(...m.at(m.L / 2, 0.5, 0.6))) return;
      g.tube(m.at(0.1, 1.86, -0.2), m.at(m.L - 0.1, 1.86, -0.2), 0.035, vary(r, st.tc, 0.1), 5);
      for (let u = 0.6; u < m.L - 0.5; u += r.r(0.8, 1.2)) {
        if (r.is(0.14)) continue;
        const l = r.r(1.1, 1.55),
          W2 = r.r(0.68, 0.88),
          z = e ? -0.2 : r.p([-0.2, 0.12]),
          an = m.at(u, 1.86, z);
        fell(g, (x, y) => m.at(u + (x - 0.5) * W2, 1.86 - y * l, z + Math.sin(x * 4 + u) * 0.03), r, { anker: an, frei: 0.5 });
      }
    });
    if (a > 5) {
      const N = Math.max(1, Math.round(a / 4));
      for (const s of [1, -1]) for (let i = 0; i < N; i++) if (q.is(0.75)) dormer(g, ho, RF, ((i + 0.5) / N - 0.5) * a * 0.8, s, b / 2 + 0.3, st, R(13, i, s + 1), ctx);
    }
    top = RF.ridge;
  } else {
    const nn = Math.max(n, 2),
      wh = form === 'winkel' ? w : hw,
      W = werkhaus(g, ctx, HF, wh, hd, nn, st, R, { mats: [mats[0], mats[1]], fh, porch: 0, hip: q.p([0, 0.5]), dens: 0.55, roofo: {} });
    ({ S, tu } = W);
    top = W.top;
    const j = W.jet,
      gv = (nn - 1) * fh,
      mm = (m) => ({ ...m, at: (u, v, o) => m.at(u, v, o + j) });
    // Laubengang ganz oben
    galerie(g, ctx, mm(S[0]), 0.05, S[0].L - 0.05, gv, gt, st, R(22), { fh: fh - 0.05 });
    if (form === 'winkel') {
      // Seitenflügel mit eigenem Gang zum Hof
      const fw = clamp(w * 0.34, 2.4, 4),
        fl = d - hd,
        f2 = F.sub((sg * (w - fw)) / 2, 0, -d / 2 + hd + fl / 2, Math.PI / 2),
        n2 = Math.max(1, nn - 1);
      const w2 = wing(g, f2, { L: fl, D: fw, n: n2, fh, st, R: (...a) => R(16, ...a), ctx, mats: [q.p(['stein', 'fach', 'holz']), 'fach'], walls: [1, 0, 1, 1], ext: [0, 0].map((_, i) => (i === 0 ? hd * 0.35 : 0)), roof: { p: 1.05 }, avoid: n2 > 1 ? [{ s: sg > 0 ? 2 : 0, u: fl / 2, w: fl, k: 1 }] : [] });
      if (n2 > 1) galerie(g, ctx, w2.S[sg > 0 ? 2 : 0], 0.1, fl - (gt + 0.55), fh, 0.85, st, R(23), { fh: fh - 0.05 });
      pl.eck((sg * w) / 2, sg * (w / 2 - fw), -d / 2, d / 2);
    } else if (q.is(0.5) && !seite) galerie(g, ctx, mm(S[2]), 0.05, S[2].L - 0.05, gv, gt * 0.9, st, R(23), { fh: fh - 0.05 });
    if (hw > 5.5) dormer(g, HF, W.RF, (tu > hw / 2 ? -1 : 1) * hw * 0.22, 1, hd / 2, st, R(12), ctx);
  }
  kamin(g, S, hw, st, { ridge: top }, R, 2, 0.3);
  const dx = local0(F, g0(S[0], tu, 1));
  pl.eck(dx[0] - 0.6, dx[0] + 0.6, dx[1] - 1.1, dx[1] + 1.1);
  const B = seite ? [sg > 0 ? hx + hw / 2 + 0.1 : -w / 2 + 0.1, sg > 0 ? w / 2 - 0.1 : hx - hw / 2 - 0.1, -d / 2 + 0.1, d / 2 - 0.1] : [-w / 2 + 0.1, w / 2 - 0.1, hz + hd / 2 + 0.1, d / 2 - 0.1],
    bw = B[1] - B[0],
    bd = B[3] - B[2];
  // Gruben in Reihen
  const t = R(24),
    rund = t.is(0.35),
    ga = clamp(Math.min(bw, bd) * 0.2, 0.42, 0.72),
    gb = rund ? ga : ga * t.r(0.8, 1.25),
    zx = Math.max(1, Math.floor((bw * (form === 'winkel' ? 0.62 : 0.62)) / (2 * ga + 0.42))),
    zz = Math.max(1, Math.min(4, Math.floor((bd * 0.55) / (2 * gb + 0.42)))),
    e = dx[0] > 0 ? -1 : 1;
  for (let i = 0; i < Math.min(zx, 5); i++)
    for (let k = 0; k < zz; k++) {
      const x = e > 0 ? B[1] - ga - 0.25 - i * (2 * ga + 0.42) : B[0] + ga + 0.25 + i * (2 * ga + 0.42),
        z = B[3] - gb - 0.3 - k * (2 * gb + 0.42);
      if (!pl.frei(x, z, ga + 0.08, gb + 0.08) || z - gb < B[2] + 0.3) continue;
      pl.eck(x - ga - 0.16, x + ga + 0.16, z - gb - 0.16, z + gb + 0.16);
      grube(g, F.sub(x, 0.03, z), ga, gb, t, st, rund);
    }
  const l = [
    [0.78, (f) => fellrahmen(g, f, 1.3, 1.7, r)],
    [0.8, (f) => schabebaum(g, f, r)],
    [0.7, (f) => haufen(g, f, 0.65, 0.5, hex(0x7a4e2e), r, 40, 0.15)],
    [0.78, (f) => fellrahmen(g, f, 1.25, 1.6, r)],
    [0.6, (f) => { for (let i = 0; i < 6; i++) fell(g, (u, v) => f.p((u - 0.5) * 0.85, 0.12 + i * 0.07 + Math.sin(u * 5 + i) * 0.03, (v - 0.5) * 1.05), r); for (const x of [-0.35, 0.35]) klotz(g, f, x, 0, 0, 0.1, 0.1, 1, PAL.wood[1]); }],
    [0.5, (f) => bottich(g, f, 0.44, 0.6, r, r.p(LOHE))],
    kram.fass(g),
    [0.6, (f) => rindenbuendel(g, f, r)],
    kram.kiste(g),
  ];
  streu(g, F, pl, r, l, clamp(Math.round((bw * bd) / 3.6), 2, 14), B);
  if (q.is(0.4) && bw > 3) zaunrund(g, F, w, d, seite ? d : d - hd, q.p([2, 4, 3]), st, r);
  g.out.top = y0 + top + 0.5;
  return g;
}
// gebündelte Eichenrinde
function rindenbuendel(g, f, r) {
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.11,
      y = i % 2 ? 0.1 : 0.22;
    bar(g, f.p(x, y, -0.5), f.p(x + r.r(-0.04, 0.04), y + 0.03, 0.5), 0.13, vary(r, RINDE[i % 4], 0.15), 0.035);
  }
  for (const z of [-0.25, 0.25]) klotz(g, f, 0, 0.27, z, 1.05, 0.03, 0.04, ROPE);
}
