// Hofmauer: bei vielen Bauwerken ist der Umriss größer als das Haus, es gehört noch ein Hof dazu. Der Endturm der
// Stadtmauer steht am Umriss, von dort schließt eine niedrige Mauer in derselben Art die Lücke bis zur Hauswand.
// Wo das Haus wirklich steht, zeigt sein eigener Bauplan (ctx.bauplan), eine Liste einzelner Bauten gibt es nicht.
// Am liebsten geradeaus. Steht dort etwas im Weg oder kommt keine Wand, folgt sie dem Rand des Hofs.
import { hyp, clamp, half } from './util.js';
import { G, Frame } from './geo.js';
import { fortw, fortt } from './fort-bau.js';
const TH = 0.28, // halbe Dicke
  NAH = 0.75, // so dicht am Umriss gilt eine Hauswand als Teil der Grenze
  GERADE = 4.5; // weiter reicht das gerade Stück nicht in den Hof
// Umriss als Vieleck mit Länge längs des Randes, u = Meter ab der ersten Ecke
function rand(it) {
  const f = new Frame(it.x, 0, it.z, it.rot || 0),
    [a, b] = half(it),
    P = it.r ? [...Array(16)].map((_, i) => [Math.sin((i * Math.PI) / 8) * a, Math.cos((i * Math.PI) / 8) * a]) : [[-a, b], [a, b], [a, -b], [-a, -b]],
    Q = P.map(([x, z]) => ((p) => [p[0], p[2]])(f.p(x, 0, z))),
    K = Q.map((p, i) => {
      const q = Q[(i + 1) % Q.length],
        l = hyp(q[0] - p[0], q[1] - p[1]),
        t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
      let n = [t[1], -t[0]];
      if ((it.x - p[0]) * n[0] + (it.z - p[1]) * n[1] > 0) n = [-n[0], -n[1]];
      return { p, q, l, t, n };
    });
  let U = 0;
  for (const k of K) (k.u = U), (U += k.l);
  return {
    K,
    U,
    // Stelle u: Punkt und Richtung nach außen
    at(u) {
      u = ((u % U) + U) % U;
      const k = K.findLast((k) => u >= k.u);
      return { p: [k.p[0] + k.t[0] * (u - k.u), k.p[1] + k.t[1] * (u - k.u)], n: k.n };
    },
    // nächste Stelle zu einem Punkt
    zu(x, z) {
      let b = null;
      for (const k of K) {
        const s = clamp((x - k.p[0]) * k.t[0] + (z - k.p[1]) * k.t[1], 0, k.l),
          d = hyp(k.p[0] + k.t[0] * s - x, k.p[1] + k.t[1] * s - z);
        if (!b || d < b.d) b = { d, u: k.u + s };
      }
      return b.u;
    },
  };
}
// Stehende Flächen des Bauplans bis Kopfhöhe, ohne Laub und Stoff, nach Feldern von einem Meter sortiert
function waende(g, y0, y1) {
  const [P, A, N] = g.D,
    o = new Map();
  for (let q = 0; q < g.n; q++) {
    if (A[q * 16 + 3] >= 2 || Math.abs(N[q * 6 + 1]) > 0.6) continue;
    const a = q * 12,
      lo = Math.min(P[a + 1], P[a + 4], P[a + 7], P[a + 10]),
      hi = Math.max(P[a + 1], P[a + 4], P[a + 7], P[a + 10]);
    if (hi < y0 || lo > y1) continue;
    const e = [a, lo, hi],
      f = (k, w) => Math.floor(w(P[a + k], P[a + 3 + k], P[a + 6 + k], P[a + 9 + k])),
      x1 = f(0, (...v) => Math.max(...v) + 0.3),
      z1 = f(2, (...v) => Math.max(...v) + 0.3);
    for (let i = f(0, (...v) => Math.min(...v) - 0.3); i <= x1; i++)
      for (let j = f(2, (...v) => Math.min(...v) - 0.3); j <= z1; j++) {
        const k = i * 4096 + j;
        (o.get(k) || o.set(k, []).get(k)).push(e);
      }
  }
  return { P, o };
}
// Waagrechter Strahl: Abstand zur nächsten Fläche, sonst tm
function strahl({ P, o }, x, y, z, dx, dz, tm) {
  let b = tm,
    war = null;
  for (let w = 0; w < b + 0.5; w += 0.5) {
    const k = Math.floor(x + dx * w) * 4096 + Math.floor(z + dz * w);
    if (k === war) continue;
    war = k;
    for (const [a, lo, hi] of o.get(k) || []) {
      if (y < lo || y > hi) continue;
      // Schnitt der Fläche mit der Höhe y, dort eine Strecke
      let p = null,
        q = null;
      for (let i = 0; i < 4; i++) {
        const c = a + i * 3,
          d = a + ((i + 1) % 4) * 3,
          h0 = P[c + 1] - y,
          h1 = P[d + 1] - y;
        if (h0 > 0 === h1 > 0) continue;
        const t = h0 / (h0 - h1),
          e = [P[c] + (P[d] - P[c]) * t - x, P[c + 2] + (P[d + 2] - P[c + 2]) * t - z];
        p ? (q = e) : (p = e);
      }
      if (!q) continue;
      const ex = q[0] - p[0],
        ez = q[1] - p[1],
        D = dx * ez - dz * ex;
      if (Math.abs(D) < 1e-9) continue;
      const t = (p[0] * ez - p[1] * ex) / D,
        s = (p[0] * dz - p[1] * dx) / D;
      if (t > 0 && t < b && s >= 0 && s <= 1) b = t;
    }
  }
  return b;
}
// ---------- Weg der Hofmauer ----------
// Liefert Linienzüge [[x, z], ...]
export function hofwege(it, plan, h, y0) {
  const R = rand(it),
    W = waende(plan, y0 - 9, y0 + 2.6),
    // Wand in Richtung d vor dem Punkt p: { t Abstand, frei: nichts steht davor } oder null. Sie muss breit sein, ein Zelt
    // oder ein Pfosten ist keine
    wand = (p, d, tm, H = [1.2, 1.75, 2.3], b = Math.max(y0, h(p[0] + d[0], p[1] + d[1]))) => {
      const bei = (s, y) => strahl(W, p[0] - d[1] * s - d[0] * 0.6, b + y, p[1] + d[0] * s - d[1] * 0.6, d[0], d[1], tm + 0.6) - 0.6,
        // mittlere Höhe: Fenster und Balken stören nicht
        L = [-1.4, -1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05, 1.4].map((s) => H.map((y) => bei(s, y)).sort((a, b) => a - b)[1]),
        t = L[4];
      if (t > tm - 0.01) return null;
      const breit = (k) => {
        let i = 4,
          j = 4;
        const ok = (q) => L[q] !== undefined && Math.abs(L[q] - t - k * (q - 4) * 0.35) < 0.2;
        while (ok(i - 1)) i--;
        while (ok(j + 1)) j++;
        return j - i;
      };
      if (Math.max(breit(0), breit((L[5] - L[3]) / 0.7), breit((L[5] - t) / 0.35), breit((t - L[3]) / 0.35)) < 4) return null;
      // steht etwas davor?
      let vor = t;
      for (const s of [-0.25, 0, 0.25]) for (const y of [0.3, 0.75, 1.2, 1.75]) vor = Math.min(vor, bei(s, y));
      return { t, frei: vor > t - 0.45 };
    },
    // Am Hang steht der Hof auf einem Sockel. Ist der mannshoch, ist er selbst die Mauer
    sockel = (u) => {
      const { p, n } = R.at(u),
        b = h(p[0] + n[0] * 0.5, p[1] + n[1] * 0.5);
      return y0 - b > 1.5 && wand(p, [-n[0], -n[1]], 0.9, [0.6, 1, 1.4], b);
    },
    Z = [],
    aussen = (p) => (p[0] - it.a[0]) * it.n[0] + (p[1] - it.a[1]) * it.n[1];
  const enden = [it.hier && { p: it.a, d: it.t_ }, it.dort && { p: it.b, d: [-it.t_[0], -it.t_[1]] }].filter(Boolean);
  let offen = 0;
  const gerade = enden.map((e) => {
    if (sockel(R.zu(...e.p))) return true;
    const w = wand(e.p, e.d, GERADE);
    if (!w?.frei) return void offen++;
    if (w.t > 0.3) Z.push([[e.p[0] - e.d[0] * 0.3, e.p[1] - e.d[1] * 0.3], [e.p[0] + e.d[0] * (w.t + 0.12), e.p[1] + e.d[1] * (w.t + 0.12)]]);
    return true;
  });
  if (!offen) return Z;
  // am Umriss entlang bis zur nächsten Hauswand: beide Richtungen prüfen, die kürzere zählt, bei Gleichstand die äußere
  const lauf = (e, s) => {
    const u0 = R.zu(...e.p),
      l = [];
    let vorn = 0;
    const ziel = enden.length > 1 ? R.zu(...enden[enden.indexOf(e) ? 0 : 1].p) : u0 + s * R.U * 0.5,
      weit = ((((ziel - u0) * s) % R.U) + R.U) % R.U;
    for (let v = 0.5; ; v += 0.3) {
      if (v > weit) {
        l.push({ u: u0 + s * weit });
        return { u0, s, v: weit, l, vorn: vorn / l.length, ganz: enden.length > 1 };
      }
      const q = R.at(u0 + s * v),
        w = wand(q.p, [-q.n[0], -q.n[1]], 2.2);
      l.push(q);
      if (sockel(u0 + s * v)) return { u0, s, v: v + 0.25, l, vorn: vorn / l.length };
      vorn += Math.sign(aussen(q.p));
      if (w && w.t < (w.frei ? 1.6 : NAH)) return { u0, s, v: v + 0.25, l, vorn: vorn / l.length, tief: w.t };
    }
  };
  const fertig = new Set();
  enden.forEach((e, i) => {
    if (gerade[i] || fertig.has(i)) return;
    const teuer = (w) => w.v + (w.tief || 0) * 1.6 + R.K.filter((k) => [-R.U, 0, R.U].some((o) => ((k.u + o - w.u0) * w.s > 0.4) & ((k.u + o - w.u0) * w.s < w.v))).length - w.vorn * 0.8,
      [w] = [lauf(e, 1), lauf(e, -1)].sort((a, b) => teuer(a) - teuer(b));
    if (w.ganz) fertig.add(1 - i);
    // Punkte: Anfang, Ecken des Umrisses dazwischen, Ende und das letzte Stück bis zur Wand
    const T = (u) => {
        const { p, n } = R.at(u);
        return [p[0] + n[0] * TH * 0.4, p[1] + n[1] * TH * 0.4];
      },
      L = [T(w.u0)];
    const eck = [];
    for (const k of R.K) for (const o of [-R.U, 0, R.U]) {
      const v = (k.u + o - w.u0) * w.s;
      if (v > 0.4 && v < w.v - 0.2) eck.push([v, k.p]);
    }
    for (const [, c] of eck.sort((a, b) => a[0] - b[0])) L.push(c);
    const E = R.at(w.u0 + w.s * w.v);
    L.push(T(w.u0 + w.s * w.v));
    if (w.tief > 0.2) L.push([E.p[0] - E.n[0] * (w.tief + 0.12), E.p[1] - E.n[1] * (w.tief + 0.12)]);
    Z.push(L);
  });
  return Z;
}
// ---------- Bauplan ----------
export function forth(it, ctx) {
  const g = new G(it.seed),
    plan = ctx.bauplan?.(it.hid);
  g.out.obst = [];
  if (!plan) return g;
  const Z = hofwege(it, plan.g, ctx.h, plan.y0);
  let k = 0;
  const stueck = (f, o) => {
    const { id, li, a, b, n, t_, x, z, w, d, r, rot, hid, ...S } = it,
      q = f({ ...S, th: TH, low: 1, h: it.hh, seed: it.seed + ++k * 7, dk: 'offen', inn: 'glatt', str: 0, tr: 0, ...o }, { ...ctx });
    g.add(q);
    g.out.obst.push(...(q.out.obst || []));
    g.out.lamps.push(...q.out.lamps);
    g.out.top = Math.max(g.out.top || 0, q.out.top || 0);
  };
  for (const L of Z)
    L.forEach((p, i) => {
      if (!i) return;
      const q = L[i - 1];
      if (hyp(p[0] - q[0], p[1] - q[1]) < 0.3) return;
      // die Zinnen schauen nach draußen: weg von der Mitte des Hofs, auf der Mauerlinie zur Feldseite
      const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
        v = L.length < 3 && i === 1 ? it.n : [m[0] - it.x, m[1] - it.z],
        si = -(p[1] - q[1]) * v[0] + (p[0] - q[0]) * v[1] > 0 ? 1 : -1;
      stueck(fortw, { t: 'fortw', pts: [q, p], w: 2 * TH, si });
      const n = L[i + 1];
      if (n && it.st !== 'palisade' && Math.min(hyp(p[0] - q[0], p[1] - q[1]), hyp(p[0] - n[0], p[1] - n[1])) > 1.3) stueck(fortt, { t: 'fortt', x: p[0], z: p[1], r: TH + 0.14, rot: Math.atan2(p[0] - it.x, p[1] - it.z), ty: 'stumpf', up: 0.62, top: 'zinnen', na: [], knick: 0, pk: 0 });
    });
  return g;
}
