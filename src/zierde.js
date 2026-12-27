// Schmuck für Plätze, Höfe und Gärten: Brunnen, Denkmäler, Fest, Markt, Garten, Alltag. Menü Deko.
// Hier stehen Werkzeuge und Auswahl, gebaut wird in zierde-*.js mit Bausteinen aus zierde-teile.js
import { KLEIN } from './util.js';
import { marktbrunnen, ziehbrunnen, waschplatz, BRUNNEN, ZIEH, WASCH } from './zierde-brunnen.js';
import { denkmal, DENKMAL } from './zierde-denkmal.js';
import { linde, maibaum, buehne, banner, lager, LINDE, MAI, BUEHNE, BANNER, LAGER } from './zierde-fest.js';
import { stand, ofen, STAND, BAU, OFEN } from './zierde-markt.js';
import { laube, pavillon, sitz, blumen, holzstapel, leine, tauben, lampe, LAUBE, PAVILLON, SITZ, BLUMEN, HOLZ, LEINE, TAUBEN, LAMPE } from './zierde-garten.js';
import { TUCH } from './zierde-teile.js';
// art: [Name, Bauplan, Sorten, Werkzeug, Höhe, Größe als [Breite, Tiefe] oder Halbmesser, Stoff wählbar, Bild]
// groß (2): steht im Weg wie ein Bau, Nachbarn halten Abstand. klein (1): schiebt niemanden
const ART = {
  zBrunnen: { n: 'Marktbrunnen', f: marktbrunnen, so: BRUNNEN, r: 2.6, h: 5, g: 2, bild: { so: 'figur', r: 2.5, seed: 12 } },
  zZieh: { n: 'Ziehbrunnen', f: ziehbrunnen, so: ZIEH, h: 3.6, g: 1, b: [3.2, 3], bild: { so: 'haspel', seed: 5 } },
  zDenkmal: { n: 'Denkmal', f: denkmal, so: DENKMAL, h: 4.5, g: 1, b: [3.2, 3.2], bild: { so: 'reiter', seed: 8 } },
  zWasch: { n: 'Waschplatz', f: waschplatz, so: WASCH, h: 2.6, g: 1, b: [4, 3.2], bild: { so: 'haus', seed: 3 } },
  zLinde: { n: 'Dorflinde', f: linde, so: LINDE, r: 3, h: 7.5, g: 2, bild: { so: 'tanz', r: 3, seed: 4 } },
  zMai: { n: 'Maibaum', f: maibaum, so: MAI, h: 10, g: 1, stoff: 1, bild: { so: 'kranz', seed: 6 } },
  zBuehne: { n: 'Gauklerbühne', f: buehne, so: BUEHNE, w: 6, d: 4, h: 5, g: 2, stoff: 1, bild: { so: 'vorhang', seed: 2 } },
  zLager: { n: 'Zelt', f: lager, so: LAGER, r: 2, h: 5, g: 2, stoff: 1, bild: { so: 'rund', seed: 3 } },
  zBanner: { n: 'Banner', f: banner, so: BANNER, h: 6, g: 1, wiese: 1, stoff: 1, bild: { so: 'standarte', seed: 5 } },
  zStand: { n: 'Händlerstand', f: stand, so: STAND, h: 3.4, g: 1, b: [3.4, 3.4], stoff: 1, mehr: [['ba', BAU, 'Bau']], bild: { so: 'obst', ba: 'pult', seed: 7 } },
  zOfen: { n: 'Backofen', f: ofen, so: OFEN, h: 4, g: 1, b: [4, 3.4], bild: { so: 'lehm', seed: 4 } },
  zPavillon: { n: 'Pavillon', f: pavillon, so: PAVILLON, r: 2.2, h: 5, g: 2, bild: { so: 'holz', seed: 6 } },
  zLaube: { n: 'Rosenlaube', f: laube, so: LAUBE, w: 3.4, d: 2.8, h: 3.4, g: 2, bild: { so: 'pergola', seed: 5 } },
  zSitz: { n: 'Sitzplatz', f: sitz, so: SITZ, h: 2.6, g: 1, b: [3.2, 3], bild: { so: 'tafel', seed: 5 } },
  zBlumen: { n: 'Blumenschmuck', f: blumen, so: BLUMEN, h: 2, g: 1, b: [2.6, 2.2], bild: { so: 'wagen', seed: 8 } },
  zLampe: { n: 'Laternen', f: lampe, so: LAMPE, h: 3.4, g: 1, wiese: 1, bild: { so: 'doppel', seed: 4 } },
  zTauben: { n: 'Taubenschlag', f: tauben, so: TAUBEN, h: 4.6, g: 1, wiese: 1, bild: { so: 'rund', seed: 2 } },
  zHolz: { n: 'Holzstapel', f: holzstapel, so: HOLZ, h: 2.2, g: 1, b: [2.8, 3], bild: { so: 'miete', seed: 3 } },
  zLeine: { n: 'Wäscheleine', f: leine, so: LEINE, h: 2.4, g: 1, wiese: 1, bild: { so: 'zwei', seed: 4 } },
};
for (const [t, a] of Object.entries(ART)) KLEIN[t] = a.g;
const je = (fn) => Object.fromEntries(Object.entries(ART).map(([t, a]) => [t, fn(a, t)]));
export const ZIERDE = {
  build: je((a) => a.f),
  names: je((a) => a.n),
  hoch: je((a) => (it) => (typeof a.h === 'function' ? a.h(it) : a.h)),
  menu: {
    deko: Object.entries(ART).map(([t, a]) => ({
      name: a.n,
      kind: a.r ? 'round' : a.w ? 'box' : 'spot',
      o: { t, h: 1 },
      r: a.r,
      w: a.w,
      d: a.d,
      bild: (c) => a.f({ t, x: 0, z: 0, rot: 0.35, h: 1, seed: 1, ...(a.w ? { w: a.w, d: a.d } : a.r ? { r: a.r } : {}), ...a.bild }, c),
    })),
  },
  panel: je((a) => (it, { chips, sw }) => {
    chips('so', [[null, 'Zufall'], ...a.so], 'Sorte');
    for (const [k, l, n] of a.mehr || []) chips(k, l, n);
    if (a.stoff) sw('fc', TUCH, 'Stoff');
  }),
  measure: je((a) => (it, was) => (was === 'rot' ? Math.round((((it.rot * 180) / Math.PI) % 360) + 360) % 360 + ' Grad' : it.r ? String(Math.round(it.r * 20) / 10).replace('.', ',') + ' m breit' : it.w ? [it.w, it.d].map((v) => String(Math.round(v * 10) / 10).replace('.', ',')).join(' × ') + ' m' : a.n)),
  // unter dem Stück und dicht daneben wächst kein hohes Gras
  paint: je((a) => (it, { poly, c1 }) => {
    if (a.wiese) return;
    const [w, d] = it.w ? [it.w / 2, it.d / 2] : a.b ? [a.b[0] / 2, a.b[1] / 2] : [0, 0],
      R = it.r || 1.3,
      [c, s] = [Math.cos(it.rot || 0), Math.sin(it.rot || 0)];
    for (const [m, col] of [[0.8, 'rgb(0,50,0)'], [0.4, 'rgb(0,60,0)'], [0.05, 'rgb(0,150,0)']])
      poly(
        c1,
        Array.from({ length: 24 }, (_, i) => {
          const q = (i / 24) * Math.PI * 2;
          // Rechtecke bekommen runde Ecken
          let [x, z] = [Math.sin(q), Math.cos(q)];
          if (w) (x = Math.sign(x) * (Math.abs(x) ** 0.3 * w + m)), (z = Math.sign(z) * (Math.abs(z) ** 0.3 * d + m));
          else (x *= R + m), (z *= R + m);
          return { x: it.x + x * c + z * s, z: it.z - x * s + z * c };
        }),
        col,
      );
  }),
};
