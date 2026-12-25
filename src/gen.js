// Zufallsdorf: Fluss, Straßen, Häuserzeilen, Kirche, Burg auf dem Hügel, Mühle, Höfe, Felder, Wald
import { rng, hyp, sample, inside, half, TAU, FOOT, clamp, fbm } from './util.js';
import { WL } from './shade.js';
import { Frame } from './geo.js';
import { TREES } from './nature.js';
export function village(W, seed) {
  const r = rng(seed, 5),
    T = W.T,
    I = [],
    rd = () => (r() * 1e6) | 0,
    put = (o) => {
      o.seed ??= rd();
      I.push(W.add(o));
      return o;
    };
  const base = r() * TAU,
    dir = (a) => [Math.cos(a + base), Math.sin(a + base)],
    P = (a, R) => {
      const d = dir(a);
      return [d[0] * R, d[1] * R];
    };
  // Hügel zuerst
  const ca = r.r(1.9, 2.5),
    cs = P(ca, 33),
    castle = r.is(0.8);
  const mound = (p, R, h) => {
    for (let i = 0; i < h * 2.2; i++) T.brush(p[0], p[1], R, 'up', 0.5);
    const y = T.h(...p);
    for (let i = 0; i < 10; i++) T.brush(p[0], p[1], R * 0.62, 'flat', 0.2, y - 0.25);
  };
  if (castle) mound(cs, 19, 4.6);
  const ma = ca + r.r(2, 2.5),
    mp = P(ma, 37);
  mound(mp, 12, 3);
  // Fluss
  const river = r.is(0.85);
  let riv = null;
  if (river) {
    const o = ca + Math.PI + 0.1,
      off = r.r(11, 16),
      n = dir(o),
      t = [-n[1], n[0]],
      q = [];
    for (let i = -8; i <= 8; i++) {
      const u = i * 9,
        w = off + Math.sin(i * 0.55 + seed) * 5 + Math.abs(i) * 0.8;
      q.push([n[0] * w + t[0] * u, n[1] * w + t[1] * u]);
    }
    riv = sample(q, 1);
    for (const p of riv) if (hyp(p.x, p.z) < 66) T.brush(p.x, p.z, 3.7 + Math.sin(p.s * 0.09) * 0.9, 'dig', 1);
    if (r.is(0.7)) {
      const p = riv[(riv.length * 0.36) | 0];
      for (let i = 0; i < 3; i++) T.brush(p.x + r.r(-2, 2), p.z + r.r(-2, 2), 7.5, 'dig', 1);
    }
  }
  T.brush(0, 0, 16, 'flat', 0.3, T.h(0, 0));
  T.brush(0, 0, 12, 'flat', 0.4, T.h(0, 0));
  // Straßen
  const wob = (a, b, k, n = 5) => {
    const o = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        s = Math.sin(Math.PI * t) * k * (i % 2 ? 1 : 0.6);
      const d = hyp(b[0] - a[0], b[1] - a[1]);
      o.push([a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / d) * s, a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / d) * s]);
    }
    return o;
  };
  const roads = [];
  const road = (pts, w, cob = 1) => {
    const o = put({ t: 'path', pts, w, cob });
    roads.push(o);
    return o;
  };
  const main = [...wob(P(ca + Math.PI + 0.35, 56), P(ca + Math.PI + 0.2, 5), 4), ...wob(P(ca - 0.75, 5), P(ca - 1.15, 55), -4)];
  road(main, 3);
  if (castle) road([P(ca, 4), P(ca + 0.12, 13), P(ca - 0.12, 21), P(ca + 0.05, 28), P(ca, 33)], 2.4);
  else road(wob(P(ca, 4), P(ca, 50), 3), 2.4);
  road(wob(P(ca - 1.55, 5), P(ca - 1.9, 50), 5), 2.2, 0);
  road(wob(P(ma, 5), P(ma, 33.5), 4), 1.9, 0);
  road([P(ca + 0.12, 13), P(ca + 0.75, 17), P(ma - 1.2, 18), P(ma - 0.4, 17.5), P(ma + 0.02, 18)], 2);
  // Marktplatz
  const sq = [];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * TAU;
    sq.push([Math.cos(a) * 3.2, Math.sin(a) * 3.2]);
  }
  put({ t: 'path', pts: sq, w: 4.6, cob: 1 });
  put({ t: 'deco', k: r.p(['fountain', 'well', 'fountain']), x: 0, z: 0, rot: r() * 6 });
  const RS = I.filter((i) => i.t === 'path').map((p) => ({ p, s: sample(p.pts, 0.8) }));
  const clear = (b, m = 0.3) => {
    const [a, c] = half(b),
      f = new Frame(b.x, 0, b.z, b.rot || 0);
    if (hyp(b.x, b.z) > 56) return false;
    for (let i = 0; i <= 4; i++)
      for (let j = 0; j <= 4; j++) {
        const q = f.p((i / 2 - 1) * a, 0, (j / 2 - 1) * c);
        const h = T.h(q[0], q[2]);
        if (h < WL + 0.12) return false;
        for (const o of I) if ((FOOT[o.t] || o.t === 'field') && inside(o, q[0], q[2], m)) return false;
        for (const R of RS) for (const s of R.s) if (hyp(s.x - q[0], s.z - q[2]) < R.p.w / 2 + 0.45) return false;
      }
    for (const o of I)
      if (FOOT[o.t] || o.t === 'field') {
        const [u, v] = half(o),
          g = new Frame(o.x, 0, o.z, o.rot || 0);
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++) {
            const q = g.p(i * u, 0, j * v);
            if (inside(b, q[0], q[2], m)) return false;
          }
      }
    return true;
  };
  if (castle) {
    const b = put({
      t: 'keep',
      x: cs[0] + dir(ca)[0] * 3.5,
      z: cs[1] + dir(ca)[1] * 3.5,
      w: r.r(6.5, 8.5),
      d: r.r(6, 7.5),
      rot: Math.atan2(-dir(ca)[0], -dir(ca)[1]),
      h: 3 + r.i(2),
    });
    const n = 7,
      q = [];
    const o = r();
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU + o * 0.4 + base + ca + Math.PI,
        R = r.r(10, 11.6);
      q.push([cs[0] + Math.cos(a) * R, cs[1] + Math.sin(a) * R]);
    }
    q.push([...q[0]]);
    put({ t: 'wall', kind: 'mauer', pts: q, h: 3.6 });
    for (let i = 0; i < 14; i++) {
      const a = r() * TAU,
        h = {
          t: 'house',
          x: cs[0] + Math.cos(a) * 7,
          z: cs[1] + Math.sin(a) * 7,
          w: r.r(3.4, 4.4),
          d: 3,
          rot: Math.atan2(-Math.cos(a), -Math.sin(a)),
          h: 1,
        };
      if (clear(h, 0.5)) {
        put(h);
        if (r.is(0.5)) break;
      }
    }
    put({ t: 'deco', k: 'well', x: cs[0] - dir(ca)[0] * 4 + dir(ca)[1] * 4, z: cs[1] - dir(ca)[1] * 4 - dir(ca)[0] * 4, rot: r() * 6 });
  }
  put({ t: 'mill', x: mp[0], z: mp[1], r: 2.3, h: 3, rot: 0 });
  // Kirche am Markt
  for (let i = 0; i < 60; i++) {
    const a = r() * TAU,
      R = r.r(11, 19),
      b = { t: 'church', x: Math.cos(a) * R, z: Math.sin(a) * R, w: r.r(11, 13.5), d: r.r(5, 6), rot: r() * TAU, h: 2 + r.i(2) };
    const e = RS.flatMap((q) => q.s).reduce(
      (m, s) => {
        const d = hyp(s.x - b.x, s.z - b.z);
        return d < m.d ? { d, s } : m;
      },
      { d: 99 },
    );
    b.rot = -Math.atan2(e.s.z - b.z, e.s.x - b.x);
    if (clear(b, 1)) {
      put(b);
      break;
    }
  }
  // Häuserzeilen
  for (const R of RS.slice(0, 5))
    for (const sd of [-1, 1]) {
      let s = 6 + r() * 2;
      const L = R.s.at(-1).s;
      while (s < L - 3) {
        const w = r.r(4, 7.4),
          q = R.s.find((p) => p.s >= s + w / 2);
        if (!q) break;
        const D = hyp(q.x, q.z),
          cen = clamp(1.25 - D / 38),
          d = r.r(4, 5.6),
          off = R.p.w / 2 + d / 2 + r.r(0.55, 1.1 + (1 - cen) * 1.5),
          nx = -q.tz * sd,
          nz = q.tx * sd,
          b = { t: 'house', x: q.x + nx * off, z: q.z + nz * off, w, d, rot: Math.atan2(-nx, -nz), h: clamp((1 + r.i(1.4 + cen * 2.6)) | 0, 1, 4) };
        if (castle && hyp(b.x - cs[0], b.z - cs[1]) < 16) {
          s += 3;
          continue;
        }
        if (r.is(0.05 + 0.6 * cen + 0.12) && clear(b, 0.12)) {
          put(b);
          s += w + r.r(0.15, 1.2 + (1 - cen) * 5);
        } else s += 1.6;
      }
    }
  // Höfe und Felder
  let nf = 0;
  const crops = ['weizen', 'kohl', 'wein', 'kuerbis', 'lavendel', 'sonne'].sort(() => r() - 0.5);
  for (let i = 0; i < 160 && nf < 6; i++) {
    const a = r() * TAU,
      R = r.r(26, 48),
      b = { t: 'field', x: Math.cos(a) * R, z: Math.sin(a) * R, w: r.r(7, 12), d: r.r(5.5, 9), rot: r() * TAU, crop: crops[nf % 6] };
    const e = RS.flatMap((q) => q.s).reduce(
      (m, s) => {
        const d = hyp(s.x - b.x, s.z - b.z);
        return d < m.d ? { d, s } : m;
      },
      { d: 99 },
    );
    b.rot = -Math.atan2(e.s.tz, e.s.tx);
    if (clear(b, 1) && Math.abs(T.h(b.x + 3, b.z) - T.h(b.x - 3, b.z)) < 1.4) {
      put(b);
      nf++;
      if (r.is(0.5)) {
        for (const k of [1, -1]) {
          const f = new Frame(b.x, 0, b.z, b.rot),
            p = f.p(k * (b.w / 2 + 4.4), 0, 0),
            h = { t: 'barn', x: p[0], z: p[2], w: 6.5, d: 5, rot: b.rot, h: 1 };
          if (clear(h, 0.5)) {
            put(h);
            break;
          }
        }
      } else if (r.is(0.5)) put({ t: 'deco', k: 'scare', x: b.x, z: b.z, rot: r() * 6 });
    }
  }
  for (let i = 0; i < 50; i++) {
    const a = r() * TAU,
      b = { t: 'tower', x: Math.cos(a) * r.r(14, 40), z: Math.sin(a) * r.r(14, 40), r: r.r(1.7, 2.3), h: 2 + r.i(3) };
    if (clear(b, 0.8)) {
      put(b);
      break;
    }
  }
  // Kleinteile
  const freeP = (x, z, m) =>
    T.h(x, z) > WL + 0.2 &&
    !I.some(
      (o) => ((FOOT[o.t] || o.t === 'field') && inside(o, x, z, m)) || ((o.t === 'deco' || o.t === 'tree') && hyp(o.x - x, o.z - z) < m + 0.6),
    ) &&
    !RS.some((R) => R.s.some((s) => hyp(s.x - x, s.z - z) < R.p.w / 2 + m));
  for (let i = 0, n = 0; i < 90 && n < 5; i++) {
    const a = r() * TAU,
      R = r.r(5.4, 8.2),
      x = Math.cos(a) * R,
      z = Math.sin(a) * R;
    if (!I.some((o) => (FOOT[o.t] && inside(o, x, z, 1.7)) || (o.t === 'deco' && hyp(o.x - x, o.z - z) < 3.6))) {
      put({ t: 'deco', k: r.p(['stall', 'stall', 'stall', 'cart']), x, z, rot: Math.atan2(-x, -z) });
      n++;
    }
  }
  for (const k of ['cart', 'hay', 'bees', 'shrine', 'sign', 'fire', 'hay', 'cart'])
    for (let i = 0; i < 30; i++) {
      const R = r.p(RS.slice(0, 5)),
        s = r.p(R.s),
        o = r.p([-1, 1]) * (R.p.w / 2 + r.r(1.3, 2.8)),
        x = s.x - s.tz * o,
        z = s.z + s.tx * o;
      if (hyp(x, z) < 50 && freeP(x, z, 1.1)) {
        put({ t: 'deco', k, x, z, rot: r() * 6 });
        break;
      }
    }
  if (riv)
    for (let i = 0; i < 2; i++) {
      const p = riv.filter((p) => hyp(p.x, p.z) < 40);
      const q = r.p(p);
      if (q && !RS.some((R) => R.s.some((s) => hyp(s.x - q.x, s.z - q.z) < 5)))
        put({ t: 'deco', k: 'boat', x: q.x, z: q.z, rot: -Math.atan2(q.tz, q.tx) });
    }
  for (let i = 0, n = 0; i < 900 && n < 190; i++) {
    const a = r() * TAU,
      R = Math.sqrt(r()) * 59,
      x = Math.cos(a) * R,
      z = Math.sin(a) * R,
      g = fbm(x * 0.05 + (seed % 50), z * 0.05);
    if ((g < 0.36 + (1 - R / 60) * 0.22 && !r.is(0.1)) || (castle && hyp(x - cs[0], z - cs[1]) < 12)) continue;
    if (!freeP(x, z, 1.1)) continue;
    const wet = riv?.some((p) => hyp(p.x - x, p.z - z) < 7);
    put({
      t: 'tree',
      k:
        wet && r.is(0.45)
          ? 'weide'
          : R > 42
            ? r.p(['tanne', 'tanne', 'eiche', 'eiche', 'birke', 'fels'])
            : r.p(['eiche', 'birke', 'obst', 'obst', 'busch', 'busch', 'pappel']),
      x,
      z,
      s: r.r(0.75, 1.2),
    });
    n++;
  }
  for (let i = 0; i < 9; i++) {
    const a = r() * TAU,
      R = r.r(10, 48);
    put({ t: 'flower', x: Math.cos(a) * R, z: Math.sin(a) * R, r: r.r(3, 6) });
  }
  T.update();
  return { base, ca };
}
