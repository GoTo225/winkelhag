// Bauteile: Mauerwerk, Fachwerk, Dächer, Fenster, Türen.
import{Frame,wallMap,roundMap,rectSides,K}from'./geo.js';import{hex,vary,mixc,rng,lerp,clamp,TAU,hyp}from'./util.js';
export const PAL={
  stone:[hex(0xa79c88),hex(0x9a9690),hex(0xb5a184),hex(0x8d8a7c),hex(0xb09a8c)],
  plaster:[hex(0xe9dcc0),hex(0xe3c388),hex(0xd99f7a),hex(0xf0ebdd),hex(0xc6cda9),hex(0xb9c9cf),hex(0xd98b62),hex(0xe6cfc0)],
  timber:[hex(0x4a3222),hex(0x5e4027),hex(0x39302a),hex(0x6f4a2b),hex(0x5b2f22)],
  wood:[hex(0x8a6540),hex(0x745238),hex(0x9b7b55),hex(0x7d7060)],
  ziegel:[hex(0xb4502f),hex(0xa3412b),hex(0xc26a3a),hex(0x8c3f2e),hex(0xb97a4c)],
  schiefer:[hex(0x56626e),hex(0x4a525a),hex(0x66707a),hex(0x4d5f63),hex(0x5d5866)],
  stroh:[hex(0xc29a52),hex(0xb08a4a),hex(0xa58a5c),hex(0xcaa964),hex(0x94804f)],
  schindel:[hex(0x7b6248),hex(0x8d7a63),hex(0x6a5140),hex(0x6b6a4a),hex(0x97826a)],
  paint:[hex(0x3f6b5c),hex(0x8e2f2a),hex(0x35557a),hex(0xb9822f),hex(0x5b4a78),hex(0x55702f),hex(0x2f7d86)]};
export const IRON=hex(0x2c2b2d),GOLD=hex(0xd9a23a),GLASS=hex(0x2c3f4a),DARK=hex(0x1d1712),LEAF=hex(0x4d7a26);
export const FLOWERS=[hex(0xd8392f),hex(0xe87ba0),hex(0xf2c230),hex(0xf3efe6),hex(0x8a5cc4)];
// Abschnitte einer Reihe ohne die Öffnungen
function spans(a,b,v,op){let l=[[a,b]];for(const o of op){if(v<o.v||v>o.v+o.h)continue;let w=o.w/2;if(o.arch){const s=o.v+o.h-o.w/2;if(v>s)w=Math.sqrt(Math.max(0,w*w-(v-s)**2))}
  l=l.flatMap(([p,q])=>o.u+w<=p||o.u-w>=q?[[p,q]]:[[p,o.u-w],[o.u+w,q]].filter(x=>x[1]-x[0]>.03))}return l}
export function stone(g,m,L,v0,v1,op,c,r,{t=.28,row=.27,len=.5,lim=null,both=false,seg=9,rough=1}={}){
  const n=Math.max(1,Math.round((v1-v0)/row)),rh=(v1-v0)/n,mo=[c[0]*.55,c[1]*.53,c[2]*.5];
  for(let i=0;i<n;i++){const a=v0+i*rh,b=a+rh,mid=(a+b)/2,[la,lb]=lim?lim(mid):[0,L];if(lb-la<.05)continue;
    for(const[p,q]of spans(la,lb,mid,op)){for(let k=0,z=Math.ceil((q-p)/seg);k<z;k++)g.hx(m,lerp(p,q,k/z),lerp(p,q,(k+1)/z),a,b,-t,both?.0:-.02,mo);
      let u=p;while(u<q-.02){let e=u+len*r.r(.55,1.5);if(q-e<len*.45)e=q;const k=vary(r,c,.22),d=.035+r()*.055*rough;if(r.is(.07))k.forEach((x,j)=>k[j]*=[1.15,.98,.8][j]);
        both?g.hq(m,u+.012,e-.012,u+.012,e-.012,a+.012,b-.01,-t-d,d,k,0,d,.02):g.brick(m,u+.012,e-.012,a+.012,b-.01,-.03,d,k);u=e}}}}
export function plaster(g,m,L,v0,v1,op,c,r,seg=9,t=.25){const cuts=[...new Set([v0,v1,...op.flatMap(o=>[o.v,o.v+o.h])])].filter(v=>v>=v0&&v<=v1).sort((a,b)=>a-b);
  for(let i=0;i<cuts.length-1;i++)for(const[p,q]of spans(0,L,(cuts[i]+cuts[i+1])/2,op))for(let k=0,z=Math.ceil((q-p)/seg);k<z;k++)g.hx(m,lerp(p,q,k/z),lerp(p,q,(k+1)/z),cuts[i],cuts[i+1],-t,0,c);
  // abgeplatzter Putz zeigt Stein
  if(r.is(.4)&&v1-v0>1.5&&!m.round){const u=r.r(.4,L-.9),v=v0+r.r(.1,.7);for(let i=0;i<7;i++){const a=u+r.r(-.35,.35),b=v+(i%4)*.2;if(a>.2&&a<L-.5&&!op.some(o=>Math.abs(o.u-a)<o.w))g.brick(m,a,a+r.r(.2,.36),b,b+.17,-.02,.025,vary(r,PAL.stone[2],.2))}}}
export function boards(g,m,L,v0,v1,op,c,r,{lim=null,w=.24}={}){const n=Math.max(2,Math.round(L/w)),bw=L/n;for(let i=0;i<n;i++){const u=i*bw,k=vary(r,c,.2);let top0=v1,top1=v1;if(lim){top0=lim(u);top1=lim(u+bw)}if(Math.max(top0,top1)<=v0+.02)continue;
    if(op.some(o=>Math.abs(o.u-u-bw/2)<o.w/2))continue;const d=r()*.035,b=v0-r()*.06;
    g.hex8([m.at(u+.008,b,-.18),m.at(u+bw-.008,b,-.18),m.at(u+bw-.008,Math.max(b,top1),-.18),m.at(u+.008,Math.max(b,top0),-.18),m.at(u+.008,b,d),m.at(u+bw-.008,b,d),m.at(u+bw-.008,Math.max(b,top1),d),m.at(u+.008,Math.max(b,top0),d)],k)}}
export function timber(g,m,L,h,bays,c,r,style){const w=.17,o=.055,q=()=>vary(r,c,.16);g.hx(m,-.06,L+.06,0,w,-.05,o+.02,q());g.hx(m,-.06,L+.06,h-w,h,-.05,o+.03,q());
  g.hx(m,-.06,w,0,h,-.05,o+.03,q());g.hx(m,L-w,L+.06,0,h,-.05,o+.03,q());
  let u=0;bays.forEach((b,i)=>{const e=u+b.w;if(i)g.hx(m,u-w/2,u+w/2,w,h-w,-.03,o,q());const a=u+w*.5,z=e-w*.5,B=(p,s,x,y,k=w*.85)=>g.beam(m,p,s,x,y,k,-.03,o-.012,q());
    if(b.blank){if(style===0)B(a,w,z,h-w);else if(style===1){B(a,w,z,h-w);B(a,h-w,z,w)}else if(style===2){B(a,h*.5,z,h*.5);B(a,w,(a+z)/2,h*.5);B(z,w,(a+z)/2,h*.5)}else{B(a,h*.55,z,h*.55);B(a,h*.55,a+(z-a)*.5,h-w);B(z,h*.55,a+(z-a)*.5,h-w);B(a,h*.55,a+(z-a)*.5,w);B(z,h*.55,a+(z-a)*.5,w)}}
    else{B(a,b.sill,z,b.sill);if(style===1){B(a,w,(a+z)/2,b.sill,w*.6);B(z,w,(a+z)/2,b.sill,w*.6)}else if(style===3)for(let k=1;k<4;k++){const x=lerp(a,z,k/4);g.hx(m,x-.05,x+.05,w,b.sill,-.03,o-.02,q())}}u=e})}
const flower=(g,m,u,v,o,r)=>{const p=m.at(u,v,o),n=m.at(u,v,o+1).map((x,i)=>x-p[i]);n[1]=.7;const l=hyp(...n);g.leaf(p,.13,n.map(x=>x/l),r.p(FLOWERS),K.cloth)};
export function win(g,m0,u,v,w,h,r,{kind='rect',frame,paint=null,box=false,lit=null,sh=kind==='rect'?0:.075}={}){const glow=K.glow,m=sh?{...m0,at:(a,b,o)=>m0.at(a,b,o>0?o+sh:o)}:m0;const id=lit??r()*.98,o=.03,P=(a,b,c,d)=>{g.quad(m.at(a,c,o),m.at(b,c,o),m.at(b,d,o),m.at(a,d,o),GLASS,glow,null,id)};
  const f=frame,t=.075;
  if(kind==='rect'){P(u-w/2,u+w/2,v,v+h);for(const s of[-1,1])g.hx(m,u+s*w/2-t/2,u+s*w/2+t/2,v-.04,v+h+.04,-.02,.10,f);g.hx(m,u-w/2-.1,u+w/2+.1,v+h,v+h+t*1.3,-.02,.13,f);g.hx(m,u-w/2-.12,u+w/2+.12,v-t*1.3,v,-.02,.17,f);
    g.hx(m,u-.022,u+.022,v,v+h,.02,.07,f);const n=h>1?3:2;for(let i=1;i<n;i++)g.hx(m,u-w/2,u+w/2,v+h*i/n-.018,v+h*i/n+.018,.02,.06,f)}
  else if(kind==='arch'){const R=w/2,s=v+h-R;P(u-R,u+R,v,s);const N=8;for(let i=0;i<N;i++){const a=i/N*Math.PI,b=(i+1)/N*Math.PI,q=x=>m.at(u+Math.cos(x)*R,s+Math.sin(x)*R,o);g.quad(m.at(u,s,o),q(a),q((a+b)/2),q(b),GLASS,glow,null,id)}
    g.arc(m,u,s,R,R+.16,0,Math.PI,7,-.02,.11,()=>vary(r,f,.15));for(const k of[-1,1])for(let y=v;y<s-.05;y+=.3)g.hx(m,u+k*(R+.08)-.08,u+k*(R+.08)+.08,y+.01,Math.min(s,y+.29),-.02,.10+(r()*.02),vary(r,f,.15));
    g.hx(m,u-R-.2,u+R+.2,v-.12,v,-.02,.18,vary(r,f,.1));g.hx(m,u-.025,u+.025,v,v+h,.02,.07,IRON);g.hx(m,u-R,u+R,s-.02,s+.02,.02,.06,IRON)}
  else if(kind==='round'){const N=12,R=w/2;for(let i=0;i<N;i+=1){const a=i/N*TAU,b=(i+1)/N*TAU,q=x=>m.at(u+Math.cos(x)*R,v+Math.sin(x)*R,o);g.quad(m.at(u,v,o),q(a),q((a+b)/2),q(b),GLASS,glow,null,id)}
    g.arc(m,u,v,R,R+.15,0,TAU,10,-.02,.1,()=>vary(r,f,.15));for(let i=0;i<4;i++){const a=i*Math.PI/4;g.beam(m,u-Math.cos(a)*R,v-Math.sin(a)*R,u+Math.cos(a)*R,v+Math.sin(a)*R,.045,.02,.06,f)}}
  else{g.quad(m.at(u-.09,v,.095),m.at(u+.09,v,.095),m.at(u+.09,v+h,.095),m.at(u-.09,v+h,.095),DARK,glow,null,id);for(const s of[-1,1])g.hx(m,u+s*.17-.08,u+s*.17+.08,v-.05,v+h+.05,-.02,.13,vary(r,f,.12));g.hx(m,u-.28,u+.28,v+h,v+h+.16,-.02,.14,vary(r,f,.12))}
  if(paint)for(const s of[-1,1]){const a=u+s*(w/2+.06),b=a+s*w*.48,c=vary(r,paint,.1);g.hx(m,Math.min(a,b),Math.max(a,b),v-.02,v+h+.02,.01,.065,c);for(const y of[.2,.8])g.hx(m,Math.min(a,b)+.02,Math.max(a,b)-.02,v+h*y-.03,v+h*y+.03,.06,.085,[c[0]*.7,c[1]*.7,c[2]*.7])}
  if(box){g.hx(m,u-w/2-.05,u+w/2+.05,v-.28,v-.08,.08,.32,vary(r,PAL.wood[1],.1));for(let i=0;i<16;i++){const a=u+r.r(-w/2,w/2),b=v-.06+r()*.14;if(i%2)g.puff(m.at(a,b-.04,.2),.09,4,LEAF,.13);else flower(g,m,a,b+.03,.2+r.r(-.08,.12),r)}}}
export function door(g,m0,u,r,{w=1.05,h=2.05,paint,frame,arch=true,stoneC=PAL.stone[0],porch=0,roofC,v=0}={}){const m={...m0,at:(a,b,o)=>m0.at(a,b,o>0?o+.075:o)},n=5,s=arch?v+h-w/2:v+h;
  for(let i=0;i<n;i++){const a=u-w/2+w*i/n,b=a+w/n,x=(a+b)/2-u,t=arch?s+Math.sqrt(Math.max(.01,w*w/4-x*x)):v+h;g.hx(m,a+.008,b-.008,v,t,-.02,.035+r()*.015,vary(r,paint,.16))}
  if(arch){g.arc(m,u,s,w/2,w/2+.24,0,Math.PI,9,-.02,.13,()=>vary(r,stoneC,.18));for(const k of[-1,1])for(let y=v,i=0;y<s-.05;y+=.34,i++){const e=i%2?.2:.3;g.brick(m,k<0?u-w/2-e:u+w/2,k<0?u-w/2:u+w/2+e,y+.01,Math.min(s,y+.33),-.02,.13,vary(r,stoneC,.18))}}
  else{for(const k of[-1,1])g.hx(m,u+k*(w/2+.06)-.08,u+k*(w/2+.06)+.08,v,v+h+.05,-.02,.13,frame);g.hx(m,u-w/2-.25,u+w/2+.25,v+h,v+h+.2,-.02,.15,frame)}
  for(const y of[.35,h*.62])g.hx(m,u-w/2+.03,u+w*.32,v+y,v+y+.07,.03,.065,IRON);g.hx(m,u+w*.3,u+w*.38,v+h*.46,v+h*.46+.12,.03,.11,GOLD);
  for(let i=0;i<2;i++)g.brick(m,u-w/2-.25+i*.12,u+w/2+.25-i*.12,v-.5,v-.02-(1-i)*.16+.02,-.05,.75-i*.32,vary(r,stoneC,.12));
  if(porch){const y=v+h+.45;for(const k of[-1,1]){g.beam(m,u+k*(w/2+.3),y-.6,u+k*(w/2+.3),y+.02,.1,.0,.12,frame);const a=m.at(u+k*(w/2+.3),y-.55,.1),b=m.at(u+k*(w/2+.3),y-.02,.85);g.tube(a,b,.05,frame,4)}
    const q=x=>({at:(U,V,O)=>m.at(U,y+.62-V*.55+O*.8,V*.83+O*.5)}),M=q();tiles(g,{at:(U,V,O)=>M.at(U,1.15-V,O)},1.15,()=>[u-w/2-.5,u+w/2+.5],'schindel',roofC||PAL.schindel[0],r)}}
export function lantern(g,m,u,v,r){const a=m.at(u,v+.35,0),b=m.at(u,v+.35,.42),c=m.at(u,v+.02,.42);g.tube(a,b,.022,IRON,4);const f=new Frame(c[0],c[1],c[2]);g.box(f,0,0,0,.17,.24,.17,hex(0xffc868),K.glow);g.cyl(f,0,.24,0,.15,.01,.12,4,IRON,0,false);g.box(f,0,-.03,0,.2,.04,.2,IRON);g.out.lamps.push([c[0],c[2],3.6])}
// Ziegelreihen auf einer geneigten Fläche
export function tiles(g,m,S,lim,kind,c,r,round=false){const T={ziegel:[.36,.27,.05],schiefer:[.34,.24,.028],stroh:[.62,.17,.11],schindel:[.42,.21,.045]}[kind],n=Math.max(1,Math.round(S/T[0])),h=S/n,th=T[2],deck=[c[0]*.45,c[1]*.42,c[2]*.4],st=kind==='stroh';
  for(let i=0;i<n;i++){const v0=i*h,v1=v0+h,[a0,b0]=lim(v0),[a1,b1]=lim(v1-.001);
    const z=round?14:Math.max(1,Math.ceil((b0-a0)/4));for(let k=0;k<z;k++)g.hq(m,lerp(a0,b0,k/z),lerp(a0,b0,(k+1)/z),lerp(a1,b1,k/z),lerp(a1,b1,(k+1)/z),v0,v1,st?-.2:-.12,0,deck);
    const L=b0-a0,cnt=Math.max(round?5:1,Math.round(L/T[1])),off=i%2?.5:0;const row=vary(r,c,.05);
    for(let j=-(off?1:0);j<cnt;j++){let p=clamp((j+off)/cnt),q=clamp((j+1+off)/cnt);if(q-p<.02/Math.max(L,1))continue;if(!st&&r.is(.006))continue;
      const k=vary(r,row,st?.2:.24),j0=st?r()*.12:r()*.03,l=th*(1+r()*.7),gp=st?-.01:.008;if(!st&&r.is(.08))k.forEach((x,y)=>k[y]=x*[.75,.86,.66][y]);
      g.hq(m,lerp(a0,b0,p)+gp,lerp(a0,b0,q)-gp,lerp(a1,b1,p)+gp,lerp(a1,b1,q)-gp,v0-h*.18-j0,v1,-.01,l+.035,k,0,.02,0,1)}}}
export function gableRoof(g,f,{L,D,y,p=1.1,ov=.45,ox=.4,kind='ziegel',col,hip=0,sag=0,mat='putz',pc,tc,seed=1,winr=1,style=0,sides=[1,1],ends=[1,1],gw=true}){
  const r=rng(seed,31),W=D+ov,H=p*W,S=hyp(W,H),ye=y-p*ov+.05,X=L/2+ox,sg=hyp(1,p),fl=kind==='stroh'?.0:.045*H;
  const prof=t=>H*t-fl*Math.sin(Math.PI*t),sg2=(x,t)=>-sag*Math.max(0,Math.cos(x/X*Math.PI/2))*(.25+.75*t),E=hip===1?W*.85:W*.42,th=hip===1?0:hip?.58:2;
  const cut=t=>hip&&t>th?E*(t-th)/(1-th):0;
  [1,-1].forEach((s,i)=>{if(!sides[i])return;const m={at:(u,v,o)=>{const t=v/S,x=(u-X)*s;return f.p(x+0,ye+prof(t)+sg2(x,t)+o/sg,s*(W*(1-t)+o*p/sg))}};tiles(g,m,S,v=>[cut(v/S),2*X-cut(v/S)],kind,col,r);
    if(!hip||hip!==1)for(const e of[0,1]){const N=5,tm=Math.min(1,th);for(let k=0;k<N;k++){const a=S*tm*k/N,b=S*tm*(k+1)/N;g.hx(m,e?2*X-.03:-.09,e?2*X+.09:.03,a,b,-.24,kind==='stroh'?.16:.1,vary(r,kind==='stroh'?mixc(col,tc,.35):tc,.1))}}});
  if(hip)for(const s of[1,-1]){const m={at:(u,v,o)=>{const t=v/S,q=(t-th)/(1-th),n=hyp(H*(1-th),E);return f.p(s*(X-E*q+o*H*(1-th)/n),ye+prof(t)+sg2(X-E*q,t)+o*E/n,(u-W)*s*-1)}},k0=th*S;tiles(g,{at:(u,v,o)=>m.at(u,v+k0,o)},S-k0,v=>[W*(v+k0)/S,2*W-W*(v+k0)/S],kind,col,r)}
  // First
  const N=Math.max(3,Math.round(2*(X-(hip?E:0))/.34)),x0=-X+(hip?E:0),x1=-x0;for(let i=0;i<N;i++){const a=lerp(x0,x1,i/N),b=lerp(x0,x1,(i+1)/N),ya=ye+H+sg2(a,1),yb=ye+H+sg2(b,1),k=vary(r,kind==='stroh'?mixc(col,[.2,.13,.07],.3):col,.2),w=kind==='stroh'?.3:.17,d=kind==='stroh'?.16:.09;
    g.hex8([f.p(a,ya-w*.7,-w),f.p(b+.03,yb-w*.7,-w),f.p(b+.03,yb-w*.7,w),f.p(a,ya-w*.7,w),f.p(a,ya+d,-w*.4),f.p(b+.03,yb+d*1.2,-w*.4),f.p(b+.03,yb+d*1.2,w*.4),f.p(a,ya+d,w*.4)],k)}
  // Giebel
  if(gw&&hip!==1)[1,-1].forEach((s,i)=>{if(!ends[i])return;const m=s>0?wallMap(f,L/2,D,L/2,-D,y):wallMap(f,-L/2,-D,-L/2,D,y),top=(ye+H*Math.min(1,th)-y)*.985,gd=.1+.045*H*(kind==='stroh'?0:1)+(mat==='stein'?.17:0),hw=v=>D*Math.max(0,1-(v+gd)/(p*D)),lim=v=>[D-hw(v),D+hw(v)];
    if(mat==='stein')stone(g,m,2*D,0,top,[],pc,r,{lim});else if(mat==='holz')boards(g,m,2*D,0,top,[],pc,r,{lim:u=>Math.min(top,Math.max(0,(1-Math.abs(u-D)/D)*p*D-gd))});
    else{const n=6;for(let k=0;k<n;k++){const a=top*k/n,b=top*(k+1)/n;g.hq(m,...lim(a),...lim(b),a,b,-.2,0,pc)}
      if(mat==='fach'){const q=()=>vary(r,tc,.15),h2=Math.min(1.75,top*.5);if(top>1.2){g.hx(m,...lim(h2),h2-.08,h2+.08,-.03,.055,q());const w2=hw(h2);for(const k of D>2.2?[-.55,0,.55]:[0]){if(k===0&&winr)continue;const u=D+k*D;g.hx(m,u-.08,u+.08,0,Math.min(h2,(1-Math.abs(k))*p*D),-.03,.05,q())}
          if(style%2)for(const k of[-1,1])g.beam(m,D+k*w2*.92,h2*.1,D+k*w2*.35,h2,.13,-.03,.045,q());if(top>2.4)g.hx(m,D-.08,D+.08,h2,top*.97,-.03,.05,q())}}}
    if(winr&&top>1.5){const w=.6;if(D>1.4)win(g,m,D,.55,w,.75,r,{kind:mat==='stein'?'arch':'rect',frame:mat==='stein'?PAL.stone[0]:tc});if(top>3.2&&hip===0)win(g,m,D,top*.62,.42,.42,r,{kind:'round',frame:mat==='stein'?PAL.stone[0]:tc})}});
  return{ridge:ye+H,at:(x,z)=>ye+prof(clamp(Math.min(1-Math.abs(z)/W,hip?th+(1-th)*(X-Math.abs(x))/E:1)))+sg2(x,.7),S,H,W,ye,X}}
export function coneRoof(g,f,y,R,H,kind,col,r,{fl=.12,flag=null}={}){const S=hyp(R,H),m={at:(u,v,o)=>{const t=v/S,a=u*TAU,q=R*(1-t)*(1-fl*Math.sin(Math.PI*t))+o*H/S;return f.p(Math.sin(a)*q,y+H*t+o*R/S,Math.cos(a)*q)}};
  const n=Math.round(S/.38);const mm={at:(u,v,o)=>m.at(u/(TAU*R),v,o)};
  // je Reihe eigene Breite, damit die Ziegel zur Spitze hin nicht schrumpfen
  const h=S/n,deck=col.map(x=>x*.42);for(let i=0;i<n;i++){const t=i/n,c=TAU*R*(1-t),k=Math.max(6,Math.round(c/.3)),row=vary(r,col,.05);for(let j=0;j<14;j++)g.hq(m,j/14,(j+1)/14,j/14,(j+1)/14,i*h,(i+1)*h,-.1,0,deck,0,0,0,2);
    for(let j=0;j<k;j++){const a=(j+(i%2)*.5)/k,b=a+1/k;g.hq(m,a+.02/k,b-.02/k,a+.02/k,b-.02/k,i*h-h*.18-r()*.03,(i+1)*h,-.01,(kind==='stroh'?.13:.075)+r()*.03,vary(r,row,.22),0,.02,0,1)}}
  g.cyl(f,0,y+H-.12,0,.11,.05,.45,6,IRON);if(flag)banner(g,f,0,y+H+.2,0,flag);else g.sphere(f.p(0,y+H+.42,0),.1,.1,.1,GOLD,0,6,4)}
export function banner(g,f,x,y,z,c,h=1.5,l=1.15){g.cyl(f,x,y,z,.035,.025,h,5,PAL.wood[0]);for(let i=0;i<5;i++){const a=x+.03+l*i/5,b=x+.03+l*(i+1)/5,q=(u,v)=>f.p(u,y+h-.1-v-(i===4&&u===b&&v?0:0),z),t=i===4?.28:0;g.quad(q(a,.62),q(b,.62-t),q(b,t),q(a,0),i%2?c:c.map(k=>k*.82),K.cloth,null,.1)}g.sphere(f.p(x,y+h+.04,z),.06,.06,.06,GOLD,0,5,4)}
export function battle(g,m,L,v,r,c,{w=.62,h=.68,t=.38,gap=.5,out=.12,both=false}={}){const n=Math.max(2,Math.round(L/(w+gap))),s=L/n;stone(g,m,L,v-.32,v,[],c,r,{t:t,row:.32,len:.6,seg:m.round?.9:9});
  for(let i=0;i<Math.ceil(L/.55);i++){const u=(i+.5)*L/Math.ceil(L/.55);g.hx(m,u-.1,u+.1,v-.6,v-.3,-.02,out+.06,vary(r,c,.15));}
  for(let k=0,z=Math.ceil(L/(m.round?.9:4));k<z;k++)g.hx(m,L*k/z,L*(k+1)/z,v,v+.3,-t+.1,out,vary(r,c,.08));
  for(let i=0;i<n;i++){const a=i*s+(s-w)/2;g.brick(m,a,a+w,v+.3,v+.3+h*.5,-t+.1,out,vary(r,c,.16));g.hx(m,a,a+w,v+.3,v+.3+h,-t+.12,out-.02,vary(r,c,.16));g.hq(m,a-.05,a+w+.05,a-.02,a+w+.02,v+.3+h,v+.42+h,-t+.07,out+.05,vary(r,c,.12))}}
export function chimney(g,f,x,y0,z,h,r,c){for(let y=0;y<h;y+=.26)for(const[a,b]of[[-.17,-.14],[.17,-.14],[-.17,.14],[.17,.14]])g.box(f,x+a+r()*.02,y0+y,z+b+r()*.02,.35,.25,.3,vary(r,c,.2));g.box(f,x,y0+h,z,.86,.12,.78,vary(r,PAL.stone[1],.1));for(const s of[-.16,.16])g.cyl(f,x+s,y0+h+.12,z,.13,.10,.35,7,vary(r,PAL.ziegel[0],.15));g.out.smoke.push(f.p(x,y0+h+.5,z))}
export function ivy(g,m,L,h,r,bloom=false,avoid=[]){let u=r.r(.3,L-.3),n=16+r.i(16);const c=r.is(.3)?hex(0x7d8a2e):hex(0x3f6a24);for(let k=0;k<3;k++){let a=u+r.r(-.6,.6),v=0;const top=h*r.r(.45,1);while(v<top){v+=.13;a+=r.r(-.16,.16);a=clamp(a,.1,L-.1);if(avoid.some(o=>Math.abs(o.u-a)<o.w/2+.12&&v>o.v-.1&&v<o.v+o.h+.1))continue;const p=m.at(a,v,.08),q=m.at(a,v,1.08),w=[q[0]-p[0],.35,q[2]-p[2]];
      const sp=.42*(1-v/h*.55);for(let i=0;i<5;i++){const e=m.at(clamp(a+r.r(-sp,sp),.02,L-.02),v+r.r(-.1,.1),.06+r()*.13);g.leaf(e,r.r(.15,.26),w,vary(r,c,.3));}if(bloom&&r.is(.5))g.leaf(m.at(a+r.r(-sp,sp),v,.2),.15,w,r.p(FLOWERS),K.cloth)}}}
