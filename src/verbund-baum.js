// Verbindungen hoch oben: Hängebrücken, Stege, Rutschen, Seilbahnen und Kletternetze zwischen Baumhäusern, dazu der Ausguck in
// einem großen Baum nebenan. Viele Baumhäuser werden so ein Baumdorf.
import { G } from './geo.js';
import { baumLage } from './waldhaus.js';
import * as B from './kapelle-teile.js';
import { bar } from './harbor-parts.js';
import { bunting, cloth, flag } from './build2.js';
import { segD } from './fort-plan.js';
const { P, PAL, IRON, SEIL, M, K, Frame, rng, lerp, clamp, hyp, TAU, vary, hex } = B;
export const wohl = (it) => B.aussehen(it, (...a) => rng(it.seed, 33, ...a), ['stroh', 'schindel', 'schindel', 'ziegel']);
export const holz = (g, f) => {
  const k = g.mk;
  g.mk = M.wood;
  f();
  g.mk = k;
};
const EFEU = [hex(0x4d7a36), hex(0x6a8f42), hex(0x89a552)];
// Strecke von p nach q in Weltmaß: at(t, hoch, quer), Durchhang dh (negativ: Wölbung nach oben)
export function strecke(p, q, hang = 0) {
  const L = hyp(q[0] - p[0], q[2] - p[2]) || 1,
    tx = (q[0] - p[0]) / L,
    tz = (q[2] - p[2]) / L;
  return { L, tx, tz, r: Math.atan2(tx, tz), at: (t, y = 0, o = 0) => [lerp(p[0], q[0], t) + tz * o, lerp(p[1], q[1], t) - hang * 4 * t * (1 - t) + y, lerp(p[2], q[2], t) - tx * o] };
}
// Pfosten in Weltmaß, rund und etwas krumm
export const stab = (g, a, b, w, c, n = 6) => g.tube(a, b, w, c, n);
const knauf = (g, p, c) => g.sphere([p[0], p[1] + 0.03, p[2]], 0.075, 0.07, 0.075, c, 0, 6, 4);
// Laub, das am Seil rankt
function ranke(g, at, n, r, s = 0.16) {
  for (let i = 0; i < n; i++) {
    const p = at(r());
    g.leaf([p[0] + r.r(-0.05, 0.05), p[1] + r.r(-0.1, 0.05), p[2] + r.r(-0.05, 0.05)], s * r.r(0.7, 1.3), [r.r(-0.6, 0.6), 0.7, r.r(-0.6, 0.6)], vary(r, r.p(EFEU), 0.2));
    if (r.is(0.12)) g.leaf([p[0], p[1] + 0.05, p[2]], 0.11, [0, 1, 0.2], r.p(P.FLOWERS), K.cloth);
  }
}
export const lampe = (g, p, l, r, R, s = 0.9) => B.haenger(g, p, l, r, R, s);
// ---------- Hängebrücke ----------
export function haenge(g, p, q, w, st, r, { licht = 1, rank = 0.5, hang = null } = {}) {
  const L0 = hyp(q[0] - p[0], q[2] - p[2]),
    s = strecke(p, q, hang ?? clamp(L0 * 0.055, 0.12, 0.75)),
    { L, at } = s,
    n = Math.max(3, Math.round(L / 0.23)),
    b = w / 2,
    lose = L > 4 && r.is(0.5) ? 2 + r.i(n - 4) : -1;
  // Bohlen auf zwei Tauen
  holz(g, () => {
    for (let i = 0; i < n; i++) {
      const t0 = (i + 0.07) / n,
        t1 = (i + 0.9) / n,
        e = b + r.r(-0.03, 0.06),
        k = i === lose ? 0.13 : 0,
        Q = (y) => [at(t0, y - k, -e), at(t1, y - k, -e), at(t1, y + k, e), at(t0, y + k, e)];
      g.hex8([...Q(-0.055), ...Q(0)], vary(r, r.is(0.12) ? st.tc : st.wc, 0.2));
    }
  });
  const m = Math.max(4, Math.round(L / 0.62));
  for (const o of [-1, 1]) {
    for (let i = 0; i < m; i++) {
      const a = i / m,
        c = (i + 1) / m,
        d = (i + 0.5) / m;
      g.tube(at(a, -0.07, o * b * 0.86), at(c, -0.07, o * b * 0.86), 0.032, SEIL, 4);
      g.tube(at(a, 0.9, o * (b + 0.07)), at(c, 0.9, o * (b + 0.07)), 0.03, SEIL, 5);
      g.tube(at(a, 0.48, o * (b + 0.05)), at(c, 0.48, o * (b + 0.05)), 0.015, SEIL, 3);
      g.tube(at(a, -0.04, o * b), at(d, 0.9, o * (b + 0.07)), 0.013, SEIL, 3);
      g.tube(at(d, 0.9, o * (b + 0.07)), at(c, -0.04, o * b), 0.013, SEIL, 3);
    }
    if (rank && r.is(rank)) ranke(g, (t) => at(t * t, 0.9 - (t > 0.5 ? r() * 0.3 : 0), o * (b + 0.07)), Math.round(L * 7), r);
    // Pfosten an beiden Enden
    for (const t of [0, 1]) {
      const f = at(t, -0.2, o * (b + 0.08)),
        k = at(t, 1.16, o * (b + 0.1));
      stab(g, f, k, 0.075, vary(r, st.tc, 0.12));
      knauf(g, k, st.wc);
      for (let j = 0; j < 3; j++) g.tube(at(t, 0.85 + j * 0.035, o * (b + 0.0)), at(t, 0.85 + j * 0.035, o * (b + 0.18)), 0.085, SEIL, 6);
    }
  }
  // Laternen unter dem Handlauf und an den Pfosten
  if (licht) {
    const k = Math.max(1, Math.round(L / 2.6));
    for (let i = 0; i < k; i++) lampe(g, at((i + 0.5) / k, 0.9, (i % 2 ? 1 : -1) * (b + 0.12)), 0.03, r, i % 2 ? 0 : 3, 0.8);
  }
  return s;
}
// ---------- Fester Steg, auf Wunsch mit Dach ----------
export function steg(g, p, q, w, st, r, h, { dach = 0, stuetz = 1, licht = 1, stufen = 0 } = {}) {
  const s = strecke(p, q, stufen ? 0 : -0.1),
    { L, at } = s,
    b = w / 2,
    n = stufen ? Math.max(2, Math.round(Math.abs(q[1] - p[1]) / 0.2)) : Math.max(3, Math.round(L / 0.25)),
    y = (t) => at(t)[1];
  holz(g, () => {
    for (let i = 0; i < n; i++) {
      const t0 = (i + 0.04) / n,
        t1 = (i + (stufen ? 1.05 : 0.95)) / n,
        e = b + r.r(-0.02, 0.05),
        ym = y((i + 0.5) / n),
        Q = (d) => [at(t0, 0, -e), at(t1, 0, -e), at(t1, 0, e), at(t0, 0, e)].map((u) => (stufen ? [u[0], ym + d, u[2]] : [u[0], u[1] + d, u[2]]));
      g.hex8([...Q(-0.065), ...Q(0)], vary(r, st.wc, 0.17));
    }
    const m = Math.max(2, Math.round(L / 1.1));
    for (const o of [-1, 1])
      for (let i = 0; i < m; i++) bar(g, at(i / m, -0.17, o * (b - 0.14)), at((i + 1) / m + 0.004, -0.17, o * (b - 0.14)), 0.13, 0.2, vary(r, st.tc, 0.1));
  });
  // Geländer aus Ästen, gekreuzt
  const N = Math.max(2, Math.round(L / 1.25)),
    ho = dach ? 2.15 : 0.98;
  for (const o of [-1, 1])
    for (let i = 0; i <= N; i++) {
      const t = i / N,
        u = (i + 1) / N,
        c = vary(r, st.tc, 0.13);
      stab(g, at(t, -0.2, o * b), at(t, ho + (dach ? 0 : r.r(-0.03, 0.08)), o * (b + 0.02)), dach ? 0.07 : 0.05, c, 5);
      if (i === N) continue;
      g.tube(at(t, 0.93, o * b), at(u, 0.93, o * b), 0.04, vary(r, st.tc, 0.12), 5);
      g.tube(at(t, 0.1, o * b), at(u, 0.88, o * b), 0.024, vary(r, st.wc, 0.15), 4);
      g.tube(at(t, 0.88, o * b), at(u, 0.1, o * b), 0.024, vary(r, st.wc, 0.15), 4);
      if (dach) {
        g.tube(at(t, 2.12, o * (b + 0.02)), at(u, 2.12, o * (b + 0.02)), 0.055, c, 5);
        for (const [x, z] of [[t, lerp(t, u, 0.32)], [u, lerp(t, u, 0.68)]]) g.tube(at(x, 1.65, o * (b + 0.02)), at(z, 2.1, o * (b + 0.02)), 0.032, c, 4);
      }
    }
  // Stützen in Gabelform bis in den Boden
  if (stuetz) {
    const k = Math.floor(L / 3.4);
    for (let i = 1; i <= k; i++) {
      const t = i / (k + 1),
        c = at(t),
        yb = h(c[0], c[2]),
        yg = Math.max(yb + 0.3, c[1] - Math.min(1.5, (c[1] - yb) * 0.55)),
        col = vary(r, st.tc, 0.12);
      if (c[1] - yb < 0.5) continue;
      stab(g, [c[0] + r.r(-0.12, 0.12), yb - 0.4, c[2] + r.r(-0.12, 0.12)], [c[0], yg, c[2]], 0.13, col, 7);
      for (const [a, o] of [[-0.7, -1], [0.7, -1], [-0.7, 1], [0.7, 1]]) g.tube([c[0], yg - 0.06, c[2]], at(clamp(t + a / L), -0.24, o * (b - 0.14)), 0.075, vary(r, col, 0.1), 5);
    }
  }
  if (dach) {
    const e = new Frame(...at(0.5), Math.atan2(s.tx, s.tz) - Math.PI / 2),
      sl = (q[1] - p[1]) / L,
      f = Math.abs(sl) > 0.01 ? B.biege(e, (x, Y, z) => [x, Y + sl * x, z]) : e;
    P.gableRoof(g, f, { L: L + 0.1, D: b + 0.1, y: 2.14, p: r.r(0.95, 1.2), ov: 0.24, ox: 0.2, kind: st.rk, col: st.rc, gable: 3, mat: 'holz', pc: st.wc, tc: st.tc, seed: r.i(1e6), winr: 0, sag: 0.05 });
    for (const t of L > 4 ? [0.25, 0.75] : [0.5]) lampe(g, at(t, 2.12, 0), 0.12, r, 3.2);
  } else if (licht) {
    for (const [t, o] of L > 3.5 ? [[0.22, 1], [0.78, -1]] : [[0.5, 1]]) {
      const a = at(t, 0.9, o * (b + 0.02)),
        c = at(t, 1.75, o * (b + 0.02)),
        d = at(t, 1.72, o * (b - 0.32));
      g.tube(a, c, 0.04, st.tc, 5);
      g.tube(c, d, 0.032, st.tc, 4);
      lampe(g, d, 0.06, r, 3.2);
    }
  }
  return s;
}
// ---------- Runde Plattform um einen Stamm ----------
export function kranz(g, x, y, z, ri, ra, offen, st, r, { stamm = 1, h = null } = {}) {
  const f = new Frame(x, y, z),
    n = Math.round(ra * 13),
    e = (a, k, v) => f.p(Math.sin(a) * k, v, Math.cos(a) * k);
  holz(g, () => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.012,
        b = ((i + 1) / n) * TAU - 0.012,
        R = ra + r.r(-0.03, 0.06);
      g.hex8([e(a, ri, -0.07), e(b, ri, -0.07), e(b, R, -0.07), e(a, R, -0.07), e(a, ri, 0), e(b, ri, 0), e(b, R, 0), e(a, R, 0)], vary(r, st.wc, 0.17));
    }
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3;
    if (stamm) g.tube(e(a, ri * 0.8, -0.95), e(a, ra - 0.12, -0.1), 0.06, vary(r, st.tc, 0.12), 5);
    g.tube(e(a - 0.52, ra - 0.1, -0.12), e(a + 0.53, ra - 0.1, -0.12), 0.06, st.tc, 5);
  }
  const N = Math.max(7, Math.round((TAU * ra) / 0.6)),
    zu = (a) => offen.some(([b, w]) => Math.abs(((((a - b) % TAU) + TAU * 1.5) % TAU) - Math.PI) < w);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU,
      b = ((i + 1) / N) * TAU,
      k = ra - 0.06;
    if (!zu(a)) g.tube(e(a, k, -0.1), e(a, k, 0.96), 0.04, vary(r, st.tc, 0.14), 5);
    if (zu(a) || zu(b) || zu((a + b) / 2)) continue;
    g.tube(e(a, k, 0.93), e(b, k, 0.93), 0.034, vary(r, st.tc, 0.1), 5);
    g.tube(e(a, k, 0.1), e(b, k, 0.88), 0.017, SEIL, 3);
    g.tube(e(a, k, 0.88), e(b, k, 0.1), 0.017, SEIL, 3);
  }
}
// ---------- Rutsche von der höheren zur tieferen Plattform ----------
export function rutsche(g, p, q, st, r, h) {
  if (p[1] < q[1]) [p, q] = [q, p];
  const s = strecke(p, q),
    N = Math.max(8, Math.round(s.L / 0.35)),
    dy = p[1] - q[1],
    yk = (t) => p[1] + 0.12 - (dy - 0.02) * (t * t * (3 - 2 * t)) - Math.sin(t * Math.PI) * 0.12,
    R = 0.46,
    m = 7,
    e = (i, j, o = 0) => {
      const t = i / N,
        a = lerp(-1.25, 1.25, j / m),
        c = s.at(t, 0, Math.sin(a) * (R + o));
      return [c[0], yk(t) + (1 - Math.cos(a)) * (R + o) - o, c[2]];
    };
  const c0 = vary(r, st.wc, 0.08);
  holz(g, () => {
    for (let i = 0; i < N; i++) for (let j = 0; j < m; j++) g.hex8([e(i, j, 0.05), e(i + 1, j, 0.05), e(i + 1, j + 1, 0.05), e(i, j + 1, 0.05), e(i, j), e(i + 1, j), e(i + 1, j + 1), e(i, j + 1)], vary(r, j === 0 || j === m - 1 ? st.pt : c0, 0.08));
  });
  // Reifen und Stützen
  for (let i = 1; i < N; i += 3) {
    for (let j = 0; j < m; j++) g.tube(e(i, j, 0.08), e(i, j + 1, 0.08), 0.028, st.tc, 4);
    if (i % 6 === 1) {
      const c = e(i, m / 2, 0.08),
        y = h(c[0], c[2]);
      if (c[1] - y > 0.5) for (const o of [-1, 1]) g.tube(e(i, o < 0 ? 0 : m, 0.06), ((k) => [k[0], h(k[0], k[2]) - 0.3, k[2]])(s.at(i / N, 0, o * (R + 0.35))), 0.06, vary(r, st.tc, 0.12), 5);
    }
  }
  // Bügel mit Wimpel über dem Einstieg
  const a = [-0.55, 0.55].map((o) => [s.at(0.02, 0, o), s.at(0.02, 0, o)]);
  for (const [k] of a) stab(g, [k[0], p[1] - 0.1, k[2]], [k[0], p[1] + 1.75, k[2]], 0.06, vary(r, st.tc, 0.1));
  g.tube([a[0][0][0], p[1] + 1.7, a[0][0][2]], [a[1][0][0], p[1] + 1.7, a[1][0][2]], 0.055, st.tc, 5);
  lampe(g, s.at(0.02, 0, 0).map((v, i) => (i === 1 ? p[1] + 1.68 : v)), 0.05, r, 3);
  return s;
}
// ---------- Seilbahn mit Korb ----------
function seilbahn(g, p, q, st, r, h) {
  const s = strecke(p, q),
    { L } = s,
    H = 2.35,
    hang = clamp(L * 0.035, 0.15, 0.6),
    t0 = 0.35 / L,
    seil = (t, d = 0) => s.at(t, H - hang * 4 * t * (1 - t) + d);
  for (const t of [0, 1]) {
    const c = vary(r, st.tc, 0.1),
      ti = t ? 1 - 0.1 / L : 0.1 / L;
    for (const o of [-1, 1]) stab(g, s.at(ti, -0.15, o * 0.62), s.at(ti, H + 0.12, o * 0.16), 0.075, c);
    g.tube(s.at(ti, H, -0.3), s.at(ti, H, 0.3), 0.07, c, 6);
    // Rolle
    const e = s.at(ti, H, 0),
      f = new Frame(e[0], e[1] + 0.12, e[2], s.r + Math.PI / 2);
    g.arc({ at: (u, v, o) => f.p(u, v, o) }, 0, 0, 0.05, 0.19, 0, TAU, 10, -0.04, 0.04, st.wc);
    lampe(g, s.at(ti, H - 0.05, 0.42), 0.02, r, 3);
    g.tube(s.at(ti, H, 0.3), s.at(ti, H, 0.44), 0.04, c, 4);
  }
  const n = Math.max(6, Math.round(L / 0.8));
  for (let i = 0; i < n; i++) {
    g.tube(seil(i / n, 0.28), seil((i + 1) / n, 0.28), 0.03, SEIL, 4);
    g.tube(seil(i / n, -0.05), seil((i + 1) / n, -0.05), 0.016, SEIL, 3);
  }
  // Korb: geflochten, mit Kissen und Laterne, hängt an zwei Rollen
  const k = new G(r.i(1e6)),
    f = new Frame(),
    c = hex(0xb98d50),
    rr = rng(r.i(1e6), 3);
  for (let i = 0; i < 5; i++) k.cyl(f, 0, -1.55 + i * 0.12, 0, 0.36 + i * 0.022, 0.375 + i * 0.022, 0.115, 12, vary(rr, i % 2 ? c : hex(0x9a7340), 0.1), 0, i === 0);
  k.cyl(f, 0, -1.5, 0, 0.36, 0.36, 0.05, 12, hex(0x9a7340));
  k.cyl(f, 0, -0.97, 0, 0.49, 0.49, 0.06, 12, hex(0x8a6436), 0, false);
  for (let i = 0; i < 4; i++) k.tube([Math.sin(i * 1.571 + 0.78) * 0.45, -0.95, Math.cos(i * 1.571 + 0.78) * 0.45], [0, 0.02, 0], 0.02, SEIL, 4);
  k.sphere([0.12, -1.38, 0.05], 0.22, 0.09, 0.2, st.pt, 0, 8, 5);
  k.sphere([-0.14, -1.38, -0.06], 0.2, 0.09, 0.2, hex(0xd9a233), 0, 8, 5);
  k.box(f, 0, 0.12, 0, 0.05, 0.3, 0.26, IRON);
  for (const z of [-0.1, 0.1]) k.sphere([0, 0.33, z], 0.05, 0.08, 0.08, B.GOLD, 0, 8, 5);
  B.schein(k, f, 0.44, -0.86, 0, 0.13, 0.17);
  k.cyl(f, 0.44, -0.69, 0, 0.11, 0.02, 0.1, 4, IRON, 0, false);
  const ph = r() * 40,
    T0 = L / 0.75 + 5;
  g.out.anim.push({
    k: 'teil',
    g: k,
    p: seil(0.5),
    r: s.r,
    f(m, t) {
      const u = ((t + ph) % (2 * T0)) / T0,
        w = u < 1 ? u : 2 - u,
        e = clamp((w * T0 - 2.5) / (T0 - 5)),
        z = seil(lerp(t0 * 2.2, 1 - t0 * 2.2, e * e * (3 - 2 * e)));
      m.position.set(...z);
      m.rotation.x = 0.05 * Math.sin(t * 1.7) * Math.sin(Math.PI * e);
      m.rotation.z = 0.04 * Math.sin(t * 1.3 + 1);
    },
  });
  return s;
}
// ---------- Kletternetz für steile Höhenunterschiede ----------
export function kletternetz(g, p, q, w, st, r) {
  const s = strecke(p, q, 0.12),
    b = w / 2,
    n = Math.round(hyp(s.L, q[1] - p[1]) / 0.3),
    m = 4;
  for (const o of [-1, 1]) {
    for (let i = 0; i < n; i++) g.tube(s.at(i / n, 0, o * b), s.at((i + 1) / n, 0, o * b), 0.045, SEIL, 5);
    for (const t of [0, 1]) {
      stab(g, s.at(t, -0.2, o * (b + 0.04)), s.at(t, 1.2, o * (b + 0.04)), 0.07, vary(r, st.tc, 0.1));
      knauf(g, s.at(t, 1.2, o * (b + 0.04)), st.wc);
    }
    for (let i = 0; i < n; i++) g.tube(s.at(i / n, 0.95, o * (b + 0.04)), s.at((i + 1) / n, 0.95, o * (b + 0.04)), 0.024, SEIL, 4);
  }
  for (let i = 1; i < n; i++)
    if (i % 2) holz(g, () => bar(g, s.at(i / n, 0, -b - 0.05), s.at(i / n, 0, b + 0.05), 0.07, 0.07, vary(r, st.wc, 0.15)));
    else g.tube(s.at(i / n, 0, -b), s.at(i / n, 0, b), 0.02, SEIL, 4);
  for (let j = 1; j < m; j++) for (let i = 0; i < n; i++) g.tube(s.at(i / n, -0.02, lerp(-b, b, j / m)), s.at((i + 1) / n, -0.02, lerp(-b, b, j / m)), 0.016, SEIL, 3);
  lampe(g, s.at(0.5, 0.95, b + 0.04), 0.04, r, 3);
  return s;
}
// ---------- Gemeinsame Plattform, wenn die Bäume dicht stehen ----------
function gemein(g, L, st, r, h) {
  const { A, B: C } = L,
    p = [A.x, A.y, A.z],
    q = [C.x, C.y, C.z],
    s = strecke(p, q),
    D = s.L,
    b = L.breit / 2,
    a0 = Math.sqrt(A.r * A.r - b * b) - 0.1,
    a1 = D - Math.sqrt(C.r * C.r - b * b) + 0.1,
    l = a1 - a0,
    dh = q[1] - p[1],
    st_ = Math.abs(dh) > 0.35 ? Math.max(2, Math.round(Math.abs(dh) / 0.2)) : 0,
    y = (x) => p[1] + dh * clamp((x - a0) / l),
    ys = (x) => (st_ ? p[1] + (dh * clamp(Math.round(clamp((x - a0) / l) * st_), 0, st_)) / st_ : y(x)),
    at = (x, v, o) => ((c) => [c[0], v, c[2]])(s.at(x / D, 0, o)),
    n = Math.max(3, Math.round(l / 0.24));
  // Bohlen quer, außen an die runden Ränder angepasst
  const bis = (o, k) => (k ? D - Math.sqrt(Math.max(0, C.r * C.r - o * o)) + 0.05 : Math.sqrt(Math.max(0, A.r * A.r - o * o)) - 0.05);
  holz(g, () => {
    const m = Math.max(5, Math.round((2 * b) / 0.27));
    for (let j = 0; j < m; j++) {
      const o0 = lerp(-b, b, (j + 0.03) / m),
        o1 = lerp(-b, b, (j + 0.97) / m),
        x0 = Math.max(bis(o0, 0), bis(o1, 0)) - 0.12,
        x1 = Math.min(bis(o0, 1), bis(o1, 1)) + 0.12,
        k = st_ || 1,
        c = vary(r, st.wc, 0.17);
      for (let i = 0; i < k; i++) {
        const u = Math.max(x0, st_ ? a0 + ((i - (i ? 0 : 9)) * l) / k : x0),
          v = Math.min(x1, st_ ? a0 + ((i + 1 + (i === k - 1 ? 9 : 0)) * l) / k : x1);
        if (v - u < 0.05) continue;
        const e = st_ ? [p[1] + (dh * (i + 0.5)) / k, p[1] + (dh * (i + 0.5)) / k] : [y(u), y(v)],
          Q = (d) => [at(u, e[0] + d, o0), at(v, e[1] + d, o0), at(v, e[1] + d, o1), at(u, e[0] + d, o1)];
        g.hex8([...Q(-0.05), ...Q(0.022)], c);
      }
    }
    for (const o of [-b + 0.15, 0, b - 0.15]) bar(g, at(a0 - 0.2, p[1] - 0.17, o), at(a1 + 0.2, q[1] - 0.17, o), 0.14, 0.2, vary(r, st.tc, 0.1));
  });
  // Geländer außen
  const N = Math.max(1, Math.round((bis(b, 1) - bis(b, 0)) / 0.7));
  for (const o of [-1, 1])
    for (let i = 0; i <= N; i++) {
      const X = (k) => lerp(bis(b, 0), bis(b, 1), k / N),
        O = o * (b - 0.04);
      stab(g, at(X(i), y(X(i)) - 0.12, O), at(X(i), y(X(i)) + 0.98, O), 0.045, vary(r, st.tc, 0.13), 5);
      if (i === N) continue;
      g.tube(at(X(i), y(X(i)) + 0.94, O), at(X(i + 1), y(X(i + 1)) + 0.94, O), 0.036, vary(r, st.tc, 0.1), 5);
      g.tube(at(X(i), y(X(i)) + 0.12, O), at(X(i + 1), y(X(i + 1)) + 0.88, O), 0.018, SEIL, 3);
      g.tube(at(X(i), y(X(i)) + 0.88, O), at(X(i + 1), y(X(i + 1)) + 0.12, O), 0.018, SEIL, 3);
    }
  // Stützen darunter, ein buntes Segel darüber
  const mx = (a0 + a1) / 2;
  for (const o of [-1, 1]) {
    const c = at(mx, 0, o * (b - 0.2)),
      yb = h(c[0], c[2]);
    if (y(mx) - yb > 0.6) stab(g, [c[0], yb - 0.4, c[2]], [c[0], y(mx) - 0.2, c[2]], 0.11, vary(r, st.tc, 0.1), 7);
  }
  const hs = Math.max(p[1], q[1]) + 2.3,
    E = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, o]) => at(mx + i * Math.min(1.1, l / 2 + 0.55), hs - (o > 0 ? 0.35 : 0) - (i > 0 ? 0.12 : 0), o * (b - 0.05)));
  for (const e of E) stab(g, [e[0], Math.min(p[1], q[1]) - 0.1, e[2]], [e[0], e[1] + 0.12, e[2]], 0.05, vary(r, st.tc, 0.1), 5);
  const tuchc = [r.p([hex(0xc8663a), hex(0x3d8a80), hex(0xb5533c), hex(0xd9a233), hex(0x7a4a86)]), hex(0xeee2c8)];
  cloth(g, (u, v) => [0, 1, 2].map((i) => lerp(lerp(E[0][i], E[1][i], u), lerp(E[3][i], E[2][i], u), v) - (i === 1 ? 0.3 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) : 0)), 6, 6, (i) => tuchc[i % 2], E[0], (u, v) => 0.25 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI));
  lampe(g, [(E[0][0] + E[2][0]) / 2, hs - 0.42, (E[0][2] + E[2][2]) / 2], 0.05, r, 3.4);
  return { s, a0, a1, y: ys };
}
// ---------- Entscheidung ----------
export const stelle = (v, it) => {
  const l = baumLage(it, v.vb.umfeld(it));
  return l.d.map((d, i) => ((p) => ({ i, id: it.id, x: p[0], y: p[1], z: p[2], r: d.r, aus: l.aus }))(l.F.p(d.x, d.y, d.z)));
};
export const richtung = (A, C) => Math.atan2(C.x - A.x, C.z - A.z),
  am = (A, C, d = 0.06) => ((w) => [A.x + Math.sin(w) * (A.r - d), A.y, A.z + Math.cos(w) * (A.r - d)])(richtung(A, C)),
  notiz = (A, C, b) => ({ w: +richtung(A, C).toFixed(1), b: +Math.min(1.2, Math.asin(clamp((b / 2 + 0.16) / A.r, 0, 0.95))).toFixed(2), p: A.i });
const HOCH = { eiche: 4.9, birke: 5.1, tanne: 5.3, weide: 3.6 };
export function frei(v, weg, m, tief = 0.45) {
  for (let i = 1; i < weg.length; i++)
    for (let k = 1; k < 10; k++) {
      const p = [0, 1, 2].map((j) => lerp(weg[i - 1][j], weg[i][j], k / 10));
      if (p[1] - Math.max(v.h(p[0], p[2]), B.WL) < tief + m * Math.sin((k / 10) * Math.PI)) return false;
    }
  return true;
}
export const baumRegel = {
  weite: 13,
  max: 4,
  plan(v) {
    const As = stelle(v, v.a),
      Bs = stelle(v, v.b);
    let A, C, D = 1e9;
    for (const p of As) for (const q of Bs) ((d) => d < D - 0.01 && ([A, C, D] = [p, q, d]))(hyp(p.x - q.x, p.z - q.z) - p.r - q.r);
    const r = v.R(1),
      dh = C.y - A.y,
      L = { A, B: C, hoch: true };
    if (D < 0.1) return null;
    if (D < 1.9 && Math.abs(dh) < 1.3) {
      L.art = 'gemein';
      L.breit = Math.min(A.r, C.r) * 1.35;
    } else {
      const sl = Math.abs(dh) / D;
      if (sl > 0.85) L.art = D < 6 && Math.abs(dh) < 7 ? 'netz' : null;
      else if (Math.abs(dh) > 1.5 && sl > 0.28 && D < 7.5 && D > 2.6 && r.is(0.6)) L.art = 'rutsche';
      else if (sl > 0.45) L.art = 'treppe';
      else L.art = D < 6.5 ? r.p(['haenge', 'haenge', 'steg', 'dachsteg']) : D < 9.5 ? r.p(['haenge', 'haenge', 'dachsteg', 'korb']) : r.p(['haenge', 'korb', 'korb']);
      // unter einem Ausguck ist kein Platz für die Seilbahn
      const eng = (S, w) => S.aus !== null && Math.cos(S.aus - w) > 0.45;
      if (L.art === 'korb' && (eng(A, richtung(A, C)) || eng(C, richtung(C, A)))) L.art = 'haenge';
      if (!L.art) return null;
      L.breit = { rutsche: 1.1, korb: 1.2 }[L.art] || 1.05;
    }
    const p = am(A, C),
      q = am(C, A);
    let weg = [p, q];
    // Steht ein Baum im Weg, bekommt er selbst eine kleine Plattform
    const T = v.W.items.filter((t) => t.t === 'tree' && t.k !== 'busch' && t.k !== 'fels' && segD([p[0], p[2]], [q[0], q[2]], t.x, t.z) < 0.4 * t.s + 0.7);
    if (T.length) {
      if (L.art === 'gemein' || D < 4) return null;
      const m = (t) => Math.abs(hyp(t.x - p[0], t.z - p[2]) / hyp(q[0] - p[0], q[2] - p[2]) - 0.5);
      const t = T.sort((a, b) => m(a) - m(b))[0];
      if (m(t) > 0.28) return null;
      L.nest = { x: t.x, z: t.z, y: (p[1] + q[1]) / 2, r: 1.05, w: 0.27 * t.s };
      if (L.art !== 'haenge' && L.art !== 'steg') L.art = 'haenge';
      const N = L.nest;
      weg = [am(A, N), am(N, A), am(N, C), am(C, N)];
      if (T.some((o) => o !== t && [0, 2].some((i) => segD([weg[i][0], weg[i][2]], [weg[i + 1][0], weg[i + 1][2]], o.x, o.z) < 0.3 * o.s + 0.6))) return null;
      L.baeume = true;
    }
    if (!frei(v, weg, L.art === 'haenge' ? 0.4 : 0)) {
      // Boden zu nah: ein fester Steg kommt noch durch
      if (L.art === 'gemein' || L.nest || !frei(v, weg, -0.1, 0.25)) return null;
      L.art = Math.abs(dh) / D > 0.45 ? 'treppe' : 'steg';
    }
    L.weg = weg;
    L.key = L.art;
    const zA = L.nest || C,
      zB = L.nest || A;
    L.an = [notiz(A, zA, L.breit), notiz(C, zB, L.breit)];
    return L;
  },
  bau(g, v, L) {
    if (L.art === 'ausguck') return ausguck(g, v, L);
    const st = wohl(v.a),
      r = v.R(2),
      { weg, art, A, B: C } = L,
      lauf = (s) => Array.from({ length: Math.max(2, Math.round(s.L / 0.5)) + 1 }, (_, i, n = Math.max(2, Math.round(s.L / 0.5))) => s.at(i / n));
    let l = null;
    if (art === 'gemein') {
      const { s, a0, a1, y } = gemein(g, L, st, r, v.h);
      l = Array.from({ length: 8 }, (_, i) => ((x, c) => ((c = s.at(x / s.L)), [c[0], y(x) + 0.02, c[2]]))(lerp(a0, a1, i / 7)));
    } else if (art === 'rutsche') rutsche(g, ...weg, st, r, v.h);
    else if (art === 'korb') seilbahn(g, ...weg, st, r, v.h);
    else if (art === 'netz') kletternetz(g, ...weg, 1, st, r);
    else if (L.nest) {
      const N = L.nest,
        o = (t) => [richtung(N, t), 0.62];
      kranz(g, N.x, N.y, N.z, N.w, N.r, [o(A), o(C)], st, r);
      l = [];
      for (const i of [0, 2]) l.push(...lauf(art === 'steg' ? steg(g, weg[i], weg[i + 1], 0.95, st, r, v.h) : haenge(g, weg[i], weg[i + 1], 0.9, st, r)));
      // um den Stamm herum
      const w0 = richtung(N, A),
        w1 = richtung(N, C),
        d = ((((w1 - w0) % TAU) + TAU * 1.5) % TAU) - Math.PI,
        m = l.findIndex((p, i) => i && hyp(p[0] - weg[2][0], p[2] - weg[2][2]) < 0.01);
      l.splice(m, 0, ...[0.2, 0.4, 0.6, 0.8].map((t) => [N.x + Math.sin(w0 + d * t) * 0.8, N.y, N.z + Math.cos(w0 + d * t) * 0.8]));
    } else if (art === 'haenge') l = lauf(haenge(g, ...weg, 0.92, st, r));
    else l = lauf(steg(g, ...weg, 0.98, st, r, v.h, { dach: art === 'dachsteg' && Math.abs(weg[0][1] - weg[1][1]) < 1.6 ? 1 : 0, stufen: art === 'treppe' ? 1 : 0 }));
    // über langen Brücken eine Kette aus Wimpeln
    if (L.weg.length === 2 && (art === 'haenge' || art === 'steg') && r.is(0.4)) {
      const s = strecke(...weg),
        o = 0.55;
      for (const t of [0, 1]) stab(g, s.at(t, 0.9, o), s.at(t, 2.35, o), 0.045, st.tc, 5);
      if (s.L > 2.5) bunting(g, s.at(0, 2.3, o), s.at(1, 2.3, o), r);
    }
    if (l) g.out.lauf = { l, e: [A, C].map((p) => ({ k: p.id + '|' + p.i, x: p.x, y: p.y, z: p.z, r: p.r })) };
  },
  // Ausguck im nächsten großen Baum: Korb über dem Wipfel, dorthin führt eine Hängebrücke
  linie: ['tree'],
  hin: 2,
  lose(v) {
    const { a, b: t } = v,
      ho = HOCH[t.k];
    if (!ho || t.s < 0.85 || rng(a.seed, 612).is(0.25)) return null;
    let A, D = 1e9;
    const N = { x: t.x, z: t.z, y: v.h(t.x, t.z) + ho * t.s * (0.9 + ((((t.seed % 628) / 100) * 7.3) % 1) * 0.2), r: 0.92 };
    for (const p of stelle(v, a)) ((d) => d < D && ([A, D] = [p, d]))(hyp(p.x - N.x, p.z - N.z) - p.r - N.r);
    const dh = N.y - A.y;
    if (D < 2.4 || D > 7.5 || dh / D > 0.62 || dh < -1) return null;
    const weg = [am(A, N), am(N, A)];
    if (!frei(v, weg, 0.3)) return null;
    if (v.W.items.some((o) => o !== t && o.t === 'tree' && o.k !== 'busch' && o.k !== 'fels' && segD([weg[0][0], weg[0][2]], [weg[1][0], weg[1][2]], o.x, o.z) < 0.35 * o.s + 0.5)) return null;
    return { A, N, weg, breit: 0.9, hoch: true, baeume: true, art: 'ausguck', key: 'ausguck' + t.id, an: [notiz(A, N, 0.9), null] };
  },
};
function ausguck(g, v, L) {
  const st = wohl(v.a),
    r = v.R(3),
    { N, weg, A } = L,
    y0 = v.h(N.x, N.z);
  // Mast durch die Krone, darauf der Korb
  g.qk = M.wood;
  g.tube([N.x, y0 + 0.6, N.z], [N.x, N.y + 0.1, N.z], 0.13, vary(r, hex(0x6b4f38), 0.1), 7);
  g.qk = 0;
  kranz(g, N.x, N.y, N.z, 0.05, N.r, [[richtung(N, A), 0.6]], st, r);
  for (let i = 0; i < 4; i++) {
    const w = i * 1.571 + richtung(N, A) + 0.785,
      p = (R, y) => [N.x + Math.sin(w) * R, N.y + y, N.z + Math.cos(w) * R];
    g.tube(p(N.r - 0.08, 0), p(N.r - 0.14, 1.95), 0.05, vary(r, st.tc, 0.1), 5);
  }
  P.coneRoof(g, new Frame(N.x, N.y, N.z, 0), 1.88, N.r + 0.22, 1.25, st.rk, st.rc, r, { fl: 0.1 });
  g.tube([N.x, N.y + 3, N.z], [N.x, N.y + 3.95, N.z], 0.025, IRON, 5);
  const f = new Frame(N.x, N.y, N.z);
  flag(g, f, 0, 3.0, 0, st.pt, r);
  lampe(g, [N.x, N.y + 1.95, N.z], 0.15, r, 3.4);
  // Fernrohr auf dem Geländer
  const w = richtung(A, N),
    e = new Frame(N.x + Math.sin(w) * (N.r - 0.1), N.y + 0.98, N.z + Math.cos(w) * (N.r - 0.1), w);
  g.tube(e.p(0, 0, -0.28), e.p(0, 0.08, 0.1), 0.05, B.GOLD, 7);
  g.tube(e.p(0, 0.08, 0.1), e.p(0, 0.15, 0.42), 0.065, IRON, 7);
  const s = haenge(g, ...weg, 0.85, st, r, { rank: 0.9, hang: 0.12 }),
    n = Math.round(s.L / 0.5);
  g.out.lauf = { l: Array.from({ length: n + 1 }, (_, i) => s.at(i / n)), e: [{ k: A.id + '|' + A.i, x: A.x, y: A.y, z: A.z, r: A.r }, { k: 'b' + v.b.id, x: N.x, y: N.y, z: N.z, r: N.r }] };
}
