// Detailmodus, die gezogene Treppe: ihr Weg an den Wänden entlang. Aus dem fertigen Modell wird ein Grundriss getastet, daraus
// gerade Wände, Ecken und Rundungen, daraus Stufen und Absätze. Gebaut wird in zutat-treppenzug.js.
// Gespeichert: { k, s, p: Fuß an der Wand, n: von der Wand weg, w: Strecke an den Wänden entlang bis zur Mitte des oberen Absatzes
// (positiv nach rechts, wenn man auf die Wand schaut), h: Höhe des oberen Absatzes, u: 1 beginnt auf einem Absatz vor einer Tür,
// o: 1 oben ist schon eine Tür }. Alles gemessen vom Gebäude aus, alles hier rechnet nur mit Modell, Gelände und diesen Zahlen.
import { WL } from './shade.js';
import { Frame } from './geo.js';
import { clamp, hyp, lerp, TAU } from './util.js';
import { strahl, hin, rundung, boden, bauten } from './zutat-ort.js';
const C = 0.1, // Zelle im Grundriss
  LH = 0.25, // Höhe einer Schicht
  R0 = 14, // so weit um den Fuß wird getastet
  RAND = 14; // leere Zellen ringsum
export const STUFE = 0.19,
  AUFTRITT = 0.24, // kürzer wird keine Stufe
  LANG = 0.4, // länger auch nicht, der Rest wird ein Gang an der Wand
  ABSATZ = 1.2;
const V2 = (x, z) => [x, z],
  add = (p, d, t) => [p[0] + d[0] * t, p[1] + d[1] * t],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1],
  kreuz = (a, b) => a[0] * b[1] - a[1] * b[0],
  weit = (a, b) => hyp(a[0] - b[0], a[1] - b[1]),
  mitte = (l, k = 0.5) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, (l.length * k) | 0)];
const lokal = (F, x, z) => [(x - F.x) * F.c - (z - F.z) * F.s, (x - F.x) * F.s + (z - F.z) * F.c];
// ---------- Körper ----------
// Kleine Würfel, in denen etwas vom Gebäude steckt, in seinen eigenen Achsen. Dazu die Fenster. Laub und Stoff zählen nicht
const MERK = new WeakMap();
export function koerper(S, P) {
  const i = tasten(S, P);
  let r;
  do r = i.next();
  while (!r.done);
  return r.value;
}
// Auf Vorrat, jedes Bild ein Stück, damit der erste Griff nicht stockt. true: fertig
let lauft = null;
export function vortasten(S, P, ms = 4) {
  const k = schluessel(S, P),
    t0 = performance.now();
  if (MERK.get(S.K[0])?.some((q) => q.key === k)) return true;
  if (lauft?.k !== k) lauft = { k, i: tasten(S, P) };
  let r;
  do r = lauft.i.next();
  while (!r.done && performance.now() - t0 < ms);
  if (r.done) lauft = null;
  return !!r.done;
}
const riesig = (S) => S.b[3] - S.b[0] > 2 * R0 || S.b[5] - S.b[2] > 2 * R0,
  fenster = (S, P) => (riesig(S) ? [Math.round(P[0] / 3) * 3, Math.round(P[1] / 3) * 3] : null),
  schluessel = (S, P) => S.K.map((g) => g.id).join() + '|' + [S.F.x, S.F.y, S.F.z, S.F.r, fenster(S, P)].join();
function* tasten(S, P) {
  const g0 = S.K[0],
    F = S.F,
    gross = riesig(S),
    m = fenster(S, P),
    key = schluessel(S, P);
  let l = MERK.get(g0);
  if (!l) MERK.set(g0, (l = []));
  const alt = l.find((k) => k.key === key);
  if (alt) return alt;
  const b = m ? [m[0] - R0, m[1] - R0, m[0] + R0, m[1] + R0] : [1e9, 1e9, -1e9, -1e9];
  if (!m)
    for (const g of S.K) {
      const Q = g.attributes.position.array,
        A = g.attributes.aP.array;
      for (let v = 0; v < g.userData.n * 4; v++) {
        if (A[v * 4 + 3] >= 8191) continue;
        const q = lokal(F, Q[v * 3], Q[v * 3 + 2]);
        if (q[0] < b[0]) b[0] = q[0];
        if (q[1] < b[1]) b[1] = q[1];
        if (q[0] > b[2]) b[2] = q[0];
        if (q[1] > b[3]) b[3] = q[1];
      }
    }
  const x0 = Math.floor(b[0] / C + 1e-3) - RAND,
    z0 = Math.floor(b[1] / C + 1e-3) - RAND,
    nx = Math.ceil(b[2] / C) + RAND - x0,
    nz = Math.ceil(b[3] / C) + RAND - z0,
    l0 = Math.floor((S.b[1] - F.y) / LH) - 1,
    nl = Math.ceil((S.b[4] - F.y) / LH) + 2 - l0,
    fl = nx * nz,
    B = new Uint8Array(fl * nl),
    fen = new Map();
  for (const g of S.K) {
    const Q = g.attributes.position.array,
      A = g.attributes.aP.array,
      col = g.attributes.color.array,
      bb = g.boundingBox;
    if (m) {
      const c = F.p(m[0], 0, m[1]),
        R = R0 * 1.45;
      if (bb.min.x > c[0] + R || bb.max.x < c[0] - R || bb.min.z > c[2] + R || bb.max.z < c[2] - R) continue;
    }
    const x = [0, 0, 0, 0],
      y = [0, 0, 0, 0],
      z = [0, 0, 0, 0];
    for (let q = 0; q < g.userData.n; q++) {
      if (q % 1500 === 1499) yield;
      const a = A[q * 16 + 3];
      if (a >= 8191) continue;
      for (let i = 0, o = q * 12; i < 4; i++, o += 3) {
        const X = Q[o] - F.x,
          Z = Q[o + 2] - F.z;
        x[i] = (X * F.c - Z * F.s) / C - x0;
        z[i] = (X * F.s + Z * F.c) / C - z0;
        y[i] = (Q[o + 1] - F.y) / LH - l0;
      }
      // Scheiben: ein Fenster je Angelpunkt
      if (a >= 4096 && Math.abs(col[q * 16 + 3]) - 1 > 0.5) {
        const e = [0, 1, 2].map((i) => Q[q * 12 + i] + (A[q * 16 + i] * 16) / 32767),
          k = e.map((v) => v.toFixed(1)).join(),
          w = fen.get(k) || fen.set(k, { p: [], y0: 1e9, y1: -1e9 }).get(k);
        for (let i = 0; i < 4; i++) {
          w.p.push([(x[i] + x0) * C, (z[i] + z0) * C]);
          w.y0 = Math.min(w.y0, (y[i] + l0) * LH);
          w.y1 = Math.max(w.y1, (y[i] + l0) * LH);
        }
      }
      const du = Math.max(Math.abs(x[1] - x[0]) + Math.abs(z[1] - z[0]), Math.abs(y[1] - y[0]) * 2.5, Math.abs(x[2] - x[3]) + Math.abs(z[2] - z[3]), Math.abs(y[2] - y[3]) * 2.5),
        dv = Math.max(Math.abs(x[3] - x[0]) + Math.abs(z[3] - z[0]), Math.abs(y[3] - y[0]) * 2.5, Math.abs(x[2] - x[1]) + Math.abs(z[2] - z[1]), Math.abs(y[2] - y[1]) * 2.5),
        nu = Math.max(1, Math.ceil(du * 1.15)),
        nv = Math.max(1, Math.ceil(dv * 1.15));
      if (m && Math.max(...x) < 0) continue;
      for (let i = 0; i <= nu; i++)
        for (let j = 0; j <= nv; j++) {
          const u = i / nu,
            v = j / nv,
            p = (1 - u) * (1 - v),
            r = u * (1 - v),
            s = u * v,
            t = (1 - u) * v,
            X = Math.floor(x[0] * p + x[1] * r + x[2] * s + x[3] * t),
            Z = Math.floor(z[0] * p + z[1] * r + z[2] * s + z[3] * t),
            Y = Math.floor(y[0] * p + y[1] * r + y[2] * s + y[3] * t);
          if (X >= 0 && Z >= 0 && Y >= 0 && X < nx && Z < nz && Y < nl) B[(Y * nz + Z) * nx + X] = 1;
        }
    }
  }
  const K = { key, B, x0, z0, nx, nz, l0, nl, fl, auf: new Uint8Array(nl), gross, fen: [], S, tuer: [], weg: new Map(), mk: new Map() };
  for (const n of bauten(S.W, S.it)) if (n.out?.door) K.tuer.push(((d, q) => [q[0], S.W.T.h(d[0], d[2]) - F.y, q[1]])(n.out.door, lokal(F, n.out.door[0], n.out.door[2])));
  // liegen zwei Scheiben übereinander oder nebeneinander, ist es ein Fenster
  for (const w of fen.values()) {
    const c = [0, 1].map((i) => w.p.reduce((s, p) => s + p[i], 0) / w.p.length);
    K.fen.push({ c, r: Math.max(...w.p.map((p) => weit(p, c))), y0: w.y0, y1: w.y1 });
  }
  l.push(K);
  if (l.length > 6) l.shift();
  return K;
}
// Schicht y (Höhe über dem Ursprung des Gebäudes) von außen fluten: 2 heißt draußen
function schicht(K, l) {
  const { B, nx, nz, fl } = K;
  if (K.auf[l]) return;
  K.auf[l] = 1;
  const o = l * fl,
    st = new Int32Array(fl);
  let n = 0;
  const rein = (k) => {
    if (B[o + k] === 0) (B[o + k] = 2), (st[n++] = k);
  };
  for (let i = 0; i < nx; i++) rein(i), rein((nz - 1) * nx + i);
  for (let j = 0; j < nz; j++) rein(j * nx), rein(j * nx + nx - 1);
  while (n) {
    const k = st[--n],
      x = k % nx;
    if (x) rein(k - 1);
    if (x < nx - 1) rein(k + 1);
    if (k >= nx) rein(k - nx);
    if (k < fl - nx) rein(k + nx);
  }
}
export function voll(K, x, y, z) {
  const i = Math.floor(x / C) - K.x0,
    j = Math.floor(z / C) - K.z0,
    l = Math.floor(y / LH) - K.l0;
  if (i < 0 || j < 0 || l < 0 || i >= K.nx || j >= K.nz || l >= K.nl) return false;
  if (!K.auf[l]) schicht(K, l);
  return K.B[l * K.fl + j * K.nx + i] !== 2;
}
// ---------- Grundriss ----------
// Quadrat mit Halbmesser r: weit (alle mit etwas in der Nähe) oder eng (nur mit allem in der Nähe)
function dehne(M, nx, nz, r, ziel) {
  const zug = (a, n1, n2, s1, s2) => {
    const o = new Uint8Array(a.length);
    for (let j = 0; j < n2; j++) {
      let k = -1e9;
      for (let i = 0; i < n1; i++) {
        if (a[j * s2 + i * s1] === ziel) k = i;
        if (i - k <= r) o[j * s2 + i * s1] = 1;
      }
      k = 1e9;
      for (let i = n1 - 1; i >= 0; i--) {
        if (a[j * s2 + i * s1] === ziel) k = i;
        if (k - i <= r) o[j * s2 + i * s1] = 1;
      }
    }
    for (let i = 0; i < o.length; i++) o[i] = o[i] ? ziel : 1 - ziel;
    return o;
  };
  return zug(zug(M, nx, nz, 1, nx), nz, nx, nx, 1);
}
const RICHT = [[1, 0], [0, -1], [-1, 0], [0, 1]]; // eins weiter heißt: zur Wand hin abbiegen
// Wo steht zwischen y und y + 2.3 Meter meistens Wand?
function maske(K, y) {
  const { nx, nz } = K,
    M0 = new Uint8Array(nx * nz),
    sch = [];
  for (let h = y + 0.35; h < y + 2.6; h += LH) sch.push(Math.floor(h / LH) - K.l0);
  const Z = new Uint8Array(nx * nz);
  for (const l of sch) {
    if (l < 0 || l >= K.nl) continue;
    schicht(K, l);
    const o = l * K.fl;
    for (let k = 0; k < K.fl; k++) if (K.B[o + k] !== 2) Z[k]++;
  }
  for (let k = 0; k < Z.length; k++) M0[k] = Z[k] > sch.length * 0.45 ? 1 : 0;
  let M = dehne(M0, nx, nz, 4, 1);
  M = dehne(M, nx, nz, 4, 0);
  M = dehne(M, nx, nz, 3, 0);
  M = dehne(M, nx, nz, 3, 1);
  // Fässer, Bänke und Pfosten sind keine Wand
  const st = [];
  for (let k = 0; k < M.length; k++) {
    if (M[k] !== 1) continue;
    const l = [k];
    M[k] = 3;
    for (let i = 0; i < l.length; i++) for (const d of [1, -1, nx, -nx]) if (M[l[i] + d] === 1) (M[l[i] + d] = 3), l.push(l[i] + d);
    st.push(l);
  }
  for (const l of st) for (const k of l) M[k] = l.length > 160 ? 1 : 0;
  return M;
}
// Umriss in der Höhe y bis y + 2.3 um den Körper herum, der p am nächsten liegt. Liefert die Kantenpunkte, das Gebäude links hinten
function umriss(K, p, n, y) {
  const { nx, nz, x0, z0 } = K,
    y1 = Math.round(y / LH) * LH; // dieselbe Schicht für jeden Fuß auf derselben Höhe
  let M = K.mk.get(y1);
  if (!M) K.mk.set(y1, (M = maske(K, y1)));
  const V = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz && M[j * nx + i] === 1;
  // nächste Kante, die ungefähr nach n schaut
  let best = null,
    bd = 1.6;
  const pi = p[0] / C - x0,
    pj = p[1] / C - z0;
  for (let j = Math.max(1, Math.floor(pj - 16)); j < Math.min(nz - 1, pj + 17); j++)
    for (let i = Math.max(1, Math.floor(pi - 16)); i < Math.min(nx - 1, pi + 17); i++) {
      if (!V(i, j)) continue;
      for (let d = 0; d < 4; d++) {
        const s = RICHT[(d + 1) & 3],
          a = [-s[0], -s[1]];
        if (dot(a, n) < 0.3 || V(i + a[0], j + a[1])) continue;
        const e = hyp(i + 0.5 + a[0] / 2 - pi, j + 0.5 + a[1] / 2 - pj) * C;
        if (e < bd - 1e-6) {
          bd = e;
          // Anfang der Kante, wenn man in Richtung d läuft
          best = [i + 0.5 + a[0] / 2 - RICHT[d][0] / 2, j + 0.5 + a[1] / 2 - RICHT[d][1] / 2, d];
        }
      }
    }
  if (!best) return null;
  const l = [];
  let [i, j, d] = best;
  for (let k = 0; k < 6000; k++) {
    l.push([(i + x0) * C, (j + z0) * C]);
    i += RICHT[d][0];
    j += RICHT[d][1];
    if (i === best[0] && j === best[1]) return l;
    const s = RICHT[(d + 1) & 3],
      h = RICHT[d],
      A = V(i + (h[0] + s[0] > 0 ? 0 : -1), j + (h[1] + s[1] > 0 ? 0 : -1)),
      E = V(i + (h[0] - s[0] > 0 ? 0 : -1), j + (h[1] - s[1] > 0 ? 0 : -1));
    if (!A) d = (d + 1) & 3;
    else if (E) d = (d + 3) & 3;
  }
  return null;
}
// Vieleck aus den Kantenpunkten (Douglas-Peucker im Kreis)
function vieleck(l, tol, von = -1, bis = -1) {
  const n = l.length,
    da = new Set();
  let a = 0,
    b = 0;
  for (let i = 0; i < n; i++) if (weit(l[i], l[0]) > weit(l[a], l[0]) + 1e-6) a = i;
  for (let i = 0; i < n; i++) if (weit(l[i], l[a]) > weit(l[b], l[a]) + 1e-6) b = i;
  const teil = (p, q) => {
    const m = (q - p + n) % n,
      A = l[p],
      B = l[q],
      L = weit(A, B) || 1e-9;
    let w = tol,
      k = -1;
    for (let i = 1; i < m; i++) {
      const X = l[(p + i) % n],
        e = Math.abs(kreuz([B[0] - A[0], B[1] - A[1]], [X[0] - A[0], X[1] - A[1]])) / L;
      if (e > w) (w = e), (k = (p + i) % n);
    }
    if (k < 0) return;
    da.add(k);
    teil(p, k);
    teil(k, q);
  };
  if (von >= 0) {
    teil(von, bis);
    return [...da].sort((x, y) => ((x - von + n) % n) - ((y - von + n) % n));
  }
  da.add(a).add(b);
  teil(a, b);
  teil(b, a);
  return [...da].sort((x, y) => x - y);
}
// Ausgleichsgerade der Punkte: {o, u}
function gerade(l) {
  const c = [0, 1].map((i) => l.reduce((s, p) => s + p[i], 0) / l.length);
  let [a, b, d] = [0, 0, 0];
  for (const p of l) {
    const [x, y] = [p[0] - c[0], p[1] - c[1]];
    a += x * x;
    b += x * y;
    d += y * y;
  }
  const t = Math.atan2(2 * b, a - d) / 2,
    u = [Math.cos(t), Math.sin(t)],
    r = [l.at(-1)[0] - l[0][0], l.at(-1)[1] - l[0][1]];
  // fast alle Wände stehen quer oder längs im Haus, dann zählt jeder kleine Fehler
  for (const i of [0, 1]) if (Math.abs(u[i]) < 0.13) (u[i] = 0), (u[1 - i] = Math.sign(u[1 - i]));
  return { o: c, u: dot(u, r) < 0 ? [-u[0], -u[1]] : u };
}
const nach = (u) => [-u[1], u[0]]; // nach außen, wenn man mit dem Umriss läuft
const schnitt = (a, b) => {
  const D = kreuz(a.u, b.u);
  if (Math.abs(D) < 0.05) return null;
  return add(a.o, a.u, kreuz([b.o[0] - a.o[0], b.o[1] - a.o[1]], b.u) / D);
};
// Kreis durch die Punkte
function kreis(l) {
  let [sx, sy, sxx, syy, sxy, sxz, syz, sz] = [0, 0, 0, 0, 0, 0, 0, 0];
  const n = l.length,
    c = [0, 1].map((i) => l.reduce((s, p) => s + p[i], 0) / n);
  for (const p of l) {
    const x = p[0] - c[0],
      y = p[1] - c[1],
      z = x * x + y * y;
    sx += x;
    sy += y;
    sxx += x * x;
    syy += y * y;
    sxy += x * y;
    sxz += x * z;
    syz += y * z;
    sz += z;
  }
  const D = 2 * (sxx * syy - sxy * sxy);
  if (Math.abs(D) < 1e-6) return null;
  const a = (sxz * syy - syz * sxy) / D,
    b = (syz * sxx - sxz * sxy) / D;
  return { c: [c[0] + a, c[1] + b], R: Math.sqrt(sz / n + a * a + b * b) };
}
// Wände rund um den Fuß: im Umlauf eine Liste aus { u, n, o, L } gerade und { c, R, a0, a1 } rund. a: Winkel, wächst mit dem Umlauf
function waende(K, p, n, y) {
  const S = K.S,
    F = S.F,
    l = umriss(K, p, n, y);
  if (!l || l.length < 24) return null;
  const N = l.length,
    wand = (a, b) => {
      const
      m = (b - a + N) % N || N,
        q = [];
    for (let k = 0; k <= m; k++) q.push(l[(a + k) % N]);
    const k = m > 7 ? 2 : 0,
      e = gerade(q.slice(k, q.length - k));
    return { ...e, n: nach(e.u), L: weit(l[a], l[b]), q, a, b };
    },
    kanten = (E) => E.map((a, i) => wand(a, E[(i + 1) % E.length])),
    W = kanten(vieleck(l, 0.125));
  // rund? Folgen von Kanten, die sich sanft weiterdrehen
  const dreh = (a, b) => Math.asin(clamp(-kreuz(a.u, b.u), -1, 1)) * (dot(a.u, b.u) < 0 ? 9 : 1),
    sanft = (i) => ((d) => d > 0.1 && d < 0.95)(dreh(W[i], W[(i + 1) % W.length])),
    rund = W.map((w) => {
      if (w.L > 3.4 || w.L < 0.3) return 0;
      const m = add(w.q[w.q.length >> 1], w.n, 0.02),
        P = F.p(m[0], y + 1.2, m[1]),
        r = rundung(S, P, hin(F, [w.n[0], 0, w.n[1]]));
      return r ? r.R : 0;
    });
  const O = [];
  let i0 = W.findIndex((_, i) => !sanft((i - 1 + W.length) % W.length));
  const ganz = i0 < 0;
  if (ganz) i0 = 0;
  for (let i = 0; i < W.length; ) {
    let j = i;
    while (j + 1 < W.length && sanft((i0 + j) % W.length)) j++;
    const T = W.slice(0, 0);
    for (let k = i; k <= j; k++) T.push(W[(i0 + k) % W.length]);
    const R = T.map((_, k) => rund[(i0 + i + k) % W.length]).filter(Boolean);
    let gut = false;
    if (T.length > 2 && R.length >= T.length * 0.45) {
      const k = kreis(T.flatMap((w) => w.q)),
        rm = mitte(R);
      if (k && k.R > 0.8 && k.R < 10 && Math.abs(k.R - rm) < rm * 0.4) {
        const w = (q) => Math.atan2(q[0] - k.c[0], q[1] - k.c[1]),
          a0 = w(T[0].q[0]);
        let a1 = w(T.at(-1).q.at(-1));
        while (a1 <= a0 + 0.3) a1 += TAU;
        const voll = ganz || a1 - a0 > 5; // nur die Haustür unterbricht den Kreis
        O.push({ rund: 1, c: k.c, R: k.R, a0, a1: voll ? a0 + TAU : a1, ganz: voll, L: k.R * (voll ? TAU : a1 - a0) });
        if (voll) return [O.at(-1)];
        gut = true;
      }
    }
    if (!gut) O.push(...T);
    i = j + 1;
  }
  // Zwischen den Rundungen gröber: Türnischen, Balken und Vorkragung machen keine Ecke
  if (!O.some((w) => w.rund)) O.splice(0, O.length, ...kanten(vieleck(l, 0.29)));
  else
    for (let i = 0; i < O.length; i++) {
      if (O[i].rund) continue;
      let j = i;
      while (j + 1 < O.length && !O[j + 1].rund) j++;
      const E = [O[i].a, ...vieleck(l, 0.29, O[i].a, O[j].b), O[j].b],
        neu = E.slice(1).map((b, k) => wand(E[k], b));
      O.splice(i, j - i + 1, ...neu);
      i += neu.length - 1;
    }
  // fast gleiche Richtung: eine Wand. Kleine Schrägen dazwischen verschwinden
  for (let again = true; again && O.length > 2; ) {
    again = false;
    for (let i = 0; i < O.length; i++) {
      const a = O[i],
        b = O[(i + 1) % O.length],
        c = O[(i + 2) % O.length];
      if (a.rund || b.rund) continue;
      if (dot(a.u, b.u) > 0.988 && Math.abs(dot([b.o[0] - a.o[0], b.o[1] - a.o[1]], a.n)) < 0.4) {
        const g = a.L > b.L ? a : b;
        O[i] = { ...g, L: a.L + b.L, q: [...a.q, ...b.q] };
        O.splice((i + 1) % O.length, 1);
        again = true;
        break;
      }
      // ein kleiner Absatz in der Wand, etwa ein Pfeiler
      if (b.L < 0.42 && !c.rund && c !== a) {
        const e = dot(a.u, c.u) > 0.988 ? null : schnitt(a, c);
        if (dot(a.u, c.u) > 0.988) {
          const vorn = dot([c.o[0] - a.o[0], c.o[1] - a.o[1]], a.n) > 0 ? c : a,
            g = Math.min(a.L, c.L) > 1.4 ? vorn : a.L > c.L ? a : c;
          O[i] = { ...g, L: a.L + b.L + c.L, q: [...a.q, ...b.q, ...c.q] };
          O.splice((i + 1) % O.length, 1);
          O.splice(O.indexOf(c), 1);
          again = true;
          break;
        }
        if (e && weit(e, b.q[0]) < 0.8) {
          O.splice((i + 1) % O.length, 1);
          again = true;
          break;
        }
      }
    }
  }
  return O;
}
// ---------- Weg ----------
// Genaue Lage der Wand: Strahlen gegen das fertige Modell
function genau(S, w, a, b, y0, y1) {
  const F = S.F,
    l = [],
    ab = 1.1;
  const st = Math.max(0.3, (b - a) / 9);
  for (let s = a + 0.15; s <= b - 0.1; s += st)
    for (let y = y0; y <= y1; y += Math.max(0.4, (y1 - y0) / 8)) {
      let o, n;
      if (w.rund) {
        const t = s / w.R;
        n = [Math.sin(t), Math.cos(t)];
        o = add(w.c, n, w.R + ab);
      } else {
        n = w.n;
        o = add(add(w.o, w.u, s), n, ab);
      }
      const d = hin(F, [-n[0], 0, -n[1]]),
        h = strahl(S, F.p(o[0], y, o[1]), d, ab + 0.7);
      if (h && h.t > 0.5) l.push(ab - h.t);
    }
  return l.length > 3 ? clamp(mitte(l, 0.7), -0.5, 0.45) : 0;
}
// Baut aus dem Umlauf die Kette von Wandstücken ab dem Fuß in Richtung r, bis len Meter Wand beisammen sind
function kette(S, O, p, n, r, y0, y1) {
  const len = 60;
  // Wand unter dem Fuß
  let best = null;
  O.forEach((w, i) => {
    let d, s, m;
    if (w.rund) {
      const a = Math.atan2(p[0] - w.c[0], p[1] - w.c[1]);
      let t = a;
      while (t < w.a0) t += TAU;
      while (t > w.a0 + TAU) t -= TAU;
      if (!w.ganz && t > w.a1) t = t - w.a1 < w.a0 + TAU - t ? w.a1 : w.a0;
      s = t * w.R;
      m = [Math.sin(t), Math.cos(t)];
      d = weit(p, add(w.c, m, w.R));
    } else {
      const e = [p[0] - w.o[0], p[1] - w.o[1]],
        [q0, q1] = [w.q[0], w.q.at(-1)].map((q) => dot([q[0] - w.o[0], q[1] - w.o[1]], w.u));
      s = clamp(dot(e, w.u), q0, q1);
      m = w.n;
      d = weit(p, add(w.o, w.u, s));
    }
    if (dot(m, n) < 0.4) return;
    if (!best || d < best.d - 1e-6) best = { d, i, s };
  });
  if (!best || best.d > 1.2) return null;
  // in Laufrichtung: r > 0 mit dem Umlauf, sonst dagegen
  const N = O.length,
    T = [],
    lauf = (w) => (w.rund ? w : { ...w, lu: r > 0 ? w.u : [-w.u[0], -w.u[1]] });
  let i = best.i,
    sum = 0,
    w = lauf(O[i]),
    von = null;
  for (let k = 0; k < 40 && sum < len; k++) {
    const nx = O[(i + r + N) % N],
      allein = N === 1;
    if (w.rund) {
      const a = k ? (r > 0 ? w.a0 : w.a1) : best.s / w.R,
        e = w.ganz || allein ? a + (r * (len - sum)) / w.R : r > 0 ? w.a1 : w.a0,
        L = Math.abs(e - a) * w.R;
      T.push({ rund: 1, c: w.c, R: w.R, a, r, L, ende: !(w.ganz || allein) });
      sum += L;
      if (w.ganz || allein) break;
    } else {
      const A = von || add(w.o, w.u, best.s),
        q = r > 0 ? w.q.at(-1) : w.q[0];
      let B = null;
      if (!nx.rund) B = schnitt(w, nx);
      B ??= add(w.o, w.u, dot([q[0] - w.o[0], q[1] - w.o[1]], w.u));
      T.push({ o: A, u: w.lu, n: w.n, L: dot([B[0] - A[0], B[1] - A[1]], w.lu), w });
      sum += Math.max(0, T.at(-1).L);
      von = B;
    }
    i = (i + r + N) % N;
    if (O[i].rund) von = null;
    else if (w.rund) von = r > 0 ? O[i].q[0] : O[i].q.at(-1);
    w = lauf(O[i]);
  }
  // Wände genau nachmessen, jede einmal, und Ecken neu schneiden
  const war = new Map();
  for (const t of T) {
    if (t.L < 0.3) continue;
    const w = t.rund ? t.c : t.w;
    if (!war.has(w)) war.set(w, t.rund ? genau(S, t, t.a * t.R, t.a * t.R + Math.min(t.L, TAU * t.R), y0, y1) : genau(S, t, 0, t.L, y0, y1));
    if (t.rund) t.R += war.get(w);
    else t.o = add(t.o, t.n, war.get(w));
  }
  return ecken(T);
}
// Gerade Nachbarn treffen sich am Schnitt ihrer Wände
function ecken(T) {
  for (let k = 0; k < T.length - 1; k++) {
    const [a, b] = [T[k], T[k + 1]];
    if (a.rund || b.rund) continue;
    const c = schnitt(a, b);
    if (!c) continue;
    a.L = dot([c[0] - a.o[0], c[1] - a.o[1]], a.u);
    const e = add(b.o, b.u, b.L);
    b.o = c;
    b.L = dot([e[0] - c[0], e[1] - c[1]], b.u);
  }
  return T;
}
// Aus Wandstücken Laufstücke mit der Breite B: l gerade, k Ecke, b Bogen. q: Meter auf der Mitte, s: Meter an der Wand
export function stuecke(T0, B, mehr = null) {
  const T = mehr?.size ? ecken(T0.map((t, i) => ((d) => (!d ? { ...t } : t.rund ? { ...t, R: t.R + d } : { ...t, o: add(t.o, t.n, d) }))(mehr.get(i)))) : T0;
  const P = [];
  let s = 0,
    q = 0,
    weg = 0, // so viel nimmt die letzte Innenecke vom Anfang
    nr = 0;
  const rein = (e, ls, lq) => {
    P.push({ ...e, s, q, ls, lq, i: nr });
    s += ls;
    q += lq;
  };
  for (let i = 0; i < T.length; i++) {
    const t = T[i],
      nx = T[i + 1];
    nr = i;
    if (t.rund) {
      rein({ k: 'b', c: t.c, R: t.R, a: t.a, r: t.r }, t.L, (t.L * (t.R + B / 2)) / t.R);
      if (nx) P.push({ k: 'halt', s, q, ls: 0, lq: 0 });
      if (nx) return P; // Turm an der Mauer: hier hört die Treppe auf
      continue;
    }
    let ecke = null,
      cut = 0;
    if (nx && !nx.rund) {
      const co = clamp(dot(t.n, nx.n), -1, 1),
        th = Math.acos(co),
        aussen = dot(nx.u, t.n) < 0,
        tan = Math.tan(th / 2);
      if (th > 2.4) return P.push({ k: 'halt', s, q, ls: 0, lq: 0 }), P;
      cut = aussen ? 0 : B * tan;
      ecke = { k: 'k', C: nx.o, n1: t.n, n2: nx.n, u1: t.u, u2: nx.u, aussen, th, tan, eben: !aussen || th > 0.95, ls: aussen ? 0 : 2 * cut, lq: aussen ? Math.max(0.15, th > 0.95 ? B * tan : B * tan) : Math.max(0.2, B * tan) };
    }
    const L = t.L - weg - cut;
    if (L < 0.02 && (weg || cut) && L < -0.02) return P.push({ k: 'halt', s, q, ls: 0, lq: 0 }), P;
    if (L > 0.02) rein({ k: 'l', o: add(t.o, t.u, weg), u: t.u, n: t.n }, L, L);
    weg = cut;
    if (ecke) rein(ecke, ecke.ls, ecke.lq);
    else if (nx) return P.push({ k: 'halt', s, q, ls: 0, lq: 0 }), P;
  }
  return P;
}
// Punkt des Laufstücks e, t Meter auf der Mitte, o Meter von der Wand
export function stelle(e, t, o) {
  if (e.k === 'l') return { p: add(add(e.o, e.u, t), e.n, o), n: e.n, u: e.u };
  if (e.k === 'b') {
    const a = e.a + (e.r * t * e.ls) / e.lq / e.R,
      n = [Math.sin(a), Math.cos(a)];
    return { p: add(e.c, n, e.R + o), n, u: [n[1] * e.r, -n[0] * e.r] };
  }
  return null;
}
// Wandmeter s -> Laufmeter
const zuLauf = (P, s) => {
  for (const e of P) if (e.k !== 'halt' && e.ls > 0 && s <= e.s + e.ls + 1e-6) return e.q + ((s - e.s) * e.lq) / e.ls;
  const e = P.at(-1);
  return e.q + e.lq;
};
const zuWand = (P, q) => {
  for (const e of P) if (q <= e.q + e.lq + 1e-6) return e.s + (e.lq ? ((q - e.q) * e.ls) / e.lq : 0);
  const e = P.at(-1);
  return e.s + e.ls;
};
// ---------- Stufen ----------
// Ein Tritt: in: Punkte an der Wand entlang, aus: Punkte außen, beide in Laufrichtung. y: Oberseite
const tritt = (e, t0, t1, B, y, eben) => {
  const a = stelle(e, t0, 0),
    b = stelle(e, t1, 0),
    c = stelle(e, t0, B),
    d = stelle(e, t1, B);
  return { in: [a.p, b.p], aus: [c.p, d.p], n0: a.n, n1: b.n, y, eben, q0: e.q + t0, q1: e.q + t1, e };
};
// Ecke in m Tritte teilen: Fächer um die Wandecke
function eckTritte(e, B, m, y) {
  const A1 = e.aussen ? add(e.C, e.n1, B) : add(add(e.C, e.u1, -B * e.tan), e.n1, B),
    M = e.aussen ? add(add(e.C, e.n1, B), e.u1, B * e.tan) : A1,
    A2 = e.aussen ? add(e.C, e.n2, B) : A1,
    I1 = e.aussen ? e.C : add(e.C, e.u1, -B * e.tan),
    I2 = e.aussen ? e.C : add(e.C, e.u2, B * e.tan),
    o = { n0: e.n1, n1: e.n2, e, ecke: 1 };
  if (e.eben) return [{ ...o, in: e.aussen ? [e.C] : [I1, e.C, I2], aus: e.aussen ? [A1, M, A2] : [A1], y: y(0), eben: 1, q0: e.q, q1: e.q + e.lq }];
  const L = B * e.tan,
    at = (t) => (t <= 0.5 ? add(A1, e.u1, 2 * t * L) : add(M, e.u2, (2 * t - 1) * L)),
    l = [];
  for (let i = 0; i < m; i++) {
    const [a, b] = [i / m, (i + 1) / m],
      n = (t) => ((v) => ((d) => [v[0] / d, v[1] / d])(hyp(...v)))([lerp(e.n1[0], e.n2[0], t), lerp(e.n1[1], e.n2[1], t)]);
    l.push({ ...o, n0: n(a), n1: n(b), in: [e.C], aus: a < 0.499 && b > 0.501 ? [at(a), M, at(b)] : [at(a), at(b)], y: y(i), q0: e.q + a * e.lq, q1: e.q + b * e.lq });
  }
  return l;
}
// Verteilt die Stufen. t: Auftritt, frei: Laufmeter ohne Stufen am Anfang. Liefert { T: Tritte, y: erreichte Höhe }
function verteile(P, Q, B, y0, h, u, t) {
  const auf = P.filter((e) => e.k !== 'halt' && e.q < Q - 1e-6),
    q0 = u ? ABSATZ / 2 : 0,
    qe = Q - ABSATZ / 2,
    n0 = Math.max(1, Math.round((h - y0) / STUFE)),
    I = [];
  // Stücke, auf denen es steigt
  for (const e of auf) {
    if (e.k === 'k') {
      if (!e.eben && e.q + e.lq <= qe + 1e-6 && e.q >= q0 - 1e-6) I.push({ e, a: 0, b: e.lq, max: Math.max(1, Math.round(e.lq / 0.25)), ecke: 1 });
      continue;
    }
    const a = Math.max(0, q0 - e.q),
      b = Math.min(e.lq, qe - e.q);
    if (b - a > AUFTRITT) I.push({ e, a, b, max: Math.floor((b - a) / AUFTRITT + 1e-6) });
  }
  const platz = I.reduce((s, i) => s + i.max, 0);
  if (!platz) return null;
  const n = Math.min(n0, platz),
    hs = n < n0 ? STUFE : (h - y0) / n;
  // Ecken nehmen ihre Zahl, der Rest geht der Reihe nach mit gleichem Auftritt
  const lang = I.reduce((s, i) => s + (i.ecke ? 0 : i.b - i.a), 0),
    eck = I.reduce((s, i) => s + (i.ecke ? i.max : 0), 0),
    voll = lang / Math.max(1, n - eck);
  let tr = t ? Math.min(t, voll) : voll > LANG ? 0.31 : voll,
    rest = n;
  tr = Math.max(tr, AUFTRITT);
  for (const i of I) {
    i.n = i.ecke ? Math.min(rest, i.max) : Math.min(rest, i.max, Math.max(0, Math.round((i.b - i.a) / tr)));
    rest -= i.n;
  }
  // was durch Runden übrig ist, von hinten her unterbringen
  for (let k = I.length - 1; rest > 0 && k >= 0; k--) {
    const d = Math.min(rest, I[k].max - I[k].n);
    I[k].n += d;
    rest -= d;
  }
  const T = [];
  let y = y0,
    z = 0;
  const boden = (e, a, b) => {
    if (b - a < 0.03) return;
    const m = e.k === 'b' ? Math.ceil((b - a) / 0.42) : 1;
    for (let i = 0; i < m; i++) T.push(tritt(e, lerp(a, b, i / m), lerp(a, b, (i + 1) / m), B, y, 1));
  };
  for (const e of auf) {
    if (e.k === 'k') {
      const i = I.find((i) => i.e === e);
      if (!i || !i.n) {
        const y1 = y;
        T.push(...eckTritte({ ...e, eben: e.eben }, B, 1, () => y1).map((t) => ({ ...t, eben: 1 })));
      } else {
        const y1 = y;
        T.push(...eckTritte(e, B, i.n, (k) => y1 + (k + 1) * hs));
        y = y1 + i.n * hs;
        z += i.n;
      }
      continue;
    }
    const i = I.find((i) => i.e === e),
      end = Math.min(e.lq, Q - e.q);
    let a = 0;
    if (i?.n) {
      boden(e, 0, i.a);
      // gleicher Auftritt; bleibt nur wenig übrig, werden die Stufen etwas länger
      const L = i.b - i.a,
        w = L / i.n < tr * 1.22 ? L / i.n : tr;
      for (let k = 0; k < i.n; k++) {
        y += hs;
        z++;
        T.push(tritt(e, i.a + k * w, i.a + (k + 1) * w, B, y, 0));
      }
      a = i.a + i.n * w;
    }
    boden(e, a, end);
  }
  return { T, y, hs, n: z, tr };
}
const punkte = (t, B) => {
  const l = [];
  for (const k of [0.38, 0.65, 0.96])
    for (const w of [0.1, 0.5, 0.9]) {
      const f = (L) => {
          if (L.length < 2) return L[0];
          const x = w * (L.length - 1),
            i = Math.min(L.length - 2, Math.floor(x));
          return [lerp(L[i][0], L[i + 1][0], x - i), lerp(L[i][1], L[i + 1][1], x - i)];
        },
        a = f(t.in),
        b = f(t.aus);
      l.push([lerp(a[0], b[0], k), lerp(a[1], b[1], k)]);
    }
  return l;
};
const HOCH = [0.35, 0.75, 1.2, 1.6, 1.9];
// Erste Stelle, an der die Treppe nicht frei steht, und wie viele Fenster sie quert
function pruefe(K, V, B, y0, o) {
  let fenster = 0,
    raus = false;
  const F = K.S.F,
    H = (p) => K.S.W.T.h(...((q) => [q[0], q[2]])(F.p(p[0], 0, p[1]))) - F.y;
  for (const t of V.T) {
    const P = o.milde ? punkte(t, B).filter((_, i) => i === 1 || i === 4) : punkte(t, B),
      A = P.at(-2) ?? P[0],
      g = Math.max(H(P[1]), H(A)),
      gl = F.y + H(A);
    if (gl < WL + 0.05 && !o.wasser) return { q: t.q0, warum: 'wasser' };
    if (t.y > g + 0.02) raus = true;
    else if (raus && g > t.y + 0.12) return { q: t.q0, warum: 'hang' };
    if (t.y > g - 0.05)
      for (const p of P)
        for (const h of HOCH)
          if (voll(K, p[0], t.y + h, p[1])) {
            const v = ((a, b) => ((d) => [a[0] / d, a[1] / d])(hyp(...a) || 1))([t.n0[0] + t.n1[0], t.n0[1] + t.n1[1]]);
            for (let d = 0.1; d < 0.75; d += 0.1) if (P.every((e) => HOCH.every((k) => !voll(K, e[0] + v[0] * d, t.y + k, e[1] + v[1] * d)))) return { q: t.q0, warum: 'eng', mehr: d, i: t.e.i, ecke: t.ecke };
            return { q: t.q0, warum: h > 1.3 ? 'traufe' : 'weg', wo: [...p, t.y, h].map((v) => +v.toFixed(1)) };
          }
    if (o.nachbar)
      for (const p of [A, P[1]]) {
        const w = F.p(p[0], 0, p[1]);
        if (o.nachbar(w[0], w[2])) return { q: t.q0, warum: 'nachbar' };
      }
    // hinter der Stufe muss Wand sein
    if (t.y > g + 0.3 && !t.ecke) {
      const c = t.in[t.in.length >> 1],
        n = t.ecke ? ((v) => ((d) => [v[0] / d, v[1] / d])(hyp(...v) || 1))([t.n0[0] + t.n1[0], t.n0[1] + t.n1[1]]) : t.n0;
      let da = false;
      for (const d of [0.12, 0.3, 0.5, 0.7, 0.9, 1.1]) if (voll(K, c[0] - n[0] * d, t.y + 0.05, c[1] - n[1] * d)) da = true;
      if (!da) return { q: t.q0, warum: 'wand' };
    }
    // nicht vor der Haustür durch
    for (const d of K.tuer) if (t.y < d[1] + 2.35 && hyp(A[0] - d[0], A[1] - d[2]) < 0.9) return { q: t.q0, warum: 'tuer' };
    for (const w of K.fen) {
      if (t.y < w.y0 || t.y - 0.4 > w.y1) continue;
      const a = t.in[0],
        b = t.in.at(-1);
      if (hyp((a[0] + b[0]) / 2 - w.c[0], (a[1] + b[1]) / 2 - w.c[1]) < w.r + weit(a, b) / 2 && Math.abs(dot([w.c[0] - a[0], w.c[1] - a[1]], t.n0)) < 1.1) fenster += Math.max(0.15, t.q1 - t.q0);
    }
  }
  return { q: Infinity, fenster };
}
// Ein Versuch mit fester Länge und Höhe. Steht etwas nur wenig vor (Vorkragung, Läden), rückt die Treppe dort von der Wand ab
function versuch(K, T, B, s, y0, h, u, o) {
  let best = null;
  for (const t of [0, 0.25, 0.28, 0.34]) {
    const mehr = new Map();
    let P, Q, V, r;
    for (let k = 0; k < 7; k++) {
      P = stuecke(T, B, mehr);
      Q = zuLauf(P, s);
      V = verteile(P, Q, B, y0, h, u, t);
      r = V && pruefe(K, V, B, y0, o);
      if (!r?.mehr) break;
      let geht = false;
      for (const i of r.ecke ? [r.i, r.i + 1] : [r.i]) {
        const d = (mehr.get(i) || 0) + r.mehr + 0.02;
        if (d <= 0.7) mehr.set(i, d), (geht = true);
      }
      if (!geht) break;
    }
    if (!V) return best;
    // eine gleichmäßige Treppe ist die schönste, für ein freies Fenster darf sie steiler sein und oben ein Gang werden
    const w = r.q < Infinity ? 1e6 - r.q : (r.fenster || 0) + (h - V.y) * 2 + (t ? 0.45 + (0.34 - t) : 0);
    if (!best || w < best.w - 1e-6) best = { V, r, w, Q, s, P };
    if ((!t && w < 0.3) || r.q < 1) break;
  }
  return best;
}
// Der ganze Zug zu einem Eintrag z. o: { nachbar(x, z), such: darf kürzen }. Liefert null oder den Plan mit den erreichten Zahlen
export function plan(S, z, o = {}) {
  if (!S.K.length || !z.p || !z.n) return null;
  if (!S.K.length || ![z.w, z.h].every(Number.isFinite)) return null;
  const F = S.F,
    r = z.w < 0 ? -1 : 1,
    len = clamp(Math.abs(z.w), 0, 60),
    B = 1.05 * clamp(z.g || 1, 0.8, 1.35),
    p = [z.p[0], z.p[2]],
    nl = hyp(z.n[0], z.n[2]) || 1,
    n = [z.n[0] / nl, z.n[2] / nl];
  let y0 = z.p[1];
  const w0 = F.p(p[0] + n[0] * B * 0.6, 0, p[1] + n[1] * B * 0.6);
  if (!z.u) {
    // der Fuß steht auf dem Boden, wie er heute ist
    const e = S.W.T.h(w0[0], w0[2]) - F.y;
    if (w0 && e + F.y < WL + 0.05) return { nein: 'wasser' };
    y0 = e;
  }
  const h = Math.max(z.h, y0 + 0.4),
    K = koerper(S, p),
    kk = [p[0].toFixed(3), p[1].toFixed(3), n[0].toFixed(2), n[1].toFixed(2), y0.toFixed(2)].join();
  if (!K.weg.has(kk)) {
    if (K.weg.size > 40) K.weg.clear();
    K.weg.set(kk, { wa: waende(K, p, n, y0), wt: {} });
  }
  const W = K.weg.get(kk);
  if (!W.wa) return { nein: 'wand' };
  const zieh = (r) => (W.wt[r] ??= kette(S, W.wa, p, n, r, F.y + y0 + 0.4, F.y + y0 + 2.6) || 1);
  Object.assign(o, { K, y0, kette: (r) => ((T) => (T === 1 ? null : T))(zieh(r)) });
  const T = zieh(r);
  if (T === 1) return { nein: 'wand' };
  const P = stuecke(T, B),
    halt = P.find((e) => e.k === 'halt'),
    ende = halt ? halt.s : P.reduce((s, e) => s + e.ls, 0),
    // der obere Absatz steht ganz vor einer Wand: von Ecken fernbleiben
    passt = (s) => {
      for (const e of P) {
        if (e.k !== 'l' && e.k !== 'b') continue;
        const a = e.s + ABSATZ / 2 - (e.s ? 0.12 : 0),
          b = Math.min(e.s + e.ls, ende) - ABSATZ / 2;
        if (s < e.s + e.ls + 1e-6 || e.s + e.ls >= ende - 1e-6) {
          if (b > a) return s < a && e.s > 0 && s < e.s ? vor(e) : clamp(s, Math.min(a, b), b);
          if (s <= e.s + e.ls) return vor(e);
        }
      }
      return null;
    },
    vor = (e) => {
      for (let i = P.indexOf(e) - 1; i >= 0; i--) if ((P[i].k === 'l' || P[i].k === 'b') && P[i].ls > ABSATZ) return P[i].s + P[i].ls - ABSATZ / 2;
      return null;
    };
  let best = null;
  const min = (z.u ? ABSATZ : ABSATZ / 2) + AUFTRITT * 3;
  // erst niedriger, dann kürzer: gleich bis vor das, was im Weg steht
  for (let L = len, k = 0; L > min - 0.3 && k < 24; k++) {
    const s = passt(L);
    if (s === null || s < min || (best && len - s >= best.k)) break;
    let weiter = 0;
    for (let dh = 0; h - dh > y0 + 0.55; dh += 0.25) {
      const kost = len - s + dh * 2.5;
      if (best && kost >= best.k) break;
      const e = versuch(K, T, B, s, y0, h - dh, !!z.u, o);
      if (e?.r.q === Infinity) {
        best = { ...e, k: kost, s, h: h - dh };
        break;
      }
      if (!e) break;
      (o.w ??= {})[e.r.warum] = 1;
      o.log?.push([s.toFixed(1), (h - dh).toFixed(1), e.r.warum, e.r.q.toFixed(1), JSON.stringify(e.r.wo)].join(' '));
      weiter = Math.max(weiter, zuWand(e.P, e.r.q) - ABSATZ / 2);
      if (!['traufe', 'eng', 'wand', 'weg'].includes(e.r.warum) || e.r.q < 0.8) break; // tiefer hilft nicht
    }
    L = Math.min(L - 0.3, s - 0.3, best ? L : weiter);
  }
  if (!best) return { nein: Object.keys(o.w || {})[0] || 'kurz' };
  const { V, s } = best;
  return { P: best.P, Q: best.Q, T: V.T, y0, y: V.y, hs: V.hs, B, w: r * s, r, u: !!z.u, F, K, fenster: best.r.fenster, wand: T };
}
export { verteile, lokal, zuWand, add, dot as dot2, weit, V2, Frame, boden };
// Punkte entlang der Wände ab dem Fuß nach links und rechts, für die Bedienung: [{ s, p: [x, z], n }] im Abstand von 20 cm
export function linie(S, z) {
  const m = {};
  plan(S, { ...z, w: 0, h: z.p[1] + 1, g: 1 }, m); // tastet den Grundriss, falls es noch keinen gibt
  const K = m.K,
    l = [];
  if (!K) return l;
  for (const r of [-1, 1]) {
    const T = m.kette(r);
    if (!T) continue;
    const P = stuecke(T, 1.05);
    for (const e of P) {
      if (e.k === 'halt') break;
      if (e.k === 'k') continue;
      const n = Math.max(1, Math.round(e.ls / 0.2));
      for (let i = 0; i <= n; i++) {
        const q = stelle(e, (i / n) * e.lq, 0);
        l.push({ s: r * (e.s + (i / n) * e.ls), p: q.p, n: q.n, e, r });
      }
    }
  }
  return l;
}
// Stehen im Bereich der oberen Tür Fenster? Meter Überdeckung
export function vorFenster(K, q, y) {
  let m = 0;
  for (const w of K.fen) {
    const d = [w.c[0] - q.p[0], w.c[1] - q.p[1]],
      u = Math.abs(dot(d, [q.n[1], -q.n[0]])),
      v = Math.min(w.y1, y + 2.15) - Math.max(w.y0, y);
    if (Math.abs(dot(d, q.n)) < 0.9 && v > 0) m += Math.max(0, w.r + 0.68 - u) * Math.min(1, v);
  }
  return m;
}
