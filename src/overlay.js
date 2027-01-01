// Umrisse über dem Bild: Vorschau, Auswahl, gemeinsame Kanten. Als SVG, damit sie immer scharf sind.
import { umriss } from './square.js';
import * as T from '../vendor/three.webgpu.js';
import { WL } from './shade.js';
import { half, sample, TAU, KLEIN } from './util.js';
import { Frame } from './geo.js';
import { FREI } from './extra.js';
import { eckpunkte } from './fluegel.js';
import { ebenen, weiter } from './castle-plan.js';
const KINDS = ['over', 'gone', 'fill', 'ghost', 'high', 'sel', 'dock', 'band'];
export class Overlay {
  constructor(svg, cam, ter) {
    this.cam = cam;
    this.svg = svg;
    this.T = ter;
    svg.innerHTML = KINDS.map((k) => `<path class="${k}"/>`).join('');
    this.p = Object.fromEntries(KINDS.map((k, i) => [k, { el: svg.children[i], d: '', last: '' }]));
    this.v = new T.Vector4();
  }
  // weitere Umrisse zur Laufzeit, siehe radierer.js
  dazu(el) {
    const k = 'x' + Object.keys(this.p).length;
    this.p[k] = { el, d: '', last: '' };
    return k;
  }
  begin() {
    for (const k in this.p) this.p[k].d = '';
  }
  end() {
    for (const k in this.p) {
      const p = this.p[k];
      if (p.d !== p.last) p.el.setAttribute('d', (p.last = p.d));
    }
  }
  y(x, z) {
    return Math.max(this.T.h(x, z), WL) + 0.12;
  }
  // pts: [x, z] auf dem Boden oder [x, y, z]
  line(kind, pts, closed) {
    const v = this.v;
    let d = '',
      on = false,
      cut = false;
    for (const q of pts) {
      if (q.length > 2) v.set(q[0], q[1], q[2], 1);
      else v.set(q[0], this.y(q[0], q[1]), q[1], 1);
      v.applyMatrix4(this.cam.matrixWorldInverse).applyMatrix4(this.cam.projectionMatrix);
      if (v.w < 0.5) {
        on = false;
        cut = true;
        continue;
      }
      d += `${on ? 'L' : 'M'}${((v.x / v.w / 2 + 0.5) * innerWidth).toFixed(1)} ${((0.5 - v.y / v.w / 2) * innerHeight).toFixed(1)}`;
      on = true;
    }
    this.p[kind].d += d + (closed && !cut ? 'Z' : '');
  }
  // Umriss einer Punktwolke [x, y, z], so wie man sie sieht
  huelle(kind, pts) {
    const v = this.v,
      l = [];
    for (const q of pts) {
      v.set(q[0], q[1], q[2], 1).applyMatrix4(this.cam.matrixWorldInverse).applyMatrix4(this.cam.projectionMatrix);
      if (v.w < 0.5) return;
      l.push([(v.x / v.w / 2 + 0.5) * innerWidth, (0.5 - v.y / v.w / 2) * innerHeight]);
    }
    l.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const halb = (L) => {
      const o = [];
      for (const p of L) {
        while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop();
        o.push(p);
      }
      return o.slice(0, -1);
    };
    this.p[kind].d += 'M' + [...halb(l), ...halb(l.reverse())].map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
  }
  // Umriss eines Dings, Kanten folgen dem Gelände
  shape(kind, it, m = 0.12) {
    const o = FREI[it.t]?.ort(it);
    if (o) {
      this.line(kind, o.umriss(m), true);
      if (o.weg) this.line(kind === 'fill' ? 'ghost' : kind, o.weg);
      return;
    }
    if (it.pts) {
      if (it.pts.length < 2) return;
      const s = sample(it.t === 'fort' ? it.pts.map((p) => [p[0], p[1], 1]) : it.pts, 1),
        w = (it.t === 'path' || it.t === 'river' ? it.w : it.t === 'fort' ? 2.4 : 1) / 2 + m,
        side = (k) => s.map((q) => [q.x - q.tz * w * k, q.z + q.tx * w * k]);
      this.line(kind, [...side(1), ...side(-1).reverse()], true);
      return;
    }
    if (it.t === 'platz') return this.line(kind, umriss(it).map((q) => [q.x, q.z]), true);
    if (it.t === 'fest') return this.line(kind, weiter(ebenen(it)[0].P, 0.8 + m).flatMap((p, i, P) => [0, 0.25, 0.5, 0.75].map((t) => [0, 1].map((k) => p[k] + (P[(i + 1) % P.length][k] - p[k]) * t))), true);
    if (!it.w) return this.ring(kind, it.x, it.z, (it.r || (it.t === 'tree' ? 0.9 * (it.s || 1) : 1.1)) + m);
    this.line(kind, this.rect(it, m), true);
  }
  rect(it, m = 0) {
    const f = new Frame(it.x, 0, it.z, it.rot || 0),
      [a, b] = half(it).map((v) => v + m),
      o = [],
      c = [
        [-a, -b],
        [a, -b],
        [a, b],
        [-a, b],
      ];
    if (it.fluegel) c.splice(0, 4, ...eckpunkte(it, m));
    c.forEach((p, i) => {
      const q = c[(i + 1) % c.length];
      for (let t = 0; t < 1; t += 0.25) {
        const w = f.p(p[0] + (q[0] - p[0]) * t, 0, p[1] + (q[1] - p[1]) * t);
        o.push([w[0], w[2]]);
      }
    });
    return o;
  }
  ring(kind, x, z, r) {
    const o = [];
    for (let i = 0; i < 28; i++) o.push([x + Math.cos((i / 28) * TAU) * r, z + Math.sin((i / 28) * TAU) * r]);
    this.line(kind, o, true);
  }
  // Vorschau eines Baus: Grundriss, Vorderseite, Höhe
  ghost(it, high) {
    this.shape('fill', it, 0);
    this.shape('ghost', it, 0);
    const f = new Frame(it.x, 0, it.z, it.rot || 0);
    if (it.w || it.t === 'deco' || KLEIN[it.t] === 1) {
      const b = it.w ? it.d / 2 : 1.1,
        a = [f.p(-0.6, 0, b + 0.35), f.p(0, 0, b + 1.05), f.p(0.6, 0, b + 0.35)];
      this.line('ghost', a.map((p) => [p[0], p[2]]));
    }
    if (!high) return;
    const y = this.y(it.x, it.z) + high;
    if (it.r && !it.w) {
      const o = [];
      for (let i = 0; i < 28; i++) o.push([it.x + Math.cos((i / 28) * TAU) * it.r, y, it.z + Math.sin((i / 28) * TAU) * it.r]);
      this.line('high', o, true);
      return;
    }
    const [a, b] = half(it),
      c = (it.fluegel ? eckpunkte(it) : [
        [-a, -b],
        [a, -b],
        [a, b],
        [-a, b],
      ]).map(([u, v]) => f.p(u, 0, v));
    this.line(
      'high',
      c.map((p) => [p[0], y, p[2]]),
      true,
    );
    for (const p of c) this.line('high', [[p[0], p[2]], [p[0], y, p[2]]]);
  }
}
