// Was am Fuß der Stadtmauer steht: Pforten, Holz, Waffen, Bänke, Beete, Brunnen. Es richtet sich danach, was davor liegt:
// am Tor die Wache, an einer Straße Brunnen und Bank, hinter einem Haus dessen Garten. Wege und Durchgänge bleiben frei.
import { Frame, K, M } from './geo.js';
import { hex, vary, mixc, rng, lerp, TAU } from './util.js';
import * as P from './parts.js';
import { mini } from './props.js';
import { WL } from './shade.js';
import { lean, laundry, herbBed, rough } from './build2.js';
import { STAPEL, MASS, stueck } from './ware.js';
import { als } from './fort-bau.js';
import { schild, HEU } from './fort-innen.js';
const { PAL, IRON } = P,
  HELL = hex(0xf1e6c8),
  WASSER = hex(0x3b7a84),
  SCHNITT = hex(0xc9a873),
  KORB = hex(0xb98d50);
// Rahmen vor der Wand, Blick zur Stadt
const fr = (m, x, z, a = 0, y = 0) => {
  const p = m.at(x, y, z),
    q = m.at(x, y, z + 1);
  return new Frame(p[0], p[1], p[2], Math.atan2(q[0] - p[0], q[2] - p[2]) + a);
};
// Jedes Ding bekommt { g, Q, m, w, H, r }: m Wandfläche ab Boden mit u um die Mitte, w Breite, H Höhe bis unter den Wehrgang.
// t: Platz, den es nach vorn braucht, b: Mindestbreite, h: Mindesthöhe, eins: nur einmal je Mauerstück, wand: hängt auch an der Wand
const DINGE = {
  // Pforte in die Mauer: Kammern, Kasematten
  tuer: {
    t: 0.85, b: 1.35, h: 2.35, wand: 1,
    bau({ g, Q, m, w, H, r }) {
      const breit = (Q.art === 'bast' || r.is(0.18)) && w > 2 && H > 2.7,
        b = breit ? 1.6 : 0.95,
        h = breit ? 2.2 : 1.95,
        x = w > 2.1 && r.is(0.6) ? r.p([-1, 1]) * (w / 2 - b / 2 - 0.35) * 0.7 : 0,
        s = Math.sign(x);
      P.door(g, m, x, r, { w: b, h, v: 0.08, stoneC: Q.lt, frame: Q.tc, paint: r.p([Q.pt, PAL.wood[1], PAL.wood[0], Q.pt2]), porch: H > h + 1 && r.is(0.35) ? 2 : 0, roofC: Q.rk === 'stroh' ? undefined : Q.rc });
      if (x && w / 2 + Math.abs(x) - b / 2 > 1) P.win(g, m, -s * (w / 2 - 0.5), 1.05, 0.42, 0.62, r, { kind: 'arch', frame: Q.lt });
      else if (H > 3.4) P.win(g, m, x, h + 0.75, 0.4, 0.5, r, { kind: 'arch', frame: Q.lt });
      if (r.is(0.4)) P.lantern(g, m, x - (s || 1) * (b / 2 + 0.38), 1.55, r);
    },
  },
  // Brennholz, sauber geschichtet
  holz: {
    t: 0.65, b: 1.2, h: 1.2,
    bau({ g, m, w, H, r }) {
      const b = Math.min(w - 0.2, 2.5),
        R = 0.125,
        n = Math.floor(b / (2 * R)),
        z = Math.min(6, Math.floor((H - 0.6) / 0.21), 3 + r.i(3));
      for (let j = 0; j < z; j++)
        for (let i = 0; i < n - (j % 2); i++) {
          const x = (i - (n - 1 - (j % 2)) / 2) * 2 * R,
            y = R + j * 0.215,
            o = 0.62 + r.r(-0.04, 0.04),
            k = R * r.r(0.88, 1.04),
            c = vary(r, SCHNITT, 0.16),
            p = (a) => m.at(x + Math.cos(a) * k, y + Math.sin(a) * k, o);
          g.tube(m.at(x, y, 0.08), m.at(x, y, o), k, vary(r, PAL.wood[r.i(3)], 0.2), 6);
          for (const a of [0, Math.PI]) g.quad(p(a), p(a + 1.047), p(a + 2.094), p(a + 3.142), c);
        }
      als(g, M.wood, () => {
        for (const e of [-1, 1]) g.hx(m, e * (b / 2 + 0.04) - 0.045, e * (b / 2 + 0.04) + 0.045, -0.3, z * 0.215 + 0.2, 0.2, 0.3, vary(r, PAL.timber[1], 0.12));
      });
    },
  },
  // Spieße an einem Rechen, Schilde davor
  waffen: {
    t: 0.6, b: 1.3, h: 1.9, eins: 1,
    bau({ g, Q, m, w, H, r }) {
      const b = Math.min(w - 0.25, 2),
        l = Math.min(2.3, H - 0.25),
        t = () => vary(r, Q.tc, 0.12);
      als(g, M.wood, () => {
        for (const v of [0.5, 1.25]) g.hx(m, -b / 2, b / 2, v, v + 0.09, 0.2, 0.3, t());
        for (const e of [-1, 1]) g.hx(m, e * (b / 2 - 0.08) - 0.05, e * (b / 2 - 0.08) + 0.05, -0.2, 1.38, 0.14, 0.24, t());
      });
      for (let i = 0, n = Math.max(3, Math.round(b / 0.26)); i < n; i++) {
        const x = (i / (n - 1) - 0.5) * (b - 0.4) + r.r(-0.04, 0.04),
          h = l * r.r(0.9, 1),
          c = m.at(x + r.r(-0.05, 0.05), h, 0.2);
        g.tube(m.at(x, 0, 0.5), c, 0.02, vary(r, PAL.wood[2], 0.15), 4);
        g.tube(c, m.at(x, h + 0.24, 0.17), 0.028, IRON, 4);
      }
      als(g, 0, () => {
        for (const x of w > 1.8 ? [-0.45, 0.4] : [0.1]) schild(g, m, x, 0.62 + r() * 0.1, 0.46, r, Q);
      });
      if (r.is(0.5)) mini.barrel(g, fr(m, (b / 2 + 0.1) * r.p([-1, 1]) * 0.8, 0.75), r);
    },
  },
  // Bank an der Wand, daneben ein Topf
  bank: {
    t: 0.8, b: 1.6, h: 1.6,
    bau({ g, Q, m, w, r }) {
      const b = Math.min(w - 0.3, 2.1);
      if (r.is(0.5))
        // aus Stein, in die Mauer gebunden
        als(g, M.stone, () => {
          for (const e of [-1, 0, 1]) g.hx(m, e * (b / 2 - 0.2) - 0.14, e * (b / 2 - 0.2) + 0.14, -0.3, 0.4, 0, 0.4, P.stoneC(r, Q.sc, 0.6));
          for (const e of [-1, 1]) g.hx(m, e > 0 ? 0.005 : -b / 2, e > 0 ? b / 2 : -0.005, 0.4, 0.53, -0.02, 0.5, vary(r, Q.lt, 0.12));
        });
      else mini.bench(g, fr(m, 0, 0.42), r);
      if (w > 2.1) for (const e of r.p([[1], [-1], [-1, 1]])) mini.pot(g, fr(m, e * (w / 2 - 0.2), 0.35), r);
    },
  },
  // Säcke, Kisten und Fässer im Stapel
  waren: {
    t: 0.75, b: 1.3, h: 1.3,
    bau({ g, m, w, r }) {
      const k = r.p(['sack', 'kiste', 'kiste', 'fass']),
        b = Math.min(w - 0.1, 1.9);
      if (k === 'sack') {
        // Säcke stehen in zwei Reihen an der Wand
        for (let x = 0.27 - b / 2, i = 0; x < b / 2 - 0.2; x += 0.5, i++) for (const z of i % 2 ? [0.32] : [0.32, 0.7]) mini.sack(g, fr(m, x + r.r(-0.05, 0.05), z, r.r(-0.5, 0.5)), r);
        return;
      }
      for (const [x, y] of STAPEL[k]) {
        if (Math.abs(x) + MASS[k].b / 2 > b / 2) continue;
        if (y > 0.5 && r.is(0.25)) break; // schon etwas davon geholt
        stueck(g, k, r, fr(m, x, 0.42 + r.r(-0.03, 0.03), r.r(-0.07, 0.07), y));
      }
      if (k === 'fass') stueck(g, 'kiste', r, fr(m, r.r(-0.3, 0.3), 0.4, r.r(-0.1, 0.1), 0.83));
      else if (w > 2.3) mini.barrel(g, fr(m, r.p([-1, 1]) * (w / 2 - 0.15), 0.45), r);
    },
  },
  // Vorrat für die Bauleute: behauene Steine, Mörtelkübel
  steine: {
    t: 1.05, b: 1.5, h: 1,
    bau({ g, Q, m, w, r }) {
      const n = Math.max(2, Math.round((w - 0.5) / 0.55));
      als(g, M.stone, () => {
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < n - j; i++) {
            if (j === 2 && r.is(0.4)) continue;
            const x = (i - (n - j - 1) / 2) * 0.56;
            g.hx(m, x - 0.26, x + 0.26, j * 0.3 - (j ? 0 : 0.15), j * 0.3 + 0.29, 0.12 + r() * 0.06, 0.52 + r() * 0.08, P.stoneC(r, mixc(Q.sc, Q.lt, 0.4), 0.7));
          }
      });
      for (let i = 0; i < 3; i++) {
        const p = m.at(r.r(-w / 2, w / 2) * 0.8, 0.02, r.r(0.75, 0.95));
        rough(g, p[0], p[1], p[2], r.r(0.16, 0.26), P.stoneC(r, Q.sc), r);
      }
      const f = fr(m, r.p([-1, 1]) * (w / 2 - 0.3), 0.76);
      g.cyl(f, 0, 0, 0, 0.2, 0.25, 0.3, 9, vary(r, PAL.wood[1], 0.12));
      g.cyl(f, 0, 0.28, 0, 0.21, 0.21, 0.035, 9, vary(r, PAL.plaster[3], 0.1));
    },
  },
  // Leiter auf den offenen Wehrgang
  leiter: {
    t: 1.25, b: 0.9, h: 2.4, eins: 1, wand: 1,
    bau({ g, Q, m, H, r }) {
      const x = r.r(-0.2, 0.2),
        A = (e, k) => m.at(x + e * 0.22, lerp(-0.1, H + 0.95, k), lerp(1.05, 0.2, k)),
        n = Math.round(H / 0.31);
      als(g, M.wood, () => {
        for (const e of [-1, 1]) g.tube(A(e, 0), A(e, 1), 0.04, vary(r, Q.tc, 0.1), 5);
        for (let i = 1; i < n; i++) g.tube(A(-1.1, i / n), A(1.1, i / n), 0.032, vary(r, Q.tc, 0.12), 4);
      });
    },
  },
  // Schleppdach auf zwei Pfosten, darunter Holz, Heu oder Waren
  schuppen: {
    t: 1.75, b: 2, h: 2.7, wand: 1,
    bau({ g, Q, m, w, H, r }) {
      const b = Math.min(w + 0.3, 3.1) / 2,
        d = r.r(1.25, 1.5),
        y1 = Math.min(H - 0.55, r.r(2.5, 2.8)),
        y0 = 1.8,
        rk = r.p(['schindel', 'schindel', Q.rk]),
        t = () => vary(r, Q.tc, 0.12);
      als(g, M.wood, () => {
        for (const e of [-1, 1]) {
          const x = e * (b - 0.12);
          g.hx(m, x - 0.08, x + 0.08, m.gr(x, d) - 0.3, y0 + 0.06, d - 0.08, d + 0.08, t());
          g.beam(m, x, y0 - 0.65, x - e * 0.6, y0 - 0.05, 0.1, d - 0.05, d + 0.05, t());
        }
        g.hx(m, -b, b, y0 - 0.02, y0 + 0.13, d - 0.08, d + 0.08, t());
        g.hx(m, -b, b, y1 - 0.2, y1 - 0.06, 0, 0.13, t());
      });
      lean(g, m, -b - 0.12, b + 0.12, y1, y0 + 0.02, d + 0.32, { rk, rc: rk === Q.rk ? Q.rc : PAL.schindel[r.i(5)], tc: Q.tc }, r);
      DINGE[r.p(['holz', 'holz', 'heu', 'waren'])].bau({ g, Q, m, w: 2 * b - 0.4, H: y0, r });
    },
  },
  // Heu für die Pferde, eine Gabel lehnt daran
  heu: {
    t: 1.1, b: 1.5, h: 1.4,
    bau({ g, m, w, r }) {
      const f = fr(m, 0, 0.5),
        a = Math.min(0.95, w / 2 - 0.05);
      g.sphere(f.p(0, 0.2, 0), a, 0.85, 0.5, HEU, 0, 10, 6);
      for (let i = 0; i < 70; i++) {
        const q = r() * TAU,
          v = r.r(0.05, 1),
          s = Math.sqrt(1 - v * v);
        g.leaf(f.p(Math.sin(q) * s * a, 0.2 + v * 0.86, Math.abs(Math.cos(q)) * s * 0.52), 0.26, [Math.sin(q) * 0.5, 0.8, 0.5], vary(r, HEU, 0.2), K.solid);
      }
      g.tube(m.at(a - 0.1, -0.05, 0.95), m.at(a - 0.35, 1.5, 0.28), 0.022, PAL.wood[2], 4);
      for (const e of [-0.09, 0, 0.09]) g.tube(m.at(a - 0.35 + e * 0.4, 1.48, 0.28), m.at(a - 0.38 + e, 1.82, 0.22), 0.013, IRON, 3);
    },
  },
  // Beet, darüber Spalierobst flach an der warmen Mauer
  beet: {
    t: 0.95, b: 1.6, h: 1.5, wand: 1,
    bau({ g, Q, m, w, H, r }) {
      const b = Math.min(w - 0.1, 2.6),
        h = Math.min(H - 0.5, 2.5),
        c = r.p([hex(0x4f7a2c), hex(0x5f8a34), hex(0x47702f)]),
        ob = r.p([hex(0xc8402e), hex(0xd99a2b), hex(0xb7c24a), null]),
        [n0, n1] = [m.at(0, 0, 0), m.at(0, 0, 1)],
        N = [n1[0] - n0[0], 0.4, n1[2] - n0[2]];
      herbBed(g, fr(m, 0, 0.5), b, 0.72, r, { lt: Q.lt });
      g.tube(m.at(0, 0.1, 0.2), m.at(0, h, 0.2), 0.045, PAL.timber[3], 5);
      for (let v = 0.75, i = 0; v < h; v += 0.55, i++) {
        const a = (b / 2 - 0.1) * (1 - i * 0.1);
        for (const e of [-1, 1]) g.tube(m.at(0, v, 0.2), m.at(e * a, v + 0.12, 0.2), 0.025, PAL.timber[3], 4);
        for (let x = -a; x <= a; x += 0.13) g.leaf(m.at(x + r.r(-0.06, 0.06), v + Math.abs(x / a) * 0.12 + r.r(-0.1, 0.13), 0.2 + r() * 0.12), r.r(0.16, 0.24), N, vary(r, c, 0.28));
        if (ob) for (let k = 0; k < 3; k++) g.sphere(m.at(r.r(-a, a), v - 0.04, 0.3), 0.06, 0.06, 0.06, vary(r, ob, 0.15), 0, 5, 4);
      }
    },
  },
  // Wandbrunnen: Wasser läuft aus der Mauer in einen Trog
  brunnen: {
    t: 1, b: 1.5, h: 2.2, eins: 1, wand: 1,
    bau({ g, Q, m, r }) {
      const lt = () => vary(r, Q.lt, 0.12);
      als(g, M.stone, () => {
        for (const e of [-1, 1]) {
          g.hx(m, e * 0.62 - 0.15, e * 0.62 + 0.15, -0.3, 1.3, -0.05, 0.22, lt());
          g.hx(m, e * 0.68 - 0.1, e * 0.68 + 0.1, -0.3, 0.55, 0.2, 0.85, lt());
        }
        g.arc(m, 0, 1.3, 0.47, 0.77, 0, Math.PI, 7, -0.05, 0.22, lt);
        // Rückwand unter dem Bogen, oben schmaler
        g.hx(m, -0.48, 0.48, 0.3, 1.32, -0.05, 0.13, vary(r, Q.lt, 0.08));
        g.hq(m, -0.48, 0.48, -0.25, 0.25, 1.32, 1.74, -0.05, 0.13, vary(r, Q.lt, 0.08));
        g.hx(m, -0.6, 0.6, -0.3, 0.52, 0.68, 0.85, lt());
        g.hx(m, -0.6, 0.6, -0.2, 0.25, 0.05, 0.7, vary(r, Q.sc, 0.1));
        g.sphere(m.at(0, 1.2, 0.13), 0.17, 0.19, 0.13, Q.lt, 0, 8, 6);
      });
      g.box(fr(m, 0, 0.41), 0, 0.38, 0, 1.2, 0.05, 0.56, WASSER);
      g.tube(m.at(0, 1.14, 0.15), m.at(0, 1.12, 0.36), 0.035, IRON, 5);
      for (let i = 0; i < 4; i++) {
        const q = (t) => m.at(0, 1.1 - t * t * 0.68, 0.35 + t * 0.14);
        g.tube(q(i / 4), q((i + 1) / 4), 0.022, mixc(WASSER, HELL, 0.55), 4);
      }
      if (r.is(0.6)) g.cyl(fr(m, r.p([-1, 1]) * 1.02, 0.45), 0, 0, 0, 0.13, 0.17, 0.27, 9, vary(r, PAL.wood[r.i(3)], 0.12));
    },
  },
  // Bildstock an der Wand mit einem Licht
  bild: {
    t: 0.45, b: 0.9, h: 2.2, eins: 1, wand: 1,
    bau({ g, Q, m, r }) {
      als(g, M.stone, () => {
        g.hq(m, -0.1, 0.1, -0.3, 0.3, 0.92, 1.18, -0.03, 0.06, vary(r, Q.lt, 0.1), 0, 0.3);
        g.hx(m, -0.36, 0.36, 1.18, 1.27, -0.03, 0.36, vary(r, Q.lt, 0.1));
      });
      als(g, M.wood, () => {
        for (const e of [-1, 1]) g.hx(m, e * 0.26 - 0.04, e * 0.26 + 0.04, 1.27, 1.85, 0, 0.26, vary(r, Q.tc, 0.1));
        g.hx(m, -0.24, 0.24, 1.27, 1.86, 0, 0.12, Q.pt);
        g.hq(m, -0.3, 0.3, -0.02, 0.02, 1.84, 2.14, 0, 0.2, vary(r, Q.tc, 0.1));
        for (const e of [-1, 1]) g.hq(m, ...(e > 0 ? [0.3, 0.42, -0.02, 0.1] : [-0.42, -0.3, -0.1, 0.02]), 1.83, 2.2, 0, 0.34, vary(r, Q.rc, 0.12));
      });
      // Figur, Kerze und Blumen
      g.cyl(fr(m, 0, 0.19, 0, 1.27), 0, 0, 0, 0.1, 0.045, 0.32, 7, r.p([hex(0x2f6d8f), hex(0xc23b2e)]));
      g.sphere(m.at(0, 1.65, 0.19), 0.05, 0.06, 0.05, hex(0xe8c39a), 0, 6, 5);
      const p = m.at(0.15, 1.34, 0.28);
      g.sphere(p, 0.03, 0.05, 0.03, hex(0xffb850), K.glow, 5, 4);
      g.out.lamps.push([p[0], p[2], 2.2, p[1]]);
      for (let i = 0; i < 6; i++) g.leaf(m.at(r.r(-0.3, 0.3), 1.33, 0.31), 0.12, [0, 1, 0], r.p([Q.pt, HELL, hex(0xd9a233)]), K.cloth);
    },
  },
  // Wäsche zwischen zwei Haken
  waesche: {
    t: 0.85, b: 2.1, h: 2.4, wand: 1,
    bau({ g, m, w, H, r }) {
      const v = Math.min(H - 0.3, 2.25),
        a = w / 2 - 0.05;
      als(g, M.wood, () => {
        for (const e of [-1, 1]) {
          g.hx(m, e * a - 0.04, e * a + 0.04, v - 0.04, v + 0.05, 0, 0.62, PAL.timber[1]);
          g.beam({ at: (x, y, o) => m.at(e * a + o, y, x) }, 0.02, v - 0.45, 0.42, v, 0.06, -0.03, 0.03, PAL.timber[1]);
        }
      });
      laundry(g, m.at(-a, v + 0.05, 0.56), m.at(a, v + 0.05, 0.56), r);
      if (r.is(0.5)) g.cyl(fr(m, r.r(-0.5, 0.5), 0.5), 0, 0, 0, 0.24, 0.32, 0.26, 10, vary(r, KORB, 0.12));
    },
  },
};
// Was passt wozu? [Ding, Gewicht]. VOLL: so oft ist ein Feld besetzt
const WOHIN = {
    wache: [['waffen', 4], ['bank', 3], ['waren', 1], ['tuer', 2], ['heu', 2]],
    strasse: [['bank', 3], ['brunnen', 2], ['tuer', 3], ['bild', 2], ['beet', 1], ['waren', 2], ['schuppen', 1]],
    haus: [['beet', 3], ['waesche', 2], ['holz', 3], ['bank', 2], ['tuer', 1], ['schuppen', 1], ['waren', 1]],
    hof: [['heu', 3], ['schuppen', 2], ['holz', 3], ['waren', 2], ['steine', 1]],
    sonst: [['tuer', 4], ['schuppen', 3], ['holz', 2], ['waffen', 1], ['leiter', 1], ['steine', 2], ['waren', 2], ['beet', 2]],
  },
  VOLL = { wache: 1, strasse: 0.85, haus: 0.85, hof: 0.8, sonst: 0.7 },
  AN_HOLZ = ['waffen', 'holz', 'waren', 'heu', 'steine', 'bank']; // was vor einer Palisade stehen kann
// Gibt die Stellen, an denen die Wand vergeben ist. F: Felder, m: Stadtseite mit Höhe über Null, gr(u, o) Boden. nur: [von, bis] und zu: Umgebung, wenn ein Haus sich einrichtet
export function einrichten(Q, it, ctx, F, m, gr, { L, belegt, nass, offen = false, nur = null, zu = null }) {
  const { g } = Q,
    sd = it.ws ?? it.seed,
    ek = it.ek || [0.35, 0.35],
    schon = new Set(),
    breit = [], // hier hängt keine Fackel mehr
    pal = it.st === 'palisade';
  let vor = '';
  for (const e of F) {
    const r = rng(sd, 85, e.k, e.i),
      // ein Feld gehört dem Haus oder der Mauer, je nachdem, wo seine Mitte liegt. An der Grenze wird es schmaler
      platz = nur ? Math.min(e.u - nur[0], nur[1] - e.u) : Math.min(9, ...(it.bl || []).map(([a, b]) => Math.max(a - e.u, e.u - b))),
      w = Math.min(e.w, 3, 2 * platz, 2 * (e.u - ek[0]), 2 * (L - ek[1] - e.u)),
      h = w / 2;
    if (w < 0.9 || nass(e.u, h + 0.3)) continue;
    const y = [-h * 0.85, 0, h * 0.85].flatMap((a) => [gr(e.u + a, 0.3), gr(e.u + a, 0.9)]),
      hi = Math.max(...y),
      lo = Math.min(...y);
    if (lo < WL + 0.25) continue;
    // so weit ist davor frei: Wege, Häuser und kleine Dinge zählen
    let t = 0;
    for (const o of [0.4, 0.7, 0.95, 1.3, 1.75]) {
      if (
        ![-1, -0.4, 0.4, 1].every((a) => {
          const p = m.at(e.u + a * h * 0.9, 0, o);
          return ctx.free(p[0], p[2], 0.05);
        })
      )
        break;
      t = o + 0.1;
    }
    if (!t) continue;
    const p = m.at(e.u, 0, 1),
      q = ctx.nearPath(p[0], p[2]),
      wa = (it.wa & 1 && e.u < 3.6) || (it.wa & 2 && e.u > L - 3.6),
      hf = it.hf?.find(([a, b]) => e.u > a - 0.5 && e.u < b + 0.5),
      wo = zu || (wa ? 'wache' : q && q.d < q.p.w / 2 + 3.4 ? 'strasse' : hf ? hf[2] : 'sonst');
    if (!r.is(VOLL[wo])) {
      vor = '';
      continue;
    }
    const l = WOHIN[wo].filter(([k]) => {
      const D = DINGE[k];
      if (k === vor || (D.eins && schon.has(k)) || D.t > t + 0.16 || D.b > w || D.h > e.y - hi - 0.35 || (pal && !AN_HOLZ.includes(k)) || (k === 'leiter' && !offen)) return false;
      return hi - lo < (k === 'bild' ? 9 : k === 'tuer' ? 0.3 : D.t > 1 ? 0.35 : 0.5) && !belegt(e.u, h, D.wand);
    });
    if (!l.length) continue;
    let x = r() * l.reduce((s, q) => s + q[1], 0);
    const [k] = l.find((q) => (x -= q[1]) < 0) || l.at(-1),
      D = DINGE[k],
      // auf schrägem Boden steckt es oben ein wenig ein
      y0 = k === 'tuer' ? hi : (hi + lo) / 2,
      M_ = { at: (u, v, o) => m.at(e.u + u, y0 + v, o), gr: (u, o) => gr(e.u + u, o) - y0 };
    vor = k;
    schon.add(k);
    als(g, M.box, () => D.bau({ g, Q, m: M_, w, H: e.y - y0 - 0.35, r }));
    if (D.wand) breit.push([e.u - h * 0.8, e.u + h * 0.8, k]);
    if (D.t > 0.5) {
      const [a, b] = [-1, 1].map((s) => m.at(e.u + s * Math.max(0.1, h - 0.5), 0, D.t * 0.55));
      (g.out.tritt ??= []).push([a[0], a[2], b[0], b[2], D.t + 0.5]);
    }
    if (D.t > 0.5 && k !== 'tuer' && k !== 'waesche')
      for (let u = -h + 0.25; u < h; u += 0.55) {
        const p = m.at(e.u + u, 0, Math.min(D.t, 1.4) / 2);
        g.out.obst.push([p[0], p[2], D.t / 2]);
      }
  }
  // Sehr hohe Wände: oben Reihen kleiner Fenster der Kammern
  if (pal || nur) return breit;
  for (const e of F) {
    const r = rng(sd, 86, e.k, e.i),
      b = gr(e.u, 0.3);
    if (e.y - b < 5.6 || nass(e.u, 0.6) || e.u < 0.8 || e.u > L - 0.8 || e.w < 1.5 || !r.is(0.75) || it.bl?.some(([a, b]) => e.u > a && e.u < b)) continue;
    // Leitern und hohe Türen brauchen die Wand für sich
    const k = breit.find(([a, b]) => e.u > a && e.u < b)?.[2];
    if (k === 'leiter') continue;
    for (let v = e.y - 2.3; v > b + (k ? 3.9 : 3.2); v -= 2.3) P.win(g, { at: (u, a, o) => m.at(e.u + u, a, o) }, 0, v, 0.42, 0.72, r, { kind: 'arch', frame: Q.lt });
  }
  return breit;
}
