// Hafen: Kai, Anleger, Mole, Leuchtturm, Kran, Bootswerft. Dieser Teil kennt Werkzeuge, Auswahl und Griffe.
// harbor-ground.js formt das Ufer, harbor-build.js und harbor-haus.js bauen, harbor-plan.js stellt auf, harbor-life.js belebt
import { WL } from './shade.js';
import { FOOT, hyp, clamp, sample } from './util.js';
import { MEHR } from './mass.js';
import { natur, kante, auf, lot, kaiY } from './harbor-ground.js';
import { kai, anleger, mole, kaiW } from './harbor-build.js';
import { leuchtturm, speicher, hafenkran, werft } from './harbor-haus.js';
import { leben } from './harbor-life.js';
import { waren } from './harbor-waren.js';
export { berths, sperre } from './harbor-plan.js';
export { linieVon, stueck, kaiAn };
export { kaimauer, linie, farbe } from './harbor-build.js'; // für Kanäle und andere Ufermauern
Object.assign(FOOT, { speicher: 1, leuchtturm: 1, werft: 1 });
const RAND = 58 + MEHR; // weiter draußen wird nicht gebaut
const m1 = (v) => (Math.round(v * 10) / 10).toLocaleString('de-DE');
// ---------- Ufer finden und verfolgen ----------
const grad = (x, z, e = 0.7) => [(natur(x + e, z) - natur(x - e, z)) / (2 * e), (natur(x, z + e) - natur(x, z - e)) / (2 * e)];
// Punkt auf die Wasserlinie rücken
function zurLinie(x, z) {
  for (let i = 0; i < 6; i++) {
    const v = natur(x, z) - WL,
      [a, b] = grad(x, z),
      g = a * a + b * b;
    if (Math.abs(v) < 0.01 || g < 1e-5) break;
    const k = v / g,
      l = hyp(a * k, b * k),
      s = Math.min(1, 0.6 / (l || 1));
    x -= a * k * s;
    z -= b * k * s;
  }
  return [x, z];
}
export function ufer(x, z, R = 24) {
  let b = null;
  for (let r = 0; r <= R && !b; r += 1) {
    const n = Math.max(1, Math.ceil(r * 5));
    let d0 = 1e9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832,
        X = x + Math.cos(a) * r,
        Z = z + Math.sin(a) * r,
        u = natur(X, Z) > WL;
      if (hyp(X, Z) > RAND + 3) continue;
      if (u !== natur(X + 0.6, Z) > WL || u !== natur(X, Z + 0.6) > WL) {
        const q = zurLinie(X, Z),
          d = hyp(q[0] - x, q[1] - z);
        if (Math.abs(natur(...q) - WL) < 0.1 && d < d0) {
          d0 = d;
          b = { x: q[0], z: q[1], d };
        }
      }
    }
  }
  return b;
}
// Die Wasserlinie von einem Punkt aus in beide Richtungen, s < 0 in die eine, s > 0 in die andere
function linieVon(p, max = 72) {
  const l = [{ x: p.x, z: p.z, s: 0 }];
  for (const e of [1, -1]) {
    let { x, z } = p,
      t = null;
    for (let s = 0.7; s <= max; s += 0.7) {
      const [a, b] = grad(x, z),
        g = hyp(a, b);
      if (g < 1e-3) break;
      let d = [(-b / g) * e, (a / g) * e];
      if (t && d[0] * t[0] + d[1] * t[1] < 0) d = t;
      t = d;
      const q = zurLinie(x + d[0] * 0.7, z + d[1] * 0.7);
      if (hyp(q[0], q[1]) > RAND || Math.abs(natur(...q) - WL) > 0.15 || hyp(q[0] - x, q[1] - z) < 0.1) break;
      if (s > 9 && hyp(q[0] - p.x, q[1] - p.z) < 1.5) break; // einmal um den See
      [x, z] = q;
      const o = { x, z, s: s * e };
      if (e > 0) l.push(o);
      else l.unshift(o);
    }
  }
  return l;
}
// Punkte vom Anfang bis s, in festem Abstand, damit beim Ziehen nichts wandert
function stueck(l, s) {
  const e = Math.sign(s) || 1,
    at = (v) => {
      const i = l.findIndex((p) => p.s >= v),
        b = l[i < 0 ? l.length - 1 : i],
        a = l[Math.max(0, (i < 0 ? l.length : i) - 1)],
        t = clamp((v - a.s) / (b.s - a.s || 1));
      return [a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t].map((c) => Math.round(c * 100) / 100);
    },
    p = [at(0)];
  for (let v = 5; v < Math.abs(s) - 2; v += 5) p.push(at(v * e));
  p.push(at(s));
  return p;
}
// Richtung vom Land zum Wasser an einer Stelle
const hinaus = (x, z) => {
  const [a, b] = grad(x, z, 2.2);
  return Math.atan2(-a, -b);
};
const KEIN = 'Hier ist kein Wasser in der Nähe. Zieh zuerst unter Land ein Meer, einen Fluss oder einen See.';
// Kai unter einem Punkt
const kaiAn = (W, x, z, m = 1.5) => {
  for (const it of W.items) {
    if (it.t !== 'kai' || it.pts.length < 2) continue;
    const F = kante(it),
      q = lot(F, x, z);
    if (q.s > -m && q.s < F.L + m && q.o > -2.5 && q.o < kaiW(it) + m) return { it, F, s: clamp(q.s, 1.2, F.L - 1.2) };
  }
  return null;
};
// ---------- Werkzeuge ----------
function kinds(S, c, h) {
  const { W } = c,
    kids = (id) => W.items.filter((i) => i.an?.id === id),
    klack = (a, n, p) => {
      if (a.n !== n) {
        if (a.n !== undefined) c.snd.clack(2, p ?? 0.9 + (n % 9) * 0.05);
        a.n = n;
      }
    },
    wer = (a, e) => {
      a.v = ((a.v || 0) + 1) % 3;
      a.it.seed = h.seed();
      if (e) return true;
    },
    ring = (p, ov, r = 1.4) => {
      const u = ufer(p.x, p.z, 12);
      ov.ring(u ? 'dock' : 'ghost', (u || p).x, (u || p).z, r);
    },
    fertig = (a, hint) => {
      if (!a.on) {
        c.revert();
        c.hint(a.leer ? KEIN : hint);
        return;
      }
      W.site([a.it.id, ...kids(a.it.id).map((i) => i.id)], 0.6);
      c.snd.clack(5);
      c.save();
      c.select(a.it);
    },
    neu = (a) => {
      if (a.on) return;
      a.on = true;
      W.add(a.it);
    };
  // ---- Hafen und Kai: am Ufer entlang ----
  const kaiShow = (e, a, voll) => {
    const it = a.it;
    neu(a);
    W.zieht = it;
    W.sync(it, !!voll);
    W.zieht = null;
    const n = kids(it.id),
      L = kante(it).L,
      sp = n.filter((k) => k.t === 'speicher').length,
      an = n.length - sp;
    klack(a, (L / 3.2) | 0);
    if (e) S.dim(m1(L) + ' m' + (sp ? ', ' + sp + (sp > 1 ? ' Speicher' : ' Speicher') : '') + (an ? ', ' + an + ' Anleger' : ''), e);
  };
  const kaiSet = (a, s) => {
    a.s = s;
    a.it.pts = stueck(a.l, s);
  };
  const kaiK = {
    hover: (p, t, ov) => ring(p, ov),
    start(p, t) {
      const u = ufer(p.x, p.z);
      return { it: { ...t.o, seed: h.seed(), pts: [] }, on: false, leer: !u, l: u && linieVon(u), s: 0, z: 0 };
    },
    drag(e, p, a) {
      if (a.leer) return;
      // nächste Stelle der Uferlinie zur Maus, ohne Sprünge ans andere Ufer
      let b = null;
      for (const q of a.l) {
        const d = hyp(q.x - p.x, q.z - p.z) + 0.12 * Math.abs(q.s - a.s);
        if (!b || d < b.d) b = { d, s: q.s };
      }
      if (Math.abs(b.s) < 4 && !a.on) return;
      const s = (Math.sign(b.s) || Math.sign(a.s) || 1) * Math.max(4, Math.abs(b.s)),
        now = performance.now();
      if (Math.abs(s - a.s) < 0.3 || now - a.z < 34) return;
      kaiSet(a, s);
      kaiShow(e, a);
      a.z = performance.now();
    },
    wheel(d, a, e) {
      a.it.w = clamp(Math.round((kaiW(a.it) + d * 0.6) * 10) / 10, 2.6, 9);
      if (a.on) kaiShow(e, a);
    },
    right(a, e) {
      wer(a);
      a.it.mat = ['stein', 'holz', 'ziegel'][a.v];
      if (a.on) kaiShow(e, a);
    },
    end(a) {
      if (!a.on && !a.leer) {
        // nur geklickt: ein kleiner Kai um die Stelle herum
        const [lo, hi] = [a.l[0].s, a.l.at(-1).s],
          s = clamp(-9, lo, 0);
        a.l = a.l.map((q) => ({ ...q, s: q.s - s }));
        kaiSet(a, Math.min(18, hi - s));
        if (kante({ ...a.it, id: -1 }).L > 3.5) kaiShow(null, a, true);
      }
      fertig(a, 'Drück am Ufer und zieh die Maus am Wasser entlang.');
    },
  };
  // ---- Anleger: vom Ufer hinaus ----
  const wurzel = (p) => {
    const k = kaiAn(W, p.x, p.z);
    if (k) {
      const q = auf(k.F, k.s, 1.2);
      return { x: q.x, z: q.z, y: Math.round((kaiY(k.it) + 0.05) * 100) / 100, r: Math.atan2(-q.nx, -q.nz) };
    }
    const u = ufer(p.x, p.z);
    if (!u) return null;
    const r = hinaus(u.x, u.z);
    return { x: u.x - Math.sin(r) * 1.6, z: u.z - Math.cos(r) * 1.6, r };
  };
  const stegSet = (a, x, z) => {
    const o = a.u,
      L = hyp(x - o.x, z - o.z) || 1,
      dx = (x - o.x) / L,
      dz = (z - o.z) / L;
    let l = 0; // so weit, bis drüben wieder Land kommt
    for (let s = 1.5, nass = false; s <= Math.min(L, 40); s += 0.5) {
      const w = natur(o.x + dx * s, o.z + dz * s) < WL - 0.05;
      nass ||= w;
      if (nass && !w) break;
      l = nass ? s : 0;
    }
    if (l < 3) return false;
    if (L <= 40 && l > L - 0.6) l = L;
    a.it.pts = [[o.x, o.z], [o.x + dx * l, o.z + dz * l]].map((q) => q.map((v) => Math.round(v * 100) / 100));
    a.len = l;
    return true;
  };
  const stegK = {
    hover(p, t, ov) {
      const u = wurzel(p);
      ov.ring(u ? 'dock' : 'ghost', (u || p).x, (u || p).z, (t.o.w || 2.2) / 2);
    },
    start(p, t) {
      const u = wurzel(p),
        it = { ...t.o, seed: h.seed(), pts: [] };
      if (u?.y) it.y = u.y;
      return { it, on: false, leer: !u, u };
    },
    show(e, a) {
      neu(a);
      W.sync(a.it, false);
      klack(a, a.len | 0);
      if (e) S.dim(m1(a.len) + ' m lang', e);
    },
    drag(e, p, a) {
      if (a.leer || (!a.on && hyp(p.x - a.u.x, p.z - a.u.z) < 3)) return;
      if (stegSet(a, p.x, p.z)) stegK.show(e, a);
    },
    wheel(d, a, e) {
      a.it.w = clamp(Math.round((a.it.w + d * 0.4) * 10) / 10, 1.4, 5);
      if (a.on) stegK.show(e, a);
    },
    right(a, e) {
      wer(a);
      const K = [['T', 0], ['L', 0], ['L', 1], ['ohne', 0]];
      a.k = ((a.k || 0) + 1) % 4;
      [a.it.kopf, a.it.dreh] = K[a.k];
      if (a.on) stegK.show(e, a);
    },
    end(a) {
      if (!a.on && !a.leer) for (const l of [11, 8, 5]) if (stegSet(a, a.u.x + Math.sin(a.u.r) * l, a.u.z + Math.cos(a.u.r) * l)) {
        stegK.show(null, a);
        break;
      }
      fertig(a, 'Zieh den Anleger vom Ufer aufs Wasser hinaus.');
    },
  };
  // ---- Mole: frei hinaus ----
  const moleK = {
    hover: (p, t, ov) => ring(p, ov, 1.7),
    start(p, t) {
      const u = ufer(p.x, p.z, 14),
        w = u || natur(p.x, p.z) < WL;
      let q = [p.x, p.z];
      if (u && (u.d < 7 || natur(p.x, p.z) > WL)) {
        const r = hinaus(u.x, u.z);
        q = [u.x - Math.sin(r) * 1.5, u.z - Math.cos(r) * 1.5];
      }
      return { it: { ...t.o, seed: h.seed(), pts: [q] }, raw: [q], on: false, leer: !w, z: 0 };
    },
    drag(e, p, a) {
      if (a.leer) return;
      const n = a.raw.length;
      for (let i = 0; i < n - 3; i++)
        if (hyp(p.x - a.raw[i][0], p.z - a.raw[i][1]) < 2) {
          a.raw.length = i + 1;
          break;
        }
      const b = a.raw.at(-1);
      if (hyp(p.x - b[0], p.z - b[1]) > 1.6 && hyp(p.x, p.z) < RAND + 4) a.raw.push([p.x, p.z]);
      else if (a.raw.length === n) return;
      if (a.raw.length < 3) return;
      a.it.pts = h.smoothLine(a.raw);
      moleK.show(e, a);
    },
    show(e, a) {
      neu(a);
      W.sync(a.it, false);
      const L = sample(a.it.pts, 1).at(-1).s;
      klack(a, (L / 2) | 0, 0.7);
      if (e) S.dim(m1(L) + ' m lang', e);
    },
    wheel(d, a, e) {
      a.it.w = clamp(Math.round((a.it.w + d * 0.4) * 10) / 10, 2.4, 6);
      if (a.on) moleK.show(e, a);
    },
    right(a, e) {
      wer(a);
      a.it.bake = ['feuer', 'laterne', 'ohne'][a.v];
      if (a.on) moleK.show(e, a);
    },
    end(a) {
      if (a.on) a.it.pts = h.smoothLine(a.raw);
      fertig(a, 'Zieh die Mole vom Ufer aufs Wasser hinaus. Am Ende entsteht ein Leuchtfeuer.');
    },
  };
  // ---- Leuchtturm: drücken und größer ziehen ----
  const turmK = {
    hover: (p, t, ov) => ov.ring('ghost', p.x, p.z, t.o.r),
    start(p, t) {
      const r = hinaus(p.x, p.z);
      return { it: { ...t.o, x: p.x, z: p.z, rot: r, seed: h.seed() }, on: false, p0: p, h0: t.o.h };
    },
    show(e, a) {
      neu(a);
      W.draft.add(a.it.id);
      W.sync(a.it, false);
      klack(a, a.it.h, 0.8 + a.it.h * 0.08);
      if (e) S.dim(m1(Math.max(2, a.it.h) * 2.15 + 4) + ' m hoch', e);
    },
    drag(e, p, a) {
      const d = hyp(p.x - a.p0.x, p.z - a.p0.z);
      if (!a.on && d < 0.8) return;
      a.it.r = Math.round(clamp(1.3 + d * 0.16, 1.3, 2.8) * 20) / 20;
      a.it.h = Math.round(clamp(2 + d * 0.42, 2, 6));
      turmK.show(e, a);
    },
    wheel(d, a, e) {
      a.it.h = clamp(a.it.h + d, 2, 6);
      turmK.show(e, a);
    },
    right(a, e) {
      wer(a);
      a.it.mat = ['rot', 'weiss', 'stein', 'ziegel'][(['rot', 'weiss', 'stein', 'ziegel'].indexOf(a.it.mat || 'rot') + 1) % 4];
      if (a.on) turmK.show(e, a);
    },
    end(a) {
      if (!a.on) turmK.show(null, a);
      fertig(a, '');
    },
  };
  // ---- Kran und Werft: aufs Ufer setzen ----
  const kranPlatz = (p, it) => {
    const k = kaiAn(W, p.x, p.z);
    if (k) {
      const q = auf(k.F, k.s, 1.35 * (it.gr || 1));
      return { x: q.x, z: q.z, rot: Math.atan2(-q.nx, -q.nz) };
    }
    const u = ufer(p.x, p.z, 9);
    if (!u) return natur(p.x, p.z) > WL + 0.2 ? { x: p.x, z: p.z, rot: 0 } : null;
    const r = hinaus(u.x, u.z);
    return { x: u.x - Math.sin(r) * 1.7, z: u.z - Math.cos(r) * 1.7, rot: r };
  };
  const werftPlatz = (p, it) => {
    const u = ufer(p.x, p.z);
    if (!u) return null;
    const r = hinaus(u.x, u.z);
    // die Wasserlinie liegt auf der Rampe bei gut der Hälfte
    return { x: u.x - Math.sin(r) * it.d * 0.06, z: u.z - Math.cos(r) * it.d * 0.06, rot: r };
  };
  const setzen = (platz, rad, tun) => {
    const k = {
      hover(p, t, ov) {
        const q = platz(p, t.o);
        ov.ring(q ? 'dock' : 'ghost', (q || p).x, (q || p).z, rad);
      },
      start(p, t) {
        const it = { ...t.o, seed: h.seed() },
          q = platz(p, it);
        return { it: Object.assign(it, q), on: false, leer: !q, p0: p };
      },
      show(e, a) {
        neu(a);
        if (FOOT[a.it.t]) W.draft.add(a.it.id);
        W.sync(a.it, false);
      },
      // ziehen schiebt das Stück am Ufer entlang
      drag(e, p, a) {
        if (!a.on && hyp(p.x - a.p0.x, p.z - a.p0.z) < 0.6) return;
        const q = platz(p, a.it);
        if (!q) return;
        a.leer = false;
        Object.assign(a.it, q);
        k.show(e, a);
      },
      wheel(d, a, e) {
        tun(d, a.it, a);
        if (!a.leer) k.show(e, a);
      },
      right(a, e) {
        wer(a);
        if (a.on) k.show(e, a);
      },
      end(a) {
        if (!a.on && !a.leer) k.show(null, a);
        fertig(a, KEIN);
      },
    };
    return k;
  };
  return {
    kai: kaiK,
    anleger: stegK,
    mole: moleK,
    leuchtturm: turmK,
    hafenkran: setzen(kranPlatz, 1.1, (d, it) => (it.gr = Math.round(clamp((it.gr || 1) + d * 0.1, 0.6, 1.5) * 10) / 10)),
    werft: setzen(werftPlatz, 4, (d, it, a) => {
      it.w = clamp(it.w + d * 0.6, 6.5, 12);
      it.d = clamp(it.d + d * 0.9, 9, 17);
      Object.assign(it, werftPlatz(it, it));
      void a;
    }),
  };
}
// ---------- Werkzeugbilder ----------
const pic = (f, o) => (ctx) => f({ seed: 7, ...o }, { ...ctx, pic: true, h: () => -1 });
const UFER = 'M-150 20C-90-10-40 34 20 6S110-14 150 14';
const HARBOR = {
  build: { kai, anleger, mole, speicher, leuchtturm, hafenkran, werft },
  names: { kai: 'Hafen', anleger: 'Anleger', mole: 'Mole', speicher: 'Speicher', leuchtturm: 'Leuchtturm', hafenkran: 'Hafenkran', werft: 'Bootswerft' },
  menu: {
    hafen: [
      { name: 'Hafen', kind: 'kai', demo: UFER, o: { t: 'kai', w: 4.6, mat: 'stein', leb: 2, kran: 1, lat: 1, sp: 1, an: 1 }, bild: pic(kai, { t: 'kai', w: 4.6, leb: 3, pts: [[-5, 0], [5.6, 0]], seed: 12 }) },
      { name: 'Kai', kind: 'kai', demo: UFER, o: { t: 'kai', w: 3, mat: 'stein', leb: 1, kran: 0, lat: 1, sp: 0, an: 0 }, bild: pic(kai, { t: 'kai', w: 2.8, leb: 1, kran: 0, pts: [[-3.3, 0], [3.3, 0]], seed: 5 }) },
      { name: 'Anleger', kind: 'anleger', demo: 'M-20 60L30-60', o: { t: 'anleger', w: 2.2, kopf: 'T', mat: 'holz', leb: 2, lat: 1 }, bild: pic(anleger, { t: 'anleger', w: 2.2, kopf: 'T', pts: [[0, -4], [0, 3]], seed: 3 }) },
      { name: 'Mole', kind: 'mole', demo: 'M-120 50C-60 0 10-40 110-30', o: { t: 'mole', w: 3.4, bake: 'feuer' }, bild: pic(mole, { t: 'mole', w: 3.4, pts: [[-4, -1.5], [0, 0], [3.4, 0.4]], seed: 2 }) },
      { name: 'Leuchtturm', kind: 'leuchtturm', demo: 'M0 0L74 30', o: { t: 'leuchtturm', r: 1.8, h: 4, mat: 'rot' }, bild: pic(leuchtturm, { t: 'leuchtturm', x: 0, z: 0, r: 1.8, h: 4, mat: 'rot', rot: 2.6 }) },
      { name: 'Hafenkran', kind: 'hafenkran', o: { t: 'hafenkran', gr: 1 }, bild: pic(hafenkran, { t: 'hafenkran', x: 0, z: 0, rot: 0.9 }) },
      { name: 'Bootswerft', kind: 'werft', o: { t: 'werft', w: 8, d: 11.5, h: 1, bau: 0.55 }, bild: pic(werft, { t: 'werft', x: 0, z: 0, rot: 0.4, w: 8, d: 11.5, h: 1 }) },
    ],
  },
  kinds,
  panel: {
    kai(it, { chips }) {
      chips('mat', [['stein', 'Stein'], ['holz', 'Holz'], ['ziegel', 'Backstein']], 'Kaimauer');
      chips('w', [[3, 'Schmal'], [4.6, 'Mittel'], [7, 'Breit']], 'Breite');
      chips('leb', [[0, 'Leer'], [1, 'Ruhig'], [2, 'Rege'], [3, 'Voll']], 'Betrieb');
      chips('sp', [[0, 'Keine'], [1, 'Einige'], [2, 'Viele']], 'Speicher');
      chips('an', [[0, 'Keine'], [1, 'Ja']], 'Anleger');
      chips('kran', [[0, 'Keine'], [1, 'Ja']], 'Kräne');
      chips('lat', [[0, 'Keine'], [1, 'Ja']], 'Laternen');
    },
    anleger(it, { chips }) {
      chips('mat', [['holz', 'Holz'], ['stein', 'Stein'], ['ziegel', 'Backstein']], 'Aus');
      chips('kopf', [['T', 'Quer'], ['L', 'Winkel'], ['ohne', 'Gerade']], 'Am Ende');
      if (it.kopf === 'L') chips('dreh', [[0, 'Rechts'], [1, 'Links']], 'Winkel');
      chips('w', [[1.6, 'Schmal'], [2.2, 'Mittel'], [3.4, 'Breit']], 'Breite');
      chips('leb', [[0, 'Leer'], [1, 'Ruhig'], [2, 'Rege'], [3, 'Voll']], 'Betrieb');
      if (it.kopf !== 'ohne') chips('kran', [[null, 'Nein'], [1, 'Ja']], 'Kran');
      chips('lat', [[0, 'Keine'], [1, 'Ja']], 'Laternen');
    },
    mole(it, { chips }) {
      chips('bake', [['feuer', 'Leuchtfeuer'], ['laterne', 'Laterne'], ['ohne', 'Nichts']], 'Am Ende');
      chips('w', [[2.6, 'Schmal'], [3.4, 'Mittel'], [5, 'Breit']], 'Breite');
    },
    speicher(it, { chips }) {
      chips('mat', [['ziegel', 'Backstein'], ['fach', 'Fachwerk'], ['stein', 'Stein'], ['holz', 'Holz']], 'Wände');
    },
    leuchtturm(it, { chips }) {
      chips('mat', [['rot', 'Gestreift'], ['weiss', 'Weiß'], ['stein', 'Stein'], ['ziegel', 'Backstein']], 'Turm');
    },
    hafenkran(it, { chips }) {
      chips('gr', [[0.7, 'Klein'], [1, 'Mittel'], [1.35, 'Groß']], 'Größe');
    },
    werft(it, { chips }) {
      chips('bau', [[0.2, 'Kiel gelegt'], [0.55, 'Halb fertig'], [1, 'Fast fertig']], 'Boot');
    },
  },
  handles: {
    kai(add, it) {
      add(
        '',
        'high',
        'Kai breiter oder höher',
        () => {
          const F = kante(it),
            p = auf(F, F.L / 2, kaiW(it));
          return [p.x, kaiY(it) + 1.6, p.z];
        },
        (e, { s, dx, dy }) => {
          it.w = Math.round(clamp((s.w || 4.4) + (dx || 0) / 45, 2.6, 9) * 10) / 10;
          it.hoch = Math.round(clamp((s.hoch ?? 1.15) + dy / 90, 0.7, 2.4) * 20) / 20;
        },
        { what: 'w', tip: 'Kai: seitlich breiter, nach oben höher' },
      );
    },
  },
  measure: {
    kai: (it) => m1(kante(it).L) + ' m lang, ' + m1(kaiW(it)) + ' m breit',
    anleger: (it) => m1(sample(it.pts, 1).at(-1).s) + ' m lang',
    mole: (it) => m1(sample(it.pts, 1).at(-1).s) + ' m lang',
    leuchtturm: (it) => m1(Math.max(2, it.h) * 2.15 + 4) + ' m hoch',
  },
  life(...a) {
    const m = leben(...a),
      w = waren(...a);
    return {
      waren: w,
      build() {
        m.build();
        w.build();
      },
      tick(...q) {
        m.tick(...q);
        w.tick(...q);
      },
    };
  },
};
export { HARBOR };
