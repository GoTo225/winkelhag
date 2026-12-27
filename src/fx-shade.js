// Shader der Effekte in TSL. Alles rechnet die Grafikkarte aus Startwerten und Uhrzeit, darum braucht kein Teilchen Compute:
// es gibt keinen Zustand, und die paar tausend Ecken kosten weniger als ein eigener Rechendurchgang.
import * as T from '../vendor/three.webgpu.js';
import {
  Discard,
  Fn,
  If,
  Loop,
  abs,
  atan,
  attribute,
  cameraPosition,
  cameraProjectionMatrix,
  cameraViewMatrix,
  cos,
  cross,
  distance,
  dot,
  exp,
  float,
  floor,
  fract,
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
  normalize,
  positionGeometry,
  pow,
  renderGroup,
  select,
  sign,
  sin,
  smoothstep,
  sqrt,
  step,
  texture,
  textureLoad,
  textureSize,
  uniform,
  uniformArray,
  varying,
  varyingProperty,
  vec2,
  vec3,
  vec4,
} from '../vendor/three.tsl.js';
import { U, SIZE, WL, fb, inW, pool, vn, wuv } from './shade.js';
const none = new T.DataTexture(new Float32Array(4), 1, 1, T.RGBAFormat, T.FloatType),
  // am Bild hängend, damit three.js die Tiefe nicht für mehrfach abgetastet hält
  dark = new T.RenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1, T.FloatType) }).depthTexture,
  uni = (v) => uniform(v).setGroup(renderGroup);
none.needsUpdate = true;
export const ID = new T.Matrix4().makeScale(0, 0, 0); // damit liegt jeder Ort außerhalb der Schattenkarte
export const F = {
  ...U,
  uTop: texture(none), // Dachkarte: Höhe, Normale x, Normale z, 1 = Bau
  uSh: texture(dark), // Tiefe der Schattenkarte
  uShM: uni(ID),
  uAmb: uni(new T.Color()),
  uSunC: uni(new T.Color()),
  uDir: uni(new T.Vector3(0, 1, 0)),
  uFogC: uni(new T.Color()),
  uFog: uni(0),
  uPx: uni(0.001), // Bildpunkt in Metern je Meter Abstand
  uFire: uni(0.6),
  uC: uni(new T.Vector3()),
  uBox: uni(44), // Kantenlänge des Wetters, nah kleiner und damit dichter
};
const WET = WL + 0.001, // bis hier liegt Wasser
  SHORE = WL - 0.05,
  DRY = WL + 0.1;
export const noShadow = dark;
const { uTime, uNight, uWind, uHt, uM1, uM2, uTop, uSh, uShM, uAmb, uSunC, uDir, uFogC, uFog, uPx, uFire, uC, uBox } = F,
  viewMatrix = cameraViewMatrix,
  projectionMatrix = cameraProjectionMatrix,
  OFF = vec4(2, 2, 2, 1),
  at = (n, t = 'vec4') => attribute(n, t),
  out = (t, n) => varyingProperty(t, n);
export const hs = /*@__PURE__*/ Fn(
  ([n]) => {
    return fract(sin(n.mul(12.9898)).mul(43758.5453));
  },
  { n: 'float', return: 'float' },
);
export const h3 = /*@__PURE__*/ Fn(
  ([n]) => {
    return vec3(hs(n), hs(n.add(17.3)), hs(n.add(41.7)));
  },
  { n: 'float', return: 'vec3' },
);
export const gnd = /*@__PURE__*/ Fn(
  ([p]) => {
    return uHt.sample(wuv(p)).level(0).r;
  },
  { p: 'vec2', return: 'float' },
);
export const roof = /*@__PURE__*/ Fn(
  ([p]) => {
    return uTop.sample(wuv(p)).level(0).mul(inW(p));
  },
  { p: 'vec2', return: 'vec4' },
);
// oberste Fläche: Dach, Boden oder Wasser
export const surf = /*@__PURE__*/ Fn(
  ([p]) => {
    const r = roof(p).toConst();
    const g = max(gnd(p), WL).toConst();
    return select(r.a.greaterThan(0.5), max(r.x, g), g);
  },
  { p: 'vec2', return: 'float' },
);

// Sonne am Ort: ein Blick in die Schattenkarte und die Lichtinseln
export const sunAt = /*@__PURE__*/ Fn(
  ([p]) => {
    const c = uShM.mul(vec4(p, 1)).xyz.toConst();
    const z = textureLoad(
      uSh,
      ivec2(
        vec2(c.x, c.y.oneMinus())
          .clamp(0, 0.999)
          .mul(vec2(textureSize(uSh, 0))),
      ),
    ).r;
    const o = max(abs(c.x.sub(0.5)), abs(c.y.sub(0.5))).greaterThan(0.49);
    return select(o, 1, step(c.z.sub(0.002), z)).mul(pool(p));
  },
  { p: 'vec3', return: 'float' },
);
export const lit = /*@__PURE__*/ Fn(([p, k]) => uAmb.add(uSunC.mul(k).mul(sunAt(p))), { p: 'vec3', k: 'float', return: 'vec3' });
export const rot = /*@__PURE__*/ Fn(
  ([a, r]) => {
    const s = sin(r).toConst();
    const o = cos(r).toConst();
    const t = o.oneMinus().toConst();
    return mat3(
      t.mul(a.x).mul(a.x).add(o),
      t.mul(a.x).mul(a.y).add(s.mul(a.z)),
      t.mul(a.x).mul(a.z).sub(s.mul(a.y)),
      t.mul(a.x).mul(a.y).sub(s.mul(a.z)),
      t.mul(a.y).mul(a.y).add(o),
      t.mul(a.y).mul(a.z).add(s.mul(a.x)),
      t.mul(a.x).mul(a.z).add(s.mul(a.y)),
      t.mul(a.y).mul(a.z).sub(s.mul(a.x)),
      t.mul(a.z).mul(a.z).add(o),
    );
  },
  { a: 'vec3', r: 'float', return: 'mat3' },
);

export const FX = { hs, h3, gnd, roof, surf, sunAt, lit };
// Die Farbe ist schon mit der Deckung malgenommen, weniger Deckung heißt mehr Leuchten
export const mat = (vertex, fragment) => {
  const m = new T.NodeMaterial();
  m.transparent = true;
  m.depthWrite = false;
  m.side = T.DoubleSide;
  m.fog = false;
  m.blending = T.CustomBlending;
  m.blendSrc = T.OneFactor;
  m.blendDst = T.OneMinusSrcAlphaFactor;
  m.vertexNode = Fn(vertex)();
  m.fragmentNode = Fn(fragment)();
  return m;
};
// ---------- Rauch: ein Band je Kamin, dreht sich zur Kamera ----------
export const smokeMat = () => {
  const vA_ = out('float', 'vA'),
    vD = out('float', 'vD'),
    vH = out('float', 'vH'),
    vL = out('vec3', 'vL'),
    vS = out('vec3', 'vS'),
    vq = out('vec2', 'vq'),
    vs = out('float', 'vs');
  return mat(
    () => {
      const iO = at('iO'),
        iS = at('iS'),
        q = positionGeometry.xy,
        s = iO.w,
        gl_Position = OFF.toVar();
      const H = iS.w.mul(uFire.mul(0.35).add(0.8)).toConst();
      const t = q.y.toConst();
      const on = smoothstep(iS.z, iS.z.add(0.08), uFire).toConst();
      const gu = vn(vec2(uTime.mul(0.22).add(s.mul(50)), s.mul(9))).toConst();
      const wd = normalize(vec2(0.8, 0.5).add(gu.sub(0.5).mul(vec2(-0.5, 0.8)))).toConst();
      const lean = uWind.mul(0.34).add(0.06).mul(gu.add(0.5)).toConst();
      const A = hs(s.mul(11)).mul(0.75).add(0.55).toConst();

      const ce = (t) => {
        const y = t.mul(H).toConst();
        const ph = y
          .mul(hs(s.mul(7)).mul(0.9).add(2.2))
          .sub(uTime.mul(hs(s.mul(3)).mul(0.3).add(1.25)))
          .add(s.mul(40))
          .toConst();
        const am = pow(t, 1.15)
          .mul(0.3)
          .add(0.012)
          .add(
            sin(uTime.mul(0.31).add(s.mul(20)))
              .mul(0.05)
              .mul(t),
          )
          .mul(A)
          .toConst();
        const o = wd
          .mul(sin(ph).add(sin(ph.mul(2.13).add(s.mul(9)).sub(uTime.mul(0.4))).mul(0.45)))
          .mul(am)
          .add(
            vec2(wd.y.negate(), wd.x)
              .mul(cos(ph.mul(0.81).add(s.mul(7))).add(sin(ph.mul(1.7).add(s.mul(3))).mul(0.4)))
              .mul(am),
          )
          .toConst();
        return iO.xyz.add(vec3(wd.x.mul(lean).mul(pow(t, 1.7)).mul(H).add(o.x), y.mul(uWind.mul(0.1).mul(t).oneMinus()), wd.y.mul(lean).mul(pow(t, 1.7)).mul(H).add(o.y)));
      };
      const p = ce(t).toVar();
      const d = ce(t.add(0.03)).sub(p).toConst();
      const V = cameraPosition.sub(p).toVar();
      const D = length(V).toConst();
      V.divAssign(D);
      const si = normalize(cross(d, V)).toConst();
      const th = iS.x
        .mul(t.mul(1.1).add(0.62))
        .mul(
          sin(t.mul(H).mul(1.7).sub(uTime.mul(1.1)).add(s.mul(30)))
            .mul(0.3)
            .add(0.8),
        )
        .mul(smoothstep(0.8, 1.02, t).oneMinus())
        .mul(mix(0.7, 1, on))
        .toVar();
      th.assign(max(th, D.mul(uPx).mul(1.1)));
      p.addAssign(si.mul(q.x).mul(th));
      // Zugpausen wandern mit dem Rauch nach oben
      const r = vn(vec2(t.mul(H).mul(0.42).sub(uTime.mul(0.36)), s.mul(91))).toConst();
      const L = cross(si, normalize(d)).toVar();
      If(dot(L, V).lessThan(0), () => {
        L.assign(L.negate());
      });
      vA_.assign(
        on
          .mul(mix(1, smoothstep(0.2, 0.55, r), iS.y))
          .mul(pow(max(0, t.oneMinus()), 0.85))
          .mul(smoothstep(0, 0.02, t)),
      );
      vD.assign(D);
      vH.assign(H);
      vS.assign(si);
      vL.assign(L);
      vq.assign(q);
      vs.assign(s);
      If(on.greaterThanEqual(0.01), () => {
        gl_Position.assign(projectionMatrix.mul(viewMatrix).mul(vec4(p, 1)));
      });

      return gl_Position;
    },
    () => {
      const q = vq,
        s = vs,
        H = vH;
      const t = q.y.toConst();
      const x = abs(q.x).toConst();
      const n = fb(vec2(q.x.mul(1.3).add(s.mul(30)), t.mul(H).mul(1.5).sub(uTime.mul(1.3)).add(s.mul(9)))).toConst();
      const k = smoothstep(mix(0.55, 0.1, t), 1, x)
        .oneMinus()
        .mul(mix(1, smoothstep(t.mul(0.62).sub(0.12), t.mul(0.62).add(0.22), n), smoothstep(0.12, 0.5, t)))
        .toVar();
      k.mulAssign(vA_.mul(0.86));
      If(k.lessThan(0.004), () => {
        Discard();
      });
      const N = normalize(vS.mul(q.x).add(vL.mul(sqrt(max(0, x.mul(x).oneMinus()))))).toConst();
      const l = dot(N, uDir).mul(0.5).add(0.5).toConst();
      const al = vec3(0.98, 0.95, 0.91).mul(n.mul(0.22).add(0.88)).toVar();
      If(s.greaterThanEqual(10), () => {
        al.mulAssign(vec3(0.42, 0.4, 0.41));
      });
      const c = al.mul(uAmb.mul(N.y.mul(0.25).add(0.95)).add(uSunC.mul(l.mul(0.55).mul(l).add(0.22)))).toConst();
      const fg = exp(vD.negate().mul(vD).mul(uFog).mul(uFog)).oneMinus().toConst();
      return vec4(mix(c, uFogC, fg.mul(0.7)).mul(k), k);
    },
  );
};
// ---------- Kurze Wirbel: Staub 0, Splitter 1, Span 2, Halm 3, Funkeln 4, Blatt 5, Blüte 6, Tropfen 7, Ring 8, Herz 9, Note 10, Hauch 11 ----------
export const burstMat = () => {
  const vc = out('vec4', 'vc'),
    vq = out('vec2', 'vq'),
    vk = out('float', 'vk'),
    vsd = out('float', 'vsd'),
    vsh = out('float', 'vsh');
  return mat(
    () => {
      const iA = at('iA'),
        iB = at('iB'),
        iC = at('iC'),
        iD = at('iD', 'vec3'),
        q = positionGeometry.xy,
        gl_Position = OFF.toVar();
      const k = int(iC.x.add(0.5)).toConst();
      const sd = iC.z.toConst();
      const t = uTime.sub(iA.w).toConst();
      const u = t.div(iB.w).toConst();
      vq.assign(q);
      vk.assign(iC.x);
      vsd.assign(sd);
      vsh.assign(1);
      vc.assign(vec4(0));
      If(u.greaterThan(0).and(u.lessThan(1)), () => {
        const g = float(0).toVar();
        const dr = float(2.6).toVar();
        const sh = float(1).toVar();
        const on = float(1).toVar();
        If(k.equal(1), () => {
          g.assign(7.5);
          dr.assign(0.5);
        })
          .ElseIf(k.equal(2).or(k.equal(3)), () => {
            g.assign(3.4);
            dr.assign(1.5);
          })
          .ElseIf(k.equal(5).or(k.equal(6)), () => {
            g.assign(1.5);
            dr.assign(1.9);
          })
          .ElseIf(k.equal(7), () => {
            g.assign(9);
            dr.assign(0.1);
          })
          .ElseIf(k.equal(0).or(k.equal(11)), () => {
            g.assign(-0.12);
          })
          .ElseIf(k.equal(4), () => {
            g.assign(-0.15);
          });
        const p = iA.xyz.toVar();
        const v = iB.xyz.toConst();
        const a = float(1).toVar();
        const s = iC.y.toVar();
        const fl = iC.w.toConst();
        const tl = float(1000).toVar();
        const body = k.equal(1).or(k.equal(2)).or(k.equal(3)).or(k.equal(5)).or(k.equal(6)).toConst();
        If(g.greaterThan(1), () => {
          const h = max(0, p.y.sub(fl)).toConst();
          const w = v.y.toConst();
          tl.assign(w.add(sqrt(w.mul(w).add(g.mul(2).mul(h)))).div(g));
        });
        const m = min(t, tl).toConst();
        p.addAssign(v.mul(exp(dr.negate().mul(m)).oneMinus()).div(dr));
        p.y.subAssign(g.mul(0.5).mul(m).mul(m));
        If(body, () => {
          p.y.assign(max(p.y, fl.add(s.mul(0.35))));
        });
        If(k.equal(0), () => {
          s.mulAssign(sqrt(u).mul(1.15).add(0.45));
          a.assign(
            pow(u.oneMinus(), 1.4)
              .mul(smoothstep(0, 0.1, u))
              .mul(iC.w),
          );
          p.y.assign(max(p.y, gnd(p.xz).add(s.mul(0.32))));
        })
          .ElseIf(k.equal(11), () => {
            s.mulAssign(u.mul(1.3).add(0.4));
            a.assign(
              pow(u.oneMinus(), 1.5)
                .mul(smoothstep(0, 0.15, u))
                .mul(0.42),
            );
          })
          .ElseIf(k.equal(4), () => {
            a.assign(
              sin(u.mul(3.14)).mul(
                sin(t.mul(17).add(sd.mul(60)))
                  .mul(0.45)
                  .add(0.55),
              ),
            );
          })
          .ElseIf(body, () => {
            s.mulAssign(smoothstep(0, 0.07, u).mul(smoothstep(0.8, 1, u).oneMinus()));
          })
          .ElseIf(k.equal(7), () => {
            on.assign(step(t, tl));
          })
          .ElseIf(k.equal(8), () => {
            s.mulAssign(sqrt(u).mul(0.85).add(0.15));
            a.assign(u.oneMinus());
          });
        const e = viewMatrix.mul(vec4(p, 1)).toVar();
        const D = e.z.negate().toConst();
        If(body, () => {
          const ax = normalize(h3(sd.mul(91)).sub(0.5)).toConst();
          const r = m
            .mul(hs(sd.mul(7)).mul(9).add(5))
            .mul(select(k.greaterThan(4), 0.6, 1))
            .add(sd.mul(50))
            .toConst();
          const M = rot(ax, r).toVar();
          If(t.greaterThan(tl), () => {
            M.assign(mat3(cos(sd.mul(9)), 0, sin(sd.mul(9)), sin(sd.mul(9)).negate(), 0, cos(sd.mul(9)), 0, 1, 0));
          });
          s.assign(max(s, D.mul(uPx).mul(1.1)));
          const nn = M.element(2).toVar();
          If(dot(nn, cameraPosition.sub(p)).lessThan(0), () => {
            nn.assign(nn.negate());
          });
          sh.assign(max(0, dot(nn, uDir)).mul(0.75).add(0.55));
          e.assign(viewMatrix.mul(vec4(p.add(M.mul(vec3(q.mul(s), 0))), 1)));
        })
          .ElseIf(k.equal(8), () => {
            e.assign(viewMatrix.mul(vec4(p.x.add(q.x.mul(s)), p.y.add(0.02), p.z.add(q.y.mul(s)), 1)));
          })
          .ElseIf(k.equal(7), () => {
            const w = vec3(v.x, v.y.sub(g.mul(t)), v.z).toConst();
            const d = viewMatrix.mul(vec4(w, 0)).xy.toVar();
            const L = length(d).toConst();
            d.assign(select(L.greaterThan(0.01), d.div(L), vec2(0, 1)));
            s.assign(max(s, D.mul(uPx).mul(0.9)));
            e.xy.addAssign(
              vec2(d.y, d.x.negate())
                .mul(q.x)
                .mul(0.6)
                .add(d.mul(q.y).mul(L.mul(0.16).add(1)))
                .mul(s),
            );
          })
          .ElseIf(k.equal(9).or(k.equal(10)), () => {
            const z = float(select(u.lessThan(0.14), u.div(0.14), 1)).toVar();
            const y = z.sub(1).toConst();
            z.assign(y.mul(2.7).mul(y).mul(y).add(1).add(y.mul(1.7).mul(y)));
            z.mulAssign(smoothstep(0.86, 1, u).oneMinus());
            s.assign(max(s, D.mul(uPx).mul(15)).mul(z));
            const r = sin(t.mul(3.4).add(sd.mul(6)))
              .mul(0.13)
              .toConst();
            e.xyz.addAssign(normalize(e.xyz.negate()).mul(0.7));
            e.xy.addAssign(mat2(cos(r), sin(r), sin(r).negate(), cos(r)).mul(q).mul(s));
          })
          .Else(() => {
            s.assign(max(s, D.mul(uPx).mul(select(k.equal(4), 2.6, 1))));
            const r = sd.mul(6).add(u.mul(0.8)).toConst();
            e.xy.addAssign(select(k.equal(4), q, mat2(cos(r), sin(r), sin(r).negate(), cos(r)).mul(q)).mul(s));
          });
        const L = lit(p.add(vec3(0, 0.15, 0)), select(body, 0.9, 0.62)).toConst();
        vc.assign(vec4(iD.mul(select(k.equal(9).or(k.equal(10)), vec3(1), L)), a));
        vsh.assign(sh);
        If(on.greaterThan(0.5), () => {
          gl_Position.assign(projectionMatrix.mul(e));
        });
      });

      return gl_Position;
    },
    () => {
      const q = vq,
        sd = vsd;
      const k = int(vk.add(0.5)).toConst();
      const o = vc.rgb.mul(vsh).toVar();
      const a = vc.a.toVar();
      const add = float(0).toVar();
      const d = length(q).toConst();
      If(k.equal(0).or(k.equal(11)), () => {
        const n = fb(q.mul(1.5).add(sd.mul(40))).toConst();
        a.mulAssign(smoothstep(0, 1, d.add(n.sub(0.5).mul(1.1))).oneMinus());
        o.mulAssign(q.y.mul(0.25).add(0.9));
      })
        .ElseIf(k.equal(1), () => {
          const e = abs(vec2(q.dot(vec2(0.96, 0.28)), q.dot(vec2(-0.28, 0.96)))).toConst();
          const f = max(e.x.mul(sd.mul(0.3).add(1)), e.y.mul(float(1.2).sub(sd.mul(0.3))))
            .add(min(e.x, e.y).mul(0.35))
            .toVar();
          If(f.greaterThan(0.92), () => {
            Discard();
          });
          o.mulAssign(select(q.y.greaterThan(float(0.25).sub(q.x.mul(0.4).mul(sd))), 1.15, 0.78));
        })
        .ElseIf(k.equal(2), () => {
          const e = q.mul(vec2(1, 1.5)).add(vec2(0, 0.75)).toConst();
          const f = length(e).toVar();
          If(abs(f.sub(1.05)).greaterThan(0.24).or(q.y.lessThan(-0.75)), () => {
            Discard();
          });
          o.mulAssign(smoothstep(0.8, 1.3, f).mul(0.5).add(0.8));
        })
        .ElseIf(k.equal(3), () => {
          If(abs(q.y.add(q.x.mul(q.x).mul(0.12).mul(sd.sub(0.5)))).greaterThan(0.11), () => {
            Discard();
          });
        })
        .ElseIf(k.equal(4), () => {
          const f = max(0, d.oneMinus()).toVar();
          a.mulAssign(
            min(
              1,
              exp(abs(q.x.mul(q.y)).negate().mul(46))
                .mul(f)
                .mul(f)
                .mul(1.6)
                .add(exp(d.negate().mul(d).mul(26)).mul(1.3)),
            ),
          );
          o.assign(vec3(1.45, 1.12, 0.55).mul(mix(1.25, 0.8, uNight)));
          add.assign(0.85);
        })
        .ElseIf(k.equal(5), () => {
          const w = q.y.mul(q.y).oneMinus().mul(0.62).mul(q.y.mul(0.25).oneMinus()).toConst();
          If(abs(q.x).greaterThan(w), () => {
            Discard();
          });
          o.mulAssign(select(abs(q.x).lessThan(0.07), 1.2, 1).mul(select(q.x.greaterThan(0), 1.08, 0.86)));
        })
        .ElseIf(k.equal(6), () => {
          const w = sqrt(max(0, q.y.mul(q.y).oneMinus()))
            .mul(0.75)
            .mul(q.y.mul(0.35).add(0.75))
            .toConst();
          If(abs(q.x).greaterThan(w), () => {
            Discard();
          });
          o.mulAssign(q.y.mul(0.2).add(0.85));
        })
        .ElseIf(k.equal(7), () => {
          a.mulAssign(smoothstep(0.2, 1, d).oneMinus().mul(0.8));
          o.addAssign(uAmb.mul(0.25).mul(smoothstep(0, 0.5, length(q.sub(vec2(-0.2, 0.3)))).oneMinus()));
        })
        .ElseIf(k.equal(8), () => {
          a.mulAssign(
            smoothstep(0, 0.16, abs(d.sub(0.8)))
              .oneMinus()
              .mul(0.55),
          );
        })
        .ElseIf(k.equal(9), () => {
          const f = heart(q.mul(1.05)).toVar();
          const w = max(fwidth(f), 0.01).toConst();
          a.assign(smoothstep(w.negate(), w, f).oneMinus());
          If(a.lessThan(0.01), () => {
            Discard();
          });
          o.mulAssign(select(q.x.lessThan(-0.02), 1.1, 0.92).mul(q.y.mul(0.18).add(0.9)));
          o.mulAssign(mix(1, 0.62, uNight));
        })
        .Else(() => {
          const p = q.sub(vec2(-0.28, -0.52)).toVar();
          p.assign(vec2(p.dot(vec2(0.92, -0.38)), p.dot(vec2(0.38, 0.92))));
          const f = length(p.mul(vec2(1, 1.4)))
            .sub(0.34)
            .toVar();
          const b = abs(q.sub(vec2(0, 0.12)))
            .sub(vec2(0.055, 0.66))
            .toConst();
          f.assign(min(f, max(b.x, b.y)));
          const h = q.sub(vec2(0.06, 0.72)).toConst();
          f.assign(min(f, select(h.x.lessThan(0), 1, max(abs(h.y.add(h.x.mul(h.x).mul(0.8)).add(h.x.mul(0.35))).sub(h.x.mul(0.8).oneMinus().mul(0.13)), h.x.sub(0.62)))));
          const w = max(fwidth(f), 0.01).toConst();
          a.assign(smoothstep(w.negate(), w, f).oneMinus());
          If(a.lessThan(0.01), () => {
            Discard();
          });
          o.mulAssign(mix(1, 0.62, uNight));
        });
      If(a.lessThan(0.004), () => {
        Discard();
      });
      return vec4(o.mul(a), a.mul(add.oneMinus()));
    },
  );
};
const heart = (p0) => {
  const p = vec2(abs(p0.x), p0.y.add(0.62)).mul(0.78).toConst();
  const a = p.sub(vec2(0, 1)).toConst();
  const b = p.sub(max(p.x.add(p.y), 0).mul(0.5)).toConst();
  return select(p.x.add(p.y).greaterThan(1), length(p.sub(vec2(0.25, 0.75))).sub(0.3536), sqrt(min(dot(a, a), dot(b, b))).mul(sign(p.x.sub(p.y))));
};
// ---------- Luft um die Kamera: 0 Staub und Pollen, 1 Schirmchen, 2 Blätter im Wind, 3 Blüten im Wind, 4 Schnee, 5 Schneeglitzern, 6 Regen, 7 Regenspritzer ----------
// 8 Blätter aus Kronen, bleiben eine Weile liegen, 9 Blüten aus Kronen. Jede Art hat ihren eigenen kurzen Shader.
export const airMat = (uM) => {
  const uA = uni(0),
    vc = out('vec4', 'vc'),
    vq = out('vec2', 'vq'),
    vr = out('float', 'vr'),
    vsh = out('float', 'vsh'),
    leaf = uM === 2 || uM === 8,
    petal = uM === 3 || uM === 9,
    m = mat(
      () => {
        const iR = at('iR'),
          q = positionGeometry.xy,
          r = iR.w.toVar(),
          t = uTime,
          a = uA.toVar(),
          p = vec3(0).toVar(),
          e = vec4(0).toVar(),
          s = float(0.05).toVar(),
          sh = float(1).toVar(),
          al = vec3(1).toVar(),
          on = float(1).toVar(),
          wv = vec3(0.8, 0, 0.5).mul(uWind).toConst(),
          mid = uM === 4 || uM === 6 ? mix(uC.xz, cameraPosition.xz, 0.3) : uC.xz,
          // in den Kasten um die Kamera falten
          wrap = (o, x, z = x) => {
            const B = vec2(x, z),
              v = mod(o.xz.sub(mid).add(B.mul(0.5)), B)
                .sub(B.mul(0.5))
                .add(mid)
                .toConst();
            return vec3(v.x, 0, v.y);
          },
          fly = (an, n, s) => {
            const a = normalize(select(abs(n.y).lessThan(0.9), cross(n, vec3(0, 1, 0)), cross(n, vec3(1, 0, 0)))).toConst();
            const b = cross(n, a).toConst();
            const C = cos(an).toConst();
            const S = sin(an).toConst();
            const u = a.mul(C).add(b.mul(S)).toConst();
            const v = b.mul(C).sub(a.mul(S)).toConst();
            e.assign(viewMatrix.mul(vec4(p.add(u.mul(q.x).add(v.mul(q.y)).mul(s)), 1)));
            const w = n.toVar();
            If(dot(w, cameraPosition.sub(p)).lessThan(0), () => {
              w.assign(w.negate());
            });
            sh.assign(max(0, dot(w, uDir)).mul(0.65).add(0.6));
          };
        if (uM === 0) {
          p.assign(
            wrap(
              iR.xyz
                .mul(44)
                .add(wv.mul(t).mul(0.16))
                .add(vec3(sin(t.mul(0.21).add(r.mul(30))), 0, cos(t.mul(0.17).add(r.mul(50)))).mul(1.3)),
              44,
            ),
          );
          p.y.assign(
            surf(p.xz)
              .add(0.25)
              .add(iR.y.mul(iR.y).mul(8.5))
              .add(sin(t.mul(0.3).add(r.mul(40))).mul(0.35)),
          );
          const su = sunAt(p).toConst();
          on.assign(step(0.05, su));
          const V = normalize(p.sub(cameraPosition)).toConst();
          const gl = pow(
            sin(t.mul(r.mul(1.6).add(0.7)).add(r.mul(90)))
              .mul(0.5)
              .add(0.5),
            5,
          ).toConst();
          a.mulAssign(
            su
              .mul(gl.mul(0.9).add(0.1))
              .mul(
                pow(max(0, dot(V, uDir)), 3)
                  .mul(0.9)
                  .add(0.45),
              )
              .mul(smoothstep(3, 8, distance(p, cameraPosition))),
          );
          e.assign(viewMatrix.mul(vec4(p, 1)));
          s.assign(iR.x.mul(0.02).add(0.022));
          const m = e.z.negate().mul(uPx).mul(1.5).toConst();
          a.mulAssign(min(1, s.div(m).mul(1.8)));
          s.assign(max(s, m));
          e.xy.addAssign(q.mul(s));
          al.assign(uSunC.mul(select(r.lessThan(0.3), vec3(1, 0.92, 0.45), vec3(1, 0.93, 0.78))));
        } else if (uM === 1) {
          p.assign(
            wrap(
              iR.xyz
                .mul(46)
                .add(wv.mul(t).mul(0.42))
                .add(vec3(sin(t.mul(0.4).add(r.mul(20))), 0, cos(t.mul(0.33).add(r.mul(30)))).mul(0.9)),
              46,
            ),
          );
          p.y.assign(
            surf(p.xz)
              .add(0.5)
              .add(
                mod(
                  iR.y
                    .mul(5)
                    .add(sin(t.mul(0.23).add(r.mul(50))).mul(1.3))
                    .add(t.mul(0.03)),
                  5.5,
                ),
              ),
          );
          e.assign(viewMatrix.mul(vec4(p, 1)));
          s.assign(max(iR.x.mul(0.03).add(0.065), e.z.negate().mul(uPx).mul(2)));
          const R = sin(t.mul(0.9).add(r.mul(30)))
            .mul(0.35)
            .toConst();
          e.xy.addAssign(mat2(cos(R), sin(R), sin(R).negate(), cos(R)).mul(q).mul(s));
          al.assign(lit(p, 0.9).mul(vec3(1.05, 1.02, 0.95)));
          a.mulAssign(smoothstep(2.5, 6, e.z.negate()));
        } else if (uM === 2 || uM === 3) {
          const s0 = uM === 2 ? 0.1 : 0.065;
          const T = iR.y.mul(6).add(9).toConst();
          const cy = t.div(T).add(r).toConst();
          const f = fract(cy).toConst();
          p.assign(
            wrap(
              vec3(iR.x.add(hs(floor(cy).add(r.mul(9)))), 0, iR.z.add(hs(floor(cy).mul(1.7).add(r.mul(5)))))
                .mul(50)
                .add(wv.mul(f).mul(T).mul(0.55))
                .add(vec3(sin(t.mul(1.3).add(r.mul(20))), 0, cos(t.mul(1.1).add(r.mul(30)))).mul(0.55)),
              50,
            ),
          );
          p.y.assign(surf(p.xz).add(mix(8.5, 0.05, f)));
          s.assign(
            smoothstep(0, 0.08, f)
              .mul(smoothstep(0.96, 1, f).oneMinus())
              .mul(s0),
          );
          const w = t.mul(r.mul(2.2).add(1.6)).add(r.mul(40)).toConst();
          const n = normalize(vec3(sin(w).mul(1.1), cos(w.mul(0.7)), cos(w.mul(0.8).add(r.mul(6))))).toConst();
          s.assign(max(s, distance(p, cameraPosition).mul(uPx).mul(step(0.001, s)).mul(1.1)));

          fly(w.mul(0.6), n, s);
        } else if (uM === 8 || uM === 9) {
          // iT = Krone (Ort, Höhe, Halbmesser), iR = Zufall
          const iT = at('iT'),
            [T0, T1, f0, s0] = uM === 8 ? [70, 30, 4.5, 0.115] : [34, 0, 6, 0.07];
          const T = iR.y.mul(T1).add(T0).toConst();
          const cy = t.div(T).add(r).toConst();
          const i = floor(cy).toConst();
          const f = fract(cy).mul(T).toConst();
          const h = h3(i.mul(3.7).add(r.mul(97)).add(iR.x.mul(31))).toConst();
          const an = h.x.mul(6.283).toConst();
          const R = iT.w.mul(sqrt(h.y)).toConst();
          const o = iT.xz.add(vec2(cos(an), sin(an)).mul(R)).toConst();
          const y0 = gnd(iT.xz)
            .add(iT.y.mul(h.z.mul(0.35).add(0.75)))
            .toConst();
          const fall = h.z.mul(3).add(f0).toConst();
          const dr = normalize(wv.xz).mul(h.x.mul(1.9).add(0.5)).mul(uWind).toConst();
          const en = o.add(dr).toConst();
          const g = surf(en).toVar();
          const u = f.div(fall).clamp().toConst();
          const k = u.mul(u).mul(0.4).add(u.mul(0.6)).toConst();
          const z = mix(o, en, u)
            .add(
              vec2(sin(f.mul(2.1).add(r.mul(30))), cos(f.mul(1.7).add(r.mul(20))))
                .mul(0.38)
                .mul(sin(u.mul(3.14))),
            )
            .toConst();
          p.assign(vec3(z.x, mix(y0, g.add(0.035), k), z.y));
          s.assign(iR.z.mul(0.5).add(0.75).mul(s0));
          const w = f.mul(r.mul(2).add(2.2)).add(r.mul(40)).toConst();
          const rest = vec3(0, 1, 0).toVar();
          const ro = roof(en).toConst();
          If(ro.a.greaterThan(0.5).and(ro.x.greaterThan(g.sub(0.05))), () => {
            rest.assign(normalize(vec3(ro.y, sqrt(max(0.05, ro.y.mul(ro.y).oneMinus().sub(ro.z.mul(ro.z)))), ro.z)));
          })
            .ElseIf(g.lessThanEqual(WET), () => {
              p.xz.addAssign(vec2(0.05, 0.03).mul(max(0, f.sub(fall))));
              p.y.addAssign(sin(t.mul(1.4).add(r.mul(9))).mul(0.012));
              If(gnd(p.xz).greaterThan(SHORE), () => {
                s.assign(0);
              });
            })
            .Else(() => {
              const um = wuv(en).toConst();
              const m1 = uM1.sample(um).level(0).toConst();
              If(m1.r.lessThan(0.3).and(m1.g.lessThan(0.3)).and(uM2.sample(um).level(0).g.lessThan(0.3)), () => {
                g.addAssign(h.y.mul(0.2).add(0.1));
              });
              rest.assign(normalize(vec3(gnd(en.sub(vec2(0.4, 0))).sub(gnd(en.add(vec2(0.4, 0)))), 0.8, gnd(en.sub(vec2(0, 0.4))).sub(gnd(en.add(vec2(0, 0.4)))))));
              p.y.assign(mix(y0, g.add(0.035), k));
            });
          const n = normalize(mix(vec3(sin(w).mul(1.1), cos(w.mul(0.7)), cos(w.mul(0.8).add(r.mul(6)))), rest, smoothstep(0.9, 1, u))).toConst();
          p.addAssign(rest.mul(0.03).mul(step(1, u)));
          s.mulAssign(smoothstep(0, 0.6, f).mul(smoothstep(T.sub(2.5), T, f).oneMinus()));
          s.assign(max(s, distance(p, cameraPosition).mul(uPx).mul(step(0.001, s)).mul(1.1)));

          fly(mix(w.mul(0.6), r.mul(30), step(1, u)), n, s);
        } else if (uM === 4) {
          const h = uBox.mul(0.6).toConst();
          const z = pow(iR.w, 3).toConst();
          const v = z.mul(1.1).add(0.75).toConst();
          p.assign(
            wrap(
              iR.xyz
                .mul(uBox)
                .add(wv.mul(t).mul(0.45))
                .add(vec3(sin(t.mul(0.7).add(r.mul(20))), 0, cos(t.mul(0.6).add(r.mul(30)))).mul(z.oneMinus().mul(0.5).add(0.35))),
              uBox,
            ),
          );
          p.y.assign(uC.y.sub(4).add(mod(iR.y.mul(h).sub(t.mul(v)), h)));
          on.assign(step(surf(p.xz), p.y));
          e.assign(viewMatrix.mul(vec4(p, 1)));
          s.assign(z.mul(0.066).add(0.034));
          const m = e.z.negate().mul(uPx).mul(1.35).toConst();
          a.mulAssign(
            min(1, s.div(m).mul(1.9))
              .mul(smoothstep(4, 11, e.z.negate()))
              .mul(z.mul(0.28).add(0.72)),
          );
          s.assign(max(s, m));
          e.xy.addAssign(q.mul(s));
          al.assign(lit(p, 0.7).mul(1.4));
        } else if (uM === 5) {
          p.assign(wrap(iR.xyz.mul(38), 38));
          p.y.assign(surf(p.xz).add(0.05));
          const su = sunAt(p.add(vec3(0, 0.1, 0))).toConst();
          on.assign(step(0.05, su).mul(step(DRY, p.y)));
          const V = normalize(cameraPosition.sub(p)).toConst();
          const H = normalize(V.add(uDir)).toConst();
          const n = normalize(
            h3(r.mul(77).add(iR.x))
              .sub(0.5)
              .add(vec3(0, 0.35, 0)),
          ).toConst();
          const g = pow(max(0, dot(H, n)), 26)
            .add(
              pow(
                sin(
                  t
                    .mul(1.1)
                    .add(r.mul(200))
                    .add(dot(V, vec3(60, 40, 50))),
                )
                  .mul(0.5)
                  .add(0.5),
                30,
              ).mul(0.5),
            )
            .toConst();
          a.mulAssign(su.mul(g));
          on.mulAssign(step(0.02, a));
          e.assign(viewMatrix.mul(vec4(p, 1)));
          s.assign(max(0.035, e.z.negate().mul(uPx).mul(2.2)));
          e.xy.addAssign(q.mul(s));
          al.assign(uSunC.mul(vec3(0.85, 0.95, 1.15)));
        } else if (uM === 6) {
          const h = uBox.mul(0.65).toConst();
          const v = r.mul(7).add(17).toConst();
          p.assign(wrap(iR.xyz.mul(uBox).add(wv.mul(1.3).mul(t)), uBox));
          p.y.assign(uC.y.sub(4).add(mod(iR.y.mul(h).sub(t.mul(v)), h)));
          const g = surf(p.xz).toConst();
          on.assign(step(g, p.y));
          const d = normalize(vec3(wv.x.mul(1.3), v.negate(), wv.z.mul(1.3))).toConst();
          const L = min(r.mul(0.4).add(0.6), p.y.sub(g)).toConst();
          e.assign(viewMatrix.mul(vec4(p, 1)));
          const dv = viewMatrix.mul(vec4(d, 0)).xyz.toConst();
          const sd = normalize(vec2(dv.y, dv.x.negate()).add(0.00001)).toConst();
          const w = max(0.006, e.z.negate().mul(uPx).mul(0.72)).toConst();
          e.xyz.subAssign(dv.mul(L).mul(q.y.mul(0.5).add(0.5)));
          e.xy.addAssign(sd.mul(q.x).mul(w));
          a.mulAssign(smoothstep(3, 14, e.z.negate()).mul(r.mul(0.55).add(0.45)));
          al.assign(uAmb.mul(1.5).add(uSunC.mul(0.4)).add(0.05));
        } else {
          const T = r.mul(0.2).add(0.32).toConst();
          const cy = t.div(T).add(r.mul(7)).toConst();
          const i = floor(cy).toConst();
          const u = fract(cy).toConst();
          p.assign(wrap(h3(mod(i, 997).mul(1.31).add(r.mul(77)).add(iR.x.mul(13))).mul(44), 44));
          p.y.assign(surf(p.xz));
          e.assign(viewMatrix.mul(vec4(p, 1)));
          const D = e.z.negate().toConst();
          If(p.y.lessThanEqual(WET), () => {
            s.assign(u.mul(0.26).add(0.05));
            e.assign(viewMatrix.mul(vec4(p.add(vec3(q.x.mul(s), 0.02, q.y.mul(s))), 1)));
            a.mulAssign(u.oneMinus().mul(0.8));
            r.assign(2);
          }).Else(() => {
            s.assign(max(iR.y.mul(0.05).add(0.06), D.mul(uPx).mul(2.4)));
            e.xy.addAssign(vec2(q.x, q.y.mul(0.8).add(0.7)).mul(s));
            a.mulAssign(
              smoothstep(22, 60, D)
                .oneMinus()
                .mul(smoothstep(8, 16, D)),
            );
            r.assign(u);
          });
          al.assign(uAmb.mul(1.35).add(uSunC.mul(0.4)));
        }
        // Farben der festen Teilchen
        if (leaf) {
          al.assign(
            select(r.lessThan(0.34), vec3(0.62, 0.13, 0.03), select(r.lessThan(0.62), vec3(0.8, 0.33, 0.04), select(r.lessThan(0.86), vec3(0.85, 0.55, 0.08), vec3(0.38, 0.19, 0.06)))).mul(
              lit(p, 0.9),
            ),
          );
        }
        if (petal) {
          al.assign(select(r.lessThan(0.5), vec3(0.93, 0.66, 0.74), vec3(0.95, 0.86, 0.86)).mul(lit(p, 0.9)));
        }
        vc.assign(vec4(al, a));
        vq.assign(q);
        vr.assign(r);
        vsh.assign(sh);

        return select(on.lessThan(0.5).or(a.lessThan(0.004)), OFF, projectionMatrix.mul(e));
      },
      () => {
        const q = vq,
          r = vr,
          d = length(q).toConst(),
          a = vc.a.toVar(),
          o = vc.rgb.mul(vsh).toVar();
        let add = 0;
        if (uM === 0) {
          a.mulAssign(smoothstep(0.1, 1, d).oneMinus());
          add = 0.55;
        } else if (uM === 1) {
          const an = atan(q.x, q.y).toConst();
          const up = step(-0.15, q.y).toConst();
          const f = smoothstep(0.75, 1, d)
            .oneMinus()
            .mul(
              pow(abs(cos(an.mul(9))), 14)
                .mul(0.7)
                .add(0.08),
            )
            .mul(smoothstep(0.05, 0.3, d))
            .mul(up)
            .toVar();
          f.assign(max(f, smoothstep(0.02, 0.055, abs(q.x)).oneMinus().mul(step(-0.62, q.y)).mul(step(q.y, 0.05))));
          const b = smoothstep(0.07, 0.13, length(q.add(vec2(0, 0.7)).mul(vec2(1, 0.6))))
            .oneMinus()
            .toConst();
          a.mulAssign(max(f.mul(0.95), b));
          o.assign(mix(o, o.mul(vec3(0.5, 0.36, 0.2)), b));
        } else if (leaf) {
          const w = q.y.mul(q.y).oneMinus().mul(0.66).mul(q.y.mul(0.3).oneMinus()).toConst();
          If(abs(q.x).greaterThan(w), () => {
            Discard();
          });
          o.mulAssign(select(abs(q.x).lessThan(0.06), 0.72, 1).mul(select(q.x.greaterThan(0), 1.1, 0.88)));
        } else if (petal) {
          const w = sqrt(max(0, q.y.mul(q.y).oneMinus()))
            .mul(0.8)
            .mul(q.y.mul(0.35).add(0.75))
            .toConst();
          If(abs(q.x).greaterThan(w), () => {
            Discard();
          });
          o.mulAssign(q.y.mul(0.2).add(0.86));
        } else if (uM === 4) a.mulAssign(smoothstep(0.25, 1, d).oneMinus());
        else if (uM === 5) {
          const f = max(0, d.oneMinus()).toConst();
          a.mulAssign(
            min(
              1,
              exp(abs(q.x.mul(q.y)).negate().mul(50))
                .mul(f)
                .mul(f)
                .mul(1.5)
                .add(exp(d.negate().mul(d).mul(24))),
            ),
          );
          o.mulAssign(1.6);

          add = 1;
        } else if (uM === 6) {
          a.mulAssign(abs(q.x).oneMinus().mul(q.y.mul(0.5).add(0.5).mul(0.65).add(0.35)).mul(0.85));
        } else {
          If(r.greaterThan(1), () => {
            a.mulAssign(
              smoothstep(0, 0.22, abs(d.sub(0.76)))
                .oneMinus()
                .mul(0.5),
            );
          }).Else(() => {
            const s = smoothstep(0, 0.16, abs(length(q.add(vec2(0, 0.75)).mul(vec2(1, 2.4))).sub(r.mul(0.9))))
              .oneMinus()
              .mul(0.6)
              .mul(r.oneMinus())
              .toVar();
            Loop({ start: -1, end: 1, type: 'int', name: 'i', condition: '<=' }, ({ i }) => {
              const x = float(i).toConst();
              s.addAssign(
                smoothstep(0.03, float(1.2).sub(r).mul(0.2), length(q.sub(vec2(x.mul(r).mul(0.75), float(1.7).sub(abs(x).mul(0.5)).mul(r).mul(r.oneMinus()).mul(2.1).add(-0.75))))).oneMinus(),
              );
            });
            a.mulAssign(min(1, s).mul(0.6).mul(r.mul(r).oneMinus()));
          });
        }
        Discard(a.lessThan(0.004));
        return vec4(o.mul(a), a.mul(1 - add));
      },
    );
  m.uA = uA;
  return m;
};
// ---------- Am Ort: 0 Schmetterling, 1 Biene, 2 Libelle, 3 Glühwürmchen, 4 sein Schein, 5 Falter, 6 Funken, 7 Schmiedefunken, 8 Traufe ----------
export const critterMat = () => {
  const uK = uniformArray(new Array(9).fill(0), 'float').setGroup(renderGroup),
    vc = out('vec4', 'vc'),
    vq = out('vec2', 'vq'),
    vk = out('float', 'vk'),
    vr = out('float', 'vr'),
    vu = out('float', 'vu'),
    m = mat(
      () => {
        const iA = at('iA'),
          iB = at('iB'),
          q = positionGeometry.xy.toVar(),
          c = vec4(1).toVar(),
          u = float(0).toVar(),
          r = iB.x,
          t = uTime,
          gl_Position = OFF.toVar(),
          clip = (e) => gl_Position.assign(projectionMatrix.mul(e)),
          spot = (i, R) => {
            const h = h3(mod(i, 997).mul(5.31).add(r.mul(83))).toConst();
            const a = h.x.mul(6.283).toConst();
            return vec3(iA.x.add(cos(a).mul(R).mul(sqrt(h.y))), 0, iA.z.add(sin(a).mul(R).mul(sqrt(h.y))));
          },
          wings = (p, f, b, s) => {
            const ri = normalize(cross(f, vec3(0, 1, 0))).toConst();
            const up = cross(ri, f).toConst();
            const o = f
              .mul(q.y)
              .add(
                ri
                  .mul(q.x)
                  .mul(cos(b))
                  .add(up.mul(abs(q.x)).mul(sin(b))),
              )
              .toConst();
            const n = normalize(up.mul(cos(b)).sub(ri.mul(sign(q.x.add(0.001))).mul(sin(b)))).toVar();
            If(dot(n, cameraPosition.sub(p)).lessThan(0), () => {
              n.assign(n.negate());
            });
            c.assign(vec4(lit(p, max(0, dot(n, uDir)).mul(0.65).add(0.35)), c.a));

            clip(viewMatrix.mul(vec4(p.add(o.mul(max(s, distance(p, cameraPosition).mul(uPx).mul(2)))), 1)));
          };
        const k = int(iA.w.add(0.5)).toConst();
        const am = uK.element(k).toConst();
        If(am.greaterThanEqual(0.02).and(fract(r.mul(7.31)).lessThanEqual(am.add(0.02))), () => {
          If(k.equal(0), () => {
            const T = r.mul(4).add(4.5).toConst();
            const cy = t.div(T).add(r.mul(9)).toConst();
            const i = floor(cy).toConst();
            const f = fract(cy).toConst();
            const m = smoothstep(0, 0.62, f).toConst();
            const a = spot(i, iB.y).toVar();
            const b = spot(i.add(1), iB.y).toVar();
            const p = mix(a, b, m).toVar();
            const air = sin(m.mul(3.14159)).toConst();
            p.y.assign(
              surf(p.xz)
                .add(iB.z)
                .add(air.mul(hs(i.add(r)).mul(0.7).add(0.5)))
                .add(air.mul(0.22).mul(sin(t.mul(5.3).add(r.mul(30))))),
            );
            p.xz.addAssign(
              vec2(sin(t.mul(3.7).add(r.mul(20))), cos(t.mul(3.1).add(r.mul(40))))
                .mul(0.28)
                .mul(air),
            );
            const d = b
              .sub(a)
              .add(
                vec3(sin(t.mul(2.3).add(r.mul(9))), 0, cos(t.mul(2).add(r.mul(8))))
                  .mul(1.2)
                  .mul(air),
              )
              .add(vec3(0.01, 0, 0))
              .toConst();
            const be = float(
              select(
                air.greaterThan(0.06),
                sin(t.mul(24).add(r.mul(50)))
                  .mul(1.05)
                  .add(0.25),
                sin(t.mul(1.7).add(r.mul(30)))
                  .mul(0.62)
                  .add(0.75),
              ),
            ).toConst();
            wings(p, normalize(vec3(d.x, air.mul(0.4), d.z)), be, iB.w);
          })
            .ElseIf(k.equal(1), () => {
              const T = r.mul(2.5).add(3.2).toConst();
              const cy = t.div(T).add(r.mul(9)).toConst();
              const i = floor(cy).toConst();
              const f = fract(cy).toConst();
              const home = mod(i, 2).toConst();
              const h = h3(mod(i, 997).mul(3.1).add(r.mul(50)))
                .sub(0.5)
                .toConst();
              const z = iB.yz.add(h.xz.mul(2.4)).toConst();
              const Bp = vec3(z.x, surf(z).add(0.45).add(h.y.mul(0.3)), z.y).toConst();
              const A = iA.xyz
                .add(
                  h3(r.mul(71))
                    .sub(0.5)
                    .mul(vec3(1.7, 0.35, 0.4)),
                )
                .toConst();
              const a = select(home.lessThan(0.5), A, Bp).toVar();
              const b = select(home.lessThan(0.5), Bp, A).toVar();
              If(iB.w.greaterThan(0.5), () => {
                a.assign(
                  A.add(
                    h3(mod(i, 997).add(r.mul(9)))
                      .sub(0.5)
                      .mul(vec3(2.2, 1, 1.6)),
                  ),
                );
                b.assign(
                  A.add(
                    h3(mod(i, 997).add(1).add(r.mul(9)))
                      .sub(0.5)
                      .mul(vec3(2.2, 1, 1.6)),
                  ),
                );
              });
              const m = smoothstep(0, 0.8, f).toConst();
              const p = mix(a, b, m).toVar();
              p.y.addAssign(sin(m.mul(3.14)).mul(0.7));
              p.addAssign(vec3(sin(t.mul(6).add(r.mul(20))), sin(t.mul(7.3).add(r.mul(40))), cos(t.mul(5.1).add(r.mul(60)))).mul(0.09));
              const e = viewMatrix.mul(vec4(p, 1)).toVar();
              const d = viewMatrix.mul(vec4(b.sub(a), 0)).xy.toConst();
              const s = max(0.075, e.z.negate().mul(uPx).mul(2.2)).toConst();
              If(d.x.lessThan(0), () => {
                q.x.assign(q.x.negate());
              });
              e.xy.addAssign(positionGeometry.xy.mul(s));
              c.assign(vec4(lit(p, 0.8), 1));
              clip(e);
            })
            .ElseIf(k.equal(2), () => {
              const T = r.mul(1.3).add(1.5).toConst();
              const cy = t.div(T).add(r.mul(9)).toConst();
              const i = floor(cy).toConst();
              const f = fract(cy).toConst();
              const m = smoothstep(0, 0.42, f).toConst();
              const a = spot(i, iB.y).toVar();
              const b = spot(i.add(1), iB.y).toVar();
              const p = mix(a, b, m).toVar();
              p.y.assign(
                max(WL, gnd(p.xz))
                  .add(0.35)
                  .add(mix(hs(i.add(r)), hs(i.add(1).add(r)), m).mul(0.55))
                  .add(sin(t.mul(3).add(r.mul(9))).mul(0.05)),
              );
              const an = t.mul(0.25).add(r.mul(20)).toConst();
              const d = mix(b.sub(a), vec3(cos(an), 0, sin(an)), smoothstep(0.4, 0.7, f)).toConst();
              wings(
                p,
                normalize(vec3(d.x.add(0.001), 0.001, d.z.add(0.001))),
                sin(t.mul(70).add(r.mul(9)))
                  .mul(0.38)
                  .add(0.12),
                iB.w,
              );
            })
            .ElseIf(k.equal(3).or(k.equal(4)), () => {
              const p = iA.xyz
                .add(
                  vec3(
                    sin(t.mul(0.23).add(r.mul(40)))
                      .mul(1.7)
                      .add(sin(t.mul(0.61).add(r.mul(17))).mul(0.55)),
                    0,
                    cos(t.mul(0.19).add(r.mul(60)))
                      .mul(1.7)
                      .add(cos(t.mul(0.53).add(r.mul(23))).mul(0.55)),
                  ),
                )
                .toVar();
              p.y.assign(
                surf(p.xz)
                  .add(0.35)
                  .add(iB.z)
                  .add(sin(t.mul(0.47).add(r.mul(31))).mul(0.32))
                  .add(sin(t.mul(1.3).add(r.mul(50))).mul(0.12)),
              );
              const P = fract(r.mul(13)).mul(3).add(3.2).toConst();
              const v = fract(t.div(P).add(r.mul(5))).toConst();
              const pu = smoothstep(0, 0.18, v)
                .mul(smoothstep(0.28, 0.72, v).oneMinus())
                .toConst();
              c.a.assign(pu);
              If(pu.greaterThanEqual(0.01), () => {
                If(k.equal(3), () => {
                  const e = viewMatrix.mul(vec4(p, 1)).toVar();
                  e.xy.addAssign(q.mul(max(0.17, e.z.negate().mul(uPx).mul(5))));
                  clip(e);
                }).ElseIf(roof(p.xz).a.lessThanEqual(0.5), () => {
                  const z = p.xz.add(q.mul(1.15)).toConst();
                  clip(viewMatrix.mul(vec4(z.x, max(gnd(z), WL).add(0.17), z.y, 1)));
                });
              });
            })
            .ElseIf(k.equal(5), () => {
              const w = t.mul(r.add(1.3)).mul(1.6).add(r.mul(40)).toConst();
              const R = pow(
                sin(t.mul(0.7).add(r.mul(30)))
                  .mul(0.5)
                  .add(0.5),
                2,
              )
                .mul(0.3)
                .add(0.17)
                .toConst();
              const p = iA.xyz
                .add(
                  vec3(
                    cos(w).mul(R),
                    sin(w.mul(1.31).add(r.mul(9)))
                      .mul(0.2)
                      .add(0.05),
                    sin(w).mul(R),
                  ),
                )
                .add(vec3(sin(t.mul(9).add(r.mul(7))), sin(t.mul(11)), cos(t.mul(8).add(r.mul(5)))).mul(0.03))
                .toVar();
              const d = normalize(vec3(sin(w).negate(), 0.35, cos(w))).toConst();
              wings(p, d, sin(t.mul(31).add(r.mul(60))), iB.w);
              c.addAssign(vec4(vec3(1.5, 0.95, 0.42).mul(uNight).mul(0.8), 0));
            })
            .ElseIf(k.equal(6), () => {
              const T = r.mul(1.4).add(1.5).toConst();
              const cy = t.div(T).add(r.mul(9)).toConst();
              const i = mod(floor(cy), 997).toConst();
              u.assign(fract(cy));
              const h = h3(i.mul(2.7).add(r.mul(60))).toConst();
              const p = iA.xyz
                .add(
                  vec3(
                    h.x
                      .sub(0.5)
                      .mul(0.5)
                      .add(
                        sin(u.mul(7).add(r.mul(30)))
                          .mul(0.16)
                          .mul(u),
                      ),
                    u.mul(h.y.mul(1.5).add(1.1)),
                    h.z
                      .sub(0.5)
                      .mul(0.5)
                      .add(
                        cos(u.mul(6).add(r.mul(20)))
                          .mul(0.16)
                          .mul(u),
                      ),
                  ),
                )
                .add(vec3(0.8, 0, 0.5).mul(uWind).mul(u).mul(u).mul(0.55))
                .toVar();
              const e = viewMatrix.mul(vec4(p, 1)).toVar();
              const s = max(u.mul(0.5).oneMinus().mul(0.028), e.z.negate().mul(uPx).mul(1.3)).toConst();
              e.xy.addAssign(q.mul(vec2(1, 1.5)).mul(s));
              c.a.assign(smoothstep(0.35, 1, u).oneMinus().mul(step(0.25, h.y)));
              clip(e);
            })
            .ElseIf(k.equal(7), () => {
              const T = float(1.35).toConst();
              const cy = t.div(T).add(iB.y).toConst();
              const i = mod(floor(cy), 997).toConst();
              u.assign(fract(cy).mul(T).div(0.62));
              If(u.lessThanEqual(1).and(hs(i.add(iB.y.mul(9))).greaterThanEqual(0.3)), () => {
                const h = h3(i.mul(2.7).add(r.mul(60))).toConst();
                const a = h.x.mul(6.283).toVar();
                const v = vec3(cos(a).mul(h.y.mul(1.5).add(0.6)), h.z.mul(1.9).add(1.2), sin(a).mul(h.y.mul(1.5).add(0.6))).toConst();
                const m = u.mul(0.62).toConst();
                const p = iA.xyz.add(v.mul(m)).toVar();
                p.y.subAssign(m.mul(4.4).mul(m));
                const e = viewMatrix.mul(vec4(p, 1)).toVar();
                const d = normalize(viewMatrix.mul(vec4(v.sub(vec3(0, m.mul(8.8), 0)), 0)).xy.add(0.0001)).toConst();
                const s = max(0.014, e.z.negate().mul(uPx).mul(0.9)).toConst();
                e.xy.addAssign(vec2(d.y, d.x.negate()).mul(q.x).add(d.mul(q.y).mul(3.2)).mul(s));
                c.a.assign(u.mul(u).oneMinus());
                clip(e);
              });
            })
            .Else(() => {
              const T = r.mul(2.3).add(1.1).toConst();
              const v = fract(t.div(T).add(r.mul(7))).toConst();
              const h = max(0, iA.y.sub(iB.y)).toConst();
              const tf = sqrt(h.mul(2).div(9)).div(T).toConst();
              const g0 = float(0.4).toConst();
              const p = iA.xyz.toVar();
              c.assign(vec4(uAmb.mul(1.3).add(uSunC.mul(0.5)), 1));
              If(v.lessThan(g0), () => {
                p.y.subAssign(v.mul(0.05));
                const e = viewMatrix.mul(vec4(p, 1)).toVar();
                const s = max(smoothstep(0, g0, v).mul(0.034), e.z.negate().mul(uPx).mul(0.9).mul(step(0.2, v))).toConst();
                e.xy.addAssign(q.mul(s).mul(vec2(0.8, 1.2)));
                clip(e);
              })
                .ElseIf(v.lessThan(g0.add(tf)), () => {
                  const m = v.sub(g0).mul(T).toConst();
                  p.y.subAssign(m.mul(4.5).mul(m));
                  const e = viewMatrix.mul(vec4(p, 1)).toVar();
                  e.xy.addAssign(q.mul(vec2(max(0.012, e.z.negate().mul(uPx).mul(0.6)), m.mul(0.13).add(0.05))));
                  clip(e);
                })
                .Else(() => {
                  const m = v.sub(g0).sub(tf).mul(T).div(0.3).toConst();
                  If(m.lessThanEqual(1), () => {
                    const s = m.mul(0.13).add(0.05).toConst();
                    c.a.assign(m.oneMinus());
                    u.assign(1);
                    clip(viewMatrix.mul(vec4(p.x.add(q.x.mul(s)), iB.y.add(0.03), p.z.add(q.y.mul(s)), 1)));
                  });
                });
            });
        });
        vc.assign(c);
        vq.assign(q);
        vk.assign(iA.w);
        vr.assign(r);
        vu.assign(u);

        return gl_Position;
      },
      () => {
        const q = vq,
          r = vr,
          u = vu,
          // gedrehte Ellipse: kleiner 1 ist innen
          el = (p0, o, s, a) => {
            const C = Math.cos(a),
              S = Math.sin(a);
            const p = p0.sub(o).toConst();
            return length(vec2(p.x.mul(C).add(p.y.mul(S)), p.y.mul(C).sub(p.x.mul(S))).div(s));
          };
        const k = int(vk.add(0.5)).toConst();
        const x = abs(q.x).toConst();
        const a = float(1).toVar();
        const add = float(0).toVar();
        const o = vc.rgb.toVar();
        const d = length(q).toConst();
        const ff = max(0, d.oneMinus()).toConst();
        const y = vec2(x, q.y).toConst();
        If(k.equal(0), () => {
          const A = el(y, vec2(0.5, 0.32), vec2(0.52, 0.4), 0.55).toConst();
          const B = el(y, vec2(0.38, -0.38), vec2(0.38, 0.36), -0.3).toConst();
          const w = min(A, B).toConst();
          const bo = x.lessThan(0.055).and(abs(q.y).lessThan(0.62)).toConst();
          If(w.greaterThan(1).and(bo.not()), () => {
            Discard();
          });
          const h = fract(r.mul(5.17)).toConst();
          const m = select(
            h.lessThan(0.24),
            vec3(0.93, 0.8, 0.2),
            select(h.lessThan(0.44), vec3(0.9, 0.89, 0.82), select(h.lessThan(0.64), vec3(0.28, 0.45, 0.86), select(h.lessThan(0.86), vec3(0.86, 0.3, 0.06), vec3(0.9, 0.62, 0.28)))),
          ).toVar();
          const e = smoothstep(0.7, 0.92, w).toConst();
          m.assign(mix(m, select(h.greaterThan(0.24).and(h.lessThan(0.44)), m.mul(0.75), vec3(0.1, 0.06, 0.05)), e.mul(select(h.lessThan(0.24), 0.35, 0.9))));
          If(h.greaterThan(0.64).and(h.lessThan(0.86)), () => {
            const s = length(vec2(x.sub(0.66), q.y.sub(0.48))).toConst();
            m.assign(mix(m, select(s.lessThan(0.07), vec3(0.05, 0.05, 0.1), vec3(0.35, 0.5, 0.9)), step(s, 0.14)));
          });
          o.mulAssign(select(bo, vec3(0.07, 0.05, 0.04), m));
        })
          .ElseIf(k.equal(1), () => {
            const b = el(q, vec2(0, -0.1), vec2(0.62, 0.36), 0).toConst();
            const w = el(q, vec2(-0.05, 0.42), vec2(0.24, 0.44), 0.3).toConst();
            If(b.lessThan(1), () => {
              o.mulAssign(select(sin(q.x.mul(13)).greaterThan(0.15).or(q.x.greaterThan(0.42)), vec3(0.12, 0.07, 0.03), vec3(0.95, 0.6, 0.09)));
            })
              .ElseIf(w.lessThan(1), () => {
                a.assign(0.38);
                o.mulAssign(1.2);
              })
              .Else(() => {
                Discard();
              });
          })
          .ElseIf(k.equal(2), () => {
            const A = el(y, vec2(0.52, 0.34), vec2(0.5, 0.1), 0.16).toConst();
            const B = el(y, vec2(0.48, 0.12), vec2(0.46, 0.11), -0.14).toConst();
            const bo = x
              .lessThan(0.06)
              .and(q.y.greaterThan(-0.95))
              .and(q.y.lessThan(0.5))
              .or(length(q.sub(vec2(0, 0.5))).lessThan(0.1))
              .toConst();
            If(bo, () => {
              o.mulAssign(
                select(r.lessThan(0.5), vec3(0.05, 0.42, 0.62), select(r.lessThan(0.75), vec3(0.1, 0.5, 0.28), vec3(0.7, 0.13, 0.07))).mul(select(fract(q.y.mul(5)).lessThan(0.18), 0.4, 1.3)),
              );
            })
              .ElseIf(min(A, B).lessThan(1), () => {
                a.assign(0.34);
                o.assign(o.mul(1.1).add(uSunC.mul(0.12)));
              })
              .Else(() => {
                Discard();
              });
          })
          .ElseIf(k.equal(3), () => {
            a.assign(vc.a.mul(exp(d.negate().mul(d).mul(38)).mul(1.5).add(ff.mul(ff).mul(ff).mul(0.42))));
            o.assign(vec3(2.625, 3.075, 0.78));
            add.assign(1);
          })
          .ElseIf(k.equal(4), () => {
            a.assign(vc.a.mul(ff).mul(ff).mul(0.17));
            o.assign(vec3(0.62, 0.95, 0.2));
            add.assign(1);
          })
          .ElseIf(k.equal(5), () => {
            const A = el(y, vec2(0.45, 0.05), vec2(0.5, 0.42), 0.5).toConst();
            If(A.greaterThan(1).and(x.lessThan(0.09).and(abs(q.y).lessThan(0.5)).not()), () => {
              Discard();
            });
            o.mulAssign(vec3(0.62, 0.54, 0.42).mul(select(x.lessThan(0.09), 0.6, 1)));
          })
          .ElseIf(k.equal(6).or(k.equal(7)), () => {
            a.assign(vc.a.mul(smoothstep(0.1, 1, d).oneMinus()));
            o.assign(mix(vec3(2.6, 1.5, 0.42), vec3(2.2, 0.42, 0.07), u.mul(1.2).clamp()).mul(1.3));
            add.assign(1);
          })
          .Else(() => {
            a.assign(select(u.lessThan(0.5), smoothstep(0.3, 1, d).oneMinus().mul(0.75), vc.a.mul(smoothstep(0, 0.2, abs(d.sub(0.78))).oneMinus()).mul(0.5)));
          });
        If(a.lessThan(0.004), () => {
          Discard();
        });
        return vec4(o.mul(a), a.mul(add.oneMinus()));
      },
    );
  m.uK = uK;
  return m;
};
// ---------- Dunst über dem Wasser ----------
export const mistMat = () => {
  const uA = uni(0),
    vq = out('vec2', 'vq'),
    vw = out('vec3', 'vw'),
    vs = out('float', 'vs'),
    va = out('float', 'va'),
    m = mat(
      () => {
        const iA = at('iA'),
          s = at('iB', 'float'),
          q = positionGeometry.xy,
          t = uTime;
        const o = vec3(iA.x.add(sin(t.mul(0.035).add(s.mul(40))).mul(1.9)), WL, iA.z.add(cos(t.mul(0.031).add(s.mul(60))).mul(1.9))).toConst();
        const V = cameraPosition.sub(o).toVar();
        const D = length(V).toConst();
        V.divAssign(D);
        const si = normalize(cross(vec3(0, 1, 0), V)).toConst();
        const up = normalize(mix(cross(V, si), vec3(0, 1, 0), 0.55)).toConst();
        va.assign(
          uA.mul(smoothstep(5, 14, D)).mul(
            sin(t.mul(0.12).add(s.mul(30)))
              .mul(0.35)
              .add(0.65),
          ),
        );
        const w = o
          .add(si.mul(q.x).mul(iA.w))
          .add(up.mul(q.y.mul(0.5).add(0.38)).mul(iA.y))
          .toConst();
        vq.assign(q);
        vw.assign(w);
        vs.assign(s);
        return projectionMatrix.mul(viewMatrix).mul(vec4(w, 1));
      },
      () => {
        const q = vq,
          w = vw,
          s = vs;
        const n = fb(
          vec2(w.x.add(w.z), w.y.mul(2.6))
            .mul(0.5)
            .add(vec2(uTime.mul(0.055).add(s.mul(20)), uTime.negate().mul(0.02))),
        )
          .mul(0.65)
          .add(vn(q.mul(2.1).add(s.mul(50)).sub(uTime.mul(0.05))).mul(0.35))
          .toConst();
        const d = length(q.mul(vec2(1, 0.95))).toConst();
        const k = smoothstep(0.15, 1, d)
          .oneMinus()
          .mul(smoothstep(0.22, 0.72, n))
          .mul(smoothstep(-0.02, 0.45, w.y.sub(uHt.sample(wuv(w.xz)).level(0).r)))
          .mul(va)
          .mul(0.42)
          .toConst();
        If(k.lessThan(0.004), () => {
          Discard();
        });
        return vec4(
          uAmb
            .mul(0.95)
            .add(uSunC.mul(0.2).mul(pool(w)))
            .mul(k),
          k,
        );
      },
    );
  m.uA = uA;
  return m;
};
// ---------- Dachkarte: Blick von oben, Zeile 0 liegt am Rand mit kleinstem z ----------
export const topMat = () => {
  const m = Object.assign(new T.NodeMaterial(), { name: 'dachkarte' }),
    w = varying(modelWorldMatrix.mul(vec4(positionGeometry, 1)).xyz, 'vw'),
    n = varying(attribute('normal', 'vec4').xyz, 'vn_');
  m.side = T.DoubleSide;
  m.fog = false;
  m.vertexNode = vec4(w.x.div(SIZE / 2), w.z.div(-SIZE / 2), w.y.add(10).div(60).mul(-0.9).add(0.95), 1);
  m.fragmentNode = Fn(() => {
    const a = normalize(n).toConst(),
      s = select(a.y.lessThan(0), -1, 1);
    return vec4(w.y, a.x.mul(s), a.z.mul(s), 1);
  })();
  return m;
};
