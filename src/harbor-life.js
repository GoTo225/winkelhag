// Leben im Hafen: Möwen kreisen und sitzen auf Pfählen, eine Ramme auf dem Floß schlägt Pfähle, solange gebaut wird.
import * as T from '../vendor/three.webgpu.js';
import { WL, U } from './shade.js';
import { G, Frame } from './geo.js';
import { rng, clamp, lerp, hyp, sample, hex, vary } from './util.js';
import { boden, kante, auf } from './harbor-ground.js';
import { bar, holz, PAL, IRON, ROPE } from './harbor-parts.js';
const N = 14,
  STAND = 0.14; // Rumpfmitte über den Füßen
// Angelegter Flügel, rechts und links: Spitze nach hinten, Vorderkante unten. Lage am Rumpf, Drehung, Größe
const FALTE = [1, -1].map((w) => {
    const x = new T.Vector3(-0.1 * w, w > 0 ? -0.15 : -0.05, -1).normalize(),
      z = x.clone().cross(new T.Vector3(0.8 * w, 0.6, 0)).normalize();
    return [new T.Vector3(0.077 * w, 0.034, 0.1), new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, z.clone().cross(x), z))];
  }),
  KLEIN = new T.Vector3(0.6, 0.5, 0.58);
// Möwe: Rumpf und zwei Flügel, die der Shader-freie Weg über die Größe schlägt
function moewe() {
  const g = new G(5),
    f = new Frame(),
    w = hex(0xf4f2ea),
    gr = hex(0xa9b3ba);
  g.sphere([0, 0, 0], 0.085, 0.075, 0.2, w, 0, 7, 5);
  g.sphere([0, 0.05, 0.2], 0.055, 0.055, 0.065, w, 0, 6, 4);
  bar(g, [0, 0.04, 0.25], [0, 0.03, 0.33], 0.025, 0.025, hex(0xe0a02c));
  g.quad([-0.05, 0.02, -0.16], [0.05, 0.02, -0.16], [0.08, 0.01, -0.32], [-0.08, 0.01, -0.32], w, 0, null, null, [0, 1, 0]);
  const a = new G(6);
  for (const s of [0]) {
    void s;
    a.hex8([[0, 0, -0.09], [0.32, 0.05, -0.1], [0.32, 0.05, 0.1], [0, 0, 0.1], [0, 0.02, -0.09], [0.32, 0.065, -0.1], [0.32, 0.065, 0.1], [0, 0.02, 0.1]], gr);
    a.hex8([[0.32, 0.05, -0.1], [0.68, 0, -0.13], [0.62, 0, 0], [0.32, 0.05, 0.1], [0.32, 0.065, -0.1], [0.68, 0.01, -0.13], [0.62, 0.01, 0], [0.32, 0.065, 0.1]], gr);
  }
  void f;
  // Beine hängen vom Rumpf bis zur Sohle
  const c = new G(7),
    o = hex(0xe0a02c);
  for (const x of [-0.035, 0.035]) {
    bar(c, [x, 0, 0], [x, -STAND, 0.01], 0.016, 0.016, o);
    bar(c, [x, 0.008 - STAND, -0.015], [x, 0.008 - STAND, 0.06], 0.045, 0.016, o);
  }
  return [g.geometry(), a.geometry(), c.geometry()];
}
// Floß mit Rammgerüst, Bär extra
function ramme() {
  const g = new G(9),
    f = new Frame(),
    r = rng(9, 1),
    tc = PAL.timber[1];
  holz(g, () => {
    for (let i = 0; i < 7; i++) g.tube([-1.05 + i * 0.35, 0, -1.7], [-1.05 + i * 0.35, 0, 1.3], 0.17, vary(r, PAL.wood[1], 0.14), 7);
    for (const z of [-1.2, 0.6]) bar(g, [-1.25, 0.2, z], [1.25, 0.2, z], 0.14, 0.12, tc);
    for (const x of [-0.24, 0.24]) {
      bar(g, [x, 0.2, 1.05], [x, 4.3, 1.05], 0.13, 0.13, tc);
      bar(g, [x * 3, 0.2, -1.1], [x, 3.6, 1], 0.1, 0.1, tc);
    }
    for (const y of [1.6, 2.9, 4.25]) bar(g, [-0.4, y, 1.05 - (y < 4 ? 0.12 : 0)], [0.4, y, 1.05 - (y < 4 ? 0.12 : 0)], 0.1, 0.1, tc);
    // Winde
    g.tube([-0.55, 0.75, -0.5], [0.55, 0.75, -0.5], 0.13, PAL.wood[2], 8);
    for (const x of [-0.5, 0.5]) bar(g, [x, 0.2, -0.5], [x, 0.85, -0.5], 0.1, 0.1, tc);
  });
  g.tube([0, 0.85, -0.45], [0, 4.2, 0.95], 0.02, ROPE, 4);
  const b = new G(10);
  b.box(f, 0, 0, 0, 0.36, 0.55, 0.36, IRON);
  b.tube([0, 0.5, 0], [0, 0.75, 0], 0.03, ROPE, 4);
  const p = new G(11);
  holz(p, () => p.cyl(f, 0, -2.4, 0, 0.13, 0.15, 2.4, 7, PAL.wood[0]));
  return [g.geometry(), b.geometry(), p.geometry()];
}
export function leben(W, scene, life) {
  let M = null,
    R = null,
    orte = [],
    sitz = [];
  const V = [],
    m4 = new T.Matrix4(),
    e = new T.Euler(0, 0, 0, 'YXZ'),
    e2 = new T.Euler(),
    q = new T.Quaternion(),
    p = new T.Vector3(),
    s = new T.Vector3(1, 1, 1),
    p2 = new T.Vector3(),
    q2 = new T.Quaternion(),
    s2 = new T.Vector3();
  const make = () => {
    const [a, b, c] = moewe();
    M = [a, b, b, c].map((g) => {
      const m = new T.InstancedMesh(g, W.mat, N);
      m.count = 0;
      m.frustumCulled = false;
      m.castShadow = true;
      scene.add(m);
      return m;
    });
  };
  // zu: 0 Flügel offen, 1 angelegt. bein: 0 eingezogen, 1 ausgestreckt
  const put = (i, x, y, z, a, roll, fl, zu, bein) => {
    p.set(x, y, z);
    q.setFromEuler(e.set(0, a, 0));
    M[3].setMatrixAt(i, m4.compose(p, q, s2.set(1, Math.max(0.01, bein), 1)));
    q.setFromEuler(e.set(-0.12 * zu, a, roll));
    M[0].setMatrixAt(i, m4.compose(p, q, s));
    FALTE.forEach(([o, d], j) => {
      // Flügel am Körper drehen, der linke ist gespiegelt um die Hochachse gedreht
      q2.setFromEuler(e2.set(0, j ? Math.PI : 0, fl)).slerp(d, zu).premultiply(q);
      M[1 + j].setMatrixAt(i, m4.compose(p2.copy(o).multiplyScalar(zu).applyQuaternion(q).add(p), q2, s2.copy(s).lerp(KLEIN, zu)));
    });
  };
  return {
    build() {
      const H = W.items.filter((i) => ['kai', 'anleger', 'mole', 'leuchtturm', 'fleet'].includes(i.t));
      orte = [];
      sitz = [];
      for (const it of H) {
        const l = it.pts?.length > 1 ? sample(it.pts, 6) : it.pts ? [] : [it];
        l.forEach((o, i) => i % 2 === 0 && orte.push([o.x, o.z]));
        // nur wo wirklich ein Pfahl steht, siehe kaimauer
        if (it.t === 'kai') sitz.push(...(W.M.get(it.id)?.out.sitz ?? []));
      }
      // Wer auf einem Pfahl sitzt, der weg ist, fliegt auf
      for (const v of V) {
        if (!v.c) continue;
        v.c = sitz.find((c) => hyp(c[0] - v.c[0], c[2] - v.c[2]) < 0.3);
        if (!v.c) Object.assign(v, { m: 'los', t: -1 });
      }
      const n = Math.min(N, Math.ceil(orte.length * 1.6));
      while (V.length < n) V.push({ r: rng(V.length, 91), t: Math.random() * 40, x: 0, z: 0, y: 9, a: 0, ph: Math.random() * 6, m: 'neu', zu: 0, bein: 0 });
      V.length = n;
      if (n && !M) make();
      if (M) for (const m of M) m.count = n;
    },
    tick(t, dt, env) {
      if (V.length && M) {
        const ruhe = U.uNight.value > 0.5 || env?.rain > 0.5;
        V.forEach((v, i) => {
          v.t -= dt;
          if (v.m === 'neu' || v.t < 0) {
            const o = v.r.p(orte),
              zu = v.m === 'flug' && sitz.length && (ruhe || v.r.is(0.4));
            if (zu) {
              const c = v.r.p(sitz);
              if (!V.some((u) => u !== v && u.c === c)) {
                v.c = c;
                v.m = 'an';
                v.t = 99;
              } else v.t = 2;
            } else if (ruhe && v.m === 'sitz') v.t = 8;
            else {
              if (v.m === 'sitz' || v.m === 'los') v.start = 1.6;
              if (v.m === 'neu') Object.assign(v, { x: o[0], z: o[1], y: 6 + v.r() * 5 });
              v.m = 'flug';
              v.c = null;
              v.o = o;
              v.R = v.r.r(4, 11);
              v.h = v.r.r(4.5, 11);
              v.d = v.r.is(0.5) ? 1 : -1;
              v.t = v.r.r(9, 24);
            }
          }
          let fl = 0,
            roll = 0;
          // Flügel anlegen dauert etwas länger als öffnen
          const ruht = v.m === 'sitz';
          v.zu = clamp(v.zu + (ruht ? dt / 0.7 : -dt / 0.35));
          const zu = v.zu * v.zu * (3 - 2 * v.zu),
            blick = v.a + zu * 0.4 * Math.sin(t * 0.3 + v.ph);
          if (ruht) {
            const k = 1 - Math.exp(-dt * 9);
            v.x = lerp(v.x, v.c[0], k);
            v.y = lerp(v.y, v.c[1] + STAND, k);
            v.z = lerp(v.z, v.c[2], k);
            v.f = lerp(v.f || 0, 0, k);
            v.bein = lerp(v.bein, 1, k);
            put(i, v.x, v.y, v.z, blick, 0, 0.12 + Math.sin(t * 9 + v.ph) * 0.55 * v.f, zu, v.bein);
            return;
          }
          // Ziel: Kreisbahn um einen Ort oder der Sitzplatz
          const a0 = Math.atan2(v.x - (v.o?.[0] ?? 0), v.z - (v.o?.[1] ?? 0)) + v.d * 0.7,
            zx = v.m === 'an' ? v.c[0] : v.o[0] + Math.sin(a0) * v.R,
            zz = v.m === 'an' ? v.c[2] : v.o[1] + Math.cos(a0) * v.R,
            zy = v.m === 'an' ? v.c[1] + STAND : v.h + Math.sin(t * 0.4 + v.ph) * 0.8,
            D = hyp(zx - v.x, zz - v.z),
            w = Math.atan2(zx - v.x, zz - v.z);
          let da = ((w - v.a + 9.4248) % 6.2832) - 3.1416;
          const kurz = v.m === 'an' && D < 5,
            los = (v.start = Math.max(0, (v.start || 0) - dt)) > 0,
            ds = dt * (1 - zu); // erst die Flügel auf, dann ab
          v.bein = clamp(v.bein + (v.m === 'an' && D < 1.5 ? dt : -dt) / 0.4);
          v.a += clamp(da, -1, 1) * ds * (kurz ? 5 : 1.6);
          const sp = kurz ? 0.8 + D * 0.9 : 4.6;
          v.x += Math.sin(v.a) * sp * ds;
          v.z += Math.cos(v.a) * sp * ds;
          v.y += clamp((zy - v.y) * (kurz ? 2 : 0.6), -3, 2) * ds;
          if (v.m === 'an' && D < 0.3 && Math.abs(zy - v.y) < 0.3) {
            v.m = 'sitz';
            v.t = v.r.r(8, 30);
          }
          // gleiten und schlagen wechseln sich ab
          const auf_ = kurz || los || Math.sin(t * 0.5 + v.ph * 3) > 0.1;
          v.f = lerp(v.f || 0, auf_ ? 1 : 0, Math.min(1, dt * (los ? 8 : 3)));
          fl = 0.12 + Math.sin(t * 9 + v.ph) * 0.55 * v.f;
          roll = clamp(-da, -0.6, 0.6) * 0.7 * (1 - zu);
          put(i, v.x, v.y, v.z, blick, roll, fl, zu, v.bein);
        });
        for (const m of M) m.instanceMatrix.needsUpdate = true;
      }
      // Ramme: schwimmt an der Bauspitze mit
      let b = null;
      for (const [id, n] of W.M) {
        if (!n.bau || n.bau.done) continue;
        const it = W.get(id);
        if (it && (it.t === 'anleger' || (it.t === 'kai' && it.mat === 'holz') || it.t === 'kai') && it.pts?.length > 1) b = { it, n };
        if (b && it.t === 'anleger') break;
      }
      if (b && !R) {
        const [a, c, d] = ramme();
        R = [a, c, d].map((g) => {
          const m = new T.Mesh(g, W.mat);
          m.castShadow = m.receiveShadow = true;
          scene.add(m);
          return m;
        });
        R.k = 0;
      }
      if (!R) return;
      if (b) {
        const S = b.n.bau,
          u = clamp((W.now - S.at) / Math.max(1, S.T || 1)),
          it = b.it;
        let x, z, a;
        if (it.t === 'kai') {
          const F = kante(it),
            o = auf(F, clamp(u * 1.15) * F.L, -1.75);
          [x, z, a] = [o.x, o.z, Math.atan2(o.nx, o.nz)];
        } else {
          const l = sample(it.pts, 0.5),
            e = l[Math.min(l.length - 1, Math.floor(clamp(u * 1.25) * l.length))],
            c = (it.w || 2.2) / 2 + 1.5;
          [x, z, a] = [e.x + e.tz * c, e.z - e.tx * c, Math.atan2(-e.tz, e.tx)];
        }
        const nass = boden(x, z) < WL - 0.35;
        R.ziel = nass && u < 0.92 ? 1 : 0;
        if (nass) {
          if (R.k < 0.02 || R.id !== it.id) R.pos = [x, z, a];
          R.id = it.id;
          const k = 1 - Math.exp(-dt * 2);
          R.pos = [lerp(R.pos[0], x, k), lerp(R.pos[1], z, k), R.pos[2] + (((a - R.pos[2] + 9.4248) % 6.2832) - 3.1416) * k];
        }
      } else R.ziel = 0;
      R.k = clamp(R.k + (R.ziel - R.k) * Math.min(1, dt * 4), 0, 1);
      if (R.k < 0.01 && !R.ziel) R.k = 0;
      for (const m of R) m.visible = R.k > 0.01;
      if (!R.pos || !R.k) return;
      const [x, z, a] = R.pos,
        y = WL + 0.08 + 0.03 * Math.sin(t * 1.7),
        T0 = 1.5,
        k = (t % T0) / T0, // langsam hoch, schnell herab
        hub = k < 0.78 ? k / 0.78 : 1 - ((k - 0.78) / 0.22) ** 2,
        sch = (Math.floor(t / T0) % 5) + (k > 0.96 ? 1 : 0),
        po = 1.9 - sch * 0.25,
        f = new Frame(x, y, z, a);
      R[0].position.set(x, y, z);
      R[0].rotation.y = R[1].rotation.y = R[2].rotation.y = a;
      const c = f.p(0, po, 1.27);
      R[2].position.set(...c);
      R[1].position.set(c[0], y + po + hub * 1.5, c[2]);
      for (const m of R) m.scale.setScalar(R.k);
      if (k > 0.97 && !R.hit) {
        R.hit = 1;
        const w = f.p(0, 0, 1.3);
        life?.fx?.splash?.(w[0], w[2], 3, 0);
      } else if (k < 0.5) R.hit = 0;
    },
  };
}
