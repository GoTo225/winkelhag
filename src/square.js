// Plätze: gepflasterte Flächen, die von selbst bis an die Häuser fließen, mit Brunnen und Bänken.
// Dazu die Muster für jedes Pflaster, auch auf Wegen (it.pf).
import { FOOT, clamp, hyp, inside, rng, lerp, TAU, vary, hex, smooth } from './util.js';
import { WL, U } from './shade.js';
import { Frame, M, roundMap } from './geo.js';
import { DECO } from './props.js';
import { PAL } from './parts.js';
export const PFLASTER = [
  [0, 'Feldstein'],
  [1, 'Kopfstein'],
  [2, 'Klinker'],
  [3, 'Platten'],
  [4, 'Bögen'],
  [5, 'Rosette'],
  [6, 'Kies'],
];
const MITTE = [
  ['fountain', 'Springbrunnen'],
  ['well', 'Brunnen'],
  ['shrine', 'Steinkreuz'],
  ['saeule', 'Säule'],
  ['', 'Leer'],
];
let W = null;
export const muster = (it) => it.pf ?? (it.t === 'platz' ? 1 + (it.seed % 5) : 0);
const mitte = (it) => it.mid ?? (it.r < 4 ? 'well' : ['fountain', 'well', 'fountain', 'saeule', 'shrine'][it.seed % 5]);
// Umriss als Punkte: wächst in jede Richtung, bis etwas im Weg steht
export function umriss(it, items = W?.items || []) {
  const N = 72,
    r = rng(it.seed, 5),
    ph = [r() * TAU, r() * TAU, r() * TAU],
    nah = items.filter((o) => o !== it && o.id !== it.id && ((FOOT[o.t] && hyp(o.x - it.x, o.z - it.z) < it.r + 14) || (o.t === 'field' && hyp(o.x - it.x, o.z - it.z) < it.r + 12))),
    ter = W?.T,
    L = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU,
      s = Math.sin(a),
      c = Math.cos(a),
      b = a - (it.rot || 0),
      eck = 1 / Math.max(Math.abs(Math.sin(b)), Math.abs(Math.cos(b))),
      R = it.r * (it.sh === 'rund' ? 1 : it.sh === 'eck' ? Math.min(eck, 1.32) * 0.88 : 1 + 0.1 * Math.sin(2 * a + ph[0]) + 0.08 * Math.sin(3 * a + ph[1]) + 0.04 * Math.sin(5 * a + ph[2]));
    let q = 1;
    for (; q < R; q += 0.35) {
      const x = it.x + s * q,
        z = it.z + c * q;
      if (it.id && (nah.some((o) => inside(o, x, z, o.t === 'field' ? 0.7 : -0.25)) || (ter && ter.h(x, z) < WL + 0.12))) break;
    }
    L.push(Math.min(q, R));
  }
  // einzelne Zacken glätten, aber nie weiter hinaus
  return L.map((v, i) => {
    const m = Math.min(v, (L[(i + 1) % N] + L[(i + N - 1) % N] + v) / 3 + 0.4),
      a = (i / N) * TAU;
    return { x: it.x + Math.sin(a) * m, z: it.z + Math.cos(a) * m, r: m, a };
  });
}
// Liegt der Punkt auf einem Platz? m: so weit vom Rand entfernt
const cache = new Map();
export function aufPlatz(x, z, m = 0, w = W) {
  for (const it of w?.items || []) {
    if (it.t !== 'platz' || hyp(x - it.x, z - it.z) > it.r * 1.35) continue;
    const k = [it.x, it.z, it.r, it.rot, it.sh, it.seed].join();
    let c = cache.get(it.id);
    if (c?.k !== k) cache.set(it.id, (c = { k, o: umriss(it, w.items) }));
    const n = c.o.length,
      i = Math.round(((Math.atan2(x - it.x, z - it.z) + TAU) % TAU) / TAU * n) % n;
    if (hyp(x - it.x, z - it.z) < c.o[i].r - m) return true;
  }
  return false;
}
// In die Masken malen: c1 Weg, c2 Pflaster, c3 Muster
export function male(w, c1, c2, c3, k, q) {
  W = w;
  c3.globalCompositeOperation = 'source-over';
  c3.fillStyle = '#000';
  c3.fillRect(0, 0, 1024, 1024);
  c3.lineCap = c3.lineJoin = 'round';
  // Kacheln merken, die ein Muster brauchen
  const L = w.T.tl.list,
    reich = (x, z, r) => {
      for (const t of L) if (!t.reich && x + r > t.box.min.x && x - r < t.box.max.x && z + r > t.box.min.z && z - r < t.box.max.z) t.reich = true;
    };
  // eine Kachel in der Mitte bleibt es immer: so ist das Programm schon beim Start übersetzt und nicht erst beim ersten Platz
  const mi = L[(L.length + Math.sqrt(L.length)) >> 1];
  for (const t of L) t.reich = t === mi;
  for (const p of w.paths) {
    const t = muster(p.it);
    if (!t || p.it.cob === 0) continue;
    const a = p.pts[0],
      b = p.pts.at(-1),
      an = (Math.atan2(b.z - a.z, b.x - a.x) + TAU) % Math.PI;
    c3.strokeStyle = `rgb(${t * 16 + 8},${Math.round((an / Math.PI) * 255)},0)`;
    c3.lineWidth = (p.w + 2) * k;
    c3.beginPath();
    p.pts.forEach((v, i) => c3[i ? 'lineTo' : 'moveTo'](q(v.x), q(v.z)));
    c3.stroke();
    p.pts.forEach((v, i) => i % 4 === 0 && reich(v.x, v.z, p.w / 2 + 2));
  }
  let n = 0;
  for (const it of w.items) {
    if (it.t !== 'platz' || n > 15) continue;
    const o = umriss(it, w.items),
      weg = (c) => {
        c.beginPath();
        o.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](q(v.x), q(v.z)));
        c.closePath();
      };
    weg(c1);
    for (const [m, col] of [[0.9, 70], [0.2, 110], [-0.5, 120]]) {
      c1.fillStyle = c1.strokeStyle = `rgb(${col},0,0)`;
      if (m > 0) {
        // Fläche und Rand in einem Zug, sonst zählt der Rand doppelt
        c1.save();
        c1.lineWidth = m * k;
        c1.fill();
        c1.globalCompositeOperation = 'lighten';
        c1.stroke();
        c1.restore();
      } else c1.fill();
    }
    c2.fillStyle = c2.strokeStyle = 'rgb(255,0,0)';
    c2.lineWidth = 1.2 * k;
    weg(c2);
    c2.fill();
    c2.stroke();
    c3.fillStyle = c3.strokeStyle = `rgb(${muster(it) * 16 + 8},${n * 8 + 4},255)`;
    c3.lineWidth = 2 * k;
    weg(c3);
    c3.fill();
    c3.stroke();
    reich(it.x, it.z, it.r * 1.35 + 1);
    U.uPl.value[n++].set(it.x, it.z, it.r, it.rot || 0);
  }
  // Pflaster für andere Bereiche: Vieleck aus {x, z}, t = Muster, an = Richtung
  return (P, t, an = 0) => {
    const f = (c, col, w) => {
      c.fillStyle = c.strokeStyle = col;
      c.lineWidth = w * k;
      c.beginPath();
      P.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](q(v.x), q(v.z)));
      c.closePath();
      c.fill();
      if (w) c.stroke();
    };
    f(c1, 'rgb(255,0,0)', 0);
    f(c2, 'rgb(255,0,0)', 0.8);
    f(c3, `rgb(${t * 16 + 8},${Math.round((((an % Math.PI) + Math.PI) % Math.PI / Math.PI) * 255)},0)`, 2);
    const xs = P.map((v) => v.x),
      zs = P.map((v) => v.z),
      [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    for (const l of L) if (b + 1 > l.box.min.x && a - 1 < l.box.max.x && d + 1 > l.box.min.z && c - 1 < l.box.max.z) l.reich = true;
  };
}
// GLSL: ein Pflaster aus Steinen. Liefert Farbe, joint = Farbe der Fuge
export const PAVE = `
vec3 bond(vec2 q,vec2 s,float v){float r=floor(q.y/s.y),x=q.x/s.x+fract(r*.5)+v*(h21(vec2(r,3.))-.5);vec2 c=vec2(floor(x),r),f=vec2(fract(x),fract(q.y/s.y));vec2 e=min(f,1.-f)*s;return vec3(min(e.x,e.y),h21(c+.37),length((f-.5)*2.));}
vec3 pave(vec2 p,float t,vec4 m3,float n,float n3,vec3 joint,float px){
 bool pl=m3.b>.5;vec4 P=pl?uPl[int(m3.g*31.9)]:vec4(0.,0.,1.,-m3.g*3.14159);vec2 d=p-P.xy;float c=cos(P.w),s=sin(P.w);d=vec2(c*d.x-s*d.y,s*d.x+c*d.y);vec3 b=vec3(0.),a1=vec3(0.),a2=vec3(0.);float g=.016;
 if(t<1.5){b=bond(d+(n3-.5)*.03,vec2(.27,.22),.5);b.x-=.035*smoothstep(.9,1.35,b.z);a1=vec3(.215,.215,.225);a2=vec3(.42,.40,.37);}
 else if(t<2.5){vec2 q=d/.2,i=floor(q),f=q-i;float k=mod(i.x-i.y,4.);vec2 e,o=i;if(k<2.){if(k>.5){f.x+=1.;o.x-=1.;}e=min(f,vec2(2.,1.)-f);}else{if(k<2.5){f.y+=1.;o.y-=1.;}e=min(f,vec2(1.,2.)-f);}b=vec3(min(e.x,e.y)*.2,h21(o+.7),k<2.?0.:1.);a1=vec3(.27,.085,.05);a2=vec3(.47,.215,.115);g=.012;}
 else if(t<3.5){b=bond(d,vec2(1.15,.78),.9);float r=floor(d.y/.78);if(b.y>.62){vec3 h=bond(d,vec2(1.15,.39),0.);b.x=min(b.x,abs(fract(d.y/.78)-.5)*.78);b.y=fract(b.y*7.3+step(.5,fract(d.y/.78))*.37);}a1=vec3(.36,.325,.265);a2=vec3(.56,.52,.44);g=.02;}
 else if(t<4.5){float S=1.7,k=floor(d.x/S),x=(fract(d.x/S)-.5)*2.,y=d.y+S*.42*x*x+mod(k,2.)*.06;b=bond(vec2(asin(clamp(x,-1.,1.)*.8)*S*.62+k*3.1,y),vec2(.2,.18),.3);b.x=min(b.x,(1.-abs(x))*S*.5);b.x-=.03*smoothstep(.95,1.4,b.z);a1=vec3(.24,.225,.215);a2=vec3(.47,.43,.375);}
 else if(t<5.5){float r=length(d),k=floor(r/.27),a=atan(d.x,d.y)/6.28318+.5,m=max(6.,floor(6.28318*(k+.5)*.27/.3)),x=a*m+k*.5;vec2 f=vec2(fract(x),fract(r/.27)),e=min(f,1.-f)*vec2(.3,.27);b=vec3(min(e.x,e.y),h21(vec2(mod(floor(x),m),k)),0.);
  float R=P.z,v=r/R,st=abs(fract(a*8.)-.5)*2.;bool ro=v<.20+.42*st&&v>.12;bool dk=mod(k,7.)<1.||(v>.62&&abs(fract(a*16.)-.5)<.06);a1=dk?vec3(.13,.13,.145):ro?vec3(.33,.135,.085):vec3(.43,.39,.315);a2=a1*1.4;}
 else{vec3 k=mix(vec3(.47,.40,.29),vec3(.62,.55,.42),n3);a1=k*(.80+.34*vn(p*23.))*(.94+.12*n);}
 if(t>5.5)return a1;
 vec3 st=mix(a1,a2,b.y)*(.86+.28*n3)*(.90+.2*n);float cv=smoothstep(g*.5,g+.012+px,b.x);cv=mix(cv,.86,smoothstep(.06,.28,px));
 st*=.80+.20*smoothstep(g,.09,b.x);return mix(joint,st,cv);}`;
// ---------- Aufbau: Mitte und Rand ----------
export function platz(it, ctx) {
  const g = new ctx.G(it.seed),
    r = rng(it.seed, 8),
    at = (x, z, a) => new Frame(x, ctx.h(x, z), z, a),
    k = mitte(it),
    busy = (x, z, m) => ctx.paths.some((p) => p.pts.some((q) => hyp(q.x - x, q.z - z) < p.w / 2 + m)),
    f = at(it.x, it.z, it.rot || 0);
  if (k === 'saeule') {
    const c = PAL.stone[r.i(5)];
    g.mk = M.stone;
    for (let i = 0; i < 3; i++) g.box(f, 0, i * 0.2 - 0.1, 0, 2.4 - i * 0.55, 0.3, 2.4 - i * 0.55, vary(r, c, 0.08));
    g.cyl(f, 0, 0.7, 0, 0.42, 0.42, 0.25, 12, vary(r, c, 0.06));
    g.cyl(f, 0, 0.95, 0, 0.3, 0.23, 3.1, 12, vary(r, c, 0.05));
    g.box(f, 0, 4.02, 0, 0.72, 0.2, 0.72, vary(r, c, 0.06));
    g.mk = 0;
    // Wetterhahn oder goldene Kugel
    g.sphere(f.p(0, 4.52, 0), 0.32, 0.32, 0.32, hex(0xc79a3a), 0, 12, 8);
    g.tube(f.p(0, 4.8, 0), f.p(0, 5.3, 0), 0.03, hex(0xc79a3a), 5);
    g.box(f, 0, 5.12, 0, 0.36, 0.06, 0.05, hex(0xc79a3a));
  } else if (k && DECO[k]) DECO[k](g, f, rng(it.seed, 2));
  if (it.r < 3.2 || it.id === undefined) return g;
  // am Rand: Laternen, Bänke, Kübel, Poller; vor Straßen bleibt frei
  const o = umriss(it),
    n = Math.max(5, Math.round((it.r * TAU) / 4.6)),
    off = r.i(4);
  for (let i = 0; i < n; i++) {
    const p = o[Math.floor((i / n) * o.length + r() * 3) % o.length],
      q = p.r - 1.05,
      x = it.x + Math.sin(p.a) * q,
      z = it.z + Math.cos(p.a) * q;
    if (q < 2.8 || busy(x, z, 0.7) || !ctx.free(x, z, 0.55)) continue;
    const e = at(x, z, p.a + Math.PI),
      kind = (i + off) % 4;
    if (kind === 0) DECO.lamp(g, e, r);
    else if (kind === 1) {
      // Steinbank mit Holzsitz
      g.mk = M.stone;
      for (const v of [-0.62, 0.62]) g.box(e, v, -0.1, 0, 0.2, 0.52, 0.4, vary(r, PAL.stone[1], 0.1));
      g.mk = M.wood;
      for (const v of [-0.13, 0.1]) g.box(e, 0, 0.42, v, 1.7, 0.07, 0.2, vary(r, PAL.wood[r.i(4)], 0.12));
      g.mk = 0;
      (g.out.obst ??= []).push([x, z, 0.8]);
    } else if (kind === 2) {
      // Kübel mit rundem Bäumchen
      g.mk = M.wood;
      g.cyl(e, 0, -0.05, 0, 0.3, 0.4, 0.55, 10, vary(r, PAL.wood[1], 0.15));
      g.mk = 0;
      g.cyl(e, 0, 0.45, 0, 0.36, 0.36, 0.06, 10, hex(0x4a3423));
      g.tube(e.p(0, 0.45, 0), e.p(0, 1.25, 0), 0.045, PAL.timber[1], 5);
      for (let j = 0; j < 7; j++) g.sphere(e.p(r.r(-0.2, 0.2), 1.5 + r.r(-0.16, 0.24), r.r(-0.2, 0.2)), 0.3, 0.27, 0.3, vary(r, hex(0x4f7a35), 0.22), 0, 7, 5);
      (g.out.obst ??= []).push([x, z, 0.5]);
    } else {
      g.mk = M.stone;
      for (const v of [-0.9, 0, 0.9]) {
        g.cyl(e, v, -0.1, 0, 0.15, 0.12, 0.75, 8, vary(r, PAL.stone[2], 0.1));
        g.sphere(e.p(v, 0.7, 0), 0.15, 0.13, 0.15, vary(r, PAL.stone[2], 0.08), 0, 8, 5);
      }
      g.mk = 0;
    }
  }
  void roundMap, void lerp, void smooth;
  return g;
}
export const SQUARE = {
  build: { platz },
  names: { platz: 'Platz' },
  menu: {
    weg: [{ name: 'Platz', kind: 'platz', o: { t: 'platz' }, demo: 'M0 0L95 35', bild: (c) => platz({ t: 'platz', x: 0, z: 0, r: 5, seed: 5, mid: 'fountain' }, c) }],
  },
  measure: { platz: (it) => String(Math.round(it.r * 2)) + ' m, ' + PFLASTER[muster(it)][1] },
  panel: {
    platz: (it, { chips }) => {
      chips('pf', PFLASTER, 'Pflaster');
      chips('mid', MITTE, 'In der Mitte');
      chips('sh', [[null, 'Gewachsen'], ['rund', 'Rund'], ['eck', 'Eckig']], 'Form');
    },
    path: (it, { chips }) => it.cob !== 0 && chips('pf', PFLASTER.filter((p) => p[0] !== 5).map(([v, n]) => [v || null, n]), 'Muster'),
  },
  handles: {},
  kinds: (S, c, h) => {
    let t0 = 0;
    const show = (a, e) => {
      const n = performance.now(),
        full = n - t0 > 160;
      if (full) t0 = n;
      c.W.sync(a.it, full);
      c.W.masks();
      S.dim(S.measure(a.it), e);
    };
    return {
      platz: {
        hover: (p, t, ov) => ov.ring('ghost', p.x, p.z, 4),
        start: (p) => ({ it: { t: 'platz', x: p.x, z: p.z, r: 3, rot: Math.round((c.view?.a || 0) * 100) / 100, seed: h.seed() }, on: false, p0: p }),
        drag(e, p, a) {
          const R = hyp(p.x - a.p0.x, p.z - a.p0.z);
          if (!a.on) {
            if (R < 1) return;
            a.on = true;
            c.W.add(a.it);
          }
          a.it.r = clamp(R, 2.5, 22);
          show(a, e);
        },
        wheel(d, a, e) {
          a.it.pf = (muster(a.it) + d + 7) % 7;
          if (a.on) show(a, e);
        },
        right(a, e) {
          a.it.seed = h.seed();
          delete a.it.pf;
          if (a.on) show(a, e);
        },
        end(a) {
          if (!a.on) {
            a.it.r = 6;
            c.W.add(a.it);
          }
          c.W.sync(a.it);
          c.W.site([a.it.id]);
          c.W.masks();
          c.save();
          c.select(a.it);
        },
      },
    };
  },
};
