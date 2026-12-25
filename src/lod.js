// Fernansicht: jedes Bauwerk wird einmal aus vielen Richtungen mit Flächennummern gerendert. Danach stehen die
// Flächen nach sichtbarer Größe sortiert im Index, und je Entfernung wird nur so viel davon gezeichnet, wie man sieht.
import * as T from 'three';
import { WL } from './shade.js';
const RT = 1024,
  TW = 512,
  FINE = 0.016,
  SIDE = 16, // so viele Ansichten prüft Runde 2
  ROUGH = 60, // mm: gröbste Stufe, gegen die auf Lücken geprüft wird
  KEPT = 150,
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
    this.k = 0.5; // so viele Bildpunkte breit muss eine Fläche sein
    this.px = 0.001; // Bildpunkt in Metern je Meter Abstand
    this.shadow = 0.02; // Texel der Schattenkarte in Metern
    this.eye = new T.Vector3();
    this.rt = [0, 1].map(() => new T.WebGLRenderTarget(RT, RT, { count: 2, minFilter: T.NearestFilter, magFilter: T.NearestFilter }));
    // je Fläche ein Texel: Zähler der Ansicht, Höchstwert aller Ansichten, Lückentreffer
    [this.cnt, this.top, this.hole] = [0, 1, 2].map(
      () =>
        new T.WebGLRenderTarget(TW, TW, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }),
    );
    this.mat = new T.ShaderMaterial({
      glslVersion: T.GLSL3,
      side: T.DoubleSide,
      vertexShader:
        'in vec3 color;flat out vec4 id;flat out float lum;out float y;void main(){int q=gl_VertexID/4+1;id=vec4(ivec4(q,q>>8,q>>16,0)&255)/255.;lum=dot(color,vec3(.3,.6,.1));y=position.y;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader:
        'flat in vec4 id;flat in float lum;in float y;uniform float low;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;void main(){if(y<low)discard;o0=vec4(id.rgb,gl_FragCoord.z);o1=vec4(sqrt(lum));}',
      uniforms: { low: { value: WL } },
    });
    // Zählen ohne Rücklesen: jeder Bildpunkt setzt einen Punkt auf das Texel seiner Fläche
    const count = (cond) =>
      new T.ShaderMaterial({
        glslVersion: T.GLSL3,
        vertexShader: `uniform sampler2D a,al,b,bl;uniform int s;uniform float far;int id(vec4 v){ivec4 i=ivec4(v*255.+.5);return i.r|(i.g<<8)|(i.b<<16);}
 void main(){ivec2 p=ivec2(gl_VertexID%s,gl_VertexID/s);vec4 A=texelFetch(a,p,0);int q=id(A);bool ok=q>0;${cond}
 q--;gl_PointSize=1.;gl_Position=ok?vec4((vec2(q%${TW},q/${TW})+.5)*${(2 / TW).toFixed(9)}-1.,0.,1.):vec4(2.,2.,2.,1.);}`,
        fragmentShader: 'out vec4 o;void main(){o=vec4(1.);}',
        uniforms: { a: { value: null }, al: { value: null }, b: { value: null }, bl: { value: null }, s: { value: 1 }, far: { value: 0 } },
        depthTest: false,
        depthWrite: false,
        transparent: true,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneFactor,
      });
    this.mCount = count('');
    // Lücke: ohne die Fläche sähe man weit dahinter, ins Leere oder auf etwas deutlich Helleres (dunkle Fugen stören nicht)
    this.mGap = count(
      'vec4 B=texelFetch(b,p,0);int o=id(B);float l=texelFetch(al,p,0).r,m=texelFetch(bl,p,0).r;ok=ok&&q!=o&&(o==0||B.a-A.a>far||m>l*1.25);',
    );
    this.mMax = new T.ShaderMaterial({
      glslVersion: T.GLSL3,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'uniform sampler2D t;out vec4 o;void main(){o=texelFetch(t,ivec2(gl_FragCoord.xy),0);}',
      uniforms: { t: { value: this.cnt.texture } },
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: T.CustomBlending,
      blendEquation: T.MaxEquation,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
    });
    this.dots = new T.Points(new T.BufferGeometry(), this.mCount);
    this.full = new T.Mesh(new T.PlaneGeometry(2, 2), this.mMax);
    this.dots.frustumCulled = this.full.frustumCulled = false;
    this.s2 = new T.Scene();
    this.s3 = new T.Scene();
    this.s2.add(this.dots);
    this.s3.add(this.full);
    this.sc = new T.Scene();
    this.sc.matrixWorldAutoUpdate = false;
    this.me = new T.Mesh(new T.BufferGeometry(), this.mat);
    this.me.frustumCulled = false;
    this.sc.add(this.me);
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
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
    if (!g.userData.n || !g.attributes.aP || mesh.userData.bau || mesh.onBeforeRender === this.before) return;
    mesh.onBeforeRender = this.before;
    mesh.onBeforeShadow = this.beforeShadow;
    if (!g.userData.lod) this.jobs.push((g.userData.lod = { g, v: 0, end: VIEWS.length }));
  }
  scan(scene) {
    scene.traverse((o) => o.isMesh && !o.isInstancedMesh && this.add(o));
  }
  // Wie viele Indizes reichen, wenn ein Bildpunkt s Meter groß ist?
  enough(g, s, k = this.k) {
    const l = g.userData.lod;
    if (!l?.ok || s < l.b * 0.6 || !k) return Infinity;
    const t = Math.max(1, k * (g.userData.grob || 1) * s * 1000),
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
    if (!g.userData.lod?.ok) return Infinity;
    const b = g.boundingBox,
      e = this.eye.setFromMatrixPosition(c.matrixWorld);
    if (m.position.x || m.position.z) e.sub(m.position);
    const x = Math.max(b.min.x - e.x, 0, e.x - b.max.x),
      y = Math.max(b.min.y - e.y, 0, e.y - b.max.y),
      z = Math.max(b.min.z - e.z, 0, e.z - b.max.z);
    return this.enough(g, Math.hypot(x, y, z) * this.px);
  }
  // Ein paar Ansichten rendern und auf der Grafikkarte auszählen; gelesen wird je Bauwerk nur zweimal ein kleines Bild.
  // Runde 1 misst die sichtbare Größe. Runde 2 sucht Flächen, ohne die eine Lücke auffiele, die bleiben.
  tick(n = 3) {
    if (!this.jobs.length) return;
    this.jobs = this.jobs.filter((o) => !o.g.userData.gone);
    const j = this.jobs.find((o) => o.v < o.end);
    if (!j) return;
    const g = j.g,
      b = g.boundingSphere,
      { R, rt } = this;
    if (!j.b) {
      j.b = Math.max(FINE, (b.radius * 2) / RT);
      j.s = Math.min(RT, Math.ceil((b.radius * 2) / j.b));
    }
    if (g.userData.n > TW * TW) return void (g.userData.gone = true);
    if (g.userData.n < 2500) n *= 3;
    if (j.two) n = Math.ceil(n / 2);
    const old = R.getRenderTarget(),
      ac = R.autoClear,
      cc = R.getClearColor(new T.Color()),
      ca = R.getClearAlpha(),
      out = j.two ? this.hole : this.top;
    R.setClearColor(0, 0);
    R.autoClear = false;
    this.me.geometry = g;
    this.mat.uniforms.low.value = WL;
    if (!j.v) {
      R.setRenderTarget(out);
      R.clear();
    }
    for (let i = 0; i < n && j.v < j.end; i++) {
      const v = VIEWS[j.v++],
        m = (this.dots.material = j.two ? this.mGap : this.mCount),
        u = m.uniforms;
      this.shot(j, v, Infinity, rt[0]);
      if (j.two) this.shot(j, v, j.two, rt[1]);
      [u.a.value, u.al.value] = rt[0].textures;
      [u.b.value, u.bl.value] = rt[1].textures;
      u.s.value = j.s;
      u.far.value = 0.12 / (b.radius * 2 + 2);
      this.dots.geometry.setDrawRange(0, j.s * j.s);
      R.setRenderTarget(j.two ? out : this.cnt);
      if (!j.two) R.clear();
      R.render(this.s2, this.cam);
      if (!j.two) {
        R.setRenderTarget(out);
        R.render(this.s3, this.cam);
      }
    }
    if (j.v >= j.end) this.read(j, out);
    R.setRenderTarget(old);
    R.setClearColor(cc, ca);
    R.autoClear = ac;
  }
  shot(j, [a, e], count, rt) {
    const { R, cam } = this,
      b = j.g.boundingSphere,
      q = Math.cos(e);
    cam.left = cam.bottom = -b.radius;
    cam.right = cam.top = b.radius;
    cam.far = b.radius * 2 + 2;
    cam.updateProjectionMatrix();
    cam.position
      .set(Math.sin(a) * q, Math.sin(e), Math.cos(a) * q)
      .multiplyScalar(b.radius + 1)
      .add(b.center);
    cam.lookAt(b.center);
    cam.updateMatrixWorld();
    j.g.setDrawRange(0, count);
    rt.viewport.set(0, 0, j.s, j.s);
    R.setRenderTarget(rt);
    R.clear();
    R.render(this.sc, cam);
  }
  read(j, t) {
    const g = j.g,
      n = g.userData.n,
      h = Math.ceil(n / TW);
    this.R.readRenderTargetPixelsAsync(t, 0, 0, TW, h, new Uint16Array(TW * h * 4))
      .then((d) => {
        if (g.userData.gone) return;
        const F = T.DataUtils.fromHalfFloat,
          a = new Uint32Array(n);
        for (let i = 0; i < n; i++) a[i] = F(d[i * 4]);
        if (j.two) j.hole = a;
        else j.max = a;
        this.sort(j);
        j.ok = true;
        if (j.two) {
          j.max = null;
          this.jobs = this.jobs.filter((o) => o !== j);
        } else {
          j.two = this.enough(g, ROUGH / 1000, 1) || 6;
          j.ok = false;
          j.v = 0;
          j.end = SIDE;
        }
      })
      .catch((e) => {
        console.warn('Fernansicht', e);
        g.userData.gone = true;
      });
  }
  sort(j) {
    const g = j.g;
    if (g.userData.gone || !g.index) return;
    const n = j.max.length,
      M = 4096,
      h = new Uint32Array(M + 1),
      P = g.attributes.position.array,
      A = g.attributes.aP.array,
      K = j.max,
      len = (a, b) => Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]);
    if (j.two) {
      for (let i = 0; i < n; i++) if (j.hole[i] > 2 + 1.2 * j.px[i]) K[i] = Math.max(K[i], KEPT);
      j.hole = j.px = null;
    } else {
      j.px = K.slice();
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
    }
    // stabil nach Größe sortieren (Zählsortierung)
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
  }
}
