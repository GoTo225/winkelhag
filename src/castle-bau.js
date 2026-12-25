// Baupläne für Terrassen, Rampen, Burggräben und den Burghof. Mauern, Türme und Tore kommen aus fort-bau.js
import { G, Frame, K, M, rectSides, boxMap } from './geo.js';
import { hex, vary, mixc, rng, lerp, clamp, hyp, TAU } from './util.js';
import * as P from './parts.js';
import { mini } from './props.js';
import { balu } from './castle-schloss.js';
import { WL } from './shade.js';
const { PAL, IRON } = P;
const MOOS = hex(0x5d6b34),
  ROW = 0.46;
const als = (g, mk, f) => {
  const o = g.mk;
  g.mk = mk;
  f();
  g.mk = o;
};
// Farben wie die übrigen Mauern derselben Burg, siehe kit() in fort-bau.js
const farben = (it) => {
  const s = rng(it.sd, 3),
    sc = PAL.stone[it.sc ? it.sc - 1 : s.i(5)],
    r = rng(it.seed, 5),
    // geflickt: hier heller, da dunkler gemauert
    a = r.p([0, 0, 0.12, 0.22, -0.12]),
    c = a < 0 ? sc.map((v) => v * (1 + a)) : mixc(sc, PAL.plaster[3], a);
  return { r, sc: c, lt: mixc(sc, PAL.plaster[3], 0.28), moos: mixc(c, MOOS, 0.3), tc: PAL.timber[s.i(5)], pt: PAL.paint[s.i(7)] };
};
// Mauerwerk mit bemooster unterer Lage
const werk = (g, F, m, L, v0, v1, r, lo, moos = 2) => {
  if (v1 - v0 < 0.1 || L < 0.1) return;
  if (lo) {
    g.same = 1;
    P.plaster(g, m, L, v0, v1, [], F.sc, r, 9, 0.25, F.sc, 0, M.bruch);
    g.same = 0;
    return;
  }
  const n = Math.max(1, Math.round((v1 - v0) / ROW)),
    h = (v1 - v0) / n,
    k = Math.min(n, moos);
  const o = { row: h / 1.28, len: 0.72, t: 0.32 };
  if (k) P.stone(g, m, L, v0, v0 + k * h, [], F.moos, r, o);
  if (n > k) P.stone(g, m, L, v0 + k * h, v1, [], F.sc, r, o);
};
// ---------- Stützmauer unter einer Ebene ----------
// pts: Kante, y: Höhe der Ebene, gr: Boden davor in gleichen Abständen, tor: [Stelle, halbe Breite], terr: eigene Brüstung
export function festm(it, ctx) {
  const g = new G(it.seed),
    F = farben(it),
    { r, lt } = F,
    lo = ctx.lo,
    [A, B] = it.pts,
    L = hyp(B[0] - A[0], B[1] - A[1]),
    dx = (B[0] - A[0]) / L,
    dz = (B[1] - A[1]) / L,
    nx = -dz * it.si,
    nz = dx * it.si,
    y = it.y,
    bat = (v) => clamp(y - v, 0, 6) * 0.17,
    n = it.gr.length,
    auf = (a, b) => (it.tor || []).some(([u, w]) => b > u - w && a < u + w),
    // u entlang, v über Null, o nach außen ab der oberen Kante
    at = (u, v, o) => [A[0] + dx * u + nx * (it.th + o), v, A[1] + dz * u + nz * (it.th + o)];
  // Abschnitte gleicher Tiefe
  let i = 0;
  while (i < n) {
    const lev = (k) => Math.max(1, Math.ceil((y - it.gr[k] + 0.5) / ROW));
    let j = i,
      m = lev(i);
    while (j + 1 < n && Math.abs(lev(j + 1) - m) < 2) m = Math.max(m, lev(++j));
    const e = i === 0 ? 0.35 : 0,
      f = j === n - 1 ? 0.35 : 0,
      a = (i * L) / n - e,
      b = ((j + 1) * L) / n + f,
      v0 = y - m * ROW;
    werk(g, F, { at: (u, v, o) => at(a + u, v, o + bat(v)) }, b - a, v0, y, rng(it.seed, 2, i), lo, Math.min(3, Math.ceil(m * 0.4)));
    i = j + 1;
  }
  const hoch = y - Math.min(...it.gr);
  g.out.bau = { hw: it.th + 0.35, H: Math.max(0.5, y - Math.max(...it.gr)) };
  g.out.top = y;
  als(g, M.stone, () => {
    if (!lo && !it.terr) for (let u = 0; u < L; u += 0.7) g.hx({ at }, u + 0.005, Math.min(L, u + 0.695), y - 0.22, y - 0.02, -0.1, 0.13, vary(r, lt, 0.13));
    // Strebepfeiler
    if (!lo && it.str && hoch > 1.6)
      for (let k = 0, z = Math.max(1, Math.round(L / 4.6)); k < z; k++) {
        const u = ((k + 0.5) * L) / z,
          gy = it.gr[clamp(Math.floor((u / L) * n), 0, n - 1)];
        if (u < 1.8 || u > L - 1.8 || auf(u - 0.8, u + 0.8)) continue;
        P.pier(g, { at: (a, v, o) => at(a, gy + v, o + bat(gy + v)) }, u, 0.78, y - gy - 0.45, mixc(F.sc, lt, 0.4), r, 0.95, -0.7);
      }
    if (it.terr) {
      // Deckplatten und Brüstung
      const st = lo ? 2.2 : 0.78,
        z = Math.max(1, Math.round((L + 0.6) / st)),
        ho = it.bh ?? 0.75;
      for (let k = 0; k < z; k++) {
        const a = -0.3 + (k * (L + 0.6)) / z,
          b = a + (L + 0.6) / z;
        for (const [o0, o1] of lo ? [[-1.75, 0.12]] : [[-0.62, 0.12 + r() * 0.05], [-1.2, -0.63], [-1.8 - r() * 0.2, -1.21]]) g.hx({ at }, a + 0.008, b - 0.008, y - 0.18, y + 0.03 + r() * 0.03, o0, o1, vary(r, lt, 0.16));
        if (auf(a, b) || !ho || (it.balu && !lo)) continue;
        const h = y + ho + r() * 0.03;
        if (lo) g.hx({ at }, a, b, y, h, -0.4, 0, F.sc);
        else {
          g.hx({ at }, a + 0.006, b - 0.006, y, y + ho * 0.5, -0.4, 0.01 + r() * 0.03, P.stoneC(r, F.sc, 0.8));
          g.hx({ at }, a + 0.006, b - 0.006, y + ho * 0.5, h, -0.39, r() * 0.03, P.stoneC(r, F.sc, 0.8));
        }
        g.hx({ at }, a + 0.004, b - 0.004, h, h + 0.13, -0.47, 0.08, vary(r, lt, 0.12));
      }
      if (it.balu && !lo) {
        // Schloss: Baluster statt Brüstung
        let a = 0;
        const T = [...(it.tor || []).map(([u, w]) => [u - w - 0.2, u + w + 0.2]).sort((x, y) => x[0] - y[0]), [L, L]];
        for (const [u, w] of T) {
          const z = Math.max(1, Math.round((u - a) / 3.2));
          for (let k = 0; k < z && u - a > 0.7; k++) {
            const p = lerp(a, u, k / z),
              q = lerp(a, u, (k + 1) / z);
            balu(g, { at }, p + 0.27, q - 0.27, y, -0.19, lt, r, ho + 0.1);
            if (k) {
              g.hx({ at }, p - 0.24, p + 0.24, y - 0.1, y + ho + 0.16, -0.43, 0.05, vary(r, lt, 0.08));
              if (k % 2) g.sphere(at(p, y + ho + 0.32, -0.19), 0.2, 0.18, 0.2, vary(r, lt, 0.06), 0, 8, 6);
            }
          }
          a = w;
        }
      }
      if (ho && !lo) {
        // Pfosten an Ecken und Durchgängen
        for (const u of [0, L, ...(it.tor || []).flatMap(([u, w]) => [u - w - 0.2, u + w + 0.2])]) {
          if (u < -0.1 || u > L + 0.1) continue;
          g.hx({ at }, u - 0.27, u + 0.27, y - 0.1, y + ho + 0.22, -0.47, 0.09, vary(r, lt, 0.12));
          g.hx({ at }, u - 0.33, u + 0.33, y + ho + 0.22, y + ho + 0.36, -0.53, 0.15, vary(r, lt, 0.1));
          g.sphere(at(u, y + ho + 0.5, -0.19), 0.17, 0.17, 0.17, vary(r, lt, 0.1), 0, 7, 5);
        }
      }
    }
  });
  if (it.terr) {
    g.out.obst = [];
    for (let u = 0; u <= L; u += 0.5)
      if (!auf(u - 0.35, u + 0.35)) {
        const p = at(u, 0, -it.th * 0.6);
        g.out.obst.push([p[0], p[2], 0.55]);
      }
  }
  // Wasserspeier, Efeu
  if (!lo && hoch > 1.8) {
    const q = rng(it.seed, 9);
    for (let u = q.r(1.5, 3); u < L - 1.2; u += q.r(3.5, 6)) {
      if (auf(u - 0.5, u + 0.5) || (it.str && Math.abs((((u * Math.max(1, Math.round(L / 4.6))) / L) % 1) - 0.5) < 0.15)) continue;
      als(g, M.stone, () => g.hx({ at }, u - 0.13, u + 0.13, y - 0.62, y - 0.42, 0, 0.42, vary(q, lt, 0.1)));
    }
    if (q.is(0.4) && L > 4) {
      const u = q.r(0.5, L - 3.2),
        gy = it.gr[clamp(Math.floor(((u + 1.4) / L) * n), 0, n - 1)];
      if (!auf(u - 0.3, u + 3.1)) P.ivy(g, { at: (a, v, o) => at(u + a, gy + v, o + bat(gy + v)) }, 2.8, (y - gy) * 0.95, q, q.is(0.3));
    }
  }
  return g;
}
// ---------- Ufermauer am Graben ----------
// pts: Uferkante, si: Seite des Wassers, yw: Wasser oder null, gr: Boden daneben, un: Grund
export function festk(it, ctx) {
  const g = new G(it.seed),
    F = farben(it),
    { r, lt } = F,
    lo = ctx.lo,
    n = it.pts.length - 1;
  g.out.obst = [];
  g.out.bau = { hw: 0.6, H: 0.5 };
  for (let i = 0; i < n; i++) {
    const [A, B] = [it.pts[i], it.pts[i + 1]],
      L = hyp(B[0] - A[0], B[1] - A[1]);
    if (L < 0.05) continue;
    const dx = (B[0] - A[0]) / L,
      dz = (B[1] - A[1]) / L,
      nx = -dz * it.si,
      nz = dx * it.si,
      ya = Math.max(it.gr[i], WL + 0.2),
      yb = Math.max(it.gr[i + 1], WL + 0.2),
      // o: zum Wasser hin
      at = (u, v, o) => [A[0] + dx * u + nx * o, v, A[1] + dz * u + nz * o],
      top = Math.max(ya, yb) + 0.04,
      f = rng(it.seed, i);
    werk(g, F, { at }, L + 0.02, it.un - 0.3, top - 0.1, f, lo, 4);
    als(g, M.stone, () => {
      const z = lo ? 1 : Math.max(1, Math.round(L / 0.75));
      for (let k = 0; k < z; k++) {
        const a = (k * L) / z,
          b = ((k + 1) * L) / z,
          y = lerp(ya, yb, (k + 0.5) / z) + 0.1;
        g.hx({ at }, a + 0.006, b - 0.006, y - 0.2, y + r() * 0.03, -0.55, 0.1 + r() * 0.05, vary(r, lt, 0.17));
        g.hx({ at }, a + 0.006, b - 0.006, y - 0.2, y - 0.03 + r() * 0.03, -1.12 - r() * 0.12, -0.56, vary(r, lt, 0.2));
      }
    });
    for (let u = 0; u < L; u += 0.6) {
      const p = at(u, 0, -0.1);
      if (!ctx.paths.some((w) => w.pts.some((q) => hyp(q.x - p[0], q.z - p[2]) < w.w / 2 + 0.25))) g.out.obst.push([p[0], p[2], 0.55]);
    }
  }
  if (!lo && it.yw !== null) {
    // Schilf und Seerosen am Rand
    const q = rng(it.seed, 8);
    for (let k = 0; k < 3; k++)
      if (q.is(0.6)) {
        const i = q.i(n),
          [A, B] = [it.pts[i], it.pts[i + 1]],
          L = hyp(B[0] - A[0], B[1] - A[1]) || 1,
          nx = (-(B[1] - A[1]) / L) * it.si,
          nz = ((B[0] - A[0]) / L) * it.si;
        for (let j = 0; j < 5; j++) {
          const o = q.r(0.5, 1.4),
            t = q(),
            x = lerp(A[0], B[0], t) + nx * o + q.r(-0.5, 0.5),
            z = lerp(A[1], B[1], t) + nz * o + q.r(-0.5, 0.5);
          g.cyl(new Frame(x, it.yw + 0.02, z), 0, 0, 0, q.r(0.16, 0.3), 0.14, 0.015, 7, vary(q, hex(0x4f7a35), 0.2));
        }
        if (q.is(0.5)) {
          const x = lerp(A[0], B[0], 0.5) + nx * 0.45,
            z = lerp(A[1], B[1], 0.5) + nz * 0.45;
          for (let j = 0; j < 9; j++) {
            const a = x + q.r(-0.45, 0.45),
              b = z + q.r(-0.3, 0.3);
            g.tube([a, it.yw - 0.5, b], [a + q.r(-0.12, 0.12), it.yw + q.r(0.5, 1.1), b + q.r(-0.12, 0.12)], 0.022, vary(q, hex(0x6f8a3c), 0.2), 4);
          }
        }
      }
  }
  return g;
}
// ---------- Weg über Kanten: Rampe, Treppe, Steg ----------
export function wegbau(g, m, p, a, b, art, it, ctx) {
  const r = rng(it.seed, 41, a),
    W = it.w,
    hw = W / 2 + 0.2,
    s = rng(it.sd ?? it.seed, 3),
    sc = PAL.stone[it.sc ? it.sc - 1 : s.i(5)],
    lt = mixc(sc, PAL.plaster[3], 0.28),
    tc = PAL.timber[s.i(5)],
    s0 = p[a].s,
    s1 = p[b].s,
    h = (u, o) => {
      const q = m.at(u, 0, o);
      return ctx.h(q[0], q[2]) - q[1];
    };
  if (art === 'zug') {
    const q = p.br.find((q) => q[0] === a).angel;
    if (q && !q.tor) galgen(g, m, q.ende ? s1 + 0.15 : s0 - 0.15, q.ende ? 1 : -1, hw, tc, h, r);
    return;
  }
  if (art === 'steg') {
    const n = Math.max(1, Math.round((s1 - s0) / 2.7));
    for (let k = 0; k <= n; k++) {
      const u = lerp(s0 + 0.35, s1 - 0.35, k / n),
        d = Math.min(h(u, 0), h(u, hw), h(u, -hw)) - 0.5;
      if (d > -0.55) continue;
      als(g, M.stone, () => {
        for (let v = d; v < -0.36; v += 0.42) for (let o = -hw - 0.05; o < hw; o += (2 * hw + 0.1) / 3) g.hx(m, u - 0.36, u + 0.36, v + 0.005, Math.min(-0.35, v + 0.415), o + 0.004, o + (2 * hw + 0.1) / 3 - 0.004, P.stoneC(r, sc, 0.8));
        g.hx(m, u - 0.46, u + 0.46, -0.36, -0.24, -hw - 0.14, hw + 0.14, vary(r, lt, 0.1));
        // Eisbrecher
        for (const e of [-1, 1]) g.hq(m, u - 0.3, u + 0.3, u - 0.3, u + 0.3, d, Math.min(-0.5, d + 2.2), e * hw, e * (hw + 0.4), vary(r, sc, 0.14), 0, e * (hw + 0.1));
      });
    }
    als(g, M.wood, () => {
      for (const o of [-hw + 0.15, 0, hw - 0.15]) for (let u = s0; u < s1 - 0.05; u += 1.4) g.hx(m, u, Math.min(s1, u + 1.4), -0.26, -0.08, o - 0.09, o + 0.09, vary(r, tc, 0.12));
      for (let u = s0; u < s1 - 0.03; u += 0.25) g.hx(m, u + 0.01, Math.min(s1, u + 0.24), -0.09, 0.02 + r() * 0.025, -hw - 0.06, hw + 0.06, vary(r, PAL.wood[r.i(4)], 0.16));
      const z = Math.max(1, Math.round((s1 - s0) / 1.5));
      for (const e of [-1, 1]) {
        for (let k = 0; k <= z; k++) {
          const u = lerp(s0 + 0.08, s1 - 0.08, k / z);
          g.hx(m, u - 0.065, u + 0.065, -0.3, 1, e * hw - 0.065, e * hw + 0.065, vary(r, tc, 0.12));
        }
        for (const v of [0.48, 0.92]) for (let k = 0; k < z; k++) g.hx(m, lerp(s0 + 0.08, s1 - 0.08, k / z), lerp(s0 + 0.08, s1 - 0.08, (k + 1) / z), v, v + 0.085, e * hw - 0.035, e * hw + 0.035, vary(r, tc, 0.12));
      }
    });
    return;
  }
  // Rampe oder Treppe, gemauert
  const st = 0.56,
    tief = [];
  als(g, M.stone, () => {
    let j = 0;
    for (let u = s0; u < s1 - 0.02; u += st, j++) {
      const e = Math.min(s1, u + st),
        c = (u + e) / 2;
      for (const k of [-1, 1]) {
        const d = h(c, k * hw),
          d2 = Math.min(d, h(c, k * (hw + 0.4)));
        tief.push([u, e, k, -d2]);
        if (d2 > -0.05) continue;
        // Wangen
        for (let v = d2 - 0.45, i = 0; v < -0.02; v += 0.4, i++) {
          const f = i % 2 ? 0.14 : -0.14;
          g.brick(m, Math.max(s0, u + f) + 0.007, Math.min(s1, e + f) - 0.007, v + 0.006, Math.min(-0.02, v + 0.4) - 0.006, k * (hw - 0.3), k * (hw + 0.03 + r() * 0.05), vary(r, i < 1 ? mixc(sc, MOOS, 0.25) : sc, 0.2));
        }
      }
      if (art === 'stufen') continue;
      for (let o = -hw + 0.02; o < hw - 0.1; o += (2 * hw) / 5) g.hx(m, u + 0.012, e - 0.012, -0.22, 0.02 + r() * 0.03, o + 0.012, o + (2 * hw) / 5 - 0.012, vary(r, lt, 0.22));
    }
    if (art === 'stufen')
      for (let i = a; i < b; i++) {
        const q = p[i],
          t = p[i + 1],
          n = 2,
          up = t.y > q.y;
        for (let k = 0; k < n; k++) {
          const u0 = lerp(q.s, t.s, k / n),
            u1 = lerp(q.s, t.s, (k + 1) / n),
            y = lerp(q.y, t.y, (up ? k + 1 : k) / n),
            f = { at: (u, v, o) => { const z = m.at(u, 0, o); return [z[0], y + v, z[2]]; } };
          for (let o = -hw + 0.02, w = (2 * hw - 0.04) / 2; o < hw - 0.1; o += w) g.hx(f, u0 + 0.004, u1 + (up ? 0.03 : -0.004), -0.42, 0.02 + r() * 0.015, o + 0.006, o + w - 0.006, vary(r, lt, 0.16));
        }
      }
    // Brüstung, wo es daneben tief hinuntergeht
    for (const [u, e, k, d] of tief) {
      if (d < 0.75) continue;
      g.hx(m, u + 0.005, e - 0.005, -0.02, 0.5, k * hw - 0.16, k * hw + 0.16, P.stoneC(r, sc, 0.8));
      g.hx(m, u + 0.003, e - 0.003, 0.5, 0.64, k * hw - 0.21, k * hw + 0.21, vary(r, lt, 0.12));
    }
  });
  // Laterne am Fuß
  for (const k of [-1, 1]) {
    const l = tief.filter((t) => t[2] === k && t[3] > 0.75);
    if (l.length < 4) continue;
    for (const q of [l[0], l.at(-1)]) {
      const u = (q[0] + q[1]) / 2;
      als(g, M.stone, () => {
        g.hx(m, u - 0.24, u + 0.24, -0.05, 0.86, k * hw - 0.24, k * hw + 0.24, vary(r, sc, 0.1));
        g.hx(m, u - 0.3, u + 0.3, 0.86, 0.98, k * hw - 0.3, k * hw + 0.3, vary(r, lt, 0.1));
      });
      if (q === l[0] && k > 0) {
        const t = m.at(u, 0.98, k * hw);
        g.box(new Frame(...t), 0, 0, 0, 0.2, 0.28, 0.2, hex(0xffc868), K.glow);
        g.cyl(new Frame(...t), 0, 0.28, 0, 0.2, 0.02, 0.16, 4, IRON, 0, false);
        g.out.lamps.push([t[0], t[2], 4, t[1]]);
      }
    }
  }
}
// Torgalgen einer freien Zugbrücke. e: Richtung landeinwärts
function galgen(g, m, u, e, hw, tc, h, r) {
  const c = () => vary(r, tc, 0.12),
    H = 3.5;
  als(g, M.wood, () => {
    for (const k of [-1, 1]) {
      const o = k * (hw + 0.28);
      g.hx(m, u - 0.17, u + 0.17, Math.min(-0.5, h(u, o) - 0.5), H, o - 0.17, o + 0.17, c());
      g.beam({ at: (x, v, q) => m.at(u + e * x, v, o + q) }, 1.5, -0.2, 0.05, 2.5, 0.18, -0.08, 0.08, c());
      g.beam({ at: (x, v, q) => m.at(u, v, k * x + q) }, hw + 0.2, H - 0.95, hw - 0.6, H - 0.1, 0.16, -0.07, 0.07, c());
    }
    g.hx(m, u - 0.18, u + 0.18, H - 0.12, H + 0.2, -hw - 0.65, hw + 0.65, c());
    // Schindeldächlein
    const n = Math.round((2 * hw + 1.7) / 0.32),
      w = (2 * hw + 1.7) / n;
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < n; k++) {
          const o = -hw - 0.85 + k * w,
            x0 = 0.75 - i * 0.25,
            y0 = H + 0.16 + i * 0.2,
            q = (x, y, z) => m.at(u + s * x, y, z);
          g.hex8([q(x0, y0, o), q(x0, y0, o + w - 0.02), q(x0 - 0.3, y0 + 0.24, o + w - 0.02), q(x0 - 0.3, y0 + 0.24, o), q(x0 + 0.02, y0 + 0.06, o), q(x0 + 0.02, y0 + 0.06, o + w - 0.02), q(x0 - 0.28, y0 + 0.29, o + w - 0.02), q(x0 - 0.28, y0 + 0.29, o)], vary(r, PAL.schindel[(k + i) % 3], 0.2));
        }
  });
}
// ---------- Leichte Fassung der Hofgebäude beim Ziehen ----------
export function festh(it, ctx) {
  const g = new G(it.seed),
    r = rng(it.seed, 2),
    f = new Frame(it.x, it.gm, it.z, it.rot),
    w = it.w / 2,
    d = it.d / 2,
    c = it.pl ? PAL.plaster[it.seed % 8] : PAL.stone[rng(it.sd, 3).i(5)],
    rc = PAL.ziegel[it.seed % 5],
    m = boxMap(f);
  for (const s of rectSides(f, w, d, 0)) {
    g.same = 1;
    P.plaster(g, s, s.L, -0.4, it.H, [], c, r, 9, 0.25, c, 0, it.pl ? M.putz : M.bruch);
    g.same = 0;
  }
  g.qk = M.tile;
  const H = it.H,
    h = d * 1.25;
  for (const s of [-1, 1]) g.quad(m.at(-w - 0.3, H - 0.3, s * (d + 0.3)), m.at(w + 0.3, H - 0.3, s * (d + 0.3)), m.at(w + 0.3 - (it.pl ? 0 : d), H + h, 0), m.at(-w - 0.3 + (it.pl ? 0 : d), H + h, 0), vary(r, rc, 0.08));
  g.qk = 0;
  for (const s of [-1, 1]) {
    const x = s * (w + (it.pl ? 0 : 0.3));
    g.quad(m.at(x, H - 0.3, -d - 0.3), m.at(x, H - 0.3, d + 0.3), m.at(s * (w - (it.pl ? 0 : d - 0.3)), H + h, 0.01), m.at(s * (w - (it.pl ? 0 : d - 0.3)), H + h, -0.01), it.pl ? c : rc);
  }
  return g;
}
// ---------- Kleinkram im Hof ----------
export function festd(it, ctx) {
  const g = new G(it.seed),
    r = rng(it.seed, 4),
    f = new Frame(it.x, it.gm, it.z, it.rot || 0),
    tc = PAL.timber[r.i(5)];
  g.out.obst = [[it.x, it.z, 0.9]];
  if (it.k === 'korb') {
    // Feuerkorb
    for (let i = 0; i < 3; i++) g.tube(f.p(Math.sin(i * 2.1) * 0.35, 0, Math.cos(i * 2.1) * 0.35), f.p(Math.sin(i * 2.1) * 0.12, 0.85, Math.cos(i * 2.1) * 0.12), 0.03, IRON, 4);
    g.cyl(f, 0, 0.75, 0, 0.18, 0.3, 0.28, 8, IRON);
    g.sphere(f.p(0, 1.05, 0), 0.22, 0.24, 0.22, hex(0xffa030), K.glow, 7, 5);
    g.out.lamps.push([it.x, it.z, 6, it.gm + 1]);
    g.out.obst[0][2] = 0.5;
  } else if (it.k === 'waffen') {
    // Ständer mit Spießen und Schilden
    als(g, M.wood, () => {
      for (const s of [-1, 1]) {
        g.box(f, s * 0.95, 0, 0, 0.12, 1.25, 0.12, tc);
        g.box(f, s * 0.95, 0, 0, 0.14, 0.1, 0.8, tc);
      }
      g.box(f, 0, 1.1, 0, 2.1, 0.09, 0.1, tc);
      g.box(f, 0, 0.35, 0, 2.1, 0.09, 0.1, tc);
      for (let i = 0; i < 6; i++) g.tube(f.p(-0.8 + i * 0.32, 0.02, 0.22), f.p(-0.8 + i * 0.32 + r.r(-0.05, 0.05), 2.1, -0.08), 0.022, PAL.wood[i % 3], 5);
    });
    for (let i = 0; i < 6; i++) g.hq(boxMap(f.sub(-0.8 + i * 0.32, 2.05, -0.08)), -0.045, 0.045, -0.004, 0.004, 0, 0.3, -0.01, 0.01, hex(0x9aa0a6));
    for (const s of [-0.5, 0.45]) {
      const q = r.p(PAL.paint);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU,
          b = ((i + 1) / 8) * TAU,
          t = (e, k) => f.p(s + Math.cos(e) * k, 0.72 + Math.sin(e) * k, 0.3);
        g.quad(f.p(s, 0.72, 0.36), t(a, 0.36), t((a + b) / 2, 0.36), t(b, 0.36), i % 2 ? q : hex(0xf1e6c8));
      }
    }
  } else if (it.k === 'puppe') {
    // Übungspuppen
    for (const s of [-0.9, 0.9]) {
      als(g, M.wood, () => {
        g.box(f, s, 0, 0, 0.12, 1.75, 0.12, tc);
        g.box(f, s, 1.2, 0, 1.1, 0.1, 0.1, tc);
      });
      g.sphere(f.p(s, 1.12, 0), 0.27, 0.42, 0.2, hex(0xc9a55c), 0, 8, 6);
      g.sphere(f.p(s, 1.72, 0), 0.17, 0.19, 0.17, hex(0xd2b06a), 0, 8, 6);
    }
    g.out.obst[0][2] = 1.4;
  } else {
    [['barrel', 'barrel', 'crate', 'sack'], ['hay', 'hay', 'wheel'], ['logs', 'crate'], ['crate', 'crate', 'sack', 'sack']][it.seed % 4].forEach((k, i) => mini[k](g, f.sub((i - 1.3) * 0.8, 0, r.r(-0.35, 0.35), r.r(-0.5, 0.5)), r));
    g.out.obst[0][2] = 1.2;
  }
  return g;
}
