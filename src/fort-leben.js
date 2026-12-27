// Leben auf der Stadtmauer: Wachen gehen Streife, Tore und Fallgitter öffnen sich, wenn jemand kommt.
import * as T from '../vendor/three.webgpu.js';
import { G, Frame, M, boxMap } from './geo.js';
import { Cast, Rig } from './rig.js';
import { figure, BONES, gait, pose, stand, QN, HAND } from './figure.js';
import { hyp, rng, vary, hex, lerp, clamp, TAU } from './util.js';
import { PAL, IRON } from './parts.js';
import { K } from './geo.js';
const MAX = 14;
const spiess = (s) => {
  const g = new Rig(s),
    r = rng(s, 4),
    e = hex(0x9aa0a6);
  g.tube([0, -1.05, 0], [0, 1.15, 0], 0.02, PAL.wood[r.i(3)], 6);
  g.loft([[1.12, 0.03, 0.012], [1.22, 0.05, 0.012], [1.5, 0.004, 0.004]], 4, e);
  if (r.is(0.6)) g.quad([0, 1.1, 0.03], [0, 1.14, 0.26], [0, 0.84, 0.22], [0, 0.95, 0.03], e);
  g.quad([0, 0.8, 0.02], [0, 0.78, 0.36], [0, 0.6, 0.28], [0, 0.54, 0.02], r.p(PAL.paint), K.cloth);
  return g;
};
export function leben(W, scene, life) {
  const C = new Cast(scene),
    F = [...Array(MAX)].map((_, i) => {
      const f = figure(9100 + i * 7, 'wache');
      return { ...f, b: C.add(f.g, BONES), sp: C.add(spiess(700 + i), 1), q: new Float32Array(QN), s: 0.97 + (i % 5) * 0.02, ph: 0, on: false };
    });
  C.build();
  C.mesh.visible = false;
  let routen = [],
    tore = [];
  const S = [0, 0, 0];
  // Wehrgänge zu langen Wegen verketten
  function wege() {
    routen = [];
    const by = new Map();
    for (const p of W.virt.values()) if (!p.low && p.hid === undefined) (by.get(p.of) || by.set(p.of, []).get(p.of)).push(p);
    for (const l of by.values()) {
      l.sort((a, b) => a.s - b.s);
      const P = [];
      let aus;
      for (const p of l) {
        let q = W.M.get(p.id)?.out.lauf || [];
        if (!q.length || !W.ready(p.id)) {
          if (P.length > 8) routen.push([...P]);
          P.length = 0;
          continue;
        }
        const e = P.at(-1);
        if (e && q.length > 1 && hyp(q[0][0] - e[0], q[0][2] - e[2]) > hyp(q.at(-1)[0] - e[0], q.at(-1)[2] - e[2])) q = [...q].reverse();
        // nächste Ebene einer Festung: neuer Weg
        // durch ein Haus hindurch, wenn es auf beiden Seiten eine Pforte zum Wehrgang hat
        const haus = p.an?.[0] && p.an[0].id === aus;
        aus = p.an?.[1]?.id;
        if (P.length && !haus && hyp(q[0][0] - P.at(-1)[0], q[0][2] - P.at(-1)[2]) > 6) {
          if (P.length > 8) routen.push([...P]);
          P.length = 0;
        }
        for (const a of q) {
          const b = P.at(-1);
          if (!b || hyp(a[0] - b[0], a[2] - b[2]) > 0.2) P.push([...a, (b?.[3] || 0) + (b ? hyp(a[0] - b[0], a[2] - b[2]) : 0)]);
        }
      }
      if (P.length > 8) routen.push([...P]);
    }
    routen = routen.map((P) => P.map((p) => [p[0], p[1], p[2], p[3] - P[0][3]]));
  }
  const auf = (R, u, o) => {
    let a = 0,
      b = R.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      R[m][3] <= u ? (a = m) : (b = m);
    }
    const p = R[a],
      q = R[b],
      t = clamp((u - p[3]) / (q[3] - p[3] || 1));
    for (let i = 0; i < 3; i++) o[i] = lerp(p[i], q[i], t);
    o[3] = Math.atan2(q[0] - p[0], q[2] - p[2]);
    return o;
  };
  // Torflügel und Fallgitter
  function torbau(n, t) {
    const o = { n, t, k: 1, m: [] },
      r = rng(t.x * 10, 3),
      c = PAL.wood[r.i(3)],
      w = t.w / 2 - 0.02,
      h = t.oh,
      R = t.w / 2,
      mesh = (g) => {
        const m = new T.Mesh(g.geometry(), W.mat);
        m.castShadow = m.receiveShadow = true;
        scene.add(m);
        o.m.push(m);
        return m;
      };
    for (const s of [-1, 1]) {
      const g = new G(5 + s),
        b = boxMap(new Frame());
      g.mk = M.wood;
      const N = Math.max(4, Math.round(w / 0.24));
      for (let i = 0; i < N; i++) {
        const u = ((i + 0.5) * w) / N,
          top = t.holz ? h - 0.05 : h - R + Math.sqrt(Math.max(0, R * R - (R - u) ** 2)) - 0.06;
        g.hx(b, s > 0 ? -((i + 1) * w) / N : (i * w) / N, s > 0 ? -(i * w) / N - 0.012 : ((i + 1) * w) / N - 0.012, 0.05, top, -0.05, 0.05, vary(r, c, 0.16));
      }
      g.mk = 0;
      for (const v of [0.45, h * 0.5]) g.hx(b, s > 0 ? -w : 0, s > 0 ? 0 : w, v, v + 0.1, -0.075, 0.075, IRON);
      g.mk = M.box;
      o[s > 0 ? 'R' : 'L'] = mesh(g);
    }
    if (t.gross) {
      const g = new G(9),
        b = boxMap(new Frame()),
        N = Math.round(t.w / 0.34);
      g.mk = 0;
      for (let i = 1; i < N; i++) {
        const u = (i / N - 0.5) * t.w,
          top = h - R + Math.sqrt(Math.max(0, R * R - u * u));
        g.hx(b, u - 0.035, u + 0.035, 0.16, top, -0.035, 0.035, IRON);
        g.hq(b, u - 0.004, u + 0.004, u - 0.035, u + 0.035, 0, 0.17, -0.03, 0.03, IRON);
      }
      for (let v = 0.45; v < h - 0.15; v += 0.48) {
        const q = v < h - R ? R : Math.sqrt(Math.max(0, R * R - (v - h + R) ** 2));
        g.hx(b, -q, q, v, v + 0.06, -0.05, 0.05, IRON);
      }
      g.mk = M.box;
      o.G = mesh(g);
    }
    stell(o);
    return o;
  }
  function stell(o) {
    const { t, k } = o,
      f = new Frame(t.x, t.y, t.z, t.r),
      e = k * k * (3 - 2 * k),
      z = -t.dz + 0.35;
    for (const s of [-1, 1]) {
      const m = s > 0 ? o.R : o.L,
        p = f.p(s * (t.w / 2 - 0.03), 0, z);
      m.position.set(...p);
      m.rotation.y = t.r + s * e * 1.5; // schlägt nach innen auf und liegt an der Wand
    }
    if (o.G) {
      o.G.position.set(...f.p(0, e * t.oh * 0.86, t.dz - 0.55));
      o.G.rotation.y = t.r;
      o.G.scale.y = 1 - e * 0.55;
    }
  }
  const weg = (o) => {
    for (const m of o.m) {
      scene.remove(m);
      m.geometry.dispose();
    }
  };
  return {
    build() {
      wege();
      const alt = tore;
      tore = [];
      for (const p of W.virt.values()) {
        const n = W.M.get(p.id);
        if (p.t !== 'fortg' || !n?.out.tor || n.lo || !W.ready(p.id)) continue;
        const i = alt.findIndex((o) => o.n === n);
        tore.push(i >= 0 ? alt.splice(i, 1)[0] : torbau(n, n.out.tor));
      }
      alt.forEach(weg);
      // Wachen verteilen: alle 26 m eine, höchstens MAX
      const L = routen.map((r) => r.at(-1)[3]),
        sum = L.reduce((a, b) => a + b, 0),
        n = Math.min(MAX, Math.round(sum / 26) + (routen.length ? 1 : 0));
      let u = sum / Math.max(1, n) / 2,
        k = 0;
      F.forEach((f, i) => {
        f.on = i < n;
        if (!f.on) return C.hide(f.b, BONES), C.hide(f.sp);
        while (k < routen.length - 1 && u > L[k]) u -= L[k++];
        f.R = routen[k];
        f.L = L[k];
        // wer schon dort war, bleibt ungefähr da
        f.u = f.pos ? clamp(f.u, 0, f.L) : clamp(u, 0, f.L);
        f.pos = 1;
        f.d ||= i % 2 ? 1 : -1;
        f.w ??= i * 1.7;
        u += sum / n;
      });
      C.mesh.visible = n > 0;
      C.flush();
    },
    tick(t, dt, env) {
      // Tore: tags offen, nachts nur für den, der kommt
      for (let i = tore.length - 1; i >= 0; i--) {
        const o = tore[i];
        if (W.M.get(o.n.mesh?.userData.id) !== o.n) {
          weg(o);
          tore.splice(i, 1);
          continue;
        }
        let z = env.night < 0.45 ? 1 : 0;
        if (!z) for (const l of [life.people.L, life.wheels?.L || []]) for (const p of l) if (hyp(p.x - o.t.x, p.z - o.t.z) < 6) z = 1;
        if (o.k === z) continue;
        o.k = clamp(o.k + Math.sign(z - o.k) * dt * 0.7);
        stell(o);
      }
      if (!C.mesh.visible) return;
      const P = [0, 0, 0, 0];
      for (const f of F) {
        if (!f.on) continue;
        stand(f.q);
        f.w -= dt;
        const geht = f.w < 0;
        if (f.w < -16 - (f.b % 9)) {
          f.w = 3 + (f.b % 7) * 0.7; // hält inne und schaut hinaus
          if (f.b % 3 === 0) f.d *= -1;
        }
        const v = geht ? 0.85 : 0;
        f.u += v * f.d * dt;
        if (f.u < 0.6 || f.u > f.L - 0.6) {
          f.u = clamp(f.u, 0.6, f.L - 0.6);
          f.d = f.u < 1 ? 1 : -1;
        }
        auf(f.R, f.u, P);
        let a = P[3] + (f.d < 0 ? Math.PI : 0);
        if (!geht) a += Math.sin(t * 0.35 + f.b) * 1.3 + 1.2;
        let d = ((((a - (f.a ?? a)) % TAU) + TAU * 1.5) % TAU) - TAU / 2;
        f.a = (f.a ?? a) + d * Math.min(1, dt * 5);
        f.x = P[0];
        f.y = P[1] + 0.02;
        f.z = P[2];
        if (geht) {
          f.ph = (f.ph + (v * dt) / 1.05) % 1;
          gait(f.q, f.ph, 0, 1, 0.262, 0.09);
        }
        pose(C, f, f.q);
        HAND(C, f.b, 1, S);
        C.set(f.sp, S[0], f.y + 1.07, S[2], f.a, 0.03);
      }
      C.flush();
    },
  };
}
