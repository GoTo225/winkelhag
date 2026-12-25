// Gemeinsame Uniforms und Shader-Bausteine: Jahreszeit, Wind, Schnee, Nässe, Lampenlicht am Boden.
import * as T from 'three';
export const SIZE = 144,
  WL = -0.5;
export const U = {
  uTime: { value: 0 },
  uSeason: { value: new T.Vector4(0, 1, 0, 0) },
  uSnow: { value: 0 },
  uWet: { value: 0 },
  uNight: { value: 0 },
  uWind: { value: 1 },
  uHt: { value: null },
  uM1: { value: null },
  uM2: { value: null },
  uFlat: { value: 0 },
  uNz: { value: null },
  uWald: { value: null },
  uCk: { value: new T.Vector3() },
  uEye: { value: new T.Vector3() },
  uLeaf: { value: new T.Vector2(60, 0.25) },
};
// Schatten: erst Ecken und Mitte prüfen, nur am Rand weich filtern
{
  const C = T.ShaderChunk,
    f = (s, a, b) => {
      if (!s.includes(a)) console.warn('Shader anders als erwartet:', a.slice(0, 40));
      return s.replace(a, b);
    };
  let s = f(C.shadowmap_pars_fragment, 'unpackRGBAToDepth( texture2D( depths, uv ) )', 'unpackRGBAToDepth( textureLod( depths, uv, 0. ) )');
  const i = s.indexOf('SHADOWMAP_TYPE_PCF_SOFT');
  C.shadowmap_pars_fragment =
    s.slice(0, i) +
    f(
      s.slice(i),
      'uv -= f * texelSize;',
      `uv -= f * texelSize;
float s5=texture2DCompare(shadowMap,uv-texelSize,shadowCoord.z)+texture2DCompare(shadowMap,uv+vec2(2.*dx,-dy),shadowCoord.z)+texture2DCompare(shadowMap,uv+vec2(-dx,2.*dy),shadowCoord.z)+texture2DCompare(shadowMap,uv+2.*texelSize,shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy,shadowCoord.z);
if(s5<.5)shadow=0.;else if(s5<4.5)`,
    );
}
// Sonne fällt in weichen Inseln durch die Wolken, zum Waldrand hin wird es dunkler
{
  const C = T.ShaderChunk,
    a = 'getDirectionalLightInfo( directionalLight, directLight );';
  if (!C.lights_fragment_begin.includes(a)) console.warn('Shader anders als erwartet: Lichtinseln');
  C.lights_fragment_begin = C.lights_fragment_begin.replace(
    a,
    a +
      `
#ifdef WHGL
 directLight.color*=pool(cameraPosition-vViewPosition*mat3(viewMatrix));
#endif`,
  );
}
export const GL = `
#define WHGL
uniform vec3 uCk;
uniform float uTime,uSnow,uWet,uNight,uWind;uniform vec4 uSeason;uniform sampler2D uHt,uM1,uM2,uNz,uWald;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+3.1));}
float vn(vec2 p){vec2 i=floor(p),f=p-i;return textureLod(uNz,(i+f*f*(3.-2.*f)+.5)/256.,0.).r;}
float vA(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fA(vec2 p){return vA(p)*.5+vA(p*2.1+7.)*.3+vA(p*4.3+3.)*.2;}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.2;}
float pool(vec3 w){vec2 q=w.xz-uCk.xy*w.y;float n=vn(q*.048+uTime*vec2(.012,.008))*.62+vn(q*.11-uTime*.01+9.)*.38,r=length(q);
 return mix(1.,mix(.16,1.12,smoothstep(.38,.62,n+.13*smoothstep(50.,8.,r)-.12*smoothstep(48.,80.,r))),uCk.z);}
vec2 wuv(vec2 p){return p/${SIZE.toFixed(1)}+.5;}
vec2 waldAt(vec2 p){return texture2D(uWald,p/460.+.5).rg*step(max(abs(p.x),abs(p.y)),229.);} // Baumkronen von oben: r = Laub, g = alle
float inW(vec2 p){vec2 q=abs(p);return step(max(q.x,q.y),${(SIZE / 2).toFixed(1)});}
vec3 grassC(vec2 p){float a=fb(p*.045),b=fb(p*.3+20.),w=waldAt(p).g;a=smoothstep(.3,.7,a);
 vec3 su=mix(vec3(.082,.142,.052),vec3(.176,.210,.068),a),sp=mix(vec3(.078,.160,.046),vec3(.190,.255,.072),a),au=mix(vec3(.128,.128,.058),vec3(.225,.182,.080),a),wi=mix(vec3(.17,.16,.10),vec3(.26,.22,.13),a);
 vec3 c=(su*uSeason.y+sp*uSeason.x+au*uSeason.z+wi*uSeason.w)*(.74+.52*b);c=mix(c,c*vec3(1.45,1.12,.95),smoothstep(.56,.74,b)*.5);
 return c*mix(vec3(1.),vec3(.50,.66,.80),min(w*1.1,.9));}
float snowAt(vec2 p,float up){return clamp(smoothstep(.35,.7,up+(fb(p*.9)-.5)*.5)*uSnow*1.05,0.,1.);}
vec3 lampL(vec2 p){return inW(p)*texture2D(uM1,wuv(p)).b*vec3(2.,1.18,.24)*uNight;}
`;
// Rauschen einmal in eine Textur backen (r = h21, g = h22.y); vn liest daraus, vA und fA rechnen genau (Wasser, Himmel)
export function bakeNoise(R) {
  const t = (U.uNz.rt ??= new T.WebGLRenderTarget(256, 256, {
      type: T.HalfFloatType,
      format: T.RGFormat,
      depthBuffer: false,
      wrapS: T.RepeatWrapping,
      wrapT: T.RepeatWrapping,
    })),
    m = new T.ShaderMaterial({
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}void main(){vec2 p=floor(gl_FragCoord.xy);p-=256.*step(128.,p);float n=h21(p);gl_FragColor=vec4(n,h21(p+n+3.1),0.,1.);}',
      depthTest: false,
    }),
    q = new T.Mesh(new T.PlaneGeometry(2, 2), m),
    s = new T.Scene();
  q.frustumCulled = false;
  s.add(q);
  R.setRenderTarget(t);
  R.render(s, new T.OrthographicCamera());
  R.setRenderTarget(null);
  q.geometry.dispose();
  m.dispose();
  U.uNz.value = t.texture;
}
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
// Werkstoffe (vM, siehe M in geo.js). vQ läuft auf jedem Viereck von 0 bis 1, die Ableitungen geben daraus Meter.
const colr = `vec2 wp=vec2(vW.x*.9+vW.z*1.1,vW.y*1.2);float n1=fb(abs(vWN.y)>.7?vW.xz*1.7:wp*1.25);
 vec3 bvN=vec3(0.);float gLit=1.;
 vec3 dX=dFdx(vW),dY=dFdy(vW);vec2 qX=dFdx(vQ),qY=dFdy(vQ);
 if(vK<.5&&vM>.5){
  vec3 nn=cross(dX,dY),r1=cross(dY,nn),r2=cross(nn,dX);float de=1./max(dot(nn,nn),1e-20);
  vec3 gu=(qX.x*r1+qY.x*r2)*de,gv=(qX.y*r1+qY.y*r2)*de;
  float lu=1./max(length(gu),1e-4),lv=1./max(length(gv),1e-4),px=max(length(dX),length(dY));
  if(vM<3.5||vM>4.5){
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
   float n2=vn(wp*vec2(1.1,.75)+3.),n3=vn(wp*vec2(5.,2.2)+9.),h=vW.y-texture2D(uHt,wuv(vW.xz)).r;
   diffuseColor.rgb*=mix(vec3(.84,.83,.80),vec3(1.07,1.05,1.02),smoothstep(.2,.8,n2*.7+n3*.3));
   diffuseColor.rgb*=mix(vec3(.74,.70,.60),vec3(1.),smoothstep(-.1,1.5,h+n3*.7-.2));
  }
 }else if(vK>.5&&vK<1.5&&vM>19.5&&vM<22.5){
  // Bleiglas: Scheiben mit eigener Farbe, dazwischen dunkle Ruten. Der Angelpunkt ist die Fenstermitte.
  vec3 tq=normalize(vec3(vWN.z,0.,-vWN.x)+1e-5);vec2 q=vec2(dot(vW-vCen,tq),vW.y-vCen.y);
  vec2 c=vM<20.5?vec2(q.x/.17+q.y/.25,q.x/.17-q.y/.25)+.5:q/vec2(.15,.2)+.5;
  vec2 fw=fwidth(c),d=.5-abs(fract(c)-.5),ln=1.-smoothstep(vec2(.065),vec2(.065)+fw,d);float w=max(ln.x,ln.y),av=smoothstep(.35,.9,max(fw.x,fw.y));
  float ce=h21(floor(c)+floor(vR*50.)+3.);w=mix(w,.24,av);
  diffuseColor.rgb=mix(mix(diffuseColor.rgb*.75,vec3(.16,.27,.28),ce*ce*.8),vec3(.022,.020,.019),w);gLit=(1.-w*.93)*mix(.62+.6*ce,.95,av);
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
const em = `if(vK>.5&&vK<1.5){float on=step(vR,.86)*smoothstep(vR*.35,vR*.35+.3,uNight);float fl=.88+.12*sin(uTime*(3.+vR*5.)+vR*60.);totalEmissiveRadiance+=vec3(2.6,1.25,.38)*on*fl*gLit;}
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
    fdecl: `varying vec3 vW,vWN,vCen;varying float vK,vR,vT,vM;varying vec2 vQ;\n#define DECID ${decid.toFixed(1)}\n` + (bu ? 'uniform float uLit;\n' : ''),
    frag: colr,
    emis: bu ? em.replace('*fl*gLit', '*fl*gLit*uLit') : em,
    // Rückseiten: Stoff und feste Teile von hinten nicht wie von vorn beleuchten
    nrm: 'normal=normalize(normal+mat3(viewMatrix)*bvN);if(vK>1.5&&vK<2.5&&dot(normal,vViewPosition)<0.||vK<.5&&!gl_FrontFacing)normal=-normal;',
    // Kronen werfen auf sich selbst nur weiche, große Schatten
    shad: '\n#if defined(USE_SHADOWMAP)&&defined(USE_INSTANCING)\nif(vK>2.5&&vK<3.5)worldPosition.xyz+=wn*.55;\n#endif\n',
    key: (bu ? 'bau' : 'piece') + decid + leaf + bloom,
  });
}
