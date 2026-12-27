// Tiere auf dem Bauernhof: Pferde, Kühe, Schweine und Hühner in ihren Gehegen. Gang und Fressen kommen aus beasts.js
import { Beasts, quad, bird, K4, QB, BB } from './beasts.js';
import { Cast } from './rig.js';
import { Frame } from './geo.js';
import { U } from './shade.js';
import { hex, hyp, clamp, TAU, inside, FOOT } from './util.js';
const PFERD = [
  { c: hex(0x7a4a28), m: hex(0x2a1c14) },
  { c: hex(0xcfc4b4), m: hex(0xf0e9dc) },
  { c: hex(0x3a2a22), m: hex(0x1c1512) },
  { c: hex(0xb98a55), m: hex(0xefe4cd) },
  { c: hex(0x8a4a2a), m: hex(0x8a4a2a) },
];
// Fläche je Tier und höchste Zahl
const DICHTE = { pferd: [34, 4], kuh: [30, 5], schwein: [7, 6], huhn: [5, 10] };
export function hofleben(W, scene) {
  const C = new Cast(scene),
    B = Object.create(Beasts.prototype);
  Object.assign(B, { C, W, pool: {}, jobs: [], want: {} });
  const add = (k, n, f) => {
    B.pool[k] = [...Array(n)].map((_, i) => {
      const m = f(i),
        o = { k, b: 0, s: m.s, b4: K4[k], x: 0, y: 0, z: 0, a: 0, ph: Math.random(), o: Math.random() * 50, on: false, t: 0, go: 0, hp: 0, kid: !!m.kid };
      o.b = C.add(m.g, K4[k] ? QB : BB);
      return o;
    });
  };
  add('pferd', 7, (i) => ({ ...quad('pferd', i * 5 + 311, { ...PFERD[i % 5], frei: 1, s: i % 4 === 3 ? 0.66 : 0.94 + (i % 3) * 0.05 }), kid: i % 4 === 3 }));
  add('kuh', 7, (i) => ({ ...quad('kuh', i * 7 + 331, { s: i % 4 === 3 ? 0.62 : 0.94 + (i % 3) * 0.05 }), kid: i % 4 === 3 }));
  add('schwein', 12, (i) => ({ ...quad('schwein', i + 351, { s: i % 6 > 2 ? 0.46 : 1.02 + (i % 3) * 0.08 }), kid: i % 6 > 2 }));
  add('huhn', 24, (i) => ({ ...bird('huhn', i + 371, { cock: i % 12 === 0, chick: i % 6 === 5 }), kid: i % 6 === 5 }));
  C.build();
  C.mesh.visible = false;
  let G = new Map(), // Gehege: Teil und seine Tiere
    such = 0,
    neu = false;
  const weg = (b) => {
    b.on = false;
    b.g = null;
    C.hide(b.b, b.b4 ? QB : BB);
  };
  // Platz zum Laufen in einem Gehege
  const raum = (p) => {
    const f = new Frame(p.x, 0, p.z, p.rot),
      [x0, z0, x1, z1] = p.innen,
      hs = [...W.virt.values()].filter((o) => o.of === p.of && FOOT[o.t]),
      ob = [p, ...hs].flatMap((o) => W.M.get(o.id)?.out.obst || []),
      bm = [...W.virt.values()].filter((o) => o.of === p.of && o.t === 'tree'),
      m = p.tier === 'huhn' ? 0.25 : p.tier === 'schwein' ? 0.35 : 0.6;
    return {
      p,
      c: [0],
      k: () => 0,
      y: (x, z) => W.T.h(x, z),
      free(x, z) {
        const dx = x - p.x,
          dz = z - p.z,
          u = dx * f.c - dz * f.s,
          v = dx * f.s + dz * f.c;
        if (u < x0 + m || u > x1 - m || v < z0 + m || v > z1 - m || W.T.h(x, z) < 0.05) return false;
        for (const o of ob) if (Math.abs(o[0] - x) < o[2] + m && Math.abs(o[1] - z) < o[2] + m && hyp(o[0] - x, o[1] - z) < o[2] + m * 0.55) return false;
        for (const t of bm) if (hyp(t.x - x, t.z - z) < 0.35 + m * 0.6) return false;
        return !hs.some((o) => inside(o, x, z, 0.15 + m * 0.4));
      },
      ort: (a, b) => f.p(x0 + (x1 - x0) * a, 0, z0 + (z1 - z0) * b),
      mitte: f.p((x0 + x1) / 2, 0, (z0 + z1) / 2),
      A: (x1 - x0) * (z1 - z0),
      R: Math.min(x1 - x0, z1 - z0) * 0.42,
    };
  };
  const ordne = () => {
    const e = U.uEye.value,
      L = [...W.virt.values()]
        .filter((p) => p.tier && p.innen && W.M.get(p.id)?.mesh && !W.sites.has(p.id))
        .map((p) => ({ p, d: hyp(p.x - e.x, p.z - e.z), s: JSON.stringify(p) }))
        .sort((a, b) => a.d - b.d);
    const da = new Set(L.map((l) => l.s));
    for (const [s, g] of G) if (!da.has(s)) {
      g.L.forEach(weg);
      G.delete(s);
    }
    for (const { p, s } of L) {
      if (G.has(s)) continue;
      const g = raum(p),
        [f, mx] = DICHTE[p.tier],
        n = clamp(Math.round(g.A / f), p.tier === 'huhn' ? 3 : 1, p.t === 'hofplatz' ? 5 : mx);
      let fr = B.pool[p.tier].filter((b) => !b.on);
      // Alle vergeben: das fernste Gehege gibt seine Tiere ab
      if (!fr.length) {
        const w = [...L].reverse().find((l) => G.get(l.s)?.p.tier === p.tier && l.d > hyp(p.x - e.x, p.z - e.z) + 12);
        if (!w) continue;
        G.get(w.s).L.forEach(weg);
        G.delete(w.s);
        fr = B.pool[p.tier].filter((b) => !b.on);
      }
      // Junge nur zusammen mit einem großen Tier
      const l = [];
      for (const b of fr) if (l.length < n && (!b.kid || l.length)) l.push(b);
      g.L = l;
      l.forEach((b, i) => {
        let q = g.mitte;
        for (let t = 0; t < 40; t++) {
          const c = g.ort(0.1 + Math.random() * 0.8, 0.1 + Math.random() * 0.8);
          if (g.free(c[0], c[2])) {
            q = c;
            if (!l.slice(0, i).some((o) => hyp(o.x - c[0], o.z - c[2]) < (b.b4 ? 1.5 : 0.6))) break;
          }
        }
        Object.assign(b, { on: true, g, x: q[0], z: q[2], y: W.T.h(q[0], q[2]), a: Math.random() * TAU, h: { x: g.mitte[0], z: g.mitte[2], R: g.R }, md: Math.random() < 0.6 ? 'gras' : 'schau', t: Math.random() * 6, go: 0 });
      });
      G.set(s, g);
    }
  };
  // Junge folgen dem ersten großen Tier ihres Geheges
  B.lead = (b) => b.g?.L.find((o) => !o.kid);
  return {
    C,
    G: () => G,
    build() {
      neu = true;
    },
    tick(t, dt, env) {
      such -= dt;
      if (neu || such < 0) {
        neu = false;
        such = 1.6;
        ordne();
      }
      let da = false;
      for (const g of G.values()) {
        B.nav = g;
        for (const b of g.L) {
          da = true;
          if (b.b4) B.graze(b, t, dt, env);
          else if (env.night > 0.6) C.hide(b.b, BB); // nachts sitzen die Hühner im Haus
          else B.hen(b, t, dt, env);
        }
      }
      if (da || C.mesh.visible) C.flush();
      C.mesh.visible = da;
    },
  };
}
