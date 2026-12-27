// Boden und Wasser in TSL: Wiese, Sand, Fels, Wege, Pflaster, Schnee, Pfützen; See und Meer mit Spiegel, Wellen und Eis.
import * as T from '../vendor/three.webgpu.js';
import {
  Discard,
  Fn,
  If,
  Loop,
  abs,
  asin,
  atan,
  cameraPosition,
  cameraViewMatrix,
  clamp,
  cos,
  diffuseColor,
  dot,
  exp,
  float,
  floor,
  fract,
  fwidth,
  int,
  length,
  max,
  min,
  mix,
  mod,
  normalGeometry,
  normalize,
  positionGeometry,
  positionWorld,
  pow,
  property,
  select,
  sin,
  smoothstep,
  sqrt,
  step,
  varying,
  varyingProperty,
  vec2,
  vec3,
  vec4,
} from '../vendor/three.tsl.js';
import { U, WL, fA, fb, grassC, h21, inW, lampL, seeAt, snowAt, vn, waldAt, wuv } from './shade.js';
const { uTime, uSeason, uSnow, uWet, uNight, uHt, uM1, uM2, uM3, uGr, uNz, uPl: Pl } = U;
// ---------- Pflaster: ein Muster aus Steinen. Liefert Farbe, joint = Farbe der Fuge ----------
const bond = /*@__PURE__*/ Fn(
  ([q, s, v]) => {
    const r = floor(q.y.div(s.y)).toConst();
    const x = q.x
      .div(s.x)
      .add(fract(r.mul(0.5)))
      .add(v.mul(h21(vec2(r, 3)).sub(0.5)))
      .toConst();
    const c = vec2(floor(x), r).toConst();
    const f = vec2(fract(x), fract(q.y.div(s.y))).toConst();
    const e = min(f, f.oneMinus()).mul(s).toConst();
    return vec3(min(e.x, e.y), h21(c.add(0.37)), length(f.sub(0.5).mul(2)));
  },
  { q: 'vec2', s: 'vec2', v: 'float', return: 'vec3' },
);
const pave = /*@__PURE__*/ Fn(
  ([p, t, m3, n, n3, joint, px]) => {
    const pl = m3.b.greaterThan(0.5).toConst();
    const P = select(pl, Pl.element(int(m3.g.mul(31.9))), vec4(0, 0, 1, m3.g.negate().mul(3.14159))).toConst();
    const d = p.sub(P.xy).toVar();
    const c = cos(P.w).toConst();
    const s = sin(P.w).toConst();
    d.assign(vec2(c.mul(d.x).sub(s.mul(d.y)), s.mul(d.x).add(c.mul(d.y))));
    const b = vec3(0).toVar();
    const a1 = vec3(0).toVar();
    const a2 = vec3(0).toVar();
    const g = float(0.016).toVar();
    If(t.lessThan(1.5), () => {
      b.assign(bond(d.add(n3.sub(0.5).mul(0.03)), vec2(0.27, 0.22), 0.5));
      b.x.subAssign(smoothstep(0.9, 1.35, b.z).mul(0.035));
      a1.assign(vec3(0.215, 0.215, 0.225));
      a2.assign(vec3(0.42, 0.4, 0.37));
    })
      .ElseIf(t.lessThan(2.5), () => {
        const q = d.div(0.2).toConst();
        const i = floor(q).toConst();
        const f = q.sub(i).toVar();
        const k = mod(i.x.sub(i.y), 4).toConst();
        const e = vec2(0).toVar();
        const o = i.toVar();
        If(k.lessThan(2), () => {
          If(k.greaterThan(0.5), () => {
            f.x.addAssign(1);
            o.x.subAssign(1);
          });
          e.assign(min(f, vec2(2, 1).sub(f)));
        }).Else(() => {
          If(k.lessThan(2.5), () => {
            f.y.addAssign(1);
            o.y.subAssign(1);
          });
          e.assign(min(f, vec2(1, 2).sub(f)));
        });
        b.assign(vec3(min(e.x, e.y).mul(0.2), h21(o.add(0.7)), select(k.lessThan(2), 0, 1)));
        a1.assign(vec3(0.27, 0.085, 0.05));
        a2.assign(vec3(0.47, 0.215, 0.115));
        g.assign(0.012);
      })
      .ElseIf(t.lessThan(3.5), () => {
        b.assign(bond(d, vec2(1.15, 0.78), 0.9));
        const r = floor(d.y.div(0.78)).toConst();
        If(b.y.greaterThan(0.62), () => {
          const h = bond(d, vec2(1.15, 0.39), 0).toConst();
          b.x.assign(min(b.x, abs(fract(d.y.div(0.78)).sub(0.5)).mul(0.78)));
          b.y.assign(fract(b.y.mul(7.3).add(step(0.5, fract(d.y.div(0.78))).mul(0.37))));
        });
        a1.assign(vec3(0.36, 0.325, 0.265));
        a2.assign(vec3(0.56, 0.52, 0.44));
        g.assign(0.02);
      })
      .ElseIf(t.lessThan(4.5), () => {
        const S = float(1.7).toConst();
        const k = floor(d.x.div(S)).toConst();
        const x = fract(d.x.div(S)).sub(0.5).mul(2).toConst();
        const y = d.y.add(S.mul(0.42).mul(x).mul(x)).add(mod(k, 2).mul(0.06)).toConst();
        b.assign(
          bond(
            vec2(
              asin(clamp(x, -1, 1).mul(0.8))
                .mul(S)
                .mul(0.62)
                .add(k.mul(3.1)),
              y,
            ),
            vec2(0.2, 0.18),
            0.3,
          ),
        );
        b.x.assign(min(b.x, abs(x).oneMinus().mul(S).mul(0.5)));
        b.x.subAssign(smoothstep(0.95, 1.4, b.z).mul(0.03));
        a1.assign(vec3(0.24, 0.225, 0.215));
        a2.assign(vec3(0.47, 0.43, 0.375));
      })
      .ElseIf(t.lessThan(5.5), () => {
        const r = length(d).toConst();
        const k = floor(r.div(0.27)).toConst();
        const a = atan(d.x, d.y).div(6.28318).add(0.5).toConst();
        const m = max(6, floor(k.add(0.5).mul(6.28318).mul(0.27).div(0.3))).toConst();
        const x = a.mul(m).add(k.mul(0.5)).toConst();
        const f = vec2(fract(x), fract(r.div(0.27))).toVar();
        const e = min(f, f.oneMinus()).mul(vec2(0.3, 0.27)).toVar();
        b.assign(vec3(min(e.x, e.y), h21(vec2(mod(floor(x), m), k)), 0));
        const R = P.z.toConst();
        const v = r.div(R).toConst();
        const st = abs(fract(a.mul(8)).sub(0.5))
          .mul(2)
          .toVar();
        const ro = v.lessThan(st.mul(0.42).add(0.2)).and(v.greaterThan(0.12)).toConst();
        const dk = mod(k, 7)
          .lessThan(1)
          .or(v.greaterThan(0.62).and(abs(fract(a.mul(16)).sub(0.5)).lessThan(0.06)))
          .toConst();
        a1.assign(select(dk, vec3(0.13, 0.13, 0.145), select(ro, vec3(0.33, 0.135, 0.085), vec3(0.43, 0.39, 0.315))));
        a2.assign(a1.mul(1.4));
      })
      .Else(() => {
        const k = mix(vec3(0.47, 0.4, 0.29), vec3(0.62, 0.55, 0.42), n3).toConst();
        a1.assign(k.mul(vn(p.mul(23)).mul(0.34).add(0.8)).mul(n.mul(0.12).add(0.94)));
      });
    If(t.lessThanEqual(5.5), () => {
      const st = mix(a1, a2, b.y).mul(n3.mul(0.28).add(0.86)).mul(n.mul(0.2).add(0.9)).toVar();
      const cv = smoothstep(g.mul(0.5), g.add(0.012).add(px), b.x).toVar();
      cv.assign(mix(cv, 0.86, smoothstep(0.06, 0.28, px)));
      st.mulAssign(smoothstep(g, 0.09, b.x).mul(0.2).add(0.8));
      a1.assign(mix(joint, st, cv));
    });
    return a1;
  },
  { p: 'vec2', t: 'float', m3: 'vec4', n: 'float', n3: 'float', joint: 'vec3', px: 'float', return: 'vec3' },
);

// ---------- Boden ----------
const vW = varyingProperty('vec3', 'vW'),
  vG = varyingProperty('vec3', 'vG'),
  pud = property('float', 'pud'); // Pfützen und nasse Wege glänzen
export function boden() {
  const m = new T.MeshStandardNodeMaterial({ roughness: 0.95 });
  m.name = 'boden';
  m.positionNode = Fn(() => {
    vW.assign(positionGeometry);
    vG.assign(normalGeometry);
    return positionGeometry;
  })();
  m.colorNode = Fn(() => {
    const p = vW.xz.toConst();
    const iw = inW(p).toConst();
    const m1 = uM1.sample(wuv(p)).level(0).mul(iw).toConst();
    const m2 = uM2.sample(wuv(p)).level(0).mul(iw).toConst();
    const up = normalize(vG).y.toConst();
    const wa = waldAt(p).toConst();
    const c = grassC(p).mul(0.78).toVar();
    const n = fb(p.mul(2.2)).toConst();
    const n3 = fb(p.mul(7)).toConst();
    const dirt = mix(vec3(0.2, 0.125, 0.065), vec3(0.33, 0.22, 0.12), n).toConst();
    const rock = mix(vec3(0.13, 0.13, 0.115), vec3(0.3, 0.275, 0.215), fb(vec2(p.x.mul(0.8).add(p.y), vW.y.mul(2)).mul(0.9)))
      .mul(up.mul(0.45).add(0.7))
      .toConst();
    c.assign(mix(c, rock, smoothstep(0.6, 0.76, up.add(n.sub(0.5).mul(0.16))).oneMinus()));
    // Laubteppich unter den Bäumen, im Frühling und Sommer nur ein dunkler, erdiger Grund
    If(uSeason.z.greaterThan(0.01), () => {
      const lb = smoothstep(0.4, 0.62, n3.add(0.12).sub(wa.r.mul(0.62)))
        .oneMinus()
        .mul(smoothstep(0.02, 0.22, wa.r))
        .toConst();
      const lc = mix(vec3(0.5, 0.27, 0.05), vec3(0.44, 0.13, 0.035), smoothstep(0.35, 0.65, fb(p.mul(3.1).add(5))))
        .mul(n3.mul(0.8).add(0.55))
        .toConst();
      c.assign(mix(c, lc, lb.mul(uSeason.z).mul(0.85)));
    });
    c.assign(
      mix(
        c,
        vec3(0.085, 0.068, 0.04).mul(n.mul(0.6).add(0.7)),
        smoothstep(0.35, 0.9, wa.g)
          .mul(uSeason.z.mul(0.7).oneMinus())
          .mul(0.55)
          .mul(smoothstep(0.45, 0.62, n).oneMinus()),
      ),
    );
    const se = seeAt(p).toConst();
    const bs = smoothstep(-19, -11, se.x.add(n.sub(0.5).mul(9)))
      .mul(smoothstep(0.25, 0.55, se.y.add(n.sub(0.5).mul(0.3))).oneMinus())
      .mul(smoothstep(2.2, 3.4, vW.y.add(n.sub(0.5).mul(1.5))).oneMinus())
      .toConst();
    If(bs.greaterThan(0.01), () => {
      const sd = mix(vec3(0.5, 0.4, 0.245), vec3(0.62, 0.52, 0.345), n)
        .mul(n3.mul(0.28).add(0.86))
        .toVar();
      sd.mulAssign(
        sin(
          p.x
            .mul(3)
            .add(p.y.mul(2))
            .add(fb(p.mul(0.6)).mul(16)),
        )
          .mul(0.07)
          .add(0.93),
      );
      c.assign(mix(c, sd, bs.mul(smoothstep(0.72, 0.86, up))));
    });
    const sh = smoothstep(0.02, 0.24, vW.y.sub(WL).add(n.sub(0.5).mul(0.35)))
      .oneMinus()
      .toConst();
    c.assign(mix(c, mix(mix(vec3(0.3, 0.245, 0.15), vec3(0.4, 0.31, 0.185), bs), vec3(0.085, 0.085, 0.055), smoothstep(-0.8, 0, vW.y.sub(WL)).oneMinus()), sh));
    c.assign(mix(c, dirt.mul(0.75), smoothstep(0.25, 0.75, m1.g.add(n.sub(0.5).mul(0.5))).mul(0.8)));
    const so = smoothstep(0.4, 0.6, m2.g.add(n.sub(0.5).mul(0.15))).toConst();
    c.assign(mix(c, vec3(0.155, 0.092, 0.05).mul(n3.mul(0.6).add(0.7)), so));
    const ppx = fwidth(p.x).add(fwidth(p.y)).toConst();
    const pe = smoothstep(0.36, 0.6, m1.r.add(n.sub(0.5).mul(0.62)).add(n3.sub(0.5).mul(0.12))).toConst();
    If(pe.greaterThan(0.002), () => {
      const q = p
        .mul(1.55)
        .add(fb(p.mul(0.8)).mul(0.35))
        .toConst();
      const iq = floor(q).toConst();
      const fq = fract(q).toConst();
      const io = vec2(0).toVar();
      const d1 = float(9).toVar();
      const d2 = float(9).toVar();
      Loop({ start: -1, end: 1, type: 'int', name: 'j', condition: '<=' }, ({ j }) => {
        Loop({ start: -1, end: 1, type: 'int', name: 'i', condition: '<=' }, ({ i }) => {
          const o = vec2(float(i), float(j)).toConst();
          const r = o
            .add(uNz.sample(iq.add(o).add(0.5).div(256)).level(0).rg.mul(0.8))
            .add(0.1)
            .sub(fq)
            .toConst();
          const d = dot(r, r).toConst();
          If(d.lessThan(d1), () => {
            d2.assign(d1);
            d1.assign(d);
            io.assign(o);
          }).ElseIf(d.lessThan(d2), () => {
            d2.assign(d);
          });
        });
      });
      const id = uNz.sample(iq.add(io).add(9.5).div(256)).level(0).r.toConst();
      const ed = sqrt(d2).sub(sqrt(d1)).toConst();
      const st = mix(vec3(0.3, 0.265, 0.22), vec3(0.5, 0.45, 0.375), id)
        .mul(n3.mul(0.3).add(0.85))
        .toVar();
      st.mulAssign(smoothstep(0.02, 0.35, ed).mul(0.28).add(0.72));
      const gr = c.toConst();
      const joint = mix(dirt.mul(0.6), gr, smoothstep(0.38, 0.62, n.add(pe.oneMinus().mul(0.45)))).toConst();
      st.assign(mix(st, gr.mul(1.1), smoothstep(0.62, 0.8, n3.add(pe.oneMinus().mul(0.35))).mul(0.6)));
      const cob = mix(joint, st, smoothstep(0.05, 0.13, ed)).toVar();
      const m3 = uM3.sample(wuv(p)).level(0).toConst();
      const ty = floor(m3.r.mul(15.94)).toConst();
      const kb = smoothstep(0.9, 0.985, m1.r).toConst();
      If(ty.greaterThan(0.5).and(kb.greaterThan(0.01)), () => {
        cob.assign(
          mix(cob, mix(pave(p, ty, m3, n, n3, mix(dirt.mul(0.55), gr, smoothstep(0.62, 0.8, n).mul(0.5)), ppx), gr.mul(1.05), smoothstep(0.68, 0.86, n3.add(n.sub(0.5).mul(0.5))).mul(0.35)), kb),
        );
      });
      const dp = dirt.mul(sin(n3.mul(6)).mul(0.25).add(1.05)).toVar();
      dp.assign(
        mix(
          dp,
          st,
          step(0.8, id)
            .mul(smoothstep(0.12, 0.2, ed))
            .mul(0.7),
        ),
      );
      c.assign(mix(c, mix(dp, cob, smoothstep(0.3, 0.7, m2.r)), pe));
    });
    c.mulAssign(uWet.mul(0.35).mul(pe.mul(0.6).add(0.4)).oneMinus());
    pud.assign(uWet.mul(pe).mul(smoothstep(0.56, 0.66, fb(p.mul(0.7).add(3)))));
    const sn = snowAt(p, up)
      .mul(
        pe
          .mul(0.72)
          .mul(smoothstep(0.3, 0.6, n.add(0.12)))
          .oneMinus(),
      )
      .mul(smoothstep(-0.1, 0.1, vW.y.sub(WL)).oneMinus().oneMinus())
      .toConst();
    c.assign(mix(c, vec3(0.8, 0.86, 0.95).mul(n3.mul(0.07).add(0.93)), sn));

    return vec4(c, 1);
  })();
  m.roughnessNode = mix(0.95, 0.12, pud);
  m.emissiveNode = diffuseColor.rgb.mul(lampL(vW.xz));
  m.normalNode = cameraViewMatrix.mul(vec4(normalize(vG), 0)).xyz;
  return m;
}
// ---------- Wasser ----------
const rip = /*@__PURE__*/ Fn(
  ([p]) => {
    return fA(p.mul(0.9).add(vec2(uTime.mul(0.18), uTime.mul(0.11)))).add(fA(p.mul(2.3).sub(vec2(uTime.mul(0.22), uTime.negate().mul(0.16)))).mul(0.5));
  },
  { p: 'vec2', return: 'float' },
);
// Risse im Eis: Kanten verbogener Zellen, dick und fein
const crk = /*@__PURE__*/ Fn(
  ([p_]) => {
    const p = p_.toVar();
    p.addAssign(
      vec2(fb(p.mul(1.3)), fb(p.mul(1.3).add(31)))
        .sub(0.5)
        .mul(0.5)
        .add(
          vec2(vn(p.mul(7)), vn(p.mul(7).add(9)))
            .sub(0.5)
            .mul(0.07),
        ),
    );
    const i = floor(p).toConst();
    const f = p.sub(i).toConst();
    const d1 = float(9).toVar();
    const d2 = float(9).toVar();
    Loop({ start: -1, end: 1, type: 'int', name: 'y', condition: '<=' }, ({ y }) => {
      Loop({ start: -1, end: 1, type: 'int', name: 'x', condition: '<=' }, ({ x }) => {
        const o = vec2(float(x), float(y)).toConst();
        const r = o
          .add(uNz.sample(i.add(o).add(0.5).div(256)).level(0).rg.mul(0.9))
          .sub(f)
          .toConst();
        const d = dot(r, r).toConst();
        If(d.lessThan(d1), () => {
          d2.assign(d1);
          d1.assign(d);
        }).ElseIf(d.lessThan(d2), () => {
          d2.assign(d);
        });
      });
    });
    const e = sqrt(d2).sub(sqrt(d1)).toConst();
    return smoothstep(0, 0.03, e)
      .oneMinus()
      .add(smoothstep(0, 0.12, e).oneMinus().mul(0.22));
  },
  { p: 'vec2', return: 'float' },
);

// w: Uniforms uR (Spiegelbild), uRM, uR2, uRM2, uY2 (dasselbe für gestautes Wasser auf der Höhe uY2), uSun, uSunC, uSky, fogColor, fogDensity
export function wasser({ uR, uRM, uR2, uRM2, uY2, uSun, uSunC, uSky, fogColor, fogDensity }) {
  const m = new T.NodeMaterial();
  m.name = 'wasser';
  m.transparent = true;
  m.fog = m.lights = false;
  m.fragmentNode = Fn(() => {
    const vW = positionWorld,
      vR = varying(uRM.mul(vec4(positionWorld, 1)), 'vR'),
      vS = varying(uRM2.mul(vec4(positionWorld.x, uY2, positionWorld.z, 1)), 'vS');
    const p = vW.xz.toConst();
    const se = seeAt(p).toConst();
    const in1 = inW(p).toConst();
    const se1 = se.x.mul(0.2).clamp().toConst();
    const dep = float(select(in1.greaterThan(0.5), vW.y.sub(uHt.sample(wuv(p)).level(0).r), clamp(se.x.mul(0.3), 0.02, 2.5))).toConst();
    If(dep.lessThan(-0.02), () => {
      Discard();
    });
    const hoch = vW.y.greaterThan(WL + 0.01).toConst();
    // Im Burggraben steht das Wasser geschützt zwischen Mauern
    const mo = select(hoch, 1, uGr.sample(wuv(p)).level(0).r.mul(in1)).toConst();
    const e = float(0.12).toConst();
    const a = rip(p).toConst();
    const dx = rip(p.add(vec2(e, 0)))
      .sub(a)
      .toConst();
    const dz = rip(p.add(vec2(0, e)))
      .sub(a)
      .toConst();
    const ice = smoothstep(0.75, 1, uSnow)
      .mul(smoothstep(1, 5, se.x.add(fb(p.mul(0.5)).sub(0.5).mul(7))).oneMinus())
      .toConst();
    const n = normalize(vec3(dx.negate().mul(0.55).mul(ice.mul(0.9).oneMinus()), 1, dz.negate().mul(0.55).mul(ice.mul(0.9).oneMinus()))).toVar();
    If(se1.greaterThan(0.01), () => {
      const t = uTime.mul(0.55).toConst();
      const w1 = vec2(0.8, 0.6).toConst();
      const w2 = vec2(-0.35, 0.94).toConst();
      const far = float(1)
        .div(length(cameraPosition.sub(vW)).mul(0.012).add(1))
        .toConst();
      n.xz.addAssign(
        se1
          .mul(ice.oneMinus())
          .mul(far)
          .mul(
            w1
              .mul(
                cos(
                  dot(p, w1)
                    .mul(0.62)
                    .add(t.mul(1.7))
                    .add(fb(p.mul(0.09)).mul(5)),
                ),
              )
              .mul(0.085)
              .add(
                w2
                  .mul(
                    cos(
                      dot(p, w2)
                        .mul(0.93)
                        .add(t.mul(2.1))
                        .add(fb(p.mul(0.07).add(9)).mul(6)),
                    ),
                  )
                  .mul(0.06),
              ),
          ),
      );
      n.assign(normalize(n));
    });
    const foam = float(0).toVar();
    const rg = p.mul(2).toConst();
    const id = floor(rg).toConst();
    const rt = fract(uTime.mul(1.3).add(h21(id))).toConst();
    const rr = length(fract(rg).sub(0.5)).toConst();
    n.xz.addAssign(
      uWet
        .mul(fract(rg).sub(0.5))
        .mul(4)
        .mul(smoothstep(0, 0.06, abs(rr.sub(rt.mul(0.5)))).oneMinus())
        .mul(rt.oneMinus())
        .mul(ice.oneMinus()),
    );
    const V = normalize(cameraPosition.sub(vW)).toConst();
    const fr = pow(max(dot(n, V), 0).oneMinus(), 4)
      .mul(0.95)
      .add(0.05)
      .toConst();
    // Der Versatz ist ein fester Teil des Bildes. Von weitem wären das Meter, die nahe Mauer zerfiele in graue Flecken
    const vz = n.xz
      .mul(vec2(0.09, -0.09))
      .mul(mix(1, min(float(6).div(length(cameraPosition.sub(vW))), 0.5), mo))
      .toConst();
    const re = vec3(0).toVar();
    If(hoch, () => {
      re.assign(uR2.sample(clamp(vec2(vS.x, vS.w.sub(vS.y)).div(vS.w).add(vz), 0.002, 0.998)).level(0).rgb);
    }).Else(() => {
      re.assign(uR.sample(clamp(vec2(vR.x, vR.w.sub(vR.y)).div(vR.w).add(vz), 0.002, 0.998)).level(0).rgb);
    });
    const deep = mix(vec3(0.01, 0.046, 0.058), vec3(0.006, 0.06, 0.09), se1).toConst();
    const shal = mix(vec3(0.07, 0.135, 0.085), vec3(0.085, 0.215, 0.19), smoothstep(-0.5, 2, se.x)).toConst();
    const day = uNight.mul(0.9).oneMinus().toConst();
    const c = mix(shal, mix(deep, vec3(0.012, 0.075, 0.078), mo), smoothstep(0, 1.1, dep))
      .mul(day)
      .mul(uSky.mul(0.9).add(0.6))
      .toVar();
    c.assign(mix(c, re, clamp(fr.add(mo.mul(0.07).add(0.1)), 0, 0.92)));
    const h = normalize(V.add(uSun)).toConst();
    c.addAssign(
      uSunC
        .mul(pow(max(dot(n, h), 0), 340))
        .mul(2.2)
        .mul(ice.oneMinus()),
    );
    const fo = smoothstep(
      0.02,
      0.17,
      dep
        .add(
          vn(p.mul(5).add(uTime.mul(0.35)))
            .sub(0.5)
            .mul(0.13),
        )
        .add(sin(uTime.mul(1.1).add(dep.mul(30))).mul(0.02)),
    )
      .oneMinus()
      .toConst();
    c.assign(mix(c, vec3(0.55, 0.62, 0.58).mul(day), fo.mul(0.22)));
    If(se.x.greaterThan(-3).and(se.x.lessThan(16)), () => {
      const wn = fb(p.mul(0.16).add(4)).toConst();
      const ph = se.x.mul(0.62).add(uTime.mul(0.52)).add(wn.mul(5)).toConst();
      const b = fract(ph.div(6.2832).mul(1.6)).toConst();
      const am = smoothstep(1.5, 12, se.x)
        .oneMinus()
        .mul(smoothstep(0.4, 0.6, fb(p.mul(0.1).sub(uTime.mul(0.02))).add(0.12)))
        .toConst();
      const cr = smoothstep(0.8, 0.97, b)
        .mul(smoothstep(0.985, 1, b).oneMinus())
        .add(
          smoothstep(0.35, 0.9, b)
            .mul(0.35)
            .mul(smoothstep(0.45, 0.75, vn(p.mul(3.2).add(uTime.mul(0.2))))),
        )
        .toConst();
      const ls = smoothstep(0, 0.3, dep.sub(0.1).sub(sin(uTime.mul(0.52).add(wn.mul(5))).mul(0.1)))
        .oneMinus()
        .mul(smoothstep(0.25, 0.6, vn(p.mul(4).add(uTime.mul(0.25))).add(0.35)))
        .toConst();
      const sf = cr
        .mul(am)
        .mul(0.6)
        .mul(smoothstep(0.25, 0.7, vn(p.mul(2.1).sub(uTime.mul(0.12))).add(0.1)))
        .add(ls.mul(0.8))
        .clamp()
        .mul(ice.oneMinus())
        .toConst();
      c.assign(mix(c, vec3(0.72, 0.79, 0.78).mul(day).mul(uSky.mul(0.6).add(0.55)), sf));
      foam.assign(sf);
    });
    If(ice.greaterThan(0.01), () => {
      const k1 = crk(p.mul(0.13)).toConst();
      const k2 = crk(p.mul(0.41).add(7)).mul(0.55).toConst();
      const f2 = fb(p.mul(0.6)).toConst();
      const ic = mix(vec3(0.04, 0.105, 0.135), vec3(0.115, 0.205, 0.225), f2)
        .mul(fb(p.mul(0.12)).mul(0.4).add(0.8))
        .toVar();
      ic.assign(
        mix(
          ic,
          vec3(0.62, 0.74, 0.8),
          k1
            .mul(0.8)
            .add(k2.mul(0.55).mul(smoothstep(0.35, 0.6, f2)))
            .clamp()
            .mul(0.75),
        ),
      );
      const sw = smoothstep(0.1, 0.45, dep.add(f2.sub(0.5).mul(0.6)))
        .oneMinus()
        .add(smoothstep(0.58, 0.66, fb(p.mul(0.17).add(40)).add(f2.sub(0.5).mul(0.12))).mul(0.9))
        .toConst();
      ic.assign(mix(ic, vec3(0.8, 0.86, 0.95), sw.clamp()));
      c.assign(mix(c, ic.mul(uSky.mul(0.6).add(0.5)).add(re.mul(fr).mul(0.4)).mul(day), ice));
    });
    c.addAssign(lampL(p).mul(0.06));
    const al = mix(smoothstep(-0.02, 0.4, dep).mul(0.78).add(0.12), 1, max(max(fr.mul(0.8), ice), foam.mul(0.9))).toConst();
    const d = length(cameraPosition.sub(vW)).toConst();
    c.assign(mix(c, fogColor, exp(d.negate().mul(d).mul(fogDensity).mul(fogDensity)).oneMinus()));

    return vec4(c, clamp(al, 0, 0.97));
  })();
  return m;
}
