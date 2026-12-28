// Eigene Umbauten: was auf einem gepflasterten Hof, unter einem Anbau oder auf einer Dachterrasse steht, und die Höfe selbst.
import * as U from './umbau-art-teile.js';
import * as GT from './gilde-teile.js';
import * as WT from './werk-teile.js';
import * as HT from './hof-teile.js';
import * as KT from './kapelle-teile.js';
import * as ZI from './zierde-teile.js';
import * as GL from './gelehrt-teile.js';
import * as B2 from './build2.js';
import { auf } from './harbor-ground.js';
import { lauf, vorn, schuten } from './speicher-plan.js';
const { M, P, PAL, RT, TAU, WL, boxMap, wallMap, rectSides, roundMap, hex, vary, lerp, clamp, hyp, mixc, stoneC, Frame, TUCH, stueck, boden, leuchte } = U,
  { IRON, GOLD } = P,
  BLUME = [hex(0xd8392f), hex(0xe87ba0), hex(0xf2c230), hex(0xf3efe6), hex(0x8a5cc4)],
  LEIN = hex(0xf0e8d2);
const w3 = (l, i) => l[((i % l.length) + l.length) % l.length],
  bei = (n, b, fn) => {
    for (let i = 0; i < n; i++) fn(n > 1 ? (i / (n - 1) - 0.5) * b : 0, i);
  },
  mensch = (z, f, o = {}) => GT.person(z.g, f, z.r, o),
  // Tuch oder Fell über einer Stange
  haengt = (z, a, b, l, c) => WT.bahn(z.g, a, b, l, c, z.r, { bausch: 0.06 });
// Jeder Inhalt füllt b mal t vor f (Ursprung hinten in der Mitte, +z nach vorn). zu: unter einem Dach
export const INHALT = {
  amboss(z, f, b, t) {
    const e = f.sub(b * 0.08, 0, t * 0.55);
    stueck(z, 'werkzeug', 'Amboss', e, { g: 1.35 });
    mensch(z, e.sub(0.1, 0, -0.85), { re: [0.36, 1.45, 0.34], li: [-0.1, 1.0, 0.42] });
    WT.bottich(z.g, f.sub(-b * 0.32, 0, t * 0.68), 0.42, 0.55, z.r, hex(0x5d8290));
    stueck(z, 'werkzeug', 'Schleifstein', f.sub(b * 0.36, 0, t * 0.35), { s: 2 });
    if (b > 3.6) stueck(z, 'holzstoss', 'Gestapelt', f.sub(-b * 0.32, 0, 0.45));
  },
  esse(z, f, b, t) {
    const { g, S } = z,
      e = f.sub(-b * 0.22, 0, 0.55);
    g.mk = M.stone;
    for (let i = 0; i < 3; i++) g.box(e, 0, i * 0.29, 0, 1.5 - i * 0.02, 0.285, 1.1, stoneC(z.r, S.sc, 0.5));
    g.mk = M.box;
    g.box(e, 0, 0.86, 0, 1.2, 0.05, 0.8, hex(0x2a2020));
    GT.flammen(g, e.p(0, 0.92, 0), 0.8, 0.34, 9, z.r, 0.2);
    g.out.fire.push([...e.p(0, 0.95, 0.05), 0]);
    U.licht(z, e.p(0, 1.3, 1), 5);
    // Balg an der Seite
    const q = f.sub(-b * 0.22 + 1.2, 0.62, 0.5, Math.PI / 2);
    g.mk = M.wood;
    for (const y of [0, 0.42]) g.hex8([q.p(-0.32, y, -0.1), q.p(0.32, y, -0.1), q.p(0.08, 0.2, 0.75), q.p(-0.08, 0.2, 0.75), q.p(-0.32, y + 0.05, -0.1), q.p(0.32, y + 0.05, -0.1), q.p(0.08, 0.25, 0.75), q.p(-0.08, 0.25, 0.75)], S.wc);
    g.mk = M.box;
    for (let i = 0; i < 4; i++) g.box(q, 0, 0.06 + i * 0.09, 0.02, 0.5 - (i % 2) * 0.08, 0.085, 0.36, vary(z.r, hex(0x7a4a2c), 0.1));
    INHALT.amboss(z, f.sub(b * 0.16, 0, t * 0.12), Math.min(b * 0.6, 2.6), t * 0.85);
  },
  tanz(z, f, b, t) {
    for (const x of [-1, 1]) for (const y of [0.25, t - 0.25]) {
      const e = f.sub(x * (b / 2 - 0.25), 0, y);
      U.staender(z, e, 0, 0, 0.05, 2.7, 0.13);
      z.g.sphere(e.p(0, 2.78, 0), 0.09, 0.09, 0.09, GOLD, 0, 6, 4);
    }
    const p = (x, y) => f.p(x * (b / 2 - 0.25), 2.6, y ? t - 0.25 : 0.25);
    for (const [a, e] of [[p(-1, 0), p(-1, 1)], [p(-1, 1), p(1, 1)], [p(1, 1), p(1, 0)], [p(-1, 0), p(1, 1)], [p(1, 0), p(-1, 1)]]) B2.bunting(z.g, a, e, z.r, [z.S.fa, z.S.fb, LEIN]);
    for (const s of [-1, 1]) mensch(z, f.sub(s * 0.34, 0, t * 0.52, (-s * Math.PI) / 2), { re: [0.2, 1.3, 0.38], li: [-0.2, 1.15, 0.36], art: 'kleid', c: s > 0 ? z.S.fa : z.S.fb });
    // Spielmann auf der Kiste
    const e = f.sub(-b * 0.3, 0, 0.6, 0.4);
    z.g.mk = M.wood;
    z.g.box(e, 0, 0, 0, 0.8, 0.3, 0.7, z.S.wc);
    z.g.mk = M.box;
    const q = e.sub(0, 0.3, 0);
    mensch(z, q, { re: [0.12, 1.15, 0.3], li: [-0.34, 1.3, 0.24], art: 'spiel' });
    z.g.sphere(q.p(-0.02, 1.18, 0.26), 0.17, 0.22, 0.08, hex(0x9a5a28), 0, 8, 6);
    z.g.tube(q.p(-0.08, 1.24, 0.27), q.p(-0.42, 1.42, 0.27), 0.03, hex(0x4a2c1a), 4);
    leuchte(z, p(1, 1), 3.4);
    leuchte(z, p(-1, 1), 3.4);
  },
  tische(z, f, b, t, zu) {
    const n = Math.max(1, Math.round(b / 2.6)),
      k = t > 3.8 ? 2 : 1;
    for (let j = 0; j < k; j++) bei(n, b - b / n, (x) => GT.tafel(z.g, f.sub(x, 0, (t * (j + 0.5)) / k + 0.1), Math.min(2, b / n - 0.5), z.r));
    if (!zu && b > 3.2) {
      const e = f.sub(b / 2 - 0.5, 0, t - 0.5);
      stueck(z, 'laternenpfahl', 'Drei Lichter', e);
    }
    mensch(z, f.sub(-b / 2 + 0.45, 0, t * 0.28, 0.7), { re: [0.3, 1.2, 0.3], art: 'schurze' });
  },
  linde(z, f, b, t) {
    const e = f.sub(0, 0, t / 2);
    KT.baum(z.g, e.sub(0, 0, 0), z.r, 2.5, Math.min(1.7, b * 0.4), 'linde', 320);
    HT.rundbank(z.g, e, z.r, 0.8);
  },
  biergarten(z, f, b, t) {
    INHALT.tische(z, f.sub(-0.1, 0, t * 0.42), b, t * 0.55);
    KT.baum(z.g, f.sub(b * 0.24, 0, t * 0.22), z.r, 2.6, 1.35, 'linde', 260);
    GT.fasslager(z.g, f.sub(-b * 0.26, 0, 0.5), 1.5, z.r, { k: 0.85 });
  },
  kraeuter(z, f, b, t) {
    const n = Math.max(2, Math.round(b / 1.5)),
      k = Math.max(1, Math.round(t / 1.5));
    for (let j = 0; j < k; j++) bei(n, b - b / n, (x, i) => (i + j * 2) % 5 === 4 ? stueck(z, 'kuebel', 'Buchskugel', f.sub(x, 0, (t * (j + 0.5)) / k)) : B2.herbBed(z.g, f.sub(x, 0, (t * (j + 0.5)) / k), b / n - 0.4, Math.min(1.2, t / k - 0.35), z.R(5, i, j), z.S, 1));
  },
  gemuese: (z, f, b, t) => bei(Math.max(1, Math.round(b / 2.1)), b - b / Math.max(1, Math.round(b / 2.1)), (x, i) => stueck(z, 'hochbeet', w3(['Gemüse', 'Tomaten', 'Kräuter'], i + z.sd), f.sub(x, 0, t / 2), { s: i })),
  blumen: (z, f, b, t) => bei(Math.max(2, Math.round(b / 1.1)), b - 0.9, (x, i) => stueck(z, 'kuebel', w3(['Rosenstamm', 'Blumen', 'Zitronenbaum', 'Töpfe'], i), f.sub(x, 0, t * (i % 2 ? 0.35 : 0.65)), { s: i })),
  faesser(z, f, b, t) {
    GT.fasslager(z.g, f.sub(0, 0, 0.5), Math.min(b - 0.3, 4), z.r, { k: 1.05 });
    if (t > 2) {
      GT.fass(z.g, f.sub(-b * 0.34, 0, t * 0.7), z.r);
      GT.fass(z.g, f.sub(-b * 0.34 + 0.72, 0, t * 0.75), z.r, 0.9);
      mensch(z, f.sub(b * 0.2, 0, t * 0.72, -0.5), { re: [0.26, 0.9, 0.32], li: [-0.26, 0.9, 0.32] });
    }
  },
  mehl(z, f, b, t) {
    stueck(z, 'saecke', 'Offenes Mehl', f.sub(b * 0.24, 0, t * 0.62), { g: 1.15 });
    stueck(z, 'saecke', 'Haufen', f.sub(-b * 0.26, 0, 0.6), { g: 1.3, s: 2 });
    stueck(z, 'karren', 'Handwagen', f.sub(-b * 0.18, 0, t * 0.75, 0.5), { s: 3 });
    mensch(z, f.sub(b * 0.02, 0, t * 0.4), { re: [0.22, 1.42, -0.02], li: [-0.24, 1.42, -0.02] });
    z.g.sphere(f.p(b * 0.02, 1.62, t * 0.4 - 0.22), 0.4, 0.17, 0.19, hex(0xd8c9a2), 0, 9, 6);
  },
  heu(z, f, b, t) {
    HT.heuhaufen(z.g, f.sub(-b * 0.2, 0, t * 0.45), z.r);
    HT.gabel(z.g, f.sub(b * 0.12, 0, t * 0.55), z.r);
    stueck(z, 'heu', 'Ballen', f.sub(b * 0.32, 0, 0.6));
    if (t > 2.4) stueck(z, 'huehner', 'Mit Küken', f.sub(b * 0.25, 0, t * 0.75));
  },
  holz(z, f, b, t) {
    GT.holzstoss(z.g, f.sub(-b * 0.02, 0, 0.3), b - 0.5, 1.25, z.r);
    stueck(z, 'holzstoss', 'Hackklotz', f.sub(b * 0.2, 0, t * 0.68));
    mensch(z, f.sub(-b * 0.18, 0, t * 0.62, 0.9), { re: [0.12, 1.9, 0.12], li: [-0.12, 1.8, 0.12] });
  },
  staemme(z, f, b, t) {
    WT.stammlager(z.g, f.sub(0, 0, t * 0.4), Math.min(b - 0.4, 4.4), Math.min(1.7, t * 0.55), z.r, 3);
    if (t > 2.6) mensch(z, f.sub(b * 0.28, 0, t * 0.8, 2.6));
  },
  bretter(z, f, b, t) {
    WT.bretter(z.g, f.sub(-b * 0.12, 0, t * 0.32), Math.min(b * 0.7, 3.4), 0.9, 0.7, z.r);
    WT.werkbank(z.g, f.sub(b * 0.12, 0, t * 0.74), 1.7, z.r, z.S);
    mensch(z, f.sub(b * 0.12 - 0.3, 0, t * 0.74 + 0.6, Math.PI), { re: [0.2, 1.0, 0.4], li: [-0.24, 1.0, 0.36] });
  },
  werkbank(z, f, b, t) {
    WT.werkbank(z.g, f.sub(-b * 0.08, 0, t * 0.5), Math.min(2, b - 0.8), z.r, z.S);
    mensch(z, f.sub(-b * 0.1, 0, t * 0.5 - 0.55), { re: [0.24, 1.0, 0.36], li: [-0.2, 1.0, 0.36] });
    stueck(z, 'kiste', 'Offene Kiste', f.sub(b * 0.34, 0, t * 0.65));
  },
  toepfe(z, f, b, t) {
    WT.regal(z.g, wallMap(f, -b / 2 + 0.25, 0.45, b / 2 - 0.25, 0.45, 0), 0, b - 0.5, 1.6, z.r, z.S, { fach: 3 });
    const e = f.sub(b * 0.05, 0, t * 0.68);
    // Töpferscheibe
    z.g.mk = M.wood;
    z.g.cyl(e, 0, 0.08, 0, 0.42, 0.42, 0.09, 12, z.S.wc);
    z.g.cyl(e, 0, 0, 0, 0.06, 0.06, 0.72, 6, z.S.tc);
    z.g.cyl(e, 0, 0.72, 0, 0.24, 0.24, 0.05, 12, z.S.wc);
    z.g.mk = M.box;
    WT.gefaess(z.g, e, 0, 0.77, 0, 0.42, z.r, { k: 'vase', c: hex(0xa8644a) });
    mensch(z, e.sub(0, -0.1, -0.52), { re: [0.17, 1.12, 0.45], li: [-0.17, 1.12, 0.45] });
  },
  tuch(z, f, b, t) {
    const c = [z.S.fa, z.S.fb, w3(TUCH, z.sd + 5), LEIN],
      n = Math.max(2, Math.round(b / 1));
    for (const y of [0.35, t - 0.35]) {
      for (const x of [-1, 1]) U.staender(z, f, x * (b / 2 - 0.2), y, 0.05, 2.5, 0.13);
      z.g.tube(f.p(-b / 2 + 0.05, 2.45, y), f.p(b / 2 - 0.05, 2.45, y), 0.045, z.S.tc, 5);
      for (let i = 0; i < n; i++) {
        const x = lerp(-b / 2 + 0.35, b / 2 - 0.35, i / n);
        haengt(z, f.p(x, 2.45, y), f.p(x + (b - 0.7) / n - 0.12, 2.45, y), z.r.r(1.5, 2), w3(c, i + (y > 1 ? 2 : 0)));
      }
    }
  },
  bottiche(z, f, b, t) {
    const n = Math.max(2, Math.round(b / 1.5));
    bei(n, b - 1.3, (x, i) => {
      const e = f.sub(x, 0, t * (0.42 + (i % 2) * 0.2));
      WT.bottich(z.g, e, 0.56, 0.72, z.R(6, i), w3([z.S.fa, z.S.fb, w3(TUCH, i + 4)], i));
    });
    mensch(z, f.sub(0, 0, t * 0.2), { re: [0.3, 1.2, 0.42], li: [-0.05, 1.35, 0.36] });
    z.g.tube(f.p(0.3, 1.45, t * 0.2 + 0.35), f.p(0.36, 0.55, t * 0.2 + 0.75), 0.03, z.S.tc, 5);
  },
  haeute(z, f, b, t) {
    bei(Math.max(1, Math.round(b / 1.8)), b - 1.7, (x, i) => WT.fellrahmen(z.g, f.sub(x, 0, t * (0.35 + 0.2 * (i % 2)), 0.15 - 0.3 * (i % 2)), 1.35, 1.8, z.R(7, i)));
    WT.bottich(z.g, f.sub(b * 0.34, 0, t * 0.76), 0.45, 0.6, z.r, hex(0x6b4a30));
  },
  fische(z, f, b, t) {
    for (const x of [-1, 1]) for (const e of [-0.35, 0.35]) z.g.tube(f.p(x * (b / 2 - 0.3), 0, t * 0.4 + e), f.p(x * (b / 2 - 0.3), 2.1, t * 0.4 - e * 0.15), 0.05, z.S.tc, 5);
    for (const y of [1.35, 2]) {
      z.g.tube(f.p(-b / 2 + 0.1, y, t * 0.4), f.p(b / 2 - 0.1, y, t * 0.4), 0.035, z.S.tc, 5);
      const n = Math.round((b - 0.8) / 0.24);
      for (let i = 0; i < n; i++) {
        const p = f.p(lerp(-b / 2 + 0.45, b / 2 - 0.45, i / (n - 1)), y, t * 0.4),
          c = vary(z.r, w3([hex(0xb9c4c8), hex(0xd1a35a), hex(0x9aa9b0)], i), 0.12);
        z.g.sphere([p[0], p[1] - 0.24, p[2]], 0.05, 0.17, 0.09, c, 0, 6, 5);
        z.g.box(new Frame(p[0], p[1] - 0.48, p[2], f.r), 0, 0, 0, 0.03, 0.1, 0.14, c);
      }
    }
    stueck(z, 'brotkorb', 'Drei Körbe', f.sub(b * 0.2, 0, t * 0.78));
  },
  netze(z, f, b, t) {
    B2.net(z.g, f.sub(-b * 0.2, 0, t * 0.4), Math.min(1.2, b * 0.3), z.r);
    stueck(z, 'fass', 'Stapel', f.sub(b * 0.3, 0, t * 0.4));
    mensch(z, f.sub(0, 0, t * 0.7, 0.4), { re: [0.18, 1.05, 0.34], li: [-0.18, 1.0, 0.34] });
  },
  boot(z, f, b, t) {
    const { g } = z,
      e = f.sub(0, 0.42, t * 0.52),
      L = Math.min(b - 0.5, 4.6) / 2,
      W = Math.min(0.85, t * 0.32),
      q = (u, k) => {
        const w = W * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.6));
        return e.p(u * L, k * 0.62 + 0.22 * u * u * (0.4 + k), w * (0.32 + 0.68 * Math.sin((k * Math.PI) / 2)) * 1);
      },
      s = (u, k) => {
        const p = q(u, k),
          d = [p[0] - e.p(u * L, 0, 0)[0], p[2] - e.p(u * L, 0, 0)[2]];
        return [p[0] - 2 * d[0], p[1], p[2] - 2 * d[1]];
      };
    g.qk = M.wood;
    for (const h of [q, s])
      for (let j = 0; j < 4; j++) {
        const c = vary(z.r, j === 3 ? z.S.pt : PAL.wood[0], 0.08);
        for (let i = 0; i < 12; i++) {
          const [a, d] = [(i / 6 - 1) * 0.98, ((i + 1) / 6 - 1) * 0.98],
            k0 = j / 4,
            k1 = (j + 1) / 4;
          g.quad(h(a, k0), h(d, k0), h(d, k1), h(a, k1), c, 0, e.p((a + d) * 0.5 * L, 0.7, 0));
          g.quad(h(a, k0), h(a, k1), h(d, k1), h(d, k0), c.map((v) => v * 0.6), 0, e.p((a + d) * 0.5 * L, -6, 0));
        }
      }
    g.qk = 0;
    g.mk = M.wood;
    for (const x of [-0.45, 0.05, 0.5]) g.box(e, x * L, 0.45, 0, 0.24, 0.05, W * 1.7, z.S.wc);
    for (const x of [-0.5, 0.5]) for (const k of [-1, 1]) g.beam({ at: (u, v, o) => f.p(x * L + o, v, t * 0.52 + u) }, k * W * 0.9, 0, k * W * 0.2, 0.55, 0.12, -0.06, 0.06, z.S.tc);
    g.mk = M.box;
    if (t > 2.4) mensch(z, f.sub(b * 0.12, 0, 0.42), { re: [0.26, 1.1, 0.4], li: [-0.2, 0.95, 0.4] });
  },
  glas(z, f, b, t) {
    z.g.mk = M.wood;
    z.g.box(f, 0, 0.72, t * 0.42, b - 0.8, 0.08, 0.7, z.S.wc);
    for (const x of [-1, 1]) z.g.box(f, x * (b / 2 - 0.6), 0, t * 0.42, 0.12, 0.72, 0.6, z.S.tc);
    z.g.mk = M.box;
    const n = Math.round((b - 1.1) / 0.42);
    for (let i = 0; i < n; i++) GL.kolben(z.g, f.p(lerp(-b / 2 + 0.7, b / 2 - 0.7, i / Math.max(1, n - 1)), 0.8, t * 0.42 + (i % 2 ? 0.14 : -0.12)), z.r.r(0.38, 0.62), z.r);
    mensch(z, f.sub(b * 0.1, 0, t * 0.42 - 0.6), { re: [0.22, 1.05, 0.36], li: [-0.22, 1.05, 0.36] });
  },
  steine(z, f, b, t) {
    const { g, S } = z;
    g.mk = M.stone;
    const n = Math.max(2, Math.round(b / 1.2));
    for (let j = 0; j < 3; j++) for (let i = 0; i < n - j; i++) g.box(f, (i - (n - 1 - j) / 2) * 0.86 - b * 0.08, j * 0.44, 0.55, 0.82, 0.43, 0.6, stoneC(z.r, S.sc, 0.5));
    g.box(f, b * 0.16, 0, t * 0.7, 0.8, 0.6, 0.6, stoneC(z.r, S.lt, 0.4));
    g.mk = M.box;
    g.sphere(f.p(b * 0.16, 0.86, t * 0.7), 0.24, 0.3, 0.24, stoneC(z.r, S.lt, 0.3), 0, 9, 7);
    mensch(z, f.sub(b * 0.16 - 0.62, 0, t * 0.7, Math.PI / 2), { re: [0.12, 1.25, 0.4], li: [-0.12, 1.0, 0.36] });
  },
  erz(z, f, b, t) {
    for (const [x, c] of [[-0.28, hex(0x8a5a3a)], [0.24, hex(0x5a5a62)]]) WT.haufen(z.g, f.sub(x * b, 0, t * 0.4), Math.min(0.95, b * 0.23), 0.8, c, z.r, 46, 0.2);
    stueck(z, 'karren', 'Schubkarre', f.sub(0, 0, t * 0.74, 0.6));
  },
  muenzen(z, f, b, t) {
    stueck(z, 'kiste', 'Schatztruhe', f.sub(b * 0.28, 0, t * 0.45), { g: 1.25 });
    const e = f.sub(-b * 0.18, 0, t * 0.5),
      { g } = z;
    g.mk = M.wood;
    g.cyl(e, 0, 0, 0, 0.42, 0.38, 0.62, 12, z.S.wc);
    g.mk = M.box;
    g.cyl(e, 0, 0.62, 0, 0.3, 0.3, 0.08, 12, IRON);
    g.cyl(e, 0, 0.7, 0, 0.13, 0.13, 0.05, 10, GOLD);
    mensch(z, e.sub(0, 0, -0.72), { re: [0.12, 1.55, 0.44], li: [-0.06, 0.85, 0.52] });
    g.box(e, 0.12, 1.42, -0.22, 0.12, 0.28, 0.12, IRON);
    for (let i = 0; i < 6; i++) g.cyl(f, b * 0.05 + (i % 3) * 0.17, 0, t * 0.78 + ((i / 3) | 0) * 0.18, 0.07, 0.07, 0.05 + 0.05 * (i % 4), 9, GOLD);
  },
  brote(z, f, b, t) {
    const { g } = z;
    g.mk = M.wood;
    for (const [y, d, h] of [[0.75, t * 0.55, 0.75], [1.2, t * 0.3, 1.2]]) {
      g.box(f, 0, h - 0.06, d, b - 0.5, 0.06, 0.62, z.S.wc);
      for (const x of [-1, 1]) g.box(f, x * (b / 2 - 0.4), 0, d, 0.1, h - 0.06, 0.5, z.S.tc);
      g.mk = M.box;
      GT.brote(g, f.sub(0, y, d), b - 0.7, z.r, { reihen: 2, t: 0.26 });
      g.mk = M.wood;
    }
    g.mk = M.box;
    mensch(z, f.sub(b * 0.05, 0, 0.1), { re: [0.3, 1.25, 0.34], li: [-0.24, 1.2, 0.34] });
  },
  kaese(z, f, b, t) {
    const { g } = z;
    g.mk = M.wood;
    for (const y of [0.35, 0.95, 1.55]) g.box(f, 0, y, 0.42, b - 0.4, 0.06, 0.6, z.S.wc);
    for (const x of [-1, 0, 1]) g.box(f, x * (b / 2 - 0.3), 0, 0.42, 0.1, 1.95, 0.56, z.S.tc);
    g.mk = M.box;
    for (const y of [0.41, 1.01, 1.61]) for (let x = -b / 2 + 0.6; x < b / 2 - 0.5; x += 0.52) g.cyl(f, x, y, 0.45, 0.22, 0.22, 0.17, 12, vary(z.r, w3([hex(0xe0b04a), hex(0xd9a23a), hex(0xc7703a)], (x * 7 + y * 3) | 0), 0.1));
    if (t > 1.7) stueck(z, 'milchkannen', 'Zwei', f.sub(b * 0.22, 0, t * 0.7));
  },
  wannen(z, f, b, t) {
    const { g } = z,
      n = Math.max(1, Math.round(b / 2.3));
    bei(n, b - b / n, (x, i) => {
      const e = f.sub(x, 0, t * 0.5);
      WT.bottich(g, e, 0.85, 0.78, z.R(8, i), hex(0x7fc4cc));
      for (let k = 0; k < 9; k++) g.sphere(e.p(z.r.r(-0.5, 0.5), 0.72, z.r.r(-0.5, 0.5)), 0.11, 0.08, 0.11, hex(0xf4f8f6), 0, 6, 4);
      if (!g.lo) mensch(z, e.sub(0, -0.55, 0, i ? 0.6 : -0.4), { re: [0.5, 1.3, 0.3], li: [-0.5, 1.3, 0.3] });
      g.out.smoke.push(e.p(0, 1.6, 0));
    });
    leuchte(z, f.p(b / 2 - 0.3, 2.1, t - 0.3));
  },
  buecher(z, f, b, t) {
    stueck(z, 'bank', 'Mit Katze', f.sub(-b * 0.2, 0, 0.5));
    const e = f.sub(b * 0.16, 0, t * 0.62);
    stueck(z, 'tisch', 'Schach', e);
    GL.stapel(z.g, f.sub(b * 0.38, 0, 0.5), z.r, 6);
    GL.aufgeschlagen(z.g, e, 0.3, 0.86, 0.1, 0.8);
    mensch(z, f.sub(-b * 0.36, 0, t * 0.66, 0.8), { re: [0.12, 1.2, 0.34], li: [-0.12, 1.2, 0.34] });
  },
  schule(z, f, b, t) {
    const { g } = z;
    stueck(z, 'wegweiser', 'Kreidetafel', f.sub(0, 0, 0.45), { g: 1.2 });
    g.mk = M.wood;
    for (let j = 0; j < 2; j++) g.box(f, 0, 0.36, t * (0.6 + j * 0.24), b - 1, 0.07, 0.3, z.S.wc), g.box(f, 0, 0, t * (0.6 + j * 0.24), b - 1.4, 0.36, 0.14, z.S.tc);
    g.mk = M.box;
    mensch(z, f.sub(b * 0.24, 0, 0.6, -0.4), { re: [-0.3, 1.5, 0.2] });
    bei(3, b - 1.8, (x, i) => mensch(z, ZI.gross(f.sub(x, 0, t * 0.62 - 0.02, Math.PI), 0.72), { c: w3(TUCH, i + z.sd) }));
  },
  bienen(z, f, b, t) {
    stueck(z, 'bienenkorb', 'Auf der Bank', f.sub(-b * 0.2, 0, t * 0.4), { g: 1.15 });
    stueck(z, 'bienenkorb', 'Einer', f.sub(b * 0.3, 0, t * 0.6));
    for (let i = 0; i < 12; i++) ZI.busch(z.g, f.p(z.r.r(-b / 2 + 0.3, b / 2 - 0.3), 0.12, t - 0.3 + z.r.r(-0.15, 0.1)), 0.2, z.r, { n: 7, b: 9, cs: [BLUME[4], BLUME[2]] });
  },
  apfel(z, f, b, t) {
    stueck(z, 'brotkorb', 'Äpfel', f.sub(-b * 0.3, 0, t * 0.7));
    stueck(z, 'fass', 'Äpfel', f.sub(b * 0.34, 0, t * 0.62));
    // Presse mit Spindel
    const { g, S } = z,
      e = f.sub(0, 0, t * 0.42);
    WT.bottich(g, e.sub(0, 0.42, 0), 0.5, 0.6, z.r, hex(0xb8742a));
    g.mk = M.wood;
    g.box(e, 0, 0, 0, 1.5, 0.4, 0.9, S.tc);
    for (const x of [-0.72, 0.72]) g.box(e, x, 0.3, 0, 0.17, 1.9, 0.22, S.tc);
    g.box(e, 0, 2.05, 0, 1.75, 0.26, 0.3, S.tc);
    g.cyl(e, 0, 1.0, 0, 0.09, 0.09, 1.35, 8, S.wc);
    g.cyl(e, 0, 0.98, 0, 0.42, 0.42, 0.1, 12, S.wc);
    g.tube(e.p(-0.75, 1.5, 0.28), e.p(0.75, 1.5, -0.28), 0.045, S.wc, 5);
    g.mk = M.box;
  },
  kerzen(z, f, b, t) {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 9; i++) KT.kerze(z.g, f.p((i / 8 - 0.5) * (b - 0.8), 0.45 + j * 0.24, t * 0.45 - j * 0.2), z.r.r(0.14, 0.26), z.r);
    z.g.mk = M.stone;
    for (let j = 0; j < 3; j++) z.g.box(f, 0, 0, t * 0.45 - j * 0.2, b - 0.5, 0.45 + j * 0.24, 0.24, stoneC(z.r, z.S.lt, 0.3));
    z.g.mk = M.box;
    U.licht(z, f.p(0, 1, t * 0.8), 4);
    mensch(z, f.sub(b * 0.22, 0, t * 0.8, Math.PI), { re: [0.06, 1.25, 0.3], li: [-0.06, 1.25, 0.3] });
  },
  brunnen(z, f, b, t) {
    const e = f.sub(0, 0, t / 2),
      R = Math.min(1.25, b * 0.33, t * 0.4),
      { g } = z;
    ZI.stufen(g, e, R, 1, 0, z.S.lt, z.r, { h: 0.5, b: 0.22 });
    ZI.wasser(g, e, 0.42, R - 0.2, z.r);
    GL.saeule(g, e, 0, 0.1, 0, 0.12, 1.3, z.S.lt, z.r);
    ZI.dreh(g, e, [[0.12, 1.38], [0.45, 1.52], [0.48, 1.6], [0.3, 1.58], [0, 1.56]], 12, z.S.lt);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      ZI.strahl(g, e.p(Math.sin(a) * 0.44, 1.56, Math.cos(a) * 0.44), e.p(Math.sin(a) * (R - 0.35), 0.44, Math.cos(a) * (R - 0.35)), 0.16, z.r);
    }
  },
  wasserbecken(z, f, b, t) {
    const { g } = z,
      r = z.r;
    for (const m of rectSides(f.sub(0, 0, t / 2), b / 2 - 0.3, t / 2 - 0.3, 0)) for (let u = 0; u < m.L - 0.05; u += 0.55) g.brick(m, u + 0.005, Math.min(m.L, u + 0.545), -0.05, 0.42, -0.26, 0.02, stoneC(r, z.S.lt, 0.4));
    const q = (x, y) => f.p(x * (b / 2 - 0.45), 0.3, t / 2 + y * (t / 2 - 0.45));
    for (let i = 0; i < 5; i++) g.quad(q(lerp(-1, 1, i / 5), 1), q(lerp(-1, 1, (i + 1) / 5), 1), q(lerp(-1, 1, (i + 1) / 5), -1), q(lerp(-1, 1, i / 5), -1), vary(r, hex(0x5f9ca4), 0.07), 0, null, null, [0, 1, 0]);
    for (let i = 0; i < 6; i++) g.leaf(f.p(r.r(-b * 0.35, b * 0.35), 0.33, t / 2 + r.r(-0.3, 0.3) * t), 0.3, [0, 1, 0], hex(0x5f8f3e));
  },
  ritter(z, f, b, t) {
    stueck(z, 'statue', 'Ritter', f.sub(-b * 0.3, 0, t * 0.5), { g: 1.05 });
    // Übungspuppe und Kämpfer
    const e = f.sub(b * 0.12, 0, t * 0.55),
      { g } = z;
    g.mk = M.wood;
    g.box(e, 0, 0, 0, 0.12, 1.9, 0.12, z.S.tc);
    g.box(e, 0, 1.25, 0, 1.1, 0.1, 0.1, z.S.tc);
    g.mk = M.box;
    g.sphere(e.p(0, 1.15, 0), 0.24, 0.4, 0.2, hex(0xcdb98a), 0, 9, 6);
    g.sphere(e.p(0, 1.75, 0), 0.16, 0.18, 0.16, hex(0xcdb98a), 0, 8, 6);
    g.cyl({ ...e, p: (x, y, w) => e.p(x - 0.45, 1.15 + w, 0.12 + y) }, 0, 0, 0, 0.27, 0.27, 0.05, 12, z.S.fa);
    const m = e.sub(-0.1, 0, 1.0, Math.PI);
    mensch(z, m, { art: 'wache', re: [0.3, 1.5, 0.3], li: [-0.28, 1.1, 0.34] });
    g.tube(m.p(0.3, 1.5, 0.3), m.p(0.25, 2.2, 0.55), 0.025, hex(0xc4cad0), 4);
  },
  wache(z, f, b, t) {
    for (const x of [-1, 1]) {
      const e = f.sub(x * b * 0.32, 0, t * 0.7);
      mensch(z, e, { art: 'wache', re: [0.3, 1.2, 0.2], c: z.S.fa });
      z.g.tube(e.p(0.3, 0, 0.2), e.p(0.3, 2.3, 0.2), 0.024, PAL.wood[0], 5);
      z.g.cyl(e, 0.3, 2.3, 0.2, 0.05, 0, 0.3, 4, hex(0xc4cad0));
    }
    stueck(z, 'laternenpfahl', 'Feuerkorb', f.sub(0, 0, t * 0.5));
  },
  buehne(z, f, b, t) {
    const { g, S } = z;
    g.mk = M.wood;
    for (const x of [-1, 1]) g.box(f, x * (b / 2 - 0.25), 0, 0.35, 0.14, 2.9, 0.14, S.tc);
    g.box(f, 0, 2.8, 0.35, b, 0.16, 0.18, S.tc);
    g.mk = M.box;
    for (const x of [-1, 1]) haengt(z, f.p(x * (b / 2 - 0.3), 2.75, 0.42), f.p(x * b * 0.18, 2.75, 0.42), 2.6, S.fa);
    haengt(z, f.p(-b * 0.2, 2.75, 0.28), f.p(b * 0.2, 2.75, 0.28), 2.6, S.fb);
    mensch(z, f.sub(-b * 0.15, 0, t * 0.6, 0.6), { re: [0.42, 1.6, 0.2], li: [-0.3, 1.2, 0.3], c: S.fa });
    mensch(z, f.sub(b * 0.18, 0, t * 0.62, -0.7), { re: [0.3, 1.1, 0.35], li: [-0.42, 1.55, 0.2], c: S.fb });
    leuchte(z, f.p(-b * 0.4, 2.7, 0.5));
    leuchte(z, f.p(b * 0.4, 2.7, 0.5));
  },
  gaukler(z, f, b, t) {
    const { g } = z,
      e = f.sub(-b * 0.16, 0, t * 0.55);
    mensch(z, e, { re: [0.36, 1.3, 0.3], li: [-0.36, 1.3, 0.3], c: z.S.fa });
    for (let i = 0; i < 5; i++) {
      const a = (i / 4) * Math.PI;
      g.sphere(e.p(Math.cos(a) * 0.42, 1.5 + Math.sin(a) * 0.9, 0.32), 0.08, 0.08, 0.08, w3(BLUME, i), 0, 7, 5);
    }
    // Feuerring auf dem Ständer
    const q = f.sub(b * 0.26, 0, t * 0.5, 0.5),
      m = boxMap(q);
    g.tube(q.p(0, 0, 0), q.p(0, 0.75, 0), 0.05, IRON, 5);
    g.arc(m, 0, 1.45, 0.62, 0.7, 0, TAU, 20, -0.04, 0.04, GOLD);
    for (let i = 0; i < 26; i++) g.leaf(m.at(Math.cos(i * 0.242) * 0.7, 1.5 + Math.sin(i * 0.242) * 0.7, 0), 0.2, [0, 0.5, 1], w3([hex(0xff9a2e), hex(0xffd050), hex(0xe8551c)], i), 4);
    U.licht(z, q.p(0, 1.6, 0.5), 4);
  },
  schlafen(z, f, b, t) {
    bei(Math.max(1, Math.round(b / 1.5)), b - 1.4, (x, i) => {
      const e = f.sub(x, 0, t * 0.48),
        { g } = z;
      g.mk = M.wood;
      g.box(e, 0, 0.12, 0, 0.95, 0.26, 1.9, z.S.wc);
      g.box(e, 0, 0.1, -0.95, 1, 0.8, 0.08, z.S.tc);
      g.mk = M.box;
      g.box(e, 0, 0.38, 0.1, 0.88, 0.14, 1.7, w3([z.S.fa, z.S.fb], i));
      g.sphere(e.p(0, 0.5, -0.68), 0.34, 0.12, 0.2, LEIN, 0, 8, 5);
    });
    leuchte(z, f.p(0, 2, 0.3));
  },
  fernrohr(z, f, b, t) {
    const { g } = z,
      e = f.sub(0, 0, t * 0.5, 0.5);
    for (let i = 0; i < 3; i++) g.tube(e.p(Math.sin(i * 2.09) * 0.55, 0, Math.cos(i * 2.09) * 0.55), e.p(0, 1.15, 0), 0.045, z.S.tc, 5);
    g.tube(e.p(0, 0.95, -0.6), e.p(0, 1.65, 0.85), 0.13, hex(0xb8863a), 10);
    g.tube(e.p(0, 1.6, 0.75), e.p(0, 1.72, 1.0), 0.17, GOLD, 10);
    mensch(z, e.sub(0.05, 0, -0.95), { re: [0.12, 1.15, 0.36], li: [-0.2, 1.05, 0.3], beug: 0.18 });
    GL.ringe(g, f.sub(-b * 0.32, 0, t * 0.3), 0.42, 0.85, z.r);
    g.cyl(f, -b * 0.32, 0, t * 0.3, 0.16, 0.1, 0.42, 8, z.S.lt);
  },
  himmel(z, f, b, t) {
    const e = f.sub(0, 0, t / 2);
    z.g.mk = M.stone;
    z.g.cyl(e, 0, 0, 0, 0.55, 0.45, 0.55, 10, z.S.lt);
    z.g.mk = M.box;
    GL.ringe(z.g, e, Math.min(1.05, b * 0.3), 1.65, z.r);
  },
  vogel(z, f, b, t) {
    const { g } = z;
    bei(Math.max(2, Math.round(b / 1.2)), b - 1.1, (x, i) => {
      const e = f.sub(x, 0, t * (i % 2 ? 0.35 : 0.6));
      g.cyl(e, 0, 0, 0, 0.05, 0.05, 1.1, 6, z.S.tc);
      g.tube(e.p(-0.3, 1.1, 0), e.p(0.3, 1.1, 0), 0.05, z.S.wc, 6);
      const c = vary(z.r, w3([hex(0x7a5a3c), hex(0x5a5048), hex(0xb0a898)], i), 0.1);
      g.sphere(e.p(0, 1.36, 0), 0.13, 0.22, 0.15, c, 0, 8, 6);
      g.sphere(e.p(0, 1.6, 0.05), 0.09, 0.09, 0.09, c, 0, 7, 5);
      g.box(e, 0, 1.57, 0.15, 0.03, 0.03, 0.07, GOLD);
      g.box(e, 0, 1.0, -0.12, 0.1, 0.26, 0.04, c.map((v) => v * 0.7));
      for (const s of [-1, 1]) g.sphere(e.p(s * 0.12, 1.34, -0.03), 0.05, 0.2, 0.12, c.map((v) => v * 0.8), 0, 6, 5);
    });
  },
  tiere(z, f, b, t) {
    stueck(z, 'trog', 'Holz', f.sub(-b * 0.25, 0, 0.55));
    stueck(z, 'huehner', 'Schar', f.sub(b * 0.2, 0, t * 0.6));
    stueck(z, 'heu', 'Haufen', f.sub(b * 0.3, 0, 0.6), { g: 0.8 });
  },
  pferd(z, f, b, t) {
    ZI.pferd(z.g, f.sub(-b * 0.05, 0, t * 0.55, Math.PI / 2), 1, w3([hex(0x7a4a2a), hex(0x4a3428), hex(0xc9b8a0)], z.sd), z.r, { pose: 0, decke: z.S.fa });
    mensch(z, f.sub(b * 0.33, 0, t * 0.62, -1.4), { re: [0.2, 1.4, 0.3] });
  },
  kuerbis: (z, f, b, t) => bei(2, b * 0.5, (x, i) => stueck(z, 'kuerbisse', i ? 'Laternen' : 'Riesenkürbis', f.sub(x, 0, t * 0.5), { g: 1.2, s: i })),
  hexe(z, f, b, t) {
    stueck(z, 'lagerfeuer', 'Mit Kessel', f.sub(0, 0, t * 0.55), { g: 1.15 });
    mensch(z, f.sub(-0.8, 0, t * 0.4, 1), { re: [0.24, 1.15, 0.42], art: 'kleid', c: hex(0x4a3a5a) });
    stueck(z, 'kuerbisse', 'Laternen', f.sub(b * 0.32, 0, t * 0.7));
    stueck(z, 'katze', 'Sitzt', f.sub(-b * 0.32, 0, t * 0.8));
    U.licht(z, f.p(0, 0.8, t * 0.8), 4);
  },
  pilze(z, f, b, t) {
    for (let i = 0; i < 7; i++) KT.pilz(z.g, f, z.r.r(-b / 2 + 0.3, b / 2 - 0.3), 0, z.r.r(0.3, t - 0.3), z.r.r(0.5, 1.7), w3([hex(0xc23b2e), hex(0xd98a3a), hex(0x8a5cc4)], i), z.r, i % 3 ? 0 : 1);
  },
  markt: (z, f, b, t) => bei(Math.max(1, Math.round(b / 2.8)), b - b / Math.max(1, Math.round(b / 2.8)), (x, i) => stueck(z, 'marktstand', i + z.sd, f.sub(x, 0, t * 0.5), { s: i })),
  waren(z, f, b, t) {
    stueck(z, 'kiste', 'Stapel', f.sub(-b * 0.3, 0, t * 0.4), { g: 1.15 });
    stueck(z, 'fass', 'Stapel', f.sub(b * 0.3, 0, t * 0.4));
    stueck(z, 'saecke', 'Haufen', f.sub(0, 0, t * 0.3));
    mensch(z, f.sub(0, 0, t * 0.75, 0.4), { re: [0.26, 1.0, 0.36], li: [-0.26, 1.0, 0.36] });
    z.g.mk = M.wood;
    z.g.box(f.sub(0, 0, t * 0.75, 0.4), 0, 0.92, 0.5, 0.6, 0.36, 0.4, z.S.wc);
    z.g.mk = M.box;
  },
  zoll(z, f, b, t) {
    const { g } = z,
      e = f.sub(-b * 0.1, 0, t * 0.45);
    g.mk = M.wood;
    g.box(e, 0, 0.74, 0, 1.6, 0.08, 0.7, z.S.wc);
    for (const x of [-0.7, 0.7]) g.box(e, x, 0, 0, 0.1, 0.74, 0.6, z.S.tc);
    g.mk = M.box;
    RT.ZEICHEN.waage(g, { at: (u, v, o) => e.p(u * 1.6 - 0.3, 1.22 + v * 1.5, o * 1.5) });
    GL.aufgeschlagen(g, e, 0.4, 0.84, 0, 0.8);
    mensch(z, e.sub(0.2, 0, -0.6), { re: [0.2, 1.05, 0.38], li: [-0.24, 1.05, 0.34] });
    stueck(z, 'kiste', 'Truhe', f.sub(b * 0.34, 0, t * 0.55));
  },
  schrein(z, f, b, t) {
    const { g, S } = z,
      e = f.sub(0, 0, t * 0.45);
    g.mk = M.stone;
    g.box(e, 0, 0, 0, 1.3, 0.35, 1, stoneC(z.r, S.lt, 0.3));
    for (const x of [-0.45, 0.45]) g.box(e, x, 0.35, 0, 0.16, 1.5, 0.5, stoneC(z.r, S.lt, 0.3));
    g.box(e, 0, 0.35, -0.2, 1, 1.5, 0.12, stoneC(z.r, S.sc, 0.3));
    g.mk = M.box;
    U.sattel(z, e.sub(0, 0, 0, Math.PI / 2), 0.7, 0.6, 1.82, { ov: 0.15, ox: 0.12, k: 0.45, mat: 'putz', p: 1.3 });
    ZI.mensch(g, e.sub(0, 0.4, -0.02), 0.62, S.lt, z.r);
    for (const x of [-0.3, 0.3]) KT.kerze(g, e.p(x, 0.36, 0.38), 0.16, z.r);
    U.licht(z, e.p(0, 0.8, 0.9), 3);
    for (const x of [-1, 1]) stueck(z, 'kuebel', 'Blumen', f.sub(x * b * 0.33, 0, t * 0.5));
  },
  schuetzen(z, f, b, t) {
    const { g } = z;
    bei(2, b * 0.5, (x, i) => {
      const e = f.sub(x, 0, 0.5);
      for (const s of [-1, 1]) g.tube(e.p(s * 0.45, 0, 0.12), e.p(0, 1.9, -0.05), 0.045, z.S.tc, 5);
      const m = { at: (u, v, o) => e.p(u, 1.12 + v, 0.12 + o) };
      for (const [R, c, o] of [[0.6, LEIN, 0.1], [0.44, z.S.fa, 0.115], [0.28, LEIN, 0.13], [0.13, z.S.fa, 0.145]]) g.arc(m, 0, 0, 0, R, 0, TAU, 16, 0, o, c);
      for (let k = 0; k < 2; k++) g.tube(e.p(z.r.r(-0.2, 0.2), 1.12 + z.r.r(-0.2, 0.2), 0.2), e.p(z.r.r(-0.2, 0.2), 1.2, 0.72), 0.014, hex(0xc9a873), 3);
    });
    const e = f.sub(b * 0.25, 0, t * 0.82, Math.PI);
    mensch(z, e, { re: [0.12, 1.36, 0.2], li: [-0.08, 1.36, 0.56], c: hex(0x55803a) });
    g.arc({ at: (u, v, o) => e.p(-0.08 + o, 1.36 + v, 0.18 + u) }, 0, 0, 0.42, 0.45, -1.2, 1.2, 9, -0.012, 0.012, PAL.wood[0]);
  },
};
// Ein eigener Platz am Haus: Boden, darauf der Inhalt, dazu Zaun oder Mäuerchen an den Seiten
export function hof(z, { was, b = 4.4, t = 3.4, art = 'stein', rand = 0, seiten = [1, 3, 0, 2], klein = 0.72, weg, nass }) {
  let p, k;
  for (k of [1, 0.86, klein]) if ((p = z.T.wand({ b: b * k, v0: 0.4, v1: 1.6, t: t * k, seiten, wo: z.wo, eben: 1.1, weg, nass }))) break;
  if (!p) for (k of [1, 0.86, klein]) if ((p = z.T.rand({ b: b * k, v0: 0.4, v1: 1.6, t: t * k, seiten, wo: z.wo, eben: 1.1, weg, nass }))) break;
  if (!p) return false;
  (b *= k), (t *= k);
  const h = U.hang(z, p.f, b, t, 0);
  if (h[1] - h[0] > 1.9) return false;
  const y = boden(z, p.f, b, t, { art, z0: -p.tief - 0.1 }),
    f = p.f.sub(0, y, 0);
  z.T.nimm(p.f, b, t, 0, 3);
  if (rand === 1) for (const e of [-1, 1]) GL.gelaender(z.g, e > 0 ? wallMap(f, b / 2 - 0.1, t - 0.1, b / 2 - 0.1, 0.1, 0) : wallMap(f, -b / 2 + 0.1, 0.1, -b / 2 + 0.1, t - 0.1, 0), 0, t - 0.2, 0, z.S, z.r, 1, 0.8);
  if (rand === 2) for (const e of [-1, 1]) GL.gelaender(z.g, e > 0 ? wallMap(f, b / 2 - 0.1, t - 0.1, b / 2 - 0.1, 0.1, 0) : wallMap(f, -b / 2 + 0.1, 0.1, -b / 2 + 0.1, t - 0.1, 0), 0, t - 0.2, 0, z.S, z.r, 3, 0.75);
  INHALT[was](z, f, b - (rand ? 0.5 : 0.2), t - 0.2, 0);
  return true;
}
// Zwei Wachen am Tor: links und rechts der Straße mit Feuerkorb, vor einer möglichen Zugbrücke. Ist dort kein ebener Platz, stehen sie im Torbogen
export function torwache(z) {
  const { T, tor: o } = z;
  if (!o) return false;
  const F = new Frame(o.x, o.y, o.z, o.r),
    lanze = (e, h) => {
      z.g.tube(e.p(0.3, 0, 0.2), e.p(0.3, h, 0.2), 0.024, PAL.wood[0], 5);
      z.g.cyl(e, 0.3, h, 0.2, 0.05, 0, 0.3, 4, hex(0xc4cad0));
    },
    b = 2.1,
    t = 1.5,
    Q = [-1, 1].map((s) => {
      for (const x of [0.35, 0.8, 1.3]) {
        const f = F.sub(s * (o.w / 2 + x + b / 2), 0, o.dz + 4.1),
          h = U.hang(z, f, b, t);
        if (h[1] - h[0] < 0.7 && Math.abs(h[1]) < 1.2 && T.frei(f, b, t, 0, 2.5, { z0: 0 })) return f;
      }
      return null;
    });
  if (Q.every(Boolean))
    Q.forEach((q, i) => {
      const s = i ? 1 : -1,
        f = q.sub(0, boden(z, q, b, t, { z0: 0 }), 0),
        e = f.sub(-s * 0.35, 0, t * 0.55);
      T.nimm(q, b, t, 0, 3);
      z.g.mk = M.box;
      mensch(z, e, { art: 'wache', re: [0.3, 1.2, 0.2], c: z.S.fa });
      lanze(e, 2.3);
      stueck(z, 'laternenpfahl', 'Feuerkorb', f.sub(s * 0.55, 0, t * 0.5));
    });
  else
    for (const s of [-1, 1]) {
      const e = F.sub(s * (o.w / 2 - 0.42), 0.03, o.dz - 0.25);
      mensch(z, e, { art: 'wache', re: [0.3, 1.2, 0.2], c: z.S.fa });
      lanze(e, 1.75);
    }
  return true;
}
// Floß im Fleet, an der Kaimauer vertäut: schwimmender Laden oder Fischerplatz. Freie Stellen zwischen Schuten und Stegen
export function floss(z, { was, b = 3.6, t = 1.9 }) {
  const { g, S, it, c, T, r } = z,
    F = lauf(it),
    SCH = schuten(it, F),
    o0 = it.ufer ? 0 : vorn(it);
  let f = null;
  suche: for (const k of [0.5, 0.36, 0.64, 0.22, 0.78, 0.12, 0.88, 0.43, 0.57, 0.29, 0.71])
    for (const e of it.ufer ? [1] : [1, -1]) {
      const p = auf(F, F.L * k, it.ufer ? t / 2 + 0.6 : e * (o0 - t / 2 - 0.35)),
        q = new Frame(p.x, WL + 0.16, p.z, Math.atan2(-p.tz, p.tx) + (e > 0 ? Math.PI : 0)),
        d = auf(F, F.L * k, 0),
        n = q.p(0, 0, 1);
      // vorn ist zur Mitte des Wassers hin
      if (((n[0] - q.x) * (d.x - p.x) + (n[2] - q.z) * (d.z - p.z)) * (it.ufer ? -1 : 1) < 0) q.r += Math.PI, (q.s = -q.s), (q.c = -q.c);
      const a = q.sub(0, 0, -t / 2),
        l = [-1, 0, 1].flatMap((x) => [0, 1].map((v) => a.p((x * b) / 2, 0, v * t)));
      if (l.some((v) => c.h(v[0], v[2]) > WL - 0.35 || c.hit(v[0], WL + 1, v[2]) || c.hit(v[0], WL + 2.4, v[2]))) continue;
      if (SCH.some((s) => hyp(s.x - q.x, s.z - q.z) < 4.2)) continue;
      if (l.some((v) => (T.s([v[0], WL + 8, v[2]], [0, -1, 0], 8)?.t ?? 9) < 7.5)) continue; // unter keinem Steg
      if (T.B.some((v) => hyp(v.f.x - q.x, v.f.z - q.z) < 4.5)) continue;
      f = a;
      break suche;
    }
  if (!f) return false;
  T.B.push({ f, b, t, y0: f.y, y1: f.y + 3 });
  g.mk = M.wood;
  // Schwimmer aus Stämmen, darauf Bohlen, vier Pfosten und zwei Taue zur Mauer
  for (let i = 0; i < 4; i++) g.tube(f.p(-b / 2 - 0.12, -0.14, t * (0.12 + i * 0.253)), f.p(b / 2 + 0.12, -0.14, t * (0.12 + i * 0.253)), 0.15, vary(r, S.tc, 0.15), 7);
  const n = Math.round(b / 0.26);
  for (let i = 0; i < n; i++) g.box(f, lerp(-b / 2, b / 2, (i + 0.5) / n), 0, t / 2, b / n - 0.015, 0.07, t + r.r(-0.08, 0.1), vary(r, S.wc, 0.16));
  g.mk = M.box;
  for (const e of [-1, 1]) {
    g.tube(f.p(e * (b / 2 - 0.12), 0, 0.12), f.p(e * (b / 2 - 0.12), 0.75, 0.12), 0.06, S.tc, 6);
    g.tube(f.p(e * (b / 2 - 0.12), 0.62, 0.12), f.p(e * (b / 2 + 0.5), 0.95, -0.5), 0.022, hex(0xbfa878), 4);
  }
  INHALT[was](z, f.sub(0, 0.07, 0), b - 0.35, t - 0.1, 0);
  return g.n > 0;
}
// ---------- Rund um kleine Dinge ----------
// Mitte und Halbmesser eines kleinen Dings
const kreis = (z, min = 0.8) => {
  const { e, F } = z.T,
    f = F.sub((e[0] + e[2]) / 2, 0, (e[1] + e[3]) / 2),
    R = Math.max(min, hyp(e[2] - e[0], e[3] - e[1]) * 0.42);
  let h = -1e9;
  for (let i = 0; i < 12; i++) h = Math.max(h, z.T.grund(f.p(Math.sin(i * 0.524) * R, 0, Math.cos(i * 0.524) * R)));
  f.y = h;
  return { f, R };
};
const ringsum = (z, f, R, n, fn, tor = 1) => {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU;
    if (tor && Math.abs(((a + Math.PI) % TAU) - Math.PI) < 0.45) continue;
    const e = f.sub(0, 0, 0, a).sub(0, 0, R);
    if (!z.c.free(e.x, e.z, 0.05) || z.c.hit(e.x, f.y + 0.8, e.z) || z.c.h(e.x, e.z) < WL) continue;
    e.y = z.T.grund(e.p(0, 0, 0));
    fn(e, i, a);
  }
};
// was: baenke, hecke, laternen, rosen, stufen, himmel, wimpel, steine, zaun, beet
export function ring(z, { was, min = 0.8, mehr = 1.1 }) {
  const { f, R } = kreis(z, min),
    { g, S, r } = z,
    Q = R + mehr;
  let n0 = g.n;
  if (was === 'stufen') {
    if (R > 6) return false;
    for (let j = 0; j < 2; j++) {
      const q = R + 0.35 + j * 0.42,
        N = Math.max(12, Math.round((TAU * q) / 0.65)),
        m = roundMap(f, q, q, 1);
      for (let i = 0; i < N; i++) {
        const p = m.at(((i + 0.5) / N) * m.L, 0, 0);
        if (!z.c.free(p[0], p[2], 0)) continue;
        g.brick(m, (i / N) * m.L + 0.004, ((i + 1) / N) * m.L - 0.004, z.T.grund(p) - f.y - 0.4, 0.3 - j * 0.15, j ? -0.5 : -1, r() * 0.02, stoneC(r, S.lt, 0.5));
      }
    }
    ringsum(z, f, Q + 0.35, 8, (e, i) => i % 2 && stueck(z, 'kuebel', w3(['Blumen', 'Buchskugel'], i), e, { s: i }));
    return g.n > n0;
  }
  if (was === 'baenke') ringsum(z, f, Q, 6, (e, i) => stueck(z, i % 3 === 2 ? 'kuebel' : 'bank', i % 3 === 2 ? 'Rosenstamm' : w3(['Mit Lehne', 'Bemalt', 'Mit Katze'], i), e.sub(0, 0, 0, Math.PI), { s: i }));
  if (was === 'hecke' || was === 'rosen')
    ringsum(z, f, Q, Math.max(12, Math.round((TAU * Q) / 0.55)), (e, i) => {
      g.puff(e.p(0, 0.36, 0), 0.36, 34, vary(r, hex(0x55803a), 0.12), 0.2, 1.05);
      if (was === 'rosen') for (let k = 0; k < 7; k++) g.leaf(e.p(r.r(-0.3, 0.3), r.r(0.4, 0.78), r.r(-0.32, 0.32)), 0.13, [r.r(-1, 1), 1, r.r(-1, 1)], w3([BLUME[0], BLUME[1], BLUME[3]], k + i), 2);
    });
  if (was === 'laternen' || was === 'wimpel') {
    const p = [];
    ringsum(z, f, Q, 8, (e, i) => {
      if (was === 'laternen' ? i % 2 : 0) return;
      U.staender(z, e, 0, 0, 0, 2.6, 0.11);
      p.push([i, e.p(0, 2.55, 0)]);
      if (i % 2 === 0) leuchte(z, e.p(0, 2.45, -0.3), 3.6);
      if (i % 2 === 0) g.tube(e.p(0, 2.5, 0), e.p(0, 2.5, -0.32), 0.03, IRON, 4);
    }, 0);
    for (let i = 0; i < p.length; i++) {
      const [a, b] = [p[i], p[(i + 1) % p.length]];
      if (hyp(a[1][0] - b[1][0], a[1][2] - b[1][2]) < Q * 1.6) B2.bunting(g, a[1], b[1], r, [S.fa, S.fb, LEIN]);
    }
  }
  if (was === 'steine')
    ringsum(z, f, Q, 9, (e, i) => {
      g.mk = M.stone;
      const h = r.r(0.8, 1.7),
        w = r.r(0.24, 0.36),
        q = e.sub(0, 0, 0, r.r(-0.3, 0.3)),
        o = r.r(-0.12, 0.12);
      // verwitterter Stein: nach oben schmaler, mit schräg abgebrochenem Kopf und Moos am Fuß
      g.hex8([[-w, -0.4, -0.2], [w, -0.4, -0.2], [w * 0.72 + o, h, -0.13], [-w * 0.7 + o, h * 0.86, -0.13], [-w, -0.4, 0.22], [w, -0.4, 0.22], [w * 0.7 + o, h * 0.97, 0.12], [-w * 0.68 + o, h * 0.84, 0.12]].map((p) => q.p(...p)), stoneC(r, S.sc, 0.6), 0, 1);
      g.mk = M.box;
      for (let k = 0; k < 16; k++) g.leaf(q.p(r.r(-w, w), r() ** 2 * h * 0.6 + 0.04, r() < 0.5 ? 0.21 : -0.2), r.r(0.1, 0.18), [r.r(-0.5, 0.5), 0.6, k % 2 ? 1 : -1], vary(r, hex(k % 3 ? 0x73893a : 0x97a552), 0.2));
      if (i % 3 === 0) KT.kerze(g, e.p(0.05, 0.02, -0.4), 0.2, r);
    });
  if (was === 'zaun') ringsum(z, f, Q, Math.max(8, Math.round((TAU * Q) / 0.95)), (e, i) => {
    const w = (TAU * Q) / Math.max(8, Math.round((TAU * Q) / 0.95));
    GL.gelaender(g, wallMap(e, -w / 2, 0, w / 2, 0, 0), 0, w, 0, S, r, 1, 0.8);
  });
  if (was === 'beet')
    ringsum(z, f, Q - 0.2, Math.max(10, Math.round((TAU * Q) / 0.7)), (e, i) => {
      g.box(e, 0, -0.1, 0, 0.75, 0.24, 0.8, hex(0x4a3423));
      g.brick(boxMap(e), -0.36, 0.36, -0.15, 0.22, 0.36, 0.5, stoneC(r, S.lt, 0.5));
      ZI.busch(g, e.p(0, 0.26, 0), 0.27, r, { n: 9, b: 13, cs: [w3(BLUME, i), w3(BLUME, i + 2)] });
    }, 1);
  if (was === 'dach' || was === 'kuppel') {
    // Dach auf Säulen darüber
    const n = 6,
      q = clamp(R + 0.35, 1.2, 4),
      y = Math.max(2.5, Math.min(z.T.oben - f.y + 0.35, 6.4));
    if (z.T.oben - f.y > 6.2) return false;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU,
        p = f.p(Math.sin(a) * q, 0, Math.cos(a) * q);
      if (was === 'dach') U.staender(z, new Frame(p[0], f.y, p[2], f.r + a), 0, 0, Math.min(0, z.T.grund(p) - f.y), y, 0.19);
      else GL.saeule(g, f, Math.sin(a) * q, Math.min(0, z.T.grund(p) - f.y) - 0.05, Math.cos(a) * q, 0.15, y - Math.min(0, z.T.grund(p) - f.y) + 0.05, S.lt, r);
      const b = ((i + 1.5) / n) * TAU,
        m = wallMap(f, Math.sin(a) * q, Math.cos(a) * q, Math.sin(b) * q, Math.cos(b) * q, 0);
      g.mk = was === 'dach' ? M.wood : M.stone;
      g.hx(m, -0.12, m.L + 0.12, y - 0.02, y + 0.22, -0.13, 0.13, was === 'dach' ? S.tc : S.lt);
      g.mk = M.box;
      if (was === 'dach') for (const [u, k] of [[0.1, 1], [m.L - 0.1, -1]]) U.kopfband(z, m, u, y, k, 0.55);
    }
    if (was === 'dach') U.kegel(z, f, y + 0.15, q + 0.5, q * 0.95, { poly: 6 });
    else P.dome(g, f, y + 0.2, [[1.06, 0], [1.02, 0.14], [0.92, 0.36], [0.72, 0.6], [0.44, 0.78], [0.14, 0.9], [0.05, 0.98]].map(([a, b]) => [a * (q + 0.2), b * (q + 0.2)]), S.ku, r, 18);
    leuchte(z, f.p(0, y - 0.1, q * 0.72), 4);
  }
  return g.n > n0;
}
