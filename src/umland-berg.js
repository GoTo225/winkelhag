// Bergwerk und Steinbruch. Beide formen das Gelände in ihrem Rechteck selbst: PRESS kennt dieselben Maße wie der Bauplan
import { G, Frame, M, rectSides, wallMap } from './geo.js';
import { hex, vary, rng, lerp, clamp, smooth, TAU, mixc, hyp, local, FOOT, LEICHT } from './util.js';
import { WL } from './shade.js';
import * as P from './parts.js';
import { PRESS, natur } from './harbor-ground.js';
import { FELD } from './site.js';
import { bar, holz, steinig, laterne, leiter, kran, rolle } from './harbor-parts.js';
import { mini } from './props.js';
import { pyramid, lean, rough } from './build2.js';
import { schild } from './umland-bruecke.js';
import { Spar, mauer, fels } from './umland-spar.js';
const { PAL, IRON, DARK } = P;
Object.assign(FOOT, { mine: 2, bruch: 2 });
Object.assign(LEICHT, { mine: 1, bruch: 1 });
export const MINE = ['Förderturm', 'Steinturm', 'Schachthaus'],
  BRUCH = ['Rund herum', 'Eine Ecke', 'Hohe Wand'];
export const mineForm = (it) => it.bf ?? rng(it.seed, 671).i(3),
  bruchForm = (it) => it.bf ?? rng(it.seed, 681).i(3);
const FRISCH = hex(0xc9a066),
  FELS = [hex(0x8f8b78), hex(0x9a9078), hex(0x7f8580), hex(0xa0937c)],
  STEINE = [hex(0xc2b190), hex(0xb7a98f), hex(0xb9a07c), hex(0xa9a69a), hex(0xc9a98a)],
  ERZ = [hex(0xc79a3c), hex(0x5a9486), hex(0x7d6a96), hex(0x9c5f48), hex(0x3f3f47)];
// ---------- Vorderseite ----------
// Am Hang nach unten, sonst zum Weg, sonst so, wie gezogen wurde. Gemerkt je Ding, damit Gelände und Bauplan gleich rechnen
const SEITE = new Map();
const vorn = (it) => it.vs ?? SEITE.get(it.id) ?? 0;
function seite(it, items) {
  const f = new Frame(it.x, 0, it.z, it.rot || 0),
    h = [[0, it.d / 2], [it.w / 2, 0], [0, -it.d / 2], [-it.w / 2, 0]].map(([x, z]) => ((p) => natur(p[0], p[2]))(f.p(x, 0, z))),
    ab = [0, 1, 2, 3].map((s) => h[(s + 2) % 4] - h[s]),
    st = ab.indexOf(Math.max(...ab));
  let s = 0;
  if (ab[st] > 1.3) s = st;
  else {
    let b = 7;
    for (const p of items)
      if (p.t === 'path' && p.pts?.length > 1)
        for (let i = 1; i < p.pts.length; i++)
          for (let k = 0; k <= 8; k++) {
            const [x, z] = local(it, lerp(p.pts[i - 1][0], p.pts[i][0], k / 8), lerp(p.pts[i - 1][1], p.pts[i][1], k / 8)),
              dx = Math.abs(x) - it.w / 2,
              dz = Math.abs(z) - it.d / 2,
              d = hyp(Math.max(0, dx), Math.max(0, dz));
            if (d < b - 0.01) (b = d), (s = dz > dx ? (z > 0 ? 0 : 2) : x > 0 ? 1 : 3);
          }
  }
  SEITE.set(it.id, s);
  return it.vs ?? s;
}
const rahmen = (it) => {
  const s = vorn(it),
    F = new Frame(it.x, 0, it.z, (it.rot || 0) + (s * Math.PI) / 2),
    [W, D] = s % 2 ? [it.d, it.w] : [it.w, it.d];
  let y = 0;
  for (const x of [-0.35, 0, 0.35]) y += ((p) => natur(p[0], p[2]))(F.p(x * W, 0, D / 2 - 0.4)) / 3;
  F.y = Math.max(y, WL + 0.35);
  return { F, W, D, y0: F.y };
};
const RAND = 2.6;
const kasten = (it) => {
  const r = hyp(it.w, it.d) / 2 + RAND;
  return [it.x - r, it.z - r, it.x + r, it.z + r];
};
const formen = (it, Y, Z, each, fn) => {
  const { F, W, D, y0 } = rahmen(it),
    b = { x: F.x, z: F.z, rot: F.r };
  each(kasten(it), (a, x, z) => {
    const [u, v] = local(b, x, z),
      e = hyp(Math.max(0, Math.abs(u) - W / 2), Math.max(0, Math.abs(v) - D / 2));
    if (e > RAND) return;
    Z[a] = lerp(fn(u, v, Y[a], y0), Y[a], smooth(0, RAND, e));
  });
};
// ---------- Bergwerk ----------
export function minePlan(it) {
  const q = rahmen(it),
    { W, D } = q,
    vor = clamp(D * 0.52, 3.6, 7), // ebener Vorplatz
    zF = D / 2 - vor, // Stirn des Stollens
    Hm = clamp(Math.min(W * 0.36, (D - vor) * 0.72), 2.5, 4.6) * rng(it.seed, 672).r(0.92, 1.12);
  return { ...q, vor, zF, Hm, sx: rng(it.seed, 673).is(0.5) ? 1 : -1 };
}
PRESS.mine = (it, Y, Z, each) => {
  const { W, D, zF, Hm } = minePlan(it),
    p = rng(it.seed, 674).r(0, 6);
  formen(it, Y, Z, each, (u, v, n, y0) => {
    const o = zF - 1.05 - v; // so weit hinter der Stirn
    if (o < 0) return y0;
    const e = smooth(-2.2, 1.9, W / 2 - Math.abs(u)) * smooth(-2.4, 1.7, v + D / 2), // läuft weich über den Rand hinaus
      h = Hm * (1 + 0.09 * Math.sin(u * 0.9 + p) + 0.07 * Math.sin(v * 1.1 + p * 2)) * smooth(-0.4, 1.5, o) * e;
    return Math.max(y0 + h, lerp(y0, n, smooth(0, 1.5, o)));
  });
};
PRESS.mine.box = kasten;
PRESS.mine.key = seite;
FELD.mine = (it, S) => {
  const { F, zF, y0 } = minePlan(it);
  return { f: new Frame(...F.p(0, 0, zF - 0.2), F.r), hw: 1.75, hd: 1.0, eave: 3, ridge: Math.max(S.ridge, 5), y0 };
};
// Fahrweg der Loren: aus dem Stollen, in einem Bogen zur Halde
function gleis({ W, zF, vor, sx }) {
  const zR = zF + Math.min(3.1, vor - 1.5),
    R = Math.min(1.7, zR - zF - 0.6),
    xE = sx * (W / 2 - 1.75),
    l = [];
  for (let z = zF - 1.5; z < zR - R; z += 0.35) l.push([0, z]);
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    l.push([sx * R * (1 - Math.cos(a)), zR - R + Math.sin(a) * R]);
  }
  for (let x = R + 0.35; x < Math.abs(xE); x += 0.35) l.push([sx * x, zR]);
  let s = 0;
  return l.map((p, i) => {
    s += i ? hyp(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0;
    return { x: p[0], z: p[1], s };
  });
}
const aufGleis = (l, s) => {
  s = clamp(s, 0, l.at(-1).s);
  let i = 0;
  while (i < l.length - 2 && l[i + 1].s < s) i++;
  const a = l[i],
    b = l[i + 1],
    t = (s - a.s) / (b.s - a.s || 1);
  return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), a: Math.atan2(b.x - a.x, b.z - a.z) };
};
function brocken(g, f, r, s, c) {
  fels(g, f.sub(0, 0, 0, r() * 6), r, s * 0.35, [s * r.r(0.85, 1.2), s * r.r(0.75, 1.15), s * r.r(0.85, 1.15)], 11, vary(r, c, 0.08), 0.55);
}
const kristall = (g, p, s, c, r) => {
  const f = new Frame(p[0], p[1], p[2], r() * 6),
    h = s * r.r(1.2, 2);
  g.cyl(f, 0, -s * 0.3, 0, s * 0.42, s * 0.36, h, 5, vary(r, c, 0.12));
  g.cyl(f, 0, h - s * 0.3, 0, s * 0.36, 0.01, s * 0.6, 5, vary(r, c.map((v) => v * 1.25), 0.1), 0, false);
};
// Halde: Brocken mit Erz darin
function halde(g, f, r, R, c, erz) {
  const n = Math.round(24 * R + 6);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      q = Math.sqrt((i + 0.5) / n),
      p = f.p(Math.sin(a) * R * q, (1 - q * q) * R * 0.58 - 0.08, Math.cos(a) * R * q),
      s = r.r(0.17, 0.3);
    fels(g, new Frame(p[0], p[1], p[2], r() * 6), r, s * 0.4, [s * r.r(0.9, 1.3), s, s * r.r(0.9, 1.2)], 7, vary(r, r.is(0.22) ? erz : c, 0.12));
  }
}
export function mine(it, ctx) {
  const g = new Spar(it.seed, ctx.lo),
    X = minePlan(it),
    { F, W, D, y0, vor, zF, Hm, sx } = X,
    R = (...a) => rng(it.seed, 675, ...a),
    fo = mineForm(it),
    r = R(1),
    fc = FELS[R(2).i(4)],
    sc = PAL.stone[R(3).i(5)],
    lt = mixc(sc, PAL.plaster[3], 0.3),
    tc = PAL.timber[R(4).i(5)],
    wc = PAL.wood[R(5).i(4)],
    erz = ERZ[R(6).i(5)],
    pt = PAL.paint[R(7).i(7)],
    rk = it.roof || R(8).p(['schindel', 'schindel', 'ziegel', 'schiefer']),
    rc = it.roof && it.rc ? PAL[rk][it.rc - 1] : PAL[rk][R(9).i(PAL[rk].length)],
    st = { rk, rc, tc },
    bo = (x, z) => ((p) => ctx.h(p[0], p[2]) - y0)(F.p(x, 0, z)),
    st1 = (x, z, a = 0) => F.sub(x, bo(x, z), z, a);
  // ---------- Fels um den Stollen ----------
  // unten große Brocken, nach oben kleiner und lockerer, die Reihen versetzt
  for (const e of [-1, 1])
    for (let j = 0, y = 0; y < Hm - 0.2; j++, y += r.r(0.6, 0.72)) {
      const u = y / Hm;
      for (let x = 1.75 + (j % 2) * 0.45; x < W / 2 + 0.5; x += r.r(0.8, 1.15)) {
        const h = Hm * smooth(-2.2, 1.9, W / 2 - x);
        if (y > h * 0.95 || (j > 1 && r.is(0.16 + u * 0.2))) continue;
        const s = lerp(1.0, 0.6, u) * r.r(0.78, 1.1),
          z = zF - 1.05 - 1.7 * Math.min(1, y / h) + r.r(-0.12, 0.2) + (j ? 0 : 0.15);
        brocken(g, F.sub(e * x, y - 0.18 + r.r(-0.12, 0.12), z), r, s, fc);
        if (j && r.is(0.22)) for (let k = 0; k < 7; k++) g.leaf(F.p(e * x + r.r(-0.4, 0.4), y + s * 0.8, z + r.r(-0.1, 0.4)), 0.24, [0, 1, 0], vary(r, hex(0x7d9440), 0.2));
      }
    }
  for (let i = 0; i < 4; i++) brocken(g, F.sub(lerp(-1.6, 1.6, i / 3), Hm * 0.86, zF - 2.0 + r() * 0.2), r, r.r(0.5, 0.75), fc);
  // Kristalle blitzen im Fels
  for (let i = 0; i < 5; i++) {
    const x = r.p([-1, 1]) * r.r(2, Math.min(W / 2 - 1, 3.6));
    kristall(g, F.p(x, r.r(0.3, 1.2), zF - 0.35), r.r(0.13, 0.2), erz, r);
  }
  // ---------- Mundloch ----------
  const w = 1.02,
    hT = 2.25,
    vo = 0.55; // so weit steht es vor
  const f = F.sub(0, 0, zF);
  g.box(f, 0, -0.05, -0.98, 2 * w + 0.7, hT + 0.75, 0.08, [0.004, 0.004, 0.006]);
  g.box(f, 0, -0.02, -0.2, 2 * w, 0.05, 1.5, fc.map((v) => v * 0.45));
  if (fo === 1) {
    const A = P.mkArch(2 * w),
      sp = hT - 0.35,
      m = wallMap(f, -1.75, vo, 1.75, vo, 0);
    mauer(g, m, 3.5, -0.4, 3.35, sc, r, { t: 0.55, row: 0.36, len: 0.66, op: [{ u: 1.75, v: sp, h: A.rise, w: 2 * w, half: (v) => A.half(v) }, { u: 1.75, v: -1, w: 2 * w, h: sp + 1 }] });
    A.ring(g, m, 1.75, sp, 0.36, -0.6, 0.14, () => P.stoneC(r, lt, 0.5));
    for (const e of [-1, 1]) {
      P.quoins(g, m, 1.75 + e * w, e, 0, sp, lt, r, { o0: -0.5, o1: 0.12, w: [0.3, 0.42], over: 0, h: 0.42 });
      P.pier(g, m, 1.75 + e * 1.5, 0.5, 2.5, lt, r, 0.5, -0.3);
      // Wangen
      mauer(g, { at: (u, v, o) => f.p(e * (1.75 + o), v, vo - 0.05 - u) }, 1.75, -0.4, 3.35, sc, r, { t: 0.3, row: 0.36, len: 0.66 });
      for (const [z, k] of [[-0.3, 0]]) g.box(f, e * (w + 0.12), k, z, 0.22, hT + 0.4, 1.4, sc.map((v) => v * 0.4));
    }
    steinig(g, () => {
      for (let i = 0; i < 5; i++) g.hx(m, -0.12 + i * 0.748, -0.12 + (i + 1) * 0.748 - 0.01, 3.35, 3.55, -1.9, 0.16, vary(r, lt, 0.1));
      g.hq(m, 0.7, 2.8, 1.45, 2.05, 3.55, 4.25, -0.5, 0.05, vary(r, lt, 0.08));
    });
    schild(g, m, 1.75, 3.6, 0.2, r, pt);
    werkzeug(g, { at: (u, v, o) => m.at(u, v, o + 0.03) }, 1.75, 3.0, 0.8, r);
  } else {
    // Türstöcke aus Rundholz, drei hintereinander
    holz(g, () => {
      for (let i = 0; i < 3; i++) {
        const z = vo - i * 0.62,
          c = () => vary(r, tc, 0.12);
        for (const e of [-1, 1]) g.tube(f.p(e * (w + 0.26), -0.3, z), f.p(e * (w + 0.06), hT + 0.05, z), 0.16, c(), 8);
        g.tube(f.p(-w - 0.5, hT + 0.16, z), f.p(w + 0.5, hT + 0.16, z), 0.17, c(), 8);
        if (!i) for (const e of [-1, 1]) bar(g, f.p(e * (w + 0.1), hT - 0.6, z), f.p(e * (w - 0.45), hT + 0.05, z), 0.13, 0.13, c());
      }
      // Bohlen an Wand und Decke
      for (const e of [-1, 1]) for (let y = 0; y < hT; y += 0.24) g.box(f, e * (w + 0.36), y, -0.22, 0.07, 0.225, 1.5, vary(r, wc, 0.18));
      for (let x = -w - 0.45; x < w + 0.4; x += 0.25) g.box(f, x + 0.12, hT + 0.3, -0.3, 0.235, 0.07, 1.75, vary(r, wc, 0.18));
    });
    if (fo === 0) {
      // Vordach
      P.gableRoof(g, f.sub(0, 0, -0.1, Math.PI / 2), { L: 1.9, D: w + 0.55, y: hT + 0.36, p: 0.85, ov: 0.3, ox: 0.3, kind: rk, col: rc, mat: 'holz', pc: wc, tc, seed: it.seed + 1, winr: 0 });
      schildbrett(g, f.sub(0, hT + 0.02, vo + 0.2), r, tc);
    } else {
      // Grasdach mit Steinen
      for (let i = 0; i < 9; i++) brocken(g, f.sub(lerp(-1.5, 1.5, i / 8), hT + 0.25, r.r(-0.9, 0.1)), r, r.r(0.32, 0.5), fc);
      for (let i = 0; i < 40; i++) g.leaf(f.p(r.r(-1.7, 1.7), hT + 0.55 + r() * 0.2, r.r(-1, 0.3)), 0.24, [0, 1, 0], vary(r, hex(0x7d9440), 0.2));
      schildbrett(g, f.sub(0, hT + 0.02, vo + 0.2), r, tc);
    }
  }
  for (const e of [-1, 1]) P.lantern(g, { at: (u, v, o) => f.p(e * (w + (fo === 1 ? 0.42 : 0.3)) + u, v, vo + 0.1 + o) }, 0, 1.75, r);
  // ---------- Förderturm auf dem Berg ----------
  const zB = (zF - 1.6 - D / 2) / 2 - 0.1,
    xT = -sx * clamp(W * 0.16, 0.6, 2.2) * (W > 8 ? 1 : 0.3),
    yB = bo(xT, zB),
    t = F.sub(xT, yB, zB);
  turm(g, t, it, X, { r, fo, sc, lt, tc, wc, st, pt, seed: it.seed, ctx });
  // ---------- Gleis und Loren ----------
  const G_ = gleis(X),
    L = G_.at(-1).s,
    p3 = (s, o, y) => ((q) => F.p(q.x + Math.cos(q.a) * o, y, q.z - Math.sin(q.a) * o))(aufGleis(G_, s));
  holz(g, () => {
    for (let s = 0.7; s < L; s += 0.42) bar(g, p3(s, -0.52, 0.04), p3(s, 0.52, 0.04), 0.17, 0.1, vary(r, wc, 0.18));
    // Prellbock
    bar(g, p3(L, -0.5, 0.42), p3(L, 0.5, 0.42), 0.2, 0.2, tc);
    for (const o of [-0.4, 0.4]) bar(g, p3(L, o, -0.1), p3(L, o, 0.5), 0.15, 0.15, tc);
  });
  for (let s = 0.4; s < L - 0.1; s += 0.35) for (const o of [-0.33, 0.33]) bar(g, p3(s, o, 0.12), p3(Math.min(L, s + 0.36), o, 0.12), 0.05, 0.08, IRON);
  const e = aufGleis(G_, L);
  halde(g, st1(e.x + sx * 0.35, clamp(e.z + 1.15, zF + 1, D / 2 - 0.55)), r, clamp(vor * 0.2, 0.75, 1.15), fc, erz);
  if (W > 9.5) halde(g, st1(e.x + sx * 0.5, e.z - 1.25), r, 0.75, fc, fc);
  loren(g, F, G_, L, it, erz, fc, W > 11 ? 2 : 1);
  // ---------- Vorplatz ----------
  const q = R(12),
    s2 = -sx,
    zM = zF + vor * 0.5;
  laterne(g, st1(s2 * 1.55, zF + 1.15), q, 2.3);
  // Grubenholz
  holz(g, () => {
    const a = st1(s2 * (W / 2 - 1.1), zF + 0.55 + vor * 0.12, 0.1);
    for (const [x, y] of [[-0.42, 0], [-0.14, 0], [0.14, 0], [0.42, 0], [-0.28, 1], [0, 1], [0.28, 1], [-0.14, 2]]) {
      const z = q.r(-0.1, 0.1);
      g.tube(a.p(x, 0.15 + y * 0.24, z - 0.85), a.p(x, 0.15 + y * 0.24, z + 0.85), 0.135, vary(q, PAL.wood[1], 0.15), 8);
    }
  });
  if (W > 8.2 && vor > 4.2) {
    // Zechenhaus mit Pultdach
    const w2 = clamp(W * 0.24, 1.9, 3),
      a = st1(s2 * (W / 2 - w2 / 2 - 0.35), D / 2 - 1.35, s2 * -0.0),
      m = rectSides(a, w2 / 2, 0.85, 0);
    for (const [k, b] of m.entries()) {
      mauer(g, b, b.L, -0.5, 0.3, sc, q, { t: 0.2, row: 0.3, len: 0.5 });
      P.boards(g, b, b.L, 0.3, k === 2 ? 2.35 : 1.95, k === 0 ? [{ u: w2 * 0.68, v: 0.3, w: 0.8, h: 1.55 }] : [], wc, q, k % 2 ? { lim: (u) => 1.92 + 0.46 * (k === 1 ? u : 1.7 - u) / 1.7 } : {});
      holz(g, () => {
        for (const u of [0.05, b.L - 0.05]) g.hx(b, u - 0.07, u + 0.07, 0.3, k === 2 ? 2.35 : 1.9, -0.05, 0.08, vary(q, tc, 0.1));
      });
    }
    P.win(g, m[0], w2 * 0.27, 0.9, 0.55, 0.6, q, { frame: tc, paint: pt, box: true });
    P.door(g, m[0], w2 * 0.68, q, { w: 0.76, h: 1.65, paint: pt, frame: tc, arch: false, v: 0.05 });
    lean(g, { at: (u, v, o) => a.p(-w2 / 2 - 0.22 + u, v, -1.0 + o) }, 0, w2 + 0.44, 2.65, 1.95, 2.2, st, q);
    werkzeug(g, m[s2 > 0 ? 3 : 1], 0.85, 1.2, 0.5, q);
  } else {
    mini.crate(g, st1(s2 * (W / 2 - 0.8), D / 2 - 0.8, 0.3), q);
    mini.barrel(g, st1(s2 * (W / 2 - 1.55), D / 2 - 0.7), q);
  }
  // Schubkarre und Kisten, wo Platz ist
  if (vor > 4.4) karre(g, st1(s2 * 1.7, zM + 0.9, q.r(-0.6, 0.6) + (s2 > 0 ? 2.4 : -2.4)), q, wc, erz);
  for (let i = 0; i < 4; i++) {
    const x = r.p([-1, 1]) * r.r(1.5, W / 2 - 1),
      z = -D / 2 + r.r(0.5, 1.2);
    r.is(0.5) ? mini.bush(g, st1(x, z), r) : brocken(g, st1(x, z), r, r.r(0.35, 0.6), fc);
  }
  // Büsche und Steine auf dem Hang
  for (let i = 0; i < 3 + W * 0.5; i++) {
    const x = r.r(-W / 2, W / 2),
      z = r.r(-D / 2, zF - 3);
    if (Math.abs(x - xT) < 1.9 && Math.abs(z - zB) < 1.9) continue;
    r.is(0.55) ? mini.bush(g, st1(x, z), r) : brocken(g, st1(x, z), r, r.r(0.25, 0.5), fc);
  }
  g.out.top = Math.max(g.out.top || 0, y0 + Hm + 7);
  return g;
}
// Schlägel und Eisen gekreuzt
function werkzeug(g, m, u, v, s, r) {
  for (const e of [-1, 1]) {
    holz(g, () => g.beam(m, u - e * 0.5 * s, v - 0.45 * s, u + e * 0.42 * s, v + 0.4 * s, 0.07 * s, 0.05, 0.1, vary(r, PAL.wood[0], 0.1)));
    g.beam(m, u + e * 0.42 * s - e * 0.17 * s, v + 0.4 * s + 0.17 * s, u + e * 0.42 * s + e * 0.17 * s, v + 0.4 * s - 0.17 * s, (e > 0 ? 0.17 : 0.1) * s, 0.03, 0.13, IRON);
  }
}
function schildbrett(g, f, r, tc) {
  const m = wallMap(f, -0.62, 0, 0.62, 0, -0.42);
  for (const x of [-0.5, 0.5]) g.tube(f.p(x, 0.12, 0), f.p(x, -0.02, 0), 0.012, IRON, 3);
  holz(g, () => g.hx(m, 0, 1.24, 0, 0.44, -0.03, 0.03, vary(r, tc, 0.1)));
  werkzeug(g, { at: (u, v, o) => m.at(u, v, o * 0.6) }, 0.62, 0.22, 0.38, r);
}
function radG(seed, RR, c, tc) {
  const h = new G(seed + 31),
    m = { at: (u, v, d) => [d, v, u] },
    q = rng(seed, 676);
  h.mk = M.wood;
  h.arc(m, 0, 0, RR - 0.13, RR - 0.02, 0, TAU, 18, -0.07, 0.07, () => vary(q, c, 0.12));
  h.mk = M.box;
  for (const d of [-0.09, 0.09]) h.arc(m, 0, 0, RR - 0.06, RR + 0.05, 0, TAU, 18, d - 0.025, d + 0.025, IRON);
  h.mk = M.wood;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    h.beam(m, 0, 0, Math.cos(a) * (RR - 0.1), Math.sin(a) * (RR - 0.1), 0.075, -0.045, 0.045, vary(q, tc, 0.1));
  }
  h.arc(m, 0, 0, 0.02, 0.15, 0, TAU, 8, -0.13, 0.13, IRON);
  return h;
}
// Laufzeit einer Schicht: 0 im Berg, 1 an der Halde. Räder und Loren teilen sie
const SCHICHT = 30;
const lauf = (t, seed) => {
  const u = ((t + (seed % 89)) % SCHICHT) / SCHICHT;
  return { u, s: smooth(0.12, 0.4, u) - smooth(0.62, 0.92, u), kipp: smooth(0.43, 0.48, u) - smooth(0.55, 0.61, u), voll: u < 0.5 };
};
function rad(g, p, a, h, seed, ge) {
  g.out.anim.push({
    k: 'teil',
    g: h,
    p,
    r: a,
    s: 1,
    f(me, t) {
      const l = lauf(t, seed);
      me.rotation.x = ge * (l.s * 16 + 0.12 * Math.sin(t * 0.8));
    },
  });
}
function turm(g, f, it, X, { r, fo, sc, lt, tc, wc, st, pt, ctx }) {
  const { D, zF } = X,
    pl = Math.min((D / 2 + zF - 1.6) / 2, 2.2), // Platz nach hinten und vorn
    q = rng(it.seed, 677),
    b = clamp(pl * 0.68, 0.8, 1.35),
    un = (x, z) => ((p) => ctx.h(p[0], p[2]) - f.y)(f.p(x, 0, z)),
    RR = clamp(b * 0.78, 0.7, 1.0),
    seil = (a, c) => g.tube(a, c, 0.022, hex(0x5a5148), 4);
  if (fo === 1) {
    // Turm aus Stein, oben offene Balkenstube mit den Rädern
    const B = b + 0.25,
      h = 3.1 + q() * 1.1,
      s = rectSides(f, B, B, 0),
      tief = Math.min(...[[-B, -B], [B, -B], [B, B], [-B, B]].map(([x, z]) => un(x, z))) - 0.6;
    s.forEach((m, i) => {
      mauer(g, m, m.L, tief, h, sc, r, { t: 0.32, row: 0.36, len: 0.66, seg: 1.5 });
      for (const [u, e] of [[0, 1], [m.L, -1]]) P.quoins(g, m, u, e, Math.max(tief, -0.4), h, lt, r, { o1: 0.13, w: [0.3, 0.48], h: 0.44 });
      if (i) P.win(g, m, m.L / 2, h * 0.5, 0.5, 0.9, r, { kind: 'arch', frame: lt });
      steinig(g, () => {
        for (let k = 0, n = Math.round(m.L / 0.7); k < n; k++) g.hx(m, (k * m.L) / n - (k ? 0 : 0.12), ((k + 1) * m.L) / n - (k < n - 1 ? 0.008 : -0.12), h - 0.05, h + 0.17, -0.3, 0.17, vary(r, lt, 0.1));
      });
    });
    P.door(g, s[0], s[0].L / 2, r, { w: 0.85, h: 1.9, paint: pt, frame: tc, stoneC: lt });
    const o = 2.05,
      F = f.sub(0, h + 0.17, 0);
    holz(g, () => {
      g.box(F, 0, -0.06, 0, 2 * B - 0.1, 0.1, 2 * B - 0.1, wc);
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          g.box(F, x * (B - 0.12), 0, z * (B - 0.12), 0.18, o, 0.18, vary(r, tc, 0.1));
          bar(g, F.p(x * (B - 0.12), o - 0.6, z * (B - 0.12)), F.p(x * (B - 0.65), o - 0.04, z * (B - 0.12)), 0.1, 0.12, vary(r, tc, 0.1));
        }
      for (const s of [-1, 1]) {
        g.box(F, 0, o - 0.02, s * (B - 0.12), 2 * B + 0.2, 0.17, 0.17, vary(r, tc, 0.1));
        g.box(F, s * (B - 0.12), o + 0.02, 0, 0.17, 0.16, 2 * B + 0.2, vary(r, tc, 0.1));
        for (const y of [0.35, 0.72]) g.box(F, s * (B - 0.12), y, 0, 0.07, 0.09, 2 * B - 0.3, vary(r, tc, 0.1));
      }
      bar(g, F.p(-B + 0.1, 1.02, 0), F.p(B - 0.1, 1.02, 0), 0.13, 0.13, tc);
    });
    pyramid(g, F, B + 0.42, o + 0.14, (B + 0.42) * q.r(1.1, 1.8), st, r);
    P.banner(g, F, 0, o + (B + 0.42) * 1.1, 0, pt, 1.9, 1.3);
    const h_ = radG(it.seed, Math.min(0.88, B - 0.25), wc, tc);
    for (const x of [-0.35, 0.35]) rad(g, F.p(x, 1.02, 0), f.r, h_, it.seed, x > 0 ? 1 : -1);
    for (const x of [-0.35, 0.35]) seil(F.p(x, 1.02, 0.6), F.p(x, -0.1, 0.55));
    g.out.top = f.y + h + 6;
    return;
  }
  const hh = 4.6 + q() * 0.9 + (fo === 2 ? 0.7 : 0),
    wo = 0.5; // halbe Breite oben
  if (fo === 2) {
    // Schachthaus um die Beine herum
    const L = 2 * b + 1.1,
      d = b + 0.15,
      h = 1.9,
      e = f.sub(0, 0, 0),
      tief = Math.min(...[[-L / 2, -d], [L / 2, -d], [L / 2, d], [-L / 2, d]].map(([x, z]) => un(x, z))) - 0.5;
    rectSides(e, L / 2, d, 0).forEach((m, i) => {
      mauer(g, m, m.L, tief, 0.45, sc, r, { t: 0.3, row: 0.32, len: 0.6 });
      P.boards(g, m, m.L, 0.45, h, [], wc, r);
      holz(g, () => {
        for (const u of [0.06, m.L / 2, m.L - 0.06]) if (i % 2 || u !== m.L / 2) g.hx(m, u - 0.08, u + 0.08, 0.4, h, -0.05, 0.09, vary(r, tc, 0.1));
      });
      if (i === 0) P.door(g, m, m.L * 0.32, r, { w: 0.9, h: 1.75, paint: pt, frame: tc, arch: false });
      P.win(g, m, m.L * (i ? 0.5 : 0.7), 0.85, 0.6, 0.7, r, { frame: tc, paint: pt, box: i === 0 });
    });
    P.gableRoof(g, e, { L, D: d, y: h, p: q.r(0.85, 1.15), ov: 0.38, ox: 0.36, kind: st.rk, col: st.rc, mat: 'holz', pc: wc, tc, seed: it.seed + 5, winr: 0 });
  }
  const y0 = fo === 2 ? 1.6 : 0;
  // Gerüst: vier Beine, hinten eine Strebe
  holz(g, () => {
    const c = () => vary(r, tc, 0.1),
      B = fo === 2 ? b * 0.62 : b,
      w = (y) => lerp(B, wo, y / hh);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const u = fo === 2 ? y0 : un(x * B, z * B) - 0.3;
        bar(g, f.p(x * B, u, z * B), f.p(x * wo, hh, z * wo * 0.7), 0.19, 0.19, c());
        if (!y0) steinig(g, () => rough(g, ...f.p(x * B, un(x * B, z * B), z * B), 0.42, sc, r));
      }
    const n = fo === 2 ? 1 : 2;
    for (let k = 0; k < n + 1; k++) {
      const a = lerp(fo === 2 ? 3.1 : 0.5, hh - 0.15, k / (n + 1)),
        d = lerp(fo === 2 ? 3.1 : 0.5, hh - 0.15, (k + 1) / (n + 1)),
        zz = 1 - (0.3 * d) / hh;
      for (const s of [-1, 1]) {
        bar(g, f.p(-w(d), d, s * w(d) * zz), f.p(w(d), d, s * w(d) * zz), 0.13, 0.15, c());
        bar(g, f.p(s * w(d), d, -w(d) * zz), f.p(s * w(d), d, w(d) * zz), 0.13, 0.15, c());
        bar(g, f.p(-w(a), a, s * w(a)), f.p(w(d), d, s * w(d) * zz), 0.09, 0.11, c());
        bar(g, f.p(s * w(a), a, w(a)), f.p(s * w(d), d, -w(d) * zz), 0.09, 0.11, c());
      }
    }
    // Lager und Bühne für das Rad
    for (const x of [-0.42, 0.42]) {
      bar(g, f.p(x, hh, -0.85), f.p(x, hh, 0.85), 0.17, 0.19, c());
      for (const z of [-0.4, 0.4]) bar(g, f.p(x, hh, z), f.p(x, hh + RR * 0.98, 0), 0.12, 0.12, c());
      for (const z of [-0.8, 0.8]) g.box(f, x, hh, z, 0.12, RR + 0.95, 0.12, c());
    }
    bar(g, f.p(-0.6, hh + RR, 0), f.p(0.6, hh + RR, 0), 0.12, 0.12, tc);
    // Schrägstrebe zum Berg
    for (const x of [-0.42, 0.42]) {
      const z = -Math.min(D / 2 + (X.zF - 1.6 - D / 2) / 2 - 0.5, 2.7);
      if (fo === 0) bar(g, f.p(x * 1.6, un(x, z) - 0.2, z), f.p(x, hh, -0.6), 0.17, 0.2, c());
    }
  });
  P.gableRoof(g, f.sub(0, 0, 0, Math.PI / 2), { L: 2.0, D: 0.6, y: hh + RR + 0.95, p: 1.05, ov: 0.32, ox: 0.25, kind: st.rk, col: st.rc, mat: 'holz', pc: wc, tc, seed: it.seed + 2, winr: 0 });
  P.banner(g, f, 0, hh + RR + 1.5, 0, pt, 1.7, 1.25);
  rad(g, f.p(0, hh + RR, 0), f.r, radG(it.seed, RR, wc, tc), it.seed, 1);
  seil(f.p(0, hh + RR, RR), f.p(0, y0 ? 2.2 : 0.75, RR * 0.9));
  if (fo === 0) {
    // Schacht mit Haspel
    const s = P.polyMap(f, 0.62, 0.62, 1, 0, 8);
    mauer(g, s, s.L, -0.7, 0.6, sc, r, { t: 0.24, row: 0.28, len: 0.45, both: true, seg: s.L / 8 });
    g.cyl(f, 0, 0.2, 0, 0.5, 0.5, 0.05, 8, DARK);
    seil(f.p(0, hh + RR + 0.05, -RR), f.p(0, 0.9, -Math.min(b + 0.9, 2.2)));
    const z = -Math.min(b + 0.9, 2.2),
      y = un(0, z);
    holz(g, () => {
      for (const x of [-0.5, 0.5]) {
        bar(g, f.p(x, y - 0.2, z - 0.28), f.p(x, 0.92, z), 0.1, 0.1, vary(r, tc, 0.1));
        bar(g, f.p(x, y - 0.2, z + 0.28), f.p(x, 0.92, z), 0.1, 0.1, vary(r, tc, 0.1));
      }
      g.tube(f.p(-0.55, 0.9, z), f.p(0.55, 0.9, z), 0.15, vary(r, wc, 0.1), 8);
    });
    // Leiter am Bein
    leiter(g, f.sub(b * 0.98, 2.4, 0, Math.PI / 2), 0, 2.4 - un(b, 0), r);
  }
  g.out.top = f.y + hh + 4.5;
}
function loreG(seed, c, erz, fc) {
  const h = new G(seed + 41),
    r = rng(seed, 678),
    f = new Frame();
  h.mk = M.wood;
  const v = (y, a, b) => [[-a, y, -b], [a, y, -b], [a, y, b], [-a, y, b]];
  for (const e of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const [y0, y1] = [0.34 + i * 0.19, 0.34 + (i + 1) * 0.19 - 0.012],
        w = (y) => 0.3 + (y - 0.34) * 0.22,
        l = (y) => 0.46 + (y - 0.34) * 0.26;
      h.hex8([[e * (w(y0) - 0.05), y0, -l(y0)], [e * w(y0), y0, -l(y0)], [e * w(y0), y0, l(y0)], [e * (w(y0) - 0.05), y0, l(y0)], [e * (w(y1) - 0.05), y1, -l(y1)], [e * w(y1), y1, -l(y1)], [e * w(y1), y1, l(y1)], [e * (w(y1) - 0.05), y1, l(y1)]], vary(r, c, 0.16));
      h.hex8([[-w(y0), y0, e * (l(y0) - 0.05)], [w(y0), y0, e * (l(y0) - 0.05)], [w(y0), y0, e * l(y0)], [-w(y0), y0, e * l(y0)], [-w(y1), y1, e * (l(y1) - 0.05)], [w(y1), y1, e * (l(y1) - 0.05)], [w(y1), y1, e * l(y1)], [-w(y1), y1, e * l(y1)]], vary(r, c, 0.16));
    }
  }
  h.hex8([...v(0.28, 0.3, 0.46), ...v(0.36, 0.3, 0.46)], c);
  h.mk = M.box;
  for (const z of [-0.3, 0.3])
    for (const e of [-1, 1]) {
      h.beam({ at: (a, b, o) => f.p(e * (0.31 + o), b, a) }, z, 0.3, z * 1.25, 0.93, 0.05, 0, 0.12, IRON);
      h.arc({ at: (u, w, d) => f.p(e * 0.33 + d, 0.17 + w, z + u) }, 0, 0, 0.02, 0.17, 0, TAU, 10, -0.03, 0.03, IRON);
    }
  for (const z of [-0.3, 0.3]) h.tube([-0.36, 0.17, z], [0.36, 0.17, z], 0.03, IRON, 5);
  const leer = h.n * 6;
  for (let i = 0; i < 12; i++) rough(h, r.r(-0.25, 0.25), 0.72 + r() * 0.1, r.r(-0.38, 0.38), r.r(0.18, 0.3), r.is(0.5) ? erz : fc, r, 0.9);
  return { h, leer };
}
function loren(g, F, l, L, it, erz, fc, n) {
  const { h, leer } = loreG(it.seed, PAL.wood[it.seed % 4], erz, fc);
  for (let i = 0; i < n; i++) {
    const p0 = F.p(l[0].x, 0.16, l[0].z);
    g.out.anim.push({
      k: 'teil',
      g: h,
      p: p0,
      r: F.r,
      s: 1,
      f(me, t, dt, e) {
        const a = lauf(t, it.seed),
          s = clamp(a.s * (L - 0.75) - i * 1.25, 0, L - 0.75),
          q = aufGleis(l, s),
          p = F.p(q.x, 0.16, q.z);
        me.visible = s > 0.12;
        me.position.set(e.x + p[0], e.y + p[1] + (i ? 0 : a.kipp * 0.16), e.z + p[2]);
        me.rotation.set(i ? 0 : a.kipp * 0.62, F.r + q.a, 0.012 * Math.sin(t * 11) * (Math.abs(a.s - 0.5) < 0.49 ? 1 : 0));
        me.geometry.setDrawRange(0, a.voll || i ? Infinity : leer);
      },
    });
  }
}
function karre(g, f, r, wc, erz) {
  holz(g, () => {
    for (const x of [-0.24, 0.24]) {
      bar(g, f.p(x * 0.5, 0.24, 0.62), f.p(x * 1.2, 0.5, -0.85), 0.055, 0.06, vary(r, wc, 0.1));
      g.box(f, x, 0, -0.25, 0.05, 0.36, 0.05, vary(r, wc, 0.1));
    }
    g.box(f, 0, 0.34, 0.02, 0.52, 0.05, 0.72, vary(r, wc, 0.12));
    for (const x of [-0.27, 0.27]) g.box(f, x, 0.36, 0.02, 0.04, 0.22, 0.74, vary(r, wc, 0.14));
    g.box(f, 0, 0.36, 0.38, 0.54, 0.26, 0.04, vary(r, wc, 0.14));
  });
  g.arc({ at: (u, v, o) => f.p(o, 0.22 + v, 0.66 + u) }, 0, 0, 0.03, 0.22, 0, TAU, 10, -0.03, 0.03, vary(r, wc, 0.1));
  for (let i = 0; i < 7; i++) rough(g, ...f.p(r.r(-0.16, 0.16), 0.46 + r() * 0.08, r.r(-0.24, 0.26)), 0.2, erz, r, 0.9);
}
// ---------- Steinbruch ----------
const STUFE = 1.2, // Höhe
  TRITT = 1.15, // Tiefe
  AUSSEN = 2.2; // Böschung außen
export function bruchPlan(it) {
  const q = rahmen(it),
    { W, D } = q,
    fo = bruchForm(it),
    sx = rng(it.seed, 682).is(0.5) ? 1 : -1,
    s = [true, fo === 0 || sx < 0, fo === 0 || sx > 0], // hinten, links, rechts
    m = Math.min(D, W * (fo === 0 ? 0.62 : 0.85)),
    n = clamp(Math.floor((m - AUSSEN - 3) / TRITT) + (fo === 2 ? 1 : 0), 2, fo === 2 ? 4 : 3);
  if (fo === 2) s[1] = s[2] = false;
  const t = (k) => AUSSEN + k * TRITT, // Abstand der Wand k vom Rand, 0 ist die oberste
    top = (k) => (n - k) * STUFE,
    kurz = (k) => 0.7 + (n - 1 - k) * 1.25, // so weit endet eine Stufe vor dem Rand
    // Strecke der Wand k: hinten entlang x, Seiten entlang z
    hin = (k) => [s[1] ? -W / 2 + t(k) : -W / 2 + kurz(k), s[2] ? W / 2 - t(k) : W / 2 - kurz(k)],
    zur = (k) => [-D / 2 + t(k), D / 2 - kurz(k) - 0.4];
  return { ...q, fo, s, n, t, top, hin, zur, sx };
}
PRESS.bruch = (it, Y, Z, each) => {
  const { W, D, s, n, t, top, hin, zur } = bruchPlan(it);
  formen(it, Y, Z, each, (u, v, na, y0) => {
    let h = 0,
      k = 0;
    const E = 0.62; // im Raster fällt der Boden schon hinter der Wand ab
    for (; k < n && !h; k++) {
      const [a, b] = hin(k),
        d = zur(k)[1],
        inn = t(k) - E;
      if ((v + D / 2 < inn && u > a - (s[1] ? 9 : -E) && u < b + (s[2] ? 9 : -E)) || (s[1] && u + W / 2 < inn && v < d - E) || (s[2] && W / 2 - u < inn && v < d - E)) h = top(k) - 0.12;
    }
    if (!h) return y0 - 0.02;
    // außen läuft die Böschung aus
    const e = Math.min(smooth(-2.4, 1.3, v + D / 2), smooth(-2.4, 1.3, W / 2 - Math.abs(u)));
    return Math.max(y0 + h * e, k === 1 ? Math.min(na, y0 + 9) : -99);
  });
};
PRESS.bruch.box = kasten;
PRESS.bruch.key = seite;
FELD.bruch = (it, S) => {
  const { F, W, D, y0 } = bruchPlan(it);
  return { f: new Frame(...F.p(-W * 0.1, 0, D * 0.12), F.r), hw: 1.6, hd: 1.2, eave: 2.6, ridge: Math.max(S.ridge, 4), y0 };
};
// Bank aus gewachsenem Fels: große Blöcke, unregelmäßig vor und zurück
function bank(g, m, L, h, tief, c, r, oben) {
  if (L < 0.4) return;
  steinig(g, () => {
    const R = 2;
    for (let j = 0; j < R; j++) {
      const v0 = j ? h * 0.46 : -0.3,
        v1 = j ? h : h * 0.46;
      let u = 0;
      while (u < L - 0.05) {
        let e = u + r.r(0.6, 2.1);
        if (L - e < 0.5) e = L;
        const o = r.r(-0.2, 0.2) + (j ? -0.06 : 0.1),
          k = r.r(-0.05, 0.05) + (j && oben ? r.p([0, 0.1, 0.24, -0.1]) : 0),
          c1 = vary(r, r.is(0.2) ? mixc(c, hex(0x8a7a62), 0.5) : c, 0.13),
          s = () => r.r(-0.05, 0.05),
          a = u + 0.012,
          b = e - 0.012,
          z = -tief;
        g.hex8([m.at(a, v0, z), m.at(b, v0, z), m.at(b, v0, o + s()), m.at(a, v0, o + s()), m.at(a, v1 + k, z), m.at(b, v1 + k, z), m.at(b, v1 + k + s() * 0.6, o + s()), m.at(a, v1 + k + s() * 0.6, o + s())], c1);
        // Bohrlöcher: hier wurde gespalten
        if (j && r.is(0.3)) for (let x = a + 0.14; x < b - 0.1; x += 0.2) g.hx(m, x - 0.025, x + 0.025, v1 - 0.3, v1 - 0.02, o + 0.02, o + 0.062, c.map((q) => q * 0.42));
        u = e;
      }
    }
  });
}
const quader = (g, f, r, c, l = 0.95, h = 0.5, d = 0.55, y = 0) =>
  steinig(g, () => {
    g.box(f, 0, y, 0, l, h, d, vary(r, c, 0.1));
  });
// Bodenfarbe: Vorplatz und Sohle sind festgetretene Erde, Berg und Böschung bleiben grün
export const bergMalen = {
  mine(it, { c1, poly }) {
    const { F, W, D, zF } = minePlan(it),
      q = (x, z) => ((p) => ({ x: p[0], z: p[2] }))(F.p(x, 0, z));
    for (const [m, g] of [[0.7, 60], [0.1, 150]]) poly(c1, [q(-W / 2 - m, zF - 1 - m), q(W / 2 + m, zF - 1 - m), q(W / 2 + m, D / 2 + m), q(-W / 2 - m, D / 2 + m)], `rgb(0,${g},0)`);
  },
  bruch(it, { c1, poly }) {
    const { F, W, D, s, t } = bruchPlan(it),
      q = (x, z) => ((p) => ({ x: p[0], z: p[2] }))(F.p(x, 0, z)),
      i = t(0) - 0.4;
    for (const [m, g] of [[0.6, 60], [0, 150]]) {
      const a = -W / 2 + (s[1] ? i : 0) - m,
        b = W / 2 - (s[2] ? i : 0) + m;
      poly(c1, [q(a, -D / 2 + i - m), q(b, -D / 2 + i - m), q(b, D / 2 + m), q(a, D / 2 + m)], `rgb(0,${g},0)`);
    }
  },
};
export function bruch(it, ctx) {
  const g = new Spar(it.seed, ctx.lo),
    X = bruchPlan(it),
    { F, W, D, y0, s, n, t, top, hin, zur, sx } = X,
    R = (...a) => rng(it.seed, 685, ...a),
    r = R(1),
    c = STEINE[R(2).i(5)],
    hell = mixc(c, PAL.plaster[3], 0.4),
    tc = PAL.timber[R(3).i(5)],
    wc = PAL.wood[R(4).i(4)],
    rk = it.roof || R(5).p(['schindel', 'schindel', 'stroh', 'ziegel']),
    rc = it.roof && it.rc ? PAL[rk][it.rc - 1] : PAL[rk][R(6).i(PAL[rk].length)],
    pt = PAL.paint[R(7).i(7)],
    bo = (x, z) => ((p) => ctx.h(p[0], p[2]) - y0)(F.p(x, 0, z)),
    st1 = (x, z, a = 0) => F.sub(x, bo(x, z), z, a);
  // ---------- Bänke ----------
  for (let k = 0; k < n; k++) {
    const [a, b] = hin(k),
      [c0, d] = zur(k),
      y = top(k) - STUFE,
      ti = k ? TRITT + 0.12 : 0.95,
      z = -D / 2 + t(k);
    bank(g, { at: (u, v, o) => F.p(a + u, y + v, z + o) }, b - a, STUFE, ti, c, r, !k);
    if (s[1]) bank(g, { at: (u, v, o) => F.p(-W / 2 + t(k) + o, y + v, d - u) }, d - c0 + (k ? 1 : 0.9), STUFE, ti, c, r, !k);
    if (s[2]) bank(g, { at: (u, v, o) => F.p(W / 2 - t(k) - o, y + v, c0 - (k ? 1 : 0.9) + u) }, d - c0 + (k ? 1 : 0.9), STUFE, ti, c, r, !k);
    // Brocken decken die Enden
    const en = [];
    if (s[1]) en.push([-W / 2 + t(k) - 0.55, d + 0.1]);
    else en.push([a - 0.1, z - 0.6]);
    if (s[2]) en.push([W / 2 - t(k) + 0.55, d + 0.1]);
    else en.push([b + 0.1, z - 0.6]);
    for (const [x, w] of en) {
      brocken(g, F.sub(x, y - 0.1, w), r, r.r(0.65, 0.85), c);
      if (r.is(0.6)) brocken(g, F.sub(x + r.r(-0.5, 0.5), y - 0.1, w + r.r(-0.3, 0.5)), r, r.r(0.3, 0.5), c);
    }
  }
  // Rand oben: lose Steine und Büsche
  for (let i = 0; i < 10 + W * 0.7; i++) {
    const sd = r.p([0, 0, s[1] ? 1 : 0, s[2] ? 2 : 0]),
      [a, b] = hin(0),
      x = sd === 0 ? lerp(a, b, r()) : (sd === 1 ? -1 : 1) * (W / 2 - r.r(0.5, 1.1)),
      z = sd === 0 ? -D / 2 + r.r(0.5, 1) : lerp(-D / 2 + 1, zur(0)[1] - 0.6, r());
    r.is(0.4) ? mini.bush(g, st1(x, z), r) : brocken(g, st1(x, z), r, r.r(0.28, 0.55), c);
  }
  // Böschung am Rand: wo sie steil ist, steht der helle Stein des Bruchs an
  for (const sd of [0, 1, 2]) {
    if (sd && !s[sd]) continue;
    const l = sd ? D : W;
    for (let u = -l / 2 - 0.6; u < l / 2 + 0.6; u += r.r(1.0, 1.5))
      for (const a of [-1.5, -0.4]) {
        const o = a + r.r(-0.3, 0.3),
          [x, z] = sd ? [(sd === 1 ? -1 : 1) * (W / 2 - o), u] : [u, -D / 2 + o],
          st = Math.max(Math.abs(bo(x + 0.5, z) - bo(x - 0.5, z)), Math.abs(bo(x, z + 0.5) - bo(x, z - 0.5)));
        if (st < 0.8 || r.is(0.15)) continue;
        const k = r.r(0.55, 0.85) * Math.min(1.35, 0.6 + st * 0.35);
        fels(g, F.sub(x, bo(x, z) - k * Math.min(0.75, 0.3 + st * 0.2), z, r() * 6), r, k * 0.25, [k * r.r(0.95, 1.3), k * r.r(0.8, 1.2), k * r.r(0.85, 1.1)], 11, vary(r, c, 0.09), 0.22);
      }
  }
  // ---------- Kran ----------
  const xi = (e) => (s[e < 0 ? 1 : 2] ? W / 2 - t(n - 1) : W / 2 - 0.6), // freie Breite je Seite
    zi = -D / 2 + t(n - 1),
    bodenW = xi(-1) + xi(1),
    bodenT = D / 2 - zi,
    big = clamp(Math.min(bodenW, bodenT) * 0.15, 0.6, 0.95),
    kx = sx > 0 ? -xi(-1) + 1.55 * big + 0.35 : xi(1) - 1.55 * big - 0.35,
    kz = zi + 1.6 * big + 0.3;
  kran(g, st1(kx, kz, sx > 0 ? 1.42 : -0.12 + 0.02), it.seed, { big, last: hell, pic: ctx.pic });
  // ---------- Werkplatz ----------
  const q = R(8),
    frei = (x, z, m) => x > -xi(-1) + m && x < xi(1) - m && z > zi + m && z < D / 2 - m * 0.6 && hyp(x - kx, z - kz) > 1.6 * big + m,
    st = [],
    platz = (m, wo) => {
      for (let i = 0; i < 40; i++) {
        const x = wo ? wo[0] + q.r(-0.4, 0.4) * i * 0.15 : lerp(-xi(-1), xi(1), q()),
          z = wo ? wo[1] + q.r(-0.4, 0.4) * i * 0.15 : lerp(zi, D / 2, q());
        if (!frei(x, z, m) || st.some((o) => hyp(o[0] - x, o[1] - z) < o[2] + m)) continue;
        st.push([x, z, m]);
        return [x, z];
      }
      return null;
    };
  // Schutzdach der Steinmetze an der offenen Seite
  const hx = sx > 0 ? xi(1) - 1.15 : -xi(-1) + 1.15,
    h = bodenW > 5.2 && bodenT > 4.2 && platz(1.05, [hx, D / 2 - 1.35]);
  if (h) {
    const a = st1(h[0], h[1], q.r(-0.1, 0.1)),
      w = 1.05,
      d = 0.85;
    holz(g, () => {
      for (const x of [-w, w]) {
        g.box(a, x, -0.2, d, 0.13, 2.0, 0.13, vary(q, tc, 0.1));
        g.box(a, x, -0.2, -d, 0.13, 2.65, 0.13, vary(q, tc, 0.1));
        bar(g, a.p(x, 1.2, -d), a.p(x, 1.86, d - 0.4), 0.08, 0.09, vary(q, tc, 0.1));
      }
      g.box(a, 0, 1.74, d, 2 * w + 0.3, 0.12, 0.12, tc);
      g.box(a, 0, 2.38, -d, 2 * w + 0.3, 0.12, 0.12, tc);
    });
    lean(g, { at: (u, v, o) => a.p(-w - 0.25 + u, v, -d - 0.2 + o) }, 0, 2 * w + 0.5, 2.68, 1.8, 2 * d + 0.5, { rk: rk === 'stroh' ? 'schindel' : rk, rc: rk === 'stroh' ? PAL.schindel[1] : rc, tc }, q);
    werkstueck(g, a.sub(0, 0, 0.1), q, hell, tc, R(9).i(4));
    P.lantern(g, { at: (u, v, o) => a.p(w + u, v, d + 0.05 + o) }, 0, 1.5, q);
  }
  // behauene Quader gestapelt
  for (let i = 0, N = clamp(Math.round((bodenW * bodenT) / 11), 1, 4); i < N; i++) {
    const p = platz(0.85);
    if (!p) continue;
    const a = st1(p[0], p[1], q.r(-0.5, 0.5));
    holz(g, () => {
      for (const x of [-0.35, 0.35]) g.box(a, x, -0.02, 0, 0.13, 0.12, 1.15, vary(q, tc, 0.1));
    });
    const k = q.i(3);
    for (const z of [-0.3, 0.3]) quader(g, a.sub(0, 0.1, z, q.r(-0.04, 0.04)), q, hell, 1.05, 0.46, 0.54);
    if (k) quader(g, a.sub(0, 0.57, q.r(-0.15, 0.15), q.r(-0.1, 0.1)), q, hell, 0.98, 0.44, 0.56);
    if (k === 2) rolle(g, a.sub(0, 1.01, 0), q, 0.2);
  }
  // halb gelöster Block mit Keilen
  {
    const p = platz(0.8);
    if (p) {
      const a = st1(p[0], p[1], q() * 6);
      brocken(g, a, q, 0.75, c);
      for (let i = 0; i < 5; i++) g.box(a, -0.4 + i * 0.2, 0.72, 0.05, 0.05, 0.24, 0.1, IRON);
      g.tube(a.p(0.75, 0.02, 0.2), a.p(0.42, 0.85, 0.12), 0.025, PAL.wood[0], 5);
      g.box(a, 0.4, 0.82, 0.12, 0.13, 0.13, 0.28, IRON);
    }
  }
  const ka = bodenW * bodenT > 26 && platz(1.15);
  if (ka) wagen(g, st1(ka[0], ka[1], q.r(-0.6, 0.6)), q, wc, tc, hell);
  for (let i = 0; i < 3 + bodenW; i++) {
    const p = platz(0.25);
    if (p) rough(g, ...st1(p[0], p[1]).p(0, 0, 0), q.r(0.15, 0.36), c, q, 0.9);
  }
  // Leitern an den Stufen
  for (let k = n - 1; k >= 0; k--) {
    const [a, b] = hin(k),
      x = lerp(a + 0.7, b - 0.7, R(10, k).r(0.35, 0.75)),
      f = F.sub(x, top(k), -D / 2 + t(k) + 0.16);
    leiter(g, f, 0.5, STUFE, r);
  }
  // Fahne und Laterne oben an der Kante
  const e = F.sub(sx * W * 0.22, top(0) - 0.05, -D / 2 + t(0) - 0.5);
  P.banner(g, e, 0, 0, 0, pt, 2.6, 1.35);
  laterne(g, st1(sx > 0 ? -xi(-1) + 0.5 : xi(1) - 0.5, D / 2 - 0.6), r, 2.3);
  g.out.top = Math.max(g.out.top || 0, y0 + top(0) + 3);
  return g;
}
// Zweirädriger Wagen mit einem Block darauf
function wagen(g, f, r, wc, tc, c) {
  const y = 0.52;
  holz(g, () => {
    for (let i = 0; i < 5; i++) g.box(f, -0.4 + i * 0.2, y, 0, 0.185, 0.07, 1.7, vary(r, wc, 0.15));
    for (const x of [-0.36, 0.36]) {
      bar(g, f.p(x, y - 0.05, -0.85), f.p(x * 0.8, y - 0.28, 2.0), 0.09, 0.1, vary(r, tc, 0.1));
      for (const z of [-0.75, 0, 0.75]) g.box(f, x * 1.3, y, z, 0.06, 0.32, 0.06, vary(r, tc, 0.1));
    }
    g.tube(f.p(-0.6, 0.42, 0), f.p(0.6, 0.42, 0), 0.05, tc, 6);
    for (const x of [-0.6, 0.6]) {
      const m = { at: (u, v, o) => f.p(x + o, 0.42 + v, u) };
      g.arc(m, 0, 0, 0.35, 0.45, 0, TAU, 14, -0.04, 0.04, () => vary(r, wc, 0.12));
      g.arc(m, 0, 0, 0.02, 0.1, 0, TAU, 8, -0.07, 0.07, tc);
      for (let i = 0; i < 4; i++) g.beam(m, Math.cos(i * 0.785) * -0.37, Math.sin(i * 0.785) * -0.37, Math.cos(i * 0.785) * 0.37, Math.sin(i * 0.785) * 0.37, 0.05, -0.025, 0.025, vary(r, tc, 0.1));
    }
  });
  quader(g, f.sub(0, y + 0.07, -0.1, 0.05), r, c, 0.66, 0.5, 1.1);
}
// Was gerade behauen wird: Säule, Figur, Mühlstein oder Fenstermaßwerk
function werkstueck(g, f, r, c, tc, art) {
  holz(g, () => {
    g.box(f, 0, 0, 0, 0.95, 0.3, 0.7, vary(r, tc, 0.1));
  });
  const S = f.sub(0, 0.3, 0);
  steinig(g, () => {
    const k = () => vary(r, c, 0.06);
    if (art === 0) {
      g.box(S, 0, 0, 0, 0.5, 0.12, 0.5, k());
      g.cyl(S, 0, 0.12, 0, 0.21, 0.18, 0.75, 10, k());
      g.cyl(S, 0, 0.87, 0, 0.18, 0.28, 0.17, 10, k());
      g.box(S, 0, 1.04, 0, 0.54, 0.1, 0.54, k());
    } else if (art === 1) {
      // kleine Figur mit Umhang
      g.box(S, 0, 0, 0, 0.42, 0.14, 0.42, k());
      g.cyl(S, 0, 0.14, 0, 0.2, 0.12, 0.62, 9, k());
      g.sphere(S.p(0, 0.76, 0), 0.17, 0.12, 0.12, k(), 0, 8, 5);
      g.sphere(S.p(0, 0.95, 0.01), 0.1, 0.12, 0.1, k(), 0, 8, 6);
      g.tube(S.p(0.2, 0.14, 0.08), S.p(0.2, 1.12, 0.08), 0.022, k(), 5);
    } else if (art === 2) {
      g.arc({ at: (u, v, o) => S.p(u, 0.55 + v, o) }, 0, 0, 0.11, 0.55, 0, TAU, 16, -0.1, 0.1, k);
    } else {
      const m = wallMap(S, -0.5, 0, 0.5, 0, 0),
        A = P.mkArch(0.72, 0.3);
      A.ring(g, m, 0.5, 0.4, 0.14, -0.1, 0.1, k);
      for (const u of [0.07, 0.5, 0.93]) g.hx(m, u - 0.065, u + 0.065, 0, u === 0.5 ? 0.62 : 0.4, -0.09, 0.09, k());
      g.arc(m, 0.5, 0.75, 0.07, 0.15, 0, TAU, 10, -0.07, 0.07, k);
      g.hx(m, 0, 1, -0.02, 0.08, -0.1, 0.1, k());
    }
  });
  for (let i = 0; i < 6; i++) rough(g, ...f.p(r.r(-0.9, 0.9), 0, r.r(0.4, 0.8)), 0.12, c, r, 0.7);
}
