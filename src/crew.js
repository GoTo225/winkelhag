// Bauleute: eine kleine Truppe, die von Baustelle zu Baustelle zieht. Dazu Staub, Späne und Geräusche im Takt der Arbeit.
import { Cast, Rig } from './rig.js';
import { figure, pose, stand, gait, Q, QN, BONES } from './figure.js';
import { Frame } from './geo.js';
import { hex, vary, lerp, clamp, TAU, hyp } from './util.js';
import { PAL } from './parts.js';
import { WL } from './shade.js';
import { welle } from './site.js';
const KIND = ['hemd', 'bauer', 'schmied', 'hemd', 'bauer', 'hemd', 'alt', 'bauer', 'schmied', 'hemd', 'bauer', 'hemd'],
  RN = Math.random,
  rr = (a, b) => a + RN() * (b - a),
  EARTH = [0.42, 0.31, 0.2],
  DUST = [0.86, 0.78, 0.64],
  SPAN = [0.85, 0.62, 0.36],
  Z = new Frame(),
  wrap = (a) => a - TAU * Math.round(a / TAU);
export class Crew {
  constructor(W) {
    this.W = W;
    this.noise = [];
    this.calm = matchMedia('(prefers-reduced-motion: reduce)');
  }
  make() {
    const C = (this.C = new Cast(this.W.s)),
      holz = hex(0xc79c62),
      stahl = hex(0x7d8388),
      tool = (f) => {
        const g = new Rig(7);
        f(g);
        return C.add(g, 1);
      };
    this.L = KIND.map((k, i) => {
      const f = figure(i * 41 + 503, k),
        w = { b: C.add(f.g, BONES), s: f.s, robe: f.robe, x: 0, y: 0, z: 0, a: 0, q: stand(new Float32Array(QN)), tq: new Float32Array(QN), ph: RN(), o: RN() * 9, site: null };
      w.ham = tool((g) => (g.tube([0, 0.08, 0], [0, -0.3, 0], 0.016, holz, 5), g.box(Z, 0, -0.34, 0, 0.06, 0.07, 0.17, i % 3 ? holz : stahl)));
      w.brett = tool((g) => {
        for (const [y, z] of i % 2 ? [[0, 0], [0.06, 0.1]] : [[0, 0]]) g.box(Z, 0, y, z, 0.2, 0.055, 2.3, vary(g.r, holz, 0.2));
      });
      w.saw = tool((g) => {
        g.box(Z, 0, -0.035, 0.42, 0.012, 0.1, 0.72, stahl);
        g.tube([0, -0.05, 0.03], [0, 0.07, 0.03], 0.02, holz, 5);
      });
      return w;
    });
    C.build();
    C.mesh.visible = false;
    for (const w of this.L) this.hide(w);
  }
  hide(w) {
    this.C.hide(w.b, BONES + 3);
  }
  sound(k, x, z, v = 1) {
    if (this.noise.length < 24) this.noise.push([k, x, z, v]);
  }
  tick(t, dt) {
    const act = [];
    for (const s of [...this.W.sites.values(), ...this.W.fuge.sites]) if (s.S?.sides && !s.calm && s.t > 0.1 && s.t < s.T + 0.9) act.push(s);
    // gleich beim Start einmal unsichtbar klein zeichnen, sonst ruckelt die erste Baustelle
    if (!this.C) {
      this.make();
      this.C.flush();
      this.C.mesh.visible = true;
      this.warm = t + 1.5;
    }
    if (!act.length && !this.busy && t < this.warm) return;
    if (!act.length && !this.busy) return void (this.C.mesh.visible = false);
    const { L, C } = this,
      per = clamp(Math.floor(L.length / Math.max(1, act.length)), 1, 4);
    let on = false;
    for (const w of L)
      if (w.site && !act.includes(w.site)) {
        // Feierabend
        w.sc -= dt * 4;
        if (w.sc <= 0) {
          w.site = null;
          this.hide(w);
        }
      }
    for (const s of act) {
      const n = L.filter((w) => w.site === s).length;
      const top = s.fuge ? 2 : s.S.pts ? Math.min(per * 2, s.S.n * (s.S.hoch ? 4 : 2)) : per; // lange Mauern brauchen mehr Hände
      if (n < top + (s.S.kran ? 1 : 0) && s.t < s.T * 0.6) {
        const w = L.find((w) => !w.site);
        if (w) this.hire(w, s, L.filter((e) => e.site === s).map((e) => e.job));
      }
    }
    for (const w of L)
      if (w.site) {
        on = true;
        this.work(w, t, dt);
      }
    this.busy = on;
    C.mesh.visible = on;
    if (on) C.flush();
  }
  hire(w, s, had) {
    const S = s.S;
    if (S.pts) {
      const i = had.filter((j) => j === 'linie' || j === 'traegt').length,
        job = S.kran && !had.includes('kran') ? 'kran' : S.bock && i > 2 && !had.includes('saegt') ? 'saegt' : S.lagers.length && i % 4 === 1 ? 'traegt' : 'linie';
      Object.assign(w, { site: s, job, sc: 0, nx: 0, v: 0, hit: 0, n: 0, lv: -1, m: null, i, k: i % S.n, e: (i / S.n) & 1 ? -1 : 1, off: 0 });
      [w.x, w.y, w.z, w.a] = this.spot(w);
      return;
    }
    const job = (S.kran ? ['kran', 'oben', 'traegt', 'unten', 'oben'] : S.bock ? ['oben', 'traegt', 'saegt', 'oben2'] : ['oben', 'traegt', 'oben2', 'oben3']).find((j) => !had.includes(j)) || 'oben4';
    Object.assign(w, { site: s, job, sc: 0, nx: 0, v: 0, hit: 0, n: 0, lv: -1 });
    w.m = S.sides.length ? S.sides[({ oben: 0, oben2: 1, oben3: 2 }[job] ?? 3) % S.sides.length] : null;
    w.u = w.m ? w.m.L * ({ oben: 0.3, oben2: 0.7, oben3: 0.5 }[job] ?? 0.85) : 0;
    w.tu = w.u;
    const p = this.spot(w);
    [w.x, w.y, w.z] = p;
    w.a = p[3];
  }
  // Arbeitsplatz: Ort und Blickrichtung
  spot(w) {
    const s = w.site,
      S = s.S,
      f = S.f,
      h = (x, z) => this.W.T.h(x, z) + s.dy;
    // neu gewürfelt, und der Kran ist weg: dann packt der Mann woanders mit an
    if (w.job === 'kran' && !S.kran) Object.assign(w, { job: S.pts ? 'linie' : 'traegt', i: w.i ?? 0, k: w.k ?? 0, e: w.e ?? 1, off: w.off ?? 0 });
    let L, a;
    if (w.job === 'kran') {
      const k = S.kran;
      return [k.p[0], k.h + 1.4 - k.R + 0.14, k.p[2], f.r];
    }
    if (w.job === 'saegt' && S.bock) return [S.bock.p[0], h(S.bock.p[0], S.bock.p[2]), S.bock.p[2], S.bock.a];
    if (S.pts) {
      // entlang der Welle: auf dem Gerüst, sonst daneben; auf Stegen über das fertige Stück
      const z = S.z,
        c = clamp(welle(S, w.k, s.t) + (S.hoch ? -1 : -0.7) - ((w.i / S.n) | 0) * 1.6 + w.off, w.k * z + 0.3, (w.k + 1) * z - 0.2),
        P = S.pts,
        q = P[clamp(Math.round((c / Math.max(S.L, 0.1)) * (P.length - 1)), 0, P.length - 1)],
        nb = (o) => [q.x - q.tz * w.e * o, q.z + q.tx * w.e * o];
      if (w.job === 'traegt' && S.lagers.length) {
        const b = S.lagers.find((l) => l.k === w.k) || S.lagers[w.i % S.lagers.length],
          m = nb(S.hw + 0.7),
          p = w.n % 2 ? m : [b.p[0] * 0.85 + m[0] * 0.15, b.p[2] * 0.85 + m[1] * 0.15],
          y = h(...p);
        if (y > WL) return [p[0], y, p[1], Math.atan2(q.x - p[0], q.z - p[1])];
      }
      const g = S.hoch && S.gerüst.find((g) => g.e === w.e && Math.abs(g.s - c) < 1.2 && s.t > g.a && s.t < g.b),
        o = g ? S.hw + 0.62 : S.hw + (S.hoch ? 0.75 : 0.45),
        p = nb(o),
        a = Math.atan2(q.x - p[0], q.z - p[1]);
      w.up = !!g;
      if (g) return [p[0], g.y + S.ds[((w.i / S.n) | 0) % S.ds.length] + 0.02, p[1], a];
      const y = h(...p);
      if (y > WL - 0.15) return [p[0], y, p[1], a];
      if (S.deck !== null) return [q.x, S.deck, q.z, Math.atan2(q.tx, q.tz)];
      return [w.x || q.x, S.gy(w.x || q.x, w.z || q.z), w.z || q.z, a];
    }
    if (w.job === 'traegt' || !w.m) {
      // zwischen Lager und Wand
      const b = S.lager || f.p(0, 0, S.hd + 2.2),
        m = S.sides.find((m) => ((p) => h(p[0], p[2]) > WL)(f.p(...m.at(m.L * 0.5, 0, m.oo + 0.45)))) || S.sides[0], // nicht ins Wasser
        q = m ? f.p(...m.at(m.L * 0.5 + ((w.n % 3) - 1) * m.L * 0.25, 0, m.oo + 0.45)) : f.p(S.hw * 0.5, 0, S.hd + 0.8),
        p = w.n % 2 ? q : [b[0] * 0.8 + q[0] * 0.2, 0, b[2] * 0.8 + q[2] * 0.2];
      return [p[0], h(p[0], p[2]), p[2], Math.atan2(f.x - p[0], f.z - p[2])];
    }
    let j = -1;
    S.decks.forEach((d, i) => {
      if (s.t > d.a && s.t < d.b) j = i;
    });
    L = w.m.at(w.u, 0, j < 0 ? 0.62 : 0.52);
    // vor der Wand ist Wasser und das Gerüst steht noch nicht: drinnen auf dem Boden
    const nass = j < 0 && ((p) => h(p[0], p[2]) < WL - 0.1)(f.p(...L));
    if (nass) L = w.m.at(w.u, 0, -0.9);
    const p = f.p(...L),
      q = f.p(...w.m.at(w.u, 0, -2));
    a = Math.atan2(q[0] - p[0], q[2] - p[2]);
    w.up = j >= 0;
    return [p[0], nass ? S.y0 + 0.05 : j < 0 ? h(p[0], p[2]) : S.y0 + S.decks[j].y, p[2], a];
  }
  work(w, t, dt) {
    const { C, W } = this,
      s = w.site,
      S = s.S,
      q = stand(w.tq),
      z = w.s,
      p = s.t / s.T,
      done = p > 0.955;
    if ((s.fuge || this.W.sites.get(s.id) === s) && s.t < s.T + 0.9) w.sc = Math.min(1, w.sc + dt * 3.5);
    // Wandplatz wechseln
    if (w.m && !done && t > w.nx && w.job !== 'traegt') {
      w.nx = t + rr(1.4, 2.8);
      const i = (RN() * w.m.us.length) | 0,
        u = clamp(w.m.us[i] + rr(-0.6, 0.6), 0.2, w.m.L - 0.2);
      // nicht dorthin, wo schon einer steht
      if (w.m.fr[i] && !this.L.some((o) => o !== w && o.site === s && o.m === w.m && Math.abs(o.tu - u) < 0.9)) w.tu = u;
    }
    if (S.pts && w.job === 'linie' && t > w.nx) {
      w.nx = t + rr(0.7, 1.6);
      w.off = rr(-1.2, 1);
    }
    if (w.m) {
      const d = w.tu - w.u,
        v = Math.sign(d) * Math.min(Math.abs(d), dt * 1.5);
      w.u += v;
    }
    const g = this.spot(w);
    let dx = g[0] - w.x,
      dz = g[2] - w.z,
      l = hyp(dx, dz),
      sp = 0,
      a = g[3];
    if (w.job === 'traegt' && !done) {
      if (l < 0.2 && t > w.nx) {
        if (!w.wait) {
          w.wait = 1;
          w.nx = t + 0.35;
          if (w.n % 2) this.sound(5, w.x, w.z, 0.5);
        } else {
          w.wait = 0;
          w.n++;
        }
      }
      sp = Math.min(l / Math.max(dt, 1e-3), 2);
      if (l > 0.05) a = Math.atan2(dx, dz);
    } else sp = Math.min(l / Math.max(dt, 1e-3), S.pts ? 4.2 : 3);
    if (l > 1e-3) {
      const k = Math.min(1, (sp * dt) / l);
      w.x += dx * k;
      w.z += dz * k;
    }
    if (l < 0.01) sp = 0;
    w.v = lerp(w.v, sp, Math.min(1, dt * 12));
    // Stockwerk wechseln: flink die Leiter hinauf
    w.y += (g[1] - w.y) * Math.min(1, dt * 7);
    const walk = w.v > 0.25,
      side = walk && w.job !== 'traegt';
    if (side && l > 0.02) a = Math.atan2(dx, dz);
    w.a += wrap(a - w.a) * Math.min(1, dt * 11);
    q[Q.tp] = 0.05;
    q[Q.np] = 0.15;
    C.hide(w.ham, 3);
    const hand = () => C.sub(w.ham, w.b + 6, 0, -0.25, 0.01, 0, -1.35, 0);
    let tool = 0;
    if (done) {
      // geschafft: Arme hoch
      const h = Math.abs(Math.sin((t + w.o) * 7));
      q[Q.lx] = -0.24;
      q[Q.rx] = 0.24;
      q[Q.ly] = q[Q.ry] = 0.72 + h * 0.06;
      q[Q.lz] = q[Q.rz] = 0.04;
      q[Q.hy] += h * 0.05;
      q[Q.np] = -0.2;
      w.a += Math.sin(t * 3 + w.o) * 0.01;
    } else if (w.job === 'kran') {
      w.ph = (w.ph + dt * 1.15) % 1;
      gait(q, w.ph, 0, 1, 0.24, 0.12);
      q[Q.lz] = 0.12 - Math.cos(w.ph * TAU) * 0.2;
      q[Q.rz] = 0.12 + Math.cos(w.ph * TAU) * 0.2;
      q[Q.tp] = 0.18;
    } else if (walk || w.job === 'traegt') {
      if (walk) {
        const am = clamp(0.1 + w.v * 0.1, 0.1, 0.3);
        w.ph = (w.ph + (w.v * dt) / (4 * am * z)) % 1;
        gait(q, w.ph, 0, 1, am, 0.09);
        const k = Math.cos(w.ph * TAU) * am;
        q[Q.lz] = 0.05 - k;
        q[Q.rz] = 0.05 + k;
      }
      if (w.job === 'traegt' && w.n % 2 !== +!!w.wait) {
        // Brett auf der Schulter
        q[Q.rx] = 0.24;
        q[Q.ry] = 0.42;
        q[Q.rz] = 0.2;
        q[Q.nr] = -0.1;
        tool = 2;
      } else if (w.wait) {
        q[Q.tp] = 0.75;
        q[Q.ly] = q[Q.ry] = -0.1;
        q[Q.lz] = q[Q.rz] = 0.35;
        q[Q.hy] = 0.62;
      } else if (w.job !== 'traegt') tool = 1;
    } else if (w.job === 'saegt') {
      const c = t * 5.2 + w.o,
        k = Math.sin(c);
      q[Q.tp] = 0.42;
      q[Q.np] = 0.3;
      q[Q.rx] = 0.1;
      q[Q.ry] = 0.02 - k * 0.03;
      q[Q.rz] = 0.3 + k * 0.14;
      q[Q.lx] = -0.16;
      q[Q.ly] = 0;
      q[Q.lz] = 0.42;
      q[Q.az] = 0.16;
      q[Q.bz] = -0.16;
      tool = 3;
      if (Math.floor(c / TAU) !== w.hit) {
        w.hit = Math.floor(c / TAU);
        if (w.hit % 2) this.sound(3, w.x, w.z);
        this.puff(w, 0.75, 3);
      }
    } else {
      // Hammer: ausholen, schlagen, kurz nachfedern
      const c = t * 1.75 + w.o,
        u = c % 1,
        low = !w.up && (S.pts ? !S.hoch : p < 0.13),
        k = u < 0.55 ? Math.sin((u / 0.55) * 1.57) : u < 0.68 ? 1 - (u - 0.55) / 0.13 : 0;
      q[Q.rx] = 0.17;
      q[Q.ry] = lerp(low ? 0 : 0.2, 0.55, k);
      q[Q.rz] = lerp(0.42, 0.1, k);
      q[Q.lx] = -0.15;
      q[Q.ly] = low ? -0.05 : 0.2;
      q[Q.lz] = 0.4;
      q[Q.ty] = -k * 0.25;
      q[Q.tp] = (low ? 0.7 : 0.12) - k * 0.1;
      q[Q.az] = 0.12;
      q[Q.bz] = -0.1;
      tool = 1;
      if (Math.floor(c - 0.68) !== w.hit) {
        w.hit = Math.floor(c - 0.68);
        this.sound(S.pts ? (S.stein ? 2 : 1) : p < 0.12 ? 0 : p > 0.64 && p < 0.88 ? 4 : S.stein && RN() < 0.7 ? 2 : 1, w.x, w.z);
        this.puff(w, low ? 0.4 : 1.35, 1);
      }
    }
    const k = 1 - Math.exp(-dt * 20);
    for (let i = 0; i < QN; i++) w.q[i] += (q[i] - w.q[i]) * k;
    pose(C, { b: w.b, x: w.x, y: w.y, z: w.z, a: w.a, s: z * Math.max(0.01, w.sc) }, w.q, false);
    if (tool === 1) hand();
    else if (tool === 2) C.sub(w.brett, w.b + 1, 0.2, 0.44, 0.1, 0, -0.05, 0);
    else if (tool === 3) C.sub(w.saw, w.b + 6, 0, -0.25, 0.01, 0, -1.2, 0);
    void W;
  }
  // Späne vor den Händen
  puff(w, y, n) {
    if (!this.fx) return;
    const s = Math.sin(w.a),
      c = Math.cos(w.a),
      st = w.site.S.stein;
    for (let i = 0; i < n; i++) this.fx.put(st && n < 2 ? 1 : 2, w.x + s * 0.5, w.y + y, w.z + c * 0.5, -s * rr(0.1, 0.8) + rr(-0.5, 0.5), rr(0.5, 1.3), -c * rr(0.1, 0.8) + rr(-0.5, 0.5), rr(0.7, 1.2), rr(0.045, 0.08), st && n < 2 ? PAL.stone[1] : SPAN);
  }
  // Staub und Splitter, je Bild von fx.js gerufen
  dust(fx, dt) {
    this.fx = fx;
    let n = 0;
    for (const s of this.W.sites.values()) if (s.S && !s.S.ex && !s.done && s.t > 0) n++;
    if (!n) return;
    for (const s of this.W.sites.values()) {
      const S = s.S;
      if (!S || S.ex || s.done || s.t < 0) continue; // Schiffe haben ihre eigene Werft
      const p = s.t / s.T,
        it = S.it;
      s.acc = (s.acc || 0) + (dt * (S.pts ? 16 : p < 0.13 ? 16 : 9) * (s.calm ? 0.3 : 1)) / Math.sqrt(n);
      for (; s.acc > 1; s.acc--) {
        if (S.pts) {
          const u = welle(S, (RN() * S.n) | 0, s.t),
            e = S.pts[clamp(Math.round((u / Math.max(S.L, 0.1)) * (S.pts.length - 1)), 0, S.pts.length - 1)],
            k = (RN() - 0.5) * (it.w || 0.7),
            x = e.x - e.tz * k,
            z = e.z + e.tx * k;
          if (fx.ter.h(x, z) < WL) continue;
          fx.dust(x, z, rr(-1, 1), rr(-1, 1), 0.28);
          fx.bit(it, x, fx.ground(x, z) + RN() * fx.tall(it) * 0.6, z, rr(-0.5, 0.5), rr(-0.5, 0.5));
          if (RN() < 0.35) this.sound(2, x, z);
          continue;
        }
        // Stelle am Umriss
        let nx, nz, lx, lz;
        if (S.round || RN() < 0.02) {
          const a = RN() * TAU;
          nx = Math.sin(a);
          nz = Math.cos(a);
          lx = nx * S.hw;
          lz = nz * S.hd;
        } else {
          const k = RN() < S.hw / (S.hw + S.hd),
            e = RN() < 0.5 ? -1 : 1;
          nx = k ? 0 : e;
          nz = k ? e : 0;
          lx = k ? rr(-1, 1) * S.hw : e * S.hw;
          lz = k ? e * S.hd : rr(-1, 1) * S.hd;
        }
        const f = S.f,
          a = f.p(lx + nx * 0.2, 0, lz + nz * 0.2),
          b = f.p(nx, 0, nz),
          vx = b[0] - f.x,
          vz = b[2] - f.z,
          gy = fx.ground(a[0], a[2]);
        if (fx.ter.h(a[0], a[2]) < WL) {
          if (RN() < 0.2) fx.splash(a[0], a[2], 2);
          continue;
        }
        if (p < 0.13) {
          fx.dust(a[0], a[2], vx, vz, 0.42, 0, [0.7, 0.58, 0.42], 0.42);
          fx.put(1, a[0], gy + 0.1, a[2], vx * rr(0.3, 1.2) + rr(-0.5, 0.5), rr(1.2, 2.6), vz * rr(0.3, 1.2) + rr(-0.5, 0.5), 1.2, rr(0.045, 0.09), EARTH);
          if (RN() < 0.12) this.sound(0, a[0], a[2]);
        } else if (p < 0.6) {
          const y = S.y0 + (S.P ? S.eave : S.ridge) * clamp((p - 0.13) / 0.45) * rr(0.85, 1.08);
          if (RN() < 0.7) fx.bit(it, a[0], y, a[2], vx, vz);
          fx.put(0, a[0], y, a[2], vx * 0.4, 0.1, vz * 0.4, 0.9, 0.24, DUST, 0, 0.3);
          if (RN() < 0.1) this.sound(S.stein ? 2 : 1, a[0], a[2], 0.6);
        } else if (p < 0.87) {
          const u = clamp((p - 0.66) / 0.2),
            k = 1 - u * 0.9,
            q = f.p(S.P ? lx : lx * k, 0, S.P ? Math.sign(lz || 1) * S.hd * k : lz * k),
            y = S.y0 + lerp(S.eave, S.ridge, u) + 0.2;
          if (RN() < 0.6) fx.put(1, q[0], y, q[2], vx * 0.9, rr(0.6, 1.4), vz * 0.9, 1.1, 0.055, S.P?.s.rc || PAL.schindel[1]);
          else fx.put(0, q[0], y, q[2], vx * 0.4, 0.15, vz * 0.4, 0.8, 0.22, DUST, 0, 0.26);
          if (RN() < 0.22) this.sound(4, a[0], a[2], 0.7);
        } else {
          fx.dust(a[0] + vx * 0.7, a[2] + vz * 0.7, vx, vz, 0.42, 0, DUST, 0.36);
          if (RN() < 0.3) fx.star(a[0] + vx * 0.3, gy + RN() * S.ridge, a[2] + vz * 0.3, 0, 0.16);
          if (RN() < 0.16) this.sound(5, a[0], a[2], 0.7);
        }
      }
    }
  }
}
