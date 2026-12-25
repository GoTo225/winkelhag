// Stauden, Farne, Schilf, Seerosen, Pilze und Felsen: je Art ein kleines Modell. Mögliche Orte stehen fest, nach Gelände und Bäumen
// wird hier vorsortiert, den Rest (Wege, Häuser, Jahreszeit) entscheidet der Shader.
import * as T from 'three';
import { U, WL, SIZE, patch } from './shade.js';
import { verbaut } from './land.js';
import { seaAt } from './sea.js';
import { amWerk } from './land.js';
import { Frame } from './geo.js';
import { rng, hex, TAU, lerp, mixc, clamp, smooth, fbm } from './util.js';
import { kante } from './nature.js';
// Kleiner Sammler: Vierecke mit Normale, Farbe und Anteil der Blütenfarbe
class B {
  constructor() {
    this.P = [];
    this.N = [];
    this.C = [];
    this.I = [];
  }
  quad(a, b, c, d, col, k, cen, w, n = [0, 1, 0], t = 0) {
    const [u, v] = [b, d].map((e) => e.map((x, i) => x - a[i]));
    if ((u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < 0) [b, d] = [d, b];
    const i = this.P.length / 3;
    this.P.push(...a, ...b, ...c, ...d);
    for (let e = 0; e < 4; e++) {
      this.N.push(...n);
      this.C.push(...col, t);
    }
    this.I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  // Blatt: Ansatz p, Richtung t, Seite s
  leaf(p, t, s, len, w, col, n, tint = 0, at = 0.45) {
    const q = (a, b) => [0, 1, 2].map((i) => p[i] + t[i] * len * a + s[i] * w * b);
    this.quad(q(0, 0), q(at, 1), q(1, 0), q(at, -1), col, 0, null, 0, n, tint);
  }
  geo() {
    const g = new T.BufferGeometry();
    for (const [k, a, n] of [
      ['position', this.P, 3],
      ['normal', this.N, 3],
      ['pc', this.C, 4],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(a, n));
    g.setIndex(this.I);
    return g;
  }
}
const D = hex(0x2c5a45),
  M = hex(0x5d8a45),
  H = hex(0xb4c47e),
  WHITE = [1, 1, 1];
// Laubkissen am Boden
const polster = (b, r, n, R, h, c0 = D, c1 = H) => {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r(),
      e = Math.sqrt((i + 0.5) / n),
      d = [Math.sin(a), 0, Math.cos(a)],
      up = 1 - e * 0.75,
      t = [d[0] * e, 0.35 + up * 0.5, d[2] * e],
      v = clamp(0.25 + up * 0.55 + r.r(-0.12, 0.2));
    b.leaf([d[0] * R * e * 0.55, h * up * 0.45, d[2] * R * e * 0.55], t, [d[2], 0, -d[0]], r.r(0.75, 1.15) * R * 0.75, R * 0.13, v < 0.5 ? mixc(c0, M, v * 2) : mixc(M, c1, v * 2 - 1), [d[0] * e * 0.7, 0.8, d[2] * e * 0.7]);
  }
};
const ART = {
  // Lupinen und Fingerhut: ein Büschel mit vier Blütenkerzen
  kerze(b, r) {
    polster(b, r, 20, 0.42, 0.4);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + r(),
        R = i ? r.r(0.12, 0.28) : 0.04,
        x = Math.sin(a) * R,
        z = Math.cos(a) * R,
        h = r.r(0.72, 1.15) * (i ? 0.88 : 1),
        lx = x * 0.35,
        lz = z * 0.35,
        m = 9;
      b.quad([x - 0.012, 0, z], [x + 0.012, 0, z], [x + lx + 0.006, h, z + lz], [x + lx - 0.006, h, z + lz], M, 0, 0, 0);
      for (let j = 0; j < m; j++) {
        const t = j / (m - 1),
          y = h * lerp(0.42, 1, t),
          q = lerp(0.088, 0.03, t ** 1.3),
          c = a + j * 2.2,
          e = y / h;
        // je Stufe zwei gekreuzte Blütenblätter, zur Spitze heller
        for (const o of [0, 1.7]) {
          const d = [Math.sin(c + o), 0, Math.cos(c + o)],
            v = lerp(0.62, 1.3, t) * r.r(0.88, 1.12);
          b.leaf([x + lx * e - d[0] * q * 0.9, y - 0.02, z + lz * e - d[2] * q * 0.9], [d[0], 0.18, d[2]], [d[2] * 0.5, 0.85, -d[0] * 0.5], q * 1.9, 0.048 * (1.25 - 0.4 * t), WHITE.map((k) => k * v), [d[0] * 0.5, 0.75, d[2] * 0.5], 1, 0.5);
        }
      }
    }
  },
  // Dolden: weiße Schirme auf feinen Stielen
  dolde(b, r) {
    polster(b, r, 16, 0.36, 0.32);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + r(),
        R = r.r(0.06, 0.3),
        x = Math.sin(a) * R,
        z = Math.cos(a) * R,
        h = r.r(0.5, 0.95),
        s = r.r(0.075, 0.13);
      b.quad([x * 0.5 - 0.01, 0, z * 0.5], [x * 0.5 + 0.01, 0, z * 0.5], [x + 0.006, h, z], [x - 0.006, h, z], M, 0, 0, 0);
      for (let j = 0; j < 6; j++) {
        const c = (j / 6) * TAU + a,
          d = [Math.sin(c), 0, Math.cos(c)],
          v = r.r(0.82, 1.08);
        b.leaf([x, h + 0.02, z], [d[0], 0.12, d[2]], [d[2], 0, -d[0]], s, s * 0.5, WHITE.map((k) => k * v), [d[0] * 0.3, 0.9, d[2] * 0.3], 1, 0.62);
      }
    }
  },
  // Farn: überhängende Wedel aus Fiederpaaren
  farn(b, r) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + r.r(-0.2, 0.2),
        d = [Math.sin(a), 0, Math.cos(a)],
        L = r.r(0.55, 0.85),
        at = (t) => [d[0] * L * t, 0.62 * Math.sin(t * 2.5) * L, d[2] * L * t];
      for (let j = 0; j < 6; j++) {
        const t = (j + 0.6) / 6,
          p = at(t),
          w = 0.2 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.15)) * L + 0.02,
          c = mixc(D, hex(0x8fae5c), clamp(0.25 + t * 0.7 + r.r(-0.1, 0.1)));
        for (const e of [-1, 1]) b.leaf(p, [d[2] * e * 0.9 + d[0] * 0.45, 0.05 - 0.2 * t, -d[0] * e * 0.9 + d[2] * 0.45], [d[0], 0.3, d[2]], w * 1.5, 0.05, c, [d[0] * 0.4, 0.85, d[2] * 0.4]);
      }
      b.leaf(at(0.82), [d[0], -0.45, d[2]], [d[2], 0, -d[0]], L * 0.3, 0.04, hex(0x9db968), [d[0] * 0.4, 0.8, d[2] * 0.4]);
    }
  },
  // Schilf und Rohrkolben
  schilf(b, r) {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + r(),
        R = 0.24 * Math.sqrt(i / 9),
        x = Math.sin(a) * R,
        z = Math.cos(a) * R,
        h = r.r(0.85, 1.5),
        l = r.r(0.12, 0.42);
      b.leaf([x, -0.25, z], [Math.sin(a) * l, 1, Math.cos(a) * l], [Math.cos(a), 0, -Math.sin(a)], h, 0.042, mixc(D, hex(0xa3a85e), r.r(0.25, 0.85)), [Math.sin(a) * 0.4, 0.8, Math.cos(a) * 0.4], 0.5, 0.35);
    }
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + r(),
        x = Math.sin(a) * 0.13,
        z = Math.cos(a) * 0.13,
        h = r.r(0.95, 1.35),
        br = hex(0x5a3a22);
      b.quad([x - 0.009, -0.25, z], [x + 0.009, -0.25, z], [x + 0.007, h + 0.12, z], [x - 0.007, h + 0.12, z], hex(0x7f8a4a), 0, 0, 0, [0, 1, 0], 0.5);
      for (const [ux, uz] of [
        [1, 0],
        [0, 1],
      ])
        b.quad([x - ux * 0.032, h - 0.26, z - uz * 0.032], [x + ux * 0.032, h - 0.26, z + uz * 0.032], [x + ux * 0.028, h, z + uz * 0.028], [x - ux * 0.028, h, z - uz * 0.028], br, 0, 0, 0, [uz * 0.6, 0.6, ux * 0.6]);
    }
  },
  // Seerosen: runde Blätter mit Kerbe, eine Blüte
  rose(b, r) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + r(),
        x = i ? Math.sin(a) * r.r(0.3, 0.55) : 0,
        z = i ? Math.cos(a) * r.r(0.3, 0.55) : 0,
        R = r.r(0.15, 0.25),
        o = r() * TAU,
        c = mixc(hex(0x2f5f45), hex(0x8aa555), r.r(0.2, 0.8)),
        q = (j, k = 1) => [x + Math.sin(o + (j / 8) * 5.7) * R * k, 0.004 * i + (k > 0.9 ? 0.012 : 0), z + Math.cos(o + (j / 8) * 5.7) * R * k];
      for (let j = 0; j < 8; j += 2) b.quad([x, 0.004 * i, z], q(j), q(j + 1), q(j + 2), c.map((v) => v * r.r(0.88, 1.12)), 0, 0, 0);
    }
    for (let j = 0; j < 14; j++) {
      const a = (j / 7) * TAU + (j > 6 ? 0.45 : 0),
        d = [Math.sin(a), 0, Math.cos(a)],
        u = j > 6 ? 1.2 : 0.42;
      b.leaf([0.05 + d[0] * 0.01, 0.02, d[2] * 0.01], [d[0], u, d[2]], [d[2], 0, -d[0]], j > 6 ? 0.085 : 0.125, 0.034, j > 6 ? [1, 0.93, 0.82] : [0.88, 0.8, 0.86], [d[0] * 0.3, 0.9, d[2] * 0.3], 1);
    }
  },
  pilz(b, r) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + r(),
        x = Math.sin(a) * 0.15 * (i > 0),
        z = Math.cos(a) * 0.15 * (i > 0),
        h = r.r(0.09, 0.17),
        R = h * 0.62,
        p = (k, e, y) => [x + Math.sin((k / 6) * TAU) * e, y, z + Math.cos((k / 6) * TAU) * e];
      for (let k = 0; k < 6; k++) {
        const n = [Math.sin(((k + 0.5) / 6) * TAU) * 0.6, 0.7, Math.cos(((k + 0.5) / 6) * TAU) * 0.6];
        if (k % 2) b.quad(p(k, 0.022, 0), p(k + 2, 0.022, 0), p(k + 2, 0.016, h), p(k, 0.016, h), hex(0xd8cdb4), 0, 0, 0, n);
        b.quad(p(k, R, h * 0.86), p(k + 1, R, h * 0.86), p(k + 1, R * 0.62, h * 1.2), p(k, R * 0.62, h * 1.2), WHITE, 0, 0, 0, n, 1);
        if (k % 2) b.quad([x, h * 1.32, z], p(k, R * 0.62, h * 1.2), p(k + 1, R * 0.62, h * 1.2), p(k + 2, R * 0.62, h * 1.2), [1.15, 1.15, 1.15], 0, 0, 0, [0, 1, 0], 1);
      }
    }
  },
  fels(b, r) {
    kante(b, new Frame(), r, [0, 0, 0], [1, 1.05, 0.82], 13, hex(0x948f78), 0);
  },
  // Felswand: drei ineinander geschobene Blöcke
  wand(b, r) {
    for (const [x, y, z, s, t] of [
      [0, 0, 0, 0.98, 1.1],
      [0.7, -0.2, 0.25, 0.78, 0.85],
      [-0.65, -0.25, -0.1, 0.76, 0.7],
    ])
      kante(b, new Frame(0, 0, 0, r() * 6), r, [x, y, z], [s, t, s * 0.85], 12, hex(0x948f78), 0, 1);
  },
};
// Wo etwas wächst: d = Dichte der festen Orte, ok = Prüfung mit Höhe, Gefälle und Baumschatten.
// Im Shader: k = Größe (0 = nicht), by = Höhe, tn = Blütenfarbe, dr = Anteil trocken. iP.w > 1: nur an Mauern und in gemalten Beeten
const W0 = WL.toFixed(2),
  dr = (x, z, f, o, a, b) => smooth(a, b, fbm(x * f + o, z * f + o, 3)),
  slope = (T_, x, z) => Math.hypot(T_.h(x + 0.4, z) - T_.h(x - 0.4, z), T_.h(x, z + 0.4) - T_.h(x, z - 0.4)) / 0.8,
  WO = {
    kerze: {
      n: 330,
      wall: 0.12,
      d: (x, z) => dr(x, z, 0.05, 70, 0.54, 0.63) * 0.85,
      far: 60,
      c: `k=keep*(iP.w<1.?1.:max(step(.04,m1.g),step(.2,m2.b)))*step(wa.g,.5)*(.75+.6*iP.z)*step(.12,uSeason.y+uSeason.x*.8+uSeason.z*step(iP.z,.4)+uSeason.w*step(iP.z,.5));
 float hu=fract(fb(q*.03+12.)*3.7);tn=hu<.4?mix(vec3(.17,.09,.50),vec3(.36,.20,.62),iP.z):hu<.7?mix(vec3(.62,.16,.36),vec3(.74,.42,.56),iP.z):mix(vec3(.10,.17,.50),vec3(.34,.42,.70),iP.z);dr=uSeason.w+uSeason.z*.5;`,
    },
    dolde: {
      n: 260,
      wall: 0.1,
      d: (x, z) => dr(x, z, 0.06, 140, 0.55, 0.63) * 0.7,
      far: 55,
      c: `k=keep*(iP.w<1.?1.:max(step(.04,m1.g),step(.2,m2.b)))*step(wa.g,.55)*(.75+.6*iP.z);tn=mix(vec3(.80,.77,.68),vec3(.82,.70,.62),iP.z);dr=uSeason.w+uSeason.z*.7;`,
    },
    farn: {
      n: 340,
      d: (x, z) => dr(x, z, 0.1, 90, 0.38, 0.55),
      ok: (h, s, w, u) => w > 0.1 && u < w * 1.8,
      far: 55,
      c: `k=keep*step(.08,wa.g)*(.7+.7*iP.z);dr=uSeason.w+uSeason.z*(.35+.5*iP.z);`,
    },
    schilf: {
      n: 4200,
      d: (x, z) => dr(x, z, 0.12, 55, 0.3, 0.46),
      ok: (h) => h > WL - 0.48 && h < WL + 0.24,
      far: 85,
      wet: 1,
      c: `k=smoothstep(${W0}-.50,${W0}-.30,gy)*step(gy,${W0}+.22)*step(m1.r,.12)*step(m1.g,.12)*(.8+.55*iP.z);by=gy;tn=vec3(1.);dr=uSeason.w+uSeason.z*.75;`,
    },
    rose: {
      n: 900,
      d: (x, z) => dr(x, z, 0.1, 15, 0.45, 0.57),
      ok: (h) => h < WL - 0.22,
      far: 70,
      wet: 1,
      c: `k=step(gy,${W0}-.22)*step(m1.r,.1)*step(m1.g,.1)*(1.-uSeason.w)*(.8+.6*iP.z);if(pc.a>.5)k*=step(iP.w,.24)*step(uSeason.z,.5);by=${W0}+.022+.01*sin(uTime*.8+iP.z*30.);tn=mix(vec3(.90,.86,.84),vec3(.84,.42,.56),step(.5,iP.z));dr=uSeason.z*.55;wv=0.;`,
    },
    pilz: {
      n: 300,
      d: () => 1,
      ok: (h, s, w, u) => w > 0.16 && u < 0.5,
      far: 26,
      c: `k=keep*step(iP.w,smoothstep(.15,.5,wa.g)*(.2+.35*uSeason.z))*(.8+.9*iP.z)*(1.-uSeason.w);tn=iP.z>.6?vec3(.52,.075,.035):vec3(.40,.21,.09);wv=0.;`,
    },
    // Ufersteine
    kiesel: {
      art: 'fels',
      n: 1300,
      d: (x, z) => dr(x, z, 0.16, 25, 0.36, 0.6),
      ok: (h) => h > WL - 0.75 && h < WL + 0.31,
      far: 110,
      fix: 0.25,
      wet: 1,
      c: `k=smoothstep(${W0}-.75,${W0}-.4,gy)*step(gy,${W0}+.30)*step(m1.r,.1)*step(m1.g,.1)*(.13+.42*iP.z*iP.z*iP.z);by=gy+k*.15;wv=0.;`,
    },
    // Felswände an steilen Hängen
    klippe: {
      art: 'wand',
      n: 900,
      grid: 30,
      d: () => 1,
      ok: (h, s, w, u) => (h > WL + 0.5 || (s > 1.7 && h > WL - 0.8)) && u < (s - 0.8) * 2,
      far: 200,
      fix: 1,
      c: `k=step(m1.r,.06)*step(m1.g,.06)*step(m2.g,.1)*step(${W0}-.9,gy)*(.60+.75*iP.z*iP.z);by=gy-.28*k;wv=0.;ty=.75+.65*fract(iP.w*17.);`,
    },
  };
export function stauden(ter, scene, vd, common, wind) {
  const r = rng(8),
    C = 4,
    cs = SIZE / C,
    geo = {};
  for (const id in WO) {
    const o = WO[id],
      art = o.art || id,
      rock = art === 'fels' || art === 'wand',
      b = new B();
    if (!geo[art]) {
      ART[art](b, rng(art.length, art.charCodeAt(0)));
      geo[art] = b.geo();
    }
    const m = patch(new T.MeshLambertMaterial({ side: rock ? T.FrontSide : T.DoubleSide }), {
      key: 'staude' + id,
      vdecl: vd + 'attribute vec4 pc;varying vec3 vN;',
      vert:
        common +
        (rock ? '' : wind) +
        `
 float k=0.,by=gy,dr=0.,wv=1.,ty=1.;vec3 tn=vec3(1.);${o.c}
 float an=iP.w*97.;mat2 ro=mat2(cos(an),-sin(an),sin(an),cos(an));vec3 nn=normal;nn.xz=ro*nn.xz;float y=transformed.y;transformed.xz=ro*transformed.xz;transformed*=vec3(k,k*ty,k);
 ${rock ? '' : 'transformed.xz+=wd*y*y*k*.55*wv;'}
 transformed+=vec3(q.x,by,q.y);vN=nn;vNormal=normalize(normalMatrix*nn);vX=q;vY=y;
 ${
   rock
     ? `vC=pc.rgb*(.80+.35*fract(iP.w*31.))*mix(vec3(.88,.84,.78),vec3(.72,.80,.88),fract(iP.z*13.));vC*=mix(.55,1.,smoothstep(${W0}-.1,${W0}+.22,transformed.y))*mix(.62,1.,smoothstep(-.7,.5,y));vC*=1.-.35*wa.g;`
     : `vC=mix(pc.rgb,pc.rgb*tn,step(.75,pc.a));float gg=1.-step(.75,pc.a);vC*=mix(vec3(1.),mix(vec3(.86,.95,1.05),vec3(1.12,1.05,.85),iP.z),gg);vC=mix(vC,mix(vec3(.34,.21,.10),vec3(.50,.36,.19),clamp(y,0.,1.))*(.45+dot(pc.rgb,vec3(1.1))*.5),clamp(dr,0.,1.)*mix(.75,1.,gg));vC*=mix(.60,1.12,smoothstep(0.,.5,y))*(1.-.3*wa.g*gg);`
 }`,
      fdecl: 'varying vec3 vC,vN;varying float vY;varying vec2 vX;',
      frag: rock
        ? `float n1=fb(vX*1.7+vY);vec3 c=vC*(.86+.28*n1);c=mix(c,vec3(.115,.150,.050)*(.7+.7*n1),smoothstep(.50,.85,normalize(vN).y+(n1-.5)*.9)*.72*(1.-uSnow));diffuseColor.rgb=mix(c,vec3(.80,.86,.95),clamp(smoothstep(.35,.75,normalize(vN).y+(n1-.5)*.5)*uSnow,0.,1.))*(1.-uWet*.28);`
        : 'diffuseColor.rgb=mix(vC,vec3(.80,.86,.95),uSnow*smoothstep(.35,.95,vY)*.55)*(1.-uWet*.18);',
      emis: `totalEmissiveRadiance+=diffuseColor.rgb*(lampL(vX)+vec3(${rock ? 0 : '.05'})*(1.-uNight));`,
    });
    for (let j = 0; j < C; j++)
      for (let i = 0; i < C; i++) {
        const x0 = i * cs - SIZE / 2,
          z0 = j * cs - SIZE / 2,
          a = [],
          g = new T.InstancedBufferGeometry();
        for (let e = 0; e < o.n; e++) {
          const x = x0 + (o.grid ? ((e % o.grid) + r()) / o.grid : r()) * cs,
            z = z0 + (o.grid ? (((e / o.grid) | 0) + r()) / o.grid : r()) * cs,
            u = r(),
            w = r(),
            f = r();
          if (f < o.d(x, z)) a.push(x, z, u, w);
          else if (w < o.wall) a.push(x, z, u, 1 + r());
        }
        for (const k of ['position', 'normal', 'pc']) g.setAttribute(k, geo[art].attributes[k]);
        g.setIndex(geo[art].index);
        g.setAttribute('iP', new T.InstancedBufferAttribute(new Float32Array(a), 4));
        g.boundingSphere = new T.Sphere(new T.Vector3(x0 + cs / 2, 2, z0 + cs / 2), cs * 0.75 + 5);
        const e = new T.Mesh(g, m);
        e.receiveShadow = true;
        e.renderOrder = rock ? 0.4 : 0.45;
        e.userData = { all: a, ok: o.ok, n: a.length / 4, cx: x0 + cs / 2, cz: z0 + cs / 2, far: o.far, fix: o.fix || 0, wet: o.wet };
        scene.add(e);
        ter.chunks.push(e);
      }
  }
}
// Nach Änderungen an Gelände oder Bäumen die möglichen Orte neu prüfen
export function sieve(ter) {
  const w = U.uWald.value?.px;
  for (const { geometry: g, userData: d } of ter.chunks) {
    if (!d.ok) continue;
    const p = g.attributes.iP,
      A = p.array;
    let n = 0;
    for (let i = 0; i < d.all.length; i += 4) {
      const x = d.all[i],
        z = d.all[i + 1],
        h = ter.h(x, z);
      if (d.far > 150 && verbaut(x, z, 1.6)) continue; // keine Felsen auf Ufermauern und in Burghöfen
      if (d.wet && seaAt(x, z) > -14) continue; // am Meer kein Schilf
      if (!d.ok(h, d.far > 150 ? slope(ter, x, z) : 0, w ? w(x, z) : 0, d.all[i + 3])) continue;
      if (d.far === 200 && amWerk(x, z)) continue; // Gräben und Erdwälle sind geschaufelt, kein Fels
      for (let e = 0; e < 4; e++) A[n * 4 + e] = d.all[i + e];
      n++;
    }
    d.n = n;
    p.clearUpdateRanges();
    p.addUpdateRange(0, n * 4);
    p.needsUpdate = true;
  }
}
