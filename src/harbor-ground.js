// Hafen und Gelände: findet die Uferlinie, legt die Kaikante daran entlang und formt den Boden darunter.
// Zeichnet nichts. Gelände in drei Stufen: G Wiese, Y mit Flüssen und Hügeln (Natur), Z auch mit Kais und Molen.
import { WL } from './shade.js';
import { sample, hyp, clamp, lerp, smooth } from './util.js';
// PRESS.art.box: eigener Bereich, PRESS.art.key: was außer dem Ding selbst noch die Form bestimmt
export const PRESS = { kai: 1, mole: 1, werft: 1, leuchtturm: 1 };
export const OUT = 0.9, // so weit steht die Kaikante vor dem Ufer im Wasser
  DEEP = 1.3; // Wassertiefe vor der Kante
let TT = null; // das Gelände, siehe press()
const bil = (A, x, z) => {
  const { N, S, SIZE } = TT.grid,
    u = clamp((x + SIZE / 2) / S, 0, N - 1.001),
    v = clamp((z + SIZE / 2) / S, 0, N - 1.001),
    i = u | 0,
    j = v | 0,
    f = u - i,
    a = j * N + i;
  return lerp(lerp(A[a], A[a + 1], f), lerp(A[a + N], A[a + N + 1], f), v - j);
};
export const gelaende = () => TT;
export const natur = (x, z) => (TT ? bil(TT.Y, x, z) : 0),
  boden = (x, z) => (TT ? bil(TT.Z, x, z) : 0);
export const kaiY = (it) => WL + (it.hoch ?? 1.15);
const soft = (l, n) => {
  for (; n--;) l = l.map((v, i) => (l[Math.max(0, i - 1)] + v * 2 + l[Math.min(l.length - 1, i + 1)]) / 4);
  return l;
};
// Kaikante zu den Punkten eines Kais. k: auf welcher Seite Land liegt (Normale zum Land = (-tz, tx) * k)
export function front(it, h = natur, out = OUT) {
  const P = sample(it.pts, 0.5),
    R = 7;
  let v = 0;
  for (const p of P) for (const d of [1.5, 3.5]) v += Math.max(-1.5, Math.min(1.5, h(p.x - p.tz * d, p.z + p.tx * d) - h(p.x + p.tz * d, p.z - p.tx * d)));
  const k = v >= 0 ? 1 : -1,
    at = (p, o) => h(p.x - p.tz * o * k, p.z + p.tx * o * k) - WL;
  // Abstand zum Ufer je Stelle, der nächste Übergang von Wasser zu Land
  let o = P.map((p) => {
    let b = null;
    for (let a = -R, u = at(p, a); a < R; a += 0.35) {
      const w = at(p, a + 0.35);
      if (u < 0 && w >= 0) {
        const s = a + (0.35 * u) / (u - w);
        if (b === null || Math.abs(s) < Math.abs(b)) b = s;
      }
      u = w;
    }
    return b;
  });
  const n = o.length,
    has = o.map((q) => q !== null);
  for (let i = 0; i < n; i++)
    if (!has[i]) {
      let a = i,
        b = i;
      while (a >= 0 && !has[a]) a--;
      while (b < n && !has[b]) b++;
      o[i] = a < 0 && b >= n ? 0 : a < 0 ? o[b] : b >= n ? o[a] : lerp(o[a], o[b], (i - a) / (b - a));
    }
  const med = o.map((_, i) => [-2, -1, 0, 1, 2].map((d) => o[clamp(i + d, 0, n - 1)]).sort((a, b) => a - b)[2]);
  // nie hinter das Ufer zurück
  o = soft(med.map((_, i) => Math.min(...[-2, -1, 0, 1, 2].map((d) => med[clamp(i + d, 0, n - 1)]))), 10);
  let X = soft(P.map((p, i) => p.x - p.tz * (o[i] - out) * k), 6),
    Z = soft(P.map((p, i) => p.z + p.tx * (o[i] - out) * k), 6);
  const q = [];
  let s = 0,
    next = 0;
  for (let i = 1; i < n; i++) {
    const l = hyp(X[i] - X[i - 1], Z[i] - Z[i - 1]);
    while (next <= s + l && l > 1e-6) {
      const t = (next - s) / l;
      q.push({ x: lerp(X[i - 1], X[i], t), z: lerp(Z[i - 1], Z[i], t), s: next });
      next += 0.5;
    }
    s += l;
  }
  if (q.length < 2 || s - q.at(-1).s > 0.08) q.push({ x: X[n - 1], z: Z[n - 1], s });
  q.forEach((p, i) => {
    const a = q[Math.max(0, i - 1)],
      b = q[Math.min(q.length - 1, i + 1)],
      l = hyp(b.x - a.x, b.z - a.z) || 1;
    p.tx = (b.x - a.x) / l;
    p.tz = (b.z - a.z) / l;
  });
  return { pts: q, L: s, k };
}
// fest: die Kante läuft genau durch die Punkte, siehe harbor-rast.js. it.k: Seite mit dem Land
const linie = (it) => {
  const pts = sample(it.pts, 0.5);
  return { pts, L: pts.at(-1).s, k: it.k || 1 };
};
const C = new Map();
export function kante(it) {
  const key = it.pts.join() + '|' + (it.fest ? 'f' + it.k : (TT?.yv ?? 0)),
    o = C.get(it.id ?? 0);
  if (o?.key === key) return o.f;
  const f = it.fest ? linie(it) : front(it);
  C.set(it.id ?? 0, { key, f });
  return f;
}
// Stelle auf der Kante: s entlang, o landeinwärts
export const auf = (F, s, o = 0) => {
  const l = F.pts,
    i = clamp(Math.floor(s / 0.5), 0, l.length - 2),
    a = l[i],
    b = l[i + 1],
    t = (s - a.s) / (b.s - a.s || 1),
    q = clamp(t),
    tx = lerp(a.tx, b.tx, q),
    tz = lerp(a.tz, b.tz, q),
    m = hyp(tx, tz) || 1;
  return { x: lerp(a.x, b.x, t) - (tz / m) * o * F.k, z: lerp(a.z, b.z, t) + (tx / m) * o * F.k, tx: tx / m, tz: tz / m, nx: ((-tz / m) * F.k), nz: ((tx / m) * F.k) };
};
// Nächste Stelle der Kante zu einem Punkt: {s, o, d}
export const lot = (F, x, z) => {
  let b = null;
  for (const p of F.pts) {
    const d = hyp(x - p.x, z - p.z);
    if (!b || d < b.d) b = { d, p };
  }
  const { p } = b,
    dx = x - p.x,
    dz = z - p.z;
  return { s: p.s + dx * p.tx + dz * p.tz, o: (-dx * p.tz + dz * p.tx) * F.k, d: b.d, p };
};
export const moleW = (it) => it.w || 3.4,
  moleY = WL + 0.95;
// Kante als Zahlenfelder, dazu je acht Punkte ein Kreis [x, z, r]. Was ferner liegt als der Kreis, braucht seine Punkte nicht zu prüfen
const kreise = (F) => {
  if (F.kreise) return F.kreise;
  const P = F.pts,
    X = Float64Array.from(P, (p) => p.x),
    V = Float64Array.from(P, (p) => p.z),
    B = [];
  for (let k = 0; k < P.length; k += 8) {
    const l = P.slice(k, k + 8),
      q = l[l.length >> 1];
    B.push([q.x, q.z, Math.max(...l.map((p) => hyp(p.x - q.x, p.z - q.z))) + 1e-6]);
  }
  return (F.kreise = { X, V, B, b: [Math.min(...X), Math.min(...V), Math.max(...X), Math.max(...V)] });
};
// Liegt der Punkt auf dem Platz hinter dieser Kante? Wie lot, nur schneller: beim Ziehen wird das je Bild für zehntausende Punkte
// gefragt. K: Kachel [x, z, r] um den Punkt, je Kachel bleiben nur die Kreise, in denen der nächste Punkt liegen kann
const liegtAn = (n, x, z, K) => {
  const { F, w } = n,
    { X, V, B, b } = kreise(F),
    m = Math.max(4, w) * 1.5 + 2;
  if (x < b[0] - m || x > b[2] + m || z < b[1] - m || z > b[3] + m) return false;
  if (n.K !== K) {
    n.K = K;
    const l = B.map((q) => hyp(q[0] - K[0], q[1] - K[1])),
      u = Math.min(...l.map((d, k) => d + B[k][2])) + 2 * K[2];
    n.l = [];
    l.forEach((d, k) => d - B[k][2] <= u && n.l.push(k * 8));
  }
  let i = 0,
    d = Infinity;
  for (const a of n.l)
    for (let k = a, e = Math.min(X.length, a + 8); k < e; k++) {
      const p = x - X[k],
        q = z - V[k],
        e2 = p * p + q * q;
      if (e2 < d) {
        d = e2;
        i = k;
      }
    }
  const p = F.pts[i],
    dx = x - p.x,
    dz = z - p.z,
    s = p.s + dx * p.tx + dz * p.tz,
    o = (-dx * p.tz + dz * p.tx) * F.k;
  return s > -0.3 && s < F.L + 0.3 && o > -4 && o < w;
};
// Drehung des Wassers: +z der Slipanlage zeigt zum Wasser, sie fällt vom Land hinein
export const slip = (it, v) => {
  const t = clamp(v / it.d + 0.5);
  return WL + lerp(0.62, -0.75, smooth(0.12, 1, t));
};
const REACH = 9;
// so tief ist der Grund hinter der Kante eben: mit Speichern entsteht ein ganzer Platz
export const flach = (it) => (it.w || 4.4) + (it.sp ? 9 : 0);
const boxOf = (it) => {
  if (PRESS[it.t].box) return PRESS[it.t].box(it);
  const l = it.pts || [[it.x, it.z]],
    m = it.t === 'kai' ? flach(it) + REACH + 7 : it.t === 'mole' ? moleW(it) / 2 + 5 : it.t === 'werft' ? hyp(it.w, it.d) / 2 + 3 : it.r + 3,
    x = l.map((p) => p[0]),
    z = l.map((p) => p[1]);
  return [Math.min(...x) - m, Math.min(...z) - m, Math.max(...x) + m, Math.max(...z) + m];
};
const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1],
  join = (a, b) => (!a ? b : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
// Wird nach jeder Änderung des Geländes gerufen. d: Bereich, in dem Y neu ist. Liefert den Bereich, in dem sich Z ändert
// fertig: Z stimmt schon, der Nebenfaden hat gerechnet. Dann nur merken, was wo steht
export function press(T, items, d, fertig) {
  TT = T;
  T.press ??= new Map();
  if (d) T.yv = (T.yv || 0) + 1;
  if (items) {
    const now = new Map();
    for (const it of items) {
      if (!PRESS[it.t] || (it.pts && it.pts.length < 2)) continue;
      const k = JSON.stringify([it.pts, it.x, it.z, it.r, it.w, it.d, it.rot, it.hoch, it.fest, it.k, !!it.sp, PRESS[it.t].box ? it.seed : 0, it.bf, PRESS[it.t].key?.(it, items)]),
        o = T.press.get(it.id);
      if (o?.k === k) now.set(it.id, o);
      else {
        const b = boxOf(it);
        now.set(it.id, { k, b, it: structuredClone(it) });
        d = join(join(d, b), o?.b);
      }
    }
    for (const [id, o] of T.press) if (!now.has(id)) d = join(d, o.b);
    T.press = now;
  }
  if (fertig) return null;
  if (!d) return null;
  // ein Kai, dessen Ufer sich bewegt hat, zieht ganz um. Feste Kais bleiben liegen, von ihnen wird nur der geänderte Bereich neu
  for (let more = true; more;) {
    more = false;
    for (const o of T.press.values())
      if (o.it.t === 'kai' && !o.it.fest && hit(o.b, d) && (o.b[0] < d[0] || o.b[1] < d[1] || o.b[2] > d[2] || o.b[3] > d[3])) {
        d = join(d, o.b);
        more = true;
      }
  }
  const [i0, j0, i1, j1] = T.zone(d),
    { N, S, SIZE } = T.grid,
    { Y, Z } = T,
    X = (i) => i * S - SIZE / 2,
    c = (v) => Math.round((v + SIZE / 2) / S);
  for (let j = j0; j <= j1; j++) for (let a = j * N + i0, e = j * N + i1; a <= e; a++) Z[a] = Y[a];
  const each = (b, f) => {
    for (let j = Math.max(j0, c(b[1])); j <= Math.min(j1, c(b[3])); j++) for (let i = Math.max(i0, c(b[0])); i <= Math.min(i1, c(b[2])); i++) f(j * N + i, X(i), X(j));
  };
  // dasselbe in Kacheln: nah(x, z, r) sagt vorab, ob f(…, was nah lieferte) dort überhaupt etwas zu tun hat
  each.kacheln = (b, nah, f) => {
    const a0 = Math.max(i0, c(b[0])),
      b0 = Math.max(j0, c(b[1])),
      a1 = Math.min(i1, c(b[2])),
      b1 = Math.min(j1, c(b[3])),
      n = 12,
      r = (n / 2) * S * Math.SQRT2 + 1e-6;
    for (let v = b0; v <= b1; v += n)
      for (let u = a0; u <= a1; u += n) {
        const q = nah(X(u) + ((n - 1) / 2) * S, X(v) + ((n - 1) / 2) * S, r);
        if (q) for (let j = v; j <= Math.min(b1, v + n - 1); j++) for (let i = u; i <= Math.min(a1, u + n - 1); i++) f(j * N + i, X(i), X(j), q);
      }
  };
  // feste Kais zuletzt, sie schließen an das an, was daneben steht
  const rang = ({ it }) => (it.t !== 'kai' ? 1 : it.fest ? 2 : 0);
  for (const { it, b } of [...T.press.values()].sort((a, b) => rang(a) - rang(b))) {
    if (!hit(b, d)) continue;
    if (it.t === 'kai' && it.fest) {
      const neben = [...T.press.values()].filter((o) => o.it !== it && (o.it.t === 'kai' || (o.it.t === 'fleet' && o.it.ufer)) && hit(o.b, b)).map((o) => ({ F: kante(o.it), w: o.it.t === 'kai' ? flach(o.it) : 14 }));
      deck(it, Z, Z, each, (x, z, K) => neben.some((n) => liegtAn(n, x, z, K)));
      continue;
    }
    if (PRESS[it.t].box) PRESS[it.t](it, Y, Z, each); // eigene Form, siehe speicher-plan.js
    else if (it.t === 'kai') deck(it, Y, Z, each);
    else if (it.t === 'mole') wall(it, Z, each);
    else if (it.t === 'werft') ramp(it, Z, each, b);
    else rock(it, Z, each, b);
  }
  return d;
}
// Ebene Fläche hinter der Kante, davor tiefes Wasser
// neben(x, z): hier steht schon ein Nachbar, über das eigene Ende hinaus bleibt dessen Boden
function deck(it, Y, Z, each, neben) {
  const F = kante(it),
    y = kaiY(it),
    w = flach(it),
    R = w + REACH,
    P = F.pts,
    n4 = P.length - 1,
    { X, V, B, b } = kreise(F),
    // je Kachel die Punkte der Kante, die nah genug sein können, jeder vierte genügt fürs Erste
    nah = (x, z, r) => {
      const l = [];
      B.forEach((q, k) => {
        if (hyp(q[0] - x, q[1] - z) <= R + 1 + r + q[2]) for (let a = k * 8, e = Math.min(n4, a + 7); a <= e; a += 4) l.push(a);
      });
      return l.length ? { l, K: [x, z, r] } : null;
    };
  each.kacheln([b[0] - R, b[1] - R, b[2] + R, b[3] + R], nah, (a, x, z, { l, K }) => {
    // nächster Punkt der Kante, erst grob, dann genau
    let m = 1e9,
      i = 0;
    for (const k of l) {
      const e = (x - X[k]) ** 2 + (z - V[k]) ** 2;
      if (e < m) [m, i] = [e, k];
    }
    if (m > (R + 1) ** 2) return;
    for (let k = Math.max(0, i - 3), e = Math.min(n4, i + 3); k <= e; k++) {
      const q = (x - X[k]) ** 2 + (z - V[k]) ** 2;
      if (q < m) [m, i] = [q, k];
    }
    if (m > R * R) return;
    const p = P[i];
    const dx = x - p.x,
      dz = z - p.z,
      u = p.s + dx * p.tx + dz * p.tz,
      o = (-dx * p.tz + dz * p.tx) * F.k,
      e = Math.max(0, -u, u - F.L), // über das Ende hinaus
      n = Y[a];
    if (neben && e >= 3.4) return; // so weit hinter dem Ende bleibt der Boden ohnehin, wie er ist
    if (e > 0 && neben?.(x, z, K)) return;
    if (o > 0.42) {
      const back = 2.2 + 1.7 * Math.abs(n - y),
        t = smooth(w + 0.5, w + 0.5 + Math.min(back, REACH - 1), o);
      let h = lerp(y - 0.07, n, t);
      if (e > 0) h = lerp(h, n, Math.max(smooth(0.1, 3.4, e), smooth(1.9, 0.5, o)));
      Z[a] = h;
    } else {
      const t = Math.max(smooth(1.5, 4.2, -o), smooth(0, 2, e));
      // das andere Ufer bleibt stehen
      if (n < WL - 0.12 || o > -1.6) Z[a] = Math.min(n, lerp(WL - DEEP, n, t));
    }
  });
}
// Steinschüttung quer durchs Wasser
function wall(it, Z, each) {
  const w = moleW(it) / 2 - 0.45,
    R = w + 3.4,
    B = new Map();
  for (const p of sample(it.pts, 0.5))
    each([p.x - R, p.z - R, p.x + R, p.z + R], (a, x, z) => {
      const e = hyp(x - p.x, z - p.z);
      if (e < R && !(B.get(a) < e)) B.set(a, e);
    });
  // der Damm bleibt knapp unter Wasser, zu sehen sind nur die Steine
  for (const [a, e] of B) Z[a] = Math.max(Z[a], WL - 0.75 - Math.max(0, e - w) * 0.8);
}
function ramp(it, Z, each, b) {
  const c = Math.cos(it.rot || 0),
    s = Math.sin(it.rot || 0);
  each(b, (a, x, z) => {
    const dx = x - it.x,
      dz = z - it.z,
      u = Math.abs(dx * c - dz * s) - it.w / 2,
      v = dx * s + dz * c,
      t = Math.max(smooth(-0.1, 2, u), smooth(it.d / 2 - 0.5, it.d / 2 + 2, Math.abs(v)));
    if (t < 1) Z[a] = lerp(slip(it, v) - 0.12, Z[a], t);
  });
}
// Felsensockel des Leuchtturms, wenn er im Wasser oder am Ufer steht
function rock(it, Z, each, b) {
  const R = it.r;
  each(b, (a, x, z) => {
    const e = hyp(x - it.x, z - it.z) - R - 0.3;
    if (e < 2.6) Z[a] = Math.max(Z[a], lerp(WL + 0.75, Z[a], smooth(0, 2.6, e)));
  });
}
