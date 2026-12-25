// Effekte: Rauch, Bauwirbel, Luft, Wetter, kleine Flieger, Glut, Dunst. Alles rechnet die Grafikkarte, hier entstehen nur Startwerte.
// Farben kommen aus Himmel und Sonne (uAmb, uSunC), darum passt alles zu jeder Tageszeit.
import * as T from 'three';
import { U, GL, SIZE, WL } from './shade.js';
import { rng, hyp, clamp, lerp, smooth, sample, inside, TAU } from './util.js';
import { Frame } from './geo.js';
import { PAL } from './parts.js';
import { topOf } from './world.js';
import { Birds } from './birds.js';
const N = 512, // Kantenlänge der Dachkarte
  RING = 1400, // Platz für kurzlebige Teilchen
  COL = new T.Color(),
  ID = new T.Matrix4().makeScale(0, 0, 0),
  white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1),
  none = new T.DataTexture(new Uint8Array(4), 1, 1);
white.needsUpdate = none.needsUpdate = true;
export const F = {
  ...U,
  uTop: { value: none }, // Dachkarte: Höhe, Normale x, Normale z, 1 = Bau
  uSh: { value: white },
  uShM: { value: ID },
  uAmb: { value: new T.Color() },
  uSunC: { value: new T.Color() },
  uDir: { value: new T.Vector3(0, 1, 0) },
  uFogC: { value: new T.Color() },
  uFog: { value: 0 },
  uPx: { value: 0.001 }, // Bildpunkt in Metern je Meter Abstand
  uFire: { value: 0.6 },
  uC: { value: new T.Vector3() },
  uBox: { value: 44 }, // Kantenlänge des Wetters, nah kleiner und damit dichter
};
export const FX =
  GL +
  `
uniform sampler2D uTop,uSh;uniform mat4 uShM;uniform vec3 uAmb,uSunC,uDir,uFogC,uC;uniform float uFog,uPx,uFire,uBox;
float hs(float n){return fract(sin(n*12.9898)*43758.5453);}
vec3 h3(float n){return vec3(hs(n),hs(n+17.3),hs(n+41.7));}
float gnd(vec2 p){return textureLod(uHt,wuv(p),0.).r;}
vec4 roof(vec2 p){return textureLod(uTop,wuv(p),0.)*inW(p);}
float surf(vec2 p){vec4 r=roof(p);float g=max(gnd(p),${WL.toFixed(2)});return r.a>.5?max(r.x,g):g;}
float sunAt(vec3 p){vec3 c=(uShM*vec4(p,1.)).xyz;float s=1.;if(all(lessThan(abs(c.xy-.5),vec2(.49))))s=step(c.z-.002,dot(textureLod(uSh,c.xy,0.),vec4(255./256.*vec4(1.,1./256.,1./65536.,1./16777216.))));return s*pool(p);}
vec3 lit(vec3 p,float k){return uAmb+uSunC*k*sunAt(p);}
const vec4 OFF=vec4(2.,2.,2.,1.);
`;
const mat = (o) => new T.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, side: T.DoubleSide, ...o, uniforms: { ...F, ...o.uniforms } });
// ---------- Rauch: ein Band je Kamin, dreht sich zur Kamera ----------
const SMOKE_V =
  FX +
  `attribute vec4 iO,iS;varying vec2 q;varying float a,vD,s,H;varying vec3 vL,vS;
float lean;vec2 wd;float A;
vec3 ce(float t){float y=t*H,ph=y*(2.2+.9*hs(s*7.))-uTime*(1.25+.3*hs(s*3.))+s*40.;
 float am=(.012+.30*pow(t,1.15)+.05*sin(uTime*.31+s*20.)*t)*A;
 vec2 o=wd*(sin(ph)+.45*sin(ph*2.13+s*9.-uTime*.4))*am+vec2(-wd.y,wd.x)*(cos(ph*.81+s*7.)+.4*sin(ph*1.7+s*3.))*am;
 return iO.xyz+vec3(wd.x*lean*pow(t,1.7)*H+o.x,y*(1.-.10*uWind*t),wd.y*lean*pow(t,1.7)*H+o.y);}
void main(){q=position.xy;s=iO.w;H=iS.w*(.8+.35*uFire);float t=q.y;float on=smoothstep(iS.z,iS.z+.08,uFire);a=0.;
 if(on<.01){gl_Position=OFF;return;}
 float gu=vn(vec2(uTime*.22+s*50.,s*9.));wd=normalize(vec2(.8,.5)+(gu-.5)*vec2(-.5,.8));lean=(.06+.34*uWind)*(.5+gu);A=.55+.75*hs(s*11.);
 vec3 p=ce(t),d=ce(t+.03)-p,V=cameraPosition-p;vD=length(V);V/=vD;vec3 si=normalize(cross(d,V));
 float th=iS.x*(.62+1.1*t)*(.8+.3*sin(t*H*1.7-uTime*1.1+s*30.))*smoothstep(1.02,.8,t)*mix(.7,1.,on);
 th=max(th,vD*uPx*1.1);p+=si*q.x*th;
 // Zugpausen wandern mit dem Rauch nach oben
 float r=vn(vec2(t*H*.42-uTime*.36,s*91.));a=on*mix(1.,smoothstep(.2,.55,r),iS.y)*pow(1.-t,.85)*smoothstep(0.,.02,t);
 vS=si;vL=cross(si,normalize(d));if(dot(vL,V)<0.)vL=-vL;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const SMOKE_F =
  FX +
  `varying vec2 q;varying float a,vD,s,H;varying vec3 vL,vS;void main(){float t=q.y,x=abs(q.x);
 float n=fb(vec2(q.x*1.3+s*30.,t*H*1.5-uTime*1.3+s*9.));float k=smoothstep(1.,mix(.55,.1,t),x)*mix(1.,smoothstep(t*.62-.12,t*.62+.22,n),smoothstep(.12,.5,t));
 k*=a*.86;if(k<.004)discard;
 vec3 N=normalize(vS*q.x+vL*sqrt(max(0.,1.-x*x)));float l=dot(N,uDir)*.5+.5;
 vec3 al=vec3(.98,.95,.91)*(.88+.22*n);if(s>=10.)al*=vec3(.42,.40,.41);vec3 c=al*(uAmb*(.95+.25*N.y)+uSunC*(.22+.55*l*l));
 float fg=1.-exp(-vD*vD*uFog*uFog);gl_FragColor=vec4(mix(c,uFogC,fg*.7)*k,k);}`;
// ---------- Kurze Wirbel: Staub 0, Splitter 1, Span 2, Halm 3, Funkeln 4, Blatt 5, Blüte 6, Tropfen 7, Ring 8, Herz 9, Note 10, Hauch 11 ----------
const B_V =
  FX +
  `attribute vec4 iA,iB,iC;attribute vec3 iD;varying vec2 q;varying vec4 c;flat varying int k;varying float sd,sh;
mat3 rot(vec3 a,float r){float s=sin(r),o=cos(r),t=1.-o;return mat3(t*a.x*a.x+o,t*a.x*a.y+s*a.z,t*a.x*a.z-s*a.y,t*a.x*a.y-s*a.z,t*a.y*a.y+o,t*a.y*a.z+s*a.x,t*a.x*a.z+s*a.y,t*a.y*a.z-s*a.x,t*a.z*a.z+o);}
void main(){q=position.xy;k=int(iC.x+.5);sd=iC.z;sh=1.;float t=uTime-iA.w,u=t/iB.w;if(u<=0.||u>=1.){gl_Position=OFF;return;}
 float g=0.,dr=2.6;if(k==1){g=7.5;dr=.5;}else if(k==2||k==3){g=3.4;dr=1.5;}else if(k==5||k==6){g=1.5;dr=1.9;}else if(k==7){g=9.;dr=.1;}else if(k==0||k==11)g=-.12;else if(k==4)g=-.15;
 vec3 p=iA.xyz,v=iB.xyz;float a=1.,s=iC.y,fl=iC.w,tl=1e3;bool body=k==1||k==2||k==3||k==5||k==6;
 if(g>1.){float h=max(0.,p.y-fl),w=v.y;tl=(w+sqrt(w*w+2.*g*h))/g;}
 float m=min(t,tl);p+=v*(1.-exp(-dr*m))/dr;p.y-=.5*g*m*m;
 if(body)p.y=max(p.y,fl+s*.35);
 if(k==0){s*=.45+1.15*sqrt(u);a=pow(1.-u,1.4)*smoothstep(0.,.1,u)*iC.w;p.y=max(p.y,gnd(p.xz)+s*.32);}
 else if(k==11){s*=.4+1.3*u;a=pow(1.-u,1.5)*smoothstep(0.,.15,u)*.42;}
 else if(k==4){a=sin(u*3.14)*(.55+.45*sin(t*17.+sd*60.));}
 else if(body)s*=smoothstep(0.,.07,u)*smoothstep(1.,.8,u);
 else if(k==7){if(t>tl){gl_Position=OFF;return;}}
 else if(k==8){s*=.15+.85*sqrt(u);a=(1.-u);}
 vec4 e=viewMatrix*vec4(p,1.);float D=-e.z;
 if(body){vec3 ax=normalize(h3(sd*91.)-.5);float r=m*(5.+9.*hs(sd*7.))*(k>4?.6:1.)+sd*50.;mat3 M=rot(ax,r);
  if(t>tl)M=mat3(cos(sd*9.),0.,sin(sd*9.),-sin(sd*9.),.0,cos(sd*9.),0.,1.,0.);
  s=max(s,D*uPx*1.1);vec3 nn=M[2];if(dot(nn,cameraPosition-p)<0.)nn=-nn;sh=.55+.75*max(0.,dot(nn,uDir));e=viewMatrix*vec4(p+M*vec3(q*s,0.),1.);}
 else if(k==8){e=viewMatrix*vec4(p.x+q.x*s,p.y+.02,p.z+q.y*s,1.);}
 else if(k==7){vec3 w=vec3(v.x,v.y-g*t,v.z);vec2 d=(viewMatrix*vec4(w,0.)).xy;float L=length(d);d=L>.01?d/L:vec2(0.,1.);s=max(s,D*uPx*.9);e.xy+=(vec2(d.y,-d.x)*q.x*.6+d*q.y*(1.+L*.16))*s;}
 else if(k==9||k==10){float z=u<.14?u/.14:1.;z=1.+2.7*pow(z-1.,3.)+1.7*pow(z-1.,2.);z*=smoothstep(1.,.86,u);s=max(s,D*uPx*15.)*z;float r=sin(t*3.4+sd*6.)*.13;e.xyz+=normalize(-e.xyz)*.7;e.xy+=mat2(cos(r),sin(r),-sin(r),cos(r))*q*s;}
 else{s=max(s,D*uPx*(k==4?2.6:1.));float r=sd*6.+u*.8;e.xy+=(k==4?q:mat2(cos(r),sin(r),-sin(r),cos(r))*q)*s;}
 vec3 L=lit(p+vec3(0.,.15,0.),body?.9:.62);c=vec4(iD*(k==9||k==10?vec3(1.):L),a);gl_Position=projectionMatrix*e;}`;
const B_F =
  FX +
  `varying vec2 q;varying vec4 c;flat varying int k;varying float sd,sh;
float heart(vec2 p){p.x=abs(p.x);p.y+=.62;p*=.78;if(p.x+p.y>1.)return length(p-vec2(.25,.75))-.3536;vec2 a=p-vec2(0.,1.),b=p-.5*max(p.x+p.y,0.);return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y);}
void main(){vec3 o=c.rgb*sh;float a=c.a,add=0.,d=length(q);
 if(k==0||k==11){float n=fb(q*1.5+sd*40.);a*=smoothstep(1.,.0,d+(n-.5)*1.1);o*=.9+.25*q.y;}
 else if(k==1){vec2 e=abs(q*mat2(.96,.28,-.28,.96));float f=max(e.x*(1.+.3*sd),e.y*(1.2-.3*sd))+.35*min(e.x,e.y);if(f>.92)discard;o*=q.y>.25-.4*q.x*sd?1.15:.78;}
 else if(k==2){vec2 e=q*vec2(1.,1.5)+vec2(0.,.75);float f=length(e);if(abs(f-1.05)>.24||q.y<-.75)discard;o*=.8+.5*smoothstep(.8,1.3,f);}
 else if(k==3){if(abs(q.y+q.x*q.x*.12*(sd-.5))>.11)discard;}
 else if(k==4){float f=max(0.,1.-d);a*=min(1.,exp(-abs(q.x*q.y)*46.)*f*f*1.6+exp(-d*d*26.)*1.3);o=vec3(1.45,1.12,.55)*mix(1.25,.8,uNight);add=.85;}
 else if(k==5){float w=.62*(1.-q.y*q.y)*(1.-.25*q.y);if(abs(q.x)>w)discard;o*=(abs(q.x)<.07?1.2:1.)*(q.x>0.?1.08:.86);}
 else if(k==6){float w=.75*sqrt(max(0.,1.-q.y*q.y))*(.75+.35*q.y);if(abs(q.x)>w)discard;o*=.85+.2*q.y;}
 else if(k==7){a*=smoothstep(1.,.2,d)*.8;o+=.25*uAmb*smoothstep(.5,0.,length(q-vec2(-.2,.3)));}
 else if(k==8){a*=smoothstep(.16,.0,abs(d-.8))*.55;}
 else if(k==9){float f=heart(q*1.05);float w=max(fwidth(f),.01);a=smoothstep(w,-w,f);if(a<.01)discard;o*=(q.x<-.02?1.1:.92)*(.9+.18*q.y);o*=mix(1.,.62,uNight);}
 else{vec2 p=q-vec2(-.28,-.52);p=mat2(.92,.38,-.38,.92)*p;float f=length(p*vec2(1.,1.4))-.34;vec2 b=abs(q-vec2(.0,.12))-vec2(.055,.66);f=min(f,max(b.x,b.y));vec2 h=q-vec2(.06,.72);f=min(f,h.x<0.?1.:max(abs(h.y+h.x*h.x*.8+h.x*.35)-.13*(1.-h.x*.8),h.x-.62));float w=max(fwidth(f),.01);a=smoothstep(w,-w,f);if(a<.01)discard;o*=mix(1.,.62,uNight);}
 if(a<.004)discard;gl_FragColor=vec4(o*a,a*(1.-add));}`;
// ---------- Luft um die Kamera: 0 Staub und Pollen, 1 Schirmchen, 2 Blätter im Wind, 3 Blüten im Wind, 4 Schnee, 5 Schneeglitzern, 6 Regen, 7 Regenspritzer ----------
// 8 Blätter aus Kronen, bleiben eine Weile liegen, 9 Blüten aus Kronen
const A_V =
  FX +
  `attribute vec4 iR,iT;uniform int uM;uniform float uA;varying vec2 q;varying vec4 c;varying float r,sh;
vec3 wrap(vec3 o,vec3 B){vec2 C=uM==4||uM==6?mix(uC.xz,cameraPosition.xz,.3):uC.xz;return vec3(mod(o.xz-C+B.xz*.5,B.xz)-B.xz*.5+C,0.).xzy;}
void fly(float an,vec3 n,vec3 p,float s,out vec4 e){vec3 a=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))),b=cross(n,a);float C=cos(an),S=sin(an);vec3 u=a*C+b*S,v=b*C-a*S;e=viewMatrix*vec4(p+(u*q.x+v*q.y)*s,1.);vec3 w=n;if(dot(w,cameraPosition-p)<0.)w=-w;sh=.6+.65*max(0.,dot(w,uDir));}
void main(){q=position.xy;r=iR.w;sh=1.;float t=uTime,a=uA;vec3 p;vec4 e;float s=.05;vec3 al=vec3(1.);
 vec3 wv=vec3(.8,0.,.5)*uWind;
 if(uM==0){vec3 B=vec3(44.,0.,44.);p=wrap(iR.xyz*B+wv*t*.16+vec3(sin(t*.21+r*30.),0.,cos(t*.17+r*50.))*1.3,B);float g=surf(p.xz);p.y=g+.25+iR.y*iR.y*8.5+sin(t*.3+r*40.)*.35;
  float su=sunAt(p);if(su<.05){gl_Position=OFF;return;}vec3 V=normalize(p-cameraPosition);
  float gl=pow(.5+.5*sin(t*(.7+r*1.6)+r*90.),5.);a*=su*(.10+.9*gl)*(.45+.9*pow(max(0.,dot(V,uDir)),3.))*smoothstep(3.,8.,distance(p,cameraPosition));e=viewMatrix*vec4(p,1.);s=.022+.02*iR.x;float m=-e.z*uPx*1.5;a*=min(1.,s/m*1.8);s=max(s,m);e.xy+=q*s;al=uSunC*(r<.3?vec3(1.,.92,.45):vec3(1.,.93,.78));}
 else if(uM==1){vec3 B=vec3(46.,0.,46.);p=wrap(iR.xyz*B+wv*t*.42+vec3(sin(t*.4+r*20.),0.,cos(t*.33+r*30.))*.9,B);p.y=surf(p.xz)+.5+mod(iR.y*5.+sin(t*.23+r*50.)*1.3+t*.03,5.5);e=viewMatrix*vec4(p,1.);s=max(.065+.03*iR.x,-e.z*uPx*2.);float R=sin(t*.9+r*30.)*.35;e.xy+=mat2(cos(R),sin(R),-sin(R),cos(R))*q*s;al=lit(p,.9)*vec3(1.05,1.02,.95);a*=smoothstep(2.5,6.,-e.z);}
 else if(uM==2||uM==3){vec3 B=vec3(50.,0.,50.);float T=9.+6.*iR.y,cy=t/T+r,f=fract(cy);p=wrap(vec3(iR.x+hs(floor(cy)+r*9.),0.,iR.z+hs(floor(cy)*1.7+r*5.))*B+wv*f*T*.55+vec3(sin(t*1.3+r*20.),0.,cos(t*1.1+r*30.))*.55,B);
  p.y=surf(p.xz)+mix(8.5,.05,f);s=uM==2?.10:.065;s*=smoothstep(0.,.08,f)*smoothstep(1.,.96,f);float w=t*(1.6+r*2.2)+r*40.;vec3 n=normalize(vec3(sin(w)*1.1,cos(w*.7),cos(w*.8+r*6.)));s=max(s,distance(p,cameraPosition)*uPx*step(.001,s)*1.1);fly(w*.6,n,p,s,e);}
 else if(uM==8||uM==9){
  // iT = Krone (Ort, Höhe, Halbmesser), iR = Zufall
  float T=uM==8?70.+30.*iR.y:34.,cy=t/T+r,i=floor(cy),f=fract(cy)*T;vec3 h=h3(i*3.7+r*97.+iR.x*31.);float an=h.x*6.283,R=iT.w*sqrt(h.y);
  vec2 o=iT.xz+vec2(cos(an),sin(an))*R;float y0=gnd(iT.xz)+iT.y*(.75+.35*h.z);float fall=(uM==8?4.5:6.)+3.*h.z;vec2 dr=normalize(wv.xz)*(.5+1.9*h.x)*uWind;vec2 en=o+dr;float g=surf(en);
  float u=clamp(f/fall,0.,1.);p=vec3(mix(o,en,u)+vec2(sin(f*2.1+r*30.),cos(f*1.7+r*20.))*.38*sin(u*3.14),0.).xzy;p.y=mix(y0,g+.035,u*u*.4+u*.6);s=(uM==8?.115:.07)*(.75+.5*iR.z);
  vec3 n;float w=f*(2.2+r*2.)+r*40.;vec3 rest=vec3(0.,1.,0.);vec4 ro=roof(en);
  if(ro.a>.5&&ro.x>g-.05)rest=normalize(vec3(ro.y,sqrt(max(.05,1.-ro.y*ro.y-ro.z*ro.z)),ro.z));
  else if(g<=${(WL + 0.001).toFixed(3)}){p.xz+=vec2(.05,.03)*max(0.,f-fall);p.y+=.012*sin(t*1.4+r*9.);if(gnd(p.xz)>${(WL - 0.05).toFixed(2)})s=0.;}
  else{vec2 um=wuv(en);if(textureLod(uM1,um,0.).r<.3&&textureLod(uM1,um,0.).g<.3&&textureLod(uM2,um,0.).g<.3)g+=.10+.20*h.y;float ee=.4;rest=normalize(vec3(gnd(en-vec2(ee,0.))-gnd(en+vec2(ee,0.)),2.*ee,gnd(en-vec2(0.,ee))-gnd(en+vec2(0.,ee))));p.y=mix(y0,g+.035,u*u*.4+u*.6);}
  n=normalize(mix(vec3(sin(w)*1.1,cos(w*.7),cos(w*.8+r*6.)),rest,smoothstep(.9,1.,u)));p+=rest*.03*step(1.,u);
  s*=smoothstep(0.,.6,f)*smoothstep(T,T-2.5,f);s=max(s,distance(p,cameraPosition)*uPx*step(.001,s)*1.1);fly(mix(w*.6,r*30.,step(1.,u)),n,p,s,e);}
 else if(uM==4){vec3 B=vec3(uBox,uBox*.6,uBox);float z=pow(iR.w,3.),v=.75+z*1.1;p=wrap(iR.xyz*B+wv*t*.45+vec3(sin(t*.7+r*20.),0.,cos(t*.6+r*30.))*(.35+.5*(1.-z)),B);p.y=uC.y-4.+mod(iR.y*B.y-t*v,B.y);float g=surf(p.xz);if(p.y<g){gl_Position=OFF;return;}e=viewMatrix*vec4(p,1.);s=.034+.066*z;float m=-e.z*uPx*1.35;a*=min(1.,s/m*1.9)*smoothstep(4.,11.,-e.z)*(.72+.28*z);s=max(s,m);e.xy+=q*s;al=lit(p,.7)*1.4;}
 else if(uM==5){vec3 B=vec3(38.,0.,38.);p=wrap(iR.xyz*B,B);p.y=surf(p.xz)+.05;float su=sunAt(p+vec3(0.,.1,0.));if(su<.05||p.y<${(WL + 0.1).toFixed(2)}){gl_Position=OFF;return;}vec3 V=normalize(cameraPosition-p),H=normalize(V+uDir),n=normalize(h3(r*77.+iR.x)-.5+vec3(0.,.35,0.));
  float g=pow(max(0.,dot(H,n)),26.)+pow(.5+.5*sin(t*1.1+r*200.+dot(V,vec3(60.,40.,50.))),30.)*.5;a*=su*g;if(a<.02){gl_Position=OFF;return;}e=viewMatrix*vec4(p,1.);s=max(.035,-e.z*uPx*2.2);e.xy+=q*s;al=uSunC*vec3(.85,.95,1.15);}
 else if(uM==6){vec3 B=vec3(uBox,uBox*.65,uBox);float v=17.+7.*r;p=wrap(iR.xyz*B+wv*1.3*t,B);p.y=uC.y-4.+mod(iR.y*B.y-t*v,B.y);float g=surf(p.xz);if(p.y<g){gl_Position=OFF;return;}vec3 d=normalize(vec3(wv.x*1.3,-v,wv.z*1.3));float L=min(.6+.4*r,p.y-g);e=viewMatrix*vec4(p,1.);vec3 dv=(viewMatrix*vec4(d,0.)).xyz;vec2 sd=normalize(vec2(dv.y,-dv.x)+1e-5);float w=max(.006,-e.z*uPx*.72);e.xyz-=dv*L*(q.y*.5+.5);e.xy+=sd*q.x*w;a*=smoothstep(3.,14.,-e.z)*(.45+.55*r);al=uAmb*1.5+uSunC*.4+.05;}
 else{float T=.32+.2*r,cy=t/T+r*7.,i=floor(cy),u=fract(cy);vec3 B=vec3(44.,0.,44.);p=wrap(h3(mod(i,997.)*1.31+r*77.+iR.x*13.)*B,B);p.y=surf(p.xz);bool wa=p.y<=${(WL + 0.001).toFixed(3)};e=viewMatrix*vec4(p,1.);float D=-e.z;
  if(wa){s=.05+.26*u;e=viewMatrix*vec4(p+vec3(q.x*s,.02,q.y*s),1.);a*=(1.-u)*.8;r=2.;}else{s=max(.06+.05*iR.y,D*uPx*2.4);e.xy+=vec2(q.x,q.y*.8+.7)*s;a*=smoothstep(60.,22.,D)*smoothstep(8.,16.,D);r=u;}al=uAmb*1.35+uSunC*.4;}
 // Farben der festen Teilchen
 if(uM==2||uM==8)al=(r<.34?vec3(.62,.13,.03):r<.62?vec3(.80,.33,.04):r<.86?vec3(.85,.55,.08):vec3(.38,.19,.06))*lit(p,.9);
 if(uM==3||uM==9)al=(r<.5?vec3(.93,.66,.74):vec3(.95,.86,.86))*lit(p,.9);
 c=vec4(al,a);if(a<.004){gl_Position=OFF;return;}gl_Position=projectionMatrix*e;}`;
const A_F =
  FX +
  `uniform int uM;varying vec2 q;varying vec4 c;varying float r,sh;void main(){float d=length(q),a=c.a,add=0.;vec3 o=c.rgb*sh;
 if(uM==0){a*=smoothstep(1.,.1,d);add=.55;}
 else if(uM==1){float an=atan(q.x,q.y);float up=step(-.15,q.y);float f=smoothstep(1.,.75,d)*(pow(abs(cos(an*9.)),14.)*.7+.08)*smoothstep(.05,.3,d)*up;f=max(f,smoothstep(.055,.02,abs(q.x))*step(-.62,q.y)*step(q.y,.05));float b=smoothstep(.13,.07,length((q+vec2(0.,.7))*vec2(1.,.6)));a*=max(f*.95,b);o=mix(o,o*vec3(.5,.36,.2),b);}
 else if(uM==2||uM==8){float w=.66*(1.-q.y*q.y)*(1.-.3*q.y);if(abs(q.x)>w)discard;o*=(abs(q.x)<.06?.72:1.)*(q.x>0.?1.1:.88);}
 else if(uM==3||uM==9){float w=.8*sqrt(max(0.,1.-q.y*q.y))*(.75+.35*q.y);if(abs(q.x)>w)discard;o*=.86+.2*q.y;}
 else if(uM==4)a*=smoothstep(1.,.25,d);
 else if(uM==5){float f=max(0.,1.-d);a*=min(1.,exp(-abs(q.x*q.y)*50.)*f*f*1.5+exp(-d*d*24.));o*=1.6;add=1.;}
 else if(uM==6)a*=(1.-abs(q.x))*(.35+.65*(q.y*.5+.5))*.85;
 else{if(r>1.)a*=smoothstep(.22,0.,abs(d-.76))*.5;else{vec2 p=q;float s=0.;for(int i=-1;i<=1;i++){float x=float(i)*r*.75,y=-.75+(1.7-abs(float(i))*.5)*r*(1.-r)*2.1;s+=smoothstep(.2*(1.2-r),.03,length(p-vec2(x,y)));}s+=smoothstep(.16,0.,abs(length((p+vec2(0.,.75))*vec2(1.,2.4))-r*.9))*.6*(1.-r);a*=min(1.,s)*.6*(1.-r*r);}}
 if(a<.004)discard;gl_FragColor=vec4(o*a,a*(1.-add));}`;
// ---------- Am Ort: 0 Schmetterling, 1 Biene, 2 Libelle, 3 Glühwürmchen, 4 sein Schein, 5 Falter, 6 Funken, 7 Schmiedefunken, 8 Traufe ----------
const C_V =
  FX +
  `attribute vec4 iA,iB;uniform float uK[9];varying vec2 q;varying vec4 c;flat varying int k;varying float r,u;
vec3 spot(float i,float R){vec3 h=h3(mod(i,997.)*5.31+r*83.);float a=h.x*6.283;return vec3(iA.x+cos(a)*R*sqrt(h.y),0.,iA.z+sin(a)*R*sqrt(h.y));}
void wings(vec3 p,vec3 f,float b,float s){vec3 ri=normalize(cross(f,vec3(0.,1.,0.))),up=cross(ri,f);vec3 o=f*q.y+(ri*q.x*cos(b)+up*abs(q.x)*sin(b));vec3 n=normalize(up*cos(b)-ri*sign(q.x+.001)*sin(b));if(dot(n,cameraPosition-p)<0.)n=-n;
 c.rgb=lit(p,.35+.65*max(0.,dot(n,uDir)));gl_Position=projectionMatrix*viewMatrix*vec4(p+o*max(s,distance(p,cameraPosition)*uPx*2.),1.);}
void main(){q=position.xy;k=int(iA.w+.5);r=iB.x;u=0.;float t=uTime,am=uK[k];c=vec4(1.);if(am<.02||fract(r*7.31)>am+.02){gl_Position=OFF;return;}
 if(k==0){float T=4.5+4.*r,cy=t/T+r*9.,i=floor(cy),f=fract(cy),m=smoothstep(0.,.62,f);vec3 a=spot(i,iB.y),b=spot(i+1.,iB.y);vec3 p=mix(a,b,m);float air=sin(m*3.14159);p.y=surf(p.xz)+iB.z+air*(.5+.7*hs(i+r))+air*.22*sin(t*5.3+r*30.);p.xz+=vec2(sin(t*3.7+r*20.),cos(t*3.1+r*40.))*.28*air;
  vec3 d=b-a+vec3(sin(t*2.3+r*9.),0.,cos(t*2.+r*8.))*1.2*air+vec3(.01,0.,0.);d.y=air*.4;float be=air>.06?sin(t*24.+r*50.)*1.05+.25:.75+.62*sin(t*1.7+r*30.);wings(p,normalize(d),be,iB.w);}
 else if(k==1){float T=3.2+2.5*r,cy=t/T+r*9.,i=floor(cy),f=fract(cy);float home=mod(i,2.);vec3 A=iA.xyz,Bp=vec3(iB.y,0.,iB.z);vec3 h=h3(mod(i,997.)*3.1+r*50.)-.5;Bp.xz+=h.xz*2.4;Bp.y=surf(Bp.xz)+.45+h.y*.3;A+=(h3(r*71.)-.5)*vec3(1.7,.35,.4);vec3 a=home<.5?A:Bp,b=home<.5?Bp:A;if(iB.w>.5){a=A+(h3(mod(i,997.)+r*9.)-.5)*vec3(2.2,1.,1.6);b=A+(h3(mod(i,997.)+1.+r*9.)-.5)*vec3(2.2,1.,1.6);}
  float m=smoothstep(0.,.8,f);vec3 p=mix(a,b,m);p.y+=sin(m*3.14)*.7;p+=vec3(sin(t*6.+r*20.),sin(t*7.3+r*40.),cos(t*5.1+r*60.))*.09;vec4 e=viewMatrix*vec4(p,1.);vec2 d=(viewMatrix*vec4(b-a,0.)).xy;float s=max(.075,-e.z*uPx*2.2);if(d.x<0.)q.x=-q.x;e.xy+=position.xy*s;c.rgb=lit(p,.8);gl_Position=projectionMatrix*e;}
 else if(k==2){float T=1.5+1.3*r,cy=t/T+r*9.,i=floor(cy),f=fract(cy),m=smoothstep(0.,.42,f);vec3 a=spot(i,iB.y),b=spot(i+1.,iB.y);vec3 p=mix(a,b,m);p.y=max(${WL.toFixed(2)},gnd(p.xz))+.35+.55*mix(hs(i+r),hs(i+1.+r),m)+.05*sin(t*3.+r*9.);float an=t*.25+r*20.;vec3 d=mix(b-a,vec3(cos(an),0.,sin(an)),smoothstep(.4,.7,f));d.y=0.;wings(p,normalize(d+vec3(.001)),.12+.38*sin(t*70.+r*9.),iB.w);}
 else if(k==3||k==4){vec3 p=iA.xyz+vec3(sin(t*.23+r*40.)*1.7+sin(t*.61+r*17.)*.55,0.,cos(t*.19+r*60.)*1.7+cos(t*.53+r*23.)*.55);float g=surf(p.xz);p.y=g+.35+iB.z+.32*sin(t*.47+r*31.)+.12*sin(t*1.3+r*50.);float P=3.2+3.*fract(r*13.),v=fract(t/P+r*5.);float pu=smoothstep(0.,.18,v)*smoothstep(.72,.28,v);if(pu<.01){gl_Position=OFF;return;}
  c.a=pu;if(k==3){vec4 e=viewMatrix*vec4(p,1.);e.xy+=q*max(.17,-e.z*uPx*5.);gl_Position=projectionMatrix*e;}else{float R=1.15;vec2 z=p.xz+q*R;if(roof(p.xz).a>.5){gl_Position=OFF;return;}vec3 w=vec3(z.x,max(gnd(z),${WL.toFixed(2)})+.17,z.y);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}}
 else if(k==5){float w=t*(1.3+r)*1.6+r*40.;float R=.17+.3*pow(.5+.5*sin(t*.7+r*30.),2.);vec3 p=iA.xyz+vec3(cos(w)*R,sin(w*1.31+r*9.)*.2+.05,sin(w)*R)+vec3(sin(t*9.+r*7.),sin(t*11.),cos(t*8.+r*5.))*.03;vec3 d=normalize(vec3(-sin(w),.35,cos(w)));wings(p,d,sin(t*31.+r*60.),iB.w);c.rgb+=vec3(1.5,.95,.42)*uNight*.8;}
 else if(k==6){float T=1.5+1.4*r,cy=t/T+r*9.,i=mod(floor(cy),997.);u=fract(cy);vec3 h=h3(i*2.7+r*60.);vec3 p=iA.xyz+vec3((h.x-.5)*.5+sin(u*7.+r*30.)*.16*u,u*(1.1+1.5*h.y),(h.z-.5)*.5+cos(u*6.+r*20.)*.16*u)+vec3(.8,0.,.5)*uWind*u*u*.55;vec4 e=viewMatrix*vec4(p,1.);float s=max(.028*(1.-.5*u),-e.z*uPx*1.3);e.xy+=q*vec2(1.,1.5)*s;c.a=smoothstep(1.,.35,u)*step(.25,h.y);gl_Position=projectionMatrix*e;}
 else if(k==7){float T=1.35,cy=t/T+iB.y,i=mod(floor(cy),997.);u=fract(cy)*T/.62;if(u>1.||hs(i+iB.y*9.)<.3){gl_Position=OFF;return;}vec3 h=h3(i*2.7+r*60.);float a=h.x*6.283;vec3 v=vec3(cos(a)*(.6+1.5*h.y),1.2+1.9*h.z,sin(a)*(.6+1.5*h.y));float m=u*.62;vec3 p=iA.xyz+v*m;p.y-=4.4*m*m;vec4 e=viewMatrix*vec4(p,1.);vec2 d=normalize((viewMatrix*vec4(v-vec3(0.,8.8*m,0.),0.)).xy+1e-4);float s=max(.014,-e.z*uPx*.9);e.xy+=(vec2(d.y,-d.x)*q.x+d*q.y*3.2)*s;c.a=1.-u*u;gl_Position=projectionMatrix*e;}
 else{float T=1.1+2.3*r,cy=t/T+r*7.;u=fract(cy);float h=iA.y-iB.y,tf=sqrt(2.*h/9.)/T,g0=.4;vec3 p=iA.xyz;vec4 e;c.rgb=uAmb*1.3+uSunC*.5;
  if(u<g0){float s=.034*smoothstep(0.,g0,u);p.y-=.05*u;e=viewMatrix*vec4(p,1.);s=max(s,-e.z*uPx*.9*step(.2,u));e.xy+=q*s*vec2(.8,1.2);u=0.;}
  else if(u<g0+tf){float m=(u-g0)*T;p.y-=4.5*m*m;e=viewMatrix*vec4(p,1.);e.xy+=q*vec2(max(.012,-e.z*uPx*.6),.05+.13*m);u=0.;}
  else{float m=(u-g0-tf)*T/.3;if(m>1.){gl_Position=OFF;return;}float s=.05+.13*m;e=viewMatrix*vec4(p.x+q.x*s,iB.y+.03,p.z+q.y*s,1.);c.a=1.-m;u=1.;}
  gl_Position=projectionMatrix*e;}
}`;
const C_F =
  FX +
  `varying vec2 q;varying vec4 c;flat varying int k;varying float r,u;
float el(vec2 p,vec2 o,vec2 s,float a){p-=o;float C=cos(a),S=sin(a);p=vec2(C*p.x+S*p.y,-S*p.x+C*p.y)/s;return length(p);}
void main(){float x=abs(q.x),a=1.,add=0.;vec3 o=c.rgb;
 if(k==0){float A=el(vec2(x,q.y),vec2(.5,.32),vec2(.52,.40),.55),B=el(vec2(x,q.y),vec2(.38,-.38),vec2(.38,.36),-.3),w=min(A,B);bool bo=x<.055&&abs(q.y)<.62;if(w>1.&&!bo)discard;
  float h=fract(r*5.17);vec3 m=h<.24?vec3(.93,.80,.20):h<.44?vec3(.90,.89,.82):h<.64?vec3(.28,.45,.86):h<.86?vec3(.86,.30,.06):vec3(.90,.62,.28);float e=smoothstep(.70,.92,w);m=mix(m,h>.24&&h<.44?m*.75:vec3(.10,.06,.05),e*(h<.24?.35:.9));if(h>.64&&h<.86){float s=length(vec2(x-.66,q.y-.48));m=mix(m,s<.07?vec3(.05,.05,.1):vec3(.35,.5,.9),step(s,.14));}
  o*=bo?vec3(.07,.05,.04):m;}
 else if(k==1){float b=el(q,vec2(0.,-.1),vec2(.62,.36),0.),w=el(q,vec2(-.05,.42),vec2(.24,.44),.3);if(b<1.)o*=(sin(q.x*13.)>.15||q.x>.42)?vec3(.12,.07,.03):vec3(.95,.60,.09);else if(w<1.){a=.38;o*=1.2;}else discard;}
 else if(k==2){float A=el(vec2(x,q.y),vec2(.52,.34),vec2(.50,.10),.16),B=el(vec2(x,q.y),vec2(.48,.12),vec2(.46,.11),-.14);bool bo=x<.06&&q.y>-.95&&q.y<.5||length(q-vec2(0.,.5))<.1;if(bo)o*=(r<.5?vec3(.05,.42,.62):r<.75?vec3(.10,.50,.28):vec3(.70,.13,.07))*(fract(q.y*5.)<.18?.4:1.3);else if(min(A,B)<1.){a=.34;o=o*1.1+.12*uSunC;}else discard;}
 else if(k==3){float d=length(q);float f=max(0.,1.-d);a=c.a*(exp(-d*d*38.)*1.5+f*f*f*.42);o=vec3(1.75,2.05,.52)*1.5;add=1.;}
 else if(k==4){float d=length(q);float f=max(0.,1.-d);a=c.a*f*f*.17;o=vec3(.62,.95,.20);add=1.;}
 else if(k==5){float A=el(vec2(x,q.y),vec2(.45,.05),vec2(.50,.42),.5);if(A>1.&&!(x<.09&&abs(q.y)<.5))discard;o*=vec3(.62,.54,.42)*(x<.09?.6:1.);}
 else if(k==6||k==7){float d=length(q);a=c.a*smoothstep(1.,.1,d);o=mix(vec3(2.6,1.5,.42),vec3(2.2,.42,.07),clamp(u*1.2,0.,1.))*1.3;add=1.;}
 else{float d=length(q);if(u<.5)a=smoothstep(1.,.3,d)*.75;else a=c.a*smoothstep(.2,0.,abs(d-.78))*.5;}
 if(a<.004)discard;gl_FragColor=vec4(o*a,a*(1.-add));}`;
// ---------- Dunst über dem Wasser ----------
const M_V =
  FX +
  `attribute vec4 iA;attribute float iB;uniform float uA;varying vec2 q;varying vec3 w;varying float s,a;void main(){q=position.xy;s=iB;float t=uTime;vec3 o=vec3(iA.x+sin(t*.035+s*40.)*1.9,${WL.toFixed(2)},iA.z+cos(t*.031+s*60.)*1.9);
 vec3 V=cameraPosition-o;float D=length(V);V/=D;vec3 si=normalize(cross(vec3(0.,1.,0.),V)),up=normalize(mix(cross(V,si),vec3(0.,1.,0.),.55));a=uA*smoothstep(5.,14.,D)*(.65+.35*sin(t*.12+s*30.));
 w=o+si*q.x*iA.w+up*(q.y*.5+.38)*iA.y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const M_F =
  FX +
  `varying vec2 q;varying vec3 w;varying float s,a;void main(){float n=fb(vec2(w.x+w.z,w.y*2.6)*.5+vec2(uTime*.055+s*20.,-uTime*.02))*.65+vn(q*2.1+s*50.-uTime*.05)*.35;float d=length(q*vec2(1.,.95));
 float k=smoothstep(1.,.15,d)*smoothstep(.22,.72,n)*smoothstep(-.02,.45,w.y-textureLod(uHt,wuv(w.xz),0.).r)*a*.42;if(k<.004)discard;gl_FragColor=vec4((uAmb*.95+uSunC*.20*pool(w))*k,k);}`;
const TOPV = 'varying vec3 w,n;void main(){w=(modelMatrix*vec4(position,1.)).xyz;n=normal;gl_Position=vec4(w.x/72.,w.z/72.,.9-(w.y+10.)/60.*1.8,1.);}',
  TOPF = 'varying vec3 w,n;void main(){vec3 m=normalize(n);if(m.y<0.)m=-m;gl_FragColor=vec4(w.y,m.x,m.z,1.);}';
const quad = () => {
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};
// Mitte als Falz, damit Flügel schlagen können
const winged = () => {
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 0, -1, 0, 1, -1, 0, -1, 1, 0, 0, 1, 0, 1, 1, 0], 3));
  g.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4]);
  return g;
};
const LEAFC = [
    [0.3, 0.5, 0.12],
    [0.2, 0.4, 0.1],
    [0.4, 0.5, 0.14],
  ],
  AUTC = [
    [0.75, 0.3, 0.05],
    [0.62, 0.14, 0.04],
    [0.8, 0.52, 0.08],
  ],
  PETAL = [
    [0.9, 0.5, 0.62],
    [0.9, 0.7, 0.2],
    [0.9, 0.88, 0.85],
    [0.5, 0.4, 0.85],
  ],
  EARTH = [0.42, 0.31, 0.2],
  DUST = [0.86, 0.78, 0.64],
  WATER = [0.75, 0.88, 0.95],
  RN = Math.random,
  pick = (l) => l[(RN() * l.length) | 0];
export class Fx {
  constructor(scene, W) {
    this.W = W;
    this.k = 1;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)');
    this.on = [];
    const add = (g, m, o = 6) => {
      const e = new T.Mesh(g, m);
      e.frustumCulled = false;
      e.renderOrder = o;
      e.visible = false;
      scene.add(e);
      this.on.push(e);
      return e;
    };
    // Rauch
    const S = 30,
      sp = [],
      si = [];
    for (let i = 0; i <= S; i++) sp.push(-1, i / S, 0, 1, i / S, 0);
    for (let i = 0; i < S; i++) si.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    this.sg = new T.InstancedBufferGeometry();
    this.sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    this.sg.setIndex(si);
    this.smoke = add(this.sg, mat({ vertexShader: SMOKE_V, fragmentShader: SMOKE_F }), 5);
    // Wirbel als Ringpuffer
    const bg = quad();
    this.ba = [4, 4, 4, 3].map((s, i) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(RING * s), s);
      a.setUsage(T.DynamicDrawUsage);
      bg.setAttribute('i' + 'ABCD'[i], a);
      return a;
    });
    this.ba[0].array.fill(-99);
    bg.instanceCount = RING;
    this.burst = add(bg, mat({ vertexShader: B_V, fragmentShader: B_F }), 7);
    this.bi = 0;
    this.end = 0;
    this.fresh = [1e9, -1];
    this.pot = 300;
    // Luft: alle Arten teilen ein Programm
    const r = rng(9),
      ir = new T.InstancedBufferAttribute(
        new Float32Array(2600 * 4).map(() => r()),
        4,
      ),
      it = new T.InstancedBufferAttribute(new Float32Array(2600 * 4), 4),
      air = (m, n) => {
        const g = quad();
        g.setAttribute('iR', ir);
        g.setAttribute('iT', it);
        const e = add(g, mat({ vertexShader: A_V, fragmentShader: A_F, uniforms: { uM: { value: m }, uA: { value: 0 } } }));
        e.userData.n = n;
        return e;
      };
    this.air = [420, 26, 46, 46, 2600, 420, 2600, 1100].map((n, m) => air(m, n));
    this.fall = [8, 9].map((m) => air(m, 0));
    // Flieger und Funken
    this.cg = winged();
    this.cu = { uK: { value: new Float32Array(9) } };
    this.crit = add(this.cg, mat({ vertexShader: C_V, fragmentShader: C_F, uniforms: this.cu }));
    this.mg = quad();
    this.mist = add(this.mg, mat({ vertexShader: M_V, fragmentShader: M_F, uniforms: { uA: { value: 0 } } }), 4);
    this.birds = new Birds(scene, this);
    this.on.push(this.birds.mesh);
    // Dachkarte
    this.rt = [0, 1].map(() => new T.WebGLRenderTarget(N, N, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }));
    this.ts = new T.Scene();
    this.ts.matrixWorldAutoUpdate = false;
    this.tm = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({ vertexShader: TOPV, fragmentShader: TOPF, side: T.DoubleSide }));
    this.tm.frustumCulled = this.tm.matrixAutoUpdate = false;
    this.ts.add(this.tm);
    this.tc = new T.Camera();
    this.top = null; // letzter Stand der Karte auf der CPU
    this.need = 0;
    this.seen = new Map();
    this.plants = null;
    this.quiet = 0;
    this.drip = 0;
    this.eaves = [];
    this.set(this.sg, { iO: [4, []], iS: [4, []] });
    this.set(this.mg, { iA: [4, []], iB: [1, []] });
    this.anchor([]);
  }
  link(R, sky, ter) {
    this.R = R;
    this.sky = sky;
    this.ter = ter;
  }
  set(g, o) {
    let n = 0;
    for (const k in o) {
      const [s, a] = o[k];
      n = a.length / s;
      g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(n ? a : s), s));
    }
    g.userData.n = g.instanceCount = n;
    g._maxInstanceCount = undefined;
  }
  // ---------- Kurzlebiges ----------
  // free = zählt nicht gegen das Budget
  put(k, x, y, z, vx, vy, vz, life, size, c, wait = 0, floor = null, free = false) {
    if (!free && --this.pot < 0) return;
    const i = this.bi,
      [A, B, C, D] = this.ba.map((a) => a.array),
      t = U.uTime.value + wait,
      v = k > 8 ? 1 : 0.85 + RN() * 0.3;
    this.bi = (i + 1) % RING;
    A.set([x, y, z, t], i * 4);
    B.set([vx, vy, vz, life], i * 4);
    C.set([k, size, RN(), floor ?? (k === 0 ? 0.3 : this.ground(x, z))], i * 4);
    D.set([c[0] * v, c[1] * v, c[2] * v], i * 3);
    this.end = Math.max(this.end, t + life);
    this.fresh = [Math.min(this.fresh[0], i), Math.max(this.fresh[1], i)];
  }
  ground(x, z) {
    return Math.max(this.ter.h(x, z), WL);
  }
  // Oberste Fläche, wenn schon gemessen
  roof(x, z) {
    const g = this.ground(x, z);
    if (!this.top) return g;
    const i = ((x / SIZE + 0.5) * N) | 0,
      j = ((z / SIZE + 0.5) * N) | 0;
    if (i < 0 || j < 0 || i >= N || j >= N) return g;
    const o = (j * N + i) * 4;
    return this.top[o + 3] > 0.5 ? Math.max(g, this.top[o]) : g;
  }
  dust(x, z, nx, nz, s = 0.4, wait = 0, c = DUST, a = 0.5) {
    const v = 0.5 + RN() * 0.7;
    this.put(0, x + nx * 0.15, this.ground(x, z) + 0.3, z + nz * 0.15, nx * v, 0.2 + RN() * 0.35, nz * v, 0.75 + RN() * 0.5, s * (0.7 + RN() * 0.6), c, wait, a);
  }
  // Woraus ein Bau besteht: [Art, Größe, Farbe]
  stuff(it) {
    const stone = () => [1, 0.085, pick(PAL.stone)],
      wood = () => [2, 0.105, pick(PAL.wood).map((v) => v * 1.35)],
      straw = () => [3, 0.17, pick(PAL.stroh).map((v) => v * 1.2)],
      t = it.t;
    if (t === 'wall') return it.kind === 'hecke' ? [5, 0.09, pick(LEAFC)] : it.kind === 'mauer' || !it.kind ? stone() : wood();
    if (it.st === 'palisade') return wood();
    if (t === 'path') return it.cob ? stone() : [1, 0.04, EARTH];
    if (t === 'field') return RN() < 0.5 ? [1, 0.05, EARTH] : straw();
    if (t === 'jetty' || t === 'market') return wood();
    if (it.roof === 'stroh' && RN() < 0.5) return straw();
    if (t === 'barn') return RN() < 0.6 ? wood() : straw();
    if (t === 'house' || t === 'inn' || t === 'smithy')
      return it.mat === 'stein' ? (RN() < 0.75 ? stone() : wood()) : it.mat === 'holz' ? wood() : it.mat === 'putz' ? [1, 0.05, pick(PAL.plaster)] : RN() < 0.6 ? wood() : stone();
    if (t === 'deco') return it.k === 'hay' ? straw() : it.k === 'fountain' || it.k === 'shrine' ? stone() : wood();
    return stone();
  }
  bit(it, x, y, z, nx, nz, wait = 0) {
    const [k, s, c] = this.stuff(it),
      v = 0.7 + RN() * 1.3;
    this.put(k, x, y, z, nx * v + (RN() - 0.5) * 0.7, 1 + RN() * 1.6, nz * v + (RN() - 0.5) * 0.7, 1.1 + RN() * 0.9, s * (0.6 + RN() * 0.9), c, wait);
  }
  star(x, y, z, wait = 0, s = 0.13) {
    this.put(4, x, y, z, (RN() - 0.5) * 0.3, 0.15 + RN() * 0.3, (RN() - 0.5) * 0.3, 0.6 + RN() * 0.5, s * (0.6 + RN() * 0.8), DUST, wait);
  }
  // Umriss als Punkte mit Richtung nach außen: [x, z, nx, nz, Länge]
  rim(it, st) {
    const o = [];
    if (it.pts) {
      if (it.pts.length < 2) return o;
      const w = (it.w || 0.7) / 2;
      sample(it.pts, st).forEach((p, i) => {
        const e = i % 2 ? 1 : -1;
        o.push([p.x - p.tz * w * e, p.z + p.tx * w * e, -p.tz * e, p.tx * e, p.s]);
      });
    } else if (it.w) {
      const f = new Frame(it.x, 0, it.z, it.rot || 0),
        a = it.w / 2,
        b = it.d / 2;
      for (const [nx, nz, L, h] of [
        [0, 1, it.w, b],
        [0, -1, it.w, b],
        [1, 0, it.d, a],
        [-1, 0, it.d, a],
      ])
        for (let u = st / 2; u < L; u += st) {
          const v = u - L / 2,
            p = f.p(nx * h + nz * v, 0, nz * h + nx * v),
            q = f.p(nx, 0, nz);
          o.push([p[0], p[2], q[0] - it.x, q[2] - it.z, 0]);
        }
    } else {
      const R = it.r || 0.6,
        n = Math.max(6, Math.round((TAU * R) / st));
      for (let i = 0; i < n; i++) {
        const s = Math.sin((i / n) * TAU),
          c = Math.cos((i / n) * TAU);
        o.push([it.x + s * R, it.z + c * R, s, c, 0]);
      }
    }
    return o;
  }
  tall(it) {
    return it.t === 'field' || it.t === 'path' || it.t === 'platz' ? 0.2 : it.t === 'deco' ? 1.1 : it.t === 'wall' ? it.h || 1.3 : it.t === 'jetty' ? 0.6 : it.of ? it.h + 1 : topOf(it);
  }
  // ganzer Bau neu
  rise(it) {
    const h = this.tall(it),
      R = this.rim(it, 0.55),
      n = Math.min(1, 34 / R.length) * (this.calm.matches ? 0.4 : 1);
    for (const [x, z, nx, nz] of R) {
      const w = RN() * 0.35;
      if (this.ter.h(x, z) < WL) {
        if (RN() < n * 0.7) this.splash(x, z, 2, w);
        continue;
      }
      if (RN() < n) this.dust(x, z, nx, nz, it.t === 'deco' ? 0.24 : 0.42, w);
      if (RN() < n * 1.2) this.bit(it, x + nx * 0.2, this.ground(x, z) + 0.3 + RN() * Math.min(h, 2.4), z, nx, nz, RN() * 0.6);
      if (RN() < Math.min(0.7, 20 / R.length)) this.star(x + nx * 0.35, this.ground(x, z) + 0.3 + RN() * h * 0.9, z + nz * 0.35, 0.3 + RN() * 0.9, 0.17);
    }
  }
  // Baustelle fertig: Rauch steigt auf, es funkelt
  done(it) {
    this.seen.delete(it.id);
    this.quiet0 = this.quiet;
    this.quiet = performance.now() + 1;
    this.built(it);
    this.quiet = this.quiet0;
    this.settle();
    if (it.pts) return;
    const R = this.rim(it, 0.6),
      h = this.tall(it);
    for (const [x, z, nx, nz] of R) if (RN() < 22 / R.length) this.star(x + nx * 0.3, this.ground(x, z) + 0.3 + RN() * h, z + nz * 0.3, RN() * 0.9, 0.2);
    this.W.crew.sound(6, it.x, it.z);
  }
  // Bau fertig aufgezogen oder umgestellt: nur ein leiser Abschluss
  finish(it) {
    if (!it || !this.W.get(it.id) || this.W.sites.has(it.id) || this.W.draft.has(it.id)) return;
    const R = this.rim(it, 0.8),
      h = this.tall(it);
    for (const [x, z, nx, nz] of R) {
      if (this.ter.h(x, z) < WL) continue;
      if (RN() < 18 / R.length) this.dust(x, z, nx, nz, 0.36);
      if (RN() < Math.min(0.6, 11 / R.length)) this.star(x + nx * 0.25, this.ground(x, z) + 0.25 + RN() * h * 0.85, z + nz * 0.25, RN() * 0.5, 0.15);
    }
  }
  gone(it) {
    const R = this.rim(it, 0.7),
      h = this.tall(it);
    for (const [x, z, nx, nz] of R) {
      if (RN() > 26 / R.length) continue;
      const k = it.pts ? 1 : RN(),
        cx = it.pts ? x : lerp(it.x, x, k),
        cz = it.pts ? z : lerp(it.z, z, k);
      this.put(0, cx, this.ground(cx, cz) + 0.15 + RN() * h * 0.3, cz, nx * 0.7, 0.35 + RN() * 0.4, nz * 0.7, 0.6 + RN() * 0.4, Math.min(0.62, 0.3 + h * 0.06), DUST, RN() * 0.1, 0.36);
      if (RN() < 1) this.bit(it, cx, this.ground(cx, cz) + RN() * h * 0.6, cz, nx * 0.6, nz * 0.6);
    }
  }
  splash(x, z, n = 4, wait = 0) {
    for (let i = 0; i < n; i++) {
      const a = RN() * TAU,
        v = 0.4 + RN() * 1.1;
      this.put(7, x, WL + 0.03, z, Math.cos(a) * v, 1.5 + RN() * 1.9, Math.sin(a) * v, 0.9, 0.028 + RN() * 0.025, WATER, wait, WL);
    }
    this.put(8, x, WL, z, 0, 0, 0, 0.9, 0.4 + RN() * 0.5, WATER, wait, WL);
  }
  plant(p) {
    const y = this.ground(p.x, p.z);
    if (p.t === 'flower') {
      for (let i = 0; i < 9; i++) {
        const a = RN() * TAU,
          q = Math.sqrt(RN()) * p.r;
        this.put(6, p.x + Math.cos(a) * q, y + 0.3, p.z + Math.sin(a) * q, Math.cos(a) * 0.4, 0.8 + RN(), Math.sin(a) * 0.4, 1.4 + RN(), 0.05, PETAL[i % 4], RN() * 0.3);
      }
      for (let i = 0; i < 3; i++) this.star(p.x + (RN() - 0.5) * p.r, y + 0.4, p.z + (RN() - 0.5) * p.r, RN() * 0.4);
      return;
    }
    const rock = p.k === 'fels';
    for (let i = 0; i < 4; i++) {
      const a = RN() * TAU;
      this.dust(p.x + Math.cos(a) * 0.3, p.z + Math.sin(a) * 0.3, Math.cos(a), Math.sin(a), 0.26, 0, DUST, 0.3);
      this.put(1, p.x, y + 0.1, p.z, Math.cos(a) * 0.9, 1.4 + RN(), Math.sin(a) * 0.9, 1.1, 0.045, rock ? PAL.stone[i] : EARTH);
    }
    if (!rock) this.leaves(p, 9);
  }
  leaves(p, n) {
    const y = this.ground(p.x, p.z),
      sea = U.uSeason.value,
      s = p.s || 1,
      low = p.k === 'busch',
      ever = p.k === 'tanne';
    if (sea.w > 0.5) {
      // etwas Schnee rieselt
      for (let i = 0; i < 6; i++) this.put(0, p.x + (RN() - 0.5) * s, y + (low ? 0.6 : 2.4) * s, p.z + (RN() - 0.5) * s, 0, -0.3, 0, 1, 0.22, [0.95, 0.97, 1], RN() * 0.3, 0.4);
      if (!ever) return;
    }
    for (let i = 0; i < n; i++) {
      const a = RN() * TAU,
        q = (0.4 + RN() * 0.6) * s,
        blos = p.k === 'obst' && sea.x > 0.5 && i % 2;
      this.put(blos ? 6 : 5, p.x + Math.cos(a) * q, y + (low ? 0.4 + RN() * 0.5 : 1.6 + RN() * 1.8) * s, p.z + Math.sin(a) * q, Math.cos(a) * 0.9, 0.5 + RN() * 0.8, Math.sin(a) * 0.9, 1.7 + RN() * 0.9, 0.075, blos ? [0.95, 0.74, 0.8] : (sea.z > 0.5 && !ever ? AUTC : LEAFC)[i % 3], 0.1 + RN() * 0.5);
    }
  }
  // Meldung der Welt: etwas wurde neu erzeugt
  built(it) {
    const W = this.W;
    if (W.draft.has(it.id) || W.sites.get(it.id)?.done === false) return void this.seen.set(it.id, { ...it, L: 0, look: '' });
    const s = { ...it, L: it.pts?.length > 1 ? sample(it.pts, 0.5).at(-1).s : 0, look: [it.mat, it.roof, it.top, it.hip, it.seed, it.kind, it.crop, it.k, it.rc, it.wc, it.end, it.cob].join() },
      o = this.seen.get(it.id);
    this.seen.set(it.id, s);
    if (this.muted()) return;
    if (!o || o.t !== it.t) {
      this.birds.scare(it.x ?? it.pts[0][0], it.z ?? it.pts[0][1]);
      return it.pts ? this.along(it, 0, s.L) : this.rise(it);
    }
    if (it.pts) {
      if (s.L > o.L + 0.3) this.along(it, o.L, s.L);
      else if (s.look !== o.look) this.finish(it);
      return;
    }
    if (s.look !== o.look || s.h !== o.h) {
      // umgebaut: ein paar Späne von oben, etwas Funkeln
      const R = this.rim(it, 0.9),
        h = this.tall(it);
      for (const [x, z, nx, nz] of R) {
        if (RN() < 12 / R.length) this.bit(it, x, this.ground(x, z) + h * (0.35 + 0.5 * RN()), z, nx, nz, RN() * 0.3);
        if (RN() < 6 / R.length) this.star(x + nx * 0.2, this.ground(x, z) + h * RN(), z + nz * 0.2, 0.2 + RN() * 0.5);
      }
      return;
    }
    if (hyp(s.w - o.w || 0, s.d - o.d || 0, (s.r - o.r || 0) * 2) > 0.15) {
      // nur die Seiten, die gerade wandern
      const R = this.rim(it, 0.7);
      for (const [x, z, nx, nz] of R)
        if (!inside(o, x, z, 0.03) && RN() < 5 / R.length) {
          this.dust(x, z, nx, nz, 0.3);
          if (RN() < 0.7) this.bit(it, x, this.ground(x, z) + 0.3 + RN(), z, nx, nz);
        }
      return;
    }
    if (hyp(s.x - o.x || 0, s.z - o.z || 0) > 0.25 || Math.abs((s.rot || 0) - (o.rot || 0)) > 0.05) {
      const R = this.rim(it, 0.7);
      for (const [x, z, nx, nz] of R) if (RN() < 4 / R.length) this.dust(x, z, nx, nz, 0.28);
      return;
    }
    // zu wenig bewegt: alten Stand behalten, damit sich langsames Ziehen aufsummiert
    this.seen.set(it.id, o);
  }
  // neues Stück einer Linie
  along(it, a, b) {
    const way = it.t === 'path',
      R = this.rim(it, 0.4),
      n = Math.min(1, 60 / R.length);
    for (const [x, z, nx, nz, s] of R) {
      if (s < a - 0.2 || s > b + 0.1 || RN() > n) continue;
      const wait = (s - a) * 0.03,
        y = this.ground(x, z),
        w = it.w || 0.5;
      if (this.ter.h(x, z) < WL) {
        if (RN() < 0.3) this.splash(x, z, 2, wait);
        continue;
      }
      if (RN() < 0.45) this.dust(x, z, nx, nz, 0.26, wait);
      if (RN() < (way ? 0.35 : 0.5)) this.bit(it, x, y + 0.1 + RN() * this.tall(it) * 0.7, z, nx * 0.6, nz * 0.6, wait);
      if (RN() < (way ? 0.6 : 0.2)) {
        const e = RN() * w;
        this.star(x - nx * e, y + 0.15 + RN() * 0.4, z - nz * e, wait + RN() * 0.3, 0.11);
      }
    }
  }
  // Pinsel auf dem Land
  dig(p, r, m, dt) {
    this.dg = (this.dg || 0) + dt;
    if (this.dg < 0.06) return;
    this.dg = 0;
    for (let i = 0; i < 3; i++) {
      const a = RN() * TAU,
        q = Math.sqrt(RN()) * r * 0.75,
        x = p.x + Math.cos(a) * q,
        z = p.z + Math.sin(a) * q,
        h = this.ter.h(x, z);
      if (h < WL) {
        if (RN() < 0.8) this.splash(x, z, 3);
      } else {
        this.dust(x, z, Math.cos(a), Math.sin(a), 0.3, 0, m === 'dig' || m === 'down' ? [0.66, 0.52, 0.36] : DUST, 0.26);
        if (m !== 'flat') this.put(1, x, h + 0.1, z, Math.cos(a) * 0.8, 1.5 + RN() * 1.2, Math.sin(a) * 0.8, 1, 0.05 + RN() * 0.03, RN() < 0.3 ? LEAFC[1] : EARTH);
      }
    }
  }
  muted() {
    return this.W.queue.length > 14 || performance.now() < this.quiet;
  }
  // Pflanzen und Abgerissenes findet der Vergleich mit dem letzten Bild
  watch() {
    const W = this.W,
      I = W.items,
      sig = I.length + '|' + (I[0]?.id ?? 0) + '|' + (I.at(-1)?.id ?? 0) + '|' + W.id;
    if (sig === this.sig) return;
    this.sig = sig;
    const now = new Map(I.map((i) => [i.id, i])),
      old = this.plants;
    this.plants = now;
    if (!old) return;
    const add = [],
      del = [];
    for (const [id, i] of now) if (!old.has(id)) add.push(i);
    for (const [id, i] of old) if (!now.has(id)) del.push(i);
    for (const i of del) this.seen.delete(i.id);
    // Dorf gewechselt oder sehr viel auf einmal: still bleiben
    if (add.length + del.length > 24) return void (this.quiet = performance.now() + 2500);
    if (this.muted()) return;
    for (const i of add) if (i.t === 'tree' || i.t === 'flower') this.plant(i);
    for (const i of del)
      if (i.t === 'tree' && i.k !== 'fels') this.leaves(i, 14);
      else if (i.t === 'flower') this.plant(i);
      else this.gone(i.t === 'tree' ? { ...i, r: 0.7, t: 'ruin' } : i);
  }
  // ---------- Dachkarte ----------
  scan() {
    if (this.busy) return void (this.again = true);
    const l = [];
    for (const m of [...this.W.M.values(), ...this.W.btw.M.values()]) if (m.mesh) l.push(m.mesh);
    this.job = { l, i: 0, rt: this.rt[F.uTop.value === this.rt[0].texture ? 1 : 0] };
  }
  chart() {
    const j = this.job,
      R = this.R;
    if (!j) return;
    const ac = R.autoClear,
      cc = R.getClearColor(new T.Color()),
      ca = R.getClearAlpha();
    R.autoClear = false;
    R.setRenderTarget(j.rt);
    if (!j.i) {
      R.setClearColor(0, 0);
      R.clear();
    }
    // je Bild nur einen Teil, damit nichts ruckelt
    for (let n = 0; j.i < j.l.length && n < 60000; j.i++) {
      const m = j.l[j.i],
        g = m.geometry;
      if (g.userData.gone || !m.parent) continue;
      g.setDrawRange(0, Infinity);
      this.tm.geometry = g;
      this.tm.matrixWorld.copy(m.matrixWorld);
      R.render(this.ts, this.tc);
      n += g.userData.n || 0;
    }
    R.setRenderTarget(null);
    R.setClearColor(cc, ca);
    R.autoClear = ac;
    if (j.i < j.l.length) return;
    this.job = null;
    F.uTop.value = j.rt.texture;
    this.busy = true;
    const buf = (this.buf ??= new Float32Array(N * N * 4));
    R.readRenderTargetPixelsAsync(j.rt, 0, 0, N, N, buf)
      .then(() => {
        this.top = buf;
        this.edges();
      })
      .catch((e) => console.warn('Dachkarte', e))
      .finally(() => {
        this.busy = false;
        if (this.again) {
          this.again = false;
          this.need = performance.now() + 400;
        }
      });
  }
  // Traufen und Firste suchen
  edges() {
    const M = this.top,
      X = (i) => ((i + 0.5) * SIZE) / N - SIZE / 2,
      ea = [],
      ri = [],
      hi = (i, j) => {
        if (i < 0 || j < 0 || i >= N || j >= N) return -9;
        const o = (j * N + i) * 4;
        return M[o + 3] > 0.5 ? M[o] : -9;
      };
    for (let j = 4; j < N - 4; j++)
      for (let i = 4; i < N - 4; i++) {
        const o = (j * N + i) * 4;
        if (M[o + 3] < 0.5) continue;
        const y = M[o],
          nx = M[o + 1],
          nz = M[o + 2],
          s = hyp(nx, nz);
        if (s > 0.3 && s < 0.93) {
          const a = Math.round((nx / s) * 1.45),
            b = Math.round((nz / s) * 1.45);
          if (hi(i + a, j + b) < y - 1.3 && hi(i + a * 2, j + b * 2) < y - 1.3) {
            const x = X(i) + (nx / s) * 0.16,
              z = X(j) + (nz / s) * 0.16,
              g = Math.max(this.ground(x, z), hi(i + a, j + b));
            if (y - g > 1.4) ea.push([x, y - 0.1, z, g]);
          }
        }
        // First: zu beiden Seiten fällt es ab, längs bleibt es eben
        if (y > 3 && (i + j) % 2 === 0)
          for (const [a, b] of [
            [1, 0],
            [0, 1],
            [1, 1],
            [1, -1],
          ])
            if (hi(i - b * 3, j + a * 3) < y - 0.28 && hi(i + b * 3, j - a * 3) < y - 0.28 && Math.abs(hi(i + a * 3, j + b * 3) - y) < 0.07 && Math.abs(hi(i - a * 3, j - b * 3) - y) < 0.07) {
              ri.push([i, j, a, b, y]);
              break;
            }
      }
    this.eaves = ea;
    const r = rng(ri.length + 3),
      lines = [];
    for (let n = 0; n < 90 && ri.length && lines.length < 34; n++) {
      const [i, j, a, b, y] = r.p(ri),
        l = [];
      if (lines.some((q) => hyp(q[0][0] - X(i), q[0][2] - X(j)) < 5)) continue;
      for (let k = -8; k <= 8; k++) {
        // höchste Zelle quer zum First
        let e = null;
        for (let q = -1; q <= 1; q++) {
          const I = i + a * k - b * q,
            J = j + b * k + a * q,
            h = hi(I, J);
          if (Math.abs(h - y) < 0.16 && (!e || h > e[1])) e = [X(I), h, X(J)];
        }
        if (e) l.push(e);
        else if (k > 0) break;
        else l.length = 0;
      }
      if (l.length > 4) lines.push(l);
    }
    this.birds.lines = lines;
    this.birds.check();
    this.places();
  }
  // ---------- Orte ----------
  settle() {
    const iO = [],
      iS = [];
    for (const n of this.W.M.values()) {
      if (n.bau && !n.bau.done) continue;
      const fire = n.out.fire.length > 0,
        dark = n.out.fire.some((f) => f[3]);
      n.out.smoke.forEach((p, i) => {
        const h = rng((p[0] * 61) | 0, (p[2] * 53) | 0, i),
          th = dark ? 0.2 : fire ? 0.1 : h.r(0.075, 0.15),
          cold = fire ? 0 : h.is(0.12) ? 9 : h() * 0.95;
        iO.push(p[0], p[1] - 0.12, p[2], h() + (dark ? 10 : 0));
        iS.push(th, h.r(0.35, 1), cold, dark ? 6.5 : h.r(3.2, 5.6));
        // manche Kamine ziehen in zwei Fäden
        if (!fire && h.is(0.3)) {
          iO.push(p[0] + h.r(0.12, 0.2), p[1] - 0.1, p[2] + h.r(-0.1, 0.1), h());
          iS.push(th * 0.7, 0.9, cold + 0.05, h.r(2.4, 4));
        }
      });
    }
    this.set(this.sg, { iO: [4, iO], iS: [4, iS] });
    this.need = performance.now() + 700;
  }
  // l: [Art, x, y, z, Zufall, drei freie Werte]
  anchor(l) {
    const a = [],
      b = [];
    for (const e of l) {
      a.push(e[1], e[2], e[3], e[0]);
      b.push(e[4], e[5], e[6], e[7]);
    }
    this.set(this.cg, { iA: [4, a], iB: [4, b] });
  }
  places() {
    const W = this.W,
      T_ = this.ter,
      r = rng(W.items.length, 5),
      l = [],
      k = lerp(0.45, 1, this.k),
      free = (x, z) => this.roof(x, z) - T_.h(x, z) < 0.3 && T_.h(x, z) > WL + 0.1,
      flowers = W.items.filter((i) => i.t === 'flower' || (i.t === 'field' && /lavendel|sonne|kohl/.test(i.crop)));
    // Schmetterlinge: Blumen zuerst, der Rest über Wiesen
    const wild = [];
    for (let i = 0; i < 400 && wild.length < 26; i++) {
      const x = r.r(-52, 52),
        z = r.r(-52, 52);
      if (free(x, z) && !W.pathNear(x, z, 1)) wild.push([x, z, r.r(2.5, 5)]);
    }
    for (let i = 0; i < 46 * k; i++) {
      const f = flowers.length && r.is(0.65) ? r.p(flowers) : null,
        p = f ? [f.x, f.z, Math.max(1.2, f.r || Math.min(f.w, f.d) / 2)] : wild.length ? r.p(wild) : null;
      if (p) l.push([0, p[0], 0, p[1], r(), p[2], f?.crop === 'sonne' ? 1.35 : 0.42, r.r(0.095, 0.15)]);
    }
    // Bienen: Körbe, Ziel ist die nächste Blume
    for (const h of W.items) {
      if (h.t !== 'deco' || h.k !== 'bees') continue;
      let f = null;
      for (const q of flowers) if (!f || hyp(q.x - h.x, q.z - h.z) < hyp(f.x - h.x, f.z - h.z)) f = q;
      const o = f && hyp(f.x - h.x, f.z - h.z) < 16 ? [f.x, f.z] : [h.x + r.r(-4, 4), h.z + r.r(3, 6)];
      for (let i = 0; i < 16 * k; i++) l.push([1, h.x, T_.h(h.x, h.z) + 0.75, h.z, r(), o[0], o[1], i % 5 < 3 ? 1 : 0]);
    }
    for (const f of flowers) for (let i = 0; i < 2 * k && l.length < 220; i++) l.push([1, f.x + r.r(-1, 1), T_.h(f.x, f.z) + (f.crop === 'sonne' ? 1.4 : 0.55), f.z + r.r(-1, 1), r(), 0, 0, 1]);
    // Wasser: Libellen am Ufer, Dunst darüber
    const wet = [],
      mA = [],
      mB = [];
    for (let x = -58; x < 58; x += 2.6)
      for (let z = -58; z < 58; z += 2.6) {
        const X = x + r.r(-1, 1),
          Z = z + r.r(-1, 1),
          h = T_.h(X, Z);
        if (h < WL - 0.12 && this.roof(X, Z) < WL + 0.4) wet.push([X, Z, h]);
      }
    for (let i = 0, s = Math.max(1, wet.length / (90 * k)); i < wet.length; i += s) {
      mA.push(wet[i | 0][0], r.r(0.9, 1.7), wet[i | 0][1], r.r(2.6, 5));
      mB.push(r());
    }
    this.set(this.mg, { iA: [4, mA], iB: [1, mB] });
    const shore = wet.filter((p) => p[2] > WL - 0.75);
    for (let i = 0; i < Math.min(18 * k, shore.length); i++) {
      const p = r.p(shore);
      l.push([2, p[0], 0, p[1], r(), r.r(1.2, 2.6), 0, r.r(0.15, 0.2)]);
    }
    // Glühwürmchen: Ufer, Büsche, Waldrand, Wiesen
    const trees = W.items.filter((i) => i.t === 'tree' && i.k !== 'fels');
    for (let i = 0, n = 0; i < 1400 && n < 230 * k; i++) {
      const q = r();
      let x = r.r(-54, 54),
        z = r.r(-54, 54);
      if (q < 0.3 && shore.length) [x, z] = r.p(shore);
      else if (q < 0.62 && trees.length) ({ x, z } = r.p(trees));
      x += r.r(-3, 3);
      z += r.r(-3, 3);
      if (!free(x, z) || W.pathNear(x, z, 0.3)) continue;
      const s = r(),
        y = r.r(0, 0.9);
      l.push([3, x, 0, z, s, 0, y, 0], [4, x, 0, z, s, 0, y, 0]);
      n++;
    }
    for (const n of [...W.M.values(), ...W.btw.M.values()]) {
      for (const q of n.out.lamps) if (q[3] !== undefined && r.is(0.75)) for (let i = 0; i < 2; i++) l.push([5, q[0], q[3] + 0.12, q[1], r(), 0, 0, r.r(0.04, 0.06)]);
      for (const f of n.out.fire) for (let i = 0, m = f[3] ? 14 : 18; i < m; i++) l.push([f[3] ? 7 : 6, f[0], f[1], f[2], r(), Math.abs(f[0] * 7.3) % 1, 0, 0]);
    }
    for (let i = 0, n = Math.min(190 * k, this.eaves.length * 0.4); i < n; i++) {
      const e = r.p(this.eaves);
      l.push([8, e[0], e[1], e[2], r(), e[3], 0, 0]);
    }
    this.anchor(l);
    // Laub und Blüten aus den Kronen
    const cr = [W.nat.own, W.nat.wood].flatMap((L) => L.filter((t) => hyp(t.x, t.z) < 78 && !/^(tanne|fels|busch)/.test(t.k)));
    this.fall.forEach((m, j) => {
      const iT = [],
        iR = [],
        L = (j ? cr.filter((t) => /^obst/.test(t.k)) : cr).sort((a, b) => !!b.id - !!a.id),
        max = (j ? 500 : 1700) * k;
      // eigene Bäume zuerst und reichlich, der Waldrand bekommt den Rest
      const own = L.filter((t) => t.id).length,
        per = clamp((max * 0.8) / Math.max(1, own), 5, 55);
      for (const t of L) for (let i = 0; i < (t.id ? per : 5) && iR.length < max * 4; i++) {
        const b = W.nat.g[t.k].boundingBox;
        iT.push(t.x, b.max.y * t.s * 0.8, t.z, Math.min(2.2, b.max.x) * t.s);
        iR.push(r(), r(), r(), r());
      }
      this.set(m.geometry, { iT: [4, iT], iR: [4, iR] });
    });
  }
  // ---------- je Bild ----------
  tick(t, dt, cam, tgt, env, act) {
    const { R, sky, W } = this;
    if (!sky) return;
    const now = performance.now(),
      still = this.calm.matches ? 0.35 : 1,
      k = this.k * still,
      nt = U.uNight.value,
      day = 1 - nt,
      S = U.uSeason.value,
      snow = U.uSnow.value,
      h = env.t;
    this.pot = Math.min(320, this.pot + dt * 260 * lerp(0.5, 1, this.k));
    this.watch();
    W.crew.dust(this, dt);
    // Ende einer Handlung: kleiner Abschluss am fertigen Bau
    const o = this.act;
    if (o && o !== act && o.on && o.it && ['box', 'round', 'line'].includes(o.kind)) this.finish(o.it);
    this.act = act;
    // Licht wie in der Szene: Lambert, Schatten aus der Schattenkarte
    F.uAmb.value
      .copy(sky.h.color)
      .multiplyScalar(0.8)
      .add(COL.copy(sky.h.groundColor).multiplyScalar(0.2))
      .multiplyScalar(sky.h.intensity / Math.PI);
    F.uSunC.value.copy(sky.l.color).multiplyScalar(sky.l.intensity / Math.PI);
    F.uDir.value.copy(sky.dir);
    const sm = sky.l.shadow;
    F.uSh.value = sm.map?.texture || white;
    F.uShM.value = sm.map ? sm.matrix : ID;
    F.uFogC.value.copy(sky.scene.fog.color);
    F.uFog.value = sky.scene.fog.density;
    F.uPx.value = (Math.tan((cam.fov * Math.PI) / 360) * 2) / R.domElement.height;
    F.uC.value.set(tgt.x, tgt.y, tgt.z);
    // mit etwas Spiel, damit es beim Zoomen nicht hin und her springt
    const far = cam.position.distanceTo(F.uC.value) * 1.25,
      box = F.uBox.value;
    if (far > box * 1.15 || far < box * 0.6) F.uBox.value = far < 34 ? 30 : far < 60 ? 46 : 72;
    // geheizt wird morgens und abends, im Winter immer
    const eve = Math.max(smooth(5, 6.5, h) * smooth(10, 8, h), smooth(16.5, 18, h) * smooth(23.5, 21.5, h)),
      sleep = h > 22.5 || h < 4.5 ? 0.22 : 0;
    F.uFire.value = lerp(F.uFire.value, clamp(0.5 * S.y + 0.62 * S.x + 0.78 * S.z + 1.02 * S.w + eve * 0.3 + env.rain * 0.12 - sleep), 1 - Math.exp(-dt * 0.5));
    this.smoke.visible = this.sg.instanceCount > 0;
    // nach dem Regen tropft es noch eine Weile
    this.drip = env.rain > 0.5 ? 1 : Math.max(0, this.drip - dt / 45);
    const dry = 1 - Math.min(1, env.rain * 1.4),
      A = [
        day * dry * (0.55 + 0.45 * (S.x + S.y)) * (1 - S.w * 0.6),
        day * dry * (S.x * 0.6 + S.y) * 0.95,
        S.z * dry,
        S.x * dry,
        env.snowfall,
        day * S.w * snow * (1 - env.snowfall * 0.7),
        env.rain * (1 - snow),
        env.rain * (1 - snow) * 0.9,
      ],
      show = (m, a, n) => {
        m.visible = a > 0.02 && n > 0;
        m.material.uniforms.uA.value = a;
        m.geometry.instanceCount = n;
      };
    this.air.forEach((m, i) => show(m, A[i], Math.ceil(m.userData.n * (i > 5 ? lerp(0.35, 1, k) : k))));
    this.fall.forEach((m, i) => show(m, i ? S.x : S.z, Math.ceil((m.geometry.userData.n || 0) * still)));
    const K = this.cu.uK.value;
    K[0] = K[1] = (S.x + S.y + S.z * 0.35) * day * dry;
    K[2] = (S.y + S.z * 0.4 + S.x * 0.3) * day * dry;
    K[3] = K[4] = (S.y + S.x * 0.45) * nt * dry;
    K[5] = (S.y + S.x * 0.7 + S.z * 0.6) * nt * dry;
    K[6] = 1 - env.rain * 0.7;
    K[7] = h > 6.5 && h < 21 ? 1 : 0;
    K[8] = this.drip * (1 - snow) * 0.98;
    this.crit.visible = this.cg.instanceCount > 0 && K.some((v) => v > 0.02);
    const m = clamp(smooth(4, 5.2, h) * smooth(8.6, 6.8, h) + 0.45 * smooth(20.2, 21.5, h) + 0.35 * smooth(4.2, 2, h) + this.drip * dry * 0.6 + S.z * 0.18 * smooth(10, 7, h)) * (1 - snow * 0.75) * (1 - env.rain * 0.6);
    show(this.mist, this.ter.lake ? m : 0, this.mg.userData.n);
    this.birds.tick(t, dt, env, still);
    // Neues hochladen
    if (this.fresh[1] >= 0) {
      const [a, b] = this.fresh;
      for (const q of this.ba) {
        q.clearUpdateRanges();
        q.addUpdateRange(a * q.itemSize, (b - a + 1) * q.itemSize);
        q.needsUpdate = true;
      }
      this.fresh = [1e9, -1];
    }
    this.burst.visible = this.end > t;
    if (this.need && now > this.need && !W.queue.length && !act) {
      this.need = 0;
      this.scan();
    }
    this.chart();
  }
}
