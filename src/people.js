// Leute: jeder hat Kleidung, Beruf und Tageslauf, sucht sich Aufgaben im Dorf und läuft über Wege und freie Wiese dorthin.
import { Frame } from './geo.js';
import { U, WL } from './shade.js';
import { rng, lerp, clamp, TAU, hyp, FOOT, inside, local, sample } from './util.js';
import { STUFE, FACH, MEHR } from './mass.js';
import { figure, BONES, OUTFITS, Props, Q, QN, stand, gait, pose, HAND } from './figure.js';
import { cc, NN } from './nav.js';
import { mini } from './props.js';
// Bänke, Tische und Abgestelltes melden, wo sie stehen: dort kann man sitzen oder muss herum
let table = null;
for (const [k, r] of [
  ['barrel', 0.45],
  ['crate', 0.5],
  ['logs', 0.9],
  ['hay', 0.95],
  ['sack', 0.4],
]) {
  const f0 = mini[k];
  mini[k] = (g, f, ...a) => {
    if (g.out) (g.out.obst ??= []).push([f.x, f.z, r, f.y]);
    return f0(g, f, ...a);
  };
}
const t0 = mini.table,
  b0 = mini.bench;
mini.table = (g, f, r) => {
  table = f;
  if (g.out) (g.out.obst ??= []).push([f.x, f.z, 1.05, f.y]);
  t0(g, f, r);
  table = null;
};
mini.bench = (g, f, r) => {
  if (g.out)
    for (const e of [-0.37, 0.37]) {
      const p = f.p(e, 0.48, 0),
        t = table;
      (g.out.seats ??= []).push({ x: p[0], y: p[1], z: p[2], a: t ? Math.atan2(t.x - f.x, t.z - f.z) : f.r, t: !!t });
    }
  b0(g, f, r);
};
const wrap = (d) => {
    d %= TAU;
    return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d;
  },
  wob = (t, a, b, o) => Math.sin(t * a + o) * 0.62 + Math.sin(t * b + o * 2.7) * 0.38,
  pick = (l) => l[(Math.random() * l.length) | 0],
  rr = (a, b) => a + Math.random() * (b - a),
  h1 = (n) => {
    const s = Math.sin(n * 127.1) * 43758.5453;
    return s - Math.floor(s);
  };
const CAST = [
  ...'bauer magd hemd kleid bauer kind kind alt wache moench herr dame schmied gaukler hemd magd kleid bauer kind kind'.split(' '),
];
// was wem wie sehr liegt, tagsüber
const LIKE = {
  bauer: { feld: 9, holz: 1.5, brunnen: 1, karre: 2, markt: 1, chat: 1 },
  magd: { feld: 3, brunnen: 4, markt: 3, fegen: 3, chat: 2 },
  hemd: { holz: 4, feld: 3, karre: 3, chat: 1.5, markt: 1, angeln: 1 },
  kleid: { markt: 4, brunnen: 2, chat: 3, fegen: 1.5, bummel: 1.5, bruecke: 1 },
  moench: { beten: 5, lesen: 4, chat: 2, brunnen: 1, bummel: 1 },
  herr: { markt: 2, bummel: 3, chat: 4, bruecke: 2, bank: 1 },
  dame: { markt: 3, bummel: 3, chat: 4, bruecke: 2 },
  wache: { posten: 6, runde: 3, chat: 1 },
  alt: { bank: 5, chat: 4, angeln: 3, bummel: 2, beten: 1 },
  schmied: { holz: 5, karre: 2, brunnen: 1, chat: 1.5 },
  gaukler: { spielmann: 8, bummel: 1, chat: 1 },
  kind: { spiel: 9, reifen: 1.5, bruecke: 0.7, brunnen: 0.5 },
};
const EVE = { tisch: 9, feuer: 8, chat: 3.5, bummel: 1.5, bruecke: 1, bank: 2 };
const naechster = (l, s, at) => l.reduce((b, p) => (!b || hyp(at(p).x - s.x, at(p).z - s.z) < hyp(at(b).x - s.x, at(b).z - s.z) ? p : b), null);
const WEIT = 45, // auf großen Karten sucht man sich etwas in diesem Umkreis
  VIELE = 54 + 26 * STUFE; // so viele sind höchstens unterwegs, zum Fest noch ein paar mehr
export class People {
  constructor(C, W, nav, n = VIELE + 8) {
    this.C = C;
    this.W = W;
    this.nav = nav;
    this.pool = [];
    for (let i = 0; i < n; i++) {
      const kind = i < CAST.length ? CAST[i] : pick(OUTFITS.slice(0, 11)),
        f = figure(i * 37 + 11, kind);
      this.pool.push(this.mk(f, kind, C.add(f.g, BONES)));
    }
    // Kutscher und Ruderer sitzen fest auf ihrem Platz
    this.crew = [...Array(8 + 4 * STUFE)].map((_, i) => {
      const k = ['bauer', 'hemd', 'alt', 'herr', 'hemd', 'bauer', 'alt', 'magd'][i % 8],
        f = figure(i * 53 + 900, k);
      return this.mk(f, k, C.add(f.g, BONES));
    });
    this.props = new Props(C);
    this.L = [];
    this.spots = [];
    this.doors = [];
    this.games = [];
    this.glow = [];
    this.h = -1;
    this.fest = null;
    this.want = 0;
  }
  mk(f, kind, b) {
    f.g = null;
    return {
      ...f,
      kind,
      b,
      x: 0,
      y: 0,
      z: 0,
      a: 0,
      q: stand(new Float32Array(QN)),
      tq: stand(new Float32Array(QN)),
      ph: Math.random(),
      o: Math.random() * 60,
      mix: 9,
      v: (f.kid ? 1.15 : f.old ? 0.72 : rr(0.95, 1.3)) * 1.0,
      sw: rr(0.75, 1.25),
      wake: rr(5.4, 7.6) + (f.kid ? 0.9 : 0),
      bed: f.kid ? rr(19.2, 20.4) : rr(20.6, 23.2),
      st: 'neu',
      side: rr(0.25, 0.6),
      inv: [],
    };
  }
  // ---------- Plätze sammeln ----------
  build() {
    const { W, nav } = this,
      H = W.T,
      S = [],
      old = new Map(this.spots.map((s) => [s.id, s]));
    const add = (id, k, x, z, a, o = {}) => {
      const e = o.e ? nav.near(o.e[0], o.e[1], 3) : nav.near(x, z, o.R || 3);
      if (!e || (o.e && hyp(e[0] - o.e[0], e[1] - o.e[1]) > 1.1) || nav.csize[nav.comp[e[2]]] < 60) return null;
      if (nav.road?.[nav.k(x, z)] && k !== 'stand') return null;
      const s = { id, k, x, z, a, e, u: null, ...o };
      s.e = e;
      S.push(s);
      return s;
    };
    this.doors = [];
    for (const it of W.all) {
      const m = W.M.get(it.id);
      if (!m) continue;
      const f = new Frame(it.x, 0, it.z, it.rot || 0),
        o = m.out;
      if (o?.door && FOOT[it.t]) {
        const [x, y, z] = o.door,
          [lx, lz] = local(it, x, z);
        let nx, nz;
        if (it.r) {
          nx = -lx;
          nz = -lz;
        } else if (Math.abs(lx) - it.w / 2 > Math.abs(lz) - it.d / 2) {
          nx = -Math.sign(lx);
          nz = 0;
        } else {
          nx = 0;
          nz = -Math.sign(lz);
        }
        const l = hyp(nx, nz) || 1,
          v = f.p(nx / l, 0, nz / l),
          e = nav.near(x, z, 3);
        if (e && hyp(e[0] - x, e[1] - z) < 1.6 && nav.csize[nav.comp[e[2]]] > 60 && Math.abs(H.h(x, z) - y) < 1.6) {
          this.doors.push({ x, y, z, nx: v[0] - f.x, nz: v[2] - f.z, e, t: it.t });
          const dx = v[0] - f.x,
            dz = v[2] - f.z,
            r = rng(it.seed, 71);
          if (it.t === 'house') {
            if (r.is(0.4)) add(it.id + 'f', 'fegen', x - dx * 0.5 + dz * 0.5, z - dz * 0.5 - dx * 0.5, Math.atan2(dz, -dx) + r.r(-0.5, 0.5));
            if (r.is(0.35)) {
              for (const q of [2.6, -2.6, 3.4, -3.4]) {
                const X = x + dz * q,
                  Zz = z - dx * q;
                if (nav.d[nav.k(X, Zz)] >= 5 && nav.pi[nav.k(X, Zz)] < 0) {
                  add(it.id + 'h', 'holz', X, Zz, Math.atan2(-dx, -dz) + r.r(-0.6, 0.6));
                  break;
                }
              }
            }
          } else if (it.t === 'keep') for (const e of [-1, 1]) add(it.id + 'w' + e, 'posten', x + dz * e * 1.25, z - dx * e * 1.25, Math.atan2(-dx, -dz));
        }
      }
      (o?.seats || []).forEach((s, i) => {
        const fx = Math.sin(s.a),
          fz = Math.cos(s.a);
        add(it.id + 's' + i, s.t ? 'tisch' : 'bank', s.x, s.z, s.a, { y: s.y, e: s.t ? [s.x - fx * 0.75, s.z - fz * 0.75] : [s.x + fx * 0.8, s.z + fz * 0.8] });
      });
      // Arbeit am Hafen: Stände, Angler, Bootsbauer
      (o?.platz || []).forEach((s, i) => add(it.id + 'p' + i, s.k, s.x, s.z, s.a, { e: s.e }));
      if (it.t === 'deco') {
        const P = (x, z) => {
          const p = f.p(x, 0, z);
          return [p[0], p[2]];
        };
        if (it.k === 'stall') {
          add(it.id + 'v', 'stand', ...P(rng(it.seed, 4).r(-0.5, 0.5), -0.2), f.r, { e: P(0, -1.9) });
          [-0.8, 0.05, 0.85].forEach((u, i) => add(it.id + 'k' + i, 'markt', ...P(u, 1.72 + (i % 2) * 0.12), f.r + Math.PI + (1 - i) * 0.15, { e: P(u, 2) }));
        } else if (it.k === 'well') for (const e of [-1, 1]) add(it.id + 'b' + e, 'brunnen', ...P(0.1, e * 1.52), f.r + (e > 0 ? Math.PI : 0), { e: P(0, e * 2) });
        else if (it.k === 'fountain')
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * TAU + it.seed;
            add(it.id + 'b' + i, 'brunnen', it.x + Math.sin(a) * 2.62, it.z + Math.cos(a) * 2.62, a + Math.PI, { e: [it.x + Math.sin(a) * 2.9, it.z + Math.cos(a) * 2.9], fl: 1 });
          }
        else if (it.k === 'fire')
          [0.5, 2.4, 4.4].forEach((a, i) => {
            for (const u of [-0.32, 0.32]) {
              const q = f.sub(0, 0, 0, a),
                p = q.p(u, 0, 1.5),
                e = q.p(u, 0, 2.3);
              add(it.id + 'l' + i + u, 'feuer', p[0], p[2], q.r + Math.PI, { y: H.h(it.x, it.z) + 0.39, e: [e[0], e[2]], fi: it });
            }
          });
        else if (it.k === 'shrine') add(it.id + 'g', 'beten', ...P(0, 1.35), f.r + Math.PI);
      }
    }
    for (const { it, gates } of nav.fields) {
      const f = new Frame(it.x, 0, it.z, it.rot || 0),
        n = clamp(Math.round((it.w * it.d) / 22), 1, 4);
      if (!gates.some((g) => nav.free(g.b[0], g.b[2]) || nav.near(g.b[0], g.b[2], 2))) continue;
      for (let i = 0; i < n; i++) {
        const r = rng(it.seed, i, 5),
          p = f.p(r.r(-0.4, 0.4) * (it.w - 1), 0, r.r(-0.4, 0.4) * (it.d - 1));
        add(it.id + 'a' + i, 'feld', p[0], p[2], r.r(0, TAU), { it, R: 2 });
      }
    }
    // Plätze zum Reden, Brückengeländer, Angelstellen
    const wide = [];
    W.paths.forEach((p, pi) => {
      p.pts.forEach((s, i) => {
        if (i % 5 === 2 && p.w >= 1.9 && !nav.brk[pi][i]) {
          for (const e of [0, 1, -1]) {
            const o = e * (p.w / 2 + 0.4),
              x = s.x - s.tz * o,
              z = s.z + s.tx * o,
              k = nav.k(x, z);
            if (nav.d[k] >= 6 && !nav.road?.[k] && hyp(x, z) < 45 + MEHR) wide.push([x, z, s]);
          }
        }
      });
      for (const [a, b] of p.pts.br || [])
        for (let i = a + 5, e = 1; i < b - 4; i += 3, e = -e) {
          const s = p.pts[i],
            o = e * (p.w / 2 - 0.36);
          if (p.w >= 1.9) add(p.id + 'r' + i, 'bruecke', s.x - s.tz * o, s.z + s.tx * o, Math.atan2(-s.tz * e, s.tx * e), { h: p.w < 1.7 ? 1 : 0.78 });
        }
    });
    const R = rng(W.items.length, 9);
    for (let i = 0, n = 0; i < 60 * FACH && n < 9 + 8 * STUFE && wide.length; i++) {
      const c = R.p(wide);
      if (S.some((s) => s.k !== 'markt' && hyp(s.x - c[0], s.z - c[1]) < (s.k === 'chat' ? 7 : 1.6))) continue;
      const m = 2 + R.i(3),
        a0 = R() * TAU,
        G = [];
      for (let j = 0; j < m; j++) {
        const a = a0 + (j / m) * TAU + R.r(-0.25, 0.25),
          D = 0.48 + m * 0.06,
          s = add('c' + n + '-' + j + (c[0] | 0), 'chat', c[0] + Math.sin(a) * D, c[1] + Math.cos(a) * D, a + Math.PI, { G });
        if (s) G.push(s);
      }
      n++;
    }
    for (let i = 0, n = 0; i < 500 * FACH * FACH && n < 5 + 5 * STUFE; i++) {
      const x = rr(-50 - MEHR, 50 + MEHR),
        z = rr(-50 - MEHR, 50 + MEHR),
        k = nav.k(x, z);
      if (nav.wd[k] < 3 || nav.wd[k] > 5) continue;
      const e = nav.near(x, z, 4);
      if (!e || nav.pi[e[2]] >= 0) continue;
      const a = Math.atan2(x - e[0], z - e[1]);
      if (S.some((s) => s.k === 'angeln' && hyp(s.x - e[0], s.z - e[1]) < 12)) continue;
      if (H.h(e[0] + Math.sin(a) * 2.6, e[1] + Math.cos(a) * 2.6) < WL - 0.3 && add('an' + n + (x | 0), 'angeln', e[0], e[1], a)) n++;
    }
    // Spielwiesen
    this.games = [];
    for (let i = 0; i < 90 * FACH && this.games.length < 3 * FACH; i++) {
      const c = this.doors.length ? pick(this.doors) : null;
      if (!c) break;
      const a = Math.random() * TAU,
        x = c.x + Math.sin(a) * rr(3, 10),
        z = c.z + Math.cos(a) * rr(3, 10);
      let ok = 0;
      for (let j = 0; j < 12; j++) {
        const k = nav.k(x + Math.sin(j) * 2.6, z + Math.cos(j) * 2.6);
        ok += nav.d[k] > 3 && !nav.road?.[k];
      }
      const e = nav.near(x, z, 1);
      if (ok < 9 || !e || nav.csize[nav.comp[e[2]]] < 200 || this.games.some((g) => hyp(g.x - x, g.z - z) < 14)) continue;
      this.games.push({ x, z, R: 4.6, kids: [], it: null, k: this.games.length % 2 ? 'ball' : 'fangen', t: 0, ball: null });
    }
    this.wander = [];
    // auf Plätzen trifft man sich
    for (const q of W.items)
      if (q.t === 'platz') for (let i = 0; i < q.r * 2; i++) {
        const e = nav.near(q.x + rr(-0.7, 0.7) * q.r, q.z + rr(-0.7, 0.7) * q.r, 2);
        if (e) this.wander.push(e);
      }
    W.paths.forEach((p) => p.pts.forEach((s, i) => i % 6 === 3 && nav.free(s.x, s.z) && hyp(s.x, s.z) < 52 + MEHR && this.wander.push([s.x, s.z])));
    if (!this.wander.length) for (const d of this.doors) for (let i = 0; i < 4; i++) {
      const e = nav.near(d.x + rr(-9, 9), d.z + rr(-9, 9), 3);
      if (e) this.wander.push(e);
    }
    this.spots = S;
    this.by = {};
    for (const s of S) (this.by[s.k] ??= []).push(s);
    // Wer schon an einem Platz war, der noch da ist, macht weiter
    for (const p of this.L) {
      const s = p.sp && S.find((s) => s.id === p.sp.id && !s.u && hyp(s.x - p.sp.x, s.z - p.sp.z) < 0.3);
      if (s) {
        s.u = p;
        p.sp = s;
      } else if (p.sp && !p.sp.fest) this.free(p);
      if (p.game) {
        p.game = null;
        p.st = 'neu';
      }
      if (p.st === 'geh' || p.st === 'such') {
        const s2 = p.sp;
        p.path = null;
        p.st = 'neu';
        if (s2) this.go(p, s2);
      }
      if (p.st !== 'heim' && p.st !== 'tuer' && !(p.st === 'tu' && p.sp) && !nav.free(p.x, p.z)) {
        const e = nav.near(p.x, p.z, 14);
        if (e) {
          p.x = e[0];
          p.z = e[1];
        } else p.st = 'neu';
      }
      if (p.home && !this.doors.includes(p.home)) {
        p.home = this.doors.reduce((b, d) => (!b || hyp(d.x - p.home.x, d.z - p.home.z) < hyp(b.x - p.home.x, b.z - p.home.z) ? d : b), null);
        if (p.st === 'tuer') p.st = p.st2 = 'neu';
      }
    }
    const homes = this.doors.length;
    this.want = !homes ? 0 : Math.min(this.pool.length, Math.round(homes * 1.6 + 3));
    this.traders();
  }
  traders() {
    const st = this.by.stand || [];
    for (const p of this.L) if (p.job && !st.includes(p.job)) p.job = st.find((s) => s.id === p.job.id) || null;
    for (const s of st)
      if (!this.L.some((p) => p.job === s)) {
        const kann = (p) => !p.job && !p.kid && !['wache', 'moench', 'gaukler'].includes(p.kind),
          p = STUFE ? naechster(this.L.filter((p) => kann(p) && p.home), s, (p) => p.home) : this.L.find(kann);
        if (p) p.job = s;
      }
  }
  // Auf großen Karten: was in der Nähe von p liegt, sonst alles
  nah(l, p) {
    if (!STUFE || !l) return l;
    const n = l.filter((s) => hyp(s.x - p.x, s.z - p.z) < WEIT);
    return n.length ? n : l;
  }
  // Ziel zum Schlendern
  bummeln(p) {
    const W = this.wander;
    if (STUFE)
      for (let i = 0; i < 40; i++) {
        const w = pick(W);
        if (hyp(w[0] - p.x, w[1] - p.z) < WEIT) return w;
      }
    return pick(W);
  }
  free(p) {
    if (p.sp) {
      if (p.sp.u === p) p.sp.u = null;
      p.sp = null;
    }
    if (p.game) {
      p.game.kids = p.game.kids.filter((k) => k !== p);
      if (p.game.it === p) p.game.it = null;
      p.game = null;
    }
  }
  // Die Brücke unter den Füßen ist weg: mit einem Satz ans Ufer
  runter() {
    for (const p of this.L) {
      if (p.st === 'heim' || p.st === 'tuer' || !this.nav.fehlt(p.x, p.z)) continue;
      const e = this.nav.near(p.x, p.z, 60);
      this.free(p);
      this.drop(p);
      p.path = null;
      p.moving = 0;
      p.st = 'neu';
      if (!e) continue;
      const y = this.nav.y(e[0], e[1]);
      p.satz = { x: p.x - e[0], y: p.y - y, z: p.z - e[1], u: 0, T: 0.45 + hyp(p.x - e[0], p.z - e[1]) * 0.05 };
      p.x = e[0];
      p.z = e[1];
      p.y = y;
    }
  }
  drop(p) {
    for (const i of p.inv) this.props.give(i);
    p.inv.length = 0;
    p.carry = null;
  }
  // genau ein Ding in der Hand; Laterne extra
  hold(p, k) {
    if (p.carry?.k === k) return p.carry;
    this.drop(p);
    if (!k) return null;
    const i = this.props.take(k, p);
    if (i) {
      p.inv.push(i);
      p.carry = i;
    }
    return i;
  }
  gone(p) {
    this.free(p);
    this.drop(p);
    this.C.hide(p.b, BONES);
  }
  // ---------- Entscheiden ----------
  asleep(p, h) {
    if (this.fest) return false;
    if (p.watch) return false;
    const w = p.wake + this.wet * 0.8,
      b = p.bed - this.wet * (p.kid ? 3 : 1.5) - this.cold * 0.8;
    return h < w || h > b;
  }
  choose(p) {
    const h = this.h,
      eve = h > 17.6 || h < 4;
    if (this.asleep(p, h) || (this.wet > 0.5 && Math.random() < 0.55 && !p.watch && !this.fest)) return { k: 'heim' };
    // zum Fest gehen alle, die nicht am anderen Ende der Karte wohnen
    if (this.fest && (!STUFE || hyp(this.fest.c.x - p.x, this.fest.c.z - p.z) < 90)) {
      const l = this.fest.spots.filter((s) => !s.u && (s.kid === undefined || s.kid === p.kid));
      if (l.length && Math.random() < (p.kid ? 0.6 : 0.95)) {
        let b = l[0];
        const v = (s) => s.pr * 20 - hyp((s.e || [s.x])[0] - p.x, (s.e || [0, s.z])[1] - p.z);
        for (const s of l) if (v(s) > v(b)) b = s;
        return b;
      }
    } else if (!this.fest && p.job && h > 7.4 && h < 18.6 && !p.job.u) return p.job;
    if (p.watch && (h > 20 || h < 6)) return { k: 'runde' };
    const L = this.fest ? { chat: 4, bummel: 3, tisch: 5, feuer: 2, spiel: p.kid ? 9 : 0, spielmann: p.kind === 'gaukler' ? 6 : 0 } : eve ? { ...EVE, ...(p.kid ? { spiel: h < 20 ? 5 : 0, tisch: 1 } : {}), ...(p.kind === 'gaukler' ? { spielmann: 5 } : {}), ...(p.kind === 'wache' ? { posten: 5, runde: 6 } : {}) } : LIKE[p.kind] || LIKE.kleid,
      noon = h > 11.7 && h < 13.2,
      c = [];
    let sum = 0;
    const put = (k, w, s) => {
      if (w > 0) {
        sum += w;
        c.push([sum, s || { k }]);
      }
    };
    for (const k in L) {
      let w = L[k];
      if (k === 'feld' && (this.cold > 0.5 || this.wet > 0.4)) w = 0;
      if (this.wet > 0.4 && (k === 'tisch' || k === 'feuer' || k === 'spiel' || k === 'angeln')) w *= 0.1;
      if (k === 'bummel' || k === 'runde' || k === 'lesen' || k === 'karre' || k === 'reifen') {
        if (this.wander.length) put(k, w);
      } else if (k === 'spiel') {
        const g = this.games.filter((g) => g.kids.length < (g.k === 'ball' ? 3 : 6) && (!STUFE || hyp(g.x - p.x, g.z - p.z) < 70));
        if (g.length) put(k, w, { k: 'spiel', g: g.reduce((a, b) => (hyp(a.x - p.x, a.z - p.z) < hyp(b.x - p.x, b.z - p.z) ? a : b)) });
      } else if (k === 'spielmann') {
        if (this.by.chat) put(k, w);
      } else {
        const l = this.nah(this.by[k]?.filter((s) => !s.u), p);
        if (l?.length) {
          // zum Reden dorthin, wo schon jemand steht
          let s = pick(l);
          for (let i = 0; i < 4; i++) {
            const q = pick(l),
              v = (s) => hyp(s.x - p.x, s.z - p.z) - (s.G ? s.G.filter((e) => e.u).length * 16 : 0);
            if (v(q) < v(s)) s = q;
          }
          put(k, w, s);
        }
      }
    }
    if (noon) for (const s of this.nah((this.by.tisch || []).filter((s) => !s.u), p).slice(0, 3)) put('tisch', 2.5, s);
    if (!sum) return this.wander.length ? { k: 'bummel' } : { k: 'heim' };
    const x = Math.random() * sum;
    return c.find((e) => e[0] >= x)[1];
  }
  next(p, at) {
    this.free(p);
    const s = this.choose(p);
    if (s.k === 'heim') {
      if (!p.home) return;
      s.home = p.home;
      s.e = p.home.e;
      s.x = p.home.e[0];
      s.z = p.home.e[1];
    } else if (s.k === 'spiel') {
      const e = this.nav.near(s.g.x + rr(-1.5, 1.5), s.g.z + rr(-1.5, 1.5), 3);
      if (!e) return;
      p.game = s.g;
      s.g.kids.push(p);
      s.e = e;
      s.x = e[0];
      s.z = e[1];
    } else if (s.k === 'spielmann') {
      const c = pick(this.nah(this.by.chat, p)),
        e = this.nav.near(c.x + rr(-2, 2), c.z + rr(-2, 2), 3);
      if (!e) return;
      s.e = e;
      s.x = e[0];
      s.z = e[1];
      s.a = Math.atan2(-e[0], -e[1]);
    } else if (!s.id) {
      let w = this.bummeln(p);
      for (let i = 0; i < 5 && hyp(w[0] - p.x, w[1] - p.z) < 9; i++) w = this.bummeln(p);
      s.e = this.nav.near(w[0], w[1], 2) || [p.x, p.z];
      s.x = s.e[0];
      s.z = s.e[1];
    }
    if (s.id) s.u = p;
    p.sp = s;
    if (at) this.put(p, s);
    else this.go(p, s);
  }
  // sofort an den Platz stellen
  put(p, s) {
    p.path = null;
    p.fresh = 0;
    p.sw0 = Math.random();
    if (s.k === 'heim') {
      p.st = 'heim';
      this.gone(p);
      p.sp = s;
      p.x = s.x;
      p.z = s.z;
      return;
    }
    if (['bummel', 'runde', 'lesen', 'karre', 'reifen'].includes(s.k)) {
      const w = this.bummeln(p);
      p.x = w[0];
      p.z = w[1];
      p.a = Math.random() * TAU;
      p.st = 'neu';
      this.go(p, s);
      return;
    }
    p.x = s.x;
    p.z = s.z;
    p.y = this.nav.y(p.x, p.z);
    p.a = s.a ?? Math.random() * TAU;
    this.start(p, s, true);
  }
  go(p, s) {
    p.st = 'such';
    p.t0 = 0;
    const id = (p.rq = (p.rq || 0) + 1);
    if (s.k !== 'heim' && p.carry && !this.keep(p, s)) this.drop(p);
    this.gear(p, s);
    this.nav.ask(p.x, p.z, s.e[0], s.e[1], (l) => {
      if (p.rq !== id) return;
      if (!l) {
        p.fail = (p.fail || 0) + 1;
        this.free(p);
        p.st = 'pause';
        p.t0 = rr(1, 3);
        if (p.fail > 4) {
          // von hier geht es nirgends hin: zu Hause neu anfangen
          p.fail = 0;
          if (p.home) {
            this.put(p, { k: 'heim', x: p.home.e[0], z: p.home.e[1], e: p.home.e });
            p.t0 = rr(2, 8);
          }
        }
        return;
      }
      p.fail = 0;
      p.path = l;
      p.i = 0;
      p.st = 'geh';
    });
  }
  keep(p, s) {
    const k = p.carry?.k;
    return (k === 'eimer' && s.k === 'heim') || (k === 'laterne' && this.dark);
  }
  // was man unterwegs trägt
  gear(p, s) {
    const c = { feld: p.crop ? p.carry?.k : null, karre: 'karre', lesen: 'kreuzer', reifen: 'reifen', angeln: 'angel', fegen: 'besen', holz: 'axt', spielmann: 'laute', posten: 'spiess', runde: this.dark ? 'laterne' : 'spiess' }[s.k];
    if (s.k === 'feld') return void this.hold(p, (p.ft = this.fieldTool(s.it, p)));
    if (s.k === 'brunnen') return void this.hold(p, 'eimer');
    if (s.k === 'heim' && p.carry) return;
    if (c) this.hold(p, c);
    else if (this.dark && !p.kid && p.o % 1 < 0.55 && !this.fest) this.hold(p, 'laterne');
    else if (!p.carry && p.old && p.o % 1 < 0.6) this.hold(p, 'stab');
    else if (!p.carry && !this.fest && s.k !== 'tisch' && s.k !== 'feuer' && !p.kid && Math.random() < 0.3) this.hold(p, p.fem ? 'korb' : p.kind === 'bauer' || p.kind === 'hemd' ? pick(['sack', 'heu', 'korb']) : null);
  }
  fieldTool(it, p) {
    const S = U.uSeason.value,
      c = it.crop || ['weizen', 'kohl', 'wein', 'kuerbis', 'lavendel', 'sonne'][it.seed % 6];
    if (c === 'weizen') return S.x > 0.5 ? 'hacke' : pick(['sense', 'sense', 'rechen']);
    if (c === 'wein' || c === 'lavendel' || c === 'sonne') return pick(['korb', 'korb', 'eimer', 'hacke']);
    return pick(['hacke', 'korb', 'eimer', 'hacke', 'rechen']);
  }
  start(p, s, at) {
    p.st = 'tu';
    p.mix = at ? 9 : 0;
    p.T = 0;
    p.va = Math.random();
    const D = { stand: 60, markt: rr(5, 16), brunnen: rr(9, 16), feld: rr(8, 18), chat: rr(15, 45), tisch: rr(30, 90), feuer: rr(30, 110), bank: rr(25, 70), beten: rr(8, 20), holz: rr(25, 60), fegen: rr(15, 35), angeln: rr(40, 120), bruecke: rr(8, 30), posten: rr(30, 90), spiel: rr(30, 80), spielmann: rr(30, 60) };
    p.dur = s.dur ?? D[s.k] ?? rr(0.5, 4);
    if (at) p.T = Math.random() * p.dur * 0.7;
    if (at) this.gear(p, s);
    if (s.k === 'tisch') this.hold(p, 'krug');
    if (s.k === 'feuer') {
      const mus = this.by.feuer.some((q) => q !== s && q.fi === s.fi && q.u?.carry?.k === 'laute');
      this.hold(p, !mus && !p.kid && Math.random() < 0.6 ? 'laute' : Math.random() < 0.5 ? 'krug' : null);
    }
    if (s.k === 'holz') {
      const k = this.props.take('klotz', p);
      if (k) p.inv.push(k);
      const k2 = this.props.take('scheit', p);
      if (k2) p.inv.push(k2);
    }
    if (s.k === 'angeln') {
      const k = this.props.take('schnur', p);
      if (k) p.inv.push(k);
    }
    if (s.k === 'chat' && p.carry && p.carry.k !== 'korb' && p.carry.k !== 'laterne' && p.carry.k !== 'stab') this.drop(p);
    if (['markt', 'stand', 'beten', 'bruecke', 'spiel', 'bank'].includes(s.k) && p.carry && !['korb', 'laterne'].includes(p.carry.k)) this.drop(p);
    if (s.hold !== undefined) this.hold(p, s.hold);
  }
  // nach getaner Arbeit
  finish(p) {
    const s = p.sp,
      k = s?.k;
    if (k === 'feld' && Math.random() < 0.7 && this.h > p.wake && this.h < 17.6 && !(this.wet > 0.4)) {
      // ein Stück weiter in derselben Reihe
      const f = new Frame(s.it.x, 0, s.it.z, s.it.rot || 0),
        q = f.p(rr(-0.42, 0.42) * (s.it.w - 1), 0, rr(-0.42, 0.42) * (s.it.d - 1)),
        e = this.nav.near(q[0], q[2], 1);
      if (e && this.nav.los(p.x, p.z, e[0], e[1], 200) && hyp(e[0] - p.x, e[1] - p.z) > 1) {
        s.x = e[0];
        s.z = e[1];
        s.e = e;
        s.a = Math.atan2(e[0] - p.x, e[1] - p.z);
        p.path = [
          [p.x, p.z],
          [e[0], e[1]],
        ];
        p.i = 0;
        p.st = 'geh';
        return;
      }
    }
    this.free(p);
    this.drop(p);
    if (k === 'brunnen') {
      this.hold(p, 'eimer');
      p.full = 1;
      if (p.home && Math.random() < 0.8) {
        p.sp = { k: 'heim', e: p.home.e, x: p.home.e[0], z: p.home.e[1], home: p.home };
        this.go(p, p.sp);
        return;
      }
    }
    if (k === 'markt' && !p.kid && Math.random() < 0.6) this.hold(p, 'korb');
    if (s && s.y !== undefined) {
      // vom Sitz aufstehen, nach hinten weg
      p.st = 'raus';
      p.to = s.e;
      return;
    }
    if (k === 'stand') {
      p.st = 'raus';
      p.to = s.e;
      return;
    }
    p.st = 'neu';
  }
  // ---------- Takt ----------
  tick(t, dt, env) {
    const h = env.t ?? 12;
    this.wet = env.rain + env.snowfall * 0.35;
    this.cold = U.uSeason.value.w;
    this.dark = U.uNight.value > 0.45;
    this.glow.length = 0;
    let dh = Math.abs(h - this.h);
    dh = Math.min(dh, 24 - dh);
    const jump = this.h < 0 || dh > 0.7;
    this.h = h;
    if (jump) this.jt = t + 0.25;
    if (!this.ready) return;
    const want = this.fest ? this.pool.length * (this.want ? 1 : 0) : Math.min(this.want, VIELE);
    while (this.L.length > want) {
      const p = this.L.pop();
      this.gone(p);
      p.job = null;
      p.st = 'neu';
    }
    let fresh = false;
    while (this.L.length < want) {
      const p = this.pool[this.L.length];
      p.home = pick(this.doors);
      p.watch = p.kind === 'wache' && this.L.filter((q) => q.watch).length < 3;
      this.L.push(p);
      p.st = 'heim';
      p.sp = null;
      p.t0 = this.first ? rr(0, 14) : 0;
      p.x = p.home.e[0];
      p.z = p.home.e[1];
      fresh = true;
    }
    if (fresh) this.traders();
    if (!this.first && this.L.length) {
      this.first = true;
      this.jt = t - 1;
    }
    if (this.jt && t > this.jt) {
      this.jt = 0;
      for (const p of this.L) this.free(p);
      for (const p of this.L) {
        this.drop(p);
        this.next(p, true);
      }
    }
    this.play(t, dt);
    for (const p of this.L) this.step(p, t, dt);
    this.apart(dt);
    for (const p of this.L) this.draw(p, t, dt);
  }
  // Leute weichen einander und den Wagen aus
  apart(dt) {
    const L = this.L,
      nav = this.nav,
      push = (p, dx, dz) => {
        if (nav.free(p.x + dx * 3, p.z + dz * 3) && nav.free(p.x + dx, p.z + dz)) {
          p.x += dx;
          p.z += dz;
        }
      };
    for (let i = 0; i < L.length; i++) {
      const p = L[i];
      const w = p.st === 'geh' || (p.st === 'tu' && p.game);
      if (!w && !(p.st === 'such' || p.st === 'pause' || (p.st === 'tu' && ['bummel', 'reifen', 'karre', 'lesen', 'runde'].includes(p.sp?.k)))) continue;
      if (w) for (let j = 0; j < L.length; j++) {
        const q = L[j];
        if (i === j || q.st === 'heim' || q.st === 'tuer') continue;
        const dx = p.x - q.x,
          dz = p.z - q.z,
          d2 = dx * dx + dz * dz;
        if (d2 > 0.72 || d2 < 1e-6) continue;
        const d = Math.sqrt(d2),
          f = ((0.85 - d) * dt * 1.9) / d;
        // seitlich vorbei, nicht nur zurück
        push(p, dx * f - Math.cos(p.a) * f * 0.35, dz * f + Math.sin(p.a) * f * 0.35);
      }
      // Hafenarbeiter mit Last haben Vorrang
      for (const q of this.mehr || []) {
        const dx = p.x - q.x,
          dz = p.z - q.z,
          d2 = dx * dx + dz * dz;
        if (d2 > 0.9 || d2 < 1e-6) continue;
        const d = Math.sqrt(d2),
          f = ((0.95 - d) * dt * 2.2) / d;
        push(p, dx * f - Math.cos(p.a) * f * 0.35, dz * f + Math.sin(p.a) * f * 0.35);
      }
      for (const c of this.cars || []) {
        const fx = Math.sin(c.a),
          fz = Math.cos(c.a),
          dx = p.x - c.x,
          dz = p.z - c.z,
          u = dx * fx + dz * fz,
          v = dx * fz - dz * fx;
        if (u < -2.6 || u > 3.4 || Math.abs(v) > 1.25) continue;
        const f = Math.min(1, (1.35 - Math.abs(v)) * 2.2) * dt * 1.3 * (v < 0 ? -1 : 1),
          x0 = p.x,
          z0 = p.z;
        push(p, fz * f, -fx * f);
        // kein Platz auf dieser Seite: zur anderen
        if (p.x === x0 && p.z === z0) push(p, -fz * f * 1.5, fx * f * 1.5);
      }
    }
  }
  step(p, t, dt) {
    p.moving = 0;
    p.t0 -= dt;
    switch (p.st) {
      case 'neu':
        this.next(p);
        break;
      case 'pause':
        if (p.t0 < 0) p.st = 'neu';
        break;
      case 'heim':
        if (p.t0 < 0) {
          p.t0 = rr(1.5, 6);
          if (!p.home || this.asleep(p, this.h) || (this.wet > 0.5 && !p.watch && Math.random() < 0.8 && !this.fest)) break;
          this.free(p);
          // mehr Türen als Leute: ab und zu zieht einer dorthin um, wo gerade zugeschaut wird
          if (STUFE && this.L.length >= VIELE && Math.random() < 0.35) {
            const e = U.uEye.value,
              l = this.doors.filter((d) => hyp(d.x - e.x, d.z - e.z) < 90);
            if (l.length) p.home = pick(l);
          }
          const d = p.home;
          p.st = 'tuer';
          p.dir = 1;
          p.dy = d.y;
          p.x = d.x + d.nx * 0.9;
          p.z = d.z + d.nz * 0.9;
          p.a = Math.atan2(-d.nx, -d.nz);
          p.u = 0;
          p.mix = 9;
        }
        break;
      case 'tuer': {
        const d = p.home;
        p.u += (dt * p.v * 0.75) / 0.9;
        const u = p.dir > 0 ? 1 - p.u : p.u;
        p.x = d.x + d.nx * 0.9 * u;
        p.z = d.z + d.nz * 0.9 * u;
        p.dy = d.y;
        p.moving = p.v * 0.75;
        this.face(p, p.dir > 0 ? Math.atan2(-d.nx, -d.nz) : Math.atan2(d.nx, d.nz), dt, 9);
        if (p.u >= 1) {
          if (p.dir > 0) {
            p.st = 'neu';
            p.dy = undefined;
          } else {
            const s = p.sp;
            this.gone(p);
            p.sp = s;
            p.st = 'heim';
            p.dy = undefined;
            p.t0 = this.asleep(p, this.h) ? rr(3, 9) : rr(8, 25);
          }
        }
        break;
      }
      case 'such':
        break;
      case 'geh':
        this.walk(p, dt);
        break;
      case 'raus': {
        if (this.to(p, p.to[0], p.to[1], dt, p.v * 0.7)) p.st = 'neu';
        break;
      }
      case 'platz': {
        // letzte Schritte zum genauen Platz, dort hindrehen
        const s = p.sp;
        if (!s) {
          p.st = 'neu';
          break;
        }
        if (s.k === 'heim') {
          if (this.to(p, p.home.x, p.home.z, dt, p.v)) {
            p.st = 'tuer';
            p.dir = -1;
            p.dy = p.home.y;
            p.u = 0;
          }
          break;
        }
        // nur kurze Wege quer, sonst lieber etwas anderes suchen
        if (!s.move && !s.py && hyp(s.x - p.x, s.z - p.z) > 1.3 && !this.nav.los(p.x, p.z, s.x, s.z, 80)) {
          this.free(p);
          p.st = 'neu';
          break;
        }
        const there = this.to(p, s.x, s.z, dt, s.move ? 1.9 : p.v * 0.75) || (s.move && hyp(s.x - p.x, s.z - p.z) < 0.15);
        if (there && (s.a === undefined || s.move || Math.abs(this.face(p, s.a, dt, 5)) < 0.12)) this.start(p, s);
        break;
      }
      case 'tu':
        p.T += dt;
        if (!p.sp) {
          p.st = 'neu';
          break;
        }
        if (p.game) break;
        if (p.sp.move) p.sp.move(p, t, dt);
        else if (p.sp.a !== undefined) this.face(p, p.sp.a, dt, 4);
        {
          const s = p.sp,
            late = this.asleep(p, this.h) || (s.k === 'stand' && (this.h < 7.3 || this.h > 18.7)) || (this.wet > 0.6 && !['stand', 'posten', 'musik', 'tanz', 'paar', 'schau'].includes(s.k) && p.va > 0.35);
          if (s.fest ? !this.fest : p.T > p.dur || (late && p.T > p.va * 6)) {
            if (s.k === 'stand' && !late) p.T = 0;
            else this.finish(p);
          } else if (this.fest && !s.fest && p.T > p.va * 5) this.finish(p);
        }
    }
  }
  face(p, a, dt, k = 6) {
    const d = wrap(a - p.a);
    p.a += d * Math.min(1, dt * k);
    return d;
  }
  // gerade auf einen Punkt zu, ohne Rücksicht auf das Raster
  to(p, x, z, dt, v) {
    const dx = x - p.x,
      dz = z - p.z,
      d = hyp(dx, dz);
    if (d < 0.03) return true;
    const m = Math.min(d, v * dt);
    if (d > 0.12) this.face(p, Math.atan2(dx, dz), dt, 8);
    p.x += (dx / d) * m;
    p.z += (dz / d) * m;
    p.moving = m / dt;
    p.md = Math.atan2(dx, dz);
    return false;
  }
  walk(p, dt) {
    const l = p.path,
      nav = this.nav;
    if (!l) {
      p.st = 'neu';
      return;
    }
    // Zielpunkt ein Stück voraus auf dem Weg, etwas nach rechts versetzt
    let i = p.i;
    while (i < l.length - 1) {
      const a = l[i],
        b = l[i + 1],
        L = hyp(b[0] - a[0], b[1] - a[1]) || 1e-3,
        u = ((p.x - a[0]) * (b[0] - a[0]) + (p.z - a[1]) * (b[1] - a[1])) / (L * L);
      if (u > 1 || (1 - u) * L < 0.35) i++;
      else break;
    }
    p.i = i;
    if (i >= l.length - 1) {
      p.path = null;
      p.st = 'platz';
      p.moving = p.v * 0.8;
      return;
    }
    const a = l[i],
      b = l[i + 1],
      L = hyp(b[0] - a[0], b[1] - a[1]) || 1e-3,
      dx = (b[0] - a[0]) / L,
      dz = (b[1] - a[1]) / L,
      u = clamp((p.x - a[0]) * dx + (p.z - a[1]) * dz + 0.85, 0, L);
    let tx = a[0] + dx * u,
      tz = a[1] + dz * u;
    const ox = tx - dz * p.side,
      oz = tz + dx * p.side;
    if (nav.d[nav.k(ox, oz)] > 3 && nav.c[nav.k(ox, oz)] <= nav.c[nav.k(tx, tz)] + 6) {
      tx = ox;
      tz = oz;
    }
    const w = Math.atan2(tx - p.x, tz - p.z),
      d = this.face(p, w, dt, 5.5),
      v = p.v * (1 + this.wet * 0.45) * (this.fest && p.sp?.fest ? 1.45 : 1) * (p.carry?.k === 'karre' ? 0.75 : 1) * clamp(1.25 - Math.abs(d) * 0.55, 0.25, 1),
      nx = p.x + Math.sin(p.a) * v * dt,
      nz = p.z + Math.cos(p.a) * v * dt;
    if (nav.free(nx, nz)) {
      p.x = nx;
      p.z = nz;
      p.moving = v;
      p.md = p.a;
      p.block = 0;
    } else {
      // an der Kante: zum Weg selbst zurück
      const q = clamp((p.x - a[0]) * dx + (p.z - a[1]) * dz + 0.3, 0, L);
      const ox = p.x,
        oz = p.z,
        was = nav.free(ox, oz);
      this.to(p, a[0] + dx * q, a[1] + dz * q, dt, v * 0.8 + 0.2);
      if (was && !nav.free(p.x, p.z)) {
        p.x = ox;
        p.z = oz;
        p.moving = 0;
      }
      p.block = (p.block || 0) + dt;
      if (p.block > 3) {
        p.block = 0;
        this.free(p);
        p.st = 'neu';
      }
    }
  }
  // Fangen und Ballspiel
  play(t, dt) {
    const nav = this.nav;
    for (const g of this.games) {
      const K = g.kids.filter((k) => k.st === 'tu');
      if (g.k === 'ball') {
        if (K.length >= 2) {
          g.ball ??= this.props.take('ball', g);
          g.w ??= 0;
          g.t += dt;
          const a = K[g.w % K.length],
            b = K[(g.w + 1) % K.length],
            D = hyp(a.x - b.x, a.z - b.z),
            T = 0.55 + D * 0.11;
          for (const p of K) {
            const i = K.indexOf(p),
              an = (i / K.length) * TAU + g.x,
              R = 1.9,
              e = [g.x + Math.sin(an) * R, g.z + Math.cos(an) * R];
            if (nav.free(...e) && hyp(e[0] - p.x, e[1] - p.z) > 0.4) this.to(p, e[0], e[1], dt, 1.6);
            else this.face(p, Math.atan2(g.x - p.x, g.z - p.z), dt, 5);
            p.thr = p === a ? clamp(g.t / 0.5) : 0;
            p.cat = p === b ? clamp((g.t - 0.35) / T) : 0;
          }
          if (g.ball) {
            const u = clamp((g.t - 0.5) / T);
            HAND(this.C, a.b, 1, S);
            HAND(this.C, b.b, 1, V);
            this.C.set(g.ball.b, lerp(S[0], V[0], u), lerp(S[1], V[1], u) + Math.sin(u * Math.PI) * (0.4 + D * 0.22), lerp(S[2], V[2], u), t * 4, t * 7);
          }
          if (g.t > T + 0.5 + (g.gap ?? 0.5)) {
            g.t = 0;
            g.w++;
            g.gap = rr(0.1, 1.6);
          }
        } else if (g.ball) g.ball = this.props.give(g.ball);
      }
      for (const p of K) {
        if (p.T > p.dur || this.asleep(p, this.h) || this.wet > 0.5) {
          this.finish(p);
          continue;
        }
        if (g.k === 'ball') continue;
        // Fangen: einer jagt, die anderen reißen aus
        if (!g.it || !K.includes(g.it)) g.it = K[0];
        let vx = 0,
          vz = 0,
          v = 0;
        if (K.length > 1) {
          if (p === g.it) {
            let b = null;
            for (const q of K) if (q !== p && q !== g.last && (!b || hyp(q.x - p.x, q.z - p.z) < hyp(b.x - p.x, b.z - p.z))) b = q;
            b ??= K.find((q) => q !== p);
            vx = b.x - p.x;
            vz = b.z - p.z;
            v = t < (g.stop || 0) ? 0 : 2.35;
            if (hyp(vx, vz) < 0.55) {
              g.it = b;
              g.last = p;
              g.stop = t + 1.4;
            }
          } else {
            const i = g.it,
              d = hyp(p.x - i.x, p.z - i.z);
            vx = (p.x - i.x) / d;
            vz = (p.z - i.z) / d;
            v = d < 3.2 ? 2.2 : d < 5 ? 1.2 : 0;
            const e = hyp(p.x - g.x, p.z - g.z) / g.R;
            vx += ((g.x - p.x) / g.R) * e * 1.8 - vz * Math.sin(p.o + t * 0.7) * 0.9;
            vz += ((g.z - p.z) / g.R) * e * 1.8 + vx * Math.sin(p.o + t * 0.7) * 0.9;
          }
        }
        p.run = v > 1.5;
        if (v) {
          p.vv = lerp(p.vv || 0, v, dt * 4);
          this.face(p, Math.atan2(vx, vz), dt, 7);
          const f = p.vv * p.sw * dt,
            x = p.x + Math.sin(p.a) * f,
            z = p.z + Math.cos(p.a) * f;
          if (nav.free(x + Math.sin(p.a) * 0.3, z + Math.cos(p.a) * 0.3)) {
            p.x = x;
            p.z = z;
            p.moving = p.vv * p.sw;
          } else p.a += dt * 5 * (p.o % 2 > 1 ? 1 : -1);
        } else p.vv = 0;
      }
    }
  }
  // ---------- Haltung ----------
  draw(p, t, dt) {
    if (p.st === 'heim') return;
    const C = this.C,
      q = stand(p.tq),
      o = p.o,
      nav = this.nav,
      s = p.st === 'tu' ? p.sp : null,
      seat = s && s.y !== undefined;
    let gy = nav.y(p.x, p.z);
    if (p.st === 'tuer') {
      const u = p.dir > 0 ? 1 - p.u : p.u;
      gy = lerp(Math.max(gy, p.dy - 0.42), Math.max(gy, p.dy), clamp(u * 1.6));
    }
    if (s?.py) gy += s.py;
    if (seat) gy = Math.max(gy, s.y - 0.62);
    p.y = Math.abs(p.y - gy) > 1.2 ? gy : lerp(p.y, gy, Math.min(1, dt * 14));
    // Grundregung: atmen, Gewicht verlagern, umsehen
    q[Q.tp] = 0.03 + (p.old ? 0.2 : 0) + Math.sin(t * 1.7 + o) * 0.012;
    q[Q.ny] = clamp(wob(t, 0.37, 0.83, o) * 1.1, -0.8, 0.8) * (s ? 0.5 : 0.7);
    q[Q.np] = 0.04 + wob(t, 0.51, 0.29, o + 4) * 0.08;
    if (p.moving > 0.05) {
      const run = p.run && p.moving > 1.5,
        amp = clamp(0.1 + (p.moving / p.s) * 0.13, 0.08, run ? 0.4 : 0.27),
        cyc = 4 * amp * p.s;
      p.ph = (p.ph + (p.moving * dt) / cyc) % 1;
      const rel = p.md === undefined || run ? 0 : wrap(p.md - p.a);
      gait(q, p.ph, Math.sin(rel), Math.cos(rel), amp, run ? 0.16 : p.old ? 0.04 : 0.075);
      const w = Math.cos(p.ph * TAU) * amp * 1.0 * p.sw;
      q[Q.lz] = 0.05 - w;
      q[Q.rz] = 0.05 + w;
      q[Q.ly] = -0.09 + Math.abs(w) * 0.25;
      q[Q.ry] = q[Q.ly];
      q[Q.ty] = w * 0.35;
      q[Q.py] = -w * 0.3;
      q[Q.pr] = Math.sin(p.ph * TAU) * (p.fem ? 0.05 : 0.03);
      q[Q.tr] = -q[Q.pr] * 0.8;
      q[Q.tp] += run ? 0.2 : 0.035;
      q[Q.sp] = -0.05 - amp * 0.25;
      q[Q.ny] *= 0.6;
      if (run) {
        q[Q.lx] = -0.27;
        q[Q.rx] = 0.27;
        q[Q.ly] = q[Q.ry] = 0.06;
        q[Q.hy] += Math.abs(Math.sin(p.ph * TAU)) * 0.05;
        q[Q.lz] = 0.12 - w;
        q[Q.rz] = 0.12 + w;
      }
    } else if (!s) {
      q[Q.hx] = wob(t, 0.3, 0.7, o) * 0.03;
      q[Q.pr] = q[Q.hx] * 1.2;
    }
    if (s) this.act(p, q, s, t, dt);
    else if (p.carry) this.carry(p, q, t);
    // weich in die neue Haltung
    p.mix += dt;
    const k = p.mix > 0.7 ? 1 : 1 - Math.exp(-dt * (5 + p.mix * 25)),
      c = p.q;
    if (p.lst !== p.st) {
      p.lst = p.st;
      p.mix = Math.min(p.mix, 0);
    }
    for (let i = 0; i < QN; i++) c[i] += (q[i] - c[i]) * k;
    const warm = this.cold > 0.35 + (o % 1) * 0.3 || (this.wet > 0.4 && o % 1 < 0.6);
    const j = p.satz;
    if (j) {
      j.u += dt / j.T;
      const r = 1 - j.u,
        { x, y, z } = p;
      if (r <= 0) p.satz = null;
      else {
        p.x += j.x * r;
        p.y += j.y * r + Math.sin(r * Math.PI) * 0.8;
        p.z += j.z * r;
      }
      pose(C, p, c, warm && !p.robe);
      Object.assign(p, { x, y, z });
    } else pose(C, p, c, warm && !p.robe);
    if (p.inv.length) this.tools(p, s, t);
  }
  carry(p, q, t) {
    const k = p.carry.k;
    if (k === 'eimer') {
      q[Q.rx] = 0.27;
      q[Q.ry] = -0.12;
      q[Q.rz] = 0.04;
      q[Q.tr] -= 0.06;
      q[Q.lx] = -0.31;
    } else if (k === 'korb') {
      q[Q.rx] = 0.21;
      q[Q.ry] = 0.13;
      q[Q.rz] = 0.23;
    } else if (k === 'laterne') {
      q[Q.rx] = 0.24;
      q[Q.ry] = 0.2 + Math.sin(t * 2.1 + p.o) * 0.01;
      q[Q.rz] = 0.33;
    } else if (k === 'karre') {
      q[Q.lx] = -0.23;
      q[Q.rx] = 0.23;
      q[Q.ly] = q[Q.ry] = -0.1;
      q[Q.lz] = q[Q.rz] = 0.2;
      q[Q.tp] += 0.12;
    } else if (k === 'sack' || k === 'heu') {
      q[Q.rx] = 0.27;
      q[Q.ry] = 0.52;
      q[Q.rz] = 0.09;
      q[Q.nr] = -0.12;
      q[Q.tp] += 0.08;
    } else if (k === 'kreuzer') {
      q[Q.lx] = -0.07;
      q[Q.rx] = 0.07;
      q[Q.ly] = q[Q.ry] = 0.19;
      q[Q.lz] = q[Q.rz] = 0.31;
      q[Q.np] = 0.38;
      q[Q.ny] *= 0.2;
    } else if (k === 'stab' || k === 'spiess') {
      q[Q.rx] = 0.27;
      q[Q.ry] = 0.06;
      q[Q.rz] = 0.2 + (k === 'stab' ? q[Q.lz] * 0.4 : 0);
    } else if (k === 'reifen') {
      q[Q.rx] = 0.2;
      q[Q.ry] = 0.12;
      q[Q.rz] = 0.34 + Math.sin(t * 9) * 0.03;
    } else if (k === 'laute') {
      q[Q.lx] = -0.2;
      q[Q.ly] = 0.12;
      q[Q.lz] = 0.18;
      q[Q.rx] = 0.1;
      q[Q.ry] = 0.05;
      q[Q.rz] = 0.21;
    } else if (k === 'krug') {
      q[Q.rx] = 0.2;
      q[Q.ry] = 0.12;
      q[Q.rz] = 0.28;
    } else {
      // Stiel über der Schulter
      q[Q.rx] = 0.17;
      q[Q.ry] = 0.24;
      q[Q.rz] = 0.23;
    }
  }
  sit(p, q, s) {
    q[Q.hy] = (s.y - p.y) / p.s + 0.07;
    q[Q.hz] = -0.02;
    q[Q.az] = q[Q.bz] = 0.37;
    q[Q.ax] = -0.1;
    q[Q.bx] = 0.11;
    q[Q.az] += (p.va - 0.5) * 0.14;
    q[Q.sp] = -1.15;
    q[Q.sl] = p.robe || p.skirt ? 0.72 : 0.9;
    q[Q.ap] = q[Q.bp] = 0;
    q[Q.lx] = -0.13;
    q[Q.rx] = 0.13;
    q[Q.ly] = q[Q.ry] = 0.02;
    q[Q.lz] = q[Q.rz] = 0.26;
  }
  act(p, q, s, t, dt) {
    const o = p.o,
      e = p.carry?.k,
      T = p.T + o;
    switch (s.k) {
      case 'stand': {
        q[Q.lx] = -0.24;
        q[Q.rx] = 0.24;
        q[Q.ly] = q[Q.ry] = 0.02;
        q[Q.lz] = q[Q.rz] = 0.3;
        q[Q.tp] = 0.12;
        const c = this.by.markt?.find((m) => m.u?.st === 'tu' && hyp(m.x - p.x, m.z - p.z) < 2.9);
        if (c) q[Q.ny] = clamp(wrap(Math.atan2(c.x - p.x, c.z - p.z) - p.a), -1, 1);
        const g = Math.sin(T * 0.43) + Math.sin(T * 0.29 + 1);
        if (g > 0.5) {
          // Ware hochhalten und anpreisen
          q[Q.ry] = 0.32 + Math.sin(T * 3.1) * 0.05;
          q[Q.rx] = 0.2 + Math.sin(T * 1.9) * 0.1;
        } else if (g < -0.7) {
          q[Q.lx] = -0.1 + Math.sin(T * 2.3) * 0.16;
          q[Q.rx] = 0.14 + Math.sin(T * 2.7) * 0.14;
          q[Q.tp] = 0.24;
          q[Q.np] = 0.3;
        }
        break;
      }
      case 'markt': {
        q[Q.np] = 0.28 + wob(t, 0.6, 1.1, o) * 0.14;
        const g = Math.sin(T * 0.7) + Math.sin(T * 0.47);
        if (g > 0.4) {
          q[Q.lx] = -0.1 + Math.sin(T * 0.9) * 0.14;
          q[Q.ly] = 0.1;
          q[Q.lz] = 0.42;
          q[Q.tp] = 0.16;
        } else if (g < -0.6) {
          q[Q.lx] = -0.05;
          q[Q.ly] = 0.36;
          q[Q.lz] = 0.17;
        }
        if (e) this.carry(p, q, t);
        break;
      }
      case 'brunnen': {
        const u = p.T / p.dur;
        q[Q.np] = 0.4;
        if (s.fl || u > 0.72) {
          // Eimer in den Trog tauchen
          const d = Math.sin(clamp(u * 1.2) * Math.PI);
          q[Q.tp] = 0.25 + d * 0.5;
          q[Q.rx] = 0.13;
          q[Q.ry] = 0.0 + d * 0.1;
          q[Q.rz] = 0.3 + d * 0.16;
          q[Q.lx] = -0.13;
          q[Q.ly] = 0.02;
          q[Q.lz] = 0.32;
          q[Q.hz] = -d * 0.06;
        } else {
          // Seil Hand über Hand
          const c = T * 3.4;
          q[Q.tp] = 0.16 + Math.sin(c) * 0.05;
          q[Q.lx] = -0.05;
          q[Q.rx] = 0.05;
          q[Q.ly] = 0.2 + Math.sin(c) * 0.17;
          q[Q.ry] = 0.2 - Math.sin(c) * 0.17;
          q[Q.lz] = q[Q.rz] = 0.36;
        }
        break;
      }
      case 'feld': {
        const c = T * (e === 'sense' ? 2.1 : 2.6) * p.sw * 0.9;
        if (e === 'hacke') {
          const u = (c / TAU) % 1,
            r = u < 0.55 ? Math.sin((u / 0.55) * Math.PI * 0.5) : Math.cos(((u - 0.55) / 0.45) * Math.PI * 0.5) ** 2;
          q[Q.tp] = 0.55 - r * 0.42;
          q[Q.rx] = 0.1;
          q[Q.ry] = 0.0 + r * 0.42;
          q[Q.rz] = 0.36 + r * 0.02;
          q[Q.lx] = -0.06;
          q[Q.ly] = 0.12 + r * 0.33;
          q[Q.lz] = 0.2 + r * 0.02;
          q[Q.az] = 0.17;
          q[Q.bz] = -0.13;
          q[Q.hy] = 0.685;
          q[Q.np] = 0.2;
          q[Q.ny] = 0;
          p.raise = r;
        } else if (e === 'sense') {
          const w = Math.sin(c);
          q[Q.ty] = -w * 0.75;
          q[Q.py] = -w * 0.2;
          q[Q.tp] = 0.34;
          q[Q.rx] = 0.2;
          q[Q.ry] = 0.03;
          q[Q.rz] = 0.36;
          q[Q.lx] = -0.13;
          q[Q.ly] = 0.16;
          q[Q.lz] = 0.27;
          q[Q.ax] = -0.18;
          q[Q.bx] = 0.18;
          q[Q.hy] = 0.68;
          q[Q.np] = 0.2;
          q[Q.ny] = 0;
        } else if (e === 'rechen') {
          const w = Math.sin(c * 0.8);
          q[Q.tp] = 0.28 + w * 0.13;
          q[Q.rx] = 0.12;
          q[Q.ry] = 0.06;
          q[Q.rz] = 0.32 + w * 0.13;
          q[Q.lx] = -0.08;
          q[Q.ly] = 0.2;
          q[Q.lz] = 0.2 + w * 0.12;
          q[Q.az] = 0.15;
          q[Q.bz] = -0.12;
          q[Q.hy] = 0.69;
          q[Q.np] = 0.25;
        } else if (e === 'eimer') {
          const w = Math.sin(T * 0.9);
          q[Q.tp] = 0.4 + w * 0.15;
          q[Q.rx] = 0.12;
          q[Q.ry] = 0.05;
          q[Q.rz] = 0.42;
          q[Q.lx] = -0.05;
          q[Q.ly] = -0.02;
          q[Q.lz] = 0.36;
          p.tip = clamp(w * 1.4, 0, 1) * 0.9;
        } else if ((s.it?.crop || '') === 'wein' || (s.it?.crop || '') === 'sonne') {
          // pflücken in Brusthöhe
          const l = Math.sin(T * 1.7),
            r = Math.sin(T * 1.7 + 2.2);
          q[Q.lx] = -0.12 + Math.sin(T * 0.6) * 0.08;
          q[Q.ly] = 0.28 + l * 0.12;
          q[Q.lz] = 0.36 + l * 0.06;
          q[Q.rx] = 0.14;
          q[Q.ry] = 0.26 + r * 0.14;
          q[Q.rz] = 0.36;
        } else {
          // gebückt jäten und ernten
          const l = Math.max(0, Math.sin(T * 2.2)),
            up = Math.sin(T * 0.31 + o) > 0.86 ? 1 : 0;
          q[Q.hy] = lerp(0.58, 0.725, up);
          q[Q.hz] = lerp(-0.13, 0, up);
          q[Q.tp] = lerp(1.12, -0.12, up);
          q[Q.pp] = lerp(0.35, 0, up);
          q[Q.np] = lerp(-0.25, 0, up);
          q[Q.ax] = -0.14;
          q[Q.bx] = 0.14;
          q[Q.az] = 0.05;
          if (up) {
            q[Q.lx] = -0.17;
            q[Q.lz] = -0.12;
            q[Q.ly] = 0.03;
          } else {
            q[Q.lx] = -0.1;
            q[Q.ly] = 0.02 + l * 0.12;
            q[Q.lz] = 0.5 - l * 0.12;
            q[Q.rx] = 0.12;
            q[Q.ry] = 0.0 + Math.max(0, -Math.sin(T * 2.2)) * 0.12;
            q[Q.rz] = 0.5;
          }
          q[Q.sp] = 0.0;
          q[Q.sl] = 0.86;
        }
        break;
      }
      case 'holz': {
        const u = (T * 0.38 * (0.8 + p.sw * 0.25)) % 1;
        let r;
        // ausholen, zuschlagen, neues Scheit auflegen
        if (u < 0.35) r = Math.sin((u / 0.35) * Math.PI * 0.5);
        else if (u < 0.43) r = 1 - ((u - 0.35) / 0.08) ** 2;
        else r = 0;
        p.raise = r;
        p.hit = u;
        q[Q.az] = 0.12;
        q[Q.bz] = -0.12;
        q[Q.ax] = -0.16;
        q[Q.bx] = 0.16;
        q[Q.hy] = 0.68 + r * 0.03;
        q[Q.ny] = 0;
        if (u < 0.6) {
          q[Q.tp] = 0.48 - r * 0.6;
          q[Q.rx] = 0.06;
          q[Q.lx] = -0.05;
          q[Q.ry] = 0.03 + r * 0.6;
          q[Q.rz] = 0.42 - r * 0.38;
          q[Q.ly] = 0.02 + r * 0.55;
          q[Q.lz] = 0.32 - r * 0.24;
        } else {
          const b = Math.sin(((u - 0.6) / 0.4) * Math.PI);
          q[Q.tp] = 0.3 + b * 0.35;
          q[Q.lx] = -0.05 - b * 0.12;
          q[Q.ly] = -0.02;
          q[Q.lz] = 0.4;
          q[Q.rx] = 0.24;
          q[Q.ry] = 0.0;
          q[Q.rz] = 0.12;
        }
        break;
      }
      case 'fegen': {
        const w = Math.sin(T * 2.7) + Math.sin(T * 0.9) * 0.2;
        q[Q.ty] = w * 0.3;
        q[Q.tp] = 0.24;
        q[Q.rx] = 0.13 + w * 0.05;
        q[Q.ry] = 0.03;
        q[Q.rz] = 0.32;
        q[Q.lx] = -0.05;
        q[Q.ly] = 0.23;
        q[Q.lz] = 0.22;
        q[Q.np] = 0.3;
        q[Q.hx] = w * 0.02;
        break;
      }
      case 'angeln': {
        const c = Math.sin(T * 0.23);
        q[Q.tp] = 0.05;
        q[Q.rx] = 0.1;
        q[Q.ry] = 0.08 + (c > 0.93 ? 0.16 : 0);
        q[Q.rz] = 0.28;
        q[Q.lx] = -0.02;
        q[Q.ly] = 0.13 + (c > 0.93 ? 0.16 : 0);
        q[Q.lz] = 0.36;
        q[Q.np] = 0.2;
        break;
      }
      case 'bruecke':
        q[Q.tp] = 0.38;
        q[Q.hz] = -0.12;
        q[Q.az] = -0.16;
        q[Q.bz] = -0.08;
        q[Q.hy] = 0.71;
        q[Q.lx] = -0.21;
        q[Q.rx] = 0.21;
        q[Q.ly] = q[Q.ry] = 0.07;
        q[Q.lz] = q[Q.rz] = 0.3;
        q[Q.np] = 0.14 + wob(t, 0.3, 0.5, o) * 0.14;
        break;
      case 'beten': {
        const d = clamp(p.T * 1.2) * clamp((p.dur - p.T) * 1.2),
          kn = p.va < 0.5;
        q[Q.lx] = -0.025;
        q[Q.rx] = 0.025;
        q[Q.ly] = q[Q.ry] = 0.24;
        q[Q.lz] = q[Q.rz] = 0.22;
        q[Q.np] = 0.42;
        q[Q.ny] = 0;
        if (kn) {
          q[Q.hy] = lerp(0.725, 0.43, d);
          q[Q.az] = lerp(0, 0.24, d);
          q[Q.bz] = lerp(0, -0.27, d);
          q[Q.bp] = d * 1.1;
          q[Q.by] = AN0 + d * 0.04;
          q[Q.sl] = lerp(1, 0.62, d);
        }
        break;
      }
      case 'posten': {
        q[Q.ny] = wob(t, 0.21, 0.4, o) * 0.7;
        q[Q.np] = 0;
        q[Q.tp] = 0;
        q[Q.rx] = 0.27;
        q[Q.ry] = 0.12;
        q[Q.rz] = 0.17;
        if (p.va > 0.5) {
          q[Q.lx] = -0.18;
          q[Q.ly] = 0.03;
          q[Q.lz] = 0.03;
        }
        break;
      }
      case 'chat': {
        const G = s.G.filter((g) => g.u?.st === 'tu'),
          n = G.length,
          i = G.indexOf(s),
          b = Math.floor(t / 3.7 + s.G[0].x),
          sp = n > 1 ? Math.floor(h1(b + s.G[0].z) * n) : -1;
        const w = G[sp]?.u;
        if (i === sp) {
          // erzählt mit den Händen, jeder auf seine Art
          const k = (p.va * 3) | 0,
            A = Math.sin(t * (2.1 + p.va) + o),
            B = Math.sin(t * 1.3 + o * 2);
          q[Q.ry] = 0.16 + A * 0.12;
          q[Q.rz] = 0.3;
          q[Q.rx] = 0.18 + B * 0.12;
          if (k) {
            q[Q.ly] = 0.14 - A * 0.1;
            q[Q.lz] = 0.28;
            q[Q.lx] = -0.18 - B * 0.1;
          }
          if (k === 2 && B > 0.5) q[Q.ry] = 0.52;
          q[Q.np] = A * 0.07;
        } else {
          if (w) q[Q.ny] = clamp(wrap(Math.atan2(w.x - p.x, w.z - p.z) - p.a), -0.9, 0.9);
          q[Q.np] = 0.03 + Math.max(0, Math.sin(t * 2.3 + o)) * Math.max(0, Math.sin(t * 0.41 + o)) * 0.2;
          const k = (p.va * 4) | 0;
          if (k === 0) {
            // Arme verschränkt
            q[Q.lx] = 0.09;
            q[Q.rx] = -0.09;
            q[Q.ly] = 0.17;
            q[Q.ry] = 0.2;
            q[Q.lz] = q[Q.rz] = 0.19;
          } else if (k === 1) {
            q[Q.lx] = -0.2;
            q[Q.ly] = 0.02;
            q[Q.lz] = 0.05;
            q[Q.rx] = 0.2;
            q[Q.ry] = 0.02;
            q[Q.rz] = 0.05;
          } else if (k === 2) {
            q[Q.lx] = -0.04;
            q[Q.rx] = 0.04;
            q[Q.ly] = q[Q.ry] = -0.06;
            q[Q.lz] = q[Q.rz] = 0.19;
          }
        }
        q[Q.hx] = wob(t, 0.23, 0.57, o) * 0.045;
        q[Q.pr] = q[Q.hx];
        if (e) this.carry(p, q, t);
        break;
      }
      case 'tisch':
      case 'feuer':
      case 'bank': {
        this.sit(p, q, s);
        const c = Math.sin(t * 0.37 * p.sw + o) + Math.sin(t * 0.23 + o * 3);
        q[Q.tp] = 0.1 + wob(t, 0.4, 0.9, o) * 0.05;
        if (s.k === 'tisch') {
          q[Q.ly] = 0.12;
          q[Q.lz] = 0.36;
          q[Q.ry] = 0.12;
          q[Q.rz] = 0.36;
          q[Q.rx] = 0.14;
          q[Q.ny] = wob(t, 0.33, 0.71, o) * 0.8;
        }
        if (e === 'krug') {
          const d = clamp(c * 2.2 - 2.4);
          q[Q.ry] = lerp(s.k === 'tisch' ? 0.15 : 0.08, 0.5, d);
          q[Q.rz] = lerp(0.36, 0.2, d);
          q[Q.rx] = lerp(0.15, 0.05, d);
          q[Q.np] = lerp(q[Q.np], -0.28, d);
          p.tip = d;
          if (c < -1.35) {
            // anstoßen
            q[Q.ry] = 0.42;
            q[Q.rz] = 0.44;
            q[Q.tp] = 0.2;
          }
        } else if (e === 'laute') this.strum(p, q, t);
        else if (s.k === 'feuer') {
          // Hände wärmen
          if (c > -0.4) {
            q[Q.ly] = q[Q.ry] = 0.12;
            q[Q.lz] = q[Q.rz] = 0.43;
            q[Q.tp] = 0.24;
          }
        } else if (e === 'stab') {
          q[Q.rx] = 0.1;
          q[Q.ry] = 0.16;
          q[Q.rz] = 0.36;
        }
        break;
      }
      case 'spiel': {
        const g = p.game;
        if (g?.k === 'ball') {
          if (p.thr > 0 && p.thr < 1) {
            q[Q.ry] = 0.1 + Math.sin(p.thr * Math.PI) * 0.45;
            q[Q.rz] = -0.1 + p.thr * 0.5;
            q[Q.ty] = 0.4 - p.thr * 0.7;
          } else if (p.cat > 0) {
            q[Q.lx] = -0.08;
            q[Q.rx] = 0.08;
            q[Q.ly] = q[Q.ry] = 0.26;
            q[Q.lz] = q[Q.rz] = 0.36;
            q[Q.np] = -0.15;
          } else if (p.moving < 0.05) q[Q.hy] -= Math.max(0, Math.sin(t * 5 + o)) * 0.03;
        } else if (p.moving < 0.05 && g?.it !== p) {
          // hibbeln, winken, necken
          const w = Math.sin(t * 6.3 + o);
          q[Q.hy] += Math.max(0, w) * 0.06 - 0.02;
          q[Q.ay] += Math.max(0, w) * 0.06;
          q[Q.by] += Math.max(0, w) * 0.06;
          q[Q.ry] = 0.5 + w * 0.06;
          q[Q.rx] = 0.3 + Math.sin(t * 8 + o) * 0.08;
        } else if (g?.it === p) {
          q[Q.rz] = 0.42;
          q[Q.ry] = 0.24;
        }
        break;
      }
      case 'spielmann':
      case 'musik':
        q[Q.hx] = Math.sin(t * 2.2 + o) * 0.035;
        q[Q.pr] = q[Q.hx];
        q[Q.nr] = Math.sin(t * 2.2 + o) * 0.1;
        if (e === 'laute') this.strum(p, q, t);
        else if (e === 'floete') {
          q[Q.lx] = -0.03;
          q[Q.rx] = 0.045;
          q[Q.ly] = 0.42;
          q[Q.ry] = 0.33 + Math.sin(t * 7) * 0.01;
          q[Q.lz] = 0.2;
          q[Q.rz] = 0.29;
          q[Q.np] = 0.1;
        } else if (e === 'trommel') {
          const a = Math.max(0, Math.sin(t * 7.3)),
            b = Math.max(0, Math.sin(t * 7.3 * 0.5 + 1.5));
          q[Q.lx] = -0.1;
          q[Q.rx] = 0.11;
          q[Q.lz] = q[Q.rz] = 0.3;
          q[Q.ly] = 0.1 + b * 0.14;
          q[Q.ry] = 0.1 + a * 0.14;
        }
        break;
      default:
        if (s.pose) s.pose(p, q, t, dt, this);
        else if (e) this.carry(p, q, t);
    }
  }
  strum(p, q, t) {
    const a = Math.sin(t * 6.1 + p.o) * 0.6 + Math.sin(t * 8.7) * 0.4;
    q[Q.lx] = -0.27;
    q[Q.ly] = 0.28;
    q[Q.lz] = 0.17 + Math.sin(t * 0.8 + p.o) * 0.03;
    q[Q.rx] = 0.075;
    q[Q.ry] = 0.05 + a * 0.035;
    q[Q.rz] = 0.23;
    q[Q.np] = 0.2;
  }
  // Werkzeug in die Hand legen
  tools(p, s, t) {
    const C = this.C,
      b = p.b,
      z = p.s,
      sn = Math.sin(p.a),
      cs = Math.cos(p.a);
    for (const i of p.inv) {
      const k = i.k;
      HAND(C, b, 1, S);
      if (k === 'klotz') {
        C.set(i.b, p.x + sn * 0.62 * z, this.nav.y(p.x + sn * 0.62, p.z + cs * 0.62), p.z + cs * 0.62 * z, p.a);
      } else if (k === 'scheit') {
        const u = p.hit ?? 0,
          sp = u > 0.43 && u < 0.62 ? (u - 0.43) / 0.19 : 0;
        if (u > 0.62 && u < 0.72) C.hide(i.b);
        else C.set(i.b, p.x + sn * 0.62 * z + cs * sp * 0.5, this.nav.y(p.x + sn * 0.62, p.z + cs * 0.62) + 0.41 + Math.sin(sp * Math.PI) * 0.12 - sp * 0.36, p.z + cs * 0.62 * z - sn * sp * 0.5, p.a, 0, -sp * 1.5);
      } else if (k === 'eimer' || k === 'korb' || k === 'laterne') {
        const f = s && (s.k === 'feld' || (s.k === 'brunnen' && k === 'eimer'));
        if (f && (k === 'korb' || (s.k === 'brunnen' && !s.fl && p.T / p.dur < 0.72))) {
          // steht daneben am Boden
          const x = p.x + cs * 0.42 + sn * 0.1,
            Zz = p.z - sn * 0.42 + cs * 0.1;
          C.set(i.b, x, this.nav.y(x, Zz) + (k === 'korb' ? 0.3 : 0.36), Zz, p.a + 0.6);
        } else {
          const w = Math.sin(p.ph * TAU) * (p.moving > 0.05 ? 0.12 : 0) + wob(t, 1.3, 2.1, p.o) * 0.03;
          C.set(i.b, S[0], S[1] - 0.01, S[2], p.a + (k === 'korb' ? Math.PI / 2 : 0), w - (s?.k === 'feld' ? p.tip || 0 : 0), w * 0.5, 1);
          if (k === 'laterne') this.glow.push([S[0], S[2], 2.6, S[1] - 0.2]);
        }
      } else if (k === 'karre') {
        const x = p.x + sn * 0.34,
          Zz = p.z + cs * 0.34,
          y = this.nav.y(x, Zz),
          y2 = this.nav.y(x + sn * 1.05, Zz + cs * 1.05);
        C.set(i.b, x, y + 0.02, Zz, p.a, -Math.atan2(y2 - y, 1.05) - 0.03, 0, 1);
      } else if (k === 'reifen') {
        const x = p.x + sn * 0.62 + cs * 0.12,
          Zz = p.z + cs * 0.62 - sn * 0.12;
        p.roll = (p.roll || 0) + p.moving * 0.016 * 3.3;
        C.set(i.b, x, this.nav.y(x, Zz) + 0.31, Zz, p.a, p.roll, 0, 1);
      } else if (k === 'stab' || k === 'spiess') {
        const y = this.nav.y(p.x, p.z),
          l = (k === 'stab' ? 0.86 : 1.05) * 1;
        if (s?.y !== undefined) C.set(i.b, S[0], Math.max(p.y, y) + l, S[2], p.a, 0.12);
        else C.set(i.b, S[0], y + l + (k === 'stab' && p.moving > 0.05 ? Math.max(0, Math.sin(p.ph * TAU + 1)) * 0.07 : 0), S[2], p.a, k === 'stab' ? 0.08 : 0, 0, 1);
      } else if (k === 'sack' || k === 'heu') C.sub(i.b, b + 1, 0.23, 0.53, -0.04, 0.12, 0.05, 0.1, 1);
      else if (k === 'kreuzer') {
        HAND(C, b, -1, V);
        C.set(i.b, (S[0] + V[0]) / 2 + sn * 0.05, (S[1] + V[1]) / 2 + 0.01, (S[2] + V[2]) / 2 + cs * 0.05, p.a, -0.55);
      } else if (k === 'laute') C.sub(i.b, b + 1, 0.05, 0.08, 0.2, 0, 0, 0.95 + 0.0, 1);
      else if (k === 'trommel') C.sub(i.b, b + 1, 0, 0.04, 0.3, 0, 0.1, 0, 1);
      else if (k === 'floete') C.sub(i.b, b + 2, 0, 0.105, 0.17, 0, -0.75, 0, 1);
      else if (k === 'krug') C.set(i.b, S[0] + sn * 0.04, S[1] + 0.02, S[2] + cs * 0.04, p.a - 0.4, -(p.tip || 0) * 1.1, 0, 1);
      else if (k === 'schnur') {
        const r = p.carry;
        if (!r) {
          C.hide(i.b);
          continue;
        }
        C.pt(r.b, 0, 2.3, 0.1, V);
        const d = V[1] - WL + 0.02;
        C.set(i.b, V[0], V[1], V[2], 0, 0, 0, 1, Math.max(0.1, d + Math.sin(t * 1.7 + p.o) * 0.02));
      } else if (k === 'angel') {
        if (s?.k === 'angeln') {
          HAND(C, b, -1, V);
          C.set(i.b, S[0], S[1], S[2], p.a, 0.95 + Math.sin(t * 0.7 + p.o) * 0.02);
        } else C.sub(i.b, b + 1, 0.17, 0.24, 0.23, 0, -0.75, 0, 1);
      } else if (s && ['feld', 'holz', 'fegen'].includes(s.k)) {
        // Stiel läuft durch beide Hände
        HAND(C, b, -1, V);
        let dx = V[0] - S[0],
          dy = V[1] - S[1],
          dz = V[2] - S[2];
        const l = hyp(dx, dy, dz) || 1;
        A[0] = S[0] + dx / l;
        A[1] = S[1] + dy / l;
        A[2] = S[2] + dz / l;
        F[0] = sn;
        F[1] = 0.2;
        F[2] = cs;
        if (l < 0.06 || (s.k === 'holz' && p.hit > 0.6)) {
          C.set(i.b, S[0], S[1], S[2], p.a, 0.2, 0);
          continue;
        }
        // Schneide zeigt nach vorn: Stab von oben (linke Hand) nach unten (rechte Hand)
        C.limb(i.b, A, S, F, 1);
        const o = i.b * 12;
        C.M[o + 3] = S[0];
        C.M[o + 7] = S[1];
        C.M[o + 11] = S[2];
      } else {
        // geschultert
        C.sub(i.b, b + 1, 0.17, 0.36, 0.02, 0, 2.15, 0, 1);
      }
    }
    if (p.T > 0 && s?.k !== 'feld' && s?.k !== 'tisch' && s?.k !== 'feuer') p.tip = 0;
  }
}
const S = [0, 0, 0],
  V = [0, 0, 0],
  A = [0, 0, 0],
  F = [0, 0, 0],
  AN0 = 0.07;
