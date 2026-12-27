// Handwerk: Wassermühle, Sägemühle, Töpferei, Färberei, Gerberei, Köhlerei, Wagnerei. Menü, Auswahl und Bewegtes.
// Gebaut wird in werk-wasser.js, werk-hof.js und werk-wald.js, Bausteine stehen in werk-teile.js
import { FOOT, hyp } from './util.js';
import { FELD } from './site.js';
import { feld } from './werk-teile.js';
import { wmuehle, saege } from './werk-wasser.js';
import { toepfer, faerber, gerber, STOFFE } from './werk-hof.js';
import { koehler, wagner } from './werk-wald.js';
Object.assign(FOOT, { wmuehle: 1, saege: 1, toepfer: 1, faerber: 1, gerber: 1, koehler: 1, wagner: 1 });
const build = { wmuehle, saege, toepfer, faerber, gerber, koehler, wagner },
  bild = (o) => (ctx) => build[o.t]({ x: 0, z: 0, rot: 0.45, h: 2, ...o }, { ...ctx, pic: true, bs: [] }),
  hoch = (a, b) => (it) => (it.h || 1) * a + Math.min(it.w, it.d) * 0.3 + b;
for (const t in build) FELD[t] = feld;
export const WERK = {
  build,
  names: { wmuehle: 'Wassermühle', saege: 'Sägemühle', toepfer: 'Töpferei', faerber: 'Färberei', gerber: 'Gerberei', koehler: 'Köhlerei', wagner: 'Wagnerei' },
  hoch: { wmuehle: hoch(2.55, 1.6), saege: hoch(2.4, 2), toepfer: hoch(2.5, 1.2), faerber: hoch(2.55, 1.2), gerber: hoch(2.55, 1.4), koehler: (it) => 2.2 + Math.min(it.w, it.d) * 0.12, wagner: hoch(2.5, 1.6) },
  menu: {
    werk: [
      { name: 'Wassermühle', kind: 'box', o: { t: 'wmuehle', h: 2 }, w: 9, d: 7, bild: bild({ t: 'wmuehle', w: 8, d: 6.4, seed: 12, form: 'quer' }) },
      { name: 'Sägemühle', kind: 'box', o: { t: 'saege', h: 1 }, w: 11, d: 7.5, bild: bild({ t: 'saege', w: 9.4, d: 6, seed: 7, h: 1, form: 'halle' }) },
      { name: 'Töpferei', kind: 'box', o: { t: 'toepfer', h: 1 }, w: 8, d: 8, bild: bild({ t: 'toepfer', w: 7, d: 7, seed: 9, h: 1, form: 'flasche' }) },
      { name: 'Färberei', kind: 'box', o: { t: 'faerber', h: 2 }, w: 9, d: 8.5, bild: bild({ t: 'faerber', w: 7.6, d: 7.6, seed: 4, h: 2, form: 'gestell', fa: 'bunt' }) },
      { name: 'Gerberei', kind: 'box', o: { t: 'gerber', h: 3 }, w: 8.5, d: 8, bild: bild({ t: 'gerber', w: 7, d: 7, seed: 5, h: 2, form: 'laube' }) },
      { name: 'Köhlerei', kind: 'box', o: { t: 'koehler', h: 2 }, w: 8, d: 7, bild: bild({ t: 'koehler', w: 6.4, d: 5.4, seed: 6, form: 'rund', hut: 0 }) },
      { name: 'Wagnerei', kind: 'box', o: { t: 'wagner', h: 1 }, w: 9, d: 7.5, bild: bild({ t: 'wagner', w: 7.4, d: 7, seed: 8, h: 1, form: 'halb', was: 'wagen' }) },
    ],
  },
  panel: {
    wmuehle(it, { chips }) {
      chips('form', [[null, 'Zufall'], ['giebel', 'Giebel'], ['quer', 'Quer'], ['turm', 'Mit Turm'], ['anbau', 'Mit Anbau']], 'Bauform');
      chips('mat', [[null, 'Zufall'], ['stein', 'Stein'], ['fach', 'Fachwerk']], 'Wände');
    },
    saege(it, { chips }) {
      chips('form', [[null, 'Zufall'], ['halle', 'Offene Halle'], ['schopf', 'Pultdach'], ['kammer', 'Mit Stube'], ['haus', 'Mit Boden']], 'Bauform');
    },
    toepfer(it, { chips }) {
      chips('form', [[null, 'Zufall'], ['flasche', 'Flasche'], ['kuppel', 'Kuppel'], ['lang', 'Lang']], 'Brennofen');
      chips('mat', [[null, 'Zufall'], ['stein', 'Stein'], ['fach', 'Fachwerk']], 'Wände');
    },
    faerber(it, { chips }) {
      chips('fa', [[null, 'Zufall'], ...Object.keys(STOFFE).map((k) => [k, { bunt: 'Bunt', blau: 'Blau', rot: 'Rot', gruen: 'Grün' }[k]])], 'Tücher');
      chips('form', [[null, 'Zufall'], ['gestell', 'Gestelle'], ['boden', 'Am Dach'], ['mast', 'Am Mast']], 'Trocknen');
    },
    gerber(it, { chips }) {
      chips('form', [[null, 'Zufall'], ['laube', 'Laubengang'], ['boden', 'Offener Boden'], ['winkel', 'Winkel']], 'Bauform');
      chips('mat', [[null, 'Zufall'], ['stein', 'Stein'], ['fach', 'Fachwerk']], 'Wände');
    },
    koehler(it, { chips }) {
      chips('form', [[null, 'Zufall'], ['rund', 'Rund'], ['lang', 'Lang'], ['zwei', 'Zwei']], 'Meiler');
      chips('hut', [[null, 'Zufall'], [0, 'Zelt'], [1, 'Nurdach'], [2, 'Blockhütte']], 'Hütte');
    },
    wagner(it, { chips }) {
      chips('was', [[null, 'Zufall'], ['wagen', 'Wagen'], ['zimmer', 'Fachwerk']], 'Arbeit');
      chips('form', [[null, 'Zufall'], ['halle', 'Offene Halle'], ['halb', 'Mit Stube'], ['giebel', 'Giebel']], 'Bauform');
    },
  },
  // Gischt am Mühlrad, nur nahe der Kamera
  life(W, scene, life) {
    let L = [],
      z = 0;
    return {
      build() {
        L = [];
        for (const it of W.items) if (it.t === 'wmuehle' || it.t === 'saege') L.push(...(W.M.get(it.id)?.out.gischt || []));
      },
      tick(t, dt) {
        if (!L.length || life.fx.calm.matches || (z += dt) < 0.09) return;
        z = 0;
        const c = life.cam?.position,
          p = L[(Math.random() * L.length) | 0];
        if (!c || hyp(p[0] - c.x, p[1] - c.y, p[2] - c.z) > 45) return;
        const r = () => Math.random() - 0.5;
        life.fx.put(0, p[0] + r() * p[3], p[1], p[2] + r() * p[3], r() * 0.8, 0.5 + Math.random() * 0.7, r() * 0.8, 0.7 + Math.random() * 0.5, 0.12 + Math.random() * 0.16, [0.86, 0.94, 0.96], 0, 0.5);
      },
    };
  },
};
