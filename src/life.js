// Leben: Bühne für Leute, Tiere, Wagen und Fest, dazu Vogelschwarm, Rauch, Wetter, Schmetterlinge, Glühwürmchen
import * as T from 'three';
import { U, GL, WL } from './shade.js';
import { rng, hyp } from './util.js';
import { Cast } from './rig.js';
import { Nav } from './nav.js';
import { People } from './people.js';
import { Beasts } from './beasts.js';
import { Wheels } from './wheels.js';
import { Festival } from './festival.js';
export class Life {
  constructor(scene, W) {
    this.s = scene;
    this.W = W;
    this.nav = new Nav(W);
    const C = (this.C = new Cast(scene));
    this.people = new People(C, W, this.nav);
    this.beasts = new Beasts(C, W, this.nav);
    this.wheels = new Wheels(C, W, this.nav, this.people.crew);
    this.fest = new Festival(scene, W, this.nav, this.people, this.wheels);
    C.build();
    this.glow = this.pools(scene);
    this.need = 0;
    this.cost = 0;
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
    // alles andere erst, wenn kurz Ruhe ist: beim Ziehen meldet sich die Welt in jedem Bild
    this.need = performance.now() + (this.nav.v ? 260 : 0);
  }
  // Lichtkreise am Boden unter getragenen Laternen
  pools(scene) {
    const p = new T.PlaneGeometry(2, 2, 8, 8),
      g = new T.InstancedBufferGeometry();
    g.setAttribute('position', p.attributes.position);
    g.setIndex(p.index);
    const a = new T.InstancedBufferAttribute(new Float32Array(48 * 4), 4);
    a.setUsage(T.DynamicDrawUsage);
    g.setAttribute('iG', a);
    g.instanceCount = 0;
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
        uniforms: { ...U },
        vertexShader:
          GL +
          'attribute vec4 iG;varying vec2 q;varying float s;void main(){q=position.xy;s=iG.x+iG.y;vec2 p=iG.xy+q*iG.z;float y=max(texture2D(uHt,wuv(p)).r,iG.w-1.6)+.07;gl_Position=projectionMatrix*viewMatrix*vec4(p.x,y,p.y,1.);}',
        fragmentShader:
          GL +
          'varying vec2 q;varying float s;void main(){float d=length(q);float k=pow(max(0.,1.-d),2.2);gl_FragColor=vec4(vec3(1.,.5,.17)*k*.3*uNight*(1.-.4*uSnow)*(.92+.08*sin(uTime*6.+s)),1.);}',
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = 3;
    scene.add(m);
    return m;
  }
  crowd(t, dt, env) {
    dt = Math.max(dt, 1e-3);
    const now = performance.now(),
      sig = this.W.items.length + this.W.tv * 1e4;
    // auch reines Löschen und Graben ändert, wo man gehen kann
    if (sig !== this.sig) {
      this.sig = sig;
      this.need = now + 300;
    }
    if (this.need && now > this.need && !this.W.queue.length) {
      this.need = 0;
      this.nav.build();
      this.wheels.build();
      this.people.build();
      this.beasts.boats = this.wheels.boats;
      this.beasts.build(this.people);
      this.fest.build();
      this.people.ready = true;
      this.buildMs = performance.now() - now;
    }
    if (!this.people.ready) return;
    this.nav.tick(0.5);
    this.fest.tick(t, dt, env);
    this.people.tick(t, dt, env);
    this.wheels.tick(t, dt, env, this.people);
    this.beasts.tick(t, dt, env);
    if (this.fest.c) this.fest.glow(this.people.glow);
    this.C.flush();
    const G = this.people.glow,
      g = this.glow.geometry,
      n = Math.min(48, G.length),
      a = g.attributes.iG;
    for (let i = 0; i < n; i++) a.array.set(G[i], i * 4);
    a.needsUpdate = n > 0;
    g.instanceCount = n;
    this.glow.visible = n > 0 && env.night > 0.02;
    this.cost = this.cost * 0.98 + (performance.now() - now) * 0.02;
  }
  tick(t, dt, cam, tgt, env) {
    const night = U.uNight.value;
    this.crowd(t, dt, env);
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
}
