// Detailmodus, die Verzierungen an den Gebäuden: Fässer, Gauben, Türen und so fort, vom Spieler einzeln gesetzt.
// Gespeichert am Ding: it.zu = [{ k: Teil, s: Zufallszahl, p: [x, y, z], n: [x, y, z], v?: Spielart, g?: Größe, a?: Drehung, rd?: Halbmesser der runden Wand }],
// p und n gemessen vom Gebäude aus (siehe ursprung in zutat-ort.js). Der Bauplan des Gebäudes weiß davon nichts, die Teile
// sind ein eigenes Modell daneben: ein neues Fass baut kein Haus um. Ändert sich das Haus, suchen sie sich dort neu ihren Platz.
//
// Kataloge: zutat-wand.js, zutat-dach.js, zutat-boden.js, je eine Liste aus
//   { k, name, gruppe, ort: 'wand' | 'dach' | 'first' | 'boden', arten: [Name, ...], gr: [kleinste, größte], b, h, bau(g, f, r, o) }
//   f: Ursprung an der Stelle, +y oben, +z von der Fläche weg (Dach: Fallrichtung). r = rng(Zufallszahl, 1)
//   o = { v, g, neig, st, y0u, h(x, z), frei: [links, rechts, oben, unten], rund, lo }, st = { sc, tc, wc, pc, pt, rk, rc }
import * as T from '../vendor/three.webgpu.js';
import { G, Frame, M, FL, entlasse } from './geo.js';
import { kenn, rng, clamp } from './util.js';
import { PAL } from './parts.js';
import { look } from './join.js';
import { TEILE, FREI } from './extra.js';
import { LAND } from './land.js';
import * as WAND from './zutat-wand.js';
import * as DACH from './zutat-dach.js';
import * as BODEN from './zutat-boden.js';
import * as EIGEN from './zutat-eigen.js';
import { wappenfarben } from './zutat-ritter.js';
import { szene, sitz, weite, boden, ursprung, bauten } from './zutat-ort.js';
export const KATALOG = [WAND, DACH, BODEN, EIGEN].flatMap((m) => Object.values(m).filter((l) => Array.isArray(l) && l[0]?.bau && l[0].ort).flat());
export const TEIL = new Map(KATALOG.map((t) => [t.k, t]));
const NICHT = { tree: 1, flower: 1, field: 1, platz: 1, path: 1 },
  KEIN = [],
  STOFF = { sc: PAL.stone[0], tc: PAL.timber[1], wc: PAL.wood[0], pc: PAL.plaster[0], pt: PAL.paint[0], rk: 'ziegel', rc: PAL.ziegel[0] };
// Lässt sich das Ding verzieren?
export const verzierbar = (it) => !!it && !NICHT[it.t] && !LAND[it.t] && !FREI[it.t];
// ---------- Maße ----------
const MASS = new Map();
// Umriss eines Teils in seinem Rahmen, aus dem fertigen Modell gemessen
export function masse(t, v = 0, g = 1) {
  const k = t.k + '|' + v + '|' + g;
  let m = MASS.get(k);
  if (!m) {
    const e = roh(t, { s: 1, v, g }, new Frame(), { neig: 0.8, st: STOFF, frei: [9, 9, 9, 9], ...(t.ort === 'boden' ? { h: () => 0, y0u: 0 } : {}), lo: false }),
      { min: a, max: b } = e.n ? e.geometry().boundingBox : { min: { x: -0.4, y: 0, z: 0 }, max: { x: 0.4, y: 1, z: 0.4 } };
    m = { x0: a.x, x1: b.x, y0: a.y, y1: b.y, z0: a.z, z1: b.z };
    // die Größe im Katalog zählt mehr als eine Ranke, die herausschaut
    const w = ((t.b || 9) * g) / 2 + 0.15;
    m.x0 = Math.max(m.x0, -w);
    m.x1 = Math.min(m.x1, w);
    // Ranken und Rohre richten sich nach der Wand, sie brauchen nur ihre Höhe aus dem Katalog
    if (t.ort === 'wand' && t.h) {
      const u = (t.u ?? m.y0 / g) * g;
      if (t.u !== undefined) m.y0 = Math.max(m.y0, u - 0.4);
      m.y1 = Math.min(m.y1, Math.max(u + t.h * g + 0.15, m.y0 + 0.2));
    }
    if (t.ort === 'boden') m.y0 = 0;
    MASS.set(k, m);
  }
  return m;
}
function roh(t, z, f, o) {
  const g = new G(z.s);
  try {
    t.bau(g, f, rng(z.s, 1), { ...o, v: clamp(z.v | 0, 0, t.arten.length - 1), g: z.g || 1 });
  } catch (e) {
    console.error('Detail', t.k, e);
  }
  return g;
}
// ---------- Farben des Gebäudes ----------
const DECKE = { [M.tile]: 'ziegel', [M.biber]: 'ziegel', [M.spitz]: 'ziegel', [M.pfanne]: 'ziegel', [M.schiefer]: 'schiefer', [M.schuppe]: 'schiefer' },
  FARBE = new WeakMap(),
  // Oberflächen aus umbau-flaeche.js
  NEU = (k) => ((k = k >= 200 ? k - FL.RUND : k), k < FL.feldstein ? 'bc' : k < FL.kamm || k === FL.moos || k === FL.schach ? 'sc' : k === FL.kamm || k === FL.lehm || (k >= FL.kalk && k < FL.band) ? 'pc' : k === FL.stroh ? 'stroh' : k === FL.kupfer || k === FL.platten ? 'schiefer' : k === FL.glasur ? 'ziegel' : null);
// Aus dem fertigen Modell gelesen: für jeden Werkstoff die Farbe, die am meisten Fläche hat
export function farben(S) {
  const g0 = S.K[0];
  if (!g0) return {};
  let st = FARBE.get(g0);
  if (st) return st;
  const E = {};
  for (const g of S.K) {
    const C = g.attributes.color.array,
      P = g.attributes.position.array,
      n = g.userData.n,
      s = Math.max(1, Math.floor((n * S.K.length) / 6000));
    for (let q = 0; q < n; q += s) {
      const k = Math.abs(C[q * 16 + 3]) - 1,
        w = k > 99 && k < 300 ? NEU(k) : k === M.wood ? 'tc' : k === M.putz ? 'pc' : k === M.stone || (k >= M.bruch && k < M.fries) || (k >= M.quader && k < M.laden) ? 'sc' : k >= M.verband && k < M.bruch ? 'bc' : DECKE[k];
      if (!w) continue;
      const o = q * 12,
        a = [0, 1, 2].map((i) => P[o + 3 + i] - P[o + i]),
        b = [0, 1, 2].map((i) => P[o + 9 + i] - P[o + i]),
        F = Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]),
        c = [C[q * 16], C[q * 16 + 1], C[q * 16 + 2]],
        t = c.map((v) => Math.round(Math.sqrt(Math.max(0, v)) * 7)).join(),
        e = ((E[w] ??= {})[t] ??= [0, 0, 0, 0]);
      e[0] += F;
      for (let i = 0; i < 3; i++) e[i + 1] += c[i] * F;
    }
  }
  const best = (w) => {
      const l = Object.values(E[w] || {});
      if (!l.length) return null;
      const e = l.reduce((a, b) => (b[0] > a[0] ? b : a));
      return { f: Object.values(E[w]).reduce((a, b) => a + b[0], 0), c: e.slice(1).map((v) => v / e[0]) };
    },
    r = rng(S.it.seed, 91);
  st = { pt: r.p(PAL.paint) };
  for (const w of ['tc', 'pc', 'sc', 'bc']) {
    const b = best(w);
    if (b) st[w] = b.c;
  }
  st.wc = r.p(PAL.wood);
  const d = ['ziegel', 'schiefer', 'stroh'].map((k) => [k, best(k)]).filter((e) => e[1]).sort((a, b) => b[1].f - a[1].f)[0];
  if (d) (st.rk = d[0]), (st.rc = d[1].c);
  // Häuser wissen es genau
  if ((S.it.t === 'house' || S.it.t === 'barn') && !S.it.um?.fl) {
    const l = look(S.it);
    for (const k of ['rk', 'rc', 'tc', 'wc', 'sc', 'pc', 'pt']) if (l[k]) st[k] = l[k];
  }
  st.sc ??= r.p(PAL.stone);
  st.tc ??= r.p(PAL.timber);
  st.pc ??= r.p(PAL.plaster);
  if (!st.rc) (st.rk = 'schindel'), (st.rc = r.p(PAL.schindel));
  FARBE.set(g0, st);
  return st;
}
// Was ein Teil über seine Stelle s wissen muss
export function lage(S, t, m, s, still) {
  const { f } = s,
    vorn = f.p(0, 0, 0.45);
  return {
    st: { ...farben(S), wa: wappenfarben(S.it) },
    neig: s.neig,
    rund: s.rund, // Halbmesser einer runden Wand
    y0u: f.y - (t.ort === 'boden' ? f.y : boden(S, vorn[0], f.y, vorn[2]).y),
    h: (x, z) => {
      const p = f.p(x, 0, z);
      return boden(S, p[0], f.y, p[2]).y - f.y;
    },
    frei: weite(S, t.ort, m, s),
    lo: false,
    still, // Vorschau: nichts bewegt sich von selbst
  };
}
// Ein Teil an seiner Stelle bauen. f: anderer Rahmen, etwa der Ursprung für die Vorschau
export const baue = (S, t, z, s, f = s.f, still = false) => t.zug ? t.baue(S, z, s, farben(S), still) : roh(t, z, f, lage(S, t, masse(t, z.v, z.g), s, still));
// Für das Bild in der Leiste
export const abbild = (t) => t.abbild?.() || roh(t, { s: 5, v: 0, g: 1 }, new Frame(), { neig: 0.8, st: STOFF, y0u: t.ort === 'boden' ? 0 : 3, h: () => (t.ort === 'boden' ? 0 : -3), frei: [9, 9, 9, 9], lo: false, still: true, pic: true });
// ---------- Alle Verzierungen der Welt ----------
export class Zutaten {
  constructor(W) {
    this.W = W;
    this.M = new Map(); // je Ding: {id, key, F, form, mesh, anim, out, L: Teile}
    this.edit = null; // dieses Ding wird gerade verziert, jedes Teil ist dann ein eigenes Modell
    this.neu = true; // nachsehen, was sich geändert hat
    this.job = null;
    this.offen = 0;
  }
  // Steht das Gebäude in seiner endgültigen Form?
  steht(it) {
    const { W } = this,
      l = TEILE[it.t] ? [...W.virt.values()].filter((p) => p.of === it.id && p.t !== 'path').map((p) => p.id) : [it.id];
    if (!l.length || W.lite.has(it.id) || W.T.mv) return false;
    return l.every((id) => {
      const n = W.M.get(id);
      return n && !n.roh && !n.lo && !W.draft.has(id) && (W.sites.get(id)?.done ?? true) && !W.queue.some((q) => q.it.id === id);
    });
  }
  schluessel(it) {
    const { W } = this,
      F = ursprung(W, it);
    let h = '';
    for (const z of it.zu || KEIN) if (TEIL.get(z.k)?.ort === 'boden') h += W.T.h(F.x + z.p[0] * F.c + z.p[2] * F.s, F.z - z.p[0] * F.s + z.p[2] * F.c).toFixed(2) + ',';
    return [bauten(W, it).map((n) => n.mesh?.geometry.id).join(), F.x, F.y.toFixed(3), F.z, F.r, h].join('|');
  }
  // Form ohne Ort und Drehung
  form(it) {
    const o = { ...it, x: 0, z: 0, rot: 0 };
    if (it.pts) o.pts = it.pts.map((p) => [Math.round((p[0] - it.pts[0][0]) * 1e4), Math.round((p[1] - it.pts[0][1]) * 1e4), ...p.slice(2)]);
    return kenn(o);
  }
  pruefe() {
    const { W } = this,
      da = new Set();
    this.neu = false;
    this.offen = 0;
    for (const it of W.items) {
      if (!it.zu?.length && this.edit !== it.id) continue;
      da.add(it.id);
      const E = this.M.get(it.id);
      if (!it.zu?.length && !E?.L.length) continue;
      if (!this.steht(it)) {
        // Baustelle oder Rohbau: noch nichts zu verzieren
        const n = W.M.get(it.id);
        if (E && !E.weg && !TEILE[it.t] && (!n || n.roh || (n.bau && !n.bau.done))) {
          E.weg = true;
          this.zeige(E, false);
        }
        this.neu = true;
        this.offen++;
        continue;
      }
      const g = this.schluessel(it),
        key = JSON.stringify(it.zu || KEIN) + g + (this.edit === it.id);
      if (E?.key === key) {
        if (E.weg) this.zeige(E, true), (E.weg = false);
        continue;
      }
      this.offen++;
      this.neu = true;
      if (this.job) continue;
      // beim Ziehen nicht ständig: die Teile gleiten so lange mit
      if (W.hand && E && (E.form === this.form(it) || performance.now() - E.t < 160)) continue;
      this.job = { it, key, g, i: this.machen(it, key, g) };
    }
    for (const [id, E] of this.M)
      if (!da.has(id)) {
        this.weg(E);
        this.M.delete(id);
        if (E.L.length) W.masks(), W.on('settled');
      }
  }
  // In kleinen Schritten: Platz suchen, bauen, zu einem Modell zusammenlegen
  *machen(it, key, gk) {
    const { W } = this,
      E = this.M.get(it.id),
      einzeln = this.edit === it.id,
      S = szene(W, it),
      alt = new Map(E?.gk === gk && E.einzeln && einzeln ? E.L.map((e) => [e.j, e]) : []),
      L = [];
    for (const z of it.zu || KEIN) {
      const j = JSON.stringify(z),
        a = alt.get(j);
      if (a) {
        alt.delete(j);
        L.push(a);
        a.z = z;
        continue;
      }
      const t = TEIL.get(z.k),
        e = { j, z, t, s: null, g: null };
      if (t) {
        e.s = t.zug ? t.sitz(S, z) : sitz(S, t.ort, masse(t, z.v, z.g), z);
        if (e.s) e.g = baue(S, t, z, e.s);
      }
      L.push(e);
      yield;
    }
    const N = { id: it.id, key, gk, einzeln, L, F: S.F, form: this.form(it), t: performance.now(), mesh: null, anim: [], out: { lamps: [], smoke: [], fire: [], obst: [] }, S };
    if (einzeln)
      for (const e of L) {
        if (e.g) this.stelle(N, e);
        e.g = null;
      }
    else {
      const g = new G(it.seed);
      for (const e of L) if (e.g) g.add(e.g);
      yield;
      if (g.n) N.mesh = this.modell(g, it.id);
      for (const e of L) {
        if (e.g) this.regen(e, it.id);
        e.g = null;
      }
    }
    for (const e of L) {
      if (!e.s) continue;
      for (const k in N.out) if (e.out?.[k]) N.out[k].push(...e.out[k]);
      if (e.t.ort === 'boden') {
        const m = masse(e.t, e.z.v, e.z.g);
        if (!e.out.obst?.length) N.out.obst.push([e.s.p[0], e.s.p[2], clamp(Math.max(m.x1 - m.x0, m.z1 - m.z0) * 0.42, 0.25, 1.2)]);
      }
    }
    return N;
  }
  modell(g, id) {
    const m = new T.Mesh(g.geometry(), this.W.mat);
    m.castShadow = m.receiveShadow = true;
    m.userData.id = id;
    this.W.s.add(m);
    return m;
  }
  regen(e, id) {
    e.out = e.g.out;
    e.anim = e.out.anim.map((a) => this.W.drehteil(a, id));
  }
  // Teil als eigenes Modell, solange verziert wird
  stelle(N, e) {
    if (e.g.n) e.mesh = this.modell(e.g, N.id);
    if (e.mesh) e.mesh.userData.zu = e;
    this.regen(e, N.id);
    for (const [a] of e.anim) a.userData.zu = e;
  }
  // Fertiges an die Stelle des Alten setzen
  setze(N) {
    const { W } = this,
      E = this.M.get(N.id);
    if (E) this.weg(E, new Set(N.L));
    else if (!N.einzeln && N.mesh && W.now > 3 && !W.crew.calm.matches) this.pop(N);
    this.M.set(N.id, N);
    this.folge(N);
    const o = (q) => JSON.stringify([q?.lamps || KEIN, q?.obst || KEIN]);
    if (o(E?.out) !== o(N.out)) W.masks();
    if (JSON.stringify([E?.out.smoke, E?.out.fire, E?.out.lamps]) !== JSON.stringify([N.out.smoke, N.out.fire, N.out.lamps]) || !this.edit) W.on('settled');
  }
  pop(N) {
    N.gm = this.W.mats();
    N.grow = this.W.now;
    const b = N.mesh.geometry.boundingBox;
    N.gm.u.uPop.value.set(Math.max(b.min.y, b.max.y - 14), Math.max(1, b.max.y - b.min.y), 0);
    N.gm.u.uLit.value = 1;
    this.W.wear(N.mesh, N.gm);
  }
  // Was gerade zu sehen ist, für Licht, Rauch, Schnee und Wege
  get da() {
    return [...this.M.values()].filter((E) => !E.weg);
  }
  zeige(E, an) {
    for (const m of this.netze(E)) m.visible = an;
  }
  *netze(E) {
    if (E.mesh) yield E.mesh;
    for (const e of E.L) {
      if (e.mesh) yield e.mesh;
      for (const [a] of e.anim || KEIN) yield a;
    }
  }
  weg(E, bleibt) {
    if (E.gm) {
      this.W.back(E.gm);
      E.gm = null;
    }
    const l = [E.mesh];
    for (const e of E.L)
      if (!bleibt?.has(e)) {
        l.push(e.mesh);
        for (const [a] of e.anim || KEIN) l.push(a);
      }
    for (const m of l) {
      if (!m) continue;
      m.geometry.userData.gone = true;
      entlasse(m, m.geometry === this.W.wheelG);
    }
  }
  // Das Gebäude wird verschoben oder gedreht: die Teile starr mitnehmen, bis sie neu sitzen
  folge(E) {
    const { W } = this,
      it = W.byId?.get(E.id);
    if (!it) return;
    if (E.it !== it || E.wo !== (it.pts ? it.pts[0].join() + it.pts.at(-1).join() : it.x + ',' + it.z + ',' + it.rot + ',' + it.w + ',' + it.d + ',' + it.r)) {
      E.it = it;
      E.wo = it.pts ? it.pts[0].join() + it.pts.at(-1).join() : it.x + ',' + it.z + ',' + it.rot + ',' + it.w + ',' + it.d + ',' + it.r;
      E.gleich = E.form === this.form(it);
    }
    if (!E.gleich) return;
    const F = ursprung(W, it),
      y = F.y + (W.M.get(it.id)?.mesh?.position.y || 0) - E.F.y,
      r = F.r - E.F.r,
      c = Math.cos(r),
      s = Math.sin(r),
      fest = Math.abs(F.x - E.F.x) + Math.abs(F.z - E.F.z) + Math.abs(y) + Math.abs(r) < 1e-6,
      wo = fest ? '' : [F.x, y, F.z, r].join();
    if (E.fuss === wo || (E.fuss === undefined && fest)) return;
    E.fuss = wo;
    const v = fest ? [0, 0, 0, 0] : [F.x - (E.F.x * c + E.F.z * s), y, F.z - (-E.F.x * s + E.F.z * c), r];
    E.off = new T.Vector3(v[0], v[1], v[2]);
    for (const m of this.netze(E)) {
      if (m.userData.p) {
        const p = m.userData.p;
        m.position.set(p.x * c + p.z * s + v[0], p.y + v[1], -p.x * s + p.z * c + v[2]);
      } else {
        m.position.set(v[0], v[1], v[2]);
        m.rotation.y = v[3];
      }
    }
  }
  tick(now, dt, budget = 4) {
    if (this.neu && !this.job) this.pruefe();
    const t0 = performance.now(),
      j = this.job;
    if (j) {
      const it = this.W.byId.get(j.it.id);
      if (!it || JSON.stringify(it.zu || KEIN) + this.schluessel(it) + (this.edit === it.id) !== j.key) {
        this.job = null; // überholt
        this.neu = true;
      } else {
        let r;
        do r = j.i.next();
        while (!r.done && performance.now() - t0 < budget);
        if (r.done) {
          this.job = null;
          this.setze(r.value);
        }
      }
    }
    let mv = false;
    for (const E of this.M.values()) {
      this.folge(E);
      if (E.gm) {
        const t = now - E.grow;
        E.gm.u.uT.value = t;
        E.gm.u.uPop.value.z = Math.min(1, t / 0.8);
        if (t > 0.8) {
          this.W.wear(E.mesh, null);
          this.W.back(E.gm);
          E.gm = null;
        }
        mv = true;
      }
      for (const e of E.L) {
        if (e.auf !== undefined) {
          // springt auf und federt nach
          const t = (now - e.auf) / 0.34,
            k = t >= 1 ? 1 : Math.max(0.02, 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2),
            p = e.s.p;
          if (e.mesh) {
            e.mesh.scale.setScalar(k);
            e.mesh.position.set(p[0] * (1 - k), p[1] * (1 - k), p[2] * (1 - k));
          }
          if (t >= 1) delete e.auf;
          mv = true;
        }
        for (const [m, s] of e.anim || KEIN) {
          if (m.userData.f) m.userData.f(m, now, dt, E.off || NULL);
          else m.rotation.z += dt * s;
          mv = true;
        }
      }
    }
    return mv;
  }
  // Beim Verzieren: sofort, nicht erst in den nächsten Bildern. Nur neue Teile kosten etwas
  sofort(it) {
    if (!this.steht(it)) return void (this.neu = true);
    const g = this.schluessel(it),
      key = JSON.stringify(it.zu || KEIN) + g + (this.edit === it.id);
    if (this.job?.it.id === it.id) this.job = null;
    if (this.M.get(it.id)?.key === key) return;
    const i = this.machen(it, key, g);
    let r;
    do r = i.next();
    while (!r.done);
    this.setze(r.value);
  }
  // Bodenbild: kein Gras durch Fässer und Bänke, Licht unter Laternen
  male(dot, c) {
    for (const E of this.da) {
      for (const e of E.L) if (e.s?.erde) dot(c, e.s.p[0], e.s.p[2], masse(e.t, e.z.v, e.z.g).x1 + 0.35, '0,255,0');
      for (const [x, z, r] of E.out.lamps) dot(c, x, z, r, '0,0,255');
    }
  }
  // Teile, die der Strahl trifft: {e, d}
  treffer(ray) {
    const E = this.M.get(this.edit);
    if (!E) return null;
    const l = [...this.netze(E)].filter((m) => m.userData.zu && m.visible);
    for (const m of l) m.geometry.setDrawRange(0, Infinity);
    const h = ray.intersectObjects(l, false)[0];
    return h ? { e: h.object.userData.zu, d: h.distance, p: h.point } : null;
  }
}
const NULL = new T.Vector3();
