// Welt: Liste von Dingen. Ändert sich etwas, werden nur die Bauten neu erzeugt, deren Umgebung betroffen ist.
import * as T from 'three';
import { G, Frame } from './geo.js';
import { pieceMat, SIZE, WL, U } from './shade.js';
import { hyp, inside, half, FOOT, sample, rng, clamp, TAU, hex, local } from './util.js';
import { joins, solid } from './join.js';
import { house, tower, keep, church, mill } from './house.js';
import { path, wall, pathHeights } from './lines.js';
import { DECO, field } from './props.js';
import { abbey, inn, smithy, ruin, market, jetty } from './build2.js';
import { Nature } from './nature.js';
import { Between } from './between.js';
import { PAL } from './parts.js';
const WIND = 0.65;
export const topOf = (b) =>
  b.t === 'ruin'
    ? 0.5
    : b.t === 'market' || b.t === 'smithy' || b.t === 'inn' || b.t === 'abbey'
      ? b.h * 2.6 + 2.5
      : b.t === 'house' ? b.h * 2.6 + Math.min(b.w, b.d) * 0.55 : b.t === 'barn' ? 3.4 + Math.min(b.w, b.d) * 0.5 : b.h * 2.7 + 2;
export const buildAny = (it, c) =>
  (
    ({ house, barn: house, tower, keep, church, mill, path, wall, field, abbey, inn, smithy, ruin, market, jetty })[it.t] ||
    ((it, c) => {
      const g = new G(it.seed),
        y = it.k === 'boat' ? Math.max(c.y0, WL + 0.02) : c.y0;
      DECO[it.k](g, new Frame(it.x, y, it.z, it.rot || 0), rng(it.seed, 2));
      g.out.top = y + 2.5;
      return g;
    })
  )(it, c);
export const freeCtx = {
  G,
  paths: [],
  y0: 0,
  ymin: 0,
  wet: false,
  wind: WIND,
  h: () => 0,
  hit: () => false,
  free: () => true,
  open: () => true,
  near: () => false,
  nearPath: () => null,
  street: () => true,
};
const bb = (it) => {
  if (it.pts) {
    let a = [1e9, 1e9, -1e9, -1e9];
    for (const p of it.pts) a = [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[0]), Math.max(a[3], p[1])];
    const m = (it.w || 1) / 2 + 0.5;
    return [a[0] - m, a[1] - m, a[2] + m, a[3] + m];
  }
  const r = it.r && it.t !== 'flower' ? it.r : it.w ? hyp(it.w, it.d) / 2 : 1.5;
  return [it.x - r, it.z - r, it.x + r, it.z + r];
};
const near = (a, b, m) => a[0] - m < b[2] && a[2] + m > b[0] && a[1] - m < b[3] && a[3] + m > b[1];
// Neue Teile eines Umbaus ans Ende sortieren, damit nur sie aufploppen; alles andere bleibt stehen
const pid = (a, i) => (Math.round(a[i] * 40) * 73856093) ^ (Math.round(a[i + 1] * 40) * 19349663) ^ (Math.round(a[i + 2] * 40) * 83492791);
function fresh(old, geo, still) {
  const A = old.attributes.aP?.array,
    B = geo.attributes.aP?.array,
    I = geo.index?.array;
  if (!A || !B || !I) return null;
  const S = new Set(),
    F = new Set(),
    a = [],
    b = [];
  for (let i = 0; i < A.length; i += 16) S.add(pid(A, i));
  for (let i = 0; i < I.length; i += 6) {
    const h = pid(B, I[i] * 4),
      f = !S.has(h) || still?.has(h);
    if (f) F.add(h);
    for (let k = 0; k < 6; k++) (f ? b : a).push(I[i + k]);
  }
  if (b.length < 36 || b.length > I.length * 0.45) return null;
  I.set(a);
  I.set(b, a.length);
  geo.clearGroups();
  geo.addGroup(0, a.length, 0);
  geo.addGroup(a.length, b.length, 1);
  return F;
}
export class World {
  constructor(scene, terrain) {
    this.s = scene;
    this.T = terrain;
    this.items = [];
    this.M = new Map();
    this.id = 1;
    this.tv = 0;
    this.queue = [];
    this.mat = pieceMat();
    this.nat = new Nature(scene);
    this.now = 0;
    this.paths = [];
    this.on = () => {};
    this.wheelG = this.mkWheel();
    this.wind = WIND;
    this.btw = new Between(this);
  }
  add(it) {
    it.id ??= this.id++;
    it.seed ??= (Math.random() * 1e6) | 0;
    this.items.push(it);
    return it;
  }
  del(it) {
    const i = this.items.findIndex((x) => x.id === it.id);
    if (i >= 0) this.items.splice(i, 1);
  }
  get(id) {
    return this.items.find((x) => x.id === id);
  }
  pathNear(x, z, m, self) {
    for (const p of this.paths) {
      if (p.id === self || x < p.b[0] - m || x > p.b[2] + m || z < p.b[1] - m || z > p.b[3] + m) continue;
      const w = p.w / 2 + m;
      for (const q of p.pts) if (hyp(q.x - x, q.z - z) < w) return true;
    }
    return false;
  }
  ctx(it, bs, ws, ps) {
    const T = this.T,
      h = (x, z) => T.h(x, z),
      w = this,
      c = { G, h, wind: WIND, paths: ps, wet: false, y0: 0, ymin: 0 };
    if (it.x !== undefined && it.t !== 'field') {
      const l = [h(it.x, it.z)];
      if (FOOT[it.t]) {
        const [a, b] = half(it),
          f = new Frame(it.x, 0, it.z, it.rot || 0);
        for (const u of [-1, 0, 1])
          for (const v of [-1, 0, 1]) {
            const p = f.p(u * a, 0, v * b);
            l.push(h(p[0], p[2]));
          }
        for (let i = 0; i < 12; i++) {
          const s = (i / 12) * TAU,
            p = f.p(Math.sin(s) * (a + 1.2), 0, Math.cos(s) * (b + 1.2));
          if (h(p[0], p[2]) < WL - 0.25) c.wet = true;
        }
      }
      c.ymin = Math.min(...l);
      const mx = Math.max(...l),
        av = l.reduce((a, b) => a + b) / l.length;
      c.y0 = FOOT[it.t] ? Math.max(av * 0.45 + mx * 0.55, WL + 0.45) : l[0];
    }
    c.bs = bs;
    c.ws = ws;
    c.J = this.J?.get(it.id);
    if (c.J) c.y0 = c.J.y0;
    c.hit = (x, y, z) =>
      bs.some((b) => {
        const p = w.J?.get(b.id);
        return p ? solid(p, x, y, z, 0.05) : inside(b, x, z, 0.05) && y < T.h(b.x, b.z) + topOf(b);
      });
    c.free = (x, z, m = 0.15, self) =>
      !bs.some((b) => inside(b, x, z, m + 0.15)) &&
      !w.pathNear(x, z, m, self) &&
      !ws.some((l) => l.pts.some((q) => hyp(q.x - x, q.z - z) < 0.55 + m));
    c.open = (x, z) => c.free(x, z, 0.3);
    c.near = (p) => !c.free(p[0], p[2], 0.8);
    c.nearPath = (x, z) => {
      let b = null;
      for (const p of ps)
        for (const q of p.pts) {
          const d = hyp(q.x - x, q.z - z);
          if (!b || d < b.d) b = { d, x: q.x, z: q.z, p };
        }
      return b && b.d < 14 ? b : null;
    };
    c.street = (x, z) => {
      const q = c.nearPath(x, z);
      return q && q.d < q.p.w / 2 + 2.6;
    };
    return c;
  }
  base(it) {
    return this.ctx({ ...it, id: null }, [], [], []).y0;
  }
  // Umgebung prüfen und Neubau einreihen; act = Ding, das gerade gezogen wird (sofort)
  sync(act = null, full = true) {
    const J = new Map(),
      B = new Map();
    for (const it of this.items) {
      J.set(it.id, JSON.stringify(it));
      B.set(it.id, bb(it));
    }
    const old = new Map(this.paths.map((p) => [p.id, p]));
    this.paths = this.items
      .filter((i) => i.t === 'path' && i.pts.length > 1)
      .map((it) => {
        const k = J.get(it.id) + this.tv,
          o = old.get(it.id);
        if (o && o.key === k) return o;
        return { id: it.id, key: k, w: it.w, it, b: B.get(it.id), pts: pathHeights(it, (x, z) => this.T.h(x, z)) };
      });
    const solid = this.items.filter((i) => i.t !== 'tree' && i.t !== 'flower'),
      alive = new Set(solid.map((i) => i.id));
    for (const [id, m] of this.M)
      if (!alive.has(id)) {
        this.drop(m);
        this.M.delete(id);
        this.dirty = true;
      }
    this.J = joins(this.items, (i) => this.base(i));
    // beim Ziehen sofort: das Ding selbst und Häuser, deren Anschluss sich gerade ändert
    const list = full ? solid : solid.filter((i) => i === act || (this.M.get(i.id)?.jk ?? '') !== (this.J.get(i.id)?.key ?? ''));
    for (const it of list) {
      if (it.pts && it.pts.length < 2) continue;
      const b = B.get(it.id),
        nb = solid.filter((o) => o !== it && o.t !== 'deco' && near(b, B.get(o.id), o.t === 'path' ? 8 : 2.5));
      let hh = '';
      if (it.pts) for (const p of sample(it.pts, 2)) hh += this.T.h(p.x, p.z).toFixed(1);
      else
        for (let i = 0; i <= 4; i++)
          for (let j = 0; j <= 4; j++) hh += this.T.h(b[0] + ((b[2] - b[0]) * i) / 4, b[1] + ((b[3] - b[1]) * j) / 4).toFixed(1);
      const key = J.get(it.id) + nb.map((o) => J.get(o.id)).join() + hh + (this.J.get(it.id)?.key ?? ''),
        m = this.M.get(it.id);
      if (m && m.key === key) continue;
      const job = { it, key, nb };
      if (it === act) this.make(job);
      else {
        const i = this.queue.findIndex((q) => q.it.id === it.id);
        i >= 0 ? (this.queue[i] = job) : this.queue.push(job);
      }
    }
    this.queue = this.queue.filter((q) => alive.has(q.it.id));
    if (full) this.nat.sync(this, this.now);
    this.masks();
  }
  make({ it, key, nb }) {
    const bs = nb.filter((o) => FOOT[o.t]),
      ps = this.paths.filter((p) => (p.id === it.id ? false : nb.some((o) => o.id === p.id))),
      ws = nb.filter((o) => o.t === 'wall' && o.pts.length > 1).map((o) => ({ pts: sample(o.pts, 0.7), it: o }));
    const c = this.ctx(it, bs, ws, ps);
    if (it.t === 'path') {
      c.self = this.paths.find((p) => p.id === it.id)?.pts;
      if (!c.self) return;
    }
    let g;
    try {
      g = buildAny(it, c);
    } catch (e) {
      console.error('Bau', it.t, it.k || '', e);
      (this.errors ??= []).push(it.t + ': ' + e.message);
      return;
    }
    const o = this.M.get(it.id);
    let mesh = null;
    if (!g.empty) {
      mesh = new T.Mesh(g.geometry(), this.mat);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.id = it.id;
      this.s.add(mesh);
    }
    const n = { key, jk: c.J?.key, mesh, out: g.out, anim: [] };
    for (const a of g.out.anim) {
      const m = a.k === 'wheel' ? new T.Mesh(this.wheelG, this.mat) : this.sails(a);
      m.position.set(...a.p);
      m.rotation.order = 'YXZ';
      m.rotation.y = a.r;
      m.castShadow = m.receiveShadow = true;
      if (a.k === 'wheel') m.scale.setScalar(a.R / 1.75);
      m.userData.id = it.id;
      this.s.add(m);
      n.anim.push([m, a.k === 'wheel' ? 0.55 : 0.42]);
    }
    if (o) {
      n.grow = o.grow;
      if (mesh && o.mesh && (o.grow === null || o.new)) {
        n.new = fresh(o.mesh.geometry, mesh.geometry, o.new);
        n.grow = n.new ? (o.grow ?? this.now) : null;
      }
      this.drop(o);
    } else n.grow = this.now;
    if (mesh && n.grow !== null) {
      const b = mesh.geometry.boundingBox,
        m = pieceMat({
          grow: { uGrow: { value: 0 }, uBase: { value: Math.max(b.min.y, b.max.y - 14) }, uHi: { value: Math.max(1, b.max.y - b.min.y) } },
        });
      mesh.material = n.new ? [this.mat, m] : m;
      n.gm = m;
    }
    this.M.set(it.id, n);
    this.dirty = true;
    this.on('built', it, n);
  }
  drop(m) {
    if (m.mesh) {
      this.s.remove(m.mesh);
      m.mesh.geometry.dispose();
    }
    m.gm?.dispose();
    for (const [a] of m.anim) {
      this.s.remove(a);
      if (a.geometry !== this.wheelG) a.geometry.dispose();
    }
  }
  tick(now, dt, budget = 9) {
    this.now = now;
    const t0 = performance.now();
    while (this.queue.length && performance.now() - t0 < budget) this.make(this.queue.shift());
    if (this.dirty && !this.queue.length) {
      this.dirty = false;
      this.btw.sync();
      this.masks();
      this.on('settled');
    }
    let mv = false;
    for (const n of this.M.values()) {
      for (const [m, s] of n.anim) {
        m.rotation.z += dt * s * (m.geometry === this.wheelG ? 1 : 0.5 + U.uWind.value * 0.6);
        mv = true;
      }
      if (n.gm) {
        const t = (now - n.grow) / 1.15;
        n.gm.userData.u.uGrow.value = Math.min(1, t);
        mv = true;
        if (t >= 1) {
          n.mesh.material = this.mat;
          n.gm.dispose();
          n.gm = null;
          n.grow = n.new = null;
        }
      }
    }
    if (this.nat.until > now - 0.1) {
      this.nat.tick(now);
      mv = true;
    }
    return mv;
  }
  masks() {
    const k = 1024 / SIZE,
      q = (v) => (v / SIZE + 0.5) * 1024,
      { c1, c2, t1, t2 } = this.T;
    for (const c of [c1, c2]) {
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#000';
      c.fillRect(0, 0, 1024, 1024);
      c.globalCompositeOperation = 'lighter';
      c.lineCap = c.lineJoin = 'round';
    }
    const line = (c, p, w, col) => {
      c.strokeStyle = col;
      c.lineWidth = w * k;
      c.beginPath();
      p.forEach((a, i) => c[i ? 'lineTo' : 'moveTo'](q(a.x), q(a.z)));
      c.stroke();
    };
    for (const p of this.paths) {
      line(c1, p.pts, p.w + 0.9, 'rgb(70,0,0)');
      line(c1, p.pts, p.w + 0.2, 'rgb(110,0,0)');
      line(c1, p.pts, p.w - 0.5, 'rgb(120,0,0)');
      if (p.it.cob !== 0) line(c2, p.pts, p.w + 1.2, 'rgb(255,0,0)');
    }
    const box = (c, b, m, col) => {
      c.save();
      c.translate(q(b.x), q(b.z));
      c.rotate(-(b.rot || 0));
      c.fillStyle = col;
      c.beginPath();
      if (b.r) c.arc(0, 0, (b.r + m) * k, 0, TAU);
      else c.rect((-b.w / 2 - m) * k, (-b.d / 2 - m) * k, (b.w + 2 * m) * k, (b.d + 2 * m) * k);
      c.fill();
      c.restore();
    };
    const dot = (c, x, z, r, col) => {
      const g = c.createRadialGradient(q(x), q(z), 0, q(x), q(z), r * k);
      g.addColorStop(0, `rgba(${col},1)`);
      g.addColorStop(0.35, `rgba(${col},.5)`);
      g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g;
      c.fillRect(q(x - r), q(z - r), 2 * r * k, 2 * r * k);
    };
    for (const b of this.items) {
      if (b.t === 'ruin') box(c1, b, 0.3, 'rgb(0,48,0)');
      else if (FOOT[b.t]) {
        box(c1, b, 0.9, 'rgb(0,50,0)');
        box(c1, b, 0.5, 'rgb(0,60,0)');
        box(c1, b, 0.1, 'rgb(0,150,0)');
      } else if (b.t === 'field') box(c2, b, 0.25, 'rgb(0,255,0)');
      else if (b.t === 'wall' && b.pts.length > 1) line(c1, sample(b.pts, 1), b.kind === 'mauer' || !b.kind ? 1.1 : 0.5, 'rgb(0,110,0)');
      else if (b.t === 'jetty' && b.pts.length > 1) line(c1, sample(b.pts, 1), b.w + 0.3, 'rgb(0,150,0)');
      else if (b.t === 'deco' && b.k !== 'boat') dot(c1, b.x, b.z, b.k === 'fountain' ? 3.4 : 1.5, '0,255,0');
      else if (b.t === 'flower') {
        dot(c2, b.x, b.z, b.r, '0,0,255');
        dot(c2, b.x, b.z, b.r, '0,0,160');
      }
    }
    const poly = (c, p, col) => {
      c.fillStyle = col;
      c.beginPath();
      p.forEach((a, i) => c[i ? 'lineTo' : 'moveTo'](q(a.x), q(a.z)));
      c.fill();
    };
    this.btw.paint(c1, c2, line, poly, dot);
    for (const n of this.M.values()) for (const [x, z, r] of n.out.lamps) dot(c1, x, z, r, '0,0,255');
    t1.needsUpdate = t2.needsUpdate = true;
  }
  mkWheel() {
    const g = new G(4),
      f = new Frame(),
      m = { at: (u, v, o) => [u, v, o] },
      c = PAL.wood[1],
      R = 1.75;
    for (const z of [-0.32, 0.32]) for (const r of [R, R * 0.62]) g.arc(m, 0, 0, r - 0.13, r, 0, TAU, 16, z - 0.04, z + 0.04, c);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        x = Math.cos(a),
        y = Math.sin(a);
      for (const z of [-0.32, 0.32]) g.beam(m, x * 0.1, y * 0.1, x * R, y * R, 0.09, z - 0.03, z + 0.03, PAL.timber[1]);
      const b = a + 0.1;
      g.hex8(
        [
          [x * R * 0.72, y * R * 0.72, -0.34],
          [x * R * 1.03, y * R * 1.03, -0.34],
          [Math.cos(b) * R * 1.03, Math.sin(b) * R * 1.03, -0.34],
          [Math.cos(b) * R * 0.72, Math.sin(b) * R * 0.72, -0.34],
          [x * R * 0.72, y * R * 0.72, 0.34],
          [x * R * 1.03, y * R * 1.03, 0.34],
          [Math.cos(b) * R * 1.03, Math.sin(b) * R * 1.03, 0.34],
          [Math.cos(b) * R * 0.72, Math.sin(b) * R * 0.72, 0.34],
        ],
        PAL.wood[0],
      );
    }
    g.tube([0, 0, -0.7], [0, 0, 0.45], 0.14, PAL.timber[0], 8);
    return g.geometry();
  }
  sails({ R, c }) {
    const g = new G(6),
      m = { at: (u, v, o) => [u, v, o] },
      w = PAL.timber[1];
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2,
        C = Math.cos(a),
        S = Math.sin(a),
        q = { at: (u, v, o) => [C * u - S * v, S * u + C * v, o + (v > 0 ? v * 0.18 : 0)] };
      g.hx(q, 0, R, -0.07, 0.07, -0.07, 0.07, w);
      const n = Math.round(R / 0.42);
      for (let k = 2; k < n; k++) {
        const u = (k * R) / n;
        g.hx(q, u - 0.025, u + 0.025, 0.05, 0.95, -0.02, 0.03, w);
      }
      for (const v of [0.5, 0.95]) g.hx(q, (R * 2) / n, R, v - 0.03, v + 0.03, -0.02, 0.03, w);
      for (let k = 2; k < n - 1; k++) {
        const A = (k * R) / n,
          B = ((k + 1) * R) / n;
        g.quad(q.at(A, 0.09, 0.04), q.at(B, 0.09, 0.04), q.at(B, 0.9, 0.05), q.at(A, 0.9, 0.05), k % 2 ? c : c.map((x) => x * 0.93), 2, null, 0.3);
      }
    }
    g.cyl(new Frame(0, 0, 0), 0, -0.12, 0, 0.2, 0.2, 0.24, 8, w);
    return new T.Mesh(g.geometry(), this.mat);
  }
  pick(ray) {
    const l = [];
    for (const n of this.M.values()) {
      if (n.mesh) l.push(n.mesh);
      for (const a of n.anim) l.push(a[0]);
    }
    const h = ray.intersectObjects(l, false)[0];
    let best = h ? { d: h.distance, id: h.object.userData.id } : null;
    const o = ray.ray.origin,
      d = ray.ray.direction,
      c = new T.Vector3();
    for (const t of this.nat.vis || []) {
      const y = this.T.h(t.x, t.z),
        hh = (t.k === 'busch' || t.k === 'fels' ? 0.5 : 2.4) * t.s,
        r = (t.k === 'busch' || t.k === 'fels' ? 0.7 : 1.05) * t.s;
      c.set(t.x, y + hh, t.z).sub(o);
      const q = c.dot(d);
      if (q > 0 && c.addScaledVector(d, -q).length() < r && (!best || q < best.d)) best = { d: q, id: t.id };
    }
    return best && { ...best, it: this.get(best.id) };
  }
}
