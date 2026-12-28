// Teile für Dach und First im Detailmodus. +z zeigt die Fallrichtung hinab, o.neig ist die Dachneigung
import { Frame } from './geo.js';
import { PAL } from './parts.js';
import * as P from './parts.js';
export const DACH = [
  {
    k: 'gaube',
    name: 'Gaube',
    gruppe: 'Dach',
    ort: 'dach',
    arten: ['Fenster', 'Luke'],
    gr: [0.7, 1.5],
    b: 1.4,
    h: 1.5,
    bau(g, f, r, o) {
      const s = o.g,
        w = 0.6 * s,
        t = Math.tan(o.neig),
        T = Math.min(2.6 * s, (1.3 * s) / Math.max(0.3, t) + 0.3),
        e = f.sub(0, 0, 0.35 * s),
        y0 = -0.35 * s * t - 0.1,
        m = { at: (u, v, q) => e.p(u, v, q) };
      g.hx(m, -w, w, y0, 1.05 * s, -T, 0, o.st.pc);
      for (const x of [-w, w]) g.hx(m, x - 0.06, x + 0.06, y0, 1.05 * s, -0.1, 0.05, o.st.tc);
      P.win(g, m, 0, 0.15 * s, 0.62 * s, 0.7 * s, r, { frame: o.st.tc, paint: o.v ? o.st.pt : null });
      P.gableRoof(g, new Frame(e.x, e.y, e.z, e.r + Math.PI / 2).sub(T / 2, 0, 0), { L: T, D: w + 0.02, y: 1.05 * s, p: 0.9, ov: 0.18, ox: 0.1, kind: o.st.rk === 'stroh' ? 'schindel' : o.st.rk, col: o.st.rk === 'stroh' ? PAL.schindel[1] : o.st.rc, mat: 'putz', pc: o.st.pc, tc: o.st.tc, seed: r.i(1e5), winr: 0 });
    },
  },
  {
    k: 'kamin',
    name: 'Kamin',
    gruppe: 'Dach',
    ort: 'first',
    arten: ['Hoch', 'Niedrig'],
    gr: [0.7, 1.5],
    b: 0.7,
    h: 1.3,
    bau: (g, f, r, o) => P.chimney(g, f, 0, -0.7, 0, (o.v ? 1.1 : 1.6) * o.g, r, o.st.sc),
  },
];
