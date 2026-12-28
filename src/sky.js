import * as T from '../vendor/three.webgpu.js';
import { Fn, If, Loop, Continue, uniform, varying, positionGeometry, renderGroup, cameraProjectionMatrix, cameraViewMatrix, float, vec2, vec3, vec4, abs, atan, clamp as cl, dot, floor, fract, length, max, min, mix, mod, normalize, pow, sin, smoothstep, step } from '../vendor/three.tsl.js';
import { U, h21, h22, vA, fA } from './shade.js';
import { lerp, clamp, smooth, TAU } from './util.js';
import { MEHR } from './mass.js';
const uni = (v) => uniform(v).setGroup(renderGroup); // gilt für den ganzen Durchgang
const c = (h) => new T.Color(h);
// Uhrzeit, Zenit, Horizont, Lichtfarbe, Lichtstärke, Umgebungsstärke, Schattenfarbe, Licht vom Boden, Ton der Tiefen, Ton der Lichter
const KEYS = [
  [0, 0x0a1a66, 0x2a3f9c, 0x86a2ff, 1.5, 1.5, 0x3350d8, 0x1c2a78, 0x0b1a6a, 0xfff0d2],
  [4.6, 0x10206c, 0x3c4aa0, 0x8c9cf4, 1.3, 1.4, 0x3f55cc, 0x2a2c70, 0x101c66, 0xe6e4ff],
  [5.8, 0x4a5fa8, 0xf2a98a, 0xff9c62, 2.6, 1.35, 0x7a7cc8, 0x8a5a58, 0x2a2458, 0xffe4d0],
  [7.4, 0x5c93cc, 0xf8dcae, 0xffcf92, 4.9, 1.35, 0x7fa4cc, 0x9a7c50, 0x173048, 0xfff0d6],
  [10, 0x4a90d6, 0xd4e8ee, 0xffefd0, 5.6, 1.5, 0x82b0cc, 0x9c8c5c, 0x123846, 0xfff6e2],
  [14, 0x468bd2, 0xd8e8e6, 0xfff0cc, 5.6, 1.5, 0x80acc4, 0xa08c58, 0x143844, 0xfff5dc],
  [16.8, 0x5692cc, 0xf4e2c0, 0xffd694, 5.6, 1.6, 0x7c9cc0, 0xb88c50, 0x1c2f48, 0xffeecb],
  [18.6, 0x6a72b8, 0xffbe8c, 0xffab62, 5.4, 1.75, 0x8086c8, 0xb87450, 0x2a2450, 0xffe8cc],
  [19.7, 0x5a52a8, 0xf79a98, 0xff8a6c, 3.4, 1.8, 0x7a72d0, 0x8c5078, 0x281e60, 0xffe2d8],
  [20.8, 0x1e2a80, 0x5a4ea6, 0x8f98ff, 1.2, 1.45, 0x4450cc, 0x342c78, 0x121a68, 0xe6e2ff],
  [22, 0x0a1a66, 0x2a3f9c, 0x86a2ff, 1.5, 1.5, 0x3350d8, 0x1c2a78, 0x0b1a6a, 0xfff0d2],
  [24, 0x0a1a66, 0x2a3f9c, 0x86a2ff, 1.5, 1.5, 0x3350d8, 0x1c2a78, 0x0b1a6a, 0xfff0d2],
].map((k) => [k[0], c(k[1]), c(k[2]), c(k[3]), k[4], k[5], c(k[6]), c(k[7]), c(k[8]), c(k[9])]);
// weicher Übergang, auch abwärts (WGSL verlangt a < b)
const st = (a, b, x) => (a < b ? smoothstep(a, b, x) : smoothstep(b, a, x).oneMinus());
// x = Deckung, y = Blick zur Seite, z = Höhe auf der Kugel. Kugeln sitzen auf einer flachen Unterkante
const puffs = (p, am, s, per) => {
  const X = float(0).toVar(),
    Y = float(0).toVar(),
    Z = float(0).toVar(),
    W = float(1e-4).toVar(),
    ip = floor(p).toConst(),
    wb = vA(p.mul(2.7).add(s)).sub(0.5).mul(0.34).add(vA(p.mul(6.3).add(s)).sub(0.5).mul(0.17)).toConst();
  Loop({ start: -2, end: 2, condition: '<=', name: 'i' }, ({ i }) => {
    // Höhe der Säule zuerst: gilt für alle drei Reihen
    const x = ip.x.add(float(i)).toConst(),
      ix = mod(x, per).toConst(),
      h0 = vA(vec2(ix.mul(0.125).add(s * 17), s * 5)).add(vA(vec2(ix.mul(0.5), s * 9 + 2)).sub(0.5).mul(0.5)),
      H = min(4.6, max(0, h0.sub(0.56).add(am.mul(0.3))).mul(11)).toConst();
    Loop({ start: -1, end: 1, condition: '<=', name: 'j' }, ({ j }) => {
      const iy = ip.y.add(float(j)).toConst();
      If(iy.lessThan(0).or(iy.greaterThan(H)), () => {
        Continue();
      });
      const id = vec2(ix, iy).toConst(),
        h = h22(id.add(s * 13 + 3)).toConst(),
        o = vec2(x.add(0.1).add(h.x.mul(0.8)), iy.add(h.y.mul(0.7))),
        r = h21(id.add(7.7)).mul(0.5).add(0.85).mul(mix(1.1, 0.72, iy.div(max(H, 0.8)))),
        e = p.sub(o).div(r).add(wb).toConst(),
        d2 = dot(e, e).toConst();
      If(d2.lessThan(1), () => {
        const w = pow(d2.oneMinus(), 1.6).mul(h.x.mul(h.x).mul(2).add(0.3)).mul(float(1.25).sub(iy.mul(0.1))).toConst();
        X.assign(max(X, st(1, 0.72, d2).mul(st(-0.1, 0.6, p.y))));
        Y.addAssign(w.mul(e.x));
        Z.addAssign(w.mul(mix(e.y.mul(0.55).add(0.5), cl(p.y.div(max(H.add(0.9), 1)), 0, 1), 0.4)));
        W.addAssign(w);
      });
    });
  });
  return [X, Y.div(W), Z.div(W)];
};
const himmel = Fn(([u]) => {
  const { uTop, uHor, uSun, uLc, uCloud, uGrey } = u,
    { uNight, uTime } = U,
    d = normalize(varying(positionGeometry)).toConst(),
    y = max(d.y, 0).toConst(),
    c = mix(uHor, uTop, pow(st(-0.04, 0.46, y), 0.6)).toVar(),
    s = max(dot(d, uSun), 0).toConst(),
    day = uNight.oneMinus().toConst();
  c.addAssign(uLc.mul(pow(s, 900).mul(14).add(pow(s, 28).mul(0.32)).add(pow(s, 5).mul(0.13)).mul(day)));
  If(uNight.greaterThan(0), () => {
    const mo = normalize(normalize(vec3(uSun.x.negate(), abs(uSun.y), uSun.z.negate())).add(vec3(0.2, 0.25, 0))),
      m = dot(d, mo).toConst();
    c.addAssign(vec3(0.95, 0.96, 0.88).mul(st(0.99935, 0.9995, m)).mul(1.7).mul(uNight));
    c.addAssign(vec3(0.2, 0.25, 0.4).mul(pow(max(m, 0), 90)).mul(uNight).mul(0.5));
    const sp = d.xz.div(d.y.add(0.25)).mul(70).toConst(),
      z = h21(floor(sp)).toConst();
    c.addAssign(
      vec3(0.9, 0.95, 1)
        .mul(step(0.972, z))
        .mul(st(0.22, 0.03, length(fract(sp).sub(0.5))))
        .mul(sin(uTime.mul(2).add(z.mul(400))).mul(0.5).add(0.5))
        .mul(uNight)
        .mul(st(0.03, 0.3, y)),
    );
  });
  // Schleierwolken oben
  If(d.y.greaterThan(0.12), () => {
    const q = d.xz.div(d.y.add(0.2)).mul(1.1).add(uTime.mul(0.004)).toConst(),
      n = fA(q).mul(0.6).add(fA(q.mul(2.6).add(3)).mul(0.4)),
      a = float(0.95).sub(uCloud.mul(0.7)).toConst();
    c.assign(mix(c, mix(uHor, vec3(1), 0.35).mul(float(0.95).sub(uNight.mul(0.75))), smoothstep(a, a.add(0.3), n.add(0.18)).mul(st(0.12, 0.4, d.y)).mul(uGrey.mul(0.5).add(0.35))));
  });
  // Haufenwolken am Horizont aus vielen Kugeln
  If(d.y.greaterThan(-0.02).and(d.y.lessThan(0.55)), () => {
    const az = atan(d.x, d.z).div(6.28318).add(0.5).toConst(),
      to = abs(dot(normalize(d.xz.add(1e-4)), normalize(uSun.xz.add(1e-4)))).oneMinus().toConst(),
      sh = mix(uHor, uTop, 0.6).mul(mix(0.86, 0.68, uGrey)).toConst(),
      hi = mix(uHor.mul(0.6).add(uLc.mul(0.62)), vec3(0.75), uGrey.mul(0.6)).mul(float(1).sub(uNight.mul(0.62))).toConst();
    [
      [136, 0.006, 0.03, 24, 0.57],
      [88, 0.01, 0.07, 15, 0.12],
    ].forEach(([per, v, y0, k, dunst], L) => {
      const p = vec2(az.mul(per).add(uTime.mul(v)), d.y.sub(y0).mul(k)).toConst();
      If(p.y.greaterThan(-0.1).and(p.y.lessThan(6.6)), () => {
        const [X, Y, Z] = puffs(p, uCloud, L, per);
        If(X.greaterThan(0), () => {
          const li = st(0.3, 0.74, Z.add(Y.mul(0.16).mul(to)));
          c.assign(mix(c, mix(mix(sh, hi, li), uHor, dunst), X.mul(float(0.94).sub(uNight.mul(0.25)))));
        });
      });
    });
  });
  return c;
});
export class Sky {
  constructor(scene) {
    this.scene = scene;
    this.top = c(0);
    this.hor = c(0);
    this.lc = c(0);
    this.sh = c(0);
    this.bo = c(0);
    this.lo = c(0);
    this.hi = c(0);
    this.sun = new T.Vector3();
    U.uHim.value = this.top; // spiegelt sich in den Fenstern
    U.uHor.value = this.hor;
    this.dir = new T.Vector3();
    this.u = {
      uTop: uni(this.top),
      uHor: uni(this.hor),
      uSun: uni(this.sun),
      uLc: uni(this.lc),
      uCloud: uni(0.45),
      uGrey: uni(0),
    };
    const m = new T.NodeMaterial();
    m.name = 'himmel';
    m.side = T.BackSide;
    m.depthWrite = false;
    m.fog = false;
    m.lights = false;
    m.vertexNode = Fn(({ renderer }) => {
      const p = cameraProjectionMatrix.mul(vec4(cameraViewMatrix.mul(vec4(positionGeometry, 0)).xyz, 1)).toVar();
      return vec4(p.xy, renderer.reversedDepthBuffer ? float(0) : p.w, p.w); // ganz hinten
    })();
    m.fragmentNode = vec4(himmel(this.u), 1);
    this.dome = new T.Mesh(new T.SphereGeometry(900, 32, 20), m);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = 1.5; // zuletzt, nur wo noch nichts ist
    scene.add(this.dome);
    this.l = new T.DirectionalLight(0xffffff, 3);
    this.l.castShadow = true;
    const s = this.l.shadow;
    s.mapSize.set(4096, 4096);
    s.bias = -0.0004;
    s.normalBias = 0.045;
    s.radius = 2.2;
    scene.add(this.l, this.l.target);
    this.h = new T.HemisphereLight(0xffffff, 0x445522, 1);
    scene.add(this.h);
    scene.fog = new T.FogExp2(0xffffff, 0.0042);
    this.ext = 0;
  }
  // weit: so viel weiter als sonst möglich steht die Kamera weg, dann ist der Dunst dünner
  set(t, grey, snow, weit = 1) {
    let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1][0] <= t) i++;
    const a = KEYS[i],
      b = KEYS[i + 1],
      k = clamp((t - a[0]) / (b[0] - a[0]));
    this.top.lerpColors(a[1], b[1], k);
    this.hor.lerpColors(a[2], b[2], k);
    this.lc.lerpColors(a[3], b[3], k);
    this.sh.lerpColors(a[6], b[6], k);
    this.bo.lerpColors(a[7], b[7], k);
    this.lo.lerpColors(a[8], b[8], k);
    this.hi.lerpColors(a[9], b[9], k);
    const I = lerp(a[4], b[4], k) * (1 - grey * 0.76) * (1 - snow * 0.3),
      A = lerp(a[5], b[5], k) * (1 + grey * 0.7);
    const lum = (v) => v.r * 0.3 + v.g * 0.6 + v.b * 0.1,
      g = (v, d) => {
        const l = lum(v);
        v.lerp(new T.Color(l * d * 0.96, l * d, l * d * 1.05), grey * 0.8);
      };
    g(this.top, 1.35);
    g(this.hor, 0.82);
    g(this.sh, 1.05);
    // Schnee: klare blaue Schatten, weißes Licht
    this.sh.lerp(new T.Color(0x6f9ae0), snow * 0.45 * (1 - grey * 0.5));
    this.lc.lerp(new T.Color(1, 1, 1), snow * 0.35);
    this.hi.lerp(new T.Color(1, 1, 1), snow * 0.75);
    this.hi.lerp(new T.Color(1, 1, 1), grey * 0.7);
    const day = clamp((t - 5.2) / 15.2),
      an = day * Math.PI;
    const isDay = t > 5.2 && t < 20.4;
    const na = (((t + 24 - 20.4) % 24) / 8.8) * Math.PI;
    this.sun.set(Math.cos(an) * 0.95, Math.sin(an) * 0.66 - 0.02, 0.5).normalize();
    if (!isDay) this.sun.set(-0.3, -0.6, 0.4).normalize();
    this.dir.set(isDay ? this.sun.x : Math.cos(na) * 0.6, isDay ? Math.max(0.13, this.sun.y) : 0.75, isDay ? this.sun.z : 0.45).normalize();
    const n = t < 12 ? 1 - smooth(5, 6.5, t) : smooth(18.9, 20.6, t);
    U.uNight.value = n;
    this.l.color.copy(this.lc);
    this.l.intensity = I;
    // Schatten sind farbig: kühl von oben, warm vom besonnten Boden zurück
    this.h.color.copy(this.sh);
    this.h.groundColor.copy(this.bo).multiplyScalar((1 - grey * 0.5) * (1 + snow * 0.4));
    this.h.intensity = A * 1.55;
    this.scene.fog.color.copy(this.hor).lerp(this.sh, 0.35).multiplyScalar(0.8);
    this.scene.fog.density = 0.0036 / weit + (grey * 0.004) / (MEHR ? weit : 1); // Wolken und Regen bleiben auf kleinen Karten dicht
    // Lichtinseln: Stärke und Versatz gegen die Sonne
    U.uCk.value.set(this.dir.x / this.dir.y, this.dir.z / this.dir.y, (1 - grey * 0.85) * (1 - n * 0.35));
    this.u.uCloud.value = 0.4 + grey * 0.42;
    this.u.uGrey.value = grey;
  }
  follow(p, d) {
    const e = clamp(Math.ceil((d * 0.75) / 12) * 12, 24, 84 + MEHR),
      fern = Math.max(1, e / 84),
      q = e / 16,
      x = Math.round(p.x / q) * q,
      z = Math.round(p.z / q) * q;
    const k = [x, z, e, this.dir.x.toFixed(3), this.dir.y.toFixed(3), this.l.shadow.mapSize.x].join();
    if (k === this.k) return false;
    this.k = k;
    this.l.shadow.normalBias = 0.022 + (e * 2) / this.l.shadow.mapSize.x;
    const c = this.l.shadow.camera;
    c.left = c.bottom = -e;
    c.right = c.top = e;
    c.near = 1;
    c.far = 320 * fern;
    c.updateProjectionMatrix();
    this.l.target.position.set(x, 0, z);
    this.l.position.set(x, 0, z).addScaledVector(this.dir, 150 * fern);
    this.l.target.updateMatrixWorld();
    return true;
  }
}
