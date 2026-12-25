// Bild: Szene in HDR, Umgebungsschatten, Leuchten, Tiefenunschärfe, Farbstimmung
import * as T from 'three';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r) {
    this.r = r;
    const o = { type: T.HalfFloatType, depthBuffer: false };
    this.main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
    this.main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    this.ao = new T.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.ao2 = this.ao.clone();
    this.b = [0, 1, 2, 3, 4].map(() => new T.WebGLRenderTarget(4, 4, o));
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.q = new T.Mesh(new T.PlaneGeometry(2, 2));
    this.q.frustumCulled = false;
    this.sc = new T.Scene();
    this.sc.add(this.q);
    const M = (f, u) =>
      new T.ShaderMaterial({
        vertexShader: VS,
        fragmentShader: 'varying vec2 v;\n' + f,
        uniforms: u,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      });
    this.mAO = M(
      `uniform sampler2D tD;uniform mat4 iP;uniform mat4 P;uniform vec2 px;uniform float n_;uniform sampler2D tS;uniform mat4 SM,iV;uniform vec4 sh_;
 vec3 vp(vec2 u){vec4 p=iP*vec4(vec3(u,textureLod(tD,u,0.).r)*2.-1.,1.);return p.xyz/p.w;}
 void main(){float d=texture2D(tD,v).r;vec3 p=vp(v);float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float ry=0.;if(sh_.x>0.){vec3 o=iV[3].xyz,e=(iV*vec4(p*min(1.,150./max(-p.z,1.)),1.)).xyz-o;float s0=0.;for(int i=0;i<10;i++){vec3 w=o+e*((float(i)+a)/10.);float den=exp(-max(w.y,0.)*.10)*smoothstep(-4.,1.,w.y);vec3 c=(SM*vec4(w,1.)).xyz;float l=1.;if(all(lessThan(abs(c.xy-.5),vec2(.49))))l=step(c.z-.002,dot(textureLod(tS,c.xy,0.),vec4(255./256.*vec4(1.,1./256.,1./65536.,1./16777216.))));s0+=den*l;}ry=s0/10.*min(length(e),150.)*sh_.x;}if(d>=.99999){gl_FragColor=vec4(1.,clamp(ry,0.,1.),0.,1.);return;}
 vec3 r=vp(v+vec2(px.x,0.))-p,l=p-vp(v-vec2(px.x,0.)),t=vp(v+vec2(0.,px.y))-p,b=p-vp(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
 a*=6.283;float occ=0.;for(int i=0;i<14;i++){if(float(i)>=n_)break;float k=(float(i)+.5)/n_;float R=(k<.5?.55:1.7)*sqrt(k)*P[1][1]*.5/max(-p.z,.1);a+=2.399963;vec2 u=v+vec2(cos(a)*px.y/px.x*0.+cos(a)*px.x/px.y,sin(a))*min(R,.16);vec3 s=vp(u)-p;float l2=dot(s,s);occ+=max(dot(s,n)-.03-.0012*-p.z,0.)/(l2+.12)*smoothstep(3.2,.8,sqrt(l2));}
 gl_FragColor=vec4(clamp(1.-occ*1.75/n_,0.,1.),clamp(ry,0.,1.),0.,1.);}`,
      { tD: { value: null }, iP: { value: null }, P: { value: null }, px: { value: new T.Vector2() }, n_: { value: 14 }, tS: { value: null }, SM: { value: new T.Matrix4() }, iV: { value: null }, sh_: { value: new T.Vector4() } },
    );
    this.mBl = M(
      `uniform sampler2D t,tD;uniform vec2 px;uniform mat4 iP;float z(vec2 u){vec4 p=iP*vec4(0.,0.,texture2D(tD,u).r*2.-1.,1.);return -p.z/p.w;}void main(){vec2 s=vec2(0.);float w=0.,c=z(v);for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){vec2 u=v+(vec2(float(i),float(j))+.5)*px;float k=max(.001,1.-abs(z(u)-c)*2.5/(1.+c*.03));s+=texture2D(t,u).rg*k;w+=k;}gl_FragColor=vec4(s/w,0.,1.);}`,
      { t: { value: null }, tD: { value: null }, px: { value: new T.Vector2() }, iP: { value: null } },
    );
    this.mDn = M(
      `uniform sampler2D t;uniform vec2 px;uniform float first;void main(){vec3 c=vec3(0.);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 s=min(texture2D(t,v+vec2(float(i),float(j))*px*1.4).rgb,vec3(24.));float w=(i==0?2.:1.)*(j==0?2.:1.);c+=s*w;}c/=16.;gl_FragColor=vec4(c,1.);}`,
      { t: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } },
    );
    this.mFi = M(
      `uniform sampler2D t,b0,b1,b2,b3,b4,ao,tD;uniform mat4 iP;uniform float foc,dof,night,asp,bl,ray;uniform vec3 lo,hi,rc;uniform vec2 px;uniform float tm;
 float z(vec2 u){vec4 p=iP*vec4(0.,0.,texture2D(tD,u).r*2.-1.,1.);return -p.z/p.w;}
 vec3 tone(vec3 x){x*=.86;vec3 a=x*(x*2.51+.03),b=x*(x*2.43+.59)+.14;return clamp(a/b,0.,1.);}
 void main(){float d=z(v);vec3 c=texture2D(t,v).rgb;vec2 A2=texture2D(ao,v).rg;float A=A2.r;
 float co=clamp((abs(d-foc)-foc*.26)/(foc*.95),0.,1.)*dof*(d>1200.?.5:1.);if(co>.01){vec3 s=c;float w=1.;for(int i=0;i<20;i++){float k=float(i),a=k*2.399963,r=sqrt((k+.5)/20.)*co*.0085;vec2 u=v+vec2(cos(a)/asp,sin(a))*r;float zz=z(u);float ww=zz<d-foc*.2?.25:1.;s+=min(texture2D(t,u).rgb,vec3(10.))*ww;w+=ww;}c=s/w;}
 c*=mix(vec3(1.),mix(lo*1.3+.17,vec3(1.),A),exp(-d*.006));
 c+=rc*A2.g*ray;
 vec3 b=texture2D(b0,v).rgb*.12+texture2D(b1,v).rgb*.24+texture2D(b2,v).rgb*.28+texture2D(b3,v).rgb*.22+texture2D(b4,v).rgb*.16;c+=max(b-mix(.62,.12,night),0.)*mix(.32,.62,night)*bl;
 c=mix(c,b,.05);c=tone(c*mix(1.,1.3,night));
 float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.04);c=mix(c,c*c*(3.-2.*c),.16);c+=lo*.24*(1.-smoothstep(0.,.42,l));c*=mix(vec3(1.),hi,smoothstep(.12,.75,l));
 vec2 q=(v-.5)*vec2(.95,1.05);c*=1.-dot(q,q)*.36;c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
 c+=(fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9898,78.233)))*43758.5)-.5)*.014;gl_FragColor=vec4(c,1.);}`,
      {
        t: { value: null },
        b0: { value: null },
        b1: { value: null },
        b2: { value: null },
        b3: { value: null },
        b4: { value: null },
        ao: { value: null },
        tD: { value: null },
        iP: { value: null },
        foc: { value: 50 },
        dof: { value: 1 },
        night: { value: 0 },
        asp: { value: 1 },
        bl: { value: 1 },
        ray: { value: 0 },
        lo: { value: new T.Color() },
        hi: { value: new T.Color() },
        rc: { value: new T.Color() },
        px: { value: new T.Vector2() },
        tm: { value: 0 },
      },
    );
  }
  size(w, h, s) {
    this.main.samples = s;
    this.main.dispose();
    this.main.setSize(w, h);
    const a = w >> 1,
      b = h >> 1;
    this.ao.setSize(a, b);
    this.ao2.setSize(a, b);
    this.b.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
    this.w = w;
    this.h = h;
  }
  pass(m, t) {
    this.q.material = m;
    this.r.setRenderTarget(t);
    this.r.render(this.sc, this.cam);
  }
  render(sc, cam, { foc, dof, night, ao = true, aoN = 14, t = 0, sky = null, rays = 0 }) {
    const r = this.r,
      D = this.main.depthTexture,
      iP = cam.projectionMatrixInverse;
    r.setRenderTarget(this.main);
    r.render(sc, cam);
    const sh = r.shadowMap.autoUpdate;
    const u = this.mAO.uniforms;
    if (ao) {
      u.n_.value = aoN;
      const S = sky?.l.shadow,
        k = rays && S?.map ? rays : 0;
      u.sh_.value.x = k ? 0.011 : 0;
      if (k) {
        u.tS.value = S.map.texture;
        u.SM.value = S.matrix;
        u.iV.value = cam.matrixWorld;
      }
      this.mFi.uniforms.ray.value = k;
      u.tD.value = D;
      u.iP.value = iP;
      u.P.value = cam.projectionMatrix;
      u.px.value.set(2 / this.w, 2 / this.h);
      this.pass(this.mAO, this.ao);
      const v = this.mBl.uniforms;
      v.t.value = this.ao.texture;
      v.tD.value = D;
      v.iP.value = iP;
      v.px.value.set(2 / this.w, 2 / this.h);
      this.pass(this.mBl, this.ao2);
    } else {
      this.mFi.uniforms.ray.value = 0;
      r.setRenderTarget(this.ao2);
      r.setClearColor(0xffffff, 1);
      r.clear();
    }
    let src = this.main;
    for (const b of this.b) {
      this.mDn.uniforms.t.value = src.texture;
      this.mDn.uniforms.px.value.set(1 / src.width, 1 / src.height);
      this.pass(this.mDn, b);
      src = b;
    }
    const f = this.mFi.uniforms;
    f.t.value = this.main.texture;
    if (sky) {
      f.lo.value.copy(sky.lo);
      f.hi.value.copy(sky.hi);
      f.rc.value.copy(sky.lc).multiplyScalar(0.2 * (1 - night * 0.6));
    }
    this.b.forEach((b, i) => (f['b' + i].value = b.texture));
    f.ao.value = this.ao2.texture;
    f.tD.value = D;
    f.iP.value = iP;
    f.foc.value = foc;
    f.dof.value = dof;
    f.night.value = night;
    f.asp.value = this.w / this.h;
    f.tm.value = t % 7;
    this.pass(this.mFi, null);
  }
}
