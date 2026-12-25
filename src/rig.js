// Bewegte Figuren: alle Leute, Tiere und Wagen stecken in einer einzigen Geometrie. Jedes Körperteil hängt an einem Knochen,
// die Knochen liegen als 3x4 Matrizen in einer kleinen Textur. So bleibt es bei einem Zeichenaufruf, egal wie viele unterwegs sind.
import * as T from 'three';
import { G, K } from './geo.js';
import { U, GL } from './shade.js';
import { TAU, hyp } from './util.js';
const ROW = 128;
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
const bone = `attribute vec2 aB;uniform sampler2D uBt;
void fetchB(out vec4 a,out vec4 b,out vec4 c){int i=int(aB.x+.5);ivec2 o=ivec2((i%${ROW})*3,i/${ROW});a=texelFetch(uBt,o,0);b=texelFetch(uBt,o+ivec2(1,0),0);c=texelFetch(uBt,o+ivec2(2,0),0);}
`;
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
    for (const [g, b] of this.L) {
      // N, A und I werden bei jedem Zugriff neu gebaut, darum einmal holen
      const { N, A, I } = g;
      p.set(g.P, v * 3);
      c.set(g.C, v * 3);
      for (let i = 0, m = g.B.length; i < m; i++) {
        for (let k = 0; k < 3; k++) n[(v + i) * 4 + k] = N[i * 3 + k] * 127;
        a[(v + i) * 2] = b + g.B[i];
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
    const h = Math.ceil(this.n / ROW);
    this.M = new Float32Array(ROW * 3 * h * 4);
    this.tx = new T.DataTexture(this.M, ROW * 3, h, T.RGBAFormat, T.FloatType);
    this.tx.needsUpdate = true;
    const u = { uBt: { value: this.tx } },
      mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, side: T.DoubleSide, shadowSide: T.DoubleSide });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U, u);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\n' + GL + bone + 'varying vec3 vL,vW,vWN;varying float vK,vR;')
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
 vec4 Ba,Bb,Bc;fetchB(Ba,Bb,Bc);vL=position;vK=floor(aB.y);vR=fract(aB.y)/.98;objectNormal=normalize(vec3(dot(Ba.xyz,objectNormal),dot(Bb.xyz,objectNormal),dot(Bc.xyz,objectNormal))+1e-6);vWN=objectNormal;`,
        )
        .replace(
          '#include <begin_vertex>',
          `vec4 p4=vec4(position,1.);vec3 transformed=vec3(dot(Ba,p4),dot(Bb,p4),dot(Bc,p4));
 if(vK>1.5&&vK<2.5)transformed+=vec3(sin(uTime*3.1+position.y*7.+vR*20.),.3*sin(uTime*3.7+position.x*6.),cos(uTime*2.7+position.z*6.+vR*9.))*.022*uWind*step(.0001,dot(Ba.xyz,Ba.xyz));
 vW=transformed;`,
        );
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\n' + GL + 'varying vec3 vL,vW,vWN;varying float vK,vR;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 diffuseColor.rgb*=.86+.28*fb(vec2(vL.x*6.+vL.z*7.+vR*9.,vL.y*7.));diffuseColor.rgb*=1.-uWet*.2;`,
        )
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
 if(vK>.5&&vK<1.5)totalEmissiveRadiance+=diffuseColor.rgb*vec3(2.6,1.5,.7)*uNight*(.88+.12*sin(uTime*(5.+vR*4.)+vR*60.));
 totalEmissiveRadiance+=diffuseColor.rgb*(lampL(vW.xz)*.6*smoothstep(5.,.5,vW.y-texture2D(uHt,wuv(vW.xz)).r)+vec3(.05,.045,.03));`,
        );
    };
    mat.customProgramCacheKey = () => 'figur';
    const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
    dm.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\n' + bone)
        .replace(
          '#include <begin_vertex>',
          'vec4 Ba,Bb,Bc;fetchB(Ba,Bb,Bc);vec4 p4=vec4(position,1.);vec3 transformed=vec3(dot(Ba,p4),dot(Bb,p4),dot(Bc,p4));',
        );
    };
    dm.customProgramCacheKey = () => 'figurtiefe';
    this.mesh = new T.Mesh(g, mat);
    this.mesh.customDepthMaterial = dm;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.s.add(this.mesh);
    return this;
  }
  flush() {
    this.tx.needsUpdate = true;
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
