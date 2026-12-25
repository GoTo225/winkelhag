import * as T from 'three';
import { U, GL, SIZE, WL, patch } from './shade.js';
import { fbm, clamp, lerp, smooth, hyp, rng, TAU } from './util.js';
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
    this.H = new Float32Array(N * N);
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
    U.uM1.value = this.t1;
    U.uM2.value = this.t2;
    const mat = patch(new T.MeshStandardMaterial({ roughness: 0.95 }), {
      key: 'ground',
      vdecl: 'varying vec3 vW,vG;',
      vert: 'vW=position;vG=normal;',
      fdecl: 'varying vec3 vW,vG;',
      frag: `
 vec2 p=vW.xz;float iw=inW(p);vec4 m1=texture2D(uM1,wuv(p))*iw,m2=texture2D(uM2,wuv(p))*iw;float up=normalize(vG).y;
 vec3 c=grassC(p)*.80;float n=fb(p*2.2),n3=fb(p*7.);
 vec3 dirt=mix(vec3(.20,.125,.065),vec3(.33,.22,.12),n);
 vec3 rock=mix(vec3(.19,.17,.14),vec3(.36,.33,.28),fb(vec2(p.x+p.y,vW.y*3.)*1.3));
 c=mix(c,rock,smoothstep(.80,.66,up+(n-.5)*.16));
 float sh=smoothstep(.42,.05,vW.y-(${WL.toFixed(2)})+(n-.5)*.35);c=mix(c,mix(vec3(.42,.32,.18),vec3(.16,.13,.07),smoothstep(0.,-.8,vW.y-(${WL.toFixed(2)}))),sh);
 c=mix(c,dirt*.75,smoothstep(.25,.75,m1.g+(n-.5)*.5)*.8);
 float so=smoothstep(.4,.6,m2.g+(n-.5)*.15);c=mix(c,vec3(.155,.092,.05)*(.7+.6*n3),so);
 float pe=smoothstep(.36,.60,m1.r+(n-.5)*.42);
 if(pe>.002){vec2 q=p*1.55+fb(p*.8)*.35,iq=floor(q),fq=fract(q),io=vec2(0.);float d1=9.,d2=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j)),r=o+textureLod(uNz,(iq+o+.5)/256.,0.).rg*.8+.1-fq;float d=dot(r,r);if(d<d1){d2=d1;d1=d;io=o;}else if(d<d2)d2=d;}float id=textureLod(uNz,(iq+io+9.5)/256.,0.).r;
 float ed=sqrt(d2)-sqrt(d1);vec3 st=mix(vec3(.30,.265,.22),vec3(.50,.45,.375),id)*(.85+.3*n3);st*=.72+.28*smoothstep(.02,.35,ed);
 vec3 joint=mix(dirt*.75,grassC(p)*.7,smoothstep(.45,.7,n));
 vec3 cob=mix(joint,st,smoothstep(.05,.13,ed));vec3 dp=dirt*(1.05+.25*sin(n3*6.));dp=mix(dp,st,step(.80,id)*smoothstep(.12,.2,ed)*.7);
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
    this.mesh = new T.Mesh(g, [mat]);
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
      op.setY(i, r < 71 ? -9 : base(x, z) - (r < 78 ? 0.35 : 0));
    }
    o.computeVertexNormals();
    this.tf = tiles(o, 151, 10, [1], (...q) => q.every((i) => Math.max(Math.abs(op.getX(i)), Math.abs(op.getZ(i))) < 71));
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
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) this.H[j * N + i] = base(i * S - SIZE / 2, j * S - SIZE / 2);
  }
  h(x, z) {
    const u = clamp((x + SIZE / 2) / S, 0, N - 1.001),
      v = clamp((z + SIZE / 2) / S, 0, N - 1.001),
      i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      H = this.H,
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
          H = this.H;
        if (mode === 'up') H[a] = Math.min(14, H[a] + amt * f);
        else if (mode === 'down') H[a] = Math.max(-3, H[a] - amt * f);
        else if (mode === 'flat') H[a] = lerp(H[a], ref, clamp(f * amt * 2));
        else if (mode === 'dig') {
          const t = WL - 1.15 + 1.0 * d * d;
          if (H[a] > t) H[a] = lerp(H[a], t, clamp(smooth(1, 0.45, d) * amt));
        }
      }
    this.update(x - r, z - r, x + r, z + r);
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
 void main(){vec2 p=vW.xz;float dep=vW.y-texture2D(uHt,wuv(p)).r;if(dep<-.02)discard;float e=.12,a=rip(p),dx=rip(p+vec2(e,0))-a,dz=rip(p+vec2(0,e))-a;
 float ice=smoothstep(.75,1.,uSnow);vec3 n=normalize(vec3(-dx*.55*(1.-ice*.9),1.,-dz*.55*(1.-ice*.9)));
 #ifdef RAIN
 #endif
 vec2 rg=p*2.;vec2 id=floor(rg);float rt=fract(uTime*1.3+h21(id));float rr=length(fract(rg)-.5);n.xz+=uWet*(fract(rg)-.5)*4.*smoothstep(.06,.0,abs(rr-rt*.5))*(1.-rt)*(1.-ice);
 vec3 V=normalize(cameraPosition-vW);float fr=.05+.95*pow(1.-max(dot(n,V),0.),4.);
 vec2 uv=vR.xy/vR.w+n.xz*.09;vec3 re=texture2D(uR,clamp(uv,.002,.998)).rgb;
 vec3 deep=vec3(.018,.095,.095),shal=vec3(.10,.24,.17);float day=1.-uNight*.9;vec3 c=mix(shal,deep,smoothstep(0.,1.1,dep))*day*(.6+uSky*.9);
 c=mix(c,re,clamp(fr+.10,0.,.92));vec3 h=normalize(V+uSun);c+=uSunC*pow(max(dot(n,h),0.),340.)*2.2*(1.-ice);
 float fo=smoothstep(.17,.02,dep+(vn(p*5.+uTime*.35)-.5)*.13+sin(uTime*1.1+dep*30.)*.02);c=mix(c,vec3(.75,.8,.78)*day,fo*.45);
 c=mix(c,vec3(.55,.68,.76)*day*(.8+.3*fb(p*3.)),ice*.78);
 c+=lampL(p)*.06;float al=mix(smoothstep(-.02,.45,dep)*.55+.42,1.,max(fr,ice));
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
        w = 0.028,
        h = 0.7 + r() * 0.5,
        lx = Math.cos(a) * 0.13,
        lz = Math.sin(a) * 0.13,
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
 float keep=step(m1.r,.30+iP.z*.14)*step(m1.g,.25+iP.z*.25)*step(m2.g,.3)*step(${(WL + 0.22).toFixed(2)}+iP.z*.15,gy)*step(sl,.62);`;
    const wind = `float gu=fb(q*.07-uTime*vec2(.35,.22));vec2 wd=vec2(.8,.5)*(gu-.32)*1.1*uWind+vec2(sin(uTime*2.7+iP.w*30.),cos(uTime*2.3+iP.z*30.))*.05*uWind;`;
    this.gm = patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), {
      key: 'grass',
      vdecl: vd,
      vert:
        common +
        wind +
        `
 float tall=.24+.42*smoothstep(.42,.75,fb(q*.13+9.))+.1*iP.w;tall*=keep*(1.-uSnow*.62)*(1.-smoothstep(.0,.3,m1.g)*.4);float y=transformed.y;float an=iP.z*6.28;transformed.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*transformed.xz*(keep*(1.+.5*iP.w)*(1.+.7*smoothstep(50.,120.,distance(vec3(q.x,gy,q.y),uEye))));
 transformed.y=y*tall;transformed.xz+=wd*y*y*tall;transformed+=vec3(q.x,gy-.02,q.y);vY=y;vX=q;vC=grassC(q)*(.66+.62*y)*(.86+.3*iP.w);vC=mix(vC,vC*vec3(1.35,1.18,.7),step(.8,iP.w)*y*.7);`,
      fdecl: 'varying vec3 vC;varying float vY;varying vec2 vX;',
      frag: 'diffuseColor.rgb=mix(vC,vec3(.80,.86,.95),uSnow*smoothstep(.2,.8,vY)*.8)*(1.-uWet*.22);',
      emis: 'totalEmissiveRadiance+=diffuseColor.rgb*(lampL(vX)+vec3(.05,.06,.01)*vY*(1.-uNight));',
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
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU,
        b = a + 0.62,
        c = a - 0.62,
        R = 0.085;
      tri([0, 0.98, 0], [Math.cos(c) * R * 0.8, 1.03, Math.sin(c) * R * 0.8], [Math.cos(a) * R * 1.3, 1.05, Math.sin(a) * R * 1.3], 1);
      tri([0, 0.98, 0], [Math.cos(a) * R * 1.3, 1.05, Math.sin(a) * R * 1.3], [Math.cos(b) * R * 0.8, 1.03, Math.sin(b) * R * 0.8], 1);
    }
    tri([-0.03, 1.05, -0.02], [0.03, 1.05, -0.02], [0, 1.06, 0.035], 2);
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
 float pt=smoothstep(.60,.74,fb(q*.11+31.))*.55*(.4+uSeason.x*1.2+uSeason.y*.7);float dn=max(pt,m2.b*1.4);float k=keep*step(iP.w,dn)*(1.-uSeason.w)*step(uSeason.z*.6,iP.z+.15);
 float part=normal.x;float y=transformed.y;float hh=.32+.28*iP.z;transformed.xz*=1.35*k;transformed.y=y>.9?(hh+(y-1.)*1.3)*k:y*hh*k;transformed.xz+=wd*min(y,1.)*hh;transformed+=vec3(q.x,gy,q.y);vX=q;vY=y;
 float hu=fract(fb(q*.09)*3.+iP.z*.35);vec3 f=hu<.2?vec3(.80,.10,.07):hu<.4?vec3(.88,.86,.80):hu<.58?vec3(.90,.62,.07):hu<.78?vec3(.30,.22,.72):vec3(.86,.34,.52);vC=part<.5?vec3(.10,.22,.03):part<1.5?f:vec3(.75,.45,.05);`,
      fdecl: 'varying vec3 vC;varying float vY;varying vec2 vX;',
      frag: 'diffuseColor.rgb=vC;',
      emis: 'totalEmissiveRadiance+=diffuseColor.rgb*(lampL(vX)+vec3(.12)*(1.-uNight));',
    });
    mk(fl, 650, this.fm);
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
        g.addGroup(...(t.lv[d < near ? 0 : d < near * 1.8 ? 1 : 2] || t.lv[0]), 0);
      }
    }
    cam = cam.position;
    for (const m of this.chunks) {
      const d = hyp(cam.x - m.userData.cx, cam.y, cam.z - m.userData.cz);
      m.geometry.instanceCount = Math.ceil(m.userData.n * q * clamp(1.35 - d / 115, 0.2, 1));
    }
  }
}
