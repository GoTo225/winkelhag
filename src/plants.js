// Stauden, Farne, Schilf, Seerosen, Pilze und Felsen: je Art ein kleines Modell. Mögliche Orte stehen fest, nach Gelände und Bäumen
// wird hier vorsortiert, den Rest (Wege, Häuser, Jahreszeit) entscheidet die Grafikkarte.
import * as T from '../vendor/three.webgpu.js';
import {
  Fn,
  If,
  attribute,
  cameraViewMatrix,
  cos,
  diffuseColor,
  distance,
  dot,
  float,
  floor,
  fract,
  instanceIndex,
  mat2,
  max,
  mix,
  normalGeometry,
  normalize,
  positionGeometry,
  select,
  sin,
  smoothstep,
  step,
  storage,
  uniform,
  varyingProperty,
  vec3,
  vec4,
} from '../vendor/three.tsl.js';
import { U, WL, SIZE, fb, h21, lampL } from './shade.js';
import { ort, wind, vC, vL, vX, vY } from './gras.js';
import { join, verbaut } from './land.js';
import { FACH, STUFE } from './mass.js';
import { seaAt } from './sea.js';
import { amWerk } from './land.js';
import { Frame } from './geo.js';
import { rng, hex, TAU, lerp, mixc, clamp, smooth, fbm } from './util.js';
import { kante } from './nature.js';
const { uTime, uSeason, uSnow, uWet, uNight } = U;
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
    b.leaf([d[0] * R * e * 0.55, h * up * 0.45, d[2] * R * e * 0.55], t, [d[2], 0, -d[0]], r.r(0.75, 1.15) * R * 0.75, R * 0.13, v < 0.5 ? mixc(c0, M, v * 2) : mixc(M, c1, v * 2 - 1), [
      d[0] * e * 0.7,
      0.8,
      d[2] * e * 0.7,
    ]);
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
          b.leaf(
            [x + lx * e - d[0] * q * 0.9, y - 0.02, z + lz * e - d[2] * q * 0.9],
            [d[0], 0.18, d[2]],
            [d[2] * 0.5, 0.85, -d[0] * 0.5],
            q * 1.9,
            0.048 * (1.25 - 0.4 * t),
            WHITE.map((k) => k * v),
            [d[0] * 0.5, 0.75, d[2] * 0.5],
            1,
            0.5,
          );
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
        b.leaf(
          [x, h + 0.02, z],
          [d[0], 0.12, d[2]],
          [d[2], 0, -d[0]],
          s,
          s * 0.5,
          WHITE.map((k) => k * v),
          [d[0] * 0.3, 0.9, d[2] * 0.3],
          1,
          0.62,
        );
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
      b.leaf(
        [x, -0.25, z],
        [Math.sin(a) * l, 1, Math.cos(a) * l],
        [Math.cos(a), 0, -Math.sin(a)],
        h,
        0.042,
        mixc(D, hex(0xa3a85e), r.r(0.25, 0.85)),
        [Math.sin(a) * 0.4, 0.8, Math.cos(a) * 0.4],
        0.5,
        0.35,
      );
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
        b.quad([x - ux * 0.032, h - 0.26, z - uz * 0.032], [x + ux * 0.032, h - 0.26, z + uz * 0.032], [x + ux * 0.028, h, z + uz * 0.028], [x - ux * 0.028, h, z - uz * 0.028], br, 0, 0, 0, [
          uz * 0.6,
          0.6,
          ux * 0.6,
        ]);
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
      for (let j = 0; j < 8; j += 2)
        b.quad(
          [x, 0.004 * i, z],
          q(j),
          q(j + 1),
          q(j + 2),
          c.map((v) => v * r.r(0.88, 1.12)),
          0,
          0,
          0,
        );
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
// c: k = Größe (0 = nicht), by = Höhe, tn = Blütenfarbe, dr = Anteil trocken, wv = Wind, ty = Streckung, bl = 0 ohne Blüte. iP.w > 1: nur an Mauern und in gemalten Beeten
const dr = (x, z, f, o, a, b) => smooth(a, b, fbm(x * f + o, z * f + o, 3)),
  slope = (T_, x, z) => Math.hypot(T_.h(x + 0.4, z) - T_.h(x - 0.4, z), T_.h(x, z + 0.4) - T_.h(x, z - 0.4)) / 0.8,
  WO = {
    kerze: {
      n: 330,
      wall: 0.12,
      d: (x, z) => dr(x, z, 0.05, 70, 0.54, 0.63) * 0.85,
      far: 60,
      c: ({ iP, q, m1, m2, wa, keep, k, tn, dr }) => {
        k.assign(
          keep
            .mul(select(iP.w.lessThan(1), 1, max(step(0.04, m1.g), step(0.2, m2.b))))
            .mul(step(wa.g, 0.5))
            .mul(iP.z.mul(0.6).add(0.75))
            .mul(
              step(
                0.12,
                uSeason.y
                  .add(uSeason.x.mul(0.8))
                  .add(uSeason.z.mul(step(iP.z, 0.4)))
                  .add(uSeason.w.mul(step(iP.z, 0.5))),
              ),
            ),
        );
        const hu = fract(fb(q.mul(0.03).add(12)).mul(3.7)).toConst();
        tn.assign(
          select(
            hu.lessThan(0.4),
            mix(vec3(0.17, 0.09, 0.5), vec3(0.36, 0.2, 0.62), iP.z),
            select(hu.lessThan(0.7), mix(vec3(0.62, 0.16, 0.36), vec3(0.74, 0.42, 0.56), iP.z), mix(vec3(0.1, 0.17, 0.5), vec3(0.34, 0.42, 0.7), iP.z)),
          ),
        );
        dr.assign(uSeason.w.add(uSeason.z.mul(0.5)));
      },
    },
    dolde: {
      n: 260,
      wall: 0.1,
      d: (x, z) => dr(x, z, 0.06, 140, 0.55, 0.63) * 0.7,
      far: 55,
      c: ({ iP, m1, m2, wa, keep, k, tn, dr }) => {
        k.assign(
          keep
            .mul(select(iP.w.lessThan(1), 1, max(step(0.04, m1.g), step(0.2, m2.b))))
            .mul(step(wa.g, 0.55))
            .mul(iP.z.mul(0.6).add(0.75)),
        );
        tn.assign(mix(vec3(0.8, 0.77, 0.68), vec3(0.82, 0.7, 0.62), iP.z));
        dr.assign(uSeason.w.add(uSeason.z.mul(0.7)));
      },
    },
    farn: {
      n: 340,
      d: (x, z) => dr(x, z, 0.1, 90, 0.38, 0.55),
      ok: (h, s, w, u) => w > 0.1 && u < w * 1.8,
      far: 55,
      c: ({ iP, wa, keep, k, dr }) => {
        k.assign(keep.mul(step(0.08, wa.g)).mul(iP.z.mul(0.7).add(0.7)));
        dr.assign(uSeason.w.add(uSeason.z.mul(iP.z.mul(0.5).add(0.35))));
      },
    },
    schilf: {
      n: 4200,
      d: (x, z) => dr(x, z, 0.12, 55, 0.3, 0.46),
      ok: (h) => h > WL - 0.48 && h < WL + 0.24,
      far: 85,
      wet: 1,
      c: ({ iP, m1, gy, k, by, tn, dr }) => {
        k.assign(smoothstep(-1, -0.8, gy).mul(step(gy, -0.28)).mul(step(m1.r, 0.12)).mul(step(m1.g, 0.12)).mul(iP.z.mul(0.55).add(0.8)));
        by.assign(gy);
        tn.assign(vec3(1));
        dr.assign(uSeason.w.add(uSeason.z.mul(0.75)));
      },
    },
    rose: {
      n: 900,
      d: (x, z) => dr(x, z, 0.1, 15, 0.45, 0.57),
      ok: (h) => h < WL - 0.22,
      far: 70,
      wet: 1,
      c: ({ iP, m1, gy, k, by, tn, dr, wv, bl }) => {
        k.assign(step(gy, -0.72).mul(step(m1.r, 0.1)).mul(step(m1.g, 0.1)).mul(uSeason.w.oneMinus()).mul(iP.z.mul(0.6).add(0.8)));
        bl.assign(step(iP.w, 0.24).mul(step(uSeason.z, 0.5)));
        by.assign(
          sin(uTime.mul(0.8).add(iP.z.mul(30)))
            .mul(0.01)
            .add(-0.478),
        );
        tn.assign(mix(vec3(0.9, 0.86, 0.84), vec3(0.84, 0.42, 0.56), step(0.5, iP.z)));
        dr.assign(uSeason.z.mul(0.55));
        wv.assign(0);
      },
    },
    pilz: {
      n: 300,
      d: () => 1,
      ok: (h, s, w, u) => w > 0.16 && u < 0.5,
      far: 26,
      c: ({ iP, wa, keep, k, tn, wv }) => {
        k.assign(
          keep
            .mul(step(iP.w, smoothstep(0.15, 0.5, wa.g).mul(uSeason.z.mul(0.35).add(0.2))))
            .mul(iP.z.mul(0.9).add(0.8))
            .mul(uSeason.w.oneMinus()),
        );
        tn.assign(select(iP.z.greaterThan(0.6), vec3(0.52, 0.075, 0.035), vec3(0.4, 0.21, 0.09)));
        wv.assign(0);
      },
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
      c: ({ iP, m1, gy, k, by, wv }) => {
        k.assign(smoothstep(-1.25, -0.9, gy).mul(step(gy, -0.2)).mul(step(m1.r, 0.1)).mul(step(m1.g, 0.1)).mul(iP.z.mul(0.42).mul(iP.z).mul(iP.z).add(0.13)));
        by.assign(gy.add(k.mul(0.15)));
        wv.assign(0);
      },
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
      c: ({ iP, m1, m2, gy, k, by, wv, ty }) => {
        k.assign(step(m1.r, 0.06).mul(step(m1.g, 0.06)).mul(step(m2.g, 0.1)).mul(step(-1.4, gy)).mul(iP.z.mul(0.75).mul(iP.z).add(0.6)));
        by.assign(gy.sub(k.mul(0.28)));
        wv.assign(0);
        ty.assign(fract(iP.w.mul(17)).mul(0.65).add(0.75));
      },
    },
  };
const vN = varyingProperty('vec3', 'vN');
// Je Pflanze: a = Ort und Größe, b = Wind, Drehung (unter 0: ohne Blüte), Anteil trocken oder Streckung,
// c = Blütenfarbe, dazu Zufall und Baumschatten in einer Zahl. Bei Fels ist c die Steinfarbe
const staudenOrt = (o, rock, iP, O) => {
  const q = iP.xy,
    { gy, wa } = O,
    k = float(0).toVar(),
    by = gy.toVar(),
    dr = float(0).toVar(),
    wv = float(1).toVar(),
    ty = float(1).toVar(),
    bl = float(1).toVar(),
    tn = vec3(1).toVar();
  o.c({ ...O, iP, q, k, by, dr, wv, ty, tn, bl });
  const an = iP.w.mul(97).toConst(),
    a = vec4(q.x, by, q.y, k);
  if (rock)
    return {
      a,
      b: vec4(0, 0, an, ty),
      c: vec4(
        mix(vec3(0.88, 0.84, 0.78), vec3(0.72, 0.8, 0.88), fract(iP.z.mul(13)))
          .mul(fract(iP.w.mul(31)).mul(0.35).add(0.8))
          .mul(wa.g.mul(0.35).oneMinus()),
        0,
      ),
    };
  return { a, b: vec4(wind(q, iP).mul(k).mul(0.55).mul(wv), select(bl.greaterThan(0.5), an, an.negate().sub(1)), dr.clamp()), c: vec4(tn, floor(iP.z.mul(255)).add(wa.g.mul(0.99))) };
};
const staudenEcke = (rock, a, b, c) => {
  const pc = attribute('pc', 'vec4').toConst(),
    p = positionGeometry,
    y = p.y.toConst(),
    an = select(b.z.lessThan(0), b.z.negate().sub(1), b.z).toConst(),
    ro = mat2(cos(an), sin(an).negate(), sin(an), cos(an)).toConst(),
    t = vec3(ro.mul(p.xz), y).xzy.toVar();
  vN.assign(vec3(ro.mul(normalGeometry.xz), normalGeometry.y).xzy);
  if (rock) t.mulAssign(vec3(a.w, a.w.mul(b.w), a.w));
  else {
    t.mulAssign(a.w.mul(select(b.z.lessThan(0).and(pc.a.greaterThan(0.5)), 0, 1)));
    t.xz.addAssign(b.xy.mul(y).mul(y));
  }
  t.addAssign(a.xyz);
  vX.assign(a.xz);
  vL.assign(lampL(a.xz));
  vY.assign(y);
  if (rock) vC.assign(pc.rgb.mul(c.rgb).mul(mix(0.55, 1, smoothstep(-0.6, -0.28, t.y)).mul(mix(0.62, 1, smoothstep(-0.7, 0.5, y)))));
  else {
    const z = floor(c.w).div(255).toConst(),
      wa = fract(c.w).toConst(),
      gg = step(0.75, pc.a).oneMinus().toConst();
    vC.assign(mix(pc.rgb.mul(c.rgb), pc.rgb, gg));
    vC.mulAssign(mix(vec3(1), mix(vec3(0.86, 0.95, 1.05), vec3(1.12, 1.05, 0.85), z), gg));
    vC.assign(mix(vC, mix(vec3(0.34, 0.21, 0.1), vec3(0.5, 0.36, 0.19), y.clamp()).mul(dot(pc.rgb, vec3(1.1)).mul(0.5).add(0.45)), b.w.mul(mix(0.75, 1, gg))));
    vC.mulAssign(mix(0.6, 1.12, smoothstep(0, 0.5, y)).mul(wa.mul(0.3).mul(gg).oneMinus()));
  }
  return t;
};
function werkstoff(id, o, rock, gesiebt) {
  const m = new T.MeshLambertNodeMaterial({ side: rock ? T.FrontSide : T.DoubleSide });
  m.name = 'staude ' + id;
  m.positionNode = Fn(() => {
    if (gesiebt) return staudenEcke(rock, attribute('iA', 'vec4'), attribute('iB', 'vec4'), attribute('iC', 'vec4'));
    const iP = attribute('iP', 'vec4').toConst(),
      { a, b, c } = staudenOrt(o, rock, iP, ort(iP.xy, iP));
    return staudenEcke(rock, a.toConst(), b.toConst(), c.toConst());
  })();
  m.colorNode = Fn(() => {
    if (!rock) return vec4(mix(vC, vec3(0.8, 0.86, 0.95), uSnow.mul(smoothstep(0.35, 0.95, vY)).mul(0.55)).mul(uWet.mul(0.18).oneMinus()), 1);
    const n = normalize(vN).toConst();
    const n1 = fb(vX.mul(1.7).add(vY)).toConst();
    const c = vC.mul(n1.mul(0.28).add(0.86)).toVar();
    c.assign(
      mix(
        c,
        vec3(0.115, 0.15, 0.05).mul(n1.mul(0.7).add(0.7)),
        smoothstep(0.5, 0.85, n.y.add(n1.sub(0.5).mul(0.9)))
          .mul(0.72)
          .mul(uSnow.oneMinus()),
      ),
    );
    c.assign(
      mix(
        c,
        vec3(0.8, 0.86, 0.95),
        smoothstep(0.35, 0.75, n.y.add(n1.sub(0.5).mul(0.5)))
          .mul(uSnow)
          .clamp(),
      ).mul(uWet.mul(0.28).oneMinus()),
    );
    return vec4(c, 1);
  })();
  m.emissiveNode = diffuseColor.rgb.mul(rock ? vL : vL.add(uNight.oneMinus().mul(0.05)));
  m.normalNode = cameraViewMatrix.mul(vec4(vN, 0)).xyz.normalize();
  return m;
}
// WebGPU: je Art ein Aufruf, ein Rechenschritt wählt die sichtbaren aus.
// Große Karten: jede Kachel hat feste Plätze in Gruppen zu 64, geprüft werden nur die Gruppen sichtbarer Kacheln. felder = Kacheln
function sieben(ter, scene, s, o, rock, id, geo, alle, m, felder) {
  const n = alle.length / 4,
    liste = STUFE && new T.StorageBufferAttribute(new Uint32Array(n / 64), 1),
    L = STUFE && storage(liste, 'uint', n / 64).toReadOnly(),
    p = new T.StorageBufferAttribute(new Float32Array(alle), 4),
    P = storage(p, 'vec4', n).toReadOnly(),
    z = s.zug(geo, STUFE ? Math.min(n, Math.ceil((n / FACH ** 2) * 2.25)) : n, ['iA', 'iB', 'iC']), // soweit man sieht, nicht so weit die Karte reicht
    zahl = uniform(n, 'uint'),
    menge = uniform(1),
    R = id === 'klippe' ? 3.5 : 1.6,
    k = s.schritt(
      Fn(() => {
        const i = STUFE ? L.element(instanceIndex.div(64)).mul(64).add(instanceIndex.mod(64)).toConst() : instanceIndex,
          platz = STUFE && P.element(i).toConst();
        If(STUFE ? platz.w.greaterThanEqual(0) : instanceIndex.lessThan(zahl), () => {
          const iP = STUFE ? platz : P.element(instanceIndex).toConst(),
            d = distance(vec3(iP.x, 0.5, iP.y), s.auge).toConst(),
            gr = max(o.fix || 0, menge.mul(d.div(o.far).negate().add(1.5).clamp()))
              .sub(h21(iP.xy))
              .mul(14)
              .clamp()
              .toConst();
          If(gr.greaterThan(0), () => {
            const O = ort(iP.xy, iP);
            If(s.sieht(vec3(iP.x, max(O.gy, WL).add(0.4), iP.y), R), () => {
              const e = staudenOrt(o, rock, iP, O);
              If(e.a.w.greaterThan(0), () => z.an(vec4(e.a.xyz, e.a.w.mul(gr)), vec4(e.b.xy.mul(gr), e.b.zw), e.c));
            });
          });
        });
      }),
      n,
      'Stauden ' + id,
    ),
    e = new T.Mesh(z.geo, m);
  e.receiveShadow = true;
  e.frustumCulled = false;
  e.renderOrder = rock ? 0.4 : 0.45;
  e.userData = { all: alle, ok: o.ok, n, puffer: p, far: o.far, fix: o.fix || 0, wet: o.wet, schritt: k, zahl, menge, sieb: 1, felder, liste };
  if (STUFE) e.userData.n = felder.reduce((a, f) => a + f.n, 0);
  scene.add(e);
  ter.chunks.push(e);
}
// Dichte nur alle zwei Meter rechnen, das spart auf großen Karten viel beim Laden
const grob = (d) => {
  const n = SIZE / 2 + 1,
    A = new Float32Array(n * n).fill(-1);
  return (x, z) => {
    const i = Math.round((x + SIZE / 2) / 2),
      j = Math.round((z + SIZE / 2) / 2),
      a = j * n + i;
    return A[a] < 0 ? (A[a] = d(i * 2 - SIZE / 2, j * 2 - SIZE / 2)) : A[a];
  };
};
export function stauden(ter, scene) {
  const r = rng(8),
    C = 4 * FACH,
    cs = SIZE / C,
    geo = {},
    s = ter.wiese.sicht;
  for (const id in WO) {
    const o = WO[id],
      art = o.art || id,
      rock = art === 'fels' || art === 'wand',
      b = new B();
    if (!geo[art]) {
      ART[art](b, rng(art.length, art.charCodeAt(0)));
      geo[art] = b.geo();
    }
    const m = werkstoff(id, o, rock, !!s),
      dicht = STUFE ? grob(o.d) : o.d,
      alle = [],
      felder = [];
    for (let j = 0; j < C; j++)
      for (let i = 0; i < C; i++) {
        const x0 = i * cs - SIZE / 2,
          z0 = j * cs - SIZE / 2,
          a = s ? alle : [];
        for (let e = 0; e < o.n; e++) {
          const x = x0 + (o.grid ? ((e % o.grid) + r()) / o.grid : r()) * cs,
            z = z0 + (o.grid ? (((e / o.grid) | 0) + r()) / o.grid : r()) * cs,
            u = r(),
            w = r(),
            f = r();
          if (f < dicht(x, z)) a.push(x, z, u, w);
          else if (w < o.wall) a.push(x, z, u, 1 + r());
        }
        if (s) {
          if (STUFE) {
            const v = felder.length ? felder.at(-1).v + felder.at(-1).p : 0,
              n = o.ok ? 0 : alle.length / 4 - v; // Arten ohne ok behalten alle, die übrigen zählt sieve
            while (alle.length % 256) alle.push(0, 0, 0, -1);
            felder.push({ v, p: alle.length / 4 - v, n, b: [x0, z0, x0 + cs, z0 + cs] });
          }
          continue;
        }
        const g = new T.InstancedBufferGeometry();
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
    if (s) sieben(ter, scene, s, o, rock, id, geo[art], STUFE ? Float32Array.from(alle) : alle, m, felder);
  }
}
// Nach Änderungen an Gelände oder Bäumen die möglichen Orte neu prüfen
export function sieve(ter) {
  const w = U.uWald.value?.px,
    pruef = (d, A, von, bis, n) => {
      for (let i = von; i < bis; i += 4) {
        if (STUFE && d.all[i + 3] < 0) break;
        const x = d.all[i],
          z = d.all[i + 1],
          h = ter.h(x, z);
        if (!d.ok(h, d.far > 150 ? slope(ter, x, z) : 0, w ? w(x, z) : 0, d.all[i + 3])) continue;
        if (d.far > 150 && verbaut(x, z, 1.6)) continue; // keine Felsen auf Ufermauern und in Burghöfen
        if (d.wet && seaAt(x, z) > -14) continue; // am Meer kein Schilf
        if (d.far === 200 && amWerk(x, z)) continue; // Gräben und Erdwälle sind geschaufelt, kein Fels
        for (let e = 0; e < 4; e++) A[n * 4 + e] = d.all[i + e];
        n++;
      }
      return n;
    };
  // Große Karten: nur Kacheln, in denen sich Boden oder Bäume geändert haben, und je Bild nur wenige Millisekunden lang
  const b = STUFE && join(ter.sieb, U.uWald.value?.feld),
    im = (q) => q[0] <= b[2] && q[2] >= b[0] && q[1] <= b[3] && q[3] >= b[1];
  if (STUFE) {
    ter.sieb = null;
    if (U.uWald.value) U.uWald.value.feld = null;
    const L = ter.chunks.filter((m) => m.userData.felder && m.userData.ok).map((m) => m.userData);
    if (L.length) {
      if (b) L[0].felder.forEach((f, i) => im(f.b) && ter.offen.add(i));
      const t0 = performance.now();
      for (const i of ter.offen) {
        for (const d of L) {
          const f = d.felder[i],
            A = d.puffer.array,
            n = pruef(d, A, f.v * 4, (f.v + f.p) * 4, f.v) - f.v;
          // der Rest der letzten Gruppe zählt nicht
          for (let k = n; k < f.p; k++) A[(f.v + k) * 4 + 3] = -1;
          d.n += n - f.n;
          f.n = n;
          d.puffer.addUpdateRange(f.v * 4, f.p * 4);
          d.puffer.needsUpdate = true;
        }
        ter.offen.delete(i);
        if (performance.now() - t0 > 3) break;
      }
      return;
    }
    if (!b) return;
  }
  for (const { geometry: g, userData: d } of ter.chunks) {
    if (!d.ok) continue;
    const p = d.puffer || g.attributes.iP,
      A = p.array;
    if (STUFE && !im([d.cx - 18, d.cz - 18, d.cx + 18, d.cz + 18])) continue; // WebGL
    const n = pruef(d, A, 0, d.all.length, 0);
    d.n = n;
    p.clearUpdateRanges();
    p.addUpdateRange(0, n * 4);
    p.needsUpdate = true;
  }
}
// Große Karten, je Bild: Gruppen der Kacheln, die im Bild sind. K = [Kachel, Abstand], q = Menge
export function waehle(d, K, q) {
  const A = d.liste.array;
  let z = 0;
  for (const [i, l] of K) {
    const f = d.felder[i];
    if (!d.fix && q * (1.5 - l / d.far) <= 0) continue;
    for (let k = 0; k < f.n; k += 64) A[z++] = (f.v + k) / 64;
  }
  d.schritt.count = Math.max(1, z) * 64;
  d.liste.clearUpdateRanges();
  d.liste.addUpdateRange(0, Math.max(1, z));
  d.liste.needsUpdate = true;
}
