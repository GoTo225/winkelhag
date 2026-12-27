// Draußen: Imkerei, Hopfendarre, Almkäserei, Räucherei, Gradierwerk, Forsthaus. Menü, Auswahl und Bewegtes.
// Gebaut wird in weite-imker.js, weite-darre.js, weite-alm.js, weite-fisch.js, weite-salz.js und weite-forst.js, Bausteine stehen in weite-teile.js
import { FOOT, LEICHT, hyp } from './util.js';
import { FELD } from './site.js';
import { feld } from './werk-teile.js';
import { bodenMalen } from './weite-teile.js';
import { imkerei, IMKER } from './weite-imker.js';
import { darre, DARRE } from './weite-darre.js';
import { almhaus, ALM } from './weite-alm.js';
import { raeucherei, FISCHE } from './weite-fisch.js';
import { gradier, SALZ } from './weite-salz.js';
import { forsthaus, FORST } from './weite-forst.js';
const build = { imkerei, darre, almhaus, raeucherei, gradier, forsthaus },
  FORM = { imkerei: IMKER, darre: DARRE, almhaus: ALM, raeucherei: FISCHE, gradier: SALZ, forsthaus: FORST },
  bild = (o) => (ctx) => build[o.t]({ x: 0, z: 0, rot: 0.4, seed: 7, h: 1, ...o }, { ...ctx, pic: true, bs: [] }),
  alle = (v) => Object.fromEntries(Object.keys(build).map((t) => [t, v]));
Object.assign(FOOT, alle(1));
Object.assign(LEICHT, alle(1));
Object.assign(FELD, alle(feld));
export const WEITE = {
  build,
  names: { imkerei: 'Imkerei', darre: 'Hopfendarre', almhaus: 'Almkäserei', raeucherei: 'Fischräucherei', gradier: 'Gradierwerk', forsthaus: 'Forsthaus' },
  hoch: { imkerei: (it) => ({ turm: 4.6, mauer: 3.6 }[it.form] || 3.8), darre: () => 7, almhaus: (it) => (it.h || 2) * 1.9 + 2, raeucherei: () => 5, gradier: (it) => 4.5 + (it.h || 2) * 0.75, forsthaus: (it) => 4 + (it.h || 1) },
  flach: { imkerei: true, darre: true, raeucherei: true },
  offen: alle(1),
  paint: alle(bodenMalen),
  menu: {
    hof: [
      { name: 'Imkerei', kind: 'box', o: { t: 'imkerei', h: 1 }, w: 7.5, d: 7, bild: bild({ t: 'imkerei', w: 5.4, d: 5, seed: 3, form: 'haus' }) },
      { name: 'Hopfendarre', kind: 'box', o: { t: 'darre', h: 1 }, w: 10, d: 7, bild: bild({ t: 'darre', w: 8.6, d: 5.6, seed: 5, form: 'rund' }) },
      { name: 'Almkäserei', kind: 'box', o: { t: 'almhaus', h: 2 }, w: 8, d: 7.5, bild: bild({ t: 'almhaus', w: 6.6, d: 6.2, seed: 4, h: 2, form: 'laube' }) },
    ],
    hafen: [
      { name: 'Fischräucherei', kind: 'box', o: { t: 'raeucherei', h: 1 }, w: 7.5, d: 6.5, bild: bild({ t: 'raeucherei', w: 6.4, d: 5, seed: 4, form: 'kamine' }) },
    ],
    werk: [
      { name: 'Gradierwerk', kind: 'box', o: { t: 'gradier', h: 2 }, w: 14, d: 7.5, bild: bild({ t: 'gradier', w: 9.6, d: 4.4, seed: 6, h: 2, form: 'turm' }) },
    ],
    bes: [
      { name: 'Forsthaus', kind: 'box', o: { t: 'forsthaus', h: 1 }, w: 9, d: 8, bild: bild({ t: 'forsthaus', w: 7.6, d: 6.4, seed: 5, h: 1, form: 'turm' }) },
    ],
  },
  panel: Object.fromEntries(Object.entries(FORM).map(([t, l]) => [t, (it, { chips }) => chips('form', [[null, 'Zufall'], ...l], 'Bauform')])),
  // Dampf und Tropfen, nur nahe der Kamera
  life(W, scene, life) {
    let D = [],
      z = 0;
    return {
      build() {
        D = [];
        for (const n of W.M.values()) {
          for (const p of n.out.hauch || []) D.push([0, ...p]);
          for (const p of n.out.tropf || []) D.push([1, ...p]);
        }
      },
      tick(t, dt, env) {
        if (!D.length || life.fx.calm.matches || (z += dt) < 0.05) return;
        z = 0;
        const c = life.cam?.position;
        if (!c) return;
        for (let i = 0; i < 3; i++) {
          const p = D[(Math.random() * D.length) | 0],
            r = () => Math.random() - 0.5;
          if (hyp(p[1] - c.x, p[2] - c.y, p[3] - c.z) > 42) continue;
          if (p[0]) {
            // Tropfen fällt zwischen zwei Punkten der Wand, p[7] bis p[8]: Höhe unten
            const k = Math.random();
            life.fx.put(7, p[1] + (p[4] - p[1]) * k, p[2] - Math.random() * (p[2] - p[7]) * 0.7, p[3] + (p[6] - p[3]) * k, r() * 0.1, -0.4, r() * 0.1, 0.8, 0.05 + Math.random() * 0.04, [0.8, 0.92, 0.96], 0, p[7]);
          } else life.fx.put(11, p[1] + r() * p[4] * 2, p[2], p[3] + r() * p[4] * 2, r() * 0.12, 0.5 + Math.random() * 0.3, r() * 0.12, 1.6, 0.2 + Math.random() * 0.2, [0.95, 0.97, 1].map((v) => v * (1 - 0.8 * env.night)), 0, 0, true);
        }
      },
    };
  },
};
