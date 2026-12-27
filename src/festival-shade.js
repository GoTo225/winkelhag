// Shader des Festes in TSL: Wimpel und Girlanden, Himmelslaternen, Feuerwerk
import * as T from '../vendor/three.webgpu.js';
import {
  Fn,
  If,
  attribute,
  cameraProjectionMatrix,
  cameraViewMatrix,
  cos,
  diffuseColor,
  exp,
  float,
  floor,
  fract,
  int,
  length,
  max,
  mix,
  normalLocal,
  normalize,
  positionGeometry,
  pow,
  select,
  sign,
  sin,
  smoothstep,
  sqrt,
  step,
  transformNormalToView,
  uniform,
  uniformArray,
  varying,
  varyingProperty,
  vec2,
  vec3,
  vec4,
} from '../vendor/three.tsl.js';
import { U, h22, lampL } from './shade.js';
const { uTime, uNight, uWet, uWind } = U;
// aS: x schwingt am Seil, y flattert, z Takt. aK: Art, 1 leuchtet, 2 Stoff
export function festStoff() {
  const m = new T.MeshStandardNodeMaterial({ roughness: 0.85, metalness: 0, side: T.DoubleSide, shadowSide: T.DoubleSide }),
    vW = varyingProperty('vec3', 'vW'),
    vK = varyingProperty('float', 'vK'),
    vF = varyingProperty('float', 'vF'),
    vN = varying(transformNormalToView(normalLocal), 'vFN');
  m.name = 'fest';
  m.positionNode = Fn(() => {
    const aS = attribute('aS', 'vec3'),
      f = uTime.mul(uWind.mul(0.5).add(0.9)).toConst(),
      z = aS.z,
      q = aS.y,
      a = f.mul(3.1).add(z).sub(q.mul(2.6)).toConst(),
      t = positionGeometry
        .add(
          vec3(
            sin(f.mul(0.83).add(z)).add(sin(f.mul(1.9).add(z.mul(2))).mul(0.4)),
            sin(f.mul(1.13).add(z.mul(1.7))).mul(0.45),
            cos(f.mul(0.71).add(z.mul(1.3))),
          )
            .mul(aS.x)
            .mul(0.09)
            .mul(uWind.mul(0.6).add(0.5)),
        )
        .add(
          vec3(
            sin(a).add(sin(a.mul(2.3).add(1)).mul(0.35)),
            q
              .mul(0.55)
              .mul(sin(a.mul(0.7).add(2)))
              .add(q.mul(0.25)),
            cos(a.mul(0.87).add(z)),
          )
            .mul(q)
            .mul(0.085)
            .mul(uWind.mul(0.85).add(0.35)),
        )
        .toConst();
    vW.assign(t);
    vK.assign(attribute('aK', 'float'));
    vF.assign(sin(uTime.mul(uWind.add(2.8)).add(z).sub(q.mul(2.6))).mul(q));
    return t;
  })();
  m.colorNode = vec4(varying(attribute('color', 'vec3'), 'vC').mul(vF.mul(0.22).add(1)).mul(uWet.mul(0.25).oneMinus()), 1);
  m.normalNode = Fn(() => {
    const n = normalize(vN).toVar();
    If(vK.greaterThan(1.5).and(vK.lessThan(2.5)), () => {
      n.assign(normalize(n.mul(sign(n.z)).add(vec3(0, 0.5, 0))));
    });
    return n;
  })();
  m.emissiveNode = Fn(() => {
    const c = diffuseColor.rgb;
    return select(
      vK.greaterThan(0.5).and(vK.lessThan(1.5)),
      c.mul(
        uNight
          .mul(vec3(2.3, 1.5, 0.85))
          .mul(sin(uTime.mul(5).add(vW.x.mul(9))).mul(0.1).add(0.9))
          .add(0.18),
      ),
      c.mul(vec3(0.1).mul(step(1.5, vK)).add(vec3(0.55, 0.33, 0.16).mul(uNight).mul(0.5)).add(lampL(vW.xz).mul(0.35))),
    );
  })();
  return m;
}
// uO: Mitte und Umkreis des Festes, uA: wie viele schon fliegen
export function himmelslaternen() {
  const uO = uniform(new T.Vector4()),
    uA = uniform(0),
    y = varyingProperty('float', 'vy'),
    k = varyingProperty('float', 'vk'),
    c = varyingProperty('vec3', 'vc'),
    m = new T.NodeMaterial();
  m.name = 'himmelslaternen';
  m.side = T.DoubleSide;
  m.fog = false;
  Object.assign(m.userData, { uO, uA });
  m.vertexNode = Fn(() => {
    const iR = attribute('iR', 'vec4'),
      s = uTime
        .div(iR.w.mul(26).add(30))
        .add(iR.x.mul(7))
        .toConst(),
      t = fract(s).toConst(),
      r = h22(iR.yz.mul(91).add(floor(s).mul(3.7))).toConst();
    y.assign(positionGeometry.y.div(0.62));
    k.assign(sin(uTime.mul(iR.z.mul(4).add(4)).add(iR.w.mul(50))).mul(0.15).add(0.85));
    c.assign(mix(vec3(1, 0.55, 0.18), mix(vec3(1, 0.72, 0.36), vec3(1, 0.42, 0.26), step(0.75, iR.z)), step(0.4, iR.z)));
    const a = r.x.mul(6.283).toConst(),
      R = sqrt(r.y).mul(uO.w).toConst(),
      h = t.mul(24).add(t.mul(t).mul(16)).add(1.4),
      p = vec3(uO.x.add(cos(a).mul(R)), uO.y.add(h), uO.z.add(sin(a).mul(R))).toVar(),
      w = vec2(0.8, 0.5)
        .mul(t.mul(t))
        .mul(uWind.mul(9).add(16))
        .mul(iR.y.mul(0.6).add(0.7))
        .add(
          vec2(
            sin(uTime.mul(0.31).add(iR.x.mul(40))).add(sin(uTime.mul(0.13).add(iR.w.mul(30)))),
            cos(uTime.mul(0.27).add(iR.y.mul(40))),
          ).mul(t.mul(1.6).add(0.3)),
        )
        .toConst();
    p.addAssign(vec3(w.x, 0, w.y));
    const z = smoothstep(0, 0.05, t)
        .mul(smoothstep(0.86, 1, t).oneMinus())
        .mul(uA)
        .mul(iR.w.mul(0.5).add(0.75))
        .mul(step(iR.x, uA.add(0.05))),
      q = positionGeometry.mul(z).toVar();
    q.x.addAssign(q.y.mul(sin(uTime.mul(0.7).add(iR.w.mul(20))).mul(0.12)));
    return cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(p.add(q), 1));
  })();
  m.fragmentNode = vec4(c.mul(k).mul(mix(2.5, 0.75, smoothstep(0, 0.9, y))), 1);
  return m;
}
// S Raketen zu je n Funken. uP: Ort und Startzeit, uC: Farbe und Art, uD: zweite Farbe und Größe
export function feuerwerk(S, n) {
  const v = () => uniformArray(Array.from({ length: S }, () => new T.Vector4(0, 0, 0, -99))),
    [uP, uC, uD] = [v(), v(), v()],
    q = varyingProperty('vec2', 'vq'),
    c = varyingProperty('vec4', 'vc'),
    m = new T.NodeMaterial();
  Object.assign(m, { name: 'feuerwerk', transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false });
  Object.assign(m.userData, { uP, uC, uD });
  m.vertexNode = Fn(() => {
    const iR = attribute('iR', 'vec4'),
      i = int(iR.x.add(0.5)).toConst(),
      P = uP.element(i).toConst(),
      C = uC.element(i).toConst(),
      D = uD.element(i).toConst(),
      t = uTime.sub(P.w).toConst(),
      rise = 1.15,
      p = P.xyz.toVar(),
      s = float(0).toVar(),
      f = iR.y,
      art = (k) => C.w.greaterThan(k - 0.5).and(C.w.lessThan(k + 0.5));
    q.assign(positionGeometry.xy);
    c.assign(vec4(0));
    // Aufstieg mit Schweif
    If(t.greaterThan(0).and(t.lessThan(rise)).and(f.mul(4).lessThan(1)), () => {
      const e = f.mul(4).toConst(),
        u = t.div(rise).sub(e.mul(0.16)).clamp().toConst(),
        r = u.oneMinus();
      p.y.subAssign(r.mul(r).mul(11));
      p.x.addAssign(sin(u.mul(9).add(D.w.mul(9))).mul(0.18));
      s.assign(e.oneMinus().mul(0.09));
      c.assign(vec4(1, 0.72, 0.35, e.oneMinus()).mul(step(e.mul(0.16), t.div(rise))));
    });
    const a = t.sub(rise).toConst(),
      L = select(art(2), float(2.9), float(1.9)).toConst();
    If(a.greaterThan(0).and(a.lessThan(L)), () => {
      const z = f.mul(2).sub(1).toConst(),
        w = f.mul(n * 2.39996).toConst(),
        rr = sqrt(z.mul(z).oneMinus()),
        h = f.mul(6.2832).toConst(),
        d = vec3(cos(w).mul(rr), z, sin(w).mul(rr)).mul(iR.z.mul(0.14).add(0.86)).toVar();
      If(art(1), () => {
        d.assign(mix(vec3(cos(h), sin(h).mul(0.32), sin(h)), normalize(vec3(cos(w).mul(0.4), z.mul(0.5), sin(w).mul(0.4))).mul(0.42), step(0.72, iR.z)));
      })
        .ElseIf(art(3), () => {
          // Herz, der Kamera zugewandt
          const sh = sin(h).toConst(),
            ex = sh.mul(sh).mul(sh),
            ey = cos(h)
              .mul(13)
              .sub(cos(h.mul(2)).mul(5))
              .sub(cos(h.mul(3)).mul(2))
              .sub(cos(h.mul(4)))
              .div(16),
            X = vec3(cameraViewMatrix.element(0).x, cameraViewMatrix.element(1).x, cameraViewMatrix.element(2).x);
          d.assign(X.mul(ex).add(vec3(0, ey, 0)));
        })
        .ElseIf(C.w.greaterThan(3.5), () => {
          d.mulAssign(mix(1, 0.5, step(0.5, iR.z)));
        });
      p.addAssign(d.mul(D.w).mul(exp(a.mul(-2.6)).oneMinus()));
      p.y.subAssign(select(art(2), float(1.25), float(0.55)).mul(a).mul(a));
      const fade = smoothstep(L.mul(0.45), L, a).oneMinus(),
        tw = select(a.greaterThan(L.mul(0.4)), sin(uTime.mul(22).add(iR.w.mul(80))).mul(0.55).add(0.45), float(1));
      c.assign(vec4(mix(C.rgb, D.rgb, select(C.w.greaterThan(3.5), step(0.5, iR.z), smoothstep(0.2, 0.9, a.div(L)))), fade.mul(tw)));
      s.assign(iR.w.mul(0.05).add(0.075).mul(exp(a.mul(-7)).mul(0.8).add(1)));
    });
    const e = cameraViewMatrix.mul(vec4(p, 1)).toVar();
    e.xy.addAssign(positionGeometry.xy.mul(s).mul(1.5).mul(max(1, e.z.mul(-0.014))));
    return cameraProjectionMatrix.mul(e);
  })();
  m.fragmentNode = Fn(() => vec4(c.rgb.mul(pow(max(0, float(1).sub(length(q))), 2)).mul(c.a).mul(3.4), 1))();
  return m;
}
