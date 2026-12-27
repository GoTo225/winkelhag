// Wasser am Platz: Marktbrunnen in fünf Bauarten, Ziehbrunnen, Waschplatz.
import { hex, vary, rng, lerp, clamp, TAU, mixc } from './util.js';
import { roof, pyramid } from './build2.js';
import * as Z from './zierde-teile.js';
const { Frame, K, P, PAL, IRON, GOLD, dreh, ast, balken, holz, steinig, mal, pfosten } = Z;
export const BRUNNEN = [['figur', 'Figur'], ['schalen', 'Schalen'], ['saeule', 'Säule'], ['turm', 'Turm'], ['becken', 'Becken']],
  ZIEH = [['dach', 'Dach'], ['haspel', 'Haube'], ['rund', 'Rundes Dach'], ['schwengel', 'Schwengel'], ['eisen', 'Bogen']],
  WASCH = [['trog', 'Trog'], ['haus', 'Waschhaus'], ['treppe', 'Becken'], ['bottich', 'Bottiche']];
// ---------- Becken ----------
// Grundriss als Halbmesser je Winkel: rund, Vierpass, Achteck, Quadrat mit runden Seiten
const FORM = {
  rund: () => 1,
  pass: (a) => 0.9 + 0.13 * Math.abs(Math.cos(2 * a)) ** 0.6,
  acht: (a) => P.eck(a, 8) * 0.96,
  sechs: (a) => P.eck(a, 6) * 0.95,
  stern: (a) => 0.93 + 0.07 * Math.cos(8 * a),
};
function becken(g, f, R, h, form, c, r, { tief = 0, y = 0, voll = 0.72, relief = 1, wand = 0.24 } = {}) {
  const F = FORM[form],
    rad = (a) => R * F(a),
    m = Z.schweif(f, R, rad, y),
    n = form === 'acht' ? 8 : form === 'sechs' ? 6 : 0;
  rad.R = R;
  if (n) {
    // Platten mit Relief zwischen Eckpfeilern
    for (const [i, w] of Z.ecken(f, R * 1.0, n, y).entries()) {
      steinig(g, () => {
        g.hx(w, 0, w.L, tief - 0.1, h - 0.02, -wand, 0, P.stoneC(r, c, 0.5));
        g.hx(w, 0.06, w.L - 0.06, 0, h * 0.18, 0, 0.055, P.stoneC(r, c, 0.4));
        g.hx(w, 0.06, w.L - 0.06, h * 0.84, h * 0.97, 0, 0.05, P.stoneC(r, c, 0.4));
      });
      const p = w.at(0, 0, 0);
      dreh(g, new Frame(p[0], p[1], p[2], 0), [[0.13, tief], [0.13, h * 0.16], [0.095, h * 0.22], [0.085, h * 0.78], [0.13, h * 0.86], [0.13, h]], 8, vary(r, c, 0.08));
      if (relief && w.L > 0.7) {
        if ((i + relief) % 2) Z.wappen(g, { at: (u, v, o) => w.at(u, v, o) }, w.L / 2, h * 0.52, Math.min(0.42, w.L * 0.5), h * 0.52, r, r.p([PAL.paint[r.i(7)], mal(c, 1.12)]), r.is(0.5) ? GOLD : mal(c, 1.25));
        else {
          g.arc(w, w.L / 2, h * 0.5, h * 0.13, h * 0.2, 0, TAU, 10, 0, 0.04, mal(c, 1.15));
          for (let k = 0; k < 6; k++) g.arc(w, w.L / 2 + Math.cos((k / 6) * TAU) * h * 0.075, h * 0.5 + Math.sin((k / 6) * TAU) * h * 0.075, 0.004, h * 0.04, 0, TAU, 5, 0, 0.045, mal(c, 1.1));
        }
      }
    }
  } else {
    P.stone(g, m, m.L, tief - 0.15, h - 0.1, [], c, r, { t: wand, seg: 0.6, len: 0.44, row: 0.24, rough: 0.5 });
    const N = Math.round(m.L / 0.5);
    for (let i = 0; i < N; i++) g.brick(m, (m.L * i) / N, (m.L * (i + 1)) / N, tief - 0.1, 0.12, -0.1, 0.08, P.stoneC(r, c, 0.6));
  }
  // Rand aus Decksteinen
  const N = Math.max(12, Math.round(m.L / 0.52));
  for (let i = 0; i < N; i++) g.brick(m, (m.L * i) / N, (m.L * (i + 1)) / N, h - 0.1, h + 0.03 + r() * 0.008, -wand - 0.1, 0.09 + r() * 0.012, P.stoneC(r, c, 0.55));
  // Innenseite und Wasser
  dreh(g, f, [[R - wand - 0.02, y + h - 0.05], [R - wand - 0.03, y + h * 0.3]], 24, hex(0x3f5f5c), { rad: F });
  Z.wasser(g, f, y + h * voll, R - wand * 0.4, r, { rad });
  return { rad, y: y + h * voll, rand: y + h };
}
// Wasserspeier: Löwenmaul mit Rohr. Gibt die Mündung zurück
function speier(g, f, x, y, z, a, r, c, k = 0, l = 0.26) {
  const F = f.sub(x, y, z, a);
  if (k === 0) {
    // Maske
    g.sphere(F.p(0, 0, 0.02), 0.12, 0.13, 0.08, c, 0, 9, 6);
    for (let i = 0; i < 9; i++) {
      const b = (i / 9) * TAU;
      ast(g, F, [[Math.sin(b) * 0.09, Math.cos(b) * 0.1, 0.01, 0.045], [Math.sin(b) * 0.17, Math.cos(b) * 0.18, 0, 0.012]], 4, mal(c, i % 2 ? 0.85 : 1.05));
    }
    g.sphere(F.p(0, -0.03, 0.1), 0.055, 0.045, 0.05, mal(c, 1.1), 0, 6, 4);
    for (const e of [-0.045, 0.045]) g.sphere(F.p(e, 0.04, 0.085), 0.016, 0.016, 0.012, P.DARK, 0, 4, 3);
  } else {
    g.cyl({ p: (u, v, w) => F.p(u, w, v) }, 0, 0, 0, 0.1, 0.085, 0.03, 9, c);
  }
  g.tube(F.p(0, -0.05, 0.08), F.p(0, -0.07, l), 0.026, IRON, 6);
  g.tube(F.p(0, -0.07, l - 0.01), F.p(0, -0.07, l + 0.03), 0.034, GOLD, 6);
  return F.p(0, -0.08, l + 0.04);
}
// Figur oben auf dem Brunnen
const FIGUR = [
  { kl: 'ruestung', kopf: 'helm', re: [0.3, 1.2, 0.2], li: [-0.28, 1.0, 0.18], a: 'fahne', b: 'schild', mantel: 1 },
  { kl: 'rock', kopf: 'bart', re: [0.42, 1.3, 0.12], li: [-0.24, 0.95, 0.12], a: 'dreizack', mantel: 1 },
  { kl: 'robe', kopf: 'haube', re: [0.38, 1.62, 0.16], li: [-0.26, 1.05, 0.2], a: 'waage', b: 'schwert0' },
  { kl: 'robe', kopf: 'krone', re: [0.33, 1.25, 0.2], li: [-0.24, 1.08, 0.2], a: 'schwert', b: 'buch', mantel: 1 },
  { kl: 'robe', kopf: 'haube', re: [0.22, 1.12, 0.24], li: [-0.3, 1.02, 0.14], a: 'krug', b: 'kranz' },
  { kl: 'rock', kopf: 'hut', re: [0.14, 1.12, 0.26], li: [-0.28, 1.14, 0.22], a: 'laute' },
  { kl: 'ruestung', kopf: 'krone', re: [0.24, 1.05, 0.2], li: [-0.3, 1.08, 0.18], a: 'schwert0', b: 'schild', mantel: 1 },
];
export function statue(g, F, s, col, r, i = r.i(FIGUR.length), au = GOLD, bunt = 0) {
  const o = { ...FIGUR[i], gold: au };
  if (o.mantel && bunt) o.mantel = r.p(Z.TUCH);
  const f = Z.mensch(g, F, s, col, r, o);
  if (o.a) Z.inHand(g, f, o.a, o.re, col, r, au);
  if (o.b) Z.inHand(g, f, o.b, o.li, bunt ? r.p(PAL.paint) : col, r, au);
  return f;
}
// ---------- Marktbrunnen ----------
export function marktbrunnen(it, ctx) {
  const g = new ctx.G(it.seed),
    S = Z.stil(it),
    r = rng(it.seed, 51),
    so = Z.sorte(it, BRUNNEN),
    R = it.r || 2.6,
    gr = clamp((R - 1.2) / 2.6), // klein bis groß
    ns = R < 1.7 ? 1 : R < 2.7 ? 2 : 3,
    b = 0.3 + 0.1 * gr,
    B = Z.boden(it, ctx, R),
    f = B.f,
    c = S.sc,
    c2 = mixc(c, r.p([PAL.stone[2], PAL.stone[3], hex(0xc9b9a0)]), 0.5),
    fig = r.p([mal(c, 1.12), Z.BRONZE, hex(0x7a6648), mal(c2, 1.05)]),
    au = r.is(0.65) ? GOLD : mal(c, 1.2),
    form = r.p(so === 'turm' ? ['acht', 'stern'] : so === 'becken' ? ['rund', 'pass'] : ['acht', 'acht', 'rund', 'pass', 'sechs', 'stern']),
    Rb = R - ns * b - 0.1,
    Fo = FORM[form],
    ys = Z.stufen(g, f, Rb + 0.12, ns, B.tief, c, r, { b, rad: (a) => (Rb + 0.12) * Fo(a) });
  const F = f.sub(0, ys, 0),
    h = lerp(0.62, 0.86, gr),
    q = becken(g, F, Rb, h, form, c, r, { tief: -0.1, relief: r.i(2) + 1 }),
    n = Rb < 1.3 ? 4 : r.p([4, 4, 6, 8]),
    off = form === 'pass' ? 0 : TAU / 16,
    kn = lerp(0.8, 1.25, gr);
  let oben = 3;
  const ring = (fn, k = n, o = off) => {
    for (let i = 0; i < k; i++) fn((i / k) * TAU + o, i);
  };
  // Pfeiler in der Mitte mit Speiern. gibt Höhe zurück
  const pfeiler = (w, H, eck) => {
    const y0 = q.y - 0.3;
    dreh(g, F, [[w * 1.25, y0], [w * 1.25, q.y + 0.12], [w, q.y + 0.2], [w * 0.94, H - 0.24], [w * 1.12, H - 0.16], [w * 1.28, H - 0.08], [w * 1.28, H], [0, H]], eck, (i, j) => mal(c2, 0.95 + 0.1 * ((j * 7 + i * 3) % 4) / 3), { off: 0.5 });
    return H;
  };
  const speien = (w, y, hoch = 0.02, z = 0.55) =>
    ring((a, i) => {
      const p = speier(g, F, Math.sin(a) * w, y, Math.cos(a) * w, a, r, i % 2 ? fig : mal(c2, 1.08), S.ri % 2),
        d = lerp(w + 0.4, q.rad(a), z),
        e = F.p(Math.sin(a) * d, q.y + 0.02, Math.cos(a) * d);
      Z.strahl(g, p, e, hoch, r);
    });
  if (so === 'figur') {
    const w = 0.32 * kn,
      H = pfeiler(w, q.y + lerp(0.9, 1.35, gr), r.p([8, 4, 6]));
    speien(w * 0.95, H - 0.36, 0.03);
    // Schaft mit Ringen und Blattkapitell
    const H2 = H + lerp(0.35, 1.1, gr) * r.r(0.75, 1.1),
      v = w * 0.62;
    dreh(g, F, [[v * 1.3, H], [v * 1.3, H + 0.06], [v, H + 0.12], [v * 0.9, H2 - 0.22], [v * 1.1, H2 - 0.2]], 12, (i, j) => mal(c2, j % 2 ? 0.9 : 1.08), { falt: 0.05, nf: 6 });
    ring((a) => ast(g, F, [[Math.sin(a) * v * 0.9, H2 - 0.24, Math.cos(a) * v * 0.9, 0.05 * kn], [Math.sin(a) * v * 1.35, H2 - 0.1, Math.cos(a) * v * 1.35, 0.045 * kn], [Math.sin(a) * v * 1.7, H2 - 0.05, Math.cos(a) * v * 1.7, 0.02]], 5, au === GOLD && r.is(0.3) ? GOLD : mal(c2, 1.1)), 8, 0);
    dreh(g, F, [[v * 1.55, H2 - 0.06], [v * 1.65, H2 + 0.02], [v * 1.5, H2 + 0.08], [0, H2 + 0.08]], 8, mal(c2, 1.03));
    const s = lerp(0.72, 1.12, gr);
    statue(g, F.sub(0, H2 + 0.08, 0), s, fig, r, undefined, au, r.is(0.35));
    oben = H2 + 1.9 * s;
    if (R > 2.6) {
      // Delfine zu Füßen des Pfeilers
      ring(
        (a) => {
          const e = F.sub(Math.sin(a) * w * 1.5, q.y, Math.cos(a) * w * 1.5, a);
          ast(g, e, [[0, 0.42, 0.02, 0.03, 0.015], [0, 0.36, -0.03, 0.05], [0, 0.18, -0.02, 0.09], [0, 0.06, 0.12, 0.1], [0, 0.12, 0.28, 0.07], [0, 0.13, 0.38, 0.03]], 7, vary(r, fig, 0.08));
          for (const s2 of [-1, 1]) ast(g, e, [[0, 0.42, 0.02, 0.03], [s2 * 0.12, 0.5, 0, 0.01, 0.03]], 4, fig);
        },
        4,
        off + Math.PI / n,
      );
    }
  } else if (so === 'schalen') {
    const k = R < 1.8 ? 1 : R < 3.2 ? 2 : 3,
      ro = r.is(0.5) ? 0 : 0.05;
    let y = q.y - 0.3,
      w = 0.26 * kn;
    for (let i = 0; i < k; i++) {
      const Rs = Rb * [0.52, 0.32, 0.19][i] * (k === 1 ? 0.95 : 1),
        H = (i ? 0.62 : 1.02) * kn,
        t = y + H + (i ? 0 : 0.3);
      // Fuß mit Wulst
      dreh(g, F, [[w * 1.7, y], [w * 1.7, y + 0.1], [w * 0.8, y + 0.24], [w * 0.7, y + H * 0.45], [w * 1.25, y + H * 0.58], [w * 0.75, y + H * 0.72], [w * 0.7, t - 0.14]], 12, (a, j) => mal(c2, j % 2 ? 0.9 : 1.06), { falt: ro, nf: 6 });
      // Schale, gerieft, mit Lippe
      dreh(g, F, [[w * 0.7, t - 0.16], [Rs * 0.62, t - 0.07], [Rs * 0.93, t + 0.06], [Rs * 1.06, t + 0.15], [Rs * 1.06, t + 0.19], [Rs * 0.93, t + 0.19], [Rs * 0.8, t + 0.1]], 20, (a, j) => mal(c2, (a === 3 ? 1.12 : 0.93) + (j % 2 ? 0.07 : 0)), { falt: 0.025, nf: 10 });
      Z.wasser(g, F, t + 0.15, Rs * 0.97, r, { N: 16 });
      const u = i ? n : Math.max(6, n + 2),
        zi = i ? Rb * [0.52, 0.32, 0.19][i - 1] * 0.72 : Rb * 0.74,
        yz = i ? y : q.y;
      ring(
        (a, j) => {
          const x = [Math.sin(a), Math.cos(a)];
          if (i === 0 && k > 1) ast(g, F, [[x[0] * Rs * 1.0, t + 0.12, x[1] * Rs * 1.0, 0.06], [x[0] * Rs * 1.1, t + 0.13, x[1] * Rs * 1.1, 0.05], [x[0] * Rs * 1.16, t + 0.11, x[1] * Rs * 1.16, 0.03]], 6, j % 2 ? fig : au);
          Z.strahl(g, F.p(x[0] * Rs * 1.1, t + 0.15, x[1] * Rs * 1.1), F.p(x[0] * zi, yz + 0.03, x[1] * zi), i ? 0.02 : 0.05, r, 0.028);
        },
        u,
        off,
      );
      y = t + 0.15;
      w *= 0.72;
    }
    // Spitze: Zapfen, Kugel, Kind mit Fisch oder Adler
    const e = r.i(4),
      s = lerp(0.7, 1.1, gr);
    dreh(g, F, [[w * 1.3, y - 0.05], [w, y + 0.12], [w * 1.3, y + 0.3], [0, y + 0.3]], 10, mal(c2, 1.05));
    if (e === 0) {
      dreh(g, F, [[0.05, y + 0.3], [0.17 * s, y + 0.42], [0.18 * s, y + 0.55], [0.1 * s, y + 0.75], [0, y + 0.88]], 12, (i, j) => ((i + j) % 2 ? au : mal(au, 0.7)), { falt: 0.06, nf: 6 });
      ring((a) => Z.strahl(g, F.p(0, y + 0.86, 0), F.p(Math.sin(a) * 0.4 * s, y + 0.05, Math.cos(a) * 0.4 * s), 0.28, r, 0.022), 6);
    } else if (e === 1) g.sphere(F.p(0, y + 0.52, 0), 0.24 * s, 0.24 * s, 0.24 * s, au, 0, 12, 8);
    else if (e === 2) Z.adler(g, F.sub(0, y + 0.3, 0, r() * 6), s * 0.85, fig, r);
    else statue(g, F.sub(0, y + 0.3, 0), s * 0.62, fig, r, r.p([4, 5, 1]), au);
    oben = y + 1.1 * s;
  } else if (so === 'saeule') {
    const w = 0.36 * kn,
      H = pfeiler(w, q.y + lerp(0.8, 1.1, gr), 8),
      H2 = H + lerp(1.4, 3.1, gr) * r.r(0.85, 1.1),
      v = w * 0.48,
      art = r.i(3);
    speien(w * 0.95, H - 0.34, 0.03);
    dreh(g, F, [[v * 1.5, H], [v * 1.55, H + 0.08], [v * 1.15, H + 0.14], [v * 1.2, H + 0.2]], 14, mal(c2, 1.05));
    if (art === 0) {
      // gedrehte Säule
      const N = 14;
      dreh(g, F, Array.from({ length: N + 1 }, (_, i) => [v * (i % 2 ? 0.9 : 1.06), lerp(H + 0.2, H2, i / N)]), 12, (i, j) => mal(c2, (i + j) % 3 ? 1.05 : 0.82));
    } else if (art === 1) dreh(g, F, [[v, H + 0.2], [v * 1.04, lerp(H, H2, 0.4)], [v * 0.82, H2]], 16, (i, j) => mal(c2, j % 2 ? 0.86 : 1.08), { falt: 0.05, nf: 8 });
    else {
      dreh(g, F, [[v, H + 0.2], [v * 0.95, lerp(H, H2, 0.48)], [v * 1.25, lerp(H, H2, 0.5)], [v * 1.25, lerp(H, H2, 0.54)], [v * 0.92, lerp(H, H2, 0.56)], [v * 0.8, H2]], 8, (i, j) => mal(c2, 0.94 + (j % 2) * 0.12));
      const y = lerp(H, H2, 0.3);
      ring((a) => {
        const e = F.sub(Math.sin(a) * v, y, Math.cos(a) * v, a);
        Z.wappen(g, { at: (u, t, o) => e.p(u, t, o) }, 0, 0, 0.3 * kn, 0.4 * kn, r, r.p(PAL.paint), GOLD);
      }, 4);
    }
    dreh(g, F, [[v * 0.85, H2 - 0.02], [v * 1.0, H2 + 0.05], [v * 1.5, H2 + 0.2], [v * 1.7, H2 + 0.24], [v * 1.7, H2 + 0.32], [0, H2 + 0.32]], 12, (i, j) => mal(c2, i === 1 && j % 2 ? 0.85 : 1.06), { falt: 0.03, nf: 6 });
    const e = r.i(4),
      s = lerp(0.62, 1, gr),
      T = F.sub(0, H2 + 0.32, 0, r.r(-0.4, 0.4));
    if (e === 0) Z.adler(g, T, s, au, r);
    else if (e === 1) Z.loewe(g, T, s * 0.72, r.is(0.5) ? au : fig, r);
    else if (e === 2) statue(g, T, s * 0.82, fig, r, undefined, au, r.is(0.4));
    else {
      g.sphere(T.p(0, 0.26 * s, 0), 0.26 * s, 0.26 * s, 0.26 * s, au, 0, 12, 8);
      g.cyl(T, 0, 0.48 * s, 0, 0.03, 0.02, 0.7 * s, 5, IRON);
      g.arc({ at: (u, t, o) => T.p(u, t, o) }, 0, 1.2 * s, 0.1, 0.15, 0, TAU, 12, -0.02, 0.02, GOLD);
      for (let i = 0; i < 8; i++) g.beam({ at: (u, t, o) => T.p(u, t, o) }, Math.cos((i / 8) * TAU) * 0.16, 1.2 * s + Math.sin((i / 8) * TAU) * 0.16, Math.cos((i / 8) * TAU) * 0.27, 1.2 * s + Math.sin((i / 8) * TAU) * 0.27, 0.05, -0.012, 0.012, GOLD);
    }
    oben = H2 + 1.6 * s;
  } else if (so === 'turm') {
    // steinerner Turmhelm: Geschosse mit Bögen, Fialen und Figuren
    const k = R < 2 ? 2 : 3;
    let y = pfeiler(0.62 * kn, q.y + 0.55 * kn, 8),
      w = 0.56 * kn;
    ring((a) => {
      const p = speier(g, F, Math.sin(a) * w * 1.02, y - 0.22, Math.cos(a) * w * 1.02, a, r, mal(c2, 1.08), 0, 0.3),
        d = lerp(w + 0.4, q.rad(a), 0.5);
      Z.strahl(g, p, F.p(Math.sin(a) * d, q.y + 0.02, Math.cos(a) * d), 0.02, r);
    }, n);
    for (let i = 0; i < k; i++) {
      const H = [1.2, 0.95, 0.7][i] * kn,
        nn = i ? 4 : 8;
      g.cyl(F, 0, y, 0, w * 0.42, w * 0.38, H, 8, mal(c2, 0.72));
      for (const [j, m] of Z.ecken(F, w, nn, y).entries()) {
        const p = m.at(0, 0, 0),
          t = new Frame(p[0], p[1], p[2], F.r + ((j - 0.5) / nn) * TAU),
          s = 0.055 * kn * (1 - i * 0.15);
        g.box(t, 0, 0, 0, s * 2.1, H, s * 2.1, vary(r, c2, 0.08));
        // Fiale mit Krabben
        dreh(g, t, [[s * 1.7, H - 0.02], [s * 1.7, H + 0.05], [s * 1.2, H + 0.08], [0.01, H + 0.42 * kn]], 4, mal(c2, 1.08), { off: 0.5 });
        g.sphere(t.p(0, H + 0.43 * kn, 0), 0.03, 0.04, 0.03, au, 0, 5, 4);
        // Spitzbogen mit Wimperg
        const A = P.mkArch(m.L * 0.76, m.L * 0.16, 0),
          sp = H - A.rise - 0.14;
        A.ring(g, m, m.L / 2, sp, 0.07 * kn, -0.09, 0.03, () => vary(r, c2, 0.1));
        for (const e of [-1, 1]) g.beam(m, m.L / 2 + e * m.L * 0.46, H - 0.12, m.L / 2, H + m.L * 0.42, 0.055, -0.05, 0.035, vary(r, c2, 0.08));
        g.sphere(m.at(m.L / 2, H + m.L * 0.44, 0), 0.04, 0.055, 0.04, au, 0, 5, 4);
        if (i < 2 && j % (nn / 4) === 0) {
          const e = m.at(m.L / 2, 0.02, -0.1);
          statue(g, new Frame(e[0], e[1], e[2], F.r + (j / nn) * TAU), (H / 2.05) * 0.86, vary(r, r.is(0.5) ? fig : mal(c2, 1.15), 0.1), r, undefined, au, r.is(0.5));
        }
      }
      dreh(g, F, [[w * 1.12, y + H - 0.03], [w * 1.12, y + H + 0.04], [w * 0.6, y + H + 0.12]], nn, mal(c2, 1.05), { off: 0.5 });
      y += H + 0.05;
      w *= 0.62;
    }
    const H = 1.0 * kn;
    dreh(g, F, [[w * 1.0, y], [w * 0.45, y + H * 0.5], [0.02, y + H]], 8, (i, j) => mal(c2, j % 2 ? 0.92 : 1.08), { off: 0.5 });
    for (let i = 0; i < 4; i++) ring((a) => g.sphere(F.p(Math.sin(a) * w * (0.95 - i * 0.22), y + H * (0.12 + i * 0.2), Math.cos(a) * w * (0.95 - i * 0.22)), 0.035, 0.045, 0.035, mal(c2, 1.12), 0, 4, 3), 4, TAU / 16);
    ring((a) => ast(g, F, [[0, y + H, 0, 0.03], [Math.sin(a) * 0.09, y + H + 0.08, Math.cos(a) * 0.09, 0.035], [Math.sin(a) * 0.05, y + H + 0.17, Math.cos(a) * 0.05, 0.01]], 5, au), 4, 0);
    oben = y + H + 0.3;
  } else {
    // mehrere Becken: das Wasser fällt vom Pfeiler in Nebenbecken, von dort ins große
    const w = 0.34 * kn,
      H = pfeiler(w, q.y + lerp(1.15, 1.7, gr), r.p([8, 4])),
      k = R < 2.1 ? 2 : R < 3.1 ? 3 : 4,
      o2 = r() * TAU,
      Rn = Math.min(0.34 * Rb, 0.62);
    ring(
      (a, i) => {
        const y = q.y + [0.42, 0.2, 0.32, 0.12][i] * kn,
          d = w + Rn * 0.98,
          e = F.sub(Math.sin(a) * d, 0, Math.cos(a) * d, a),
          p = speier(g, F, Math.sin(a) * w * 0.95, y + 0.62 * kn, Math.cos(a) * w * 0.95, a, r, fig, 0, 0.24);
        dreh(g, e, [[0.16, q.y - 0.3], [0.13, y - 0.16], [Rn * 0.7, y - 0.06], [Rn, y + 0.1], [Rn * 1.05, y + 0.2], [Rn * 0.9, y + 0.2], [Rn * 0.85, y + 0.1]], 12, (u, j) => mal(c2, 0.94 + (j % 2) * 0.1), { falt: 0.02, nf: 6 });
        Z.wasser(g, e, y + 0.15, Rn * 0.92, r, { N: 12 });
        Z.strahl(g, p, e.p(0, y + 0.17, 0), 0.02, r);
        Z.strahl(g, e.p(0, y + 0.18, Rn * 1.02), e.p(0, q.y + 0.03, Rn * 1.02 + 0.16), 0.02, r, 0.06);
      },
      k,
      o2,
    );
    dreh(g, F, [[w * 1.05, H], [w * 0.7, H + 0.16], [w * 0.95, H + 0.3], [w * 0.95, H + 0.36], [0, H + 0.36]], 10, mal(c2, 1.05));
    const s = lerp(0.6, 0.95, gr),
      T = F.sub(0, H + 0.36, 0, o2);
    if (r.is(0.4)) Z.loewe(g, T, s * 0.8, fig, r);
    else if (r.is(0.5)) {
      Z.kuebel(g, T, 0, 0, 0, 0.36 * kn, 0.4 * kn, r, 2, S);
      Z.busch(g, T.p(0, 0.52 * kn, 0), 0.38 * kn, r, { n: 40, b: 22 });
    } else statue(g, T, s, fig, r, undefined, au, r.is(0.3));
    oben = H + 1.7 * s;
  }
  // Blumen auf den Stufen oder am Beckenrand
  if (r.is(0.6)) {
    const o = r() * 6,
      k = R > 2.4 ? 6 : 4;
    ring((a) => {
      const d = q.rad(a) - 0.12,
        e = F.sub(Math.sin(a) * d, q.rand + 0.03, Math.cos(a) * d, a);
      if (r.is(0.7)) {
        const y = Z.kuebel(g, e, 0, 0, 0, 0.14, 0.17, r, 1, S);
        Z.busch(g, e.p(0, y + 0.1, 0), 0.17, r, { n: 14, b: 9, s: 0.13 });
      }
    }, k, o);
  }
  if (r.is(0.5)) {
    const a = r() * 6,
      d = q.rad(a) + 0.24;
    Z.eimer(g, F, Math.sin(a) * d, -0.02, Math.cos(a) * d, r, S.wc, 1);
  }
  // Leute holen Wasser
  const D = R + 0.12;
  g.out.platz = Array.from({ length: R > 2 ? 5 : 3 }, (_, i) => {
    const a = i * 1.32 + it.seed,
      p = f.p(Math.sin(a) * D, 0, Math.cos(a) * D),
      e = f.p(Math.sin(a) * (D + 0.35), 0, Math.cos(a) * (D + 0.35));
    return { k: 'markt', x: p[0], z: p[2], a: f.r + a + Math.PI, e: [e[0], e[2]] };
  });
  g.out.top = f.y + ys + oben;
  return g;
}
// ---------- Ziehbrunnen ----------
export function ziehbrunnen(it, ctx) {
  const g = new ctx.G(it.seed),
    S = Z.stil(it),
    r = rng(it.seed, 52),
    so = Z.sorte(it, ZIEH),
    B = Z.boden(it, ctx, 1.3),
    f = B.f,
    c = S.sc,
    t = S.tc,
    R = r.r(0.86, 1.02),
    h = r.r(0.86, 1.0),
    form = r.p(['rund', 'rund', 'acht', 'sechs']),
    F = f.sub(0, r.is(0.5) ? Z.stufen(g, f, R + 0.22, 1, B.tief, c, r, { b: 0.42, h: 0.14, rad: (a) => (R + 0.22) * FORM[form](a) }) : 0, 0),
    q = becken(g, F, R, h, form, c, r, { tief: B.tief - 0.2, voll: 0.45, relief: 0, wand: 0.26 }),
    ty = () => vary(r, t, 0.12),
    haspel = (y, L, kur = 1) => {
      // Welle mit Seil, Kurbel und Eimer
      ast(g, F, [[-L, y, 0, 0.075], [-L * 0.35, y, 0, 0.085], [L * 0.35, y, 0, 0.085], [L, y, 0, 0.075]], 8, ty());
      for (let i = 0; i < 7; i++) g.cyl({ p: (u, v, w) => F.p(v - 0.16 + i * 0.048, y + u, w) }, 0, 0, 0, 0.1, 0.1, 0.04, 8, mal(Z.SEIL, 0.85 + (i % 2) * 0.2), 0, false);
      const l = r.r(0.35, 0.75);
      g.tube(F.p(0, y - 0.08, 0.09), F.p(0, y - l, 0.04), 0.016, Z.SEIL, 4);
      Z.eimer(g, F, 0, y - l - 0.42, 0.04, r, S.wc, 1);
      if (!kur) return;
      const e = r.p([-1, 1]);
      g.tube(F.p(e * L, y, 0), F.p(e * (L + 0.2), y, 0), 0.025, IRON, 5);
      g.tube(F.p(e * (L + 0.18), y, 0), F.p(e * (L + 0.18), y - 0.26, 0.1), 0.022, IRON, 5);
      g.tube(F.p(e * (L + 0.18), y - 0.26, 0.1), F.p(e * (L + 0.36), y - 0.26, 0.1), 0.03, S.wc, 6);
    };
  let oben = 3.4;
  if (so === 'dach') {
    // vier Pfosten mit Kopfbändern, Satteldach
    const w = R + 0.02,
      d = 0.62,
      H = r.r(2.15, 2.45);
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        balken(g, F, [x * w, h - 0.05, z * d * 0.5], [x * w * 0.98, H, z * d], 0.12, 0.12, ty());
        balken(g, F, [x * w, H - 0.5, z * d * 0.88], [x * (w - 0.45), H + 0.02, z * d], 0.08, 0.08, ty());
      }
      balken(g, F, [x * w, 1.62, -d * 0.78], [x * w, 1.62, d * 0.78], 0.09, 0.1, ty());
      balken(g, F, [x * w, H, -d - 0.2], [x * w, H, d + 0.2], 0.12, 0.13, ty());
    }
    for (const z of [-1, 1]) balken(g, F, [-w - 0.2, H + 0.1, z * d], [w + 0.2, H + 0.1, z * d], 0.12, 0.12, ty());
    haspel(1.72, w);
    const D = roof(g, F, { L: 2 * w + 0.1, D: d, y: H + 0.16, p: r.r(0.85, 1.3), ov: 0.34, ox: 0.3, kind: S.rk, col: PAL[S.rk][S.ri], tc: t, pc: PAL.plaster[0], mat: 'holz', seed: it.seed, gw: false, hip: r.p([0, 0, 0.5, 1]), gable: r.p([0, 3, 5]) }, 0.62);
    oben = D.ridge + 0.4;
    if (r.is(0.4)) P.lantern(g, { at: (u, v, o) => F.p(w + 0.08 + o * 0.7, v, d * 0.95 + u) }, 0, 1.5, r);
  } else if (so === 'haspel') {
    // geschweifte Haube auf vier Pfosten
    const w = R + 0.04,
      H = r.r(2.2, 2.5);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        dreh(g, F, [[0.09, h], [0.09, h + 0.2], [0.055, h + 0.28], [0.07, lerp(h, H, 0.5)], [0.05, H - 0.25], [0.08, H - 0.2], [0.08, H]], 8, ty(), { x: x * w * 0.72, z: z * w * 0.72 });
        for (const [u, v] of [[1, 0], [0, 1]]) balken(g, F, [x * w * 0.72, H - 0.42, z * w * 0.72], [x * w * 0.72 * (u ? 0.45 : 1), H, z * w * 0.72 * (v ? 0.45 : 1)], 0.07, 0.07, ty());
      }
    for (const e of [-1, 1]) {
      balken(g, F, [-w, H, e * w * 0.72], [w, H, e * w * 0.72], 0.12, 0.12, ty());
      balken(g, F, [e * w * 0.72, H + 0.08, -w], [e * w * 0.72, H + 0.08, w], 0.12, 0.12, ty());
      balken(g, F, [e * w * 0.72, 1.7, -w * 0.72], [e * w * 0.72, 1.7, w * 0.72], 0.09, 0.1, ty());
    }
    haspel(1.76, w * 0.72);
    const rh = r.r(1.0, 1.5);
    pyramid(g, F, w + 0.22, H + 0.1, rh, { rk: S.rk, rc: PAL[S.rk][S.ri] }, r, 0.62, r.r(0.14, 0.34));
    dreh(g, F, [[0.09, H + rh - 0.04], [0.12, H + rh + 0.1], [0.05, H + rh + 0.18], [0.09, H + rh + 0.3], [0, H + rh + 0.42]], 8, r.is(0.5) ? GOLD : ty());
    oben = H + rh + 0.4;
  } else if (so === 'rund') {
    const N = r.p([5, 6]),
      H = r.r(2.15, 2.4);
    for (let i = 0; i < N; i++) {
      const a = ((i + 0.5) / N) * TAU,
        b = ((i + 1.5) / N) * TAU,
        x = R - 0.02;
      balken(g, F, [Math.sin(a) * x, h, Math.cos(a) * x], [Math.sin(a) * x, H, Math.cos(a) * x], 0.11, 0.11, ty());
      balken(g, F, [Math.sin(a) * x, H, Math.cos(a) * x], [Math.sin(b) * x, H, Math.cos(b) * x], 0.11, 0.12, ty());
      for (const s of [0.32, 0.68]) balken(g, F, [Math.sin(s < 0.5 ? a : b) * x, H - 0.4, Math.cos(s < 0.5 ? a : b) * x], [lerp(Math.sin(a), Math.sin(b), s) * x, H, lerp(Math.cos(a), Math.cos(b), s) * x], 0.07, 0.07, ty());
    }
    balken(g, F, [-R, H + 0.04, 0], [R, H + 0.04, 0], 0.12, 0.14, ty());
    // Rolle am Balken
    g.cyl({ p: (u, v, w) => F.p(v, H - 0.22 + u, w) }, 0, -0.04, 0, 0.13, 0.13, 0.08, 10, S.wc);
    g.tube(F.p(0, H, 0), F.p(0, H - 0.22, 0), 0.02, IRON, 4);
    g.tube(F.p(0, H - 0.22, 0.13), F.p(0, 1.45, 0.13), 0.016, Z.SEIL, 4);
    Z.eimer(g, F, 0, 1.03, 0.13, r, S.wc, 1);
    g.tube(F.p(0, H - 0.22, -0.13), F.p(0.1, h + 0.05, -R + 0.1), 0.016, Z.SEIL, 4);
    const rk = r.p(['stroh', S.rk]),
      rh = r.r(1.15, 1.7);
    P.coneRoof(g, Z.gross(F, 0.7), (H + 0.05) / 0.7, (R + 0.42) / 0.7, rh / 0.7, rk, PAL[rk][S.ri], r, { fl: r.p([0.1, 0.2, -0.08]) });
    oben = H + rh + 0.4;
  } else if (so === 'schwengel') {
    // langer Hebel auf einer Astgabel, hinten ein Stein als Gewicht
    const X = -2.3,
      H = r.r(2.6, 3.0),
      y0 = ((p) => B.h(p[0], p[2]) - F.y)(F.p(X, 0, 0)),
      a = r.r(0.16, 0.3),
      L1 = 2.5,
      L2 = 1.9,
      e = [X + Math.cos(a) * L1, H + Math.sin(a) * L1, 0],
      b = [X - Math.cos(a) * L2, H - Math.sin(a) * L2, 0];
    ast(g, F, [[X, y0 - 0.3, 0, 0.17], [X, y0 + 0.4, 0, 0.13], [X + 0.03, H - 0.55, 0, 0.11], [X, H - 0.45, 0, 0.1]], 8, ty());
    for (const s of [-1, 1]) ast(g, F, [[X, H - 0.6, 0, 0.09], [X, H - 0.25, s * 0.14, 0.075], [X, H + 0.2, s * 0.17, 0.055]], 7, ty());
    g.tube(F.p(X, H, -0.26), F.p(X, H, 0.26), 0.03, IRON, 5);
    ast(g, F, [[...b, 0.1], [X, H, 0, 0.085], [...e, 0.045]], 7, ty());
    for (let i = 0; i < 3; i++) g.tube(F.p(b[0] + 0.2 + i * 0.07, b[1] + 0.16, 0.12), F.p(b[0] + 0.2 + i * 0.07, b[1] - 0.2, 0.14), 0.014, Z.SEIL, 3);
    steinig(g, () => g.box(F, b[0] + 0.27, b[1] - 0.42, 0, 0.42, 0.36, 0.36, P.stoneC(r, PAL.stone[3], 0.6)));
    g.tube(F.p(...e), F.p(e[0] - 0.02, 1.42, 0), 0.022, S.wc, 5);
    Z.eimer(g, F, e[0] - 0.02, 1.0, 0, r, S.wc, 1);
    for (let i = 0; i < 2; i++) g.puff(F.p(X + r.r(-0.3, 0.3), y0 + 0.12, r.r(-0.3, 0.3)), 0.22, 14, r.p(Z.GRUEN), 0.2);
    // Tränke daneben
    trog(g, B.auf(R + 0.75, 0.1, Math.PI / 2), 1.5, 0.52, r, S, 1);
    oben = Math.max(e[1], H) + 0.4;
  } else {
    // geschmiedeter Bogen mit Laub und Laterne
    const H = r.r(2.3, 2.6),
      N = 14,
      k = r.p([0, 1]);
    for (const z of [-0.09, 0.09])
      for (let i = 0; i < N; i++) {
        const q2 = (t) => {
          const a = t * Math.PI;
          return F.p(Math.cos(a) * R * 0.97, h + (H - h) * Math.sin(a) ** 0.62, z);
        };
        g.tube(q2(i / N), q2((i + 1) / N), 0.026, IRON, 5);
      }
    for (let i = 1; i < 6; i++) {
      const a = (i / 6) * Math.PI,
        p = [Math.cos(a) * R * 0.97, h + (H - h) * Math.sin(a) ** 0.62];
      g.tube(F.p(p[0], p[1], -0.1), F.p(p[0], p[1], 0.1), 0.018, IRON, 4);
      const m = { at: (u, v, o) => F.p(p[0] * 0.86 + u, p[1] - 0.12 + v, o) };
      g.arc(m, 0, 0, 0.055, 0.085, i, i + 4.6, 8, -0.014, 0.014, i % 2 ? GOLD : IRON);
    }
    g.sphere(F.p(0, H + 0.1, 0), 0.09, 0.11, 0.09, GOLD, 0, 8, 6);
    g.cyl({ p: (u, v, w) => F.p(v, H - 0.24 + u, w) }, 0, -0.035, 0, 0.12, 0.12, 0.07, 10, IRON);
    g.tube(F.p(0, H - 0.24, 0.12), F.p(0, 1.5, 0.12), 0.015, Z.SEIL, 4);
    Z.eimer(g, F, 0, 1.08, 0.12, r, S.wc, 1);
    if (k) {
      const cs = [r.p(P.FLOWERS), r.p(P.FLOWERS)];
      for (const s of [0, 1]) Z.rosen(g, (t) => ((a) => F.p(Math.cos(a) * R, h + (H - h) * Math.sin(a) ** 0.62, 0))(s ? Math.PI * (1 - t * 0.42) : Math.PI * t * 0.42), 2, r, cs, { d: 0.17, dicht: 26, s: 0.17 });
    }
    oben = H + 0.4;
  }
  // Drumherum: Eimer, Trog, Kübel, Farn am Fuß
  const u = r.i(4),
    e = r.p([-1, 1]);
  if (so !== 'schwengel') {
    if (u < 2) trog(g, B.auf(e * (R + 0.62), 0.15, Math.PI / 2 + r.r(-0.15, 0.15)), r.r(1.1, 1.5), 0.5, r, S, u);
    if (u > 0) {
      const p = B.auf(-e * (R + 0.42), r.r(0.2, 0.6)),
        y = Z.kuebel(g, p, 0, -0.04, 0, 0.26, 0.36, r, r.p([0, 1, 3]), S);
      Z.busch(g, p.p(0, y + 0.14, 0), 0.28, r, { n: 26, b: 14 });
    }
  }
  const p = B.auf(r.r(-0.5, 0.5), R + 0.42);
  Z.eimer(g, p, 0, 0, 0, r, S.wc, r.i(2));
  for (let i = 0; i < 6; i++) {
    const a = r() * TAU,
      q2 = B.auf(Math.sin(a) * (R + 0.22), Math.cos(a) * (R + 0.22));
    g.puff(q2.p(0, 0.06, 0), 0.15, 8, r.p(Z.GRUEN), 0.18, 0.7);
  }
  g.out.platz = [-1, 1].map((s) => {
    const a = f.p(0.1, 0, s * 1.5),
      b = f.p(0, 0, s * 2);
    return { k: 'brunnen', x: a[0], z: a[2], a: f.r + (s > 0 ? Math.PI : 0), e: [b[0], b[2]] };
  });
  void q;
  g.out.top = F.y + oben;
  return g;
}
// Tränke aus einem Stamm oder aus Stein, voll Wasser
export function trog(g, f, L, w, r, S, k = 0) {
  const h = 0.42;
  if (k) {
    holz(g, () => {
      for (const e of [-1, 1]) {
        g.hex8([[-L / 2, 0.1, e * w * 0.36], [L / 2, 0.1, e * w * 0.36], [L / 2, h + 0.08, e * w * 0.5], [-L / 2, h + 0.08, e * w * 0.5], [-L / 2, 0.1, e * w * 0.28], [L / 2, 0.1, e * w * 0.28], [L / 2, h + 0.08, e * w * 0.41], [-L / 2, h + 0.08, e * w * 0.41]].map((p) => f.p(...p)), vary(r, S.wc, 0.14));
        g.box(f, e * (L / 2 - 0.04), 0.08, 0, 0.07, h - 0.02, w * 0.84, vary(r, S.wc, 0.14));
        g.box(f, e * L * 0.32, -0.12, 0, 0.13, 0.24, w * 0.95, vary(r, S.tc, 0.12));
      }
      g.box(f, 0, 0.1, 0, L - 0.08, 0.05, w * 0.6, vary(r, S.wc, 0.14));
    });
  } else
    steinig(g, () => {
      for (const e of [-1, 1]) {
        g.box(f, 0, -0.15, e * (w / 2 - 0.06), L, h + 0.2, 0.12, P.stoneC(r, S.sc, 0.5));
        g.box(f, e * (L / 2 - 0.06), -0.15, 0, 0.12, h + 0.2, w - 0.22, P.stoneC(r, S.sc, 0.5));
      }
    });
  const y = h - 0.05;
  g.quad(f.p(-L / 2 + 0.06, y, -w * 0.4), f.p(L / 2 - 0.06, y, -w * 0.4), f.p(L / 2 - 0.06, y, w * 0.4), f.p(-L / 2 + 0.06, y, w * 0.4), Z.NASS, 0, null, null, [0, 1, 0]);
}
// ---------- Waschplatz ----------
const wasch = (r) => vary(r, r.is(0.6) ? Z.LEINEN : r.p(Z.TUCH), 0.08);
// Haufen nasser Wäsche
function haufen(g, f, x, y, z, R, r) {
  for (let i = 0; i < 5; i++) {
    const a = r() * TAU;
    ast(g, f, [[x + Math.sin(a) * R * 0.8, y + 0.03, z + Math.cos(a) * R * 0.8, 0.05, 0.03], [x + Math.sin(a) * R * 0.3, y + 0.09 + i * 0.022, z + Math.cos(a) * R * 0.3, 0.085, 0.05], [x - Math.sin(a + 0.7) * R * 0.5, y + 0.05 + i * 0.015, z - Math.cos(a + 0.7) * R * 0.5, 0.05, 0.03]], 6, wasch(r));
  }
}
export function waschplatz(it, ctx) {
  const g = new ctx.G(it.seed),
    S = Z.stil(it),
    r = rng(it.seed, 53),
    so = Z.sorte(it, WASCH),
    B = Z.boden(it, ctx, 1.9, 1.3),
    f = B.f,
    c = S.sc;
  let oben = 2;
  const L = r.r(3.0, 3.7),
    w = r.r(1.15, 1.4),
    h = 0.62;
  g.out.platz = [];
  const leute = (n, z, k = 'brunnen') => {
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? -1 : 1,
        x = ((i >> 1) + 0.5) * (L / Math.ceil(n / 2)) - L / 2,
        p = f.p(x, 0, s * z),
        e = f.p(x, 0, s * (z + 0.4));
      g.out.platz.push({ k: k === 'brunnen' ? 'markt' : k, x: p[0], z: p[2], a: f.r + (s > 0 ? Math.PI : 0), e: [e[0], e[2]] });
    }
  };
  // langer Trog mit schrägen Waschsteinen
  const lang = (y0 = 0) => {
    Z.steinig(g, () => {
      for (let s = 0; s < 2; s++) {
        const e = s ? 1 : -1,
          N = Math.round(L / 0.62);
        for (let i = 0; i < N; i++) {
          const a = -L / 2 + (i * L) / N,
            b = a + L / N;
          g.box(f, (a + b) / 2, B.tief - 0.2, e * (w / 2 - 0.09), b - a - 0.012, y0 + h - 0.02 - B.tief + 0.2, 0.18, P.stoneC(r, c, 0.6));
          // schräge Platte zum Schrubben
          g.hex8([[a + 0.02, y0 + h - 0.02, e * (w / 2 + 0.14)], [b - 0.02, y0 + h - 0.02, e * (w / 2 + 0.14)], [b - 0.02, y0 + h - 0.1, e * (w / 2 - 0.26)], [a + 0.02, y0 + h - 0.1, e * (w / 2 - 0.26)], [a + 0.02, y0 + h + 0.07, e * (w / 2 + 0.14)], [b - 0.02, y0 + h + 0.07, e * (w / 2 + 0.14)], [b - 0.02, y0 + h - 0.02, e * (w / 2 - 0.26)], [a + 0.02, y0 + h - 0.02, e * (w / 2 - 0.26)]].map((p) => f.p(...p)), P.stoneC(r, mal(c, 1.08), 0.4));
        }
        g.box(f, e * (L / 2 - 0.09), B.tief - 0.2, 0, 0.18, y0 + h + 0.03 - B.tief + 0.2, w - 0.02, P.stoneC(r, c, 0.5));
      }
      g.box(f, 0, y0 + 0.1, 0, 0.14, h - 0.06, w - 0.3, P.stoneC(r, c, 0.5));
    });
    const y = y0 + h - 0.17;
    for (const [a, b] of [[-L / 2 + 0.1, -0.05], [0.05, L / 2 - 0.1]])
      for (let i = 0; i < 4; i++) g.quad(f.p(lerp(a, b, i / 4), y, -w * 0.45), f.p(lerp(a, b, (i + 1) / 4), y, -w * 0.45), f.p(lerp(a, b, (i + 1) / 4), y, w * 0.45), f.p(lerp(a, b, i / 4), y, w * 0.45), vary(r, a > 0 ? Z.NASS : hex(0x6f9fa4), 0.1), 0, null, null, [0, 1, 0]);
    // Seifenschaum
    for (let i = 0; i < 16; i++) g.sphere(f.p(-L / 2 + 0.3 + r() * (L / 2 - 0.5), y + 0.01, r.r(-0.35, 0.35)), 0.06, 0.035, 0.06, hex(0xf2f5f3), 0, 5, 3);
    for (let i = 0; i < 4; i++) {
      const e = i % 2 ? 1 : -1,
        x = r.r(-L * 0.4, L * 0.4),
        k = wasch(r);
      Z.tuch(g, (u, v) => f.p(x + (u - 0.5) * 0.42 * (1 - 0.15 * v), y0 + h + 0.085 - v * 0.1 - Math.max(0, v - 0.6) * 0.3, e * (w / 2 + 0.18 - v * 0.5)), 4, 5, () => vary(r, k, 0.05), { k: K.solid });
    }
    return y;
  };
  // Zulauf: Pfosten mit Rohr
  const zulauf = (x, y) => {
    steinig(g, () => {
      g.box(f, x, B.tief - 0.2, 0, 0.42, y + 0.62 - B.tief + 0.2, 0.42, P.stoneC(r, c, 0.4));
      g.box(f, x, y + 0.62, 0, 0.54, 0.12, 0.54, P.stoneC(r, c, 0.4));
    });
    dreh(g, f, [[0.2, y + 0.74], [0.05, y + 1.0], [0.1, y + 1.08], [0, y + 1.18]], 8, mal(c, 1.08), { x });
    const e = x > 0 ? -1 : 1,
      p = speier(g, f, x + e * 0.21, y + 0.4, 0, e > 0 ? Math.PI / 2 : -Math.PI / 2, r, mal(c, 1.05), 0, 0.22);
    Z.strahl(g, p, f.p(x + e * 0.62, y, 0), 0.02, r, 0.04);
  };
  if (so === 'trog' || so === 'haus') {
    const y = lang();
    zulauf(L / 2 + 0.22, y);
    leute(4, w / 2 + 0.5);
    if (so === 'haus') {
      // offenes Dach auf Pfosten
      const X = L / 2 + 0.55,
        D = w / 2 + 0.72,
        H = r.r(2.2, 2.45),
        n = 3;
      for (let i = 0; i < n; i++)
        for (const z of [-1, 1]) {
          const x = lerp(-X, X, i / (n - 1)),
            y0 = ((p) => B.h(p[0], p[2]) - f.y)(f.p(x, 0, z * D));
          steinig(g, () => g.box(f, x, Math.min(y0, 0) - 0.2, z * D, 0.32, 0.42 - Math.min(y0, 0), 0.32, P.stoneC(r, c, 0.5)));
          pfosten(g, f, x, z * D, 0.2, H, 0.16, vary(r, S.tc, 0.1));
          for (const e of [-1, 1]) if (Math.abs(x + e * 0.5) < X + 0.1) balken(g, f, [x, H - 0.55, z * D], [x + e * 0.5, H, z * D], 0.09, 0.09, vary(r, S.tc, 0.1));
          balken(g, f, [x, H - 0.5, z * D], [x, H, z * (D - 0.5)], 0.09, 0.09, vary(r, S.tc, 0.1));
        }
      for (const z of [-1, 1]) balken(g, f, [-X - 0.25, H + 0.07, z * D], [X + 0.25, H + 0.07, z * D], 0.15, 0.15, vary(r, S.tc, 0.1));
      for (let i = 0; i < n; i++) balken(g, f, [lerp(-X, X, i / (n - 1)), H + 0.18, -D - 0.1], [lerp(-X, X, i / (n - 1)), H + 0.18, D + 0.1], 0.13, 0.14, vary(r, S.tc, 0.1));
      const q = roof(g, f, { L: 2 * X + 0.1, D, y: H + 0.2, p: r.r(0.62, 0.95), ov: 0.4, ox: 0.35, kind: S.rk, col: PAL[S.rk][S.ri], tc: S.tc, pc: PAL.plaster[S.ri], mat: 'holz', seed: it.seed, gw: true, hip: r.p([0, 0.5, 1]) }, 0.75);
      oben = q.ridge;
      // Wäsche unter dem Dach
      const a = f.p(-X + 0.1, H - 0.05, D - 0.05),
        b = f.p(X - 0.1, H - 0.05, D - 0.05);
      void a, void b;
      P.lantern(g, { at: (u, v, o) => f.p(-X + u, v, D + 0.05 + o * 0.7) }, 0, 1.5, r);
    }
  } else if (so === 'treppe') {
    // eingefasstes Becken mit Knieplatten und Röhrenbrunnen
    const R = r.r(1.35, 1.6),
      form = r.p(['acht', 'rund', 'pass']);
    Z.stufen(g, f, R + 0.1, 1, B.tief, c, r, { b: 0.6, h: 0.06, rad: (a) => (R + 0.1) * FORM[form](a) });
    const q = becken(g, f, R, 0.46, form, c, r, { tief: B.tief - 0.2, voll: 0.6, relief: 0 });
    zulaufMitte(g, f, q, c, r);
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6) * TAU,
        d = q.rad(a) - 0.05,
        e = f.sub(Math.sin(a) * d, 0.47, Math.cos(a) * d, a);
      holz(g, () => g.hex8([[-0.24, 0, 0.22], [0.24, 0, 0.22], [0.24, -0.26, -0.4], [-0.24, -0.26, -0.4], [-0.24, 0.05, 0.22], [0.24, 0.05, 0.22], [0.24, -0.21, -0.4], [-0.24, -0.21, -0.4]].map((p) => e.p(...p)), vary(r, S.wc, 0.14)));
      for (let j = 0; j < 5; j++) g.box(e, 0, 0.0 - j * 0.075 + 0.03, 0.1 - j * 0.1, 0.44, 0.02, 0.025, mal(S.wc, 0.8));
      const p = f.p(Math.sin(a) * (R + 0.45), 0, Math.cos(a) * (R + 0.45)),
        t = f.p(Math.sin(a) * (R + 0.9), 0, Math.cos(a) * (R + 0.9));
      if (i % 2) g.out.platz.push({ k: 'markt', x: p[0], z: p[2], a: f.r + a + Math.PI, e: [t[0], t[2]] });
      else haufen(g, f, Math.sin(a) * (R + 0.3), 0.06, Math.cos(a) * (R + 0.3), 0.24, r);
    }
  } else {
    // Bottiche am Feuer, Kessel am Dreibein
    const k = B.auf(-1.1, -0.1);
    for (let i = 0; i < 8; i++) g.sphere(k.p(Math.sin(i * 0.785) * 0.52, 0.05, Math.cos(i * 0.785) * 0.52), 0.14, 0.12, 0.13, P.stoneC(r, c, 0.8), 0, 6, 4);
    for (let i = 0; i < 6; i++) g.tube(k.p(Math.sin(i * 1.05) * 0.4, 0.04, Math.cos(i * 1.05) * 0.4), k.p(0, 0.2, 0), 0.05, hex(0x3a2619), 5);
    for (let i = 0; i < 12; i++) g.leaf(k.p(r.r(-0.16, 0.16), 0.14 + r() * 0.2, r.r(-0.16, 0.16)), 0.2, [0, 1, 0], r.p([hex(0xffa028), hex(0xff6a12), hex(0xffd45a)]), K.fire);
    dreh(g, k, [[0.06, 0.42], [0.3, 0.46], [0.4, 0.62], [0.38, 0.84], [0.42, 0.88], [0.36, 0.88], [0.34, 0.78]], 14, IRON);
    g.cyl(k, 0, 0.77, 0, 0.35, 0.35, 0.01, 14, hex(0xaebfc0));
    for (let i = 0; i < 9; i++) g.sphere(k.p(r.r(-0.24, 0.24), 0.79, r.r(-0.24, 0.24)), 0.06, 0.04, 0.06, hex(0xf2f5f3), 0, 5, 3);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.09 + 0.4;
      g.tube(k.p(Math.sin(a) * 0.78, -0.05, Math.cos(a) * 0.78), k.p(0, 1.75, 0), 0.032, vary(r, S.wc, 0.1), 5);
    }
    g.tube(k.p(0, 1.7, 0), k.p(0, 1.18, 0), 0.012, IRON, 3);
    for (const e of [-1, 1]) g.tube(k.p(0, 1.18, 0), k.p(e * 0.38, 0.86, 0), 0.012, IRON, 3);
    g.out.lamps.push([k.x, k.z, 3.4]);
    g.out.smoke.push(k.p(0, 0.9, 0));
    g.out.fire.push([...k.p(0, 0.22, 0), 0]);
    for (const [x, z, R] of [[0.25, 0.35, 0.52], [1.35, -0.25, 0.46]]) {
      const e = B.auf(x, z);
      for (const a of [0.4, 2.5, 4.6]) pfosten(g, e, Math.sin(a) * R * 0.7, Math.cos(a) * R * 0.7, -0.1, 0.3, 0.09, S.tc);
      Z.kuebel(g, e, 0, 0.26, 0, R, 0.46, r, 0, S);
      g.cyl(e, 0, 0.62, 0, R * 0.9, R * 0.9, 0.02, 14, hex(0x7fb0b4));
      for (let i = 0; i < 12; i++) g.sphere(e.p(r.r(-R, R) * 0.65, 0.65, r.r(-R, R) * 0.65), 0.06, 0.04, 0.06, hex(0xf2f5f3), 0, 5, 3);
      // Waschbrett und Stampfer
      holz(g, () => g.hex8([[-0.18, 0.45, 0.05], [0.18, 0.45, 0.05], [0.18, 1.02, R + 0.06], [-0.18, 1.02, R + 0.06], [-0.18, 0.45, 0.02], [0.18, 0.45, 0.02], [0.18, 1.02, R + 0.03], [-0.18, 1.02, R + 0.03]].map((p) => e.p(...p)), vary(r, S.wc, 0.1)));
      for (let i = 0; i < 6; i++) g.tube(e.p(-0.15, 0.62 + i * 0.06, 0.12 + R * 0.12 + i * R * 0.1), e.p(0.15, 0.62 + i * 0.06, 0.12 + R * 0.12 + i * R * 0.1), 0.014, mal(S.wc, 0.8), 4);
      const p = e.p(0, 0, R + 0.42),
        q = e.p(0, 0, R + 0.85);
      g.out.platz.push({ k: 'markt', x: p[0], z: p[2], a: e.r + Math.PI, e: [q[0], q[2]] });
    }
    oben = 1.8;
  }
  // Körbe voll Wäsche
  for (let i = 0; i < (so === 'bottich' ? 3 : 2); i++) {
    const e = B.auf((i % 2 ? 1 : -1) * r.r(0.7, 1.7), (so === 'haus' ? 0.95 : so === 'treppe' ? 2.0 : 1.15) * (i % 3 ? 1 : -1));
    Z.korb(g, e, 0, 0, 0, 0.3, 0.3, r);
    haufen(g, e, 0, 0.22, 0, 0.24, r);
  }
  if (r.is(0.7)) Z.eimer(g, B.auf(r.r(-1.4, 1.4), so === 'treppe' ? -2.0 : -1.25), 0, 0, 0, r, S.wc, 1);
  g.out.top = f.y + oben;
  return g;
}
function zulaufMitte(g, f, q, c, r) {
  const y = q.y + 0.75;
  dreh(g, f, [[0.24, 0], [0.2, q.y + 0.1], [0.13, q.y + 0.2], [0.12, y], [0.2, y + 0.08], [0.2, y + 0.14], [0.08, y + 0.24], [0.13, y + 0.36], [0, y + 0.48]], 10, (i, j) => mal(c, j % 2 ? 0.93 : 1.06));
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094,
      p = speier(g, f, Math.sin(a) * 0.12, y - 0.1, Math.cos(a) * 0.12, a, r, mal(c, 1.1), 1, 0.2);
    Z.strahl(g, p, f.p(Math.sin(a) * 0.72, q.y + 0.02, Math.cos(a) * 0.72), 0.02, r);
  }
}
