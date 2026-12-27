// Pilzhaus: bewohnte Riesenpilze mit runder Tür. Nachts leuchten die Lamellen, und Sporen steigen auf
import { Spar, P, PAL, IRON, GOLD, DARK, WL, M, K, B, Z, G, U, Frame, lerp, clamp, hyp, TAU, vary, mixc, hex, rng, ast, dreh, holz, steinig, balken, mal, SEIL, WEISS, bank, platz, sperr, mini, teil, form } from './wunder-teile.js';
import { FOOT, LEICHT } from './util.js';
Object.assign(FOOT, { pilzhaus: 1 });
Object.assign(LEICHT, { pilzhaus: 1 });
export const PILZ = { riese: 'Riesenpilz', familie: 'Pilzfamilie', spitz: 'Spitzer Hut', stumpf: 'Alter Baumstumpf' };
export const pilzForm = (it) => form(it, PILZ, rng(it.seed, 846, 2));
export const HUT = [0xb8382a, 0xd07a34, 0x8a5636, 0xd9b45a, 0x6a4a7c, 0x3f7f86, 0x7f9a4a, 0xe6dcc4].map(hex);
const LICHT = [[hex(0x4fe0c0), hex(0x9ff5dc)], [hex(0xffb04a), hex(0xffdc8a)], [hex(0x9a7cff), hex(0xcfc0ff)], [hex(0x8fe05a), hex(0xd4f7a0)]],
  STIEL = [0xe6dabc, 0xdccaa6, 0xe9e2d2, 0xd3bd98].map(hex),
  MOOS = [hex(0x5f7f34), hex(0x76923f), hex(0x4c6b30)],
  RINDE = [hex(0x6a4e38), hex(0x7a6048), hex(0x584234)];
const weich = (x) => x * x * (3 - 2 * x);
// Stiel als Fläche: S(w, y, o) = Punkt bei Winkel w (0 = vorn), Höhe y, o vor der Fläche
function stiel(f, r, { h, r0, r1, bauch = 0.15, bx = 0, bz = 0, wurzeln = 0 }) {
  const ph = r() * 6,
    rad = (w, y) => {
      const v = clamp(y / h, -0.1, 1);
      return (lerp(r0, r1, weich(clamp(v * 1.15))) + bauch * r0 * Math.exp(-((v - 0.12) ** 2) * 24)) * (1 + 0.03 * Math.sin(w * 3 + ph) + 0.02 * Math.sin(w * 5 - ph)) + (wurzeln ? wurzeln * Math.max(0, Math.cos(w * 5 + Math.PI)) ** 2 * Math.exp(-Math.max(0, y) * 2.2) : 0);
    },
    mx = (y) => bx * weich(clamp(y / h)) * 1,
    mz = (y) => bz * weich(clamp(y / h)) * 1;
  return {
    h, r0, r1, mx, mz, rad,
    p: (w, y, o = 0) => f.p(mx(y) + Math.sin(w) * (rad(w, y) + o), y, mz(y) + Math.cos(w) * (rad(w, y) + o)),
    // Wandkarte um einen Winkel, u in Metern von dort
    karte(w0, y0) {
      const R = rad(w0, y0);
      return { L: 2, at: (u, v, o) => this.p(w0 + u / R, y0 + v, o) };
    },
    // Ebene Karte vor der Rundung, damit eine Tür der Größe R nirgends im Stiel steckt
    eben(w0, R) {
      const e = this.r(w0, 0),
        c = Math.cos(e.r),
        s = Math.sin(e.r);
      let d = 0;
      for (let y = 0; y <= R * 2; y += R / 4) for (const w of [-0.3, 0, 0.3]) {
        const p = this.p(w0 + w, y);
        d = Math.max(d, (p[0] - e.x) * s + (p[2] - e.z) * c);
      }
      return { L: 2, tief: d + 0.5, at: (u, v, o) => e.p(u, v + 0.03, o + d) };
    },
    // Rahmen auf der Fläche, +z nach außen
    r: (w, y, o = 0) => f.sub(mx(y) + Math.sin(w) * (rad(w, y) + o), y, mz(y) + Math.cos(w) * (rad(w, y) + o), w),
  };
}
function stielhaut(g, S, r, col, { n = 20, m = 9, rinde = false, oben = S.h } = {}) {
  const streif = Array.from({ length: n }, () => r.r(0.88, 1.08));
  g.qk = 0;
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const y0 = lerp(-0.7, oben, j / m),
        y1 = lerp(-0.7, oben, (j + 1) / m),
        v = clamp(y0 / S.h),
        moos = y0 < 0.12 + 0.3 * Math.sin(i * 0.9 + streif[0] * 40),
        c = moos ? mixc(r.p(MOOS), rinde ? RINDE[0] : col, 0.25) : rinde ? mal(r.p(RINDE), streif[i] * r.r(0.9, 1.1)) : mal(mixc(mal(col, 0.8), col, weich(clamp(v * 2.2))), streif[i] * r.r(0.96, 1.03));
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU;
      if (rinde) holz(g, () => g.quad(S.p(a, y0), S.p(b, y0), S.p(b, y1), S.p(a, y1), c));
      else g.quad(S.p(a, y0), S.p(b, y0), S.p(b, y1), S.p(a, y1), c);
      if (rinde && i % 2) { const k = r.r(0.06, 0.13); g.hex8([S.p(a - 0.06, y0, -0.03), S.p(a + 0.07, y0, -0.03), S.p(a + 0.05, y1, -0.03), S.p(a - 0.07, y1, -0.03), S.p(a - 0.03, y0, k), S.p(a + 0.03, y0, k), S.p(a + 0.03, y1, k), S.p(a - 0.03, y1, k)], mal(c, 0.88)); }
    }
}
// Runde Tür mit Rahmen, Bullauge und Knauf in der Mitte
function rundtuer(g, m, R, r, paint, holzc, stein) {
  const v = R * 0.94,
    n = 6;
  g.arc(m, 0, v, 0, R * 1.02, 0, TAU, 14, -0.1, -0.02, DARK);
  holz(g, () => {
    for (let i = 0; i < n; i++) {
      const a = -R + (2 * R * i) / n + 0.008,
        b = -R + (2 * R * (i + 1)) / n - 0.008,
        s = (x) => Math.sqrt(Math.max(0.001, R * R - x * x)),
        o = 0.05 + r() * 0.02;
      g.hex8([m.at(a, v - s(a), -0.02), m.at(b, v - s(b), -0.02), m.at(b, v + s(b), -0.02), m.at(a, v + s(a), -0.02), m.at(a, v - s(a), o), m.at(b, v - s(b), o), m.at(b, v + s(b), o), m.at(a, v + s(a), o)], vary(r, paint, 0.12));
    }
  });
  if (stein) steinig(g, () => { for (let i = 0; i < 13; i++) g.arc(m, 0, v, R - 0.01, R + r.r(0.14, 0.2), (i / 13) * TAU, ((i + 0.94) / 13) * TAU, 1, -0.5, r.r(0.11, 0.17), P.stoneC(r, stein, 0.6)); });
  else holz(g, () => { for (let i = 0; i < 8; i++) g.arc(m, 0, v, R - 0.01, R + 0.14, (i / 8) * TAU, ((i + 0.98) / 8) * TAU, 2, -0.5, 0.14, vary(r, holzc, 0.1)); });
  // Bänder, Bullauge, Knauf
  for (const y of [-0.42, 0.42]) g.hx(m, -Math.sqrt(1 - y * y) * R * 0.96, R * 0.35, v + y * R - 0.025, v + y * R + 0.025, 0.05, 0.085, IRON);
  g.arc(m, 0, v + R * 0.42, 0, R * 0.2, 0, TAU, 8, 0.05, 0.09, hex(0xffc868), K.glow);
  g.arc(m, 0, v + R * 0.42, R * 0.2, R * 0.29, 0, TAU, 10, 0.05, 0.12, holzc);
  g.sphere(m.at(R * 0.05, v - R * 0.05, 0.12), 0.055, 0.055, 0.055, GOLD, 0, 7, 5);
}
// Rundes Fenster mit tiefem Rahmen und Kreuz
function bullauge(g, m, R, r, holzc, blumen) {
  g.arc(m, 0, 0, 0, R, 0, TAU, 12, -0.04, 0.015, hex(0xffcf7a), K.glow);
  holz(g, () => {
    g.arc(m, 0, 0, R - 0.01, R + 0.09, 0, TAU, 12, -0.05, 0.11, holzc);
    g.hx(m, -0.02, 0.02, -R, R, 0, 0.05, holzc);
    g.hx(m, -R, R, -0.02, 0.02, 0, 0.05, holzc);
    if (blumen) g.hx(m, -R - 0.05, R + 0.05, -R - 0.2, -R - 0.04, 0.05, 0.25, mal(holzc, 0.9));
  });
  if (blumen) {
    const c = r.p([hex(0xe05a4a), hex(0xf2c04a), hex(0xe88ab0), hex(0xf4efe2)]);
    for (let i = 0; i < 12; i++) g.leaf(m.at(r.r(-R, R), -R - 0.02 + r() * 0.1, r.r(0.08, 0.26)), 0.15, [0, 0.7, 0.7], i % 2 ? c : hex(0x5a8a34));
  }
}
// ---------- Hut ----------
// Umriss: t 0 am Rand, 1 in der Mitte. Gibt [Radius, Höhe] als Anteil
const PROFIL = {
  kugel: (t) => [Math.max(0, Math.cos(t * 1.5708)) ** 0.8, Math.sin(t * 1.5708)],
  flach: (t) => [1 - t, 0.55 * Math.sin(Math.min(1, t * 1.7) * 1.5708) + 0.45 * weich(clamp((t - 0.45) / 0.55))],
  glocke: (t) => [(1 - t ** 1.9) * (1 - 0.16 * Math.sin(t * Math.PI)), t],
  spitz: (t) => [(1 - t) ** 1.45 * (1 - 0.08 * Math.sin(t * 9)) + 0.02 * (1 - t), t],
  schirm: (t) => [1 - t, 1 - (1 - t) ** 2.1],
};
// Hut über einem Stiel. c = Mitte des Randes, Rk Radius, hk Höhe. art Umriss, haut Muster
function hut(g, L, ctx, f, S, r, { Rk, hk, art, haut, col, col2, kipp = 0, bieg = 0, lamc, li, N }) {
  const y0 = S.h,
    x0 = S.mx(S.h),
    z0 = S.mz(S.h),
    ph = r() * 6,
    ta = r() * 6,
    kx = Math.sin(ta) * kipp,
    kz = Math.cos(ta) * kipp,
    wel = (w) => 1 + 0.035 * Math.sin(w * 3 + ph) + 0.025 * Math.sin(w * 7 - ph),
    P_ = PROFIL[art],
    tief = Math.min(0.42, Rk * 0.17), // so weit hängt der Rand
    ort = (x, y, z) => f.p(x0 + x, y0 + y + x * kx + z * kz, z0 + z),
    q = (w, t, o = 0) => {
      const [a, b] = P_(t),
        R = Rk * a * lerp(wel(w), 1, t) + o,
        s = t ** 3 * bieg;
      return ort(Math.sin(w) * R + Math.sin(ph) * s, b * hk - tief + o * 0.6 - (art === 'spitz' ? s * 0.18 : 0), Math.cos(w) * R + Math.cos(ph) * s);
    };
  N = N || ctx.lo ? 18 : Math.max(20, Math.round(Rk * 5) * 2 + 8);
  const M_ = ctx.lo ? 8 : art === 'spitz' ? 16 : 12,
    mitte = ort(0, 0, 0);
  const farbe = (i, j) => {
    const t = j / M_,
      s = haut === 'streif' ? (i % 4 < 2 ? 1 : 0) : 0;
    let c = mixc(mixc(col, col2, s ? 0.75 : 0), mal(col, 0.72), clamp(0.55 - t * 1.4));
    if (haut === 'rand' && j === 0) c = col2;
    if (haut === 'moos') {
      const w = (i / N) * TAU,
        k = Math.sin(w * 2 + ph) + 0.7 * Math.sin(w * 5 - ph * 2 + t * 7) + 0.5 * Math.sin(t * 11 + w * 3) + t * 0.9 - 0.4;
      c = mixc(c, r.p(MOOS), clamp(k * 1.3) * 0.85);
    }
    return vary(r, mal(c, 1 + 0.12 * t), 0.05);
  };
  for (let j = 0; j < M_; j++) for (let i = 0; i < N; i++) g.quad(q((i / N) * TAU, j / M_), q(((i + 1) / N) * TAU, j / M_), q(((i + 1) / N) * TAU, (j + 1) / M_), q((i / N) * TAU, (j + 1) / M_), farbe(i, j), 0, ort(0, -Rk * 0.4, 0));
  // eingerollter Rand
  const rand = (w, k) => {
    const R = Rk * wel(w);
    return k ? ort(Math.sin(w) * (R - 0.16), -tief + 0.02, Math.cos(w) * (R - 0.16)) : ort(Math.sin(w) * (R - 0.02), -tief - 0.1, Math.cos(w) * (R - 0.02));
  };
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU,
      b = ((i + 1) / N) * TAU;
    g.quad(q(a, 0), q(b, 0), rand(b, 0), rand(a, 0), mal(haut === 'rand' ? col2 : col, 0.82), 0, mitte);
    g.quad(rand(a, 0), rand(b, 0), rand(b, 1), rand(a, 1), mal(col, 0.6));
  }
  // Lamellen, dazwischen dunkler Boden. In L noch einmal leuchtend
  const innen = S.r1 * 0.9,
    un = (w, k) => {
      const R = lerp(Rk * wel(w) - 0.14, innen, k);
      return [Math.sin(w) * R, lerp(-tief + 0.06, 0.02, weich(k)), Math.cos(w) * R];
    },
    ln = ctx.lo ? Math.round(N * 0.8) : Math.round(N * 1.7);
  for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) {
    const e = [un((i / N) * TAU, k / 2), un(((i + 1) / N) * TAU, k / 2), un(((i + 1) / N) * TAU, (k + 1) / 2), un((i / N) * TAU, (k + 1) / 2)].map((p) => ort(...p));
    g.quad(...e, mal(lamc, 0.62), 0, ort(0, 3, 0));
  }
  for (let i = 0; i < ln; i++) {
    const w = (i / ln) * TAU + r.r(-0.02, 0.02),
      kurz = i % 2 ? 0.5 : 1,
      d = Math.min(0.26, Rk * 0.1),
      c = vary(r, lamc, 0.06);
    for (const [G_, s, cc, kk] of L ? [[g, 0, c, 0], [L, 0.012, i % 3 ? li[0] : li[1], K.fire]] : [[g, 0, c, 0]]) {
      const w1 = w + 0.016 + s / Rk,
        w0 = w - 0.016 - s / Rk,
        p = (x, k, y) => ((e) => ort(e[0], e[1] - y - s, e[2]))(un(x, k * kurz));
      G_.quad(p(w0, 0, 0), p(w, 0.35, d), p(w, 1, d * 0.6), p(w0, 1, 0), cc, kk);
      G_.quad(p(w1, 1, 0), p(w, 1, d * 0.6), p(w, 0.35, d), p(w1, 0, 0), cc, kk);
    }
  }
  // Muster obenauf
  const auf_ = (w, t, o = 0) => {
    const p = q(w, t, o),
      a = q(w + 0.04, t),
      b = q(w, Math.min(1, t + 0.04)),
      c = q(w, t);
    const u = [a[0] - c[0], a[1] - c[1], a[2] - c[2]],
      v = [b[0] - c[0], b[1] - c[1], b[2] - c[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = hyp(...n) || 1;
    if (n[1] < 0) n = n.map((x) => -x);
    return { p, n: n.map((x) => x / l) };
  };
  if (haut === 'punkte') {
    const pl = [];
    for (let i = 0, k = 0; i < 90 && k < 9 + Rk * 6; i++) {
      const w = r() * TAU,
        t = r.r(0.06, 0.92),
        s = r.r(0.1, 0.24) * Math.min(1.25, 0.55 + Rk * 0.25) * (art === 'spitz' ? 1 - t * 0.6 : 1),
        { p, n } = auf_(w, t);
      if (pl.some((e) => hyp(e[0] - p[0], e[1] - p[1], e[2] - p[2]) < s + e[3] + 0.08)) continue;
      pl.push([...p, s]);
      k++;
      // flache Warze: Vieleck auf der Haut
      const a = Math.abs(n[1]) > 0.95 ? [1, 0, 0] : ((l) => [n[2] / l, 0, -n[0] / l])(hyp(n[0], n[2])),
        b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]],
        e = (x, R, h) => [0, 1, 2].map((d) => p[d] + (a[d] * Math.cos(x) + b[d] * Math.sin(x)) * R + n[d] * h),
        c = vary(r, col2, 0.05);
      for (let j = 0; j < 7; j++) {
        const u = (j / 7) * TAU,
          v = ((j + 1) / 7) * TAU,
          z = e(0, 0, -0.3);
        g.quad(e(u, s, -0.05), e(v, s, -0.05), e(v, s * 0.72, 0.065), e(u, s * 0.72, 0.065), mal(c, 0.93), 0, z);
        g.quad(e(u, s * 0.72, 0.065), e(v, s * 0.72, 0.065), e(0, 0, 0.085), e(0, 0, 0.085), c, 0, z);
      }
    }
  } else if (haut === 'schuppen') {
    for (let j = 0; j < M_ * 1.4; j++) {
      const t = 0.03 + (j / M_ / 1.4) * 0.93,
        k = Math.max(4, Math.round((PROFIL[art](t)[0] * Rk * TAU) / 0.42));
      for (let i = 0; i < k; i++) {
        const w = ((i + (j % 2) / 2) / k) * TAU,
          d = (0.46 / k) * TAU,
          c = vary(r, r.is(0.12) ? col2 : mixc(col, mal(col, 0.7), r() * 0.7), 0.06),
          e = 0.07;
        g.quad(q(w - d, t, 0.01), q(w + d, t, 0.01), q(w + d * 0.9, Math.min(1, t + 0.1), 0.012), q(w - d * 0.9, Math.min(1, t + 0.1), 0.012), c, 0, mitte);
        g.quad(q(w - d, t, 0.01), q(w, Math.max(0, t - 0.03), e), q(w + d, t, 0.01), q(w, t + 0.08, 0.05), mal(c, 1.08), 0, mitte);
      }
    }
  } else if (haut === 'moos') for (let i = 0; i < 60 * Rk; i++) {
    const { p, n } = auf_(r() * TAU, r() ** 0.7, 0.02);
    g.leaf(p, r.r(0.12, 0.26), n, r.is(0.1) ? r.p([hex(0xf2e6b0), hex(0xe0a0c0), hex(0xc8b0e8)]) : r.p(MOOS));
  }
  g.out.lamps.push([f.p(x0, 0, z0)[0], f.p(x0, 0, z0)[2], Rk + 1.1, f.p(x0, y0 - 0.5, z0)[1]]);
  return { q, ort, Rk, hk, top: f.y + y0 + hk, rand, y0 };
}
// Krummer Schornstein aus Feldsteinen, steckt im Hut
function schlot(g, f, H, w, t, r, sc, h = 1) {
  const p = H.q(w, t),
    e = new Frame(p[0], p[1] - 0.35, p[2], f.r + w),
    k = r.r(-0.09, 0.09),
    n = Math.round((h + 0.35) / 0.2);
  steinig(g, () => {
    for (let i = 0; i < n; i++) g.cyl(e, i * k * 0.5, i * 0.2, 0, 0.2 - i * 0.004 + r() * 0.02, 0.19 - i * 0.004, 0.195, 7, P.stoneC(r, sc, 0.7));
    g.cyl(e, n * k * 0.5, n * 0.2, 0, 0.27, 0.25, 0.1, 8, P.stoneC(r, sc, 0.3));
  });
  dreh(g, e, [[0.1, n * 0.2 + 0.1], [0.1, n * 0.2 + 0.32], [0.2, n * 0.2 + 0.34], [0, n * 0.2 + 0.5]], 7, hex(0xa8593a), { x: n * k * 0.5 });
  g.out.smoke.push(e.p(n * k * 0.5, n * 0.2 + 0.6, 0));
  return e.y + n * 0.2 + 0.6;
}
// Gaube: rundes Fenster, das aus dem Hut schaut
function gaube(g, f, H, w, t, r, holzc, R = 0.3) {
  const p = H.q(w, t),
    e = new Frame(p[0], p[1] + 0.12, p[2], f.r + w),
    m = { L: 1, at: (u, v, o) => e.p(u, v, o + 0.12) },
    n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      b = ((i + 1) / n) * TAU,
      q = (x, R_, z) => e.p(Math.sin(x) * R_, Math.cos(x) * R_, z),
      l = H.hk < H.Rk * 0.62 ? -1.7 : -1;
    g.quad(q(a, R + 0.07, 0.12), q(b, R + 0.07, 0.12), q(b, R - 0.04, l), q(a, R - 0.04, l), i < 3 || i > 6 ? mal(H.col, 0.8) : mal(holzc, 0.85), 0, e.p(0, 0, -0.4));
  }
  bullauge(g, m, R, r, holzc, false);
  // kleiner Hut darüber
  dreh(g, e, [[R + 0.26, R * 0.55], [R + 0.22, R * 0.9], [R * 0.7, R * 1.4], [0, R * 1.62]], 10, (i, j) => mal(H.col, 0.85 + (j % 2) * 0.1), { z: -0.08 });
}
// Baumpilz am Stamm: halbe Scheibe, oben gebändert. e auf der Rinde, +z nach außen
function konsole(g, L, e, R, r, col, lamc, li, gel) {
  const n = 9,
    q = (i, k, y) => e.p(Math.sin((i / n - 0.5) * Math.PI) * R * k, y, Math.cos((i / n - 0.5) * Math.PI) * R * k * 0.92 - 0.12);
  const B_ = [mal(col, 0.75), mal(col, 0.95), mixc(col, WEISS, 0.3), mixc(col, WEISS, 0.62)];
  for (let i = 0; i < n; i++) {
    const ks = [0, 0.45, 0.72, 0.9, 1];
    for (let k = 0; k < 4; k++) g.quad(q(i, ks[k], 0.02 - k * 0.012), q(i + 1, ks[k], 0.02 - k * 0.012), q(i + 1, ks[k + 1], 0.008 - k * 0.012), q(i, ks[k + 1], 0.008 - k * 0.012), vary(r, B_[k], 0.05));
    g.quad(q(i, 1, -0.03), q(i + 1, 1, -0.03), q(i + 1, 0.95, -0.13), q(i, 0.95, -0.13), WEISS, 0, e.p(0, 0, 0));
    g.quad(q(i, 0.95, -0.13), q(i + 1, 0.95, -0.13), q(i + 1, 0, -0.42 * Math.min(1, R)), q(i, 0, -0.42 * Math.min(1, R)), lamc, 0, e.p(0, 1, 0));
    if (L) L.quad(q(i, 0.93, -0.15), q(i + 0.6, 0.93, -0.15), q(i + 0.6, 0.1, -0.41 * Math.min(1, R)), q(i, 0.1, -0.41 * Math.min(1, R)), i % 2 ? li[0] : li[1], K.fire);
  }
  if (gel) {
    for (let i = 0; i <= 4; i++) g.tube(q((i / 4) * n, 0.9, -0.05), q((i / 4) * n, 0.9, 0.6), 0.028, PAL.wood[1], 5);
    for (let i = 0; i < 8; i++) g.tube(q((i / 8) * n, 0.9, 0.58), q(((i + 1) / 8) * n, 0.9, 0.58), 0.024, PAL.wood[0], 4);
  }
}
// Schnecke mit Haus, zieht ihre Runde
function schnecke(g, ctx, c, R, w0, r, richtung) {
  const co = r.p([hex(0xc8743a), hex(0x8a5a8a), hex(0xd2a24c), hex(0x5a8a8a)]),
    ort = (w) => {
      const x = c.x + Math.sin(w) * R,
        z = c.z + Math.cos(w) * R;
      return [x, ctx.h(x, z), z];
    },
    p = ort(w0);
  teil(g, ctx, p, w0 + (Math.PI / 2) * richtung, (q, e) => {
    ast(q, e, [[0, 0.03, -0.42, 0.02, 0.015], [0, 0.05, -0.2, 0.08, 0.05], [0, 0.07, 0.15, 0.09, 0.07], [0, 0.17, 0.34, 0.06, 0.07], [0, 0.22, 0.42, 0.03, 0.03]], 6, hex(0xc9b48a));
    for (const s of [-1, 1]) {
      q.tube(e.p(s * 0.03, 0.22, 0.38), e.p(s * 0.08, 0.38, 0.47), 0.012, hex(0xc9b48a), 4);
      q.sphere(e.p(s * 0.08, 0.39, 0.475), 0.025, 0.025, 0.025, DARK, 0, 5, 3);
    }
    for (let i = 0; i < 15; i++) {
      const a = i * 0.62,
        k = 0.2 * (1 - i / 17);
      q.sphere(e.p(0, 0.3 + Math.cos(a) * k * 0.75, -0.06 - Math.sin(a) * k * 0.75), 0.12 - i * 0.003, 0.13 - i * 0.006, 0.13 - i * 0.006, i % 2 ? co : mixc(co, WEISS, 0.35), 0, 7, 5);
    }
  }, (me, t, dt, v) => {
    const w = w0 + (richtung * t * 0.035) / R,
      z = ort(w);
    me.position.set(z[0] + v.x, z[1] + v.y, z[2] + v.z);
    me.rotation.y = w + (Math.PI / 2) * richtung;
    me.scale.z = 1 + 0.05 * Math.sin(t * 2.2);
  }, 7, 0.8);
}
// Schaukel an zwei Seilen unter dem Hutrand
function schaukel(g, ctx, p, rot, l) {
  if (l < 1) return;
  teil(g, ctx, p, rot, (q, e) => {
    for (const s of [-0.22, 0.22]) q.tube(e.p(s, 0, 0), e.p(s, -l, 0), 0.013, SEIL, 4);
    q.box(e, 0, -l, 0, 0.56, 0.045, 0.2, PAL.wood[1]);
  }, (me, t) => {
    me.rotation.x = 0.22 * Math.sin(t * Math.sqrt(9.8 / l)) * (0.6 + 0.4 * Math.sin(t * 0.17));
  }, 8);
}
export function pilzhaus(it, ctx) {
  const g = new Spar(it.seed, ctx.lo),
    R = (...a) => rng(it.seed, 846, ...a),
    r = R(1),
    fo = pilzForm(it),
    F = new Frame(it.x, ctx.y0, it.z, Z.richtung(it, ctx)),
    rr = it.r || 2.6,
    h = clamp(it.h || 2, 1, 6),
    L = ctx.pic ? null : new G(it.seed),
    li = LICHT[R(3).i(4)],
    hc = it.rc ? HUT[(it.rc - 1) % HUT.length] : R(4).p([HUT[0], HUT[0], ...HUT.slice(1, 7)]),
    hell = R(5).p([hex(0xf1e6cc), hex(0xf1e6cc), mixc(hc, WEISS, 0.6), hex(0xe8c070)]),
    lamc = R(6).p([hex(0xead9b8), hex(0xd9b896), hex(0xcdbfae)]),
    sc = R(7).p(STIEL),
    holzc = R(8).p(PAL.timber),
    paint = R(9).p(PAL.paint),
    stein = R(10).p(PAL.stone),
    haut = R(11).p(hc === HUT[0] ? ['punkte', 'punkte', 'punkte', 'streif'] : ['punkte', 'schuppen', 'schuppen', 'moos', 'streif', 'rand']);
  let top = 0;
  g.flach = true;
  const boden = (x, z, a = 0) => ((p) => new Frame(p[0], Math.max(ctx.h(p[0], p[2]), WL), p[2], F.r + a))(F.p(x, 0, z));
  // Ein bewohnter Pilz. o: Maße, tür (Winkel), fenster (Zahl), schlot, gaube
  const pilz = (f, q, o) => {
    const S = stiel(f, q, o);
    stielhaut(g, S, q, o.sc || sc, { n: ctx.lo ? 12 : Math.max(12, Math.round(o.r0 * 14)), m: Math.max(4, Math.round(o.h * 2)), rinde: o.rinde });
    const H = hut(g, L, ctx, f, S, q, { haut, col: hc, col2: hell, lamc, li, art: 'kugel', kipp: 0.08, ...o });
    H.col = o.col || hc;
    top = Math.max(top, H.top);
    const tR = clamp(Math.min(o.r0 * 0.56, o.h * 0.34), 0.3, 0.72);
    if (o.tuer !== undefined) {
      rundtuer(g, S.eben(o.tuer, tR), tR, q, o.paint || paint, holzc, o.stein ? stein : null);
      // Schwelle, bei Gefälle mit Stufen
      const e = S.r(o.tuer, 0, 0.42);
      let y = 0.02;
      for (let i = 0; i < 12; i++) {
        const p = e.p(0, 0, i * 0.3),
          b = ctx.h(p[0], p[2]) - e.y;
        steinig(g, () => g.cyl(e, q.r(-0.04, 0.04), Math.min(b, y) - 0.25, i * 0.3, tR * 0.95 - i * 0.02, tR * 0.9 - i * 0.02, y - Math.min(b, y) + 0.25, 8, P.stoneC(q, stein, 0.5)));
        if (y - b < 0.24) break;
        y -= 0.21;
      }
      P.lantern(g, S.karte(o.tuer, 0), tR + 0.34, tR * 1.75, q);
      o.vor = S.p(o.tuer, 0, 0.9);
    }
    // Fenster ringsum, je Stockwerk versetzt
    const eb = Math.max(1, Math.round((o.h - 0.5) / 1.75));
    for (let k = 0; k < eb; k++)
      for (let i = 0; i < (o.fenster ?? 3); i++) {
        const w = (o.tuer || 0) + (k ? 0 : 1.15) + (i / (o.fenster ?? 3)) * (k ? TAU : TAU - 1.3) + q.r(-0.15, 0.15),
          y = (eb > 1 ? 1.25 + k * 1.75 : o.h * 0.5) + q.r(-0.1, 0.1),
          B_ = clamp(o.r0 * 0.22, 0.14, 0.27);
        if (y < o.h - 0.35 && !(k === 0 && Math.abs(Math.sin((w - (o.tuer || 0)) / 2)) < 0.4)) bullauge(g, S.karte(w, y), B_, q, holzc, q.is(0.45) && o.r0 > 0.7);
      }
    // Kragen um den Stiel
    if (o.kragen) {
      const n = 22,
        y = o.h * o.kragen;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          b = ((i + 1) / n) * TAU,
          u = (w, j) => S.p(w, y - 0.26, 0.3 + (j % 2) * 0.1);
        g.quad(S.p(a, y, 0), S.p(b, y, 0), u(b, i + 1), u(a, i), vary(q, mixc(o.sc || sc, WEISS, 0.35), 0.05), K.cloth);
      }
    }
    if (o.gaube) for (let i = 0; i < o.gaube; i++) gaube(g, f, H, (o.gw || 0) + q.r(-0.3, 0.3) + (i * TAU) / o.gaube, o.gt || 0.2, q, holzc, clamp(o.Rk * 0.13, 0.2, 0.36));
    if (o.schlot) top = Math.max(top, schlot(g, f, H, o.schlot, o.st || 0.42, q, stein, clamp(o.Rk * 0.45, 0.5, 1.2)));
    return { S, H, tR };
  };
  let P0, vor;
  if (fo === 'riese') {
    const q = R(20),
      o = { h: 1.45 + h * 0.62, r0: clamp(rr * 0.46, 0.62, 1.9), r1: clamp(rr * 0.33, 0.42, 1.4), Rk: rr * q.r(0.98, 1.08), hk: rr * q.r(0.5, 0.78), art: q.p(['kugel', 'kugel', 'flach', 'schirm', 'glocke']), bx: q.r(-0.14, 0.14) * rr, bz: -0.08 * rr, kipp: q.r(0.04, 0.12), tuer: 0, stein: q.is(0.5), schlot: q.p([1.9, -1.9, 2.6]), gaube: rr > 1.7 ? q.p([1, 3, 2]) : 0, kragen: q.is(0.6) ? 0.8 : 0 };
    if (o.art === 'flach') o.hk *= 0.8;
    if (o.art === 'flach' || o.art === 'schirm') o.gt = 0.3;
    P0 = pilz(F, q, o);
    vor = o.vor;
  } else if (fo === 'spitz') {
    const q = R(20),
      o = { h: 1.8 + h * 0.95, r0: clamp(rr * 0.42, 0.6, 1.6), r1: clamp(rr * 0.27, 0.36, 1), Rk: rr * q.r(0.86, 0.96), hk: rr * 0.9 + h * 0.42, art: 'spitz', bx: q.r(0.1, 0.22) * rr * (q.is(0.5) ? 1 : -1), bz: -0.1 * rr, bieg: rr * q.r(0.35, 0.65), kipp: 0.07, tuer: 0, stein: q.is(0.5), schlot: q.p([2.2, -2.2]), st: 0.22, gaube: rr > 1.6 ? 1 : 0, gt: 0.13, kragen: 0 };
    P0 = pilz(F, q, o);
    vor = o.vor;
    top += 0.3;
    // Laterne an der krummen Spitze
    const p = P0.H.q(0, 0.985);
    B.haenger(g, [p[0], p[1] + 0.02, p[2]], 0.35, r, 3);
    // Rundgang mit Geländer um den Stiel
    if (o.h > 3 && rr > 1.5) {
      const S = P0.S,
        y = o.h * 0.55,
        n = 16,
        b = 0.62;
      holz(g, () => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + 0.01,
            c = ((i + 1) / n) * TAU - 0.01;
          g.hex8([S.p(a, y, -0.05), S.p(c, y, -0.05), S.p(c, y, b), S.p(a, y, b), S.p(a, y + 0.07, -0.05), S.p(c, y + 0.07, -0.05), S.p(c, y + 0.07, b), S.p(a, y + 0.07, b)], vary(r, PAL.wood[1], 0.14));
        }
      });
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          c = ((i + 1) / n) * TAU;
        g.tube(S.p(a, y + 0.72, b - 0.05), S.p(c, y + 0.72, b - 0.05), 0.028, holzc, 5);
        if (i % 2) continue;
        g.tube(S.p(a, y, b - 0.05), S.p(a, y + 0.75, b - 0.05), 0.03, holzc, 5);
        g.tube(S.p(a, y, b - 0.1), S.p(a, y - 0.5, 0), 0.035, holzc, 5);
      }
    }
  } else if (fo === 'familie') {
    const q = R(20),
      o = { h: 1.5 + h * 0.55, r0: clamp(rr * 0.33, 0.55, 1.4), r1: clamp(rr * 0.23, 0.35, 1), Rk: rr * 0.66, hk: rr * q.r(0.4, 0.52), art: q.p(['kugel', 'glocke', 'schirm']), bx: 0, bz: -0.12, tuer: 0.1, stein: true, schlot: 2.2, gaube: rr > 2.2 ? 1 : 0, gw: 0.3 };
    P0 = pilz(F.sub(-rr * 0.12, 0, -rr * 0.26), q, o);
    vor = o.vor;
    const n = clamp(Math.round(rr * 1.4), 2, 5),
      W = [1.35, -1.25, 2.6, -2.5, 0.72].map((w) => w + q.r(-0.12, 0.12));
    for (let i = 0; i < n; i++) {
      const s = R(21, i),
        k = [0.62, 0.5, 0.42, 0.38, 0.3][i],
        d = rr * [0.66, 0.68, 0.72, 0.74, 0.86][i],
        e = boden(Math.sin(W[i]) * d, Math.cos(W[i]) * d),
        a = { h: (0.7 + o.h * k) * s.r(0.85, 1.05), r0: clamp(o.r0 * (k + 0.16), 0.2, 1), r1: o.r1 * (k + 0.1), Rk: o.Rk * (k + 0.06) * s.r(0.9, 1.05), hk: o.hk * (k + 0.12), art: s.p(['kugel', 'glocke', 'spitz', 'kugel', 'schirm']), bx: Math.sin(W[i]) * rr * 0.12, bz: Math.cos(W[i]) * rr * 0.1, kipp: 0.13, col: s.is(0.35) ? s.p(HUT) : vary(s, hc, 0.08), fenster: i < 2 && rr > 1.7 ? 2 : 0, N: ctx.lo ? 12 : 18, sc: s.p(STIEL) };
      if (a.art === 'spitz') a.hk *= 1.7, a.bieg = a.Rk * 0.4;
      if (i < 3 && a.r0 > 0.42) (a.tuer = W[i] * 0.45), (a.paint = s.p(PAL.paint));
      if (i === 0 && rr > 2) a.schlot = 1.5;
      pilz(e, s, a);
    }
  } else {
    // hohler Stumpf, um den Baumpilze wie eine Wendeltreppe steigen, obenauf ein Hut als Dach
    const q = R(20),
      o = { h: 1.7 + h * 0.85, r0: clamp(rr * 0.5, 0.65, 2), r1: clamp(rr * 0.4, 0.5, 1.6), bauch: 0.05, wurzeln: rr * 0.22, Rk: rr * q.r(0.66, 0.78), hk: rr * q.r(0.42, 0.7), art: q.p(['kugel', 'spitz', 'glocke', 'schirm']), bx: q.r(-0.1, 0.1) * rr, bz: 0, kipp: 0.1, tuer: 0, stein: false, rinde: true, schlot: q.p([1.7, -1.7, 2.8]), gaube: rr > 2 ? 1 : 0, fenster: 2 };
    if (o.art === 'spitz') (o.hk *= 1.8), (o.bieg = rr * 0.4), (o.gt = 0.13), (o.st = 0.24);
    P0 = pilz(F, q, o);
    vor = o.vor;
    const S = P0.S,
      dr = q.is(0.5) ? 1 : -1,
      n = clamp(Math.round((o.h - 0.9) / 0.3), 3, 14),
      kc = q.p([hex(0xc8743a), hex(0xb06a4a), hex(0xd2a04a), hex(0x8a6a8a)]);
    for (let i = 0; i < n; i++) {
      const w = dr * (0.95 + (i * 0.72) / Math.max(0.8, o.r0)),
        gross_ = i % 5 === 4;
      konsole(g, L, S.r(w, 0.35 + i * 0.3), gross_ ? clamp(rr * 0.3, 0.45, 0.85) : clamp(rr * 0.17, 0.26, 0.46), q, kc, lamc, li, gross_ && rr > 1.6);
    }
    // Efeu und ein Ast mit Laterne
    for (let i = 0; i < 90 && !ctx.lo; i++) {
      const y = q() ** 1.4 * o.h * 0.8,
        w = -dr * (1.2 + Math.sin(y * 2) * 0.3) + q.r(-0.3, 0.3);
      g.leaf(S.p(w, y, 0.05), q.r(0.14, 0.24), [Math.sin(w + F.r), 0.3, Math.cos(w + F.r)], q.p(MOOS));
    }
    const e = S.r(-dr * 0.9, o.h * 0.68, -0.1);
    ast(g, e, [[0, 0, 0, 0.1], [0, 0.12, 0.4, 0.075], [0.05, 0.36, 0.72, 0.05], [0.02, 0.4, 0.95, 0.025]], 6, RINDE[1]);
    B.haenger(g, e.p(0.04, 0.36, 0.78), 0.2, r, 3);
  }
  g.out.door = vor;
  // ---------- Garten ----------
  const q = R(40),
    frei = (w) => Math.abs(Math.sin(w / 2)) > 0.26;
  for (let i = 0; i < 8 + rr * 7; i++) {
    const w = q() * TAU,
      d = rr * q.r(0.62, 1.05);
    if (!frei(w)) continue;
    const e = boden(Math.sin(w) * d, Math.cos(w) * d, q() * 6);
    if (e.y <= WL) continue;
    if (i % 3 === 0) {
      B.pilz(g, e, 0, -0.02, 0, q.r(0.9, 2.6), q.is(0.6) ? hc : q.p(HUT), q);
      if (L) for (let j = 0; j < 4; j++) L.leaf(e.p(Math.sin(j * 1.6) * 0.08, 0.17, Math.cos(j * 1.6) * 0.08), 0.09, [0, -0.6, 0.8], li[0], K.fire);
    } else if (i % 3 === 1) for (let j = 0; j < 5; j++) ast(g, e, [[0, 0, 0, 0.02, 0.006], [Math.sin(j * 1.26) * 0.18, 0.24, Math.cos(j * 1.26) * 0.18, 0.05, 0.008], [Math.sin(j * 1.26) * 0.4, 0.2 + q() * 0.1, Math.cos(j * 1.26) * 0.4, 0.008, 0.004]], 4, q.p(MOOS));
    else steinig(g, () => g.cyl(e, 0, -0.1, 0, q.r(0.12, 0.22), 0.1, q.r(0.16, 0.26), 6, P.stoneC(q, stein, 0.6)));
  }
  // Hocker und Tisch aus kleinen Pilzen
  if (rr > 1.7 && !ctx.wet) {
    const s = q.is(0.5) ? 1 : -1,
      T = boden(s * rr * 0.62, rr * 0.86),
      sitz = (e, R_, y, c) => {
        dreh(g, e, [[R_ * 0.5, -0.1], [R_ * 0.38, y * 0.5], [R_ * 0.42, y * 0.85]], 7, sc);
        dreh(g, e, [[R_ * 0.4, y * 0.8], [R_, y * 0.84], [R_ * 0.96, y * 0.95], [R_ * 0.6, y], [0, y + 0.02]], 10, (i, j) => vary(q, c, 0.05));
      };
    sitz(T, 0.42, 0.66, hc);
    mini.mug?.(g, T.sub(0.1, 0.68, 0.05), q);
    g.cyl(T, -0.12, 0.68, 0.08, 0.1, 0.12, 0.07, 8, WEISS);
    for (let i = 0; i < 3; i++) g.sphere(T.p(-0.15 + i * 0.05, 0.77, 0.06 + (i % 2) * 0.05), 0.045, 0.045, 0.045, hex(0xa8283a), 0, 5, 4);
    for (const a of [0.7, 2.8, 4.9]) {
      const e = T.sub(Math.sin(a) * 0.78, 0, Math.cos(a) * 0.78);
      e.y = ctx.h(e.x, e.z);
      sitz(e, 0.25, 0.42, q.p(HUT));
      bank(g, e.x, e.y + 0.43, e.z, Math.atan2(T.x - e.x, T.z - e.z), true);
    }
  }
  if (rr > 1.5 && fo !== 'familie') {
    const w = q.p([1.5, -1.5]),
      p = P0.H.rand(w, 1),
      b = ctx.h(p[0], p[2]);
    schaukel(g, ctx, [p[0] - Math.sin(F.r + w) * 0.12, p[1] + 0.05, p[2] - Math.cos(F.r + w) * 0.12], F.r + w, p[1] - b - 0.42);
  }
  if (rr > 1.4 && !ctx.wet) schnecke(g, ctx, F, rr * 1.12, q.r(1.5, 4.5), q, q.is(0.5) ? 1 : -1);
  platz(g, 'stand', [vor[0], vor[1], vor[2]], F.r);
  // ---------- Nacht und Sporen ----------
  if (!ctx.pic) {
    const ph = it.seed % 9;
    if (L.n) {
      B.ruhig(L, 0);
      g.out.anim.push({ k: 'teil', g: L, p: [0, 0, 0], r: 0, f: (me) => {
        me.castShadow = false;
        me.visible = U.uNight.value > 0.3;
      } });
    }
    const Rk = P0.H.Rk,
      m = P0.H.ort(0, 0, 0);
    for (let s = 0; s < 4; s++) {
      const X = new G(it.seed + s),
        z = R(50, s);
      for (let i = 0; i < 9 + Rk * 3; i++) {
        const a = z() * TAU,
          k = Rk * z.r(0.45, 1.15),
          d = z.r(0.025, 0.05);
        X.sphere([Math.sin(a) * k, z.r(-0.9, 0.9), Math.cos(a) * k], d, d, d, li[i % 2], K.fire, 5, 3);
      }
      B.ruhig(X, 0);
      g.out.anim.push({ k: 'teil', g: X, p: m, r: 0, f: (me, t, dt, v) => {
        // eine Wolke fällt aus den Lamellen, die nächste steigt am Hut vorbei
        const a = (t * 0.07 + s / 4 + ph) % 1,
          n = clamp((U.uNight.value - 0.2) / 0.5);
        me.castShadow = false;
        me.position.y = m[1] + v.y + (s % 2 ? lerp(-0.2, P0.H.hk + 1.6, a) : lerp(-0.3, -P0.S.h * 0.7, a));
        me.rotation.y = (s % 2 ? 0.12 : -0.09) * t;
        const w = Math.sin(a * Math.PI);
        me.scale.set(1, Math.max(0.01, w), 1);
        me.visible = w > 0.05 && (n > 0.02 || s < 1);
      } });
    }
  }
  g.out.top = top;
  return g;
}
