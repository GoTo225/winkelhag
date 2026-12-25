import * as T from 'three';
import { U, GL, SIZE, WL, patch } from './shade.js';
import { fbm, clamp, lerp, smooth, hyp, rng, TAU } from './util.js';
import { changed, shape, join } from './land.js';
import { sea, seaAt, shore } from './sea.js';
import { PAVE } from './square.js';
import { stauden, sieve } from './plants.js';
import { press } from './harbor-ground.js';
export const N = 289,
  PLAY = 60;
const S = SIZE / (N - 1),
  FR = new T.Frustum(),
  M4 = new T.Matrix4(),
  BX = new T.Box3();
export const base = (x, z) => {
  const r = hyp(x, z),
    e = smooth(56, 92, r);
  return (
    0.35 +
    (fbm(x * 0.022 + 40, z * 0.022 + 11) - 0.42) * 4.2 * (1 - e * 0.4) +
    (fbm(x * 0.09 + 5, z * 0.09) - 0.5) * 0.5 +
    e * (5 + fbm(x * 0.017 + 3, z * 0.017 + 80) * 15) +
    smooth(90, 260, r) * fbm(x * 0.008, z * 0.008 + 7) * 34
  );
};
// Gitter in Kacheln zerlegen, je Kachel Index in mehreren Feinheiten. Der Rand bleibt immer fein, darum gibt es keine Risse.
// Gezeichnet wird über geometry.groups: nur sichtbare Kacheln, ferne gröber.
function tiles(g, V, n, levels, skip = () => false) {
  const ix = [],
    T_ = [],
    c = (V - 1) / n,
    P = g.attributes.position.array;
  for (let J = 0; J < n; J++)
    for (let I = 0; I < n; I++) {
      const at = (i, j) => (J * c + j) * V + I * c + i,
        lv = [];
      for (const s of levels) {
        const start = ix.length,
          m = s === 1 ? 0 : s,
          quad = (a, b, d, e) => !skip(a, b, d, e) && ix.push(a, d, b, b, d, e);
        for (let j = m; j < c - m; j += s) for (let i = m; i < c - m; i += s) quad(at(i, j), at(i + s, j), at(i, j + s), at(i + s, j + s));
        if (m)
          for (let e = 0; e < 4; e++) {
            const o = (u, v) => (e === 0 ? at(u, v) : e === 1 ? at(c - v, u) : e === 2 ? at(c - u, c - v) : at(v, c - u)),
              q = (u) => clamp(Math.round(u / s) * s, s, c - s);
            for (let u = 0; u < c; u++) {
              const a = q(u),
                b = q(u + 1);
              ix.push(o(u, 0), o(a, s), o(u + 1, 0));
              if (a !== b) ix.push(o(u + 1, 0), o(a, s), o(b, s));
            }
          }
        lv.push([start, ix.length - start]);
      }
      if (!lv[0][1]) continue;
      const a = at(0, 0) * 3,
        b = at(c, c) * 3;
      T_.push({ lv, box: new T.Box3(new T.Vector3(P[a], -4, P[a + 2]), new T.Vector3(P[b], 16, P[b + 2])), at });
    }
  g.setIndex(ix);
  const fit = (t) => {
    let lo = 1e9,
      hi = -1e9;
    for (let j = 0; j <= c; j++)
      for (let i = 0; i <= c; i++) {
        const y = P[t.at(i, j) * 3 + 1];
        if (y < lo) lo = y;
        if (y > hi) hi = y;
      }
    t.box.min.y = lo;
    t.box.max.y = hi;
  };
  return { list: T_, fit };
}
export class Terrain {
  constructor(scene) {
    this.H = new Float32Array(N * N); // was man sieht
    this.G = new Float32Array(N * N); // Wiese ohne Flüsse, Seen und Hügel, das wird gespeichert
    this.Z = new Float32Array(N * N); // Ziel, dahin gleitet H
    this.Y = new Float32Array(N * N); // Ziel ohne Kais und Molen, siehe harbor-ground.js
    this.grid = { N, S, SIZE };
    this.feats = new Map();
    this.mv = null;
    this.reset();
    const g = new T.BufferGeometry(),
      p = new Float32Array(N * N * 3);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const k = (j * N + i) * 3;
        p[k] = i * S - SIZE / 2;
        p[k + 2] = j * S - SIZE / 2;
      }
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N * N * 3), 3));
    this.tl = tiles(g, N, 8, [1, 2, 4]);
    this.tex = new T.DataTexture(this.H, N, N, T.RedFormat, T.FloatType);
    this.tex.minFilter = this.tex.magFilter = T.LinearFilter;
    U.uHt.value = this.tex;
    // Masken: M1 = Weg, Hausgrund, Lampenlicht. M2 = Pflaster, Acker, Blumen
    const cv = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 1024;
      const t = new T.CanvasTexture(c);
      t.flipY = false;
      t.generateMipmaps = false;
      t.minFilter = T.LinearFilter;
      t.colorSpace = T.NoColorSpace;
      return [c.getContext('2d'), t];
    };
    [this.c1, this.t1] = cv();
    [this.c2, this.t2] = cv();
    [this.c3, this.t3] = cv();
    this.t3.minFilter = this.t3.magFilter = T.NearestFilter;
    U.uM3.value = this.t3;
    U.uM1.value = this.t1;
    U.uM2.value = this.t2;
    // reich: mit Pflastermustern. Das kostet, darum nur auf Kacheln, wo welche liegen
    const boden = (reich) => {
    const mat = patch(new T.MeshStandardMaterial({ roughness: 0.95 }), {
      key: 'ground' + reich,
      vdecl: 'varying vec3 vW,vG;',
      vert: 'vW=position;vG=normal;',
      fdecl: 'varying vec3 vW,vG;' + (reich ? PAVE : ''),
      frag: `
 vec2 p=vW.xz;float iw=inW(p);vec4 m1=texture2D(uM1,wuv(p))*iw,m2=texture2D(uM2,wuv(p))*iw;float up=normalize(vG).y;
 vec2 wa=waldAt(p);vec3 c=grassC(p)*.78;float n=fb(p*2.2),n3=fb(p*7.);
 vec3 dirt=mix(vec3(.20,.125,.065),vec3(.33,.22,.12),n);
 vec3 rock=mix(vec3(.13,.13,.115),vec3(.30,.275,.215),fb(vec2(p.x*.8+p.y,vW.y*2.)*.9))*(.7+.45*up);
 c=mix(c,rock,smoothstep(.76,.60,up+(n-.5)*.16));
 // Laubteppich unter den Bäumen, im Frühling und Sommer nur ein dunkler, erdiger Grund
 if(uSeason.z>.01){float lb=smoothstep(.62,.40,n3+.12-wa.r*.62)*smoothstep(.02,.22,wa.r);vec3 lc=mix(vec3(.50,.27,.05),vec3(.44,.13,.035),smoothstep(.35,.65,fb(p*3.1+5.)))*(.55+.8*n3);
 c=mix(c,lc,lb*uSeason.z*.85);}c=mix(c,vec3(.085,.068,.040)*(.7+.6*n),smoothstep(.35,.9,wa.g)*(1.-uSeason.z*.7)*.55*smoothstep(.62,.45,n));
 vec2 se=seeAt(p);float bs=smoothstep(-19.,-11.,se.x+(n-.5)*9.)*smoothstep(.55,.25,se.y+(n-.5)*.3)*smoothstep(3.4,2.2,vW.y+(n-.5)*1.5);if(bs>.01){vec3 sd=mix(vec3(.50,.40,.245),vec3(.62,.52,.345),n)*(.86+.28*n3);sd*=.93+.07*sin(p.x*3.+p.y*2.+fb(p*.6)*16.);c=mix(c,sd,bs*smoothstep(.72,.86,up));}
 float sh=smoothstep(.24,.02,vW.y-(${WL.toFixed(2)})+(n-.5)*.35);c=mix(c,mix(mix(vec3(.30,.245,.15),vec3(.40,.31,.185),bs),vec3(.085,.085,.055),smoothstep(0.,-.8,vW.y-(${WL.toFixed(2)}))),sh);
 c=mix(c,dirt*.75,smoothstep(.25,.75,m1.g+(n-.5)*.5)*.8);
 float so=smoothstep(.4,.6,m2.g+(n-.5)*.15);c=mix(c,vec3(.155,.092,.05)*(.7+.6*n3),so);
 ${reich ? 'float ppx=fwidth(p.x)+fwidth(p.y);' : ''}float pe=smoothstep(.36,.60,m1.r+(n-.5)*.62+(n3-.5)*.12);
 if(pe>.002){vec2 q=p*1.55+fb(p*.8)*.35,iq=floor(q),fq=fract(q),io=vec2(0.);float d1=9.,d2=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j)),r=o+textureLod(uNz,(iq+o+.5)/256.,0.).rg*.8+.1-fq;float d=dot(r,r);if(d<d1){d2=d1;d1=d;io=o;}else if(d<d2)d2=d;}float id=textureLod(uNz,(iq+io+9.5)/256.,0.).r;
 float ed=sqrt(d2)-sqrt(d1);vec3 st=mix(vec3(.30,.265,.22),vec3(.50,.45,.375),id)*(.85+.3*n3);st*=.72+.28*smoothstep(.02,.35,ed);
 vec3 gr=c;vec3 joint=mix(dirt*.6,gr,smoothstep(.38,.62,n+(1.-pe)*.45));st=mix(st,gr*1.1,smoothstep(.62,.8,n3+(1.-pe)*.35)*.6);
 vec3 cob=mix(joint,st,smoothstep(.05,.13,ed));${reich ? `vec4 m3=textureLod(uM3,wuv(p),0.);float ty=floor(m3.r*15.94),kb=smoothstep(.90,.985,m1.r);if(ty>.5&&kb>.01)cob=mix(cob,mix(pave(p,ty,m3,n,n3,mix(dirt*.55,gr,smoothstep(.62,.8,n)*.5),ppx),gr*1.05,smoothstep(.68,.86,n3+(n-.5)*.5)*.35),kb);` : ''}vec3 dp=dirt*(1.05+.25*sin(n3*6.));dp=mix(dp,st,step(.80,id)*smoothstep(.12,.2,ed)*.7);
 c=mix(c,mix(dp,cob,smoothstep(.3,.7,m2.r)),pe);}
 c*=1.-uWet*.35*(.4+pe*.6);
 float pud=uWet*pe*smoothstep(.56,.66,fb(p*.7+3.));
 float sn=snowAt(p,up)*(1.-pe*.72*smoothstep(.3,.6,n+.12))*(1.-smoothstep(.1,-.1,vW.y-(${WL.toFixed(2)})));c=mix(c,vec3(.80,.86,.95)*(.93+.07*n3),sn);
 diffuseColor.rgb=c;`,
      emis: `totalEmissiveRadiance+=diffuseColor.rgb*lampL(vW.xz);`,
    });
    // Pfützen und nasse Wege glänzen
    const ob = mat.onBeforeCompile;
    mat.onBeforeCompile = (s) => {
      ob(s);
      s.fragmentShader = s.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.12,pud);',
      );
    };
      return mat;
    };
    const mat = boden(0);
    this.mesh = new T.Mesh(g, [mat, boden(1)]);
    this.mesh.renderOrder = 1; // nach den Häusern, spart verdeckte Bildpunkte
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    // ferne Hügel
    const o = new T.PlaneGeometry(900, 900, 150, 150).rotateX(-Math.PI / 2),
      op = o.attributes.position;
    for (let i = 0; i < op.count; i++) {
      const x = op.getX(i),
        z = op.getZ(i),
        r = Math.max(Math.abs(x), Math.abs(z));
      op.setY(i, r < 65 ? -9 : base(x, z) - (r < 71 ? 2.5 : r < 77 ? 0.12 : 0)); // schräg unter den Rand, sonst klafft eine Lücke
    }
    this.fy = Float32Array.from({ length: op.count }, (_, i) => op.getY(i)); // ohne Meer
    this.fz = this.fy.slice();
    o.computeVertexNormals();
    this.tf = tiles(o, 151, 10, [1], (...q) => q.every((i) => Math.max(Math.abs(op.getX(i)), Math.abs(op.getZ(i))) < 71) || q.some((i) => op.getY(i) < -8.9));
    this.tf.list.forEach(this.tf.fit);
    const om = (this.far = new T.Mesh(o, [mat]));
    om.renderOrder = 1;
    om.frustumCulled = false;
    om.receiveShadow = false;
    scene.add(om);
    this.water(scene);
    this.grass(scene);
    this.update();
  }
  reset() {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) this.G[j * N + i] = base(i * S - SIZE / 2, j * S - SIZE / 2);
    this.feats.clear();
    this.mv = null;
    this.Y.set(this.G);
    this.Z.set(this.G);
    this.H.set(this.G);
  }
  zone(b) {
    const c = (v) => clamp(Math.round((v + SIZE / 2) / S), 0, N - 1);
    return [c(b[0]), c(b[1]), c(b[2]), c(b[3])];
  }
  // Wiese aus einem Speicherstand. soft: hingleiten statt springen
  load(h, soft) {
    this.G.set(h);
    this.feats.clear();
    this.all = true;
    if (!soft) this.mv = null;
  }
  // Flüsse, Seen und Hügel haben sich geändert: neues Ziel bestimmen. now: sofort dort sein
  mold(items, now) {
    let [d, f] = changed(items, this.feats);
    this.feats = f;
    if (this.all) d = [-99, -99, 99, 99];
    this.all = false;
    if (d) shape(this.G, this.Y, f, this.zone(d), { N, S, SIZE });
    d = press(this, items, d);
    if (d) this.mv = join(this.mv, d);
    if (now && this.mv) {
      this.H.set(this.Z);
      this.distant(0);
      const [a, b, c, e] = this.mv;
      this.mv = null;
      this.update(a, b, c, e);
    }
  }
  // Fernsicht ans Meer anpassen und hingleiten
  distant(dt) {
    const g = this.far.geometry,
      p = g.attributes.position,
      A = p.array;
    if (this.snr !== sea.nr) {
      this.snr = sea.nr;
      this.fm_ = true;
      for (let i = 0; i < p.count; i++) {
        const x = A[i * 3],
          z = A[i * 3 + 2],
          r = Math.max(Math.abs(x), Math.abs(z));
        this.fz[i] = r < 65 || !sea.on ? this.fy[i] : shore(base(x, z), x, z) - (r < 71 ? 2.5 : r < 77 ? 0.12 : 0);
      }
      this.wmesh.scale.setScalar(sea.on ? 6 : 1);
      this.wmesh.updateMatrixWorld();
    }
    if (!this.fm_) return;
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 7);
    let m = 0;
    for (let i = 0; i < p.count; i++) {
      const v = this.fz[i] - A[i * 3 + 1];
      m = Math.max(m, Math.abs(v));
      A[i * 3 + 1] += dt ? v * k : v;
    }
    if (!dt || m < 0.02) {
      A.forEach((_, i) => i % 3 === 1 && (A[i] = this.fz[(i / 3) | 0]));
      this.fm_ = false;
    }
    this.fn_ = (this.fn_ || 0) + 1;
    if (!this.fm_ || this.fn_ % 4 === 0) {
      g.computeVertexNormals();
      this.tf.list.forEach(this.tf.fit);
    }
    p.needsUpdate = true;
  }
  // je Bild ein Stück zum Ziel. 0 Ruhe, 1 unterwegs, 2 angekommen
  flow(dt) {
    this.distant(dt);
    if (!this.mv) return 0;
    const [i0, j0, i1, j1] = this.zone(this.mv),
      k = 1 - Math.exp(-Math.min(dt, 0.05) * 8),
      { H, Z } = this,
      [a, b, c, e] = this.mv;
    let m = 0;
    for (let j = j0; j <= j1; j++)
      for (let q = j * N + i0, r = j * N + i1; q <= r; q++) {
        const v = Z[q] - H[q];
        if (v > m) m = v;
        else if (-v > m) m = -v;
        H[q] += v * k;
      }
    if (m < 0.012) {
      for (let j = j0; j <= j1; j++) for (let q = j * N + i0, r = j * N + i1; q <= r; q++) H[q] = Z[q];
      this.mv = null;
    }
    this.update(a, b, c, e);
    this.moved = [a, b, c, e];
    return this.mv ? 1 : 2;
  }
  // Höhe, zu der das Gelände gerade erst hingleitet
  hz(x, z) {
    return this.h(x, z, this.Z);
  }
  h(x, z, H = this.H) {
    const u = clamp((x + SIZE / 2) / S, 0, N - 1.001),
      v = clamp((z + SIZE / 2) / S, 0, N - 1.001),
      i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      a = j * N + i;
    return lerp(lerp(H[a], H[a + 1], f), lerp(H[a + N], H[a + N + 1], f), g);
  }
  update(x0 = -99, z0 = -99, x1 = 99, z1 = 99) {
    const g = this.mesh.geometry,
      p = g.attributes.position.array,
      n = g.attributes.normal.array,
      H = this.H,
      ci = (v) => clamp(Math.round((v + SIZE / 2) / S), 0, N - 1);
    const i0 = ci(x0 - 1),
      i1 = ci(x1 + 1),
      j0 = ci(z0 - 1),
      j1 = ci(z1 + 1);
    let wet = false;
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const a = j * N + i,
          k = a * 3;
        p[k + 1] = H[a];
        const dx = (H[j * N + Math.min(N - 1, i + 1)] - H[j * N + Math.max(0, i - 1)]) / (2 * S),
          dz = (H[Math.min(N - 1, j + 1) * N + i] - H[Math.max(0, j - 1) * N + i]) / (2 * S),
          l = hyp(dx, 1, dz);
        n[k] = -dx / l;
        n[k + 1] = 1 / l;
        n[k + 2] = -dz / l;
      }
    for (let a = 0; a < H.length; a += 3)
      if (H[a] < WL) {
        wet = true;
        break;
      }
    for (const t of this.tl.list) if (t.box.max.x >= x0 - 1 && t.box.min.x <= x1 + 1 && t.box.max.z >= z0 - 1 && t.box.min.z <= z1 + 1) this.tl.fit(t);
    this.wet = wet;
    this.neu = true;
    this.wmesh.visible = wet;
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    this.tex.needsUpdate = true;
  }
  brush(x, z, r, mode, amt, ref) {
    const c = (v) => clamp(Math.round((v + SIZE / 2) / S), 0, N - 1);
    for (let j = c(z - r); j <= c(z + r); j++)
      for (let i = c(x - r); i <= c(x + r); i++) {
        const X = i * S - SIZE / 2,
          Z = j * S - SIZE / 2,
          d = hyp(X - x, Z - z) / r;
        if (d >= 1 || hyp(X, Z) > PLAY + 6) continue;
        const f = (1 - d * d) ** 2,
          a = j * N + i,
          H = this.G;
        if (mode === 'up') H[a] = Math.min(14, H[a] + amt * f);
        else if (mode === 'down') H[a] = Math.max(-3, H[a] - amt * f);
        else if (mode === 'flat') H[a] = lerp(H[a], ref, clamp(f * amt * 2));
        else if (mode === 'dig') {
          const t = WL - 1.15 + 1.0 * d * d;
          if (H[a] > t) H[a] = lerp(H[a], t, clamp(smooth(1, 0.45, d) * amt));
        }
      }
    let b = [x - r, z - r, x + r, z + r];
    shape(this.G, this.Y, this.feats, this.zone(b), { N, S, SIZE });
    b = press(this, null, b);
    const [i0, j0, i1, j1] = this.zone(b);
    for (let j = j0; j <= j1; j++) for (let q = j * N + i0, e = j * N + i1; q <= e; q++) this.H[q] = this.Z[q];
    this.update(...b);
  }
  water(scene) {
    this.refl = new T.WebGLRenderTarget(768, 432, { type: T.HalfFloatType });
    this.wu = {
      ...U,
      uR: { value: this.refl.texture },
      uRM: { value: new T.Matrix4() },
      uSun: { value: new T.Vector3() },
      uSunC: { value: new T.Color() },
      uSky: { value: new T.Color() },
      fogColor: { value: new T.Color() },
      fogDensity: { value: 0.004 },
    };
    this.wmesh = new T.Mesh(
      new T.PlaneGeometry(SIZE - 2, SIZE - 2).rotateX(-Math.PI / 2),
      new T.ShaderMaterial({
        uniforms: this.wu,
        transparent: true,
        depthWrite: true,
        vertexShader: `varying vec3 vW;varying vec4 vR;uniform mat4 uRM;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;vR=uRM*vec4(vW,1.);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
        fragmentShader:
          GL +
          `varying vec3 vW;varying vec4 vR;uniform sampler2D uR;uniform vec3 uSun,uSunC,uSky,fogColor;uniform float fogDensity;
 float rip(vec2 p){return fA(p*.9+vec2(uTime*.18,uTime*.11))+.5*fA(p*2.3-vec2(uTime*.22,-uTime*.16));}

 // Risse im Eis: Kanten verbogener Zellen, dick und fein
 float crk(vec2 p){p+=(vec2(fb(p*1.3),fb(p*1.3+31.))-.5)*.5+(vec2(vn(p*7.),vn(p*7.+9.))-.5)*.07;vec2 i=floor(p),f=p-i;float d1=9.,d2=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),r=o+textureLod(uNz,(i+o+.5)/256.,0.).rg*.9-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}float e=sqrt(d2)-sqrt(d1);return smoothstep(.030,.0,e)+smoothstep(.12,.0,e)*.22;}
 void main(){vec2 p=vW.xz;vec2 se=seeAt(p);float in1=inW(p),se1=clamp(se.x*.2,0.,1.);float dep=in1>.5?vW.y-texture2D(uHt,wuv(p)).r:clamp(se.x*.3,.02,2.5);if(dep<-.02)discard;float e=.12,a=rip(p),dx=rip(p+vec2(e,0))-a,dz=rip(p+vec2(0,e))-a;
 float ice=smoothstep(.75,1.,uSnow)*(1.-smoothstep(1.,5.,se.x+(fb(p*.5)-.5)*7.));vec3 n=normalize(vec3(-dx*.55*(1.-ice*.9),1.,-dz*.55*(1.-ice*.9)));
 if(se1>.01){float t=uTime*.55;vec2 w1=vec2(.8,.6),w2=vec2(-.35,.94);float far=1./(1.+length(cameraPosition-vW)*.012);n.xz+=se1*(1.-ice)*far*(w1*cos(dot(p,w1)*.62+t*1.7+fb(p*.09)*5.)*.085+w2*cos(dot(p,w2)*.93+t*2.1+fb(p*.07+9.)*6.)*.06);n=normalize(n);}
 #ifdef RAIN
 #endif
 float foam=0.;vec2 rg=p*2.;vec2 id=floor(rg);float rt=fract(uTime*1.3+h21(id));float rr=length(fract(rg)-.5);n.xz+=uWet*(fract(rg)-.5)*4.*smoothstep(.06,.0,abs(rr-rt*.5))*(1.-rt)*(1.-ice);
 vec3 V=normalize(cameraPosition-vW);float fr=.05+.95*pow(1.-max(dot(n,V),0.),4.);
 vec2 uv=vR.xy/vR.w+n.xz*.09;vec3 re=texture2D(uR,clamp(uv,.002,.998)).rgb;
 vec3 deep=mix(vec3(.010,.046,.058),vec3(.006,.060,.090),se1),shal=mix(vec3(.070,.135,.085),vec3(.085,.215,.190),smoothstep(-.5,2.,se.x));float day=1.-uNight*.9;vec3 c=mix(shal,deep,smoothstep(0.,1.1,dep))*day*(.6+uSky*.9);
 c=mix(c,re,clamp(fr+.10,0.,.92));vec3 h=normalize(V+uSun);c+=uSunC*pow(max(dot(n,h),0.),340.)*2.2*(1.-ice);
 float fo=smoothstep(.17,.02,dep+(vn(p*5.+uTime*.35)-.5)*.13+sin(uTime*1.1+dep*30.)*.02);c=mix(c,vec3(.55,.62,.58)*day,fo*.22);
 if(se.x>-3.&&se.x<16.){float wn=fb(p*.16+4.),ph=se.x*.62+uTime*.52+wn*5.,b=fract(ph/6.2832*1.6),am=smoothstep(12.,1.5,se.x)*smoothstep(.40,.60,fb(p*.10-uTime*.02)+.12);float cr=smoothstep(.80,.97,b)*smoothstep(1.,.985,b)+.35*smoothstep(.35,.9,b)*smoothstep(.45,.75,vn(p*3.2+uTime*.2));float ls=smoothstep(.30,.0,dep-.10-.10*sin(uTime*.52+wn*5.))*smoothstep(.25,.6,vn(p*4.+uTime*.25)+.35);float sf=clamp(cr*am*.6*smoothstep(.25,.7,vn(p*2.1-uTime*.12)+.1)+ls*.8,0.,1.)*(1.-ice);c=mix(c,vec3(.72,.79,.78)*day*(.55+uSky*.6),sf);foam=sf;}
 if(ice>.01){float k1=crk(p*.13),k2=crk(p*.41+7.)*.55,f2=fb(p*.6);vec3 ic=mix(vec3(.040,.105,.135),vec3(.115,.205,.225),f2)*(.8+.4*fb(p*.12));
  ic=mix(ic,vec3(.62,.74,.80),clamp(k1*.8+k2*.55*smoothstep(.35,.6,f2),0.,1.)*.75);float sw=smoothstep(.45,.1,dep+(f2-.5)*.6)+smoothstep(.58,.66,fb(p*.17+40.)+(f2-.5)*.12)*.9;ic=mix(ic,vec3(.80,.86,.95),clamp(sw,0.,1.));c=mix(c,(ic*(.5+uSky*.6)+re*fr*.4)*day,ice);}
 c+=lampL(p)*.06;float al=mix(smoothstep(-.02,.40,dep)*.78+.12,1.,max(max(fr*.8,ice),foam*.9));
 float d=length(cameraPosition-vW);c=mix(c,fogColor,1.-exp(-d*d*fogDensity*fogDensity));gl_FragColor=vec4(c,clamp(al,0.,.97));}`,
      }),
    );
    this.wmesh.position.y = WL;
    this.wmesh.renderOrder = 2;
    scene.add(this.wmesh);
  }
  grass(scene) {
    this.chunks = [];
    const r = rng(5),
      C = 8,
      cs = SIZE / C,
      per = 3000;
    const mk = (tri, cnt, mat, cond) => {
      for (let j = 0; j < C; j++)
        for (let i = 0; i < C; i++) {
          const x0 = i * cs - SIZE / 2,
            z0 = j * cs - SIZE / 2,
            cx = x0 + cs / 2,
            cz = z0 + cs / 2;
          const a = [];
          for (let k = 0; k < cnt; k++) {
            const x = x0 + r() * cs,
              z = z0 + r() * cs;
            if (cond && !cond(x, z)) continue;
            a.push(x, z, r(), r());
          }
          const g = new T.InstancedBufferGeometry();
          g.setAttribute('position', tri.attributes.position);
          g.setAttribute('normal', tri.attributes.normal);
          g.setIndex(tri.index);
          g.setAttribute('iP', new T.InstancedBufferAttribute(new Float32Array(a), 4));
          g.instanceCount = a.length / 4;
          g.boundingSphere = new T.Sphere(new T.Vector3(cx, 2, cz), cs * 0.8 + 4);
          const m = new T.Mesh(g, mat);
          m.receiveShadow = true;
          m.renderOrder = 0.5;
          m.userData = { n: a.length / 4, cx, cz };
          scene.add(m);
          this.chunks.push(m);
        }
    };
    const P = [],
      I = [];
    for (let b = 0; b < 6; b++) {
      const a = r() * TAU,
        R = r() * 0.17,
        x = Math.cos(a) * R,
        z = Math.sin(a) * R,
        t = r() * TAU,
        w = 0.031,
        h = 0.65 + r() * 0.6,
        lx = Math.cos(a) * 0.22,
        lz = Math.sin(a) * 0.22,
        n = P.length / 3;
      P.push(x - Math.cos(t) * w, 0, z - Math.sin(t) * w, x + Math.cos(t) * w, 0, z + Math.sin(t) * w, x + lx, h, z + lz);
      I.push(n, n + 1, n + 2);
    }
    const bl = new T.BufferGeometry();
    bl.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    bl.setAttribute(
      'normal',
      new T.Float32BufferAttribute(
        P.map((_, i) => (i % 3 === 1 ? 1 : 0)),
        3,
      ),
    );
    bl.setIndex(I);
    const vd = 'uniform vec3 uEye;attribute vec4 iP;varying vec3 vC;varying float vY;varying vec2 vX;';
    const common = `vec2 q=iP.xy;vec4 m1=texture2D(uM1,wuv(q)),m2=texture2D(uM2,wuv(q));float gy=texture2D(uHt,wuv(q)).r;vec2 e=vec2(.5,0.);float sl=abs(texture2D(uHt,wuv(q+e.xy)).r-gy)+abs(texture2D(uHt,wuv(q+e.yx)).r-gy);
 vec2 wa=waldAt(q);float jo=0.;if(m1.r>.28&&iP.w>.8)jo=step(m1.r,.6)*step(.53,fb(q*2.2)); // Halme auch zwischen den Steinen
 float keep=max(step(m1.r,.30+iP.z*.14),jo)*step(m1.g,.25+iP.z*.25)*step(m2.g,.3)*step(${(WL + 0.07).toFixed(2)}+iP.z*.13,gy)*step(sl,.80);`;
    const wind = `float gu=fb(q*.07-uTime*vec2(.35,.22));vec2 wd=vec2(.8,.5)*(gu-.32)*1.1*uWind+vec2(sin(uTime*2.7+iP.w*30.),cos(uTime*2.3+iP.z*30.))*.05*uWind;`;
    this.gm = patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), {
      key: 'grass',
      vdecl: vd,
      vert:
        common +
        wind +
        `
 float md=smoothstep(.44,.70,fb(q*.055+9.)),tf=vn(q*.55+3.),wl=smoothstep(.05,.2,m1.g);float tall=.17+.36*md*(.5+tf)+.13*smoothstep(.45,.7,tf)+.12*iP.w+wl*.20;tall*=keep*(1.-uSnow*mix(.86,.45,step(.88,iP.z)))*(1.-.45*smoothstep(.3,.8,wa.g))*(1.-.55*jo*step(.3,m1.r));float y=transformed.y;float an=iP.z*6.28;transformed.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*transformed.xz*(keep*(1.+.6*iP.w)*(1.+.7*smoothstep(50.,120.,distance(vec3(q.x,gy,q.y),uEye))));
 transformed.y=y*tall;transformed.xz+=wd*y*y*tall;transformed+=vec3(q.x,gy-.02,q.y);vY=y;vX=q;vC=grassC(q)*mix(vec3(.58,.66,.72),vec3(1.26,1.24,1.08),y)*(.84+.32*iP.w);vC=mix(vC,vC*vec3(1.42,1.22,.85),step(.72,fract(iP.w*7.))*y*(.4+.5*md));`,
      fdecl: 'varying vec3 vC;varying float vY;varying vec2 vX;',
      frag: 'diffuseColor.rgb=mix(vC,vec3(.80,.86,.95),uSnow*smoothstep(-.3,.6,vY)*.85)*(1.-uWet*.22);',
      emis: 'totalEmissiveRadiance+=diffuseColor.rgb*(lampL(vX)+vec3(.06,.055,.02)*vY*(1.-uNight));',
    });
    mk(bl, per, this.gm);
    // Blumen: Stängel und fünf Blütenblätter
    const FP = [],
      FN = [],
      FI = [];
    const tri = (a, b, c, k) => {
      const n = FP.length / 3;
      FP.push(...a, ...b, ...c);
      for (let i = 0; i < 3; i++) FN.push(k, 1, 0);
      FI.push(n, n + 1, n + 2);
    };
    tri([-0.012, 0, 0], [0.012, 0, 0], [0, 1, 0], 0);
    // runde, flache Blütenblätter, die einander überlappen
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU,
        q = (o, R, y) => [Math.cos(a + o) * R, y, Math.sin(a + o) * R];
      tri([0, 1.01, 0], q(-0.54, 0.09, 1.03), q(0, 0.125, 1.035), 1);
      tri([0, 1.01, 0], q(0, 0.125, 1.035), q(0.54, 0.09, 1.03), 1);
    }
    tri([-0.03, 1.045, -0.02], [0.03, 1.045, -0.02], [0, 1.05, 0.035], 2);
    const fl = new T.BufferGeometry();
    fl.setAttribute('position', new T.Float32BufferAttribute(FP, 3));
    fl.setAttribute('normal', new T.Float32BufferAttribute(FN, 3));
    fl.setIndex(FI);
    this.fm = patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), {
      key: 'flower',
      vdecl: vd,
      vert:
        common +
        wind +
        `
 float md=smoothstep(.44,.70,fb(q*.055+9.));float pt=smoothstep(.60,.70,fb(q*.085+31.))*.62*(.35+uSeason.x*.8+uSeason.y*.65);float dn=max(pt,m2.b*1.4);
 // im Herbst liegt hier Laub, auch auf dem Wasser
 float li=step(.5,uSeason.z)*step(fract(iP.w*3.7),wa.r*1.25+.025+.30*step(gy,(${WL.toFixed(2)})))*step(m1.g,.35)*step(m2.g,.3);
 float k=keep*step(iP.w,dn)*(1.-uSeason.w)*step(uSeason.z*.7,iP.z+.12);
 float part=normal.x;float y=transformed.y;float hh=.16+.12*md+.22*iP.z;
 if(li>.5){float s=(1.+.7*iP.z)*smoothstep(.5,1.,uSeason.z);float an=iP.w*40.;transformed.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*transformed.xz*s*step(.9,y);transformed.y=max(gy+.02,(${WL.toFixed(2)})+.015)+(y-1.)*step(.9,y)*.7*iP.z;transformed.xz+=q;}
 else{transformed.xz*=(1.15+.5*iP.z)*k;transformed.y=y>.9?(hh+(y-1.)*1.3)*k:y*hh*k;transformed.xz+=wd*min(y,1.)*hh;transformed+=vec3(q.x,gy,q.y);}
 vX=q;vY=y;
 // je Fleck ein Farbklang aus zwei verwandten Tönen
 float hu=fract(fb(q*.028+5.)*4.3),h2=step(.55,fract(iP.z*7.));vec3 f=hu<.25?mix(vec3(.84,.79,.70),vec3(.86,.70,.30),h2):hu<.5?mix(vec3(.20,.17,.62),vec3(.44,.28,.70),h2):hu<.75?mix(vec3(.76,.24,.30),vec3(.86,.60,.58),h2):mix(vec3(.80,.27,.06),vec3(.86,.55,.10),h2);if(iP.w*23.-floor(iP.w*23.)<.08)f=vec3(.84,.80,.74);
 if(li>.5){f=mix(mix(vec3(.62,.33,.06),vec3(.60,.17,.035),fract(iP.z*5.)),vec3(.42,.08,.03),step(.8,fract(iP.w*11.)));part=1.;}
 vC=part<.5?vec3(.10,.22,.03):part<1.5?f:vec3(.75,.45,.05);`,
      fdecl: 'varying vec3 vC;varying float vY;varying vec2 vX;',
      frag: 'diffuseColor.rgb=vC;',
      emis: 'totalEmissiveRadiance+=diffuseColor.rgb*(lampL(vX)+vec3(.12)*(1.-uNight));',
    });
    mk(fl, 650, this.fm);
    stauden(this, scene, vd, common, wind);
  }
  // Sichtbare Kacheln und Grasdichte; q = Grasmenge, wl = Wasserhöhe, wenn gespiegelt wird
  lod(cam, q, wl = null, near = 70) {
    FR.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, M4.copy(cam.matrixWorld).invert()));
    this.lake = false; // Wasser im Bild?
    for (const [m, l] of [
      [this.mesh, this.tl.list],
      [this.far, this.tf.list],
    ]) {
      const g = m.geometry;
      g.clearGroups();
      for (const t of l) {
        if (FR.intersectsBox(t.box)) this.lake ||= t.box.min.y < WL;
        else {
          if (wl === null) continue;
          BX.copy(t.box);
          BX.min.y = 2 * wl - t.box.max.y;
          BX.max.y = 2 * wl - t.box.min.y;
          if (!FR.intersectsBox(BX)) continue;
        }
        // Ufer bleiben länger fein, sonst franst die Wasserlinie aus
        const d = t.box.distanceToPoint(cam.position) / (t.box.min.y < WL + 0.1 ? 2.5 : 1);
        g.addGroup(...(t.lv[d < near ? 0 : d < near * 1.8 ? 1 : 2] || t.lv[0]), t.reich ? 1 : 0);
      }
    }
    const wt = U.uWald.value?.nr,
      now = performance.now();
    if ((this.neu || wt !== this.wnr) && now > (this.nx || 0)) {
      this.neu = false;
      this.wnr = wt;
      this.nx = now + 250;
      sieve(this);
    }
    cam = cam.position;
    for (const m of this.chunks) {
      const d = hyp(cam.x - m.userData.cx, cam.y, cam.z - m.userData.cz);
      m.geometry.instanceCount = Math.ceil(m.userData.n * q * (m.material === this.fm && q < 1 ? 0.75 : 1) * clamp(1.35 - d / 115, 0.2, 1));
      if (m.userData.far) {
        m.geometry.instanceCount = Math.ceil(m.userData.n * Math.max(m.userData.fix, (q < 1 ? q * 0.85 : 1) * clamp(1.5 - d / m.userData.far)));
        m.visible = m.geometry.instanceCount > 0 && (!m.userData.wet || this.wet);
      }
    }
  }
}
