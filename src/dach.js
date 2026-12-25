// Form eines Dachs: durchhängender First, sanft gewellte Flächen, Knick über der Traufe, First aus der Mitte gerückt.
// parts.js baut danach die Ziegel, join.js schneidet Nachbarn daran, site.js stellt den Dachstuhl darunter.
import { rng, clamp } from './util.js';
// W, H, X: halbe Breite, Höhe, halbe Länge samt Überstand. t läuft von der Traufe (0) zum First (1), zz von -1 bis 1 quer über das Dach
export function dachform({ W, H, X, ov = 0.45, sag = 0, wob = 0, kick = 0, dz = 0, seed = 1 }) {
  const q = rng(seed, 39),
    k = q.r(0.72, 1.4),
    a = [q() * 6, q() * 6, q() * 6, q() * 6, q() * 6],
    [w1, w2, w3] = [q.r(0.75, 1.15), q.r(0.8, 1.35), q.r(0.7, 1.2)],
    T0 = 0.42,
    A = wob * clamp(X / 2.6, 0.2, 1) * clamp(W / 1.8, 0.2, 1),
    t1 = (ov + 0.2) / W,
    // Alles, was nur von x abhängt, liegt als Tabelle bereit: Durchhang, First, Fläche und Traufe je Seite
    N = 40,
    T = new Float64Array((N + 2) * 6);
  for (let i = 0; i <= N + 1; i++) {
    const x = ((2 * i) / N - 1) * X;
    T.set([
      -sag * Math.sin(Math.PI * Math.min(1, i / N) ** k),
      0.5 * A * Math.sin(x * w1 + a[0]),
      2.48 * A * Math.sin(x * w2 + a[1]),
      2.48 * A * Math.sin(x * w2 + a[2]),
      0.34 * A * Math.sin(x * w3 + a[3]),
      0.34 * A * Math.sin(x * w3 + a[4]),
    ], i * 6);
  }
  // Höhe, um die das Dach an dieser Stelle von der glatten Form abweicht
  const dy = (x, t, zz) => {
    const p = clamp((x / X + 1) * 0.5) * N,
      j = p | 0,
      f = p - j,
      o = j * 6,
      u = t < 0 ? 0 : t > 1 ? 1 : t,
      b = zz > 0.999 ? 1 : zz < -0.999 ? 0 : (zz + 1) / 2,
      v = (i) => T[o + i] + (T[o + i + 6] - T[o + i]) * f;
    let y = 0.4 * A;
    if (t > t1) y += (v(0) * (u - t1)) / (1 - t1);
    if (A) {
      y += u * v(1);
      if (b > 0) y += b * (1 - u) * (u * v(2) + v(4));
      if (b < 1) y += (1 - b) * (1 - u) * (u * v(3) + v(5));
    }
    if (kick && t < T0) y += kick * ((T0 - (t < -0.05 ? -0.05 : t)) / T0) ** 2;
    return y;
  };
  return {
    W, H, X, A, sag, kick, dz, dy,
    // Quermaß z -> [t, Seite] und zurück
    tz: (z) => (z > dz ? [(W - z) / (W - dz), 1] : [(W + z) / (W + dz), -1]),
    z: (t, s) => s * W * (1 - t) + dz * t,
  };
}
