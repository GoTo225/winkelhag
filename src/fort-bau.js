// Stadtmauer: Baupläne der einzelnen Teile. ctx.lo = leichte Fassung beim Ziehen, das Mauerwerk ist dann gemalt.
import { G, Frame, K, M, rectSides, boxMap, roundMap } from './geo.js';
import { hex, vary, mixc, rng, lerp, clamp, hyp, TAU } from './util.js';
import * as P from './parts.js';
import { mini } from './props.js';
import { WL } from './shade.js';
import { lean, rough } from './build2.js';
import { laeufe } from './fort-verbund.js';
import { pforte } from './fort-anbau.js';
import { gliedern, felder, extra, weg, turmtuer, turmtuerY, schale, gangwand } from './fort-innen.js';
import { einrichten } from './fort-kram.js';
const { PAL, IRON, GOLD } = P;
const PI = Math.PI,
  HELL = hex(0xf1e6c8);
// Farben und Zustand eines Teils. Alle Teile einer Mauer teilen Stein, Dach und Zinnenform
export function kit(it, ctx) {
  const g = new G(it.seed),
    s = rng(it.sd, 3),
    r = rng(it.seed, 5),
    sc = PAL.stone[it.sc ? it.sc - 1 : s.i(5)],
    rk = it.rk || s.p(['ziegel', 'ziegel', 'ziegel', 'schiefer', 'schindel']),
    rn = s.i(5),
    pn = s.i(7),
    own = r.is(0.16) && !it.rk, // hier und da deckt einer anders
    k = own ? r.p(['ziegel', 'schindel', 'schiefer']) : rk;
  // Teil einer Festung: steht auf einer Terrasse, das Fundament reicht tiefer
  if (it.gm !== undefined) {
    ctx.h0 = ctx.h;
    ctx.h = () => it.gm;
  }
  g.fm = { rs: s.i(5), rp: 0, sd: it.sd };
  return {
    it,
    g,
    r,
    lo: ctx.lo,
    ctx,
    z: it.st === 'ziegel',
    art: it.art,
    low: it.low,
    st: it.st,
    sc,
    lt: mixc(sc, PAL.plaster[3], it.art === 'hoch' ? 0.42 : 0.28),
    bc: PAL.brick[s.i(4)],
    form: it.zf ? it.zf - 1 : it.art === 'back' ? 4 : it.art === 'hoch' ? 0 : s.i(4),
    rk: k,
    rc: PAL[k][it.rc && !own ? it.rc - 1 : (rn + (own ? 1 : 0)) % 5],
    tc: PAL.timber[s.i(5)],
    pc: PAL.plaster[r.i(8)],
    pt: PAL.paint[it.fa ? it.fa - 1 : pn],
    pt2: PAL.paint[(pn + 3) % 7],
    R: (...a) => rng(it.seed, ...a),
  };
}
// Mauerwerk auf einer Fläche. thru: Steine reichen durch die ganze Dicke
export function mw(Q, m, L, v0, v1, op, r, { thru = 0, row = 0.3, len = 0.56, brick = Q.z } = {}) {
  const { g } = Q;
  if (v1 - v0 < 0.05 || L < 0.05) return;
  if (Q.lo) {
    g.same = 1;
    P.plaster(g, m, L, v0, v1, op, brick ? Q.bc : Q.sc, r, m.round ? 0.9 : 9, thru || 0.25, Q.sc, 0, brick ? M.verband : M.bruch);
    g.same = 0;
    return;
  }
  if (brick && !m.round) {
    P.mauer(g, m, L, v0, v1, op, Q.sc, r, { st: 3, bc: Q.bc });
    if (thru) P.mauer(g, { at: (u, v, o) => m.at(u, v, -thru - o) }, L, v0, v1, op, Q.sc, r, { st: 3, bc: Q.bc });
    return;
  }
  P.stone(g, m, L, v0, v1, op, brick ? mixc(Q.bc, Q.sc, 0.15) : Q.sc, r, {
    ...(thru ? { both: true, t: thru } : { t: 0.26 }),
    row: brick ? 0.16 : row,
    len: brick ? 0.34 : len,
    seg: m.round ? 0.8 : 9,
    tint: brick ? 0.4 : 1,
  });
}
// Zinnenkranz auf einer Fläche, out = Außenkante, t = Dicke der Brüstung
export function zinnen(Q, m, L, v, r, { out = 0.12, t = 0.34, h = 1.5, w = 0.92, gap = 0.6, low = 0.55, kon = true, slit = true, form = Q.form } = {}) {
  if (Q.art === 'bast' && !Q.low) return brustwehr(Q, m, L, v, r, out);
  if (Q.art === 'hoch' && kon) {
    pechnasen(Q, m, L, v, r);
    out += 0.42;
    t += 0.12;
    kon = slit = false;
  }
  const alt = Q.art === 'alt';
  const { g, lo } = Q,
    n = Math.max(1, Math.round((L + gap * 0.4) / (w + gap))),
    s = L / n,
    sc = Q.z ? mixc(Q.bc, Q.sc, 0.15) : Q.sc,
    c = () => P.stoneC(r, sc, 0.8),
    lt = () => vary(r, Q.lt, 0.12),
    mk = g.mk;
  w = Math.min(w, s * 0.64);
  g.mk = M.stone;
  if (kon && !lo)
    for (let i = 0, k = Math.max(2, Math.round(L / 0.62)); i < k; i++) {
      const u = ((i + 0.5) * L) / k;
      g.hq(m, u - 0.1, u + 0.1, u - 0.12, u + 0.12, v - 0.42, v - 0.14, -0.05, out * 0.55, lt(), 0, out + 0.02);
    }
  const N = m.round ? Math.max(6, Math.round(L / 0.95)) : Math.max(1, Math.round(L / (lo ? 3 : 1.25)));
  for (let i = 0; i < N; i++) {
    const a = (i * L) / N + 0.006,
      b = ((i + 1) * L) / N - 0.006;
    g.hx(m, a, b, v - 0.15, v + 0.03, -t, out + 0.05, lt());
    if (!alt || r.is(0.8)) g.hx(m, a, b, v + 0.03, v + low * (alt ? r.r(0.45, 1) : 1), -t, out + r() * 0.02, c());
  }
  for (let i = 0; i < n; i++) {
    const a = i * s + (s - w) / 2,
      b = a + w,
      y = v + h + r.r(-0.03, 0.03);
    if (alt && r.is(0.45)) {
      // verfallen: halber Stumpf oder Lücke
      if (r.is(0.6)) g.hx(m, a + r.r(0, 0.2), b - r.r(0, 0.2), v + low * 0.6, v + low + r.r(0.1, 0.5), -t + 0.02, out, c());
      continue;
    }
    if (lo) g.hx(m, a, b, v + low, y, -t + 0.02, out, c());
    else if (!slit || i % 2 === 0) {
      const q = lerp(v + low, y, r.r(0.42, 0.58));
      g.hx(m, a, b, v + low, q, -t + 0.02, out + r() * 0.02, c());
      g.hx(m, a + 0.01, b - 0.01, q, y, -t + 0.03, out - 0.01, c());
    } else {
      // mit Schießscharte
      const u = (a + b) / 2;
      for (const [p, q] of [[a, u - 0.06], [u + 0.06, b]]) g.hx(m, p, q, v + low, y - 0.25, -t + 0.02, out + r() * 0.02, c());
      g.hx(m, a, b, y - 0.25, y, -t + 0.02, out, c());
    }
    if (form === 4) {
      // Staffelzinne
      g.hx(m, a + w * 0.2, b - w * 0.2, y - 0.01, y + 0.24, -t + 0.02, out, c());
      g.hx(m, a + w * 0.36, b - w * 0.36, y + 0.23, y + 0.46, -t + 0.02, out, c());
      if (!lo) for (const [p, q, e] of [[a - 0.03, a + w * 0.22, 0], [b - w * 0.22, b + 0.03, 0], [a + w * 0.18, a + w * 0.38, 0.24], [b - w * 0.38, b - w * 0.18, 0.24], [a + w * 0.33, b - w * 0.33, 0.46]]) g.hx(m, p, q, y + e, y + e + 0.055, -t - 0.02, out + 0.04, lt());
    } else P.merlon(g, m, a, w, y, -t + 0.02, out - 0.01, lt(), form);
  }
  g.mk = mk;
}
// Maschikulis: kleine Bögen auf Kragsteinen tragen die Brüstung
function pechnasen(Q, m, L, v, r) {
  const { g, lo } = Q,
    n = Math.max(1, Math.round(L / 0.98)),
    s = L / n,
    R = s / 2 - 0.13,
    lt = () => vary(r, Q.lt, 0.12);
  als(g, M.stone, () => {
    for (let i = 0; i <= n; i++) {
      if (m.round && i === n) continue;
      const u = clamp(i * s, 0.12, L - 0.12);
      if (lo) g.hq(m, u - 0.12, u + 0.12, u - 0.13, u + 0.13, v - 1, v - 0.4, -0.05, 0.12, lt(), 0, 0.5);
      else for (let k = 0; k < 3; k++) g.hq(m, u - 0.125, u + 0.125, u - 0.13, u + 0.13, v - 1.12 + k * 0.24, v - 0.885 + k * 0.24, -0.05, 0.05 + k * 0.17, lt(), 0, 0.17 + k * 0.17);
    }
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * s;
      if (lo) g.hx(m, u - s / 2, u + s / 2, v - 0.3, v - 0.12, 0.1, 0.52, lt());
      else {
        g.arc(m, u, v - 0.44, R, R + 0.15, 0, PI, 5, 0.3, 0.54, lt);
        for (const e of [-1, 1]) g.hx(m, e < 0 ? u - s / 2 : u + R * 0.6, e < 0 ? u - R * 0.6 : u + s / 2, v - 0.44 + R * 0.75, v - 0.13, 0.3, 0.52, lt());
      }
    }
  });
}
// Dicke Brustwehr mit Grassoden und Scharten für Geschütze
function brustwehr(Q, m, L, v, r, out) {
  const { g, lo } = Q,
    n = Math.max(1, Math.round(L / 3.3)),
    s = L / n,
    seg = m.round ? Math.max(2, Math.round(s / 0.9)) : 1;
  als(g, M.stone, () => {
    const k = Math.max(m.round ? 10 : 1, Math.round(L / (lo ? 1.6 : 0.8)));
    for (let i = 0; i < k; i++) {
      // Kordon: runder Wulst
      const a = (i * L) / k + 0.005,
        b = ((i + 1) * L) / k - 0.005;
      g.hq(m, a, b, a, b, v - 0.2, v - 0.1, -0.1, out, vary(r, Q.lt, 0.1), 0, out + 0.1);
      g.hq(m, a, b, a, b, v - 0.1, v, -0.1, out + 0.1, vary(r, Q.lt, 0.1), 0, out);
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < seg; j++) {
        const a = i * s + 0.36 + ((s - 0.72) * j) / seg,
          b = i * s + 0.36 + ((s - 0.72) * (j + 1)) / seg;
        g.hx(m, a, b, v, v + 0.86, -0.78, 0.04, P.stoneC(r, Q.z ? mixc(Q.bc, Q.sc, 0.2) : Q.sc, 0.7));
        g.hq(m, a - 0.02, b + 0.02, a, b, v + 0.86, v + 1.04, -0.82, 0.08, vary(r, SODE, 0.2), -0.7, -0.05);
        if (!lo) for (let q = 0; q < 5; q++) g.leaf(m.at(r.r(a, b), v + 1.08, r.r(-0.7, -0.05)), r.r(0.1, 0.18), [0, 1, 0], vary(r, SODE, 0.3), K.leaf);
      }
    for (let i = 0; i < n; i++) g.hx(m, i * s - 0.37, i * s + 0.37, v - 0.05, v + 0.3, -0.78, 0.04, vary(r, Q.lt, 0.1));
  });
}
const SODE = hex(0x6d8a3c);
// Geschütz auf Rädern, Mündung nach +z
export function kanone(g, f, r) {
  const c = vary(r, PAL.timber[r.i(3)], 0.12),
    b = r.is(0.5) ? hex(0x7a5c2c) : hex(0x3a3b3e);
  als(g, 0, () => {
    g.tube(f.p(0, 0.62, -0.75), f.p(0, 0.74, 0.3), 0.15, b, 9);
    g.tube(f.p(0, 0.74, 0.3), f.p(0, 0.82, 0.95), 0.115, b, 9);
    g.tube(f.p(0, 0.81, 0.86), f.p(0, 0.825, 0.97), 0.15, b, 9);
    g.sphere(f.p(0, 0.6, -0.88), 0.07, 0.07, 0.07, b, 0, 6, 4);
  });
  als(g, M.wood, () => {
    for (const s of [-1, 1]) {
      const w = { at: (u, v, o) => f.p(s * (0.34 + o), 0.42 + v, u) };
      g.arc(w, 0, 0, 0.33, 0.42, 0, TAU, 10, -0.04, 0.04, () => vary(r, c, 0.12));
      for (let i = 0; i < 4; i++) g.beam(w, -Math.cos(i * 0.785) * 0.34, -Math.sin(i * 0.785) * 0.34, Math.cos(i * 0.785) * 0.34, Math.sin(i * 0.785) * 0.34, 0.06, -0.025, 0.025, c);
      g.beam(w, -1.25, -0.36, 0.25, 0.14, 0.17, -0.2, -0.1, c);
    }
    g.tube(f.p(-0.44, 0.42, 0), f.p(0.44, 0.42, 0), 0.05, c, 6);
  });
  als(g, 0, () => {
    for (const [x, y] of [[0, 0], [0.2, 0], [0.1, 0.17]]) g.sphere(f.p(0.75 + x, 0.09 + y, -0.5), 0.1, 0.1, 0.1, IRON, 0, 7, 5);
  });
}
// Satteldach auf einem Rahmen, beim Ziehen nur glatte Streifen
function dach(Q, f, o, r) {
  const { g } = Q;
  if (!Q.lo) return P.gableRoof(g, f, { ov: 0.35, ox: 0.2, kind: Q.rk, col: Q.rc, tc: Q.tc, seed: r.i(1e5), winr: 0, mat: 'putz', pc: Q.pc, ...o });
  const ov = o.ov ?? 0.35,
    W = o.D + ov,
    H = o.p * W,
    X = o.L / 2 + (o.ox ?? 0.2),
    y = o.y - o.p * ov,
    hip = o.hip ? (o.hip === 1 ? 0.85 : 0.4) * W : 0,
    n = Math.max(2, Math.round(hyp(W, H) / 0.5)),
    m = boxMap(f);
  g.qk = M.tile;
  for (const s of [1, -1])
    for (let i = 0; i < n; i++) {
      const a = i / n,
        b = (i + 1) / n,
        e = hip * a,
        h = hip * b,
        c = vary(r, Q.rc, 0.12);
      g.quad(m.at(-s * (X - e), y + a * H, s * W * (1 - a)), m.at(s * (X - e), y + a * H, s * W * (1 - a)), m.at(s * (X - h), y + b * H, s * W * (1 - b)), m.at(-s * (X - h), y + b * H, s * W * (1 - b)), c);
      if (hip) g.quad(m.at(s * (X - e), y + a * H, s * W * (1 - a)), m.at(s * (X - e), y + a * H, -s * W * (1 - a)), m.at(s * (X - h), y + b * H, -s * W * (1 - b)), m.at(s * (X - h), y + b * H, s * W * (1 - b)), c);
    }
  g.qk = 0;
  if (!hip) for (const s of [1, -1]) g.quad(m.at(s * (X - 0.1), y, -W), m.at(s * (X - 0.1), y, W), m.at(s * (X - 0.1), y + H, 0.01), m.at(s * (X - 0.1), y + H, -0.01), Q.pc);
}
function kegel(Q, f, y, R, H, r, o = {}) {
  const { g } = Q;
  if (!Q.lo) return P.coneRoof(g, f, y, R, H, Q.rk, Q.rc, r, o);
  const n = Math.max(3, Math.round(H / 0.8));
  g.mk = M.tile;
  for (let i = 0; i < n; i++) g.cyl(f, 0, y + (i * H) / n, 0, R * (1 - i / n), Math.max(0.02, R * (1 - (i + 1) / n)), H / n, o.poly || 12, vary(r, Q.rc, 0.12), 0, false);
  g.mk = M.box;
  if (o.flag) P.banner(g, f, 0, y + H - 0.1, 0, o.flag);
}
// Mit Holz oder Stein als Werkstoff arbeiten
export const als = (g, mk, f) => {
  const o = g.mk;
  g.mk = mk;
  f();
  g.mk = o;
};
// Fackel im Eisenkorb
export function fackel(g, m, u, v) {
  g.tube(m.at(u, v, 0), m.at(u, v + 0.42, 0.3), 0.035, PAL.timber[1], 5);
  g.tube(m.at(u, v + 0.18, 0), m.at(u, v + 0.18, 0.16), 0.02, IRON, 4);
  const p = m.at(u, v + 0.5, 0.34);
  g.sphere(p, 0.085, 0.13, 0.085, hex(0xffa838), K.glow, 6, 5);
  g.out.lamps.push([p[0], p[2], 3.8, p[1]]);
}
const licht = (g, p, R = 3.5) => {
  g.box(new Frame(...p), 0, 0, 0, 0.17, 0.22, 0.17, hex(0xffc868), K.glow);
  g.out.lamps.push([p[0], p[2], R, p[1]]);
};
const sims = (Q, m, v, r) =>
  als(Q.g, M.stone, () => {
    const n = Math.max(6, Math.round(m.L / 0.7));
    for (let i = 0; i < n; i++) Q.g.hx(m, (i * m.L) / n + 0.005, ((i + 1) * m.L) / n - 0.005, v, v + 0.19, -0.1, 0.15, vary(r, Q.lt, 0.12));
  });
// ---------- Mauerstück ----------
export function fortw(it, ctx) {
  const Q = kit(it, ctx),
    { g, lo } = Q,
    [A] = it.pts,
    { L, dx, dz, nx, nz, runs, arches, gr } = laeufe(it, ctx.h),
    th = it.th,
    D = 2 * th,
    // u entlang, v Höhe über Null, o nach außen ab der Außenseite
    roh = (u, v, o) => [A[0] + dx * u + nx * (th + o), v, A[1] + dz * u + nz * (th + o)],
    // Bastionsmauer: die Außenseite läuft nach unten schräg heraus
    m = { L, at: it.art === 'bast' && !it.low ? (u, v, o) => roh(u, v, o > -D * 0.4 ? o + 0.17 * clamp((runs.find((q) => u <= q.b + 1e-3) || runs.at(-1))?.y - v || 0, 0, 7) : o) : roh },
    inn = { L, at: (u, v, o) => roh(u, v, -D - o) };
  if (it.st === 'palisade') return palisade(Q, it, m, L, gr);
  g.out.obst = [];
  g.out.dam = 1; // auch Boote kommen hier nicht durch
  for (let u = th * 0.8; u <= L - th * 0.7; u += 0.6) {
    const p = m.at(u, 0, -th);
    g.out.obst.push([p[0], p[2], th + 0.4]);
  }
  g.out.lauf = []; // Wehrgang für die Wachen
  g.out.bau = { hw: th + (it.low || it.h < 3 || it.inn === 'glatt' ? 0 : 0.6), H: it.h };
  const inner = it.low || it.h < 3 ? 'glatt' : it.inn,
    P0 = inner === 'bogen' ? 0.62 : inner === 'holz' ? 0.55 : 0,
    w0 = -D - P0;
  runs.forEach((R, k) => {
    const l = R.b - R.a,
      r = Q.R(k, 1),
      M0 = { L: l, at: (u, v, o) => m.at(R.a + u, v, o) },
      I0 = { L: l, at: (u, v, o) => inn.at(R.a + u, v, o) },
      y = R.y,
      f0 = R.lo - 0.8,
      ops = arches
        .filter((o) => o.u > R.a && o.u < R.b)
        .map((o) => {
          const top = Math.min(y - 0.9, WL + 1.1 + o.w * 0.62),
            v = Math.min(WL - 1.4, f0);
          return { u: o.u - R.a, w: o.w, v, h: top - v, arch: true, top };
        }),
      v0 = ops.length ? Math.min(f0, WL - 1.3) : f0,
      fu = Math.min(R.lo + 1.15, y - 1);
    // Körper: unten große Blöcke, oben kleinere
    if (lo) mw(Q, M0, l, v0, y, ops, r, { thru: D });
    else {
      const hq = it.art === 'hoch';
      mw(Q, M0, l, v0, fu, ops, r, { thru: D, row: hq ? 0.46 : 0.36, len: hq ? 1.05 : 0.8, brick: false });
      mw(Q, M0, l, fu, y, ops, Q.R(k, 2), { thru: D, row: hq ? 0.42 : 0.3, len: hq ? 0.88 : 0.56 });
    }
    als(g, M.stone, () => {
      if (it.art === 'hoch' && !it.low && !ops.length) {
        // schräger Fuß, unten weit vor
        const e = R.lo + 1.7;
        for (let k = 0, h = (e - f0) / 5; k < 5; k++)
          for (let u = 0; u < l - 0.02; ) {
            const w = u + (lo ? 4 : r.r(0.8, 1.3)),
              x = l - w < 0.4 ? l : w,
              o = (j) => 0.05 + 0.62 * (1 - j / 5);
            g.hq(M0, u + 0.008, x - 0.008, u + 0.008, x - 0.008, f0 + k * h + 0.006, f0 + (k + 1) * h - 0.006, -0.05, o(k), P.stoneC(r, Q.sc, 0.7), 0, o(k + 1));
            u = x;
          }
      }
      // Sockel mit schräger Kante
      else if (!ops.length && it.gm === undefined)
        for (let u = 0; u < l - 0.02; ) {
          const e = u + (lo ? 4 : r.r(0.7, 1.3)),
            x = l - e < 0.4 ? l : e;
          g.hx(M0, u + 0.008, x - 0.008, f0, fu - 0.25, -0.05, 0.17, P.stoneC(r, Q.sc, 0.8));
          g.hq(M0, u + 0.008, x - 0.008, u + 0.008, x - 0.008, fu - 0.25, fu - 0.02, -0.05, 0.17, vary(r, Q.lt, 0.12), 0, 0.04);
          u = x;
        }
      // Laufsteg
      const n = Math.max(1, Math.round(l / (lo ? 3 : 0.62)));
      for (let i = 0; i < n; i++) g.hx(M0, (i * l) / n + 0.006, ((i + 1) * l) / n - 0.006, y - 0.16, y + r() * 0.025, -D - 0.06, -0.3, vary(r, Q.lt, 0.14));
    });
    for (const o of ops) wasserbogen(Q, M0, o, D, r);
    if (inner === 'holz')
      als(g, M.wood, () => {
        for (let i = 0, n = Math.max(2, Math.round(l / 1.15)); i <= n; i++) {
          const u = clamp((i * l) / n, 0.1, l - 0.1);
          g.hx(M0, u - 0.07, u + 0.07, y - 0.3, y - 0.15, w0 - 0.08, -D + 0.25, vary(r, Q.tc, 0.12));
          if (!lo) g.tube(M0.at(u, y - 1.05, -D - 0.01), M0.at(u, y - 0.26, w0 + 0.02), 0.055, vary(r, Q.tc, 0.12), 4);
        }
        for (let i = 0, q = lo ? 1 : 3; i < q; i++) g.hx(M0, 0, l, y - 0.15, y - 0.08 + r() * 0.02, w0 + (P0 * i) / q, w0 + (P0 * (i + 1)) / q - 0.015, vary(r, PAL.wood[r.i(3)], 0.15));
      });
    else if (inner === 'bogen') bogengang(Q, I0, l, y, R.lo - 0.7, P0, r);
    else if (!lo)
      als(g, M.stone, () => {
        for (let i = 0, n = Math.max(2, Math.round(l / 0.75)); i < n; i++) {
          const u = ((i + 0.5) * l) / n;
          g.hx(I0, u - 0.1, u + 0.1, y - 0.4, y - 0.16, -0.05, 0.1, vary(r, Q.lt, 0.12));
        }
      });
    // Krone
    Q.br = [...(it.br || []), ...(ctx.verbund || []).map((v) => v.u)].map((u) => u - R.a).filter((u) => u > 0.7 && u < l - 0.7).sort((a, b) => a - b);
    const md = l < 1.2 || it.low ? 'offen' : it.dk;
    if (it.low) zinnen(Q, M0, l, y, r, { h: 0.95, low: 0.5, w: 0.8, gap: 0.5, t: 0.3, kon: false, slit: false });
    else if (md === 'pult') pultgang(Q, M0, l, y, w0, r);
    else if (md === 'offen') {
      zinnen(Q, M0, l, y, r);
      if (P0 && !lo) {
        // offen, wo ein Steg vom Haus herüberkommt
        for (const [a, b] of stuecke(Q.br, l)) gelaender(Q, { at: (u, v, o) => M0.at(a + u, v, o) }, b - a, y, w0 + 0.05, r);
      }
    } else gedeckt(Q, M0, l, y, w0, md, r);
    for (let u = 0; u <= l; u += 0.5) g.out.lauf.push(M0.at(u, y, (w0 - 0.35) / 2));
    // Stufen zum nächsten Abschnitt
    const nx1 = runs[k + 1];
    if (nx1)
      als(g, M.stone, () => {
        const d = Math.abs(nx1.y - y),
          b = Math.min(y, nx1.y),
          s = Math.ceil(d / 0.2),
          a = R.b;
        for (let i = 1; i < s; i++) {
          const q = nx1.y > y ? a - (s - i) * 0.27 : a + (s - i) * 0.27;
          g.hx(m, Math.min(q, a), Math.max(q, a), b - 0.02 + ((i - 1) * d) / s, b + (i * d) / s, -D, -0.35, vary(r, Q.lt, 0.12));
        }
      });
  });
  // Stadtseite: Sockel, Pfeiler, Bögen, Stützen, siehe fort-innen.js
  const innen = (u, o) => gr(u, -D - o);
  // Burgmauern haben ihren eigenen Hof
  if (it.gm === undefined) extra(g, it.seed, () =>
    runs.forEach((R, k) =>
      gliedern(Q, { at: (u, v, o) => inn.at(R.a + u, v, o) }, R.b - R.a, R, k, inner, {
        gr: (u, o) => innen(R.a + u, o),
        nass: arches.some((a) => a.u > R.a && a.u < R.b),
        // nicht in ein Haus hinein, das sich anlehnt
        frei: (u) => ((p) => ctx.free(p[0], p[2], 0.05))(inn.at(R.a + u, 0, 0.45)),
      }),
    ),
  );
  g.out.top = runs[0].y + 1.5;
  it.an?.forEach((a, i) => a && pforte(Q, it, a, (i ? runs.at(-1) : runs[0]).y));
  if (lo) return g;
  const top = (u) => runs.find((q) => u <= q.b + 1e-3) || runs.at(-1),
    q = Q.R(8),
    pn = Math.max(1, Math.round(L / 4.6)),
    wet = (u, k = 0.6) => arches.some((o) => Math.abs(o.u - u) < o.w / 2 + k),
    edge = (u) => Math.min(u - top(u).a, top(u).b - u);
  // Strebepfeiler, Scharten, Efeu
  if (!it.low) {
    if (it.art === 'back') blenden(Q, m, L, gr, top, wet, edge, q);
    if (it.str)
      for (let i = 0; i < pn; i++) {
        const u = ((i + 0.5) * L) / pn,
          y = gr(u, 0.5);
        if (!wet(u) && edge(u) > 0.6) P.pier(g, { at: (a, v, o) => m.at(a, y + v, o) }, u, 0.72, top(u).y - y - 0.7, mixc(Q.sc, Q.lt, 0.35), q, 0.95, -0.9);
      }
    for (let u = 1.4; u < L - 1 && it.art !== 'back'; u += q.r(2.6, 4)) {
      if (wet(u) || edge(u) < 0.5 || (it.str && Math.abs((((u * pn) / L) % 1) - 0.5) < 0.16)) continue;
      P.win(g, m, u, top(u).y - Math.min(2.6, it.h * 0.55), 0.34, 0.85, q, { kind: 'slit', frame: Q.lt, lit: 0.97 });
    }
  }
  if (it.art === 'alt' && !it.low) verfall(Q, m, inn, L, gr, top, wet, q);
  if (it.art === 'bast' && !it.low)
    for (let n = Math.max(1, Math.round(L / 6.6)), i = 0; i < n; i++) {
      const u = ((i * 2 + 1) * L) / (2 * n),
        t = top(u),
        l = t.b - t.a,
        k = Math.max(1, Math.round(l / 3.3)),
        x = t.a + (Math.max(1, Math.min(k - 1, Math.round(((u - t.a) * k) / l))) * l) / k;
      if (k > 1) kanone(g, new Frame(...m.at(x, t.y, -1.35), Math.atan2(nx, nz)), q);
    }
  if (it.hs) anbauten(Q, inn, L, runs, arches, P0, gr, ctx, Math.atan2(-nx, -nz));
  if (it.tr) treppe(Q, it, inn, L, runs, arches, P0, gr, ctx);
  const frei = (u, p = 0.5) => !g.out.stiege?.some((s) => u > s[0] - p && u < s[1] + p);
  const steht = []; // belegt am Fuß der Stadtseite: [von, bis, stört nur, was an die Wand kommt]
  for (const e of [1, -1])
    for (let k = 0; k < (it.art === 'alt' ? Math.ceil(L / 5) : 1); k++) if (q.is(it.art === 'alt' ? 0.8 : e > 0 ? 0.3 : 0.2) && L > 4) {
      const u = q.r(0.4, L - 3.2),
        c = u + 1.4,
        y = gr(c, e > 0 ? 0.3 : -D - 0.3);
      if (!wet(c, 1.8) && (e > 0 || (inner !== 'bogen' && frei(c, 1.6)))) {
        P.ivy(g, { at: (a, v, o) => (e > 0 ? m : inn).at(u + a, y + v, o) }, 2.8, (top(c).y - y) * 0.95, q, q.is(0.35));
        if (e < 0) steht.push([u + 0.3, u + 2.5, 1]);
      }
    }
  // Leben am Fuß der Mauer
  if (!it.low && L > 6 && q.is(0.4)) {
    const u = q.r(1.5, L - 1.5),
      p = m.at(u, 0, -D - P0 - 0.75),
      y = ctx.h(p[0], p[2]);
    if (y > WL + 0.3 && ctx.free(p[0], p[2], 0.4) && frei(u, 1)) {
      const f = new Frame(p[0], y, p[2], Math.atan2(-nx, -nz)),
        // neben einem angelehnten Haus richtet sich dessen Hof ein
        hof = it.bl?.some(([a, b]) => u > a && u < b);
      (hof ? weg : (g, f) => (f(), steht.push([u - 0.85, u + 0.95])))(g, () => q.p([['barrel', 'barrel', 'crate'], ['crate', 'sack'], ['logs'], ['barrel', 'sack', 'sack']]).forEach((k, i) => mini[k](g, f.sub((i - 0.8) * 0.75, 0, q.r(-0.1, 0.15), q.r(-0.4, 0.4)), q)));
    }
  }
  let voll = [];
  if (!it.low && it.gm === undefined)
    extra(g, it.seed + 1, () => {
      voll = einrichten(Q, it, ctx, felder(it, inner, runs), inn, innen, {
        L,
        nass: wet,
        offen: !P0 && it.dk === 'offen',
        belegt: (u, h, wand) => !frei(u, h + 0.1) || steht.some(([a, b, k]) => (wand || !k) && u + h * 0.85 > a && u - h * 0.85 < b),
      });
    });
  for (let u = 2.5; u < L - 1; u += 7.5)
    if (!wet(u) && frei(u, 0.4)) {
      const y = gr(u, -D - 0.4),
        o = inner === 'bogen' ? P0 : 0;
      // am Pfeiler, nicht im Bogen
      let x = u;
      if (o) {
        const R = top(u),
          s = (R.b - R.a) / Math.max(1, Math.round((R.b - R.a) / 2.9));
        x = clamp(R.a + Math.round((u - R.a) / s) * s, R.a + 0.31, R.b - 0.31);
      }
      (voll.some(([a, b]) => x > a && x < b) ? weg : (g, f) => f())(g, () => fackel(g, { at: (a, v, e) => inn.at(a, y + v, e + o) }, x, 2.0));
    }
  return g;
}
// Bögen im Wasser mit Eisengitter
function wasserbogen(Q, m, o, D, r) {
  const { g, lo } = Q,
    R = o.w / 2,
    sp = o.top - R,
    k = Math.max(3, Math.round(o.w / 0.3));
  als(g, M.stone, () => {
    g.arc(m, o.u, sp, R - 0.02, R + 0.34, 0, PI, lo ? 7 : Math.max(7, Math.round(R * 7)), -D - 0.1, 0.12, () => vary(r, Q.lt, 0.15));
    for (const s of [-1, 1]) {
      for (let v = o.v, i = 0; v < sp - 0.05; v += 0.42, i++) {
        const w = i % 2 ? 0.26 : 0.42;
        g.hx(m, o.u + s * R - (s < 0 ? w : 0.02), o.u + s * R + (s > 0 ? w : 0.02), v, Math.min(sp, v + 0.41), -D - 0.09, 0.1, vary(r, Q.lt, 0.15));
      }
      // Eisbrecher vor dem Pfeiler
      const u = o.u + s * (R + 0.37);
      if (!lo) g.hq(m, u - 0.36, u + 0.36, u - 0.36, u + 0.36, o.v, WL + 0.45, -0.05, 0.42, P.stoneC(r, Q.sc), 0, 0.05);
    }
  });
  als(g, 0, () => {
    for (let i = 1; i < k; i++) {
      const x = o.u + (i / k - 0.5) * o.w,
        t = sp + Math.sqrt(Math.max(0, R * R - (x - o.u) ** 2));
      g.hx(m, x - 0.028, x + 0.028, WL - 0.12, t, -0.52, -0.46, IRON);
      if (!lo) g.hq(m, x - 0.005, x + 0.005, x - 0.028, x + 0.028, WL - 0.34, WL - 0.12, -0.52, -0.46, IRON);
    }
    for (let v = WL + 0.15; v < o.top - 0.1; v += 0.42) {
      const w = v < sp ? R : Math.sqrt(Math.max(0, R * R - (v - sp) ** 2));
      g.hx(m, o.u - w, o.u + w, v, v + 0.05, -0.54, -0.44, IRON);
    }
  });
}
// Blendbögen auf der Stadtseite tragen den Wehrgang
function bogengang(Q, m, l, y, v0, dep, r) {
  const { g, lo } = Q,
    n = Math.max(1, Math.round(l / 2.9)),
    s = l / n,
    pw = Math.min(0.62, s * 0.4),
    R = Math.max(0.2, Math.min((s - pw) / 2, 1.25)),
    sp = y - 0.55 - R,
    w = s / 2,
    k = lo ? 6 : 10;
  als(g, M.stone, () => {
    for (let i = 0; i <= n; i++) {
      const u = clamp(i * s, pw / 2, l - pw / 2);
      for (let v = v0; v < sp - 0.02; ) {
        let e = lo ? sp : v + r.r(0.34, 0.55);
        if (sp - e < 0.25) e = sp;
        g.hx(m, u - pw / 2, u + pw / 2, v + 0.006, e - 0.006, -0.05, dep + r() * 0.03, P.stoneC(r, Q.sc, 0.8));
        v = e;
      }
      g.hx(m, u - pw / 2 - 0.06, u + pw / 2 + 0.06, sp - 0.12, sp + 0.06, -0.05, dep + 0.07, vary(r, Q.lt, 0.1));
    }
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * s;
      g.arc(m, u, sp, R, R + 0.3, 0, PI, lo ? 6 : 9, -0.03, dep + 0.04, () => vary(r, Q.lt, 0.14));
      // Zwickel
      for (let j = 0; j < k; j++) {
        const a = -w + (j * s) / k,
          b = a + s / k,
          t = Math.min(Math.abs(a), Math.abs(b)),
          h = t < R + 0.28 ? Math.sqrt((R + 0.28) ** 2 - t * t) : 0;
        if (sp + h < y - 0.18) g.hx(m, u + a, u + b, sp + h - 0.04, y - 0.16, 0, dep - 0.02, P.stoneC(r, Q.sc, 0.7));
      }
    }
    for (let i = 0, z = Math.max(1, Math.round(l / (lo ? 3 : 0.8))); i < z; i++) g.hx(m, (i * l) / z + 0.005, ((i + 1) * l) / z - 0.005, y - 0.16, y + 0.01, -0.03, dep + 0.12, vary(r, Q.lt, 0.12));
  });
}
// Geländer der Länge l mit Lücken von gut einem Meter an den Stellen br
const stuecke = (br, l) => [...br, null].map((u, i) => [i ? br[i - 1] + 0.56 : 0, u === null ? l : u - 0.56]).filter(([a, b]) => b - a > 0.3);
const gelaender = (Q, m, l, y, o, r) =>
  als(Q.g, M.wood, () => {
    const { g } = Q,
      n = Math.max(1, Math.round(l / 1.7));
    for (let i = 0; i <= n; i++) {
      const u = clamp((i * l) / n, 0.06, l - 0.06);
      g.hx(m, u - 0.05, u + 0.05, y - 0.1, y + 0.98, o - 0.05, o + 0.05, vary(r, Q.tc, 0.12));
    }
    for (const v of [0.5, 0.94]) g.hx(m, 0, l, y + v, y + v + 0.075, o - 0.03, o + 0.03, vary(r, Q.tc, 0.12));
  });
// Pultdachgang: außen eine hohe Wand mit Schießfenstern, das Dach fällt zur Stadt
function pultgang(Q, m, l, y, w0, r) {
  const { g, lo } = Q,
    H = 2.75,
    lh = 1.95,
    oi = w0 + 0.04,
    n = Math.max(1, Math.round(l / 1.8)),
    t = () => vary(r, Q.tc, 0.12),
    run = 0.02 - oi + 0.42,
    I = { at: (u, v, o) => m.at(l - u, v, 0.02 - o) },
    wn = [...Array(n)].map((_, i) => ({ u: ((i + 0.5) * l) / n, w: i % 2 ? 0.2 : 0.46, v: y + 0.85, h: 0.74, arch: i % 2 === 0 }));
  mw(Q, m, l, y, y + H, lo ? [] : wn, r, { thru: 0.36 });
  als(g, M.stone, () => {
    if (!lo)
      for (const o of wn) {
        if (o.arch) g.arc(m, o.u, o.v + o.h - 0.23, 0.22, 0.38, 0, PI, 5, -0.2, 0.05, () => vary(r, Q.lt, 0.12));
        else for (const e of [-1, 1]) g.hx(m, o.u + e * 0.2 - 0.1, o.u + e * 0.2 + 0.1, o.v - 0.05, o.v + o.h + 0.05, -0.2, 0.05, vary(r, Q.lt, 0.12));
        g.hx(m, o.u - 0.32, o.u + 0.32, o.v - 0.13, o.v, -0.3, 0.08, vary(r, Q.lt, 0.1));
      }
    for (let u = 0, k = Math.max(1, Math.round(l / 0.9)); u < k; u++) g.hx(m, (u * l) / k + 0.005, ((u + 1) * l) / k - 0.005, y + H, y + H + 0.16, -0.42, 0.08, vary(r, Q.lt, 0.12));
  });
  als(g, M.wood, () => {
    for (let i = 0; i <= n; i++) {
      const u = clamp((i * l) / n, 0.08, l - 0.08);
      g.hx(m, u - 0.075, u + 0.075, y - 0.12, y + lh, oi - 0.07, oi + 0.08, t());
      if (!lo) {
        g.tube(m.at(u, y + lh + 0.02, oi - 0.05), m.at(u, y + H - 0.12, -0.3), 0.06, t(), 4);
        for (const s of [-1, 1]) if (u + s * 0.6 > 0 && u + s * 0.6 < l) g.beam(m, u, y + lh - 0.55, u + s * 0.5, y + lh - 0.04, 0.1, oi - 0.04, oi + 0.05, t());
      }
    }
    g.hx(m, 0, l, y + lh - 0.08, y + lh + 0.08, oi - 0.08, oi + 0.08, t());
    for (const v of [0.5, 0.94]) for (const [a, b] of stuecke(Q.br, l)) g.hx(m, a, b, y + v, y + v + 0.08, oi - 0.03, oi + 0.03, t());
  });
  const y1 = y + H - 0.02,
    y0 = y + lh + 0.1 - 0.42 * ((H - lh) / -oi);
  if (!lo) return lean(g, I, 0, l, y1, y0, run, { rk: Q.rk, rc: Q.rc, tc: Q.tc }, r);
  g.qk = M.tile;
  for (let i = 0; i < 4; i++) {
    const p = (k) => [y0 + ((y1 - y0) * k) / 4, run * (1 - k / 4)],
      [a, b] = [p(i), p(i + 1)];
    g.quad(I.at(0, a[0], a[1]), I.at(l, a[0], a[1]), I.at(l, b[0], b[1]), I.at(0, b[0], b[1]), vary(r, Q.rc, 0.12));
  }
  g.qk = 0;
}
// Backstein: Lisenen, spitzbogige Putzblenden und ein Deutsches Band darüber
function blenden(Q, m, L, gr, top, wet, edge, r) {
  const { g } = Q,
    n = Math.max(1, Math.round(L / 2.5)),
    s = L / n,
    br = () => vary(r, Q.bc, 0.16),
    putz = PAL.plaster[3];
  for (let i = 0; i <= n; i++) {
    const u = clamp(i * s, 0.2, L - 0.2),
      t = top(u);
    if (wet(u, 0.3)) continue;
    als(g, M.stone, () => {
      for (let v = gr(u, 0.2) + 0.9, k = 0; v < t.y - 0.62; v += 0.17, k++) g.brick(m, u - 0.17, u + 0.17, v, Math.min(t.y - 0.6, v + 0.162), -0.05, 0.11, k % 7 === 6 ? vary(r, GLAS, 0.2) : br());
    });
    if (i === n) continue;
    const c = u + s / 2 - (i ? 0 : 0.1),
      y0 = Math.max(gr(c, 0.2) + 1.35, t.y - 3.6),
      w = s / 2 - 0.42,
      sp = t.y - 0.85 - w * 1.25;
    if (edge(c) < s / 2 - 0.1 || sp - y0 < 0.4 || wet(c)) continue;
    for (const e of w > 0.62 ? [-1, 1] : [0]) {
      // zwei schmale Spitzbögen unter jedem Feld
      const x = c + e * (w * 0.5 + 0.03),
        h = e ? w * 0.5 - 0.09 : w,
        st = (v) => (v < sp ? h : Math.max(0, h * Math.sqrt(Math.max(0, 1 - ((v - sp) / (h * 1.55)) ** 1.6))));
      als(g, M.putz, () => {
        for (let v = y0, k = 0; v < sp + h * 1.5; v = k ? v + h * 0.25 : sp, k++) {
          const z = k ? Math.min(sp + h * 1.55, v + h * 0.25) : sp;
          g.hq(m, x - st(v), x + st(v), x - st(z), x + st(z), v, z, -0.02, 0.022, putz);
        }
      });
      als(g, M.stone, () => {
        for (let v = sp, k = 0; k < 6; k++) {
          const a = v + (h * 1.55 * k) / 6,
            b = v + (h * 1.55 * (k + 1)) / 6;
          for (const f of [-1, 1]) g.hq(m, ...(f > 0 ? [x + st(a), x + st(a) + 0.13, x + st(b), x + st(b) + 0.13] : [x - st(a) - 0.13, x - st(a), x - st(b) - 0.13, x - st(b)]), a, b, -0.03, 0.07, k % 2 ? br() : vary(r, GLAS, 0.2));
        }
        g.hx(m, x - h - 0.12, x + h + 0.12, y0 - 0.12, y0, -0.03, 0.1, br());
      });
      P.win(g, m, x, y0 + (sp - y0) * 0.45, 0.26, 0.6, r, { kind: 'slit', frame: Q.bc, lit: 0.97 });
    }
  }
  // Deutsches Band: Steine über Eck
  als(g, M.stone, () => {
    for (let u = 0.1; u < L - 0.1; u += 0.2) {
      const y = top(u).y;
      g.hq(m, u - 0.09, u + 0.09, u - 0.09, u + 0.09, y - 0.6, y - 0.47, -0.05, 0.06 + (Math.round(u / 0.2) % 2) * 0.06, br());
    }
  });
}
const GLAS = hex(0x2f3b34);
// Fachwerk- und Holzhäuschen lehnen an der Stadtseite
export function anbauten(Q, inn, L, runs, arches, P0, gr, ctx, rot) {
  const { g } = Q,
    r = Q.R(33);
  let u = r.r(0.3, 1);
  while (u < L - 2.6) {
    const w = Math.min(r.r(2.7, 4), L - 0.3 - u),
      c = u + w / 2,
      R = runs.find((q) => c <= q.b) || runs.at(-1),
      dep = r.r(2, 2.7),
      o0 = P0,
      ys = [],
      y = (() => {
        for (const a of [u, c, u + w]) for (const o of [o0, o0 + dep]) {
          const p = inn.at(a, 0, o);
          ys.push(ctx.h(p[0], p[2]));
        }
        return Math.max(...ys);
      })(),
      frei = [0, 0.5, 1].every((a) => [0.4, 1.3].every((b) => {
        const p = inn.at(u + a * w, 0, o0 + dep * b);
        return ctx.free(p[0], p[2], 0.15) && ctx.h(p[0], p[2]) > WL + 0.3;
      }));
    if (w < 2.3 || !frei || y - Math.min(...ys) > 1 || u < R.a || u + w > R.b || arches.some((a) => Math.abs(a.u - c) < w) || r.is(0.14)) {
      u += 1.6;
      continue;
    }
    const p = inn.at(c, 0, o0 + dep / 2),
      f = new Frame(p[0], y + 0.12, p[2], rot),
      S = rectSides(f, w / 2, dep / 2, 0),
      hoch = R.y - y,
      zwei = hoch > 4.2 && r.is(0.4),
      h = zwei ? 3.7 : clamp(hoch - 1.6, 1.9, 2.5),
      q2 = { ...Q, rk: r.p(['ziegel', 'schindel', 'stroh', 'ziegel']), tc: PAL.timber[r.i(5)], pc: PAL.plaster[r.i(8)] },
      art = r.p(['fach', 'fach', 'holz', 'putz', 'stein']),
      st = r.i(8);
    q2.rc = PAL[q2.rk][r.i(5)];
    P.stone(g, { at: (a, v, o) => S[0].at(a, v, o + 0.06) }, w, Math.min(...ys) - y - 0.6, 0.02, [], Q.sc, r, { t: 0.25, row: 0.25 });
    for (const i of [1, 3]) P.stone(g, { at: (a, v, o) => S[i].at(a, v, o + 0.06) }, dep, Math.min(...ys) - y - 0.6, 0.02, [], Q.sc, r, { t: 0.25, row: 0.25 });
    for (const i of [0, 1, 3]) {
      const s = S[i],
        side = i > 0;
      if (art === 'holz') P.boards(g, s, s.L, 0, h, [], vary(r, PAL.wood[st % 4], 0.1), r);
      else if (art === 'stein') P.stone(g, s, s.L, 0, h, [], Q.sc, r, {});
      else P.plaster(g, s, s.L, 0, h, [], q2.pc, r);
      if (art === 'fach') P.timber(g, s, s.L, h, side ? [{ w: s.L, u: s.L / 2, blank: true }] : [{ w: s.L / 2, u: s.L * 0.27, blank: true }, { w: s.L / 2, u: s.L * 0.75, sill: 0.8 }], q2.tc, r, st);
      if (side) continue;
      P.door(g, s, s.L * 0.27, r, { w: 0.85, h: 1.8, frame: q2.tc, paint: r.is(0.6) ? r.p(PAL.paint) : q2.tc, arch: r.is(0.3), step: false });
      P.win(g, s, s.L * 0.75, 0.88, 0.7, 0.8, r, { frame: q2.tc, paint: r.is(0.5) ? r.p(PAL.paint) : null, box: r.is(0.5) });
      if (zwei) for (const e of [0.27, 0.75]) P.win(g, s, s.L * e, 2.55, 0.6, 0.75, r, { frame: q2.tc, box: r.is(0.3) });
    }
    // Pultdach gegen die Mauer oder ein kleiner Giebel
    if (r.is(0.65)) {
      const k = r.r(0.42, 0.75),
        run = dep + 0.4;
      const M_ = { at: (a, v, o) => inn.at(c - w / 2 - 0.2 + a, y + 0.12 + v, o0 + o) };
      lean(g, M_, 0, w + 0.4, h + dep * k, h - 0.4 * k, run, q2, r);
      for (const i of [1, 3]) {
        // Zwickel an den Seiten
        const s = S[i];
        als(g, M.putz, () => g.hq(s, ...(i === 1 ? [0, s.L, s.L - 0.02, s.L] : [0, s.L, 0, 0.02]), h - 0.02, h + dep * k - 0.1, -0.12, 0, art === 'holz' ? PAL.wood[1] : q2.pc));
      }
    } else P.gableRoof(g, f.sub(0, 0, 0, PI / 2), { L: dep, D: w / 2, y: h, p: r.r(0.9, 1.25), ov: 0.3, ox: 0.25, kind: q2.rk, col: q2.rc, tc: q2.tc, seed: r.i(1e5), winr: 0.6, mat: art === 'fach' ? 'fach' : 'putz', pc: q2.pc, style: st });
    if (r.is(0.7)) {
      const x = r.p([-1, 1]) * (w / 2 - 0.4),
        b = f.sub(x, h + 0.3, -dep / 2 + 0.35);
      P.stack(g, b, 0, 0, 0, 1.9, 0.42, 0.42, r, Q.sc);
      const t = b.p(0, 2, 0);
      g.out.smoke.push([t[0], t[1], t[2]]);
    }
    if (r.is(0.6)) mini[r.p(['barrel', 'crate', 'sack', 'logs'])](g, f.sub(r.p([-1, 1]) * (w / 2 - 0.3), -0.1, dep / 2 + 0.45), r);
    for (let a = u; a <= u + w; a += 0.6) for (let o = o0 + 0.4; o < o0 + dep; o += 0.8) {
      const e = inn.at(a, 0, o);
      g.out.obst.push([e[0], e[2], 0.6]);
    }
    (g.out.stiege ??= []).push([u - 0.2, u + w + 0.2]);
    u += w + r.p([0.05, 0.05, 0.9, 2]);
  }
}
// Alte Mauer: Flicken aus Ziegel und Holz, Stützbalken, Gras auf der Krone, Steine am Fuß
function verfall(Q, m, inn, L, gr, top, wet, r) {
  const { g } = Q;
  for (let u = 1; u < L - 1.6; u += r.r(2.2, 4)) {
    const k = r.i(5),
      t = top(u + 0.6),
      e = r.is(0.7) ? m : inn,
      y = gr(u, 0.4);
    if (wet(u + 0.6, 1)) continue;
    const w = r.r(0.9, 1.5),
      v = y + r.r(0.4, Math.max(0.5, t.y - y - 1.8)),
      h = r.r(0.7, 1.3),
      A = { at: (a, b, o) => e.at(u + a, b, o + 0.05) };
    if (k < 2) P.stone(g, A, w, v, v + h, [], PAL.brick[r.i(4)], r, { t: 0.12, row: 0.15, len: 0.32, tint: 0.5 });
    else if (k === 2) {
      P.boards(g, A, w, v, v + h, [], vary(r, PAL.wood[r.i(4)], 0.1), r);
      als(g, M.wood, () => {
        for (const z of [0.12, h - 0.24]) g.hx(A, -0.08, w + 0.08, v + z, v + z + 0.12, 0, 0.1, vary(r, PAL.timber[1], 0.1));
      });
    } else if (k === 3)
      als(g, M.wood, () => {
        // Stützbalken
        const a = m.at(u, gr(u, 1.7) - 0.2, 1.75),
          b = m.at(u, y + (t.y - y) * 0.66, 0.02);
        g.tube(a, b, 0.1, vary(r, PAL.timber[r.i(4)], 0.1), 6);
        g.hx(m, u - 0.3, u + 0.3, b[1] - 0.25, b[1] + 0.25, 0, 0.1, vary(r, PAL.wood[1], 0.1));
      });
    else {
      // abgeplatzt: herausgefallene Steine liegen unten
      for (let i = 0; i < 6; i++) {
        const p = m.at(u + r.r(-0.6, 0.6), 0, r.r(0.35, 1));
        rough(g, p[0], Q.ctx.h(p[0], p[2]) + 0.08, p[2], r.r(0.13, 0.26), P.stoneC(r, Q.sc), r);
      }
    }
  }
  for (let u = 0.2; u < L; u += r.r(0.12, 0.5)) {
    const p = m.at(u, top(u).y + 0.02, -r.r(0.35, 1.2));
    for (let i = 0; i < 3; i++) g.leaf([p[0] + r.r(-0.08, 0.08), p[1] + 0.06, p[2] + r.r(-0.08, 0.08)], r.r(0.12, 0.26), [r.r(-0.3, 0.3), 1, r.r(-0.3, 0.3)], vary(r, r.is(0.8) ? SODE : hex(0xb59a48), 0.3), K.leaf);
  }
}
// Überdachter Wehrgang: dach = gemauerte Brüstung mit Fensterchen, hurde = Holzgang, der außen übersteht
function gedeckt(Q, m, l, y, w0, md, r) {
  const { g, lo } = Q,
    hurde = md === 'hurde',
    fw = md === 'fach',
    oa = hurde ? 0.72 : fw ? 0.42 : 0.06,
    oi = w0 + 0.04,
    H = 2.05,
    n = Math.max(1, Math.round(l / 1.75)),
    A = m.at(0, 0, (oa + oi) / 2),
    B = m.at(l, 0, (oa + oi) / 2),
    f = new Frame((A[0] + B[0]) / 2, 0, (A[2] + B[2]) / 2, -Math.atan2(B[2] - A[2], B[0] - A[0])),
    t = () => vary(r, Q.tc, 0.12),
    at = (i, k = 1) => clamp((i * l) / n / k, 0.08, l - 0.08);
  if (hurde) {
    const w = { L: l, at: (u, v, o) => m.at(u, y + v, oa + o) };
    als(g, M.wood, () => {
      for (let i = 0; i <= n * 2; i++) {
        const u = at(i, 2);
        g.hx(m, u - 0.08, u + 0.08, y - 0.24, y - 0.04, -0.4, oa + 0.12, t());
        if (!lo) g.tube(m.at(u, y - 1.15, 0), m.at(u, y - 0.2, oa - 0.05), 0.06, t(), 4);
      }
      g.hx(m, 0, l, y - 0.05, y + 0.03, 0, oa, vary(r, PAL.wood[1], 0.1));
      g.hx(m, 0, l, y + 1.24, y + 1.38, oa - 0.12, oa + 0.06, t());
      for (let i = 0; i <= n; i++) g.hx(m, at(i) - 0.07, at(i) + 0.07, y - 0.1, y + H, oa - 0.1, oa + 0.05, t());
    });
    if (lo) g.hx(w, 0, l, -0.1, 1.25, -0.06, 0, PAL.wood[1]);
    else P.boards(g, w, l, -0.12, 1.28, [...Array(n)].map((_, i) => ({ u: ((i + 0.5) * l) / n, w: 0.16, v: 0.62, h: 0.5 })), vary(r, PAL.wood[r.i(4)], 0.08), r);
  } else if (fw) {
    fachwerk(Q, { L: l, at: (u, v, o) => m.at(u, y + v, oa + o) }, H - 0.04, r, Q.it.sd % 8, 0.55, false);
    als(g, M.wood, () => g.hx(m, 0, l, y - 0.05, y + 0.02, -0.4, oa, PAL.wood[1]));
  } else {
    const wn = [...Array(n)].map((_, i) => ({ u: ((i + 0.5) * l) / n, w: 0.42, v: y + 0.8, h: 0.72, arch: true }));
    mw(Q, { L: l, at: (u, v, o) => m.at(u, v, o + oa) }, l, y, y + H - 0.1, lo ? [] : wn, r, { thru: 0.34 });
    if (!lo)
      als(g, M.stone, () => {
        for (const o of wn) {
          g.arc(m, o.u, o.v + o.h - 0.21, 0.2, 0.36, 0, PI, 5, oa - 0.2, oa + 0.1, () => vary(r, Q.lt, 0.12));
          g.hx(m, o.u - 0.32, o.u + 0.32, o.v - 0.12, o.v, oa - 0.3, oa + 0.12, vary(r, Q.lt, 0.1));
        }
      });
  }
  if (!lo && (hurde || fw)) gangwand(Q, m, l, y, oa, H, n, hurde);
  // Ständer und Kopfbänder zur Stadt
  als(g, M.wood, () => {
    for (let i = 0; i <= n; i++) {
      const u = at(i);
      g.hx(m, u - 0.075, u + 0.075, y - 0.12, y + H, oi - 0.07, oi + 0.08, t());
      if (!lo) for (const s of [-1, 1]) if (u + s * 0.6 > 0 && u + s * 0.6 < l) g.beam(m, u, y + H - 0.6, u + s * 0.55, y + H - 0.08, 0.1, oi - 0.04, oi + 0.05, t());
    }
    for (const o of [oi, oa - 0.02]) g.hx(m, 0, l, y + H - 0.08, y + H + 0.1, o - 0.08, o + 0.08, t());
    for (const v of [0.5, 0.94]) for (const [a, b] of stuecke(Q.br, l)) g.hx(m, a, b, y + v, y + v + 0.08, oi - 0.03, oi + 0.03, t());
  });
  dach(Q, f, { L: l, D: (oa - oi) / 2, y: y + H, p: 0.86, ox: 0.06, gw: false, ov: 0.4 }, r);
}
// Treppe an der Stadtseite
function treppe(Q, it, inn, L, runs, arches, P0, gr, ctx) {
  const { g } = Q,
    r = Q.R(12),
    rise = 0.24,
    dep = 0.29,
    W0 = P0 - 0.02,
    W1 = P0 + 1.15;
  for (let t = 0; t < 14; t++) {
    const d = r.is(0.5) ? 1 : -1,
      u0 = r.r(1.4, L - 1.4),
      R = runs.find((q) => u0 <= q.b) || runs.at(-1),
      gy = gr(u0 - d * 3, -2 * it.th - P0 - 0.8),
      n = Math.ceil((R.y - gy) / rise),
      len = n * dep,
      u1 = u0 - d * len,
      a = Math.min(u0, u1),
      b = Math.max(u0, u1);
    if (Math.min(u1, u0 + d * 1.2) < 0.6 || Math.max(u1, u0 + d * 1.2) > L - 0.6 || a < R.a - 0.1 || b > R.b + 0.1 || ctx.verbund?.some((v) => v.u > Math.min(a, u0 + d) - 0.9 && v.u < Math.max(b, u0 + d) + 0.9) || arches.some((o) => o.u > a - 2 && o.u < b + 2)) continue;
    let ok = true;
    for (let i = 0; i <= 6 && ok; i++)
      for (const o of [W0 + 0.4, W1 + 0.35]) {
        const p = inn.at(lerp(a - 0.6, b + 0.6, i / 6), 0, o);
        if (ctx.h(p[0], p[2]) < WL + 0.1 || !ctx.free(p[0], p[2], 0.05) || Math.abs(ctx.h(p[0], p[2]) - gy) > 1.3) ok = false;
      }
    if (!ok) continue;
    const x = (j) => u0 - d * (n - j) * dep,
      top = R.y,
      ya = top - n * rise,
      p = Math.min(u0, u0 + d * 1.15);
    als(g, M.stone, () => {
      for (let j = 0; j < n; j++) {
        const q = Math.min(x(j), x(j + 1)),
          v = ya + (j + 1) * rise;
        g.hx(inn, q + 0.004, q + dep - 0.004, v - rise, v, W0, W1 + 0.05, vary(r, Q.lt, 0.13));
      }
      // Rückseite unter dem Absatz
      for (let v = gy - 0.5; v < top - 0.2; v += 0.4) g.hx(inn, u0 - 0.12, u0 + 0.12, v + 0.005, Math.min(top - 0.16, v + 0.395), W0, W1 - 0.03, P.stoneC(r, Q.sc));
    });
    // Wange als Mauer, folgt den Stufen
    P.stone(g, { at: (u, v, o) => inn.at(d > 0 ? a + u : b - u, v, W1 - 0.02 + o) }, len, gy - 0.8, top - rise, [], Q.sc, r, {
      t: 0.4,
      row: 0.26,
      len: 0.5,
      lim: (v) => [clamp((v - ya + rise * 0.6) / rise, 0, n) * dep, len],
    });
    als(g, M.wood, () => {
      g.hx(inn, p, p + 1.15, top - 0.14, top - 0.02, W0 - 0.1, W1, vary(r, PAL.wood[0], 0.1));
      for (const e of [p + 0.08, p + 1.07]) {
        g.tube(inn.at(e, top - 1.2, P0 - 0.05), inn.at(e, top - 0.12, W1 - 0.15), 0.06, Q.tc, 4);
        g.hx(inn, e - 0.05, e + 0.05, top - 0.1, top + 0.95, W1 - 0.1, W1, Q.tc);
      }
      g.hx(inn, p, p + 1.15, top + 0.86, top + 0.95, W1 - 0.09, W1 - 0.01, Q.tc);
      for (let j = 1; j < n; j += 4) g.hx(inn, x(j + 0.5) - 0.045, x(j + 0.5) + 0.045, ya + (j + 1) * rise - 0.05, ya + (j + 1) * rise + 0.9, W1 - 0.09, W1, Q.tc);
      g.beam(inn, x(0.8), ya + 1.6 * rise + 0.72, x(n), top + 0.9, 0.085, W1 - 0.09, W1, Q.tc);
    });
    (g.out.stiege ??= []).push([Math.min(a, p) - 0.3, Math.max(b, p + 1.15) + 0.3]);
    for (let i = 0; i <= 8; i++) {
      const q = inn.at(lerp(a, b, i / 8), 0, (W0 + W1) / 2);
      g.out.obst.push([q[0], q[2], 0.65]);
    }
    return;
  }
}
// ---------- Turm ----------
// D-Form: hinten offen, vorn halbrund. u läuft von der linken Hinterkante über die Rundung zur rechten
const dMap = (f, r, b) => {
  const h = PI * r;
  return {
    L: 2 * b + h,
    round: 1,
    at: (u, v, o) => {
      if (u < b) return f.p(-r - o, v, -b + u);
      if (u > b + h) return f.p(r + o, v, -(u - b - h));
      const a = (u - b) / r - PI / 2;
      return f.p(Math.sin(a) * (r + o), v, Math.cos(a) * (r + o));
    },
  };
};
// Rund oder vieleckig, unten breiter
const rMap = (f, r, bat, v0, H, poly) => {
  const m = P.polyMap(f, r + bat, r, H - v0, v0, poly);
  return { ...m, round: 1, at: (u, v, o) => m.at(u, v - v0, o) };
};
// Bänder aus dunkel glasierten Ziegeln
const glasband = (Q, m, v0, v1, r) =>
  als(Q.g, M.stone, () => {
    const n = Math.max(3, Math.round(m.L / 0.34));
    for (let v = v0; v < v1; v += 0.95) for (let i = 0; i < n; i++) Q.g.hx(m, (i * m.L) / n + 0.006, ((i + 1) * m.L) / n - 0.006, v, v + 0.13, -0.05, 0.035, vary(r, GLAS, 0.25));
  });
const boden = (Q, f, R, y, r, poly) => als(Q.g, M.wood, () => Q.g.cyl(f, 0, y - 0.1, 0, R * (poly ? 0.94 : 1), R * (poly ? 0.94 : 1), 0.12, Q.lo ? 8 : 14, vary(r, PAL.wood[1], 0.1)));
export function fortt(it, ctx) {
  const Q = kit(it, ctx),
    { g, r, lo } = Q,
    R = it.r,
    l = [ctx.h(it.x, it.z)];
  for (let i = 0; i < 8; i++) l.push(ctx.h(it.x + Math.sin(i * 0.785) * R, it.z + Math.cos(i * 0.785) * R));
  const gm = Math.max(WL + 0.3, l.reduce((a, b) => a + b) / 9),
    f = new Frame(it.x, 0, it.z, it.rot),
    y = Math.round((gm + it.h) * 5) / 5, // Wehrgang
    yw = y,
    // andere Mauern, die hier ankommen: [Richtung, Höhe]
    nb = (it.nb || []).map(([a, h]) => [a, Math.round((gm + h) * 5) / 5]),
    H = Math.max(y, ...nb.map((q) => q[1])) + it.up,
    v0 = Math.min(...l, gm, it.fu ?? 99) - 0.9,
    U = [gm + 1.2, { row: 0.36, len: 0.7, brick: false }];
  g.out.obst = [[it.x, it.z, R + 0.3]];
  g.out.top = H + 3;
  g.out.lauf = [f.p(0, y, 0)];
  g.out.mitte = { y: H, w: y };
  if (it.ty === 'holz') return holzturm(Q, it, f, gm, y);
  const eck = it.ty === 'eck' || it.ty === 'knick' || (it.ty === 'warte' && r.is(0.5)),
    poly = it.ty === 'acht' ? 8 : it.ty === 'bastion' ? 5 : 0,
    // Durchlass vom Wehrgang in den Turm
    tor = (m, u, y = yw) => {
      if (lo) return;
      als(g, M.stone, () => {
        g.arc(m, u, y + 1.45, 0.42, 0.62, 0, PI, 7, -0.1, 0.13, () => vary(r, Q.lt, 0.12));
        for (const s of [-1, 1]) g.hx(m, u + s * 0.52 - 0.1, u + s * 0.52 + 0.1, y, y + 1.45, -0.1, 0.12, vary(r, Q.lt, 0.12));
      });
      als(g, M.wood, () => {
        g.hx(m, u - 0.42, u + 0.42, y, y + 1.5, 0, 0.09, vary(r, PAL.wood[1], 0.1));
        g.hq(m, u - 0.42, u + 0.42, u - 0.2, u + 0.2, y + 1.5, y + 1.84, 0, 0.09, vary(r, PAL.wood[1], 0.1));
      });
    },
    slit = (m, u, v, q = r, k = 'slit') => lo || P.win(g, m, u, v, k === 'slit' ? 0.36 : 0.5, 0.88, q, { kind: k, frame: Q.lt });
  // Tür zur Stadt im Erdgeschoss
  const tuer = lo ? null : turmtuerY(it, ctx, f, eck ? R * 0.94 : R, y);
  if (it.ty === 'knick') {
    const S = rectSides(f, R, R, 0);
    S.forEach((s, i) => mw(Q, s, s.L, v0, y, [], Q.R(i, 2), { row: 0.36, len: 0.8 }));
    if (it.gm !== undefined) {
      eckwarte(Q, f, y, R, r);
      return g;
    }
    als(g, M.stone, () => {
      g.box(f, 0, y - 0.15, 0, 2 * R + 0.2, 0.2, 2 * R + 0.2, vary(r, Q.lt, 0.1));
      g.box(f, 0, y + 0.05, R * 0.55, 2 * R + 0.12, 1.45, R * 0.9 + 0.1, P.stoneC(r, Q.sc));
      P.merlon(g, boxMap(f), -R - 0.05, 2 * R + 0.1, y + 1.5, R * 0.1, R + 0.1, vary(r, Q.lt, 0.1), 1);
    });
  } else if (eck) {
    const w = R * 0.94;
    rectSides(f, w, w, 0).forEach((s, i) => {
      const q = Q.R(i, 2),
        d = [0, PI / 2, PI, -PI / 2][i];
      mw(Q, s, s.L, v0, U[0], [], q, U[1]);
      mw(Q, s, s.L, U[0], H, [], q);
      if (!lo) {
        P.quoins(g, s, 0, 1, v0, H, Q.lt, q);
        P.quoins(g, s, s.L, -1, v0, H, Q.lt, q);
        als(g, M.stone, () => g.hx(s, -0.1, s.L + 0.1, y - 0.1, y + 0.08, -0.05, 0.14, vary(q, Q.lt, 0.1)));
      }
      const n = nb.find((q) => Math.cos(q[0] - it.rot - d) > 0.76);
      if (n) return tor(s, s.L / 2, n[1]);
      if (it.na.some((a) => Math.cos(a - it.rot - d) > 0.76)) return tor(s, s.L / 2);
      const da = i === 2 && tuer !== null,
        // Scharten, die hinter der Tür lägen
        S = (v) => (da && v < tuer + 2.9 ? weg(g, () => slit(s, s.L / 2, v, q)) : slit(s, s.L / 2, v, q));
      if (da) turmtuer(Q, s, s.L / 2, tuer, y);
      S(gm + Math.min(1.9, it.h * 0.4));
      if (it.h > 4.4) S(gm + it.h * 0.68);
      if (it.up > 1.2) slit(s, s.L / 2, H - 1.35, q, 'arch');
      if (it.up > 3.4) slit(s, s.L / 2, H - 3.2, q);
    });
    if (Q.art === 'back' && !lo) rectSides(f, w, w, 0).forEach((s) => glasband(Q, s, gm + 1.3, H - 0.4, r));
    krone(Q, it, f, H, w, 0, true, r);
  } else if (it.ty === 'halb') {
    const b = Math.max(it.th + 0.1, R * 0.62),
      m = dMap(f, R, b),
      B = boxMap(f),
      fl = [y, ...(it.h > 3.8 ? [gm + it.h * 0.5] : [])];
    // Steine durch die ganze Dicke: von innen genauso gemauert
    mw(Q, m, m.L, v0, U[0], [], Q.R(1, 2), { ...U[1], thru: 0.42 });
    mw(Q, m, m.L, U[0], H, [], Q.R(2, 2), { thru: 0.42 });
    if (!lo && it.gm === undefined) schale(Q, f, R, b, gm, fl.at(-1), 0.42);
    // Schmalseiten hinten
    als(g, M.stone, () => {
      for (const s of [-1, 1])
        for (let v = v0, i = 0; v < H - 0.05; i++) {
          const e = Math.min(H, v + (lo ? 2 : r.r(0.34, 0.5)));
          g.box(f, s * (R - 0.19), v + 0.005, -b + (i % 2 ? 0.14 : 0.2), 0.5, e - v - 0.01, i % 2 ? 0.4 : 0.55, vary(r, Q.lt, 0.14));
          v = e;
        }
    });
    // Holzböden im offenen Rücken, Leiter und Licht
    als(g, M.wood, () => {
      for (const v of fl) {
        for (let i = 0, n = lo ? 1 : 5; i < n; i++) g.hx(B, -R + 0.2, R - 0.2, v - 0.1, v, lerp(-b + 0.05, R * 0.6, i / n) + 0.01, lerp(-b + 0.05, R * 0.6, (i + 1) / n) - 0.01, vary(r, PAL.wood[r.i(3)], 0.14));
        g.hx(B, -R + 0.1, R - 0.1, v - 0.28, v - 0.08, -b, -b + 0.18, vary(r, Q.tc, 0.1));
        if (!lo) for (const h of [0.5, 0.94]) g.hx(B, -R + 0.3, R - 0.3, v + h, v + h + 0.07, -b + 0.05, -b + 0.12, vary(r, Q.tc, 0.1));
      }
      if (!lo) {
        const t1 = (fl[1] ?? y) + 0.6,
          A = (e, t) => f.p(R * 0.4 + e * 0.2, lerp(gm - 0.1, t1, t), lerp(-b - 0.55, -b, t));
        for (const e of [-1, 1]) g.tube(A(e, 0), A(e, 1), 0.035, Q.tc, 4);
        for (let i = 1; i < 10; i++) g.tube(A(-1, i / 10), A(1, i / 10), 0.022, Q.tc, 4);
      }
    });
    if (!lo) {
      licht(g, f.p(-R * 0.3, y - 0.5, -b * 0.4), 3);
      for (let i = 0; i < 5; i++) for (const v of [gm + Math.min(1.8, it.h * 0.38), y + 0.55]) slit(m, ((i + 0.5) / 5) * m.L, v);
      sims(Q, m, y - 0.12, r);
    }
    if (it.top === 'kegel') {
      kegel(Q, f, H - 0.06, R + 0.42, R * r.r(1.7, 2.5), r, { fl: r.p([0.1, 0.26]), flag: r.is(0.5) ? Q.pt : null });
      als(g, M.wood, () => g.hx(B, -R, R, H - 0.25, H - 0.02, -b * 0.4, -b * 0.4 + 0.2, Q.tc));
    } else {
      zinnen(Q, m, m.L, H, r, { w: 0.6, gap: 0.42, h: 1.25, out: 0.16 });
      boden(Q, f, R - 0.1, H - 0.02, r, 0);
      if (r.is(0.55)) P.banner(g, f, 0, H, R * 0.2, r.is(0.6) ? Q.pt : Q.pt2, 2.9, 1.3);
    }
  } else {
    const bas = it.ty === 'bastion' || it.ty === 'rondell',
      m = rMap(f, R, it.art === 'bast' ? 0.17 * (H - v0) : it.art === 'hoch' ? 0.35 : bas ? 0.25 : r.r(0.06, 0.16), v0, H, poly),
      u0 = (a) => ((((a - it.rot) / TAU) % 1) + 1) % 1 * m.L,
      n = bas ? 5 : 6;
    mw(Q, m, m.L, v0, U[0], [], Q.R(1, 2), U[1]);
    mw(Q, m, m.L, U[0], H, [], Q.R(2, 2));
    if (!lo) sims(Q, m, y - (bas ? 0.7 : 0.12), r);
    if (!bas) for (const a of it.na) tor(m, u0(a));
    for (const [a, y] of nb) tor(m, u0(a), y);
    if (Q.art === 'back' && !lo) glasband(Q, m, gm + 1.3, H - 0.5, r);
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < n; i++) {
        const u = ((i + (k ? 0.5 : 0)) / n) * m.L + 0.01,
          v = k ? H - 1.55 : gm + Math.min(1.9, it.h * 0.42),
          d = Math.min(9, ...it.na.map((a) => Math.abs((((u - u0(a)) % m.L) + m.L * 1.5) % m.L - m.L / 2)));
        if (d < (k ? (it.up > 2.2 ? 0 : 1) : it.th + 0.4) || (k && !bas && v < y - 0.4)) continue;
        const S = () => slit(m, u, v, r, k && it.up > 2 && r.is(0.5) ? 'arch' : 'slit');
        !k && tuer !== null && Math.abs(u - m.L / 2) < 1 ? weg(g, S) : S();
      }
    if (tuer !== null) turmtuer(Q, m, m.L / 2, tuer, y);
    krone(Q, it, f, H, R, poly, false, r);
    if (!lo && !bas && r.is(0.25)) P.ivy(g, { at: (u, v, o) => m.at(u, gm + v, o) }, m.L, it.h * 0.8, r, false, tuer === null ? [] : [{ u: m.L / 2, w: 1.7, v: tuer - gm - 0.3, h: 2.9 }]);
  }
  return g;
}
// Scharwachtturm: rundes Türmchen, das an der Mauerecke auskragt
function eckwarte(Q, f, y, R, r) {
  const { g, lo } = Q,
    c = f.sub(0, 0, R * 0.75),
    w = 0.86,
    a = y - 0.7,
    H = y + r.r(2.1, 2.9),
    m = roundMap(c, w, w, 1, 0);
  als(g, M.stone, () => {
    g.box(f, 0, y - 0.15, 0, 2 * R + 0.1, 0.17, 2 * R + 0.1, vary(r, Q.lt, 0.1));
    for (let i = 0; i < 5; i++) g.cyl(c, 0, a - 1.2 + i * 0.25, 0, 0.16 + i * 0.13, 0.3 + i * 0.13, 0.26, lo ? 7 : 11, vary(r, i % 2 ? Q.lt : Q.sc, 0.1), 0, false);
  });
  mw(Q, m, m.L, a, H, [], r, { row: 0.26, len: 0.42 });
  if (!lo) {
    sims(Q, m, y + 0.62, r);
    for (const u of [-1.05, 0, 1.05]) P.win(g, m, u * w, H - 1.15, 0.34, 0.75, r, { kind: 'slit', frame: Q.lt });
  }
  kegel(Q, c, H - 0.05, w + 0.32, r.r(1.9, 2.7), r, { fl: 0.2, flag: r.is(0.35) ? Q.pt : null });
}
// Oberer Abschluss eines Turms: Kegel, Zeltdach, Giebel, Fachwerkstube oder Zinnen
function krone(Q, it, f, H, w, poly, eck, r) {
  if (it.top === 'helm') {
    it = { ...it, top: 'zinnen' };
    Q = { ...Q, helm: true };
  }
  const { g, lo } = Q,
    top = it.top,
    tc = Q.tc,
    fl = r.is(0.45) ? (r.is(0.7) ? Q.pt : Q.pt2) : null;
  if (top === 'zinnen') {
    const o = { w: 0.62, gap: 0.42, h: 1.3, out: 0.2, slit: false };
    if (eck) {
      for (const s of rectSides(f, w, w, 0)) zinnen(Q, { at: (u, v, a) => s.at(u - 0.2, v, a) }, s.L + 0.4, H, r, o);
      als(g, M.wood, () => g.box(f, 0, H - 0.12, 0, 2 * w, 0.13, 2 * w, vary(r, PAL.wood[1], 0.1)));
    } else {
      const m = P.polyMap(f, w, w, 1, 0, poly);
      zinnen(Q, { ...m, round: 1 }, m.L, H, r, o);
      boden(Q, f, w, H, r, poly);
    }
    if (it.ty === 'bastion' || it.ty === 'rondell') {
      if (!lo && it.art === 'bast') for (const a of it.ty === 'rondell' ? [-0.95, 0, 0.95] : [-1.26, 0, 1.26]) kanone(g, f.sub(Math.sin(a) * (w - 1.75), H + 0.02, Math.cos(a) * (w - 1.75), a), r);
      if (!lo) {
        // Feuerkorb und Vorräte
        const c = f.sub(0.6, H + 0.02, -0.7);
        for (let i = 0; i < 3; i++) g.tube(c.p(Math.sin(i * 2.1) * 0.35, 0, Math.cos(i * 2.1) * 0.35), c.p(Math.sin(i * 2.1) * 0.12, 0.85, Math.cos(i * 2.1) * 0.12), 0.03, IRON, 4);
        g.cyl(c, 0, 0.75, 0, 0.18, 0.3, 0.28, 8, IRON);
        g.sphere(c.p(0, 1.05, 0), 0.22, 0.24, 0.22, hex(0xffa030), K.glow, 7, 5);
        g.out.lamps.push([c.x, c.z, 6, c.y + 1]);
        mini.barrel(g, f.sub(-1, H + 0.02, -0.8), r);
        mini.crate(g, f.sub(-1.3, H + 0.02, 0.1, 0.4), r);
        mini.sack(g, f.sub(1.4, H + 0.02, 0.2), r);
      }
      P.banner(g, f, 0, H, 0.3, Q.pt, 3.6, 1.6);
    } else if (!lo && Q.art !== 'alt' && (Q.helm || (r.is(0.4) && w > 1.6))) {
      // Helm hinter den Zinnen
      const m = roundMap(f, w * 0.6, w * 0.6, 1, H);
      P.plaster(g, m, m.L, 0, 1.55, [], Q.pc, r, 0.6);
      for (let i = 0; i < 8; i++) g.hx(m, (i / 8) * m.L - 0.06, (i / 8) * m.L + 0.06, 0, 1.55, -0.02, 0.05, tc);
      kegel(Q, f, H + 1.5, w * 0.6 + 0.34, w * 1.7, r, { flag: fl });
    } else P.banner(g, f, 0, H, 0, r.is(0.6) ? Q.pt : Q.pt2, 3, 1.35);
  } else if (top === 'stube') {
    // Wachstube aus Fachwerk, kragt aus
    const w2 = w + 0.34,
      h = 2.15,
      S = eck ? rectSides(f, w2, w2, H) : [P.polyMap(f, w2, w2, h, H, poly)];
    if (!eck) boden(Q, f, w2 * (poly ? 0.97 : 1), H + 0.02, r, poly);
    S.forEach((s, i) => fachwerk(Q, s, h, Q.R(i, 21), it.seed % 8, eck ? 0.75 : 0.6, !eck));
    if (eck) dach(Q, f, { L: 2 * w2, D: w2, y: H + h, p: r.r(1.15, 1.7), hip: r.p([1, 1, 0.5]), mat: 'fach' }, r);
    else kegel(Q, f, H + h - 0.05, w2 + 0.42, (w2 + 0.4) * r.r(1.5, 2.3), r, { poly, flag: fl, fl: r.p([0.12, 0.28]) });
  } else if (top === 'giebel') {
    const ff = f.sub(0, 0, 0, r.is(0.5) ? PI / 2 : 0);
    dach(Q, ff, { L: 2 * w, D: w, y: H, p: r.r(1.3, 1.7), hip: 0, gable: 1, mat: 'stein', pc: Q.z ? Q.bc : Q.sc, ox: 0.03 }, r);
    if (fl) P.banner(g, ff, w - 0.2, H + w * 1.5, 0, fl, 2, 1.1);
  } else if (eck) {
    const p = r.r(1.5, 2.4);
    dach(Q, f, { L: 2 * w, D: w, y: H, p, hip: 1, ox: 0.35 }, r);
    if (fl) P.banner(g, f, 0, H + p * w, 0, fl, 1.9, 1.1);
  } else {
    if (!lo)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        g.tube(f.p(Math.sin(a) * w, H - 0.5, Math.cos(a) * w), f.p(Math.sin(a) * (w + 0.36), H - 0.03, Math.cos(a) * (w + 0.36)), 0.055, tc, 4);
      }
    kegel(Q, f, H - 0.06, w + 0.45, (w + 0.4) * r.r(1.7, 2.7), r, { poly, flag: fl, fl: r.p([0.1, 0.24, 0.32]) });
  }
}
// Eine Fachwerkwand auf Kragbalken. rund: ringsum laufende Fläche
function fachwerk(Q, s, h, q, style, hell, rund, blank = false) {
  const { g, lo, tc } = Q,
    n = Math.max(1, Math.round(s.L / 1.5)),
    z = rund ? 10 : 1;
  als(g, M.wood, () => {
    if (lo) for (let k = 0; k < z; k++) g.hx(s, (k * s.L) / z, ((k + 1) * s.L) / z, -0.24, 0.02, -0.3, 0.05, tc);
    else
      for (let k = 0, c = Math.round(s.L / 0.6); k < c; k++) {
        const u = ((k + 0.5) * s.L) / c;
        g.hx(s, u - 0.07, u + 0.07, -0.24, 0.02, -0.55, 0.05, vary(q, tc, 0.1));
        if (k % 2 === 0) g.tube(s.at(u, -0.8, -0.36), s.at(u, -0.2, -0.03), 0.05, tc, 4);
      }
  });
  P.plaster(g, s, s.L, 0, h, [], Q.pc, q, rund ? s.L / n / 2 : 9);
  if (lo)
    return als(g, M.wood, () => {
      for (let k = 0; k <= n * 2; k++) {
        const u = clamp((k * s.L) / n / 2, 0.06, s.L - 0.06);
        g.hx(s, u - 0.07, u + 0.07, 0, h, -0.02, 0.05, tc);
      }
    });
  const bays = [...Array(n)].map((_, k) => ({ w: s.L / n, u: ((k + 0.5) * s.L) / n, blank: blank || !q.is(hell), sill: 0.78 }));
  P.timber(g, s, s.L, h, bays, tc, q, rund ? style % 4 : style);
  if (rund) for (let k = 0; k < n; k++) for (const v of [0, h - 0.15]) g.hx(s, (s.L * k) / n, (s.L * (k + 1)) / n, v, v + 0.15, -0.02, 0.09, tc);
  for (const b of bays) if (!b.blank) P.win(g, s, b.u, 0.83, 0.64, 0.88, q, { frame: tc, box: q.is(0.2) });
}
// ---------- Tor ----------
export function fortg(it, ctx) {
  const Q = kit(it, ctx),
    { g, r, lo } = Q,
    f = new Frame(it.x, 0, it.z, it.rot),
    hs = [-1, -0.5, 0, 0.5, 1].flatMap((u) =>
      [-1, 0, 1].map((v) => {
        const p = f.p(u * it.w * 0.5, 0, v * 1.6);
        return ctx.h(p[0], p[2]);
      }),
    ),
    gm = Math.max(WL + 0.35, hs.reduce((a, b) => a + b) / hs.length),
    yb = Math.max(it.y < -8 ? gm : it.y, WL + 0.35), // Straße im Tor
    y = Math.round((gm + it.h) * 5) / 5,
    v0 = Math.min(...hs, yb, it.fu ?? 99) - 0.9,
    w = it.gw,
    fo = it.fo,
    klein = fo === 'klein' || fo === 'vor';
  g.out.obst = [];
  g.out.lauf = [f.p(-w / 2 - 0.4, y, 0), f.p(w / 2 + 0.4, y, 0)];
  if (fo === 'holz' || fo === 'holzklein') {
    bohlen(Q, it, f, yb, 1.05, ctx);
    return holztor(Q, it, f, yb, y, v0);
  }
  const oh = clamp(w * 0.5 + 1.75, 2.5, 3.7), // Höhe des Durchgangs
    R = w / 2,
    sp = yb + oh - R,
    dz = { turm: 1.95, haus: 1.7, doppel: 1.55, portal: 2.1 }[fo] || it.th + 0.12,
    hw = R + { doppel: 0.7, turm: 1.05, haus: 1.15, klein: 0.45, vor: 0.95, portal: 1.5 }[fo],
    top = Math.max(y + (fo === 'turm' ? it.h * 0.55 + r.r(1.2, 2.6) : { klein: 0.1, vor: 0.5, portal: 0.25 }[fo] ?? 0.7), yb + oh + (fo === 'turm' ? 3 : klein ? 0.55 : fo === 'portal' ? 0.9 : 1.15)),
    S = rectSides(f, hw, dz, 0),
    ops = [{ u: hw, w, v: v0, h: yb + oh - v0, arch: true }],
    front = { at: (u, v, o) => f.p(u, v, dz + o) },
    back = { at: (u, v, o) => f.p(-u, v, -dz - o) },
    block = (x, z, R) => {
      const p = f.p(x, 0, z);
      g.out.obst.push([p[0], p[2], R]);
    };
  for (const s of [-1, 1]) for (let z = -dz; z <= dz; z += 0.5) block(s * (R + 0.42), z, 0.36);
  // Körper: Vorder- und Rückwand mit Bogen, Seiten, Wände im Durchgang
  S.forEach((s, i) => {
    const q = Q.R(i, 2),
      v = Math.max(v0, i % 2 ? y : v0);
    mw(Q, s, s.L, v0, top, i % 2 ? [] : ops, q, { row: 0.33, len: 0.62 });
    if (!lo && !klein) for (const e of [0, 1]) P.quoins(g, s, e * s.L, e ? -1 : 1, v, top, Q.lt, q);
  });
  for (const s of [-1, 1]) mw(Q, { at: (u, v, o) => f.p(s * (R - o), v, s * (u - dz)) }, 2 * dz, v0, sp + R * 0.3, [], Q.R(s + 5, 2), { row: 0.36, len: 0.7, brick: false });
  als(g, M.stone, () => {
    // Tonnengewölbe, Bögen und Gewände
    g.arc(boxMap(f), 0, sp, R - 0.04, R + 0.1, 0, PI, lo ? 8 : 12, -dz + 0.1, dz - 0.1, () => vary(r, Q.sc.map((c) => c * 0.8), 0.12));
    for (const m of [front, back]) {
      g.arc(m, 0, sp, R - 0.06, R + 0.42, 0, PI, Math.round(R * 7), -0.35, 0.15, () => vary(r, Q.lt, 0.16));
      if (!lo) g.hq(m, -0.2, 0.2, -0.28, 0.28, sp + R - 0.1, sp + R + 0.55, -0.2, 0.24, vary(r, Q.lt, 0.06));
      for (const s of [-1, 1])
        for (let v = v0, i = 0; v < sp - 0.05; v += 0.44, i++) {
          const x = s * (R - 0.03),
            e = x + s * (i % 2 ? 0.28 : 0.46);
          g.brick(m, Math.min(x, e), Math.max(x, e), v, Math.min(sp, v + 0.43), -0.3, 0.13, vary(r, Q.lt, 0.15));
        }
    }
    if (!lo) for (let z = -dz - 0.1; z < dz; z += 0.45) for (let x = -R; x < R - 0.05; x += 0.5) g.hx(boxMap(f), x + 0.012, Math.min(R, x + 0.49), yb - 0.15, yb + 0.015 + r() * 0.02, z + 0.012, z + 0.44, vary(r, Q.lt, 0.2));
  });
  g.out.tor = { x: f.x, y: yb, z: f.z, r: f.r, w, oh, dz, gross: !klein };
  g.out.mitte = { y: top, w: y };
  g.out.top = top + 4;
  if (!lo) {
    if (fo !== 'doppel') for (const s of [-1, 1]) for (const m of [front, back]) fackel(g, m, s * (R + (klein ? 0.3 : 0.72)), yb + 1.75);
    if (!klein) wappen(Q, front, 0, Math.min(top - 0.75, sp + R + 1.05), 0.42, r, 0.16);
  }
  if (klein) {
    if (fo === 'vor' || r.is(0.5)) for (const i of [0, 2]) zinnen(Q, S[i], S[i].L, top, r, { h: 1.05, low: 0.4, w: 0.7, gap: 0.45, out: 0.12, slit: false });
    else dach(Q, f, { L: 2 * hw, D: dz, y: top, p: 1.2, gable: 1, mat: 'stein', pc: Q.sc, ox: 0.03 }, r);
    if (fo === 'vor')
      for (const s of [-1, 1]) {
        const c = f.sub(s * (hw + 0.1), 0, 0.2),
          m = rMap(c, 0.8, 0.06, v0, top + 0.5, 0);
        mw(Q, m, m.L, v0, top + 0.5, [], r);
        kegel(Q, c, top + 0.45, 1.12, 1.9, r, { flag: r.is(0.5) ? Q.pt : null });
        block(s * (hw + 0.1), 0.2, 1.05);
      }
  } else if (fo === 'portal') {
    portal(Q, S, front, f, R, hw, dz, yb, sp + R, top, r);
  } else if (fo === 'doppel') {
    const RT = 1.5,
      poly = r.p([0, 0, 8]),
      hh = Math.max(y, top) + r.r(1.4, 2.4),
      kr = { ...it, top: Q.art === 'hoch' ? r.p(['zinnen', 'helm']) : r.p(['kegel', 'kegel', 'stube', 'zinnen']) },
      un = r.p([0, 0, 0.7]);
    for (const s of [-1, 1]) {
      const x = s * (R + RT + 0.05),
        c = f.sub(x, 0, 0.55),
        H = hh + (s > 0 ? un : 0),
        m = rMap(c, RT, 0.12, v0, H, poly),
        q = Q.R(s + 9, 2);
      mw(Q, m, m.L, v0, gm + 1.3, [], q, { row: 0.36, len: 0.7, brick: false });
      mw(Q, m, m.L, gm + 1.3, H, [], q);
      block(x, 0.55, RT + 0.3);
      if (!lo) {
        sims(Q, m, y - 0.1, q);
        for (let i = 0; i < 7; i++)
          for (const v of [gm + it.h * 0.42, H - 1.5])
            if (i || v > y) if (v > y || Math.cos((i / 7) * TAU) > -0.1) P.win(g, m, (i / 7) * m.L, v, 0.38, 0.9, q, { kind: v > y && it.seed % 2 ? 'arch' : 'slit', frame: Q.lt });
        P.drape(g, m, 0, y - 0.35, 0.75, Math.min(1.9, it.h * 0.42), s > 0 ? Q.pt : Q.pt2, q, 0.24);
        fackel(g, m, (s > 0 ? m.L : 0) - s * 0.95, yb + 1.9);
        fackel(g, back, -s * (R + 0.35), yb + 1.9);
      }
      krone({ ...Q, R: (...a) => rng(it.seed, s + 40, ...a) }, kr, c, H, RT, poly, false, rng(it.seed, 77)); // beide Türme gleich gekrönt
    }
    // Mitte: Zinnen oder ein Fachwerkhaus
    if (it.seed % 5 < 2 || Q.art === 'hoch') {
      for (const i of [0, 2]) zinnen(Q, S[i], S[i].L, top, r, { out: i ? 0.12 : 0.38, h: 1.3 });
      als(g, M.wood, () => g.box(f, 0, top - 0.12, 0, 2 * hw, 0.13, 2 * dz, PAL.wood[1]));
    } else torstube(Q, it, f, top, hw, dz, r, 0.25);
  } else if (fo === 'turm') {
    if (!lo) {
      als(g, M.stone, () => {
        for (const v of [yb + oh + 1.6, top - 0.05]) for (const s of S) g.hx(s, -0.14, s.L + 0.14, v, v + 0.2, -0.1, 0.17, vary(r, Q.lt, 0.1));
      });
      S.forEach((s, i) => {
        for (let v = yb + oh + 2.1; v < top - 1.3; v += 2) if (i % 2 === 0 || v > y + 0.6) for (const u of i % 2 ? [0.5] : [0.3, 0.7]) P.win(g, s, s.L * u, v, 0.55, 1.05, r, { kind: 'arch', frame: Q.lt });
        if (i % 2 === 0) for (const e of [0.15, 0.85]) P.drape(g, s, s.L * e, yb + oh + 1.35, 0.5, 1.5, e < 0.5 ? Q.pt : Q.pt2, r, 0.2);
      });
    }
    const k = Q.art === 'back' ? 1 : Q.art === 'hoch' || (Q.art === 'alt' && it.seed % 2) ? 0 : it.seed % 4;
    if (Q.art === 'back' && !lo) for (const s of S) glasband(Q, s, yb + oh + 1.2, top - 0.3, r);
    if (k === 0) {
      for (const s of S) zinnen(Q, { at: (u, v, a) => s.at(u - 0.2, v, a) }, s.L + 0.4, top, r, { out: 0.2, h: 1.25, w: 0.7, gap: 0.45, slit: false });
      als(g, M.wood, () => g.box(f, 0, top - 0.12, 0, 2 * hw, 0.13, 2 * dz, PAL.wood[1]));
      P.banner(g, f, 0, top, 0, Q.pt, 3.8, 1.7);
    } else if (k === 1) {
      dach(Q, f, { L: 2 * hw, D: dz, y: top, p: 1.55, gable: 1, mat: 'stein', pc: Q.z ? Q.bc : Q.sc, ox: 0.03 }, r);
      P.banner(g, f, hw - 0.3, top + dz * 1.7, 0, Q.pt, 2.2, 1.2);
    } else torstube(Q, it, f, top, hw, dz, r, 0.35, k === 2 ? 1 : 0.5);
  } else {
    // Torhaus: Fachwerkgeschoss mit Ecktürmchen
    torstube(Q, it, f, top, hw, dz, r, 0.3);
    for (const s of [-1, 1]) {
      const c = f.sub(s * (hw + 0.1), 0, dz + 0.1),
        R1 = 0.68,
        a = top - 1.5,
        H = top + 2.5,
        m = roundMap(c, R1, R1, 1, 0);
      als(g, M.stone, () => {
        for (let i = 0; i < 4; i++) g.cyl(c, 0, a - 1 + i * 0.26, 0, 0.12 + i * 0.14, 0.26 + i * 0.14, 0.27, lo ? 7 : 10, vary(r, Q.lt, 0.1), 0, false);
      });
      mw(Q, m, m.L, a, H, [], r, { row: 0.24, len: 0.4 });
      if (!lo) for (const u of [0, s * 1.2]) for (const v of [a + 0.7, H - 1.1]) P.win(g, m, u, v, 0.32, 0.65, r, { kind: 'slit', frame: Q.lt });
      kegel(Q, c, H - 0.05, R1 + 0.3, 2.1, rng(it.seed, 78), { flag: s > 0 ? Q.pt : null });
    }
  }
  bohlen(Q, it, f, yb, dz, ctx);
  // Zugketten über dem Graben
  if (it.mo && !it.low && !it.zw && it.kette !== 0)
    for (const s of [-1, 1]) {
      const a = f.p(s * (R + 0.15), yb + oh + 0.25, dz + 0.1),
        b = f.p(s * (it.pw / 2 + 0.05), yb + 0.45, dz + 4.3),
        n = lo ? 4 : 16,
        q = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * PI) * 0.35, lerp(a[2], b[2], t)];
      for (let i = 0; i < n; i++) g.tube(q(i / n), q((i + 0.8) / n), i % 2 ? 0.045 : 0.03, IRON, 4);
    }
  return g;
}
// Tor ohne Straße am Graben: eine Bohlenbrücke bis ans andere Ufer
function bohlen(Q, it, f, yb, dz, ctx) {
  if (!it.mo || it.y > -8 || (it.zw && !it.low)) return;
  const { g, lo } = Q,
    r = Q.R(91),
    m = boxMap(f),
    w = it.pw / 2 + 0.25,
    z1 = it.th + 7.8 + (it.art === 'bast' ? 1 : it.art === 'erd' ? 2.6 : 0),
    p = f.p(0, 0, z1),
    y1 = Math.max(ctx.h(p[0], p[2]) + 0.06, WL + 0.3),
    y = (z) => lerp(yb + 0.03, y1, clamp((z - dz) / (z1 - dz), 0, 1)),
    t = () => vary(r, PAL.timber[1], 0.14);
  als(g, M.wood, () => {
    for (let z = dz; z < z1; z += lo ? 1 : 0.27) g.hx(m, -w - r() * 0.08, w + r() * 0.08, y(z) - 0.1, y(z) + r() * 0.02, z, z + (lo ? 0.99 : 0.25), vary(r, PAL.wood[r.i(3)], 0.16));
    for (const s of [-1, 1]) {
      g.tube(f.p(s * w * 0.8, y(dz) - 0.2, dz), f.p(s * w * 0.8, y1 - 0.2, z1), 0.13, t(), 5);
      for (let z = dz + 0.7, a = null; z < z1; z += 1.7) {
        const u = s * (w + 0.02);
        g.hx(m, u - 0.06, u + 0.06, y(z) - 2.6, y(z) + 0.95, z - 0.06, z + 0.06, t());
        if (a !== null) for (const v of [0.5, 0.88]) g.tube(f.p(u, y(a) + v, a), f.p(u, y(z) + v, z), 0.045, t(), 4);
        a = z;
      }
    }
  });
}
// Festungstor: Halbsäulen, Gebälk, Giebel mit Wappen, Kugeln
function portal(Q, S, m, f, R, hw, dz, yb, bo, top, r) {
  const { g, lo } = Q,
    lt = () => vary(r, Q.lt, 0.08),
    y = Math.max(bo + 0.35, top - 0.35);
  als(g, M.stone, () => {
    for (const s of [-1, 1])
      for (const x of [R + 0.62, R + 1.22]) {
        const u = s * x;
        g.hx(m, u - 0.26, u + 0.26, yb - 0.6, yb + 0.5, -0.05, 0.42, lt());
        for (let v = yb + 0.5, k = 0; v < y - 0.25; v += 0.36, k++) {
          const e = Math.min(y - 0.25, v + 0.35),
            w = k % 2 ? 0.17 : 0.22;
          g.brick(m, u - w, u + w, v, e, -0.05, k % 2 ? 0.25 : 0.32, lt());
        }
        g.hx(m, u - 0.27, u + 0.27, y - 0.25, y, -0.05, 0.38, lt());
      }
    for (const [v, h, o] of [[y, 0.2, 0.4], [y + 0.2, 0.26, 0.3], [y + 0.46, 0.14, 0.5]]) g.hx(m, -R - 1.55, R + 1.55, v, v + h, -0.3, o, lt());
    // Dreiecksgiebel
    const a = R + 1.5,
      h = a * 0.42,
      b = y + 0.6;
    g.hq(m, -a, a, -0.05, 0.05, b, b + h, -0.25, 0.2, vary(r, Q.sc, 0.05));
    for (const s of [-1, 1]) g.hq(m, ...(s > 0 ? [a - 0.35, a + 0.12, -0.02, 0.2] : [-a - 0.12, -a + 0.35, -0.2, 0.02]), b, b + h + 0.12, -0.3, 0.42, lt());
    for (const [x, v] of [[-a + 0.1, b + 0.1], [a - 0.1, b + 0.1], [0, b + h + 0.12]]) {
      g.hx(m, x - 0.17, x + 0.17, v, v + 0.3, -0.15, 0.2, lt());
      g.sphere(m.at(x, v + 0.52, 0.02), 0.24, 0.24, 0.24, Q.lt, 0, 9, 6);
    }
  });
  wappen(Q, m, 0, y + 0.6 + (R + 1.5) * 0.17, 0.36, r, 0.22);
  for (const i of [0, 2]) zinnen(Q, i ? S[i] : { at: (u, v, o) => S[0].at(u, v, o - 0.3) }, S[i].L, top, r, {});
  als(g, M.stone, () => g.box(f, 0, top - 0.12, 0, 2 * hw, 0.13, 2 * dz, lt()));
  if (!lo) P.banner(g, f, hw - 0.4, top, -dz + 0.6, Q.pt, 3.4, 1.5);
}
// Fachwerkgeschoss über dem Tor
function torstube(Q, it, f, y, hw, dz, r, over = 0.3, hip = null) {
  const a = hw + (over > 0.3 ? over : 0.05),
    b = dz + over,
    h = 2.2,
    q = it.seed % 8;
  rectSides(f, a, b, y).forEach((s, i) => fachwerk(Q, s, h, Q.R(i, 23), q, 1, false, i % 2 === 1));
  dach(Q, f, { L: 2 * a, D: b, y: y + h, p: r.r(1.15, 1.45), hip: hip ?? r.p([0, 0.5, 1, 0]), mat: 'fach', style: q, gable: r.p([0, 2, 3]), ox: 0.4, winr: 1 }, r);
  P.banner(Q.g, f, (r.is(0.5) ? 1 : -1) * a * 0.55, y + h + b * 0.9, 0, Q.pt, 2.6, 1.3);
}
// Stadtwappen: geteilter Schild mit goldenem Rand
export function wappen(Q, m, u, v, s, r, o) {
  const { g } = Q,
    A = Q.pt,
    B = r.is(0.5) ? HELL : Q.pt2,
    E = [[1, 1], [1, 0.1], [0.72, -0.62], [0, -1.15]],
    pt = (x, y, k, d) => m.at(u + x * s * k, v + y * s * k, o + d);
  als(g, 0, () => {
    for (const [k, d, c] of [[1.17, 0, GOLD], [1, 0.05, null]])
      for (const e of [-1, 1]) for (let j = 0; j < 3; j++) g.quad(pt(0, 1, k, d), pt(e * E[j][0], E[j][1], k, d), pt(e * E[j + 1][0], E[j + 1][1], k, d), pt(0, j < 2 ? 0 : -0.5, k, d), c || (e < 0 ? A : B));
    for (const [x, y, c] of [[-0.45, 0.3, GOLD], [0.45, -0.15, A], [0.45, 0.6, A]]) g.sphere(pt(x, y, 1, 0.07), s * 0.2, s * 0.2, 0.03, c, 0, 7, 4);
  });
}
// ---------- Holz: Palisade, Turm, Tor ----------
function palisade(Q, it, m, L, gr) {
  const { g, lo } = Q,
    r = Q.R(1),
    h = it.h,
    st = lo ? 0.42 : 0.31,
    w = 1.05,
    n = Math.max(1, Math.round(L / 1.9)),
    up = Math.max(1, h - 1.25),
    t = () => vary(r, Q.tc, 0.13),
    gy = (u) => Math.max(gr(clamp(u, 0, L), -0.2), WL - 0.2);
  g.out.obst = [];
  g.out.dam = 1;
  g.out.lauf = [];
  g.out.bau = { hw: 0.5, H: h };
  for (let u = 0.3; u <= L; u += 0.6) {
    const p = m.at(u, 0, -0.3);
    g.out.obst.push([p[0], p[2], 0.55]);
  }
  als(g, M.wood, () => {
    for (let u = st / 2; u < L; u += st) {
      const y = gr(u, -0.2) - 0.6,
        f = new Frame(...m.at(u, y, -0.2 + r.r(-0.04, 0.04))),
        H = gy(u) - y + h * r.r(0.94, 1.07),
        c = vary(r, PAL.wood[r.i(4)], 0.2),
        R = lo ? 0.2 : r.r(0.14, 0.175),
        k = lo ? 5 : 7;
      g.cyl(f, 0, 0, 0, R, R * 0.92, H, k, c, 0, false);
      g.cyl(f, 0, H, 0, R * 0.92, 0.01, 0.38, k, mixc(c, PAL.plaster[1], 0.35), 0, false);
    }
    for (let i = 0; i < n; i++) {
      const a = (i * L) / n,
        b = ((i + 1) * L) / n,
        y = Math.max(gy(a), gy(b), gy((a + b) / 2)) + up,
        u = a + 0.1,
        z = lo ? 1 : 4;
      for (const v of [y - up * 0.55, y + 0.5]) g.hx(m, a, b, v, v + 0.13, -0.47, -0.36, t());
      // Wehrgang auf Pfosten
      for (let k = 0; k < z; k++) g.hx(m, a - 0.03, b + 0.03, y - 0.07, y + r() * 0.02, -0.42 - (w * (k + 1)) / z + 0.012, -0.42 - (w * k) / z, vary(r, PAL.wood[r.i(3)], 0.15));
      g.hx(m, u - 0.07, u + 0.07, gr(u, -0.42 - w) - 0.4, y + 0.95, -0.42 - w + 0.02, -0.42 - w + 0.16, t());
      g.hx(m, u - 0.06, u + 0.06, y - 0.2, y - 0.06, -0.42 - w, -0.4, t());
      if (!lo) g.beam({ at: (x, v, o) => m.at(u + o, v, -0.32 - w + x) }, 0, y - 0.95, w * 0.75, y - 0.12, 0.09, -0.04, 0.04, t());
      g.hx(m, a, b, y + 0.86, y + 0.94, -0.42 - w + 0.06, -0.42 - w + 0.13, t());
      for (let x = a; x < b; x += 0.5) g.out.lauf.push(m.at(x, y, -0.95));
    }
  });
  g.out.top = gy(L / 2) + h;
  it.an?.forEach((a, i) => a && pforte(Q, it, a, gy(i ? L : 0) + up));
  if (lo || L < 5) return g;
  // Spitze Hindernisse, Schilde, Leiter
  const q = Q.R(3);
  als(g, M.wood, () => {
    if (q.is(0.5))
      for (let u = 1; u < L - 1; u += 0.75) {
        const y = gr(u, 0.9);
        if (y > WL + 0.1) g.tube(m.at(u, y - 0.2, 0.55), m.at(u + 0.1, y + 0.85, 1.55), 0.07, vary(q, PAL.wood[1], 0.2), 5);
      }
    if (it.tr) {
      const u = L * 0.5,
        A = (e, k) => m.at(u + e * 0.22, lerp(gr(u, -2.4), gy(u) + up + 0.8, k), lerp(-2.5, -1.45, k));
      for (const e of [-1, 1]) g.tube(A(e, 0), A(e, 1), 0.04, Q.tc, 5);
      for (let i = 1; i < 11; i++) g.tube(A(-1, i / 11), A(1, i / 11), 0.026, Q.tc, 4);
    }
  });
  als(g, 0, () => {
    for (let u = 1.6; u < L - 1; u += q.r(2.2, 3.6)) {
      const y = gy(u) + h - 0.95,
        c = q.p(PAL.paint),
        c2 = q.is(0.6) ? HELL : c,
        p = (a, k = 0.34) => m.at(u + Math.cos(a) * k, y + Math.sin(a) * k, 0.1);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU,
          b = ((i + 1) / 8) * TAU;
        g.quad(m.at(u, y, 0.13), p(a), p((a + b) / 2), p(b), i % 2 ? c : c2);
      }
      g.sphere(m.at(u, y, 0.14), 0.08, 0.08, 0.08, IRON, 0, 6, 4);
    }
  });
  for (let i = 1; i < n; i += 4) {
    const u = (i * L) / n + 0.1,
      y = gr(u, -1.5);
    fackel(g, { at: (a, v, o) => m.at(a, y + v, -1.47 - o) }, u, 1.9);
  }
  // Unter dem Wehrgang ist es trocken: zwischen den Pfosten liegt, was die Wache braucht
  if (!it.low && it.gm === undefined) {
    const F = [...Array(n)].map((_, i) => ({ u: ((i + 0.5) * L) / n + 0.1, w: L / n - 0.3, y: Math.max(gy((i * L) / n), gy(((i + 1) * L) / n)) + up, k: 0, i }));
    extra(g, it.seed + 1, () =>
      einrichten(Q, it, Q.ctx, F, { at: (u, v, o) => m.at(u, v, -0.4 - o) }, (u, o) => gr(u, -0.4 - o), {
        L,
        nass: () => false,
        belegt: (u, h) => it.tr && Math.abs(u - L / 2) < h + 0.4,
      }),
    );
  }
  return g;
}
// Brüstung aus Brettern um eine Plattform
function bretter(Q, S, r) {
  const { g, lo } = Q;
  for (const s of S) {
    if (lo) {
      g.hx(s, 0, s.L, -0.1, 1.05, -0.05, 0, PAL.wood[1]);
      continue;
    }
    for (let u = 0; u < s.L - 0.05; u += 0.27) g.hx(s, u + 0.01, Math.min(s.L, u + 0.26), -0.1, 1 + r() * 0.12, -0.05, 0.01, vary(r, PAL.wood[r.i(4)], 0.16));
    g.hx(s, -0.05, s.L + 0.05, 0.75, 0.86, -0.11, -0.05, vary(r, Q.tc, 0.14));
  }
}
const strohdach = (Q, it, r) => {
  const rk = r.p(['stroh', 'schindel']);
  return { ...Q, rk, rc: PAL[rk][it.sd % 5] };
};
function holzturm(Q, it, f, gm, y) {
  const { g, lo } = Q,
    r = Q.R(1),
    w = it.r,
    H = y + it.up - 0.4,
    m = boxMap(f),
    c = () => vary(r, Q.tc, 0.14),
    lv = [gm + 0.3, (gm + H) / 2, H],
    w2 = w + 0.3,
    n = lo ? 1 : 7;
  als(g, M.wood, () => {
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const p = f.p(x * (w + 0.14), 0, z * (w + 0.14));
        g.tube([p[0], Q.ctx.h(p[0], p[2]) - 0.5, p[2]], f.p(x * w, H + 2.1, z * w), 0.14, c(), lo ? 5 : 8);
      }
    for (let i = 0; i < 2; i++)
      for (const ax of [0, 1])
        for (const s of [1, -1]) {
          const a = { at: (u, v, o) => (ax ? f.p(s * (w + 0.06) + o, v, u) : f.p(u, v, s * (w + 0.06) + o)) };
          g.beam(a, -w, lv[i], w, lv[i + 1], 0.12, -0.05, 0.05, c());
          if (!lo) g.beam(a, w, lv[i], -w, lv[i + 1], 0.12, -0.1, 0, c());
          g.beam(a, -w - 0.2, lv[i + 1] - 0.12, w + 0.2, lv[i + 1] - 0.12, 0.17, -0.07, 0.07, c());
        }
    for (let i = 0; i < n; i++) g.hx(m, -w2, w2, H - 0.04, H + 0.04, lerp(-w2, w2, i / n) + 0.01, lerp(-w2, w2, (i + 1) / n) - 0.01, vary(r, PAL.wood[r.i(4)], 0.16));
    bretter(Q, rectSides(f, w2, w2, H), r);
  });
  dach(strohdach(Q, it, r), f, { L: 2 * w2, D: w2, y: H + 2.1, p: r.r(0.85, 1.3), hip: r.p([1, 1, 0]), ov: 0.4 }, r);
  if (r.is(0.5)) P.banner(g, f, 0, H + 2 + w2, 0, Q.pt, 2.2, 1.2);
  if (!lo) {
    P.drape(g, { at: (u, v, a) => f.p(u, v, w2 + a) }, 0, H - 0.1, 0.8, 1.3, Q.pt2, r, 0.05);
    licht(g, f.p(w2 - 0.25, H + 1.75, w2 - 0.25), 4.5);
  }
  g.out.mitte = { y: H, w: y };
  return g;
}
function holztor(Q, it, f, yb, y, v0) {
  const { g, lo } = Q,
    r = Q.R(1),
    w = it.gw,
    m = boxMap(f),
    oh = 3.1,
    H = Math.max(y - 0.2, yb + oh + 0.35),
    gr = it.fo === 'holz',
    zs = gr ? [-1.05, 1.05] : [-0.25],
    a = w / 2 + 0.6,
    d = 1.35,
    c = () => vary(r, Q.tc, 0.14);
  als(g, M.wood, () => {
    for (const s of [-1, 1])
      for (const z of zs) {
        const p = f.p(s * (w / 2 + 0.25), v0, z);
        g.cyl(new Frame(...p), 0, 0, 0, 0.24, 0.2, H + (gr ? 2.1 : 0.9) - v0, lo ? 6 : 9, c());
        g.out.obst.push([p[0], p[2], 0.4]);
      }
    for (const z of zs) {
      g.hx(m, -w / 2 - 0.75, w / 2 + 0.75, yb + oh, yb + oh + 0.32, z - 0.17, z + 0.17, c());
      for (const s of [-1, 1]) g.beam({ at: (u, v, o) => f.p(u, v, z + o) }, s * (w / 2 + 0.1), yb + oh - 0.9, s * (w / 2 - 0.75), yb + oh + 0.05, 0.16, -0.08, 0.08, c());
    }
    if (gr) {
      for (let i = 0, n = lo ? 1 : 8; i < n; i++) g.hx(m, -a, a, H - 0.08, H, lerp(-d, d, i / n) + 0.01, lerp(-d, d, (i + 1) / n) - 0.01, vary(r, PAL.wood[r.i(4)], 0.16));
      bretter(Q, rectSides(f, a, d, H), r);
    }
  });
  if (gr) {
    dach(strohdach(Q, it, r), f, { L: 2 * a, D: d, y: H + 2.05, p: 1, hip: r.p([0, 0.5]), ov: 0.45, ox: 0.4 }, r);
    P.banner(g, f, a - 0.3, H + 2.6, 0, Q.pt, 2.5, 1.3);
    if (!lo) for (const s of [-1, 1]) P.drape(g, { at: (u, v, o) => f.p(u, v, d + o) }, s * a * 0.55, H - 0.05, 0.6, 1.2, s > 0 ? Q.pt : Q.pt2, r, 0.06);
  }
  if (!lo) for (const s of [-1, 1]) for (const e of [-1, 1]) fackel(g, { at: (u, v, o) => f.p(u, v, e * (Math.abs(zs[0]) + 0.2 + o)) }, s * (w / 2 + 0.25), yb + 1.7);
  g.out.tor = { x: f.x, y: yb, z: f.z, r: f.r, w, oh, dz: Math.abs(zs[0]), holz: 1 };
  g.out.mitte = { y: H, w: y };
  g.out.top = H + 4;
  return g;
}
