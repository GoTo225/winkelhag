import * as T from 'three';
import { U, GL } from './shade.js';
import { lerp, clamp, smooth, TAU } from './util.js';
const c = (h) => new T.Color(h);
// Uhrzeit, Zenit, Horizont, Lichtfarbe, Lichtstärke, Umgebungsstärke, Schattenfarbe, Licht vom Boden, Ton der Tiefen, Ton der Lichter
const KEYS = [
  [0, 0x0a1a66, 0x2a3f9c, 0x86a2ff, 1.5, 1.5, 0x3350d8, 0x1c2a78, 0x0b1a6a, 0xfff0d2],
  [4.6, 0x10206c, 0x3c4aa0, 0x8c9cf4, 1.3, 1.4, 0x3f55cc, 0x2a2c70, 0x101c66, 0xe6e4ff],
  [5.8, 0x4a5fa8, 0xf2a98a, 0xff9c62, 2.6, 1.35, 0x7a7cc8, 0x8a5a58, 0x2a2458, 0xffe4d0],
  [7.4, 0x5c93cc, 0xf8dcae, 0xffcf92, 4.9, 1.35, 0x7fa4cc, 0x9a7c50, 0x173048, 0xfff0d6],
  [10, 0x4a90d6, 0xd4e8ee, 0xffefd0, 5.6, 1.5, 0x82b0cc, 0x9c8c5c, 0x123846, 0xfff6e2],
  [14, 0x468bd2, 0xd8e8e6, 0xfff0cc, 5.6, 1.5, 0x80acc4, 0xa08c58, 0x143844, 0xfff5dc],
  [16.8, 0x5692cc, 0xf4e2c0, 0xffd694, 5.6, 1.6, 0x7c9cc0, 0xb88c50, 0x1c2f48, 0xffeecb],
  [18.6, 0x6a72b8, 0xffbe8c, 0xffab62, 5.4, 1.75, 0x8086c8, 0xb87450, 0x2a2450, 0xffe8cc],
  [19.7, 0x5a52a8, 0xf79a98, 0xff8a6c, 3.4, 1.8, 0x7a72d0, 0x8c5078, 0x281e60, 0xffe2d8],
  [20.8, 0x1e2a80, 0x5a4ea6, 0x8f98ff, 1.2, 1.45, 0x4450cc, 0x342c78, 0x121a68, 0xe6e2ff],
  [22, 0x0a1a66, 0x2a3f9c, 0x86a2ff, 1.5, 1.5, 0x3350d8, 0x1c2a78, 0x0b1a6a, 0xfff0d2],
  [24, 0x0a1a66, 0x2a3f9c, 0x86a2ff, 1.5, 1.5, 0x3350d8, 0x1c2a78, 0x0b1a6a, 0xfff0d2],
].map((k) => [k[0], c(k[1]), c(k[2]), c(k[3]), k[4], k[5], c(k[6]), c(k[7]), c(k[8]), c(k[9])]);
export class Sky {
  constructor(scene) {
    this.scene = scene;
    this.top = c(0);
    this.hor = c(0);
    this.lc = c(0);
    this.sh = c(0);
    this.bo = c(0);
    this.lo = c(0);
    this.hi = c(0);
    this.sun = new T.Vector3();
    this.dir = new T.Vector3();
    this.u = {
      ...U,
      uTop: { value: this.top },
      uHor: { value: this.hor },
      uSun: { value: this.sun },
      uLc: { value: this.lc },
      uCloud: { value: 0.45 },
      uGrey: { value: 0 },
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
          `varying vec3 vD;uniform vec3 uTop,uHor,uSun,uLc;uniform float uCloud;uniform float uGrey;
 // x = Deckung, y = Blick zur Seite, z = Höhe auf der Kugel. Kugeln sitzen auf einer flachen Unterkante
 vec3 puffs(vec2 p,float am,float s,float per){vec3 R=vec3(0.);float W=1e-4;float wb=(vA(p*2.7+s)-.5)*.34+(vA(p*6.3+s)-.5)*.17;for(int j=-1;j<=1;j++)for(int i=-2;i<=2;i++){vec2 id=vec2(mod(floor(p.x)+float(i),per),floor(p.y)+float(j));if(id.y<0.)continue;float cl=vA(vec2(id.x*.125+s*17.,s*5.))+(vA(vec2(id.x*.5,s*9.+2.))-.5)*.5,H=min(4.6,max(0.,cl-.56+am*.3)*11.);if(id.y>H)continue;
  vec2 h=h22(id+s*13.+3.),o=vec2(floor(p.x)+float(i)+.1+h.x*.8,id.y+h.y*.7);float r=(.85+.5*h21(id+7.7))*mix(1.1,.72,id.y/max(H,.8));vec2 e=(p-o)/r;e+=wb;float d2=dot(e,e);if(d2<1.){float z=sqrt(1.-d2),w=pow(1.-d2,1.6)*(.3+h.x*h.x*2.)*(1.25-id.y*.1);R.x=max(R.x,smoothstep(1.,.72,d2)*smoothstep(-.1,.6,p.y));R.yz+=w*vec2(e.x,mix(e.y*.55+.5,clamp(p.y/max(H+.9,1.),0.,1.),.4));W+=w;}}R.yz/=W;return R;}
 void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uHor,uTop,pow(smoothstep(-.04,.46,y),.6));float s=max(dot(d,uSun),0.);float day=1.-uNight;
 c+=uLc*(pow(s,900.)*14.*day+pow(s,28.)*.32*day+pow(s,5.)*.13*day);
 vec3 mo=-uSun;mo.y=abs(mo.y);mo=normalize(mo+vec3(.2,.25,0.));float m=dot(d,mo);c+=vec3(.95,.96,.88)*smoothstep(.99935,.9995,m)*1.7*uNight+vec3(.2,.25,.4)*pow(max(m,0.),90.)*uNight*.5;
 vec2 sp=d.xz/(d.y+.25)*70.;vec2 id=floor(sp);float st=h21(id);c+=vec3(.9,.95,1.)*step(.972,st)*smoothstep(.22,.03,length(fract(sp)-.5))*(.5+.5*sin(uTime*2.+st*400.))*uNight*smoothstep(.03,.3,y);
 // Schleierwolken oben
 vec2 q=d.xz/(d.y+.2)*1.1+uTime*.004;float n=fA(q)*.6+fA(q*2.6+3.)*.4;c=mix(c,mix(uHor,vec3(1.),.35)*(.95-.75*uNight),smoothstep(.95-uCloud*.7,1.25-uCloud*.7,n+.18)*smoothstep(.12,.4,d.y)*(.35+uGrey*.5));
 // Haufenwolken am Horizont aus vielen Kugeln
 if(d.y>-.02&&d.y<.55){vec2 sd=normalize(uSun.xz+1e-4);float az=atan(d.x,d.z);for(int L=0;L<2;L++){float f=L==0?1.:0.;vec3 K=puffs(vec2((az/6.28318+.5)*(L==0?136.:88.)+uTime*(L==0?.006:.01),(d.y-(L==0?.03:.07))*(L==0?24.:15.)),uCloud,float(L),L==0?136.:88.);
  if(K.x>0.){float to=dot(normalize(d.xz+1e-4),sd);float li=smoothstep(.30,.74,K.z+K.y*.16*(1.-abs(to)));vec3 sh=mix(uHor,uTop,.6)*mix(.86,.68,uGrey),hi=mix(uHor*.6+uLc*.62,vec3(.75),uGrey*.6)*(1.-uNight*.62);c=mix(c,mix(mix(sh,hi,li),uHor,f*.45+.12),K.x*(.94-.25*uNight));}}}
 gl_FragColor=vec4(c,1.);}`,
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
    this.sh.lerpColors(a[6], b[6], k);
    this.bo.lerpColors(a[7], b[7], k);
    this.lo.lerpColors(a[8], b[8], k);
    this.hi.lerpColors(a[9], b[9], k);
    const I = lerp(a[4], b[4], k) * (1 - grey * 0.76) * (1 - snow * 0.3),
      A = lerp(a[5], b[5], k) * (1 + grey * 0.7);
    const lum = (v) => v.r * 0.3 + v.g * 0.6 + v.b * 0.1,
      g = (v, d) => {
        const l = lum(v);
        v.lerp(new T.Color(l * d * 0.96, l * d, l * d * 1.05), grey * 0.8);
      };
    g(this.top, 1.35);
    g(this.hor, 0.82);
    g(this.sh, 1.05);
    // Schnee: klare blaue Schatten, weißes Licht
    this.sh.lerp(new T.Color(0x6f9ae0), snow * 0.45 * (1 - grey * 0.5));
    this.lc.lerp(new T.Color(1, 1, 1), snow * 0.35);
    this.hi.lerp(new T.Color(1, 1, 1), snow * 0.75);
    this.hi.lerp(new T.Color(1, 1, 1), grey * 0.7);
    const day = clamp((t - 5.2) / 15.2),
      an = day * Math.PI;
    const isDay = t > 5.2 && t < 20.4;
    const na = (((t + 24 - 20.4) % 24) / 8.8) * Math.PI;
    this.sun.set(Math.cos(an) * 0.95, Math.sin(an) * 0.66 - 0.02, 0.5).normalize();
    if (!isDay) this.sun.set(-0.3, -0.6, 0.4).normalize();
    this.dir.set(isDay ? this.sun.x : Math.cos(na) * 0.6, isDay ? Math.max(0.13, this.sun.y) : 0.75, isDay ? this.sun.z : 0.45).normalize();
    const n = t < 12 ? 1 - smooth(5, 6.5, t) : smooth(18.9, 20.6, t);
    U.uNight.value = n;
    this.l.color.copy(this.lc);
    this.l.intensity = I;
    // Schatten sind farbig: kühl von oben, warm vom besonnten Boden zurück
    this.h.color.copy(this.sh);
    this.h.groundColor.copy(this.bo).multiplyScalar((1 - grey * 0.5) * (1 + snow * 0.4));
    this.h.intensity = A * 1.55;
    this.scene.fog.color.copy(this.hor).lerp(this.sh, 0.35).multiplyScalar(0.8);
    this.scene.fog.density = 0.0036 + grey * 0.004;
    // Lichtinseln: Stärke und Versatz gegen die Sonne
    U.uCk.value.set(this.dir.x / this.dir.y, this.dir.z / this.dir.y, (1 - grey * 0.85) * (1 - n * 0.35));
    this.u.uCloud.value = 0.4 + grey * 0.42;
    this.u.uGrey.value = grey;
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
