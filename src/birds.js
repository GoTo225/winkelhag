// Vögel: kleine Trupps sitzen auf Firsten, picken auf der Wiese, fliegen auf und ziehen weiter. Dazu ein Schwarm hoch oben.
import * as T from 'three';
import { F, FX } from './fx.js';
import { WL } from './shade.js';
import { hyp, clamp, lerp, TAU } from './util.js';
const TEAM = 9,
  HIGH = 8,
  N = TEAM * 3 + HIGH,
  rr = (a, b) => a + Math.random() * (b - a);
// aW = Teil (0 Körper, 1 linker, 2 rechter Flügel, 3 Schwanz) und Farbzone
function shape() {
  const P = [],
    A = [],
    I = [],
    q = (part, w, l) => {
      const n = P.length / 3;
      for (const v of l) {
        P.push(...v);
        A.push(part, w);
      }
      for (let i = 1; i < l.length - 1; i++) I.push(n, n + i, n + i + 1);
    };
  // Rumpf aus Ringen [z, Halbmesser, y], Schnabel vorn
  const R = [
      [-0.42, 0.02, 0.05],
      [-0.2, 0.13, 0.02],
      [0.06, 0.17, 0],
      [0.26, 0.12, 0.05],
      [0.38, 0.105, 0.11],
      [0.5, 0.05, 0.11],
      [0.6, 0.005, 0.09],
    ],
    M = 6,
    p = (r, i) => [Math.sin((i / M) * TAU) * r[1], Math.cos((i / M) * TAU) * r[1] + r[2], r[0]];
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < M; i++) q(0, j === 5 ? 2 : j > 2 ? 1 : 0, [p(R[j], i), p(R[j], i + 1), p(R[j + 1], i + 1), p(R[j + 1], i)]);
  q(3, 0, [
    [-0.05, 0.05, -0.34],
    [0.05, 0.05, -0.34],
    [0.12, 0.05, -0.72],
    [-0.12, 0.05, -0.72],
  ]);
  for (const s of [-1, 1]) {
    const w = s < 0 ? 1 : 2;
    q(w, 0, [
      [s * 0.1, 0.09, 0.2],
      [s * 0.5, 0.09, 0.26],
      [s * 0.5, 0.09, -0.1],
      [s * 0.1, 0.09, -0.16],
    ]);
    q(w, 1, [
      [s * 0.5, 0.09, 0.26],
      [s * 0.95, 0.09, 0.08],
      [s * 1.02, 0.09, -0.14],
      [s * 0.5, 0.09, -0.1],
    ]);
  }
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('aW', new T.Float32BufferAttribute(A, 2));
  g.setIndex(I);
  return g;
}
export class Birds {
  constructor(scene, fx) {
    this.fx = fx;
    this.lines = [];
    const g = shape();
    this.at = [0, 1, 2].map((i) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4);
      a.setUsage(T.DynamicDrawUsage);
      g.setAttribute('i' + 'ABC'[i], a);
      return a;
    });
    this.mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: F,
        vertexShader:
          FX +
          `attribute vec2 aW;attribute vec4 iA,iB,iC;varying vec3 w;varying vec3 c;
// iA Ort, Richtung; iB Flügelwinkel, gefaltet, Nicken, Größe; iC Farbe, Neigung
void main(){vec3 p=position;float f=iB.y;
 if(aW.x>.5&&aW.x<2.5){float s=aW.x<1.5?-1.:1.;float x=abs(p.x)-.1;float a=iB.x*(1.-f),b=a*.55-.12;vec2 h=vec2(cos(a),sin(a));vec2 o=min(x,.4)*h+max(0.,x-.4)*vec2(cos(a+b),sin(a+b));vec3 fly=vec3(s*(.1+o.x),p.y+o.y,p.z);vec3 sit=vec3(s*(.135+.03*x),p.y+.02-(p.z>.05?0.:.05)-x*.03,.14-x*.52+p.z*.35);p=mix(fly,sit,f);}
 if(aW.x>2.5)p.x*=mix(1.5,.8,f);
 float n=iB.z,ro=iC.w;p.xy=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*p.xy;p.yz=mat2(cos(n),-sin(n),sin(n),cos(n))*p.yz;
 float y=iA.w;p=vec3(p.x*cos(y)+p.z*sin(y),p.y,-p.x*sin(y)+p.z*cos(y));float D=distance(iA.xyz,cameraPosition);
 // was zwischen Kamera und Dorf fliegt, bleibt unsichtbar, sonst stehen große Schatten im Bild
 w=iA.xyz+p*iB.w*smoothstep(.58,.74,D/distance(uC,cameraPosition))*(1.+smoothstep(40.,120.,D)*.6);
 c=iC.rgb*(aW.x>.5?(aW.y>.5?.72:.9):aW.y>1.5?.0:aW.y>.5?1.12:1.)+(aW.x<.5&&aW.y>1.5?vec3(.75,.45,.12):vec3(0.));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
        fragmentShader:
          FX +
          `varying vec3 w,c;void main(){vec3 n=normalize(cross(dFdx(w),dFdy(w)));if(dot(n,cameraPosition-w)<0.)n=-n;vec3 l=uAmb*(.8+.3*n.y)+uSunC*(max(0.,dot(n,uDir))*.85+.1)*pool(w);float d=distance(w,cameraPosition);gl_FragColor=vec4(mix(c*l,uFogC,1.-exp(-d*d*uFog*uFog)),1.);}`,
      }),
    );
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    const kinds = [
      [[0.36, 0.25, 0.16], [0.48, 0.37, 0.25], 0.27], // Spatzen
      [[0.86, 0.85, 0.83], [0.6, 0.62, 0.68], 0.4], // Tauben
      [[0.3, 0.22, 0.17], [0.55, 0.33, 0.2], 0.25], // Finken
    ];
    this.G = kinds.map(([a, b, s], g) => ({
      g,
      s,
      st: 'neu',
      t: 1 + g * 2,
      at: null,
      line: null,
      L: [...Array(TEAM)].map((_, i) => ({
        i,
        o: Math.random() * 60,
        c: a.map((v, k) => lerp(v, b[k], Math.random() < 0.35 ? 1 : Math.random() * 0.3)),
        s: s * rr(0.9, 1.12),
        a: rr(0, TAU),
        ta: 0,
        p: [0, 0, 0],
        q: null,
        to: null,
        on: false,
        fold: 1,
        fl: 0,
        h: rr(0, 3),
        jump: 1,
      })),
    }));
    this.v = 1;
  }
  // Ziel suchen: First oder Wiese, je Vogel [x, y, z, 1 auf dem Dach]
  goal(g) {
    const { ter } = this.fx,
      roof = (x, z) => this.fx.roof(x, z),
      far = (x, z) => this.G.every((q) => q === g || !q.at || hyp(q.at[0] - x, q.at[2] - z) > 6),
      L = this.lines.filter((l) => l !== g.line && far(l[0][0], l[0][2]));
    if (L.length && Math.random() < 0.72) {
      const l = L[(Math.random() * L.length) | 0],
        s = l.map((_, i) => i).filter((i) => i % 2 === 0).sort(() => Math.random() - 0.5);
      g.line = l;
      return g.L.map((_, i) => (i < s.length ? [...l[s[i]], 1] : null));
    }
    for (let n = 0; n < 40; n++) {
      const x = rr(-46, 46),
        z = rr(-46, 46),
        ok = (x, z) => ter.h(x, z) > WL + 0.15 && roof(x, z) < ter.h(x, z) + 0.3;
      if (!far(x, z) || !ok(x, z)) continue;
      g.line = null;
      return g.L.map(() => {
        const a = rr(0, TAU),
          q = rr(0.3, 1.7),
          X = x + Math.cos(a) * q,
          Z = z + Math.sin(a) * q;
        return ok(X, Z) ? [X, ter.h(X, Z) + 0.12, Z, 0] : null; // über den Halmen, sonst sieht man sie nicht
      });
    }
    return null;
  }
  // Dächer haben sich geändert: wer in der Luft säße, fliegt auf
  check() {
    for (const g of this.G) if (g.st === 'sitz' && g.L.some((b) => b.on && Math.abs(this.fx.roof(b.q[0], b.q[2]) - b.q[1]) > 0.5)) g.t = Math.min(g.t, rr(0, 0.4));
  }
  scare(x, z, r = 9) {
    for (const g of this.G) if (g.st === 'sitz' && hyp(g.at[0] - x, g.at[2] - z) < r) g.t = Math.min(g.t, rr(0, 0.25));
  }
  start(g) {
    const to = this.goal(g),
      c = to?.find((p) => p);
    if (!c) return void (g.t = 3);
    const from = g.at || [c[0] + rr(-60, 60), 22, c[2] + rr(-60, 60)],
      d = hyp(c[0] - from[0], c[2] - from[2]);
    g.st = 'flug';
    g.at = c;
    g.arc = 3.5 + Math.min(9, d * 0.14);
    g.side = rr(-1, 1) * Math.min(12, 3 + d * 0.3);
    for (const b of g.L) {
      b.A = b.on ? [...b.p] : [from[0] + rr(-3, 3), from[1] + rr(0, 2), from[2] + rr(-3, 3)];
      b.q = to[b.i];
      b.on = !!b.q;
      b.to = null;
      b.w = rr(0, 0.9);
      b.T = 2.2 + d / rr(6.2, 7.4) + Math.abs(g.side) * 0.05;
      b.f = 0;
      b.j = [rr(-1, 1), rr(-0.7, 0.9), rr(-1, 1)];
    }
  }
  pos(g, b, u, o) {
    const { A, q: Z } = b,
      e = u * u * (3 - 2 * u),
      s = Math.sin(u * Math.PI),
      dx = Z[0] - A[0],
      dz = Z[2] - A[2],
      l = hyp(dx, dz) || 1;
    o[0] = A[0] + dx * e - (dz / l) * g.side * s * s + b.j[0] * 1.5 * s;
    o[1] = lerp(A[1], Z[1] + 0.02, e) + g.arc * Math.pow(s, 0.8) + b.j[1] * s;
    o[2] = A[2] + dz * e + (dx / l) * g.side * s * s + b.j[2] * 1.5 * s;
  }
  tick(t, dt, env, still) {
    this.v = lerp(this.v, env.night < 0.75 ? 1 : 0, Math.min(1, dt * 1.5));
    this.mesh.visible = this.v > 0.03 && !!this.fx.top;
    if (!this.mesh.visible) return;
    const [a, B, C] = this.at.map((q) => q.array),
      Q = [0, 0, 0];
    let n = 0;
    const out = (p, yaw, flap, fold, nod, s, col, roll) => {
      a.set([p[0], p[1], p[2], yaw], n * 4);
      B.set([flap, fold, nod, s * this.v], n * 4);
      C.set([col[0], col[1], col[2], roll], n * 4);
      n++;
    };
    for (const g of this.G) {
      if (g.g && still < 1) continue;
      g.t -= dt;
      if (g.t < 0 && g.st !== 'flug' && (env.rain < 0.3 || g.st === 'neu')) this.start(g);
      let done = g.st === 'flug';
      for (const b of g.L) {
        if (!b.on) continue;
        const u = g.st === 'flug' ? clamp(((b.f += dt) - b.w) / b.T) : 1;
        if (u < 1) done = false;
        if (u > 0 && u < 1) {
          this.pos(g, b, u, b.p);
          this.pos(g, b, u + 0.02, Q);
          const vx = Q[0] - b.p[0],
            vy = Q[1] - b.p[1],
            vz = Q[2] - b.p[2];
          let da = Math.atan2(vx, vz) - b.a;
          da -= Math.round(da / TAU) * TAU;
          b.a += da * Math.min(1, dt * 7);
          b.ta = b.a;
          const climb = clamp(vy / (hyp(vx, vz) + 0.01), -1, 1),
            glide = climb < -0.12 && u < 0.9 && Math.sin(t * 1.3 + b.o) > -0.2;
          b.fl = glide ? lerp(b.fl, 0.18, Math.min(1, dt * 9)) : Math.sin(t * (g.s > 0.35 ? 19 : 27) + b.o) * 0.95 + 0.15;
          b.fold = lerp(b.fold, 0, Math.min(1, dt * 14));
          out(b.p, b.a, b.fl, b.fold, u > 0.9 ? 0.5 : climb * 0.5, b.s, b.c, clamp(-da * 1.4, -0.7, 0.7));
          continue;
        }
        if (u >= 1 && b.f) {
          b.f = 0;
          b.w = -99;
          for (let i = 0; i < 3; i++) b.p[i] = b.q[i];
        }
        // sitzen, hüpfen, picken
        const grass = !b.q[3] && u >= 1;
        b.fold = lerp(b.fold, 1, Math.min(1, dt * 9));
        if ((b.h -= dt) < 0) {
          b.h = rr(0.5, 4);
          b.ta = b.a + rr(-1.4, 1.4);
          b.jump = 0;
          if (grass && Math.random() < 0.6) {
            const x = b.p[0] + Math.sin(b.ta) * 0.22,
              z = b.p[2] + Math.cos(b.ta) * 0.22;
            if (hyp(x - g.at[0], z - g.at[2]) < 2.6 && this.fx.roof(x, z) < b.p[1] + 0.25) b.to = [x, this.fx.ter.h(x, z) + 0.12, z];
          }
        }
        b.jump = Math.min(1, b.jump + dt * 6);
        b.a = lerp(b.a, b.ta, Math.min(1, dt * 10));
        if (b.to) for (let i = 0; i < 3; i++) b.p[i] = lerp(b.p[i], b.to[i], Math.min(1, dt * 10));
        const nod = grass && Math.sin(t * 0.9 + b.o) > 0.1 ? 0.18 - 0.75 * Math.max(0, Math.sin(t * 7 + b.o)) : 0.18 + 0.12 * Math.sin(t * 0.8 + b.o);
        out([b.p[0], b.p[1] + 0.16 * b.s + Math.sin(b.jump * Math.PI) * 0.06, b.p[2]], b.a, 0, b.fold, nod, b.s, b.c, 0);
      }
      if (done) {
        g.st = 'sitz';
        g.t = rr(9, 26);
      }
    }
    // hoher Schwarm
    if (env.rain < 0.3 && still === 1 && env.birds)
      for (let i = 0; i < HIGH; i++) {
        const A = t * 0.13 + (i % 4) * 0.07 + (i > 3 ? 0.13 : 0) + 2,
          R = 30 + (i % 3) * 1.7 + Math.sin(t * 0.11) * 8,
          fl = Math.sin(t * 0.55 + i * 0.8) > 0.1 ? 0.14 : Math.sin(t * 11 + i * 2) * 0.7;
        out([Math.cos(A) * R + Math.sin(t * 0.07) * 14, 17 + Math.sin(t * 0.4 + i) * 0.9 + (i % 4) * 0.5, Math.sin(A) * R], Math.atan2(-Math.sin(A), Math.cos(A)), fl, 0, 0, 0.5, [0.16, 0.15, 0.19], 0.28);
      }
    for (const q of this.at) q.needsUpdate = true;
    this.mesh.geometry.instanceCount = n;
  }
}
