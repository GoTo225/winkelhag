// Wissen und Heilen: Apotheke, Bibliothek, Sternwarte, Alchemistenturm, Spital, Theater
// Gebaut wird in gelehrt-*.js, Bausteine stehen in gelehrt-teile.js
import { FOOT, LEICHT } from './util.js';
import { apotheke, APOTHEKE } from './gelehrt-apotheke.js';
import { bibliothek, BIBLIOTHEK } from './gelehrt-bibliothek.js';
import { sternwarte, STERNWARTE, KUPPELTON } from './gelehrt-stern.js';
Object.assign(FOOT, { apotheke: 1, bibliothek: 1, sternwarte: 1 });
Object.assign(LEICHT, { apotheke: 1, bibliothek: 1, sternwarte: 1 });
const build = { apotheke, bibliothek, sternwarte },
  wahl = (o) => [[null, 'Zufall'], ...Object.entries(o)],
  WAND = [[null, 'Zufall'], ['putz', 'Putz'], ['stein', 'Quader'], ['ziegel', 'Backstein']],
  bild = (o) => (ctx) => build[o.t]({ x: 0, z: 0, rot: 0.45, h: 2, ...o }, { ...ctx, pic: true, bs: [] });
export const GELEHRT = {
  build,
  names: { apotheke: 'Apotheke', bibliothek: 'Bibliothek', sternwarte: 'Sternwarte' },
  hoch: { apotheke: (i) => (i.h || 2) * 2.5 + 4, bibliothek: (i) => 5.5 + (i.h || 2) * 1.3 + Math.min(i.w, i.d) * 0.4, sternwarte: (i) => 5 + (i.h || 3) * 1.6 + i.r },
  menu: {
    leben: [
      { name: 'Apotheke', kind: 'box', o: { t: 'apotheke', h: 2 }, w: 9, d: 7.5, bild: bild({ t: 'apotheke', w: 7.4, d: 6.4, seed: 5, bo: 'giebel' }) },
      { name: 'Bibliothek', kind: 'box', o: { t: 'bibliothek', h: 2 }, w: 11, d: 8.5, bild: bild({ t: 'bibliothek', w: 9.6, d: 8, seed: 5, bo: 'kuppel' }) },
      { name: 'Sternwarte', kind: 'round', o: { t: 'sternwarte', h: 3 }, r: 3, bild: bild({ t: 'sternwarte', r: 2.8, h: 2, seed: 4, bo: 'turm' }) },
    ],
  },
  panel: {
    apotheke(it, { chips }) {
      chips('bo', wahl(APOTHEKE), 'Bauform');
      chips('mat', [[null, 'Zufall'], ['fach', 'Fachwerk'], ['putz', 'Putz']], 'Wände');
    },
    bibliothek(it, { chips }) {
      chips('bo', wahl(BIBLIOTHEK), 'Bauform');
      chips('mat', WAND, 'Wände');
    },
    sternwarte(it, { chips }) {
      chips('bo', wahl(STERNWARTE), 'Bauform');
      chips('mat', [...WAND, ['feld', 'Feldstein']], 'Wände');
      chips('kt', [[null, 'Zufall'], ...Object.entries(KUPPELTON).map(([k, v]) => [k, v[0]])], 'Kuppel');
    },
  },
};
