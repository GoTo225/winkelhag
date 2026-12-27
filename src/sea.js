// Das Meer: eine gezogene Küste, dahinter Wasser bis zum Horizont.
// Ein Feld F hält den Abstand zur Küste in Metern (im Wasser positiv). Gelände, Fernsicht, Wald und Wasser lesen daraus.
import * as T from '../vendor/three.webgpu.js';
import { U, WL } from './shade.js';
import { MEHR, SIZE, STUFE, WEIT } from './mass.js';
import { chaikin, clamp, lerp, smooth, hyp, fbm, noise, sample } from './util.js';
export const FN = Math.round((160 * WEIT) / 460), // Punkte je Seite
  FW = WEIT; // so breit wie die Karte der Baumkronen
const F = new Float32Array(FN * FN).fill(-999),
  C = new Float32Array(FN * FN), // Steilküste 0..1
  D = new Uint16Array(FN * FN * 2);
export const sea = { on: false, nr: 0 };
const tex = new T.DataTexture(D, FN, FN, T.RGFormat, T.HalfFloatType);
tex.minFilter = tex.magFilter = T.LinearFilter;
U.uSee.value = tex;
// ohne Meer ist die Küste überall weit weg
for (let a = 0; a < D.length; a += 2) D[a] = T.DataUtils.toHalfFloat(-500);
tex.needsUpdate = true;
const at = (A, x, z) => {
  const u = clamp((x / FW + 0.5) * FN - 0.5, 0, FN - 1.001),
    v = clamp((z / FW + 0.5) * FN - 0.5, 0, FN - 1.001),
    i = u | 0,
    j = v | 0,
    f = u - i,
    a = j * FN + i;
  return lerp(lerp(A[a], A[a + 1], f), lerp(A[a + FN], A[a + FN + 1], f), v - j);
};
export const seaAt = (x, z) => (sea.on ? at(F, x, z) : -999);
// Küstenlinie mit Strahlen bis weit hinaus, als Vieleck auf der Seeseite geschlossen
const poly = (it) => {
  // Große Karten: nur runden, nicht neu abtasten. So bleibt beim Ziehen eines Punkts der Rest der Küste genau gleich
  const l = STUFE && !it.pts.some((p) => p[2]) ? chaikin(it.pts).map((p) => [p[0], p[1]]) : sample(it.pts, 2.5).map((p) => [p.x, p.z]),
    a = l[0],
    b = l.at(-1),
    q = (p, o) => {
      const d = hyp(p[0] - o[0], p[1] - o[1]) || 1;
      return [(p[0] - o[0]) / d, (p[1] - o[1]) / d];
    },
    c = q(b, a), // Sehne: die Enden laufen in ihrer Richtung weiter und kreuzen sich nie
    n = [-c[1] * it.s, c[0] * it.s],
    R = 900;
  return [
    [a[0] - c[0] * R + n[0] * R * 0.12, a[1] - c[1] * R + n[1] * R * 0.12],
    ...l,
    [b[0] + c[0] * R + n[0] * R * 0.12, b[1] + c[1] * R + n[1] * R * 0.12],
    [b[0] + (c[0] + n[0] * 2) * R, b[1] + (c[1] + n[1] * 2) * R],
    [a[0] + (n[0] * 2 - c[0]) * R, a[1] + (n[1] * 2 - c[1]) * R],
  ];
};
// Buchten und Klippen je Meer, bleiben beim Ziehen gleich: [Versatz der Küste, Zufall der Steilküste]
let RAU = new Map();
const rau = (seed) => {
  const W = new Float64Array(FN * FN),
    K = new Float64Array(FN * FN);
  for (let j = 0, a = 0; j < FN; j++)
    for (let i = 0; i < FN; i++, a++) {
      const x = ((i + 0.5) / FN - 0.5) * FW,
        z = ((j + 0.5) / FN - 0.5) * FW,
        g = smooth(62 + MEHR, 150 + MEHR, hyp(x, z)); // draußen wird die Küste von selbst buchtig
      W[a] = (noise(x * 0.07 + seed, z * 0.07) - 0.5) * 3 + (g ? (fbm(x * 0.016 + seed, z * 0.016) - 0.45) * 70 * g : 0);
      K[a] = noise(x * 0.045 + seed * 1.7, z * 0.045);
    }
  return [W, K];
};
// Abstandsfeld neu rechnen, items = alle Meere. Liefert auf großen Karten den Bereich [x0, z0, x1, z1], in dem sich Boden ändert
export function field(items) {
  const F0 = STUFE && F.slice(),
    C0 = STUFE && C.slice();
  sea.on = items.length > 0;
  sea.nr++;
  F.fill(-999);
  RAU = new Map(items.map((it) => [it.seed, RAU.get(it.seed) || rau(it.seed)]));
  for (const it of items) {
    const [wob, kl] = RAU.get(it.seed);
    const P = poly(it),
      n = P.length,
      last = n - 3, // die drei letzten Kanten liegen draußen im Meer
      // Kanten zu acht in einem Kreis: liegt der weiter weg als die bisher nächste Kante, zählt keine davon
      kreis = [];
    for (let k = 1; k <= last; k += 8) {
      const e = Math.min(last, k + 7),
        l = P.slice(k - 1, e + 1),
        x = l.reduce((s, p) => s + p[0], 0) / l.length,
        z = l.reduce((s, p) => s + p[1], 0) / l.length;
      kreis.push([x, z, Math.max(...l.map((p) => hyp(p[0] - x, p[1] - z))) + 0.001, k, e]);
    }
    let nah = 1, // die nächste Kante des vorigen Punkts ist meist auch hier die nächste
      x,
      z,
      d;
    const kante = (k) => {
      const p = P[k - 1],
        q = P[k],
        ex = q[0] - p[0],
        ez = q[1] - p[1],
        t = clamp(((x - p[0]) * ex + (z - p[1]) * ez) / (ex * ex + ez * ez || 1)),
        dx = x - p[0] - ex * t,
        dz = z - p[1] - ez * t,
        e = dx * dx + dz * dz;
      if (e < d) {
        d = e;
        nah = k;
      }
    };
    for (let j = 0; j < FN; j++) {
      const quer = []; // hier kreuzt das Vieleck die Zeile
      z = ((j + 0.5) / FN - 0.5) * FW;
      for (let k = 0, p = P[n - 1]; k < n; p = P[k++]) {
        const q = P[k];
        if (q[1] > z !== p[1] > z) quer.push(((p[0] - q[0]) * (z - q[1])) / (p[1] - q[1]) + q[0]);
      }
      for (let i = 0; i < FN; i++) {
        let w = false;
        x = ((i + 0.5) / FN - 0.5) * FW;
        d = 1e9;
        for (const c of quer) if (x < c) w = !w;
        kante(nah);
        for (const c of kreis) {
          const m = Math.sqrt(d) + c[2] + 0.001;
          if ((x - c[0]) ** 2 + (z - c[1]) ** 2 <= m * m) for (let k = c[3]; k <= c[4]; k++) kante(k);
        }
        const a = j * FN + i,
          v = (w ? 1 : -1) * Math.sqrt(d) + wob[a];
        if (v > F[a]) {
          F[a] = v;
          C[a] = clamp((it.st || 0) * 1.25 + (kl[a] - 0.5) * 1.5 * (it.st > 0.05 ? 1 : 0.5) - 0.12);
        }
      }
    }
  }
  for (let a = 0; a < F.length; a++) {
    D[a * 2] = T.DataUtils.toHalfFloat(clamp(F[a], -500, 500));
    D[a * 2 + 1] = T.DataUtils.toHalfFloat(C[a]);
  }
  tex.needsUpdate = true;
  if (!STUFE) return null;
  // nur bis 34 m landeinwärts formt das Meer den Boden, siehe shore
  const B = [FN, FN, -1, -1];
  for (let j = 0, a = 0; j < FN; j++)
    for (let i = 0; i < FN; i++, a++)
      if ((F[a] !== F0[a] || C[a] !== C0[a]) && Math.max(F[a], F0[a]) > -45) {
        B[0] = Math.min(B[0], i);
        B[1] = Math.min(B[1], j);
        B[2] = Math.max(B[2], i);
        B[3] = Math.max(B[3], j);
      }
  if (B[2] < 0) return null;
  const m = (i, d, r) => clamp(((i + 0.5 + d) / FN - 0.5) * FW, -r, r);
  return [m(B[0], -1, SIZE / 2), m(B[1], -1, SIZE / 2), m(B[2], 1, SIZE / 2), m(B[3], 1, SIZE / 2)];
}
// Höhe am Meer: g ist die Wiese ohne Meer
export function shore(g, x, z) {
  const d = at(F, x, z);
  if (d < -34) return g;
  const c = at(C, x, z);
  if (d >= 0) {
    // erst flach zum Waten, dann tief; vor den Klippen gleich tief
    const y = WL - (1 - Math.exp(-d / lerp(8, 2.2, c))) * 2.5;
    return Math.min(y, WL - 0.02) + (noise(x * 0.12, z * 0.12) - 0.5) * 0.25 * clamp(d * 0.3);
  }
  const b = -d,
    n = noise(x * 0.35, z * 0.35),
    top = Math.max(g, WL + 1) + c * 3.6 * smooth(34, 7, b) * (0.75 + 0.5 * n),
    // Strand: breit und flach, dahinter eine kleine Düne
    y = WL + 0.055 * b + 0.0075 * b * b + 0.5 * smooth(6, 10, b) * smooth(17, 11, b) * n,
    flat = lerp(Math.min(y, g + 2), g, smooth(9, 24, b)),
    edge = 0.5 + n * 1.3,
    steil = lerp(WL + 0.12 * b, top, smooth(edge, edge + 2.4, b));
  return lerp(flat, steil, smooth(0.12, 0.5, c));
}
// Auf welcher Seite liegt das Meer? Dort, wo weniger steht: weg von den Häusern oder von der Kartenmitte
export function side(pts, own) {
  const a = pts[0],
    b = pts.at(-1),
    f = (x, z) => Math.sign((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]));
  let s = 0;
  for (const o of own) s += f(o[0], o[1]);
  s = s || f(0, 0) || 1;
  return -Math.sign(s);
}
