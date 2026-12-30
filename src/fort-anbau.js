// Was eine Stadtmauer mit einem Gebäude verbindet: Pforte vom Wehrgang, Schildmauer vor einem Haus in der Mauerlinie,
// Steg, Schwibbögen und Buden bei Häusern, die sich anlehnen. Wo etwas hinkommt, steht in fort-verbund.js.
import { Frame, K as KIND, M } from './geo.js';
import { hyp, clamp, vary, hex } from './util.js';
import * as P from './parts.js';
import { mini } from './props.js';
import { solid } from './join.js';
import { laeufe, podest, PODEST } from './fort-verbund.js';
import { kit, mw, zinnen, als, wappen, anbauten } from './fort-bau.js';
import { extra, felder } from './fort-innen.js';
import { einrichten } from './fort-kram.js';
const { PAL } = P;
// Wie weit steht die Wand eines Hauses vor einer Stelle? at(o) läuft nach außen, gibt das erste o ohne Haus
const wandvor = (plan, at, a, b) => {
  for (let o = b; o > a; o -= 0.04) if (solid(plan, ...at(o), 0, 0.1)) return o + 0.02;
  return null;
};
// ---------- Pforte vom Wehrgang in ein Gebäude ----------
// a = { id, t, p Stelle auf der Mitte der Mauer, n Wandrichtung }, y = Höhe des Wehrgangs
export function pforte(Q, it, a, y) {
  const { g, lo } = Q,
    r = Q.R(47, a.id),
    [A, B] = it.pts,
    L = hyp(B[0] - A[0], B[1] - A[1]),
    nx = (-(B[1] - A[1]) / L) * it.si,
    nz = ((B[0] - A[0]) / L) * it.si,
    pal = it.st === 'palisade',
    // Wehrgang quer zur Mauer, gemessen ab ihrer Mitte
    i0 = pal ? -0.42 - 1.05 + it.th : -it.th - podest(it),
    i1 = pal ? -0.42 + it.th : it.th - 0.36,
    [vx, vz] = a.n,
    tx = vz,
    tz = -vx,
    s = (i0 + i1) / 2 / (tx * nx + tz * nz || 1),
    plan = Q.ctx.plan?.(a.id),
    x = a.p[0] + tx * s,
    z = a.p[1] + tz * s,
    o = (plan && wandvor(plan, (o) => [x + vx * o, y + 1, z + vz * o], -0.5, 1.4)) ?? 0.02,
    m = { at: (u, v, e) => [x + tx * u + vx * (o + e), v, z + tz * u + vz * (o + e)] },
    w = clamp(i1 - i0 - 0.42, 0.62, 0.95),
    frei = it.dk === 'offen' || pal,
    holz = r.is(0.4),
    kf = r.p([Q.pt, Q.pt, PAL.wood[1], PAL.wood[0], Q.pt2]);
  P.door(g, m, 0, r, { w, h: 1.82, v: y, step: false, arch: !holz, frame: Q.tc, paint: kf, stoneC: Q.lt, porch: lo || !frei || pal ? 0 : r.p([0, 0, 2, 1]), roofC: Q.rk === 'stroh' ? undefined : Q.rc });
  // Schwelle über die Fuge
  als(g, pal ? M.wood : M.stone, () => g.hx(m, -w / 2 - 0.16, w / 2 + 0.16, y - 0.12, y + 0.05, -0.1, 0.34, pal ? PAL.wood[0] : vary(r, Q.lt, 0.1)));
  if (!lo && frei && r.is(0.6)) P.lantern(g, m, (r.is(0.5) ? 1 : -1) * (w / 2 + 0.3), y + 1.5, r);
}
// ---------- Schildmauer: das Haus in der Mauer bekommt außen eine wehrhafte Schale ----------
export function fortb(it, ctx) {
  const Q = kit(it, ctx),
    { g, lo } = Q,
    r = Q.R(1),
    plan = ctx.plan?.(it.hid);
  g.out.obst = [];
  if (!plan) return g;
  const e = 0.24,
    // die Auskragung der Geschosse, die noch hinter der Schale liegen
    lv = plan.lv.filter((l) => plan.y0 + l.y < it.yk - 0.1).at(-1) || plan.lv[0],
    X = [0, 1].map((i) => Math.max(lv.hw, plan.L / 2 + plan.gx[i]) + e),
    Z = [0, 1].map((i) => Math.max(lv.hd, plan.D / 2 + plan.gz[i]) + e),
    f = plan.f,
    R = [[-X[1], -Z[1]], [X[0], -Z[1]], [X[0], Z[0]], [-X[1], Z[0]]].map(([a, b]) => ((q) => [q[0], q[2]])(f.p(a, 0, b))),
    pal = it.st === 'palisade',
    F = [];
  // von jeder Hauswand das Stück, das vor der Mauer liegt. An einer Ecke der Mauer zählen beide Linien
  R.forEach((p, i) => {
    const q = R[(i + 1) % 4],
      l = hyp(q[0] - p[0], q[1] - p[1]),
      tx = (q[0] - p[0]) / l,
      tz = (q[1] - p[1]) / l,
      ox = tz,
      oz = -tx,
      k = (f.x - p[0]) * ox + (f.z - p[1]) * oz > 0 ? -1 : 1;
    let [a, b] = it.in ? [0, l] : [l, 0];
    for (const n of it.li) {
      const c = (p[0] - n.x) * n.nx + (p[1] - n.z) * n.nz - it.th + 0.45,
        m = tx * n.nx + tz * n.nz;
      let u = 0,
        v = l;
      if (Math.abs(m) < 1e-4) c < 0 && ([u, v] = [l, 0]);
      else if (m > 0) u = clamp(-c / m, 0, l);
      else v = clamp(-c / m, 0, l);
      if (it.in) [a, b] = [Math.max(a, u), Math.min(b, v)];
      else if (v > u) [a, b] = [Math.min(a, u), Math.max(b, v)];
    }
    if (b - a < 0.3) return;
    F.push({ L: b - a, frei: [a < 0.01, b > l - 0.01], v: Math.max(...it.li.map((n) => (ox * n.nx + oz * n.nz) * k)), at: (u, v, o) => [p[0] + tx * (a + u) + ox * k * o, v, p[1] + tz * (a + u) + oz * k * o] });
  });
  if (!F.length) return g;
  const vorn = F.reduce((a, b) => (b.v * b.L > a.v * a.L ? b : a)),
    ziel = r.is(0.3) && vorn.L > 3.4 && !pal;
  for (const m of F) {
    const gr = [0, 0.5, 1].map((k) => ((p) => ctx.h(p[0], p[2]))(m.at(m.L * k, 0, 0.3))),
      lo_ = Math.min(...gr),
      hi = Math.max(...gr),
      v0 = lo_ - 0.8,
      v1 = it.yk,
      n = Math.max(1, Math.round(m.L / 2.6));
    for (let u = 0.4; u < m.L; u += 0.7) ((p) => g.out.obst.push([p[0], p[2], 0.4]))(m.at(u, 0, 0));
    if (pal) {
      // Bohlen, oben ein Rähm, davor schräge Streben
      P.boards(g, m, m.L, v0, v1 + 0.2, [], vary(r, PAL.wood[1], 0.12), r, { w: 0.3 });
      als(g, M.wood, () => {
        for (const v of [v0 + 1.3, v1 + 0.1]) g.hx(m, -0.12, m.L + 0.12, v, v + 0.17, -0.1, 0.13, vary(r, Q.tc, 0.12));
        if (!lo) for (let i = 0; i <= n; i++) g.hx(m, clamp((i * m.L) / n, 0.08, m.L - 0.08) - 0.09, clamp((i * m.L) / n, 0.08, m.L - 0.08) + 0.09, v0, v1 + 0.24, -0.1, 0.12, vary(r, Q.tc, 0.12));
      });
      continue;
    }
    const tor = ziel && m === vorn ? m.L * r.p([0.3, 0.5, 0.7]) : null,
      fu = Math.min(hi + 1.1, v1 - 1);
    mw(Q, m, m.L, v0, fu, [], r, { row: 0.36, len: 0.8, brick: false });
    mw(Q, m, m.L, fu, v1, [], Q.R(F.indexOf(m), 2), {});
    als(g, M.stone, () => {
      for (let u = 0; u < m.L - 0.02; ) {
        const w = u + (lo ? 4 : r.r(0.7, 1.2)),
          x = m.L - w < 0.4 ? m.L : w;
        if (tor === null || x < tor - 0.8 || u > tor + 0.8) {
          g.hx(m, u + 0.008, x - 0.008, v0, fu - 0.25, -0.05, 0.17, P.stoneC(r, Q.sc, 0.8));
          g.hq(m, u + 0.008, x - 0.008, u + 0.008, x - 0.008, fu - 0.25, fu - 0.02, -0.05, 0.17, vary(r, Q.lt, 0.12), 0, 0.04);
        }
        u = x;
      }
      // Abschluss: schräge Platten bis an die Hauswand
      if (!it.kr)
        for (let i = 0, k = Math.max(1, Math.round((m.L + 0.2) / 0.7)); i < k; i++)
          g.hq(m, -0.1 + ((m.L + 0.2) * i) / k + 0.005, -0.1 + ((m.L + 0.2) * (i + 1)) / k - 0.005, -0.1 + ((m.L + 0.2) * i) / k + 0.005, -0.1 + ((m.L + 0.2) * (i + 1)) / k - 0.005, v1 - 0.06, v1 + 0.08, -e - 0.12, 0.17, vary(r, Q.lt, 0.12), 0, 0.02);
    });
    if (it.kr) zinnen(Q, m, m.L, v1, r, { t: 0.2, slit: false });
    if (lo) continue;
    for (const [k, u, s] of [[0, 0, 1], [1, m.L, -1]]) if (m.frei[k]) P.quoins(g, m, u, s, v0, v1 - 0.08, Q.lt, r);
    if (tor !== null) P.door(g, m, tor, r, { w: 0.92, h: 1.9, v: hi + 0.1, frame: Q.tc, paint: Q.pt, stoneC: Q.lt, porch: r.p([0, 2]) });
    if (v1 - hi < 2.4) continue;
    // Scharten, ein Wappen, sonst glatt: hier soll keiner hineinkommen
    const w = m === vorn && m.L > 3 && r.is(0.55);
    if (w) wappen(Q, m, m.L / 2, v1 - 1.15, 0.42, r, 0.14);
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) * m.L) / n;
      if ((w && Math.abs(u - m.L / 2) < 0.8) || (tor !== null && Math.abs(u - tor) < 0.95) || u < 0.6 || u > m.L - 0.6) continue;
      P.win(g, m, u, v1 - Math.min(2.2, it.h * 0.5), 0.32, 0.8, r, { kind: 'slit', frame: Q.lt, lit: 0.8 });
    }
  }
  g.out.top = it.yk;
  return g;
}
// ---------- Ein Bauwerk lehnt sich an ----------
export function forta(it, ctx) {
  const Q = kit(it, ctx),
    { g, lo } = Q,
    r = Q.R(1),
    { L, dx, dz, nx, nz, runs, arches } = laeufe(it, ctx.h),
    [A] = it.pts,
    sg = it.sg,
    rand = it.th + (sg < 0 ? podest(it) : 0),
    // o ab der Mauer zum Bauwerk hin
    F = { L, at: (u, v, o) => [A[0] + dx * u + nx * sg * (rand + o), v, A[1] + dz * u + nz * sg * (rand + o)] },
    plan = ctx.plan?.(it.hid),
    yb = (u) => (runs.find((q) => u <= q.b + 1e-3) || runs.at(-1)).y,
    [a, b] = it.u,
    wand = (u, y) => {
      if (!plan) return null;
      for (let o = -0.3; o < 3; o += 0.04) if (solid(plan, ...F.at(u, y, o), 0, 0.1)) return o;
      return null;
    };
  g.out.obst = [];
  g.out.top = runs[0].y;
  // Steg vom Obergeschoss auf den Wehrgang
  if (it.br) {
    const y = yb(it.br),
      d = wand(it.br, y + 1);
    if (d !== null) {
      const H = { at: (u, v, o) => F.at(it.br + u, v, d - o) };
      P.door(g, H, 0, r, { w: 0.85, h: 1.85, v: y + 0.02, step: false, arch: r.is(0.5), frame: Q.tc, paint: r.p([Q.pt, Q.pt2, PAL.wood[1]]), stoneC: Q.lt, porch: lo ? 0 : r.p([0, 2, 1, 3]), roofC: Q.rk === 'stroh' ? undefined : Q.rc });
      als(g, M.wood, () => {
        const w = Math.max(d, 0) + 0.3,
          n = Math.max(2, Math.round(w / 0.24));
        for (let i = 0; i < n; i++) g.hx(H, -0.55, 0.55, y - 0.06, y + 0.02 + r() * 0.015, (w * i) / n + 0.006, (w * (i + 1)) / n - 0.006, vary(r, PAL.wood[r.i(3)], 0.15));
        for (const e of [-1, 1]) {
          g.hx(H, e * 0.46 - 0.06, e * 0.46 + 0.06, y - 0.2, y - 0.06, 0, w, vary(r, Q.tc, 0.1));
          if (d > 0.4) {
            for (const o of [0.12, d - 0.06]) g.hx(H, e * 0.52 - 0.04, e * 0.52 + 0.04, y, y + 0.92, o - 0.04, o + 0.04, vary(r, Q.tc, 0.1));
            for (const v of [0.48, 0.88]) g.hx(H, e * 0.52 - 0.03, e * 0.52 + 0.03, y + v, y + v + 0.07, 0, d, vary(r, Q.tc, 0.1));
          }
        }
      });
      if (!lo && r.is(0.7)) P.lantern(g, H, r.p([-1, 1]) * 0.78, y + 1.45, r);
    }
  }
  if (lo) return g;
  // Schwibbögen oder Streben über die Gasse zwischen Haus und Mauer
  const n = Math.max(1, Math.floor((b - a) / 2.8)),
    stein = Q.st !== 'palisade' && Q.art !== 'fach' && r.is(0.7);
  if (plan)
    for (let i = 0; i < n; i++) {
      const u = a + ((i + 0.5) * (b - a)) / n;
      if (it.br && Math.abs(u - it.br) < 1) continue;
      const p = F.at(u, 0, 0.5),
        y0 = ctx.h(p[0], p[2]),
        v = Math.min(yb(u) - 0.55, plan.y0 + plan.eave - 0.5),
        d = wand(u, v);
      if (d === null || d < 0.35 || v - y0 < 2.2) continue;
      const K = { at: (x, y, o) => F.at(u + o, y, x) };
      if (stein) {
        const R = d / 2,
          c = v - Math.min(R, 0.9) * 0.9,
          fl = (Math.min(R, 0.9) * 0.9) / R,
          k = { at: (x, y, o) => K.at(x, c + (y - c) * fl, o) };
        als(g, M.stone, () => {
          g.arc(k, R, c, R - 0.02, R + 0.24 / fl, 0, Math.PI, 7, -0.19, 0.19, () => vary(r, Q.lt, 0.12));
          // Zwickel und Abdeckung
          for (let j = 0; j < 6; j++) {
            const x = (j / 6) * d,
              x1 = ((j + 1) / 6) * d,
              t = (s) => c + Math.sqrt(Math.max(0, R * R - (s - R) ** 2)) * fl + 0.12;
            g.hex8([K.at(x, t(x), -0.15), K.at(x1, t(x1), -0.15), K.at(x1, v + 0.32, -0.15), K.at(x, v + 0.32, -0.15), K.at(x, t(x), 0.15), K.at(x1, t(x1), 0.15), K.at(x1, v + 0.32, 0.15), K.at(x, v + 0.32, 0.15)], P.stoneC(r, Q.sc, 0.8));
          }
          g.hx(K, -0.03, d + 0.03, v + 0.31, v + 0.42, -0.22, 0.22, vary(r, Q.lt, 0.1));
        });
      } else
        als(g, M.wood, () => {
          g.hx(K, -0.05, d + 0.1, v, v + 0.18, -0.09, 0.09, vary(r, Q.tc, 0.12));
          for (const e of [0, 1]) g.tube(K.at(e ? d : 0, v - Math.min(0.7, d * 0.6), 0), K.at(e ? d - Math.min(0.7, d * 0.45) : Math.min(0.7, d * 0.45), v + 0.02, 0), 0.055, vary(r, Q.tc, 0.12), 5);
        });
      if (d > 1 && r.is(0.5)) {
        const q = K.at(d / 2, v - 0.5, 0),
          t = K.at(d / 2, v + 0.02, 0);
        g.tube(t, q, 0.015, P.IRON, 4);
        g.box(new Frame(q[0], q[1] - 0.24, q[2]), 0, 0, 0, 0.17, 0.24, 0.17, hex(0xffc868), KIND.glow);
        g.out.lamps.push([q[0], q[2], 3.4, q[1]]);
      }
    }
  // Laterne an der Mauer neben dem Haus, ein paar Sachen im Winkel
  const eck = r.is(0.5) ? [b + 0.55, 1] : [a - 0.55, -1];
  if (eck[0] > 0.4 && eck[0] < L - 0.4) {
    const p = F.at(eck[0], 0, 0.5),
      y = ctx.h(p[0], p[2]),
      nass = arches.some((q) => Math.abs(q.u - eck[0]) < q.w);
    if (!nass && r.is(0.75) && it.h > 2.8) P.lantern(g, F, eck[0], y + 2, r);
    const q = F.at(eck[0] + eck[1] * 0.35, 0, 0.55);
    if (!nass && r.is(0.7) && ctx.free(q[0], q[2], 0.35)) mini[r.p(['barrel', 'crate', 'sack', 'logs'])](g, new Frame(q[0], ctx.h(q[0], q[2]), q[2], Math.atan2(nx * sg, nz * sg)), r);
  }
  // Buden schmiegen sich daneben an die Mauer, draußen öfter als drinnen
  if (it.h >= 3 && Q.st !== 'palisade' && !it.hs)
    for (const [u, w] of [[a - 4.4, 4.2], [b + 0.2, 4.2]]) {
      if (!r.is(sg > 0 ? 0.75 : 0.3)) continue;
      const s = clamp(u, 0, L),
        l = Math.min(u + w, L) - s;
      if (l < 2.9) continue;
      const x = Q.R(u < a ? 2 : 3).i(1e6);
      const vorher = g.out.stiege?.length || 0;
      anbauten({ ...Q, R: () => Q.R(x) }, { L: l, at: (q, v, o) => F.at(s + q, v, o) }, l, runs.map((q) => ({ ...q, a: q.a - s, b: q.b - s })), arches.map((q) => ({ ...q, u: q.u - s })), 0, null, ctx, Math.atan2(nx * sg, nz * sg));
      // Stellen zählen ab dem Anfang des Mauerstücks
      g.out.stiege?.slice(vorher).forEach((q) => ((q[0] += s), (q[1] += s)));
    }
  // Die Mauer daneben gehört zum Hof des Hauses: Beet, Holz, Wäsche, Bank
  if (sg < 0 && !lo && Q.st !== 'palisade') {
    const inner = it.h < 3 ? 'glatt' : it.inn,
      V = PODEST[inner] || 0,
      m = { at: (u, v, o) => F.at(u, v, o - V) },
      kram = eck[0] + eck[1] * 0.35;
    extra(g, it.seed, () => {
      for (const nur of [[a - 4.6, a - 0.3], [b + 0.3, b + 4.6]])
        einrichten(Q, it, ctx, felder(it, inner, runs), m, (u, o) => ((p) => ctx.h(p[0], p[2]))(m.at(u, 0, o)), {
          L,
          nur,
          zu: it.hb,
          nass: (u, h) => arches.some((q) => Math.abs(q.u - u) < q.w / 2 + h),
          belegt: (u, h) => g.out.stiege?.some((q) => u + h > q[0] && u - h < q[1]) || Math.abs(u - kram) < h + 0.35,
        });
    });
  }
  return g;
}
