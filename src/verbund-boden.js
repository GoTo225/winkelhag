// Verbindungen am Boden und zwischen Wänden: Stege, Leuchtpilze, Steinbrücken, Wehrgänge, Schwibbögen, Kreuzgänge, Höfe, Wimpel, Blumen
import { baumRegel, haenge, steg, strecke, stab, holz } from './verbund-baum.js';
import { stelzLage } from './wunder-stelzen.js';
import { wachtLage } from './umland-bau.js';
import { hecke, heckenArt } from './wunder-irrgarten.js';
import * as B from './kapelle-teile.js';
import * as H from './hof-teile.js';
import { bunting, laundry, paving, bogengang } from './build2.js';
import { lampion, kette } from './wunder-teile.js';
import { busch, blume, rosen } from './zierde-teile.js';
import { inside, sample } from './util.js';
const { P, PAL, IRON, GOLD, SEIL, M, K, Frame, rng, lerp, clamp, hyp, TAU, vary, mixc, hex, WL, wallMap } = B;
const aus = (it, dach) => B.aussehen(it, (...a) => rng(it.seed, 711, ...a), dach || ['ziegel', 'schindel', 'ziegel', 'schiefer', 'stroh']);
const an = (g, m) => g.out.lauf = { l: m };
// ---------- Wand suchen ----------
// Die Umrisse sagen nur, wo ein Bau steht. Wo seine Wand wirklich ist, sagt sein Netz: ein Strahl von p in Richtung d (waagerecht)
const ECKEN = [0, 3, 6, 0, 6, 9]; // zwei Dreiecke je Viereck
export function fuehler(v, it, netze = v.vb.netze(it)) {
  const T3 = [];
  for (const n of netze) {
    const G = n.mesh.geometry,
      X = G.attributes.position.array,
      o = n.mesh.position;
    T3.push([X, o]);
  }
  // y0..y1: nur diese Höhen, einmal vorsortiert
  return (p, d, breit = 1.2, hoch = 3) => {
    const D = [];
    for (const [X, o] of T3) {
      const px = o.x - p[0],
        pz = o.z - p[2],
        lo = p[1] - hoch - o.y,
        hi = p[1] + hoch - o.y;
      // je Viereck vier Ecken, erst grob aussortieren
      for (let q = 0, n = X.length; q < n; q += 12) {
        const y0 = X[q + 1],
          y1 = X[q + 4],
          y2 = X[q + 7],
          y3 = X[q + 10];
        if ((y0 < lo && y1 < lo && y2 < lo && y3 < lo) || (y0 > hi && y1 > hi && y2 > hi && y3 > hi)) continue;
        const s0 = (X[q + 2] + pz) * d[0] - (X[q] + px) * d[1],
          s1 = (X[q + 5] + pz) * d[0] - (X[q + 3] + px) * d[1],
          s2 = (X[q + 8] + pz) * d[0] - (X[q + 6] + px) * d[1],
          s3 = (X[q + 11] + pz) * d[0] - (X[q + 9] + px) * d[1];
        if ((s0 < -breit && s1 < -breit && s2 < -breit && s3 < -breit) || (s0 > breit && s1 > breit && s2 > breit && s3 > breit)) continue;
        // nicht über den Index: lod.js sortiert ihn nach Größe um, sobald ein Bau ruht
        for (const k of ECKEN) {
          const i = q + k,
            x = X[i] + px,
            z = X[i + 2] + pz;
          D.push(z * d[0] - x * d[1], X[i + 1] + o.y, x * d[0] + z * d[1]);
        }
      }
    }
    // In Streifen quer zum Strahl, dann trifft jeder nur auf wenige Dreiecke
    const B0 = -breit - 0.3,
      n = Math.ceil((2 * breit + 0.6) / 0.25),
      F = Array.from({ length: n }, () => []),
      fach = (s) => clamp(Math.floor((s - B0) / 0.25), 0, n - 1);
    for (let i = 0; i < D.length; i += 9) for (let k = fach(Math.min(D[i], D[i + 3], D[i + 6])), e = fach(Math.max(D[i], D[i + 3], D[i + 6])); k <= e; k++) F[k].push(i);
    // Abstand bis zum ersten Treffer, s quer, y Höhe
    return (s, y) => {
      let m = 1e9;
      for (const i of F[fach(s)]) {
        const s0 = D[i],
          y0 = D[i + 1],
          s1 = D[i + 3] - s0,
          y1 = D[i + 4] - y0,
          s2 = D[i + 6] - s0,
          y2 = D[i + 7] - y0,
          e = s1 * y2 - s2 * y1;
        if (e < 1e-6 && e > -1e-6) continue;
        const b = ((s - s0) * y2 - s2 * (y - y0)) / e,
          c = (s1 * (y - y0) - (s - s0) * y1) / e;
        if (b < 0 || c < 0 || b + c > 1) continue;
        const u = D[i + 2] + b * (D[i + 5] - D[i + 2]) + c * (D[i + 8] - D[i + 2]);
        if (u > -0.5 && u < m) m = u;
      }
      return m;
    };
  };
}
// Wände beider Bauten auf der Linie P-Q: Abstände von der Mitte, null wenn dort keine geschlossene Wand ist.
// quer: Stellen neben der Linie, die auch Wand sein müssen. Gibt { p, q } und wie weit die Fläche springt
function waende(v, y, quer = [0], max = 3, hoch = 3) {
  const [P0, Q0] = [v.P, v.Q],
    l = hyp(Q0[0] - P0[0], Q0[1] - P0[1]),
    A = [v.a.x, v.a.z],
    // berühren sich die Umrisse fast, zählt die Richtung der Mitten
    d = l > 0.3 ? [(Q0[0] - P0[0]) / l, (Q0[1] - P0[1]) / l] : ((e) => [(v.b.x - A[0]) / e, (v.b.z - A[1]) / e])(hyp(v.b.x - A[0], v.b.z - A[1])),
    m = [(P0[0] + Q0[0]) / 2, y, (P0[1] + Q0[1]) / 2],
    br = Math.max(...quer.map(Math.abs)) + 0.1;
  v.fA ??= fuehler(v, v.a);
  v.fB ??= fuehler(v, v.b);
  const f = v.fA(m, [-d[0], -d[1]], br, hoch),
    g = v.fB(m, d, br, hoch);
  return (y) => {
    const a = quer.map((s) => f(-s, y)),
      b = quer.map((s) => g(s, y)),
      [a0, a1, b0, b1] = [Math.min(...a), Math.max(...a), Math.min(...b), Math.max(...b)];
    if (a1 > l / 2 + max || b1 > l / 2 + max) return null;
    const p = (u) => [m[0] + d[0] * u, y, m[2] + d[1] * u];
    return { p: p(-a0), q: p(b0), a1: a1 - a0, b1: b1 - b0, d, L: a0 + b0, tief: [p(-a1), p(b1)] };
  };
}
// ---------- Linie am Boden ----------
// Weg von P nach Q auf dem Gelände, geschwungen. at(t, quer) auf der Mitte, n Stücke
function bogenweg(v, sch = 0.12, ab = 0.35) {
  const r = v.R(5),
    [p, q] = [v.P, v.Q],
    L = hyp(q[0] - p[0], q[1] - p[1]) || 1,
    tx = (q[0] - p[0]) / L,
    tz = (q[1] - p[1]) / L,
    s = (r.is(0.5) ? 1 : -1) * L * sch * r.r(0.6, 1.2),
    f = (t) => [lerp(p[0], q[0], t) + tz * s * Math.sin(t * TAU), lerp(p[1], q[1], t) - tx * s * Math.sin(t * TAU)];
  return {
    L: L * (1 + sch),
    at(t, o = 0, y = 0) {
      const a = f(t - 0.01),
        b = f(t + 0.01),
        l = hyp(b[0] - a[0], b[1] - a[1]) || 1,
        x = (a[0] + b[0]) / 2 + ((b[1] - a[1]) / l) * o,
        z = (a[1] + b[1]) / 2 - ((b[0] - a[0]) / l) * o;
      return [x, v.h(x, z) + y, z, Math.atan2(b[0] - a[0], b[1] - a[1])];
    },
    ab: ab / L,
  };
}
const flachweg = (v, n = 8) => {
  const w = bogenweg(v);
  return Array.from({ length: n + 1 }, (_, i) => w.at(i / n).slice(0, 3));
};
const gerade = (v, y = 0) => [v.P, v.Q].map(([x, z]) => [x, v.h(x, z) + y, z]);
const trocken = (v, weg = gerade(v)) => {
  for (let i = 1; i < weg.length; i++) for (let k = 0; k <= 4; k++) if (v.nass(lerp(weg[i - 1][0], weg[i][0], k / 4), lerp(weg[i - 1][2], weg[i][2], k / 4))) return false;
  return true;
};
const steil = (v) => Math.abs(v.h(...v.P) - v.h(...v.Q)) / Math.max(1, v.gap);
const fr = (p, r = p[3] || 0) => new Frame(p[0], p[1], p[2], r);
const malPfad = (w, c = 'rgb(70,60,0)') => (L, { c1, line }) => line(c1, L.weg.map((p) => ({ x: p[0], z: p[2] })), w, c);
// ---------- Stege zwischen Pfahlbauten ----------
const stegZu = (v, D, E) => {
  // E: Ziel mit Richtung hinaus oder null (Anleger). Über Eck kommt ein kleines Podest dazu
  let best = null;
  const [a, b] = [v.a, v.b];
  const k = (e) => [e.x + e.nx * 1.15, e.y, e.z + e.nz * 1.15],
    // Wege vom Haus weg: geradeaus, über ein Podest, oder hinten herum
    raus = (e) => [[], ...(e.nx === undefined ? [] : [[k(e)], ...(e.um ? [[k(e), e.um]] : [])])];
  for (const p of D)
    for (const q of E)
      for (const A of raus(p))
        for (const C of raus(q)) {
          const weg = [[p.x, p.y, p.z], ...A, ...[...C].reverse(), [q.x, q.y, q.z]],
            n = weg.length - 1,
            i0 = A.length, // das lange Stück zwischen den Bauten
            [u, w] = [weg[i0], weg[i0 + 1]],
            L = hyp(w[0] - u[0], w[2] - u[2]) || 1,
            wi = (e, s) => ((w[0] - u[0]) * e.nx + (w[2] - u[2]) * e.nz) * s;
          if ((!A.length && wi(p, 1) < L * 0.8) || (!C.length && q.nx !== undefined && wi(q, -1) < L * 0.8)) continue;
          // nicht quer durch ein eigenes Haus
          let l = n * 0.8;
          for (let i = 1; i <= n; i++) l += hyp(weg[i][0] - weg[i - 1][0], weg[i][2] - weg[i - 1][2]);
          if (l > 27 || l < 1 || (best && l >= best.l)) continue;
          let zu = false;
          for (let t = A.length ? 0 : 0.1; t <= (C.length ? 1 : 0.9) && !zu; t += 0.05) ((x, z) => (zu = inside(a, x, z, A.length ? 0.3 : -0.2) || (!!b.w && inside(b, x, z, C.length ? 0.3 : -0.2))))(lerp(u[0], w[0], t), lerp(u[2], w[2], t));
          if (!zu) best = { l, p, q, weg };
        }
  return best;
};
const stelzNotiz = (p) => ({ s: p.s, u: +p.u.toFixed(2), v: +p.v.toFixed(2), p: p.p });
const bohlen = (g, s, b, st, r) => holz(g, () => {
  for (let k = 0; k < 5; k++) g.hex8([-0.07, 0].flatMap((y) => [s.at(k / 5, y, -b), s.at((k + 0.93) / 5, y, -b), s.at((k + 0.93) / 5, y, b), s.at(k / 5, y, b)]), vary(r, st.wc, 0.15));
});
function podest(g, p, st, r, h, rot) {
  const f = new Frame(p[0], p[1], p[2], rot);
  holz(g, () => {
    for (let i = 0; i < 6; i++) g.box(f, -0.62 + (i + 0.5) * 0.207, -0.07, 0, 0.19, 0.075, 1.28, vary(r, st.wc, 0.16));
  });
  for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) ((q) => stab(g, [q[0], h(q[0], q[2]) - 0.4, q[2]], [q[0], p[1] - 0.05, q[2]], 0.085, vary(r, st.tc, 0.12)))(f.p(x, 0, z));
}
const stelzPlan = (v, E, tief, D = stelzLage(v.a, v.vb.umfeld(v.a))) => {
  const w = stegZu(v, D, E);
  if (!w) return null;
  for (let i = 1; i < w.weg.length; i++) for (let k = 0; k <= 6; k++) {
    const p = [0, 1, 2].map((j) => lerp(w.weg[i - 1][j], w.weg[i][j], k / 6));
    if (p[1] - Math.max(v.h(p[0], p[2]), WL) < tief) return null;
  }
  return { weg: w.weg, breit: 1.1, hoch: true, key: 'steg' + w.weg.length, an: [stelzNotiz(w.p), w.q.s === undefined ? null : stelzNotiz(w.q)] };
};
export const stelzRegel = {
  weite: 14,
  max: 3,
  plan: (v) => stelzPlan(v, stelzLage(v.b, v.vb.umfeld(v.b)), 0.25),
  linie: ['jetty', 'anleger'],
  hin: 3,
  lose(v) {
    const P_ = sample(v.b.pts, 0.5),
      l = v.b.pts.length > 1 ? P_.filter((p) => v.nass(p.x, p.z) && [v.b.pts[0], v.b.pts.at(-1)].every((e) => hyp(p.x - e[0], p.z - e[1]) > 2.2)) : [], // am Kopf stehen Kran und Laternen
      y = v.b.y ?? WL + 0.69,
      w = (v.b.w || 2) / 2 - 0.1;
    // Rand des Anlegers, der näher liegt
    return stelzPlan(v, l.map((p) => ((s) => ({ x: p.x - p.tz * s * w, y, z: p.z + p.tx * s * w, nx: -p.tz * s, nz: p.tx * s }))((v.a.x - p.x) * -p.tz + (v.a.z - p.z) * p.tx > 0 ? 1 : -1)).map((e) => ({ ...e })), 0.1);
  },
  bau(g, v, L) {
    const st = aus(v.a, ['schindel']),
      r = v.R(1),
      { weg } = L,
      lauf = [];
    st.wc = mixc(st.wc, hex(0x9a9284), 0.35);
    for (let i = 1; i < weg.length; i++) {
      const p = [...weg[i - 1]],
        q = [...weg[i]],
        l = hyp(q[0] - p[0], q[2] - p[2]),
        sl = Math.abs(q[1] - p[1]) / l,
        kurz = weg.length > 2 && l < 1.3;
      const s = kurz ? strecke(p, q) : l > 5.5 && sl < 0.35 && r.is(0.45) ? haenge(g, p, q, 0.92, st, r, { rank: 0.2 }) : steg(g, p, q, 0.98, st, r, v.h, { stufen: sl > 0.3 ? 1 : 0 });
      if (kurz) {
        bohlen(g, s, 0.5, st, r);
      }
      if (i < weg.length - 1) podest(g, q, st, r, v.h, s.r);
      for (let k = 0; k <= 4; k++) lauf.push(s.at(k / 4));
    }
    an(g, lauf);
  },
};
// ---------- Pilzhäuser: leuchtender Pfad und Pilzbrücke ----------
const PILZL = [[hex(0x4fe0c0), hex(0x9ff5dc)], [hex(0xffb04a), hex(0xffdc8a)], [hex(0x9a7cff), hex(0xcfc0ff)], [hex(0x8fe05a), hex(0xd4f7a0)]],
  PILZH = [0xb8382a, 0xd07a34, 0x8a5636, 0xd9b45a, 0x6a4a7c, 0x3f7f86].map(hex);
// Leuchtpilz: Stiel, Hut, glühende Unterseite
function leuchtpilz(g, p, s, c, li, r, licht) {
  const f = fr(p),
    a = r.r(-0.12, 0.12) * s,
    b = r.r(-0.12, 0.12) * s,
    h = s * r.r(0.75, 1.15),
    R = s * r.r(0.42, 0.6);
  g.tube(f.p(0, -0.1, 0), f.p(a * 0.4, h * 0.55, b * 0.4), s * 0.1, hex(0xeadfc4), 6);
  g.tube(f.p(a * 0.4, h * 0.5, b * 0.4), f.p(a, h, b), s * 0.085, hex(0xeadfc4), 6);
  g.cyl(f, a, h - 0.03 * s, b, R * 0.3, R * 0.94, 0.05 * s, 9, li[0], licht ? K.fire : K.glow, false);
  g.cyl(f, a, h + 0.02 * s, b, R, R * 0.82, R * 0.3, 9, c, 0, false);
  g.cyl(f, a, h + 0.02 * s + R * 0.3, b, R * 0.82, R * 0.12, R * 0.42, 9, vary(r, c, 0.05), 0, true);
  for (let i = 0; i < 5; i++) {
    const w = i * 1.3 + r(),
      q = R * 0.78;
    g.sphere(f.p(a + Math.sin(w) * q, h + 0.02 * s + R * 0.34, b + Math.cos(w) * q), 0.055 * s, 0.03 * s, 0.055 * s, hex(0xf6efdc), 0, 5, 3);
  }
  if (licht) g.out.lamps.push([f.x, f.z, 1.6 + s * 1.6, f.y + h * 0.9]);
}
export const pilzRegel = {
  weite: 12,
  nah: 0.8,
  max: 3,
  plan(v) {
    if (steil(v) > 0.6) return null;
    const weg = flachweg(v);
    return { weg, breit: 1.1, locker: true, wegfrei: true, art: trocken(v, weg) ? 'pfad' : 'steg' };
  },
  bau(g, v, L) {
    const r = v.R(1),
      w = bogenweg(v),
      li = PILZL[rng(v.a.seed, 846, 3).i(4)],
      hu = [r.p(PILZH), r.p(PILZH)],
      nass = L.art === 'steg',
      br = nass ? [0.08, 0.92] : w.L > 5.5 ? ((m, h) => [m - h, m + h])(0.5, 1.5 / w.L) : null;
    if (br) {
      // Brücklein, Pilze als Pfosten
      const p = w.at(br[0]),
        q = w.at(br[1]);
      p[1] = Math.max(p[1], nass ? WL + 0.35 : -9) + 0.02;
      q[1] = Math.max(q[1], nass ? WL + 0.35 : -9) + 0.02;
      const s = strecke(p, q, -clamp(hyp(q[0] - p[0], q[2] - p[2]) * 0.2, 0.4, 1)),
        n = Math.round(s.L / 0.24);
      holz(g, () => {
        for (let i = 0; i < n; i++) g.hex8([-0.09, 0].flatMap((y) => [s.at(i / n, y, -0.55), s.at((i + 0.93) / n, y, -0.55), s.at((i + 0.93) / n, y, 0.55), s.at(i / n, y, 0.55)]), vary(r, hex(0xb08a5c), 0.16));
      });
      for (const o of [-1, 1])
        for (let i = 0; i < 6; i++) {
          g.tube(s.at(i / 6, -0.1, o * 0.5), s.at((i + 1) / 6, -0.1, o * 0.5), 0.08, hex(0x6b5138), 6);
          g.tube(s.at(i / 6, 0.62, o * 0.58), s.at((i + 1) / 6, 0.62, o * 0.58), 0.035, SEIL, 5);
          if (i === 0 || i === 5) ((t) => leuchtpilz(g, s.at(t, -0.12, o * 0.62), 0.92, hu[i % 2], li, r, i === (o < 0 ? 5 : 0)))(i === 5 ? 1 : 0);
          else g.tube(s.at(i / 6, -0.1, o * 0.56), s.at(i / 6, 0.7, o * 0.58), 0.045, hex(0x8a6a48), 5);
        }
      an(g, Array.from({ length: 9 }, (_, i) => s.at(i / 8)));
    }
    const drin = (t) => br && t > br[0] - 0.04 && t < br[1] + 0.04,
      ok = (p, m) => !v.nass(p[0], p[2]) && v.frei(p[0], p[2], m);
    // Trittsteine
    const n = Math.round(w.L / 0.62);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        p = w.at(t, r.r(-0.12, 0.12));
      if (drin(t) || !ok(p, 0)) continue;
      const f = fr([p[0], p[1] - 0.06, p[2]], r() * 3);
      g.cyl(f, 0, 0, 0, r.r(0.24, 0.32), r.r(0.2, 0.26), 0.11, 7, P.stoneC(r, PAL.stone[2], 0.7));
    }
    // Pilze links und rechts, in Grüppchen
    const m = Math.round(w.L / 0.5);
    for (let i = 0; i < m; i++)
      for (const o of [-1, 1]) {
        const t = (i + r.r(0.2, 0.8)) / m;
        if (drin(t) || r.is(0.3)) continue;
        const p = w.at(t, o * r.r(0.5, 0.85));
        if (!ok(p, 0.15)) continue;
        leuchtpilz(g, p, r.p([0.22, 0.3, 0.4, 0.55, 0.8]), hu[(i + (o > 0)) % 2], li, r, i % 3 === (o > 0 ? 1 : 0));
      }
  },
  mal: (L, { c1, line }) => L.art === 'pfad' && line(c1, L.weg.map((p) => ({ x: p[0], z: p[2] })), 1.3, 'rgb(60,40,0)'),
};
// ---------- Türme: steinerne Bogenbrücke oder hölzerner Wehrgang ----------
const turmPlan = (h0, weit) => (v) => {
  const p = gerade(v, h0),
    d = Math.abs(p[0][1] - p[1][1]);
  if (d > 3.2 || d > v.gap) return null;
  const y = Math.max(p[0][1], p[1][1]);
  p[0][1] = p[1][1] = y;
  return { weg: p, breit: weit, hoch: true };
};
// Pforte: ein kleiner Vorbau, der im Turm steckt. So sitzt die Brücke an jeder Wand, auch an einer krummen
export function pforte(g, p, d, tief, st, r, { b = 1.25, h = 2.15, stein = true, seiten = false } = {}) {
  const f = new Frame(p[0], p[1], p[2], Math.atan2(d[0], d[1])),
    t = tief + 0.35,
    W = b + 0.62,
    m = wallMap(f, -W / 2, 0.42, W / 2, 0.42);
  if (stein) {
    const A = P.mkArch(b - 0.2);
    P.stone(g, m, W, -0.35, h + 0.45, [{ u: W / 2, v: -0.02, w: b - 0.2, h, arch: true }], st.sc, r, { t: 0.4, both: true, len: 0.45 });
    A.ring(g, m, W / 2, h - A.rise, 0.2, -0.1, 0.09, () => P.stoneC(r, st.lt, 0.5));
    for (const s of [-1, 1]) g.box(f, s * (W / 2 - 0.16), -0.35, 0.05 - t / 2, 0.32, h + 0.8, t, vary(r, st.sc, 0.08));
    g.box(f, 0, h + 0.1, 0.1 - t / 2, W, 0.35, t + 0.1, vary(r, st.sc, 0.06));
    // auch die Seiten aus Stein, wo man sie sieht
    if (seiten) for (const s of [-1, 1]) P.stone(g, s > 0 ? wallMap(f, W / 2 + 0.03, 0.36, W / 2 + 0.03, 0.05 - t) : wallMap(f, -W / 2 - 0.03, 0.05 - t, -W / 2 - 0.03, 0.36), t + 0.31, -0.35, h + 0.45, [], st.sc, r, { t: 0.2, len: 0.42 });
  } else
    holz(g, () => {
      for (const s of [-1, 1]) g.box(f, s * (W / 2 - 0.09), -0.3, 0.2 - t / 2, 0.18, h + 0.5, t + 0.35, vary(r, st.tc, 0.08));
      g.box(f, 0, h, 0.2 - t / 2, W, 0.22, t + 0.35, st.tc);
    });
  // Tür
  const q = wallMap(f, -b / 2, 0.12, b / 2, 0.12);
  g.mk = M.wood;
  for (let i = 0; i < 5; i++) g.hx(q, (i * b) / 5 + 0.01, ((i + 1) * b) / 5 - 0.01, 0, h - 0.02, -0.06, 0.02, vary(r, st.pt, 0.08));
  g.mk = 0;
  for (const y of [0.4, h - 0.55]) g.hx(q, 0.1, b - 0.15, y, y + 0.08, 0.02, 0.05, IRON);
  g.sphere(q.at(b - 0.24, 1, 0.07), 0.05, 0.05, 0.05, GOLD, 0, 6, 4);
  g.mk = M.box;
  // Dächlein
  const s = f.sub(0, h + 0.44, 0.1 - t / 2, Math.PI / 2);
  P.gableRoof(g, s, { L: t + 0.75, D: W / 2, y: 0, p: 1.1, ov: 0.16, ox: 0.06, kind: st.rk, col: st.rc, gable: 3, mat: 'holz', pc: st.wc, tc: st.tc, seed: r.i(1e6), winr: 0, sag: 0.02 });
  P.lantern(g, m, stein ? W / 2 + b / 2 + 0.06 : W / 2 + b / 2 + 0.2, 1.35, r);
  return f;
}
function steinbruecke(g, p, q, st, r, h) {
  const L = hyp(q[0] - p[0], q[2] - p[2]),
    w = 1.7,
    y = p[1],
    f = new Frame((p[0] + q[0]) / 2, y, (p[2] + q[2]) / 2, Math.atan2(q[0] - p[0], q[2] - p[2]) - Math.PI / 2),
    n = L < 9 ? 1 : L < 16 ? 2 : 3,
    pf = 0.95,
    sp = (L - pf * (n - 1)) / n,
    an_ = -L / 2,
    grund = (x, z) => ((e) => h(e[0], e[2]) - y)(f.p(x, 0, z)),
    st0 = 0.72, // Scheitel unter der Bahn
    pfeil = clamp(sp * 0.36, 0.8, 2.4),
    unten = (x) => {
      // Höhe der Laibung bei x: flacher Korbbogen
      const k = (x - an_) % (sp + pf),
        u = k > sp ? null : (k / sp) * 2 - 1;
      return u === null ? -99 : -st0 - pfeil * (1 - Math.sqrt(Math.max(0, 1 - u * u)));
    },
    N = Math.max(10, Math.round(L / 0.42)),
    oben = (x) => 0.22 * (1 - ((2 * x) / L) ** 2); // leicht gewölbt
  // Keilsteine der Bögen, Mauer darüber
  for (let i = 0; i < n; i++) {
    const c = an_ + i * (sp + pf) + sp / 2,
      k = Math.max(9, Math.round(sp * 2.4));
    for (let j = 0; j < k; j++) {
      const e = (t, R) => [c + Math.cos(t) * (sp / 2 + R), -st0 - pfeil + Math.sin(t) * (pfeil + R)],
        a = Math.PI * (j / k) + 0.01,
        b = Math.PI * ((j + 1) / k) - 0.01,
        Q = [e(a, 0), e(b, 0), e(b, 0.4), e(a, 0.4)],
        o = w / 2 + 0.07;
      g.hex8([...Q.map((v) => f.p(v[0], v[1], -o)), ...Q.map((v) => f.p(v[0], v[1], o))], P.stoneC(r, st.lt, 0.7));
    }
  }
  for (const s of [-1, 1]) {
    const m = wallMap(f, s > 0 ? -L / 2 : L / 2, (s * w) / 2, s > 0 ? L / 2 : -L / 2, (s * w) / 2);
    // Zwickel in schmalen Streifen, jeder bis zur Laibung
    for (let i = 0; i < N; i++) {
      const u0 = (i / N) * L,
        u1 = ((i + 1) / N) * L,
        x = (u) => (s > 0 ? -L / 2 + u : L / 2 - u),
        b = Math.max(unten(x(u0) + 1e-4), unten(x(u1) - 1e-4)) + 0.18,
        t = oben(x((u0 + u1) / 2)) - 0.12;
      if (b < -20) continue;
      const z = Math.max(1, Math.round((t - b) / 0.34));
      for (let j = 0; j < z; j++) if (t - b > 0.05) g.hx(m, u0 + 0.008, u1 - 0.008, lerp(b, t, j / z) + 0.006, lerp(b, t, (j + 1) / z) - 0.006, -0.3, r.r(-0.01, 0.025), P.stoneC(r, st.sc));
      // Gesims und Brüstung
      g.hx(m, u0 + 0.005, u1 - 0.005, t, t + 0.13, -0.4, 0.13, P.stoneC(r, st.lt, 0.4));
      g.hx(m, u0 + 0.005, u1 - 0.005, t + 0.13, t + 0.82, -0.24, 0.02, P.stoneC(r, st.sc, 0.9));
      g.hx(m, u0 + 0.005, u1 - 0.005, t + 0.82, t + 0.95, -0.3, 0.08, P.stoneC(r, st.lt, 0.4));
    }
  }
  // Bahn
  for (let i = 0; i < N; i++)
    for (let j = 0; j < 3; j++) {
      const x0 = (i / N - 0.5) * L,
        x1 = ((i + 1) / N - 0.5) * L,
        z0 = (j / 3 - 0.5) * (w - 0.3),
        z1 = ((j + 1) / 3 - 0.5) * (w - 0.3),
        Q = (o) => [f.p(x0 + 0.01, oben(x0) + o, z0 + 0.01), f.p(x1 - 0.01, oben(x1) + o, z0 + 0.01), f.p(x1 - 0.01, oben(x1) + o, z1 - 0.01), f.p(x0 + 0.01, oben(x0) + o, z1 - 0.01)];
      g.hex8([...Q(-0.25), ...Q(0)], P.stoneC(r, PAL.stone[2], 0.7));
    }
  // Pfeiler
  for (let i = 1; i < n; i++) {
    const x = an_ + i * (sp + pf) - pf / 2,
      b = Math.min(grund(x, 0), grund(x, 0.8), grund(x, -0.8)) - 0.6,
      F = [[-pf / 2, w / 2, pf / 2, w / 2], [pf / 2, w / 2, pf / 2, -w / 2], [pf / 2, -w / 2, -pf / 2, -w / 2], [-pf / 2, -w / 2, -pf / 2, w / 2]];
    for (const [a, c, d, e] of F) ((m) => P.stone(g, m, m.L, b, oben(x) - 0.1, [], st.sc, r, { t: 0.3, len: 0.5 }))(wallMap(f, x + a, c, x + d, e));
    g.out.obst = [...(g.out.obst || []), ...[-0.5, 0.5].map((z) => ((e) => [e[0], e[2], 0.6])(f.p(x, 0, z)))];
  }
  // Laternen und Ranken
  const k = Math.max(1, Math.round(L / 6));
  for (let i = 0; i < k; i++) {
    const s = i % 2 ? 1 : -1,
      x = ((i + 0.5) / k - 0.5) * L,
      e = f.p(x, oben(x) + 0.82, s * (w / 2 - 0.1));
    g.tube(e, [e[0], e[1] + 1.25, e[2]], 0.035, IRON, 6);
    B.schein(g, new Frame(e[0], e[1] + 1.22, e[2]), 0, 0, 0, 0.17, 0.26);
    g.cyl(new Frame(e[0], e[1] + 1.48, e[2]), 0, 0, 0, 0.17, 0.02, 0.16, 6, IRON, 0, false);
    g.out.lamps.push([e[0], e[2], 4.2, e[1] + 1.3]);
  }
  for (const s of [-1, 1]) if (r.is(0.7)) {
    const x0 = r.r(-0.4, 0.2) * L;
    for (let i = 0; i < 46; i++) ((x, y) => g.leaf(f.p(x, oben(x) + 0.75 - y, s * (w / 2 + 0.12)), r.r(0.13, 0.22), [r.r(-0.3, 0.3), 0.4, s], vary(r, r.p([hex(0x4d7a36), hex(0x6a8f42)]), 0.2)))(x0 + r() * L * 0.25, r() ** 2 * 1.3);
  }
  return Array.from({ length: 11 }, (_, i) => ((x) => f.p(x, oben(x), 0))((i / 10 - 0.5) * (L + 0.5)));
}
const turmHoehen = (y0, l) => l.map((h) => y0 + h);
function suche(v, ys, quer, max) {
  const w = waende(v, ys[0], quer, max, Math.max(...ys) - Math.min(...ys) + 2.6);
  for (const y of ys) {
    // Boden, Kopfhöhe und Seiten müssen Wand sein
    const a = w(y + 0.3),
      b = a && w(y + 1.8);
    if (b && Math.max(a.a1, a.b1, b.a1, b.b1) < 1 && Math.abs(b.L - a.L) < 1.6) return { ...(a.L < b.L ? a : b), t: [Math.max(a.a1, b.a1, 0.2) + Math.abs(a.L - b.L), Math.max(a.b1, b.b1, 0.2) + Math.abs(a.L - b.L)], y };
  }
  return null;
}
export const bruecke = {
  weite: 17,
  nah: 1,
  max: 3,
  tasten: true,
  plan: turmPlan(4.4, 1.9),
  bau(g, v, L) {
    const st = aus(v.a, ['schiefer', 'ziegel']),
      r = v.R(1),
      y0 = L.weg[0][1] - 4.4,
      w = suche(v, turmHoehen(y0, [4.4, 5.2, 3.7, 6, 3.1]), [0, -0.45, 0.45], 3.6);
    // ohne glatte Wand bleibt ein Laternenpfad am Boden
    if (!w || w.L < 0.8) return irrlicht.bau(g, v, L);
    const p = [w.p[0], w.y, w.p[2]],
      q = [w.q[0], w.y, w.q[2]],
      l = steinbruecke(g, p, q, st, r, v.h);
    pforte(g, p, w.d, w.t[0], st, r);
    pforte(g, q, [-w.d[0], -w.d[1]], w.t[1], st, r);
    an(g, l.slice(1, -1));
  },
};
export const wehrgang = {
  weite: 16,
  nah: 0.5,
  max: 3,
  plan(v) {
    const L = stelzPlan(v, wachtLage(v.b, v.vb.umfeld(v.b)), 2.4, wachtLage(v.a, v.vb.umfeld(v.a)));
    if (!L) return null;
    const { weg } = L,
      l = weg.reduce((m, p, i) => (i ? m + hyp(p[0] - weg[i - 1][0], p[2] - weg[i - 1][2]) : 0), 0);
    return Math.abs(weg[0][1] - weg.at(-1)[1]) > l * 0.55 ? null : { ...L, breit: 1.5 };
  },
  bau(g, v, L) {
    const st = aus(v.a, ['schindel']),
      r = v.R(1),
      { weg } = L,
      lauf = [],
      y = weg[0][1],
      l = weg.length - 1;
    // Höhenunterschied auf die ganze Länge verteilen
    const len = [0];
    for (let i = 1; i <= l; i++) len.push(len[i - 1] + hyp(weg[i][0] - weg[i - 1][0], weg[i][2] - weg[i - 1][2]));
    const W = weg.map((p, i) => [p[0], lerp(y, weg[l][1], len[i] / len[l]), p[2]]);
    for (let i = 1; i <= l; i++) {
      const kurz = l > 1 && len[i] - len[i - 1] < 1.3,
        sl = Math.abs(W[i][1] - W[i - 1][1]) / (len[i] - len[i - 1]),
        s = kurz ? strecke(W[i - 1], W[i]) : steg(g, W[i - 1], W[i], 1.25, st, r, v.h, { dach: sl < 0.3 ? 1 : 0, stufen: sl > 0.3 ? 1 : 0 });
      if (kurz) bohlen(g, s, 0.6, st, r);
      // Brustwehr aus Bohlen mit Scharten
      else holz(g, () => {
        const n = Math.round(s.L / 0.3);
        for (const o of [-1, 1]) for (let k = 0; k < n; k++) {
          const t = k % 5 === 2 ? 0.62 : r.r(1.12, 1.2),
            Q = (e) => [s.at(k / n + 0.004, -0.12, o * (0.67 + e)), s.at((k + 0.95) / n, -0.12, o * (0.67 + e)), s.at((k + 0.95) / n, t, o * (0.67 + e)), s.at(k / n + 0.004, t, o * (0.67 + e))];
          g.hex8([...Q(0), ...Q(0.06)], vary(r, st.wc, 0.16));
        }
      });
      if (!kurz && s.L > 2.5) for (let k = 0; k < 2; k++) {
        const c = [hex(0xb03a2e), hex(0x2f5d8a), hex(0xd9a233)][v.a.seed % 3],
          e = (u, y) => s.at((k ? 0.72 : 0.28) + (u - 0.5) * (0.7 / s.L), 0.5 - y, k ? 0.77 : -0.77);
        for (let j = 0; j < 4; j++) g.quad(e(0, j * 0.27), e(1, j * 0.27), e(1, (j + 1) * 0.27), e(0, (j + 1) * 0.27), c, K.cloth);
        g.quad(e(0, 1.08), e(0.5, 1.08), e(0.25, 1.36), e(0, 1.08), c, K.cloth);
        g.quad(e(0.5, 1.08), e(1, 1.08), e(0.75, 1.36), e(0.5, 1.08), c, K.cloth);
      }
      if (i < l) podest(g, W[i], st, r, v.h, s.r);
      for (let k = 0; k <= 5; k++) lauf.push(s.at(k / 5));
    }
    an(g, lauf);
  },
};
// ---------- Stadt: Schwibbögen, gedeckter Gang, Hoftor ----------
function schwibbogen(g, p, q, st, r, y) {
  const L = hyp(q[0] - p[0], q[2] - p[2]),
    f = new Frame((p[0] + q[0]) / 2, y, (p[2] + q[2]) / 2, Math.atan2(q[0] - p[0], q[2] - p[2]) - Math.PI / 2),
    h = clamp(L * 0.3, 0.35, 1.3),
    n = Math.max(7, Math.round(L * 3.2)),
    X = (t, d) => [(-Math.cos(t) * (L + 0.24)) / 2, Math.sin(t) * h + d];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI + 0.012,
      b = ((i + 1) / n) * Math.PI - 0.012,
      Q = [X(a, 0), X(b, 0), X(b, 0.36), X(a, 0.36)],
      o = 0.3;
    g.hex8([...Q.map((e) => f.p(e[0], e[1], -o)), ...Q.map((e) => f.p(e[0], e[1], o))], P.stoneC(r, st.lt, 0.7));
    // Aufmauerung bis zur waagerechten Krone
    const [x0, y0] = X(a, 0.37),
      [x1, y1] = X(b, 0.37),
      t = h + 0.62,
      z = Math.max(1, Math.round((t - Math.max(y0, y1)) / 0.26));
    for (let j = 0; j < z; j++) {
      const u = lerp(Math.max(y0, y1), t, j / z),
        v = lerp(Math.max(y0, y1), t, (j + 1) / z);
      if (v - u > 0.03) g.hex8([...[[x0 + 0.005, j ? u : y0], [x1 - 0.005, j ? u : y1], [x1 - 0.005, v - 0.01], [x0 + 0.005, v - 0.01]].map((e) => f.p(e[0], e[1], -0.24)), ...[[x0 + 0.005, j ? u : y0], [x1 - 0.005, j ? u : y1], [x1 - 0.005, v - 0.01], [x0 + 0.005, v - 0.01]].map((e) => f.p(e[0], e[1], 0.24))], P.stoneC(r, st.sc));
    }
  }
  // Ziegelabdeckung
  const m = Math.max(3, Math.round(L / 0.3));
  g.mk = M.tile;
  for (const s of [-1, 1]) for (let i = 0; i < m; i++) {
    const x = (k) => (k / m - 0.5) * (L + 0.1),
      t = h + 0.62,
      Q = (d) => [f.p(x(i) + 0.008, t + d, s * 0.36), f.p(x(i + 1) - 0.008, t + d, s * 0.36), f.p(x(i + 1) - 0.008, t + 0.2 + d, 0), f.p(x(i) + 0.008, t + 0.2 + d, 0)];
    g.hex8(s > 0 ? [...Q(0), ...Q(0.06)] : [...Q(0.06), ...Q(0)], vary(r, st.rk === 'stroh' ? PAL.ziegel[0] : st.rc, 0.16));
  }
  g.mk = M.box;
  return { f, h, L };
}
// Fachwerkgang im ersten Stock von Wand zu Wand
function gang(g, p, q, st, r, y) {
  const L = hyp(q[0] - p[0], q[2] - p[2]) + 0.3,
    f = new Frame((p[0] + q[0]) / 2, y, (p[2] + q[2]) / 2, Math.atan2(q[0] - p[0], q[2] - p[2]) - Math.PI / 2),
    w = 0.95,
    h = 2.05,
    n = Math.max(1, Math.round(L / 1.35));
  holz(g, () => {
    for (const z of [-w + 0.1, 0, w - 0.1]) g.box(f, 0, -0.3, z, L, 0.26, 0.2, vary(r, st.tc, 0.08));
    for (let i = 0; i < Math.round(L / 0.3); i++) g.box(f, -L / 2 + (i + 0.5) * (L / Math.round(L / 0.3)), -0.05, 0, L / Math.round(L / 0.3) - 0.015, 0.07, 2 * w + 0.1, vary(r, st.wc, 0.12));
    // Kopfbänder an die Wände
    for (const s of [-1, 1]) for (const z of [-w + 0.12, w - 0.12]) H.bar(g, f.p(s * (L / 2 - 0.1), -1.05, z), f.p(s * (L / 2 - 0.85), -0.24, z), 0.14, 0.14, st.tc);
  });
  for (const s of [-1, 1]) {
    const m = wallMap(f, (-s * L) / 2, s * w, (s * L) / 2, s * w);
    g.mk = M.putz;
    g.hx(m, 0, L, 0, h, -0.1, 0, st.pc);
    g.mk = M.box;
    holz(g, () => {
      for (const v of [0, 0.82, h - 0.14]) g.hx(m, 0, L, v, v + 0.14, -0.12, 0.05, vary(r, st.tc, 0.06));
      for (let i = 0; i <= n; i++) ((u) => g.hx(m, u - 0.075, u + 0.075, 0, h, -0.12, 0.055, vary(r, st.tc, 0.08)))(clamp((i * L) / n, 0.075, L - 0.075));
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i * L) / n + 0.08, ((i + 1) * L) / n - 0.08];
        H.bar(g, m.at(i % 2 ? a : b, 0.12, 0.0), m.at(i % 2 ? b : a, 0.84, 0.0), 0.1, 0.09, st.tc);
      }
    });
    for (let i = 0; i < n; i++) P.win(g, m, ((i + 0.5) * L) / n, 1.02, Math.min(0.72, L / n - 0.45), 0.72, r, { frame: st.tc, paint: st.pt, kind: 'rect', box: r.is(0.5), sh: 0 });
  }
  P.gableRoof(g, f, { L: L - 0.05, D: w, y: h, p: 1.05, ov: 0.24, ox: 0, kind: st.rk, col: st.rc, gable: 3, mat: 'holz', pc: st.wc, tc: st.tc, seed: r.i(1e6), winr: 0, sag: 0.03 });
  B.haenger(g, f.p(0, -0.3, 0), 0.25, r, 4.2, 1.1);
}
// Reicht keine Wand hoch genug: Mauer mit Tor zwischen den Bauten
function hofweg(g, v, L) {
  const st = { ...aus(v.a), ...H.stil(v.a) },
    r = v.R(4),
    w = waende(v, v.h(...v.P) + 1.3, [0], 4)(Math.max(v.h(...v.P), v.h(...v.Q)) + 1.3),
    [p, q] = w ? [[w.p[0], w.p[2]], [w.q[0], w.q[2]]] : [v.P, v.Q],
    l = hyp(q[0] - p[0], q[1] - p[1]);
  if (l < 0.5) return;
  if (Math.min(v.h(...p), v.h(...q), v.h((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) < WL) return;
  const ctx = { h: v.h, open: () => true },
    e = (t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
  // das Tor steht über dem Weg, der hindurchführt
  let t = 0.5,
    d = 1e9;
  for (let i = 2; i < 19; i++) ((c) => c && Math.abs(i / 20 - 0.5) < d && ([t, d] = [i / 20, Math.abs(i / 20 - 0.5)]))(v.W.pathNear(...e(i / 20), 0.2));
  const br = l > 5.4 ? [2.7, 4.4] : l > 3.2 ? [1.9, 0] : null;
  if (!br) {
    if (!v.W.pathNear(...e(0.5), 0.6)) H.hofmauer(g, p, q, ctx, st, r, 2.1);
    return;
  }
  const W = br[1] || 2.35;
  t = clamp(t, (W / 2 + 0.1) / l, 1 - (W / 2 + 0.1) / l);
  const c = e(t),
    F = new Frame(c[0], v.h(...c), c[1], Math.atan2(q[0] - p[0], q[1] - p[1]) - Math.PI / 2);
  if (br[1]) H.hoftor(g, F, st, r, { w: br[0], art: v.a.w && v.b.w ? 'bogen' : 'pfeiler' });
  else {
    // schmale Pforte
    const m = wallMap(F, -W / 2, 0.22, W / 2, 0.22),
      A = P.mkArch(1.2);
    P.stone(g, m, W, -0.7, 2.75, [{ u: W / 2, v: -0.8, w: 1.2, h: 3, arch: true }], st.sc, r, { t: 0.44, both: true, len: 0.5 });
    A.ring(g, m, W / 2, 2.2 - A.rise, 0.24, -0.5, 0.08, () => P.stoneC(r, st.lt, 0.5));
    P.gableRoof(g, F, { L: W, D: 0.26, y: 2.75, p: 0.9, ov: 0.2, ox: 0.12, kind: st.rk, col: st.rc, tc: st.tc, pc: st.sc, mat: 'stein', seed: r.i(1e6), winr: 0, gable: 0 });
    P.lantern(g, m, W / 2 + 0.85, 1.7, r);
  }
  H.hofmauer(g, p, e(t - (W / 2 - 0.05) / l), ctx, st, r, 2.05);
  H.hofmauer(g, e(t + (W / 2 - 0.05) / l), q, ctx, st, r, 2.05);
}
export const stadt = {
  weite: 8,
  max: 3,
  tasten: true,
  plan(v) {
    const p = gerade(v, 3.3);
    if (Math.abs(p[0][1] - p[1][1]) > 2) return null;
    return { weg: p, breit: 0.8, hoch: true };
  },
  bau(g, v, L) {
    const st = aus(v.a),
      r = v.R(1),
      y0 = Math.max(v.h(...v.P), v.h(...v.Q));
    // Gang, wo beide im ersten Stock eine glatte Wand haben
    const G = waende(v, y0 + 4, [0, -0.85, 0.85], 2.2, 2.5),
      a = G(y0 + 3.4),
      b = a && G(y0 + 5.1);
    if (b && a.L > 1.5 && a.L < 7.5 && r.is(0.62) && Math.max(a.a1, a.b1, b.a1, b.b1) < 0.45 && Math.abs(a.L - b.L) < 0.7) {
      const w = a.L > b.L ? a : b;
      return gang(g, w.p, w.q, st, r, y0 + 3.25);
    }
    const S = waende(v, y0 + 3.2, [0, -0.2, 0.2], 2.2, 1.6),
      o = [];
    for (const y of [3.3, 2.9]) {
      const c = S(y0 + y),
        d = c && S(y0 + y + clamp(c.L * 0.3, 0.35, 1.3) + 0.6);
      if (d && c.L > 0.7 && c.L < 6.2 && Math.abs(c.L - d.L) < 0.6 && Math.max(c.a1, c.b1) < 0.4) {
        o.push([c.L > d.L ? c : d, y0 + y]);
        break;
      }
    }
    if (!o.length) return hofweg(g, v, L);
    const [w, y] = o[0],
      e = schwibbogen(g, w.p, w.q, st, r, y),
      m = e.f.p(0, e.h - 0.02, 0);
    B.haenger(g, m, 0.35, r, 4, 1.15);
    if (w.L > 2.2) for (const s of [-1, 1]) ((x) => {
      const t = e.f.p(x, e.h + 0.84, 0);
      g.cyl(new Frame(...t), 0, -0.1, 0, 0.2, 0.26, 0.26, 7, hex(0xb0623c));
      busch(g, [t[0], t[1] + 0.32, t[2]], 0.26, r, { n: 14, b: 9 });
    })(s * w.L * 0.3);
  },
};
// ---------- Kreuzgang ----------
export const kreuzgang = {
  weite: 11,
  nah: 0.6,
  max: 3,
  plan(v) {
    const weg = gerade(v);
    if (v.gap < 1.6 || !trocken(v, weg) || Math.abs(weg[0][1] - weg[1][1]) > 0.9) return null;
    return { weg, breit: 2.6, wegfrei: true };
  },
  tasten: true,
  bau(g, v, L) {
    const st = aus(v.a),
      r = v.R(1),
      yb = Math.max(v.h(...v.P), v.h(...v.Q)),
      w = waende(v, yb + 1.4, [0], 1.6)(yb + 1.4),
      // ein Friedhof hat keine Wand: dort endet der Gang am Umriss
      p = w ? w.p : [v.P[0], 0, v.P[1]],
      q = w ? w.q : [v.Q[0], 0, v.Q[1]],
      l = hyp(q[0] - p[0], q[2] - p[2]);
    if (l < 1.2) return;
    const s = strecke(p, q),
      h = [];
    for (let i = 0; i <= 8; i++) for (const o of [-1.2, 0, 1.2]) h.push(((e) => v.h(e[0], e[2]))(s.at(i / 8, 0, o)));
    const y = Math.max(...h) + 0.08,
      f = new Frame((p[0] + q[0]) / 2, y, (p[2] + q[2]) / 2, s.r - Math.PI / 2),
      W = 1.15,
      n = Math.max(1, Math.round(l / 1.7)),
      LL = l + 0.1,
      ob = (g.out.obst ??= []);
    // Sockel, Pflaster
    g.box(f, 0, Math.min(...h) - y - 0.4, 0, LL, y - Math.min(...h) + 0.36, 2 * W + 0.1, vary(r, st.sc, 0.08));
    for (let i = 0; i < Math.round(LL / 0.5); i++) for (let j = 0; j < 4; j++) {
      const a = LL / Math.round(LL / 0.5),
        b = (2 * W) / 4;
      g.box(f, -LL / 2 + (i + 0.5) * a, -0.06, -W + (j + 0.5) * b, a - 0.02, 0.07 + r() * 0.012, b - 0.02, P.stoneC(r, (i + j) % 2 ? PAL.stone[2] : st.lt, 0.5));
    }
    for (const e of [-1, 1]) {
      const m = wallMap(f, (-e * LL) / 2, e * W, (e * LL) / 2, e * W),
        frei = [...Array(n)].map((_, i) => ((c) => v.W.pathNear(c[0], c[2], 0.7))(m.at(((i + 0.5) * LL) / n, 0, 0)));
      bogengang(g, m, LL, { bay: LL / n - 0.001, e: v.a.t === 'stabkirche' ? 0 : 0.12, top: 2.5, par: 0.55, style: ['rund', 'doppel', 'wechsel'][v.a.seed % 3], gates: [Math.floor(n / 2), ...frei.map((x, i) => (x ? i : -1))], col: st.sc, lt: st.lt, r, t: 0.3 });
      for (let i = 0; i < l; i += 0.5) if (Math.abs(i - ((Math.floor(n / 2) + 0.5) * LL) / n) > 0.6) ((c) => v.W.pathNear(c[0], c[2], 0.5) || ob.push([c[0], c[2], 0.3]))(m.at(i, 0, -0.15));
    }
    P.gableRoof(g, f, { L: LL, D: W, y: 2.6, p: 0.95, ov: 0.26, ox: 0, kind: st.rk, col: st.rc, gable: 3, mat: 'holz', pc: st.wc, tc: st.tc, seed: r.i(1e6), winr: 0, sag: 0.02 });
    for (let i = 0; i < Math.max(1, Math.round(l / 4)); i++) B.haenger(g, f.p(((i + 0.5) / Math.max(1, Math.round(l / 4)) - 0.5) * l, 2.75, 0), 0.5, r, 3.6);
    // Rosen zu beiden Seiten
    for (const e of [-1, 1]) for (let i = 0; i < n; i++) {
      if (i === Math.floor(n / 2) || r.is(0.35)) continue;
      const c = f.p(((i + 0.5) / n - 0.5) * LL, 0, e * (W + 0.45));
      if (v.frei(c[0], c[2], 0.4)) busch(g, [c[0], v.h(c[0], c[2]) + 0.22, c[2]], r.r(0.3, 0.42), r, { b: 14 });
    }
  },
  mal: malPfad(3.2, 'rgb(0,150,0)'),
};
// ---------- Bauernhof: gemeinsamer Hof mit Zaun und Tor ----------
export const hof = {
  weite: 11,
  nah: 0.8,
  max: 3,
  plan(v) {
    const weg = gerade(v);
    return trocken(v, weg) && steil(v) < 0.6 ? { weg, breit: 1, locker: true, wegfrei: true } : null;
  },
  bau(g, v) {
    const r = v.R(1),
      [p, q] = [v.P, v.Q],
      l = hyp(q[0] - p[0], q[1] - p[1]),
      t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l],
      // so weit liegen sich die Seiten gegenüber
      hb = Math.min(v.breit / 2, 4.5),
      Z = hb > 1.6 ? [-hb + 0.2, hb - 0.2] : [0],
      art = r.p(['riegel', 'kreuz', 'flecht', 'latten']),
      c = PAL.wood[r.i(4)],
      st = H.stil(v.a),
      vorn = v.vb.umfeld(v.a).nearPath?.(...p),
      seite = Z.length > 1 && vorn ? ((vorn.x - p[0]) * t[1] - (vorn.z - p[1]) * t[0] > 0 ? 1 : 0) : 0;
    Z.forEach((o, i) => {
      const e = (u) => [p[0] + t[0] * u + t[1] * o, p[1] + t[1] * u - t[0] * o],
        [A, C] = [e(0.05), e(l - 0.05)],
        ctx = { h: v.h, open: (x, z) => v.frei(x, z, 0.15) };
      const tor = (i === seite || Z.length === 1) && l > 2.6;
      if (tor && l > 4.6 && v.frei(...e(l / 2), 1.2)) {
        const f = e(l / 2),
          F = new Frame(f[0], v.h(...f), f[1], Math.atan2(t[0], t[1]) - Math.PI / 2 + (i ? 0 : Math.PI));
        H.hoftor(g, F, st, r, { w: 2.1, art: r.p(['balken', 'balken', 'pfeiler']) });
        for (const [a, b] of [[A, e(l / 2 - 1.35)], [e(l / 2 + 1.35), C]]) H.zaun(g, [a, b], ctx, r, { art, zu: false, c });
      } else H.zaun(g, [A, C], ctx, r, { art, zu: false, c, tor: tor ? [0, l / 2, 1.3, 0.8] : null });
    });
    // Im Hof steht Gerät
    const m = (u, o) => [p[0] + t[0] * u + t[1] * o, p[1] + t[1] * u - t[0] * o],
      dinge = [(f) => H.traenke(g, f, r), (f) => H.schubkarre(g, f, r), (f) => H.heuhaufen(g, f, r), (f) => H.hackklotz(g, f, r), (f) => H.obstkorb(g, f, r)],
      k = r.i(5);
    if (Z.length > 1 && l > 3)
      for (let i = 0; i < (l * hb > 14 ? 3 : 2); i++) {
        const c = m(l * [0.24, 0.76, 0.5][i], (hb - 1.4) * [0.3, -0.35, seite ? -0.8 : 0.8][i]);
        if (v.frei(...c, 0.9)) dinge[(k + i) % 5](new Frame(c[0], v.h(...c), c[1], r() * TAU));
      }
  },
  mal(L, { c1, line }) {
    const p = L.weg.map((e) => ({ x: e[0], z: e[2] }));
    line(c1, p, 2.6, 'rgb(45,40,0)');
    line(c1, p, 1.4, 'rgb(40,50,0)');
  },
};
// ---------- Fest: Wimpelketten an Masten ----------
export const wimpel = {
  weite: 16,
  nah: 0.8,
  max: 4,
  plan: (v) => ({ weg: gerade(v, 3.1), breit: 0.5, hoch: true, wegfrei: true }),
  bau(g, v, L) {
    const r = v.R(1),
      s = strecke(...L.weg),
      n = Math.max(1, Math.round(s.L / 5)),
      E = [];
    const ob = (g.out.obst ??= []);
    for (let i = 0; i <= n; i++) {
      const o = n > 1 && i % n ? (i % 2 ? 0.7 : -0.7) : 0,
        e = s.at(clamp(i / n, 0.2 / s.L, 1 - 0.2 / s.L), 0, o),
        y = v.h(e[0], e[2]);
      if (!v.frei(e[0], e[2], 0.25)) continue;
      const h = r.r(3.1, 3.5),
        c = r.p([hex(0xc8432e), hex(0x2f6f9a), hex(0xe0a030), hex(0x4d8a4a)]);
      // gestreifter Mast mit Fähnchen
      for (let k = 0; k < 9; k++) g.tube([e[0], y - 0.3 + (k * (h + 0.3)) / 9, e[2]], [e[0], y - 0.3 + ((k + 1) * (h + 0.3)) / 9, e[2]], 0.055, k % 2 ? hex(0xf0e6d0) : c, 7);
      g.sphere([e[0], y + h + 0.06, e[2]], 0.1, 0.1, 0.1, GOLD, 0, 7, 5);
      ob.push([e[0], e[2], 0.2]);
      E.push([e[0], y + h - 0.1, e[2]]);
    }
    for (let i = 1; i < E.length; i++) {
      bunting(g, E[i - 1], E[i], r);
      kette(g, E[i - 1].map((x, k) => x - (k === 1 ? 0.35 : 0)), E[i].map((x, k) => x - (k === 1 ? 0.35 : 0)), r);
    }
  },
};
// ---------- Blumenband ----------
export const blumenband = {
  weite: 13,
  nah: 0.8,
  max: 3,
  plan(v) {
    const weg = flachweg(v);
    return trocken(v, weg) ? { weg, breit: 1, locker: true, wegfrei: true } : null;
  },
  bau(g, v) {
    const r = v.R(1),
      w = bogenweg(v),
      cs = [r.p(P.FLOWERS), r.p(P.FLOWERS), hex(0xf4efe2), r.p([hex(0x8a6cc4), hex(0xd86a8a), hex(0xe8b83a)])],
      N = Math.round(w.L * 34),
      gr = [hex(0x5f8f3c), hex(0x7aa548), hex(0x4f7a34)];
    for (let i = 0; i < N; i++) {
      const t = r(),
        o = (r() + r() - 1) * 0.95,
        p = w.at(t, (Math.abs(o) < 0.2 ? 0.25 * Math.sign(o || 1) : 0) + o);
      if (!v.frei(p[0], p[2], 0.05)) continue;
      const h = r.r(0.18, 0.55) * (1.1 - Math.abs(o) * 0.5),
        a = r.r(-0.06, 0.06),
        k = Math.floor((Math.sin(t * 19 + o * 2) * 0.5 + 0.5) * 3.99);
      g.tube([p[0], p[1] - 0.03, p[2]], [p[0] + a, p[1] + h, p[2] + a], 0.01, gr[1], 3);
      g.leaf([p[0], p[1] + h * 0.4, p[2]], r.r(0.12, 0.2), [r.r(-0.6, 0.6), 0.6, r.r(-0.6, 0.6)], vary(r, r.p(gr), 0.15));
      blume(g, [p[0] + a, p[1] + h, p[2] + a], cs[k], r, r.r(0.12, 0.19));
      if (r.is(0.3)) blume(g, [p[0] + a + 0.08, p[1] + h - 0.09, p[2] - a], cs[k], r, 0.11);
    }
    // ein Rosenbogen, unter dem man durchgeht
    if (w.L > 4) {
      const c = w.at(0.5),
        f = fr(c),
        R = 0.85;
      if (v.frei(c[0], c[2], 0.2) || v.W.pathNear(c[0], c[2], 0)) {
        const bo = (t, z) => f.p(-Math.cos(t * Math.PI) * R, t <= 0 || t >= 1 ? 1.5 : 1.5 + Math.sin(t * Math.PI) * 0.75, z);
        for (const z of [-0.28, 0.28]) {
          for (const s of [-1, 1]) g.tube(f.p(s * R, -0.3, z), f.p(s * R, 1.5, z), 0.035, hex(0xf0e8d8), 5);
          for (let i = 0; i < 8; i++) g.tube(bo(i / 8, z), bo((i + 1) / 8, z), 0.03, hex(0xf0e8d8), 5);
        }
        for (let i = 0; i <= 8; i++) g.tube(bo(i / 8, -0.28), bo(i / 8, 0.28), 0.02, hex(0xf0e8d8), 4);
        rosen(g, (t) => (t < 0.3 ? f.p(-R, (t / 0.3) * 1.5, 0) : t > 0.7 ? f.p(R, ((1 - t) / 0.3) * 1.5, 0) : bo((t - 0.3) / 0.4, 0)), 5, r, [cs[3], cs[1]], { d: 0.16, dicht: 26, s: 0.22, bl: 0.5 });
        g.out.obst = [-1, 1].map((s) => ((e) => [e[0], e[2], 0.15])(f.p(s * R, 0, 0)));
      }
    }
  },
};
// ---------- Krummer Laternenpfad ----------
export const irrlicht = {
  weite: 13,
  nah: 1,
  max: 3,
  plan(v) {
    const weg = flachweg(v);
    return trocken(v, weg) ? { weg, breit: 1, locker: true, wegfrei: true } : null;
  },
  bau(g, v) {
    const r = v.R(1),
      w = bogenweg(v, 0.16),
      n = Math.max(2, Math.round(w.L / 2.3));
    for (let i = 0; i < n; i++) {
      const o = (i % 2 ? 1 : -1) * 0.75,
        t = (i + 0.5) / n,
        p = w.at(t, o),
        c = vary(r, hex(0x4a3a2e), 0.12);
      if (!v.frei(p[0], p[2], 0.3)) continue;
      const f = fr(p, p[3] + (o < 0 ? Math.PI / 2 : -Math.PI / 2)),
        l = r.r(-0.15, 0.15),
        P_ = [[0, -0.3, 0], [l, 0.7, -0.08], [l * 0.3, 1.35, 0.02], [-l, 1.85, 0.2], [-l * 0.4, 1.98, 0.5], [0, 1.8, 0.62]];
      for (let k = 1; k < 6; k++) g.tube(f.p(...P_[k - 1]), f.p(...P_[k]), 0.085 - k * 0.01, c, 6);
      g.tube(f.p(l * 0.3, 1.35, 0.02), f.p(l * 0.3 - 0.3, 1.7, -0.15), 0.025, c, 4);
      if (i % 3 === 2) lampion(g, f.p(0, 1.78, 0.62), r, hex(0x7de0a0), 0.75, 3);
      else B.haenger(g, f.p(0, 1.8, 0.62), 0.08, r, 3.2, 1.15);
      for (let k = 0; k < 3; k++) B.pilz(g, f, r.r(-0.3, 0.3), 0, r.r(-0.35, 0.2), r.r(0.7, 1.5), r.p(PILZH), r);
      B.halme(g, f.p(0.1, 0, 0.1), r, 7);
      (g.out.obst ??= []).push([p[0], p[2], 0.2]);
    }
    const m = Math.round(w.L / 0.7);
    for (let i = 0; i < m; i++) {
      const p = w.at((i + 0.5) / m, r.r(-0.2, 0.2));
      if (v.frei(p[0], p[2], 0)) g.cyl(fr([p[0], p[1] - 0.07, p[2]], r() * 3), 0, 0, 0, r.r(0.24, 0.34), r.r(0.2, 0.26), 0.11, 6, P.stoneC(r, PAL.stone[1], 0.8));
    }
  },
  mal: malPfad(1.2, 'rgb(60,40,0)'),
};
// ---------- Steinreihe zwischen Steinkreisen ----------
export const steinreihe = {
  weite: 18,
  nah: 1.2,
  max: 3,
  plan: (v) => (trocken(v) ? { weg: gerade(v), breit: 1.4, locker: true, wegfrei: true } : null),
  bau(g, v, L) {
    const r = v.R(1),
      s = strecke(...L.weg),
      n = Math.max(1, Math.round(s.L / 2.2));
    for (let i = 0; i < n; i++)
      for (const o of [-1, 1]) {
        const e = s.at((i + 0.5) / n, 0, o * 1.05),
          y = v.h(e[0], e[2]);
        if (!v.frei(e[0], e[2], 0.45)) continue;
        const h = r.r(0.8, 1.9),
          w = r.r(0.32, 0.46),
          f = new Frame(e[0], y - 0.3, e[2], s.r + r.r(-0.3, 0.3)),
          a = r.r(-0.1, 0.1),
          c = P.stoneC(r, PAL.stone[3] || PAL.stone[1], 0.8),
          Q = (y, k, d) => [f.p(-w * k + d, y, -w * 0.6 * k), f.p(w * k + d, y, -w * 0.6 * k), f.p(w * k + d, y, w * 0.6 * k), f.p(-w * k + d, y, w * 0.6 * k)];
        g.hex8([...Q(0, 1.05, 0), ...Q(h * 0.65, 0.92, a * 0.6)], c);
        g.hex8([...Q(h * 0.65, 0.92, a * 0.6), ...Q(h + 0.3, r.r(0.45, 0.7), a)], vary(r, c, 0.05));
        g.out.obst = [...(g.out.obst || []), [e[0], e[2], 0.45]];
        B.halme(g, [e[0] + w, y, e[2]], r, 6);
        // alle paar Steine eine Schale mit Licht
        if (i % 2 === 0 && o === (i % 4 ? 1 : -1)) B.kerze(g, f.p(a, h + 0.3, 0), 0.16, r), g.out.lamps.push([e[0], e[2], 2.6, y + h + 0.3]);
      }
  },
  mal: malPfad(1.5, 'rgb(50,20,0)'),
};
// ---------- Heckengang ----------
export const hecken = {
  weite: 13,
  nah: 1,
  max: 3,
  plan: (v) => (trocken(v) && steil(v) < 0.5 ? { weg: gerade(v), breit: 2, locker: true, wegfrei: true } : null),
  bau(g, v, L) {
    const r = v.R(1),
      s = strecke(...L.weg),
      n = Math.max(2, Math.round(s.L / 0.5)),
      { H: hh, col, bl } = heckenArt(v.a),
      gr = [col, mixc(col, hex(0x8fae4e), 0.25), mixc(col, hex(0x1f3a1c), 0.2)],
      ob = (g.out.obst ??= []),
      W0 = new Frame(0, 0, 0);
    for (const o of [-1.1, 1.1]) {
      // wo ein Weg quert oder etwas steht, bleibt eine Lücke
      let zug = [];
      for (let i = 0; i <= n + 1; i++) {
        const e = s.at(Math.min(1, i / n), 0, o),
          ok = i <= n && v.frei(e[0], e[2], 0.3);
        if (ok) zug.push([e[0], e[2]]), ob.push([e[0], e[2], 0.35]);
        else {
          if (zug.length > 1) hecke(g, { h: v.h }, W0, zug, 0.55, hh, r, col, { bl: bl || P.FLOWERS, dicht: 34 });
          zug = [];
        }
      }
    }
    // Laubbögen
    const m = Math.max(1, Math.round(s.L / 2.6));
    for (let i = 0; i < m; i++) {
      const c = s.at((i + 0.5) / m),
        y = v.h(c[0], c[2]);
      for (let k = 0; k <= 46; k++) {
        const w = (k / 46) * Math.PI,
          e = s.at((i + 0.5) / m, 0, -Math.cos(w) * 1.1);
        g.leaf([e[0] + r.r(-0.16, 0.16), y + hh - 0.1 + Math.sin(w) * Math.max(0.7, 2.45 - hh) + r.r(-0.12, 0.12), e[2] + r.r(-0.16, 0.16)], r.r(0.22, 0.34), [r.r(-0.6, 0.6), 0.8, r.r(-0.6, 0.6)], vary(r, r.p(gr), 0.16));
      }
      B.haenger(g, [c[0], y + hh + Math.max(0.7, 2.45 - hh) - 0.2, c[2]], 0.15, r, 3.2);
    }
  },
  mal: malPfad(1.8, 'rgb(80,50,0)'),
};
// ---------- Grubenbahn ----------
export const gleis = {
  weite: 14,
  nah: 0.8,
  max: 2,
  plan(v) {
    // Ragt an einer Ecke eine Felswand auf, führt das Gleis seitlich daran vorbei
    const tief = Math.min(...[v.a, v.b].map((i) => i.d || i.r * 2)),
      l = hyp(v.Q[0] - v.P[0], v.Q[1] - v.P[1]) || 1,
      q = [-(v.Q[1] - v.P[1]) / l, (v.Q[0] - v.P[0]) / l];
    for (const k of [0, 0.2, -0.2, 0.4, -0.4]) {
      const [P, Q] = [v.P, v.Q].map((p) => [p[0] + q[0] * k * tief, p[1] + q[1] * k * tief]),
        w = { ...v, P, Q },
        weg = flachweg(w);
      if (trocken(v, weg) && steil(w) < 0.4) return { weg, P, Q, breit: 1.2, locker: true, wegfrei: true };
    }
    return null;
  },
  bau(g, v) {
    v = { ...v, P: v.L.P, Q: v.L.Q };
    const r = v.R(1),
      w = bogenweg(v, 0.1),
      n = Math.max(4, Math.round(w.L / 0.48));
    holz(g, () => {
      for (let i = 0; i < n; i++) ((p) => g.box(fr([p[0], p[1] - 0.05, p[2]], p[3] + r.r(-0.06, 0.06)), 0, 0, 0, 1.25, 0.1, 0.2, vary(r, PAL.timber[r.i(3)], 0.16)))(w.at((i + 0.5) / n));
    });
    for (const o of [-0.36, 0.36]) for (let i = 0; i < n; i++) H.bar(g, w.at(i / n, o, 0.09).slice(0, 3), w.at((i + 1) / n, o, 0.09).slice(0, 3), 0.06, 0.09, IRON);
    // Lore mit Erz, daneben eine Laterne
    const p = w.at(0.38, 0, 0.14),
      f = fr(p);
    if (!v.W.pathNear(p[0], p[2], 0.8)) {
      for (const z of [-0.36, 0.36]) for (const x of [-0.36, 0.36]) g.tube(f.p(x - 0.03, 0.14, z), f.p(x + 0.03, 0.14, z), 0.15, IRON, 9);
      holz(g, () => {
        const Q = (y, a, b) => [f.p(-a, y, -b), f.p(a, y, -b), f.p(a, y, b), f.p(-a, y, b)];
        g.hex8([...Q(0.24, 0.38, 0.52), ...Q(0.78, 0.52, 0.7)], vary(r, PAL.wood[1], 0.1));
      });
      for (const y of [0.3, 0.7]) g.box(f, 0, y, 0, 0.84 + y * 0.32, 0.06, 1.1 + y * 0.44, IRON);
      for (let i = 0; i < 12; i++) ((c) => g.sphere(f.p(r.r(-0.34, 0.34), 0.8 + r() * 0.12, r.r(-0.5, 0.5)), r.r(0.11, 0.19), r.r(0.1, 0.15), r.r(0.11, 0.18), c, 0, 5, 4))(vary(r, r.p([hex(0x6a6660), hex(0x8a7a64), hex(0xc89a3c)]), 0.12));
      g.out.obst = [[p[0], p[2], 0.75]];
    }
    const q = w.at(0.7, 0.95);
    if (v.frei(q[0], q[2], 0.3)) laternenpfahl(g, fr(q, q[3] - Math.PI / 2), r);
  },
  mal: malPfad(1.5, 'rgb(110,60,0)'),
};
const laternenpfahl = (g, f, r) => {
  const c = PAL.timber[1];
  g.tube(f.p(0, -0.3, 0), f.p(0, 2.1, 0), 0.06, c, 6);
  g.tube(f.p(0, 2, 0), f.p(0, 2.1, 0.45), 0.04, c, 5);
  g.tube(f.p(0, 1.65, 0), f.p(0, 2.04, 0.3), 0.03, c, 4);
  B.haenger(g, f.p(0, 2.07, 0.42), 0.08, r, 3.6, 1.1);
};
// ---------- Tücher zum Trocknen, oben zwischen Pfosten ----------
export const tuecher = {
  weite: 12,
  nah: 0.8,
  max: 3,
  plan: (v) => (trocken(v) ? { weg: gerade(v, 2.7), breit: 0.8, hoch: true, wegfrei: true } : null),
  bau(g, v, L) {
    const r = v.R(1),
      s = strecke(...L.weg),
      n = Math.max(1, Math.round(s.L / 3.6)),
      c = vary(r, PAL.timber[2], 0.1),
      Z = [-0.55, 0.55];
    for (const o of Z) {
      let a = null;
      for (let i = 0; i <= n; i++) {
        const e = s.at(clamp(i / n, 0.15 / s.L, 1 - 0.15 / s.L), 0, o),
          y = v.h(e[0], e[2]);
        if (!v.frei(e[0], e[2], 0.15)) {
          a = null;
          continue;
        }
        const k = [e[0], y + 2.65 + (o > 0 ? 0.3 : 0), e[2]];
        stab(g, [e[0], y - 0.35, e[2]], [k[0], k[1] + 0.1, k[2]], 0.06, c);
        (g.out.obst ??= []).push([e[0], e[2], 0.18]);
        if (a) laundry(g, a, k, r);
        a = k;
      }
    }
  },
};
export { baumRegel, waende, gang, bogenweg, flachweg, gerade, trocken, steil, laternenpfahl, fr, malPfad, aus };
