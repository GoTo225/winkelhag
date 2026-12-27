// Fischräucherei am Wasser: Kaminhaus, schmale Räucherhütten oder runder Ofen, dazu Gestelle voller Fische, Netze und ein Steg
import { netWall, net } from './build2.js';
import { boot, korb, poller, rolle, seil } from './harbor-parts.js';
import { wasserseite } from './werk-wasser.js';
import { grund, waende, dach, fischreihe, holzstoss, kleinkram, laternenpfahl, PAL, IRON, DARK, OBEN, WEISS, GLUT, RINDE, Frame, wallMap, rectSides, boxMap, K, M, P, mini, WL, hex, vary, rng, lerp, clamp, TAU, mixc, hyp, bar, klotz } from './weite-teile.js';
export const FISCHE = [['kamine', 'Hohe Kamine'], ['huetten', 'Räucherhütten'], ['rund', 'Runder Ofen']];
const SILBER = hex(0xa9b4b8),
  GOLDEN = hex(0xc8893a),
  TEER = [hex(0x3a322c), hex(0x4a3a30), hex(0x2f2c2b), hex(0x54402f)],
  RUSS = hex(0x2a2623);
// Breiter Räucherkamin, der sich nach oben verjüngt, oben schwarz vom Ruß
function kamin(g, f, b0, b1, H, y0, r, c, k) {
  const n = g.out.lo ? 2 : 7,
    q = (s, u, v, o = 0) => {
      const B = lerp(b0, b1, Math.pow(v, 0.8)) / 2 + o,
        e = [[-1, 1], [1, 1], [1, -1], [-1, -1]],
        [a, d] = [e[s], e[(s + 1) % 4]];
      return f.p(lerp(a[0], d[0], u) * B, y0 + v * H, lerp(a[1], d[1], u) * B);
    },
    qk = g.qk;
  g.qk = M.putz;
  for (let s = 0; s < 4; s++) for (let i = 0; i < n; i++) {
    const v = i / n,
      e = (i + 1) / n;
    g.quad(q(s, 0, v), q(s, 1, v), q(s, 1, e), q(s, 0, e), mixc(vary(r, c, 0.03), RUSS, clamp((v - 0.6) * 1.9) * 0.75), 0, f.p(0, y0 + v * H, 0), 0.4);
  }
  g.qk = qk;
  // Kranz, Zugschlitze und Hut
  const y = y0 + H,
    mk = g.mk;
  g.mk = M.stone;
  g.box(f, 0, y - 0.02, 0, b1 + 0.2, 0.14, b1 + 0.2, vary(r, mixc(c, RUSS, 0.6), 0.1));
  g.mk = mk;
  for (const a of [-1, 1]) for (const d of [-1, 1]) g.box(f, a * (b1 / 2 - 0.05), y + 0.1, d * (b1 / 2 - 0.05), 0.12, 0.34, 0.12, RUSS);
  g.box(f, 0, y + 0.1, 0, b1 - 0.12, 0.05, b1 - 0.12, DARK);
  const B = b1 / 2 + 0.22,
    z = y + 0.42,
    h = 0.42 + b1 * 0.25,
    t = vary(r, k, 0.08);
  for (let s = 0; s < 4; s++) {
    const e = [[-1, 1], [1, 1], [1, -1], [-1, -1]],
      [a, d] = [e[s], e[(s + 1) % 4]];
    g.quad(f.p(a[0] * B, z, a[1] * B), f.p(d[0] * B, z, d[1] * B), f.p(0, z + h, 0), f.p(0, z + h, 0), t, 0, f.p(0, z, 0));
  }
  g.out.smoke.push(f.p(0, z + 0.05, b1 * 0.4), f.p(b1 * 0.3, z + 0.1, -b1 * 0.3));
  return z + h;
}
// Glühendes Räucherloch mit Fischen darüber. m: Wand, u: Mitte
function rauchloch(g, m, u, w, h, r, st, v = 0) {
  const A = P.mkArch(w);
  g.hx(m, u - w / 2, u + w / 2, v, v + h, -0.05, 0.03, DARK);
  A.ring(g, m, u, v + h - A.rise, 0.2, -0.05, 0.13, () => P.stoneC(r, st.lt, 0.4));
  for (let i = 0; i < 7; i++) g.leaf(m.at(u + r.r(-0.3, 0.3) * w, v + 0.1 + r() * 0.2, 0.09), 0.2, OBEN, r.p([GLUT, hex(0xffb038), hex(0xff5a12)]), K.fire);
  g.out.fire.push([...m.at(u, v + 0.15, 0.1), 0]);
  const p = m.at(u, v + 0.3, 0.4);
  g.out.lamps.push([p[0], p[2], 2.6, p[1]]);
  if (!g.out.lo) fischreihe(g, m.at(u - w / 2, v + h - 0.12, 0.08), m.at(u + w / 2, v + h - 0.12, 0.08), r, GOLDEN, { s: 0.85 });
}
// Schmale hohe Hütte aus geteerten Brettern, oben ein luftiges Schlitzdach
function huette(A, ctx, f, a, b, h, i, r, st, R) {
  const { g, lo } = A,
    teer = TEER[R(60).i(4)],
    S = rectSides(f, a / 2, b / 2, 0),
    farbe = PAL.paint[(R(61).i(7) + i * 2) % 7],
    p = 1.5,
    df = f.sub(0, 0, 0, Math.PI / 2);
  S.forEach((m, s) => {
    if (lo) return g.hx(m, 0, m.L, 0, h, -0.1, 0.03, teer);
    P.boards(g, m, m.L, 0, h, [], vary(r, teer, 0.06), r, { w: 0.2 });
    for (const u of [0, m.L]) g.hx(m, u - 0.09, u + 0.09, 0, h, -0.06, 0.07, vary(r, mixc(teer, PAL.wood[0], 0.35), 0.1));
    // Klappen gegen den Rauch
    if (s === 1 || s === 3) for (const v of [h * 0.4, h * 0.72]) if (!ctx.hit(...m.at(m.L / 2, v, 0.5))) {
      g.hx(m, m.L * 0.5 - 0.2, m.L * 0.5 + 0.2, v, v + 0.34, 0, 0.05, DARK);
      g.hq(m, m.L * 0.5 - 0.22, m.L * 0.5 + 0.22, m.L * 0.5 - 0.22, m.L * 0.5 + 0.22, v - 0.02, v + 0.36, 0.22, 0.26, farbe, 0, 0.09);
    }
  });
  const RF = dach(g, df, b, a, h, st, R, { nr: i, p, ov: 0.24, ox: 0.28, mat: 'holz', pc: teer, sag: 0 }),
    y = RF.ridge;
  // Dachreiter mit Schlitzen
  const L = b * 0.62,
    B = 0.3,
    mk = g.mk;
  g.box(df, 0, y - 0.35, 0, L - 0.1, 0.62, B, DARK);
  g.mk = M.wood;
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) g.hex8([[-L / 2, -0.24 + k * 0.17, 0.2], [L / 2, -0.24 + k * 0.17, 0.2], [L / 2, -0.12 + k * 0.17, 0.13], [-L / 2, -0.12 + k * 0.17, 0.13], [-L / 2, -0.24 + k * 0.17, 0.24], [L / 2, -0.24 + k * 0.17, 0.24], [L / 2, -0.1 + k * 0.17, 0.16], [-L / 2, -0.1 + k * 0.17, 0.16]].map((e) => df.p(e[0], y + e[1], e[2] * s)), vary(r, teer, 0.12));
    g.hex8([[-L / 2 - 0.12, 0.25, 0.4], [L / 2 + 0.12, 0.25, 0.4], [L / 2 + 0.12, 0.56, 0], [-L / 2 - 0.12, 0.56, 0], [-L / 2 - 0.12, 0.31, 0.42], [L / 2 + 0.12, 0.31, 0.42], [L / 2 + 0.12, 0.62, 0], [-L / 2 - 0.12, 0.62, 0]].map((e) => df.p(e[0], y + e[1], e[2] * s)), vary(r, st.rk === 'stroh' ? PAL.schindel[0] : st.rc, 0.1));
  }
  for (const s of [-1, 1]) g.quad(df.p((s * L) / 2, y - 0.3, 0.2), df.p((s * L) / 2, y - 0.3, -0.2), df.p((s * L) / 2, y + 0.55, -0.02), df.p((s * L) / 2, y + 0.55, 0.02), teer, 0, df.p(0, y, 0));
  g.mk = mk;
  g.out.smoke.push(df.p(-L * 0.3, y + 0.62, 0.2), df.p(L * 0.3, y + 0.66, -0.2));
  // Tür: steht offen, dahinter glimmt es und die Fische hängen
  const m = S[0],
    w = Math.min(0.85, a - 0.5),
    offen = !lo && R(62, i).is(0.6);
  if (offen) {
    g.hx(m, a / 2 - w / 2, a / 2 + w / 2, 0.02, 1.95, -0.02, 0.055, DARK);
    for (const e of [-1, 1]) g.hx(m, a / 2 + e * (w / 2 + 0.05) - 0.07, a / 2 + e * (w / 2 + 0.05) + 0.07, 0, 2.02, 0, 0.13, farbe);
    g.hx(m, a / 2 - w / 2 - 0.16, a / 2 + w / 2 + 0.16, 1.95, 2.1, 0, 0.15, farbe);
    for (const v of [1.85, 1.2]) fischreihe(g, m.at(a / 2 - w / 2, v, 0.09), m.at(a / 2 + w / 2, v, 0.09), r, GOLDEN, { s: 0.95, dicht: 0.15 });
    for (let k = 0; k < 6; k++) g.leaf(m.at(a / 2 + r.r(-0.25, 0.25), 0.1 + r() * 0.2, 0.1), 0.18, OBEN, r.p([GLUT, hex(0xffb038)]), K.fire);
    const q = m.at(a / 2, 0.2, 0.3);
    g.out.fire.push([...q, 0]);
    g.out.lamps.push([q[0], q[2], 2.4, q[1] + 0.4]);
    const t = m.at(a / 2 - w / 2, 0, 0.1),
      e = new Frame(t[0], t[1], t[2], f.r - 2.0 - Math.PI);
    for (let k = 0; k < 4; k++) klotz(g, e, -(k + 0.5) * (w / 4), 0.04, 0, w / 4 - 0.01, 1.88, 0.05, vary(r, farbe, 0.12));
  } else P.door(g, m, a / 2, r, { w, h: 1.9, arch: false, step: false, paint: farbe, frame: mixc(teer, PAL.wood[0], 0.4) });
  return f.y + y + 0.7;
}
// Trockengestell: zwei Böcke, Stangen, Fische oder Netz
function gestell(g, f, L, r, c, netz) {
  const H = 1.95;
  for (const s of [-1, 1]) {
    for (const z of [-0.42, 0.42]) bar(g, f.p((s * L) / 2, -0.15, z), f.p((s * L) / 2, H + 0.12, -z * 0.12), 0.075, vary(r, PAL.wood[3], 0.12));
    bar(g, f.p((s * L) / 2, 0.85, -0.26), f.p((s * L) / 2, 0.85, 0.26), 0.055, vary(r, PAL.wood[3], 0.12));
  }
  if (netz) {
    g.tube(f.p(-L / 2 - 0.2, H, 0), f.p(L / 2 + 0.2, H, 0), 0.035, PAL.wood[1], 5);
    netWall(g, wallMap(f, -L / 2, 0, L / 2, 0, 0), 0.15, L - 0.15, H - 0.02, 1.25, r);
  } else for (const [y, z] of [[H, 0], [1.42, 0.17], [1.42, -0.17]]) fischreihe(g, f.p(-L / 2 - 0.05, y, z), f.p(L / 2 + 0.05, y, z), r, c);
}
// Steg vom Ufer ins Wasser, am Ende ein Boot. m: Seite des Grundstücks
function steg(A, ctx, m, u, r, st) {
  const { g, lo } = A,
    y = WL + 0.52,
    tief = (o, x = 0) => ((p) => [ctx.h(p[0], p[2]), p])(m.at(u + x, 0, o));
  let o0 = null,
    o1 = 0;
  for (let o = -1.2; o < 8; o += 0.3) {
    const [h, p] = tief(o);
    if (o > 0.2 && (!ctx.free(p[0], p[2], 0.5) || ctx.belegt?.(p[0], p[2]))) break;
    if (h < WL + 0.15 && o0 === null) o0 = o - 0.9;
    o1 = o;
    if (o0 !== null && o - o0 > 5.4) break;
  }
  if (o0 === null || o1 - o0 < 1.6) return false;
  const B = 0.75,
    c = PAL.wood[r.i(4)],
    n = lo ? 3 : Math.round((o1 - o0) / 0.26),
    mk = g.mk;
  g.mk = M.wood;
  for (let i = 0; i < n; i++) g.hx(m, u - B + r.r(-0.05, 0.05), u + B + r.r(-0.05, 0.05), y - 0.07, y + r() * 0.015, lerp(o0, o1, i / n) + 0.01, lerp(o0, o1, (i + 1) / n) - 0.01, vary(r, c, 0.16));
  for (const e of [-1, 1]) g.hx(m, u + e * (B - 0.1) - 0.07, u + e * (B - 0.1) + 0.07, y - 0.22, y - 0.06, o0, o1, vary(r, st.tc, 0.1));
  for (let o = o0 + 0.3, i = 0; o <= o1; o += 1.35, i++)
    for (const e of [-1, 1]) {
      const [h] = tief(o, e * B),
        hoch = i % 2 ? 0.62 : 0.12;
      g.hx(m, u + e * B - 0.085, u + e * B + 0.085, h - 0.4, y + hoch, o - 0.085, o + 0.085, vary(r, st.tc, 0.14));
    }
  g.mk = mk;
  if (lo) return true;
  const am = (x, o, v = y, rot = 0) => ((p, q) => new Frame(p[0], p[1], p[2], Math.atan2(q[0] - p[0], q[2] - p[2]) + rot))(m.at(u + x, v, o), m.at(u + x, v, o + 1));
  korb(g, am(-0.4, o1 - 0.6), r, true);
  rolle(g, am(0.38, o1 - 0.45), r, 0.22);
  if (r.is(0.7)) mini.barrel(g, am(0.42, o0 + 1.6), r);
  laternenpfahl(g, am(-B + 0.05, o1 - 0.1, y - 0.1), r, st.tc, 1.7);
  const s = r.p([-1, 1]),
    [bh, bp] = tief(o1 - 1.4, s * (B + 0.75));
  if (bh < WL - 0.2 && ctx.free(bp[0], bp[2], 0.6)) {
    boot(g, am(s * (B + 0.75), o1 - 1.5, WL + 0.02, r.r(-0.1, 0.1)), r);
    seil(g, m.at(u + s * B, y + 0.1, o1 - 0.4), am(s * (B + 0.75), o1 - 0.7, WL + 0.5).p(0, 0, 0), 0.12, 0.018, 4);
  }
  return true;
}
export function raeucherei(it, ctx) {
  const nass = wasserseite(it, ctx),
    A = grund(it, ctx, 744, ['schindel', 'ziegel', 'schindel', 'schiefer'], nass ? (nass.s + 2) % 4 : 0),
    { g, R, st, s, w, d, lo, pl } = A,
    q = R(1),
    r = R(20),
    kl = Math.min(w, d),
    form = it.form || R(3).p(['kamine', 'huetten', 'rund', 'kamine', 'huetten']),
    // Seite zum Wasser im gedrehten Rahmen, sonst hinten
    ws = nass ? (nass.s - s + 4) % 4 : -1;
  let y1 = 0;
  const bh = clamp(d * (d < 6 ? 0.6 : 0.5), 2.2, 4.4),
    z = ws === 0 ? 0 : -d / 2 + bh / 2 + 0.35 + (ws === 2 ? Math.min(0.9, (d - bh) * 0.2) : 0);
  if (form === 'kamine') {
    const L = clamp(w - 0.8, 2.8, 10),
      f = A.haus(0, z, L, bh),
      weiss = it.wc ? st.pc : R(63).p([WEISS, hex(0xf3ead2), hex(0xe9d3b4)]),
      s2 = { ...st, pc: weiss },
      n = clamp(Math.round(L / 2.3), 1, 4),
      b0 = clamp(Math.min(L / n - 0.45, bh * 0.62), 1.05, 1.9),
      H = 2.35,
      tu = n > 1 ? L / 2 - (n % 2 ? L / n / 2 : 0) : L * 0.22,
      sitz = [...Array(n)].map((_, i) => ((i + 0.5) / n - 0.5) * L);
    pl.eck(-L / 2 - 0.3, L / 2 + 0.3, z - bh / 2 - 0.3, z + bh / 2 + 0.9);
    A.platz(f, L, bh);
    const S = waende(g, f, L, bh, H, s2, R, { mat: 'putz', fen: 0.55, frei: [[[tu, 1.3], ...sitz.map((x) => [x + L / 2, 1])], [], [], []], laden: st.pt, box: 0.3, hit: ctx.hit });
    const RF = dach(g, f, L, bh, H, s2, R, { p: 0.82, hip: q.p([0, 0, 1]), pc: weiss });
    y1 = f.y + RF.ridge;
    sitz.forEach((x, i) => {
      const e = f.sub(x, 0, -bh * 0.1),
        Hk = RF.ridge + 1.25 + kl * 0.12 + R(64, i).r(-0.25, 0.35);
      y1 = Math.max(y1, f.y + kamin(g, e, b0, b0 * 0.44, Hk - H + 0.5, H - 0.5, r, weiss, st.rk === 'stroh' ? PAL.schindel[0] : st.rc));
      if (!lo && Math.abs(x + L / 2 - tu) > 0.95) rauchloch(g, S[0], x + L / 2, 0.8, 1.25, r, st);
    });
    A.tuer(S[0], tu, r, { w: 0.95, h: 1.9 });
    if (!lo) P.lantern(g, S[0], tu + 0.72, 1.55, r);
  } else if (form === 'huetten') {
    const n = clamp(Math.floor((w - 0.4) / 1.85), 1, 5),
      a = clamp((w - 0.5) / n - 0.35, 1.45, 1.9),
      b = clamp(bh, 1.8, 2.6);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (a + 0.35),
        zz = -d / 2 + b / 2 + 0.4 + (i % 2) * Math.min(0.55, (d - b) * 0.15),
        f = A.haus(x, zz, a, b, { ueber: 0.2 }),
        h = 3.0 + R(65, i).r(0, 0.9) + kl * 0.06;
      pl.eck(x - a / 2 - 0.3, x + a / 2 + 0.3, zz - b / 2 - 0.3, zz + b / 2 + 1);
      y1 = Math.max(y1, huette(A, ctx, f, a, b, h, i, r, st, R));
      if (i === n >> 1) {
        A.platz(f, a, b);
        const p = f.p(0, 0, b / 2 + 0.8);
        g.out.door = [p[0], ctx.h(p[0], p[2]), p[2]];
      }
    }
  } else {
    // Runder gemauerter Ofen wie eine Flasche, daran ein offener Schuppen
    const Rk = clamp(Math.min(w * 0.24, bh * 0.52), 0.95, 1.75),
      sg = q.p([-1, 1]),
      x = -sg * (w / 2 - Rk - 0.45),
      zz = -d / 2 + Rk + 0.45,
      f = A.haus(x, zz, Rk * 1.8, Rk * 1.8, { stein: false }),
      bc = R(2).p(PAL.brick),
      H0 = 1.9,
      H1 = 3.1 + Rk * 1.1,
      m = P.polyMap(f, Rk, Rk * 0.98, H0, 0, 0),
      m2 = P.polyMap(f, Rk * 0.98, Rk * 0.36, H1 - H0, H0, 0);
    pl.eck(x - Rk - 0.3, x + Rk + 0.3, zz - Rk - 0.3, zz + Rk + 0.9);
    if (lo) {
      g.cyl(f, 0, -f.fall - 0.3, 0, Rk, Rk, H0 + f.fall + 0.3, 12, bc);
      g.cyl(f, 0, H0, 0, Rk, Rk * 0.36, H1 - H0, 12, bc);
    } else {
      P.masonry(g, m, m.L, -f.fall - 0.3, H0, bc, r, { row: 0.24, len: 0.44, seg: 0.6, tint: 0.35 });
      P.masonry(g, { ...m2, L: m2.L }, m2.L, 0, H1 - H0, bc, r, { row: 0.24, len: 0.5, seg: 0.6, tint: 0.35 });
      const kr = P.polyMap(f, Rk, Rk, 1, 0, 0);
      for (let i = 0; i < 14; i++) g.brick(kr, (i / 14) * kr.L + 0.01, ((i + 1) / 14) * kr.L - 0.01, H0 - 0.12, H0 + 0.08, -0.06, 0.12, P.stoneC(r, st.lt, 0.4));
      for (const y of [1.0]) g.cyl(f, 0, y, 0, Rk + 0.035, Rk + 0.03, 0.06, 18, IRON, 0, false);
      rauchloch(g, wallMap(f, -0.7, Rk, 0.7, Rk, 0), 0.7, 0.85, 1.3, r, st);
    }
    const t = f.sub(0, H1, 0);
    g.cyl(t, 0, -0.06, 0, Rk * 0.44, Rk * 0.42, 0.18, 10, RUSS);
    for (let i = 0; i < 5; i++) g.box(t.sub(0, 0, 0, i * 1.257), 0, 0.1, Rk * 0.34, 0.09, 0.34, 0.09, RUSS);
    P.coneRoof(g, t, 0.42, Rk * 0.72, Rk * 0.75, st.rk === 'stroh' ? 'schindel' : st.rk, st.rk === 'stroh' ? PAL.schindel[1] : st.rc, r);
    g.out.smoke.push(t.p(0.2, 0.35, Rk * 0.4), t.p(-Rk * 0.4, 0.4, 0), t.p(Rk * 0.3, 0.4, -Rk * 0.3));
    y1 = f.y + H1 + 0.9 + Rk * 0.75;
    // Schuppen: vorn offen, voller Fischstangen
    const L = clamp(w - Rk * 2 - 0.9, 1.6, 6.5),
      b = clamp(bh, 2, 3.4),
      sx = x + sg * (Rk + L / 2 - 0.15),
      sz = -d / 2 + b / 2 + 0.4,
      e = A.haus(sx, sz, L, b),
      H = 2.25,
      S = rectSides(e, L / 2, b / 2, 0),
      off = L > 3.6;
    pl.eck(sx - L / 2 - 0.3, sx + L / 2 + 0.3, sz - b / 2 - 0.3, sz + b / 2 + 0.9);
    A.platz(e, L, b);
    const teer = TEER[R(60).i(4)];
    waende(g, e, L, b, H, { ...st, wc: teer }, R, { mat: 'holz', fen: 0.5, nur: [0, 1, 1, 1], hit: ctx.hit });
    const u1 = off ? (sg > 0 ? 0 : L - 1.6) : 0,
      kl2 = off ? 1.6 : L;
    // geschlossene Kammer mit Tür, daneben die offene Halle
    const cu = sg > 0 ? L - kl2 : 0,
      c = { at: (u, v, o) => S[0].at(cu + u, v, o) };
    if (lo) g.hx(S[0], 0, L, 0, H, -0.1, 0, teer);
    else {
      P.boards(g, c, kl2, 0, H, [], teer, r);
      if (off) {
        const a0 = sg > 0 ? 0 : kl2,
          a1 = sg > 0 ? L - kl2 : L;
        g.quad(S[0].at(a0, 0, -b + 0.35), S[0].at(a1, 0, -b + 0.35), S[0].at(a1, H, -b + 0.35), S[0].at(a0, H, -b + 0.35), DARK);
        for (const [y, o] of [[H - 0.3, -0.35], [H - 0.3, -0.95], [1.3, -0.6]]) fischreihe(g, S[0].at(a0 + 0.1, y, o), S[0].at(a1 - 0.1, y, o), r, r.is(0.6) ? GOLDEN : SILBER);
        for (const u of [a0 + 0.08, (a0 + a1) / 2, a1 - 0.08]) g.hx(S[0], u - 0.08, u + 0.08, 0, H, -0.12, 0.04, vary(r, st.tc, 0.1));
        for (const u of [0.3, 0.7]) mini.barrel(g, e.sub(lerp(a0, a1, u) - L / 2, 0, b / 2 - 0.9), r);
      }
      g.hx(S[0], -0.05, L + 0.05, H - 0.16, H, -0.12, 0.08, vary(r, st.tc, 0.1));
    }
    A.tuer(S[0], cu + kl2 / 2, r, { w: 0.88, h: 1.85, arch: false });
    if (!lo) P.lantern(g, S[0], cu + kl2 / 2 + 0.62, 1.5, r);
    const RF = dach(g, e, L, b, H, st, R, { p: 0.7, ov: 0.45, mat: 'holz', pc: teer });
    y1 = Math.max(y1, e.y + RF.ridge);
    void u1;
  }
  // Steg an der Wasserseite
  const S0 = rectSides(new Frame(A.F0.x, 0, A.F0.z, A.F0.r), w / 2, d / 2, 0);
  if (nass) steg(A, ctx, S0[ws], S0[ws].L * nass.t, R(30), st);
  if (!lo) {
    const k = R(40),
      F = w * d;
    for (let i = 0, n = clamp(Math.round(F / 15), 1, 7); i < n; i++) {
      const L = k.r(1.5, 2.3);
      A.stell(k, L / 2 + 0.25, 0.5, (f) => gestell(g, f, L, k, k.is(0.5) ? SILBER : GOLDEN, i % 3 === 1));
    }
    A.stell(k, 0.75, 0.3, (f) => holzstoss(g, f, 1.3, 0.9, k));
    A.stell(k, 0.75, 0.42, (f) => {
      // Putztisch mit Fischen
      klotz(g, f, 0, 0.72, 0, 1.4, 0.07, 0.65, vary(k, PAL.wood[3], 0.1));
      for (const a of [-0.58, 0.58]) for (const b of [-0.22, 0.22]) klotz(g, f, a, -0.1, b, 0.08, 0.83, 0.08, vary(k, PAL.wood[1], 0.1));
      korb(g, f.sub(0.42, 0.79, 0), k, true);
      fischreihe(g, f.p(-0.6, 0.88, 0.36), f.p(0.2, 0.88, 0.36), k, SILBER, { s: 0.8 });
      g.box(f, -0.25, 0.8, 0, 0.34, 0.03, 0.05, hex(0xb9c0c4));
    });
    for (let i = 0; i < clamp(Math.round(F / 26), 1, 4); i++) A.stell(k, 0.4, 0.4, (f) => (i % 2 ? net(g, f, 0.4, k) : korb(g, f, k, true)));
    if (F > 45) A.stell(k, 0.75, 1.6, (f) => boot(g, f, k, true));
    kleinkram(A, g, k, clamp(Math.round(F / 34), 0, 5), ['barrel', 'crate', 'barrel']);
    A.stell(k, 0.25, 0.25, (f) => laternenpfahl(g, f, k, st.tc));
    void poller;
  }
  A.kahl(0, z + bh / 2 + 0.9, w * 0.8, 1.6, 'rgb(45,90,0)');
  g.out.top = y1;
  return g;
}
