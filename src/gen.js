// Zufallsdorf: Fluss, Straßen, Häuserzeilen, Kirche, Burg auf dem Hügel, Mühle, Höfe, Felder, Wald
import { rng, hyp, sample, inside, half, TAU, FOOT, clamp, fbm, lerp } from './util.js';
import { WL } from './shade.js';
import { Frame } from './geo.js';
import { STUFE, FACH, MEHR, PLAY } from './mass.js';
import { planen, bauen } from './weiler.js';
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
    for (let i = -8 - MEHR / 9; i <= 8 + MEHR / 9; i++) {
      const u = i * 9,
        w = off + Math.sin(i * 0.55 + seed) * 5 + Math.abs(i) * 0.8;
      q.push([n[0] * w + t[0] * u, n[1] * w + t[1] * u]);
    }
    riv = sample(q, 1);
    const fl = put({ t: 'river', w: r.r(4.8, 6.4), pts: q.filter((_, i) => i % 2 === 0) });
    riv = sample(fl.pts, 1);
    if (r.is(0.7)) {
      const p = riv[(riv.length * 0.36) | 0];
      put({ t: 'lake', x: p.x + r.r(-2, 2), z: p.z + r.r(-2, 2), r: r.r(5, 6.5) });
    }
  }
  // große Karten: was rings um den Ort liegt
  const um = STUFE ? planen({ r, P, ca, ma, castle, river: riv }) : null;
  um?.formen.forEach(put);
  T.mold(W.items, true);
  T.brush(0, 0, 26, 'flat', 0.35, T.h(0, 0));
  T.brush(0, 0, 15, 'flat', 0.4, T.h(0, 0));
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
  const sq = [],
    sqz = r.r(0.85, 1.1);
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * TAU;
    sq.push([Math.cos(a) * 4.3, Math.sin(a) * 4.3 * sqz]);
  }
  put({ t: 'path', pts: sq, w: 6.4, cob: 1 });
  // in der Mitte: Brunnen, Denkmal oder Linde
  put(r.is(0.35) ? { t: 'deco', k: r.p(['fountain', 'well']), x: 0, z: 0, rot: r() * 6 } : { h: 1, x: 0, z: 0, rot: r() * 6, ...r.p([{ t: 'zBrunnen', r: 2.3 }, { t: 'zBrunnen', r: 2.6 }, { t: 'zLinde', r: 2.4 }, { t: 'zDenkmal' }]) });
  for (const w of um?.wege || []) put({ t: 'path', ...w });
  const RS = I.filter((i) => i.t === 'path').map((p) => ({ p, s: sample(p.pts, 0.8) })),
    // Straßen, an denen der Ort wächst: auf großen Karten auch die Gassen und die ersten Meter nach draußen
    ORT = [...RS.slice(0, 5), ...(STUFE ? [RS[6], ...RS.slice(castle ? -2 : -3)] : [])],
    // Punkte der Straßen in Kästen von 6 Metern
    KA = new Map();
  for (const R of RS)
    for (const s of R.s)
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const k = (Math.floor(s.x / 6) + i) * 4096 + Math.floor(s.z / 6) + j;
          KA.has(k) ? KA.get(k).push([s, R]) : KA.set(k, [[s, R]]);
        }
  const weg = (x, z, m) => KA.get(Math.floor(x / 6) * 4096 + Math.floor(z / 6))?.some(([s, R]) => hyp(s.x - x, s.z - z) < R.p.w / 2 + m);
  // Nächster Wegpunkt und Ausrichtung mit der Vorderseite dorthin
  const face = (x, z) => {
      let b = { d: 1e9 };
      for (const R of RS) for (const s of R.s) {
        const d = hyp(s.x - x, s.z - z) - R.p.w / 2;
        if (d < b.d) b = { d, s, R };
      }
      return b;
    },
    walls = [];
  const clear = (b, m = 0.3, rm = 0.45) => {
    const [a, c] = half(b),
      f = new Frame(b.x, 0, b.z, b.rot || 0);
    if (hyp(b.x, b.z) > 56 + MEHR) return false;
    // nur, was überhaupt in Reichweite liegt
    const E = hyp(a, c) + m + 1,
      nb = I.filter((o) => {
        if (!FOOT[o.t] && o.t !== 'field') return false;
        const [u, v] = half(o),
          e = E + hyp(u, v) + m;
        return (o.x - b.x) ** 2 + (o.z - b.z) ** 2 < e * e;
      });
    for (let i = 0; i <= 4; i++)
      for (let j = 0; j <= 4; j++) {
        const q = f.p((i / 2 - 1) * a, 0, (j / 2 - 1) * c);
        const h = T.h(q[0], q[2]);
        if (h < WL + 0.12) return false;
        for (const w of walls) for (const p of w) if (hyp(p.x - q[0], p.z - q[2]) < 1.15) return false;
        for (const o of nb) if (inside(o, q[0], q[2], m)) return false;
        if (rm < 2 ? weg(q[0], q[2], rm) : RS.some((R) => R.s.some((s) => hyp(s.x - q[0], s.z - q[2]) < R.p.w / 2 + rm))) return false;
      }
    for (const o of nb) {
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
  for (let i = 0; i < 240; i++) {
    const a = r() * TAU,
      R = r.r(11.5, 18 + i / 12),
      b = { t: 'church', x: Math.cos(a) * R, z: Math.sin(a) * R, w: r.r(11, 13.5), d: r.r(5, 6), rot: r() * TAU, h: 2 + r.i(2) };
    const e = face(b.x, b.z);
    b.rot = -Math.atan2(e.s.z - b.z, e.s.x - b.x);
    if (clear(b, 0.8)) {
      put(b);
      break;
    }
  }
  // Besondere Bauten: suchen sich einen Platz mit der Front zur Straße
  const special = (o, R0, R1, gap, m = 0.5, n = 90) => {
    for (let i = 0; i < n; i++) {
      const R = r.p(RS.slice(0, 5)),
        s = r.p(R.s),
        D = hyp(s.x, s.z),
        sd = r.p([-1, 1]),
        off = R.p.w / 2 + o.d / 2 + gap,
        nx = -s.tz * sd,
        nz = s.tx * sd;
      if (D < R0 || D > R1) continue;
      const b = { ...o, x: s.x + nx * off, z: s.z + nz * off, rot: Math.atan2(-nx, -nz) };
      if (castle && hyp(b.x - cs[0], b.z - cs[1]) < 13 + hyp(o.w, o.d) / 2) continue;
      if (b.r) delete b.w, delete b.d;
      if (clear(b, m)) return put(b);
    }
  };
  // am Markt steht mal die Halle, mal das Rathaus, manchmal beides
  const amMarkt = r.p([['market'], ['rathaus'], ['rathaus', 'market'], ['zunfthaus', 'market'], ['zunfthaus'], []]);
  for (const t of amMarkt)
    for (let i = 0; i < 60; i++) {
      const a = r() * TAU,
        w = t === 'zunfthaus' ? r.r(5.5, 7) : t === 'rathaus' ? r.r(9.5, 11.5) : r.r(7.5, 10),
        d = t === 'market' ? r.r(4.8, 6) : r.r(7, 8),
        R = 7.9 + d / 2,
        b = { t, x: Math.cos(a) * R, z: Math.sin(a) * R, w, d, rot: Math.atan2(-Math.cos(a), -Math.sin(a)), h: r.p([1, 1, 2, 2, 3]) };
      if (clear(b, 0.4)) {
        put(b);
        break;
      }
    }
  special({ t: 'inn', w: r.r(10, 13), d: r.r(9, 11), h: 2 + r.i(2) }, 11, 27, 0.5);
  special({ t: 'smithy', w: r.r(5.6, 8), d: r.r(4.8, 6), h: r.p([1, 1, 2]) }, 13, 32, 0.9);
  if (r.is(0.4)) special({ t: 'abbey', w: r.r(14, 17), d: r.r(13, 15.5), h: 1 + r.i(3) }, 27, 47, 1.6, 1);
  // Handwerk, Hof und Verwunschenes: jedes Dorf bekommt andere
  const einige = (l, n) => l.map((o) => [r(), o]).sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1]);
  for (const o of einige(
    [
      { t: 'toepfer', w: 7.5, d: 7.5, h: 1 },
      { t: 'faerber', w: 8.5, d: 8, h: 2 },
      { t: 'gerber', w: 8, d: 7.5, h: 2 },
      { t: 'wagner', w: 8.5, d: 7, h: 1 },
      { t: 'badehaus', w: 8, d: 7, h: 1 },
      { t: 'schule', w: 8.5, d: 7, h: 1 },
      { t: 'uhrturm', w: 4.2, d: 4.2, h: 3 },
      { t: 'backhaus', w: 4.2, d: 5, h: 1 },
    ],
    2,
  ))
    special(o, 13, 34, 0.9);
  for (const o of einige(
    [
      { t: 'gutshof', w: r.r(15, 18), d: r.r(13, 15), h: 2 },
      { t: 'stallkoppel', tier: r.p(['pferd', 'kuh']), w: 13, d: 11, h: 1 },
      { t: 'kelter', w: 7.5, d: 5.6, h: 1 },
      { t: 'saege', w: 10, d: 7, h: 1 },
      { t: 'wmuehle', w: 8.5, d: 6.5, h: 2 },
      { t: 'kornhaus', w: 10, d: 8, h: 1 },
      { t: 'obstwiese', w: 11, d: 9, h: 1 },
    ],
    2,
  ))
    special(o, 25, 47, 1.4, 0.9);
  for (const o of einige(
    [
      { t: 'kapelle', w: 4.2, d: 6, h: 2 },
      { t: 'rundkap', r: 2.3, d: 4.6, w: 4.6, h: 2 },
      { t: 'hexenhaus', w: 5.2, d: 4.6, h: 1 },
      { t: 'einsiedel', w: 6.5, d: 5.6, h: 2 },
      { t: 'koehler', w: 7.5, d: 6.5, h: 2 },
      { t: 'bauerngarten', w: 7.5, d: 6.5, h: 1 },
    ],
    2,
  ))
    special(o, 28, 50, 1.6, 0.9);
  // Stadtmauer: zwei Arme von der Burg aus, Wege bekommen von selbst ein Tor
  const townWall = castle && r.is(0.6),
    wallH = r.r(2.6, 3.4);
  if (townWall)
    for (const sd of [-1, 1]) {
      const pts = [],
        span = r.r(0.75, 1.35),
        R0 = 30.5;
      for (let t = 0; t <= 1.001; t += 0.1) {
        const a = ca + sd * (0.36 + t * span),
          p = P(a, lerp(R0 - 2, R0 - 1 - t * 1.5, t) + Math.sin(t * 7 + seed) * 0.7);
        if (T.h(...p) < WL + 0.4 || I.some((o) => FOOT[o.t] && inside(o, p[0], p[1], 1.6)) || hyp(p[0] - mp[0], p[1] - mp[1]) < 6) break;
        pts.push(p);
      }
      if (pts.length < 4) continue;
      put({ t: 'wall', kind: 'mauer', pts, h: wallH });
      walls.push(sample(pts, 0.7));
      const e = pts.at(-1),
        b = { t: 'tower', x: e[0], z: e[1], r: r.r(1.6, 2), h: 2 + r.i(2) };
      if (!RS.some((R) => R.s.some((s) => hyp(s.x - b.x, s.z - b.z) < b.r + R.p.w / 2 + 0.6))) put(b);
    }
  // Häuserzeilen: im Kern Wand an Wand mit gemeinsamer Flucht, zum Rand hin lockerer
  let nh = 0;
  const TOWN = 21 + 9 * STUFE,
    HMAX = 52 + 48 * STUFE,
    rows = [];
  for (const R of ORT) for (const sd of [-1, 1]) for (const back of [0, 1]) rows.push([R, sd, back]);
  // Marktplatz zuerst: Häuser rundherum mit Blick zum Brunnen
  for (let i = 0, a = r() * TAU; i < 90 && nh < 15; i++) {
    const w = r.r(3.9, 6.2),
      d = r.r(4.2, 5.6),
      R = 8.05 + d / 2,
      b = { t: 'house', x: Math.cos(a) * R, z: Math.sin(a) * R, w, d, rot: Math.atan2(-Math.cos(a), -Math.sin(a)), h: 2 + r.i(3) };
    if (clear(b, 0.04, 0.1)) {
      put(b);
      nh++;
      a += (w + 0.3) / R;
    } else a += 0.09;
  }
  for (const [R, sd, back] of rows) {
    // back: von der Mitte aus in beide Richtungen der Straße
    const L = R.s.at(-1).s,
      mid = R.s.reduce((m, p) => (hyp(p.x, p.z) < hyp(m.x, m.z) ? p : m)),
      dir = back ? -1 : 1,
      front = r.r(0.5, 0.85);
    let s = clamp(mid.s, 0.01, L - 0.01);
    while (s > 0 && s < L && nh < HMAX) {
      const w = r.r(4, 6.8),
        c = s + (dir * w) / 2,
        q = R.s.find((p) => p.s >= c);
      if (!q || c < 0) break;
      const D = hyp(q.x, q.z),
        town = D < TOWN,
        cen = clamp(1.3 - D / 30),
        d = r.r(4.1, 5.6),
        off = R.p.w / 2 + d / 2 + (town ? front : r.r(0.8, 2.4)),
        nx = -q.tz * sd,
        nz = q.tx * sd,
        b = { t: 'house', x: q.x + nx * off, z: q.z + nz * off, w, d, rot: Math.atan2(-nx, -nz), h: clamp((1 + r.i(1.6 + cen * 2.4)) | 0, 1, 4) };
      if ((castle && hyp(b.x - cs[0], b.z - cs[1]) < 16) || D > 44 + 10 * STUFE) {
        s += dir * 2;
        continue;
      }
      if (r.is(town ? 0.97 : D < 30 + 10 * STUFE ? 0.62 : STUFE ? 0.3 : 0.13) && clear(b, town ? 0.04 : 0.15, 0.12)) {
        put(b);
        nh++;
        // Hinterhaus im rechten Winkel: zusammen bilden sie einen Hof
        if (town && D > 9 && r.is(0.34)) {
          const e = r.p([-1, 1]),
            w2 = r.r(3.6, 5),
            d2 = r.r(3.2, 3.9),
            f = new Frame(b.x, 0, b.z, b.rot).p(e * (w / 2 - d2 / 2), 0, -d / 2 - w2 / 2 - 0.05),
            b2 = { t: 'house', x: f[0], z: f[2], w: w2, d: d2, rot: b.rot + (e * Math.PI) / 2, h: Math.max(1, b.h - 1) };
          if (clear(b2, 0.03, 0.3)) {
            put(b2);
            nh++;
          }
        }
        s += dir * (w + (town ? r.p([0.12, 0.15, 0.2, 0.2, r.r(1.5, 3.4)]) : r.r(0.3, 6)));
      } else s += dir * (town ? 0.4 : 1.6);
    }
  }
  // Höfe und Felder
  let nf = 0;
  const crops = ['weizen', 'kohl', 'wein', 'kuerbis', 'lavendel', 'sonne'].sort(() => r() - 0.5);
  for (let i = 0; i < 160 && nf < 6; i++) {
    const a = r() * TAU,
      R = r.r(31, 49),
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
  if (r.is(0.45)) {
    const round = r.is(0.4);
    for (let i = 0; i < 60; i++) {
      const a = r() * TAU,
        R = r.r(34, 50),
        b = { t: 'ruin', x: Math.cos(a) * R, z: Math.sin(a) * R, rot: r() * TAU, h: 2 + r.i(3), ...(round ? { r: r.r(2.2, 3.2) } : { w: r.r(8, 11.5), d: r.r(5.5, 7.5) }) };
      if (clear(b, 1.5)) {
        put(b);
        break;
      }
    }
  }
  // Steg am Fluss
  if (riv)
    for (let i = 0, n = 0; i < 60 * FACH && n < 1; i++) {
      const p = r.p(riv),
        sd = r.p([-1, 1]),
        nx = -p.tz * sd,
        nz = p.tx * sd;
      if (hyp(p.x, p.z) > 40 || hyp(p.x, p.z) < 11) continue;
      let e = 0;
      while (e < 9 && T.h(p.x + nx * e, p.z + nz * e) < WL + 0.3) e += 0.4;
      if (e > 8) continue;
      const pts = [
        [p.x + nx * (e + 1.1), p.z + nz * (e + 1.1)],
        [p.x + nx * e * 0.5 + p.tx * 0.6, p.z + nz * e * 0.5 + p.tz * 0.6],
        [p.x - nx * 0.9 + p.tx * 1.4, p.z - nz * 0.9 + p.tz * 1.4],
      ];
      if (pts.some((q) => RS.some((R) => R.s.some((s) => hyp(s.x - q[0], s.z - q[1]) < R.p.w / 2 + 3)) || I.some((o) => (FOOT[o.t] || o.t === 'field') && inside(o, q[0], q[1], 1.5)))) continue;
      put({ t: 'jetty', pts, w: r.p([1.4, 2, 2]) });
      n++;
    }
  for (let i = 0; i < 50 && !townWall; i++) {
    const a = r() * TAU,
      b = { t: 'tower', x: Math.cos(a) * r.r(14, 40), z: Math.sin(a) * r.r(14, 40), r: r.r(1.7, 2.3), h: 2 + r.i(3) };
    if (clear(b, 0.8)) {
      put(b);
      break;
    }
  }
  // Kleinteile
  const zier = (o) => o.t === 'deco' || /^z[A-Z]/.test(o.t);
  const freeP = (x, z, m) =>
    T.h(x, z) > WL + 0.2 &&
    !I.some(
      (o) => Math.abs(o.x - x) > 30 || Math.abs(o.z - z) > 30 ? false : ((FOOT[o.t] || o.t === 'field') && inside(o, x, z, m)) || ((zier(o) || o.t === 'tree') && hyp(o.x - x, o.z - z) < m + 0.6) ||
        (o.t === 'jetty' && o.pts.some((p) => hyp(p[0] - x, p[1] - z) < 3)),
    ) &&
    !walls.some((w) => w.some((p) => hyp(p.x - x, p.z - z) < 1 + m)) &&
    !weg(x, z, m);
  for (let i = 0, n = 0; i < 90 && n < 5; i++) {
    const a = r() * TAU,
      R = r.r(4.9, 6.1),
      x = Math.cos(a) * R,
      z = Math.sin(a) * R;
    if (!I.some((o) => (FOOT[o.t] && inside(o, x, z, 1.5)) || (zier(o) && hyp(o.x - x, o.z - z) < 3.6))) {
      put({ ...r.p([{ t: 'deco', k: 'stall' }, { t: 'zStand', h: 1 }, { t: 'zStand', h: 1 }, { t: 'zStand', h: 1 }, { t: 'zBlumen', h: 1 }, { t: 'deco', k: 'cart' }]), x, z, rot: Math.atan2(-x, -z) });
      n++;
    }
  }
  for (const k of ['cart', 'hay', 'bees', 'shrine', 'sign', 'fire', ...einige(['hay', 'cart', 'zSitz', 'zLeine', 'zHolz', 'zZieh', 'zWasch', 'zTauben', 'zLampe', 'zBlumen'], 5)])
    for (let i = 0; i < 30; i++) {
      const R = r.p(RS.slice(0, 5)),
        s = r.p(R.s),
        o = r.p([-1, 1]) * (R.p.w / 2 + r.r(1.3, 2.8)),
        x = s.x - s.tz * o,
        z = s.z + s.tx * o;
      if (hyp(x, z) < 50 && freeP(x, z, 1.1)) {
        put(k[0] === 'z' ? { t: k, h: 1, x, z, rot: Math.atan2(s.x - x, s.z - z) } : { t: 'deco', k, x, z, rot: r() * 6 });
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
  // Bäume in Gruppen: je Gruppe zwei verwandte Arten, zum Rand hin dichter Waldsaum, im Dorf Obstbäume und Büsche
  const nahWasser = (x, z) => riv?.some((p) => hyp(p.x - x, p.z - z) < 7),
    trees = [],
    PLATZ = { eiche: 2, tanne: 1.6, birke: 1.3, pappel: 1.1, obst: 1.5, weide: 2.1, busch: 1, fels: 1.4 };
  const tree = (k, x, z, s) => {
    if (hyp(x, z) > PLAY - 0.5 || (castle && hyp(x - cs[0], z - cs[1]) < 13) || trees.length > 235 + 300 * STUFE) return false;
    if (!freeP(x, z, k === 'busch' ? 0.8 : k === 'fels' ? 1.5 : 1.35) || trees.some((t) => Math.abs(t.x - x) < 8 && hyp(t.x - x, t.z - z) < (PLATZ[t.k] * t.s + PLATZ[k] * s) * 0.72)) return false;
    trees.push(put({ t: 'tree', k, x, z, s }));
    return true;
  };
  for (let i = 0; i < 120; i++) {
    const a = r() * TAU,
      out = r.is(0.68),
      R = out ? r.r(43, 58) : Math.sqrt(r()) * 44,
      x = Math.cos(a) * R,
      z = Math.sin(a) * R;
    // Buchten im Waldsaum
    if (out && fbm(x * 0.045 + (seed % 50), z * 0.045) < 0.42) continue;
    const mix = nahWasser(x, z)
        ? r.p([['weide', 'busch'], ['weide', 'birke']])
        : out
          ? r.p([['eiche', 'eiche', 'busch'], ['eiche', 'birke'], ['tanne', 'tanne', 'eiche'], ['tanne', 'fels'], ['birke', 'birke', 'busch'], ['eiche', 'obst', 'busch']])
          : r.p([['obst', 'obst', 'busch'], ['eiche', 'busch'], ['birke', 'busch'], ['pappel', 'pappel'], ['obst', 'eiche']]),
      n = out ? 4 + r.i(6) : 1 + r.i(4),
      sp = Math.sqrt(n) * (out ? 2.1 : 1.8);
    for (let j = 0; j < n * 2; j++) {
      const b = r() * TAU,
        e = Math.sqrt(r()) * sp,
        k = r.p(mix);
      tree(k, x + Math.cos(b) * e, z + Math.sin(b) * e, k === 'busch' ? r.r(0.75, 1.3) : k === 'fels' ? r.r(0.7, 1.5) : out ? r.r(0.95, 1.45) : r.r(0.8, 1.2));
    }
  }
  for (let i = 0; i < 9; i++) {
    const a = r() * TAU,
      R = r.r(10, 48);
    put({ t: 'flower', x: Math.cos(a) * R, z: Math.sin(a) * R, r: r.r(3, 6) });
  }
  if (um) bauen({ W, r, P, I, RS, put, clear, freeP, tree, seed, ...um });
  T.update();
  return { base, ca };
}
