// Gras und Blumen in TSL. Jeder Halm und jede Blüte fragt selbst nach, ob an ihrem Ort etwas wachsen darf (Wege, Häuser, Wasser, Jahreszeit).
import * as T from '../vendor/three.webgpu.js';
import {
  Fn,
  If,
  abs,
  attribute,
  cameraViewMatrix,
  cos,
  diffuseColor,
  distance,
  float,
  floor,
  fract,
  instanceIndex,
  mat2,
  max,
  min,
  mix,
  normalGeometry,
  positionGeometry,
  pow,
  select,
  sin,
  smoothstep,
  step,
  storage,
  uniform,
  varyingProperty,
  vec2,
  vec3,
  vec4,
} from '../vendor/three.tsl.js';
import { rng, TAU } from './util.js';
import { FACH, STUFE } from './mass.js';
import { Sicht } from './sieb.js';
import { U, SIZE, WL, fb, grassC, h22, lampL, vn, waldAt, wuv } from './shade.js';
const { uTime, uSeason, uSnow, uWet, uNight, uWind, uHt, uM1, uM2, uEye } = U;
export const vC = varyingProperty('vec3', 'vC'),
  vY = varyingProperty('float', 'vY'),
  vX = varyingProperty('vec2', 'vX'),
  vL = varyingProperty('vec3', 'vL'), // Lampenlicht, für die ganze Pflanze gleich
  oben = cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz; // Halme bekommen Licht wie der Boden, auf dem sie stehen
// Was am Ort q gilt. keep: hier darf etwas wachsen
export const ort = (q, iP) => {
  const m1 = uM1.sample(wuv(q)).level(0).toConst();
  const m2 = uM2.sample(wuv(q)).level(0).toConst();
  const gy = uHt.sample(wuv(q)).level(0).r.toConst();
  const sl = abs(
    uHt
      .sample(wuv(q.add(vec2(0.5, 0))))
      .level(0)
      .r.sub(gy),
  )
    .add(
      abs(
        uHt
          .sample(wuv(q.add(vec2(0, 0.5))))
          .level(0)
          .r.sub(gy),
      ),
    )
    .toConst();
  const wa = waldAt(q).toConst();
  const jo = float(0).toVar();
  If(m1.r.greaterThan(0.28).and(iP.w.greaterThan(0.8)), () => {
    // Halme auch zwischen den Steinen
    jo.assign(step(m1.r, 0.6).mul(step(0.53, fb(q.mul(2.2)))));
  });
  const keep = max(step(m1.r, iP.z.mul(0.14).add(0.3)), jo)
    .mul(step(m1.g, iP.z.mul(0.25).add(0.25)))
    .mul(step(m2.g, 0.3))
    .mul(step(iP.z.mul(0.13).add(-0.43), gy))
    .mul(step(sl, 0.8))
    .toConst();
  return { m1, m2, gy, wa, jo, keep };
};
export const wind = (q, iP) => {
  const gu = fb(q.mul(0.07).sub(uTime.mul(vec2(0.35, 0.22)))).toConst();
  const wd = vec2(0.8, 0.5)
    .mul(gu.sub(0.32))
    .mul(1.1)
    .mul(uWind)
    .add(
      vec2(sin(uTime.mul(2.7).add(iP.w.mul(30))), cos(uTime.mul(2.3).add(iP.z.mul(30))))
        .mul(0.05)
        .mul(uWind),
    )
    .toConst();
  return wd;
};
const dreh = (a, v) => mat2(cos(a), sin(a).negate(), sin(a), cos(a)).mul(v);
// ---------- je Büschel ----------
// Alles, was für alle Ecken eines Büschels gleich ist. Unter WebGPU rechnet das der Rechenschritt, sonst die Ecken selbst
//   a: Ort und Höhe, b: Wind, Drehung, Breite, c: Farbe und Anteil heller Spitzen
const grasOrt = (iP, O, auge) => {
  const q = iP.xy,
    { m1, gy, wa, jo, keep } = O,
    wd = wind(q, iP);
  const md = smoothstep(0.44, 0.7, fb(q.mul(0.055).add(9))).toConst();
  const tf = vn(q.mul(0.55).add(3)).toConst();
  const wl = smoothstep(0.05, 0.2, m1.g).toConst();
  const tall = md
    .mul(0.36)
    .mul(tf.add(0.5))
    .add(0.17)
    .add(smoothstep(0.45, 0.7, tf).mul(0.13))
    .add(iP.w.mul(0.12))
    .add(wl.mul(0.2))
    .toVar();
  tall.mulAssign(
    keep
      .mul(uSnow.mul(mix(0.86, 0.45, step(0.88, iP.z))).oneMinus())
      .mul(smoothstep(0.3, 0.8, wa.g).mul(0.45).oneMinus())
      .mul(jo.mul(0.55).mul(step(0.3, m1.r)).oneMinus()),
  );
  return {
    a: vec4(q.x, gy.sub(0.02), q.y, tall),
    b: vec4(
      wd.mul(tall),
      iP.z.mul(6.28),
      keep.mul(iP.w.mul(0.6).add(1)).mul(
        smoothstep(50, 120, distance(vec3(q.x, gy, q.y), auge))
          .mul(0.7)
          .add(1),
      ),
    ),
    c: vec4(grassC(q).mul(iP.w.mul(0.32).add(0.84)), step(0.72, fract(iP.w.mul(7))).mul(md.mul(0.5).add(0.4))),
  };
};
//   a: Ort und Breite, b: Wind, Höhe, Drehung (0: Blume, sonst Herbstlaub), c: Blüte und Größe, bei Laub die Neigung
const blumenOrt = (iP, O) => {
  const q = iP.xy,
    { m1, m2, gy, wa, keep } = O,
    wd = wind(q, iP);
  const md = smoothstep(0.44, 0.7, fb(q.mul(0.055).add(9))).toConst();
  const pt = smoothstep(0.6, 0.7, fb(q.mul(0.085).add(31)))
    .mul(0.62)
    .mul(uSeason.x.mul(0.8).add(0.35).add(uSeason.y.mul(0.65)))
    .toConst();
  const dn = max(pt, m2.b.mul(1.4)).toConst();
  // im Herbst liegt hier Laub, auch auf dem Wasser
  const li = step(0.5, uSeason.z)
    .mul(step(fract(iP.w.mul(3.7)), wa.r.mul(1.25).add(0.025).add(step(gy, WL).mul(0.3))))
    .mul(step(m1.g, 0.35))
    .mul(step(m2.g, 0.3))
    .toConst();
  const k = keep
    .mul(step(iP.w, dn))
    .mul(uSeason.w.oneMinus())
    .mul(step(uSeason.z.mul(0.7), iP.z.add(0.12)))
    .toConst();
  const hh = md.mul(0.12).add(0.16).add(iP.z.mul(0.22)).toConst();
  const hu = fract(fb(q.mul(0.028).add(5)).mul(4.3)).toConst();
  const h2 = step(0.55, fract(iP.z.mul(7))).toConst();
  const f = select(
    hu.lessThan(0.25),
    mix(vec3(0.84, 0.79, 0.7), vec3(0.86, 0.7, 0.3), h2),
    select(
      hu.lessThan(0.5),
      mix(vec3(0.2, 0.17, 0.62), vec3(0.44, 0.28, 0.7), h2),
      select(hu.lessThan(0.75), mix(vec3(0.76, 0.24, 0.3), vec3(0.86, 0.6, 0.58), h2), mix(vec3(0.8, 0.27, 0.06), vec3(0.86, 0.55, 0.1), h2)),
    ),
  ).toVar();
  If(fract(iP.w.mul(23)).lessThan(0.08), () => {
    f.assign(vec3(0.84, 0.8, 0.74));
  });
  If(li.greaterThan(0.5), () => {
    f.assign(mix(mix(vec3(0.62, 0.33, 0.06), vec3(0.6, 0.17, 0.035), fract(iP.z.mul(5))), vec3(0.42, 0.08, 0.03), step(0.8, fract(iP.w.mul(11)))));
  });
  const l = li.greaterThan(0.5).toConst();
  return {
    da: max(li, k),
    a: vec4(
      q.x,
      select(l, max(gy.add(0.02), WL + 0.015), gy),
      q.y,
      select(
        l,
        iP.z
          .mul(0.7)
          .add(1)
          .mul(smoothstep(0.5, 1, uSeason.z)),
        iP.z.mul(0.5).add(1.15).mul(k),
      ),
    ),
    b: vec4(wd.mul(hh), hh, select(l, iP.w.mul(40).add(1), 0)),
    c: vec4(f, select(l, iP.z.mul(0.7), k)),
  };
};
// ---------- je Ecke ----------
const grasEcke = (a, b, c, p) => {
  const y = p.y.toConst(),
    xz = dreh(b.z, p.xz).mul(b.w).add(b.xy.mul(y).mul(y));
  vY.assign(y);
  vL.assign(lampL(a.xz));
  vC.assign(c.rgb.mul(mix(vec3(0.58, 0.66, 0.72), vec3(1.26, 1.24, 1.08), y)));
  vC.assign(mix(vC, vC.mul(vec3(1.42, 1.22, 0.85)), c.w.mul(y)));
  return vec3(xz.x.add(a.x), y.mul(a.w).add(a.y), xz.y.add(a.z));
};
const blumenEcke = (a, b, c, p) => {
  const y = p.y.toConst(),
    part = normalGeometry.x,
    oben = step(0.9, y),
    t = vec3(0).toVar();
  vL.assign(lampL(a.xz));
  If(b.w.greaterThan(0.5), () => {
    const xz = dreh(b.w.sub(1), p.xz).mul(a.w).mul(oben).toConst();
    t.assign(vec3(xz.x, y.sub(1).mul(oben).mul(c.w), xz.y));
    vC.assign(c.rgb);
  }).Else(() => {
    const xz = p.xz
      .mul(a.w)
      .add(b.xy.mul(min(y, 1)))
      .toConst();
    t.assign(vec3(xz.x, select(y.greaterThan(0.9), b.z.add(y.sub(1).mul(1.3)), y.mul(b.z)).mul(c.w), xz.y));
    vC.assign(select(part.lessThan(0.5), vec3(0.1, 0.22, 0.03), select(part.lessThan(1.5), c.rgb, vec3(0.75, 0.45, 0.05))));
  });
  return t.add(a.xyz);
};
// ---------- Werkstoffe ----------
const licht = (m, name) => {
  m.name = name;
  if (name.startsWith('gras')) {
    m.colorNode = Fn(() => vec4(mix(vC, vec3(0.8, 0.86, 0.95), uSnow.mul(smoothstep(-0.3, 0.6, vY)).mul(0.85)).mul(uWet.mul(0.22).oneMinus()), 1))();
    m.emissiveNode = diffuseColor.rgb.mul(vL.add(vec3(0.06, 0.055, 0.02).mul(vY).mul(uNight.oneMinus())));
    m.normalNode = oben;
  } else {
    m.colorNode = vec4(vC, 1);
    m.emissiveNode = diffuseColor.rgb.mul(vL.add(uNight.oneMinus().mul(0.12)));
    m.normalNode = cameraViewMatrix.mul(vec4(normalGeometry, 0)).xyz.normalize();
  }
  return m;
};
const stoff = (name, f) => {
  const m = new T.MeshLambertNodeMaterial({ side: T.DoubleSide });
  m.positionNode = Fn(f)();
  return licht(m, name);
};
// ---------- Modelle ----------
const geo = (P, N, I, mehr = {}) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  if (N) g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  for (const k in mehr) g.setAttribute(k, new T.Float32BufferAttribute(mehr[k], 3));
  g.setIndex(I);
  return g;
};
// Büschel aus sechs Halmen. fein: dieselben Halme schmal und gebogen, dazu weitere. nah = Form dicht vor der Kamera,
// position = Form an der Grenze zur Ferne. Dort liegen beide genau übereinander, darum springt nichts
function halme(r) {
  const H = [];
  for (let b = 0; b < 6; b++) {
    const a = r() * TAU,
      R = r() * 0.17;
    H.push({ x: Math.cos(a) * R, z: Math.sin(a) * R, t: r() * TAU, h: 0.65 + r() * 0.6, lx: Math.cos(a) * 0.22, lz: Math.sin(a) * 0.22, w: 0.031 });
  }
  const P = [],
    I = [];
  for (const { x, z, t, h, lx, lz, w } of H) {
    const n = P.length / 3;
    P.push(x - Math.cos(t) * w, 0, z - Math.sin(t) * w, x + Math.cos(t) * w, 0, z + Math.sin(t) * w, x + lx, h, z + lz);
    I.push(n, n + 1, n + 2);
  }
  return [geo(P, null, I), H];
}
function fein(H) {
  const r = rng(77),
    P = [],
    Q = [],
    I = [],
    L = H.map((h) => ({ ...h, alt: 1 }));
  for (let b = 0; b < 4; b++) {
    const a = r() * TAU,
      R = 0.06 + r() * 0.2,
      e = 0.1 + r() * 0.16;
    L.push({ x: Math.cos(a) * R, z: Math.sin(a) * R, t: r() * TAU, h: 0.35 + r() * 0.55, lx: Math.cos(a) * e, lz: Math.sin(a) * e, w: 0.031 });
  }
  for (const { x, z, t, h, lx, lz, w, alt } of L) {
    const n = P.length / 3,
      c = Math.cos(t),
      s = Math.sin(t);
    for (const e of [0, 0.55, 1])
      for (const d of e < 1 ? [-1, 1] : [0]) {
        const u = w * (1 - e) * d,
          v = w * 0.68 * (1 - e ** 2.2) * d,
          k = 1.1 * e ** 2;
        // die zusätzlichen Halme ziehen sich zur Ferne hin in den Boden zurück
        P.push(...(alt ? [x + lx * e + c * u, h * e, z + lz * e + s * u] : [x, 0, z]));
        Q.push(x + lx * k + c * v, h * (e - 0.1 * e * e), z + lz * k + s * v);
      }
    I.push(n, n + 1, n + 2, n + 2, n + 1, n + 3, n + 2, n + 3, n + 4);
  }
  return geo(P, null, I, { nah: Q });
}
// Stängel und fünf runde, flache Blütenblätter, die einander überlappen. normal.x: 0 Stängel, 1 Blüte, 2 Mitte
function bluete() {
  const P = [],
    N = [],
    I = [];
  const tri = (a, b, c, k) => {
    const n = P.length / 3;
    P.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) N.push(k, 1, 0);
    I.push(n, n + 1, n + 2);
  };
  tri([-0.012, 0, 0], [0.012, 0, 0], [0, 1, 0], 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU,
      q = (o, R, y) => [Math.cos(a + o) * R, y, Math.sin(a + o) * R];
    tri([0, 1.01, 0], q(-0.54, 0.09, 1.03), q(0, 0.125, 1.035), 1);
    tri([0, 1.01, 0], q(0, 0.125, 1.035), q(0.54, 0.09, 1.03), 1);
  }
  tri([-0.03, 1.045, -0.02], [0.03, 1.045, -0.02], [0, 1.05, 0.035], 2);
  return geo(P, N, I);
}
// ---------- Wiese ----------
const C = 8 * FACH,
  CS = SIZE / C, // immer 18 m
  M = 8, // Kacheln je Seite mit eigenem Zufall. Große Karten wiederholen das Muster alle 144 m
  GRAS = 3008, // je Kachel, durch 64 teilbar wie die Gruppen der Rechenschritte
  BLUME = 640,
  NAH = [13, 24], // Meter: ganz fein bis Fernform
  RASTER = 0.33, // zusätzliche Büschel vor der Kamera, je Feld eins
  FELD = 144,
  FERN = 150, // ab hier wird das Gras großer Karten noch dünner
  FR = new T.Frustum(),
  BX = new T.Box3();
// Mögliche Orte: x, z und zwei Zufallszahlen, Kachel für Kachel
const orte = (r, n, C, SIZE) => {
  const a = new Float32Array(C * C * n * 4);
  let o = 0;
  for (let j = 0; j < C; j++)
    for (let i = 0; i < C; i++)
      for (let k = 0; k < n; k++) {
        a[o++] = i * CS - SIZE / 2 + r() * CS;
        a[o++] = j * CS - SIZE / 2 + r() * CS;
        a[o++] = r();
        a[o++] = r();
      }
  return a;
};
export class Wiese {
  constructor(ter, scene, R) {
    const r = rng(5),
      [bl, H] = halme(r),
      gpu = R?.backend.isWebGPUBackend,
      [c, s] = gpu ? [M, CS * M] : [C, SIZE],
      ga = orte(r, GRAS, c, s),
      fl = bluete(),
      fa = orte(r, BLUME, c, s);
    this.R = R;
    this.netz = [];
    const mesh = (g, m) => {
      const e = new T.Mesh(g, m);
      e.receiveShadow = true;
      e.renderOrder = 0.5;
      scene.add(e);
      ter.chunks.push(e);
      this.netz.push(e);
      return e;
    };
    if (gpu) this.sieb(ter, bl, H, ga, fl, fa, mesh);
    else this.kacheln(bl, ga, fl, fa, mesh);
  }
  // WebGL 2: Kacheln, je Ecke gerechnet
  kacheln(bl, ga, fl, fa, mesh) {
    const iP = attribute('iP', 'vec4'),
      mk = (o, a, n, m, k) => {
        for (let i = 0; i < C * C; i++) {
          const g = new T.InstancedBufferGeometry(),
            cx = ((i % C) + 0.5) * CS - SIZE / 2,
            cz = (((i / C) | 0) + 0.5) * CS - SIZE / 2;
          for (const k in o.attributes) g.setAttribute(k, o.attributes[k]);
          g.setIndex(o.index);
          g.setAttribute('iP', new T.InstancedBufferAttribute(a.subarray(i * n * 4, (i + 1) * n * 4), 4));
          g.boundingSphere = new T.Sphere(new T.Vector3(cx, 2, cz), CS * 0.8 + 4);
          mesh(g, m).userData = { n, cx, cz, k };
        }
      };
    const f = (ort_, ecke) => () => {
      const p = iP.toConst(),
        o = ort_(p, ort(p.xy, p), uEye);
      return ecke(o.a.toConst(), o.b.toConst(), o.c.toConst(), positionGeometry);
    };
    mk(bl, ga, GRAS, stoff('gras', f(grasOrt, grasEcke)), 1);
    mk(fl, fa, BLUME, stoff('blume', f(blumenOrt, blumenEcke)), 0.75);
  }
  // WebGPU: Rechenschritte sieben aus, vier Aufrufe zeichnen alles
  sieb(ter, bl, H, ga, fl, fa, mesh) {
    const s = (this.sicht = new Sicht('Wiese')),
      N3 = ['iA', 'iB', 'iC'],
      [a, b, c] = N3.map((k) => attribute(k, 'vec4')),
      fern = s.zug(bl, ga.length / 4, N3),
      nah = s.zug(fein(H), 60000, N3),
      blu = s.zug(fl, fa.length / 4, N3),
      menge = (this.menge = uniform(1)),
      eng = (this.eng = uniform(1)),
      mehr = (this.mehr = uniform(1)),
      liste = (A) => storage(new T.StorageBufferAttribute(A, 4), 'vec4', A.length / 4).toReadOnly(),
      // Anteil der Büschel im Abstand d, wie früher je Kachel, nun fließend
      // Auf großen Karten sieht man viel weiter, dort wird es hinten noch dünner
      anteil = (d) => menge.mul(d.div(115).negate().add(1.35).clamp(STUFE ? pow(min(float(FERN).div(d), 1), 1.5).mul(0.2) : 0.2, 1)),
      hoehe = (q) => uHt.sample(wuv(q)).level(0).r,
      naehe = (d) => smoothstep(NAH[0], NAH[1], d).oneMinus().mul(eng);
    // zusatz: Büschel aus dem Raster vor der Kamera
    const gras = (iP, d, gr, zusatz) => {
      const O = ort(iP.xy, iP);
      If(O.keep.greaterThan(0), () => {
        const o = grasOrt(iP, O, s.auge),
          frei = uSeason.z
            .mul(smoothstep(0.04, 0.35, O.wa.r))
            .oneMinus()
            .toConst(), // Herbstlaub soll man sehen
          n = naehe(d).mul(frei).toConst(),
          A = vec4(o.a.xyz, o.a.w.mul(zusatz ? gr.mul(frei) : gr)).toConst(),
          B_ = vec4(o.b.xy.mul(gr), o.b.z, zusatz ? o.b.w.mul(frei) : o.b.w).toConst();
        If(n.greaterThan(0), () => {
          nah.an(A, B_, vec4(o.c.rgb, floor(n.mul(255)).add(o.c.w)));
        });
        if (!zusatz)
          If(n.lessThanEqual(0), () => {
            fern.an(A, B_, o.c);
          });
      });
    };
    const [ausG, ausF] = [
      [ga, GRAS],
      [fa, BLUME],
    ].map(([A, n]) => this.auswahl(ter, A, n, liste));
    ausG.schritt = s.schritt(
      Fn(() => {
        const [iP, nr] = ausG.hol(),
          p = vec3(iP.x, hoehe(iP.xy).add(0.3), iP.y).toConst(),
          d = distance(p, s.auge).toConst(),
          u = float(nr).div(GRAS),
          gr = anteil(d).sub(u).mul(16).clamp().toConst();
        If(gr.greaterThan(0).and(s.sieht(p, 0.8)), () => gras(iP, d, gr));
      }),
      ausG.max,
      'Gras',
    );
    // Vor der Kamera dichter: ein Raster, das mit ihr wandert, die Büschel darin stehen fest
    this.dicht = s.schritt(
      Fn(() => {
        const z = floor(s.auge.xz.div(RASTER))
            .add(vec2(instanceIndex.mod(FELD), instanceIndex.div(FELD)))
            .sub(FELD / 2)
            .toConst(),
          h = h22(z.add(0.5)).toConst(),
          h2 = h22(z.add(371.5)).toConst(),
          q = z.add(h).mul(RASTER).toConst(),
          p = vec3(q.x, hoehe(q).add(0.3), q.y).toConst(),
          d = distance(p, s.auge).toConst(),
          gr = naehe(d)
            .mul(mehr)
            .mul(1.25)
            .sub(fract(h2.x.mul(17)))
            .mul(5)
            .clamp()
            .toConst();
        If(
          gr
            .greaterThan(0)
            .and(max(abs(q.x), abs(q.y)).lessThan(SIZE / 2 - 1))
            .and(s.sieht(p, 0.8)),
          () => gras(vec4(q, h2).toConst(), d, gr.mul(0.72), true),
        );
      }),
      FELD * FELD,
      'Gras nah',
    );
    ausF.schritt = s.schritt(
      Fn(() => {
        const [iP, nr] = ausF.hol(),
          p = vec3(iP.x, max(hoehe(iP.xy), WL).add(0.2), iP.y).toConst(),
          d = distance(p, s.auge).toConst(),
          u = float(nr).div(BLUME),
          gr = anteil(d)
            .mul(select(menge.lessThan(1), 0.75, 1))
            .sub(u)
            .mul(12)
            .clamp()
            .toConst();
        If(gr.greaterThan(0).and(s.sieht(p, 0.6)), () => {
          const o = blumenOrt(iP, ort(iP.xy, iP));
          If(o.da.greaterThan(0), () => {
            blu.an(vec4(o.a.xyz, o.a.w.mul(gr)), o.b, o.c);
          });
        });
      }),
      ausF.max,
      'Blumen',
    );
    mesh(
      fern.geo,
      stoff('gras fern', () => grasEcke(a, b, c, positionGeometry)),
    );
    mesh(
      nah.geo,
      stoff('gras nah', () => {
        const n = floor(c.w).toConst(),
          k = n.div(255).toConst(),
          t = grasEcke(a, b, vec4(c.rgb, c.w.sub(n)), mix(positionGeometry, attribute('nah', 'vec3'), k).toConst()).toConst();
        vC.mulAssign(mix(1, mix(0.8, 1.16, vY), k)); // dichtes Gras ist unten dunkel
        return t;
      }),
    );
    mesh(
      blu.geo,
      stoff('blume', () => blumenEcke(a, b, c, positionGeometry)),
    );
    for (const m of this.netz) {
      m.frustumCulled = false;
      m.userData.sieb = 1;
    }
  }
  // Welche Orte prüft der Rechenschritt? Normal alle, auf großen Karten je sichtbarer Kachel nur so viele, wie dort noch wachsen.
  // Eine Liste zählt dafür Gruppen zu 64 auf: Kachel mal 64 plus Gruppe. Sie hängt hinten an den Orten A, für einen eigenen
  // Puffer ist kein Platz: WebGPU erlaubt acht je Rechenschritt
  auswahl(ter, A, n, liste) {
    if (!STUFE) {
      const L = liste(A);
      return { hol: () => [L.element(instanceIndex).toConst(), instanceIndex.mod(n)], max: C * C * n };
    }
    const max = (C * C * n) / 64,
      B = new Float32Array(A.length + Math.ceil(max / 4) * 4),
      L = liste(B),
      a = L.value,
      o = {
        max: max * 64,
        hol: () => {
          const h = instanceIndex.div(64).toConst(),
            e = L.element(h.div(4).add(A.length / 4)).toConst().element(h.mod(4)).toUint().toConst(),
            k = e.bitAnd(63).mul(64).add(instanceIndex.mod(64)).toConst(),
            t = e.shiftRight(6).toConst(),
            i = t.mod(C).toConst(),
            j = t.div(C).toConst(),
            q = L.element(j.mod(M).mul(M).add(i.mod(M)).mul(n).add(k)).toConst(),
            v = vec2(i.div(M), j.div(M)).mul(CS * M).sub(SIZE / 2 - (CS * M) / 2);
          return [vec4(q.xy.add(v), q.zw).toConst(), k];
        },
        waehle: (nah) => {
          let z = A.length;
          for (const [t, d] of nah) {
            const h = Math.min(1, Math.max(0.2 * Math.min(1, FERN / d) ** 1.5, 1.35 - d / 115)),
              m = Math.min(n / 64, Math.ceil((h * n) / 64 + 0.01));
            for (let k = 0; k < m; k++) B[z++] = t * 64 + k;
          }
          z = Math.max(1, z - A.length);
          o.schritt.count = z * 64;
          a.clearUpdateRanges();
          a.addUpdateRange(A.length, z);
          a.needsUpdate = true;
        },
      };
    B.set(A);
    this.wahl = [...(this.wahl || []), o];
    this.kisten = ter.tl.list; // dieselben Kacheln wie das Gelände
    return o;
  }
  // je Bild. q = Grasmenge der Bildqualität
  tick(cam, q) {
    if (this.sicht) {
      this.menge.value = q;
      this.eng.value = q < 0.5 ? 0 : 1;
      this.mehr.value = q < 1 ? 0 : 1;
      this.dicht.count = q < 1 ? 64 : FELD * FELD;
      this.sicht.auf(cam);
      if (this.wahl) {
        FR.setFromProjectionMatrix(this.sicht.vp.value);
        const l = [];
        this.kisten.forEach((t, i) => {
          BX.copy(t.box).expandByScalar(1);
          if (FR.intersectsBox(BX)) l.push([i, BX.distanceToPoint(cam.position)]);
        });
        for (const o of this.wahl) o.waehle(l);
      }
      this.sicht.rechne(this.R);
      return;
    }
    const p = cam.position;
    for (const e of this.netz) {
      const { geometry: g, userData: d } = e,
        l = Math.hypot(p.x - d.cx, p.y, p.z - d.cz);
      g.instanceCount = Math.ceil(d.n * q * (q < 1 ? d.k : 1) * Math.min(1, Math.max(STUFE ? 0.2 * Math.min(1, FERN / l) ** 1.5 : 0.2, 1.35 - l / 115)));
      if (STUFE) e.visible = l < 260;
    }
  }
}
