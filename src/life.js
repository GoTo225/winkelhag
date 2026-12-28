// Leben: Bühne für Leute, Tiere, Wagen und Fest, dazu Rauch, Wetter und Kleinzeug aus fx.js
import { life } from './extra.js';
import * as T from '../vendor/three.webgpu.js';
import { Fn, attribute, cameraProjectionMatrix, cameraViewMatrix, float, length, max, positionGeometry, pow, sin, varyingProperty, vec3, vec4 } from '../vendor/three.tsl.js';
import { U, wuv } from './shade.js';
import { hyp, TAU } from './util.js';
import { STUFE } from './mass.js';
import { Cast } from './rig.js';
import { Nav } from './nav.js';
import { People } from './people.js';
import { Beasts, QB, BB } from './beasts.js';
import { BONES } from './figure.js';
import { Fx } from './fx.js';
import { Wheels } from './wheels.js';
import { Festival } from './festival.js';
export class Life {
  constructor(scene, W) {
    this.s = scene;
    this.W = W;
    this.nav = new Nav(W);
    const C = (this.C = new Cast(scene));
    this.people = new People(C, W, this.nav);
    this.beasts = new Beasts(C, W, this.nav);
    this.wheels = new Wheels(C, W, this.nav, this.people.crew);
    this.fest = new Festival(scene, W, this.nav, this.people, this.wheels);
    C.build();
    this.glow = this.pools(scene);
    this.need = 0;
    this.cost = 0;
    // Rauch, Wirbel, Luft, Flieger
    this.fx = new Fx(scene, W);
    this.smoke = this.fx.smoke;
    this.parts = this.fx.on;
    this.pets = [];
    this.extra = life(W, scene, this);
  }
  settle() {
    this.fx.settle();
    // alles andere erst, wenn kurz Ruhe ist: beim Ziehen meldet sich die Welt in jedem Bild
    this.need = performance.now() + (this.nav.v ? 260 : 0);
  }
  // Lichtkreise am Boden unter getragenen Laternen
  pools(scene) {
    const p = new T.PlaneGeometry(2, 2, 8, 8),
      g = new T.InstancedBufferGeometry();
    g.setAttribute('position', p.attributes.position);
    g.setIndex(p.index);
    const a = new T.InstancedBufferAttribute(new Float32Array(48 * 4), 4);
    a.setUsage(T.DynamicDrawUsage);
    g.setAttribute('iG', a);
    g.instanceCount = 1; // beim Laden einmal ohne Größe zeichnen, sonst ruckelt der erste Abend
    const { uHt, uNight, uSnow, uTime } = U,
      q = varyingProperty('vec2', 'vq'),
      s = varyingProperty('float', 'vs'),
      M = new T.NodeMaterial();
    Object.assign(M, { name: 'laternen', transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    M.vertexNode = Fn(() => {
      const iG = attribute('iG', 'vec4');
      q.assign(positionGeometry.xy);
      s.assign(iG.x.add(iG.y));
      const p = iG.xy.add(positionGeometry.xy.mul(iG.z)).toConst(),
        y = max(uHt.sample(wuv(p)).level(0).r, iG.w.sub(1.6)).add(0.07);
      return cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(p.x, y, p.y, 1));
    })();
    M.fragmentNode = Fn(() => {
      const k = pow(max(0, float(1).sub(length(q))), 2.2);
      return vec4(vec3(1, 0.5, 0.17).mul(k).mul(0.3).mul(uNight).mul(uSnow.mul(0.4).oneMinus()).mul(sin(uTime.mul(6).add(s)).mul(0.08).add(0.92)), 1);
    })();
    const m = new T.Mesh(g, M);
    m.frustumCulled = false;
    m.renderOrder = 3;
    scene.add(m);
    return m;
  }
  crowd(t, dt, env) {
    dt = Math.max(dt, 1e-3);
    const now = performance.now(),
      sig = this.W.items.length + (this.W.tv + this.W.lv) * 1e4;
    // auch reines Löschen und Graben ändert, wo man gehen kann
    if (sig !== this.sig) {
      this.sig = sig;
      this.need = now + 300;
    }
    if (!this.werk && this.need && now > this.need && !this.W.queue.length) {
      this.need = 0;
      this.werk = this.ordnen();
    }
    // Umbau über mehrere Bilder verteilt, solange leben alle auf dem alten Plan weiter. Ändert sich das Dorf wieder, gilt der
    // angefangene Plan nicht mehr. Das Ergebnis hängt nicht von der Zahl der Bilder ab. Beim Laden darf es länger dauern
    if (this.werk && this.need) this.werk = null;
    if (this.werk) {
      const ms = this.people.ready ? 4 : 40;
      let z;
      do z = this.werk.next();
      while (!z.done && performance.now() - now < ms);
      if (z.done) this.werk = null;
    }
    if (!this.people.ready) return;
    if (this.W.paths !== this.wege || this.W.stege !== this.stege || this.need !== this.war) {
      this.wege = this.W.paths;
      this.stege = this.W.stege;
      this.war = this.need;
      if (this.nav.pruef()) {
        this.people.runter();
        this.wheels.runter();
        this.beasts.runter();
      }
    }
    this.nav.tick(0.5 + STUFE * 0.35); // lange Wege brauchen länger
    this.fest.tick(t, dt, env);
    this.people.tick(t, dt, env);
    this.wheels.tick(t, dt, env, this.people);
    for (const e of this.extra) e.tick?.(t, dt, env);
    this.beasts.tick(t, dt, env);
    if (this.fest.c) this.fest.glow(this.people.glow);
    if (this.pets.length) this.hop(t);
    this.C.flush();
    const G = this.people.glow,
      g = this.glow.geometry,
      n = Math.min(48, G.length),
      a = g.attributes.iG;
    for (let i = 0; i < n; i++) a.array.set(G[i], i * 4);
    a.needsUpdate = n > 0;
    g.instanceCount = n;
    this.glow.visible = n > 0 && env.night > 0.02;
    this.cost = this.cost * 0.98 + (performance.now() - now) * 0.02;
  }
  *ordnen() {
    const got = yield* this.wheels.plan(yield* this.nav.plan());
    yield;
    // ab hier in einem Zug
    this.nav.tausch();
    this.wheels.build(got);
    for (const e of this.extra) e.build?.();
    this.people.build();
    this.beasts.boats = this.wheels.boats;
    this.beasts.build(this.people);
    this.fest.build();
    this.people.ready = true;
  }
  tick(t, dt, cam, tgt, env, act) {
    this.cam = cam;
    this.crowd(t, dt, env);
    this.breath(dt, cam, env);
    this.fx.tick(t, dt, cam, tgt, env, act);
  }
  // Atemwolken in der Kälte, nur nahe der Kamera
  breath(dt, cam, env) {
    if (!env.cold || !this.people.ready || this.fx.calm.matches || (this.bt = (this.bt || 0) + dt) < 0.12) return;
    this.bt = 0;
    const L = this.people.L,
      p = L[(Math.random() * L.length) | 0];
    if (!p || p.st === 'heim' || p.st === 'tuer' || hyp(p.x - cam.position.x, p.z - cam.position.z) > 46) return;
    const s = Math.sin(p.a),
      c = Math.cos(p.a),
      h = this.C.pt(p.b + 2, 0, 0.06, 0.14);
    this.fx.put(11, h[0], h[1], h[2], s * 0.35, 0.1, c * 0.35, 1.3, 0.13 * p.s, [0.95, 0.97, 1], 0, 0, true);
  }
  // Klick auf Tier oder Mensch: das nächste am Strahl, das näher als max ist
  touch(ray, max, t) {
    const o = ray.origin,
      d = ray.direction;
    for (const e of this.extra) if (e.touch?.(ray, max)) return {};
    let best = null;
    const test = (e, y0, y1, r) => {
      for (let i = 0; i < 4; i++) {
        const x = e.x - o.x,
          y = y0 + ((y1 - y0) * i) / 3 - o.y,
          z = e.z - o.z,
          l = x * d.x + y * d.y + z * d.z,
          q = hyp(x - d.x * l, y - d.y * l, z - d.z * l);
        // weit weg etwas großzügiger
        if (q < r + l * 0.003 && l < max + 0.4 && (!best || l + q * 6 < best.w)) best = { w: l + q * 6, e, top: y1 };
      }
    };
    for (const p of this.people.L) if (p.st !== 'heim') test(p, p.y + 0.3, this.C.pt(p.b + 2, 0, 0.2, 0)[1], 0.3);
    for (const k in this.beasts.pool)
      for (const b of this.beasts.pool[k])
        if (b.on) {
          const h = b.b4 ? b.b4.H * b.s : 0.25 * b.s,
            y = this.C.pt(b.b, 0, 0, 0)[1];
          test(b, y - h * 0.5, y + h * 0.75, Math.max(0.2, h * 0.75));
        }
    if (!best) return null;
    const e = best.e;
    if (this.pets.some((p) => p.e === e && t - p.t < 0.5)) return e;
    this.pets.push({ e, t, n: e.k ? (e.b4 ? QB : BB) : BONES });
    if (e.k) {
      e.t = Math.max(e.t, 2.5);
      if (e.b4 && e.md === 'gras') e.md = 'schau';
    }
    const note = !e.k && Math.random() < 0.4;
    for (let i = 0; i < (note ? 2 : 1); i++)
      this.fx.put(note ? 10 : 9, e.x + i * 0.3, best.top + 0.42 + i * 0.12, e.z, i * 0.12, 0.75, 0, 1.7, note ? 0.19 : 0.23, note ? [0.85, 0.5, 0.08] : [0.72, 0.075, 0.04], i * 0.22, 0, true);
    return e;
  }
  // kleiner Freudenhüpfer: hebt alle Knochen der Figur
  hop(t) {
    this.pets = this.pets.filter((p) => t - p.t < 0.75);
    if (this.fx.calm.matches) return;
    for (const { e, n, t: t0 } of this.pets) {
      const u = (t - t0) / 0.75,
        h = Math.abs(Math.sin(u * TAU)) * (1 - u) * 0.2 * (e.k ? Math.min(1, (e.b4?.H || 0.25) * 2) : 0.7);
      for (let i = 0; i < n; i++) this.C.M[(e.b + i) * 12 + 7] += h;
    }
  }
}
