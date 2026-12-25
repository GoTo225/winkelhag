import * as T from 'three';
import { U, GL } from './shade.js';
import { lerp, clamp, smooth, TAU } from './util.js';
const c = (h) => new T.Color(h);
// Uhrzeit, Zenit, Horizont, Lichtfarbe, Lichtstärke, Umgebung
const KEYS = [
  [0, 0x070d22, 0x18233f, 0x8fa8dc, 0.62, 0.4],
  [4.6, 0x0c1533, 0x2c3357, 0x8fa8dc, 0.55, 0.4],
  [5.8, 0x3b5488, 0xeba27a, 0xff9a5c, 1.4, 0.7],
  [7.2, 0x5f8fc4, 0xf6d4a4, 0xffc48a, 2.9, 0.95],
  [10, 0x4e8fd0, 0xcfe2ec, 0xfff0d8, 3.6, 1.1],
  [14, 0x4a8bce, 0xd2e4ea, 0xfff2dc, 3.7, 1.12],
  [17, 0x5a8dc0, 0xf3dcae, 0xffd59a, 3.3, 1.0],
  [18.9, 0x5a6fa6, 0xf7a765, 0xff9350, 2.5, 0.8],
  [20, 0x333b72, 0xd9786a, 0xf0745a, 0.9, 0.58],
  [21, 0x121b40, 0x343c66, 0x8fa8dc, 0.55, 0.44],
  [24, 0x070d22, 0x18233f, 0x8fa8dc, 0.62, 0.4],
].map((k) => [k[0], c(k[1]), c(k[2]), c(k[3]), k[4], k[5]]);
export class Sky {
  constructor(scene) {
    this.scene = scene;
    this.top = c(0);
    this.hor = c(0);
    this.lc = c(0);
    this.sun = new T.Vector3();
    this.dir = new T.Vector3();
    this.u = {
      ...U,
      uTop: { value: this.top },
      uHor: { value: this.hor },
      uSun: { value: this.sun },
      uLc: { value: this.lc },
      uCloud: { value: 0.45 },
    };
    this.dome = new T.Mesh(
      new T.SphereGeometry(900, 32, 20),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: this.u,
        vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position.z=max(gl_Position.z,gl_Position.w);}',
        fragmentShader:
          GL +
          `varying vec3 vD;uniform vec3 uTop,uHor,uSun,uLc;uniform float uCloud;void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uHor,uTop,pow(smoothstep(-.04,.62,y),.62));float s=max(dot(d,uSun),0.);float day=1.-uNight;
 c+=uLc*(pow(s,900.)*14.*day+pow(s,28.)*.32*day+pow(s,5.)*.13*day);
 vec3 mo=-uSun;mo.y=abs(mo.y);mo=normalize(mo+vec3(.2,.25,0.));float m=dot(d,mo);c+=vec3(.95,.96,.88)*smoothstep(.99935,.9995,m)*1.7*uNight+vec3(.2,.25,.4)*pow(max(m,0.),90.)*uNight*.5;
 vec2 sp=d.xz/(d.y+.25)*70.;vec2 id=floor(sp);float st=h21(id);c+=vec3(.9,.95,1.)*step(.972,st)*smoothstep(.22,.03,length(fract(sp)-.5))*(.5+.5*sin(uTime*2.+st*400.))*uNight*smoothstep(.03,.3,y);
 vec2 q=d.xz/(d.y+.14)*1.25+uTime*.006;float n=fA(q)*.65+fA(q*2.7+3.)*.35;float cl=smoothstep(.98-uCloud,1.18-uCloud*.8,n+.16)*smoothstep(.015,.2,d.y);float lit=smoothstep(.0,.4,n-fA(q+uSun.xz*.22)*.8);
 vec3 cc=mix(mix(uHor,uTop,.35)*.85,uHor*.55+uLc*(.42*day+.05),lit);c=mix(c,cc,cl*.88);gl_FragColor=vec4(c,1.);}`,
      }),
    );
    this.dome.frustumCulled = false;
    this.dome.renderOrder = 1.5; // zuletzt, nur wo noch nichts ist
    scene.add(this.dome);
    this.l = new T.DirectionalLight(0xffffff, 3);
    this.l.castShadow = true;
    const s = this.l.shadow;
    s.mapSize.set(4096, 4096);
    s.bias = -0.0004;
    s.normalBias = 0.045;
    s.radius = 2.2;
    scene.add(this.l, this.l.target);
    this.h = new T.HemisphereLight(0xffffff, 0x445522, 1);
    scene.add(this.h);
    scene.fog = new T.FogExp2(0xffffff, 0.0042);
    this.ext = 0;
  }
  set(t, grey, snow) {
    let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1][0] <= t) i++;
    const a = KEYS[i],
      b = KEYS[i + 1],
      k = clamp((t - a[0]) / (b[0] - a[0]));
    this.top.lerpColors(a[1], b[1], k);
    this.hor.lerpColors(a[2], b[2], k);
    this.lc.lerpColors(a[3], b[3], k);
    const I = lerp(a[4], b[4], k) * (1 - grey * 0.72),
      A = lerp(a[5], b[5], k) * (1 + grey * 0.12);
    const lum = (v) => v.r * 0.3 + v.g * 0.6 + v.b * 0.1,
      g = (v, d) => {
        const l = lum(v);
        v.lerp(new T.Color(l * d * 0.96, l * d, l * d * 1.05), grey * 0.8);
      };
    g(this.top, 1.35);
    g(this.hor, 0.82);
    const day = clamp((t - 5.2) / 15.2),
      an = day * Math.PI;
    const isDay = t > 5.2 && t < 20.4;
    const na = (((t + 24 - 20.4) % 24) / 8.8) * Math.PI;
    this.sun.set(Math.cos(an) * 0.95, Math.sin(an) * 0.86 - 0.02, 0.48).normalize();
    if (!isDay) this.sun.set(-0.3, -0.6, 0.4).normalize();
    this.dir.set(isDay ? this.sun.x : Math.cos(na) * 0.6, isDay ? Math.max(0.13, this.sun.y) : 0.75, isDay ? this.sun.z : 0.45).normalize();
    const n = t < 12 ? 1 - smooth(5, 6.5, t) : smooth(18.9, 20.6, t);
    U.uNight.value = n;
    this.l.color.copy(this.lc);
    this.l.intensity = I;
    this.h.color
      .copy(this.top)
      .lerp(this.hor, 0.45)
      .lerp(new T.Color(1, 1, 1), 0.22);
    this.h.groundColor
      .set(0x6a6a3a)
      .lerp(this.hor, 0.3)
      .multiplyScalar(0.6 + snow * 0.5);
    this.h.intensity = A * (2.35 - n * 0.8) + n * 1.15;
    this.scene.fog.color.copy(this.hor).multiplyScalar(0.92);
    this.scene.fog.density = 0.0038 + grey * 0.004;
    this.u.uCloud.value = 0.4 + grey * 0.42;
  }
  follow(p, d) {
    const e = clamp(Math.ceil((d * 0.75) / 12) * 12, 24, 84),
      q = e / 16,
      x = Math.round(p.x / q) * q,
      z = Math.round(p.z / q) * q;
    const k = [x, z, e, this.dir.x.toFixed(3), this.dir.y.toFixed(3), this.l.shadow.mapSize.x].join();
    if (k === this.k) return false;
    this.k = k;
    this.l.shadow.normalBias = 0.022 + (e * 2) / this.l.shadow.mapSize.x;
    const c = this.l.shadow.camera;
    c.left = c.bottom = -e;
    c.right = c.top = e;
    c.near = 1;
    c.far = 320;
    c.updateProjectionMatrix();
    this.l.target.position.set(x, 0, z);
    this.l.position.set(x, 0, z).addScaledVector(this.dir, 150);
    this.l.target.updateMatrixWorld();
    return true;
  }
}
