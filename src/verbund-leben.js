// Leute auf den Verbindungen: sie gehen über Hängebrücken, Stege und Bogenbrücken, bleiben auf den Plattformen stehen und schauen.
// Unten rechnet nav.js mit einer Höhe je Fleck. Hier oben führt jede Verbindung ihren Weg selbst mit: out.lauf = { l: [[x, y, z], ...],
// e: [{ k, x, y, z, r }, ...] }, e sind die Plattformen an beiden Enden, r 0 heißt umkehren.
import { Cast } from './rig.js';
import { figure, BONES, gait, pose, stand, QN } from './figure.js';
import { hyp, clamp, lerp, TAU } from './util.js';
const MAX = 12,
  ART = ['kind', 'magd', 'hemd', 'kind', 'bauer', 'dame'];
const dreh = (d) => ((((d % TAU) + TAU * 1.5) % TAU) - TAU / 2);
export function leben(W, scene) {
  const C = new Cast(scene),
    F = [...Array(MAX)].map((_, i) => ((f) => ({ ...f, b: C.add(f.g, BONES), q: new Float32Array(QN), s: ART[i % 6] === 'kind' ? 0.68 : 0.95 + (i % 4) * 0.02, ph: 0, on: false, i }))(figure(5200 + i * 13, ART[i % 6])));
  C.build();
  C.mesh.visible = false;
  let E = new Map(),
    N = new Map(),
    nr = 7;
  const zufall = () => (nr = (nr * 16807) % 2147483647) / 2147483647;
  // Nächstes Stück: am Rand der Plattform entlang zur nächsten Verbindung, dann hinüber
  function weiter(f) {
    const da = N.get(f.n),
      l = da.filter((e) => e.k !== f.e),
      e = l.length && zufall() < 0.85 ? l[Math.floor(zufall() * l.length)] : da[Math.floor(zufall() * da.length)],
      hin = e.e[0].k === f.n,
      n = e.e[hin ? 0 : 1],
      L = hin ? e.l : [...e.l].reverse(),
      P = [];
    if (f.x !== undefined && n.r) {
      const a = Math.atan2(f.x - n.x, f.z - n.z),
        d = dreh(Math.atan2(L[0][0] - n.x, L[0][2] - n.z) - a),
        r = n.r * 0.87,
        m = Math.ceil(Math.abs(d) / 0.25);
      for (let i = 0; i < m; i++) P.push([n.x + Math.sin(a + (d * i) / m) * r, n.y, n.z + Math.cos(a + (d * i) / m) * r]);
    }
    P.push(...L);
    f.P = [];
    for (const p of P) ((b) => (!b || hyp(p[0] - b[0], p[2] - b[2]) > 0.05) && f.P.push([...p, b ? b[3] + hyp(p[0] - b[0], p[2] - b[2]) : 0]))(f.P.at(-1));
    f.u = 0;
    f.e = e.k;
    f.n = e.e[hin ? 1 : 0].k;
  }
  return {
    wo: () => F.filter((f) => f.on && !(f.rein && f.w > 0)).map((f) => [f.x, f.y, f.z]), // für Prüfungen
    build() {
      E = new Map();
      N = new Map();
      for (const [k, m] of W.verbund.M)
        for (const l of [m.out.lauf].flat())
          if (l?.l?.length > 1) {
            const o = { k: k + '|' + m.key.length + (l.n || ''), l: l.l, e: l.e || [0, 1].map((i) => ((p) => ({ k: k + (l.n || '') + i, x: p[0], y: p[1], z: p[2], r: 0 }))(l.l.at(-i))) };
            E.set(o.k, o);
            for (const n of o.e) (N.get(n.k) || N.set(n.k, []).get(n.k)).push(o);
          }
      // gezogene Treppen (zutat-treppenzug.js): vom Hof hinauf und oben zur Tür hinein
      for (const Z of W.zu.da)
        Z.L.forEach((t, i) => {
          const L = t.out?.lauf;
          if (!t.s || !(L?.length > 1)) return;
          const k = 'z' + Z.id + '|' + i,
            o = { k: k + '|' + t.j, l: L, e: [L[0], L.at(-1)].map((p, j) => ({ k: k + (j ? 'o' : 'u'), x: p[0], y: p[1], z: p[2], r: 0, tuer: j || t.z.u ? 1 : 0 })) };
          E.set(o.k, o);
          for (const n of o.e) (N.get(n.k) || N.set(n.k, []).get(n.k)).push(o);
        });
      const l = [...E.values()],
        n = Math.min(MAX, Math.ceil(l.length * 0.9));
      F.forEach((f, i) => {
        f.on = i < n;
        if (!f.on) return C.hide(f.b, BONES);
        const da = f.P && E.get(f.e);
        // die Strecke gibt es noch genauso: weitergehen
        if (da && N.has(f.n) && [da.l[0], da.l.at(-1)].some((p) => hyp(p[0] - f.P.at(-1)[0], p[2] - f.P.at(-1)[2]) < 0.05)) return;
        const e = l[Math.floor(((i + 0.5) * l.length) / n)];
        f.n = e.e[i % 2].k;
        f.x = undefined;
        weiter(f);
        f.u = f.P.at(-1)[3] * zufall();
        f.w = 0;
        f.a = undefined;
      });
      C.mesh.visible = n > 0;
      C.flush();
    },
    tick(t, dt, env) {
      if (!C.mesh.visible) return;
      const nacht = env.night > 0.55;
      for (const f of F) {
        if (!f.on) continue;
        // nachts bleiben nur wenige draußen
        if (nacht && f.i % 3) {
          C.hide(f.b, BONES);
          continue;
        }
        stand(f.q);
        const P = f.P,
          Z = P.at(-1)[3];
        let a = f.a ?? 0;
        if (f.w > 0) {
          f.w -= dt;
          a = f.wa + Math.sin(t * 0.4 + f.b) * 0.5;
          // drinnen, bis die Tür wieder aufgeht
          if (f.rein && f.w > 0) {
            C.hide(f.b, BONES);
            continue;
          }
          if (f.w <= 0) weiter(f);
        } else {
          const v = ART[f.i % 6] === 'kind' ? 1.15 : 0.85;
          f.u = Math.min(Z, f.u + v * dt);
          let i = 1;
          while (i < P.length - 1 && P[i][3] < f.u) i++;
          const p = P[i - 1],
            q = P[i],
            k = clamp((f.u - p[3]) / (q[3] - p[3] || 1));
          f.x = lerp(p[0], q[0], k);
          f.y = lerp(p[1], q[1], k) + 0.02;
          f.z = lerp(p[2], q[2], k);
          a = Math.atan2(q[0] - p[0], q[2] - p[2]);
          f.ph = (f.ph + (v * dt) / (1.05 * f.s)) % 1;
          gait(f.q, f.ph, 0, 1, 0.262, 0.09);
          if (f.u >= Z) {
            f.w = 1.5 + zufall() * 7;
            const n = E.get(f.e)?.e.find((e) => e.k === f.n);
            f.rein = !!n?.tuer;
            f.wa = n?.r ? Math.atan2(f.x - n.x, f.z - n.z) + (zufall() - 0.5) * 2 : a + (zufall() < 0.5 ? 1.3 : -1.3);
          }
        }
        f.a = f.a === undefined ? a : f.a + dreh(a - f.a) * Math.min(1, dt * 5);
        pose(C, f, f.q);
      }
      C.flush();
    },
  };
}
