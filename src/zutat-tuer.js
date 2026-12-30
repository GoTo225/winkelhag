// Detailmodus: Türen und Tore, Fenster, Treppen und Vorbauten. Gesammelt in zutat-wand.js
import * as T from './zutat-teile.js';
import * as RT from './rathaus-teile.js';
import * as CH from './church.js';
import { brote, brezel, markise } from './gilde-teile.js';
import { gefaess } from './werk-teile.js';
import { heu } from './hof-teile.js';
import { HOCH, hochtreppe, hochrampe } from './zutat-lauf.js';
const { zutat, P, B2, Z, HO, K, M, PAL, IRON, GOLD, DARK, LEAF, LEINEN, LICHT, NACHT, WEISS, KUPFER, TUCH, stoneC, hex, vary, lerp, clamp, TAU, mixc, hyp, mal, boxMap, Frame, wallMap, H, ST, holz, steinig, vor, ab, quer, grund, fenster, scheibe, eckig, pult, giebeldach, buege, laub, lampe, hlaterne, tuerort, stufen, ast, dreh, gross, mini } = T;
const GT = 'Türen und Tore',
  GF = 'Fenster',
  GV = 'Treppen und Vorbauten';
// Höhe eines Bogens A über dem Kämpfer an der Stelle x
const steig = (A, x) => {
  let a = 0,
    b = A.rise;
  for (let i = 0; i < 9; i++) A.half((a + b) / 2) > Math.abs(x) ? (a = (a + b) / 2) : (b = (a + b) / 2);
  return a;
};
// Türblatt aus Brettern mit Muster, vorn bei o. A: Bogen über s, sonst eckig bis h
// art: bretter, kassette, raute, zier, glas. Mitte bei u
function blatt(z, { u = 0, w, h, A = null, s = h, o = 0.1, c = z.S.pt, art = 'bretter', griff = 1, bv = 0 }) {
  const { g, m, r, S } = z,
    n = Math.max(3, Math.round(w / 0.19)),
    top = (x) => (A ? s + steig(A, x - u) : h),
    d = mal(c, 0.62),
    k = g.mk;
  grund(g, m, w + 0.1, bv - 0.05, A ? s : h, NACHT, 0.02, u);
  g.mk = M.wood;
  for (let i = 0; i < n; i++) {
    const a = u - w / 2 + (w * i) / n + 0.004,
      b = u - w / 2 + (w * (i + 1)) / n - 0.004,
      e = o + r() * 0.012;
    g.hex8([m.at(a, bv, -0.02), m.at(b, bv, -0.02), m.at(b, top(b), -0.02), m.at(a, top(a), -0.02), m.at(a, bv, e), m.at(b, bv, e), m.at(b, top(b), e), m.at(a, top(a), e)], vary(r, c, 0.12), 0, 1);
  }
  const q = o + 0.012,
    ho = s - bv;
  if (art === 'kassette') {
    const l = vary(r, c, 0.06);
    for (const e of [-1, 1]) g.hx(m, u + e * (w / 2 - 0.05) - 0.05, u + e * (w / 2 - 0.05) + 0.05, bv, s - 0.02, q - 0.02, q + 0.03, l);
    for (const [a, b] of [[0.03, 0.42], [0.5, 0.94]]) {
      for (const y of [bv + ho * a, bv + ho * b]) g.hx(m, u - w / 2, u + w / 2, y - 0.045, y + 0.045, q - 0.02, q + 0.03, l);
      const N = w > 0.75 ? 2 : 1;
      for (let i = 0; i < N; i++) {
        const cw = (w - 0.2) / N,
          x = u - w / 2 + 0.1 + cw * (i + 0.5);
        g.hq(m, x - cw / 2 + 0.05, x + cw / 2 - 0.05, x - cw / 2 + 0.05, x + cw / 2 - 0.05, bv + ho * a + 0.08, bv + ho * b - 0.08, q - 0.02, q + 0.035, vary(r, mixc(c, WEISS, 0.12), 0.05), 0, q + 0.035, 0.04);
      }
    }
  } else if (art === 'raute') {
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) {
      const y = bv + 0.12 + (i * (ho - 0.3)) / 4;
      g.beam(m, u + e * 0.02, y + 0.26, u + e * (w / 2 - 0.05), y, 0.05, q - 0.02, q + 0.025, d);
    }
    g.hx(m, u - 0.03, u + 0.03, bv, s - 0.02, q - 0.02, q + 0.035, d);
  } else if (art === 'zier') {
    g.mk = 0;
    const e = M.zier + z.R(9).i(6);
    for (const [a, b] of [[0.05, 0.47], [0.53, 0.97]]) g.bild(m, u - w / 2 + 0.06, u + w / 2 - 0.06, bv + ho * a, bv + ho * b, q + 0.012, e, mixc(c, WEISS, 0.25));
  } else if (art === 'glas') {
    const a = bv + ho * 0.46,
      b = s - 0.12;
    scheibe(g, m, [eckig(u - w / 2 + 0.12, u + w / 2 - 0.12, a, b)], q + 0.012, P.GLASS, M.raute, r() * 0.9);
    for (const y of [a, b]) g.hx(m, u - w / 2 + 0.08, u + w / 2 - 0.08, y - 0.035, y + 0.035, q - 0.02, q + 0.045, d);
    for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) g.hx(m, u + x - 0.03, u + x + 0.03, a, b, q - 0.02, q + 0.045, d);
    g.hx(m, u - w / 2 + 0.12, u + w / 2 - 0.12, bv + 0.12, a - 0.12, q - 0.02, q + 0.025, vary(r, c, 0.1));
  } else {
    g.mk = 0;
    const e = griff < 0 ? 1 : -1;
    for (const y of [bv + ho * 0.16, bv + ho * 0.84]) {
      g.hx(m, Math.min(u + e * w * 0.48, u - e * w * 0.2), Math.max(u + e * w * 0.48, u - e * w * 0.2), y - 0.028, y + 0.028, q - 0.01, q + 0.022, IRON);
      g.arc(m, u - e * w * 0.24, y, 0.012, 0.055, 0, TAU, 5, q - 0.01, q + 0.022, IRON);
    }
  }
  g.mk = 0;
  if (griff) {
    const x = u + griff * w * 0.34,
      y = bv + Math.min(1.02, ho * 0.5);
    g.hx(m, x - 0.035, x + 0.035, y - 0.09, y + 0.09, q, q + 0.03, IRON);
    g.arc(m, x, y - 0.03, 0.035, 0.058, 0, TAU, 7, q + 0.03, q + 0.055, art === 'kassette' ? GOLD : IRON);
  }
  g.mk = k;
}
// Gewände aus Stein mit Bogen
function gewaende(z, w, s, A, { th = 0.24, o = 0.2, c = z.S.lt, u = 0 } = {}) {
  const { g, m, r } = z,
    f = () => stoneC(r, c, 0.55);
  A.ring(g, m, u, s, th, -0.14 - (w * w) / 9, o, f);
  for (const k of [-1, 1]) P.quoins(g, m, u + (k * w) / 2, k, -0.02, s, c, r, { o0: -0.14 - (w * w) / 9, o1: o - 0.02, w: [th * 0.85, th * 1.4], over: 0, h: 0.37 });
}
// Holzrahmen mit Sturz
function zarge(z, w, h, { t = 0.15, o = 0.19, u = 0, c = null, sturz = 0.2 } = {}) {
  const { g, m, r, S } = z,
    b = -0.14 - (w * w) / 9;
  holz(g, () => {
    for (const k of [-1, 1]) g.hx(m, u + k * (w / 2 + t / 2) - t / 2, u + k * (w / 2 + t / 2) + t / 2, -0.04, h + 0.02, b, o, vary(r, c || S.tc, 0.12));
    g.hq(m, u - w / 2 - t * 1.7, u + w / 2 + t * 1.7, u - w / 2 - t * 1.45, u + w / 2 + t * 1.45, h, h + sturz, b, o + 0.03, vary(r, c || S.tc, 0.12));
  });
}
const laterneWand = (z, u, v, s = 0.9) => {
  const { g, m } = z;
  g.tube(m.at(u, v + 0.42, -0.05), m.at(u, v + 0.42, 0.34), 0.02, IRON, 4);
  g.tube(m.at(u, v + 0.18, 0.02), m.at(u, v + 0.41, 0.24), 0.014, IRON, 4);
  hlaterne(g, m.at(u, v, 0.31), z.r, s);
};
// ---------- Türen ----------
const TUER = [
  zutat('haustuer', 'Haustür', GT, 'wand', [1.6, 2.5], [['Steinbogen', 'bogen'], ['Fachwerk', 'holz'], ['Prächtig', 'reich'], ['Klöntür', 'kloen'], ['Rund', 'rund'], ['Spitzbogen', 'spitz']], (z) => {
    tuerort(z);
    const { g, m, r, S, a } = z;
    if (a === 'rund') {
      // Kreisrunde Tür mit Knauf in der Mitte
      const R = 0.92,
        y = R - 0.06,
        c = S.pt,
        n = 9;
      g.cyl({ p: (x, v, q) => m.at(x, y + q, v - 0.25) }, 0, 0, 0, R + 0.1, R + 0.1, 0.28, 18, NACHT);
      holz(g, () => {
        for (let i = 0; i < n; i++) {
          const x0 = -R + (2 * R * i) / n + 0.004,
            x1 = -R + (2 * R * (i + 1)) / n - 0.004,
            q = (x) => Math.sqrt(Math.max(0, R * R - x * x)) * 0.995;
          g.hex8([m.at(x0, y - q(x0), 0), m.at(x1, y - q(x1), 0), m.at(x1, y + q(x1), 0), m.at(x0, y + q(x0), 0), m.at(x0, y - q(x0), 0.1), m.at(x1, y - q(x1), 0.1), m.at(x1, y + q(x1), 0.1), m.at(x0, y + q(x0), 0.1)], vary(r, c, 0.12), 0, 1);
        }
        g.arc(m, 0, y, R * 0.52, R * 0.6, 0, TAU, 18, 0.08, 0.135, vary(r, mal(c, 0.7), 0.05));
      });
      steinig(g, () => g.arc(m, 0, y, R, R + 0.24, 0, TAU, 17, -0.2, 0.2, () => stoneC(r, S.lt, 0.55)));
      g.sphere(m.at(0, y, 0.15), 0.07, 0.07, 0.07, GOLD, 0, 8, 6);
      for (const e of [-0.4, 0.4]) g.hx(m, -R * 0.9, -R * 0.1, y + e - 0.028, y + e + 0.028, 0.09, 0.14, IRON);
      laterneWand(z, 1.32, 1.45, 0.8);
      if (z.unten) stufen(z, 1.5, 0.1, { art: 1 });
      return;
    }
    const w = 1.05,
      h = a === 'spitz' ? 2.35 : 2.08,
      A = a === 'bogen' ? T.P.mkArch(w, 0, r.p([0, 0.25])) : a === 'spitz' ? P.mkArch(w, w * 0.45) : a === 'reich' ? P.mkArch(w) : null,
      s = A ? h - A.rise : h;
    if (a === 'kloen') {
      // Unten zu, oben offen: drinnen brennt Licht
      const hu = 1.08;
      grund(g, m, w + 0.08, -0.05, h, NACHT, 0.02);
      scheibe(g, m, [eckig(-w / 2, w / 2, hu, h)], 0.035, mixc(LICHT, hex(0x8a5a2a), 0.4), M.klar, 0.35);
      blatt(z, { w, h: hu, o: 0.13, griff: 0, art: 'kassette' });
      H(g, m, -w / 2 - 0.02, w / 2 + 0.02, hu - 0.02, hu + 0.05, 0, 0.22, S.tc);
      zarge(z, w, h, { sturz: 0.22 });
      const d = r.is(0.5) ? 1 : -1;
      HO.fluegel(g, HO.angel(m, (-d * w) / 2 - d * 0.06, hu + 0.08, d, -2.75, 0.24), d, w - 0.04, h - hu - 0.12, r, S.pt, mal(S.pt, 0.7));
      if (r.is(0.6)) T.katze(g, z.f.sub(0.12 * d, hu + 0.05, 0.13, r.r(-0.5, 0.5)), r, 'sitz');
      else mini.pot(g, gross(z.f.sub(0.15 * d, hu + 0.05, 0.12), 0.55), r);
      lampe(g, m.at(0, 1.5, 0.7), 3);
    } else {
      blatt(z, { w, h, A, s, art: a === 'bogen' ? r.p(['bretter', 'raute', 'bretter']) : a === 'spitz' ? 'bretter' : a === 'reich' ? 'kassette' : r.p(['zier', 'kassette', 'glas']), griff: r.is(0.5) ? 1 : -1 });
      if (A) gewaende(z, w, s, A, { th: a === 'reich' ? 0.16 : 0.25 });
      else {
        zarge(z, w, h);
        // Oberlicht unter kleinem Brett
        fenster(z, 0, h + 0.22, w - 0.1, 0.3, { cols: 4, lead: 0 });
        H(g, m, -w / 2 - 0.3, w / 2 + 0.3, h + 0.6, h + 0.68, -0.1, 0.42, vary(r, S.tc, 0.1));
        for (const k of [-1, 1]) g.mk = M.wood, g.hq(m, k * 0.7 - 0.05, k * 0.7 + 0.05, k * 0.7 - 0.05, k * 0.7 + 0.05, h + 0.3, h + 0.6, -0.1, 0.12, S.tc, 0, 0.36), (g.mk = M.box);
      }
      if (a === 'reich') {
        // Säulen und Giebel
        steinig(g, () => {
          for (const k of [-1, 1]) {
            const x = k * 0.88;
            g.hx(m, x - 0.15, x + 0.15, -0.1, 0.24, -0.2, 0.36, stoneC(r, S.lt, 0.4));
            g.hx(m, x - 0.15, x + 0.15, h + 0.08, h + 0.24, -0.2, 0.36, stoneC(r, S.lt, 0.4));
          }
          g.hx(m, -1.12, 1.12, h + 0.24, h + 0.42, -0.2, 0.4, stoneC(r, S.lt, 0.3));
          g.hq(m, -1.16, 1.16, -0.04, 0.04, h + 0.42, h + 0.95, -0.2, 0.36, stoneC(r, S.lt, 0.3));
        });
        for (const k of [-1, 1]) dreh(g, z.f, [[0.1, 0.24], [0.115, 0.34], [0.09, 0.42], [0.1, 0.9], [0.08, h - 0.08], [0.12, h], [0.12, h + 0.08]], 10, vary(r, S.lt, 0.05), { x: k * 0.88, z: 0.22 });
        RT.ZEICHEN[r.p(['stern', 'krone', 'aehre'])](g, boxMap({ p: (x, y, o) => m.at(x * 0.75, h + 0.62 + y * 0.75, 0.38 + o) }));
      }
      if (a === 'spitz') laterneWand(z, 0.95, 1.6, 0.85);
    }
    if (z.unten) stufen(z, w + 0.45);
  }, [0.7, 1.4]),
  zutat('doppeltuer', 'Doppeltür', GT, 'wand', [2.3, 2.8], [['Steinbogen', 'bogen'], ['Kassetten', 'kass'], ['Glastür', 'glas'], ['Beschlagen', 'eisen'], ['Flachbogen', 'flach']], (z) => {
    tuerort(z);
    const { g, m, r, S, a } = z,
      w = 1.7,
      A = a === 'bogen' ? P.mkArch(w) : a === 'eisen' ? P.mkArch(w, w * 0.32) : a === 'flach' ? P.mkArch(w, 0, 0.9) : null,
      h = { bogen: 2.55, eisen: 2.75, flach: 2.4, kass: 2.25, glas: 2.25 }[a],
      s = A ? h - A.rise : h,
      art = { bogen: 'bretter', kass: 'kassette', glas: 'glas', eisen: 'bretter', flach: 'raute' }[a];
    for (const k of [-1, 1]) {
      // jeder Flügel folgt seiner Hälfte des Bogens
      const B = A && { rise: A.rise, half: A.half };
      if (B) {
        const n = 5,
          c = S.pt;
        holz(g, () => {
          for (let i = 0; i < n; i++) {
            const [p, q] = [(k * (w / 2) * i) / n, (k * (w / 2) * (i + 1)) / n].sort((x, y) => x - y),
              e = 0.1 + r() * 0.012;
            g.hex8([m.at(p + 0.004, 0, 0), m.at(q - 0.004, 0, 0), m.at(q - 0.004, s + steig(B, q), 0), m.at(p + 0.004, s + steig(B, p), 0), m.at(p + 0.004, 0, e), m.at(q - 0.004, 0, e), m.at(q - 0.004, s + steig(B, q), e), m.at(p + 0.004, s + steig(B, p), e)], vary(r, c, 0.12), 0, 1);
          }
          if (a === 'flach') for (let i = 0; i < 4; i++) g.beam(m, k * 0.05, 0.35 + i * 0.45, k * 0.8, 0.1 + i * 0.45, 0.05, 0.09, 0.135, mal(c, 0.65));
        });
        for (const y of a === 'eisen' ? [0.25, 0.75, 1.25, 1.75] : a === 'flach' ? [] : [0.3, 1.45]) {
          const [p, q] = [k * 0.83, k * 0.2].sort((x, y) => x - y);
          g.hx(m, p, q, y - 0.03, y + 0.03, 0.09, 0.14, IRON);
          for (const e of [-1, 1]) g.beam(m, k * 0.26, y, k * 0.12, y + e * 0.11, 0.035, 0.09, 0.138, IRON);
        }
        if (a === 'eisen') for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.sphere(m.at(k * (0.22 + j * 0.24), 0.5 + i * 0.5, 0.115), 0.028, 0.028, 0.024, IRON, 0, 5, 3);
        g.arc(m, k * 0.14, 1.05, 0.045, 0.07, 0, TAU, 8, 0.12, 0.15, a === 'bogen' ? GOLD : IRON);
      } else blatt(z, { u: (k * w) / 4, w: w / 2 - 0.01, h, art, griff: -k });
    }
    grund(g, m, w + 0.05, -0.05, s, NACHT, 0.02);
    H(g, m, -0.045, 0.045, 0, h - 0.04, 0.05, 0.155, mal(S.pt, 0.62));
    if (A) gewaende(z, w, s, A, { th: 0.28 });
    else {
      zarge(z, w, h, { t: 0.17, sturz: 0.24 });
      if (a === 'kass') {
        steinig(g, () => {
          g.hx(m, -1.25, 1.25, h + 0.24, h + 0.38, -0.15, 0.34, S.lt);
          g.arc(m, 0, h + 0.38, 0, 0.55, 0, Math.PI, 9, -0.15, 0.22, mixc(S.pt, WEISS, 0.2));
          g.arc(m, 0, h + 0.38, 0.55, 0.67, 0, Math.PI, 9, -0.15, 0.31, () => stoneC(r, S.lt, 0.4));
        });
        RT.ZEICHEN[r.p(['stern', 'aehre', 'krone', 'schluessel'])](g, boxMap({ p: (x, y, o) => m.at(x * 1.1, h + 0.63 + y * 0.9, 0.25 + o) }));
      } else fenster(z, 0, h + 0.26, w - 0.1, 0.34, { cols: 6, lead: 0 });
    }
    for (const k of [-1, 1]) if (a !== 'glas' || k > 0) laterneWand(z, k * 1.28, 1.6, 0.85);
    if (z.unten) stufen(z, w + 0.6);
  }, [0.7, 1.4]),
  zutat('hintertuer', 'Hintertür', GT, 'wand', [1.2, 2.1], [['Bretter', 'brett'], ['Stalltür', 'stall'], ['Schief', 'schief'], ['Mit Dächlein', 'dach']], (z) => {
    tuerort(z);
    const { g, m, r, S, a } = z,
      w = 0.86,
      h = a === 'schief' ? 1.68 : 1.85,
      c = r.p([S.wc, S.wc, mixc(S.pt, S.wc, 0.5)]);
    if (a === 'schief') {
      const n = z.m,
        d = r.p([-1, 1]) * 0.07;
      z.m = { ...n, at: (u, v, o) => n.at(u + v * d, v + u * d * 0.6, o) };
    }
    if (a === 'stall') {
      const F = HO.angel(z.m, -w / 2 + 0.02, 0.02, 1, 0, 0.1);
      grund(g, m, w + 0.05, -0.05, h, NACHT, 0.02);
      HO.fluegel(g, F, 1, w - 0.03, h * 0.54, r, c, mal(c, 0.7));
      HO.fluegel(g, F.sub(0, h * 0.54 + 0.04, 0), 1, w - 0.03, h * 0.46 - 0.06, r, c, mal(c, 0.7));
      for (let i = 0; i < 12; i++) heu(g, m.at(r.r(-0.5, 0.5), -0.1 + r() * 0.1, 0.16 + r() * 0.3), [0, 1, 0], r);
    } else {
      blatt(z, { w, h, c, griff: 1, o: 0.09 });
      H(g, z.m, -w / 2 + 0.04, w / 2 - 0.04, h * 0.2, h * 0.27, 0.09, 0.135, mal(c, 0.7));
      H(g, z.m, -w / 2 + 0.04, w / 2 - 0.04, h * 0.74, h * 0.81, 0.09, 0.135, mal(c, 0.7));
      holz(g, () => g.beam(z.m, -w / 2 + 0.1, h * 0.28, w / 2 - 0.1, h * 0.73, 0.1, 0.09, 0.13, mal(c, 0.75)));
      if (a === 'brett') g.arc(z.m, 0, h * 0.89, 0, 0.055, 0, TAU, 7, 0.09, 0.115, DARK);
    }
    zarge(z, w, h, { t: 0.12, sturz: 0.15, o: 0.17 });
    if (a === 'dach') {
      for (const k of [-1, 1]) buege(g, m, k * 0.56, h - 0.15, h + 0.3, 0.55, S.tc);
      pult(z, -0.78, 0.78, h + 0.28, h + 0.68, 0.75);
    }
    if (r.is(0.5) && !z.allein) {
      const e = z.f.sub(0.82, z.h(0.82, 0.3), 0.3);
      Z.eimer(g, e, 0, 0, 0, r, PAL.wood[0], 1);
    }
    if (z.unten) stufen(z, w + 0.3, 0.08);
  }, [0.7, 1.4]),
  zutat('ladentuer', 'Ladentür', GT, 'wand', [2.7, 2.8], [['Bäcker', 'back'], ['Krämer', 'kram'], ['Klappladen', 'klapp'], ['Apotheke', 'apo']], (z) => {
    tuerort(z);
    const { g, m, r, S, a } = z,
      d = r.p([-1, 1]),
      w = 0.95,
      h = 2.05,
      ud = d * 0.72,
      uf = -d * 0.62,
      c = a === 'apo' ? hex(0x2f5d4c) : S.pt;
    const m0 = z.m;
    z.m = ab(m0, ud);
    blatt(z, { w, h, art: 'glas', c, griff: d });
    zarge(z, w, h, { t: 0.12, c: mixc(c, S.tc, 0.4) });
    z.m = m0;
    // Fenster mit Auslage davor
    if (a === 'klapp') {
      grund(g, m, 1.36, 0.85, 2.0, NACHT, 0.02, uf);
      scheibe(g, m, [eckig(uf - 0.62, uf + 0.62, 0.92, 1.95)], 0.035, mixc(LICHT, hex(0x7a4a22), 0.45), M.klar, 0.3);
      holz(g, () => {
        for (const k of [-1, 1]) g.hx(m, uf + k * 0.68 - 0.06, uf + k * 0.68 + 0.06, 0.85, 2.05, -0.3, 0.17, S.tc);
        for (let i = 0; i < 3; i++) g.hx(m, uf - 0.66, uf + 0.66, 0.86, 0.92, 0.06 + i * 0.19, 0.24 + i * 0.19, vary(r, S.wc, 0.12));
        for (let i = 0; i < 4; i++) g.beam(quer(m, uf), 0.1 + i * 0.17, 2.03 + i * 0.075, 0.26 + i * 0.17, 2.1 + i * 0.075, 0.04, -0.68, 0.68, vary(r, c, 0.12));
      });
      for (const k of [-1, 1]) {
        g.tube(m.at(uf + k * 0.6, 0.55, 0), m.at(uf + k * 0.6, 0.86, 0.56), 0.025, IRON, 4);
        g.tube(m.at(uf + k * 0.62, 1.7, 0.1), m.at(uf + k * 0.62, 2.28, 0.72), 0.016, IRON, 4);
      }
      for (let i = 0; i < 4; i++) gefaess(g, z.f, uf - 0.45 + i * 0.3, 0.93, 0.35, r.r(0.26, 0.4), r);
    } else {
      fenster(z, uf, 0.95, 1.2, 1.05, { cols: 3, lead: 0, frame: mixc(c, S.tc, 0.35) });
      holz(g, () => {
        g.hx(m, uf - 0.7, uf + 0.7, 0.76, 0.84, -0.1, 0.5, vary(r, S.wc, 0.1));
        for (const k of [-1, 1]) g.hq(m, uf + k * 0.55 - 0.04, uf + k * 0.55 + 0.04, uf + k * 0.55 - 0.04, uf + k * 0.55 + 0.04, 0.45, 0.76, -0.1, 0.06, S.tc, 0, 0.42);
      });
      const e = z.f.sub(uf, 0.84, 0.36);
      if (a === 'back') brote(g, e, 1.3, r, { reihen: 1 });
      else if (a === 'apo') for (let i = 0; i < 6; i++) gefaess(g, z.f, uf - 0.55 + i * 0.22, 0.84, 0.36, r.r(0.2, 0.32), r, { k: 'vase' });
      else for (let i = 0; i < 3; i++) T.obst(g, z.f.sub(uf - 0.42 + i * 0.42, 0.84, 0.34, r()), 0.19, 0.17, r, r.p([hex(0xc7402e), hex(0x7fa03a), hex(0xe0902f), hex(0x7a4a8a)]));
    }
    // Ladenbrett mit Zeichen
    H(g, m, -1.32, 1.32, h + 0.28, h + 0.68, -0.15, 0.2, c);
    for (const y of [0.25, 0.69]) H(g, m, -1.36, 1.36, h + y, h + y + 0.06, -0.15, 0.25, mal(S.tc, 1));
    const art = { back: ['brezel', 'aehre', 'brezel'], kram: ['waage', 'krone', 'waage'], klapp: ['krug', 'stern', 'krug'], apo: ['stern', 'zuber', 'stern'] }[a];
    art.forEach((k, i) => RT.ZEICHEN[k](g, boxMap({ p: (x, y, o) => m.at((i - 1) * 0.85 + x * 0.7, h + 0.5 + y * 0.62, 0.22 + o) })));
    if (a === 'back' || a === 'kram') markise(g, m, -1.35, 1.35, h + 1.25, 0.85, r, S.fa, 0.42);
    hlaterne(g, m.at(ud - d * 0.66, 1.75, 0.3), r, 0.8);
    g.tube(m.at(ud - d * 0.66, 2.02, -0.05), m.at(ud - d * 0.66, 2.02, 0.3), 0.018, IRON, 4);
    if (z.unten) {
      const n = z.m;
      z.m = ab(n, ud);
      const hh = z.h;
      z.h = (x, y) => hh(x + ud, y);
      stufen(z, w + 0.4);
    }
  }, [0.7, 1.4]),
  zutat('torbogen', 'Torbogen', GT, 'wand', [3.4, 3.6], [['Rundbogen', 'rund'], ['Spitzbogen', 'spitz'], ['Fachwerk', 'fach'], ['Fallgitter', 'gitter'], ['Mit Wappen', 'wappen']], (z) => {
    z.tief = z.tief ?? null;
    const v0 = z.tief !== null && z.tief < 2.4 ? -z.tief + 0.02 : 0,
      h0 = z.h;
    z.m = ab(z.m, 0, v0);
    z.f = z.f.sub(0, v0, 0);
    z.h = (x, y) => h0(x, y) - v0;
    const { g, m, r, S, a } = z,
      w = 2.35,
      A = P.mkArch(w, a === 'spitz' ? w * 0.36 : 0, a === 'fach' ? 0.7 : 0),
      h = a === 'spitz' ? 3.3 : a === 'fach' ? 2.7 : 3.0,
      s = h - A.rise,
      tief = 0.52,
      N = 7;
    // Durchgang: gemalte Tiefe, jeder Ring kleiner und dunkler, hinten Tageslicht
    const rand = [[-w / 2, 0], [-w / 2, s]];
    for (let i = 1; i < N * 2; i++) {
      const x = -w / 2 + (w * i) / (N * 2);
      rand.push([x, s + steig(A, x)]);
    }
    rand.push([w / 2, s], [w / 2, 0]);
    const fl = [0, h * 0.4],
      k = (p, t) => [lerp(p[0], fl[0], t), lerp(p[1], fl[1], t)],
      T0 = [0, 0.16, 0.29, 0.4, 0.49, 0.56],
      kopf = vary(r, S.sc, 0.05);
    g.mk = 0;
    grund(g, m, w + 0.2, -0.3, s, NACHT, 0.05);
    for (let j = 0; j < 5; j++) {
      const c = mal(kopf, [0.5, 0.34, 0.22, 0.14, 0.2][j]),
        o = (t) => 0.13 - t * 0.02;
      for (let i = 0; i < rand.length - 1; i++) {
        const [p, q] = [rand[i], rand[i + 1]];
        g.quad(...[k(p, T0[j]), k(q, T0[j]), k(q, T0[j + 1]), k(p, T0[j + 1])].map(([x, y], n) => m.at(x, y, o(T0[n < 2 ? j : j + 1]))), vary(r, c, 0.12));
      }
      // Pflaster
      for (let i = 0; i < 6; i++) {
        const e = (i0, t) => k([-w / 2 + (w * i0) / 6, 0], t);
        g.quad(...[e(i, T0[j]), e(i + 1, T0[j]), e(i + 1, T0[j + 1]), e(i, T0[j + 1])].map(([x, y]) => m.at(x, y, 0.132)), vary(r, mal(mixc(S.lt, hex(0x8a7a60), 0.5), [0.62, 0.46, 0.34, 0.28, 0.34][j]), 0.16));
      }
    }
    const L = rand.map((p) => k(p, 0.56)),
      gr = hex(0x8fae5c),
      hi = hex(0xc6d6dc);
    for (let i = 0; i < L.length - 1; i++) g.quad(m.at(0, fl[1], 0.12), m.at(...L[i], 0.12), m.at(...L[i + 1], 0.12), m.at(0, fl[1], 0.12), i === 0 || i === L.length - 2 ? mixc(gr, hi, 0.35) : hi);
    g.quad(...[[L[0][0], L[0][1]], [L.at(-1)[0], L.at(-1)[1]], [L.at(-1)[0], fl[1] * 0.88], [L[0][0], fl[1] * 0.88]].map(([x, y]) => m.at(x, y, 0.124)), gr);
    g.quad(...[[-0.28, L[0][1]], [0.28, L[0][1]], [0.1, fl[1] * 0.88], [-0.1, fl[1] * 0.88]].map(([x, y]) => m.at(x, y, 0.127)), hex(0xb9a57c));
    // Laterne im Gewölbe, warmer Schein auf den Seiten
    hlaterne(g, m.at(0, h - 0.95, 0.24), r, 1, 5);
    g.tube(m.at(0, h - 0.58, 0.24), m.at(0, h + 0.05, 0.24), 0.014, IRON, 4);
    if (a === 'fach') {
      holz(g, () => {
        for (const e of [-1, 1]) {
          g.hx(m, e * 1.35 - 0.17, e * 1.35 + 0.17, 0.35, 3.15, -0.6, tief, vary(r, S.tc, 0.1));
          const q = [];
          for (let i = 0; i <= 5; i++) {
            const x = (w / 2) * (1 - i / 5);
            q.push([e * x, s + steig(A, x) + 0.12]);
          }
          T.bogenlinie(g, m, q, 0.27, 0.02, tief - 0.08, () => vary(r, S.tc, 0.08));
        }
        g.hx(m, -1.75, 1.75, 3.02, 3.32, -0.6, tief + 0.05, vary(r, S.tc, 0.1));
        for (let i = 0; i < 7; i++) g.hx(m, -1.5 + i * 0.5 - 0.09, -1.5 + i * 0.5 + 0.09, 3.32, 3.48, -0.3, tief + 0.16, vary(r, S.tc, 0.1));
        g.hx(m, -1.75, 1.75, 3.48, 3.6, -0.6, tief + 0.1, vary(r, S.tc, 0.1));
      });
      g.mk = M.putz;
      for (const e of [-1, 1]) for (let i = 0; i < 5; i++) {
        const [x0, x1] = [(w / 2) * (i / 5), (w / 2) * ((i + 1) / 5)],
          [p, q] = [e * x0, e * x1].sort((x, y) => x - y);
        g.hex8([m.at(p, s + steig(A, p) + 0.1, 0), m.at(q, s + steig(A, q) + 0.1, 0), m.at(q, 3.1, 0), m.at(p, 3.1, 0), m.at(p, s + steig(A, p) + 0.1, tief - 0.14), m.at(q, s + steig(A, q) + 0.1, tief - 0.14), m.at(q, 3.1, tief - 0.14), m.at(p, 3.1, tief - 0.14)], S.pc);
      }
      g.mk = 0;
      for (const e of [-1, 1]) ST(g, m, e * 1.35 - 0.26, e * 1.35 + 0.26, Math.min(-0.3, z.h(e, 0.4) - 0.4), 0.4, -0.6, tief + 0.08, stoneC(r, S.lt, 0.5));
    } else {
      const f = () => stoneC(r, S.lt, 0.6);
      A.ring(g, m, 0, s, 0.36, -0.7, tief, f);
      if (a !== 'gitter') A.ring(g, m, 0, s, 0.12, -0.1, tief - 0.16, () => stoneC(r, mal(S.lt, 0.86), 0.5));
      for (const e of [-1, 1]) {
        const y0 = Math.min(z.h(e * 1.4, 0.3), 0) - 0.35;
        P.quoins(g, m, (e * w) / 2, e, y0, s - 0.12, S.lt, r, { o0: -0.7, o1: tief - 0.02, w: [0.4, 0.58], over: 0, h: 0.42 });
        steinig(g, () => {
          g.hx(m, e * (w / 2 + 0.24) - 0.33, e * (w / 2 + 0.24) + 0.33, s - 0.14, s + 0.03, -0.6, tief + 0.09, f());
          // Prellstein
          g.hq(m, e * 1.17 - 0.13, e * 1.17 + 0.13, e * 1.2 - 0.09, e * 1.2 + 0.09, y0, 0.5, tief - 0.1, tief + 0.26, f(), 0, tief + 0.1);
        });
      }
      if (a === 'gitter') {
        const unten = h * 0.52;
        holz(g, () => {
          for (let i = -3; i <= 3; i++) {
            const x = i * 0.34;
            g.hx(m, x - 0.045, x + 0.045, unten, s + steig(A, x) + 0.05, 0.26, 0.34, vary(r, S.tc, 0.1));
            g.hq(m, x - 0.045, x + 0.045, x - 0.004, x + 0.004, unten, unten - 0.17, 0.27, 0.33, IRON);
          }
          for (let y = unten + 0.2; y < h - 0.3; y += 0.34) {
            const b = y > s ? A.half(y - s) : w / 2;
            g.hx(m, -b, b, y - 0.04, y + 0.04, 0.24, 0.36, vary(r, S.tc, 0.1));
          }
        });
      }
      if (a === 'wappen') {
        RT.wappen(g, m, 0, h + 0.6, 0.62, r, tief - 0.12);
        steinig(g, () => {
          g.hx(m, -0.62, 0.62, h + 0.02, h + 0.14, -0.3, tief + 0.04, f());
          g.hx(m, -0.6, 0.6, h + 0.14, h + 1.1, -0.3, tief - 0.13, f());
          g.hq(m, -0.72, 0.72, -0.1, 0.1, h + 1.1, h + 1.5, -0.3, tief - 0.02, f());
        });
        for (const e of [-1, 1]) g.sphere(m.at(e * 0.98, h * 0.98, tief - 0.1), 0.17, 0.17, 0.17, S.lt, 0, 9, 7);
      }
    }
    for (const e of a === 'spitz' ? [-1, 1] : []) fackelkopf(z, e * 1.95, 1.75);
  }, [0.6, 1.3]),
  zutat('scheunentor', 'Scheunentor', GT, 'wand', [3.0, 2.9], [['Zu', 'zu'], ['Offen', 'auf'], ['Schiebetor', 'schieb'], ['Mit Schlupftür', 'schlupf'], ['Rundbogen', 'bogen']], (z) => {
    const v0 = z.tief !== null && z.tief < 2.2 ? -z.tief + 0.05 : 0,
      hh = z.h;
    z.m = ab(z.m, 0, v0);
    z.f = z.f.sub(0, v0, 0);
    z.h = (x, y) => hh(x, y) - v0;
    const { g, m, r, S, a } = z,
      w = 2.4,
      h = a === 'bogen' ? 2.75 : 2.45,
      c = r.p([S.pt, S.wc, mixc(S.pt, S.wc, 0.5)]),
      l = r.is(0.55) ? mixc(WEISS, S.tc, 0.15) : S.tc,
      A = a === 'bogen' ? P.mkArch(w, 0, 0.5) : null;
    grund(g, m, w + 0.1, -0.05, A ? h - A.rise : h, NACHT, 0.03);
    if (a === 'auf') {
      // Heuberg im Dunkeln, ein Flügel steht offen
      const e = z.f.sub(0.25, 0, -0.02);
      g.sphere(e.p(0, 0.1, -0.1), 0.95, 0.95, 0.24, mal(HO.HEU, 0.62), 0, 11, 7);
      for (let i = 0; i < 90; i++) {
        const t = r() * Math.PI,
          q = Math.sqrt(r());
        heu(g, e.p(Math.cos(t) * q * 0.95, 0.06 + Math.sin(t) * q * 0.92, 0.05 + (1 - q) * 0.16), [Math.cos(t) * 0.4, 0.6, 0.7], r);
      }
      for (const k of [-1, 1]) HO.fluegel(g, HO.angel(m, k * (w / 2 + 0.02), 0.04, -k, -2.35 - r() * 0.4, 0.2), -k, w / 2 - 0.02, h - 0.06, r, c, l);
      for (let i = 0; i < 26; i++) heu(g, m.at(r.r(-1.2, 1.2), z.h(0, 0.6) + 0.04, r.r(0.15, 1)), [0, 1, 0], r, HO.STROH);
    } else if (a === 'schieb') {
      const d = r.p([-1, 1]);
      HO.fluegel(g, z.f.sub(-w / 2 + d * 0.35, 0.03, 0.17), 1, w * 0.98, h - 0.05, r, c, l, 0);
      holz(g, () => {
        g.beam(m, -w / 2 + d * 0.35 + 0.1, 0.25, w / 2 + d * 0.35 - 0.1, h - 0.3, 0.12, 0.16, 0.235, vary(r, l, 0.08));
        g.beam(m, -w / 2 + d * 0.35 + 0.1, h - 0.3, w / 2 + d * 0.35 - 0.1, 0.25, 0.12, 0.155, 0.23, vary(r, l, 0.08));
      });
      g.hx(m, -w / 2 - 0.3 + Math.min(0, d), w / 2 + 0.3 + Math.max(0, d), h + 0.02, h + 0.1, 0.1, 0.2, IRON);
      for (const k of [-0.75, 0.75]) {
        g.arc(m, k + d * 0.35, h + 0.12, 0, 0.11, 0, TAU, 8, 0.2, 0.25, IRON);
        g.hx(m, k + d * 0.35 - 0.035, k + d * 0.35 + 0.035, h - 0.3, h + 0.12, 0.2, 0.245, IRON);
      }
    } else if (A) {
      const s = h - A.rise;
      holz(g, () => {
        const n = 12;
        for (let i = 0; i < n; i++) {
          const p = -w / 2 + (w * i) / n + 0.005,
            q = p + w / n - 0.01,
            e = 0.1 + r() * 0.015;
          g.hex8([m.at(p, 0, 0), m.at(q, 0, 0), m.at(q, s + steig(A, q), 0), m.at(p, s + steig(A, p), 0), m.at(p, 0, e), m.at(q, 0, e), m.at(q, s + steig(A, q), e), m.at(p, s + steig(A, p), e)], vary(r, c, 0.14), 0, 1);
        }
        for (const k of [-1, 1]) {
          for (const y of [0.2, 1.05, s - 0.1]) g.hx(m, k * 0.6 - 0.56, k * 0.6 + 0.56, y - 0.06, y + 0.06, 0.09, 0.15, l);
          g.beam(m, k * 1.1, 0.27, k * 0.1, 0.98, 0.1, 0.09, 0.145, l);
          g.beam(m, k * 1.1, 1.12, k * 0.1, s - 0.17, 0.1, 0.09, 0.145, l);
        }
      });
      gewaende(z, w, s, A, { th: 0.32 });
    } else
      for (const k of [-1, 1]) HO.fluegel(g, HO.angel(m, k * (w / 2 - 0.01), 0.03, -k, 0, 0.1), -k, w / 2 - 0.015, h - 0.04, r, c, l);
    if (a === 'schlupf') {
      // kleine Tür im großen Flügel
      const x = 0.6;
      H(g, m, x - 0.4, x + 0.4, 0.08, 1.72, 0.12, 0.17, mal(l, 0.9));
      H(g, m, x - 0.34, x + 0.34, 0.12, 1.66, 0.15, 0.19, vary(r, mixc(c, WEISS, 0.12), 0.08));
      g.arc(m, x, 1.35, 0, 0.09, 0, TAU, 7, 0.17, 0.2, DARK);
      for (const y of [0.4, 1.1]) g.hx(m, x - 0.36, x + 0.1, y - 0.025, y + 0.025, 0.18, 0.21, IRON);
      g.hx(m, x + 0.22, x + 0.28, 0.8, 0.95, 0.18, 0.23, IRON);
    }
    if (!A) zarge(z, w, h, { t: 0.2, o: 0.2, sturz: 0.26 });
    if (a === 'zu' || a === 'schlupf') {
      H(g, m, -0.75, 0.75, 1.08, 1.2, 0.2, 0.27, vary(r, S.tc, 0.1));
      for (const k of [-1, 1]) g.hx(m, k * 0.55 - 0.05, k * 0.55 + 0.05, 1.0, 1.26, 0.13, 0.3, IRON);
    }
  }, [0.6, 1.3]),
  zutat('kellerluke', 'Kellerluke', GT, 'wand', [1.8, 1.1], [['Zu', 'zu'], ['Offen', 'auf'], ['Halb offen', 'halb'], ['Kellerfenster', 'gitter']], (z) => {
    // rutscht an der Wand hinab auf den Boden. Weit oben bleibt es ein kurzer Kasten statt eines Turms
    const v0 = z.tief !== null && z.tief < 4.5 ? -z.tief : 0,
      { g, r, S, a } = z,
      m = ab(z.m, 0, v0),
      f = z.f.sub(0, v0, 0),
      c = r.p([S.wc, mixc(S.pt, S.wc, 0.45)]);
    if (a === 'gitter') {
      // Fenster dicht über dem Boden, das nachts leuchtet
      const n = z.m;
      z.m = m;
      grund(g, m, 1.1, 0.12, 0.75, S.lt, 0.05);
      const A = P.mkArch(0.9, 0, 0.3);
      scheibe(g, m, [eckig(-0.45, 0.45, 0.18, 0.5), eckig(-0.38, 0.38, 0.5, 0.64)], 0.13, P.GLASS, M.klar, 0.4);
      A.ring(g, m, 0, 0.5, 0.2, -0.2, 0.22, () => stoneC(r, S.lt, 0.5));
      for (const k of [-1, 1]) g.brick(m, k > 0 ? 0.45 : -0.7, k > 0 ? 0.7 : -0.45, 0.12, 0.5, -0.2, 0.2, stoneC(r, S.lt, 0.5));
      g.brick(m, -0.75, 0.75, -0.25, 0.16, -0.2, 0.28, stoneC(r, S.lt, 0.5));
      for (let i = 0; i < 5; i++) g.tube(m.at(-0.34 + i * 0.17, 0.14, 0.17), m.at(-0.34 + i * 0.17, 0.72 - Math.abs(i - 2) * 0.05, 0.17), 0.017, IRON, 5);
      g.tube(m.at(-0.45, 0.38, 0.17), m.at(0.45, 0.38, 0.17), 0.014, IRON, 4);
      z.m = n;
      return;
    }
    // Schräger Kasten: hinten 0.95 hoch, vorn 0.3, 1.5 tief
    const y1 = 0.95,
      y0 = 0.32,
      t = 1.45,
      b = 0.66,
      un = Math.max(Math.min(z.h(-b, t), z.h(b, t), z.h(0, t)) - v0 - 0.3, z.tief !== null && z.tief >= 4.5 ? -0.3 : -9);
    steinig(g, () => {
      for (const k of [-1, 1]) for (let i = 0; i < 4; i++) {
        const [o0, o1] = [lerp(-0.2, t, i / 4), lerp(-0.2, t, (i + 1) / 4)],
          y = (o) => lerp(y1, y0, clamp(o / t)),
          x = k * (b + 0.13);
        g.hex8([m.at(x - 0.13, un, o0 + 0.005), m.at(x + 0.13, un, o0 + 0.005), m.at(x + 0.13, y(o0), o0 + 0.005), m.at(x - 0.13, y(o0), o0 + 0.005), m.at(x - 0.13, un, o1 - 0.005), m.at(x + 0.13, un, o1 - 0.005), m.at(x + 0.13, y(o1), o1 - 0.005), m.at(x - 0.13, y(o1), o1 - 0.005)], stoneC(r, S.lt, 0.6));
      }
      g.hx(m, -b - 0.26, b + 0.26, un, y0 + 0.01, t, t + 0.22, stoneC(r, S.lt, 0.6));
    });
    // Treppe hinab, unten Licht
    g.mk = 0;
    g.hx(m, -b, b, un, 0.05, 0, t, NACHT);
    scheibe(g, m, [eckig(-0.3, 0.3, 0.06, 0.72)], 0.13, mixc(LICHT, hex(0x6a3f1c), 0.35), M.klar, 0.3);
    grund(g, m, 2 * b, 0, y1, NACHT, 0.12);
    for (let i = 0; i < 4; i++) ST(g, m, -b, b, 0, 0.05 + i * 0.065, 0.45 + i * 0.25, 0.7 + i * 0.25, mal(stoneC(r, S.sc, 0.4), 0.35 + i * 0.15));
    const s = hyp(y1 - y0, t),
      q = (o) => ({ at: (u, v, w) => m.at(u, lerp(y1, y0, v / s) + 0.03 + (w * t) / s, o + (v * t) / s + (w * (y1 - y0)) / s) });
    for (const k of [-1, 1]) {
      const zu = a === 'zu' || (a === 'halb' && k < 0),
        ang = zu ? 0 : 1.85 + r() * 0.25,
        Q = q(0.02),
        C = Math.cos(ang),
        Si = Math.sin(ang),
        F = { at: (u, v, w) => Q.at(k * (b + 0.02) - k * (u * C - w * Si), v, 0.03 + u * Si + w * C) };
      holz(g, () => {
        for (let i = 0; i < 4; i++) g.hx(F, (i * b) / 4 + 0.006, ((i + 1) * b) / 4 - 0.004, 0, s + 0.05, 0, 0.05, vary(r, c, 0.14));
        for (const v of [0.22, s - 0.3]) g.hx(F, 0.03, b - 0.04, v, v + 0.11, 0.045, 0.085, mal(c, 0.72));
        for (const v of [0.22, s - 0.3]) g.hx(F, 0.03, b - 0.04, v, v + 0.11, -0.035, 0.005, mal(c, 0.66));
      });
      g.arc(F, b - 0.13, s * 0.55, 0.045, 0.075, 0, TAU, 7, 0.05, 0.085, IRON);
      for (const v of [0.27, s - 0.25]) g.hx(F, -0.04, b * 0.6, v - 0.025, v + 0.025, 0.08, 0.1, IRON);
    }
    if (a !== 'zu') lampe(g, m.at(0, 0.6, 0.6), 2.6);
  }),
  zutat('katzenklappe', 'Katzenklappe', GT, 'wand', [0.6, 0.6], [['Klappe', 'klappe'], ['Mit Katze', 'katze'], ['Mauseloch', 'maus'], ['Kleine Haustür', 'klein']], (z) => {
    const v0 = z.tief !== null && z.tief < 1.4 ? -z.tief + 0.12 : 0,
      { g, r, S, a } = z,
      m = ab(z.m, 0, v0),
      f = z.f.sub(0, v0, 0),
      w = a === 'maus' ? 0.2 : 0.32,
      A = P.mkArch(w),
      s = a === 'maus' ? 0.1 : 0.2;
    grund(g, m, w + 0.05, -0.02, s + A.rise * 0.6, NACHT, 0.05);
    const bl = (o, c, k = 1) => {
      for (let i = 0; i < 4; i++) {
        const [p, q] = [(-w / 2 + (w * i) / 4) * k, (-w / 2 + (w * (i + 1)) / 4) * k];
        g.hex8([m.at(p, 0, 0), m.at(q, 0, 0), m.at(q, s + steig(A, q), 0), m.at(p, s + steig(A, p), 0), m.at(p, 0, o), m.at(q, 0, o), m.at(q, s + steig(A, q), o), m.at(p, s + steig(A, p), o)], typeof c === 'function' ? c() : c, 0, 1);
      }
    };
    bl(0.12, NACHT);
    if (a === 'klappe') {
      const q = m;
      holz(g, () => g.hex8([q.at(-0.14, 0.01, 0.23), q.at(0.14, 0.01, 0.23), q.at(0.14, 0.33, 0.13), q.at(-0.14, 0.33, 0.13), q.at(-0.14, 0.01, 0.26), q.at(0.14, 0.01, 0.26), q.at(0.14, 0.33, 0.16), q.at(-0.14, 0.33, 0.16)], vary(r, S.pt, 0.1)));
      g.sphere(m.at(0, 0.08, 0.26), 0.02, 0.02, 0.02, GOLD, 0, 5, 4);
    } else if (a === 'katze') {
      const [c, h] = [[hex(0xc47a3a), hex(0x9a5522)], [hex(0x26221f), hex(0x26221f)], [hex(0x8b8278), hex(0x5b544c)], [hex(0xefe7da), hex(0xd8c4b0)]][r.i(4)],
        e = f.sub(0.02, 0.14, 0.17, r.r(-0.35, 0.35));
      g.sphere(e.p(0, 0, 0), 0.1, 0.09, 0.09, c, 0, 9, 7);
      g.sphere(e.p(0, -0.03, 0.075), 0.045, 0.034, 0.03, WEISS, 0, 6, 4);
      g.sphere(e.p(0, -0.012, 0.102), 0.012, 0.01, 0.01, hex(0xc77a72), 0, 4, 3);
      for (const k of [-1, 1]) {
        g.cyl(e, k * 0.058, 0.055, 0, 0.038, 0.003, 0.085, 4, h, 0, false);
        g.sphere(e.p(k * 0.04, 0.018, 0.078), 0.017, 0.02, 0.012, hex(0xa9c04a), 0, 5, 4);
        g.sphere(e.p(k * 0.04, 0.018, 0.088), 0.006, 0.016, 0.006, DARK, 0, 4, 3);
        ast(g, f, [[k * 0.055, 0.06, 0.13, 0.03], [k * 0.06, 0.015, 0.22, 0.028]], 5, WEISS);
      }
    } else if (a === 'maus') {
      const e = f.sub(0.02, 0.03, 0.17, r.r(-0.5, 0.5));
      ast(g, e, [[0, 0.02, -0.06, 0.03], [0, 0.025, 0, 0.04], [0, 0.025, 0.05, 0.028], [0, 0.018, 0.09, 0.006]], 7, hex(0x9a8c7e));
      for (const k of [-1, 1]) g.sphere(e.p(k * 0.03, 0.06, 0.03), 0.022, 0.022, 0.008, hex(0xc9a090), 0, 6, 4);
      for (const k of [-1, 1]) g.sphere(e.p(k * 0.015, 0.035, 0.07), 0.005, 0.005, 0.005, DARK, 0, 4, 3);
      for (let i = 0; i < 3; i++) g.box(f, 0.14 + r() * 0.08, 0, 0.2 + r() * 0.1, 0.03, 0.025, 0.03, hex(0xe8c44a));
    } else {
      bl(0.15, () => vary(r, S.pt, 0.12), 0.94);
      g.sphere(m.at(0.09, 0.16, 0.165), 0.014, 0.014, 0.014, GOLD, 0, 5, 4);
      hlaterne(g, m.at(0.33, 0.24, 0.14), r, 0.4, 1.2);
      g.tube(m.at(0.33, 0.35, 0), m.at(0.33, 0.35, 0.14), 0.01, IRON, 3);
      mini.pot(g, gross(f.sub(-0.32, -0.1, 0.2), 0.3), r);
    }
    if (a === 'maus') {
      for (let i = 0; i < 9; i++) {
        const t = (i / 8) * Math.PI;
        ST(g, m, Math.cos(t) * 0.14 - 0.035, Math.cos(t) * 0.14 + 0.035, s + Math.sin(t) * 0.14 - 0.03, s + Math.sin(t) * 0.14 + 0.04, 0, 0.14, stoneC(r, S.lt, 0.5));
      }
    } else {
      A.ring(g, m, 0, s, 0.07, -0.1, 0.17, () => stoneC(r, a === 'klein' ? S.lt : S.tc, 0.3));
      for (const k of [-1, 1]) H(g, m, k * (w / 2 + 0.035) - 0.035, k * (w / 2 + 0.035) + 0.035, -0.02, s, -0.1, 0.17, a === 'klein' ? S.lt : S.tc);
    }
    ST(g, m, -w / 2 - 0.12, w / 2 + 0.12, -0.14, 0, -0.1, 0.32, stoneC(r, S.lt, 0.4));
  }),
];
// Brennende Fackel in einem Eisenkorb
export function fackelkopf(z, u, v, s = 1) {
  const { g, m, r } = z;
  g.hx(m, u - 0.05 * s, u + 0.05 * s, v - 0.34 * s, v + 0.04, -0.1, 0.06, IRON);
  g.tube(m.at(u, v - 0.24 * s, 0.03), m.at(u, v - 0.08 * s, 0.26 * s), 0.022 * s, IRON, 4);
  g.tube(m.at(u, v - 0.42 * s, 0.12 * s), m.at(u, v + 0.16 * s, 0.31 * s), 0.036 * s, vary(r, PAL.wood[1], 0.1), 6);
  const p = m.at(u, v + 0.15 * s, 0.31 * s),
    f = new Frame(...p);
  g.cyl(f, 0, -0.03, 0, 0.055 * s, 0.085 * s, 0.13 * s, 8, hex(0x3a2a20), 0, false);
  g.cyl(f, 0, 0.05 * s, 0, 0.08 * s, 0.05 * s, 0.06 * s, 7, hex(0xff7a1e), K.fire);
  for (let i = 0; i < 11; i++) g.leaf(f.p(r.r(-0.05, 0.05) * s, (0.08 + r() * 0.3) * s, r.r(-0.05, 0.05) * s), 0.2 * s * (1 - i / 22), [0, 1, 0], r.p([hex(0xffa028), hex(0xff6a12), hex(0xffd45a)]), K.fire);
  g.out.fire.push([...f.p(0, 0.25 * s, 0), 0]);
  lampe(g, m.at(u, v + 0.2, 0.5), 4.2);
}
// ---------- Fenster ----------
const FENSTER = [
  zutat('fenster', 'Fenster', GF, 'wand', [1.1, 1.2, -0.6], [['Sprossen', 'spross'], ['Butzenscheiben', 'butz'], ['Steinrahmen', 'stein'], ['Mit Läden', 'laden'], ['Mit Blumen', 'blume'], ['Rundbogen', 'bogen']], (z) => {
    const { g, m, r, S, a } = z,
      w = 0.8,
      h = 1.05,
      v = -h / 2;
    if (a === 'bogen') return fenster(z, 0, v, w, h, { kind: 'arch', lead: r.p([M.raute, M.blei]), mull: r.i(2) });
    fenster(z, 0, v, w, h, { cols: 2, lead: a === 'butz' ? M.raute : a === 'stein' ? M.blei : 0, stein: a === 'stein' });
    if (a === 'spross' || a === 'butz') {
      // geschnitzte Verdachung
      H(g, m, -w / 2 - 0.2, w / 2 + 0.2, v + h + 0.11, v + h + 0.19, -0.1, 0.3, vary(r, S.tc, 0.1));
      if (a === 'butz') holz(g, () => g.hq(m, -w / 2 - 0.16, w / 2 + 0.16, -0.03, 0.03, v + h + 0.19, v + h + 0.42, -0.1, 0.22, vary(r, S.tc, 0.1)));
    }
    if (a === 'laden') laeden(z, w + 0.16, h, r.p(['herz', 'leiste', 'lamelle']), 0);
    if (a === 'blume') P.flowerBox(g, vor(m, 0.13), 0, v - 0.08, w, r);
  }),
  zutat('doppelfenster', 'Doppelfenster', GF, 'wand', [1.8, 1.4, -0.7], [['Holz', 'holz'], ['Stein', 'stein'], ['Zwillingsbogen', 'bogen'], ['Dreierfenster', 'drei'], ['Mit Oberlicht', 'ober']], (z) => {
    const { g, m, r, S, a } = z;
    if (a === 'bogen') {
      for (const k of [-1, 1]) fenster(z, k * 0.42, -0.62, 0.62, 1.2, { kind: 'arch', mull: 0, lead: M.raute });
      dreh(g, z.f, [[0.1, -0.62], [0.1, -0.54], [0.055, -0.5], [0.05, 0.12], [0.1, 0.2], [0.11, 0.28]], 9, S.lt, { z: 0.2 });
      steinig(g, () => g.arc(m, 0, 0.27, 0.92, 1.05, 0.02, Math.PI - 0.02, 13, -0.05, 0.22, () => stoneC(r, S.lt, 0.5)));
      return;
    }
    if (a === 'drei') {
      for (const k of [-1, 0, 1]) fenster(z, k * 0.62, -0.55, 0.48, k ? 1.0 : 1.2, { cols: 1, lead: M.raute });
      H(g, m, -1.05, 1.05, -0.7, -0.6, -0.1, 0.3, vary(r, S.tc, 0.1));
      for (const k of [-1, 1]) H(g, m, Math.min(k * 0.33, k * 1.0), Math.max(k * 0.33, k * 1.0), 0.54, 0.62, -0.1, 0.27, vary(r, S.tc, 0.1));
      H(g, m, -0.42, 0.42, 0.74, 0.83, -0.1, 0.3, vary(r, S.tc, 0.1));
      return;
    }
    const st = a === 'stein';
    fenster(z, 0, -0.55, 1.4, 1.05, { cols: 4, lead: st ? M.blei : a === 'ober' ? 0 : M.raute, stein: st });
    if (st) ST(g, m, -0.06, 0.06, -0.55, 0.5, 0, 0.21, stoneC(r, S.lt, 0.3));
    else H(g, m, -0.06, 0.06, -0.58, 0.54, 0, 0.23, S.tc);
    if (st) for (const y of [0.72]) ST(g, m, -1.0, 1.0, y, y + 0.1, -0.1, 0.26, stoneC(r, S.lt, 0.4));
    if (a === 'ober') {
      fenster(z, 0, 0.62, 1.4, 0.26, { cols: 5, lead: M.raute });
      H(g, m, -0.95, 0.95, 0.98, 1.06, -0.1, 0.32, vary(r, S.tc, 0.1));
      P.flowerBox(g, vor(m, 0.14), 0, -0.66, 1.4, r);
    } else if (!st) H(g, m, -0.92, 0.92, 0.62, 0.7, -0.1, 0.3, vary(r, S.tc, 0.1));
  }),
  zutat('rundfenster', 'Rundfenster', GF, 'wand', [1.2, 1.2, -0.6], [['Speichen', 'speich'], ['Rosette', 'rose'], ['Buntglas', 'bunt'], ['Ochsenauge', 'ochs'], ['Rad', 'rad']], (z) => {
    const { g, m, r, S, a } = z;
    if (a === 'speich') fenster(z, 0, 0, 0.7, 0.7, { kind: 'round' });
    else if (a === 'rose') fenster(z, 0, 0, 1.1, 1.1, { kind: 'round' });
    else if (a === 'bunt') {
      g.cyl({ p: (x, y, q) => m.at(x, q, y - 0.32) }, 0, 0, 0, 0.72, 0.72, 0.4, 16, S.lt);
      CH.rose(g, m, 0, 0, 0.58, r, { fr: S.lt, pal: r.i(6) });
    } else {
      const ox = a === 'ochs',
        n = { ...m, at: (u, v, o) => m.at(u * (ox ? 1.3 : 1), v, o) },
        R = ox ? 0.4 : 0.52;
      g.cyl({ p: (x, y, q) => n.at(x, q, y - 0.3) }, 0, 0, 0, R + 0.08, R + 0.08, 0.34, 16, ox ? S.lt : S.tc);
      g.piv = m.at(0, 0, 0.12);
      scheibe(g, n, [...Array(12)].map((_, i) => [[0, 0], ...[i, i + 0.5, i + 1].map((k) => [Math.cos((k / 12) * TAU) * R, Math.sin((k / 12) * TAU) * R])]), 0.12, P.GLASS, M.raute, r() * 0.9);
      g.piv = null;
      if (ox) {
        steinig(g, () => g.arc(n, 0, 0, R, R + 0.15, 0, TAU, 14, -0.1, 0.2, () => stoneC(r, S.lt, 0.5)));
        // Schweif und Schlussstein
        ST(g, m, -0.09, 0.09, R - 0.02, R + 0.24, -0.1, 0.27, stoneC(r, S.lt, 0.3));
        for (const k of [-1, 1]) g.arc(m, k * 0.62, -0.38, 0.05, 0.13, k > 0 ? 2.2 : -2.2, k > 0 ? 6.2 : 2.6, 8, -0.05, 0.17, S.lt);
        g.hx(n, -0.02, 0.02, -R, R, 0.1, 0.15, S.lt);
        g.hx(n, -R, R, -0.02, 0.02, 0.1, 0.15, S.lt);
      } else
        holz(g, () => {
          g.arc(m, 0, 0, R, R + 0.12, 0, TAU, 14, -0.1, 0.2, () => vary(r, S.tc, 0.1));
          for (let i = 0; i < 8; i++) g.beam(m, Math.cos(i * 0.785) * 0.12, Math.sin(i * 0.785) * 0.12, Math.cos(i * 0.785) * R, Math.sin(i * 0.785) * R, 0.045, 0.1, 0.165, vary(r, S.tc, 0.08));
          g.arc(m, 0, 0, 0.03, 0.14, 0, TAU, 8, 0.1, 0.19, S.tc);
        });
    }
  }),
  zutat('spitzfenster', 'Spitzbogenfenster', GF, 'wand', [1.2, 2.0, -1.0], [['Schlicht', 'schlicht'], ['Maßwerk', 'mass'], ['Lanzetten', 'lanz'], ['Mit Giebel', 'giebel']], (z) => {
    const { g, m, r, S, a } = z;
    if (a === 'lanz') {
      for (const k of [-1, 0, 1]) fenster(z, k * 0.55, -0.85, 0.38, k ? 1.45 : 1.85, { kind: 'gothic', mull: 0, lead: M.raute });
      return;
    }
    const w = a === 'schlicht' ? 0.65 : 1.0,
      h = a === 'schlicht' ? 1.5 : 1.8,
      v = -h / 2;
    fenster(z, 0, v, w, h, { kind: 'gothic', mull: a === 'schlicht' ? 0 : 1, lead: a === 'mass' ? M.blei : M.raute });
    if (a === 'giebel') {
      const y = v + h - 0.55;
      for (const k of [-1, 1]) {
        steinig(g, () => g.beam(m, k * 0.95, y, 0, y + 1.25, 0.14, -0.05, 0.3, stoneC(r, S.lt, 0.4)));
        ST(g, m, k * 0.92 - 0.12, k * 0.92 + 0.12, v - 0.2, y + 0.1, -0.1, 0.24, stoneC(r, S.lt, 0.4));
        g.cyl(z.f, k * 0.92, y + 0.1, 0.12, 0.12, 0.01, 0.55, 4, S.lt);
      }
      g.sphere(m.at(0, y + 1.42, 0.12), 0.1, 0.13, 0.1, S.lt, 0, 7, 5);
      g.arc(m, 0, y + 0.72, 0.09, 0.16, 0, TAU, 9, -0.05, 0.24, S.lt);
    }
  }),
  zutat('buntglas', 'Buntglasfenster', GF, 'wand', [1.5, 2.3, -1.15], [['Medaillons', 0], ['Teppich', 1], ['Heilige', 2], ['Blüten', 4], ['Zwei Bahnen', 9]], (z) => {
    const { g, m, r, S, a } = z,
      zwei = a === 9,
      w = (zwei ? 1.3 : 0.95) * r.r(0.95, 1.05),
      h = r.r(2, 2.15),
      e = r.p([0, 0.4, 0.4]),
      L = CH.loch(0, -h / 2, w, h, e);
    grund(g, m, w + 0.3, -h / 2 - 0.1, h / 2 - L.A.rise * 0.7, S.lt, 0.08);
    g.arc(m, 0, -h / 2 + L.s, 0, w * 0.42, 0, Math.PI, 7, -0.15, 0.08, S.lt);
    CH.fenster(g, vor(m, 0.26), L, r, { fr: S.lt, pal: r.i(6), mot: zwei ? r.p([0, 1, 4]) : a, n: zwei ? 2 : 1 });
    g.arc(vor(m, 0), 0, -h / 2 + L.s, w * 0.42, w / 2 + 0.05, 0, Math.PI, 9, -0.15, 0.08, S.lt);
  }),
  zutat('schaufenster', 'Schaufenster', GF, 'wand', [2.2, 1.9, -0.9], [['Bäcker', 'brot'], ['Töpfer', 'topf'], ['Tuch', 'tuch'], ['Obst', 'obst'], ['Bücher', 'buch'], ['Käse', 'kaese']], (z) => {
    const { g, m, r, S, a } = z,
      w = 1.9,
      t = 0.55,
      c = S.pt,
      y0 = -0.45,
      y1 = 0.72;
    // Kasten mit hellem Rücken, die Ware steht davor
    grund(g, m, w, y0 - 0.4, y1 + 0.1, mal(S.wc, 0.7), 0.06);
    scheibe(g, m, [eckig(-w / 2 + 0.05, w / 2 - 0.05, y0, y1)], 0.075, mixc(LICHT, hex(0x9a6a3a), 0.55), M.klar, 0.3);
    holz(g, () => {
      g.hx(m, -w / 2 - 0.06, w / 2 + 0.06, y0 - 0.1, y0, 0, t + 0.06, vary(r, c, 0.08));
      for (const k of [-1, 1]) {
        g.hx(m, k * (w / 2) - 0.05, k * (w / 2) + 0.05, y0, y1, 0, 0.12, c);
        g.hx(m, k * (w / 2) - 0.045, k * (w / 2) + 0.045, y0, y1, t - 0.08, t, c);
        g.hx(m, k * (w / 2) - 0.04, k * (w / 2) + 0.04, y1 - 0.12, y1, 0, t, c);
        g.hq(m, k * 0.7 - 0.05, k * 0.7 + 0.05, k * 0.7 - 0.05, k * 0.7 + 0.05, y0 - 0.42, y0 - 0.1, -0.1, 0.08, S.tc, 0, t - 0.08);
      }
      g.hx(m, -w / 2, w / 2, y1 - 0.12, y1, t - 0.08, t, c);
      g.hx(m, -w / 2 + 0.05, w / 2 - 0.05, y0 + 0.5, y0 + 0.535, 0.05, t * 0.62, vary(r, S.wc, 0.1));
      g.hx(m, -w / 2 - 0.05, w / 2 + 0.05, y1, y1 + 0.28, -0.1, t + 0.03, vary(r, mixc(c, S.tc, 0.25), 0.05));
      for (const x of [-0.32, 0.32]) g.hx(m, x - 0.018, x + 0.018, y0, y1 - 0.1, t - 0.05, t - 0.02, c);
    });
    pult(z, -w / 2 - 0.16, w / 2 + 0.16, y1 + 0.3, y1 + 0.66, t + 0.22);
    const Z2 = [boxMap({ p: (x, y, o) => m.at(x * 0.55, y1 + 0.14 + y * 0.5, t + 0.05 + o) }), { brot: 'brezel', topf: 'krug', tuch: 'schere', obst: 'aehre', buch: 'buch', kaese: 'krone' }[a]];
    RT.ZEICHEN[Z2[1]](g, Z2[0]);
    for (const [y, tz, s] of [[y0, 0.3, 1], [y0 + 0.535, 0.2, 0.8]]) {
      const f = z.f.sub(0, y, tz);
      if (a === 'brot') brote(g, f, w - 0.2, r, { reihen: 1 });
      else if (a === 'topf') for (let i = 0; i < 6; i++) gefaess(g, f, -0.75 + i * 0.3, 0, r.r(-0.05, 0.05), r.r(0.24, 0.38) * s, r);
      else if (a === 'tuch')
        for (let i = 0; i < 6; i++) {
          const k = vary(r, r.p([...TUCH, LEINEN]), 0.08);
          for (let j = 0; j < 2 + r.i(2); j++) g.tube(f.p(-0.74 + i * 0.29, 0.06 + j * 0.115, -0.17), f.p(-0.74 + i * 0.29, 0.06 + j * 0.115, 0.17), 0.062, j ? vary(r, r.p(TUCH), 0.08) : k, 7);
        }
      else if (a === 'obst')
        for (let i = 0; i < 4; i++) {
          const k = r.p([hex(0xc7402e), hex(0x7fa03a), hex(0xe0902f), hex(0x6a3f7a), hex(0xd8b43a)]);
          T.obst(g, f.sub(-0.66 + i * 0.44, 0, 0, r()), 0.18, 0.1, r, k);
        }
      else if (a === 'buch')
        for (let x = -0.78; x < 0.74; ) {
          const b = r.r(0.045, 0.09),
            h = r.r(0.24, 0.36) * (0.7 + s * 0.3);
          if (r.is(0.12)) x += 0.12;
          g.box(f, x + b / 2, 0, 0, b * 0.92, h, 0.22, vary(r, r.p([...TUCH, hex(0x6b4228), hex(0x3a4a5a)]), 0.12));
          g.box(f, x + b / 2, h * 0.75, 0.002, b * 0.94, 0.02, 0.225, GOLD);
          x += b;
        }
      else
        for (let i = 0; i < 5; i++) {
          const R = r.r(0.12, 0.17);
          for (let j = 0; j < 1 + r.i(2); j++) g.cyl(f, -0.7 + i * 0.35, j * 0.115, 0, R, R, 0.11, 11, vary(r, r.p([hex(0xe8c96a), hex(0xd8a23f), hex(0xf0e2b8), hex(0xb5432e)]), 0.08));
        }
    }
    lampe(g, m.at(0, 0, 1), 3.4);
  }, [0.7, 1.4]),
  zutat('erker', 'Erker', GF, 'wand', [2.2, 3.2, -1.7], [['Fachwerk', 'fach'], ['Dreiseitig', 'eck'], ['Stein', 'stein'], ['Rund', 'rund'], ['Kupferhaube', 'haube']], (z) => {
    const { g, m, r, S, a } = z;
    const H0 = 1.55,
      y0 = -0.75;
    if (a === 'fach') {
      const w = 1.7,
        t = 0.72,
        B = [wallMap(z.f, -w / 2, -0.3, -w / 2, t, y0), wallMap(z.f, -w / 2, t, w / 2, t, y0), wallMap(z.f, w / 2, t, w / 2, -0.3, y0)];
      g.mk = M.putz;
      g.hx(m, -w / 2, w / 2, y0, y0 + H0, -0.3, t, S.pc);
      g.mk = M.box;
      B.forEach((q, i) => {
        const L = q.L,
          fr = i === 1;
        holz(g, () => {
          for (const y of [0, 0.52, H0 - 0.13]) g.hx(q, -0.03, L + 0.03, y, y + 0.13, -0.04, 0.05, vary(r, S.tc, 0.1));
          for (const u of fr ? [0.05, L - 0.05] : [i ? 0.05 : L - 0.05]) g.hx(q, u - 0.08, u + 0.08, 0, H0, -0.04, 0.055, vary(r, S.tc, 0.1));
          if (fr)
            for (const e of [-1, 1]) {
              g.beam(q, L / 2 + e * 0.05, 0.13, L / 2 + e * 0.72, 0.52, 0.09, -0.03, 0.045, vary(r, S.tc, 0.1));
              g.beam(q, L / 2 + e * 0.72, 0.13, L / 2 + e * 0.05, 0.52, 0.09, -0.03, 0.04, vary(r, S.tc, 0.1));
            }
        });
        if (fr) for (const e of [-1, 1]) P.win(g, q, L / 2 + e * 0.37, 0.68, 0.58, 0.68, r, { frame: S.tc, lead: M.raute });
        else P.win(g, q, i ? L * 0.35 : L * 0.65, 0.68, 0.42, 0.68, r, { frame: S.tc, lead: M.raute, cols: 1 });
      });
      for (const e of [-1, 0, 1]) buege(g, m, e * 0.72, y0 - 0.72, y0 + 0.02, t - 0.05, S.tc, 0.13);
      holz(g, () => g.hx(m, -w / 2 - 0.05, w / 2 + 0.05, y0 - 0.09, y0 + 0.03, -0.1, t + 0.06, vary(r, S.tc, 0.1)));
      const Q = z.f.sub(0, y0 + H0, 0.05, -Math.PI / 2);
      giebeldach(z, Q, { L: 1.4, D: w / 2, p: 1.1, mat: 'fach', ends: [1, 0], gable: r.p([0, 3, 5]) });
      return;
    }
    // Vieleck oder Halbrund: Seiten vor der Wand
    const n = a === 'eck' ? 3 : a === 'stein' ? 3 : 7,
      R = a === 'stein' ? 0.95 : 0.88,
      rund = n > 3,
      ec = [];
    if (rund) for (let i = 0; i <= n; i++) ec.push([-Math.cos((i / n) * Math.PI) * R, Math.sin((i / n) * Math.PI) * R * 0.95]);
    else ec.push([-R, 0], [-R + 0.42, 0.74], [R - 0.42, 0.74], [R, 0]);
    const wandart = a === 'stein' ? M.stone : M.putz,
      f = () => (a === 'stein' ? stoneC(r, S.lt, 0.45) : vary(r, S.tc, 0.1)),
      // Ring aus Keilen zwischen zwei Höhen
      ring = (v0, v1, k0, k1, c, mk) => {
        const o = g.mk;
        g.mk = mk;
        for (let i = 0; i < ec.length - 1; i++) {
          const q = (e, k, v) => m.at(e[0] * k, v, Math.max(0, e[1]) * k + (e[1] < 0.01 ? -0.15 : 0)),
            c0 = typeof c === 'function' ? c() : c;
          g.hex8([m.at(0, v0, -0.15), q(ec[i], k0, v0), q(ec[i + 1], k0, v0), m.at(0, v0, -0.12), m.at(0, v1, -0.15), q(ec[i], k1, v1), q(ec[i + 1], k1, v1), m.at(0, v1, -0.12)], c0);
        }
        g.mk = o;
      };
    g.same = 1;
    ring(y0, y0 + H0, 1, 1, a === 'stein' ? S.sc : S.pc, wandart);
    g.same = 0;
    const hk = a === 'stein' ? M.stone : M.wood;
    ring(y0 - 0.02, y0 + 0.12, 1.06, 1.06, f, hk);
    ring(y0 + 0.5, y0 + 0.59, 1.06, 1.04, f, hk);
    ring(y0 + H0 - 0.1, y0 + H0 + 0.03, 1.04, 1.09, f, hk);
    // Konsole
    ring(y0 - 0.22, y0 - 0.02, 0.84, 1.02, f, hk);
    ring(y0 - 0.5, y0 - 0.22, 0.5, 0.82, a === 'stein' ? S.sc : S.pc, wandart);
    ring(y0 - 0.58, y0 - 0.5, 0.56, 0.56, f, hk);
    ring(y0 - 0.95, y0 - 0.58, 0.1, 0.48, a === 'stein' ? S.sc : S.pc, wandart);
    g.sphere(m.at(0, y0 - 0.95, 0.05), 0.1, 0.11, 0.1, S.lt, 0, 7, 5);
    for (let i = 0; i < ec.length - 1; i++) {
      const q = wallMap(z.f, ec[i][0], ec[i][1], ec[i + 1][0], ec[i + 1][1], y0),
        L = q.L;
      if (rund) {
        g.mk = M.wood;
        if (i) g.hx(q, -0.045, 0.045, 0.1, H0 - 0.05, -0.05, 0.05, vary(r, S.tc, 0.1));
        g.mk = M.box;
        if (i > 0 && i < n - 1) {
          g.piv = q.at(L / 2, 1.02, 0.02);
          scheibe(g, q, [eckig(0.06, L - 0.06, 0.62, H0 - 0.12)], 0.022, P.GLASS, M.raute, r() * 0.9);
          g.piv = null;
          H(g, q, 0.03, L - 0.03, 0.98, 1.02, 0, 0.045, S.tc);
        }
      } else {
        if (i === 1) for (const u of [0, L]) (g.mk = hk), g.hx(q, u - 0.07, u + 0.07, 0.1, H0 - 0.05, -0.1, 0.05, f()), (g.mk = M.box);
        P.win(g, q, L / 2, 0.64, Math.min(0.82, L - 0.3), 0.72, r, { frame: a === 'stein' ? S.lt : S.tc, lead: M.raute, cols: i === 1 ? 2 : 1, kind: a === 'stein' ? 'arch' : 'rect', mull: 0 });
      }
    }
    // Haube
    const ho = y0 + H0 + 0.02;
    if (a === 'haube') {
      const c = r.p(KUPFER),
        pr = [[1.16, 0], [1.08, 0.08], [0.96, 0.3], [0.7, 0.52], [0.36, 0.68], [0.2, 0.86], [0.13, 1.08], [0.02, 1.3]];
      for (let i = 0; i < 7; i++) ring(ho + pr[i][1], ho + pr[i + 1][1], pr[i][0], pr[i + 1][0], () => vary(r, c, 0.05), 0);
      g.sphere(m.at(0, ho + 1.33, 0), 0.08, 0.08, 0.08, GOLD, 0, 7, 5);
      g.tube(m.at(0, ho + 1.3, 0), m.at(0, ho + 1.62, 0), 0.015, GOLD, 4);
    } else {
      const N = 6,
        hh = rund ? 1.15 : 0.95;
      for (let i = 0; i < N; i++) {
        const [t, e] = [i / N, (i + 1) / N],
          q = (x) => 1.2 * (1 - x) * (1 - 0.14 * Math.sin(x * Math.PI));
        ring(ho + t * hh - 0.04, ho + e * hh, q(t) + 0.03, q(e) + 0.012, () => vary(r, S.c2, 0.14), M.tile);
      }
      if (rund) g.sphere(m.at(0, ho + hh, 0.02), 0.08, 0.08, 0.08, GOLD, 0, 7, 5);
    }
  }, [0.6, 1.4]),
  zutat('fensterlaeden', 'Fensterläden', GF, 'wand', [2.0, 1.2, -0.6], [['Bretter', 'leiste'], ['Herzen', 'herz'], ['Lamellen', 'lamelle'], ['Bemalt', 'bemalt'], ['Halb zu', 'zu']], (z) => laeden(z, 0.92, 1.12, z.a === 'zu' ? 'leiste' : z.a, z.a === 'zu' ? 1 : 0)),
  zutat('balkon', 'Balkon', GF, 'wand', [2.4, 3.0, -0.6], [['Holz', 'holz'], ['Eisen', 'eisen'], ['Stein', 'stein'], ['Mit Dach', 'dach'], ['Blumenbalkon', 'blume']], (z) => {
    const { g, m, r, S, a } = z,
      w = a === 'dach' ? 2.3 : 2.0,
      t = 0.95,
      st = a === 'stein',
      F = (u, v, o, q = 0) => {
        const p = m.at(u, v, o);
        return new Frame(p[0], p[1], p[2], q);
      };
    // Tür dahinter
    const Dz = { ...z };
    blatt(Dz, { w: 0.95, h: 1.98, art: 'glas', griff: 1 });
    if (st) {
      const A = P.mkArch(0.95, 0, 0.4);
      gewaende(Dz, 0.95, 1.95, A, { th: 0.18 });
      scheibe(g, m, [[[-0.47, 1.95], [0.47, 1.95], [0.3, 2.1], [-0.3, 2.1]]], 0.11, P.GLASS, M.klar, 0.3);
    } else zarge(Dz, 0.95, 1.98, { t: 0.12 });
    if (st) {
      steinig(g, () => {
        for (let i = 0; i < 3; i++) g.brick(m, -w / 2 + (w * i) / 3, -w / 2 + (w * (i + 1)) / 3, -0.16, 0, -0.2, t + 0.05, stoneC(r, S.lt, 0.4));
        for (const k of [-0.7, 0.7]) for (let i = 0; i < 3; i++) g.hx(m, k - 0.12, k + 0.12, -0.16 - (i + 1) * 0.16, -0.16 - i * 0.16, -0.2, 0.72 - i * 0.22, stoneC(r, S.lt, 0.4));
      });
    } else
      holz(g, () => {
        for (let i = 0; i < 6; i++) g.hx(m, -w / 2, w / 2, -0.07 - r() * 0.008, 0, 0.02 + (i * t) / 6, 0.012 + ((i + 1) * t) / 6, vary(r, S.wc, 0.12));
        for (const k of [-0.82, 0, 0.82]) g.hx(m, k - 0.07, k + 0.07, -0.2, -0.06, -0.2, t + 0.06, vary(r, S.tc, 0.1));
      });
    if (!st) for (const k of [-0.82, 0.82]) buege(g, m, k, -0.85, -0.15, t - 0.15, a === 'eisen' ? S.tc : S.tc, 0.1);
    const seiten = [wallMap(z.f, -w / 2 + 0.04, 0.05, -w / 2 + 0.04, t - 0.04), wallMap(z.f, -w / 2 + 0.04, t - 0.04, w / 2 - 0.04, t - 0.04), wallMap(z.f, w / 2 - 0.04, t - 0.04, w / 2 - 0.04, 0.05)];
    seiten.forEach((q, i) => {
      if (st || a === 'eisen') RT.bruestung(g, q, 0, 0, q.L, 0, st ? 0.05 : 0.03, { lt: S.lt }, r, st ? 0 : 1, 0.85);
      else {
        holz(g, () => {
          g.hx(q, -0.03, q.L + 0.03, 0.88, 0.96, -0.05, 0.05, vary(r, S.tc, 0.1));
          g.hx(q, 0, q.L, 0.1, 0.17, -0.035, 0.035, vary(r, S.tc, 0.1));
          const n = Math.max(3, Math.round(q.L / 0.19)),
            muster = z.R(7).i(3);
          for (let j = 0; j < n; j++) {
            const u = ((j + 0.5) * q.L) / n,
              b = muster ? 0.075 : 0.03;
            if (muster === 2) {
              g.hq(q, u - b, u + b, u - b * 0.45, u + b * 0.45, 0.17, 0.5, -0.018, 0.018, vary(r, S.wc, 0.12));
              g.hq(q, u - b * 0.45, u + b * 0.45, u - b, u + b, 0.5, 0.88, -0.018, 0.018, vary(r, S.wc, 0.12));
            } else g.hx(q, u - b, u + b, 0.17, 0.88, -0.018, 0.018, vary(r, muster ? S.wc : S.tc, 0.12));
          }
        });
      }
      if (i === 1 && !st && a !== 'eisen') for (const u of [0, q.L]) H(g, q, u - 0.06, u + 0.06, -0.2, a === 'dach' ? 2.3 : 1.02, -0.06, 0.06, vary(r, S.tc, 0.08));
      if (a === 'blume' || (a === 'eisen' && i === 1)) {
        const u0 = i === 1 ? 0 : 0.1;
        P.flowerBox(g, vor(q, 0.0), q.L / 2, 0.92, q.L - 0.2 - u0, r);
      }
    });
    if (a === 'dach') {
      holz(g, () => g.hx(m, -w / 2, w / 2, 2.24, 2.36, t - 0.1, t + 0.02, vary(r, S.tc, 0.1)));
      for (const k of [-1, 1]) holz(g, () => g.beam(m, k * (w / 2 - 0.05), 1.85, k * (w / 2 - 0.42), 2.25, 0.08, t - 0.08, t, S.tc));
      pult(z, -w / 2 - 0.18, w / 2 + 0.18, 2.3, 2.78, t + 0.24);
      hlaterne(g, m.at(0, 1.75, t - 0.3), r, 0.8);
      g.tube(m.at(0, 2.0, t - 0.3), m.at(0, 2.4, t - 0.3), 0.012, IRON, 3);
    }
    if (st) for (const k of [-1, 1]) mini.pot(g, gross(F(k * 0.72, 0, 0.45), 0.8), r);
    else if (a === 'holz' && r.is(0.7)) B2.laundry(g, m.at(-w / 2 + 0.1, 1.75, t - 0.25), m.at(w / 2 - 0.1, 1.7, t - 0.25), r), [-1, 1].forEach((k) => H(g, m, k * (w / 2 - 0.08) - 0.03, k * (w / 2 - 0.08) + 0.03, 0, 1.8, t - 0.28, t - 0.22, S.tc));
  }, [0.6, 1.4]),
];
// Läden links und rechts eines Fensters der Breite w, Mitte bei 0
function laeden(z, w, h, art, zu) {
  const { g, m, r, S } = z,
    c = S.pt,
    b = w * 0.5;
  for (const k of [-1, 1]) {
    const a = zu ? (k < 0 ? 2.98 : 2.2) : 0.1 + r() * 0.25,
      C = Math.cos(a),
      Si = Math.sin(a),
      q = { at: (x, y, o) => m.at(k * (w / 2 + 0.02) + k * (x * C - (o + 0.0) * Si), y, 0.17 + x * Si + o * C) };
    grund(g, m, 0.06, -h * 0.36, -h * 0.26, IRON, 0.17, k * (w / 2 + 0.02));
    grund(g, m, 0.06, h * 0.26, h * 0.36, IRON, 0.17, k * (w / 2 + 0.02));
    holz(g, () => {
      if (art === 'lamelle') {
        for (const x of [0.035, b - 0.035]) g.hx(q, x - 0.035, x + 0.035, -h / 2, h / 2, -0.02, 0.025, vary(r, c, 0.06));
        for (const y of [-h / 2 + 0.04, 0, h / 2 - 0.04]) g.hx(q, 0, b, y - 0.04, y + 0.04, -0.02, 0.025, vary(r, c, 0.06));
        for (let y = -h / 2 + 0.11; y < h / 2 - 0.08; y += 0.062) g.hex8([q.at(0.06, y, -0.018), q.at(b - 0.06, y, -0.018), q.at(b - 0.06, y + 0.05, -0.018), q.at(0.06, y + 0.05, -0.018), q.at(0.06, y - 0.022, 0.018), q.at(b - 0.06, y - 0.022, 0.018), q.at(b - 0.06, y + 0.028, 0.018), q.at(0.06, y + 0.028, 0.018)], vary(r, c, 0.08));
      } else {
        for (let i = 0; i < 3; i++) g.hx(q, (i * b) / 3 + 0.004, ((i + 1) * b) / 3 - 0.004, -h / 2, h / 2, -0.015, 0.02, vary(r, c, 0.1));
        for (const y of [-h * 0.32, h * 0.32]) for (const o of [0.018, -0.035]) g.hx(q, 0.02, b - 0.02, y - 0.045, y + 0.045, o, o + 0.022, mal(c, 0.72));
        if (art === 'leiste') g.beam(q, 0.05, -h * 0.27, b - 0.05, h * 0.27, 0.07, 0.018, 0.036, mal(c, 0.72));
      }
    });
    if (art === 'herz') {
      const x = b / 2,
        y = h * 0.1,
        d = mixc(c, WEISS, 0.8);
      for (const e of [-1, 1]) g.arc(q, x + e * 0.038, y + 0.03, 0, 0.055, 0, TAU, 7, 0.018, 0.028, d);
      g.hq(q, x - 0.01, x + 0.01, x - 0.09, x + 0.09, y - 0.1, y + 0.02, 0.018, 0.028, d);
    }
    if (art === 'bemalt') for (const o of [0.03]) g.bild(q, k > 0 ? 0.02 : 0.02, b - 0.02, -h * 0.27, h * 0.27, o, M.zier + z.R(9).i(6), mixc(c, WEISS, 0.3));
    for (const y of [-h * 0.32, h * 0.32]) g.hx(q, -0.03, b * 0.55, y - 0.016, y + 0.016, 0.038, 0.052, IRON);
  }
}
// ---------- Treppen und Vorbauten ----------
const VORBAU = [
  zutat('freitreppe', 'Freitreppe', GV, 'wand', [2.4, 1.0], [['Gerade', 'gerade'], ['Halbrund', 'rund'], ['Mit Wangen', 'wange'], ['Podest', 'podest'], ['Holz', 'holz']], (z) => {
    const { g, m, r, S, a } = z,
      H1 = z.tief === null ? 0.7 : Math.max(0.17, z.tief),
      w = a === 'podest' ? 1.8 : 1.6,
      T0 = 0.31,
      n = Math.max(1, Math.round(H1 / 0.175)),
      hs = H1 / n,
      art = a === 'gerade' || a === 'wange' || a === 'podest';
    if (z.tief === null) z.h = () => -H1;
    if (z.tief > HOCH && a !== 'holz') {
      // hoch über dem Boden: schmaler Lauf auf Bögen
      const e = hochtreppe(z, { podest: a === 'podest' ? 1.35 : a === 'rund' ? 0.9 : 0, gel: a === 'podest' || a === 'wange' ? 0 : 1, fuss: a === 'rund' });
      if (a === 'wange') for (const k of [-1, 1]) mini.pot(g, gross(z.f.sub(k * (e.w / 2 - 0.06), e.y, e.o1), 0.7), r);
      return;
    }
    if (a === 'rund') return void stufen(z, w, 0.35, { art: 1 });
    const o0 = a === 'podest' ? 1.15 : 0.35;
    if (a === 'holz') {
      holz(g, () => {
        for (let i = 0; i < 2; i++) g.hx(m, -w / 2, w / 2, -0.06, 0, -0.1 + i * 0.22, 0.11 + i * 0.22, vary(r, S.wc, 0.12));
        for (let i = 1; i < n; i++) g.hx(m, -w / 2, w / 2, -i * hs - 0.06, -i * hs, o0 + (i - 1) * T0, o0 + i * T0 + 0.03, vary(r, S.wc, 0.14));
        for (const k of [-1, 1]) {
          const x = k * (w / 2 - 0.05);
          g.beam(quer(m, x), 0.2, -0.12, o0 + (n - 1) * T0 + 0.1, -H1 + 0.02, 0.2, -0.05, 0.05, S.tc);
          for (const [o, y] of [[0.28, 0], [o0 + (n - 1) * T0, -H1 + hs]]) g.hx(m, x - 0.05, x + 0.05, Math.min(z.h(x, o) - 0.2, y - 0.4), y + 0.95, o - 0.05, o + 0.05, vary(r, S.tc, 0.1));
          g.beam(quer(m, x), 0.2, 0.92, o0 + (n - 1) * T0 + 0.1, 0.92 - H1 + hs, 0.08, -0.045, 0.045, S.tc);
        }
      });
      return;
    }
    if (a === 'podest') for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.brick(m, -w / 2 + (i * w) / 2 + 0.005, -w / 2 + ((i + 1) * w) / 2 - 0.005, Math.min(z.h(0, 1), -H1) - 0.3, -r() * 0.01, -0.15 + j * 0.65, 0.5 + j * 0.65, stoneC(r, S.lt, 0.5));
    stufen(z, w, a === 'podest' ? 1.15 : 0.05, { T: T0, v0: a === 'podest' ? -0.17 : 0 });
    if (a === 'podest') {
      const u = -w / 2 + 0.02;
      for (const q of [wallMap(z.f, u, 0, u, 1.1), wallMap(z.f, -u, 1.1, -u, 0)]) RT.bruestung(g, q, 0, 0, q.L, 0, 0.03, { lt: S.lt }, r, 1, 0.85);
    }
    if (a === 'wange' && art)
      for (const k of [-1, 1]) {
        const x = k * (w / 2 + 0.15),
          e = 0.05 + n * T0;
        for (let i = 0; i < n; i++) g.brick(m, x - 0.15, x + 0.15, Math.min(z.h(x, e), -H1) - 0.35, -i * hs + 0.14, i ? 0.05 + i * T0 : -0.15, 0.05 + (i + 1) * T0, stoneC(r, S.lt, 0.5));
        const y = Math.min(z.h(x, e), -H1 + 0.3);
        steinig(g, () => {
          g.hx(m, x - 0.19, x + 0.19, y - 0.3, y + 0.62, e, e + 0.38, stoneC(r, S.lt, 0.5));
          g.hx(m, x - 0.23, x + 0.23, y + 0.62, y + 0.7, e - 0.04, e + 0.42, stoneC(r, S.lt, 0.4));
        });
        if (z.R(5).is(0.5)) g.sphere(m.at(x, y + 0.88, e + 0.19), 0.19, 0.19, 0.19, S.lt, 0, 10, 7);
        else mini.pot(g, gross(z.f.sub(x, y + 0.7, e + 0.19), 0.8), r);
      }
  }),
  zutat('aussentreppe', 'Außentreppe', GV, 'wand', [4.6, 2.6], [['Holz links', ['holz', -1]], ['Holz rechts', ['holz', 1]], ['Stein links', ['stein', -1]], ['Stein rechts', ['stein', 1]], ['Mit Dach', ['dach', 0]]], (z) => {
    const { g, m, r, S } = z,
      [art, d0] = z.a,
      d = d0 || (z.R(4).is(0.5) ? 1 : -1),
      H1 = z.tief === null ? 2.6 : clamp(z.tief, 0.5, 9),
      t = 1.05,
      n = Math.max(3, Math.round(H1 / 0.2)),
      T0 = 0.27,
      hs = H1 / n,
      x0 = 0.72,
      x1 = x0 + n * T0,
      M2 = d > 0 ? m : { ...m, at: (u, v, o) => m.at(-u, v, o) }, // gespiegelt: die Treppe läuft immer nach +u hinab
      gr = (u, o = 0.6) => z.h(d * u, o),
      stein = art === 'stein';
    // Tür auf dem Absatz
    const D = { ...z };
    blatt(D, { w: 0.92, h: 1.95, griff: 1, art: r.p(['bretter', 'kassette', 'raute']) });
    zarge(D, 0.92, 1.95, { t: 0.13 });
    if (stein) {
      const un = Math.min(gr(-0.7), gr(x1)) - 0.4;
      for (let i = 0; i <= n; i++) {
        const [a, b] = i ? [x0 + (i - 1) * T0, x0 + i * T0] : [-0.75, x0],
          y = -i * hs;
        g.brick(M2, a, b + 0.01, y - (i ? Math.max(hs * 2, 0.45) : 0.16), y, -0.12, t + 0.04, stoneC(r, S.lt, 0.45));
      }
      const V = vor(M2, t - 0.03),
        A = P.mkArch(1.05);
      P.stone(g, V, x1, un, -0.12, H1 > 1.9 ? [{ u: 0, v: un, w: 1.05, h: -0.45 - un, half: (y) => A.half(Math.max(0, y - (-0.45 - un - A.rise))) }] : [], S.sc, r, { t: 0.32, lim: (v) => [-0.75, Math.max(-0.7, Math.min(x1, x0 + ((-v - 0.1) / hs) * T0))] });
      if (H1 > 1.9) {
        A.ring(g, M2, 0, -0.45 - A.rise, 0.17, 0.4, t + 0.08, () => stoneC(r, S.lt, 0.5));
        g.mk = 0;
        g.hx(M2, -0.6, 0.6, un, -0.3, 0.2, 0.26, NACHT);
      }
      ST(g, M2, -0.74, -0.46, un, -0.14, -0.1, t - 0.1, mal(S.sc, 0.9));
      const e = t + 0.02;
      RT.bruestung(g, M2, -0.7, 0, x0, 0, e, { lt: S.lt }, r, r.p([0, 1]), 0.85);
      RT.bruestung(g, M2, x0, 0, x1 - 0.1, -H1 + hs, e, { lt: S.lt }, r, 1, 0.85);
      const Q = d > 0 ? wallMap(z.f, -0.7, 0, -0.7, t) : wallMap(z.f, 0.7, t, 0.7, 0);
      RT.bruestung(g, Q, 0, 0, Q.L, 0, 0.03, { lt: S.lt }, r, 1, 0.85);
      steinig(g, () => {
        g.hx(M2, x1 - 0.14, x1 + 0.16, gr(x1, t) - 0.3, -H1 + 1.05, t - 0.2, t + 0.1, stoneC(r, S.lt, 0.4));
      });
      g.sphere(M2.at(x1 + 0.01, -H1 + 1.2, t - 0.05), 0.16, 0.17, 0.16, S.lt, 0, 9, 6);
    } else {
      holz(g, () => {
        const c = () => vary(r, S.tc, 0.1);
        for (let i = 0; i < 5; i++) g.hx(M2, -0.75, x0 + 0.05, -0.06, 0, 0.02 + (i * t) / 5, 0.01 + ((i + 1) * t) / 5, vary(r, S.wc, 0.13));
        for (const o of [0.1, t - 0.08]) {
          g.hx(M2, -0.78, x0 + 0.04, -0.2, -0.05, o - 0.06, o + 0.06, c());
          g.beam(M2, x0 - 0.05, -0.12, x1, -H1 + 0.05, 0.24, o - 0.045, o + 0.045, c());
        }
        for (let i = 1; i < n; i++) g.hx(M2, x0 + (i - 1) * T0 - 0.03, x0 + i * T0 + 0.01, -i * hs - 0.05, -i * hs, 0.08, t - 0.06, vary(r, S.wc, 0.14));
        // Pfosten bis zum Boden
        for (const u of [-0.7, x0 - 0.02]) g.hx(M2, u - 0.07, u + 0.07, Math.min(gr(u, t), -0.4) - 0.2, art === 'dach' ? 2.25 : 1.02, t - 0.15, t - 0.01, c());
        if (H1 > 1.4) for (const e of [-1, 1]) g.beam(M2, e > 0 ? x0 - 0.06 : -0.66, -0.75, e > 0 ? x0 - 0.5 : -0.2, -0.16, 0.09, t - 0.12, t - 0.04, c());
        const yu = -H1 + hs;
        g.hx(M2, x1 - 0.12, x1 + 0.0, gr(x1, t) - 0.2, yu + 0.95, t - 0.14, t - 0.02, c());
        if (H1 > 2.2) {
          const u = (x0 + x1) / 2;
          g.hx(M2, u - 0.05, u + 0.05, gr(u, t) - 0.2, -H1 / 2 + 1, t - 0.14, t - 0.04, c());
        }
        for (const y of [0.92, 0.5]) {
          g.hx(M2, -0.72, x0, y - 0.045, y + 0.045, t - 0.11, t - 0.03, c());
          g.beam(M2, x0, y, x1 - 0.05, y + yu, 0.085, t - 0.11, t - 0.03, c());
          g.hx(M2, -0.74, -0.66, y - 0.045, y + 0.045, 0, t - 0.05, c());
        }
      });
      if (art === 'dach') {
        const q = z.m;
        holz(g, () => g.hx(M2, -0.8, x0 + 0.06, 2.18, 2.3, t - 0.13, t - 0.01, S.tc));
        pult({ ...z, m: q }, Math.min(-d * 0.95, d * (x0 + 0.2)), Math.max(-d * 0.95, d * (x0 + 0.2)), 2.26, 2.76, t + 0.22);
      }
      if (H1 > 2) {
        // Fass und Kiste unter dem Absatz
        const e = T.auf(z, -d * 0.25, 0.5, 0, 0.3);
        mini[r.p(['barrel', 'crate', 'sack'])](g, e, r);
      }
    }
    laterneWand({ ...z, m }, -d * 0.7, 1.55, 0.8);
  }, [0.7, 1.4]),
  zutat('rampe', 'Rampe', GV, 'wand', [1.6, 0.8], [['Bretter', 'brett'], ['Stein', 'stein'], ['Hühnerleiter', 'huhn']], (z) => {
    const { g, m, r, S, a } = z,
      H1 = z.tief === null ? 0.7 : Math.max(0.15, z.tief),
      w = a === 'huhn' ? 0.42 : a === 'stein' ? 1.7 : 1.3,
      L = a === 'huhn' ? H1 * 1.3 + 0.2 : clamp(H1 * 2.6, 0.9, 7),
      un = z.h(0, L),
      y1 = z.tief === null ? -H1 : un;
    const Q = quer(m, 0);
    if (a === 'stein' && z.tief > HOCH && un < -HOCH) return void hochrampe(z, 1.5, L, un);
    if (a === 'stein') {
      const n = Math.max(3, Math.round(L / 0.42));
      steinig(g, () => {
        for (let i = 0; i < n; i++)
          for (let j = 0; j < 3; j++) {
            const [p, q] = [(i * L) / n - (i ? 0 : 0.12), ((i + 1) * L) / n],
              y = (o) => lerp(0, y1, clamp(o / L)) + 0.01,
              x0 = -w / 2 + (j * w) / 3 + 0.006,
              x1 = -w / 2 + ((j + 1) * w) / 3 - 0.006,
              b = Math.min(y1, 0) - 0.4;
            g.hex8([m.at(x0, b, p + 0.005), m.at(x1, b, p + 0.005), m.at(x1, y(p), p + 0.005), m.at(x0, y(p), p + 0.005), m.at(x0, b, q - 0.005), m.at(x1, b, q - 0.005), m.at(x1, y(q), q - 0.005), m.at(x0, y(q), q - 0.005)], stoneC(r, S.lt, 0.6));
          }
      });
      return;
    }
    holz(g, () => {
      const n = a === 'huhn' ? 2 : 5;
      for (let i = 0; i < n; i++) g.beam(Q, -0.08, 0.0, L, y1 + 0.02, 0.05, -w / 2 + (i * w) / n + 0.005, -w / 2 + ((i + 1) * w) / n - 0.005, vary(r, S.wc, 0.14));
      const k = Math.round(hyp(L, H1) / (a === 'huhn' ? 0.17 : 0.4));
      for (let i = 1; i < k; i++) {
        const t = i / k,
          p = lerp(0, L, t),
          y = lerp(0, y1, t) + 0.05;
        g.beam(Q, p - 0.02, y, p + 0.03, y - (0.05 * H1) / L, 0.045, -w / 2 + 0.02, w / 2 - 0.02, vary(r, S.tc, 0.12));
      }
      if (a === 'brett')
        for (const e of [-1, 1]) {
          g.beam(Q, -0.05, -0.1, L * 0.92, y1 * 0.92 - 0.06, 0.14, e * (w / 2 - 0.08) - 0.05, e * (w / 2 - 0.08) + 0.05, S.tc);
          if (H1 > 0.8) for (const t of [0.05, 0.5]) g.hx(m, e * (w / 2 - 0.08) - 0.05, e * (w / 2 - 0.08) + 0.05, z.h(0, L * t) - 0.2, y1 * t - 0.05, L * t - 0.05, L * t + 0.05, S.tc);
        }
    });
    if (a === 'huhn') T.huhn(g, z.f.sub(0, y1 * 0.55 + 0.05, L * 0.55, r.r(2.6, 3.6)), r, 'henne', false);
  }),
  zutat('vordach', 'Vordach', GV, 'wand', [1.9, 1.0, -0.6], [['Pultdach', 'pult'], ['Giebelchen', 'giebel'], ['Kupfer', 'kupfer'], ['Brett', 'brett'], ['Auf Pfosten', 'pfosten'], ['Stroh', 'stroh']], (z) => {
    const { g, m, r, S, a } = z,
      w = 1.7,
      t = a === 'pfosten' ? 1.5 : 0.95;
    if (a === 'kupfer') {
      const c = r.p(KUPFER),
        n = 8,
        q = (i) => {
          const t0 = (i / n) * 1.45;
          return [Math.sin(t0) * t, 0.42 * Math.cos(t0)];
        };
      for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) {
        const [p, e] = [q(i), q(i + 1)],
          x = (k) => -w / 2 + (w * k) / 6;
        g.hex8([m.at(x(j), p[1], p[0]), m.at(x(j + 1), p[1], p[0]), m.at(x(j + 1), e[1], e[0]), m.at(x(j), e[1], e[0]), m.at(x(j), p[1] + 0.035, p[0] + 0.01), m.at(x(j + 1), p[1] + 0.035, p[0] + 0.01), m.at(x(j + 1), e[1] + 0.035, e[0] + 0.02), m.at(x(j), e[1] + 0.035, e[0] + 0.02)], vary(r, c, 0.07));
        if (j) g.beam(quer(m, x(j)), p[0], p[1] + 0.05, e[0], e[1] + 0.05, 0.035, -0.015, 0.015, mal(c, 0.8));
      }
      for (const k of [-1, 1]) {
        g.tube(m.at(k * 0.75, -0.55, 0), m.at(k * 0.75, 0.03, t * 0.92), 0.025, IRON, 5);
        g.arc(quer(m, k * 0.75), 0.27, -0.12, 0.1, 0.13, 0, TAU, 9, -0.015, 0.015, IRON);
        g.hx(m, k * 0.75 - 0.04, k * 0.75 + 0.04, -0.65, 0.1, -0.12, 0.06, IRON);
      }
      return;
    }
    if (a === 'giebel') {
      for (const k of [-1, 1]) buege(g, m, k * 0.72, -0.62, -0.02, t - 0.2, S.tc, 0.11);
      holz(g, () => {
        for (const k of [-1, 1]) g.hx(m, k * 0.72 - 0.06, k * 0.72 + 0.06, -0.08, 0.05, -0.15, t, vary(r, S.tc, 0.1));
        g.hx(m, -0.82, 0.82, -0.04, 0.09, t - 0.12, t, vary(r, S.tc, 0.1));
      });
      giebeldach(z, z.f.sub(0, 0.04, t / 2 - 0.05, -Math.PI / 2), { L: t + 0.05, D: 0.76, p: 0.95, ov: 0.18, ox: 0.1, ends: [1, 0], mat: r.p(['holz', 'fach', 'putz']), gable: r.p([0, 3, 5]), pc: r.is(0.5) ? S.wc : S.pc });
      return;
    }
    if (a === 'brett') {
      for (const k of [-1, 1]) {
        g.mk = M.wood;
        g.hq(m, k * 0.62 - 0.06, k * 0.62 + 0.06, k * 0.62 - 0.06, k * 0.62 + 0.06, -0.5, -0.02, -0.12, 0.1, S.tc, 0, 0.62);
        g.mk = M.box;
      }
      H(g, m, -0.92, 0.92, -0.02, 0.07, -0.15, 0.75, vary(r, S.tc, 0.1));
      H(g, m, -0.86, 0.86, 0.07, 0.13, -0.15, 0.66, vary(r, S.c2, 0.1));
      for (let i = 0; i < 9; i++) H(g, m, -0.8 + i * 0.2 - 0.05, -0.8 + i * 0.2 + 0.05, -0.12, -0.02, 0.66, 0.72, vary(r, S.pt, 0.1));
      return;
    }
    if (a === 'pfosten')
      for (const k of [-1, 1]) {
        const x = k * 0.8,
          un = z.h(x, t - 0.1);
        H(g, m, x - 0.075, x + 0.075, Math.min(un + 0.25, -0.5), 0.02, t - 0.2, t - 0.05, vary(r, S.tc, 0.1));
        ST(g, m, x - 0.15, x + 0.15, Math.min(un, -0.7) - 0.3, Math.min(un + 0.3, -0.45), t - 0.27, t + 0.02, stoneC(r, S.lt, 0.5));
        holz(g, () => g.beam(m, x - k * 0.02, -0.42, x - k * 0.42, 0.0, 0.09, t - 0.17, t - 0.08, S.tc));
      }
    else for (const k of [-1, 1]) buege(g, m, k * 0.72, -0.62, 0.0, t - 0.15, S.tc, 0.11);
    H(g, m, -w / 2, w / 2, -0.04, 0.09, t - 0.18, t - 0.06, vary(r, S.tc, 0.1));
    if (a === 'stroh') {
      const l = hyp(t + 0.3, 0.62),
        k = [(t + 0.3) / l, 0.62 / l],
        c = S.rk === 'stroh' ? S.rc : PAL.stroh[r.i(5)];
      P.tiles(g, { at: (u, v, o) => m.at(u - w / 2 - 0.1, 0.04 + v * k[1] + o * k[0] + 0.14, t + 0.2 - v * k[0] + o * k[1]) }, l, () => [0, w + 0.2], 'stroh', c, r);
      for (let i = 0; i < 26; i++) g.quad(...((x, h) => [m.at(x - 0.03, 0.14, t + 0.17), m.at(x + 0.03, 0.14, t + 0.17), m.at(x + 0.02, 0.0 - h, t + 0.21), m.at(x - 0.02, 0.0 - h, t + 0.21)])(-w / 2 - 0.05 + (i * (w + 0.1)) / 25, r() * 0.07), vary(r, c, 0.16));
    } else pult(z, -w / 2 - 0.12, w / 2 + 0.12, 0.02, a === 'pfosten' ? 0.72 : 0.5, t + 0.14);
  }),
  zutat('windfang', 'Windfang', GV, 'wand', [2.0, 3.2], [['Fachwerk', 'fach'], ['Bretter', 'holz'], ['Stein', 'stein'], ['Putz', 'putz']], (z) => {
    tuerort(z);
    const { g, m, f, r, S, a } = z,
      w = 1.7,
      t = 1.25,
      hh = 2.2,
      un = Math.min(z.h(-0.8, t), z.h(0.8, t), z.h(0, t), 0) - 0.4,
      W = [wallMap(f, -w / 2, -0.35, -w / 2, t), wallMap(f, -w / 2, t, w / 2, t), wallMap(f, w / 2, t, w / 2, -0.35)];
    W.forEach((q, i) => {
      const op = i === 1 ? [{ u: q.L / 2, v: -0.05, w: 1.0, h: 2.05, arch: a !== 'fach' && a !== 'holz' }] : [];
      ST(g, q, 0, q.L, un, 0.05, -0.25, 0.07, stoneC(r, S.sc, 0.5));
      if (a === 'holz') P.boards(g, q, q.L, 0, hh, op, S.wc, r, { w: 0.19 });
      else if (a === 'stein') P.stone(g, q, q.L, 0, hh, op, S.sc, r, { t: 0.2, row: 0.4, len: 0.75 });
      else P.plaster(g, q, q.L, 0, hh, op, S.pc, r, 9, 0.2, S.sc, 0);
      if (a === 'fach')
        holz(g, () => {
          const c = () => vary(r, S.tc, 0.1);
          for (const y of [0.05, hh - 0.14]) if (i !== 1 || y > 1) g.hx(q, -0.03, q.L + 0.03, y, y + 0.14, -0.05, 0.055, c());
          for (const u of i === 1 ? [0.07, q.L - 0.07] : [0.07, q.L - 0.07]) g.hx(q, u - 0.07, u + 0.07, 0, hh, -0.05, 0.05, c());
          if (i !== 1) {
            g.hx(q, 0, q.L, 0.95, 1.07, -0.05, 0.05, c());
            g.beam(q, 0.15, 0.2, q.L - 0.12, 0.95, 0.11, -0.05, 0.045, c());
          }
        });
      if (i !== 1) fenster({ ...z, m: q }, q.L * 0.55, 1.2, 0.42, 0.55, { cols: 1 });
      else {
        const D = { ...z, m: ab(vor(q, -0.12), q.L / 2) };
        if (op[0].arch) {
          const A = P.mkArch(1.0);
          blatt(D, { w: 1.0, h: 2, A, s: 2 - A.rise, art: r.p(['bretter', 'raute']) });
          gewaende(D, 1.0, 2 - A.rise, A, { th: 0.17, o: 0.22 });
        } else {
          blatt(D, { w: 1.0, h: 2, art: r.p(['kassette', 'glas', 'zier']) });
          zarge(D, 1.0, 2, { t: 0.1, o: 0.21, sturz: 0.14 });
        }
      }
    });
    giebeldach(z, f.sub(0, hh, (t - 0.35) / 2, -Math.PI / 2), { L: t + 0.35, D: w / 2, p: 1.15, ends: [1, 0], mat: { fach: 'fach', holz: 'holz', stein: 'stein', putz: 'putz' }[a], pc: { stein: S.sc, holz: S.wc }[a] || S.pc, gable: r.p([0, 3, 5]), ov: 0.2, ox: 0.18 });
    const o = { ...z, m: vor(m, t) };
    laterneWand(o, w / 2 - 0.18, 1.55, 0.7);
    if (z.unten) stufen(z, 1.35, t);
  }, [0.7, 1.4]),
  zutat('laube', 'Laube', GV, 'wand', [3.0, 2.6], [['Weinlaube', 'wein'], ['Rosen', 'rose'], ['Holzdach', 'dach'], ['Mit Bank', 'bank']], (z) => {
    const { g, m, r, S, a } = z,
      v0 = z.tief !== null && z.tief < 3.2 ? -z.tief : 0,
      w = 2.8,
      t = 1.7,
      hh = 2.35,
      n = ab(m, 0, v0),
      gr = (x, o) => z.h(x, o) - v0;
    holz(g, () => {
      const c = () => vary(r, S.tc, 0.12);
      for (const k of [-1, 0, 1]) {
        const x = k * (w / 2 - 0.1);
        g.hx(n, x - 0.07, x + 0.07, Math.min(gr(x, t), 0) - 0.3, hh, t - 0.14, t, c());
        if (k) g.beam(n, x, hh - 0.5, x - k * 0.42, hh - 0.02, 0.08, t - 0.12, t - 0.03, c());
        else for (const e of [-1, 1]) g.beam(n, 0, hh - 0.45, e * 0.4, hh - 0.02, 0.08, t - 0.12, t - 0.03, c());
      }
      g.hx(n, -w / 2 - 0.15, w / 2 + 0.15, hh, hh + 0.13, t - 0.13, t - 0.01, c());
      g.hx(n, -w / 2 - 0.05, w / 2 + 0.05, hh, hh + 0.13, -0.1, 0.14, c());
      if (a !== 'dach') for (let i = 0; i < 8; i++) {
        const x = -w / 2 + 0.05 + (i * (w - 0.1)) / 7;
        g.hx(n, x - 0.04, x + 0.04, hh + 0.13, hh + 0.25, 0.0, t + 0.22, c());
      }
    });
    if (a === 'dach') pult({ ...z, m: n }, -w / 2 - 0.22, w / 2 + 0.22, hh + 0.1, hh + 0.75, t + 0.22);
    else {
      const rose = a === 'rose' || (a === 'bank' && r.is(0.5)),
        c = rose ? LEAF : hex(0x5f7f2e),
        bl = r.p([hex(0xd8392f), hex(0xe87ba0), hex(0xf3efe6)]);
      for (const k of [-1, 1]) for (let y = 0.1; y < hh; y += 0.16) {
        const x = k * (w / 2 - 0.1) + Math.sin(y * 3 + k) * 0.06;
        g.tube(n.at(x, y - 0.1, t + 0.01), n.at(k * (w / 2 - 0.1) + Math.sin((y + 0.16) * 3 + k) * 0.06, y + 0.08, t + 0.01), 0.018, PAL.wood[1], 3);
        laub(g, vor(n, t - 0.08), x, y, 0.12, y < 0.6 ? 2 : 5, c, r, { bl: rose ? bl : null, blp: 0.55 });
      }
      for (let i = 0; i < 125; i++) {
        const x = r.r(-w / 2 - 0.1, w / 2 + 0.1),
          o = r.r(0.1, t + 0.25),
          p = n.at(x, hh + 0.28 + r() * 0.12, o);
        g.leaf(p, r.r(0.2, 0.34), [0, 1, 0], vary(r, c, 0.28));
        if (rose && i % 4 === 0) g.leaf([p[0], p[1] + 0.07, p[2]], 0.16, [0, 1, 0], vary(r, bl, 0.12), K.cloth);
      }
      for (let i = 0; i < 34; i++) laub(g, vor(n, t + 0.02), r.r(-w / 2, w / 2), hh + r.r(-0.12, 0.2), 0.1, 2, c, r, { bl: rose ? bl : null, blp: 0.35 });
      if (!rose) for (let i = 0; i < 7; i++) {
        const p = n.at(r.r(-w / 2 + 0.2, w / 2 - 0.2), hh + 0.05, r.r(0.4, t));
        for (let j = 0; j < 9; j++) g.sphere([p[0] + r.r(-0.05, 0.05) * (1 - j / 10), p[1] - 0.03 - j * 0.028, p[2] + r.r(-0.05, 0.05) * (1 - j / 10)], 0.036, 0.036, 0.036, vary(r, hex(0x4c2f5a), 0.2), 0, 4, 3);
      }
    }
    const e = (x, o, q = 0) => z.f.sub(x, z.h(x, o), o, q);
    if (a === 'bank' || a === 'dach') {
      mini.bench(g, e(-0.45, 0.42), r);
      mini.pot(g, gross(e(0.75, 0.4), 0.95), r);
    } else for (const k of [-1, 1]) mini.pot(g, gross(e(k * (w / 2 - 0.1), t + 0.22), 0.8), r);
    if (r.is(0.7)) {
      hlaterne(g, n.at(0, hh - 0.62, t * 0.55), r, 0.85, 3.4);
      g.tube(n.at(0, hh - 0.35, t * 0.55), n.at(0, hh + 0.14, t * 0.55), 0.012, IRON, 3);
    }
  }, [0.7, 1.4]),
];
export const OEFFNUNGEN = [...TUER, ...FENSTER, ...VORBAU];
