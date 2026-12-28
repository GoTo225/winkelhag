// Teile, die am Boden stehen, im Detailmodus. +z zeigt nach vorn, o.h(x, z) ist die Bodenhöhe
import * as P from './parts.js';
const gross = (f, s) => ({ x: f.x, y: f.y, z: f.z, r: f.r, p: (x, y, z) => f.p(x * s, y * s, z * s) });
export const BODEN = [
  {
    k: 'fass',
    name: 'Fass',
    gruppe: 'Requisiten',
    ort: 'boden',
    arten: ['Stehend', 'Zwei'],
    gr: [0.7, 1.5],
    b: 0.7,
    h: 0.8,
    bau(g, f, r, o) {
      const F = gross(f, o.g);
      P.cask(g, F, r, P.PAL.wood[r.i(3)]);
      if (o.v) P.cask(g, { p: (x, y, z) => F.p(x + 0.66, y + o.h(0.66 * o.g, 0) / o.g, z) }, r, P.PAL.wood[r.i(3)]);
    },
  },
  {
    k: 'bank',
    name: 'Bank',
    gruppe: 'Requisiten',
    ort: 'boden',
    arten: ['Mit Lehne', 'Ohne'],
    gr: [0.7, 1.5],
    b: 1.6,
    h: 0.9,
    bau(g, f, r, o) {
      const s = o.g,
        c = o.st.wc;
      g.box(f, 0, 0.42 * s, 0, 1.6 * s, 0.07 * s, 0.42 * s, c);
      for (const x of [-0.6, 0.6]) g.box(f, x * s, -0.15, 0, 0.1 * s, 0.42 * s + 0.15, 0.36 * s, o.st.tc);
      if (!o.v) g.box(f, 0, 0.62 * s, -0.19 * s, 1.6 * s, 0.26 * s, 0.05 * s, c);
    },
  },
];
