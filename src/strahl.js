// Strahl gegen ein Modell aus Vierecken. three prüft jedes Dreieck einzeln, das kostet bei einem Haus mehrere Millisekunden.
// Benachbarte Vierecke liegen hintereinander: je 32 bekommen einmal einen Kasten, und nur getroffene Kästen werden geprüft.
import * as T from '../vendor/three.webgpu.js';
const STK = 32,
  I = new T.Matrix4(),
  O = new T.Vector3(),
  D = new T.Vector3();
const kaesten = (g, P, n) => {
  const K = new Float32Array(Math.ceil(n / STK) * 6);
  for (let k = 0, a = 0; a < n * 12; k += 6) {
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (const e = Math.min(n * 12, a + STK * 12); a < e; a += 3) {
      const x = P[a], y = P[a + 1], z = P[a + 2];
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
    K.set([x0, y0, z0, x1, y1, z1], k);
  }
  return (g.userData.kasten = { K, P });
};
// Abstand zum ersten Treffer näher als bis, sonst null. undefined: kein Modell aus Vierecken, dann muss three selbst ran
export function strahl(ray, m, bis = Infinity) {
  const g = m.geometry,
    P = g.attributes.position?.array,
    n = g.userData.n;
  if (m.isInstancedMesh || !n || !P || P.length < n * 12 || g.index?.count !== n * 6) return undefined;
  let q = g.userData.kasten;
  if (q?.P !== P) q = kaesten(g, P, n);
  const { K } = q;
  // in den Raum des Modells, ohne die Richtung zu kürzen: der Abstand bleibt der in der Welt
  I.copy(m.matrixWorld).invert();
  O.copy(ray.origin).applyMatrix4(I);
  D.copy(ray.origin).add(ray.direction).applyMatrix4(I).sub(O);
  const ox = O.x, oy = O.y, oz = O.z,
    dx = D.x, dy = D.y, dz = D.z,
    ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12);
  let best = bis;
  for (let k = 0; k < K.length; k += 6) {
    const a = (K[k] - ox) * ix, b = (K[k + 3] - ox) * ix,
      c = (K[k + 1] - oy) * iy, d = (K[k + 4] - oy) * iy,
      e = (K[k + 2] - oz) * iz, f = (K[k + 5] - oz) * iz,
      von = Math.max(Math.min(a, b), Math.min(c, d), Math.min(e, f)) - 1e-3,
      nach = Math.min(Math.max(a, b), Math.max(c, d), Math.max(e, f)) + 1e-3;
    if (nach < 0 || von > nach || von > best) continue;
    for (let v = (k / 6) * STK * 12, z = Math.min(n * 12, v + STK * 12); v < z; v += 12) {
      const ax = P[v], ay = P[v + 1], az = P[v + 2],
        sx = ox - ax, sy = oy - ay, sz = oz - az;
      // zwei Dreiecke: Ecken 0 1 2 und 0 2 3
      for (let h = 3; h < 9; h += 3) {
        const e1x = P[v + h] - ax, e1y = P[v + h + 1] - ay, e1z = P[v + h + 2] - az,
          e2x = P[v + h + 3] - ax, e2y = P[v + h + 4] - ay, e2z = P[v + h + 5] - az,
          px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x,
          det = e1x * px + e1y * py + e1z * pz;
        if (!det) continue;
        const r = 1 / det,
          u = (sx * px + sy * py + sz * pz) * r;
        if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x,
          w = (dx * qx + dy * qy + dz * qz) * r;
        if (w < 0 || u + w > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * r;
        if (t > 0 && t < best) best = t;
      }
    }
  }
  return best < bis ? best : null;
}
