// Was im Hafen wohin gehört: Speicher und Anleger, die ein Hafen von selbst aufstellt, Anlegeplätze für Schiffe,
// Wege auf den Stegen und die Farbe des Bodens. Rechnet nur, zeichnet nichts.
import { WL } from './shade.js';
import { rng, clamp, hyp, sample, inside, FOOT } from './util.js';
import { MEHR as WEITER } from './mass.js';
import { kante, auf, lot, kaiY, natur, boden, flach, moleW, moleY } from './harbor-ground.js';
import { teilung, kaiW, steg, kopf } from './harbor-build.js';
const TIEF = WL - 0.55; // so tief muss es sein, damit ein Schiff schwimmt
const rund = (v) => Math.round(v * 100) / 100;
// ---------- Kinder des Hafens ----------
// sp: 0 keine, 1 einige, 2 viele Speicher. an: 1 = Anleger. it.kids: was schon steht, it.weg: was nicht wiederkommen soll
const mass = ({ id, an, seed, ls, zu, ...o }) => JSON.stringify(o);
function wunsch(W, it, mine) {
  const F = kante(it),
    w = kaiW(it),
    y = kaiY(it),
    m = new Map();
  if (it.an)
    for (const z of teilung(it, F.L)) {
      if (!z.steg || z.s > F.L - 1.7) continue;
      const r = rng(it.seed, 70, z.i),
        a = auf(F, z.s, 1.2);
      // wie weit ist hier Wasser?
      let frei = 0;
      for (; frei < 26; frei += 0.5) {
        const p = auf(F, z.s, -frei - 1);
        if (natur(p.x, p.z) > WL - 0.15 && frei > 3) break;
      }
      const l = Math.min(r.r(7.5, 12.5), frei * 0.45);
      if (l < 5) continue;
      const b = auf(F, z.s, -l);
      m.set('a' + z.i, { t: 'anleger', pts: [[rund(a.x), rund(a.z)], [rund(b.x), rund(b.z)]], w: 2.2, kopf: r.p(['T', 'T', 'L', 'ohne']), dreh: r.i(2), y: rund(y + 0.05), mat: 'holz', leb: it.leb ?? 2, lat: it.lat ?? 1 });
    }
  if (it.sp)
    for (let i = 0, s = 4.2; s < F.L - 2.6; i++, s += 7.7) {
      const r = rng(it.seed, 71, i),
        k = 's' + i;
      if (it.sp === 1 && i % 2) continue;
      const b = rund(r.r(5.2, 6.5)),
        d = rund(r.r(7, 8.2)),
        p = auf(F, s, w + 0.7 + d / 2),
        rot = rund(Math.atan2(-p.nx, -p.nz)),
        o = { t: 'speicher', x: rund(p.x), z: rund(p.z), rot, w: b, d, h: r.p([2, 2, 3, 3, 4]), mat: it.spm || r.p(it.mat === 'ziegel' ? ['ziegel', 'ziegel', 'fach'] : ['ziegel', 'fach', 'stein', 'fach']) };
      if (!mine.has(k) && !platz(W, it, o)) continue;
      m.set(k, o);
    }
  return m;
}
const ecken = (o, m = 0) => {
  const c = Math.cos(o.rot),
    s = Math.sin(o.rot);
  return [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [i * (o.w / 2 + m), j * (o.d / 2 + m)])).map(([u, v]) => [o.x + u * c + v * s, o.z - u * s + v * c]);
};
// Ist hinter dem Kai Platz? Nichts Fremdes im Weg, trocken, nicht am Hang
function platz(W, it, o) {
  const E = ecken(o, 0.4);
  let a = 99,
    b = -99;
  for (const [x, z] of E) {
    const h = natur(x, z);
    a = Math.min(a, h);
    b = Math.max(b, h);
    if (W.pathNear(x, z, 0.1)) return false;
  }
  if (a < WL + 0.05 || b > kaiY(it) + 5.5) return false;
  const R = hyp(o.w, o.d) / 2;
  for (const q of W.items) {
    if (q.an?.id === it.id || q.x === undefined || !(FOOT[q.t] || q.t === 'field')) continue;
    if (hyp(q.x - o.x, q.z - o.z) > R + (q.r || hyp(q.w, q.d) / 2) + 1) continue;
    if (E.some(([x, z]) => inside(q, x, z, 0.3)) || (q.w && ecken(q).some(([x, z]) => inside(o, x, z, 0.3))) || inside(o, q.x, q.z)) return false;
  }
  return true;
}
let nr = '';
export function tend(W) {
  const alle = new Map();
  for (const o of W.items) if (o.an?.me !== undefined && o.an.me !== o.id) delete o.an; // Kopie: steht für sich
  for (const o of W.items) if (o.an?.id !== undefined) (alle.get(o.an.id) ?? alle.set(o.an.id, []).get(o.an.id)).push(o);
  for (const it of W.items.filter((i) => i.t === 'kai' && i.pts?.length > 1)) {
    if (!W.still && it.ich !== undefined && it.ich !== it.id) it.kids = []; // kopierter Kai stellt sein eigenes auf
    if (!W.still) it.ich = it.id;
    const da = new Map();
    for (const o of alle.get(it.id) || []) {
      // von Hand geändert: gehört nun dem Spieler
      if (mass(o) !== o.an.q) {
        (it.weg ??= []).push(o.an.i);
        delete o.an;
      } else da.set(o.an.i, o);
    }
    alle.delete(it.id);
    if (W.still) continue;
    if (!it.sp && !it.an && !da.size) continue;
    for (const k of it.kids || []) if (!da.has(k) && !it.weg?.includes(k)) (it.weg ??= []).push(k);
    const will = wunsch(W, it, da);
    for (const [k, o] of will) {
      if (it.weg?.includes(k)) {
        will.delete(k);
        continue;
      }
      const q = mass(o),
        alt = da.get(k);
      if (!alt) {
        const n = W.add({ ...o, seed: rng(it.seed, 72, k.charCodeAt(0), +k.slice(1)).i(1e6), an: { id: it.id, i: k, q } });
        n.an.me = n.id;
      } else if (alt.an.q !== q) {
        for (const a in alt) if (!['id', 'seed', 'an', 'ls', 'zu'].includes(a) && !(a in o)) delete alt[a];
        Object.assign(alt, o);
        alt.an.q = q;
      }
    }
    for (const [k, o] of da) if (!will.has(k)) W.del(o);
    it.kids = [...will.keys()];
    // beim Ziehen gleich als Gerippe zeigen
    if (W.zieht === it) for (const o of W.items) if (o.an?.id === it.id) W.draft.add(o.id);
  }
  // Der Kai ist weg: seine Stege auch, die Speicher bleiben stehen
  for (const l of alle.values()) for (const o of l) o.t === 'anleger' ? W.del(o) : delete o.an;
  // Wege über das Wasser für die Leute
  const s = W.items.filter((i) => (i.t === 'anleger' || i.t === 'mole') && i.pts.length > 1),
    k = JSON.stringify(s) + (W.T.yv || 0);
  if (k !== nr || !W.stege) {
    nr = k;
    W.stege = s.flatMap((i) => {
      if (i.t === 'mole') {
        const p = sample(i.pts, 0.5);
        for (const a of p) a.y = Math.max(moleY + 0.02, boden(a.x, a.z));
        p.br = [[0, p.length - 1]];
        return [{ w: moleW(i) - 1, pts: p }];
      }
      const p = steg(i),
        e = p.at(-1),
        h = kopf(i, e.s),
        l = [{ w: i.w || 2.2, pts: p }];
      p.br = [[0, p.length - 1]];
      if (h) {
        const q = sample([h.a, h.b].map((u) => [e.x + e.tz * u + (e.tx * h.d) / 2, e.z - e.tx * u + (e.tz * h.d) / 2]), 0.5);
        for (const a of q) a.y = e.y;
        q.br = [[0, q.length - 1]];
        l.push({ w: h.d, pts: q });
      }
      return l;
    });
  }
  DECK = W.items.filter((i) => i.t === 'kai' && i.pts?.length > 1);
  WERK = W.items.filter((i) => i.t === 'mole' || i.t === 'werft');
}
// Bäume und Gras weichen Kai und Werft
let DECK = [],
  WERK = [];
export const NASS = { liege: [], sperre: [] }; // Liegeplätze und Hindernisse anderer Bereiche: (W, l) => void
export const MEHR = []; // weitere Flächen anderer Bereiche: (x, z) => belegt?
export const deckt = (x, z) =>
  MEHR.some((f) => f(x, z)) ||
  DECK.some((it) => {
    const F = kante(it),
      q = lot(F, x, z);
    return q.d < flach(it) + 1 && q.s > -0.8 && q.s < F.L + 0.8 && q.o > -1 && q.o < kaiW(it) + 0.7;
  }) || WERK.some((it) => (it.pts ? it.pts.some((p) => hyp(p[0] - x, p[1] - z) < 3.5) : inside(it, x, z, 0.8)));
// ---------- Bodenfarbe ----------
export const HAFEN = {
  kai(it, { line, c1, c2 }) {
    if (it.pts.length < 2) return;
    const F = kante(it),
      bahn = (w) => {
        const p = [];
        for (let s = 0.4; s < F.L; s += 0.8) p.push(auf(F, Math.min(s, F.L - 0.4), w / 2 + 0.5));
        return p;
      },
      w = kaiW(it) + 0.3,
      p = bahn(w);
    if (p.length < 2) return;
    line(c1, p, w + 0.6, 'rgb(70,0,0)');
    line(c1, p, w - 0.2, 'rgb(150,0,0)');
    line(c2, p, w + 0.8, 'rgb(255,0,0)');
    // mit Speichern ist der ganze Platz dahinter gepflastert
    if (it.kids?.some((k) => k[0] === 's')) {
      const b = flach(it) - 0.6;
      for (let o = w + 1; o < b; o += 1.4) {
        const q = [];
        for (let s = 1.5 + (o - w) * 0.25; s < F.L - 1 - (o - w) * 0.25; s += 0.8) q.push(auf(F, s, o + 0.5));
        if (q.length < 2) continue;
        line(c1, q, 2.9, 'rgb(85,0,0)');
        line(c2, q, 2.8, 'rgb(255,0,0)');
      }
    }
  },
  mole(it, { line, c1 }) {
    if (it.pts.length > 1) line(c1, sample(it.pts, 1), (it.w || 3.4) + 4, 'rgb(0,150,0)');
  },
  anleger() {},
};
// ---------- Anlegeplätze ----------
// Wo ein Schiff längsseits liegen kann. Jeder Platz ist {x, z, rot, len, id, side, y}:
//   x, z   Punkt auf der Kante von Kai oder Steg, Mitte des Platzes. Dort liegt die Bordwand an
//   rot    Richtung des Bugs, wie rot überall im Spiel: Bug = (sin rot, cos rot)
//   len    längstes Schiff, das hier passt
//   side   +1: der Kai liegt auf der +x-Seite des Schiffs, also bei (cos rot, -sin rot). -1: auf der anderen
//   y      Höhe des Belags
// Schiffsmitte = Kante - side * (halbe Breite + 0.3) * (cos rot, -sin rot)
export function berths(W) {
  const l = [],
    nass = (x, z) => hyp(x, z) < 70 + WEITER && boden(x, z) < TIEF;
  for (const it of W.items) {
    if (it.pts?.length < 2) continue;
    if (it.t === 'kai') {
      const F = kante(it),
        zu = [];
      for (const z of teilung(it, F.L)) if (z.tritt) zu.push([z.s - 2.6, z.s + 2.6]);
      for (const o of W.items)
        if ((o.t === 'anleger' || o.t === 'jetty') && o.pts?.length > 1)
          for (const p of sample(o.pts, 1)) {
            const q = lot(F, p.x, p.z);
            if (q.o < 0.5 && q.o > -4 && q.s > 0 && q.s < F.L) zu.push([q.s - (o.w || 2.2) / 2 - 1, q.s + (o.w || 2.2) / 2 + 1]);
          }
      // freie Stücke sammeln, Wasser vor der Kante prüfen
      let a = null;
      const n = Math.floor((F.L - 0.6) / 0.5),
        frei = (s) => !zu.some((q) => s > q[0] && s < q[1]) && [1, 2.2, 3.4].every((o) => ((p) => nass(p.x, p.z))(auf(F, s, -o)));
      let k = 0;
      for (let i = 0; i <= n + 1; i++) {
        const s = 0.6 + i * 0.5,
          ok = i <= n && frei(s);
        if (ok && a === null) a = s;
        if (!ok && a !== null) {
          const L = s - 0.5 - a;
          if (L >= 4) {
            const m = Math.max(1, Math.round(L / 13));
            for (let j = 0; j < m; j++) {
              const c = a + ((j + 0.5) * L) / m;
              let len = L / m - (m > 1 ? 1 : 0.2);
              const p = auf(F, c);
              // in Bögen nur kürzere Schiffe
              for (; len > 4; len -= 1) if ([-1, 1].every((e) => ((q) => Math.abs((q.x - p.x) * p.nx + (q.z - p.z) * p.nz) < 0.5)(auf(F, clamp(c + (e * len) / 2, 0, F.L))))) break;
              if (len >= 3.8) l.push({ x: p.x, z: p.z, rot: Math.atan2(p.tx, p.tz), len: rund(len), id: it.id + ':q' + k++, side: -F.k, y: kaiY(it) });
            }
          }
          a = null;
        }
      }
    } else if (it.t === 'anleger' || it.t === 'jetty') {
      const P = steg(it),
        e = P.at(-1),
        L = e.s,
        W2 = (it.w || 2) / 2,
        h = it.t === 'anleger' ? kopf(it, L) : null,
        amKai = it.an || it.y !== undefined ? 5 : 0.5,
        rot = Math.atan2(e.tx, e.tz),
        seite = (u, v) => [e.x + e.tz * u + e.tx * v, e.z - e.tx * u + e.tz * v]; // u quer (+x), v hinaus
      if (h) {
        // außen am Kopf liegen die größten Schiffe, der Bug zeigt nach +x
        const [x, z] = seite((h.a + h.b) / 2, h.d + 0.05),
          len = h.b - h.a + 3;
        if ([-1, 0, 1].every((i) => [1.2, 3].every((o) => nass(...seite((h.a + h.b) / 2 + (i * len) / 2, h.d + o))))) l.push({ x, z, rot: rot + Math.PI / 2, len: rund(len), id: it.id + ':k', side: 1, y: e.y });
      }
      for (const u of [1, -1]) {
        // längs am Steg, von der ersten tiefen Stelle bis zum Ende
        let v0 = null;
        for (let v = -L + amKai; v < -3; v += 0.5) {
          if ([1, 2.6].every((o) => nass(...seite(u * (W2 + o), v)))) v0 ??= v;
          else v0 = null;
        }
        if (v0 === null) continue;
        const len = -0.3 - v0;
        if (len < 3.8) continue;
        const [x, z] = seite(u * (W2 + 0.1), (v0 - 0.3) / 2);
        l.push({ x, z, rot, len: rund(len), id: it.id + ':' + (u > 0 ? 'r' : 'l'), side: -u, y: e.y });
      }
    }
  }
  for (const f of NASS.liege) f(W, l);
  return l;
}
// Was im Wasser steht und Schiffen im Weg ist: Kreise {x, z, r}. Stege, Molen, Slipanlagen, Wassertreppen, Leuchttürme
export function sperre(W) {
  const l = [],
    add = (x, z, r) => l.push({ x: rund(x), z: rund(z), r: rund(r) });
  for (const it of W.items) {
    if (it.pts && it.pts.length < 2) continue;
    if (it.t === 'anleger') {
      const P = steg(it),
        e = P.at(-1),
        r = (it.w || 2.2) / 2,
        h = kopf(it, e.s);
      for (let i = 0; i < P.length; i += 2) add(P[i].x, P[i].z, r);
      if (h) for (let n = Math.ceil((h.b - h.a) / 1.2), i = 0; i <= n; i++) {
        const u = clamp(h.a + (i / n) * (h.b - h.a), h.a + h.d / 2, h.b - h.d / 2);
        add(e.x + e.tz * u + (e.tx * h.d) / 2, e.z - e.tx * u + (e.tz * h.d) / 2, h.d / 2);
      }
    } else if (it.t === 'mole') for (const p of sample(it.pts, 1.5)) add(p.x, p.z, moleW(it) / 2 + 1.8);
    else if (it.t === 'leuchtturm') add(it.x, it.z, it.r + 1.2);
    else if (it.t === 'werft') {
      const c = Math.cos(it.rot),
        s = Math.sin(it.rot);
      for (let v = 0; v <= it.d / 2; v += 1.5) for (const u of [-it.w / 4, it.w / 4]) add(it.x + u * c + v * s, it.z - u * s + v * c, it.w / 4 + 0.2);
    } else if (it.t === 'kai') {
      const F = kante(it);
      for (const z of teilung(it, F.L)) if (z.tritt) {
        const p = auf(F, z.s, -0.7);
        add(p.x, p.z, 0.9);
      }
    }
  }
  for (const f of NASS.sperre) f(W, l);
  return l;
}
