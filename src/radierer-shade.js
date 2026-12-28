// Werkstoffe des Radierers in TSL: die Schraffur über allem, was weg soll, und der weiche Fleck unter der Maus.
import * as T from '../vendor/three.webgpu.js';
import { Fn, If, Discard, abs, atan, dot, float, fract, fwidth, length, max, mix, positionGeometry, positionWorld, screenCoordinate, select, smoothstep, uniform, varying, vec2, vec3, vec4 } from '../vendor/three.tsl.js';
import { U, WL, lage, vn, wuv } from './shade.js';
// uOrt: Mitte, Radius, Höhe auf einem Dach (unter -50: am Boden). uZug: Richtung, Dehnung, Blickwinkel. uWie: Deckkraft, Druck, Fortschritt
export const FLECK = {
  uOrt: uniform(new T.Vector4(0, 0, 1, -99)),
  uZug: uniform(new T.Vector4(1, 0, 0, 0)),
  uWie: uniform(new T.Vector4(0, 0, 0, 0)),
  uPx: uniform(1), // Bildpunkte des Ziels je Bildpunkt auf dem Schirm
};
const KREIDE = vec3(1, 0.95, 0.84),
  ROT = vec3(0.4, 0.045, 0.02);
// Werte je Objekt: Stärke und Fortschritt, Anker im Bild, Ausschnitt (Mitte, Radius, an)
const LEER = new T.Vector4(),
  je = (f) => uniform(new T.Vector4()).onObjectUpdate(({ object }, n) => f(object?.userData.rad, n.value));
export function reibMat() {
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    wie = je((k, v) => (k ? v.set(k.stark, k.fort, k.ax, k.ay) : v.copy(LEER))),
    reg = je((k, v) => v.copy(k?.reg || LEER));
  m.name = 'radier';
  m.fog = false;
  m.positionNode = lage({ bau: null, decid: 1, leaf: 0, bloom: 0 });
  // Schräge Kreidestriche mit roten dazwischen: hell auf dunkel und dunkel auf hell. Mit dem Reiben wird alles zu Kreide
  m.colorNode = Fn(() => {
    const p = screenCoordinate.xy.div(FLECK.uPx).toConst(),
      w = positionWorld,
      s = fract(p.x.sub(wie.z).add(p.y.add(wie.w)).div(12)).toConst(),
      weich = float(0.07),
      hell = smoothstep(0, weich, s).mul(smoothstep(0.58, float(0.58).add(weich), s).oneMinus()).toConst(),
      rot = smoothstep(0.7, float(0.7).add(weich), s).mul(smoothstep(0.92, float(0.92).add(weich), s).oneMinus()).toConst(),
      // Reiben frisst sich in Flecken durch
      fl = vn(w.xz.mul(1.7).add(vec2(w.y.mul(1.3), w.y.mul(-0.9)))).toConst(),
      ab = smoothstep(fl, fl.add(0.16), wie.y.mul(1.16)).toConst(),
      a = max(hell.mul(0.3), rot.mul(0.8)).toVar();
    If(reg.w.greaterThan(0.5).and(length(w.xz.sub(reg.xy)).greaterThan(reg.z)), () => {
      Discard();
    });
    a.assign(mix(a.add(0.03), 0.58, ab));
    return vec4(mix(mix(KREIDE, ROT, rot.mul(ab.oneMinus())), KREIDE.mul(0.96), ab), a.mul(wie.x));
  })();
  return m;
}
// Scheibe mit genug Ringen, um dem Gelände zu folgen
export function fleckNetz() {
  const g = new T.BufferGeometry(),
    N = 56,
    Q = [0, 0.25, 0.5, 0.75, 0.95, 1.3],
    p = [],
    x = [];
  for (const q of Q) for (let i = 0; i < N; i++) p.push(Math.cos((i / N) * Math.PI * 2) * q, 0, Math.sin((i / N) * Math.PI * 2) * q);
  for (let k = 0; k < Q.length - 1; k++)
    for (let i = 0; i < N; i++) {
      const a = k * N + i,
        b = k * N + ((i + 1) % N);
      x.push(a, a + N, b, b, a + N, b + N);
    }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(x);
  return g;
}
export function fleckMat() {
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide }),
    { uOrt, uZug, uWie, uPx } = FLECK;
  m.name = 'radierfleck';
  m.fog = false;
  const q = varying(positionGeometry.xz, 'vRad');
  m.positionNode = Fn(() => {
    // beim Ziehen gibt er nach: länger in der Richtung, schmaler quer dazu
    const g = positionGeometry.xz,
      l = dot(g, uZug.xy).toConst(),
      v = uZug.xy.mul(l).toConst(),
      p = v.mul(uZug.z.add(1)).add(g.sub(v).mul(uZug.z.mul(0.55).oneMinus())).mul(uOrt.z).add(uOrt.xy).toConst(),
      y = select(uOrt.w.lessThan(-50), max(U.uHt.sample(wuv(p)).level(0).r, WL).add(0.14), uOrt.w.add(0.05));
    return vec3(p.x, y, p.y);
  })();
  m.colorNode = Fn(() => {
    const d = length(q).toConst(),
      px = fwidth(d).mul(uPx).toConst(), // ein Bildpunkt
      br = max(px.mul(3.2), 0.07).toConst(),
      rand = smoothstep(br.oneMinus().sub(px), br.oneMinus().add(px), d).mul(smoothstep(px.negate(), px, d.sub(1)).oneMinus()).toConst(),
      // dunkler Saum innen und außen, damit der Rand auch auf Schnee steht
      saum = smoothstep(px.mul(3.6), px, d.sub(1)).mul(smoothstep(0, px, d.sub(1)))
        .add(smoothstep(px.mul(2.2), 0, abs(d.sub(br.oneMinus()))).mul(0.7))
        .clamp()
        .toConst(),
      innen = smoothstep(px, px.negate(), d.sub(1)).toConst(),
      korn = vn(q.mul(uOrt.z).mul(7).add(uOrt.xy.mul(1.5))).toConst(),
      // gewölbt wie weicher Gummi: zum Rand hin heller, gedrückt satter
      leib = mix(0.13, 0.34, d.mul(d)).add(uWie.y.mul(0.2)).mul(korn.mul(0.35).add(0.8)).mul(innen).toConst(),
      // Fortschritt läuft als dicker roter Bogen um den Rand
      w = fract(atan(q.x, q.y.negate()).sub(uZug.w.negate()).div(Math.PI * 2)).toConst(),
      bogen = select(w.lessThan(uWie.z), 1, 0).mul(smoothstep(br.mul(1.7).oneMinus().sub(px), br.mul(1.7).oneMinus().add(px), d)).mul(innen).mul(smoothstep(0, 0.03, uWie.z)).toConst(),
      a = max(max(leib, rand.mul(0.95)), saum.mul(0.72)).toConst(),
      f = mix(KREIDE, vec3(0.13, 0.07, 0.04), saum.mul(rand.oneMinus()).mul(0.9));
    return vec4(mix(f, vec3(0.66, 0.1, 0.045), bogen), max(a, bogen).mul(uWie.x));
  })();
  return m;
}
