// Zugbrücken und das Wasser in hoch gelegenen Burggräben.
// Jeder Weg mit einem Abschnitt der Art 'zug' (siehe steigen() in castle-plan.js) bekommt eine Klappe mit Ketten.
import * as T from '../vendor/three.webgpu.js';
import { G, Frame, M, boxMap } from './geo.js';
import { hyp, rng, vary, clamp, lerp } from './util.js';
import { PAL, IRON } from './parts.js';
import { WL } from './shade.js';
import { alleFormen } from './land.js';
const HOCH = 1.42, // so steil steht die Klappe
  OBEN = new T.Vector3(0, 1, 0);
// Klappe, Angel im Ursprung, liegt nach +z. W: Breite, L: Länge
export function klappe(W, L, seed) {
  const g = new G(seed),
    m = boxMap(new Frame()),
    r = rng(seed, 3),
    hw = W / 2 + 0.12,
    c = PAL.wood[r.i(3)];
  g.mk = M.wood;
  for (let z = 0; z < L - 0.05; z += 0.27) g.hx(m, -hw, hw, -0.1, 0.02 + r() * 0.02, z + 0.008, Math.min(L, z + 0.262), vary(r, c, 0.16));
  for (const x of [-hw + 0.18, 0, hw - 0.18]) g.hx(m, x - 0.09, x + 0.09, -0.27, -0.1, 0.02, L - 0.03, vary(r, PAL.timber[r.i(4)], 0.12));
  for (const z of [0.12, L - 0.2]) g.hx(m, -hw - 0.05, hw + 0.05, -0.3, -0.12, z - 0.1, z + 0.1, vary(r, PAL.timber[1], 0.1));
  g.mk = 0;
  // Eisenbänder und Ringe
  for (const x of [-hw + 0.3, hw - 0.3]) g.hx(m, x - 0.05, x + 0.05, -0.02, 0.055, 0.1, L - 0.12, IRON);
  g.hx(m, -hw - 0.02, hw + 0.02, -0.12, 0.05, L - 0.08, L, IRON);
  for (const s of [-1, 1]) g.arc({ at: (u, v, o) => [s * (hw + 0.02) + o, v, u] }, L - 0.3, 0.1, 0.07, 0.115, 0, 6.28, 8, -0.025, 0.025, IRON);
  g.mk = M.box;
  return g.geometry();
}
// Kette der Länge 1 entlang +z
function kette() {
  const g = new G(3),
    m = boxMap(new Frame()),
    n = 22;
  g.mk = 0;
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1.18) / n;
    if (i % 2) g.hx(m, -0.05, 0.05, -0.016, 0.016, a, b, IRON);
    else g.hx(m, -0.016, 0.016, -0.05, 0.05, a, b, IRON);
  }
  g.mk = M.box;
  return g.geometry();
}
export function bruecken(W, scene, life, snd) {
  let B = [],
    KG = null,
    nacht = null;
  const see = new T.Group(),
    von = new T.Vector3(),
    bis = new T.Vector3(),
    rc = new T.Raycaster();
  scene.add(see);
  W.T.stau = see;
  life.parts = [...life.parts, see]; // nicht im eigenen Spiegelbild
  const weg = (b) => {
      for (const m of [b.K, ...b.C]) scene.remove(m);
      b.K.geometry.dispose();
    },
    mesh = (g) => {
      const m = new T.Mesh(g, W.mat);
      m.castShadow = m.receiveShadow = true;
      m.rotation.order = 'YXZ';
      scene.add(m);
      return m;
    },
    stell = (b) => {
      const e = b.k * b.k * (3 - 2 * b.k);
      b.K.rotation.set(-lerp(b.a0, HOCH, e), b.r, 0);
      b.K.updateMatrixWorld();
      b.C.forEach((c, i) => {
        const x = (i ? 1 : -1) * (b.w / 2 + 0.14);
        von.set(x, b.tor ? 2.9 : 3.2, b.tor ? -0.42 : 0.05).applyAxisAngle(OBEN, b.r).add(b.K.position);
        bis.set(x, 0.12, b.L - 0.3).applyMatrix4(b.K.matrixWorld);
        c.position.copy(von);
        c.lookAt(bis);
        c.scale.set(1, 1, Math.max(0.05, von.distanceTo(bis)));
      });
    },
    sperr = () => {
      W.sperre = B.filter((b) => b.zu).flatMap((b) => [0.2, 0.5, 0.8].map((t) => [lerp(b.x, b.x1, t), lerp(b.z, b.z1, t), b.w / 2 + 0.5]));
    },
    // steht noch jemand auf der Klappe?
    voll = (b) => {
      const x = (b.x + b.x1) / 2,
        z = (b.z + b.z1) / 2,
        R = b.L / 2 + 0.7;
      for (const l of [life.people.L, life.wheels?.cars || []]) for (const p of l) if (p.on !== false && hyp(p.x - x, p.z - z) < R + (p.k?.pull ? 1.5 : 0)) return true;
      return false;
    };
  return {
    get liste() {
      return B;
    },
    build() {
      const alt = B,
        vor = [...B];
      B = [];
      for (const p of W.paths) {
        if (!W.ready(p.id)) continue;
        for (const q of p.pts.br || []) {
          if (q.art !== 'zug' || !q.angel) continue;
          const [h, o] = q.angel.ende ? [q[1], q[0]] : [q[0], q[1]],
            a = p.pts[h],
            z = p.pts[o],
            key = [p.w, a.x, a.y, a.z, z.x, z.y, z.z, q.angel.tor].map((v) => +(+v).toFixed(2)).join(),
            i = alt.findIndex((b) => b.key === key);
          if (i >= 0) {
            B.push(alt.splice(i, 1)[0]);
            continue;
          }
          const l = hyp(z.x - a.x, z.z - a.z),
            b = {
              key,
              id: q.angel.id,
              tor: q.angel.tor,
              w: p.w,
              x: a.x,
              y: a.y,
              z: a.z,
              x1: z.x,
              z1: z.z,
              r: Math.atan2(z.x - a.x, z.z - a.z),
              L: hyp(l, z.y - a.y) + 0.06,
              a0: Math.atan2(z.y - a.y, l),
              k: 0,
              ziel: 0,
            };
          b.K = mesh(klappe(b.w, b.L, Math.abs((a.x * 13 + a.z * 7) | 0) + 500));
          b.K.position.set(b.x, b.y + 0.01, b.z);
          KG ??= kette();
          b.C = [mesh(KG), mesh(KG)];
          // was vorher hier stand, bleibt so gestellt
          const v = vor.find((v) => v.id === b.id);
          if (v) Object.assign(b, { k: v.k, ziel: v.ziel, zu: v.zu }, v.hand === undefined ? {} : { hand: v.hand });
          stell(b);
          B.push(b);
        }
      }
      alt.forEach(weg);
      sperr();
      // Wasser, das höher liegt als der See
      see.children.forEach((m) => m.geometry.dispose());
      see.clear();
      for (const F of alleFormen()) {
        if (!F.G || !F.G.nass || F.G.yw <= WL + 0.01) continue;
        const P = [],
          I = [],
          e = F.G.w / 2 + (F.G.stein ? 0.25 : 1.6);
        F.G.l.forEach((q, i) => {
          for (const s of [-1, 1]) P.push(q.x - q.tz * e * s, 0, q.z + q.tx * e * s);
          if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
        });
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
        g.setIndex(I);
        g.computeBoundingSphere();
        const m = new T.Mesh(g, W.T.wmesh.material);
        m.position.y = F.G.yw;
        m.renderOrder = 2;
        see.add(m);
      }
    },
    // Klick auf die Klappe: hoch oder runter
    touch(ray, max) {
      if (!B.length) return false;
      rc.set(ray.origin, ray.direction);
      rc.far = max + 0.3;
      const h = rc.intersectObjects(B.map((b) => b.K), false)[0];
      if (!h) return false;
      this.klick(B.find((b) => b.K === h.object));
      return true;
    },
    klick(b) {
      const v = !b.ziel;
      for (const q of B) if (q.id === b.id) q.hand = v;
      snd()?.clack(3, 0.6);
    },
    tick(t, dt, env) {
      const n = env.night > 0.5;
      if (n !== nacht) {
        nacht = n;
        for (const b of B) delete b.hand; // zum Abend und am Morgen übernimmt wieder die Torwache
      }
      for (const b of B) {
        const it = W.get(b.id),
          w = b.hand !== undefined ? b.hand : it?.zb === 1 ? false : it?.zb === 2 ? true : n;
        if (w && !b.ziel) {
          // erst hoch, wenn niemand mehr darauf steht
          if (!b.zu) {
            b.zu = true;
            b.wart = 0;
            sperr();
            life.need = performance.now();
          }
          b.wart = (b.wart || 0) + dt;
          if (b.wart > 0.4 && !voll(b)) b.ziel = 1;
        } else if (!w && (b.ziel || b.zu)) {
          b.ziel = 0;
          if (b.k < 0.02) {
            b.zu = false;
            sperr();
            life.need = performance.now();
          }
        }
        if (Math.abs(b.k - b.ziel) < 1e-4) continue;
        const v = b.k;
        b.k = clamp(b.k + Math.sign(b.ziel - b.k) * dt * (b.ziel ? 0.3 : 0.4));
        stell(b);
        // Kettenrasseln und Aufschlag
        if (Math.floor(v * 16) !== Math.floor(b.k * 16)) snd()?.clack(2, 1.9 + Math.random() * 0.5);
        if (b.k === 0 || b.k === 1) snd()?.clack(5, 0.35);
      }
    },
  };
}
