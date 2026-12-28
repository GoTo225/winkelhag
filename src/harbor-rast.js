// Einrasten am Ufer: findet die Wasserlinie, wie sie zu sehen ist, und die Enden benachbarter Kais und Speicherstädte.
// Rechnet nur. Was hier herauskommt, ist die Mauerkante selbst (fest: 1): Sie steht genau auf der gezogenen Linie.
import { WL } from './shade.js';
import { hyp, clamp, lerp, smooth } from './util.js';
import { MEHR } from './mass.js';
import { OUT, gelaende, kante, auf, lot, kaiY } from './harbor-ground.js';
import { lauf, vorn } from './speicher-plan.js';
const RAND = 58 + MEHR, // weiter draußen wird nicht gebaut
  SCHRITT = 0.7,
  NAH = 6, // so nah am Nachbarn wird die Lücke geschlossen
  WEIT = 110; // so lang wird ein Stück höchstens
const rd = (v) => Math.round(v * 100) / 100;
const amUfer = (it) => it.pts?.length > 1 && (it.t === 'kai' || (it.t === 'fleet' && it.ufer));
// ---------- Was schon am Ufer steht ----------
// Je Nachbar: Bereich, belegt(x, z) und die Enden, an die etwas anschließen kann
function nachbarn(W, ohne) {
  const l = [];
  for (const it of W.items) {
    if (it.id === ohne || it.pts === undefined || it.pts.length < 2 || (it.t !== 'kai' && it.t !== 'fleet')) continue;
    const F = it.t === 'kai' ? kante(it) : lauf(it),
      am = amUfer(it),
      v = am ? 2.6 : vorn(it) + 1.2,
      X = F.pts.map((p) => p.x),
      Z = F.pts.map((p) => p.z),
      y = it.t === 'kai' ? kaiY(it) : WL + (it.hoch ?? 1.3);
    l.push({
      it,
      box: [Math.min(...X) - v - 1, Math.min(...Z) - v - 1, Math.max(...X) + v + 1, Math.max(...Z) + v + 1],
      belegt(x, z) {
        const q = lot(F, x, z);
        return q.s > -0.05 && q.s < F.L + 0.05 && Math.abs(q.o) < v;
      },
      enden: (am ? [auf(F, 0), auf(F, F.L)] : [0, F.L].flatMap((s) => [1, -1].map((e) => auf(F, s, e * vorn(it))))).map((p) => ({ x: rd(p.x), z: rd(p.z), hoch: rd(y - WL) })),
    });
  }
  return l;
}
const wem = (N, x, z) => N.find(({ box: b, belegt }) => x > b[0] && x < b[2] && z > b[1] && z < b[3] && belegt(x, z));
// ---------- Wasserlinie im Raster ----------
// Zelle (i, j), Kanten: 0 oben, 1 rechts, 2 unten, 3 links. Wo wechselt an einer Kante Wasser zu Land?
const raster = (natur) => {
  const { Y, Z, grid } = gelaende(),
    { N, S, SIZE } = grid,
    A = natur ? Y : Z,
    v = (i, j) => A[j * N + i] - WL,
    ecke = (i, j, k) => v(i + (k === 1 || k === 2), j + (k > 1)),
    quer = (i, j, e) => {
      const a = ecke(i, j, e),
        b = ecke(i, j, (e + 1) % 4);
      if (a > 0 === b > 0) return null;
      const t = a / (a - b),
        [x0, z0, x1, z1] = [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]][e];
      return [(i + lerp(x0, x1, t)) * S - SIZE / 2, (j + lerp(z0, z1, t)) * S - SIZE / 2];
    };
  return { N, S, SIZE, v, quer };
};
// nächste freie Stelle der Wasserlinie
function naechste(R, N, x, z, weit) {
  const c = (v) => Math.floor((v + R.SIZE / 2) / R.S),
    r = Math.ceil(weit / R.S);
  let b = null;
  for (let j = Math.max(1, c(z) - r); j < Math.min(R.N - 2, c(z) + r); j++)
    for (let i = Math.max(1, c(x) - r); i < Math.min(R.N - 2, c(x) + r); i++)
      for (const e of [0, 3]) {
        const q = R.quer(i, j, e);
        if (!q) continue;
        const d = hyp(q[0] - x, q[1] - z);
        if (d < (b ? b.d : weit) && hyp(...q) < RAND && !wem(N, ...q)) b = { d, i, j, e, x: q[0], z: q[1] };
      }
  return b;
}
// von dort in eine Richtung, bis etwas im Weg steht. Liefert die Punkte und den Nachbarn
function folgen(R, N, von, dir) {
  let { i, j, e } = von;
  if (dir < 0) e === 0 ? (j--, (e = 2)) : (i--, (e = 1)); // dieselbe Kante, von der anderen Zelle aus
  const l = [[von.x, von.z]];
  let s = 0;
  while (s < WEIT + 8) {
    const aus = [1, 2, 3].map((k) => (e + k) % 4).filter((k) => R.quer(i, j, k));
    if (!aus.length) break;
    // Sattel: am Wasser entlang bleiben
    const k = aus.length > 1 ? (R.v(i, j) + R.v(i + 1, j) + R.v(i, j + 1) + R.v(i + 1, j + 1) > 0 === (e % 2 === 0) ? aus[0] : aus[2]) : aus[0],
      q = R.quer(i, j, k),
      p = l.at(-1);
    if (hyp(...q) > RAND) break;
    const o = wem(N, ...q);
    if (o) return { l, s, o };
    s += hyp(q[0] - p[0], q[1] - p[1]);
    l.push(q);
    if (s > 3 && hyp(q[0] - von.x, q[1] - von.z) < R.S * 0.8) return { l, s, rund: true };
    i += (k === 1) - (k === 3);
    j += (k === 2) - (k === 0);
    e = (k + 2) % 4;
    if (i < 1 || j < 1 || i > R.N - 3 || j > R.N - 3) break;
  }
  return { l, s };
}
// gleiche Abstände, s vom Anfang
const gleich = (l, h = SCHRITT) => {
  const o = [];
  let s = 0,
    next = 0;
  for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1], l[i]],
      d = hyp(b[0] - a[0], b[1] - a[1]);
    for (; next <= s + d && d > 1e-6; next += h) o.push([lerp(a[0], b[0], (next - s) / d), lerp(a[1], b[1], (next - s) / d)]);
    s += d;
  }
  if (!o.length || hyp(o.at(-1)[0] - l.at(-1)[0], o.at(-1)[1] - l.at(-1)[1]) > 0.05) o.push(l.at(-1));
  return o;
};
const weich = (l, n) => {
  for (; n--;) l = l.map((p, i) => (i && i < l.length - 1 ? [0, 1].map((k) => (l[i - 1][k] + p[k] * 2 + l[i + 1][k]) / 4) : p));
  return l;
};
// enge Knicke rund ziehen, sonst falten sich die Steine
const rund = (l) => {
  for (let n = 0; n < 80; n++) {
    let eng = false;
    const q = l.map((p, i) => {
      if (i < 2 || i > l.length - 3) return p;
      const a = l[i - 2],
        b = l[i + 2],
        w = Math.atan2(b[0] - p[0], b[1] - p[1]) - Math.atan2(p[0] - a[0], p[1] - a[1]);
      if (Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) < 0.5) return p;
      eng = true;
      return [0, 1].map((k) => (l[i - 1][k] + p[k] + l[i + 1][k]) / 3);
    });
    if (!eng) break;
    l = q;
  }
  return l;
};
// ---------- Die Mauerkante um eine Stelle ----------
// natur: ohne das, was gebaut ist. ohne: dieses Ding zählt nicht als Nachbar.
// Liefert l = [{x, z, s}] mit s = 0 an der Stelle, k = Seite mit Land bei wachsendem s, A und B = Nachbarn an den Enden
export function uferzug(W, x, z, { weit = 16, natur = false, ohne } = {}) {
  if (!gelaende()) return null;
  const R = raster(natur),
    N = nachbarn(W, ohne),
    u = naechste(R, N, x, z, weit);
  if (!u) return null;
  const vor = folgen(R, N, u, 1),
    rueck = vor.rund ? { l: [[u.x, u.z]], s: 0 } : folgen(R, N, u, -1),
    fuge = (q) => {
      if (!q.o) return null;
      const p = q.l.at(-1),
        e = q.o.enden.map((e) => ({ ...e, d: hyp(e.x - p[0], e.z - p[1]) })).sort((a, b) => a.d - b.d)[0];
      return e.d < 5 ? e : null;
    },
    B = fuge(vor),
    A = fuge(rueck),
    // vor dem Nachbarn biegt das Ufer um dessen Ecke. Das letzte Stück läuft gerade auf sein Ende zu
    kurz = (l, f) => {
      if (f) while (l.length > 1 && hyp(l.at(-1)[0] - f.x, l.at(-1)[1] - f.z) < 3) l.pop();
      return l;
    };
  let l = [...kurz(rueck.l, A).reverse(), ...kurz(vor.l, B).slice(1)];
  if (l.length < 2 && !(A && B)) return null;
  // Land liegt links oder rechts?
  const a = l[0],
    b = l[1] || [B.x, B.z];
  let k = 0;
  for (let i = 1; i < l.length; i += 3) {
    const [p, q] = [l[i - 1], l[i]],
      m = hyp(q[0] - p[0], q[1] - p[1]) || 1,
      h = (o) => gelaendeHoehe(natur, p[0] - ((q[1] - p[1]) / m) * o, p[1] + ((q[0] - p[0]) / m) * o);
    k += Math.sign(h(0.8) - h(-0.8));
  }
  if (!k) k = gelaendeHoehe(natur, a[0] - (b[1] - a[1]) * 0.3, a[1] + (b[0] - a[0]) * 0.3) > WL ? 1 : -1;
  k = Math.sign(k);
  if (l.length > 1) {
    l = rund(weich(gleich(l), 8));
    // ein Stück vor das Ufer ins Wasser
    l = l.map((p, i) => {
      const a = l[Math.max(0, i - 1)],
        b = l[Math.min(l.length - 1, i + 1)],
        m = hyp(b[0] - a[0], b[1] - a[1]) || 1;
      return [p[0] + ((b[1] - a[1]) / m) * OUT * k, p[1] - ((b[0] - a[0]) / m) * OUT * k];
    });
  }
  if (A) l.unshift([A.x, A.z]);
  if (B) l.push([B.x, B.z]);
  l = gleich(rund(weich(gleich(l), 5)));
  let s = 0,
    n = 0,
    d0 = 1e9;
  const o = l.map((p, i) => {
    if (i) s += hyp(p[0] - l[i - 1][0], p[1] - l[i - 1][1]);
    const d = hyp(p[0] - x, p[1] - z);
    if (d < d0) [d0, n] = [d, s];
    return { x: p[0], z: p[1], s };
  });
  o.forEach((p) => (p.s -= n));
  return { l: o, k, A, B, lo: o[0].s, hi: o.at(-1).s, d: u.d };
}
const gelaendeHoehe = (natur, x, z) => {
  const { Y, Z, grid } = gelaende(),
    c = (v) => clamp(Math.round((v + grid.SIZE / 2) / grid.S), 0, grid.N - 1);
  return (natur ? Y : Z)[c(z) * grid.N + c(x)];
};
const punkt = (l, v) => {
  const i = clamp(l.findIndex((p) => p.s >= v), 1, l.length - 1),
    b = l[v > l.at(-1).s ? l.length - 1 : i],
    a = l[l.indexOf(b) - 1],
    t = clamp((v - a.s) / (b.s - a.s || 1));
  return [rd(lerp(a.x, b.x, t)), rd(lerp(a.z, b.z, t))];
};
// Punkte von a nach b in festem Abstand vom Anfang, damit beim Ziehen nichts wandert
const punkte = (l, a, b) => {
  const e = Math.sign(b - a) || 1,
    p = [punkt(l, a)];
  for (let v = 4; v < Math.abs(b - a) - 1.6; v += 4) p.push(punkt(l, a + v * e));
  p.push(punkt(l, b));
  return p;
};
const setz = (it, U, a, b) => {
  it.pts = punkte(U.l, a, b);
  it.fest = 1;
  it.k = b > a ? U.k : -U.k;
  const f = (Math.abs(a - U.lo) < 0.01 && U.A) || (Math.abs(a - U.hi) < 0.01 && U.B) || (Math.abs(b - U.lo) < 0.01 && U.A) || (Math.abs(b - U.hi) < 0.01 && U.B);
  if (f) it.hoch = f.hoch; // eine Höhe mit dem Nachbarn
  return Math.abs(b - a);
};
// Zug mit der Maus vom Ansatz aus. a.s merkt sich die Stelle. mass: Länge → erlaubte Länge
export function ziehen(it, U, p, a, { min = 4, mass = (v) => v } = {}) {
  let b = null;
  for (const q of U.l) {
    const d = hyp(q.x - p.x, q.z - p.z) + 0.12 * Math.abs(q.s - (a.s || 0));
    if (!b || d < b.d) b = { d, s: q.s };
  }
  const e = Math.sign(b.s) || Math.sign(a.s) || 1,
    von = anfang(U, e),
    grenze = e > 0 ? U.hi : U.lo,
    nachbar = e > 0 ? U.B : U.A,
    platz = Math.abs(grenze - von);
  if (Math.abs(b.s) < Math.min(min, 1.5) && !a.on) return 0;
  a.s = b.s;
  if (platz < 1.2) return 0;
  let v = Math.max(min, (b.s - von) * e);
  // nah am Nachbarn: anschließen
  v = nachbar && v > platz - Math.min(NAH, platz / 2) ? platz : Math.min(platz, mass(Math.min(platz, v)));
  return setz(it, U, von, von + v * e);
}
// der Ansatz rückt an einen nahen Nachbarn hinter ihm
const anfang = (U, e) => (e > 0 ? (U.A && U.lo > -NAH ? U.lo : 0) : U.B && U.hi < NAH ? U.hi : 0);
// nur geklickt: ein Stück um die Stelle herum
export function klick(it, U, lang, mass = (v) => v) {
  let a = U.A && U.lo > -NAH ? U.lo : null,
    b = U.B && U.hi < NAH ? U.hi : null;
  if (a === null && b === null) {
    a = Math.max(U.lo, -lang / 2);
    b = a + mass(Math.min(lang, U.hi - a));
  } else if (a !== null) b ??= U.B && U.hi - a < lang + NAH ? U.hi : a + mass(Math.min(lang, U.hi - a));
  else a = U.A && b - U.lo < lang + NAH ? U.lo : b - mass(Math.min(lang, b - U.lo));
  return b - a < 1.2 ? 0 : setz(it, U, a, b);
}
// wo der Ansatz säße, für die Vorschau
export const ansatz = (W, x, z) => {
  const U = uferzug(W, x, z);
  if (!U) return null;
  const s = U.A && U.lo > -NAH ? U.lo : U.B && U.hi < NAH ? U.hi : 0,
    [a, b] = punkt(U.l, s);
  return { x: a, z: b };
};
// ---------- Fertiges ändern ----------
// alte Bauten suchen ihr Ufer selbst. Beim ersten Auswählen wird ihre sichtbare Kante zur Linie
export function festigen(it) {
  if (!amUfer(it) || it.fest) return;
  const F = kante(it),
    r = rund(gleich(F.pts.map((p) => [p.x, p.z])));
  let s = 0;
  const l = r.map(([x, z], i) => ({ x, z, s: i ? (s += hyp(x - r[i - 1][0], z - r[i - 1][1])) : 0 }));
  it.pts = punkte(l, 0, s);
  it.k = F.k;
  it.fest = 1;
  return true;
}
export const greifbar = amUfer;
// Endpunkt oder Zwischenpunkt ziehen. s = Stand vor dem Ziehen, m = Merker für diesen Zug
export function punktZiehen(W, it, s, i, p, rast, m) {
  const n = s.pts.length,
    ende = i === 0 ? 0 : i === n - 1 ? 1 : -1;
  if (ende < 0 || !rast) {
    it.pts = s.pts.map((q, j) => (j === i ? [rd(p.x), rd(p.z)] : [...q]));
    return;
  }
  const l = ende ? s.pts : [...s.pts].reverse(), // wächst immer hinten
    F = (m.F ??= kante({ ...s, id: -7, pts: l, k: ende ? s.k : -s.k })),
    e = l.at(-1),
    q = lot(F, p.x, p.z);
  let neu;
  if (q.s < F.L - 0.5 && q.d < 14) neu = punkte(F.pts, 0, Math.max(3, q.s)); // kürzer
  else {
    // länger: am Ufer weiter. Das eigene Ende ist dabei der Nachbar
    if (m.U === undefined) {
      const t = F.pts.at(-1);
      m.U = null;
      for (const d of [1.5, 3, 5]) {
        const U = uferzug(W, t.x + t.tx * d, t.z + t.tz * d, { weit: 7 });
        const f = (g) => g && hyp(g.x - e[0], g.z - e[1]) < 0.6;
        if (U && (f(U.A) || f(U.B))) {
          m.U = U;
          m.e = f(U.A) ? 1 : -1;
          break;
        }
      }
    }
    if (!m.U) return; // hier geht es nicht weiter
    const { U } = m,
      von = m.e > 0 ? U.lo : U.hi,
      bis = m.e > 0 ? U.hi : U.lo;
    let b = null;
    for (const c of U.l) {
      const d = hyp(c.x - p.x, c.z - p.z);
      if (!b || d < b.d) b = { d, s: c.s };
    }
    const v = Math.abs(b.s - von),
      platz = Math.abs(bis - von),
      an = (m.e > 0 ? U.B : U.A) && v > platz - Math.min(NAH, platz / 2);
    neu = v < 0.8 ? l : [...l.slice(0, -1), ...punkte(U.l, von, von + (an ? platz : v) * m.e)];
  }
  it.pts = (ende ? neu : [...neu].reverse()).map((q) => [...q]);
}
// Ganzes Stück am Ufer entlang schieben, gleich lang
export function schieben(W, it, s, dx, dz) {
  const F = kante({ ...s, id: -8 }),
    m = auf(F, F.L / 2),
    U = uferzug(W, m.x + dx, m.z + dz, { weit: 24, natur: true, ohne: it.id });
  if (!U || U.hi - U.lo < 3) return;
  const L = Math.min(F.L, U.hi - U.lo);
  let a = clamp(-L / 2, U.lo, U.hi - L);
  if (U.A && a - U.lo < 3) a = U.lo;
  else if (U.B && U.hi - a - L < 3) a = U.hi - L;
  // Laufrichtung behalten, daran hängt, was auf dem Kai steht
  const gleichherum = U.k === F.k;
  gleichherum ? setz(it, U, a, a + L) : setz(it, U, a + L, a);
}
