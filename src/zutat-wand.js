// Teile für die Wand im Detailmodus. Ursprung an der Wand, +y oben, +z von der Wand weg. Schnittstelle: siehe zutat.js
import { boxMap } from './geo.js';
import * as P from './parts.js';
const gross = (f, s) => ({ at: (u, v, o) => f.p(u * s, v * s, o * s) });
export const WAND = [
  {
    k: 'tuer',
    name: 'Tür',
    gruppe: 'Türen',
    ort: 'wand',
    arten: ['Bogen', 'Gerade'],
    gr: [0.7, 1.5],
    b: 1.3,
    h: 2.3,
    bau(g, f, r, o) {
      const m = gross(f, o.g);
      P.door(g, m, 0, r, { paint: o.st.pt, frame: o.st.tc, stoneC: o.st.sc, arch: o.v !== 1 });
    },
  },
  {
    k: 'blumenkasten',
    name: 'Blumenkasten',
    gruppe: 'Blumen',
    ort: 'wand',
    arten: ['Lang', 'Kurz'],
    gr: [0.7, 1.6],
    b: 1.2,
    h: 0.5,
    u: -0.3,
    bau: (g, f, r, o) => P.flowerBox(g, boxMap(f), 0, 0, (o.v ? 0.7 : 1.1) * o.g, r),
  },
];
