// Denkmäler: Reiter, Helden, Säulen, Obelisk, Löwe, Bildstock.
import { hex, vary, rng, lerp, TAU, mixc } from './util.js';
import * as Z from './zierde-teile.js';
import { statue } from './zierde-brunnen.js';
const { P, PAL, IRON, GOLD, dreh, ast, steinig, mal } = Z;
export const DENKMAL = [['reiter', 'Reiter'], ['held', 'Standbild'], ['saeule', 'Säule'], ['obelisk', 'Obelisk'], ['loewe', 'Löwe'], ['bildstock', 'Bildstock']];
// Sockel aus Stufen, Quadern und Gesimsen, mit Tafel. n = Ecken (4 rechteckig mit w, d)
function sockel(g, f, w, d, h, ns, tief, c, r, { tafel = 1, rund = 0, au = GOLD, eck = 1 } = {}) {
  const y = ns * 0.17;
  if (rund) {
    Z.stufen(g, f, w / 2 + 0.16, ns, tief, c, r, { b: 0.34 });
    const m = P.polyMap(f, w / 2, w / 2, 1, y, rund === 8 ? 8 : 0);
    P.stone(g, m, m.L, 0, h - 0.16, [], c, r, { t: 0.3, row: 0.36, len: 0.7, rough: 0.35 });
    dreh(g, f, [[w / 2 + 0.1, y], [w / 2 + 0.1, y + 0.12], [w / 2 + 0.02, y + 0.2]], 24, mal(c, 1.05));
    dreh(g, f, [[w / 2, y + h - 0.2], [w / 2 + 0.13, y + h - 0.1], [w / 2 + 0.13, y + h], [0, y + h]], 24, mal(c, 1.08));
  } else {
    // Stufen aus einzelnen Blöcken
    for (let i = 0; i < ns; i++) {
      const q = (ns - i) * 0.34 - 0.06;
      for (const m of rect(f, w / 2 + q, d / 2 + q)) {
        const N = Math.max(2, Math.round(m.L / 0.7));
        for (let k = 0; k < N; k++) g.brick(m, (m.L * k) / N, (m.L * (k + 1)) / N, i ? i * 0.17 - 0.04 : tief - 0.2, (i + 1) * 0.17 + r() * 0.01, -0.5, r() * 0.018, P.stoneC(r, c, 0.7));
      }
    }
    for (const [i, m] of rect(f, w / 2, d / 2, y).entries()) {
      P.stone(g, m, m.L, 0.1, h - 0.14, [], c, r, { t: 0.3, row: 0.4, len: 0.9, rough: 0.25 });
      if (eck) P.quoins(g, m, 0, 1, 0.14, h - 0.16, c, r, { h: 0.3, w: [0.16, 0.26], o1: 0.075 }), P.quoins(g, m, m.L, -1, 0.14, h - 0.16, c, r, { h: 0.3, w: [0.16, 0.26], o1: 0.075 });
      if (tafel && i % 2 === 0) {
        g.hx(m, m.L * 0.2, m.L * 0.8, h * 0.3, h * 0.74, 0.02, 0.09, mal(c, 0.8));
        g.hx(m, m.L * 0.23, m.L * 0.77, h * 0.33, h * 0.71, 0.08, 0.1, hex(0x59605a));
        for (let k = 0; k < 3; k++) for (let u = 0.28; u < 0.7; ) {
          const l = r.r(0.03, 0.1);
          g.hx(m, m.L * u, m.L * Math.min(0.73, u + l), h * (0.62 - k * 0.1), h * (0.655 - k * 0.1), 0.1, 0.11, au);
          u += l + 0.025;
        }
      } else if (tafel) Z.wappen(g, m, m.L / 2, h * 0.52, Math.min(0.5, m.L * 0.5), h * 0.46, r, r.p(PAL.paint), au);
    }
    steinig(g, () => {
      for (const [e, v, k] of [[0.1, y, 0.13], [0.05, y + 0.13, 0.06], [0.06, y + h - 0.17, 0.05], [0.13, y + h - 0.12, 0.12]]) g.box(f, 0, v, 0, w + 2 * e, k, d + 2 * e, P.stoneC(r, mal(c, 1.05), 0.3));
    });
  }
  return y + h;
}
const rect = (f, a, b, y = 0) => [Z.wallMap(f, -a, b, a, b, y), Z.wallMap(f, a, b, a, -b, y), Z.wallMap(f, a, -b, -a, -b, y), Z.wallMap(f, -a, -b, -a, b, y)];
export function denkmal(it, ctx) {
  const g = new ctx.G(it.seed),
    S = Z.stil(it),
    r = rng(it.seed, 54),
    so = Z.sorte(it, DENKMAL),
    B = Z.boden(it, ctx, 1.8),
    f = B.f,
    c = S.sc,
    fig = it.ma === 'stein' ? mal(c, 1.15) : it.ma === 'gold' ? GOLD : it.ma === 'bronze' ? Z.BRONZE : r.p([Z.BRONZE, hex(0x6b5a40), mal(c, 1.15), hex(0x5f8878), hex(0xd8d2c4)]),
    au = r.is(0.7) ? GOLD : mal(fig, 1.3);
  let oben;
  if (so === 'reiter') {
    const ns = 2 + r.i(2),
      h = r.r(1.1, 1.9),
      rund = r.is(0.25),
      y = sockel(g, f, rund ? 2.5 : 1.35, 2.7, h, ns, B.tief, c, r, { au, rund: rund ? 8 : 0 }),
      F = f.sub(0, y, rund ? 0 : -0.1),
      pose = r.p([0, 1, 1, 1, 2]);
    // Bronzeplatte unter den Hufen
    g.box(F, 0, 0, 0.05, 0.9, 0.07, rund ? 1.9 : 2.3, mal(fig, 0.8));
    const s = 1,
      p = Z.pferd(g, F.sub(0, 0.07, 0), s, fig, r, { pose, decke: r.is(0.6) ? (fig === Z.BRONZE ? mal(fig, 1.15) : mal(fig, 0.86)) : null, au });
    if (pose === 2) ast(g, F, [[0, 0.02, -1.35, 0.1], [0, 0.35, -1.42, 0.08], [0.02, 0.75, -1.38, 0.06]], 6, mal(fig, 0.85));
    // Reiter im Sattel
    const k = r.i(4),
      re = [[0.34, 1.62, 0.22], [0.4, 1.2, 0.2], [0.3, 1.15, 0.3], [0.38, 1.72, 0.1]][k],
      li = [-0.12, 1.02, 0.3],
      R = { x: p.x, y: p.y, z: p.z, r: p.r, p: (X, Y, W) => p.p(X, 0.74 + Y * 0.92, W * 0.92 - 0.06) };
    ast(g, p, [[0, 1.62, -0.36, 0.2, 0.05], [0, 1.6, -0.1, 0.2, 0.06], [0, 1.66, 0.12, 0.16, 0.06]], 8, mal(fig, 0.78));
    Z.mensch(g, R, 1, vary(r, fig, 0.04), r, { sitz: 1, kl: 'ruestung', kopf: r.p(['helm', 'krone', 'bart', 'hut']), re, li, gold: au, mantel: r.is(0.75) ? 1 : 0 });
    dreh(g, R, [[0.24, 0.9], [0.2, 0.98], [0.165, 1.06]], 10, fig, { qz: 0.85 });
    for (const e of [-1, 1]) ast(g, p, [[e * 0.1, 1.66, -0.04, 0.13], [e * 0.31, 1.52, 0.14, 0.115], [e * 0.37, 1.22, 0.24, 0.085], [e * 0.37, 0.92, 0.12, 0.062], [e * 0.37, 0.84, 0.12, 0.05], [e * 0.38, 0.8, 0.26, 0.05, 0.035]], 7, vary(r, fig, 0.05));
    Z.inHand(g, R, ['schwert', 'fahne', 'stab', 'schwert'][k] === 'stab' ? 'kranz' : ['schwert', 'fahne', '', 'schwert'][k], re, fig, r, au);
    oben = y + (pose === 2 ? 3.4 : 3);
  } else if (so === 'held') {
    const ns = 1 + r.i(3),
      rund = r.p([0, 0, 8, 1]),
      w = r.r(1.05, 1.35),
      h = r.r(1.0, 1.7),
      y = sockel(g, f, w, w, h, ns, B.tief, c, r, { au, rund }),
      s = r.r(1.15, 1.45),
      n = r.is(0.22) ? 2 : 1;
    dreh(g, f, [[0.5, y], [0.46, y + 0.1], [0, y + 0.1]], n === 2 ? 12 : 8, mal(fig, 0.85));
    if (n === 1) {
      statue(g, f.sub(0, y + 0.1, 0), s, fig, r, it.fi, au);
      // Hund, Schild oder Helm zu Füßen
      if (r.is(0.4)) Z.loewe(g, f.sub(0.42, y + 0.02, 0.1, 0.3), 0.36, fig, r);
    } else for (const e of [-1, 1]) statue(g, f.sub(e * 0.3, y + 0.1, 0, e * 0.35), s * 0.85, fig, r, undefined, au);
    // Eckfiguren oder Ketten
    if (r.is(0.55)) kette(g, B, w / 2 + 0.34 * ns + 0.5, r, S);
    oben = y + 2 * s;
  } else if (so === 'saeule') {
    const ns = 2 + r.i(2),
      w = r.r(0.95, 1.2),
      y = sockel(g, f, w, w, r.r(0.7, 1.1), ns, B.tief, c, r, { au, tafel: 1, rund: r.p([0, 0, 8]) }),
      H = r.r(2.8, 4.4),
      v = r.r(0.25, 0.31),
      art = r.i(4),
      c2 = mixc(c, PAL.stone[2], 0.4);
    dreh(g, f, [[v * 1.5, y], [v * 1.55, y + 0.09], [v * 1.2, y + 0.15], [v * 1.3, y + 0.22]], 16, mal(c2, 1.06));
    const a = y + 0.22,
      b = y + H;
    if (art === 0) dreh(g, f, [[v, a], [v * 1.02, lerp(a, b, 0.4)], [v * 0.84, b]], 20, (i, j) => mal(c2, j % 2 ? 0.85 : 1.08), { falt: 0.05, nf: 10 });
    else if (art === 1) {
      // Bilderband windet sich um den Schaft
      dreh(g, f, [[v * 0.94, a], [v * 0.84, b]], 16, c2);
      const N = 74;
      for (let i = 0; i < N; i++) {
        const t = i / N,
          q = (u, o, dy) => ((A, R) => f.p(Math.sin(A) * R, lerp(a, b - 0.25, u) + dy, Math.cos(A) * R))(u * TAU * 4.6, v * (0.95 - 0.1 * u) + o);
        g.hex8([q(t, 0, 0), q(t + 1 / N, 0, 0), q(t + 1 / N, 0, 0.3), q(t, 0, 0.3), q(t, 0.035, 0), q(t + 1 / N, 0.035, 0), q(t + 1 / N, 0.035, 0.3), q(t, 0.035, 0.3)], vary(r, mal(c2, 1.05), 0.08));
        if (i % 2) ast(g, { p: (x, h2, z) => q(t + x, 0.03 + z, h2) }, [[0.004, 0.04, 0, 0.05, 0.03], [0.004, 0.17, 0.005, 0.045, 0.03], [0.004, 0.24, 0.005, 0.03]], 5, mal(c2, 1.18));
      }
    } else if (art === 2) {
      const N = 18;
      dreh(g, f, Array.from({ length: N + 1 }, (_, i) => [v * (i % 2 ? 0.88 : 1.02) * lerp(1, 0.86, i / N), lerp(a, b, i / N)]), 12, (i, j) => mal(c2, (i + j) % 3 ? 1.06 : 0.84));
    } else {
      // aus Trommeln, mit Schildern behängt
      const N = Math.round((b - a) / 0.42);
      for (let i = 0; i < N; i++) g.cyl(f, 0, lerp(a, b, i / N), 0, v * lerp(1, 0.84, i / N), v * lerp(1, 0.84, (i + 1) / N) - 0.006, (b - a) / N - 0.012, 14, P.stoneC(r, c2, 0.4), 0, false);
      for (let i = 0; i < 6; i++) {
        const A = i * 1.05,
          e = f.sub(Math.sin(A) * v * 0.96, lerp(a, b, 0.24 + (i % 3) * 0.24), Math.cos(A) * v * 0.96, A);
        Z.wappen(g, { at: (u, t, o) => e.p(u, t, o) }, 0, 0, 0.28, 0.38, r, r.p(PAL.paint), GOLD);
      }
    }
    dreh(g, f, [[v * 0.86, b - 0.02], [v * 1.02, b + 0.05], [v * 1.02, b + 0.09], [v * 1.5, b + 0.27], [v * 1.72, b + 0.3], [v * 1.72, b + 0.4], [0, b + 0.4]], 16, (i, j) => mal(c2, i === 2 && j % 2 ? 0.84 : 1.06), { falt: 0.02, nf: 8 });
    for (let i = 0; i < 8; i++) {
      const A = (i / 8) * TAU;
      ast(g, f, [[Math.sin(A) * v, b + 0.07, Math.cos(A) * v, 0.05], [Math.sin(A) * v * 1.35, b + 0.22, Math.cos(A) * v * 1.35, 0.045], [Math.sin(A) * v * 1.7, b + 0.24, Math.cos(A) * v * 1.7, 0.015]], 5, mal(c2, 1.14));
    }
    const T = f.sub(0, b + 0.4, 0, r.r(-0.5, 0.5)),
      e = r.i(4);
    if (e === 0) Z.adler(g, T, 1.15, au, r);
    else if (e === 1) Z.loewe(g, T, 0.75, fig, r);
    else if (e === 2) statue(g, T, 0.95, fig, r, undefined, au);
    else {
      // Schale mit ewigem Licht
      dreh(g, T, [[0.16, 0], [0.08, 0.14], [0.3, 0.34], [0.36, 0.42], [0.3, 0.42], [0.24, 0.34], [0, 0.32]], 14, mal(fig, 0.95));
      for (let i = 0; i < 12; i++) g.leaf(T.p(r.r(-0.14, 0.14), 0.44 + r() * 0.24, r.r(-0.14, 0.14)), 0.2, [0, 1, 0], r.p([hex(0xffa028), hex(0xff6a12), hex(0xffd45a)]), Z.K.fire);
      g.out.lamps.push([f.x, f.z, 5, f.y + b + 0.9]);
    }
    if (r.is(0.4)) kette(g, B, w / 2 + 0.34 * ns + 0.5, r, S);
    oben = b + 1.6;
  } else if (so === 'obelisk') {
    const ns = 2 + r.i(2),
      w = r.r(0.85, 1.05),
      y = sockel(g, f, w, w, r.r(0.75, 1.15), ns, B.tief, c, r, { au }),
      H = r.r(3.0, 4.6),
      a = w * 0.33;
    // vier Kugeln oder Löwen tragen den Schaft
    const lo = r.is(0.4);
    for (const x of [-1, 1]) for (const z of [-1, 1]) lo ? Z.loewe(g, f.sub(x * a * 0.95, y, z * a * 0.95, Math.atan2(x, z)), 0.26, au, r) : g.sphere(f.p(x * a * 0.78, y + 0.09, z * a * 0.78), 0.1, 0.1, 0.1, au, 0, 8, 6);
    const y0 = y + 0.17,
      N = Math.round(H / 0.55),
      B2 = (v) => lerp(a, a * 0.6, v);
    for (let i = 0; i < N; i++) {
      const [p, q] = [B2(i / N), B2((i + 1) / N)],
        [v0, v1] = [y0 + (H * i) / N, y0 + (H * (i + 1)) / N - 0.012];
      steinig(g, () => g.hex8([[-p, v0, p], [p, v0, p], [q, v1, q], [-q, v1, q], [-p, v0, -p], [p, v0, -p], [q, v1, -q], [-q, v1, -q]].map((e) => f.p(...e)), P.stoneC(r, mal(c, 1.04), 0.45)));
      // eingehauene Zeichen
      if (i && i < N - 1)
        for (const [s, m] of [[0, (u, t, o) => f.p(u, t, lerp(p, q, 0.5) + o)], [1, (u, t, o) => f.p(lerp(p, q, 0.5) + o, t, -u)]]) {
          const M2 = { at: m },
            k = (i + s * 2 + (it.seed % 5)) % 5,
            v = (v0 + v1) / 2;
          if (k === 0) g.arc(M2, 0, v, 0.05, 0.085, 0, TAU, 9, -0.02, 0.022, mal(c, 0.66));
          else if (k === 1) g.beam(M2, -0.1, v - 0.1, 0.1, v + 0.1, 0.035, -0.02, 0.022, mal(c, 0.66)), g.beam(M2, 0.1, v - 0.1, -0.1, v + 0.1, 0.035, -0.02, 0.024, mal(c, 0.66));
          else if (k === 2) for (const e of [-0.09, 0, 0.09]) g.hx(M2, -0.1, 0.1, v + e - 0.018, v + e + 0.018, -0.02, 0.022, mal(c, 0.66));
          else if (k === 3) Z.wappen(g, M2, 0, v, 0.24, 0.32, r, r.p(PAL.paint), au);
        }
    }
    const q = B2(1);
    dreh(g, f, [[q * 1.41, y0 + H - 0.01], [0.004, y0 + H + q * 2.1]], 4, au, { off: 0.5 });
    if (r.is(0.5)) kette(g, B, w / 2 + 0.34 * ns + 0.5, r, S);
    oben = y0 + H + 0.7;
  } else if (so === 'loewe') {
    const ns = 1 + r.i(2),
      h = r.r(0.8, 1.5),
      y = sockel(g, f, 1.05, 1.5, h, ns, B.tief, c, r, { au }),
      s = r.r(1.05, 1.3);
    g.box(f, 0, y, 0, 0.9, 0.08, 1.35, mal(fig, 0.85));
    Z.loewe(g, f.sub(0, y + 0.08, 0), s, fig, r, au);
    // Schild zwischen den Pranken
    if (r.is(0.7)) {
      const e = Z.kipp(f.sub(0, y + 0.1, 0.62), -0.12);
      Z.wappen(g, { at: (u, v, o) => e.p(u, v, o) }, 0, 0.34, 0.44, 0.6, r, r.p(PAL.paint), au);
    }
    oben = y + 1.7 * s;
  } else {
    // Bildstock: Pfeiler mit Nische, Licht und Dächlein
    const w = r.r(0.62, 0.78),
      ns = 1 + r.i(2),
      y = ns * 0.17,
      H = r.r(1.7, 2.1),
      st = r.is(0.5) ? PAL.plaster[S.ri] : c;
    for (let i = 0; i < ns; i++) for (const m of rect(f, w / 2 + (ns - i) * 0.3, w / 2 + (ns - i) * 0.3)) for (let k = 0; k < 2; k++) g.brick(m, (m.L * k) / 2, (m.L * (k + 1)) / 2, i ? i * 0.17 - 0.04 : B.tief - 0.2, (i + 1) * 0.17, -0.5, r() * 0.02, P.stoneC(r, c, 0.7));
    steinig(g, () => {
      g.box(f, 0, y, 0, w + 0.14, 0.2, w + 0.14, P.stoneC(r, c, 0.4));
      g.box(f, 0, y + 0.2, 0, w * 0.72, H - 0.95, w * 0.72, st === c ? P.stoneC(r, c, 0.4) : vary(r, st, 0.05));
      g.box(f, 0, y + H - 0.78, 0, w + 0.06, 0.1, w + 0.06, P.stoneC(r, c, 0.4));
      g.box(f, 0, y + H - 0.68, -w * 0.38, w, 0.86, w * 0.24, vary(r, st, 0.05));
      for (const e of [-1, 1]) g.box(f, e * (w / 2 - 0.07), y + H - 0.68, 0.02, 0.14, 0.86, w - 0.04, vary(r, st, 0.05));
    });
    const m = Z.wallMap(f, -w / 2, w / 2 - 0.03, w / 2, w / 2 - 0.03, y + H - 0.68),
      A = P.mkArch(w - 0.28, 0.04);
    A.ring(g, m, w / 2, 0.86 - A.rise - 0.08, 0.075, -0.14, 0.03, () => vary(r, c, 0.12));
    g.box(f, 0, y + H - 0.66, -w * 0.25, w - 0.28, 0.82, 0.02, PAL.paint[r.i(7)]);
    statue(g, f.sub(0, y + H - 0.66, -0.02), 0.4, r.is(0.5) ? GOLD : mal(hex(0xe8dcc4), 0.95), r, r.p([2, 3, 4]), GOLD, 1);
    g.sphere(f.p(0.14, y + H - 0.6, 0.2), 0.03, 0.05, 0.03, hex(0xffc868), Z.K.glow, 6, 4);
    g.cyl(f, 0.14, y + H - 0.67, 0.2, 0.035, 0.03, 0.05, 6, hex(0xc23b2e));
    g.out.lamps.push([f.x, f.z, 3, f.y + y + H - 0.5]);
    const rk = S.rk === 'stroh' ? 'schindel' : S.rk;
    P.coneRoof(g, Z.gross(f, 0.55), (y + H + 0.16) / 0.55, (w * 0.86) / 0.55, r.r(0.7, 1.2) / 0.55, rk, PAL[rk][S.ri], r, { poly: 4, fl: 0.2 });
    if (r.is(0.7)) for (const e of [-1, 1]) {
      const p = B.auf(e * (w / 2 + 0.42), 0.3),
        yy = Z.kuebel(g, p, 0, 0, 0, 0.17, 0.26, r, 1, S);
      Z.busch(g, p.p(0, yy + 0.12, 0), 0.22, r, { n: 20, b: 12 });
    }
    // Kniebank
    const e = B.auf(0, w / 2 + 0.75);
    Z.holz(g, () => {
      g.box(e, 0, 0.16, 0, 0.8, 0.05, 0.22, vary(r, S.wc, 0.12));
      for (const x of [-0.32, 0.32]) g.box(e, x, -0.08, 0, 0.07, 0.25, 0.2, vary(r, S.tc, 0.12));
    });
    const p = f.p(0, 0, w / 2 + 1.2);
    g.out.platz = [{ k: 'beten', x: p[0], z: p[2], a: f.r + Math.PI }];
    oben = y + H + 1.4;
  }
  // Kränze und Blumen am Fuß
  if (so !== 'bildstock' && r.is(0.6)) {
    const n = 3 + r.i(3);
    for (let i = 0; i < n; i++) {
      const p = B.auf((i - (n - 1) / 2) * 0.42, 1.55 + r.r(0, 0.2)),
        y = Z.kuebel(g, p, 0, -0.03, 0, 0.15, 0.2, r, 1, S);
      Z.busch(g, p.p(0, y + 0.1, 0), 0.19, r, { n: 14, b: 9, s: 0.14 });
    }
  }
  if (!g.out.platz) {
    const p = f.p(0.3, 0, 2.5);
    g.out.platz = [{ k: 'beten', x: p[0], z: p[2], a: f.r + Math.PI }];
  }
  g.out.top = f.y + oben;
  return g;
}
// Poller mit Ketten rundum, vorn offen
function kette(g, B, R, r, S) {
  const n = 8,
    P0 = [],
    kug = r.is(0.5);
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU,
      e = B.auf(Math.sin(a) * R, Math.cos(a) * R);
    dreh(g, e, [[0.13, -0.2], [0.12, 0.1], [0.085, 0.16], [0.075, 0.5], [0.11, 0.56], [0.1, 0.62], [0, 0.68]], 8, P.stoneC(r, S.sc, 0.4));
    if (kug) g.sphere(e.p(0, 0.72, 0), 0.075, 0.075, 0.075, GOLD, 0, 7, 5);
    P0.push(e.p(0, 0.52, 0));
  }
  for (let i = 0; i < n - 1; i++) {
    const [a, b] = [P0[i], P0[i + 1]],
      q = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * 0.17, lerp(a[2], b[2], t)];
    for (let k = 0; k < 8; k++) g.tube(q(k / 8 + 0.012), q((k + 1) / 8 - 0.012), k % 2 ? 0.024 : 0.018, IRON, 4);
  }
}
