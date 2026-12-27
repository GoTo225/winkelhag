// Imkerei: Bienenhaus, Bienenturm, Mauer mit Körben oder Bienenwagen, davor Blumenwiese, Honigschleuder und Kästen
import { boards } from './parts.js';
import { gaube } from './build2.js';
import { bottich, leiter } from './werk-teile.js';
import { grund, waende, dach, blumen, bienenkorb, laternenpfahl, beweglich, PAL, IRON, GOLD, DARK, FLOWERS, OBEN, WEISS, STROH, Frame, wallMap, rectSides, boxMap, K, M, P, mini, WL, hex, vary, rng, lerp, clamp, TAU, mixc, bar, klotz } from './weite-teile.js';
const FARBEN = [hex(0x3f7f9f), hex(0xe0a832), hex(0xb84a3c), hex(0x6a9a5c), hex(0xefe4c8), hex(0xd07f3a), hex(0x7a6ab0)],
  HONIG = hex(0xd98a12);
export const IMKER = [['haus', 'Bienenhaus'], ['turm', 'Bienenturm'], ['mauer', 'Körbe in Mauer'], ['wagen', 'Bienenwagen']];
// Bunter Kasten: Flugbrett, Flugloch, Zeichen, damit jedes Volk heimfindet. m: Fläche, vorn bei o
function kasten(g, m, u, v, b, h, o, r, c, tief = 0.4) {
  const mk = g.mk,
    k = vary(r, c, 0.08),
    hell = vary(r, c === FARBEN[4] ? FARBEN[r.i(3)] : WEISS, 0.06);
  g.mk = M.wood;
  g.hx(m, u - b / 2, u + b / 2, v, v + h, o - tief, o, k);
  if (!g.out.lo) {
    g.hx(m, u - b * 0.34, u + b * 0.34, v + 0.02, v + 0.055, o, o + 0.13, hell);
    g.mk = 0;
    g.hx(m, u - b * 0.24, u + b * 0.24, v + 0.065, v + 0.12, o - 0.02, o + 0.006, DARK);
    const z = r.i(4),
      y = v + h * 0.62,
      s = Math.min(b, h) * 0.2;
    if (z === 0) g.beam(m, u - s, y, u + s, y, s * 0.7, o, o + 0.012, hell);
    else if (z === 1) for (const e of [-1, 1]) g.beam(m, u - s, y - s * e * 0.8, u + s, y + s * e * 0.8, s * 0.45, o, o + 0.01 + e * 0.002, hell);
    else if (z === 2) g.arc(m, u, y, 0, s, 0, TAU, 8, o, o + 0.012, hell);
    else g.hq(m, u - s, u + s, u - 0.01, u + 0.01, y - s * 0.8, y + s, o, o + 0.012, hell);
  }
  g.mk = mk;
  (g.out.bienen ??= []).push([...m.at(u, v + 0.12, o + 0.15)]);
}
// Freistehender Kasten auf Beinen mit eigenem Dach
function beute(g, f, r, c, etagen = 1 + r.i(2)) {
  const b = 0.52,
    h = 0.4;
  for (const x of [-1, 1]) for (const z of [-1, 1]) klotz(g, f, x * 0.2, -0.15, z * 0.19, 0.07, 0.5, 0.07, vary(r, PAL.wood[1], 0.12));
  const m = wallMap(f, -b / 2, 0.25, b / 2, 0.25, 0);
  kasten(g, m, b / 2, 0.34, b, h, 0, r, c, 0.5);
  if (etagen > 1) klotz(g, f, 0, 0.34 + h, 0, b - 0.02, 0.3, 0.48, vary(r, r.p([c, WEISS]), 0.08));
  const y = 0.34 + h + (etagen > 1 ? 0.3 : 0),
    q = (x, k, z) => f.p(x, y + k, z),
    rot = vary(r, r.p([PAL.schindel[0], PAL.ziegel[0], PAL.schiefer[1]]), 0.1);
  for (const e of [-1, 1]) g.hex8([q(e * 0.36, -0.02, -0.34), q(e * 0.36, -0.02, 0.36), q(0, 0.18, 0.36), q(0, 0.18, -0.34), q(e * 0.36, 0.04, -0.34), q(e * 0.36, 0.04, 0.36), q(0, 0.24, 0.36), q(0, 0.24, -0.34)], rot);
  g.box(f, 0, y, 0, 0.3, 0.09, 0.44, c);
}
// Honigschleuder: Zuber mit Kurbel, die sich dreht, daneben Töpfe und Waben
function schleuder(g, ctx, f, r) {
  for (let i = 0; i < 3; i++) klotz(g, f.sub(Math.sin(i * 2.1) * 0.3, -0.1, Math.cos(i * 2.1) * 0.3, i * 2.1), 0, 0, 0, 0.1, 0.5, 0.1, vary(r, PAL.wood[1], 0.1));
  const e = f.sub(0, 0.38, 0);
  bottich(g, e, 0.42, 0.78, r, mixc(HONIG, DARK, 0.3), PAL.wood[2], { voll: 0.4 });
  klotz(g, e, 0, 0.8, 0, 1.02, 0.07, 0.11, vary(r, PAL.wood[0], 0.1));
  g.tube(e.p(0, 0.32, 0.42), e.p(0, 0.32, 0.6), 0.035, GOLD, 6);
  g.tube(e.p(0, 0.32, 0.58), e.p(0, 0.05, 0.6), 0.018, HONIG, 4);
  const krug = f.sub(0, 0, 0.62);
  g.cyl(krug, 0, 0, 0, 0.15, 0.19, 0.3, 9, vary(r, PAL.ziegel[2], 0.1));
  g.cyl(krug, 0, 0.29, 0, 0.16, 0.16, 0.02, 9, HONIG);
  beweglich(g, ctx, e.sub(0, 0.86, 0), (w, F) => {
    w.cyl(F, 0, 0, 0, 0.05, 0.05, 0.16, 7, IRON);
    w.tube(F.p(0, 0.13, 0), F.p(0.34, 0.15, 0), 0.02, IRON, 5);
    w.tube(F.p(0.34, 0.13, 0), F.p(0.34, 0.33, 0), 0.03, PAL.wood[0], 6);
    for (let i = 0; i < 4; i++) w.box(F.sub(0, -0.28, 0, (i * Math.PI) / 2), 0.2, 0, 0, 0.02, 0.24, 0.26, vary(r, STROH, 0.12));
  }, (me, t, dt) => (me.rotation.y += dt * 2.6 * Math.max(0.12, Math.sin(t * 0.31))));
}
// Tisch mit Honiggläsern, Waben und Rauchkanne
function honigtisch(g, f, r, L = 1.7) {
  klotz(g, f, 0, 0.74, 0, L, 0.07, 0.72, vary(r, PAL.wood[2], 0.1));
  for (const x of [-1, 1]) for (const z of [-1, 1]) klotz(g, f, x * (L / 2 - 0.1), -0.1, z * 0.27, 0.08, 0.85, 0.08, vary(r, PAL.wood[1], 0.1));
  g.quad(f.p(-0.36, 0.815, -0.37), f.p(0.36, 0.815, -0.37), f.p(0.36, 0.815, 0.37), f.p(-0.36, 0.815, 0.37), r.p([hex(0xb84a3c), hex(0x3f7f9f), WEISS]), 0, null, 0.3, OBEN);
  for (let i = 0; i < 9; i++) {
    const x = -L / 2 + 0.14 + (i * (L - 0.28)) / 8,
      z = r.r(-0.24, 0.2),
      h = r.r(0.12, 0.2);
    g.cyl(f, x, 0.81, z, 0.06, 0.06, h, 7, vary(r, HONIG, 0.2));
    g.cyl(f, x, 0.81 + h, z, 0.066, 0.05, 0.04, 7, r.p([WEISS, FARBEN[2], STROH]));
  }
  // Wabe im Rahmen
  g.box(f.sub(-0.1, 0.81, 0.18, 0.3), 0, 0, 0, 0.36, 0.26, 0.03, PAL.wood[2]);
  g.box(f.sub(-0.1, 0.81, 0.18, 0.3), 0, 0.03, 0, 0.3, 0.19, 0.045, HONIG);
}
export function imkerei(it, ctx) {
  const A = grund(it, ctx, 741, ['stroh', 'schindel', 'ziegel', 'schindel']),
    { g, R, st, w, d, lo, pl } = A,
    q = R(1),
    r = R(20),
    kl = Math.min(w, d),
    form = it.form || R(3).p(['haus', 'turm', 'mauer', 'wagen']);
  let y1 = 3;
  const zahl = R(4).i(7),
    farbe = (i, j) => FARBEN[(i * 2 + j * 3 + zahl) % 7];
  if (form === 'haus') {
    const L = clamp(w - 0.7, 2.5, 8.4),
      D = clamp(d * 0.36, 1.35, 2.5),
      hz = -d / 2 + D / 2 + 0.35,
      f = A.haus(0, hz, L, D, { ueber: 0.3 }),
      reihen = kl > 5 || q.is(0.4) ? 3 : 2,
      H = reihen * 0.74 + 0.35,
      kammer = L > 5.2 ? 1.35 : 0,
      sg = q.p([-1, 1]),
      x0 = -L / 2 + 0.12 + (sg < 0 ? kammer : 0),
      x1 = L / 2 - 0.12 - (sg > 0 ? kammer : 0),
      n = Math.max(3, Math.round((x1 - x0) / 0.66)),
      m = wallMap(f, -L / 2, D / 2, L / 2, D / 2, 0);
    pl.eck(-L / 2 - 0.3, L / 2 + 0.3, hz - D / 2 - 0.2, hz + D / 2 + 0.75);
    A.platz(f, L, D);
    waende(g, f, L, D, H, st, R, { mat: st.stone ? 'putz' : 'holz', nur: [0, 1, 1, 1], fen: 0.6, hit: ctx.hit });
    g.box(f, (x0 + x1) / 2, 0, D / 2 - 0.5, x1 - x0, H, 0.08, DARK);
    for (let j = 0; j < reihen; j++) {
      const v = 0.16 + j * 0.74;
      klotz(g, f, (x0 + x1) / 2, v - 0.07, D / 2 - 0.2, x1 - x0, 0.07, 0.6, vary(r, st.tc, 0.1));
      for (let i = 0; i < n; i++) kasten(g, m, L / 2 + lerp(x0, x1, (i + 0.5) / n), v, (x1 - x0) / n - 0.07, 0.6, 0, R(30, i, j), farbe(i, j));
    }
    for (const x of [-L / 2 + 0.07, x0 - 0.02, x1 + 0.02, L / 2 - 0.07]) klotz(g, f, x, -0.05, D / 2, 0.14, H + 0.05, 0.14, vary(r, st.tc, 0.1));
    if (kammer) {
      const u = sg > 0 ? L - kammer / 2 - 0.05 : kammer / 2 + 0.05,
        c = { ...m, L: kammer, at: (a, v, o) => m.at(u - kammer / 2 + a, v, o) };
      boards(g, c, kammer, 0, H, [], st.wc, R(31));
      A.tuer(m, u, r, { w: 0.86, h: Math.min(1.85, H - 0.2), arch: false });
    } else A.tuer(wallMap(f, (-sg * L) / 2, (sg * D) / 2, (-sg * L) / 2, (-sg * D) / 2, 0), D / 2, r, { w: 0.8, h: 1.7, arch: false });
    klotz(g, f, 0, H - 0.05, D / 2, L + 0.2, 0.16, 0.16, vary(r, st.tc, 0.1));
    const RF = dach(g, f, L, D, H + 0.1, st, R, { p: 0.95, ov: 0.55, hip: q.p([0, 0, 0.5]), mat: st.stone ? 'putz' : 'holz', pc: st.stone ? st.pc : st.wc });
    y1 = f.y + RF.ridge;
    // Zwerchgiebel mit großem Korb darauf: das Zeichen des Hauses
    const cw = Math.min(1.15, L * 0.22),
      cf = f.sub(((x0 + x1) / 2) * 0.6, 0, 0),
      ry = RF.ridge + 0.02;
    if (!lo) {
      const e = f.sub(cf === f ? 0 : ((x0 + x1) / 2) * 0.6, ry - 0.1, 0);
      klotz(g, e, 0, -0.35, 0, 0.5, 0.5, 0.5, vary(r, st.tc, 0.1));
      bienenkorb(g, e.sub(0, 0.15, 0), 1.25 + cw * 0.2, r, 1);
      y1 += 0.95;
      if (D > 1.7) for (const x of L > 6 ? [-L * 0.27, L * 0.27] : [L * 0.27 * -sg]) gaube(g, f, RF, x, 1, D / 2, st, R(41), ctx);
    }
    if (kl > 4.6) {
      const e = A.on(sg * (L / 2 - 0.2), hz + D / 2 + 0.85);
      laternenpfahl(g, e, r, st.tc);
    }
  } else if (form === 'turm') {
    // Achteck mit Kästen rundum in zwei Reihen, oben eine Laterne aus Holz
    const Rr = clamp(kl * 0.25, 0.95, 1.7),
      px = w > d * 1.3 ? q.p([-1, 1]) * w * 0.16 : 0,
      pz = -d / 2 + Rr + 0.75,
      f = A.haus(px, pz, Rr * 1.9, Rr * 1.9, { stein: false, ueber: 0.42 }),
      a = Rr * Math.cos(Math.PI / 8),
      sb = 2 * Rr * Math.sin(Math.PI / 8),
      reihen = 2 + +(kl > 5.5),
      H = reihen * 0.72 + 0.3;
    pl.eck(px - Rr - 0.7, px + Rr + 0.7, pz - Rr - 0.7, pz + Rr + 0.9);
    A.platz(f, Rr * 2, Rr * 2);
    g.cyl(f, 0, -f.fall - 0.4, 0, Rr * 1.02, Rr * 1.02, f.fall + 0.36, 8, vary(r, st.sc, 0.1).map((v) => v * 0.8));
    for (let s = 0; s < 8; s++) {
      const e = f.sub(0, 0, 0, (s * TAU) / 8 + 0.0001),
        m = wallMap(e, -sb / 2, a, sb / 2, a, 0);
      if (!lo) P.stone(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.16) }, sb, -f.fall - 0.4, 0.02, [], st.sc, R(32, s), { row: 0.3 });
      klotz(g, e, 0, -0.04, a, sb + 0.16, 0.08, 0.5, vary(r, st.wc, 0.1));
      if (s === 0) {
        g.box(e, 0, 0, a * 0.5, sb, H, 0.05, DARK);
        A.tuer(m, sb / 2, r, { w: Math.min(0.72, sb - 0.2), h: 1.72, arch: false, vor: 0.18 });
        g.hx(m, 0, sb, 1.9, H, -0.1, 0, vary(r, st.wc, 0.1));
      } else
        for (let j = 0; j < reihen; j++) {
          g.hx(m, 0, sb, 0.04 + j * 0.72, 0.1 + j * 0.72, -0.4, 0.05, vary(r, st.tc, 0.1));
          if (sb > 1) for (const k of [0, 1]) kasten(g, m, sb * (0.27 + k * 0.46), 0.1 + j * 0.72, sb * 0.42, 0.6, 0, R(30, s * 2 + k, j), farbe(s + k * 3, j));
          else kasten(g, m, sb / 2, 0.1 + j * 0.72, sb - 0.22, 0.6, 0, R(30, s, j), farbe(s, j));
        }
      const p = f.p(Math.sin((s + 0.5) * 0.7854) * Rr, 0, Math.cos((s + 0.5) * 0.7854) * Rr);
      klotz(g, new Frame(p[0], p[1], p[2], f.r + (s + 0.5) * 0.7854), 0, -0.05, 0, 0.13, H + 0.1, 0.13, vary(r, st.tc, 0.1));
    }
    P.coneRoof(g, f, H, Rr * 1.42, Rr * 1.05 + 0.35, st.rk, st.rc, r, { poly: 8, fl: 0.1 });
    // Aufsatz mit Fenstern und Korbdach
    const y = H + Rr * 0.62 + 0.3,
      l = Rr * 0.48;
    g.cyl(f, 0, y, 0, l, l * 0.94, 0.75, 8, st.pc);
    if (!lo) {
      for (let s = 0; s < 8; s++) {
        const e = f.sub(0, y, 0, (s * TAU) / 8);
        if (s % 2) g.box(e, 0, 0.18, l * 0.9, l * 0.42, 0.42, 0.08, hex(0xffc868), K.glow);
        klotz(g, f.sub(0, y, 0, ((s + 0.5) * TAU) / 8), 0, 0, l * 0.97, 0.08, 0.78, 0.08, vary(r, st.tc, 0.1));
      }
      bienenkorb(g, f.sub(0, y + 0.72, 0), l * 3.5, r, 1);
    }
    y1 = f.y + y + 0.75 + l * 2.2;
  } else if (form === 'mauer') {
    // Trockenmauer mit Nischen im Winkel, in der Ecke eine runde Hütte mit Strohkegel
    const sg = q.p([-1, 1]),
      Rh = clamp(kl * 0.2, 0.85, 1.35),
      hx = sg * (w / 2 - Rh - 0.3),
      hz = -d / 2 + Rh + 0.35,
      f = A.haus(hx, hz, Rh * 1.8, Rh * 1.8, { stein: false, ueber: 0.1 }),
      Hh = 2.05;
    pl.eck(hx - Rh - 0.3, hx + Rh + 0.3, hz - Rh - 0.3, hz + Rh + 0.8);
    A.platz(f, Rh * 2, Rh * 2);
    const rm = P.polyMap(f, Rh, Rh * 0.96, Hh, 0, 0);
    if (lo) g.cyl(f, 0, -f.fall - 0.3, 0, Rh, Rh, Hh + f.fall + 0.3, 12, st.sc);
    else P.masonry(g, rm, rm.L, -f.fall - 0.3, Hh, st.sc, R(33), { row: 0.3, len: 0.5, seg: 0.6 });
    const tm = wallMap(f, -0.8, Rh * 0.97, 0.8, Rh * 0.97, 0);
    A.tuer(tm, 0.8, r, { w: 0.82, h: 1.65 });
    P.coneRoof(g, f, Hh - 0.12, Rh * 1.42, Rh * 1.75, it.roof || 'stroh', it.roof ? st.rc : PAL.stroh[R(34).i(5)], r);
    y1 = f.y + Hh + Rh * 1.75;
    // Mauerstücke: hinten entlang und an der Seite nach vorn
    const T = 0.62,
      H = 1.95,
      stuecke = [[-sg * (w / 2 - 0.2), -d / 2 + 0.55, hx - sg * (Rh - 0.05), -d / 2 + 0.55]];
    if (d > 4.4) stuecke.push([hx + sg * (Rh - T / 2) * 0.55, hz + Rh - 0.05, hx + sg * (Rh - T / 2) * 0.55, Math.min(d / 2 - 0.3, hz + Rh + 4.5)]);
    stuecke.forEach(([ax, az, bx, bz], i) => {
      const lang = Math.hypot(bx - ax, bz - az),
        stk = Math.max(1, Math.round(lang / 4.5));
      if (lang < 0.9) return;
      // Nischen schauen in den Hof
      const dreh = i ? (sg > 0 ? -Math.PI / 2 : Math.PI / 2) : 0;
      for (let k = 0; k < stk; k++) {
        const t = (k + 0.5) / stk,
          l = lang / stk,
          x = lerp(ax, bx, t),
          z = lerp(az, bz, t),
          e = A.haus(x, z, l, T, { rot: dreh, ueber: 0.02 }),
          m = wallMap(e, -l / 2, T / 2, l / 2, T / 2, 0),
          b = wallMap(e, l / 2, -T / 2, -l / 2, -T / 2, 0),
          n = Math.max(1, Math.floor(l / (lang > 9 ? 1.5 : 1.02))),
          op = [...Array(n)].map((_, j) => ({ u: ((j + 0.5) * l) / n, v: 0.62, w: 0.74, h: 0.92, arch: true }));
        pl.eck(x - (i ? T : l) / 2 - 0.1, x + (i ? T : l) / 2 + 0.1, z - (i ? l : T) / 2 - 0.1, z + (i ? l : T) / 2 + (i ? 0.1 : 0.6));
        if (lo) g.box(e, 0, 0, 0, l, H, T, st.sc);
        else {
          P.stone(g, m, l, 0, H, op, st.sc, R(35, i, k), { t: 0.12 });
          P.stone(g, b, l, 0, H, [], st.sc, R(36, i, k), { t: 0.12 });
          for (const [p, s] of [[wallMap(e, l / 2, T / 2, l / 2, -T / 2, 0), 1], [wallMap(e, -l / 2, -T / 2, -l / 2, T / 2, 0), 0]]) if ((s && k === stk - 1) || (!s && !k)) P.stone(g, p, T, 0, H, [], st.sc, R(37, i, k, s), { t: 0.12 });
          g.box(e, 0, 0, -0.12, l - 0.05, H, 0.2, st.sc.map((v) => v * 0.4));
          for (const o of op) {
            P.mkArch(o.w).ring(g, m, o.u, o.v + o.h - o.w / 2, 0.17, -0.12, 0.05, () => P.stoneC(r, st.lt, 0.5));
            g.brick(m, o.u - 0.5, o.u + 0.5, o.v - 0.13, o.v, -0.55, 0.09, P.stoneC(r, st.lt, 0.5));
            bienenkorb(g, e.sub(o.u - l / 2, o.v, 0.08), 0.92, r);
            (g.out.bienen ??= []).push(m.at(o.u, o.v + 0.1, 0.25));
          }
        }
        dach(g, e, l, T, H + 0.02, st, R, { nr: 5 + i * 4 + k, p: 0.75, ov: 0.2, ox: 0.05, sag: 0, mat: 'stein', pc: st.sc });
      }
    });
    laternenpfahl(g, A.on(hx - sg * (Rh + 0.45), hz + Rh + 0.35), r, st.tc);
  } else {
    // Bienenwagen: gewölbtes Dach, vorn die Kästen, am Ende Tür mit Treppe
    const L = clamp(Math.max(w, 3.6) * 0.66, 2.7, 5.2),
      B = 1.75,
      zwei = d > 7.5 || w > 11;
    for (let k = 0; k < (zwei ? 2 : 1); k++) {
      const rot = k ? (w > 11 ? 0.35 : 1.2) : R(38).r(-0.12, 0.12),
        x = zwei && w > 11 ? (k ? 1 : -1) * w * 0.24 : k ? w * 0.18 : 0,
        z = k && w <= 11 ? 1.3 : -d / 2 + 1.55,
        gd = A.on(x, z, rot),
        [, hoch] = A.spanne(x, z, L, B, rot),
        f = new Frame(gd.x, Math.max(hoch, WL + 0.1) + 0.62, gd.z, gd.r),
        H = 1.72,
        m = wallMap(f, -L / 2, B / 2, L / 2, B / 2, 0),
        c = k ? st.pt : R(39).p(PAL.paint),
        n = Math.round(L / 0.62);
      pl.eck(x - L / 2 - 0.9, x + L / 2 + 0.9, z - (k ? L / 2 : B / 2) - 0.3, z + (k ? L / 2 : B / 2) + 0.7);
      if (!k) A.platz(f, L, B);
      const wm = rectSides(f, L / 2, B / 2, 0);
      for (const s of [1, 2, 3]) boards(g, wm[s], wm[s].L, 0, H, [], vary(r, c, 0.05), R(40, k, s), { w: 0.2 });
      g.box(f, 0, 0, B / 2 - 0.45, L - 0.1, H, 0.06, DARK);
      klotz(g, f, 0, -0.14, 0, L + 0.1, 0.14, B + 0.08, vary(r, st.tc, 0.1));
      for (let j = 0; j < 2; j++) {
        klotz(g, f, 0, 0.02 + j * 0.8, B / 2 - 0.2, L, 0.07, 0.46, vary(r, st.tc, 0.1));
        for (let i = 0; i < n; i++) kasten(g, m, ((i + 0.5) * L) / n, 0.1 + j * 0.8, L / n - 0.08, 0.64, 0, R(30, i, j + k * 5), farbe(i + k, j));
      }
      for (const a of [-L / 2, L / 2]) for (const b of [-B / 2, B / 2]) klotz(g, f, a, -0.05, b, 0.11, H + 0.05, 0.11, vary(r, WEISS, 0.05));
      // Räder und Deichsel, unten bis auf die Wiese
      for (const a of [-L * 0.32, L * 0.32])
        for (const b of [-1, 1]) {
          const p = f.p(a, 0, b * (B / 2 - 0.02)),
            y = ctx.h(p[0], p[2]);
          mini.wheel(g, new Frame(p[0], Math.max(y - 0.02, f.y - 0.95), p[2], f.r), r, 0.46);
          g.tube(f.p(a, -0.17, 0), f.p(a, -0.17, b * (B / 2)), 0.05, IRON, 5);
        }
      const de = f.p(-L / 2 - 1.35, 0, 0);
      bar(g, f.p(-L / 2, -0.12, 0), [de[0], ctx.h(de[0], de[2]) + 0.12, de[2]], 0.09, vary(r, st.tc, 0.1));
      // Tonnendach aus Brettern
      const N = lo ? 4 : 9,
        P1 = (i, o) => ((a) => [Math.sin(a) * (B / 2 + 0.24 + o), H - 0.02 + (Math.cos(a) - 0.18) * (0.72 + o)])(lerp(-1.4, 1.4, i / N)),
        dc = it.roof ? st.rc : r.p([PAL.schiefer[1], PAL.ziegel[0], PAL.schindel[1], PAL.schiefer[0]]),
        mk = g.mk;
      g.mk = M.wood;
      for (let i = 0; i < N; i++) {
        const [a, b, e, h] = [P1(i, 0), P1(i + 1, 0), P1(i, 0.05), P1(i + 1, 0.05)],
          X = L / 2 + 0.32 + (i % 2) * 0.03;
        g.hex8([f.p(-X, a[1], a[0]), f.p(X, a[1], a[0]), f.p(X, b[1], b[0]), f.p(-X, b[1], b[0]), f.p(-X, e[1], e[0]), f.p(X, e[1], e[0]), f.p(X, h[1], h[0]), f.p(-X, h[1], h[0])], vary(r, dc, 0.12));
        if (i < N) for (const s of [-1, 1]) g.quad(f.p((s * L) / 2, H - 0.05, a[0]), f.p((s * L) / 2, H - 0.05, b[0]), f.p((s * L) / 2, Math.max(b[1], H - 0.04), b[0]), f.p((s * L) / 2, Math.max(a[1], H - 0.04), a[0]), vary(r, c, 0.06), 0, f.p(0, H, 0));
      }
      g.mk = mk;
      const tm = wm[1];
      P.door(g, tm, B / 2, r, { w: 0.72, h: 1.62, arch: false, step: false, paint: st.wc, frame: WEISS });
      if (!lo) {
        const p = tm.at(B / 2, 0, 0.95),
          y = ctx.h(p[0], p[2]);
        leiter(g, [p[0], y, p[2]], tm.at(B / 2, 0.02, 0.1), r, 0.6);
        if (!k) g.out.door = [p[0], y, p[2]];
        P.lantern(g, tm, 0.24, 1.25, r);
        g.tube(f.p(L * 0.28, H + 0.4, -0.3), f.p(L * 0.28, H + 1.25, -0.3), 0.07, IRON, 7);
        g.cyl(f, L * 0.28, H + 1.25, -0.3, 0.14, 0.02, 0.14, 7, IRON);
        if (!k) g.out.smoke.push(f.p(L * 0.28, H + 1.35, -0.3));
        P.win(g, wm[2], L * 0.35, 0.65, 0.6, 0.6, r, { frame: WEISS });
      }
      y1 = Math.max(y1, f.y + H + (lo ? 0.7 : 1.4));
    }
  }
  // Davor: Schleuder, Honigtisch, Kästen auf der Wiese, Körbe auf der Bank
  const v = R(50),
    vorn = [-w / 2, w / 2, -d * 0.1, d / 2];
  if (!lo) {
    const wo = pl.such(v, 0.62, 0.8, vorn) || pl.such(v, 0.62, 0.8);
    if (wo) {
      schleuder(g, ctx, A.on(wo[0], wo[1], v.r(-0.4, 0.4)), v);
      A.kahl(wo[0], wo[1] + 0.2, 1.3, 1.5);
    }
    const t = pl.such(v, 0.95, 0.5, vorn);
    if (t) honigtisch(g, A.on(t[0], t[1], v.r(-0.2, 0.2)), v);
    const k = clamp(Math.round((w * d) / 11), 1, 12);
    for (let i = 0; i < k; i++) {
      const e = R(51, i);
      if (i % 3 === 2)
        A.stell(e, 0.95, 0.45, (f) => {
          klotz(g, f, 0, 0.36, 0, 1.8, 0.07, 0.5, vary(e, PAL.wood[2], 0.1));
          for (const x of [-0.75, 0, 0.75]) klotz(g, f, x, -0.15, 0, 0.09, 0.52, 0.4, vary(e, PAL.wood[1], 0.1));
          for (const x of [-0.58, 0, 0.58]) {
            bienenkorb(g, f.sub(x, 0.43, 0, e.r(-0.2, 0.2)), e.r(0.72, 0.9), e);
            (g.out.bienen ??= []).push(f.p(x, 0.55, 0.5));
          }
        });
      else A.stell(e, 0.42, 0.45, (f) => beute(g, f, e, farbe(i, e.i(4))));
    }
  }
  const dr = g.out.door;
  // Tritt zur Tür frei halten, sonst blüht es überall
  const tl = A.F0,
    [tx, tz] = [(dr[0] - tl.x) * tl.c - (dr[2] - tl.z) * tl.s, (dr[0] - tl.x) * tl.s + (dr[2] - tl.z) * tl.c];
  if (d / 2 - tz > 0.4) A.pfad([[tx, tz], [tx * 0.6, d / 2 + 0.3]], 0.75);
  blumen(g, A, R(52), Math.min(620, Math.round(w * d * 7)), (x, z) => pl.frei(x, z, 0.05) && Math.abs(x - lerp(tx, tx * 0.6, clamp((z - tz) / Math.max(0.1, d / 2 - tz)))) > (z > tz ? 0.4 : 0));
  g.out.bienen = (g.out.bienen || []).filter((_, i, l) => i % Math.max(1, Math.ceil(l.length / 7)) === 0).map((p, i) => [...p, ...((o) => [o[0], o[2]])(A.F0.p((((i * 0.37 + 0.2) % 1) - 0.5) * w * 0.9, 0, d * (0.05 + 0.4 * ((i * 0.61) % 1))))]);
  g.out.top = y1;
  return g;
}
