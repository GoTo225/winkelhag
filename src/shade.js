// Gemeinsame Uniforms und Shader-Bausteine in TSL: Jahreszeit, Wind, Schnee, Nässe, Lampenlicht am Boden.
import * as T from 'three';
import { Fn, abs, dot, float, floor, fract, length, max, min, mix, renderGroup, smoothstep, step, texture, uniform, uniformArray, vec2, vec3 } from 'three/tsl';
export const SIZE = 144,
  WL = -0.5;
const eins = new T.DataTexture(new Uint8Array(4), 1, 1),
  // Uniform für alle: wird je Durchgang nur einmal hochgeladen
  uni = (v) => uniform(v).setGroup(renderGroup),
  tex = (t = eins) => texture(t);
eins.needsUpdate = true;
eins.minFilter = eins.magFilter = T.LinearFilter;
// Rauschen einmal in eine Textur rechnen (r = h21, g = h22.y); vn liest daraus, vA und fA rechnen genau (Wasser, Himmel)
function rauschen() {
  const N = 256,
    D = new Uint16Array(N * N * 2),
    f = Math.fround,
    fr = (v) => f(v - Math.floor(v)),
    h = (x, y) => {
      x = fr(f(x * f(123.34)));
      y = fr(f(y * f(456.21)));
      const d = f(f(x * f(x + f(45.32))) + f(y * f(y + f(45.32))));
      return fr(f(f(x + d) * f(y + d)));
    },
    H = T.DataUtils.toHalfFloat;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = i < 128 ? i : i - N,
        y = j < 128 ? j : j - N,
        n = h(x, y),
        o = (j * N + i) * 2;
      D[o] = H(n);
      D[o + 1] = H(h(f(f(x + n) + f(3.1)), f(f(y + n) + f(3.1))));
    }
  const t = new T.DataTexture(D, N, N, T.RGFormat, T.HalfFloatType);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}
export const U = {
  uTime: uni(0),
  uSeason: uni(new T.Vector4(0, 1, 0, 0)),
  uSnow: uni(0),
  uWet: uni(0),
  uNight: uni(0),
  uWind: uni(1),
  uHt: tex(),
  uM1: tex(),
  uM2: tex(),
  uM3: tex(),
  uPl: uniformArray([...Array(16)].map(() => new T.Vector4())).setGroup(renderGroup), // Plätze: Mitte, Größe, Drehung. Werte in .array
  uFlat: uni(0),
  uNz: tex(rauschen()),
  uWald: tex(),
  uSee: tex(),
  uCk: uni(new T.Vector3()),
  uEye: uni(new T.Vector3()),
  uLeaf: uni(new T.Vector2(60, 0.25)),
};
const { uTime, uSeason, uSnow, uWet, uNight, uNz, uWald, uSee, uCk, uM1 } = U;
export const h21 = /*@__PURE__*/ Fn(
  ([p_]) => {
    const p = p_.toVar();
    p.assign(fract(p.mul(vec2(123.34, 456.21))));
    p.addAssign(dot(p, p.add(45.32)));
    return fract(p.x.mul(p.y));
  },
  { p: 'vec2', return: 'float' },
);
export const h22 = /*@__PURE__*/ Fn(
  ([p]) => {
    const n = h21(p).toConst();
    return vec2(n, h21(p.add(n).add(3.1)));
  },
  { p: 'vec2', return: 'vec2' },
);
export const vn = /*@__PURE__*/ Fn(
  ([p]) => {
    const i = floor(p).toConst();
    const f = p.sub(i).toConst();
    return uNz
      .sample(
        i
          .add(f.mul(f).mul(float(3).sub(f.mul(2))))
          .add(0.5)
          .div(256),
      )
      .level(0).r;
  },
  { p: 'vec2', return: 'float' },
);
export const vA = /*@__PURE__*/ Fn(
  ([p]) => {
    const i = floor(p).toConst();
    const f = fract(p).toVar();
    f.assign(f.mul(f).mul(float(3).sub(f.mul(2))));
    return mix(mix(h21(i), h21(i.add(vec2(1, 0))), f.x), mix(h21(i.add(vec2(0, 1))), h21(i.add(1)), f.x), f.y);
  },
  { p: 'vec2', return: 'float' },
);
export const fA = /*@__PURE__*/ Fn(
  ([p]) => {
    return vA(p)
      .mul(0.5)
      .add(vA(p.mul(2.1).add(7)).mul(0.3))
      .add(vA(p.mul(4.3).add(3)).mul(0.2));
  },
  { p: 'vec2', return: 'float' },
);
export const fb = /*@__PURE__*/ Fn(
  ([p]) => {
    return vn(p)
      .mul(0.5)
      .add(vn(p.mul(2.1).add(7)).mul(0.3))
      .add(vn(p.mul(4.3).add(3)).mul(0.2));
  },
  { p: 'vec2', return: 'float' },
);
export const pool = /*@__PURE__*/ Fn(
  ([w]) => {
    const q = w.xz.sub(uCk.xy.mul(w.y)).toConst();
    const n = vn(q.mul(0.048).add(uTime.mul(vec2(0.012, 0.008))))
      .mul(0.62)
      .add(vn(q.mul(0.11).sub(uTime.mul(0.01)).add(9)).mul(0.38))
      .toConst();
    const r = length(q).toConst();
    return mix(1, mix(0.16, 1.12, smoothstep(0.38, 0.62, n.add(smoothstep(8, 50, r).oneMinus().mul(0.13)).sub(smoothstep(48, 80, r).mul(0.12)))), uCk.z);
  },
  { w: 'vec3', return: 'float' },
);
export const wuv = /*@__PURE__*/ Fn(
  ([p]) => {
    return p.div(SIZE).add(0.5);
  },
  { p: 'vec2', return: 'vec2' },
);
// Abstand zur Küste, im Meer positiv; Steilküste
export const seeAt = /*@__PURE__*/ Fn(
  ([p]) => {
    return uSee.sample(p.div(460).add(0.5)).level(0).rg;
  },
  { p: 'vec2', return: 'vec2' },
);
// Baumkronen von oben: r = Laub, g = alle
export const waldAt = /*@__PURE__*/ Fn(
  ([p]) => {
    return uWald
      .sample(p.div(460).add(0.5))
      .level(0)
      .rg.mul(step(max(abs(p.x), abs(p.y)), 229));
  },
  { p: 'vec2', return: 'vec2' },
);
export const inW = /*@__PURE__*/ Fn(
  ([p]) => {
    const q = abs(p).toConst();
    return step(max(q.x, q.y), SIZE / 2);
  },
  { p: 'vec2', return: 'float' },
);
export const grassC = /*@__PURE__*/ Fn(
  ([p]) => {
    const a = fb(p.mul(0.045)).toVar();
    const b = fb(p.mul(0.3).add(20)).toConst();
    const w = waldAt(p).g.toConst();
    a.assign(smoothstep(0.3, 0.7, a));
    const su = mix(vec3(0.082, 0.142, 0.052), vec3(0.176, 0.21, 0.068), a).toConst();
    const sp = mix(vec3(0.078, 0.16, 0.046), vec3(0.19, 0.255, 0.072), a).toConst();
    const au = mix(vec3(0.128, 0.128, 0.058), vec3(0.225, 0.182, 0.08), a).toConst();
    const wi = mix(vec3(0.17, 0.16, 0.1), vec3(0.26, 0.22, 0.13), a).toConst();
    const c = su.mul(uSeason.y).add(sp.mul(uSeason.x)).add(au.mul(uSeason.z)).add(wi.mul(uSeason.w)).mul(b.mul(0.52).add(0.74)).toVar();
    c.assign(mix(c, c.mul(vec3(1.45, 1.12, 0.95)), smoothstep(0.56, 0.74, b).mul(0.5)));
    return c.mul(mix(vec3(1), vec3(0.5, 0.66, 0.8), min(w.mul(1.1), 0.9)));
  },
  { p: 'vec2', return: 'vec3' },
);
export const snowAt = /*@__PURE__*/ Fn(
  ([p, up]) => {
    return smoothstep(0.35, 0.7, up.add(fb(p.mul(0.9)).sub(0.5).mul(0.5)))
      .mul(uSnow)
      .mul(1.05)
      .clamp();
  },
  { p: 'vec2', up: 'float', return: 'float' },
);
export const lampL = /*@__PURE__*/ Fn(
  ([p]) => {
    return inW(p)
      .mul(uM1.sample(wuv(p)).level(0).b)
      .mul(vec3(2, 1.18, 0.24))
      .mul(uNight);
  },
  { p: 'vec2', return: 'vec3' },
);

// Altes GLSL, fällt weg, sobald alles umgestellt ist
export const GL = '';
export function patch(m, { vert = '', vdecl = '', frag = '', fdecl = '', emis = '', nrm = '', shad = '', key }) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, m.userData.u || {});
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + GL + vdecl)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert)
      .replace('#include <shadowmap_vertex>', shad + '#include <shadowmap_vertex>');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GL + fdecl)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + frag)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);' + nrm)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emis);
  };
  m.customProgramCacheKey = () => key;
  return m;
}
const vd = `attribute vec4 aP;varying vec3 vW,vWN,vCen;varying float vK,vR,vM;varying vec2 vQ;uniform vec2 uLeaf;uniform vec3 uEye;`;
const grow = `float kw=aP.w*8.,kd=floor(kw),rd=fract(kw)/.98;vec3 wn=normal;vec3 piv=position+aP.xyz*16.;bool soft=kd>6.5,rip=kd>4.5&&kd<5.5,swi=kd>5.5&&!soft;if(kd>4.5)kd=2.;float wt=rd;
 LEAFLOD
 #ifdef USE_INSTANCING
 float ir=fract(instanceMatrix[3].x*3.17+instanceMatrix[3].z*1.73);rd=fract(rd+ir);
 #else
 float ir=0.;
 #endif
 #ifdef BAU
 transformed=bauP(transformed,piv,rd);
 #endif
 vec3 w0=transformed;
 #ifdef USE_INSTANCING
 w0=(instanceMatrix*vec4(transformed,1.)).xyz;wn=mat3(instanceMatrix)*normal;
 #endif
 w0=(modelMatrix*vec4(w0,1.)).xyz;wn=normalize(mat3(modelMatrix)*wn);
 if(soft)transformed+=vec3(sin(uTime*2.6+w0.x*2.+w0.y*1.7),.25*sin(uTime*3.3+w0.x*3.),cos(uTime*2.2+w0.z*2.4+w0.y))*.055*uWind;

 else if(swi)transformed+=vec3(.8,0.,.6)*sin(uTime*1.7+piv.x+piv.z)*.15*wt*uWind;
 else if(kd>1.5&&kd<2.5){
  #ifdef USE_INSTANCING
  vec3 pw=(modelMatrix*instanceMatrix*vec4(piv,1.)).xyz;
  #else
  vec3 pw=(modelMatrix*vec4(piv,1.)).xyz;
  #endif
  vec3 fd=w0-pw;float fl=length(fd),f0=pw.x*.9+pw.z*1.1,ph=fl*4.6-uTime*5.4+f0,fa=min(.35,(rip?.3*wt:.24*fl)*uWind)*(.72+.28*sin(uTime*.7+f0*.6));
  vec3 fn=normalize(vec3(wn.x,wn.y*.3,wn.z)+vec3(1e-4,0.,0.));fn*=dot(fn,vec3(.73,.05,.68))<0.?-1.:1.;
  vec3 dp=fn*fa*(.74*sin(ph)+.26*sin(ph*1.7-uTime*1.3+1.))+vec3(0.,fa*.16*sin(ph*.6+.8),0.);transformed+=transpose(mat3(modelMatrix))*dp;
  wn=normalize(fn-fd/max(fl,.01)*fa*(3.4*cos(ph)+2.*cos(ph*1.7-uTime*1.3+1.))*.8);
  #ifdef CLOTHN
  vNormal=normalize(mat3(viewMatrix)*wn);
  #endif
 }
 if(kd>2.5&&kd<3.5){
  #ifdef USE_INSTANCING
  if(color.r>color.g*1.02)transformed=piv+(transformed-piv)*clamp(color.b<.18?uSeason.y+uSeason.z:uSeason.x*(1.-ir*.3)+uSeason.y*(1.-BLOOM),0.,1.);
  else if(ir>.84)transformed=piv+(transformed-piv)*(1.-uSeason.w*DECID);
  #else
  if(rd<uSeason.w*DECID*.93)transformed=piv;
  #endif
  float g=sin(uTime*.9+w0.x*.12+w0.z*.1)*.5+.5;
  transformed+=(vec3(sin(uTime*2.3+rd*40.+w0.x),sin(uTime*1.9+rd*70.),cos(uTime*2.1+rd*50.+w0.z))*.035+vec3(.05,0.,.03)*g)*uWind;}
 if(kd>3.5){float t=uTime*7.+rd*30.;transformed.x+=sin(t)*.05;transformed.y+=(transformed.y-piv.y+.2)*(sin(t*1.3)*.35);}
 vW=w0;vWN=wn;vK=kd;vR=rd;vCen=piv;
 #ifndef USE_INSTANCING
 vCen=(modelMatrix*vec4(piv,1.)).xyz;
 #endif
 #ifdef USE_COLOR_ALPHA
 int vi=gl_VertexID&3;vQ=vec2(vi==1||vi==2?1.:0.,vi>1?1.:0.);if(color.a<0.)vQ=vQ.yx;vM=abs(color.a)-1.;
 #else
 vQ=vec2(.5);vM=0.;
 #endif
 `;
// Laub in der Ferne: weniger, dafür größere Blätter. Anteil k fällt stetig mit dem Abstand, darum springt nichts.
export const leafKeep = (d, [near, min]) => Math.max(min, Math.min(1, Math.pow(near / d, 1.35)));
// rd = 0 ist der Kern der Krone: er bleibt immer und wächst nicht mit
const leafV = (k) => ` if((kd>2.5&&kd<3.5||soft)&&rd>.001){float lk=${k};transformed=piv+(transformed-piv)*pow(lk,-.44)*clamp((lk-rd*.999)*12.+step(.999,lk),0.,1.);}`;
export function leafDepth(decid) {
  const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uSeason = U.uSeason;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aP,color;uniform vec4 uSeason;').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
 float kw=aP.w*8.,kd=floor(kw),rd=fract(kw)/.98;vec3 piv=position+aP.xyz*16.;bool soft=kd>6.5;${leafV('.18')}
 #ifdef USE_INSTANCING
 if(kd>2.5&&kd<3.5&&(color.r>color.g*1.02||fract(instanceMatrix[3].x*3.17+instanceMatrix[3].z*1.73)>.84&&uSeason.w>${decid ? '.5' : '2.'}))transformed=piv;
 #endif`,
    );
  };
  m.customProgramCacheKey = () => 'leafdepth' + decid;
  return m;
}
// Gemalte Muster je Haus (Marken ab 32, siehe M in geo.js). q in Metern entlang der Wand, hs = Zufall des Hauses,
// px = Meter je Bildpunkt: feine Linien werden mit der Entfernung zum Mittelton.
const must = `
const int ZF[10]=int[10](31599,11415,29671,29647,23497,31183,31215,29257,31727,31695);
vec3 akz(float h){h=fract(h)*5.;return h<1.?vec3(.33,.095,.065):h<2.?vec3(.60,.38,.12):h<3.?vec3(.15,.23,.31):h<4.?vec3(.17,.25,.14):vec3(.17,.105,.06);}
float ed(float d,float w){return 1.-smoothstep(-w,w,d);}
// Ziegel: x Abstand zur Fuge, y Zufall des Steins
vec2 zieg(vec2 q,float b){vec2 o,g,i,f;
 if(b>1.5&&b<2.5){g=q/.27;i=floor(g);f=g-i;float w=mod(i.x+i.y,2.);if(w>.5)f=f.yx;float r=floor(f.y*3.),y=f.y*3.-r;o=vec2(min(min(f.x,1.-f.x)*.27,min(y,1.-y)*.09),h21(i*3.+r+w*.37));}
 else if(b>.5&&b<1.5){g=mat2(.7071,.7071,-.7071,.7071)*q/.095;i=floor(g);f=g-i;float k=mod(i.x-i.y,6.);bool l=k<2.5;vec2 a=l?vec2(f.x+k,f.y):vec2(f.y+5.-k,f.x),e=l?i-vec2(k,0.):i-vec2(-.5,5.-k);
  o=vec2(min(min(a.x,3.-a.x),min(a.y,1.-a.y))*.095,h21(e+11.));}
 else{if(b>2.5&&b<3.5)q=mat2(.7071,.7071,-.7071,.7071)*q;vec2 s=vec2(.26,.088);bool z=b>3.5;if(z){q.y+=abs(fract(q.x/.6)-.5)*.6;s.x=.3;}
  g=q/s;float r=floor(g.y);if(!z)g.x+=mod(r,2.)*.5+h21(vec2(r,3.))*.12;i=floor(g);f=g-i;vec2 d=min(f,1.-f)*s;o=vec2(min(d.x,d.y),h21(i+5.));}
 return o;}
vec3 mauer(vec2 q,float b,vec3 c,float hs,float px){vec2 z=zieg(q,b);float e=.010+.55*px,av=smoothstep(.012,.05,px),fu=mix(1.-smoothstep(.004,.004+e,z.x),.2,av);
 vec3 k=c*(.86+.28*z.y);k=mix(k,c*vec3(.55,.55,.62),step(.9,z.y)*.8);k=mix(k,c*vec3(1.25,1.12,.9),step(z.y,.12)*.7);k*=1.+.12*smoothstep(.012,.03,z.x)*(1.-av);
 return mix(k,mix(vec3(.40,.35,.28),c,.4)*(.85+.3*hs),fu*.78);}
// Bruchstein im Gefach
vec3 bruch(vec2 q,vec3 c,float px){vec2 g=q*vec2(3.6,5.2),i=floor(g),f=g-i;float a=9.,b=9.,id=0.;
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(float(x),float(y)),h=h22(i+o+31.),d=o+.2+.6*h-f;float l=dot(d,d);if(l<a){b=a;a=l;id=h.x;}else b=min(b,l);}
 float e=sqrt(b)-sqrt(a),fu=mix(1.-smoothstep(.06,.13+px*5.,e),.25,smoothstep(.02,.07,px));vec3 k=c*(.76+.5*id)*mix(vec3(1.08,1.,.86),vec3(.88,.97,1.08),fract(id*7.));
 return mix(k*(.92+.16*smoothstep(.1,.5,e)),c*vec3(.52,.48,.43),fu*.9);}
// Schuppen: Reihen mit runden oder geraden Enden, unter jeder Kante Schatten
vec3 schup(vec2 q,vec2 s,float ru,vec3 c,float px){vec2 g=q/s;float r=floor(g.y),y=g.y-r,x=fract(g.x+mod(r,2.)*.5)-.5,o=ru*(1.-sqrt(max(0.,1.-4.*x*x)))*.55;
 if(y<o){r-=1.;y+=1.;x=fract(g.x+mod(r,2.)*.5)-.5;}
 float id=h21(vec2(floor(g.x+mod(r,2.)*.5),r)+17.),av=smoothstep(.02,.07,px),o2=ru*(1.-sqrt(max(0.,1.-4.*x*x)))*.55;
 float sh=mix(smoothstep(0.,.30,y-o2)*.3+.7,.9,av)*mix(1.-.35*smoothstep(.72,1.,y),.92,av),ga=mix(smoothstep(.5,.5-.05-px/s.x,abs(x))*.3+.7,.93,av);
 return c*(.84+.36*id)*sh*ga;}
vec3 gefach(float m,vec3 c,vec3 z,vec2 q,vec2 p,vec2 h,float hs,float px){
 float ph=h21(floor(vCen.xz*7.)+floor(vCen.y*5.)),b=min(h.x-abs(p.x),h.y-abs(p.y)),k=0.,k2=0.,fd=1.-.75*smoothstep(.015,.06,px);
 vec3 a1=akz(hs*3.7),a2=akz(hs*3.7+.4);

  // Gefach: eigener Ton, eigene Pinselrichtung
  float an=ph*3.;vec2 bq=mat2(cos(an),sin(an),-sin(an),cos(an))*q;
  c*=mix(vec3(1.04,1.,.93),vec3(.95,.985,1.03),fract(ph*5.))*(.955+.09*ph)*(.93+.14*vn(bq*vec2(2.2,8.)));
  c*=mix(vec3(.90,.87,.80),vec3(1.),smoothstep(-.02,.16,b));
  if(m>32.5&&m<33.5){float t=vn(q*1.9+3.)*.62+vn(q*6.3)*.28+vn(q*17.)*.1,g=.36+.12*ph;c=mix(z*.95,c*mix(.72,1.,smoothstep(g,g+.05,t)),smoothstep(g-.006-px,g+.006,t));}
  float ls=fract(hs*7.3);
  if(ls<.62&&m<33.5&&min(h.x,h.y)>.16){k=ed(abs(b-.075)-.009,px*.7)*step(.02,b);if(ls<.2)k=max(k,ed(abs(b-.115)-.005,px*.7));c=mix(c,a1,k*.62*fd);}
  else if(m>39.5){
  float R=min(h.x,h.y)*.80,w=.7*px/R+.012;vec2 u=p/R;float r=length(u),a=atan(u.x,u.y);
  if(m<40.5){u=vec2(p.x,p.y+h.y-.03);R=min(h.x*.94,2.*h.y*.9);u/=R;w=.7*px/R+.01;r=length(u);a=atan(u.x,u.y);float n=a*7./1.5708*1.0,pt=abs(fract(n*.5)-.5)*2.;
   k=ed(r-.80-.12*sqrt(1.-pow(abs(fract(n*.5+.5)*2.-1.),2.)),w)*step(.17,r);k*=.35+.65*smoothstep(.10,.22,pt);k2=ed(r-.13,w)+ed(abs(r-.97)-.018,w);}
  else if(m<41.5){float f=mod(a+.5236,1.0472)-.5236;vec2 l=r*vec2(cos(f),sin(f));k=ed(max(length(l-vec2(.45,.78)),length(l-vec2(.45,-.78)))-.9,w);k2=ed(abs(r-1.02)-.035,w);}
  else if(m<42.5){k=ed(r-.62-.30*pow(abs(cos(a*6.)),1.6),w)*step(.44,r)+ed(r-.36,w);k2=ed(abs(r-.40)-.02,w);}
  else if(m<43.5){float x=p.x/.34,y=p.y-.07*sin(x*3.1416),s=abs(fract(x)-.5),sg=mod(floor(x),2.)*2.-1.;vec2 l=vec2((fract(x)-.5)*.34,p.y+sg*.10);k=ed(abs(y)-.010,px*.7);k=max(k,ed(length(l*vec2(1.,1.9-sg*l.x*6.))-.062,px*.7));k*=step(.05,b);k2=ed(length(vec2(s*.34-.17,p.y-sg*.02))-.022,px*.7)*step(.05,b);}
  else if(m<44.5){float d=abs(p.x)/h.x+abs(p.y)/h.y,e=px/min(h.x,h.y);k=ed(abs(d-.80)-.045,e)+ed(d-.22,e);k2=ed(abs(d-.55)-.025,e);}
  else{vec2 t=u*1.05-vec2(0.,.12);t.y-=.55*sqrt(abs(t.x)+.02)-.1;k=ed(length(t)-.52,w);k2=ed(max(abs(u.x)-.035,abs(u.y+.62)-.3),w)+ed(length(vec2(abs(u.x)-.2,(u.y+.66-abs(u.x)*.8)*2.4))-.17,w);}
  c=mix(mix(c,a1,min(k,1.)*.62*fd),a2,min(k2,1.)*.62*fd);}
  return c;}
vec3 fries(float m,vec3 c,vec2 q,vec2 p,vec2 h,float hs,float px){
 float k=0.,k2=0.,fd=1.-.75*smoothstep(.015,.06,px);

  // Zierband: geschnitzt oder bemalt, Grund = Farbe des Balkens
  float y=p.y/h.y,x=q.x,w=.7*px/h.y+.03,wx=px*.7;vec3 li=mix(vec3(.62,.47,.24),vec3(.66,.60,.47),step(.5,fract(hs*9.1)));
  if(m<56.5){float z=abs(fract(x/.26)-.5)*4.-1.;k=ed(abs(y-z*.62)-.2,w*1.6);}
  else if(m<57.5){float d=abs(fract(x/.24)-.5)*2.+abs(y)*.62;k=ed(d-.55,w*1.4);k2=ed(d-.2,w*1.4);}
  else if(m<58.5){k=smoothstep(.35,.5,abs(fract(x/.16+y*.35)-.5));}
  else if(m<59.5){k=step(.5,fract(x/.17))*step(-.1,y);}
  else if(m<60.5){k=ed(abs(y-.45*sin(x*13.))-.15,w*1.5);k2=ed(length(vec2(abs(fract(x/.2417)-.5)*.2417/h.y,y+.45*sin(x*13.)))-.2,w*1.5);}
  else{vec2 u=vec2((fract(x/.42)-.5)*.42/h.y,y+.85);float r=length(u),a=atan(u.x,u.y);k=ed(r-1.6,w)*(.3+.7*step(.35,abs(fract(a*3.5)-.5)*2.))*step(.3,r);k2=ed(r-.3,w);}
  c=mix(c*.96,li,min(k,1.)*.62*fd);c=mix(c,akz(hs*5.1),min(k2,1.)*.7*fd);
  return c*(1.+.10*smoothstep(.8,.95,y)-.25*smoothstep(.8,1.,-y));}
vec3 laden(float m,vec3 c,vec2 q,vec2 p,vec2 h,float hs,float px){
 float k=0.,k2=0.,fd=1.-.75*smoothstep(.015,.06,px);

  // Läden
  vec2 u=p/h,e=abs(p);float w=px*.7;vec3 li=mix(vec3(.60,.55,.44),c,.25);
  if(m<68.5){vec2 t=(p-vec2(0.,h.y*.45))/.075;t.y-=.6*sqrt(abs(t.x)+.02)-.2;c=mix(c,c*.12,ed(length(t)-.62,w/.075)*fd);}
  else if(m<69.5){c=mix(c,c*.12,ed(abs(p.x)*1.3+abs(p.y-h.y*.45)-.06,w)*fd);}
  else if(m<70.5){float d=(p.x+p.y)/.30;c=mix(c,li,smoothstep(-w*3.,w*3.,(abs(fract(d)-.5)-.25)*.3)*.85);}
  else if(m<71.5)c=mix(c,li,smoothstep(-w,w,(abs(fract(p.y/.34)-.5)-.25)*.34)*.8);
  else if(m<72.5){float d=min(h.x-e.x,h.y-e.y);c=mix(c,li,ed(abs(d-.055)-.016,w)*.8*fd);}
  else if(m<73.5){vec2 t=(p-vec2(0.,h.y*.45))/.07;c=mix(c,c*.12,ed(max(length(t)-.9,.75-length(t-vec2(.4,.1))),w/.07)*fd);}
  else c=mix(c,li,ed(abs(p.x)/h.x+abs(p.y)/h.y-.8,w*4.)*.8);
  return c;}
vec3 muster(float m,vec3 c,float hs,float lu,float lv,float px){
 vec3 tq=normalize(vec3(vWN.z,0.,-vWN.x)+1e-5);
 vec2 q=vec2(dot(vW,tq)+hs*13.,vW.y+hs*5.),p=vec2(dot(vW-vCen,tq),vW.y-vCen.y),h=.5*vec2(lu,lv);
 bool w=m>32.5&&m<33.5;vec3 z=c;
 if(w||m>47.5&&m<52.5)z=mauer(q,w?0.:m-48.,w?mix(vec3(.36,.17,.11),vec3(.42,.30,.18),step(.5,hs)):c,hs,px);
 if(m<47.5)c=gefach(m,c,z,q,p,h,hs,px);
 else if(m<52.5)c=z;
 else if(m<53.5)c=bruch(q,c,px);
 else if(m<63.5)c=fries(m,c,q,p,h,hs,px);
 else if(m<65.5){float k,fd=1.-.75*smoothstep(.015,.06,px);
  // gemalte Ecksteine, kurz und lang im Wechsel
  float x=(m<64.5?p.x:-p.x)+h.x,r=floor(q.y/.36),y=fract(q.y/.36)*.36,l=mod(r,2.)>.5?lu*.94:lu*.62;
  k=ed(x-l,px*.7)*(1.-ed(min(y,.36-y)-.012,px*.7)*fd);c=mix(c,mix(vec3(.60,.55,.45),vec3(.50,.40,.29),step(.6,fract(hs*4.3)))*(.93+.14*h21(vec2(r,2.))),k*.88);}
 else if(m<75.5)c=laden(m,c,q,p,h,hs,px);
 else if(m<85.5){float fd=1.-.75*smoothstep(.015,.06,px);vec2 g=(p/h*.5+.5)*vec2(3.,5.);ivec2 i=clamp(ivec2(g),ivec2(0),ivec2(2,4));int bit=14-((4-i.y)*3+i.x);c=mix(c,vec3(.70,.60,.38),float((ZF[int(m-75.5)]>>bit)&1)*.85*fd);}
 else if(m<89.5)c=schup(q,m<88.5?vec2(.17,.15):vec2(.24,.17),m<88.5?1.:.25,c,px);
 else{float r=floor(q.y/.2);c*=(.86+.28*h21(vec2(r,floor(q.x/2.7+h21(vec2(r,1.))))))*mix(.62+.38*smoothstep(0.,.2,fract(q.y/.2)),.9,smoothstep(.02,.07,px));}
 return c;}
// Kirchenglas: Zahl = 100 + Breite * 30 + Farben * 5 + Motiv (siehe church.js). q in Metern von der Fenstermitte
vec3 kpal(float p,float i){
 vec3 a=p<.5?vec3(.03,.13,.62):p<1.5?vec3(.66,.035,.05):p<2.5?vec3(.03,.36,.16):p<3.5?vec3(.86,.42,.05):p<4.5?vec3(.30,.07,.52):vec3(.62,.68,.60);
 vec3 b=p<.5?vec3(.70,.04,.06):p<1.5?vec3(.05,.15,.60):p<2.5?vec3(.80,.50,.06):p<3.5?vec3(.62,.07,.05):p<4.5?vec3(.04,.42,.50):vec3(.40,.55,.60);
 return i<.5?a:i<1.5?b:i<2.5?vec3(.95,.62,.10):vec3(.82,.84,.72);}
vec3 kglas(float c,vec2 q,float px,out float lit){
 c-=100.;float W=(floor(c/30.)+2.)*.1,p=floor(mod(c,30.)/5.),k=mod(c,5.),i=0.,ln=1e3,ce;vec2 id=vec2(0.);
 float x=q.x/W*2.,ax=abs(q.x);
 if(k>2.5&&k<3.5){
  float r=length(q)/W*2.,a=atan(q.y,q.x)/6.28318+1.,n=W>2.2?12.:W>1.3?8.:6.,s=r<.22?0.:r<.62?n:n*2.;
  float t=s>0.?fract(a*s):.5;id=vec2(floor(a*max(s,1.)),s);
  i=r<.22?2.:r<.62?mod(id.x,2.):mod(id.x,3.)<.5?2.:mod(id.x,2.);
  float pe=length(vec2((t-.5)*r*6.28/max(s,1.),r-.44));if(r>.22&&r<.62&&pe<.075)i=3.;
  ln=min(min(abs(r-.22),abs(r-.62)),s>0.?min(t,1.-t)*r*6.28/s:9.)*W*.5;
 }else if(W>.45&&ax>W*.5-.085){float y=q.y/.17;id=vec2(floor(y),9.);i=mod(id.x,2.)<.5?1.:2.;ln=min(min(fract(y),1.-fract(y))*.17,abs(ax-W*.5+.085));}
 else{
  vec2 e=vec2(q.x/.2+q.y/.28,q.x/.2-q.y/.28)+.5,fe=fract(e);id=floor(e);
  ln=min(min(fe.x,1.-fe.x),min(fe.y,1.-fe.y))*.115;i=mod(id.x*2.+id.y,5.)<.5?1.:0.;
  if(k<.5){
   float S=max(W*.86,.42),y=q.y/S+.5,yy=(fract(y)-.5)*S,r=length(vec2(q.x,yy)),R=min(W*.34,S*.4),a=atan(yy,q.x)/6.28318+1.,rk=W<.75?.99:.82;
   if(r<R){float t=fract(a*8.);id=vec2(floor(a*8.),floor(y));i=r<R*.34?2.:r<R*rk?(mod(id.x,2.)<.5?1.:3.):2.;ln=min(min(abs(r-R*.34),abs(r-R*rk)),r>R*.34&&r<R*rk?min(t,1.-t)*r*.78:9.);}
   ln=min(ln,abs(r-R));
  }else if(k<1.5){i=mod(id.x,3.)<.5?1.:mod(id.y,3.)<.5?2.:0.;}
  else if(k<2.5){
   // Heilige: Kopf mit Schein, Gewand, Sockel
   float S=max(W*2.2,1.05),y=q.y/S+.5,o=floor(y),yy=(fract(y)-.5)*S,h=S*.24,d=length(vec2(q.x,yy-h)),rw=W*mix(.17,.33,smoothstep(S*.16,-S*.4,yy));
   if(yy<-S*.40){i=mod(floor(q.x/.14),2.)<.5?1.:2.;id=vec2(floor(q.x/.14),o);ln=min(abs(yy+S*.40),.5*.14*(1.-abs(fract(q.x/.14)*2.-1.)));}
   else if(d<W*.21){i=d<W*.105?4.:2.;id=vec2(o,i);ln=min(abs(d-W*.105),abs(d-W*.21));}
   else if(yy<h&&ax<rw){float f=ax/rw;i=f<.3?3.:1.;id=vec2(floor(f*3.)+sign(q.x)*4.,floor(yy/.3)+o*9.);ln=min(min(abs(f-.3)*rw,rw-ax),min(fract(yy/.3),1.-fract(yy/.3))*.3);}
   else ln=min(ln,min(abs(d-W*.21),yy<h?abs(ax-rw):9.));
   if(i>.5&&i<1.5&&mod(o,2.)>.5&&yy>-S*.40){i=5.;}
  }else{float r=length(fe-.5);i=r<.24?(mod(id.x+id.y,2.)<.5?1.:2.):3.;ln=min(ln,abs(r-.24)*.17);if(mod(id.x-id.y,4.)<.5&&i>2.5)i=0.;}
 }
 ce=h21(id+p*7.+i*3.);
 vec3 g=i>4.5?vec3(.05,.34,.20):i>3.5?vec3(.80,.52,.34):kpal(p,i);
 g*=.62+.75*ce;g*=.86+.3*vn(q*9.+ce*17.);
 float w=min(.013,W*.016),l=(1.-smoothstep(w,w+px*1.2,ln))*(1.-smoothstep(.03,.10,px)*.75);
 lit=1.-l*.95;return mix(g,vec3(.016,.015,.017),l);}
`;
// Werkstoffe (vM, siehe M in geo.js). vQ läuft auf jedem Viereck von 0 bis 1, die Ableitungen geben daraus Meter.
const colr = `vec2 wp=vec2(vW.x*.9+vW.z*1.1,vW.y*1.2);float n1=fb(abs(vWN.y)>.7?vW.xz*1.7:wp*1.25);
 vec3 bvN=vec3(0.),gGl=vec3(-1.);float gLit=1.;
 vec3 dX=dFdx(vW),dY=dFdy(vW);vec2 qX=dFdx(vQ),qY=dFdy(vQ);
 if(vK<.5&&vM>.5){
  vec3 nn=cross(dX,dY),r1=cross(dY,nn),r2=cross(nn,dX);float de=1./max(dot(nn,nn),1e-20);
  vec3 gu=(qX.x*r1+qY.x*r2)*de,gv=(qX.y*r1+qY.y*r2)*de;
  float lu=1./max(length(gu),1e-4),lv=1./max(length(gv),1e-4),px=max(length(dX),length(dY));
  if(vM<3.5||vM>4.5&&vM<31.5){
   // weiche Kante: Normale kippt am Rand nach außen, die Kante ist heller gemalt
   float R=min(vM<1.5?.016:vM<2.5?.05:vM<3.5?.024:.022,.32*min(lu,lv)),fa=1.-smoothstep(R*.7,R*2.6,px);
   vec2 dd=min(vQ,1.-vQ)*vec2(lu,lv),ee=(1.-smoothstep(vec2(0.),vec2(R),dd))*fa;
   bvN=(gu*lu*(vQ.x<.5?-1.:1.)*ee.x+gv*lv*(vQ.y<.5?-1.:1.)*ee.y)*.8;
   diffuseColor.rgb*=1.+max(ee.x,ee.y)*(vM<2.5&&vM>1.5?.2:.13);
  }
  if(vM>1.5&&vM<2.5){
   float n2=vn(wp*4.3+vR*31.);
   diffuseColor.rgb*=mix(vec3(1.07,1.,.88),vec3(.9,.98,1.06),n2)*(.93+.16*clamp(.5+(vW.y-vCen.y)*2.4,0.,1.));
  }else if(vM>2.5&&vM<3.5){
   vec2 lq=lu>lv?vec2(vQ.x*lu,vQ.y*lv):vec2(vQ.y*lv,vQ.x*lu);
   float gr=vn(vec2(lq.x*2.2+vR*77.,lq.y*46.))*.65+vn(vec2(lq.x*7.+vR*31.,lq.y*110.))*.35;
   diffuseColor.rgb*=1.+(gr-.5)*.62*(1.-smoothstep(.006,.035,px));
  }else if(vM>3.5&&vM<4.5){
   // Putz: breite Pinselflächen, unten dunkler und wärmer
   // Jedes Haus hat eigene Pinselrichtung, Flecken, Regenfahnen und Alter
   float hs=floor(vR*256.+.02)/256.,h2=fract(hs*7.7),h3=fract(hs*13.3),an=(h2-.5)*1.6;vec2 wq=wp+hs*61.,bq=mat2(cos(an),sin(an),-sin(an),cos(an))*wq;
   float n2=vn(wq*vec2(1.1,.75)*(.65+.8*h3)),n3=vn(bq*vec2(5.,2.2)),h=vW.y-texture2D(uHt,wuv(vW.xz)).r;
   diffuseColor.rgb*=mix(vec3(.84,.83,.80),vec3(1.07,1.05,1.02),smoothstep(.2,.8,n2*.7+n3*.3));
   diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.10,1.,.86),vec3(.92,1.,1.06),h2),smoothstep(.45,.75,vn(wq*.42+8.))*.55);
   diffuseColor.rgb*=1.-(.05+.17*h3)*smoothstep(.55,.9,vn(vec2(wq.x*3.6,wq.y*.22)))*smoothstep(.3,.7,vn(wq*.5+2.));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)))*vec3(1.12,1.06,.94),smoothstep(1.5,8.,h)*.28*h2);
   diffuseColor.rgb*=mix(vec3(.74,.70,.60),vec3(1.),smoothstep(-.1,1.5,h+n3*.7-.2));
  }else if(vM>5.5&&vM<8.5&&lu>.14&&lv>.14){
   // Dachziegel: rundes oder spitzes Ende, Pfanne mit Welle
   vec2 t=vec2((vQ.x-.5)*lu,vQ.y*lv);float fa=1.-smoothstep(.02,.07,px),R=lu*.5;
   if(vM<7.5){float d=vM<6.5?(t.y<R*.8?length(vec2(t.x,(t.y-R*.8)*1.25))-R:-1.):abs(t.x)*.8-t.y-R*.12;diffuseColor.rgb*=1.-.62*smoothstep(-px*.6,px*.6+.004,d)*fa;}
   else{float x=(vQ.x-.5)*2.;bvN+=gu*lu*x*x*x*1.1*fa;diffuseColor.rgb*=1.-(.42*smoothstep(.62,1.,abs(x))-.08)*fa;}
  }else if(vM>31.5&&vM<99.5)diffuseColor.rgb=muster(floor(vM+.5),diffuseColor.rgb,floor(vR*256.+.02)/256.,lu,lv,px);
 }else if(vK>.5&&vK<1.5&&vM>19.5&&vM<22.5){
  // Bleiglas: Scheiben mit eigener Farbe, dazwischen dunkle Ruten. Der Angelpunkt ist die Fenstermitte.
  vec3 tq=normalize(vec3(vWN.z,0.,-vWN.x)+1e-5);vec2 q=vec2(dot(vW-vCen,tq),vW.y-vCen.y);
  vec2 c=vM<20.5?vec2(q.x/.17+q.y/.25,q.x/.17-q.y/.25)+.5:q/vec2(.15,.2)+.5;
  vec2 fw=fwidth(c),d=.5-abs(fract(c)-.5),ln=1.-smoothstep(vec2(.065),vec2(.065)+fw,d);float w=max(ln.x,ln.y),av=smoothstep(.35,.9,max(fw.x,fw.y));
  if(vM>21.5){w=0.;av=1.;}
  float ce=h21(floor(c)+floor(vR*50.)+3.);w=mix(w,.24*step(vM,21.5),av);
  diffuseColor.rgb=mix(mix(diffuseColor.rgb*.75,vec3(.16,.27,.28),ce*ce*.8),vec3(.022,.020,.019),w);gLit=(1.-w*.93)*mix(.62+.6*ce,.95,av);
  // in manchen Fenstern hängen Vorhänge
  float vh=fract(vR*37.3);if(vh<.34){float x=abs(vQ.x-.5)*2.,y=vQ.y,s=vh<.12?step(y,.42):smoothstep(0.,.03,x-.42-.38*(1.-y)*(1.-y)+.12*y);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.50,.46,.38),vec3(.36,.15,.11),step(.24,vh))*(.75+.25*sin(vQ.x*60.)),s*(1.-w)*.8);gLit*=1.-.45*s;}
 }else if(vK>.5&&vK<1.5&&vM>99.5&&vM<1023.5){
  vec3 tq=normalize(vec3(vWN.z,0.,-vWN.x)+1e-5);diffuseColor.rgb=kglas(floor(vM+.5),vec2(dot(vW-vCen,tq),vW.y-vCen.y),max(length(dX),length(dY)),gLit);gGl=diffuseColor.rgb;
 }else if(vM>1023.5){
  // Gestickte Wappen: Zeichen (3 bit), Zeile (3 bit), Spalte (4 bit)
  float code=vM-1024.,em=floor(code/128.),rw=floor(mod(code,128.)/16.),cl=mod(code,16.);
  vec2 u=(vec2(cl,rw)+vQ)/vec2(8.,4.);vec2 p=(u-vec2(.5,.5))*vec2(1.,1.)*2.;
  if(em>3.5){u=u.yx;p=p.yx;}
  float e2=mod(em,4.),a=atan(p.x,p.y),r=length(p*vec2(1.,.92)),w=fwidth(p.x)+fwidth(p.y)+.02,k=0.;
  vec2 bd=1.-abs(p);float b=min(bd.x,bd.y);
  k=(1.-smoothstep(.035,.035+w,abs(b-.13)));
  k=max(k,(1.-smoothstep(.0,w,b-.06))*step(.5,fract((bd.x<bd.y?p.y:p.x)*5.)));
  float s;
  if(e2<.5)s=max(r-.5*(.62+.38*cos(a*5.)),-(r-.11));
  else if(e2<1.5)s=min(max(abs(p.x)-.09,abs(p.y)-.58),max(abs(p.y-.12)-.09,abs(p.x)-.46));
  else if(e2<2.5){float t=abs(p.x)-.34*abs(sin((p.y+.6)*5.2))*(1.-smoothstep(.1,.75,p.y+.05));s=min(max(t*.6,abs(p.y)-.62),abs(p.x)-.035+step(.62,abs(p.y)));}
  else s=min(abs(abs(p.x)+abs(p.y)*.8-.5)-.07,abs(p.x)+abs(p.y)-.17);
  k=max(k,1.-smoothstep(0.,w,s));
  vec3 gd=dot(diffuseColor.rgb,vec3(.3,.6,.1))>.42?vec3(.38,.07,.05):vec3(.86,.68,.34);
  diffuseColor.rgb=mix(diffuseColor.rgb,gd,k*.92);
 }
 if(vK<.5||vK>1.5&&vK<2.5){diffuseColor.rgb*=.86+.28*n1;
  float gh=vW.y-texture2D(uHt,wuv(vW.xz)).r;float mo=smoothstep(.75,.0,gh+n1*.5-.25)*inW(vW.xz);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.66,.42),mo*.75);
  diffuseColor.rgb*=1.-uWet*.32;}
 if(vK>2.5&&vK<3.5){vec3 c=diffuseColor.rgb;float gr=step(c.r,c.g*1.02),tw=vT>0.?fract(vT*7.3):.45,tq=fract(vT*5.1);
  c*=mix(vec3(1.),mix(vec3(.80,.94,1.16),vec3(1.20,1.04,.78),clamp(tw*.75+n1*.9-.3,0.,1.)),gr);float l=dot(c,vec3(.3,.6,.1));
  vec3 au=mix(vec3(.66,.345,.078),vec3(.70,.255,.04),smoothstep(.15,.6,tq+n1*.5-.25));au=mix(au,vec3(.50,.105,.035),smoothstep(.72,.95,tq+n1*.4-.2));
  au*=mix(vec3(.62,.36,.42),vec3(1.12,1.12,1.05),smoothstep(.02,.22,l))*(.16+l*3.3);
  vec3 wi=mix(vec3(.62,.33,.12),vec3(.56,.21,.10),tq)*mix(vec3(.55,.5,.62),vec3(1.),smoothstep(.02,.2,l))*(.2+l*2.6);
  c=mix(c,au,uSeason.z*gr*DECID);c=mix(c,wi,uSeason.w*gr*DECID);c=mix(c,c*vec3(1.12,1.24,.84)+vec3(.012,.02,0.),uSeason.x*gr*DECID);diffuseColor.rgb=c;}
 float sn=vK>.5&&vK<1.5||vK>3.5?0.:vK>2.5&&vK<3.5&&vT>0.?clamp(smoothstep(DECID>.5?.10:.50,DECID>.5?.72:1.05,vWN.y+(vR-.5)*.5+(n1-.5)*.7)*uSnow*1.1,0.,.96):snowAt(vW.xz,vWN.y-(vK>2.5?.12:0.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.86,.95),sn);`;
const em = `if(vK>.5&&vK<1.5){float on=step(vR,.86)*smoothstep(vR*.35,vR*.35+.3,uNight);float fl=.88+.12*sin(uTime*(3.+vR*5.)+vR*60.);totalEmissiveRadiance+=gGl.x<0.?vec3(2.6,1.25,.38)*on*fl*gLit:gGl*(.42+uNight*(1.55+.25*sin(uTime*2.3+vR*40.)));}
 if(vK>3.5)totalEmissiveRadiance+=diffuseColor.rgb*(2.+uNight*2.);
 totalEmissiveRadiance+=diffuseColor.rgb*lampL(vW.xz+vWN.xz*.8)*.55*smoothstep(5.,.5,vW.y-texture2D(uHt,wuv(vW.xz)).r);
 if(vK>2.5&&vK<3.5)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.10,.11,.04)*(1.-uNight);`;
// Baustelle: aS = Beginn, Bewegung und Dauer, Abgang, Art des Abgangs (siehe site.js). uT ist die Uhr der Baustelle.
// uPop: ohne Zeitplan einfach von unten nach oben (Fuß, Höhe, Fortschritt). uBo: Mitte und Drehung, uHf: halbe Maße (x < 0: rund), Boden
const bau = `
#define BAU
attribute vec4 aS;uniform float uT,uLit;uniform vec3 uPop,uHf;uniform vec4 uBo;
float fall(float x){if(x<.6)return 1.-x*x*2.778;float q=(x-.6)*2.5;return .34*q*(1.-q);}
float back(float x){float t=x-1.;return 1.+2.7*t*t*t+1.7*t*t;}
vec3 bauP(vec3 P,vec3 piv,float rd){
 if(uPop.z<1.){float t=clamp(uPop.z*1.75-clamp((piv.y-uPop.x)/uPop.y,0.,1.)*.62-rd*.13,0.,1.);float e=t<=0.?0.:1.+2.2*pow(t-1.,3.)+1.2*pow(t-1.,2.);return piv+vec3(0.,(1.-t)*.5,0.)+(P-piv)*e;}
 if(aS.y<1.)return P;
 float ty=floor(aS.y/4096.),du=(aS.y-ty*4096.)*.01,x=(uT-aS.x*.004+20.)/du,o=aS.z>0.?(uT-aS.z*.004+20.)/.8:-1.;
 if(x<=0.||o>=1.)return piv;
 x=min(x,1.);vec3 r=P-piv,v=vec3(0.);float i=1.-x,s=smoothstep(0.,.2,x),st=floor(aS.w/4096.),am=(aS.w-st*4096.)*.01;
 vec2 l=piv.xz-uBo.xy,k;l=vec2(l.x*uBo.z-l.y*uBo.w,l.x*uBo.w+l.y*uBo.z);
 if(uHf.x<0.)k=normalize(l+1e-4);else k=abs(l.x)-uHf.x>abs(l.y)-uHf.y?vec2(l.x<0.?-1.:1.,0.):vec2(0.,l.y<0.?-1.:1.);
 vec3 n=vec3(k.x*uBo.z+k.y*uBo.w,0.,k.y*uBo.z-k.x*uBo.w);
 if(ty<1.5){float a=(rd-.5)*3.*i;r=vec3(r.x*cos(a)+r.z*sin(a),r.y,r.z*cos(a)-r.x*sin(a))*s;v.y=.8*fall(x);} // Stein fällt an seinen Platz
 else if(ty<2.5){if(r.y>0.)r.y*=2.*x-1.;} // Fläche wächst nach oben
 else if(ty<3.5){float h=abs(r.y),a=1.4*i*i-.2*sin(x*6.283)*i,d=dot(r,n);r.y+=h;v=((r-d*n-vec3(0.,r.y,0.))+n*(d*cos(a)+r.y*sin(a))+vec3(0.,r.y*cos(a)-d*sin(a),0.))*s-vec3(0.,h,0.)-r;} // Pfosten kippt hoch
 else if(ty<4.5){r.y+=dot(r.xz,vec2(-n.z,n.x))*(rd-.5)*.7*i;r*=s;v.y=1.5*fall(x);} // Balken schwebt ein
 else if(ty<5.5){v=n*(.85*i*i-.3*x*i)+vec3(0.,.18*i,0.);r*=s;} // von außen angesetzt
 else if(ty<6.5){r*=back(x);v.y=.25*i;}
 else if(ty<7.5){v=n*.5*i*i+vec3(0.,.55*fall(x),0.);r*=s;} // Ziegel
 else if(ty<8.5){vec3 a=vec3(uBo.z,0.,-uBo.w);float w=uT*1.7,c=cos(w),q=sin(w);r=(r*c+cross(a,r)*q+a*dot(a,r)*(1.-c))*back(x);} // Tretrad
 else{float u=fract(uT*.29+.02),h=am*smoothstep(.06,.62,u);if(ty<9.5){v.y=h;r*=s*(1.-smoothstep(.8,.86,u))*smoothstep(0.,.05,u);}else if(r.y<0.)v.y=h*(1.-smoothstep(.86,1.,u));} // Last am Haken, Seil
 if(o>0.){
  if(st<.5)r*=1.-o;
  else if(st<1.5){v+=n*(.9*o)-vec3(0.,(piv.y-uHf.z-.15)*o*o,0.);float a=o*o*(rd-.5)*2.4;r=vec3(r.x*cos(a)-r.y*sin(a),r.y*cos(a)+r.x*sin(a),r.z)*(1.-smoothstep(.72,1.,o));}
  else if(st<2.5){v.y+=2.*o*o;r*=1.-o*o;}
  else{v.xz-=(piv.xz-uBo.xy)*.75*o;v.y+=1.2*o+3.2*o*(1.-o);r*=1.-o*o;}
 }
 return piv+v+r;}
`;
export const bauU = () => ({ uT: { value: 0 }, uLit: { value: 1 }, uPop: { value: new T.Vector3(0, 1, 1) }, uHf: { value: new T.Vector3(1, 1, 0) }, uBo: { value: new T.Vector4(0, 0, 1, 0) } });
// Schatten der Baustelle: gleiche Bewegung wie im Bild
export function bauDepth(u) {
  const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aP;' + bau)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 piv=position+aP.xyz*16.;transformed=bauP(transformed,piv,fract(aP.w*8.)/.98);}');
  };
  m.customProgramCacheKey = () => 'bautiefe';
  return m;
}
export function pieceMat({ bau: bu = null, decid = 1, leaf = 0, bloom = 0, side = T.DoubleSide } = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, side, shadowSide: T.DoubleSide });
  m.userData.u = bu;
  return patch(m, {
    vdecl: vd +
      (bu ? bau : '') + `varying float vT;\n#define DECID ${decid.toFixed(1)}\n#define BLOOM ${bloom.toFixed(1)}\n#define CLOTHN\n`,
    vert: grow.replace(
        'LEAFLOD',
        leaf
          ? '#ifdef USE_INSTANCING\nfloat wz=step(61.,length(instanceMatrix[3].xz));\n' +
              leafV('clamp(pow(uLeaf.x*(1.-wz*(uLeaf.x>70.?.55:.76))/max(distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz,uEye),1.),1.35),uLeaf.y*(1.-.87*wz),1.)') +
              '\n#endif\n'
          : '',
      ) + 'vT=ir;',
    fdecl: `varying vec3 vW,vWN,vCen;varying float vK,vR,vT,vM;varying vec2 vQ;\n#define DECID ${decid.toFixed(1)}\n` + (leaf ? '' : must) + (bu ? 'uniform float uLit;\n' : ''),
    frag: leaf ? colr.replace(/else if\(vM>31\.5[^\n]*/, '').replace(/else if\(vK>\.5&&vK<1\.5&&vM>99\.5[^]*?\n }(?=else if\(vM>1023)/, '') : colr, // Bäume brauchen keine Hausmuster
    emis: bu ? em.replace('*fl*gLit', '*fl*gLit*uLit') : em,
    // Rückseiten: Stoff und feste Teile von hinten nicht wie von vorn beleuchten
    nrm: 'normal=normalize(normal+mat3(viewMatrix)*bvN);if(vK>1.5&&vK<2.5&&dot(normal,vViewPosition)<0.||vK<.5&&!gl_FrontFacing)normal=-normal;',
    // Kronen werfen auf sich selbst nur weiche, große Schatten
    shad: '\n#if defined(USE_SHADOWMAP)&&defined(USE_INSTANCING)\nif(vK>2.5&&vK<3.5)worldPosition.xyz+=wn*.55;\n#endif\n',
    key: (bu ? 'bau' : 'piece') + decid + leaf + bloom,
  });
}
