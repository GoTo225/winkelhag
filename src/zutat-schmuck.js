// Detailmodus: Schmuck und Nützliches an der Wand. Gesammelt in zutat-wand.js
import * as T from './zutat-teile.js';
import * as RT from './rathaus-teile.js';
import { fackelkopf } from './zutat-tuer.js';
import { markise } from './gilde-teile.js';
import { geweih } from './weite-teile.js';
const { zutat, P, B2, Z, HO, K, M, PAL, IRON, GOLD, DARK, LEAF, FLOWERS, LEINEN, SEIL, LICHT, NACHT, ROT, WEISS, KUPFER, TUCH, stoneC, hex, vary, lerp, clamp, TAU, mixc, mal, boxMap, Frame, H, ST, holz, steinig, vor, ab, quer, grund, laub, lampe, hlaterne, ast, dreh, gross, mini, schwing } = T;
const GW = 'Wandschmuck',
  GP = 'Pflanzen';
const anWand = (m, u, v, o) => new Frame(...m.at(u, v, o));
// Bemalte Fläche: Rand und Grund, darauf malt inhalt mit Formen dicht über der Wand
function malgrund(z, w, h, c, rand, rund = 0) {
  const { g, m, r } = z;
  if (rund) {
    g.arc(m, 0, 0, 0, w / 2, 0, TAU, 20, -0.16, 0.05, c);
    g.arc(m, 0, 0, w / 2 - 0.06, w / 2 + 0.02, 0, TAU, 20, -0.05, 0.062, rand);
  } else {
    g.hx(m, -w / 2, w / 2, -h / 2, h / 2, -0.16 - (w * w) / 12, 0.05, c);
    for (const e of [-1, 1]) {
      g.hx(m, e * (w / 2 - 0.03) - 0.03, e * (w / 2 - 0.03) + 0.03, -h / 2, h / 2, 0, 0.062, rand);
      g.hx(m, -w / 2, w / 2, e * (h / 2 - 0.03) - 0.03, e * (h / 2 - 0.03) + 0.03, 0, 0.062, rand);
    }
  }
}
const rot = (m, u, v, a, s = 1) => {
  const [c, d] = [Math.cos(a) * s, Math.sin(a) * s];
  return { at: (x, y, o) => m.at(u + x * c - y * d, v + x * d + y * c, o) };
};
export const SCHMUCK = [
  zutat('blumenkasten', 'Blumenkasten', GP, 'wand', [1.2, 0.6, -0.3], [['Bunt', 'bunt'], ['Geranien', 'geran'], ['Hängend', 'haeng'], ['Kräuter', 'kraut'], ['Kupfer', 'kupfer'], ['Körbe', 'korb']], (z) => {
    const { g, m, r, S, a } = z,
      w = 1.1;
    if (a === 'korb') {
      for (const k of [-0.32, 0.32]) {
        const e = anWand(m, k, -0.12, 0.24);
        g.tube(m.at(k, 0.22, -0.08), m.at(k, 0.22, 0.24), 0.016, IRON, 4);
        g.arc(m, k, 0.0, 0.17, 0.19, 0.1, Math.PI - 0.1, 9, 0.23, 0.25, SEIL);
        Z.korb(g, e, 0, -0.02, 0, 0.18, 0.2, r);
        Z.busch(g, e.p(0, 0.24, 0), 0.2, r, { n: 22, b: 7, cs: [r.p(FLOWERS), r.p(FLOWERS)], s: 0.15 });
      }
      return;
    }
    const c = a === 'kupfer' ? r.p(KUPFER) : vary(r, r.is(0.5) ? S.pt : S.wc, 0.1),
      b = a === 'kupfer' ? 0 : M.wood;
    g.mk = b;
    g.hq(m, -w / 2 + 0.03, w / 2 - 0.03, -w / 2, w / 2, -0.14, 0.1, 0.06, 0.32, c, 0, 0.36);
    g.hx(m, -w / 2 - 0.02, w / 2 + 0.02, 0.08, 0.12, 0.04, 0.38, mal(c, 0.8));
    g.mk = 0;
    if (a === 'bunt') for (let i = 0; i < 4; i++) for (const e of [0, 1]) g.arc(m, -0.39 + i * 0.26, 0, e ? 0 : 0.03, e ? 0.025 : 0.055, 0, TAU, 6, 0.33, 0.352, mixc(c, WEISS, 0.7));
    for (const k of [-0.38, 0.38]) {
      g.hx(m, k - 0.03, k + 0.03, -0.32, -0.12, -0.12, 0.08, IRON);
      g.tube(m.at(k, -0.3, 0.05), m.at(k, -0.15, 0.3), 0.017, IRON, 4);
    }
    g.box(anWand(m, 0, 0.09, 0.21), 0, 0, 0, 1, 0.03, 0.24, hex(0x3b2a1d));
    const n = 11,
      bl = a === 'geran' ? [r.p([hex(0xd8322a), hex(0xe8567a), hex(0xf2ede2)])] : [S.bl, S.bl2, r.p(FLOWERS)];
    for (let i = 0; i < n; i++) {
      const u = -w / 2 + 0.07 + ((w - 0.14) * i) / (n - 1);
      if (a === 'kraut') {
        const k = r.p([hex(0x6f9a4a), hex(0x8aa67a), hex(0x4f7a38)]);
        for (let j = 0; j < 7; j++) g.leaf(m.at(u + r.r(-0.05, 0.05), 0.12 + r() * 0.26, 0.2 + r.r(-0.1, 0.12)), r.r(0.09, 0.16), [0, 1, 0.3], vary(r, k, 0.2));
        if (i % 3 === 0) for (let j = 0; j < 4; j++) g.leaf(m.at(u + r.r(-0.05, 0.05), 0.36 + r() * 0.12, 0.22 + r.r(-0.06, 0.08)), 0.07, [0, 1, 0.3], hex(0x9a7ac8), K.cloth);
        continue;
      }
      for (let j = 0; j < 5; j++) g.leaf(m.at(u + r.r(-0.07, 0.07), 0.12 + r() * 0.18, 0.22 + r.r(-0.12, 0.18)), r.r(0.13, 0.22), [0, 0.7, 0.6], vary(r, LEAF, 0.25));
      const b0 = bl[i % bl.length];
      for (let j = 0; j < 3; j++) g.leaf(m.at(u + r.r(-0.07, 0.07), 0.24 + r() * 0.17, 0.26 + r.r(-0.1, 0.16)), r.r(0.1, 0.16), [0, 0.6, 0.7], vary(r, b0, 0.12), K.cloth);
      if (a === 'haeng' || a === 'geran') {
        const l = a === 'haeng' ? r.r(0.25, 0.62) : r.r(0.05, 0.2);
        for (let v = 0; v < l; v += 0.075) {
          g.leaf(m.at(u + r.r(-0.05, 0.05), 0.06 - v, 0.39 + r() * 0.05 - v * 0.12), r.r(0.09, 0.15), [0, 0.2, 1], vary(r, LEAF, 0.25));
          if (r.is(0.42)) g.leaf(m.at(u + r.r(-0.06, 0.06), 0.05 - v, 0.43 - v * 0.12), 0.1, [0, 0.2, 1], vary(r, b0, 0.12), K.cloth);
        }
      }
    }
  }),
  zutat('laterne', 'Laterne', GW, 'wand', [0.6, 0.9, -0.5], [['Kantig', 'kant'], ['Schmiedeeisen', 'schmied'], ['Kugel', 'kugel'], ['Holzgalgen', 'holz'], ['Zwillinge', 'zwei'], ['Papierlampion', 'papier']], (z) => {
    const { g, m, r, S, a } = z;
    if (a === 'holz') {
      holz(g, () => {
        g.hx(m, -0.07, 0.07, -0.5, 0.36, -0.12, 0.08, vary(r, S.tc, 0.1));
        g.beam(quer(m), 0, 0.28, 0.56, 0.28, 0.09, -0.045, 0.045, vary(r, S.tc, 0.1));
        g.beam(quer(m), 0.03, -0.18, 0.4, 0.26, 0.07, -0.035, 0.035, vary(r, S.tc, 0.1));
      });
      const n = g.n,
        p = m.at(0, 0.24, 0.47);
      g.tube(p, m.at(0, 0.1, 0.47), 0.012, IRON, 3);
      hlaterne(g, m.at(0, -0.25, 0.47), r, 1, 4);
      schwing(g, n, p, 0.5, 0.5);
      return;
    }
    if (a === 'papier') {
      g.tube(m.at(0, 0.32, -0.08), m.at(0, 0.36, 0.42), 0.018, S.tc, 4);
      const n = g.n,
        p = m.at(0, 0.35, 0.38),
        e = anWand(m, 0, 0.02, 0.38),
        c = r.p([hex(0xff8a4a), hex(0xffc25a), hex(0xf2705a), hex(0xffd98a)]),
        R = (i) => 0.17 * Math.sin(0.5 + (i / 7) * 2.14);
      g.tube(p, e.p(0, 0.2, 0), 0.008, SEIL, 3);
      for (let i = 0; i < 7; i++) g.cyl(e, 0, -0.2 + (i / 7) * 0.4, 0, R(i), R(i + 1), 0.4 / 7, 10, i % 2 ? c : mal(c, 0.9), K.glow, false);
      g.cyl(e, 0, 0.19, 0, 0.09, 0.09, 0.03, 9, hex(0x3a2a20));
      g.cyl(e, 0, -0.23, 0, 0.09, 0.09, 0.03, 9, hex(0x3a2a20));
      g.tube(e.p(0, -0.23, 0), e.p(0, -0.42, 0), 0.02, ROT, 5);
      lampe(g, m.at(0, 0, 0.4), 3.6);
      schwing(g, n, p, 0.7, 0.8);
      return;
    }
    const arme = a === 'zwei' ? [-0.2, 0.2] : [0];
    g.hx(m, -0.06, 0.06, -0.16, 0.34, -0.14, 0.05, IRON);
    if (a === 'zwei') g.tube(m.at(-0.24, 0.27, 0.3), m.at(0.24, 0.27, 0.3), 0.018, IRON, 4);
    g.tube(m.at(0, 0.27, 0), m.at(0, 0.27, a === 'zwei' ? 0.3 : 0.42), 0.02, IRON, 5);
    g.tube(m.at(0, -0.08, 0.02), m.at(0, 0.25, 0.27), 0.016, IRON, 4);
    if (a === 'schmied') {
      const q = quer(m);
      g.arc(q, 0.12, 0.13, 0.075, 0.1, 0, TAU, 9, -0.012, 0.012, IRON);
      g.arc(q, 0.3, 0.36, 0.06, 0.085, -1.5, 2.9, 8, -0.012, 0.012, IRON);
      g.arc(q, 0.05, 0.4, 0.05, 0.07, -1.2, 3.4, 7, -0.012, 0.012, IRON);
      g.sphere(m.at(0, 0.27, 0.45), 0.035, 0.035, 0.035, GOLD, 0, 6, 4);
    }
    for (const u of arme) {
      const o = a === 'zwei' ? 0.3 : 0.36;
      g.tube(m.at(u, 0.27, o), m.at(u, 0.14, o), 0.01, IRON, 3);
      if (a === 'kugel') {
        const e = anWand(m, u, -0.02, o);
        g.sphere(e.p(0, 0, 0), 0.125, 0.13, 0.125, LICHT, K.glow, 10, 7);
        g.arc(boxMap(e), 0, 0, 0.125, 0.14, 0, TAU, 14, -0.012, 0.012, IRON);
        g.arc(quer(boxMap(e)), 0, 0, 0.125, 0.14, 0, TAU, 14, -0.012, 0.012, IRON);
        g.cyl(e, 0, 0.1, 0, 0.1, 0.02, 0.08, 8, IRON, 0, false);
        g.sphere(e.p(0, -0.15, 0), 0.03, 0.04, 0.03, IRON, 0, 6, 4);
        lampe(g, m.at(u, 0, o), 4);
      } else hlaterne(g, m.at(u, -0.24, o), r, a === 'zwei' ? 0.8 : 1.05, 4);
    }
  }),
  zutat('fackel', 'Fackel', GW, 'wand', [0.5, 1.1, -0.5], [['Fackel', 'fackel'], ['Zwei gekreuzt', 'zwei'], ['Feuerschale', 'schale'], ['Kerzen', 'kerze']], (z) => {
    const { g, m, r, a, S } = z;
    if (a === 'fackel') fackelkopf(z, 0, 0.05);
    else if (a === 'zwei') {
      for (const k of [-1, 1]) fackelkopf({ ...z, m: rot(m, k * 0.13, -0.05, -k * 0.42) }, 0, 0.1, 0.85);
      RT.wappen(g, m, 0, -0.12, 0.27, r, 0.16);
    } else if (a === 'schale') {
      ST(g, m, -0.14, 0.14, -0.42, -0.2, -0.14, 0.14, stoneC(r, S.lt, 0.4));
      ST(g, m, -0.19, 0.19, -0.2, -0.1, -0.14, 0.3, stoneC(r, S.lt, 0.4));
      const e = anWand(m, 0, -0.1, 0.24);
      g.cyl(e, 0, 0, 0, 0.09, 0.21, 0.15, 11, IRON, 0, false);
      g.cyl(e, 0, 0.12, 0, 0.19, 0.17, 0.04, 9, hex(0xff7a1e), K.fire);
      for (let i = 0; i < 16; i++) g.leaf(e.p(r.r(-0.11, 0.11), 0.16 + r() * 0.34, r.r(-0.11, 0.11)), 0.26 * (1 - i / 30), [0, 1, 0], r.p([hex(0xffa028), hex(0xff6a12), hex(0xffd45a)]), K.fire);
      g.out.fire.push([...e.p(0, 0.35, 0), 0]);
      lampe(g, m.at(0, 0.2, 0.5), 5);
    } else {
      g.hx(m, -0.05, 0.05, -0.2, 0.2, -0.14, 0.05, IRON);
      g.arc(m, 0, 0.27, 0.05, 0.075, 0, TAU, 8, 0, 0.03, GOLD);
      for (const [u, v, o] of [[-0.19, 0.02, 0.2], [0, 0.1, 0.27], [0.19, 0.02, 0.2]]) {
        const e = anWand(m, u, v, o);
        ast(g, z.f, [[0, -0.12, 0.03, 0.016], [u * 0.7, -0.15, o * 0.6, 0.015], [u, v - 0.02, o, 0.013]], 5, IRON);
        g.cyl(e, 0, -0.02, 0, 0.05, 0.065, 0.03, 8, IRON);
        g.cyl(e, 0, 0, 0, 0.026, 0.024, 0.15, 7, hex(0xf3ead2));
        g.leaf(e.p(0, 0.2, 0), 0.075, [0, 1, 0], hex(0xffc04a), K.fire);
        g.leaf(e.p(0, 0.19, 0), 0.06, [0, 1, 0], hex(0xffe08a), K.fire);
      }
      lampe(g, m.at(0, 0.2, 0.4), 3);
    }
  }),
  zutat('zunftschild', 'Schild', GW, 'wand', [0.9, 1.1, -0.9], [['Bäcker', 'brezel'], ['Gasthaus', 'krug'], ['Schneider', 'schere'], ['Schuster', 'stiefel'], ['Schmied', 'hammer'], ['Fischer', 'fisch'], ['Kaufmann', 'waage'], ['Schlosser', 'schluessel'], ['Buchladen', 'buch'], ['Badehaus', 'zuber'], ['Stern', 'stern'], ['Krone', 'krone']], (z) => {
    const { g, m, r, S, a } = z;
    grund(g, m, 0.12, -0.75, 0.12, IRON, 0.04);
    RT.ausleger(g, m, 0, 0, a, S, r, 1.05);
  }),
  zutat('wappen', 'Wappen', GW, 'wand', [1.0, 1.2, -0.6], [['Schild', 'schild'], ['In Stein', 'stein'], ['Löwenkopf', 'loewe'], ['Gekreuzte Schwerter', 'schwert'], ['Mit Bändern', 'band']], (z) => {
    const { g, m, r, S, a } = z;
    if (a === 'stein') {
      steinig(g, () => {
        g.hx(m, -0.5, 0.5, -0.55, 0.45, -0.18, 0.06, stoneC(r, S.lt, 0.3));
        for (const k of [-1, 1]) g.hx(m, k * 0.52 - 0.07, k * 0.52 + 0.07, -0.6, 0.5, -0.18, 0.14, stoneC(r, S.lt, 0.4));
        g.hx(m, -0.64, 0.64, -0.72, -0.58, -0.18, 0.18, stoneC(r, S.lt, 0.4));
        g.hx(m, -0.64, 0.64, 0.45, 0.56, -0.18, 0.18, stoneC(r, S.lt, 0.4));
        g.hq(m, -0.6, 0.6, -0.08, 0.08, 0.56, 0.86, -0.18, 0.13, stoneC(r, S.lt, 0.4));
      });
      RT.wappen(g, m, 0, -0.03, 0.6, r, 0.075);
    } else if (a === 'loewe') {
      // Löwenkopf mit Ring im Maul
      const c = r.p([GOLD, Z.BRONZE, vary(r, S.lt, 0.05)]);
      steinig(g, () => g.arc(m, 0, 0, 0, 0.4, 0, TAU, 14, -0.18, 0.07, stoneC(r, S.lt, 0.3)));
      for (let i = 0; i < 13; i++) {
        const t = (i / 13) * TAU;
        g.sphere(m.at(Math.cos(t) * 0.22, Math.sin(t) * 0.23 + 0.03, 0.11), 0.085, 0.085, 0.07, mal(c, i % 2 ? 0.78 : 0.9), 0, 6, 4);
      }
      g.sphere(m.at(0, 0.03, 0.14), 0.19, 0.19, 0.14, c, 0, 10, 7);
      g.sphere(m.at(0, -0.05, 0.26), 0.09, 0.07, 0.06, mixc(c, WEISS, 0.15), 0, 8, 5);
      g.sphere(m.at(0, -0.01, 0.31), 0.035, 0.025, 0.02, DARK, 0, 5, 3);
      for (const k of [-1, 1]) {
        g.sphere(m.at(k * 0.07, 0.08, 0.255), 0.024, 0.02, 0.018, DARK, 0, 5, 4);
        g.sphere(m.at(k * 0.14, 0.2, 0.15), 0.05, 0.055, 0.035, c, 0, 6, 4);
      }
      g.arc(m, 0, -0.2, 0.13, 0.165, 0, TAU, 14, 0.24, 0.275, IRON);
    } else {
      if (a === 'schwert')
        for (const k of [-1, 1]) {
          const q = rot(m, 0, 0, k * 0.78),
            c = hex(0xc4ccd2);
          g.hq(q, -0.045, 0.045, -0.05, 0.05, -0.62, 0.42, 0.04 + k * 0.01, 0.075 + k * 0.01, c, 0);
          g.hq(q, -0.004, 0.004, -0.045, 0.045, -0.78, -0.62, 0.04 + k * 0.01, 0.075 + k * 0.01, c);
          g.hx(q, -0.17, 0.17, 0.42, 0.47, 0.02, 0.1, GOLD);
          g.hx(q, -0.03, 0.03, 0.47, 0.64, 0.03, 0.09, hex(0x5a3222));
          g.sphere(q.at(0, 0.68, 0.06), 0.05, 0.05, 0.04, GOLD, 0, 6, 4);
        }
      grund(g, m, 0.4, -0.2, 0.25, S.tc, 0.09);
      RT.wappen(g, m, 0, 0, a === 'schwert' ? 0.45 : 0.62, r, 0.12);
      if (a === 'band')
        for (const k of [-1, 1]) {
          const c = r.p([S.fa, ROT, S.fb]);
          for (let i = 0; i < 6; i++) {
            const p = (t) => [k * (0.3 + t * 0.32 + 0.06 * Math.sin(t * 7)), 0.42 - t * 0.95],
              [q, e] = [p(i / 6), p((i + 1) / 6)];
            g.quad(m.at(q[0] - 0.07, q[1], 0.1 + 0.03 * (i % 2)), m.at(q[0] + 0.07, q[1] + 0.03, 0.1 + 0.03 * (i % 2)), m.at(e[0] + 0.07, e[1] + 0.03, 0.1 + 0.03 * ((i + 1) % 2)), m.at(e[0] - 0.07, e[1], 0.1 + 0.03 * ((i + 1) % 2)), vary(r, c, 0.1), K.cloth);
          }
        }
    }
  }),
  zutat('banner', 'Banner', GW, 'wand', [1.0, 2.1, -1.9], [['Lang', 'lang'], ['Breit', 'breit'], ['Fahne schräg', 'fahne'], ['Wimpelkette', 'wimpel'], ['Drei schmale', 'drei']], (z) => {
    const { g, m, r, S, a } = z;
    if (a === 'fahne') return RT.fahne(g, m, 0, -1.5, S.fa, r.is(0.5) ? LEINEN : S.fb, r);
    if (a === 'wimpel') {
      const w = Math.min(4, z.frei[0] * 1.8, z.frei[1] * 1.8),
        b = Math.max(1.6, w);
      for (const k of [-1, 1]) {
        g.tube(m.at((k * b) / 2, -0.15, -0.1), m.at((k * b) / 2, -0.12, 0.3), 0.022, S.tc, 5);
        g.sphere(m.at((k * b) / 2, -0.12, 0.32), 0.04, 0.04, 0.04, GOLD, 0, 6, 4);
      }
      return B2.bunting(g, m.at(-b / 2, -0.13, 0.28), m.at(b / 2, -0.13, 0.28), r, [S.fa, S.fb, LEINEN, r.p(TUCH)]);
    }
    const l = a === 'drei' ? [-0.42, 0, 0.42] : [0],
      w = { lang: 0.75, breit: 1.25, drei: 0.32 }[a],
      h = { lang: 1.8, breit: 1.35, drei: 1.4 }[a];
    for (const u of l) {
      for (const k of [-1, 1]) g.tube(m.at(u + k * w * 0.35, 0, -0.1), m.at(u + k * w * 0.35, 0, 0.2), 0.016, IRON, 4);
      P.drape(g, m, u, 0, w, u ? h * 0.85 : h, l.length > 1 ? (u ? S.fb : S.fa) : S.fa, r, 0.2);
    }
  }),
  zutat('rankpflanze', 'Rankpflanze', GP, 'wand', [1.8, 2.8], [['Efeu', 'efeu'], ['Rosen', 'rose'], ['Wein', 'wein'], ['Spalierobst', 'obst'], ['Blauregen', 'blau'], ['Herbstwein', 'herbst']], (z) => {
    const { g, m, r, S, a } = z,
      v0 = z.tief !== null && z.tief < 3 ? -z.tief : 0,
      n0 = ab(m, 0, v0),
      ho = clamp(z.frei[2] - v0 + 0.0, 1.6, a === 'obst' ? 2.4 : 3.1),
      w = 1.8,
      G0 = { efeu: hex(0x4a6b33), rose: LEAF, wein: hex(0x6a8a35), obst: hex(0x5f8640), blau: hex(0x6d9148), herbst: hex(0xb5432a) }[a],
      B = { rose: r.p([hex(0xd8392f), hex(0xe87ba0), hex(0xf3efe6), hex(0xf0b45a)]), blau: r.p([hex(0x8a6fd0), hex(0x7a5cc0), hex(0xc9b8ec)]) }[a];
    if (z.unten !== 0) {
      // Fuß: kleines Beet mit Steinen
      const e = n0.at(0, 0, 0.12);
      g.sphere([e[0], e[1] + (z.tief !== null ? 0 : -9), e[2]], 0.42, 0.09, 0.2, hex(0x4a3626), 0, 8, 4);
    }
    if (a === 'obst' || a === 'rose' || a === 'blau') {
      const c = vary(r, S.wc, 0.1);
      holz(g, () => {
        for (let i = 0; i < 5; i++) g.hx(n0, -0.8 + i * 0.4 - 0.02, -0.8 + i * 0.4 + 0.02, 0.05, ho * 0.92, -0.06, 0.12, c);
        for (let v = 0.4; v < ho * 0.92; v += 0.42) g.hx(n0, -0.88, 0.88, v - 0.018, v + 0.018, 0.1, 0.145, c);
      });
    }
    const zweig = (P0, R0) => {
        for (let i = 0; i < P0.length - 1; i++) g.tube(n0.at(P0[i][0], P0[i][1], 0.15), n0.at(P0[i + 1][0], P0[i + 1][1], 0.15), R0 * (1 - i / P0.length) + 0.007, PAL.wood[1], 4);
      },
      N = m.at(0, 0, 1).map((x, i) => x - m.at(0, 0, 0)[i]);
    N[1] = 0.35;
    if (a === 'obst') {
      zweig([[0, -0.1], [0.02, 0.5], [-0.01, 1.1], [0, ho * 0.88]], 0.05);
      const fr = r.p([hex(0xc7402e), hex(0xd9b43a), hex(0xe08a3a)]);
      for (let v = 0.45; v < ho * 0.9; v += 0.42) for (const k of [-1, 1]) {
        zweig([[0, v - 0.08], [k * 0.3, v + 0.02], [k * 0.8, v + 0.05]], 0.026);
        for (let u = 0.12; u < 0.86; u += 0.105) {
          laub(g, n0, k * u, v + 0.05, 0.06, 3, G0, r, { b: 0.08, o: 0.16, gr: [0.11, 0.18] });
          if (r.is(0.32)) g.sphere(n0.at(k * u, v - 0.03, 0.2), 0.05, 0.05, 0.05, vary(r, fr, 0.15), 0, 7, 5);
        }
      }
      return;
    }
    const viel = a === 'efeu' || a === 'herbst' ? 5 : 4;
    for (let st = 0; st < viel; st++) {
      let x = ((st + 0.5) / viel - 0.5) * 0.5,
        x1 = ((st + 0.5) / viel - 0.5) * w * 0.95;
      const P0 = [[x, -0.05]],
        L = ho * r.r(0.72, 1);
      for (let v = 0.18; v < L; v += 0.18) {
        x = lerp(x, x1, 0.22) + r.r(-0.08, 0.08);
        P0.push([x, v]);
        const d = 0.6 + 0.4 * Math.sin((v / L) * 3);
        for (let i = 0; i < 4 + 3 * d; i++) {
          const q = n0.at(x + r.r(-0.24, 0.24) * (0.5 + d * 0.7), v + r.r(-0.1, 0.1), 0.1 + r() * 0.13),
            c = a === 'herbst' ? r.p([G0, hex(0xd0672a), hex(0x8f2a26), hex(0xd89a3a)]) : G0;
          g.leaf(q, r.r(0.13, 0.24), N, vary(r, c, 0.26));
        }
        if (a === 'rose' && r.is(0.8)) for (let i = 0; i < 2; i++) {
          const q = n0.at(x + r.r(-0.22, 0.22), v + r.r(-0.08, 0.08), 0.25);
          g.leaf(q, 0.15, N, vary(r, B, 0.12), K.cloth);
          g.leaf(q, 0.1, N, mal(B, 0.8), K.cloth);
        }
        if (a === 'blau' && v > 0.7 && r.is(0.8)) {
          const q = n0.at(x + r.r(-0.2, 0.2), v, 0.24);
          for (let i = 0; i < 7; i++) g.leaf([q[0] + r.r(-0.04, 0.04) * (1 - i / 8), q[1] - i * 0.055, q[2] + r.r(-0.03, 0.03)], 0.13 * (1 - i / 10), N, vary(r, B, 0.16), K.cloth);
        }
        if (a === 'wein' && v > 0.7 && r.is(0.34)) {
          const q = n0.at(x + r.r(-0.15, 0.15), v, 0.25);
          for (let i = 0; i < 6; i++) g.sphere([q[0] + r.r(-0.04, 0.04) * (1 - i / 7), q[1] - i * 0.032, q[2] + r.r(-0.03, 0.03)], 0.04, 0.042, 0.04, vary(r, hex(0x4c2f5a), 0.25), 0, 4, 2);
        }
      }
      zweig(P0, 0.035);
    }
  }, [0.5, 2]),
  zutat('uhr', 'Uhr', GW, 'wand', [1.4, 1.4, -0.7], [['Rund', 'rund'], ['Mit Dächlein', 'dach'], ['Große Uhr', 'gross'], ['Mit Kuckuck', 'kuckuck']], (z) => {
    const { g, m, r, S, a } = z;
    g.uhren = [];
    if (a === 'kuckuck') {
      holz(g, () => {
        g.hx(m, -0.42, 0.42, -0.45, 0.4, -0.2, 0.2, vary(r, S.wc, 0.1));
        g.hq(m, -0.42, 0.42, -0.02, 0.02, 0.4, 0.85, -0.2, 0.2, vary(r, S.wc, 0.1));
        for (const k of [-1, 1]) g.beam(m, k * 0.6, 0.3, 0, 0.95, 0.07, -0.2, 0.36, vary(r, S.tc, 0.1));
        g.hx(m, -0.5, 0.5, -0.52, -0.44, -0.2, 0.28, vary(r, S.tc, 0.1));
        g.hx(m, -0.1, 0.1, 0.47, 0.67, 0.19, 0.22, mal(S.tc, 0.7));
      });
      Z.taube(g, z.f, 0, 0.5, 0.3, 0, r);
      RT.uhrwerk(g, vor(m, 0.2), 0, -0.02, 0.27, { pic: 0 }, S);
      const n = g.n,
        p = m.at(0, -0.5, 0.06);
      g.tube(m.at(0, -0.5, 0.06), m.at(0, -0.95, 0.06), 0.012, GOLD, 4);
      g.arc(m, 0, -1.0, 0, 0.08, 0, TAU, 9, 0.05, 0.08, GOLD);
      schwing(g, n, p, 0.5, 1);
      for (const k of [-1, 1]) {
        g.tube(m.at(k * 0.2, -0.5, 0.1), m.at(k * 0.2, -0.75 - (k > 0 ? 0.18 : 0), 0.1), 0.006, IRON, 3);
        ast(g, z.f, [[k * 0.2, -0.74 - (k > 0 ? 0.18 : 0), 0.1, 0.02], [k * 0.2, -0.82 - (k > 0 ? 0.18 : 0), 0.1, 0.035], [k * 0.2, -0.93 - (k > 0 ? 0.18 : 0), 0.1, 0.008]], 6, hex(0x6b4a2e));
      }
    } else {
      const R = a === 'gross' ? 0.78 : 0.5;
      g.cyl({ p: (x, y, q) => m.at(x, q, y - 0.3) }, 0, 0, 0, R + 0.1, R + 0.1, 0.34, 20, S.lt);
      if (a === 'gross') steinig(g, () => g.arc(m, 0, 0, R + 0.1, R + 0.3, 0, TAU, 18, -0.15, 0.17, () => stoneC(r, S.lt, 0.5)));
      RT.uhrwerk(g, vor(m, 0.04), 0, 0, R, {}, S);
      if (a === 'dach') {
        for (const k of [-1, 1]) T.buege(g, m, k * 0.66, 0.1, 0.62, 0.42, S.tc, 0.08);
        T.pult(z, -0.88, 0.88, 0.66, 1.0, 0.58);
      }
    }
    // Zeiger laufen mit der Spielzeit, im Bildchen stehen sie
    RT.zeiger(g);
  }),
  zutat('sonnenuhr', 'Sonnenuhr', GW, 'wand', [1.2, 1.2, -0.6], [['Rund', 'rund'], ['Eckig', 'tafel'], ['Mit Gesicht', 'gesicht']], (z) => {
    const { g, m, r, S, a } = z,
      c = mixc(PAL.plaster[3], S.pc, 0.25),
      d = mixc(S.pt, IRON, 0.3),
      y = a === 'tafel' ? 0.34 : a === 'gesicht' ? 0.12 : 0.2;
    if (a === 'tafel') malgrund(z, 1.1, 1.0, c, d);
    else {
      malgrund(z, 1.0, 1.0, c, d, 1);
      steinig(g, () => g.arc(m, 0, 0, 0.5, 0.6, 0, TAU, 16, -0.1, 0.1, () => stoneC(r, S.lt, 0.5)));
    }
    const n = 9;
    for (let i = 0; i < n; i++) {
      const t = Math.PI + 0.12 + (i / (n - 1)) * (Math.PI - 0.24),
        e = a === 'tafel' ? Math.min(0.47 / Math.max(0.01, Math.abs(Math.cos(t))), 0.76 / Math.max(0.01, Math.abs(Math.sin(t)))) : Math.min(0.42, 0.62);
      const R1 = a === 'tafel' ? e : -y * Math.sin(t) + Math.sqrt(Math.max(0, 0.42 * 0.42 - (y * Math.cos(t)) ** 2));
      g.beam(m, Math.cos(t) * 0.2, y + Math.sin(t) * 0.2, Math.cos(t) * R1, y + Math.sin(t) * R1, i % 2 ? 0.015 : 0.028, 0.04, 0.062, d);
    }
    g.arc(m, 0, y, 0, a === 'gesicht' ? 0.15 : 0.08, 0, TAU, 12, 0.04, 0.07, GOLD);
    if (a === 'gesicht') {
      for (let i = 0; i < 12; i++) g.hq(rot(m, 0, y, (i / 12) * TAU), -0.028, 0.028, -0.003, 0.003, 0.15, 0.24, 0.045, 0.066, i % 2 ? GOLD : hex(0xd8752e));
      for (const k of [-1, 1]) g.sphere(m.at(k * 0.055, y + 0.035, 0.072), 0.016, 0.018, 0.008, DARK, 0, 5, 4);
      g.arc(m, 0, y - 0.01, 0.055, 0.07, Math.PI + 0.5, TAU - 0.5, 6, 0.07, 0.078, DARK);
    }
    g.tube(m.at(0, y, 0.04), m.at(0, y - 0.24, 0.36), 0.013, IRON, 4);
    g.tube(m.at(0, y - 0.22, 0.05), m.at(0, y - 0.24, 0.35), 0.009, IRON, 3);
  }),
  zutat('wandmalerei', 'Wandmalerei', GW, 'wand', [1.8, 1.5, -0.75], [['Lebensbaum', 'baum'], ['Sonne', 'sonne'], ['Blumenranke', 'ranke'], ['Vögel', 'vogel'], ['Berge', 'berg'], ['Schiff', 'schiff']], (z) => {
    const { g, m, r, S, a } = z,
      w = 1.7,
      h = 1.4,
      c = mixc(PAL.plaster[r.i(4)], hex(0xf3ead6), 0.6),
      rand = r.p([S.pt, S.fa, hex(0x8a3b2e), hex(0x3f6a7a)]),
      gr = hex(0x5f8a48),
      // gemalte Scheibe oder ein Stück davon: flach vor dem Grund
      scheibe = (b, u, v, R, o, k, n = 10, t0 = 0, t1 = TAU) => {
        const p = (i) => b.at(u + Math.cos(t0 + ((t1 - t0) * i) / n) * R, v + Math.sin(t0 + ((t1 - t0) * i) / n) * R, o);
        for (let i = 0; i < n; i += 2) g.quad(b.at(u, v, o), p(i), p(i + 1), p(Math.min(n, i + 2)), k);
      },
      kr = (u, v, R, k, e = 0, n = 10) => scheibe(m, u, v, R, 0.056 + e * 0.004, k, n),
      bogen = (l, b, k, e = 0) => {
        for (let i = 0; i < l.length - 1; i++) g.beam(m, ...l[i], ...l[i + 1], b, 0.04, 0.057 + e * 0.004, k);
      },
      blatt = (u, v, t, s, k, e = 1) => {
        const q = rot(m, u, v, t, s);
        g.hq(q, -0.02, 0.02, -0.05, 0.05, 0, 0.07, 0.04, 0.056 + e * 0.004, k);
        g.hq(q, -0.05, 0.05, -0.003, 0.003, 0.07, 0.2, 0.04, 0.056 + e * 0.004, k);
      },
      bluete = (u, v, s, k) => {
        for (let i = 0; i < 6; i++) kr(u + Math.cos(i * 1.047) * s * 0.6, v + Math.sin(i * 1.047) * s * 0.6, s * 0.42, k, 2, 7);
        kr(u, v, s * 0.36, hex(0xf0c040), 3, 7);
      },
      vogel = (u, v, s, d, k) => {
        const q = { at: (x, y, o) => m.at(u + x * d * s, v + y * s, o) };
        scheibe(q, 0, 0, 0.13, 0.066, k, 10);
        scheibe(q, 0.12, 0.12, 0.075, 0.067, k, 10);
        g.hq(q, 0.18, 0.19, 0.25, 0.255, 0.1, 0.14, 0.04, 0.066, hex(0xe0902f));
        g.beam(q, -0.08, 0, -0.34, -0.1, 0.09, 0.04, 0.065, mal(k, 0.75));
        scheibe(q, -0.02, 0.01, 0.075, 0.07, mal(k, 0.7), 10);
        scheibe(q, 0.14, 0.135, 0.014, 0.072, DARK, 6);
      };
    if (a === 'sonne') malgrund(z, 1.4, 1.4, mixc(c, hex(0x7fb0cc), 0.35), rand, 1);
    else malgrund(z, w, h, a === 'berg' || a === 'schiff' ? mixc(c, hex(0x8fbcd4), 0.45) : c, rand);
    if (a === 'baum') {
      bogen([[0, -0.6], [0.02, -0.2], [0, 0.15], [0, 0.42]], 0.07, hex(0x7a5232));
      for (const k of [-1, 1]) for (const [v, l] of [[-0.25, 0.62], [0.05, 0.55], [0.28, 0.34]]) {
        const p = [[0, v], [k * l * 0.5, v + 0.05], [k * l * 0.9, v + 0.18], [k * l, v + 0.3]];
        bogen(p, 0.035, hex(0x7a5232), 1);
        for (let i = 1; i < 4; i++) for (const e of [-1, 1]) blatt(...p[i], e * 0.9 + 0.2 * k, 0.8, gr);
        bluete(k * l, v + 0.34, 0.09, i3(r, S, v));
      }
      bluete(0, 0.48, 0.12, S.bl);
      for (const k of [-1, 1]) vogel(k * 0.36, -0.45, 0.8, -k, S.fa);
    } else if (a === 'sonne') {
      for (let i = 0; i < 16; i++) {
        const q = rot(m, 0, 0, (i / 16) * TAU);
        g.hq(q, -0.07, 0.07, -0.004, 0.004, 0.28, i % 2 ? 0.46 : 0.6, 0.04, 0.06, i % 2 ? hex(0xd8752e) : GOLD);
      }
      kr(0, 0, 0.31, hex(0xf0b838), 2, 18);
      for (const k of [-1, 1]) {
        kr(k * 0.1, 0.07, 0.032, hex(0x4a3020), 3, 7);
        kr(k * 0.17, -0.05, 0.05, hex(0xe08a4a), 3, 8);
        bogen([[k * 0.05, 0.14], [k * 0.1, 0.16], [k * 0.15, 0.13]], 0.02, hex(0x9a5a22), 3);
      }
      g.arc(m, 0, -0.03, 0.11, 0.14, Math.PI + 0.5, TAU - 0.5, 8, 0.04, 0.07, hex(0x9a3a22));
    } else if (a === 'ranke') {
      for (const k of [-1, 1]) {
        const p = [];
        for (let i = 0; i <= 9; i++) p.push([k * (0.05 + i * 0.075), -0.05 + Math.sin(i * 0.95) * 0.3 * (0.4 + i / 14)]);
        bogen(p, 0.035, gr, 1);
        p.forEach((q, i) => i && blatt(...q, i % 2 ? 0.6 : 2.6, 0.9, vary(r, gr, 0.2)));
        for (const i of [3, 6, 9]) bluete(p[i][0], p[i][1] + (i === 6 ? -0.02 : 0.02), 0.13, i === 6 ? S.bl2 : S.bl);
      }
      bluete(0, 0, 0.19, S.bl);
      for (const k of [-1, 1]) kr(k * 0.66, k * 0.02 - 0.5, 0.05, ROT, 2);
    } else if (a === 'vogel') {
      bogen([[-0.75, -0.3], [-0.3, -0.22], [0.2, -0.28], [0.75, -0.18]], 0.05, hex(0x7a5232), 1);
      for (let i = 0; i < 11; i++) blatt(-0.7 + i * 0.14, -0.25 + (i % 2 ? 0.02 : -0.04), i % 2 ? 0.4 : 2.8, 0.85, vary(r, gr, 0.2));
      vogel(-0.35, 0.02, 1.35, 1, S.fa);
      vogel(0.36, 0.03, 1.35, -1, S.fb);
      kr(-0.03, 0.42, 0.05, ROT, 2);
      kr(0.05, 0.42, 0.05, ROT, 2);
      g.hq(m, -0.005, 0.02, -0.075, 0.095, 0.29, 0.41, 0.04, 0.064, ROT);
    } else if (a === 'berg') {
      for (const [u, b, y, k] of [[-0.4, 0.5, 0.42, hex(0x7d8f9c)], [0.38, 0.45, 0.3, hex(0x93a3ad)], [0, 0.4, 0.12, hex(0x6a7d72)]]) {
        const e = u ? 0 : 1;
        g.hq(m, u - b * 0.95, Math.min(0.79, u + b), u - 0.02, u + 0.02, -0.35, y, 0.04, 0.056 + e * 0.005, k);
        if (u) g.hq(m, u - b * 0.24, u + b * 0.24, u - 0.02, u + 0.02, y - 0.19, y + 0.004, 0.04, 0.0585, WEISS);
      }
      g.hx(m, -0.79, 0.79, -0.64, -0.33, 0.04, 0.063, gr);
      kr(0.52, 0.48, 0.1, hex(0xf0b838), 1, 12);
      for (let i = 0; i < 7; i++) {
        const u = -0.68 + i * 0.22;
        for (const e of [0, 1]) g.hq(m, u - 0.075 + e * 0.02, u + 0.075 - e * 0.02, u - 0.004, u + 0.004, -0.42 + e * 0.11, -0.2 + e * 0.1, 0.04, 0.069, hex(0x3f6238));
      }
      g.hx(m, -0.1, 0.1, -0.56, -0.44, 0.04, 0.071, WEISS);
      g.hq(m, -0.14, 0.14, -0.01, 0.01, -0.44, -0.33, 0.04, 0.073, ROT);
    } else {
      g.hq(m, -0.32, 0.32, -0.5, 0.5, -0.38, -0.18, 0.04, 0.064, hex(0x8a5632));
      g.hx(m, -0.02, 0.02, -0.18, 0.5, 0.04, 0.062, hex(0x5a3a24));
      g.hq(m, 0.04, 0.42, 0.04, 0.09, -0.1, 0.46, 0.04, 0.062, WEISS);
      g.hq(m, -0.38, -0.05, -0.09, -0.05, -0.1, 0.38, 0.04, 0.062, S.fa);
      g.hq(m, 0, 0.2, 0, 0.01, 0.5, 0.58, 0.04, 0.064, ROT);
      for (const [y, e] of [[-0.42, 0], [-0.53, 1]]) for (let i = 0; i < 8; i++) scheibe(m, -0.7 + i * 0.2 + e * 0.06 - 0.02, y, 0.1, 0.069 + e * 0.004, e ? hex(0x4f88a8) : hex(0x6fa6c2), 6, 0, Math.PI);
      g.hx(m, -0.79, 0.79, -0.64, -0.52, 0.04, 0.071, hex(0x4f88a8));
      kr(-0.5, 0.42, 0.09, hex(0xf0b838), 1, 12);
    }
  }),
  zutat('nische', 'Nische', GW, 'wand', [0.9, 1.6, -0.6], [['Heiligenfigur', 'heilig'], ['Kerzen', 'kerze'], ['Vase', 'vase'], ['Eule', 'eule'], ['Bücher', 'buch']], (z) => {
    const { g, m, r, S, a } = z,
      h = 0.95;
    if (a === 'heilig') {
      grund(g, m, 0.7, -0.5, 0.8, S.lt, 0.02);
      RT.figur(g, vor(m, 0.03), 0, -0.45, 1.05, S, r);
      T.lampe(g, m.at(0, 0, 0.4), 1.6);
      for (const k of [-1, 1]) {
        const e = anWand(m, k * 0.33, -0.45, 0.24);
        g.cyl(e, 0, 0, 0, 0.03, 0.028, 0.1, 6, hex(0xf3ead2));
        g.leaf(e.p(0, 0.15, 0), 0.07, [0, 1, 0], hex(0xffc04a), K.fire);
      }
      return;
    }
    // tiefer Kasten vor der Wand, innen hell
    const w = 0.56,
      A = P.mkArch(w),
      t = 0.26,
      s = -0.45 + h - A.rise;
    grund(g, m, w + 0.1, -0.5, s, NACHT, 0.03);
    g.arc(m, 0, s, 0, w / 2 + 0.02, 0, Math.PI, 8, -0.1, 0.03, NACHT);
    const hell = mal(mixc(S.pc, LICHT, 0.25), 0.62),
      bo = (t) => [Math.cos(t) * (w / 2 + 0.02), s + Math.sin(t) * (A.rise + 0.02)];
    g.hx(m, -w / 2 - 0.02, w / 2 + 0.02, -0.47, s + 0.01, 0, 0.036, hell);
    for (let i = 0; i < 8; i += 2) g.quad(m.at(0, s, 0.037), ...[i, i + 1, i + 2].map((j) => m.at(...bo((j / 8) * Math.PI), 0.037)), hell);
    A.ring(g, m, 0, s, 0.13, -0.1, t, () => stoneC(r, S.lt, 0.5));
    for (const k of [-1, 1]) P.quoins(g, m, (k * w) / 2, k, -0.45, s, S.lt, r, { o0: -0.1, o1: t - 0.01, w: [0.12, 0.17], over: 0, h: 0.24 });
    ST(g, m, -0.46, 0.46, -0.57, -0.45, -0.15, t + 0.12, stoneC(r, S.lt, 0.4));
    const e = anWand(m, 0, -0.45, 0.19);
    if (a === 'kerze')
      for (const [x, k] of [[-0.17, 0.2], [-0.06, 0.34], [0.07, 0.26], [0.18, 0.15]]) {
        g.cyl(e, x, 0, r.r(-0.03, 0.05), 0.036, 0.034, k, 7, hex(0xf3ead2));
        g.leaf(e.p(x, k + 0.055, 0.01), 0.085, [0, 1, 0], hex(0xffb43a), K.fire);
        g.leaf(e.p(x, k + 0.045, 0.01), 0.06, [0, 1, 0], hex(0xffe08a), K.fire);
      }
    else if (a === 'vase') {
      Z.krug(g, e, 0, 0, 0, 0.8, r);
      Z.busch(g, e.p(0, 0.43, 0), 0.16, r, { n: 20, b: 9, cs: [S.bl, S.bl2], s: 0.13 });
    } else if (a === 'eule') {
      const c = r.p([hex(0x8a6b4a), hex(0xa89478), hex(0xd8cbb4)]);
      dreh(g, e, [[0.06, 0], [0.115, 0.06], [0.125, 0.17], [0.09, 0.27], [0.105, 0.34], [0.07, 0.42], [0.01, 0.44]], 10, () => vary(r, c, 0.08), { qz: 0.9 });
      for (const k of [-1, 1]) {
        g.sphere(e.p(k * 0.045, 0.34, 0.085), 0.045, 0.045, 0.02, WEISS, 0, 8, 5);
        g.sphere(e.p(k * 0.045, 0.34, 0.1), 0.026, 0.026, 0.014, hex(0xf0b030), 0, 7, 4);
        g.sphere(e.p(k * 0.045, 0.34, 0.111), 0.013, 0.013, 0.008, DARK, 0, 5, 3);
        g.cyl(e, k * 0.07, 0.4, 0, 0.03, 0.002, 0.08, 4, mal(c, 0.8), 0, false);
        g.sphere(e.p(k * 0.115, 0.17, 0), 0.03, 0.12, 0.08, mal(c, 0.75), 0, 6, 5);
      }
      g.cyl({ p: (x, y, q) => e.p(x, 0.315 - q, 0.1 + y) }, 0, 0, 0, 0.016, 0.002, 0.045, 4, hex(0xd8902f), 0, false);
      for (let i = 0; i < 6; i++) g.sphere(e.p(((i % 3) - 1) * 0.045, 0.1 + ((i / 3) | 0) * 0.07, 0.115), 0.02, 0.012, 0.008, mal(c, 0.65), 0, 5, 3);
    } else
      for (let x = -0.24; x < 0.2; ) {
        const b = r.r(0.04, 0.075),
          k = r.r(0.24, 0.38);
        g.box(e, x + b / 2, 0, -0.02, b * 0.92, k, 0.2, vary(r, r.p(TUCH), 0.12));
        g.box(e, x + b / 2, k * 0.78, -0.018, b * 0.95, 0.018, 0.202, GOLD);
        x += b;
      }
    lampe(g, m.at(0, 0, 0.45), 2);
  }),
  zutat('flaschenzug', 'Flaschenzug', GW, 'wand', [1.0, 2.6, -2.0], [['Mit Kiste', 'kiste'], ['Mit Sack', 'sack'], ['Mit Fass', 'fass'], ['Mit Heu', 'heu'], ['Korb', 'korb']], (z) => {
    const { g, m, r, S, a } = z,
      l = 1.15,
      L = z.tief !== null ? clamp(z.tief * 0.5, 0.6, 1.5) : 1.2;
    holz(g, () => {
      g.hx(m, -0.09, 0.09, 0.16, 0.36, -0.3, l, vary(r, S.tc, 0.1));
      g.hx(m, -0.08, 0.08, -0.6, 0.3, -0.14, 0.12, vary(r, S.tc, 0.1));
      g.beam(quer(m), 0.05, -0.45, 0.72, 0.18, 0.11, -0.055, 0.055, vary(r, S.tc, 0.1));
      // kleines Dach über dem Balken
      for (const k of [-1, 1]) g.hex8([m.at(0, 0.56, -0.1), m.at(0, 0.56, l + 0.12), m.at(k * 0.28, 0.32, l + 0.12), m.at(k * 0.28, 0.32, -0.1), m.at(0, 0.61, -0.1), m.at(0, 0.61, l + 0.12), m.at(k * 0.3, 0.37, l + 0.12), m.at(k * 0.3, 0.37, -0.1)], vary(r, S.c2, 0.12));
    });
    const q = quer(m),
      o = l - 0.2;
    g.arc(q, o, 0.02, 0.03, 0.13, 0, TAU, 11, -0.035, 0.035, vary(r, PAL.wood[2], 0.1));
    for (const k of [-1, 1]) g.hx(m, k * 0.055 - 0.012, k * 0.055 + 0.012, -0.06, 0.18, o - 0.03, o + 0.03, IRON);
    // Seil von der Wand über die Rolle, die Last pendelt
    g.tube(m.at(0, 0.13, o - 0.06), m.at(0.12, -0.9, 0.12), 0.014, SEIL, 4);
    g.hx(m, 0.06, 0.18, -0.98, -0.92, -0.1, 0.2, IRON);
    for (let i = 0; i < 4; i++) g.arc(m, 0.12, -1.0 - i * 0.02, 0.07 + i * 0.012, 0.095 + i * 0.012, 0, TAU, 9, 0.1 + i * 0.012, 0.125 + i * 0.012, SEIL);
    const n = g.n,
      p = m.at(0, 0.02, o + 0.12);
    g.tube(p, m.at(0, -L + 0.3, o + 0.12), 0.014, SEIL, 4);
    g.arc(q, o + 0.12, -L + 0.26, 0.03, 0.05, -2.2, 2.6, 7, -0.012, 0.012, IRON);
    const e = anWand(m, 0, -L - 0.42, o + 0.12);
    const strick = (x, y, zz) => g.tube(m.at(0, -L + 0.22, o + 0.12), e.p(x, y, zz), 0.012, SEIL, 3);
    if (a === 'kiste') {
      mini.crate(g, gross(e, 0.8), r);
      for (const x of [-0.2, 0.2]) for (const y of [-0.2, 0.2]) strick(x, 0.36, y);
    } else if (a === 'sack') {
      mini.sack(g, gross(e, 0.95), r);
      strick(0, 0.5, 0);
    } else if (a === 'fass') {
      const b = { p: (x, y, w) => e.p(y - 0.32, 0.22 + x, w) };
      g.cyl(b, 0, 0, 0, 0.17, 0.22, 0.32, 10, vary(r, PAL.wood[0], 0.1));
      g.cyl(b, 0, 0.32, 0, 0.22, 0.17, 0.32, 10, vary(r, PAL.wood[0], 0.1));
      for (const y of [0.09, 0.52]) g.cyl(b, 0, y, 0, 0.21, 0.21, 0.035, 10, IRON);
      for (const x of [-0.2, 0.2]) strick(x, 0.4, 0);
    } else if (a === 'heu') {
      g.sphere(e.p(0, 0.22, 0), 0.3, 0.24, 0.26, HO.HEU, 0, 9, 6);
      for (let i = 0; i < 40; i++) {
        const t = r() * TAU,
          b = r.r(-1, 1.3);
        HO.heu(g, e.p(Math.cos(t) * 0.28 * Math.cos(b), 0.22 + Math.sin(b) * 0.24, Math.sin(t) * 0.25 * Math.cos(b)), [Math.cos(t), b, Math.sin(t)], r);
      }
      strick(0, 0.44, 0);
      g.tube(e.p(-0.3, 0.22, 0), e.p(0, 0.47, 0), 0.014, SEIL, 3);
      g.tube(e.p(0.3, 0.22, 0), e.p(0, 0.47, 0), 0.014, SEIL, 3);
    } else {
      Z.korb(g, e, 0, 0, 0, 0.24, 0.24, r);
      const c = r.p([hex(0xc7402e), hex(0x7fa03a), hex(0xe0902f)]);
      for (let i = 0; i < 10; i++) g.sphere(e.p(Math.sin(i * 2.4) * 0.05 * Math.sqrt(i), 0.24 + (i < 4 ? 0.05 : 0), Math.cos(i * 2.4) * 0.05 * Math.sqrt(i)), 0.06, 0.06, 0.06, vary(r, c, 0.15), 0, 6, 4);
      for (const x of [-0.22, 0.22]) strick(x, 0.24, 0);
    }
    schwing(g, n, p, L + 0.4, 0.55);
  }),
  zutat('markise', 'Markise', GW, 'wand', [2.4, 0.9, -0.5], [['Gestreift', 'streif'], ['Rot', 'rot'], ['Mit Stangen', 'stange'], ['Rund', 'rund'], ['Leinen', 'leinen']], (z) => {
    const { g, m, r, S, a } = z,
      w = 2.3,
      c = a === 'rot' ? hex(0xb8392e) : a === 'leinen' ? hex(0xe6d8b8) : S.fa,
      t = a === 'stange' ? 1.7 : 1.05,
      h = a === 'stange' ? 0.45 : 0.55;
    if (a === 'rund') {
      // Tonne aus Stoff
      const n = 8;
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
        const q = (x, y) => {
          const t0 = (y / 4) * 1.5;
          return m.at(((x / n) * 2 - 1) * (w / 2), 0.3 - 0.62 * (1 - Math.cos(t0)), 0.04 + Math.sin(t0) * 0.85);
        };
        g.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), i % 2 ? c : LEINEN, K.cloth);
      }
      for (const k of [-1, 1]) for (let j = 0; j < 4; j++) {
        const q = (y) => {
          const t0 = (y / 4) * 1.5;
          return m.at((k * w) / 2, 0.3 - 0.62 * (1 - Math.cos(t0)), 0.04 + Math.sin(t0) * 0.85);
        };
        g.quad(m.at((k * w) / 2, -0.28, 0.04), q(j), q(j + 1), m.at((k * w) / 2, -0.28, 0.04), k > 0 ? c : LEINEN, K.cloth);
      }
      for (let i = 0; i < n; i++) g.arc(m, -w / 2 + ((i + 0.5) * w) / n, -0.27, 0, w / n / 2, Math.PI, TAU, 5, 0.87, 0.885, i % 2 ? c : LEINEN, K.cloth);
      return;
    }
    markise(g, m, -w / 2, w / 2, 0.3, t, r, a === 'leinen' ? mal(c, 0.86) : c, h);
    H(g, m, -w / 2 - 0.05, w / 2 + 0.05, 0.25, 0.34, -0.12, 0.08, S.tc);
    g.tube(m.at(-w / 2, 0.3 - h, 0.05 + t), m.at(w / 2, 0.3 - h, 0.05 + t), 0.022, S.tc, 5);
    if (a === 'stange')
      for (const k of [-1, 1]) {
        const u = (k * w) / 2 - k * 0.05,
          y = z.h(u, t);
        H(g, m, u - 0.04, u + 0.04, Math.min(y - 0.15, -0.6), 0.3 - h, t, t + 0.08, vary(r, S.tc, 0.1));
        g.sphere(m.at(u, 0.36 - h, t + 0.04), 0.06, 0.06, 0.06, GOLD, 0, 6, 4);
      }
    else for (const k of [-1, 1]) g.tube(m.at((k * w) / 2 - k * 0.05, -0.5, -0.05), m.at((k * w) / 2 - k * 0.05, 0.3 - h, t), 0.018, IRON, 4);
  }, [0.6, 1.7]),
  zutat('waescheleine', 'Wäscheleine', GW, 'wand', [2.4, 0.9, -0.8], [['An der Wand', 'wand'], ['Zum Pfosten', 'pfosten'], ['Teppiche', 'teppich'], ['Kräuterbündel', 'kraut'], ['Fische', 'fisch']], (z) => {
    const { g, m, r, S, a } = z,
      w = 2.3,
      frei = a === 'pfosten' && z.tief !== null && z.tief < 4;
    if (frei) {
      const L = 3.4,
        y = z.h(0, L),
        v = Math.max(y + 1.9, -0.9);
      H(g, m, -0.06, 0.06, y - 0.3, v + 0.12, L - 0.06, L + 0.06, vary(r, S.tc, 0.1));
      H(g, m, -0.3, 0.3, v, v + 0.07, L - 0.04, L + 0.04, vary(r, S.tc, 0.1));
      g.hx(m, -0.06, 0.06, -0.1, 0.1, -0.14, 0.09, IRON);
      B2.laundry(g, m.at(0, 0, 0.1), m.at(0, v + 0.06, L), r);
      return;
    }
    const o = 0.42;
    for (const k of [-1, 1]) {
      holz(g, () => {
        g.hx(m, (k * w) / 2 - 0.05, (k * w) / 2 + 0.05, -0.32, 0.1, -0.14, 0.07, vary(r, S.tc, 0.1));
        g.beam(quer(m, (k * w) / 2), 0, 0.02, o + 0.1, 0.02, 0.07, -0.035, 0.035, vary(r, S.tc, 0.1));
        g.beam(quer(m, (k * w) / 2), 0.03, -0.26, o - 0.05, 0.0, 0.05, -0.028, 0.028, vary(r, S.tc, 0.1));
      });
    }
    const [p, q] = [m.at(-w / 2, 0.05, o), m.at(w / 2, 0.05, o)];
    if (a === 'wand' || a === 'pfosten') B2.laundry(g, p, q, r);
    else {
      const an = (t) => m.at(lerp(-w / 2, w / 2, t), 0.05 - 0.09 * Math.sin(t * Math.PI), o);
      for (let i = 0; i < 8; i++) g.tube(an(i / 8), an((i + 1) / 8), a === 'teppich' ? 0.03 : 0.012, a === 'teppich' ? S.wc : SEIL, 4);
      if (a === 'teppich')
        for (let i = 0; i < 3; i++) {
          const u = -0.76 + i * 0.76,
            c = r.p(TUCH);
          P.drape(g, m, u, 0.03, 0.55, r.r(0.75, 1.05), c, r, o + 0.05);
        }
      else
        for (let i = 0; i < 9; i++) {
          const t = (i + 0.7) / 9.4,
            e = an(t),
            n = g.n;
          if (a === 'fisch') {
            const c = vary(r, r.p([hex(0x9fb0b8), hex(0xb8a98a), hex(0x8a98a4)]), 0.1),
              s = r.r(0.8, 1.2),
              F = new Frame(e[0], e[1], e[2], r.r(-0.5, 0.5));
            g.tube(e, F.p(0, -0.05, 0), 0.006, SEIL, 3);
            ast(g, F, [[0, -0.05, 0, 0.012], [0, -0.1, 0, 0.03 * s, 0.05 * s], [0, -0.05 - 0.17 * s, 0, 0.028 * s, 0.062 * s], [0, -0.05 - 0.32 * s, 0, 0.01, 0.016], [0, -0.05 - 0.4 * s, 0, 0.008, 0.06 * s]], 6, c);
          } else {
            const c = r.p([hex(0x8aa65a), hex(0x9a7ac8), hex(0xd8b04a), hex(0x6f8a4a), hex(0xc8604a)]);
            for (let j = 0; j < 5; j++) g.tube(e, [e[0] + r.r(-0.05, 0.05), e[1] - 0.17, e[2] + r.r(-0.05, 0.05)], 0.006, hex(0x7f8a4a), 3);
            for (let j = 0; j < 11; j++) g.leaf([e[0] + r.r(-0.08, 0.08), e[1] - 0.14 - r() * 0.2, e[2] + r.r(-0.08, 0.08)], r.r(0.08, 0.13), [0, -0.6, 0.5], vary(r, j % 3 ? hex(0x7f9450) : c, 0.2), j % 3 ? K.leaf : K.cloth);
            g.sphere(e, 0.025, 0.035, 0.025, SEIL, 0, 5, 4);
          }
          schwing(g, n, e, 0.45, 0.6);
        }
    }
  }, [0.6, 1.8]),
  zutat('strebe', 'Strebe', GW, 'wand', [0.7, 2.6], [['Strebepfeiler', 'pfeiler'], ['Holzstütze', 'holz'], ['Konsole', 'konsole'], ['Maueranker', 'anker'], ['Halbsäule', 'saeule']], (z) => {
    const { g, m, r, S, a } = z,
      v0 = z.tief !== null && z.tief < 3 ? -z.tief : 0,
      n = ab(m, 0, v0),
      un = z.h(0, 0.7) - v0 - 0.3;
    if (a === 'pfeiler') {
      const l = [[un, 0.9, 0.78, 0.46], [0.9, 1.75, 0.55, 0.4], [1.75, 2.45, 0.34, 0.34]];
      l.forEach(([y0, y1, o, b], i) => {
        for (let y = y0; y < y1 - 0.02; ) {
          let e = Math.min(y1, y + r.r(0.28, 0.42));
          if (y1 - e < 0.15) e = y1;
          g.brick(n, -b / 2 - r() * 0.02, b / 2 + r() * 0.02, y, e, -0.2, o + r() * 0.03, stoneC(r, S.sc, 0.6));
          y = e;
        }
        steinig(g, () => g.hex8([n.at(-b / 2 - 0.05, y1, -0.1), n.at(b / 2 + 0.05, y1, -0.1), n.at(b / 2 + 0.05, y1 + 0.3, -0.1), n.at(-b / 2 - 0.05, y1 + 0.3, -0.1), n.at(-b / 2 - 0.05, y1 - 0.05, o + 0.06), n.at(b / 2 + 0.05, y1 - 0.05, o + 0.06), n.at(b / 2 + 0.05, y1 + 0.03, o + 0.06), n.at(-b / 2 - 0.05, y1 + 0.03, o + 0.06)], stoneC(r, S.lt, 0.4)));
      });
    } else if (a === 'holz') {
      const y = z.h(0, 1.2) - v0;
      holz(g, () => {
        g.beam(quer(n), 1.2, y + 0.06, 0, 2.3, 0.19, -0.09, 0.09, vary(r, S.tc, 0.1));
        g.beam(quer(n), 0.62, y + 0.05, 0, 1.15, 0.13, -0.06, 0.06, vary(r, S.tc, 0.1));
        g.hx(n, -0.16, 0.16, 0.9, 2.65, -0.14, 0.1, vary(r, S.tc, 0.1));
        for (const o of [1.1, 0.55]) g.hx(n, -0.3, 0.3, y - 0.1, y + 0.1, o - 0.1, o + 0.14, vary(r, S.tc, 0.15));
      });
    } else if (a === 'konsole') {
      for (let i = 0; i < 4; i++) ST(g, m, -0.17, 0.17, 0.9 + i * 0.17, 1.07 + i * 0.17, -0.2, 0.16 + i * 0.13, stoneC(r, S.lt, 0.4));
      ST(g, m, -0.25, 0.25, 1.58, 1.68, -0.2, 0.66, stoneC(r, S.lt, 0.4));
      g.sphere(m.at(0, 0.86, 0.06), 0.12, 0.12, 0.1, S.lt, 0, 8, 6);
      const e = anWand(m, 0, 1.68, 0.38);
      if (r.is(0.5)) Z.kuebel(g, e, 0, 0, 0, 0.17, 0.22, r), Z.busch(g, e.p(0, 0.38, 0), 0.24, r, { n: 26, b: 9, cs: [S.bl, S.bl2], s: 0.16 });
      else T.katze(g, e.sub(0, 0, 0, r.r(-0.6, 0.6)), r, 'sitz');
    } else if (a === 'anker') {
      const k = r.i(3),
        y = 1.3,
        c = IRON;
      g.sphere(m.at(0, y, 0.12), 0.06, 0.06, 0.05, c, 0, 7, 5);
      if (k === 0) for (const e of [-1, 1]) for (const d of [-1, 1]) {
        g.beam(m, 0, y, e * 0.34, y + d * 0.5, 0.055, -0.1, 0.13, c);
        g.arc(m, e * 0.28, y + d * 0.56, 0.05, 0.095, 0, TAU, 8, 0.04, 0.125, c);
      } else if (k === 1) {
        g.hx(m, -0.035, 0.035, y - 0.6, y + 0.6, -0.1, 0.13, c);
        for (const d of [-1, 1]) g.arc(m, d * 0.12, y + d * 0.6, 0.09, 0.15, d > 0 ? 0 : Math.PI, d > 0 ? Math.PI : TAU, 9, 0.04, 0.13, c);
      } else {
        g.arc(m, 0, y, 0.26, 0.33, 0, TAU, 16, 0, 0.13, c);
        for (let i = 0; i < 4; i++) g.beam(m, Math.cos(i * 0.785) * 0.42, y + Math.sin(i * 0.785) * 0.42, -Math.cos(i * 0.785) * 0.42, y - Math.sin(i * 0.785) * 0.42, 0.045, -0.05, 0.12, c);
      }
    } else {
      const e = z.f.sub(0, v0, 0.02);
      steinig(g, () => {
        g.hx(n, -0.26, 0.26, un, 0.22, -0.2, 0.36, stoneC(r, S.lt, 0.4));
        g.hx(n, -0.26, 0.26, 2.38, 2.55, -0.2, 0.36, stoneC(r, S.lt, 0.4));
      });
      dreh(g, e, [[0.22, 0.22], [0.24, 0.3], [0.19, 0.38], [0.175, 0.44], [0.175, 1.2], [0.15, 2.05], [0.19, 2.12], [0.16, 2.17], [0.26, 2.38]], 14, vary(r, S.lt, 0.05));
      for (const k of [-1, 0, 1]) g.sphere(e.p(k * 0.16, 2.26, k ? 0.12 : 0.22), 0.06, 0.1, 0.05, vary(r, S.lt, 0.05), 0, 6, 5);
    }
  }, [0.6, 1.6]),
  zutat('regenrinne', 'Regenrinne', GW, 'wand', [1.0, 3.0], [['Mit Fass', 'fass'], ['Kupferrohr', 'kupfer'], ['Wasserspeier', 'speier'], ['Mit Trog', 'trog']], (z) => {
    const { g, m, r, S, a } = z,
      v0 = z.tief !== null && z.tief < 4 ? -z.tief : 0,
      n = ab(m, 0, v0),
      ho = clamp(z.frei[2] - v0 + 0.05, 2, 6),
      c = a === 'kupfer' ? r.p(KUPFER) : r.p([hex(0x5a5148), hex(0x6a7478), KUPFER[0]]);
    if (a === 'speier') {
      // Drachenkopf, aus dem es tropft
      const f = z.f,
        k = vary(r, S.lt, 0.06);
      ST(g, m, -0.2, 0.2, 2.2, 2.6, -0.2, 0.16, stoneC(r, S.lt, 0.4));
      ast(g, f, [[0, 2.4, 0.05, 0.17], [0, 2.45, 0.35, 0.13], [0, 2.47, 0.65, 0.11], [0, 2.44, 0.84, 0.13, 0.12], [0, 2.4, 1.02, 0.09, 0.06]], 9, k);
      ast(g, f, [[0, 2.33, 0.8, 0.08], [0, 2.28, 1.0, 0.055, 0.03]], 7, mal(k, 0.85));
      for (const e of [-1, 1]) {
        ast(g, f, [[e * 0.07, 2.53, 0.82, 0.035], [e * 0.12, 2.63, 0.7, 0.025], [e * 0.13, 2.7, 0.58, 0.004]], 5, mal(k, 0.8));
        g.sphere(f.p(e * 0.075, 2.5, 0.92), 0.025, 0.025, 0.025, DARK, 0, 5, 4);
        const fl = [[e * 0.12, 2.5, 0.25], [e * 0.5, 2.78, 0.12], [e * 0.42, 2.45, 0.2], [e * 0.14, 2.36, 0.4]].map((p) => f.p(...p));
        g.quad(...fl, mal(k, 0.9));
        g.quad(...[...fl].reverse(), mal(k, 0.85));
      }
      if (z.tief !== null) {
        const y = z.h(0, 1.15);
        const e = z.f.sub(0, y, 1.25);
        steinig(g, () => g.arc({ at: (u, v, o) => e.p(u, o, v) }, 0, 0, 0.32, 0.46, 0, TAU, 12, -0.2, 0.22, () => stoneC(r, S.lt, 0.6)));
        Z.wasser(g, e, 0.15, 0.33, r, { N: 12 });
        Z.strahl(g, f.p(0, 2.32, 1.03), e.p(0, 0.15, 0), 0.02, r, 0.02);
      }
      return;
    }
    const o = 0.17,
      R = 0.055,
      p = (u, v, q) => n.at(u, v, q),
      ziel = a === 'kupfer' ? [0, z.h(0, 0.3) - v0 + 0.1, 0.38] : [0, 1.0, 0.4],
      l = [[0, ho + 0.02, 0.32], [0, ho - 0.2, 0.32], [0, ho - 0.42, o], [0, ziel[1] + 0.32, o], [0, ziel[1], ziel[2]]];
    for (let i = 0; i < l.length - 1; i++) g.tube(p(...l[i]), p(...l[i + 1]), R, vary(r, c, 0.05), 8);
    for (const q of l.slice(1, -1)) g.sphere(p(...q), R * 1.12, R * 1.12, R * 1.12, c, 0, 8, 5);
    // Trichter oben
    g.cyl(new Frame(...p(0, ho - 0.02, 0.32)), 0, 0, 0, 0.07, 0.17, 0.2, 9, vary(r, c, 0.05), 0, false);
    g.cyl(new Frame(...p(0, ho + 0.17, 0.32)), 0, 0, 0, 0.18, 0.18, 0.035, 9, mal(c, 0.85));
    for (let v = ziel[1] + 0.6; v < ho - 0.5; v += 0.95) {
      g.cyl(new Frame(...p(0, v, o)), 0, 0, 0, R + 0.018, R + 0.018, 0.05, 8, mal(c, 0.75));
      g.hx(n, -0.03, 0.03, v, v + 0.05, -0.12, o, IRON);
    }
    if (a === 'kupfer') {
      const e = z.f.sub(0, z.h(0, 0.5), 0.55);
      for (let i = 0; i < 5; i++) g.sphere(e.p(r.r(-0.25, 0.25), 0.02, r.r(-0.2, 0.2)), r.r(0.07, 0.13), 0.06, r.r(0.07, 0.12), vary(r, S.sc, 0.15), 0, 7, 4);
    } else if (a === 'fass') {
      const e = T.auf(z, 0, 0.5, r(), 0.25);
      g.cyl(e, 0, -0.1, 0, 0.36, 0.36, 0.16, 9, stoneC(r, S.sc, 0.4));
      const b = gross(e.sub(0, 0.06, 0), 1.0),
        w = vary(r, PAL.wood[0], 0.12);
      g.mk = M.wood;
      g.cyl(b, 0, 0, 0, 0.26, 0.33, 0.42, 12, w);
      g.cyl(b, 0, 0.42, 0, 0.33, 0.27, 0.42, 12, w, 0, false);
      g.mk = 0;
      for (const y of [0.1, 0.36, 0.62]) g.cyl(b, 0, y, 0, 0.29 + Math.sin((y / 0.84) * Math.PI) * 0.055, 0.295 + Math.sin(((y + 0.05) / 0.84) * Math.PI) * 0.055, 0.05, 12, IRON);
      g.cyl(b, 0, 0.72, 0, 0.27, 0.26, 0.03, 12, mal(w, 0.4));
      Z.wasser(g, b, 0.765, 0.255, r, { N: 12 });
    } else {
      const e = T.auf(z, 0, 0.52, 0, 0.4);
      steinig(g, () => {
        const b = boxMap(e),
          k = () => stoneC(r, S.lt, 0.5);
        g.hx(b, -0.6, 0.6, -0.2, 0.18, -0.3, 0.3, k());
        for (const s of [-1, 1]) {
          g.hx(b, -0.6, 0.6, 0.18, 0.52, s * 0.25 - 0.06, s * 0.25 + 0.06, k());
          g.hx(b, s * 0.54 - 0.07, s * 0.54 + 0.07, 0.18, 0.52, -0.2, 0.2, k());
        }
      });
      const y = 0.42;
      g.quad(e.p(-0.5, y, -0.2), e.p(-0.5, y, 0.2), e.p(0.5, y, 0.2), e.p(0.5, y, -0.2), hex(0x5f8a96), K.solid, null, null, [0, 1, 0]);
      Z.eimer(g, e, 0.85, 0, 0.1, r);
    }
  }, [0.7, 1.3]),
  zutat('vogelhaus', 'Nistkasten', GW, 'wand', [0.6, 0.9, -0.4], [['Häuschen', 'haus'], ['Schwalbennest', 'schwalbe'], ['Futterhaus', 'futter'], ['Doppelt', 'zwei'], ['Aus Kürbis', 'kuerbis']], (z) => {
    const { g, m, r, S, a } = z,
      sp = (u, v, o, c, d = 1) => {
        // kleiner Vogel
        const e = new Frame(...m.at(u, v, o), z.f.r + d * 1.2);
        ast(g, e, [[0, 0.06, -0.15, 0.008, 0.02], [0, 0.05, -0.06, 0.03], [0, 0.055, 0, 0.045], [0, 0.085, 0.045, 0.034], [0, 0.1, 0.06, 0.02]], 7, c);
        g.sphere(e.p(0, 0.105, 0.05), 0.034, 0.033, 0.036, c, 0, 7, 5);
        g.sphere(e.p(0, 0.05, 0.03), 0.034, 0.04, 0.03, mixc(c, hex(0xf0c890), 0.6), 0, 6, 4);
        g.cyl({ p: (x, y, q) => e.p(x, 0.1 - q, 0.08 + y) }, 0, 0, 0, 0.012, 0.001, 0.035, 4, hex(0xd8902f), 0, false);
        for (const k of [-1, 1]) g.sphere(e.p(k * 0.027, 0.115, 0.066), 0.006, 0.006, 0.006, DARK, 0, 4, 3);
        for (const k of [-1, 1]) g.tube(e.p(k * 0.015, 0.02, 0.01), e.p(k * 0.015, -0.005, 0.015), 0.004, hex(0x8a5a2a), 3);
      },
      farbe = () => r.p([hex(0x4f88c0), hex(0xc05a3a), hex(0x8a7050), hex(0xd8b43a), hex(0x3f3a38)]),
      haus = (u, v, s, c) => {
        const q = { at: (x, y, o) => m.at(u + x * s, v + y * s, o * s) };
        holz(g, () => {
          g.hx(q, -0.17, 0.17, -0.2, 0.12, -0.12, 0.27, vary(r, c, 0.08));
          g.hq(q, -0.17, 0.17, -0.01, 0.01, 0.12, 0.3, -0.12, 0.27, vary(r, c, 0.08));
          for (const k of [-1, 1]) g.beam(q, k * 0.27, 0.05, 0, 0.345, 0.04, -0.12, 0.36, vary(r, S.c2, 0.12));
          g.hx(q, -0.2, 0.2, -0.23, -0.19, -0.12, 0.33, vary(r, S.tc, 0.1));
        });
        g.arc(q, 0, 0.02, 0, 0.062, 0, TAU, 9, 0.26, 0.278, NACHT);
        g.arc(q, 0, 0.02, 0.058, 0.08, 0, TAU, 10, 0.26, 0.285, mixc(c, WEISS, 0.6));
        g.tube(q.at(0, -0.09, 0.26), q.at(0, -0.09, 0.38), 0.012 * s, S.tc, 4);
      };
    if (a === 'haus') {
      haus(0, 0, 1.1, S.pt);
      if (r.is(0.7)) sp(0.02, -0.105, 0.37, farbe(), r.p([-1, 1]));
    } else if (a === 'zwei') {
      haus(-0.22, 0.14, 0.9, S.pt);
      haus(0.24, -0.1, 0.8, S.pt2);
      sp(-0.22, 0.05, 0.31, farbe(), 1);
    } else if (a === 'schwalbe') {
      ST(g, m, -0.3, 0.3, 0.22, 0.3, -0.1, 0.34, stoneC(r, S.lt, 0.3));
      for (const u of [-0.13, 0.15]) {
        const c = hex(0x7d6a54);
        for (let i = 0; i < 26; i++) {
          const t = r() * Math.PI,
            b = r() * 1.4;
          g.sphere(m.at(u + Math.cos(t) * 0.13 * Math.cos(b), 0.2 - Math.sin(b) * 0.18, 0.04 + Math.sin(t) * 0.16 * Math.cos(b)), 0.04, 0.035, 0.04, vary(r, c, 0.18), 0, 5, 3);
        }
        g.sphere(m.at(u, 0.17, 0.04), 0.13, 0.17, 0.15, mal(c, 0.8), 0, 8, 6);
        for (const k of [-1, 0, 1]) {
          g.sphere(m.at(u + k * 0.05, 0.19, 0.17), 0.028, 0.026, 0.028, hex(0x2c2a30), 0, 6, 4);
          g.cyl({ p: (x, y, q) => m.at(u + k * 0.05 + x, 0.2 + q, 0.19 + y) }, 0, 0, 0, 0.015, 0.001, 0.035, 4, hex(0xe8a030), 0, false);
        }
      }
      sp(0.32, 0.3, 0.2, hex(0x2c3448), -1);
    } else if (a === 'futter') {
      holz(g, () => {
        g.beam(quer(m), -0.1, -0.26, 0.4, -0.26, 0.07, -0.04, 0.04, S.tc);
        g.beam(quer(m), 0, -0.5, 0.28, -0.28, 0.05, -0.03, 0.03, S.tc);
        g.hx(m, -0.26, 0.26, -0.22, -0.18, 0.1, 0.56, vary(r, S.wc, 0.1));
        for (const k of [-1, 1]) for (const o of [0.14, 0.52]) g.hx(m, k * 0.22 - 0.018, k * 0.22 + 0.018, -0.18, 0.08, o - 0.018, o + 0.018, S.tc);
        for (const k of [-1, 1]) g.beam(m, k * 0.34, 0.05, 0, 0.3, 0.045, 0.04, 0.62, vary(r, S.c2, 0.1));
      });
      g.sphere(m.at(0, -0.18, 0.33), 0.17, 0.04, 0.15, hex(0xc9a35a), 0, 8, 4);
      sp(-0.12, -0.17, 0.42, farbe(), 1);
      sp(0.13, -0.17, 0.3, farbe(), -1);
    } else {
      const n = g.n,
        p = m.at(0, 0.38, 0.28),
        e = anWand(m, 0, -0.1, 0.28),
        c = vary(r, r.p([hex(0xd9852f), hex(0xc9a35a), hex(0x8a9a4a)]), 0.1);
      g.tube(m.at(0, 0.38, -0.12), m.at(0, 0.4, 0.32), 0.018, IRON, 4);
      const k = g.n;
      g.tube(p, e.p(0, 0.3, 0), 0.01, SEIL, 3);
      dreh(g, e, [[0.02, -0.16], [0.14, -0.11], [0.18, 0], [0.14, 0.11], [0.07, 0.18], [0.045, 0.26], [0.02, 0.32]], 12, (i) => (i % 2 ? c : mal(c, 0.88)), { falt: 0.02 });
      g.arc(boxMap(e), 0, 0.01, 0, 0.055, 0, TAU, 9, 0.15, 0.19, NACHT);
      g.tube(e.p(0, -0.08, 0.15), e.p(0, -0.08, 0.26), 0.009, S.tc, 4);
      schwing(g, k, p, 0.6, 0.6);
    }
  }),
  zutat('geweih', 'Trophäe', GW, 'wand', [1.0, 1.1, -0.4], [['Geweih', 'geweih'], ['Hufeisen', 'huf'], ['Kranz', 'kranz'], ['Anker', 'anker'], ['Wagenrad', 'rad'], ['Schilde', 'schilde']], (z) => {
    const { g, m, r, S, a } = z;
    if (a === 'geweih') {
      grund(g, m, 0.3, -0.25, 0.1, S.tc, 0.04);
      return geweih(g, vor(m, 0.03), 0, 0, 0.8, r);
    }
    if (a === 'huf') {
      g.arc(m, 0, 0, 0.12, 0.19, -0.9, Math.PI + 0.9, 12, -0.1, 0.12, IRON);
      for (let i = 0; i < 6; i++) g.sphere(m.at(Math.cos(-0.5 + i * 0.83) * 0.155, Math.sin(-0.5 + i * 0.83) * 0.155, 0.12), 0.013, 0.013, 0.01, hex(0xc8ccd0), 0, 5, 3);
      for (let i = 0; i < 5; i++) laub(g, m, -0.12 + i * 0.06, -0.17, 0.03, 2, LEAF, r, { b: 0.05, o: 0.1, gr: [0.07, 0.11], bl: S.bl, blp: 0.6 });
    } else if (a === 'kranz') {
      for (let i = 0; i < 46; i++) {
        const t = (i / 46) * TAU,
          R = 0.3 + r.r(-0.05, 0.05);
        g.leaf(m.at(Math.cos(t) * R, Math.sin(t) * R, 0.08 + r() * 0.1), r.r(0.12, 0.19), [Math.cos(t) * 0.4, 0.4 + Math.sin(t) * 0.4, 0.8], vary(r, hex(0x4a6b38), 0.25));
        if (i % 4 === 0) g.sphere(m.at(Math.cos(t) * R, Math.sin(t) * R, 0.17), 0.026, 0.026, 0.026, r.p([ROT, ROT, GOLD]), 0, 6, 4);
      }
      g.arc(m, 0, 0, 0.27, 0.33, 0, TAU, 14, -0.1, 0.1, hex(0x4a5a34));
      for (const k of [-1, 1]) {
        g.arc(m, k * 0.085, -0.3, 0.03, 0.085, 0, TAU, 8, 0.16, 0.19, ROT);
        g.beam(m, 0, -0.31, k * 0.12, -0.56, 0.07, 0.15, 0.17, mal(ROT, 0.85));
      }
      g.sphere(m.at(0, -0.3, 0.19), 0.045, 0.045, 0.03, mal(ROT, 0.8), 0, 6, 4);
    } else if (a === 'anker') {
      g.hx(m, -0.035, 0.035, -0.4, 0.38, -0.08, 0.14, IRON);
      g.hx(m, -0.22, 0.22, 0.24, 0.3, 0.04, 0.13, PAL.wood[0]);
      g.arc(m, 0, 0.45, 0.05, 0.085, 0, TAU, 9, 0.05, 0.12, IRON);
      g.arc(m, 0, -0.06, 0.32, 0.385, Math.PI + 0.25, TAU - 0.25, 11, 0.04, 0.14, IRON);
      for (const k of [-1, 1]) g.hq(rot(m, k * 0.345, -0.14, k * -0.1), -0.08, 0.08, -0.005, 0.005, -0.06, 0.12, 0.03, 0.15, IRON);
      const P0 = [];
      for (let i = 0; i <= 12; i++) P0.push([Math.sin(i * 0.75) * 0.15, 0.42 - i * 0.075]);
      for (let i = 0; i < 12; i++) g.tube(m.at(...P0[i], i % 4 < 2 ? 0.17 : 0.06), m.at(...P0[i + 1], (i + 1) % 4 < 2 ? 0.17 : 0.06), 0.02, SEIL, 5);
    } else if (a === 'rad') {
      holz(g, () => {
        g.arc(m, 0, 0, 0.38, 0.47, 0, TAU, 16, 0.02, 0.13, () => vary(r, S.wc, 0.1));
        for (let i = 0; i < 8; i++) g.beam(m, Math.cos(i * 0.785) * 0.07, Math.sin(i * 0.785) * 0.07, Math.cos(i * 0.785) * 0.4, Math.sin(i * 0.785) * 0.4, 0.045, 0.045, 0.105, vary(r, S.wc, 0.1));
        g.arc(m, 0, 0, 0.02, 0.1, 0, TAU, 9, -0.14, 0.18, S.tc);
      });
      g.arc(m, 0, 0, 0.465, 0.485, 0, TAU, 16, 0.015, 0.135, IRON);
      for (let i = 0; i < 9; i++) laub(g, m, Math.cos(3.6 + i * 0.25) * 0.42, Math.sin(3.6 + i * 0.25) * 0.42, 0.06, 4, LEAF, r, { b: 0.05, o: 0.13, gr: [0.1, 0.16], bl: i % 2 ? S.bl : S.bl2, blp: 0.8 });
    } else {
      for (const [u, v, c, R] of [[-0.27, 0.05, S.fa, 0.25], [0.27, 0.05, S.fb, 0.25], [0, -0.1, r.p(TUCH), 0.3]]) {
        const o = u ? 0.04 : 0.1;
        for (let i = 0; i < 4; i++) g.arc(m, u, v, 0.02, R * 0.88, i * 1.571, (i + 1) * 1.571, 4, u ? -0.14 : 0.0, o + 0.05, i % 2 ? c : LEINEN);
        g.arc(m, u, v, R * 0.86, R, 0, TAU, 14, o - 0.04, o + 0.075, IRON);
        g.sphere(m.at(u, v, o + 0.06), R * 0.24, R * 0.24, 0.05, GOLD, 0, 8, 5);
        for (let i = 0; i < 8; i++) g.sphere(m.at(u + Math.cos(i * 0.785) * R * 0.93, v + Math.sin(i * 0.785) * R * 0.93, o + 0.078), 0.012, 0.012, 0.008, GOLD, 0, 4, 3);
      }
    }
  }),
  zutat('werkzeugwand', 'Werkzeug an der Wand', GW, 'wand', [1.5, 1.4, -0.6], [['Garten', 'garten'], ['Werkbrett', 'brett'], ['Pfannen', 'pfanne'], ['Leiter', 'leiter'], ['Regal', 'regal']], (z) => {
    const { g, m, r, S, a } = z;
    if (a === 'garten') {
      H(g, m, -0.7, 0.7, 0.42, 0.52, -0.14, 0.11, vary(r, S.tc, 0.1));
      const w = PAL.wood[2];
      [['rechen', -0.5], ['schaufel', -0.17], ['gabel', 0.17], ['sense', 0.5]].forEach(([t, u]) => {
        const e = rot(m, u, 0.45, r.r(-0.04, 0.04));
        g.tube(m.at(u, 0.47, 0.1), m.at(u, 0.47, 0.19), 0.014, IRON, 4);
        g.tube(e.at(0, 0.1, 0.16), e.at(0, -0.85, 0.16), 0.02, vary(r, w, 0.1), 5);
        if (t === 'rechen') {
          g.hx(e, -0.2, 0.2, -0.9, -0.85, 0.13, 0.19, vary(r, w, 0.1));
          for (let i = 0; i < 6; i++) g.hx(e, -0.17 + i * 0.068 - 0.008, -0.17 + i * 0.068 + 0.008, -1.0, -0.9, 0.14, 0.17, IRON);
        } else if (t === 'schaufel') g.hq(e, -0.07, 0.07, -0.11, 0.11, -1.12, -0.82, 0.14, 0.175, hex(0x8a8f92));
        else if (t === 'gabel') {
          g.hx(e, -0.09, 0.09, -0.87, -0.83, 0.145, 0.175, IRON);
          for (const x of [-0.08, 0, 0.08]) g.tube(e.at(x, -0.85, 0.16), e.at(x, -1.14, 0.17), 0.01, IRON, 4);
        } else for (let i = 0; i < 6; i++) g.beam(e, -i * 0.085, -0.86 - i * i * 0.006, -(i + 1) * 0.085, -0.86 - (i + 1) * (i + 1) * 0.006, 0.075 * (1 - i / 7), 0.15, 0.17, hex(0xaeb4b8));
      });
    } else if (a === 'brett') {
      H(g, m, -0.65, 0.65, -0.45, 0.45, -0.2, 0.06, vary(r, S.wc, 0.1));
      for (const y of [-0.42, 0.42]) H(g, m, -0.72, 0.72, y - 0.045, y + 0.045, -0.1, 0.09, vary(r, S.tc, 0.1));
      const e = (u, v) => ({ at: (x, y, o) => m.at(u + x, v + y, 0.06 + o) });
      const w = PAL.wood[0];
      let q = e(-0.45, 0.05); // Hammer
      g.hx(q, -0.02, 0.02, -0.28, 0.12, 0.01, 0.045, w);
      g.hx(q, -0.1, 0.09, 0.12, 0.2, 0, 0.07, hex(0x7a8084));
      q = e(-0.18, 0.05); // Säge
      g.hq(q, -0.05, 0.05, -0.02, 0.05, -0.3, 0.1, 0.015, 0.03, hex(0xb4babd));
      g.hx(q, -0.05, 0.07, 0.1, 0.22, 0.01, 0.05, w);
      q = e(0.1, 0.05); // Zange
      for (const k of [-1, 1]) {
        g.beam(q, k * 0.05, -0.26, 0, 0.06, 0.028, 0.01, 0.04, IRON);
        g.beam(q, 0, 0.06, k * 0.03, 0.17, 0.035, 0.01, 0.04, IRON);
      }
      q = e(0.33, 0.05); // Axt
      g.hx(q, -0.018, 0.018, -0.3, 0.2, 0.01, 0.045, w);
      g.hq(q, -0.02, 0.05, -0.02, 0.05, 0.08, 0.2, 0, 0.06, hex(0x7a8084));
      g.hq(q, 0.05, 0.13, 0.05, 0.13, 0.06, 0.22, 0.02, 0.04, hex(0xb4babd));
      for (let i = 0; i < 3; i++) g.hx(m, 0.48 + i * 0.05 - 0.012, 0.48 + i * 0.05 + 0.012, -0.1 - i * 0.05, 0.2, 0.06, 0.085, i === 1 ? w : IRON);
    } else if (a === 'pfanne') {
      g.tube(m.at(-0.65, 0.4, 0.14), m.at(0.65, 0.4, 0.14), 0.02, IRON, 5);
      for (const k of [-0.6, 0.6]) g.hx(m, k - 0.02, k + 0.02, 0.38, 0.42, -0.12, 0.14, IRON);
      for (let i = 0; i < 5; i++) {
        const u = -0.5 + i * 0.25,
          R = [0.13, 0.09, 0.15, 0.08, 0.11][i],
          c = r.p([hex(0xb4633a), hex(0x3a3836), hex(0xc8823a)]),
          n = g.n,
          e = rot(m, u, 0.4, r.r(-0.06, 0.06));
        g.arc(e, 0, -0.01, 0.018, 0.03, 0, TAU, 6, 0.13, 0.15, IRON);
        g.hx(e, -0.014, 0.014, -0.28, -0.03, 0.13, 0.15, IRON);
        g.arc(e, 0, -0.28 - R, 0, R, 0, TAU, 12, 0.11, 0.13, mal(c, 0.7));
        g.arc(e, 0, -0.28 - R, R * 0.86, R, 0, TAU, 12, 0.11, 0.19, c);
        schwing(g, n, m.at(u, 0.4, 0.14), 0.55, 0.35);
      }
    } else if (a === 'leiter') {
      for (const y of [-0.1, 0.24]) g.tube(m.at(-0.72, y, 0.16), m.at(0.72, y, 0.16), 0.03, vary(r, S.wc, 0.1), 6);
      for (let i = 0; i < 6; i++) g.tube(m.at(-0.6 + i * 0.24, -0.1, 0.16), m.at(-0.6 + i * 0.24, 0.24, 0.16), 0.02, vary(r, S.wc, 0.12), 5);
      for (const u of [-0.45, 0.45]) {
        g.hx(m, u - 0.025, u + 0.025, -0.16, -0.12, -0.12, 0.23, IRON);
        g.hx(m, u - 0.025, u + 0.025, -0.16, -0.05, 0.2, 0.23, IRON);
      }
    } else {
      for (const y of [-0.4, 0.05]) {
        H(g, m, -0.65, 0.65, y - 0.05, y, -0.16, 0.3, vary(r, S.wc, 0.1));
        for (const k of [-0.5, 0.5]) T.buege(g, m, k, y - 0.28, y - 0.05, 0.22, S.tc, 0.05);
        const f = z.f.sub(0, y, 0.16);
        for (let i = 0; i < 5; i++) {
          const u = -0.5 + i * 0.25;
          r.is(0.55) ? Z.krug(g, f, u, 0, 0, r.r(0.5, 0.75), r) : mini.pot(g, gross(f.sub(u, 0, 0), 0.42), r);
        }
      }
    }
  }),
  zutat('wandbrunnen', 'Wandbrunnen', GW, 'wand', [1.4, 1.9], [['Löwe', 'loewe'], ['Muschel', 'muschel'], ['Kupferhahn', 'hahn']], (z) => {
    const { g, m, r, S, a } = z,
      v0 = z.tief !== null && z.tief < 3 ? -z.tief : 0,
      n = ab(m, 0, v0),
      e = z.f.sub(0, v0, 0),
      k = () => stoneC(r, S.lt, 0.5);
    steinig(g, () => {
      g.hx(n, -0.5, 0.5, 0.3, 1.45, -0.25, 0.1, k());
      g.arc(n, 0, 1.45, 0, 0.5, 0, Math.PI, 9, -0.25, 0.1, k());
      g.arc(n, 0, 1.45, 0.48, 0.62, 0, Math.PI, 11, -0.2, 0.19, k);
      for (const s of [-1, 1]) g.hx(n, s * 0.55 - 0.08, s * 0.55 + 0.08, 0.3, 1.45, -0.2, 0.17, k());
      // Becken
      const N = 8,
        R = 0.72,
        un = Math.min(z.h(0, 0.8) - v0, 0) - 0.3;
      for (let i = 0; i < N; i++) {
        const q = (t, R1, y) => n.at(-Math.cos((t / N) * Math.PI) * R1, y, 0.04 + Math.sin((t / N) * Math.PI) * R1 * 0.95);
        g.hex8([q(i, R - 0.13, un), q(i + 1, R - 0.13, un), q(i + 1, R - 0.13, 0.5), q(i, R - 0.13, 0.5), q(i, R, un), q(i + 1, R, un), q(i + 1, R, 0.5), q(i, R, 0.5)], k());
        g.hex8([q(i, R - 0.16, 0.5), q(i + 1, R - 0.16, 0.5), q(i + 1, R - 0.16, 0.58), q(i, R - 0.16, 0.58), q(i, R + 0.05, 0.5), q(i + 1, R + 0.05, 0.5), q(i + 1, R + 0.05, 0.58), q(i, R + 0.05, 0.58)], k());
        g.quad(n.at(0, 0.44, 0.02), q(i, R - 0.12, 0.44), q(i + 1, R - 0.12, 0.44), n.at(0, 0.44, 0.02), hex(0x5f8a96), 0, null, null, [0, 1, 0]);
      }
    });
    let p = n.at(0, 1.1, 0.34);
    if (a === 'loewe') {
      const c = r.p([Z.BRONZE, vary(r, S.lt, 0.05), GOLD]);
      for (let i = 0; i < 11; i++) g.sphere(n.at(Math.cos((i / 11) * TAU) * 0.18, 1.2 + Math.sin((i / 11) * TAU) * 0.18, 0.15), 0.075, 0.075, 0.06, mal(c, i % 2 ? 0.78 : 0.9), 0, 6, 4);
      g.sphere(n.at(0, 1.2, 0.18), 0.15, 0.15, 0.12, c, 0, 9, 6);
      g.sphere(n.at(0, 1.13, 0.28), 0.075, 0.055, 0.055, c, 0, 7, 5);
      g.sphere(n.at(0, 1.165, 0.325), 0.026, 0.02, 0.016, DARK, 0, 5, 3);
      for (const s of [-1, 1]) g.sphere(n.at(s * 0.055, 1.24, 0.28), 0.018, 0.016, 0.014, DARK, 0, 5, 3);
    } else if (a === 'muschel') {
      for (let i = 0; i < 9; i++) {
        const t = 0.25 + (i / 8) * (Math.PI - 0.5);
        g.beam(n, 0, 1.12, Math.cos(t) * 0.33, 1.12 + Math.sin(t) * 0.33, 0.085, 0.08, 0.15 + (i % 2) * 0.03, vary(r, mixc(S.lt, hex(0xf0dcc8), 0.6), 0.06));
      }
      g.sphere(n.at(0, 1.1, 0.16), 0.08, 0.06, 0.08, S.lt, 0, 7, 5);
      p = n.at(0, 1.08, 0.24);
    } else {
      g.tube(n.at(0, 1.12, 0), n.at(0, 1.12, 0.3), 0.035, KUPFER[1], 7);
      g.tube(n.at(0, 1.12, 0.3), n.at(0, 1.02, 0.34), 0.03, KUPFER[1], 7);
      g.hx(n, -0.09, 0.09, 1.2, 1.23, 0.19, 0.22, KUPFER[1]);
      g.tube(n.at(0, 1.12, 0.205), n.at(0, 1.22, 0.205), 0.014, KUPFER[1], 5);
      Z.eimer(g, e, 0.3, 0.58, 0.5, r);
      p = n.at(0, 1.02, 0.35);
    }
    Z.strahl(g, p, n.at(0, 0.45, 0.42), 0.02, r, 0.022);
  }, [0.7, 1.4]),
];
function i3(r, S, v) {
  return v > 0.2 ? S.bl2 : v > 0 ? S.bl : ROT;
}
