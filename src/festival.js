// Dorffest: Wimpelketten zwischen den Häusern, Bühne, Tanz, Himmelslaternen und kleines Feuerwerk
import * as T from 'three';
import { Frame, K } from './geo.js';
import { Rig } from './rig.js';
import { U, GL, WL } from './shade.js';
import { hex, vary, mixc, rng, lerp, clamp, TAU, hyp, inside, FOOT } from './util.js';
import { cc } from './nav.js';
import { mini } from './props.js';
import { topOf } from './world.js';
import { PAL, FLOWERS, LEAF } from './parts.js';
import { Q } from './figure.js';
const Z0 = new Frame(),
  rr = (a, b) => a + Math.random() * (b - a),
  wrap = (d) => {
    d %= TAU;
    return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d;
  },
  SETS = [
    [0xc23b2e, 0xf1e8d2],
    [0x2f6d8f, 0xf1e8d2, 0xd9a233],
    [0xd9a233, 0x55803a, 0xc23b2e],
    [0xe08aa0, 0xf1e8d2, 0x7a4a86],
    [0x55803a, 0xf1e8d2],
    [0xc23b2e, 0xd9a233, 0x2f6d8f, 0x55803a, 0x7a4a86],
  ].map((l) => l.map(hex)),
  BEAT = 0.5;
export class Festival {
  constructor(scene, W, nav, people, wheels) {
    this.s = scene;
    this.W = W;
    this.nav = nav;
    this.people = people;
    this.wheels = wheels;
    this.on = 0;
    this.th = 0;
    this.om = 0.2;
    this.mat = this.material();
    this.sky = this.lanterns();
    this.fw = this.fireworks();
    this.pops = [];
    this.next = 2;
    scene.add(this.sky, this.fw);
  }
  build() {
    this.dirty = true;
  }
  // ---------- Platz suchen ----------
  place() {
    const { W, nav } = this,
      foot = W.items.filter((i) => FOOT[i.t]),
      C = [];
    for (const p of W.paths) if (p.w >= 1.9) p.pts.forEach((s, i) => i % 4 === 0 && hyp(s.x, s.z) < 46 && C.push([s.x, s.z]));
    for (const i of W.items) if (i.t === 'deco' && (i.k === 'fountain' || i.k === 'well')) C.push([i.x, i.z, i]);
    for (const i of W.items) if (i.t === 'platz' && i.r > 5) C.push([i.x, i.z, i]);
    if (!C.length) for (const f of foot) for (let i = 0; i < 8; i++) C.push([f.x + Math.sin(i * 0.8) * 9, f.z + Math.cos(i * 0.8) * 9]);
    if (!C.length) C.push([0, 0]);
    let best = null;
    for (const [x, z, it] of C) {
      if (nav.brk[nav.pi[nav.k(x, z)]]?.[nav.pk[nav.k(x, z)]]) continue;
      let s = it ? 6 : 0;
      for (const f of foot) {
        const d = hyp(f.x - x, f.z - z);
        if (d < 17) s += 1.6 - d / 17;
      }
      // Kreis zum Tanzen: ringsum frei
      let R = 0,
        rs = 0;
      for (let q = it ? (it.k === 'fountain' ? 3.35 : 2.3) : 2.0; q < 4.6; q += 0.35) {
        let ok = 0;
        for (let i = 0; i < 28; i++) {
          const k = nav.k(x + Math.sin((i / 28) * TAU) * q, z + Math.cos((i / 28) * TAU) * q);
          ok += nav.c[k] && nav.c[k] < 80 && nav.d[k] >= 3 ? 1 : 0;
        }
        const v = ok === 28 ? 10 - Math.abs(q - 3.3) * 1.5 : 0;
        if (v > rs) {
          rs = v;
          R = q;
        }
      }
      let open = 0;
      for (let i = 0; i < 40; i++) {
        const a = i * 2.4,
          q = Math.sqrt(i / 40) * 7.5,
          k = nav.k(x + Math.sin(a) * q, z + Math.cos(a) * q);
        open += nav.pi[k] >= 0 && nav.c[k] ? 1.4 : nav.c[k] ? 0.8 : 0;
      }
      s += rs + open * 0.42;
      if (!best || s > best.s) best = { s, x, z, R, it };
    }
    return best;
  }
  make() {
    // wird während des Fests gebaut, tanzen alle weiter, die ihren Platz behalten
    const keep = new Map(this.people.L.filter((p) => p.sp && this.spots?.includes(p.sp)).map((p) => [p.sp.id + p.sp.k, p])),
      was = this.c;
    this.clear(this.ok = this.place());
    const { W, nav, people } = this,
      c = this.ok;
    if (!c) return;
    this.c = c;
    this.wheels.clear({ x: c.x, z: c.z, R: Math.max(c.R, 2) + 3.4 });
    const g = (this.g = new Rig(((c.x * 91) | 0) + 5000)),
      r = rng((c.x * 77) | 0, (c.z * 55) | 0),
      gy = (x, z) => Math.max(nav.y(x, z), WL),
      S = (this.S = []),
      spots = (this.spots = []),
      y0 = gy(c.x, c.z);
    c.y = y0;
    this.lit = [];
    // Bewegung je Ecke: Schwingen der Leine, Flattern, Phase
    const tag = (f) => {
      const P = g.P;
      while (S.length < P.length) {
        const i = S.length;
        S.push(...f(P[i], P[i + 1], P[i + 2], (i / 3) | 0));
      }
    };
    const still = () => [0, 0, 0];
    const used = [],
      open = (x, z, m = 4) => {
        const k = nav.k(x, z);
        return nav.c[k] && nav.c[k] < 80 && nav.d[k] >= m && !used.some((u) => hyp(u[0] - x, u[1] - z) < u[2]);
      },
      block = (x, z, R) => {
        used.push([x, z, R + 0.5]);
        for (let a = -R; a <= R; a += 0.4) for (let b = -R; b <= R; b += 0.4) if (hyp(a, b) <= R) nav.c[nav.k(x + a, z + b)] = 0;
      };
    // Bühne für die Musik
    const rad = Math.max(c.R, 1.6);
    let stage = null;
    for (let i = 0; i < 60 && !stage; i++) {
      const a = r() * TAU,
        q = rad + r.r(2.0, 3.8),
        x = c.x + Math.sin(a) * q,
        z = c.z + Math.cos(a) * q;
      if (open(x, z, 6) && Math.abs(gy(x, z) - y0) < 0.9) stage = { x, z, a: a + Math.PI };
    }
    if (stage) {
      const y = gy(stage.x, stage.z),
        f = new Frame(stage.x, y, stage.z, stage.a),
        w = PAL.wood[2];
      for (let i = 0; i < 9; i++) g.box(f, -1.28 + i * 0.32, 0.26, 0, 0.3, 0.06, 1.5, vary(r, w, 0.14));
      for (const x of [-1.2, 0, 1.2]) for (const z of [-0.6, 0.6]) g.box(f, x, -0.5, z, 0.14, 0.76, 0.14, PAL.timber[1]);
      for (const x of [-1.38, 1.38]) g.tube(f.p(x, 0, -0.7), f.p(x, 2.5, -0.7), 0.05, PAL.timber[1], 6);
      g.tube(f.p(-1.38, 2.45, -0.7), f.p(1.38, 2.45, -0.7), 0.035, PAL.timber[1], 5);
      mini.barrel(g, f.sub(1.75, 0, 0.1), r);
      tag(still);
      // Stoffbahn als Rückwand, oben fest
      const [a, b] = r.p(SETS);
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 5; j++) {
          const q = (i, j) => f.p(-1.32 + i * 0.22, 2.42 - j * 0.42, -0.7);
          g.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), vary(r, (i >> 1) % 2 ? a : b, 0.05), K.cloth);
        }
      tag((x, yy) => [0, clamp((y + 2.42 - yy) / 2.1) * 0.9, x * 2 + yy]);
      block(stage.x, stage.z, 1.35);
      [
        [-0.8, 0.0, 'laute'],
        [0.05, 0.25, 'trommel'],
        [0.85, -0.05, 'floete'],
      ].forEach(([x, z, h], i) => {
        const p = f.p(x, 0, z),
          e = nav.near(f.p(x, 0, 1.6)[0], f.p(x, 0, 1.6)[2], 3);
        if (e) spots.push({ id: 'm' + i, k: 'musik', x: p[0], z: p[2], a: f.r + (1 - i) * 0.2, e, py: 0.32, pr: 5, kid: false, hold: h });
      });
    }
    // Reigen
    const n = c.R ? clamp(Math.floor((TAU * c.R) / 1.12), 6, 18) : 0;
    this.n = n;
    this.ring = [];
    for (let i = 0; i < n; i++) {
      const s = { id: 'r' + i, k: 'tanz', i, pr: 4 + (i % 2) * 0.4, x: 0, z: 0, move: (p, t, dt) => this.reigen(p, s, t, dt), pose: (p, q, t) => this.reigenPose(p, q, s, t) };
      this.ring.push(s);
      spots.push(s);
    }
    this.turn(0, 0);
    for (const s of this.ring) s.e = nav.near(s.x, s.z, 3) || nav.near(c.x, c.z + c.R, 5);
    // Paare, jedes mit eigener Drehung
    for (let i = 0, m = 0; i < 80 && m < 3; i++) {
      const a = r() * TAU,
        q = rad + r.r(1.5, 3.6),
        x = c.x + Math.sin(a) * q,
        z = c.z + Math.cos(a) * q;
      if (!open(x, z, 6)) continue;
      used.push([x, z, 1.7]);
      const P = { x, z, d: r.is(0.5) ? 1 : -1, w: r.r(1.3, 2.1), k: m % 2, o: r() * 9, S: [] };
      for (const e of [0, 1]) {
        const s = { id: 'p' + m + e, k: 'paar', P, e: nav.near(x, z, 2), x: x + (e ? 0.3 : -0.3), z, pr: 3.5, kid: false, move: (p, t, dt) => this.paar(p, s, e, t, dt), pose: (p, q, t) => this.paarPose(p, q, s, e, t) };
        P.S.push(s);
        spots.push(s);
      }
      m++;
    }
    // Zuschauer in lockerer Runde
    for (let i = 0, m = 0; i < 160 && m < 22; i++) {
      const a = r() * TAU,
        q = rad + r.r(1.75, 4.2),
        x = c.x + Math.sin(a) * q,
        z = c.z + Math.cos(a) * q;
      if (!open(x, z, 3)) continue;
      used.push([x, z, 0.62]);
      const v = r();
      spots.push({ id: 'z' + m, k: 'schau', x, z, a: a + Math.PI + r.r(-0.35, 0.35), e: [x, z, nav.k(x, z)], pr: 1 + r(), dur: r.r(14, 50), v, hold: v > 0.55 && v < 0.8 ? 'krug' : null, pose: (p, q, t) => this.schau(p, q, v, t) });
      m++;
    }
    for (const s of spots) s.fest = s.k !== 'schau';
    // Maibaum, wenn die Mitte frei ist
    const H = 6.6;
    if (!c.it && c.R) {
      const f = new Frame(c.x, y0, c.z),
        [a, b] = r.p(SETS),
        u = r.p(SETS);
      for (let i = 0; i < 22; i++) g.loft([[y0 + (i * H) / 22 - (i ? 0 : 0.6), 0.1 - i * 0.002, 0.1 - i * 0.002, c.z, c.x], [y0 + ((i + 1) * H) / 22, 0.098 - i * 0.002, 0.098 - i * 0.002, c.z, c.x]], 8, () => (k) => ((k + i) % 8 < 4 ? a : b));
      for (const [y, R] of [
        [H - 0.7, 0.8],
        [H - 0.1, 0.45],
      ])
        for (let i = 0; i < 26; i++) {
          const an = (i / 26) * TAU;
          g.puff(f.p(Math.sin(an) * R, y, Math.cos(an) * R), 0.11, 7, LEAF, 0.14);
          if (i % 2) for (let j = 0; j < 2; j++) g.leaf(f.p(Math.sin(an) * R * 1.12, y + r.r(-0.08, 0.1), Math.cos(an) * R * 1.12), 0.13, [0, 1, 0], r.p(FLOWERS), K.solid);
        }
      g.sphere(f.p(0, H + 0.12, 0), 0.13, 0.13, 0.13, hex(0xd9a23a), 0, 8, 6);
      tag(still);
      const m = 10;
      for (let i = 0; i < m; i++) {
        const an = (i / m) * TAU,
          col = u[i % u.length];
        for (let j = 0; j < 12; j++) {
          const q = (t, w) => {
            const R = 0.8 + t * (c.R * 0.42) + Math.sin(t * Math.PI) * 0.25,
              A = an + t * 0.35;
            return f.p(Math.sin(A) * R + Math.cos(A) * w, H - 0.75 - t * 3.6 - Math.sin(t * Math.PI) * 0.5, Math.cos(A) * R - Math.sin(A) * w);
          };
          g.quad(q(j / 12, -0.05), q(j / 12, 0.05), q((j + 1) / 12, 0.05), q((j + 1) / 12, -0.05), vary(r, col, 0.06), K.cloth);
        }
        tag((x, y) => {
          const t = clamp((y0 + H - 0.75 - y) / 4);
          return [t * 2.2, t * 0.8, i * 1.7 + y];
        });
      }
      block(c.x, c.z, 0.4);
    }
    this.bunting(g, r, tag, still, open, block, gy);
    this.mesh = this.toMesh(g, S);
    this.s.add(this.mesh);
    const L = this.sky.material.uniforms.uO.value;
    L.set(c.x, y0, c.z, 8);
    people.fest = this;
    if (was && hyp(was.x - c.x, was.z - c.z) < 0.5 && Math.abs(was.R - c.R) < 0.1)
      for (const s of spots) {
        const p = keep.get(s.id + s.k);
        if (p && (s.move || hyp(p.x - s.x, p.z - s.z) < 0.4) && (p.st === 'tu' || p.st === 'platz')) {
          s.u = p;
          p.sp = s;
          keep.delete(s.id + s.k);
          if (s.hold) people.hold(p, s.hold);
        }
      }
    for (const p of keep.values()) {
      const e = nav.near(p.x, p.z, 8);
      if (e && !nav.free(p.x, p.z)) {
        p.x = e[0];
        p.z = e[1];
      }
      p.st = 'neu';
    }
    this.g = this.S = null;
  }
  // Ankerpunkte an den Fassaden rund um den Platz, dazwischen durchhängende Leinen
  bunting(g, r, tag, still, open, block, gy) {
    const { W, nav, c } = this,
      A = [],
      ray = new T.Raycaster(),
      foot = W.items.filter((i) => FOOT[i.t]);
    for (const it of foot) {
      const d = hyp(it.x - c.x, it.z - c.z);
      if (d > 19 || it.t === 'mill') continue;
      const m = W.M.get(it.id);
      if (!m?.mesh || m.roh || (m.bau && !m.bau.done)) continue;
      const base = W.T.h(it.x, it.z),
        st = it.t === 'house' ? it.h || 1 : it.t === 'barn' ? 1.1 : 2,
        y = base + 0.4 + Math.min(2, st) * 2.55 - 0.25,
        dir = new T.Vector3(it.x - c.x, 0, it.z - c.z).normalize();
      // erst grob über den Grundriss, dann genau an der Wand
      let u = 0;
      while (u < d && !inside(it, c.x + dir.x * u, c.z + dir.z * u, 0)) u += 0.1;
      let x = c.x + dir.x * u,
        z = c.z + dir.z * u;
      if (u < 3) continue;
      ray.set(new T.Vector3(x - dir.x * 1.6, y, z - dir.z * 1.6), dir);
      ray.far = 3;
      const h = ray.intersectObject(m.mesh, false)[0];
      if (h) {
        x = h.point.x;
        z = h.point.z;
      }
      A.push({ x: x - dir.x * 0.03, y, z: z - dir.z * 0.03, a: Math.atan2(dir.x, dir.z), it, d: u });
    }
    A.sort((a, b) => a.d - b.d);
    A.length = Math.min(A.length, 9);
    // wo keine Fassade ist, kommen geschmückte Stangen hin
    const poles = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.3;
      if (A.some((q) => Math.abs(wrap(q.a - a)) < 0.62)) continue;
      for (const q of [2.6, 3.4, 4.4, 1.9]) {
        const x = c.x + Math.sin(a) * (Math.max(c.R, 1.6) + q),
          z = c.z + Math.cos(a) * (Math.max(c.R, 1.6) + q);
        if (!open(x, z, 4) || nav.road?.[nav.k(x, z)]) continue;
        const y = gy(x, z),
          h = r.r(3.9, 4.7),
          s = r.p(SETS),
          f = new Frame(x, y, z);
        for (let j = 0; j < 14; j++) g.loft([[y - (j ? 0 : 0.5) + (j * h) / 14, 0.055, 0.055, z, x], [y + ((j + 1) * h) / 14, 0.053, 0.053, z, x]], 6, () => (k) => ((k + j) % 6 < 3 ? s[0] : s[1]));
        g.sphere(f.p(0, h + 0.07, 0), 0.09, 0.09, 0.09, hex(0xd9a23a), 0, 7, 5);
        for (let j = 0; j < 3; j++) g.puff(f.p(0, h - 0.25 - j * 0.1, 0), 0.13, 9, LEAF, 0.13);
        tag(still);
        // langer Wimpel, reißt am Ende auf
        const w = r() * TAU,
          len = r.r(1.0, 1.5);
        for (let j = 0; j < 9; j++) {
          const Y = (t, e) => f.p(Math.sin(w) * (0.05 + t * len), h - 0.12 - (e ? 0.36 * (1 - t * 0.75) : 0) - t * 0.12, Math.cos(w) * (0.05 + t * len));
          g.quad(Y(j / 9, 0), Y((j + 1) / 9, 0), Y((j + 1) / 9, 1), Y(j / 9, 1), vary(r, s[j % 3 === 1 && s[2] ? 2 : j % 2], 0.05), K.cloth);
        }
        tag((X, yy, Z) => [0, clamp(hyp(X - x, Z - z) / len) * 2.2, w - hyp(X - x, Z - z) * 3.2]);
        block(x, z, 0.3);
        A.push({ x, y: y + h - 0.32, z, a, pole: 1, d: c.R + q });
        poles.push(x);
        break;
      }
    }
    A.sort((a, b) => a.a - b.a);
    const L = [],
      clear = (a, b, sag) => {
        const n = 16;
        for (let i = 1; i < n; i++) {
          const t = i / n,
            x = lerp(a.x, b.x, t),
            z = lerp(a.z, b.z, t),
            y = lerp(a.y, b.y, t) - Math.sin(t * Math.PI) * sag - 0.4;
          if (y - gy(x, z) < 2.35 && nav.c[nav.k(x, z)]) return false;
          for (const f of foot) if (inside(f, x, z, 0.15) && y < W.T.h(f.x, f.z) + topOf(f) && !(f === a.it && t < 0.12) && !(f === b.it && t > 0.88)) return false;
        }
        return true;
      },
      link = (a, b) => {
        const d = hyp(a.x - b.x, a.z - b.z),
          sag = Math.min(1.1, d * 0.075);
        if (d < 3.2 || d > 17 || a === b || L.some((l) => (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a)) || !clear(a, b, sag)) return false;
        L.push([a, b, d, sag]);
        return true;
      };
    const n = A.length;
    for (let i = 0; i < n && L.length < 7; i++) link(A[i], A[(i + 1) % n]) || link(A[i], A[(i + 2) % n]);
    for (let i = 0; i < n && L.length < 10; i += 2) link(A[i], A[(i + (n >> 1)) % n]);
    L.forEach(([a, b, d, sag], li) => {
      const at = (t) => [lerp(a.x, b.x, t), lerp(a.y, b.y, t) - Math.sin(t * Math.PI) * sag, lerp(a.z, b.z, t)],
        m = Math.ceil(d / 0.6),
        ph = r() * 20,
        nx = (b.z - a.z) / d,
        nz = -(b.x - a.x) / d,
        T_ = (x, z) => clamp(((x - a.x) * (b.x - a.x) + (z - a.z) * (b.z - a.z)) / (d * d)),
        W4 = (t) => Math.sin(Math.PI * t) * Math.min(1.6, d * 0.12);
      for (let i = 0; i < m; i++) g.tube(at(i / m), at((i + 1) / m), 0.014, hex(0xd8c9a0), 3);
      tag((x, y, z) => [W4(T_(x, z)), 0, ph]);
      const cs = SETS[(li + r.i(2)) % SETS.length],
        kind = r.i(4),
        st = [0.4, 0.46, 0.38, 0.52][kind],
        lan = li % 2 === 0 ? 4 + r.i(2) : 99,
        cnt = Math.floor((d - 0.5) / st);
      for (let i = 0; i < cnt; i++) {
        const u = (0.25 + (i + 0.5) * st + r.r(-0.03, 0.03)) / d,
          p = at(u),
          q = at(u + 0.17 / d),
          o = at(u - 0.17 / d),
          col = vary(r, cs[i % cs.length], 0.06);
        if (i % lan === 2) {
          // Papierlaterne an kurzer Schnur
          const s = r.r(0.13, 0.19),
            k = r.i(3),
            e = [hex(0xffc868), hex(0xff9a4a), hex(0xffe0a0)][k];
          g.tube(p, [p[0], p[1] - 0.16, p[2]], 0.007, hex(0x4a3a24), 3);
          const y = p[1] - 0.16 - s * 1.7;
          g.loft(
            k === 1
              ? [[y, s * 0.5, s * 0.5, p[2], p[0]], [y + s * 0.4, s, s, p[2], p[0]], [y + s * 1.3, s, s, p[2], p[0]], [y + s * 1.7, s * 0.5, s * 0.5, p[2], p[0]]]
              : [[y, s * 0.72, s * 0.72, p[2], p[0]], [y + s * 1.7, s * (k ? 0.72 : 0.9), s * (k ? 0.72 : 0.9), p[2], p[0]]],
            k === 2 ? 5 : 8,
            e,
            K.glow,
          );
          for (const v of [-0.02, s * 1.68]) g.loft([[y + v, s * 0.6, s * 0.6, p[2], p[0]], [y + v + 0.035, s * 0.6, s * 0.6, p[2], p[0]]], 6, hex(0x7a4a2c));
          this.lit.push([p[0], p[2], 4.4, gy(p[0], p[2])]);
          tag((x, yy) => [W4(u), 0, ph]);
          continue;
        }
        const h = [0.42, 0.36, 0.44, 0.3][kind] * r.r(0.92, 1.08),
          D = (t, e) => {
            // e: 0..1 quer, t: 0..1 nach unten
            const x = lerp(o[0], q[0], e),
              y = lerp(o[1], q[1], e),
              z = lerp(o[2], q[2], e);
            return [x, y - t * h, z];
          },
          mid = (t, e) => D(t, 0.5 + (e - 0.5) * (kind === 0 ? 1 - t : kind === 3 ? 1 - t * t * 0.9 : 1));
        for (let j = 0; j < 3; j++) {
          const t0 = j / 3,
            t1 = (j + 1) / 3;
          if (kind === 2 && j === 2) {
            // Schwalbenschwanz
            g.quad(mid(t0, 0), mid(t0, 0.5), mid(t0 + 0.06, 0.5), mid(1, 0), col, K.cloth);
            g.quad(mid(t0, 0.5), mid(t0, 1), mid(1, 1), mid(t0 + 0.06, 0.5), col, K.cloth);
          } else g.quad(mid(t0, 0), mid(t0, 1), mid(t1, 1), mid(t1, 0), j === 1 && kind === 1 ? cs[(i + 1) % cs.length] : col, K.cloth);
        }
        tag((x, y) => [W4(u), clamp((p[1] - y) / h), ph + i * 1.37]);
      }
      // Schleife am Haken
      for (const e of [a, b]) g.sphere([e.x, e.y, e.z], 0.06, 0.06, 0.06, cs[0], 0, 6, 4);
      tag(still);
    });
    this.lit = this.lit.filter((_, i) => i % Math.ceil(this.lit.length / 16) === 0);
  }
  material() {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide, shadowSide: T.DoubleSide }),
      sway = `vec3 transformed=position;{float f=uTime*(.9+.5*uWind);vec3 w=vec3(sin(f*.83+aS.z)+.4*sin(f*1.9+aS.z*2.),.45*sin(f*1.13+aS.z*1.7),cos(f*.71+aS.z*1.3));transformed+=w*aS.x*.09*(.5+.6*uWind);
 float q=aS.y;float a=f*3.1+aS.z-q*2.6;transformed+=vec3(sin(a)+.35*sin(a*2.3+1.),.55*q*sin(a*.7+2.)+q*.25,cos(a*.87+aS.z))*q*.085*(.35+.85*uWind);}`;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\n' + GL + 'attribute vec3 aS;attribute float aK;varying vec3 vW;varying float vK,vF;')
        .replace('#include <begin_vertex>', sway + 'vK=aK;vW=transformed;vF=sin(uTime*(2.8+uWind)+aS.z-aS.y*2.6)*aS.y;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\n' + GL + 'varying vec3 vW;varying float vK,vF;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=(1.+.22*vF)*(1.-uWet*.25);')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);if(vK>1.5&&vK<2.5)normal=normalize(normal*sign(normal.z)+vec3(0.,.5,0.));')
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
 if(vK>.5&&vK<1.5)totalEmissiveRadiance+=diffuseColor.rgb*(.18+uNight*vec3(2.3,1.5,.85)*(.9+.1*sin(uTime*5.+vW.x*9.)));
 else totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.10)*step(1.5,vK)+vec3(.55,.33,.16)*uNight*.5+lampL(vW.xz)*.35);`,
        );
    };
    m.customProgramCacheKey = () => 'fest';
    this.sway = sway;
    return m;
  }
  toMesh(g, S) {
    g.fill();
    const b = g.geometry();
    b.deleteAttribute('aP');
    b.setAttribute('aS', new T.Float32BufferAttribute(S, 3));
    const A = g.A;
    b.setAttribute('aK', new T.Float32BufferAttribute(Float32Array.from({ length: A.length / 4 }, (_, i) => Math.floor(A[i * 4 + 3])), 1));
    const m = new T.Mesh(b, this.mat);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  }
  clear(next) {
    const stay = next && this.c && hyp(next.x - this.c.x, next.z - this.c.z) < 0.5 && Math.abs(next.R - this.c.R) < 0.1;
    if (this.mesh) {
      this.s.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh = null;
    }
    this.wheels.clear(null);
    const P = this.people;
    P.fest = null;
    for (const p of P.L)
      if (p.sp && this.spots?.includes(p.sp)) {
        P.free(p);
        P.drop(p);
        p.rq = (p.rq || 0) + 1;
        if (stay) continue;
        const e = this.nav.near(p.x, p.z, 8);
        if (e && !this.nav.free(p.x, p.z)) {
          p.x = e[0];
          p.z = e[1];
        }
        p.st = 'neu';
      }
    this.spots = [];
    this.c = null;
  }
  // ---------- Tanz ----------
  turn(t, dt) {
    const c = this.c;
    if (!c?.R) return;
    // Figuren wechseln: rechts herum, links herum, zur Mitte und zurück, mit ungleichen Längen
    if ((this.ft = (this.ft ?? 0) - dt) < 0) {
      this.fig = ((this.fig ?? 0) + 1 + ((Math.random() * 2) | 0)) % 4;
      this.ft = [8, 4, 8, 6][this.fig] * (Math.random() < 0.3 ? 1.5 : 1);
      this.wo = this.fig === 0 ? 0.68 : this.fig === 2 ? -0.62 : 0;
      this.t1 = t;
    }
    this.om = lerp(this.om, this.wo ?? 0, Math.min(1, dt * 2.2));
    this.th += (this.om / c.R) * dt;
    const w = this.fig === 1 || this.fig === 3 ? Math.sin(clamp((t - this.t1) / (this.fig === 1 ? 4 : 3)) * Math.PI) ** 2 : 0;
    this.in = lerp(this.in ?? 0, w, Math.min(1, dt * 4));
    for (const s of this.ring) {
      const a = this.th + (s.i / this.n) * TAU,
        R = c.R - this.in * (c.it ? 0.22 : Math.min(0.9, c.R * 0.3));
      s.x = c.x + Math.sin(a) * R;
      s.z = c.z + Math.cos(a) * R;
      s.an = a;
    }
  }
  reigen(p, s, t, dt) {
    const dx = s.x - p.x,
      dz = s.z - p.z,
      d = hyp(dx, dz),
      m = Math.min(d, 1.9 * dt),
      v = m / dt;
    if (d > 1e-4) {
      p.x += (dx / d) * m;
      p.z += (dz / d) * m;
    }
    p.moving = lerp(p.moving1 || 0, v > 0.12 ? v : 0, 0.3);
    p.moving1 = p.moving;
    if (v > 0.12) p.md = Math.atan2(dx, dz);
    // halb zur Mitte, halb in Laufrichtung
    const o = clamp(this.om * 1.5, -1, 1) * 0.75;
    p.a += wrap(s.an + Math.PI - o - p.a) * Math.min(1, dt * 6);
  }
  reigenPose(p, q, s, t) {
    const b = (t / BEAT) * Math.PI + (p.va - 0.5) * 0.7,
      hop = Math.abs(Math.sin(b)),
      up = this.in > 0.3 ? this.in : 0,
      L = this.ring[(s.i + this.n - 1) % this.n].u?.st === 'tu',
      R = this.ring[(s.i + 1) % this.n].u?.st === 'tu',
      h = 0.13 + up * 0.36 + Math.sin(b) * 0.03;
    // Ringnachbarn: links steht der mit dem größeren Winkel
    q[Q.lx] = -0.44;
    q[Q.rx] = 0.44;
    q[Q.ly] = h;
    q[Q.ry] = h;
    q[Q.lz] = q[Q.rz] = 0.12;
    if (!R) {
      q[Q.lx] = -0.23;
      q[Q.ly] = 0.02;
      q[Q.lz] = 0.04;
    }
    if (!L) {
      q[Q.rx] = 0.25;
      q[Q.ry] = p.va > 0.5 ? 0.62 : 0.02;
      q[Q.rz] = 0.05;
    }
    q[Q.hy] += hop * 0.045 * (0.6 + p.va * 0.8);
    if (p.moving < 0.1) {
      q[Q.ay] += Math.max(0, Math.sin(b)) * 0.09;
      q[Q.az] += Math.max(0, Math.sin(b)) * 0.12;
      q[Q.by] += Math.max(0, -Math.sin(b)) * 0.09;
      q[Q.bz] += Math.max(0, -Math.sin(b)) * 0.12;
    } else {
      q[Q.ay] += hop * 0.03;
      q[Q.by] += hop * 0.03;
    }
    q[Q.pr] += Math.sin(b * 0.5 + p.o) * 0.06;
    q[Q.nr] = Math.sin(b * 0.5 + p.o) * 0.12;
    q[Q.np] = -0.05 - up * 0.12;
  }
  paar(p, s, e, t, dt) {
    const P = s.P,
      both = P.S[0].u?.st === 'tu' && P.S[1].u?.st === 'tu',
      f = clamp(p.T / 1.2),
      a = (P.a ??= P.o) + e * Math.PI,
      mx = P.x + Math.sin(t * 0.31 + P.o) * 0.35,
      mz = P.z + Math.cos(t * 0.23 + P.o * 2) * 0.35;
    if (both && !e) P.a += P.d * P.w * (0.8 + 0.35 * Math.sin(t * 0.5 + P.o)) * dt;
    const D = both ? 0.34 : 0.42,
      x = lerp(p.x, mx + Math.sin(a) * D, both ? Math.min(1, dt * 8 + f * 0.2) : dt * 2),
      z = lerp(p.z, mz + Math.cos(a) * D, both ? Math.min(1, dt * 8 + f * 0.2) : dt * 2),
      v = hyp(x - p.x, z - p.z) / dt;
    if (v > 0.1) p.md = Math.atan2(x - p.x, z - p.z);
    p.moving = both ? Math.min(v, 1.4) : 0;
    p.x = x;
    p.z = z;
    // Gesicht zueinander oder eingehakt
    const w = P.k ? a + Math.PI / 2 + (P.d > 0 ? 0 : Math.PI) : a + Math.PI;
    p.a += wrap(w - p.a) * Math.min(1, dt * 9);
  }
  paarPose(p, q, s, e, t) {
    const P = s.P,
      b = (t / BEAT) * Math.PI + P.o;
    if (P.k) {
      // eingehakt, freier Arm schwingt hoch
      const i = P.d > 0 ? Q.lx : Q.rx,
        o = i === Q.lx ? Q.rx : Q.lx,
        g = i === Q.lx ? -1 : 1;
      q[o] = -g * 0.2;
      q[o + 1] = 0.16;
      q[o + 2] = 0.12;
      q[i] = g * 0.34;
      q[i + 1] = 0.5 + Math.sin(b) * 0.05;
      q[i + 2] = 0.05;
    } else {
      q[Q.lx] = -0.2;
      q[Q.rx] = e ? 0.12 : 0.24;
      q[Q.ly] = 0.3;
      q[Q.ry] = e ? 0.12 : 0.36;
      q[Q.lz] = q[Q.rz] = 0.36;
    }
    q[Q.hy] += Math.abs(Math.sin(b)) * 0.05;
    q[Q.ay] += Math.abs(Math.sin(b)) * 0.03;
    q[Q.by] += Math.abs(Math.sin(b)) * 0.03;
    q[Q.ny] = (P.k ? (P.d > 0 ? 1 : -1) : 0) * 0.6;
  }
  schau(p, q, v, t) {
    const b = (t / BEAT) * Math.PI + (p.va - 0.5) * 1.6,
      o = p.o,
      wave = Math.sin(t * 0.31 + o) + Math.sin(t * 0.19 + o * 2);
    q[Q.hx] = Math.sin(b * 0.5 + o) * 0.035;
    q[Q.pr] = q[Q.hx] * 1.2;
    if (v < 0.4) {
      // klatschen, jeder in seinem Takt
      const c = Math.abs(Math.sin(b * (v < 0.12 ? 0.5 : 1)));
      q[Q.lx] = -0.03 - c * 0.13;
      q[Q.rx] = 0.03 + c * 0.13;
      q[Q.ly] = q[Q.ry] = 0.26 + (wave > 1 ? 0.26 : 0);
      q[Q.lz] = q[Q.rz] = 0.28;
    } else if (v < 0.55) {
      if (wave > 0) {
        q[Q.lx] = -0.3;
        q[Q.rx] = 0.3;
        q[Q.ly] = q[Q.ry] = 0.66 + Math.sin(b) * 0.06;
        q[Q.lz] = q[Q.rz] = 0.05;
      }
    } else if (v < 0.8) {
      const d = clamp(wave * 2 - 1.6);
      q[Q.rx] = lerp(0.2, 0.05, d);
      q[Q.ry] = lerp(0.14, 0.48, d) + (wave < -1.1 ? 0.45 : 0);
      q[Q.rz] = lerp(0.3, 0.2, d);
      q[Q.np] = -0.25 * d;
      p.tip = d;
    } else {
      q[Q.lx] = -0.2;
      q[Q.ly] = 0.03;
      q[Q.lz] = 0.05;
      q[Q.rx] = 0.2;
      q[Q.ry] = 0.03;
      q[Q.rz] = 0.05;
    }
    if (p.kid || v < 0.08) {
      const j = Math.max(0, Math.sin(b)) * 0.09;
      q[Q.hy] += j;
      q[Q.ay] += j;
      q[Q.by] += j;
    } else q[Q.hy] -= Math.abs(Math.sin(b * 0.5)) * 0.02;
  }
  // ---------- Himmel ----------
  lanterns() {
    const n = 54,
      g = new T.InstancedBufferGeometry(),
      P = [],
      I = [],
      S = 7;
    for (const [y, R] of [
      [0, 0.17],
      [0.3, 0.27],
      [0.52, 0.24],
      [0.62, 0.05],
    ])
      for (let i = 0; i < S; i++) P.push(Math.sin((i / S) * TAU) * R, y, Math.cos((i / S) * TAU) * R);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < S; i++) {
        const a = j * S + i,
          b = j * S + ((i + 1) % S);
        I.push(a, b, b + S, a, b + S, a + S);
      }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.setAttribute('iR', new T.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, () => Math.random()), 4));
    g.instanceCount = n;
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { ...U, uO: { value: new T.Vector4() }, uA: { value: 0 } },
        vertexShader:
          GL +
          `attribute vec4 iR;uniform vec4 uO;uniform float uA;varying float y,k;varying vec3 c;void main(){float T=30.+iR.w*26.;float s=uTime/T+iR.x*7.;float t=fract(s),id=floor(s);vec2 r=h22(iR.yz*91.+id*3.7);
 y=position.y/.62;k=.85+.15*sin(uTime*(4.+iR.z*4.)+iR.w*50.);c=mix(vec3(1.,.55,.18),mix(vec3(1.,.72,.36),vec3(1.,.42,.26),step(.75,iR.z)),step(.4,iR.z));
 float a=r.x*6.283,R=sqrt(r.y)*uO.w;float h=1.4+t*24.+t*t*16.;vec3 p=vec3(uO.x+cos(a)*R,uO.y+h,uO.z+sin(a)*R);
 p.xz+=vec2(.8,.5)*t*t*(16.+uWind*9.)*(.7+.6*iR.y)+vec2(sin(uTime*.31+iR.x*40.)+sin(uTime*.13+iR.w*30.),cos(uTime*.27+iR.y*40.))*(.3+t*1.6);
 float z=smoothstep(0.,.05,t)*(1.-smoothstep(.86,1.,t))*uA*(.75+.5*iR.w)*step(iR.x,.05+uA);float b=sin(uTime*.7+iR.w*20.)*.12;vec3 q=position*z;q.x+=q.y*b;gl_Position=projectionMatrix*viewMatrix*vec4(p+q,1.);}`,
        fragmentShader: `varying float y,k;varying vec3 c;void main(){gl_FragColor=vec4(c*k*mix(2.5,.75,smoothstep(0.,.9,y)),1.);}`,
      }),
    );
    m.frustumCulled = false;
    m.visible = false;
    return m;
  }
  fireworks() {
    const S = 5,
      n = 120,
      g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const a = new Float32Array(S * n * 4);
    for (let i = 0; i < S * n; i++) {
      a[i * 4] = (i / n) | 0;
      a[i * 4 + 1] = (i % n) / n;
      a[i * 4 + 2] = Math.random();
      a[i * 4 + 3] = Math.random();
    }
    g.setAttribute('iR', new T.InstancedBufferAttribute(a, 4));
    g.instanceCount = S * n;
    const v = () => Array.from({ length: S }, () => new T.Vector4(0, 0, 0, -99));
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { ...U, uP: { value: v() }, uC: { value: v() }, uD: { value: v() } },
        // uP: Ort und Startzeit, uC: Farbe und Art, uD: zweite Farbe und Größe
        vertexShader:
          GL +
          `attribute vec4 iR;uniform vec4 uP[${S}],uC[${S}],uD[${S}];varying vec2 q;varying vec4 c;void main(){q=position.xy;int i=int(iR.x+.5);vec4 P=uP[i],C=uC[i],D=uD[i];float t=uTime-P.w;float rise=1.15;vec3 p=P.xyz;float s=0.;c=vec4(0.);
 if(t>0.&&t<rise){float e=iR.y*4.;if(e<1.){float u=clamp(t/rise-e*.16,0.,1.);p.y-=11.*(1.-u)*(1.-u);p.x+=sin(u*9.+D.w*9.)*.18;s=.09*(1.-e);c=vec4(1.,.72,.35,1.-e)*step(e*.16,t/rise);}}
 float a=t-rise;float L=C.w>1.5&&C.w<2.5?2.9:1.9;if(a>0.&&a<L){float f=iR.y,z=f*2.-1.,w=f*${n}.*2.39996;vec3 d=vec3(cos(w)*sqrt(1.-z*z),z,sin(w)*sqrt(1.-z*z))*(.86+.14*iR.z);
 if(C.w>.5&&C.w<1.5){float h=f*6.2832;d=vec3(cos(h),sin(h)*.32,sin(h));d=mix(d,normalize(vec3(cos(w)*.4,z*.5,sin(w)*.4))*.42,step(.72,iR.z));}
 if(C.w>2.5&&C.w<3.5){float h=f*6.2832;vec2 e=vec2(pow(sin(h),3.),(13.*cos(h)-5.*cos(2.*h)-2.*cos(3.*h)-cos(4.*h))/16.);vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);d=X*e.x+vec3(0.,e.y,0.);}
 if(C.w>3.5)d*=mix(1.,.5,step(.5,iR.z));
 float g=C.w>1.5&&C.w<2.5?1.25:.55;float k=1.-exp(-a*2.6);p+=d*D.w*k;p.y-=g*a*a;float fade=1.-smoothstep(L*.45,L,a);float tw=a>L*.4?.45+.55*sin(uTime*22.+iR.w*80.):1.;
 c=vec4(mix(C.rgb,D.rgb,C.w>3.5?step(.5,iR.z):smoothstep(.2,.9,a/L)),fade*tw);s=(.075+.05*iR.w)*(1.+.8*exp(-a*7.));}
 vec4 v=viewMatrix*vec4(p,1.);v.xy+=q*s*1.5*max(1.,-v.z*.014);gl_Position=projectionMatrix*v;}`,
        fragmentShader: `varying vec2 q;varying vec4 c;void main(){float d=length(q);float k=pow(max(0.,1.-d),2.);gl_FragColor=vec4(c.rgb*k*c.a*3.4,1.);}`,
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = 7;
    m.visible = false;
    return m;
  }
  shoot(t) {
    const u = this.fw.material.uniforms,
      i = (this.sl = ((this.sl ?? 0) + 1) % 5),
      c = this.c,
      a = Math.random() * TAU,
      R = rr(5, 17),
      C = [
        [1, 0.25, 0.12],
        [1, 0.72, 0.2],
        [0.3, 0.6, 1],
        [0.35, 1, 0.4],
        [0.85, 0.35, 1],
        [1, 0.9, 0.7],
        [1, 0.4, 0.6],
      ],
      k = [0, 1, 2, 0, 4, 3, 2, 1, 4][(Math.random() * 9) | 0],
      q = k === 2 ? C[1] : k === 3 ? C[6] : C[(Math.random() * 7) | 0],
      w = C[(Math.random() * 7) | 0];
    u.uP.value[i].set(c.x + Math.sin(a) * R, c.y + rr(14, 19), c.z + Math.cos(a) * R, t);
    u.uC.value[i].set(...q, k);
    u.uD.value[i].set(...(k === 2 ? [1, 0.45, 0.12] : w), rr(4.2, 7.5));
    this.pops.push(t + 1.15);
  }
  tick(t, dt, env) {
    if (env.fest && (this.dirty || !this.on)) {
      this.dirty = false;
      const neu = !this.on;
      this.on = 1;
      this.make();
      // beim Einschalten ist das Fest gleich in vollem Gang
      if (neu && this.c) this.people.jt = t + 0.1;
    } else if (!env.fest && this.on) {
      this.on = 0;
      this.clear();
    }
    const n = this.c && env.fest ? env.night * (1 - env.rain) : 0,
      u = this.sky.material.uniforms.uA;
    u.value += clamp(n - u.value, -dt * 0.5, dt * 0.25);
    this.sky.visible = u.value > 0.01;
    this.fw.visible = this.sky.visible;
    if (!this.c) return;
    this.turn(t, dt);
    if (n > 0.6 && (this.next -= dt) < 0) {
      this.shoot(t);
      // mal einzeln, mal zwei drei kurz hintereinander, dann Pause
      this.next = Math.random() < 0.35 ? rr(0.25, 0.7) : rr(2.5, 9);
    }
    while (this.pops.length && t > this.pops[0]) {
      this.pops.shift();
      this.pop = (this.pop || 0) + 1;
    }
  }
  glow(G) {
    for (const l of this.lit || []) G.push(l);
  }
}
