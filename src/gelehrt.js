// Wissen und Heilen: Apotheke, Bibliothek, Sternwarte, Alchemistenturm, Spital, Theater
// Gebaut wird in gelehrt-*.js, Bausteine stehen in gelehrt-teile.js
import { FOOT, LEICHT } from './util.js';
import { apotheke, APOTHEKE } from './gelehrt-apotheke.js';
import { bibliothek, BIBLIOTHEK } from './gelehrt-bibliothek.js';
import { sternwarte, STERNWARTE, KUPPELTON } from './gelehrt-stern.js';
import { alchemie, ALCHEMIE, DAMPF } from './gelehrt-alchemie.js';
import { spital, SPITAL, MUSTER } from './gelehrt-spital.js';
import { theater, THEATER, VORHANG } from './gelehrt-theater.js';
Object.assign(FOOT, { apotheke: 1, bibliothek: 1, sternwarte: 1, alchemie: 1, spital: 1, theater: 1 });
Object.assign(LEICHT, { apotheke: 1, bibliothek: 1, sternwarte: 1, alchemie: 1, spital: 1, theater: 1 });
const build = { apotheke, bibliothek, sternwarte, alchemie, spital, theater },
  wahl = (o) => [[null, 'Zufall'], ...Object.entries(o)],
  WAND = [[null, 'Zufall'], ['putz', 'Putz'], ['stein', 'Quader'], ['ziegel', 'Backstein']],
  bild = (o) => (ctx) => build[o.t]({ x: 0, z: 0, rot: 0.45, h: 2, ...o }, { ...ctx, pic: true, bs: [] });
export const GELEHRT = {
  build,
  names: { apotheke: 'Apotheke', bibliothek: 'Bibliothek', sternwarte: 'Sternwarte', alchemie: 'Alchemistenturm', spital: 'Spital', theater: 'Theater' },
  hoch: { apotheke: (i) => (i.h || 2) * 2.5 + 4, bibliothek: (i) => 5.5 + (i.h || 2) * 1.3 + Math.min(i.w, i.d) * 0.4, sternwarte: (i) => 5 + (i.h || 3) * 1.6 + i.r, alchemie: (i) => (i.h || 4) * 2.4 + 2 + i.r * 1.5, spital: (i) => (i.h || 2) * 2.65 + 3 + Math.min(i.w, i.d) * 0.3, theater: (i) => (i.h || 3) * 2.3 + 4 },
  menu: {
    leben: [
      { name: 'Apotheke', kind: 'box', o: { t: 'apotheke', h: 2 }, w: 9, d: 7.5, bild: bild({ t: 'apotheke', w: 7.4, d: 6.4, seed: 5, bo: 'giebel' }) },
      { name: 'Bibliothek', kind: 'box', o: { t: 'bibliothek', h: 2 }, w: 11, d: 8.5, bild: bild({ t: 'bibliothek', w: 9.6, d: 8, seed: 5, bo: 'kuppel' }) },
      { name: 'Sternwarte', kind: 'round', o: { t: 'sternwarte', h: 3 }, r: 3, bild: bild({ t: 'sternwarte', r: 2.8, h: 2, seed: 4, bo: 'turm' }) },
      { name: 'Alchemistenturm', kind: 'round', o: { t: 'alchemie', h: 4 }, r: 2.6, bild: bild({ t: 'alchemie', r: 2.2, h: 3, seed: 4, bo: 'kessel' }) },
      { name: 'Spital', kind: 'box', o: { t: 'spital', h: 2 }, w: 14, d: 12, bild: bild({ t: 'spital', w: 11, d: 10, seed: 5, bo: 'hof' }) },
      { name: 'Theater', kind: 'box', o: { t: 'theater', h: 3 }, w: 12, d: 12, bild: bild({ t: 'theater', w: 9.6, d: 9.6, h: 2, seed: 5, bo: 'rund' }) },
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
    alchemie(it, { chips }) {
      chips('bo', wahl(ALCHEMIE), 'Bauform');
      chips('df', [[null, 'Zufall'], ...Object.entries(DAMPF).map(([k, v]) => [k, v[0]])], 'Dämpfe');
    },
    spital(it, { chips }) {
      chips('bo', wahl(SPITAL), 'Bauform');
      chips('mu', wahl(MUSTER), 'Dachmuster');
      chips('mat', [[null, 'Zufall'], ['putz', 'Putz'], ['fach', 'Fachwerk'], ['ziegel', 'Backstein']], 'Wände');
    },
    theater(it, { chips }) {
      chips('bo', wahl(THEATER), 'Bauform');
      chips('vh', [[null, 'Zufall'], ...Object.entries(VORHANG).map(([k, v]) => [k, v[0]])], 'Vorhang');
    },
  },
  // Bunte Dämpfe am Alchemistenturm, nur nahe der Kamera
  life(W, scene, life) {
    let L = [],
      z = 0;
    return {
      build() {
        L = [];
        for (const it of W.items) if (it.t === 'alchemie') L.push(...(W.M.get(it.id)?.out.dampf || []));
      },
      tick(t, dt) {
        if (!L.length || life.fx.calm.matches || (z += dt) < 0.09) return;
        z = 0;
        const c = life.cam?.position,
          p = L[(Math.random() * L.length) | 0],
          r = () => Math.random() - 0.5;
        if (!c || Math.hypot(p[0] - c.x, p[1] - c.y, p[2] - c.z) > 60) return;
        life.fx.put(0, p[0] + r() * 0.1, p[1], p[2] + r() * 0.1, r() * 0.3, 0.7 + Math.random() * 0.4, r() * 0.3, 1.8 + Math.random(), 0.2 + Math.random() * 0.16, p[3], 0, 0.5);
      },
    };
  },
};
