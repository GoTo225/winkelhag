// Was zwischen den Häusern entsteht: Gartenmauern, Hoftore, Überbauten, Schuppen, Beete, Leinen, dazu Trampelpfade zur Straße.
// Nichts davon steht in der Liste der Dinge. Es folgt allein aus der Nachbarschaft und verschwindet mit ihr.
import { LAND } from './land.js';
import * as T from '../vendor/three.webgpu.js';
import { G, Frame, wallMap, entlasse } from './geo.js';
import { hex, vary, rng, lerp, clamp, hyp, inside, local, FOOT, KLEIN, half, TAU, kenn } from './util.js';
import * as P from './parts.js';
import { mini, DECO } from './props.js';
import { WL } from './shade.js';
import { look } from './join.js';
import { imFluegel } from './fluegel.js';
import {
  courses,
  mkArch,
  lean,
  bunting,
  laundry,
  herbBed,
  courtTree,
  creeper,
  wing,
  roof,
  sfr,
  at,
  barrels,
  flag,
  rough,
  HERBS,
} from './build2.js';
const { PAL, IRON, GOLD } = P;
const YES = { house: 1, barn: 1, church: 1, inn: 1, smithy: 1, abbey: 1, tower: 1 },
  storeys = (b) => (b.t === 'house' || b.t === 'inn' || b.t === 'tower' ? b.h : b.t === 'abbey' || b.t === 'church' ? 2 : 1),
  ds = Math.PI / 180;
const ray = (b, x, z, dx, dz) => {
  const [ox, oz] = local(b, x, z),
    [px, pz] = local(b, x + dx, z + dz),
    ux = px - ox,
    uz = pz - oz;
  if (b.r) {
    const k = ox * ux + oz * uz,
      q = k * k - (ox * ox + oz * oz - b.r * b.r);
    return q < 0 ? 1e9 : -k - Math.sqrt(q);
  }
  let a = -1e9,
    e = 1e9;
  for (const [o, u, h] of [
    [ox, ux, b.w / 2],
    [oz, uz, b.d / 2],
  ]) {
    if (Math.abs(u) < 1e-6) {
      if (Math.abs(o) > h) return 1e9;
      continue;
    }
    const t0 = (-h - o) / u,
      t1 = (h - o) / u;
    a = Math.max(a, Math.min(t0, t1));
    e = Math.min(e, Math.max(t0, t1));
  }
  return a > e || e < 0 ? 1e9 : a;
};
function matOf(b) {
  if (b.t === 'house' || b.t === 'barn') {
    // wie das Haus selbst
    const s = look(b),
      st = s.rk === 'stroh';
    return { ...s, lt: s.sc.map((v, i) => lerp(v, PAL.plaster[3][i], 0.32)), rk: st ? 'schindel' : s.rk, rc: st ? PAL.schindel[1] : s.rc };
  }
  const R = (...a) => rng(b.seed, ...a),
    rk = b.roof || R(3).p(['ziegel', 'schindel', 'ziegel', 'schiefer']);
  return {
    sc: PAL.stone[R(5).i(5)],
    lt: PAL.stone[R(5).i(5)].map((v, i) => lerp(v, PAL.plaster[3][i], 0.32)),
    tc: PAL.timber[R(4).i(5)],
    wc: PAL.wood[R(6).i(4)],
    pt: PAL.paint[R(7).i(7)],
    pc: b.wc ? PAL.plaster[(b.wc - 1) % 8] : R(2).p(PAL.plaster),
    rk: rk === 'stroh' ? 'schindel' : rk,
    rc: PAL[rk === 'stroh' ? 'schindel' : rk][b.rc && rk !== 'stroh' ? (b.rc - 1) % 5 : R(3).i(5)],
    bs: R(8).i(4),
  };
}
export class Between {
  constructor(W) {
    this.W = W;
    this.M = new Map();
    this.ways = [];
    this.yards = [];
    this.C = new Map();
  }
  // Freie Stelle: kein Bau, Weg, Baum, Feld, Kleinteil
  free(x, z, m = 0.2, skip = null) {
    const W = this.W;
    return (
      !W.pathNear(x, z, m) &&
      !this.near.some((o) =>
        o.pts
          ? o.t !== 'path' && o.pts.some((p, i) => i && segD(o.pts[i - 1], p, x, z) < 0.6 + m)
          : FOOT[o.t] || KLEIN[o.t] === 2 || o.t === 'field'
            ? (o === skip ? imFluegel(o, x, z, m) : inside(o, x, z, m))
            : hyp(o.x - x, o.z - z) < (o.t === 'tree' ? 0.75 : 1.1) + m && o.t !== 'flower',
      )
    );
  }
  street(x, z, max = 9) {
    let b = null;
    for (const p of this.W.paths) {
      if (x < p.b[0] - max || x > p.b[2] + max || z < p.b[1] - max || z > p.b[3] + max) continue;
      for (const q of p.pts) {
        const d = hyp(q.x - x, q.z - z) - p.w / 2;
        if (d < max && (!b || d < b.d)) b = { d, x: q.x, z: q.z, p, y: q.y };
      }
    }
    return b;
  }
  // In Häppchen: nach jedem yield darf ein neues Bild kommen. Getauscht wird erst am Ende in einem Zug, vorher gilt das Alte
  *schritte() {
    const W = this.W,
      I = W.items,
      bs = I.filter((i) => YES[i.t] && W.ready(i.id)),
      all = I.filter((i) => i.t !== 'flower' && !LAND[i.t] && !(i.pts && i.pts.length < 2)),
      want = new Map(),
      ways = [],
      yards = [],
      neu = new Map();
    // Linien mit Kasten, alles andere in Fächern von 40 Metern: so wird nur Nahes genau geprüft, in alter Reihenfolge
    const lang = [],
      F = new Map(),
      fach = (x, z) => Math.floor(x / 40) * 4096 + Math.floor(z / 40);
    all.forEach((o, i) => {
      if (o.pts) {
        let a = 1e9,
          b = 1e9,
          c = -1e9,
          d = -1e9;
        for (const p of o.pts) (a = Math.min(a, p[0])), (b = Math.min(b, p[1])), (c = Math.max(c, p[0])), (d = Math.max(d, p[1]));
        lang.push([i, a, b, c, d]);
      } else if (o.r > 14) lang.push([i, o.x - o.r, o.z - o.r, o.x + o.r, o.z + o.r]);
      else {
        const k = fach(o.x, o.z);
        F.has(k) ? F.get(k).push(i) : F.set(k, [i]);
      }
    });
    const nahe = (x, z, R) => {
      const l = [];
      for (const [i, a, b, c, d] of lang) if (x > a - R - 1 && x < c + R + 1 && z > b - R - 1 && z < d + R + 1) l.push(i);
      for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const i of F.get(fach(x + u * 40, z + v * 40)) || []) if (Math.abs(all[i].x - x) < R + 18 && Math.abs(all[i].z - z) < R + 18) l.push(i);
      return l.sort((a, b) => a - b).map((i) => all[i]);
    };
    const near = (x, z, R) => nahe(x, z, R).filter((o) => (o.pts ? o.pts.some((p, i) => i && segD(o.pts[i - 1], p, x, z) < R + 1) : hyp(o.x - x, o.z - z) < R + (o.r && FOOT[o.t] ? o.r : o.w ? hyp(o.w, o.d) / 2 : 0)));
    const cnt = new Map(),
      J = new Map(all.map((o) => [o, kenn(o)])),
      C = new Map(),
      // Nur neu messen, wenn sich in der Nähe etwas geändert hat
      memo = (k, own, fn) => {
        const sig = own.map((b) => W.M.get(b.id)?.key).join() + this.near.map((o) => J.get(o)).join(),
          o = this.C.get(k),
          c = o?.sig === sig ? o : { sig, v: fn() };
        C.set(k, c);
        this.C.set(k, c); // auch für den nächsten Anlauf, falls dieser abbricht
        return c.v;
      };
    yield;
    for (let i = 0; i < bs.length; i++) {
      yield;
      for (let j = i + 1; j < bs.length; j++) {
        let [A, B] = [bs[i], bs[j]];
        if (A.r) [A, B] = [B, A];
        if (A.r) continue;
        if (Math.abs(A.x - B.x) > 24) continue;
        const D = hyp(A.x - B.x, A.z - B.z);
        if (D > 24 || D > hyp(...half(A)) + hyp(...half(B)) + 6.2) continue;
        if ((cnt.get(A) || 0) > 2 || (cnt.get(B) || 0) > 2) continue;
        this.near = near((A.x + B.x) / 2, (A.z + B.z) / 2, D / 2 + 5);
        const l = memo(A.id + ':' + B.id, [A, B], () => this.link(A, B));
        if (!l) continue;
        cnt.set(A, (cnt.get(A) || 0) + 1);
        cnt.set(B, (cnt.get(B) || 0) + 1);
        want.set(A.id + ':' + B.id, l);
      }
    }
    for (const b of bs) {
      yield;
      this.near = near(b.x, b.z, 9);
      const e = memo('e' + b.id, [b], () => this.edge(b));
      if (e.way) ways.push(e.way);
      if (e.key) want.set('e' + b.id, e);
    }
    for (const [k, l] of want) {
      if (l.yard) yards.push(l.yard);
      if (this.M.get(k)?.key === l.key) continue;
      yield;
      const g = new G(l.seed);
      try {
        l.build(g);
      } catch (e) {
        console.error('Zwischenraum', k, e);
        (W.errors ??= []).push('zwischen: ' + e.message);
      }
      let mesh = null;
      if (!g.empty) {
        mesh = new T.Mesh(g.geometry(), W.mat);
        mesh.castShadow = mesh.receiveShadow = true;
      }
      neu.set(k, { key: l.key, mesh, out: g.out });
    }
    this.C = C;
    this.ways = ways;
    this.yards = yards;
    for (const [k, m] of this.M)
      if (want.get(k)?.key !== m.key) {
        this.drop(m);
        this.M.delete(k);
      }
    for (const [k, m] of neu) {
      if (m.mesh) W.s.add(m.mesh);
      this.M.set(k, m);
    }
  }
  drop(m) {
    if (!m.mesh) return;
    entlasse(m.mesh);
    m.mesh.geometry.userData.gone = true;
  }
  // Was zwischen it und seinen Nachbarn entstünde, als Linien für die Vorschau
  ahnung(it) {
    const W = this.W,
      l = [];
    if (!YES[it.t]) return l;
    const r = (b) => b.r || hyp(...half(b)),
      I = W.items.filter((b) => b.id !== it.id && !LAND[b.t] && !(b.pts && b.pts.length < 2));
    for (const b of I) {
      if (!YES[b.t] || (it.r && b.r) || !W.ready(b.id) || hyp(b.x - it.x, b.z - it.z) > r(it) + r(b) + 6.2) continue;
      const o = { ...it, id: it.id ?? -1 },
        [A, B] = b.r ? [o, b] : [b, o]; // wie in sync, das neue Haus steht in der Liste hinten
      this.near = I.filter((c) => (c.pts ? c.pts.some((p, i) => i && segD(c.pts[i - 1], p, it.x, it.z) < 22) : hyp(c.x - it.x, c.z - it.z) < 26)).concat(o);
      const e = this.link(A, B);
      if (!e?.yard) continue;
      const { F, a, b: c, g0, g1 } = e.yard,
        q = (x, y, z) => ((p) => [p[0], W.T.h(p[0], p[2]) + y, p[2]])(F.p(x, 0, z)),
        zm = (a + c) / 2,
        gm = (g0 + g1) / 2;
      if (/^(tor|mauer|gang|bau)/.test(e.key)) {
        const w = Math.min(0.75, gm * 0.4);
        for (const z of [zm - 0.4, zm + 0.4]) l.push([q(0, 0.1, z), q(gm, 0.1, z)]);
        l.push([q(gm / 2 - w, 0, zm), ...Array.from({ length: 11 }, (_, i) => q(gm / 2 - Math.cos((i / 10) * Math.PI) * w, 1.6 + Math.sin((i / 10) * Math.PI) * w, zm)), q(gm / 2 + w, 0, zm)]);
      } else l.push([q(0, 0.1, a), q(g0, 0.1, a), q(g1, 0.1, c), q(0, 0.1, c), q(0, 0.1, a)]);
    }
    return l;
  }
  // Lücke zwischen zwei Häusern vermessen und eine Lösung wählen
  link(A, B) {
    const W = this.W,
      h = (x, z) => W.T.h(x, z),
      [hw, hd] = half(A),
      [bx, bz] = local(A, B.x, B.z);
    let best = null;
    for (const [ox, oz, r, hh] of [
      [hw, 0, 0, hd],
      [-hw, 0, Math.PI, hd],
      [0, hd, -Math.PI / 2, hw],
      [0, -hd, Math.PI / 2, hw],
    ]) {
      if (ox * bx + oz * bz <= 0) continue;
      const F = new Frame(A.x, 0, A.z, A.rot || 0).sub(ox, 0, oz, r),
        dir = [F.c, -F.s];
      let run = null;
      for (let z = -hh + 0.1; z <= hh - 0.05; z += 0.2) {
        const p = F.p(0, 0, z),
          d = ray(B, p[0], p[2], dir[0], dir[1]);
        if (d >= 1.15 && d <= 6.3) {
          run ??= { a: z, b: z, F };
          run.b = z;
          if (!best || run.b - run.a > best.b - best.a) best = run;
        } else run = null;
      }
    }
    if (!best || best.b - best.a < 1.5) return null;
    const F = best.F,
      gap = (z) => {
        const p = F.p(0, 0, z);
        return ray(B, p[0], p[2], F.c, -F.s);
      };
    if (Math.abs(gap(best.a) - gap(best.b)) > 2.6) return null;
    // Belegung prüfen: Gelände, Wege, dritte Bauten
    let lane = false,
      run = null,
      top = null;
    for (let z = best.a; z <= best.b + 0.01; z += 0.2) {
      const d = gap(z);
      let ok = true;
      for (let i = 0; i <= 4; i++) {
        const p = F.p(lerp(0.25, d - 0.25, i / 4), 0, z);
        if (W.pathNear(p[0], p[2], 0.25)) {
          lane = true;
          ok = false;
        } else if (h(p[0], p[2]) < WL + 0.35) return null;
        else if (this.near.some((o) => o !== A && o !== B && (FOOT[o.t] || o.t === 'field') && inside(o, p[0], p[2], 0.15))) return null;
        else if (!this.free(p[0], p[2], 0.05)) ok = false;
      }
      if (ok) {
        run ??= { a: z, b: z };
        run.b = z;
        if (!top || run.b - run.a > top.b - top.a) top = run;
      } else run = null;
    }
    const R = (...a) => rng(A.seed, B.seed, ...a),
      q = R(1),
      seed = (A.seed * 31 + B.seed) % 1e6,
      mA = matOf(A),
      mB = matOf(B),
      st = q.is(0.5) ? mA : mB,
      sA = storeys(A),
      sB = storeys(B),
      zm = (best.a + best.b) / 2,
      gm = gap(zm),
      gy = (x, z) => {
        const p = F.p(x, 0, z);
        return h(p[0], p[2]);
      },
      hs = [];
    for (const z of [best.a, zm, best.b]) for (const x of [0.1, gm - 0.1]) hs.push(gy(x, z).toFixed(1));
    const id = [A.id, B.id, kenn(A) + kenn(B), hs.join(), best.a.toFixed(1), best.b.toFixed(1)];
    if (lane && (!top || top.b - top.a < 1.6)) {
      // Gasse: nur etwas darüber
      const k = q();
      const deep = best.b - best.a;
      if (gm < 1.9 || Math.min(sA, sB) < 2 || k > 0.62) {
        // enge Gasse: oft hält ein Bogen beide Häuser auseinander
        if (gm > 2.7 || !R(53).is(0.6)) return null;
        return { seed, key: 'gbogen' + id.join('|'), build: (g) => this.bogen(g, { F, gap, gy, a: best.a, b: best.b, len: deep, st, A, B }, R(54)) };
      }
      const
        over = gm < 4.6 && k < 0.26 && deep > 2.2 && A.t === 'house' && B.t === 'house';
      return {
        seed,
        key: 'gasse' + id.join('|'),
        build: (g) => {
          const y = Math.max(gy(0.2, zm), gy(gm - 0.2, zm), gy(gm / 2, zm));
          if (over) return this.bridge(g, F, zm, Math.min(2.6, deep - 0.4), gap, y, st, R, Math.min(sA, sB), 0);
          for (const [i, z] of (deep > 4 ? [lerp(best.a, best.b, 0.28), lerp(best.a, best.b, 0.72)] : [zm]).entries()) {
            const t = R(5, i),
              yy = y + 4.15 + t.r(-0.15, 0.25),
              a = F.p(0.02, yy, z + t.r(-0.3, 0.3)),
              b = F.p(gap(z) - 0.02, yy, z + t.r(-0.3, 0.3));
            (k < 0.44) !== (i === 1) ? laundry(g, a, b, t) : bunting(g, a, b, t);
          }
        },
      };
    }
    if (!top || top.b - top.a < 1.5) return null;
    // Straßenseite
    const P0 = (z) => F.p(gap(z) / 2, 0, z),
      s1 = this.street(P0(top.b)[0], P0(top.b)[2]),
      s0 = this.street(P0(top.a)[0], P0(top.a)[2]),
      sf0 = s1 && (!s0 || s1.d <= s0.d) ? 1 : s0 ? -1 : 0,
      ra = A.rot || 0,
      nah = gm < 2.75 && A.t !== 'barn' && B.t !== 'barn',
      // ohne Straße zählt die Schauseite des Hauses
      sf = sf0 || (nah ? (Math.sin(ra) * F.s + Math.cos(ra) * F.c >= -0.01 ? 1 : -1) : 0),
      zf = sf > 0 ? top.b - 0.22 : top.a + 0.22,
      len = top.b - top.a,
      slope = Math.max(...hs.map(Number)) - Math.min(...hs.map(Number));
    if (slope > 2.2) return null;
    const doors = [A, B].map((b) => W.M.get(b.id)?.out.door).filter(Boolean),
      dz = doors.map((d) => local({ x: F.x, z: F.z, rot: F.r }, d[0], d[2])).filter((d) => d[0] > -0.4 && d[0] < gm + 0.4 && d[1] > top.a - 1 && d[1] < top.b + 1);
    // zwischen eng stehenden Häusern spannt sich immer etwas
    const da = q.is(sf0 ? 0.92 : 0.55),
      eng = nah && (!da || !sf0);
    if (!da && !eng) return null;
    const narrow = gm < 2.3,
      both2 = Math.min(sA, sB) >= 2,
      kinds = sf
        ? narrow
          ? ['mauer', 'tor', 'mauer', ...(both2 && len > 2.4 ? ['bau', 'bau'] : []), 'gang', 'tor']
          : gm < 4
            ? ['mauer', 'tor', 'mauer', 'gang', ...(both2 && len > 2.4 ? ['bau', 'bau'] : []), 'zaun', 'schuppen']
            : ['mauer', 'mauer', 'zaun', 'zaun', 'tor', 'schuppen']
        : ['garten', 'garten', 'leine'];
    let kind = eng ? R(52).p(['torbogen', 'rebe', 'torbogen', ...(both2 && len > 2.2 ? ['bau', 'bau', 'bau'] : ['gang'])]) : q.p(kinds);
    if (dz.length && !eng && (kind === 'bau' || kind === 'schuppen' || kind === 'gang')) kind = 'mauer';
    const pave = sf && kind !== 'zaun' && kind !== 'schuppen' && (narrow || R(3).is(0.45));
    const L = { A, B, F, gap, gy, sf, zf, a: top.a, b: top.b, len, gm, st, R, dz, kind, pave };
    return {
      seed,
      key: kind + id.join('|') + top.a.toFixed(1) + top.b.toFixed(1) + sf + dz.map((d) => d.map((v) => v.toFixed(1))).join(),
      yard: { F, a: top.a, b: top.b, g0: gap(top.a), g1: gap(top.b), pave },
      build: (g) => this.fill(g, L),
    };
  }
  // Wandkarte quer durch die Lücke, folgt dem Boden, Außenseite zur Straße
  across(L, z) {
    const { F, gap, gy, sf } = L,
      d = gap(z),
      e = 0.12,
      x0 = sf < 0 ? d + e : -e,
      x1 = sf < 0 ? -e : d + e,
      len = d + 2 * e,
      y0 = gy(clamp(x0, 0, d), z),
      y1 = gy(clamp(x1, 0, d), z),
      s = Math.sign(x1 - x0);
    return { L: len, at: (u, v, o) => F.p(x0 + s * u, lerp(y0, y1, u / len) + v, z + (sf || 1) * o) };
  }
  fill(g, L) {
    const { F, gap, gy, sf, zf, gm, st, R, kind, dz, len } = L,
      q = R(10),
      m = this.across(L, zf),
      s = sf || 1,
      used = [],
      door = dz[0] && clamp(sf < 0 ? m.L - 0.12 - dz[0][0] : dz[0][0] + 0.12, 1, m.L - 1),
      gu = m.L < 2.6 ? m.L / 2 : (door ?? clamp(m.L * q.r(0.3, 0.7), 1, m.L - 1));
    let depth = 0.5;
    if (kind === 'mauer') this.wall(g, m, gu, st, q, q.r(1.7, 2.5));
    else if (kind === 'tor') this.gate(g, m, gu, st, q);
    else if (kind === 'zaun') this.fence(g, m, m.L < 2.6 ? 1.1 : 1.0, gu, st, q);
    else if (kind === 'gang' || kind === 'bau') {
      const d = Math.min(len - 0.3, q.r(1.7, 2.9)),
        z = zf - (s * d) / 2;
      this.bridge(g, F, z, d, gap, Math.max(gy(0.2, z), gy(gm - 0.2, z)), st, R, kind === 'bau' ? 2 : 1, s);
      depth = d + 0.4;
    } else if (kind === 'torbogen') this.torbogen(g, L, m, st, q);
    else if (kind === 'rebe') this.rebe(g, L, m, st, q);
    else if (kind === 'schuppen') {
      // Pultdach an einer der beiden Wände, davor Zaun
      const side = q.is(0.5),
        run = Math.min(gm - 0.3, 1.9, gm * 0.62),
        d = Math.min(len - 0.5, q.r(2, 3.8)),
        a = zf - s * 0.35,
        b = a - s * d,
        z0 = Math.min(a, b),
        z1 = Math.max(a, b),
        y = gy(side ? 0.3 : gm - 0.3, (a + b) / 2),
        M = side ? wallMap(F, 0, z1, 0, z0, y) : wallMap(F, gm, z0, gm, z1, y);
      lean(g, M, 0, d, 2.35, 1.72, run, { ...st, rk: 'schindel', rc: PAL.schindel[q.i(5)] }, q);
      for (const u of [0.1, d / 2, d - 0.1]) g.hx(M, u - 0.07, u + 0.07, -0.4, 1.82, run - 0.32, run - 0.18, vary(q, st.tc, 0.1));
      g.hx(M, 0, d, 1.72, 1.85, run - 0.32, run - 0.18, st.tc);
      for (const u of [0.03, d - 0.03]) P.boards(g, { at: (x, v, o) => M.at(u - (u > 1 ? 0 : -0.04) + o * 0.2, v, 0.02 + x) }, run - 0.25, -0.2, 1.7, [], st.wc, q);
      for (let i = 0; i < Math.floor(d / 0.8); i++) {
        const f = at(M, 0.45 + i * 0.8, 0.45);
        mini[q.p(['logs', 'logs', 'crate', 'sack', 'barrel'])](g, i === 0 && q.is(0.3) ? sfr(f, 0.9) : f, q);
      }
      used.push([side ? run / 2 : gm - run / 2, (a + b) / 2, Math.max(run, d) / 2 + 0.3]);
      this.fence(g, m, 1.1, clamp(side === sf > 0 ? run + (m.L - run) / 2 : (m.L - run) / 2, 0.8, m.L - 0.8), st, q);
    } else if (kind === 'garten' && q.is(0.6))
      for (const z of [L.a + 0.15, L.b - 0.15]) if (q.is(0.75)) this.fence(g, this.across(L, z), 0.9, null, st, q, 1);
    // Trittsteine durch das Tor nach hinten
    if (sf && gm > 1.6 && !L.pave && kind !== 'schuppen') {
      const x0 = sf < 0 ? m.L - 0.12 - gu : gu - 0.12;
      for (let z = 0.5; z < len - 0.4; z += q.r(0.55, 0.75)) {
        const Z = zf - s * z,
          x = lerp(x0, gap(Z) / 2, clamp(z / 4)) + q.r(-0.12, 0.12),
          p = F.p(x, 0, Z);
        if (z > depth || kind !== 'gang') {
          const c = vary(q, st.lt, 0.15),
            w = q.r(0.2, 0.3),
            y = this.W.T.h(p[0], p[2]) + 0.045,
            f = new Frame(p[0], y, p[2], F.r + q.r(-0.4, 0.4));
          g.hex8([f.p(-w, -0.2, -w * 0.8), f.p(w, -0.2, -w * 0.9), f.p(w * 0.9, -0.2, w), f.p(-w, -0.2, w * 0.8), f.p(-w, 0, -w * 0.8), f.p(w, 0, -w * 0.9), f.p(w * 0.9, 0, w), f.p(-w, 0, w * 0.8)], c);
          used.push([x, Z, 0.25]);
        }
      }
    }
    // Hinterm Tor: ein, zwei Dinge, nie voll
    const put = (rad, fn, tries = 14, wallish = 0) => {
      for (let i = 0; i < tries; i++) {
        const z = lerp(L.a + rad, L.b - rad, q()),
          d = gap(z),
          side = q.is(0.5),
          x = wallish ? (side ? wallish : d - wallish) : lerp(rad + 0.1, d - rad - 0.1, q());
        if (L.b - L.a < 2 * rad || d < (wallish ? wallish * 2 + 0.3 : 2 * rad + 0.2)) return;
        if (sf && Math.abs(z - zf) < depth + rad) continue;
        if (used.some((u) => hyp(u[0] - x, u[1] - z) < u[2] + rad)) continue;
        if (dz.some((e) => hyp(e[0] - x, e[1] - z) < 1.1 + rad)) continue;
        const p = F.p(x, 0, z);
        if (!this.free(p[0], p[2], 0)) continue;
        used.push([x, z, rad]);
        fn(new Frame(p[0], this.W.T.h(p[0], p[2]), p[2], F.r + (side ? Math.PI / 2 : -Math.PI / 2)), x, z, d);
        return true;
      }
    };
    const big = gm * len,
      menu = [
        () => gm > 2.4 && put(0.95, (f) => herbBed(g, f, 1.0, 1.7, q, st)),
        () => gm > 3 && put(1.05, (f) => courtTree(g, f, q.r(2.8, 4), q)),
        () => put(0.6, (f) => mini.logs(g, f, q), 10, 0.42),
        () => put(0.4, (f) => (mini.barrel(g, f, q), q.is(0.6) && mini.crate(g, f.sub(0.68, 0, 0), q)), 10, 0.42),
        () => gm > 3.4 && put(1.1, (f) => DECO.well(g, sfr(f, 0.78), q)),
        () => put(0.8, (f) => mini.bench(g, f, q), 10, 0.36),
        () => gm > 2.4 && put(0.7, (f) => mini.hay(g, sfr(f, 0.6), q)),
        () => gm > 1.7 && put(0.4, (f) => mini.bush(g, f, q), 10, 0.55),
      ],
      n = kind === 'leine' ? 1 : clamp(Math.round(big / 7), 1, 4),
      o = menu.map((f, i) => [R(20, i)() + (kind === 'garten' && i < 2 ? -0.5 : 0) + (kind === 'zaun' && !i ? -0.7 : 0), f]).sort((a, b) => a[0] - b[0]);
    for (let i = 0, k = 0; i < o.length && k < n; i++) if (o[i][1]()) k++;
    // zweites Beet, damit ein Garten wie einer aussieht
    if ((kind === 'zaun' || kind === 'garten') && gm > 3.2) put(0.95, (f) => herbBed(g, f, 1.0, 1.7, q, st));
    const t = R(30);
    if ((kind === 'leine' || t.is(0.3)) && gm > 2 && kind !== 'bau' && len > 1.6) {
      const z = lerp(zf, zf - s * len, t.r(0.55, 0.85)) || (L.a + L.b) / 2,
        zz = sf ? z : lerp(L.a, L.b, t.r(0.3, 0.7)),
        y = Math.max(gy(0.2, zz), gy(gap(zz) - 0.2, zz)) + 2.05;
      laundry(g, F.p(0.02, y, zz), F.p(gap(zz) - 0.02, y, zz), t);
    }
  }
  wall(g, m, u, st, r, h) {
    const door = m.L > 1.5,
      w = Math.min(1.05, m.L - 0.5),
      A = mkArch(w, r.p([0, 0, 0.2]) * w, 0),
      sp = 1.35,
      H = Math.max(h, sp + A.rise + 0.4),
      flat = r.is(0.4),
      // zum Bogen hin steigt die Mauer an
      top = (x) => (flat || m.L < 2.6 ? H : h - 0.25 + Math.max(0, H + 0.1 - h) * clamp(1.5 - Math.abs(x - u) / 0.9)),
      c = () => vary(r, st.lt, 0.15);
    courses(g, m, m.L, -0.5, H, st.sc, r, { ops: door ? [{ u, half: (v) => A.half(v - sp) }] : [], t: 0.34, keep: flat ? null : (x, v) => v <= top(x) + 0.12 });
    if (door) {
      A.ring(g, m, u, sp, 0.24, -0.4, 0.12, c);
      for (const s of [-1, 1])
        for (let v = 0; v < sp - 0.05; v += 0.34) g.hx(m, u + s * (w / 2 + 0.13) - 0.13, u + s * (w / 2 + 0.13) + 0.13, v, Math.min(sp, v + 0.33), -0.4, 0.12, c());
      // Türblatt, oft offen
      const F = at(m, u - w / 2 + 0.04, -0.2),
        E = F.sub(0, 0, 0, r.p([0, 0.9, 1.35])),
        n = 4;
      for (let i = 0; i < n; i++) {
        const a = (i * w) / n,
          x = a + w / n / 2 - w / 2;
        g.box(E, a + w / n / 2, 0.06, 0, w / n - 0.015, sp + A.rise * Math.sqrt(Math.max(0.05, 1 - (x / (w / 2)) ** 2)) - 0.1, 0.06, vary(r, st.pt, 0.14));
      }
      for (const v of [0.35, 1.2]) g.box(E, w / 2 - 0.05, v, 0, w - 0.12, 0.08, 0.09, IRON);
    }
    for (let x = 0; x < m.L - 0.05; x += 0.4) {
      const e = Math.min(m.L, x + 0.39),
        y = flat ? H : Math.ceil((Math.min(H, top((x + e) / 2) + 0.12) + 0.5) / ((H + 0.5) / Math.round((H + 0.5) / 0.27)) - 1.001) * ((H + 0.5) / Math.round((H + 0.5) / 0.27)) - 0.5;
      g.hq(m, x, e, x, e, y, y + 0.15, -0.46, 0.13, vary(r, st.rk === 'schindel' ? st.lt : st.rc, 0.18), 0, -0.02);
    }
    if (r.is(0.55)) creeper(g, m, r.is(0.5) ? 0.5 : m.L - 0.5, 0.7, (x) => (Math.abs(x - u) < w / 2 + 0.15 ? 0 : top(x)), r);
    if (r.is(0.35) && door) P.lantern(g, m, u + (u > m.L / 2 ? -1 : 1) * (w / 2 + 0.42), 1.55, r);
  }
  gate(g, m, u, st, r) {
    // Hoftor aus Brettern, Rest der Lücke gemauert oder mit Brettern zu
    const w = clamp(m.L - 0.5, 1, 2.3),
      c = clamp(u, w / 2 + 0.2, m.L - w / 2 - 0.2),
      h = r.r(1.75, 2.1),
      roofed = r.is(0.55),
      open = r.p([0, 0, 0.5, 1.2]);
    for (const s of [-1, 1]) g.hx(m, c + s * (w / 2 + 0.1) - 0.11, c + s * (w / 2 + 0.1) + 0.11, -0.4, h + (roofed ? 0.55 : 0.3), -0.2, 0.02, vary(r, st.tc, 0.1));
    for (const s of [-1, 1]) {
      const E = at(m, c + (s * w) / 2, -0.09).sub(0, 0, 0, s < 0 ? open : Math.PI - open),
        n = 4,
        k = w / 2 / n;
      for (let i = 0; i < n; i++) g.box(E, k * (i + 0.5), 0.07, 0, k - 0.014, h - 0.1 - (r.is(0.5) ? 0 : 0.05) + Math.sin(((i + 1) / n) * 1.4) * 0.14, 0.055, vary(r, st.pt, 0.16));
      for (const v of [0.35, h - 0.4]) g.box(E, w / 4, v, 0, w / 2 - 0.06, 0.1, 0.1, st.tc);
    }
    if (roofed) {
      g.hx(m, c - w / 2 - 0.3, c + w / 2 + 0.3, h + 0.35, h + 0.52, -0.18, 0, st.tc);
      const p = m.at(c, h + 0.5, -0.1),
        q = m.at(c, h + 0.5, 1),
        F = new Frame(p[0], p[1], p[2], Math.atan2(q[0] - p[0], q[2] - p[2]));
      roof(g, F, { L: w + 0.35, D: 0.26, y: 0, p: r.r(0.8, 1.2), ov: 0.36, ox: 0.16, kind: st.rk, col: st.rc, mat: 'holz', pc: st.wc, tc: st.tc, seed: r.i(1e5), winr: 0 });
    }
    for (const [a, b] of [
      [0, c - w / 2 - 0.2],
      [c + w / 2 + 0.2, m.L],
    ])
      if (b - a > 0.15) {
        const M = { at: (x, v, o) => m.at(a + x, v, o - 0.05) };
        courses(g, M, b - a, -0.5, h - 0.15, st.sc, r, { t: 0.3 });
        g.hx(M, 0, b - a, h - 0.15, h, -0.4, 0.1, vary(r, st.lt, 0.1));
      }
  }
  fence(g, m, h, u, st, r, kind = r.i(3)) {
    const c = r.is(0.35) ? PAL.plaster[3] : st.wc;
    for (let x = 0.06; x < m.L - 0.03; x += kind === 1 ? 0.7 : 0.17) {
      if (u !== null && Math.abs(x - u) < 0.55) continue;
      if (kind === 1) g.hx(m, x - 0.045, x + 0.045, -0.3, h + r() * 0.1, -0.09, 0, vary(r, st.wc, 0.2));
      else g.hq(m, x - 0.055, x + 0.055, x - (kind ? 0.05 : 0.01), x + (kind ? 0.05 : 0.01), 0.06, h * (0.95 + r() * 0.1), -0.045, 0, vary(r, c, 0.12));
    }
    for (const [a, b] of u === null
      ? [[0, m.L]]
      : [
          [0, u - 0.55],
          [u + 0.55, m.L],
        ])
      if (b - a > 0.1) {
        if (kind === 1) {
          // Flechtzaun
          for (let v = 0.12; v < h - 0.08; v += 0.12) for (let x = a; x < b - 0.05; x += 0.35) g.tube(m.at(x, v, -0.045 + 0.05 * (Math.round((x - a) / 0.35 + v * 8.3) % 2 ? 1 : -1)), m.at(Math.min(b, x + 0.35), v + r.r(-0.02, 0.02), -0.045 - 0.05 * (Math.round((x - a) / 0.35 + v * 8.3) % 2 ? 1 : -1)), 0.035, vary(r, PAL.wood[3], 0.25), 4);
        } else for (const v of [h * 0.28, h * 0.76]) g.hx(m, a, b, v, v + 0.07, -0.1, -0.04, vary(r, c, 0.1));
        for (const x of [a, b]) if (x > 0.05 && x < m.L - 0.05) g.hx(m, x - 0.06, x + 0.06, -0.3, h + 0.18, -0.12, 0.02, st.tc);
      }
    if (u !== null) {
      const E = at(m, u - 0.5, -0.05).sub(0, 0, 0, r.r(0.3, 1.2));
      for (let i = 0; i < 5; i++) g.box(E, 0.1 + i * 0.18, 0.1, 0, 0.1, h * 0.85, 0.04, vary(r, c, 0.12));
      for (const v of [0.3, 0.7]) g.box(E, 0.46, v, 0, 0.86, 0.06, 0.07, st.tc);
    }
  }
  // Hoher Torbogen mit Bretterflügeln, dahinter noch ein Schwibbogen
  torbogen(g, L, m, st, r) {
    const w = clamp(m.L - 0.75, 0.9, 2.1),
      u = m.L / 2,
      O = mkArch(w, 0, 0),
      sp = Math.max(1.35, 2.5 - O.rise),
      H = sp + O.rise + 0.62,
      c = () => vary(r, st.lt, 0.15),
      zi = r.is(0.55),
      auf = r.p([0.25, 1.1, 1.35]);
    courses(g, m, m.L, -0.5, H, st.sc, r, { t: 0.42, ops: [{ u, half: (v) => O.half(v - sp) }] });
    O.ring(g, m, u, sp, 0.26, -0.48, 0.13, c);
    for (const s of [-1, 1]) {
      for (let v = 0; v < sp - 0.05; v += 0.36) g.hx(m, u + s * (w / 2 + 0.13) - 0.14, u + s * (w / 2 + 0.13) + 0.14, v, Math.min(sp, v + 0.35), -0.48, 0.13, c());
      const E = at(m, u + (s * w) / 2, -0.24).sub(0, 0, 0, s < 0 ? auf : Math.PI - auf),
        n = 4,
        k = w / 2 / n;
      for (let i = 0; i < n; i++) {
        const x = w / 2 - k * (i + 0.5);
        g.box(E, k * (i + 0.5), 0.07, 0, k - 0.014, sp + O.rise * Math.sqrt(Math.max(0, 1 - (x / (w / 2)) ** 2)) - 0.16, 0.06, vary(r, st.pt, 0.15));
      }
      for (const v of [0.4, sp - 0.1]) g.box(E, w / 4, v, 0, w / 2 - 0.05, 0.09, 0.1, IRON);
    }
    if (zi)
      // kleines Satteldach auf der Mauer
      for (const e of [-1, 1]) {
        const M = { at: (a, v, o) => m.at(a, H + 0.08 + v * 0.6 + o * 0.8, -0.17 + e * (0.52 - v * 0.8 + o * 0.6)) };
        P.tiles(g, M, 0.66, () => [0, m.L], st.rk, st.rc, r);
      }
    else {
      g.hx(m, 0, m.L, H, H + 0.14, -0.52, 0.16, c());
      for (let x = 0.2, n = Math.max(2, Math.round((m.L - 0.4) / 0.85)), i = 0; i < n; i++) g.hx(m, x + ((m.L - 0.4) * i) / n + 0.08, x + ((m.L - 0.4) * (i + 0.6)) / n + 0.08, H + 0.14, H + 0.58, -0.42, 0.06, c());
    }
    P.lantern(g, m, u + (r.is(0.5) ? 1 : -1) * (w / 2 + 0.06), Math.min(sp + 0.35, 1.95), r);
    if (r.is(0.6)) creeper(g, m, r.is(0.5) ? 0.25 : m.L - 0.25, 0.45, (x) => (O.half(0.01) > Math.abs(x - u) - 0.2 ? 0 : H + 0.2), r);
  }
  // Holzbogen mit Reben und Laterne, zwei Joche tief
  rebe(g, L, m, st, r) {
    const h = r.r(2.5, 2.75),
      t = 1.5,
      c = () => vary(r, st.tc, 0.14),
      w = m.L;
    for (const o of [0, -t]) {
      const M = { ...m, at: (u, v, e) => m.at(u, v, e + o) };
      for (const u of [0.2, w - 0.2]) g.hx(M, u - 0.09, u + 0.09, -0.4, h, -0.18, 0, c());
      g.hx(M, 0, w, h, h + 0.2, -0.2, 0.03, c());
      // gebogene Kopfbänder
      for (const s of [0, 1])
        for (let i = 0; i < 4; i++) {
          const p = (k) => {
              const a = (k / 4) * 1.571,
                R = Math.min(0.85, w * 0.4);
              return [0.28 + R - Math.cos(a) * R, h - R + Math.sin(a) * R];
            },
            [a, b] = [p(i), p(i + 1)],
            x = (v) => (s ? w - v : v);
          g.beam(M, x(a[0]), a[1], x(b[0]), b[1], 0.13, -0.15, -0.03, c());
        }
    }
    for (let u = 0.12; u < w; u += 0.42) g.hx(m, u - 0.05, u + 0.05, h + 0.2, h + 0.32, -t - 0.45, 0.3, c());
    // Laub und Trauben
    const lb = r.p([[0.1, 0.24, 0.04], [0.16, 0.28, 0.05], [0.28, 0.2, 0.05]]),
      bl = r.is(0.6) ? r.p(P.FLOWERS) : [0.2, 0.06, 0.22];
    for (let i = 0, n = Math.round(w * 70); i < n; i++) {
      const p = m.at(r.r(0, w), h + r.r(0.22, 0.52), r.r(-t - 0.4, 0.3));
      g.leaf(p, r.r(0.2, 0.32), [0, 1, 0.2], vary(r, lb, 0.3));
    }
    for (let i = 0; i < w * 9; i++) {
      const u = r.r(0.1, w - 0.1),
        o = r.r(-0.1, 0.28);
      for (let k = 0; k < 4; k++) g.leaf(m.at(u + r.r(-0.05, 0.05), h + 0.12 - k * 0.09, o), 0.15, [0, 0.3, 0.7], k ? bl : vary(r, lb, 0.2), k ? 2 : 3);
    }
    for (const u of [0.2, w - 0.2]) creeper(g, m, u, 0.25, () => h, r);
    const p = m.at(w / 2, h - 0.5, -0.1),
      f = new Frame(p[0], p[1], p[2]);
    g.tube(m.at(w / 2, h, -0.1), p, 0.015, IRON, 3);
    g.box(f, 0, -0.24, 0, 0.17, 0.24, 0.17, hex(0xffc868), 1);
    g.box(f, 0, -0.28, 0, 0.21, 0.04, 0.21, IRON);
    g.cyl(f, 0, 0, 0, 0.16, 0.02, 0.12, 4, IRON, 0, false);
    g.out.lamps.push([p[0], p[2], 3.6, p[1] - 0.2]);
  }
  // Schwibbögen stützen zwei Häuser gegeneinander ab, darunter bleibt die Gasse frei
  bogen(g, { F, gap, gy, a, b, len, st, A, B }, r) {
    const hoch = Math.min(storeys(A), storeys(B)) > 1,
      c = () => vary(r, st.lt, 0.15);
    for (const z of len > 4.2 && r.is(0.6) ? [lerp(a, b, 0.24), lerp(a, b, 0.76)] : [lerp(a, b, r.r(0.35, 0.65))]) {
      const w = gap(z),
        y = Math.max(gy(0.2, z), gy(w - 0.2, z)),
        o = F.p(0, 0, z + 0.22),
        f = new Frame(o[0], y, o[2], F.r),
        m = wallMap(f, -0.1, 0, w + 0.1, 0),
        O = mkArch(w - 0.12, 0, w * 0.22);
      for (const sp of hoch && r.is(0.55) ? [2.35, 4.3] : [r.r(2.4, 2.75)]) {
        const top = sp + O.rise + 0.42;
        courses(g, m, m.L, sp - 0.3, top, st.sc, r, { t: 0.44, ops: [{ u: m.L / 2, half: (v) => O.half(v - sp) }] });
        O.ring(g, m, m.L / 2, sp, 0.22, -0.5, 0.06, c);
        for (const e of [0.1, m.L - 0.1]) for (let i = 0; i < 2; i++) g.hx(m, e - 0.16 + i * 0.03, e + 0.16 - i * 0.03, sp - 0.24 - i * 0.18, sp - 0.07 - i * 0.18, -0.46, 0.05, c());
        for (let x = 0; x < m.L - 0.05; x += 0.36) g.hq(m, x, Math.min(m.L, x + 0.35), x, Math.min(m.L, x + 0.35), top, top + 0.13, -0.56, 0.12, vary(r, st.rk === 'schindel' ? st.lt : st.rc, 0.16), 0, -0.02);
      }
      if (r.is(0.4)) P.lantern(g, m, m.L * (r.is(0.5) ? 0.12 : 0.88), 1.9, r);
      if (r.is(0.35)) creeper(g, m, m.L - 0.15, 0.4, () => 3.6, r);
    }
  }
  // Überbauter Durchgang zwischen zwei Häusern. n = 1 nur Dach, 2 mit Kammer
  bridge(g, F, z, d, gap, y, st, R, n, s) {
    const q = R(40),
      w = Math.min(gap(z - d / 2), gap(z + d / 2)),
      hB = n > 1 ? (s ? 2.7 : 3.15) : 2.75,
      C = new Frame(...F.p(w / 2, y, z), F.r),
      S = [wallMap(C, -w / 2 - 0.15, d / 2, w / 2 + 0.15, d / 2, 0), wallMap(C, w / 2 + 0.15, -d / 2, -w / 2 - 0.15, -d / 2, 0)],
      aw = clamp(w - 0.35, 1, 3.4),
      A = mkArch(aw, 0, aw > hB * 1.3 ? aw * 0.25 : aw * 0.06),
      sp = Math.max(0.6, hB - 0.4 - A.rise);
    for (const m of S) {
      if (s || q.is(0.6)) {
        courses(g, m, m.L, -0.6, hB, st.sc, q, { t: 0.36, ops: [{ u: m.L / 2, half: (v) => A.half(v - sp) }] });
        A.ring(g, m, m.L / 2, sp, 0.28, -0.42, 0.13, () => vary(q, st.lt, 0.15));
        for (const e of [-1, 1]) for (let v = 0; v < sp - 0.05; v += 0.36) g.hx(m, m.L / 2 + e * (aw / 2 + 0.1) - 0.1, m.L / 2 + e * (aw / 2 + 0.1) + 0.1, v, Math.min(sp, v + 0.35), -0.42, 0.13, vary(q, st.lt, 0.15));
      } else {
        g.hx(m, 0, m.L, hB - 0.24, hB, -0.26, 0.02, st.tc);
        for (const e of [0.2, m.L - 0.2]) g.beam(m, e, hB - 1, e < 1 ? 0.95 : m.L - 0.95, hB - 0.15, 0.15, -0.2, -0.04, st.tc);
      }
    }
    for (let x = -w / 2 + 0.3; x < w / 2; x += 0.6) g.box(C, x, hB - 0.12, 0, 0.13, 0.16, d - 0.3, vary(q, st.tc, 0.12));
    g.box(C, 0, hB + 0.02, 0, w, 0.06, d, st.wc);
    const o = { p: q.r(0.95, 1.35), ov: 0.36, ox: 0.02, kind: st.rk, col: st.rc, winr: 0, gw: false };
    if (n > 1)
      wing(g, C, {
        L: w + 0.2,
        D: d + 0.16,
        n: 1,
        fh: 2.0,
        y: hB + 0.06,
        st: { ...st, shut: q.is(0.5), box: q.is(0.6) },
        R: (...a) => R(41, ...a),
        ctx: { hit: () => false },
        mats: [q.p(['fach', 'fach', 'putz', 'holz'])],
        walls: [1, 0, 1, 0],
        bay: 1.35,
        dens: 0.95,
        ext: [0.12, 0.12],
        roof: o,
      });
    else roof(g, C, { ...o, L: w + 0.3, D: d / 2, y: hB, mat: 'holz', pc: st.wc, tc: st.tc, seed: q.i(1e5) });
    if (s) P.lantern(g, S[s > 0 ? 0 : 1], S[0].L / 2 + (aw / 2 + 0.02) * (q.is(0.5) ? 1 : -1), Math.min(sp + 0.2, 1.75), q);
  }
  // Blumen und Kräuter am Mauerfuß, Pfad von der Tür zur Straße
  edge(b) {
    let way = null;
    const W = this.W,
      door = W.M.get(b.id)?.out.door;
    if (door) {
      const s = this.street(door[0], door[2], 8);
      if (s && s.d > 0.1) {
        const pts = [];
        let ok = true;
        for (let i = 0; i <= 8; i++) {
          const t = i / 8,
            k = Math.sin(t * Math.PI) * 0.35 * ((b.seed % 3) - 1),
            x = lerp(door[0], s.x, t) + (s.z - door[2]) * 0.12 * k,
            z = lerp(door[2], s.z, t) - (s.x - door[0]) * 0.12 * k;
          pts.push({ x, z });
          if (W.T.h(x, z) < WL + 0.15 || (t < 0.99 && this.near.some((o) => (o === b ? imFluegel(o, x, z, 0) : FOOT[o.t] && o.t !== 'market' && inside(o, x, z, 0))))) ok = false;
        }
        if (ok) way = { pts, w: b.t === 'church' || b.t === 'keep' ? 1.9 : 1.15, cob: s.p.it.cob !== 0 };
      }
    }
    if (b.r || b.t === 'abbey' || b.t === 'inn' || b.t === 'smithy') return { way };
    const r0 = rng(b.seed, 61);
    if (!r0.is(0.72)) return { way };
    const [hw, hd] = half(b),
      f = new Frame(b.x, 0, b.z, b.rot || 0),
      S = [wallMap(f, -hw, hd, hw, hd), wallMap(f, hw, hd, hw, -hd), wallMap(f, hw, -hd, -hw, -hd), wallMap(f, -hw, -hd, -hw, hd)],
      spots = [];
    S.forEach((m, s) => {
      const r = rng(b.seed, 62, s);
      if (!r.is(0.6)) return;
      const u0 = r.r(0.2, m.L * 0.5),
        u1 = Math.min(m.L - 0.2, u0 + r.r(1.2, 3.4)),
        k = r.i(3),
        c = r.p(HERBS),
        fc = r.p(P.FLOWERS);
      for (let u = u0; u < u1; u += 0.34) {
        const p = m.at(u, 0, 0.3 + r() * 0.1),
          y = W.T.h(p[0], p[2]);
        if (door && hyp(p[0] - door[0], p[2] - door[2]) < 1.45) continue;
        if (y < WL + 0.3 || !this.free(p[0], p[2], 0.05, b)) continue;
        spots.push([p[0], y, p[2], k, c, fc, r.r(0.75, 1.25)]);
      }
    });
    if (spots.length < 3) return { way };
    return {
      way,
      seed: b.seed,
      key: spots.map((s) => s[0].toFixed(1) + s[1].toFixed(1) + s[2].toFixed(1)).join(),
      build: (g) => {
        const r = rng(b.seed, 63);
        for (const [x, y, z, k, c, fc, s] of spots) {
          g.puff([x, y + 0.14 * s, z], 0.2 * s, 10, c, 0.19);
          if (k < 2) for (let i = 0; i < 3; i++) g.leaf([x + r.r(-0.16, 0.16), y + (0.32 + r() * 0.16) * s, z + r.r(-0.16, 0.16)], 0.13, [0, 1, 0], r.is(0.8) ? fc : r.p(P.FLOWERS), 2);
          else if (r.is(0.35)) {
            // Stockrosen
            const h = r.r(0.9, 1.5);
            g.tube([x, y, z], [x, y + h, z], 0.015, P.LEAF, 3);
            for (let i = 0; i < 6; i++) g.leaf([x + r.r(-0.05, 0.05), y + h * (0.4 + i * 0.11), z + r.r(-0.05, 0.05)], 0.14, [0, 0.6, 0.6], fc, 2);
          }
          if (r.is(0.2)) rough(g, x + r.r(-0.2, 0.2), y, z + r.r(-0.2, 0.2), 0.2, PAL.stone[1], r, 0.5);
        }
      },
    };
  }
  // Boden: wird von World.masks() gerufen. line(c, punkte, breite, farbe), poly(c, ecken, farbe)
  paint(c1, c2, line, poly, dot) {
    for (const w of this.ways) {
      line(c1, w.pts, w.w + 0.7, 'rgb(45,0,0)');
      line(c1, w.pts, w.w, 'rgb(105,0,0)');
      if (w.cob) line(c2, w.pts, w.w + 0.4, 'rgb(255,0,0)');
    }
    for (const y of this.yards) {
      const q = [
        [-0.2, y.a - 0.3],
        [y.g0 + 0.2, y.a - 0.3],
        [y.g1 + 0.2, y.b + 0.3],
        [-0.2, y.b + 0.3],
      ].map(([x, z]) => {
        const p = y.F.p(x, 0, z);
        return { x: p[0], z: p[2] };
      });
      if (y.pave) {
        poly(c1, q, 'rgb(140,0,0)');
        poly(c2, q, 'rgb(255,0,0)');
      } else poly(c1, q, 'rgb(0,85,0)');
    }
    for (const m of this.M.values()) for (const [x, z, r] of m.out.lamps) dot(c1, x, z, r, '0,0,255');
  }
}
function segD(a, b, x, z) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1));
  return hyp(a[0] + dx * t - x, a[1] + dz * t - z);
}
