// Gauklerlager: großes Zirkuszelt, Wagenburg ums Feuer oder ein Seil hoch über dem Platz. Überall Lampions
import { P, PAL, IRON, GOLD, DARK, M, K, B, Z, G, U, Frame, wallMap, lerp, clamp, hyp, TAU, vary, mixc, hex, rng, ast, dreh, holz, balken, mal, TUCH, LEINEN, SEIL, WEISS, LEDER, HAUT, GLUT, zacken, bank, platz, sperr, lampe, flag, bunting, toPath, mini, cloth, zelt, teil, wiese, seite, rahmen, flaeche, kreis, form, kette, lampion, lagerfeuer, gross } from './wunder-teile.js';
import { FOOT, LEICHT } from './util.js';
import { plaetze } from './werk-teile.js';
Object.assign(FOOT, { gauklerlager: 2 });
Object.assign(LEICHT, { gauklerlager: 1 });
export const GAUKLER = { zelt: 'Zirkuszelt', wagen: 'Wagenburg', seil: 'Seiltanz' };
export const gauklerForm = (it) => form(it, GAUKLER, rng(it.seed, 844, 2));
const PAARE = [
  [hex(0xc23b2e), WEISS],
  [hex(0x2f6d8f), hex(0xe8b040)],
  [hex(0x6a3f7c), hex(0xe8a03a)],
  [hex(0x2f7a6a), hex(0xf0dcb0)],
  [hex(0xc8663a), hex(0x2a4a5a)],
  [hex(0xb03a5a), hex(0xf0d890)],
];
// ---------- Wagen ----------
// Länge 3,2 entlang x, offene Seite nach +z, Tür am Ende +x. art: 0 Tonne aus Tuch, 1 mit Erker, 2 mit Türmchen, 3 Bühne zum Ausklappen
export function wohnwagen(g, ctx, e, r, art, c1, c2, { rauch = true, stufen = true } = {}) {
  const L = 1.6,
    h = 0.86,
    tief = 0.8,
    au = r.is(0.7) ? GOLD : c2,
    wc = PAL.wood[r.i(4)],
    tc = mal(c1, 0.55);
  for (const x of [-L * 0.62, L * 0.62]) {
    const R = x < 0 ? 0.42 : 0.52;
    for (const s of [-1, 1]) {
      mini.wheel(g, e.sub(x, 0, s * (tief + 0.02)), r, R);
      g.cyl({ p: (u, v, w) => e.p(x + u, R + w, s * (tief + 0.09) + v) }, 0, 0, 0, 0.08, 0.05, 0.05, 7, au);
    }
    balken(g, e, [x, R, -tief], [x, R, tief], 0.09, 0.09, tc);
    g.box(e, x, R, 0, 0.16, h - R, 0.9, tc);
  }
  holz(g, () => {
    g.box(e, 0, h - 0.1, 0, 2 * L + 0.1, 0.13, 2 * tief - 0.18, tc);
    for (const s of [-1, 1]) balken(g, e, [-L, h - 0.1, s * 0.28], [-L - 1.05, 0.12, s * 0.2], 0.07, 0.07, wc);
  });
  const H = art === 0 ? 0.62 : 1.62,
    d0 = tief - 0.14,
    d1 = tief + (art === 0 ? 0.1 : 0.03),
    P_ = (x, v, z) => e.p(x * (1 + 0.03 * v), h + v * H, z * lerp(d0, d1, v)), // Wände leicht ausgestellt
    n = 11,
    brett = (a, b, k, c) => {
      const o = (p, q, t) => p.map((v, j) => lerp(v, q[j], t));
      for (let i = 0; i < k; i++) {
        const u = o(a, b, i / k),
          v = o(a, b, (i + 0.95) / k),
          s = Math.abs(a[2] - b[2]) < 0.1 ? [0, 0, Math.sign(a[2]) * 0.05] : [Math.sign(a[0]) * 0.05, 0, 0],
          q = (p, y, m) => ((w) => (m ? e.p(...((l) => [l[0] + s[0], l[1], l[2] + s[2]])([p[0] * (1 + 0.03 * y), h + y * H, p[2] * lerp(d0, d1, y)])) : w))(P_(p[0], y, p[2]));
        holz(g, () => g.hex8([q(u, 0), q(v, 0), q(v, 1), q(u, 1), q(u, 0, 1), q(v, 0, 1), q(v, 1, 1), q(u, 1, 1)], vary(r, i % 2 ? c : mal(c, 1.1), 0.05)));
      }
    };
  const klappe = art === 3;
  brett([-L, 0, -1], [L, 0, -1], n, c1);
  if (!klappe) brett([-L, 0, 1], [L, 0, 1], n, c1);
  for (const s of [-1, 1]) if (!(klappe && s > 0)) brett([s * L, 0, -1], [s * L, 0, 1], 6, c1);
  // Leisten in Gold
  for (const x of [-L, L]) for (const z of [-1, 1]) g.tube(P_(x * 1.01, 0, z * 1.05), P_(x * 1.01, 1, z * 1.03), 0.05, au, 5);
  for (const y of art === 0 ? [0.02, 0.98] : [0.02, 0.36, 0.98]) for (const z of [-1, 1]) if (!(klappe && z > 0 && y > 0.1)) g.tube(P_(-L, y, z * 1.06), P_(L, y, z * 1.06), 0.028, au, 4);
  let top = h + H;
  const m = wallMap(e, -L, d1 + 0.02, L, d1 + 0.02, h),
    mb = wallMap(e, L, -d1 - 0.02, -L, -d1 - 0.02, h);
  if (art === 0) {
    // Tuch über gebogenen Latten
    const N = 9,
      M_ = 8,
      q = (u, a, k = 1) => e.p(u * (L + 0.18), h + H - 0.12 + Math.sin(a) * 1.28 * k, Math.cos(a) * (d1 + 0.12) * k),
      gr = r.p([hex(0x5a7a48), hex(0xd8c49a), c2, hex(0xb08a5a)]);
    for (let i = 0; i < M_; i++) for (let j = 0; j < N; j++) g.quad(q(-1 + (2 * i) / M_, (j / N) * Math.PI), q(-1 + (2 * (i + 1)) / M_, (j / N) * Math.PI), q(-1 + (2 * (i + 1)) / M_, ((j + 1) / N) * Math.PI), q(-1 + (2 * i) / M_, ((j + 1) / N) * Math.PI), vary(r, i % 2 ? gr : mal(gr, 0.93), 0.03), K.cloth);
    for (const u of [-1, -0.33, 0.33, 1]) for (let j = 0; j < N; j++) g.tube(q(u, (j / N) * Math.PI, 1.015), q(u, ((j + 1) / N) * Math.PI, 1.015), 0.028, u * u === 1 ? au : wc, 4);
    for (const s of [-1, 1]) for (let j = 0; j < N; j++) g.quad(q(s * 0.95, 0, 0.1), q(s * 0.95, (j / N) * Math.PI, 0.99), q(s * 0.95, ((j + 1) / N) * Math.PI, 0.99), q(s * 0.95, Math.PI, 0.1), s > 0 ? mal(c1, 0.9) : gr);
    for (const s of [-1, 1]) zacken(g, (u) => e.p(lerp(-L - 0.18, L + 0.18, u) * s, h + H - 0.1, s * (d1 + 0.13)), 11, 0.16, (i) => (i % 2 ? c1 : au), 1);
    top = h + H + 1.2;
    P.win(g, { at: (u, v, o) => e.p(-L * 0.96 - o, h + H + v, u) }, 0, 0.1, 0.45, 0.45, r, { kind: 'round', frame: au });
  } else {
    if (!klappe) {
      const us = art === 1 ? [L * 1.0] : [L * 0.55, L * 1.45];
      for (const u of us) P.win(g, m, u, 0.66, 0.5, 0.66, r, { frame: au, paint: c2, box: true, kind: 'arch', sh: 0.02 });
      if (art === 1) {
        // Erker mit eigenem Dächlein
        const f = e.sub(L * 0.02, h + 0.56, d1 + 0.02);
        holz(g, () => {
          for (const x of [-0.5, 0.5]) g.box(f, x, 0, 0.2, 0.07, 0.95, 0.07, au);
          g.box(f, 0, -0.08, 0.13, 1.16, 0.1, 0.34, tc);
        });
        for (let i = 0; i < 3; i++) B.schein(g, f, -0.32 + i * 0.32, 0.14, 0.19, 0.26, 0.66, hex(0xffcf7a));
        for (let i = 0; i < 4; i++) g.hex8([[-0.62, 0.92, 0.42], [0.62, 0.92, 0.42], [0.55, 1.12, -0.02], [-0.55, 1.12, -0.02], [-0.62, 0.97, 0.44], [0.62, 0.97, 0.44], [0.55, 1.17, 0], [-0.55, 1.17, 0]].map((p) => f.p(p[0] * (i % 2 ? 1 : 0.98), p[1], p[2])), c2);
        for (let i = 0; i < 10; i++) g.leaf(f.p(r.r(-0.5, 0.5), 0.05, 0.38 + r() * 0.06), 0.17, [0, 0.6, 0.8], r.is(0.5) ? r.p([hex(0xe05a4a), hex(0xf2c04a), hex(0xe88ab0)]) : hex(0x5a8a34));
      }
      P.win(g, mb, L * 1.1, 0.7, 0.45, 0.6, r, { frame: au, paint: c2, kind: 'arch', sh: 0.02 });
    } else {
      // Bühne: Klappe liegt waagerecht, Vorhang und bunte Kulisse dahinter
      holz(g, () => {
        for (let i = 0; i < 6; i++) g.box(e, 0, h - 0.02, d1 + 0.1 + i * 0.19, 2 * L * 0.98, 0.06, 0.18, vary(r, wc, 0.12));
        for (const x of [-L * 0.85, L * 0.85]) balken(g, e, [x, h, d1 + 1.05], [x, -0.1, d1 + 1.05], 0.08, 0.08, tc);
      });
      for (let i = 0; i < 10; i++) g.quad(e.p(-L + 0.1 + i * 0.3, h + 0.02, -d0 + 0.12), e.p(-L + 0.1 + (i + 1) * 0.3, h + 0.02, -d0 + 0.12), e.p(-L + 0.1 + (i + 1) * 0.3, h + H, -d1 + 0.12), e.p(-L + 0.1 + i * 0.3, h + H, -d1 + 0.12), hex(0x5f9fc0));
      const b = wallMap(e, -L + 0.1, -d1 + 0.2, L - 0.1, -d1 + 0.2, h);
      for (let i = 0; i < 4; i++) g.arc(b, 0.4 + i * 0.75, 0.05, 0, 0.55 - (i % 2) * 0.12, 0, Math.PI, 7, 0, 0.03, i % 2 ? hex(0x6f9a48) : hex(0x55803a));
      g.arc(b, 2.3, 1.15, 0, 0.17, 0, TAU, 9, 0, 0.03, GOLD);
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
          const q = (u, v) => e.p(s * (L - 0.05 - u * (0.72 - 0.42 * Math.sin(Math.min(1, v * 1.3) * Math.PI * 0.6))), h + H * (1 - v), d1 - 0.02 + 0.05 * Math.sin(u * 14));
          g.quad(q(i / 4, k / 4), q((i + 1) / 4, k / 4), q((i + 1) / 4, (k + 1) / 4), q(i / 4, (k + 1) / 4), i % 2 ? c2 : mal(c2, 0.85), K.cloth);
        }
      zacken(g, (u) => e.p(lerp(-L, L, u), h + H, d1 + 0.05), 11, 0.3, (i) => (i % 2 ? c2 : au), 1);
      for (const x of [-0.9, 0, 0.9]) B.haenger(g, e.p(x, h + H, d1 - 0.1), 0.1, r, x ? 0 : 3.8, 0.7);
      ball(g, e.p(0.75, h + 0.24, d1 + 0.55), 0.2, c1, c2);
    }
    // gewölbtes Dach mit Überstand
    const N = 9,
      hb = art === 2 ? 0.34 : 0.5,
      q = (t) => [Math.cos(t * Math.PI) * (d1 + 0.22), h + H - 0.03 + Math.sin(t * Math.PI) * hb];
    for (let i = 0; i < N; i++) {
      const a = q(i / N),
        b = q((i + 1) / N);
      for (let k = 0; k < 4; k++) {
        const u0 = lerp(-L - 0.25, L + 0.25, k / 4),
          u1 = lerp(-L - 0.25, L + 0.25, (k + 1) / 4);
        g.hex8([[u0, a[1], a[0]], [u1, a[1], a[0]], [u1, b[1], b[0]], [u0, b[1], b[0]], [u0, a[1] + 0.05, a[0]], [u1, a[1] + 0.05, a[0]], [u1, b[1] + 0.05, b[0]], [u0, b[1] + 0.05, b[0]]].map((v) => e.p(...v)), vary(r, c2, 0.05));
      }
      for (const s of [-1, 1]) g.quad(e.p(s * L * 1.02, h + H - 0.04, a[0] * 0.86), e.p(s * L * 1.02, h + H - 0.04, b[0] * 0.86), e.p(s * L * 1.02, b[1], b[0] * 0.86), e.p(s * L * 1.02, a[1], a[0] * 0.86), c1);
    }
    for (const s of [-1, 1]) zacken(g, (u) => e.p(lerp(-L - 0.2, L + 0.2, u) * s, h + H - 0.01, s * (d1 + 0.21)), 13, 0.15, (i) => (i % 2 ? au : c1), art === 1 ? 1 : 0);
    top = h + H + hb;
    if (art === 2) {
      // kleiner Ausguck mit Zwiebelhaube
      const f = e.sub(-L * 0.42, h + H + 0.2, 0);
      for (let i = 0; i < 6; i++) {
        const w = (i / 6) * TAU;
        g.quad(f.p(Math.sin(w) * 0.44, 0, Math.cos(w) * 0.44), f.p(Math.sin(w + 1.047) * 0.44, 0, Math.cos(w + 1.047) * 0.44), f.p(Math.sin(w + 1.047) * 0.44, 0.75, Math.cos(w + 1.047) * 0.44), f.p(Math.sin(w) * 0.44, 0.75, Math.cos(w) * 0.44), i % 2 ? c1 : mal(c1, 1.12));
        const s = f.sub(Math.sin(w + 0.52) * 0.39, 0.3, Math.cos(w + 0.52) * 0.39, w + 0.52);
        B.schein(g, s, 0, 0, 0, 0.17, 0.3, hex(0xffcf7a));
      }
      dreh(g, f, [[0.6, 0.7], [0.62, 0.78], [0.5, 1.0], [0.52, 1.15], [0.3, 1.42], [0.08, 1.62], [0.03, 1.85], [0, 1.95]], 10, (i, j) => (j % 2 ? c2 : mal(c2, 0.86)));
      g.sphere(f.p(0, 1.97, 0), 0.08, 0.08, 0.08, GOLD, 0, 6, 4);
      flag(g, f, 0, 1.95, 0, c1, r, { h: 0.7, l: 0.7, w: 0.3 });
      top = h + H + 2.9;
    }
    if (rauch) {
      const x = L * 0.55;
      g.cyl(e, x, h + H + 0.2, -0.32, 0.07, 0.07, 0.75, 7, IRON);
      dreh(g, e, [[0.14, h + H + 0.93], [0, h + H + 1.08]], 7, IRON, { x, z: -0.32 });
      g.out.smoke.push(e.p(x, h + H + 1.1, -0.32));
      top = Math.max(top, h + H + 1.1);
    }
  }
  // Tür am Ende mit Treppchen
  const t = e.sub(L * 1.03 + 0.05, h, 0, Math.PI / 2);
  if (!klappe && art) {
    g.box(t, 0, 0.02, 0, 0.66, 1.38, 0.05, c2);
    for (const v of [0.12, 0.72]) g.box(t, 0, v, 0.03, 0.46, 0.42, 0.03, mal(c2, 0.8));
    B.schein(g, t, 0, 1.18, 0.02, 0.22, 0.16);
  } else if (!art)
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const q = (u, v) => t.p(s * (0.36 - u * 0.36 * (1 - 0.7 * v)), 1.5 - v * 1.4, 0.03);
      g.quad(q(0, k / 3), q(1, k / 3), q(1, (k + 1) / 3), q(0, (k + 1) / 3), c2, K.cloth);
    }
  if (stufen && !klappe) {
    holz(g, () => {
      for (let i = 0; i < 3; i++) g.box(t, 0, -0.26 * (i + 1), 0.16 + i * 0.22, 0.62, 0.05, 0.23, vary(r, wc, 0.12));
      for (const u of [-0.3, 0.3]) balken(g, t, [u, -0.1, 0.03], [u, -h, 0.72], 0.05, 0.12, tc);
    });
  }
  P.lantern(g, { at: (u, v, o) => t.p(u, v, o) }, 0.5, 1.15, r);
  sperr(g, e.p(-0.6, 0, 0), 1);
  sperr(g, e.p(0.6, 0, 0), 1);
  return e.y + top;
}
// Bunter Ball
function ball(g, p, R, c1, c2) {
  const f = new Frame(p[0], p[1], p[2], 0.6),
    N = 8;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < 5; j++) {
      const q = (a, b) => f.p(Math.sin((a / N) * TAU) * Math.sin((b / 5) * Math.PI) * R, Math.cos((b / 5) * Math.PI) * R, Math.cos((a / N) * TAU) * Math.sin((b / 5) * Math.PI) * R);
      g.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), i % 2 ? c1 : c2, 0, p);
    }
}
// ---------- Gaukler ----------
// Figur mit Rautenkleid und Schellenkappe. arme: Hände [x, y, z] links und rechts, beine: Schrittweite
function gaukler(g, f, r, c1, c2, { arme = [[-0.35, 0.95, 0.2], [0.35, 0.95, 0.2]], beine = 0.05, hut = 0 } = {}) {
  for (const s of [-1, 1]) {
    ast(g, f, [[s * 0.09, 0.78, 0, 0.09], [s * 0.11, 0.42, s * beine * 0.6 + 0.02, 0.065], [s * 0.1, 0.08, s * beine, 0.05]], 6, s > 0 ? c1 : c2);
    ast(g, f, [[s * 0.1, 0.05, s * beine - 0.05, 0.05], [s * 0.1, 0.05, s * beine + 0.12, 0.045], [s * 0.1, 0.12, s * beine + 0.2, 0.015]], 5, s > 0 ? c2 : c1);
  }
  dreh(g, f, [[0.24, 0.66], [0.17, 0.84], [0.14, 0.92], [0.2, 1.16], [0.16, 1.27], [0.06, 1.32]], 8, (i, j) => ((i + (j >> 1)) % 2 ? c1 : c2), { qz: 0.78 });
  // Halskrause
  for (let j = 0; j < 10; j++) g.quad(f.p(0, 1.3, 0), ...[0, 0.5, 1].map((k) => f.p(Math.sin(((j + k) / 10) * TAU) * (k === 0.5 ? 0.25 : 0.17), k === 0.5 ? 1.23 : 1.27, Math.cos(((j + k) / 10) * TAU) * (k === 0.5 ? 0.22 : 0.15))), WEISS);
  g.sphere(f.p(0, 1.44, 0.01), 0.115, 0.135, 0.115, vary(r, r.p(HAUT), 0.05), 0, 7, 5);
  if (hut === 0)
    for (const s of [-1, 0, 1]) {
      ast(g, f, [[s * 0.03, 1.5, -0.02, 0.09], [s * 0.15, 1.66, -0.02 - (s ? 0 : 0.12), 0.055], [s * 0.27, 1.58, 0.02 - (s ? 0 : 0.24), 0.014]], 5, s > 0 ? c1 : s ? c2 : mixc(c1, c2, 0.5));
      g.sphere(f.p(s * 0.28, 1.56, 0.02 - (s ? 0 : 0.25)), 0.03, 0.03, 0.03, GOLD, 0, 5, 3);
    }
  else g.cyl(f, 0, 1.53, 0, 0.12, 0.02, 0.32, 7, c2);
  arme.forEach((a, i) => {
    const s = i ? 1 : -1;
    ast(g, f, [[s * 0.18, 1.18, 0, 0.065], [(s * 0.26 + a[0]) * 0.55, (1.1 + a[1]) * 0.48, a[2] * 0.35 - 0.02, 0.055], [...a, 0.042]], 5, i ? c1 : c2);
    g.sphere(f.p(...a), 0.05, 0.05, 0.05, HAUT[0], 0, 5, 3);
  });
}
// Jongleur: fünf Bälle, nachts brennende Fackeln
function jongleur(g, ctx, e, r, c1, c2) {
  gaukler(g, e, r, c1, c2, { arme: [[-0.3, 0.98, 0.3], [0.3, 0.98, 0.3]], beine: 0.08 });
  sperr(g, e.p(0, 0, 0), 0.35);
  const n = 5,
    ort = (t, i) => {
      const a = (t * 0.85 + i / n) % 1,
        w = a < 0.75 ? a / 0.75 : (a - 0.75) / 0.25,
        s = Math.floor(t * 0.85 + i / n) % 2 ? 1 : -1;
      return a < 0.75 ? [s * lerp(-0.3, 0.3, w), 1.02 + 4 * w * (1 - w) * 1.35, 0.32] : [s * lerp(0.3, 0.24, w), 1.02 - Math.sin(w * Math.PI) * 0.1, 0.32];
    };
  for (let i = 0; i < n; i++) {
    const f0 = ort(3.3, i);
    teil(g, ctx, e.p(...f0), e.r, (w, f) => {
      w.sphere(f.p(0, 0, 0), 0.075, 0.075, 0.075, i % 2 ? c1 : i ? c2 : GOLD, i % 2 ? 0 : K.fire, 7, 5);
    }, (me, t, dt, v) => {
      const q = e.p(...ort(t, i));
      me.position.set(q[0] + v.x, q[1] + v.y, q[2] + v.z);
    }, i);
  }
}
// Feuerspucker: nachts lodert es auf
function spucker(g, ctx, e, r, c1, c2) {
  gaukler(g, e, r, c1, c2, { arme: [[-0.38, 0.8, 0.05], [0.24, 1.42, 0.42]], beine: 0.12, hut: 1 });
  sperr(g, e.p(0, 0, 0), 0.35);
  g.tube(e.p(0.24, 1.36, 0.42), e.p(0.2, 1.62, 0.5), 0.02, PAL.wood[1], 4);
  for (let i = 0; i < 4; i++) g.leaf(e.p(0.2, 1.66 + i * 0.03, 0.51), 0.15, [0, 1, 0], GLUT[i % 3], K.fire);
  if (ctx.pic) return;
  teil(g, ctx, e.p(0, 1.44, 0.14), e.r, (w, f) => {
    const q = rng(9, 4);
    for (let i = 0; i < 26; i++) {
      const t = i / 26;
      w.leaf(f.p(q.r(-1, 1) * t * 0.3, 0.1 * t + t * t * 0.45 + q.r(-1, 1) * t * 0.25, 0.1 + t * 1.5), 0.12 + t * 0.38, [0, 0.7, 0.6], t < 0.35 ? GLUT[2] : t < 0.7 ? GLUT[0] : GLUT[1], K.fire);
    }
  }, (me, t) => {
    const a = (t * 0.22) % 1,
      k = a < 0.14 ? Math.sin((a / 0.14) * Math.PI) : 0;
    me.visible = k > 0.05;
    me.scale.set(0.5 + k * 0.5, 0.5 + k * 0.5, 0.15 + k * 0.85);
    me.rotation.z = Math.sin(t * 21) * 0.1;
  }, 5);
}
// Hohes Seil zwischen a und b, darauf jemand mit Balancierstange
function hochseil(g, ctx, a, b, H, r, c1, c2, sonne) {
  const rich = Math.atan2(b.x - a.x, b.z - a.z),
    T = [a, b].map((e, i) => {
      const f = new Frame(e.x, e.y, e.z, rich + (i ? Math.PI : 0)), // +z zeigt zum anderen Mast
        h = Math.max(a.y, b.y) + H - e.y;
      for (let k = 0; k < 7; k++) g.tube(f.p(0, k ? (k * h) / 7 : -0.3, 0), f.p(0, ((k + 1) * h) / 7, 0), 0.1 - k * 0.006, k % 2 ? c1 : c2, 8);
      holz(g, () => {
        g.box(f, 0, h - 0.08, 0.12, 0.85, 0.08, 0.8, PAL.wood[0]);
        for (const s of [-1, 1]) balken(g, f, [s * 0.32, h - 0.08, 0.38], [0, h - 0.7, 0.05], 0.06, 0.06, PAL.wood[1]);
      });
      for (const s of [-0.17, 0.17]) g.tube(f.p(s, 0, -0.32), f.p(s, h + 0.6, -0.14), 0.025, PAL.wood[1], 4);
      for (let y = 0.3; y < h; y += 0.32) g.tube(f.p(-0.17, y, -0.32 + (y / h) * 0.15), f.p(0.17, y, -0.32 + (y / h) * 0.15), 0.018, PAL.wood[0], 4);
      g.tube(f.p(0, h, 0), f.p(0, h + 1.15, 0), 0.05, c1, 6);
      flag(g, f, 0, h + 1.1, 0, i ? c2 : c1, r, { h: 0.9, l: 1, w: 0.45 });
      for (const s of [-1, 1]) {
        const p = f.p(s * 1.1, 0, -0.85),
          y = ctx.h(p[0], p[2]);
        g.tube(f.p(0, h - 0.2, 0), [p[0], y + 0.05, p[2]], 0.014, SEIL, 3);
        g.tube([p[0], y - 0.1, p[2]], [p[0], y + 0.2, p[2]], 0.035, PAL.wood[1], 4);
      }
      sperr(g, f.p(0, 0, -0.1), 0.4);
      return f.p(0, h + 0.02, 0.3);
    }),
    L = hyp(T[1][0] - T[0][0], T[1][2] - T[0][2]),
    q = (t, last = 0) => [lerp(T[0][0], T[1][0], t), T[0][1] - Math.sin(Math.PI * t) * L * 0.028, lerp(T[0][2], T[1][2], t)];
  for (let i = 0; i < 10; i++) g.tube(q(i / 10), q((i + 1) / 10), 0.022, SEIL, 4);
  const v0 = 0.42,
    dauer = L / v0 + 3,
    lage = (t) => {
      const k = (t % (2 * dauer)) / dauer,
        hin = k < 1,
        s = Math.min(1, ((hin ? k : k - 1) * dauer * v0) / L);
      return [hin ? s : 1 - s, hin, s < 1];
    },
    p0 = q(0.42);
  teil(g, ctx, p0, rich, (w, f) => {
    gaukler(w, f, rng(3, 7), c1, c2, { arme: sonne ? [[-0.45, 1.05, 0.05], [0.34, 1.3, 0.12]] : [[-0.36, 0.98, 0.16], [0.36, 0.98, 0.16]], beine: 0.14, hut: 1 });
    if (sonne) {
      // Schirm in der Hand
      w.tube(f.p(0.34, 1.2, 0.12), f.p(0.42, 2.0, 0.12), 0.014, PAL.wood[1], 4);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU,
          b = ((i + 1) / 10) * TAU,
          z = (o, R, y) => f.p(0.42 + Math.sin(o) * R, y, 0.12 + Math.cos(o) * R);
        w.quad(z(a, 0.03, 2.05), z(b, 0.03, 2.05), z(b, 0.34, 1.97), z(a, 0.34, 1.97), i % 2 ? c1 : WEISS);
        w.quad(z(a, 0.34, 1.97), z(b, 0.34, 1.97), z(b, 0.55, 1.78), z(a, 0.55, 1.78), i % 2 ? c1 : WEISS);
      }
    } else for (let i = 0; i < 6; i++) w.tube(f.p(-1.5 + i * 0.5, 0.97 - Math.abs(i - 2.5) * Math.abs(i - 2.5) * 0.02, 0.18), f.p(-1 + i * 0.5, 0.97 - Math.abs(i - 1.5) * Math.abs(i - 1.5) * 0.02, 0.18), 0.018, i % 2 ? c2 : c1, 4);
  }, (me, t, dt, v) => {
    const [s, hin, geht] = lage(t),
      z = q(s);
    me.position.set(z[0] + v.x, z[1] + v.y + (geht ? 0.03 * Math.abs(Math.sin(t * 3.4)) : 0), z[2] + v.z);
    const w = rich + (hin ? 0 : Math.PI),
      d = ((w - me.rotation.y + 9.42478) % TAU) - Math.PI;
    me.rotation.y += d * Math.min(1, dt * 2.5);
    me.rotation.z = 0.09 * Math.sin(t * 1.5) + 0.05 * Math.sin(t * 3.7);
  }, 6);
  return Math.max(T[0][1], T[1][1]) + 2.2;
}
// ---------- Zirkuszelt ----------
// Zwei Masten, langes Dach dazwischen, A halbe Länge, R halbe Tiefe
function zirkus(g, ctx, e, A, R, r, c1, c2) {
  const s = Math.max(0, A - R),
    U_ = TAU * R + 4 * s,
    n = Math.max(14, Math.round(U_ / 1.5) * 2),
    H = clamp(R * 0.62, 1.8, 2.7),
    T = H + R * r.r(0.95, 1.25) + 0.4,
    // Umriss nach Länge, beginnt vorn in der Mitte
    um = (t, k = 0) => {
      let l = (((t % 1) + 1) % 1) * U_;
      const Q = R + k;
      if (l < s) return [l, Q];
      l -= s;
      if (l < Math.PI * R) return [s + Math.sin(l / R) * Q, Math.cos(l / R) * Q];
      l -= Math.PI * R;
      if (l < 2 * s) return [s - l, -Q];
      l -= 2 * s;
      if (l < Math.PI * R) return [-s - Math.sin(l / R) * Q, -Math.cos(l / R) * Q];
      return [-s + (l - Math.PI * R), Q];
    },
    c = (j) => (j % 2 ? c2 : c1),
    first = (x) => T - (s ? (1 - (clamp(x, -s, s) / s) ** 2) * Math.min(0.9, s * 0.3) : 0),
    dach = (t, v) => {
      const [x, z] = um(t, 0.32 * (1 - v)),
        m = clamp(x, -s, s),
        k = v ** 1.0;
      return e.p(lerp(x, m, k), lerp(H, first(m), v ** 1.45), lerp(z, 0, k) + (v > 0.99 ? Math.sign(z || 1) * 0.04 : 0));
    },
    un = (p) => ctx.h(p[0], p[2]);
  const tor = 1.1 / U_;
  for (let j = 0; j < n; j++) {
    for (let k = 0; k < 7; k++) g.quad(dach((j - 0.5) / n, k / 7), dach((j + 0.5) / n, k / 7), dach((j + 0.5) / n, (k + 1) / 7), dach((j - 0.5) / n, (k + 1) / 7), k === 0 ? mal(c(j), 0.94) : c(j), K.cloth);
    // Wand
    const a = (j - 0.5) / n,
      b = (j + 0.5) / n,
      nah = (t) => Math.abs(((t + 0.5) % 1) - 0.5) < tor;
    if (nah(a) && nah(b)) continue;
    const q = (t, v) => ((p) => [p[0], lerp(e.y + H, un(p) - 0.03, v), p[2]])(e.p(um(t, -0.06 - v * -0.08)[0], 0, um(t, -0.06 + v * 0.08)[1])),
      a0 = nah(a) ? tor : a,
      b0 = nah(b) ? -tor : b;
    for (let k = 0; k < 2; k++) g.quad(q(a0, (k + 1) / 2), q(b0, (k + 1) / 2), q(b0, k / 2), q(a0, k / 2), mal(c(j + 1), j % 2 ? 1 : 0.93), K.cloth);
  }
  zacken(g, (u) => dach(u - 0.5 / n, 0), n, 0.34, (j) => c(j + 1), 1);
  // Masten mit Knauf und Fahne
  for (const x of s > 0.4 ? [-s, s] : [0]) {
    const f = e.sub(x, 0, 0);
    dreh(g, f, [[0.14, T - 0.15], [0.17, T], [0.07, T + 0.12], [0.06, T + 0.5], [0.14, T + 0.62], [0, T + 0.78]], 8, GOLD);
    flag(g, f, 0, T + 0.6, 0, x > 0 ? c1 : c2, r, { h: 1.3, l: 1.35, w: 0.6 });
  }
  if (s > 0.4) bunting(g, e.p(-s, T + 0.7, 0), e.p(s, T + 0.7, 0), r, [c1, c2, GOLD]);
  // Seile
  const m = Math.round(n * 0.6);
  for (let j = 0; j < m; j++) {
    const t = (j + 0.5) / m,
      p = e.p(...((z) => [z[0], 0, z[1]])(um(t, 1.15))),
      y = un(p);
    if (Math.abs(((t + 0.5) % 1) - 0.5) < tor * 1.6) continue;
    g.tube(dach(t, 0), [p[0], y + 0.06, p[2]], 0.012, SEIL, 3);
    g.tube([p[0], y - 0.08, p[2]], [p[0], y + 0.18, p[2]], 0.03, PAL.wood[1], 4);
  }
  // Eingang mit Vordach, dahinter warmes Licht
  const v = e.sub(0, 0, R),
    hv = H - 0.05;
  for (const x of [-0.95, 0.95]) {
    const p = v.p(x, 0, 1.35),
      y = un(p) - v.y;
    for (let k = 0; k < 5; k++) g.tube(v.p(x, lerp(y - 0.1, hv, k / 5), 1.35), v.p(x, lerp(y - 0.1, hv, (k + 1) / 5), 1.35), 0.05, k % 2 ? c1 : WEISS, 6);
    g.sphere(v.p(x, hv + 0.1, 1.35), 0.09, 0.09, 0.09, GOLD, 0, 6, 4);
    for (let k = 0; k < 4; k++) {
      const q = (u, w) => v.p(Math.sign(x) * (1.02 - u * 0.62 * (1 - 0.8 * Math.sin(Math.min(1, w * 1.2) * 1.9))), hv - w * (hv - y - 0.1), 0.05 + u * 0.14);
      g.quad(q(0, k / 4), q(1, k / 4), q(1, (k + 1) / 4), q(0, (k + 1) / 4), mal(c1, 0.9), K.cloth);
    }
  }
  for (let i = 0; i < 6; i++) g.quad(v.p(-1.05 + i * 0.35, hv + 0.35, 0.1), v.p(-0.7 + i * 0.35, hv + 0.35, 0.1), v.p(-0.7 + i * 0.35, hv, 1.42), v.p(-1.05 + i * 0.35, hv, 1.42), i % 2 ? c1 : c2, K.cloth);
  zacken(g, (u) => v.p(lerp(-1.05, 1.05, u), hv, 1.42), 6, 0.26, (i) => (i % 2 ? c2 : c1), 1);
  g.quad(v.p(-0.95, 0.03, -0.3), v.p(0.95, 0.03, -0.3), v.p(0.95, 0.04, 1.2), v.p(-0.95, 0.04, 1.2), mal(c1, 0.7));
  B.haenger(g, v.p(0, hv + 0.05, 1.2), 0.05, r, 4.6);
  // drinnen Manege und Bänke, durch den Eingang zu sehen
  g.arc({ at: (a, b, o) => e.p(a, 0.02 + o, b) }, 0, 0, R * 0.42, R * 0.5, 0, TAU, 16, 0, 0.3, c2);
  g.cyl(e, 0, -0.02, 0, R * 0.44, R * 0.44, 0.06, 16, hex(0xd0b07a));
  B.haenger(g, e.p(0, H + 0.3, R * 0.2), 0.3, r, R + 2.4, 1.3);
  for (let i = -1; i < 2; i++) sperr(g, e.p(i * s, 0, 0), R * 0.95);
  return e.y + T + 2;
}
// Kleine runde Bühne mit Vorhang
function podest(g, e, r, c1, c2) {
  holz(g, () => {
    g.cyl(e, 0, -0.1, 0, 1.0, 1.0, 0.5, 14, c1);
    g.cyl(e, 0, 0.4, 0, 1.06, 1.06, 0.07, 14, PAL.wood[0]);
  });
  for (let i = 0; i < 14; i++) if (i % 2) g.sphere(e.p(Math.sin((i / 14) * TAU) * 1.0, 0.18, Math.cos((i / 14) * TAU) * 1.0), 0.09, 0.09, 0.09, GOLD, 0, 5, 4);
  ball(g, e.p(0.5, 0.67, 0.2), 0.2, c2, WEISS);
  // Keulen und Ringe
  for (let i = 0; i < 3; i++) ast(g, e.sub(-0.5 + i * 0.12, 0.47, -0.3 + i * 0.2, i), [[0, 0.03, 0, 0.03], [0, 0.06, 0.2, 0.06], [0, 0.03, 0.42, 0.018]], 5, i % 2 ? c1 : c2);
  sperr(g, e.p(0, 0, 0), 1.05);
}
export function gauklerlager(it, ctx) {
  const weg = toPath(it, ctx),
    { g, R, r, F, W, D, auf, top } = wiese(it, ctx, 844, it.vs ?? (weg ? weg.s : 0)),
    fo = gauklerForm(it),
    A = PAARE[R(3).i(6)],
    C = PAARE[(PAARE.indexOf(A) + 1 + R(4).i(5)) % 6],
    [c1, c2] = A,
    pl = plaetze(W, D),
    eng = Math.min(W, D),
    farben = [c1, c2, C[0], C[1], GOLD],
    mast = (x, z, h, a = 0) => {
      const e = auf(x, z, a);
      for (let k = 0; k < 5; k++) g.tube(e.p(0, k ? (k * h) / 5 : -0.25, 0), e.p(0, ((k + 1) * h) / 5, 0), 0.06 - k * 0.004, k % 2 ? c1 : WEISS, 6);
      g.sphere(e.p(0, h + 0.05, 0), 0.09, 0.1, 0.09, GOLD, 0, 6, 4);
      sperr(g, e.p(0, 0, 0), 0.2);
      return e.p(0, h - 0.05, 0);
    },
    licht = (a, b, s = 1) => kette(g, a, b, r, { cols: farben, s, R: g.out.lamps.length > 10 ? 0 : 2.6 }),
    wagen = (x, z, a, art, c = r.p([A, C, r.p(PAARE)]), o) => {
      const e = auf(x, z, a);
      top(wohnwagen(g, ctx, e, r, art, c[0], c[1], o));
      pl.kreis(x + Math.cos(a) * 0.8, z - Math.sin(a) * 0.8, 1.15);
      pl.kreis(x - Math.cos(a) * 0.8, z + Math.sin(a) * 0.8, 1.15);
      return e;
    };
  top(F.y + 2.5);
  if (eng < 5.2) {
    // nur ein Zelt oder ein Wagen am Feuer
    const lang = Math.max(W, D);
    if (lang > 4 && eng > 2.9) {
      const q = W >= D;
      const e = wagen(q ? -W / 2 + 2.4 : 0, q ? -D / 2 + 1.1 : -D / 2 + 1.6, q ? 0 : r.r(-0.2, 0.2), r.i(3), A, { stufen: q && W > 5 });
      lagerfeuer(g, auf(q ? W / 2 - 1.3 : 0, D / 2 - 1.1, 0), r, { s: 0.8, sitz: q ? [1.6] : [1.9], kessel: false });
      const m = mast(W / 2 - 0.2, D / 2 - 0.2, 2.7);
      licht(e.p(1.2, 2.5, 0.8), m, 0.85);
    } else {
      const s = clamp(eng * 0.3, 0.72, 1.3);
      top(zelt(g, ctx, auf(-W * 0.08, -D / 2 + s + 0.25, 0.25), s, r, c1, c2, { H: 1.5 }));
      lagerfeuer(g, auf(W * 0.2, D / 2 - 0.62, 0), r, { s: 0.6, sitz: [], kessel: false });
      const a = mast(-W / 2 + 0.12, D / 2 - 0.15, 2.0),
        b = mast(W / 2 - 0.12, D / 2 - 0.15, 2.0);
      licht(a, b, 0.7);
    }
    return g;
  }
  let feuer = [0, D * 0.2];
  if (fo === 'zelt') {
    const RR = clamp(Math.min(D * 0.3, W * 0.26), 1.5, 4.4),
      AA = clamp(W * 0.36, RR, 7),
      z = -D / 2 + RR + 0.8,
      e = auf(0, z);
    top(zirkus(g, ctx, e, AA, RR, r, c1, c2));
    pl.eck(-AA - 0.6, AA + 0.6, -D / 2, z + RR + 1.5);
    const vz = z + RR + 1.4,
      frei = D / 2 - vz;
    feuer = frei > 2.6 ? [W * 0.27 * (r.is(0.5) ? 1 : -1), vz + frei * 0.55] : null;
    if (feuer) {
      lagerfeuer(g, auf(...feuer), r, { sitz: [0.5, 2.6, 4.7], kessel: r.is(0.6) });
      pl.kreis(...feuer, 1.9);
    }
    // Lampions vom Eingang zu Masten vorn
    const h = e.p(0, 2.4, RR + 1.3);
    for (const s of [-1, 1]) {
      const m = mast(s * (W / 2 - 0.4), D / 2 - 0.35, 3.1);
      licht(e.p(s * 0.95, 2.35, RR + 1.35), m);
    }
    const n = clamp(Math.round((frei - 2) * W * 0.045), 0, 5);
    for (let i = 0, k = 0; i < 40 && k < n; i++) {
      const a = r.p([0, 0.25, -0.25, Math.PI / 2, -Math.PI / 2]),
        q = Math.abs(Math.cos(a)) > 0.5,
        x = r.r(-1, 1) * (W / 2 - (q ? 2.7 : 1.2)),
        zz = r.r(vz + 1.3, D / 2 - (q ? 1.2 : 2.7));
      if (zz > D / 2 - 1.1 || !pl.frei(x, zz, q ? 2 : 1.1, q ? 1.1 : 2)) continue;
      wagen(x, zz, x > 0 ? (q ? a : -Math.PI / 2) : q ? a : Math.PI / 2, (k + r.i(2)) % 4);
      k++;
    }
  } else if (fo === 'wagen') {
    feuer = [0, 0];
    const rx = W / 2 - 1.35,
      rz = D / 2 - 1.35,
      um = Math.PI * (3 * (rx + rz) - Math.sqrt((3 * rx + rz) * (rx + 3 * rz))),
      n = clamp(Math.floor(um / 5.6), 2, 8),
      G_ = [];
    const o = r.i(4);
    for (let i = 0; i < n; i++) {
      // vorn bleibt eine Lücke
      const w = Math.PI + ((i - (n - 1) / 2) / n) * TAU * 0.84,
        x = Math.sin(w) * rx,
        z = Math.cos(w) * rz,
        a = Math.atan2(Math.cos(w) * rx, -Math.sin(w) * rz); // Richtung des Rings
      const e = wagen(x, z, Math.atan2(-x / rx / rx, -z / rz / rz), (i + o) % 4, PAARE[(PAARE.indexOf(A) + i * 5) % 6], { rauch: i % 2 === 0 });
      G_.push(e.p(0, 2.75, 0.5));
    }
    lagerfeuer(g, auf(0, 0), r, { s: eng > 9 ? 1.25 : 0.95, sitz: eng > 8 ? [0.2, 1.25, 2.3, 3.35, 4.4, 5.45] : [0.9, 3.0, 5.1] });
    pl.kreis(0, 0, 2);
    // Ketten von Wagen zu Wagen, dazu eine zum Mast
    if (eng > 7.5) {
      const m = mast(-1.7, 1.9 + (D > 11 ? 0.6 : 0), 4.4);
      top(m[1] + 0.5);
      for (const [i, p] of G_.entries()) if (i % 2 === 0 || n < 5) licht(m, p);
    } else for (let i = 1; i < G_.length; i++) licht(G_[i - 1], G_[i]);
  } else {
    const L = clamp(W - 2.6, 3, 14),
      z = -D * 0.06,
      H = clamp(L * 0.42, 2.7, 5.2) * r.r(0.9, 1.1);
    top(hochseil(g, ctx, auf(-L / 2, z), auf(L / 2, z), H, r, c1, c2, r.is(0.5)));
    pl.eck(-L / 2 - 1, -L / 2 + 0.7, z - 1.2, z + 1.2);
    pl.eck(L / 2 - 0.7, L / 2 + 1, z - 1.2, z + 1.2);
    // Fangtuch unter dem Seil
    if (L > 5) {
      const t = auf(0, z),
        a = Math.min(1.9, L * 0.2),
        q = (u, v) => t.p(lerp(-a, a, u), 0.95 - Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.45, lerp(-1, 1, v));
      for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) g.quad(q(i / 8, j / 5), q((i + 1) / 8, j / 5), q((i + 1) / 8, (j + 1) / 5), q(i / 8, (j + 1) / 5), (i + j) % 2 ? c1 : c2, K.cloth);
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1], [0.5, 0], [0.5, 1]]) g.tube(t.p(lerp(-a, a, u), -0.2, lerp(-1, 1, v)), t.p(lerp(-a, a, u), 1.0, lerp(-1, 1, v)), 0.05, PAL.wood[1], 5);
      pl.eck(-a - 0.3, a + 0.3, z - 1.3, z + 1.3);
      sperr(g, t.p(0, 0, 0), 1.2);
    }
    const hi = z - 1.4 + D / 2; // Platz hinten
    let k = 0;
    if (hi > 2.2)
      for (let i = 0; i < 30 && k < clamp(Math.round(W / 4.5), 1, 5); i++) {
        const zelt_ = (k + (it.seed % 2)) % 2,
          s = r.r(0.95, clamp(hi * 0.36, 1, 1.6)),
          x = r.r(-1, 1) * (W / 2 - (zelt_ ? s + 0.7 : 2.7)),
          zz = -D / 2 + (zelt_ ? s + 0.7 : 1.15);
        if (!pl.frei(x, zz, zelt_ ? s + 0.2 : 1.9, zelt_ ? s : 1)) continue;
        if (zelt_) {
          const c = r.is(0.5) ? A : C;
          top(zelt(g, ctx, auf(x, zz, r.r(-0.3, 0.3)), s, r, c[0], c[1], { eckig: r.is(0.3) ? 6 : 0 }));
          pl.kreis(x, zz, s + 0.5);
        } else wagen(x, zz, 0, r.i(4));
        k++;
      }
    const vz = z + 1.4;
    feuer = D / 2 - vz > 2.6 ? [W * 0.3 * (r.is(0.5) ? 1 : -1), D / 2 - 1.6] : null;
    if (feuer) {
      lagerfeuer(g, auf(...feuer), r, { sitz: [1.2, 3.1, 5.0], kessel: r.is(0.5) });
      pl.kreis(...feuer, 1.9);
    }
    const a = mast(-W / 2 + 0.3, D / 2 - 0.3, 3),
      b = mast(W / 2 - 0.3, D / 2 - 0.3, 3);
    licht(a, b);
    if (D > 8) {
      licht(a, auf(-L / 2, z).p(0, H * 0.75, 0));
      licht(b, auf(L / 2, z).p(0, H * 0.75, 0));
    }
  }
  // ---------- Leute und Kram auf freien Stellen ----------
  const setz = (a, b, fn, wo) => {
    const p = pl.such(r, a, b, wo, 26);
    if (p) fn(auf(p[0], p[1], Math.atan2(-p[0] * 0.3, D / 2 - p[1]) + r.r(-0.3, 0.3)));
  };
  const vorn = [-W / 2, W / 2, -D * 0.1, D / 2];
  setz(0.75, 0.75, (e) => jongleur(g, ctx, e, r, ...C), vorn);
  if (W * D > 90) setz(0.8, 1, (e) => spucker(g, ctx, e, r, ...A), vorn);
  if (W * D > 70) setz(1.15, 1.15, (e) => podest(g, e, r, ...A), vorn);
  if (W * D > 110) setz(0.8, 1.6, (e) => (Z.pferd(g, e, 0.86, r.p([hex(0xe2dccf), hex(0x8a5a34), hex(0x4a3a30)]), r, { pose: 0, decke: c1 }), sperr(g, e.p(0, 0, 0), 0.9)));
  const KR = [(e) => mini.barrel(g, e, r), (e) => mini.crate(g, e, r), (e) => mini.bench(g, e, r), (e) => { mini.sack(g, e, r); ball(g, e.p(0.5, 0.2, 0.1), 0.2, c1, c2); }, (e) => { mini.table(g, e, r); for (const s of [-1, 1]) bank(g, ...e.p(0.3 * s, 0.48, s * 0.62), e.r + (s > 0 ? Math.PI : 0), true); }, (e) => {
    // Trommel und Laute
    g.cyl(e, 0, 0, 0, 0.26, 0.26, 0.5, 10, c1);
    g.cyl(e, 0, 0.5, 0, 0.27, 0.27, 0.03, 10, WEISS);
    for (let i = 0; i < 8; i++) g.tube(e.p(Math.sin(i * 0.785) * 0.27, i % 2 ? 0.03 : 0.48, Math.cos(i * 0.785) * 0.27), e.p(Math.sin((i + 1) * 0.785) * 0.27, i % 2 ? 0.48 : 0.03, Math.cos((i + 1) * 0.785) * 0.27), 0.014, GOLD, 3);
  }];
  for (let i = 0; i < Math.min(9, (W * D) / 24); i++) setz(0.7, 0.6, KR[(i + (it.seed % 6)) % 6]);
  if (feuer) platz(g, 'stand', F.p(feuer[0] - 2.2, 0, feuer[1] + 0.8), F.r + 1.5);
  platz(g, 'stand', F.p(W * 0.1, 0, D / 2 - 0.6), F.r + Math.PI);
  return g;
}
// Zertretenes Gras, blanke Erde ums Feuer
export function gauklerBoden(it, { c1, poly }) {
  const { F, W, D } = rahmen(it, seite(it)),
    fo = gauklerForm(it);
  poly(c1, flaeche(F, [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]]), 'rgb(0,90,0)');
  const [z, a, b] = fo === 'wagen' ? [0, W * 0.28, D * 0.28] : fo === 'zelt' ? [D * 0.24, W * 0.36, D * 0.2] : [D * 0.1, W * 0.36, D * 0.3];
  for (const k of [1, 0.8, 0.55]) poly(c1, kreis(F, 0, z, a * k, b * k), 'rgb(45,20,0)');
}
