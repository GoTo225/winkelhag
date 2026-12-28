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
// frei: [u0, u1, v0, v1] so viel Platz braucht der Rahmen, was dort angebracht ist, kommt weg
export function schneide(g, r, P, w0, w1, frei, { durch = false, weg = new Uint8Array(g.n), neu = new G(1) } = {}) {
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
  for (let q = 0, e; q < n; q = e) {
    const x = A[q * 16],
      y = A[q * 16 + 1],
      z = A[q * 16 + 2],
      kw = A[q * 16 + 3];
    for (e = q + 1; e < n && A[e * 16 + 3] === kw && A[e * 16] === x && A[e * 16 + 1] === y && A[e * 16 + 2] === z; ) e++;
    let [p0, p1, q0, q1, o0, o1] = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    // grob: der Angelpunkt sagt, ob es sich lohnt
    const dx = x - fx,
      dz = z - fz,
      cu = dx * c - dz * s;
    if (cu > u1 + 14 || cu < u0 - 14) continue;
    for (let i = q; i < e; i++) {
      if (weg[i]) continue;
      lokal(i);
      for (let j = 0; j < 12; j += 3) {
        if (U[j] < p0) p0 = U[j];
        if (U[j] > p1) p1 = U[j];
        if (U[j + 1] < q0) q0 = U[j + 1];
        if (U[j + 1] > q1) q1 = U[j + 1];
        if (U[j + 2] < o0) o0 = U[j + 2];
        if (U[j + 2] > o1) o1 = U[j + 2];
      }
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
      lokal(i);
      const l0 = Math.min(U[0], U[3], U[6], U[9]),
        l1 = Math.max(U[0], U[3], U[6], U[9]);
      if (l0 > u1 - 1e-4 || l1 < u0 + 1e-4) continue;
      const h0 = Math.min(U[1], U[4], U[7], U[10]),
        h1 = Math.max(U[1], U[4], U[7], U[10]);
      if (h0 > v1 - 1e-4 || h1 < v0 + 1e-4) continue;
      const t0 = Math.min(U[2], U[5], U[8], U[11]),
        t1 = Math.max(U[2], U[5], U[8], U[11]);
      if (t0 > w1 || t1 < w0) continue;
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
  const n = g.n;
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
