// Flotte: Lage und Fahrt der Schiffe, Segel, Mannschaft, Kielwasser, Leinen und Laternen.
import * as T from '../vendor/three.webgpu.js';
import { Discard, Fn, If, attribute, cameraProjectionMatrix, cameraViewMatrix, clamp as cl, distance, mix, positionGeometry, smoothstep, varyingProperty, vec2, vec3, vec4 } from '../vendor/three.tsl.js';
import { U, WL, vn } from './shade.js';
import { hex, clamp, lerp, smooth, hyp, TAU, rng } from './util.js';
import { MEHR } from './mass.js';
import { Frame, entlasse } from './geo.js';
import { Rig, Cast } from './rig.js';
import { figure, pose, stand, gait, Q, QN, BONES } from './figure.js';
import { seaAt, sea } from './sea.js';
import { schiff, ART, breite } from './ships-model.js';
import { segelwerk } from './ships-hull.js';
import { lage, platz, kapsel, Karte, wrap, artFuer } from './ships-water.js';
import { plan, werft, dauer } from './ships-yard.js';
const RN = Math.random,
  rr = (a, b) => a + RN() * (b - a),
  sanft = (t) => ((t = clamp(t)), t * t * (3 - 2 * t)),
  TEMPO = { boot: 0.95, fischer: 1.15, faehre: 0.85, kahn: 0.95, lang: 1.9, kogge: 1.45, karavelle: 1.7 },
  HOLZ = hex(0xb48a55),
  Z = new Frame(),
  U_ = [0, 0, 0];
export const rund = (p) => p?.length > 3 && hyp(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 4;
const auf = (P, s) => {
  // Punkt auf einem Weg mit Metern als Maß, an den Enden geradeaus weiter
  const n = P.length - 1,
    i = clamp(Math.floor(s), 0, n - 1),
    t = s - i,
    a = P[i],
    b = P[i + 1];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
};
const IM_WEG = new Set(['jetty', 'path', 'kai', 'anleger', 'mole', 'werft', 'leuchtturm']);
export class Flotte {
  constructor(W) {
    this.W = W;
    W.schiffe = this;
    this.M = new Map();
    this.karte = new Karte(W);
    this.frist = Infinity;
    this.karteB = new Karte(W); // für Ruderboote: dort sind hohe Brücken offen
    this.kv = '';
    this.S = null; // Eingabe: solange gezogen wird, bleibt der Wunsch im Spielstand unberührt
    this.t = 0;
    this.figs = [];
  }
  get busy() {
    return !!(this.S?.act || this.S?.hd);
  }
  // Andere Schiffe als Hindernis. alle: auch fahrende
  andere(self, alle) {
    const l = [];
    for (const o of this.M.values()) if (o !== self && o.da && (alle || !o.P) && !o.trocken) l.push(kapsel(o.x, o.z, o.a, o.L, o.B));
    return l;
  }
  lage(self) {
    return lage(this.W, self, this.andere(self));
  }
  // Wo ist das Schiff gerade? Hat sich sein Wunsch geändert, sucht es sich einen neuen Platz
  ort(it) {
    let st = this.M.get(it.id);
    if (!st || (st.it !== it && st.it.id === undefined)) {
      st = { id: it.id, x: it.x ?? it.pts[0][0], z: it.z ?? it.pts[0][1], a: it.rot || 0, v: 0, d: 0, s: 0, k: it.k, L: it.d, B: breite(it.k, it.d), segel: null, o: RN() * 99, neu: true, tr: [], wait: 0, ein: 0 };
      if (it.id !== undefined) this.M.set(it.id, st);
    }
    st.it = it;
    const key = it.pts ? JSON.stringify([it.pts, it.k, it.d]) : [it.x, it.z, it.rot, it.d, it.k].join();
    // wish leer: nach einer Änderung am Ufer sucht jedes Schiff neu, je Bild nur ein paar. Bis dahin liegt es, wo es war
    if (key !== st.wish && !(st.wish === '' && performance.now() > this.frist)) {
      st.wish = key;
      it.pts ? this.linie(st) : this.liegen(st);
      st.neu = false;
    }
    return st;
  }
  liegen(st) {
    const it = st.it,
      alt = st.P && !st.neu,
      p = platz(this.lage(st), { x: it.x, z: it.z, a: it.rot || 0, L: it.d, k: it.k }, { snap: this.S?.snapping?.() ?? true });
    st.P = null;
    st.trocken = !p;
    if (!p) Object.assign(st, { x: it.x, z: it.z, a: it.rot || 0, L: it.d, k: it.k, B: breite(it.k, it.d), b: null, da: true, st: 'liegt' });
    else {
      st.b = p.b || null;
      const fern = hyp(p.x - st.x, p.z - st.z);
      Object.assign(st, { L: p.L, k: p.k, B: p.B, da: true });
      if (alt && fern > 1.5) {
        // Route gelöscht: heimfahren
        this.seekarte();
        const w = this.karte.route([[st.x, st.z], [p.x, p.z]], p.B / 2 + 0.4);
        if (w) {
          Object.assign(st, { P: [w, w], heim: p, d: 0, s: 0 });
          this.wende(st, 0);
          return;
        }
      }
      Object.assign(st, { ziel: [p.x, p.z, p.a], st: 'liegt' });
      if (st.neu || !this.busy) Object.assign(st, { x: p.x, z: p.z, a: p.a });
    }
  }
  // Brücken, unter denen ein Ruderboot durchpasst
  get tore() {
    return (this.life?.nav.tore || []).filter((t) => t.h >= 1.35 && t.w >= 3.1);
  }
  seekarte() {
    const W = this.W,
      v = [W.tv, W.lv, sea.nr, W.items.length, W.paths.length, this.tore.map((t) => [t.x.toFixed(1), t.z.toFixed(1)])].join() + this.andere(null).map((k) => k.map((q) => q | 0)).join();
    if (v === this.kv) return;
    this.kv = v;
    this.karte.build(lage(W, null, this.andere(null)));
    this.karteB.auf = !!this.tore.length;
    if (this.karteB.auf) this.karteB.build(lage(W, null, this.andere(null), this.tore));
  }
  // Route legen: rechts fahren, an den Enden festmachen oder wenden
  linie(st) {
    const it = st.it;
    this.seekarte();
    let L = it.d,
      k = it.k,
      B = breite(k, L),
      ring = rund(it.pts);
    const karte = () => (k === 'boot' && this.karteB.auf ? this.karteB : this.karte);
    const E = this.lage(st),
      kai = [null, null],
      // Anfang und Ende dorthin, wo es wenden kann; liegt dort ein Kai oder Steg, macht es später fest
      ziele = () =>
        it.pts.map((p, i) => {
          const e = i === 0 ? 0 : i === it.pts.length - 1 ? 1 : -1;
          if (ring || e < 0) return p;
          const o = it.pts[e ? i - 1 : 1],
            q = platz(E, { x: p[0], z: p[1], a: Math.atan2(p[0] - o[0], p[1] - o[1]), L, k }, { weit: 0.4 });
          kai[e] = q?.b ? q : null;
          return karte().nah(p[0], p[1], L * 0.45 + 0.2, q?.b ? 9 : 7) || p;
        });
    let w = karte().route(ziele(), B / 2 + 0.5, ring);
    // zu schmal: kleineres Schiff
    for (let i = 0; i < 4 && L > 3 && (!w || w.some((p) => karte().luft(...p) < B / 2 + 0.05)); i++) {
      L = Math.max(2.9, L * 0.75);
      k = artFuer(L, k);
      B = breite(k, L);
      w = karte().route(ziele(), B / 2 + 0.5, ring);
    }
    if (!w || w.length < 4) {
      // kein Weg: am Anfang liegen
      const p = platz(this.lage(st), { x: it.pts[0][0], z: it.pts[0][1], a: 0, L: it.d, k: it.k }, { snap: true });
      st.P = null;
      st.trocken = !p;
      st.b = p?.b;
      Object.assign(st, p ? { x: p.x, z: p.z, a: p.a, L: p.L, k: p.k, B: p.B } : { x: it.pts[0][0], z: it.pts[0][1] }, { st: 'liegt', da: true });
      st.ziel = [st.x, st.z, st.a];
      return;
    }
    // unter Brücken auf der Achse der Durchfahrt bleiben
    const mitte = (p) => {
      if (k === 'boot')
        for (const t of this.tore) {
          const X = p[0] - t.x,
            Z = p[1] - t.z,
            v = X * t.nz - Z * t.nx,
            q = (1 - smooth(t.B + 0.8, t.B + 4, Math.abs(X * t.nx + Z * t.nz))) * (Math.abs(v) < t.w / 2 + 0.6);
          p = [p[0] - t.nz * v * q, p[1] + t.nx * v * q];
        }
      return p;
    };
    const spur = (l, e) =>
      l.map((p, i) => {
        const a = l[Math.max(0, i - 1)],
          b = l[Math.min(l.length - 1, i + 1)],
          h = hyp(b[0] - a[0], b[1] - a[1]) || 1,
          u = ring ? 0 : Math.min(1, i / 6, (l.length - 1 - i) / 6),
          o = clamp(karte().luft(...p) - B / 2 - 0.7, 0, B * 0.75) * u * e;
        return mitte([p[0] - ((b[1] - a[1]) / h) * o, p[1] + ((b[0] - a[0]) / h) * o]);
      });
    if (ring) w = w.map(mitte);
    const P = ring ? [w, w] : [spur(w, 1), spur(w.slice().reverse(), 1)];
    // wenden kann es nur, wo genug Platz ist. Fähren fahren einfach zurück
    const lag = st.st === 'warte' && !st.neu && !this.busy ? st.b : null,
      kehr = k !== 'faehre' && (ring || P.every((l) => karte().luft(...l.at(-1)) > L * 0.42));
    Object.assign(st, { P, L, k, B, ring, kehr, en: ring ? [] : [kai[1], kai[0]], trocken: false, b: null, heim: null, da: true });
    if (st.neu || this.busy) {
      let p = this.pose(st, 0, 0),
        b = null;
      // liegt am Anfang ein Kai, beginnt die Fahrt dort, den Bug schon in Fahrtrichtung
      const q = kai[0];
      if (q && ![...this.M.values()].some((o) => o !== st && o.b?.id === q.b.id && hyp(o.x - q.x, o.z - q.z) < (o.L + L) / 2)) {
        b = q.b;
        p = [q.x, q.z, Math.abs(wrap(q.a - p[2])) > Math.PI / 2 ? wrap(q.a + Math.PI) : q.a];
      }
      Object.assign(st, { d: 0, s: 0, x: p[0], z: p[1], a: p[2], b, auf: false, st: 'warte', wait: b ? 9 : 1.2, ziel: p });
      return;
    }
    // liegt es gerade fest und der Platz gilt noch, bleibt es liegen
    const e = lag ? kai.findIndex((q) => q?.b.id === lag.id && hyp(q.x - st.x, q.z - st.z) < 0.8) : -1;
    if (e >= 0) {
      Object.assign(st, { b: kai[e].b, d: 0, s: 0, auf: e === 1 });
      return;
    }
    // auf der neuen Route dort weiter, wo es am nächsten ist
    let bd = 1e9;
    P[st.d].forEach((p, i) => {
      const d = hyp(p[0] - st.x, p[1] - st.z);
      if (d < bd) [bd, st.s] = [d, i];
    });
    this.wende(st, st.s);
  }
  // Lage auf dem Weg d bei Meter s
  pose(st, d, s) {
    const P = st.P[d],
      n = P.length - 1,
      f = (s) => auf(P, st.ring ? ((s % n) + n) % n : s),
      e = st.L * 0.27,
      a = f(s - e),
      b = f(s + e),
      m = f(s);
    return [(a[0] + b[0] + m[0] * 2) / 4, (a[1] + b[1] + m[1] * 2) / 4, Math.atan2(b[0] - a[0], b[1] - a[1]) + (d && !st.kehr ? Math.PI : 0)];
  }
  // langsam in eine neue Lage drehen und gleiten
  gleit(st, p, name, dann) {
    const l = hyp(p[0] - st.x, p[1] - st.z),
      w = Math.abs(wrap(p[2] - st.a));
    st.st = name;
    st.g = { a: [st.x, st.z, st.a], b: [p[0], p[1], st.a + wrap(p[2] - st.a)], t: 0, T: Math.max(1.2, l / 0.55, w / (st.L < 7 ? 0.5 : 0.3)), dann };
    st.v = 0;
  }
  wende(st, s) {
    this.gleit(st, this.pose(st, st.d, s), 'wende', () => {
      st.st = 'fahrt';
      st.s = s;
      if (st.L > 6) this.W.crew.sound(7, st.x, st.z, 0.7);
    });
  }
  fahr(st, dt, eis) {
    if (st.st === 'fahrt') {
      const n = st.P[st.d].length - 1,
        rem = st.ring ? 1e9 : n - st.s,
        vm = TEMPO[st.k] * (st.L / ART[st.k].std) ** 0.3 * (0.8 + 0.2 * U.uWind.value);
      let v = Math.min(vm, 0.12 + rem * 0.22);
      // Vorfahrt: wer vor dem Bug liegt, wird abgewartet
      const s = Math.sin(st.a),
        c = Math.cos(st.a);
      for (const o of this.M.values()) {
        if (o === st || !o.da || o.trocken) continue;
        const dx = o.x - st.x,
          dz = o.z - st.z,
          f = (dx * s + dz * c) * (st.d && !st.kehr ? -1 : 1),
          q = Math.abs(dx * c - dz * s),
          entgegen = o.P && Math.cos(o.a - st.a) < -0.4;
        if (f > 0 && f < (st.L + o.L) / 2 + 3.5 && q < (st.B + o.B) / 2 + 0.6 && !(entgegen && st.id < o.id)) v = Math.min(v, entgegen ? 0.18 : 0);
      }
      // ein kleines Boot ist gerade unter der Brücke voraus
      if (st.k === 'boot' && this.life?.wheels.boats.some((b) => b.on && b.tor && hyp(b.x - st.x - s * 3, b.z - st.z - c * 3) < 2.6)) v = 0;
      if (eis) v = 0;
      st.v += clamp(v - st.v, -dt * 0.6, dt * 0.28);
      st.s += st.v * dt;
      if (st.ring) st.s %= n;
      const p = this.pose(st, st.d, Math.min(st.s, n));
      const w = wrap(p[2] - st.a);
      st.dreh = lerp(st.dreh || 0, w / Math.max(dt, 1e-3), Math.min(1, dt * 2));
      [st.x, st.z] = p;
      st.a += w * Math.min(1, dt * 5);
      if (rem < 0.06) {
        const e = st.heim ? (st.heim.b ? [st.heim.x, st.heim.z, st.heim.a] : null) : st.en[st.d];
        const fest = () => {
          if (st.heim) {
            st.b = st.heim.b;
            st.P = st.heim = null;
            st.ziel = [st.x, st.z, st.a];
          } else st.b = st.en[st.d]?.b || null;
          st.st = st.P ? 'warte' : 'liegt';
          st.wait = st.b ? rr(14, 24) + (this.docks?.has(st.b.id) ? 18 : 0) : rr(5, 10); // wo Arbeiter warten, bleibt es länger
        };
        e ? this.gleit(st, Array.isArray(e) ? e : [e.x, e.z, e.a], 'anlegen', fest) : fest();
        // so herum anlegen, wie es ankommt
        if (st.g && st.st === 'anlegen') {
          const g = st.g,
            w = wrap(g.b[2] - g.a[2]);
          if (Math.abs(w) > Math.PI / 2) g.b[2] = g.a[2] + wrap(w + Math.PI);
          g.T = Math.max(1.5, hyp(g.b[0] - g.a[0], g.b[1] - g.a[1]) / 0.5, Math.abs(g.b[2] - g.a[2]) / 0.3);
        }
      }
    } else if (st.st === 'wende' || st.st === 'anlegen') {
      const g = st.g;
      g.t += eis ? 0 : dt;
      const u = sanft(g.t / g.T);
      st.x = lerp(g.a[0], g.b[0], u);
      st.z = lerp(g.a[1], g.b[1], u);
      st.a = lerp(g.a[2], g.b[2], u);
      st.b = null;
      if (g.t >= g.T) {
        st.g = null;
        g.dann();
      }
    } else if (st.st === 'warte') {
      if (!eis) st.wait -= dt;
      if (st.wait < (st.halt ? -20 : 0) && this.W.ready(st.id)) {
        if (st.auf) st.d = 1 - st.d;
        st.auf = true;
        st.b = null;
        if (st.ring) st.d = 0;
        this.wende(st, 0);
      }
    }
  }
  // ---------- Modell ----------
  setz(mesh, it, g) {
    const st = this.ort(it),
      o = g.out;
    Object.assign(st, { mesh, H: o.H, out: o, stil: o.st, Lq: o.L, deck: o.deck, roh: o.roh });
    st.sg = null;
    if (o.S.length) {
      st.sg = segelwerk(o.S, it.seed || 1);
      const m = (st.tuch = new T.Mesh(st.sg.geo, this.W.mat));
      m.castShadow = m.receiveShadow = true;
      m.userData.id = it.id;
      mesh.add(m);
      if (st.segel === null) st.segel = it.segel === 0 || (st.b && it.segel !== 1) ? 0 : 1;
      if (!o.roh && this.W.sites.has(it.id) && !this.W.sites.get(it.id).done && this.W.sites.get(it.id).t < 1) st.segel = 0;
      st.sg.stell(Math.max(0.001, st.segel));
      st.sk = st.segel;
    }
    mesh.rotation.order = 'YXZ';
    mesh.userData.frei = true;
    this.lege(st, 0);
  }
  lege(st, dt) {
    const m = st.mesh,
      t = this.t,
      it = st.it,
      s = this.W.sites.get(st.id);
    if (st.trocken) {
      // auf dem Trockenen: liegt schräg auf der Seite
      m.position.set(st.x, this.W.T.h(st.x, st.z) + st.B * 0.2, st.z);
      m.rotation.set(0, st.a, 0.42);
      m.scale.setScalar(st.L / st.Lq);
      return;
    }
    if (st.ziel && !st.P) {
      // beim Verschieben weich nachkommen
      const k = this.busy ? 1 - Math.exp(-dt * 16) : 1 - Math.exp(-dt * 6);
      st.x = lerp(st.x, st.ziel[0], k);
      st.z = lerp(st.z, st.ziel[1], k);
      st.a += wrap(st.ziel[2] - st.a) * k;
    }
    const see = smooth(4, 40, seaAt(st.x, st.z)),
      still = clamp(1 - st.L / 30, 0.35, 1) * (1 - (this.eis(st) ? 0.95 : 0)) * (s && !s.done ? 0.35 : 1),
      A = (0.35 + 0.65 * U.uWind.value + see * 1.3) * still,
      o = st.o;
    let y = WL + 0.02 * A * Math.sin(t * 1.05 + o) + see * 0.05 * A * Math.sin(t * 0.72 + o * 2),
      roll = 0.02 * A * Math.sin(t * 0.93 + o * 3) + 0.012 * A * Math.sin(t * 1.61 + o),
      nick = 0.009 * A * Math.sin(t * 0.81 + o * 2) + see * 0.008 * A * Math.sin(t * 1.2 + o);
    if (st.sk) roll += (0.018 + 0.03 * Math.min(1, st.v)) * st.sk * (0.6 + 0.4 * U.uWind.value);
    roll += clamp((st.dreh || 0) * 0.25, -0.05, 0.05) * Math.min(1, st.v);
    // Stapellauf: einmal tief eintauchen und auspendeln
    if (st.lauf !== undefined) {
      const u = t - st.lauf,
        k = Math.exp(-u * 1.5);
      y -= Math.sin(u * 4.6) * k * 0.2 * clamp(st.L / 8, 0.5, 1.3);
      roll += Math.sin(u * 3.6 + 0.6) * k * 0.09;
      nick += Math.sin(u * 4.1) * k * 0.045;
      if (u > 5) delete st.lauf;
    }
    if (s && !s.done) y += 0.16 * clamp(st.L / 9, 0.4, 1) * (1 - sanft((s.t / s.T - 0.9) / 0.1));
    m.position.set(st.x, y, st.z);
    m.rotation.set(nick, st.a, roll);
    m.scale.setScalar(st.L / st.Lq);
  }
  eis(st) {
    return U.uSnow.value > 0.8 && seaAt(st.x, st.z) < 4;
  }
  // Baustelle
  plan(it, g) {
    const st = this.ort(it),
      D = dauer(st.L),
      E = this.lage(st),
      k = st.L / st.Lq,
      seiten = [-1, 1].filter((s) => {
        const o = st.B / 2 + 1.3;
        return E.passt(st.x + Math.cos(st.a) * s * o, st.z - Math.sin(st.a) * s * o, st.a, st.L * 0.8, 1.5, 0) || !E.H.length;
      }),
      frei = seiten.length ? seiten : [-1, 1].filter((s) => !st.b || Math.sign(st.b.nx * Math.cos(st.a) - st.b.nz * Math.sin(st.a)) === s),
      w = werft(g.out.H, D, frei.length ? frei : [1], it.seed || 1, g.out.hoch, g.out.S.length ? g.out.H.L * 0.8 : 0);
    st.jobs = w.jobs;
    st.wk = k;
    st.fertig = false;
    return {
      it,
      T: D,
      f: new Frame(),
      hw: g.out.B / 2,
      hd: g.out.L / 2,
      y0: 0,
      aS: plan(g, D),
      ex: w.g,
    };
  }
  // Liegt oder landet hier ein Schiff? Dann lässt der Steg seine kleinen Boote weg
  belegt(x, z) {
    return (this.lieg || []).some(([k]) => {
      const e = k[2] - k[0],
        f = k[3] - k[1],
        t = clamp(((x - k[0]) * e + (z - k[1]) * f) / (e * e + f * f || 1));
      return hyp(x - k[0] - e * t, z - k[1] - f * t) < k[4] + 1.6;
    });
  }
  raeumen() {
    if (this.busy) return;
    const l = [];
    for (const st of this.M.values()) {
      if (!st.da || st.trocken) continue;
      if (st.P) for (const p of st.en || []) p && l.push([kapsel(p.x, p.z, p.a, st.L, st.B), p.b.it]);
      else if (st.b) l.push([kapsel(...(st.ziel || [st.x, st.z, st.a]), st.L, st.B), st.b.it]);
    }
    const v = l.map(([k, id]) => id + ':' + k.map((q) => q.toFixed(1))).join();
    if (v === (this.lv ?? '')) return;
    const ids = new Set([...(this.lieg || []), ...l].map((q) => q[1]));
    this.lv = v;
    this.lieg = l;
    for (const id of ids) {
      const n = this.W.M.get(id);
      if (n) n.key = '';
    }
    this.W.sync();
  }
  // Nähe eines Schiffs, für die kleinen Boote
  nah(x, z, m = 2.2) {
    for (const o of this.M.values()) {
      if (!o.da || o.trocken) continue;
      const k = kapsel(o.x, o.z, o.a, o.L, o.B),
        e = k[2] - k[0],
        f = k[3] - k[1],
        t = clamp(((x - k[0]) * e + (z - k[1]) * f) / (e * e + f * f || 1));
      if (hyp(x - k[0] - e * t, z - k[1] - f * t) < k[4] + m) return true;
    }
    return false;
  }
  // ---------- Bewegung je Bild ----------
  build() {
    // Gelände oder Nachbarn haben sich geändert: passt noch alles?
    const v = [this.W.tv, this.W.lv, sea.nr].join() + JSON.stringify(this.W.items.filter((i) => IM_WEG.has(i.t)).map((i) => [i.pts || [i.x, i.z, i.rot], i.w, i.arch, i.ba, i.bf]));
    // neue Durchfahrten: Ruderboote mit Route suchen ihren Weg neu
    const tv = this.tore.map((t) => [t.x.toFixed(1), t.z.toFixed(1)]).join();
    if (tv !== (this.tv ?? '')) {
      this.tv = tv;
      for (const st of this.M.values()) if (st.it.pts && st.it.k === 'boot') st.wish = '';
    }
    if (v === this.bv) return;
    const erst = this.bv === undefined;
    this.bv = v;
    if (erst) return;
    for (const st of this.M.values()) st.wish = '';
  }
  // Ferne Segler auf dem offenen Meer, reine Zierde. Ziehen langsam am Horizont entlang
  ferne(t) {
    if (this.fn !== sea.nr) {
      this.fn = sea.nr;
      for (const f of this.fern || []) {
        const l = [];
        f.m.traverse((e) => e.geometry && l.push(e));
        for (const e of l) entlasse(e);
      }
      this.fern = [];
      if (!sea.on) return;
      // Bögen suchen, auf denen das Meer weit genug ist
      const w = [];
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * TAU;
        if ([95, 125, 155].every((r) => seaAt(Math.sin(a) * (r + MEHR), Math.cos(a) * (r + MEHR)) > 26)) w.push(a);
      }
      if (w.length < 5) return;
      const r = rng(sea.nr * 7 + 3, 5);
      ['karavelle', 'kogge', 'lang', 'kogge'].forEach((k, i) => {
        const g = schiff({ k, seed: 900 + i * 17 + sea.nr, d: ART[k].std }),
          m = new T.Mesh(g.geometry(), this.W.mat),
          s = segelwerk(g.out.S, 5 + i);
        m.add(new T.Mesh(s.geo, this.W.mat));
        m.rotation.order = 'YXZ';
        this.scene.add(m);
        this.fern.push({ m, a: w[Math.floor(((i + 0.5) / 4) * w.length)], r: 96 + MEHR + i * 17 + r() * 8, o: r() * 99, v: (i % 2 ? 1 : -1) * r.r(0.5, 0.9), d: Math.min(0.5, w.length * 0.018) });
      });
    }
    for (const f of this.fern || []) {
      // hin und her auf einem Bogen, an den Enden wendet es
      const T_ = (f.d * 2 * f.r) / Math.abs(f.v),
        u = ((t + f.o * 9) / T_) % 2,
        hin = u < 1,
        k = hin ? u : 2 - u,
        a = f.a - f.d + k * 2 * f.d,
        kurs = a + (hin ? 1 : -1) * (Math.PI / 2);
      f.m.position.set(Math.sin(a) * f.r, WL + Math.sin(t * 0.7 + f.o) * 0.07, Math.cos(a) * f.r);
      f.k = f.k === undefined ? kurs : f.k + wrap(kurs - f.k) * 0.004;
      f.m.rotation.set(Math.sin(t * 0.8 + f.o) * 0.012, f.k, 0.05 + Math.sin(t * 0.6 + f.o) * 0.03);
    }
  }
  link(scene, life) {
    this.scene = scene;
    this.life = life;
  }
  tick(t, dt, env) {
    this.t = t;
    this.env = env;
    this.ferne(t);
    const W = this.W,
      L = W.items.filter((i) => i.t === 'ship');
    if (this.M.size) for (const [id, st] of this.M) if (!W.byId?.has(id) || !L.includes(st.it)) if (!W.get(id)) this.M.delete(id);
    if (!L.length) {
      this.raeumen();
      if (this.C) this.C.mesh.visible = false;
      if (this.kiel) this.kiel.visible = false;
      return;
    }
    let sync = false;
    this.frist = performance.now() + 2;
    for (const it of L) {
      const st = this.ort(it),
        n = W.M.get(it.id);
      if (!n?.mesh) continue;
      if (st.mesh !== n.mesh) continue;
      const eis = this.eis(st);
      if (st.P && !W.draft.has(it.id)) this.fahr(st, dt, eis);
      this.lege(st, dt);
      // gefundenen Platz merken, sobald niemand mehr zieht
      if (!this.busy && st.wish !== '' && !st.trocken && !W.draft.has(it.id)) {
        if (!it.pts && st.ziel && (it.x !== st.ziel[0] || it.z !== st.ziel[1] || it.rot !== st.ziel[2])) [it.x, it.z, it.rot] = st.ziel;
        if (it.d !== st.L || it.k !== st.k) {
          it.d = st.L;
          it.k = st.k;
          sync = true;
        }
        it.w = st.B;
        st.wish = it.pts ? JSON.stringify([it.pts, it.k, it.d]) : [it.x, it.z, it.rot, it.d, it.k].join();
      }
      this.bau(st, t);
      this.tuecher(st, dt);
    }
    this.frist = Infinity;
    if (sync) W.sync();
    this.raeumen();
    this.boote(dt);
    this.leute(t, dt, env);
    this.schaum(t, dt);
    // Laternen spiegeln sich als Lichtfleck
    if (env.night > 0.02)
      for (const st of this.M.values()) {
        if (!st.mesh || !W.ready(st.id)) continue;
        const l = st.out.licht;
        for (let i = 0; i < Math.min(2, l.length); i++) {
          const p = this.pt(st, l[i]);
          this.life.people.glow.push([p[0], p[2], 2.6 + st.L * 0.12, WL + 1.6]);
        }
      }
  }
  pt(st, p, o = [0, 0, 0]) {
    const e = st.mesh.matrixWorld.elements;
    for (let i = 0; i < 3; i++) o[i] = e[i] * p[0] + e[i + 4] * p[1] + e[i + 8] * p[2] + e[i + 12];
    return o;
  }
  bau(st, t) {
    const s = this.W.sites.get(st.id);
    if (!s || st.fertig || !st.jobs) return;
    if (s.t > s.T * 0.93 && s.t < s.T + 1) {
      st.fertig = true;
      st.lauf = t;
      const fx = this.life?.fx;
      if (fx && !fx.calm?.matches)
        for (let i = 0; i < 26 + st.L * 3; i++) {
          const u = RN() * 2 - 1,
            e = RN() < 0.5 ? -1 : 1,
            p = this.pt(st, [e * (st.H.hw(u, 0) + 0.15), 0, (u * st.H.L) / 2]);
          fx.splash(p[0], p[2], 3, RN() * 0.5);
        }
      if (st.L > 6) this.W.crew.sound(7, st.x, st.z, 1);
      else this.W.crew.sound(5, st.x, st.z, 0.6);
    }
  }
  tuecher(st, dt) {
    if (!st.sg) return;
    const s = this.W.sites.get(st.id),
      bau = s && !s.done,
      it = st.it;
    st.tuch.visible = !bau || s.t > s.T * 0.6;
    let z;
    if (bau) z = s.t > s.T * 0.9 ? 1 : 0;
    else if (it.segel === 1) z = 1;
    else if (it.segel === 0) z = 0;
    else if (st.P) z = st.st === 'fahrt' && (st.ring || (st.s > st.L * 0.25 && st.P[st.d].length - st.s > st.L * 0.9)) && !this.eis(st) ? 1 : 0;
    else z = st.b && st.st === 'liegt' ? 0 : 1;
    if (this.W.draft.has(st.id)) z = 1;
    if (bau && it.segel === 0) z = 0;
    const k = st.segel + clamp(z - st.segel, -dt / 2.4, dt / 1.7);
    st.segel = k;
    if (Math.abs(k - st.sk) > 0.012 || (k !== st.sk && k === z)) {
      st.sk = k;
      st.sg.stell(Math.max(0.001, sanft(k)));
    }
  }
  // Kleine Boote weichen aus
  boote(dt) {
    for (const b of this.life?.wheels.boats || []) {
      if (!b.on || b.tor) continue;
      for (const o of this.M.values()) {
        const dx = b.x - o.x,
          dz = b.z - o.z,
          s = Math.sin(o.a),
          c = Math.cos(o.a),
          u = dx * s + dz * c,
          v = dx * c - dz * s,
          g = o.B / 2 + (o.fertig === false ? 3.6 : 1.5) - Math.abs(v); // am Bau liegen Flöße daneben
        if (!o.da || Math.abs(u) > o.L / 2 + 2.2 || g < 0) continue;
        const e = (v < 0 ? -1 : 1) * Math.min(g, dt * 1.6),
          x = b.x + c * e,
          z = b.z - s * e,
          nav = this.life.nav;
        if (nav.wd[nav.k(x, z)] >= 5) {
          b.x = x;
          b.z = z;
        } else {
          b.x += s * Math.sign(u) * dt;
          b.z += c * Math.sign(u) * dt;
        }
      }
    }
  }
  // ---------- Leute, Riemen, Leinen ----------
  besetzung() {
    const C = (this.C = new Cast(this.scene)),
      tool = (f, n = 1) => {
        const g = new Rig(9);
        f(g);
        return C.add(g, n);
      },
      ART_ = ['hemd', 'bauer', 'hemd', 'schmied', 'alt', 'hemd', 'bauer', 'herr', 'hemd', 'magd'];
    this.figs = [...Array(24)].map((_, i) => {
      const f = figure(i * 37 + 811, ART_[i % ART_.length]),
        w = { b: C.add(f.g, BONES), s: f.s, q: stand(new Float32Array(QN)), tq: new Float32Array(QN), o: RN() * 9, ph: RN(), sc: 0, slot: null, x: 0, y: 0, z: 0, a: 0 };
      w.ham = tool((g) => (g.tube([0, 0.08, 0], [0, -0.3, 0], 0.016, HOLZ, 5), g.box(Z, 0, -0.34, 0, 0.06, 0.07, 0.17, hex(0x7d8388))));
      w.brett = tool((g) => g.box(Z, 0, 0, 0, 0.2, 0.05, 2.1, hex(0xd8b27a)));
      return w;
    });
    // Riemen: innen kurz, außen lang, Blatt am Ende
    this.riem = [...Array(26)].map(() =>
      tool((g) => {
        g.tube([0, 0, -0.42], [0, 0, 0.8], 0.02, HOLZ, 5);
        g.box(Z, 0, -0.02, 0.98, 0.1, 0.04, 0.4, hex(0xa37a48));
      }),
    );
    this.lein = [...Array(22)].map(() =>
      tool((g) => {
        let p = [0, 0, 0];
        for (let i = 1; i <= 5; i++) {
          const q = [0, -i / 5, -Math.sin((i / 5) * Math.PI) * 0.12];
          g.tube(p, q, 0.022, hex(0xb49c6a), 4);
          p = q;
        }
      }),
    );
    this.steg = [...Array(6)].map(() =>
      tool((g) => {
        for (const x of [-0.15, 0, 0.15]) g.box(Z, x, -1, 0, 0.14, 1, 0.05, hex(x ? 0xa98656 : 0xb8945f));
        for (let i = 1; i < 7; i++) g.box(Z, 0, -i / 7, 0.04, 0.42, 0.022, 0.04, hex(0x8a6a44));
      }),
    );
    C.build();
  }
  // Glied zwischen zwei Punkten, auf Länge gestreckt
  streck(b, a, e, h, s = 1) {
    this.C.limb(b, a, e, h, s);
    const l = hyp(a[0] - e[0], a[1] - e[1], a[2] - e[2]) / s,
      M = this.C.M,
      o = b * 12;
    for (const i of [1, 5, 9]) M[o + i] *= l;
  }
  leute(t, dt, env) {
    if (!this.scene) return;
    if (!this.C) this.besetzung();
    const { C, W, figs } = this,
      cam = this.cam;
    C.mesh.visible = true;
    for (const st of this.M.values()) st.mesh?.updateMatrixWorld();
    // Plätze verteilen, nahe Schiffe zuerst
    if (t > (this.nx || 0) || this.nv !== this.M.size) {
      this.nx = t + 0.4;
      this.nv = this.M.size;
      const l = [];
      const O = [...this.M.values()].filter((s) => s.mesh && !s.trocken && !W.draft.has(s.id));
      for (const st of O) st.fern = cam ? hyp(cam.position.x - st.x, cam.position.y, cam.position.z - st.z) : 0;
      O.sort((a, b) => a.fern - b.fern);
      for (const st of O) {
        const s = W.sites.get(st.id),
          bau = s && !s.done && st.jobs;
        (bau ? st.jobs : st.fertig === false ? [] : st.out.platz).slice(0, bau ? 5 : 9).forEach((j, i) => l.push({ st, j, i, bau, k: st.id + (bau ? 'b' : 'c') + i }));
      }
      l.length = Math.min(l.length, figs.length);
      for (const w of figs) if (w.slot && !l.some((q) => q.k === w.slot.k && q.j === w.slot.j)) w.aus = true;
      for (const q of l) {
        if (figs.some((w) => w.slot?.k === q.k && w.slot.j === q.j && !w.aus)) continue;
        const w = figs.find((w) => !w.slot);
        if (!w) continue;
        w.slot = q;
        w.aus = false;
        w.sc = 0;
        w.tz = w.lz = q.bau ? lerp(q.j.z0, q.j.z1, RN()) : 0;
        w.neu = true;
      }
    }
    for (const w of figs) {
      if (!w.slot) {
        if (w.sc !== -1) C.hide(w.b, BONES + 2);
        w.sc = -1;
        continue;
      }
      if (!w.slot.st.mesh || !this.M.has(w.slot.st.id)) w.aus = true;
      w.sc = clamp(w.sc + dt * (w.aus ? -4 : 3), 0, 1);
      if (w.aus && w.sc <= 0) {
        w.slot = null;
        continue;
      }
      w.slot.bau ? this.werke(w, t, dt) : this.dienst(w, t, dt, env);
    }
    this.takel(t, dt, env);
    C.flush();
  }
  misch(w, dt) {
    const k = w.neu ? 1 : 1 - Math.exp(-dt * 14);
    w.neu = false;
    for (let i = 0; i < QN; i++) w.q[i] += (w.tq[i] - w.q[i]) * k;
  }
  // Schiffszimmerleute
  werke(w, t, dt) {
    const { st, j } = w.slot,
      s = this.W.sites.get(st.id),
      q = stand(w.tq),
      C = this.C,
      u = s ? s.t / s.T : 1,
      zu = u > 0.92;
    if (j.t0 && u < j.t0) return C.hide(w.b, BONES + 2);
    let job = j.job;
    if (job === 'zieht' && u > j.t1) job = 'hammer';
    const v0 = job === 'traegt' ? 1.9 : 1.3;
    if (job !== 'zieht' && t > (w.nz || 0) && Math.abs(w.tz - w.lz) < 0.05) {
      w.nz = t + (job === 'traegt' ? 0.3 : rr(1, 2.2));
      w.tz = job === 'traegt' ? (w.lz > 0 ? j.z0 : j.z1) : clamp(w.lz + rr(-2, 2), j.z0, j.z1);
    }
    const d = w.tz - w.lz,
      gehn = Math.abs(d) > 0.05 && !zu;
    if (gehn) w.lz += Math.sign(d) * Math.min(Math.abs(d), dt * v0);
    const p = this.pt(st, [j.s * j.x, j.y, w.lz], (w.p ??= [0, 0, 0])),
      innen = st.a + (j.s > 0 ? -Math.PI / 2 : Math.PI / 2),
      ziel = gehn ? st.a + (d > 0 ? 0 : Math.PI) : innen;
    w.a = w.neu ? ziel : w.a + wrap(ziel - w.a) * Math.min(1, dt * 10);
    C.hide(w.ham, 2);
    if (gehn) {
      const am = 0.26;
      w.ph = (w.ph + (v0 * dt) / (4 * am * w.s)) % 1;
      gait(q, w.ph, 0, 1, am, 0.09);
      const k = Math.cos(w.ph * TAU) * am;
      q[Q.lz] = 0.05 - k;
      q[Q.rz] = 0.05 + k;
      if (job === 'traegt') {
        q[Q.rx] = 0.24;
        q[Q.ry] = 0.42;
        q[Q.rz] = 0.2;
      }
    } else if (zu) {
      const h = Math.abs(Math.sin((t + w.o) * 7));
      q[Q.lx] = -0.24;
      q[Q.rx] = 0.24;
      q[Q.ly] = q[Q.ry] = 0.72 + h * 0.06;
      q[Q.hy] += h * 0.05;
    } else if (job === 'zieht') {
      const c = Math.sin(t * 3.2 + w.o);
      q[Q.lx] = -0.06;
      q[Q.rx] = 0.06;
      q[Q.ly] = 0.28 + c * 0.12;
      q[Q.ry] = 0.36 - c * 0.12;
      q[Q.lz] = q[Q.rz] = 0.4;
      q[Q.tp] = -0.22 + c * 0.1;
      q[Q.az] = 0.2;
      q[Q.bz] = -0.16;
    } else {
      const c = t * 1.8 + w.o,
        f = c % 1,
        k = f < 0.55 ? Math.sin((f / 0.55) * 1.57) : f < 0.68 ? 1 - (f - 0.55) / 0.13 : 0;
      q[Q.rx] = 0.17;
      q[Q.ry] = lerp(0.12, 0.52, k);
      q[Q.rz] = lerp(0.42, 0.1, k);
      q[Q.lx] = -0.15;
      q[Q.ly] = 0.12;
      q[Q.lz] = 0.4;
      q[Q.tp] = 0.16 - k * 0.12;
      q[Q.az] = 0.12;
      q[Q.bz] = -0.1;
      if (Math.floor(c - 0.68) !== w.hit) {
        w.hit = Math.floor(c - 0.68);
        this.W.crew.sound(1, p[0], p[2], 0.8);
        const fx = this.life.fx,
          X = Math.sin(w.a),
          Y = Math.cos(w.a);
        for (let i = 0; i < 2; i++) fx.put(2, p[0] + X * 0.5, p[1] + 1.15, p[2] + Y * 0.5, -X * rr(0.1, 0.7) + rr(-0.4, 0.4), rr(0.5, 1.3), -Y * rr(0.1, 0.7) + rr(-0.4, 0.4), 0.9, rr(0.04, 0.07), [0.85, 0.62, 0.36]);
      }
    }
    this.misch(w, dt);
    pose(C, { b: w.b, x: p[0], y: p[1], z: p[2], a: w.a, s: w.s * Math.max(0.01, w.sc) }, w.q, false);
    if (gehn && job === 'traegt') C.sub(w.brett, w.b + 1, 0.2, 0.44, 0.1, 0, -0.05, 0);
    else if (job === 'hammer' && !zu) C.sub(w.ham, w.b + 6, 0, -0.25, 0.01, 0, -1.35, 0);
  }
  // Mannschaft an Bord
  dienst(w, t, dt, env) {
    const { st, j } = w.slot,
      q = stand(w.tq),
      C = this.C,
      p = this.pt(st, j.p, (w.p ??= [0, 0, 0])),
      c = t + w.o * 3;
    let a = st.a + j.a;
    C.hide(w.ham, 2);
    q[Q.ny] = Math.sin(c * 0.37) * 0.5;
    if (j.job === 'rudern' || j.job === 'sitzen') {
      q[Q.hy] = 0.13 / w.s + 0.06;
      q[Q.az] = q[Q.bz] = 0.42;
      q[Q.ay] = q[Q.by] = -0.12 / w.s;
      q[Q.lz] = q[Q.rz] = 0.3;
      q[Q.ly] = q[Q.ry] = 0.02;
      if (j.job === 'rudern') {
        const k = st.zug || 0;
        q[Q.tp] = 0.18 + k * 0.3;
        q[Q.lx] = -0.16;
        q[Q.rx] = 0.16;
        q[Q.lz] = q[Q.rz] = 0.32 + k * 0.1;
        q[Q.ly] = q[Q.ry] = 0.12;
        q[Q.ny] = 0;
      }
    } else if (j.job === 'steuer') {
      q[Q.rx] = 0.12;
      q[Q.ry] = 0.12;
      q[Q.rz] = 0.34;
      if (st.v > 0.2) {
        q[Q.lx] = -0.06;
        q[Q.ly] = 0.12;
        q[Q.lz] = 0.34;
      }
      q[Q.ny] = clamp((st.dreh || 0) * 3, -0.6, 0.6) + Math.sin(c * 0.3) * 0.25;
    } else if (j.job === 'ausguck') {
      // Hand über den Augen
      if (Math.sin(c * 0.23) > -0.2) {
        q[Q.rx] = 0.1;
        q[Q.ry] = 0.62;
        q[Q.rz] = 0.2;
      }
      q[Q.ny] = Math.sin(c * 0.4) * 0.9;
      a += Math.sin(c * 0.11) * 0.5;
    } else if (j.job === 'netz') {
      q[Q.hy] = 0.42;
      q[Q.az] = 0.24;
      q[Q.bz] = 0.12;
      q[Q.tp] = 0.4;
      q[Q.lz] = 0.36 + Math.sin(c * 2.1) * 0.05;
      q[Q.rz] = 0.36 - Math.sin(c * 2.1) * 0.08;
      q[Q.ly] = 0.02;
      q[Q.ry] = 0.05 + Math.sin(c * 2.1) * 0.07;
    } else if (j.job === 'arbeit') {
      const zug = st.sg && Math.abs(st.segel - Math.round(st.segel)) > 0.01;
      if (zug || Math.sin(c * 0.19) > 0.2) {
        // Tau holen
        const k = Math.sin(c * (zug ? 5 : 2.6));
        q[Q.lx] = -0.05;
        q[Q.rx] = 0.05;
        q[Q.ly] = 0.32 + k * 0.16;
        q[Q.ry] = 0.32 - k * 0.16;
        q[Q.lz] = q[Q.rz] = 0.32;
        q[Q.tp] = -0.05 + k * 0.08;
      } else {
        // Deck schrubben
        const k = Math.sin(c * 2.4);
        q[Q.tp] = 0.62;
        q[Q.hy] -= 0.05;
        q[Q.lz] = 0.4 + k * 0.12;
        q[Q.rz] = 0.42 + k * 0.12;
        q[Q.ly] = -0.12;
        q[Q.ry] = 0.0;
        q[Q.lx] = -0.06;
        q[Q.rx] = 0.1;
        q[Q.az] = 0.14;
        q[Q.bz] = -0.14;
      }
    }
    w.a = w.neu ? a : w.a + wrap(a - w.a) * Math.min(1, dt * 8);
    this.misch(w, dt);
    pose(C, { b: w.b, x: p[0], y: p[1], z: p[2], a: w.a, s: w.s * Math.max(0.01, w.sc) }, w.q, env.cold);
  }
  // Punkt auf der Kaikante neben Schiffslänge z, o landeinwärts, v seitlich verschoben
  kante(st, z, y, o, v = 0) {
    const b = st.b,
      p = this.pt(st, [0, 0, z], U_),
      u = (p[0] - b.x) * Math.sin(b.a) + (p[2] - b.z) * Math.cos(b.a),
      m = clamp(u + v, -b.len / 2 + 0.2, b.len / 2 - 0.2);
    return [b.x + Math.sin(b.a) * m - b.nx * o, y, b.z + Math.cos(b.a) * m - b.nz * o];
  }
  // Steg zum Kai: Bordkante nach V, liefert den Fuß auf dem Kai. st.lade legt der Hafen fest, siehe harbor-waren.js
  gang(st, V) {
    const b = st.b,
      H = st.H,
      e = b.nx * Math.cos(st.a) - b.nz * Math.sin(st.a) > 0 ? -1 : 1, // Seite zum Kai
      z = st.lade?.z ?? (st.k === 'kogge' || st.k === 'karavelle' ? 0.24 : 0.1) * H.L * 0.5;
    this.pt(st, H.p(e, (z * 2) / H.L, 1, -0.12), V);
    V[1] += 0.06;
    return this.kante(st, z, b.y + 0.05, 0.55, st.lade?.v || 0);
  }
  takel(t, dt, env) {
    const { C, W } = this;
    let r = 0,
      l = 0,
      g = 0;
    const V = [0, 0, 0];
    for (const st of this.M.values()) {
      if (!st.mesh || st.trocken || !W.ready(st.id) || W.draft.has(st.id)) continue;
      const k = st.L / st.Lq,
        f = st.st === 'fahrt' || st.st === 'wende' || st.st === 'anlegen',
        rd = st.out.riemen;
      if (rd && (st.k !== 'lang' || (f && st.segel < 0.6))) {
        const v = f ? (st.st === 'fahrt' ? clamp(st.v, 0.25, 1) : 0.45) : 0;
        st.rp = (st.rp || 0) + dt * 2.4 * v;
        const c = Math.sin(st.rp),
          h = Math.cos(st.rp);
        st.zug = v ? c : 0;
        for (const o of rd) {
          if (r >= this.riem.length) break;
          this.pt(st, [o[0], o[1], o[2]], V);
          const s = o[0] > 0 ? 1 : -1;
          C.set(this.riem[r++], V[0], V[1], V[2], st.a + (s * Math.PI) / 2 - s * (v ? c * 0.42 : 0.25), v ? 0.3 - Math.max(0, h) * 0.22 : 0.2, 0, o[3] * k * 1.25);
        }
      }
      // festgemacht: Leinen und Steg
      if (st.b && (st.st === 'liegt' || st.st === 'warte')) {
        const b = st.b,
          H = st.H,
          e = b.nx * Math.cos(st.a) - b.nz * Math.sin(st.a) > 0 ? -1 : 1; // Seite zum Kai
        for (const q of [-0.8, -0.35, 0.35, 0.8]) {
          if (l >= this.lein.length || (st.L < 6 && Math.abs(q) < 0.5)) continue;
          this.pt(st, H.p(e, q, 0.98), V);
          this.streck(this.lein[l++], V, this.kante(st, (q * H.L) / 2 + (Math.abs(q) > 0.5 ? Math.sign(q) * 0.9 : -Math.sign(q) * 1.2), b.y + 0.12, 0.12), [0, 1, 0]);
        }
        if (st.L > 5.5 && g < this.steg.length) {
          const p = this.gang(st, V);
          this.streck(this.steg[g++], V, p, [0, 1, 0]);
        }
      } else if (!st.b && !st.P && st.L > 4 && l < this.lein.length) {
        // vor Anker
        const H = st.H;
        this.pt(st, [0, H.S(1) - 0.05, H.L * 0.49], V);
        this.pt(st, [0.2, -0.9, H.L * 0.49 + 1.6], U_);
        this.streck(this.lein[l++], V, U_, [0, 1, 0]);
      }
    }
    for (; r < this.riem.length; r++) C.hide(this.riem[r]);
    for (; l < this.lein.length; l++) C.hide(this.lein[l]);
    for (; g < this.steg.length; g++) C.hide(this.steg[g]);
  }
  // ---------- Schaum am Rumpf und Kielwasser ----------
  schaum(t, dt) {
    if (!this.kiel) this.wasser();
    const P = this.kp,
      A = this.ka,
      N = P.length / 3 - 8;
    let n = 0;
    const q4 = (a, b, c, d, wa, wb, wc, wd) => {
      if (n > N) return;
      for (const [p, w] of [
        [a, wa],
        [b, wb],
        [c, wc],
        [d, wd],
      ]) {
        P[n * 3] = p[0];
        P[n * 3 + 1] = p[1];
        P[n * 3 + 2] = 0;
        A[n * 2] = w[0];
        A[n * 2 + 1] = w[1];
        n++;
      }
    };
    for (const st of this.M.values()) {
      if (!st.mesh || st.trocken || this.eis(st)) continue;
      const s = Math.sin(st.a),
        c = Math.cos(st.a),
        k = st.L / st.Lq,
        H = st.H,
        rw = st.d && !st.kehr && st.P ? -1 : 1, // Fähre fährt rückwärts
        v = st.st === 'fahrt' ? st.v : 0,
        w = (x, z) => [st.x + (x * c + z * s) * k, st.z + (z * c - x * s) * k];
      // Wasserlinie
      if (st.wl?.H !== H) {
        st.wl = { H, p: [] };
        for (let i = 0; i <= 14; i++) {
          const u = Math.sin(((i / 14) * 2 - 1) * 1.5708);
          st.wl.p.push([H.hw(u, 0.02), H.z(u, 0.02), u]);
        }
      }
      const l = st.wl.p;
      for (const e of [-1, 1])
        for (let i = 0; i < 14; i++) {
          const [a, b] = [l[i], l[i + 1]],
            f = (p) => clamp(0.2 + v * 0.5 * smooth(-0.2, 1, p[2] * rw) + v * 0.12),
            br = (p) => 0.13 + v * 0.16 * smooth(0.2, 1, p[2] * rw) + 0.05 * Math.sin(t * 1.7 + p[1] * 2 + st.o);
          q4(w(e * (a[0] - 0.12), a[1]), w(e * (b[0] - 0.12), b[1]), w(e * (b[0] + br(b)), b[1] * 1.012), w(e * (a[0] + br(a)), a[1] * 1.012), [f(a), 0], [f(b), 0], [f(b), 1], [f(a), 1]);
        }
      // Spur
      const T_ = st.tr,
        h = w(0, -rw * H.L * 0.46),
        o = T_[0];
      for (const p of T_) p.t += dt;
      if (v > 0.12 && (!o || hyp(h[0] - o.x, h[1] - o.z) > 0.8)) T_.unshift({ x: h[0], z: h[1], s: s * rw, c: c * rw, v: Math.min(1.3, v), t: 0, r: RN() });
      while (T_.length > 30 || T_.at(-1)?.t > 13) T_.pop();
      if (T_.length < 2) continue;
      const pts = v > 0.12 ? [{ x: h[0], z: h[1], s: s * rw, c: c * rw, v: Math.min(1.3, v), t: 0 }, ...T_] : T_,
        al = (p) => p.v * (1 - p.t / 13) ** 1.5,
        bw = st.B * 0.5;
      for (let i = 0; i < pts.length - 1; i++) {
        const [a, b] = [pts[i], pts[i + 1]],
          y = (p, o) => [p.x + p.c * o, p.z - p.s * o],
          wa = bw * 0.62 + a.t * 0.05,
          wb = bw * 0.62 + b.t * 0.05;
        for (const e of [-1, 1]) q4(y(a, 0), y(b, 0), y(b, e * wb), y(a, e * wa), [al(a) * 0.62, 0], [al(b) * 0.62, 0], [al(b) * 0.62, 1], [al(a) * 0.62, 1]);
        // schräge Wellen nach beiden Seiten
        for (const e of [-1, 1]) {
          const f = (p) => bw * 1.1 + p.t * 0.26 * (0.5 + p.v * 0.5),
            g = (p) => 0.16 + p.t * 0.05,
            [A1, B1] = [al(a) * 0.55 * smooth(0, 0.8, a.t + 0.4), al(b) * 0.55];
          q4(y(a, e * (f(a) - g(a))), y(b, e * (f(b) - g(b))), y(b, e * f(b)), y(a, e * f(a)), [A1, 1], [B1, 1], [B1, 0], [A1, 0]);
          q4(y(a, e * f(a)), y(b, e * f(b)), y(b, e * (f(b) + g(b) * 0.5)), y(a, e * (f(a) + g(a) * 0.5)), [A1, 0], [B1, 0], [B1, 1], [A1, 1]);
        }
      }
    }
    this.kiel.visible = n > 0;
    const G = this.kiel.geometry;
    G.setDrawRange(0, (n / 4) * 6);
    for (const [a, z] of [
      ['position', 3],
      ['aA', 2],
    ]) {
      const b = G.attributes[a];
      b.clearUpdateRanges();
      b.addUpdateRange(0, n * z);
      b.needsUpdate = n > 0;
    }
  }
  wasser() {
    const n = 12000,
      g = new T.BufferGeometry(),
      ix = new Uint16Array((n / 4) * 6);
    this.kp = new Float32Array(n * 3);
    this.ka = new Float32Array(n * 2);
    for (let i = 0; i < n / 4; i++) ix.set([0, 1, 2, 0, 2, 3].map((k) => k + i * 4), i * 6);
    for (const [a, v, z] of [
      ['position', this.kp, 3],
      ['aA', this.ka, 2],
    ]) {
      const b = new T.BufferAttribute(v, z);
      b.setUsage(T.DynamicDrawUsage);
      g.setAttribute(a, b);
    }
    g.setIndex(new T.BufferAttribute(ix, 1));
    const { uTime, uNight, uEye } = U,
      q = varyingProperty('vec2', 'vq'),
      a = varyingProperty('vec2', 'va'),
      M = new T.NodeMaterial();
    Object.assign(M, { name: 'kielwasser', transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    M.vertexNode = Fn(() => {
      q.assign(positionGeometry.xy);
      a.assign(attribute('aA', 'vec2'));
      return cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(positionGeometry.x, WL + 0.025, positionGeometry.y, 1));
    })();
    M.fragmentNode = Fn(() => {
      const n = vn(q.mul(3.4).add(uTime.mul(vec2(0.3, -0.2))))
          .mul(0.6)
          .add(vn(q.mul(8).sub(uTime.mul(0.4))).mul(0.4))
          .toConst(),
        e = a.y.mul(a.y).oneMinus().toConst(),
        ae = a.x.mul(e).toConst(),
        k = smoothstep(ae.mul(-0.5).add(0.66), ae.mul(-0.42).add(0.98), n)
          .mul(0.8)
          .add(ae.mul(0.3))
          .mul(smoothstep(0, 0.3, e))
          .mul(cl(a.x.mul(2), 0, 1))
          .mul(mix(1, 0.75, smoothstep(20, 70, distance(uEye.xz, q))))
          .toConst();
      If(k.lessThan(0.01), () => {
        Discard();
      });
      return vec4(vec3(0.74, 0.81, 0.8).mul(uNight.mul(0.86).oneMinus()).mul(0.78), k.mul(0.85));
    })();
    this.kiel = new T.Mesh(g, M);
    this.kiel.frustumCulled = false;
    this.kiel.renderOrder = 4;
    this.scene.add(this.kiel);
    this.life.parts.push(this.kiel);
  }
}
