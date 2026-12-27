// Stadtbauten im Menü Besonderes: Rathaus, Zunfthaus, Uhrturm, Badehaus, Kornhaus und Schule.
// rathaus-teile.js hat die Bausteine, rathaus-bau.js Rathaus und Zunfthaus, rathaus-stadt.js die übrigen
import { FOOT, LEICHT } from './util.js';
import { rathaus, zunfthaus, HAUBEN, ZUNFT } from './rathaus-bau.js';
import { uhrturm, badehaus, kornhaus, schule } from './rathaus-stadt.js';
import { uhrzeit } from './rathaus-teile.js';
Object.assign(FOOT, { rathaus: 1, zunfthaus: 1, uhrturm: 1, badehaus: 1, kornhaus: 1, schule: 1 });
Object.assign(LEICHT, { rathaus: 1, zunfthaus: 1, uhrturm: 1, badehaus: 1, kornhaus: 1, schule: 1 }); // leichte Fassung beim Ziehen, siehe ctx.lo
const GIEBEL = [[null, 'Zufall'], ['treppe', 'Treppe'], ['volute', 'Schnecken'], ['welle', 'Geschweift'], ['spitz', 'Spitz'], ['fach', 'Fachwerk']],
  WAND = [[null, 'Zufall'], ['fach', 'Fachwerk'], ['ziegel', 'Backstein'], ['stein', 'Stein'], ['putz', 'Putz']],
  zufall = (l) => [[null, 'Zufall'], ...Object.entries(l)],
  box = (name, t, h, w, d, pic) => ({ name, kind: 'box', o: { t, h }, w, d, pic });
export const RATHAUS = {
  build: { rathaus, zunfthaus, uhrturm, badehaus, kornhaus, schule },
  names: { rathaus: 'Rathaus', zunfthaus: 'Zunfthaus', uhrturm: 'Uhrturm', badehaus: 'Badehaus', kornhaus: 'Kornhaus', schule: 'Schule' },
  hoch: {
    rathaus: (b) => 3.4 + b.h * 2.8 + Math.min(b.w, b.d) * 0.6,
    zunfthaus: (b) => 3.1 + b.h * 2.6 + Math.min(b.w, b.d) * 0.6,
    uhrturm: (b) => 5 + b.h * 2.1 + Math.min(b.w, b.d) * 1.4,
    badehaus: (b) => 2.8 + b.h * 1.6 + Math.min(b.w, b.d) * 0.45,
    kornhaus: (b) => 2 + b.h * 2.1 + Math.min(b.w, b.d) * 0.75,
    schule: (b) => 1.5 + b.h * 2.8 + Math.min(b.w, b.d) * 0.7,
  },
  menu: {
    bes: [
      box('Rathaus', 'rathaus', 2, 12, 8.5, { w: 11, d: 7.5, h: 1, bo: 'turm', mat: 'ziegel', tu: 'spitz' }),
      box('Zunfthaus', 'zunfthaus', 2, 7, 8.5, { w: 6.4, d: 6.5, h: 2, bo: 'fach' }),
      box('Uhrturm', 'uhrturm', 3, 4.4, 4.4, { w: 4.2, d: 4.2, h: 1, bo: 'tor' }),
      box('Badehaus', 'badehaus', 1, 9, 8, { w: 7.5, d: 7, h: 1, bo: 'laube' }),
      box('Kornhaus', 'kornhaus', 2, 12, 9, { w: 9, d: 7, h: 1, bo: 'scheune' }),
      box('Schule', 'schule', 2, 10, 8, { w: 8, d: 7, h: 1, bo: 'schule' }),
    ],
  },
  panel: {
    rathaus(it, { chips }) {
      chips('bo', [[null, 'Zufall'], ['breit', 'Breit'], ['giebel', 'Giebel vorn'], ['turm', 'Eckturm'], ['doppel', 'Zwei Giebel']], 'Bauform');
      chips('mat', WAND, 'Wände');
      chips('gi', GIEBEL, 'Giebel');
      chips('tu', zufall(HAUBEN), 'Turmdach');
    },
    zunfthaus(it, { chips }) {
      chips('zu', zufall(ZUNFT), 'Zunft');
      chips('bo', [[null, 'Zufall'], ['fach', 'Fachwerk'], ['stein', 'Pilaster'], ['kauf', 'Kaufhaus']], 'Bauform');
      chips('mat', WAND, 'Wände');
      chips('gi', GIEBEL, 'Giebel');
      chips('kb', [[null, 'Zufall'], [0, 'Keiner'], [1, 'In Betrieb'], [2, 'Ruht']], 'Ladearm');
    },
    uhrturm(it, { chips }) {
      chips('bo', [[null, 'Zufall'], ['tor', 'Mit Durchgang'], ['fach', 'Mit Umgang'], ['stein', 'Mit Pfeilern'], ['schlank', 'Schlank']], 'Bauform');
      chips('mat', WAND.filter((w) => w[0] !== 'fach'), 'Wände');
      chips('tu', zufall(HAUBEN), 'Dach');
    },
    badehaus(it, { chips }) {
      chips('bo', [[null, 'Zufall'], ['laube', 'Zuber'], ['becken', 'Becken'], ['ofen', 'Badeofen']], 'Bauform');
      chips('mat', [...WAND, ['holz', 'Holz']], 'Wände');
    },
    kornhaus(it, { chips }) {
      chips('bo', [[null, 'Zufall'], ['scheune', 'Zehntscheune'], ['fach', 'Kornhaus'], ['treppe', 'Mit Schaugiebel']], 'Bauform');
      chips('mat', WAND, 'Wände');
      chips('kb', [[null, 'Zufall'], [0, 'Keiner'], [1, 'In Betrieb'], [2, 'Ruht']], 'Ladearm');
      chips('ne', [[null, 'Zufall'], [0, 'Nein'], [1, 'Ja']], 'Storchennest');
    },
    schule(it, { chips }) {
      chips('bo', [[null, 'Zufall'], ['schule', 'Schulhaus'], ['bib', 'Bibliothek'], ['kolleg', 'Zwei Flügel']], 'Bauform');
      chips('mat', WAND, 'Wände');
    },
  },
  // die Turmuhren lesen hier die Zeit des Dorfs
  life: () => ({ tick: (t, dt, env) => (uhrzeit.t = env.t ?? uhrzeit.t) }),
};
