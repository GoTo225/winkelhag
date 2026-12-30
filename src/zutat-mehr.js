// Detailmodus, Katalog für jedes Haus: Jahreszeiten, Feste, Kinder, stille Ecken und kleine Wunder. Aufbau wie zutat-zunft.js, ohne feste Bauarten.
import * as L from './zutat-leute.js';
import { REG } from './geo.js';
const { T, LEDER, STROH, PAPIER, kug, stab, brett, klotz, rahm, kipp, neige, pfahl, tisch, becher, kerze, buch, schlaegt, mann, kind, ente } = L,
  { zutat, Z, HO, K, IRON, GOLD, DARK, LEAF, LEINEN, SEIL, LICHT, ROT, WEISS, KUPFER: [, KUPFER], TUCH, hex, vary, lerp, TAU, mal, mixc, boxMap, H, holz, steinig, auf, lampe, ast, dreh, gross, katze, stoneC, schwing } = T;
const GZ = 'Jahreszeiten',
  GS = 'Fest und Spiel',
  GE = 'Schöne Ecken';
const SCHNEE = hex(0xf2f6fa),
  TANNE = hex(0x2f5f3e),
  BUNT = [ROT, GOLD, hex(0x3a8ad0), hex(0x5fae4a), hex(0xb05ac8), hex(0xf08a3a)],
  HERBST = [hex(0xc8602a), hex(0xe0a030), hex(0xa83a22), hex(0xd8c04a)],
  // Zweige im Umkreis R rund um einen Stamm, unten breit
  tanne = (g, e, h, R, r, schnee = 0) => {
    stab(g, e, [0, -0.1, 0], [0, h * 0.3, 0], 0.05, hex(0x5a4230));
    for (let i = 0; i < 5; i++) {
      const t = i / 5;
      dreh(g, e, [[0.02, h * (0.24 + t * 0.62)], [R * (1 - t * 0.8), h * (0.16 + t * 0.6)], [R * (1 - t * 0.8) * 0.5, h * (0.3 + t * 0.6)], [0.01, h * (0.46 + t * 0.54)]], 10, (k, j) => (schnee && k === 2 && j % 3 ? SCHNEE : vary(r, TANNE, 0.14)), { falt: 0.1, nf: 5 });
    }
  },
  stern5 = (g, m, R, c, k = 0) => {
    for (let i = 0; i < 5; i++) g.beam(m, 0, 0, Math.sin(i * 1.257) * R, Math.cos(i * 1.257) * R, R * 0.42, -0.012, 0.012, c, k);
  },
  baum = (z, e, h, c, R = 0.75, o = {}) => {
    const { g, r } = z;
    ast(g, e, [[0, -0.15, 0, 0.15], [0.02, h * 0.3, 0, 0.09], [-0.03, h * 0.65, 0.02, 0.07], [0.02, h * 0.85, 0, 0.04]], 7, o.rinde || hex(0x6b5138));
    for (let i = 0; i < 4; i++) ast(g, e, [[0, h * (0.5 + i * 0.06), 0, 0.04], [Math.sin(i * 1.7) * R * 0.4, h * (0.72 + i * 0.03), Math.cos(i * 1.7) * R * 0.4, 0.025]], 4, o.rinde || hex(0x6b5138));
    const n = g.n;
    for (let i = 0; i < (o.n || 150); i++) {
      const y = 1 - (2 * (i + 0.5)) / (o.n || 150),
        b = i * 2.4,
        q = Math.sqrt(1 - y * y) * (0.75 + 0.3 * r());
      g.leaf(e.p(Math.sin(b) * q * R, h + y * R * 0.72, Math.cos(b) * q * R), 0.3, [Math.sin(b) * q, y + 0.3, Math.cos(b) * q], vary(r, typeof c === 'function' ? c(i) : c, 0.2));
    }
    return n;
  };
export const MEHR = [
  // ---------- Jahreszeiten ----------
  zutat('schneemann', 'Schneefiguren', GZ, 'boden', [1.2, 1.6], [['Schneemann', 'mann'], ['Schneebär', 'baer'], ['Schneeburg mit Kind', 'burg']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.35),
      c = () => vary(r, SCHNEE, 0.03),
      ball = (x, y, w, R, n = 9) => kug(g, e, x, y, w, R, R * 0.94, R, c(), n, 6);
    if (a === 'mann') {
      ball(0, 0.32, 0, 0.4, 10), ball(0, 0.85, 0, 0.3), ball(0, 1.25, 0, 0.21);
      for (const s of [-1, 1]) {
        kug(g, e, s * 0.075, 1.31, 0.185, 0.025, 0.028, 0.02, DARK, 5, 3);
        ast(g, e, [[s * 0.24, 0.92, 0.05, 0.018], [s * 0.5, 1.12, 0.12, 0.015], [s * 0.62, 1.3, 0.14, 0.006]], 4, hex(0x5a4230));
        stab(g, e, [s * 0.5, 1.12, 0.12], [s * 0.64, 1.12, 0.18], 0.008, hex(0x5a4230), 3);
      }
      ast(g, e, [[0, 1.25, 0.19, 0.035], [0.01, 1.235, 0.42, 0.004]], 6, hex(0xe0782a));
      for (let i = 0; i < 5; i++) kug(g, e, -0.08 + i * 0.04, 1.165 - Math.sin((i / 4) * Math.PI) * 0.025, 0.19, 0.012, 0.012, 0.01, DARK, 4, 2);
      for (let i = 0; i < 3; i++) kug(g, e, 0, 1.0 - i * 0.13, 0.27 + i * 0.012, 0.025, 0.025, 0.02, DARK, 5, 3);
      ast(g, e, Array.from({ length: 9 }, (_, i) => [Math.sin(i * 0.785) * 0.2, 1.08, Math.cos(i * 0.785) * 0.2, 0.05]), 5, S.fa);
      ast(g, e, [[0.08, 1.08, 0.2, 0.05, 0.025], [0.13, 0.9, 0.3, 0.06, 0.02], [0.14, 0.72, 0.32, 0.055, 0.015]], 5, S.fa);
      g.cyl(e, 0, 1.4, 0, 0.24, 0.24, 0.025, 11, DARK);
      g.cyl(e, 0, 1.42, 0, 0.15, 0.16, 0.24, 10, DARK);
      g.cyl(e, 0, 1.43, 0, 0.158, 0.16, 0.05, 10, S.fa, 0, false);
    } else if (a === 'baer') {
      ball(0, 0.3, -0.02, 0.38, 10), ball(0, 0.76, 0.03, 0.26);
      for (const s of [-1, 1]) {
        ball(s * 0.18, 0.96, 0.0, 0.085, 7), ball(s * 0.22, 0.12, 0.32, 0.13, 7), ball(s * 0.3, 0.48, 0.18, 0.11, 7);
        kug(g, e, s * 0.09, 0.82, 0.25, 0.024, 0.026, 0.02, DARK, 5, 3);
        g.arc({ at: (u, v, o) => e.p(s * 0.18 + u, 0.96 + v, 0.075 + o) }, 0, 0, 0, 0.045, 0, TAU, 6, 0, 0.012, hex(0xc8d4e0));
      }
      kug(g, e, 0, 0.72, 0.26, 0.11, 0.085, 0.08, c(), 8, 4);
      kug(g, e, 0, 0.76, 0.335, 0.035, 0.026, 0.02, DARK, 5, 3);
      ast(g, e, Array.from({ length: 9 }, (_, i) => [Math.sin(i * 0.785) * 0.235, 0.58, 0.02 + Math.cos(i * 0.785) * 0.235, 0.045]), 5, S.fb);
      ast(g, e, [[0.1, 0.57, 0.25, 0.045, 0.02], [0.16, 0.38, 0.37, 0.055, 0.015]], 5, S.fb);
      ball(0.62, 0.1, 0.3, 0.14, 7);
    } else {
      for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) {
        const b = -1.9 + i * 0.475 + (j % 2) * 0.23;
        if (j === 2 && i % 2) continue;
        const q = e.sub(Math.sin(b) * 0.62, j * 0.18 - 0.03, 0.05 + Math.cos(b) * 0.5, b);
        g.box(q, 0, 0, 0, 0.3, 0.19, 0.17, c());
      }
      kind(z, e.sub(0, 0, -0.12), 0.66, { c: S.fa, hut: 'kappe', hc: ROT, kragen: 0, re: [0.32, 1.5, 0.3], li: [-0.24, 1.1, 0.3], schlag: { arm: 're', hub: (t) => -0.2 + 0.4 * Math.max(0, Math.sin(t * 1.7)), was: (g, q) => kug(g, q, 0, 0.06, 0.02, 0.09, 0.09, 0.09, SCHNEE, 6, 4) } });
      for (let i = 0; i < 6; i++) ball(0.62 + (i % 3) * 0.13 - (i > 2 ? -0.06 : 0) - (i > 4 ? 0.13 : 0), i > 2 ? 0.17 : 0.06, 0.45 + (i > 2 ? 0.02 : 0), 0.075, 6);
      stab(g, e, [-0.55, 0.4, 0.32], [-0.55, 1.05, 0.32], 0.014, hex(0x5a4230));
      for (const o of [0.004, -0.004]) {
        const v = [e.p(-0.54, 0.8, 0.32 + o), e.p(-0.22, 0.9, 0.32 + o), e.p(-0.22, 0.9, 0.32 + o), e.p(-0.54, 1.02, 0.32 + o)];
        g.quad(...(o > 0 ? v : v.reverse()), S.fa, K.solid);
      }
    }
  }, [0.6, 1.8]),
  zutat('schlitten', 'Schlitten', GZ, 'boden', [1.1, 1.3], [['Mit Geschenken', 'gabe'], ['Mit Brennholz', 'holz'], ['Kind mit Schal', 'kind']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, a === 'kind' ? 0.6 : 0.35, 0.4);
    for (const s of [-1, 1]) {
      ast(g, e, [[s * 0.24, 0.04, -0.6, 0.02], [s * 0.24, 0.02, 0, 0.022], [s * 0.24, 0.03, 0.45, 0.022], [s * 0.24, 0.16, 0.66, 0.022], [s * 0.24, 0.32, 0.64, 0.024]], 5, S.fa);
      for (const y of [-0.4, 0.0, 0.38]) stab(g, e, [s * 0.24, 0.03, y], [s * 0.22, 0.28, y], 0.016, S.wc, 4);
    }
    for (let i = 0; i < 4; i++) brett(g, e, -0.24 + i * 0.122, -0.13 + i * 0.122, 0.27, 0.3, -0.55, 0.5, vary(r, S.wc, 0.12));
    stab(g, e, [-0.26, 0.31, 0.64], [0.26, 0.31, 0.64], 0.02, S.wc);
    if (a === 'gabe') {
      const paket = (x, y, w, sx, sy, sz, c, b, d) => {
        const q = e.sub(x, y, w, d);
        klotz(g, q, -sx, sx, 0, sy, -sz, sz, c);
        klotz(g, q, -0.022, 0.022, -0.002, sy + 0.006, -sz - 0.006, sz + 0.006, b);
        klotz(g, q, -sx - 0.006, sx + 0.006, -0.002, sy + 0.006, -0.022, 0.022, b);
        for (const s of [-1, 1]) g.arc({ at: (u, v, o) => q.p(s * 0.045 + u, sy + 0.04 + v, o) }, 0, 0, 0.018, 0.045, 0, TAU, 6, -0.015, 0.015, b);
      };
      paket(-0.04, 0.3, -0.32, 0.19, 0.24, 0.17, ROT, WEISS, 0.1);
      paket(0.02, 0.3, 0.1, 0.17, 0.18, 0.16, hex(0x3f7a4a), GOLD, -0.15);
      paket(-0.02, 0.54, -0.25, 0.12, 0.14, 0.11, GOLD, ROT, 0.5);
      paket(0.05, 0.3, 0.38, 0.09, 0.12, 0.08, hex(0x3a6ab0), WEISS, 0.3);
    } else if (a === 'holz') {
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) ast(g, e, [[-0.2 + j * 0.066 + i * 0.133, 0.36 + j * 0.115, -0.45, 0.06], [-0.2 + j * 0.066 + i * 0.133, 0.36 + j * 0.115, 0.38, 0.06]], 7, vary(r, hex(0x6e5a44), 0.15)), kug(g, e, -0.2 + j * 0.066 + i * 0.133, 0.36 + j * 0.115, 0.385, 0.05, 0.05, 0.008, hex(0xd8b684), 6, 2);
      for (const y of [-0.25, 0.2]) ast(g, e, [[-0.27, 0.3, y, 0.012], [-0.1, 0.68, y, 0.012], [0.1, 0.68, y, 0.012], [0.27, 0.3, y, 0.012]], 4, SEIL);
    } else {
      const q = e.sub(0, 0, -0.18);
      kind(z, q.sub(0, 0.02, 0), 0.66, { pose: 'sitz', c: S.fb, hut: 'kappe', hc: ROT, re: [0.2, 1.05, 0.5], li: [-0.2, 1.05, 0.5] });
      ast(g, q, [[0.1, 0.72, -0.04, 0.05, 0.03], [0.02, 0.73, -0.14, 0.05, 0.03], [-0.1, 0.72, -0.35, 0.05, 0.02], [-0.16, 0.7, -0.55, 0.05, 0.015]], 5, ROT);
      ast(g, q, Array.from({ length: 7 }, (_, i) => [Math.sin(i * 1.05) * 0.075, 0.72, -0.02 + Math.cos(i * 1.05) * 0.075, 0.035]), 5, ROT);
      ast(g, e, [[-0.2, 0.3, 0.64, 0.009], [-0.13, 0.44, 0.35, 0.009], [0.0, 0.45, 0.2, 0.009], [0.13, 0.44, 0.35, 0.009], [0.2, 0.3, 0.64, 0.009]], 3, SEIL);
    }
    if (a !== 'kind') ast(g, e, [[0, 0.3, 0.64, 0.01], [0.05, 0.08, 0.82, 0.01], [0.2, 0.02, 0.95, 0.01]], 3, SEIL);
  }, [0.7, 1.4]),
  zutat('wintertanne', 'Wintertanne', GZ, 'boden', [1.4, 2.4], [['Mit Kerzen', 'kerze'], ['Strohsterne', 'stroh'], ['Verschneit mit Vögeln', 'vogel'], ['Klein im Topf', 'topf']], (z) => {
    const { g, r, S, a } = z,
      topf = a === 'topf',
      e = auf(z, 0, 0, 0, 0.3),
      h = topf ? 1.0 : 2.2,
      R = topf ? 0.36 : 0.72,
      b0 = topf ? 0.3 : 0,
      q = e.sub(0, b0, 0),
      an = (n, f) => {
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n,
            b = i * 2.4,
            y = h * (0.19 + t * 0.62),
            w = R * (1 - t * 0.83) * 0.98;
          f([Math.sin(b) * w, y, Math.cos(b) * w], i, b);
        }
      };
    if (topf) {
      g.cyl(e, 0, -0.05, 0, 0.19, 0.24, 0.35, 10, S.fa);
      g.cyl(e, 0, 0.27, 0, 0.255, 0.255, 0.05, 10, mal(S.fa, 0.7), 0, false);
    }
    tanne(g, q, h, R, r, a === 'vogel');
    if (a === 'kerze' || topf) {
      an(topf ? 9 : 16, (p) => kerze(g, q, p[0], p[1] + 0.02, p[2], topf ? 0.06 : 0.09, 0.016));
      an(topf ? 7 : 13, (p, i) => kug(g, q.sub(0, 0, 0, 1.1), p[0], p[1] - 0.04, p[2], 0.045, 0.045, 0.045, BUNT[i % 2], 6, 4));
      stern5(g, { at: (u, v, o) => q.p(u, h + 0.08 + v, o) }, topf ? 0.1 : 0.15, GOLD);
      lampe(g, q.p(0, h * 0.5, R), topf ? 2 : 3.4);
    } else if (a === 'stroh') {
      an(14, (p, i, b) => {
        const f = q.sub(p[0] * 1.04, p[1], p[2] * 1.04, b),
          m = boxMap(f);
        if (i % 2) for (let k = 0; k < 4; k++) g.beam(m, -Math.cos(k * 0.785) * 0.085, -Math.sin(k * 0.785) * 0.085, Math.cos(k * 0.785) * 0.085, Math.sin(k * 0.785) * 0.085, 0.016, -0.006, 0.006, vary(r, STROH, 0.1));
        else kug(g, f, 0, 0, 0, 0.05, 0.05, 0.05, ROT, 6, 4);
      });
      stern5(g, { at: (u, v, o) => q.p(u, h + 0.1 + v, o) }, 0.17, STROH);
      ast(g, q, Array.from({ length: 26 }, (_, i) => ((t) => [Math.sin(i * 0.75) * R * (1 - t * 0.8), h * (0.2 + t * 0.6), Math.cos(i * 0.75) * R * (1 - t * 0.8), 0.014])(i / 25)), 3, ROT);
    } else {
      an(9, (p, i, b) => {
        const f = q.sub(p[0], p[1] + 0.02, p[2], b),
          c = [hex(0xc8502e), hex(0x4a7ab0), hex(0x8a6a4a)][i % 3];
        if (i % 2) return kug(g, f, 0, -0.05, 0, 0.05, 0.06, 0.05, hex(0xc89a5a), 6, 4);
        ast(g, f, [[0, 0.06, -0.15, 0.012, 0.005], [0, 0.06, -0.05, 0.035], [0, 0.07, 0.03, 0.045], [0, 0.13, 0.05, 0.036], [0, 0.135, 0.1, 0.004]], 6, c);
      });
      for (let i = 0; i < 6; i++) kug(g, auf(z, Math.sin(i) * 0.55, Math.cos(i) * 0.55, 0, 0.05), 0, 0, 0, 0.24, 0.06, 0.2, SCHNEE, 7, 3);
    }
  }, [0.6, 1.8]),
  zutat('fruehling', 'Frühling', GZ, 'boden', [1.2, 1.3], [['Hase mit Eierkorb', 'hase'], ['Eierbäumchen', 'baum'], ['Lamm und Schaf', 'lamm']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.4),
      ei = (q, x, y, w, s, i) => {
        const c = BUNT[i % 6];
        kug(g, q, x, y, w, 0.045 * s, 0.06 * s, 0.045 * s, c, 7, 4);
        g.cyl(q, x, y - 0.012 * s, w, 0.0465 * s, 0.0465 * s, 0.02 * s, 7, i % 2 ? WEISS : GOLD, 0, false);
      };
    if (a === 'hase') {
      const c = () => vary(r, hex(0xa07a54), 0.07),
        q = e.sub(-0.1, 0, -0.1, 0.2);
      ast(g, q, [[0, 0.02, -0.02, 0.15], [0, 0.18, -0.02, 0.21, 0.19], [0, 0.42, 0.02, 0.15, 0.13], [0, 0.55, 0.03, 0.08]], 9, c);
      kug(g, q, 0, 0.3, 0.1, 0.11, 0.16, 0.06, hex(0xe8dcc8), 7, 4);
      kug(g, q, 0, 0.66, 0.05, 0.13, 0.125, 0.13, c(), 8, 5);
      kug(g, q, 0, 0.62, 0.16, 0.065, 0.045, 0.045, hex(0xe8dcc8), 6, 4);
      kug(g, q, 0, 0.645, 0.2, 0.018, 0.013, 0.012, hex(0xd87a7a), 5, 3);
      kug(g, q, 0, 0.12, -0.2, 0.07, 0.07, 0.06, WEISS, 6, 4);
      for (const s of [-1, 1]) {
        ast(g, q, [[s * 0.05, 0.74, 0.02, 0.035], [s * 0.08, 0.95, -0.02, 0.055, 0.025], [s * 0.13, 1.13, -0.03 + s * 0.03, 0.008]], 6, c());
        kug(g, q, s * 0.06, 0.7, 0.15, 0.017, 0.022, 0.012, DARK, 5, 3);
        kug(g, q, s * 0.13, 0.05, 0.15, 0.06, 0.05, 0.13, c(), 6, 4);
        ast(g, q, [[s * 0.13, 0.44, 0.05, 0.045], [s * 0.17, 0.32, 0.15, 0.04], [s * 0.1, 0.3, 0.24, 0.035]], 5, c());
      }
      const k = e.sub(0.02, 0.0, 0.28);
      Z.korb(g, k, 0, 0, 0, 0.2, 0.16, r);
      g.arc({ at: (u, v, o) => k.p(u, 0.16 + v, o) }, 0, 0, 0.18, 0.205, 0.05, Math.PI - 0.05, 9, -0.018, 0.018, hex(0xa87d42));
      for (let i = 0; i < 7; i++) ei(k, Math.sin(i * 2.4) * 0.05 * Math.sqrt(i), 0.2, Math.cos(i * 2.4) * 0.05 * Math.sqrt(i), 1, i);
      for (let i = 0; i < 3; i++) ei(auf(z, 0.38 + i * 0.1, 0.1 + (i % 2) * 0.18, 0, 0.04), 0, 0.045, 0, 1, i + 2);
    } else if (a === 'baum') {
      dreh(g, e, [[0.11, 0], [0.18, 0.12], [0.16, 0.3], [0.09, 0.4], [0.12, 0.45], [0.08, 0.44]], 11, (i, j) => (i === 1 && j % 2 ? WEISS : S.pt));
      for (let i = 0; i < 8; i++) {
        const b = i * 0.785,
          R = 0.32 + (i % 3) * 0.08,
          y = 1.05 + (i % 2) * 0.22,
          p = (t) => [Math.sin(b) * R * t * t, lerp(0.42, y, t), Math.cos(b) * R * t * t];
        ast(g, e, [[...p(0), 0.014], [...p(0.5), 0.012], [...p(1), 0.005]], 4, hex(0x7a6a42));
        for (let j = 0; j < 4; j++) g.leaf(e.p(...p(0.5 + j * 0.16)), 0.1, [Math.sin(b), 1, Math.cos(b)], vary(r, hex(0x9ac05a), 0.2));
        const q = p(0.85);
        stab(g, e, q, [q[0], q[1] - 0.12, q[2]], 0.004, WEISS, 3);
        ei(e, q[0], q[1] - 0.17, q[2], 1, i);
      }
    } else {
      const schaf = (q, s) => {
        const f = gross(q, s),
          w = () => vary(r, hex(0xf0e8d8), 0.05);
        for (const [x, y, d, R] of [[0, 0.42, -0.18, 0.2], [0, 0.45, 0.02, 0.22], [0, 0.44, 0.2, 0.19], [0.1, 0.38, 0, 0.17], [-0.1, 0.38, 0, 0.17]]) kug(g, f, x, y, d, R, R * 0.95, R, w(), 7, 5);
        for (const x of [-0.1, 0.1]) for (const d of [-0.16, 0.16]) stab(g, f, [x, 0, d], [x, 0.3, d], 0.028, hex(0x3a3430), 5);
        ast(g, f, [[0, 0.62, 0.3, 0.075], [0, 0.6, 0.4, 0.075, 0.08], [0, 0.53, 0.5, 0.045]], 7, hex(0x3a3430));
        kug(g, f, 0, 0.7, 0.32, 0.09, 0.06, 0.08, w(), 6, 4);
        for (const x of [-1, 1]) kug(g, f, x * 0.11, 0.62, 0.34, 0.06, 0.02, 0.03, hex(0x3a3430), 5, 3), kug(g, f, x * 0.05, 0.63, 0.45, 0.012, 0.014, 0.012, WEISS, 4, 2);
      };
      schaf(auf(z, -0.2, 0, 1.1, 0.25), 1.15);
      schaf(auf(z, 0.42, 0.25, -1.0, 0.15), 0.62);
      for (let i = 0; i < 10; i++) {
        const q = auf(z, r.r(-0.6, 0.7), r.r(-0.3, 0.6), 0, 0.03);
        g.leaf(q.p(0, 0.08, 0), 0.17, [0, 1, 0], vary(r, LEAF, 0.25));
        if (i % 2) g.leaf(q.p(0.03, 0.15, 0), 0.1, [0, 1, 0.3], [hex(0xf0d050), WEISS][i % 4 === 1 ? 0 : 1]);
      }
    }
  }, [0.6, 1.7]),
  zutat('erntedank', 'Erntezeit', GZ, 'boden', [1.4, 1.9], [['Erntekrone', 'krone'], ['Garben', 'garbe'], ['Strohtiere', 'tier']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.45),
      ST = () => vary(r, STROH, 0.14),
      garbe = (q, h) => {
        ast(g, q, [[0, -0.03, 0, 0.17 * h], [0, h * 0.4, 0, 0.09 * h], [0, h * 0.72, 0, 0.17 * h], [0, h * 0.86, 0, 0.12 * h]], 9, ST);
        g.cyl(q, 0, h * 0.36, 0, 0.1 * h, 0.1 * h, 0.06, 9, S.fa, 0, false);
        for (let i = 0; i < 13; i++) {
          const b = i * 2.4,
            t = Math.sqrt(i / 13) * 0.2 * h;
          kug(g, q, Math.sin(b) * t, h * 0.92 - t * 0.3, Math.cos(b) * t, 0.026, 0.09, 0.026, vary(r, hex(0xe0b850), 0.12), 5, 3);
        }
      };
    if (a === 'krone') {
      stab(g, e, [0, -0.2, 0], [0, 1.95, 0], 0.035, S.wc, 6);
      const R = 0.38,
        ring = (y, R1) => {
          for (let i = 0; i < 14; i++) for (let k = 0; k < 2; k++) {
            const b = (i / 14) * TAU + k * 0.2;
            g.leaf(e.p(Math.sin(b) * R1, y + k * 0.03, Math.cos(b) * R1), 0.17, [Math.sin(b), 0.5, Math.cos(b)], k ? ST() : r.p([LEAF, HERBST[0], HERBST[1]]), K.solid);
          }
          g.arc({ at: (u, v, o) => e.p(u, y + o, v) }, 0, 0, R1 - 0.04, R1 + 0.02, 0, TAU, 12, -0.03, 0.03, STROH);
        };
      ring(1.25, R);
      for (let i = 0; i < 4; i++) {
        const b = i * 1.571 + 0.4;
        ast(g, e, [[Math.sin(b) * R, 1.27, Math.cos(b) * R, 0.04], [Math.sin(b) * R * 0.95, 1.55, Math.cos(b) * R * 0.95, 0.045], [Math.sin(b) * R * 0.5, 1.78, Math.cos(b) * R * 0.5, 0.04], [0, 1.83, 0, 0.03]], 5, ST);
        const n = g.n;
        for (const [d, c] of [[0, ROT], [0.05, GOLD], [-0.05, S.fb]]) g.quad(e.p(Math.sin(b) * R + d, 1.22, Math.cos(b) * R), e.p(Math.sin(b) * R + d + 0.035, 1.22, Math.cos(b) * R), e.p(Math.sin(b) * R + d * 1.8 + 0.035, 0.72, Math.cos(b) * R + 0.02), e.p(Math.sin(b) * R + d * 1.8, 0.72, Math.cos(b) * R + 0.02), c, K.solid, null, 0.3, [Math.sin(b), 0, Math.cos(b)]);
        schwing(g, n, e.p(Math.sin(b) * R, 1.22, Math.cos(b) * R), 0.5, 0.4);
      }
      garbe(auf(z, 0.42, 0.15, 0, 0.1), 0.62);
      kug(g, auf(z, -0.36, 0.25, 0, 0.1), 0, 0.12, 0, 0.18, 0.13, 0.18, hex(0xe0782a), 9, 5);
    } else if (a === 'garbe') {
      for (const [x, y, h, n] of [[-0.3, 0, 1.15, 0.12], [0.3, -0.05, 1.05, -0.14], [0.02, 0.3, 0.8, 0.02]]) garbe(neige(auf(z, x, y, r(), 0.15), -n), h);
      L.maus(g, auf(z, 0.42, 0.42, -0.8, 0.04), r, 1.3, undefined, 1);
    } else {
      // Pferd aus Strohballen und eins für die Kleinen
      const ross = (q, s) => {
        const f = gross(q, s);
        ast(g, f, [[-0.32, 0.6, 0, 0.17], [0, 0.6, 0, 0.18], [0.34, 0.62, 0, 0.17]], 9, ST);
        for (const x of [-0.27, 0.27]) for (const d of [-0.1, 0.1]) ast(g, f, [[x, -0.05, d, 0.055], [x, 0.5, d, 0.075]], 6, ST), g.cyl(f, x, 0.12, d, 0.065, 0.065, 0.03, 6, S.fa, 0, false);
        ast(g, f, [[0.3, 0.68, 0, 0.12], [0.48, 1.0, 0, 0.09], [0.54, 1.12, 0, 0.09], [0.8, 0.98, 0, 0.055]], 7, ST);
        for (const d of [-0.05, 0.05]) g.cyl(f, 0.5, 1.18, d, 0.025, 0.003, 0.12, 4, STROH, 0, false);
        for (let i = 0; i < 9; i++) HO.heu(g, f.p(0.26 + i * 0.025, 0.8 + i * 0.045, 0), [-1, 1, 0], r), i < 6 && HO.heu(g, f.p(-0.5, 0.55 - i * 0.05, 0), [-1, 0, 0], r);
        for (const x of [-0.12, 0.12]) g.arc({ at: (u, v, o) => f.p(x + o, 0.6 + v, u) }, 0, 0, 0.18, 0.195, 0, TAU, 9, -0.025, 0.025, S.fa);
      };
      ross(auf(z, -0.15, -0.05, 0.25, 0.35), 1.1);
      ross(auf(z, 0.45, 0.45, 0.5, 0.2), 0.5);
    }
  }, [0.6, 1.6]),
  zutat('herbstlaub', 'Laubhaufen', GZ, 'boden', [1.5, 1.4], [['Mit Rechen', 'rechen'], ['Kind springt hinein', 'kind'], ['Igel schläft', 'igel']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.4),
      R = 0.6,
      h = a === 'rechen' ? 0.5 : 0.36;
    dreh(g, e, [[R, -0.05], [R * 0.75, h * 0.5], [R * 0.35, h * 0.85], [0, h * 0.92]], 11, () => vary(r, HERBST[0], 0.2), { falt: 0.08 });
    for (let i = 0; i < 90; i++) {
      const t = Math.sqrt(i / 90) * 1.1,
        b = i * 2.4;
      g.leaf(e.p(Math.sin(b) * t * R, Math.max(0.02, h * (1 - t * t)) + 0.02, Math.cos(b) * t * R), 0.19, [Math.sin(b) * t, 1, Math.cos(b) * t], vary(r, HERBST[i % 4], 0.15), K.solid);
    }
    if (a === 'rechen') {
      const q = kipp(neige(e.sub(0.25, 0, 0.5, -0.5), 0.1), 0.42);
      stab(g, q, [0, 0, 0], [0, 1.45, 0], 0.018, S.wc);
      brett(g, q, -0.24, 0.24, 1.42, 1.46, -0.02, 0.02, S.wc);
      for (let i = 0; i < 7; i++) stab(g, q, [-0.21 + i * 0.07, 1.44, 0], [-0.21 + i * 0.07, 1.44, 0.11], 0.008, S.wc, 3);
      Z.korb(g, auf(z, -0.62, 0.35, 0, 0.12), 0, 0, 0, 0.22, 0.25, r);
    } else if (a === 'kind') {
      schlaegt(z, e, [0, 0.36, 0], (g, q) => kind({ ...z, g, still: true }, gross(q.sub(0, 0, 0), 0.62), 1, { c: S.fa, hut: 'haar', re: [0.42, 1.75, 0.05], li: [-0.42, 1.75, 0.05] }), (t) => 0.12 * Math.sin(t * 2.6), 'z');
      for (let i = 0; i < 16; i++) g.leaf(e.p(r.r(-0.6, 0.6), 0.5 + r() * 0.8, r.r(-0.5, 0.5)), 0.13, [r.r(-1, 1), 0.4, r.r(-1, 1)], HERBST[i % 4], K.solid);
    } else {
      const q = e.sub(0.12, 0.24, 0.33, 0.5);
      kug(g, q, 0, 0.09, 0, 0.13, 0.12, 0.17, hex(0x6a523c), 9, 5);
      for (let i = 0; i < 40; i++) {
        const b = i * 2.4,
          y = 0.2 + (0.8 * (i + 0.5)) / 40,
          k = Math.sqrt(1 - y * y);
        g.leaf(q.p(Math.sin(b) * k * 0.13, 0.09 + y * 0.12, Math.cos(b) * k * 0.15 - 0.02), 0.07, [Math.sin(b) * k, y, Math.cos(b) * k], vary(r, hex(0x8a7050), 0.2), K.solid);
      }
      ast(g, q, [[0, 0.07, 0.12, 0.07], [0, 0.05, 0.2, 0.035], [0, 0.05, 0.245, 0.006]], 6, hex(0xc8a880));
      kug(g, q, 0, 0.052, 0.245, 0.014, 0.012, 0.012, DARK, 5, 3);
      for (const s of [-1, 1]) klotz(g, q, s * 0.032 - 0.012, s * 0.032 + 0.012, 0.075, 0.08, 0.185, 0.2, DARK), kug(g, q, s * 0.05, 0.12, 0.13, 0.022, 0.022, 0.01, hex(0xa88860), 5, 3);
    }
  }, [0.6, 1.6]),
  zutat('girlande', 'Girlande', GZ, 'wand', [2.4, 1.2, -0.6], [['Tanne mit Kugeln', 'tanne'], ['Blumen', 'blume'], ['Herbstlaub', 'herbst'], ['Wimpel', 'wimpel'], ['Lichter', 'licht']], (z) => {
    const { g, m, r, S, a } = z,
      n = 3,
      B = 1.15,
      at = (t) => ((u) => [lerp(-B, B, t), 0.32 - Math.sin((u % 1 || 0) * Math.PI) * 0.26])(Math.min(t, 0.99999) * n),
      seil = a === 'tanne' ? TANNE : a === 'herbst' ? hex(0x7a5a34) : SEIL;
    for (let i = 0; i < 18; i++) g.tube(m.at(...at(i / 18), 0.09), m.at(...at((i + 1) / 18 - 1e-6), 0.09), a === 'tanne' ? 0.035 : 0.013, seil, 4);
    for (let i = 0; i <= n; i++) g.tube(m.at(lerp(-B, B, i / n), 0.33, -0.1), m.at(lerp(-B, B, i / n), 0.33, 0.11), 0.022, IRON, 5);
    const N = { tanne: 46, blume: 46, herbst: 46, wimpel: 13, licht: 13 }[a];
    for (let i = 0; i < N; i++) {
      const [u, v] = at((i + 0.5) / N);
      if (a === 'wimpel') {
        const c = [S.fa, WEISS, S.fb, GOLD][i % 4],
          k = g.n;
        for (const o of [0.09, 0.082]) {
          const q = [m.at(u - 0.07, v, o), m.at(u, v - 0.2, o), m.at(u, v - 0.2, o), m.at(u + 0.07, v, o)];
          g.quad(...(o > 0.085 ? q : q.reverse()), c, K.solid);
        }
        schwing(g, k, m.at(u, v, 0.09), 0.2, 0.5);
      } else if (a === 'licht') {
        const c = BUNT[i % 6];
        g.tube(m.at(u, v, 0.09), m.at(u, v - 0.05, 0.09), 0.012, IRON, 4);
        g.sphere(m.at(u, v - 0.1, 0.09), 0.042, 0.055, 0.042, mal(mixc(c, LICHT, 0.35), 0.8), K.fire, 6, 4);
      } else {
        const c = a === 'tanne' ? TANNE : a === 'blume' ? LEAF : HERBST[i % 4];
        g.leaf(m.at(u + r.r(-0.03, 0.03), v + r.r(-0.05, 0.04), 0.12), a === 'tanne' ? 0.2 : 0.18, [r.r(-1, 1), r.r(-0.5, 1), 1.2], vary(r, c, 0.2), a === 'herbst' ? K.solid : K.leaf);
        if (a === 'blume' && i % 2) for (let k = 0; k < 2; k++) g.leaf(m.at(u + k * 0.03, v - 0.02 - k * 0.03, 0.17), 0.13, [k - 0.5, 0.3, 1], vary(r, [S.bl, S.bl2, WEISS][((i / 2) | 0) % 3], 0.1), K.solid);
        if (a === 'tanne' && i % 4 === 1) g.sphere(m.at(u, v - 0.07, 0.15), 0.045, 0.045, 0.045, i % 8 === 1 ? ROT : GOLD, 0, 6, 4);
        if (a === 'herbst' && i % 6 === 1) g.sphere(m.at(u, v - 0.06, 0.16), 0.028, 0.036, 0.028, hex(0x8a5a2a), 0, 5, 3);
      }
    }
    if (a === 'licht') for (const u of [-0.7, 0, 0.7]) lampe(g, m.at(u, 0, 0.3), 2);
    if (a === 'tanne') for (let i = 0; i <= n; i++) {
      const u = lerp(-B, B, i / n);
      for (const s of [-1, 1]) g.arc(m, u + s * 0.055, 0.34, 0.02, 0.06, 0, TAU, 6, 0.13, 0.16, ROT), g.beam(m, u, 0.32, u + s * 0.07, 0.14, 0.045, 0.13, 0.145, ROT);
    }
  }, [0.5, 2]),
  // ---------- Fest und Spiel ----------
  zutat('lichterkette', 'Festschmuck', GS, 'boden', [2.8, 2.3], [['Laternen', 'laterne'], ['Wimpel', 'wimpel'], ['Bunte Bänder', 'band']], (z) => {
    const { g, r, S, a } = z,
      B = 1.25,
      p = (t) => [lerp(-B, B, t), 2.05 - Math.sin(t * Math.PI) * 0.35, 0];
    for (const s of [-1, 1]) {
      pfahl(z, s * B, 0, 2.15, 0.04, S.fa);
      kug(g, z.f, s * B, 2.2, 0, 0.075, 0.075, 0.075, GOLD, 7, 4);
      for (let i = 0; i < 4; i++) g.cyl(z.f, s * B, 0.35 + i * 0.45, 0, 0.062, 0.062, 0.08, 6, WEISS, 0, false);
    }
    for (let i = 0; i < 10; i++) stab(g, z.f, p(i / 10), p((i + 1) / 10), 0.011, SEIL, 4);
    if (a === 'laterne') {
      for (let i = 0; i < 6; i++) {
        const q = p((i + 0.7) / 6.4),
          c = BUNT[i % 6],
          e = z.f.sub(q[0], q[1] - 0.24, 0),
          k = g.n;
        stab(g, e, [0, 0.14, 0], [0, 0.24, 0], 0.006, SEIL, 3);
        if (i % 2) kug(g, e, 0, 0, 0, 0.13, 0.13, 0.13, mal(mixc(c, LICHT, 0.3), 0.75), 9, 6, K.fire);
        else dreh(g, e, [[0.07, -0.15], [0.12, -0.08], [0.12, 0.08], [0.07, 0.15]], 9, mal(mixc(c, LICHT, 0.3), 0.75), { k: K.fire });
        for (const y of [-0.15, 0.13]) g.cyl(e, 0, y, 0, 0.06, 0.06, 0.03, 7, DARK);
        schwing(g, k, z.f.p(...q), 0.35, 0.35);
      }
      for (const u of [-0.7, 0, 0.7]) lampe(g, z.f.p(u, 1.5, 0.1), 3.4);
    } else for (let i = 0; i < (a === 'wimpel' ? 13 : 17); i++) {
      const n = a === 'wimpel' ? 13 : 17,
        q = p((i + 0.5) / n),
        k = g.n,
        c = a === 'wimpel' ? [S.fa, WEISS, S.fb, GOLD][i % 4] : BUNT[i % 6],
        l = a === 'wimpel' ? 0.28 : 0.5 + (i % 3) * 0.14,
        w = a === 'wimpel' ? 0.085 : 0.035;
      for (const o of [0.006, -0.006]) {
        const v = a === 'wimpel' ? [[q[0] - w, q[1], o], [q[0], q[1] - l, o], [q[0], q[1] - l, o], [q[0] + w, q[1], o]] : [[q[0] - w, q[1], o], [q[0] - w, q[1] - l, o], [q[0] + w, q[1] - l, o], [q[0] + w, q[1], o]],
          f = v.map((x) => z.f.p(...x));
        g.quad(...(o > 0 ? f : f.reverse()), c, K.solid);
      }
      schwing(g, k, z.f.p(...q), l, 0.6);
    }
  }, [0.6, 1.8]),
  zutat('kinderkram', 'Spielzeug', GS, 'boden', [1.3, 1.1], [['Schaukelpferd', 'pferd'], ['Sandkasten', 'sand'], ['Puppenhaus', 'haus'], ['Windräder', 'wind']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.4);
    if (a === 'pferd') {
      schlaegt(z, e.sub(0, 0, 0, 0.9), [0, 0.02, 0], (g, q) => {
        const c = vary(r, hex(0xe8dcc4), 0.05);
        for (const s of [-1, 1]) ast(g, q, [[s * 0.17, 0.16, -0.58, 0.025], [s * 0.17, 0.05, -0.3, 0.03], [s * 0.17, 0.02, 0, 0.03], [s * 0.17, 0.05, 0.3, 0.03], [s * 0.17, 0.16, 0.58, 0.025]], 5, S.fa);
        for (const y of [-0.3, 0.3]) stab(g, q, [-0.18, 0.06, y], [0.18, 0.06, y], 0.022, S.wc);
        ast(g, q, [[0, 0.52, -0.3, 0.09], [0, 0.52, 0, 0.13], [0, 0.55, 0.26, 0.11]], 8, c);
        for (const s of [-1, 1]) for (const y of [-1, 1]) ast(g, q, [[s * 0.07, 0.48, y * 0.22, 0.045], [s * 0.15, 0.06, y * 0.3, 0.028]], 5, c);
        ast(g, q, [[0, 0.58, 0.24, 0.085], [0, 0.82, 0.36, 0.06], [0, 0.85, 0.44, 0.06], [0, 0.74, 0.58, 0.035]], 6, c);
        for (let i = 0; i < 6; i++) g.leaf(q.p(0, 0.66 + i * 0.05, 0.22 + i * 0.02), 0.13, [0, 1, -1], S.fb, K.solid);
        for (let i = 0; i < 3; i++) g.leaf(q.p(0, 0.5 - i * 0.05, -0.42), 0.16, [0, 0.2, -1], S.fb, K.solid);
        klotz(g, q, -0.12, 0.12, 0.62, 0.67, -0.12, 0.1, ROT);
        for (const s of [-1, 1]) kug(g, q, s * 0.045, 0.83, 0.47, 0.011, 0.013, 0.011, DARK, 4, 2), g.cyl(q, s * 0.035, 0.89, 0.37, 0.018, 0.003, 0.07, 4, c, 0, false);
      }, (t) => 0.13 * Math.sin(t * 2.2));
      klotz(g, e.sub(0, 0, 0, 0.9), -0.42, 0.42, -0.02, 0.025, -0.68, 0.68, S.fb);
      kug(g, auf(z, 0.55, 0.42, 0, 0.05), 0, 0.08, 0, 0.09, 0.09, 0.09, GOLD, 8, 5);
    } else if (a === 'sand') {
      const SAND = hex(0xe0c890);
      for (const s of [-1, 1]) brett(g, e, -0.6, 0.6, -0.1, 0.14, s * 0.48 - 0.03, s * 0.48 + 0.03, S.wc), brett(g, e, s * 0.6 - 0.03, s * 0.6 + 0.03, -0.1, 0.14, -0.48, 0.48, S.wc);
      klotz(g, e, -0.58, 0.58, -0.1, 0.08, -0.46, 0.46, SAND);
      // Burg aus Sand mit Fähnchen
      const q = e.sub(-0.15, 0.07, -0.08);
      klotz(g, q, -0.16, 0.16, 0, 0.13, -0.13, 0.13, SAND);
      for (const x of [-1, 1]) for (const y of [-1, 1]) g.cyl(q, x * 0.17, 0, y * 0.14, 0.075, 0.06, 0.2, 7, vary(r, SAND, 0.05)), g.cyl(q, x * 0.17, 0.2, y * 0.14, 0.065, 0.01, 0.08, 7, vary(r, SAND, 0.05));
      g.cyl(q, 0, 0.1, 0, 0.08, 0.07, 0.22, 8, SAND);
      stab(g, q, [0, 0.3, 0], [0, 0.5, 0], 0.006, S.wc, 3);
      g.quad(q.p(0.005, 0.42, 0.002), q.p(0.12, 0.45, 0.002), q.p(0.12, 0.45, 0.002), q.p(0.005, 0.49, 0.002), S.fa, K.solid);
      g.cyl(e, 0.3, 0.08, 0.2, 0.06, 0.08, 0.13, 8, S.fa);
      g.arc({ at: (u, v, o) => e.p(0.3 + u, 0.2 + v, 0.2 + o) }, 0, 0, 0.065, 0.08, 0.1, 3.04, 6, -0.008, 0.008, IRON);
      stab(g, neige(kipp(e.sub(0.12, 0.08, 0.3), 0.3), -0.3), [0, 0, 0], [0, 0.26, 0], 0.012, S.wc);
      for (let i = 0; i < 4; i++) g.cyl(e, 0.3 + (i % 2) * 0.16, 0.08, -0.25 + ((i / 2) | 0) * 0.14, 0.06, 0.04, 0.05, 7, vary(r, SAND, 0.06));
    } else if (a === 'haus') {
      tisch(z, e, 0.8, 0.5, 0.42);
      const q = e.sub(0, 0.42, 0),
        m = boxMap(q);
      klotz(g, q, -0.28, 0.28, 0, 0.42, -0.16, -0.14, LEINEN);
      for (const x of [-0.28, 0, 0.28]) klotz(g, q, x - 0.012, x + 0.012, 0, 0.42, -0.15, 0.13, LEINEN);
      for (const y of [0, 0.21, 0.42]) brett(g, q, -0.3, 0.3, y, y + 0.02, -0.16, 0.14, S.wc);
      for (const s of [-1, 1]) g.hex8([m.at(0, 0.7, -0.18), m.at(s * 0.36, 0.4, -0.18), m.at(s * 0.36, 0.4, 0.17), m.at(0, 0.7, 0.17), m.at(0, 0.73, -0.18), m.at(s * 0.36, 0.43, -0.18), m.at(s * 0.36, 0.43, 0.17), m.at(0, 0.73, 0.17)], ROT);
      klotz(g, q, -0.24, -0.08, 0.02, 0.07, -0.1, 0.02, S.fa);
      klotz(g, q, 0.07, 0.2, 0.02, 0.1, -0.08, 0.0, S.wc);
      klotz(g, q, 0.05, 0.24, 0.23, 0.28, -0.1, 0.0, S.fb);
      klotz(g, q, -0.2, -0.14, 0.23, 0.34, -0.12, -0.06, IRON);
      const puppe = (f, c) => (g.cyl(f, 0, 0, 0, 0.045, 0.015, 0.09, 6, c), kug(g, f, 0, 0.11, 0, 0.026, 0.028, 0.026, L.HAUT[0], 6, 4), kug(g, f, 0, 0.122, -0.008, 0.029, 0.025, 0.027, L.HAAR[r.i(5)], 5, 3));
      puppe(q.sub(-0.1, 0.23, 0.06), S.fa), puppe(q.sub(0.13, 0.02, 0.07), S.fb), puppe(gross(q.sub(-0.17, 0.02, 0.09), 0.75), GOLD);
    } else {
      for (let i = 0; i < 4; i++) {
        const q = auf(z, -0.45 + i * 0.3, (i % 2) * 0.25 - 0.1, 0, 0.06),
          h = 0.75 + ((i * 3) % 4) * 0.12,
          c = [BUNT[i % 6], BUNT[(i + 3) % 6]];
        stab(g, q, [0, -0.15, 0], [0, h, 0], 0.014, S.wc, 4);
        schlaegt(z, q, [0, h, 0.04], (g, f) => {
          const m = boxMap(f);
          for (let k = 0; k < 4; k++) {
            const b = k * 1.571,
              p = (u, v, o) => m.at(u * Math.cos(b) - v * Math.sin(b), u * Math.sin(b) + v * Math.cos(b), o);
            g.quad(p(0, 0, 0.02), p(0.17, 0, 0), p(0.17, 0.1, 0.03), p(0.06, 0.11, 0.03), c[k % 2], K.solid);
            g.quad(p(0.06, 0.11, 0.028), p(0.17, 0.1, 0.028), p(0.17, 0, -0.002), p(0, 0, 0.018), c[(k + 1) % 2], K.solid);
          }
          kug(g, f, 0, 0, 0.03, 0.02, 0.02, 0.015, GOLD, 5, 3);
        }, (t) => t * (2.2 + i * 0.7), 'z');
      }
    }
  }, [0.6, 1.6]),
  zutat('hundespiel', 'Hund', 'Tiere', 'boden', [1.3, 1.0], [['Mit Ball', 'ball'], ['Apportiert', 'stock'], ['Schläft im Korb', 'korb'], ['Welpen', 'welpen']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.3),
      c = r.p([hex(0x8a5a34), hex(0xc8a070), hex(0x3a3230), hex(0xe4dccc)]),
      hd = (q, s, o = {}) => L.vier(g, gross(q, s), r, { c, b: mixc(c, WEISS, 0.3), L: 0.27, H: 0.33, R: 0.1, hals: [0.2, 0.06], k: 0.09, sn: 0.085, ohr: 0.13, haengt: 1, schweif: 'hoch', bein: 0.03, nick: 0.3, ...o });
    if (a === 'korb') {
      dreh(g, e, [[0.36, -0.04], [0.44, 0.14], [0.47, 0.2], [0.42, 0.18], [0.38, 0.06]], 13, () => vary(r, hex(0xb08a50), 0.1), { qz: 0.8 });
      g.cyl(e, 0, 0.05, 0, 0.3, 0.3, 0.05, 11, S.fa);
      ast(g, e, [[-0.26, 0.17, 0.08, 0.035], [-0.2, 0.18, -0.1, 0.09], [0, 0.2, -0.17, 0.12], [0.2, 0.19, -0.06, 0.115], [0.2, 0.17, 0.1, 0.09], [0.06, 0.17, 0.19, 0.075, 0.065], [-0.08, 0.16, 0.2, 0.045]], 7, () => vary(r, c, 0.06));
      kug(g, e, -0.13, 0.17, 0.2, 0.02, 0.016, 0.018, DARK, 5, 3);
      ast(g, e, [[0.08, 0.23, 0.17, 0.03], [0.14, 0.21, 0.26, 0.045, 0.015], [0.1, 0.14, 0.29, 0.01]], 5, mal(c, 0.7));
      ast(g, e, [[-0.26, 0.17, 0.08, 0.035], [-0.24, 0.18, 0.2, 0.025], [-0.17, 0.18, 0.27, 0.006]], 5, c);
      const k = auf(z, 0.55, 0.25, 0.6, 0.05);
      stab(g, k, [-0.1, 0.03, 0], [0.1, 0.03, 0], 0.018, WEISS);
      for (const x of [-0.1, 0.1]) for (const y of [-0.02, 0.02]) kug(g, k, x, 0.03, y, 0.025, 0.025, 0.025, WEISS, 5, 3);
    } else if (a === 'welpen') {
      for (const [x, y, b, s, o] of [[-0.32, 0, 0.9, 0.62, { schritt: 0.06 }], [0.3, 0.12, -1.1, 0.58, {}], [0.02, 0.35, 0.3, 0.55, { liegt: 1 }]]) hd(auf(z, x, y, b, 0.1), s, { k: 0.12, sn: 0.08, L: 0.22, H: 0.27, ...o });
      kug(g, auf(z, 0.02, 0.62, 0, 0.05), 0, 0.05, 0, 0.055, 0.055, 0.055, ROT, 7, 5);
    } else {
      const { kopf } = hd(e.sub(-0.1, 0, 0, a === 'ball' ? 1.0 : 0.8), 1.15, a === 'ball' ? { nick: 0.6, hals: [0.1, 0.15], dreh: 0.05 } : { schritt: 0.09 });
      if (a === 'ball') kug(g, auf(z, 0.48, 0.32, 0, 0.05), 0, 0.09, 0, 0.1, 0.1, 0.1, S.fa, 8, 6);
      else {
        const p = (x, y, w) => kopf.p(x, y, w);
        g.tube(p(-0.24, -0.03, 0.15), p(0.24, -0.02, 0.15), 0.02, hex(0x6b5138), 5);
        g.tube(p(0.14, -0.02, 0.15), p(0.2, 0.07, 0.15), 0.01, hex(0x6b5138), 4);
      }
    }
  }, [0.7, 1.5]),
  // ---------- Schöne Ecken ----------
  zutat('fensterplausch', 'Am offenen Fenster', GE, 'wand', [1.5, 1.5, -0.6], [['Großmutter', 'oma'], ['Kind winkt', 'kind'], ['Katze', 'katze'], ['Bäckerin mit Kuchen', 'kuchen']], (z) => {
    const { g, m, r, S, a } = z,
      e = rahm((x, y, o) => m.at(x, y, o)),
      b = 0.42,
      h0 = -0.3,
      h1 = 0.6;
    // Rahmen, dunkle Stube, offene Läden und Brett mit Blumen
    g.hx(m, -b, b, h0, h1, -0.12, 0.015, hex(0x3a2c20));
    g.quad(m.at(-b, h0, 0.02), m.at(b, h0, 0.02), m.at(b, h1, 0.02), m.at(-b, h1, 0.02), mal(LICHT, 0.6), K.glow);
    for (const s of [-1, 1]) {
      H(g, m, s * b - 0.045, s * b + 0.045, h0 - 0.05, h1 + 0.05, -0.12, 0.1, S.tc);
      holz(g, () => {
        for (let i = 0; i < 3; i++) g.hx(m, s * (b + 0.08 + i * 0.105) - 0.05, s * (b + 0.08 + i * 0.105) + 0.05, h0, h1, 0.05, 0.085, vary(r, S.pt, 0.07));
        for (const v of [h0 + 0.12, h1 - 0.18]) g.hx(m, s * (b + 0.19) - 0.15, s * (b + 0.19) + 0.15, v, v + 0.06, 0.085, 0.105, mal(S.pt, 0.75));
      });
    }
    H(g, m, -b - 0.07, b + 0.07, h1 + 0.02, h1 + 0.11, -0.12, 0.13, S.tc);
    H(g, m, -b - 0.1, b + 0.1, h0 - 0.08, h0, -0.12, 0.3, S.wc);
    const q = e.sub(0, h0 - 0.86, -0.02);
    if (a === 'katze') {
      katze(g, e.sub(-0.08, h0, 0.12, 0.3), r, 'sitz');
      dreh(g, e, [[0.06, h0], [0.09, h0 + 0.13]], 8, hex(0xb86b42), { x: 0.27, z: 0.12 });
      for (let i = 0; i < 9; i++) g.leaf(m.at(0.27 + r.r(-0.07, 0.07), h0 + 0.2 + r.r(-0.04, 0.09), 0.12 + r.r(-0.05, 0.06)), 0.14, [0, 0.5, 1], vary(r, i % 2 ? S.bl : LEAF, 0.15));
    } else if (a === 'oma') {
      mann(z, q, { pose: 'rumpf', art: 'kleid', c: S.fb, hut: 'haube', haar: hex(0xd8d4cc), beug: 0.2, re: [0.24, 0.98, 0.26], li: [-0.24, 0.98, 0.26], blick: 0.3 });
      klotz(g, e, -0.34, 0.34, h0, h0 + 0.05, 0.05, 0.28, ROT);
      kug(g, q, 0, 1.76, -0.12, 0.06, 0.05, 0.05, hex(0xd8d4cc), 6, 4);
    } else if (a === 'kind') {
      kind(z, q.sub(0, 0.2, 0), 0.86, { pose: 'rumpf', c: S.fa, hut: 'haar', re: [0.4, 1.62, 0.3], li: [-0.24, 0.94, 0.34], schlag: { arm: 're', achse: 'z', hub: (t) => 0.2 * Math.sin(t * 5) * (Math.sin(t * 0.6) > -0.3 ? 1 : 0) } });
    } else {
      mann(z, q, { pose: 'rumpf', art: 'schurze', c: S.fa, hut: 'haube', re: [0.17, 1.08, 0.36], li: [-0.17, 1.08, 0.36], nick: 0.1 });
      g.cyl(e, 0, h0 + 0.14, 0.32, 0.19, 0.19, 0.02, 11, WEISS);
      g.cyl(e, 0, h0 + 0.16, 0.32, 0.15, 0.14, 0.09, 11, hex(0xc8803a));
      for (let i = 0; i < 6; i++) kug(g, e, Math.sin(i * 1.05) * 0.09, h0 + 0.26, 0.32 + Math.cos(i * 1.05) * 0.09, 0.024, 0.02, 0.024, ROT, 5, 3);
    }
    lampe(g, m.at(0, 0.2, 0.4), 2.4);
  }, [0.7, 1.5]),
  zutat('leseecke', 'Stille Stunde', GE, 'boden', [1.7, 1.7], [['Schaukelstuhl', 'stuhl'], ['Leserin', 'lesen'], ['Hängematte', 'matte']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.5);
    if (a === 'stuhl') {
      const q = e.sub(0, 0, 0, 0.3);
      for (const s of [-1, 1]) {
        ast(g, q, [[s * 0.25, 0.13, -0.5, 0.022], [s * 0.25, 0.03, -0.2, 0.026], [s * 0.25, 0.03, 0.2, 0.026], [s * 0.25, 0.13, 0.5, 0.022]], 5, S.wc);
        stab(g, q, [s * 0.25, 0.04, 0.22], [s * 0.25, 0.68, 0.24], 0.024, S.wc);
        stab(g, q, [s * 0.25, 0.04, -0.2], [s * 0.24, 1.25, -0.36], 0.026, S.wc);
        stab(g, q, [s * 0.25, 0.67, 0.28], [s * 0.25, 0.67, -0.26], 0.026, S.wc);
      }
      brett(g, q, -0.26, 0.26, 0.39, 0.43, -0.24, 0.26, S.wc);
      for (let i = 0; i < 4; i++) stab(g, q, [-0.15 + i * 0.1, 0.42, -0.24], [-0.15 + i * 0.1, 1.18, -0.36], 0.014, S.wc, 4);
      brett(g, q, -0.27, 0.27, 1.17, 1.3, -0.39, -0.34, S.wc);
      mann(z, q.sub(0, 0, -0.06), { pose: 'sitz', art: 'kleid', c: S.fb, hut: 'haube', haar: hex(0xd8d4cc), re: [0.12, 1.24, 0.36], li: [-0.12, 1.24, 0.36], nick: 0.3 });
      // strickt, das Knäuel gehört der Katze
      klotz(g, q, -0.1, 0.1, 0.68, 0.9, 0.31, 0.335, S.fa);
      for (const s of [-1, 1]) stab(g, q, [s * 0.15, 0.95, 0.3], [-s * 0.04, 0.89, 0.36], 0.007, WEISS, 3);
      ast(g, q, [[0.05, 0.7, 0.33, 0.005], [0.3, 0.2, 0.5, 0.005], [0.5, 0.05, 0.62, 0.005]], 3, S.fa);
      kug(g, q, 0.52, 0.07, 0.62, 0.08, 0.075, 0.08, S.fa, 7, 5);
      katze(g, q.sub(0.62, 0, 0.32, 0.3), r, 'sitz');
    } else if (a === 'lesen') {
      klotz(g, e, -0.7, 0.7, -0.02, 0.025, -0.5, 0.5, S.fa);
      for (const s of [-1, 1]) klotz(g, e, -0.7, 0.7, 0.024, 0.03, s * 0.4 - 0.03, s * 0.4 + 0.03, GOLD);
      for (const [x, y, c] of [[-0.35, -0.3, S.fb], [-0.12, -0.36, GOLD]]) kug(g, e, x, 0.12, y, 0.2, 0.12, 0.13, c, 8, 4);
      const q = e.sub(-0.2, -0.36, -0.12, 0.35);
      mann(z, q, { pose: 'sitz', art: 'kleid', c: hex(0x6a9ac0), hut: 'haar', re: [0.12, 1.22, 0.4], li: [-0.12, 1.22, 0.4], nick: 0.3 });
      buch(g, kipp(q.sub(0, 0.92, 0.42, Math.PI), -0.5), 0.62);
      for (let i = 0; i < 4; i++) klotz(g, e.sub(0.45, 0, 0.15, i * 0.4), -0.13, 0.13, 0.03 + i * 0.05, 0.075 + i * 0.05, -0.09, 0.09, TUCH[i * 2]);
      becher(g, e, 0.2, 0.03, 0.36, r);
    } else {
      for (const s of [-1, 1]) {
        ast(g, z.f, [[s * 1.0, z.h(s, 0) - 0.2, 0, 0.08], [s * 0.98, 0.8, 0, 0.065], [s * 1.0, 1.6, 0, 0.05]], 7, hex(0x6b5138));
        for (let i = 0; i < 3; i++) stab(g, z.f, [s * 0.98, 1.15, 0], [s * 0.72, 0.85, -0.2 + i * 0.2], 0.01, SEIL, 3);
      }
      const n = 8,
        p = (i, j) => ((t, v) => z.f.p(t * 0.75, 0.85 - (1 - t * t) * 0.42 + v * v * 0.17, v * 0.3))((i / n) * 2 - 1, j / 2 - 1);
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
        const c = i % 2 ? S.fa : WEISS;
        g.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), c, K.solid);
        g.quad(p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), p(i, j), mal(c, 0.75), K.solid);
      }
      {
        // jemand schläft darin, der Hut liegt im Gesicht
        const q = rahm((x, y, w) => z.f.p(-0.62 + (y - 0.05) * 0.72, 0.56 + w + Math.pow((y - 0.95) * 0.75, 2) * 0.35, x));
        mann(z, { ...q, sub: q.sub }, { c: S.fb, hut: 'haar', schlaf: 1, re: [0.12, 1.12, 0.17], li: [-0.12, 1.15, 0.17] });
        g.cyl(rahm((x, y, w) => q.p(x, 1.62 + w, 0.13 + y)), 0, 0, 0, 0.19, 0.19, 0.018, 10, STROH);
        g.cyl(rahm((x, y, w) => q.p(x, 1.62 + w, 0.13 + y)), 0, 0.018, 0, 0.1, 0.08, 0.08, 9, STROH);
      }
    }
  }, [0.7, 1.4]),
  zutat('picknick', 'Picknick', GE, 'boden', [1.7, 1.2], [['Gedeckte Decke', 'decke'], ['Verliebtes Paar', 'paar'], ['Ameisen und Bär', 'baer']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0.15, 0.5),
      n = 6;
    for (let i = 0; i < n; i++) for (let j = 0; j < n - 1; j++) {
      const p = (u, v) => e.p(-0.72 + u * 0.24, 0.022 + 0.008 * Math.sin(u * 2 + v), -0.55 + v * 0.22);
      g.quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j), (i + j) % 2 ? S.fa : WEISS, K.solid, null, 0.3, [0, 1, 0]);
    }
    const k = e.sub(0.38, 0.03, -0.25, -0.3);
    Z.korb(g, k, 0, 0, 0, 0.21, 0.2, r);
    g.arc({ at: (u, v, o) => k.p(u, 0.2 + v, o) }, 0, 0, 0.18, 0.205, 0.05, Math.PI - 0.05, 8, -0.018, 0.018, hex(0xa87d42));
    dreh(g, k, [[0.04, 0.12], [0.045, 0.34], [0.018, 0.42], [0.016, 0.5]], 7, hex(0x2f5a3a), { x: 0.05 });
    ast(g, k, [[-0.1, 0.18, 0.05, 0.03], [-0.14, 0.4, 0.05, 0.035], [-0.15, 0.46, 0.05, 0.01]], 6, hex(0xd6a35c));
    g.cyl(e, 0.0, 0.03, 0.2, 0.14, 0.14, 0.015, 10, WEISS);
    g.arc({ at: (u, v, o) => e.p(u, 0.045 + o, 0.2 + v) }, 0, 0, 0, 0.12, 0.6, 5.6, 8, 0, 0.07, hex(0xe8c04a));
    for (let i = 0; i < 4; i++) kug(g, e, 0.25 + (i % 2) * 0.09, 0.07, 0.18 + ((i / 2) | 0) * 0.09, 0.045, 0.043, 0.045, ROT, 6, 3);
    if (a === 'paar') {
      for (const s of [-1, 1]) {
        const q = e.sub(-0.22 + s * 0.17, -0.38, -0.22, 0.1 - s * 0.12);
        mann(z, q, s < 0 ? { pose: 'sitz', c: S.fb, hut: 'haar', re: [0.2, 1.2, 0.2], li: [-0.26, 1.0, -0.02], blick: 0.7 } : { pose: 'sitz', art: 'kleid', c: hex(0xd87a8a), hut: 'haar', re: [0.22, 1.1, 0.3], li: [-0.16, 1.18, 0.24], blick: -0.7 });
      }
      for (let i = 0; i < 2; i++) becher(g, e, -0.5 + i * 0.12, 0.03, 0.3, r);
    } else if (a === 'baer') {
      const F = hex(0xb88a50),
        q = e.sub(-0.4, 0.02, -0.12, 0.4); // Stoffbär
      kug(g, q, 0, 0.14, 0, 0.13, 0.15, 0.12, F, 8, 5), kug(g, q, 0, 0.36, 0.01, 0.11, 0.1, 0.1, F, 8, 5);
      kug(g, q, 0, 0.34, 0.1, 0.05, 0.04, 0.035, hex(0xe0c898), 6, 4), kug(g, q, 0, 0.35, 0.135, 0.016, 0.012, 0.01, DARK, 5, 3);
      for (const s of [-1, 1]) {
        kug(g, q, s * 0.085, 0.45, 0, 0.04, 0.04, 0.025, F, 6, 4), kug(g, q, s * 0.04, 0.39, 0.095, 0.011, 0.012, 0.008, DARK, 4, 2);
        kug(g, q, s * 0.09, 0.05, 0.13, 0.05, 0.05, 0.09, F, 6, 4), kug(g, q, s * 0.14, 0.2, 0.05, 0.04, 0.09, 0.04, F, 6, 4);
      }
      for (let i = 0; i < 8; i++) {
        const f = e.sub(-0.05 - i * 0.07, 0.035, 0.42 + Math.sin(i) * 0.03, -1.4);
        for (let j = 0; j < 3; j++) kug(g, f, 0, 0.012, -0.018 + j * 0.018, 0.009, 0.009, 0.011, DARK, 4, 2);
        if (i % 2) klotz(g, f, -0.018, 0.018, 0.022, 0.034, -0.015, 0.012, hex(0xe8c04a));
      }
    } else {
      becher(g, e, -0.35, 0.03, 0.22, r), becher(g, e, -0.2, 0.03, -0.35, r);
      Z.busch(g, e.p(-0.4, 0.27, -0.1), 0.1, r, { n: 9, b: 9, cs: [S.bl, S.bl2, WEISS], s: 0.12 });
      dreh(g, e, [[0.04, 0.03], [0.07, 0.1], [0.045, 0.2], [0.055, 0.22]], 8, hex(0x6a9ab8), { x: -0.4, z: -0.1 });
      L.maus(g, auf(z, 0.72, 0.5, -2.3, 0.04), r, 1.2);
    }
  }, [0.7, 1.4]),
  zutat('baumbank', 'Baum mit Bank', GE, 'boden', [2.0, 3.0], [['Apfelblüte', 'bluete'], ['Voller Äpfel', 'apfel'], ['Herbstgold', 'gold'], ['Kahl mit Schnee', 'kahl']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.7),
      h = 2.05;
    // sechs Bänke im Ring
    for (let i = 0; i < 6; i++) {
      const q = e.sub(0, 0, 0, i * 1.0472),
        m = boxMap(q);
      holz(g, () => g.hex8([m.at(-0.24, 0.4, 0.4), m.at(0.24, 0.4, 0.4), m.at(0.42, 0.4, 0.72), m.at(-0.42, 0.4, 0.72), m.at(-0.24, 0.45, 0.4), m.at(0.24, 0.45, 0.4), m.at(0.42, 0.45, 0.72), m.at(-0.42, 0.45, 0.72)], vary(r, S.wc, 0.1)));
      brett(g, e.sub(0, 0, 0, i * 1.0472 + 0.52), -0.03, 0.03, -0.25, 0.4, 0.62, 0.7, S.tc);
    }
    if (a === 'kahl') {
      const R = hex(0x5a4a3c);
      ast(g, e, [[0, -0.15, 0, 0.2], [0.02, 0.6, 0, 0.13], [-0.03, 1.4, 0.02, 0.1], [0.02, 1.9, 0, 0.06]], 8, R);
      for (let i = 0; i < 9; i++) {
        const b = i * 2.4,
          y = 1.05 + i * 0.1,
          p = [Math.sin(b) * (0.75 - i * 0.04), y + 0.65, Math.cos(b) * (0.75 - i * 0.04)];
        ast(g, e, [[0, y, 0, 0.05], [p[0] * 0.6, y + 0.3, p[2] * 0.6, 0.03], [...p, 0.006]], 5, R);
        ast(g, e, [[p[0] * 0.6, y + 0.3, p[2] * 0.6, 0.02], [p[0] * 1.15, y + 0.4, p[2] * 0.8, 0.004]], 4, R);
        ast(g, e, [[p[0] * 0.25, y + 0.17, p[2] * 0.25, 0.03, 0.012], [p[0] * 0.6, y + 0.34, p[2] * 0.6, 0.035, 0.015], [p[0] * 0.9, y + 0.6, p[2] * 0.9, 0.01]], 5, SCHNEE);
      }
      for (let i = 0; i < 6; i++) kug(g, e.sub(0, 0, 0, i * 1.0472), 0, 0.46, 0.56, 0.3, 0.035, 0.12, SCHNEE, 8, 3);
      kug(g, e, 0, 0.0, 0, 0.42, 0.12, 0.42, SCHNEE, 9, 3);
      return;
    }
    baum(z, e, h, a === 'bluete' ? (i) => (i % 3 ? hex(0xf6d4dc) : hex(0x9ac070)) : a === 'gold' ? (i) => HERBST[i % 4] : LEAF, 0.85, { n: 170 });
    if (a === 'apfel') g.qk = REG.saison; // im Winter sind sie gepflückt
    if (a === 'apfel') for (let i = 0; i < 15; i++) {
      const b = i * 2.4,
        y = 0.4 - (i / 15) * 1.1,
        q = Math.sqrt(Math.max(0.1, 1 - y * y));
      kug(g, e, Math.sin(b) * q * 0.86, h + y * 0.62, Math.cos(b) * q * 0.86, 0.06, 0.058, 0.06, ROT, 6, 4, K.cloth);
    }
    else for (let i = 0; i < 14; i++) g.leaf(auf(z, r.r(-0.9, 0.9), r.r(-0.9, 0.9), 0, 0.02).p(0, 0.02, 0), 0.12, [0, 1, 0], a === 'gold' ? HERBST[i % 4] : hex(0xf6d4dc), K.solid);
    g.qk = 0;
    if (a === 'gold') katze(g, e.sub(0.32, 0.45, 0.45, 0.6), r, 'schlaf');
  }, [0.6, 1.5]),
  zutat('wichtel', 'Kleine Wunder', GE, 'boden', [1.1, 1.1], [['Wichtel mit Haus', 'haus'], ['Wunschbaum', 'wunsch'], ['Steintürmchen', 'stein'], ['Flaschenpost', 'post']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.35);
    if (a === 'haus') {
      const q = e.sub(-0.15, 0, -0.1);
      ast(g, q, [[0, -0.05, 0, 0.27], [0, 0.25, 0, 0.2], [0, 0.5, 0, 0.19]], 10, () => vary(r, hex(0x7a6048), 0.1));
      dreh(g, q, [[0.32, 0.46], [0.2, 0.68], [0.05, 0.9], [0, 0.93]], 11, () => vary(r, ROT, 0.1));
      stab(g, q, [0.14, 0.6, 0], [0.16, 0.9, 0], 0.035, S.sc, 6);
      const m = { at: (u, v, o) => q.p(u, v, 0.225 + o - v * 0.1) };
      holz(g, () => (g.hx(m, -0.075, 0.075, 0, 0.17, -0.02, 0.03, S.pt), g.arc(m, 0, 0.17, 0, 0.075, 0, Math.PI, 5, -0.02, 0.03, S.pt)));
      kug(g, q, 0.045, 0.1, 0.25, 0.011, 0.011, 0.011, GOLD, 4, 2);
      g.arc({ at: (u, v, o) => q.p(u, 0.37 + v, 0.17 + o) }, 0, 0, 0, 0.05, 0, TAU, 8, 0, 0.03, LICHT, K.glow);
      lampe(g, q.p(0, 0.3, 0.4), 1.6);
      for (const [x, y, b, s, c] of [[0.3, 0.2, -0.3, 0.3, S.fa], [0.12, 0.42, 0.2, 0.26, S.fb]]) {
        const f = gross(auf(z, x, y, b, 0.06), s);
        mann(z, f, { c, hut: 'spitz', hc: ROT, bart: 1, haar: WEISS, dick: 1.25, re: x > 0.2 ? [0.4, 1.4, 0.2] : [0.2, 1.05, 0.3], li: [-0.28, 1.0, 0.16] });
      }
    } else if (a === 'wunsch') {
      ast(g, e, [[0, -0.1, 0, 0.09], [0.03, 0.4, 0, 0.06], [-0.02, 0.75, 0.02, 0.05]], 7, hex(0x6b5138));
      for (let i = 0; i < 8; i++) {
        const b = i * 2.4,
          p = [Math.sin(b) * 0.42, 0.85 + (i % 3) * 0.16, Math.cos(b) * 0.42];
        ast(g, e, [[0, 0.5 + i * 0.03, 0, 0.03], [p[0] * 0.5, 0.75, p[2] * 0.5, 0.02], [...p, 0.006]], 4, hex(0x6b5138));
        for (let j = 0; j < 4; j++) g.leaf(e.p(p[0] * (0.6 + j * 0.13), p[1] - 0.05 + j * 0.02, p[2] * (0.6 + j * 0.13)), 0.13, [Math.sin(b), 1, Math.cos(b)], vary(r, LEAF, 0.25));
        const c = BUNT[i % 6];
        g.quad(e.p(p[0] - 0.02, p[1], p[2]), e.p(p[0] - 0.02, p[1] - 0.26, p[2]), e.p(p[0] + 0.02, p[1] - 0.26, p[2]), e.p(p[0] + 0.02, p[1], p[2]), c, K.solid, null, 0.3, [Math.sin(b), 0, Math.cos(b)]);
        klotz(g, e.sub(p[0] * 0.8, p[1] - 0.2, p[2] * 0.8, b), -0.035, 0.035, 0, 0.09, -0.003, 0.003, PAPIER);
      }
    } else if (a === 'stein') {
      steinig(g, () => {
        for (const [x, y, n, s] of [[-0.18, 0, 6, 1], [0.24, 0.12, 5, 0.75], [0.0, 0.38, 3, 0.6]]) {
          const q = auf(z, x, y, 0, 0.1);
          let v = -0.03;
          for (let i = 0; i < n; i++) {
            const R = s * (0.21 - i * 0.026),
              t = s * r.r(0.055, 0.075);
            g.sphere(q.p(r.r(-0.02, 0.02), v + t, r.r(-0.02, 0.02)), R, t, R * 0.85, stoneC(r, S.sc, 0.5), 0, 8, 4);
            v += t * 1.9;
          }
        }
      });
      for (let i = 0; i < 9; i++) g.leaf(auf(z, r.r(-0.4, 0.4), r.r(-0.2, 0.5), 0, 0.03).p(0, 0.05, 0), 0.15, [0, 1, 0], vary(r, LEAF, 0.25));
    } else {
      dreh(g, e, [[0.42, -0.05], [0.35, 0.04], [0, 0.09]], 11, hex(0xe0c890), { falt: 0.06 });
      const q = kipp(neige(e.sub(-0.05, 0.12, 0, 0.6), -1.1), 0.2);
      dreh(g, q, [[0.09, -0.12], [0.1, -0.08], [0.1, 0.18], [0.035, 0.3], [0.035, 0.42], [0.045, 0.43]], 9, hex(0x7ac0a8));
      g.cyl(q, 0, 0.42, 0, 0.03, 0.035, 0.07, 7, hex(0xb07a4a));
      stab(g, q, [0, -0.06, 0.1], [0, 0.2, 0.1], 0.03, PAPIER, 6);
      g.cyl(q, 0, 0.05, 0.1, 0.034, 0.034, 0.03, 7, ROT, 0, false);
      const k = e.sub(0.28, 0.05, 0.18);
      for (let i = 0; i < 5; i++) ast(g, k, [[0, 0.03, 0, 0.04, 0.02], [Math.sin(i * 1.257) * 0.08, 0.025, Math.cos(i * 1.257) * 0.08, 0.025, 0.015], [Math.sin(i * 1.257) * 0.14, 0.015, Math.cos(i * 1.257) * 0.14, 0.006]], 4, hex(0xd8783a));
      kug(g, e, -0.25, 0.08, 0.22, 0.06, 0.03, 0.05, hex(0xf0dcd0), 7, 4);
    }
  }, [0.6, 1.8]),
  zutat('wasserspiel', 'Vogelbad', GE, 'boden', [1.1, 1.1], [['Mit badenden Vögeln', 'vogel'], ['Papierschiffe', 'schiff'], ['Bottich mit Enten', 'ente']], (z) => {
    const { g, r, S, a } = z,
      e = auf(z, 0, 0, 0, 0.35),
      W = hex(0x6ab0c0);
    if (a === 'vogel') {
      steinig(g, () => {
        g.cyl(e, 0, -0.12, 0, 0.22, 0.18, 0.2, 9, S.lt);
        dreh(g, e, [[0.09, 0.08], [0.07, 0.5], [0.11, 0.6], [0.36, 0.72], [0.38, 0.79], [0.32, 0.78], [0.2, 0.7]], 13, () => vary(r, S.lt, 0.05));
      });
      g.cyl(e, 0, 0.73, 0, 0.32, 0.32, 0.015, 12, W);
      for (let i = 0; i < 4; i++) {
        const b = i * 1.7 + 0.4,
          q = e.sub(Math.sin(b) * (i ? 0.34 : 0.08), i ? 0.78 : 0.72, Math.cos(b) * (i ? 0.34 : 0.08), b + Math.PI),
          c = [hex(0x4a7ab0), hex(0xc8502e), hex(0x8a6a4a), hex(0xe0b83a)][i];
        ast(g, q, [[0, 0.06, -0.15, 0.012, 0.005], [0, 0.06, -0.05, 0.035], [0, 0.07, 0.03, 0.047], [0, 0.13, 0.05, 0.036], [0, 0.135, 0.1, 0.004]], 6, c);
        for (const s of [-1, 1]) i ? kug(g, q, s * 0.04, 0.07, -0.02, 0.012, 0.03, 0.055, mal(c, 0.75), 5, 3) : ast(g, q, [[s * 0.03, 0.08, 0, 0.025, 0.012], [s * 0.13, 0.15, -0.03, 0.03, 0.006], [s * 0.17, 0.17, -0.08, 0.004]], 4, mal(c, 0.75));
      }
      for (let i = 0; i < 6; i++) kug(g, e, Math.sin(i * 1.05) * 0.18, 0.84 + (i % 2) * 0.07, 0.02 + Math.cos(i * 1.05) * 0.16, 0.013, 0.018, 0.013, hex(0xd0ecf2), 4, 3);
    } else {
      g.mk = T.M.wood;
      for (let i = 0; i < 13; i++) {
        const p = (t, R, y) => e.p(Math.sin(t) * R, y, Math.cos(t) * R),
          b = i * 0.4833;
        g.hex8([p(b + 0.01, 0.37, -0.05), p(b + 0.47, 0.37, -0.05), p(b + 0.47, 0.42, 0.34), p(b + 0.01, 0.42, 0.34), p(b + 0.01, 0.42, -0.05), p(b + 0.47, 0.42, -0.05), p(b + 0.47, 0.47, 0.34), p(b + 0.01, 0.47, 0.34)], vary(r, S.wc, 0.12));
      }
      g.mk = 0;
      for (const y of [0.05, 0.24]) g.cyl(e, 0, y, 0, 0.433 + y * 0.12, 0.437 + y * 0.12, 0.04, 13, IRON, 0, false);
      g.cyl(e, 0, 0.25, 0, 0.41, 0.41, 0.02, 12, W);
      if (a === 'schiff') {
        for (let i = 0; i < 3; i++) {
          const q = e.sub(Math.sin(i * 2.1) * 0.22, 0.27, Math.cos(i * 2.1) * 0.2, i * 1.9 + 0.5),
            c = [PAPIER, hex(0xe88a7a), hex(0x8ab8d8)][i];
          for (const s of [-1, 1]) g.hex8([q.p(s * 0.035, 0, -0.08), q.p(s * 0.035, 0, 0.08), q.p(s * 0.075, 0.075, 0.16), q.p(s * 0.075, 0.075, -0.16), q.p(s * 0.025, 0, -0.08), q.p(s * 0.025, 0, 0.08), q.p(s * 0.06, 0.075, 0.15), q.p(s * 0.06, 0.075, -0.15)], c);
          for (const s of [-1, 1]) g.quad(q.p(s * 0.01, 0.02, -0.09), q.p(s * 0.01, 0.02, 0.09), q.p(0, 0.19, 0), q.p(0, 0.19, 0), mal(c, 0.95), K.solid, null, 0.3, [s, 0.2, 0]);
        }
        kind(z, auf(z, -0.45, -0.52, 0.72, 0.12), 0.6, { pose: 'steh', c: S.fa, hut: 'haar', beug: 0.45, re: [0.14, 0.98, 0.5], li: [-0.14, 0.98, 0.5] });
      } else for (let i = 0; i < 4; i++) ente(g, e.sub(Math.sin(i * 1.57 + 0.4) * 0.22, 0.21, Math.cos(i * 1.57 + 0.4) * 0.22, i * 1.57 + 2), r, i ? 0.55 : 0.9, i ? 'kueken' : 'weiss');
    }
  }, [0.6, 1.7]),
  zutat('dachleute', 'Leute auf dem First', GS, 'first', [1.0, 1.8], [['Schornsteinfeger', 'feger'], ['Geigerin', 'geige'], ['Kind mit Fernrohr', 'fernrohr'], ['Nachtwächter schläft', 'schlaf']], (z) => {
    const { g, r, S, a } = z,
      n = Math.min(1.3, z.neig || 0.8),
      e = z.f.sub(0, 0, 0),
      // rittlings: die Beine liegen auf beiden Dachseiten
      q = e.sub(0, 0.02, 0, 0),
      bein = (c) => {
        for (const s of [-1, 1]) {
          ast(g, q, [[0, 0.1, s * 0.05, 0.11], [0.12, 0.12 - 0.22 * Math.tan(n) * 0.6, s * 0.3, 0.075], [0.08, 0.1 - 0.5 * Math.tan(n) * 0.95, s * 0.52, 0.055]], 6, c);
          kug(g, q, 0.14, 0.12 - 0.5 * Math.tan(n) * 0.95, s * 0.54, 0.12, 0.05, 0.055, hex(0x3a2a20), 6, 3);
        }
      },
      k = q.sub(0, -0.78, 0, Math.PI / 2),
      leute = (o) => mann(z, k, { pose: 'rumpf', ...o });
    bein(a === 'feger' ? hex(0x2a2826) : hex(0x4a4a52));
    if (a === 'feger') {
      leute({ c: hex(0x2a2826), haut: hex(0xb88a68), hut: 'haar', re: [0.3, 1.35, 0.22], li: [-0.25, 0.95, 0.15] });
      g.cyl(k, 0, 1.7, 0, 0.15, 0.15, 0.02, 10, DARK);
      g.cyl(k, 0, 1.71, 0, 0.1, 0.11, 0.2, 10, DARK);
      stab(g, k, [0.3, 0.75, 0.24], [0.3, 2.15, 0.2], 0.014, S.wc);
      for (let i = 0; i < 12; i++) stab(g, k, [0.3, 2.12, 0.2], [0.3 + Math.sin(i * 0.52) * 0.16, 2.14 + (i % 3) * 0.03, 0.2 + Math.cos(i * 0.52) * 0.16], 0.008, DARK, 3);
      g.arc(boxMap(k.sub(0, 1.2, 0.13)), 0, 0, 0.1, 0.14, 0, TAU, 9, 0, 0.03, SEIL);
    } else if (a === 'geige') {
      leute({ art: 'kleid', c: S.fa, hut: 'haar', li: [-0.3, 1.42, 0.3], re: [0.1, 1.42, 0.3], blick: -0.25, schlag: { arm: 're', achse: 'y', hub: (t) => 0.25 * Math.sin(t * 2.8), was: (g, p) => stab(g, p, [0.2, 0.0, 0.04], [-0.35, 0.12, 0.04], 0.007, S.wc, 3) } });
      ast(g, k, [[-0.07, 1.46, 0.13, 0.05, 0.03], [-0.12, 1.46, 0.18, 0.06, 0.03], [-0.17, 1.46, 0.23, 0.04, 0.025], [-0.22, 1.46, 0.28, 0.055, 0.03], [-0.26, 1.46, 0.31, 0.03, 0.025]], 7, hex(0xa85a2a));
      stab(g, k, [-0.24, 1.47, 0.3], [-0.42, 1.5, 0.46], 0.013, DARK);
    } else if (a === 'fernrohr') {
      leute({ c: S.fb, hut: 'haar', re: [0.1, 1.55, 0.3], li: [-0.08, 1.6, 0.42] });
      ast(g, k, [[0.03, 1.63, 0.12, 0.022], [0.03, 1.66, 0.3, 0.026], [0.03, 1.66, 0.31, 0.034], [0.03, 1.69, 0.52, 0.038]], 7, (i) => (i ? GOLD : LEDER));
      katze(g, q.sub(-0.5, 0.02, 0, 1.4), r, 'sitz');
    } else {
      leute({ c: hex(0x4a4030), hut: 'eisenhut', schlaf: 1, bart: 1, nick: 0.5, re: [0.22, 0.98, 0.26], li: [-0.12, 1.0, 0.26] });
      stab(g, k, [0.22, 0.7, 0.28], [0.26, 2.0, 0.22], 0.018, S.wc);
      T.hlaterne(g, k.p(0.26, 1.78, 0.3), r, 0.7, 3);
    }
  }, [0.7, 1.3]),
];
