// Fernansicht: jedes Bauwerk wird einmal aus vielen Richtungen mit Flächennummern gerendert. Danach stehen die
// Flächen nach sichtbarer Größe sortiert im Index, und je Entfernung wird nur so viel davon gezeichnet, wie man sieht.
import * as T from 'three';
import { WL } from './shade.js';
const RT = 1024,
  FINE = 0.016,
  VIEWS = [];
for (const [e, n, o] of [
  [0.09, 8, 0],
  [0.55, 8, 0.5],
  [1.05, 5, 0.2],
  [-0.35, 4, 0.5],
])
  for (let i = 0; i < n; i++) VIEWS.push([((i + o) / n) * Math.PI * 2, e]);
export class Lod {
  constructor(R) {
    this.R = R;
    this.jobs = [];
    this.busy = 0;
    this.k = 0.5; // so viele Bildpunkte breit muss eine Fläche sein
    this.px = 0.001; // Bildpunkt in Metern je Meter Abstand
    this.shadow = 0.02; // Texel der Schattenkarte in Metern
    this.eye = new T.Vector3();
    this.rt = new T.WebGLRenderTarget(RT, RT, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    this.mat = new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexShader:
        'flat varying vec4 id;varying float y;void main(){int q=gl_VertexID/4+1;id=vec4(ivec4(q,q>>8,q>>16,0)&255)/255.;y=position.y;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: `flat varying vec4 id;varying float y;uniform float low;void main(){if(y<low)discard;gl_FragColor=id;}`,
      uniforms: { low: { value: WL } },
    });
    this.sc = new T.Scene();
    this.sc.matrixWorldAutoUpdate = false;
    this.me = new T.Mesh(new T.BufferGeometry(), this.mat);
    this.me.frustumCulled = false;
    this.sc.add(this.me);
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.buf = new Uint8Array(RT * RT * 4);
    const me = this;
    this.before = function (r, s, c, g) {
      const m = this.isMesh ? this : null;
      g.setDrawRange(0, me.count(g, m, c));
    };
    this.beforeShadow = function (r, o, c, sc, g) {
      g.setDrawRange(0, me.enough(g, me.shadow));
    };
  }
  // Mesh anmelden: Reihenfolge wird im Leerlauf bestimmt
  add(mesh) {
    const g = mesh.geometry;
    if (!g.userData.n || mesh.onBeforeRender === this.before) return;
    mesh.onBeforeRender = this.before;
    mesh.onBeforeShadow = this.beforeShadow;
    if (!g.userData.lod) this.jobs.push((g.userData.lod = { g, v: 0, w: 0 }));
  }
  scan(scene) {
    scene.traverse((o) => o.isMesh && !o.isInstancedMesh && this.add(o));
  }
  // Wie viele Indizes reichen, wenn ein Bildpunkt s Meter groß ist?
  enough(g, s) {
    const l = g.userData.lod;
    if (!l?.cnt || s < l.b * 0.6 || !this.k) return Infinity;
    const t = Math.max(1, this.k * s * 1000),
      c = l.cnt;
    let a = 0,
      b = c.length;
    while (a < b) {
      const m = (a + b) >> 1;
      c[m] >= t ? (a = m + 1) : (b = m);
    }
    return a * 6;
  }
  count(g, m, c) {
    if (!g.userData.lod?.cnt) return Infinity;
    const b = g.boundingBox,
      e = this.eye.setFromMatrixPosition(c.matrixWorld);
    if (m.position.x || m.position.z) e.sub(m.position);
    const x = Math.max(b.min.x - e.x, 0, e.x - b.max.x),
      y = Math.max(b.min.y - e.y, 0, e.y - b.max.y),
      z = Math.max(b.min.z - e.z, 0, e.z - b.max.z);
    return this.enough(g, Math.hypot(x, y, z) * this.px);
  }
  // Ein paar Ansichten rendern; Ergebnis kommt ohne Warten zurück
  tick(n = 3) {
    if (this.busy > 20 || !this.jobs.length) return;
    this.jobs = this.jobs.filter((o) => !o.g.userData.gone);
    const j = this.jobs.find((o) => o.v < VIEWS.length);
    if (!j) return;
    const { R, cam, me } = this,
      g = j.g,
      b = g.boundingSphere;
    if (!j.max) {
      j.max = new Uint32Array(g.userData.n);
      j.b = Math.max(FINE, (b.radius * 2) / RT);
      j.s = Math.min(RT, Math.ceil((b.radius * 2) / j.b));
    }
    const s = j.s;
    if (g.userData.n < 2500) n *= 3;
    // vorn nichts abschneiden: ganze Geometrie zeichnen
    g.setDrawRange(0, Infinity);
    me.geometry = g;
    this.mat.uniforms.low.value = g.userData.free ? -1e9 : WL;
    cam.left = cam.bottom = -b.radius;
    cam.right = cam.top = b.radius;
    cam.far = b.radius * 2 + 2;
    cam.updateProjectionMatrix();
    const old = R.getRenderTarget(),
      cc = R.getClearColor(new T.Color()),
      ca = R.getClearAlpha();
    R.setClearColor(0, 0);
    for (let i = 0; i < n && j.v < VIEWS.length; i++) {
      const [a, e] = VIEWS[j.v++],
        q = Math.cos(e);
      cam.position.set(Math.sin(a) * q, Math.sin(e), Math.cos(a) * q).multiplyScalar(b.radius + 1).add(b.center);
      cam.lookAt(b.center);
      cam.updateMatrixWorld();
      this.rt.viewport.set(0, 0, s, s);
      R.setRenderTarget(this.rt);
      R.clear();
      R.render(this.sc, cam);
      j.w++;
      this.busy++;
      R.readRenderTargetPixelsAsync(this.rt, 0, 0, s, s, new Uint8Array(s * s * 4))
        .then((d) => this.tally(j, new Uint32Array(d.buffer)))
        .catch((e) => {
          console.warn('Fernansicht', e);
          j.g.userData.gone = true;
        })
        .finally(() => {
          this.busy--;
          if (!--j.w && j.v >= VIEWS.length) this.done(j);
        });
    }
    R.setRenderTarget(old);
    R.setClearColor(cc, ca);
    me.geometry = null;
  }
  tally(j, d) {
    const n = j.max.length,
      c = (this.tmp?.length >= n ? this.tmp : (this.tmp = new Uint32Array(n + 4096))).fill(0);
    for (let i = 0; i < d.length; i++) {
      const q = d[i] & 0xffffff;
      if (q) c[q - 1]++;
    }
    for (let i = 0; i < n; i++) if (c[i] > j.max[i]) j.max[i] = c[i];
  }
  done(j) {
    this.jobs = this.jobs.filter((o) => o !== j);
    const g = j.g;
    if (g.userData.gone || !g.index) return;
    // stabil nach sichtbarer Größe sortieren (Zählsortierung)
    const n = j.max.length,
      M = 4096,
      h = new Uint32Array(M + 1),
      P = g.attributes.position.array,
      A = g.attributes.aP.array,
      K = j.max,
      len = (a, b) => Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]);
    // Maß in Millimetern: Hauptflächen eines Bauteils zählen nach Fläche, schmale Seiten nach sichtbarer Breite
    const bb = j.b * j.b,
      wd = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const o = i * 12;
      wd[i] = (K[i] * bb) / Math.max(len(o, o + 3), len(o + 3, o + 6), len(o + 6, o + 9), len(o + 9, o), 0.01);
    }
    for (let i = 0, e; i < n; i = e) {
      let best = wd[i];
      for (e = i + 1; e < n && A[e * 16 + 3] === A[i * 16 + 3]; e++) best = Math.max(best, wd[e]);
      for (let q = i; q < e; q++) K[q] = K[q] && Math.max(1, (wd[q] > best * 0.6 ? Math.sqrt(K[q] * bb) * 1.5 : wd[q]) * 1000);
    }
    for (let i = 0; i < n; i++) h[M - Math.min(M - 1, K[i])]++;
    for (let i = 1; i <= M; i++) h[i] += h[i - 1];
    const I = g.index.array,
      c = new Uint16Array(n);
    for (let i = 0; i < n; i++) {
      const v = Math.min(M - 1, K[i]),
        p = h[M - 1 - v]++,
        a = i * 4,
        o = p * 6;
      c[p] = v;
      I[o] = I[o + 3] = a;
      I[o + 1] = a + 1;
      I[o + 2] = I[o + 4] = a + 2;
      I[o + 5] = a + 3;
    }
    g.index.needsUpdate = true;
    j.cnt = c;
    j.max = null;
  }
}
