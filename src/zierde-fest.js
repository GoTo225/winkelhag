// Fest im Dorf: Dorflinde, Maibaum, Bühne der Gaukler, Banner, Zelte.
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp } from './util.js';
import { cloth, flag, bunting } from './build2.js';
import { mini } from './props.js';
import * as Z from './zierde-teile.js';
const { Frame, K, P, PAL, IRON, GOLD, dreh, ast, balken, holz, steinig, mal, tuch, zacken } = Z;
export const LINDE = [['tanz', 'Tanzlinde'], ['bank', 'Rundbank'], ['mauer', 'Mauerring'], ['tisch', 'Tafel']],
  MAI = [['kranz', 'Kränze'], ['schilder', 'Zunftschilder'], ['band', 'Bändertanz']],
  BUEHNE = [['vorhang', 'Theater'], ['wagen', 'Wagen'], ['puppen', 'Puppenspiel'], ['seil', 'Hochseil']],
  BANNER = [['mast', 'Fahnenmast'], ['standarte', 'Standarte'], ['reihe', 'Drei Fahnen'], ['wimpel', 'Wimpel'], ['tor', 'Spruchband']],
  LAGER = [['rund', 'Rundzelt'], ['spitz', 'Giebelzelt'], ['wagen', 'Gauklerwagen'], ['tipi', 'Stangenzelt']];
// Laterne an einem Punkt aufgehängt
export function haenger(g, p, l, r, R = 3.2, k = 0) {
  g.tube(p, [p[0], p[1] - l, p[2]], 0.01, IRON, 3);
  const f = new Frame(p[0], p[1] - l - 0.3, p[2], r() * 3);
  if (k) {
    // Papierlampion
    const c = r.p(Z.TUCH);
    for (let i = 0; i < 6; i++) {
      const a = (v) => 0.02 + 0.13 * Math.sin(clamp(v / 6) * Math.PI);
      g.cyl(f, 0, (i * 0.27) / 6, 0, a(i) + 0.02, a(i + 1) + 0.02, 0.27 / 6, 10, mixc(c, hex(0xffc868), 0.35 + (i % 2) * 0.2), K.glow, false);
    }
    g.cyl(f, 0, -0.02, 0, 0.05, 0.05, 0.02, 8, IRON);
    g.cyl(f, 0, 0.27, 0, 0.05, 0.05, 0.03, 8, IRON);
  } else {
    g.box(f, 0, 0, 0, 0.16, 0.22, 0.16, hex(0xffc868), K.glow);
    g.box(f, 0, -0.03, 0, 0.2, 0.035, 0.2, IRON);
    for (const x of [-0.085, 0.085]) for (const z of [-0.085, 0.085]) g.box(f, x, 0, z, 0.018, 0.23, 0.018, IRON);
    dreh(g, f, [[0.16, 0.22], [0.06, 0.3], [0, 0.34]], 4, IRON, { off: 0.5 });
  }
  g.out.lamps.push([p[0], p[2], R, p[1] - l - 0.15]);
}
// ---------- Linde ----------
export function linde(it, ctx) {
  const g = new ctx.G(it.seed),
    S = Z.stil(it),
    r = rng(it.seed, 61),
    R = it.r || 3,
    gr = clamp((R - 1.2) / 3.3),
    so = Z.sorte(it, R < 2.3 ? LINDE.slice(1) : LINDE),
    B = Z.boden(it, ctx, Math.min(R, 2)),
    f = B.f,
    Rs = lerp(0.16, 0.46, gr), // Stamm
    tanz = so === 'tanz',
    hp = tanz ? 2.45 : 0, // Tanzboden
    Hs = tanz ? hp + 2.0 : lerp(1.9, 3.1, gr), // Ansatz der Krone
    Rc = lerp(1.35, 3.3, gr) * r.r(0.94, 1.08),
    Hc = Hs + Rc * 0.62,
    rinde = vary(r, r.p([hex(0x6e5a44), hex(0x7a6650), hex(0x65523f)]), 0.08),
    laub = r.p([hex(0x5b8a30), hex(0x6a9434), hex(0x4f7f2c), hex(0x7a9a38)]),
    schief = [r.r(-0.2, 0.2) * gr, r.r(-0.2, 0.2) * gr],
    ty = () => vary(r, S.tc, 0.12);
  // Stamm mit Wurzelfüßen und Rippen
  const st = [[0, B.tief - 0.3, 0, Rs * 1.7], [0, 0.05, 0, Rs * 1.45], [0, 0.4, 0, Rs * 1.05], [schief[0] * 0.5, Hs * 0.6, schief[1] * 0.5, Rs * 0.86], [schief[0], Hs, schief[1], Rs * 0.8], [schief[0], Hc, schief[1], Rs * 0.42]];
  ast(g, f, st, 11, (i, j) => mal(rinde, j % 2 ? 0.84 : 1.08), { mark: 0 });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + r() * 0.5,
      q = Rs * r.r(1.9, 2.6);
    ast(g, f, [[Math.sin(a) * Rs * 0.7, 0.55, Math.cos(a) * Rs * 0.7, Rs * 0.2, Rs * 0.35], [Math.sin(a) * Rs * 1.3, 0.16, Math.cos(a) * Rs * 1.3, Rs * 0.24, Rs * 0.28], [Math.sin(a) * q, -0.1, Math.cos(a) * q, Rs * 0.12]], 6, mal(rinde, 0.95));
  }
  // Krone: Ballen auf einer Spirale um die Mitte, zu jedem ein Ast
  const N = Math.round(lerp(9, 20, gr)),
    C = [schief[0], Hc, schief[1]];
  for (let i = 0; i < N; i++) {
    const v = 1 - ((i + 0.5) / N) * 1.62,
      q = Math.sqrt(Math.max(0, 1 - v * v)),
      a = i * 2.4 + r() * 0.3,
      u = Rc * r.r(0.62, 0.76),
      p = [C[0] + Math.sin(a) * q * u * 1.12, C[1] + v * u * 0.86, C[2] + Math.cos(a) * q * u * 1.12],
      k = Rc * lerp(0.46, 0.38, gr) * r.r(0.9, 1.15);
    if (tanz && p[1] - k * 0.6 < hp + 1.5) p[1] = hp + 1.5 + k * 0.6;
    const y0 = lerp(Hs * 0.82, Hc, clamp(0.5 + v * 0.5));
    if (v < 0.75) ast(g, f, [[C[0] * 0.9, y0, C[2] * 0.9, Rs * 0.34], [lerp(C[0], p[0], 0.5), lerp(y0, p[1], 0.62), lerp(C[2], p[2], 0.5), Rs * 0.2], [...p, Rs * 0.07]], 5, mal(rinde, 0.92));
    g.puff(f.p(...p), k, Math.round(k * k * 85) + 32, mal(laub, 0.86 + 0.22 * clamp(v * 0.5 + 0.5)), lerp(0.31, 0.44, gr), 0.82);
    // Lindenblüten
    for (let j = 0; j < 4; j++) {
      const b = r() * TAU;
      g.leaf(f.p(p[0] + Math.sin(b) * k, p[1] + r.r(-0.5, 0.5) * k, p[2] + Math.cos(b) * k), 0.17, [0, 1, 0], vary(r, hex(0xe6dc8c), 0.1), K.cloth);
    }
  }
  g.puff(f.p(...C), Rc * 0.55, Math.round(60 * gr) + 24, mal(laub, 0.6), 0.6, 0.8);
  g.out.seats = [];
  const sitz = (x, z, a, y = 0.44) => {
    const p = f.p(x, y, z);
    g.out.seats.push({ x: p[0], y: p[1], z: p[2], a: f.r + a });
  };
  // Rundbank aus Bohlen, n Seiten, vorn offen oder geschlossen
  const rund = (Ri, n, lehne, lo = 0) => {
    for (let i = lo; i < n; i++) {
      const a = (i / n) * TAU,
        F = f.sub(0, 0, 0, a),
        t = Math.tan(Math.PI / n),
        yb = ((p) => B.h(p[0], p[2]) - f.y)(F.p(0, 0, Ri)) - 0.1,
        q = (z, y0, y1, d, c) => holz(g, () => g.hex8([[-z * t, y0, z], [z * t, y0, z], [z * t, y1, z], [-z * t, y1, z], [-(z - d) * t, y0, z - d], [(z - d) * t, y0, z - d], [(z - d) * t, y1, z - d], [-(z - d) * t, y1, z - d]].map((p) => F.p(...p)), c));
      for (let k = 0; k < 3; k++) q(Ri - k * 0.145, 0.42, 0.48, 0.135, vary(r, S.wc, 0.13));
      if (lehne) {
        const z = Ri - 0.46;
        for (const y of [0.62, 0.78]) holz(g, () => g.hex8([[-z * t, y, z], [z * t, y, z], [z * t, y + 0.12, z - 0.03], [-z * t, y + 0.12, z - 0.03], [-z * t, y, z - 0.035], [z * t, y, z - 0.035], [z * t, y + 0.12, z - 0.065], [-z * t, y + 0.12, z - 0.065]].map((p) => F.p(...p)), vary(r, S.wc, 0.13)));
      }
      for (const e of [-1, 1]) {
        if (e < 0 && i > lo) continue;
        const w = F.sub(0, 0, 0, (e * Math.PI) / n);
        const u = Ri / Math.cos(Math.PI / n);
        holz(g, () => {
          g.box(w, 0, yb, u - 0.09, 0.09, 0.42 - yb, 0.08, ty());
          g.box(w, 0, yb, u - 0.44, 0.09, (lehne ? 0.95 : 0.42) - yb, 0.07, ty());
          g.box(w, 0, 0.33, u - 0.26, 0.07, 0.09, 0.4, ty());
        });
      }
      if (r.is(0.8)) sitz(Math.sin(a) * (Ri - 0.18), Math.cos(a) * (Ri - 0.18), a);
    }
  };
  if (tanz) {
    // Tanzboden im Baum: Pfosten, Balken, Bohlen, Geländer, Treppe
    const Rp = Math.max(1.6, R - 0.72),
      n = Rp < 2.2 ? 6 : 8,
      hw = Math.PI / n,
      an = (i) => ((i + 0.5) / n) * TAU,
      dt = r.is(0.5),
      ge = r.i(3);
    for (let i = 0; i < n; i++) {
      const [a, b] = [an(i - 1), an(i)],
        pa = [Math.sin(a) * Rp, Math.cos(a) * Rp],
        pb = [Math.sin(b) * Rp, Math.cos(b) * Rp],
        yb = ((p) => B.h(p[0], p[2]) - f.y)(f.p(pb[0] * 0.95, 0, pb[1] * 0.95));
      // Steinsäule oder Holzpfosten mit Kopfbändern
      if (dt) {
        const e = new Frame(...f.p(pb[0] * 0.95, 0, pb[1] * 0.95), f.r + b);
        dreh(g, e, [[0.2, yb - 0.2], [0.2, 0.12], [0.15, 0.2], [0.12, hp - 0.5], [0.19, hp - 0.36], [0.19, hp - 0.28]], 8, P.stoneC(r, S.sc, 0.4));
      } else {
        steinig(g, () => g.box(f.sub(0, 0, 0, b), 0, yb - 0.2, Rp * 0.95, 0.32, 0.38 - yb, 0.32, P.stoneC(r, S.sc, 0.6)));
        balken(g, f, [pb[0] * 0.95, 0.1, pb[1] * 0.95], [pb[0] * 0.95, hp - 0.28, pb[1] * 0.95], 0.16, 0.16, ty());
      }
      for (const [q, e] of [[pa, pb], [pb, pa]]) balken(g, f, [q[0] * 0.95, hp - 0.75, q[1] * 0.95], [lerp(q[0], e[0], 0.24) * 0.95, hp - 0.2, lerp(q[1], e[1], 0.24) * 0.95], 0.1, 0.1, ty());
      balken(g, f, [pb[0] * 0.95, hp - 0.7, pb[1] * 0.95], [pb[0] * 0.62, hp - 0.18, pb[1] * 0.62], 0.1, 0.1, ty());
      balken(g, f, [pa[0] * 0.95, hp - 0.18, pa[1] * 0.95], [pb[0] * 0.95, hp - 0.18, pb[1] * 0.95], 0.16, 0.18, ty());
      balken(g, f, [pb[0] * 0.98, hp - 0.12, pb[1] * 0.98], [Math.sin(b) * Rs, hp - 0.12, Math.cos(b) * Rs], 0.13, 0.16, ty());
      // Bohlen
      const m = f.sub(0, 0, 0, a + hw),
        L0 = Rs * 1.05 + 0.06,
        L1 = Rp * Math.cos(hw) + 0.12,
        nb = Math.round((L1 - L0) / 0.24),
        t = Math.tan(hw);
      for (let k = 0; k < nb; k++) {
        const z0 = lerp(L0, L1, k / nb) + 0.006,
          z1 = lerp(L0, L1, (k + 1) / nb) - 0.006;
        holz(g, () => g.hex8([[-z1 * t, hp - 0.05, z1], [z1 * t, hp - 0.05, z1], [z1 * t, hp, z1], [-z1 * t, hp, z1], [-z0 * t, hp - 0.05, z0], [z0 * t, hp - 0.05, z0], [z0 * t, hp, z0], [-z0 * t, hp, z0]].map((p) => m.p(...p)), vary(r, S.wc, 0.14)));
      }
      // Geländer, vorn ist der Einstieg
      balken(g, f, [pb[0], hp - 0.05, pb[1]], [pb[0], hp + 1.0, pb[1]], 0.1, 0.1, ty());
      g.sphere(f.p(pb[0], hp + 1.06, pb[1]), 0.07, 0.075, 0.07, r.is(0.5) ? GOLD : S.tc, 0, 7, 5);
      if (i !== 0) {
        balken(g, f, [pa[0], hp + 0.92, pa[1]], [pb[0], hp + 0.92, pb[1]], 0.09, 0.07, ty());
        balken(g, f, [pa[0], hp + 0.14, pa[1]], [pb[0], hp + 0.14, pb[1]], 0.07, 0.07, ty());
        const l = hyp(pb[0] - pa[0], pb[1] - pa[1]),
          k = Math.round(l / (ge === 1 ? 0.5 : 0.22));
        for (let j = 1; j < k; j++) {
          const q = (u) => [lerp(pa[0], pb[0], u), lerp(pa[1], pb[1], u)],
            [x, z] = q(j / k);
          if (ge === 1) {
            const [x2, z2] = q((j - 1) / k);
            balken(g, f, [x2, hp + 0.16, z2], [x, hp + 0.9, z], 0.05, 0.05, vary(r, S.wc, 0.1));
            balken(g, f, [x, hp + 0.16, z], [x2, hp + 0.9, z2], 0.05, 0.045, vary(r, S.wc, 0.1));
          } else if (ge === 0) dreh(g, f, [[0.03, hp + 0.15], [0.045, hp + 0.35], [0.022, hp + 0.52], [0.04, hp + 0.68], [0.025, hp + 0.9]], 6, vary(r, S.wc, 0.1), { x, z });
          else balken(g, f, [x, hp + 0.15, z], [x, hp + 0.9, z], 0.1, 0.03, vary(r, j % 2 ? S.pt : Z.LEINEN, 0.08));
        }
        // Blumenkasten oder Tuch am Geländer
        if (i % 2 && r.is(0.6)) Z.rosen(g, (u) => f.p(lerp(pa[0], pb[0], u) * 1.03, hp + 0.86 - 0.1 * Math.sin(u * Math.PI), lerp(pa[1], pb[1], u) * 1.03), l, r, [r.p(P.FLOWERS), r.p(P.FLOWERS)], { d: 0.11, dicht: 15, s: 0.16 });
      }
      if (i % 2 === 0) haenger(g, f.p(pb[0] * 0.8, hp - 0.2, pb[1] * 0.8), 0.18, r, 3.4, S.ri % 2);
    }
    // Treppe an der Vorderkante entlang
    const zt = Rp * Math.cos(hw) + 0.42,
      e = r.p([-1, 1]),
      yb = ((p) => B.h(p[0], p[2]) - f.y)(f.p(-e * 1.7, 0, zt)),
      n2 = Math.round((hp - yb) / 0.24),
      X = (t) => e * lerp(0.35, -1.95, t),
      yt = (t) => lerp(hp, yb, t);
    for (let k = 1; k < n2; k++) g.box(f, X(k / n2), yt(k / n2) - 0.04, zt, 0.26, 0.05, 0.66, vary(r, S.wc, 0.13));
    g.box(f, e * 0.42, hp - 0.05, zt, 0.55, 0.05, 0.7, vary(r, S.wc, 0.13));
    for (const z of [-0.33, 0.33]) balken(g, f, [X(0) - e * 0.02, hp - 0.12, zt + z], [X(1), yb - 0.05, zt + z], 0.07, 0.2, ty());
    balken(g, f, [X(0), hp + 0.92, zt + 0.34], [X(1) + e * 0.15, yb + 1.0, zt + 0.34], 0.07, 0.07, ty());
    for (const t of [0.02, 0.5, 0.94]) balken(g, f, [X(t), yt(t) - 0.1, zt + 0.34], [X(t), yt(t) + 0.93, zt + 0.34], 0.08, 0.08, ty());
    balken(g, f, [e * 0.66, hp - 0.1, zt + 0.32], [e * 0.66, yb - 0.1, zt + 0.32], 0.12, 0.12, ty());
    rund(Rs * 1.5 + 0.62, 6, 0);
    // Wimpel von Pfosten zu Pfosten
    if (r.is(0.7)) for (let i = 1; i < n; i++) bunting(g, f.p(Math.sin(an(i - 1)) * Rp * 1.02, hp - 0.12, Math.cos(an(i - 1)) * Rp * 1.02), f.p(Math.sin(an(i)) * Rp * 1.02, hp - 0.12, Math.cos(an(i)) * Rp * 1.02), r, [S.fa, S.fb, S.pt]);
  } else if (so === 'bank') {
    const n = R < 2 ? 6 : 8;
    rund(Math.min(Rs * 1.6 + 0.78, R), n, r.is(0.7));
    lichter(4);
  } else if (so === 'mauer') {
    // niedrige Mauer mit Sitzplatte, darin Blumen
    const Ri = clamp(R * 0.62, 0.9, 2.3),
      m = Z.roundMap(f, Ri, Ri, 1),
      h = r.r(0.42, 0.56);
    P.stone(g, m, m.L, B.tief - 0.2, h - 0.07, [], S.sc, r, { t: 0.3, row: 0.24, len: 0.42 });
    const k = Math.round(m.L / 0.55);
    for (let i = 0; i < k; i++) g.brick(m, (m.L * i) / k, (m.L * (i + 1)) / k, h - 0.08, h + 0.02 + r() * 0.01, -0.36, 0.09, P.stoneC(r, S.sc, 0.5));
    g.cyl(f, 0, B.tief - 0.2, 0, Ri - 0.1, Ri - 0.2, h - 0.1 - B.tief + 0.2, 16, hex(0x5a4430));
    const cs = [r.p(P.FLOWERS), r.p(P.FLOWERS), r.p(P.FLOWERS)];
    for (let i = 0; i < 9 + gr * 9; i++) {
      const a = r() * TAU,
        q = lerp(Rs * 1.6, Ri - 0.42, Math.sqrt(r()));
      Z.busch(g, f.p(Math.sin(a) * q, h + 0.02, Math.cos(a) * q), r.r(0.18, 0.27), r, { n: 12, b: 8, cs });
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3;
      sitz(Math.sin(a) * (Ri - 0.02), Math.cos(a) * (Ri - 0.02), a, h + 0.02);
    }
    lichter(r.p([3, 4]));
  } else {
    // Tafel und Bänke im Schatten, Laternen in der Krone
    const n = R < 2 ? 1 : R < 3.2 ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + (n > 1 ? 0.6 : 0),
        d = Math.max(Rs + 1.15, R * 0.62),
        e = B.auf(Math.sin(a) * d, Math.cos(a) * d, a);
      tafel(g, e, clamp(R * 0.62, 1.3, 2.3), r, S);
    }
    lichter(0);
  }
  // Lampions und Laternen: k Pfähle ringsum, sonst hängen sie in den Ästen
  function lichter(k) {
    if (k && R > 1.9)
      for (let i = 0; i < k; i++) {
        const a = ((i + 0.5) / k) * TAU,
          e = B.auf(Math.sin(a) * (R - 0.12), Math.cos(a) * (R - 0.12), a);
        ast(g, e, [[0, -0.2, 0, 0.06], [0, 1.9, 0, 0.045], [0, 2.25, -0.12, 0.035], [0, 2.3, -0.36, 0.025]], 6, ty());
        haenger(g, e.p(0, 2.29, -0.34), 0.08, r, 3.4, 0);
      }
    else
      for (let i = 0; i < 3 + gr * 4; i++) {
        const a = i * 2.4 + 0.5,
          q = Rc * r.r(0.45, 0.85),
          p = f.p(Math.sin(a) * q, Hs + 0.25, Math.cos(a) * q);
        haenger(g, p, r.r(0.2, 0.5), r, 3, r.is(0.5) ? 1 : 0);
      }
  }
  if (r.is(0.3) && !tanz) {
    // Schaukel an einem Ast
    const a = 2.2,
      x = Math.sin(a) * Rc * 0.62,
      z = Math.cos(a) * Rc * 0.62;
    if (Rc > 1.9) {
      ast(g, f, [[0, Hs * 0.8, 0, Rs * 0.4], [x * 0.6, Hs * 0.98, z * 0.6, Rs * 0.24], [x * 1.25, Hs + 0.05, z * 1.25, 0.05]], 6, rinde);
      for (const e of [-0.24, 0.24]) g.tube(f.p(x + e * 0.8, Hs, z - e * 0.6), f.p(x + e * 0.8, 0.52, z - e * 0.6), 0.014, Z.SEIL, 3);
      const q = f.sub(x, 0.48, z, 0.6435);
      g.box(q, 0, 0, 0, 0.62, 0.04, 0.24, S.wc);
    }
  }
  g.out.top = f.y + Hc + Rc;
  return g;
}
// Tisch mit Bänken, gedeckt
export function tafel(g, e, L, r, S, { tuch: tu = r.is(0.4), voll = 1 } = {}) {
  holz(g, () => {
    for (let i = 0; i < 4; i++) g.box(e, 0, 0.7, (i - 1.5) * 0.19, L + r.r(-0.04, 0.04), 0.06, 0.18, vary(r, S.wc, 0.14));
    for (const x of [-L * 0.36, L * 0.36]) {
      const m = { at: (u, v, o) => e.p(x + o, v, u) };
      g.beam(m, -0.32, -0.1, 0.22, 0.7, 0.08, -0.04, 0.04, vary(r, S.tc, 0.1));
      g.beam(m, 0.32, -0.1, -0.22, 0.7, 0.08, -0.035, 0.035, vary(r, S.tc, 0.1));
      g.beam(m, -0.34, 0.66, 0.34, 0.66, 0.07, -0.045, 0.045, vary(r, S.tc, 0.1));
    }
    g.box(e, 0, 0.3, 0, L * 0.72, 0.07, 0.06, vary(r, S.tc, 0.1));
    for (const z of [-0.7, 0.7]) {
      for (const q of [-0.075, 0.08]) g.box(e, 0, 0.4, z + q, L, 0.055, 0.145, vary(r, S.wc, 0.14));
      for (const x of [-L * 0.36, L * 0.36]) g.box(e, x, -0.12, z, 0.07, 0.52, 0.26, vary(r, S.tc, 0.1));
      for (const x of L > 1.6 ? [-L * 0.27, L * 0.27] : [0]) {
        const p = e.p(x, 0.455, z);
        (g.out.seats ??= []).push({ x: p[0], y: p[1], z: p[2], a: e.r + (z > 0 ? Math.PI : 0), t: true });
      }
    }
  });
  if (tu) {
    const c = r.is(0.5) ? Z.LEINEN : S.fa;
    tuch(g, (u, v) => ((x, q) => e.p(x, 0.772 - Math.max(0, Math.abs(q) - 0.4) * 1.6, clamp(q, -0.41, 0.41)))((u - 0.5) * L * 0.52, (v - 0.5) * 1.1), 6, 6, (i, j) => ((i + j) % 2 ? c : c === Z.LEINEN ? S.fa : Z.LEINEN), { k: K.solid });
  }
  if (!voll) return;
  for (let i = 0; i < 3 + L; i++) gedeck(g, e, r.r(-0.42, 0.42) * L, 0.775, r.r(-0.27, 0.27), r);
}
// Kleines auf dem Tisch
export function gedeck(g, e, x, y, z, r, k = r.i(6)) {
  if (k === 0) Z.krug(g, e, x, y, z, 0.62, r, r.i(2));
  else if (k === 1) {
    dreh(g, e, [[0.05, y], [0.055, y + 0.13], [0.045, y + 0.13]], 8, hex(0xa87f4c), { x, z });
    g.sphere(e.p(x, y + 0.13, z), 0.048, 0.025, 0.048, hex(0xf5f0e0), 0, 6, 3);
  } else if (k === 2) {
    dreh(g, e, [[0.06, y], [0.14, y + 0.02], [0.13, y + 0.025], [0, y + 0.012]], 10, hex(0xb58a58), { x, z });
    g.sphere(e.p(x, y + 0.045, z), 0.085, 0.05, 0.07, vary(r, hex(0xb06a2c), 0.1), 0, 7, 4);
  } else if (k === 3) {
    dreh(g, e, [[0.06, y], [0.13, y + 0.07], [0.12, y + 0.07], [0, y + 0.03]], 9, r.p(Z.TON), { x, z });
    for (let i = 0; i < 6; i++) g.sphere(e.p(x + r.r(-0.07, 0.07), y + 0.09, z + r.r(-0.07, 0.07)), 0.04, 0.04, 0.04, r.p([hex(0xc7402e), hex(0x7fa03a), hex(0xe0902f)]), 0, 6, 4);
  } else if (k === 4) {
    ast(g, e, [[x - 0.13, y + 0.04, z, 0.03], [x, y + 0.055, z, 0.06, 0.05], [x + 0.13, y + 0.04, z, 0.03]], 7, vary(r, hex(0xc98842), 0.12));
  } else {
    const h = Z.kuebel(g, e, x, y, z, 0.055, 0.09, r, 1, {});
    Z.busch(g, e.p(x, h + 0.05, z), 0.085, r, { n: 7, b: 6, s: 0.08 });
  }
}
// ---------- Maibaum ----------
// Zunftzeichen auf einer Tafel, m = Fläche um die Mitte, etwa 0.5 breit
const ZUNFT = [
  (g, m) => {
    // Hammer
    g.beam(m, -0.1, -0.14, 0.05, 0.1, 0.035, 0, 0.03, hex(0x8a6540));
    g.beam(m, -0.05, 0.15, 0.14, 0.05, 0.075, 0, 0.045, hex(0x4a4a50));
  },
  (g, m) => {
    // Brezel
    g.arc(m, -0.06, 0.02, 0.05, 0.085, 0.3, 5.2, 8, 0, 0.035, hex(0xb8702c));
    g.arc(m, 0.06, 0.02, 0.05, 0.085, -2.1, 2.8, 8, 0, 0.035, hex(0xb8702c));
    g.beam(m, -0.07, -0.08, 0.06, 0.06, 0.03, 0, 0.04, hex(0xb8702c));
    g.beam(m, 0.07, -0.08, -0.06, 0.06, 0.03, 0, 0.045, hex(0xb8702c));
  },
  (g, m) => {
    // Schere
    g.beam(m, -0.09, -0.02, 0.09, 0.16, 0.03, 0, 0.025, hex(0x8f979c));
    g.beam(m, 0.09, -0.02, -0.09, 0.16, 0.03, 0, 0.03, hex(0x8f979c));
    for (const x of [-0.1, 0.1]) g.arc(m, x, -0.08, 0.03, 0.058, 0, TAU, 7, 0, 0.03, hex(0x8f979c));
  },
  (g, m) => {
    // Stiefel
    g.hx(m, -0.08, 0.02, -0.08, 0.16, 0, 0.04, hex(0x6a4326));
    g.hx(m, -0.08, 0.13, -0.15, -0.06, 0, 0.045, hex(0x6a4326));
    g.hx(m, -0.09, 0.03, 0.12, 0.17, 0, 0.05, GOLD);
  },
  (g, m) => {
    // Fisch
    g.arc(m, 0.02, 0, 0, 0.075, 0, TAU, 10, 0, 0.035, hex(0x7fa0aa));
    g.hq(m, -0.16, -0.05, -0.16, -0.05, -0.08, 0, 0, 0.03, hex(0x5f8794));
    g.hq(m, -0.16, -0.05, -0.16, -0.05, 0, 0.08, 0, 0.03, hex(0x5f8794));
    g.hx(m, 0.045, 0.065, 0.015, 0.035, 0.03, 0.045, P.DARK);
  },
  (g, m) => {
    // Rad
    g.arc(m, 0, 0, 0.1, 0.14, 0, TAU, 12, 0, 0.035, hex(0x8a6540));
    for (let i = 0; i < 4; i++) g.beam(m, -Math.cos(i * 0.785) * 0.11, -Math.sin(i * 0.785) * 0.11, Math.cos(i * 0.785) * 0.11, Math.sin(i * 0.785) * 0.11, 0.022, 0, 0.03, hex(0x8a6540));
  },
  (g, m) => {
    // Krug
    g.hx(m, -0.09, 0.05, -0.14, 0.1, 0, 0.045, hex(0xc79a4a));
    g.hx(m, -0.1, 0.06, 0.08, 0.14, 0, 0.055, hex(0xf5f0e0));
    g.arc(m, 0.05, -0.02, 0.04, 0.07, -1.5, 1.5, 5, 0, 0.03, hex(0xc79a4a));
  },
  (g, m) => {
    // Schlüssel
    g.arc(m, 0, 0.1, 0.03, 0.065, 0, TAU, 8, 0, 0.03, GOLD);
    g.hx(m, -0.017, 0.017, -0.16, 0.05, 0, 0.03, GOLD);
    g.hx(m, 0, 0.08, -0.16, -0.12, 0, 0.03, GOLD);
    g.hx(m, 0, 0.06, -0.1, -0.07, 0, 0.03, GOLD);
  },
  (g, m) => {
    // Haus
    g.hx(m, -0.1, 0.1, -0.14, 0.02, 0, 0.03, hex(0xe8dcc4));
    g.hq(m, -0.14, 0.14, -0.01, 0.01, 0.02, 0.16, 0, 0.035, hex(0xa3523b));
    g.hx(m, -0.03, 0.03, -0.14, -0.04, 0.03, 0.036, hex(0x584029));
  },
  (g, m) => {
    // Ähre
    g.beam(m, 0, -0.16, 0, 0.12, 0.018, 0, 0.025, GOLD);
    for (let i = 0; i < 4; i++) for (const e of [-1, 1]) g.beam(m, 0, -0.03 + i * 0.045, e * 0.06, 0.02 + i * 0.045, 0.03, 0, 0.03, GOLD);
  },
];
export function zunft(g, m, k, r, c) {
  const form = r.i(3),
    s = 0.24;
  if (form === 0) Z.wappen(g, m, 0, 0.02, s * 2, s * 2.3, { i: () => 9 }, c, GOLD);
  else if (form === 1) {
    g.arc(m, 0, 0, 0, s, 0, TAU, 14, 0, 0.03, c);
    g.arc(m, 0, 0, s, s + 0.03, 0, TAU, 14, -0.01, 0.045, GOLD);
  } else {
    g.hx(m, -s, s, -s * 0.9, s * 0.9, 0, 0.03, c);
    for (const e of [-1, 1]) g.hx(m, -s - 0.02, s + 0.02, e * s * 0.9 - 0.02, e * s * 0.9 + 0.02, -0.01, 0.045, GOLD), g.hx(m, e * s - 0.02, e * s + 0.02, -s * 0.9, s * 0.9, -0.01, 0.045, GOLD);
  }
  ZUNFT[k % ZUNFT.length](g, { at: (u, v, o) => m.at(u * 1.15, v * 1.15, o + 0.05) });
}
// Kranz aus Reisig, liegend, mit Bändern
function kranz(g, f, y, R, r, cs, l = 1.3) {
  const n = Math.round(R * 20) + 6,
    c = hex(0x3f6a2c);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      p = f.p(Math.sin(a) * R, y, Math.cos(a) * R);
    g.puff(p, 0.13, 9, c, 0.17, 1);
    if (i % 3 === 0) Z.blume(g, [p[0], p[1] + 0.1, p[2]], r.p(cs), r, 0.13);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    g.tube(f.p(Math.sin(a) * R, y + 0.05, Math.cos(a) * R), f.p(0, y + R * 1.05, 0), 0.012, Z.SEIL, 3);
  }
  const m = Math.max(6, Math.round(R * 14));
  for (let i = 0; i < m; i++) {
    const a = (i / m) * TAU,
      x = Math.sin(a) * R,
      z = Math.cos(a) * R,
      k = r.r(0.8, 1.15) * l,
      p = f.p(x, y - 0.03, z),
      q = cs[i % cs.length],
      w = 0.045;
    cloth(g, (u, v) => f.p(x + Math.cos(a) * (u - 0.5) * 2 * w, y - 0.03 - v * k, z - Math.sin(a) * (u - 0.5) * 2 * w), 1, 7, () => q, p, (u, v) => v * 0.8);
  }
}
export function maibaum(it, ctx) {
  const g = new ctx.G(it.seed),
    S = Z.stil(it),
    r = rng(it.seed, 62),
    so = Z.sorte(it, MAI),
    B = Z.boden(it, ctx, 0.9),
    f = B.f,
    H = so === 'band' ? r.r(5.4, 6.6) : r.r(7.6, 10.2),
    cs = [S.fa, S.fb, Z.TUCH[r.i(7)], r.p(P.FLOWERS)],
    c1 = r.p([hex(0x3a6ea8), S.fa, hex(0x55803a)]),
    c2 = Z.LEINEN,
    mal1 = r.i(3), // 0 Spirale, 1 Rinde mit Girlande, 2 geringelt
    n = 12,
    Rm = (v) => lerp(0.15, 0.065, v);
  // Mast
  const N = Math.round(H / 0.3);
  dreh(g, f, Array.from({ length: N + 1 }, (_, i) => [Rm(i / N), lerp(-0.4, H, i / N)]), n, (i, j) => (mal1 === 0 ? ((i + j + 600) % 12 < 6 ? c1 : c2) : mal1 === 2 ? (i % 4 < 2 ? c1 : c2) : vary(r, i < 6 ? S.wc : hex(0xcdb58c), 0.07)));
  if (mal1 === 1) Z.rosen(g, (t) => ((a) => f.p(Math.sin(a) * 0.17, 0.4 + t * (H - 1.4), Math.cos(a) * 0.17))(t * TAU * H * 0.55), H * 1.7, r, cs, { d: 0.08, dicht: 10, s: 0.17, bl: 0.2 });
  // Fuß: Steine, Keile, Balkenkreuz
  const fu = r.i(3);
  if (fu === 0) {
    Z.stufen(g, f, 0.62, 2, B.tief, S.sc, r, { b: 0.3 });
    g.cyl(f, 0, 0.1, 0, 0.6, 0.5, 0.3, 12, P.stoneC(r, S.sc, 0.4));
  } else if (fu === 1) {
    for (let i = 0; i < 2; i++) for (const e of [-1, 1]) balken(g, f.sub(0, 0, 0, (i * Math.PI) / 2), [e * 0.95, B.tief * 0.5 + 0.06, 0], [e * 0.1, 0.06, 0], 0.18, 0.18, vary(r, S.tc, 0.1)), balken(g, f.sub(0, 0, 0, (i * Math.PI) / 2), [e * 0.85, 0.1, 0], [e * 0.1, 1.15, 0], 0.13, 0.13, vary(r, S.tc, 0.1));
  } else
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU,
        e = B.auf(Math.sin(a) * 0.5, Math.cos(a) * 0.5, a);
      steinig(g, () => g.box(e, 0, -0.1, 0, 0.32, 0.28 + r() * 0.12, 0.3, P.stoneC(r, S.sc, 0.9)));
    }
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + 0.2,
      e = B.auf(Math.sin(a) * 0.95, Math.cos(a) * 0.95);
    Z.busch(g, e.p(0, 0.1, 0), 0.2, r, { n: 10, b: 7, cs });
  }
  // Wipfel: kleine Fichte mit Bändern, darunter der große Kranz
  for (let i = 0; i < 6; i++) {
    const y = H - 0.5 + i * 0.24,
      q = 0.42 * (1 - i / 6.5);
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * TAU + i;
      g.leaf(f.p(Math.sin(a) * q * 0.6, y, Math.cos(a) * q * 0.6), q * 1.25, [Math.sin(a) * 0.5, 0.8, Math.cos(a) * 0.5], vary(r, hex(0x35602c), 0.2), K.solid);
    }
  }
  const sp = f.p(0, H + 1.02, 0);
  g.tube(f.p(0, H - 0.3, 0), sp, 0.03, S.wc, 5);
  if (r.is(0.5)) flag(g, f, 0, H + 0.8, 0, S.fa, r, { h: 0.8, l: 0.9, w: 0.42 });
  else g.sphere(sp, 0.09, 0.09, 0.09, GOLD, 0, 8, 6);
  if (so === 'kranz') {
    const k = 1 + r.i(3);
    let y = H - 1.0;
    for (let i = 0; i < k; i++) {
      const R = [0.62, 0.92, 1.2][i] * (k === 1 ? 1.6 : 1);
      kranz(g, f, y - R * 0.8, R, r, cs, k === 1 ? 2.2 : 1.1 + i * 0.25);
      y -= R * 0.8 + 1.25;
    }
  }
  if (so === 'schilder') {
    kranz(g, f, H - 1.7, 0.8, r, cs, 1.0);
    const a = r.i(2),
      k = Math.floor((H - 4.0) / 0.95),
      o = r.i(10);
    for (let i = 0; i < k; i++) {
      const y = 2.0 + i * 0.95,
        L = lerp(1.15, 0.78, i / k),
        F = f.sub(0, 0, 0, a && i % 2 ? Math.PI / 2 : 0);
      balken(g, F, [-L - 0.3, y + 0.36, 0], [L + 0.3, y + 0.36, 0], 0.06, 0.07, vary(r, i % 2 ? c1 : S.wc, 0.08));
      for (const e of [-1, 1]) {
        balken(g, F, [0, y - 0.02, 0], [e * L * 0.55, y + 0.33, 0], 0.045, 0.045, vary(r, S.wc, 0.1));
        const x = e * L,
          kk = o + i * 2 + (e > 0 ? 1 : 0),
          c = r.p([Z.LEINEN, hex(0xf3e2b4), PAL.paint[r.i(7)], S.fa]);
        for (const s of [1, -1]) zunft(g, { at: (u, v, q) => F.p(x + u * s, y + v, q * s) }, kk, rng(it.seed, kk), c);
        for (const q of [-0.15, 0.15]) g.tube(F.p(x + q, y + 0.36, 0), F.p(x + q, y + 0.2, 0), 0.01, IRON, 3);
      }
    }
  }
  if (so === 'band') {
    // Bänder vom Kranz zu Pflöcken im Kreis
    kranz(g, f, H - 0.75, 0.5, r, cs, 0.6);
    const m = 10 + 2 * r.i(2),
      R = r.r(2.3, 2.9);
    for (let i = 0; i < m; i++) {
      const a = (i / m) * TAU,
        x = Math.sin(a),
        z = Math.cos(a),
        e = B.auf(x * R, z * R, a),
        q = [x * 0.5, H - 0.8, z * 0.5],
        h = e.y + 0.55 - f.y,
        w = 0.06,
        c = cs[i % cs.length],
        A = f.p(...q);
      balken(g, e, [0, -0.2, 0.04], [0, 0.62, 0], 0.07, 0.07, vary(r, S.wc, 0.1));
      g.sphere(e.p(0, 0.65, 0), 0.055, 0.055, 0.055, r.is(0.5) ? GOLD : c1, 0, 6, 4);
      cloth(g, (u, v) => f.p(lerp(q[0], x * R, v) + z * (u - 0.5) * 2 * w, lerp(q[1], h, v) - Math.sin(v * Math.PI) * 0.35, lerp(q[2], z * R, v) - x * (u - 0.5) * 2 * w), 1, 14, () => c, A, (u, v) => Math.sin(v * Math.PI) * 0.7);
      const l = e.p(0, 0.55, 0);
      cloth(g, (u, v) => e.p((u - 0.5) * 2 * w, 0.55 - v * 0.42, 0.03), 1, 3, () => c, l, (u, v) => v * 0.6);
    }
  }
  g.out.obst = [];
  g.out.top = f.y + H + 1.2;
  return g;
}
// ---------- Bühne ----------
// Vorhang mit Falten von x0 bis x1, oben bei y1. raff: unten zur Seite e gerafft
function vorhang(g, f, x0, x1, y0, y1, z, col, r, { raff = 0, saum = GOLD, tief = 0.07 } = {}) {
  const n = Math.max(10, Math.round(Math.abs(x1 - x0) * 15)),
    ph = r() * 6;
  tuch(
    g,
    (u, v) => {
      let x = lerp(x0, x1, u);
      const w = v * v * (3 - 2 * v);
      if (raff) {
        const e = raff > 0 ? x1 : x0,
          k = v < 0.62 ? 1 - 0.68 * Math.sin((v / 0.62) * Math.PI * 0.5) : lerp(0.32, 0.5, (v - 0.62) / 0.38);
        x = e + (x - e) * k;
      }
      return f.p(x, lerp(y1, y0, v), z + Math.sin(u * n * 0.62 * 2 + ph) * tief * (0.5 + 0.5 * w));
    },
    n,
    7,
    (i, j) => (j === 6 ? saum : mal(col, 0.84 + 0.2 * Math.abs(Math.sin(i * 1.24)))),
  );
}
// Gemalte Kulisse: Himmel, Sonne oder Mond, Hügel, Burg, Wald oder Meer
function kulisse(g, m, W, H, r) {
  const nacht = r.is(0.3),
    hi = nacht ? [hex(0x24365c), hex(0x4a5a86)] : r.p([[hex(0x7fb2cf), hex(0xd6e4dc)], [hex(0xd98a5a), hex(0xf0d49a)]]),
    art = r.i(3),
    Q = (a, b, c, d, col, o) => g.quad(m.at(a[0], a[1], o), m.at(b[0], b[1], o), m.at(c[0], c[1], o), m.at(d[0], d[1], o), col);
  for (let i = 0; i < 5; i++) Q([0, (H * i) / 5], [W, (H * i) / 5], [W, (H * (i + 1)) / 5], [0, (H * (i + 1)) / 5], mixc(hi[1], hi[0], i / 4), 0);
  g.arc(m, W * r.r(0.2, 0.8), H * 0.76, 0, H * 0.09, 0, TAU, 14, 0, 0.012, nacht ? hex(0xf1ecdd) : hex(0xf2c230));
  if (nacht) for (let i = 0; i < 12; i++) g.arc(m, r.r(0.05, 0.95) * W, H * r.r(0.55, 0.96), 0, 0.02, 0, TAU, 4, 0, 0.012, hex(0xf3efe6));
  else for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.arc(m, W * (0.15 + i * 0.32) + j * 0.12, H * (0.66 + (i % 2) * 0.14), 0, 0.075 + (j === 1) * 0.03, 0, TAU, 8, 0, 0.014 + j * 0.002, hex(0xf6f2e8));
  const kamm = (h, a, w, col, o) => {
    const n = 16,
      y = (u) => H * (h + a * Math.sin(u * w + r0));
    const r0 = r() * 6;
    for (let i = 0; i < n; i++) Q([(W * i) / n, 0], [(W * (i + 1)) / n, 0], [(W * (i + 1)) / n, y((i + 1) / n)], [(W * i) / n, y(i / n)], col, o);
  };
  kamm(0.36, 0.07, 7, nacht ? hex(0x34506a) : hex(0x8fae8a), 0.018);
  if (art === 0) {
    // Burg auf dem Hügel
    const x = W * r.r(0.35, 0.65),
      c = nacht ? hex(0x5a5f78) : hex(0xb9a98c),
      b = H * 0.32;
    for (const [dx, w, h] of [[-0.42, 0.18, 0.62], [-0.2, 0.4, 0.4], [0.24, 0.2, 0.78], [0.5, 0.14, 0.52]]) {
      g.hx(m, x + dx - w / 2, x + dx + w / 2, b, b + h, 0.018, 0.03, c);
      if (w < 0.3) g.hq(m, x + dx - w * 0.7, x + dx + w * 0.7, x + dx - 0.01, x + dx + 0.01, b + h, b + h + 0.32, 0.018, 0.034, hex(0x9a4a3a));
      g.hx(m, x + dx - 0.02, x + dx + 0.02, b + h * 0.6, b + h * 0.75, 0.03, 0.034, nacht ? hex(0xf2c230) : P.DARK);
    }
  } else if (art === 1) {
    // Wellen und Schiff
    for (let i = 0; i < 3; i++) kamm(0.3 - i * 0.08, 0.016, 26 + i * 5, [hex(0x4f8a9a), hex(0x3f7788), hex(0x2f6476)][i], 0.022 + i * 0.006);
    const x = W * 0.45,
      y = H * 0.3;
    g.hq(m, x - 0.24, x + 0.24, x - 0.34, x + 0.36, y, y + 0.14, 0.02, 0.036, hex(0x745238));
    g.hx(m, x - 0.015, x + 0.015, y + 0.14, y + 0.75, 0.02, 0.034, hex(0x584029));
    g.hq(m, x - 0.26, x + 0.24, x - 0.2, x + 0.2, y + 0.24, y + 0.68, 0.034, 0.04, hex(0xf1e6c8));
    g.hx(m, x - 0.24, x + 0.22, y + 0.4, y + 0.5, 0.04, 0.044, hex(0xc23b2e));
  } else
    for (let i = 0; i < 9; i++) {
      // Wald
      const x = W * ((i + 0.5) / 9) + r.r(-0.1, 0.1),
        h = H * r.r(0.32, 0.56);
      g.hx(m, x - 0.03, x + 0.03, 0, h * 0.5, 0.03, 0.04, hex(0x5f402d));
      for (let j = 0; j < 3; j++) g.hq(m, x - 0.24 + j * 0.05, x + 0.24 - j * 0.05, x - 0.02, x + 0.02, h * (0.3 + j * 0.22), h * (0.62 + j * 0.22), 0.032, 0.046 + j * 0.003, mal(nacht ? hex(0x2c4a44) : hex(0x4a7a3a), 0.85 + (i % 3) * 0.14));
    }
  kamm(0.15, 0.03, 11, nacht ? hex(0x2f4638) : hex(0x6f9a48), 0.05);
}
const REQ = 8;
function requisit(g, f, x, y, z, r, S, k = r.i(REQ)) {
  const F = f.sub(x, y, z, r() * TAU);
  if (k === 0) {
    // großer Ball zum Balancieren
    const R = r.r(0.26, 0.36),
      c = [S.fa, Z.LEINEN];
    dreh(g, F, Array.from({ length: 9 }, (_, i) => [Math.sin((i / 8) * Math.PI) * R, R - Math.cos((i / 8) * Math.PI) * R]), 12, (i, j) => (i > 2 && i < 5 && r.is(0) ? GOLD : c[j % 2]));
    for (let i = 0; i < 6; i++) g.arc({ at: (u, v, o) => F.p(Math.cos(i * 1.05) * (R + o), R + v, Math.sin(i * 1.05) * (R + o) + u) }, 0, 0, 0.0, 0.05, 0, TAU, 5, 0, 0.012, GOLD);
  } else if (k === 1) {
    // Truhe mit Kostümen
    holz(g, () => {
      for (const e of [-1, 1]) g.box(F, 0, 0, e * 0.2, 0.75, 0.36, 0.05, vary(r, S.wc, 0.1)), g.box(F, e * 0.36, 0, 0, 0.05, 0.36, 0.42, vary(r, S.wc, 0.1));
      g.hex8([[-0.38, 0.36, -0.2], [0.38, 0.36, -0.2], [0.38, 0.7, -0.38], [-0.38, 0.7, -0.38], [-0.38, 0.36, -0.25], [0.38, 0.36, -0.25], [0.38, 0.7, -0.44], [-0.38, 0.7, -0.44]].map((p) => F.p(...p)), vary(r, S.wc, 0.1));
    });
    for (const x2 of [-0.25, 0.25]) g.box(F, x2, 0, 0, 0.06, 0.37, 0.47, IRON);
    for (let i = 0; i < 6; i++) {
      const c = r.p(Z.TUCH),
        a = r.r(-0.28, 0.28);
      ast(g, F, [[a, 0.34, -0.08, 0.08, 0.05], [a + r.r(-0.1, 0.1), 0.42, 0.06, 0.09, 0.05], [a + r.r(-0.1, 0.1), i % 2 ? 0.2 : 0.38, 0.25, 0.06, 0.025]], 6, c);
    }
  } else if (k === 2) {
    // Trommel mit Schlägeln
    dreh(g, F, [[0.24, 0], [0.24, 0.36], [0, 0.36]], 14, (i, j) => (i ? hex(0xeadfc6) : j % 2 ? S.fa : GOLD));
    for (const v of [0.02, 0.33]) g.cyl(F, 0, v, 0, 0.255, 0.255, 0.05, 14, S.tc, 0, false);
    for (const e of [-1, 1]) g.tube(F.p(e * 0.05, 0.39, -0.12), F.p(e * 0.14, 0.4, 0.22), 0.012, S.wc, 4), g.sphere(F.p(e * 0.05, 0.39, -0.12), 0.026, 0.026, 0.026, Z.LEINEN, 0, 5, 4);
  } else if (k === 3)
    // Keulen und Ringe
    for (let i = 0; i < 4; i++) {
      const e = F.sub(-0.3 + i * 0.16, 0, r.r(-0.1, 0.1));
      if (i < 3) dreh(g, e, [[0.02, 0], [0.018, 0.16], [0.05, 0.34], [0.03, 0.46], [0, 0.48]], 8, (a, b) => (a === 2 ? S.fa : Z.LEINEN));
      else for (let j = 0; j < 3; j++) g.arc({ at: (u, v, o) => e.p(0.2 + u, 0.02 + j * 0.03 + o, v) }, 0, 0, 0.16, 0.2, 0, TAU, 12, 0, 0.022, [S.fa, GOLD, S.pt][j]);
    }
  else if (k === 4) P.cask(g, F, r, vary(r, S.wc, 0.1));
  else if (k === 5) {
    // Hocker mit Laute
    g.cyl(F, 0, 0.36, 0, 0.2, 0.2, 0.05, 10, S.wc);
    for (let i = 0; i < 3; i++) g.tube(F.p(Math.sin(i * 2.1) * 0.12, 0.38, Math.cos(i * 2.1) * 0.12), F.p(Math.sin(i * 2.1) * 0.2, 0, Math.cos(i * 2.1) * 0.2), 0.022, S.tc, 5);
    ast(g, F, [[0, 0.44, -0.1, 0.05, 0.02], [0, 0.6, -0.04, 0.14, 0.05], [0, 0.78, 0, 0.09, 0.045], [0, 0.88, 0.02, 0.03], [0, 1.2, 0.08, 0.022], [0, 1.28, 0.05, 0.03]], 9, hex(0xa86a34));
    g.arc({ at: (u, v, o) => F.p(u, 0.66 + v, 0.03 + o) }, 0, 0, 0, 0.04, 0, TAU, 8, 0, 0.012, P.DARK);
  } else if (k === 6) {
    // Podest mit Sternen
    dreh(g, F, [[0.38, 0], [0.3, 0.34], [0.32, 0.36], [0, 0.36]], 12, (i, j) => (i === 0 ? (j % 2 ? S.fa : S.fb) : GOLD));
  } else {
    // Feuerschale auf Stab
    g.tube(F.p(0, 0, 0), F.p(0, 1.05, 0), 0.025, IRON, 5);
    for (let i = 0; i < 3; i++) g.tube(F.p(0, 0.25, 0), F.p(Math.sin(i * 2.1) * 0.24, 0, Math.cos(i * 2.1) * 0.24), 0.018, IRON, 4);
    dreh(g, F, [[0.03, 1.02], [0.16, 1.14], [0.15, 1.15], [0, 1.08]], 9, IRON);
    for (let i = 0; i < 9; i++) g.leaf(F.p(r.r(-0.07, 0.07), 1.18 + r() * 0.2, r.r(-0.07, 0.07)), 0.17, [0, 1, 0], r.p([hex(0xffa028), hex(0xff6a12), hex(0xffd45a)]), K.fire);
    const p = F.p(0, 1.3, 0);
    g.out.lamps.push([p[0], p[2], 3.6, p[1]]);
  }
}
// Lachende und weinende Maske
function masken(g, f, y, z, s) {
  for (const e of [-1, 1]) {
    const F = f.sub(e * 0.2 * s, y, z, 0),
      m = { at: (u, v, o) => F.p(u * s, v * s, o) };
    g.sphere(F.p(0, 0, 0), 0.17 * s, 0.21 * s, 0.06, e < 0 ? hex(0xf1e6c8) : GOLD, 0, 10, 7);
    for (const k of [-1, 1]) {
      g.beam(m, k * 0.03, 0.05 - e * 0.012, k * 0.1, 0.05 + e * 0.02, 0.034, 0.03, 0.06, P.DARK);
      g.beam(m, k * 0.025, 0.095 - e * 0.02, k * 0.12, 0.1 + e * 0.018, 0.018, 0.03, 0.062, e < 0 ? hex(0xb8a888) : hex(0x9a7420));
    }
    g.beam(m, 0, 0.05, 0, -0.03, 0.03, 0.04, 0.085, e < 0 ? hex(0xe0d2ae) : hex(0xc79a2c));
    g.arc(m, 0, e < 0 ? -0.03 : -0.15, 0.05, 0.085, e < 0 ? Math.PI + 0.3 : 0.3, e < 0 ? TAU - 0.3 : Math.PI - 0.3, 6, 0.03, 0.066, P.DARK);
  }
}
// Bankreihen fürs Publikum im Feld x ±X, z0 bis z1, Blick nach hinten
function reihen(g, B, X, z0, z1, r, S) {
  const n = Math.min(5, Math.floor((z1 - z0) / 1.05));
  for (let i = 0; i < n; i++) {
    const z = z0 + 0.5 + i * 1.05,
      m = X > 2.2 ? 2 : 1;
    for (let j = 0; j < m; j++) {
      const L = m === 1 ? Math.min(X * 2 - 0.2, 3) : Math.min(X - 0.5, 3.4),
        x = m === 1 ? 0 : (j ? 1 : -1) * (L / 2 + 0.45),
        a = Math.atan2(-x * 0.12, 1) + r.r(-0.03, 0.03),
        e = B.auf(x, z, a);
      holz(g, () => {
        for (const q of [-0.08, 0.08]) g.box(e, 0, 0.4, q, L, 0.055, 0.15, vary(r, S.wc, 0.15));
        for (const q of L > 2 ? [-0.42, 0, 0.42] : [-0.38, 0.38]) g.tube(e.p(q * L, 0.4, 0), e.p(q * L, -0.15, 0), 0.09, vary(r, S.tc, 0.12), 7);
      });
      for (let k = 0; k < Math.floor(L / 0.75); k++)
        if (r.is(0.7)) {
          const p = e.p((k + 0.5) * 0.75 - L / 2, 0.455, 0);
          (g.out.seats ??= []).push({ x: p[0], y: p[1], z: p[2], a: e.r + Math.PI });
        }
    }
  }
}
export function buehne(it, ctx) {
  const g = new ctx.G(it.seed),
    S = Z.stil(it),
    r = rng(it.seed, 63),
    w = it.w || 6,
    d = it.d || 5,
    so = Z.sorte(it, w < 5 ? BUEHNE.slice(0, 3) : BUEHNE),
    B = Z.boden(it, ctx, w * 0.45, d * 0.45),
    f = B.f,
    ty = () => vary(r, S.tc, 0.12),
    wy = () => vary(r, S.wc, 0.14),
    st = [S.fa, S.fb],
    vorh = r.p([hex(0x9a2430), hex(0x7a2438), hex(0x2f4a7a), hex(0x3a6a4a), S.fa]);
  g.out.platz = [];
  let oben = 4;
  // Publikum: hinten steht die Bühne, davor die Bänke
  const W = Math.min(w - 0.5, so === 'puppen' ? 2.4 : so === 'wagen' ? 5.2 : 9.5),
    tief = d > 5.4 ? clamp(d * 0.45, 2.7, 4.4) : d - 0.5,
    zb = -d / 2 + 0.25, // Rückwand
    zf = zb + tief; // Bühnenkante
  // Bretterboden auf Böcken, mit Tuch verkleidet
  const boden = (x0, x1, z0, z1, h) => {
    const n = Math.round((x1 - x0) / 0.24);
    for (let i = 0; i < n; i++) holz(g, () => g.box(f, lerp(x0, x1, (i + 0.5) / n), h - 0.06, (z0 + z1) / 2 + r.r(-0.02, 0.02), (x1 - x0) / n - 0.012, 0.06, z1 - z0, wy()));
    const m = Math.max(2, Math.round((x1 - x0) / 1.6));
    for (let i = 0; i <= m; i++) {
      const x = lerp(x0 + 0.1, x1 - 0.1, i / m);
      for (const z of [z0 + 0.12, z1 - 0.12]) {
        const y = ((p) => B.h(p[0], p[2]) - f.y)(f.p(x, 0, z));
        balken(g, f, [x, y - 0.15, z], [x, h - 0.06, z], 0.13, 0.13, ty());
      }
      balken(g, f, [x, h - 0.13, z0], [x, h - 0.13, z1], 0.11, 0.14, ty());
    }
    for (const x of [x0 + 0.02, x1 - 0.02]) balken(g, f, [x, h - 0.14, z0], [x, h - 0.14, z1], 0.08, 0.16, ty());
    balken(g, f, [x0, h - 0.14, z1 + 0.02], [x1, h - 0.14, z1 + 0.02], 0.09, 0.17, ty());
  };
  const treppe = (x, z, h, a) => {
    const e = f.sub(x, 0, z, a),
      p = e.p(0, 0, h * 0.9),
      y0 = B.h(p[0], p[2]) - f.y,
      n = Math.max(3, Math.round((h - y0) / 0.21));
    for (let i = 1; i < n; i++) g.box(e, 0, lerp(h, y0, i / n) - 0.05, (i - 0.35) * 0.25, 0.85, 0.05, 0.27, wy());
    for (const q of [-0.42, 0.42]) balken(g, e, [q, h - 0.12, 0], [q, y0 - 0.05, n * 0.25 - 0.1], 0.06, 0.2, ty());
  };
  const schurz = (x0, x1, z, h, c) => {
    tuch(g, (u, v) => f.p(lerp(x0, x1, u), lerp(h - 0.1, 0.06, v), z + 0.05 + 0.03 * Math.sin(u * (x1 - x0) * 9)), Math.round((x1 - x0) * 5), 3, (i) => mal(c, 0.88 + (i % 2) * 0.16));
    zacken(g, (u) => f.p(lerp(x0, x1, u), h - 0.06, z + 0.1), Math.round((x1 - x0) / 0.32), 0.24, (i) => st[i % 2], S.ri % 3);
  };
  if (so === 'vorhang') {
    const h = r.r(0.85, 1.05),
      H = h + clamp(2.3 + W * 0.08, 2.3, 3.0),
      X = W / 2,
      zh = zb + tief * 0.36, // Kulisse
      dach = r.i(3);
    boden(-X, X, zb, zf, h);
    schurz(-X, X, zf, h, r.is(0.5) ? vorh : S.pt);
    const ps = [[-X + 0.08, zf - 0.08], [X - 0.08, zf - 0.08], [-X + 0.08, zb + 0.08], [X - 0.08, zb + 0.08]];
    for (const [i, [x, z]] of ps.entries()) {
      balken(g, f, [x, h - 0.05, z], [x, H - (i > 1 ? 0.35 : 0), z], 0.14, 0.14, ty());
      if (i < 2) {
        // bemalte Bänder am Pfosten
        for (let k = 0; k < 6; k++) g.box(f, x, h + 0.2 + k * ((H - h - 0.5) / 6), z, 0.17, 0.1, 0.17, k % 2 ? GOLD : S.fa);
        g.sphere(f.p(x, H + 0.32, z), 0.11, 0.11, 0.11, GOLD, 0, 8, 6);
      }
    }
    balken(g, f, [-X, H, zf - 0.08], [X, H, zf - 0.08], 0.15, 0.2, ty());
    balken(g, f, [-X, H - 0.35, zb + 0.08], [X, H - 0.35, zb + 0.08], 0.13, 0.14, ty());
    for (const e of [-1, 1]) {
      balken(g, f, [e * (X - 0.08), H - 0.03, zf], [e * (X - 0.08), H - 0.38, zb], 0.12, 0.13, ty());
      balken(g, f, [e * (X - 0.08), H - 0.65, zf - 0.1], [e * (X - 0.75), H - 0.06, zf - 0.1], 0.1, 0.1, ty());
    }
    // Kulisse und seitliche Bahnen
    const m = Z.wallMap(f, -X + 0.25, zh, X - 0.25, zh, h + 0.05);
    kulisse(g, m, m.L, H - h - 0.55, r);
    g.box(f, 0, h, zh - 0.05, m.L + 0.1, H - h - 0.45, 0.05, mal(S.wc, 0.8));
    // Vorhänge: großer Samtvorhang vorn gerafft
    const o = zf - 0.24;
    vorhang(g, f, -X + 0.14, -X * 0.12, h + 0.02, H - 0.1, o, vorh, r, { raff: -1 });
    vorhang(g, f, X * 0.12, X - 0.14, h + 0.02, H - 0.1, o, vorh, r, { raff: 1 });
    for (const e of [-1, 1]) {
      const y = lerp(H - 0.1, h, 0.62);
      ast(g, f, [[e * (X - 0.12), y + 0.04, o + 0.1, 0.028], [e * (X - 0.12 - X * 0.16), y - 0.06, o + 0.13, 0.03], [e * (X - 0.12 - X * 0.3), y, o + 0.06, 0.028]], 5, GOLD);
      ast(g, f, [[e * (X - 0.14), y, o + 0.12, 0.03], [e * (X - 0.14), y - 0.22, o + 0.12, 0.045], [e * (X - 0.14), y - 0.36, o + 0.12, 0.01]], 6, GOLD);
    }
    // Lambrequin mit Goldrand
    zacken(g, (u) => f.p(lerp(-X, X, u), H - 0.08, zf + 0.02), Math.round(W / 0.42), 0.48, (i) => (i % 2 ? vorh : mal(vorh, 0.8)), 1);
    zacken(g, (u) => f.p(lerp(-X, X, u), H - 0.06, zf + 0.04), Math.round(W / 0.21), 0.14, () => GOLD, 0);
    // Dach aus Stoffbahnen oder gemalter Giebel
    const n = Math.round(W / 0.5);
    if (dach < 2) {
      const yo = dach ? 0.75 : 0.28;
      tuch(g, (u, v) => ((x, q) => f.p(x, H + 0.12 - q * 0.36 + (dach ? yo * (1 - Math.abs(u - 0.5) * 2) : yo * Math.sin(q * Math.PI) * 0.3) - 0.05 * Math.sin(v * Math.PI), lerp(zf + 0.3, zb - 0.15, q)))(lerp(-X - 0.2, X + 0.2, u), v), n, 5, (i) => st[i % 2]);
      zacken(g, (u) => f.p(lerp(-X - 0.2, X + 0.2, u), H + 0.12 + (dach ? yo * (1 - Math.abs(u - 0.5) * 2) : 0), zf + 0.3), n, 0.24, (i) => st[i % 2], S.ri % 3);
      for (const e of [-1, 1]) zacken(g, (u) => f.p(e * (X + 0.2), H + 0.12 - u * 0.36, lerp(zf + 0.3, zb - 0.15, u)), Math.round(tief / 0.5), 0.2, (i) => st[i % 2], S.ri % 3);
      oben = H + 0.9;
    } else {
      tuch(g, (u, v) => f.p(lerp(-X - 0.1, X + 0.1, u), H + 0.1 - v * 0.4 - 0.08 * Math.sin(v * Math.PI), lerp(zf, zb - 0.12, v)), n, 4, (i) => st[i % 2]);
      const q = Z.wallMap(f, -X, zf + 0.02, X, zf + 0.02, H + 0.08),
        N = 14,
        y = (u) => 0.18 + 0.62 * Math.sin(u * Math.PI) ** 0.8;
      for (let i = 0; i < N; i++) {
        g.hex8([[i, 0, 0], [i + 1, 0, 0], [i + 1, 1, 0], [i, 1, 0], [i, 0, 0.06], [i + 1, 0, 0.06], [i + 1, 1, 0.06], [i, 1, 0.06]].map(([a, v, o2]) => q.at((q.L * a) / N, v * y(a / N), o2)), S.pt);
        g.hex8([[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]].flatMap((e) => [e]).map(([a, v]) => q.at((q.L * a) / N, y(a / N) + v * 0.08 - 0.02, 0)).concat([[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]].map(([a, v]) => q.at((q.L * a) / N, y(a / N) + v * 0.08 - 0.02, 0.11))), GOLD);
      }
      oben = H + 1.1;
    }
    masken(g, f, H + (dach === 1 ? 0.35 : dach ? 0.45 : 0.12), zf + (dach === 2 ? 0.14 : dach ? 0.3 : 0.36), dach === 0 ? 0.8 : 1.05);
    const seite = r.p([-1, 1]);
    if (W + 1.5 < w) treppe(seite * X, (zf + zb) / 2 + 0.6, h, (seite * Math.PI) / 2);
    else treppe(seite * X * 0.55, zf + 0.06, h, 0);
    // Rampenlichter
    for (let i = 0; i < Math.max(3, Math.round(W / 1.3)); i++) {
      const x = lerp(-X + 0.3, X - 0.3, (i + 0.5) / Math.max(3, Math.round(W / 1.3)));
      dreh(g, f, [[0.1, h], [0.13, h + 0.07], [0.03, h + 0.04]], 8, GOLD, { x, z: zf - 0.1 });
      g.sphere(f.p(x, h + 0.09, zf - 0.13), 0.035, 0.06, 0.035, hex(0xffc868), K.glow, 6, 4);
      if (i % 2 === 0) {
        const p = f.p(x, h + 0.3, zf - 0.2);
        g.out.lamps.push([p[0], p[2], 3, p[1]]);
      }
    }
    const k = clamp(Math.round(W / 1.4), 2, 6);
    for (let i = 0; i < k; i++) requisit(g, f, lerp(-X + 0.7, X - 0.7, (i + 0.5) / k), h, lerp(zh + 0.45, zf - 0.75, r()), r, S, (i + r.i(REQ)) % REQ);
    for (const e of [-1, 1]) if (r.is(0.7)) flag(g, f, e * (X - 0.08), H + 0.3, zf - 0.08, S.fa, r, { h: 1.1, l: 0.85, w: 0.4 });
  } else if (so === 'wagen') {
    // Wagen mit herabgelassener Seite
    const h = 1.02,
      X = Math.min(W, 4.6) / 2,
      D = 1.75,
      z0 = Math.min(zb + 0.1, zf - D - 0.9),
      z1 = z0 + D,
      kl = Math.min(1.1, d / 2 - z1 - 0.1),
      H = h + 2.0;
    for (const x of [-X * 0.66, X * 0.66]) {
      for (const z of [z0 + 0.02, z1 - 0.02]) {
        const y = ((p) => B.h(p[0], p[2]) - f.y)(f.p(x, 0, z));
        mini.wheel(g, f.sub(x, y, z), r, 0.5);
      }
      g.tube(f.p(x, 0.5, z0 - 0.1), f.p(x, 0.5, z1 + 0.1), 0.05, S.tc, 6);
      balken(g, f, [x, 0.5, (z0 + z1) / 2], [x, h - 0.06, (z0 + z1) / 2], 0.16, 1.1, ty());
    }
    const n = Math.round((2 * X) / 0.24);
    for (let i = 0; i < n; i++) holz(g, () => g.box(f, lerp(-X, X, (i + 0.5) / n), h - 0.06, (z0 + z1) / 2, (2 * X) / n - 0.012, 0.06, D, wy()));
    // Klappe als Bühne, auf Stützen
    if (kl > 0.35) {
      for (let i = 0; i < n; i++) holz(g, () => g.box(f, lerp(-X, X, (i + 0.5) / n), h - 0.06, z1 + kl / 2 + 0.02, (2 * X) / n - 0.012, 0.05, kl, wy()));
      for (const x of [-X + 0.2, 0, X - 0.2]) {
        const y = ((p) => B.h(p[0], p[2]) - f.y)(f.p(x, 0, z1 + kl - 0.1));
        balken(g, f, [x, y - 0.1, z1 + kl - 0.1], [x, h - 0.06, z1 + kl - 0.1], 0.1, 0.1, ty());
      }
      schurz(-X, X, z1 + kl, h, S.pt);
    }
    // Rückwand und Seiten bemalt
    const m = Z.wallMap(f, -X + 0.05, z0 + 0.06, X - 0.05, z0 + 0.06, h);
    kulisse(g, m, m.L, 1.75, r);
    g.box(f, 0, h, z0, 2 * X, 1.85, 0.07, S.pt);
    for (const e of [-1, 1]) {
      const N = 5;
      for (let i = 0; i < N; i++) g.box(f, e * (X - 0.03), h, z0 + 0.05 + ((i + 0.5) / N) * D * 0.55, 0.05, 1.7, (D * 0.55) / N - 0.01, vary(r, i % 2 ? S.pt : S.fa, 0.05));
      balken(g, f, [e * (X - 0.05), h, z1 - 0.06], [e * (X - 0.05), H - 0.05, z1 - 0.06], 0.1, 0.1, GOLD);
    }
    // Tonnendach aus Stoff über Bügeln
    const na = 12,
      Rz = D / 2 + 0.22,
      b = (a) => [H - 0.12 + Math.sin(a) * 0.62, (z0 + z1) / 2 - Math.cos(a) * Rz],
      nx = Math.round((2 * X + 0.4) / 0.42);
    tuch(g, (u, v) => ((q) => f.p(lerp(-X - 0.2, X + 0.2, u), q[0], q[1]))(b(v * Math.PI)), nx, na, (i) => st[i % 2]);
    for (const e of [-1, 1]) {
      zacken(g, (u) => ((q) => f.p(lerp(-X - 0.2, X + 0.2, u), q[0], q[1]))(b(e > 0 ? Math.PI : 0)), nx, 0.22, (i) => st[i % 2], S.ri % 3);
      for (let i = 0; i < na; i++) {
        const [p, q] = [b((i / na) * Math.PI), b(((i + 1) / na) * Math.PI)];
        g.quad(f.p(e * X, H - 0.14, p[1]), f.p(e * X, H - 0.14, q[1]), f.p(e * X, q[0] - 0.02, q[1]), f.p(e * X, p[0] - 0.02, p[1]), S.pt);
      }
      g.arc({ at: (u, v, o) => f.p(e * (X + 0.01 + o), H + 0.12 + v, (z0 + z1) / 2 + u) }, 0, 0, 0.0, 0.16, 0, TAU, 12, 0, 0.03, GOLD);
      balken(g, f, [e * X, H - 0.12, z0 - 0.15], [e * X, H - 0.12, z1 + 0.15], 0.09, 0.09, ty());
    }
    masken(g, f, H + 0.12, z1 + 0.16, 0.9);
    vorhang(g, f, -X + 0.08, -X * 0.45, h, H - 0.15, z1 - 0.12, vorh, r, { raff: -1 });
    vorhang(g, f, X * 0.45, X - 0.08, h, H - 0.15, z1 - 0.12, vorh, r, { raff: 1 });
    // Deichsel, Stufen, Kisten
    const e = r.p([-1, 1]);
    balken(g, f, [e * X, 0.55, (z0 + z1) / 2], [e * Math.min(X + 1.5, w / 2), 0.12, (z0 + z1) / 2], 0.09, 0.09, ty());
    treppe(-e * X, (z0 + z1) / 2 + 0.2, h, (-e * Math.PI) / 2);
    for (let i = 0; i < 3; i++) requisit(g, f, lerp(-X + 0.7, X - 0.7, i / 2), h, kl > 0.5 && i % 2 ? z1 + 0.3 : (z0 + z1) / 2, r, S, (i * 3 + r.i(REQ)) % REQ);
    for (const x of [-X, X]) haenger(g, f.p(x * 0.97, H - 0.1, z1 + 0.22), 0.1, r, 3.4, 1);
    flag(g, f, 0, H + 0.48, (z0 + z1) / 2, S.fa, r, { h: 1.2, l: 0.9, w: 0.42 });
    oben = H + 1.6;
  } else if (so === 'puppen') {
    // Kasperlebude
    const X = r.r(0.85, 1.05),
      D = 0.62,
      h = 1.12,
      z = Math.min(zb + 0.9, 0),
      F = f.sub(0, 0, z),
      H = 2.5,
      n = 10;
    for (const x of [-X, X]) for (const q of [-D, D]) balken(g, F, [x, -0.2, q], [x, H, q], 0.09, 0.09, GOLD);
    const wand = (a, b, y0, y1, k) => tuch(g, (u, v) => F.p(lerp(a[0], b[0], u), lerp(y0, y1, v), lerp(a[1], b[1], u)), k, 2, (i) => st[i % 2]);
    wand([-X, D], [X, D], 0.02, h, n);
    wand([-X, -D], [X, -D], 0.02, H, n);
    for (const e of [-1, 1]) wand([e * X, -D], [e * X, D], 0.02, H, 6);
    g.box(F, 0, h, D + 0.05, 2 * X + 0.25, 0.07, 0.34, S.pt);
    zacken(g, (u) => F.p(lerp(-X - 0.1, X + 0.1, u), h, D + 0.22), 9, 0.22, (i) => (i % 2 ? GOLD : S.pt), 1);
    const m = Z.wallMap(F, -X + 0.05, -D + 0.08, X - 0.05, -D + 0.08, h);
    kulisse(g, m, m.L, H - h, r);
    vorhang(g, F, -X + 0.05, -X * 0.2, h + 0.06, H - 0.05, D - 0.04, vorh, r, { raff: -1, tief: 0.04 });
    vorhang(g, F, X * 0.2, X - 0.05, h + 0.06, H - 0.05, D - 0.04, vorh, r, { raff: 1, tief: 0.04 });
    // Giebel
    const q = Z.wallMap(F, -X - 0.12, D + 0.06, X + 0.12, D + 0.06, H - 0.12);
    for (let i = 0; i < 10; i++) {
      const y = (u) => 0.22 + 0.5 * Math.sin(u * Math.PI);
      g.quad(q.at((q.L * i) / 10, 0, 0.02), q.at((q.L * (i + 1)) / 10, 0, 0.02), q.at((q.L * (i + 1)) / 10, y((i + 1) / 10), 0.02), q.at((q.L * i) / 10, y(i / 10), 0.02), S.pt);
      g.tube(q.at((q.L * i) / 10, y(i / 10), 0.03), q.at((q.L * (i + 1)) / 10, y((i + 1) / 10), 0.03), 0.045, GOLD, 5);
    }
    masken(g, F, H + 0.16, D + 0.12, 0.72);
    for (const e of [-1, 1]) tuch(g, (u, v) => F.p(e * (1 - v) * (X + 0.16), H + 0.03 + v * 0.6 - 0.05 * Math.sin(v * Math.PI), lerp(-D - 0.12, D + 0.05, u)), 5, 4, (i, j) => st[j % 2]);
    flag(g, F, 0, H + 0.55, 0, S.fa, r, { h: 0.95, l: 0.75, w: 0.36 });
    // Puppen: Kasper, König, Krokodil
    const pu = (x, k) => {
      const e = F.sub(x, h + 0.08, D - 0.16),
        c = [S.fa, hex(0x5b4a78), hex(0x55803a)][k];
      if (k === 2) {
        ast(g, e, [[0, 0, -0.1, 0.07], [0, 0.2, -0.05, 0.075], [0, 0.32, 0.08, 0.07, 0.05], [0, 0.33, 0.28, 0.04, 0.025]], 7, c);
        ast(g, e, [[0, 0.24, 0.06, 0.05, 0.03], [0, 0.23, 0.27, 0.035, 0.018]], 6, mal(c, 1.2));
        for (const s of [-1, 1]) g.sphere(e.p(s * 0.045, 0.38, 0.06), 0.026, 0.026, 0.026, Z.LEINEN, 0, 6, 4), g.sphere(e.p(s * 0.045, 0.385, 0.082), 0.011, 0.011, 0.008, P.DARK, 0, 4, 3);
        for (let i = 0; i < 5; i++) g.cyl(e, 0.03, 0.27, 0.13 + i * 0.03, 0.01, 0.002, 0.03, 3, Z.LEINEN, 0, false);
        return;
      }
      dreh(g, e, [[0.13, 0], [0.07, 0.26], [0.04, 0.3]], 9, (i, j) => (j % 3 ? c : GOLD), { falt: 0.1, nf: 3 });
      g.sphere(e.p(0, 0.39, 0), 0.09, 0.1, 0.09, hex(0xe8b48c), 0, 9, 6);
      g.sphere(e.p(0, 0.38, 0.1), 0.025, 0.025, 0.04, hex(0xd8806a), 0, 5, 4);
      for (const s of [-1, 1]) {
        g.sphere(e.p(s * 0.035, 0.42, 0.078), 0.012, 0.014, 0.01, P.DARK, 0, 4, 3);
        ast(g, e, [[s * 0.06, 0.24, 0, 0.032], [s * 0.17, 0.3, 0.07, 0.03], [s * 0.2, 0.34, 0.09, 0.028]], 5, c);
        g.sphere(e.p(s * 0.21, 0.36, 0.1), 0.03, 0.03, 0.03, hex(0xe8b48c), 0, 5, 4);
      }
      if (k) {
        g.cyl(e, 0, 0.45, 0, 0.075, 0.09, 0.07, 9, GOLD, 0, false);
        ast(g, e, [[0, 0.33, 0.06, 0.05, 0.025], [0, 0.24, 0.09, 0.02]], 5, hex(0xf1ecdd));
      } else {
        ast(g, e, [[0, 0.44, 0, 0.095], [0, 0.56, -0.02, 0.06], [0.08, 0.63, -0.04, 0.03], [0.15, 0.56, -0.04, 0.012]], 8, S.fa);
        g.sphere(e.p(0.16, 0.54, -0.04), 0.028, 0.028, 0.028, GOLD, 0, 6, 4);
      }
    };
    const a = r.i(3);
    pu(-X * 0.42, a);
    pu(X * 0.36, (a + 1) % 3);
    haenger(g, F.p(X + 0.12, H - 0.12, D + 0.1), 0.08, r, 3.4, 1);
    requisit(g, F, X + 0.55, 0, 0.2, r, S, 1);
    requisit(g, F, -X - 0.55, 0, 0.35, r, S, 2);
    if (d / 2 - z - D - 1.1 > 0.9) reihen(g, B, w / 2, z + D + 1.0, d / 2, r, S);
    // Wimpel von der Bude zu Stangen am Rand
    if (w > 4)
      for (const e of [-1, 1]) {
        const p = B.auf(e * (w / 2 - 0.2), Math.min(d / 2 - 0.3, z + 2.6));
        balken(g, p, [0, -0.2, 0], [0, 2.5, 0], 0.08, 0.08, ty());
        g.sphere(p.p(0, 2.55, 0), 0.07, 0.07, 0.07, GOLD, 0, 6, 4);
        bunting(g, F.p(e * X, H, D), p.p(0, 2.45, 0), r, [S.fa, S.fb, S.pt]);
      }
    oben = H + 1.5;
  } else {
    // Hochseil zwischen zwei Masten, darunter die Manege
    const X = Math.min(w / 2 - 0.55, 6),
      h = r.r(3.0, 3.8),
      zr = zb + Math.min(tief, 3.6) / 2,
      y = [];
    for (const e of [-1, 1]) {
      const yb = ((p) => B.h(p[0], p[2]) - f.y)(f.p(e * X, 0, zr));
      ast(g, f, [[e * X, yb - 0.4, zr, 0.12], [e * X, h, zr, 0.1], [e * X, h + 1.7, zr, 0.07]], 9, (i, j) => (j % 2 ? S.fa : S.fb));
      for (let i = 0; i < 4; i++) g.cyl(f, e * X, lerp(yb + 0.3, h - 0.5, i / 3), zr, 0.135, 0.135, 0.1, 9, GOLD, 0, false);
      // Plattform mit Leiter
      holz(g, () => {
        for (let i = 0; i < 4; i++) g.box(f, e * (X + 0.02) + (i - 1.5) * 0.2, h - 0.1, zr, 0.19, 0.06, 0.8, wy());
        for (const q of [-0.3, 0.3]) balken(g, f, [e * X, h - 0.55, zr], [e * X + q, h - 0.12, zr + q * 0.6], 0.06, 0.06, ty());
      });
      for (const q of [-0.2, 0.2]) balken(g, f, [e * X + q, yb - 0.05, zr + 0.75], [e * X + q, h + 0.5, zr + 0.42], 0.055, 0.055, wy());
      for (let i = 1; i < h / 0.32; i++) {
        const t = (i * 0.32) / (h + 0.5);
        g.tube(f.p(e * X - 0.2, yb + i * 0.32, zr + 0.75 - 0.33 * t), f.p(e * X + 0.2, yb + i * 0.32, zr + 0.75 - 0.33 * t), 0.018, S.wc, 4);
      }
      // Abspannung
      for (const q of [-1, 1]) {
        const p = B.auf(e * Math.min(X + 0.45, w / 2 - 0.1), clamp(zr + q * 2.4, -d / 2 + 0.15, d / 2 - 0.15));
        g.tube(f.p(e * X, h + 0.5, zr), p.p(0, 0.12, 0), 0.014, Z.SEIL, 3);
        balken(g, p, [0, -0.1, 0], [0, 0.24, 0], 0.05, 0.05, S.wc);
      }
      flag(g, f, e * X, h + 1.6, zr, S.fa, r, { h: 0.9, l: 0.9, w: 0.42 });
      y.push(yb);
    }
    const sg = (u) => [lerp(-X, X, u), h + 0.02 - 0.1 * Math.sin(u * Math.PI), zr];
    for (let i = 0; i < 10; i++) g.tube(f.p(...sg(i / 10)), f.p(...sg((i + 1) / 10)), 0.022, Z.SEIL, 5);
    bunting(g, f.p(-X, h + 1.5, zr), f.p(X, h + 1.5, zr), r, [S.fa, S.fb, GOLD]);
    // Einrad auf dem Seil mit Schirm und Stange
    const u = r.r(0.3, 0.7),
      q = sg(u),
      m = { at: (a, b, o) => f.p(q[0] + a, q[1] + 0.26 + b, q[2] + o) };
    g.arc(m, 0, 0, 0.19, 0.23, 0, TAU, 14, -0.02, 0.02, IRON);
    for (let i = 0; i < 4; i++) g.beam(m, -Math.cos(i * 0.785) * 0.2, -Math.sin(i * 0.785) * 0.2, Math.cos(i * 0.785) * 0.2, Math.sin(i * 0.785) * 0.2, 0.012, -0.006, 0.006, GOLD);
    g.tube(m.at(0, 0, 0), m.at(0, 0.5, 0), 0.02, IRON, 5);
    g.box(f, q[0], q[1] + 0.74, q[2], 0.26, 0.05, 0.13, S.fa);
    g.tube(m.at(-1.1, 0.62, 0.02), m.at(1.1, 0.62, 0.02), 0.016, S.wc, 4);
    for (const e of [-1, 1]) g.sphere(m.at(e * 1.1, 0.62, 0.02), 0.06, 0.06, 0.06, e > 0 ? S.fa : GOLD, 0, 7, 5);
    // Manege: Ring aus bemalten Balken, Podeste, Requisiten
    const Rm = Math.min(X - 0.7, tief / 2 + 0.1, 2.4),
      nn = 14;
    for (let i = 0; i < nn; i++) {
      const a = (i / nn) * TAU;
      if (Math.cos(a) > 0.9) continue;
      const e = B.auf(Math.sin(a) * Rm, zr + Math.cos(a) * Rm, a);
      g.box(e, 0, -0.1, 0, (TAU * Rm) / nn - 0.04, 0.36, 0.2, i % 2 ? S.fa : S.fb);
      g.box(e, 0, 0.26, 0, (TAU * Rm) / nn - 0.02, 0.05, 0.28, GOLD);
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + 0.6,
        e = B.auf(Math.sin(a) * Rm * 0.58, zr + Math.cos(a) * Rm * 0.58);
      requisit(g, e, 0, 0, 0, r, S, [6, 0, 7, 3, 2][i]);
    }
    if (d > 6) reihen(g, B, w / 2, zr + Rm + 0.9, d / 2, r, S);
    oben = h + 2.6;
  }
  if ((so === 'vorhang' || so === 'wagen') && d > 5.4) reihen(g, B, w / 2, zf + 1.3, d / 2, r, S);
  else if (so !== 'puppen')
    for (let i = 0; i < Math.min(6, Math.floor(w / 1.1)); i++) {
      const p = f.p(lerp(-w * 0.4, w * 0.4, (i + 0.5) / Math.min(6, Math.floor(w / 1.1))), 0, d / 2 + 0.6 + (i % 2) * 0.4),
        q = f.p(0, 0, d / 2 + 1.4);
      g.out.platz.push({ k: 'markt', x: p[0], z: p[2], a: f.r + Math.PI, e: [p[0] + (q[0] - p[0]) * 0.1, p[2] + (q[2] - p[2]) * 0.1] });
    }
  g.out.top = f.y + oben;
  return g;
}
// ---------- Banner ----------
// langes Tuch von einer Querstange, mit Spitzen und Zeichen
function hang(g, f, y, z, w, h, r, S) {
  const c = S.fa,
    c2 = S.fb,
    form = r.i(3),
    p = f.p(0, y, z);
  cloth(
    g,
    (u, v) => {
      const e = Math.max(0, (v - 0.78) / 0.22),
        x = (u - 0.5) * (form === 0 ? 1 - e * 0.98 : 1);
      return f.p(x * w, y - v * h + (form === 1 ? e * (1 - Math.abs(u - 0.5) * 2) * h * 0.18 : form === 2 ? e * Math.abs(Math.sin(u * Math.PI * 3)) * -0.12 : 0), z);
    },
    8,
    10,
    (i, j) => (i === 0 || i === 7 || j === 0 ? c2 : S.ri % 3 === 0 && i > 3 ? S.pt : S.ri % 3 === 1 && j % 4 < 2 ? mal(c, 0.82) : c),
    p,
    (u, v) => v * 0.42,
  );
}
export function banner(it, ctx) {
  const g = new ctx.G(it.seed),
    S = Z.stil(it),
    r = rng(it.seed, 64),
    so = Z.sorte(it, BANNER),
    B = Z.boden(it, ctx, 0.5),
    f = B.f,
    mast = (F, H, d = 0.075) => {
      const mu = r.i(3);
      if (mu === 0) dreh(g, F, Array.from({ length: 13 }, (_, i) => [lerp(d, d * 0.6, i / 12), lerp(-0.3, H, i / 12)]), 8, (i, j) => ((i + j) % 8 < 4 ? S.fa : S.fb));
      else ast(g, F, [[0, -0.3, 0, d], [0, H * 0.5, 0, d * 0.85], [0, H, 0, d * 0.6]], 8, mu === 1 ? S.wc : S.pt);
      dreh(g, F, [[d * 0.8, H], [d * 1.4, H + 0.05], [d * 0.6, H + 0.1], [d * 1.5, H + 0.2], [0, H + 0.4]], 8, GOLD);
    },
    fuss = (F, k = r.i(3)) => {
      if (k === 0) {
        Z.stufen(g, F, 0.36, 2, B.tief, S.sc, r, { b: 0.2, h: 0.15 });
        g.cyl(F, 0, 0.1, 0, 0.36, 0.2, 0.42, 8, P.stoneC(r, S.sc, 0.4));
      } else if (k === 1)
        for (let i = 0; i < 4; i++) {
          const e = F.sub(0, 0, 0, i * 1.571);
          balken(g, e, [0.55, 0, 0], [0.05, 0.75, 0], 0.08, 0.08, vary(r, S.tc, 0.1));
          balken(g, e, [0.62, 0.03, 0], [0, 0.03, 0], 0.1, 0.1, vary(r, S.tc, 0.1));
        }
      else {
        Z.kuebel(g, F, 0, -0.05, 0, 0.34, 0.46, r, r.p([0, 2]), S);
        for (let i = 0; i < 4; i++) Z.busch(g, F.p(Math.sin(i * 1.57) * 0.2, 0.42, Math.cos(i * 1.57) * 0.2), 0.16, r, { n: 9, b: 7 });
      }
    };
  let oben;
  if (so === 'mast') {
    const H = r.r(5, 7.2);
    mast(f, H, 0.09);
    fuss(f);
    flag(g, f, 0, H - 2.0, 0, S.fa, r, { h: 2.0, l: r.r(1.9, 2.7), w: r.r(0.95, 1.35), pole: false });
    if (r.is(0.4)) flag(g, f, 0, H - 3.3, 0, S.pt, r, { h: 1.9, l: 1.7, w: 0.5, pole: false });
    g.tube(f.p(0.1, H - 0.1, 0), f.p(0.09, 1.0, 0.03), 0.01, Z.SEIL, 3);
    oben = H + 0.4;
  } else if (so === 'standarte') {
    const H = r.r(3.6, 4.8),
      w = r.r(0.85, 1.25),
      h = r.r(1.7, 2.5);
    mast(f, H, 0.075);
    fuss(f);
    g.tube(f.p(-w / 2 - 0.14, H - 0.25, 0.09), f.p(w / 2 + 0.14, H - 0.25, 0.09), 0.032, S.wc, 6);
    for (const e of [-1, 1]) {
      g.sphere(f.p(e * (w / 2 + 0.17), H - 0.25, 0.09), 0.06, 0.06, 0.06, GOLD, 0, 7, 5);
      g.tube(f.p(e * w * 0.45, H - 0.25, 0.09), f.p(0, H + 0.05, 0.03), 0.012, GOLD, 3);
      const p = f.p(e * (w / 2 + 0.1), H - 0.28, 0.09);
      cloth(g, (u, v) => f.p(e * (w / 2 + 0.1) + (u - 0.5) * 0.06, H - 0.28 - v * 0.7, 0.09), 1, 5, () => GOLD, p, (u, v) => v);
    }
    if (r.is(0.5)) P.drape(g, { at: (u, v, o) => f.p(u, v, o) }, 0, H - 0.28, w, h, S.fa, r, 0.1);
    else hang(g, f, H - 0.28, 0.1, w, h, r, S);
    oben = H + 0.4;
  } else if (so === 'reihe') {
    const o = r.i(2);
    for (let i = -1; i < 2; i++) {
      const F = B.auf(i * 1.35, 0),
        H = r.r(3.4, 4.0) + (i ? 0 : 0.7),
        q = { ...S, fa: i ? [S.fa, S.pt][(i + 1) >> 1] : Z.TUCH[(S.ri + 2) % 7] };
      const s = S.fa;
      mast(F, H, 0.065);
      fuss(F, 1);
      if (o) flag(g, F, 0, H - 1.6, 0, i ? S.pt : s, r, { h: 1.6, l: 1.3, w: 0.75, pole: false });
      else {
        g.tube(F.p(-0.42, H - 0.2, 0.07), F.p(0.42, H - 0.2, 0.07), 0.025, S.wc, 5);
        hang(g, F, H - 0.22, 0.08, 0.7, 1.7, r, q);
      }
    }
    oben = 5;
  } else if (so === 'wimpel') {
    const H = r.r(4.2, 5.4),
      n = 5,
      R = r.r(2.3, 3);
    mast(f, H, 0.08);
    fuss(f);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.3,
        e = B.auf(Math.sin(a) * R, Math.cos(a) * R, a);
      balken(g, e, [0, -0.2, 0], [0, 1.95, 0.08], 0.07, 0.07, vary(r, S.tc, 0.1));
      g.sphere(e.p(0, 2.0, 0.08), 0.055, 0.055, 0.055, GOLD, 0, 6, 4);
      bunting(g, f.p(0, H - 0.1, 0), e.p(0, 1.92, 0.08), r, [S.fa, S.fb, S.pt, Z.TUCH[r.i(7)]]);
      if (i % 2 === 0) haenger(g, e.p(0, 1.9, 0.1), 0.05, r, 2.8, 1);
    }
    flag(g, f, 0, H - 0.4, 0, S.fa, r, { h: 1.4, l: 1.1, w: 0.5 });
    oben = H + 1;
  } else {
    // zwei Masten mit Band darüber: darunter führt der Weg hindurch
    const X = r.r(1.9, 2.4),
      H = r.r(3.6, 4.2);
    for (const e of [-1, 1]) {
      const F = B.auf(e * X, 0);
      F.y = f.y;
      mast(F, H, 0.09);
      fuss(F, S.ri % 3);
      if (r.is(0.7)) flag(g, F, 0, H + 0.1, 0, S.fa, r, { h: 1.1, l: 0.9, w: 0.42 });
    }
    const y = (u) => H - 0.25 - 0.3 * Math.sin(u * Math.PI),
      p = f.p(0, H - 0.3, 0);
    cloth(g, (u, v) => f.p(lerp(-X, X, u), y(u) - v * 0.62, 0), 18, 3, (i, j) => (j === 1 ? S.fb : S.fa), p, (u, v) => v * 0.35 * Math.sin(u * Math.PI));
    zacken(g, (u) => f.p(lerp(-X, X, u), y(u) - 0.62, 0), 14, 0.2, (i) => (i % 2 ? S.fb : S.fa), 0);
    for (let i = 0; i < 5; i++) {
      const u = (i + 1) / 6;
      for (const s of [-1, 1]) {
        const k = r.i(3),
          m = { at: (a, b, o) => f.p(lerp(-X, X, u) + a, y(u) - 0.31 + b, s * (0.04 + o)) };
        if (k === 0) g.arc(m, 0, 0, 0.05, 0.1, 0, TAU, 9, 0, 0.02, S.pt);
        else if (k === 1) for (let a = 0; a < 5; a++) g.beam(m, 0, 0, Math.sin(a * 1.257) * 0.11, Math.cos(a * 1.257) * 0.11, 0.045, 0, 0.02, GOLD);
        else g.hq(m, -0.08, 0.08, -0.01, 0.01, -0.08, 0.1, 0, 0.02, S.pt);
      }
    }
    oben = H + 0.6;
  }
  g.out.top = f.y + oben;
  return g;
}
// ---------- Zelte ----------
// Rundzelt: Wand mit Falten, Dach, Volant, Eingang vorn
function rundzelt(g, B, x, z, a, R, r, S, { hoch = 1 } = {}) {
  const e = B.auf(x, z, a),
    h = lerp(1.7, 2.1, clamp(R - 1)) * hoch,
    H = R * r.r(1.0, 1.35) + 0.5,
    n = Math.max(12, Math.round(R * 8) * 2),
    st = [S.fa, S.fb],
    b = r.p([1, 1, 2]),
    c = (j) => st[((j / b) | 0) % 2],
    tor = 0.42 / R,
    unten = ((l) => Math.min(...l))(Array.from({ length: 8 }, (_, i) => ((p) => B.h(p[0], p[2]))(e.p(Math.sin(i * 0.785) * R, 0, Math.cos(i * 0.785) * R)))) - e.y;
  // Wand
  for (let j = 0; j < n; j++) {
    const a0 = lerp(tor, TAU - tor, j / n),
      a1 = lerp(tor, TAU - tor, (j + 1) / n),
      q = (w, v) => e.p(Math.sin(w) * lerp(R, R * 1.05, v), lerp(h, unten + 0.02, v), Math.cos(w) * lerp(R, R * 1.05, v));
    for (let k = 0; k < 2; k++) g.quad(q(a0, k / 2), q(a1, k / 2), q(a1, (k + 1) / 2), q(a0, (k + 1) / 2), mal(c(j), j % 2 ? 1 : 0.94), K.cloth);
  }
  // zurückgeschlagene Eingangstücher
  for (const s of [-1, 1]) {
    const w = s * tor;
    tuch(g, (u, v) => ((k) => e.p(Math.sin(w * (1 - k)) * R + s * 0.02, lerp(h - 0.06, unten + 0.05, v), Math.cos(w * (1 - k)) * R + 0.03 + 0.14 * k * v))(u * (1 - 0.92 * Math.sin(v * Math.PI * 0.72)) * 0.95), 4, 5, (i) => mal(S.pt, 0.9 + (i % 2) * 0.2));
    g.sphere(e.p(Math.sin(w) * R * 1.02, h * 0.42, Math.cos(w) * R * 1.02 + 0.04), 0.045, 0.045, 0.045, GOLD, 0, 6, 4);
  }
  // Dach, leicht durchhängend
  const N = 6,
    q = (j, v) => {
      const w = (j / n) * TAU,
        k = (1 - v) * (1 - 0.16 * Math.sin(v * Math.PI)) * (R + 0.16);
      return e.p(Math.sin(w) * k, h + v * H, Math.cos(w) * k);
    };
  for (let j = 0; j < n; j++) for (let k = 0; k < N; k++) g.quad(q(j, k / N), q(j + 1, k / N), q(j + 1, (k + 1) / N), q(j, (k + 1) / N), mal(c(j), k === 0 ? 0.92 : 1), K.cloth);
  zacken(g, (u) => q(u * n, 0), n, 0.26, (j) => (c(j) === S.fa ? S.fb : S.fa), S.ri % 3);
  for (let j = 0; j < n; j++) g.tube(q(j, 0), q(j + 1, 0), 0.022, GOLD, 4);
  const T = e.sub(0, h + H, 0);
  dreh(g, T, [[0.07, -0.08], [0.09, 0.06], [0.04, 0.12], [0.08, 0.2], [0, 0.3]], 8, GOLD);
  flag(g, T, 0, 0.15, 0, S.fa, r, { h: 1.0, l: 0.95, w: 0.42 });
  // Spannseile
  const m = Math.max(6, Math.round(R * 5));
  for (let i = 0; i < m; i++) {
    const w = ((i + 0.5) / m) * TAU,

      s = e.p(Math.sin(w) * (R + 0.62), 0, Math.cos(w) * (R + 0.62)),
      y = B.h(s[0], s[2]);
    g.tube(e.p(Math.sin(w) * (R + 0.15), h, Math.cos(w) * (R + 0.15)), [s[0], y + 0.1, s[2]], 0.01, Z.SEIL, 3);
    g.tube([s[0], y - 0.05, s[2]], [s[0], y + 0.16, s[2]], 0.025, S.wc, 4);
  }
  // drinnen: Teppich, Kissen, Licht
  g.cyl(e, 0, 0.02, 0, R * 0.96, R * 0.96, 0.02, 16, mal(S.pt, 0.8));
  g.cyl(e, 0, 0.04, 0, R * 0.7, R * 0.7, 0.012, 16, mal(GOLD, 0.7));
  for (let i = 0; i < 4; i++) g.sphere(e.p(Math.sin(2.2 + i * 0.6) * R * 0.66, 0.15, Math.cos(2.2 + i * 0.6) * R * 0.66), 0.22, 0.12, 0.2, r.p(Z.TUCH), 0, 8, 5);
  const l = e.p(0, h, 0);
  haenger(g, l, 0.05, r, 3.2, 0);
  return h + H + 1.2;
}
// Giebelzelt aus zwei Bahnen über First
function giebelzelt(g, B, x, z, a, w, L, r, S) {
  const e = B.auf(x, z, a),
    H = w * r.r(1.05, 1.3),
    st = r.is(0.5) ? [S.fa, S.fb] : [r.p([Z.LEINEN, hex(0xd8c8a0), hex(0xc8b48c)]), null],
    n = Math.round(L / 0.42),
    s = r.r(0.05, 0.12);
  for (const k of [-1, 1]) {
    tuch(g, (u, v) => e.p(k * v * w * (1 - s * Math.sin(v * Math.PI)), lerp(H, 0.05, v) + 0.03 * Math.sin(u * Math.PI) * -1, lerp(-L / 2, L / 2, u)), n, 6, (i) => (st[1] ? st[i % 2] : vary(r, st[0], 0.035)));
    for (let i = 0; i <= 3; i++) {
      const q = e.p(k * (w + 0.32), 0, lerp(-L / 2 + 0.1, L / 2 - 0.1, i / 3)),
        y = B.h(q[0], q[2]);
      g.tube(e.p(k * w * 0.93, 0.18, lerp(-L / 2 + 0.1, L / 2 - 0.1, i / 3)), [q[0], y + 0.05, q[2]], 0.01, Z.SEIL, 3);
      g.tube([q[0], y - 0.05, q[2]], [q[0], y + 0.12, q[2]], 0.022, S.wc, 4);
    }
  }
  for (const q of [-1, 1]) {
    const zz = q * (L / 2 + 0.02);
    // gekreuzte Stangen
    for (const k of [-1, 1]) balken(g, e, [k * w * 1.02, -0.15, zz], [-k * 0.16, H + 0.24, zz], 0.055, 0.055, vary(r, S.wc, 0.1));
    if (q < 0) tuch(g, (u, v) => e.p((u - 0.5) * 2 * w * v * 0.97, lerp(H, 0.05, v), zz + 0.04), 6, 5, st[0]);
    else
      for (const k of [-1, 1])
        tuch(g, (u, v) => ((t) => e.p(k * w * v * 0.96 * (1 - t * 0.42), lerp(H, 0.05, v), zz - 0.03 + t * v * 0.32))(u), 4, 5, (i) => mal(st[1] || st[0], 0.9 + (i % 2) * 0.1));
  }
  balken(g, e, [0, H, -L / 2 - 0.18], [0, H, L / 2 + 0.18], 0.065, 0.065, S.wc);
  // Lager drinnen
  g.box(e, 0, 0.02, 0, w * 1.5, 0.03, L * 0.92, mal(S.pt, 0.75));
  ast(g, e, [[-w * 0.35, 0.1, -L * 0.36, 0.2, 0.07], [-w * 0.35, 0.12, L * 0.28, 0.2, 0.06]], 8, S.fa);
  g.sphere(e.p(-w * 0.35, 0.2, -L * 0.34), 0.18, 0.08, 0.12, Z.LEINEN, 0, 7, 5);
  haenger(g, e.p(0, H - 0.03, L / 2 + 0.17), 0.12, r, 3, 0);
  return H + 0.5;
}
// Stangenzelt mit bemalter Plane
function tipi(g, B, x, z, a, R, r, S) {
  const e = B.auf(x, z, a),
    H = R * r.r(1.9, 2.3),
    n = 12,
    c = r.p([hex(0xd8c49a), hex(0xe4d8b8), hex(0xc9ad80)]),
    tor = 0.34 / R;
  for (let i = 0; i < 8; i++) {
    const w = (i / 8) * TAU + 0.2;
    ast(g, e, [[Math.sin(w) * (R + 0.05), -0.15, Math.cos(w) * (R + 0.05), 0.04], [Math.sin(w + 3.14) * R * 0.2, H * 1.16, Math.cos(w + 3.14) * R * 0.2, 0.028]], 5, vary(r, S.wc, 0.12));
  }
  const q = (w, v) => e.p(Math.sin(w) * R * lerp(1.02, 0.1, v), lerp(0.05, H, v), Math.cos(w) * R * lerp(1.02, 0.1, v));
  for (let j = 0; j < n; j++) {
    const a0 = lerp(tor, TAU - tor, j / n),
      a1 = lerp(tor, TAU - tor, (j + 1) / n);
    for (let k = 0; k < 8; k++) g.quad(q(a0, k / 8), q(a1, k / 8), q(a1, (k + 1) / 8), q(a0, (k + 1) / 8), k === 0 ? S.fa : k === 1 ? ((j % 2) ? S.pt : c) : k === 5 ? GOLD : k > 6 ? S.pt : vary(r, c, 0.05), K.cloth);
  }
  for (const s of [-1, 1]) g.quad(q(s * tor, 0), q(s * tor * 1.9, 0), q(s * tor * 1.5, 0.55), q(s * tor * 0.2, 0.62), S.pt, K.cloth);
  for (let v = 0.62; v < 0.97; v += 0.11) g.tube(q(-tor * 0.8, v), q(tor * 0.8, v), 0.016, S.wc, 4);
  g.quad(q(-tor, 0.6), q(tor, 0.6), q(tor * 1.2, 0.98), q(-tor * 1.2, 0.98), c, K.cloth);
  g.cyl(e, 0, 0.01, 0, R * 0.93, R * 0.93, 0.02, 14, mal(S.fa, 0.6));
  haenger(g, e.p(0, H * 0.6, 0), 0.05, r, 3, 0);
  return H * 1.2;
}
// Wohnwagen der Gaukler
function gauklerwagen(g, B, x, z, a, r, S) {
  const e = B.auf(x, z, a),
    L = r.r(1.25, 1.45),
    D = 0.82,
    h = 0.82,
    H = 1.62;
  for (const u of [-L * 0.62, L * 0.62]) {
    for (const q of [-1, 1]) mini.wheel(g, e.sub(u, 0, q * (D - 0.02)), r, 0.46);
    g.tube(e.p(u, 0.46, -D), e.p(u, 0.46, D), 0.045, S.tc, 6);
    balken(g, e, [u, 0.62, -D * 0.7], [u, 0.62, D * 0.7], 0.14, 0.2, S.tc);
  }
  g.box(e, 0, h - 0.1, 0, 2 * L, 0.12, 2 * D - 0.3, vary(r, S.tc, 0.08));
  // Bretterwände, nach oben leicht ausgestellt
  const n = 12,
    c = [S.pt, mal(S.pt, 1.12)],
    wand = (p0, p1, q0, q1, k) => {
      for (let i = 0; i < k; i++) {
        const P1 = (p, q, t) => p.map((v, j) => lerp(v, q[j], t));
        const [a0, a1, b0, b1] = [P1(p0, p1, i / k), P1(p0, p1, (i + 0.94) / k), P1(q0, q1, i / k), P1(q0, q1, (i + 0.94) / k)];
        const nx = Math.abs(p1[0] - p0[0]) > 0.1 ? [0, 0, Math.sign(p0[2]) * 0.05] : [Math.sign(p0[0]) * 0.05, 0, 0],
          ad = (v) => e.p(v[0] + nx[0], v[1], v[2] + nx[2]);
        holz(g, () => g.hex8([e.p(...a0), e.p(...a1), e.p(...b1), e.p(...b0), ad(a0), ad(a1), ad(b1), ad(b0)], vary(r, c[i % 2], 0.06)));
      }
    },
    d0 = D - 0.26,
    d1 = D - 0.06;
  for (const s of [-1, 1]) {
    wand([-L, h, s * d0], [L, h, s * d0], [-L - 0.05, h + H, s * d1], [L + 0.05, h + H, s * d1], n);
    wand([s * L, h, -d0], [s * L, h, d0], [s * (L + 0.05), h + H, -d1], [s * (L + 0.05), h + H, d1], 6);
    // Fenster mit Läden
    const m = Z.wallMap(e.sub(0, 0, 0, s > 0 ? 0 : Math.PI), -0.6, d0 + 0.13, 0.6, d0 + 0.13, h + 0.55);
    P.win(g, m, 0.6, 0.02, 0.5, 0.6, r, { frame: GOLD, paint: S.fa, box: true, kind: 'arch', sh: 0.06, sf: 1 });
    for (const u of [-L, L]) balken(g, e, [u * 1.0, h, s * (d0 + 0.02)], [u * 1.035, h + H, s * (d1 + 0.02)], 0.09, 0.09, GOLD);
    zacken(g, (u) => e.p(lerp(-L - 0.1, L + 0.1, u), h + H + 0.04, s * (d1 + 0.09)), 14, 0.17, (i) => (i % 2 ? GOLD : S.fa), 1);
  }
  // gewölbtes Dach
  const na = 10;
  for (let i = 0; i < na; i++) {
    const q = (t) => [Math.cos(t * Math.PI) * (d1 + 0.2), h + H + Math.sin(t * Math.PI) * 0.42 - 0.02],
      [p, o] = [q(i / na), q((i + 1) / na)];
    for (let k = 0; k < 4; k++) {
      const u0 = lerp(-L - 0.22, L + 0.22, k / 4),
        u1 = lerp(-L - 0.22, L + 0.22, (k + 1) / 4);
      g.hex8([[u0, p[1], p[0]], [u1, p[1], p[0]], [u1, o[1], o[0]], [u0, o[1], o[0]], [u0, p[1] + 0.05, p[0]], [u1, p[1] + 0.05, p[0]], [u1, o[1] + 0.05, o[0]], [u0, o[1] + 0.05, o[0]]].map((v) => e.p(...v)), vary(r, S.fa, 0.05));
    }
    for (const s of [-1, 1]) g.quad(e.p(s * (L + 0.02), h + H - 0.02, p[0]), e.p(s * (L + 0.02), h + H - 0.02, o[0]), e.p(s * (L + 0.02), o[1], o[0]), e.p(s * (L + 0.02), p[1], p[0]), S.pt);
  }
  // Ofenrohr
  g.cyl(e, L * 0.5, h + H + 0.2, -0.3, 0.06, 0.06, 0.7, 7, IRON);
  dreh(g, e, [[0.11, h + H + 0.88], [0, h + H + 1.0]], 7, IRON, { x: L * 0.5, z: -0.3 });
  g.out.smoke.push(e.p(L * 0.5, h + H + 1.0, -0.3));
  // Tür hinten mit Stufen
  const t = e.sub(L + 0.07, h, 0, Math.PI / 2);
  g.box(t, 0, 0.02, 0, 0.62, 1.4, 0.05, S.fa);
  for (const v of [0.18, 0.82]) g.box(t, 0, v, 0.03, 0.42, 0.44, 0.03, mal(S.fa, 0.8));
  g.arc({ at: (u, v, o) => t.p(u, 1.12 + v, 0.05 + o) }, 0, 0, 0, 0.1, 0, TAU, 8, 0, 0.02, GOLD);
  for (let i = 0; i < 3; i++) g.box(t, 0, -0.24 * (i + 1), 0.2 + i * 0.22, 0.6, 0.05, 0.22, vary(r, S.wc, 0.12));
  for (const u of [-0.28, 0.28]) balken(g, t, [u, -0.12, 0.05], [u, -h, 0.75], 0.05, 0.12, S.tc);
  haenger(g, e.p(L + 0.28, h + H + 0.02, 0.45), 0.08, r, 3.2, 0);
  // Deichsel
  for (const q of [-0.3, 0.3]) balken(g, e, [-L, 0.6, q], [-L - 1.0, 0.1, q * 0.7], 0.07, 0.07, S.tc);
  return h + H + 1.1;
}
export function lager(it, ctx) {
  const g = new ctx.G(it.seed),
    S = Z.stil(it),
    r = rng(it.seed, 65),
    R = it.r || 2,
    so = Z.sorte(it, R < 1.8 ? LAGER.filter((l) => l[0] !== 'wagen') : LAGER),
    B = Z.boden(it, ctx, R * 0.6),
    f = B.f;
  let oben = 3;
  const eins = (k, x, z, a, q) => {
    const T = { ...S, fa: k === so ? S.fa : Z.TUCH[r.i(7)] },
      o = k === 'rund' ? rundzelt(g, B, x, z, a, clamp(q, 0.85, 2.3), r, T) : k === 'spitz' ? giebelzelt(g, B, x, z, a, clamp(q * 0.8, 0.8, 1.5), clamp(q * 2, 1.8, 3.6), r, T) : k === 'tipi' ? tipi(g, B, x, z, a, clamp(q, 0.85, 1.8), r, T) : gauklerwagen(g, B, x, z, a, r, T);
    oben = Math.max(oben, o);
  };
  const feuer = (x, z) => {
    const e = B.auf(x, z);
    for (let i = 0; i < 9; i++) g.sphere(e.p(Math.sin(i * 0.7) * 0.4, 0.05, Math.cos(i * 0.7) * 0.4), 0.12, 0.1, 0.11, P.stoneC(r, S.sc, 0.8), 0, 6, 4);
    for (let i = 0; i < 5; i++) g.tube(e.p(Math.sin(i * 1.26) * 0.32, 0.04, Math.cos(i * 1.26) * 0.32), e.p(0, 0.34, 0), 0.05, hex(0x3a2619), 5);
    for (let i = 0; i < 14; i++) g.leaf(e.p(r.r(-0.14, 0.14), 0.2 + r() * 0.35, r.r(-0.14, 0.14)), 0.24, [0, 1, 0], r.p([hex(0xffa028), hex(0xff6a12), hex(0xffd45a)]), K.fire);
    for (let i = 0; i < 3; i++) g.tube(e.p(Math.sin(i * 2.09) * 0.62, -0.05, Math.cos(i * 2.09) * 0.62), e.p(0, 1.4, 0), 0.026, S.wc, 4);
    g.tube(e.p(0, 1.36, 0), e.p(0, 0.9, 0), 0.01, IRON, 3);
    dreh(g, e, [[0.05, 0.56], [0.2, 0.62], [0.24, 0.76], [0.2, 0.88], [0.22, 0.9], [0.17, 0.88], [0, 0.82]], 10, IRON);
    g.out.lamps.push([e.x, e.z, 4.4]);
    g.out.smoke.push(e.p(0, 0.9, 0));
    g.out.fire.push([...e.p(0, 0.35, 0), 0]);
    for (const a of [0.6, 2.7, 4.6]) {
      const q = e.sub(0, 0, 0, a);
      ast(g, q, [[-0.42, 0.14, 1.15, 0.15], [0.42, 0.14, 1.15, 0.145]], 9, vary(r, S.wc, 0.12));
      for (const s of [-1, 1]) g.arc({ at: (u, v, o) => q.p(s * (0.42 + o), 0.14 + v, 1.15 + u) }, 0, 0, 0, 0.125, 0, TAU, 9, 0, 0.008, hex(0xd2b07a));
      const p = q.p(0, 0.3, 1.15);
      (g.out.seats ??= []).push({ x: p[0], y: p[1], z: p[2], a: q.r + Math.PI });
    }
  };
  if (R < 2.6) {
    if (so === 'wagen') {
      eins('wagen', 0, -0.35, 0, 1);
      requisit(g, B.auf(-0.8, 1.0), 0, 0, 0, r, S, 0);
      requisit(g, B.auf(0.6, 1.15), 0, 0, 0, r, S, 1);
    } else {
      eins(so, 0, 0, 0, R - (so === 'rund' ? 0.62 : 0.5));
      if (R > 1.7) requisit(g, B.auf(R * 0.72, R * 0.72), 0, 0, 0, r, S);
    }
  } else {
    // ganzes Lager um ein Feuer
    const n = R < 3.5 ? 2 : 3,
      q = R * 0.62,
      l = [so, ...['rund', 'wagen', 'spitz', 'tipi'].filter((k) => k !== so).sort(() => r() - 0.5)];
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i - (n - 1) / 2) * (n === 2 ? 1.75 : 1.65);
      eins(l[i], Math.sin(a) * q, Math.cos(a) * q, a + Math.PI + (l[i] === 'wagen' ? 0 : r.r(-0.2, 0.2)), i ? R * 0.33 : R * 0.37);
    }
    feuer(0, R * 0.34);
    requisit(g, B.auf(-R * 0.66, R * 0.5), 0, 0, 0, r, S, r.p([0, 1, 6]));
    requisit(g, B.auf(R * 0.66, R * 0.5), 0, 0, 0, r, S, r.p([2, 3, 5]));
  }
  g.out.top = f.y + oben;
  return g;
}
