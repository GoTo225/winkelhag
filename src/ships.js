// Schiffe und Boote: vom Ruderboot bis zur Karavelle, zum Aufziehen, Ändern und Fahrenlassen
import { WL } from './shade.js';
import { hyp, clamp, vary, sample } from './util.js';
import { G } from './geo.js';
import { schiff, bild, ART, breite, SEGEL, MUSTER, LADUNG, ZEICHEN, stil } from './ships-model.js';
import { Flotte, rund } from './ships-life.js';
import { platz, artFuer } from './ships-water.js';
let F = null; // die Flotte dieser Welt
const flotte = (W) => (F?.W === W ? F : (F = new Flotte(W))),
  FORM = ['seed', 'sc', 'mu', 'em', 'la', 'bu'],
  LEER = 'Hier ist kein Wasser für ein Schiff. Zieh unter Land einen Fluss, einen See oder das Meer auf.';
const ort = (it) => {
  const [a, b] = ART[it.k]?.L || (it.k = 'boot') && ART.boot.L;
  it.d = clamp(it.d || ART[it.k].std, a, b);
  if (!it.pts && it.x === undefined) [it.x, it.z, it.rot] = [0, 0, 0];
  return F.ort(it);
};
// Umriss auf dem Wasser, spitz wie ein Schiff
const umriss = (o, m = 0) => {
  const s = Math.sin(o.a),
    c = Math.cos(o.a),
    L = o.L / 2 + m,
    B = o.B / 2 + m;
  return [[0, 1], [0.6, 0.74], [0.95, 0.35], [1, -0.1], [0.92, -0.6], [0.6, -0.95], [-0.6, -0.95], [-0.92, -0.6], [-1, -0.1], [-0.95, 0.35], [-0.6, 0.74]].map(([u, v]) => [o.x + u * B * c + v * L * s, o.z + v * L * c - u * B * s]);
};
// Welche Schiffe passen zu dieser Länge? Die rechte Taste blättert weiter
const REIHE = [
  [4.5, ['boot']],
  [6.4, ['fischer', 'faehre']],
  [8.8, ['kahn', 'faehre', 'fischer']],
  [12.4, ['kogge', 'lang', 'kahn']],
  [99, ['karavelle', 'lang', 'kogge']],
];
const waehl = (L, v) => {
  const l = REIHE.find((q) => L < q[0])[1].filter((k) => L >= ART[k].L[0] && L <= ART[k].L[1] + 0.01);
  return l.length ? l[v % l.length] : artFuer(L);
};
const kinds = (S, c, h) => {
  const { W, hint, snd, view, ter } = c,
    f = flotte(W);
  f.S = S;
  f.cam = c.cam;
  let vor = null,
    mal = 0;
  const wasser = (p) => ter.h(p.x, p.z) < WL - 0.25,
    fertig = (it) => {
      const o = ort(it);
      if (o.ziel && !it.pts) [it.x, it.z, it.rot] = o.ziel;
      Object.assign(it, { d: o.L, k: o.k, w: o.B });
      if (it.pts) [it.x, it.z] = it.pts[0];
      W.sync(it);
      W.site([it.id]);
      snd.clack(7);
      c.save();
      c.select(it);
    },
    neu = (t) => ({ ...t.o, seed: h.seed() }),
    start = (it) => {
      W.add(it);
      W.draft.add(it.id);
      vor = null;
    },
    zeig = (a, e) => {
      const n = performance.now(),
        full = n - mal > 160;
      if (full) mal = n;
      W.sync(a.it, full);
      if (a.it.k !== a.zk) {
        if (a.zk) snd.clack(2, 1.1);
        a.zk = a.it.k;
      }
      S.dim(S.measure(a.it), e);
    };
  return {
    schiff: {
      hover(p, t, ov) {
        const key = [p.x.toFixed(1), p.z.toFixed(1), W.items.length, t.name].join();
        if (vor?.key !== key) {
          const k = t.o.k || 'fischer';
          vor = { key, o: platz(f.lage(null), { x: p.x, z: p.z, a: view.a + Math.PI / 2 - 0.3, L: ART[k].std, k }, { snap: S.snapping(), weit: 12 }) };
        }
        const o = vor.o;
        if (!o) return ov.ring('gone', p.x, p.z, 0.8);
        const l = umriss(o);
        ov.line('fill', l, true);
        ov.line(o.b ? 'dock' : 'ghost', l, true);
      },
      start(p, t) {
        const E = f.lage(null);
        let q = p;
        // an Land gedrückt: am nächsten Wasser beginnen
        if (!wasser(p)) {
          const o = platz(E, { x: p.x, z: p.z, a: 0, L: 2.9, k: 'boot' }, { snap: false, weit: 12 });
          if (o) q = { x: o.x, z: o.z };
        }
        return { it: neu(t), on: false, p0: { x: q.x, z: q.z }, p1: { x: p.x, z: p.z }, E, k: t.o.k, v: 0, dl: 0 };
      },
      drag(e, p, a) {
        const { it, E } = a,
          dx = p.x - a.p0.x,
          dz = p.z - a.p0.z,
          l = hyp(dx, dz);
        a.p = p;
        if (!a.on && hyp(p.x - a.p1.x, p.z - a.p1.z) < 1.1) return;
        const rot = l > 0.4 ? Math.atan2(dx, dz) : it.rot || 0,
          max = a.k ? ART[a.k].L[1] : ART.karavelle.L[1],
          w = clamp(l + a.dl, a.k ? ART[a.k].L[0] : 2.9, max);
        let o = null;
        for (let L = w; !o && L >= 2.89; L = L > 2.9 ? Math.max(2.9, L - 0.6) : 0) {
          const k = a.k && L >= ART[a.k].L[0] ? a.k : waehl(L, a.v);
          o = platz(E, { x: a.p0.x + (Math.sin(rot) * L) / 2, z: a.p0.z + (Math.cos(rot) * L) / 2, a: rot, L, k }, { snap: S.snapping(), fest: true });
          if (o && o.L < L - 0.01) o = null;
        }
        o ??= platz(E, { x: a.p0.x, z: a.p0.z, a: rot, L: Math.min(w, 9), k: a.k || waehl(Math.min(w, 9), a.v) }, { snap: false });
        if (!o) return S.dim('Hier ist kein Wasser', e);
        Object.assign(it, { k: o.k, x: o.x, z: o.z, rot: o.a, d: o.L, w: o.B });
        if (!a.on) {
          a.on = true;
          start(it);
        }
        zeig(a, e);
        if (w - o.L > 1.5) S.dim(S.measure(it) + ', mehr passt hier nicht', e);
      },
      wheel(d, a, e) {
        a.dl = clamp(a.dl + d * 0.8, -14, 17);
        if (a.p) this.drag(e, a.p, a);
      },
      right(a) {
        a.v++;
        if (a.k || a.it.k === waehl(a.it.d || 3, a.v)) a.it.seed = h.seed();
        snd.clack(4, 1.2);
      },
      end(a) {
        const it = a.it;
        if (!a.on) {
          const k = a.k || 'fischer',
            o = platz(a.E, { x: a.p1.x, z: a.p1.z, a: view.a + Math.PI / 2 - 0.3, L: ART[k].std, k }, { snap: S.snapping() });
          if (!o) {
            c.revert();
            hint(LEER);
            return;
          }
          Object.assign(it, { k: o.k, x: o.x, z: o.z, rot: o.a, d: o.L, w: o.B });
          W.add(it);
          if (k !== o.k || o.L < ART[k].std * 0.8) hint('Für ' + ART[k].n + ' ist es hier zu eng, darum ist es etwas kleiner geworden.');
        }
        fertig(it);
      },
    },
    route: {
      hover(p, t, ov) {
        ov.ring(wasser(p) ? 'ghost' : 'gone', p.x, p.z, 1);
      },
      start(p, t) {
        return { it: { ...neu(t), pts: [[p.x, p.z]] }, on: false, raw: [[p.x, p.z]], k: t.o.k, v: 0, dl: 0 };
      },
      drag(e, p, a) {
        const l = a.raw.at(-1);
        a.p = p;
        if (hyp(p.x - l[0], p.z - l[1]) > 1.1) a.raw.push([p.x, p.z]);
        else if (!e.force_) return;
        // zurückziehen kürzt
        const n = a.raw.length;
        for (let i = 0; i < n - 6; i++) if (n > 8 && hyp(a.raw[i][0] - p.x, a.raw[i][1] - p.z) < 1 && i > 2 && n - i < 30) {
          a.raw.length = i + 1;
          break;
        }
        const s = h.smoothLine(a.raw),
          w = sample(s, 1);
        if (w.length < 5 && !a.on) return;
        f.seekarte();
        const lu = w.map((q) => f.karte.luft(q.x, q.z)).filter((v) => v > 0.8),
          eng = lu.length ? Math.min(...lu) : 0,
          end = Math.max(1.4, Math.min(f.karte.luft(...a.raw[0]), f.karte.luft(...a.raw.at(-1)))),
          L = clamp(Math.min(eng * 3.4, end * 2.3, w.length * 0.6) + a.dl, a.k ? ART[a.k].L[0] : 2.9, a.k ? ART[a.k].L[1] : 20),
          k = a.k || waehl(L, a.v + (a.it.seed % 2));
        Object.assign(a.it, { pts: s, k, d: Math.round(clamp(L, ...ART[k].L) * 2) / 2 });
        a.it.w = breite(k, a.it.d);
        if (!a.on) {
          a.on = true;
          start(a.it);
        }
        zeig(a, e);
      },
      wheel(d, a, e) {
        a.dl = clamp(a.dl + d * 0.8, -14, 14);
        if (a.p && a.on) this.drag({ clientX: e.clientX, clientY: e.clientY, force_: true }, a.p, a);
      },
      right(a) {
        a.v++;
        a.it.seed = h.seed();
        snd.clack(4, 1.2);
      },
      end(a, e) {
        if (!a.on) {
          c.revert();
          hint(e.pointerType === 'touch' ? 'Zieh mit dem Finger eine Linie übers Wasser.' : 'Halte die Maustaste gedrückt und zieh eine Linie übers Wasser. Dort fährt dann ein Schiff hin und her.');
          return;
        }
        if (!ort(a.it).P) {
          c.revert();
          hint(ort(a.it).trocken ? LEER : 'Da kommt kein Schiff durch. Zieh die Linie übers offene Wasser.');
          return;
        }
        fertig(a.it);
      },
    },
  };
};
// Weiteste schöne Strecke von hier aus, für den Schalter Fährt
const strecke = (it) => {
  const o = ort(it);
  if (o.sw === o.wish && o.sz) return o.sz;
  F.seekarte();
  const k = F.karte,
    a = k.nah(o.x, o.z, o.B / 2 + 0.8, 14);
  let b = null,
    bw = 0;
  if (a)
    for (let i = 0; i < 90; i++) {
      const w = (i % 30) * 0.2094,
        r = 12 + ((i / 30) | 0) * 12,
        p = [a[0] + Math.sin(w) * r, a[1] + Math.cos(w) * r],
        lu = k.luft(...p);
      if (lu < o.L * 0.45 + 0.3) continue;
      const s = Math.min(lu, 12) + r * 0.5 + (k.frei(a, p, o.B / 2 + 0.5) ? 9 : 0);
      if (s > bw) [bw, b] = [s, p];
    }
  o.sw = o.wish;
  return (o.sz = b ? [[o.x, o.z], b] : null);
};
const tool = (name, k, seed, d, demo = 'M-60 24L70-22') => ({ name, kind: 'schiff', demo, o: k ? { t: 'ship', k } : { t: 'ship' }, bild: () => bild(k || 'kogge', seed, d ? { d } : {}) });
export const SHIPS = {
  build: {
    ship(it, c) {
      const f = flotte(c.W || F?.W || { items: [], paths: [], T: { h: () => -9 } });
      void f;
      const o = c.W ? ort(it) : { k: it.k, L: it.d };
      const g = schiff({ ...it, k: o.k, d: o.L }, { roh: c.roh, stand: c.bau && c.W?.M.get(it.id)?.roh });
      g.out.roh = c.roh;
      return g;
    },
  },
  names: { ship: 'Schiff' },
  menu: {
    hafen: [
      tool('Schiff', null, 12),
      { name: 'Schiffsroute', kind: 'route', demo: 'M-150 26C-90-34-30 46 40 0S120-20 150 10', o: { t: 'ship' }, bild: () => bild('lang', 21, { sc: 2, mu: 1 }) },
      tool('Ruderboot', 'boot', 4),
      tool('Fischerboot', 'fischer', 3),
      tool('Fähre', 'faehre', 6),
      tool('Lastkahn', 'kahn', 8),
      tool('Langschiff', 'lang', 5),
      tool('Kogge', 'kogge', 9, 0, 'M-90 30L100-30'),
      tool('Karavelle', 'karavelle', 7, 0, 'M-110 34L120-34'),
    ],
  },
  kinds,
  panel: {
    ship(it, { chips, sw }) {
      const s = stil(it),
        big = ART[it.k].L,
        ro = it.pts || strecke(it);
      chips('k', Object.entries(ART).map(([k, a]) => [k, a.n]), 'Schiff');
      const g = [0.08, 0.5, 0.95].map((t) => Math.round((big[0] + (big[1] - big[0]) * t) * 10) / 10);
      chips('d', g.map((v, i) => [v, ['Klein', 'Mittel', 'Groß'][i]]), 'Größe');
      if (ro) chips('pts', [[null, 'Liegt'], [ro, 'Fährt']], 'Fahrt');
      if (it.k !== 'boot' && it.k !== 'faehre') {
        chips('segel', [[null, 'Von selbst'], [1, 'Gesetzt'], [0, 'Gerefft']], 'Segel');
        sw('sc', SEGEL, 'Segelfarbe');
        chips('mu', [[null, 'Zufall'], ...MUSTER.map((n, i) => [i, n])], 'Segelmuster');
        chips('em', [[null, 'Zufall'], ['ohne', 'Ohne'], ...Object.entries(ZEICHEN).map(([k, z]) => [k, z[0]])], 'Zeichen im Segel');
      }
      if (it.k === 'lang' || it.k === 'karavelle') chips('bu', [[null, 'Zufall'], ['drache', 'Drache'], ['pferd', 'Pferd'], ['schwan', 'Schwan'], ['ohne', 'Ohne']], 'Figur am Bug');
      chips('la', [[null, 'Zufall'], ...Object.entries(LADUNG)], 'Ladung');
      void s;
    },
  },
  handles: {
    // Bug und Heck ziehen: länger, kürzer, gedreht. Das andere Ende bleibt, wo es ist
    ship(add, it, { gp }) {
      if (it.pts) return;
      for (const e of [1, -1])
        add(
          'dot',
          '',
          'Größe ändern',
          () => {
            const o = F.ort(it);
            return gp([o.x + (Math.sin(o.a) * o.L * e) / 2, 0, o.z + (Math.cos(o.a) * o.L * e) / 2]);
          },
          (ev, { s, p }) => {
            if (!p) return;
            const x = s.x - (Math.sin(s.rot) * s.d * e) / 2,
              z = s.z - (Math.cos(s.rot) * s.d * e) / 2,
              l = clamp(hyp(p.x - x, p.z - z), 2.9, 20),
              a = Math.atan2(p.x - x, p.z - z);
            let k = s.k;
            if (l < ART[k].L[0] || l > ART[k].L[1]) k = waehl(l, 0);
            Object.assign(it, { k, d: clamp(l, ...ART[k].L), rot: e > 0 ? a : a + Math.PI, x: x + (Math.sin(a) * l) / 2, z: z + (Math.cos(a) * l) / 2 });
          },
          { tip: 'Ziehen macht das Schiff größer oder kleiner' },
        );
    },
  },
  measure: { ship: (it) => ART[it.k].n + ', ' + (Math.round(it.d * 10) / 10 + '').replace('.', ',') + ' m lang' },
  frei: {
    ship: {
      form: (it) => {
        const o = ort(it);
        return [o.k, Math.round(o.L * 2), ...FORM.map((k) => it[k])].join('|');
      },
      setz: (mesh, it, g, W) => flotte(W).setz(mesh, it, g),
      plan: (it, g, n) => F.plan(it, g, n),
      ort: (it) => {
        const o = ort(it);
        return { x: o.x, z: o.z, rot: o.a, w: o.B, d: o.L, umriss: (m) => umriss(o, m), weg: o.P?.[0] };
      },
    },
  },
  life: (W, scene, life) => {
    const f = flotte(W);
    f.link(scene, life);
    return f;
  },
};
export { G, vary, rund };
