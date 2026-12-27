// Turnierplatz: Tjostbahn mit Schranke, Tribüne, Ritterzelte, Stechpuppe. Alles steht auf der Wiese, wie sie liegt
import { P, PAL, IRON, GOLD, DARK, M, K, B, Z, G, U, Frame, rectSides, wallMap, boxMap, lerp, clamp, hyp, TAU, vary, mixc, hex, rng, ast, dreh, holz, steinig, balken, mal, TUCH, LEINEN, SEIL, WEISS, LEDER, STROH, HAUT, zacken, grund, bank, platz, sperr, lampe, flag, bunting, toPath, mini, cloth, zelt, zuschauer, teil, wiese, seite, rahmen, flaeche, kreis, form, WL } from './wunder-teile.js';
import { FOOT, KLEIN, LEICHT } from './util.js';
import { plaetze } from './werk-teile.js';
import { laterne } from './harbor-parts.js';
import { heuhaufen } from './hof-teile.js';
Object.assign(FOOT, { turnier: 2 });
Object.assign(LEICHT, { turnier: 1 });
export const TURNIER = { ritter: 'Lanzenstechen', koenig: 'Königsloge', ring: 'Ringstechen', kampf: 'Schwertkampf' };
export const turnierForm = (it) => form(it, TURNIER, rng(it.seed, 842, 2));
const FARBEN = [
  [hex(0xb8322a), WEISS],
  [hex(0x2c5f8c), GOLD],
  [hex(0x3f7a3f), WEISS],
  [hex(0x6a3f7c), GOLD],
  [hex(0xc8772a), hex(0x2a3f55)],
  [hex(0x2a7a78), WEISS],
  [hex(0x2e2c34), hex(0xc23b2e)],
];
// ---------- Ritter und Ross ----------
// Pferd in Decke, um den Ursprung, Kopf nach +z. Beine sind eigene Teile
function ross(g, f, c1, c2, fell, r) {
  const F_ = vary(r, fell, 0.05),
    d = mal(fell, 0.55);
  ast(g, f, [[0, 1.3, -0.9, 0.12, 0.16], [0, 1.32, -0.68, 0.29, 0.33], [0, 1.26, -0.1, 0.29, 0.35], [0, 1.28, 0.36, 0.28, 0.37], [0, 1.34, 0.66, 0.17, 0.26]], 9, F_);
  // Hals und Kopf in der Decke, Maul frei
  ast(g, f, [[0, 1.4, 0.44, 0.2, 0.34], [0, 1.64, 0.68, 0.17, 0.27], [0, 1.88, 0.86, 0.14, 0.2], [0, 2.06, 0.95, 0.115, 0.15]], 8, (i, j) => ((i + j) % 2 ? c1 : c2));
  ast(g, f, [[0, 2.08, 0.9, 0.09, 0.11], [0, 2.05, 1.04, 0.11, 0.14], [0, 1.92, 1.18, 0.092, 0.11]], 8, c1, { zu: 0 });
  ast(g, f, [[0, 1.94, 1.16, 0.082, 0.1], [0, 1.76, 1.3, 0.06, 0.07], [0, 1.67, 1.37, 0.05, 0.05]], 7, F_);
  for (const e of [-1, 1]) {
    ast(g, f, [[e * 0.06, 2.12, 0.93, 0.035], [e * 0.07, 2.27, 0.95, 0.008]], 4, c2);
    g.sphere(f.p(e * 0.1, 2.02, 1.09), 0.02, 0.022, 0.02, DARK, 0, 5, 3);
    g.tube(f.p(e * 0.075, 1.76, 1.28), f.p(e * 0.12, 1.75, 0.35), 0.012, LEDER, 3);
  }
  ast(g, f, [[0, 2.2, 0.95, 0.03], [0, 2.42, 0.88, 0.07], [0, 2.4, 0.72, 0.02]], 5, c2);
  ast(g, f, [[0, 1.42, -0.86, 0.06], [0, 1.4, -1.05, 0.08], [0.02, 1.05, -1.2, 0.09], [0.02, 0.62, -1.12, 0.015]], 6, d);
  // Schabracke: lange Seiten mit gezacktem Saum
  for (const s of [-1, 1]) {
    const q = (u, v) => f.p(s * (0.3 + v * 0.12 + 0.02 * Math.sin(u * 20)), lerp(1.5, 0.62, v), lerp(-0.98, 0.72, u)),
      n = 8;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 3; j++) g.quad(q(i / n, j / 3), q((i + 1) / n, j / 3), q((i + 1) / n, (j + 1) / 3), q(i / n, (j + 1) / 3), j === 2 ? c2 : (i + j) % 2 ? c1 : mal(c1, 0.92), K.solid);
      const a = q(i / n, 1),
        b = q((i + 1) / n, 1),
        m = a.map((v, k) => (v + b[k]) / 2 - (k === 1 ? 0.16 : 0));
      g.quad(a, b, m, m, c1);
    }
  }
  for (const [z, w] of [[-0.98, 0.3], [0.72, 0.27]]) for (const s of [-1, 1]) g.quad(f.p(0, 1.58, z), f.p(s * w, 1.5, z), f.p(s * (w + 0.12), 0.66, z), f.p(0, 0.72, z * 1.08), mal(c1, 0.9));
  for (let i = 0; i < 6; i++) g.quad(...[[-0.3, i], [0.3, i], [0.3, i + 1], [-0.3, i + 1]].map(([x, k]) => f.p(x, 1.5, lerp(-0.98, 0.5, k / 6))), i % 2 ? c1 : c2);
  g.box(f, 0, 1.55, -0.1, 0.5, 0.12, 0.5, LEDER);
  g.box(f, 0, 1.6, -0.36, 0.46, 0.26, 0.09, LEDER);
}
const beine = (g, f, fell, r, hinten) => {
  for (const e of [-1, 1]) {
    const x = e * 0.17,
      z = e * 0.1; // ein Bein etwas voraus
    ast(g, f, hinten ? [[x, 0, 0, 0.13, 0.18], [x, -0.36, 0.02 + z, 0.085, 0.11], [x, -0.66, -0.12 + z, 0.055], [x, -1.06, -0.05 + z, 0.045], [x, -1.22, 0.01 + z, 0.075]] : [[x, 0, 0, 0.1, 0.14], [x, -0.4, 0.05 + z, 0.07], [x, -0.72, 0.04 + z, 0.05], [x, -1.06, 0.02 + z, 0.042], [x, -1.22, 0.06 + z, 0.072]], 6, (i) => (i > 2 ? WEISS : fell));
  }
};
// Ritter ab der Hüfte, Hüfte im Ursprung
function ritter(g, f, c1, c2, r, { schild = true, kopf = r.i(3) } = {}) {
  const st = hex(0x9aa4ac),
    st2 = hex(0xb9c2c6);
  dreh(g, f, [[0.2, -0.12], [0.21, 0], [0.17, 0.14], [0.22, 0.38], [0.18, 0.5], [0.07, 0.55]], 8, (i, j) => (j % 4 < 2 ? c1 : c2), { qz: 0.78 });
  g.cyl(f, 0, 0.12, 0, 0.19, 0.19, 0.06, 8, LEDER, 0, false);
  for (const e of [-1, 1]) g.sphere(f.p(e * 0.23, 0.44, 0), 0.1, 0.09, 0.1, st2, 0, 6, 4);
  // Helm mit Zier
  dreh(g, f, [[0.1, 0.52], [0.13, 0.6], [0.135, 0.76], [0.09, 0.86], [0, 0.9]], 8, st);
  g.box(f, 0, 0.72, 0.115, 0.2, 0.03, 0.05, DARK);
  ast(g, f, [[0, 0.58, 0.12, 0.09, 0.03], [0, 0.68, 0.15, 0.08, 0.03]], 5, st2);
  if (kopf === 0) ast(g, f, [[0, 0.88, 0.02, 0.03], [0, 1.08, -0.04, 0.07], [0, 1.1, -0.2, 0.06], [0, 0.94, -0.3, 0.012]], 6, c1);
  else if (kopf === 1) for (const e of [-1, 1]) ast(g, f, [[e * 0.09, 0.82, 0, 0.035], [e * 0.2, 0.95, 0, 0.028], [e * 0.2, 1.1, 0, 0.008]], 5, GOLD);
  else for (let i = -2; i < 3; i++) ast(g, f, [[i * 0.03, 0.86, 0, 0.02], [i * 0.1, 1.1 - Math.abs(i) * 0.03, -0.02, 0.028], [i * 0.13, 1.2 - Math.abs(i) * 0.06, -0.04, 0.006]], 4, i % 2 ? c2 : c1);
  if (schild) {
    ast(g, f, [[-0.24, 0.42, 0, 0.065], [-0.32, 0.22, 0.1, 0.055], [-0.2, 0.16, 0.26, 0.045]], 5, st);
    Z.wappen(g, { at: (u, v, o) => f.p(-0.24 + u * 0.8, 0.24 + v, 0.3 + o - u * 0.45) }, 0, 0, 0.44, 0.56, r, c1, c2);
  }
}
// Lanze, Griff im Ursprung, Spitze nach +z
function lanze(g, f, c1, c2, stumpf = true) {
  const p = [-0.7, -0.15, 0.5, 1, 1.5, 2, 2.5];
  for (let i = 0; i < p.length - 1; i++) g.tube(f.p(0, 0, p[i]), f.p(0, 0, p[i + 1]), 0.036 - i * 0.003, i % 2 ? c1 : c2, 5);
  const e = { p: (x, y, z) => f.p(x, z, 0.28 + y) };
  g.cyl(e, 0, 0, 0, 0.15, 0.035, 0.2, 8, hex(0x9aa4ac), 0, false);
  if (stumpf) g.sphere(f.p(0, 0, 2.55), 0.06, 0.06, 0.06, GOLD, 0, 6, 4);
  g.quad(f.p(0, 0, 1.9), f.p(0, 0, 2.3), f.p(0, -0.2, 1.85), f.p(0, -0.3, 1.75), c1);
}
// Zwei Reiter galoppieren gegeneinander und wechseln am Ende. bahn(i, u) = Weltpunkt, u von 0 bis 1
function reiter(g, ctx, r, L, zahl, bahn, farb, warte = 4) {
  const tj = clamp(L / 6.2, 1.4, 4),
    per = 2 * (tj + warte);
  for (let i = 0; i < zahl; i++) {
    const [c1, c2] = farb[i],
      fell = [hex(0x6b4228), hex(0x3a2f2a), hex(0xb9a98c), hex(0x8a4f2a), hex(0xe2dccf)][r.i(5)],
      H = Array.from({ length: 25 }, (_, k) => bahn(i, k / 24)),
      S = { t: -1 },
      s0 = 0.94,
      lage = (t) => {
        if (S.t === t) return S;
        S.t = t;
        const n = U.uNight.value > 0.6,
          k = n ? 0 : t % per,
          hin = k < tj + warte,
          q = hin ? k : k - tj - warte,
          e = clamp((q - warte) / tj),
          w = e * e * (3 - 2 * e),
          u = hin ? w : 1 - w,
          j = Math.min(23, Math.floor(u * 24)),
          m = u * 24 - j,
          a = H[j],
          b = H[j + 1];
        S.p = a.map((v, x) => lerp(v, b[x], m));
        const st = Math.atan2(b[0] - a[0], b[2] - a[2]),
          dr = clamp((q - 0.6) / 1.8), // am Ende wenden
          wd = dr * dr * (3 - 2 * dr);
        S.r = st + (hin ? Math.PI * (1 + wd) : Math.PI * wd);
        S.v = e > 0 && e < 1 ? Math.sin(e * Math.PI) ** 0.5 : dr > 0 && dr < 1 ? 0.25 : 0;
        S.n = -Math.atan2(b[1] - a[1], hyp(b[0] - a[0], b[2] - a[2])) * (hin ? 1 : -1);
        S.f = t * (S.v > 0.3 ? 12 : 6);
        S.l = clamp((q - warte + 0.7) / 0.7) * clamp((1 - e) * 8); // Lanze gesenkt
        S.sicht = !n;
        return S;
      },
      setz = (me, t, v, x, y, z, rx = 0, ry = 0, rz = 0) => {
        const q = lage(t),
          hb = q.v * 0.07 * Math.sin(q.f),
          c = Math.cos(q.r),
          s = Math.sin(q.r);
        me.visible = q.sicht;
        me.position.set(q.p[0] + v.x + (x * c + z * s) * s0, q.p[1] + v.y + (y + hb - z * q.n) * s0, q.p[2] + v.z + (z * c - x * s) * s0);
        me.rotation.set(rx + q.n + q.v * 0.05 * Math.cos(q.f), q.r + ry, rz);
      },
      p0 = bahn(i, ctx.pic ? (zahl > 1 ? 0.24 : 0.3) : 0),
      p1 = bahn(i, 0.5),
      rot = Math.atan2(p1[0] - p0[0], p1[2] - p0[2]),
      F0 = new Frame(p0[0], p0[1], p0[2], rot),
      an = (x, y, z) => (ctx.pic ? F0.p(x * s0, y * s0, z * s0) : p0),
      sd = 11 + i * 5;
    teil(g, ctx, an(0, 0, 0), rot, (w, f) => {
      ross(w, f, c1, c2, fell, w.r === g.r ? r : rng(sd, 3));
      const q = f.sub(0, 1.66, -0.08);
      ritter(w, q, c1, c2, rng(sd, 4), { kopf: (sd + i) % 3 });
      for (const e of [-1, 1]) ast(w, f, [[e * 0.16, 1.62, -0.05, 0.1], [e * 0.4, 1.34, 0.18, 0.08], [e * 0.44, 0.95, 0.1, 0.055], [e * 0.44, 0.88, 0.26, 0.05]], 5, hex(0x9aa4ac));
    }, (me, t, dt, v) => setz(me, t, v, 0, 0, 0), sd, s0);
    for (const [z, h] of [[0.42, 0], [-0.6, 1]])
      teil(g, ctx, an(0, 1.22, z), rot, (w, f) => beine(w, f, fell, null, h), (me, t, dt, v) => {
        const q = lage(t);
        setz(me, t, v, 0, 1.22, z, q.v * 0.75 * Math.sin(q.f + (h ? 0 : 2.1)));
      }, sd + 1 + h, s0);
    teil(g, ctx, an(0.3, 1.98, 0.12), rot, (w, f) => {
      lanze(w, f, c1, c2, zahl > 1);
      ast(w, f, [[-0.05, 0.14, -0.16, 0.065], [0.05, 0, -0.1, 0.06], [0, 0, 0.12, 0.05]], 5, hex(0x9aa4ac));
    }, (me, t, dt, v) => {
      const q = lage(t);
      setz(me, t, v, 0.3, 1.98, 0.12, -1.15 * (1 - q.l), -0.24 * q.l * (zahl > 1 ? 1 : 0));
    }, sd + 3, s0);
  }
}
// ---------- Bauten ----------
// Schranke entlang x zwischen x0 und x1 bei z
function schranke(g, a0, x0, x1, z, r, c1, c2, art) {
  const n = Math.max(3, Math.round((x1 - x0) / 1.1)),
    P_ = Array.from({ length: n + 1 }, (_, i) => a0(lerp(x0, x1, i / n), z)),
    h = 1.12;
  for (let i = 0; i <= n; i++) {
    const e = P_[i];
    holz(g, () => g.box(e, 0, -0.3, 0, 0.12, h + 0.38, 0.12, art === 2 ? vary(r, PAL.wood[1], 0.1) : i % 2 ? c1 : c2));
    if (art !== 2) g.sphere(e.p(0, h + 0.13, 0), 0.08, 0.08, 0.08, GOLD, 0, 6, 4);
    if (!i) continue;
    const p = P_[i - 1],
      q = (u, v) => [lerp(p.x, e.x, u), lerp(p.y, e.y, u) + v, lerp(p.z, e.z, u)];
    if (art === 0) {
      // Tuch in schrägen Streifen, oben Balken
      for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) g.quad(q(k / 4, 0.18 + j * 0.28), q((k + 1) / 4, 0.18 + j * 0.28), q((k + 1) / 4, 0.46 + j * 0.28), q(k / 4, 0.46 + j * 0.28), (k + j) % 2 ? c1 : c2, K.solid);
    } else if (art === 1) holz(g, () => {
      for (let j = 0; j < 4; j++) balken(g, W0, q(0, 0.2 + j * 0.25), q(1, 0.2 + j * 0.25), 0.05, 0.225, (i + j) % 2 ? vary(r, c1, 0.05) : vary(r, c2, 0.05));
    });
    else for (let j = 0; j < 5; j++) for (let k = 0; k < 3; k++) g.tube(q(k / 3, 0.2 + j * 0.18 + (k % 2 ? 0.04 : -0.02)), q((k + 1) / 3, 0.2 + j * 0.18 + (k % 2 ? -0.02 : 0.04)), 0.035, vary(r, hex(0x8a6a42), 0.12), 4);
    balken(g, W0, q(0, h), q(1, h), 0.13, 0.09, art === 2 ? PAL.wood[1] : i % 2 ? c2 : c1);
  }
}
const W0 = new Frame();
// Tribüne: f Mitte der Vorderkante auf dem höchsten Boden, blickt nach +z, L lang, n Reihen. dach: 0 Tuch, 1 Türme, 2 keins
function tribuene(g, ctx, f, L, n, r, c1, c2, dach, { voll = 0.75, tc = PAL.timber[r.i(5)], wc = PAL.wood[r.i(4)] } = {}) {
  const T = n * 0.72 + 0.55, // Tiefe
    y = (i) => 0.55 + i * 0.42,
    z = (i) => -0.55 - i * 0.72,
    un = (x, zz) => ((p) => ctx.h(p[0], p[2]) - f.y - 0.3)(f.p(x, 0, zz)),
    k = Math.max(2, Math.round(L / 2.3)),
    leute = [];
  for (let i = 0; i <= k; i++) {
    const x = lerp(-L / 2 + 0.08, L / 2 - 0.08, i / k);
    for (let j = 0; j < n; j++) holz(g, () => g.box(f, x, un(x, z(j)), z(j) - 0.3, 0.13, y(j) - un(x, z(j)), 0.13, tc));
    balken(g, f, [x, 0.1, -0.35], [x, y(n - 1) - 0.15, z(n - 1) - 0.3], 0.1, 0.1, tc);
  }
  holz(g, () => {
    const tl = Math.max(1, Math.round(L / 2.6));
    for (let j = 0; j < n; j++)
      for (let t = 0; t < tl; t++) {
        const x = -L / 2 + ((t + 0.5) * L) / tl,
          w = L / tl - 0.02;
        g.box(f, x, y(j) - 0.07, z(j) + 0.02, w, 0.07, 0.34, vary(r, wc, 0.12));
        g.box(f, x, y(j) - 0.07, z(j) - 0.35, w, 0.07, 0.34, vary(r, wc, 0.12));
        g.box(f, x, y(j) + 0.34, z(j) - 0.28, w, 0.06, 0.3, vary(r, wc, 0.14)); // Sitz
        g.box(f, x, y(j) - 0.02, z(j) - 0.4, w, 0.38, 0.04, mal(vary(r, wc, 0.1), 0.75));
      }
    // Rückwand
    for (let t = 0; t < Math.round(L / 0.5); t++) g.box(f, -L / 2 + 0.25 + (t * (L - 0.5)) / Math.max(1, Math.round(L / 0.5) - 1), y(n - 1) + 0.3, -T - 0.02, 0.3, 0.75, 0.05, vary(r, wc, 0.14));
    g.box(f, 0, y(n - 1) + 1.0, -T, L, 0.09, 0.09, tc);
  });
  // Brüstung mit Wappentuch
  const nb = Math.max(2, Math.round(L / 1.15));
  for (let i = 0; i < nb; i++) {
    const x0 = -L / 2 + (i * L) / nb,
      x1 = -L / 2 + ((i + 1) * L) / nb,
      c = i % 2 ? c1 : c2,
      m = wallMap(f, x0, 0.04, x1, 0.04, 0);
    for (let j = 0; j < 2; j++) g.quad(m.at(0, 0.36 + j * 0.36, 0), m.at(L / nb, 0.36 + j * 0.36, 0), m.at(L / nb, 0.72 + j * 0.36, 0), m.at(0, 0.72 + j * 0.36, 0), c, K.solid);
    zacken(g, (u) => m.at((u * L) / nb, 0.37, 0), 3, 0.2, i % 2 ? c2 : c1, 0);
    if (i % 2) Z.wappen(g, m, L / nb / 2, 0.74, 0.42, 0.52, r, r.p(TUCH), GOLD);
  }
  holz(g, () => {
    g.box(f, 0, 1.06, 0, L + 0.1, 0.09, 0.13, tc);
    g.box(f, 0, y(0) - 0.1, 0, L, 0.1, 0.1, tc);
  });
  // Leiter an der Seite
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) holz(g, () => g.box(f, s * (L / 2 + 0.28), (y(1) * (i + 1)) / 4 - 0.06, z(0) + 0.4 - i * 0.24, 0.55, 0.06, 0.26, vary(r, wc, 0.12)));
  // Leute: vorne sitzen Dorfbewohner, dahinter Zuschauer
  const np = Math.floor(L / 0.62);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < np; i++) {
      const x = -L / 2 + 0.4 + (i * (L - 0.8)) / Math.max(1, np - 1);
      if (j === 0 && i % 3 === 1) bank(g, ...f.p(x, y(j) + 0.42, z(j) - 0.25), f.r);
      else if (r.is(voll)) leute.push([x + r.r(-0.08, 0.08), y(j) + 0.42, z(j) - 0.25]);
    }
  let oben = y(n - 1) + 1.1;
  const hv = 2.75 + n * 0.1,
    hh = dach === 1 ? hv : y(n - 1) + 2.35;
  if (dach < 2) {
    const m = Math.max(1, Math.round(L / 3.2));
    for (let i = 0; i <= m; i++) {
      const x = lerp(-L / 2 + 0.05, L / 2 - 0.05, i / m);
      holz(g, () => {
        g.box(f, x, un(x, 0), 0, 0.14, hv - un(x, 0), 0.14, i % 2 ? c1 : tc);
        g.box(f, x, un(x, -T), -T, 0.14, hh - un(x, -T), 0.14, tc);
      });
      if (dach === 0) flag(g, f, x, hv, 0.02, i % 2 ? c2 : c1, r, { h: 1.35, l: 0.95, w: 0.42 });
    }
  }
  if (dach === 0) {
    // gestreiftes Tuchdach, hinten hoch, hängt zwischen den Pfosten durch
    const N = Math.max(6, Math.round(L / 0.55)),
      q = (u, v) => f.p(lerp(-L / 2 - 0.2, L / 2 + 0.2, u), lerp(hh + 0.05, hv, v) - Math.sin(v * Math.PI) * 0.16, lerp(-T - 0.25, 0.4, v));
    for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) g.quad(q(i / N, j / 4), q((i + 1) / N, j / 4), q((i + 1) / N, (j + 1) / 4), q(i / N, (j + 1) / 4), i % 2 ? c1 : c2, K.cloth);
    zacken(g, (u) => q(u, 1), N, 0.32, (i) => (i % 2 ? c2 : c1), r.i(3));
    for (const v of [0, 1]) balken(g, f, [-L / 2 - 0.25, lerp(hh, hv - 0.05, v), lerp(-T - 0.2, 0.35, v)], [L / 2 + 0.25, lerp(hh, hv - 0.05, v), lerp(-T - 0.2, 0.35, v)], 0.09, 0.09, tc);
    oben = hh + 1.2;
  } else if (dach === 1) {
    // Reihe spitzer Hauben, die mittlere ist die Loge des Königs
    const m = Math.max(1, Math.round(L / 3.2)) | 1,
      b = L / m;
    for (let i = 0; i < m; i++) {
      const mitte = i === m >> 1,
        e = f.sub(-L / 2 + (i + 0.5) * b, hv + (mitte ? 0.55 : 0), -T / 2 + 0.1),
        H = mitte ? 2.5 : 1.5,
        a = b / 2 + 0.12,
        t = T / 2 + 0.35,
        cc = mitte ? [c1, GOLD] : i % 2 ? [c2, c1] : [c1, c2];
      if (mitte) for (const x of [-1, 1]) for (const zz of [-1, 1]) holz(g, () => g.box(f, -L / 2 + (i + 0.5) * b + x * (b / 2 - 0.05), hv - 0.4, -T / 2 + 0.1 + zz * (T / 2 - 0.05), 0.15, 1, 0.15, GOLD));
      for (const [ax, az, bx, bz] of [[-a, t, a, t], [a, t, a, -t], [a, -t, -a, -t], [-a, -t, -a, t]]) {
        const N = 6,
          q = (u, v) => ((k) => e.p(lerp(ax, bx, u) * k, v * H, lerp(az, bz, u) * k))((1 - v) * (1 - 0.3 * Math.sin(v * Math.PI)));
        for (let j = 0; j < N; j++) for (let k = 0; k < 4; k++) g.quad(q(j / N, k / 4), q((j + 1) / N, k / 4), q((j + 1) / N, (k + 1) / 4), q(j / N, (k + 1) / 4), j % 2 ? cc[0] : cc[1], K.cloth);
        zacken(g, (u) => q(u, 0), N, 0.28, (j) => (j % 2 ? cc[1] : cc[0]), mitte ? 1 : 0);
      }
      g.sphere(e.p(0, H + 0.08, 0), 0.13, 0.15, 0.13, GOLD, 0, 7, 5);
      flag(g, e, 0, H + 0.1, 0, mitte ? c1 : c2, r, { h: mitte ? 1.6 : 1.1, l: mitte ? 1.3 : 0.9, w: mitte ? 0.6 : 0.4 });
      if (mitte) {
        // Thron mit Baldachin
        const s = f.sub(-L / 2 + (i + 0.5) * b, y(n - 1), z(n - 1) - 0.1);
        g.box(s, 0, 0, -0.1, 0.8, 0.42, 0.6, c1);
        g.box(s, 0, 0.3, -0.36, 0.86, 1.15, 0.1, GOLD);
        g.box(s, 0, 0.45, -0.3, 0.66, 0.85, 0.05, c1);
        g.sphere(s.p(0, 1.52, -0.36), 0.11, 0.11, 0.11, GOLD, 0, 6, 4);
      }
      oben = Math.max(oben, hv + H + 2);
    }
  }
  if (leute.length)
    teil(g, ctx, f.p(0, 0, 0), f.r, (w, e) => {
      const q = rng(L * 100, n);
      for (const [a, b, c] of leute) zuschauer(w, e.sub(a, b, c), q);
    }, (me, t, dt, v) => {
      me.visible = U.uNight.value < 0.6;
      me.position.y = me.userData.y0 ??= me.position.y;
      me.position.y += 0.05 * Math.max(0, Math.sin(t * 0.8) - 0.55) * Math.abs(Math.sin(t * 9));
    }, 3);
  sperr(g, f.p(0, 0, -T / 2), T / 2);
  if (L > 4) for (const x of [-L * 0.3, L * 0.3]) B.haenger(g, f.p(x, dach < 2 ? hv - 0.05 : 1.2, dach < 2 ? 0.05 : 0.1), 0.25, r, 4.5);
  return f.y + oben;
}
// Stechpuppe: Pfosten mit Arm, der sich nach einem Treffer dreht
function stechpuppe(g, ctx, e, r, c1, c2) {
  const h = 2.0,
    ph = r() * 9;
  holz(g, () => {
    g.box(e, 0, -0.3, 0, 0.17, h + 0.3, 0.17, vary(r, PAL.wood[1], 0.1));
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      balken(g, e, [x * 0.65, 0.03, z * 0.65], [0, 0.75, 0], 0.09, 0.09, PAL.wood[1]);
      balken(g, e, [x * 0.8, 0.03, z * 0.8], [0, 0.03, 0], 0.12, 0.1, PAL.wood[1]);
    }
  });
  teil(g, ctx, e.p(0, h, 0), e.r + 0.4, (w, f) => {
    holz(w, () => w.box(f, 0, 0.02, 0, 2.5, 0.13, 0.13, PAL.wood[0]));
    w.cyl(f, 0, -0.06, 0, 0.13, 0.13, 0.1, 8, IRON);
    // Strohmann mit Helm
    w.cyl(f, 0, 0.12, 0, 0.2, 0.24, 0.6, 8, STROH);
    w.cyl(f, 0, 0.34, 0, 0.245, 0.245, 0.08, 8, c1, 0, false);
    dreh(w, f, [[0.13, 0.7], [0.16, 0.8], [0.15, 0.95], [0, 1.06]], 8, hex(0x9aa4ac));
    w.box(f, 0, 0.86, 0.14, 0.22, 0.035, 0.05, DARK);
    for (let i = 0; i < 6; i++) w.leaf(f.p(Math.sin(i) * 0.24, 0.16 + (i % 2) * 0.1, Math.cos(i) * 0.24), 0.2, [0, 1, 0], mal(STROH, 0.85));
    // Schild an einem Arm, Sandsack am andern
    Z.wappen(w, { at: (u, v, o) => f.p(-1.12 + u, 0.02 + v, 0.1 + o) }, 0, 0, 0.62, 0.8, rng(5, c1[0] * 99), c1, c2);
    w.tube(f.p(1.12, 0.04, 0), f.p(1.12, -0.45, 0), 0.016, SEIL, 4);
    ast(w, f, [[1.12, -0.42, 0, 0.05], [1.12, -0.55, 0, 0.13], [1.12, -0.82, 0, 0.16], [1.12, -0.98, 0, 0.07]], 7, hex(0xb59a6a));
  }, (me, t) => {
    const a = (t + ph) % 9;
    me.rotation.y = e.r + 0.4 + (6 * Math.PI * (1 - Math.exp(-1.1 * a))) / (1 - Math.exp(-9.9));
    me.rotation.z = 0.05 * Math.sin(a * 9) * Math.exp(-a);
  }, 7);
  sperr(g, e.p(0, 0, 0), 0.5);
}
// Ständer mit Lanzen und Schilden
function waffen(g, e, r, c1, c2) {
  for (const x of [-0.75, 0.75]) for (const s of [-1, 1]) balken(g, e, [x, -0.1, s * 0.38], [x, 1.3, -s * 0.06], 0.07, 0.07, PAL.wood[1]);
  balken(g, e, [-0.85, 1.2, 0], [0.85, 1.2, 0], 0.08, 0.08, PAL.wood[1]);
  for (let i = 0; i < 5; i++) {
    const x = -0.6 + i * 0.3,
      a = i % 2 ? c1 : c2;
    for (let k = 0; k < 4; k++) g.tube(e.p(x, 0.02 + k * 0.62, 0.34 - k * 0.13), e.p(x, 0.64 + k * 0.62, 0.21 - k * 0.13), 0.03, k % 2 ? a : WEISS, 4);
  }
  for (const x of [-0.5, 0.15]) Z.wappen(g, { at: (u, v, o) => e.p(x + u, 0.42 + v, 0.42 + o - v * 0.35) }, 0, 0, 0.42, 0.56, r, r.p(TUCH), GOLD);
  sperr(g, e.p(0, 0, 0), 0.7);
}
// Banner an hoher Stange mit Querholz
function wappenbanner(g, e, r, c1, c2, h = 4.2) {
  g.cyl(e, 0, -0.2, 0, 0.055, 0.035, h + 0.2, 6, PAL.wood[1]);
  g.sphere(e.p(0, h + 0.06, 0), 0.08, 0.1, 0.08, GOLD, 0, 6, 4);
  g.tube(e.p(-0.5, h - 0.3, 0.05), e.p(0.5, h - 0.3, 0.05), 0.025, GOLD, 5);
  const p = e.p(0, h - 0.3, 0.06),
    a = r.i(3);
  cloth(g, (u, v) => e.p((u - 0.5) * 0.9, h - 0.3 - v * 1.75 + (v > 0.8 ? Math.abs(u - 0.5) * (a === 1 ? -0.5 : 0.5) * (v - 0.8) * 5 : 0), 0.06), 6, 7, (i, j) => (a === 0 ? (i < 3 ? c1 : c2) : a === 1 ? ((i < 3) === (j < 3) ? c1 : c2) : j % 4 < 2 ? c1 : c2), p, (u, v) => v * 0.35);
  Z.wappen(g, { at: (u, v, o) => e.p(u, h - 1.0 + v, 0.08 + o) }, 0, 0, 0.44, 0.52, r, mal(c1, 0.8), GOLD);
  sperr(g, e.p(0, 0, 0), 0.2);
}
// Galgen mit dem Ring
function ringgalgen(g, ctx, e, r, c1) {
  const h = 3.1;
  holz(g, () => {
    g.box(e, 0, -0.3, 0, 0.18, h + 0.4, 0.18, PAL.wood[1]);
    balken(g, e, [0, h - 0.05, -0.1], [0, h - 0.05, 1.9], 0.13, 0.13, PAL.wood[1]);
    balken(g, e, [0, h - 0.9, 0], [0, h - 0.1, 0.85], 0.1, 0.1, PAL.wood[1]);
  });
  for (let i = 0; i < 5; i++) g.leaf(e.p(0, h - 0.5 + i * 0.12, 0.05), 0.35, [0, 0.3, 1], hex(0x5b8a30));
  teil(g, ctx, e.p(0, h - 0.1, 1.65), e.r, (w, f) => {
    w.tube(f.p(0, 0, 0), f.p(0, -0.65, 0), 0.012, SEIL, 3);
    w.arc({ at: (u, v, o) => f.p(o, v, u) }, 0, -0.82, 0.13, 0.18, 0, TAU, 12, -0.03, 0.03, GOLD);
    for (const s of [-1, 1]) w.quad(f.p(0, -0.62, 0), f.p(0.02, -0.66, s * 0.06), f.p(0.03, -0.98, s * 0.2), f.p(0, -0.95, s * 0.1), c1);
  }, (me, t) => {
    me.rotation.z = 0.12 * Math.sin(t * 1.7);
    me.rotation.x = 0.07 * Math.sin(t * 1.3 + 1);
  }, 4);
  sperr(g, e.p(0, 0, 0), 0.3);
}
// Zwei Kämpfer mit Schwertern umkreisen sich
function kaempfer(g, ctx, e, r, farb) {
  const s = 1.0;
  for (let i = 0; i < 2; i++) {
    const [c1, c2] = farb[i],
      S = (t) => {
        const a = t * 0.35 + i * Math.PI + Math.sin(t * 0.7) * 0.4,
          d = 0.74 + 0.22 * Math.sin(t * 1.35) ** 3;
        return [Math.sin(a) * d, Math.cos(a) * d, a + Math.PI];
      },
      an = S(0.6),
      p = e.p(an[0], 0, an[1]);
    teil(g, ctx, p, e.r + an[2], (w, f) => {
      for (const q of [-1, 1]) ast(w, f, [[q * 0.1, 0.85, 0, 0.1], [q * 0.15, 0.45, q * 0.08, 0.07], [q * 0.16, 0.08, q * 0.12, 0.055], [q * 0.16, 0.04, q * 0.12 + 0.12, 0.05]], 5, hex(0x8a949c));
      dreh(w, f, [[0.27, 0.48], [0.2, 0.85]], 8, (k, j) => (j % 4 < 2 ? c1 : c2), { qz: 0.85 });
      ritter(w, f.sub(0, 0.88, 0), c1, c2, rng(31 + i, 2), { kopf: i });
    }, (me, t, dt, v) => {
      const q = S(t),
        z = e.p(q[0], 0.03 * Math.abs(Math.sin(t * 5)), q[1]);
      me.visible = U.uNight.value < 0.6;
      me.position.set(z[0] + v.x, z[1] + v.y, z[2] + v.z);
      me.rotation.y = e.r + q[2];
    }, 40 + i, s);
    const arm = (q) => new Frame(...e.p(q[0], 0, q[1]), e.r + q[2]).p(0.24, 1.3, 0.05);
    teil(g, ctx, arm(an), e.r + an[2], (w, f) => {
      ast(w, f, [[0, 0, 0, 0.06], [0.02, -0.06, 0.26, 0.05], [0, 0, 0.44, 0.045]], 5, hex(0x9aa4ac));
      w.box(f, 0, -0.02, 0.44, 0.24, 0.04, 0.05, GOLD);
      w.hex8([[-0.03, -0.01, 0.46], [0.03, -0.01, 0.46], [0.012, -0.004, 1.35], [-0.012, -0.004, 1.35], [-0.03, 0.01, 0.46], [0.03, 0.01, 0.46], [0.012, 0.004, 1.35], [-0.012, 0.004, 1.35]].map((v) => f.p(...v)), hex(0xd6dde0));
    }, (me, t, dt, v) => {
      const q = arm(S(t));
      me.visible = U.uNight.value < 0.6;
      me.position.set(q[0] + v.x, q[1] + v.y, q[2] + v.z);
      me.rotation.set(-0.7 + 0.85 * Math.sin(t * 2.7 + i * 2.2), e.r + S(t)[2] + 0.35 * Math.sin(t * 1.9 + i), 0);
    }, 50 + i, s);
  }
}
// ---------- Platz ----------
// Wo die Bahn liegt: die Schranke läuft entlang der langen Seite
function plan(it, s) {
  const X = rahmen(it, s),
    { W, D } = X,
    fo = turnierForm(it),
    n = D < 5.5 ? 0 : clamp(Math.round((D - 5) / 2.2), 1, 4), // Reihen der Tribüne
    T = n ? n * 0.72 + 0.55 : 0,
    zb = n ? -D / 2 + T + 2.45 : D < 4.4 ? 0 : -D / 2 + 2.4;
  return { ...X, fo, n, T, zb, rx: Math.max(1.3, W / 2 - 0.5), rk: clamp(Math.min(W, D) * 0.27, 1.25, 4.6) };
}
const vorn = (it, ctx) => {
  const w = toPath(it, ctx),
    quer = it.w < it.d * 0.98;
  // Vorderseite ist immer eine lange Seite, die nähere zum Weg
  if (!quer) return w ? (w.s === 0 || w.s === 2 ? w.s : w.z > 0 ? 0 : 2) : 0;
  return w ? (w.s === 1 || w.s === 3 ? w.s : w.x > 0 ? 1 : 3) : 1;
};
export function turnier(it, ctx) {
  const { g, R, r, F, W, D, auf, top } = wiese(it, ctx, 842, it.vs ?? vorn(it, ctx)),
    X = plan(it, seite(it)),
    { fo, n, T, zb, rx, rk } = X,
    fi = R(3).i(FARBEN.length),
    A = it.fc ? FARBEN[it.fc - 1] : FARBEN[fi],
    C = FARBEN[(FARBEN.indexOf(A) + 1 + R(4).i(FARBEN.length - 1)) % FARBEN.length],
    [c1, c2] = A,
    pl = plaetze(W, D),
    hoch = (x0, x1, z0, z1) => F.y + grund(ctx, F, x0, x1, z0, z1).hi;
  top(F.y + 3);
  const tri = (x, L, z, k, a, dach, o) => {
    const q = F.sub(x, 0, z, a),
      t = k * 0.72 + 0.55,
      s = Math.abs(Math.cos(a)) > 0.5 ? Math.sign(Math.cos(a)) : 0,
      sx = s ? 0 : Math.sign(Math.sin(a));
    q.y = s ? hoch(x - L / 2, x + L / 2, z - s * t, z) : hoch(x - sx * t, x, z - L / 2, z + L / 2);
    top(tribuene(g, ctx, q, L, k, r, c1, c2, dach, o));
    if (s) pl.eck(x - L / 2 - 0.5, x + L / 2 + 0.5, z - s * t, z + s * 0.2);
    else pl.eck(x - sx * t, x + sx * 0.2, z - L / 2 - 0.5, z + L / 2 + 0.5);
  };
  if (fo === 'kampf') {
    // runder Kampfring
    const z = n ? clamp(-D / 2 + T + rk + 0.55, -D / 2, D / 2 - rk - 0.2) : 0,
      e = auf(0, z),
      m = Math.max(10, Math.round(rk * 5)),
      art = R(6).i(3),
      q = (i, y) => ((p) => [p[0], ctx.h(p[0], p[2]) + y, p[2]])(F.p(Math.sin((i / m) * TAU) * rk, 0, z + Math.cos((i / m) * TAU) * rk));
    pl.kreis(0, z, rk + 0.3);
    for (let i = 0; i < m; i++) {
      const tor = i === 0 || i === m - 1; // vorn offen
      balken(g, W0, q(i, -0.3), q(i, 1.15), 0.12, 0.12, i % 2 ? c1 : c2);
      g.sphere(q(i, 1.2), 0.08, 0.08, 0.08, GOLD, 0, 6, 4);
      if (tor && i) continue;
      if (i === 0) continue;
      if (art === 0) for (const y of [0.55, 1.0]) g.tube(q(i, y), q(i + 1, y), 0.03, y > 0.9 ? c1 : WEISS, 5);
      else if (art === 1) {
        balken(g, W0, q(i, 1.0), q(i + 1, 1.0), 0.08, 0.1, c1);
        for (let k = 0; k < 2; k++) balken(g, W0, q(i, k ? 0.2 : 0.95), q(i + 1, k ? 0.95 : 0.2), 0.05, 0.07, c2);
      } else {
        const a = (u, v) => q(i + u, 1.02 - v * 0.62);
        for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) g.quad(a(k / 2, j / 2), a((k + 1) / 2, j / 2), a((k + 1) / 2, (j + 1) / 2), a(k / 2, (j + 1) / 2), (k + j + i) % 2 ? c1 : c2);
        balken(g, W0, q(i, 1.03), q(i + 1, 1.03), 0.07, 0.07, GOLD);
      }
    }
    for (let i = 0; i < 16; i++) g.leaf(e.p(r.r(-1, 1) * rk * 0.6, 0.03, r.r(-1, 1) * rk * 0.6), 0.3, [0, 1, 0.2], vary(r, hex(0xc9ad72), 0.15));
    kaempfer(g, ctx, e, r, [A, C]);
    if (n) tri(0, clamp(W * 0.62, 2.4, 13), -D / 2 + T, n, 0, R(7).i(2));
    // Wimpel über dem Ring
    if (rk > 2) {
      const mm = 5,
        M_ = e.p(0, 4.6 + rk * 0.3, 0);
      for (let i = 0; i < mm; i++) {
        const w = ((i + 0.5) / mm) * TAU,
          p = ((v) => new Frame(v[0], ctx.h(v[0], v[2]), v[2], F.r))(F.p(Math.sin(w) * (rk + 0.35), 0, z + Math.cos(w) * (rk + 0.35)));
        g.cyl(p, 0, -0.2, 0, 0.06, 0.04, 3.8, 6, i % 2 ? c1 : c2);
        g.sphere(p.p(0, 3.65, 0), 0.08, 0.08, 0.08, GOLD, 0, 6, 4);
        bunting(g, p.p(0, 3.5, 0), ((v) => [v[0], ctx.h(v[0], v[2]) + 3.5, v[2]])(F.p(Math.sin(w + TAU / mm) * (rk + 0.35), 0, z + Math.cos(w + TAU / mm) * (rk + 0.35))), r, [c1, c2, GOLD]);
      }
      top(M_[1]);
    }
  } else {
    // Tjostbahn
    const x1 = rx - (W > 9 ? 1.6 : 0.2),
      art = fo === 'ring' ? 2 : R(6).i(2);
    pl.eck(-W / 2, W / 2, zb - 2, zb + 2);
    if (fo === 'ring') {
      const e = auf(W > 7 ? -W * 0.06 : 0, zb - 1.55);
      ringgalgen(g, ctx, e, r, c1);
      schranke(g, (x, z) => auf(x, z), -x1, x1, zb + 1.5, r, c1, c2, 2);
    } else schranke(g, (x, z) => auf(x, z), -x1, x1, zb, r, c1, c2, art);
    if (W > 6.5) {
      const L = Math.min(rx * 2 - 1.6, 19),
        zl = fo === 'ring' ? [zb + 0.1] : [zb + 1.12, zb - 1.12];
      reiter(g, ctx, r, L, zl.length, (i, u) => ((p) => [p[0], ctx.h(p[0], p[2]), p[2]])(F.p(lerp(-L / 2, L / 2, i ? 1 - u : u), 0, zl[i])), [A, C], fo === 'ring' ? 6 : 4);
      // Wappenpfeiler an den Enden
      if (W > 10)
        for (const s of [-1, 1])
          for (const z of [zb - 1.75, zb + 1.75]) wappenbanner(g, auf(s * (rx + 0.1), z), r, s > 0 ? c1 : C[0], s > 0 ? c2 : C[1], 3.7);
    } else {
      // kleiner Übungsplatz
      stechpuppe(g, ctx, auf((fo === 'ring' ? W * 0.28 : 0) + r.r(-0.12, 0.12) * W, zb + (D > 4 ? 1.4 : 0.9)), r, c1, c2);
      const k = auf((r.is(0.5) ? 1 : -1) * (W / 2 - 0.35), zb - 0.75, r.r(-0.5, 0.5));
      mini[r.p(['barrel', 'crate', 'sack'])](g, k, r);
    }
    if (n) {
      const L = clamp(W * (fo === 'ring' ? 0.42 : 0.64), 2.4, 15);
      if (fo === 'ring') {
        // Heuwagen und Ballen statt Tribüne
        tri(-W / 2 + L / 2 + 0.6, L, -D / 2 + T, n, 0, 2, { voll: 0.6 });
        const w = auf(W / 2 - 2, -D / 2 + 1, 0);
        if (W > 9) {
          wagen(g, w, r);
          heuhaufen(g, Z.gross(w.sub(0, 0.72, 0), 0.8), r);
          pl.eck(W / 2 - 3.6, W / 2 - 0.3, -D / 2, -D / 2 + 2);
        }
      } else tri(0, L, -D / 2 + T, n, 0, fo === 'koenig' ? 1 : 0);
    }
  }
  // Gegenüber, wenn Platz ist
  const zv = fo === 'kampf' ? (n ? -D / 2 + T + 2 * rk + 1 : rk + 0.5) : zb + 2.1,
    frei = D / 2 - zv;
  if (frei > 4.6 && fo !== 'ring') tri(W > 12 ? -W * 0.18 : 0, clamp(W * 0.34, 2.4, 7), zv + (fo === 'kampf' ? 0.3 : 0.5), 1 + (frei > 8), Math.PI, 2, { voll: 0.6 });
  // Zelte an den Ecken
  const zn = clamp(Math.round((W * Math.max(0, frei - 1)) / 14 + (W > 9 && D > 7 ? 1 : 0)), 0, 7);
  let nz = 0;
  for (let i = 0; i < 40 && nz < zn; i++) {
    const rad = r.r(0.95, clamp(frei * 0.32, 1, 1.75)),
      z = i < 2 ? D / 2 - rad - 0.6 : r.r(zv + rad + 0.4, D / 2 - rad - 0.4),
      x = i < 2 ? (i ? -1 : 1) * (W / 2 - rad - 0.7) : r.r(-W / 2 + rad + 0.7, W / 2 - rad - 0.7);
    if (!pl.frei(x, z, rad + 0.35) || (i < 28 && Math.abs(x) < W * 0.24)) continue; // die Mitte bleibt frei für den Blick
    pl.kreis(x, z, rad + 0.7);
    const cc = nz === 0 ? A : nz === 1 ? C : FARBEN[r.i(7)];
    const e = auf(x, z, Math.atan2(-x * 0.7, zb - z) + r.r(-0.3, 0.3));
    top(zelt(g, ctx, e, rad, r, cc[0], cc[1], { eckig: r.is(0.3) ? 8 : 0 }));
    const p = e.sub(rad * 0.75, 0, rad + 0.55);
    if (r.is(0.6)) Z.wappen(g, { at: (u, v, o) => e.p(-0.75 + u, 0.42 + v, rad + 0.35 + o - v * 0.4) }, 0, 0, 0.44, 0.6, r, cc[0], cc[1]);
    if (r.is(0.5)) mini[r.p(['barrel', 'crate', 'sack'])](g, p, r);
    nz++;
  }
  const setz = (a, b, fn, m = 24, wo = [-W / 2, W / 2, zv, D / 2]) => {
    const p = pl.such(r, a, b, wo, m);
    if (p) fn(auf(p[0], p[1], r.r(-0.4, 0.4)));
    return p;
  };
  if (fo !== 'ring' || W > 6.5) if (W > 6.5) setz(1.3, 1.3, (e) => stechpuppe(g, ctx, e, r, C[0], C[1]));
  setz(1, 0.6, (e) => waffen(g, e, r, c1, c2));
  const fl = W * D,
    K_ = [(e) => mini.bench(g, e, r), (e) => heuhaufen(g, Z.gross(e, 0.65), r), (e) => { mini.barrel(g, e, r); mini.sack(g, e.sub(0.6, 0, 0.15), r); }, (e) => wappenbanner(g, e, r, ...FARBEN[r.i(7)]), (e) => { mini.table(g, e, r); for (const s of [-1, 1]) bank(g, ...e.p(0.3 * s, 0.48, s * 0.62), e.r + (s > 0 ? Math.PI : 0), true); }];
  for (let i = 0; i < Math.min(9, fl / 30); i++) setz(0.95, 0.75, K_[(i + (it.seed % 5)) % 5]);
  // Wimpel am Eingang
  if (W > 8 && D > 8) {
    const a = auf(-1.5, D / 2 - 0.2),
      b = auf(1.5, D / 2 - 0.2);
    if (pl.frei(0, D / 2 - 0.3, 1.5, 0.2)) {
      for (const e of [a, b]) {
        g.cyl(e, 0, -0.2, 0, 0.07, 0.05, 3.5, 6, c1);
        g.sphere(e.p(0, 3.36, 0), 0.09, 0.11, 0.09, GOLD, 0, 6, 4);
        B.haenger(g, e.p(0, 2.3, 0.1), 0.1, r, 3.4);
      }
      bunting(g, a.p(0, 3.2, 0), b.p(0, 3.2, 0), r, [c1, c2, GOLD]);
    }
  }
  if (!g.out.lamps.length) laterne(g, auf(W / 2 - 0.25, D / 2 - 0.25, -2.4), r, 2.1);
  platz(g, 'stand', F.p(-W * 0.2, 0, zv + 0.4), F.r + Math.PI);
  if (W > 8) platz(g, 'stand', F.p(W * 0.22, 0, zv + 0.4), F.r + Math.PI);
  return g;
}
// Leiterwagen
function wagen(g, e, r) {
  const c = vary(r, PAL.wood[1], 0.1);
  for (const x of [-0.85, 0.85]) for (const s of [-1, 1]) mini.wheel(g, e.sub(x, 0, s * 0.72), r, 0.42);
  g.box(e, 0, 0.62, 0, 2.6, 0.1, 1.15, c);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) balken(g, e, [-1.2 + i * 0.4, 0.68, s * 0.55], [-1.25 + i * 0.42, 1.25, s * 0.75], 0.05, 0.05, c);
    balken(g, e, [-1.35, 1.22, s * 0.74], [1.35, 1.22, s * 0.74], 0.07, 0.07, c);
  }
  balken(g, e, [-1.3, 0.62, 0], [-2.3, 0.15, 0], 0.09, 0.09, c);
  sperr(g, e.p(0, 0, 0), 1.2);
}
// Sand auf der Bahn, kurzes Gras ringsum
export function turnierBoden(it, { c1, poly }) {
  const { F, W, D, zb, rx, rk, fo, n, T } = plan(it, seite(it));
  poly(c1, flaeche(F, [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]]), 'rgb(0,100,0)');
  if (fo === 'kampf') {
    const z = n ? clamp(-D / 2 + T + rk + 0.55, -D / 2, D / 2 - rk - 0.2) : 0;
    poly(c1, kreis(F, 0, z, rk), 'rgb(150,70,0)');
    poly(c1, kreis(F, 0, z, rk * 0.75), 'rgb(50,20,0)');
  } else {
    const b = (h, x) => flaeche(F, Array.from({ length: 28 }, (_, i) => ((a) => [Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.35 * x, zb + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5 * h])((i / 28) * TAU)));
    poly(c1, b(2, rx), 'rgb(110,60,0)');
    poly(c1, b(1.6, rx - 0.4), 'rgb(80,30,0)');
  }
  if (D / 2 - zb > 4) poly(c1, flaeche(F, [[-0.8, zb + 2], [0.8, zb + 2], [0.8, D / 2], [-0.8, D / 2]]), 'rgb(80,60,0)');
}
