// Garten und Alltag: Laube, Pavillon, Sitzplätze, Blumen, Holz, Wäsche, Tauben, Laternen.
import { hex, vary, rng, lerp, clamp, TAU } from './util.js';
import { laundry, bunting } from './build2.js';
import { mini } from './props.js';
import { haenger, tafel, gedeck } from './zierde-fest.js';
import { strauss, dachlein } from './zierde-markt.js';
import * as Z from './zierde-teile.js';
const { K, P, PAL, IRON, GOLD, dreh, ast, balken, holz, steinig, mal, tuch, zacken, busch, rosen } = Z;
export const LAUBE = [['pergola', 'Pergola'], ['bogen', 'Rosenbogen'], ['haus', 'Gartenhaus'], ['wein', 'Weinlaube']],
  PAVILLON = [['holz', 'Holz'], ['stein', 'Säulen'], ['eisen', 'Eisen'], ['stroh', 'Strohdach']],
  SITZ = [['tafel', 'Tafel'], ['rund', 'Runder Tisch'], ['bank', 'Bank'], ['stein', 'Steintisch'], ['sonne', 'Sonnensegel']],
  BLUMEN = [['kuebel', 'Kübel'], ['wagen', 'Wagen'], ['karre', 'Schubkarre'], ['schale', 'Schale'], ['treppe', 'Etagere'], ['boot', 'Boot'], ['trog', 'Trog']],
  HOLZ = [['reihe', 'Stapel'], ['miete', 'Runde Miete'], ['dach', 'Mit Dach'], ['bock', 'Sägebock'], ['stamm', 'Stämme']],
  LEINE = [['zwei', 'Leine'], ['drei', 'Dreieck'], ['spinne', 'Kreuz']],
  TAUBEN = [['rund', 'Rund'], ['haus', 'Häuschen'], ['turm', 'Zwei Etagen'], ['stroh', 'Strohdach']],
  LAMPE = [['pfosten', 'Pfosten'], ['doppel', 'Doppelt'], ['stein', 'Steinpfeiler'], ['stab', 'Hirtenstab'], ['korb', 'Feuerkorb'], ['baum', 'Lichterbaum']];
const ROSE = [0xd8392f, 0xe87ba0, 0xf3efe6, 0xf2b5c0, 0xf2c230, 0xb8284a].map(hex),
  rosenfarbe = (r) => [r.p(ROSE), r.p(ROSE)],
  start = (it, ctx, n, a, b) => {
    const g = new ctx.G(it.seed),
      S = Z.stil(it),
      r = rng(it.seed, n),
      B = Z.boden(it, ctx, a, b);
    return { g, S, r, B, f: B.f, gy: (x, z) => ((p) => B.h(p[0], p[2]) - B.f.y)(B.f.p(x, 0, z)), ty: () => vary(r, S.tc, 0.12), wy: () => vary(r, S.wc, 0.14) };
  };
// Spitzdach über einem Vieleck, geschweift, mit Rippen und Knauf. ri: Farbe der Rippen
function haube(g, f, n, R, y, H, r, S, { col, ri = null, form = 1, k = 0, kr = GOLD, reihe = 7 } = {}) {
  const pr = (v) => [(R + 0.02) * (1 - v) * (form === 1 ? 1 - 0.22 * Math.sin(v * Math.PI) : form === 2 ? 1 + 0.25 * Math.sin(v * Math.PI) : 1) + 0.03, y + v * H],
    P2 = (j, v, o = 0) => ((a, q) => f.p(Math.sin(a) * (q[0] + o), q[1], Math.cos(a) * (q[0] + o)))(((j + 0.5) / n) * TAU, pr(v));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < reihe; j++) {
      const m = Math.max(1, Math.round(((pr(j / reihe)[0] * TAU) / n) / 0.26)),
        [v0, v1] = [j / reihe, Math.min(1, (j + 1.12) / reihe)];
      for (let q = 0; q < m; q++) {
        const L = (u, v, o) => {
          const [a, b] = [P2(i, v, o), P2(i + 1, v, o)];
          return a.map((c, d) => lerp(c, b[d], u));
        };
        g.hex8([L(q / m + 0.01, v0, 0.05), L((q + 1) / m - 0.01, v0, 0.05), L((q + 1) / m - 0.01, v1, 0.01), L(q / m + 0.01, v1, 0.01), L(q / m, v0, 0), L((q + 1) / m, v0, 0), L((q + 1) / m, v1, 0), L(q / m, v1, 0)], vary(r, col, 0.13), k);
      }
    }
    if (ri) for (let j = 0; j < 6; j++) g.tube(P2(i, j / 6, 0.05), P2(i, (j + 1) / 6, 0.05), 0.04, ri, 5);
    g.quad(P2(i, 0, 0), P2(i, 0.02, -R * 0.5), P2(i + 1, 0.02, -R * 0.5), P2(i + 1, 0, 0), mal(S.wc, 0.8));
  }
  dreh(g, f, [[0.09, y + H - 0.04], [0.12, y + H + 0.06], [0.05, y + H + 0.13], [0.1, y + H + 0.24], [0, y + H + 0.42]], 9, kr);
}
// ---------- Laube ----------
export function laube(it, ctx) {
  const w0 = it.w || 3.4,
    d0 = it.d || 2.8,
    { g, S, r, B, f: f0, ty, wy } = start(it, ctx, 81, w0 / 2, d0 / 2),
    so = Z.sorte(it, LAUBE),
    lang = d0 > w0, // die lange Seite wird der Gang
    L = lang ? d0 : w0,
    D = lang ? w0 : d0,
    f = lang ? f0.sub(0, 0, 0, Math.PI / 2) : f0,
    gy = (x, z) => ((p) => B.h(p[0], p[2]) - f.y)(f.p(x, 0, z)),
    cs = rosenfarbe(r),
    n = Math.max(1, Math.round(L / 2.1)),
    X = (i) => lerp(-L / 2 + 0.15, L / 2 - 0.15, i / n),
    W = Math.min(D / 2 - 0.15, 3.4),
    H = 2.35;
  g.out.seats = [];
  const bank = (x, z, a, l = 1.3) => {
    const e = B.auf(...((p) => (lang ? [p[1], -p[0]] : p))([x, z]), a + (lang ? Math.PI / 2 : 0));
    holz(g, () => {
      for (const q of [-0.09, 0.09]) g.box(e, 0, 0.42, q, l, 0.05, 0.165, wy());
      for (const y of [0.62, 0.8]) g.box(e, 0, y, -0.21, l, 0.12, 0.035, wy());
      for (const q of [-l * 0.4, l * 0.4]) g.box(e, q, -0.1, 0, 0.07, 0.52, 0.32, ty()), g.box(e, q, -0.1, -0.24, 0.07, 1.06, 0.05, ty());
    });
    const p = e.p(0, 0.47, 0);
    g.out.seats.push({ x: p[0], y: p[1], z: p[2], a: e.r });
  };
  // Trittplatten den Gang entlang
  const platten = () => {
    for (let i = 0; i < L / 0.55; i++) {
      const x = -L / 2 + 0.3 + i * 0.55;
      if (x > L / 2 - 0.2) break;
      for (let j = 0; j < Math.max(1, Math.round(W / 0.7)); j++) {
        const z = (j - (Math.max(1, Math.round(W / 0.7)) - 1) / 2) * 0.62 + r.r(-0.05, 0.05),
          p = f.p(x + r.r(-0.04, 0.04), 0, z);
        steinig(g, () => g.box(new Z.Frame(p[0], B.h(p[0], p[2]) - 0.05, p[2], f.r + r.r(-0.12, 0.12)), 0, 0, 0, r.r(0.42, 0.52), 0.1, r.r(0.44, 0.56), P.stoneC(r, S.sc, 0.8)));
      }
    }
  };
  const fuss = (x, z) => steinig(g, () => g.box(f, x, gy(x, z) - 0.25, z, 0.3, 0.37, 0.3, P.stoneC(r, S.sc, 0.5)));
  const beet = (x, z, l) => {
    for (let i = 0; i < l / 0.32; i++) {
      const u = x + (i + 0.5) * 0.32 - l / 2,
        p = f.p(u, 0, z + r.r(-0.07, 0.07));
      busch(g, [p[0], B.h(p[0], p[2]) + 0.12, p[2]], r.r(0.15, 0.22), r, { n: 10, b: 6, cs: i % 3 ? cs : P.FLOWERS });
    }
  };
  let oben = 3;
  if (so === 'pergola' || so === 'wein') {
    // Pfosten, Balken mit geschnitzten Köpfen, Latten quer, Ranken
    const rund = S.ri % 3 === 0,
      wein = so === 'wein',
      c = r.is(0.35) ? hex(0xefe8d6) : null,
      tt = c ? () => vary(r, c, 0.04) : ty;
    for (let i = 0; i <= n; i++)
      for (const e of [-1, 1]) {
        const x = X(i),
          z = e * W;
        fuss(x, z);
        if (rund) dreh(g, f, [[0.15, 0.1], [0.15, 0.2], [0.11, 0.26], [0.09, H - 0.3], [0.14, H - 0.2], [0.14, H - 0.1]], 10, tt(), { x, z });
        else balken(g, f, [x, 0.05, z], [x, H - 0.06, z], 0.13, 0.13, tt());
        for (const q of [-1, 1]) if ((q > 0 && i < n) || (q < 0 && i)) balken(g, f, [x, H - 0.55, z], [x + q * 0.42, H - 0.12, z], 0.07, 0.07, tt());
        // Ranke am Pfosten
        if (r.is(0.85)) rosen(g, (t) => f.p(x + Math.sin(t * 9) * 0.1, 0.1 + t * (H - 0.2), z + Math.cos(t * 9) * 0.1), H, r, cs, { d: 0.13, dicht: 20, s: 0.21, bl: wein ? 0.05 : 0.38 });
      }
    for (const e of [-1, 1]) for (const q of [-0.06, 0.06]) balken(g, f, [-L / 2 - 0.2, H, e * W + q], [L / 2 + 0.2, H, e * W + q], 0.05, 0.16, tt());
    const m = Math.round((L + 0.2) / 0.36);
    for (let i = 0; i <= m; i++) {
      const x = lerp(-L / 2 - 0.08, L / 2 + 0.08, i / m);
      balken(g, f, [x, H + 0.13, -W - 0.36], [x, H + 0.13, W + 0.36], 0.055, 0.12, tt());
    }
    for (let j = 0; j < W * 2.2; j++) {
      const z = lerp(-W, W, (j + 0.5) / Math.ceil(W * 2.2));
      balken(g, f, [-L / 2 - 0.12, H + 0.21, z], [L / 2 + 0.12, H + 0.21, z], 0.045, 0.035, tt());
    }
    // Laub obenauf und hängende Trauben oder Rosen
    const k = Math.min(12, Math.ceil(L * 1.3));
    for (let i = 0; i < k; i++) {
      const z = r.r(-0.8, 0.8) * W,
        x = lerp(-L / 2, L / 2, (i + 0.5) / k);
      rosen(g, (t) => f.p(x + (t - 0.5) * 1.3, H + 0.27 + Math.sin(t * 7 + i) * 0.05, z + Math.sin(t * 5 + i) * W * 0.55), 2.3 + W, r, cs, { d: 0.26, dicht: 26, s: 0.3, bl: wein ? 0 : 0.36 });
      if (wein)
        for (let j = 0; j < 3; j++) {
          const a = x + r.r(-0.6, 0.6),
            b = r.r(-0.85, 0.85) * W,
            q = r.p([hex(0x5f3a6e), hex(0x4a2f5e), hex(0x9aa84a)]);
          for (let v = 0; v < 8; v++) g.sphere(f.p(a + Math.sin(v * 2.4) * 0.05 * (1 - v / 9), H + 0.05 - v * 0.032, b + Math.cos(v * 2.4) * 0.05 * (1 - v / 9)), 0.034, 0.034, 0.034, vary(r, q, 0.12), 0, 5, 4);
        }
      else for (let j = 0; j < 2; j++) { const a = x + r.r(-0.5, 0.5), b = r.p([-1, 1]) * (W + 0.32), l = r.r(0.3, 0.75); rosen(g, (t) => f.p(a + Math.sin(t * 4) * 0.06, H + 0.2 - t * l, b), l, r, cs, { d: 0.07, dicht: 20, s: 0.14, bl: 0.6 }); }
    }
    platten();
    for (let i = 0; i < n; i++) {
      const x = (X(i) + X(i + 1)) / 2;
      if (W > 1.7 && i % 2 === 0) tafel(g, B.auf(...((p) => (lang ? [p[1], -p[0]] : p))([x, 0]), lang ? Math.PI / 2 : 0), 1.6, r, S);
      else if (i % 2 === 0 || n < 3) bank(x, -W + 0.3, 0);
      if (i % 2 === 0) haenger(g, f.p(x, H + 0.05, 0), 0.12, r, 3.4, S.ri % 2);
      if (r.is(0.6)) beet(x, W + 0.05, 1.1);
    }
  } else if (so === 'bogen') {
    // Gang aus Bögen, von Rosen überwachsen
    const m = Math.max(2, Math.round(L / (L > 6 ? 1.6 : 1.15))),
      sp = L > 6 ? 0.62 : 1,
      Q = Math.min(W, 1.5),
      eisen = r.is(0.5),
      c = eisen ? mal(IRON, 1.1) : r.is(0.5) ? hex(0xefe8d6) : S.tc,
      h = 1.35,
      bo = (t) => (t < 0.28 ? [-Q, lerp(0, h, t / 0.28)] : t > 0.72 ? [Q, lerp(h, 0, (t - 0.72) / 0.28)] : ((a) => [-Math.cos(a) * Q, h + Math.sin(a) * Math.min(Q * 0.95, 1.25)])(((t - 0.28) / 0.44) * Math.PI));
    for (let i = 0; i <= m; i++) {
      const x = lerp(-L / 2 + 0.1, L / 2 - 0.1, i / m),
        N = 18;
      for (let j = 0; j < N; j++) {
        const [a, b] = [bo(j / N), bo((j + 1) / N)],
          [ya, yb] = [j ? 0 : gy(x, -Q) - 0.2, j < N - 1 ? 0 : gy(x, Q) - 0.2];
        for (const o of eisen ? [-0.09, 0.09] : [0]) eisen ? g.tube(f.p(x + o, a[1] + ya, a[0]), f.p(x + o, b[1] + yb, b[0]), 0.018, c, 5) : balken(g, f, [x + o, a[1] + ya, a[0]], [x + o, b[1] + yb, b[0]], 0.09, 0.09, vary(r, c, 0.07));
        if (eisen && j) g.arc({ at: (u, v, o) => f.p(x + u, a[1] + v, a[0] + o) }, 0, 0, 0.055, 0.08, 0, TAU, 7, -0.008, 0.008, c);
      }
      rosen(g, (t) => ((p) => f.p(x + Math.sin(t * 30 + i) * 0.07, p[1] + 0.03, p[0] * 1.03))(bo(t)), 6.2, r, cs, { d: 0.15, dicht: (i % m ? 17 : 24) * sp, s: 0.27 / Math.sqrt(sp), bl: 0.45 });
    }
    // Sprossen längs, dazwischen Ranken
    for (const t of [0.12, 0.24, 0.36, 0.5, 0.64, 0.76, 0.88]) {
      const p = bo(t);
      g.tube(f.p(-L / 2 + 0.05, p[1], p[0]), f.p(L / 2 - 0.05, p[1], p[0]), 0.02, c, 5);
      if (L > 2.4 && t !== 0.12 && t !== 0.88) rosen(g, (u) => f.p(lerp(-L / 2, L / 2, u), p[1] + Math.sin(u * 13 + t * 9) * 0.12, p[0] + Math.cos(u * 11) * 0.06), L, r, cs, { d: 0.24, dicht: 19 * sp, s: 0.28 / Math.sqrt(sp), bl: 0.42 });
    }
    platten();
    for (const e of [-1, 1]) beet(0, e * (Q + 0.12), L - 0.3);
    for (let i = 0; i < Math.max(1, Math.round(L / 3.5)); i++) {
      const x = lerp(-L / 2, L / 2, (i + 0.5) / Math.max(1, Math.round(L / 3.5)));
      if (Q > 1) bank(x, -Q + 0.36, 0, 1.2);
      haenger(g, f.p(x, h + Math.min(Q * 0.95, 1.25) - 0.03, 0), 0.1, r, 3.4, 0);
    }
  } else {
    // Gartenhaus: niedrige Brüstung, Gitterwerk, kleines Dach
    const Lk = Math.min(L, 7) - 0.3,
      Dk = Math.min(D, 4.6) - 0.3,
      a = Lk / 2,
      b = Dk / 2,
      m = Math.max(1, Math.round(Lk / 1.5)),
      q = Math.max(1, Math.round(Dk / 1.5)),
      c = r.is(0.4) ? hex(0xefe8d6) : S.pt;
    steinig(g, () => {
      for (let i = 0; i < 26; i++) {
        const u = i / 26,
          p = u < 0.5 ? [lerp(-a, a, u * 2), 1] : [lerp(-a, a, u * 2 - 1), -1];
        g.box(f, p[0], gy(p[0], p[1] * b) - 0.25, p[1] * b, (4 * a) / 26 - 0.01, 0.42 - Math.min(0, gy(p[0], p[1] * b)), 0.3, P.stoneC(r, S.sc, 0.7));
      }
      for (const e of [-1, 1]) for (let i = 0; i < 8; i++) { const z = lerp(-b, b, (i + 0.5) / 8); g.box(f, e * a, gy(e * a, z) - 0.25, z, 0.3, 0.42 - Math.min(0, gy(e * a, z)), (2 * b) / 8 - 0.01, P.stoneC(r, S.sc, 0.7)); }
    });
    for (let i = 0; i < Lk / 0.24; i++) holz(g, () => g.box(f, -a + (i + 0.5) * 0.24, 0.13, 0, 0.23, 0.05, Dk, wy()));
    const tor = lang, // Tür zur Vorderseite
      seiten = [[[-a, b], [a, b], m], [[a, b], [a, -b], q], [[a, -b], [-a, -b], m], [[-a, -b], [-a, b], q]];
    seiten.forEach(([p, e, k], s) => {
      const t = Math.floor(k / 2),
        P3 = (u, y, o = 0) => f.p(lerp(p[0], e[0], u) + Math.sign(e[1] - p[1]) * -o, y, lerp(p[1], e[1], u) + Math.sign(e[0] - p[0]) * o),
        L1 = Math.hypot(e[0] - p[0], e[1] - p[1]);
      for (let i = 0; i < k; i++) {
        const u0 = i / k,
          u1 = (i + 1) / k,
          offen = s === (tor ? 3 : 0) && i === t,
          g0 = (u, y) => ((v) => [0, 1, 2].map((x) => v[x]))(P3(u, y)),
          bb = (x0, y0, x1, y1, w1, h1, col) => {
            const F0 = { p: (x, y, z) => [x, y, z] };
            balken(g, F0, g0(x0, y0), g0(x1, y1), w1, h1, col);
          };
        bb(u0, 0.1, u0, 2.2, 0.13, 0.13, vary(r, S.tc, 0.08));
        for (const [x, y] of [[u0 + 0.42 / L1, u0], [u1 - 0.42 / L1, u1]]) bb(x, 2.16, y, 1.72, 0.07, 0.07, vary(r, S.tc, 0.08));
        if (offen) continue;
        const nb = Math.round(L1 / k / 0.17);
        for (let j = 0; j < nb; j++) holz(g, () => { const [x0, x1] = [lerp(u0, u1, j / nb) + 0.004, lerp(u0, u1, (j + 1) / nb) - 0.004]; g.hex8([P3(x0, 0.16, 0.03), P3(x1, 0.16, 0.03), P3(x1, 0.86, 0.03), P3(x0, 0.86, 0.03), P3(x0, 0.16, -0.02), P3(x1, 0.16, -0.02), P3(x1, 0.86, -0.02), P3(x0, 0.86, -0.02)], vary(r, c, 0.07)); });
        bb(u0, 0.9, u1, 0.9, 0.12, 0.07, vary(r, S.tc, 0.08));
        // Gitter im oberen Feld
        if (s || S.ri % 2) for (let j = -2; j < 5; j++) for (const w of [1, -1]) {
          const y = (v) => 0.95 + v * 1.18,
            v0 = j / 4 + (w > 0 ? 0 : 0.5),
            pts = [];
          for (const u of [0, 1]) { const v = v0 + (w > 0 ? u : -u) * 0.62; pts.push([u, v]); }
          const cl = ([u, v], [u2, v2]) => (v < 0 ? [lerp(u, u2, -v / (v2 - v)), 0] : v > 1 ? [lerp(u, u2, (1 - v) / (v2 - v)), 1] : [u, v]);
          if ((pts[0][1] <= 0 && pts[1][1] <= 0) || (pts[0][1] >= 1 && pts[1][1] >= 1)) continue;
          const [A, C] = [cl(pts[0], pts[1]), cl(pts[1], pts[0])];
          bb(lerp(u0, u1, A[0]), y(A[1]), lerp(u0, u1, C[0]), y(C[1]), 0.022, 0.04, vary(r, c, 0.05));
        }
        if (r.is(0.75)) rosen(g, (v) => P3(lerp(u0, u1, 0.5 + Math.sin(v * 5 + i) * 0.45), 0.2 + v * 1.9, 0.1), 2.6, r, cs, { d: 0.14, dicht: 13, s: 0.19 });
        if (r.is(0.6)) { const F = P3((u0 + u1) / 2, 0, 0.25); busch(g, [F[0], B.h(F[0], F[2]) + 0.14, F[2]], 0.24, r, { n: 14, b: 9, cs }); }
      }
      balken(g, { p: (x, y, z) => [x, y, z] }, P3(-0.02, 2.24), P3(1.02, 2.24), 0.13, 0.14, vary(r, S.tc, 0.08));
    });
    const o = dachlein(g, f, S, r, it, { L: Lk + 0.12, D: Dk / 2 + 0.06, y: 2.36, p: r.r(0.85, 1.15), hip: r.p([0, 0.5, 1]) });
    oben = 2.4 + o.H;
    for (let i = 0; i < Math.max(1, Math.round(Lk / 2.6)); i++) {
      const x = lerp(-a, a, (i + 0.5) / Math.max(1, Math.round(Lk / 2.6)));
      if (Dk > 2.2) tafel(g, f.sub(x, 0.16, -0.05, 0), Math.min(1.5, Lk - 0.8), r, S);
      haenger(g, f.p(x, 2.3, 0), 0.1, r, 3.8, 0);
    }
    // Trittstein vor der Tür
    const p = tor ? [-a - 0.3, 0] : [m % 2 ? 0 : a / m, b + 0.3];
    steinig(g, () => g.box(f, p[0], gy(...p) - 0.15, p[1], tor ? 0.4 : 0.95, 0.23, tor ? 0.95 : 0.4, P.stoneC(r, S.sc, 0.4)));
  }
  g.out.top = f.y + oben;
  return g;
}
// ---------- Pavillon ----------
export function pavillon(it, ctx) {
  const R = it.r || 2.2,
    { g, S, r, B, f, ty, wy } = start(it, ctx, 82, R * 0.8),
    so = Z.sorte(it, PAVILLON),
    n = R < 1.6 ? 6 : R < 3.2 ? 8 : 10,
    cs = rosenfarbe(r),
    Rp = R - 0.42,
    H = lerp(2.3, 2.9, clamp((R - 1.2) / 3)),
    y0 = 0.3,
    weiss = hex(0xefe8d6),
    c = so === 'eisen' ? r.p([hex(0x2f4a3a), IRON, hex(0x3a4a5a)]) : so === 'stein' ? S.sc : r.is(0.4) ? weiss : S.tc,
    an = (i) => ((i + 0.5) / n) * TAU,
    pt = (i, q, y) => f.p(Math.sin(an(i)) * q, y, Math.cos(an(i)) * q),
    F0 = { p: (x, y, z) => [x, y, z] };
  g.out.seats = [];
  Z.stufen(g, f, Rp + 0.18, 2, B.tief, S.sc, r, { b: 0.26, h: 0.15 });
  g.cyl(f, 0, y0 - 0.06, 0, Rp + 0.2, Rp + 0.2, 0.06, 24, P.stoneC(r, S.sc, 0.3));
  // Boden: Holzstern oder Platten im Kreis
  for (let j = 0; j < Math.floor(Rp / 0.42); j++) {
    const q0 = Rp + 0.16 - j * 0.42,
      m = Math.max(5, Math.round((TAU * q0) / 0.5));
    for (let i = 0; i < m; i++) {
      const [a, b] = [(i / m) * TAU + 0.012, ((i + 1) / m) * TAU - 0.012],
        q1 = q0 - 0.4;
      g.quad(f.p(Math.sin(a) * q0, y0 + 0.008, Math.cos(a) * q0), f.p(Math.sin(b) * q0, y0 + 0.008, Math.cos(b) * q0), f.p(Math.sin(b) * q1, y0 + 0.008, Math.cos(b) * q1), f.p(Math.sin(a) * q1, y0 + 0.008, Math.cos(a) * q1), (j + S.ri) % 3 === 1 && i % 2 ? mal(S.pt, 0.85) : P.stoneC(r, S.sc, 0.8));
    }
  }
  const vorn = n - 1; // Feld n-1 liegt vor dem Eingang
  for (let i = 0; i < n; i++) {
    const p = [Math.sin(an(i)) * Rp, Math.cos(an(i)) * Rp],
      e = f.sub(p[0], 0, p[1], an(i));
    if (so === 'stein') {
      dreh(g, e, [[0.2, y0], [0.2, y0 + 0.12], [0.15, y0 + 0.2], [0.13, H - 0.36], [0.15, H - 0.3], [0.13, H - 0.27], [0.22, H - 0.14], [0.22, H - 0.04]], 12, P.stoneC(r, S.sc, 0.25), { falt: S.ri % 2 ? 0.05 : 0, nf: 6 });
    } else if (so === 'eisen') {
      dreh(g, e, [[0.09, y0], [0.09, y0 + 0.1], [0.035, y0 + 0.2], [0.03, y0 + 0.9], [0.055, y0 + 0.96], [0.03, y0 + 1.02], [0.03, H - 0.3], [0.06, H - 0.24], [0.03, H - 0.18], [0.03, H]], 8, (j) => (j === 4 || j === 6 ? GOLD : c));
      for (const s of [-1, 1]) for (let j = 0; j < 7; j++) {
        const q = (t) => ((a, k) => e.p(s * (0.05 + 0.2 - Math.cos(a) * k), H - 0.28 + Math.sin(a) * k, 0))(t * 5.4, 0.18 * (1 - t * 0.7));
        g.tube(q(j / 7), q((j + 1) / 7), 0.013, c, 4);
      }
    } else if (S.ri % 2) dreh(g, e, [[0.1, y0], [0.1, y0 + 0.25], [0.06, y0 + 0.35], [0.1, y0 + 0.75], [0.055, y0 + 1.0], [0.085, y0 + 1.25], [0.06, H - 0.4], [0.1, H - 0.28], [0.1, H]], 9, vary(r, c, 0.05));
    else holz(g, () => { g.box(e, 0, y0, 0, 0.15, H - y0, 0.15, vary(r, c, 0.06)); g.box(e, 0, y0, 0, 0.21, 0.24, 0.21, vary(r, c, 0.06)); g.box(e, 0, H - 0.2, 0, 0.21, 0.08, 0.21, vary(r, c, 0.06)); });
    // Bogen zwischen den Pfosten
    const N = 8,
      qb = (t, o = 0) => ((a, b) => [lerp(a[0], b[0], t), H - 0.12 - o - 0.4 * (1 - Math.sin(t * Math.PI) ** 0.7), lerp(a[2], b[2], t)].map((v, k) => (k === 1 ? f.y + v : v)))(pt(i, Rp, 0), pt(i + 1, Rp, 0));
    if (so !== 'eisen') for (let j = 0; j < N; j++) {
      const [a, b] = [qb(j / N), qb((j + 1) / N)];
      g.hex8([a, b, [b[0], f.y + H - 0.02, b[2]], [a[0], f.y + H - 0.02, a[2]], ...[a, b, [b[0], f.y + H - 0.02, b[2]], [a[0], f.y + H - 0.02, a[2]]].map((v) => [v[0] + (f.x - v[0]) * 0.035, v[1], v[2] + (f.z - v[2]) * 0.035])], so === 'stein' ? P.stoneC(r, S.sc, 0.4) : vary(r, c, 0.06), 0);
    }
    (so === 'stein' ? steinig : holz)(g, () => balken(g, F0, pt(i, Rp + 0.02, H + 0.03), pt(i + 1, Rp + 0.02, H + 0.03), 0.18, 0.13, so === 'stein' ? P.stoneC(r, S.sc, 0.3) : vary(r, c, 0.05)));
    // Brüstung mit Bank innen, vorn frei
    if (i === vorn) continue;
    const L = Math.hypot(...[0, 2].map((k) => pt(i, Rp, 0)[k] - pt(i + 1, Rp, 0)[k])),
      l3 = (t, y, q = 0) => pt(i, Rp - q, y).map((v, k) => lerp(v, pt(i + 1, Rp - q, y)[k], t));
    if (so === 'eisen') {
      g.tube(l3(0, y0 + 0.92), l3(1, y0 + 0.92), 0.025, c, 6);
      g.tube(l3(0, y0 + 0.12), l3(1, y0 + 0.12), 0.018, c, 5);
      const k = Math.round(L / 0.16);
      for (let j = 1; j < k; j++) g.tube(l3(j / k, y0 + 0.12), l3(j / k, y0 + 0.92), 0.01, c, 4), j % 2 && g.sphere(l3(j / k, y0 + 0.62), 0.024, 0.045, 0.024, GOLD, 0, 5, 4);
    } else {
      balken(g, F0, l3(0, y0 + 0.86), l3(1, y0 + 0.86), 0.13, 0.08, so === 'stein' ? P.stoneC(r, S.sc, 0.3) : vary(r, c, 0.05));
      const k = Math.round(L / 0.24);
      for (let j = 0; j < k; j++) {
        const q = l3((j + 0.5) / k, 0),
          e2 = new Z.Frame(q[0], f.y, q[2], 0);
        if (so === 'stein') dreh(g, e2, [[0.07, y0], [0.04, y0 + 0.12], [0.08, y0 + 0.38], [0.04, y0 + 0.6], [0.07, y0 + 0.82]], 8, P.stoneC(r, S.sc, 0.3));
        else holz(g, () => g.box(e2.sub(0, 0, 0, f.r + an(i) + Math.PI / n), 0, y0 + 0.05, 0, 0.13, 0.78, 0.03, vary(r, S.ri % 2 ? (j % 2 ? S.pt : c) : c, 0.07)));
      }
    }
    if (R > 1.6) {
      for (const [q, w] of [[0.28, 0.16], [0.45, 0.16]]) balken(g, F0, l3(0.09, y0 + 0.42, q), l3(0.91, y0 + 0.42, q), w, 0.05, wy());
      for (const t of [0.2, 0.8]) balken(g, F0, l3(t, y0, 0.36), l3(t, y0 + 0.4, 0.36), 0.08, 0.3, ty());
      if (i % 2) { const q = l3(0.5, y0 + 0.45, 0.34); g.out.seats.push({ x: q[0], y: q[1], z: q[2], a: f.r + an(i) + Math.PI / n + Math.PI }); }
    }
    // Rosen an Brüstung und Pfosten
    if (r.is(0.6)) rosen(g, (t) => pt(i, Rp + 0.1, y0 + t * (H - y0)).map((v, k) => v + (k === 1 ? 0 : Math.sin(t * 9 + k) * 0.08)), H, r, cs, { d: 0.13, dicht: 14, s: 0.18 });
    if (r.is(0.7)) { const m = f.sub(0, 0, 0, an(i) + Math.PI / n).p(0, 0, Rp + 0.62); busch(g, [m[0], B.h(m[0], m[2]) + 0.16, m[2]], 0.28, r, { n: 18, b: 12, cs }); }
  }
  // Rosen am Eingang hoch und über den Bogen
  rosen(g, (t) => { const a = lerp(an(vorn), an(vorn + 1), clamp((t - 0.36) / 0.28)), y = t < 0.36 ? lerp(0.1, H - 0.05, t / 0.36) : t > 0.64 ? lerp(H - 0.05, 0.1, (t - 0.64) / 0.36) : H - 0.05; return f.p(Math.sin(a) * (Rp + 0.12), y, Math.cos(a) * (Rp + 0.12)); }, 2 * H + 1.5, r, cs, { d: 0.15, dicht: 17, s: 0.2, bl: 0.45 });
  const Hd = Rp * r.r(0.75, 1.05) + 0.35,
    dc = so === 'eisen' ? r.p([hex(0x5f9a8a), hex(0x4f8279), S.pt]) : so === 'stroh' ? PAL.stroh[r.i(5)] : PAL[r.p(['ziegel', 'schiefer', 'schindel'])][r.i(5)];
  if (so === 'stroh') {
    // dicke Kappe aus Stroh, unten hell verschalt
    g.cyl(f, 0, H + 0.02, 0, Rp + 0.4, Rp + 0.36, 0.04, 24, mal(S.wc, 0.8));
    P.coneRoof(g, f, H + 0.06, Rp + 0.52, Hd * 1.15, 'stroh', dc, r, { fl: 0.05 });
  } else haube(g, f, n, Rp + 0.42, H + 0.08, Hd * (so === 'eisen' ? 1.25 : 1), r, S, { col: dc, ri: so === 'eisen' ? c : mal(dc, 0.75), form: so === 'eisen' ? 2 : so === 'stein' ? 2 * (S.ri % 2) : 1, reihe: Math.round(4 + R * 2) });
  haenger(g, f.p(0, H + 0.1, 0), 0.25, r, 4.6, 0);
  if (R > 1.9) {
    // Tisch in der Mitte
    const e = f.sub(0, y0, 0);
    dreh(g, e, [[0.26, 0], [0.09, 0.12], [0.07, 0.6], [0.2, 0.68]], 9, S.tc);
    g.cyl(e, 0, 0.68, 0, 0.55, 0.55, 0.05, 16, S.wc);
    for (let i = 0; i < 4; i++) gedeck(g, e, Math.sin(i * 1.6) * 0.32, 0.735, Math.cos(i * 1.6) * 0.32, r, i ? undefined : 5);
  }
  g.out.top = f.y + H + Hd + 0.6;
  return g;
}
// ---------- Sitzplätze ----------
export function sitz(it, ctx) {
  const { g, S, r, B, f, ty, wy } = start(it, ctx, 83, 1),
    so = Z.sorte(it, SITZ);
  g.out.seats = [];
  const setz = (e, x, y, z, a, t) => {
    const p = e.p(x, y, z);
    g.out.seats.push({ x: p[0], y: p[1], z: p[2], a: e.r + a, ...(t ? { t: true } : {}) });
  };
  let oben = 1;
  if (so === 'tafel') {
    tafel(g, f, r.r(1.7, 2.5), r, S);
    if (r.is(0.5)) { const e = B.auf(r.p([-1, 1]) * 1.75, 0.2); mini.barrel(g, e, r); gedeck(g, e, 0, 0.86, 0, r, 0); }
  } else if (so === 'rund') {
    const R = r.r(0.6, 0.75),
      n = 3 + r.i(3),
      fa = r.is(0.4);
    if (fa) P.cask(g, f, r, vary(r, S.wc, 0.1));
    else dreh(g, f, [[0.34, -0.05], [0.3, 0.06], [0.1, 0.14], [0.12, 0.4], [0.08, 0.6], [0.24, 0.7]], 10, S.tc);
    const y = fa ? 0.86 : 0.7;
    holz(g, () => { for (let i = 0; i < 6; i++) { const z = (i - 2.5) * (R / 3), [a, b] = [z - R / 6 + 0.004, z + R / 6 - 0.004].map((v) => [Math.sqrt(Math.max(0.02, R * R - v * v)), v]), c = wy(); g.hex8([[-b[0], y, b[1]], [b[0], y, b[1]], [b[0], y + 0.05, b[1]], [-b[0], y + 0.05, b[1]], [-a[0], y, a[1]], [a[0], y, a[1]], [a[0], y + 0.05, a[1]], [-a[0], y + 0.05, a[1]]].map((p) => f.p(...p)), c); } });
    if (r.is(0.4)) tuch(g, (u, v) => f.p(...((a, q) => [Math.sin(a) * Math.min(q, R + 0.05) * (1 + 0.03 * Math.sin(a * 6)), y + 0.058 - Math.max(0, q - R), Math.cos(a) * Math.min(q, R + 0.05) * (1 + 0.03 * Math.sin(a * 6))])(u * TAU, (R + 0.24) * v)), 18, 5, (i, j) => (j === 4 ? S.fa : (i >> 1) % 2 && S.ri % 2 ? S.fa : Z.LEINEN), { k: K.solid });
    for (let i = 0; i < n + 1; i++) gedeck(g, f, i ? Math.sin(i * TAU / n) * R * 0.6 : 0, y + 0.062, i ? Math.cos(i * TAU / n) * R * 0.6 : 0, r, i ? undefined : 5);
    const k = r.i(3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.5,
        e = B.auf(Math.sin(a) * (R + 0.52), Math.cos(a) * (R + 0.52), a + Math.PI);
      holz(g, () => {
        g.cyl(e, 0, 0.42, 0, 0.2, 0.2, 0.05, k ? 4 : 10, wy());
        for (let j = 0; j < 3 + (k ? 1 : 0); j++) { const b = (j / (3 + (k ? 1 : 0))) * TAU + 0.785; g.tube(e.p(Math.sin(b) * 0.12, 0.43, Math.cos(b) * 0.12), e.p(Math.sin(b) * 0.19, -0.06, Math.cos(b) * 0.19), 0.024, ty(), 5); }
        if (k) {
          for (const x of [-0.13, 0.13]) balken(g, e, [x, 0.45, -0.14], [x * 1.15, 0.95, -0.22], 0.04, 0.04, ty());
          for (const v of [0.62, 0.8]) balken(g, e, [-0.15, v, -0.175 - (v - 0.62) * 0.18], [0.15, v, -0.175 - (v - 0.62) * 0.18], 0.03, k === 1 ? 0.12 : 0.06, i % 2 && k === 1 ? S.pt : wy());
        }
      });
      setz(e, 0, 0.47, 0, 0, true);
    }
  } else if (so === 'bank') {
    // eine schöne Bank für sich, mit Kübeln
    const L = r.r(1.5, 2.0),
      k = r.i(4);
    if (k === 0) {
      // halber Stamm
      ast(g, f, [[-L / 2, 0.32, 0, 0.17], [L / 2, 0.32, 0, 0.19]], 10, vary(r, S.wc, 0.1));
      holz(g, () => g.box(f, 0, 0.42, 0.02, L - 0.03, 0.05, 0.36, wy()));
      for (const x of [-L * 0.34, L * 0.34]) g.tube(f.p(x, -0.1, 0), f.p(x, 0.3, 0), 0.13, S.tc, 8);
    } else if (k === 1) {
      // Stein mit Löwentatzen
      steinig(g, () => {
        g.box(f, 0, 0.38, 0, L, 0.1, 0.46, P.stoneC(r, S.sc, 0.3));
        for (const x of [-L * 0.36, L * 0.36]) g.hex8([[-0.09, -0.1, -0.19], [0.09, -0.1, -0.19], [0.13, 0.38, -0.2], [-0.13, 0.38, -0.2], [-0.09, -0.1, 0.19], [0.09, -0.1, 0.19], [0.13, 0.38, 0.2], [-0.13, 0.38, 0.2]].map((p) => f.p(p[0] + x, p[1], p[2])), P.stoneC(r, S.sc, 0.3));
      });
    } else {
      const c = k === 2 ? S.pt : null,
        o = k === 2 ? IRON : null,
        h = (x) => 0.86 + (S.ri % 2 ? 0.16 * Math.cos((x / L) * Math.PI) : 0);
      for (let i = 0; i < 4; i++) holz(g, () => g.box(f, 0, 0.42, 0.17 - i * 0.115, L, 0.04, 0.1, c ? vary(r, c, 0.06) : wy()));
      const m = 9;
      for (let i = 0; i < m; i++) { const x = ((i + 0.5) / m - 0.5) * (L - 0.1); balken(g, f, [x, 0.5, -0.24], [x, h(x), -0.34], 0.1, 0.025, c ? vary(r, i % 2 ? c : mal(c, 1.12), 0.05) : wy()); }
      for (let i = 0; i < 6; i++) { const [a, b] = [(i / 6 - 0.5) * L, ((i + 1) / 6 - 0.5) * L]; balken(g, f, [a, h(a) + 0.03, -0.345], [b, h(b) + 0.03, -0.345], 0.05, 0.06, o || ty()); }
      for (const x of [-L * 0.46, L * 0.46]) {
        if (o) { ast(g, f, [[x, -0.05, 0.2, 0.024], [x, 0.4, 0.2, 0.024], [x, 0.62, 0.22, 0.024], [x, 0.7, 0.1, 0.024], [x, 0.66, -0.24, 0.024]], 6, o); ast(g, f, [[x, -0.05, -0.32, 0.026], [x, 0.4, -0.22, 0.026], [x, 0.9, -0.36, 0.02]], 6, o); }
        else holz(g, () => { g.box(f, x, -0.1, 0.17, 0.08, 0.78, 0.08, ty()); balken(g, f, [x, -0.1, -0.24], [x, 0.9, -0.36], 0.08, 0.08, ty()); balken(g, f, [x, 0.68, 0.24], [x, 0.68, -0.32], 0.1, 0.05, ty()); });
      }
      if (r.is(0.4)) g.sphere(f.p(L * 0.3, 0.56, -0.12), 0.17, 0.14, 0.08, S.fa, 0, 9, 6);
    }
    for (const x of [-L * 0.25, L * 0.25]) setz(f, x, 0.47, 0, 0);
    const t = r.i(4);
    for (const e of [-1, 1]) { const q = B.auf(e * (L / 2 + 0.38), -0.05), R = 0.23, y = Z.kuebel(g, q, 0, -0.03, 0, R, 0.42, r, t, S); busch(g, q.p(0, y + 0.16, 0), 0.29, r, { n: 24, b: 15 }); }
  } else if (so === 'stein') {
    // Mühlstein als Tisch, Hocker aus Stein und Holz
    steinig(g, () => dreh(g, f, [[0.3, -0.1], [0.24, 0.3], [0.3, 0.6]], 9, P.stoneC(r, S.sc, 0.5)));
    dreh(g, f, [[0.68, 0.6], [0.72, 0.64], [0.72, 0.74], [0.68, 0.78], [0.1, 0.78], [0.1, 0.7]], 20, () => P.stoneC(r, S.sc, 0.35));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, m = { at: (u, v, o) => f.p(Math.sin(a) * v + Math.cos(a) * u, 0.78 + o, Math.cos(a) * v - Math.sin(a) * u) }; g.beam(m, 0, 0.16, 0.05, 0.64, 0.014, -0.005, 0.003, mal(S.sc, 0.6)); }
    for (let i = 0; i < 4; i++) gedeck(g, f, Math.sin(i * 1.7) * 0.42, 0.785, Math.cos(i * 1.7) * 0.42, r);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + 0.3,
        e = B.auf(Math.sin(a) * 1.2, Math.cos(a) * 1.2, a + Math.PI);
      if (i % 2) steinig(g, () => g.box(e, 0, -0.1, 0, 0.42, 0.54, 0.38, P.stoneC(r, S.sc, 0.6)));
      else { g.cyl(e, 0, -0.1, 0, 0.21, 0.19, 0.53, 10, vary(r, S.tc, 0.1)); g.cyl(e, 0, 0.42, 0, 0.18, 0.18, 0.02, 10, hex(0xc9a873)); g.cyl(e, 0, 0.43, 0, 0.09, 0.09, 0.013, 9, hex(0xb08a55)); }
      setz(e, 0, 0.45, 0, 0, true);
    }
  } else {
    // Sonnensegel über der Tafel
    const X = 1.75,
      Zz = 1.35,
      H = r.r(2.4, 2.7),
      st = [S.fa, S.fb],
      k = r.i(2);
    tafel(g, f, 2.3, r, S);
    for (const [x, z] of [[-X, -Zz], [X, -Zz], [-X, Zz], [X, Zz]]) {
      const e = B.auf(x, z);
      ast(g, e, [[0, -0.2, 0, 0.055], [-x * 0.02, H - (z > 0 ? 0.35 : 0) + f.y - e.y, 0, 0.042]], 7, vary(r, S.wc, 0.1));
      g.sphere(f.p(x * 0.99, H - (z > 0 ? 0.35 : 0) + 0.05, z), 0.06, 0.06, 0.06, GOLD, 0, 7, 5);
      const q = B.auf(x * 1.22, z * 1.3);
      g.tube(f.p(x, H - (z > 0 ? 0.35 : 0) - 0.03, z), q.p(0, 0.05, 0), 0.01, Z.SEIL, 3);
      g.tube(q.p(0, -0.05, 0), q.p(0, 0.13, 0), 0.022, S.wc, 4);
    }
    const q = (u, v) => f.p(lerp(-X, X, u) * (1 - 0.1 * Math.sin(v * Math.PI)), lerp(H, H - 0.35, v) - 0.32 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) - 0.03, lerp(-Zz, Zz, v) * (1 - 0.13 * Math.sin(u * Math.PI)));
    tuch(g, q, 12, 9, (i, j) => (k ? st[i % 2] : j === 0 || j === 8 || i === 0 || i === 11 ? st[0] : st[1]));
    if (r.is(0.7)) bunting(g, f.p(-X, H - 0.36, Zz), f.p(X, H - 0.36, Zz), r, [S.fa, S.pt, GOLD]);
    for (const x of [-0.6, 0.6]) haenger(g, f.p(x, H - 0.42, 0), 0.05, r, 3.2, 1);
    oben = H;
  }
  g.out.top = f.y + oben;
  return g;
}
// ---------- Blumen ----------
export function blumen(it, ctx) {
  const { g, S, r, B, f, ty, wy } = start(it, ctx, 84, 0.8),
    so = Z.sorte(it, BLUMEN),
    cs = [r.p(P.FLOWERS), r.p(P.FLOWERS), r.p(ROSE)];
  // dichtes Blütenkissen in einem Rechteck, Hängendes über die Kante
  const kissen = (F, x0, x1, z0, z1, y, h = 0.2, hang = 0.7) => {
    const n = Math.max(2, Math.round((x1 - x0) / 0.24)),
      m = Math.max(1, Math.round((z1 - z0) / 0.26));
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const x = lerp(x0, x1, (i + 0.5) / n),
          z = lerp(z0, z1, (j + 0.5) / m),
          k = h * (0.8 + 0.4 * Math.sin(((i + 0.5) / n) * Math.PI)) * r.r(0.85, 1.15);
        busch(g, F.p(x, y + k * 0.5, z), k, r, { n: 11, b: 9, cs: [cs[(i + j) % 3], cs[i % 3]], s: 0.14 });
        if (j === m - 1 && r.is(hang)) rosen(g, (t) => F.p(x + Math.sin(t * 5) * 0.05, y + 0.06 - t * 0.3, z1 + 0.05 + t * 0.03), 0.4, r, [cs[i % 3]], { d: 0.06, dicht: 26, s: 0.11, bl: 0.6 });
      }
  };
  let oben = 1.2;
  if (so === 'kuebel') {
    const n = 3 + r.i(3),
      t = r.is(0.5) ? r.i(4) : -1;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + r() * 0.3,
        q = i ? 0.42 + i * 0.06 : 0,
        k = i ? r.r(0.18, 0.27) : 0.34,
        e = B.auf(Math.sin(a) * q * 1.25, Math.cos(a) * q, r() * 6),
        h = k * r.r(1.3, 1.8),
        y = Z.kuebel(g, e, 0, -0.03, 0, k, h, r, t < 0 ? r.i(4) : t, S);
      if (!i || r.is(0.3)) {
        // Stämmchen mit Kugel, Kegel oder Rosen
        const l = i ? 0.35 : 0.62,
          v = r.i(3);
        ast(g, e, [[0, y - 0.05, 0, 0.026], [0.02, y + l, 0, 0.02]], 5, hex(0x6e5a44));
        if (v === 1) for (let j = 0; j < 4; j++) g.puff(e.p(0, y + 0.24 + j * 0.22, 0), (k * 1.05 * (4.4 - j)) / 4.4, 34 - j * 6, hex(0x4a7a3a), 0.13, 0.75);
        else busch(g, e.p(0.02, y + l + k * 0.7, 0), k * 1.12, r, { n: 46, b: v ? 0 : 24, cs, s: 0.15, fl: 1 });
        busch(g, e.p(0, y + 0.05, 0), k * 0.9, r, { n: 14, b: 12, cs, fl: 0.45 });
      } else busch(g, e.p(0, y + k * 0.4, 0), k * 1.3, r, { n: 28, b: 20, cs: [cs[i % 3], cs[(i + 1) % 3]] });
    }
    if (r.is(0.4)) { const e = B.auf(0.75, 0.55, 1); dreh(g, e, [[0.11, 0], [0.13, 0.2], [0.09, 0.27], [0.1, 0.29]], 9, hex(0x8f979c)); ast(g, e, [[0.11, 0.06, 0, 0.022], [0.3, 0.3, 0, 0.016]], 5, hex(0x8f979c)); g.sphere(e.p(0.31, 0.32, 0), 0.04, 0.03, 0.04, hex(0x7f878c), 0, 6, 4); for (let i = 0; i < 4; i++) g.tube(e.p(-0.1 - Math.sin((i / 4) * 3.14) * 0.1, 0.06 + (i / 4) * 0.2, 0), e.p(-0.1 - Math.sin(((i + 1) / 4) * 3.14) * 0.1, 0.06 + ((i + 1) / 4) * 0.2, 0), 0.01, hex(0x7f878c), 4); }
  } else if (so === 'wagen') {
    // Leiterwagen voller Blumen
    const L = 0.95,
      W = 0.44,
      gg = Math.max(0, ((p) => B.h(p[0], p[2]) - f.y)(f.p(0, 0, 0)));
    for (const x of [-L * 0.68, L * 0.68]) {
      for (const e of [-1, 1]) mini.wheel(g, f.sub(x, gg, e * (W + 0.13)), r, 0.36);
      g.tube(f.p(x, gg + 0.36, -W - 0.12), f.p(x, gg + 0.36, W + 0.12), 0.035, S.tc, 6);
    }
    const F = f.sub(0, gg, 0);
    holz(g, () => {
      for (let i = 0; i < 4; i++) g.box(F, 0, 0.42, (i - 1.5) * 0.22, 2 * L, 0.05, 0.21, wy());
      for (const e of [-1, 1]) {
        for (const y of [0.52, 0.84]) balken(g, F, [-L, y, e * (W + (y - 0.5) * 0.3)], [L, y, e * (W + (y - 0.5) * 0.3)], 0.04, 0.05, ty());
        for (let i = 0; i < 10; i++) { const x = lerp(-L + 0.05, L - 0.05, i / 9); balken(g, F, [x, 0.45, e * W], [x, 0.86, e * (W + 0.11)], 0.035, 0.03, i % 3 ? wy() : vary(r, S.pt, 0.06)); }
        for (const y of [0.55, 0.72]) balken(g, F, [e * L, y, -W], [e * L, y, W], 0.03, 0.12, vary(r, S.pt, 0.06));
      }
      balken(g, F, [L, 0.4, 0], [L + 0.75, 0.12, 0], 0.06, 0.06, ty());
      balken(g, F, [L + 0.72, 0.12, -0.2], [L + 0.72, 0.12, 0.2], 0.05, 0.05, ty());
    });
    g.box(F, 0, 0.47, 0, 2 * L - 0.1, 0.2, 2 * W - 0.08, hex(0x4a3423));
    kissen(F, -L + 0.06, L - 0.06, -W, W, 0.68, 0.23);
    if (r.is(0.5)) {
      const st = [S.fa, S.fb],
        m = (v) => [Math.cos(v * Math.PI) * -(W + 0.18), 1.35 + Math.sin(v * Math.PI) * 0.36];
      for (const x of [-L + 0.05, L - 0.05]) for (const e of [-1, 1]) balken(g, F, [x, 0.8, e * (W + 0.1)], [x, 1.38, e * (W + 0.17)], 0.035, 0.035, ty());
      tuch(g, (u, v) => ((q) => F.p(lerp(-L - 0.08, L + 0.08, u), q[1], q[0]))(m(v)), 9, 7, (i) => st[i % 2]);
      for (const v of [0, 1]) zacken(g, (u) => ((q) => F.p(lerp(-L - 0.08, L + 0.08, u), q[1], q[0]))(m(v)), 9, 0.15, (i) => st[i % 2], S.ri % 3);
      oben = 1.9;
    }
  } else if (so === 'karre') {
    const F = f.sub(0, 0, 0, 0.4);
    mini.wheel(g, F.sub(0.72, 0, 0), r, 0.24);
    holz(g, () => {
      for (const e of [-1, 1]) {
        balken(g, F, [0.74, 0.25, e * 0.1], [-0.95, 0.52, e * 0.3], 0.05, 0.05, ty());
        balken(g, F, [-0.4, 0.42, e * 0.24], [-0.48, -0.05, e * 0.3], 0.05, 0.05, ty());
        g.hex8([[-0.45, 0.42, e * 0.2], [0.5, 0.36, e * 0.16], [0.58, 0.66, e * 0.3], [-0.55, 0.7, e * 0.36], [-0.45, 0.42, e * 0.17], [0.5, 0.36, e * 0.13], [0.58, 0.66, e * 0.27], [-0.55, 0.7, e * 0.33]].map((p) => F.p(...p)), vary(r, S.pt, 0.05));
      }
      for (const [x, y, x2] of [[-0.45, 0.42, -0.55], [0.5, 0.36, 0.58]]) g.hex8([[x, y, -0.2], [x, y, 0.2], [x2, 0.68, 0.34], [x2, 0.68, -0.34], [x + 0.03, y, -0.2], [x + 0.03, y, 0.2], [x2 + 0.03, 0.68, 0.34], [x2 + 0.03, 0.68, -0.34]].map((p) => F.p(...p)), vary(r, S.pt, 0.05));
      g.box(F, 0.02, 0.4, 0, 1.0, 0.04, 0.36, wy());
    });
    g.box(F, 0.02, 0.5, 0, 1.0, 0.1, 0.5, hex(0x4a3423));
    kissen(F, -0.5, 0.52, -0.28, 0.28, 0.58, 0.22, 0.9);
    for (let i = 0; i < 3; i++) { const e = B.auf(-0.55 + i * 0.36, 0.85 + (i % 2) * 0.12); strauss(g, e, 0, 0, 0, 0.13, 0.24, r, 1.2); }
  } else if (so === 'schale') {
    // Steinschale auf Fuß, mit Ringbeet
    const n = 11;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, e = B.auf(Math.sin(a) * 0.86, Math.cos(a) * 0.86, a); steinig(g, () => g.box(e, 0, -0.12, 0, 0.44, 0.3, 0.17, P.stoneC(r, S.sc, 0.8))); const q = B.auf(Math.sin(a + 0.3) * 0.58, Math.cos(a + 0.3) * 0.58); busch(g, q.p(0, 0.16, 0), 0.23, r, { n: 13, b: 11, cs: [cs[i % 2]] }); }
    dreh(g, f, [[0.36, -0.1], [0.36, 0.16], [0.26, 0.22], [0.15, 0.36], [0.13, 0.66], [0.2, 0.74], [0.42, 0.84], [0.58, 1.0], [0.63, 1.03], [0.63, 1.09], [0.54, 1.09], [0.5, 1.0]], 18, (i) => mal(P.stoneC(r, S.sc, 0.2), i % 3 ? 1 : 0.92), { falt: S.ri % 2 ? 0.03 : 0, nf: 9 });
    g.cyl(f, 0, 1.0, 0, 0.53, 0.53, 0.02, 14, hex(0x4a3423));
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; busch(g, f.p(Math.sin(a) * 0.36, 1.12, Math.cos(a) * 0.36), 0.2, r, { n: 11, b: 9, cs: [cs[i % 2]] }); if (i % 2) rosen(g, (t) => f.p(Math.sin(a) * (0.6 + t * 0.04), 1.1 - t * 0.35, Math.cos(a) * (0.6 + t * 0.04)), 0.45, r, [cs[2]], { d: 0.06, dicht: 26, s: 0.11, bl: 0.6 }); }
    busch(g, f.p(0, 1.32, 0), 0.32, r, { n: 32, b: 20, cs: [cs[2]] });
    oben = 1.8;
  } else if (so === 'treppe') {
    // Stufengestell mit Töpfen
    const n = 3,
      W = 0.95;
    for (let j = 0; j < n; j++) {
      const y = 0.22 + j * 0.34,
        z = 0.42 - j * 0.32,
        m = 5 - (j % 2);
      holz(g, () => { for (const q of [-0.07, 0.07]) g.box(f, 0, y, z + q, 2 * W, 0.04, 0.13, wy()); });
      for (let i = 0; i < m; i++) { const x = lerp(-W, W, (i + 0.5) / m), R = r.r(0.095, 0.125), h = Z.kuebel(g, f, x, y + 0.04, z, R, R * 1.7, r, 1, S); busch(g, f.p(x, h + R * 0.9, z), R * 1.55, r, { n: 15, b: 12, cs: [cs[(i + j) % 3]], s: 0.12 }); }
    }
    holz(g, () => { for (const x of [-W + 0.12, W - 0.12]) { balken(g, f, [x, -0.1, 0.56], [x, 0.98, -0.3], 0.05, 0.1, ty()); balken(g, f, [x, -0.1, -0.34], [x, 1.0, -0.3], 0.05, 0.06, ty()); } });
    if (r.is(0.5)) {
      for (const x of [-W + 0.12, W - 0.12]) balken(g, f, [x, 0.9, -0.32], [x, 1.95, -0.36], 0.05, 0.05, ty());
      for (let i = 0; i < 6; i++) { balken(g, f, [-W + 0.12, 1.15 + i * 0.16, -0.34], [W - 0.12, 1.15 + i * 0.16, -0.34], 0.02, 0.03, wy()); }
      rosen(g, (t) => f.p(Math.sin(t * 11) * W * 0.85, 1.05 + t * 0.9, -0.3), 5, r, cs, { d: 0.12, dicht: 16, s: 0.17 });
      oben = 2;
    }
  } else if (so === 'boot') {
    // alter Kahn als Beet
    const L = 1.35,
      m = 12,
      wb = (t) => 0.42 * Math.sin(Math.PI * clamp(t * 0.94 + 0.06)) ** 0.6,
      yb = (t) => 0.4 + 0.22 * (Math.abs(t - 0.5) * 2) ** 2.4;
    const F = f.sub(0, -0.03, 0, 0.2);
    for (let i = 0; i < m; i++) for (const e of [-1, 1]) {
      const [a, b] = [i / m, (i + 1) / m];
      for (let k = 0; k < 3; k++) {
        const q = (t, v, o) => F.p(lerp(-L, L, t), lerp(0.02, yb(t), v), e * (wb(t) * (0.55 + 0.45 * Math.sqrt(v)) + o));
        holz(g, () => g.hex8([q(a, k / 3, 0.03), q(b, k / 3, 0.03), q(b, (k + 1) / 3, 0.015), q(a, (k + 1) / 3, 0.015), q(a, k / 3, -0.01), q(b, k / 3, -0.01), q(b, (k + 1) / 3, -0.01), q(a, (k + 1) / 3, -0.01)], vary(r, k === 2 ? S.fa : S.pt, 0.09)));
      }
      const w = (t) => F.p(lerp(-L, L, t), yb(t) + 0.01, e * (wb(t) + 0.02));
      g.tube(w(a), w(b), 0.028, S.tc, 5);
    }
    for (const e of [-1, 1]) g.box(F, e * (L - 0.06), 0.05, 0, 0.09, yb(0) + 0.02, 0.09, S.tc);
    for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9; g.box(F, lerp(-L, L, t), 0.26, 0, (2 * L) / 9, 0.1, wb(t) * 1.7, hex(0x4a3423)); }
    for (let i = 0; i < 12; i++) { const t = lerp(0.08, 0.92, i / 11), z = ((i % 2) - 0.5) * wb(t) * 0.9; busch(g, F.p(lerp(-L, L, t), 0.46, z), 0.22, r, { n: 13, b: 12, cs: [cs[i % 3]] }); }
    balken(g, F, [-0.5, 0.4, 0.5], [0.85, 0.52, -0.35], 0.045, 0.045, S.wc);
    ast(g, F, [[0.2, 0.3, 0, 0.04], [0.2, 1.7, 0, 0.028]], 6, S.wc);
    P.drape(g, { at: (u, v, o) => F.p(0.2 + u, v, o) }, 0.0, 1.62, 0.55, 0.75, S.fa, r, 0.05);
    g.tube(F.p(-0.1, 1.62, 0.04), F.p(0.5, 1.62, 0.04), 0.02, S.wc, 5);
    oben = 1.8;
  } else {
    // Trog aus Stein oder Holz mit Rankgitter
    const L = r.r(0.8, 1.05);
    if (S.ri % 2) steinig(g, () => { for (const e of [-1, 1]) for (let i = 0; i < 3; i++) g.box(f, ((i + 0.5) / 3 - 0.5) * 2 * L, -0.1, e * 0.24, (2 * L) / 3 - 0.01, 0.52, 0.11, P.stoneC(r, S.sc, 0.5)); for (const e of [-1, 1]) g.box(f, e * (L - 0.05), -0.1, 0, 0.11, 0.52, 0.4, P.stoneC(r, S.sc, 0.5)); });
    else holz(g, () => { for (const e of [-1, 1]) { for (let i = 0; i < 3; i++) g.box(f, 0, 0.03 + i * 0.135, e * 0.25, 2 * L, 0.128, 0.04, vary(r, S.wc, 0.13)), g.box(f, e * (L - 0.03), 0.03 + i * 0.135, 0, 0.04, 0.128, 0.48, wy()); for (const x of [-L, L]) g.box(f, x, -0.1, e * 0.25, 0.09, 0.6, 0.09, ty()); } });
    g.box(f, 0, 0.3, 0, 2 * L - 0.12, 0.05, 0.42, hex(0x4a3423));
    kissen(f, -L + 0.1, L - 0.1, -0.12, 0.24, 0.36, 0.2, 0.8);
    for (let i = 0; i < 5; i++) balken(g, f, [lerp(-0.5, 0.5, i / 4) * L, 0.3, -0.18], [lerp(-1, 1, i / 4) * L * 0.95, 1.5 + 0.2 * Math.sin((i / 4) * Math.PI), -0.22], 0.03, 0.03, wy());
    for (let i = 0; i < 4; i++) { const k = 0.55 + i * 0.12; balken(g, f, [-L * k, 0.62 + i * 0.27, -0.2], [L * k, 0.62 + i * 0.27, -0.2], 0.025, 0.03, wy()); }
    rosen(g, (t) => f.p(Math.sin(t * 13) * L * (0.45 + t * 0.4), 0.4 + t * 1.25, -0.16), 6, r, [cs[2]], { d: 0.13, dicht: 17, s: 0.17 });
    oben = 1.8;
  }
  g.out.top = f.y + oben;
  return g;
}
// ---------- Holz ----------
// Scheit von a nach b mit hellen Enden, gespalten oder rund
function scheit(g, f, x, y, z, R, l, a, r, c) {
  const e = f.sub(x, y, z, a),
    k = r.i(3),
    n = k ? 3 + k : 7,
    o = r() * 6,
    p = (i, s) => e.p(Math.cos(o + (i / n) * TAU) * R, Math.sin(o + (i / n) * TAU) * R, (s * l) / 2),
    h = vary(r, r.p([hex(0xd2b07a), hex(0xc99a62), hex(0xdcc08e)]), 0.1);
  for (let i = 0; i < n; i++) {
    g.quad(p(i, 1), p(i, -1), p(i + 1, -1), p(i + 1, 1), k && i ? mal(h, 0.86) : c);
    if (i > 1) for (const s of [1, -1]) g.quad(p(0, s), p(s > 0 ? i - 1 : i, s), p(s > 0 ? i : i - 1, s), p(0, s), h);
  }
}
export function holzstapel(it, ctx) {
  const { g, S, r, B, f, ty, wy } = start(it, ctx, 85, 1),
    so = Z.sorte(it, HOLZ),
    rinde = r.p([hex(0x6e5a44), hex(0xc9c2b2), hex(0x5f4a38), hex(0x7f6a4e)]),
    c = () => vary(r, rinde, 0.16);
  let oben = 1.5;
  const block = (e) => {
    // Hackklotz mit Axt und Spänen
    dreh(g, e, [[0.27, -0.1], [0.25, 0.42], [0, 0.42]], 11, (i) => (i ? hex(0xcfa974) : vary(r, rinde, 0.1)));
    for (const R of [0.08, 0.16]) g.arc({ at: (u, v, o) => e.p(u, 0.42 + o, v) }, 0, 0, R, R + 0.012, 0, TAU, 9, 0, 0.004, hex(0xa9824f));
    ast(g, e, [[0.02, 0.5, 0, 0.018], [0.3, 0.72, 0.03, 0.018], [0.55, 0.86, 0.05, 0.022]], 6, S.wc);
    g.hex8([[-0.09, 0.4, -0.012], [0.04, 0.4, -0.012], [0.06, 0.6, -0.02], [-0.02, 0.62, -0.02], [-0.09, 0.4, 0.012], [0.04, 0.4, 0.012], [0.06, 0.6, 0.02], [-0.02, 0.62, 0.02]].map((p) => e.p(...p)), hex(0x9aa3a8));
    for (let i = 0; i < 12; i++) { const a = i * 2.4, q = 0.35 + r() * 0.3; g.leaf(e.p(Math.sin(a) * q, 0.03, Math.cos(a) * q), 0.09, [0.2, 1, 0], vary(r, hex(0xdcc08e), 0.1), K.solid); }
    for (let i = 0; i < 4; i++) scheit(g, e, -0.5 + r.r(-0.12, 0.12), 0.07 + (i > 2 ? 0.12 : 0), 0.1 + i * 0.13, 0.075, 0.42, 1.2 + r.r(-0.4, 0.4), r, c());
  };
  const reihe = (e, L, H, D, st = 1) => {
    // liegende Scheite zwischen zwei Stützen
    holz(g, () => { for (const z of [-D * 0.3, D * 0.3]) g.box(e, 0, -0.08, z, L, 0.12, 0.09, ty()); });
    let y = 0.04;
    for (let j = 0; y < H; j++) {
      const R = 0.075;
      for (let x = -L / 2 + 0.09 + (j % 2) * 0.05; x < L / 2 - 0.06; x += 0.145) if (y < H - 0.25 || r.is(0.8)) scheit(g, e, x, y + R + r.r(-0.01, 0.01), r.r(-0.03, 0.03), R * r.r(0.9, 1.12), D, r.r(-0.03, 0.03), r, c());
      y += 0.128;
    }
    if (st) for (const x of [-L / 2, L / 2]) for (const z of [-D * 0.25, D * 0.25]) balken(g, e, [x, -0.2, z], [x + Math.sign(x) * 0.04, H + 0.12, z], 0.06, 0.06, ty());
  };
  if (so === 'reihe') {
    const L = r.r(1.7, 2.3),
      H = r.r(0.8, 1.15);
    reihe(f, L, H, 0.55);
    if (r.is(0.5)) block(B.auf(r.r(-0.3, 0.5), 0.95, r()));
    else reihe(B.auf(L * 0.1, -0.62), L * 0.7, H * 0.65, 0.5);
    if (r.is(0.4)) { tuch(g, (u, v) => ((q) => f.p(lerp(-L * 0.52, L * 0.3, u), H + 0.13 - Math.max(0, Math.abs(q) - 0.3) * 1.1 + 0.02 * Math.sin(u * 17), clamp(q, -0.34, 0.34) * 1.03))((v - 0.5) * 1.3), 9, 7, () => vary(r, Z.JUTE, 0.04)); }
  } else if (so === 'miete') {
    // runder Turm, Scheite zeigen zur Mitte, oben ein Kegel aus Spaltholz
    const R = r.r(0.75, 0.9),
      H = r.r(0.95, 1.3);
    let y = 0;
    const t = B.tief * 0.6;
    for (let j = 0; y < H; j++) {
      const n = Math.round((TAU * R) / 0.155);
      for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * TAU; scheit(g, f, Math.sin(a) * (R - 0.16), t + y + 0.075, Math.cos(a) * (R - 0.16), 0.076 * r.r(0.9, 1.1), 0.36, a, r, c()); }
      y += 0.132;
    }
    y += t;
    dreh(g, f, [[R * 0.8, y - 0.1], [0.05, y + 0.55]], 12, hex(0x3a2a1c));
    for (let j = 0; j < 5; j++) { const q = R * 1.05 * (1 - j / 5.4), n = Math.max(5, Math.round((TAU * q) / 0.15)); for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * TAU, F = f.sub(0, 0, 0, a); g.hex8([[-0.07, 0, q + 0.05], [0.07, 0, q + 0.05], [0.055, 0.2, q - 0.24], [-0.055, 0.2, q - 0.24], [-0.07, -0.04, q + 0.03], [0.07, -0.04, q + 0.03], [0.055, 0.15, q - 0.26], [-0.055, 0.15, q - 0.26]].map((p) => F.p(p[0], p[1] + y + j * 0.125 + r() * 0.015, p[2])), r.is(0.6) ? c() : vary(r, hex(0xc99a62), 0.12)); } }
    if (r.is(0.7)) block(B.auf(1.25, 0.6, 1));
    oben = 2;
  } else if (so === 'dach') {
    const L = r.r(1.9, 2.4),
      D = 0.6,
      H = 1.6;
    reihe(f, L - 0.25, 1.25, 0.55, 0);
    for (const x of [-L / 2, 0, L / 2]) for (const z of [-D / 2, D / 2]) { if (!x && z > 0) continue; balken(g, f, [x, ((p) => B.h(p[0], p[2]) - f.y)(f.p(x, 0, z)) - 0.15, z], [x, z > 0 ? H + 0.24 : H, z], 0.09, 0.09, ty()); }
    const m = 0.72;
    for (const z of [-1, 1]) balken(g, f, [-L / 2 - 0.12, H + 0.12 + z * 0.12, (z * D) / 2], [L / 2 + 0.12, H + 0.12 + z * 0.12, (z * D) / 2], 0.09, 0.09, ty());
    const n = Math.round((L + 0.5) / 0.2),
      cc = PAL.schindel[r.i(5)];
    for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const [a, b] = [lerp(-L / 2 - 0.25, L / 2 + 0.25, i / n), lerp(-L / 2 - 0.25, L / 2 + 0.25, (i + 0.95) / n)], q = (t, o) => [H + 0.2 + lerp(-0.27, 0.29, t) + o, lerp(-m + 0.05, m, t)], [p, e] = [q(j / 4, 0.05), q((j + 1.15) / 4, 0.02)]; holz(g, () => g.hex8([[a, p[0], p[1]], [b, p[0], p[1]], [b, e[0], e[1]], [a, e[0], e[1]], [a, p[0] - 0.035, p[1]], [b, p[0] - 0.035, p[1]], [b, e[0] - 0.035, e[1]], [a, e[0] - 0.035, e[1]]].map((v) => f.p(...v)), vary(r, cc, 0.16))); }
    if (r.is(0.7)) block(B.auf(r.r(-0.5, 0.6), 1.05, r()));
    g.tube(f.p(L / 2 + 0.02, 1.0, D / 2 + 0.05), f.p(L / 2 + 0.02, 1.5, D / 2 + 0.06), 0.02, S.wc, 5);
    oben = 2.2;
  } else if (so === 'bock') {
    // Sägebock mit Stamm und Bügelsäge
    for (const x of [-0.42, 0.42]) for (const e of [-1, 1]) balken(g, f, [x, -0.1, e * 0.34], [x, 0.88, -e * 0.2], 0.075, 0.075, ty());
    balken(g, f, [-0.42, 0.3, 0.19], [0.42, 0.3, 0.19], 0.05, 0.06, ty());
    ast(g, f, [[-0.95, 0.72, 0, 0.14], [0.9, 0.72, 0, 0.12]], 10, c());
    for (const [x, R] of [[-0.955, 0.12], [0.905, 0.1]]) g.arc({ at: (u, v, o) => f.p(x + o * Math.sign(x), 0.72 + v, u) }, 0, 0, 0, R, 0, TAU, 9, 0, 0.012, hex(0xd2b07a));
    const m = { at: (u, v, o) => f.p(0.58 + o, 0.86 + v, u) };
    g.hx(m, -0.45, 0.45, -0.06, 0, -0.004, 0.004, hex(0xaab2b6));
    for (const e of [-1, 1]) g.beam(m, e * 0.45, -0.08, e * 0.42, 0.34, 0.045, -0.02, 0.02, S.fa);
    g.beam(m, -0.42, 0.16, 0.42, 0.16, 0.035, -0.015, 0.015, S.wc);
    g.tube(m.at(-0.42, 0.33, 0), m.at(0.42, 0.33, 0), 0.01, Z.SEIL, 4);
    reihe(B.auf(-0.1, -0.85), 1.7, 0.72, 0.5);
    block(B.auf(-0.9, 0.8, 0.5));
    for (let i = 0; i < 22; i++) g.leaf(f.p(0.58 + r.r(-0.2, 0.2), 0.03, r.r(-0.25, 0.25)), 0.08, [0, 1, 0], vary(r, hex(0xe0c896), 0.08), K.solid);
  } else {
    // dicke Stämme, mit Pflöcken gesichert
    const n = 3 + r.i(2),
      L = r.r(1.9, 2.5);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n - j; i++) {
        const R = 0.18,
          z = (i - (n - j - 1) / 2) * 0.38,
          y = 0.12 + j * 0.325,
          l = L * r.r(0.44, 0.52),
          k = c();
        ast(g, f, [[-l, y, z, R], [l, y, z, R * 0.94]], 10, (a, b) => mal(k, 0.9 + (b % 3) * 0.08));
        for (const e of [-1, 1]) for (const [q, col] of [[R * 0.88, hex(0xd2b07a)], [R * 0.5, hex(0xc09358)]]) g.arc({ at: (u, v, o) => f.p(e * (l + o), y + v, z + u) }, 0, 0, 0, q, 0, TAU, 10, 0, q > 0.1 ? 0.006 : 0.012, col);
        if (r.is(0.3) && j) ast(g, f, [[l * 0.3, y + R * 0.8, z, 0.05], [l * 0.36, y + R * 1.6, z, 0.035]], 6, k);
      }
    for (const x of [-L * 0.3, L * 0.3]) for (const e of [-1, 1]) balken(g, f, [x, -0.25, e * (n * 0.19 + 0.05)], [x, 0.42, e * (n * 0.19 + 0.09)], 0.07, 0.07, ty());
    for (let i = 0; i < 4; i++) g.leaf(f.p(r.r(-0.8, 0.8), 0.32 + r() * 0.1, n * 0.2), 0.16, [0, 1, 0.4], hex(0x6f9a48), K.solid);
    block(B.auf(L * 0.2, n * 0.19 + 0.75, r() * 3));
  }
  const p = f.p(0.15, 0, 1.5),
    e = f.p(0.15, 0, 2);
  g.out.platz = [{ k: 'holz', x: p[0], z: p[2], a: f.r + Math.PI, e: [e[0], e[2]] }];
  g.out.top = f.y + oben;
  return g;
}
// ---------- Wäsche ----------
export function leine(it, ctx) {
  const { g, S, r, B, f, ty, wy } = start(it, ctx, 86, 1.4),
    so = Z.sorte(it, LEINE),
    H = 1.95,
    pf = (x, z, k) => {
      const e = B.auf(x, z),
        h = f.y + H - e.y;
      if (k) for (const q of [-1, 1]) balken(g, e, [q * 0.24, -0.1, 0], [-q * 0.05, h + 0.12, 0], 0.055, 0.055, ty());
      else { ast(g, e, [[0, -0.2, 0, 0.06], [0.02, h + 0.08, 0, 0.045]], 7, vary(r, S.wc, 0.1)); g.sphere(e.p(0.02, h + 0.12, 0), 0.06, 0.05, 0.06, S.pt, 0, 7, 5); }
      balken(g, e, [-0.24, h, 0], [0.24, h, 0], 0.05, 0.05, ty());
    };
  if (so === 'zwei') {
    const X = r.r(1.5, 2.0),
      m = r.i(2) + 1;
    for (const e of [-1, 1]) pf(e * X, 0, S.ri % 2);
    // zwei Leinen nebeneinander an den Querhölzern
    for (const z of m > 1 ? [-0.2, 0.2] : [0]) laundry(g, f.p(-X, H + 0.03, z), f.p(X, H + 0.03, z), r);
    balken(g, f, [0.1, -0.05, 0.25], [0, H - 0.1, m > 1 ? 0.2 : 0], 0.035, 0.035, wy());
  } else if (so === 'drei') {
    const p = [0, 1, 2].map((i) => [Math.sin(i * 2.094) * 1.55, Math.cos(i * 2.094) * 1.45]);
    p.forEach(([x, z]) => pf(x, z, 0));
    for (let i = 0; i < 3; i++) laundry(g, f.p(p[i][0], H, p[i][1]), f.p(p[(i + 1) % 3][0], H, p[(i + 1) % 3][1]), r);
  } else {
    // drehbares Kreuz mit gespannten Leinen
    ast(g, f, [[0, -0.2, 0, 0.075], [0, H + 0.3, 0, 0.05]], 8, S.wc);
    Z.stufen(g, f, 0.26, 1, B.tief, S.sc, r, { b: 0.12, h: 0.14 });
    const q = (i, k) => f.p(Math.sin(i * 1.571 + 0.785) * k, H, Math.cos(i * 1.571 + 0.785) * k);
    for (let i = 0; i < 4; i++) { balken(g, { p: (x, y, z) => [x, y, z] }, f.p(0, H, 0), q(i, 1.6), 0.06, 0.07, ty()); g.tube(f.p(0, H + 0.28, 0), q(i, 1.5), 0.012, Z.SEIL, 3); g.sphere(q(i, 1.62), 0.055, 0.055, 0.055, S.pt, 0, 7, 5); laundry(g, q(i, 1.52), q(i + 1, 1.52), r); }
    for (let i = 0; i < 4; i++) g.tube(q(i, 0.85), q(i + 1, 0.85), 0.01, Z.SEIL, 3);
  }
  // Körbe, Zuber, Klammern
  const k = B.auf(0.5, 0.75, 0.4);
  Z.korb(g, k, 0, 0, 0, 0.3, 0.28, r);
  for (let i = 0; i < 6; i++) { const a = r.r(-0.13, 0.13), b = r.r(-0.13, 0.13); ast(g, k, [[a - 0.12, 0.24, b, 0.04], [a, 0.32 + i * 0.015, b, 0.09, 0.05], [a + 0.12, 0.25, b + 0.04, 0.04]], 6, vary(r, r.is(0.6) ? Z.LEINEN : r.p(Z.TUCH), 0.05)); }
  if (r.is(0.6)) { const e = B.auf(-0.6, 0.7); dreh(g, e, [[0.3, -0.03], [0.36, 0.34], [0.32, 0.34], [0.31, 0.26]], 13, () => wy()); for (const v of [0.05, 0.24]) g.cyl(e, 0, v, 0, 0.32 + v * 0.13, 0.325 + v * 0.13, 0.035, 13, IRON, 0, false); g.cyl(e, 0, 0.25, 0, 0.31, 0.31, 0.01, 12, hex(0x9fc6c4)); for (let i = 0; i < 9; i++) g.sphere(e.p(r.r(-0.18, 0.18), 0.265, r.r(-0.18, 0.18)), 0.05, 0.03, 0.05, Z.GISCHT, 0, 6, 4); }
  const p = f.p(0.1, 0, 1.35),
    e = f.p(0.1, 0, 1.9);
  g.out.platz = [{ k: 'markt', x: p[0], z: p[2], a: f.r + Math.PI, e: [e[0], e[2]] }];
  g.out.top = f.y + H + 0.3;
  return g;
}
// ---------- Tauben ----------
export function tauben(it, ctx) {
  const { g, S, r, B, f, ty, wy } = start(it, ctx, 87, 0.5),
    so = Z.sorte(it, TAUBEN),
    h = r.r(2.2, 2.7), // Boden des Schlags
    kalk = r.p([hex(0xefe8d6), hex(0xe6d8ba), S.pt, S.wc]),
    fl = r.is(0.5) ? S.fa : S.tc,
    n = so === 'haus' ? 4 : so === 'turm' ? 8 : r.p([6, 8, 10]),
    R = so === 'haus' ? 0.62 : so === 'turm' ? 0.55 : 0.6,
    et = so === 'turm' ? 2 : 1,
    H = 0.72;
  // Pfahl mit Streben, unten Steine oder Beet
  if (S.ri % 2) ast(g, f, [[0, -0.3, 0, 0.13], [0, h * 0.5, 0, 0.11], [0, h, 0, 0.12]], 9, vary(r, S.wc, 0.08));
  else balken(g, f, [0, -0.3, 0], [0, h, 0], 0.2, 0.2, ty());
  for (let i = 0; i < 4; i++) balken(g, f.sub(0, 0, 0, i * 1.571), [0.06, h - 0.62, 0], [R * 0.8, h - 0.04, 0], 0.08, 0.08, ty()), balken(g, f.sub(0, 0, 0, i * 1.571), [0.5, -0.1, 0], [0.06, 0.55, 0], 0.09, 0.09, ty());
  for (let i = 0; i < 8; i++) { const a = i * 0.785, e = B.auf(Math.sin(a) * 0.55, Math.cos(a) * 0.55, a); i % 2 ? steinig(g, () => g.box(e, 0, -0.1, 0, 0.3, 0.26, 0.26, P.stoneC(r, S.sc, 0.9))) : busch(g, e.p(0, 0.14, 0), 0.22, r, { n: 13, b: 9 }); }
  let y = h;
  for (let q = 0; q < et; q++) {
    const Rq = R * (q ? 0.76 : 1),
      hw = Math.PI / n;
    // Bodenring mit Landebrett
    dreh(g, f, [[Rq * 0.6, y - 0.1], [Rq + 0.2, y - 0.02], [Rq + 0.2, y + 0.04], [0, y + 0.04]], n, (i) => (i === 1 ? fl : S.wc), { off: 0.5 });
    for (let i = 0; i < n; i++) {
      const F = f.sub(0, 0, 0, (i / n) * TAU),
        a = Rq * Math.cos(hw),
        w = Rq * Math.sin(hw),
        m = { at: (u, v, o) => F.p(u, y + 0.04 + v, a + o) },
        zw = w > 0.3 ? [-w * 0.45, w * 0.45] : [0];
      // Bretter oder Putz
      const k = Math.max(2, Math.round((2 * w) / 0.14));
      for (let j = 0; j < k; j++) holz(g, () => g.hx(m, lerp(-w, w, j / k) + 0.002, lerp(-w, w, (j + 1) / k) - 0.002, 0, H, -0.05, 0, vary(r, kalk, 0.05)));
      g.tube(F.p(-w, y + 0.04, a), F.p(-w, y + 0.04 + H, a), 0.035, fl, 5);
      for (const u of zw) for (const v of n < 5 ? [0.12, 0.42] : [0.26 + (i % 2) * 0.1]) {
        g.arc(m, u, v + 0.1, 0, 0.07, 0, Math.PI, 7, 0, 0.012, P.DARK);
        g.hx(m, u - 0.07, u + 0.07, v, v + 0.1, 0, 0.012, P.DARK);
        g.arc(m, u, v + 0.1, 0.07, 0.1, 0, Math.PI, 7, 0, 0.03, fl);
        g.hx(m, u - 0.12, u + 0.12, v - 0.035, v, 0, 0.13, vary(r, S.wc, 0.1));
        if (r.is(0.35)) Z.taube(g, F, u, y + 0.04 + v, a + 0.1, r.r(-0.6, 0.6), r);
      }
    }
    y += H + 0.04;
    if (q < et - 1) { haube(g, f, n, Rq + 0.24, y - 0.02, 0.3, r, S, { col: PAL.schindel[S.ri], form: 0, reihe: 3 }); y += 0.2; }
  }
  const Re = R * (et > 1 ? 0.76 : 1),
    dc = so === 'stroh' ? PAL.stroh[S.ri] : PAL[S.rk === 'stroh' ? 'schindel' : S.rk][S.ri],
    Hd = so === 'haus' ? 0.85 : r.r(0.75, 1.1);
  if (so === 'stroh') {
    P.coneRoof(g, f, y, Re + 0.32, 1.0, 'stroh', dc, r, { fl: 0.02 });
  } else haube(g, f, n, Re + 0.3, y - 0.02, Hd, r, S, { col: dc, form: so === 'haus' ? 0 : 1 + (S.ri % 2), reihe: 6, ri: mal(dc, 0.72) });
  if (so !== 'stroh') P.vane(g, f, 0, y + Hd + 0.2, 0, r);
  for (let i = 0; i < 3; i++) { const a = r() * TAU; Z.taube(g, f, Math.sin(a) * (R + 0.12), h + 0.04, Math.cos(a) * (R + 0.12), a + r.r(-1, 1), r); }
  // Leiter lehnt am Schlag
  if (r.is(0.6)) { const q = f.sub(0, 0, 0, r.p([0.9, -0.9])); for (const x of [-0.17, 0.17]) balken(g, q, [x, -0.1, R + 0.85], [x, h, R + 0.24], 0.045, 0.05, wy()); for (let i = 1; i < 9; i++) { const t = i / 9; g.tube(q.p(-0.17, t * h, lerp(R + 0.85, R + 0.24, t)), q.p(0.17, t * h, lerp(R + 0.85, R + 0.24, t)), 0.016, S.wc, 4); } }
  for (let i = 0; i < 4; i++) { const e = B.auf(r.r(-1, 1), 0.8 + r() * 0.5, r() * 6); Z.taube(g, e, 0, 0.0, 0, 0, r); }
  g.out.top = f.y + y + 1.4;
  return g;
}
// ---------- Laternen ----------
// Laternenkopf auf Höhe y: viereckig, sechseckig, rund oder als Haus
function kopf(g, f, x, y, z, s, r, c = IRON, k = r.i(4)) {
  const F = f.sub(x, y, z),
    n = [4, 6, 10, 4][k],
    R = 0.17 * s,
    q = k === 2 ? 1 : 0.76,
    gl = hex(0xffc868);
  dreh(g, F, [[R * 0.35, -0.05 * s], [R * 0.95, 0], [R * 0.95, 0.03 * s], [0, 0.03 * s]], n, c, { off: 0.5 });
  if (k === 2) dreh(g, F, [[R * 0.6, 0.03 * s], [R, 0.16 * s], [R * 0.85, 0.3 * s], [R * 0.5, 0.36 * s]], n, gl, { k: K.glow });
  else dreh(g, F, [[R * q, 0.03 * s], [R * (k === 1 ? 1.15 : q * 1.12), 0.36 * s]], n, gl, { k: K.glow, off: 0.5 });
  for (let i = 0; i < (k === 2 ? 5 : n); i++) {
    const a = ((i + 0.5) / (k === 2 ? 5 : n)) * TAU,
      p = (v, w) => F.p(Math.sin(a) * v, w * s, Math.cos(a) * v);
    if (k === 2) g.tube(p(R * 0.66, 0.03), p(R * 1.05, 0.16), 0.011 * s, c, 4), g.tube(p(R * 1.05, 0.16), p(R * 0.55, 0.36), 0.011 * s, c, 4);
    else g.tube(p(R * (q + 0.04), 0.02), p(R * (k === 1 ? 1.2 : q * 1.16), 0.37), 0.014 * s, c, 4);
  }
  const u = R * (k === 1 ? 1.45 : 1.3);
  dreh(g, F, k === 3 ? [[u, 0.35 * s], [u, 0.38 * s], [u * 0.55, 0.5 * s], [u * 0.4, 0.52 * s], [u * 0.45, 0.58 * s], [0, 0.7 * s]] : [[u, 0.35 * s], [u * 0.95, 0.38 * s], [u * 0.4, 0.5 * s], [u * 0.2, 0.52 * s], [u * 0.3, 0.57 * s], [0, 0.63 * s]], n, c, { off: 0.5 });
  const p = F.p(0, 0.2 * s, 0);
  g.out.lamps.push([p[0], p[2], 4.6, p[1]]);
}
export function lampe(it, ctx) {
  const { g, S, r, B, f, ty } = start(it, ctx, 88, 0.3),
    so = Z.sorte(it, LAMPE),
    c = r.p([IRON, IRON, hex(0x2f4a3a), hex(0x3a4250)]);
  let oben = 3;
  // Schnörkel aus Eisen in der Ebene des Rahmens e
  const bogen = (e, x, y, R, a0, a1, zu = 0.55, w = 0.014) => { const n = 9, q = (t) => ((a, k) => e.p(x + Math.cos(a) * k, y + Math.sin(a) * k, 0))(lerp(a0, a1, t), R * (1 - zu * t)); for (let i = 0; i < n; i++) g.tube(q(i / n), q((i + 1) / n), w, c, 4); };
  const beet = () => { for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3, e = B.auf(Math.sin(a) * 0.36, Math.cos(a) * 0.36); busch(g, e.p(0, 0.1, 0), 0.16, r, { n: 10, b: 8 }); } };
  if (so === 'pfosten') {
    const H = r.r(2.4, 2.9),
      k = r.i(3);
    if (k === 0) dreh(g, f, [[0.17, -0.2], [0.17, 0.12], [0.12, 0.2], [0.1, 0.55], [0.055, 0.68], [0.045, H - 0.5], [0.075, H - 0.42], [0.04, H - 0.34], [0.035, H]], 10, (i) => (i === 5 ? GOLD : c), { falt: 0.06, nf: 5 });
    else if (k === 1) { balken(g, f, [0, -0.3, 0], [0, H, 0], 0.15, 0.15, ty()); steinig(g, () => g.box(f, 0, B.tief - 0.2, 0, 0.36, 0.42 - B.tief, 0.36, P.stoneC(r, S.sc, 0.5))); for (const e of [-1, 1]) balken(g, f, [e * 0.3, H - 0.05, 0], [0, H - 0.4, 0], 0.05, 0.05, ty()); balken(g, f, [-0.32, H, 0], [0.32, H, 0], 0.08, 0.06, ty()); }
    else { steinig(g, () => { g.box(f, 0, B.tief - 0.2, 0, 0.42, 0.62 - B.tief, 0.42, P.stoneC(r, S.sc, 0.5)); g.box(f, 0, 0.42, 0, 0.5, 0.08, 0.5, P.stoneC(r, S.sc, 0.3)); }); dreh(g, f, [[0.09, 0.5], [0.05, 0.62], [0.035, 1.4], [0.06, 1.46], [0.032, 1.52], [0.03, H]], 9, (i) => (i === 2 ? GOLD : c)); }
    if (k !== 1) for (const e of [0, 1.571]) for (const s of [-1, 1]) bogen(f.sub(0, 0, 0, e + 0.785), s * 0.14, H - 0.08, 0.11, s > 0 ? Math.PI : 0, s > 0 ? Math.PI - 4.6 : 4.6);
    kopf(g, f, 0, H + 0.06, 0, 1.45, r, k === 1 ? IRON : c);
    if (r.is(0.45)) for (const e of [-1, 1]) { g.tube(f.p(0, H - 0.75, 0), f.p(e * 0.42, H - 0.72, 0), 0.014, c, 5); g.tube(f.p(e * 0.4, H - 0.72, 0), f.p(e * 0.4, H - 0.86, 0), 0.006, c, 3); dreh(g, f, [[0.08, H - 1.0], [0.15, H - 0.88], [0, H - 0.9]], 9, hex(0x8a5a34), { x: e * 0.4 }); busch(g, f.p(e * 0.4, H - 0.82, 0), 0.19, r, { n: 18, b: 14, s: 0.13 }); }
    if (r.is(0.5)) beet();
    oben = H + 1;
  } else if (so === 'doppel') {
    const H = r.r(2.7, 3.1),
      m = r.p([2, 2, 3, 4]);
    dreh(g, f, [[0.24, -0.2], [0.24, 0.1], [0.17, 0.16], [0.13, 0.5], [0.17, 0.56], [0.07, 0.66], [0.05, H - 0.8], [0.09, H - 0.72], [0.05, H - 0.64], [0.035, H + 0.12], [0.08, H + 0.2], [0, H + 0.42]], 10, (i) => (i === 4 || i === 7 || i > 9 ? GOLD : c), { falt: 0.05, nf: 5 });
    for (let i = 0; i < m; i++) {
      const e = f.sub(0, 0, 0, (i / m) * TAU);
      ast(g, e, [[0.03, H - 0.62, 0, 0.022], [0.24, H - 0.42, 0, 0.02], [0.42, H - 0.12, 0, 0.018], [0.56, H - 0.1, 0, 0.016], [0.58, H - 0.2, 0, 0.012]], 6, c);
      bogen(e, 0.24, H - 0.66, 0.16, 1.9, -2.8);
      kopf(g, e, 0.58, H - 1.0 + 0.12, 0, 1.15, r, c, S.ri % 4);
      g.tube(e.p(0.58, H - 0.2, 0), e.p(0.58, H - 0.16, 0), 0.02, GOLD, 5);
    }
    beet();
    oben = H + 0.5;
  } else if (so === 'stein') {
    // gemauerter Pfeiler mit Leuchthaus
    const w = r.r(0.24, 0.3),
      H = r.r(1.25, 1.6),
      n = Math.round(H / 0.2);
    for (let i = -1; i < n; i++) for (const e of [-1, 1]) steinig(g, () => { const y0 = i < 0 ? B.tief - 0.2 : i * 0.2, h = i < 0 ? 0.2 - B.tief - 0.2 + 0.19 : 0.192; i % 2 ? g.box(f, e * w * 0.5, y0, 0, w - 0.01, Math.max(0.05, h), 2 * w + r.r(-0.02, 0.02), P.stoneC(r, S.sc, 0.8)) : g.box(f, 0, y0, e * w * 0.5, 2 * w + r.r(-0.02, 0.02), Math.max(0.05, h), w - 0.01, P.stoneC(r, S.sc, 0.8)); });
    const y = n * 0.2;
    steinig(g, () => { g.box(f, 0, y, 0, 2 * w + 0.16, 0.09, 2 * w + 0.16, P.stoneC(r, S.sc, 0.3)); for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(f, x * (w - 0.04), y + 0.09, z * (w - 0.04), 0.09, 0.42, 0.09, P.stoneC(r, S.sc, 0.4)); g.box(f, 0, y + 0.51, 0, 2 * w + 0.12, 0.07, 2 * w + 0.12, P.stoneC(r, S.sc, 0.3)); });
    g.cyl(f, 0, y + 0.09, 0, 0.055, 0.05, 0.16, 8, hex(0xeee0b8));
    g.box(f, 0, y + 0.09, 0, 2 * w - 0.17, 0.42, 2 * w - 0.17, hex(0xffc868), K.glow);
    const pl = f.p(0, y + 0.32, 0);
    g.out.lamps.push([pl[0], pl[2], 4.4, pl[1]]);
    haube(g, f, 4, w * 1.5 + 0.12, y + 0.58, 0.44, r, S, { col: PAL[r.p(['ziegel', 'schiefer'])][S.ri], form: S.ri % 3, reihe: 4, kr: P.stoneC(r, S.sc, 0.3) });
    if (r.is(0.6)) rosen(g, (t) => f.p(Math.sin(t * 7) * (w + 0.09), 0.1 + t * H, Math.cos(t * 7) * (w + 0.09)), H * 2, r, [r.p(ROSE)], { d: 0.09, dicht: 17, s: 0.15, bl: S.ri % 2 ? 0.3 : 0 });
    oben = y + 1.3;
  } else if (so === 'stab') {
    // Hirtenstab mit hängender Laterne
    const H = r.r(2.2, 2.7),
      ho = r.is(0.5),
      cc = ho ? S.wc : c,
      p = [[0, -0.25, 0, 0.045], [0, H * 0.6, 0, 0.038], [0, H, 0, 0.032]];
    for (let i = 1; i < 8; i++) { const a = Math.PI - (i / 7) * 3.7; p.push([0.24 + Math.cos(a) * 0.24, H + Math.sin(a) * 0.27, 0, 0.032 - i * 0.0022]); }
    ast(g, f, p, 7, ho ? vary(r, cc, 0.08) : cc);
    if (!ho) bogen(f, 0.12, H - 0.18, 0.12, 2.8, -1.9);
    const k = 0.9 + r() * 0.35;
    g.tube(f.p(0.44, H - 0.08, 0), f.p(0.44, H - 0.24, 0), 0.008, IRON, 3);
    kopf(g, f, 0.44, H - 0.24 - 0.62 * k, 0, k, r);
    for (let i = 0; i < 5; i++) { const a = i * 1.257, e = B.auf(Math.sin(a) * 0.2, Math.cos(a) * 0.2, a); steinig(g, () => g.box(e, 0, -0.1, 0, 0.2, 0.2 + r() * 0.05, 0.18, P.stoneC(r, S.sc, 0.9))); }
    if (r.is(0.4)) { const e = B.auf(-0.42, 0.22); strauss(g, e, 0, 0, 0, 0.14, 0.26, r, 1.2); }
    if (r.is(0.4)) tuch(g, (u, v) => f.p(0.02 + u * 0.05, H - 0.25 - v * 0.5, 0.05 + u * 0.06), 2, 4, S.fa);
    oben = H + 0.4;
  } else if (so === 'korb') {
    // Feuerkorb auf Dreibein oder Stange
    const H = r.r(1.1, 1.7);
    for (let i = 0; i < 3; i++) { const a = i * 2.094, e = B.auf(Math.sin(a) * 0.42, Math.cos(a) * 0.42); g.tube([e.x, e.y - 0.05, e.z], f.p(-Math.sin(a) * 0.04, H, -Math.cos(a) * 0.04), 0.024, IRON, 5); }
    g.arc({ at: (u, v, o) => f.p(u, H * 0.5 + o, v) }, 0, 0, 0.19, 0.215, 0, TAU, 12, -0.012, 0.012, IRON);
    const m = 9;
    for (const [y, R] of [[0, 0.12], [0.16, 0.23], [0.34, 0.28]]) g.arc({ at: (u, v, o) => f.p(u, H + y + o, v) }, 0, 0, R - 0.014, R + 0.01, 0, TAU, 14, -0.013, 0.013, IRON);
    for (let i = 0; i < m; i++) { const a = (i / m) * TAU; ast(g, f, [[Math.sin(a) * 0.12, H, Math.cos(a) * 0.12, 0.012], [Math.sin(a) * 0.23, H + 0.16, Math.cos(a) * 0.23, 0.012], [Math.sin(a) * 0.28, H + 0.34, Math.cos(a) * 0.28, 0.012], [Math.sin(a) * 0.35, H + 0.47, Math.cos(a) * 0.35, 0.007]], 5, IRON); }
    for (let i = 0; i < 6; i++) g.tube(f.p(Math.sin(i * 1.9) * 0.17, H + 0.06, Math.cos(i * 1.9) * 0.17), f.p(-Math.sin(i * 1.9) * 0.08, H + 0.36, -Math.cos(i * 1.9) * 0.08), 0.034, hex(0x2f2018), 5);
    g.cyl(f, 0, H + 0.03, 0, 0.13, 0.19, 0.08, 9, hex(0xff7a1e), K.glow);
    for (let i = 0; i < 17; i++) g.leaf(f.p(r.r(-0.16, 0.16), H + 0.22 + r() * 0.36, r.r(-0.16, 0.16)), 0.25, [0, 1, 0], r.p([hex(0xffa028), hex(0xff6a12), hex(0xffd45a)]), K.fire);
    const p = f.p(0, H + 0.45, 0);
    g.out.lamps.push([p[0], p[2], 5.4, p[1]]);
    g.out.fire.push([...f.p(0, H + 0.3, 0), 0]);
    mini.logs(g, Z.gross(B.auf(0.72, -0.1, 0.5), 0.55), r);
    oben = H + 0.9;
  } else {
    // Bäumchen aus Eisen oder Ast mit vielen Lichtern
    const H = r.r(2.3, 2.8),
      kahl = r.is(0.5),
      cc = kahl ? hex(0x6e5a44) : c;
    ast(g, f, [[0, -0.2, 0, 0.09], [0.03, H * 0.4, 0, 0.065], [-0.03, H * 0.75, 0.02, 0.05], [0, H, 0, 0.025]], 8, cc);
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        y = lerp(H * 0.45, H * 0.92, i / (n - 1)),
        l = lerp(0.78, 0.36, i / (n - 1)),
        p = [Math.sin(a) * l, y + 0.32, Math.cos(a) * l];
      ast(g, f, [[0, y, 0, 0.032], [p[0] * 0.55, y + 0.24, p[2] * 0.55, 0.022], [...p, 0.012]], 5, cc);
      if (i % 2) haenger(g, f.p(p[0] * 0.95, p[1], p[2] * 0.95), 0.08, r, 2.9, S.ri % 2);
      else haenger(g, f.p(p[0] * 0.95, p[1], p[2] * 0.95), 0.14, r, 2.9, (S.ri + 1) % 2);
      if (kahl) g.puff(f.p(p[0] * 0.8, p[1] + 0.12, p[2] * 0.8), 0.24, 15, hex(0x6a9434), 0.17, 0.8);
    }
    if (kahl) g.puff(f.p(0, H + 0.12, 0), 0.32, 24, hex(0x6a9434), 0.18, 0.8);
    else g.sphere(f.p(0, H + 0.05, 0), 0.07, 0.07, 0.07, GOLD, 0, 8, 6);
    const y = Z.kuebel(g, f, 0, -0.06, 0, 0.33, 0.46, r, r.i(4), S);
    for (let i = 0; i < 5; i++) busch(g, f.p(Math.sin(i * 1.257) * 0.2, y + 0.06, Math.cos(i * 1.257) * 0.2), 0.16, r, { n: 10, b: 8 });
    oben = H + 0.6;
  }
  g.out.top = f.y + oben;
  return g;
}
