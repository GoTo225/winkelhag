// Detailmodus, Katalog für den Boden. Ursprung auf dem Boden, z.h(x, z) ist die Höhe daneben: jedes Stück steht für sich,
// Pfosten reichen in die Erde. So schwebt am Hang nichts.
import * as T from './zutat-teile.js';
import * as RT from './rathaus-teile.js';
import { brote } from './gilde-teile.js';
import { hund, hundehuette, bienenkorb, WIESE } from './weite-teile.js';
import { lagerfeuer } from './wunder-teile.js';
import { gefaess } from './werk-teile.js';
const { zutat, P, Z, HO, K, M, PAL, IRON, GOLD, DARK, LEAF, FLOWERS, LEINEN, SEIL, LICHT, ROT, WEISS, KUPFER, TUCH, stoneC, hex, vary, lerp, clamp, TAU, mixc, mal, boxMap, wallMap, Frame, H, ST, holz, steinig, quer, auf, lampe, hlaterne, ast, dreh, gross, mini, katze, huhn, schwing } = T;
const GR = 'Requisiten',
  GP = 'Pflanzen',
  GT = 'Tiere',
  GA = 'Garten und Hof';
// Pfosten vom Boden bis y
const pfahl = (z, x, zz, y, b = 0.06, c = z.S.tc) => {
  const h = z.h(x, zz);
  z.g.mk = M.wood;
  z.g.box(z.f, x, h - 0.25, zz, b * 2, y - h + 0.25, b * 2, vary(z.r, c, 0.1));
  z.g.mk = 0;
};
// Tuch am Boden oder über einer Kante
const fassLieg = (z, e, c) => {
  const { g } = z,
    b = { p: (x, y, q) => e.p(y - 0.4, 0.33 + x, q) },
    k = g.mk;
  g.mk = M.wood;
  g.cyl(b, 0, 0, 0, 0.25, 0.32, 0.4, 12, c);
  g.cyl(b, 0, 0.4, 0, 0.32, 0.25, 0.4, 12, c);
  g.mk = 0;
  for (const y of [0.07, 0.27, 0.5, 0.7]) g.cyl(b, 0, y, 0, 0.262 + Math.sin(((y + 0.02) / 0.8) * Math.PI) * 0.066, 0.262 + Math.sin(((y + 0.02) / 0.8) * Math.PI) * 0.066, 0.045, 12, IRON, 0, false);
  g.mk = k;
};
const holzfarbe = (r) => vary(r, PAL.wood[r.i(3)], 0.12);
const kuerbis = (g, f, R, c, r) => {
  dreh(g, f, [[R * 0.3, 0], [R * 0.85, R * 0.18], [R, R * 0.6], [R * 0.82, R * 1.02], [R * 0.3, R * 1.2], [R * 0.08, R * 1.12]], 16, (i, j) => mal(vary(r, c, 0.05), j % 2 ? 0.84 : 1), { falt: 0.09, nf: 8 });
  ast(g, f, [[0, R * 1.05, 0, R * 0.13], [R * 0.04, R * 1.32, 0, R * 0.09], [R * 0.2, R * 1.5, 0.02, R * 0.06]], 5, hex(0x6f7a3a));
};
const REQ = [
  zutat('fass', 'Fass', GR, 'boden', [1.0, 0.9], [['Stehend', 'steh'], ['Liegend', 'lieg'], ['Mit Zapfhahn', 'zapf'], ['Offen mit Wasser', 'wasser'], ['Äpfel', 'apfel'], ['Stapel', 'stapel'], ['Bepflanzt', 'blume']], (z) => {
    const { g, r, S, a } = z;
    if (a === 'steh') {
      const n = 1 + z.R(3).i(3);
      [[0, 0], [0.62, 0.12], [0.22, 0.6]].slice(0, n).forEach(([x, y], i) => mini.barrel(g, gross(auf(z, x, y, r() * 6, 0.25), i ? 0.85 : 1), r));
    } else if (a === 'lieg' || a === 'zapf') {
      const e = auf(z, 0, 0, 0, 0.35),
        c = holzfarbe(r);
      holz(g, () => {
        for (const x of [-0.24, 0.24]) {
          g.hq(boxMap(e.sub(x, 0, 0)), -0.05, 0.05, -0.05, 0.05, -0.15, 0.1, -0.33, 0.33, S.tc);
          for (const k of [-1, 1]) g.box(e, x, 0.08, k * 0.24, 0.1, 0.14, 0.1, vary(r, S.tc, 0.1));
        }
      });
      const q = e.sub(0, 0.08, 0);
      fassLieg(z, q, c);
      if (a === 'zapf') {
        g.tube(q.p(0.42, 0.2, 0), q.p(0.55, 0.2, 0), 0.022, KUPFER[1], 6);
        g.tube(q.p(0.52, 0.2, 0), q.p(0.52, 0.12, 0), 0.018, KUPFER[1], 6);
        g.box(q, 0.5, 0.215, 0, 0.02, 0.07, 0.075, KUPFER[1]);
        const k = auf(z, 0.56, 0, 0, 0.1);
        g.cyl(k, 0, 0, 0, 0.075, 0.08, 0.17, 9, hex(0xb79a62));
        g.arc({ at: (u, v, o) => k.p(0.08 + u, 0.09 + v, o) }, 0, 0, 0.035, 0.052, -1.7, 1.7, 6, -0.012, 0.012, hex(0xb79a62));
        g.sphere(k.p(0, 0.175, 0), 0.072, 0.03, 0.072, WEISS, 0, 8, 4);
      }
    } else if (a === 'stapel') {
      const c = () => holzfarbe(r);
      for (const x of [-0.34, 0.34]) fassLieg(z, auf(z, 0, x, 0, 0.3), c());
      fassLieg(z, auf(z, 0, 0, 0, 0.4).sub(0.03, 0.56, 0), c());
      for (const k of [-0.72, 0.72]) for (const x of [-0.25, 0.25]) H(g, boxMap(auf(z, x, k, 0, 0.05)), -0.06, 0.06, -0.05, 0.13, -0.08, 0.08, S.tc);
    } else {
      const e = auf(z, 0, 0, 0, 0.28),
        c = holzfarbe(r),
        b = a === 'blume' ? 0.42 : 0.72;
      g.mk = M.wood;
      g.cyl(e, 0, -0.05, 0, 0.26, 0.33, b / 2 + 0.05, 13, c, 0, false);
      g.cyl(e, 0, b / 2, 0, 0.33, b < 0.5 ? 0.34 : 0.28, b / 2, 13, c, 0, false);
      g.mk = 0;
      for (const y of [0.08, b - 0.12]) g.cyl(e, 0, y, 0, 0.3 + (y > 0.3 ? 0.025 : 0), 0.31 + (y > 0.3 ? 0.02 : 0), 0.05, 13, IRON, 0, false);
      const R = b < 0.5 ? 0.31 : 0.26;
      g.arc({ at: (u, v, o) => e.p(u, b + o, v) }, 0, 0, R, R + 0.035, 0, TAU, 13, -0.06, 0.01, mal(c, 0.85));
      if (a === 'wasser') {
        g.cyl(e, 0, b - 0.16, 0, R, R, 0.03, 13, mal(c, 0.4));
        Z.wasser(g, e, b - 0.09, R, r, { N: 13 });
        if (r.is(0.6)) for (const [x, y] of [[0.06, 0.05], [-0.1, -0.04]]) g.leaf(e.p(x, b - 0.075, y), 0.14, [0, 1, 0], hex(0x5f8f40), K.solid);
      } else if (a === 'apfel') {
        g.cyl(e, 0, b - 0.14, 0, R, R, 0.05, 12, mal(c, 0.4));
        const k = r.p([hex(0xc7402e), hex(0x8fae3a), hex(0xe0b03a)]);
        for (let i = 0; i < 17; i++) {
          const t = Math.sqrt(i / 17) * 0.2;
          g.sphere(e.p(Math.sin(i * 2.4) * t, b - 0.02 + (0.2 - t) * 0.35, Math.cos(i * 2.4) * t), 0.065, 0.06, 0.065, vary(r, k, 0.16), 0, 7, 5);
        }
        g.sphere(auf(z, 0.42, 0.22, 0, 0.05).p(0, 0.06, 0), 0.065, 0.06, 0.065, vary(r, k, 0.1), 0, 7, 5);
      } else {
        g.cyl(e, 0, b - 0.1, 0, R, R, 0.05, 12, hex(0x46321f));
        Z.busch(g, e.p(0, b + 0.13, 0), 0.34, r, { n: 46, b: 16, cs: [S.bl, S.bl2, r.p(FLOWERS)], s: 0.19 });
      }
    }
  }, [0.5, 1.7]),
  zutat('kiste', 'Kisten', GR, 'boden', [1.2, 1.0], [['Einzeln', 'eins'], ['Stapel', 'stapel'], ['Truhe', 'truhe'], ['Schatztruhe', 'schatz'], ['Offene Kiste', 'offen']], (z) => {
    const { g, r, S, a } = z;
    if (a === 'eins') mini.crate(g, auf(z, 0, 0, r.r(-0.3, 0.3), 0.3), r);
    else if (a === 'stapel') {
      mini.crate(g, auf(z, -0.32, 0, r.r(-0.15, 0.15), 0.3), z.R(3));
      mini.crate(g, auf(z, 0.34, 0.05, r.r(-0.2, 0.2), 0.3), z.R(4));
      mini.crate(g, gross(auf(z, 0, 0, r.r(-0.3, 0.3), 0.3).sub(0, 0.5, 0), 0.85), z.R(5));
      if (r.is(0.6)) mini.sack(g, gross(auf(z, 0.2, 0.62, 0, 0.2), 0.8), r);
    } else if (a === 'offen') {
      const e = auf(z, 0, 0, 0, 0.4),
        m = boxMap(e),
        c = holzfarbe(r);
      holz(g, () => {
        g.hx(m, -0.45, 0.45, 0, 0.04, -0.3, 0.3, c);
        for (let i = 0; i < 3; i++) for (const k of [-1, 1]) {
          g.hx(m, -0.45, 0.45, 0.02 + i * 0.13, 0.13 + i * 0.13, k * 0.29 - 0.018, k * 0.29 + 0.018, vary(r, c, 0.15));
          g.hx(m, k * 0.44 - 0.018, k * 0.44 + 0.018, 0.02 + i * 0.13, 0.13 + i * 0.13, -0.27, 0.27, vary(r, c, 0.15));
        }
        const l = { at: (u, v, o) => e.sub(0.15, 0.02, 0.5, 0.25).p(u, 0.02 + o, v) };
        for (let i = 0; i < 4; i++) g.hx(l, -0.45, 0.45, -0.28 + i * 0.14, -0.15 + i * 0.14, 0, 0.03, vary(r, c, 0.15));
      });
      for (let i = 0; i < 24; i++) HO.heu(g, e.p(r.r(-0.38, 0.38), 0.3 + r() * 0.08, r.r(-0.23, 0.23)), [0, 1, 0], r);
      for (let i = 0; i < 5; i++) gefaess(g, e, -0.3 + i * 0.15, 0.2, r.r(-0.12, 0.12), r.r(0.25, 0.34), r);
    } else {
      const gold = a === 'schatz',
        e = auf(z, 0, 0, 0, 0.4),
        m = boxMap(e),
        c = r.p([PAL.wood[0], PAL.wood[1], S.pt]),
        me = gold ? GOLD : IRON,
        w = 0.42,
        d = 0.27;
      H(g, m, -w, w, 0, 0.36, -d, d, vary(r, c, 0.08));
      for (const k of [-0.32, 0, 0.32]) g.hx(m, k - 0.03, k + 0.03, 0, 0.365, -d - 0.012, d + 0.012, me);
      g.hx(m, -w - 0.01, w + 0.01, 0.3, 0.37, -d - 0.014, d + 0.014, me);
      const o = gold ? -1.15 : 0,
        q = (x, b, R) => {
          // Deckel: Halbrund um die hintere Kante gedreht
          const y = Math.sin(b) * R * 0.75,
            zz = d + Math.cos(b) * R;
          return e.p(x, 0.37 + y * Math.cos(o) - zz * Math.sin(o), -d + y * Math.sin(o) + zz * Math.cos(o));
        };
      const N = 6;
      for (let i = 0; i < N; i++) {
        const [b, k] = [(i / N) * Math.PI, ((i + 1) / N) * Math.PI];
        g.mk = M.wood;
        g.hex8([q(-w, b, d - 0.03), q(w, b, d - 0.03), q(w, k, d - 0.03), q(-w, k, d - 0.03), q(-w, b, d), q(w, b, d), q(w, k, d), q(-w, k, d)], vary(r, c, 0.1));
        g.mk = 0;
        for (const x of [-0.32, 0, 0.32]) g.hex8([q(x - 0.03, b, d), q(x + 0.03, b, d), q(x + 0.03, k, d), q(x - 0.03, k, d), q(x - 0.03, b, d + 0.015), q(x + 0.03, b, d + 0.015), q(x + 0.03, k, d + 0.015), q(x - 0.03, k, d + 0.015)], me);
      }
      for (const x of [-w + 0.01, w - 0.01]) for (let i = 0; i < N / 2; i++) {
        const l = [q(x, (i / N) * Math.PI, d - 0.01), q(x, ((i + 1) / N) * Math.PI, d - 0.01), q(x, (1 - (i + 1) / N) * Math.PI, d - 0.01), q(x, (1 - i / N) * Math.PI, d - 0.01)];
        g.quad(...l, mal(c, 0.9), 0, e.p(0, 0.45, 0));
      }
      g.hx(m, -0.06, 0.06, 0.26, 0.4, d, d + 0.035, gold ? hex(0x8a6a24) : mal(IRON, 1.3));
      for (const k of [-1, 1]) g.arc(quer(m, k * (w + 0.02)), 0, 0.2, 0.05, 0.07, Math.PI, TAU, 7, -0.014, 0.014, me);
      if (gold) {
        g.sphere(e.p(0, 0.34, 0), 0.37, 0.12, 0.22, GOLD, 0, 10, 5);
        for (let i = 0; i < 26; i++) {
          const x = r.r(-0.32, 0.32),
            y = r.r(-0.18, 0.18);
          g.cyl(e, x, 0.36 + 0.09 * (1 - (x * x) / 0.13 - (y * y) / 0.05), y, 0.035, 0.035, 0.012, 7, vary(r, GOLD, 0.15));
        }
        for (const [x, k] of [[-0.15, ROT], [0.12, hex(0x3f7ac0)], [0.22, hex(0x3f9a5a)]]) g.sphere(e.p(x, 0.46, 0.08), 0.04, 0.045, 0.04, k, 0, 5, 3);
        for (let i = 0; i < 4; i++) g.cyl(auf(z, r.r(-0.4, 0.4), 0.45 + r() * 0.2, 0, 0.03), 0, 0.005, 0, 0.035, 0.035, 0.012, 7, GOLD);
      }
    }
  }, [0.5, 1.7]),
  zutat('saecke', 'Säcke', GR, 'boden', [1.2, 0.8], [['Haufen', 'haufen'], ['Offenes Mehl', 'mehl'], ['Kartoffeln', 'kartoffel'], ['Gewürze', 'gewuerz']], (z) => {
    const { g, r, a } = z,
      sack = (e, k = 1, voll = null) => {
        const c = vary(r, hex(0xc4ae80), 0.12),
          f = gross(e, k);
        if (!voll) {
          dreh(g, f, [[0.17, 0], [0.26, 0.08], [0.27, 0.26], [0.2, 0.42], [0.07, 0.51], [0.13, 0.61]], 11, () => vary(r, c, 0.05), { falt: 0.05, nf: 5, qz: 0.85 });
          g.cyl(f, 0, 0.49, 0, 0.085, 0.085, 0.035, 8, SEIL);
          return;
        }
        dreh(g, f, [[0.18, 0], [0.25, 0.08], [0.25, 0.28], [0.22, 0.38], [0.26, 0.4], [0.27, 0.33]], 12, () => vary(r, c, 0.05), { falt: 0.04, nf: 5 });
        g.cyl(f, 0, 0.33, 0, 0.225, 0.07, 0.12, 12, voll);
      };
    if (a === 'haufen') {
      sack(auf(z, -0.3, 0, 0.3, 0.2));
      sack(auf(z, 0.25, -0.08, 1.2, 0.2), 1.05);
      sack(auf(z, 0.02, 0.35, 2, 0.2), 0.85);
      const e = auf(z, -0.03, -0.05, 0.2, 0.3);
      ast(g, e, [[-0.33, 0.58, 0, 0.07, 0.05], [-0.24, 0.58, 0, 0.17, 0.12], [0, 0.6, 0, 0.19, 0.14], [0.22, 0.58, 0, 0.17, 0.12], [0.3, 0.6, 0, 0.05], [0.38, 0.62, 0, 0.1, 0.03]], 10, () => vary(r, hex(0xc4ae80), 0.08));
    } else if (a === 'mehl') {
      sack(auf(z, -0.2, 0, 0, 0.2), 1.1, hex(0xf4efe2));
      sack(auf(z, 0.36, -0.12, 0, 0.2), 1);
      const e = auf(z, 0.18, 0.4, 0.4, 0.1);
      g.cyl(e, 0, 0, 0, 0.13, 0.16, 0.12, 10, PAL.wood[2]);
      g.cyl(e, 0, 0.09, 0, 0.14, 0.03, 0.07, 10, hex(0xf4efe2));
    } else if (a === 'kartoffel') {
      sack(auf(z, 0, 0, 0, 0.2), 1.1, hex(0xa88450));
      const p = (e, y = 0.045) => g.sphere(e.p(0, y, 0), r.r(0.05, 0.075), r.r(0.04, 0.05), r.r(0.045, 0.06), vary(r, hex(0xb8925a), 0.15), 0, 7, 5);
      for (let i = 0; i < 13; i++) p(auf(z, 0, 0, 0, 0.2).sub(Math.sin(i * 2.4) * 0.05 * Math.sqrt(i), 0.44 - i * 0.004, Math.cos(i * 2.4) * 0.05 * Math.sqrt(i)));
      for (let i = 0; i < 8; i++) p(auf(z, 0.15 + r() * 0.4, 0.2 + r() * 0.35, r() * 6, 0.05));
    } else [[-0.42, 0], [0, 0.08], [0.42, -0.02], [-0.2, -0.42], [0.22, -0.42]].forEach(([x, y], i) => sack(auf(z, x, y, r(), 0.15), 0.75, [hex(0xc8502a), hex(0xe0a82e), hex(0x7a8a3a), hex(0x8a4a2a), hex(0xd8c49a)][(i + z.R(2).i(5)) % 5]));
  }, [0.5, 1.7]),
  zutat('holzstoss', 'Holzstoß', GR, 'boden', [1.6, 1.2], [['Gestapelt', 'stapel'], ['Mit Dach', 'dach'], ['Rundholz', 'rund'], ['Hackklotz', 'klotz'], ['Korb Scheite', 'korb']], (z) => {
    const { g, r, S, a } = z,
      rinde = [hex(0x5d4630), hex(0x6e5a44), hex(0x4f4032)],
      kern = [hex(0xd8b684), hex(0xc99a62), hex(0xe2c79a)],
      scheit = (f, a0, b0, R, n = 5) => {
        g.tube(f.p(...a0), f.p(...b0), R, vary(r, r.p(rinde), 0.12), n);
        const d = [0, 1, 2].map((i) => (b0[i] - a0[i]) * 0.012);
        g.tube(f.p(a0[0] - d[0], a0[1] - d[1], a0[2] - d[2]), f.p(b0[0] + d[0], b0[1] + d[1], b0[2] + d[2]), R * 0.84, vary(r, r.p(kern), 0.1), n);
      };
    if (a === 'stapel' || a === 'dach') {
      const w = 1.5,
        hh = 0.95;
      for (const x of [-w / 2 - 0.05, w / 2 + 0.05]) for (const y of [-0.17, 0.17]) pfahl(z, x, y, hh + (a === 'dach' ? (y < 0 ? 0.42 : 0.24) : 0.1), 0.04);
      const e = auf(z, 0, 0, 0, w / 2);
      g.box(e, 0, 0.0, 0, w - 0.06, hh - 0.12, 0.34, mal(rinde[0], 0.45));
      for (let y = 0.05, j = 0; y < hh - 0.05; j++) {
        const q = r.r(0.055, 0.075);
        for (let x = -w / 2 + 0.07 + (j % 2) * 0.05; x < w / 2 - 0.04; ) {
          const R = q * r.r(0.85, 1.1);
          scheit(e, [x + R, y + r.r(-0.01, 0.01), -0.25 - r() * 0.03], [x + R, y + r.r(-0.01, 0.01), 0.25 + r() * 0.03], R);
          x += R * 2.02;
        }
        y += q * 1.75;
      }
      if (a === 'dach') {
        const y = e.y - z.f.y + hh;
        T.pult({ ...z }, -w / 2 - 0.2, w / 2 + 0.2, y + 0.2, y + 0.42, 0.42);
        holz(g, () => g.hx(z.m, -w / 2 - 0.2, w / 2 + 0.2, y + 0.3, y + 0.44, -0.36, 0.0, S.c2));
      }
    } else if (a === 'rund') {
      const l = 1.5;
      for (const [x, y] of [[-0.33, 0.15], [0, 0.15], [0.33, 0.15], [-0.165, 0.43], [0.165, 0.43], [0, 0.71]]) {
        const e = z.f.sub(0, 0, 0, Math.PI / 2),
          R = r.r(0.145, 0.165),
          b = Math.min(z.h(-l / 2, 0), z.h(l / 2, 0), z.h(0, 0.3));
        scheit(e, [x, b + y, -l / 2 + r.r(-0.08, 0.08)], [x, b + y, l / 2 + r.r(-0.08, 0.08)], R, 9);
      }
      for (const x of [-0.55, 0.55]) for (const k of [-1, 1]) pfahl(z, x, k * 0.55, z.h(x, k * 0.55) + 0.35, 0.035);
    } else if (a === 'klotz') {
      const e = auf(z, 0, 0, 0, 0.25);
      g.cyl(e, 0, -0.1, 0, 0.29, 0.25, 0.55, 12, rinde[1]);
      g.cyl(e, 0, 0.45, 0, 0.23, 0.22, 0.012, 12, kern[0]);
      g.arc({ at: (u, v, o) => e.p(u, 0.46 + o, v) }, 0.02, 0, 0.1, 0.12, 0, TAU, 10, 0, 0.006, kern[1]);
      // Axt steckt im Klotz
      g.tube(e.p(0.05, 0.5, 0.02), e.p(0.46, 0.95, 0.12), 0.02, vary(r, PAL.wood[2], 0.1), 6);
      const q = { at: (u, v, o) => e.p(0.02 + u * 0.74 + v * 0.67, 0.52 - u * 0.67 + v * 0.74, 0.02 + o) };
      g.hq(q, -0.13, 0.05, -0.13, 0.05, -0.05, 0.07, -0.025, 0.025, hex(0x868c90));
      for (let i = 0; i < 9; i++) {
        const b = r() * TAU,
          R = r.r(0.42, 0.8),
          f = auf(z, Math.sin(b) * R, Math.cos(b) * R, r() * 6, 0.12);
        scheit(f, [-0.19, 0.06, 0], [0.19, 0.06, 0], 0.065);
      }
      for (let i = 0; i < 12; i++) g.box(auf(z, r.r(-0.7, 0.7), r.r(-0.6, 0.6), r() * 6, 0.03), 0, 0, 0, 0.07, 0.012, 0.03, kern[2]);
    } else {
      const e = auf(z, 0, 0, 0, 0.3);
      Z.korb(g, e, 0, 0, 0, 0.34, 0.34, r);
      for (let i = 0; i < 9; i++) {
        const x = Math.sin(i * 2.4) * 0.075 * Math.sqrt(i),
          y = Math.cos(i * 2.4) * 0.075 * Math.sqrt(i);
        scheit(e, [x * 0.7, 0.12, y * 0.7], [x * 1.25, 0.62 + r() * 0.12, y * 1.25], 0.06);
      }
    }
  }, [0.6, 1.6]),
  zutat('bank', 'Bank', GR, 'boden', [1.7, 1.0], [['Mit Lehne', 'lehne'], ['Baumstamm', 'stamm'], ['Stein', 'stein'], ['Eisen', 'eisen'], ['Bemalt', 'bunt'], ['Mit Katze', 'katze']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.6),
      m = boxMap(e);
    if (a === 'lehne' || a === 'katze') {
      mini.bench(g, e, r);
      for (const x of [-0.58, 0.58]) g.box(e, x, -0.3, 0, 0.1, 0.32, 0.26, PAL.wood[1]);
      if (a === 'katze') katze(g, e.sub(r.r(-0.35, 0.35), 0.47, 0, 0), r, r.p(['schlaf', 'sitz']));
    } else if (a === 'stamm') {
      const c = hex(0x6e5a44);
      for (const x of [-0.5, 0.5]) g.cyl(e, x, -0.25, 0, 0.17, 0.15, 0.5, 9, c);
      const q = { at: (u, v, o) => e.p(u, 0.42 + Math.min(0, Math.sin(v) * o), Math.cos(v) * o) },
        N = 7;
      for (let i = 0; i < N; i++) {
        const [b, k] = [Math.PI + (i / N) * Math.PI, Math.PI + ((i + 1) / N) * Math.PI];
        g.hex8([q.at(-0.85, b, 0.02), q.at(0.85, b, 0.02), q.at(0.85, k, 0.02), q.at(-0.85, k, 0.02), q.at(-0.85, b, 0.23), q.at(0.85, b, 0.23), q.at(0.85, k, 0.23), q.at(-0.85, k, 0.23)], vary(r, c, 0.1));
      }
      H(g, m, -0.85, 0.85, 0.4, 0.43, -0.22, 0.22, hex(0xc9a06a));
    } else if (a === 'stein') {
      steinig(g, () => {
        for (const x of [-0.52, 0.52]) g.hq(m, x - 0.12, x + 0.12, x - 0.17, x + 0.17, -0.3, 0.38, -0.17, 0.17, stoneC(r, S.lt, 0.4));
        g.hx(m, -0.8, 0.8, 0.38, 0.5, -0.23, 0.23, stoneC(r, S.lt, 0.4));
      });
      for (let i = 0; i < 7; i++) g.sphere(e.p(r.r(-0.75, 0.75), 0.5, r.r(-0.2, 0.2)), r.r(0.04, 0.09), 0.015, r.r(0.04, 0.08), hex(0x7f9248), 0, 6, 3);
    } else if (a === 'eisen') {
      for (const x of [-0.7, 0.7]) {
        const q = quer(m, x);
        g.arc(q, 0, 0.18, 0.16, 0.19, -0.2, Math.PI + 0.2, 9, -0.018, 0.018, IRON);
        for (const o of [-0.18, 0.18]) g.tube(q.at(o, 0.2, 0), q.at(o * 1.15, -0.2, 0), 0.018, IRON, 5);
        g.tube(q.at(-0.2, 0.36, 0), q.at(-0.3, 0.92, 0), 0.018, IRON, 5);
        g.arc(q, 0.05, 0.6, 0.15, 0.175, -0.3, 2.6, 8, -0.016, 0.016, IRON);
        g.sphere(q.at(-0.3, 0.95, 0), 0.03, 0.03, 0.03, GOLD, 0, 6, 4);
      }
      holz(g, () => {
        for (let i = 0; i < 4; i++) g.hx(m, -0.8, 0.8, 0.38, 0.42, -0.19 + i * 0.105, -0.1 + i * 0.105, vary(r, S.wc, 0.1));
        for (let i = 0; i < 3; i++) g.hx(m, -0.8, 0.8, 0.54 + i * 0.13, 0.64 + i * 0.13, -0.24 - i * 0.022, -0.21 - i * 0.022, vary(r, S.wc, 0.1));
      });
    } else {
      const c = S.pt,
        w = mixc(c, WEISS, 0.8);
      holz(g, () => {
        g.hx(m, -0.75, 0.75, 0.4, 0.46, -0.2, 0.24, vary(r, c, 0.05));
        for (const x of [-0.7, 0.7]) {
          g.hx(m, x - 0.035, x + 0.035, -0.25, 0.65, -0.18, 0.22, vary(r, c, 0.05));
          g.hx(m, x - 0.05, x + 0.05, 0.63, 0.68, -0.2, 0.26, vary(r, c, 0.05));
        }
        g.hx(m, -0.72, 0.72, 0.46, 0.92, -0.22, -0.17, vary(r, c, 0.05));
        g.hx(m, -0.7, 0.7, 0.1, 0.4, 0.15, 0.18, vary(r, c, 0.05));
      });
      g.arc(m, 0, 0.9, 0, 0.26, 0, Math.PI, 10, -0.22, -0.17, c);
      for (const x of [-0.42, 0, 0.42]) {
        for (let i = 0; i < 6; i++) g.arc(m, x + Math.cos(i * 1.05) * 0.06, 0.72 + Math.sin(i * 1.05) * 0.06, 0, 0.038, 0, TAU, 7, -0.18, -0.162, i % 2 ? w : S.bl);
        g.arc(m, x, 0.72, 0, 0.032, 0, TAU, 7, -0.18, -0.158, GOLD);
      }
      for (const x of [-0.3, 0.32]) g.sphere(e.p(x, 0.5, 0.02), 0.19, 0.06, 0.17, S.fa, 0, 9, 5);
    }
  }, [0.6, 1.6]),
  zutat('tisch', 'Tisch', GR, 'boden', [1.8, 1.0], [['Mit Bänken', 'bank'], ['Rund', 'rund'], ['Festlich gedeckt', 'deck'], ['Fasstisch', 'fass'], ['Schach', 'schach']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.7);
    const krugig = (x, y, h) => {
      g.cyl(e, x, h, y, 0.055, 0.06, 0.13, 8, vary(r, hex(0xb79a62), 0.2));
      g.arc({ at: (u, v, o) => e.p(x + 0.055 + u, h + 0.065 + v, y + o) }, 0, 0, 0.025, 0.04, -1.7, 1.7, 5, -0.01, 0.01, hex(0xa88a52));
    };
    if (a === 'bank') return mini.table(g, e, r);
    if (a === 'fass') {
      mini.barrel(g, e, r);
      const y = 0.86;
      g.mk = M.wood;
      g.cyl(e, 0, y, 0, 0.5, 0.5, 0.05, 14, vary(r, S.wc, 0.1));
      g.mk = 0;
      for (const [x, k] of [[-0.18, 0.1], [0.2, -0.12]]) krugig(x, k, y + 0.05);
      g.cyl(e, 0.02, y + 0.05, 0.02, 0.05, 0.04, 0.02, 7, IRON);
      g.cyl(e, 0.02, y + 0.07, 0.02, 0.025, 0.024, 0.11, 7, hex(0xf3ead2));
      g.leaf(e.p(0.02, y + 0.22, 0.02), 0.07, [0, 1, 0], hex(0xffc04a), K.fire);
      lampe(g, e.p(0, 1.1, 0), 2);
      for (const b of [0.6, 2.7, 4.8]) {
        const q = auf(z, Math.sin(b) * 0.78, Math.cos(b) * 0.78, b, 0.12);
        g.cyl(q, 0, -0.1, 0, 0.13, 0.15, 0.55, 9, vary(r, hex(0x7a6248), 0.1));
        g.cyl(q, 0, 0.45, 0, 0.14, 0.14, 0.012, 9, hex(0xc9a06a));
      }
      return;
    }
    const y = 0.74;
    if (a === 'rund' || a === 'schach') {
      g.mk = M.wood;
      g.cyl(e, 0, y - 0.05, 0, 0.56, 0.56, 0.05, 16, vary(r, S.wc, 0.08));
      g.mk = 0;
      dreh(g, e, [[0.2, -0.1], [0.2, 0.05], [0.07, 0.14], [0.09, 0.34], [0.06, 0.5], [0.18, 0.69]], 10, S.tc);
      for (const b of a === 'schach' ? [Math.PI / 2, -Math.PI / 2] : [0.4, 2.5, 4.6]) {
        const q = auf(z, Math.sin(b) * 0.92, Math.cos(b) * 0.92, b + Math.PI, 0.18);
        holz(g, () => {
          g.box(q, 0, 0.4, 0, 0.36, 0.045, 0.36, vary(r, S.wc, 0.1));
          for (const x of [-0.15, 0.15]) for (const k of [-0.15, 0.15]) g.box(q, x, -0.12, k, 0.045, k < 0 ? 1.0 : 0.54, 0.045, vary(r, S.tc, 0.1));
          for (const k of [0.58, 0.76]) g.box(q, 0, k, -0.15, 0.3, 0.08, 0.025, vary(r, S.wc, 0.1));
        });
      }
      if (a === 'schach') {
        g.box(e, 0, y, 0, 0.46, 0.025, 0.46, S.tc);
        for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
          const p = (u, v) => e.p(-0.2 + u * 0.05, y + 0.0275, -0.2 + v * 0.05);
          g.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), (i + j) % 2 ? hex(0xf0e2c4) : hex(0x4a3022), 0, null, null, [0, 1, 0]);
        }
        for (let i = 0; i < 15; i++) {
          const b = i % 2,
            u = b ? r.i(3) : 5 + r.i(3),
            v = i >> 1;
          g.cyl(e, -0.175 + u * 0.05, y + 0.027, -0.175 + v * 0.05, 0.016, 0.007, r.r(0.045, 0.075), 6, b ? hex(0xf4ead2) : hex(0x35221a));
          g.sphere(e.p(-0.175 + u * 0.05, y + 0.085, -0.175 + v * 0.05), 0.012, 0.012, 0.012, b ? hex(0xf4ead2) : hex(0x35221a), 0, 5, 4);
        }
        krugig(0.4, 0.2, y);
      } else {
        Z.krug(g, e, 0, y, 0, 0.62, r);
        Z.busch(g, e.p(0, y + 0.38, 0), 0.15, r, { n: 14, b: 8, cs: [S.bl, S.bl2], s: 0.12 });
        for (let i = 0; i < 3; i++) krugig(Math.sin(i * 2.1 + 0.4) * 0.36, Math.cos(i * 2.1 + 0.4) * 0.36, y);
      }
      return;
    }
    // Festtafel mit Tuch
    const m = boxMap(e),
      w = 0.88,
      d = 0.42;
    for (const x of [-0.72, 0.72]) for (const k of [-0.3, 0.3]) H(g, m, x - 0.04, x + 0.04, -0.25, y - 0.04, k - 0.04, k + 0.04, S.tc);
    g.hx(m, -w, w, y - 0.04, y, -d, d, LEINEN);
    for (const [n, q] of [[8, wallMap(e, -w, d, w, d)], [8, wallMap(e, w, -d, -w, -d)], [4, wallMap(e, -w, -d, -w, d)], [4, wallMap(e, w, d, w, -d)]])
      for (let i = 0; i < n; i++) {
        const [u, v] = [(i * q.L) / n, ((i + 1) * q.L) / n],
          b = (t) => 0.02 + 0.025 * Math.abs(Math.sin(t * 7));
        g.quad(q.at(u, y - 0.3, b(u)), q.at(v, y - 0.3, b(v)), q.at(v, y, 0.002), q.at(u, y, 0.002), i % 2 ? LEINEN : S.fa, K.solid);
      }
    g.hx(m, -w, w, y, y + 0.004, -0.13, 0.13, S.fa);
    brote(g, e.sub(-0.4, y, 0), 0.6, r, { reihen: 1 });
    HO.obstkorb(g, e.sub(0.32, y, 0.02), r, r.p([hex(0xc7402e), hex(0x7fa03a)]), 0.75);
    for (const [x, k] of [[-0.62, 0.27], [-0.1, 0.28], [0.6, 0.27], [-0.35, -0.28], [0.25, -0.28]]) {
      g.cyl(e, x, y + 0.002, k, 0.07, 0.09, 0.018, 10, vary(r, hex(0xe8e0cf), 0.06));
      krugig(x + 0.14, k, y);
    }
    for (const k of [-1, 1]) {
      const q = auf(z, 0, k * 0.72, k > 0 ? Math.PI : 0, 0.5),
        b = boxMap(q);
      holz(g, () => {
        g.hx(b, -0.75, 0.75, 0.38, 0.43, -0.13, 0.13, vary(r, S.wc, 0.1));
        for (const x of [-0.6, 0.6]) g.hx(b, x - 0.04, x + 0.04, -0.25, 0.38, -0.1, 0.1, S.tc);
      });
    }
  }, [0.6, 1.5]),
  zutat('karren', 'Karren', GR, 'boden', [1.6, 1.2], [['Handwagen', 'hand'], ['Mit Heu', 'heu'], ['Blumenkarren', 'blume'], ['Schubkarre', 'schub'], ['Mit Fässern', 'fass']], (z) => {
    const { g, r, S, a } = z;
    if (a === 'schub') return HO.schubkarre(g, auf(z, 0, 0, 0, 0.3), r);
    const e = auf(z, 0, 0, 0, 0.5),
      m = boxMap(e),
      R = 0.42,
      c = a === 'blume' ? S.pt : S.wc;
    // Räder
    for (const k of [-1, 1]) {
      const q = { at: (u, v, o) => e.p(u, R + v, k * 0.52 + o) };
      holz(g, () => {
        g.arc(q, 0, 0, R - 0.08, R - 0.015, 0, TAU, 14, -0.035, 0.035, () => vary(r, S.tc, 0.08));
        for (let i = 0; i < 8; i++) g.beam(q, Math.cos(i * 0.785) * 0.05, Math.sin(i * 0.785) * 0.05, Math.cos(i * 0.785) * (R - 0.06), Math.sin(i * 0.785) * (R - 0.06), 0.035, -0.02, 0.02, vary(r, S.tc, 0.1));
        g.arc(q, 0, 0, 0, 0.075, 0, TAU, 9, -0.07, 0.07, S.tc);
      });
      g.arc(q, 0, 0, R - 0.017, R, 0, TAU, 14, -0.037, 0.037, IRON);
    }
    g.tube(e.p(0, R, -0.5), e.p(0, R, 0.5), 0.03, IRON, 5);
    holz(g, () => {
      for (let i = 0; i < 4; i++) g.hx(m, -0.7, 0.7, 0.5, 0.54, -0.38 + i * 0.19, -0.2 + i * 0.19, vary(r, c, 0.12));
      for (const k of [-1, 1]) {
        g.hx(m, -0.72, 1.35, 0.43, 0.5, k * 0.33 - 0.03, k * 0.33 + 0.03, vary(r, S.tc, 0.1));
        for (let i = 0; i < 2; i++) g.hx(m, -0.72, 0.72, 0.57 + i * 0.14, 0.69 + i * 0.14, k * 0.4 - 0.018, k * 0.4 + 0.018, vary(r, c, 0.12));
        for (const x of [-0.6, 0, 0.6]) g.hx(m, x - 0.03, x + 0.03, 0.45, 0.86, k * 0.425 - 0.02, k * 0.425 + 0.02, S.tc);
        for (let i = 0; i < 2; i++) g.hx(m, k * 0.71 - 0.018, k * 0.71 + 0.018, 0.57 + i * 0.14, 0.69 + i * 0.14, -0.38, 0.38, vary(r, c, 0.12));
        const y = z.h(1.0, k * 0.33) - (e.y - z.f.y);
        g.hx(m, 0.97, 1.03, y - 0.1, 0.45, k * 0.33 - 0.028, k * 0.33 + 0.028, S.tc);
      }
      g.hx(m, 1.28, 1.33, 0.44, 0.49, -0.42, 0.42, S.tc);
    });
    const b = e.sub(0, 0.54, 0);
    if (a === 'hand') {
      mini.sack(g, gross(b.sub(-0.4, 0, 0.05), 0.85), r);
      mini.crate(g, gross(b.sub(0.12, 0, 0, 0.1), 0.85), r);
      g.sphere(b.p(0.52, 0.13, 0.1), 0.14, 0.13, 0.14, hex(0xd9852f), 0, 9, 6);
    } else if (a === 'fass') for (const x of [-0.38, 0.32]) mini.barrel(g, gross(b.sub(x, 0, 0), 0.8), r);
    else if (a === 'heu') {
      g.sphere(b.p(0, 0.2, 0), 0.72, 0.5, 0.42, HO.HEU, 0, 12, 7);
      for (let i = 0; i < 120; i++) {
        const t = r() * TAU,
          q = r.r(0, 1.5);
        HO.heu(g, b.p(Math.cos(t) * 0.73 * Math.cos(q), 0.2 + Math.sin(q) * 0.52, Math.sin(t) * 0.44 * Math.cos(q)), [Math.cos(t) * Math.cos(q), Math.sin(q), Math.sin(t) * Math.cos(q)], r);
      }
      HO.gabel(g, b.sub(0.1, 0.5, 0, 0.4), r);
    } else {
      g.box(b, 0, 0, 0, 1.36, 0.2, 0.74, hex(0x46321f));
      for (let i = 0; i < 8; i++) Z.busch(g, b.p(-0.52 + (i % 4) * 0.35, 0.33 + r() * 0.06, i < 4 ? -0.18 : 0.18), 0.2, r, { n: 15, b: 9, cs: [r.p([S.bl, S.bl2, ...FLOWERS])], s: 0.16 });
      for (let i = 0; i < 12; i++) T.laub(g, m, -0.65 + i * 0.12, 0.72 - r() * 0.15, 0.05, 2, LEAF, r, { o: 0.42, gr: [0.09, 0.14], bl: S.bl, blp: 0.3 });
    }
  }, [0.6, 1.5]),
  zutat('marktstand', 'Marktstand', GR, 'boden', [2.2, 2.5], [['Obst', 'obst'], ['Brot', 'brot'], ['Töpferware', 'topf'], ['Fisch', 'fisch'], ['Stoffe', 'tuch']], (z) => {
    const { g, m, r, S, a } = z,
      w = 1.9;
    for (const x of [-0.92, 0.92]) for (const y of [-0.55, 0.55]) pfahl(z, x, y, y > 0 ? 1.95 : 2.35, 0.04);
    holz(g, () => {
      for (const [y, v] of [[0.55, 1.93], [-0.55, 2.33]]) g.hx(m, -1.0, 1.0, v, v + 0.07, y - 0.035, y + 0.035, vary(r, S.tc, 0.1));
      g.hx(m, -0.95, 0.95, 0.72, 0.78, -0.12, 0.62, vary(r, S.wc, 0.1));
      const N = 9;
      for (let i = 0; i < N; i++) g.hx(m, -0.95 + (i * 1.9) / N + 0.005, -0.95 + ((i + 1) * 1.9) / N - 0.005, Math.min(z.h(0, 0.6), 0) + 0.04, 0.72, 0.56, 0.59, vary(r, mixc(S.pt, S.wc, 0.3), 0.12));
    });
    // Stoffdach mit Zacken
    const n = 8;
    for (let i = 0; i < n; i++) {
      const [u, v] = [-1.1 + (i * 2.2) / n, -1.1 + ((i + 1) * 2.2) / n],
        c = i % 2 ? LEINEN : S.fa,
        p = (x, t) => m.at(x, lerp(2.44, 1.94, t) - 0.07 * Math.sin(t * Math.PI), lerp(-0.68, 0.82, t));
      for (let j = 0; j < 3; j++) g.quad(p(u, (j + 1) / 3), p(v, (j + 1) / 3), p(v, j / 3), p(u, j / 3), c, K.cloth);
      g.arc(m, (u + v) / 2, 1.95, 0, 1.1 / n, Math.PI, TAU, 5, 0.815, 0.83, c, K.cloth);
    }
    const e = z.f.sub(0, 0.78, 0.25);
    if (a === 'brot') brote(g, e, w - 0.2, r, { reihen: 2 });
    else if (a === 'topf') for (let i = 0; i < 11; i++) gefaess(g, e, -0.8 + (i % 6) * 0.32 + (i > 5 ? 0.14 : 0), 0, i > 5 ? 0.17 : -0.12, r.r(0.22, 0.4), r);
    else if (a === 'tuch') {
      for (let i = 0; i < 7; i++) for (let j = 0; j < 1 + r.i(3); j++) g.tube(e.p(-0.8 + i * 0.26, 0.07 + j * 0.13, -0.26), e.p(-0.8 + i * 0.26, 0.07 + j * 0.13, 0.28), 0.068, vary(r, r.p([...TUCH, LEINEN]), 0.08), 8);
      P.drape(g, m, 0, 0.76, 0.6, 0.5, r.p(TUCH), r, 0.65);
    } else if (a === 'fisch') {
      holz(g, () => g.hx(m, -0.88, 0.88, 0.78, 0.86, -0.08, 0.6, vary(r, S.wc, 0.1)));
      g.hx(m, -0.84, 0.84, 0.8, 0.875, -0.04, 0.56, hex(0xdfeaf0));
      for (let i = 0; i < 12; i++) {
        const f = e.sub(-0.72 + (i % 6) * 0.29, 0.12, i < 6 ? -0.08 : 0.2, r.r(-0.3, 0.3) + 0.3),
          c = vary(r, r.p([hex(0x8fa4b0), hex(0xc87a5a), hex(0xa8a07a)]), 0.1);
        ast(g, f, [[0, 0, -0.15, 0.008, 0.008], [0, 0, -0.1, 0.045, 0.03], [0, 0, 0.02, 0.055, 0.035], [0, 0, 0.11, 0.015, 0.012], [0, 0, 0.17, 0.055, 0.006]], 7, c);
      }
    } else for (let i = 0; i < 8; i++) T.obst(g, e.sub(-0.7 + (i % 4) * 0.47, 0, i < 4 ? -0.17 : 0.2, r() * 6), 0.2, 0.17, r, [hex(0xc7402e), hex(0x7fa03a), hex(0xe0902f), hex(0xe8c840), hex(0x7a4a8a), hex(0xd86a4a)][(i * 5 + z.v) % 6]);
    hlaterne(g, m.at(0.62, 1.55, 0.5), r, 0.8, 3.2);
    g.tube(m.at(0.62, 1.8, 0.5), m.at(0.62, 1.95, 0.5), 0.01, IRON, 3);
    mini.crate(g, gross(auf(z, -1.25, 0.35, 0.2, 0.3), 0.8), r);
  }, [0.6, 1.4]),
  zutat('brotkorb', 'Körbe', GR, 'boden', [0.9, 0.6], [['Brot', 'brot'], ['Äpfel', 'apfel'], ['Eier', 'ei'], ['Wolle', 'wolle'], ['Drei Körbe', 'drei'], ['Pilze', 'pilz']], (z) => {
    const { g, r, a } = z,
      fuell = (e, R, h, k) => {
        Z.korb(g, e, 0, 0, 0, R, h, r);
        g.cyl(e, 0, h * 0.7, 0, R * 0.92, R * 0.92, 0.02, 11, hex(0x7a5c34));
        const n = { brot: 6, apfel: 14, ei: 13, wolle: 6, pilz: 12 }[k];
        for (let i = 0; i < n; i++) {
          const t = Math.sqrt((i + 0.4) / n) * R * 0.78,
            q = e.sub(Math.sin(i * 2.4) * t, h * 0.82 + (R - t) * 0.35, Math.cos(i * 2.4) * t, i * 1.3);
          if (k === 'brot') ast(g, q, [[-0.14, 0, 0, 0.02], [-0.08, 0.01, 0, 0.055, 0.05], [0.06, 0.01, 0, 0.055, 0.05], [0.13, 0, 0, 0.02]], 7, vary(r, r.p([hex(0xb8762f), hex(0xc98f45), hex(0x9a5c26)]), 0.12));
          else if (k === 'wolle') {
            const c = r.p([ROT, hex(0x4f7fb0), hex(0xe8c04a), LEINEN, hex(0x6f9a58), hex(0x9a5aa0)]);
            g.sphere(q.p(0, 0.02, 0), 0.09, 0.088, 0.09, vary(r, c, 0.08), 0, 8, 5);
            for (const b of [0.5, 1.3, 2.4]) g.tube(q.p(Math.sin(b) * 0.09, 0.02, Math.cos(b) * 0.09), q.p(0, 0.112, 0.0), 0.012, mal(c, 0.8), 4);
          } else if (k === 'pilz') {
            const c = r.p([hex(0x9a5c30), hex(0xc88a4a), hex(0xb8402e)]);
            g.cyl(q, 0, -0.04, 0, 0.022, 0.018, 0.08, 6, hex(0xefe4cc));
            g.sphere(q.p(0, 0.045, 0), 0.058, 0.035, 0.058, c, 0, 8, 5);
          } else g.sphere(q.p(0, 0, 0), k === 'ei' ? 0.042 : 0.06, k === 'ei' ? 0.05 : 0.057, k === 'ei' ? 0.042 : 0.06, vary(r, k === 'ei' ? r.p([hex(0xf4ead8), hex(0xd8a878)]) : hex(0xc7402e), 0.12), 0, 6, 4);
        }
      };
    if (a === 'drei') {
      const l = ['brot', 'apfel', 'ei', 'wolle', 'pilz'],
        i = r.i(5);
      [[-0.33, 0], [0.33, 0.05], [0, 0.48]].forEach(([x, y], j) => fuell(auf(z, x, y, r(), 0.2), 0.27, 0.22, l[(i + j) % 5]));
    } else {
      const e = auf(z, 0, 0, r.r(-0.4, 0.4), 0.25);
      fuell(e, 0.32, 0.26, a);
      g.arc({ at: (u, v, o) => e.p(u, 0.26 + v, o) }, 0, 0, 0.31, 0.34, 0.05, Math.PI - 0.05, 12, -0.02, 0.02, hex(0xa87c42));
    }
  }, [0.6, 2]),
  zutat('leiter', 'Leiter', GR, 'boden', [0.9, 2.6], [['Angelehnt', 'lehne'], ['Bockleiter', 'bock'], ['Mit Eimer', 'eimer'], ['Liegend', 'lieg']], (z) => {
    const { g, m, f, r, S, a } = z,
      spr = (A, B, n, w = 0.21) => {
        // Holme A nach B, Sprossen dazwischen
        const p = (t, x) => f.p(lerp(A[0], B[0], t) + x, lerp(A[1], B[1], t), lerp(A[2], B[2], t));
        for (const k of [-1, 1]) g.tube(p(0, k * w), p(1, k * w * 0.82), 0.032, vary(r, S.wc, 0.1), 6);
        for (let i = 0; i < n; i++) {
          const t = (i + 0.7) / (n + 0.3);
          g.tube(p(t, -w * 1.08), p(t, w * 1.08), 0.021, vary(r, S.wc, 0.15), 5);
        }
      };
    if (a === 'lieg') {
      const y0 = z.h(-1.1, 0) + 0.05,
        y1 = z.h(1.1, 0) + 0.05,
        p = (t, x) => f.p(lerp(-1.15, 1.15, t), lerp(y0, y1, t), x);
      for (const k of [-1, 1]) g.tube(p(0, k * 0.21), p(1, k * 0.21), 0.032, vary(r, S.wc, 0.1), 6);
      for (let i = 0; i < 8; i++) g.tube(p((i + 0.5) / 8, -0.23), p((i + 0.5) / 8, 0.23), 0.021, vary(r, S.wc, 0.15), 5);
      for (let i = 0; i < 16; i++) HO.heu(g, p(r(), r.r(-0.25, 0.25)), [0, 1, 0], r, hex(0x6f8a3a));
    } else if (a === 'bock') {
      spr([0, z.h(0, 0.42) - 0.03, 0.42], [0, 1.55, 0.03], 5);
      spr([0, z.h(0, -0.42) - 0.03, -0.42], [0, 1.55, -0.03], 3);
      H(g, m, -0.2, 0.2, 1.54, 1.59, -0.11, 0.11, S.wc);
      g.tube(m.at(0.17, 0.75, 0.24), m.at(0.17, 0.75, -0.24), 0.008, SEIL, 3);
      Z.eimer(g, f, 0, 1.59, 0, r);
    } else {
      const oben = [0, 2.45, -0.45],
        q = z.h(0, 0.3);
      spr([0, q - 0.05, 0.3], oben, 8);
      if (a === 'eimer') {
        const p = [0.2, 1.25, -0.06];
        g.tube(f.p(...p), f.p(p[0] + 0.03, 0.98, 0.06), 0.01, IRON, 3);
        Z.eimer(g, f, p[0] + 0.05, 0.62, 0.08, r, PAL.wood[0], 1);
        const e = auf(z, 0.55, 0.3, r(), 0.2);
        Z.eimer(g, e, 0, 0, 0, r);
      }
    }
  }, [0.6, 1.6]),
  zutat('werkzeug', 'Werkzeug', GR, 'boden', [1.4, 1.2], [['Amboss', 'amboss'], ['Werkbank', 'bank'], ['Schleifstein', 'schleif'], ['Gartengeräte', 'garten']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.4),
      m = boxMap(e),
      st = hex(0x565c60);
    if (a === 'amboss') {
      g.cyl(e, 0, -0.15, 0, 0.29, 0.25, 0.6, 11, hex(0x6e5a44));
      g.cyl(e, 0, 0.3, 0, 0.268, 0.264, 0.05, 11, IRON);
      const y = 0.45;
      g.hq(m, -0.17, 0.17, -0.1, 0.1, y, y + 0.1, -0.1, 0.1, st, 0, 0.07);
      g.hx(m, -0.1, 0.1, y + 0.09, y + 0.2, -0.06, 0.06, st);
      g.hq(m, -0.1, 0.1, -0.24, 0.2, y + 0.19, y + 0.27, -0.07, 0.07, st, 0, 0.09);
      g.hx(m, -0.24, 0.2, y + 0.26, y + 0.34, -0.09, 0.09, mal(st, 1.25));
      ast(g, e, [[0.19, y + 0.29, 0, 0.06, 0.05], [0.32, y + 0.31, 0, 0.045], [0.45, y + 0.33, 0, 0.008]], 8, mal(st, 1.2));
      g.tube(e.p(-0.18, y + 0.37, 0.05), e.p(0.14, y + 0.4, 0.1), 0.017, PAL.wood[2], 6);
      g.box(e.sub(-0.17, y + 0.34, 0.05, 0.2), 0, 0, 0, 0.09, 0.085, 0.17, hex(0x7f868a));
      g.hx(m, -0.02, 0.13, y + 0.34, y + 0.365, -0.05, -0.02, hex(0xff8a3a), K.glow);
      const q = auf(z, 0.6, 0.15, 0.4, 0.2);
      Z.eimer(g, q, 0, 0, 0, r, PAL.wood[0], 1);
      const k = auf(z, -0.5, 0.35, 0.2, 0.1);
      for (let i = 0; i < 3; i++) g.arc({ at: (u, v, o) => k.p(u + i * 0.05, 0.015 + i * 0.022 + o, v + i * 0.03) }, 0, 0, 0.075, 0.115, -0.9, Math.PI + 0.9, 9, 0, 0.02, IRON);
    } else if (a === 'bank') {
      holz(g, () => {
        for (let i = 0; i < 3; i++) g.hx(m, -0.7, 0.7, 0.74, 0.82, -0.27 + i * 0.18, -0.1 + i * 0.18, vary(r, S.wc, 0.12));
        for (const x of [-0.58, 0.58]) for (const k of [-0.2, 0.2]) g.hx(m, x - 0.045, x + 0.045, -0.25, 0.75, k - 0.045, k + 0.045, S.tc);
        for (const x of [-0.58, 0.58]) g.hx(m, x - 0.03, x + 0.03, 0.2, 0.28, -0.2, 0.2, S.tc);
        g.hx(m, -0.6, 0.6, 0.22, 0.26, -0.18, 0.18, vary(r, S.wc, 0.1));
        g.hx(m, 0.32, 0.6, 0.6, 0.78, 0.28, 0.37, vary(r, S.wc, 0.1));
        // Hobel
        g.hx(m, -0.45, -0.15, 0.82, 0.89, 0.02, 0.11, PAL.wood[2]);
        g.hq(m, -0.3, -0.25, -0.36, -0.3, 0.88, 0.99, 0.045, 0.085, PAL.wood[0]);
        g.hx(m, 0.0, 0.55, 0.82, 0.85, -0.16, -0.04, vary(r, hex(0xd8b684), 0.1));
      });
      g.tube(e.p(0.36, 0.7, 0.34), e.p(0.36, 0.7, 0.52), 0.018, PAL.wood[0], 5);
      for (let i = 0; i < 12; i++) g.leaf(e.p(r.r(-0.6, 0.2), i < 6 ? 0.835 : 0.02, r.r(-0.1, 0.4)), 0.06, [0, 1, 0], hex(0xe6cda0), K.solid);
      const q = { at: (u, v, o) => e.p(0.1 + u, 0.855 + o, 0.12 + v) };
      g.hq(q, 0, 0.36, 0, 0.36, -0.02, 0.05, 0, 0.012, hex(0xb4babd));
      g.hx(q, 0.36, 0.48, -0.04, 0.07, -0.005, 0.02, PAL.wood[0]);
      Z.krug(g, e, -0.35, 0.26, 0, 0.6, r);
    } else if (a === 'schleif') {
      const R = 0.32;
      g.cyl({ p: (x, y, q) => e.p(x, 0.62 + q, y - 0.05) }, 0, 0, 0, R, R, 0.1, 18, hex(0x9c958a));
      g.tube(e.p(0, 0.62, -0.32), e.p(0, 0.62, 0.3), 0.022, IRON, 6);
      g.tube(e.p(0, 0.62, 0.3), e.p(0.13, 0.55, 0.3), 0.016, IRON, 5);
      g.tube(e.p(0.13, 0.55, 0.3), e.p(0.13, 0.55, 0.42), 0.022, PAL.wood[2], 6);
      holz(g, () => {
        for (const k of [-1, 1]) {
          for (const x of [-1, 1]) g.beam({ at: (u, v, o) => e.p(u, v, k * 0.2 + o) }, x * 0.42, -0.1, x * 0.05, 0.64, 0.07, -0.035, 0.035, vary(r, S.tc, 0.1));
          g.hx(m, -0.32, 0.32, 0.24, 0.31, k * 0.2 - 0.03, k * 0.2 + 0.03, S.tc);
        }
        g.hq(m, -0.24, 0.24, -0.28, 0.28, 0.24, 0.4, -0.13, 0.13, vary(r, S.wc, 0.1));
      });
      g.quad(e.p(-0.25, 0.385, -0.12), e.p(-0.25, 0.385, 0.12), e.p(0.25, 0.385, 0.12), e.p(0.25, 0.385, -0.12), hex(0x5f8a96), 0, null, null, [0, 1, 0]);
    } else {
      // Geräte lehnen an einem kleinen Gestell
      for (const x of [-0.55, 0.55]) pfahl(z, x, -0.12, 0.95, 0.04);
      H(g, z.m, -0.62, 0.62, 0.85, 0.92, -0.16, -0.08, vary(r, S.tc, 0.1));
      const y = (x) => z.h(x, 0.22);
      [[-0.38, 'rechen'], [-0.1, 'spaten'], [0.15, 'gabel'], [0.4, 'besen']].forEach(([x, t]) => {
        const A = [x, y(x) + 0.1, 0.2],
          B = [x + r.r(-0.06, 0.06), 1.3, -0.13],
          q = z.f;
        g.tube(q.p(...A), q.p(...B), 0.02, vary(r, PAL.wood[2], 0.12), 5);
        const k = { at: (u, v, o) => q.p(x + u, A[1] + v, 0.2 - v * 0.28 + o) };
        if (t === 'rechen') {
          g.hx(k, -0.18, 0.18, -0.02, 0.025, -0.02, 0.02, PAL.wood[0]);
          for (let i = 0; i < 6; i++) g.hx(k, -0.16 + i * 0.064 - 0.008, -0.16 + i * 0.064 + 0.008, -0.1, 0, -0.01, 0.01, IRON);
        } else if (t === 'spaten') g.hq(k, -0.07, 0.07, -0.1, 0.1, -0.13, 0.18, -0.012, 0.012, hex(0x868c90));
        else if (t === 'gabel') {
          g.hx(k, -0.09, 0.09, 0.1, 0.13, -0.014, 0.014, IRON);
          for (const u of [-0.08, 0, 0.08]) g.hx(k, u - 0.009, u + 0.009, -0.12, 0.12, -0.009, 0.009, IRON);
        } else {
          g.hq(k, -0.13, 0.13, -0.04, 0.04, -0.1, 0.24, -0.04, 0.04, hex(0xb8944a));
          g.hx(k, -0.06, 0.06, 0.17, 0.2, -0.05, 0.05, ROT);
        }
      });
      Z.eimer(g, auf(z, 0.72, 0.15, 0, 0.15), 0, 0, 0, r);
      const k = auf(z, -0.75, 0.1, 0.4, 0.12);
      // Gießkanne
      g.cyl(k, 0, 0, 0, 0.12, 0.11, 0.22, 10, KUPFER[0]);
      g.tube(k.p(0.1, 0.05, 0), k.p(0.3, 0.27, 0), 0.02, KUPFER[0], 6);
      g.cyl({ p: (u, v, w) => k.p(0.3 + v * 0.7 + u, 0.27 + v * 0.7, w) }, 0, 0, 0, 0.025, 0.05, 0.05, 8, KUPFER[0]);
      g.arc({ at: (u, v, o) => k.p(u - 0.06, 0.19 + v, o) }, 0, 0, 0.11, 0.13, 0.3, 3.6, 8, -0.012, 0.012, KUPFER[0]);
    }
  }, [0.6, 1.6]),
  zutat('laternenpfahl', 'Laternenpfahl', GR, 'boden', [0.8, 2.6], [['Holz', 'holz'], ['Eisen', 'eisen'], ['Drei Lichter', 'drei'], ['Feuerkorb', 'feuer'], ['Lampionstange', 'papier'], ['Steinlaterne', 'stein']], (z) => {
    const { g, f, m, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.15);
    if (a === 'holz') {
      pfahl(z, 0, 0, 2.2, 0.065);
      holz(g, () => {
        g.beam(m, -0.12, 2.05, 0.5, 2.05, 0.08, -0.04, 0.04, vary(r, S.tc, 0.1));
        g.beam(m, 0.02, 1.65, 0.36, 2.02, 0.06, -0.03, 0.03, vary(r, S.tc, 0.1));
      });
      const n = g.n,
        p = m.at(0.42, 2.02, 0);
      g.tube(p, m.at(0.42, 1.87, 0), 0.01, IRON, 3);
      hlaterne(g, m.at(0.42, 1.5, 0), r, 1.05, 5.5);
      schwing(g, n, p, 0.6, 0.45);
      for (let i = 0; i < 9; i++) T.laub(g, m, Math.sin(i * 2) * 0.05, z.h(0, 0) + 0.1 + i * 0.11, 0.07, 3, LEAF, r, { o: 0.03, gr: [0.1, 0.17] });
    } else if (a === 'eisen' || a === 'drei') {
      steinig(g, () => {
        g.hx(boxMap(e), -0.17, 0.17, -0.3, 0.16, -0.17, 0.17, stoneC(r, S.lt, 0.4));
        g.hx(boxMap(e), -0.12, 0.12, 0.16, 0.26, -0.12, 0.12, stoneC(r, S.lt, 0.4));
      });
      dreh(g, e, [[0.07, 0.26], [0.075, 0.34], [0.045, 0.42], [0.04, 1.0], [0.055, 1.04], [0.036, 1.1], [0.032, 2.0], [0.06, 2.05], [0.03, 2.1]], 9, IRON);
      if (a === 'eisen') hlaterne(g, e.p(0, 2.12, 0), r, 1.35, 6.5);
      else
        for (let i = 0; i < 3; i++) {
          const b = (i / 3) * TAU,
            q = e.sub(0, 0, 0, b);
          ast(g, q, [[0, 1.95, 0.03, 0.018], [0, 2.12, 0.16, 0.017], [0, 2.16, 0.32, 0.016], [0, 2.06, 0.38, 0.014]], 5, IRON);
          hlaterne(g, q.p(0, 1.62, 0.38), r, 0.9, i ? 0 : 6.5);
        }
      if (a === 'drei') g.cyl(e, 0, 2.1, 0, 0.04, 0.002, 0.3, 7, GOLD);
    } else if (a === 'feuer') {
      for (let i = 0; i < 3; i++) {
        const b = (i / 3) * TAU + 0.3,
          x = Math.sin(b) * 0.33,
          y = Math.cos(b) * 0.33;
        g.tube(f.p(x, z.h(x, y) - 0.1, y), f.p(-x * 0.35, 1.15, -y * 0.35), 0.022, IRON, 5);
      }
      const q = e.sub(0, 0.95, 0);
      for (const [y, R] of [[0, 0.13], [0.16, 0.2], [0.32, 0.25]]) g.arc({ at: (u, v, o) => q.p(u, y + o, v) }, 0, 0, R - 0.012, R + 0.012, 0, TAU, 12, 0, 0.03, IRON);
      for (let i = 0; i < 8; i++) g.tube(q.p(Math.sin(i * 0.785) * 0.13, 0, Math.cos(i * 0.785) * 0.13), q.p(Math.sin(i * 0.785) * 0.26, 0.37, Math.cos(i * 0.785) * 0.26), 0.012, IRON, 4);
      g.cyl(q, 0, 0.0, 0, 0.13, 0.2, 0.15, 9, hex(0x2c211b));
      for (let i = 0; i < 5; i++) g.tube(q.p(Math.sin(i * 1.3) * 0.16, 0.12, Math.cos(i * 1.3) * 0.16), q.p(-Math.sin(i * 1.3) * 0.08, 0.36, -Math.cos(i * 1.3) * 0.08), 0.035, hex(0x4a3222), 5);
      g.cyl(q, 0, 0.14, 0, 0.17, 0.12, 0.05, 9, hex(0xff7a1e), K.fire);
      for (let i = 0; i < 20; i++) g.leaf(q.p(r.r(-0.13, 0.13), 0.2 + r() * 0.45, r.r(-0.13, 0.13)), 0.3 * (1 - i / 34), [0, 1, 0], r.p([hex(0xffa028), hex(0xff6a12), hex(0xffd45a)]), K.fire);
      g.out.fire.push([...q.p(0, 0.4, 0), 0]);
      lampe(g, q.p(0, 0.6, 0), 7);
    } else if (a === 'papier') {
      const pf = [-1.1, 1.1];
      for (const x of pf) {
        pfahl(z, x, 0, 2.2, 0.035);
        g.sphere(m.at(x, 2.24, 0), 0.05, 0.05, 0.05, GOLD, 0, 7, 5);
      }
      const an = (t) => m.at(lerp(-1.1, 1.1, t), 2.12 - 0.22 * Math.sin(t * Math.PI), 0);
      for (let i = 0; i < 8; i++) g.tube(an(i / 8), an((i + 1) / 8), 0.01, SEIL, 3);
      for (let i = 0; i < 4; i++) {
        const p = an((i + 0.5) / 4),
          n = g.n,
          c = [hex(0xff8a4a), hex(0xffc25a), hex(0xf2705a), hex(0x9ad07a)][(i + z.R(2).i(4)) % 4],
          q = new Frame(p[0], p[1] - 0.22, p[2]),
          R = (k) => 0.13 * Math.sin(0.5 + (k / 6) * 2.14);
        g.tube(p, q.p(0, 0.14, 0), 0.006, SEIL, 3);
        for (let k = 0; k < 6; k++) g.cyl(q, 0, -0.15 + k * 0.05, 0, R(k), R(k + 1), 0.05, 9, k % 2 ? c : mal(c, 0.88), K.glow, false);
        for (const y of [-0.165, 0.145]) g.cyl(q, 0, y, 0, 0.065, 0.065, 0.022, 8, hex(0x3a2a20));
        schwing(g, n, p, 0.45, 0.7);
      }
      lampe(g, m.at(0, 1.7, 0.2), 5);
    } else {
      steinig(g, () => {
        const c = () => stoneC(r, S.lt, 0.35);
        g.cyl(e, 0, -0.25, 0, 0.3, 0.26, 0.37, 8, c());
        g.cyl(e, 0, 0.12, 0, 0.11, 0.1, 0.45, 8, c());
        g.cyl(e, 0, 0.55, 0, 0.14, 0.26, 0.12, 8, c());
        for (let i = 0; i < 4; i++) g.box(e, i % 2 ? 0.15 : -0.15, 0.67, i < 2 ? 0.15 : -0.15, 0.06, 0.27, 0.06, c());
        g.cyl(e, 0, 0.93, 0, 0.42, 0.13, 0.2, 8, c());
        g.sphere(e.p(0, 1.18, 0), 0.08, 0.1, 0.08, c(), 0, 8, 6);
      });
      g.box(e, 0, 0.68, 0, 0.22, 0.24, 0.22, LICHT, K.glow);
      lampe(g, e.p(0, 0.85, 0), 4);
      for (let i = 0; i < 8; i++) g.sphere(e.p(Math.sin(i * 0.8) * 0.27, 0.06 + r() * 0.05, Math.cos(i * 0.8) * 0.27), 0.05, 0.03, 0.05, hex(0x7f9248), 0, 6, 3);
    }
  }, [0.6, 1.7]),
  zutat('statue', 'Statue', GR, 'boden', [1.0, 2.6], [['Ritter', 'ritter'], ['Löwe', 'loewe'], ['Adler', 'adler'], ['Frau mit Krug', 'frau'], ['Bär', 'baer'], ['Kugel', 'kugel']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.4),
      m = boxMap(e),
      c = r.p([vary(r, S.lt, 0.05), Z.BRONZE, vary(r, S.lt, 0.05), KUPFER[0]]),
      h = a === 'kugel' ? 0.9 : 0.75,
      b = 0.42;
    steinig(g, () => {
      g.hx(m, -b - 0.12, b + 0.12, -0.35, 0.14, -b - 0.12, b + 0.12, stoneC(r, S.lt, 0.4));
      g.hx(m, -b, b, 0.14, h, -b, b, stoneC(r, S.lt, 0.4));
      g.hx(m, -b - 0.07, b + 0.07, h, h + 0.1, -b - 0.07, b + 0.07, stoneC(r, S.lt, 0.4));
    });
    g.hx(m, -0.24, 0.24, 0.3, 0.55, b, b + 0.025, a === 'kugel' ? S.lt : GOLD);
    const q = e.sub(0, h + 0.1, 0);
    if (a === 'ritter') {
      const f = Z.mensch(g, q, 0.85, c, r, { kl: 'ruestung', kopf: 'helm', re: [0.28, 1.0, 0.24], li: [-0.22, 1.02, 0.2], mantel: 1, gold: mal(c, 1.2) });
      Z.inHand(g, f, 'schwert', [0.28, 1.0, 0.24], c, r, mal(c, 1.2));
    } else if (a === 'frau') {
      Z.mensch(g, q, 0.82, c, r, { kl: 'robe', kopf: 'haube', re: [0.18, 1.12, 0.2], li: [-0.12, 1.02, 0.24], gold: c });
      Z.krug(g, q, 0.03, 0.78, 0.2, 0.55, r, 0, mal(c, 0.92));
    } else if (a === 'loewe') Z.loewe(g, q, 0.85, c, r, c);
    else if (a === 'adler') {
      g.sphere(q.p(0, 0.06, 0), 0.26, 0.17, 0.22, mal(S.lt, 0.8), 0, 9, 5);
      Z.adler(g, q.sub(0, 0.18, 0), 1.05, c, r);
    } else if (a === 'baer') {
      ast(g, q, [[0, 0.05, -0.12, 0.2, 0.18], [0, 0.25, -0.08, 0.27, 0.26], [0, 0.55, -0.02, 0.24, 0.22], [0, 0.78, 0.04, 0.17, 0.16], [0, 0.9, 0.1, 0.1]], 11, () => vary(r, c, 0.05));
      g.sphere(q.p(0, 0.95, 0.12), 0.15, 0.14, 0.14, c, 0, 9, 7);
      ast(g, q, [[0, 0.93, 0.2, 0.08], [0, 0.9, 0.3, 0.05], [0, 0.9, 0.33, 0.02]], 7, mal(c, 1.1));
      for (const k of [-1, 1]) {
        g.sphere(q.p(k * 0.11, 1.07, 0.09), 0.05, 0.05, 0.03, c, 0, 7, 5);
        ast(g, q, [[k * 0.18, 0.68, 0.05, 0.09], [k * 0.22, 0.48, 0.2, 0.075], [k * 0.1, 0.42, 0.29, 0.065]], 7, mal(c, 0.92));
        ast(g, q, [[k * 0.17, 0.16, 0.02, 0.12], [k * 0.2, 0.09, 0.22, 0.08], [k * 0.2, 0.1, 0.3, 0.07, 0.09]], 7, mal(c, 0.92));
        g.sphere(q.p(k * 0.055, 0.98, 0.235), 0.014, 0.014, 0.012, DARK, 0, 5, 3);
      }
      Z.krug(g, q, 0, 0.3, 0.33, 0.45, r, 1, GOLD);
    } else {
      g.cyl(q, 0, 0, 0, 0.17, 0.13, 0.1, 10, S.lt);
      g.sphere(q.p(0, 0.48, 0), 0.4, 0.4, 0.4, c, 0, 16, 11);
      for (const [x, y] of [[0.5, 1.2], [2.2, 0.9], [4.1, 1.5]]) g.arc({ at: (u, v, o) => q.p(Math.cos(x) * u - Math.sin(x) * o, 0.48 + v * Math.sin(y) , Math.sin(x) * u + Math.cos(x) * o + v * Math.cos(y)) }, 0, 0, 0.395, 0.42, 0, TAU, 18, -0.02, 0.02, GOLD);
    }
  }, [0.6, 1.6]),
  zutat('wegweiser', 'Schilder', GR, 'boden', [1.2, 2.2], [['Wegweiser', 'weg'], ['Aushang', 'aushang'], ['Kreidetafel', 'tafel'], ['Meilenstein', 'stein']], (z) => {
    const { g, m, r, S, a } = z;
    if (a === 'weg') {
      pfahl(z, 0, 0, 2.1, 0.06);
      g.sphere(m.at(0, 2.15, 0), 0.08, 0.08, 0.08, S.pt, 0, 8, 6);
      for (let i = 0; i < 3; i++) {
        const q = boxMap(z.f.sub(0, 1.88 - i * 0.29, 0, r.r(-0.9, 0.9) + (i % 2 ? Math.PI : 0)));
        holz(g, () => {
          g.hx(q, -0.12, 0.55, -0.09, 0.09, 0.05, 0.09, vary(r, [S.wc, S.pt, S.wc][i], 0.1));
          g.hex8([q.at(0.55, -0.09, 0.05), q.at(0.7, -0.005, 0.05), q.at(0.7, 0.005, 0.05), q.at(0.55, 0.09, 0.05), q.at(0.55, -0.09, 0.09), q.at(0.7, -0.005, 0.09), q.at(0.7, 0.005, 0.09), q.at(0.55, 0.09, 0.09)], vary(r, [S.wc, S.pt, S.wc][i], 0.1));
        });
        g.hx(q, 0.02, 0.46, -0.012, 0.012, 0.09, 0.096, i === 1 ? WEISS : hex(0x3a2a1e));
        g.hx(q, 0.02, 0.3, -0.05, -0.032, 0.09, 0.096, i === 1 ? WEISS : hex(0x3a2a1e));
      }
    } else if (a === 'aushang') {
      for (const x of [-0.6, 0.6]) pfahl(z, x, 0, 1.75, 0.05);
      H(g, m, -0.56, 0.56, 0.75, 1.55, -0.03, 0.03, vary(r, S.wc, 0.1));
      T.giebeldach(z, z.f.sub(0, 1.62, 0), { L: 1.35, D: 0.2, p: 0.8, ov: 0.1, ox: 0.05, ends: [1, 1], mat: 'holz', pc: S.wc }, 0.5);
      for (const [u, v, w, h, k] of [[-0.36, 1.25, 0.26, 0.34, 0.08], [0.02, 1.3, 0.3, 0.26, -0.05], [0.36, 1.18, 0.24, 0.36, 0.06], [-0.08, 0.95, 0.34, 0.2, 0.03]]) {
        const c = Math.cos(k),
          s = Math.sin(k),
          q = { at: (x, y, o) => m.at(u + x * c - y * s, v + x * s + y * c, o) },
          pa = vary(r, r.p([hex(0xf4ead0), hex(0xe8d8a8), hex(0xf8f2e4)]), 0.05);
        g.hx(q, -w / 2, w / 2, -h / 2, h / 2, 0.03, 0.04, pa);
        for (let i = 0; i < 3; i++) g.hx(q, -w * 0.36, w * r.r(0.1, 0.38), h * 0.2 - i * h * 0.2 - 0.008, h * 0.2 - i * h * 0.2 + 0.008, 0.04, 0.043, hex(0x5a4a3a));
        g.sphere(q.at(0, h / 2 - 0.03, 0.045), 0.018, 0.018, 0.014, ROT, 0, 6, 4);
      }
    } else if (a === 'tafel') {
      const e = auf(z, 0, 0, 0, 0.3),
        q = { at: (u, v, o) => e.p(u, v, 0.24 - v * 0.24 + o) },
        p = { at: (u, v, o) => e.p(u, v, -0.24 + v * 0.24 + o) };
      holz(g, () => {
        for (const n of [q, p]) for (const x of [-0.33, 0.33]) g.hx(n, x - 0.035, x + 0.035, -0.08, 1.0, -0.03, 0.03, vary(r, S.wc, 0.1));
        for (const y of [0.2, 0.92]) g.hx(q, -0.36, 0.36, y - 0.04, y + 0.04, -0.03, 0.035, vary(r, S.wc, 0.1));
      });
      g.hx(q, -0.3, 0.3, 0.24, 0.88, -0.01, 0.015, hex(0x2c332e));
      const w = hex(0xe8e8dc);
      RT.ZEICHEN[r.p(['krug', 'brezel', 'fisch'])](g, { at: (x, y, o) => q.at(x * 0.7, 0.68 + y * 0.6, 0.012 + o * 0.3) }, w);
      for (let i = 0; i < 3; i++) g.hx(q, -0.22, r.r(0.02, 0.22), 0.43 - i * 0.07, 0.45 - i * 0.07, 0.014, 0.02, i === 1 ? hex(0xf0c86a) : w);
    } else {
      const e = auf(z, 0, 0, 0, 0.2);
      steinig(g, () => {
        const q = boxMap(e),
          c = stoneC(r, S.lt, 0.4);
        g.hq(q, -0.25, 0.25, -0.2, 0.2, -0.35, 0.8, -0.15, 0.15, c);
        g.arc(q, 0, 0.8, 0, 0.2, 0, Math.PI, 8, -0.15, 0.15, c);
      });
      RT.ZEICHEN[r.p(['krone', 'turm', 'stern'])](g, { at: (x, y, o) => e.p(x * 0.55, 0.72 + y * 0.55, 0.155 + o * 0.6) });
      for (const y of [0.32, 0.42]) g.box(e, 0, y, 0.155, 0.22 - (y - 0.3), 0.02, 0.012, hex(0x4a4640));
      for (let i = 0; i < 14; i++) g.leaf(e.p(r.r(-0.3, 0.3), 0.08, r.r(0.12, 0.24)), 0.2, [0, 1, 0.3], vary(r, hex(0x6f8f3e), 0.25));
    }
  }, [0.6, 1.6]),
];
const GARTEN = [
  zutat('kuebel', 'Pflanzkübel', GP, 'boden', [0.9, 1.4], [['Blumen', 'blume'], ['Buchskugel', 'kugel'], ['Zitronenbaum', 'zitrone'], ['Rosenstamm', 'rose'], ['Töpfe', 'topf'], ['Sonnenblumen', 'sonne'], ['Spirale', 'spirale']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.22);
    if (a === 'topf') {
      [[0, 0, 1], [0.38, 0.12, 0.7], [-0.34, 0.18, 0.62], [0.08, 0.4, 0.5]].forEach(([x, y, s], i) => {
        const q = auf(z, x, y, r(), 0.12),
          h = Z.kuebel(g, q, 0, 0, 0, 0.17 * s + 0.02, 0.26 * s + 0.03, r, i % 3, S);
        Z.busch(g, q.p(0, h + 0.13 * s, 0), 0.22 * s + 0.03, r, { n: (20 * s + 8) | 0, b: i % 3 === 2 ? 0 : (10 * s) | 0, cs: [r.p([S.bl, S.bl2, ...FLOWERS])], s: 0.13 + 0.05 * s });
      });
      return;
    }
    const y = Z.kuebel(g, e, 0, 0, 0, 0.27, 0.4, r, z.R(4).i(4), S);
    if (a === 'blume') Z.busch(g, e.p(0, y + 0.2, 0), 0.38, r, { n: 50, b: 22, cs: [S.bl, S.bl2, r.p(FLOWERS)], s: 0.2 });
    else if (a === 'sonne') {
      for (let i = 0; i < 4; i++) {
        const b = i * 1.7 + r(),
          x = Math.sin(b) * 0.13,
          q = Math.cos(b) * 0.13,
          h = y + r.r(0.65, 1.15),
          d = r.r(-0.6, 0.6),
          p = [x * 1.8, h, q * 1.8];
        ast(g, e, [[x, y - 0.05, q, 0.017], [x * 1.3, lerp(y, h, 0.6), q * 1.3, 0.016], [...p, 0.012]], 5, hex(0x6a8f3c));
        for (let k = 0; k < 4; k++) g.leaf(e.p(x * 1.3 + r.r(-0.1, 0.1), lerp(y, h, 0.3 + k * 0.16), q * 1.3 + r.r(-0.1, 0.1)), 0.22, [0, 1, 0.4], vary(r, hex(0x6a8f3c), 0.2));
        const m = { at: (u, v, o) => e.sub(p[0], p[1], p[2], d).p(u, v * 0.9 + o * 0.35, o + 0.02 - v * 0.3) };
        for (let k = 0; k < 12; k++) {
          const c = Math.cos((k / 12) * TAU),
            s = Math.sin((k / 12) * TAU);
          g.beam(m, c * 0.07, s * 0.07, c * 0.165, s * 0.165, 0.065, 0, 0.012, vary(r, hex(0xf4bc2a), 0.1));
        }
        g.arc(m, 0, 0, 0, 0.085, 0, TAU, 10, -0.01, 0.03, hex(0x5a3a1e));
      }
      for (let i = 0; i < 16; i++) g.leaf(e.p(r.r(-0.2, 0.2), y + r() * 0.12, r.r(-0.2, 0.2)), 0.18, [0, 1, 0], vary(r, LEAF, 0.2));
    } else if (a === 'kugel' || a === 'spirale') {
      const gr = hex(0x3f6a38);
      g.tube(e.p(0, y - 0.05, 0), e.p(0, y + 0.4, 0), 0.035, PAL.wood[1], 6);
      const l = a === 'kugel' ? [[0, y + 0.38, 0, 0.32], ...(r.is(0.6) ? [[0, y + 0.86, 0, 0.21]] : [])] : [...Array(13)].map((_, i) => [Math.sin(i * 0.95) * (0.17 - i * 0.012), y + 0.14 + i * 0.09, Math.cos(i * 0.95) * (0.17 - i * 0.012), 0.17 - i * 0.0095]);
      if (l.length === 2) g.tube(e.p(0, y + 0.6, 0), e.p(0, y + 0.8, 0), 0.03, PAL.wood[1], 6);
      for (const [x, v, q, R] of l) {
        g.sphere(e.p(x, v, q), R * 0.92, R * 0.92, R * 0.92, mal(gr, 0.7), 0, 9, 7);
        g.puff(e.p(x, v, q), R * 0.96, a === 'kugel' ? 80 : 20, gr, R * 0.42);
      }
    } else {
      const ro = a === 'rose',
        h = y + 0.55;
      ast(g, e, [[0, y - 0.06, 0, 0.035], [0.02, y + 0.3, 0.01, 0.028], [0, h, 0, 0.024]], 6, hex(0x7a5c3a));
      for (let i = 0; i < 4; i++) g.tube(e.p(0, h - 0.05, 0), e.p(Math.sin(i * 1.6) * 0.18, h + 0.2, Math.cos(i * 1.6) * 0.18), 0.012, hex(0x7a5c3a), 4);
      if (ro) Z.busch(g, e.p(0, h + 0.27, 0), 0.34, r, { n: 60, b: 24, cs: [r.p([hex(0xd8392f), hex(0xe87ba0), hex(0xf3efe6), hex(0xf0b45a)])], s: 0.19 });
      else {
        Z.busch(g, e.p(0, h + 0.27, 0), 0.34, r, { n: 74, b: 0, s: 0.2 });
        for (let i = 0; i < 9; i++) {
          const b = i * 2.4,
            q = Math.acos(1 - (2 * (i + 0.5)) / 9);
          g.sphere(e.p(Math.sin(b) * Math.sin(q) * 0.33, h + 0.25 + Math.cos(q) * 0.3, Math.cos(b) * Math.sin(q) * 0.33), 0.048, 0.058, 0.048, r.is(0.5) ? hex(0xf4d23a) : hex(0xf0a030), 0, 7, 5);
        }
      }
    }
  }, [0.5, 1.8]),
  zutat('hochbeet', 'Beet', GP, 'boden', [2.0, 0.9], [['Gemüse', 'kohl'], ['Blumen', 'blume'], ['Kräuter', 'kraut'], ['Tomaten', 'tomate'], ['Steinkreis', 'kreis']], (z) => {
    const { g, m, f, r, S, a } = z,
      w = 0.92,
      d = 0.42;
    if (a === 'kreis') {
      const R = 0.75,
        N = 15;
      for (let i = 0; i < N; i++) {
        const b = (i / N) * TAU,
          q = auf(z, Math.sin(b) * R, Math.cos(b) * R, b, 0.1);
        g.sphere(q.p(0, 0.04, 0), r.r(0.13, 0.18), r.r(0.1, 0.15), 0.12, stoneC(r, S.sc, 0.6), 0, 8, 5);
      }
      const e = auf(z, 0, 0, 0, 0.6);
      g.sphere(e.p(0, 0, 0), R, 0.14, R, hex(0x4a3524), 0, 14, 5);
      for (let i = 0; i < 34; i++) {
        const t = Math.sqrt(i / 34) * 0.62,
          b = i * 2.4,
          c = r.p([S.bl, S.bl2, ...WIESE]),
          p = e.p(Math.sin(b) * t, 0.1, Math.cos(b) * t),
          h = lerp(0.62, 0.22, t / 0.62) * r.r(0.8, 1.2);
        g.tube(p, [p[0], p[1] + h, p[2]], 0.009, hex(0x5f8a38), 3);
        for (let k = 0; k < 2; k++) g.leaf([p[0] + r.r(-0.05, 0.05), p[1] + h * 0.4, p[2] + r.r(-0.05, 0.05)], 0.17, [0, 1, 0], vary(r, LEAF, 0.2));
        g.leaf([p[0], p[1] + h, p[2]], 0.17, [0, 1, 0], vary(r, c, 0.12), K.cloth);
        g.leaf([p[0], p[1] + h + 0.02, p[2]], 0.1, [0, 1, 0], mal(c, 0.8), K.cloth);
      }
      return;
    }
    const un = Math.min(z.h(-w, -d), z.h(w, -d), z.h(-w, d), z.h(w, d), 0) - 0.12,
      ob = Math.max(z.h(-w, -d), z.h(w, -d), z.h(-w, d), z.h(w, d), 0) + 0.38;
    holz(g, () => {
      for (const k of [-1, 1]) for (let i = 0; i < 3; i++) {
        const [y0, y1] = [lerp(un, ob, i / 3) + 0.004, lerp(un, ob, (i + 1) / 3) - 0.004];
        g.hx(m, -w, w, y0, y1, k * d - 0.03, k * d + 0.03, vary(r, S.wc, 0.13));
        g.hx(m, k * w - 0.03, k * w + 0.03, y0, y1, -d, d, vary(r, S.wc, 0.13));
      }
      for (const x of [-1, 1]) for (const k of [-1, 1]) g.hx(m, x * w - 0.055, x * w + 0.055, un, ob + 0.05, k * d - 0.055, k * d + 0.055, vary(r, S.tc, 0.1));
    });
    g.hx(m, -w + 0.02, w - 0.02, un, ob - 0.06, -d + 0.02, d - 0.02, hex(0x4a3524));
    const e = f.sub(0, ob - 0.07, 0);
    if (a === 'kohl') {
      for (let i = 0; i < 4; i++) {
        const c = r.p([hex(0x8fb85a), hex(0x6f9a5a), hex(0x8a5a8a)]),
          q = e.p(-0.69 + i * 0.46, 0.09, -0.19);
        g.sphere(q, 0.1, 0.095, 0.1, c, 0, 9, 6);
        for (let k = 0; k < 12; k++) g.leaf([q[0] + Math.sin(k * 0.8) * 0.13, q[1] - 0.02 + (k % 3) * 0.02, q[2] + Math.cos(k * 0.8) * 0.13], 0.2, [Math.sin(k * 0.8), 0.8, Math.cos(k * 0.8)], vary(r, c, 0.15));
      }
      for (let i = 0; i < 9; i++) {
        const q = e.p(-0.76 + i * 0.19, 0.02, 0.2);
        g.sphere(q, 0.032, 0.04, 0.032, hex(0xe07a2a), 0, 6, 4);
        for (let k = 0; k < 5; k++) g.leaf([q[0] + r.r(-0.05, 0.05), q[1] + 0.1 + r() * 0.12, q[2] + r.r(-0.05, 0.05)], 0.12, [0, 1, 0], vary(r, hex(0x5f9a3c), 0.2));
      }
    } else if (a === 'tomate') {
      for (let i = 0; i < 4; i++) {
        const x = -0.69 + i * 0.46;
        g.tube(e.p(x, -0.05, 0), e.p(x, 1.0, 0), 0.015, PAL.wood[2], 5);
        for (let k = 0; k < 20; k++) g.leaf(e.p(x + r.r(-0.14, 0.14), 0.08 + k * 0.042, r.r(-0.14, 0.14)), r.r(0.13, 0.2), [0, 1, 0.3], vary(r, hex(0x5f8f3c), 0.22));
        for (let k = 0; k < 7; k++) g.sphere(e.p(x + r.r(-0.13, 0.13), 0.2 + k * 0.09, r.p([-1, 1]) * r.r(0.09, 0.15)), 0.045, 0.042, 0.045, vary(r, k < 6 ? hex(0xd03a26) : hex(0x9ab04a), 0.1), 0, 7, 5);
      }
      g.tube(e.p(-0.8, 0.72, 0), e.p(0.8, 0.72, 0), 0.008, SEIL, 3);
    } else
      for (let i = 0; i < 24; i++) {
        const x = -0.8 + ((i % 8) + 0.5) * 0.2,
          y = -0.27 + ((i / 8) | 0) * 0.27,
          k = a === 'kraut',
          c = k ? r.p([hex(0x6f9a4a), hex(0x8aa67a), hex(0x4f7a38), hex(0xa8b860)]) : LEAF,
          h = r.r(0.16, 0.34);
        for (let j = 0; j < 5; j++) g.leaf(e.p(x + r.r(-0.08, 0.08), r() * h, y + r.r(-0.08, 0.08)), r.r(0.11, 0.2), [0, 1, 0], vary(r, c, 0.22));
        if (!k || i % 3 === 0) for (let j = 0; j < (k ? 2 : 3); j++) g.leaf(e.p(x + r.r(-0.08, 0.08), h + r() * 0.08, y + r.r(-0.08, 0.08)), k ? 0.09 : 0.16, [0, 1, 0], vary(r, k ? hex(0x9a7ac8) : [S.bl, S.bl2, WIESE[(i / 8) | 0]][(i % 8) % 3], 0.12), K.cloth);
      }
  }, [0.6, 1.7]),
  zutat('brunnen', 'Brunnen', GA, 'boden', [1.8, 2.4], [['Ziehbrunnen', 'zieh'], ['Offen', 'offen'], ['Springbrunnen', 'spring'], ['Pumpe', 'pumpe']], (z) => {
    const { g, m, f, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.6),
      M2 = boxMap(e);
    if (a === 'pumpe') return HO.traenke(g, e, r, true, 0);
    const R = a === 'spring' ? 0.85 : 0.62,
      N = 11,
      hh = a === 'spring' ? 0.42 : 0.75,
      reihen = a === 'spring' ? 2 : 4;
    for (let j = 0; j < reihen; j++) {
      const [y0, y1] = [j ? (hh * j) / reihen : -0.4, (hh * (j + 1)) / reihen];
      for (let i = 0; i < N; i++) {
        const q = (t, R1, y) => e.p(Math.sin(((t + (j % 2) / 2) / N) * TAU) * R1, y, Math.cos(((t + (j % 2) / 2) / N) * TAU) * R1),
          o = R + r() * 0.03;
        steinig(g, () => g.hex8([q(i + 0.015, R - 0.2, y0), q(i + 0.985, R - 0.2, y0), q(i + 0.985, R - 0.2, y1 - 0.01), q(i + 0.015, R - 0.2, y1 - 0.01), q(i + 0.015, o, y0), q(i + 0.985, o, y0), q(i + 0.985, o, y1 - 0.01), q(i + 0.015, o, y1 - 0.01)], stoneC(r, S.sc, 0.6)));
      }
    }
    const rand = { at: (u, v, o) => e.p(u, hh + o, v) };
    steinig(g, () => g.arc(rand, 0, 0, R - 0.23, R + 0.06, 0, TAU, N, 0, 0.09, () => stoneC(r, S.lt, 0.5)));
    if (a !== 'spring') g.cyl(e, 0, 0.1, 0, R - 0.2, R - 0.2, 0.05, 12, hex(0x14181a));
    Z.wasser(g, e, a === 'spring' ? hh - 0.06 : 0.3, R - 0.19, r, { N: 14 });
    if (a === 'spring') {
      dreh(g, e, [[0.2, 0.0], [0.17, 0.35], [0.08, 0.45], [0.075, 0.75], [0.12, 0.85], [0.36, 0.98], [0.38, 1.03], [0.3, 1.02]], 14, vary(r, S.lt, 0.05));
      Z.wasser(g, e, 1.0, 0.32, r, { N: 12 });
      dreh(g, e, [[0.06, 0.98], [0.05, 1.2], [0.09, 1.28], [0.02, 1.36]], 9, S.lt);
      for (let i = 0; i < 6; i++) {
        const b = (i / 6) * TAU;
        Z.strahl(g, e.p(Math.sin(b) * 0.06, 1.33, Math.cos(b) * 0.06), e.p(Math.sin(b) * 0.24, 1.0, Math.cos(b) * 0.24), 0.16, r, 0.018);
        Z.strahl(g, e.p(Math.sin(b + 0.5) * 0.37, 1.02, Math.cos(b + 0.5) * 0.37), e.p(Math.sin(b + 0.5) * 0.52, hh - 0.05, Math.cos(b + 0.5) * 0.52), 0.05, r, 0.02);
      }
      return;
    }
    // Pfosten, Welle, Eimer
    for (const k of [-1, 1]) H(g, M2, k * 0.6 - 0.06, k * 0.6 + 0.06, 0.4, 1.75, -0.07, 0.07, vary(r, S.tc, 0.1));
    g.tube(e.p(-0.72, 1.35, 0), e.p(0.8, 1.35, 0), 0.05, vary(r, PAL.wood[0], 0.1), 8);
    g.tube(e.p(0.8, 1.35, 0), e.p(0.8, 1.12, 0.1), 0.018, IRON, 5);
    g.tube(e.p(0.8, 1.12, 0.1), e.p(0.95, 1.12, 0.1), 0.022, PAL.wood[2], 6);
    for (let i = 0; i < 7; i++) g.cyl({ p: (x, y, q) => e.p(-0.1 + i * 0.032 + y, 1.35 + x, q) }, 0, 0, 0, 0.066, 0.066, 0.028, 8, SEIL);
    const n = g.n,
      p = e.p(0, 1.3, 0.05);
    g.tube(p, e.p(0, 0.98 + 0.12, 0.05), 0.014, SEIL, 4);
    Z.eimer(g, e, 0, 0.72, 0.05, r, PAL.wood[0], 1);
    schwing(g, n, p, 0.7, 0.4);
    if (a === 'zieh') {
      holz(g, () => g.hx(M2, -0.7, 0.7, 1.7, 1.8, -0.05, 0.05, S.tc));
      T.giebeldach(z, e.sub(0, 1.66, 0), { L: 1.45, D: 0.6, p: 0.95, ov: 0.1, ox: 0.08, ends: [1, 1], mat: 'holz', pc: S.wc }, 0.6);
    } else holz(g, () => g.hx(M2, -0.75, 0.75, 1.72, 1.84, -0.07, 0.07, vary(r, S.tc, 0.1)));
    Z.eimer(g, auf(z, 0.85, 0.45, 0, 0.15), 0, 0, 0, r);
    for (let i = 0; i < 16; i++) {
      const b = r() * TAU;
      g.leaf(auf(z, Math.sin(b) * 0.72, Math.cos(b) * 0.72, 0, 0.05).p(0, 0.09, 0), 0.2, [0, 1, 0], vary(r, hex(0x6f8f3e), 0.25));
    }
  }, [0.6, 1.5]),
  zutat('trog', 'Wassertrog', GA, 'boden', [1.7, 0.9], [['Holz', 'holz'], ['Stein', 'stein'], ['Mit Pumpe', 'pumpe'], ['Bepflanzt', 'blume']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.6),
      m = boxMap(e);
    if (a === 'pumpe') return HO.traenke(g, e, r, true, 1);
    if (a === 'stein')
      steinig(g, () => {
        const c = () => stoneC(r, S.lt, 0.4);
        g.hx(m, -0.75, 0.75, -0.3, 0.2, -0.32, 0.32, c());
        for (const k of [-1, 1]) {
          g.hx(m, -0.75, 0.75, 0.2, 0.55, k * 0.26 - 0.07, k * 0.26 + 0.07, c());
          g.hx(m, k * 0.68 - 0.08, k * 0.68 + 0.08, 0.2, 0.55, -0.2, 0.2, c());
        }
      });
    else {
      // ausgehöhlter Stamm auf Kreuzbeinen
      holz(g, () => {
        const N = 6;
        for (let i = 0; i < N; i++) {
          const q = (t, R) => {
            const b = Math.PI + (t / N) * Math.PI;
            return [0.52 + Math.sin(b) * R, Math.cos(b) * R];
          };
          const [[y0, z0], [y1, z1], [y2, z2], [y3, z3]] = [q(i, 0.32), q(i + 1, 0.32), q(i, 0.25), q(i + 1, 0.25)];
          g.hex8([e.p(-0.8, y0, z0), e.p(0.8, y0, z0), e.p(0.8, y1, z1), e.p(-0.8, y1, z1), e.p(-0.8, y2, z2), e.p(0.8, y2, z2), e.p(0.8, y3, z3), e.p(-0.8, y3, z3)], vary(r, PAL.wood[1], 0.1));
        }
        for (const k of [-1, 1]) {
          for (let i = 0; i < N; i++) {
            const q = (t) => {
              const b = Math.PI + (t / N) * Math.PI;
              return [0.52 + Math.sin(b) * 0.3, Math.cos(b) * 0.3];
            };
            const [p, w] = [q(i), q(i + 1)];
            g.hex8([e.p(k * 0.72, 0.52, -0.001), e.p(k * 0.72, ...p), e.p(k * 0.72, ...w), e.p(k * 0.72, 0.52, 0.001), e.p(k * 0.8, 0.52, -0.001), e.p(k * 0.8, ...p), e.p(k * 0.8, ...w), e.p(k * 0.8, 0.52, 0.001)], vary(r, PAL.wood[2], 0.08));
          }
          for (const s of [-1, 1]) g.beam({ at: (u, v, o) => e.p(k * 0.52 + o, v, u) }, -s * 0.34, -0.15, s * 0.16, 0.42, 0.08, -0.045 + s * 0.01, 0.045 + s * 0.01, vary(r, S.tc, 0.1));
        }
      });
    }
    if (a === 'blume') {
      g.box(e, 0, 0.4, 0, 1.45, 0.08, 0.42, hex(0x46321f));
      for (let i = 0; i < 6; i++) Z.busch(g, e.p(-0.6 + i * 0.24, 0.6 + r() * 0.05, r.r(-0.05, 0.05)), 0.21, r, { n: 16, b: 8, cs: [r.p([S.bl, S.bl2])], s: 0.16 });
      for (let i = 0; i < 14; i++) T.laub(g, m, -0.72 + i * 0.11, 0.46 - r() * 0.16, 0.05, 2, LEAF, r, { o: 0.29, gr: [0.09, 0.14], bl: S.bl, blp: 0.35 });
    } else {
      g.quad(e.p(-0.7, 0.45, -0.24), e.p(-0.7, 0.45, 0.24), e.p(0.7, 0.45, 0.24), e.p(0.7, 0.45, -0.24), hex(0x5f8a96), 0, null, null, [0, 1, 0]);
      Z.eimer(g, auf(z, 1.0, 0.1, 0, 0.15), 0, 0, 0, r);
      if (r.is(0.5)) Z.taube(g, e, 0.3, 0.55, 0.27, r() * 6, r);
    }
  }, [0.6, 1.6]),
  zutat('spaliertor', 'Rosenbogen', GA, 'boden', [1.8, 2.6], [['Rosen', 'rose'], ['Wein', 'wein'], ['Eisen', 'eisen'], ['Gartentor', 'tor'], ['Hecke', 'hecke']], (z) => {
    const { g, m, r, S, a } = z,
      w = 0.75,
      s = 1.65,
      bo = (R, t) => [-Math.cos(t * Math.PI) * R, s + Math.sin(t * Math.PI) * R * 0.95],
      eisen = a === 'eisen';
    const pf = [-0.28, 0.28];
    for (const o of pf) for (const k of [-1, 1]) {
      if (eisen) g.tube(m.at(k * w, z.h(k * w, o) - 0.2, o), m.at(k * w, s, o), 0.022, IRON, 5);
      else pfahl(z, k * w, o, s + 0.03, 0.04);
    }
    for (let i = 0; i < 8; i++) {
      const [p, q] = [bo(w, i / 8), bo(w, (i + 1) / 8)];
      for (const o of pf) eisen ? g.tube(m.at(...p, o), m.at(...q, o), 0.022, IRON, 5) : holz(g, () => g.beam(m, ...p, ...q, 0.08, o - 0.035, o + 0.035, vary(r, S.tc, 0.1)));
      if (i) eisen ? g.tube(m.at(...p, pf[0]), m.at(...p, pf[1]), 0.012, IRON, 4) : H(g, m, p[0] - 0.025, p[0] + 0.025, p[1] - 0.02, p[1] + 0.03, pf[0] - 0.1, pf[1] + 0.1, vary(r, S.wc, 0.1));
    }
    for (const k of [-1, 1]) for (let y = 0.3; y < s; y += 0.3) {
      if (eisen) g.tube(m.at(k * w, y, pf[0]), m.at(k * w, y, pf[1]), 0.012, IRON, 4);
      else H(g, m, k * w - 0.02, k * w + 0.02, y - 0.02, y + 0.02, pf[0] - 0.02, pf[1] + 0.02, vary(r, S.wc, 0.1));
    }
    const c = { rose: LEAF, wein: hex(0x6a8a35), eisen: hex(0x5a7a48), tor: LEAF, hecke: hex(0x3f6a34) }[a],
      b = { rose: r.p([hex(0xd8392f), hex(0xe87ba0), hex(0xf3efe6)]), tor: S.bl, eisen: r.p([hex(0x8a6fd0), hex(0xf3efe6)]) }[a],
      n = a === 'hecke' ? 330 : a === 'eisen' || a === 'tor' ? 110 : 210;
    if (a === 'hecke') for (const k of [-1, 1]) g.hx(m, k * w - 0.13, k * w + 0.13, z.h(k * w, 0) - 0.1, s, -0.24, 0.24, mal(c, 0.55));
    for (let i = 0; i < n; i++) {
      const t = r(),
        L = 2 * s + Math.PI * w,
        x = t * L;
      let p, nn;
      if (x < s || x > L - s) {
        const k = x < s ? -1 : 1,
          y = k < 0 ? x : L - x;
        p = [k * (w + r.r(-0.1, 0.1)), z.h(k * w, 0) * (1 - y / s) + y];
        nn = [k, 0.3];
      } else {
        const q = (x - s) / (Math.PI * w);
        p = bo(w + r.r(-0.06, 0.13), q);
        nn = [p[0] / w, (p[1] - s) / w + 0.2];
      }
      const e = m.at(...p, r.r(-0.36, 0.36));
      g.leaf(e, r.r(0.14, 0.25), [nn[0], nn[1], 0.4], vary(r, c, 0.28));
      if (b && i % 4 === 0) {
        const q = m.at(p[0] + nn[0] * 0.07, p[1] + nn[1] * 0.05, r.p([-0.36, 0.36, 0]) + r.r(-0.07, 0.07));
        g.leaf(q, 0.16, [nn[0], nn[1], 0.5], vary(r, b, 0.12), K.cloth);
        g.leaf(q, 0.11, [nn[0], nn[1], 0.5], mal(b, 0.8), K.cloth);
      }
      if (a === 'wein' && i % 26 === 0 && p[1] > 1.2) for (let j = 0; j < 7; j++) g.sphere([e[0] + r.r(-0.04, 0.04), e[1] - 0.05 - j * 0.026, e[2] + r.r(-0.04, 0.04)], 0.03, 0.031, 0.03, vary(r, hex(0x4c2f5a), 0.25), 0, 5, 3);
    }
    if (a === 'tor') {
      const y0 = Math.max(z.h(-w, 0), z.h(w, 0));
      for (const k of [-1, 1]) {
        const F = z.f.sub(k * (w - 0.05), y0, 0, k > 0 ? Math.PI + 0.55 : -0.55),
          q = boxMap(F);
        holz(g, () => {
          for (let i = 0; i < 5; i++) {
            const h = 0.8 + 0.08 * i;
            g.hx(q, 0.03 + i * 0.13, 0.12 + i * 0.13, 0.07, h, -0.014, 0.014, vary(r, WEISS, 0.05));
            g.hq(q, 0.03 + i * 0.13, 0.12 + i * 0.13, 0.07 + i * 0.13, 0.08 + i * 0.13, h, h + 0.07, -0.014, 0.014, vary(r, WEISS, 0.05));
          }
          for (const y of [0.22, 0.66]) g.hx(q, 0, 0.67, y - 0.03, y + 0.03, -0.036, -0.014, vary(r, WEISS, 0.05));
        });
      }
    }
  }, [0.6, 1.5]),
  zutat('zaun', 'Zaunstück', GA, 'boden', [2.2, 1.0], [['Latten', 'latte'], ['Flechtzaun', 'flecht'], ['Steinmäuerchen', 'stein'], ['Weidezaun', 'koppel'], ['Eisen', 'eisen'], ['Hecke', 'hecke']], (z) => {
    const { g, m, r, S, a } = z,
      w = 2.2,
      gr = (x) => z.h(x, 0);
    if (a === 'latte') {
      const c = r.p([WEISS, S.wc, S.pt]);
      for (const x of [-1.05, 0, 1.05]) pfahl(z, x, -0.05, gr(x) + 0.88, 0.04, c);
      for (const y of [0.25, 0.65]) for (const k of [0, 1]) holz(g, () => g.beam(m, -1.1 + k * 1.1, gr(-1.1 + k * 1.1) + y, k * 1.1, gr(k * 1.1) + y, 0.07, -0.025, 0.0, vary(r, c, 0.08)));
      const n = 13;
      for (let i = 0; i < n; i++) {
        const x = -1.05 + (i * 2.1) / (n - 1),
          y = gr(x),
          h = 0.85 + r() * 0.03;
        holz(g, () => {
          g.hx(m, x - 0.05, x + 0.05, y + 0.06, y + h, 0, 0.028, vary(r, c, 0.09));
          g.hq(m, x - 0.05, x + 0.05, x - 0.004, x + 0.004, y + h, y + h + 0.09, 0, 0.028, vary(r, c, 0.09));
        });
      }
      for (let i = 0; i < 26; i++) {
        const x = r.r(-1.1, 1.1);
        g.leaf(m.at(x, gr(x) + r() * 0.25, r.r(0.03, 0.14)), 0.18, [0, 1, 0.5], vary(r, LEAF, 0.25));
        if (i % 4 === 0) g.leaf(m.at(x, gr(x) + 0.3, 0.12), 0.13, [0, 1, 0.5], vary(r, S.bl, 0.1), K.cloth);
      }
    } else if (a === 'flecht') {
      const n = 8;
      for (let i = 0; i <= n; i++) pfahl(z, -1.1 + (i * w) / n, 0, gr(-1.1 + (i * w) / n) + 0.92 + r() * 0.1, 0.028, PAL.wood[1]);
      for (let j = 0; j < 9; j++) for (let i = 0; i < n; i++) {
        const [x0, x1] = [-1.1 + (i * w) / n, -1.1 + ((i + 1) * w) / n],
          k = (i + j) % 2 ? 1 : -1,
          y = 0.08 + j * 0.095,
          c = vary(r, hex(0x8a6a44), 0.2);
        g.tube(m.at(x0, gr(x0) + y, k * 0.0), m.at((x0 + x1) / 2, (gr(x0) + gr(x1)) / 2 + y + r.r(-0.01, 0.01), k * 0.055), 0.03, c, 5);
        g.tube(m.at((x0 + x1) / 2, (gr(x0) + gr(x1)) / 2 + y, k * 0.055), m.at(x1, gr(x1) + y, 0), 0.03, c, 5);
      }
    } else if (a === 'stein') {
      for (let j = 0; j < 4; j++) for (let x = -w / 2 - (j % 2) * 0.05; x < w / 2 - 0.05; ) {
        const e = Math.min(w / 2, x + r.r(0.24, 0.46)),
          y = gr((x + e) / 2),
          b = j === 3 ? 0.27 : 0.23 - j * 0.012;
        g.brick(m, x + 0.006, e - 0.006, y + (j ? j * 0.17 : -0.3), y + (j + 1) * 0.17 - 0.008 + (j === 3 ? -0.05 : 0), -b, b + r() * 0.02, stoneC(r, S.sc, 0.65));
        x = e;
      }
      for (let i = 0; i < 12; i++) {
        const x = r.r(-1, 1);
        g.sphere(m.at(x, gr(x) + 0.63, r.r(-0.18, 0.18)), r.r(0.05, 0.11), 0.028, r.r(0.05, 0.09), vary(r, hex(0x7f9248), 0.2), 0, 7, 3);
      }
    } else if (a === 'koppel') {
      for (const x of [-1.05, 0, 1.05]) pfahl(z, x, 0, gr(x) + 1.05, 0.055, S.wc);
      for (const y of [0.4, 0.8]) for (const k of [0, 1]) g.tube(m.at(-1.15 + k * 1.15, gr(-1.1 + k * 1.1) + y + r.r(-0.03, 0.03), 0.07), m.at(k * 1.15 + 0.05, gr(k * 1.1) + y + r.r(-0.03, 0.03), 0.07), 0.042, vary(r, S.wc, 0.15), 6);
    } else if (a === 'eisen') {
      for (const x of [-1.08, 1.08]) {
        const e = auf(z, x, 0, 0, 0.12);
        ST(g, boxMap(e), -0.14, 0.14, -0.3, 0.95, -0.14, 0.14, stoneC(r, S.lt, 0.4));
        ST(g, boxMap(e), -0.18, 0.18, 0.95, 1.03, -0.18, 0.18, stoneC(r, S.lt, 0.4));
        g.sphere(e.p(0, 1.15, 0), 0.12, 0.12, 0.12, S.lt, 0, 9, 7);
      }
      const y = (x) => lerp(gr(-1), gr(1), (x + 1) / 2);
      for (const v of [0.14, 0.74]) g.beam(m, -0.95, y(-1) + v, 0.95, y(1) + v, 0.03, -0.012, 0.012, IRON);
      for (let i = 0; i < 13; i++) {
        const x = -0.87 + i * 0.145;
        g.tube(m.at(x, y(x) + 0.04, 0), m.at(x, y(x) + 0.86, 0), 0.012, IRON, 4);
        g.cyl(z.f, x, y(x) + 0.86, 0, 0.026, 0.001, 0.09, 5, GOLD);
        if (i % 2 && i < 12) g.arc(m, x + 0.0725, y(x) + 0.46, 0.045, 0.062, 0, TAU, 8, -0.008, 0.008, IRON);
      }
    } else {
      const c = r.p([hex(0x3f6a34), hex(0x4f7a3a), hex(0x35603a)]);
      for (let i = 0; i < 5; i++) {
        const x = -0.9 + i * 0.45;
        g.box(z.f, x, gr(x) - 0.15, 0, 0.46, 0.95, 0.4, mal(c, 0.5));
      }
      for (let i = 0; i < 330; i++) {
        const s = r.i(3),
          x = r.r(-1.15, 1.15),
          y = r(),
          p = s === 2 ? [x, 0.86 + r() * 0.05, r.r(-0.24, 0.24)] : [x, y * 0.86, s ? 0.24 : -0.24];
        g.leaf(m.at(p[0], gr(clamp(x, -1.1, 1.1)) + p[1], p[2]), r.r(0.12, 0.2), s === 2 ? [0, 1, 0] : [0, 0.4, s ? 1 : -1], vary(r, c, 0.25));
      }
    }
  }, [0.6, 1.6]),
  zutat('kuerbisse', 'Kürbisse', GP, 'boden', [1.2, 0.7], [['Haufen', 'haufen'], ['Laternen', 'licht'], ['Riesenkürbis', 'riese'], ['Bunt', 'bunt'], ['Ranke', 'ranke']], (z) => {
    const { g, r, a } = z,
      or = [hex(0xd9782a), hex(0xe08a30), hex(0xc8662a)],
      bu = [...or, hex(0xe8dcb0), hex(0x7a8f4a), hex(0xd8b04a), hex(0x4f7a5a)],
      setz = (x, y, R, c) => {
        const e = auf(z, x, y, r() * 6, R * 0.6);
        kuerbis(g, e, R, c, r);
        return e;
      };
    if (a === 'riese') {
      const e = setz(0, 0, 0.52, r.p(or));
      katze(g, e.sub(0.0, 0.6, 0.02, 0), r, 'sitz');
      setz(0.72, 0.25, 0.17, r.p(bu));
    } else if (a === 'licht') {
      [[0, 0, 0.27], [0.5, 0.12, 0.19], [-0.42, 0.2, 0.17]].forEach(([x, y, R], i) => {
        const e = auf(z, x, y, r.r(-0.35, 0.35), R * 0.6);
        kuerbis(g, e, R, or[i], r);
        const q = { at: (u, v, o) => e.p(u * R, R * (0.58 + v), R * (0.985 + o) - u * u * R * 0.45 - v * v * R * 0.35) },
          l = hex(0xffb83a),
          t = (P0) => g.quad(...P0.map(([u, v]) => q.at(u, v, 0.045)), l, K.glow, null, 0.2);
        for (const k of [-1, 1]) t([[k * 0.2, 0.08], [k * 0.52, 0.08], [k * 0.37, 0.34], [k * 0.35, 0.34]]);
        t([[-0.07, -0.05], [0.07, -0.05], [0.01, 0.08], [-0.01, 0.08]]);
        for (let j = 0; j < 6; j++) t([[-0.48 + j * 0.16, -0.2 - (j % 2) * 0.1 - 0.05 * (1 - Math.abs(j - 2.5) / 2.5)], [-0.32 + j * 0.16, -0.2 - ((j + 1) % 2) * 0.1 - 0.05 * (1 - Math.abs(j - 1.5) / 2.5)], [-0.32 + j * 0.16, -0.1], [-0.48 + j * 0.16, -0.1]]);
        lampe(g, e.p(0, R * 0.6, R * 1.6), i ? 0.9 : 2.2);
      });
    } else {
      const n = a === 'ranke' ? 4 : 7,
        l = a === 'bunt' ? bu : or;
      for (let i = 0; i < n; i++) {
        const b = i * 2.4 + r() * 0.4,
          t = i ? 0.24 * Math.sqrt(i) + 0.08 : 0;
        setz(Math.sin(b) * t * 1.15, Math.cos(b) * t, r.r(0.13, 0.22) * (i ? 1 : 1.25), a === 'ranke' ? r.p(or) : l[(i * 3 + 1) % l.length]);
      }
      if (a === 'ranke') {
        let p = [-1.0, 0.1];
        for (let i = 0; i < 12; i++) {
          const q = [p[0] + 0.17, 0.12 + Math.sin(i * 0.9) * 0.28];
          g.tube(auf(z, ...p, 0, 0.03).p(0, 0.03, 0), auf(z, ...q, 0, 0.03).p(0, 0.03, 0), 0.016, hex(0x6f8a3a), 4);
          for (let k = 0; k < 4; k++) g.leaf(auf(z, q[0] + r.r(-0.15, 0.15), q[1] + r.r(-0.15, 0.15), 0, 0.03).p(0, 0.1 + r() * 0.08, 0), r.r(0.2, 0.32), [0, 1, 0], vary(r, hex(0x5f8f3c), 0.22));
          if (i % 4 === 1) g.leaf(auf(z, ...q, 0, 0.03).p(0, 0.2, 0), 0.18, [0, 1, 0], hex(0xf0b030), K.cloth);
          p = q;
        }
      }
    }
  }, [0.5, 1.8]),
  zutat('heu', 'Heu', GA, 'boden', [1.5, 1.2], [['Haufen', 'haufen'], ['Ballen', 'ballen'], ['Garben', 'garbe'], ['Mit Gabel', 'gabel']], (z) => {
    const { g, r, a } = z,
      berg = (e, R, h) => {
        g.sphere(e.p(0, 0, 0), R, h, R, HO.HEU, 0, 13, 7);
        for (let i = 0; i < 150; i++) {
          const t = r() * TAU,
            q = r() ** 0.8 * 1.5;
          HO.heu(g, e.p(Math.sin(t) * Math.cos(q) * R * 1.02, Math.sin(q) * h * 1.02 + 0.02, Math.cos(t) * Math.cos(q) * R * 1.02), [Math.sin(t) * Math.cos(q), Math.sin(q) + 0.2, Math.cos(t) * Math.cos(q)], r);
        }
      };
    if (a === 'haufen' || a === 'gabel') {
      const e = auf(z, 0, 0, 0, 0.4);
      berg(e, 0.72, 0.85);
      if (a === 'gabel') HO.gabel(g, e.sub(0.2, 0.45, 0.35, 0.3), r), huhn(g, auf(z, 0.85, 0.3, r() * 6, 0.1), r);
    } else if (a === 'ballen') {
      const b = (e) => {
        const m = boxMap(e);
        g.mk = 0;
        g.hx(m, -0.45, 0.45, 0, 0.42, -0.26, 0.26, vary(r, HO.HEU, 0.06));
        for (const x of [-0.2, 0.2]) g.hx(m, x - 0.014, x + 0.014, -0.004, 0.428, -0.268, 0.268, SEIL);
        for (let i = 0; i < 44; i++) {
          const s = r.i(3),
            q = s === 0 ? [r.r(-0.43, 0.43), 0.43, r.r(-0.24, 0.24), [0, 1, 0]] : s === 1 ? [r.r(-0.43, 0.43), r() * 0.4, 0.27, [0, 0.3, 1]] : [r.p([-0.46, 0.46]), r() * 0.4, r.r(-0.24, 0.24), [1, 0.3, 0]];
          HO.heu(g, e.p(q[0], q[1], q[2]), q[3], r);
        }
      };
      b(auf(z, -0.3, -0.3, 0.05, 0.4));
      b(auf(z, 0.15, 0.32, -0.12, 0.4));
      b(auf(z, -0.05, 0, 0.3, 0.4).sub(0, 0.42, 0));
    } else
      for (const [x, y, k] of [[-0.35, 0, 0.1], [0.3, -0.05, -0.12], [0, 0.4, 0.05]]) {
        const e = auf(z, x, y, r(), 0.15),
          c = hex(0xd8b450);
        for (let i = 0; i < 26; i++) {
          const b = r() * TAU,
            R = Math.sqrt(r()) * 0.17,
            p = e.p(Math.sin(b) * R * 1.5, 0, Math.cos(b) * R * 1.5),
            q = e.p(Math.sin(b) * R * 0.5, 0.5, Math.cos(b) * R * 0.5),
            s = e.p(Math.sin(b) * R * 1.9 + k, 1.02 + r() * 0.12, Math.cos(b) * R * 1.9);
          g.tube(p, q, 0.014, vary(r, c, 0.15), 3);
          g.tube(q, s, 0.012, vary(r, c, 0.15), 3);
          g.leaf(s, 0.13, [0, 1, 0], vary(r, hex(0xe8c868), 0.12), K.solid);
        }
        g.cyl(e, 0, 0.46, 0, 0.12, 0.12, 0.05, 9, SEIL);
      }
  }, [0.6, 1.6]),
  zutat('lagerfeuer', 'Feuerstelle', GA, 'boden', [1.8, 1.0], [['Mit Kessel', 'kessel'], ['Offen', 'offen'], ['Mit Sitzen', 'sitz']], (z) => {
    const { g, r, a } = z;
    lagerfeuer(g, auf(z, 0, 0, r() * 6, 0.4), r, { s: 0.8, sitz: a === 'sitz' ? [0.6, 2.7, 4.6] : [], kessel: a === 'kessel' });
  }, [0.6, 1.5]),
  zutat('bienenkorb', 'Bienenkörbe', GA, 'boden', [1.6, 1.2], [['Einer', 1], ['Auf der Bank', 3], ['Bienenhaus', 4]], (z) => {
    const { g, m, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5),
      q = boxMap(e);
    if (a === 1) {
      g.cyl(e, 0, -0.2, 0, 0.3, 0.26, 0.5, 10, hex(0x6e5a44));
      H(g, q, -0.38, 0.38, 0.3, 0.35, -0.38, 0.38, S.wc);
      bienenkorb(g, e.sub(0, 0.35, 0), 1.05, r);
    } else {
      const w = 0.85;
      for (const x of [-0.7, 0.7]) for (const y of [-0.22, 0.22]) pfahl(z, x, y, a === 4 ? (y < 0 ? 1.35 : 1.5) : 0.42, 0.04);
      H(g, m, -w, w, 0.4, 0.46, -0.3, 0.32, vary(r, S.wc, 0.1));
      for (let i = 0; i < 3; i++) bienenkorb(g, z.f.sub(-0.54 + i * 0.54, 0.46, 0), 0.75, r);
      if (a === 4) {
        T.pult(z, -w - 0.1, w + 0.1, 1.45, 1.62, 0.42);
        H(g, m, -w - 0.1, w + 0.1, 1.42, 1.62, -0.4, 0.02, S.c2);
        H(g, m, -0.74, 0.74, 0.46, 1.45, -0.26, -0.2, vary(r, S.wc, 0.1));
      }
    }
    for (let i = 0; i < 9; i++) g.sphere(e.p(r.r(-0.7, 0.7), r.r(0.5, 1.3), r.r(0.35, 0.7)), 0.018, 0.014, 0.022, hex(0xd8a02a), 0, 5, 3);
  }, [0.6, 1.6]),
  zutat('vogelscheuche', 'Vogelscheuche', GA, 'boden', [1.5, 2.1], [['Mit Hut', 'hut'], ['Kürbiskopf', 'kuerbis'], ['Mit Rabe', 'rabe']], (z) => {
    const { g, m, f, r, S, a } = z;
    pfahl(z, 0, 0, 1.75, 0.035, S.wc);
    g.tube(m.at(-0.62, 1.3, 0), m.at(0.62, 1.34, 0), 0.03, vary(r, S.wc, 0.1), 5);
    const c = r.p([S.fa, hex(0x8a5a3a), hex(0x5a7a9a)]),
      d = r.p([S.fb, hex(0x6a5a3a)]);
    dreh(g, f, [[0.24, 0.72], [0.22, 0.95], [0.2, 1.2], [0.17, 1.38], [0.07, 1.45]], 14, (i, j) => vary(r, j % 4 ? c : mal(c, 0.75), 0.05), { falt: 0.06, nf: 5, qz: 0.75 });
    for (const k of [-1, 1]) {
      ast(g, f, [[k * 0.12, 1.34, 0, 0.1], [k * 0.36, 1.32, 0, 0.085], [k * 0.52, 1.3, 0, 0.1, 0.09]], 8, vary(r, c, 0.06));
      for (let i = 0; i < 8; i++) HO.heu(g, f.p(k * r.r(0.53, 0.66), 1.3 + r.r(-0.09, 0.07), r.r(-0.05, 0.05)), [k, 0, 0.6], r, HO.HEU);
      ast(g, f, [[k * 0.09, 0.8, 0, 0.1], [k * 0.12, 0.45, 0.02, 0.09], [k * 0.13, 0.24, 0.02, 0.1]], 8, vary(r, d, 0.06));
      for (let i = 0; i < 8; i++) HO.heu(g, f.p(k * 0.13 + r.r(-0.07, 0.07), 0.17 + r() * 0.06, r.r(-0.06, 0.08)), [0, -1, 0.4], r, HO.HEU);
    }
    g.hx(m, -0.06, 0.08, 0.95, 1.1, 0.13, 0.175, S.bl);
    if (a === 'kuerbis') {
      const e = f.sub(0, 1.45, 0);
      kuerbis(g, e, 0.2, hex(0xd9782a), r);
      for (const k of [-1, 1]) g.quad(e.p(k * 0.04, 0.12, 0.2), e.p(k * 0.11, 0.12, 0.18), e.p(k * 0.075, 0.18, 0.18), e.p(k * 0.07, 0.18, 0.18), hex(0xffb83a), K.glow, null, 0.2);
      g.box(e, 0, 0.06, 0.19, 0.16, 0.025, 0.02, hex(0xffb83a), K.glow);
    } else {
      g.sphere(m.at(0, 1.6, 0), 0.14, 0.155, 0.14, hex(0xd8bf8a), 0, 10, 7);
      for (const k of [-1, 1]) g.sphere(m.at(k * 0.05, 1.63, 0.125), 0.02, 0.02, 0.012, DARK, 0, 6, 4);
      g.cyl({ p: (x, y, q) => m.at(x, 1.59 + q, 0.12 + y) }, 0, 0, 0, 0.022, 0.002, 0.12, 6, hex(0xe07a2a));
      for (let i = 0; i < 5; i++) g.box(f, -0.06 + i * 0.03, 1.525 + Math.abs(i - 2) * 0.008, 0.125, 0.012, 0.02, 0.012, DARK);
      g.cyl(f, 0, 1.7, 0, 0.27, 0.25, 0.022, 14, hex(0xc8a050));
      g.cyl(f, 0, 1.72, 0, 0.14, 0.05, 0.2, 10, hex(0xc8a050));
      g.cyl(f, 0, 1.72, 0, 0.142, 0.13, 0.045, 10, S.bl);
      for (let i = 0; i < 12; i++) HO.heu(g, f.p(r.r(-0.14, 0.14), 1.67 + r.r(-0.04, 0.03), r.r(-0.13, 0.05)), [0, -0.3, 0.7], r, HO.HEU);
    }
    if (a === 'rabe') {
      const sch = hex(0x24222a),
        e = f.sub(0.45, 1.36, 0, -0.8);
      ast(g, e, [[0, 0.06, -0.2, 0.03, 0.012], [0, 0.09, -0.06, 0.055], [0, 0.11, 0.03, 0.062], [0, 0.18, 0.07, 0.042], [0, 0.22, 0.09, 0.042], [0, 0.22, 0.14, 0.014], [0, 0.21, 0.2, 0.004]], 8, sch);
    }
  }, [0.6, 1.5]),
  zutat('milchkannen', 'Milchkannen', GA, 'boden', [1.0, 0.8], [['Zwei', 'zwei'], ['Auf der Bank', 'bank'], ['Mit Blumen', 'blume']], (z) => {
    const { g, r, S, a } = z,
      kanne = (e, s) =>
        dreh(g, gross(e, s), [[0.15, 0], [0.165, 0.03], [0.165, 0.36], [0.14, 0.44], [0.085, 0.5], [0.085, 0.58], [0.11, 0.62], ...(a === 'blume' ? [[0.09, 0.6]] : [[0.1, 0.65], [0.03, 0.68], [0.03, 0.71]])], 13, vary(r, hex(0xa8aeb0), 0.05));
    if (a === 'bank') {
      for (const x of [-0.5, 0.5]) pfahl(z, x, 0, 0.45, 0.06);
      H(g, z.m, -0.75, 0.75, 0.43, 0.5, -0.22, 0.22, vary(r, S.wc, 0.1));
      for (const x of [-0.45, 0, 0.44]) kanne(z.f.sub(x, 0.5, 0, r()), r.r(0.85, 1.05));
      return;
    }
    const e = auf(z, -0.2, 0, r(), 0.12);
    kanne(e, 1.1);
    kanne(auf(z, 0.24, 0.1, r(), 0.12), 0.85);
    if (a === 'blume') Z.busch(g, e.p(0, 0.84, 0), 0.21, r, { n: 34, b: 12, cs: [S.bl, S.bl2, WEISS], s: 0.16 });
    else Z.eimer(g, auf(z, 0.05, 0.42, 0, 0.12), 0, 0, 0, r);
  }, [0.6, 1.8]),
];
const TIERE = [
  zutat('hundehuette', 'Hundehütte', GT, 'boden', [1.6, 1.1], [['Mit Hund', 'hund'], ['Schlafend', 'leer'], ['Nur Hund', 'nur']], (z) => {
    const { g, r, S, a } = z;
    if (a !== 'nur') {
      const e = auf(z, 0, 0, 0, 0.45);
      hundehuette(g, e, r, { ...S, rk: S.k2, rc: S.c2 });
      if (a === 'leer') {
        // schlafender Hund im Eingang
        const q = e.sub(0, 0.02, 0.5),
          c = r.p([hex(0x8a5a34), hex(0xc9a36a), hex(0xd8c9b0)]);
        g.sphere(q.p(0, 0.1, -0.1), 0.17, 0.12, 0.2, c, 0, 9, 6);
        g.sphere(q.p(0.03, 0.09, 0.14), 0.095, 0.08, 0.1, c, 0, 8, 6);
        g.sphere(q.p(0.03, 0.055, 0.24), 0.055, 0.045, 0.075, mal(c, 1.2), 0, 7, 5);
        g.sphere(q.p(0.03, 0.075, 0.31), 0.022, 0.018, 0.018, DARK, 0, 5, 3);
        for (const k of [-1, 1]) {
          g.sphere(q.p(0.03 + k * 0.09, 0.08, 0.12), 0.025, 0.075, 0.05, mal(c, 0.7), 0, 6, 4);
          g.box(q, 0.03 + k * 0.045, 0.11, 0.215, 0.03, 0.006, 0.012, DARK);
          g.tube(q.p(k * 0.12, 0.035, 0.05), q.p(k * 0.13, 0.03, 0.27), 0.032, c, 6);
        }
      }
    }
    if (a !== 'leer') hund(g, { pic: z.still }, auf(z, a === 'nur' ? 0 : 0.75, a === 'nur' ? 0 : 0.75, r.r(-0.6, 0.4), 0.15), r);
    const q = auf(z, a === 'nur' ? 0.4 : -0.6, a === 'nur' ? 0.3 : 0.65, 0.5, 0.1);
    g.tube(q.p(-0.1, 0.025, 0), q.p(0.1, 0.025, 0), 0.018, hex(0xf0e8d4), 5);
    for (const x of [-0.1, 0.1]) for (const y of [-0.02, 0.02]) g.sphere(q.p(x, 0.028, y), 0.026, 0.024, 0.024, hex(0xf0e8d4), 0, 6, 4);
  }, [0.7, 1.5]),
  zutat('katze', 'Katze', GT, 'boden', [0.7, 0.5], [['Sitzt', 'sitz'], ['Schläft', 'schlaf'], ['Zwei Katzen', 'zwei'], ['Im Korb', 'korb'], ['Mit Wollknäuel', 'wolle']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, r.r(-0.6, 0.6), 0.15);
    if (a === 'sitz') katze(g, e, r, 'sitz');
    else if (a === 'schlaf') katze(g, e, r, 'schlaf');
    else if (a === 'zwei') {
      katze(g, auf(z, -0.2, 0, 0.4, 0.12), r, 'sitz');
      katze(g, auf(z, 0.22, 0.12, 2, 0.15), z.R(6), 'schlaf');
    } else if (a === 'korb') {
      Z.korb(g, e, 0, 0, 0, 0.3, 0.17, r);
      g.sphere(e.p(0, 0.1, 0), 0.27, 0.07, 0.27, S.fa, 0, 11, 5);
      katze(g, e.sub(0, 0.13, 0, 0), r, 'schlaf');
    } else {
      katze(g, e, r, 'sitz');
      const c = r.p([ROT, hex(0x4f7fb0), hex(0xe8c04a)]),
        q = auf(z, 0.3, 0.32, 0, 0.05);
      g.sphere(q.p(0, 0.075, 0), 0.08, 0.078, 0.08, c, 0, 10, 7);
      for (const b of [0, 1.1, 2.2]) g.arc({ at: (u, v, o) => q.p(u * Math.cos(b) - o * Math.sin(b), 0.075 + v, u * Math.sin(b) + o * Math.cos(b)) }, 0, 0, 0.074, 0.085, 0, TAU, 11, -0.01, 0.01, mal(c, 0.82));
      let p = [0.3, 0.32];
      for (let i = 0; i < 7; i++) {
        const n = [p[0] - 0.07, 0.36 + Math.sin(i * 1.5) * 0.06];
        g.tube(auf(z, ...p, 0, 0.02).p(0, 0.012, 0), auf(z, ...n, 0, 0.02).p(0, 0.012, 0), 0.008, c, 3);
        p = n;
      }
    }
  }, [0.7, 2]),
  zutat('huehner', 'Hühner', GT, 'boden', [1.8, 0.8], [['Schar', 'schar'], ['Hahn und Henne', 'hahn'], ['Mit Küken', 'kueken'], ['Hühnerstall', 'stall'], ['Gänse', 'gans']], (z) => {
    const { g, r, S, a } = z,
      sch = (n, fn, R = 0.75) => {
        for (let i = 0; i < n; i++) {
          const b = i * 2.4 + r() * 0.6,
            t = R * Math.sqrt((i + 0.35) / n);
          fn(auf(z, Math.sin(b) * t, Math.cos(b) * t, r() * TAU, 0.1), i);
        }
      };
    for (let i = 0; i < 12; i++) g.sphere(auf(z, r.r(-0.7, 0.7), r.r(-0.6, 0.6), 0, 0.02).p(0, 0.008, 0), 0.014, 0.01, 0.014, hex(0xe8c868), 0, 4, 3);
    if (a === 'schar') sch(4, (e) => huhn(g, e, r));
    else if (a === 'hahn') {
      huhn(g, auf(z, -0.22, 0, 0.6, 0.1), r, 'hahn', false);
      huhn(g, auf(z, 0.35, 0.15, -0.8, 0.1), r);
    } else if (a === 'kueken') {
      huhn(g, auf(z, 0, 0, 0.5, 0.1), r, 'henne', false);
      sch(5, (e, i) => i && huhn(g, e, r, 'kueken'), 0.55);
      huhn(g, auf(z, 0.3, 0.25, 2, 0.1), r, 'kueken');
    } else if (a === 'gans')
      sch(3, (e) => {
        const c = vary(r, r.p([hex(0xf4f0e6), hex(0xf4f0e6), hex(0xa89c8a)]), 0.04),
          o = hex(0xe08a2a),
          f = gross(e, 1.35);
        for (const x of [-0.05, 0.05]) {
          g.tube(f.p(x, 0.14, 0), f.p(x, 0.01, 0.01), 0.016, o, 4);
          g.box(f, x, 0, 0.04, 0.055, 0.012, 0.08, o);
        }
        ast(g, f, [[0, 0.24, -0.26, 0.02, 0.03], [0, 0.2, -0.16, 0.08, 0.075], [0, 0.18, 0, 0.115, 0.105], [0, 0.21, 0.11, 0.075, 0.09], [0, 0.26, 0.16, 0.035]], 9, c);
        ast(g, f, [[0, 0.24, 0.13, 0.05], [0, 0.36, 0.17, 0.032], [0, 0.48, 0.15, 0.028], [0, 0.55, 0.17, 0.04], [0, 0.55, 0.22, 0.022]], 7, c);
        ast(g, f, [[0, 0.548, 0.21, 0.02], [0, 0.538, 0.29, 0.012, 0.007]], 5, o);
        for (const k of [-1, 1]) {
          g.sphere(f.p(k * 0.105, 0.21, -0.05), 0.03, 0.09, 0.18, mal(c, 0.9), 0, 7, 5);
          g.sphere(f.p(k * 0.034, 0.565, 0.185), 0.009, 0.009, 0.009, DARK, 0, 4, 3);
        }
      });
    else {
      const b = auf(z, 0, -0.2, 0, 0.5),
        m = boxMap(b),
        w = 0.55,
        c = r.p([S.pt, S.wc]);
      for (const x of [-0.48, 0.48]) for (const y of [-0.55, 0.12]) pfahl(z, x, y, 0.5, 0.035);
      holz(g, () => {
        g.hx(m, -w, w, 0.4, 0.46, -0.42, 0.42, S.tc);
        for (let i = 0; i < 6; i++) for (const k of [-1, 1]) g.hx(m, -w + (i * w) / 3 + 0.004, -w + ((i + 1) * w) / 3 - 0.004, 0.46, 1.02, k * 0.38 - 0.015, k * 0.38 + 0.015, vary(r, c, 0.12));
        for (const k of [-1, 1]) g.hx(m, k * (w - 0.02) - 0.015, k * (w - 0.02) + 0.015, 0.46, 1.02, -0.38, 0.38, vary(r, c, 0.12));
      });
      g.hx(m, -0.3, -0.02, 0.48, 0.78, 0.385, 0.405, DARK);
      g.arc(m, -0.16, 0.78, 0, 0.14, 0, Math.PI, 7, 0.385, 0.405, DARK);
      g.arc(m, 0.27, 0.78, 0, 0.09, 0, TAU, 9, 0.385, 0.405, hex(0xffc868), K.glow);
      T.giebeldach(z, b.sub(0, 1.0, 0), { L: 1.1, D: 0.4, p: 0.9, ends: [1, 1], mat: 'holz', pc: c, ov: 0.12, ox: 0.1 }, 0.55);
      // Hühnerleiter
      const y = z.h(-0.16, 0.95) - (b.y - z.f.y),
        q = { at: (u, v, o) => b.p(-0.16 + u, lerp(0.46, y, v), 0.4 + v * 0.75 + o) };
      holz(g, () => {
        g.hx(q, -0.11, 0.11, 0, 1, -0.02, 0.02, S.wc);
        for (let i = 1; i < 6; i++) g.hx(q, -0.11, 0.11, i / 6 - 0.02, i / 6 + 0.02, 0.01, 0.045, S.tc);
      });
      huhn(g, b.sub(-0.16, lerp(0.46, y, 0.45) + 0.03, 0.4 + 0.34, 0.2), r, 'henne', false);
      huhn(g, auf(z, 0.6, 0.6, -1, 0.1), r);
    }
  }, [0.7, 1.6]),
  zutat('kleintiere', 'Kleine Tiere', GT, 'boden', [1.0, 0.5], [['Hasen', 'hase'], ['Igel', 'igel'], ['Frösche', 'frosch'], ['Schneckenrennen', 'schnecke']], (z) => {
    const { g, r, a } = z,
      l = [[-0.22, 0, 0.5], [0.26, 0.1, -0.7], [0.02, 0.38, 2.2]];
    l.forEach(([x, y, b], i) => {
      const e = auf(z, x, y, b + r.r(-0.4, 0.4), 0.08);
      if (a === 'hase') {
        const c = vary(r, r.p([hex(0x9a7a58), hex(0xe8e0d2), hex(0x5a4a40), hex(0xc8a888)]), 0.06),
          f = gross(e, i === 2 ? 0.75 : 1.1);
        ast(g, f, [[0, 0.1, -0.14, 0.06], [0, 0.12, -0.06, 0.1, 0.11], [0, 0.12, 0.05, 0.08, 0.09], [0, 0.17, 0.11, 0.05]], 9, c);
        g.sphere(f.p(0, 0.21, 0.14), 0.055, 0.052, 0.065, c, 0, 8, 6);
        g.sphere(f.p(0, 0.1, -0.2), 0.04, 0.04, 0.04, WEISS, 0, 7, 5);
        for (const k of [-1, 1]) {
          ast(g, f, [[k * 0.025, 0.24, 0.12, 0.018], [k * 0.04, 0.33, 0.09, 0.026, 0.012], [k * 0.045, 0.41, 0.06, 0.006]], 6, c);
          g.sphere(f.p(k * 0.043, 0.225, 0.175), 0.01, 0.012, 0.01, DARK, 0, 5, 4);
          g.sphere(f.p(k * 0.08, 0.05, -0.04), 0.035, 0.05, 0.08, mal(c, 0.92), 0, 7, 5);
          g.sphere(f.p(k * 0.035, 0.02, 0.12), 0.022, 0.02, 0.04, c, 0, 6, 4);
        }
        g.sphere(f.p(0, 0.2, 0.205), 0.011, 0.009, 0.008, hex(0xd88a8a), 0, 5, 3);
      } else if (a === 'igel') {
        const s = i === 0 ? 1.2 : 0.7,
          f = gross(e, s);
        g.sphere(f.p(0, 0.09, -0.02), 0.12 * s, 0.1 * s, 0.15 * s, hex(0x4a3828), 0, 10, 6);
        ast(g, f, [[0, 0.075, 0.09, 0.065], [0, 0.06, 0.16, 0.035], [0, 0.06, 0.2, 0.012]], 7, hex(0xc8a884));
        g.sphere(f.p(0, 0.063, 0.205), 0.014 * s, 0.013 * s, 0.013 * s, DARK, 0, 5, 4);
        for (const k of [-1, 1]) g.sphere(f.p(k * 0.032, 0.095, 0.145), 0.009 * s, 0.009 * s, 0.009 * s, DARK, 0, 5, 3);
        for (let j = 0; j < 70; j++) {
          const b = r() * TAU,
            q = 0.1 + r() * 1.45,
            n = [Math.sin(b) * Math.cos(q), Math.sin(q), Math.cos(b) * Math.cos(q)];
          if (n[2] > 0.72) continue;
          g.tube(f.p(n[0] * 0.115, 0.09 + n[1] * 0.095, -0.02 + n[2] * 0.145), f.p(n[0] * 0.16, 0.09 + n[1] * 0.14, -0.045 + n[2] * 0.18), 0.006 * s, r.is(0.5) ? hex(0x6b5038) : hex(0xb89a70), 3);
        }
      } else if (a === 'frosch') {
        const c = vary(r, hex(0x6f9a3a), 0.12);
        g.sphere(e.p(0, 0.06, 0), 0.075, 0.055, 0.09, c, 0, 9, 6);
        g.sphere(e.p(0, 0.09, 0.065), 0.06, 0.042, 0.05, c, 0, 8, 5);
        g.sphere(e.p(0, 0.05, 0.06), 0.052, 0.035, 0.05, hex(0xd8dc9a), 0, 7, 4);
        for (const k of [-1, 1]) {
          g.sphere(e.p(k * 0.035, 0.127, 0.075), 0.02, 0.02, 0.02, hex(0xe8c84a), 0, 6, 5);
          g.sphere(e.p(k * 0.038, 0.13, 0.09), 0.01, 0.012, 0.01, DARK, 0, 5, 3);
          ast(g, e, [[k * 0.06, 0.05, -0.05, 0.03], [k * 0.12, 0.06, 0.0, 0.025], [k * 0.09, 0.015, -0.03, 0.018], [k * 0.12, 0.01, 0.04, 0.018, 0.008]], 6, mal(c, 0.88));
          ast(g, e, [[k * 0.05, 0.05, 0.05, 0.018], [k * 0.07, 0.01, 0.09, 0.016, 0.008]], 5, mal(c, 0.88));
        }
      } else {
        const c = r.p([hex(0xb8804a), hex(0xd8b87a), hex(0x8a5a3a)]);
        ast(g, e, [[0, 0.015, -0.1, 0.008], [0, 0.022, -0.02, 0.026, 0.02], [0, 0.025, 0.07, 0.024], [0, 0.06, 0.1, 0.02], [0, 0.065, 0.115, 0.01]], 7, hex(0xb8a88a));
        for (let j = 0; j < 9; j++) {
          const q = j * 0.75,
            R = 0.055 - j * 0.0055;
          g.sphere(e.p(0.004 * j - 0.012, 0.085 + Math.sin(q) * R * 0.7, -0.01 + Math.cos(q) * R * 0.7), R * 0.62, R * 0.72, R * 0.72, j % 2 ? c : mal(c, 0.78), 0, 7, 5);
        }
        for (const k of [-1, 1]) {
          g.tube(e.p(k * 0.008, 0.075, 0.105), e.p(k * 0.025, 0.115, 0.125), 0.004, hex(0xb8a88a), 3);
          g.sphere(e.p(k * 0.025, 0.117, 0.126), 0.007, 0.007, 0.007, DARK, 0, 4, 3);
        }
      }
    });
    for (let i = 0; i < 12; i++) g.leaf(auf(z, r.r(-0.5, 0.5), r.r(-0.3, 0.55), 0, 0.02).p(0, 0.05, 0), 0.15, [0, 1, 0], vary(r, hex(0x6f8f3e), 0.25));
  }, [0.7, 2]),
];
export const BODEN = [...REQ, ...GARTEN, ...TIERE];
