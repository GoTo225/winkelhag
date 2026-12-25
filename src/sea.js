// Das Meer: eine gezogene Küste, dahinter Wasser bis zum Horizont.
// Ein Feld F hält den Abstand zur Küste in Metern (im Wasser positiv). Gelände, Fernsicht, Wald und Wasser lesen daraus.
import * as T from 'three';
import { U, WL } from './shade.js';
import { clamp, lerp, smooth, hyp, fbm, noise, sample } from './util.js';
export const FN = 160, // Punkte je Seite
  FW = 460; // so breit wie die Karte der Baumkronen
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
  const l = sample(it.pts, 2.5).map((p) => [p.x, p.z]),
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
// Abstandsfeld neu rechnen, items = alle Meere
export function field(items) {
  sea.on = items.length > 0;
  sea.nr++;
  F.fill(-999);
  for (const it of items) {
    const P = poly(it),
      n = P.length,
      last = n - 3; // die drei letzten Kanten liegen draußen im Meer
    for (let j = 0; j < FN; j++)
      for (let i = 0; i < FN; i++) {
        const x = ((i + 0.5) / FN - 0.5) * FW,
          z = ((j + 0.5) / FN - 0.5) * FW;
        let d = 1e9,
          w = false;
        for (let k = 0, p = P[n - 1]; k < n; p = P[k++]) {
          const q = P[k];
          if (q[1] > z !== p[1] > z && x < ((p[0] - q[0]) * (z - q[1])) / (p[1] - q[1]) + q[0]) w = !w;
          if (!k || k > last) continue;
          const ex = q[0] - p[0],
            ez = q[1] - p[1],
            t = clamp(((x - p[0]) * ex + (z - p[1]) * ez) / (ex * ex + ez * ez || 1)),
            dx = x - p[0] - ex * t,
            dz = z - p[1] - ez * t,
            e = dx * dx + dz * dz;
          if (e < d) d = e;
        }
        // draußen wird die Küste von selbst buchtig
        const r = hyp(x, z),
          wob = (noise(x * 0.07 + it.seed, z * 0.07) - 0.5) * 3 + (fbm(x * 0.016 + it.seed, z * 0.016) - 0.45) * 70 * smooth(62, 150, r),
          v = (w ? 1 : -1) * Math.sqrt(d) + wob,
          a = j * FN + i;
        if (v > F[a]) {
          F[a] = v;
          C[a] = clamp((it.st || 0) * 1.25 + (noise(x * 0.045 + it.seed * 1.7, z * 0.045) - 0.5) * 1.5 * (it.st > 0.05 ? 1 : 0.5) - 0.12);
        }
      }
  }
  for (let a = 0; a < F.length; a++) {
    D[a * 2] = T.DataUtils.toHalfFloat(clamp(F[a], -500, 500));
    D[a * 2 + 1] = T.DataUtils.toHalfFloat(C[a]);
  }
  tex.needsUpdate = true;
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
