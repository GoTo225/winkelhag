// Gemeinsame Uniforms und Shader-Bausteine in TSL: Jahreszeit, Wind, Schnee, Nässe, Lampenlicht am Boden.
import * as T from 'three';
import {
  array,
  normalView,
  normalWorldGeometry,
  shadowPositionWorld,
  BRDF_GGX,
  BRDF_Lambert,
  diffuseContribution,
  specularColor,
  specularF90,
  roughness,
  Fn,
  If,
  Loop,
  abs,
  atan,
  attribute,
  cameraPosition,
  cameraViewMatrix,
  clamp,
  cos,
  cross,
  dFdx,
  dFdy,
  diffuseColor,
  distance,
  dot,
  float,
  floor,
  fract,
  frontFacing,
  fwidth,
  int,
  ivec2,
  length,
  mat2,
  mat3,
  max,
  min,
  mix,
  mod,
  modelWorldMatrix,
  normalGeometry,
  normalize,
  positionGeometry,
  positionWorld,
  pow,
  property,
  reference,
  referenceAttribute,
  renderGroup,
  select,
  sign,
  sin,
  smoothstep,
  sqrt,
  step,
  texture,
  transpose,
  uniform,
  uniformArray,
  varying,
  varyingProperty,
  vec2,
  vec3,
  vec4,
  vertexIndex,
} from 'three/tsl';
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
  uGr: tex(), // Burggräben mit Wasser
  uPl: uniformArray([...Array(16)].map(() => new T.Vector4())).setGroup(renderGroup), // Plätze: Mitte, Größe, Drehung. Werte in .array
  uFlat: uni(0),
  uNz: tex(rauschen()),
  uWald: tex(),
  uSee: tex(),
  uCk: uni(new T.Vector3()),
  uEye: uni(new T.Vector3()),
  uLeaf: uni(new T.Vector2(60, 0.25)),
};
const { uTime, uSeason, uSnow, uWet, uNight, uWind, uNz, uWald, uSee, uCk, uM1, uEye, uLeaf } = U;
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

// Ohne Wirkung, bis die letzten Dateien umgestellt sind
const ZF = array([31599, 11415, 29671, 29647, 23497, 31183, 31215, 29257, 31727, 31695].map((v) => int(v)));
const akz = /*@__PURE__*/ Fn(
  ([h_]) => {
    const h = h_.toVar();
    h.assign(fract(h).mul(5));
    return select(
      h.lessThan(1),
      vec3(0.33, 0.095, 0.065),
      select(h.lessThan(2), vec3(0.6, 0.38, 0.12), select(h.lessThan(3), vec3(0.15, 0.23, 0.31), select(h.lessThan(4), vec3(0.17, 0.25, 0.14), vec3(0.17, 0.105, 0.06)))),
    );
  },
  { h: 'float', return: 'vec3' },
);
const ed = /*@__PURE__*/ Fn(
  ([d, w]) => {
    return smoothstep(w.negate(), w, d).oneMinus();
  },
  { d: 'float', w: 'float', return: 'float' },
);
// Ziegel: x Abstand zur Fuge, y Zufall des Steins
// Um 45 Grad gedreht. Ohne mat2: aus reinen Zahlen liest TSL sie zeilenweise statt spaltenweise
const schraeg = (q) => vec2(q.x.sub(q.y), q.x.add(q.y)).mul(0.7071);
const zieg = /*@__PURE__*/ Fn(
  ([q_, b]) => {
    const q = q_.toVar();
    const o = vec2(0).toVar();
    const g = vec2(0).toVar();
    const i = vec2(0).toVar();
    const f = vec2(0).toVar();
    If(b.greaterThan(1.5).and(b.lessThan(2.5)), () => {
      g.assign(q.div(0.27));
      i.assign(floor(g));
      f.assign(g.sub(i));
      const w = mod(i.x.add(i.y), 2).toConst();
      If(w.greaterThan(0.5), () => {
        f.assign(f.yx);
      });
      const r = floor(f.y.mul(3)).toConst();
      const y = f.y.mul(3).sub(r).toConst();
      o.assign(vec2(min(min(f.x, f.x.oneMinus()).mul(0.27), min(y, y.oneMinus()).mul(0.09)), h21(i.mul(3).add(r).add(w.mul(0.37)))));
    })
      .ElseIf(b.greaterThan(0.5).and(b.lessThan(1.5)), () => {
        g.assign(schraeg(q).div(0.095));
        i.assign(floor(g));
        f.assign(g.sub(i));
        const k = mod(i.x.sub(i.y), 6).toConst();
        const l = k.lessThan(2.5).toConst();
        const a = select(l, vec2(f.x.add(k), f.y), vec2(f.y.add(5).sub(k), f.x)).toConst();
        const e = select(l, i.sub(vec2(k, 0)), i.sub(vec2(-0.5, float(5).sub(k)))).toConst();
        o.assign(vec2(min(min(a.x, float(3).sub(a.x)), min(a.y, a.y.oneMinus())).mul(0.095), h21(e.add(11))));
      })
      .Else(() => {
        If(b.greaterThan(2.5).and(b.lessThan(3.5)), () => {
          q.assign(schraeg(q));
        });
        const s = vec2(0.26, 0.088).toVar();
        const z = b.greaterThan(3.5).toConst();
        If(z, () => {
          q.y.addAssign(abs(fract(q.x.div(0.6)).sub(0.5)).mul(0.6));
          s.x.assign(0.3);
        });
        g.assign(q.div(s));
        const r = floor(g.y).toConst();
        If(z.not(), () => {
          g.x.addAssign(
            mod(r, 2)
              .mul(0.5)
              .add(h21(vec2(r, 3)).mul(0.12)),
          );
        });
        i.assign(floor(g));
        f.assign(g.sub(i));
        const d = min(f, f.oneMinus()).mul(s).toConst();
        o.assign(vec2(min(d.x, d.y), h21(i.add(5))));
      });
    return o;
  },
  { q: 'vec2', b: 'float', return: 'vec2' },
);
const mauer = /*@__PURE__*/ Fn(
  ([q, b, c, hs, px]) => {
    const z = zieg(q, b).toConst();
    const e = px.mul(0.55).add(0.01).toConst();
    const av = smoothstep(0.012, 0.05, px).toConst();
    const fu = mix(smoothstep(0.004, e.add(0.004), z.x).oneMinus(), 0.2, av).toConst();
    const k = c.mul(z.y.mul(0.28).add(0.86)).toVar();
    k.assign(mix(k, c.mul(vec3(0.55, 0.55, 0.62)), step(0.9, z.y).mul(0.8)));
    k.assign(mix(k, c.mul(vec3(1.25, 1.12, 0.9)), step(z.y, 0.12).mul(0.7)));
    k.mulAssign(smoothstep(0.012, 0.03, z.x).mul(0.12).mul(av.oneMinus()).add(1));
    return mix(k, mix(vec3(0.4, 0.35, 0.28), c, 0.4).mul(hs.mul(0.3).add(0.85)), fu.mul(0.78));
  },
  { q: 'vec2', b: 'float', c: 'vec3', hs: 'float', px: 'float', return: 'vec3' },
);
// Bruchstein im Gefach
const bruch = /*@__PURE__*/ Fn(
  ([q, c, px]) => {
    const g = q.mul(vec2(3.6, 5.2)).toConst();
    const i = floor(g).toConst();
    const f = g.sub(i).toConst();
    const a = float(9).toVar();
    const b = float(9).toVar();
    const id = float(0).toVar();
    Loop({ start: -1, end: 2, type: 'int', name: 'y', condition: '<' }, ({ y }) => {
      Loop({ start: -1, end: 2, type: 'int', name: 'x', condition: '<' }, ({ x }) => {
        const o = vec2(float(x), float(y)).toConst();
        const h = h22(i.add(o).add(31)).toConst();
        const d = o.add(0.2).add(h.mul(0.6)).sub(f).toConst();
        const l = dot(d, d).toConst();
        If(l.lessThan(a), () => {
          b.assign(a);
          a.assign(l);
          id.assign(h.x);
        }).Else(() => {
          b.assign(min(b, l));
        });
      });
    });
    const e = sqrt(b).sub(sqrt(a)).toConst();
    const fu = mix(smoothstep(0.06, px.mul(5).add(0.13), e).oneMinus(), 0.25, smoothstep(0.02, 0.07, px)).toConst();
    const k = c
      .mul(id.mul(0.5).add(0.76))
      .mul(vec3(1.08, 1, 0.86)) // im alten Bild kam die zweite, kühle Farbe nie zum Zug
      .toConst();
    return mix(k.mul(smoothstep(0.1, 0.5, e).mul(0.16).add(0.92)), c.mul(vec3(0.52, 0.48, 0.43)), fu.mul(0.9));
  },
  { q: 'vec2', c: 'vec3', px: 'float', return: 'vec3' },
);
// Schuppen: Reihen mit runden oder geraden Enden, unter jeder Kante Schatten
const schup = /*@__PURE__*/ Fn(
  ([q, s, ru, c, px]) => {
    const g = q.div(s).toConst();
    const r = floor(g.y).toVar();
    const y = g.y.sub(r).toVar();
    const x = fract(g.x.add(mod(r, 2).mul(0.5)))
      .sub(0.5)
      .toVar();
    const o = ru
      .mul(sqrt(max(0, x.mul(4).mul(x).oneMinus())).oneMinus())
      .mul(0.55)
      .toConst();
    If(y.lessThan(o), () => {
      r.subAssign(1);
      y.addAssign(1);
      x.assign(fract(g.x.add(mod(r, 2).mul(0.5))).sub(0.5));
    });
    const id = h21(vec2(floor(g.x.add(mod(r, 2).mul(0.5))), r).add(17)).toConst();
    const av = smoothstep(0.02, 0.07, px).toConst();
    const o2 = ru
      .mul(sqrt(max(0, x.mul(4).mul(x).oneMinus())).oneMinus())
      .mul(0.55)
      .toConst();
    const sh = mix(smoothstep(0, 0.3, y.sub(o2)).mul(0.3).add(0.7), 0.9, av)
      .mul(mix(smoothstep(0.72, 1, y).mul(0.35).oneMinus(), 0.92, av))
      .toConst();
    const ga = mix(
      smoothstep(0.5, float(0.45).sub(px.div(s.x)), abs(x))
        .mul(0.3)
        .add(0.7),
      0.93,
      av,
    ).toConst();
    return c.mul(id.mul(0.36).add(0.84)).mul(sh).mul(ga);
  },
  { q: 'vec2', s: 'vec2', ru: 'float', c: 'vec3', px: 'float', return: 'vec3' },
);
const gefach = /*@__PURE__*/ Fn(
  ([m, c_, z, q, p, h, hs, px, vCen]) => {
    const c = c_.toVar();
    const ph = h21(floor(vCen.xz.mul(7)).add(floor(vCen.y.mul(5)))).toConst();
    const b = min(h.x.sub(abs(p.x)), h.y.sub(abs(p.y))).toConst();
    const k = float(0).toVar();
    const k2 = float(0).toVar();
    const fd = smoothstep(0.015, 0.06, px).mul(0.75).oneMinus().toConst();
    const a1 = akz(hs.mul(3.7)).toConst();
    const a2 = akz(hs.mul(3.7).add(0.4)).toConst();
    // Gefach: eigener Ton, eigene Pinselrichtung
    const an = ph.mul(3).toConst();
    const bq = mat2(cos(an), sin(an), sin(an).negate(), cos(an)).mul(q).toConst();
    c.mulAssign(
      mix(vec3(1.04, 1, 0.93), vec3(0.95, 0.985, 1.03), fract(ph.mul(5)))
        .mul(ph.mul(0.09).add(0.955))
        .mul(
          vn(bq.mul(vec2(2.2, 8)))
            .mul(0.14)
            .add(0.93),
        ),
    );
    c.mulAssign(mix(vec3(0.9, 0.87, 0.8), vec3(1), smoothstep(-0.02, 0.16, b)));
    If(m.greaterThan(32.5).and(m.lessThan(33.5)), () => {
      const t = vn(q.mul(1.9).add(3))
        .mul(0.62)
        .add(vn(q.mul(6.3)).mul(0.28))
        .add(vn(q.mul(17)).mul(0.1))
        .toVar();
      const g = ph.mul(0.12).add(0.36).toConst();
      c.assign(mix(z.mul(0.95), c.mul(mix(0.72, 1, smoothstep(g, g.add(0.05), t))), smoothstep(g.sub(0.006).sub(px), g.add(0.006), t)));
    });
    const ls = fract(hs.mul(7.3)).toConst();
    If(ls.lessThan(0.62).and(m.lessThan(33.5)).and(min(h.x, h.y).greaterThan(0.16)), () => {
      k.assign(ed(abs(b.sub(0.075)).sub(0.009), px.mul(0.7)).mul(step(0.02, b)));
      If(ls.lessThan(0.2), () => {
        k.assign(max(k, ed(abs(b.sub(0.115)).sub(0.005), px.mul(0.7))));
      });
      c.assign(mix(c, a1, k.mul(0.62).mul(fd)));
    }).ElseIf(m.greaterThan(39.5), () => {
      const R = min(h.x, h.y).mul(0.8).toVar();
      const w = px.mul(0.7).div(R).add(0.012).toVar();
      const u = p.div(R).toVar();
      const r = length(u).toVar();
      const a = atan(u.x, u.y).toVar();
      If(m.lessThan(40.5), () => {
        u.assign(vec2(p.x, p.y.add(h.y).sub(0.03)));
        R.assign(min(h.x.mul(0.94), h.y.mul(2).mul(0.9)));
        u.divAssign(R);
        w.assign(px.mul(0.7).div(R).add(0.01));
        r.assign(length(u));
        a.assign(atan(u.x, u.y));
        const n = a.mul(7).div(1.5708).mul(1).toConst();
        const pt = abs(fract(n.mul(0.5)).sub(0.5))
          .mul(2)
          .toConst();
        k.assign(ed(r.sub(0.8).sub(sqrt(pow(abs(fract(n.mul(0.5).add(0.5)).mul(2).sub(1)), 2).oneMinus()).mul(0.12)), w).mul(step(0.17, r)));
        k.mulAssign(smoothstep(0.1, 0.22, pt).mul(0.65).add(0.35));
        k2.assign(ed(r.sub(0.13), w).add(ed(abs(r.sub(0.97)).sub(0.018), w)));
      })
        .ElseIf(m.lessThan(41.5), () => {
          const f = mod(a.add(0.5236), 1.0472).sub(0.5236).toConst();
          const l = r.mul(vec2(cos(f), sin(f))).toConst();
          k.assign(ed(max(length(l.sub(vec2(0.45, 0.78))), length(l.sub(vec2(0.45, -0.78)))).sub(0.9), w));
          k2.assign(ed(abs(r.sub(1.02)).sub(0.035), w));
        })
        .ElseIf(m.lessThan(42.5), () => {
          k.assign(
            ed(r.sub(0.62).sub(pow(abs(cos(a.mul(6))), 1.6).mul(0.3)), w)
              .mul(step(0.44, r))
              .add(ed(r.sub(0.36), w)),
          );
          k2.assign(ed(abs(r.sub(0.4)).sub(0.02), w));
        })
        .ElseIf(m.lessThan(43.5), () => {
          const x = p.x.div(0.34).toConst();
          const y = p.y.sub(sin(x.mul(3.1416)).mul(0.07)).toConst();
          const s = abs(fract(x).sub(0.5)).toConst();
          const sg = mod(floor(x), 2).mul(2).sub(1).toConst();
          const l = vec2(fract(x).sub(0.5).mul(0.34), p.y.add(sg.mul(0.1))).toConst();
          k.assign(ed(abs(y).sub(0.01), px.mul(0.7)));
          k.assign(max(k, ed(length(l.mul(vec2(1, float(1.9).sub(sg.mul(l.x).mul(6))))).sub(0.062), px.mul(0.7))));
          k.mulAssign(step(0.05, b));
          k2.assign(ed(length(vec2(s.mul(0.34).sub(0.17), p.y.sub(sg.mul(0.02)))).sub(0.022), px.mul(0.7)).mul(step(0.05, b)));
        })
        .ElseIf(m.lessThan(44.5), () => {
          const d = abs(p.x).div(h.x).add(abs(p.y).div(h.y)).toConst();
          const e = px.div(min(h.x, h.y)).toConst();
          k.assign(ed(abs(d.sub(0.8)).sub(0.045), e).add(ed(d.sub(0.22), e)));
          k2.assign(ed(abs(d.sub(0.55)).sub(0.025), e));
        })
        .Else(() => {
          const t = u.mul(1.05).sub(vec2(0, 0.12)).toVar();
          t.y.subAssign(sqrt(abs(t.x).add(0.02)).mul(0.55).sub(0.1));
          k.assign(ed(length(t).sub(0.52), w));
          k2.assign(ed(max(abs(u.x).sub(0.035), abs(u.y.add(0.62)).sub(0.3)), w).add(ed(length(vec2(abs(u.x).sub(0.2), u.y.add(0.66).sub(abs(u.x).mul(0.8)).mul(2.4))).sub(0.17), w)));
        });
      c.assign(mix(mix(c, a1, min(k, 1).mul(0.62).mul(fd)), a2, min(k2, 1).mul(0.62).mul(fd)));
    });
    return c;
  },
  { m: 'float', c: 'vec3', z: 'vec3', q: 'vec2', p: 'vec2', h: 'vec2', hs: 'float', px: 'float', vCen: 'vec3', return: 'vec3' },
);
const fries = /*@__PURE__*/ Fn(
  ([m, c_, q, p, h, hs, px]) => {
    const c = c_.toVar();
    const k = float(0).toVar();
    const k2 = float(0).toVar();
    const fd = smoothstep(0.015, 0.06, px).mul(0.75).oneMinus().toConst();
    // Zierband: geschnitzt oder bemalt, Grund = Farbe des Balkens
    const y = p.y.div(h.y).toConst();
    const x = q.x.toConst();
    const w = px.mul(0.7).div(h.y).add(0.03).toConst();
    const wx = px.mul(0.7).toConst();
    const li = mix(vec3(0.62, 0.47, 0.24), vec3(0.66, 0.6, 0.47), step(0.5, fract(hs.mul(9.1)))).toConst();
    If(m.lessThan(56.5), () => {
      const z = abs(fract(x.div(0.26)).sub(0.5))
        .mul(4)
        .sub(1)
        .toConst();
      k.assign(ed(abs(y.sub(z.mul(0.62))).sub(0.2), w.mul(1.6)));
    })
      .ElseIf(m.lessThan(57.5), () => {
        const d = abs(fract(x.div(0.24)).sub(0.5))
          .mul(2)
          .add(abs(y).mul(0.62))
          .toConst();
        k.assign(ed(d.sub(0.55), w.mul(1.4)));
        k2.assign(ed(d.sub(0.2), w.mul(1.4)));
      })
      .ElseIf(m.lessThan(58.5), () => {
        k.assign(smoothstep(0.35, 0.5, abs(fract(x.div(0.16).add(y.mul(0.35))).sub(0.5))));
      })
      .ElseIf(m.lessThan(59.5), () => {
        k.assign(step(0.5, fract(x.div(0.17))).mul(step(-0.1, y)));
      })
      .ElseIf(m.lessThan(60.5), () => {
        k.assign(ed(abs(y.sub(sin(x.mul(13)).mul(0.45))).sub(0.15), w.mul(1.5)));
        k2.assign(
          ed(
            length(
              vec2(
                abs(fract(x.div(0.2417)).sub(0.5))
                  .mul(0.2417)
                  .div(h.y),
                y.add(sin(x.mul(13)).mul(0.45)),
              ),
            ).sub(0.2),
            w.mul(1.5),
          ),
        );
      })
      .Else(() => {
        const u = vec2(fract(x.div(0.42)).sub(0.5).mul(0.42).div(h.y), y.add(0.85)).toConst();
        const r = length(u).toConst();
        const a = atan(u.x, u.y).toConst();
        k.assign(
          ed(r.sub(1.6), w)
            .mul(
              step(0.35, abs(fract(a.mul(3.5)).sub(0.5)).mul(2))
                .mul(0.7)
                .add(0.3),
            )
            .mul(step(0.3, r)),
        );
        k2.assign(ed(r.sub(0.3), w));
      });
    c.assign(mix(c.mul(0.96), li, min(k, 1).mul(0.62).mul(fd)));
    c.assign(mix(c, akz(hs.mul(5.1)), min(k2, 1).mul(0.7).mul(fd)));
    return c.mul(
      smoothstep(0.8, 0.95, y)
        .mul(0.1)
        .add(1)
        .sub(smoothstep(0.8, 1, y.negate()).mul(0.25)),
    );
  },
  { m: 'float', c: 'vec3', q: 'vec2', p: 'vec2', h: 'vec2', hs: 'float', px: 'float', return: 'vec3' },
);
const laden = /*@__PURE__*/ Fn(
  ([m, c_, q, p, h, hs, px]) => {
    const c = c_.toVar();
    const k = float(0).toConst();
    const k2 = float(0).toConst();
    const fd = smoothstep(0.015, 0.06, px).mul(0.75).oneMinus().toConst();
    // Läden
    const u = p.div(h).toConst();
    const e = abs(p).toConst();
    const w = px.mul(0.7).toConst();
    const li = mix(vec3(0.6, 0.55, 0.44), c, 0.25).toConst();
    If(m.lessThan(68.5), () => {
      const t = p
        .sub(vec2(0, h.y.mul(0.45)))
        .div(0.075)
        .toVar();
      t.y.subAssign(sqrt(abs(t.x).add(0.02)).mul(0.6).sub(0.2));
      c.assign(mix(c, c.mul(0.12), ed(length(t).sub(0.62), w.div(0.075)).mul(fd)));
    })
      .ElseIf(m.lessThan(69.5), () => {
        c.assign(
          mix(
            c,
            c.mul(0.12),
            ed(
              abs(p.x)
                .mul(1.3)
                .add(abs(p.y.sub(h.y.mul(0.45))))
                .sub(0.06),
              w,
            ).mul(fd),
          ),
        );
      })
      .ElseIf(m.lessThan(70.5), () => {
        const d = p.x.add(p.y).div(0.3).toConst();
        c.assign(mix(c, li, smoothstep(w.negate().mul(3), w.mul(3), abs(fract(d).sub(0.5)).sub(0.25).mul(0.3)).mul(0.85)));
      })
      .ElseIf(m.lessThan(71.5), () => {
        c.assign(
          mix(
            c,
            li,
            smoothstep(
              w.negate(),
              w,
              abs(fract(p.y.div(0.34)).sub(0.5))
                .sub(0.25)
                .mul(0.34),
            ).mul(0.8),
          ),
        );
      })
      .ElseIf(m.lessThan(72.5), () => {
        const d = min(h.x.sub(e.x), h.y.sub(e.y)).toConst();
        c.assign(
          mix(
            c,
            li,
            ed(abs(d.sub(0.055)).sub(0.016), w)
              .mul(0.8)
              .mul(fd),
          ),
        );
      })
      .ElseIf(m.lessThan(73.5), () => {
        const t = p
          .sub(vec2(0, h.y.mul(0.45)))
          .div(0.07)
          .toVar();
        c.assign(mix(c, c.mul(0.12), ed(max(length(t).sub(0.9), float(0.75).sub(length(t.sub(vec2(0.4, 0.1))))), w.div(0.07)).mul(fd)));
      })
      .Else(() => {
        c.assign(mix(c, li, ed(abs(p.x).div(h.x).add(abs(p.y).div(h.y)).sub(0.8), w.mul(4)).mul(0.8)));
      });
    return c;
  },
  { m: 'float', c: 'vec3', q: 'vec2', p: 'vec2', h: 'vec2', hs: 'float', px: 'float', return: 'vec3' },
);
const muster = /*@__PURE__*/ Fn(
  ([m, c_, hs, lu, lv, px, vW, vWN, vCen]) => {
    const c = c_.toVar();
    const tq = normalize(vec3(vWN.z, 0, vWN.x.negate()).add(0.00001)).toConst();
    const q = vec2(dot(vW, tq).add(hs.mul(13)), vW.y.add(hs.mul(5))).toConst();
    const p = vec2(dot(vW.sub(vCen), tq), vW.y.sub(vCen.y)).toConst();
    const h = vec2(lu, lv).mul(0.5).toConst();
    const w = m.greaterThan(32.5).and(m.lessThan(33.5)).toConst();
    const z = c.toVar();
    If(w.or(m.greaterThan(47.5).and(m.lessThan(52.5))), () => {
      z.assign(mauer(q, select(w, 0, m.sub(48)), select(w, mix(vec3(0.36, 0.17, 0.11), vec3(0.42, 0.3, 0.18), step(0.5, hs)), c), hs, px));
    });
    If(m.lessThan(47.5), () => {
      c.assign(gefach(m, c, z, q, p, h, hs, px, vCen));
    })
      .ElseIf(m.lessThan(52.5), () => {
        c.assign(z);
      })
      .ElseIf(m.lessThan(53.5), () => {
        c.assign(bruch(q, c, px));
      })
      .ElseIf(m.lessThan(63.5), () => {
        c.assign(fries(m, c, q, p, h, hs, px));
      })
      .ElseIf(m.lessThan(65.5), () => {
        const k = float(0).toVar();
        const fd = smoothstep(0.015, 0.06, px).mul(0.75).oneMinus().toConst();
        // gemalte Ecksteine, kurz und lang im Wechsel
        const x = select(m.lessThan(64.5), p.x, p.x.negate()).add(h.x).toConst();
        const r = floor(q.y.div(0.36)).toConst();
        const y = fract(q.y.div(0.36)).mul(0.36).toConst();
        const l = float(select(mod(r, 2).greaterThan(0.5), lu.mul(0.94), lu.mul(0.62))).toConst();
        k.assign(
          ed(x.sub(l), px.mul(0.7)).mul(
            ed(min(y, float(0.36).sub(y)).sub(0.012), px.mul(0.7))
              .mul(fd)
              .oneMinus(),
          ),
        );
        c.assign(mix(c, mix(vec3(0.6, 0.55, 0.45), vec3(0.5, 0.4, 0.29), step(0.6, fract(hs.mul(4.3)))).mul(h21(vec2(r, 2)).mul(0.14).add(0.93)), k.mul(0.88)));
      })
      .ElseIf(m.lessThan(75.5), () => {
        c.assign(laden(m, c, q, p, h, hs, px));
      })
      .ElseIf(m.lessThan(85.5), () => {
        const fd = smoothstep(0.015, 0.06, px).mul(0.75).oneMinus().toConst();
        const g = p.div(h).mul(0.5).add(0.5).mul(vec2(3, 5)).toConst();
        const i = clamp(ivec2(g), ivec2(0), ivec2(2, 4)).toConst();
        const bit = float(14).sub(float(4).sub(i.y).mul(3).add(i.x)).toConst();
        c.assign(
          mix(
            c,
            vec3(0.7, 0.6, 0.38),
            float(
              ZF.element(int(m.sub(75.5)))
                .shiftRight(bit)
                .bitAnd(1),
            )
              .mul(0.85)
              .mul(fd),
          ),
        );
      })
      .ElseIf(m.lessThan(89.5), () => {
        c.assign(schup(q, select(m.lessThan(88.5), vec2(0.17, 0.15), vec2(0.24, 0.17)), select(m.lessThan(88.5), 1, 0.25), c, px));
      })
      .Else(() => {
        const r = floor(q.y.div(0.2)).toConst();
        c.mulAssign(
          h21(vec2(r, floor(q.x.div(2.7).add(h21(vec2(r, 1))))))
            .mul(0.28)
            .add(0.86)
            .mul(
              mix(
                smoothstep(0, 0.2, fract(q.y.div(0.2)))
                  .mul(0.38)
                  .add(0.62),
                0.9,
                smoothstep(0.02, 0.07, px),
              ),
            ),
        );
      });
    return c;
  },
  { m: 'float', c: 'vec3', hs: 'float', lu: 'float', lv: 'float', px: 'float', vW: 'vec3', vWN: 'vec3', vCen: 'vec3', return: 'vec3' },
);
// Kirchenglas: Zahl = 100 + Breite * 30 + Farben * 5 + Motiv (siehe church.js). q in Metern von der Fenstermitte
const kpal = /*@__PURE__*/ Fn(
  ([p, i]) => {
    const a = select(
      p.lessThan(0.5),
      vec3(0.03, 0.13, 0.62),
      select(
        p.lessThan(1.5),
        vec3(0.66, 0.035, 0.05),
        select(p.lessThan(2.5), vec3(0.03, 0.36, 0.16), select(p.lessThan(3.5), vec3(0.86, 0.42, 0.05), select(p.lessThan(4.5), vec3(0.3, 0.07, 0.52), vec3(0.62, 0.68, 0.6)))),
      ),
    ).toConst();
    const b = select(
      p.lessThan(0.5),
      vec3(0.7, 0.04, 0.06),
      select(
        p.lessThan(1.5),
        vec3(0.05, 0.15, 0.6),
        select(p.lessThan(2.5), vec3(0.8, 0.5, 0.06), select(p.lessThan(3.5), vec3(0.62, 0.07, 0.05), select(p.lessThan(4.5), vec3(0.04, 0.42, 0.5), vec3(0.4, 0.55, 0.6)))),
      ),
    ).toConst();
    return select(i.lessThan(0.5), a, select(i.lessThan(1.5), b, select(i.lessThan(2.5), vec3(0.95, 0.62, 0.1), vec3(0.82, 0.84, 0.72))));
  },
  { p: 'float', i: 'float', return: 'vec3' },
);
const kglas = /*@__PURE__*/ Fn(
  ([c_, q, px]) => {
    const c = c_.toVar();
    c.subAssign(100);
    const W = floor(c.div(30)).add(2).mul(0.1).toConst();
    const p = floor(mod(c, 30).div(5)).toConst();
    const k = mod(c, 5).toConst();
    const i = float(0).toVar();
    const ln = float(1000).toVar();
    const ce = float(0).toVar();
    const id = vec2(0).toVar();
    const x = q.x.div(W).mul(2).toConst();
    const ax = abs(q.x).toConst();
    If(k.greaterThan(2.5).and(k.lessThan(3.5)), () => {
      const r = length(q).div(W).mul(2).toConst();
      const a = atan(q.y, q.x).div(6.28318).add(1).toConst();
      const n = float(select(W.greaterThan(2.2), 12, select(W.greaterThan(1.3), 8, 6))).toConst();
      const s = float(select(r.lessThan(0.22), 0, select(r.lessThan(0.62), n, n.mul(2)))).toConst();
      const t = float(select(s.greaterThan(0), fract(a.mul(s)), 0.5)).toConst();
      id.assign(vec2(floor(a.mul(max(s, 1))), s));
      i.assign(select(r.lessThan(0.22), 2, select(r.lessThan(0.62), mod(id.x, 2), select(mod(id.x, 3).lessThan(0.5), 2, mod(id.x, 2)))));
      const pe = length(vec2(t.sub(0.5).mul(r).mul(6.28).div(max(s, 1)), r.sub(0.44))).toConst();
      If(r.greaterThan(0.22).and(r.lessThan(0.62)).and(pe.lessThan(0.075)), () => {
        i.assign(3);
      });
      ln.assign(
        min(min(abs(r.sub(0.22)), abs(r.sub(0.62))), select(s.greaterThan(0), min(t, t.oneMinus()).mul(r).mul(6.28).div(s), 9))
          .mul(W)
          .mul(0.5),
      );
    })
      .ElseIf(W.greaterThan(0.45).and(ax.greaterThan(W.mul(0.5).sub(0.085))), () => {
        const y = q.y.div(0.17).toConst();
        id.assign(vec2(floor(y), 9));
        i.assign(select(mod(id.x, 2).lessThan(0.5), 1, 2));
        ln.assign(min(min(fract(y), fract(y).oneMinus()).mul(0.17), abs(ax.sub(W.mul(0.5)).add(0.085))));
      })
      .Else(() => {
        const e = vec2(q.x.div(0.2).add(q.y.div(0.28)), q.x.div(0.2).sub(q.y.div(0.28)))
          .add(0.5)
          .toConst();
        const fe = fract(e).toConst();
        id.assign(floor(e));
        ln.assign(min(min(fe.x, fe.x.oneMinus()), min(fe.y, fe.y.oneMinus())).mul(0.115));
        i.assign(select(mod(id.x.mul(2).add(id.y), 5).lessThan(0.5), 1, 0));
        If(k.lessThan(0.5), () => {
          const S = max(W.mul(0.86), 0.42).toConst();
          const y = q.y.div(S).add(0.5).toConst();
          const yy = fract(y).sub(0.5).mul(S).toConst();
          const r = length(vec2(q.x, yy)).toConst();
          const R = min(W.mul(0.34), S.mul(0.4)).toConst();
          const a = atan(yy, q.x).div(6.28318).add(1).toConst();
          const rk = float(select(W.lessThan(0.75), 0.99, 0.82)).toConst();
          If(r.lessThan(R), () => {
            const t = fract(a.mul(8)).toConst();
            id.assign(vec2(floor(a.mul(8)), floor(y)));
            i.assign(select(r.lessThan(R.mul(0.34)), 2, select(r.lessThan(R.mul(rk)), select(mod(id.x, 2).lessThan(0.5), 1, 3), 2)));
            ln.assign(min(min(abs(r.sub(R.mul(0.34))), abs(r.sub(R.mul(rk)))), select(r.greaterThan(R.mul(0.34)).and(r.lessThan(R.mul(rk))), min(t, t.oneMinus()).mul(r).mul(0.78), 9)));
          });
          ln.assign(min(ln, abs(r.sub(R))));
        })
          .ElseIf(k.lessThan(1.5), () => {
            i.assign(select(mod(id.x, 3).lessThan(0.5), 1, select(mod(id.y, 3).lessThan(0.5), 2, 0)));
          })
          .ElseIf(k.lessThan(2.5), () => {
            // Heilige: Kopf mit Schein, Gewand, Sockel
            const S = max(W.mul(2.2), 1.05).toConst();
            const y = q.y.div(S).add(0.5).toConst();
            const o = floor(y).toConst();
            const yy = fract(y).sub(0.5).mul(S).toConst();
            const h = S.mul(0.24).toConst();
            const d = length(vec2(q.x, yy.sub(h))).toConst();
            const rw = W.mul(mix(0.17, 0.33, smoothstep(S.mul(0.16), S.negate().mul(0.4), yy))).toConst();
            If(yy.lessThan(S.negate().mul(0.4)), () => {
              i.assign(select(mod(floor(q.x.div(0.14)), 2).lessThan(0.5), 1, 2));
              id.assign(vec2(floor(q.x.div(0.14)), o));
              ln.assign(min(abs(yy.add(S.mul(0.4))), float(0.07).mul(abs(fract(q.x.div(0.14)).mul(2).sub(1)).oneMinus())));
            })
              .ElseIf(d.lessThan(W.mul(0.21)), () => {
                i.assign(select(d.lessThan(W.mul(0.105)), 4, 2));
                id.assign(vec2(o, i));
                ln.assign(min(abs(d.sub(W.mul(0.105))), abs(d.sub(W.mul(0.21)))));
              })
              .ElseIf(yy.lessThan(h).and(ax.lessThan(rw)), () => {
                const f = ax.div(rw).toConst();
                i.assign(select(f.lessThan(0.3), 3, 1));
                id.assign(vec2(floor(f.mul(3)).add(sign(q.x).mul(4)), floor(yy.div(0.3)).add(o.mul(9))));
                ln.assign(min(min(abs(f.sub(0.3)).mul(rw), rw.sub(ax)), min(fract(yy.div(0.3)), fract(yy.div(0.3)).oneMinus()).mul(0.3)));
              })
              .Else(() => {
                ln.assign(min(ln, min(abs(d.sub(W.mul(0.21))), select(yy.lessThan(h), abs(ax.sub(rw)), 9))));
              });
            If(
              i
                .greaterThan(0.5)
                .and(i.lessThan(1.5))
                .and(mod(o, 2).greaterThan(0.5))
                .and(yy.greaterThan(S.negate().mul(0.4))),
              () => {
                i.assign(5);
              },
            );
          })
          .Else(() => {
            const r = length(fe.sub(0.5)).toConst();
            i.assign(select(r.lessThan(0.24), select(mod(id.x.add(id.y), 2).lessThan(0.5), 1, 2), 3));
            ln.assign(min(ln, abs(r.sub(0.24)).mul(0.17)));
            If(mod(id.x.sub(id.y), 4).lessThan(0.5).and(i.greaterThan(2.5)), () => {
              i.assign(0);
            });
          });
      });
    ce.assign(h21(id.add(p.mul(7)).add(i.mul(3))));
    const g = select(i.greaterThan(4.5), vec3(0.05, 0.34, 0.2), select(i.greaterThan(3.5), vec3(0.8, 0.52, 0.34), kpal(p, i))).toVar();
    g.mulAssign(ce.mul(0.75).add(0.62));
    g.mulAssign(
      vn(q.mul(9).add(ce.mul(17)))
        .mul(0.3)
        .add(0.86),
    );
    const w = min(0.013, W.mul(0.016)).toConst();
    const l = smoothstep(w, w.add(px.mul(1.2)), ln)
      .oneMinus()
      .mul(smoothstep(0.03, 0.1, px).mul(0.75).oneMinus())
      .toConst();
    return vec4(mix(g, vec3(0.016, 0.015, 0.017), l), l.mul(0.95).oneMinus());
  },
  { c: 'float', q: 'vec2', px: 'float', return: 'vec4' },
);

// Laub in der Ferne: weniger, dafür größere Blätter. Anteil k fällt stetig mit dem Abstand, darum springt nichts.
export const leafKeep = (d, [near, min]) => Math.max(min, Math.min(1, Math.pow(near / d, 1.35)));
// Baustelle: aS = Beginn, Bewegung und Dauer, Abgang, Art des Abgangs (siehe site.js). uT ist die Uhr der Baustelle.
// uPop: ohne Zeitplan einfach von unten nach oben (Fuß, Höhe, Fortschritt). uBo: Mitte und Drehung, uHf: halbe Maße (x < 0: rund), Boden
export const bauU = () => ({ uT: { value: 0 }, uLit: { value: 1 }, uPop: { value: new T.Vector3(0, 1, 1) }, uHf: { value: new T.Vector3(1, 1, 0) }, uBo: { value: new T.Vector4(0, 0, 1, 0) } });
// Ein Werkstoff für alle Baustellen: die Werte kommen je Bauwerk aus mesh.userData.bu
const FERTIG = bauU(),
  jeBau = (k) => uniform(FERTIG[k].value).onObjectUpdate(({ object }) => (object?.userData.bu || FERTIG)[k].value),
  [uT, uLit, uPop, uHf, uBo] = ['uT', 'uLit', 'uPop', 'uHf', 'uBo'].map(jeBau);
const fall = /*@__PURE__*/ Fn(
  ([x]) => {
    const q = x.sub(0.6).mul(2.5).toConst();
    return select(x.lessThan(0.6), x.mul(x).mul(2.778).oneMinus(), q.mul(0.34).mul(q.oneMinus()));
  },
  { x: 'float', return: 'float' },
);
const back = /*@__PURE__*/ Fn(
  ([x]) => {
    const t = x.sub(1).toConst();
    return t.mul(2.7).mul(t).mul(t).add(1).add(t.mul(1.7).mul(t));
  },
  { x: 'float', return: 'float' },
);
const bauP = /*@__PURE__*/ Fn(
  ([P, piv, rd, aS]) => {
    const res = P.toVar();
    If(uPop.z.lessThan(1), () => {
      const t = uPop.z.mul(1.75).sub(piv.y.sub(uPop.x).div(uPop.y).clamp().mul(0.62)).sub(rd.mul(0.13)).clamp().toConst();
      const t1 = t.sub(1).toConst();
      const e = float(select(t.lessThanEqual(0), 0, t1.mul(2.2).mul(t1).mul(t1).add(1).add(t1.mul(1.2).mul(t1)))).toConst();
      res.assign(piv.add(vec3(0, t.oneMinus().mul(0.5), 0)).add(P.sub(piv).mul(e)));
    }).ElseIf(aS.y.greaterThanEqual(1), () => {
      const ty = floor(aS.y.div(4096)).toConst();
      const du = aS.y.sub(ty.mul(4096)).mul(0.01).toConst();
      const x = uT.sub(aS.x.mul(0.004)).add(20).div(du).toVar();
      const o = float(select(aS.z.greaterThan(0), uT.sub(aS.z.mul(0.004)).add(20).div(0.8), -1)).toConst();
      If(x.lessThanEqual(0).or(o.greaterThanEqual(1)), () => {
        res.assign(piv);
      }).Else(() => {
        x.assign(min(x, 1));
        const r = P.sub(piv).toVar();
        const v = vec3(0).toVar();
        const i = x.oneMinus().toConst();
        const s = smoothstep(0, 0.2, x).toConst();
        const st = floor(aS.w.div(4096)).toConst();
        const am = aS.w.sub(st.mul(4096)).mul(0.01).toConst();
        const l = piv.xz.sub(uBo.xy).toVar();
        const k = vec2(0).toVar();
        l.assign(vec2(l.x.mul(uBo.z).sub(l.y.mul(uBo.w)), l.x.mul(uBo.w).add(l.y.mul(uBo.z))));
        If(uHf.x.lessThan(0), () => {
          k.assign(normalize(l.add(0.0001)));
        }).Else(() => {
          k.assign(select(abs(l.x).sub(uHf.x).greaterThan(abs(l.y).sub(uHf.y)), vec2(select(l.x.lessThan(0), -1, 1), 0), vec2(0, select(l.y.lessThan(0), -1, 1))));
        });
        const n = vec3(k.x.mul(uBo.z).add(k.y.mul(uBo.w)), 0, k.y.mul(uBo.z).sub(k.x.mul(uBo.w))).toConst();
        If(ty.lessThan(1.5), () => {
          const a = rd.sub(0.5).mul(3).mul(i).toConst();
          r.assign(vec3(r.x.mul(cos(a)).add(r.z.mul(sin(a))), r.y, r.z.mul(cos(a)).sub(r.x.mul(sin(a)))).mul(s));
          v.y.assign(fall(x).mul(0.8));
          // Stein fällt an seinen Platz
        })
          .ElseIf(ty.lessThan(2.5), () => {
            If(r.y.greaterThan(0), () => {
              r.y.mulAssign(x.mul(2).sub(1));
            });
            // Fläche wächst nach oben
          })
          .ElseIf(ty.lessThan(3.5), () => {
            const h = abs(r.y).toConst();
            const a = i
              .mul(1.4)
              .mul(i)
              .sub(sin(x.mul(6.283)).mul(0.2).mul(i))
              .toConst();
            const d = dot(r, n).toConst();
            r.y.addAssign(h);
            v.assign(
              r
                .sub(d.mul(n))
                .sub(vec3(0, r.y, 0))
                .add(n.mul(d.mul(cos(a)).add(r.y.mul(sin(a)))))
                .add(vec3(0, r.y.mul(cos(a)).sub(d.mul(sin(a))), 0))
                .mul(s)
                .sub(vec3(0, h, 0))
                .sub(r),
            );
            // Pfosten kippt hoch
          })
          .ElseIf(ty.lessThan(4.5), () => {
            r.y.addAssign(dot(r.xz, vec2(n.z.negate(), n.x)).mul(rd.sub(0.5)).mul(0.7).mul(i));
            r.mulAssign(s);
            v.y.assign(fall(x).mul(1.5));
            // Balken schwebt ein
          })
          .ElseIf(ty.lessThan(5.5), () => {
            v.assign(n.mul(i.mul(0.85).mul(i).sub(x.mul(0.3).mul(i))).add(vec3(0, i.mul(0.18), 0)));
            r.mulAssign(s);
            // von außen angesetzt
          })
          .ElseIf(ty.lessThan(6.5), () => {
            r.mulAssign(back(x));
            v.y.assign(i.mul(0.25));
          })
          .ElseIf(ty.lessThan(7.5), () => {
            v.assign(
              n
                .mul(0.5)
                .mul(i)
                .mul(i)
                .add(vec3(0, fall(x).mul(0.55), 0)),
            );
            r.mulAssign(s);
            // Ziegel
          })
          .ElseIf(ty.lessThan(8.5), () => {
            const a = vec3(uBo.z, 0, uBo.w.negate()).toConst();
            const w = uT.mul(1.7).toConst();
            const c = cos(w).toConst();
            const q = sin(w).toConst();
            r.assign(
              r
                .mul(c)
                .add(cross(a, r).mul(q))
                .add(a.mul(dot(a, r)).mul(c.oneMinus()))
                .mul(back(x)),
            );
            // Tretrad
          })
          .Else(() => {
            const u = fract(uT.mul(0.29).add(0.02)).toConst();
            const h = am.mul(smoothstep(0.06, 0.62, u)).toConst();
            If(ty.lessThan(9.5), () => {
              v.y.assign(h);
              r.mulAssign(s.mul(smoothstep(0.8, 0.86, u).oneMinus()).mul(smoothstep(0, 0.05, u)));
            }).ElseIf(r.y.lessThan(0), () => {
              v.y.assign(h.mul(smoothstep(0.86, 1, u).oneMinus()));
            });
          });
        // Last am Haken, Seil
        If(o.greaterThan(0), () => {
          If(st.lessThan(0.5), () => {
            r.mulAssign(o.oneMinus());
          })
            .ElseIf(st.lessThan(1.5), () => {
              v.addAssign(n.mul(o.mul(0.9)).sub(vec3(0, piv.y.sub(uHf.z).sub(0.15).mul(o).mul(o), 0)));
              const a = o.mul(o).mul(rd.sub(0.5)).mul(2.4).toConst();
              r.assign(vec3(r.x.mul(cos(a)).sub(r.y.mul(sin(a))), r.y.mul(cos(a)).add(r.x.mul(sin(a))), r.z).mul(smoothstep(0.72, 1, o).oneMinus()));
            })
            .ElseIf(st.lessThan(2.5), () => {
              v.y.addAssign(o.mul(2).mul(o));
              r.mulAssign(o.mul(o).oneMinus());
            })
            .Else(() => {
              v.xz.subAssign(piv.xz.sub(uBo.xy).mul(0.75).mul(o));
              v.y.addAssign(o.mul(1.2).add(o.mul(3.2).mul(o.oneMinus())));
              r.mulAssign(o.mul(o).oneMinus());
            });
        });
        res.assign(piv.add(v).add(r));
      });
    });
    return res;
  },
  { P: 'vec3', piv: 'vec3', rd: 'float', aS: 'vec4', return: 'vec3' },
);

// ---------- Sonne ----------
// Schatten mit weichem Rand: 3 mal 3 Bildpunkte der Karte, jeder von der Grafikkarte weich gemischt.
// Die Gewichte teilen sich je Richtung in zwei Paare, darum reichen 4 Abfragen statt 9
const schatten = Fn(({ depthTexture, shadowCoord, shadow }) => {
  const N = reference('mapSize', 'vec2', shadow).setGroup(renderGroup),
    p = shadowCoord.xy.mul(N).add(0.5).toConst(),
    f = fract(p).toConst(),
    b = floor(p).sub(0.5).toConst(),
    w0 = f.oneMinus().add(1).toConst(),
    w1 = f.add(1).toConst(),
    u0 = float(1).div(w0).sub(1).toConst(),
    u1 = f.div(w1).add(1).toConst(),
    q = (x, y) => texture(depthTexture, b.add(vec2(x, y)).div(N)).compare(shadowCoord.z);
  return q(u0.x, u0.y)
    .mul(w0.x.mul(w0.y))
    .add(q(u1.x, u0.y).mul(w1.x.mul(w0.y)))
    .add(q(u0.x, u1.y).mul(w0.x.mul(w1.y)))
    .add(q(u1.x, u1.y).mul(w1.x.mul(w1.y)))
    .div(9);
});
// Wo im Schatten nachgesehen wird: ein Stück entlang der Fläche, wie sie gebaut ist. three nimmt sonst die
// gekippte Normale der weichen Kanten, dann blitzt unter Traufen und Simsen die Sonne durch
const versatz = uniform(0).setGroup(renderGroup);
class Schatten extends T.ShadowNode {
  setupShadowPosition({ material: m }) {
    shadowPositionWorld.assign((m.receivedShadowPositionNode || positionWorld).add((m.flaeche || normalWorldGeometry).mul(versatz)));
  }
}
// Sonne fällt in weichen Inseln durch die Wolken, zum Waldrand hin wird es dunkler
export function sonne(l) {
  const c = new T.Color(),
    s = l.shadow;
  l.colorNode = uniform(c)
    .setGroup(renderGroup)
    .onRenderUpdate(() => c.copy(l.color).multiplyScalar(l.intensity))
    .mul(pool(positionWorld));
  s.filterNode = schatten;
  versatz.value = s.normalBias;
  Object.defineProperty(s, 'normalBias', { get: () => 0, set: (v) => (versatz.value = v) }); // sky.js stellt ihn wie gewohnt
  s.shadowNode = new Schatten(l);
  s.autoUpdate = false;
  s.needsUpdate = true;
  s.camera.layers.enable(1); // Ebene 1 gibt es nur in der Schattenkarte
}
// Licht wie im alten Bild: Sonne und Himmel voll auf die matte Farbe, dazu nur der Glanz der Sonne.
// Neue Versionen von three ziehen den Glanz von der matten Farbe ab und lassen auch den Himmel glänzen, das macht dunkler und blauer.
// Gilt für alle MeshStandardNodeMaterial im Spiel
class Licht extends T.PhysicalLightingModel {
  start(b) {
    T.LightingModel.prototype.start.call(this, b); // ohne die Tabellen für den Glanz des Himmels
  }
  direct({ lightDirection, lightColor, reflectedLight }) {
    const e = normalView.dot(lightDirection).clamp().mul(lightColor).toVar();
    reflectedLight.directDiffuse.addAssign(e.mul(BRDF_Lambert({ diffuseColor: diffuseContribution })));
    reflectedLight.directSpecular.addAssign(e.mul(BRDF_GGX({ lightDirection, f0: specularColor, f90: specularF90, roughness })));
  }
  indirectRadiance() {}
  indirect({ context: { irradiance, reflectedLight } }) {
    reflectedLight.indirectDiffuse.addAssign(irradiance.mul(BRDF_Lambert({ diffuseColor: diffuseContribution })));
  }
}
T.MeshStandardNodeMaterial.prototype.setupLightingModel = () => new Licht();
// ---------- Werkstoff ----------
// Was die Ecken an die Bildpunkte weitergeben
const vW = varyingProperty('vec3', 'vW'),
  vWN = varyingProperty('vec3', 'vWN'),
  vCen = varyingProperty('vec3', 'vCen'),
  vS = varyingProperty('vec4', 'vS'), // Art, Zufall, Zufall der Instanz, Werkstoff (M in geo.js)
  vQ = varyingProperty('vec2', 'vQ'),
  bvN = property('vec3', 'bvN'), // Normale kippt an weichen Kanten
  gGl = property('vec3', 'gGl'),
  gLit = property('float', 'gLit');
const aP = attribute('aP', 'vec4'),
  aC = attribute('color', 'vec4');
// Fahnen im Werkstoff (REG in geo.js), 256 und 512: Laden links und rechts, schwingt um den Angelpunkt und schließt nachts und bei Sturm.
// 768: feste Teile (Eiszapfen) gibt es nur bei Schnee, Stoff (Blüten) nur in der warmen Zeit
const regung = (t, piv, kd, rd, fahne, n = null) => {
  If(fahne.greaterThan(0.5), () => {
    const d = t.sub(piv).toConst();
    If(fahne.greaterThan(2.5), () => {
      t.assign(piv.add(d.mul(select(kd.lessThan(0.5), uSnow.mul(1.5).sub(rd.mul(0.5)), uSeason.x.add(uSeason.y).add(uSeason.z.mul(step(0.7, rd)))).clamp())));
    }).Else(() => {
      const h = fract(rd.mul(7.31)).toConst(),
        a = pow(fract(rd.mul(3.7)), 3).mul(0.44).add(0.06),
        st = smoothstep(1.35, 1.62, uWind).toConst(),
        zu = max(smoothstep(h.mul(0.8).add(0.3), h.mul(0.8).add(0.5), uNight).mul(step(h, 0.42)), st.mul(step(h, 0.8))),
        w = float(Math.PI)
          .sub(a)
          .mul(zu)
          .add(sin(uTime.mul(3.1).add(rd.mul(50))).mul(0.05).mul(uWind.sub(0.6)).mul(zu.oneMinus()))
          .mul(select(fahne.lessThan(1.5), -1, 1))
          .toConst(),
        c = cos(w).toConst(),
        s = sin(w).toConst();
      t.assign(piv.add(vec3(d.x.mul(c).sub(d.z.mul(s)), d.y, d.x.mul(s).add(d.z.mul(c)))));
      n?.assign(vec3(n.x.mul(c).sub(n.z.mul(s)), n.y, n.x.mul(s).add(n.z.mul(c))));
    });
  });
};
// Lage der Ecke. tief: nur für die Schattenkarte
const lage = ({ bau, leaf, decid, bloom }, tief) =>
  Fn((b) => {
    const inst = b.object.isInstancedMesh === true,
      DECID = float(decid),
      BLOOM = float(bloom),
      color = aC,
      position = positionGeometry,
      t = position.toVar();
    const kw = aP.w.mul(8).toConst();
    const kd = floor(kw).toVar();
    const rd = fract(kw).div(0.98).toVar();
    const piv = position.add(aP.xyz.mul(16)).toConst();
    const soft = kd.greaterThan(6.5).toConst();
    const rip = kd.greaterThan(4.5).and(kd.lessThan(5.5)).toConst();
    const swi = kd.greaterThan(5.5).and(soft.not()).toConst();
    If(kd.greaterThan(4.5), () => {
      kd.assign(2);
    });
    const wt = rd.toConst();
    const mk = abs(color.a).sub(1).toConst();
    const fahne = leaf ? null : select(kd.equal(1).or(mk.greaterThan(1023.5)), 0, floor(mk.div(256))).toConst();
    const nr = normalGeometry.toVar();
    if (fahne) regung(t, piv, kd, rd, fahne, nr);

    // Instanz: Lage und Zufall
    const MI = inst ? referenceAttribute('instanceMatrix', 'mat4') : null,
      o = inst ? MI.element(3).xyz.toConst() : null,
      ir = inst ? fract(o.x.mul(3.17).add(o.z.mul(1.73))).toConst() : float(0),
      MM = inst ? modelWorldMatrix.mul(MI) : modelWorldMatrix;
    if (leaf && inst) {
      // rd = 0 ist der Kern der Krone: er bleibt immer und wächst nicht mit
      const lk = tief ? float(0.18).toConst() : fern(o);
      If(kd.greaterThan(2.5).and(kd.lessThan(3.5)).or(soft).and(rd.greaterThan(0.001)), () => {
        t.assign(
          piv.add(
            t
              .sub(piv)
              .mul(pow(lk, -0.44))
              .mul(lk.sub(rd.mul(0.999)).mul(12).add(step(0.999, lk)).clamp()),
          ),
        );
      });
    }
    if (tief) {
      if (bau) t.assign(bauP(t, piv, rd, b.geometry.hasAttribute('aS') ? attribute('aS', 'vec4') : vec4(0)));
      if (leaf && inst)
        If(
          kd
            .greaterThan(2.5)
            .and(kd.lessThan(3.5))
            .and(color.r.greaterThan(color.g.mul(1.02)).or(ir.greaterThan(0.84).and(uSeason.w.greaterThan(decid ? 0.5 : 2)))),
          () => {
            t.assign(piv);
          },
        );
      return inst ? MI.mul(vec4(t, 1)).xyz : t;
    }
    if (inst) rd.assign(fract(rd.add(ir)));
    if (bau) t.assign(bauP(t, piv, rd, b.geometry.hasAttribute('aS') ? attribute('aS', 'vec4') : vec4(0)));
    const w0 = MM.mul(vec4(t, 1)).xyz.toConst(),
      wn = normalize(mat3(MM).mul(nr)).toVar();
    If(soft, () => {
      t.addAssign(
        vec3(sin(uTime.mul(2.6).add(w0.x.mul(2)).add(w0.y.mul(1.7))), sin(uTime.mul(3.3).add(w0.x.mul(3))).mul(0.25), cos(uTime.mul(2.2).add(w0.z.mul(2.4)).add(w0.y)))
          .mul(0.055)
          .mul(uWind),
      );
    })
      .ElseIf(swi, () => {
        t.addAssign(
          vec3(0.8, 0, 0.6)
            .mul(sin(uTime.mul(1.7).add(piv.x).add(piv.z)))
            .mul(0.15)
            .mul(wt)
            .mul(uWind),
        );
      })
      .ElseIf(kd.greaterThan(1.5).and(kd.lessThan(2.5)), () => {
        const pw = MM.mul(vec4(piv, 1)).xyz.toConst();
        const fd = w0.sub(pw).toConst();
        const fl = length(fd).toConst();
        const f0 = pw.x.mul(0.9).add(pw.z.mul(1.1)).toConst();
        const ph = fl.mul(4.6).sub(uTime.mul(5.4)).add(f0).toConst();
        const fa = min(0.35, select(rip, wt.mul(0.3), fl.mul(0.24)).mul(uWind))
          .mul(
            sin(uTime.mul(0.7).add(f0.mul(0.6)))
              .mul(0.28)
              .add(0.72),
          )
          .toConst();
        const fn = normalize(vec3(wn.x, wn.y.mul(0.3), wn.z).add(vec3(0.0001, 0, 0))).toVar();
        fn.mulAssign(select(dot(fn, vec3(0.73, 0.05, 0.68)).lessThan(0), -1, 1));
        const dp = fn
          .mul(fa)
          .mul(
            sin(ph)
              .mul(0.74)
              .add(sin(ph.mul(1.7).sub(uTime.mul(1.3)).add(1)).mul(0.26)),
          )
          .add(vec3(0, fa.mul(0.16).mul(sin(ph.mul(0.6).add(0.8))), 0))
          .toConst();
        t.addAssign(transpose(mat3(modelWorldMatrix)).mul(dp));
        wn.assign(
          normalize(
            fn.sub(
              fd
                .div(max(fl, 0.01))
                .mul(fa)
                .mul(
                  cos(ph)
                    .mul(3.4)
                    .add(cos(ph.mul(1.7).sub(uTime.mul(1.3)).add(1)).mul(2)),
                )
                .mul(0.8),
            ),
          ),
        );
      });

    If(kd.greaterThan(2.5).and(kd.lessThan(3.5)), () => {
      if (inst) {
        If(color.r.greaterThan(color.g.mul(1.02)), () => {
          t.assign(piv.add(t.sub(piv).mul(select(color.b.lessThan(0.18), uSeason.y.add(uSeason.z), uSeason.x.mul(ir.mul(0.3).oneMinus()).add(uSeason.y.mul(BLOOM.oneMinus()))).clamp())));
        }).ElseIf(ir.greaterThan(0.84), () => {
          t.assign(piv.add(t.sub(piv).mul(uSeason.w.mul(DECID).oneMinus())));
        });
      } else {
        If(rd.lessThan(uSeason.w.mul(DECID).mul(0.93)), () => {
          t.assign(piv);
        });
      }
      const g = sin(uTime.mul(0.9).add(w0.x.mul(0.12)).add(w0.z.mul(0.1)))
        .mul(0.5)
        .add(0.5)
        .toConst();
      t.addAssign(
        vec3(sin(uTime.mul(2.3).add(rd.mul(40)).add(w0.x)), sin(uTime.mul(1.9).add(rd.mul(70))), cos(uTime.mul(2.1).add(rd.mul(50)).add(w0.z)))
          .mul(0.035)
          .add(vec3(0.05, 0, 0.03).mul(g))
          .mul(uWind),
      );
    });
    If(kd.greaterThan(3.5), () => {
      const z = uTime.mul(7).add(rd.mul(30)).toConst();
      t.x.addAssign(sin(z).mul(0.05));
      t.y.addAssign(
        t.y
          .sub(piv.y)
          .add(0.2)
          .mul(sin(z.mul(1.3)).mul(0.35)),
      );
    });

    const vi = int(vertexIndex.bitAnd(3)).toConst();
    const e = vec2(select(vi.equal(1).or(vi.equal(2)), 1, 0), select(vi.greaterThan(1), 1, 0)).toConst();

    vQ.assign(select(color.a.lessThan(0), e.yx, e));
    vW.assign(w0);
    vWN.assign(wn);
    vCen.assign(inst ? piv : modelWorldMatrix.mul(vec4(piv, 1)).xyz);
    vS.assign(vec4(kd, rd, ir, fahne ? mk.sub(fahne.mul(256)) : mk));
    return inst ? MI.mul(vec4(t, 1)).xyz : t;
  })();
// Laubanteil einer Instanz am Ort o
const fern = Fn(
  ([o]) => {
    const wz = step(61, length(o.xz)).toConst();
    return clamp(pow(uLeaf.x.mul(wz.mul(select(uLeaf.x.greaterThan(70), 0.55, 0.76)).oneMinus()).div(max(distance(o, uEye), 1)), 1.35), uLeaf.y.mul(wz.mul(0.87).oneMinus()), 1).toConst();
  },
  { o: 'vec3', return: 'float' },
);
// Werkstoffe (vM, siehe M in geo.js). vQ läuft auf jedem Viereck von 0 bis 1, die Ableitungen geben daraus Meter.
const farbe = ({ leaf, decid }) =>
  Fn(() => {
    const DECID = float(decid),
      vK = vS.x,
      vR = vS.y,
      vT = vS.z,
      vM = vS.w,
      { uHt } = U,
      dc = varying(aC.rgb, 'vC').toVar();
    const wp = vec2(vW.x.mul(0.9).add(vW.z.mul(1.1)), vW.y.mul(1.2)).toConst();
    const n1 = fb(select(abs(vWN.y).greaterThan(0.7), vW.xz.mul(1.7), wp.mul(1.25))).toConst();
    bvN.assign(vec3(0));
    gGl.assign(vec3(-1));
    gLit.assign(1);
    const dX = dFdx(vW).toConst();
    const dY = dFdy(vW).toConst();
    const qX = dFdx(vQ).toConst();
    const qY = dFdy(vQ).toConst();
    let teil = If(vK.lessThan(0.5).and(vM.greaterThan(0.5)), () => {
      const nn = cross(dX, dY).toConst();
      const r1 = cross(dY, nn).toConst();
      const r2 = cross(nn, dX).toConst();
      const de = float(1)
        .div(max(dot(nn, nn), 1e-20))
        .toConst();
      const gu = qX.x.mul(r1).add(qY.x.mul(r2)).mul(de).toConst();
      const gv = qX.y.mul(r1).add(qY.y.mul(r2)).mul(de).toConst();
      const lu = float(1)
        .div(max(length(gu), 0.0001))
        .toConst();
      const lv = float(1)
        .div(max(length(gv), 0.0001))
        .toConst();
      const px = max(length(dX), length(dY)).toConst();
      If(vM.lessThan(3.5).or(vM.greaterThan(4.5).and(vM.lessThan(31.5))), () => {
        // weiche Kante: Normale kippt am Rand nach außen, die Kante ist heller gemalt
        const R = min(select(vM.lessThan(1.5), 0.016, select(vM.lessThan(2.5), 0.05, select(vM.lessThan(3.5), 0.024, 0.022))), min(lu, lv).mul(0.32)).toConst();
        const fa = smoothstep(R.mul(0.7), R.mul(2.6), px).oneMinus().toConst();
        const dd = min(vQ, vQ.oneMinus()).mul(vec2(lu, lv)).toConst();
        const ee = smoothstep(vec2(0), vec2(R), dd).oneMinus().mul(fa).toConst();
        bvN.assign(
          gu
            .mul(lu)
            .mul(select(vQ.x.lessThan(0.5), -1, 1))
            .mul(ee.x)
            .add(
              gv
                .mul(lv)
                .mul(select(vQ.y.lessThan(0.5), -1, 1))
                .mul(ee.y),
            )
            .mul(0.8),
        );
        dc.mulAssign(
          max(ee.x, ee.y)
            .mul(select(vM.lessThan(2.5).and(vM.greaterThan(1.5)), 0.2, 0.13))
            .add(1),
        );
      });
      const art = If(vM.greaterThan(1.5).and(vM.lessThan(2.5)), () => {
        const n2 = vn(wp.mul(4.3).add(vR.mul(31))).toConst();
        dc.mulAssign(mix(vec3(1.07, 1, 0.88), vec3(0.9, 0.98, 1.06), n2).mul(vW.y.sub(vCen.y).mul(2.4).add(0.5).clamp().mul(0.16).add(0.93)));
      })
        .ElseIf(vM.greaterThan(2.5).and(vM.lessThan(3.5)), () => {
          const lq = select(lu.greaterThan(lv), vec2(vQ.x.mul(lu), vQ.y.mul(lv)), vec2(vQ.y.mul(lv), vQ.x.mul(lu))).toConst();
          const gr = vn(vec2(lq.x.mul(2.2).add(vR.mul(77)), lq.y.mul(46)))
            .mul(0.65)
            .add(vn(vec2(lq.x.mul(7).add(vR.mul(31)), lq.y.mul(110))).mul(0.35))
            .toConst();
          dc.mulAssign(
            gr
              .sub(0.5)
              .mul(0.62)
              .mul(smoothstep(0.006, 0.035, px).oneMinus())
              .add(1),
          );
        })
        .ElseIf(vM.greaterThan(3.5).and(vM.lessThan(4.5)), () => {
          // Putz: breite Pinselflächen, unten dunkler und wärmer
          // Jedes Haus hat eigene Pinselrichtung, Flecken, Regenfahnen und Alter
          const hs = floor(vR.mul(256).add(0.02)).div(256).toConst();
          const h2 = fract(hs.mul(7.7)).toConst();
          const h3 = fract(hs.mul(13.3)).toConst();
          const an = h2.sub(0.5).mul(1.6).toConst();
          const wq = wp.add(hs.mul(61)).toConst();
          const bq = mat2(cos(an), sin(an), sin(an).negate(), cos(an)).mul(wq).toConst();
          const n2 = vn(wq.mul(vec2(1.1, 0.75)).mul(h3.mul(0.8).add(0.65))).toConst();
          const n3 = vn(bq.mul(vec2(5, 2.2))).toConst();
          const h = vW.y.sub(uHt.sample(wuv(vW.xz)).level(0).r).toConst();
          dc.mulAssign(mix(vec3(0.84, 0.83, 0.8), vec3(1.07, 1.05, 1.02), smoothstep(0.2, 0.8, n2.mul(0.7).add(n3.mul(0.3)))));
          dc.mulAssign(mix(vec3(1), mix(vec3(1.1, 1, 0.86), vec3(0.92, 1, 1.06), h2), smoothstep(0.45, 0.75, vn(wq.mul(0.42).add(8))).mul(0.55)));
          dc.mulAssign(
            h3
              .mul(0.17)
              .add(0.05)
              .mul(smoothstep(0.55, 0.9, vn(vec2(wq.x.mul(3.6), wq.y.mul(0.22)))))
              .mul(smoothstep(0.3, 0.7, vn(wq.mul(0.5).add(2))))
              .oneMinus(),
          );
          dc.assign(mix(dc, vec3(dot(dc, vec3(0.3, 0.6, 0.1))).mul(vec3(1.12, 1.06, 0.94)), smoothstep(1.5, 8, h).mul(0.28).mul(h2)));
          dc.mulAssign(mix(vec3(0.74, 0.7, 0.6), vec3(1), smoothstep(-0.1, 1.5, h.add(n3.mul(0.7)).sub(0.2))));
        })
        .ElseIf(vM.greaterThan(5.5).and(vM.lessThan(8.5)).and(lu.greaterThan(0.14)).and(lv.greaterThan(0.14)), () => {
          // Dachziegel: rundes oder spitzes Ende, Pfanne mit Welle
          const t = vec2(vQ.x.sub(0.5).mul(lu), vQ.y.mul(lv)).toConst();
          const fa = smoothstep(0.02, 0.07, px).oneMinus().toConst();
          const R = lu.mul(0.5).toConst();
          If(vM.lessThan(7.5), () => {
            const d = float(
              select(vM.lessThan(6.5), select(t.y.lessThan(R.mul(0.8)), length(vec2(t.x, t.y.sub(R.mul(0.8)).mul(1.25))).sub(R), -1), abs(t.x).mul(0.8).sub(t.y).sub(R.mul(0.12))),
            ).toConst();
            dc.mulAssign(smoothstep(px.negate().mul(0.6), px.mul(0.6).add(0.004), d).mul(0.62).mul(fa).oneMinus());
          }).Else(() => {
            const x = vQ.x.sub(0.5).mul(2).toConst();
            bvN.addAssign(gu.mul(lu).mul(x).mul(x).mul(x).mul(1.1).mul(fa));
            dc.mulAssign(smoothstep(0.62, 1, abs(x)).mul(0.42).sub(0.08).mul(fa).oneMinus());
          });
        });
      // Bäume brauchen keine Hausmuster und kein Kirchenglas
      if (!leaf)
        art.ElseIf(vM.greaterThan(31.5).and(vM.lessThan(99.5)), () => {
          dc.assign(muster(floor(vM.add(0.5)), dc, floor(vR.mul(256).add(0.02)).div(256), lu, lv, px, vW, vWN, vCen));
        });
    }).ElseIf(vK.greaterThan(0.5).and(vK.lessThan(1.5)).and(vM.greaterThan(19.5)).and(vM.lessThan(22.5)), () => {
      // Bleiglas: Scheiben mit eigener Farbe, dazwischen dunkle Ruten. Der Angelpunkt ist die Fenstermitte.
      const tq = normalize(vec3(vWN.z, 0, vWN.x.negate()).add(0.00001)).toConst();
      const q = vec2(dot(vW.sub(vCen), tq), vW.y.sub(vCen.y)).toConst();
      const c = select(vM.lessThan(20.5), vec2(q.x.div(0.17).add(q.y.div(0.25)), q.x.div(0.17).sub(q.y.div(0.25))).add(0.5), q.div(vec2(0.15, 0.2)).add(0.5)).toVar();
      const fw = fwidth(c).toConst();
      const d = float(0.5)
        .sub(abs(fract(c).sub(0.5)))
        .toConst();
      const ln = smoothstep(vec2(0.065), vec2(0.065).add(fw), d).oneMinus().toConst();
      const w = max(ln.x, ln.y).toVar();
      const av = smoothstep(0.35, 0.9, max(fw.x, fw.y)).toVar();
      If(vM.greaterThan(21.5), () => {
        w.assign(0);
        av.assign(1);
      });
      const ce = h21(
        floor(c)
          .add(floor(vR.mul(50)))
          .add(3),
      ).toConst();
      w.assign(mix(w, step(vM, 21.5).mul(0.24), av));
      dc.assign(mix(mix(dc.mul(0.75), vec3(0.16, 0.27, 0.28), ce.mul(ce).mul(0.8)), vec3(0.022, 0.02, 0.019), w));
      gLit.assign(
        w
          .mul(0.93)
          .oneMinus()
          .mul(mix(ce.mul(0.6).add(0.62), 0.95, av)),
      );
      // in manchen Fenstern hängen Vorhänge
      const vh = fract(vR.mul(37.3)).toConst();
      If(vh.lessThan(0.34), () => {
        const x = abs(vQ.x.sub(0.5)).mul(2).toConst();
        const y = vQ.y.toConst();
        const s = float(select(vh.lessThan(0.12), step(y, 0.42), smoothstep(0, 0.03, x.sub(0.42).sub(y.oneMinus().mul(0.38).mul(y.oneMinus())).add(y.mul(0.12))))).toVar();
        dc.assign(mix(dc, mix(vec3(0.5, 0.46, 0.38), vec3(0.36, 0.15, 0.11), step(0.24, vh)).mul(sin(vQ.x.mul(60)).mul(0.25).add(0.75)), s.mul(w.oneMinus()).mul(0.8)));
        gLit.mulAssign(s.mul(0.45).oneMinus());
      });
    });
    if (!leaf)
      teil = teil.ElseIf(vK.greaterThan(0.5).and(vK.lessThan(1.5)).and(vM.greaterThan(99.5)).and(vM.lessThan(1023.5)), () => {
        const tq = normalize(vec3(vWN.z, 0, vWN.x.negate()).add(0.00001)).toConst();
        const kg = kglas(floor(vM.add(0.5)), vec2(dot(vW.sub(vCen), tq), vW.y.sub(vCen.y)), max(length(dX), length(dY))).toConst();
        gLit.assign(kg.w);
        gGl.assign(kg.xyz);
        dc.assign(kg.xyz);
      });
    teil.ElseIf(vM.greaterThan(1023.5), () => {
      // Gestickte Wappen: Zeichen (3 bit), Zeile (3 bit), Spalte (4 bit)
      const code = vM.sub(1024).toConst();
      const em = floor(code.div(128)).toConst();
      const rw = floor(mod(code, 128).div(16)).toConst();
      const cl = mod(code, 16).toConst();
      const u = vec2(cl, rw).add(vQ).div(vec2(8, 4)).toVar();
      const p = u.sub(vec2(0.5, 0.5)).mul(vec2(1, 1)).mul(2).toVar();
      If(em.greaterThan(3.5), () => {
        u.assign(u.yx);
        p.assign(p.yx);
      });
      const e2 = mod(em, 4).toConst();
      const a = atan(p.x, p.y).toConst();
      const r = length(p.mul(vec2(1, 0.92))).toConst();
      const w = fwidth(p.x).add(fwidth(p.y)).add(0.02).toVar();
      const k = float(0).toVar();
      const bd = abs(p).oneMinus().toConst();
      const b = min(bd.x, bd.y).toConst();
      k.assign(smoothstep(0.035, w.add(0.035), abs(b.sub(0.13))).oneMinus());
      k.assign(
        max(
          k,
          smoothstep(0, w, b.sub(0.06))
            .oneMinus()
            .mul(step(0.5, fract(select(bd.x.lessThan(bd.y), p.y, p.x).mul(5)))),
        ),
      );
      const s = float(0).toVar();
      If(e2.lessThan(0.5), () => {
        s.assign(max(r.sub(cos(a.mul(5)).mul(0.38).add(0.62).mul(0.5)), r.sub(0.11).negate()));
      })
        .ElseIf(e2.lessThan(1.5), () => {
          s.assign(min(max(abs(p.x).sub(0.09), abs(p.y).sub(0.58)), max(abs(p.y.sub(0.12)).sub(0.09), abs(p.x).sub(0.46))));
        })
        .ElseIf(e2.lessThan(2.5), () => {
          const t = abs(p.x)
            .sub(
              abs(sin(p.y.add(0.6).mul(5.2)))
                .mul(0.34)
                .mul(smoothstep(0.1, 0.75, p.y.add(0.05)).oneMinus()),
            )
            .toConst();
          s.assign(
            min(
              max(t.mul(0.6), abs(p.y).sub(0.62)),
              abs(p.x)
                .sub(0.035)
                .add(step(0.62, abs(p.y))),
            ),
          );
        })
        .Else(() => {
          s.assign(min(abs(abs(p.x).add(abs(p.y).mul(0.8)).sub(0.5)).sub(0.07), abs(p.x).add(abs(p.y)).sub(0.17)));
        });
      k.assign(max(k, smoothstep(0, w, s).oneMinus()));
      const gd = select(dot(dc, vec3(0.3, 0.6, 0.1)).greaterThan(0.42), vec3(0.38, 0.07, 0.05), vec3(0.86, 0.68, 0.34)).toConst();
      dc.assign(mix(dc, gd, k.mul(0.92)));
    });
    If(vK.lessThan(0.5).or(vK.greaterThan(1.5).and(vK.lessThan(2.5))), () => {
      dc.mulAssign(n1.mul(0.28).add(0.86));
      const gh = vW.y.sub(uHt.sample(wuv(vW.xz)).level(0).r).toConst();
      const mo = smoothstep(0, 0.75, gh.add(n1.mul(0.5)).sub(0.25))
        .oneMinus()
        .mul(inW(vW.xz))
        .toConst();
      dc.assign(mix(dc, dc.mul(vec3(0.62, 0.66, 0.42)), mo.mul(0.75)));
      dc.mulAssign(uWet.mul(0.32).oneMinus());
    });
    If(vK.greaterThan(2.5).and(vK.lessThan(3.5)), () => {
      const c = dc.toVar();
      const gr = step(c.r, c.g.mul(1.02)).toConst();
      const tw = float(select(vT.greaterThan(0), fract(vT.mul(7.3)), 0.45)).toConst();
      const tq = fract(vT.mul(5.1)).toConst();
      c.mulAssign(mix(vec3(1), mix(vec3(0.8, 0.94, 1.16), vec3(1.2, 1.04, 0.78), tw.mul(0.75).add(n1.mul(0.9)).sub(0.3).clamp()), gr));
      const l = dot(c, vec3(0.3, 0.6, 0.1)).toConst();
      const au = mix(vec3(0.66, 0.345, 0.078), vec3(0.7, 0.255, 0.04), smoothstep(0.15, 0.6, tq.add(n1.mul(0.5)).sub(0.25))).toVar();
      au.assign(mix(au, vec3(0.5, 0.105, 0.035), smoothstep(0.72, 0.95, tq.add(n1.mul(0.4)).sub(0.2))));
      au.mulAssign(mix(vec3(0.62, 0.36, 0.42), vec3(1.12, 1.12, 1.05), smoothstep(0.02, 0.22, l)).mul(l.mul(3.3).add(0.16)));
      const wi = mix(vec3(0.62, 0.33, 0.12), vec3(0.56, 0.21, 0.1), tq)
        .mul(mix(vec3(0.55, 0.5, 0.62), vec3(1), smoothstep(0.02, 0.2, l)))
        .mul(l.mul(2.6).add(0.2))
        .toConst();
      c.assign(mix(c, au, uSeason.z.mul(gr).mul(DECID)));
      c.assign(mix(c, wi, uSeason.w.mul(gr).mul(DECID)));
      c.assign(mix(c, c.mul(vec3(1.12, 1.24, 0.84)).add(vec3(0.012, 0.02, 0)), uSeason.x.mul(gr).mul(DECID)));
      dc.assign(c);
    });
    const sn = float(
      select(
        vK.greaterThan(0.5).and(vK.lessThan(1.5)).or(vK.greaterThan(3.5)),
        0,
        select(
          vK.greaterThan(2.5).and(vK.lessThan(3.5)).and(vT.greaterThan(0)),
          clamp(
            smoothstep(select(DECID.greaterThan(0.5), 0.1, 0.5), select(DECID.greaterThan(0.5), 0.72, 1.05), vWN.y.add(vR.sub(0.5).mul(0.5)).add(n1.sub(0.5).mul(0.7)))
              .mul(uSnow)
              .mul(1.1),
            0,
            0.96,
          ),
          snowAt(vW.xz, vWN.y.sub(select(vK.greaterThan(2.5), 0.12, 0))),
        ),
      ),
    ).toConst();
    dc.assign(mix(dc, vec3(0.8, 0.86, 0.95), sn));

    return vec4(dc, 1);
  })();
const leuchten = ({ bau }) =>
  Fn(() => {
    const vK = vS.x,
      vR = vS.y,
      { uHt } = U,
      dc = diffuseColor.rgb;
    const te = vec3(0).toVar();
    If(vK.greaterThan(0.5).and(vK.lessThan(1.5)), () => {
      const on = step(vR, 0.86)
        .mul(smoothstep(vR.mul(0.35), vR.mul(0.35).add(0.3), uNight))
        .toConst();
      const fl = sin(uTime.mul(vR.mul(5).add(3)).add(vR.mul(60)))
        .mul(0.12)
        .add(0.88)
        .toConst();
      te.addAssign(
        select(
          gGl.x.lessThan(0),
          vec3(2.6, 1.25, 0.38)
            .mul(on)
            .mul(fl)
            .mul(gLit)
            .mul(bau ? uLit : 1),
          gGl.mul(
            uNight
              .mul(
                sin(uTime.mul(2.3).add(vR.mul(40)))
                  .mul(0.25)
                  .add(1.55),
              )
              .add(0.42),
          ),
        ),
      );
    });
    If(vK.greaterThan(3.5), () => {
      te.addAssign(dc.mul(uNight.mul(2).add(2)));
    });
    te.addAssign(
      dc
        .mul(lampL(vW.xz.add(vWN.xz.mul(0.8))))
        .mul(0.55)
        .mul(smoothstep(0.5, 5, vW.y.sub(uHt.sample(wuv(vW.xz)).level(0).r)).oneMinus()),
    );
    If(vK.greaterThan(2.5).and(vK.lessThan(3.5)), () => {
      te.addAssign(dc.mul(vec3(0.1, 0.11, 0.04)).mul(uNight.oneMinus()));
    });

    return te;
  })();
// Rückseiten: Stoff und feste Teile von hinten nicht wie von vorn beleuchten
const normale = Fn(() => {
  const n = normalize(normalize(vWN).add(bvN)).toVar(),
    vK = vS.x;
  If(
    vK
      .greaterThan(1.5)
      .and(vK.lessThan(2.5))
      .and(dot(n, cameraPosition.sub(vW)).lessThan(0))
      .or(vK.lessThan(0.5).and(frontFacing.not())),
    () => {
      n.assign(n.negate());
    },
  );
  return cameraViewMatrix.mul(vec4(n, 0)).xyz;
});
export function pieceMat({ bau = null, decid = 1, leaf = 0, bloom = 0, side = T.DoubleSide } = {}) {
  const o = { bau, decid, leaf, bloom },
    m = new T.MeshStandardNodeMaterial({ roughness: 0.88, metalness: 0, side, shadowSide: T.DoubleSide });
  m.name = (bau ? 'bau' : 'piece') + decid + leaf + bloom;
  m.positionNode = lage(o);
  m.castShadowPositionNode = lage(o, true);
  m.colorNode = farbe(o);
  m.emissiveNode = leuchten(o);
  m.normalNode = normale();
  m.flaeche = normalize(vWN);
  // Kronen werfen auf sich selbst nur weiche, große Schatten
  if (leaf) m.receivedShadowPositionNode = positionWorld.add(vWN.mul(select(vS.x.greaterThan(2.5).and(vS.x.lessThan(3.5)), 0.55, 0)));
  return m;
}
