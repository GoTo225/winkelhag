// Gilden: Bäckerei, Brauerei, Glashütte, Seilerei, Glockengießerei, Münze. Menü, Auswahl und Größen
// Gebaut wird in gilde-back.js, gilde-brau.js, gilde-glas.js, gilde-seil.js, gilde-guss.js und gilde-muenze.js, Bausteine stehen in gilde-teile.js
import { FOOT, LEICHT, FELD } from './util.js';
import { feld } from './werk-teile.js';
import { baecker, BAECK } from './gilde-back.js';
import { brauer, BRAU } from './gilde-brau.js';
import { glashuette, GLAS } from './gilde-glas.js';
import { seiler, SEILER } from './gilde-seil.js';
import { giesser, GIESSER } from './gilde-guss.js';
import { muenzhaus, MUENZE } from './gilde-muenze.js';
const box = (name, t, h, w, d, pic) => ({ name, kind: 'box', o: { t, h }, w, d, pic: { seed: 3, ...pic } }),
  WAND = [[null, 'Zufall'], ['fach', 'Fachwerk'], ['ziegel', 'Backstein'], ['stein', 'Stein'], ['putz', 'Putz']],
  wahl = (formen, wand) => (it, { chips }) => {
    chips('bo', [[null, 'Zufall'], ...Object.entries(formen)], 'Bauform');
    if (wand) chips('mat', wand, 'Wände');
  },
  kurz = (b) => Math.min(b.w, b.d);
// Je Gebäude: Bau, Name, geschätzte Höhe, Menü, Auswahl
const ALLE = [
  [baecker, 'baecker', 'Bäckerei', (b) => 3 + b.h * 2.6 + kurz(b) * 0.55, box('Bäckerei', 'baecker', 2, 9, 8.5, { w: 8, d: 7.5, h: 1, bo: 'giebel' }), wahl(BAECK, WAND)],
  [brauer, 'brauer', 'Brauerei', (b) => 5.5 + b.h * 2.2 + kurz(b) * 0.5, box('Brauerei', 'brauer', 2, 11, 9.5, { w: 10, d: 8.5, h: 1, bo: 'fass' }), wahl(BRAU, WAND)],
  [glashuette, 'glashuette', 'Glashütte', (b) => 3 + b.h * 0.9 + kurz(b) * 0.75, box('Glashütte', 'glashuette', 2, 10, 10, { w: 8.5, d: 8.5, h: 1, bo: 'kegel' }), wahl(GLAS)],
  [seiler, 'seiler', 'Seilerei', (b) => 6 + b.h * 1.8, box('Seilerei', 'seiler', 2, 18, 5.5, { w: 12, d: 5, h: 2, bo: 'offen' }), wahl(SEILER, [...WAND, ['holz', 'Holz']])],
  [giesser, 'giesser', 'Glockengießerei', (b) => 6.5 + b.h * 1.2 + kurz(b) * 0.3, box('Glockengießerei', 'giesser', 2, 11, 10, { w: 9, d: 8.5, h: 1, bo: 'stuhl' }), wahl(GIESSER, WAND)],
  [muenzhaus, 'muenze', 'Münze', (b) => 5 + b.h * 2.4 + kurz(b) * 0.4, box('Münze', 'muenze', 2, 11, 10, { w: 9, d: 8.5, h: 1, bo: 'kuppel' }), wahl(MUENZE, WAND.filter((e) => e[0] !== 'fach'))],
];
export const GILDE = { build: {}, names: {}, hoch: {}, panel: {}, menu: { werk: [], leben: [] } };
for (const [bau, t, name, hoch, eintrag, panel] of ALLE) {
  FOOT[t] = LEICHT[t] = 1; // LEICHT: leichte Fassung beim Ziehen, siehe ctx.lo
  FELD[t] = feld;
  GILDE.build[t] = bau;
  GILDE.names[t] = name;
  GILDE.hoch[t] = hoch;
  GILDE.panel[t] = panel;
  GILDE.menu[t === 'muenze' ? 'leben' : 'werk'].push(eintrag);
}
