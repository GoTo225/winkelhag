// Spiel und Wunder: Falknerei, Turnierplatz, Heckenlabyrinth, Gauklerlager, Stelzenhaus, Pilzhaus. Jedes Gebäude hat seine Datei wunder-*.js
import { wahl } from './wunder-teile.js';
import { falknerei, FALKEN, falkenBoden } from './wunder-falken.js';
import { turnier, TURNIER, turnierBoden } from './wunder-turnier.js';
import { irrgarten, IRRGARTEN, MITTE, irrBoden } from './wunder-irrgarten.js';
import { gauklerlager, GAUKLER, gauklerBoden } from './wunder-gaukler.js';
import { stelzenhaus, STELZEN, stelzenForm } from './wunder-stelzen.js';
import { pilzhaus, PILZ, HUT, pilzForm } from './wunder-pilz.js';
const bild = (bau, o) => (c) => bau({ x: 0, z: 0, rot: 0, seed: 7, h: 2, ...o }, { ...c, bs: [], ws: [], pic: true });
export const WUNDER = {
  build: { falknerei, turnier, irrgarten, gauklerlager, stelzenhaus, pilzhaus },
  names: { falknerei: 'Falknerei', turnier: 'Turnierplatz', irrgarten: 'Heckenlabyrinth', gauklerlager: 'Gauklerlager', stelzenhaus: 'Stelzenhaus', pilzhaus: 'Pilzhaus' },
  menu: {
    bes: [
      { name: 'Falknerei', kind: 'box', o: { t: 'falknerei', h: 2 }, w: 9, d: 8, bild: bild(falknerei, { bf: 'voliere', w: 8, d: 7 }) },
      { name: 'Heckenlabyrinth', kind: 'box', o: { t: 'irrgarten', h: 1 }, w: 15, d: 15, bild: bild(irrgarten, { bf: 'eckig', mi: 'pavillon', w: 11, d: 11 }) },
      { name: 'Pilzhaus', kind: 'round', o: { t: 'pilzhaus', h: 2 }, r: 2.6, bild: bild(pilzhaus, { bf: 'riese', r: 2.4, rc: 1 }) },
    ],
    hafen: [{ name: 'Stelzenhaus', kind: 'box', o: { t: 'stelzenhaus', h: 2 }, w: 7, d: 6.5, bild: bild(stelzenhaus, { bf: 'huette', w: 6, d: 6 }) }],
    leben: [
      { name: 'Turnierplatz', kind: 'box', o: { t: 'turnier', h: 1 }, w: 17, d: 13, bild: bild(turnier, { bf: 'ritter', w: 13, d: 10 }) },
      { name: 'Gauklerlager', kind: 'box', o: { t: 'gauklerlager', h: 1 }, w: 14, d: 13, bild: bild(gauklerlager, { bf: 'zelt', w: 11, d: 10 }) },
    ],
  },
  panel: {
    falknerei: (it, { chips }) => chips('bf', wahl(FALKEN), 'Form'),
    turnier: (it, { chips }) => chips('bf', wahl(TURNIER), 'Form'),
    gauklerlager: (it, { chips }) => chips('bf', wahl(GAUKLER), 'Form'),
    stelzenhaus: (it, { chips }) => chips('bf', wahl(STELZEN), 'Form'),
    pilzhaus(it, { chips, sw }) {
      chips('bf', wahl(PILZ), 'Form');
      sw('rc', HUT, 'Hutfarbe');
    },
    irrgarten(it, { chips }) {
      chips('bf', wahl(IRRGARTEN), 'Form');
      chips('mi', wahl(MITTE), 'In der Mitte');
      chips('hh', [[null, 'Zufall'], [1, 'Niedrig'], [2, 'Mittel'], [3, 'Hoch']], 'Hecke');
    },
  },
  hoch: { falknerei: (it) => (it.h || 2) * 2.1 + 6, turnier: () => 7, irrgarten: () => 4, gauklerlager: () => 6, stelzenhaus: (it) => (stelzenForm(it) === 'turm' ? 6 + (it.h || 2) * 1.6 : 6 + (it.h || 2) * 0.5), pilzhaus: (it) => (it.r || 2.6) * 1.1 + 2.5 + (it.h || 2) * (pilzForm(it) === 'spitz' ? 1.4 : 0.9) },
  offen: { falknerei: 1, turnier: 2, irrgarten: 2, gauklerlager: 2 },
  flach: { turnier: true, irrgarten: true, gauklerlager: true },
  paint: { falknerei: falkenBoden, turnier: turnierBoden, irrgarten: irrBoden, gauklerlager: gauklerBoden },
};
