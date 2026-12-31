// Welt: Liste von Dingen. Ändert sich etwas, werden nur die Bauten neu erzeugt, deren Umgebung betroffen ist.
import * as T from '../vendor/three.webgpu.js';
import { takt, G, Frame, netz, entlasse, abdruck } from './geo.js';
import { pieceMat, bauU, SIZE, WL, U } from './shade.js';
import { BILD, STUFE } from './mass.js';
import { umkreis, teile as fluegelTeile } from './fluegel.js';
import { kirchTeile } from './kirche-hand.js';
import { hyp, inside, half, FOOT, KLEIN, LEICHT, sample, rng, clamp, TAU, hex, local, kenn } from './util.js';
import { joins, solid, stamp } from './join.js';
import { house, tower, keep, mill } from './house.js';
import { church } from './church.js';
import { path, wall, pathHeights } from './lines.js';
import { DECO, field } from './props.js';
import { abbey, inn, smithy, ruin, market, jetty } from './build2.js';
import { Nature } from './nature.js';
import { Between } from './between.js';
import { Fugen } from './fuge.js';
import { Verbund } from './verbund.js';
import * as umbau from './umbau.js';
import { erbe } from './umbau-flaeche.js';
import { PAL } from './parts.js';
import { plan, stages, quick, works, AFTER, strecke } from './site.js';
import { Crew } from './crew.js';
import { Faden } from './faden.js';
import { strahl } from './strahl.js';
import { Zutaten } from './zutat.js';
const WIND = 0.65,
  HALME = new Set(['field', 'gartenbeet', 'obstgarten']),
  NIX = new T.Vector3();
import { LAND, verbaut, nasseGraeben, join } from './land.js';
import { segD } from './fort-plan.js';
import { koerper, schirm, raus, laeufe } from './fort-verbund.js';
import { BUILD, TEILE, MALEN, FREI, HOCH, OFFEN } from './extra.js';
import { tend, HAFEN } from './harbor-plan.js';
import { pflege } from './speicher-plan.js';
import { male, aufPlatz } from './square.js';
export const topOf = (b) =>
  HOCH[b.t]
    ? HOCH[b.t](b)
    : b.t === 'ruin'
    ? 0.5
    : b.t === 'market' || b.t === 'smithy' || b.t === 'inn' || b.t === 'abbey'
      ? b.h * 2.6 + 2.5
      : b.t === 'speicher' ? b.h * 2.3 + b.w * 0.7 + 0.5 : b.t === 'house' ? b.h * 2.6 + Math.min(b.w, b.d) * 0.55 : b.t === 'barn' ? 3.4 + Math.min(b.w, b.d) * 0.5 : (b.h || 0) * 2.7 + 2;
const bauen = (it, c) =>
  (
    ({ house, barn: house, tower, keep, church, mill, path, wall, field, abbey, inn, smithy, ruin, market, jetty })[it.t] ||
    BUILD[it.t] ||
    ((it, c) => {
      const g = new G(it.seed),
        y = it.k === 'boat' ? Math.max(c.y0, WL + 0.02) : c.y0;
      DECO[it.k](g, new Frame(it.x, y, it.z, it.rot || 0), rng(it.seed, 2));
      g.out.top = y + 2.5;
      return g;
    })
  )(it, c);
// it.um: Umbauten am Gebäude selbst, siehe umbau.js
export const buildAny = (it, c) => (it.um ? umbau.nach(bauen(umbau.vor(it, c), c), it, c) : bauen(it, c));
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
  const r = it.fluegel ? umkreis(it) : it.r && it.t !== 'flower' ? it.r : it.w ? hyp(it.w, it.d) / 2 : 1.5;
  return [it.x - r, it.z - r, it.x + r, it.z + r];
};
// Form ohne Ort
const n0 = (it) => kenn({ ...it, x: 0, z: 0 });
const RAND = 9; // Meter um das Gezogene, in denen sich der Boden ändern kann
const near = (a, b, m) => a[0] - m < b[2] && a[2] + m > b[0] && a[1] - m < b[3] && a[3] + m > b[1];
// Kennung eines Teils: sein Angelpunkt, gerundet
export const pids = (P, A, n) => {
  const o = new Int32Array(n),
    q = (v, i) => Math.round((P[v * 3 + i] + (A[v * 4 + i] * 16) / 32767) * 40 + 0.23);
  for (let i = 0, v = 0; i < n; i++, v += 4) o[i] = (q(v, 0) * 73856093) ^ (q(v, 1) * 19349663) ^ (q(v, 2) * 83492791);
  return o;
};
const pid = (g) => (g.userData.pid ??= g.attributes.aP ? pids(g.attributes.position.array, g.attributes.aP.array, g.userData.n) : null);
// Was ist neu? Liefert die Kennungen der neuen Teile, null heißt: nichts zu zeigen
export function fresh(old, neu, still, all) {
  if (!old || !neu) return null;
  const S = new Set(old),
    F = new Set(),
    n = neu.length,
    on = new Uint8Array(n);
  let k = 0;
  for (let i = 0; i < n; i++) {
    const h = neu[i];
    if (!S.has(h) || still?.has(h)) {
      F.add(h);
      on[i] = 1;
      k++;
    }
  }
  return k < 6 || (k > n * 0.45 && !all) ? null : { F, on };
}
export class World {
  constructor(scene, terrain) {
    this.s = scene;
    this.T = terrain;
    this.items = [];
    this.M = new Map();
    this.ruckT = 0; // zuletzt in der Hand bewegt
    this.stumm = new Set(); // hier stand die Vorschau schon genauso, es soll nichts mehr aufploppen
    this.virt = new Map(); // Teile zusammengesetzter Dinge (Stadtmauer), stehen nicht in items
    this.lite = new Map(); // deren Ganzes wird gerade gezogen: Teile vorerst in leichter Fassung
    this.id = 1;
    this.zwT = -1e9; // wann zuletzt die Zwischenräume drankamen
    this.tv = 0; // Gelände überall neu
    this.lv = 0; // Gelände irgendwo zur Ruhe gekommen, für Leute und Tiere
    this.pv = new Map();
    this.hot = [];
    this.queue = [];
    this.mat = pieceMat();
    this.nat = new Nature(scene);
    this.now = 0;
    this.paths = [];
    this.on = () => {};
    this.wheelG = this.mkWheel();
    this.wind = WIND;
    this.btw = new Between(this);
    this.fuge = new Fugen(this);
    this.verbund = new Verbund(this);
    this.draft = new Set(); // Häuser, die gerade gezogen werden: stehen nur im Rohbau
    this.sites = new Map(); // laufende Baustellen: Beginn, Dauer, Bauplan
    this.pool = [];
    this.todo = [];
    this.crew = new Crew(this);
    this.zu = new Zutaten(this); // was der Spieler im Detailmodus angebracht hat
  }
  // Baustelle für frisch gezogene Bauten, in dieser Reihenfolge entlang der Straße. step: Sekunden Versatz
  site(ids, step = 0.5) {
    const calm = this.crew.calm.matches;
    let i = 0;
    for (const id of ids) {
      this.draft.delete(id);
      this.lite.delete(id);
      if (!this.get(id)) continue;
      this.sites.set(id, { id, at: this.now + 0.05 + i++ * step * (calm ? 0.4 : 1), t: -1, T: 1, dy: 0, done: false, calm });
      const n = this.M.get(id);
      if (n) n.key = '';
    }
    this.sync();
  }
  // Ein Ganzes ist fertig gezogen: seine Teile wieder in voller Pracht
  voll(id) {
    this.lite.delete(id);
    for (const v of this.virt.values()) if (v.of === id) this.hot.push(bb(v));
    const it = this.byId.get(id);
    if (it && !TEILE[it.t]) this.hot.push(bb(it));
    this.sync();
  }
  // Steht das Haus fertig da?
  ready(id) {
    return !this.draft.has(id) && (this.sites.get(id)?.done ?? true);
  }
  // Baustelle auflösen
  close(id) {
    const n = this.M.get(id);
    this.sites.delete(id);
    if (!n) return;
    n.bau = n.todo = null;
    this.clear(n);
  }
  clear(n) {
    if (n.ex) {
      entlasse(n.ex);
      n.ex = null;
    }
    if (n.gm && !n.bau) {
      this.back(n.gm);
      n.gm = null;
    }
  }
  // Für alles, was gerade wächst: ein gemeinsames Material, eigene Werte je Bauwerk
  mats() {
    const g = this.pool.pop();
    if (g) return g;
    return { u: bauU(), m: (this.bm ??= pieceMat({ bau: 1 })) };
  }
  back(g) {
    if (this.pool.length < 24) this.pool.push(g);
  }
  wear(mesh, g) {
    mesh.material = g ? g.m : this.mat;
    mesh.userData.bau = !!g;
    mesh.userData.bu = g?.u;
  }
  // Ab jetzt rechnet ein Nebenfaden die Baupläne
  nebenher() {
    this.faden ??= new Faden(this);
    this.sacht = true;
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
    return this.items.find((x) => x.id === id) || this.virt.get(id);
  }
  pathNear(x, z, m, self) {
    for (const p of this.paths) {
      if (p.id === self || x < p.b[0] - m || x > p.b[2] + m || z < p.b[1] - m || z > p.b[3] + m) continue;
      const w = p.w / 2 + m;
      for (const q of p.pts) {
        // erst grob ohne Wurzel
        const a = q.x - x,
          b = q.z - z;
        if (a < w && a > -w && b < w && b > -w && hyp(a, b) < w) return true;
      }
    }
    return false;
  }
  ctx(it, bs, ws, ps, kl = []) {
    const T = this.T,
      h = it.gm !== undefined ? (x, z) => T.hz(x, z) : (x, z) => T.h(x, z),
      w = this,
      c = { G, h, wind: WIND, paths: ps, wet: false, y0: 0, ymin: 0 };
    if (it.x !== undefined && it.t !== 'field') {
      const l = [h(it.x, it.z)];
      for (const q of it.fluegel ? fluegelTeile(it) : []) for (const u of [-1, 1]) for (const v of [0, 1]) l.push(h(...((p) => [p[0], p[2]])(new Frame(q.x, 0, q.z, q.rot).p((u * q.w) / 2, 0, (v * q.d) / 2))));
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
    if (it.gm !== undefined) c.y0 = c.ymin = it.gm;
    c.bs = bs;
    c.ws = ws;
    c.J = this.J?.get(it.id);
    if (c.J) c.y0 = c.J.y0;
    // steht mit dem Fuß im Wasser: es zählt der Boden unter der Mitte
    if (it.t === 'speicher') c.y0 = Math.max(h(it.x, it.z) + 0.05, WL + 0.45);
    c.plan = (id) => w.J?.get(id);
    c.fuss = (id) => w.J?.get(id)?.y0 ?? w.base(w.byId.get(id));
    c.hit = (x, y, z) =>
      c.K?.some((k) => k.in(x, y, z, 0.35, 0.1)) ||
      bs.some((b) => {
        const p = w.J?.get(b.id);
        return p ? solid(p, x, y, z, 0.05) || !!p.fluegel?.some((q) => solid(q, x, y, z, 0.05)) : inside(b, x, z, 0.05) && y < T.h(b.x, b.z) + topOf(b);
      });
    c.belegt = (x, z) => this.schiffe?.belegt(x, z);
    c.free = (x, z, m = 0.15, self) =>
      !bs.some((b) => inside(b, x, z, m + 0.15)) &&
      !kl.some((b) => inside(b, x, z, m)) &&
      !w.pathNear(x, z, m, self) &&
      !(self && (aufPlatz(x, z, -0.1, w) || verbaut(x, z))) && // Randsteine nicht quer über den Platz
      !ws.some((l) => l.pts.some((q) => hyp(q.x - x, q.z - z) < (l.it.th || 0.55) + m));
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
  // Steht hier ein Stück Stadtmauer?
  mauer(x, z, m = 0.7) {
    if (verbaut(x, z)) return true;
    for (const p of this.virt.values())
      if (p.pts ? segD(p.pts[0], p.pts[1], x, z) < p.th + m : hyp(p.x - x, p.z - z) < (p.r || p.w / 2) + m) return true;
    return false;
  }
  // Alles Gebaute, Festungen in ihre Teile zerlegt
  get all() {
    return [...this.items.filter((i) => !TEILE[i.t]), ...this.virt.values()];
  }
  base(it) {
    return this.ctx({ ...it, id: null }, [], [], []).y0;
  }
  // Gelände hat sich nur im Bereich b bewegt
  ground(b) {
    this.hot.push(b);
    for (const p of this.paths) if (near(p.b, b, 1)) this.pv.set(p.id, (this.pv.get(p.id) || 0) + 1);
  }
  // Hängt ein Teil der Stadtmauer an einem Haus, zählt auch dessen Bauplan zu seiner Umgebung
  anhang(it, nb) {
    let s = '';
    const k = (id) => {
      const p = this.J.get(id);
      if (p) s += [p.sig, p.it.w, p.it.d, p.it.h].join();
    };
    if (it.hid !== undefined) k(it.hid);
    // die Hofmauer liest den ganzen Bauplan des Hauses
    if (it.t === 'forth') {
      const b = this.byId.get(it.hid);
      s += kenn(b) + this.base(b).toFixed(2);
    }
    if (it.t === 'fortw') for (const a of it.an || []) if (a) k(a.id);
    // Höhen der Mauern daneben: sie können sich ändern, ohne dass sich am Haus der Boden rührt
    if (this.geo && (FOOT[it.t] || it.hid !== undefined || it.t === 'wall'))
      for (const o of it.pts && it.hid !== undefined ? [it] : nb)
        if (o.gm === undefined && (o.t === 'fortw' || o === it)) {
          const L = (this.geo.lauf ??= new Map());
          let y = L.get(o);
          if (!y) L.set(o, (y = laeufe(o, this.geo.h).runs.map((r) => r.a.toFixed(1) + r.y.toFixed(1)).join()));
          s += y;
        }
    return s;
  }
  // Was ein Bau von seiner Lage weiß, ohne ihn zu bauen: Boden und Wege wie in werk()
  umfeld(it) {
    const b = bb(it);
    return this.ctx(it, [], [], this.paths.filter((p) => p.id !== it.id && near(b, p.b, 8)));
  }
  // Umgebung prüfen und Neubau einreihen; act = Ding, das gerade gezogen wird (sofort)
  // Geladener oder zurückgeholter Stand: bleibt genau so, niemand plant um
  ruhig() {
    this.still = true;
    try {
      this.sync();
    } finally {
      this.still = false;
    }
  }
  // full: true alles, false nur das Gezogene, 'zug' alles, aber in der Hand über mehrere Bilder verteilt
  sync(act = null, full = true) {
    // Kai, Weg und Mauer ändern an Dächern und Verbindungen der Häuser wenig. In der Hand kommen beide darum erst in den Bildern nach dem
    // vollen Abgleich dran, jedes für sich. Beim Loslassen rechnet full = true alles in einem Zug, das Ergebnis ist dasselbe
    const D = act || (full === 'zug' ? this.zugD : null), // ohne act: das Gelände gleitet, während jemand zieht
      kurz = full !== true && this.hand && !!this.J && (D?.t === 'kai' || D?.t === 'path' || ((D?.t === 'fort' || D?.t === 'wall') && !!this.seen?.has(D.id))); // eine Mauer, die gerade erst gezeichnet wird, nicht
    let nach = kurz ? (full ? 0 : this.nach || 0) : 3; // 2: Dächer, 1: Verbindungen, 3: beides
    this.nach = kurz ? (full ? 2 : Math.max(0, nach - 1)) : 0;
    this.zugD = kurz ? D : null;
    // Ein Haus in der Hand: sein Dach folgt jeder Bewegung, die Verbindungen ringsum kommen alle paar Bilder nach
    const haus = !kurz && full !== true && this.hand && !!this.J && !!act && !!FOOT[act.t] && !!this.M.get(act.id)?.mesh;
    if (haus) {
      nach = !full && performance.now() - (this.vbT || 0) > 90 ? 3 : 2;
      this.nach = nach === 3 ? 0 : 1;
      this.zugD = act;
    }
    if (nach & 1) this.vbT = performance.now();
    full = !!full;
    this.zu.neu = true;
    stamp(this.items);
    // Beim Ziehen (full = false) nur anfassen, was gebraucht wird
    const lazy = (f) => {
        const m = new Map();
        return { get: (id) => m.get(id) ?? (m.set(id, f(this.byId.get(id))), m.get(id)) };
      },
      J = lazy(kenn),
      B = lazy(bb);
    // Zieht jemand am Kai, formt der Nebenfaden den Boden mit und schickt ihn, siehe boden in faden.js. In tick folgt dann noch einmal alles
    this.bodenOffen = !!(this.hand && this.faden?.steht0() && (this.bodenOffen || (act?.t === 'kai' && this.M.get(act.id)?.mesh)));
    if (this.bodenOffen) {
      this.bodenOffenSeit = true;
      this.faden.bodenT = 0;
    } else {
      const F = this.faden,
        fertig = !!F?.bodenDa(),
        d = this.T.mold(this.items, false, fertig);
      if (fertig) F.zahl.boden = (F.zahl.boden || 0) + 1;
      this.bodenNr = (this.bodenNr || 0) + 1;
      // hat sich nichts geändert, steht der Boden drüben noch wie hier
      if (F && !d && F.lageNr === this.bodenNr - 1) F.lageNr++;
      this.bodenOffenSeit = false;
    }
    pflege(this); // Speicherstädte ebenso
    tend(this); // Häfen stellen Speicher und Anleger auf
    this.byId = new Map(this.items.map((i) => [i.id, i]));
    // Umkreis aller Änderungen seit dem letzten vollen Abgleich; nur dort Nachbarschaften vergleichen
    let zone = null;
    if (full) {
      const p = this.seen,
        s = new Map();
      zone = p && this.seenTv === this.tv ? [] : null;
      for (const it of this.items) {
        const e = [J.get(it.id), B.get(it.id)],
          o = p?.get(it.id);
        s.set(it.id, e);
        if (zone && o?.[0] !== e[0]) zone.push(e[1], ...(o ? [o[1]] : []));
      }
      zone?.push(...this.hot);
      this.hot = [];
      if (zone) for (const [id, o] of p) if (!s.has(id)) zone.push(o[1]);
      this.seen = s;
      this.seenTv = this.tv;
    }
    for (const id of this.draft) if (!this.byId.has(id)) this.draft.delete(id);
    if (act && TEILE[act.t]) this.lite.set(act.id, this.lite.get(act.id) === Infinity ? Infinity : performance.now());
    // schwere Bauten erst leicht, wenn wirklich gezogen wird: ein einzelner Klick baut gleich fertig
    if (act && LEICHT[act.ba || act.t]) {
      const t = performance.now();
      if (this.hand || (this.zug?.id === act.id && t - this.zug.t < 500)) this.lite.set(act.id, t);
      this.zug = { id: act.id, t };
    }
    this.netze(J, B);
    const solid = [...this.items.filter((i) => i.t !== 'tree' && i.t !== 'flower' && !LAND[i.t] && !TEILE[i.t]), ...[...this.virt.values()].filter((i) => i.t !== 'tree')],
      alive = new Set(solid.map((i) => i.id)),
      ext = solid.filter((o) => o.t !== 'deco' && KLEIN[o.t] !== 1 && !(o.of && this.lite.has(o.of))),
      zieht = [...this.lite.values()].includes(Infinity);
    // Kleine Pflanzen und Bodenbild erst nachziehen, wenn die Hand ruht
    if (zieht) this.T.nx = this.maskT = performance.now() + 250;
    for (const [id, m] of this.M)
      if (!alive.has(id)) {
        this.drop(m);
        this.M.delete(id);
        this.sites.delete(id);
        this.dirty = true;
      }
    // auch die Baustelle eines Baus, der schon wieder weg ist, bevor sein erstes Modell stand
    for (const id of this.sites.keys()) if (!this.byId.has(id)) this.sites.delete(id);
    if (nach > 1) {
      this.J = joins(this.items, (i) => this.base(i), this.virt);
      this.fuge.sync(this.J.fugen, act);
    }
    // auch dort neu prüfen, wo das Gezogene zuletzt stand
    const vz = full ? zone && [...zone] : act && [B.get(act.id)];
    if (vz && this.zugB) vz.push(this.zugB);
    this.zugB = act && B.get(act.id);
    if (act && this.hand) for (const z of [this.handB, this.zugB]) this.malB = join(this.malB, z || this.zugB); // hier malt paint den Boden neu
    if (act) this.handB = this.zugB;
    // was die Verbindungen noch nicht gesehen haben, null heißt alles
    this.vzOffen = !vz || this.vzOffen === null ? null : [...(this.vzOffen || []), ...vz];
    this.vzVoll ||= full || kurz; // ein voller Abgleich steckt mit drin
    if (nach & 1) {
      this.verbund.sync(this.vzOffen, this.vzVoll ? null : act);
      this.vzOffen = undefined;
      this.vzVoll = false;
    }
    // beim Ziehen sofort: das Ding selbst und Häuser, deren Anschluss sich gerade ändert
    const jn = (i) => (i.of && this.M.get(i.id)?.pj !== J.get(i.id)) || this.M.get(i.id)?.key === '' || (this.M.get(i.id)?.jk ?? '') !== (this.J.get(i.id)?.key ?? '') || (full && (this.M.get(i.id)?.vk ?? '') !== this.verbund.key(i.id)),
      list = !full
        ? solid.filter((i) => i === act || jn(i) || this.draft.has(i.id))
        : zone
          ? solid.filter((i) => i === act || jn(i) || !this.M.has(i.id) || zone.some((z) => near(B.get(i.id), z, 9)))
          : solid;
    const t0 = performance.now();
    if (act && this.hand) this.ruckT = t0;
    // Nachbarn kommen nur aus der Gegend dessen, was geprüft wird
    let um = null;
    for (const it of list) um = join(um, B.get(it.id));
    const nah = um ? ext.filter((o) => near(um, B.get(o.id), 8)) : [];
    for (const it of list) {
      if (it.pts && it.pts.length < 2) continue;
      // Anbauten der Stadtmauer kommen erst, wenn das Haus steht
      if (it.hid !== undefined && !this.ready(it.hid)) {
        const m = this.M.get(it.id);
        if (m) this.drop(m), this.M.delete(it.id);
        this.queue = this.queue.filter((q) => q.it.id !== it.id);
        continue;
      }
      if (FREI[it.t]) {
        const roh = this.draft.has(it.id),
          key = FREI[it.t].form(it) + (roh ? 'roh' : ''),
          job = { it, key, sig: key, hh: '', nb: [], act: it === act };
        this.queue = this.queue.filter((q) => q.it.id !== it.id);
        if (this.M.get(it.id)?.key !== key) roh || it === act ? this.make(job) : this.queue.push(job);
        continue;
      }
      const b = B.get(it.id),
        nb = nah.filter((o) => o !== it && o.t !== 'forta' && o.t !== 'forth' && !FREI[o.t] && !(o.of && o.of === it.of) && near(b, B.get(o.id), o.t === 'path' ? 8 : 2.5));
      let hh = '';
      if (it.gm !== undefined);
      else if (it.pts) for (const p of sample(it.pts, 2)) hh += this.T.h(p.x, p.z).toFixed(1);
      else
        for (let i = 0; i <= 4; i++)
          for (let j = 0; j <= 4; j++) hh += this.T.h(b[0] + ((b[2] - b[0]) * i) / 4, b[1] + ((b[3] - b[1]) * j) / 4).toFixed(1);
      const sig = J.get(it.id) + nb.map((o) => J.get(o.id)).join() + this.anhang(it, nb) + (this.draft.has(it.id) ? 'roh' : this.lite.has(it.of) || this.lite.has(it.id) ? 'leicht' : '') + this.verbund.key(it.id),
        key = sig + hh + (this.J.get(it.id)?.key ?? ''),
        m = this.M.get(it.id);
      // Steht das Gelände wieder still, kommt neu, was unterwegs gebaut wurde: sonst hinge die Form von der Zahl der Bilder ab
      if (m && m.key === key && !(m.fliesst && !this.T.mv)) {
        // ein älterer Auftrag für einen anderen Stand ist damit hinfällig
        this.queue = this.queue.filter((q) => q.it.id !== it.id || q.key === key);
        continue;
      }
      const job = { it, key, sig, hh, nb, act: it === act, pj: it.of && J.get(it.id), J: this.J.get(it.id), vb: this.verbund.V.get(it.id), fla: it.um?.fl?.l, fl: it.gm === undefined && this.T.unruhig(bb(it), 4), form: n0(it), fluegel: JSON.stringify(it.fluegel) };
      if (this.draft.has(it.id) && OFFEN[it.t] !== 2) this.shell(job);
      else if (act && it.of === act.id && performance.now() - t0 < 6 && !(it.t === 'speicher' && m?.mesh && this.faden?.kann(job))) {
        this.make(job);
        this.queue = this.queue.filter((q) => q.it.id !== it.id);
      } else if (it === act && !(this.sanft && this.faden?.kann(job))) { // sanft: ein eigener Umbau entsteht im Nebenfaden, das Bild bleibt flüssig
        if (this.glide(m, it)) continue;
        // gleitet weiter, während im Nebenfaden der neue Stand entsteht
        if (this.faden?.kann(job) && this.glide(m, it, true)) {
          if (!this.queue.some((q) => q.it.id === it.id)) this.queue.unshift(job);
          continue;
        }
        // Kai, Speicher und Häuser entstehen auch in der Hand im Nebenfaden. Was dort schon läuft, wird fertig und gezeigt, dann folgt der
        // nächste Stand. Ein Haus, das nur den Platz wechselt, geht derweil schon mit
        if (this.hand && FOOT[it.t]) this.mit(m, it);
        if ((it.t === 'kai' || it.t === 'speicher' || (this.hand && FOOT[it.t])) && m?.mesh && !m.roh && this.faden?.kann(job)) {
          const i = this.queue.findIndex((q) => q.it.id === it.id);
          if (i < 0) this.queue.unshift(job);
          else if (this.queue[i].an) this.folgt = it;
          else this.queue[i] = job;
          continue;
        }
        this.queue = this.queue.filter((q) => q.it.id !== it.id);
        this.make(job);
      } else {
        const i = this.queue.findIndex((q) => q.it.id === it.id),
          q = this.queue[i];
        // derselbe Auftrag ist schon unterwegs
        if (q?.an && q.key === key && !(q.fl && !this.T.mv)) q.it = it;
        else i >= 0 ? (this.queue[i] = job) : this.queue.push(job);
      }
    }
    this.queue = this.queue.filter((q) => alive.has(q.it.id));
    if (this.faden) this.queue.length ? this.faden.lage() : (this.faden.steht = false);
    this.eben = this.hand;
    // angefangene Zwischenräume gelten nicht mehr
    if (this.zw) {
      this.zw = null;
      this.dirty = true;
    }
    if (full) {
      // Aufgeschobene Bereiche sammeln, null heißt alles
      this.natZ = !zone || this.natZ === null ? null : [...(this.natZ || []), ...zone];
      if (this.hand) this.nat.spaet = true;
      else this.baeume(this.now);
    }
    this.masks();
  }
  baeume(now) {
    umbau.platz(this.M);
    this.nat.sync(this, now, this.natZ);
    this.natZ = undefined;
  }
  // Wege samt Höhen und die Teile zusammengesetzter Dinge, auch im Nebenfaden
  netze(J, B) {
    const old = new Map(this.paths.map((p) => [p.id, p]));
    this.paths = this.items
      .filter((i) => i.t === 'path' && i.pts.length > 1)
      .map((it) => {
        const k = J.get(it.id) + this.tv + '.' + (this.pv.get(it.id) || 0),
          o = old.get(it.id);
        if (o && o.key === k) return o;
        return { id: it.id, key: k, w: it.w, it, b: B ? B.get(it.id) : bb(it), pts: pathHeights(it, (x, z) => this.T.h(x, z)) };
      });
    this.virt = new Map();
    // Stadtmauern zuletzt: sie richten sich nach allem anderen
    const teile = this.items.filter((it) => TEILE[it.t] && (!it.pts || it.pts.length > 1)),
      mauern = teile.filter((it) => it.t === 'fort');
    this.geo = null;
    for (const it of [...teile.filter((it) => it.t !== 'fort'), ...mauern]) {
      if (it.t === 'fort') this.geo ??= { h: (x, z) => this.T.h(x, z), base: (b) => this.base(b), virt: [...this.virt.values()] };
      for (const p of umbau.teile(it, TEILE[it.t](it, this))) if (!p.pts || p.pts.length > 1) erbe(it, p, (x, z) => this.T.hz(x, z)), this.virt.set(p.id, p), this.byId.set(p.id, p); // eine Auffahrt aus einem Punkt ist keine
    }
    // Wege, die zu einem Ganzen gehören (Auffahrt zur Festung)
    for (const it of this.virt.values())
      if (it.t === 'path') {
        const k = kenn(it) + it.gm + (this.pv.get(it.id) || 0),
          o = old.get(it.id);
        this.paths.push(o?.key === k ? o : { id: it.id, key: k, w: it.w, it, b: bb(it), pts: pathHeights(it, (x, z) => this.T.hz(x, z)) });
      }
  }
  // Wird etwas nur verschoben, gleitet das fertige Modell mit; neu gebaut wird dabei nur so oft, wie es flüssig bleibt
  glide(m, it, egal) {
    if (!m?.mesh || m.roh || it.pts || (m.jk ?? '') !== (this.J.get(it.id)?.key ?? '') || (!egal && performance.now() - m.t > Math.max(40, m.cost * 5)) || !this.mit(m, it)) return false;
    this.late = it;
    return true;
  }
  // Steht das Modell nur woanders, geht es mit
  mit(m, it) {
    if (!m?.mesh || m.roh || it.pts || n0(it) !== m.shape) return false;
    const y = this.T.h(it.x, it.z) - this.T.h(m.x, m.z);
    m.mesh.position.set(it.x - m.x, y, it.z - m.z);
    for (const [a] of m.anim) a.position.copy(a.userData.p).add(m.mesh.position);
    if (m.ex) {
      m.ex.position.copy(m.mesh.position);
      if (m.bau) m.bau.dy = y;
    }
    this.frisch = true; // der Schatten geht mit, siehe main.js
    return true;
  }
  // Was die Baustelle über ihre Umgebung wissen muss
  env(c, bs, s) {
    return {
      h: c.h,
      at: s?.at,
      free: (x, z, m = 0) => !bs.some((b) => inside(b, x, z, m)),
      path: (x, z, m = 0) => this.pathNear(x, z, m),
      state: (id) => {
        id = this.J?.get(id)?.it.haus ?? id; // ein Flügel ist so weit wie sein Haus
        const o = this.sites.get(id);
        return this.draft.has(id) || (!o && !this.M.has(id)) ? 'roh' : o?.S && !o.done ? o : o && !o.S ? 'roh' : 'da';
      },
    };
  }
  // Rohbau beim Ziehen: leicht genug für jede Mausbewegung
  shell({ it, key, nb }) {
    const bs = nb.filter((o) => FOOT[o.t]),
      c = this.ctx(it, bs, [], []),
      o = this.M.get(it.id);
    let mesh = null,
      n = { key, jk: c.J?.key, roh: true, out: { smoke: [], lamps: [], anim: [], fire: [] }, anim: [], grow: o?.roh ? o.grow : this.now, dur: 0.45 };
    try {
      const { g } = works(plan(it, c.J, c, c.y0 + topOf(it)), false, this.env(c, bs));
      if (!g.empty) mesh = new T.Mesh(g.geometry(), this.mat);
    } catch (e) {
      console.error('Rohbau', it.t, e);
      (this.errors ??= []).push('roh ' + it.t + ': ' + e.message);
    }
    if (mesh) {
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.id = it.id;
      this.s.add(mesh);
      n.mesh = mesh;
      if (n.grow !== null) this.pop(n);
    }
    if (o) this.drop(o);
    else this.on('built', it);
    this.M.set(it.id, Object.assign(n, { x: it.x, z: it.z, shape: '', t: 0, cost: 0 }));
  }
  // kurz von unten nach oben aufploppen
  pop(n) {
    const g = (n.gm = this.mats()),
      b = n.mesh.geometry.boundingBox,
      lo = Math.max(b.min.y, b.max.y - 14);
    g.u.uPop.value.set(lo, Math.max(1, b.max.y - b.min.y), 0);
    g.u.uLit.value = 1;
    this.wear(n.mesh, g);
  }
  // Bauplan eines Bauwerks für sich allein, ohne Nachbarn: { g, y0 }. Danach richtet sich, was an seine Wände anschließt
  bauplan(id) {
    const it = this.byId.get(id),
      L = (this.plaene ??= new Map());
    if (!it || FREI[it.t]) return null;
    const c = this.ctx(it, [], [], []),
      k = kenn(it) + c.y0.toFixed(2) + c.ymin.toFixed(2);
    let p = L.get(id);
    if (p?.k !== k) {
      c.lo = false;
      c.verbund = [];
      c.K = [];
      try {
        const g = buildAny(it, c);
        p = { k, g: { D: [g.D[0].slice(0, g.n * 12), g.D[1].slice(0, g.n * 16), g.D[2].slice(0, g.n * 6)], n: g.n }, y0: c.y0 };
      } catch (e) {
        p = { k, g: null };
      }
      L.delete(id);
      L.set(id, p);
      if (L.size > 6) L.delete(L.keys().next().value);
    }
    return p.g ? p : null;
  }
  // Bauplan ausführen: Bauteile, Umgebung und Häuser nebenan
  // roh0: ohne Oberflächen und Löcher, für die Vorschau in umbau-flaeche-wahl.js
  werk({ it, nb, vb }, roh0) {
    const bs = nb.filter((o) => FOOT[o.t]),
      ps = this.paths.filter((p) => (p.id === it.id ? false : nb.some((o) => o.id === p.id))),
      ws = nb.filter((o) => (o.t === 'wall' && o.pts.length > 1) || o.of).map((o) => (o.pts ? { pts: sample(o.pts, 0.7), it: o } : { pts: [o], it: { th: o.r || o.w / 2 } }));
    const c = this.ctx(it, bs, ws, ps, nb.filter((o) => KLEIN[o.t]));
    // Stadtmauern, die an das Bauwerk stoßen
    if (FOOT[it.t] || it.t === 'wall') {
      const K = nb.filter((o) => o.t === 'fortw' && o.gm === undefined).map((o) => koerper(o, c.h));
      c.K = [...K, ...nb.filter((o) => o.t === 'fortb' && o.hid === it.id).map(schirm)];
      c.weg = FOOT[it.t] && K;
    }
    c.lo = this.lite.has(it.of) || this.lite.has(it.id);
    c.roh0 = roh0;
    c.verbund = vb?.l || [];
    c.bauplan = (id) => this.bauplan(id);
    if (it.t === 'path') {
      c.self = this.paths.find((p) => p.id === it.id)?.pts;
      if (!c.self) return;
    }
    if (FREI[it.t]) Object.assign(c, { roh: this.draft.has(it.id), bau: this.sites.has(it.id), W: this });
    try {
      const g = buildAny(it, c);
      if (c.h0) c.h = c.h0;
      if (c.weg?.length) raus(g, c.weg);
      return { g, c, bs };
    } catch (e) {
      console.error('Bau', it.t, it.k || '', e);
      (this.errors ??= []).push(it.t + ': ' + e.message);
    }
  }
  // Ist nur der Boden anders, wird still getauscht. Sonst zeigt fresh, was neu ist: was braucht der Nebenfaden dafür?
  vorab({ it, sig, hh, act }) {
    const o = this.M.get(it.id),
      s = this.sites.get(it.id);
    if (s && !s.done) return { s: true };
    if (!o?.mesh || o.roh || o.lo || this.lite.has(it.of) || this.lite.has(it.id) || (o.grow !== null && !o.new) || (o.sig === sig && (o.hh !== hh || o.fliesst) && o.grow === null)) return {};
    return { alt: { pid: pid(o.mesh.geometry), new: o.new, all: !act || o.h !== it.h } };
  }
  // Fingerabdruck dessen, was dasteht. Nichts, solange dort noch gebaut wird oder nur eine leichte Fassung steht
  abVon(it) {
    const m = this.M.get(it.id),
      s = this.sites.get(it.id);
    if (m?.mesh && !m.roh && !m.lo && !(s && !s.done) && !this.lite.has(it.of) && !this.lite.has(it.id)) return m.ab;
  }
  // Der Neubau sähe aus wie das, was dasteht: stehen lassen und nur den neuen Stand merken
  gleich({ it, key, sig, hh, nb, vb, pj, J, fla, fl, form }, ab) {
    const m = this.M.get(it.id);
    if (!ab || this.abVon(it) !== ab) return false;
    Object.assign(m, { key, sig, hh, nb, vb, pj, fla, fliesst: fl, jk: J?.key, vk: vb?.key, shape: form ?? n0(it) });
    return true;
  }
  // f: fertig gerechnet aus dem Nebenfaden
  make(job, f) {
    const { it, key, sig, hh, act, pj } = job,
      t0 = performance.now(),
      fr = FREI[it.t];
    if (this.late === it && (!f || (f.x === it.x && f.z === it.z))) this.late = null;
    const w = f ? { g: { n: f.n, D: f.D, out: f.out, empty: !f.n }, c: { h: (x, z) => (it.gm !== undefined ? this.T.hz(x, z) : this.T.h(x, z)), y0: f.y0, ymin: f.ymin, J: job.J, lo: this.lite.has(it.of) || this.lite.has(it.id) }, bs: job.nb.filter((o) => FOOT[o.t]) } : this.werk(job);
    if (!w) return;
    const { g, c, bs } = w,
      o = this.M.get(it.id);
    let mesh = null;
    if (!g.empty) {
      mesh = new T.Mesh(f ? netz(f.netz) : g.geometry(), this.mat);
      if (f) mesh.geometry.userData.pid = f.netz.pid;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.id = it.id;
      this.s.add(mesh);
    }
    const n = { key, sig, hh, fliesst: f ? job.fl : !fr && it.gm === undefined && this.T.unruhig(bb(it), 4), jk: c.J?.key, vk: job.vb?.key, nb: job.nb, vb: job.vb, fla: job.fla, mesh, out: g.out, anim: [], pj, lo: c.lo, roh: c.roh };
    if (f) n.ab = f.ab;
    else if (!fr && g.out.anim.some((a) => a.k === 'teil')) n.ab = abdruck(g);
    if (mesh) fr?.setz(mesh, it, g, this);
    if (mesh && it.of && !(STUFE && it.t !== 'wall')) mesh.geometry.userData.grob = 2.4; // lange Mauern aus vielen Teilen dürfen fern gröber werden
    else if (STUFE && mesh && HALME.has(it.t)) mesh.geometry.userData.grob = 0.4; // Halme sind schmal, ohne sie wäre das Feld braun
    for (const a of g.out.anim) {
      n.anim.push(this.drehteil(a, it.id));
    }
    let s = this.sites.get(it.id);
    if (s?.done) {
      this.close(it.id);
      s = null;
    }
    n.grow = null;
    n.h = it.h;
    n.fluegel = f ? job.fluegel : JSON.stringify(it.fluegel); // im Nebenfaden gebaut heißt: von eben, der Zug ist vielleicht schon weiter
    n.flT = o && o.fluegel !== n.fluegel ? t0 : o?.flT; // zuletzt am Flügel gezogen
    if (c.roh) n.grow = o ? o.grow : this.now;
    else if (s && mesh) this.raise(n, s, it, c, g, bs, o, f && job);
    else if (!o || o.roh) n.grow = this.now;
    else if (c.lo || o.lo) n.grow = c.lo ? o.grow : null;
    else if (o.mesh && mesh && (this.stumm.has(it.id) || (act && t0 - n.flT < 600))) n.grow = null; // ein Flügel folgt der Hand, statt aufzuploppen
    else if (o.grow !== null && !o.new) n.grow = o.grow;
    // nur das Gelände hat sich bewegt: still austauschen
    else if (o.sig === sig && (o.hh !== hh || o.fliesst) && o.grow === null) n.grow = null;
    else if (o.mesh && mesh) {
      const f = job.alt === o ? job.neu : fresh(pid(o.mesh.geometry), pid(mesh.geometry), o.new, !act || o.h !== it.h);
      if (f) {
        const b = mesh.geometry.boundingBox,
          lo = Math.max(b.min.y, b.max.y - 14);
        n.new = f.F;
        n.grow = o.grow ?? this.now;
        mesh.geometry.setAttribute('aS', job.alt === o ? takt(job.aS, 2) : quick(g, (q) => f.on[q], lo, Math.max(1, b.max.y - lo)));
        n.gm = this.mats();
        n.gm.u.uPop.value.z = n.gm.u.uLit.value = 1;
        this.wear(mesh, n.gm);
      } else if (fr && o.art !== it.k) n.grow = this.now;
    }
    if (n.grow !== null && mesh && !n.gm) this.pop(n);
    n.dur = 1.1;
    this.stumm.delete(it.id);
    if (o) this.drop(o);
    Object.assign(n, { art: it.k, x: f ? f.x : it.x, z: f ? f.z : it.z, shape: (f && job.form) ?? n0(it), t: performance.now(), cost: performance.now() - t0 });
    this.M.set(it.id, n);
    if (umbau.anders(o, n)) {
      // Bäume weichen dem Umbau, sobald die Hand ruht
      if (this.natZ !== null) this.natZ = [...(this.natZ || []), bb(it)];
      this.nat.spaet = true;
    }
    if (f && (n.x !== it.x || n.z !== it.z)) this.glide(n, it, true); // inzwischen weitergezogen
    if (key === '?') this.hot.push(bb(it)); // Umgebung stimmte nicht ganz: beim nächsten Abgleich noch einmal
    this.dirty = this.zu.neu = this.verbund.offen = this.frisch = true;
    this.on('built', it, n);
  }
  // Mühlrad, Flügel oder eigenes bewegtes Stück eines Baus: [Mesh, Tempo]
  drehteil(a, id) {
    if (a.k === 'um') a = umbau.regung(a);
    const m = a.k === 'wheel' ? new T.Mesh(this.wheelG, this.mat) : a.k === 'teil' ? new T.Mesh(a.g.isBufferGeometry ? a.g : a.g.geometry(), a.m || this.mat) : this.sails(a);
    m.position.set(...a.p);
    m.rotation.order = 'YXZ';
    m.rotation.y = a.r;
    m.castShadow = m.receiveShadow = true;
    if (STUFE && a.k !== 'teil') m.geometry.userData.grob = 0.4; // Flügel und Räder sind schmal
    if (a.k === 'wheel') m.scale.setScalar(a.R / 1.75);
    if (a.k === 'teil') {
      m.scale.setScalar(a.s || 1);
      m.userData.f = a.f; // bewegt sich selbst: f(Mesh, Zeit, dt, Versatz)
      if (a.m) m.raycast = () => {};
    }
    m.userData.id = id;
    m.userData.p = m.position.clone();
    this.s.add(m);
    return [m, a.k === 'wheel' ? 0.55 : 0.42];
  }
  // Baustelle einrichten oder nach einer Änderung anpassen, die Uhr läuft weiter
  raise(n, s, it, c, g, bs, o, job) {
    const S = FREI[it.t]?.plan(it, g, n) || plan(it, c.J, c, n.mesh.geometry.boundingBox.max.y);
    S.gy = c.h;
    S.sides ??= [];
    S.decks ??= []; // Gerüst kommt erst im nächsten Bild, Leute sind schon da
    if (S.pts) strecke(S, g.out.bau, n.mesh.geometry.boundingBox.max.y);
    S.stein = S.pts ? !(it.kind === 'palisade' || it.kind === 'zaun' || it.kind === 'hecke' || it.t === 'jetty') : S.P ? S.P.s.mat === 'stein' : it.t !== 'market' && it.t !== 'inn';
    if (s.calm) S.T *= 0.4;
    if (!s.S) s.at = Math.max(s.at, this.now);
    else if (S.T !== s.T) s.at = this.now - ((this.now - s.at) * S.T) / s.T;
    s.S = S;
    s.T = S.T;
    s.dy = 0;
    n.bau = s;
    // die Tür zählt erst, wenn das Haus steht
    n.door = n.out.door;
    n.out.door = null;
    n.mesh.geometry.setAttribute('aS', S.aS || (job?.aS ? takt(job.aS, 2) : stages(g, S)));
    const m = (n.gm = this.mats()),
      u = m.u;
    u.uPop.value.set(0, 1, 1);
    u.uLit.value = 0;
    u.uBo.value.set(S.f.x, S.f.z, S.f.c, S.f.s);
    u.uHf.value.set(S.round ? -1 : S.hw, S.hd, S.aS ? 0 : c.y0);
    this.wear(n.mesh, m);
    n.mesh.frustumCulled = false;
    // Gerüst und Lager folgen im nächsten Bild, so lange bleibt der gezogene Rohbau stehen
    const roh = o?.roh || o?.lo;
    if (roh && o.mesh && !S.ex) {
      this.wear(o.mesh, null);
      n.ex = o.mesh;
      o.mesh = null;
    }
    const umgebung = () => this.env(c, bs, s);
    n.todo = () => (job?.aS && this.faden && !S.ex ? this.faden.geruest(job.an, n, s, S, m, umgebung, this.nachbarn(S)) : this.extras(n, s, S, m, umgebung()));
    if (!roh) this.finish(n);
    else this.todo.push(n);
  }
  finish(n) {
    const f = n.todo;
    n.todo = null;
    f?.();
  }
  extras(n, s, S, m, env) {
    const e = S.ex || works(S, true, env).g;
    this.aufbau(n, s, S, m, !e.empty && e.geometry(), !e.empty && e.aS());
  }
  // Wie weit sind die Häuser nebenan? In Zahlen für den Nebenfaden
  nachbarn(S) {
    const o = {},
      { state } = this.env({}, [], null);
    for (const { O } of S.P?.rel || []) {
      const s = state(O.it.id);
      o[O.it.id] = s.S ? { at: s.at, S: { P: !!s.S.P, T: s.S.T, ridge: s.S.ridge, lv: s.S.lv?.map((l) => ({ y: l.y })) } } : s;
    }
    return o;
  }
  aufbau(n, s, S, m, geo, aS) {
    if (n.ex) {
      entlasse(n.ex);
      n.ex = null;
    }
    if (!geo) return;
    geo.setAttribute('aS', aS.isBufferAttribute ? aS : takt(aS, 4));
    n.ex = new T.Mesh(geo, m.m);
    n.ex.userData.bau = true;
    n.ex.userData.id = s.id;
    n.ex.userData.bu = m.u;
    n.ex.castShadow = n.ex.receiveShadow = true;
    n.ex.frustumCulled = false;
    (S.ex ? n.mesh : this.s).add(n.ex);
  }
  // Uhr einer Baustelle stellen
  clock(n, now) {
    const s = n.bau,
      u = n.gm?.u;
    s.t = now - s.at;
    if (u) {
      u.uT.value = Math.max(-1, s.t);
      u.uLit.value = clamp((s.t - s.T * 0.93) / (s.T * 0.07));
    }
    if (!s.done) n.mesh.visible = s.t > -0.05;
    for (const [a] of n.anim) {
      const k = clamp((s.t - s.T * 0.82) / 0.6);
      a.visible = k > 0;
      a.scale.setScalar(Math.max(0.01, k * (2 - k)) * (a.userData.k ??= a.scale.x));
    }
    if (!s.done && s.t >= s.T) {
      s.done = this.zu.neu = true;
      n.out.door = n.door;
      this.wear(n.mesh, null);
      n.mesh.frustumCulled = true;
      this.masks();
      this.on('done', s.S.it);
      for (const v of this.virt.values()) if (v.hid === s.id) this.nachher = true;
      // Zäune, Höfe und Wege der Leute erst, wenn die ganze Zeile steht
      if (![...this.sites.values()].some((o) => !o.done)) this.dirty = true;
    }
    if (s.t > s.T + AFTER) this.close(s.id);
  }
  drop(m) {
    m.bau = m.todo = null;
    this.clear(m);
    if (m.mesh) {
      const l = [];
      m.mesh.traverse((e) => e.geometry && l.push(e));
      for (const e of l) entlasse(e);
      m.mesh.geometry.userData.gone = true;
    }
    for (const [a] of m.anim) entlasse(a, a.geometry === this.wheelG);
  }
  tick(now, dt, budget = 9) {
    this.now = now;
    const t0 = performance.now();
    // Gerüste und neue Häuser nicht im selben Bild, das hält die Bilder kurz
    const ex = this.todo.length;
    for (const t of this.lite.values()) if (t === Infinity) budget = Math.min(budget, 4);
    const F = this.faden;
    F?.nehmen(Math.min(budget, 2.5));
    // In der Hand kommt je Bild nur eins: Fertiges einsetzen, neu abgleichen oder Verbindungen bauen
    let voll = this.hand && performance.now() - t0 > 2;
    while (this.todo.length && performance.now() - t0 < budget) this.finish(this.todo.shift());
    if (this.queue.length) {
      const hier = [];
      for (const q of this.queue) {
        if (q.an) continue;
        // Kai und Speicher haben bewegte Teile und müssen hier entstehen, je 10 bis 30 ms. Neben Gezogenem kämen sie sonst bei jeder
        // Mausbewegung dran: sie warten, bis die Hand kurz ruht
        if (this.hand && !q.act && F && !FREI[q.it.t] && F.nein.get(q.it.id) === q.it.seed && t0 - this.ruckT < 220 && this.M.get(q.it.id)?.mesh) continue;
        if (!F || q.hier || !F.kann(q)) hier.push(q);
        else if (!F.voll) F.schick(q);
      }
      while (!ex && hier.length && performance.now() - t0 < budget) {
        const q = hier.shift();
        this.queue.splice(this.queue.indexOf(q), 1);
        this.make(q);
      }
    }
    // Ruht alles, bekommt der Nebenfaden auch Änderungen, nach denen nichts zu bauen war: der nächste Zug am Kai baut darauf auf
    if (F?.bereit && !this.hand && !this.queue.length && F.lageNr !== this.bodenNr) F.lage();
    // losgelassen: warten, bis der letzte Boden von drüben da ist. Kommt er nicht, rechnet mold selbst
    if (this.bodenOffen && !this.hand && (!F || F.bodenDa() || F.bodenFehlt() > 400)) this.sync();
    if (this.folgt && !voll && !this.queue.some((q) => q.it.id === this.folgt.id)) {
      const it = this.folgt;
      this.folgt = null;
      voll = this.hand;
      if (this.get(it.id) === it) this.sync(it, false);
    }
    if (!this.hand) this.zugD = null;
    // die Hand hält kurz still: nachholen, was vom letzten Abgleich noch fehlt
    if (this.nach && this.hand && !voll && t0 - this.ruckT > 60 && this.get(this.zugD?.id) === this.zugD) this.sync(this.zugD, false);
    if (this.late && t0 - (this.M.get(this.late.id)?.t ?? 0) > 120) {
      const it = this.late;
      this.late = null;
      if (this.get(it.id) === it) this.sync(it, false);
    }
    // Mauer zur Ruhe gekommen: jetzt in voller Pracht
    for (const [id, t] of this.lite)
      if (t0 - t > 260 && t < Infinity && !(this.hand && this.zug?.id === id)) {
        this.voll(id);
      }
    // Bodenmasken höchstens alle 50 ms neu malen, beim Ziehen seltener
    // und nicht im selben Bild wie ein Abgleich, so bleibt beim Ziehen jedes Bild kurz
    const ruhig = !this.eben || t0 - this.nebT > 200;
    this.eben = false;
    if (ruhig) this.nebT = t0;
    const ruht = !this.hand || t0 - this.ruckT > 300;
    if (this.malRest && ruht) this.masks();
    if (ruhig && this.maskDirty && t0 - (this.maskT || 0) > (this.hand ? 90 : 50)) this.paint(ruht);
    // auf großen Karten beim Ziehen nicht in jedem Bild
    else if (ruhig && this.dirty && !this.queue.length && !(STUFE && this.hand && t0 - this.zwT < 160)) {
      this.dirty = false;
      this.zwT = t0;
      this.zw = this.btw.schritte();
    } else if (ruhig && this.nat.spaet && (!this.hand || t0 - (this.natT || 0) > 120)) {
      this.natT = t0;
      this.baeume(now);
    }
    if (this.zw) {
      const t = performance.now();
      let z;
      do z = this.zw.next();
      while (!z.done && !(this.sacht && performance.now() - t > 3));
      if (z.done) {
        this.zw = null;
        this.fuge.lief = true;
        this.masks();
        this.on('settled');
      }
    }
    let mv = false;
    for (const n of this.M.values()) {
      for (const [m, s] of n.anim) {
        if (m.userData.f) m.userData.f(m, now, dt, n.mesh?.position || NIX);
        else m.rotation.z += dt * s * (m.geometry === this.wheelG ? 1 : 0.5 + U.uWind.value * 0.6);
        mv = true;
      }
      if (n.bau) {
        this.clock(n, now);
        mv = true;
      } else if (n.gm) {
        const t = now - n.grow,
          u = n.gm.u;
        mv = true;
        u.uT.value = t;
        if (!n.new) u.uPop.value.z = Math.min(1, t / n.dur);
        if (t >= n.dur) {
          this.wear(n.mesh, null);
          this.back(n.gm);
          n.gm = n.grow = n.new = null;
        }
      }
    }
    if (this.nachher && !this.hand) {
      this.nachher = false;
      this.sync();
    }
    if (this.fuge.tick(now)) mv = true;
    if (this.verbund.tick(now, dt, voll)) mv = true;
    if (this.zu.tick(now, dt, this.sacht ? 3 : budget)) mv = true;
    this.warm(now);
    this.crew.tick(now, dt);
    if (this.nat.until > now - 0.1) {
      this.nat.tick(now);
      mv = true;
    }
    return mv;
  }
  // Die Grafikkarte übersetzt je Eckenformat neu. Deshalb beim Start ein Steinchen je Format unter der Wiese zeichnen.
  // Danach bleiben sie unsichtbar liegen: three wirft ein Programm weg, sobald niemand mehr damit gezeichnet wird,
  // und der erste Bau müsste es neu zusammensetzen (je 50 bis 100 ms)
  warm(now) {
    if (this.pre === null) return;
    if (!this.pre) {
      const g = new G(1);
      g.box(new Frame(0, -40, 0), 0, 0, 0, 0.1, 0.1, 0.1, [1, 1, 1]);
      this.pre = [now + 1.5];
      this.steine = [];
      for (const k of [0, 2, 4]) {
        const o = g.geometry(),
          m = this.mats(),
          e = new T.Mesh(o);
        if (k) o.setAttribute('aS', takt(new Uint16Array(o.attributes.position.count * k), k));
        this.wear(e, m);
        e.castShadow = e.receiveShadow = true;
        e.frustumCulled = false;
        this.s.add(e);
        this.steine.push(e);
        this.pre.push([e, m]);
        // dasselbe Steinchen noch einmal im Werkstoff fertiger Häuser
        const z = new T.Mesh(o);
        this.wear(z, null);
        z.castShadow = z.receiveShadow = true;
        z.frustumCulled = false;
        e.add(z);
        // und als Schwarm, so kommen die Möwen
        if (!k) {
          const s = new T.InstancedMesh(o, this.mat, 2);
          s.castShadow = true;
          s.frustumCulled = false;
          e.add(s);
        }
      }
      // für mirror in main.js: ohne Wasser im Bild spiegeln sich beim Laden nur diese
      this.s.traverse((o) => o.isLight && o.layers.enable(1));
      for (const e of this.steine) e.traverse((o) => o.layers.enable(1));
    } else if (now > this.pre[0]) {
      for (const [e, m] of this.pre.slice(1)) {
        e.visible = false;
        this.back(m);
      }
      this.pre = null;
    }
  }
  masks() {
    this.maskDirty = true;
  }
  // ganz: alles malen, auch wenn gerade jemand zieht
  paint(ganz = !this.hand) {
    this.maskDirty = false;
    this.maskT = performance.now();
    const k = BILD / SIZE,
      q = (v) => (v / SIZE + 0.5) * BILD,
      { c1, c2, c3, c4, t1, t2, t3, t4 } = this.T,
      // Beim Ziehen nur das Stück um das Gezogene, das Ganze folgt, wenn die Hand ruht oder loslässt
      b = !ganz && this.handB && join(this.malB, this.handB),
      eck = (v) => clamp(Math.round(q(v)), 0, BILD),
      z = b && [eck(b[0] - RAND), eck(b[1] - RAND), eck(b[2] + RAND), eck(b[3] + RAND)],
      teil = z && (z[2] - z[0]) * (z[3] - z[1]) < BILD * BILD * 0.3 ? z : null;
    this.malB = null;
    if (!this.hand) this.handB = null;
    this.malRest = !!teil;
    if (teil)
      for (const c of [c1, c2, c3, c4]) {
        c.save();
        c.beginPath();
        c.rect(teil[0], teil[1], teil[2] - teil[0], teil[3] - teil[1]);
        c.clip();
      }
    for (const c of [c1, c2]) {
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#000';
      c.fillRect(0, 0, BILD, BILD);
      c.globalCompositeOperation = 'lighter';
      c.lineCap = c.lineJoin = 'round';
    }
    // liegt außerhalb des Stücks, m: Rand in Metern
    const [X0, Y0, X1, Y1] = teil ? teil.map((v) => (v / BILD - 0.5) * SIZE) : [],
      fern = (x0, z0, x1, z1, m) => teil && (x1 + m < X0 || x0 - m > X1 || z1 + m < Y0 || z0 - m > Y1),
      fernab = (p, m) => {
        if (!teil) return false;
        let [a, b, c, d] = [1e9, 1e9, -1e9, -1e9];
        for (const v of p) {
          if (v.x < a) a = v.x;
          if (v.x > c) c = v.x;
          if (v.z < b) b = v.z;
          if (v.z > d) d = v.z;
        }
        return fern(a, b, c, d, m);
      };
    const line = (c, p, w, col) => {
      if (fernab(p, w)) return;
      c.strokeStyle = col;
      c.lineWidth = w * k;
      c.beginPath();
      p.forEach((a, i) => c[i ? 'lineTo' : 'moveTo'](q(a.x), q(a.z)));
      c.stroke();
    };
    for (const p of this.paths) {
      // unter Brücken bleibt der Boden Wiese
      const on = [];
      let a = 0;
      for (const [b, e] of p.pts.br) {
        // stoßen zwei Stücke aneinander, liegt dazwischen kein Weg
        if (b - a > (a ? 1 : 0)) on.push(p.pts.slice(a, b + 2));
        a = e - 1;
      }
      if (p.pts.length - a > 1) on.push(p.pts.slice(a));
      // auf Rampen und Treppen wächst nichts durch
      for (const s of p.pts.br) if (s.art === 'rampe' || s.art === 'stufen') line(c1, p.pts.slice(s[0], s[1] + 1), p.w + 0.7, 'rgb(0,130,0)');
      for (const s of on) {
        line(c1, s, p.w + 0.9, 'rgb(70,0,0)');
        line(c1, s, p.w + 0.2, 'rgb(110,0,0)');
        line(c1, s, p.w - 0.5, 'rgb(120,0,0)');
        if (p.it.cob !== 0) line(c2, s, p.w + 1.2, 'rgb(255,0,0)');
      }
    }
    const box = (c, b, m, col) => {
      if (fern(b.x, b.z, b.x, b.z, (b.r || b.w + b.d) + m)) return;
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
      if (fern(x, z, x, z, r)) return;
      const g = c.createRadialGradient(q(x), q(z), 0, q(x), q(z), r * k);
      g.addColorStop(0, `rgba(${col},1)`);
      g.addColorStop(0.35, `rgba(${col},.5)`);
      g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g;
      c.fillRect(q(x - r), q(z - r), 2 * r * k, 2 * r * k);
    };
    for (const b of this.all) {
      if (FOOT[b.t] === 2); // malt seinen Boden selbst, siehe umland-berg.js
      else if (b.t === 'ruin') box(c1, b, 0.3, 'rgb(0,48,0)');
      else if (FOOT[b.t] && !OFFEN[b.t]) {
        for (const q of b.fluegel ? [b, ...fluegelTeile(b)] : b.t === 'church' ? kirchTeile(b, this.M.get(b.id)?.out.zug) : [b]) {
          box(c1, q, 0.9, 'rgb(0,50,0)');
          box(c1, q, 0.5, 'rgb(0,60,0)');
          box(c1, q, 0.1, 'rgb(0,150,0)');
        }
      } else if (b.t === 'field') box(c2, b, 0.25, 'rgb(0,255,0)');
      else if (b.t === 'wall' && b.pts.length > 1) line(c1, sample(b.pts, 1), b.kind === 'mauer' || !b.kind ? 1.1 : 0.5, 'rgb(0,110,0)');
      else if (HAFEN[b.t]) HAFEN[b.t](b, { line, c1, c2 });
      else if (b.t === 'jetty' && b.pts.length > 1) line(c1, sample(b.pts, 1), b.w + 0.3, 'rgb(0,150,0)');
      else if (b.t === 'deco' && b.k !== 'boat') dot(c1, b.x, b.z, b.k === 'fountain' ? 3.4 : 1.5, '0,255,0');
      else if (b.t === 'flower') {
        dot(c2, b.x, b.z, b.r, '0,0,255');
        dot(c2, b.x, b.z, b.r, '0,0,160');
      }
    }
    for (const b of this.virt.values())
      if (b.t === 'fortw') line(c1, sample(b.pts, 1), b.w + 0.9, 'rgb(0,110,0)');
      else if (b.r) box(c1, b, 0.5, 'rgb(0,110,0)');
    // Vor Türen, Bänken und Vorräten an der Stadtmauer ist die Wiese abgetreten
    for (const n of this.M.values()) if (!n.bau || n.bau.done) for (const [x0, z0, x1, z1, w] of n.out.tritt || []) for (const [d, a] of [[0.6, 50], [0, 90]]) line(c1, [{ x: x0, z: z0 }, { x: x1, z: z1 }], w + d, `rgb(0,${a},0)`);
    const poly = (c, p, col) => {
      if (fernab(p, 1)) return;
      c.fillStyle = col;
      c.beginPath();
      p.forEach((a, i) => c[i ? 'lineTo' : 'moveTo'](q(a.x), q(a.z)));
      c.fill();
    };
    const pflaster = male(this, c1, c2, c3, k, q);
    for (const it of this.items) MALEN[it.t]?.(it, { c1, c2, line, poly, dot, pflaster });
    this.btw.paint(c1, c2, line, poly, dot);
    this.fuge.paint(dot, c1);
    this.verbund.paint({ c1, c2, line, dot, poly });
    for (const n of this.M.values()) if (!n.bau || n.bau.done) for (const [x, z, r] of n.out.lamps) dot(c1, x, z, r, '0,0,255');
    this.zu.male(dot, c1);
    // Unter Durchgängen und Bogengängen wächst nichts, auch wo das Haus über seinen Grundriss hinausragt
    for (const n of this.M.values())
      for (const l of n.out.loch || [])
        if (l.y - this.T.h(l.x, l.z) < 0.3) line(c1, [0.1, -l.D - (l.durch ? 0.1 : -l.w / 2)].map((t) => ({ x: l.x + l.n[0] * t, z: l.z + l.n[2] * t })), l.w, 'rgb(0,150,0)');
    umbau.male(this.M, poly, c1);
    // Burggräben mit Wasser, zum Rand hin weich
    c4.globalCompositeOperation = 'source-over';
    c4.fillStyle = '#000';
    c4.fillRect(0, 0, BILD, BILD);
    c4.globalCompositeOperation = 'lighten';
    c4.lineCap = c4.lineJoin = 'round';
    for (const [m, v] of [[1.5, 85], [0.7, 170], [0, 255]]) for (const g of nasseGraeben()) line(c4, g.l, g.w + m, `rgb(${v},0,0)`);
    if (teil) for (const c of [c1, c2, c3, c4]) c.restore();
    t1.needsUpdate = t2.needsUpdate = t3.needsUpdate = t4.needsUpdate = true;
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
  // art: eigene Flügel aus dem Detailmodus, siehe umbau-art-liste.js
  sails({ R, c, art }) {
    const g = new G(6),
      m = { at: (u, v, o) => [u, v, o] },
      w = PAL.timber[1],
      N = art === 'sechs' ? 6 : art === 'dreieck' ? 8 : 4;
    for (let i = 0; i < N; i++) {
      const a = (i * 2 * Math.PI) / N,
        C = Math.cos(a),
        S = Math.sin(a),
        q = { at: (u, v, o) => [C * u - S * v, S * u + C * v, o + (v > 0 ? v * 0.18 : 0)] };
      if (art === 'dreieck') {
        // Stange, daran ein Dreieck aus Tuch, dessen Zipfel ein Seil zur nächsten Stange hält. Außen läuft ein Seil ringsum
        const b = (TAU / N) * 0.62,
          p = (r, e, o) => q.at(Math.cos(e) * r, Math.sin(e) * r, o - Math.max(0, Math.sin(e) * r) * 0.18),
          z = p(R * 0.8, b, 0.34),
          t = i % 2 ? c : [0.58, 0.09, 0.06];
        g.hx(q, 0, R, -0.05, 0.05, -0.05, 0.05, w);
        for (const [u, v, k] of [[0.2, 0.58, 1], [0.58, 0.97, 0.94]]) g.quad(q.at(R * u, 0, 0.06), q.at(R * v, 0, 0.06), z, z, t.map((x) => x * k), 2, null, 0.3);
        g.tube(z, p(R * 0.95, TAU / N, 0.02), 0.015, [0.5, 0.42, 0.28], 3);
        g.tube(p(R * 0.98, 0, 0), p(R * 0.98, TAU / N, 0), 0.015, [0.5, 0.42, 0.28], 3);
        continue;
      }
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
        // Gitter: nacktes Lattenwerk. Lamellen: schräg gestellte Brettchen. Sonst Tuch
        if (art === 'gitter') for (const v of [0.25, 0.72]) g.hx(q, A, B, v - 0.02, v + 0.02, -0.015, 0.035, w);
        else if (art === 'lamellen') for (const e of [0, 1]) g.quad(q.at((A + ((B - A) * e) / 2) + 0.02, 0.1, 0.02), q.at((A + ((B - A) * (e + 1)) / 2), 0.1, 0.12), q.at((A + ((B - A) * (e + 1)) / 2), 0.92, 0.12), q.at((A + ((B - A) * e) / 2) + 0.02, 0.92, 0.02), e ? [0.72, 0.64, 0.5] : [0.62, 0.54, 0.41]);
        else g.quad(q.at(A, 0.09, 0.04), q.at(B, 0.09, 0.04), q.at(B, 0.9, 0.05), q.at(A, 0.9, 0.05), k % 2 ? c : c.map((x) => x * 0.93), 2, null, 0.3);
      }
    }
    g.cyl(new Frame(0, 0, 0), 0, -0.12, 0, 0.2, 0.2, 0.24, 8, w);
    return new T.Mesh(g.geometry(), this.mat);
  }
  // Welcher Baum steht im Strahl, näher als best?
  baum(ray, best = null) {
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
    return best;
  }
  pick(ray) {
    const l = [],
      B = new T.Box3(),
      p = new T.Vector3(),
      // Wo tritt der Strahl in den Kasten? Zuerst kommt der nächste dran, und was erst dahinter anfängt, wird gar nicht geprüft
      dazu = (m) => {
        const g = m.geometry;
        if (!g?.attributes.position) return;
        g.boundingBox || g.computeBoundingBox();
        B.copy(g.boundingBox).applyMatrix4(m.matrixWorld).expandByScalar(0.01);
        if (m.isInstancedMesh || B.containsPoint(ray.ray.origin)) l.push([0, m]);
        else if (ray.ray.intersectBox(B, p)) l.push([p.distanceTo(ray.ray.origin), m]);
      };
    for (const n of this.M.values()) {
      if (n.mesh) {
        dazu(n.mesh);
        n.mesh.children.forEach(dazu);
      }
      for (const a of n.anim) dazu(a[0]);
    }
    for (const E of this.zu.da) this.zu.netze(E).forEach(dazu);
    let best = null;
    for (const [q, m] of l.sort((a, b) => a[0] - b[0])) {
      if (best && q > best.d) break;
      let h = m.raycast === T.Mesh.prototype.raycast ? strahl(ray.ray, m, best?.d) : undefined;
      if (h === undefined) {
        m.geometry.setDrawRange(0, Infinity);
        h = ray.intersectObject(m, false)[0]?.distance;
      }
      if (h && (!best || h < best.d)) best = { d: h, id: m.userData.id };
    }
    const o = ray.ray.origin,
      d = ray.ray.direction;
    best = this.baum(ray, best);
    // Zwischen Halmen, Beeten und Buden liegt nur Boden: Dort zählt die ganze Fläche. Liegt etwas davor, gewinnt das
    let eng = Infinity,
      flur = null;
    if (d.y < -0.05)
      for (const it of this.items) {
        if (it.x === undefined || !(it.t === 'field' || FOOT[it.t] || KLEIN[it.t]) || !(it.r || (it.w && it.d))) continue;
        const F = it.r ? it.r * it.r * 3 : it.w * it.d;
        if (F >= eng) continue;
        let y = this.T.h(it.x, it.z),
          q;
        for (let i = 0; i < 4; i++) {
          q = (y - o.y) / d.y;
          y = this.T.h(o.x + d.x * q, o.z + d.z * q);
        }
        if (q > 0 && (!best || q < best.d - 0.3) && inside(it, o.x + d.x * q, o.z + d.z * q)) {
          eng = F;
          flur = { d: q, id: it.id };
        }
      }
    best = flur || best;
    const v = best && this.virt.get(best.id);
    if (v) this.teil = v; // welches Stück der Mauer
    // Anbauten der Stadtmauer gehören beim Anfassen zum Haus
    const z = v?.hid !== undefined ? this.byId.get(v.hid) : null;
    if (z) return { ...best, it: this.get(z.of ?? z.id), teil: z.of !== undefined ? z : undefined };
    return best && { ...best, it: this.get(v ? v.of : best.id), teil: v };
  }
}
