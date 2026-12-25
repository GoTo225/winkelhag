// Leben: Leute auf den Wegen, Schafe, Hühner, Enten, Vögel, Rauch, Wetter, Schmetterlinge, Glühwürmchen
import * as T from 'three';
import { G, Frame, K } from './geo.js';
import { U, GL, WL, SIZE } from './shade.js';
import { hex, vary, rng, lerp, clamp, TAU, hyp, inside, FOOT } from './util.js';
const CL = [hex(0xa33b2e), hex(0x35607f), hex(0x6f8a3c), hex(0xc08a35), hex(0x6b4a7a), hex(0x8a6a4a), hex(0x4f7a74), hex(0xd8ccb0)],
  SK = [hex(0xe8b995), hex(0xc98f68), hex(0x8a5a3c), hex(0xf0cbaa)];
function person(s) {
  const g = new G(s),
    r = rng(s, 8),
    f = new Frame(),
    c = r.p(CL),
    d = r.p(CL),
    sk = r.p(SK),
    h = r.r(0.88, 1.08),
    k = r.i(4);
  g.cyl(f, 0, 0.02, 0, k < 2 ? 0.27 : 0.17, 0.15, 0.75 * h, 8, c);
  g.cyl(f, 0, 0.72 * h, 0, 0.17, 0.12, 0.42 * h, 8, k === 1 ? hex(0xe9e1cc) : d);
  for (const e of [-1, 1]) {
    g.tube(f.p(e * 0.17, 1.08 * h, 0), f.p(e * 0.23, 0.68 * h, 0.1), 0.05, d, 5);
    g.sphere(f.p(e * 0.23, 0.66 * h, 0.11), 0.05, 0.05, 0.05, sk, 0, 5, 4);
  }
  g.sphere(f.p(0, 1.3 * h, 0), 0.145, 0.16, 0.145, sk, 0, 8, 6);
  if (k === 0) {
    g.sphere(f.p(0, 1.36 * h, -0.03), 0.165, 0.15, 0.165, r.p([hex(0x3a2417), hex(0xa8703a), hex(0xe9e1cc)]), 0, 8, 5);
  } else if (k === 1) {
    g.cyl(f, 0, 1.38 * h, 0, 0.3, 0.27, 0.03, 10, hex(0xcaa560));
    g.cyl(f, 0, 1.4 * h, 0, 0.16, 0.12, 0.12, 9, hex(0xcaa560));
  } else if (k === 2) g.cyl(f, 0, 1.32 * h, 0, 0.18, 0.03, 0.34, 8, d);
  else g.sphere(f.p(0, 1.39 * h, -0.02), 0.17, 0.13, 0.17, hex(0x4a2e1c), 0, 8, 5);
  const t = r.i(5);
  if (t === 0) {
    g.sphere(f.p(0.3, 0.52 * h, 0.14), 0.14, 0.11, 0.14, hex(0xb0834a), 0, 7, 4);
    for (let i = 0; i < 4; i++) g.sphere(f.p(0.3 + r.r(-0.07, 0.07), 0.62 * h, 0.14 + r.r(-0.07, 0.07)), 0.05, 0.05, 0.05, hex(0xc8452e), 0, 5, 3);
  } else if (t === 1) g.sphere(f.p(0, 0.98 * h, -0.24), 0.2, 0.24, 0.16, hex(0xb59d70), 0, 7, 5);
  else if (t === 2) g.tube(f.p(0.26, 0, 0.18), f.p(0.26, 1.5 * h, 0.14), 0.022, hex(0x6b4a2c), 4);
  return g.geometry();
}
function animal(k) {
  const g = new G(k.length + 5),
    f = new Frame(),
    r = rng(3, k.length);
  if (k === 'schaf') {
    for (let i = 0; i < 70; i++) {
      const y = r() * 2 - 1,
        a = r() * TAU,
        q = Math.sqrt(1 - y * y);
      g.sphere(f.p(Math.sin(a) * q * 0.22, 0.5 + y * 0.2, Math.cos(a) * q * 0.34), 0.09, 0.09, 0.09, vary(r, hex(0xeee7d6), 0.1), 0, 5, 4);
    }
    g.sphere(f.p(0, 0.62, 0.46), 0.1, 0.12, 0.15, hex(0x3a302a), 0, 7, 5);
    for (const x of [-0.12, 0.12]) {
      g.sphere(f.p(x, 0.68, 0.4), 0.07, 0.03, 0.04, hex(0x3a302a), 0, 5, 3);
      for (const z of [-0.2, 0.22]) g.cyl(f, x, 0, z, 0.035, 0.04, 0.36, 5, hex(0x3a302a));
    }
  } else if (k === 'ente') {
    const c = hex(0x8a7356);
    g.sphere(f.p(0, 0.06, 0), 0.15, 0.12, 0.24, c, 0, 8, 5);
    g.sphere(f.p(0, 0.12, -0.22), 0.07, 0.06, 0.1, hex(0xe9e1cc), 0, 6, 4);
    g.sphere(f.p(0, 0.28, 0.17), 0.08, 0.09, 0.09, hex(0x1f6b45), 0, 7, 5);
    g.cyl(f, 0, 0.12, 0.15, 0.07, 0.06, 0.12, 6, hex(0xeae4d4));
    g.box(f, 0, 0.25, 0.29, 0.07, 0.03, 0.1, hex(0xe0a030));
  } else {
    const c = hex(0xc98f4e);
    g.sphere(f.p(0, 0.22, 0), 0.12, 0.13, 0.17, c, 0, 7, 5);
    g.sphere(f.p(0, 0.36, 0.12), 0.065, 0.08, 0.065, c, 0, 6, 4);
    g.box(f, 0, 0.41, 0.12, 0.02, 0.07, 0.09, hex(0xd0302a));
    g.box(f, 0, 0.34, 0.19, 0.03, 0.03, 0.06, hex(0xe0a030));
    g.quad(f.p(-0.02, 0.22, -0.12), f.p(0.02, 0.22, -0.12), f.p(0.02, 0.46, -0.26), f.p(-0.02, 0.4, -0.22), hex(0x5a3a22));
    for (const x of [-0.05, 0.05]) g.cyl(f, x, 0, 0, 0.012, 0.012, 0.13, 4, hex(0xe0a030));
  }
  return g.geometry();
}
export class Life {
  constructor(scene, W) {
    this.s = scene;
    this.W = W;
    this.P = [...Array(18)].map((_, i) => person(i * 13 + 1));
    this.A = { schaf: animal('schaf'), ente: animal('ente'), huhn: animal('huhn') };
    this.people = [];
    this.beasts = [];
    // Vögel
    const n = 26;
    this.bp = new Float32Array(n * 12);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(this.bp, 3));
    const ix = [];
    for (let i = 0; i < n; i++) {
      const k = i * 4;
      ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    g.setIndex(ix);
    this.birds = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x23262c, side: T.DoubleSide }));
    this.birds.frustumCulled = false;
    scene.add(this.birds);
    // Rauch
    const q = new T.InstancedBufferGeometry();
    q.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    q.setIndex([0, 1, 2, 0, 2, 3]);
    this.sg = q;
    this.su = { ...U, uCol: { value: new T.Color() } };
    this.smoke = new T.Mesh(
      q,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: this.su,
        vertexShader:
          GL +
          `attribute vec4 iO;varying vec2 q;varying float a,r;void main(){q=position.xy;r=iO.w;float t=fract(uTime*(.055+.02*h21(iO.xz))+iO.w);a=smoothstep(0.,.12,t)*(1.-t)*(1.-t);vec3 p=iO.xyz+vec3(.55,0.,.35)*t*t*(3.+uWind*3.)+vec3(sin(t*9.+iO.w*40.)*.25*t,t*5.2,cos(t*8.+iO.w*50.)*.25*t);vec4 v=viewMatrix*vec4(p,1.);v.xy+=q*(.16+t*1.15);gl_Position=projectionMatrix*v;}`,
        fragmentShader:
          GL +
          `varying vec2 q;varying float a,r;uniform vec3 uCol;void main(){float d=length(q);float n=fb(q*1.6+r*30.+uTime*.12);float k=smoothstep(1.,.15,d+n*.55-.2);gl_FragColor=vec4(uCol*(.8+.3*q.y),k*a*.5);}`,
      }),
    );
    this.smoke.frustumCulled = false;
    this.smoke.renderOrder = 5;
    scene.add(this.smoke);
    this.setSmoke([]);
    // Teilchen: 0 Regen, 1 Schnee, 2 Laub, 3 Blüten, 4 Schmetterlinge, 5 Glühwürmchen
    const pg = new T.InstancedBufferGeometry();
    pg.setAttribute('position', q.attributes.position);
    pg.setIndex(q.index);
    const r = rng(9),
      pa = new Float32Array(2600 * 4).map(() => r());
    pg.setAttribute('iR', new T.InstancedBufferAttribute(pa, 4));
    this.parts = [2600, 1900, 150, 130, 46, 130].map((n, mode) => {
      const g = pg.clone();
      g.instanceCount = n;
      const u = { ...U, uC: { value: new T.Vector3() }, uA: { value: 0 }, uLit: { value: 1 }, uRt: { value: new T.Vector3() } };
      const m = new T.Mesh(
        g,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
          uniforms: u,
          defines: { MODE: mode },
          vertexShader:
            GL +
            `attribute vec4 iR;uniform vec3 uC;varying vec2 q;varying vec4 R;varying float al;void main(){q=position.xy;R=iR;al=1.;vec3 B=vec3(56.,30.,56.);float t=uTime;vec3 o;
#if MODE==0
 B=vec3(60.,34.,60.);o=iR.xyz*B-vec3(t*2.,t*24.*(1.+iR.w*.3),t);
#elif MODE==1
 o=iR.xyz*B+vec3(sin(t*.7+iR.w*20.)*.9+t*.5,-t*(1.3+iR.w),cos(t*.6+iR.w*30.)*.9);
#elif MODE<4
 o=iR.xyz*vec3(56.,12.,56.)+vec3(t*1.3+sin(t*1.2+iR.w*20.)*1.2,-t*(.65+iR.w*.4),cos(t+iR.w*30.)*1.2);B=vec3(56.,12.,56.);
#else
 o=iR.xyz*B+vec3(sin(t*.35+iR.w*40.)*3.+sin(t*1.1+iR.x*50.),0.,cos(t*.3+iR.w*60.)*3.+cos(t*1.3+iR.z*50.));
#endif
 vec3 p=mod(o-uC+B*.5,B)-B*.5+uC;
#if MODE>=4
 float gy=texture2D(uHt,wuv(p.xz)).r;p.y=max(gy,${WL.toFixed(1)})+.5+iR.y*1.2+sin(t*2.+iR.w*30.)*.25;al=inW(p.xz);
#elif MODE>=2
 p.y=mod(o.y,12.)+texture2D(uHt,wuv(p.xz)).r;
#else
 p.y=mod(o.y,B.y)-1.;
#endif
 vec4 v=viewMatrix*vec4(p,1.);
#if MODE==0
 v.xy+=vec2(q.x*.011+q.y*.03,q.y*.42);
#elif MODE==1
 v.xy+=q*(.045+iR.w*.05);
#elif MODE<4
 float a=t*(1.+iR.w*2.)+iR.x*40.;v.xyz+=vec3(q.x*cos(a),q.y*.8,q.x*sin(a))*.12;
#elif MODE==4
 float f=abs(sin(t*9.+iR.w*30.));v.xy+=vec2(q.x*(.25+.75*f),q.y+abs(q.x)*.4)*.13;
#else
 v.xy+=q*.17;al*=smoothstep(.2,1.,sin(t*(1.+iR.w)+iR.x*50.));
#endif
 gl_Position=projectionMatrix*v;}`,
          fragmentShader:
            GL +
            `varying vec2 q;varying vec4 R;varying float al;uniform float uA,uLit;void main(){float d=length(q);vec4 c;
#if MODE==0
 c=vec4(vec3(.75,.83,.92)*uLit,.30*(1.-abs(q.y)));
#elif MODE==1
 c=vec4(vec3(.95,.97,1.)*uLit,smoothstep(1.,.35,d)*.9);
#elif MODE==2
 if(abs(q.x)+q.y*q.y>.8)discard;c=vec4(mix(vec3(.62,.13,.03),vec3(.85,.52,.08),R.w)*uLit,.95);
#elif MODE==3
 if(abs(q.x)*1.3+q.y*q.y>.8)discard;c=vec4(vec3(.95,.70,.78)*uLit,.9);
#elif MODE==4
 float w=length(vec2(abs(q.x)-.5,q.y*.7-.1));if(w>.5)discard;c=vec4((R.w<.35?vec3(.95,.85,.35):R.w<.65?vec3(.92,.92,.88):vec3(.35,.5,.9))*uLit*(w>.38?.35:1.),1.);
#else
 c=vec4(vec3(1.6,2.1,.45)*2.2,smoothstep(1.,.0,d)*smoothstep(1.,.0,d));
#endif
 c.a*=uA*al;if(c.a<.004)discard;gl_FragColor=c;}`,
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = 6;
      scene.add(m);
      return m;
    });
  }
  setSmoke(l) {
    const a = [],
      r = rng(4);
    for (const p of l) for (let i = 0; i < 11; i++) a.push(p[0], p[1], p[2], (i + r() * 0.6) / 11);
    this.sg.setAttribute('iO', new T.InstancedBufferAttribute(new Float32Array(a.length ? a : 4), 4));
    this.sg.instanceCount = a.length / 4;
    this.sg._maxInstanceCount = undefined;
  }
  settle() {
    const W = this.W,
      sm = [];
    for (const n of W.M.values()) sm.push(...n.out.smoke);
    this.setSmoke(sm);
    const homes = W.items.filter((i) => FOOT[i.t]).length,
      len = W.paths.reduce((s, p) => s + p.pts.at(-1).s, 0),
      want = Math.min(46, Math.floor(Math.min(homes * 1.1, len / 7)));
    while (this.people.length > want) this.s.remove(this.people.pop().m);
    while (this.people.length < want) {
      const m = new T.Mesh(this.P[(Math.random() * 18) | 0], W.mat);
      m.castShadow = true;
      this.s.add(m);
      this.people.push({ m, v: 0.75 + Math.random() * 0.6, ph: Math.random() * 9, side: Math.random() - 0.5 });
    }
    for (const p of this.people)
      if (!W.paths.includes(p.p)) {
        p.p = null;
      }
    const T_ = W.T,
      free = (x, z) => !W.items.some((b) => (FOOT[b.t] || b.t === 'field') && inside(b, x, z, 0.7)) && !W.pathNear(x, z, 0.4);
    this.free = free;
    const cnt = { schaf: 0, ente: 0, huhn: 0 };
    const wants = { schaf: Math.min(16, 4 + homes), ente: T_.wet ? 12 : 0, huhn: Math.min(14, homes) };
    this.beasts = this.beasts.filter((b) => {
      const ok = b.k === 'ente' ? T_.h(b.x, b.z) < WL - 0.25 : T_.h(b.x, b.z) > WL + 0.1 && free(b.x, b.z);
      if (!ok || cnt[b.k] >= wants[b.k]) {
        this.s.remove(b.m);
        return false;
      }
      cnt[b.k]++;
      return true;
    });
    const hs = W.items.filter((i) => i.t === 'house' || i.t === 'barn');
    let hx = (Math.random() - 0.5) * 70,
      hz = (Math.random() - 0.5) * 70;
    for (const k in wants)
      for (let i = 0; i < 150 && cnt[k] < wants[k]; i++) {
        let x, z;
        if (k === 'huhn') {
          const h = hs[(Math.random() * hs.length) | 0];
          x = h.x + (Math.random() - 0.5) * 14;
          z = h.z + (Math.random() - 0.5) * 14;
        } else if (k === 'schaf') {
          if (i % 25 === 24) {
            hx = (Math.random() - 0.5) * 80;
            hz = (Math.random() - 0.5) * 80;
          }
          x = hx + (Math.random() - 0.5) * 13;
          z = hz + (Math.random() - 0.5) * 13;
        } else {
          x = (Math.random() - 0.5) * 110;
          z = (Math.random() - 0.5) * 110;
        }
        const h = T_.h(x, z);
        if (
          hyp(x, z) > 57 ||
          (k === 'ente'
            ? h > WL - 0.45
            : h < WL + 0.2 ||
              !free(x, z) ||
              (k === 'schaf' && W.items.some((b) => (FOOT[b.t] || b.t === 'deco') && inside({ ...b, r: b.r || (b.w ? 0 : 0.5) }, x, z, 5))))
        )
          continue;
        const m = new T.Mesh(this.A[k], W.mat);
        m.castShadow = true;
        this.s.add(m);
        const s = k === 'schaf' ? 0.85 + Math.random() * 0.3 : 1;
        m.scale.setScalar(s);
        this.beasts.push({ k, m, x, z, a: Math.random() * TAU, t: Math.random() * 4, go: 0, hx: x, hz: z });
        cnt[k]++;
      }
  }
  tick(t, dt, cam, tgt, env) {
    const W = this.W,
      night = U.uNight.value,
      wetness = env.rain;
    this.people.forEach((p, i) => {
      if (!W.paths.length) {
        p.m.visible = false;
        return;
      }
      if (!p.p) {
        p.p = W.paths[(Math.random() * W.paths.length) | 0];
        p.s = Math.random() * p.p.pts.at(-1).s;
        p.d = Math.random() < 0.5 ? -1 : 1;
      }
      const vis = i / this.people.length >= night * 0.72 + wetness * 0.3;
      p.m.visible = vis && hyp(tgt.x - p.m.position.x, tgt.z - p.m.position.z) < 110;
      if (!vis) return;
      const L = p.p.pts,
        end = L.at(-1).s;
      if (p.wait > 0) {
        p.wait -= dt;
        p.m.rotation.y += Math.sin(t * 0.7 + i) * dt * 0.3;
        return;
      }
      p.s += p.d * p.v * dt * (1 + wetness * 0.6);
      if (p.s < 0 || p.s > end) {
        p.s = clamp(p.s, 0, end);
        const q = L[p.d > 0 ? L.length - 1 : 0],
          c = this.cross(q, p.p, 2.6);
        if (c) {
          p.p = c.p;
          p.s = c.s;
          p.d = Math.random() < 0.5 ? 1 : -1;
        } else p.d *= -1;
        return;
      }
      const k = Math.min(L.length - 2, (p.s / 0.5) | 0);
      if (k !== p.k) {
        p.k = k;
        if (k % 6 === 0 && Math.random() < 0.32) {
          const c = this.cross(L[k], p.p, 1);
          if (c && Math.random() < 0.6) {
            p.p = c.p;
            p.s = c.s;
            p.d = Math.random() < 0.5 ? 1 : -1;
            return;
          }
        }
        if (Math.random() < 0.004) p.wait = 2 + Math.random() * 7;
      }
      const a = L[k],
        b = L[k + 1],
        u = clamp((p.s - a.s) / (b.s - a.s || 1)),
        o = p.side * (p.p.w - 0.9),
        x = lerp(a.x, b.x, u) - a.tz * o,
        z = lerp(a.z, b.z, u) + a.tx * o,
        m = p.m;
      const f = 1 - Math.exp(-dt * 7),
        far = hyp(m.position.x - x, m.position.z - z) > 4;
      m.position.set(
        far ? x : lerp(m.position.x, x, f),
        lerp(a.y, b.y, u) + Math.abs(Math.sin(t * 7 * p.v + p.ph)) * 0.06,
        far ? z : lerp(m.position.z, z, f),
      );
      const w = Math.atan2(a.tx * p.d, a.tz * p.d);
      let dw = (w - m.rotation.y) % TAU;
      if (dw > Math.PI) dw -= TAU;
      if (dw < -Math.PI) dw += TAU;
      m.rotation.y += dw * Math.min(1, dt * 7);
      m.rotation.z = Math.sin(t * 7 * p.v + p.ph) * 0.06;
    });
    for (const b of this.beasts) {
      b.t -= dt;
      if (b.t < 0) {
        b.go = Math.random() < (b.k === 'huhn' ? 0.75 : 0.5) ? 1 : 0;
        b.t = 1.5 + Math.random() * (b.k === 'huhn' ? 2 : 5);
        if (hyp(b.x - b.hx, b.z - b.hz) > 6) b.a = Math.atan2(b.hx - b.x, b.hz - b.z);
        else b.a += (Math.random() - 0.5) * 2.4;
      }
      if (b.go) {
        const v = { schaf: 0.35, ente: 0.42, huhn: 0.6 }[b.k] * dt,
          x = b.x + Math.sin(b.a) * v * 3,
          z = b.z + Math.cos(b.a) * v * 3,
          h = W.T.h(x + Math.sin(b.a) * 0.4, z + Math.cos(b.a) * 0.4);
        if (b.k === 'ente' ? h < WL - 0.3 : h > WL + 0.12 && this.free(x, z)) {
          b.x += Math.sin(b.a) * v;
          b.z += Math.cos(b.a) * v;
        } else {
          b.a += 1.7;
          b.go = 0;
        }
      }
      let d = (b.a - b.m.rotation.y) % TAU;
      if (d > Math.PI) d -= TAU;
      if (d < -Math.PI) d += TAU;
      b.m.rotation.y += d * Math.min(1, dt * 3);
      b.m.position.set(
        b.x,
        b.k === 'ente' ? WL + Math.sin(t * 2 + b.hx) * 0.025 : W.T.h(b.x, b.z) + (b.go ? Math.abs(Math.sin(t * 9 + b.hx)) * 0.04 : 0),
        b.z,
      );
      b.m.rotation.x = b.go || b.k === 'ente' ? 0 : Math.max(0, Math.sin(t * (b.k === 'huhn' ? 5 : 0.8) + b.hx)) * (b.k === 'huhn' ? 0.5 : 0.14);
    }
    this.birds.visible = night < 0.6 && !env.rain;
    if (this.birds.visible) {
      for (let i = 0; i < 26; i++) {
        const f = (i / 9) | 0,
          a = t * (0.1 + f * 0.025) + f * 2.3 + (i % 9) * 0.045,
          R = 34 + f * 15 + (i % 3) * 1.6,
          x = Math.cos(a) * R + Math.sin(t * 0.13 + f) * 10,
          z = Math.sin(a) * R,
          y = 19 + f * 5 + Math.sin(t * 0.7 + i) * 0.8,
          fx = -Math.sin(a),
          fz = Math.cos(a),
          w = Math.sin(t * (6 + (i % 3)) + i) * 0.32 * (Math.sin(t * 0.5 + i) > -0.3 ? 1 : 0.2),
          s = hyp(x - cam.x, y - cam.y, z - cam.z) < 20 ? 0 : 0.34;
        this.bp.set(
          [
            x + fx * s * 0.55,
            y,
            z + fz * s * 0.55,
            x - fz * s,
            y + w,
            z + fx * s,
            x - fx * s * 0.4,
            y,
            z - fz * s * 0.4,
            x + fz * s,
            y + w,
            z - fx * s,
          ],
          i * 12,
        );
      }
      this.birds.geometry.attributes.position.needsUpdate = true;
    }
    const S = U.uSeason.value,
      day = 1 - night,
      lit = 0.3 + day * 0.75,
      A = [
        env.rain * (1 - U.uSnow.value),
        env.snowfall,
        S.z * 0.95 * (1 - env.rain),
        S.x * 0.9 * (1 - env.rain),
        (S.x + S.y) * day * (1 - env.rain),
        (S.y + S.x * 0.4) * night * (1 - env.rain),
      ];
    this.parts.forEach((m, i) => {
      m.visible = A[i] > 0.02;
      const u = m.material.uniforms;
      u.uA.value = A[i];
      u.uC.value.set(tgt.x, 0, tgt.z);
      u.uLit.value = lit;
    });
    this.su.uCol.value.setRGB(0.8, 0.78, 0.78).multiplyScalar(0.16 + day * 0.85);
  }
  cross(q, not, m) {
    const l = [];
    for (const p of this.W.paths) {
      if (p === not) continue;
      let b = null;
      for (const s of p.pts) {
        const d = hyp(s.x - q.x, s.z - q.z);
        if (d < p.w / 2 + m && (!b || d < b.d)) b = { d, s: s.s, p };
      }
      if (b) l.push(b);
    }
    return l[(Math.random() * l.length) | 0];
  }
}
