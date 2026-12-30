// Verbund: was zwei nahe Bauten verwandter Art miteinander verbindet, vom Hängesteg zwischen Baumhäusern bis zum Hoftor.
// Nichts davon steht in der Liste der Dinge. Es folgt allein aus der Lage und verschwindet mit ihr.
// Welche Arten sich wie verbinden, steht als verbund: { art: Regel } bei ihrem Bereich, siehe extra.js. Eine Regel:
//   mit    [Arten]     Partner, fehlt es: die eigene Art
//   weite  Meter       größter Abstand der Umrisse, nah: kleinster (0)
//   linie  [Arten]     findet sonst noch einen von diesen in der Nähe: tree, jetty ... Dann entscheidet lose(v) statt plan(v), hin bis Zahl
//   max    Zahl        höchstens so viele Verbindungen je Bau (3), [a, b]: beim Bau mit der Regel und beim Partner
//   rang   1           kommt erst dran, wenn alles mit rang 0 seinen Platz hat
//   skizze (v, L) => [[[x, y, z], ...], ...]  Linien für die Vorschau, fehlt sie: der Umriss aus weg, breit und tor
//   plan   (v) => L    entscheidet, ohne zu bauen. null: hier geht es nicht. L hat
//            weg    [[x, y, z], ...]  Mittellinie von a nach b, frei von Bauten, Mauern und anderen Verbindungen
//            breit  Meter             dazu Platz links und rechts
//            hoch   true              schwebt: unten dürfen Wege, Zäune und Büsche bleiben
//            an     [Notiz, Notiz]    kommt bei a und b als ctx.verbund an, wenn der Bau selbst reagieren soll
//            wer    [id, id]          die Notizen gehen an diese Teile statt an a und b, etwa an ein Stück Stadtmauer
//            key    Text              was außer Weg und Bauten noch zählt
//   bau    (g, v, L)   baut in Weltmaß. g.out.lamps, obst (für die Leute), anim, lauf [[x, y, z], ...] (hier geht man oben)
//   mal    (L, {c1, c2, line, dot})  Bodenmasken
// v = { a, b, gap, P, Q: nächste Punkte der Umrisse [x, z], R: Zufall des Paars, h, frei(x, z, m), W, nass(x, z) }
// Eine Art mit verbund: false bleibt absichtlich für sich.
// Nachbarn: Regeln, die zwei verschiedene Gruppen von Arten verbinden, stehen als nachbarn: [Regel, ...] beim Bereich. Sie haben statt mit
//   n      Kennung, von [Arten], zu [Arten]   a ist immer der Bau aus von
//   neben  true        darf neben einer Verbindung desselben Paars stehen
// Sie kommen nach allem anderen dran (rang 2) und nehmen nur, was frei ist. gruppen: [Regel] verbindet mehrere, siehe verbund-hof.js
import * as T from '../vendor/three.webgpu.js';
import { G, Frame, entlasse } from './geo.js';
import { kenn, rng, hyp, inside, half, local, FOOT, KLEIN, clamp } from './util.js';
import { quick } from './site.js';
import { WL } from './shade.js';
import { VERBUND, NACHBARN, GRUPPEN, TEILE } from './extra.js';
import { segD } from './fort-plan.js';
import { imFluegel, umkreis } from './fluegel.js';
const NIX = new T.Vector3(),
  WEIT = 24; // größer ist keine Weite
// Erst beim ersten Gebrauch: extra.js lädt diese Datei im Kreis und ist hier vielleicht noch nicht fertig
let partner = null;
const PARTNER = () => (partner ??= new Set(Object.entries(VERBUND).flatMap(([t, r]) => (r ? [t, ...[r].flat().flatMap((e) => e.mit || [])] : [])).concat(NACHBARN.flatMap((r) => [...r.von, ...(r.zu || [])]))));
const liste = (t) => ((r) => (r ? [].concat(r) : []))(VERBUND[t]);
// Bauten aus Teilen (Höfe, Ställe) und einzelne zählen gleich
const PAAR = new Map();
export const regel = (a, b) => ((k) => (PAAR.has(k) || PAAR.set(k, finde(a, b)), PAAR.get(k)))(a.t + '>' + b.t);
const finde = (a, b) => liste(a.t).find((r) => (r.mit || [a.t]).includes(b.t));
// Nachbarregeln für zwei Arten: [Regel, Nummer, tauschen (1), gleichberechtigt (2)]
const NACH = new Map();
const nachbar = (a, b) => ((k) => (NACH.has(k) || NACH.set(k, NACHBARN.flatMap((R, i) => {
  if (!R.zu) return [];
  const [x, y] = [R.von.includes(a.t) && R.zu.includes(b.t), R.von.includes(b.t) && R.zu.includes(a.t)];
  return x || y ? [[R, i + 1, x && y ? 2 : y ? 1 : 0]] : [];
})), NACH.get(k)))(a.t + '>' + b.t);
// Alles, was für zwei Arten gilt, mit der größten Weite. Wird beim Ziehen je Bild für viele Paare gefragt, daher ohne Zeichenketten
const ALLE = new Map();
const alle = (a, b) => {
  let m = ALLE.get(a.t);
  if (!m) ALLE.set(a.t, (m = new Map()));
  let l = m.get(b.t);
  if (l === undefined) {
    const R0 = regel(a, b) || regel(b, a);
    l = [...(R0 ? [[R0, 0, 0]] : []), ...nachbar(a, b)];
    l.weite = Math.max(...l.map((e) => e[0].weite));
    m.set(b.t, l.length ? l : (l = null));
  }
  return l;
};
let mitNach = null;
const NACHB = () => (mitNach ??= new Set(NACHBARN.flatMap((r) => [...r.von, ...(r.zu || [])])));
// Zwischen diesen beiden baut schon between.js
const ZW = { house: 1, barn: 1, church: 1, inn: 1, smithy: 1, abbey: 1, tower: 1 };
export const zwischen = (a, b, gap) => !!ZW[a.t] && !!ZW[b.t] && !(a.r && b.r) && gap < 6.4;
// Umriss als Punkte, rund oder eckig
const rand = (b) => {
  const f = new Frame(b.x, 0, b.z, b.rot || 0),
    o = [];
  if (b.r) for (let i = 0; i < 24; i++) o.push(f.p(Math.sin((i / 24) * 6.2832) * b.r, 0, Math.cos((i / 24) * 6.2832) * b.r));
  else {
    const [w, d] = half(b);
    for (let i = 0; i < 8; i++) {
      const t = (i / 4 - 1) * 1;
      o.push(f.p(t * w, 0, d), f.p(-t * w, 0, -d), f.p(w, 0, -t * d), f.p(-w, 0, t * d));
    }
  }
  return o;
};
// Nächster Punkt auf dem Umriss von b
export const lot = (b, x, z, f = new Frame(b.x, 0, b.z, b.rot || 0)) => {
  const dx = x - b.x,
    dz = z - b.z;
  let u = dx * f.c - dz * f.s,
    v = dx * f.s + dz * f.c;
  if (b.r) {
    const l = hyp(u, v) || 1;
    (u = (u / l) * b.r), (v = (v / l) * b.r);
  } else (u = clamp(u, -b.w / 2, b.w / 2)), (v = clamp(v, -b.d / 2, b.d / 2));
  const q = f.p(u, 0, v);
  return [q[0], q[2]];
};
// So weit sind die Umrisse mindestens auseinander, schnell geschätzt
const fernab = (a, b) => {
  const r = b.r || hyp(b.w, b.d) / 2;
  if (a.r) return 0;
  const [u, v] = local(a, b.x, b.z);
  return Math.max(Math.abs(u) - a.w / 2, Math.abs(v) - a.d / 2) - r;
};
// Abstand zweier Umrisse und die beiden nächsten Punkte. Liegen Seiten parallel, die Mitte davon
export function abstand(a, b) {
  let m = 1e9;
  const l = [];
  for (const [A, B, n] of [[a, b, 0], [b, a, 1]]) {
    const f = new Frame(B.x, 0, B.z, B.rot || 0);
    for (const p of rand(A)) {
      const q = lot(B, p[0], p[2], f),
        d = inside(B, p[0], p[2]) ? 0 : hyp(q[0] - p[0], q[1] - p[2]);
      m = Math.min(m, d);
      l.push([d, n ? q : [p[0], p[2]], n ? [p[0], p[2]] : q]);
    }
  }
  const k = l.filter((e) => e[0] < m + 0.12),
    mi = (i, j) => k.reduce((s, e) => s + e[i][j], 0) / k.length;
  // breit: so weit liegen sich die Seiten gegenüber
  const P = [mi(1, 0), mi(1, 1)],
    breit = 2 * Math.max(...k.map((e) => hyp(e[1][0] - P[0], e[1][1] - P[1])));
  return { gap: m, P, Q: [mi(2, 0), mi(2, 1)], breit };
}
const kreuzt = (a, b, c, d) => {
  const o = (p, q, r) => (q[0] - p[0]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[0] - p[0]);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
};
// Kreuzen sich zwei Verbindungen? Meist liegen sie weit auseinander, das zeigen schon die Rahmen
const kasten = (l) =>
  (l.kasten ??= l.weg.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[2]), Math.max(b[2], p[0]), Math.max(b[3], p[2])], [1e9, 1e9, -1e9, -1e9]));
const schneidet = (l, m) => {
  const a = kasten(l),
    b = kasten(m);
  return !(a[0] > b[2] || b[0] > a[2] || a[1] > b[3] || b[1] > a[3]) && l.weg.some((p, i) => i && m.weg.some((q, j) => j && kreuzt(l.weg[i - 1], p, m.weg[j - 1], q)));
};
// Umriss einer Verbindung als feine Linien: am Boden ein Band, oben ein Seil mit Pfosten, dazu der Torbogen
export function skizze(v, L) {
  const { weg } = L,
    b = (L.breit || 1) / 2,
    seite = (o) => weg.map((p, i) => {
      const q = weg[Math.min(weg.length - 1, i + 1)],
        e = weg[Math.min(weg.length - 2, i)],
        l = hyp(q[0] - e[0], q[2] - e[2]) || 1;
      return [p[0] + ((q[2] - e[2]) / l) * o, p[1] + (L.hoch ? 0 : 0.1), p[2] - ((q[0] - e[0]) / l) * o];
    }),
    o = [seite(b), seite(-b)];
  if (L.hoch) for (const p of [weg[0], weg.at(-1)]) o.push([[p[0], v.h(p[0], p[2]), p[2]], p]);
  if (L.tor) {
    const p = weg[0],
      q = weg.at(-1),
      l = hyp(q[0] - p[0], q[2] - p[2]) || 1,
      w = Math.min(L.tor, l * 0.8) / 2,
      // führt ein Weg hindurch, steht das Tor über ihm
      t = Array.from({ length: 17 }, (_, i) => (i + 2) / 20).sort((x, y) => Math.abs(x - 0.5) - Math.abs(y - 0.5)).find((t) => v.W.pathNear(p[0] + (q[0] - p[0]) * t, p[2] + (q[2] - p[2]) * t, 0.1)) ?? 0.5,
      m = [p[0] + (q[0] - p[0]) * t, p[2] + (q[2] - p[2]) * t],
      y = v.h(...m),
      e = (x, h) => [m[0] + ((q[0] - p[0]) / l) * x, y + h, m[1] + ((q[2] - p[2]) / l) * x];
    o.push([e(-w, 0), ...Array.from({ length: 11 }, (_, i) => ((a) => e(-Math.cos(a) * w, 1.6 + Math.sin(a) * w))((i / 10) * Math.PI)), e(w, 0)]);
  }
  return o;
}
const vor = (a, b) => (a.t < b.t || (a.t === b.t && (a.seed < b.seed || (a.seed === b.seed && a.id < b.id))) ? [a, b] : [b, a]);
export class Verbund {
  constructor(W) {
    this.W = W;
    this.M = new Map(); // je Paar ein Netz
    this.L = []; // was stehen soll
    this.V = new Map(); // je Bau: Notizen für ctx.verbund
    this.C = new Map(); // geprüfte Paare
    this.nr = 0; // zählt mit, wenn sich etwas Gebautes ändert
  }
  // Wer verbindet sich mit wem? zone: geänderte Bereiche, null heißt alles neu prüfen. act: nur dieses eine wird gerade gezogen,
  // dann bleibt alles gültig, was von den anderen Dingen gemerkt ist
  sync(zone, act = null) {
    const W = this.W,
      I = W.items.filter((i) => PARTNER().has(i.t) && i.x !== undefined && !W.draft.has(i.id)),
      F = new Map(),
      alt = zone && this.C,
      C = (this.C = new Map()),
      fach = (x, z) => Math.floor(x / 48) * 4096 + Math.floor(z / 48);
    const weg = act && !!act.pts,
      rand = act && !weg ? 3 : 16; // ein Weg wirkt weiter, zu ihm drehen sich Türen und Treppen
    if (!act || weg) this.or = new Map();
    else this.or?.delete(act.id);
    if (!act || this.hdOhne !== act.id) this.hd = null;
    this.hdOhne = act?.id;
    this.hdAct = act;
    this.dort = act && [...[act], ...[...W.virt.values()].filter((o) => o.of === act.id)].flatMap((o) => this.hindern(o) || []);
    if (!act || !this.lin) this.lin = new Map();
    this.or ??= new Map();
    const fern = (a, b, m = rand) =>
        zone.every((z) => {
          const r = (i) => i.r || hyp(i.w, i.d) / 2;
          return z[0] - m > Math.max(a.x + r(a), b.x + r(b)) || z[2] + m < Math.min(a.x - r(a), b.x - r(b)) || z[1] - m > Math.max(a.z + r(a), b.z + r(b)) || z[3] + m < Math.min(a.z - r(a), b.z - r(b));
        }),
      K = [];
    // Zieht jemand etwas, das selbst kein Partner ist (Kai, Weg, Mauer), sind die Paare dieselben wie eben
    const still = (this.still = this.steht(I, act));
    if (!still) this.paare(I, F, fach);
    const { hat } = this;
    for (const e of this.kand) {
      const { a, b, l, D2, U } = e,
        alt2 = alt && a !== act && b !== act && fern(a, b);
      for (const [R, nr, art] of l) {
        if (D2 > (U + R.weite) ** 2) continue;
        const k = a.id + ':' + b.id + (nr ? '~' + nr : '');
        let c = alt && alt.get(k);
        if (c && alt2 && !this.schwebt(c)) [c.a, c.b] = c.a.id === a.id ? [a, b] : [b, a];
        else if (!nr) c = this.paar(k, a, b, e);
        else {
          const [p, q] = art === 2 ? vor(a, b) : art ? [b, a] : [a, b],
            n = (e.n ??= abstand(...vor(a, b))), // Abstand nur einmal messen
            m = p === vor(a, b)[0] ? n : { ...n, P: n.Q, Q: n.P };
          c = m.gap > R.weite || m.gap < (R.nah || 0) ? { k, a: p, b: q } : { k, a: p, b: q, R, ...m };
        }
        C.set(k, c);
        if (c.R) K.push(c);
      }
    }
    K.sort((p, q) => p.gap - q.gap || p.a.seed - q.a.seed || p.b.seed - q.b.seed);
    // Die nächsten zuerst, jede Verbindung muss sich ihren Platz verdienen. Die mit rang 1 nehmen, was übrig bleibt
    const S = new Map(),
      L = [],
      wi = (c, i) => ((o) => Math.atan2(o.x - i.x, o.z - i.z))(c.a === i ? c.b : c.a);
    for (const g of [0, 1, 2]) {
      if (g === 2) for (const R of GRUPPEN) for (const c of R.finde(this, I, L, alt, fern)) L.push(c), C.set(c.k, c);
      for (const c of K) {
        if ((c.R.rang || 0) !== g) continue;
        const { a, b, R } = c,
          [A, B] = [a, b].map((i) => S.get(i.id) || S.set(i.id, []).get(i.id)),
          schon = g === 2 && A.some((o) => o.a === b || o.b === b),
          zu = (schon && !R.neben) || [[A, a], [B, b]].some(([l, i], n) => l.length >= (R.max?.[n] ?? (R.max || 3)) || l.some((o) => !(schon && (o.a === a || o.b === a) && (o.a === b || o.b === b)) && Math.abs(((wi(o, i) - wi(c, i) + 9.42478) % 6.28319) - 3.14159) < 0.55)),
          // drei fast in einer Reihe: der mittlere verbindet
          um = (o) => (o.a === a || o.a === b ? o.b : o.a),
          ueber = A.some((o) => B.some((p) => o !== p && um(o) === um(p) && hyp(um(o).x - a.x, um(o).z - a.z) + hyp(um(o).x - b.x, um(o).z - b.z) < 1.3 * hyp(a.x - b.x, a.z - b.z)));
        if (zu || ueber) continue;
        // Neben einer anderen Verbindung ist weniger Platz: neu planen
        if (R.neben && !!c.alt !== !!schon) (c.alt = !!schon), (c.L = undefined);
        const l = this.lage(c);
        if (!l || L.some((o) => schneidet(l, o.L)) || (g && [a, b].some((i, n) => L.some((o) => (o.a === i || o.b === i) && !(schon && (o.a === a || o.b === a) && (o.a === b || o.b === b)) && this.eng(o.L.an?.[o.a === i ? 0 : 1], l.an?.[n]))))) continue;
        A.push(c);
        B.push(c);
        L.push(c);
      }
      // Was kein Bau ist, etwa ein großer Baum als Ausguck, nur wo noch Platz ist
      for (const a of hat)
        for (const R of g === 2 ? NACHBARN.filter((e) => e.linie && e.von.includes(a.t)) : liste(a.t)) {
          if (!R.linie || (R.rang || 0) !== g || (S.get(a.id)?.length || 0) >= R.hin) continue;
          const c = this.krone(a, R, L, alt, fern, g ? '.' + g : '');
          if (c) L.push(c);
        }
    }
    this.L = L;
    this.V = new Map();
    for (const { a, b, L: l } of L)
      if (l.an)
        [a, b].forEach((i, n) => {
          if (!l.an[n]) return;
          const id = l.wer?.[n] ?? i.id,
            v = this.V.get(id) || this.V.set(id, { l: [] }).get(id);
          v.l.push(l.an[n]);
          v.key = 'v' + JSON.stringify(v.l);
        });
    const D = new Set(L.map((c) => c.k));
    for (const [k, m] of this.M)
      if (!D.has(k)) {
        this.drop(m);
        this.M.delete(k);
        this.neu();
      }
    this.offen = true;
  }
  // Stehen alle Partner noch genau wie beim letzten Mal?
  steht(I, act) {
    const o = this.stand,
      n = (this.stand = []);
    let ja = !!act && !!o && !!this.kand && o.length === I.length * 7;
    for (const i of I) {
      const q = n.length;
      n.push(i, i.x, i.z, i.rot, i.w, i.d, i.r);
      if (i === act) ja = false;
      for (let k = q; ja && k < q + 7; k++) if (o[k] !== n[k]) ja = false;
    }
    return ja;
  }
  // Alle Paare, die nah genug beieinander stehen
  paare(I, F, fach) {
    for (const i of I) ((k) => F.get(k)?.push(i) ?? F.set(k, [i]))(fach(i.x, i.z));
    // Häuser gibt es viele, eigene Regeln haben sie nicht: nur von den Bauten mit Regel aus suchen
    const hat = (this.hat = I.filter((i) => liste(i.t).length || NACHB().has(i.t))),
      H = new Set(hat),
      um = (i) => i.r || hyp(i.w, i.d) / 2;
    this.kand = [];
    for (const a of hat)
      for (let u = -1; u < 2; u++)
        for (let w = -1; w < 2; w++)
          for (const b of F.get(fach(a.x + u * 48, a.z + w * 48)) || []) {
            if (a === b || (b.id < a.id && H.has(b))) continue;
            const D2 = (a.x - b.x) ** 2 + (a.z - b.z) ** 2,
              U = um(a) + um(b);
            if (D2 > (U + WEIT) ** 2) continue;
            const l = alle(a, b);
            if (!l || D2 > (U + l.weite) ** 2 || fernab(a, b) > l.weite || fernab(b, a) > l.weite) continue;
            this.kand.push({ a, b, l, D2, U });
          }
  }
  // Was entsteht, wenn it hier steht? Linien für die Vorschau. Gerechnet wird genau wie beim Bauen, nur auf einer Kopie:
  // so verspricht sie nichts, was dann nicht kommt
  ahnung(it) {
    if (!PARTNER().has(it.t) || !(it.r || it.w)) return [];
    const W = this.W,
      o = { ...it, id: -1 },
      r = (it.r || hyp(it.w, it.d) / 2) + 1,
      z = [o.x - r, o.z - r, o.x + r, o.z + r];
    let p = this.probe;
    if (!p || p.zu !== this.C || p.ohne !== it.id) {
      p = this.probe = new Verbund(Object.create(W, { items: { value: [], writable: true } }));
      p.zu = this.C;
      p.ohne = it.id;
      p.C = new Map([...this.C].map(([k, c]) => [k, { ...c }]));
      p.rest = W.items.filter((b) => b.id !== it.id);
    }
    p.W.items = [...p.rest, o];
    p.sync([z, ...(p.zone ? [p.zone] : [])], o);
    p.zone = z;
    return p.L.filter((c) => [c.a, c.b, c.c].includes(o)).flatMap((c) => (c.R.skizze || skizze)(p.werte(c), c.L));
  }
  neu() {
    this.nr++;
    this.W.maskDirty = true;
    this.fertigNeu = true;
  }
  key(id) {
    return this.V.get(id)?.key || '';
  }
  paar(k, a, b, e = {}) {
    const d = hyp(a.x - b.x, a.z - b.z),
      r = (i) => i.r || hyp(i.w, i.d) / 2;
    if (d > r(a) + r(b) + WEIT) return { k, a, b };
    [a, b] = vor(a, b);
    let R = regel(a, b);
    if (!R && (R = regel(b, a))) [a, b] = [b, a];
    if (!R || d > r(a) + r(b) + R.weite) return { k, a, b };
    const n = (e.m ??= abstand(a, b));
    return n.gap > R.weite || n.gap < (R.nah || 0) ? { k, a, b } : { k, a, b, R, ...n };
  }
  // Wurde geplant, während das Gelände noch glitt, wird neu geplant, sobald es steht: sonst hinge die Höhe von der Zahl der Bilder ab
  schwebt(c) {
    return c.fl && !this.W.T.mv;
  }
  unruhig({ a, b }) {
    const l = b?.pts ? [a] : [a, b];
    return !!this.W.T.mv && this.W.T.unruhig([Math.min(...l.map((i) => i.x)), Math.min(...l.map((i) => i.z)), Math.max(...l.map((i) => i.x)), Math.max(...l.map((i) => i.z))], 12);
  }
  werte(c) {
    const { a, b } = c,
      W = this.W;
    return { ...c, W, vb: this, alt: !!c.alt || zwischen(a, b, c.gap), h: (x, z) => W.T.h(x, z), nass: (x, z) => W.T.h(x, z) < WL - 0.05, R: (...s) => rng((a.seed * 31 + (b.seed ?? 1)) % 1e6, 611, ...s), frei: (x, z, m = 0.2) => this.frei(x, z, m, [a, b]) };
  }
  lage(c) {
    if (c.L !== undefined) return c.L;
    c.fl = this.unruhig(c);
    const l = c.R.plan(this.werte(c));
    return (c.L = l && !this.versperrt(l, c) ? l : null);
  }
  // Zwei Notizen am selben Bau: dieselbe Seite oder fast derselbe Winkel derselben Plattform?
  eng(m, n) {
    if (!m || !n || (m.p || 0) !== (n.p || 0)) return false;
    return m.s !== undefined ? m.s === n.s : m.w !== undefined && Math.cos(m.w - n.w) > 0.75;
  }
  krone(a, R, L, alt, fern, nr) {
    const k = 'b' + a.id + nr,
      o = alt && alt.get(k);
    let c = o && !this.schwebt(o) && a !== this.hdAct && fern(a, a, 16) ? o : null;
    if (!c) {
      c = { k, a, L: null };
      let l = this.lin.get(R);
      if (!l) this.lin.set(R, (l = this.W.items.filter((t) => R.linie.includes(t.t))));
      const t = l
        .filter((t) => t.pts || (Math.abs(t.x - a.x) < 24 && Math.abs(t.z - a.z) < 24))
        .map((t) => [t.pts ? Math.min(...t.pts.map((p, i) => (i ? segD(t.pts[i - 1], p, a.x, a.z) : 1e9))) : hyp(t.x - a.x, t.z - a.z) - 2 * t.s, t])
        .filter((e) => e[0] < 13)
        .sort((p, q) => p[0] - q[0] || p[1].seed - q[1].seed)
        .slice(0, 8);
      for (const [, b] of t) {
        const e = { k, a, b, R, gap: 0, L: null };
        e.fl = this.unruhig(e);
        e.L = R.lose(this.werte(e));
        if (e.L && !this.versperrt(e.L, e)) {
          c = e;
          break;
        }
      }
    }
    this.C.set(k, c);
    c.a = a;
    if (!c.L || L.some((o) => schneidet(c.L, o.L))) return null;
    const an = (v) => ((d) => (d > 3.14159 ? 6.28319 - d : d))(Math.abs(v) % 6.28319);
    return L.some((o) => (o.a === a || o.b === a) && ((n) => n && n.w !== undefined && an(n.w - (c.L.an?.[0]?.w ?? 99)) < 0.8)(o.L.an?.[o.a === a ? 0 : 1])) ? null : c;
  }
  // Was im Weg stehen kann, in Fächern
  hindernis(x, z) {
    if (!this.hd) {
      this.hd = new Map();
      for (const o of [...this.W.items, ...this.W.virt.values()]) {
        const e = this.hdAct && (o === this.hdAct || o.of === this.hdAct.id) ? null : this.hindern(o);
        if (!e) continue;
        const b = o.pts ? [Math.min(...o.pts.map((p) => p[0])), Math.min(...o.pts.map((p) => p[1])), Math.max(...o.pts.map((p) => p[0])), Math.max(...o.pts.map((p) => p[1]))] : ((r) => [o.x - r, o.z - r, o.x + r, o.z + r])(o.r || (o.w ? umkreis(o) : 1));
        for (let i = Math.floor((b[0] - 2) / 12); i <= Math.floor((b[2] + 2) / 12); i++) for (let j = Math.floor((b[1] - 2) / 12); j <= Math.floor((b[3] + 2) / 12); j++) ((k) => this.hd.get(k)?.push(e) ?? this.hd.set(k, [e]))(i * 4096 + j);
      }
    }
    const l = this.hd.get(Math.floor(x / 12) * 4096 + Math.floor(z / 12)) || [];
    return this.dort?.length ? [...l, ...this.dort] : l;
  }
  hindern(o) {
    const art = o.of && !FOOT[o.t] ? (o.t === 'path' || o.t === 'tree' ? 0 : 1) : FOOT[o.t] ? 2 : KLEIN[o.t] ? 3 : { deco: 3, field: 4, wall: 5, tree: 6 }[o.t];
    return art && !(o.pts && o.pts.length < 2) ? { o, art } : null;
  }
  trifft({ o, art }, x, z, m) {
    if (art === 1) return o.pts ? o.pts.some((p, i) => i && segD(o.pts[i - 1], p, x, z) < (o.th || o.w || 1) + m) : hyp(o.x - x, o.z - z) < (o.r || (o.w || 1) / 2) + m;
    if (art === 5) return o.pts.some((p, i) => i && segD(o.pts[i - 1], p, x, z) < 0.35 + m);
    if (art === 6) return hyp(o.x - x, o.z - z) < (o.k === 'busch' || o.k === 'fels' ? 0.7 : 0.35) * o.s + m;
    if (!o.w && !o.r) return hyp(o.x - x, o.z - z) < 1 + m;
    return inside(o, x, z, m);
  }
  versperrt(l, c) {
    const W = this.W,
      m = (l.breit || 1) / 2,
      { weg } = l;
    for (let i = 1; i < weg.length; i++) {
      const [p, q] = [weg[i - 1], weg[i]],
        n = Math.max(1, Math.ceil(hyp(q[0] - p[0], q[2] - p[2]) / 0.6));
      for (let k = 0; k <= n; k++) {
        const t = k / n,
          x = p[0] + (q[0] - p[0]) * t,
          y = p[1] + (q[1] - p[1]) * t,
          z = p[2] + (q[2] - p[2]) * t,
          uH = y - W.T.h(x, z);
        for (const e of this.hindernis(x, z)) {
          const { o, art } = e;
          if (((o === c.a || o === c.b) && !imFluegel(o, x, z, m)) || (o.of && (o.of === c.a.id || o.of === c.b?.id))) continue;
          if (l.hoch && ((art === 3 && KLEIN[o.t] !== 2) || art === 4 || (art === 5 && uH > 2.4) || (art === 6 && (o.k === 'busch' || o.k === 'fels' || l.baeume)))) continue;
          if (!l.hoch && (art === 3 || art === 4 || art === 6) && l.locker) continue; // baut selbst drum herum
          if (this.trifft(e, x, z, m)) return true;
        }
        if (l.hoch ? uH < 2.6 && !l.wegfrei && W.pathNear(x, z, 0.2) : !l.wegfrei && W.pathNear(x, z, m * 0.5)) return true;
      }
    }
    return false;
  }
  frei(x, z, m, ohne = []) {
    return !this.W.pathNear(x, z, m) && !this.hindernis(x, z).some((e) => !ohne.includes(e.o) && !(e.o.of && ohne.some((o) => o.id === e.o.of)) && this.trifft(e, x, z, m));
  }
  // Umgebung eines Baus wie beim Bauen selbst, für Türen und Höhen
  umfeld(it) {
    let c = this.or.get(it.id);
    if (!c) this.or.set(it.id, (c = this.W.umfeld(it)));
    return c;
  }
  // Netze eines Baus, auch wenn er aus Teilen besteht
  // Steht das Netz noch dort, wo der Bau vorher war?
  fremd(it) {
    const n = this.W.M.get(it.id);
    return !!n?.mesh && it.x !== undefined && n.x !== undefined && hyp(n.x + n.mesh.position.x - it.x, n.z + n.mesh.position.z - it.z) > 0.02;
  }
  netze(it) {
    const W = this.W;
    return (TEILE[it.t] ? [...W.virt.values()].filter((v) => v.of === it.id && FOOT[v.t]) : [it]).map((i) => W.M.get(i.id)).filter((n) => n?.mesh);
  }
  fertig(it) {
    const W = this.W;
    if (it.t === 'tree') return true;
    if (!TEILE[it.t]) return W.ready(it.id) && W.M.has(it.id);
    return W.ready(it.id) && [...W.virt.values()].every((v) => v.of !== it.id || v.t === 'tree' || (W.ready(v.id) && W.M.has(v.id)));
  }
  drop(m) {
    if (m.gm) this.W.back(m.gm);
    for (const o of m.out?.voll || []) o.voll = false; // das Fenster ist wieder frei
    for (const [a] of m.anim || []) entlasse(a);
    if (!m.mesh) return;
    entlasse(m.mesh);
    m.mesh.geometry.userData.gone = true;
  }
  // je Bild: ausstehende bauen, wachsen lassen, bewegen
  // spaeter: dieses Bild ist schon voll, gebaut wird im nächsten
  tick(now, dt, spaeter) {
    const W = this.W,
      t0 = performance.now();
    let mv = false;
    if (this.offen && !spaeter) {
      let rest = false;
      for (const c of this.L) {
        const o = this.M.get(c.k);
        if (c.R.tasten && [c.a, c.b].some((i) => this.fremd(i))) {
          rest = true; // gleich kommt das richtige Netz
          continue;
        }
        if (!this.fertig(c.a) || !this.fertig(c.b)) {
          if (o) {
            this.drop(o);
            this.M.delete(c.k);
          }
          rest = true;
          continue;
        }
        const key = kenn(c.a) + (c.b ? kenn(c.b) : '') + JSON.stringify([c.L.weg.map((p) => p.map((v) => +v.toFixed(2)))]) + (c.L.key || '') + (c.R.tasten ? [c.a, c.b].flatMap((i) => this.netze(i).map((n) => n.key)).join() + (c.L.wer ? W.M.get(c.L.wer[1])?.key : '') : '');
        if (o?.key === key) continue;
        // beim Ziehen folgt das Stück so oft, wie es flüssig bleibt
        if (performance.now() - t0 > 4 || (o && t0 - o.t < Math.max(40, o.cost * 10))) {
          rest = true;
          continue;
        }
        this.baue(c, o, key, now);
        mv = true;
      }
      this.offen = rest;
    }
    for (const m of this.M.values()) {
      for (const [a, f] of m.anim) {
        f(a, now, dt, NIX);
        mv = true;
      }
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
    }
    if (this.fertigNeu && !this.offen && !W.hand) {
      this.fertigNeu = false;
      W.dirty = true; // Leute, Laternen und Höfe ziehen nach
    }
    return mv;
  }
  baue(c, o, key, now) {
    const W = this.W,
      t0 = performance.now(),
      v = this.werte(c),
      g = new G((c.a.seed * 31 + (c.b.seed ?? 1)) % 1e6);
    try {
      c.R.bau(g, v, c.L);
    } catch (e) {
      console.error('Verbund', c.a.t, c.b.t, e);
      (W.errors ??= []).push('verbund ' + c.a.t + ': ' + e.message);
    }
    const n = { key, c, out: g.out, mesh: null, gm: null, anim: [], grow: o?.grow ?? now };
    if (!g.empty) {
      const m = (n.mesh = new T.Mesh(g.geometry(), W.mat));
      m.castShadow = m.receiveShadow = true;
      if (now - n.grow < 1.1 && !W.still && W.fuge.lief) {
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
    for (const a of g.out.anim) {
      const m = new T.Mesh(a.g.geometry(), W.mat);
      m.position.set(...a.p);
      m.rotation.order = 'YXZ';
      m.rotation.y = a.r || 0;
      m.castShadow = m.receiveShadow = true;
      m.userData.p = m.position.clone();
      W.s.add(m);
      n.anim.push([m, a.f]);
    }
    if (o) this.drop(o);
    n.t = performance.now();
    n.cost = n.t - t0;
    this.M.set(c.k, n);
    this.neu();
  }
  paint(m) {
    for (const n of this.M.values()) {
      for (const [x, z, r] of n.out.lamps) m.dot(m.c1, x, z, r, '0,0,255');
      n.c.R.mal?.(n.c.L, m);
    }
  }
}
