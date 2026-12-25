// Gras und Blumen in TSL. Jeder Halm und jede Blüte fragt selbst nach, ob an ihrem Ort etwas wachsen darf (Wege, Häuser, Wasser, Jahreszeit).
import * as T from 'three';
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
  fract,
  mat2,
  max,
  min,
  mix,
  normalGeometry,
  positionGeometry,
  select,
  sin,
  smoothstep,
  step,
  varyingProperty,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { U, WL, fb, grassC, lampL, vn, waldAt, wuv } from './shade.js';
const { uTime, uSeason, uSnow, uWet, uNight, uWind, uHt, uM1, uM2, uEye } = U;
export const vC = varyingProperty('vec3', 'vC'),
  vY = varyingProperty('float', 'vY'),
  vX = varyingProperty('vec2', 'vX'),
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
export function grasMat() {
  const m = new T.MeshLambertNodeMaterial({ side: T.DoubleSide });
  m.name = 'gras';
  m.positionNode = Fn(() => {
    const iP = attribute('iP', 'vec4').toConst(),
      q = iP.xy.toConst(),
      { m1, gy, wa, jo, keep } = ort(q, iP),
      wd = wind(q, iP),
      t = positionGeometry.toVar();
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
    const y = t.y.toConst();
    const an = iP.z.mul(6.28).toConst();
    t.xz.assign(
      mat2(cos(an), sin(an).negate(), sin(an), cos(an))
        .mul(t.xz)
        .mul(
          keep.mul(iP.w.mul(0.6).add(1)).mul(
            smoothstep(50, 120, distance(vec3(q.x, gy, q.y), uEye))
              .mul(0.7)
              .add(1),
          ),
        ),
    );
    t.y.assign(y.mul(tall));
    t.xz.addAssign(wd.mul(y).mul(y).mul(tall));
    t.addAssign(vec3(q.x, gy.sub(0.02), q.y));
    vY.assign(y);
    vX.assign(q);
    vC.assign(
      grassC(q)
        .mul(mix(vec3(0.58, 0.66, 0.72), vec3(1.26, 1.24, 1.08), y))
        .mul(iP.w.mul(0.32).add(0.84)),
    );
    vC.assign(
      mix(
        vC,
        vC.mul(vec3(1.42, 1.22, 0.85)),
        step(0.72, fract(iP.w.mul(7)))
          .mul(y)
          .mul(md.mul(0.5).add(0.4)),
      ),
    );
    return t;
  })();
  m.colorNode = Fn(() => vec4(mix(vC, vec3(0.8, 0.86, 0.95), uSnow.mul(smoothstep(-0.3, 0.6, vY)).mul(0.85)).mul(uWet.mul(0.22).oneMinus()), 1))();
  m.emissiveNode = diffuseColor.rgb.mul(lampL(vX).add(vec3(0.06, 0.055, 0.02).mul(vY).mul(uNight.oneMinus())));
  m.normalNode = oben;
  return m;
}
export function blumenMat() {
  const m = new T.MeshLambertNodeMaterial({ side: T.DoubleSide });
  m.name = 'blume';
  m.positionNode = Fn(() => {
    const iP = attribute('iP', 'vec4').toConst(),
      q = iP.xy.toConst(),
      { m1, m2, gy, wa, keep } = ort(q, iP),
      wd = wind(q, iP),
      t = positionGeometry.toVar();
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
    const part = normalGeometry.x.toVar();
    const y = t.y.toConst();
    const hh = md.mul(0.12).add(0.16).add(iP.z.mul(0.22)).toConst();
    If(li.greaterThan(0.5), () => {
      const s = iP.z
        .mul(0.7)
        .add(1)
        .mul(smoothstep(0.5, 1, uSeason.z))
        .toConst();
      const an = iP.w.mul(40).toConst();
      t.xz.assign(mat2(cos(an), sin(an).negate(), sin(an), cos(an)).mul(t.xz).mul(s).mul(step(0.9, y)));
      t.y.assign(max(gy.add(0.02), WL + 0.015).add(y.sub(1).mul(step(0.9, y)).mul(0.7).mul(iP.z)));
      t.xz.addAssign(q);
    }).Else(() => {
      t.xz.mulAssign(iP.z.mul(0.5).add(1.15).mul(k));
      t.y.assign(select(y.greaterThan(0.9), hh.add(y.sub(1).mul(1.3)).mul(k), y.mul(hh).mul(k)));
      t.xz.addAssign(wd.mul(min(y, 1)).mul(hh));
      t.addAssign(vec3(q.x, gy, q.y));
    });
    vX.assign(q);
    // je Fleck ein Farbklang aus zwei verwandten Tönen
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
      part.assign(1);
    });
    vC.assign(select(part.lessThan(0.5), vec3(0.1, 0.22, 0.03), select(part.lessThan(1.5), f, vec3(0.75, 0.45, 0.05))));
    return t;
  })();
  m.colorNode = vec4(vC, 1);
  m.emissiveNode = diffuseColor.rgb.mul(lampL(vX).add(uNight.oneMinus().mul(0.12)));
  m.normalNode = cameraViewMatrix.mul(vec4(normalGeometry, 0)).xyz.normalize();
  return m;
}
