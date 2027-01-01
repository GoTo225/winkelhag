// Effekte: Rauch, Bauwirbel, Luft, Wetter, kleine Flieger, Glut, Dunst. Alles rechnet die Grafikkarte, hier entstehen nur Startwerte.
// Farben kommen aus Himmel und Sonne (uAmb, uSunC), darum passt alles zu jeder Tageszeit.
import * as T from '../vendor/three.webgpu.js';
import { U, SIZE, WL } from './shade.js';
import { FACH, MEHR, STUFE } from './mass.js';
import { rng, hyp, clamp, lerp, smooth, sample, inside, TAU } from './util.js';
import { Frame } from './geo.js';
import { PAL } from './parts.js';
import { topOf } from './world.js';
import { Birds } from './birds.js';
import { laden } from './sieb.js';
import { F, FX, ID, noShadow, smokeMat, burstMat, airMat, critterMat, mistMat, topMat } from './fx-shade.js';
export { F, FX }; // Uniforms und Hilfsfunktionen für andere Wesen in der Luft
const N = STUFE ? 1024 : 512, // Kantenlänge der Dachkarte
  RING = 1400, // Platz für kurzlebige Teilchen
  COL = new T.Color();
const quad = () => {
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};
// Mitte als Falz, damit Flügel schlagen können
const winged = () => {
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 0, -1, 0, 1, -1, 0, -1, 1, 0, 0, 1, 0, 1, 1, 0], 3));
  g.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4]);
  return g;
};
const LEAFC = [
    [0.3, 0.5, 0.12],
    [0.2, 0.4, 0.1],
    [0.4, 0.5, 0.14],
  ],
  AUTC = [
    [0.75, 0.3, 0.05],
    [0.62, 0.14, 0.04],
    [0.8, 0.52, 0.08],
  ],
  PETAL = [
    [0.9, 0.5, 0.62],
    [0.9, 0.7, 0.2],
    [0.9, 0.88, 0.85],
    [0.5, 0.4, 0.85],
  ],
  F2 = FACH * FACH, // Falter, Dunst und Laub je Fläche gleich viele
  EARTH = [0.42, 0.31, 0.2],
  DUST = [0.86, 0.78, 0.64],
  WATER = [0.75, 0.88, 0.95],
  RN = Math.random,
  pick = (l) => l[(RN() * l.length) | 0];
export class Fx {
  constructor(scene, W) {
    this.W = W;
    this.k = 1;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)');
    this.on = [];
    this.vor = true; // beim Laden zeichnet alles einmal unsichtbar mit, sonst ruckelt der erste Regen
    const add = (g, m, o = 6) => {
      const e = new T.Mesh(g, m);
      e.frustumCulled = false;
      e.renderOrder = o;
      e.visible = false;
      scene.add(e);
      this.on.push(e);
      return e;
    };
    // Rauch
    const S = 30,
      sp = [],
      si = [];
    for (let i = 0; i <= S; i++) sp.push(-1, i / S, 0, 1, i / S, 0);
    for (let i = 0; i < S; i++) si.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    this.sg = new T.InstancedBufferGeometry();
    this.sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    this.sg.setIndex(si);
    this.smoke = add(this.sg, smokeMat(), 5);
    // Wirbel als Ringpuffer
    const bg = quad();
    this.ba = [4, 4, 4, 3].map((s, i) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(RING * s), s);
      a.setUsage(T.DynamicDrawUsage);
      bg.setAttribute('i' + 'ABCD'[i], a);
      return a;
    });
    this.ba[0].array.fill(-99);
    bg.instanceCount = RING;
    this.burst = add(bg, burstMat(), 7);
    this.bi = 0;
    this.end = 0;
    this.fresh = [1e9, -1];
    this.pot = 300;
    // Luft: gleiche Zufallswerte für alle Arten
    const r = rng(9),
      ir = new T.InstancedBufferAttribute(
        new Float32Array(2600 * 4).map(() => r()),
        4,
      ),
      it = new T.InstancedBufferAttribute(new Float32Array(2600 * 4), 4),
      air = (m, n) => {
        const g = quad();
        g.setAttribute('iR', ir);
        g.setAttribute('iT', it);
        const e = add(g, airMat(m));
        e.userData.n = n;
        return e;
      };
    this.air = [420, 26, 46, 46, 2600, 420, 2600, 1100].map((n, m) => air(m, n));
    this.fall = [8, 9].map((m) => air(m, 0));
    // Flieger und Funken
    this.cg = winged();
    this.crit = add(this.cg, critterMat());
    this.mg = quad();
    this.mist = add(this.mg, mistMat(), 4);
    Object.entries({ rauch: this.smoke, wirbel: this.burst, getier: this.crit, nebel: this.mist }).forEach(([n, e]) => (e.material.name = n));
    this.air.forEach((e, i) => (e.material.name = 'luft ' + i));
    this.fall.forEach((e, i) => (e.material.name = 'fall ' + i));
    this.birds = new Birds(scene, this);
    this.on.push(this.birds.mesh);
    // Dachkarte
    this.rt = [0, 1].map(() => new T.RenderTarget(N, N, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }));
    this.ts = new T.Scene();
    this.ts.matrixWorldAutoUpdate = false;
    this.tm = topMat();
    this.tp = []; // Stellvertreter für die Dachkarte, je Durchgang neu belegt
    this.tc = new T.OrthographicCamera(); // wird nicht benutzt, der Blick von oben steckt im Material
    this.top = null; // letzter Stand der Karte auf der CPU
    this.need = 0;
    this.seen = new Map();
    this.plants = null;
    this.quiet = 0;
    this.drip = 0;
    this.eaves = [];
    this.set(this.sg, { iO: [4, []], iS: [4, []] });
    this.set(this.cg, { iA: [4, []], iB: [4, []] });
    this.set(this.mg, { iA: [4, []], iB: [1, []] });
    // Wächst ein Puffer, wirft three das Programm weg. Ein Platzhalter tief im Boden hält es fest und lässt es beim Laden entstehen
    this.halt = [this.smoke, this.crit, this.mist].map((e) => {
      const g = new T.InstancedBufferGeometry(),
        A = e.geometry.attributes;
      for (const k in A) {
        const n = A[k].itemSize;
        g.setAttribute(k, A[k].isInstancedBufferAttribute ? new T.InstancedBufferAttribute(new Float32Array(n).fill(-99, 1, 2), n) : A[k]);
      }
      g.setIndex(e.geometry.index);
      g.instanceCount = 1;
      const h = new T.Mesh(g, e.material);
      h.frustumCulled = false;
      h.renderOrder = e.renderOrder;
      scene.add(h);
      this.on.push(h);
      return h;
    });
    this.anchor([]);
  }
  link(R, sky, ter) {
    this.R = R;
    this.sky = sky;
    this.ter = ter;
  }
  // Werte je Teilchen setzen. Der Platz wächst nur bei Bedarf, sonst wird derselbe Puffer neu beschrieben
  set(g, o) {
    let n = 0;
    for (const k in o) {
      const [s, a] = o[k];
      n = a.length / s;
      let b = g.attributes[k];
      if (!b?.mine || b.count < n) {
        if (b?.mine) g.dispose(); // gibt die zu kleinen Puffer auf der Grafikkarte frei
        b = new T.InstancedBufferAttribute(new Float32Array(Math.ceil(Math.max(8, n * 1.3)) * s), s);
        b.mine = true;
        b.setUsage(T.DynamicDrawUsage);
        g.setAttribute(k, b);
      }
      b.array.set(a);
      b.needsUpdate = true;
    }
    g.userData.n = g.instanceCount = n;
  }
  // ---------- Kurzlebiges ----------
  // free = zählt nicht gegen das Budget
  put(k, x, y, z, vx, vy, vz, life, size, c, wait = 0, floor = null, free = false) {
    if (!free && --this.pot < 0) return;
    const i = this.bi,
      [A, B, C, D] = this.ba.map((a) => a.array),
      t = U.uTime.value + wait,
      v = k > 8 ? 1 : 0.85 + RN() * 0.3;
    this.bi = (i + 1) % RING;
    A.set([x, y, z, t], i * 4);
    B.set([vx, vy, vz, life], i * 4);
    C.set([k, size, RN(), floor ?? (k === 0 ? 0.3 : this.ground(x, z))], i * 4);
    D.set([c[0] * v, c[1] * v, c[2] * v], i * 3);
    this.end = Math.max(this.end, t + life);
    this.fresh = [Math.min(this.fresh[0], i), Math.max(this.fresh[1], i)];
  }
  ground(x, z) {
    return Math.max(this.ter.h(x, z), WL);
  }
  // Oberste Fläche, wenn schon gemessen
  roof(x, z) {
    const g = this.ground(x, z);
    if (!this.top) return g;
    const i = ((x / SIZE + 0.5) * N) | 0,
      j = ((z / SIZE + 0.5) * N) | 0;
    if (i < 0 || j < 0 || i >= N || j >= N) return g;
    const o = (j * N + i) * 4;
    return this.top[o + 3] > 0.5 ? Math.max(g, this.top[o]) : g;
  }
  dust(x, z, nx, nz, s = 0.4, wait = 0, c = DUST, a = 0.5) {
    const v = 0.5 + RN() * 0.7;
    this.put(0, x + nx * 0.15, this.ground(x, z) + 0.3, z + nz * 0.15, nx * v, 0.2 + RN() * 0.35, nz * v, 0.75 + RN() * 0.5, s * (0.7 + RN() * 0.6), c, wait, a);
  }
  // Woraus ein Bau besteht: [Art, Größe, Farbe]
  stuff(it) {
    const stone = () => [1, 0.085, pick(PAL.stone)],
      wood = () => [2, 0.105, pick(PAL.wood).map((v) => v * 1.35)],
      straw = () => [3, 0.17, pick(PAL.stroh).map((v) => v * 1.2)],
      t = it.t;
    if (t === 'wall') return it.kind === 'hecke' ? [5, 0.09, pick(LEAFC)] : it.kind === 'mauer' || !it.kind ? stone() : wood();
    if (it.st === 'palisade') return wood();
    if (t === 'path') return it.cob ? stone() : [1, 0.04, EARTH];
    if (t === 'field') return RN() < 0.5 ? [1, 0.05, EARTH] : straw();
    if (t === 'jetty' || t === 'market') return wood();
    if (it.roof === 'stroh' && RN() < 0.5) return straw();
    if (t === 'barn') return RN() < 0.6 ? wood() : straw();
    if (t === 'house' || t === 'inn' || t === 'smithy')
      return it.mat === 'stein' ? (RN() < 0.75 ? stone() : wood()) : it.mat === 'holz' ? wood() : it.mat === 'putz' ? [1, 0.05, pick(PAL.plaster)] : RN() < 0.6 ? wood() : stone();
    if (t === 'deco') return it.k === 'hay' ? straw() : it.k === 'fountain' || it.k === 'shrine' ? stone() : wood();
    return stone();
  }
  bit(it, x, y, z, nx, nz, wait = 0) {
    const [k, s, c] = this.stuff(it),
      v = 0.7 + RN() * 1.3;
    this.put(k, x, y, z, nx * v + (RN() - 0.5) * 0.7, 1 + RN() * 1.6, nz * v + (RN() - 0.5) * 0.7, 1.1 + RN() * 0.9, s * (0.6 + RN() * 0.9), c, wait);
  }
  star(x, y, z, wait = 0, s = 0.13) {
    this.put(4, x, y, z, (RN() - 0.5) * 0.3, 0.15 + RN() * 0.3, (RN() - 0.5) * 0.3, 0.6 + RN() * 0.5, s * (0.6 + RN() * 0.8), DUST, wait);
  }
  // Umriss als Punkte mit Richtung nach außen: [x, z, nx, nz, Länge]
  rim(it, st) {
    const o = [];
    if (it.pts) {
      if (it.pts.length < 2) return o;
      const w = (it.w || 0.7) / 2;
      sample(it.pts, st).forEach((p, i) => {
        const e = i % 2 ? 1 : -1;
        o.push([p.x - p.tz * w * e, p.z + p.tx * w * e, -p.tz * e, p.tx * e, p.s]);
      });
    } else if (it.w) {
      const f = new Frame(it.x, 0, it.z, it.rot || 0),
        a = it.w / 2,
        b = it.d / 2;
      for (const [nx, nz, L, h] of [
        [0, 1, it.w, b],
        [0, -1, it.w, b],
        [1, 0, it.d, a],
        [-1, 0, it.d, a],
      ])
        for (let u = st / 2; u < L; u += st) {
          const v = u - L / 2,
            p = f.p(nx * h + nz * v, 0, nz * h + nx * v),
            q = f.p(nx, 0, nz);
          o.push([p[0], p[2], q[0] - it.x, q[2] - it.z, 0]);
        }
    } else {
      const R = it.r || 0.6,
        n = Math.max(6, Math.round((TAU * R) / st));
      for (let i = 0; i < n; i++) {
        const s = Math.sin((i / n) * TAU),
          c = Math.cos((i / n) * TAU);
        o.push([it.x + s * R, it.z + c * R, s, c, 0]);
      }
    }
    return o;
  }
  tall(it) {
    return it.t === 'field' || it.t === 'path' || it.t === 'platz' ? 0.2 : it.t === 'deco' ? 1.1 : it.t === 'wall' ? it.h || 1.3 : it.t === 'jetty' ? 0.6 : it.of ? it.h + 1 : topOf(it);
  }
  // ganzer Bau neu
  rise(it) {
    const h = this.tall(it),
      R = this.rim(it, 0.55),
      n = Math.min(1, 34 / R.length) * (this.calm.matches ? 0.4 : 1);
    for (const [x, z, nx, nz] of R) {
      const w = RN() * 0.35;
      if (this.ter.h(x, z) < WL) {
        if (RN() < n * 0.7) this.splash(x, z, 2, w);
        continue;
      }
      if (RN() < n) this.dust(x, z, nx, nz, it.t === 'deco' ? 0.24 : 0.42, w);
      if (RN() < n * 1.2) this.bit(it, x + nx * 0.2, this.ground(x, z) + 0.3 + RN() * Math.min(h, 2.4), z, nx, nz, RN() * 0.6);
      if (RN() < Math.min(0.7, 20 / R.length)) this.star(x + nx * 0.35, this.ground(x, z) + 0.3 + RN() * h * 0.9, z + nz * 0.35, 0.3 + RN() * 0.9, 0.17);
    }
  }
  // Baustelle fertig: Rauch steigt auf, es funkelt
  done(it) {
    this.seen.delete(it.id);
    this.quiet0 = this.quiet;
    this.quiet = performance.now() + 1;
    this.built(it);
    this.quiet = this.quiet0;
    this.settle();
    if (it.pts) return;
    const R = this.rim(it, 0.6),
      h = this.tall(it);
    for (const [x, z, nx, nz] of R) if (RN() < 22 / R.length) this.star(x + nx * 0.3, this.ground(x, z) + 0.3 + RN() * h, z + nz * 0.3, RN() * 0.9, 0.2);
    this.W.crew.sound(6, it.x, it.z);
  }
  // Bau fertig aufgezogen oder umgestellt: nur ein leiser Abschluss
  finish(it) {
    if (!it || !this.W.get(it.id) || this.W.sites.has(it.id) || this.W.draft.has(it.id)) return;
    const R = this.rim(it, 0.8),
      h = this.tall(it);
    for (const [x, z, nx, nz] of R) {
      if (this.ter.h(x, z) < WL) continue;
      if (RN() < 18 / R.length) this.dust(x, z, nx, nz, 0.36);
      if (RN() < Math.min(0.6, 11 / R.length)) this.star(x + nx * 0.25, this.ground(x, z) + 0.25 + RN() * h * 0.85, z + nz * 0.25, RN() * 0.5, 0.15);
    }
  }
  gone(it) {
    const R = this.rim(it, 0.7),
      h = this.tall(it);
    for (const [x, z, nx, nz] of R) {
      if (RN() > 26 / R.length) continue;
      const k = it.pts ? 1 : RN(),
        cx = it.pts ? x : lerp(it.x, x, k),
        cz = it.pts ? z : lerp(it.z, z, k);
      this.put(0, cx, this.ground(cx, cz) + 0.15 + RN() * h * 0.3, cz, nx * 0.7, 0.35 + RN() * 0.4, nz * 0.7, 0.6 + RN() * 0.4, Math.min(0.62, 0.3 + h * 0.06), DUST, RN() * 0.1, 0.36);
      if (RN() < 1) this.bit(it, cx, this.ground(cx, cz) + RN() * h * 0.6, cz, nx * 0.6, nz * 0.6);
    }
  }
  splash(x, z, n = 4, wait = 0) {
    for (let i = 0; i < n; i++) {
      const a = RN() * TAU,
        v = 0.4 + RN() * 1.1;
      this.put(7, x, WL + 0.03, z, Math.cos(a) * v, 1.5 + RN() * 1.9, Math.sin(a) * v, 0.9, 0.028 + RN() * 0.025, WATER, wait, WL);
    }
    this.put(8, x, WL, z, 0, 0, 0, 0.9, 0.4 + RN() * 0.5, WATER, wait, WL);
  }
  plant(p) {
    const y = this.ground(p.x, p.z);
    if (p.t === 'flower') {
      for (let i = 0; i < 9; i++) {
        const a = RN() * TAU,
          q = Math.sqrt(RN()) * p.r;
        this.put(6, p.x + Math.cos(a) * q, y + 0.3, p.z + Math.sin(a) * q, Math.cos(a) * 0.4, 0.8 + RN(), Math.sin(a) * 0.4, 1.4 + RN(), 0.05, PETAL[i % 4], RN() * 0.3);
      }
      for (let i = 0; i < 3; i++) this.star(p.x + (RN() - 0.5) * p.r, y + 0.4, p.z + (RN() - 0.5) * p.r, RN() * 0.4);
      return;
    }
    const rock = p.k === 'fels';
    for (let i = 0; i < 4; i++) {
      const a = RN() * TAU;
      this.dust(p.x + Math.cos(a) * 0.3, p.z + Math.sin(a) * 0.3, Math.cos(a), Math.sin(a), 0.26, 0, DUST, 0.3);
      this.put(1, p.x, y + 0.1, p.z, Math.cos(a) * 0.9, 1.4 + RN(), Math.sin(a) * 0.9, 1.1, 0.045, rock ? PAL.stone[i] : EARTH);
    }
    if (!rock) this.leaves(p, 9);
  }
  leaves(p, n) {
    const y = this.ground(p.x, p.z),
      sea = U.uSeason.value,
      s = p.s || 1,
      low = p.k === 'busch',
      ever = p.k === 'tanne';
    if (sea.w > 0.5) {
      // etwas Schnee rieselt
      for (let i = 0; i < 6; i++) this.put(0, p.x + (RN() - 0.5) * s, y + (low ? 0.6 : 2.4) * s, p.z + (RN() - 0.5) * s, 0, -0.3, 0, 1, 0.22, [0.95, 0.97, 1], RN() * 0.3, 0.4);
      if (!ever) return;
    }
    for (let i = 0; i < n; i++) {
      const a = RN() * TAU,
        q = (0.4 + RN() * 0.6) * s,
        blos = p.k === 'obst' && sea.x > 0.5 && i % 2;
      this.put(blos ? 6 : 5, p.x + Math.cos(a) * q, y + (low ? 0.4 + RN() * 0.5 : 1.6 + RN() * 1.8) * s, p.z + Math.sin(a) * q, Math.cos(a) * 0.9, 0.5 + RN() * 0.8, Math.sin(a) * 0.9, 1.7 + RN() * 0.9, 0.075, blos ? [0.95, 0.74, 0.8] : (sea.z > 0.5 && !ever ? AUTC : LEAFC)[i % 3], 0.1 + RN() * 0.5);
    }
  }
  // Meldung der Welt: etwas wurde neu erzeugt
  built(it) {
    const W = this.W;
    if (W.draft.has(it.id) || W.sites.get(it.id)?.done === false) return void this.seen.set(it.id, { ...it, L: 0, look: '' });
    const s = { ...it, L: it.pts?.length > 1 ? sample(it.pts, 0.5).at(-1).s : 0, look: [it.mat, it.roof, it.top, it.hip, it.seed, it.kind, it.crop, it.k, it.rc, it.wc, it.end, it.cob].join() },
      o = this.seen.get(it.id);
    this.seen.set(it.id, s);
    if (this.muted()) return;
    if (!o || o.t !== it.t) {
      this.birds.scare(it.x ?? it.pts[0][0], it.z ?? it.pts[0][1]);
      return it.pts ? this.along(it, 0, s.L) : this.rise(it);
    }
    if (it.pts) {
      if (s.L > o.L + 0.3) this.along(it, o.L, s.L);
      else if (s.look !== o.look) this.finish(it);
      return;
    }
    if (s.look !== o.look || s.h !== o.h) {
      // umgebaut: ein paar Späne von oben, etwas Funkeln
      const R = this.rim(it, 0.9),
        h = this.tall(it);
      for (const [x, z, nx, nz] of R) {
        if (RN() < 12 / R.length) this.bit(it, x, this.ground(x, z) + h * (0.35 + 0.5 * RN()), z, nx, nz, RN() * 0.3);
        if (RN() < 6 / R.length) this.star(x + nx * 0.2, this.ground(x, z) + h * RN(), z + nz * 0.2, 0.2 + RN() * 0.5);
      }
      return;
    }
    if (hyp(s.w - o.w || 0, s.d - o.d || 0, (s.r - o.r || 0) * 2) > 0.15) {
      // nur die Seiten, die gerade wandern
      const R = this.rim(it, 0.7);
      for (const [x, z, nx, nz] of R)
        if (!inside(o, x, z, 0.03) && RN() < 5 / R.length) {
          this.dust(x, z, nx, nz, 0.3);
          if (RN() < 0.7) this.bit(it, x, this.ground(x, z) + 0.3 + RN(), z, nx, nz);
        }
      return;
    }
    if (hyp(s.x - o.x || 0, s.z - o.z || 0) > 0.25 || Math.abs((s.rot || 0) - (o.rot || 0)) > 0.05) {
      const R = this.rim(it, 0.7);
      for (const [x, z, nx, nz] of R) if (RN() < 4 / R.length) this.dust(x, z, nx, nz, 0.28);
      return;
    }
    // zu wenig bewegt: alten Stand behalten, damit sich langsames Ziehen aufsummiert
    this.seen.set(it.id, o);
  }
  // neues Stück einer Linie
  along(it, a, b) {
    const way = it.t === 'path',
      R = this.rim(it, 0.4),
      n = Math.min(1, 60 / R.length);
    for (const [x, z, nx, nz, s] of R) {
      if (s < a - 0.2 || s > b + 0.1 || RN() > n) continue;
      const wait = (s - a) * 0.03,
        y = this.ground(x, z),
        w = it.w || 0.5;
      if (this.ter.h(x, z) < WL) {
        if (RN() < 0.3) this.splash(x, z, 2, wait);
        continue;
      }
      if (RN() < 0.45) this.dust(x, z, nx, nz, 0.26, wait);
      if (RN() < (way ? 0.35 : 0.5)) this.bit(it, x, y + 0.1 + RN() * this.tall(it) * 0.7, z, nx * 0.6, nz * 0.6, wait);
      if (RN() < (way ? 0.6 : 0.2)) {
        const e = RN() * w;
        this.star(x - nx * e, y + 0.15 + RN() * 0.4, z - nz * e, wait + RN() * 0.3, 0.11);
      }
    }
  }
  // Pinsel auf dem Land
  dig(p, r, m, dt) {
    this.dg = (this.dg || 0) + dt;
    if (this.dg < 0.06) return;
    this.dg = 0;
    for (let i = 0; i < 3; i++) {
      const a = RN() * TAU,
        q = Math.sqrt(RN()) * r * 0.75,
        x = p.x + Math.cos(a) * q,
        z = p.z + Math.sin(a) * q,
        h = this.ter.h(x, z);
      if (h < WL) {
        if (RN() < 0.8) this.splash(x, z, 3);
      } else {
        this.dust(x, z, Math.cos(a), Math.sin(a), 0.3, 0, m === 'dig' || m === 'down' ? [0.66, 0.52, 0.36] : DUST, 0.26);
        if (m !== 'flat') this.put(1, x, h + 0.1, z, Math.cos(a) * 0.8, 1.5 + RN() * 1.2, Math.sin(a) * 0.8, 1, 0.05 + RN() * 0.03, RN() < 0.3 ? LEAFC[1] : EARTH);
      }
    }
  }
  muted() {
    return this.W.queue.length > 14 || performance.now() < this.quiet;
  }
  // Pflanzen und Abgerissenes findet der Vergleich mit dem letzten Bild
  watch() {
    const W = this.W,
      I = W.items,
      sig = I.length + '|' + (I[0]?.id ?? 0) + '|' + (I.at(-1)?.id ?? 0) + '|' + W.id;
    if (sig === this.sig) return;
    this.sig = sig;
    const now = new Map(I.map((i) => [i.id, i])),
      old = this.plants;
    this.plants = now;
    if (!old) return;
    const add = [],
      del = [];
    for (const [id, i] of now) if (!old.has(id)) add.push(i);
    for (const [id, i] of old) if (!now.has(id)) del.push(i);
    for (const i of del) this.seen.delete(i.id);
    // Dorf gewechselt oder sehr viel auf einmal: still bleiben
    if (add.length + del.length > 24) return void (this.quiet = performance.now() + 2500);
    if (this.muted()) return;
    for (const i of add) if (i.t === 'tree' || i.t === 'flower') this.plant(i);
    for (const i of del)
      if (i.t === 'tree' && i.k !== 'fels') this.leaves(i, 14);
      else if (i.t === 'flower') this.plant(i);
      else this.gone(i.t === 'tree' ? { ...i, r: 0.7, t: 'ruin' } : i);
  }
  // ---------- Dachkarte ----------
  scan() {
    if (this.busy) return void (this.again = true);
    const l = [];
    for (const m of [...this.W.M.values(), ...this.W.btw.M.values(), ...this.W.fuge.M.values(), ...this.W.verbund.M.values(), ...this.W.zu.da]) if (m.mesh) l.push(m.mesh);
    this.job = { l, i: 0, rt: this.rt[F.uTop.value === this.rt[0].texture ? 1 : 0] };
  }
  probe() {
    return (this.proben ??= this.W.steine.map((s) => {
      const e = new T.Mesh(s.geometry, this.tm);
      e.frustumCulled = e.matrixAutoUpdate = false;
      e.matrixWorld.makeScale(0, 0, 0); // hinterlässt keinen Punkt auf der Karte
      return e;
    }));
  }
  chart() {
    const j = this.job,
      R = this.R;
    if (!j || this.offen) return;
    // hinter dem Ladebild entsteht das Programm nebenher, siehe sieb.js
    if (laden.an && !this.proben && this.W.steine && R.backend.isWebGPUBackend) {
      const old = R.getRenderTarget(),
        f = () => (this.offen = false);
      this.offen = true;
      this.ts.children = this.probe();
      R.setRenderTarget(j.rt);
      laden.an(R.compileAsync(this.ts, this.tc).then(f, f));
      R.setRenderTarget(old);
      return;
    }
    const ac = R.autoClear,
      cc = R.getClearColor(new T.Color()),
      ca = R.getClearAlpha(),
      old = R.getRenderTarget();
    R.autoClear = !j.i;
    R.setClearColor(0, 0);
    // je Bild nur einen Teil, damit nichts ruckelt
    let k = 0;
    for (let n = 0; j.i < j.l.length && n < 60000; j.i++) {
      const m = j.l[j.i],
        g = m.geometry;
      if (g.userData.gone || !m.parent) continue;
      g.setDrawRange(0, Infinity);
      const e = (this.tp[k++] ??= new T.Mesh(g, this.tm));
      e.frustumCulled = e.matrixAutoUpdate = false;
      e.geometry = g;
      e.matrixWorld.copy(m.matrixWorld);
      n += g.userData.n || 0;
    }
    this.ts.children = this.tp.slice(0, k);
    // Steinchen aus world.js einmal mitzeichnen, sie halten auch hier die Programme aller Eckenformate fest
    if (!this.gehalten && this.W.steine) {
      this.gehalten = true;
      this.ts.children.push(...this.probe());
    }
    R.setRenderTarget(j.rt);
    R.render(this.ts, this.tc);
    R.setRenderTarget(old);
    R.setClearColor(cc, ca);
    R.autoClear = ac;
    if (j.i < j.l.length) return;
    this.job = null;
    F.uTop.value = j.rt.texture;
    this.busy = true;
    R.readRenderTargetPixelsAsync(j.rt, 0, 0, N, N)
      .then((d) => {
        // WebGL liest die Zeilen von unten
        if (!R.backend.isWebGPUBackend) {
          const l = N * 4;
          for (let a = 0, b = (N - 1) * l; a < b; a += l, b -= l) {
            const z = d.slice(a, a + l);
            d.copyWithin(a, b, b + l);
            d.set(z, b);
          }
        }
        this.top = d;
        this.edges();
      })
      .catch((e) => console.warn('Dachkarte', e))
      .finally(() => {
        this.busy = false;
        if (this.again) {
          this.again = false;
          this.need = performance.now() + 400;
        }
      });
  }
  // Traufen und Firste suchen
  edges() {
    const M = this.top,
      X = (i) => ((i + 0.5) * SIZE) / N - SIZE / 2,
      ea = [],
      ri = [],
      hi = (i, j) => {
        if (i < 0 || j < 0 || i >= N || j >= N) return -9;
        const o = (j * N + i) * 4;
        return M[o + 3] > 0.5 ? M[o] : -9;
      };
    for (let j = 4; j < N - 4; j++)
      for (let i = 4; i < N - 4; i++) {
        const o = (j * N + i) * 4;
        if (M[o + 3] < 0.5) continue;
        const y = M[o],
          nx = M[o + 1],
          nz = M[o + 2],
          s = hyp(nx, nz);
        if (s > 0.3 && s < 0.93) {
          const a = Math.round((nx / s) * 1.45),
            b = Math.round((nz / s) * 1.45);
          if (hi(i + a, j + b) < y - 1.3 && hi(i + a * 2, j + b * 2) < y - 1.3) {
            const x = X(i) + (nx / s) * 0.16,
              z = X(j) + (nz / s) * 0.16,
              g = Math.max(this.ground(x, z), hi(i + a, j + b));
            if (y - g > 1.4) ea.push([x, y - 0.1, z, g]);
          }
        }
        // First: zu beiden Seiten fällt es ab, längs bleibt es eben
        if (y > 3 && (i + j) % 2 === 0)
          for (const [a, b] of [
            [1, 0],
            [0, 1],
            [1, 1],
            [1, -1],
          ])
            if (hi(i - b * 3, j + a * 3) < y - 0.28 && hi(i + b * 3, j - a * 3) < y - 0.28 && Math.abs(hi(i + a * 3, j + b * 3) - y) < 0.07 && Math.abs(hi(i - a * 3, j - b * 3) - y) < 0.07) {
              ri.push([i, j, a, b, y]);
              break;
            }
      }
    this.eaves = ea;
    const r = rng(ri.length + 3),
      lines = [];
    for (let n = 0; n < 90 && ri.length && lines.length < 34; n++) {
      const [i, j, a, b, y] = r.p(ri),
        l = [];
      if (lines.some((q) => hyp(q[0][0] - X(i), q[0][2] - X(j)) < 5)) continue;
      for (let k = -8; k <= 8; k++) {
        // höchste Zelle quer zum First
        let e = null;
        for (let q = -1; q <= 1; q++) {
          const I = i + a * k - b * q,
            J = j + b * k + a * q,
            h = hi(I, J);
          if (Math.abs(h - y) < 0.16 && (!e || h > e[1])) e = [X(I), h, X(J)];
        }
        if (e) l.push(e);
        else if (k > 0) break;
        else l.length = 0;
      }
      if (l.length > 4) lines.push(l);
    }
    this.birds.lines = lines;
    this.birds.check();
    this.places();
  }
  // ---------- Orte ----------
  settle() {
    const iO = [],
      iS = [];
    for (const n of [...this.W.M.values(), ...this.W.fuge.M.values(), ...this.W.verbund.M.values(), ...this.W.zu.da]) {
      if (n.bau && !n.bau.done) continue;
      const fire = n.out.fire.length > 0,
        dark = n.out.fire.some((f) => f[3]);
      n.out.smoke.forEach((p, i) => {
        const h = rng((p[0] * 61) | 0, (p[2] * 53) | 0, i),
          th = dark ? 0.2 : fire ? 0.1 : h.r(0.075, 0.15),
          cold = fire ? 0 : h.is(0.12) ? 9 : h() * 0.95;
        iO.push(p[0], p[1] - 0.12, p[2], h() + (dark ? 10 : 0));
        iS.push(th, h.r(0.35, 1), cold, dark ? 6.5 : h.r(3.2, 5.6));
        // manche Kamine ziehen in zwei Fäden
        if (!fire && h.is(0.3)) {
          iO.push(p[0] + h.r(0.12, 0.2), p[1] - 0.1, p[2] + h.r(-0.1, 0.1), h());
          iS.push(th * 0.7, 0.9, cold + 0.05, h.r(2.4, 4));
        }
      });
    }
    this.set(this.sg, { iO: [4, iO], iS: [4, iS] });
    this.need = performance.now() + 700;
  }
  // l: [Art, x, y, z, Zufall, drei freie Werte]
  anchor(l) {
    const a = [],
      b = [];
    for (const e of l) {
      a.push(e[1], e[2], e[3], e[0]);
      b.push(e[4], e[5], e[6], e[7]);
    }
    this.set(this.cg, { iA: [4, a], iB: [4, b] });
  }
  places() {
    const W = this.W,
      T_ = this.ter,
      r = rng(W.items.length, 5),
      l = [],
      k = lerp(0.45, 1, this.k),
      free = (x, z) => this.roof(x, z) - T_.h(x, z) < 0.3 && T_.h(x, z) > WL + 0.1,
      flowers = W.items.filter((i) => i.t === 'flower' || (i.t === 'field' && /lavendel|sonne|kohl/.test(i.crop)));
    // Schmetterlinge: Blumen zuerst, der Rest über Wiesen
    const wild = [];
    for (let i = 0; i < 400 * F2 && wild.length < 26 * F2; i++) {
      const x = r.r(-52 - MEHR, 52 + MEHR),
        z = r.r(-52 - MEHR, 52 + MEHR);
      if (free(x, z) && !W.pathNear(x, z, 1)) wild.push([x, z, r.r(2.5, 5)]);
    }
    for (let i = 0; i < 46 * k * F2; i++) {
      const f = flowers.length && r.is(0.65) ? r.p(flowers) : null,
        p = f ? [f.x, f.z, Math.max(1.2, f.r || Math.min(f.w, f.d) / 2)] : wild.length ? r.p(wild) : null;
      if (p) l.push([0, p[0], 0, p[1], r(), p[2], f?.crop === 'sonne' ? 1.35 : 0.42, r.r(0.095, 0.15)]);
    }
    // Bienen: Körbe, Ziel ist die nächste Blume
    for (const h of W.items) {
      if (h.t !== 'deco' || h.k !== 'bees') continue;
      let f = null;
      for (const q of flowers) if (!f || hyp(q.x - h.x, q.z - h.z) < hyp(f.x - h.x, f.z - h.z)) f = q;
      const o = f && hyp(f.x - h.x, f.z - h.z) < 16 ? [f.x, f.z] : [h.x + r.r(-4, 4), h.z + r.r(3, 6)];
      for (let i = 0; i < 16 * k; i++) l.push([1, h.x, T_.h(h.x, h.z) + 0.75, h.z, r(), o[0], o[1], i % 5 < 3 ? 1 : 0]);
    }
    // Bienen einer Imkerei: vom Flugloch in ihre Wiese
    for (const n of W.M.values()) for (const b of n.out.bienen || []) for (let i = 0; i < 6 * k; i++) l.push([1, b[0], b[1], b[2], r(), b[3], b[4], i % 5 < 3 ? 1 : 0]);
    for (const f of flowers) for (let i = 0; i < 2 * k && l.length < 220 * F2; i++) l.push([1, f.x + r.r(-1, 1), T_.h(f.x, f.z) + (f.crop === 'sonne' ? 1.4 : 0.55), f.z + r.r(-1, 1), r(), 0, 0, 1]);
    // Wasser: Libellen am Ufer, Dunst darüber
    const wet = [],
      mA = [],
      mB = [];
    for (let x = -58 - MEHR; x < 58 + MEHR; x += 2.6)
      for (let z = -58 - MEHR; z < 58 + MEHR; z += 2.6) {
        const X = x + r.r(-1, 1),
          Z = z + r.r(-1, 1),
          h = T_.h(X, Z);
        if (h < WL - 0.12 && this.roof(X, Z) < WL + 0.4) wet.push([X, Z, h]);
      }
    for (let i = 0, s = Math.max(1, wet.length / (90 * k * F2)); i < wet.length; i += s) {
      mA.push(wet[i | 0][0], r.r(0.9, 1.7), wet[i | 0][1], r.r(2.6, 5));
      mB.push(r());
    }
    this.set(this.mg, { iA: [4, mA], iB: [1, mB] });
    const shore = wet.filter((p) => p[2] > WL - 0.75);
    for (let i = 0; i < Math.min(18 * k * F2, shore.length); i++) {
      const p = r.p(shore);
      l.push([2, p[0], 0, p[1], r(), r.r(1.2, 2.6), 0, r.r(0.15, 0.2)]);
    }
    // Glühwürmchen: Ufer, Büsche, Waldrand, Wiesen
    const trees = W.items.filter((i) => i.t === 'tree' && i.k !== 'fels');
    for (let i = 0, n = 0; i < 1400 * F2 && n < 230 * k * F2; i++) {
      const q = r();
      let x = r.r(-54 - MEHR, 54 + MEHR),
        z = r.r(-54 - MEHR, 54 + MEHR);
      if (q < 0.3 && shore.length) [x, z] = r.p(shore);
      else if (q < 0.62 && trees.length) ({ x, z } = r.p(trees));
      x += r.r(-3, 3);
      z += r.r(-3, 3);
      if (!free(x, z) || W.pathNear(x, z, 0.3)) continue;
      const s = r(),
        y = r.r(0, 0.9);
      l.push([3, x, 0, z, s, 0, y, 0], [4, x, 0, z, s, 0, y, 0]);
      n++;
    }
    for (const n of [...W.M.values(), ...W.btw.M.values(), ...W.fuge.M.values(), ...W.verbund.M.values(), ...W.zu.da]) {
      for (const q of n.out.lamps) if (q[3] !== undefined && r.is(0.75)) for (let i = 0; i < 2; i++) l.push([5, q[0], q[3] + 0.12, q[1], r(), 0, 0, r.r(0.04, 0.06)]);
      for (const f of n.out.fire) for (let i = 0, m = f[3] ? 14 : 18; i < m; i++) l.push([f[3] ? 7 : 6, f[0], f[1], f[2], r(), Math.abs(f[0] * 7.3) % 1, 0, 0]);
    }
    for (let i = 0, n = Math.min(190 * k * F2, this.eaves.length * 0.4); i < n; i++) {
      const e = r.p(this.eaves);
      l.push([8, e[0], e[1], e[2], r(), e[3], 0, 0]);
    }
    this.anchor(l);
    // Laub und Blüten aus den Kronen
    const cr = [W.nat.own, W.nat.wood].flatMap((L) => L.filter((t) => hyp(t.x, t.z) < 78 + MEHR && !/^(tanne|fels|busch)/.test(t.k)));
    this.fall.forEach((m, j) => {
      const iT = [],
        iR = [],
        L = (j ? cr.filter((t) => /^obst/.test(t.k)) : cr).sort((a, b) => !!b.id - !!a.id),
        max = (j ? 500 : 1700) * k * F2;
      // eigene Bäume zuerst und reichlich, der Waldrand bekommt den Rest
      const own = L.filter((t) => t.id).length,
        per = clamp((max * 0.8) / Math.max(1, own), 5, 55);
      for (const t of L) for (let i = 0; i < (t.id ? per : 5) && iR.length < max * 4; i++) {
        const b = W.nat.g[t.k].boundingBox;
        iT.push(t.x, b.max.y * t.s * 0.8, t.z, Math.min(2.2, b.max.x) * t.s);
        iR.push(r(), r(), r(), r());
      }
      this.set(m.geometry, { iT: [4, iT], iR: [4, iR] });
    });
  }
  // ---------- je Bild ----------
  tick(t, dt, cam, tgt, env, act) {
    const { R, sky, W } = this;
    if (!sky) return;
    const now = performance.now(),
      still = this.calm.matches ? 0.35 : 1,
      k = this.k * still,
      nt = U.uNight.value,
      day = 1 - nt,
      S = U.uSeason.value,
      snow = U.uSnow.value,
      h = env.t;
    this.pot = Math.min(320, this.pot + dt * 260 * lerp(0.5, 1, this.k));
    this.watch();
    W.crew.dust(this, dt);
    // Ende einer Handlung: kleiner Abschluss am fertigen Bau
    const o = this.act;
    if (o && o !== act && o.on && o.it && ['box', 'round', 'line'].includes(o.kind)) this.finish(o.it);
    this.act = act;
    // Licht wie in der Szene: Lambert, Schatten aus der Schattenkarte
    F.uAmb.value
      .copy(sky.h.color)
      .multiplyScalar(0.8)
      .add(COL.copy(sky.h.groundColor).multiplyScalar(0.2))
      .multiplyScalar(sky.h.intensity / Math.PI);
    F.uSunC.value.copy(sky.l.color).multiplyScalar(sky.l.intensity / Math.PI);
    F.uDir.value.copy(sky.dir);
    const sm = sky.l.shadow;
    const depth = R.backend.isWebGPUBackend && sm.map?.depthTexture;
    F.uSh.value = depth || noShadow;
    F.uShM.value = depth ? sm.matrix : ID;
    F.uFogC.value.copy(sky.scene.fog.color);
    F.uFog.value = sky.scene.fog.density;
    F.uPx.value = (Math.tan((cam.fov * Math.PI) / 360) * 2) / R.domElement.height;
    F.uC.value.set(tgt.x, tgt.y, tgt.z);
    // mit etwas Spiel, damit es beim Zoomen nicht hin und her springt
    const far = cam.position.distanceTo(F.uC.value) * 1.25,
      box = F.uBox.value;
    if (far > box * 1.15 || far < box * 0.6) F.uBox.value = far < 34 ? 30 : far < 60 ? 46 : STUFE && far > 200 ? 72 + MEHR : 72;
    // geheizt wird morgens und abends, im Winter immer
    const eve = Math.max(smooth(5, 6.5, h) * smooth(10, 8, h), smooth(16.5, 18, h) * smooth(23.5, 21.5, h)),
      sleep = h > 22.5 || h < 4.5 ? 0.22 : 0;
    F.uFire.value = lerp(F.uFire.value, clamp(0.5 * S.y + 0.62 * S.x + 0.78 * S.z + 1.02 * S.w + eve * 0.3 + env.rain * 0.12 - sleep), 1 - Math.exp(-dt * 0.5));
    this.smoke.visible = this.sg.instanceCount > 0;
    // nach dem Regen tropft es noch eine Weile
    this.drip = env.rain > 0.5 ? 1 : Math.max(0, this.drip - dt / 45);
    const dry = 1 - Math.min(1, env.rain * 1.4),
      A = [
        day * dry * (0.55 + 0.45 * (S.x + S.y)) * (1 - S.w * 0.6),
        day * dry * (S.x * 0.6 + S.y) * 0.95,
        S.z * dry,
        S.x * dry,
        env.snowfall,
        day * S.w * snow * (1 - env.snowfall * 0.7),
        env.rain * (1 - snow),
        env.rain * (1 - snow) * 0.9,
      ],
      show = (m, a, n) => {
        const da = a > 0.02 && n > 0;
        m.visible = da || this.vor;
        m.material.uA.value = da ? a : 0;
        m.geometry.instanceCount = da ? n : 1;
      };
    this.air.forEach((m, i) => show(m, A[i], Math.ceil(m.userData.n * (i > 5 ? lerp(0.35, 1, k) : k))));
    this.fall.forEach((m, i) => show(m, i ? S.x : S.z, Math.ceil((m.geometry.userData.n || 0) * still)));
    const K = this.crit.material.uK.array;
    K[0] = K[1] = (S.x + S.y + S.z * 0.35) * day * dry;
    K[2] = (S.y + S.z * 0.4 + S.x * 0.3) * day * dry;
    K[3] = K[4] = (S.y + S.x * 0.45) * nt * dry;
    K[5] = (S.y + S.x * 0.7 + S.z * 0.6) * nt * dry;
    K[6] = 1 - env.rain * 0.7;
    K[7] = h > 6.5 && h < 21 ? 1 : 0;
    K[8] = this.drip * (1 - snow) * 0.98;
    this.crit.visible = this.cg.instanceCount > 0 && K.some((v) => v > 0.02);
    const m = clamp(smooth(4, 5.2, h) * smooth(8.6, 6.8, h) + 0.45 * smooth(20.2, 21.5, h) + 0.35 * smooth(4.2, 2, h) + this.drip * dry * 0.6 + S.z * 0.18 * smooth(10, 7, h)) * (1 - snow * 0.75) * (1 - env.rain * 0.6);
    show(this.mist, this.ter.lake ? m : 0, this.mg.userData.n);
    this.birds.tick(t, dt, env, still, tgt);
    // Neues hochladen
    if (this.fresh[1] >= 0) {
      const [a, b] = this.fresh;
      for (const q of this.ba) {
        q.clearUpdateRanges();
        q.addUpdateRange(a * q.itemSize, (b - a + 1) * q.itemSize);
        q.needsUpdate = true;
      }
      this.fresh = [1e9, -1];
    }
    this.burst.visible = this.end > t || this.vor;
    for (const h of this.halt) h.visible = this.vor;
    if (this.need && now > this.need && !W.queue.length && !act) {
      this.need = 0;
      this.scan();
    }
    this.chart();
  }
}
