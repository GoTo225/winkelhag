// Detailmodus, Katalog der Zünfte: lose Dinge, die erzählen, was in einem Gebäude geschieht. fuer nennt die Bauarten, bei denen das Teil
// in der Leiste gleich vorn steht (siehe eigene() in zutat-eigen.js). Setzen lässt es sich überall. Menschen und Tiere: zutat-leute.js.
import * as L from './zutat-leute.js';
import { brote, laib } from './gilde-teile.js';
import { gefaess, haufen } from './werk-teile.js';
import { kolben } from './gelehrt-teile.js';
const { T, STAHL, LEDER, STROH, GLUT, kug, stab, brett, klotz, kipp, neige, pfahl, tisch, hocker, becher, kerze, buch, schlaegt, mann, kind, maus } = L,
  { zutat, Z, HO, K, M, PAL, IRON, GOLD, DARK, LEAF, FLOWERS, LEINEN, SEIL, LICHT, ROT, WEISS, KUPFER: [, KUPFER], TUCH, hex, vary, lerp, TAU, mal, mixc, boxMap, H, holz, steinig, auf, lampe, ast, dreh, gross, mini, katze, laub, stoneC, balken, schwing } = T;
const GH = 'Handwerk';
export const FUER = {}; // Schlüssel des Teils -> Bauarten
// Wie zutat, dazu die Bauarten
export const eigen = (fuer, k, ...a) => ((FUER[k] = fuer.split(' ')), zutat(k, ...a));
const MEHL = hex(0xf6f1e6),
  blech = (z, e, n = 6, c = hex(0xd6a35c)) => {
    const { g, r } = z;
    brett(g, e, -0.42, 0.42, 0, 0.03, -0.24, 0.24, vary(r, PAL.wood[2], 0.1));
    for (let i = 0; i < n; i++) kug(g, e, ((i % 3) - 1) * 0.25 + r.r(-0.02, 0.02), 0.065, (i > 2 ? 1 : -1) * 0.11, 0.095, 0.06, 0.08, vary(r, c, 0.12), 7, 4);
  };
// Rad mit Speichen in der Ebene m, Mitte (0, R)
function rad(z, m, R, n = 8, eisen = 1, c = z.S.wc) {
  const { g, r } = z;
  holz(g, () => {
    g.arc(m, 0, R, R - 0.075, R - 0.015, 0, TAU, 14, -0.035, 0.035, () => vary(r, c, 0.09));
    for (let i = 0; i < n; i++) g.beam(m, Math.cos((i / n) * TAU) * 0.05, R + Math.sin((i / n) * TAU) * 0.05, Math.cos((i / n) * TAU) * (R - 0.05), R + Math.sin((i / n) * TAU) * (R - 0.05), 0.035, -0.02, 0.02, vary(r, c, 0.1));
    g.arc(m, 0, R, 0.01, 0.075, 0, TAU, 9, -0.09, 0.09, z.S.tc);
  });
  if (eisen) g.arc(m, 0, R, R - 0.015, R, 0, TAU, 16, -0.038, 0.038, IRON);
}
// Klinge mit Griff von p in Richtung +y des Rahmens
export function klinge(g, e, l = 0.8, c = STAHL, au = GOLD) {
  g.hq(boxMap(e), -0.028, 0.028, -0.006, 0.006, 0.09, l, -0.007, 0.007, c);
  klotz(g, e, -0.12, 0.12, 0.06, 0.092, -0.018, 0.018, au);
  stab(g, e, [0, -0.09, 0], [0, 0.07, 0], 0.017, LEDER);
  kug(g, e, 0, -0.105, 0, 0.028, 0.028, 0.028, au, 6, 4);
}
const HANDWERK = [
  eigen('baecker backhaus zOfen market', 'brotbrett', 'Bäckerware', GH, 'boden', [1.4, 1.2], [['Bleche auf Böcken', 'blech'], ['Gärkörbe', 'gaer'], ['Brotschieber', 'schieber'], ['Lebkuchenhaus', 'lebkuchen']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5);
    if (a === 'blech') {
      for (const x of [-0.5, 0.5]) for (const s of [-1, 1]) balken(g, e, [x, -0.2, s * 0.3], [x, 0.9, 0], 0.05, 0.05, S.tc);
      for (const [y, d] of [[0.32, 0.2], [0.62, 0.11]]) for (const s of [-1, 1]) brett(g, e, -0.62, 0.62, y, y + 0.03, s * d - 0.02, s * d + 0.02, S.tc);
      blech(z, e.sub(-0.02, 0.35, 0), 6, hex(0xc98840));
      blech(z, e.sub(0.03, 0.65, 0), 6);
      brett(g, e, -0.62, 0.62, 0.9, 0.94, -0.26, 0.26, vary(r, S.wc, 0.1));
      brote(g, e.sub(0, 0.94, 0), 1.1, r, { reihen: 1 });
    } else if (a === 'gaer') {
      tisch(z, e, 1.3, 0.6, 0.6);
      for (let i = 0; i < 5; i++) {
        const q = e.sub(-0.42 + (i % 3) * 0.42 + (i > 2 ? 0.2 : 0), 0.6, i > 2 ? 0.14 : -0.12, r());
        g.cyl(q, 0, 0, 0, 0.13, 0.18, 0.11, 10, vary(r, STROH, 0.12));
        g.arc({ at: (u, v, o) => q.p(u, 0.1 + o, v) }, 0, 0, 0.155, 0.19, 0, TAU, 10, 0, 0.025, mal(STROH, 0.8));
        kug(g, q, 0, 0.12, 0, 0.15, 0.075, 0.15, vary(r, hex(0xefe0c0), 0.05), 8, 3);
        for (const x of [-0.05, 0.05]) g.box(q, x, 0.185, 0, 0.018, 0.012, 0.13, MEHL);
      }
      const q = auf(z, 0.62, 0.42, 0.4, 0.15);
      dreh(g, q, [[0.17, 0], [0.24, 0.08], [0.24, 0.3], [0.21, 0.38], [0.25, 0.4], [0.26, 0.34]], 11, hex(0xd8c49a), { falt: 0.04 });
      g.cyl(q, 0, 0.33, 0, 0.21, 0.05, 0.12, 10, MEHL);
    } else if (a === 'schieber') {
      for (const x of [-0.6, 0.6]) pfahl(z, x, -0.1, 1.05, 0.045);
      brett(g, z.f, -0.7, 0.7, 0.95, 1.02, -0.17, -0.03, S.tc);
      [[-0.42, 0], [-0.12, 1], [0.18, 0], [0.45, 2]].forEach(([x, k]) => {
        const b = z.h(x, 0.35),
          q = kipp(z.f.sub(x, b, 0.32), 0.26),
          c = vary(r, PAL.wood[2], 0.12);
        stab(g, q, [0, 0, 0], [0, 1.25, 0], 0.02, c);
        if (k < 2) {
          brett(g, q, -0.13, 0.13, 1.2, 1.52, -0.012, 0.012, c);
          g.arc(boxMap(q), 0, 1.52, 0, 0.128, 0, Math.PI, 8, -0.012, 0.012, c);
        } else for (let i = 0; i < 12; i++) g.leaf(q.p(r.r(-0.09, 0.09), 1.25 + r() * 0.2, r.r(-0.05, 0.05)), 0.24, [0, 0.4, 1], vary(r, STROH, 0.2), K.solid);
      });
      Z.korb(g, auf(z, 0, 0.42, 0, 0.2), 0, 0, 0, 0.24, 0.2, r);
      const q = auf(z, 0, 0.42, 0, 0.2);
      for (let i = 0; i < 5; i++) laib(g, q, Math.sin(i * 1.3) * 0.12, 0.17, Math.cos(i * 1.3) * 0.12, r() * 3, r, 0.8);
    } else {
      const c = hex(0x9a5a2c),
        q = e.sub(0, 0.62, 0),
        m = boxMap(q),
        zu = (x0, x1, y, zz) => {
          for (let i = 0; i <= 7; i++) kug(g, q, lerp(x0, x1, i / 7), y, zz, 0.024, 0.02, 0.024, WEISS, 4, 2);
        };
      tisch(z, e, 1.15, 0.7, 0.6);
      klotz(g, q, -0.5, 0.5, 0, 0.02, -0.3, 0.3, WEISS);
      klotz(g, q, -0.27, 0.27, 0.02, 0.3, -0.18, 0.18, c);
      for (const s of [-1, 1]) {
        const d = { at: (u, v, o) => q.p(u, 0.56 - v * 0.33 + o * 0.6, s * (v * 0.24 + o)) };
        g.hx(d, -0.33, 0.33, 0, 1, 0, 0.03, mal(c, 0.8));
        for (let i = 0; i < 9; i++) kug(g, q, -0.24 + (i % 3) * 0.24, 0.54 - (((i / 3) | 0) + 0.5) * 0.105, s * ((((i / 3) | 0) + 0.5) * 0.08 + 0.035), 0.03, 0.025, 0.03, [ROT, hex(0x5fa04a), GOLD, hex(0x7a5cc8)][(i + (s > 0 ? 1 : 0)) % 4], 5, 2);
        zu(-0.33, 0.33, 0.245, s * 0.27);
      }
      for (const s of [-1, 1]) g.quad(m.at(s * 0.265, 0.3, -0.18), m.at(s * 0.265, 0.3, 0.18), m.at(s * 0.265, 0.54, 0), m.at(s * 0.265, 0.54, 0), c);
      zu(-0.33, 0.33, 0.575, 0);
      klotz(g, q, -0.06, 0.06, 0.02, 0.2, 0.18, 0.2, hex(0xd8a860));
      for (const x of [-0.17, 0.17]) klotz(g, q, x - 0.05, x + 0.05, 0.12, 0.21, 0.18, 0.195, WEISS);
      // Lebkuchenmänner
      for (const x of [-0.42, 0.42]) {
        const k = q.sub(x, 0.02, 0.16);
        kug(g, k, 0, 0.21, 0, 0.045, 0.045, 0.018, c, 6, 4);
        klotz(g, k, -0.035, 0.035, 0.06, 0.18, -0.014, 0.014, c);
        for (const s of [-1, 1]) stab(g, k, [0, 0.14, 0], [s * 0.09, 0.15, 0], 0.017, c), stab(g, k, [s * 0.015, 0.08, 0], [s * 0.04, 0, 0], 0.02, c);
      }
    }
  }, [0.6, 1.6]),
  eigen('baecker backhaus zOfen', 'baeckerin', 'Bäcker bei der Arbeit', GH, 'boden', [1.7, 1.8], [['Knetet Teig', 'knet'], ['Trägt Brote', 'traegt'], ['Verkauft Brezeln', 'brezel']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, -0.35, 0, 0.4);
    if (a === 'knet') {
      const t = auf(z, 0, 0.22, 0, 0.5);
      // Backtrog auf Böcken
      brett(g, t, -0.62, 0.62, 0.62, 0.66, -0.2, 0.2, S.wc);
      for (const s of [-1, 1]) {
        holz(g, () => g.hex8([t.p(-0.62, 0.64, s * 0.17), t.p(0.62, 0.64, s * 0.17), t.p(0.68, 0.86, s * 0.27), t.p(-0.68, 0.86, s * 0.27), t.p(-0.62, 0.64, s * 0.21), t.p(0.62, 0.64, s * 0.21), t.p(0.68, 0.86, s * 0.31), t.p(-0.68, 0.86, s * 0.31)], vary(r, S.wc, 0.08)));
        brett(g, t, s * 0.64 - 0.02, s * 0.64 + 0.02, 0.62, 0.86, -0.27, 0.27, S.wc);
        for (const k of [-1, 1]) balken(g, t, [s * 0.45, -0.2, k * 0.24], [s * 0.45, 0.62, k * 0.1], 0.05, 0.05, S.tc);
      }
      ast(g, t, [[-0.4, 0.76, 0, 0.09], [-0.2, 0.8, 0, 0.14, 0.12], [0.1, 0.79, 0, 0.15, 0.12], [0.36, 0.76, 0, 0.09]], 9, hex(0xf0e3c6));
      const hub = (t) => -0.12 + 0.16 * Math.sin(t * 2.6);
      mann(z, e, { art: 'schurze', hut: 'haube', c: S.fa, beug: 0.22, re: [0.16, 0.92, 0.42], li: [-0.16, 0.92, 0.42] });
      schlaegt(z, t, [0, 0.8, 0], (g, q) => kug(g, q, 0, 0.02, -0.06, 0.13, 0.1, 0.11, hex(0xf3e8d0), 8, 5), (t) => 2 * hub(t));
      laib(g, t, 0.5, 0.86, 0.22, 0.3, r, 0.9);
    } else if (a === 'traegt') {
      mann(z, e.sub(0, 0, 0.35), { art: 'schurze', hut: 'keiner', c: S.fb, re: [0.3, 1.72, 0.04], li: [-0.3, 1.72, 0.04] });
      const t = e.sub(0, 1.78, 0.35);
      brett(g, t, -0.55, 0.55, 0, 0.035, -0.17, 0.17, vary(r, S.wc, 0.1));
      brote(g, t.sub(0, 0.035, 0), 1.0, r, { reihen: 1 });
      katze(g, auf(z, 0.45, 0.35, -0.8, 0.12), r, 'sitz');
    } else {
      mann(z, e.sub(-0.1, 0, 0.35), { art: 'kleid', hut: 'haube', c: S.fa, re: [0.42, 1.2, 0.16], li: [-0.2, 1.02, 0.2] });
      stab(g, e, [0.33, 0, 0.52], [0.33, 1.85, 0.52], 0.022, S.wc);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
        const y = 1.75 - i * 0.22;
        stab(g, e, [0.33, y + 0.02, 0.52], [0.33 + s * 0.17, y + 0.03, 0.52], 0.01, S.wc, 3);
        const q = { at: (u, v, o) => e.p(0.33 + s * 0.13 + u, y - 0.08 + v, 0.52 + o) };
        g.arc(q, 0, 0, 0.055, 0.085, 0.2, 2.94, 6, -0.016, 0.016, hex(0xa8602a));
        for (const k of [-1, 1]) g.beam(q, k * 0.07, 0, -k * 0.035, -0.08, 0.028, -0.014, 0.014, hex(0xb56a30));
      }
      Z.korb(g, e.sub(-0.32, 0.86, 0.6), 0, 0, 0, 0.18, 0.15, r);
      for (let i = 0; i < 4; i++) laib(g, e.sub(-0.32, 0.98, 0.6), Math.sin(i * 1.6) * 0.08, 0, Math.cos(i * 1.6) * 0.08, i, r, 0.6);
    }
  }, [0.7, 1.3]),
  eigen('baecker backhaus mill wmuehle kornhaus barn darre', 'mehlmaeuse', 'Mäuse im Mehl', GH, 'boden', [1.0, 0.7], [['Mäusefamilie', 'fam'], ['Weiße Pfoten', 'pfote'], ['Katze lauert', 'katze']], (z) => {
    const { g, r, a } = z,
      sack = (e, voll) => {
        dreh(g, e, voll ? [[0.17, 0], [0.24, 0.08], [0.24, 0.3], [0.21, 0.38], [0.25, 0.4], [0.26, 0.34]] : [[0.17, 0], [0.26, 0.08], [0.27, 0.26], [0.2, 0.42], [0.07, 0.51], [0.13, 0.6]], 11, () => vary(r, hex(0xd8c49a), 0.06), { falt: 0.05, nf: 5 });
        if (voll) g.cyl(e, 0, 0.33, 0, 0.215, 0.06, 0.1, 11, MEHL);
        else g.cyl(e, 0, 0.49, 0, 0.085, 0.085, 0.035, 8, SEIL);
      },
      e = auf(z, -0.12, -0.12, 0.2, 0.2);
    sack(e, a !== 'pfote');
    if (a === 'fam') {
      maus(g, e.sub(0.05, 0.42, 0.05, 0.5), r, 1.3, undefined, 1);
      for (const [x, y, b, s] of [[0.32, 0.2, -1.8, 1.1], [0.45, 0.36, -2.1, 0.7], [0.3, 0.42, -2.4, 0.7], [0.12, 0.44, 2.4, 0.7]]) maus(g, auf(z, x, y, b, 0.04), r, s);
    } else if (a === 'katze') {
      katze(g, auf(z, 0.38, 0.3, -2.2, 0.12), r, 'sitz');
      maus(g, e.sub(-0.06, 0.41, 0.06, 0.9), r, 1.1, undefined, 1);
    } else {
      const q = auf(z, 0.3, -0.2, 1, 0.2);
      sack(q);
      for (const [f, x, y] of [[e, 0.02, 0.27], [e, 0.1, 0.18], [q, -0.04, 0.3], [q, 0.03, 0.2]]) {
        const p = f.sub(0, 0, 0, f === e ? 0 : -1.2);
        kug(g, p, x, y, 0.262, 0.032, 0.026, 0.012, MEHL, 6, 3);
        for (const k of [-1, 0, 1]) kug(g, p, x + k * 0.028, y + 0.038 - Math.abs(k) * 0.01, 0.258, 0.012, 0.015, 0.01, MEHL, 5, 3);
      }
      katze(g, auf(z, 0.1, 0.36, 0.5, 0.15), r, 'schlaf', 3);
    }
    // verstreutes Mehl
    for (let i = 0; i < 9; i++) kug(g, auf(z, r.r(-0.4, 0.45), r.r(0.0, 0.45), 0, 0.02), 0, 0.006, 0, r.r(0.03, 0.07), 0.01, r.r(0.03, 0.06), MEHL, 6, 2);
  }, [0.7, 1.7]),
  eigen('smithy giesser muenze mine', 'loeschtrog', 'Löschtrog', GH, 'boden', [1.4, 1.1], [['Glühende Klinge', 'klinge'], ['Pflugschar', 'pflug'], ['Kette', 'kette']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5),
      heiss = hex(0xff7a1e);
    // ausgehöhlter Stamm mit Eisenbändern
    brett(g, e, -0.6, 0.6, -0.1, 0.12, -0.24, 0.24, S.tc);
    for (const s of [-1, 1]) {
      brett(g, e, -0.62, 0.62, 0.1, 0.5, s * 0.25 - 0.045, s * 0.25 + 0.045, vary(r, S.wc, 0.08));
      brett(g, e, s * 0.58 - 0.045, s * 0.58 + 0.045, 0.1, 0.5, -0.22, 0.22, vary(r, S.wc, 0.08));
      klotz(g, e, s * 0.36 - 0.03, s * 0.36 + 0.03, 0.02, 0.515, -0.31, 0.31, IRON);
    }
    klotz(g, e, -0.55, 0.55, 0.36, 0.4, -0.21, 0.21, hex(0x34505a));
    for (let i = 0; i < 5; i++) kug(g, e, r.r(-0.1, 0.3), 0.41, r.r(-0.12, 0.12), 0.045, 0.02, 0.045, hex(0xcfdcdc), 6, 3);
    if (a === 'klinge') {
      const q = neige(e.sub(0.05, 0.4, 0), 0.75);
      g.hq(boxMap(q), -0.03, 0.03, -0.028, 0.028, -0.12, 0.42, -0.008, 0.008, heiss, K.fire);
      g.hx(boxMap(q), -0.028, 0.028, 0.42, 0.75, -0.008, 0.008, STAHL);
      stab(g, q, [0, 0.72, 0], [0, 0.98, 0], 0.012, IRON);
      stab(g, e, [-0.62, 0.0, 0.42], [-0.4, 0.56, 0.3], 0.018, IRON); // Zange lehnt
      stab(g, e, [-0.56, 0.0, 0.44], [-0.44, 0.56, 0.3], 0.018, IRON);
    } else if (a === 'pflug') {
      const q = e.sub(0.08, 0.4, 0, 0.3);
      g.hex8([q.p(-0.2, -0.05, -0.1), q.p(0.2, -0.05, 0.1), q.p(0.25, 0.32, 0.12), q.p(-0.05, 0.36, -0.12), q.p(-0.2, -0.05, -0.07), q.p(0.2, -0.05, 0.13), q.p(0.25, 0.32, 0.15), q.p(-0.05, 0.36, -0.09)], heiss, K.fire);
      stab(g, q, [0.1, 0.3, 0], [0.12, 0.6, -0.02], 0.02, IRON);
    } else {
      for (let i = 0; i < 9; i++) {
        const t = i / 8,
          q = e.sub(-0.2 + t * 0.75, i < 6 ? 0.42 + Math.sin(t * 3) * 0.16 : 0.42 - (i - 5) * 0.12, 0.05 + (i > 5 ? 0.0 : 0), 0);
        g.arc({ at: (u, v, o) => (i % 2 ? q.p(u, v, o) : q.p(u, o, v)) }, 0, 0, 0.032, 0.058, 0, TAU, 7, -0.013, 0.013, i < 3 ? heiss : IRON, i < 3 ? K.fire : 0);
      }
    }
    lampe(g, e.p(0, 0.6, 0), 2.2);
    if (a !== 'kette') g.out.smoke.push(e.p(-0.05, 0.5, 0));
    const h = auf(z, 0.75, 0.35, 0.6, 0.1);
    g.cyl(h, 0, -0.1, 0, 0.17, 0.15, 0.5, 9, hex(0x6e5a44));
    klotz(g, h, -0.09, 0.09, 0.4, 0.49, -0.045, 0.045, IRON);
    stab(g, h, [0, 0.44, 0.03], [0.05, 0.46, 0.36], 0.017, PAL.wood[2]);
  }, [0.6, 1.5]),
  eigen('smithy stallkoppel wagner gutshof', 'hufeisen', 'Wand des Hufschmieds', GH, 'wand', [1.4, 1.2, -0.5], [['Viele Hufeisen', 'huf'], ['Zangen und Hämmer', 'zange'], ['Glückshufeisen', 'glueck']], (z) => {
    const { g, m, r, S, a } = z,
      huf = (u, v, R, c, o = 0.1) => {
        g.arc(m, u, v, R * 0.62, R, 3.6 - 1.1, 3.6 - 1.1 + 4.5, R > 0.3 ? 11 : 7, o, o + 0.03, c);
        for (let i = 0; i < 5; i++) g.hx(m, u + Math.cos(2.9 + i * 0.9) * R * 0.81 - R * 0.06, u + Math.cos(2.9 + i * 0.9) * R * 0.81 + R * 0.06, v + Math.sin(2.9 + i * 0.9) * R * 0.81 - R * 0.06, v + Math.sin(2.9 + i * 0.9) * R * 0.81 + R * 0.06, o + 0.03, o + 0.036, hex(0xd0d4d6));
      };
    if (a === 'huf') {
      for (const v of [-0.05, 0.42]) H(g, m, -0.65, 0.65, v, v + 0.09, -0.14, 0.09, vary(r, S.tc, 0.1));
      for (let i = 0; i < 10; i++) {
        const u = -0.52 + (i % 5) * 0.26,
          v = i < 5 ? 0.42 : -0.05;
        g.tube(m.at(u, v + 0.05, 0.05), m.at(u, v + 0.07, 0.17), 0.012, IRON, 4);
        if (r.is(0.9)) huf(u, v - 0.06, r.r(0.1, 0.13), vary(r, hex(0x4a4a4e), 0.3), 0.11 + r() * 0.02);
      }
    } else if (a === 'zange') {
      H(g, m, -0.65, 0.65, 0.4, 0.5, -0.14, 0.1, vary(r, S.tc, 0.1));
      H(g, m, -0.62, 0.62, -0.4, -0.32, -0.14, 0.1, vary(r, S.tc, 0.1));
      for (const [u, l] of [[-0.5, 0.62], [-0.28, 0.5], [0.45, 0.56]]) {
        for (const s of [-1, 1]) {
          g.beam(m, u + s * 0.055, 0.42 - l, u - s * 0.012, 0.36, 0.022, 0.11, 0.13, IRON);
          g.beam(m, u - s * 0.012, 0.36, u - s * 0.06, 0.5, 0.026, 0.11, 0.135, IRON);
        }
        g.sphere(m.at(u, 0.37, 0.13), 0.022, 0.022, 0.012, hex(0x8a8f94), 0, 6, 3);
      }
      for (const [u, w] of [[-0.05, 0.08], [0.19, 0.06]]) {
        g.beam(m, u, -0.24, u, 0.4, 0.034, 0.11, 0.145, PAL.wood[2]);
        g.hx(m, u - w, u + w, 0.36, 0.45, 0.085, 0.175, hex(0x55585c));
      }
      g.arc(m, 0.19, -0.36, 0.02, 0.05, 0, TAU, 7, 0.1, 0.12, IRON);
    } else {
      huf(0, 0.02, 0.4, hex(0x55585c), 0.08);
      for (let i = 0; i < 9; i++) laub(g, m, Math.cos(2.9 + i * 0.42) * 0.34, 0.02 + Math.sin(2.9 + i * 0.42) * 0.34, 0.06, 5, LEAF, r, { b: 0.06, o: 0.12, gr: [0.1, 0.16], bl: i % 2 ? S.bl : S.bl2, blp: 0.9 });
      for (const s of [-1, 1]) g.beam(m, s * 0.3, 0.36, s * 0.42, 0.02, 0.06, 0.12, 0.13, S.fa);
    }
    if (a !== 'glueck') return;
    g.tube(m.at(0, 0.55, 0), m.at(0, 0.55, 0.13), 0.03, IRON, 6);
    g.beam(m, 0, 0.55, -0.3, 0.3, 0.02, 0.1, 0.115, SEIL);
    g.beam(m, 0, 0.55, 0.3, 0.3, 0.02, 0.1, 0.115, SEIL);
  }, [0.6, 1.6]),
  eigen('smithy giesser saege gerber wagner', 'schleifer', 'Scherenschleifer', GH, 'boden', [1.6, 1.6], [['Messer', 'messer'], ['Schwert', 'schwert'], ['Sense', 'sense']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5),
      R = 0.32;
    // Bock mit Stein, der sich dreht
    for (const x of [-0.13, 0.13]) for (const s of [-1, 1]) balken(g, e, [x, -0.2, 0.3 + s * 0.32], [x, 0.62, 0.3 + s * 0.05], 0.06, 0.06, S.tc);
    for (const s of [-1, 1]) brett(g, e, -0.2, 0.2, 0.28, 0.33, 0.3 + s * 0.2 - 0.025, 0.3 + s * 0.2 + 0.025, S.tc);
    schlaegt(z, e, [0, 0.6, 0.3], (g, q) => {
      const m = { at: (u, v, o) => q.p(o, v, u) };
      steinig(g, () => {
        g.arc(m, 0, 0, 0.04, R, 0, TAU, 12, -0.055, 0.055, () => vary(r, hex(0xa39c8e), 0.06));
      });
      stab(g, q, [-0.22, 0, 0], [0.2, 0, 0], 0.022, IRON);
      stab(g, q, [0.2, 0, 0], [0.2, 0, 0.14], 0.016, IRON);
      stab(g, q, [0.2, 0, 0.14], [0.3, 0, 0.14], 0.02, S.wc);
    }, (t) => t * 5);
    hocker(z, e.sub(0, 0, -0.36), 0.47);
    const w = { messer: 0.3, schwert: 0.85, sense: 0.95 }[a];
    mann(z, e.sub(0, 0, -0.4), { pose: 'sitz', art: 'schurze', c: S.fa, schurz: LEDER, hut: r.p(['kappe', 'haar']), bart: r.is(0.6), re: [0.22, 1.27, 0.5], li: [-0.24, 1.27, 0.5], nick: 0.35 });
    const q = neige(e.sub(-0.24, 0.93, 0.13), -1.52);
    if (a === 'sense') {
      const P0 = [[0, 0, 0], [0.02, 0.3, 0.02], [0.09, 0.6, 0.03], [0.24, 0.85, 0.02]];
      for (let i = 0; i < 3; i++) g.hex8([q.p(P0[i][0], P0[i][1], 0), q.p(P0[i + 1][0], P0[i + 1][1], 0), q.p(P0[i + 1][0] - 0.05 + i * 0.012, P0[i + 1][1], 0), q.p(P0[i][0] - 0.07, P0[i][1], 0), q.p(P0[i][0], P0[i][1], 0.012), q.p(P0[i + 1][0], P0[i + 1][1], 0.012), q.p(P0[i + 1][0] - 0.05 + i * 0.012, P0[i + 1][1], 0.012), q.p(P0[i][0] - 0.07, P0[i][1], 0.012)], STAHL);
    } else klinge(g, q, w, STAHL, a === 'schwert' ? GOLD : LEDER);
    // Funken
    for (let i = 0; i < 9; i++) {
      const t = 0.1 + r() * 0.3;
      stab(g, e, [r.r(-0.06, 0.06), 0.92 + t * 0.3, 0.3 + t], [r.r(-0.08, 0.08), 0.94 + t * 0.2, 0.36 + t], 0.006, GLUT[2], 3);
    }
    const k = auf(z, 0.58, 0.1, 0.4, 0.15);
    Z.korb(g, k, 0, 0, 0, 0.17, 0.2, r);
    for (let i = 0; i < 4; i++) klinge(g, neige(kipp(k.sub(r.r(-0.07, 0.07), 0.3, r.r(-0.07, 0.07), i), r.r(-0.25, 0.25)), Math.PI + r.r(-0.2, 0.2)), 0.25, STAHL, LEDER);
  }, [0.7, 1.3]),
  eigen('faerber seiler zLeine house gerber', 'garn', 'Garn und Webzeug', GH, 'boden', [1.5, 1.5], [['Bunte Stränge', 'strang'], ['Am Spinnrad', 'rad'], ['Webrahmen', 'web']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5);
    if (a === 'strang') {
      for (const x of [-0.7, 0.7]) for (const s of [-1, 1]) balken(g, e, [x, -0.2, s * 0.34], [x, 1.42, s * 0.03], 0.055, 0.055, S.tc);
      for (const [y, d] of [[1.36, 0], [0.8, 0.16]]) for (const s of d ? [-1, 1] : [0]) {
        stab(g, e, [-0.8, y, s * d], [0.8, y, s * d], 0.025, S.wc, 6);
        const n = d ? 4 : 6;
        for (let i = 0; i < n; i++) {
          const c = TUCH[(i * 3 + r.i(7)) % 7],
            x = lerp(-0.58, 0.58, i / (n - 1)),
            l = r.r(0.34, 0.46);
          ast(g, e, [[x, y + 0.04, s * d, 0.04, 0.05], [x + 0.02, y - 0.12, s * d, 0.045, 0.06], [x + 0.01, y - l, s * d, 0.065, 0.055], [x, y - l - 0.05, s * d, 0.03]], 7, (i) => vary(r, c, 0.12));
          g.cyl(e, x, y - 0.14, s * d, 0.055, 0.055, 0.03, 6, mal(c, 0.65), 0, false);
        }
      }
      Z.korb(g, e.sub(0, 0, 0.45), 0, 0, 0, 0.24, 0.2, r);
      for (let i = 0; i < 6; i++) kug(g, e, Math.sin(i * 1.05) * 0.13 * (i ? 1 : 0), 0.24, 0.45 + Math.cos(i * 1.05) * 0.13 * (i ? 1 : 0), 0.085, 0.08, 0.085, TUCH[(i * 2) % 7], 6, 4);
    } else if (a === 'rad') {
      const q = e.sub(0.12, 0, 0.36);
      brett(g, q, -0.45, 0.4, 0.38, 0.44, -0.08, 0.08, S.wc);
      for (const [x, y] of [[-0.38, -0.12], [-0.38, 0.12], [0.33, 0]]) stab(g, q, [x, 0.4, y], [x * 1.15, -0.15, y * 1.8], 0.024, S.tc);
      for (const s of [-1, 1]) stab(g, q, [0.17, 0.42, s * 0.06], [0.17, 0.82, s * 0.06], 0.02, S.tc);
      schlaegt(z, q, [0.17, 0.8, 0], (g, f) => {
        rad({ ...z, g }, { at: (u, v, o) => f.p(u, v - 0.3, o * 0.6) }, 0.3, 8, 0);
      }, (t) => -t * 3.2, 'z');
      stab(g, q, [-0.34, 0.42, 0], [-0.34, 0.72, 0], 0.02, S.tc);
      ast(g, q, [[-0.4, 0.72, 0, 0.02], [-0.34, 0.72, 0, 0.055], [-0.26, 0.72, 0, 0.02]], 7, S.fa);
      stab(g, q, [-0.3, 0.74, 0.02], [0.17, 1.09, 0.02], 0.005, WEISS, 3);
      stab(g, q, [-0.42, 0.42, -0.02], [-0.44, 1.18, -0.02], 0.018, S.wc);
      ast(g, q, [[-0.44, 0.95, -0.02, 0.03], [-0.44, 1.08, -0.02, 0.085], [-0.44, 1.24, -0.02, 0.02]], 7, hex(0xeae2d0));
      hocker(z, e.sub(-0.2, 0, -0.24), 0.45);
      mann(z, e.sub(-0.2, 0, -0.28), { pose: 'sitz', art: 'kleid', hut: 'haube', c: S.fb, re: [0.24, 1.2, 0.46], li: [-0.16, 1.4, 0.44], nick: 0.2 });
    } else {
      const q = kipp(e, 0.16),
        c = S.fa,
        d = S.fb;
      for (const s of [-1, 1]) {
        brett(g, q, s * 0.56 - 0.045, s * 0.56 + 0.045, -0.1, 1.5, -0.04, 0.04, vary(r, S.tc, 0.08));
        balken(g, e, [s * 0.56, -0.2, -0.55], [s * 0.56, 1.1, -0.2], 0.05, 0.05, S.tc);
      }
      for (const y of [1.38, 0.24]) stab(g, q, [-0.66, y, 0], [0.66, y, 0], 0.042, S.wc, 7);
      const N = 12,
        W = 10;
      for (let i = 0; i < N; i++) for (let j = 0; j < 6; j++) {
        const u = (i - N / 2) / 13,
          v = 0.28 + j * 0.105,
          k = (Math.abs(i - 5.5) + j * 1.0) % 4 < 2;
        g.quad(q.p(u, v, 0.05), q.p(u + 1 / 13, v, 0.05), q.p(u + 1 / 13, v + 0.105, 0.05), q.p(u, v + 0.105, 0.05), j === 0 ? GOLD : k ? c : d, K.solid);
      }
      for (let i = 0; i <= W; i++) stab(g, q, [-0.45 + i * 0.09, 0.9, 0.04], [-0.45 + i * 0.09, 1.36, 0.04], 0.005, LEINEN, 3);
      brett(g, q, -0.6, 0.6, 0.93, 0.975, 0.03, 0.09, PAL.wood[2]);
      Z.korb(g, e.sub(0.35, 0, 0.42), 0, 0, 0, 0.18, 0.15, r);
      for (let i = 0; i < 4; i++) kug(g, e, 0.35 + Math.sin(i * 1.6) * 0.08, 0.19, 0.42 + Math.cos(i * 1.6) * 0.08, 0.07, 0.065, 0.07, [c, d, GOLD, LEINEN][i], 7, 5);
    }
  }, [0.6, 1.5]),
  eigen('gerber stallkoppel wagner', 'schuster', 'Leder und Schuhe', GH, 'boden', [1.4, 1.1], [['Stiefelreihe', 'reihe'], ['Schuster bei der Arbeit', 'mann'], ['Lederrollen', 'rolle']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45),
      stiefel = (q, s, c, h = 0.3) => {
        const f = gross(q, s);
        ast(g, f, [[0, h, 0, 0.075, 0.085], [0, h * 0.6, 0, 0.062, 0.07], [0, 0.09, 0, 0.06, 0.072], [0, 0.06, 0.08, 0.055, 0.055], [0, 0.04, 0.17, 0.05, 0.035], [0, 0.035, 0.21, 0.02]], 6, () => vary(r, c, 0.06));
        g.cyl(f, 0, h - 0.02, 0, 0.082, 0.085, 0.035, 7, mal(c, 0.7), 0, false);
        klotz(g, f, -0.045, 0.045, 0, 0.03, -0.07, 0.02, DARK);
      };
    if (a === 'mann') {
      hocker(z, e.sub(-0.12, 0, -0.2), 0.45);
      mann(z, e.sub(-0.12, 0, -0.24), { pose: 'sitz', art: 'schurze', schurz: LEDER, c: S.fb, hut: 'kappe', bart: 1, li: [-0.1, 1.05, 0.46], re: [0.22, 1.36, 0.36], nick: 0.4, schlag: { arm: 're', hub: (t) => 0.25 + 0.3 * Math.sin(t * 5) * (Math.sin(t * 0.7) > -0.2 ? 1 : 0.1), was: (g, q) => (stab(g, q, [0, -0.02, 0.0], [0, 0.0, 0.2], 0.014, S.wc), klotz(g, q, -0.03, 0.03, -0.06, 0.05, 0.17, 0.22, IRON)) } });
      stiefel(e.sub(-0.12, 0.62, 0.16, 0), 0.9, hex(0x7a4a2a), 0.2);
      tisch(z, e.sub(0.5, 0, 0.05), 0.5, 0.5, 0.5);
      for (let i = 0; i < 3; i++) stiefel(e.sub(0.35 + i * 0.15, 0.5, 0.05), 0.75, r.p([LEDER, hex(0x3a2a22), hex(0x9a3a2a)]), 0.16);
      kerze(g, e, 0.66, 0.5, -0.14);
      lampe(g, e.p(0.66, 0.8, 0), 1.8);
    } else if (a === 'reihe') {
      for (const x of [-0.55, 0.55]) for (const s of [-1, 1]) brett(g, e, x - 0.03, x + 0.03, -0.2, 0.86, s * 0.14 - 0.03, s * 0.14 + 0.03, S.tc);
      for (const y of [0.3, 0.82]) brett(g, e, -0.66, 0.66, y, y + 0.04, -0.19, 0.19, vary(r, S.wc, 0.1));
      for (const y of [0.34, 0.86]) for (let i = 0; i < 3; i++) {
        const c = r.p([LEDER, hex(0x3a2a22), hex(0x9a3a2a), hex(0xa8703e)]),
          h = y > 0.5 ? r.r(0.2, 0.36) : 0.2;
        for (const s of [-0.065, 0.065]) stiefel(e.sub(-0.42 + i * 0.42 + s, y, -0.02, s), 0.85, c, h);
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const c = r.p([LEDER, hex(0xa8703e), hex(0x8a5a34), hex(0x4a3226)]),
          [x, y] = i < 3 ? [-0.36 + i * 0.34, 0.15] : [-0.19 + (i - 3) * 0.34, 0.42],
          l = r.r(0.34, 0.46);
        for (let j = 0; j < 2; j++) g.arc({ at: (u, v, o) => e.p(x + u, y + v, o) }, 0, 0, 0.04 + j * 0.065, 0.075 + j * 0.075, j, j + TAU * 0.96, 6 + j * 2, -l, l, () => vary(r, c, 0.07));
        for (const s of [-1, 1]) g.arc({ at: (u, v, o) => e.p(x + u, y + v, o + s * l * 0.5) }, 0, 0, 0.15, 0.16, 0, TAU, 7, -0.02, 0.02, SEIL);
      }
      const q = e.sub(0.62, 0, 0.3, -0.4);
      g.cyl(q, 0, -0.1, 0, 0.16, 0.15, 0.5, 9, hex(0x6e5a44));
      stiefel(q.sub(0, 0.4, 0), 1, hex(0x9a3a2a), 0.3);
    }
  }, [0.6, 1.6]),
  eigen('seiler werft kai hafenkran mole anleger jetty', 'tauwerk', 'Tauwerk', GH, 'boden', [1.5, 1.1], [['Taurollen', 'rolle'], ['Große Haspel', 'haspel'], ['Knotenbrett', 'knoten']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45);
    if (a === 'rolle') {
      for (const [x, y, n, R] of [[-0.36, -0.05, 4, 0.32], [0.34, 0.12, 2, 0.26]]) {
        const q = auf(z, x, y, r(), 0.2),
          c = vary(r, SEIL, 0.18);
        for (let j = 0; j < n; j++) for (const k of j === n - 1 ? [0, 1] : [0]) g.arc({ at: (u, v, o) => q.p(u, 0.03 + j * 0.065 + o, v) }, 0, 0, R - 0.07 - k * 0.075, R - k * 0.075, j, j + TAU, 13, -0.03, 0.032, () => vary(r, c, 0.07));
        ast(g, q, [[R - 0.04, n * 0.065, 0, 0.03], [R + 0.1, n * 0.03, 0.12, 0.03], [R + 0.05, 0.03, 0.3, 0.03], [R - 0.2, 0.03, 0.42, 0.03]], 5, c);
      }
    } else if (a === 'haspel') {
      for (const s of [-1, 1]) {
        for (const k of [-1, 1]) balken(g, e, [s * 0.52, -0.2, k * 0.36], [s * 0.52, 0.62, 0], 0.07, 0.07, S.tc);
        g.arc({ at: (u, v, o) => e.p(s * 0.36 + o, 0.58 + v, u) }, 0, 0, 0.04, 0.42, 0, TAU, 12, -0.025, 0.025, () => vary(r, S.wc, 0.1));
      }
      stab(g, e, [-0.66, 0.58, 0], [0.62, 0.58, 0], 0.045, S.tc, 7);
      for (let i = 0; i < 7; i++) g.arc({ at: (u, v, o) => e.p(-0.29 + i * 0.097 + o, 0.58 + v, u) }, 0, 0, 0.2, 0.33 - (i % 2) * 0.015, i, i + TAU, 11, -0.046, 0.046, () => vary(r, SEIL, 0.1));
      ast(g, e, [[0.2, 0.7, 0.3, 0.032], [0.22, 0.3, 0.42, 0.032], [0.3, 0.03, 0.55, 0.032], [0.6, 0.03, 0.5, 0.032]], 6, SEIL);
      stab(g, e, [-0.64, 0.58, 0], [-0.66, 0.84, 0], 0.025, IRON);
      stab(g, e, [-0.66, 0.82, 0], [-0.8, 0.82, 0], 0.028, S.wc);
    } else {
      const q = kipp(e, 0.2);
      brett(g, q, -0.56, 0.56, 0.2, 1.05, -0.03, 0.02, vary(r, S.wc, 0.08));
      for (const s of [-1, 1]) brett(g, q, s * 0.58 - 0.04, s * 0.58 + 0.04, -0.1, 1.12, -0.04, 0.05, S.tc), balken(g, e, [s * 0.5, -0.2, -0.55], [s * 0.5, 0.85, -0.18], 0.045, 0.045, S.tc);
      const m = boxMap(q),
        c = () => vary(r, SEIL, 0.12);
      for (let i = 0; i < 6; i++) {
        const [x, y] = [-0.35 + (i % 3) * 0.35, i < 3 ? 0.82 : 0.44];
        if (i % 3 === 0) for (const k of [-1, 1]) g.arc(m, x + k * 0.045, y, 0.045, 0.085, 0, TAU, 7, 0.02 + (k > 0 ? 0.01 : 0), 0.055 + (k > 0 ? 0.01 : 0), c());
        else if (i % 3 === 1) g.arc(m, x, y - 0.03, 0.06, 0.095, -1, 4.1, 9, 0.02, 0.055, c()), g.beam(m, x - 0.09, y + 0.08, x + 0.07, y + 0.13, 0.035, 0.03, 0.07, c());
        else for (let j = 0; j < 3; j++) g.arc(m, x, y + 0.07 - j * 0.065, 0.02, 0.05, 0, TAU, 7, 0.02, 0.06, c());
        g.beam(m, x, y + 0.08, x, y + 0.17, 0.03, 0.02, 0.05, c());
        g.beam(m, x + 0.03, y - 0.08, x + 0.05, y - 0.16, 0.03, 0.02, 0.05, c());
      }
      for (const R of [0.24, 0.17]) g.arc({ at: (u, v, o) => auf(z, 0.35, 0.45, 0, 0.2).p(u, 0.03 + o, v) }, 0, 0, R - 0.06, R, R * 9, R * 9 + TAU, 11, -0.03, 0.03, SEIL);
    }
  }, [0.6, 1.6]),
  eigen('toepfer faerber zZieh aqua', 'topfbrett', 'Töpfe in der Sonne', GH, 'boden', [1.6, 1.2], [['Trockenbrett', 'brett'], ['Riesenkrug', 'riese'], ['Scherben', 'scherbe']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5);
    if (a === 'brett') {
      for (const x of [-0.62, 0.62]) for (const s of [-1, 1]) brett(g, e, x - 0.03, x + 0.03, -0.2, s < 0 ? 0.95 : 0.55, s * 0.2 - 0.03, s * 0.2 + 0.03, S.tc);
      for (const [y, d] of [[0.55, 0.1], [0.95, -0.14]]) {
        brett(g, e, -0.76, 0.76, y - 0.045, y, d - 0.15, d + 0.15, vary(r, S.wc, 0.1));
        const c = r.is(0.5) ? hex(0xc9b59a) : undefined, // noch roh
          k = r.p(['krug', 'topf', 'vase']);
        for (let i = 0; i < 5; i++) gefaess(g, e.sub(-0.58 + i * 0.29, y, d, r()), 0, 0, 0, r.r(0.25, 0.32), r, { k: r.is(0.7) ? k : r.p(['schale', 'becher', 'krug']), ...(c ? { c } : {}) });
      }
      for (let i = 0; i < 3; i++) gefaess(g, auf(z, -0.45 + i * 0.45, 0.45, r(), 0.1), 0, 0, 0, r.r(0.34, 0.5), r);
    } else if (a === 'riese') {
      const c = r.p([hex(0xb86b42), hex(0xc98a5c), S.pt]);
      dreh(g, e, [[0.24, -0.05], [0.4, 0.25], [0.5, 0.6], [0.44, 0.92], [0.24, 1.12], [0.22, 1.22], [0.3, 1.3], [0.24, 1.28], [0.18, 1.1]], 16, (i, j) => (i === 2 ? (j % 2 ? mal(c, 0.65) : WEISS) : i === 3 ? mixc(c, WEISS, 0.25) : vary(r, c, 0.04)));
      for (const s of [-1, 1]) ast(g, e, [[s * 0.23, 1.16, 0, 0.04], [s * 0.5, 1.12, 0, 0.042], [s * 0.54, 0.9, 0, 0.04], [s * 0.44, 0.78, 0, 0.04]], 6, mal(c, 0.8));
      kind(z, auf(z, 0.68, 0.32, -1.2, 0.15), 0.6, { c: S.fa, re: [0.2, 1.35, 0.3], li: [-0.2, 1.35, 0.3], blick: 0.2 });
    } else {
      for (let i = 0; i < 26; i++) {
        const b = r() * TAU,
          t = Math.sqrt(r()) * 0.5,
          q = kipp(e.sub(Math.sin(b) * t, 0.03 + (0.5 - t) * 0.42, Math.cos(b) * t, r() * 6), r.r(-0.7, 0.7)),
          s = r.r(0.07, 0.16),
          c = vary(r, r.p([hex(0xb86b42), hex(0xc98a5c), hex(0x2f6d8f), hex(0xe5dcc4), hex(0x3f7a5c)]), 0.1);
        g.hq(boxMap(q), -s, s * 0.6, -s * 0.3, s, -s * 0.6, s * 0.7, -0.012, 0.012, c);
      }
      g.cyl(e, 0, -0.02, 0, 0.42, 0.12, 0.3, 9, hex(0x9a6242));
      gefaess(g, kipp(e.sub(-0.4, 0.17, 0.32, 0.6), -1.35), 0, 0, 0, 0.42, r, { k: 'krug' });
      katze(g, auf(z, 0.5, 0.35, -0.5, 0.12), r, 'sitz');
    }
  }, [0.6, 1.6]),
  eigen('toepfer glashuette theater faerber zPavillon irrgarten', 'malerin', 'Beim Malen', GH, 'boden', [1.6, 1.7], [['Krug', 'krug'], ['Staffelei', 'staffel'], ['Schild', 'schild']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5),
      farben = [ROT, GOLD, hex(0x2f6d8f), hex(0x4f8a3a), WEISS],
      pinsel = (c) => (g, q) => (stab(g, q, [0, -0.02, -0.04], [0, 0.03, 0.14], 0.008, S.wc, 4), kug(g, q, 0, 0.035, 0.155, 0.012, 0.012, 0.025, c, 5, 3)),
      hub = (t) => -0.05 + 0.1 * Math.sin(t * 1.7);
    if (a === 'krug') {
      hocker(z, e.sub(0, 0, -0.3), 0.45);
      mann(z, e.sub(0, 0, -0.34), { pose: 'sitz', art: 'kleid', hut: 'haube', c: S.fa, li: [-0.2, 1.22, 0.42], re: [0.2, 1.28, 0.38], nick: 0.25, schlag: { arm: 're', hub, was: pinsel(farben[2]) } });
      tisch(z, e.sub(0, 0, 0.32), 0.9, 0.5, 0.62);
      const q = e.sub(0.0, 0.62, 0.3);
      dreh(g, q, [[0.09, 0], [0.17, 0.12], [0.17, 0.26], [0.09, 0.38], [0.11, 0.43], [0.08, 0.42]], 12, (i, j) => (i === 1 ? (j % 3 ? WEISS : farben[2]) : i === 2 && j % 2 ? farben[1] : hex(0xe5dcc4)));
      for (let i = 0; i < 4; i++) g.cyl(e, -0.36 + i * 0.1, 0.62, 0.48, 0.04, 0.045, 0.06, 7, farben[i]);
      gefaess(g, e.sub(0.34, 0.62, 0.34), 0, 0, 0, 0.3, r, { k: 'vase' });
    } else {
      const q = kipp(e.sub(0.32, 0, 0.1, -0.35), 0.15);
      mann(z, e.sub(-0.4, 0, 0.42, 2.0), { art: a === 'staffel' ? 'robe' : 'schurze', hut: a === 'staffel' ? 'feder' : 'kappe', c: S.fb, li: [-0.3, 1.12, 0.22], re: [0.18, 1.28, 0.42], schlag: { arm: 're', hub, was: pinsel(farben[0]) } });
      // Palette
      const p = kipp(e.sub(-0.4, 0, 0.42, 2.0).sub(-0.3, 1.16, 0.25), -0.5);
      g.cyl(p, 0, 0, 0, 0.13, 0.13, 0.015, 10, PAL.wood[2]);
      for (let i = 0; i < 5; i++) kug(g, p, Math.sin(i * 1.1) * 0.085, 0.02, Math.cos(i * 1.1) * 0.085, 0.022, 0.01, 0.022, farben[i], 6, 3);
      for (const s of [-1, 1]) brett(g, q, s * 0.34 - 0.022, s * 0.34 + 0.022, -0.15, 1.6, -0.03, 0.0, S.tc);
      balken(g, e.sub(0.32, 0, 0.1, -0.35), [0, -0.2, -0.75], [0, 1.4, -0.22], 0.04, 0.04, S.tc);
      brett(g, q, -0.42, 0.42, 0.72, 0.76, -0.03, 0.08, S.tc);
      const m = boxMap(q);
      if (a === 'staffel') {
        klotz(g, q, -0.38, 0.38, 0.76, 1.42, 0, 0.03, WEISS);
        g.quad(m.at(-0.35, 1.08, 0.034), m.at(0.35, 1.08, 0.034), m.at(0.35, 1.39, 0.034), m.at(-0.35, 1.39, 0.034), hex(0x9cc4d8));
        g.quad(m.at(-0.35, 0.79, 0.034), m.at(0.35, 0.79, 0.034), m.at(0.35, 1.08, 0.034), m.at(-0.35, 1.08, 0.034), hex(0x6f9a4a));
        g.hx(m, -0.2, 0.02, 0.98, 1.14, 0.034, 0.042, hex(0xeadfc6));
        g.hq(m, -0.24, 0.06, -0.1, -0.08, 1.14, 1.28, 0.034, 0.044, hex(0xa3523b));
        g.arc(m, 0.2, 1.28, 0, 0.05, 0, TAU, 9, 0.034, 0.042, GOLD);
        g.arc(m, 0.2, 1.06, 0, 0.07, 0, TAU, 8, 0.034, 0.044, hex(0x3f6a2e));
      } else {
        brett(g, q, -0.4, 0.4, 0.76, 1.3, 0, 0.04, vary(r, S.wc, 0.08));
        for (const [u0, u1, v0, v1] of [[-0.4, 0.4, 0.76, 0.8], [-0.4, 0.4, 1.26, 1.3], [-0.4, -0.36, 0.76, 1.3], [0.36, 0.4, 0.76, 1.3]]) g.hx(m, u0, u1, v0, v1, 0.04, 0.055, GOLD);
        g.arc(m, 0, 1.0, 0.0, 0.13, 0, TAU, 11, 0.04, 0.05, S.pt);
        for (let i = 0; i < 6; i++) g.arc(m, Math.cos(i * 1.05) * 0.1, 1.0 + Math.sin(i * 1.05) * 0.1, 0, 0.042, 0, TAU, 6, 0.045, 0.058, i < 4 ? S.bl : hex(0xd8c8a8));
      }
      for (let i = 0; i < 3; i++) g.cyl(auf(z, 0.55 + (i % 2) * 0.12, -0.25 + i * 0.13, 0, 0.04), 0, 0, 0, 0.05, 0.055, 0.09, 8, farben[i]);
    }
  }, [0.7, 1.4]),
  eigen('glashuette leuchtturm alchemie', 'glasware', 'Glas', GH, 'boden', [1.4, 1.5], [['Bunte Kugeln', 'kugel'], ['Flaschenbaum', 'baum'], ['Auslage', 'auslage']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45),
      cs = [hex(0x3fae6a), hex(0xd8483a), hex(0x3a8ad0), hex(0xe8a832), hex(0xa85cd0), hex(0x3fc0b8)];
    if (a === 'kugel') {
      for (let i = 0; i < 7; i++) {
        const b = i * 2.4,
          t = 0.24 * Math.sqrt(i),
          q = auf(z, Math.sin(b) * t, Math.cos(b) * t * 0.8, 0, 0.08),
          h = 0.5 + ((i * 37) % 5) * 0.16,
          R = 0.09 + (i % 3) * 0.02;
        stab(g, q, [0, -0.15, 0], [0, h, 0], 0.014, IRON, 4);
        g.cyl(q, 0, h - 0.02, 0, 0.02, 0.05, 0.03, 7, GOLD);
        kug(g, q, 0, h + R, 0, R, R, R, mal(cs[i % 6], 0.36), 9, 7, K.fire);
        kug(g, q, -R * 0.35, h + R * 1.45, R * 0.72, R * 0.18, R * 0.16, R * 0.1, WEISS, 5, 3);
      }
      lampe(g, e.p(0, 0.8, 0), 1.8);
    } else if (a === 'baum') {
      ast(g, e, [[0, -0.15, 0, 0.07], [0.02, 0.5, 0, 0.055], [-0.02, 1.0, 0.02, 0.04], [0.02, 1.35, 0, 0.02]], 7, hex(0x6b5138));
      for (let i = 0; i < 10; i++) {
        const b = i * 2.4,
          y = 0.5 + i * 0.09,
          R = 0.42 - i * 0.022,
          p = [Math.sin(b) * R, y + 0.2, Math.cos(b) * R];
        ast(g, e, [[0, y, 0, 0.025], [p[0] * 0.6, y + 0.07, p[2] * 0.6, 0.018], [...p, 0.01]], 4, hex(0x6b5138));
        const q = kipp(e.sub(p[0], p[1] + 0.17, p[2], b), Math.PI - 0.5);
        dreh(g, q, [[0.05, 0], [0.055, 0.02], [0.052, 0.14], [0.02, 0.19], [0.018, 0.25]], 7, mal(cs[i % 6], 0.34), { k: K.fire });
      }
      lampe(g, e.p(0, 1, 0), 2);
    } else {
      tisch(z, e, 1.2, 0.5, 0.6);
      brett(g, e, -0.55, 0.55, 0.8, 0.83, -0.24, -0.06, S.wc);
      for (const x of [-0.5, 0.5]) brett(g, e, x - 0.02, x + 0.02, 0.6, 0.8, -0.22, -0.08, S.tc);
      for (let i = 0; i < 9; i++) {
        const o = i < 5;
        kolben(g, e.p(o ? -0.44 + i * 0.22 : -0.42 + (i - 5) * 0.28, o ? 0.83 : 0.6, o ? -0.15 : 0.1), r.r(0.17, 0.24), r, cs[i % 6], i % 3);
      }
      lampe(g, e.p(0, 0.9, 0), 2);
      Z.korb(g, e.sub(0.4, 0, 0.42), 0, 0, 0, 0.18, 0.15, r);
      for (let i = 0; i < 9; i++) HO.heu(g, e.p(0.4 + r.r(-0.12, 0.12), 0.18, 0.42 + r.r(-0.12, 0.12)), [0, 1, 0], r);
      for (let i = 0; i < 3; i++) kug(g, e, 0.33 + i * 0.07, 0.2, 0.4 + (i % 2) * 0.07, 0.05, 0.05, 0.05, mal(cs[i + 2], 0.36), 7, 5, K.fire);
    }
  }, [0.6, 1.6]),
  eigen('saege forsthaus koehler zHolz werft house', 'saegebock', 'Holzarbeit', GH, 'boden', [2.0, 1.6], [['Zu zweit sägen', 'zwei'], ['Holzhacker', 'hacker'], ['Schnitzer', 'schnitz']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.6),
      rinde = hex(0x6e5a44),
      kern = hex(0xd8b684),
      stamm = (p, q, R) => (ast(g, e, [[...p, R], [...q, R * 0.95]], 8, () => vary(r, rinde, 0.1)), [p, q].forEach((b, i) => kug(g, e, b[0] + (i ? 0.004 : -0.004) * Math.sign(q[0] - p[0]), b[1], b[2], 0.012, R * 0.88, R * 0.88, kern, 6, 4)));
    if (a === 'zwei') {
      for (const x of [-0.4, 0.4]) for (const s of [-1, 1]) balken(g, e, [x, -0.2, s * 0.3], [x, 0.82, -s * 0.18], 0.06, 0.06, S.tc);
      stab(g, e, [-0.4, 0.42, 0], [0.4, 0.42, 0], 0.03, S.tc);
      stamm([-0.75, 0.72, 0], [0.75, 0.72, 0], 0.12);
      const zug = (t) => 0.13 * Math.sin(t * 2.4);
      // Säge geht hin und her, die Arme folgen
      schlaegt(z, e, [0.08, 3.6, 0], (g, q) => {
        holz(g, () => g.hx(boxMap(q), -0.012, 0.012, -2.86, -2.72, -0.62, 0.62, STAHL));
        for (const s of [-1, 1]) stab(g, q, [0, -2.86, s * 0.62], [0, -2.52, s * 0.62], 0.02, S.wc);
      }, (t) => zug(t) * 0.32);
      for (const s of [-1, 1]) mann(z, e.sub(0.08, 0, s * 0.98, s > 0 ? Math.PI : 0), { c: s > 0 ? S.fa : S.fb, hut: s > 0 ? 'stroh' : 'kappe', re: [0.05, 1.0, 0.36], li: [-0.06, 1.12, 0.36], beug: 0.12 });
      for (let i = 0; i < 16; i++) g.box(auf(z, r.r(-0.2, 0.35), r.r(-0.3, 0.3), r() * 6, 0.02), 0, 0, 0, 0.05, 0.01, 0.03, kern);
    } else if (a === 'hacker') {
      const k = auf(z, 0.05, 0.42, 0, 0.2);
      g.cyl(k, 0, -0.1, 0, 0.25, 0.22, 0.5, 11, rinde);
      g.cyl(k, 0, 0.4, 0, 0.205, 0.2, 0.012, 11, kern);
      ast(g, k, [[0, 0.41, 0, 0.075], [0, 0.72, 0, 0.07]], 7, rinde);
      kug(g, k, 0, 0.72, 0, 0.068, 0.01, 0.068, kern, 7, 3);
      mann(z, auf(z, 0, -0.32, 0, 0.2), { c: S.fa, art: 'hemd', hut: 'kappe', bart: 1, li: [-0.22, 1.02, 0.24], re: [0.05, 1.5, 0.38], schlag: { arm: 're', hub: (t) => ((k) => -1.5 + 1.55 * (k < 0.75 ? 1 - Math.sin((k / 0.75) * Math.PI * 0.5) : (k - 0.75) / 0.25))((t * 0.55) % 1), was: (g, q) => (stab(g, q, [0, -0.04, -0.12], [0, 0.0, 0.5], 0.018, S.wc), g.hq(boxMap(q), -0.012, 0.012, -0.01, 0.01, -0.13, 0.05, 0.42, 0.52, STAHL)) } });
      for (let i = 0; i < 11; i++) {
        const b = 1.2 + r() * 3.6,
          q = auf(z, 0.05 + Math.sin(b) * r.r(0.42, 0.75), 0.42 + Math.cos(b) * r.r(0.3, 0.55), r() * 6, 0.1);
        g.hq({ at: (u, v, o) => q.p(o, v, u) }, -0.07, 0.07, -0.01, 0.01, 0, 0.09, -0.17, 0.17, r.is(0.5) ? kern : rinde);
      }
    } else {
      // Schnitzpferd, auf dem einer rittlings sitzt
      const m = boxMap(e);
      brett(g, e, -0.7, 0.65, 0.4, 0.46, -0.11, 0.11, S.wc);
      for (const [x, s] of [[-0.6, 1], [-0.6, -1], [0.55, 1], [0.55, -1]]) stab(g, e, [x, 0.42, s * 0.07], [x * 1.12, -0.15, s * 0.26], 0.03, S.tc);
      mann(z, e.sub(-0.3, 0, 0, Math.PI / 2), { pose: 'sitz', c: S.fb, hut: 'stroh', bart: 1, re: [0.17, 1.2, 0.42], li: [-0.17, 1.2, 0.42], nick: 0.4 });
      holz(g, () => g.hex8([m.at(0.2, 0.72, -0.05), m.at(0.62, 0.86, -0.05), m.at(0.62, 0.92, -0.05), m.at(0.2, 0.8, -0.05), m.at(0.2, 0.72, 0.05), m.at(0.62, 0.86, 0.05), m.at(0.62, 0.92, 0.05), m.at(0.2, 0.8, 0.05)], kern));
      brett(g, e, 0.36, 0.46, 0.46, 0.94, -0.06, 0.06, S.tc);
      klotz(g, e, 0.13, 0.16, 0.8, 0.83, -0.22, 0.22, STAHL);
      // seine Löffel und ein Holzvogel
      const q = auf(z, 0.35, 0.5, 0.2, 0.15);
      g.cyl(q, 0, -0.1, 0, 0.17, 0.16, 0.42, 9, rinde);
      ast(g, q, [[0, 0.36, -0.12, 0.01, 0.02], [0, 0.38, -0.03, 0.05], [0, 0.4, 0.05, 0.045], [0, 0.47, 0.09, 0.032], [0, 0.46, 0.14, 0.004]], 7, kern);
      for (let i = 0; i < 3; i++) {
        const p = auf(z, 0.0 + i * 0.1, 0.5, 0.3 * i, 0.05);
        stab(g, p, [0, 0.015, 0], [0, 0.015, 0.2], 0.01, kern, 4);
        kug(g, p, 0, 0.018, 0.23, 0.03, 0.014, 0.04, kern, 6, 3);
      }
      for (let i = 0; i < 20; i++) g.leaf(auf(z, r.r(0, 0.6), r.r(-0.3, 0.4), 0, 0.02).p(0, 0.02, 0), 0.09, [0, 1, 0], vary(r, kern, 0.15), K.solid);
    }
  }, [0.7, 1.3]),
  eigen('wagner zHolz saege wmuehle', 'radbau', 'Räder', GH, 'boden', [1.7, 1.3], [['Rad im Bock', 'bock'], ['Räder angelehnt', 'reihe'], ['Achse mit Rädern', 'achse']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.55);
    if (a === 'bock') {
      g.cyl(e, 0, -0.1, 0, 0.3, 0.26, 0.55, 11, hex(0x6e5a44));
      const m = { at: (u, v, o) => e.p(u, 0.55 + o, v - 0.55) },
        R = 0.55;
      holz(g, () => {
        // halb fertig: Speichen stecken, der Kranz fehlt zum Teil
        for (let i = 0; i < 10; i++) g.beam(m, Math.cos(i * 0.628) * 0.08, R + Math.sin(i * 0.628) * 0.08, Math.cos(i * 0.628) * (R - 0.03), R + Math.sin(i * 0.628) * (R - 0.03), 0.045, -0.025, 0.025, vary(r, S.wc, 0.12));
        g.arc(m, 0, R, R - 0.09, R, 0.6, 0.6 + 4.2, 10, -0.045, 0.045, () => vary(r, S.wc, 0.1));
        g.arc(m, 0, R, 0.0, 0.11, 0, TAU, 10, -0.12, 0.12, S.tc);
      });
      mann(z, e.sub(0.1, 0, -0.98), { art: 'schurze', schurz: LEDER, c: S.fa, bart: 1, li: [-0.2, 0.82, 0.42], re: [0.22, 1.35, 0.4], schlag: { arm: 're', hub: (t) => -0.15 - 0.45 * Math.abs(Math.sin(t * 2.6)), was: (g, q) => (stab(g, q, [0, -0.02, -0.06], [0, -0.04, 0.22], 0.016, S.wc), klotz(g, q, -0.05, 0.05, -0.12, 0.03, 0.17, 0.27, PAL.wood[1])) } });
      const q = auf(z, 0.72, 0.4, 0.3, 0.1);
      for (let i = 0; i < 5; i++) stab(g, q, [-0.12 + i * 0.05, 0.03 + (i % 2) * 0.05, -0.25], [-0.12 + i * 0.05, 0.03 + (i % 2) * 0.05, 0.25], 0.022, S.wc);
    } else if (a === 'reihe') {
      for (const x of [-0.75, 0.75]) pfahl(z, x, -0.3, 0.95, 0.05);
      brett(g, z.f, -0.85, 0.85, 0.72, 0.82, -0.36, -0.26, S.tc);
      [[-0.5, 0.46, 8], [0.02, 0.56, 10], [0.55, 0.4, 6]].forEach(([x, R, n], i) => {
        const q = kipp(auf(z, x, 0.0, 0, 0.15), 0.24);
        rad(z, { at: (u, v, o) => q.p(u, v, o + i * 0.06) }, R, n, i !== 1);
      });
      g.arc({ at: (u, v, o) => auf(z, 0.35, 0.45, 0, 0.2).p(u, 0.02 + o, v) }, 0, 0, 0.27, 0.3, 0, TAU, 14, 0, 0.04, IRON);
    } else {
      const R = 0.42;
      for (const s of [-1, 1]) rad(z, { at: (u, v, o) => e.p(s * 0.62 + o, v, u) }, R, 8);
      balken(g, e, [-0.72, R, 0], [0.72, R, 0], 0.09, 0.09, S.tc);
      brett(g, e, -0.45, 0.45, R + 0.05, R + 0.13, -0.09, 0.09, S.wc);
      ast(g, e, [[0, R + 0.06, 0, 0.045], [0, R * 0.55, 0.6, 0.04], [0, 0.06, 1.0, 0.035]], 6, S.wc);
      const k = auf(z, 0.1, 0.45, 0, 0.1);
      g.cyl(k.sub(-0.5, 0, -0.05), 0, 0, 0, 0.1, 0.11, 0.16, 9, PAL.wood[1]); // Wagenschmiere
      stab(g, k, [-0.5, 0.05, -0.05], [-0.42, 0.34, 0], 0.012, S.wc);
    }
  }, [0.6, 1.4]),
  eigen('koehler smithy giesser mine raeucherei glashuette', 'kohle', 'Holzkohle', GH, 'boden', [1.4, 1.1], [['Kiepen', 'kiepe'], ['Kleiner Meiler', 'meiler'], ['Haufen mit Schaufel', 'haufen']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45),
      K0 = hex(0x2a2726);
    if (a === 'kiepe') {
      for (const [x, y, s] of [[-0.3, 0, 1], [0.32, 0.12, 0.85]]) {
        const q = auf(z, x, y, r(), 0.18);
        dreh(g, q, [[0.17 * s, 0], [0.27 * s, 0.55 * s], [0.29 * s, 0.58 * s], [0.25 * s, 0.56 * s]], 11, (i, j) => vary(r, j % 2 ? hex(0x9a7340) : hex(0xb08a50), 0.08));
        for (const v of [0.18, 0.38]) g.cyl(q, 0, v * s, 0, (0.18 + v * 0.17) * s, (0.185 + v * 0.17) * s, 0.04, 11, hex(0x7a5a34), 0, false);
        haufen(g, q.sub(0, 0.5 * s, 0), 0.24 * s, 0.17, K0, r, 14, 0.1);
        for (const k of [-1, 1]) ast(g, q, [[k * 0.1, 0.52 * s, 0.25 * s, 0.016], [k * 0.11, 0.35 * s, 0.33 * s, 0.018], [k * 0.09, 0.1 * s, 0.22 * s, 0.016]], 4, LEDER);
      }
      kind(z, auf(z, 0, 0.55, 0.5, 0.1), 0.62, { c: hex(0x5a5048), hut: 'kappe', haut: hex(0x8a6a58), re: [0.24, 1.0, 0.25], li: [-0.3, 1.3, 0.2] });
    } else if (a === 'meiler') {
      dreh(g, e, [[0.55, -0.06], [0.52, 0.18], [0.4, 0.45], [0.2, 0.62], [0.08, 0.66], [0.07, 0.6]], 14, (i) => vary(r, i < 1 ? hex(0x6a5a40) : hex(0x4a4234), 0.14));
      for (let i = 0; i < 11; i++) stab(g, e, [Math.sin(i * 0.57) * 0.58, -0.03, Math.cos(i * 0.57) * 0.58], [Math.sin(i * 0.57) * 0.36, 0.42, Math.cos(i * 0.57) * 0.36], 0.035, r.p([hex(0x6e5a44), hex(0x5d4630)]), 5);
      for (let i = 0; i < 22; i++) g.leaf(e.p(Math.sin(i * 2.4) * 0.42 * (1 - i / 40), 0.3 + i * 0.015, Math.cos(i * 2.4) * 0.42 * (1 - i / 40)), 0.17, [0, 1, 0], vary(r, hex(0x6a7a3a), 0.25));
      for (let i = 0; i < 3; i++) kug(g, e, Math.sin(i * 2) * 0.51, 0.12, Math.cos(i * 2) * 0.51, 0.045, 0.045, 0.045, GLUT[1], 6, 4, K.fire);
      g.out.smoke.push(e.p(0, 0.6, 0));
      lampe(g, e.p(0, 0.3, 0.6), 2);
    } else {
      haufen(g, e, 0.52, 0.5, K0, r, 44, 0.14);
      const q = kipp(e.sub(0.12, 0.25, 0.1, -0.5), 0.3);
      stab(g, q, [0, 0, 0], [0, 0.95, 0], 0.02, S.wc);
      klotz(g, q, -0.07, 0.07, 0.93, 0.97, -0.02, 0.02, S.wc);
      klotz(g, q, -0.12, 0.12, -0.22, 0.05, -0.012, 0.012, IRON);
      katze(g, auf(z, 0.55, 0.35, -0.6, 0.1), r, 'sitz', 1);
    }
  }, [0.6, 1.6]),
  eigen('mine bruch muenze', 'bergzeug', 'Bergmannszeug', GH, 'boden', [1.5, 1.2], [['Volle Lore', 'lore'], ['Hacken und Lampen', 'hacke'], ['Bergmann ruht', 'ruht']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5),
      kristall = (q, s, c) => ast(g, q, [[0, 0, 0, 0.05 * s], [0.01, 0.13 * s, 0, 0.055 * s], [0.02, 0.22 * s, 0, 0.004]], 5, (i, j) => mal(c, 0.8 + (j % 2) * 0.35)),
      erz = [hex(0x5ab0c8), hex(0xa070d0), GOLD, hex(0x6ac08a)],
      grub = (q, an = 1) => {
        klotz(g, q, -0.045, 0.045, 0, 0.02, -0.045, 0.045, IRON);
        klotz(g, q, -0.035, 0.035, 0.02, 0.13, -0.035, 0.035, LICHT, K.glow);
        g.cyl(q, 0, 0.13, 0, 0.06, 0.01, 0.05, 6, IRON);
        g.arc({ at: (u, v, o) => q.p(u, 0.2 + v, o) }, 0, 0, 0.035, 0.045, 0, TAU, 7, -0.005, 0.005, IRON);
        if (an) lampe(g, q.p(0, 0.2, 0), 2.2);
      };
    if (a === 'lore') {
      for (const s of [-1, 1]) klotz(g, e, -0.85, 0.85, 0.0, 0.05, s * 0.27 - 0.025, s * 0.27 + 0.025, IRON);
      for (let i = 0; i < 5; i++) brett(g, e, -0.75 + i * 0.37 - 0.06, -0.75 + i * 0.37 + 0.06, -0.1, 0.02, -0.4, 0.4, S.tc);
      const m = boxMap(e);
      for (const x of [-0.3, 0.3]) for (const s of [-1, 1]) g.arc({ at: (u, v, o) => e.p(x + u, 0.17 + v, s * 0.3 + o) }, 0, 0, 0.02, 0.12, 0, TAU, 10, -0.025, 0.025, IRON);
      holz(g, () => {
        for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
          const k = i * 0.035;
          g.hx(m, -0.5 - k, 0.5 + k, 0.24 + i * 0.15, 0.38 + i * 0.15, s * (0.27 + k) - 0.02, s * (0.27 + k) + 0.02, vary(r, S.wc, 0.12));
          g.hx(m, s * (0.48 + k) - 0.02, s * (0.48 + k) + 0.02, 0.24 + i * 0.15, 0.38 + i * 0.15, -0.26 - k, 0.26 + k, vary(r, S.wc, 0.12));
        }
      });
      for (const x of [-0.36, 0.36]) klotz(g, e, x - 0.025, x + 0.025, 0.2, 0.7, -0.37, 0.37, IRON);
      haufen(g, e.sub(0, 0.55, 0), 0.4, 0.28, hex(0x7a7468), r, 20, 0.16);
      for (let i = 0; i < 6; i++) kristall(e.sub(r.r(-0.3, 0.3), 0.68, r.r(-0.15, 0.15), r() * 6), r.r(0.8, 1.3), erz[i % 4]);
      grub(e.sub(0.62, 0.05, 0.42));
    } else if (a === 'hacke') {
      for (const x of [-0.6, 0.6]) pfahl(z, x, 0, 1.0, 0.05);
      brett(g, z.f, -0.7, 0.7, 0.86, 0.95, -0.06, 0.06, S.tc);
      for (const x of [-0.38, 0.0, 0.38]) {
        const q = kipp(z.f.sub(x, z.h(x, 0.26), 0.26), 0.24);
        stab(g, q, [0, 0, 0], [0, 1.08, 0], 0.022, S.wc);
        g.arc(boxMap(q), 0, 0.62, 0.42, 0.47, 0.95, 2.19, 7, -0.02, 0.02, IRON);
      }
      grub(z.f.sub(-0.55, 0.95, 0));
      grub(z.f.sub(0.55, 0.95, 0));
      const q = auf(z, 0.1, 0.55, 0, 0.12);
      Z.korb(g, q, 0, 0, 0, 0.2, 0.16, r);
      for (let i = 0; i < 5; i++) kristall(q.sub(Math.sin(i * 1.3) * 0.1, 0.14, Math.cos(i * 1.3) * 0.1, i), 1.1, erz[i % 4]);
    } else {
      steinig(g, () => {
        g.sphere(e.p(-0.1, 0.18, -0.15), 0.38, 0.29, 0.3, stoneC(r, S.sc, 0.4), 0, 8, 5);
        g.sphere(e.p(0.5, 0.1, 0.05), 0.24, 0.17, 0.2, stoneC(r, S.sc, 0.4), 0, 7, 4);
      });
      mann(z, e.sub(-0.1, 0.0, -0.1), { pose: 'sitz', c: hex(0x4a5560), hut: 'kapuze', bart: 1, re: [0.24, 1.36, 0.28], li: [-0.24, 1.0, 0.3] });
      laib(g, e, 0.14, 1.02, 0.24, 0.4, r, 0.55);
      const q = kipp(e.sub(0.45, 0, 0.35, 0.4), 0.35);
      stab(g, q, [0, 0, 0], [0, 0.85, 0], 0.02, S.wc);
      g.arc(boxMap(q), 0, 0.42, 0.38, 0.425, 0.95, 2.19, 7, -0.018, 0.018, IRON);
      grub(e.sub(0.5, 0.26, 0.02));
      // Kanarienvogel im Bauer
      const v = auf(z, -0.6, 0.25, 0, 0.12);
      g.cyl(v, 0, 0, 0, 0.13, 0.13, 0.025, 10, S.wc);
      for (let i = 0; i < 9; i++) ast(g, v, [[Math.sin(i * 0.7) * 0.12, 0.02, Math.cos(i * 0.7) * 0.12, 0.005], [Math.sin(i * 0.7) * 0.12, 0.2, Math.cos(i * 0.7) * 0.12, 0.005], [0, 0.32, 0, 0.005]], 3, GOLD, { zu: 0 });
      ast(g, v, [[0, 0.09, -0.07, 0.01], [0, 0.11, 0, 0.032], [0, 0.16, 0.03, 0.022], [0, 0.155, 0.065, 0.003]], 6, hex(0xf2d23a));
    }
  }, [0.6, 1.5]),
  eigen('bruch church ruin aqua zDenkmal terr', 'steinmetz', 'Steinmetz', GH, 'boden', [1.6, 1.7], [['Gesicht', 'kopf'], ['Säule', 'saeule'], ['Wasserspeier', 'speier']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45),
      c = S.lt;
    let q = e.sub(0.12, 0, 0.3);
    holz(g, () => g.cyl(q, 0, -0.15, 0, 0.33, 0.29, 0.52, 10, hex(0x6e5a44)));
    steinig(g, () => {
      const k = () => vary(r, c, 0.05);
      if (a === 'kopf') {
        g.box(q, 0, 0.37, 0, 0.5, 0.3, 0.42, k());
        // das Gesicht schaut schon heraus, nach vorn
        q = q.sub(0, 0, 0, Math.PI);
        ast(g, q, [[0, 0.62, 0, 0.19, 0.17], [0, 0.78, 0, 0.19, 0.18], [0, 0.96, 0.02, 0.2, 0.19], [0, 1.1, 0.02, 0.13]], 10, k);
        ast(g, q, [[0, 0.94, -0.18, 0.03], [0, 0.84, -0.225, 0.04], [0, 0.82, -0.19, 0.03]], 5, k());
        for (const s of [-1, 1]) g.sphere(q.p(s * 0.075, 0.92, -0.165), 0.035, 0.022, 0.025, mal(c, 0.7), 0, 6, 4);
        g.box(q, 0, 0.73, -0.18, 0.12, 0.022, 0.03, mal(c, 0.7));
        for (let i = 0; i < 7; i++) g.sphere(q.p(-0.19 + i * 0.063, 1.04 + Math.sin(i * 0.52) * 0.1, -0.06), 0.065, 0.06, 0.09, k(), 0, 5, 4);
      } else if (a === 'saeule') {
        g.box(q, 0, 0.37, 0, 0.5, 0.1, 0.5, k());
        g.cyl(q, 0, 0.47, 0, 0.21, 0.17, 0.06, 12, k());
        dreh(g, q, [[0.17, 0.53], [0.155, 1.05], [0.2, 1.15], [0.27, 1.28]], 16, (i, j) => (j % 2 ? k() : mal(c, 0.82)), { falt: 0.05, nf: 8 });
        for (let i = 0; i < 6; i++) ast(g, q.sub(0, 0, 0, i * 1.047), [[0, 1.05, 0.15, 0.06, 0.02], [0, 1.2, 0.22, 0.06, 0.02], [0, 1.24, 0.3, 0.015]], 4, k());
        g.box(q, 0, 1.28, 0, 0.5, 0.08, 0.5, k());
      } else {
        g.box(q, 0, 0.37, 0, 0.46, 0.26, 0.5, k());
        const f = q.sub(0, 0, 0, -1.2);
        ast(g, f, [[0, 0.7, -0.25, 0.1, 0.12], [0, 0.8, -0.05, 0.14, 0.16], [0, 0.92, 0.15, 0.1, 0.12], [0, 1.03, 0.28, 0.08], [0, 1.04, 0.36, 0.095, 0.085], [0, 1.0, 0.5, 0.06, 0.05]], 8, k);
        for (const s of [-1, 1]) {
          ast(g, f, [[s * 0.05, 1.1, 0.33, 0.028], [s * 0.1, 1.24, 0.27, 0.005]], 4, k());
          g.hex8([f.p(s * 0.1, 0.85, 0), f.p(s * 0.1, 0.8, -0.2), f.p(s * 0.42, 1.0, -0.32), f.p(s * 0.36, 1.2, -0.12), f.p(s * 0.12, 0.87, 0.02), f.p(s * 0.12, 0.82, -0.2), f.p(s * 0.44, 1.02, -0.32), f.p(s * 0.38, 1.22, -0.12)], k());
          ast(g, f, [[s * 0.1, 0.75, 0.08, 0.05], [s * 0.13, 0.65, 0.2, 0.045]], 5, k());
        }
      }
    });
    mann(z, e.sub(-0.02, 0, -0.45), { art: 'schurze', schurz: hex(0xc8bca4), c: S.fa, hut: r.p(['kappe', 'haar']), bart: r.is(0.5), li: [-0.06, 1.0, 0.42], re: [0.26, 1.16, 0.36], schlag: { arm: 're', hub: (t) => 0.02 - 0.38 * Math.abs(Math.sin(t * 3)) * (Math.sin(t * 0.5) > -0.5 ? 1 : 0.1), was: (g, q) => (stab(g, q, [0.02, 0, -0.03], [-0.1, 0.02, 0.1], 0.015, S.wc), klotz(g, q.sub(-0.12, 0.02, 0.12, 0.8), -0.05, 0.05, -0.05, 0.05, -0.05, 0.05, IRON)) } });
    stab(g, e, [-0.07, 1.02, -0.05], [0.0, 0.94, 0.12], 0.012, IRON);
    steinig(g, () => {
      for (let i = 0; i < 12; i++) g.box(auf(z, r.r(-0.6, 0.65), r.r(-0.1, 0.65), r() * 6, 0.03), 0, -0.02, 0, r.r(0.05, 0.13), r.r(0.04, 0.09), r.r(0.05, 0.1), vary(r, c, 0.12));
    });
  }, [0.7, 1.5]),
  eigen('muenze zoll rathaus fleet speicher', 'geld', 'Geldtisch', GH, 'boden', [1.3, 1.2], [['Münztürme', 'turm'], ['Prägestock', 'stock'], ['Geldsäcke', 'sack']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45),
      SI = hex(0xc4c8c8),
      muenze = (q, x, y, zz, c) => g.cyl(q, x, y, zz, 0.03, 0.03, 0.012, 7, c),
      stoss = (q, x, zz, n, c) => {
        g.cyl(q, x, 0, zz, 0.034, 0.034, n * 0.014, 8, c);
        for (let i = 1; i < n; i += 3) g.cyl(q, x, i * 0.014, zz, 0.037, 0.037, 0.005, 8, mal(c, 0.75), 0, false);
      };
    if (a === 'turm') {
      tisch(z, e, 1.15, 0.6, 0.72);
      const q = e.sub(0, 0.72, 0);
      klotz(g, q, -0.55, 0.55, 0, 0.012, -0.28, 0.28, hex(0x3f6b3c));
      for (let i = 0; i < 11; i++) stoss(q, -0.4 + (i % 6) * 0.13 + (i > 5 ? 0.06 : 0), i > 5 ? 0.1 : -0.12, 4 + r.i(10), i % 3 ? GOLD : SI);
      for (let i = 0; i < 9; i++) muenze(q, r.r(-0.1, 0.5), 0.012, r.r(0.05, 0.24), i % 2 ? GOLD : SI);
      buch(g, q.sub(-0.35, 0.012, 0.16, 0.1), 0.55);
      kerze(g, q, 0.47, 0.0, -0.18, 0.16);
      lampe(g, q.p(0.47, 0.3, -0.18), 2);
    } else if (a === 'stock') {
      g.cyl(e, 0, -0.1, 0, 0.27, 0.24, 0.7, 11, hex(0x6e5a44));
      g.cyl(e, 0, 0.34, 0, 0.262, 0.257, 0.05, 11, IRON, 0, false);
      klotz(g, e, -0.09, 0.09, 0.6, 0.7, -0.09, 0.09, IRON);
      g.cyl(e, 0, 0.7, 0, 0.04, 0.04, 0.02, 8, GOLD);
      g.cyl(e, 0, 0.72, 0, 0.045, 0.055, 0.22, 8, mal(STAHL, 0.6));
      const q = neige(e.sub(0.32, 0, 0.12), 0.35);
      stab(g, q, [0, 0, 0], [0, 0.62, 0], 0.018, S.wc);
      klotz(g, q, -0.05, 0.05, 0.58, 0.68, -0.09, 0.09, IRON);
      const k = auf(z, -0.45, 0.3, 0.2, 0.15);
      Z.korb(g, k, 0, 0, 0, 0.2, 0.15, r);
      for (let i = 0; i < 26; i++) muenze(k, Math.sin(i * 2.4) * 0.032 * Math.sqrt(i), 0.17 - i * 0.0015, Math.cos(i * 2.4) * 0.032 * Math.sqrt(i), i % 4 ? GOLD : SI);
      for (let i = 0; i < 8; i++) muenze(auf(z, r.r(-0.2, 0.4), r.r(0.35, 0.6), 0, 0.02), 0, 0, 0, GOLD);
    } else {
      const sack = (q, s, voll) => {
        const f = gross(q, s);
        dreh(g, f, voll ? [[0.12, 0], [0.19, 0.06], [0.17, 0.2], [0.14, 0.24], [0.17, 0.26], [0.17, 0.22]] : [[0.12, 0], [0.2, 0.07], [0.19, 0.2], [0.06, 0.32], [0.11, 0.4]], 10, () => vary(r, hex(0x9a7a4c), 0.06), { falt: 0.05 });
        if (voll) for (let i = 0; i < 13; i++) muenze(f, Math.sin(i * 2.4) * 0.034 * Math.sqrt(i), 0.25 - i * 0.002, Math.cos(i * 2.4) * 0.034 * Math.sqrt(i), i % 3 ? GOLD : SI);
        else {
          g.cyl(f, 0, 0.31, 0, 0.07, 0.07, 0.03, 8, ROT);
          g.arc({ at: (u, v, o) => f.p(u, 0.14 + v, 0.185 + o) }, 0, 0, 0.03, 0.055, 0, TAU, 8, -0.01, 0.012, GOLD);
        }
      };
      sack(auf(z, -0.28, 0, 0.3, 0.15), 1.25, 1);
      sack(auf(z, 0.18, -0.12, -0.2, 0.15), 1.4);
      sack(auf(z, 0.42, 0.22, 0.2, 0.15), 1);
      for (let i = 0; i < 9; i++) muenze(auf(z, r.r(-0.5, 0.3), r.r(0.2, 0.5), 0, 0.02), 0, 0, 0, i % 3 ? GOLD : SI);
      maus(g, auf(z, 0.05, 0.34, 2.6, 0.05), r, 1.2, undefined, 1);
    }
  }, [0.6, 1.6]),
  eigen('uhrturm sternwarte rathaus mill', 'uhrwerk', 'Uhrwerk', GH, 'boden', [1.5, 1.6], [['Zahnräder', 'rad'], ['Großes Zifferblatt', 'blatt'], ['Pendeluhr', 'pendel']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45),
      MES = hex(0xc08a3a),
      zahn = (g, m, R, n, c, sp = 4) => {
        g.arc(m, 0, 0, R * 0.74, R * 0.9, 0, TAU, n, -0.025, 0.025, c);
        for (let i = 0; i < n; i++) g.beam(m, Math.cos((i / n) * TAU) * R * 0.88, Math.sin((i / n) * TAU) * R * 0.88, Math.cos((i / n) * TAU) * R * 1.02, Math.sin((i / n) * TAU) * R * 1.02, 0.045, -0.022, 0.022, c);
        for (let i = 0; i < sp; i++) g.beam(m, 0, 0, Math.cos((i / sp) * TAU) * R * 0.78, Math.sin((i / sp) * TAU) * R * 0.78, 0.04, -0.018, 0.018, mal(c, 0.85));
        g.arc(m, 0, 0, 0, 0.055, 0, TAU, 8, -0.05, 0.05, IRON);
      };
    if (a === 'rad') {
      for (const x of [-0.6, 0.6]) for (const s of [-1, 1]) brett(g, e, x - 0.035, x + 0.035, -0.15, 1.3, s * 0.13 - 0.035, s * 0.13 + 0.035, S.tc);
      for (const y of [0.05, 1.28]) for (const s of [-1, 1]) brett(g, e, -0.68, 0.68, y, y + 0.07, s * 0.13 - 0.035, s * 0.13 + 0.035, S.tc);
      for (const [x, y, R, n, v, c, o] of [[-0.18, 0.68, 0.42, 16, 0.4, MES, 0], [0.34, 0.92, 0.2, 8, -0.8, mal(IRON, 2), 0], [0.31, 0.4, 0.17, 7, -0.95, GOLD, 0]]) {
        stab(g, e, [x, y, -0.15], [x, y, 0.15], 0.02, IRON);
        schlaegt(z, e, [x, y, o], (g, q) => zahn(g, boxMap(q), R, n, c), (t) => t * v, 'z');
      }
      stab(g, e, [0.31, 0.4, 0.1], [0.31, 0.12, 0.1], 0.01, SEIL, 3);
      g.cyl(e, 0.31, 0.1, 0.1, 0.05, 0.05, 0.14, 8, IRON);
    } else if (a === 'blatt') {
      const q = kipp(e, 0.18),
        m = { at: (u, v, o) => q.p(u, 0.72 + v, o) };
      g.arc(m, 0, 0, 0, 0.6, 0, TAU, 20, -0.03, 0.02, hex(0xf0e6cc));
      g.arc(m, 0, 0, 0.6, 0.7, 0, TAU, 20, -0.05, 0.05, S.pt);
      g.arc(m, 0, 0, 0.36, 0.38, 0, TAU, 18, 0.02, 0.03, GOLD);
      for (let i = 0; i < 12; i++) g.beam(m, Math.cos(i * 0.5236) * 0.44, Math.sin(i * 0.5236) * 0.44, Math.cos(i * 0.5236) * 0.55, Math.sin(i * 0.5236) * 0.55, i % 3 ? 0.035 : 0.07, 0.02, 0.035, DARK);
      g.beam(m, 0, 0, 0.2, 0.26, 0.05, 0.035, 0.05, IRON);
      g.beam(m, 0, 0, -0.32, 0.34, 0.035, 0.05, 0.065, IRON);
      g.arc(m, 0, 0, 0, 0.05, 0, TAU, 8, 0.02, 0.08, GOLD);
      for (const s of [-1, 1]) balken(g, e, [s * 0.4, -0.2, -0.6], [s * 0.4, 1.0, -0.24], 0.055, 0.055, S.tc);
      zahn(g, { at: (u, v, o) => auf(z, 0.62, 0.45, 0, 0.1).p(u, 0.03 + o, v) }, 0.2, 9, MES);
    } else {
      const m = boxMap(e);
      brett(g, e, -0.26, 0.26, -0.1, 0.14, -0.17, 0.17, S.tc);
      for (const s of [-1, 1]) for (const k of [-1, 1]) brett(g, e, s * 0.22 - 0.03, s * 0.22 + 0.03, 0.1, 1.1, k * 0.13 - 0.03, k * 0.13 + 0.03, S.wc);
      brett(g, e, -0.24, 0.24, 0.12, 1.1, -0.15, -0.12, mal(S.wc, 0.6));
      brett(g, e, -0.3, 0.3, 1.08, 1.5, -0.18, 0.17, S.wc);
      g.hq(m, -0.36, 0.36, -0.08, 0.08, 1.5, 1.66, -0.2, 0.2, S.tc);
      kug(g, e, 0, 1.69, 0, 0.05, 0.05, 0.05, GOLD);
      const q = { at: (u, v, o) => e.p(u, 1.29 + v, 0.17 + o) };
      g.arc(q, 0, 0, 0, 0.17, 0, TAU, 14, 0, 0.015, hex(0xf0e6cc));
      g.arc(q, 0, 0, 0.17, 0.195, 0, TAU, 14, 0, 0.03, GOLD);
      g.beam(q, 0, 0, 0.06, 0.09, 0.02, 0.015, 0.025, DARK);
      g.beam(q, 0, 0, -0.03, 0.14, 0.014, 0.02, 0.03, DARK);
      schlaegt(z, e, [0, 1.08, 0], (g, f) => (stab(g, f, [0, 0, 0], [0, -0.62, 0], 0.012, GOLD, 4), g.arc({ at: (u, v, o) => f.p(u, -0.68 + v, o) }, 0, 0, 0, 0.09, 0, TAU, 11, -0.015, 0.015, GOLD)), (t) => 0.16 * Math.sin(t * 3.1), 'z');
    }
  }, [0.6, 1.5]),
  eigen('mill wmuehle kornhaus market zoll rathaus muenze speicher zStand zunfthaus', 'kornwaage', 'Waage', GH, 'boden', [1.6, 1.6], [['Balkenwaage', 'balken'], ['Auf dem Tisch', 'tisch'], ['Gewichte', 'gewicht']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5),
      gew = (q, s) => {
        const f = gross(q, s);
        g.cyl(f, 0, 0, 0, 0.1, 0.085, 0.16, 9, mal(IRON, 1.4));
        g.arc({ at: (u, v, o) => f.p(u, 0.17 + v, o) }, 0, 0, 0.03, 0.05, -0.2, 3.34, 7, -0.012, 0.012, IRON);
      };
    if (a === 'balken') {
      brett(g, e, -0.32, 0.32, -0.1, 0.07, -0.25, 0.25, S.tc);
      brett(g, e, -0.055, 0.055, 0, 1.55, -0.055, 0.055, S.tc);
      kug(g, e, 0, 1.6, 0, 0.07, 0.07, 0.07, GOLD);
      const w = 0.62;
      schlaegt(z, e, [0, 1.38, 0.09], (g, q) => {
        balken(g, q, [-w, 0, 0], [w, 0, 0], 0.045, 0.07, S.wc);
        kug(g, q, 0, 0, 0.03, 0.045, 0.045, 0.03, GOLD);
      }, (t) => 0.05 * Math.sin(t * 1.1), 'z');
      for (const s of [-1, 1]) {
        const y = 0.42;
        for (let i = 0; i < 4; i++) stab(g, e, [s * w, 1.36, 0.09], [s * w + Math.sin(i * 1.571 + 0.78) * 0.23, y, 0.09 + Math.cos(i * 1.571 + 0.78) * 0.23], 0.008, IRON, 3);
        g.cyl(e, s * w, y - 0.04, 0.09, 0.2, 0.27, 0.05, 11, s > 0 ? S.wc : S.wc);
        if (s < 0) mini.sack(g, gross(e.sub(s * w, y + 0.01, 0.09, 0.4), 0.72), r);
        else for (const [x, k, q] of [[-0.09, 0.05, 1.2], [0.1, -0.02, 1], [0.02, 0.13, 0.7]]) gew(e.sub(s * w + x, y + 0.01, 0.09 + k), q);
      }
    } else if (a === 'tisch') {
      tisch(z, e, 1.1, 0.55, 0.72);
      const q = e.sub(0, 0.72, 0);
      dreh(g, q, [[0.13, 0], [0.12, 0.03], [0.025, 0.06], [0.02, 0.42], [0, 0.44]], 9, GOLD);
      stab(g, q, [-0.28, 0.4, 0], [0.28, 0.37, 0], 0.014, GOLD);
      for (const [s, y] of [[-1, 0.4], [1, 0.37]]) {
        for (let i = 0; i < 3; i++) stab(g, q, [s * 0.28, y, 0], [s * 0.28 + Math.sin(i * 2.1) * 0.09, y - 0.25, Math.cos(i * 2.1) * 0.09], 0.004, GOLD, 3);
        dreh(g, q, [[0.02, y - 0.29], [0.11, y - 0.25], [0.1, y - 0.25], [0.01, y - 0.27]], 10, GOLD, { x: s * 0.28 });
      }
      kug(g, q, -0.28, 0.17, 0, 0.07, 0.045, 0.07, r.p([hex(0xe0a82e), hex(0xc8502a), hex(0xd8c49a)]), 8, 4);
      gew(q.sub(0.28, 0.1, 0), 0.5);
      for (let i = 0; i < 4; i++) gew(q.sub(0.12 + i * 0.1, 0, 0.18), 0.65 - i * 0.12);
      mini.sack(g, gross(auf(z, -0.62, 0.3, 0.4, 0.12), 0.8), r);
      buch(g, q.sub(-0.3, 0, 0.17, 0.2), 0.45);
    } else {
      for (const [x, y, s] of [[-0.42, 0, 2.4], [-0.02, 0.05, 1.8], [0.27, 0.1, 1.35], [0.48, 0.14, 1], [0.63, 0.18, 0.72]]) gew(auf(z, x, y, 0.3, 0.12), s);
      const q = auf(z, 0.1, -0.35, 0.05, 0.3);
      mini.crate(g, q, z.R(3));
    }
  }, [0.6, 1.5]),
  eigen('mill wmuehle kornhaus baecker', 'muehlstein', 'Mühlstein', GH, 'boden', [1.5, 1.2], [['Angelehnt', 'lehnt'], ['Als Tisch', 'tisch'], ['Mit Blumen', 'blume']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45),
      c = mixc(S.lt, hex(0xb8b0a0), 0.5),
      stein = (m, R, t = 0.09) => {
        steinig(g, () => g.arc(m, 0, 0, R * 0.17, R, 0, TAU, 16, -t, t, () => vary(r, c, 0.05)));
        for (let i = 0; i < 12; i++) for (const s of [0, 1]) g.beam(m, Math.cos(i * 0.5236 + s * 0.2) * R * (0.3 + s * 0.25), Math.sin(i * 0.5236 + s * 0.2) * R * (0.3 + s * 0.25), Math.cos(i * 0.5236 + 0.18) * R * 0.95, Math.sin(i * 0.5236 + 0.18) * R * 0.95, 0.022, t, t + 0.006, mal(c, 0.62));
      };
    if (a === 'lehnt') {
      const q = kipp(e.sub(0, -0.03, 0.05), 0.3);
      stein({ at: (u, v, o) => q.p(u, 0.6 + v, o) }, 0.62);
      for (const x of [-0.25, 0.25]) balken(g, e, [x, -0.2, -0.62], [x, 0.85, -0.3], 0.07, 0.07, S.tc);
      balken(g, e, [-0.42, 0.72, -0.35], [0.42, 0.72, -0.35], 0.07, 0.07, S.tc);
      mini.sack(g, gross(auf(z, 0.65, 0.1, 0.4, 0.15), 0.85), r);
      for (let i = 0; i < 10; i++) g.leaf(auf(z, r.r(-0.5, 0.4), r.r(0.1, 0.35), 0, 0.03).p(0, 0.06, 0), 0.18, [0, 1, 0], vary(r, LEAF, 0.25));
    } else if (a === 'tisch') {
      steinig(g, () => g.cyl(e, 0, -0.15, 0, 0.24, 0.2, 0.74, 9, vary(r, S.sc, 0.08)));
      stein({ at: (u, v, o) => e.p(u, 0.67 + o, v) }, 0.6, 0.08);
      for (const b of [0.7, 2.8, 4.9]) {
        const q = auf(z, Math.sin(b) * 0.85, Math.cos(b) * 0.85, b, 0.12);
        steinig(g, () => g.cyl(q, 0, -0.1, 0, 0.17, 0.19, 0.55, 9, vary(r, S.sc, 0.1)));
      }
      becher(g, e, 0.25, 0.755, 0.15, r);
      laib(g, e, -0.2, 0.755, 0.1, 0.4, r, 0.9);
      dreh(g, e, [[0.05, 0.755], [0.085, 0.83], [0.05, 0.93], [0.06, 0.96]], 8, hex(0xa8593a), { x: 0.02, z: -0.22 });
    } else {
      stein({ at: (u, v, o) => e.p(u, 0.12 + o, v) }, 0.6, 0.12);
      Z.busch(g, e.p(0, 0.34, 0), 0.24, r, { n: 34, b: 14, cs: [S.bl, S.bl2, r.p(FLOWERS)], s: 0.17 });
      for (let i = 0; i < 26; i++) g.leaf(auf(z, Math.sin(i * 0.242) * 0.66, Math.cos(i * 0.242) * 0.66, 0, 0.03).p(0, 0.07, 0), 0.2, [0, 1, 0], vary(r, LEAF, 0.25));
      katze(g, e.sub(0.38, 0.245, 0.15, 0.9), r, 'schlaf');
    }
  }, [0.6, 1.5]),
  eigen('inn brauer kelter zunfthaus', 'kruege', 'Krüge', GH, 'boden', [1.3, 1.6], [['Krugturm', 'turm'], ['Trockengestell', 'gestell'], ['Riesenhumpen', 'riese']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.4);
    if (a === 'turm') {
      mini.barrel(g, e, r);
      g.mk = M.wood;
      g.cyl(e, 0, 0.84, 0, 0.4, 0.4, 0.04, 13, vary(r, S.wc, 0.1));
      g.mk = 0;
      let y = 0.88;
      for (const [n, R] of [[5, 0.2], [3, 0.11], [1, 0]]) {
        for (let i = 0; i < n; i++) {
          const q = e.sub(Math.sin((i / n) * TAU + y) * R, y, Math.cos((i / n) * TAU + y) * R, (i / n) * TAU + y - Math.PI / 2);
          becher(g, gross(q, 1.35), 0, 0, 0, r, r.p([hex(0xb79a62), hex(0xa8b0b4), hex(0x9a7a4a)]), n === 1);
        }
        y += 0.18;
      }
      mini.barrel(g, gross(auf(z, 0.55, 0.32, 1, 0.12), 0.6), r);
    } else if (a === 'gestell') {
      for (const x of [-0.5, 0.5]) for (const s of [-1, 1]) balken(g, e, [x, -0.2, s * 0.26], [x, 1.35, s * 0.05], 0.05, 0.05, S.tc);
      for (const [y, d] of [[0.55, 0.17], [1.1, 0.1]]) for (const s of [-1, 1]) {
        stab(g, e, [-0.56, y, s * d], [0.56, y, s * d], 0.018, S.wc);
        for (let i = 0; i < 4; i++) {
          // kopfüber am Zapfen
          const q = kipp(e.sub(-0.39 + i * 0.26, y + 0.1, s * (d + 0.08), s > 0 ? 0 : Math.PI), -2.5);
          becher(g, gross(q, 1.15), 0, 0, 0, r, r.p([hex(0xb79a62), hex(0xa8b0b4), hex(0xc8b48a)]));
        }
      }
    } else {
      const c = r.p([hex(0xb79a62), hex(0xa07a42)]);
      g.mk = M.wood;
      for (let i = 0; i < 12; i++) {
        const b = (i / 12) * TAU,
          p = (t, R, y) => e.p(Math.sin(t) * R, y, Math.cos(t) * R);
        g.hex8([p(b + 0.02, 0.3, -0.05), p(b + 0.5, 0.3, -0.05), p(b + 0.5, 0.27, 0.95), p(b + 0.02, 0.27, 0.95), p(b + 0.02, 0.4, -0.05), p(b + 0.5, 0.4, -0.05), p(b + 0.5, 0.35, 0.95), p(b + 0.02, 0.35, 0.95)], vary(r, c, 0.12));
      }
      g.mk = 0;
      for (const y of [0.12, 0.74]) g.cyl(e, 0, y, 0, 0.408 - y * 0.05, 0.405 - y * 0.05, 0.07, 13, IRON, 0, false);
      g.arc({ at: (u, v, o) => e.p(0.36 + u, 0.46 + v, o) }, 0, 0, 0.2, 0.28, -1.5, 1.5, 9, -0.05, 0.05, c);
      for (let i = 0; i < 12; i++) kug(g, e, Math.sin(i * 2.4) * 0.085 * Math.sqrt(i), 0.98 + 0.05 * Math.cos(i), Math.cos(i * 2.4) * 0.085 * Math.sqrt(i), 0.12, 0.1, 0.12, hex(0xf6f0e0), 6, 3);
      ast(g, e, [[-0.2, 0.95, 0.27, 0.06], [-0.22, 0.78, 0.31, 0.05], [-0.22, 0.6, 0.33, 0.05], [-0.22, 0.5, 0.33, 0.02]], 6, hex(0xf6f0e0));
      kind(z, auf(z, -0.62, 0.35, 1.1, 0.12), 0.58, { c: S.fa, hut: 'haar', re: [0.22, 1.5, 0.3], li: [-0.22, 1.5, 0.3], blick: 0.2 });
    }
  }, [0.6, 1.6]),
  eigen('inn brauer kelter zunfthaus gauklerlager badehaus', 'stammtisch', 'Stammtisch', GH, 'boden', [2.2, 1.6], [['Kartenspiel', 'karte'], ['Würfel', 'wuerfel'], ['Armdrücken', 'arm']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.6),
      y = 0.72;
    g.mk = M.wood;
    g.cyl(e, 0, y - 0.05, 0, 0.44, 0.44, 0.05, 12, vary(r, S.wc, 0.1));
    g.mk = 0;
    g.cyl(e, 0, -0.1, 0, 0.13, 0.08, y + 0.06, 8, S.tc);
    for (let i = 0; i < 3; i++) balken(g, e, [0, 0.12, 0], [Math.sin(i * 2.1) * 0.32, -0.05, Math.cos(i * 2.1) * 0.32], 0.06, 0.06, S.tc);
    const blatt = (q, c) => (klotz(g, q, -0.035, 0.035, 0, 0.1, -0.002, 0.002, WEISS), klotz(g, q, -0.012, 0.012, 0.03, 0.065, 0.002, 0.004, c));
    [[-1, S.fa], [1, S.fb]].forEach(([s, c], i) => {
      const q = auf(z, s * 0.78, 0, (-s * Math.PI) / 2, 0.15);
      hocker(z, q, 0.45);
      const arm = a === 'arm';
      mann(z, q.sub(0, 0, -0.04), {
        pose: 'sitz',
        c,
        hut: i ? 'feder' : 'kappe',
        bart: i === 0,
        beug: arm ? 0.12 : 0,
        re: arm ? [0.06, 1.36, 0.7] : [0.14, 1.26, 0.38],
        li: a === 'karte' ? [-0.12, 1.28, 0.38] : [-0.28, 1.14, 0.42],
        nick: arm ? 0 : 0.2,
      });
      if (a === 'karte') for (const k of [-0.2, 0.2]) blatt(neige(q.sub(0.02, 0.92, 0.38), k), k > 0 ? ROT : DARK);
      becher(g, e, s * 0.2, y, 0.24, r, hex(0xb79a62), 1);
    });
    if (a === 'karte') for (let i = 0; i < 3; i++) blatt(kipp(e.sub(r.r(-0.14, 0.14), y + 0.004 + i * 0.003, r.r(-0.16, 0.1), r() * 6), 1.57), i % 2 ? ROT : DARK);
    else if (a === 'wuerfel') {
      for (let i = 0; i < 3; i++) {
        const q = e.sub(-0.08 + i * 0.09, y, -0.08 + (i % 2) * 0.08, i * 1.3);
        klotz(g, q, -0.024, 0.024, 0, 0.048, -0.024, 0.024, WEISS);
        kug(g, q, 0, 0.048, 0, 0.007, 0.003, 0.007, DARK, 5, 2);
      }
      dreh(g, kipp(e.sub(0.05, y + 0.05, -0.24, 1), 1.4), [[0.05, 0], [0.05, 0.12], [0.044, 0.1]], 8, LEDER);
      for (let i = 0; i < 4; i++) g.cyl(e, r.r(-0.05, 0.12), y, 0.13 + r() * 0.05, 0.022, 0.022, 0.01, 6, GOLD);
    } else {
      for (let i = 0; i < 4; i++) g.cyl(e, r.r(-0.08, 0.08), y + (i % 2) * 0.01, 0.27 + r() * 0.05, 0.022, 0.022, 0.01, 7, GOLD);
    }
  }, [0.7, 1.3]),
  eigen('inn heuschober kelter barn', 'schlaefer', 'Mittagsschlaf', GH, 'boden', [2.0, 1.0], [['Am Fass', 'fass'], ['Im Heu', 'heu'], ['In der Schubkarre', 'karre']], (z) => {
    const { g, r, S, a } = z,
      o = { c: S.fa, schlaf: 1, hut: 'haar', hose: hex(0x5a4632) },
      liegt = (e, hoch = 0.12, o2 = {}) => {
        const q = kipp(e.sub(0, hoch, 0.75), 1.42);
        mann(z, q, { ...o, re: [0.12, 1.12, 0.2], li: [-0.14, 1.2, 0.18], ...o2 });
        return q;
      };
    if (a === 'fass') {
      const e = auf(z, 0, 0, 0, 0.5);
      mini.barrel(g, gross(e.sub(-0.1, 0, -0.38), 1.05), r);
      // sitzt am Boden, Beine lang
      const b = kipp(e.sub(-0.1, -0.78, 0.02), 0.22, 0, 0.85, 0).sub(0, -0.85, 0);
      for (const s of [-1, 1]) {
        ast(g, e, [[-0.1 + s * 0.1, 0.13, 0, 0.1], [-0.1 + s * 0.14, 0.12, 0.42, 0.078], [-0.1 + s * 0.17, 0.08, 0.82, 0.055]], 6, o.hose);
        kug(g, e, -0.1 + s * 0.17, 0.11, 0.9, 0.055, 0.11, 0.06, hex(0x3a2a20), 6, 4);
      }
      mann(z, b, { ...o, pose: 'rumpf', bart: 1, re: [0.32, 0.86, 0.2], li: [-0.12, 1.0, 0.24], nick: 0.45 });
      const k = e.sub(0.45, 0.06, 0.35, 0.4);
      becher(g, gross(kipp(k, 1.5), 1.3), 0, 0, 0, r);
      kug(g, e, 0.55, 0.01, 0.55, 0.13, 0.008, 0.1, hex(0xb98a3a), 8, 2);
    } else if (a === 'heu') {
      const e = auf(z, 0, 0, 0, 0.7);
      ast(g, e, [[0, 0.02, -1.0, 0.45, 0.2], [0, 0.16, -0.6, 0.75, 0.34], [0, 0.08, 0.1, 0.66, 0.2], [0, 0.03, 0.75, 0.42, 0.14]], 11, () => vary(r, hex(0xc09a48), 0.1));
      for (let i = 0; i < 90; i++) {
        const b = r() * TAU,
          t = r();
        HO.heu(g, e.p(Math.sin(b) * t * 0.68, 0.5 - t * 0.36, -0.35 + Math.cos(b) * t * 0.9), [Math.sin(b) * 0.4, 1, Math.cos(b) * 0.4], r);
      }
      liegt(e.sub(0, 0, 0.05), 0.33, { hut: 'keiner', re: [0.28, 1.62, -0.06], li: [-0.28, 1.62, -0.06] });
      // Hut im Gesicht
      const h = e.sub(0, 0.46, -0.83);
      g.cyl(h, 0, 0, 0, 0.2, 0.2, 0.02, 10, STROH);
      g.cyl(h, 0, 0.02, 0, 0.11, 0.09, 0.08, 9, STROH);
      const q = kipp(e.sub(0.62, 0, 0.1, 0.3), 0.2);
      stab(g, q, [0, 0, 0], [0, 1.05, 0], 0.018, S.wc);
      for (const x of [-0.07, 0, 0.07]) stab(g, q, [x, 1.05, 0], [x, 1.32, 0], 0.01, IRON, 4);
      stab(g, q, [-0.07, 1.05, 0], [0.07, 1.05, 0], 0.012, IRON, 4);
    } else {
      const e = auf(z, 0, 0, 0, 0.5);
      HO.schubkarre(g, gross(e.sub(0, 0, 0.1), 1.25), r, 0);
      const q = kipp(e.sub(0, 0.5, 0.6), 1.05);
      mann(z, q.sub(0, -0.25, 0), { ...o, hut: 'kappe', bart: 1, re: [0.14, 1.12, 0.2], li: [-0.12, 1.2, 0.2] });
      katze(g, auf(z, 0.6, 0.45, -0.5, 0.12), r, 'schlaf');
    }
  }, [0.7, 1.4]),
  eigen('kelter inn', 'weinzeug', 'Wein', GH, 'boden', [1.5, 1.4], [['Flaschenregal', 'regal'], ['Volle Bütte', 'buette'], ['Trauben stampfen', 'stampf']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45),
      traube = (q, x, y, zz, s, c) => {
        for (let i = 0; i < 5; i++) kug(g, q, x + Math.sin(i * 2.4) * 0.04 * s * (1 - i / 7), y - i * 0.03 * s, zz + Math.cos(i * 2.4) * 0.04 * s * (1 - i / 7), 0.036 * s, 0.036 * s, 0.036 * s, vary(r, c, 0.15), 5, 2);
      },
      rot = hex(0x5a2348),
      gr = hex(0x9ab04a),
      flasche = (q, c) => dreh(g, q, [[0.045, 0], [0.048, 0.02], [0.046, 0.18], [0.018, 0.24], [0.016, 0.31], [0.02, 0.32]], 7, (i) => (i > 3 ? hex(0x8a5a3a) : c));
    if (a === 'regal') {
      const m = boxMap(e);
      holz(g, () => {
        for (const s of [-1, 1]) g.hx(m, s * 0.62 - 0.03, s * 0.62 + 0.03, -0.1, 1.1, -0.2, 0.16, S.tc);
        for (let i = 0; i < 4; i++) g.hx(m, -0.62, 0.62, 0.08 + i * 0.32, 0.11 + i * 0.32, -0.2, 0.16, vary(r, S.wc, 0.1));
        for (let i = 0; i < 3; i++) for (let j = 1; j < 5; j++) g.hx(m, -0.62 + j * 0.248 - 0.01, -0.62 + j * 0.248 + 0.01, 0.1 + i * 0.32, 0.4 + i * 0.32, -0.2, 0.12, S.wc);
      });
      const c = [hex(0x2f5a3a), hex(0x5a2a2a), hex(0x6a5a2a), hex(0x2a3a4a)];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) if (r.is(0.85)) flasche(kipp(e.sub(-0.496 + j * 0.248, 0.165 + i * 0.32, -0.12), -1.5), c[(i + j) % 4]);
      for (const x of [-0.35, -0.2, 0.3]) flasche(e.sub(x, 1.07, 0), r.p(c));
      dreh(g, e, [[0.045, 1.07], [0.012, 1.09], [0.012, 1.16], [0.05, 1.21], [0.045, 1.28]], 8, hex(0xc8dcd8), { x: 0.05, z: 0.04 });
    } else {
      const R = a === 'stampf' ? 0.5 : 0.42;
      holz(g, () => {
        for (let i = 0; i < 14; i++) {
          const b = (i / 14) * TAU,
            p = (t, q, y) => e.p(Math.sin(t) * q, y, Math.cos(t) * q);
          g.hex8([p(b, R - 0.05, -0.05), p(b + 0.43, R - 0.05, -0.05), p(b + 0.43, R + 0.01, 0.5), p(b, R + 0.01, 0.5), p(b, R, -0.05), p(b + 0.43, R, -0.05), p(b + 0.43, R + 0.06, 0.5), p(b, R + 0.06, 0.5)], vary(r, S.wc, 0.12));
        }
      });
      for (const y of [0.08, 0.36]) g.cyl(e, 0, y, 0, R + 0.012 + y * 0.11, R + 0.016 + y * 0.11, 0.05, 14, IRON, 0, false);
      g.cyl(e, 0, 0.36, 0, R - 0.02, R - 0.02, 0.03, 12, rot);
      for (let i = 0; i < 20; i++) kug(g, e, Math.sin(i * 2.4) * 0.095 * Math.sqrt(i), 0.4 + (a === 'stampf' ? 0 : 0.08), Math.cos(i * 2.4) * 0.085 * Math.sqrt(i), 0.07, 0.06, 0.07, vary(r, i % 5 ? rot : gr, 0.15), 5, 2);
      if (a === 'stampf') {
        const hub = (t) => 0.02 + 0.05 * Math.sin(t * 3);
        mann(z, e.sub(0, 0.34, 0), { art: 'kleid', hut: 'haube', c: S.fb, re: [0.34, 1.16, 0.18], li: [-0.34, 1.16, 0.18], schlag: { arm: 're', hub } });
      } else {
        for (let i = 0; i < 5; i++) traube(e, Math.sin(i * 1.26) * R * 0.9, 0.53, Math.cos(i * 1.26) * R * 0.9, 1.3, i % 3 ? rot : gr);
        for (let i = 0; i < 9; i++) g.leaf(e.p(r.r(-0.35, 0.35), 0.56, r.r(-0.35, 0.35)), 0.2, [0, 1, 0], vary(r, hex(0x6a8a3a), 0.2));
      }
      const k = auf(z, 0.68, 0.32, 0, 0.12);
      Z.korb(g, k, 0, 0, 0, 0.2, 0.17, r);
      for (let i = 0; i < 3; i++) traube(k, Math.sin(i * 2.1) * 0.09, 0.27, Math.cos(i * 2.1) * 0.09, 1.7, i % 2 ? rot : gr);
    }
  }, [0.6, 1.5]),
  eigen('brauer darre inn', 'hopfen', 'Hopfen', GH, 'wand', [2.0, 1.4, -0.7], [['Girlande', 'girlande'], ['Kranz', 'kranz'], ['Malzschaufeln', 'schaufel']], (z) => {
    const { g, m, r, S, a } = z,
      HOPF = hex(0x9ab45a),
      dolde = (u, v, o, s = 1) => {
        for (let i = 0; i < 2; i++) g.sphere(m.at(u, v - i * 0.04 * s, o), (0.034 - i * 0.01) * s, 0.034 * s, (0.034 - i * 0.01) * s, vary(r, HOPF, 0.12), 0, 5, 2);
      };
    if (a === 'girlande') {
      const L0 = 1.0,
        at = (t) => [lerp(-L0, L0, t), 0.42 - Math.sin(((t * 2) % 1) * Math.PI) * 0.34];
      for (let i = 0; i < 16; i++) g.tube(m.at(...at(i / 16), 0.1), m.at(...at(i === 15 ? 0.9999 : (i + 1) / 16 - (i === 7 ? 0.0001 : 0)), 0.1), 0.02, hex(0x6a7a3a), 4);
      for (let i = 0; i <= 32; i++) {
        const [u, v] = at(Math.min(0.999, i / 32));
        laub(g, m, u, v, 0.05, 2, hex(0x5f8a3a), r, { b: 0.05, o: 0.09, gr: [0.12, 0.2] });
        if (i % 2) dolde(u + r.r(-0.03, 0.03), v - 0.08 - r() * 0.08, 0.15 + r() * 0.04, 1.4);
      }
      for (const u of [-L0, 0, L0]) {
        g.tube(m.at(u, 0.46, -0.1), m.at(u, 0.46, 0.14), 0.025, IRON, 5);
        g.arc(m, u - 0.05, 0.42, 0.02, 0.06, 0, TAU, 7, 0.14, 0.17, S.fa);
        g.arc(m, u + 0.05, 0.42, 0.02, 0.06, 0, TAU, 7, 0.14, 0.17, S.fa);
      }
    } else if (a === 'kranz') {
      g.arc(m, 0, 0, 0.36, 0.42, 0, TAU, 14, -0.1, 0.1, hex(0x6a7a3a));
      for (let i = 0; i < 30; i++) {
        const t = (i / 30) * TAU,
          R = 0.39 + r.r(-0.05, 0.05);
        laub(g, m, Math.cos(t) * R, Math.sin(t) * R, 0.03, 1, hex(0x5f8a3a), r, { b: 0.03, o: 0.12, gr: [0.13, 0.2] });
        if (i % 2) dolde(Math.cos(t) * R, Math.sin(t) * R - 0.02, 0.18, 1.35);
      }
      // ein Krug mit Schaum in der Mitte
      g.beam(m, 0, 0.4, 0, 0.12, 0.02, 0.07, 0.085, SEIL);
      for (let i = 0; i < 4; i++) g.hx(m, -0.11 + i * 0.055, -0.058 + i * 0.055, -0.17, 0.1, 0.06, 0.1 - Math.abs(i - 1.5) * 0.012, vary(r, hex(0xb79a62), 0.12), 0);
      g.hx(m, -0.115, 0.115, -0.13, -0.1, 0.06, 0.108, IRON);
      g.arc(m, 0.11, -0.03, 0.05, 0.085, -1.5, 1.5, 6, 0.065, 0.09, hex(0x9a7a4a));
      for (let i = 0; i < 4; i++) g.sphere(m.at(-0.08 + i * 0.053, 0.11, 0.08), 0.045, 0.045, 0.035, WEISS, 0, 6, 3);
      g.tube(m.at(0, 0.62, -0.1), m.at(0, 0.62, 0.12), 0.022, IRON, 5);
      g.beam(m, 0, 0.62, 0, 0.4, 0.02, 0.09, 0.105, SEIL);
    } else {
      H(g, m, -0.75, 0.75, 0.42, 0.52, -0.14, 0.08, vary(r, S.tc, 0.1));
      for (const [u, d] of [[-0.45, 0.06], [0.45, -0.06]]) {
        g.beam(m, u + d, -0.22, u, 0.5, 0.045, 0.1, 0.14, S.wc);
        holz(g, () => {
          g.hq(m, u + d - 0.15, u + d + 0.15, u + d - 0.17, u + d + 0.17, -0.62, -0.22, 0.09, 0.125, vary(r, PAL.wood[2], 0.08));
          for (const s of [-1, 1]) g.hx(m, u + d + s * 0.16 - 0.015, u + d + s * 0.16 + 0.015, -0.6, -0.24, 0.1, 0.2, PAL.wood[2]);
        });
      }
      // dazwischen ein Bündel Ähren
      for (let i = 0; i < 13; i++) {
        const u = (i - 6) * 0.045,
          v = -0.42 + Math.abs(i - 6) * 0.02;
        g.tube(m.at(0, 0.3, 0.12), m.at(u, v, 0.13 + (i % 3) * 0.02), 0.006, STROH, 3);
        g.sphere(m.at(u, v - 0.05, 0.14 + (i % 3) * 0.02), 0.018, 0.06, 0.018, vary(r, STROH, 0.15), 0, 5, 3);
      }
      g.hx(m, -0.06, 0.06, 0.14, 0.2, 0.1, 0.17, S.fa);
      g.tube(m.at(0, 0.3, 0.12), m.at(0, 0.46, 0.09), 0.01, SEIL, 3);
    }
  }, [0.6, 1.6]),
  eigen('badehaus zWasch spital gradier', 'badezeug', 'Badezeug', GH, 'boden', [1.5, 1.4], [['Handtücher', 'tuch'], ['Waschtag', 'wasch'], ['Kind im Zuber', 'zuber']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45),
      zuber = (q, R, h) => {
        g.mk = M.wood;
        for (let i = 0; i < 12; i++) {
          const b = (i / 12) * TAU,
            p = (t, k, y) => q.p(Math.sin(t) * k, y, Math.cos(t) * k);
          g.hex8([p(b + 0.01, R - 0.05, 0), p(b + 0.51, R - 0.05, 0), p(b + 0.51, R, h), p(b + 0.01, R, h), p(b + 0.01, R, 0), p(b + 0.51, R, 0), p(b + 0.51, R + 0.05, h), p(b + 0.01, R + 0.05, h)], vary(r, S.wc, 0.12));
        }
        g.mk = 0;
        for (const v of [0.2, 0.75]) g.cyl(q, 0, h * v, 0, R + 0.012 + v * 0.05, R + 0.014 + v * 0.05, 0.04, 12, IRON, 0, false);
        g.cyl(q, 0, h - 0.1, 0, R, R, 0.03, 12, hex(0x7ab0b8));
        for (let i = 0; i < 12; i++) kug(g, q, Math.sin(i * 2.4) * R * 0.27 * Math.sqrt(i), h - 0.06, Math.cos(i * 2.4) * R * 0.27 * Math.sqrt(i), 0.05 + (i % 3) * 0.02, 0.04, 0.05, WEISS, 5, 2);
      };
    if (a === 'tuch') {
      for (const x of [-0.55, 0.55]) for (const s of [-1, 1]) balken(g, e, [x, -0.2, s * 0.26], [x, 1.2, 0], 0.045, 0.045, S.tc);
      stab(g, e, [-0.65, 1.2, 0], [0.65, 1.2, 0], 0.024, S.wc, 6);
      for (let i = 0; i < 3; i++) {
        const c = [LEINEN, S.fa, hex(0x8fb8c4)][i],
          x = -0.38 + i * 0.38,
          n = g.n;
        for (const s of [-1, 1]) for (let j = 0; j < 4; j++) for (const k of [0, 1]) {
          const q = (u, v) => e.p(x - 0.15 + u * 0.15, 1.23 - v * 0.15, s * (0.03 + 0.03 * Math.sin((u + i) * 3) * (v / 4) + v * 0.012));
          g.quad(q(k, j), q(k + 1, j), q(k + 1, j + 1), q(k, j + 1), j === 3 ? mal(c, 0.7) : c, K.solid);
        }
        schwing(g, n, e.p(x, 1.23, 0), 0.9, 0.35);
      }
      for (let i = 0; i < 4; i++) klotz(g, e, -0.2 + (i % 2) * 0.02, 0.18, i * 0.075, 0.07 + i * 0.075, 0.28, 0.5, i % 2 ? S.fb : WEISS);
      for (const x of [-0.45, -0.32]) ast(g, e, [[x, 0.03, 0.25, 0.04, 0.025], [x, 0.03, 0.36, 0.05, 0.025], [x, 0.03, 0.46, 0.04, 0.025]], 6, S.wc);
    } else if (a === 'wasch') {
      zuber(e.sub(0.05, 0, 0.18), 0.32, 0.42);
      const q = kipp(e.sub(0.05, 0.12, 0.3, Math.PI), -0.35);
      brett(g, q, -0.17, 0.17, 0, 0.62, -0.02, 0.02, S.wc);
      for (let i = 0; i < 7; i++) klotz(g, q, -0.13, 0.13, 0.17 + i * 0.045, 0.19 + i * 0.045, 0.02, 0.035, hex(0xb0b8b8));
      mann(z, e.sub(0.05, 0, -0.45), { art: 'kleid', hut: 'haube', c: S.fa, beug: 0.3, re: [0.13, 0.95, 0.42], li: [-0.13, 0.95, 0.42] });
      const k = auf(z, -0.6, 0.22, 0, 0.12);
      Z.korb(g, k, 0, 0, 0, 0.25, 0.2, r);
      for (let i = 0; i < 5; i++) kug(g, k, Math.sin(i * 1.3) * 0.12, 0.21, Math.cos(i * 1.3) * 0.12, 0.12, 0.07, 0.11, [WEISS, S.fb, LEINEN, S.fa, WEISS][i], 7, 4);
    } else {
      zuber(e, 0.4, 0.45);
      // Kopf und Arme eines Kindes
      const q = gross(e.sub(0, -0.42, -0.08), 0.72);
      mann(z, q, { pose: 'rumpf', c: hex(0xe8b995), haut: hex(0xe8b995), hut: 'haar', re: [0.42, 1.42, 0.3], li: [-0.4, 1.22, 0.3] });
      const w = e.sub(0.1, 0.38, 0.24, 0.6);
      L.ente(g, w, r, 0.5, 'kueken');
      for (let i = 0; i < 4; i++) kug(g, q, -0.03 + i * 0.03, 1.76 + (i % 2) * 0.03, 0, 0.06, 0.05, 0.06, WEISS, 6, 4);
      kerze(g, auf(z, 0.62, 0.2, 0, 0.05), 0, 0, 0, 0.18, 0.035);
      klotz(g, auf(z, -0.6, 0.25, 0.3, 0.1), -0.14, 0.14, 0, 0.14, -0.1, 0.1, S.fb);
    }
  }, [0.6, 1.5]),
];
export const ZUNFT = HANDWERK;
