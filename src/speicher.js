// Speicherstadt: ein Zug ergibt ein Fleet mit Speichern auf beiden Seiten. Werkzeuge, Auswahl und Griffe.
// speicher-plan.js stellt auf und formt den Grund, speicher-haus.js baut die Häuser, speicher-fleet.js das Wasser dazwischen
import { FOOT, clamp, hyp, rng } from './util.js';
import { MEHR } from './mass.js';
import { auf } from './harbor-ground.js';
import { kaiW } from './harbor-build.js';
import { ufer, linieVon, stueck, kaiAn } from './harbor.js';
import * as R from './row.js';
import { speicher, ZIEGEL } from './speicher-haus.js';
import { fleet } from './speicher-fleet.js';
import { lauf, rast, breit, hoeheY, vorn } from './speicher-plan.js';
Object.assign(FOOT, { speicher: 1 });
const KURZ = 13, // kürzer wird kein Fleet
  zahl = (n, a, b) => n + ' ' + (n === 1 ? a : b);
// Das Fleet folgt der Maus wie ein Seil: gesetzte Punkte bleiben liegen, nur das letzte Stück schwenkt mit. So steht beim Ziehen, was steht
const SEIL = 8;
function schnur(l, p) {
  const R = Math.hypot(p.x, p.z),
    k = R > 58 + MEHR ? (58 + MEHR) / R : 1,
    [x, z] = [p.x * k, p.z * k],
    rd = (v) => Math.round(v * 100) / 100;
  // zurückgezogen: Punkte hinter der Maus wieder aufnehmen
  while (l.length > 1) {
    const [a, b] = [l.at(-2), l.at(-1)];
    if ((x - b[0]) * (b[0] - a[0]) + (z - b[1]) * (b[1] - a[1]) > 0) break;
    l.pop();
  }
  for (let i = 0; i < 30; i++) {
    const a = l.at(-1),
      d = hyp(x - a[0], z - a[1]);
    if (d < SEIL * 1.5) break;
    let w = Math.atan2(x - a[0], z - a[1]);
    // nicht zu scharf abbiegen
    if (l.length > 1) {
      const b = l.at(-2),
        v = Math.atan2(a[0] - b[0], a[1] - b[1]);
      w = v + clamp(Math.atan2(Math.sin(w - v), Math.cos(w - v)), -0.5, 0.5);
    }
    l.push([rd(a[0] + Math.sin(w) * SEIL), rd(a[1] + Math.cos(w) * SEIL)]);
  }
  const a = l.at(-1);
  return hyp(x - a[0], z - a[1]) > 2 ? [...l, [rd(x), rd(z)]] : l.length > 1 ? [...l] : null;
}
function kinds(S, c, h) {
  const { W } = c,
    kids = (id) => W.items.filter((i) => i.an?.f === id),
    klack = (a, n) => {
      if (a.n !== n && a.n !== undefined) c.snd.clack(2, 0.85 + (n % 8) * 0.05);
      a.n = n;
    };
  // ---- Speicherstadt ----
  const zeig = (e, a, voll) => {
    const it = a.it;
    if (!a.on) {
      a.on = true;
      W.add(it);
    }
    W.sync(it, !!voll);
    for (const k of kids(it.id)) if (k.t === 'speicher') W.draft.add(k.id);
    W.sync(it, !!voll);
    const n = kids(it.id).filter((k) => k.t === 'speicher').length;
    klack(a, n);
    a.z = performance.now();
    if (e) S.dim(Math.round(lauf(it).L) + ' m, ' + zahl(n, 'Speicher', 'Speicher'), e);
  };
  const stadt = {
    hover(p, t, ov) {
      const u = ufer(p.x, p.z, 5);
      ov.ring(u ? 'dock' : 'ghost', (u || p).x, (u || p).z, (t.o.w || 7) / 2);
    },
    start(p, t) {
      // am Wasser begonnen: eine Zeile am Ufer, sonst ein neues Fleet
      const u = ufer(p.x, p.z, 5),
        it = { ...t.o, seed: h.seed(), pts: [] };
      if (u) it.ufer = 1;
      return { it, on: false, u, l: u && linieVon(u), s: 0, z: 0, raw: [[p.x, p.z]], p0: p };
    },
    drag(e, p, a) {
      const now = performance.now();
      if (a.u && !a.on) {
        // vom Ufer weg gezogen: doch ein Fleet ins Land
        const d = hyp(p.x - a.p0.x, p.z - a.p0.z);
        if (d < 5) return;
        const weg = Math.min(...a.l.map((q) => hyp(q.x - p.x, q.z - p.z)));
        if (weg > d * 0.55) {
          a.u = null;
          delete a.it.ufer;
          a.raw = [[a.p0.x, a.p0.z]];
        }
      }
      if (a.u) {
        let b = null;
        for (const q of a.l) {
          const d = hyp(q.x - p.x, q.z - p.z) + 0.12 * Math.abs(q.s - a.s);
          if (!b || d < b.d) b = { d, s: q.s };
        }
        if (Math.abs(b.s) < KURZ - 4 || Math.abs(b.s - a.s) < 0.5 || now - a.z < 45) return;
        a.s = b.s;
        a.it.pts = stueck(a.l, Math.sign(b.s) * rast(a.it, Math.abs(b.s)));
        if (a.it.pts.join() === a.k) return;
        a.k = a.it.pts.join();
        return zeig(e, a);
      }
      if (now - a.z < 45) return;
      const q = schnur(a.raw, p);
      if (!q || hyp(q.at(-1)[0] - q[0][0], q.at(-1)[1] - q[0][1]) < KURZ) return;
      const k = q.join();
      if (k === a.k) return;
      a.k = k;
      a.it.pts = q;
      zeig(e, a);
    },
    wheel(d, a, e) {
      a.it.h = clamp((a.it.h || 3) + d, 2, 6);
      if (a.on) zeig(e, a);
      else S.dim(a.it.h + ' Böden', e);
    },
    right(a, e) {
      a.it.seed = h.seed();
      if (a.on) zeig(e, a);
    },
    end(a) {
      if (!a.on) {
        // nur geklickt: ein kleines Viertel um die Stelle herum
        if (a.u) {
          const s = clamp(-14, a.l[0].s, 0);
          a.it.pts = stueck(a.l.map((q) => ({ ...q, s: q.s - s })), Math.min(28, a.l.at(-1).s - s));
        } else {
          const w = c.view?.a || 0,
            [x, z] = [Math.cos(w), -Math.sin(w)],
            { x: X, z: Z } = a.p0;
          a.it.pts = [-22, -8, 8, 22].map((s, i) => [X + x * s + z * (i % 3 ? 1.2 : 0), Z + z * s - x * (i % 3 ? 1.2 : 0)]);
        }
        zeig(null, a, true);
      } else zeig(null, a, true);
      const l = kids(a.it.id);
      if (!l.some((k) => k.t === 'speicher')) {
        c.revert();
        c.hint('Hier ist zu wenig Platz. Zieh die Speicherstadt über eine freie Wiese oder am Ufer entlang.');
        return;
      }
      // erst das Wasser, dann wandert der Bau das Fleet entlang
      const F = lauf(a.it),
        wo = (o) => (o.pts ? 0 : F.pts.reduce((m, p) => ((d) => (d < m[0] ? [d, p.s] : m))(hyp(p.x - o.x, p.z - o.z)), [1e9, 0])[1]);
      l.sort((x, y) => !!y.pts - !!x.pts || wo(x) - wo(y));
      W.site([a.it.id, ...l.map((k) => k.id)], clamp(9 / l.length, 0.25, 0.7));
      c.snd.clack(7);
      c.save();
      c.select(a.it);
    },
  };
  // ---- Einzelne Speicher: einer oder eine Reihe an Kai, Straße oder frei ----
  const los = (a) => {
    const seed = h.seed(),
      l = [];
    a.plot = (i) => {
      while (l.length <= i) {
        const r = rng(seed, l.length, 87);
        l.push({ w: r.r(5, 7.2), d: r.r(8, 10.5), up: r.p([-1, 0, 0, 1, 1]), in: 0, it: { seed: r.i(1e6) } });
      }
      return l[i];
    };
  };
  const reihe = (a, p) => {
    const strecke = (l, k, own, flip) => {
      const i = R.nearest(l, a.p0),
        j = R.nearest(l, p),
        s = i <= j ? l.slice(i, j + 1) : l.slice(j, i + 1).reverse();
      return { line: s, k: (i <= j ? k : -k) * flip, own };
    };
    if (a.kai) {
      const { F, it } = a.kai,
        l = [];
      for (let s = 0.4; s < F.L - 0.3; s += 0.25) l.push(auf(F, s, kaiW(it) + 0.7));
      return strecke(l, -F.k, null, 1);
    }
    if (a.st) {
      const { q, k } = a.st;
      return strecke(R.beside(q.pts, q.w / 2 + R.STREET, k), -k, q.id, 1);
    }
    const l = R.curve([[a.p0.x, a.p0.z], [(a.p0.x + p.x) / 2, (a.p0.z + p.z) / 2], [p.x, p.z]]),
      v = c.view?.a || 0;
    if (l.length < 2) return { line: [], k: 1 };
    return { line: l, k: (-l[0].tz * Math.sin(v) + l[0].tx * Math.cos(v) >= 0 ? 1 : -1) * a.flip };
  };
  const stell = (e, a, p) => {
    const { line, k, own } = reihe(a, p),
      L = line.length > 13 ? R.lots(W, line, k, { plot: a.plot, o: a.t.o, h: a.h, mine: a.ids, own }) : [];
    L.forEach((n, i) => {
      if (a.my[i]) return Object.assign(a.my[i], n);
      const it = W.add(n);
      a.my.push(it);
      a.ids.add(it.id);
      W.draft.add(it.id);
    });
    for (const it of a.my.splice(L.length)) {
      W.del(it);
      W.draft.delete(it.id);
      a.ids.delete(it.id);
    }
    if (L.length) a.on = true;
    a.p = p;
    klack(a, L.length);
    W.sync(a.my.at(-1) || null, false);
    if (e) S.dim(L.length ? L.length + ' Speicher' : '', e);
  };
  const lager = {
    hover(p, t, ov) {
      const k = kaiAn(W, p.x, p.z);
      ov.ring(k || R.street(W, p) ? 'dock' : 'ghost', p.x, p.z, 3);
    },
    start(p, t) {
      const a = { it: null, on: false, p0: p, t, h: t.o.h, my: [], ids: new Set(), flip: 1, kai: kaiAn(W, p.x, p.z) };
      a.st = a.kai ? null : R.street(W, p);
      los(a);
      return a;
    },
    drag(e, p, a) {
      if (!a.on && hyp(p.x - a.p0.x, p.z - a.p0.z) < 3) return;
      stell(e, a, p);
    },
    wheel(d, a, e) {
      a.h = clamp(a.h + d, 1, 6);
      if (a.p) stell(e, a, a.p);
      else S.dim(a.h + ' Böden', e);
    },
    right(a, e) {
      los(a);
      if (a.p) stell(e, a, a.p);
    },
    end(a) {
      if (!a.my.length) {
        const v = c.view?.a || 0,
          q = a.plot(0),
          w = q.w / 2 + 0.3,
          d = [Math.cos(v) * w, -Math.sin(v) * w],
          z = a.kai ? auf(a.kai.F, a.kai.s + q.w + 0.6, 0) : a.st ? ((l) => l[Math.min(l.length - 1, R.nearest(l, a.p0) + 16)])(a.st.q.pts) : { x: a.p0.x + d[0], z: a.p0.z + d[1] };
        if (!a.kai && !a.st) a.p0 = { x: a.p0.x - d[0], z: a.p0.z - d[1] };
        stell(null, a, z);
      }
      if (!a.my.length) {
        c.revert();
        c.hint('Hier ist zu wenig Platz für einen Speicher. Versuch es ein Stück daneben.');
        return;
      }
      W.site(a.my.map((i) => i.id), clamp(6 / a.my.length, 0.3, 0.8));
      c.snd.clack(6);
      c.save();
      c.select(a.my.at(-1));
    },
  };
  return { fleet: stadt, lager };
}
const bildHaus = (o) => (ctx) => speicher({ t: 'speicher', x: 0, z: 0, w: 5.4, d: 7, h: 3, rot: 0.5, seed: 3077, gi: 'treppe', ...o }, { ...ctx, pic: true, h: () => 0, bs: [] });
// Werkzeugbild: zwei Speicher am Wasser, dazwischen eine Schute
const bildStadt = (ctx) => {
  const c = { ...ctx, pic: true, h: () => 0, bs: [] },
    g = speicher({ t: 'speicher', x: -2.6, z: 0, w: 5.2, d: 6, h: 3, rot: 0.35, seed: 3154, gi: 'treppe' }, c);
  return g.add(speicher({ t: 'speicher', x: 2.4, z: -1.8, w: 5.2, d: 6, h: 2, rot: 0.35, seed: 3231, gi: 'welle' }, c));
};
export const SPEICHER = {
  build: { speicher, fleet },
  names: { speicher: 'Speicher', fleet: 'Speicherstadt' },
  menu: {
    hafen: [
      { name: 'Speicherstadt', kind: 'fleet', demo: 'M-150 30C-80-20 40 40 150-10', o: { t: 'fleet', w: 7, h: 3 }, bild: bildStadt },
      { name: 'Speicher', kind: 'lager', demo: 'M-90 20L90-10', o: { t: 'speicher', h: 3, mat: 'ziegel' }, bild: bildHaus({}) },
    ],
  },
  kinds,
  panel: {
    speicher(it, { chips, sw }) {
      chips('mat', [['ziegel', 'Backstein'], ['fach', 'Fachwerk'], ['stein', 'Stein'], ['holz', 'Holz']], 'Wände');
      chips('h', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], 'Böden');
      chips('gi', [[null, 'Zufall'], ['treppe', 'Treppe'], ['welle', 'Geschweift'], ['spitz', 'Spitz'], ['fach', 'Fachwerk'], ['holz', 'Holz']], 'Giebel');
      if (it.mat !== 'stein' && it.mat !== 'holz') sw('wc', ZIEGEL, 'Ziegelfarbe');
      chips('kb', [[0, 'Keine'], [null, 'In Betrieb'], [2, 'Ruht']], 'Winde');
      chips('er', [[null, 'Zufall'], [0, 'Nein'], [1, 'Ja']], 'Erker');
      chips('tu', [[null, 'Zufall'], [0, 'Nein'], [1, 'Ja']], 'Türmchen');
      chips('wt', [[null, 'Zufall'], [0, 'Podest'], [1, 'Tor']], 'Am Wasser');
    },
    fleet(it, { chips }) {
      chips('h', [[2, 'Niedrig'], [3, 'Mittel'], [4, 'Hoch'], [5, 'Sehr hoch']], 'Speicher');
      if (!it.ufer) {
        chips('w', [[5.6, 'Schmal'], [7, 'Mittel'], [10, 'Breit']], 'Fleet');
        chips('hs', [[0, 'Keine'], [null, 'Einige'], [2, 'Viele']], 'Hohe Stege');
      }
      chips('mat', [[null, 'Gemischt'], ['ziegel', 'Backstein'], ['fach', 'Fachwerk'], ['stein', 'Stein']], 'Wände');
      chips('km', [[null, 'Zufall'], ['ziegel', 'Backstein'], ['stein', 'Stein'], ['holz', 'Holz']], 'Kaimauer');
    },
  },
  handles: {
    fleet(add, it) {
      add(
        '',
        'high',
        'Speicher höher oder niedriger',
        () => {
          const F = lauf(it),
            p = auf(F, F.L / 2, vorn(it) + 2);
          return [p.x, hoeheY(it) + 3 + (it.h || 3) * 2.3, p.z];
        },
        (e, { s, dy }) => {
          it.h = clamp(Math.round((s.h || 3) + dy / 45), 2, 6);
        },
        { what: 'h', tip: 'Alle Speicher höher oder niedriger' },
      );
    },
  },
  measure: {
    fleet: (it) => Math.round(lauf(it).L) + ' m lang, ' + (it.ufer ? 'am Ufer' : String(Math.round(breit(it))) + ' m breit'),
    speicher: (it) => zahl(it.h, 'Boden', 'Böden'),
  },
};
