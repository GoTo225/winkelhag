// Forsthaus: Blockhaus mit Geweihen, Hochsitz, Holzstapel, Hund in seiner Hütte und Futterkrippe
import { railing, zelt, steps, lean } from './build2.js';
import { stammlager, leiter } from './werk-teile.js';
import { raufe, hackklotz } from './hof-teile.js';
import { grund, waende, dach, geweih, hund, hundehuette, holzstoss, kessel, kleinkram, laternenpfahl, PAL, IRON, GOLD, DARK, LEAF, OBEN, WEISS, RINDE, STIRN, Frame, wallMap, rectSides, boxMap, K, M, P, mini, WL, hex, vary, rng, lerp, clamp, TAU, mixc, hyp, bar, klotz } from './weite-teile.js';
export const FORST = [['laube', 'Mit Veranda'], ['turm', 'Mit Ausguck'], ['winkel', 'Winkel'], ['stein', 'Auf Steinsockel']];
// Hochsitz: Leiter, Kanzel mit Dach, steht auf vier schrägen Stangen
function hochsitz(g, ctx, A, f, r, st, H = 3.3) {
  const b = 1.0,
    c = () => vary(r, r.p(RINDE), 0.12),
    s = 0.62;
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const p = f.p(i * b, 0, j * b);
      g.tube([p[0], ctx.h(p[0], p[2]) - 0.25, p[2]], f.p(i * s, H + (j < 0 ? 1.95 : 1.7), j * s), 0.075, c(), 6);
    }
  for (const [y, k] of [[H * 0.42, lerp(b, s, 0.28)], [H - 0.08, lerp(b, s, 0.66)]]) for (let i = 0; i < 4; i++) {
    const e = [[-1, 1], [1, 1], [1, -1], [-1, -1]],
      [a, d] = [e[i], e[(i + 1) % 4]];
    g.tube(f.p(a[0] * k, y, a[1] * k), f.p(d[0] * k, y, d[1] * k), 0.055, c(), 5);
    if (!g.out.lo && y < H * 0.6) g.tube(f.p(a[0] * b * 0.97, 0.15, a[1] * b * 0.97), f.p(d[0] * k, y, d[1] * k), 0.045, c(), 5);
  }
  const m = rectSides(f, 0.74, 0.74, H);
  klotz(g, f, 0, H - 0.04, 0, 1.6, 0.08, 1.6, vary(r, PAL.wood[1], 0.1));
  m.forEach((e, i) => {
    if (i === 2) return;
    g.hx(e, 0, 1.48, 0.02, 0.82, -0.05, 0, DARK);
    for (let k = 0; k < 5; k++) g.hx(e, 0.01, 1.47, 0.04 + k * 0.16, 0.18 + k * 0.16, -0.02, 0.03 + r() * 0.02, vary(r, PAL.wood[r.i(4)], 0.14));
  });
  klotz(g, f, 0, H + 0.4, -0.35, 1.2, 0.06, 0.32, vary(r, PAL.wood[0], 0.1));
  // Dach schräg nach hinten, mit Rinde
  for (let k = 0; k < 6; k++) {
    const x = -0.95 + (k + 0.5) * 0.317;
    g.hex8([[x - 0.15, 1.66, 1.02], [x + 0.15, 1.66, 1.02], [x + 0.15, 1.98, -1.0], [x - 0.15, 1.98, -1.0], [x - 0.15, 1.73, 1.04], [x + 0.15, 1.73, 1.04], [x + 0.15, 2.05, -1.02], [x - 0.15, 2.05, -1.02]].map((p) => f.p(p[0], H + p[1], p[2])), vary(r, PAL.schindel[k % 5], 0.12));
  }
  const p = f.p(0, 0, -b - 0.85);
  leiter(g, [p[0], ctx.h(p[0], p[2]) - 0.05, p[2]], f.p(0, H + 0.1, -0.74), r, 0.46);
  if (!g.out.lo) P.lantern(g, m[0], 0.2, 0.75, r);
  g.out.obst.push([f.x, f.z, 1.2]);
  return f.y + H + 2.1;
}
// Langer Baumstamm auf Böcken, angesägt
function stammbock(g, f, r, L = 2.4) {
  const c = vary(r, r.p(RINDE), 0.1);
  g.tube(f.p(-L / 2, 0.72, 0), f.p(L / 2, 0.72, 0), 0.17, c, 9);
  for (const e of [-1, 1]) {
    g.cyl({ p: (x, y, z) => f.p((e * L) / 2 + e * y, 0.72 + x, z) }, 0, 0, 0, 0.165, 0.165, 0.012, 9, STIRN);
    for (const z of [-1, 1]) bar(g, f.p(e * L * 0.3, 0, z * 0.36), f.p(e * L * 0.3, 0.95, -z * 0.24), 0.08, vary(r, PAL.wood[1], 0.12));
  }
  g.hx(boxMap(f), -0.45, 0.45, 0.8, 0.95, 0.02, 0.03, hex(0xb4bcc2));
  for (const e of [-0.48, 0.48]) g.tube(f.p(e, 0.82, 0.02), f.p(e, 1.12, 0.02), 0.025, PAL.wood[0], 5);
}
export function forsthaus(it, ctx) {
  const A = grund(it, ctx, 746, ['schindel', 'schindel', 'stroh', 'schiefer']),
    { g, R, st, w, d, lo, pl } = A,
    q = R(1),
    r = R(20),
    n = clamp(it.h || 1, 1, 3),
    kl = Math.min(w, d),
    sg = q.p([-1, 1]);
  st.blk = R(5).p([hex(0x7d5838), hex(0x6a4a30), hex(0x8f6d48), hex(0x5c4634), hex(0x7a6650)]);
  let form = it.form || R(3).p(['laube', 'turm', 'winkel', 'stein', 'laube']);
  if (form === 'winkel' && (w < 6.6 || d < 6.2)) form = 'laube';
  if (form === 'turm' && w < 5.4) form = 'laube';
  const eng = kl < 6,
    a = clamp(w * (eng ? 0.66 : 0.56), 3.1, form === 'winkel' ? 6 : 7.4),
    b = clamp(d * (eng ? 0.6 : 0.52), 2.9, form === 'winkel' ? 5.4 : 6.2),
    x = -sg * (w / 2 - a / 2 - 0.45),
    z = -d / 2 + b / 2 + 0.5,
    hs = 2.25,
    f = A.haus(x, z, a, b, { ueber: 0.2 }),
    S0 = rectSides(f, a / 2, b / 2, 0),
    holz = { mat: 'block', laden: st.pt, box: 0.5, hit: ctx.hit, sill: 0.85, gr: [0.64, 0.76] },
    dachO = { mat: 'holz', pc: st.blk, p: 1.02, ov: 0.6, ox: 0.6, sag: 0.06 },
    tu = a / 2,
    tuer = (m, u) => {
      A.tuer({ ...m, at: (p, v, o) => m.at(p, v, o > 0 ? o + 0.05 : o) }, u, r, { w: 1.05, h: 1.95, arch: false });
      if (!lo) P.lantern(g, { ...m, at: (p, v, o) => m.at(p, v, o + 0.08) }, u + 0.85, 1.5, r);
    },
    op = (u) => [{ u, v: -0.1, w: 1.15, h: 2.05 }],
    giebelschmuck = (m, L, y, s) => {
      if (lo) return;
      geweih(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.1) }, L / 2, y, s, r);
      // Hirschgeweih oben auf dem First
    };
  let y1;
  pl.eck(x - a / 2 - 0.45, x + a / 2 + 0.45, z - b / 2 - 0.45, z + b / 2 + (form === 'laube' ? 1.75 : 1));
  A.platz(f, a, b);
  const gf = f.sub(0, 0, 0, Math.PI / 2);
  if (form === 'stein') {
    // Unten Bruchstein, oben ein auskragendes Blockgeschoss mit Außentreppe
    const S = waende(g, f, a, b, hs, st, R, { mat: 'stein', fen: 0.7, frei: [[[tu, 1.4]], [], [], []], laden: st.pt, hit: ctx.hit });
    A.tuer(S[0], tu, r, { w: 1.1, h: 1.95 });
    if (!lo) P.lantern(g, S[0], tu + 0.9, 1.5, r);
    let y = hs;
    const ue = 0.32;
    for (let k = 0; k < Math.max(1, n - 1); k++) {
      const e = f.sub(0, y + 0.1, 0);
      if (!k) {
        klotz(g, f, 0, y - 0.04, 0, a + ue * 2 + 0.1, 0.15, b + ue * 2 + 0.1, vary(r, st.tc, 0.1));
        for (const m of rectSides(f, a / 2, b / 2, y)) for (let u = 0.25; u < m.L; u += 0.75) g.hx(m, u - 0.08, u + 0.08, -0.24, -0.05, -0.2, ue + 0.05, vary(r, st.tc, 0.12));
      }
      waende(g, e, a + ue * 2, b + ue * 2, 2.1, st, R, { ...holz, nr: k + 1, fen: 0.85 });
      y += 2.1 + (k ? 0 : 0.1);
    }
    const RF = dach(g, gf, b + ue * 2, a + ue * 2, y, st, R, dachO);
    y1 = f.y + RF.ridge;
    giebelschmuck(rectSides(f, a / 2 + ue, b / 2 + ue, 0)[0], a + ue * 2, y + 0.75, 1.15);
    P.chimney(g, f, -a * 0.22, RF.at(0, -a * 0.22) - 0.3, -b * 0.15, 1.2, r, st.sc);
    g.out.smoke.push(f.p(-a * 0.22, RF.at(0, -a * 0.22) + 1.25, -b * 0.15));
  } else if (form === 'winkel') {
    // Zwei Flügel, im Winkel eine Feuerstelle
    const b2 = clamp(w - a - 1.2, 2.3, 3.4) + 0.4,
      H = hs + (n - 1) * 0.5,
      z2 = -d / 2 + b2 / 2 + 0.55,
      l2 = clamp(w - 1, a + 1.6, 11),
      x2 = x + sg * (l2 - a) * 0.5,
      e = A.haus(x2, z - (b - b2) / 2, l2, b2, { ueber: 0.2 });
    e.y = f.y = Math.max(e.y, f.y);
    waende(g, f, a, b, H, st, R, { ...holz, frei: [[[tu, 1.4]], [], [], []], ops: [op(tu), [], [], []] });
    waende(g, e, l2, b2, H - 0.02, st, R, { ...holz, nr: 1, nur: [1, sg > 0 ? 1 : 0, 1, sg > 0 ? 0 : 1] });
    tuer(S0[0], tu);
    const RF = dach(g, gf, b, a, H, st, R, dachO);
    dach(g, e, l2, b2, H - 0.02, st, R, { ...dachO, nr: 2, p: 0.98 });
    pl.eck(x2 - l2 / 2 - 0.4, x2 + l2 / 2 + 0.4, z2 - b2 / 2 - 0.4, z2 + b2 / 2 + 0.5);
    y1 = f.y + RF.ridge;
    giebelschmuck(S0[0], a, H + 0.7, 1.15);
    if (!lo) {
      const p = x2 + sg * (l2 / 2 - 0.05);
      void p;
      P.wallStack(g, rectSides(e, l2 / 2, b2 / 2, 0)[sg > 0 ? 1 : 3], b2 / 2, -e.fall - 0.3, H * 0.8, RF.ridge + 0.7, r, st.sc);
      const c = e.p(sg * (l2 / 2 + 0.3), RF.ridge + 0.9, 0);
      g.out.smoke.push(c);
      for (const t of [0.35, 0.7]) geweih(g, ((m) => ({ ...m, at: (u, v, o) => m.at(u, v, o + 0.1) }))(rectSides(e, l2 / 2, b2 / 2, 0)[0]), sg > 0 ? l2 - (l2 - a) * t : (l2 - a) * t, H - 0.55, 0.6, r, false);
    }
  } else {
    const turm = form === 'turm',
      H = hs + (n - 1) * 1.05;
    waende(g, f, a, b, H, st, R, { ...holz, frei: [[[tu, 1.4]], [], [], []], ops: [op(tu), [], [], []] });
    if (H > 3.8 && !lo) for (const s of [0, 2]) for (const t of [0.25, 0.75]) P.win(g, { ...S0[s], at: (u, v, o) => S0[s].at(u, v, o > 0 ? o + 0.05 : o) }, a * t, hs + 0.7, 0.6, 0.65, r, { frame: st.tc, paint: st.pt });
    tuer(S0[0], tu);
    const RF = turm ? dach(g, f, a, b, H, st, R, dachO) : dach(g, gf, b, a, H, st, R, { ...dachO, hip: q.p([0, 0, 0.5]) });
    y1 = f.y + RF.ridge;
    const cy = turm ? RF.at(0, -b * 0.18) : RF.at(0, sg * a * 0.24);
    P.chimney(g, f, turm ? sg * a * 0.05 : sg * a * 0.24, cy - 0.35, turm ? -b * 0.18 : -b * 0.2, 1.25, r, st.sc);
    g.out.smoke.push(f.p(turm ? sg * a * 0.05 : sg * a * 0.24, cy + 1.25, turm ? -b * 0.18 : -b * 0.2));
    if (turm) {
      // Ausguck aus Stämmen an der Ecke
      const e = clamp(kl * 0.26, 1.7, 2.4),
        tx = x + sg * (a / 2 + e / 2 - 0.35),
        tz = z + b / 2 - e / 2 + 0.25,
        t = A.haus(tx, tz, e, e, { ueber: 0.15 }),
        Ht = H + 2.3 + n * 0.3;
      t.y = Math.max(t.y, f.y - 0.05);
      pl.eck(tx - e / 2 - 0.6, tx + e / 2 + 0.6, tz - e / 2 - 0.4, tz + e / 2 + 0.7);
      waende(g, t, e, e, Ht, st, R, { ...holz, nr: 3, fen: 0, box: 0 });
      const T4 = rectSides(t, e / 2, e / 2, 0),
        mm = (m) => ({ ...m, at: (u, v, o) => m.at(u, v, o > 0 ? o + 0.05 : o) });
      if (!lo) for (const s of [0, 1, 3]) for (const v of [1.0, Ht * 0.56]) if (!ctx.hit(...T4[s].at(e / 2, v, 0.7))) P.win(g, mm(T4[s]), e / 2, v, 0.5, 0.65, r, { frame: st.tc, paint: st.pt });
      // offene Plattform
      const pf = t.sub(0, Ht, 0),
        E = e / 2 + 0.38;
      klotz(g, pf, 0, 0, 0, E * 2 + 0.1, 0.13, E * 2 + 0.1, vary(r, st.tc, 0.1));
      for (const m of rectSides(t, e / 2, e / 2, Ht)) for (const u of [0.15, e - 0.15]) bar(g, m.at(u, -0.65, 0.12), m.at(u, 0, 0.42), 0.1, vary(r, st.tc, 0.1));
      for (const i of [-1, 1]) for (const j of [-1, 1]) klotz(g, pf, i * (E - 0.1), 0.1, j * (E - 0.1), 0.15, 1.75, 0.15, vary(r, st.tc, 0.1));
      if (!lo) for (const m of rectSides(pf, E - 0.08, E - 0.08, 0.1)) railing(g, m, 0.05, m.L - 0.05, 0, 0.02, st, 1);
      zelt(g, pf, E + 0.35, 1.8, E * 1.2, st, r, 1, 0.1);
      klotz(g, pf, 0, 1.76, 0, E * 2 + 0.1, 0.12, E * 2 + 0.1, vary(r, st.tc, 0.1));
      if (!lo) {
        P.lantern(g, { at: (u, v, o) => pf.p(u, v, o) }, 0, 0.95, r);
        geweih(g, boxMap(pf.sub(0, 1.8 + E * 1.2 - 0.25, 0)), 0, 0.1, 0.95, r, false);
        giebelschmuck(T4[0], e, Ht * 0.78, 0.8);
      }
      y1 = Math.max(y1, pf.y + 1.8 + E * 1.2 + 0.7);
    } else {
      // Veranda auf Stämmen quer vor dem Giebel
      const run = clamp(d - b - 1, 0.9, 1.6),
        m = S0[0],
        c = () => vary(r, r.p(RINDE), 0.12),
        fall = (u, o) => ((p) => ctx.h(p[0], p[2]) - f.y)(m.at(u, 0, o)),
        t = Math.min(0, -0.02),
        vh = 2.12;
      for (let i = 0; i < 5; i++) if (!lo) g.hx(m, -0.1, a + 0.1, t - 0.08, t, (run * i) / 5 + 0.09, (run * (i + 1)) / 5 + 0.08, vary(r, PAL.wood[3], 0.12));
      if (lo) g.hx(m, -0.1, a + 0.1, -0.08, 0, 0.05, run + 0.1, PAL.wood[3]);
      const k = Math.max(3, Math.round(a / 1.5));
      for (let i = 0; i <= k; i++) {
        const u = lerp(0.05, a - 0.05, i / k);
        if (Math.abs(u - tu) < 0.62) continue;
        g.tube(m.at(u, fall(u, run) - 0.2, run), m.at(u, vh + 0.1, run), 0.1, c(), 7);
        // Gabelzweige oben
        for (const e of [-1, 1]) g.tube(m.at(u, vh - 0.5, run), m.at(u + e * 0.36, vh + 0.04, run), 0.055, c(), 5);
      }
      g.tube(m.at(-0.35, vh + 0.12, run), m.at(a + 0.35, vh + 0.12, run), 0.11, c(), 7);
      if (!lo) {
        for (const [p, e] of [[0.05, tu - 0.65], [tu + 0.65, a - 0.05]]) for (const v of [0.4, 0.82]) g.tube(m.at(p, v, run), m.at(e, v + r.r(-0.03, 0.03), run), 0.05, c(), 5);
        lean(g, m, -0.45, a + 0.45, vh + 0.62, vh + 0.12, run + 0.5, st, r);
        const bk = m.at(tu > a / 2 ? a * 0.2 : a * 0.8, 0, 0.45);
        mini.bench(g, new Frame(bk[0], f.y, bk[2], f.r), r);
        const st0 = fall(tu, run + 0.4);
        for (let i = 1; i < 6 && -0.2 * i > st0 - 0.02; i++) g.hx(m, tu - 0.6, tu + 0.6, Math.max(st0 - 0.2, -0.2 * i - 0.12), -0.2 * i + 0.02, run + 0.08 + (i - 1) * 0.28, run + 0.12 + i * 0.28, vary(r, PAL.wood[1], 0.12));
        const p = m.at(tu, 0, run + 0.9);
        g.out.door = [p[0], ctx.h(p[0], p[2]), p[2]];
      } else g.quad(m.at(-0.4, vh + 0.62, 0.05), m.at(a + 0.4, vh + 0.62, 0.05), m.at(a + 0.4, vh + 0.12, run + 0.5), m.at(-0.4, vh + 0.12, run + 0.5), st.rc);
      giebelschmuck(m, a, H + 0.75, 1.3);
    }
  }
  // Rund ums Haus. Der Hochsitz steht am freien Rand
  const k = R(40),
    F = w * d;
  let hoch = false;
  for (const B of [[sg > 0 ? 0 : -w / 2, sg > 0 ? w / 2 : 0, -d / 2, d / 2], undefined]) hoch ||= A.stell(k, 1.05, 1.2, (e) => (y1 = Math.max(y1, hochsitz(g, ctx, A, e, k, st, clamp(2.5 + kl * 0.12, 2.8, 4)))), B);
  if (!lo) {
    A.stell(k, 0.75, 1.05, (e) => {
      hundehuette(g, e.sub(0, 0, -0.4), k, st);
      hund(g, ctx, e.sub(-0.05, 0, 0.62, k.r(-0.4, 0.4)), k);
    }) || A.stell(k, 0.4, 0.5, (e) => hund(g, ctx, e, k));
    // Holz unter dem Dachüberstand
    const sd = sg > 0 ? 3 : 1,
      m = S0[2],
      p = m.at(b > 0 ? a / 2 : 0, 0, 0.36),
      y = ctx.h(p[0], p[2]);
    if (y > f.y - 0.8 && ctx.free(p[0], p[2], 0.1)) holzstoss(g, new Frame(p[0], y, p[2], f.r + Math.PI), a * 0.6, 1.25, k);
    void sd;
    A.stell(k, 1.05, 0.65, (e) => {
      raufe(g, e, k);
      // Dach über der Krippe
      for (const u of [-0.95, 0.95]) klotz(g, e, u, -0.2, 0, 0.1, 2.15, 0.1, vary(k, PAL.wood[1], 0.1));
      for (const s of [-1, 1]) g.hex8([[-1.2, 2.2, 0], [1.2, 2.2, 0], [1.2, 1.75, s * 0.75], [-1.2, 1.75, s * 0.75], [-1.2, 2.28, 0], [1.2, 2.28, 0], [1.2, 1.82, s * 0.77], [-1.2, 1.82, s * 0.77]].map((v) => e.p(...v)), vary(k, PAL.schindel[k.i(5)], 0.1));
    });
    A.stell(k, 0.95, 0.38, (e) => holzstoss(g, e, 1.7, k.r(0.95, 1.35), k, { dachl: k.is(0.6) }));
    A.stell(k, 0.65, 0.5, (e) => hackklotz(g, e, k));
    if (F > 38) A.stell(k, 1.35, 0.5, (e) => stammbock(g, e, k));
    if (F > 62) A.stell(k, 0.8, 0.8, (e) => kessel(g, e, 0.7, k, hex(0x8a5a2a), { kupfer: false }));
    if (F > 90) A.stell(k, 1.7, 0.95, (e) => stammlager(g, e, 3, 1.4, k));
    if (F > 150) for (let i = 0; i < 2; i++) A.stell(k, 0.95, 0.38, (e) => holzstoss(g, e, 1.7, 1.2, k, { dachl: true }));
    kleinkram(A, g, k, clamp(Math.round(F / 30), 0, 5), ['barrel', 'logs', 'bench', 'bush']);
  }
  A.kahl(0, 0, w - 0.6, d - 0.6, 'rgb(60,115,0)');
  const pd = g.out.door,
    F0 = A.F0,
    lx = (pd[0] - F0.x) * F0.c - (pd[2] - F0.z) * F0.s,
    lz = (pd[0] - F0.x) * F0.s + (pd[2] - F0.z) * F0.c;
  if (d / 2 - lz > 0.4) A.pfad([[lx, lz], [lx * 0.6, d / 2 + 0.2]], 0.9);
  g.out.top = y1;
  return g;
}
