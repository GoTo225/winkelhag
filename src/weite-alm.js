// Almkäserei: flache, weite Dächer mit Steinen darauf, Balkon mit Blumen, Kessel über dem Feuer, Käselaibe und Kuhglocken.
// Das Haus gräbt sich in den Hang: hinten liegt es im Boden, vorn steht der Käsekeller frei
import { railing, lean } from './build2.js';
import { traenke, stueck } from './hof-teile.js';
import { grund, waende, dach, blumen, kuhglocke, kessel, holzstoss, kleinkram, kiesel, laternenpfahl, PAL, IRON, GOLD, DARK, LEAF, FLOWERS, OBEN, WEISS, RINDE, Frame, wallMap, rectSides, boxMap, K, M, P, mini, WL, hex, vary, rng, lerp, clamp, TAU, mixc, hyp, bar, klotz } from './weite-teile.js';
export const ALM = [['laube', 'Balkonhaus'], ['breit', 'Mit Vordach'], ['hang', 'Grasdach'], ['stadel', 'Mit Käsespeicher']];
const KAESE = [hex(0xe3b24a), hex(0xd99a36), hex(0xecc870), hex(0xc98a3a)];
// Käselaib, liegend oder hochkant
export function laib(g, f, R, h, r, c = r.p(KAESE)) {
  g.cyl(f, 0, 0, 0, R, R * 1.02, h, 12, vary(r, c, 0.1));
}
function kaeseregal(g, m, u0, u1, H, r, st) {
  const L = u1 - u0,
    n = Math.max(1, Math.round(L / 0.95)),
    k = Math.max(2, Math.round((H - 0.2) / 0.36));
  for (let i = 0; i <= n; i++) g.hx(m, lerp(u0, u1, i / n) - 0.035, lerp(u0, u1, i / n) + 0.035, 0, H, 0.06, 0.5, vary(r, st.tc, 0.1));
  for (let j = 0; j < k; j++) {
    const v = 0.22 + j * 0.36;
    g.hx(m, u0, u1, v - 0.04, v, 0.06, 0.52, vary(r, st.wc, 0.12));
    for (let u = u0 + 0.24; u < u1 - 0.18; u += 0.4) {
      if (r.is(0.14)) continue;
      const p = m.at(u, v, 0.29);
      laib(g, new Frame(p[0], p[1], p[2]), 0.17, r.r(0.1, 0.16), r);
    }
  }
}
// Steine und Stangen, die das flache Dach halten
function steindach(g, f, RF, L, D, r, st) {
  if (g.out.lo) return;
  for (const s of [-1, 1])
    for (const t of [0.12, 0.5, 0.86]) {
      const z = s * lerp(D - 0.12, 0.25, t),
        y = RF.at(0, z) + 0.12,
        X = L / 2 + 0.3;
      g.tube(f.p(-X, y, z), f.p(X, y + r.r(-0.03, 0.03), z + r.r(-0.05, 0.05)), 0.055, vary(r, RINDE[r.i(4)], 0.14), 5);
      const n = Math.max(2, Math.round(L / 1.05));
      for (let i = 0; i < n; i++) if (r.is(0.85)) kiesel(g, f.p(lerp(-X + 0.3, X - 0.3, (i + r.r(0.2, 0.8)) / n), y + 0.03, z - s * 0.13), r.r(0.15, 0.27), r.r(0.1, 0.16), r.r(0.13, 0.2), P.stoneC(r, PAL.stone[r.i(5)], 0.7), 6);
    }
}
function balkon(g, ctx, m, u0, u1, v, tief, st, r) {
  const L = u1 - u0,
    n = Math.max(1, Math.round(L / 1.6)),
    mk = g.mk;
  g.mk = M.wood;
  for (let i = 0; i <= n; i++) {
    const u = lerp(u0 + 0.1, u1 - 0.1, i / n);
    g.hx(m, u - 0.08, u + 0.08, v - 0.2, v - 0.02, -0.1, tief + 0.1, vary(r, st.tc, 0.1));
    g.mk = M.box;
    bar(g, m.at(u, v - 0.75, 0.05), m.at(u, v - 0.16, tief * 0.75), 0.11, vary(r, st.tc, 0.1));
    g.mk = M.wood;
  }
  for (let i = 0; i < 3; i++) g.hx(m, u0, u1, v - 0.02, v + 0.04, (tief * i) / 3 + 0.005, (tief * (i + 1)) / 3 - 0.005, vary(r, st.wc, 0.13));
  // Ausgesägte Brüstungsbretter
  const k = Math.round(L / 0.2),
    hell = vary(r, st.wc, 0.06);
  for (let i = 0; i < k; i++) {
    const a = u0 + (i * L) / k;
    g.hq(m, a + 0.012, a + L / k - 0.012, a + 0.03, a + L / k - 0.03, v + 0.05, v + 0.85, tief - 0.05, tief - 0.015, vary(r, hell, 0.12));
  }
  g.hx(m, u0 - 0.04, u1 + 0.04, v + 0.83, v + 0.92, tief - 0.09, tief + 0.03, vary(r, st.tc, 0.1));
  g.mk = mk;
  // Geranien die ganze Länge entlang
  const b = Math.max(1, Math.round(L / 1.15)),
    c = r.p([FLOWERS[0], FLOWERS[0], FLOWERS[1], hex(0xe0563a)]);
  for (let i = 0; i < b; i++) {
    const u = u0 + ((i + 0.5) * L) / b,
      w = L / b - 0.12;
    g.hx(m, u - w / 2, u + w / 2, v + 0.6, v + 0.8, tief, tief + 0.22, PAL.wood[1]);
    for (let j = 0; j < w * 20; j++) g.leaf(m.at(u + r.r(-w / 2, w / 2), v + r.r(0.5, 1.02), tief + r.r(0.08, 0.34)), r.r(0.13, 0.2), OBEN, j % 2 ? vary(r, c, 0.15) : vary(r, LEAF, 0.2), j % 2 ? K.cloth : K.leaf);
  }
}
// Balken mit Glocken in absteigender Größe
function glockenbalken(g, a, b, r, st, n = 5) {
  bar(g, a, b, 0.13, vary(r, st.tc, 0.1));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    kuhglocke(g, [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 0.05, lerp(a[2], b[2], t)], lerp(1.35, 0.75, t), r);
  }
}
export function almhaus(it, ctx) {
  // Ohne Weg schaut das Haus ins Tal
  const F = new Frame(it.x, 0, it.z, it.rot || 0),
    hh = (x, z) => ((p) => ctx.h(p[0], p[2]))(F.p(x, 0, z)),
    tal = [hh(0, it.d / 2), hh(it.w / 2, 0), hh(0, -it.d / 2), hh(-it.w / 2, 0)],
    s0 = Math.max(...tal) - Math.min(...tal) > 0.5 ? tal.indexOf(Math.min(...tal)) : 0,
    A = grund(it, ctx, 743, ['schindel', 'schindel', 'schindel'], s0),
    { g, R, st, w, d, lo, pl } = A,
    q = R(1),
    r = R(20),
    n = clamp(it.h || 2, 1, 3),
    kl = Math.min(w, d);
  st.blk = R(5).p([hex(0x7a5232), hex(0x5f4029), hex(0x8c6540), hex(0x6e5a48)]);
  let form = it.form || R(3).p(['laube', 'breit', 'hang', 'stadel', 'laube']);
  if (form === 'stadel' && (w < 7.5 || d < 4.5)) form = 'laube';
  const L0 = form === 'stadel' ? w - 3.4 : w - 1.1,
    a = clamp(L0, 3.4, 9.5),
    b = clamp(d * (d < 6.5 ? 0.62 : 0.56), 2.6, 6.8),
    x = form === 'stadel' ? -(w - a) / 2 + 0.55 : 0,
    z = -d / 2 + b / 2 + 0.45,
    [l0, h0] = A.spanne(x, z, a, b),
    hang = h0 - l0,
    // Gräbt sich ein, soweit die Rückwand das erlaubt
    tief = hang > 0.7 ? clamp((Math.min(1.35, hang * 0.7)) / hang, 0, 0.8) : 0,
    f = A.haus(x, z, a, b, { tief, ueber: 0.12 }),
    m0 = rectSides(f, a / 2, b / 2, 0),
    vorn = f.y - ctx.h(...((p) => [p[0], p[2]])(m0[0].at(a / 2, 0, 0.6)));
  pl.eck(x - a / 2 - 0.5, x + a / 2 + 0.5, z - b / 2 - 0.4, z + b / 2 + 1.25);
  A.platz(f, a, b);
  let y1;
  const keller = (m, v0) => {
      // Käsekeller im Sockel: Bogentür und zwei kleine Fenster
      const y = -vorn;
      P.door(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.09) }, m.L * 0.5, r, { w: 1.15, h: Math.min(1.75, vorn - 0.2), v: y + 0.06, paint: st.pt, frame: st.tc, stoneC: st.lt, step: false });
      for (const e of [0.2, 0.8]) P.win(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.09) }, m.L * e, y + vorn * 0.42, 0.5, 0.42, r, { kind: 'arch', frame: st.lt });
      void v0;
    },
    kellerDa = vorn > 1.75 && !lo;
  if (form === 'hang') {
    // Ein Dach wie die Wiese: hinten am Boden, vorn hoch, mit Gras und Blumen darauf
    const H = 2.55 + (n - 1) * 0.45,
      Hb = 0.95,
      T = (zz) => lerp(H, Hb, (b / 2 - zz) / b),
      S = waende(g, f, a, b, Hb, st, R, { mat: 'stein', fen: 0, nur: [0, 1, 1, 1] });
    waende(g, f, a, b, H, st, R, { mat: 'block', fen: 0.9, sp: 1.6, nur: [1, 0, 0, 0], frei: [[[a * 0.5, 1.5]], [], [], []], ops: [[{ u: a * 0.5, v: -0.1, w: 1.15, h: 2.05 }], [], [], []], laden: st.pt, box: 0.8, hit: ctx.hit });
    for (const s of [1, 3]) {
      const m = S[s],
        v = (u) => T(s === 1 ? b / 2 - u : -b / 2 + u),
        N = Math.max(2, Math.round(b / 0.3));
      for (let i = 0; i < N; i++) {
        const [u0, u1] = [(i * b) / N + 0.008, ((i + 1) * b) / N - 0.008],
          top = Math.max(Hb + 0.02, Math.min(v(u0), v(u1)));
        g.hq(m, u0, u1, u0, u1, Hb - 0.05, top, -0.08, 0.05 + r() * 0.02, vary(r, st.wc, 0.14));
      }
      g.quad(m.at(0, Hb - 0.1, -0.04), m.at(b, Hb - 0.1, -0.04), m.at(b, v(b), -0.04), m.at(0, v(0), -0.04), DARK);
    }
    A.tuer(m0[0], a / 2, r, { w: 1.1, h: 1.95, arch: false });
    // Balken, Rinde, Soden
    const ov = 0.95,
      X = a / 2 + 0.55,
      z0 = b / 2 + ov,
      z2 = -b / 2 - 0.5,
      y = (zz) => lerp(H, Hb, (b / 2 - zz) / b) + 0.05;
    for (let i = 0, k = Math.max(3, Math.round(a / 1.1)); i <= k; i++) {
      const u = lerp(-X + 0.2, X - 0.2, i / k);
      g.tube(f.p(u, y(z0) - 0.02, z0), f.p(u, y(z2) - 0.02, z2), 0.085, vary(r, RINDE[i % 4], 0.12), 6);
    }
    g.hex8([[-X, y(z0) + 0.08, z0 - 0.08], [X, y(z0) + 0.08, z0 - 0.08], [X, y(z2) + 0.08, z2], [-X, y(z2) + 0.08, z2], [-X, y(z0) + 0.3, z0 - 0.08], [X, y(z0) + 0.3, z0 - 0.08], [X, y(z2) + 0.3, z2], [-X, y(z2) + 0.3, z2]].map((p) => f.p(...p)), hex(0x5d4a34));
    const nx = Math.round((2 * X) / 0.65),
      nz = Math.round((z0 - z2) / 0.65);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const P1 = (u, v) => f.p(lerp(-X, X, u / nx), y(lerp(z0 - 0.08, z2, v / nz)) + 0.36 + 0.05 * Math.sin(u * 1.7 + v), lerp(z0 - 0.08, z2, v / nz));
        g.quad(P1(i, j), P1(i + 1, j), P1(i + 1, j + 1), P1(i, j + 1), vary(r, hex(0x5f7d33), 0.12), 0, null, null, OBEN);
      }
    if (!lo) {
      for (let i = 0; i < Math.min(700, a * b * 13); i++) {
        const u = r.r(-X, X),
          v = r.r(z2, z0 - 0.05),
          p = f.p(u, y(v) + 0.36, v),
          e = r() * TAU,
          l = r.r(0.16, 0.36);
        g.quad([p[0] - 0.02 * Math.cos(e), p[1], p[2] - 0.02 * Math.sin(e)], [p[0] + 0.02 * Math.cos(e), p[1], p[2] + 0.02 * Math.sin(e)], [p[0] + 0.05, p[1] + l, p[2] + 0.03], [p[0] + 0.045, p[1] + l, p[2] + 0.03], vary(r, hex(0x7f9f3f), 0.25), K.leaf, null, null, OBEN);
        if (i % 6 === 0) g.leaf([p[0], p[1] + l, p[2]], 0.15, OBEN, vary(r, r.p(FLOWERS), 0.12), K.cloth);
      }
      for (let i = 0; i < a * 1.3; i++) kiesel(g, f.p(r.r(-X + 0.2, X - 0.2), y(z0) + 0.36, z0 - 0.25), r.r(0.13, 0.22), 0.13, r.r(0.12, 0.2), P.stoneC(r, PAL.stone[1], 0.7), 6);
      for (const u of [-X + 0.35, X - 0.35]) {
        const p = f.p(u, 0, z0 - 0.3),
          yy = ctx.h(p[0], p[2]) - f.y;
        klotz(g, f, u, yy - 0.2, z0 - 0.3, 0.17, y(z0) - yy + 0.2, 0.17, vary(r, st.tc, 0.1));
      }
      glockenbalken(g, f.p(-X + 0.35, y(z0) - 0.32, z0 - 0.3), f.p(X - 0.35, y(z0) - 0.32, z0 - 0.3), r, st, Math.min(7, Math.round(a)));
      P.chimney(g, f, a * 0.28, y(-b * 0.1) - 0.2, -b * 0.1, 1.45, r, st.sc);
      g.out.smoke.push(f.p(a * 0.28, y(-b * 0.1) + 1.6, -b * 0.1));
    }
    y1 = f.y + H + (lo ? 0.6 : 1.3);
  } else {
    const quer = form !== 'breit',
      hu = 2.2,
      ho = 1.95,
      stock = form === 'laube' ? Math.max(1, n) : n > 2 ? 2 : 1,
      unten = st.stone ? 'stein' : 'putz',
      H = hu + ho * (stock - 1),
      u0 = quer ? a * 0.5 : a * q.p([0.3, 0.7]);
    for (let k = 0; k < stock; k++) {
      const e = f.sub(0, k ? hu + (k - 1) * ho : 0, 0),
        mt = k || (stock === 1 && form === 'breit') ? 'block' : unten;
      waende(g, e, a, b, k ? ho : hu, st, R, { mat: mt, nr: k, fen: 0.8, sp: 1.7, sill: 0.85, gr: [0.62, 0.75], frei: [[[u0, k ? 1.2 : 1.4]], [], [], []], ops: k ? undefined : [mt === 'block' ? [{ u: u0, v: -0.1, w: 1.2, h: 2.05 }] : [], [], [], []], laden: st.pt, box: k ? 0 : 0.8, hit: ctx.hit });
    }
    A.tuer(m0[0], u0, r, { w: 1.1, h: 1.95, arch: unten !== 'putz' && stock > 1 });
    if (kellerDa) keller(m0[0], 0);
    // Weites flaches Dach
    const df = quer ? f.sub(0, 0, 0, Math.PI / 2) : f,
      [dl, dd] = quer ? [b, a] : [a, b],
      ov = form === 'breit' ? 0.7 : 0.95,
      RF = dach(g, df, dl, dd, H, st, R, { p: 0.44, ov, ox: quer ? 1.25 : 0.8, mat: 'holz', pc: st.blk, sag: 0.03, gable: 0 });
    steindach(g, df, RF, dl, dd / 2 + ov, r, st);
    y1 = f.y + RF.ridge + 1;
    if (!lo) {
      if (stock > 1) {
        const v = hu + (stock - 2) * ho,
          m = m0[0];
        P.door(g, { ...m, at: (u, y, o) => m.at(u, y, o > 0 ? o + 0.05 : o) }, u0, r, { w: 0.85, h: 1.75, v: v + 0.03, arch: false, step: false, paint: st.pt, frame: st.tc });
        balkon(g, ctx, m, -0.05, a + 0.05, v, 0.95, st, r);
      }
      if (quer) {
        // Giebeldreieck mit Herz und Glocken unter dem First
        const gy = RF.ridge - 0.55;
        if (stock < 2) glockenbalken(g, m0[0].at(a * 0.12, H - 0.12, 0.85), m0[0].at(a * 0.88, H - 0.12, 0.85), r, st, Math.min(7, Math.round(a * 1.1)));
        else for (let i = -1; i < 2; i++) kuhglocke(g, m0[0].at(a / 2 + i * 0.5, gy - 0.22 - Math.abs(i) * 0.18, 0.75), i ? 0.8 : 1.15, r);
        for (const e of [-1, 1]) bar(g, m0[0].at(a / 2 + e * (a / 2 + ov - 0.1), RF.at(0, a / 2 + ov - 0.1) - 0.08, 1.22), m0[0].at(a / 2 - e * 0.35, RF.ridge + 0.38, 1.22), 0.06, vary(r, st.tc, 0.1), 0.24);
      }
      const cx = quer ? a * 0.24 * q.p([-1, 1]) : a * 0.28 * (u0 > a / 2 ? -1 : 1),
        cz = -b * 0.18,
        cy = quer ? RF.at(0, cx) : RF.at(0, cz);
      P.chimney(g, f, cx, cy - 0.35, cz, 1.5, r, st.sc);
      g.out.smoke.push(f.p(cx, cy + 1.45, cz));
    }
    if (form === 'breit') {
      // Tiefes Vordach auf Pfosten, darunter wird gekäst
      const run = clamp(d - b - 0.7, 0.9, 2.3),
        m = m0[0],
        y2 = RF.at(0, b / 2 + ov) + 0.02,
        y3 = Math.max(1.85, y2 - run * 0.36);
      if (lo) g.quad(m.at(-0.6, y2, 0.6), m.at(a + 0.6, y2, 0.6), m.at(a + 0.6, y3, run + 0.4), m.at(-0.6, y3, run + 0.4), st.rc);
      else {
        lean(g, m, -0.7, a + 0.7, y2 + 0.16, y3, run + 0.45, st, r);
        const k = Math.max(2, Math.round(a / 1.9));
        for (let i = 0; i <= k; i++) {
          const u = lerp(0.05, a - 0.05, i / k),
            p = m.at(u, 0, run),
            yy = ctx.h(p[0], p[2]) - f.y;
          g.hx(m, u - 0.09, u + 0.09, yy - 0.2, y3 + 0.12, run - 0.09, run + 0.09, vary(r, st.tc, 0.1));
          if (i < k) bar(g, m.at(u, y3 - 0.45, run), m.at(u + 0.5, y3 + 0.05, run), 0.09, vary(r, st.tc, 0.1));
        }
        g.hx(m, -0.4, a + 0.4, y3 + 0.02, y3 + 0.17, run - 0.08, run + 0.08, vary(r, st.tc, 0.1));
        glockenbalken(g, m.at(a * 0.1, y3 - 0.02, run + 0.16), m.at(a * 0.9, y3 - 0.02, run + 0.16), r, st, Math.min(8, Math.round(a)));
        pl.eck(x - a / 2, x + a / 2, z + b / 2, z + b / 2 + run + 0.2);
        const seite = u0 > a / 2 ? 0.27 : 0.73,
          p = m.at(a * seite, 0, run * 0.55);
        if (vorn < 1) kessel(g, new Frame(p[0], ctx.h(p[0], p[2]) + 0.02, p[2], f.r), Math.min(1, run * 0.6), r, undefined, { bock: true });
        A.kahl(x, z + b / 2 + run / 2, a, run + 0.4, 'rgb(80,140,0)');
      }
    }
    // Käseregal an der Seite unter dem Dach
    if (!lo) {
      const sd = q.p([1, 3]),
        m = m0[sd],
        frei = m.at(b / 2, 0, 0.8);
      if (!ctx.hit(...m.at(b / 2, 1, 0.7)) && Math.abs(ctx.h(frei[0], frei[2]) - f.y) < 0.8) {
        const L = Math.min(b * 0.62, 3);
        kaeseregal(g, m, b / 2 - L / 2, b / 2 + L / 2, 1.65, r, st);
      }
    }
  }
  if (form === 'stadel') {
    // Käsespeicher auf Steinpilzen, damit keine Maus hineinkommt
    const e = 2.15,
      sx = w / 2 - e / 2 - 0.45,
      sz = -d / 2 + e / 2 + 0.6 + q.r(0, Math.max(0, d - e - 3)) * 0.4,
      [l, h] = A.spanne(sx, sz, e, e),
      sf = ((p) => new Frame(p[0], h + 0.75, p[2], A.F0.r))(A.F0.p(sx, 0, sz));
    pl.eck(sx - e / 2 - 0.4, sx + e / 2 + 0.4, sz - e / 2 - 0.4, sz + e / 2 + 1);
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const p = sf.p(i * (e / 2 - 0.2), 0, j * (e / 2 - 0.2)),
          y = ctx.h(p[0], p[2]) - sf.y;
        g.cyl(sf, i * (e / 2 - 0.2), y - 0.2, j * (e / 2 - 0.2), 0.17, 0.12, -y, 7, P.stoneC(r, st.sc, 0.5));
        g.cyl(sf, i * (e / 2 - 0.2), -0.22, j * (e / 2 - 0.2), 0.32, 0.27, 0.12, 9, P.stoneC(r, st.lt, 0.5));
      }
    klotz(g, sf, 0, -0.12, 0, e + 0.2, 0.14, e + 0.2, vary(r, st.tc, 0.1));
    const S = waende(g, sf, e, e, 1.75, st, R, { mat: 'block', nr: 7, fen: 0, ops: [[{ u: e / 2, v: 0.05, w: 0.86, h: 1.45 }], [], [], []] });
    P.door(g, S[0], e / 2, r, { w: 0.8, h: 1.4, v: 0.05, arch: false, step: false, paint: st.pt, frame: st.tc });
    const RF = dach(g, sf.sub(0, 0, 0, Math.PI / 2), e, e, 1.75, st, R, { nr: 3, p: 0.62, ov: 0.6, ox: 0.6, mat: 'holz', pc: st.blk });
    steindach(g, sf.sub(0, 0, 0, Math.PI / 2), RF, e, e / 2 + 0.6, r, st);
    if (!lo) {
      const st2 = S[0].at(e / 2, 0, 0.5),
        y = ctx.h(st2[0], st2[2]) - sf.y;
      for (let i = 0; i < 3; i++) klotz(g, sf, 0, lerp(y, -0.05, (i + 0.6) / 3) - 0.06, e / 2 + 0.75 - i * 0.24, 0.9, 0.07, 0.26, vary(r, st.wc, 0.1));
      kaeseregal(g, S[3], 0.35, e - 0.35, 1.35, r, st);
    }
    void l;
  }
  // Hof: Kessel, Tränke, Holz, Milchkannen, Laibe auf der Bank
  if (!lo) {
    const k = R(40),
      vb = [-w / 2, w / 2, z + b / 2, d / 2];
    if (form !== 'breit' || vorn >= 1) A.stell(k, 0.85, 0.62, (e) => kessel(g, e, 0.95, k), vb) || A.stell(k, 0.85, 0.62, (e) => kessel(g, e, 0.95, k));
    if (kl > 5.6) A.stell(k, 1.15, 0.5, (e) => traenke(g, e, k, k.is(0.6), 1));
    A.stell(k, 0.8, 0.45, (e) => {
      mini.bench(g, e, k);
      for (const u of [-0.45, 0, 0.45]) laib(g, e.sub(u, 0.47, 0), 0.19, k.r(0.11, 0.17), k);
      if (k.is(0.6)) laib(g, e.sub(-0.22, 0.62, 0), 0.18, 0.13, k);
    });
    for (let i = 0; i < clamp(Math.round((w * d) / 40), 1, 4); i++)
      A.stell(k, 0.5, 0.35, (e) => {
        for (const [u, v] of [[-0.25, 0], [0.12, 0.1], [0.1, -0.22]]) {
          const c = vary(k, hex(0xb4b9bb), 0.06);
          g.cyl(e, u, 0, v, 0.13, 0.13, 0.34, 9, c, 0, false);
          g.cyl(e, u, 0.34, v, 0.13, 0.075, 0.1, 9, c, 0, false);
          g.cyl(e, u, 0.44, v, 0.09, 0.09, 0.07, 9, c);
        }
      });
    const hm = m0[0];
    if (a > 4.2 && vorn < 0.6 && form !== 'breit') {
      const L = Math.min(1.5, a * 0.28),
        p = hm.at(a - L / 2 - 0.15, 0, 0.36);
      holzstoss(g, new Frame(p[0], ctx.h(p[0], p[2]), p[2], f.r), L, 1.0, k);
    }
    kleinkram(A, g, k, clamp(Math.round((w * d) / 30), 0, 5), ['barrel', 'crate', 'logs', 'bench']);
  }
  const p = g.out.door,
    F0 = A.F0,
    lx = (p[0] - F0.x) * F0.c - (p[2] - F0.z) * F0.s,
    lz = (p[0] - F0.x) * F0.s + (p[2] - F0.z) * F0.c;
  if (d / 2 - lz > 0.4) A.pfad([[lx, lz], [lx * 0.6, d / 2 + 0.2]], 0.8);
  blumen(g, A, R(52), Math.min(260, Math.round(w * d * 2)), (u, v) => pl.frei(u, v, 0.05) && Math.abs(u - lx * 0.8) > 0.6, { cs: [FLOWERS[3], hex(0x4f78d0), FLOWERS[2], hex(0x8a5cc4)], h: [0.2, 0.4] });
  g.out.top = y1;
  return g;
}
