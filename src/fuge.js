// Fugen: was zwei aneinander stehende Häuser verbindet. Brandmauern und gemeinsame Kamine auf den Dächern, Blech und Rinnen
// in den Kehlen, Lisenen, Pfosten und Fallrohre an der Naht, Treppentürme an der Ecke, Bänke und Fässer im Winkel.
// Nichts davon steht in der Liste der Dinge. Es folgt allein aus der Lage der Häuser und verschwindet mit ihr.
import * as T from '../vendor/three.webgpu.js';
import { G, Frame, wallMap, M, entlasse } from './geo.js';
import { rng, clamp, lerp, hyp, mixc, vary, hex, kenn } from './util.js';
import * as P from './parts.js';
import { mini } from './props.js';
import { creeper, laundry, bunting, sfr, lean, wing } from './build2.js';
import { quick } from './site.js';
import { WL } from './shade.js';
import { roofY, solid, loc, grund, firstnah, kontakt, paar, endX } from './join.js';
const { PAL, IRON, stoneC } = P;
const BLEI = hex(0x3c4347),
  KUPFER = hex(0x66705f);
// Baustoffe eines Plans. Feste Bauwerke bringen nur Stein mit
const stoffe = (A, O) => {
  const s = A.s.tc ? A.s : O.s,
    e = A.s;
  return {
    sc: e.sc || s.sc,
    bc: e.bc || PAL.brick[0],
    zi: e.st > 2,
    lt: mixc(e.sc || s.sc, PAL.plaster[3], 0.32),
    tc: s.tc || PAL.timber[0],
    wc: s.wc || PAL.wood[0],
    pt: s.pt || PAL.paint[0],
    bs: s.bs || 0,
    mat: e.mat || 'stein',
    pc: e.pc || s.pc || PAL.plaster[0],
    rk: (s.rk === 'stroh' ? 'schindel' : s.rk) || 'ziegel',
    rc: (s.rk === 'stroh' ? PAL.schindel[1] : s.rc) || PAL.ziegel[0],
  };
};
// Seiten eines Grundrisses im Umlauf, wie rectSides. art: Seite nach P.tight
const seiten = (A) => {
  if (A.r || A.line) return [];
  const x1 = A.L / 2 + A.gx[0],
    x0 = -A.L / 2 - A.gx[1],
    z1 = A.D / 2 + A.gz[0],
    z0 = -A.D / 2 - A.gz[1],
    f = new Frame(A.f.x, 0, A.f.z, A.f.r), // Höhen zählen hier in Weltmaß, nicht ab dem Fußboden
    c = f.c,
    s = f.s;
  return [
    [x0, z1, x1, z1, 2, s, c],
    [x1, z1, x1, z0, 0, c, -s],
    [x1, z0, x0, z0, 3, -s, -c],
    [x0, z0, x0, z1, 1, -c, s],
  ].map(([a, b, d, e, art, nx, nz]) => ({ m: wallMap(f, a, b, d, e, 0), art, nx, nz }));
};
const drin = (O, x, z, m) => (O.line ? O.line.some((q) => hyp(q.x - x, q.z - z) < O.T + m) : grund(O, x, z, m));
// Wo taucht der Umriss von A aus dem Nachbarn auf? e = Richtung ins Freie, frei = wie weit
function auftauchen(A, O) {
  const l = [];
  for (const S of seiten(A)) {
    const L = S.m.L,
      n = Math.max(4, Math.ceil(L / 0.2)),
      in1 = (u) => {
        const p = S.m.at(u, 0, 0);
        return drin(O, p[0], p[2], 0.14);
      };
    let v0 = in1(0.02),
      last = null;
    for (let i = 1; i <= n; i++) {
      const u1 = i === n ? L - 0.02 : (L * i) / n,
        v1 = in1(u1);
      if (v1 !== v0) {
        let a = Math.max(0.02, (L * (i - 1)) / n),
          b = u1;
        for (let k = 0; k < 6; k++) in1((a + b) / 2) === v0 ? (a = (a + b) / 2) : (b = (a + b) / 2);
        let u = (a + b) / 2;
        const e = v1 ? -1 : 1;
        if (e > 0 ? u < 0.3 : L - u < 0.3) u = e > 0 ? 0 : L;
        const j = { S, u, e, frei: e > 0 ? L - u : u - (last?.e > 0 ? last.u : 0) };
        if (e < 0 && last?.e > 0) last.frei = u - last.u;
        last = j;
        if (j.frei > 0.35) l.push(j);
      }
      v0 = v1;
    }
  }
  for (const j of l) {
    const p = j.S.m.at(j.u, 0, 0),
      q = j.S.m.at(j.u + j.e, 0, 0);
    Object.assign(j, { x: p[0], z: p[2], nx: j.S.nx, nz: j.S.nz, tx: q[0] - p[0], tz: q[2] - p[2] });
  }
  return l;
}
// Wie weit steht die Wand auf Höhe y (Welt) vor dem Erdgeschoss?
const vor = (A, j, y) => {
  if (!A.lv || A.box || !j?.S) return 0; // runde Nachbarn haben keine Seite
  const l = A.lv.reduce((m, l) => (y - A.y0 > l.y - 0.02 ? l : m), A.lv[0]),
    a = j.S.art;
  return a > 1 ? (A.gz[a - 2] ? 0 : l.hd - A.D / 2) : A.gx[a] ? 0 : l.hw - A.L / 2;
};
const oben = (A) => A.y0 + A.eave;
export class Fugen {
  constructor(W) {
    this.W = W;
    this.M = new Map(); // je Paar ein Netz
    this.L = [];
    this.neu = new Set(); // frisch verbunden, wird beim Ablegen gefeiert
    this.lief = false; // beim Laden wächst nichts
    this.sites = []; // Leute, die kurz an der Naht werkeln
    this.t = 0;
  }
  fertig(it) {
    const id = it.haus ?? it.id;
    return it.t === 'eck' || (this.W.ready(id) && this.W.M.has(id));
  }
  // Bei jedem Abgleich, auch mitten im Ziehen
  sync(L, act) {
    this.L = L || [];
    this.act = act;
    const S = new Set();
    for (const p of this.L) {
      p.key = [p.A, p.O].map((a) => kenn(a.it) + (a.sig || a.y0)).join();
      S.add(p.k);
    }
    for (const [k, m] of this.M)
      if (!S.has(k)) {
        this.drop(m);
        this.M.delete(k);
        this.neu.delete(k);
      }
    this.offen = true;
  }
  drop(m) {
    if (m.gm) this.W.back(m.gm);
    if (!m.mesh) return;
    entlasse(m.mesh);
    m.mesh.geometry.userData.gone = true;
  }
  // je Bild: ausstehende Fugen bauen, wachsen lassen
  tick(now) {
    const W = this.W,
      t0 = performance.now();
    let mv = false;
    if (this.offen) {
      let rest = false;
      for (const p of this.L) {
        const o = this.M.get(p.k);
        if (!this.fertig(p.A.it) || !this.fertig(p.O.it)) {
          if (o) {
            this.drop(o);
            this.M.delete(p.k);
          }
          rest = true;
          continue;
        }
        if (o?.key === p.key) continue;
        // während der Hand folgt die Fuge so oft, wie es flüssig bleibt
        if (performance.now() - t0 > 5 || (o && t0 - o.t < Math.max(40, o.cost * 6))) {
          rest = true;
          continue;
        }
        this.bau(p, o, now);
        mv = true;
      }
      this.offen = rest;
    }
    for (const m of this.M.values())
      if (m.gm) {
        const t = now - m.grow;
        m.gm.u.uT.value = t;
        mv = true;
        if (t > 1.2) {
          W.wear(m.mesh, null);
          W.back(m.gm);
          m.gm = null;
        }
      }
    if (this.neu.size && !W.hand && !this.offen && now - this.t > 0.22) this.feiern();
    for (const s of this.sites) {
      s.t = now - s.at;
      if (s.t < 1.5 && Math.random() < 0.14) this.staub(s.p, 1);
    }
    if (this.sites.length) {
      this.sites = this.sites.filter((s) => s.t < s.T + 1);
      mv = true;
    }
    return mv;
  }
  bau(p, o, now) {
    const W = this.W,
      t0 = performance.now(),
      g = new G((p.A.it.seed * 31 + p.O.it.seed) % 1e6);
    try {
      new Naht(g, p.A, p.O, W).bauen();
    } catch (e) {
      console.error('Fuge', p.k, e);
      (W.errors ??= []).push('fuge: ' + e.message);
    }
    const n = { key: p.key, out: g.out, mesh: null, gm: null, grow: o?.grow ?? now, p };
    if (!g.empty) {
      const m = (n.mesh = new T.Mesh(g.geometry(), W.mat));
      m.castShadow = m.receiveShadow = true;
      if (now - n.grow < 1.1 && !W.still && this.lief) {
        const b = m.geometry.boundingBox,
          lo = Math.max(b.min.y, b.max.y - 14);
        m.geometry.setAttribute('aS', quick(g, () => true, lo, Math.max(1, b.max.y - lo)));
        n.gm = W.mats();
        n.gm.u.uPop.value.z = n.gm.u.uLit.value = 1;
        n.gm.u.uT.value = now - n.grow;
        W.wear(m, n.gm);
      }
      W.s.add(m);
    }
    if (o) this.drop(o);
    else if (this.lief && this.act && (this.act.id === p.A.it.id || this.act.id === p.O.it.id)) this.neu.add(p.k);
    n.t = performance.now();
    n.cost = n.t - t0;
    this.t = now;
    this.M.set(p.k, n);
    if (g.out.lamps.length) W.maskDirty = true;
  }
  staub(p, n) {
    const fx = this.W.crew.fx;
    if (!fx) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.3;
      fx.dust(p[0] + Math.cos(a) * 0.4, p[2] + Math.sin(a) * 0.4, Math.cos(a), Math.sin(a), 0.34);
    }
  }
  // Losgelassen: Staub, Funkeln und zwei Leute, die die Fuge schließen
  feiern() {
    const W = this.W,
      fx = W.crew.fx,
      calm = W.crew.calm.matches;
    for (const k of this.neu) {
      const n = this.M.get(k);
      if (!n?.mesh || !fx) continue;
      const E = Math.min(oben(n.p.A), oben(n.p.O));
      (n.out.ort || []).forEach((o, i) => {
        for (let j = 0; j < 5; j++) fx.dust(o.x + (Math.random() - 0.5) * 0.7, o.z + (Math.random() - 0.5) * 0.7, o.nx, o.nz, 0.36, j * 0.05);
        for (let y = o.y; y < E + 1; y += 0.45) fx.star(o.x + o.nx * 0.3 + (Math.random() - 0.5) * 0.4, y, o.z + o.nz * 0.3 + (Math.random() - 0.5) * 0.4, (y - o.y) * 0.12, 0.17);
        if (calm || i || this.sites.length > 1) return;
        const f = new Frame(o.x, o.y, o.z, Math.atan2(o.nx, o.nz)),
          m = { L: 1.6, us: [0.3, 1.3], fr: [1, 1], oo: 0, at: (u, v, w) => [u - 0.8, v, w] };
        this.sites.push({ id: 'f' + k, fuge: true, at: this.t, t: 0, T: 3.4, dy: 0, done: false, p: [o.x + o.nx * 0.4, o.y, o.z + o.nz * 0.4], S: { sides: [m], decks: [], f, hw: 0.8, hd: 0.3, y0: o.y, stein: true, it: n.p.A.it } });
      });
      W.crew.sound(6, n.p.A.it.x, n.p.A.it.z);
    }
    this.neu.clear();
  }
  paint(dot, c) {
    for (const m of this.M.values()) for (const [x, z, r] of m.out.lamps) dot(c, x, z, r, '0,0,255');
  }
  info() {
    return [...this.M.values()].map((m) => m.out.art || 0);
  }
}
// Eine einzelne Fuge zwischen A (Haus) und O (Haus, festes Bauwerk, Stadtmauer oder Eckturm)
class Naht {
  constructor(g, A, O, W) {
    Object.assign(this, { g, A, O, W });
    this.R = (...k) => paar(A.it, O.it, 81, ...k);
    this.a = stoffe(A, O);
    this.o = stoffe(O, A);
    this.art = g.out.art = [];
    this.ort = g.out.ort = []; // wo gefeiert und gearbeitet wird
    this.voll = []; // belegte Stellen am Boden
    this.tueren = [A, O].map((b) => W.M.get(b.it.id)?.out.door).filter(Boolean);
  }
  bauen() {
    const { A, O } = this;
    if (O.eck) return void (O.eck[0] === A && this.turm(O));
    this.dach();
    const eck = A.close.some((c) => c.O.eck?.includes(O)); // dort steht schon der Turm
    const lo = O.r || O.line ? [] : auftauchen(O, A);
    for (const j of auftauchen(A, O)) {
      let o = null;
      for (const q of lo) {
        const d = hyp(q.x - j.x, q.z - j.z);
        if (d < (o ? o.d : 0.85)) o = { ...q, d };
      }
      if (!o) {
        if (O.line) {
          const n = O.line.reduce((m, q) => (hyp(q.x - j.x, q.z - j.z) < m.d ? { d: hyp(q.x - j.x, q.z - j.z), q } : m), { d: 9 }).q;
          if (!n) continue;
          const s = n.tx * j.nx + n.tz * j.nz > 0 ? 1 : -1;
          o = { x: j.x, z: j.z, tx: n.tx * s, tz: n.tz * s, nx: j.tx, nz: j.tz, frei: 4 };
        } else {
          const l = hyp(j.x - O.f.x, j.z - O.f.z) || 1,
            [nx, nz] = [(j.x - O.f.x) / l, (j.z - O.f.z) / l],
            s = -nz * j.nx + nx * j.nz > 0 ? 1 : -1;
          o = { x: j.x, z: j.z, nx, nz, tx: -nz * s, tz: nx * s, frei: O.r || 2, rund: true };
        }
      }
      const q = this.R(2, j.S.art, j.e + 1);
      this.ort.push({ x: j.x, y: this.h(j.x, j.z), z: j.z, nx: j.nx, nz: j.nz });
      if (eck) {
        if (j.nx * o.nx + j.nz * o.nz < 0.3 && Math.min(j.frei, o.frei) > 3 && q.is(0.55)) this.hof(j, o, q, 1.4);
      } else if (j.nx * o.nx + j.nz * o.nz > 0.75) this.flach(j, o, q);
      else if (j.tx * o.tx + j.tz * o.tz < 0.85) this.winkel(j, o, q);
    }
  }
  h(x, z) {
    return this.W.T.h(x, z);
  }
  // Platz am Boden: kein Weg, keine Tür, kein Wasser, kein Bau
  platz(x, z, r) {
    const W = this.W;
    if (W.pathNear(x, z, r * 0.7) || this.h(x, z) < WL + 0.2) return false;
    if (this.tueren.some((d) => hyp(d[0] - x, d[2] - z) < 0.85 + r) || this.voll.some((v) => hyp(v[0] - x, v[1] - z) < v[2] + r)) return false;
    for (const p of W.J.values()) if (hyp(p.f.x - x, p.f.z - z) < 16 && grund(p, x, z, r * 0.55)) return false;
    return true;
  }
  stell(x, z, n, r, f, k = 1) {
    if (!this.platz(x, z, r)) return false;
    this.voll.push([x, z, r]);
    const F = new Frame(x, this.h(x, z), z, Math.atan2(n[0], n[1]));
    f(k === 1 ? F : sfr(F, k));
    return true;
  }
  // Karte an der Naht: u läuft auf A zu, o nach außen
  karte(j) {
    return { at: (u, v, o) => [j.x + j.tx * u + j.nx * o, v, j.z + j.tz * u + j.nz * o] };
  }
  hoehe() {
    return Math.min(oben(this.A), this.O.line ? this.h(this.O.line[0].x, this.O.line[0].z) + this.O.eave : oben(this.O));
  }
  // Bündige Wände: Lisene, Doppelpfosten, Fallrohr oder Efeu über der Naht
  flach(j, o, q) {
    if ((this.A.it.haus ?? this.A.it.id) === (this.O.it?.haus ?? this.O.it?.id)) return; // eine Wand, kein Stoß
    const { g, A, O, a: sa, o: so } = this,
      m = this.karte(j),
      y0 = this.h(j.x, j.z),
      E = this.hoehe(),
      holz = Math.max(0, (A.s.to || 0) - 0.055, (O.s?.to || 0) - 0.055), // so weit steht das Fachwerk vor
      off = (y) => Math.max(vor(A, j, y), vor(O, o, y), j.nx * (o.x - j.x) + j.nz * (o.z - j.z), 0) + holz,
      ys = [...new Set([A, O].flatMap((P) => (P.lv && !P.box ? P.lv.map((l) => +(P.y0 + l.y).toFixed(2)) : [])))].filter((y) => y > y0 + 1.6 && y < E - 0.8).sort((a, b) => a - b),
      seg = [y0 - 0.5, ...ys, E].map((v, i, l) => [v, l[i + 1]]).filter((s) => s[1] - s[0] > 0.3),
      stein = [A, O].filter((P) => P.box || P.s.gm === 'stein').length,
      art = this.rinne ? (q.is(0.75) ? 'rohr' : 'ruhig') : q.p(stein ? ['quader', 'quader', 'quader', 'rohr', 'efeu', 'pfosten', 'ruhig'] : ['pfosten', 'pfosten', 'quader', 'rohr', 'efeu', 'ruhig']);
    this.art.push('f' + art);
    if (art === 'quader') {
      const bis = q.is(0.6) ? E : (seg[0]?.[1] ?? E),
        C = [sa, so];
      let k = q.i(2);
      for (const [a, b] of seg) {
        if (a >= bis - 0.1) break;
        const v0 = off((a + b) / 2),
          n = Math.max(1, Math.round((b - a) / 0.4));
        g.mk = M.stone;
        for (let i = 0; i < n; i++) {
          const y = lerp(a, b, i / n),
            z = lerp(a, b, (i + 1) / n),
            w = (k & 1 ? 0.52 : 0.34) * q.r(0.92, 1.1),
            s = C[k++ & 1],
            c = s.zi && q.is(0.5) ? s.bc : s.lt,
            x = q.r(-0.03, 0.03);
          g.hq(m, x - w / 2, x + w / 2, x - w / 2, x + w / 2, y + 0.008, z - 0.008, v0 - 0.12, v0 + 0.13 + q() * 0.03, stoneC(q, c, 0.6), 0, undefined, 0.02);
        }
        // Übergang zur Auskragung: Kragstein mit Rundung
        if (b < E - 0.1) for (let i = 0; i < 3; i++) g.hx(m, -0.19 - i * 0.02, 0.19 + i * 0.02, b - 0.36 + i * 0.12, b - 0.25 + i * 0.12, 0, off(b - 0.1) + 0.1 + (off(b + 0.1) - off(b - 0.1) + 0.06) * ((i + 1) / 3), stoneC(q, sa.lt, 0.5));
        g.mk = M.box;
      }
      this.balken(m, q, ys, off, bis);
    } else if (art === 'pfosten') {
      const c = q.is(0.5) ? sa.tc : so.tc;
      g.mk = M.wood;
      for (const [a, b] of seg) {
        const v = off((a + b) / 2);
        for (const e of [-1, 1]) g.hx(m, e * 0.12 - 0.1, e * 0.12 + 0.1, a, b, v - 0.1, v + 0.15 + (e > 0 ? 0.015 : 0), vary(q, c, 0.14));
        for (const t of [0.22, 0.78]) g.hx(m, -0.25, 0.25, lerp(a, b, t), lerp(a, b, t) + 0.07, v, v + 0.185, IRON);
        // Kopfbänder zu beiden Seiten
        if (b > y0 + 2) for (const e of [-1, 1]) g.beam({ at: (u, w, o) => m.at(u, w, o) }, e * 0.2, b - 0.62, e * 0.62, b - 0.1, 0.12, v, v + 0.13, vary(q, c, 0.12));
      }
      const v = off(seg[0][1] - 0.2);
      g.mk = M.stone;
      g.hx(m, -0.3, 0.3, y0 - 0.5, y0 + 0.32, v - 0.1, v + 0.24, stoneC(q, sa.lt, 0.5));
      g.mk = M.box;
      this.balken(m, q, ys, off, E, c);
    } else if (art === 'rohr') this.rohr(m, q, j, off, y0, E, ys);
    else if (art === 'efeu') {
      const hi = Math.min(E, y0 + q.r(2.6, 6));
      creeper(g, { at: (u, v, o) => m.at(u, y0 + v, o + off(y0 + v)) }, 0, q.r(0.6, 1), (u) => (hi - y0) * (1 - Math.abs(u) * 0.35), q);
    }
    this.stufen(j, q);
    // unten und daran: Bank, Kübel, Fass, Laterne, Aushängetuch
    if (art !== 'rohr' && art !== 'ruhig' && q.is(0.6)) {
      const x = q.r(-0.25, 0.25),
        d = (w) => [j.x + j.tx * x + j.nx * (w + off(y0 + 1)), j.z + j.tz * x + j.nz * (w + off(y0 + 1))],
        n = [j.nx, j.nz];
      q.p([() => this.stell(...d(0.62), n, 0.5, (f) => mini.bench(g, f, q)), () => this.stell(...d(0.55), n, 0.3, (f) => mini.pot(g, f, q)), () => this.stell(...d(0.55), n, 0.32, (f) => mini.barrel(g, f, q)), () => this.stell(...d(0.6), n, 0.4, (f) => mini.crate(g, f, q))])();
    }
    if (art !== 'rohr' && art !== 'efeu' && q.is(0.35)) P.lantern(g, { at: (u, v, o) => m.at(u, y0 + v, o + off(y0 + 2) + 0.1) }, 0, 2.0, q);
    else if (art !== 'efeu' && E - y0 > 4.4 && q.is(0.16)) P.drape(g, { at: (u, v, o) => m.at(u, y0 + v, o + off(y0 + v) + 0.1) }, 0, Math.min(E - y0 - 0.5, 4.6), 0.5, 1.5, q.p(PAL.paint), q);
  }
  // Übergangsbalken, wo beide Häuser verschieden hohe Decken haben, mit eisernen Ankern
  balken(m, q, ys, off, bis, c = this.a.tc) {
    const g = this.g;
    for (const y of ys) {
      if (y > bis || q.is(0.25)) continue;
      const v = off(y - 0.1) + (off(y + 0.1) - off(y - 0.1)) * 0.8;
      g.mk = M.wood;
      g.hx(m, -0.62, 0.62, y - 0.12, y + 0.08, v - 0.1, v + 0.2, vary(q, c, 0.12));
      for (const e of [-1, 1]) g.hq(m, e * 0.5 - 0.09, e * 0.5 + 0.09, e * 0.5 - 0.12, e * 0.5 + 0.12, y - 0.34, y - 0.12, v - 0.1, v + 0.03, vary(q, c, 0.12), 0, v + 0.17);
      g.mk = M.box;
      for (const e of [-0.34, 0.34]) g.hx(m, e - 0.03, e + 0.03, y - 0.2, y + 0.16, v, v + 0.225, IRON);
    }
  }
  // Fallrohr mit Wasserkasten, unten ein Regenfass
  rohr(m, q, j, off, y0, E, ys) {
    const g = this.g,
      c = q.p([BLEI, KUPFER, PAL.wood[1]]),
      l = [];
    for (const y of [E - 0.35, ...ys.slice().reverse().flatMap((y) => [y + 0.25, y - 0.4]), y0 + 0.95]) l.push(m.at(0, y, off(y) + 0.13));
    for (let i = 0; i < l.length - 1; i++) {
      if (l[i][1] - l[i + 1][1] < 0.02) continue;
      g.tube(l[i], l[i + 1], 0.075, vary(q, c, 0.1), 7);
    }
    const v = off(E - 0.3);
    g.hq(m, -0.13, 0.13, -0.22, 0.22, E - 0.42, E - 0.1, v, v + 0.24, vary(q, c, 0.1), 0, v + 0.34);
    g.hx(m, -0.25, 0.25, E - 0.1, E - 0.05, v, v + 0.37, vary(q, c, 0.1));
    for (let y = y0 + 1.5; y < E - 0.8; y += 1.5) g.hx(m, -0.11, 0.11, y, y + 0.06, off(y), off(y) + 0.22, IRON);
    const o = off(y0 + 0.8),
      x = j.x + j.nx * (0.5 + o),
      z = j.z + j.nz * (0.5 + o);
    if (!this.stell(x, z, [j.nx, j.nz], 0.32, (f) => mini.barrel(g, f, q))) g.tube(l.at(-1), m.at(0, y0 + 0.12, o + 0.3), 0.075, c, 7);
    else g.tube(l.at(-1), m.at(0, y0 + 0.86, o + 0.42), 0.075, c, 7);
  }
  // Am Hang: ein paar Stufen vor der Naht
  stufen(j, q) {
    const { g, A, O } = this;
    if (O.box || Math.abs(A.y0 - O.y0) < 0.35) return;
    const auf = A.y0 > O.y0 ? 1 : -1, // hoch in Richtung A?
      m = this.karte(j),
      n = Math.min(9, Math.max(2, Math.round(Math.abs(A.y0 - O.y0) / 0.2) + 1)),
      l = n * 0.32,
      p = (u) => {
        const c = m.at(u, 0, 0.7);
        return this.h(c[0], c[2]);
      },
      a = p(-auf * l * 0.5),
      b = p(auf * l * 0.5);
    if (b - a < 0.12 || !this.platz(...[m.at(0, 0, 0.75)].map((c) => [c[0], c[2]])[0], 0.4)) return;
    this.art.push('stufen');
    g.mk = M.stone;
    for (let i = 0; i < n; i++) {
      const u = auf * (i / n - 0.5) * l,
        y = lerp(a, b, (i + 1) / n) + 0.05;
      g.hx(m, Math.min(u, u + auf * 0.34), Math.max(u, u + auf * 0.34), y - 0.7, y, 0.05, 1.15 + q.r(-0.05, 0.08), stoneC(q, this.a.lt, 0.6));
    }
    g.mk = M.box;
    const c = m.at(0, 0, 0.7);
    this.voll.push([c[0], c[2], 0.75]);
  }
  // Innenecke zwischen zwei Wänden: hier sammelt sich das Leben
  winkel(j, o, q) {
    const { g } = this,
      y0 = this.h(j.x, j.z),
      E = this.hoehe(),
      frei = Math.min(j.frei, o.frei),
      at = (a, b) => [j.x + j.tx * a + o.tx * b, j.z + j.tz * a + o.tz * b],
      nA = [j.nx, j.nz],
      nO = [o.nx, o.nz],
      zu = [j.tx + o.tx, j.tz + o.tz],
      m = this.karte(j),
      mo = this.karte(o);
    if (frei < 0.5) return;
    const offA = (y) => vor(this.A, j, y),
      offO = (y) => (o.S ? vor(this.O, o, y) : 0);
    // Die große Geste: Laube oder Hof füllt die Ecke. Eine von vier bleibt still
    const gr = this.R(6, (j.S ?? o.S)?.art ?? 0, (j.e ?? 0) + 1)(),
      rechts = Math.abs(j.tx * o.tx + j.tz * o.tz) < 0.35;
    if (rechts && !this.O.line && !this.O.box) {
      if (gr < 0.2 && frei > 2.4 && this.hof(j, o, q)) return;
      if (gr < 0.75 && this.laube(j, o, q)) return;
    } else if (rechts && gr < 0.5 && this.laube(j, o, q)) return;
    // Efeu oder Fallrohr in der Ecke
    const w = q();
    if (w < 0.3) {
      const hi = Math.min(E - y0, q.r(2, 5.5));
      creeper(g, { at: (u, v, d) => m.at(u, y0 + v, d + offA(y0 + v)) }, 0.45, 0.6, (u) => hi * (1 - u * 0.4), q);
      if (o.S) creeper(g, { at: (u, v, d) => mo.at(u, y0 + v, d + offO(y0 + v)) }, 0.4, 0.5, (u) => hi * (0.9 - u * 0.4), q);
      this.art.push('wefeu');
    } else if (w < 0.56 && E - y0 > 2) {
      const c = q.p([BLEI, KUPFER, PAL.wood[1]]),
        P0 = (y) => {
          const [x, z] = at(0.14 + offO(y), 0.14 + offA(y));
          return [x, y, z];
        };
      let l = P0(E - 0.2);
      for (let y = E - 0.2; y > y0 + 1; ) {
        y = Math.max(y0 + 0.9, y - 0.5);
        const n = P0(y);
        g.tube(l, n, 0.075, vary(q, c, 0.08), 7);
        l = n;
      }
      g.cyl(new Frame(...P0(E - 0.4), 0), 0, 0, 0, 0.1, 0.2, 0.3, 6, vary(q, c, 0.1));
      this.art.push('wrohr');
      if (this.stell(...at(0.5, 0.5), zu, 0.33, (f) => mini.barrel(g, f, q))) g.tube(l, [...at(0.36, 0.36)].flatMap((v, i) => (i ? [y0 + 0.88, v] : [v])), 0.07, c, 6);
    }
    // am Boden
    const wahl = q.p(['bank', 'bank', 'faesser', 'holz', 'kraut', 'kisten', 'ruhig', 'ruhig']);
    this.art.push('w' + wahl);
    if (wahl === 'bank' && frei > 1.7) {
      if (this.stell(...at(1.25, 0.42), nA, 0.62, (f) => mini.bench(g, f, q))) q.is(0.6) && this.stell(...at(0.42, 1.35), nO, 0.55, (f) => mini.bench(g, f, q));
      this.stell(...at(0.38, 0.38), zu, 0.2, (f) => mini.pot(g, f, q));
    } else if (wahl === 'faesser') {
      this.stell(...at(0.5, 0.5), zu, 0.33, (f) => mini.barrel(g, f, q));
      if (frei > 1.3) this.stell(...at(1.2, 0.48), nA, 0.33, (f) => mini.barrel(g, f, q));
      if (frei > 1.3 && q.is(0.6)) this.stell(...at(0.5, 1.25), nO, 0.36, (f) => mini.crate(g, f, q));
    } else if (wahl === 'holz' && frei > 1.6) this.stell(...at(1.05, 0.46), nA, 0.6, (f) => mini.logs(g, f, q));
    else if (wahl === 'kraut') {
      this.stell(...at(0.55, 0.55), zu, 0.4, (f) => mini.bush(g, f, q));
      this.stell(...at(1.2, 0.4), nA, 0.24, (f) => mini.pot(g, f, q));
      this.stell(...at(0.4, 1.2), nO, 0.24, (f) => mini.pot(g, f, q));
    } else if (wahl === 'kisten') {
      this.stell(...at(0.55, 0.55), zu, 0.36, (f) => mini.crate(g, f, q));
      this.stell(...at(1.2, 0.45), nA, 0.3, (f) => mini.sack(g, f, q));
    }
    if (q.is(0.38)) P.lantern(g, { at: (u, v, d) => m.at(u, y0 + v, d + offA(y0 + 2)) }, 0.26, 1.95, q);
    // Leine von Wand zu Wand
    if (frei > 2.4 && E - y0 > 4.2 && q.is(0.34) && !this.O.line) {
      const y = y0 + q.r(3.7, 4.2),
        s = Math.min(frei - 0.3, q.r(2.1, 3.2)),
        a = m.at(s, y, offA(y) + 0.02),
        b = mo.at(s, y, offO(y) + 0.02);
      (q.is(0.7) ? laundry : bunting)(g, a, b, q);
      this.art.push('leine');
    }
    this.stufen(j, q);
  }
  // ---------- Dächer ----------
  dach() {
    const { A, O } = this;
    if (O.line || O.r || Math.abs(Math.sin(2 * (A.f.r - O.f.r))) > 0.12 || !O.it || ['inn', 'abbey', 'smithy'].includes(O.it.t)) return;
    let k = null;
    for (const [X, Y] of O.box ? [[A, O]] : [[A, O], [O, A]])
      for (const S of seiten(X)) {
        let n = 0;
        const N = Math.ceil(S.m.L / 0.25);
        let u0 = 9e9,
          u1 = 0;
        for (let i = 0; i <= N; i++) {
          const u = (S.m.L * i) / N,
            p = S.m.at(u, 0, 0.1);
          if (grund(Y, p[0], p[2], 0.02)) (n++, (u0 = Math.min(u0, u)), (u1 = u));
        }
        const l = u1 - u0;
        if (n && l > 0.9 && (!k || l > k.l + 0.05)) k = { X, Y, S, l, u0, u1 };
      }
    if (!k) return;
    // steckt schon tief drin: nur Kehlen
    const giebel = (P, S) => S.art < 2,
      quer = Math.abs(Math.sin(A.f.r - O.f.r)) > 0.7,
      gX = giebel(k.X, k.S),
      gY = O.box ? null : quer ? !gX : gX,
      q = this.R(3);
    if (O.box) {
      this.blech(k, k.X, k.Y, q);
      return;
    }
    if (gX && gY) this.brand(k, q);
    else if (!gX && !gY) this.graben(k, q);
    else {
      const [G1, E1] = gX ? [k.X, k.Y] : [k.Y, k.X];
      this.quer(k, G1, E1, q);
    }
  }
  // Dachhöhen beider Häuser längs der gemeinsamen Wand
  profil(k) {
    const { X, Y, S } = k,
      y = (P, u, o) => {
        const p = S.m.at(u, 0, o),
          [a, b] = loc(P, p[0], p[2]);
        return roofY(P, clamp(a, -endX(P, 1) - P.ox + 0.02, endX(P, 0) + P.ox - 0.02), b);
      };
    return (u) => {
      const a = y(X, u, -0.06),
        b = y(Y, u, 0.06);
      return [a, b, Math.max(a, b)];
    };
  }
  // Giebel an Giebel: Brandmauer mit Abdeckung oder Treppe, gemeinsamer Kamin
  brand(k, q) {
    const { g } = this,
      { X, Y, S } = k,
      h = this.profil(k),
      m = S.m,
      W = Math.max(X.W, Y.W) + 0.6,
      N = Math.ceil((m.L + 2 * W) / 0.1),
      ps = [];
    for (let i = 0; i <= N; i++) {
      const u = -W + ((m.L + 2 * W) * i) / N,
        [a, b, c] = h(u);
      if (c > -1e8) ps.push({ u, a, b, c });
    }
    if (ps.length < 5) return;
    const top = ps.reduce((m, p) => (p.c > m.c ? p : m)),
      ra = Math.max(...ps.map((p) => p.a)),
      rb = Math.max(...ps.map((p) => p.b)),
      dT = Math.abs(oben(X) - oben(Y)),
      eigen = (X.it.haus ?? X.it.id) === (Y.it.haus ?? Y.it.id), // zwischen Haus und Flügel steht keine Brandmauer
      art = eigen || !firstnah(X, Y) ? 'blech' : dT > 0.75 ? q.p(['kappe', 'treppe', 'treppe']) : q.p(['zwerch', 'zwerch', 'zwerch', 'kappe', 'treppe', 'kamin', 'ort']);
    this.art.push('d' + art);
    if (art === 'blech') {
      const [L, H] = ra < rb ? [X, Y] : [Y, X];
      this.blech(k, L, H, q);
      if (q.is(0.6)) this.kamin(k, top.u + q.r(-0.8, 0.8), h, top.c, q);
      return;
    }
    // Traufen auf verschiedener Höhe: das niedrige Dach läuft unten gegen die Wand
    if (Math.abs(oben(X) - oben(Y)) > 0.9) this.blech(k, ...(oben(X) < oben(Y) ? [X, Y] : [Y, X]), q);
    const s = q.is(0.5) ? this.a : this.o,
      u0 = ps[0].u - 0.14,
      u1 = ps.at(-1).u + 0.14;
    if (art === 'kappe' || art === 'treppe') {
      const T = 0.17,
        z = art === 'treppe',
        n = Math.max(6, Math.round((u1 - u0) / (z ? 0.62 : 0.46))),
        y = (u) => ps[clamp(Math.round(((u - u0) / (u1 - u0)) * (ps.length - 1)), 0, ps.length - 1)],
        tief = (a, b) => {
          let v = 1e9;
          for (const p of ps) if (p.u > a - 0.05 && p.u < b + 0.05) for (const t of [p.a, p.b]) if (t > -1e8) v = Math.min(v, t);
          return v - 0.45;
        };
      for (let i = 0; i < n; i++) {
        const a = lerp(u0, u1, i / n),
          b = lerp(u0, u1, (i + 1) / n),
          lo = Math.min(tief(a, b), y(a).c - 0.2, y(b).c - 0.2);
        let [ya, yb] = [y(a).c + 0.26, y(b).c + 0.26];
        if (z) ya = yb = Math.max(ya, yb, y((a + b) / 2).c + 0.26) + 0.1;
        g.mk = s.zi ? M.verband : M.stone;
        const c = s.zi ? s.bc : stoneC(q, s.sc, 0.7),
          ecke = (a, b, y0, y1, ya, yb, t, c) => g.hex8([m.at(a, y0, -t), m.at(b, y1, -t), m.at(b, yb, -t), m.at(a, ya, -t), m.at(a, y0, t), m.at(b, y1, t), m.at(b, yb, t), m.at(a, ya, t)], c);
        ecke(a, b, lo, lo, ya, yb, T, c);
        // Deckplatte
        g.mk = M.stone;
        ecke(a - (z ? 0.05 : 0.01), b + (z ? 0.05 : 0.01), ya, yb, ya + 0.1, yb + 0.1, T + 0.08, stoneC(q, s.lt, 0.5));
      }
      // Kragsteine tragen die Enden vor der Traufe
      for (const [u, e] of [
        [u0, 1],
        [u1, -1],
      ]) {
        const t = y(u).c;
        // drei Kragsteine wachsen aus der Wand bis unter das Ende
        const wand = e > 0 ? 0.12 : m.L - 0.12,
          fuss = tief(Math.min(u, u + e * 0.6), Math.max(u, u + e * 0.6)) + 0.06;
        for (let i = 0; i < 4; i++) {
          const a = lerp(wand, u + e * 0.03, (i + 1) / 4);
          g.hx(m, Math.min(a, wand), Math.max(a, wand), fuss - (4 - i) * 0.17, fuss - (3 - i) * 0.17, -T - 0.02, T + 0.02, stoneC(q, s.lt, 0.5));
        }
        if (q.is(0.5)) g.sphere(m.at(u + e * 0.25, t + 0.56, 0), 0.15, 0.17, 0.15, vary(q, s.lt, 0.08), 0, 7, 5);
      }
      g.mk = M.box;
      if (q.is(0.4)) this.kamin(k, top.u + q.p([-1, 1]) * q.r(0.35, 0.9), h, top.c, q);
    } else {
      const unter = [1e9, -1e9]; // vor einem Zwerchgiebel hört die Bohle auf: je Seite die Grenze
      g.mk = M.box;
      if (art === 'kamin') this.kamin(k, top.u + q.r(-0.5, 0.5), h, top.c, q, true);
      if (art === 'zwerch') {
        // ein gemeinsamer Zwerchgiebel sitzt genau auf der Naht
        const vo = this.schau(m.at(0, 0, 0), m.at(m.L, 0, 0)),
          b = Math.min(oben(X), oben(Y)) - 0.12,
          w = Math.min(2.7, X.L * 0.62, Y.L * 0.62),
          p = Math.min(1.25, (Math.min(ra, rb) - 0.25 - b - 1.75) / (w / 2));
        if (p > 0.55 && k.l > 3)
          for (const e of q.is(0.35) ? [0, 1] : [vo]) {
            const v = Math.max(...[X, Y].map((P) => P.hd - P.D / 2)) + 0.14,
              c = m.at(e ? m.L + v : -v, 0, 0),
              d = m.at(e ? m.L + v - 1 : 1 - v, 0, 0);
            this.zwerch(c, [c[0] - d[0], c[2] - d[2]], b, 1.75, w, m.L * 0.55, p, [X, Y], q);
            const fi = ps.filter((r) => (e ? r.u > top.u : r.u < top.u) && r.c > b + 1.75 + (p * w) / 2 - 0.15).map((r) => r.u);
            unter[e] = fi.length ? (e ? Math.max(...fi) : Math.min(...fi)) : top.u;
          }
      }
      // Bohle über den aneinander stoßenden Ortgängen
      g.mk = M.wood;
      for (let i = 0; i < ps.length - 4; i += 4) {
        const [a, b] = [ps[i], ps[Math.min(ps.length - 1, i + 4)]],
          raus = b.u < (unter[0] < 1e8 ? unter[0] : -1e9) || a.u > (unter[1] > -1e8 ? unter[1] : 1e9),
          c = vary(q, art === 'ort' ? mixc(s.tc, PAL.wood[2], 0.35) : mixc(s.rc, [0.12, 0.1, 0.09], 0.25), 0.12),
          t = art === 'ort' ? 0.13 : 0.18,
          d = 0.24;
        if (!raus) g.hex8([m.at(a.u, a.c - 0.05, -t), m.at(b.u, b.c - 0.05, -t), m.at(b.u, b.c + d, -t), m.at(a.u, a.c + d, -t), m.at(a.u, a.c - 0.05, t), m.at(b.u, b.c - 0.05, t), m.at(b.u, b.c + d, t), m.at(a.u, a.c + d, t)], c);
      }
      g.mk = M.box;
    }
  }
  kamin(k, u, h, top, q, breit = false) {
    const g = this.g,
      p = k.S.m.at(u, 0, 0),
      [a, b] = h(u),
      y = Math.min(...[a, b].filter((v) => v > -1e8)) - 0.4,
      H = Math.max(1.1, top + q.r(0.75, 1.25) - y),
      s = q.is(0.5) ? this.a : this.o,
      F = new Frame(p[0], 0, p[2], Math.atan2(k.S.nx, k.S.nz) + Math.PI / 2),
      c = s.zi ? s.bc : s.sc;
    if (!isFinite(y)) return;
    if (breit) {
      // Doppelkamin: beide Häuser teilen ihn sich
      P.stack(g, F, 0, y, 0, H, 0.62, 1.2, q, c);
      P.crown(g, F, 0, y + H, 0, 0.62, 1.2, 0, q, c);
      for (const e of [-0.32, 0.32]) g.cyl(F, 0, y + H + 0.3, e, 0.12, 0.09, 0.42, 7, vary(q, PAL.ziegel[0], 0.14));
    } else P.chimney(g, F, 0, y, 0, H, q, c);
    this.art.push('kamin');
  }
  // Niedriges Dach läuft gegen eine höhere Wand: gestuftes Blech, unten eine Rinne
  blech(k, L, H, q) {
    const { g } = this,
      { S } = k,
      m = S.m,
      ri = L === k.X ? -1 : 1, // auf dieser Seite liegt das niedrige Dach
      c = q.p([BLEI, BLEI, mixc(BLEI, PAL.stone[0], 0.4)]),
      y = (u, o) => {
        const p = m.at(u, 0, ri * o),
          [a, b] = loc(L, p[0], p[2]);
        return roofY(L, clamp(a, -endX(L, 1) - L.ox + 0.02, endX(L, 0) + L.ox - 0.02), b);
      },
      auf = (u, v) => {
        const p = m.at(u, v, -ri * 0.3);
        return H.box ? solid(H, p[0], v, p[2], 0.1, 0.1) : solid(H, p[0], v, p[2], 0, 0.15);
      },
      a = -L.ov - 0.3,
      e = m.L + L.ov + 0.3,
      n = Math.ceil((e - a) / 0.32),
      vo = 0.02 + (H.box ? 0.08 : 0);
    let da = 0;
    for (let i = 0; i < n; i++) {
      const u = lerp(a, e, i / n),
        w = lerp(a, e, (i + 1) / n),
        [y0, y1, z0, z1] = [y(u, 0.03), y(w, 0.03), y(u, 0.34), y(w, 0.34)];
      if (Math.min(y0, y1, z0, z1) < -1e8) continue;
      const t = Math.max(y0, y1) + 0.17,
        k2 = vary(q, c, 0.1),
        o = (d) => ri * d;
      // auf dem Dach: schmaler Bleistreifen über den angeschnittenen Ziegeln (kante in join.js)
      const lage = (a0, a1, b0, b1, d, h, c) => g.hex8([m.at(u, a0 - 0.1, o(-0.05)), m.at(w, a1 - 0.1, o(-0.05)), m.at(w, a1 + h, o(-0.05)), m.at(u, a0 + h, o(-0.05)), m.at(u, b0 - 0.1, o(d)), m.at(w, b1 - 0.1, o(d)), m.at(w, b1 + h, o(d)), m.at(u, b0 + h, o(d))], c);
      if (!auf(u + 0.02, Math.max(y0, y1) + 0.1) || !auf(w - 0.02, Math.max(y0, y1) + 0.1)) continue;
      da++;
      lage(y0, y1, lerp(y0, z0, 0.55), lerp(y1, z1, 0.55), 0.2, 0.13, k2);
      // an der Wand
      g.hex8([m.at(u - 0.02, y0 - 0.05, o(-0.1)), m.at(w + 0.02, y1 - 0.05, o(-0.1)), m.at(w + 0.02, t, o(-0.1)), m.at(u - 0.02, t, o(-0.1)), m.at(u - 0.02, y0 - 0.05, o(vo + 0.05)), m.at(w + 0.02, y1 - 0.05, o(vo + 0.05)), m.at(w + 0.02, t, o(vo + 0.05)), m.at(u - 0.02, t, o(vo + 0.05))], k2);
    }
    if (da) this.art.push('blech');
  }
  // Traufe an Traufe: Rinne im Graben, an beiden Enden ein Speier
  graben(k, q) {
    const { g } = this,
      h = this.profil(k),
      m = k.S.m;
    if (Math.abs(oben(k.X) - oben(k.Y)) > 1) {
      const [L, H] = oben(k.X) < oben(k.Y) ? [k.X, k.Y] : [k.Y, k.X];
      this.blech(k, L, H, q);
      return;
    }
    this.rinne = true;
    this.art.push('graben');
    const a = k.u0 - 0.45,
      b = k.u1 + 0.45,
      n = Math.ceil((b - a) / 0.6),
      c = BLEI,
      yy = (u) => {
        const [p, s] = h(u);
        return Math.min(p > -1e8 ? p : 1e9, s > -1e8 ? s : 1e9);
      },
      mitte = [0.1, 0.3, 0.5, 0.7, 0.9].map((t) => yy(lerp(k.u0, k.u1, t))).sort((a, b) => a - b)[2] + 0.02,
      y = () => mitte;
    for (let i = 0; i < n; i++) {
      const u = lerp(a, b, i / n),
        w = lerp(a, b, (i + 1) / n),
        [s, t] = [y(u), y(w)];
      if (s > 1e8 || t > 1e8) continue;
      for (const e of [-1, 0, 1]) {
        const o0 = e * 0.1 - 0.06,
          d = e ? 0.06 : 0;
        g.hex8([m.at(u, s - 0.12, o0), m.at(w, t - 0.12, o0), m.at(w, t + 0.02 + (e < 0 ? d : 0), o0), m.at(u, s + 0.02 + (e < 0 ? d : 0), o0), m.at(u, s - 0.12, o0 + 0.16), m.at(w, t - 0.12, o0 + 0.16), m.at(w, t + 0.02 + (e > 0 ? d : 0), o0 + 0.16), m.at(u, s + 0.02 + (e > 0 ? d : 0), o0 + 0.16)], vary(q, c, 0.08));
      }
    }
    for (const [u, e] of [
      [k.u0, -1],
      [k.u1, 1],
    ]) {
      const s = y(u);
      if (s > 1e8) continue;
      g.mk = M.wood;
      g.beam({ at: (x, v, o) => m.at(x, v, o) }, u + e * 0.1, s - 0.06, u + e * 0.95, s - 0.2, 0.12, -0.15, 0.15, vary(q, this.a.tc, 0.1));
      g.mk = M.box;
    }
    // kleiner gemeinsamer Kamin über dem Graben
    if (q.is(0.4)) this.kamin(k, lerp(k.u0, k.u1, q.r(0.3, 0.7)), h, y((k.u0 + k.u1) / 2) + 1.3, q);
  }
  // Giebel stößt gegen ein Traufdach: Kehlbleche, wo sich die Dächer schneiden, sonst Blech an der Wand
  quer(k, L, E, q) {
    const { g } = this,
      f = L.f,
      [ex] = loc(L, E.f.x, E.f.z),
      s = ex > 0 ? 1 : -1,
      x0 = endX(L, s > 0 ? 0 : 1),
      c = BLEI,
      diff = (x, z) => {
        const p = f.p(s * x, 0, z),
          [a, b] = loc(E, p[0], p[2]);
        if (Math.abs(a) > endX(E, a > 0 ? 0 : 1) + E.ox) return null;
        const t = roofY(E, a, b),
          l = roofY(L, s * Math.min(x, x0), z);
        return l < -1e8 ? null : [t < -1e8 ? -1 : t - l, l, p];
      };
    let v = null,
      n = 0;
    const N = Math.ceil((2 * L.W) / 0.3);
    for (let i = 0; i <= N; i++) {
      const z = lerp(-L.W + 0.05, L.W - 0.05, i / N);
      let a = x0 - 0.5,
        b = null;
      const d0 = diff(a, z);
      if (d0 && d0[0] < 0)
        for (let x = a + 0.2; x < x0 + E.W * 1.1; x += 0.2) {
          const d = diff(x, z);
          if (!d) break;
          if (d[0] >= 0) {
            b = x;
            break;
          }
          a = x;
        }
      let p = null;
      if (b !== null) {
        for (let j = 0; j < 5; j++) (diff((a + b) / 2, z)?.[0] ?? -1) >= 0 ? (b = (a + b) / 2) : (a = (a + b) / 2);
        const d = diff(b, z);
        if (d) p = [d[2][0], d[1] + 0.1, d[2][2]];
      }
      if (p && v && hyp(p[0] - v[0], p[2] - v[2]) < 1.3) {
        // Strecke v..p als schmales Blech, quer dazu flach
        const l = hyp(p[0] - v[0], p[2] - v[2]) || 1,
          [nx, nz] = [(-(p[2] - v[2]) / l) * 0.17, ((p[0] - v[0]) / l) * 0.17],
          e = (p, o, y) => [p[0] + nx * o, p[1] + y + Math.abs(o) * 0.05, p[2] + nz * o],
          k2 = vary(q, c, 0.08);
        g.hex8([e(v, -1, -0.12), e(p, -1, -0.12), e(p, -1, 0.05), e(v, -1, 0.05), e(v, 1, -0.12), e(p, 1, -0.12), e(p, 1, 0.05), e(v, 1, 0.05)], k2);
        n++;
      }
      v = p;
    }
    if (n) this.art.push('kehle');
    this.blech(k, L, E, q);
    // First tiefer als die Traufe des Haupthauses: ein Zwerchhaus hebt den Flügel hinauf ins große Dach
    const r = L.y0 + L.ridge,
      t = oben(E);
    if (t > r - 0.45 && t - r < 2.1) {
      const w = Math.min(3, L.D * 0.72),
        b = r - (w / 2) * L.p - 0.45,
        a = t + 0.12,
        p = Math.min(1.35, (E.y0 + E.ridge - 0.3 - a) / (w / 2)),
        c = f.p(s * (x0 - 1.7), 0, 0),
        d = f.p(s * x0, 0, 0);
      if (p > 0.5) this.zwerch(c, [(c[0] - d[0]) / 1.7, (c[2] - d[2]) / 1.7], b, a - b, w, 1.7 + E.hd + 0.3, p, [E, L], q, r - b);
    }
  }
  // Welches Ende zeigt zur Schauseite? 0 = a, 1 = b
  schau(a, b) {
    const { A } = this,
      t = this.tueren.map((d) => hyp(d[0] - a[0], d[2] - a[2]) - hyp(d[0] - b[0], d[2] - b[2])),
      r = A.it.rot || 0;
    if (t.length && Math.abs(t[0]) > 1) return t[0] > 0 ? 1 : 0;
    return (b[0] - a[0]) * Math.sin(r) + (b[2] - a[2]) * Math.cos(r) > 0 ? 1 : 0;
  }
  // Giebelhaus quer im Dach: c = Mitte der Front, n = Blickrichtung, b = Fuß, h = Wandhöhe, w = breit, t = tief.
  // Was in den Häusern steckt, fällt weg, so entstehen echte Kehlen. sicht = so weit verdeckt ein Dach die Front
  zwerch(c, n, b, h, w, t, p, haus, q, sicht = 0) {
    const { g } = this,
      F = new Frame(c[0] - (n[0] * t) / 2, 0, c[2] - (n[1] * t) / 2, Math.atan2(-n[1], n[0])),
      st = { ...(q.is(0.5) ? this.a : this.o) },
      tief = sicht > 0.2,
      mat = tief ? q.p(['putz', 'holz', 'putz']) : st.mat === 'stein' ? 'putz' : st.mat;
    this.art.push('zwerch');
    g.cut = (x, y, z, yt) => haus.some((P) => solid(P, x, yt, z, 0, 0.05));
    wing(g, F, {
      L: t,
      D: w,
      n: 1,
      fh: h,
      y: b,
      st: { ...st, shut: q.is(0.6), box: q.is(0.7) },
      R: (...a) => this.R(41, ...a),
      ctx: { hit: () => false },
      mats: [mat],
      walls: [1, 1, 1, 0],
      bay: w,
      densf: (s) => (s === 1 ? 1 : 0),
      win: tief ? (m, u, i, s, r, h) => P.win(g, m, u, h - 1.2, 0.95, 0.95, r, { frame: st.tc, paint: st.pt, box: true }) : undefined,
      roof: { p, ov: 0.32, ox: 0.3, winr: 0 },
    });
    g.cut = null;
  }
  // Laube im Winkel: ein Pultdach auf Pfosten füllt die Innenecke
  laube(j, o, q) {
    return j.frei >= o.frei ? this.dachan(j, o, q) || this.dachan(o, j, q) : this.dachan(o, j, q) || this.dachan(j, o, q);
  }
  dachan(a, b, q) {
    const { g } = this,
      run = b.frei < 2.3 ? b.frei - 0.05 : q.r(1.5, 1.9),
      len = Math.min(a.frei - 0.15, q.r(2.5, 3.7));
    if (run < 0.7 || len < 1.6 || (b.frei > 2.3 && b.frei < run + 0.3)) return false;
    // kein Dach über ein Vordach, eine Tür gehört ins Freie
    for (const d of this.tueren) {
      const [x, z] = [d[0] - a.x, d[2] - a.z],
        u = x * a.tx + z * a.tz,
        v = x * a.nx + z * a.nz;
      if (u > -0.5 && u < len + 0.9 && v > -0.5 && v < run + 1) return false;
    }
    const m = this.karte(a),
      st = this.a,
      G = [0.2, 0.5, 1].flatMap((t) => [m.at(len * t, 0, run - 0.15), m.at(len * t, 0, 0.3)]).map((p) => this.h(p[0], p[2])),
      y = Math.max(...G);
    if (y - Math.min(...G) > 1 || Math.min(...G) < WL + 0.15) return false;
    // die Pfosten dürfen niemandem im Weg stehen
    const n = Math.max(1, Math.round(len / 1.7)),
      ps = [...Array(n + 1)].map((_, i) => lerp(0.12, len - 0.12, i / n)),
      W = this.W;
    for (const u of ps) {
      const p = m.at(u, 0, run - 0.15);
      if (W.pathNear(p[0], p[2], 0.05)) return false;
      for (const P of W.J.values()) if (P !== this.A && P !== this.O && hyp(P.f.x - p[0], P.f.z - p[2]) < 16 && grund(P, p[0], p[2], 0.2)) return false;
    }
    const stein = q.is(0.4),
      hoch = 2.62,
      ti = hoch - clamp(run * 0.42, 0.35, 0.7);
    lean(g, m, -0.05, len + 0.18, y + hoch, y + ti - 0.1, run + 0.18, st, q);
    g.mk = stein ? M.stone : M.wood;
    for (const u of ps) {
      const p = m.at(u, 0, run - 0.15),
        c = stein ? 0.17 : 0.09;
      g.hx(m, u - c - 0.05, u + c + 0.05, this.h(p[0], p[2]) - 0.4, y + 0.22, run - 0.2 - c, run - 0.1 + c, stoneC(q, st.lt, 0.5));
      g.hx(m, u - c, u + c, y + 0.2, y + ti - 0.16, run - 0.15 - c, run - 0.15 + c, stein ? stoneC(q, st.lt, 0.5) : vary(q, st.tc, 0.12));
      if (!stein) for (const e of [-1, 1]) if (u + e * 0.6 > 0 && u + e * 0.6 < len) g.beam(m, u + e * 0.06, y + ti - 0.8, u + e * 0.55, y + ti - 0.18, 0.11, run - 0.2, run - 0.1, vary(q, st.tc, 0.12));
    }
    g.mk = M.wood;
    g.hx(m, 0, len, y + ti - 0.2, y + ti, run - 0.24, run - 0.06, vary(q, st.tc, 0.1));
    for (let u = 0.3; u < len; u += 0.62) g.beam({ at: (a, b, c) => m.at(u + c, b, a) }, 0.05, y + hoch - 0.12, run + 0.12, y + ti - 0.12, 0.09, -0.05, 0.05, vary(q, st.tc, 0.12));
    g.mk = M.stone;
    // Plattenboden
    for (let u = 0.02; u < len - 0.1; u += 0.62) for (let v = 0.02; v < run - 0.1; v += 0.6) g.hx(m, u, Math.min(len, u + 0.6), y - 0.5, y + 0.05 + q() * 0.02, v, Math.min(run, v + 0.58), stoneC(q, st.lt, 0.5));
    g.mk = M.box;
    P.lantern(g, { at: (u, v, d) => m.at(u, y + v, d + run - 0.1) }, ps.at(-1), 1.35, q);
    if (q.is(0.6)) creeper(g, { at: (u, v, d) => m.at(u, y + v, d + run - 0.1) }, ps.at(-1), 0.3, () => ti, q);
    const nn = [a.nx, a.nz],
      an = (u, v) => [m.at(u, 0, v)].map((p) => [p[0], p[2]])[0];
    this.stell(...an(0.95, 0.4), nn, 0.5, (f) => mini.bench(g, f, q));
    if (len > 2.6) this.stell(...an(len - 0.55, 0.42), nn, 0.3, (f) => q.p([mini.barrel, mini.crate, mini.pot])(g, f, q));
    this.art.push('laube');
    return true;
  }
  // Kleiner ummauerter Hof mit Pforte
  hof(j, o, q, ab = 0) {
    const { g } = this,
      s = Math.min(3.4 + ab * 0.4, j.frei - 0.2),
      t = Math.min(3.4 + ab * 0.4, o.frei - 0.2),
      at = (a, b) => [j.x + j.tx * a + o.tx * b, j.z + j.tz * a + o.tz * b],
      K = [at(s, 0), at(s, t), at(0, t)];
    for (const [p, r] of [[K[0], K[1]], [K[1], K[2]]])
      for (const u of [0.25, 0.5, 0.75, 1]) {
        const [x, z] = [lerp(p[0], r[0], u), lerp(p[1], r[1], u)];
        if (this.W.pathNear(x, z, 0.2) || this.h(x, z) < WL + 0.2) return false;
        for (const P of this.W.J.values()) if (P !== this.A && P !== this.O && hyp(P.f.x - x, P.f.z - z) < 16 && grund(P, x, z, 0.3)) return false;
      }
    const st = { ...this.a, rk: this.a.rk },
      btw = this.W.btw,
      tor = q.i(2),
      karte = (p, r) => {
        const L = hyp(r[0] - p[0], r[1] - p[1]),
          [dx, dz] = [(r[0] - p[0]) / L, (r[1] - p[1]) / L],
          // außen ist weg von der Ecke
          e = (p[0] - j.x + r[0] - j.x) * -dz + (p[1] - j.z + r[1] - j.z) * dx > 0 ? 1 : -1,
          y = [0, 0.25, 0.5, 0.75, 1].map((u) => this.h(lerp(p[0], r[0], u), lerp(p[1], r[1], u)));
        return { L, at: (u, v, w) => [p[0] + dx * u - dz * e * w, lerp(y[0], y[4], clamp(u / L)) + v, p[1] + dz * u + dx * e * w] };
      };
    [karte(K[0], K[1]), karte(K[1], K[2])].forEach((m, i) => {
      const r = this.R(61, i);
      if (i === tor) btw.wall(g, m, m.L / 2, st, r, 1.7);
      else btw.wall(g, { L: Math.min(m.L, 1.49), at: m.at }, 0.7, st, r, 1.6), m.L > 1.5 && btw.wall(g, { L: Math.min(1.49, m.L - 1.49), at: (u, v, o) => m.at(u + 1.49, v, o) }, 0.7, st, r, 1.6), m.L > 2.98 && btw.wall(g, { L: m.L - 2.98, at: (u, v, o) => m.at(u + 2.98, v, o) }, 0.2, st, r, 1.6);
    });
    this.stell(...at(s * 0.5, 0.42), [j.nx, j.nz], 0.55, (f) => mini.bench(g, f, q));
    this.stell(...at(s - 0.7, t - 0.7), [j.nx, j.nz], 0.45, (f) => mini.bush(g, f, q));
    this.stell(...at(0.5, t * 0.6), [o.nx, o.nz], 0.33, (f) => mini.barrel(g, f, q));
    this.art.push('hof');
    return true;
  }
  // Runder Treppenturm in der Ecke zwischen zwei Häusern
  turm(T) {
    const { g } = this,
      q = this.R(5),
      s = T.eck[q.i(2)].s,
      st = stoffe({ s }, { s }),
      f = new Frame(T.f.x, T.y0, T.f.z, 0),
      r = T.r,
      H = T.eave,
      hoch = H > 3.4,
      lo = Math.min(...[0, 1, 2, 3].map((i) => this.h(f.x + Math.sin(i * 1.571) * r, f.z + Math.cos(i * 1.571) * r))) - T.y0 - 0.5,
      kopf = hoch && q.is(0.45) ? H - q.r(1.5, 1.9) : H,
      m = roundMapY(f, r, H);
    this.art.push(hoch ? 'turm' : 'ofen');
    // freie Richtung: weg von beiden Häusern
    let best = null;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      let d = 0;
      for (let k = -3; k <= 3; k++) {
        const b = a + k * 0.16,
          x = f.x + Math.sin(b) * (r + 0.35),
          z = f.z + Math.cos(b) * (r + 0.35);
        if (!T.eck.some((P) => grund(P, x, z, 0.1))) d += 4 - Math.abs(k);
      }
      const x = f.x + Math.sin(a) * (r + 0.8),
        z = f.z + Math.cos(a) * (r + 0.8);
      if (!this.platz(x, z, 0.3)) d -= 3;
      d += q() * 0.5;
      if (!best || d > best.d) best = { d, a };
    }
    this.ort.push({ x: f.x + Math.sin(best.a) * r, y: T.y0, z: f.z + Math.cos(best.a) * r, nx: Math.sin(best.a), nz: Math.cos(best.a) });
    const frei = (a, y) => !T.eck.some((P) => solid(P, f.x + Math.sin(a) * (r + 0.2), T.y0 + y, f.z + Math.cos(a) * (r + 0.2), 0.25, -0.2));
    P.masonry(g, m, m.L, lo, kopf, st.zi ? st.bc : st.sc, q, { t: 0.3, row: 0.32, len: 0.5, seg: 0.8 });
    g.mk = M.stone;
    for (const y of [0.35, ...(hoch ? [2.6] : [])]) for (let i = 0; i < 12; i++) g.hx(m, (m.L * i) / 12, (m.L * (i + 1)) / 12, y - 0.1, y + 0.06, -0.1, 0.12, stoneC(q, st.lt, 0.5));
    g.mk = M.box;
    const wand = { ...wallMap(new Frame(f.x + Math.sin(best.a) * (r - 0.06), T.y0, f.z + Math.cos(best.a) * (r - 0.06), best.a), -1, 0, 1, 0), L: 2 };
    if (best.d > 11) {
      P.door(g, wand, 1, q, { w: 0.78, h: 1.85, paint: st.pt, frame: st.tc, stoneC: st.lt, arch: true });
      this.voll.push([f.x + Math.sin(best.a) * (r + 0.6), f.z + Math.cos(best.a) * (r + 0.6), 0.6]);
      if (q.is(0.7)) P.lantern(g, wand, 1.72, 1.7, q);
    }
    // Fensterchen steigen mit der Treppe
    const fen = (a, y, w = 0.32, h = 0.62) => {
      if (!frei(a, y + h / 2)) return;
      const F = wallMap(new Frame(f.x + Math.sin(a) * (r - 0.02), T.y0, f.z + Math.cos(a) * (r - 0.02), a), -1, 0, 1, 0);
      P.win(g, F, 1, y, w, h, q, { kind: 'arch', frame: st.lt });
    };
    if (hoch) for (let i = 0, a = best.a - 0.5; i < 5; i++, a += 0.75) fen(i % 2 ? a : a + Math.PI, 2.75 + i * 0.62 > kopf - 0.9 ? 99 : 2.75 + i * 0.62);
    if (hoch) for (let y = 2.9; y < kopf - 0.8; y += 1.5) fen(best.a, y);
    if (kopf < H) {
      // Kopf aus Fachwerk, ringsum etwas vor
      const R = r + 0.2,
        n = 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + best.a - Math.PI / n,
          b = a + (Math.PI * 2) / n,
          p = (t) => [f.x + Math.sin(t) * R, f.z + Math.cos(t) * R],
          [x0, z0] = p(a),
          [x1, z1] = p(b),
          F = wallMap(new Frame(0, T.y0, 0, 0), x0, z0, x1, z1),
          c = () => vary(q, st.tc, 0.12);
        g.mk = M.putz;
        g.hx(F, 0, F.L, kopf, H, -0.12, 0, st.pc);
        g.mk = M.wood;
        for (const u of [0, F.L]) g.hx(F, u - 0.08, u + 0.08, kopf - 0.05, H, -0.1, 0.06, c());
        for (const v of [kopf, H - 0.14]) g.hx(F, -0.04, F.L + 0.04, v - 0.06, v + 0.12, -0.1, 0.08, c());
        g.mk = M.box;
        if (frei((a + b) / 2, H - 0.7)) i % 2 ? P.win(g, F, F.L / 2, kopf + 0.5, 0.46, 0.7, q, { frame: st.tc }) : g.beam(F, 0.1, kopf + 0.1, F.L - 0.1, H - 0.2, 0.11, -0.05, 0.045, st.tc);
        // Knagge
        g.hq(F, -0.05, 0.09, -0.05, 0.09, kopf - 0.5, kopf - 0.05, -0.25, -0.16, c(), 0, 0.04);
      }
    }
    const R = (kopf < H ? r + 0.2 : r) + 0.38;
    P.coneRoof(g, f, H - 0.05, R, hoch ? q.r(2.9, 3.7) : 1.25, st.rk, st.rc, q, { flag: hoch && q.is(0.35) ? st.pt : null });
    if (!hoch) {
      const a = best.a + 1.9;
      P.chimney(g, f, Math.sin(a) * 0.5, H, Math.cos(a) * 0.5, 1.5, q, st.sc);
      const b = best.a - 0.85;
      this.stell(f.x + Math.sin(b) * (r + 0.5), f.z + Math.cos(b) * (r + 0.5), [Math.sin(b), Math.cos(b)], 0.4, (F) => mini.logs(g, F, q));
    } else if (q.is(0.5)) {
      const b = best.a + 0.85;
      this.stell(f.x + Math.sin(b) * (r + 0.42), f.z + Math.cos(b) * (r + 0.42), [Math.sin(b), Math.cos(b)], 0.28, (F) => q.p([mini.pot, mini.barrel])(g, F, q));
    }
  }
}
const roundMapY = (f, r, H) => ({
  L: Math.PI * 2 * r,
  round: 1,
  at: (u, v, o) => f.p(Math.sin(u / r) * (r + o), v, Math.cos(u / r) * (r + o)),
  H,
});
