// Detailmodus, Katalog Leben: Dinge und Leute für Hafen und Handel, Feld und Wald, Glaube und Wissen, Bühne und Spiel. Aufbau wie zutat-zunft.js.
import * as L from './zutat-leute.js';
import { eigen } from './zutat-zunft.js';
import { fisch } from './harbor-parts.js';
import { pilz, rabe } from './kapelle-teile.js';
import { bienenkorb } from './weite-teile.js';
import { eule, stapel, stern } from './gelehrt-teile.js';
import { glocke, laib } from './gilde-teile.js';
const { T, STAHL, LEDER, STROH, PAPIER, GLUT, kug, stab, brett, klotz, rahm, kipp, neige, tisch, hocker, flamme, kerze, buch, schlaegt, mann, kind, maus, ente, esel, schwein } = L,
  { Z, HO, K, PAL, IRON, GOLD, DARK, LEAF, FLOWERS, LEINEN, SEIL, LICHT, ROT, WEISS, KUPFER: [, KUPFER], TUCH, hex, vary, TAU, mal, mixc, boxMap, H, holz, steinig, auf, lampe, ast, dreh, gross, mini, katze, huhn, obst, stoneC, balken, schwing } = T;
const GM = 'Handel und Hafen',
  GF = 'Feld und Wald',
  GW = 'Glaube und Wissen',
  GS = 'Fest und Spiel';
const HAFEN = 'fleet leuchtturm werft kai anleger mole jetty hafenkran',
  HEILIG = 'church abbey kapelle rundkap stabkirche friedhof steinkreis einsiedel',
  KLUG = 'schule bibliothek sternwarte alchemie apotheke spital',
  STALL = 'gutshof stallkoppel huehnerhof schweinestall barn almhaus heuschober',
  WALD = 'forsthaus falknerei baumhaus hexenhaus pilzhaus stelzenhaus einsiedel';
const ROETE = [hex(0xc8382e), hex(0xd8702a), hex(0xb8b83a)],
  gras = (z, n, R, c = LEAF, s = 0.18) => {
    for (let i = 0; i < n; i++) z.g.leaf(auf(z, z.r.r(-R, R), z.r.r(-R, R), 0, 0.03).p(0, s * 0.35, 0), s, [0, 1, 0], vary(z.r, c, 0.25));
  };
// Kiste mit Brandzeichen: 0 Krone, 1 Fisch, 2 Stern, 3 Blume
function kiste(z, e, s, zei) {
  const { g, r } = z,
    c = vary(r, z.S.wc, 0.14),
    f = gross(e, s),
    m = boxMap(f);
  holz(g, () => g.hx(m, -0.3, 0.3, 0.02, 0.5, -0.24, 0.24, c));
  for (const x of [-0.26, 0.26]) for (const o of [-0.255, 0.225]) brett(g, f, x - 0.045, x + 0.045, 0, 0.52, o, o + 0.03, mal(c, 0.72));
  for (const y of [0.04, 0.42]) brett(g, f, -0.31, 0.31, y, y + 0.07, 0.225, 0.262, mal(c, 0.8));
  const q = (u0, v0, u1, v1, w = 0.03) => g.beam(m, u0, v0, u1, v1, w, 0.24, 0.247, hex(0x3a2418));
  if (zei === 0) q(-0.1, 0.2, 0.1, 0.2), q(-0.1, 0.2, -0.12, 0.34), q(0.1, 0.2, 0.12, 0.34), q(-0.12, 0.34, -0.05, 0.25), q(-0.05, 0.25, 0, 0.36), q(0, 0.36, 0.05, 0.25), q(0.05, 0.25, 0.12, 0.34);
  else if (zei === 1) g.arc(m, 0, 0.17, 0.1, 0.13, 0.7, 2.44, 5, 0.24, 0.247, hex(0x3a2418)), g.arc(m, 0, 0.36, 0.1, 0.13, 3.84, 5.58, 5, 0.24, 0.247, hex(0x3a2418)), q(0.09, 0.27, 0.15, 0.33), q(0.09, 0.27, 0.15, 0.2);
  else for (let i = 0; i < (zei === 2 ? 5 : 3); i++) q(-Math.cos(i * 0.63) * 0.11, 0.27 - Math.sin(i * 0.63) * 0.11, Math.cos(i * 0.63) * 0.11, 0.27 + Math.sin(i * 0.63) * 0.11, 0.025);
  return 0.52 * s;
}
const papagei = (g, q, r) => {
  ast(g, q, [[0, -0.14, -0.13, 0.008], [0, -0.02, -0.06, 0.022], [0, 0.07, 0, 0.045], [0, 0.16, 0.02, 0.034], [0, 0.21, 0.03, 0.038], [0, 0.25, 0.02, 0.01]], 6, (i) => [hex(0x2a6ab0), ROT, ROT, ROT, ROT][i]);
  for (const s of [-1, 1]) {
    kug(g, q, s * 0.042, 0.07, -0.02, 0.014, 0.07, 0.04, hex(0x2f9a4a), 5, 3);
    kug(g, q, s * 0.03, 0.22, 0.055, 0.008, 0.009, 0.008, DARK, 4, 2);
  }
  ast(g, q, [[0, 0.21, 0.06, 0.02], [0, 0.2, 0.1, 0.012], [0, 0.17, 0.105, 0.003]], 5, hex(0xf0d080));
};
export const LEBEN = [
  // ---------- Handel und Hafen ----------
  eigen('kai fleet zoll speicher hafenkran market anleger', 'fernware', 'Waren aus der Ferne', GM, 'boden', [1.8, 1.5], [['Kisten mit Papagei', 'papagei'], ['Teppiche', 'teppich'], ['Gewürze', 'gewuerz']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5);
    if (a === 'papagei') {
      kiste(z, e.sub(-0.38, 0, 0, 0.1), 1.05, 0);
      kiste(z, e.sub(0.33, 0, -0.05, -0.15), 1.15, 1);
      const y = 0.55 + kiste(z, e.sub(-0.12, 0.56, -0.05, 0.25), 0.85, 2);
      stab(g, e, [0.36, 0.58, 0], [0.36, 1.12, 0], 0.016, S.wc);
      stab(g, e, [0.22, 1.12, 0], [0.5, 1.12, 0], 0.014, S.wc);
      papagei(g, e.sub(0.36, 1.15, 0, 0.4), r);
      mini.sack(g, gross(auf(z, 0.1, 0.5, 0.5, 0.15), 0.75), r);
      g.cyl(e, -0.12, y, -0.05, 0.05, 0.05, 0.3, 7, PAPIER); // Frachtbrief
    } else if (a === 'teppich') {
      const cs = [ROT, hex(0x2f4a8f), hex(0xc88a2a), hex(0x3f7a5c)];
      for (let i = 0; i < 5; i++) {
        const [x, y] = i < 3 ? [-0.55 + i * 0.27, 0.12] : [-0.41 + (i - 3) * 0.27, 0.34],
          c = cs[(i + r.i(4)) % 4];
        ast(g, e, [[x, y, -0.5, 0.11], [x, y, -0.36, 0.125], [x, y, -0.2, 0.125], [x, y, 0.2, 0.125], [x, y, 0.36, 0.125], [x, y, 0.5, 0.11]], 7, (k) => (k === 1 || k === 3 ? GOLD : k === 0 || k === 4 ? mal(c, 0.7) : c));
        for (const s of [-1, 1]) g.arc({ at: (u, v, o) => e.p(x + u, y + v, s * 0.505 + o) }, 0, 0, 0.035, 0.05, 0, TAU, 7, -0.004, 0.004, mal(c, 0.5));
      }
      // einer hängt aus
      for (const x of [0.32, 0.98]) stab(g, e, [x, -0.2, -0.1], [x, 1.35, -0.1], 0.028, S.tc);
      stab(g, e, [0.26, 1.33, -0.1], [1.04, 1.33, -0.1], 0.026, S.tc);
      const m = { at: (u, v, o) => e.p(0.65 + u, 1.33 - v, -0.06 + o + v * 0.05) },
        n = g.n;
      for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) {
        const rand = !i || i === 5 || !j || j === 6;
        g.quad(m.at(-0.27 + i * 0.09, (j + 1) * 0.15, 0), m.at(-0.18 + i * 0.09, (j + 1) * 0.15, 0), m.at(-0.18 + i * 0.09, j * 0.15, 0), m.at(-0.27 + i * 0.09, j * 0.15, 0), rand ? cs[1] : Math.abs(i - 2.5) + Math.abs(j - 3) < 2 ? GOLD : cs[0], K.solid);
      }
      for (let i = 0; i < 9; i += 2) stab(g, e, [0.42 + i * 0.058, 0.28, 0], [0.42 + i * 0.058, 0.2, 0.01], 0.008, LEINEN, 3);
      schwing(g, n, e.p(0.65, 1.33, -0.1), 1.3, 0.25);
    } else {
      const cs = [hex(0xe0902a), hex(0xc03a20), hex(0xe8c83a), hex(0x7a5a2a), hex(0x5a8a3a)];
      for (let i = 0; i < 5; i++) {
        const q = auf(z, -0.5 + (i % 3) * 0.48 + (i > 2 ? 0.24 : 0), i > 2 ? 0.28 : -0.15, r(), 0.18);
        dreh(g, q, [[0.17, 0], [0.22, 0.08], [0.2, 0.3], [0.24, 0.36], [0.2, 0.33]], 10, () => vary(r, hex(0xc8ac78), 0.07), { falt: 0.04 });
        g.cyl(q, 0, 0.32, 0, 0.19, 0.03, 0.19, 10, vary(r, cs[i], 0.05));
        if (i < 2) stab(g, q, [0.05, 0.42, 0.03], [0.17, 0.62, 0.08], 0.012, S.wc, 4);
      }
      papagei(g, auf(z, 0.52, -0.12, -0.3).sub(0, 0.53, 0), r);
    }
  }, [0.6, 1.5]),
  eigen(HAFEN, 'fangkram', 'Fang und Reusen', GM, 'boden', [1.6, 1.2], [['Hummerkörbe', 'korb'], ['Bojen', 'boje'], ['Volle Fischkiste', 'fisch']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5),
      moewe = (q) => {
        ast(g, q, [[0, 0.13, -0.2, 0.01, 0.004], [0, 0.13, -0.08, 0.05], [0, 0.13, 0.03, 0.07], [0, 0.18, 0.1, 0.04], [0, 0.25, 0.12, 0.045], [0, 0.29, 0.12, 0.01]], 7, WEISS);
        for (const s of [-1, 1]) {
          kug(g, q, s * 0.055, 0.14, -0.05, 0.018, 0.04, 0.13, hex(0x9aa4ac), 5, 3);
          stab(g, q, [s * 0.03, 0, 0.02], [s * 0.03, 0.08, 0.02], 0.007, hex(0xe0a030), 3);
          kug(g, q, s * 0.034, 0.255, 0.15, 0.007, 0.007, 0.007, DARK, 4, 2);
        }
        stab(g, q, [0, 0.24, 0.15], [0, 0.23, 0.23], 0.012, hex(0xe0a030), 4);
      };
    if (a === 'korb') {
      const reuse = (q) => {
        brett(g, q, -0.3, 0.3, 0, 0.03, -0.2, 0.2, S.wc);
        const m = (t) => [Math.cos(t) * 0.2, Math.sin(t) * 0.24];
        for (const x of [-0.28, 0, 0.28]) for (let i = 0; i < 5; i++) {
          const [d0, y0] = m((i / 5) * Math.PI),
            [d1, y1] = m(((i + 1) / 5) * Math.PI);
          stab(g, q, [x, y0 + 0.03, d0], [x, y1 + 0.03, d1], 0.014, S.wc, 4);
        }
        for (let i = 0; i < 6; i++) {
          const [d, y] = m((i / 5) * Math.PI);
          stab(g, q, [-0.3, y + 0.03, d], [0.3, y + 0.03, d], 0.012, vary(r, S.wc, 0.15), 4);
        }
      };
      reuse(e.sub(-0.35, 0, -0.05, 0.1));
      reuse(e.sub(0.33, 0, 0, -0.2));
      reuse(e.sub(-0.02, 0.27, -0.03, 0.05));
      // ein Hummer schaut heraus
      const q = auf(z, 0.05, 0.42, 0.4, 0.08),
        c = hex(0xb83a24);
      ast(g, q, [[0, 0.02, -0.17, 0.05, 0.01], [0, 0.04, -0.1, 0.035], [0, 0.05, 0.03, 0.045], [0, 0.04, 0.1, 0.02]], 6, c);
      for (const s of [-1, 1]) {
        ast(g, q, [[s * 0.03, 0.03, 0.06, 0.012], [s * 0.1, 0.04, 0.13, 0.013], [s * 0.09, 0.04, 0.2, 0.032, 0.018], [s * 0.05, 0.04, 0.27, 0.004]], 5, c);
        stab(g, q, [s * 0.015, 0.05, 0.1], [s * 0.07, 0.13, 0.25], 0.004, c, 3);
      }
    } else if (a === 'boje') {
      for (const x of [-0.6, 0.6]) for (const s of [-1, 1]) balken(g, e, [x, -0.2, s * 0.24], [x, 1.2, 0], 0.05, 0.05, S.tc);
      stab(g, e, [-0.7, 1.18, 0], [0.7, 1.18, 0], 0.03, S.tc);
      for (let i = 0; i < 6; i++) {
        const x = -0.5 + i * 0.2,
          y = 0.95 - ((i * 7) % 3) * 0.14,
          c = [ROT, hex(0xe8b030), S.pt, hex(0x2f6d8f), hex(0x5a9a4a)][(i + r.i(2)) % 5];
        stab(g, e, [x, 1.2, 0.03], [x, y, 0.04], 0.008, SEIL, 3);
        ast(g, e, [[x, y, 0.04, 0.02], [x, y - 0.04, 0.04, 0.065], [x, y - 0.13, 0.04, 0.07], [x, y - 0.2, 0.04, 0.07], [x, y - 0.32, 0.04, 0.02]], 7, (k) => (k === 2 ? WEISS : c));
      }
      moewe(e.sub(0.32, 1.21, 0, 0.6));
    } else {
      const q = e.sub(0, 0, 0, 0.08);
      for (const s of [-1, 1]) {
        brett(g, q, -0.5, 0.5, 0.02, 0.24, s * 0.31 - 0.015, s * 0.31 + 0.015, S.wc);
        brett(g, q, s * 0.49 - 0.015, s * 0.49 + 0.015, 0.02, 0.24, -0.3, 0.3, S.wc);
      }
      klotz(g, q, -0.48, 0.48, 0, 0.15, -0.3, 0.3, hex(0xdfe8ec));
      for (let i = 0; i < 14; i++) fisch(g, q.p(-0.36 + (i % 5) * 0.18 + r.r(-0.04, 0.04), 0.2 + (i % 2) * 0.04, -0.2 + ((i / 5) | 0) * 0.19), r, 1.15);
      for (let i = 0; i < 3; i++) g.box(q, r.r(-0.4, 0.4), 0.2, r.r(-0.2, 0.2), 0.07, 0.06, 0.07, hex(0xeef4f6));
      moewe(q.sub(0.49, 0.24, 0.05, -1.5));
      katze(g, auf(z, -0.62, 0.42, 1.1, 0.12), r, 'sitz');
    }
  }, [0.6, 1.5]),
  eigen(HAFEN + ' ruin', 'strandgut', 'Strandgut', GM, 'boden', [1.7, 1.6], [['Anker', 'anker'], ['Galionsfigur', 'galion'], ['Steuerrad', 'rad']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.4);
    if (a === 'anker') {
      const q = neige(kipp(e.sub(0, 0.02, 0), 0.32), 0.3),
        m = boxMap(q);
      g.hx(m, -0.045, 0.045, 0.1, 1.35, -0.04, 0.04, IRON);
      g.arc(m, 0, 0.72, 0.6, 0.7, 3.7, 5.72, 9, -0.045, 0.045, IRON);
      for (const s of [-1, 1]) g.hq(m, s * 0.5 - 0.13, s * 0.5 + 0.13, s * 0.62 - 0.02, s * 0.62 + 0.02, 0.3, 0.55, -0.02, 0.02, IRON);
      g.arc(m, 0, 1.45, 0.07, 0.11, 0, TAU, 9, -0.02, 0.02, IRON);
      holz(g, () => g.hx(m, -0.06, 0.06, 1.12, 1.24, -0.45, 0.45, S.tc));
      for (let i = 0; i < 9; i++) {
        const t = i / 8,
          k = e.sub(-0.4 + t * 1.1, 0.04, 0.45 + Math.sin(t * 5) * 0.12, t * 2);
        g.arc({ at: (u, v, o) => (i % 2 ? k.p(u, v, o) : k.p(u, o, v)) }, 0, 0, 0.05, 0.085, 0, TAU, 6, -0.016, 0.016, mal(IRON, 1.3));
      }
      gras(z, 9, 0.5);
    } else if (a === 'galion') {
      const q = kipp(e.sub(0, 0.05, 0), -0.12),
        c = S.fa,
        au = GOLD;
      balken(g, e, [0, -0.2, -0.45], [0, 0.95, -0.12], 0.14, 0.14, S.tc);
      brett(g, e, -0.35, 0.35, -0.1, 0.08, -0.5, 0.15, S.tc);
      // eine Meerjungfrau aus bemaltem Holz
      ast(g, q, [[0, 0.1, 0.18, 0.02], [0, 0.18, 0.02, 0.09], [0, 0.42, -0.02, 0.15, 0.13], [0, 0.7, 0.02, 0.17, 0.14], [0, 0.88, 0.05, 0.13, 0.11]], 9, (i, j) => vary(r, mixc(hex(0x2f8f7a), hex(0x4fc0a0), (j % 3) / 2), 0.06));
      for (const s of [-1, 1]) ast(g, q, [[0, 0.12, 0.17, 0.04, 0.025], [s * 0.12, 0.06, 0.3, 0.07, 0.02], [s * 0.24, 0.1, 0.38, 0.005]], 5, hex(0x2f8f7a));
      ast(g, q, [[0, 0.86, 0.05, 0.13, 0.11], [0, 1.08, 0.1, 0.155, 0.12], [0, 1.22, 0.08, 0.14, 0.09], [0, 1.3, 0.08, 0.05], [0, 1.36, 0.1, 0.05]], 8, (i) => (i === 1 ? c : hex(0xe8c0a0)));
      kug(g, q, 0, 1.45, 0.13, 0.095, 0.115, 0.1, hex(0xe8c0a0), 8, 6);
      ast(g, q, [[0, 1.55, 0.1, 0.1, 0.08], [0, 1.45, 0.02, 0.13, 0.07], [0, 1.2, -0.08, 0.13, 0.05], [0, 0.95, -0.12, 0.05]], 7, hex(0xc8702a));
      g.cyl(q, 0, 1.52, 0.11, 0.1, 0.108, 0.04, 9, au, 0, false);
      for (const s of [-1, 1]) {
        kug(g, q, s * 0.036, 1.47, 0.22, 0.012, 0.014, 0.008, DARK, 4, 2);
        ast(g, q, [[s * 0.14, 1.2, 0.08, 0.05], [s * 0.24, 1.05, 0.16, 0.042], [s * 0.07, 1.02, 0.28, 0.035]], 6, hex(0xe8c0a0));
      }
      kug(g, q, 0, 1.03, 0.3, 0.07, 0.07, 0.04, au, 7, 4);
    } else {
      const m = { at: (u, v, o) => e.p(u, 0.95 + v, 0.12 + o) };
      brett(g, e, -0.13, 0.13, -0.15, 1.05, -0.12, 0.02, S.tc);
      brett(g, e, -0.32, 0.32, -0.1, 0.09, -0.25, 0.2, S.tc);
      holz(g, () => {
        g.arc(m, 0, 0, 0.36, 0.44, 0, TAU, 14, -0.035, 0.035, () => vary(r, S.wc, 0.08));
        for (let i = 0; i < 8; i++) {
          const c = Math.cos(i * 0.785 + 0.2),
            s = Math.sin(i * 0.785 + 0.2);
          g.beam(m, c * 0.06, s * 0.06, c * 0.58, s * 0.58, 0.035, -0.02, 0.02, vary(r, S.wc, 0.1));
          g.beam(m, c * 0.5, s * 0.5, c * 0.6, s * 0.6, 0.055, -0.028, 0.028, S.tc);
        }
      });
      g.arc(m, 0, 0, 0, 0.09, 0, TAU, 9, -0.06, 0.06, GOLD);
      const k = auf(z, 0.55, 0.3, 0, 0.12);
      for (let i = 0; i < 4; i++) ast(g, k, Array.from({ length: 5 }, (_, j) => [Math.sin(i * 1.3) * (0.02 + j * 0.05), 0.03 + (j === 4 ? 0 : 0.01), Math.cos(i * 1.3) * (0.02 + j * 0.05), 0.045 - j * 0.01, 0.025]), 4, hex(0xd8783a)); // Seestern
      kug(g, auf(z, -0.5, 0.35, 0, 0.05), 0, 0.05, 0, 0.09, 0.06, 0.08, hex(0xe8d8c4), 7, 4);
    }
  }, [0.6, 1.6]),
  eigen(HAFEN + ' moat stelzenhaus', 'angler', 'Angler', GM, 'boden', [1.4, 1.8], [['Auf dem Hocker', 'hocker'], ['Flickt sein Netz', 'netz'], ['Kind mit Rute', 'kind']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.4),
      rute = (q, l) => {
        const p = [[0, 0, 0], [0, 0.45, 0.6], [0, 0.72, 1.15], [0, 0.74, 1.55]].map((v) => [v[0], v[1] * l, v[2] * l]);
        ast(g, q, p.map((v, i) => [...v, 0.016 - i * 0.004]), 4, S.wc);
        stab(g, q, p[3], [0, p[3][1] - 1.35 * l, p[3][2] + 0.04], 0.003, WEISS, 3);
        kug(g, q, 0, p[3][1] - 1.38 * l, p[3][2] + 0.04, 0.03, 0.035, 0.03, ROT, 6, 4);
      };
    if (a === 'kind') {
      kind(z, e.sub(0, 0, -0.35), 0.66, { c: S.fa, hut: 'stroh', re: [0.14, 1.12, 0.36], li: [-0.06, 1.05, 0.38], pose: 'steh' });
      rute(e.sub(0.04, 0.72, -0.1), 0.78);
      katze(g, auf(z, -0.45, -0.1, 0.5, 0.12), r, 'sitz');
    } else {
      hocker(z, e.sub(0, 0, -0.4), 0.45);
      mann(z, e.sub(0, 0, -0.44), { pose: 'sitz', c: a === 'netz' ? hex(0x3a5a7a) : S.fb, hut: a === 'netz' ? 'kappe' : 'stroh', bart: 1, haar: hex(0xc8c0b4), re: [0.16, 1.16, 0.4], li: [-0.12, 1.12, 0.42], nick: a === 'netz' ? 0.35 : 0.1 });
      if (a === 'hocker') rute(e.sub(0.02, 0.74, 0.0), 0.9);
      else {
        const p = (u, v) => e.p(u * 0.55 + 0.05 * Math.sin(v * 5), [0.86, 0.72, 0.4, 0.06, 0.03, 0.03][v] + 0.03 * Math.sin(u * 7), [0.0, 0.12, 0.2, 0.3, 0.6, 0.85][v]);
        for (let i = -3; i <= 3; i++) for (let v = 0; v < 5; v++) g.tube(p(i / 3, v), p(i / 3, v + 1), 0.007, SEIL, 3);
        for (let v = 1; v < 6; v++) for (let i = -3; i < 3; i++) g.tube(p(i / 3, v), p((i + 1) / 3, v), 0.007, SEIL, 3);
        for (let i = -2; i <= 2; i++) kug(g, rahm((x, y, w) => ((k) => [k[0] + x, k[1] + y, k[2] + w])(p(i / 2.3, 5))), 0, 0.02, 0, 0.04, 0.03, 0.04, hex(0xb07a4a), 5, 3);
      }
    }
    if (a !== 'netz') {
      const k = auf(z, 0.5, -0.2, 0, 0.12);
      g.cyl(k, 0, 0, 0, 0.13, 0.17, 0.24, 9, S.wc);
      g.cyl(k, 0, 0.1, 0, 0.158, 0.162, 0.03, 9, IRON, 0, false);
      for (let i = 0; i < 3; i++) fisch(g, k.p(r.r(-0.05, 0.05), 0.25 + i * 0.015, r.r(-0.05, 0.05)), r, 0.8);
    }
  }, [0.7, 1.3]),
  eigen('market rathaus zunfthaus zoll fleet speicher zStand gutshof', 'schreiber', 'Amtstisch', GM, 'boden', [1.5, 1.6], [['Schreiber', 'schreiber'], ['Offene Zunftlade', 'lade'], ['Elle und Maß', 'elle']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5);
    tisch(z, e, 1.25, 0.6, 0.74);
    const q = e.sub(0, 0.74, 0),
      feder = (k) => ast(g, k, [[0, 0, 0, 0.004], [0.02, 0.1, -0.02, 0.018, 0.006], [0.06, 0.24, -0.05, 0.003]], 4, WEISS);
    if (a === 'schreiber') {
      hocker(z, e.sub(0, 0, -0.52), 0.45);
      mann(z, e.sub(0, 0, -0.56), { pose: 'sitz', art: 'robe', c: S.fb, hut: 'feder', re: [0.14, 1.18, 0.44], li: [-0.2, 1.14, 0.42], nick: 0.35 });
      buch(g, q.sub(0, 0, 0.02, Math.PI), 0.85);
      feder(q.sub(0.12, 0.08, -0.1));
      g.cyl(q, 0.38, 0, 0, 0.05, 0.035, 0.08, 7, DARK);
      for (let i = 0; i < 4; i++) stab(g, q, [-0.52 + (i % 2) * 0.06, 0.03 + ((i / 2) | 0) * 0.055, -0.18], [-0.52 + (i % 2) * 0.06, 0.03 + ((i / 2) | 0) * 0.055, 0.18], 0.028, PAPIER, 6);
      kerze(g, q, 0.5, 0, -0.15, 0.17);
      lampe(g, q.p(0.5, 0.3, -0.15), 2);
    } else if (a === 'lade') {
      const m = boxMap(q);
      brett(g, q, -0.34, 0.34, 0, 0.26, -0.19, 0.19, S.tc);
      for (const x of [-0.26, 0, 0.26]) klotz(g, q, x - 0.025, x + 0.025, 0, 0.27, -0.2, 0.2, GOLD);
      g.hx(m, -0.06, 0.06, 0.08, 0.2, 0.19, 0.215, GOLD);
      g.hx(m, -0.012, 0.012, 0.11, 0.17, 0.214, 0.22, DARK);
      const d = kipp(q.sub(0, 0.26, -0.19), 0.35);
      brett(g, d, -0.34, 0.34, 0, 0.36, -0.03, 0.01, S.tc);
      g.arc(boxMap(d), 0, 0.18, 0, 0.12, 0, TAU, 10, 0.01, 0.018, S.pt);
      g.arc(boxMap(d), 0, 0.18, 0.12, 0.14, 0, TAU, 10, 0.01, 0.024, GOLD);
      for (let i = 0; i < 5; i++) stab(g, q, [-0.24 + i * 0.11, 0.27 + (i % 2) * 0.03, -0.14], [-0.2 + i * 0.1, 0.27 + (i % 2) * 0.03, 0.15], 0.028, i % 2 ? PAPIER : WEISS, 6);
      for (const s of [-1, 1]) kerze(g, q, s * 0.5, 0, 0, 0.2), g.cyl(q, s * 0.5, 0, 0, 0.06, 0.04, 0.04, 7, GOLD);
      lampe(g, q.p(0, 0.4, 0.2), 2);
      dreh(g, q, [[0.04, 0], [0.012, 0.03], [0.012, 0.08], [0.055, 0.12], [0.05, 0.22], [0.04, 0.2]], 8, GOLD, { x: 0.42, z: 0.18 });
    } else {
      brett(g, q, -0.55, 0.55, 0, 0.025, 0.16, 0.2, PAL.wood[2]);
      for (let i = 0; i < 11; i++) klotz(g, q, -0.5 + i * 0.1 - 0.004, -0.5 + i * 0.1 + 0.004, 0.025, 0.028, 0.16, i % 5 ? 0.18 : 0.2, DARK);
      for (let i = 0; i < 4; i++) {
        const c = TUCH[(i * 2 + 1) % 7],
          x = -0.42 + i * 0.2;
        ast(g, q, [[x, 0.085, -0.22, 0.08], [x, 0.085, 0.1, 0.08]], 8, c);
        g.arc({ at: (u, v, o) => q.p(x + u, 0.085 + v, 0.103 + o) }, 0, 0, 0.02, 0.035, 0, TAU, 6, -0.003, 0.003, mal(c, 0.55));
      }
      [0.09, 0.07, 0.052].forEach((R, i) => g.cyl(q, 0.42 - i * 0.02 + (i > 1 ? -0.12 : 0), i === 1 ? 0.13 : 0, -0.1 + (i > 1 ? 0.18 : 0), R, R, R * 1.45, 9, KUPFER));
      const k = q.sub(0.3, 0.03, 0.12, 0.6);
      for (const s of [-1, 1]) g.hq({ at: (u, v, o) => k.p(u, o, v) }, -0.012, 0.012, s * 0.05 - 0.004, s * 0.05 + 0.004, 0, 0.17, 0, 0.008, STAHL), g.arc({ at: (u, v, o) => k.p(u, o, v) }, -s * 0.035, -0.05, 0.02, 0.035, 0, TAU, 6, 0, 0.01, IRON); // Schere
    }
  }, [0.6, 1.5]),
  eigen('market rathaus zoll wacht zDenkmal zBuehne', 'ausrufer', 'Ausrufer', GM, 'boden', [1.2, 1.9], [['Glocke', 'glocke'], ['Schriftrolle', 'rolle'], ['Trommel', 'trommel']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.35),
      o = { art: 'rock', c: S.fa, c2: S.fb, hut: 'feder', hc: S.fb };
    holz(g, () => g.hx(boxMap(e), -0.36, 0.36, -0.15, 0.22, -0.3, 0.3, S.wc));
    const q = e.sub(0, 0.22, 0);
    if (a === 'glocke') {
      mann(z, q, { ...o, li: [-0.24, 1.52, 0.2], re: [0.4, 1.52, 0.14], schlag: { arm: 're', achse: 'x', hub: (t) => 0.18 * Math.sin(t * 7) * (Math.sin(t * 0.8) > 0 ? 1 : 0), was: (g, p) => (stab(g, p, [0, -0.04, 0], [0, 0.1, 0], 0.018, S.wc), dreh(g, p, [[0.02, 0.24], [0.05, 0.22], [0.06, 0.15], [0.1, 0.08]].map(([x, y]) => [x, 0.33 - y]).reverse(), 9, GOLD), kug(g, p, 0, 0.27, 0, 0.022, 0.025, 0.022, IRON, 5, 3)) } });
    } else if (a === 'rolle') {
      mann(z, q, { ...o, li: [-0.2, 1.35, 0.42], re: [0.2, 1.35, 0.42] });
      const m = { at: (u, v, w) => q.p(u, 1.35 + v, 0.46 + w) };
      g.hx(m, -0.15, 0.15, -0.38, 0.04, -0.006, 0.006, PAPIER);
      for (const v of [0.05, -0.39]) g.tube(m.at(-0.2, v, 0), m.at(0.2, v, 0), 0.026, GOLD, 6);
      for (let i = 0; i < 5; i++) g.hx(m, -0.11, 0.08 + (i % 2) * 0.03, -0.04 - i * 0.055, -0.025 - i * 0.055, 0.006, 0.009, hex(0x5a4a3a));
      g.arc(m, 0.06, -0.33, 0, 0.035, 0, TAU, 7, 0.006, 0.02, ROT);
    } else {
      mann(z, q, { ...o, li: [-0.17, 1.16, 0.34], re: [0.17, 1.2, 0.34], schlag: { arm: 're', hub: (t) => 0.12 - 0.22 * Math.abs(Math.sin(t * 5)), was: (g, p) => stab(g, p, [0, 0.0, -0.03], [-0.06, -0.06, 0.2], 0.011, PAL.wood[2]) } });
      stab(g, q, [-0.17, 1.16, 0.32], [-0.08, 1.06, 0.52], 0.011, PAL.wood[2]);
      const t = kipp(q.sub(0, 0.78, 0.38), 0.15);
      g.cyl(t, 0, 0, 0, 0.19, 0.19, 0.25, 11, S.fa);
      for (const y of [0, 0.22]) g.cyl(t, 0, y, 0, 0.2, 0.2, 0.035, 11, GOLD, 0, false);
      g.cyl(t, 0, 0.25, 0, 0.18, 0.18, 0.01, 11, LEINEN);
      for (let i = 0; i < 10; i++) stab(g, t, [Math.sin(i * 0.628) * 0.2, i % 2 ? 0.03 : 0.22, Math.cos(i * 0.628) * 0.2], [Math.sin((i + 1) * 0.628) * 0.2, i % 2 ? 0.22 : 0.03, Math.cos((i + 1) * 0.628) * 0.2], 0.008, WEISS, 3);
    }
  }, [0.7, 1.3]),
  // ---------- Feld und Wald ----------
  eigen(STALL + ' mill market zoll', 'esel', 'Esel', GF, 'boden', [1.1, 1.7], [['Mit Körben', 'korb'], ['Mit Strohhut', 'hut'], ['Liegt und döst', 'liegt']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, -0.05, 0, 0.5);
    const { kopf } = esel(g, e, r, a === 'liegt' ? { liegt: 1, hals: [0.3, 0.24], haengt: 1, dreh: 0.12 } : { dreh: a === 'hut' ? 0.12 : 0 });
    if (a === 'korb') {
      klotz(g, e, -0.25, 0.25, 0.99, 1.08, -0.25, 0.2, S.fa);
      for (const s of [-1, 1]) {
        obst(g, e.sub(s * 0.4, 0.58, -0.03), 0.19, 0.34, r, s > 0 ? ROETE[0] : ROETE[2]);
        ast(g, e, [[s * 0.4, 0.92, -0.03, 0.02], [s * 0.2, 1.09, -0.03, 0.02], [0, 1.1, -0.03, 0.02]], 4, LEDER);
      }
      g.cyl({ p: (x, y, w) => kopf.p(x, w - 0.13, y + 0.2), gk: 1 }, 0, 0, 0, 0.088, 0.088, 0.03, 8, LEDER, 0, false);
    } else {
      if (a === 'hut') {
        const h = kipp(kopf.sub(0, 0.12, -0.02), 0.15);
        g.cyl(h, 0, 0, 0, 0.21, 0.2, 0.02, 10, STROH);
        g.cyl(h, 0, 0.02, 0, 0.11, 0.08, 0.1, 9, STROH);
        g.cyl(h, 0, 0.03, 0, 0.113, 0.106, 0.03, 9, S.fa, 0, false);
        kug(g, h, 0.1, 0.06, 0.05, 0.04, 0.04, 0.03, ROT, 6, 3);
      }
      const k = auf(z, 0.2, 0.75, 0, 0.12);
      for (let i = 0; i < 12; i++) HO.heu(g, k.p(r.r(-0.2, 0.2), 0.04, r.r(-0.15, 0.15)), [0, 1, 0], r);
      if (a === 'liegt') huhn(g, e.sub(0, 0.5, -0.2, 0.4), r, 'henne', 0);
    }
  }, [0.7, 1.3]),
  eigen('gutshof stallkoppel almhaus schweinestall huehnerhof', 'buttern', 'Milch und Käse', GF, 'boden', [1.5, 1.6], [['Beim Buttern', 'butter'], ['Käselaibe', 'kaese'], ['Beim Melken', 'melk']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5);
    if (a === 'butter') {
      const q = e.sub(0, 0, 0.12);
      g.mk = T.M.wood;
      g.cyl(q, 0, -0.1, 0, 0.18, 0.13, 0.78, 10, vary(r, S.wc, 0.1));
      g.mk = 0;
      for (const y of [0.06, 0.52]) g.cyl(q, 0, y, 0, 0.178 - y * 0.06, 0.175 - y * 0.06, 0.04, 10, IRON, 0, false);
      g.cyl(q, 0, 0.68, 0, 0.15, 0.13, 0.05, 10, S.tc);
      mann(z, e.sub(0, 0, -0.32), { art: 'kleid', hut: 'haube', c: S.fa, beug: 0.08, re: [0.05, 1.2, 0.38], li: [-0.05, 1.08, 0.38] });
      stab(g, q, [0, 0.7, 0], [0, 1.32, 0.0], 0.018, S.wc);
      const k = auf(z, 0.5, 0.25, 0, 0.12);
      Z.korb(g, k, 0, 0, 0, 0.2, 0.12, r);
      for (let i = 0; i < 4; i++) klotz(g, k.sub(Math.sin(i * 1.57) * 0.08, 0.12, Math.cos(i * 1.57) * 0.08, i), -0.06, 0.06, 0, 0.07, -0.04, 0.04, hex(0xf6dc7a));
      katze(g, auf(z, -0.5, 0.25, 0.8, 0.12), r, 'sitz');
    } else if (a === 'kaese') {
      for (const x of [-0.6, 0.6]) for (const s of [-1, 1]) brett(g, e, x - 0.03, x + 0.03, -0.2, 1.15, s * 0.2 - 0.03, s * 0.2 + 0.03, S.tc);
      for (const y of [0.2, 0.58, 0.96]) {
        brett(g, e, -0.68, 0.68, y, y + 0.035, -0.23, 0.23, vary(r, S.wc, 0.1));
        for (let i = 0; i < 3; i++) {
          const c = r.p([hex(0xe8c04a), hex(0xd89a3a), hex(0xf0dca0), hex(0xb8402e)]),
            h = r.r(0.1, 0.15),
            x = -0.4 + i * 0.4;
          g.cyl(e, x, y + 0.035, 0, 0.16, 0.16, h, 11, c);
          if (r.is(0.35)) g.cyl(e, x + 0.03, y + 0.035 + h, 0, 0.13, 0.13, 0.09, 10, hex(0xf0dca0));
        }
      }
      maus(g, e.sub(0.2, 0.96 + 0.035, 0.16, 0.6), r, 1.1, undefined, 1);
    } else {
      L.vier(g, e.sub(0.0, 0, -0.15, Math.PI / 2), r, { c: r.p([hex(0x8a5a34), hex(0xe8e0d0), hex(0x4a3a30)]), b: hex(0xe8d4c0), L: 0.55, H: 0.78, R: 0.27, hals: [0.16, 0.22], k: 0.13, sn: 0.16, ohr: 0.14, quer: 1, horn: 0.16, bein: 0.05 });
      kug(g, e, -0.22, 0.5, -0.15, 0.13, 0.09, 0.11, hex(0xe8b0a4), 7, 4);
      hocker(z, e.sub(-0.2, 0, 0.62), 0.36);
      mann(z, e.sub(-0.2, -0.09, 0.62, Math.PI), { pose: 'sitz', art: 'kleid', hut: 'haube', c: S.fb, re: [0.1, 0.92, 0.46], li: [-0.1, 0.92, 0.46], nick: 0.2 });
      g.cyl(e, -0.2, 0, 0.0, 0.11, 0.14, 0.2, 9, S.wc);
      g.cyl(e, -0.2, 0.19, 0.0, 0.13, 0.13, 0.012, 9, WEISS);
    }
  }, [0.7, 1.4]),
  eigen('schweinestall gutshof forsthaus koehler', 'ferkel', 'Schweinefamilie', GF, 'boden', [1.7, 1.4], [['Mit Ferkeln', 'ferkel'], ['In der Suhle', 'suhle'], ['Wildschweine', 'wild']], (z) => {
    const { g, r, a } = z,
      wild = a === 'wild',
      c = wild ? hex(0x5a4636) : r.p([hex(0xe0a69a), hex(0xe8b8aa)]),
      o = { c, b: wild ? hex(0x7a6450) : mal(c, 1.12) },
      klein = wild ? { ...o, c: hex(0x9a7048) } : o,
      ferkel = (x, y, b, s, q = {}) => schwein(g, gross(auf(z, x, y, b, 0.1), s), r, { ...klein, ...q });
    if (a === 'suhle') {
      const e = auf(z, 0, 0, 0, 0.5);
      for (const [R, y, k] of [[0.75, -0.015, 0x6a4c34], [0.6, 0.004, 0x5a3e2a]]) dreh(g, e, [[R, y - 0.03], [R * 0.9, y + 0.02], [0, y + 0.02]], 13, vary(r, hex(k), 0.05), { qz: 0.75 });
      schwein(g, e.sub(0, 0.0, 0, 1.2), r, { ...o, liegt: 1 });
      for (let i = 0; i < 6; i++) kug(g, e, r.r(-0.25, 0.25), 0.4 + r() * 0.06, r.r(-0.12, 0.12), 0.08, 0.025, 0.07, hex(0x6a4c34), 6, 2);
      ferkel(0.6, 0.4, -2.2, 0.42);
    } else {
      const { kopf } = schwein(g, auf(z, -0.12, -0.2, 1.25, 0.4), r, o);
      if (wild) for (const s of [-1, 1]) ast(g, kopf, [[s * 0.06, -0.08, 0.15, 0.014], [s * 0.1, -0.04, 0.18, 0.012], [s * 0.1, 0.03, 0.17, 0.003]], 4, WEISS);
      if (wild) for (let i = 0; i < 8; i++) g.leaf(auf(z, -0.12 + Math.sin(1.25) * (i * 0.07 - 0.28), -0.2 + Math.cos(1.25) * (i * 0.07 - 0.28), 0, 0.3).p(0, 0.61, 0), 0.12, [0, 1, 0], mal(c, 0.7), K.solid);
      ferkel(0.45, 0.28, -1.9, 0.4);
      ferkel(-0.02, 0.42, 1.5, 0.36, { schritt: 0.1 });
    }
    gras(z, 7, 0.7);
  }, [0.7, 1.4]),
  eigen('stallkoppel gutshof falknerei barn heuschober', 'stallzeug', 'Stallzeug', GF, 'boden', [1.5, 1.3], [['Sattel auf dem Bock', 'sattel'], ['Striegeln', 'striegel'], ['Futterkammer', 'futter']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5);
    if (a === 'sattel') {
      for (const x of [-0.4, 0.4]) for (const s of [-1, 1]) balken(g, e, [x, -0.2, s * 0.3], [x, 0.85, s * 0.03], 0.055, 0.055, S.tc);
      ast(g, e, [[-0.55, 0.86, 0, 0.08], [0.55, 0.86, 0, 0.08]], 8, S.wc);
      const q = e.sub(0, 0, 0, Math.PI / 2);
      for (const s of [-1, 1]) {
        g.hex8([q.p(s * 0.02, 0.96, -0.24), q.p(s * 0.02, 0.96, 0.24), q.p(s * 0.24, 0.6, 0.2), q.p(s * 0.24, 0.6, -0.2), q.p(s * 0.05, 0.99, -0.24), q.p(s * 0.05, 0.99, 0.24), q.p(s * 0.27, 0.6, 0.2), q.p(s * 0.27, 0.6, -0.2)], S.fa);
        ast(g, q, [[s * 0.16, 0.88, 0.02, 0.018], [s * 0.27, 0.5, 0.05, 0.015]], 4, LEDER);
        g.arc({ at: (u, v, o) => q.p(s * 0.27 + o, 0.42 + v, 0.05 + u) }, 0, 0, 0.055, 0.075, 0, TAU, 7, -0.02, 0.02, IRON);
      }
      ast(g, q, [[0, 1.09, -0.23, 0.1, 0.05], [0, 1.02, -0.12, 0.13, 0.05], [0, 1.01, 0.08, 0.11, 0.045], [0, 1.1, 0.2, 0.04]], 8, LEDER);
      Z.korb(g, e.sub(0.05, 0, 0.45), 0, 0, 0, 0.18, 0.14, r);
      for (let i = 0; i < 5; i++) ast(g, e, [[0.05 + Math.sin(i * 1.3) * 0.08, 0.17, 0.45 + Math.cos(i * 1.3) * 0.08, 0.025], [0.05 + Math.sin(i * 1.3) * 0.15, 0.21, 0.45 + Math.cos(i * 1.3) * 0.14, 0.004]], 5, hex(0xe0782a));
    } else if (a === 'striegel') {
      const { y } = L.vier(g, e.sub(0.05, 0, -0.15, Math.PI / 2), r, { c: r.p([hex(0x8a5230), hex(0xb08a60), hex(0x4a3a32)]), b: hex(0xc8a888), L: 0.42, H: 0.66, R: 0.21, hals: [0.42, 0.2], k: 0.1, sn: 0.17, ohr: 0.1, nick: 0.7, bein: 0.045 });
      for (let i = 0; i < 6; i++) g.leaf(e.p(0.45 + i * 0.035, y + 0.24 + i * 0.05, -0.15), 0.18, [0, 1, 0], hex(0x3a2a22), K.solid); // Mähne
      kind(z, e.sub(-0.15, 0, 0.42, Math.PI), 0.72, { c: S.fa, hut: 'kappe', re: [0.2, 1.3, 0.36], li: [-0.24, 1.2, 0.36], schlag: { arm: 're', hub: (t) => 0.22 * Math.sin(t * 2.2), was: (g, q) => klotz(g, q, -0.05, 0.05, -0.035, 0.035, 0.03, 0.08, PAL.wood[2]) } });
      const k = auf(z, 0.55, 0.4, 0, 0.1);
      g.cyl(k, 0, 0, 0, 0.12, 0.15, 0.24, 9, S.wc);
      g.cyl(k, 0, 0.23, 0, 0.14, 0.14, 0.01, 9, hex(0x6a9aa8));
    } else {
      brett(g, e, -0.55, 0.55, -0.1, 0.62, -0.25, 0.22, vary(r, S.wc, 0.08));
      const d = kipp(e.sub(0, 0.62, -0.25), 0.35);
      brett(g, d, -0.57, 0.57, 0, 0.5, -0.04, 0, S.wc);
      for (const x of [-0.18, 0.18]) klotz(g, e, x - 0.012, x + 0.012, 0, 0.625, 0.215, 0.23, DARK);
      for (let i = 0; i < 3; i++) kug(g, e, -0.36 + i * 0.36, 0.59, -0.02, 0.17, 0.09, 0.17, [hex(0xdcc07a), hex(0xb8864a), hex(0xe8d8a8)][i], 8, 3);
      const q = neige(kipp(e.sub(0.36, 0.63, 0), -0.5), 0.3);
      klotz(g, q, -0.06, 0.06, 0, 0.13, -0.03, 0.03, KUPFER);
      stab(g, q, [0, 0.13, 0], [0, 0.26, 0], 0.014, S.wc);
      mini.sack(g, gross(auf(z, -0.45, 0.45, 0.3, 0.12), 0.75), r);
      huhn(g, auf(z, 0.25, 0.5, 2.4, 0.12), r, 'henne');
      maus(g, e.sub(-0.12, 0.62, 0.17, 0.3), r, 1);
    }
  }, [0.7, 1.4]),
  eigen('obstwiese bauerngarten gutshof market zLaube kelter', 'ernte', 'Obsternte', GF, 'boden', [1.6, 1.8], [['Pflückerin', 'pflueck'], ['Volle Kiepen', 'kiepe'], ['Apfelpresse', 'presse']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5),
      apfel = (x, y, w, q = e) => kug(g, q, x, y, w, 0.045, 0.043, 0.045, vary(r, r.p(ROETE), 0.1), 5, 3);
    if (a === 'pflueck') {
      // Stehleiter
      const y1 = 1.5;
      for (const s of [-1, 1]) {
        stab(g, e, [s * 0.26, -0.15, 0.32], [s * 0.13, y1, 0], 0.026, S.wc);
        stab(g, e, [s * 0.3, -0.15, -0.5], [0, y1, -0.05], 0.024, S.wc, 4);
      }
      for (let i = 0; i < 5; i++) {
        const t = 0.15 + i * 0.18;
        brett(g, e, -0.26 + t * 0.12, 0.26 - t * 0.12, -0.15 + t * 1.65, -0.11 + t * 1.65, 0.32 - t * 0.32 - 0.04, 0.32 - t * 0.32 + 0.04, S.wc);
      }
      const q = e.sub(0, 0.44, 0.24, Math.PI);
      mann(z, q, { art: 'kleid', hut: 'haube', c: S.fa, li: [-0.3, 1.0, 0.18], re: [0.26, 1.72, 0.16] });
      kug(g, q, 0.27, 1.79, 0.18, 0.05, 0.05, 0.05, ROT, 6, 4);
      Z.korb(g, q.sub(-0.32, 0.72, 0.2), 0, 0, 0, 0.17, 0.16, r);
      for (let i = 0; i < 6; i++) apfel(-0.32 + Math.sin(i) * 0.08, 0.89, 0.2 + Math.cos(i) * 0.08, q);
      for (let i = 0; i < 5; i++) apfel(r.r(-0.6, 0.6), 0.04, r.r(0.4, 0.7));
    } else if (a === 'kiepe') {
      for (const [x, y, R, h, c] of [[-0.45, -0.05, 0.28, 0.5, ROETE[0]], [0.18, -0.12, 0.3, 0.42, ROETE[2]], [0.5, 0.3, 0.2, 0.25, hex(0x5a3a6a)]]) obst(g, auf(z, x, y, 0, 0.18), R, h, r, c);
      const q = auf(z, -0.12, 0.45, 0.3, 0.15);
      kug(g, q, 0, 0.13, 0, 0.2, 0.14, 0.2, hex(0xd87a2a), 9, 5);
      ast(g, q, [[0, 0.25, 0, 0.025], [0.02, 0.33, 0.01, 0.016]], 5, hex(0x5a6a3a));
      gras(z, 5, 0.6);
    } else {
      g.cyl(e, 0, -0.1, 0, 0.42, 0.42, 0.34, 13, S.wc);
      g.cyl(e, 0, 0.24, 0, 0.44, 0.44, 0.06, 13, S.tc);
      for (let i = 0; i < 13; i++) brett(g, e.sub(0, 0, 0, i * 0.4833), -0.055, 0.055, 0.3, 0.75, 0.25, 0.28, vary(r, S.wc, 0.12));
      for (const y of [0.38, 0.62]) g.cyl(e, 0, y, 0, 0.292, 0.292, 0.04, 13, IRON, 0, false);
      for (let i = 0; i < 9; i++) apfel(Math.sin(i * 2.4) * 0.075 * Math.sqrt(i), 0.72, Math.cos(i * 2.4) * 0.075 * Math.sqrt(i));
      for (const s of [-1, 1]) brett(g, e, s * 0.42 - 0.045, s * 0.42 + 0.045, 0, 1.4, -0.045, 0.045, S.tc);
      brett(g, e, -0.52, 0.52, 1.3, 1.43, -0.07, 0.07, S.tc);
      stab(g, e, [0, 0.85, 0], [0, 1.55, 0], 0.035, IRON, 6);
      g.cyl(e, 0, 0.82, 0, 0.21, 0.21, 0.06, 10, S.tc);
      stab(g, e, [-0.42, 1.55, 0.05], [0.42, 1.55, -0.05], 0.024, S.wc);
      const k = auf(z, 0.05, 0.58, 0, 0.1);
      ast(g, e, [[0.05, 0.27, 0.4, 0.03, 0.02], [0.05, 0.25, 0.56, 0.03, 0.02]], 5, S.wc);
      ast(g, e, [[0.05, 0.25, 0.56, 0.012], [0.05, 0.12, 0.58, 0.01]], 4, hex(0xe0a83a));
      g.cyl(k, 0, 0, 0, 0.13, 0.16, 0.18, 9, S.wc);
      g.cyl(k, 0, 0.17, 0, 0.15, 0.15, 0.01, 9, hex(0xe0a83a));
    }
  }, [0.7, 1.4]),
  eigen('imkerei obstwiese bauerngarten forsthaus zLinde', 'honig', 'Honig', GF, 'boden', [1.4, 1.4], [['Honigtöpfe', 'topf'], ['Bär nascht', 'baer'], ['Imkerin', 'imker']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45),
      HON = hex(0xe8a020),
      topf = (q, s, voll) => {
        const f = gross(q, s);
        dreh(g, f, [[0.09, 0], [0.13, 0.07], [0.12, 0.17], [0.09, 0.2], [0.105, 0.225], [0.08, 0.215]], 9, hex(0xc89a5a));
        voll ? kug(g, f, 0, 0.215, 0, 0.085, 0.02, 0.085, HON, 8, 2) : g.cyl(f, 0, 0.215, 0, 0.13, 0.11, 0.03, 9, S.fa);
        for (let i = 0; i < 2; i++) ast(g, f, [[Math.sin(i * 2) * 0.1, 0.225, Math.cos(i * 2) * 0.1, 0.02], [Math.sin(i * 2) * 0.135, 0.13 - i * 0.03, Math.cos(i * 2) * 0.135, 0.02], [Math.sin(i * 2) * 0.14, 0.09 - i * 0.03, Math.cos(i * 2) * 0.14, 0.006]], 4, HON);
      },
      bienen = (q, n) => {
        for (let i = 0; i < n; i++) {
          const p = q.sub(r.r(-0.4, 0.4), r.r(0, 0.4), r.r(-0.3, 0.3), r() * 6);
          kug(g, p, 0, 0, 0, 0.013, 0.012, 0.02, GOLD, 4, 2);
          kug(g, p, 0, 0.012, 0, 0.026, 0.003, 0.009, WEISS, 4, 2);
        }
      };
    if (a === 'topf') {
      tisch(z, e, 1.05, 0.5, 0.6);
      for (let i = 0; i < 4; i++) topf(e.sub(-0.36 + i * 0.24, 0.6, -0.08, i), 1 - (i % 2) * 0.2, i === 1);
      klotz(g, e, 0.0, 0.3, 0.6, 0.615, 0.08, 0.22, S.wc);
      klotz(g, e, 0.03, 0.27, 0.615, 0.66, 0.1, 0.2, HON); // Wabe
      for (let i = 0; i < 5; i++) for (const k of [0, 1]) g.cyl(e, 0.055 + i * 0.046, 0.66, 0.125 + k * 0.045, 0.018, 0.018, 0.004, 6, hex(0xb8701a));
      stab(g, e, [-0.12, 0.8, -0.08], [-0.05, 1.0, 0.0], 0.01, S.wc);
      bienen(e.sub(0, 0.9, 0), 6);
    } else if (a === 'baer') {
      const F = hex(0x6a4428),
        q = e;
      ast(g, q, [[0, 0.02, -0.05, 0.2], [0, 0.2, -0.04, 0.29, 0.27], [0, 0.45, -0.02, 0.25, 0.23], [0, 0.65, 0.02, 0.15]], 10, () => vary(r, F, 0.07));
      kug(g, q, 0, 0.32, 0.17, 0.17, 0.2, 0.08, hex(0x9a7048), 8, 4);
      kug(g, q, 0, 0.82, 0.07, 0.19, 0.175, 0.175, F, 9, 6);
      ast(g, q, [[0, 0.79, 0.18, 0.1, 0.085], [0, 0.77, 0.29, 0.06, 0.05], [0, 0.77, 0.33, 0.02]], 7, hex(0xb08a5c));
      kug(g, q, 0, 0.805, 0.32, 0.03, 0.022, 0.02, DARK, 5, 3);
      for (const s of [-1, 1]) {
        kug(g, q, s * 0.15, 0.96, 0.03, 0.065, 0.065, 0.035, F, 7, 4);
        kug(g, q, s * 0.07, 0.87, 0.225, 0.018, 0.02, 0.014, DARK, 5, 3);
        ast(g, q, [[s * 0.14, 0.14, 0.05, 0.12], [s * 0.24, 0.12, 0.28, 0.1], [s * 0.26, 0.14, 0.4, 0.1, 0.11], [s * 0.26, 0.15, 0.45, 0.05]], 7, F);
        ast(g, q, [[s * 0.2, 0.58, 0.04, 0.09], [s * 0.27, 0.42, 0.2, 0.08], [s * 0.13, 0.42, 0.36, 0.075]], 6, F);
      }
      topf(q.sub(0, 0.24, 0.42), 1.15, 1);
      kug(g, q, 0.05, 0.74, 0.31, 0.03, 0.02, 0.015, HON, 5, 3);
      bienen(q.sub(0, 1.0, 0.1), 5);
    } else {
      bienenkorb(g, e.sub(0.36, 0, 0.1), 0.95, r, 1);
      mann(z, e.sub(-0.3, 0, 0, 0.9), { art: 'kutte', c: LEINEN, hut: 'stroh', re: [0.2, 1.12, 0.38], li: [-0.24, 1.05, 0.32] });
      dreh(g, e.sub(-0.3, 0, 0, 0.9), [[0.2, 1.67], [0.19, 1.5], [0.14, 1.42]].reverse(), 10, hex(0x8a8478)); // Schleier
      topf(e.sub(-0.3, 0, 0, 0.9).sub(-0.04, 1.02, 0.4), 0.8, 1);
      bienen(e.sub(0.2, 1.0, 0.1), 7);
    }
  }, [0.7, 1.5]),
  eigen('hexenhaus alchemie pilzhaus stelzenhaus moat', 'hexenkram', 'Hexenkram', GF, 'boden', [1.4, 1.4], [['Hut und Besen', 'hut'], ['Kröten im Kreis', 'kroete'], ['Hexe rührt', 'hexe']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45),
      LILA = hex(0x4a2f6a),
      besen = (q, h = 1.25) => {
        stab(g, q, [0, 0.3, 0], [0, h, 0], 0.018, hex(0x6b5138));
        ast(g, q, [[0, 0.38, 0, 0.03], [0, 0.3, 0, 0.06], [0, 0.05, 0, 0.12], [0, 0, 0, 0.1]], 8, () => vary(r, hex(0x8a6a3a), 0.2));
        g.cyl(q, 0, 0.31, 0, 0.065, 0.045, 0.04, 8, ROT, 0, false);
      },
      kroete = (q, s) => {
        const f = gross(q, s),
          c = vary(r, hex(0x6a8a3a), 0.15);
        ast(g, f, [[0, 0.04, -0.13, 0.03], [0, 0.07, -0.05, 0.095, 0.075], [0, 0.095, 0.04, 0.085, 0.06], [0, 0.09, 0.11, 0.05, 0.03]], 7, c);
        for (const x of [-1, 1]) {
          kug(g, f, x * 0.045, 0.15, 0.05, 0.026, 0.026, 0.024, GOLD, 5, 3);
          kug(g, f, x * 0.047, 0.152, 0.07, 0.012, 0.014, 0.01, DARK, 4, 2);
          kug(g, f, x * 0.1, 0.03, -0.05, 0.035, 0.03, 0.06, mal(c, 0.85), 5, 3);
          stab(g, f, [x * 0.06, 0.05, 0.07], [x * 0.09, 0.005, 0.1], 0.014, mal(c, 0.85), 4);
        }
      };
    if (a === 'hut') {
      const q = auf(z, -0.05, 0, 0, 0.2);
      g.cyl(q, 0, -0.1, 0, 0.26, 0.23, 0.5, 10, hex(0x5a4838));
      g.cyl(q, 0, 0.4, 0, 0.21, 0.21, 0.01, 10, hex(0xb89a6a));
      const h = q.sub(0, 0.41, 0);
      g.cyl(h, 0, 0, 0, 0.25, 0.24, 0.02, 12, LILA);
      ast(g, h, [[0, 0.01, 0, 0.14], [0.01, 0.16, 0, 0.095], [0.05, 0.3, -0.02, 0.05], [0.14, 0.37, -0.03, 0.025], [0.2, 0.33, -0.03, 0.005]], 9, LILA);
      g.cyl(h, 0, 0.03, 0, 0.142, 0.13, 0.045, 10, GOLD, 0, false);
      besen(kipp(neige(auf(z, 0.42, 0.1, 0.4, 0.15), 0.28), 0.12));
      katze(g, auf(z, -0.5, 0.32, 0.5, 0.12), r, 'sitz', 1);
      kerze(g, auf(z, 0.22, 0.42, 0, 0.05), 0, 0, 0, 0.16, 0.035);
      kerze(g, auf(z, 0.32, 0.5, 0, 0.05), 0, 0, 0, 0.1, 0.035);
      lampe(g, e.p(0.25, 0.35, 0.45), 1.8);
    } else if (a === 'kroete') {
      for (let i = 0; i < 9; i++) pilz(g, auf(z, Math.sin(i * 0.7) * 0.52, Math.cos(i * 0.7) * 0.48, 0, 0.05), 0, 0, 0, r.r(1, 1.7), r.p([ROT, hex(0xb05ac8), hex(0xe0a040)]), r);
      for (let i = 0; i < 3; i++) kroete(auf(z, Math.sin(i * 2.1 + 0.4) * 0.27, Math.cos(i * 2.1 + 0.4) * 0.25, i * 2.1 + 0.4 + Math.PI, 0.1), 1.15);
      kug(g, e, 0, 0.13, 0, 0.1, 0.1, 0.1, hex(0x5ad0a0), 8, 6, K.fire); // Kugel
      g.cyl(e, 0, 0, 0, 0.09, 0.06, 0.05, 8, GOLD);
      lampe(g, e.p(0, 0.3, 0), 2.2);
    } else {
      const q = e.sub(0.12, 0, 0.25),
        gr = hex(0x6ae07a);
      dreh(g, q, [[0.12, 0.13], [0.3, 0.2], [0.36, 0.4], [0.3, 0.58], [0.34, 0.63], [0.28, 0.6]], 12, hex(0x2c2c30));
      g.cyl(q, 0, 0.55, 0, 0.29, 0.29, 0.02, 11, mal(gr, 0.6), K.fire);
      for (let i = 0; i < 7; i++) kug(g, q, Math.sin(i * 2.4) * 0.1 * Math.sqrt(i), 0.58 + (i % 3) * 0.03, Math.cos(i * 2.4) * 0.1 * Math.sqrt(i), 0.04, 0.04, 0.04, gr, 6, 3, K.fire);
      for (let i = 0; i < 6; i++) stab(g, q, [Math.sin(i) * 0.05, 0.05, Math.cos(i) * 0.05], [Math.sin(i * 1.05) * 0.36, 0.02, Math.cos(i * 1.05) * 0.36], 0.035, hex(0x4a3526), 5);
      flamme(g, q, 0, 0.08, 0, 0.22, r, 8);
      lampe(g, q.p(0, 0.7, 0), 2.6);
      mann(z, e.sub(0.12, 0, -0.42), { art: 'robe', c: LILA, hut: 'spitz', haar: hex(0xb8b0a8), re: [0.14, 1.12, 0.42], li: [-0.12, 1.22, 0.4], beug: 0.08 });
      stab(g, e, [0.1, 1.3, 0.05], [0.18, 0.55, 0.3], 0.02, S.wc);
      kroete(auf(z, -0.48, 0.32, 0.6, 0.1), 1.1);
    }
  }, [0.7, 1.5]),
  eigen('pilzhaus hexenhaus baumhaus stelzenhaus einsiedel steinkreis', 'leuchtpilz', 'Leuchtpilze', GF, 'boden', [1.3, 1.2], [['Blaue Hüte', 'blau'], ['Riesenpilz mit Tür', 'tuer'], ['Fliegenpilze', 'fliegen']], (z) => {
    const { g, r, a } = z,
      p1 = (q, s, c, k, tupf) => {
        const f = gross(q, s);
        ast(g, f, [[0, -0.05, 0, 0.1], [0.01, 0.15, 0, 0.065], [0, 0.42, 0, 0.055]], 7, hex(0xeee4cc));
        dreh(g, f, [[0.05, 0.38], [0.27, 0.36], [0.27, 0.42], [0.2, 0.54], [0.08, 0.61], [0, 0.62]], 11, (i) => (i < 1 ? hex(0xf0e4cc) : vary(r, c, 0.06)), { k });
        if (tupf) for (let i = 0; i < 8; i++) kug(g, f, Math.sin(i * 2.4) * (0.08 + 0.022 * i), 0.595 - i * 0.022, Math.cos(i * 2.4) * (0.08 + 0.022 * i), 0.034, 0.02, 0.034, WEISS, 5, 2);
      };
    if (a === 'blau') {
      const n = 6;
      for (let i = 0; i < n; i++) p1(auf(z, Math.sin(i * 2.4) * 0.19 * Math.sqrt(i), Math.cos(i * 2.4) * 0.19 * Math.sqrt(i), i, 0.08), [1.5, 0.95, 0.7, 1.1, 0.55, 0.75][i], mal([hex(0x3a9ae0), hex(0x40c8d8), hex(0x6a70e8)][i % 3], 0.34), K.fire);
      lampe(g, auf(z, 0, 0).p(0, 1, 0.3), 3);
    } else if (a === 'tuer') {
      const q = auf(z, 0, 0, 0, 0.3),
        f = gross(q, 2.1);
      ast(g, f, [[0, -0.05, 0, 0.17], [0, 0.12, 0, 0.14], [0, 0.42, 0, 0.1]], 10, hex(0xeee4cc));
      dreh(g, f, [[0.08, 0.36], [0.31, 0.33], [0.3, 0.4], [0.2, 0.53], [0.08, 0.6], [0, 0.61]], 13, (i) => (i < 1 ? hex(0xf0e4cc) : vary(r, hex(0xb8452e), 0.06)));
      for (let i = 0; i < 9; i++) kug(g, f, Math.sin(i * 2.4) * (0.08 + 0.024 * i), 0.59 - i * 0.022, Math.cos(i * 2.4) * (0.08 + 0.024 * i), 0.036, 0.022, 0.036, WEISS, 5, 2);
      const m = { at: (u, v, o) => q.p(u, v, 0.27 + o - v * 0.12) };
      T.holz(g, () => (g.hx(m, -0.1, 0.1, 0, 0.26, 0, 0.05, hex(0x6b4528)), g.arc(m, 0, 0.26, 0, 0.1, 0, Math.PI, 6, 0, 0.05, hex(0x6b4528))));
      g.arc(m, 0, 0.26, 0.1, 0.135, 0, Math.PI, 7, 0, 0.065, hex(0xb8a888));
      kug(g, q, 0.06, 0.16, 0.31, 0.015, 0.015, 0.015, GOLD, 5, 3);
      const w = { at: (u, v, o) => q.p(u, 0.62 + v, 0.235 + o) };
      g.arc(w, 0, 0, 0, 0.075, 0, TAU, 9, -0.03, 0.025, LICHT, K.glow);
      g.arc(w, 0, 0, 0.07, 0.095, 0, TAU, 9, -0.03, 0.04, hex(0x6b4528));
      maus(g, auf(z, 0.3, 0.45, 0.4, 0.05), r, 1.4, undefined, 1);
      p1(auf(z, -0.45, 0.1, 0, 0.1), 0.7, hex(0xb8452e), 0, 1);
      lampe(g, q.p(0, 0.6, 0.5), 2);
    } else for (let i = 0; i < 5; i++) p1(auf(z, Math.sin(i * 2.4 + 1) * 0.21 * Math.sqrt(i), Math.cos(i * 2.4 + 1) * 0.21 * Math.sqrt(i), i, 0.08), [1.35, 0.8, 1.0, 0.5, 0.65][i], hex(0xc8382e), 0, 1);
    gras(z, 7, 0.5);
  }, [0.6, 2]),
  eigen('forsthaus falknerei baumhaus einsiedel obstwiese moat', 'futterkrippe', 'Wild am Futter', GF, 'boden', [1.8, 1.6], [['Rehe', 'reh'], ['Fuchs', 'fuchs'], ['Eulenbaum', 'eule']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5),
      rinde = hex(0x6b5a48);
    if (a === 'reh') {
      const q = e.sub(-0.4, 0, -0.1);
      for (const x of [-0.35, 0.35]) for (const s of [-1, 1]) balken(g, q, [x, -0.2, s * 0.22], [x, 0.5, -s * 0.12], 0.045, 0.045, S.tc);
      for (const s of [-1, 1]) {
        stab(g, q, [-0.42, 0.5, s * 0.14], [0.42, 0.5, s * 0.14], 0.02, S.wc, 4);
        for (let i = 0; i < 6; i++) stab(g, q, [-0.35 + i * 0.14, 0.2, s * 0.02], [-0.35 + i * 0.14, 0.5, s * 0.14], 0.012, S.wc, 3);
      }
      for (let i = 0; i < 26; i++) HO.heu(g, q.p(r.r(-0.35, 0.35), r.r(0.35, 0.55), r.r(-0.1, 0.1)), [0, 1, 0], r);
      L.reh(g, e.sub(0.5, 0, 0.1, -1.7), r, { hals: [0.1, 0.32], nick: 0.8 });
      L.reh(g, gross(auf(z, 0.05, 0.6, 1.9, 0.2), 0.62), r, {});
    } else if (a === 'fuchs') {
      ast(g, e, [[-0.65, 0.17, -0.1, 0.17], [0, 0.2, -0.12, 0.18], [0.6, 0.17, -0.15, 0.15]], 9, () => vary(r, rinde, 0.12));
      kug(g, e, 0.61, 0.17, -0.15, 0.012, 0.13, 0.13, hex(0xc8a878), 7, 4);
      L.fuchs(g, e.sub(0.05, 0.36, -0.12, 1.2), r, { dreh: 0.12 });
      L.fuchs(g, gross(auf(z, 0.25, 0.38, -0.9, 0.12), 0.68), r, { liegt: 1 });
      for (let i = 0; i < 3; i++) pilz(g, auf(z, -0.5 + i * 0.1, 0.25 + (i % 2) * 0.1, 0, 0.05), 0, 0, 0, 1.1, hex(0xb07a4a), r);
    } else {
      ast(g, e, [[0, -0.1, 0, 0.28], [0, 0.25, 0, 0.2], [0.03, 0.8, 0, 0.17], [0.0, 1.25, 0.02, 0.15], [0.02, 1.42, 0, 0.17, 0.13]], 9, () => vary(r, rinde, 0.1));
      g.cyl(e, 0.02, 1.41, 0, 0.1, 0.1, 0.02, 7, DARK);
      ast(g, e, [[0.08, 0.95, 0.03, 0.07], [0.42, 1.12, 0.12, 0.05], [0.68, 1.2, 0.16, 0.025]], 6, rinde);
      g.arc({ at: (u, v, o) => e.p(0.01 + u, 0.82 + v, 0.15 + o) }, 0, 0, 0, 0.09, 0, TAU, 9, 0, 0.025, hex(0x1c1410));
      eule(g, e, 0.45, 1.16, 0.13, 0.26, hex(0x9a7a54), r);
      eule(g, e, 0.01, 0.76, 0.12, 0.15, hex(0xe8dcc8), r);
      for (let i = 0; i < 10; i++) g.leaf(e.p(0.68 + r.r(-0.08, 0.08), 1.22 + r.r(-0.05, 0.08), 0.16 + r.r(-0.08, 0.08)), 0.16, [0, 1, 0], vary(r, LEAF, 0.2));
    }
    gras(z, 8, 0.7);
  }, [0.7, 1.4]),
  eigen('huehnerhof taubenturm zTauben moat terr market zSitz', 'fuettern', 'Füttern', GF, 'boden', [1.7, 1.7], [['Hühner', 'huhn'], ['Tauben', 'taube'], ['Enten', 'ente']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5),
      w = a === 'huhn';
    w
      ? kind(z, e.sub(-0.1, 0, -0.4), 0.78, { art: 'kleid', hut: 'haube', c: S.fa, li: [-0.2, 1.0, 0.24], re: [0.3, 1.15, 0.36], nick: 0.2, schlag: { arm: 're', hub: (t) => 0.3 * Math.sin(t * 1.8) } })
      : (T.H(g, { at: (u, v, o) => auf(z, 0, -0.42, 0, 0.3).p(u, v, o) }, -0.45, 0.45, 0.4, 0.46, -0.18, 0.16, S.wc),
        [-0.36, 0.36].forEach((x) => brett(g, auf(z, 0, -0.42, 0, 0.3), x - 0.04, x + 0.04, -0.15, 0.4, -0.14, 0.12, S.tc)),
        mann(z, e.sub(0, 0, -0.42), { pose: 'sitz', art: a === 'taube' ? 'robe' : 'kleid', c: a === 'taube' ? S.fb : S.fa, hut: a === 'taube' ? 'feder' : 'haube', haar: hex(0xc8c0b4), bart: a === 'taube', re: [0.24, 1.1, 0.44], li: [-0.16, 1.02, 0.3], nick: 0.25 }));
    for (let i = 0; i < 14; i++) klotz(g, auf(z, r.r(-0.45, 0.45), r.r(0.25, 0.7), 0, 0.02), -0.012, 0.012, 0, 0.012, -0.012, 0.012, GOLD);
    if (w) {
      Z.korb(g, e.sub(-0.26, 0.68, -0.2), 0, 0, 0, 0.12, 0.1, r);
      huhn(g, auf(z, -0.42, 0.35, 1.8, 0.12), r, 'henne', 1);
      huhn(g, auf(z, 0.42, 0.42, -2.2, 0.12), r, 'henne', 0);
    } else if (a === 'taube')
      for (let i = 0; i < 5; i++) {
        const q = gross(auf(z, [-0.42, -0.1, 0.24, 0.5, 0.08][i], [0.4, 0.62, 0.35, 0.6, 0.85][i], [1.6, 0.4, -1.4, -2, 3][i], 0.1), 1),
          c = vary(r, i % 3 ? hex(0x9aa4b4) : WEISS, 0.1),
          p = i % 2;
        ast(g, q, [[0, 0.07, -0.17, 0.02, 0.006], [0, 0.08, -0.06, 0.045], [0, 0.09, 0.03, 0.055], [0, p ? 0.07 : 0.16, 0.09, 0.028], [0, p ? 0.05 : 0.195, 0.12, 0.032], [0, p ? 0.03 : 0.19, 0.17, 0.005]], 6, (k) => (k === 2 ? mixc(c, hex(0x4a8a7a), 0.5) : c));
        for (const s of [-1, 1]) stab(g, q, [s * 0.02, 0, 0.02], [s * 0.02, 0.05, 0.01], 0.006, hex(0xc86a5a), 3);
      }
    else {
      ente(g, auf(z, -0.35, 0.35, 0.9, 0.12), r, 1, 'erpel');
      for (let i = 0; i < 3; i++) ente(g, auf(z, 0.02 + i * 0.18, 0.45 + (i % 2) * 0.12, -1.6, 0.06), r, 0.5, 'kueken');
    }
  }, [0.7, 1.4]),
  eigen('bauerngarten irrgarten terr zLaube zBlumen apotheke gutshof', 'gaertnern', 'Gartenarbeit', GF, 'boden', [1.5, 1.5], [['Gärtnerin gießt', 'giess'], ['Schnitthecke', 'buchs'], ['Schubkarre voll Blumen', 'karre']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45);
    if (a === 'giess') {
      const k = auf(z, 0.35, 0.42, 0, 0.3);
      kug(g, k, 0, 0.0, 0, 0.42, 0.05, 0.28, hex(0x4a3424), 10, 3);
      for (let i = 0; i < 9; i++) {
        const x = -0.28 + (i % 5) * 0.14,
          y = i > 4 ? 0.1 : -0.1,
          c = r.p([S.bl, S.bl2, ...FLOWERS]);
        stab(g, k, [x, 0, y], [x, 0.2, y], 0.01, LEAF, 3);
        for (let j = 0; j < 3; j++) g.leaf(k.p(x, 0.23, y), 0.13, [Math.sin(j * 2), 1, Math.cos(j * 2)], vary(r, c, 0.12));
        g.leaf(k.p(x, 0.1, y), 0.16, [0, 1, 0], vary(r, LEAF, 0.2));
      }
      mann(z, e.sub(-0.15, 0, -0.35, 0.5), { art: 'kleid', hut: 'stroh', c: S.fa, beug: 0.12, re: [0.16, 1.02, 0.4], li: [-0.14, 1.06, 0.36] });
      const q = kipp(e.sub(-0.15, 0, -0.35, 0.5).sub(0.04, 0.72, 0.62), -0.4);
      g.cyl(q, 0, 0, 0, 0.1, 0.085, 0.2, 9, KUPFER);
      stab(g, q, [0, 0.06, 0.08], [0, 0.2, 0.27], 0.016, KUPFER);
      g.cyl(rahm((x, y, w) => q.p(x, 0.2 + y * 0.7 - w * 0.6, 0.27 + y * 0.7 + w * 0.6)), 0, 0, 0, 0.02, 0.045, 0.04, 7, KUPFER);
      g.arc({ at: (u, v, o) => q.p(o, 0.16 + v, -0.05 + u) }, 0, 0, 0.09, 0.11, 0.4, 3.6, 7, -0.012, 0.012, KUPFER);
      for (let i = 0; i < 6; i++) stab(g, q, [r.r(-0.03, 0.03), 0.2 - i * 0.02, 0.32 + i * 0.025], [r.r(-0.05, 0.05), 0.12 - i * 0.06, 0.36 + i * 0.025], 0.004, hex(0xbfe0ea), 3);
    } else if (a === 'buchs') {
      // Kübel mit geschnittenem Hasen oder Kugeln
      const c = () => vary(r, hex(0x3f7a3a), 0.12);
      g.cyl(e, 0, -0.1, 0, 0.3, 0.36, 0.45, 9, S.pt);
      g.cyl(e, 0, 0.3, 0, 0.375, 0.375, 0.06, 9, mal(S.pt, 0.7), 0, false);
      g.cyl(e, 0, 0.33, 0, 0.34, 0.34, 0.01, 9, hex(0x3a2a1c));
      const q = e.sub(0, 0.32, 0, 0.5);
      ast(g, q, [[0, 0, -0.05, 0.15], [0, 0.2, -0.06, 0.24, 0.27], [0, 0.48, 0, 0.19, 0.2], [0, 0.68, 0.07, 0.12], [0, 0.82, 0.12, 0.15, 0.17], [0, 0.96, 0.12, 0.09]], 10, c);
      for (const s of [-1, 1]) ast(g, q, [[s * 0.06, 0.93, 0.09, 0.05], [s * 0.1, 1.15, 0.04, 0.065, 0.035], [s * 0.12, 1.36, -0.02, 0.012]], 6, c), kug(g, q, s * 0.13, 0.1, 0.18, 0.08, 0.08, 0.12, c(), 6, 4);
      kug(g, q, 0, 0.18, -0.32, 0.1, 0.1, 0.1, c(), 6, 4);
      for (let i = 0; i < 60; i++) {
        const t = r(),
          b = r() * TAU,
          R = [0.25, 0.27, 0.2, 0.15, 0.17][(t * 5) | 0];
        g.leaf(q.p(Math.sin(b) * R, 0.1 + t * 0.85, Math.cos(b) * R + (t > 0.7 ? 0.1 : -0.03)), 0.09, [Math.sin(b), 0.3, Math.cos(b)], vary(r, hex(0x4a8a42), 0.2));
      }
      const k = kipp(auf(z, 0.5, 0.3, 0.5, 0.1), 1.2);
      for (const s of [-1, 1]) g.hq(boxMap(k), s * 0.05 - 0.02, s * 0.05 + 0.02, -0.012, 0.012, 0.05, 0.45, -0.006, 0.006, STAHL), stab(g, k, [-s * 0.01, 0.05, 0], [-s * 0.09, -0.25, 0], 0.015, S.wc);
    } else {
      HO.schubkarre(g, gross(e, 1.15), r, 0);
      Z.busch(g, e.p(0, 0.72, 0.1), 0.3, r, { n: 40, b: 26, cs: [S.bl, S.bl2, ...FLOWERS], s: 0.17 });
      for (let i = 0; i < 3; i++) g.cyl(auf(z, 0.5 + (i % 2) * 0.12, -0.2 + i * 0.18, 0, 0.05), 0, 0, 0, 0.06, 0.08, 0.13, 8, hex(0xb86b42));
      huhn(g, auf(z, -0.55, 0.35, 0.8, 0.1), r, 'henne');
    }
  }, [0.7, 1.5]),
  // ---------- Glaube und Wissen ----------
  eigen(HEILIG + ' spital zDenkmal', 'opferlicht', 'Lichter und Andenken', GW, 'boden', [1.4, 1.1], [['Kerzenständer', 'staender'], ['Lichter auf Steinen', 'stein'], ['Blumenkranz', 'kranz']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.4);
    if (a === 'staender') {
      for (const x of [-0.45, 0.45]) for (const s of [-1, 1]) stab(g, e, [x, -0.1, s * 0.22], [x, 0.95 - (s + 1) * 0.18, -s * 0.12 * -1], 0.018, IRON, 4);
      for (let j = 0; j < 3; j++) {
        const y = 0.58 + j * 0.16,
          d = 0.17 - j * 0.16;
        klotz(g, e, -0.5, 0.5, y - 0.02, y, d - 0.05, d + 0.05, IRON);
        for (let i = 0; i < 6; i++) if (r.is(0.85)) kerze(g, e, -0.42 + i * 0.168, y, d, r.r(0.06, 0.17), 0.025);
      }
      lampe(g, e.p(0, 1.0, 0.2), 3);
    } else if (a === 'stein') {
      steinig(g, () => {
        for (let i = 0; i < 6; i++) g.sphere(auf(z, Math.sin(i * 1.05) * 0.35, Math.cos(i * 1.05) * 0.28, 0, 0.12).p(0, 0.08, 0), r.r(0.18, 0.25), r.r(0.13, 0.2), 0.18, stoneC(r, S.sc, 0.5), 0, 7, 4);
        g.sphere(e.p(0, 0.2, 0), 0.3, 0.25, 0.26, stoneC(r, S.sc, 0.5), 0, 8, 5);
      });
      for (let i = 0; i < 9; i++) {
        const b = i * 2.4,
          R = 0.13 * Math.sqrt(i),
          f = e.sub(Math.sin(b) * R, 0.43 - R * R * 1.6, Math.cos(b) * R * 0.85);
        g.cyl(f, 0, 0, 0, 0.035, 0.045, 0.06, 7, [ROT, hex(0xe0a040), hex(0x5a8ac8)][i % 3]);
        kerze(g, f, 0, 0.02, 0, 0.08, 0.02);
      }
      lampe(g, e.p(0, 0.8, 0.2), 3);
      gras(z, 7, 0.55);
    } else {
      const m = { at: (u, v, o) => kipp(e, 0.3).p(u, 0.5 + v, o) };
      for (const s of [-1, 1]) balken(g, e, [s * 0.2, -0.15, -0.45], [s * 0.16, 0.75, -0.2], 0.04, 0.04, S.tc);
      g.arc(m, 0, 0, 0.27, 0.39, 0, TAU, 14, -0.05, 0.05, hex(0x3a5a34));
      for (let i = 0; i < 26; i++) {
        const t = i * 0.2417,
          R = 0.33 + r.r(-0.07, 0.07);
        g.leaf(m.at(Math.cos(t) * R, Math.sin(t) * R, 0.08), 0.17, [0, 0.4, 1], vary(r, LEAF, 0.25));
        if (i % 2) g.leaf(m.at(Math.cos(t) * R, Math.sin(t) * R, 0.13), 0.14, [0, 0.4, 1], vary(r, i % 4 === 1 ? WEISS : S.bl, 0.08), K.solid);
      }
      for (const s of [-1, 1]) g.beam(m, 0.02 * s, -0.3, s * 0.12, -0.52, 0.06, 0.09, 0.1, S.fa);
      for (const s of [-1, 1]) kerze(g, auf(z, s * 0.42, 0.25, 0, 0.05), 0, 0, 0, 0.14, 0.035);
      lampe(g, e.p(0, 0.4, 0.4), 1.8);
    }
  }, [0.6, 1.5]),
  eigen('church abbey kapelle rundkap stabkirche einsiedel friedhof', 'moench', 'Mönch', GW, 'boden', [1.3, 1.8], [['Liest am Pult', 'pult'], ['Kniet still', 'kniet'], ['Hält die Laterne', 'laterne']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.4),
      o = { art: 'kutte', c: r.p([hex(0x6a4a30), hex(0x3a3430), hex(0xe4dac4)]), hut: r.p(['kapuze', 'kapuze', 'keiner']), haar: hex(0x5a4030) };
    if (a === 'pult') {
      const q = e.sub(0, 0, 0.32);
      brett(g, q, -0.25, 0.25, -0.1, 0.07, -0.2, 0.2, S.tc);
      brett(g, q, -0.06, 0.06, 0, 0.95, -0.06, 0.06, S.tc);
      const p = kipp(q.sub(0, 0.98, 0, Math.PI), -0.5);
      brett(g, p, -0.32, 0.32, 0, 0.035, -0.24, 0.24, S.wc);
      buch(g, p.sub(0, 0.035, 0), 1);
      mann(z, e.sub(0, 0, -0.28), { ...o, re: [0.18, 1.15, 0.36], li: [-0.24, 1.12, 0.36], nick: 0.3 });
      kerze(g, q, 0.27, 1.02, 0.1, 0.15);
      lampe(g, q.p(0.27, 1.3, 0.1), 2);
    } else if (a === 'kniet') {
      mann(z, e.sub(0, 0, -0.1), { ...o, pose: 'knie', re: [0.03, 1.22, 0.3], li: [-0.03, 1.22, 0.3], nick: 0.4 });
      klotz(g, e, -0.28, 0.28, -0.05, 0.05, -0.5, 0.38, S.fa);
      for (let i = 0; i < 3; i++) kerze(g, auf(z, -0.22 + i * 0.22, 0.6 + (i % 2) * 0.05, 0, 0.05), 0, 0, 0, 0.1 + (i % 2) * 0.08, 0.035);
      lampe(g, e.p(0, 0.3, 0.62), 2);
      maus(g, auf(z, 0.42, 0.3, -1.2, 0.05), r, 1.2, undefined, 1);
    } else {
      mann(z, e, { ...o, re: [0.32, 1.28, 0.32], li: [-0.22, 1.05, 0.26] });
      klotz(g, e, -0.27, -0.13, 0.96, 1.16, 0.26, 0.32, ROT);
      const q = e.sub(0.32, 0.9, 0.34);
      stab(g, q, [0, 0.36, 0], [0, 0.25, 0], 0.008, IRON, 3);
      klotz(g, q, -0.075, 0.075, 0, 0.025, -0.075, 0.075, IRON);
      klotz(g, q, -0.055, 0.055, 0.025, 0.18, -0.055, 0.055, LICHT, K.glow);
      for (const x of [-1, 1]) for (const y of [-1, 1]) stab(g, q, [x * 0.065, 0.02, y * 0.065], [x * 0.065, 0.19, y * 0.065], 0.008, IRON, 3);
      g.cyl(q, 0, 0.18, 0, 0.1, 0.015, 0.08, 6, IRON);
      lampe(g, q.p(0, 0.1, 0.1), 3);
      katze(g, auf(z, -0.42, 0.25, 0.4, 0.1), r, 'sitz');
    }
  }, [0.7, 1.3]),
  eigen('church abbey stabkirche uhrturm giesser rundkap', 'altglocke', 'Alte Glocke', GW, 'boden', [1.2, 1.3], [['Im Gras', 'gras'], ['Im Gestell', 'gestell'], ['Als Vogelnest', 'nest']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.4),
      BR = hex(0x8a6a34),
      gl = (q, s) => dreh(g, gross(q, s), [[0.42, 0], [0.4, 0.06], [0.3, 0.25], [0.26, 0.45], [0.23, 0.58], [0.1, 0.66], [0, 0.67]], 14, (i) => (i === 1 || i === 4 ? GOLD : vary(r, mixc(BR, hex(0x4a8a74), i === 2 ? 0.35 : 0.15), 0.07)));
    if (a === 'gestell') {
      for (const x of [-0.5, 0.5]) for (const s of [-1, 1]) balken(g, e, [x, -0.2, s * 0.32], [x, 1.3, s * 0.03], 0.075, 0.075, S.tc);
      brett(g, e, -0.62, 0.62, 1.24, 1.36, -0.07, 0.07, S.tc);
      glocke(g, e.p(0, 1.24, 0), 0.42, r, {});
      ast(g, e, [[0.36, 1.22, 0.1, 0.012], [0.38, 0.7, 0.14, 0.012], [0.36, 0.45, 0.14, 0.022]], 4, SEIL);
    } else {
      const q = a === 'gras' ? neige(e.sub(0.1, 0.0, 0), 0.3) : rahm((x, y, w) => kipp(e.sub(0, 0.38, 0, 0.5), 1.45).p(x, y - 0.3, w));
      gl(q, 1);
      if (a === 'gras') {
        g.beam({ at: (u, v, o) => q.p(u, v, 0.31 - v * 0.12 + o) }, -0.04, 0.05, 0.05, 0.42, 0.022, 0, 0.012, DARK); // Sprung
        g.arc({ at: (u, v, o) => q.p(u, 0.72 + v, o) }, 0, 0, 0.05, 0.09, 0, TAU, 8, -0.025, 0.025, BR);
        rabe(g, auf(z, -0.45, 0.35, 0.8, 0.1), r, 1);
      } else {
        for (let i = 0; i < 18; i++) HO.heu(g, e.sub(0, 0, 0, 0.5).p(r.r(-0.24, 0.24), 0.12, 0.12 + r.r(0, 0.3)), [0, 1, 0], r);
        for (let i = 0; i < 3; i++) {
          const p = e.sub(0, 0, 0, 0.5).sub(-0.13 + i * 0.13, 0.12, 0.22 + (i % 2) * 0.05);
          kug(g, p, 0, 0.07, 0, 0.05, 0.06, 0.05, hex(0x8a7050), 6, 4);
          ast(g, p, [[0, 0.12, 0.02, 0.03], [0, 0.17, 0.05, 0.035, 0.02], [0, 0.18, 0.08, 0.004]], 5, hex(0xf0b030));
        }
      }
      gras(z, 18, 0.48, LEAF, 0.22);
    }
  }, [0.6, 1.6]),
  eigen(KLUG + ' uhrturm rathaus abbey', 'gelehrte', 'Wissenschaft', GW, 'boden', [1.5, 1.6], [['Globus', 'globus'], ['Blick zu den Sternen', 'stern'], ['Schulstunde', 'schule'], ['Bücherberg', 'berg']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45);
    if (a === 'globus') {
      for (let i = 0; i < 3; i++) stab(g, e, [Math.sin(i * 2.1) * 0.32, -0.1, Math.cos(i * 2.1) * 0.32], [Math.sin(i * 2.1) * 0.12, 0.45, Math.cos(i * 2.1) * 0.12], 0.028, S.tc);
      g.cyl(e, 0, 0.42, 0, 0.13, 0.1, 0.05, 9, S.wc);
      g.arc({ at: (u, v, o) => e.p(u, 0.9 + v, o) }, 0, 0, 0.42, 0.455, 0, TAU, 16, -0.02, 0.02, GOLD);
      g.arc({ at: (u, v, o) => e.p(u, 0.88 + o, v) }, 0, 0, 0.42, 0.5, 0, TAU, 16, -0.015, 0.015, S.wc);
      schlaegt(z, e, [0, 0.9, 0], (g, q) => {
        g.sphere(q.p(0, 0, 0), 0.37, 0.37, 0.37, hex(0x3a7a9a), 0, 12, 8);
        for (const [b, h, w, t] of [[0.2, 0.12, 0.16, 0.12], [0.9, 0.02, 0.12, 0.17], [2.3, 0.08, 0.2, 0.13], [3.6, -0.1, 0.13, 0.14], [4.8, 0.15, 0.18, 0.09]]) {
          const c = Math.sqrt(1 - (h / 0.37) ** 2) * 0.35;
          g.sphere(q.p(Math.sin(b) * c, h, Math.cos(b) * c), w * Math.abs(Math.cos(b)) + 0.05, t, w * Math.abs(Math.sin(b)) + 0.05, vary(r, hex(0x7a9a4a), 0.1), 0, 7, 4);
        }
      }, (t) => t * 0.25, 'y');
    } else if (a === 'stern') {
      mann(z, e.sub(0, 0, -0.35), { art: 'robe', c: hex(0x2f3a6a), hut: 'spitz', haar: hex(0xe0dcd4), bart: 1, re: [0.12, 1.5, 0.3], li: [-0.2, 1.2, 0.34], blick: 0 });
      for (let i = 0; i < 3; i++) stab(g, e, [Math.sin(i * 2.1) * 0.34, -0.1, 0.25 + Math.cos(i * 2.1) * 0.3], [0, 1.3, 0.25], 0.024, S.tc);
      const p = (t) => [0, 1.44 + t * 0.45, 0.22 + t * 0.8];
      ast(g, e, [[...p(-0.3), 0.035], [...p(-0.28), 0.05], [...p(0.1), 0.05], [...p(0.11), 0.065], [...p(0.5), 0.065], [...p(0.51), 0.08], [...p(0.85), 0.085]], 8, (i) => (i % 2 ? GOLD : KUPFER));
      stapel(g, auf(z, 0.5, 0.0, 0.3, 0.12), r, 3);
    } else if (a === 'schule') {
      // Lehrer und zwei, die zuhören
      mann(z, e.sub(-0.35, 0, -0.35, 0.5), { art: 'robe', c: S.fb, hut: 'kappe', bart: 1, re: [0.34, 1.4, 0.3], li: [-0.2, 1.05, 0.26] });
      stab(g, e.sub(-0.35, 0, -0.35, 0.5), [0.32, 1.38, 0.26], [0.46, 1.72, 0.62], 0.01, S.wc, 4);
      kind(z, auf(z, 0.35, 0.3, -2.2, 0.15), 0.56, { pose: 'knie', c: S.fa, hut: 'haar', re: [0.2, 1.05, 0.25], li: [-0.2, 1.05, 0.25] });
      const q = e.sub(0.32, 0, -0.45, -0.25);
      for (const s of [-1, 1]) balken(g, q, [s * 0.3, -0.2, 0.05], [s * 0.26, 1.35, -0.05], 0.04, 0.04, S.tc);
      klotz(g, q, -0.36, 0.36, 0.7, 1.25, -0.02, 0.02, hex(0x26302c));
      const m = boxMap(q);
      for (const [x, y, k, w] of [[-0.18, 1.1, 0.12, 0], [-0.18, 1.1, -0.0, 0.1], [0.02, 1.0, 0.12, 0.1], [0.2, 1.0, 0, 0.1]]) g.beam(m, x, y, x + w * 0.7, y - k, 0.018, 0.02, 0.026, WEISS);
      g.arc(m, 0.18, 0.88, 0.06, 0.075, 0, TAU, 8, 0.02, 0.026, WEISS);
    } else {
      let y = 0;
      const q = e.sub(-0.1, 0, 0);
      for (let i = 0; i < 9; i++) {
        const h = r.r(0.08, 0.13),
          k = q.sub(r.r(-0.05, 0.05), y, r.r(-0.04, 0.04), r.r(-0.5, 0.5)),
          w = 0.26 - i * 0.008;
        klotz(g, k, -w, w, 0, h, -w * 0.75, w * 0.75, r.p(TUCH));
        klotz(g, k, -w + 0.02, w + 0.005, 0.014, h - 0.014, -w * 0.75 + 0.015, w * 0.75 + 0.006, PAPIER);
        y += h;
      }
      eule(g, q, 0, y, 0, 0.3, hex(0x9a7a54), r);
      stapel(g, auf(z, 0.42, 0.1, 0.4, 0.12), r, 3);
      buch(g, auf(z, 0.2, 0.42, 0.3, 0.1), 0.8);
      kerze(g, auf(z, -0.45, 0.32, 0, 0.05), 0, 0, 0, 0.16, 0.03);
      lampe(g, e.p(-0.4, 0.4, 0.35), 1.8);
    }
  }, [0.6, 1.5]),
  eigen('alchemie apotheke spital hexenhaus sternwarte bauerngarten', 'moerser', 'Heilkunst', GW, 'boden', [1.5, 1.5], [['Großer Mörser', 'moerser'], ['Kräuterfrau', 'frau'], ['Salbentisch', 'salbe']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45),
      kraut = (q, x, y, w, s) => {
        for (let i = 0; i < 5; i++) g.leaf(q.p(x + r.r(-0.05, 0.05), y + r.r(-0.08, 0.02), w + r.r(-0.03, 0.03)), s, [0, 1, 0.3], vary(r, r.p([LEAF, hex(0x7a9a5a), hex(0x9a7ac0)]), 0.15));
      },
      tiegel = (q, x, w, c, s = 1) => {
        g.cyl(q, x, 0, w, 0.05 * s, 0.055 * s, 0.1 * s, 8, WEISS);
        g.cyl(q, x, 0.025 * s, w, 0.053 * s, 0.056 * s, 0.04 * s, 8, c, 0, false);
        g.cyl(q, x, 0.1 * s, w, 0.062 * s, 0.05 * s, 0.025 * s, 8, c);
      };
    if (a === 'moerser') {
      const c = mixc(S.lt, WEISS, 0.3);
      steinig(g, () => {
        g.cyl(e, 0, -0.1, 0, 0.34, 0.3, 0.2, 10, c);
        dreh(g, e, [[0.2, 0.08], [0.24, 0.16], [0.4, 0.45], [0.42, 0.72], [0.34, 0.72], [0.28, 0.5]], 14, () => vary(r, c, 0.05));
      });
      g.cyl(e, 0, 0.55, 0, 0.32, 0.32, 0.03, 12, hex(0x5a7a3a));
      ast(g, e, [[0.02, 0.6, 0.02, 0.11], [0.12, 0.8, 0.02, 0.06], [0.32, 1.2, 0.0, 0.05], [0.4, 1.35, 0, 0.075], [0.43, 1.41, 0, 0.03]], 8, c);
      for (let i = 0; i < 9; i++) kraut(e, Math.sin(i * 0.7) * 0.2, 0.65, Math.cos(i * 0.7) * 0.2, 0.17);
      for (let i = 0; i < 3; i++) tiegel(auf(z, -0.5 + i * 0.13, 0.4 + (i % 2) * 0.1, 0, 0.05), 0, 0, [ROT, S.pt, GOLD][i], 1.2);
    } else {
      tisch(z, e.sub(0, 0, 0.2), 1.15, 0.5, 0.74);
      const q = e.sub(0, 0.74, 0.2);
      if (a === 'frau') {
        mann(z, e.sub(0, 0, -0.32), { art: 'schurze', c: hex(0x4f7a4a), hut: 'haube', re: [0.1, 1.05, 0.4], li: [-0.12, 1.02, 0.42], nick: 0.3 });
        dreh(g, q, [[0.05, 0], [0.09, 0.05], [0.1, 0.14], [0.08, 0.13]], 9, S.lt, { x: 0, z: -0.02 });
        stab(g, q, [0.0, 0.1, -0.02], [0.08, 0.27, -0.08], 0.016, S.lt);
      } else {
        // Glas mit Blutegeln
        dreh(g, q, [[0.1, 0], [0.13, 0.06], [0.13, 0.2], [0.08, 0.26], [0.09, 0.29]], 10, hex(0x9ac8c0));
        for (let i = 0; i < 4; i++) kug(g, q, Math.sin(i * 1.8) * 0.12, 0.08 + i * 0.035, Math.cos(i * 1.8) * 0.12, 0.014, 0.035, 0.014, DARK, 4, 3);
        buch(g, q.sub(-0.34, 0, 0.06, 0.2), 0.6, hex(0x3a6a4a));
      }
      for (let i = 0; i < 5; i++) tiegel(q, 0.2 + (i % 3) * 0.13, i > 2 ? 0.1 : -0.1, [ROT, S.pt, GOLD, hex(0x6a4a9a), LEAF][i]);
      // Kräuter zum Trocknen darüber
      for (const s of [-1, 1]) stab(g, q, [s * 0.54, 0, -0.2], [s * 0.54, 0.85, -0.2], 0.02, S.tc);
      stab(g, q, [-0.58, 0.83, -0.2], [0.58, 0.83, -0.2], 0.016, S.tc);
      for (const x of [-0.42, -0.26, 0.26, 0.42]) kraut(q, x, 0.72, -0.18, 0.2), kraut(q, x, 0.62, -0.18, 0.16);
    }
  }, [0.6, 1.5]),
  eigen('alchemie apotheke bibliothek sternwarte hexenhaus zunfthaus', 'kuriosum', 'Kuriosum', GW, 'wand', [2.0, 1.0, -0.5], [['Krokodil', 'kroko'], ['Kugelfisch', 'fisch'], ['Knochen und Muscheln', 'knochen']], (z) => {
    const { g, m, r, S, a } = z,
      e = rahm((x, y, w) => m.at(x, y, w));
    if (a === 'kroko') {
      const c = hex(0x5a7a3a);
      ast(g, e, [[-1.0, 0.12, 0.16, 0.012], [-0.75, 0.02, 0.18, 0.05], [-0.4, 0, 0.2, 0.1, 0.09], [-0.05, 0, 0.21, 0.13, 0.11], [0.3, 0.02, 0.2, 0.1, 0.09], [0.45, 0.04, 0.2, 0.08], [0.6, 0.05, 0.2, 0.085, 0.07], [0.95, 0.02, 0.2, 0.05, 0.035], [1.0, 0.02, 0.2, 0.02]], 8, (i, j) => vary(r, c, 0.12));
      ast(g, e, [[0.55, -0.03, 0.2, 0.05, 0.03], [0.93, -0.09, 0.2, 0.035, 0.02]], 6, mal(c, 0.8));
      for (let i = 0; i < 12; i++) g.cyl(e, -0.7 + i * 0.09, 0.09 + Math.min(0.04, 0.02 * Math.min(i, 11 - i)), 0.2, 0.025, 0.002, 0.05, 4, mal(c, 0.6), 0, false);
      for (let i = 0; i < 6; i++) for (const s of [0, 1]) g.cyl(e, 0.66 + i * 0.05, -0.045, 0.2 + (s ? 0.05 : -0.04), 0.003, 0.012, 0.045, 3, WEISS, 0, false);
      kug(g, e, 0.55, 0.11, 0.25, 0.03, 0.03, 0.025, GOLD, 6, 4);
      kug(g, e, 0.555, 0.112, 0.274, 0.008, 0.02, 0.006, DARK, 4, 2);
      for (const x of [-0.35, 0.25]) ast(g, e, [[x, -0.03, 0.26, 0.04], [x + 0.03, -0.14, 0.32, 0.03], [x + 0.1, -0.17, 0.34, 0.03, 0.012]], 5, c);
      for (const x of [-0.5, 0.4]) {
        g.tube(m.at(x, 0.42, -0.08), m.at(x, 0.42, 0.22), 0.02, IRON, 5);
        g.tube(m.at(x, 0.42, 0.2), m.at(x, 0.05, 0.2), 0.008, SEIL, 3);
      }
    } else if (a === 'fisch') {
      const q = e.sub(0, 0, 0.32);
      kug(g, q, 0, 0, 0, 0.27, 0.23, 0.22, hex(0xd8b45a), 11, 8);
      for (let i = 0; i < 26; i++) {
        const y = 1 - (i + 0.5) / 13,
          R = Math.sqrt(1 - y * y),
          b = i * 2.4,
          n = [Math.cos(b) * R, y, Math.sin(b) * R];
        g.tube(q.p(n[0] * 0.26, n[1] * 0.22, n[2] * 0.21), q.p(n[0] * 0.36, n[1] * 0.31, n[2] * 0.3), 0.011, hex(0x9a7a3a), 3);
      }
      ast(g, q, [[-0.24, 0, 0, 0.06], [-0.33, 0, 0, 0.03], [-0.44, 0, 0, 0.02, 0.1]], 5, hex(0xc09040));
      ast(g, q, [[0.24, -0.02, 0, 0.05], [0.31, -0.02, 0, 0.04], [0.32, -0.02, 0, 0.02]], 6, hex(0xc09040));
      kug(g, q, 0.17, 0.09, 0.16, 0.045, 0.045, 0.03, WEISS, 7, 4);
      kug(g, q, 0.18, 0.09, 0.19, 0.018, 0.02, 0.012, DARK, 5, 3);
      g.tube(m.at(0, 0.6, -0.08), m.at(0, 0.6, 0.34), 0.022, IRON, 5);
      g.tube(m.at(0, 0.6, 0.32), m.at(0, 0.2, 0.32), 0.008, SEIL, 3);
    } else {
      H(g, m, -0.75, 0.75, -0.3, -0.24, -0.14, 0.24, S.tc);
      const p = e.sub(0, -0.24, 0.12);
      // Schädel eines Drachen, klein, daneben Muschel und Kristall
      ast(g, p, [[-0.62, 0.11, 0, 0.05], [-0.5, 0.13, 0, 0.12, 0.09], [-0.36, 0.09, 0, 0.08, 0.06], [-0.18, 0.06, 0, 0.05, 0.035]], 7, hex(0xe8dcc0));
      kug(g, p, -0.44, 0.14, 0.075, 0.03, 0.03, 0.02, DARK, 6, 3);
      ast(g, p, [[-0.56, 0.2, 0, 0.03], [-0.72, 0.32, 0, 0.018], [-0.78, 0.42, 0, 0.003]], 5, hex(0xc8b890));
      for (let i = 0; i < 5; i++) g.cyl(p, -0.36 + i * 0.04, 0.0, 0.03, 0.002, 0.01, 0.045, 3, WEISS, 0, false);
      for (let i = 0; i < 7; i++) g.sphere(p.p(0.12 + Math.cos(i * 0.9) * (0.1 - i * 0.012), 0.11 + Math.sin(i * 0.9) * (0.09 - i * 0.01), 0), 0.055 - i * 0.005, 0.055 - i * 0.005, 0.07 - i * 0.006, i % 2 ? hex(0xe8c4a4) : hex(0xd89a7a), 0, 6, 4);
      for (let i = 0; i < 3; i++) ast(g, neige(p.sub(0.48 + i * 0.03, 0, 0), (i - 1) * -0.4), [[0, 0, 0, 0.045], [0, 0.18, 0, 0.05], [0, 0.27, 0, 0.004]], 5, [hex(0x8a6ad0), hex(0x6a9ad8), hex(0xb08ae0)][i]);
    }
  }, [0.6, 1.6]),
  // ---------- Fest und Spiel ----------
  eigen('theater gauklerlager turnier zBuehne inn market', 'theaterkram', 'Theaterkram', GS, 'boden', [1.5, 1.5], [['Kostümtruhe', 'truhe'], ['Masken', 'maske'], ['Kasperlbühne', 'kasperl']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5),
      maske = (m, u, v, s, froh, c) => {
        g.arc(m, u, v, 0, 0.17 * s, 0, TAU, 8, 0, 0.05 * s, c);
        for (const k of [-1, 1]) g.arc(m, u + k * 0.065 * s, v + 0.035 * s, 0, 0.032 * s, 0, froh ? Math.PI : TAU, 4, 0.05 * s, 0.056 * s, DARK);
        g.arc(m, u, v + (froh ? -0.02 : -0.12) * s, 0.06 * s, 0.085 * s, froh ? Math.PI + 0.3 : 0.3, froh ? TAU - 0.3 : Math.PI - 0.3, 5, 0.05 * s, 0.056 * s, ROT);
      };
    if (a === 'truhe') {
      brett(g, e, -0.5, 0.5, -0.1, 0.42, -0.26, 0.24, vary(r, S.wc, 0.08));
      for (const x of [-0.38, 0.38]) klotz(g, e, x - 0.03, x + 0.03, -0.1, 0.43, -0.27, 0.255, GOLD);
      const d = kipp(e.sub(0, 0.42, -0.26), 0.4);
      brett(g, d, -0.51, 0.51, 0, 0.46, -0.05, 0.0, S.wc);
      for (let i = 0; i < 7; i++) kug(g, e, r.r(-0.35, 0.35), 0.43, r.r(-0.14, 0.14), 0.16, 0.09, 0.13, TUCH[i % 7], 7, 3);
      for (const [x, c] of [[-0.25, ROT], [0.15, S.fb]]) ast(g, e, [[x - 0.05, 0.46, 0.18, 0.09, 0.03], [x, 0.44, 0.28, 0.1, 0.03], [x + 0.02, 0.2, 0.31, 0.12, 0.025], [x + 0.03, 0.1, 0.3, 0.1, 0.02]], 6, c);
      g.cyl(e, 0.3, 0.52, 0, 0.1, 0.11, 0.05, 9, GOLD, 0, false);
      for (let i = 0; i < 6; i++) g.cyl(e, 0.3 + Math.sin(i * 1.05) * 0.105, 0.56, Math.cos(i * 1.05) * 0.105, 0.028, 0.003, 0.07, 4, GOLD, 0, false);
      maske({ at: (u, v, o) => kipp(e.sub(-0.1, 0.52, 0.05), 0.5).p(u, v, o) }, 0, 0.08, 0.8, 1, WEISS);
      // Holzschwert
      const k = neige(kipp(auf(z, 0.62, 0.2, 0.2, 0.1), 0.35), 0.2);
      brett(g, k, -0.035, 0.035, 0.0, 0.75, -0.012, 0.012, PAL.wood[2]);
      brett(g, k, -0.12, 0.12, 0.72, 0.77, -0.02, 0.02, PAL.wood[2]);
      stab(g, k, [0, 0.77, 0], [0, 0.93, 0], 0.02, LEDER);
    } else if (a === 'maske') {
      for (const x of [-0.6, 0.6]) for (const s of [-1, 1]) balken(g, e, [x, -0.2, s * 0.24], [x, 1.35, 0], 0.05, 0.05, S.tc);
      for (const y of [0.72, 1.3]) stab(g, e, [-0.68, y, 0.03], [0.68, y, 0.03], 0.024, S.wc);
      const m = boxMap(e),
        cs = [WEISS, GOLD, hex(0xd86a4a), hex(0x7ab0c0), hex(0xe8d0a8), hex(0x9a7ac0)];
      for (let i = 0; i < 6; i++) {
        const u = -0.4 + (i % 3) * 0.4,
          v = i < 3 ? 1.12 : 0.54;
        g.beam(m, u, v + 0.15, u, i < 3 ? 1.3 : 0.72, 0.012, 0.03, 0.04, SEIL);
        maske({ at: (x, y, o) => m.at(x, y, 0.05 + o) }, u, v, 1.0, (i + r.i(2)) % 2, cs[i]);
        if (i === 1) for (const s of [-1, 1]) ast(g, e, [[u + s * 0.1, v + 0.13, 0.07, 0.04], [u + s * 0.22, v + 0.2, 0.07, 0.03], [u + s * 0.27, v + 0.1, 0.07, 0.01]], 5, ROT), kug(g, e, u + s * 0.27, v + 0.08, 0.07, 0.025, 0.025, 0.025, GOLD, 5, 3);
        if (i === 5) for (const s of [-1, 0, 1]) ast(g, e, [[u + s * 0.05, v + 0.14, 0.05, 0.015], [u + s * 0.12, v + 0.28, 0.04, 0.03, 0.01], [u + s * 0.17, v + 0.36, 0.04, 0.004]], 4, hex(0x2f8f7a));
      }
    } else {
      const m = boxMap(e);
      for (const s of [-1, 1]) brett(g, e, s * 0.48 - 0.03, s * 0.48 + 0.03, -0.1, 1.5, -0.03, 0.03, S.tc);
      for (let i = 0; i < 8; i++) klotz(g, e, -0.46 + i * 0.115, -0.345 + i * 0.115, -0.05, 0.78, -0.02 + (i % 2) * 0.02, 0.02 + (i % 2) * 0.02, i % 2 ? WEISS : S.fa);
      brett(g, e, -0.55, 0.55, 0.78, 0.83, -0.05, 0.14, S.wc);
      for (let i = 0; i < 6; i++) g.hq(m, -0.54 + i * 0.18, -0.36 + i * 0.18, -0.46 + i * 0.18, -0.44 + i * 0.18, 1.48, 1.28, 0.03, 0.05, i % 2 ? WEISS : S.fa);
      klotz(g, e, -0.54, 0.54, 1.46, 1.54, -0.05, 0.07, GOLD);
      for (const s of [-1, 1]) g.hq(m, s * 0.4 - 0.08, s * 0.4 + 0.08, s * 0.44 - 0.03, s * 0.44 + 0.03, 1.3, 0.83, -0.03, 0.0, ROT);
      // Kasperl und Krokodil
      const puppe = (g, q, c, kopf) => (ast(g, q, [[0, 0, 0, 0.09, 0.05], [0, 0.17, 0, 0.05]], 7, c), kopf(g, q));
      schlaegt(z, e, [-0.17, 0.8, 0.02], (g, q) => puppe(g, q, ROT, (g, q) => {
        kug(g, q, 0, 0.23, 0, 0.065, 0.07, 0.065, hex(0xe8b995), 7, 5);
        kug(g, q, 0, 0.225, 0.07, 0.016, 0.018, 0.03, ROT, 5, 3);
        for (const s of [-1, 1]) kug(g, q, s * 0.025, 0.25, 0.058, 0.009, 0.01, 0.006, DARK, 4, 2), stab(g, q, [s * 0.05, 0.13, 0], [s * 0.13, 0.16, 0.05], 0.018, ROT, 4);
        ast(g, q, [[0, 0.27, 0, 0.07], [0.02, 0.36, 0, 0.04], [0.09, 0.4, 0, 0.006]], 6, GOLD);
      }), (t) => 0.22 * Math.sin(t * 2.3), 'z');
      schlaegt(z, e, [0.2, 0.8, 0.02], (g, q) => puppe(g, q, hex(0x4f8a3a), (g, q) => {
        for (const k of [0, 1]) ast(g, q, [[0.06, 0.22 + k * 0.04, 0, 0.045, 0.03], [-0.06, 0.2 + k * 0.08, 0, 0.04, 0.022], [-0.17, 0.18 + k * 0.12, 0, 0.02, 0.014]], 5, hex(0x4f8a3a));
        for (const s of [-1, 1]) kug(g, q, 0.04, 0.31, s * 0.025, 0.018, 0.02, 0.016, WEISS, 5, 3);
      }), (t) => 0.2 * Math.sin(t * 3.1 + 1), 'z');
    }
  }, [0.6, 1.5]),
  eigen('gauklerlager theater inn zBuehne turnier zMai badehaus', 'spielmann', 'Spielleute', GS, 'boden', [1.2, 1.8], [['Laute', 'laute'], ['Flöte', 'floete'], ['Trommel', 'trommel'], ['Harfe', 'harfe']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.4),
      o = { art: 'rock', c: S.fa, c2: S.fb, hut: 'feder' };
    if (a === 'laute') {
      mann(z, e, { ...o, re: [0.08, 1.06, 0.33], li: [-0.42, 1.28, 0.28], schlag: { arm: 're', hub: (t) => 0.12 * Math.sin(t * 6) }, nick: 0.1 });
      const p = neige(e.sub(0.05, 1.05, 0.22), 1.0);
      ast(g, p, [[0, -0.2, 0, 0.05], [0, -0.1, 0, 0.16, 0.08], [0, 0.03, 0, 0.14, 0.075], [0, 0.18, 0, 0.05, 0.04]], 8, hex(0xb8743a));
      g.arc({ at: (u, v, w) => p.p(u, -0.02 + v, 0.076 + w) }, 0, 0, 0, 0.045, 0, TAU, 8, 0, 0.008, DARK);
      klotz(g, p, -0.022, 0.022, 0.1, 0.55, 0.02, 0.05, S.tc);
      klotz(g, p, -0.03, 0.03, 0.55, 0.68, -0.05, 0.03, S.tc);
      for (const x of [-0.012, 0.012]) stab(g, p, [x, -0.12, 0.085], [x, 0.56, 0.056], 0.003, WEISS, 3);
    } else if (a === 'floete') {
      mann(z, e, { ...o, art: 'kleid', hut: 'haar', re: [0.16, 1.42, 0.25], li: [-0.04, 1.44, 0.27], blick: 0.3 });
      stab(g, e, [-0.1, 1.56, 0.16], [0.36, 1.38, 0.24], 0.015, S.wc);
      for (let i = 0; i < 3; i++) { // Vögel hören zu
        const q = auf(z, -0.35 + i * 0.3, 0.45 + (i % 2) * 0.12, Math.PI + 0.3 - i * 0.3, 0.06),
          c = [hex(0x4a7ab0), hex(0xc8502e), hex(0x8a6a4a)][i];
        ast(g, q, [[0, 0.06, -0.14, 0.012, 0.005], [0, 0.06, -0.05, 0.035], [0, 0.07, 0.02, 0.045], [0, 0.12, 0.05, 0.034], [0, 0.13, 0.1, 0.004]], 6, c);
      }
    } else if (a === 'trommel') {
      hocker(z, e.sub(0, 0, -0.22), 0.45);
      const h = (s) => ({ arm: s, hub: (t) => 0.18 - 0.35 * Math.abs(Math.sin(t * 4)) });
      mann(z, e.sub(0, 0, -0.26), { ...o, pose: 'sitz', hut: 'kappe', re: [0.18, 1.14, 0.38], li: [-0.16, 1.1, 0.42], schlag: h('re') });
      const t = e.sub(0, 0.2, 0.18);
      dreh(g, t, [[0.13, -0.18], [0.17, 0.0], [0.19, 0.33], [0.18, 0.34], [0, 0.345]], 11, (i) => (i > 1 ? LEINEN : S.fb));
      g.cyl(t, 0, 0.28, 0, 0.195, 0.198, 0.04, 11, GOLD, 0, false);
      for (let i = 0; i < 9; i++) stab(g, t, [Math.sin(i * 0.7) * 0.195, 0.28, Math.cos(i * 0.7) * 0.195], [Math.sin(i * 0.7 + 0.35) * 0.165, -0.05, Math.cos(i * 0.7 + 0.35) * 0.165], 0.007, WEISS, 3);
    } else {
      hocker(z, e.sub(-0.12, 0, -0.25), 0.45);
      mann(z, e.sub(-0.12, 0, -0.29, 0.3), { art: 'kleid', c: S.fb, hut: 'krone', pose: 'sitz', re: [0.24, 1.35, 0.42], li: [-0.02, 1.42, 0.44], schlag: { arm: 're', hub: (t) => 0.1 * Math.sin(t * 2.4) } });
      const q = e.sub(0.12, 0, 0.22, -0.5);
      ast(g, q, [[0.26, -0.03, 0, 0.055], [0.22, 0.3, 0, 0.06], [-0.18, 1.12, 0, 0.045]], 6, S.wc); // Klangkörper
      ast(g, q, [[0.28, 0, 0, 0.045], [0.42, 0.6, 0, 0.03], [0.34, 1.15, 0, 0.035]], 6, S.wc);
      ast(g, q, [[-0.18, 1.12, 0, 0.04], [0.02, 1.2, 0, 0.03], [0.2, 1.05, 0, 0.03], [0.34, 1.18, 0, 0.045], [0.38, 1.27, 0, 0.02]], 6, GOLD);
      for (let i = 0; i < 8; i++) stab(g, q, [-0.1 + i * 0.05, 1.14 - Math.sin((i / 7) * 3) * 0.05, 0], [-0.1 + i * 0.045, 0.96 - i * 0.09, 0], 0.003, WEISS, 3);
    }
  }, [0.7, 1.3]),
  eigen('gauklerlager theater turnier zBuehne', 'gaukler', 'Gaukler', GS, 'boden', [1.3, 2.4], [['Jongliert Bälle', 'ball'], ['Auf der Kugel', 'kugel'], ['Spuckt Feuer', 'feuer']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.4),
      o = { art: 'rock', c: ROT, c2: GOLD, hut: 'keiner', hose: S.fb },
      kappe = (q) => {
        for (const s of [-1, 1]) {
          ast(g, q, [[s * 0.03, 1.66, 0, 0.1], [s * 0.13, 1.8, 0, 0.055], [s * 0.24, 1.74, 0, 0.012]], 6, s > 0 ? ROT : GOLD);
          kug(g, q, s * 0.25, 1.72, 0, 0.026, 0.026, 0.026, GOLD, 5, 3);
        }
      };
    if (a === 'ball') {
      mann(z, e, { ...o, re: [0.26, 1.12, 0.32], li: [-0.26, 1.12, 0.32], nick: -0.15 });
      kappe(e);
      schlaegt(z, e, [0, 1.62, 0.32], (g, q) => {
        for (let i = 0; i < 5; i++) kug(g, q, Math.cos(i * 1.257) * 0.33, Math.sin(i * 1.257) * 0.44, 0, 0.055, 0.055, 0.055, [ROT, GOLD, hex(0x3a8ad0), hex(0x5fae4a), WEISS][i], 7, 5);
      }, (t) => t * 2.4, 'z');
    } else if (a === 'kugel') {
      const R = 0.42;
      for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
        const p = (x, y) => e.p(Math.sin((y / 4) * Math.PI) * Math.sin(x * 0.7854) * R, R - Math.cos((y / 4) * Math.PI) * R, Math.sin((y / 4) * Math.PI) * Math.cos(x * 0.7854) * R);
        g.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), i % 2 ? ROT : WEISS, 0, e.p(0, R, 0));
      }
      const q = e.sub(0, 2 * R - 0.02, 0);
      mann(z, q, { ...o, re: [0.62, 1.45, 0.05], li: [-0.62, 1.38, 0.05] });
      kappe(q);
      for (const s of [-1, 1]) for (let i = 0; i < 2; i++) kug(g, q, s * 0.62, (s > 0 ? 1.54 : 1.47) + i * 0.09, 0.05, 0.045, 0.045, 0.045, [hex(0x3a8ad0), GOLD][i], 6, 4);
    } else {
      mann(z, e, { ...o, re: [0.3, 1.4, 0.35], li: [-0.3, 0.95, 0.12], nick: -0.25 });
      kappe(e);
      stab(g, e, [0.3, 1.2, 0.33], [0.3, 1.62, 0.38], 0.016, S.tc);
      kug(g, e, 0.3, 1.66, 0.39, 0.04, 0.055, 0.04, DARK, 6, 3);
      flamme(g, e, 0.3, 1.7, 0.39, 0.16, r, 5);
      for (let i = 0; i < 12; i++) {
        const t = i / 11;
        g.leaf(e.p(0.02 + r.r(-1, 1) * 0.16 * t, 1.66 + t * 0.4 + r.r(-0.5, 0.5) * 0.2 * t, 0.2 + t * 0.75), 0.12 + t * 0.2, [0, 1, 0.4], GLUT[i % 3], K.fire);
      }
      g.out.fire.push([...e.p(0.05, 1.9, 0.65)]);
      lampe(g, e.p(0.1, 1.9, 0.6), 4);
      g.cyl(auf(z, -0.45, 0.2, 0, 0.1), 0, 0, 0, 0.12, 0.15, 0.24, 9, S.wc);
    }
  }, [0.7, 1.3]),
  eigen('baumhaus zLinde schule obstwiese deco', 'baumspass', 'Kinder spielen', GS, 'boden', [1.8, 1.8], [['Wippe', 'wippe'], ['Seilspringen', 'seil'], ['Drachen steigen lassen', 'drachen']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5),
      k = (q, s, o) => kind(z, q, s, { hut: 'haar', ...o });
    if (a === 'wippe') {
      ast(g, e, [[0, 0.15, -0.3, 0.17], [0, 0.15, 0.3, 0.17]], 9, hex(0x6e5a44));
      for (const s of [-1, 1]) kug(g, e, 0, 0.15, s * 0.3, 0.15, 0.15, 0.01, hex(0xc8a878), 8, 3);
      const n = 0.2,
        q = neige(e.sub(0, 0.36, 0), n);
      brett(g, q, -1.0, 1.0, -0.03, 0.03, -0.12, 0.12, S.wc);
      for (const s of [-1, 1]) {
        const y = 0.36 + s * Math.sin(n) * 0.8;
        k(e.sub(s * 0.8, y - 0.26, 0, -s * 1.571), 0.58, { pose: 'sitz', c: s > 0 ? S.fa : S.fb, re: [0.2, s > 0 ? 1.62 : 1.05, 0.26], li: [-0.2, s > 0 ? 1.62 : 1.05, 0.26] });
      }
    } else if (a === 'seil') {
      k(e.sub(0, 0.12, 0), 0.7, { art: 'kleid', c: S.fa, re: [0.42, 1.05, 0.16], li: [-0.42, 1.05, 0.16] });
      schlaegt(z, e, [0, 0.86, 0.1], (g, q) => {
        const P = [];
        for (let i = 0; i <= 10; i++) P.push([Math.cos((i / 10) * Math.PI) * (0.32 + Math.sin((i / 10) * Math.PI) * 0.12), -Math.sin((i / 10) * Math.PI) * 0.84, 0]);
        for (let i = 0; i < 10; i++) stab(g, q, P[i], P[i + 1], 0.011, SEIL, 4);
      }, (t) => t * 4.5);
      katze(g, auf(z, 0.62, 0.35, -1, 0.1), r, 'sitz');
    } else {
      k(e.sub(-0.4, 0, 0.3, 0.6), 0.7, { c: S.fb, re: [0.24, 1.62, 0.2], li: [0.02, 1.35, 0.36], nick: -0.3 });
      const p1 = [0.55, 2.35, -0.35];
      stab(g, e, [-0.2, 1.15, 0.3], [p1[0] * 0.4, 1.65, 0.05], 0.005, WEISS, 3);
      stab(g, e, [p1[0] * 0.4, 1.65, 0.05], p1, 0.005, WEISS, 3);
      schlaegt(z, e, p1, (g, q) => {
        const f = kipp(q, 0.5),
          V = [[0, -0.42], [0.27, 0.08], [0, 0.32], [-0.27, 0.08]];
        for (let i = 0; i < 4; i++) {
          const [a0, b0] = [V[i], V[(i + 1) % 4]];
          g.quad(f.p(0, 0.08, 0.02), f.p(...a0, 0), f.p((a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2, 0), f.p(...b0, 0), i % 2 ? S.fa : GOLD, K.solid);
          g.quad(f.p(0, 0.08, 0.0), f.p(...b0, -0.01), f.p((a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2, -0.01), f.p(...a0, -0.01), i % 2 ? S.fa : GOLD, K.solid);
        }
        for (let i = 0; i < 5; i++) {
          stab(g, f, [Math.sin(i * 1.2) * 0.06, -0.42 - i * 0.13, 0], [Math.sin((i + 1) * 1.2) * 0.06, -0.55 - i * 0.13, 0], 0.006, SEIL, 3);
          klotz(g, f.sub(Math.sin((i + 1) * 1.2) * 0.06, -0.55 - i * 0.13, 0), -0.06, 0.06, -0.012, 0.012, -0.01, 0.01, [ROT, WEISS][i % 2]);
        }
      }, (t) => 0.18 * Math.sin(t * 1.3), 'z');
    }
    gras(z, 6, 0.7);
  }, [0.7, 1.4]),
  eigen('gradier badehaus spital', 'salz', 'Salz', GM, 'boden', [1.4, 1.1], [['Salzberg', 'berg'], ['Siedepfanne', 'pfanne'], ['Ziege leckt', 'ziege']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45),
      SALZ = hex(0xf4f6f6);
    if (a === 'berg') {
      dreh(g, e, [[0.5, -0.04], [0.42, 0.14], [0.24, 0.38], [0.08, 0.52], [0, 0.55]], 11, () => vary(r, SALZ, 0.04), { falt: 0.05 });
      const q = kipp(e.sub(0.2, 0.2, 0.18, -0.4), 0.35);
      stab(g, q, [0, 0, 0], [0, 0.95, 0], 0.02, S.wc);
      brett(g, q, -0.12, 0.12, -0.22, 0.05, -0.015, 0.015, S.wc);
      for (const [x, y] of [[-0.6, 0.2], [-0.45, 0.42]]) {
        const k = auf(z, x, y, 0, 0.12);
        Z.korb(g, k, 0, 0, 0, 0.17, 0.22, r);
        kug(g, k, 0, 0.22, 0, 0.15, 0.1, 0.15, SALZ, 8, 4);
      }
    } else if (a === 'pfanne') {
      steinig(g, () => {
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(e, s * 0.45, -0.1 + i * 0.16, 0, 0.16 - (i % 2) * 0.02, 0.15, 0.62, stoneC(r, S.sc, 0.4));
      });
      klotz(g, e, -0.58, 0.58, 0.38, 0.41, -0.36, 0.36, IRON);
      for (const s of [-1, 1]) klotz(g, e, -0.58, 0.58, 0.41, 0.53, s * 0.35 - 0.012, s * 0.35 + 0.012, IRON), klotz(g, e, s * 0.57 - 0.012, s * 0.57 + 0.012, 0.41, 0.53, -0.35, 0.35, IRON);
      klotz(g, e, -0.55, 0.55, 0.41, 0.47, -0.33, 0.33, hex(0xc8dcdc));
      for (let i = 0; i < 7; i++) kug(g, e, r.r(-0.45, 0.45), 0.47, r.r(-0.25, 0.25), r.r(0.07, 0.14), 0.02, 0.08, SALZ, 7, 2);
      flamme(g, e, 0, 0.05, 0, 0.3, r, 9);
      for (let i = 0; i < 3; i++) stab(g, e, [-0.25, 0.03, -0.1 + i * 0.1], [0.25, 0.05, 0.1 - i * 0.1], 0.035, hex(0x4a3526), 5);
      lampe(g, e.p(0, 0.3, 0.5), 2.6);
      g.out.smoke.push(e.p(0, 0.6, 0));
    } else {
      const q = e.sub(0.25, 0, 0.2);
      g.cyl(q, 0, -0.1, 0, 0.14, 0.12, 0.42, 9, hex(0x6e5a44));
      klotz(g, q.sub(0, 0.32, 0, 0.3), -0.1, 0.1, 0, 0.17, -0.08, 0.08, SALZ);
      L.ziege(g, e.sub(-0.35, 0, 0.12, 1.45), r, { hals: [0.05, 0.22], nick: 0.4 });
      L.ziege(g, gross(auf(z, 0.55, -0.25, -0.9, 0.12), 0.65), r, {});
    }
  }, [0.6, 1.5]),
];
