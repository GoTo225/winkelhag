// Bewegte Figuren: alle Leute, Tiere und Wagen stecken in einer einzigen Geometrie. Jedes Körperteil hängt an einem Knochen,
// die Knochen liegen als 3x4 Matrizen in einem Speicherpuffer. So bleibt es bei einem Zeichenaufruf, egal wie viele unterwegs sind.
import * as T from '../vendor/three.webgpu.js';
import { G, K } from './geo.js';
import { Fn, If, attribute, cameraViewMatrix, cos, diffuseColor, dot, floor, fract, int, normalGeometry, normalize, positionGeometry, sin, smoothstep, step, storage, varying, varyingProperty, vec2, vec3, vec4 } from '../vendor/three.tsl.js';
import { U, fb, lampL, wuv } from './shade.js';
import { TAU, hyp } from './util.js';
export class Rig extends G {
  constructor(seed) {
    super(seed);
    this.B = [];
    this.b = 0;
  }
  on(b) {
    this.fill();
    this.b = b;
    return this;
  }
  fill() {
    const n = this.n * 4;
    while (this.B.length < n) this.B.push(this.b);
  }
  // Körper aus Ringen: [y, rx, rz, z, x]
  loft(l, n, col, k = 0, ax = 0) {
    const w = this.r() * 0.98,
      m = l[l.length >> 1],
      P = (r, i) => {
        const a = (i / n) * TAU,
          x = Math.sin(a) * r[1] + (r[4] || 0),
          z = Math.cos(a) * r[2] + (r[3] || 0);
        return ax ? [x, z, r[0]] : [x, r[0], z];
      };
    for (let j = 0; j < l.length - 1; j++) {
      const c = typeof col === 'function' ? col(j) : col,
        a = l[j],
        b = l[j + 1],
        mid = (a[0] + b[0]) / 2,
        cz = ((a[3] || 0) + (b[3] || 0)) / 2,
        cx = ((a[4] || 0) + (b[4] || 0)) / 2,
        cen = ax ? [cx, cz, mid] : [cx, mid, cz];
      for (let i = 0; i < n; i++) this.quad(P(a, i), P(a, i + 1), P(b, i + 1), P(b, i), typeof c === 'function' ? c(i) : c, k, cen, w);
    }
    for (const [r, s] of [
      [l[0], -1],
      [l.at(-1), 1],
    ])
      if (r[1] > 0.012) {
        const c = typeof col === 'function' ? col(s < 0 ? 0 : l.length - 2) : col,
          q = ax ? [r[4] || 0, r[3] || 0, r[0]] : [r[4] || 0, r[0], r[3] || 0],
          cen = ax ? [q[0], q[1], m[0]] : [q[0], m[0], q[2]];
        for (let i = 0; i < n; i += 2) this.quad(q, P(r, i), P(r, i + 1), P(r, i + 2), typeof c === 'function' ? c(i) : c, k, cen, w);
      }
  }
}
const { uTime, uNight, uWet, uWind, uHt } = U,
  vL = varyingProperty('vec3', 'vL'), // Ort am Körper, damit Flecken mitwandern
  vW = varyingProperty('vec3', 'vW'),
  vWN = varyingProperty('vec3', 'vWN'),
  vK = varyingProperty('float', 'vK'),
  vR = varyingProperty('float', 'vR');
// Werkstoff je Truppe: Knochen Bt, je drei Zeilen
function stoff(Bt) {
  const m = new T.MeshStandardNodeMaterial({ roughness: 0.86, metalness: 0, side: T.DoubleSide, shadowSide: T.DoubleSide }),
    aB = attribute('aB', 'vec2'),
    // tief: nur für die Schattenkarte
    lage = (tief) =>
      Fn(() => {
        const i = int(aB.x.add(0.5)).mul(3).toConst(),
          [a, b, c] = [0, 1, 2].map((k) => Bt.element(i.add(k)).toConst()),
          p = vec4(positionGeometry, 1),
          t = vec3(dot(a, p), dot(b, p), dot(c, p)).toVar();
        if (tief) return t;
        const n = normalGeometry,
          k = floor(aB.y).toConst(),
          r = fract(aB.y).div(0.98).toConst();
        If(k.equal(2), () => {
          t.addAssign(
            vec3(
              sin(uTime.mul(3.1).add(positionGeometry.y.mul(7)).add(r.mul(20))),
              sin(uTime.mul(3.7).add(positionGeometry.x.mul(6))).mul(0.3),
              cos(uTime.mul(2.7).add(positionGeometry.z.mul(6)).add(r.mul(9))),
            )
              .mul(0.022)
              .mul(uWind)
              .mul(step(0.0001, dot(a.xyz, a.xyz))),
          );
        });
        vL.assign(positionGeometry);
        vK.assign(k);
        vR.assign(r);
        vWN.assign(normalize(vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n)).add(1e-6)));
        vW.assign(t);
        return t;
      })();
  m.name = 'figur';
  m.positionNode = lage();
  m.castShadowPositionNode = lage(1);
  m.colorNode = Fn(() => {
    const c = varying(attribute('color', 'vec3'), 'vC');
    return vec4(
      c
        .mul(fb(vec2(vL.x.mul(6).add(vL.z.mul(7)).add(vR.mul(9)), vL.y.mul(7))).mul(0.28).add(0.86))
        .mul(uWet.mul(0.2).oneMinus()),
      1,
    );
  })();
  m.normalNode = cameraViewMatrix.mul(vec4(normalize(vWN), 0)).xyz;
  m.emissiveNode = Fn(() => {
    const c = diffuseColor.rgb,
      e = c
        .mul(
          lampL(vW.xz)
            .mul(0.6)
            .mul(smoothstep(0.5, 5, vW.y.sub(uHt.sample(wuv(vW.xz)).level(0).r)).oneMinus())
            .add(vec3(0.05, 0.045, 0.03)),
        )
        .toVar();
    If(vK.greaterThan(0.5).and(vK.lessThan(1.5)), () => {
      e.addAssign(
        c
          .mul(vec3(2.6, 1.5, 0.7))
          .mul(uNight)
          .mul(sin(uTime.mul(vR.mul(4).add(5)).add(vR.mul(60))).mul(0.12).add(0.88)),
      );
    });
    return e;
  })();
  return m;
}
const FR = new T.Frustum(),
  MX = new T.Matrix4(),
  SCHER = 1.05; // etwas Luft für leicht schiefe Knochen
export class Cast {
  constructor(scene) {
    this.s = scene;
    this.L = [];
    this.n = 1;
    this.v = 0;
  }
  // Figur anmelden, liefert den ersten Knochen
  add(g, bones) {
    g.fill();
    const b = this.n;
    this.n += bones;
    this.L.push([g, b]);
    this.v += g.n * 4;
    return b;
  }
  build() {
    const V = this.v,
      p = new Float32Array(V * 3),
      n = new Int8Array(V * 4),
      c = new Float32Array(V * 3),
      a = new Float32Array(V * 2);
    let ni = 0;
    for (const [g] of this.L) ni += g.n * 6;
    const ix = new Uint32Array(ni);
    let v = 0,
      q = 0;
    // je Figur ein Zeichenauftrag: Anzahl, 1, erster Index, 0, 0
    const auf = new Uint32Array(this.L.length * 5);
    this.r = new Float32Array(this.n); // Reichweite der Ecken je Knochen
    this.F = this.L.map(([g, b], i) => {
      auf[i * 5] = g.n * 6;
      auf[i * 5 + 1] = 1;
      return { b, e: this.L[i + 1]?.[1] ?? this.n, da: false, x: 0, y: 0, z: 0, r: 0 };
    });
    for (const [fi, [g, b]] of this.L.entries()) {
      auf[fi * 5 + 2] = q;
      // N, A und I werden bei jedem Zugriff neu gebaut, darum einmal holen
      const { N, A, I } = g;
      p.set(g.P, v * 3);
      c.set(g.C, v * 3);
      for (let i = 0, m = g.B.length; i < m; i++) {
        for (let k = 0; k < 3; k++) n[(v + i) * 4 + k] = N[i * 3 + k] * 127;
        a[(v + i) * 2] = b + g.B[i];
        this.r[b + g.B[i]] = Math.max(this.r[b + g.B[i]], Math.sqrt(g.P[i * 3] ** 2 + g.P[i * 3 + 1] ** 2 + g.P[i * 3 + 2] ** 2));
        a[(v + i) * 2 + 1] = A[i * 4 + 3];
      }
      for (let i = 0; i < I.length; i++) ix[q++] = I[i] + v;
      v += g.B.length;
    }
    this.L = null;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('normal', new T.BufferAttribute(n, 4, true));
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    g.setAttribute('aB', new T.BufferAttribute(a, 2));
    g.setIndex(new T.BufferAttribute(ix, 1));
    this.a = new T.StorageBufferAttribute(new Float32Array(this.n * 12), 4);
    this.a.setUsage(T.DynamicDrawUsage);
    this.mesh = new T.Mesh(g, stoff(storage(this.a, 'vec4').setPBO(true).toReadOnly()));
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.auf = new T.IndirectStorageBufferAttribute(auf, 5);
    this.mesh.onBeforeRender = (R, _, cam) => this.wahl(R, cam);
    this.s.add(this.mesh);
    return this;
  }
  // Nur zeichnen, wer da ist und im Bild steht, je Durchgang neu (Bild, Schatten, Spiegel). Die Aufträge selbst ändern sich nie.
  wahl(R, cam) {
    const g = this.mesh.geometry;
    if (this.alle || !R.backend.isWebGPUBackend) return void g.setIndirect(null);
    if (!g.indirect) g.setIndirect(this.auf);
    const l = (this.off ??= []),
      P = FR.setFromProjectionMatrix(MX.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth).planes;
    l.length = 0;
    for (let i = 0; i < this.F.length; i++) {
      const f = this.F[i];
      if (!f.da) continue;
      let k = 0;
      while (k < 6 && P[k].normal.x * f.x + P[k].normal.y * f.y + P[k].normal.z * f.z + P[k].constant > -f.r) k++;
      if (k === 6) l.push(i * 20);
    }
    g.indirectOffset = l;
  }
  // Kugel um jede Figur aus ihren Knochen
  hulle() {
    const M = this.M;
    for (const f of this.F) {
      if (f.still) continue; // hat sich nicht bewegt, sagt sein Besitzer
      let x0 = 1e9,
        y0 = 1e9,
        z0 = 1e9,
        x1 = -1e9,
        y1 = -1e9,
        z1 = -1e9;
      for (let b = f.b; b < f.e; b++) {
        const o = b * 12;
        if (M[o + 7] === 0 && M[o + 3] === 0 && M[o + 11] === 0) continue; // versteckt
        const s = Math.max(
            M[o] ** 2 + M[o + 4] ** 2 + M[o + 8] ** 2,
            M[o + 1] ** 2 + M[o + 5] ** 2 + M[o + 9] ** 2,
            M[o + 2] ** 2 + M[o + 6] ** 2 + M[o + 10] ** 2,
          );
        if (s === 0) continue;
        const r = Math.sqrt(s) * this.r[b] * SCHER + 0.05,
          x = M[o + 3],
          y = M[o + 7],
          z = M[o + 11];
        if (x - r < x0) x0 = x - r;
        if (y - r < y0) y0 = y - r;
        if (z - r < z0) z0 = z - r;
        if (x + r > x1) x1 = x + r;
        if (y + r > y1) y1 = y + r;
        if (z + r > z1) z1 = z + r;
      }
      if ((f.da = x1 >= x0)) {
        f.x = (x0 + x1) / 2;
        f.y = (y0 + y1) / 2;
        f.z = (z0 + z1) / 2;
        f.r = hyp(x1 - x0, y1 - y0, z1 - z0) / 2;
      }
    }
  }
  flush() {
    this.hulle();
    this.a.needsUpdate = true;
  }
  // der Rückweg auf WebGL 2 tauscht das Feld aus, darum immer frisch holen
  get M() {
    return this.a.array;
  }
  hide(b, n = 1) {
    this.M.fill(0, b * 12, (b + n) * 12);
  }
  // Knochen frei setzen: Drehung um Hochachse, dann Nicken, dann Rollen
  set(b, x, y, z, ry = 0, rx = 0, rz = 0, s = 1, sy = s) {
    const M = this.M,
      o = b * 12,
      cy = Math.cos(ry),
      sn = Math.sin(ry),
      cx = Math.cos(rx),
      sx = Math.sin(rx),
      cz = Math.cos(rz),
      sz = Math.sin(rz);
    M[o] = (cy * cz + sn * sx * sz) * s;
    M[o + 1] = (-cy * sz + sn * sx * cz) * sy;
    M[o + 2] = sn * cx * s;
    M[o + 3] = x;
    M[o + 4] = cx * sz * s;
    M[o + 5] = cx * cz * sy;
    M[o + 6] = -sx * s;
    M[o + 7] = y;
    M[o + 8] = (-sn * cz + cy * sx * sz) * s;
    M[o + 9] = (sn * sz + cy * sx * cz) * sy;
    M[o + 10] = cy * cx * s;
    M[o + 11] = z;
  }
  // Kind an Elternknochen
  sub(b, p, x, y, z, ry = 0, rx = 0, rz = 0, s = 1, sy = s) {
    const M = this.M,
      o = b * 12,
      q = p * 12,
      cy = Math.cos(ry),
      sn = Math.sin(ry),
      cx = Math.cos(rx),
      sx = Math.sin(rx),
      cz = Math.cos(rz),
      sz = Math.sin(rz),
      a0 = (cy * cz + sn * sx * sz) * s,
      a1 = (-cy * sz + sn * sx * cz) * sy,
      a2 = sn * cx * s,
      b0 = cx * sz * s,
      b1 = cx * cz * sy,
      b2 = -sx * s,
      c0 = (-sn * cz + cy * sx * sz) * s,
      c1 = (sn * sz + cy * sx * cz) * sy,
      c2 = cy * cx * s;
    for (let i = 0; i < 12; i += 4) {
      const e = M[q + i],
        f = M[q + i + 1],
        g = M[q + i + 2];
      M[o + i] = e * a0 + f * b0 + g * c0;
      M[o + i + 1] = e * a1 + f * b1 + g * c1;
      M[o + i + 2] = e * a2 + f * b2 + g * c2;
      M[o + i + 3] = e * x + f * y + g * z + M[q + i + 3];
    }
  }
  // Glied von a nach b: hängt an a, zeigt mit -y nach b, h = Richtung nach vorn
  limb(o, a, b, h, s) {
    let yx = a[0] - b[0],
      yy = a[1] - b[1],
      yz = a[2] - b[2];
    const l = hyp(yx, yy, yz) || 1;
    yx /= l;
    yy /= l;
    yz /= l;
    let xx = yy * h[2] - yz * h[1],
      xy = yz * h[0] - yx * h[2],
      xz = yx * h[1] - yy * h[0];
    const k = hyp(xx, xy, xz) || 1;
    xx /= k;
    xy /= k;
    xz /= k;
    const zx = xy * yz - xz * yy,
      zy = xz * yx - xx * yz,
      zz = xx * yy - xy * yx,
      M = this.M;
    o *= 12;
    M[o] = xx * s;
    M[o + 1] = yx * s;
    M[o + 2] = zx * s;
    M[o + 3] = a[0];
    M[o + 4] = xy * s;
    M[o + 5] = yy * s;
    M[o + 6] = zy * s;
    M[o + 7] = a[1];
    M[o + 8] = xz * s;
    M[o + 9] = yz * s;
    M[o + 10] = zz * s;
    M[o + 11] = a[2];
  }
  // Punkt aus dem Raum eines Knochens in die Welt
  pt(b, x, y, z, r = [0, 0, 0]) {
    const M = this.M,
      o = b * 12;
    for (let i = 0; i < 3; i++) r[i] = M[o + i * 4] * x + M[o + i * 4 + 1] * y + M[o + i * 4 + 2] * z + M[o + i * 4 + 3];
    return r;
  }
}
// Zwei Glieder: Knie oder Ellenbogen aus Anfang, Ziel und Knickrichtung; Ziel wird auf Reichweite gekürzt
export function ik(a, t, l1, l2, pole, mid) {
  let dx = t[0] - a[0],
    dy = t[1] - a[1],
    dz = t[2] - a[2];
  const D = hyp(dx, dy, dz) || 1e-4,
    d = Math.min(D, (l1 + l2) * 0.998);
  dx /= D;
  dy /= D;
  dz /= D;
  const p = pole[0] * dx + pole[1] * dy + pole[2] * dz;
  let px = pole[0] - p * dx,
    py = pole[1] - p * dy,
    pz = pole[2] - p * dz;
  const k = hyp(px, py, pz) || 1,
    u = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
    h = Math.sqrt(Math.max(0, l1 * l1 - u * u)) / k;
  mid[0] = a[0] + dx * u + px * h;
  mid[1] = a[1] + dy * u + py * h;
  mid[2] = a[2] + dz * u + pz * h;
  t[0] = a[0] + dx * d;
  t[1] = a[1] + dy * d;
  t[2] = a[2] + dz * d;
}
export { K };
