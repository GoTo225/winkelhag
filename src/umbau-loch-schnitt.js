// Öffnungen, der Schnitt: ein gerades Stück Raum (Umriss in der Wand mal Tiefe) wird aus dem fertigen Modell gestanzt.
// Jedes Viereck, das hineinreicht, wird am Umriss geteilt, egal wie schräg es liegt. Reststücke behalten Angelpunkt, Farbe
// und Werkstoff, damit beim Umbau nur Neues aufspringt (fresh in world.js) und nichts anders aussieht als vorher.
import { G, M } from './geo.js';
const W5 = [12, 16, 6, 1, 1];
// Rahmen einer Öffnung: u quer, v hoch, w nach außen. st: Steigung des Bodens nach außen, der ganze Raum ist um sie geschert
export const raum = (f, st = 0) => ({
  f,
  st,
  hin(x, y, z) {
    const a = x - f.x,
      b = z - f.z,
      w = a * f.s + b * f.c;
    return [a * f.c - b * f.s, y - f.y - st * w, w];
  },
  at: (u, v, w) => f.p(u, v + st * w, w),
});
// Wo liegt jedes Viereck im Raum r? L: je Viereck [u0, u1, v0, v1, w0, w1], K: Körper als [Anfang, Ende] (gleicher
// Angelpunkt), B: dasselbe wie L je Körper. Einmal gerechnet, dann kosten Schneiden und Zumauern nur noch das, was nah ist.
// fach: eigener Speicher, damit zwei Lagen nebeneinander gelten. nah: Körper, die überhaupt in Frage kommen (flaechen())
const FACH = [],
  mi = Math.min,
  ma = Math.max;
export function koerper(g) {
  const n = g.n,
    A = g.D[1],
    K = new Uint32Array(n * 2);
  let m = 0;
  for (let q = 0, a = 0; q < n; q++, a += 16)
    if (!q || A[a] !== A[a - 16] || A[a + 1] !== A[a - 15] || A[a + 2] !== A[a - 14] || A[a + 3] !== A[a - 13]) {
      if (q) K[m * 2 - 1] = q;
      K[m++ * 2] = q;
    }
  if (m) K[m * 2 - 1] = n;
  return { K, m };
}
export function lage(g, r, fach = 0, nah = null) {
  const n = g.n,
    { K, m } = nah || koerper(g),
    P = g.D[0],
    { c, s, x: fx, y: fy, z: fz } = r.f,
    { st } = r;
  let F = FACH[fach];
  if (!F || F.n < n) {
    const n1 = Math.ceil(n * 1.3);
    F = FACH[fach] = { n: n1, L: new Float32Array(n1 * 6), B: new Float32Array(n1 * 6), K: null, m: 0 };
  }
  const { L, B } = F;
  F.K = K;
  F.m = m;
  for (let k = 0, o = 0; k < m; k++, o += 6) {
    let b0 = 1e9,
      b1 = -1e9,
      b2 = 1e9,
      b3 = -1e9,
      b4 = 1e9,
      b5 = -1e9;
    for (let q = K[k * 2], e = K[k * 2 + 1], i = q * 12, l = q * 6; q < e; q++, i += 12, l += 6) {
      const x0 = P[i] - fx,
        x1 = P[i + 3] - fx,
        x2 = P[i + 6] - fx,
        x3 = P[i + 9] - fx,
        z0 = P[i + 2] - fz,
        z1 = P[i + 5] - fz,
        z2 = P[i + 8] - fz,
        z3 = P[i + 11] - fz,
        u0 = x0 * c - z0 * s,
        u1 = x1 * c - z1 * s,
        u2 = x2 * c - z2 * s,
        u3 = x3 * c - z3 * s,
        w0 = x0 * s + z0 * c,
        w1 = x1 * s + z1 * c,
        w2 = x2 * s + z2 * c,
        w3 = x3 * s + z3 * c,
        v0 = P[i + 1] - fy - st * w0,
        v1 = P[i + 4] - fy - st * w1,
        v2 = P[i + 7] - fy - st * w2,
        v3 = P[i + 10] - fy - st * w3,
        a0 = mi(mi(u0, u1), mi(u2, u3)),
        a1 = ma(ma(u0, u1), ma(u2, u3)),
        a2 = mi(mi(v0, v1), mi(v2, v3)),
        a3 = ma(ma(v0, v1), ma(v2, v3)),
        a4 = mi(mi(w0, w1), mi(w2, w3)),
        a5 = ma(ma(w0, w1), ma(w2, w3));
      L[l] = a0;
      L[l + 1] = a1;
      L[l + 2] = a2;
      L[l + 3] = a3;
      L[l + 4] = a4;
      L[l + 5] = a5;
      b0 = mi(b0, a0);
      b1 = ma(b1, a1);
      b2 = mi(b2, a2);
      b3 = ma(b3, a3);
      b4 = mi(b4, a4);
      b5 = ma(b5, a5);
    }
    B[o] = b0;
    B[o + 1] = b1;
    B[o + 2] = b2;
    B[o + 3] = b3;
    B[o + 4] = b4;
    B[o + 5] = b5;
  }
  return F;
}
// Kasten um die Vierecke q bis e einer Lage
export function kasten(L, q, e, k = [0, 0, 0, 0, 0, 0]) {
  k[0] = k[2] = k[4] = 1e9;
  k[1] = k[3] = k[5] = -1e9;
  for (let i = q * 6; i < e * 6; i += 6)
    for (let j = 0; j < 6; j += 2) {
      if (L[i + j] < k[j]) k[j] = L[i + j];
      if (L[i + j + 1] > k[j + 1]) k[j + 1] = L[i + j + 1];
    }
  return k;
}
// Vieleck aus Ecken [u, v, w, x, y, z, Angelpunkt mit Art] an a * u + b * v + c * w = d teilen. Liefert [davor (kleiner), dahinter]
function teile(l, a, b, c, d) {
  const v = [],
    h = [];
  for (let i = 0; i < l.length; i++) {
    const p = l[i],
      q = l[(i + 1) % l.length],
      s = a * p[0] + b * p[1] + c * p[2] - d,
      t = a * q[0] + b * q[1] + c * q[2] - d;
    if (s <= 0) v.push(p);
    if (s >= 0) h.push(p);
    if ((s < 0 && t > 0) || (s > 0 && t < 0)) {
      const k = s / (s - t),
        m = p.map((x, j) => x + (q[j] - x) * k);
      v.push(m);
      h.push(m);
    }
  }
  return [v.length > 2 ? v : null, h.length > 2 ? h : null];
}
// Fläche eines Vielecks im Raum, doppelt gezählt. Splitter fallen weg
function gross(l) {
  let x = 0,
    y = 0,
    z = 0;
  const [, , , ax, ay, az] = l[0];
  for (let i = 1; i < l.length - 1; i++) {
    const p = l[i],
      q = l[i + 1],
      a = p[3] - ax,
      b = p[4] - ay,
      c = p[5] - az,
      d = q[3] - ax,
      e = q[4] - ay,
      f = q[5] - az;
    x += b * f - c * e;
    y += c * d - a * f;
    z += a * e - b * d;
  }
  return x * x + y * y + z * z;
}
// Rohes Viereck anhängen: Werte der Vorlage q aus D0, Ecken aus l
export function haenge(g, D0, q, l, mk) {
  if (g.n >= g.D[3].length)
    g.D = g.D.map((o) => {
      const n = new o.constructor(o.length * 2);
      n.set(o);
      return n;
    });
  const i = g.n++,
    [P, A, N, S, W] = g.D;
  for (let j = 0; j < 4; j++) {
    const e = l[j];
    P[i * 12 + j * 3] = e[3];
    P[i * 12 + j * 3 + 1] = e[4];
    P[i * 12 + j * 3 + 2] = e[5];
    for (let k = 0; k < 4; k++) A[i * 16 + j * 4 + k] = e[6 + k];
  }
  for (let k = 0; k < 6; k++) N[i * 6 + k] = D0[2][q * 6 + k];
  S[i] = D0[3][q];
  W[i] = mk;
}
// Gemaltes, das nur ganz einen Sinn hat: Ornamente, Friese, Läden, Zahlen, gestickte Wappen
const ganz = (m) => (m >= M.zier && m < M.verband) || (m >= M.fries && m < M.schuppe) || m >= 1024;
// Schneidet aus g. r = raum(), P: gewölbter Umriss [[u, v], ...] gegen den Uhrzeigersinn, innen bis w0, außen bis w1.
// durch: bis dorthin (w) reicht ein Durchgang, auch dahinter wird abgeräumt. weg: Uint8Array je Viereck, neu: G für Reststücke.
// wo: lage(g, r), wenn es sie schon gibt
// frei: [u0, u1, v0, v1] so viel Platz braucht der Rahmen, was dort angebracht ist, kommt weg
export function schneide(g, r, P, w0, w1, frei, { durch = false, weg = new Uint8Array(g.n), neu = new G(1), wo = lage(g, r, 2) } = {}) {
  const D = g.D,
    [Q, A, N, S, W] = D,
    n = g.n,
    { f, st } = r,
    { c, s, x: fx, y: fy, z: fz } = f,
    K = P.map((p, i) => {
      const q = P[(i + 1) % P.length],
        a = q[1] - p[1],
        b = p[0] - q[0],
        l = Math.hypot(a, b) || 1;
      return [a / l, b / l, 0, (a * p[0] + b * p[1]) / l]; // innen: kleiner
    });
  // erst die senkrechten und waagerechten Kanten, das gibt große ruhige Reststücke
  const E = [...K.filter((k) => Math.abs(k[0]) > 0.999), [0, 0, 1, w1], [0, 0, -1, -w0], ...K.filter((k) => Math.abs(k[0]) <= 0.999 && Math.abs(k[1]) > 0.999), ...K.filter((k) => Math.abs(k[0]) <= 0.999 && Math.abs(k[1]) <= 0.999)],
    us = P.map((p) => p[0]),
    vs = P.map((p) => p[1]),
    [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)],
    [a0, a1, b0, b1] = frei,
    drin = (u, v, m) => K.every((k) => k[0] * u + k[1] * v < k[3] + m),
    vorn = 1.35, // so weit davor wird abgeräumt
    hint = durch ? w0 - 0.9 : w0,
    U = new Float32Array(12);
  let zahl = 0;
  const lokal = (q) => {
    for (let j = 0; j < 4; j++) {
      const x = Q[q * 12 + j * 3] - fx,
        z = Q[q * 12 + j * 3 + 2] - fz,
        w = x * s + z * c;
      U[j * 3] = x * c - z * s;
      U[j * 3 + 1] = Q[q * 12 + j * 3 + 1] - fy - st * w;
      U[j * 3 + 2] = w;
    }
  };
  // Teile eines Körpers liegen hintereinander und haben denselben Angelpunkt
  const { L, B, K: KA, m: mz } = wo,
    kn = [0, 0, 0, 0, 0, 0];
  for (let j = 0; j < mz; j++) {
    const o = j * 6;
    if (B[o] > a1 || B[o + 1] < a0 || B[o + 2] > b1 || B[o + 3] < b0 || B[o + 4] > vorn || B[o + 5] < hint) continue;
    const q = KA[j * 2],
      e = KA[j * 2 + 1],
      kw = A[q * 16 + 3],
      cu = (A[q * 16] - fx) * c - (A[q * 16 + 2] - fz) * s;
    if (cu > u1 + 14 || cu < u0 - 14) continue;
    let [p0, p1, q0, q1, o0, o1] = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    for (let i = q; i < e; i++) {
      if (weg[i]) continue;
      kasten(L, i, i + 1, kn);
      if (kn[0] < p0) p0 = kn[0];
      if (kn[1] > p1) p1 = kn[1];
      if (kn[2] < q0) q0 = kn[2];
      if (kn[3] > q1) q1 = kn[3];
      if (kn[4] < o0) o0 = kn[4];
      if (kn[5] > o1) o1 = kn[5];
    }
    if (p0 > a1 || p1 < a0 || q0 > b1 || q1 < b0 || o0 > vorn || o1 < hint) continue;
    const k = Math.floor(kw),
      ph = (S[q] >> 3) & 3,
      mu = (p0 + p1) / 2,
      mv = (q0 + q1) / 2,
      mw = (o0 + o1) / 2,
      R = Math.max(p1 - p0, q1 - q0, o1 - o0),
      kante = mw > -0.45 || (durch && mw < w0 + 0.9), // vor einer Wand, nicht mitten im Haus
      klein = k > 0 || ph === 1 || ph === 2,
      davor = (o0 > 0.16 && mw > 0.2) || (durch && o1 < w0 + 0.3);
    // Kleinkram, Fenster, Laub und alles, was davor steht oder hängt: ganz oder gar nicht
    if ((klein && R < 2.6) || (davor && R < 1.7) || (k > 1 && R < 1.2)) {
      const nah = kante && mu > a0 && mu < a1 && mv > b0 && mv < b1 && !(ph === 0 && k === 0 && !drin(mu, mv, 0.05));
      if (nah || drin(mu, mv, 0)) {
        if (mw > w0 - (durch ? 1.3 : 0) && mw < vorn) {
          weg.fill(1, q, e);
          zahl++;
          continue;
        }
      }
    }
    if (o0 > w1 || o1 < w0 || p0 > u1 || p1 < u0 || q0 > v1 || q1 < v0) continue;
    for (let i = q; i < e; i++) {
      if (weg[i]) continue;
      const o = i * 6;
      if (L[o] > u1 - 1e-4 || L[o + 1] < u0 + 1e-4 || L[o + 2] > v1 - 1e-4 || L[o + 3] < v0 + 1e-4 || L[o + 4] > w1 || L[o + 5] < w0) continue;
      lokal(i);
      let l = [];
      for (let j = 0; j < 4; j++) l.push([U[j * 3], U[j * 3 + 1], U[j * 3 + 2], Q[i * 12 + j * 3], Q[i * 12 + j * 3 + 1], Q[i * 12 + j * 3 + 2], A[i * 16 + j * 4], A[i * 16 + j * 4 + 1], A[i * 16 + j * 4 + 2], A[i * 16 + j * 4 + 3]]);
      const rest = [];
      let ab = false;
      for (const [a, b, d, m] of E) {
        const [innen, aussen] = teile(l, a, b, d, m);
        if (aussen) rest.push(aussen);
        if (!innen) {
          ab = true; // liegt ganz außerhalb
          break;
        }
        l = innen;
      }
      if (ab || gross(l) < 1e-9) continue;
      weg[i] = 1;
      zahl++;
      const mk = W[i] & 255;
      if (ganz(W[i])) continue;
      // Werkstoffe mit gemalter Kante ringsum bekämen an jedem Schnitt eine neue
      const neuMk = mk === M.box ? 0 : mk === M.feld || mk === M.feld + 1 ? M.putz : W[i];
      for (const o of rest) {
        if (gross(o) < 1e-7) continue;
        for (let j = 1; j < o.length - 1; j += 2) haenge(neu, D, i, [o[0], o[j], o[j + 1], o[j + 2] || o[j + 1]], neuMk);
      }
    }
  }
  return { weg, neu, zahl };
}
// Weggeschnittenes aus g nehmen und Neues anhängen
export function fuege(g, weg, ...neu) {
  let k = 0;
  const n = g.n,
    tr = g.out?.treppe; // Bereich von Vierecken, rückt mit
  if (tr) {
    let a = 0,
      e = 0;
    for (let q = 0; q < tr[1]; q++) if (!weg[q]) q < tr[0] ? (a++, e++) : e++;
    g.out.treppe = e > a ? [a, e, ...tr.slice(2)] : null;
  }
  for (let q = 0; q < n; ) {
    if (weg[q]) {
      q++;
      continue;
    }
    let e = q + 1;
    while (e < n && !weg[e]) e++;
    if (k !== q) g.D.forEach((o, i) => o.copyWithin(k * W5[i], q * W5[i], e * W5[i]));
    k += e - q;
    q = e;
  }
  g.n = k;
  for (const o of neu) if (o.n) g.add(o);
}
