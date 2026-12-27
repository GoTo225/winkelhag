// Aquädukt: eine Linie wird zur Bogenreihe mit Wasserrinne. Die Rinne liegt waagrecht, die Pfeiler reichen bis zum Grund
import { G, Frame, K, M, rectSides } from './geo.js';
import { hex, vary, rng, lerp, clamp, mixc, hyp, sample, inside, FOOT, LEICHT } from './util.js';
import { WL } from './shade.js';
import * as P from './parts.js';
import { curve } from './lines.js';
import { bar, holz, steinig } from './harbor-parts.js';
import { pyramid, cloth, rough } from './build2.js';
import { schild } from './umland-bruecke.js';
import { Spar, mauer } from './umland-spar.js';
const { PAL } = P;
Object.assign(LEICHT, { aqua: 1 });
export const AQUA = ['Römisch', 'Backstein', 'Holzrinne'];
export const aquaForm = (it) => it.bf ?? rng(it.seed, 661).i(3);
const WASSER = hex(0x3f8fa6),
  HELL = hex(0x9fd0d6),
  GISCHT = hex(0xdff0ee),
  STEP = 0.5;
// Höhe der Rinne über dem Grund, für alle gleich
export function lage(it, h) {
  const p = sample(it.pts, STEP),
    gy = p.map((q) => h(q.x, q.z)),
    mi = gy.reduce((a, b) => a + Math.max(b, WL), 0) / gy.length,
    top = Math.round(Math.max(mi + (it.h || 5), Math.max(...gy) + 1.1) * 5) / 5;
  return { p, gy, top };
}
export function aqua(it, ctx) {
  const g = new Spar(it.seed, ctx.lo),
    R = (...a) => rng(it.seed, 662, ...a),
    fo = aquaForm(it),
    { p, gy, top } = lage(it, ctx.h),
    m = curve(p, p.map(() => top), STEP),
    L = m.L,
    r = R(1),
    boden = (u, o = 0) => ((q) => ctx.h(q[0], q[2]))(m.at(clamp(u, 0, L), 0, o)) - top,
    B = fo === 2 ? 0.62 : clamp(0.62 + (it.h || 5) * 0.035, 0.7, 0.95), // halbe Breite
    sc = PAL.stone[R(2).i(5)],
    c = fo === 1 ? R(3).p(PAL.brick || [hex(0xa4553a), hex(0xb0664a)]) : sc,
    lt = mixc(sc, PAL.plaster[3], 0.35),
    tc = PAL.timber[R(4).i(5)],
    wc = PAL.wood[R(5).i(4)],
    H = -Math.min(...p.map((q, i) => gy[i] - top)),
    X = { g, m, r, B, c, sc, lt, tc, wc, boden };
  if (L < 2) return g;
  // ---------- Pfeiler: gleichmäßig verteilt, Wege und Häuser bleiben frei ----------
  const weite = fo === 2 ? 2.7 : clamp(H * 0.8, 3.1, 4.9) * R(6).r(0.94, 1.06),
    n = Math.max(1, Math.round(L / weite)),
    stoert = (u) => {
      const q = m.at(u, 0, 0);
      let d = 9;
      for (const w of ctx.paths) for (const a of w.pts) d = Math.min(d, hyp(a.x - q[0], a.z - q[2]) - w.w / 2);
      for (const b of ctx.bs || []) if (FOOT[b.t] && inside(b, q[0], q[2], 0.8)) d = Math.min(d, -1);
      return d < 0.85 ? 0.85 - d : 0;
    },
    pf = [];
  for (let i = 0; i <= n; i++) {
    let u = (L * i) / n;
    if (i && i < n) {
      let b = [stoert(u), u];
      for (let k = 1; k < 9 && b[0] > 0; k++)
        for (const e of [-1, 1]) {
          const v = u + e * k * 0.22,
            s = stoert(v);
          if (s < b[0] - 0.01) b = [s, v];
        }
      u = b[1];
      if (u < (pf.at(-1) ?? 0) + 1.6) continue;
    }
    pf.push(u);
  }
  if (pf.length > 2 && L - pf.at(-2) < 1.6) pf.splice(-2, 1);
  if (fo === 2) rinne(X, pf, L);
  else boegen(X, pf, L, H, fo, R(7));
  wasser(X, L);
  // ---------- Enden ----------
  kopf(X, R(8), fo, ctx);
  auslauf(X, L, R(9), ctx);
  // Pfeiler sperren den Weg der Leute und Boote
  g.out.obst ??= [];
  for (const u of pf) {
    const q = m.at(u, 0, 0);
    g.out.obst.push([q[0], q[2], fo === 2 ? 0.75 : 1.05]);
  }
  g.out.dam = true;
  g.out.bau = { hw: B + 0.5, H: Math.min(H, 7) };
  g.out.top = top + 3.5;
  // Schiffchen, die Kinder oben ausgesetzt haben
  schiff(X, it, L);
  return g;
}
const flach = (w, h) => P.mkArch(w, 0, h >= w / 2 ? 0 : (w * w * 0.25 - h * h) / (2 * h));
function boegen({ g, m, r, B, c, sc, lt, boden }, pf, L, H, fo, q) {
  const RAND = -0.62, // Scheitel unter der Rinne
    zwei = H > 7,
    y2 = -Math.max(2.9, Math.min(3.9, H * 0.42)), // zwischen den Reihen
    row = fo === 1 ? { row: 0.21, len: 0.46 } : { row: 0.36, len: 0.7 },
    muster = q.i(3);
  for (let i = 0; i < pf.length - 1; i++) {
    const [a, b] = [pf[i], pf[i + 1]],
      bw = b - a,
      pw = clamp(bw * 0.25, 0.7, 1.15),
      w = bw - pw,
      mi = { at: (u, v, o) => m.at(a + u, v, o) },
      gd = Math.min(...[0, 0.25, 0.5, 0.75, 1].flatMap((t) => [-B, 0, B].map((o) => boden(a + bw * t, o)))),
      hoch = -gd,
      seiten = [-1, 1].map((e) => ({ e, at: (u, v, o) => m.at(a + u, v, e * (B + o)) })),
      // eine Reihe Bögen zwischen v0 und v1, unten ggf. bis in den Boden
      reihe = (v0, v1, tief, ganz, dick) => {
        const hh = v1 - Math.max(v0, boden(a + bw / 2)),
          rise = clamp(Math.min(w / 2, hh - 0.35), 0.25, w / 2),
          A = flach(w, rise),
          sp = v1 - A.rise;
        for (const s of seiten) {
          const S = { at: (u, v, o) => s.at(u, v, o + dick) },
            op = [{ u: bw / 2, v: sp, h: A.rise, w, half: (v) => A.half(v) }, { u: bw / 2, v: tief - 1, w, h: sp - tief + 1 }];
          mauer(g, S, bw, tief, v1 + (ganz ? 0.42 : 0.5), c, r, { t: 0.34, ...row, op, seg: 1.4 });
          A.ring(g, S, bw / 2, sp, fo === 1 ? 0.24 : 0.32, -0.45, 0.09, () => vary(r, fo === 1 ? mixc(c, lt, r.is(0.3) ? 0.6 : 0.12) : lt, 0.14));
          steinig(g, () => {
            g.hq(S, bw / 2 - 0.12, bw / 2 + 0.12, bw / 2 - 0.19, bw / 2 + 0.19, v1 - 0.06, v1 + 0.38, 0, 0.17, vary(r, lt, 0.08));
            // Kämpfer
            for (const [x, z] of [[0, pw / 2 + 0.07], [bw - pw / 2 - 0.07, bw]]) g.hx(S, x, z, sp - 0.17, sp, -0.4, 0.12, vary(r, lt, 0.1));
          });
        }
        // Gewölbe und Pfeilerwangen
        const N = g.leicht ? 4 : 8,
          l = [];
        for (let k = 0; k <= N; k++) {
          const v = Math.sin((k / N) * Math.PI) * A.rise;
          l.push([bw / 2 + (k === N / 2 ? 0 : A.half(Math.min(v, A.rise - 0.001)) * (k < N / 2 ? -1 : 1)), sp + v]);
        }
        l.unshift([l[0][0], tief]);
        l.push([l.at(-1)[0], tief]);
        g.qk = M.stone;
        const D = B + dick;
        for (let k = 0; k < l.length - 1; k++) {
          const [p, q] = [l[k], l[k + 1]],
            T = k === 0 || k === l.length - 2 ? Math.max(1, Math.round(Math.abs(p[1] - q[1]) / 1.1)) : 1;
          for (let t = 0; t < T; t++) {
            const [p0, p1] = [t / T, (t + 1) / T].map((t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]),
              Q = [mi.at(p0[0], p0[1], -D + 0.02), mi.at(p1[0], p1[1], -D + 0.02), mi.at(p1[0], p1[1], D - 0.02), mi.at(p0[0], p0[1], D - 0.02)],
              ce = mi.at(bw / 2, sp - 0.3, 0),
              mm = [0, 1, 2].map((j) => (Q[0][j] + Q[2][j]) / 2);
            g.quad(...Q, vary(r, c, 0.12).map((x) => x * 0.78), 0, mm.map((x, j) => 2 * x - ce[j]));
          }
        }
        g.qk = 0;
      };
    if (hoch < 1.75) {
      // hoher Grund: nur eine Mauer
      for (const s of seiten) mauer(g, s, bw, gd - 0.35, -0.2, c, r, { t: 0.34, ...row, seg: 1.4 });
    } else if (zwei && hoch > -y2 + 2.3) {
      reihe(y2 + 0.5, RAND, y2 + 0.42, 1, 0);
      reihe(gd, y2, gd - 0.35, 0, 0.2);
      // Absatz zwischen den Reihen
      steinig(g, () => {
        for (const e of [-1, 1]) for (let k = 0, N = Math.round(bw / 0.75); k < N; k++) g.hx(m, a + (k * bw) / N + 0.005, a + ((k + 1) * bw) / N - 0.005, y2 + 0.42, y2 + 0.62, e * (B - 0.35), e * (B + 0.34), vary(r, lt, 0.12));
      });
    } else reihe(gd, RAND, gd - 0.35, 1, 0);
  }
  // Vorlagen an den Pfeilern, im Wasser spitz
  for (const u of pf) {
    const gd = Math.min(boden(u, -B), boden(u, B)),
      pw = 0.62,
      z = zwei && -gd > -y2 + 2.3 ? y2 + 0.42 : -0.95;
    if (z - gd < 1.2) continue;
    for (const e of [-1, 1])
      steinig(g, () => {
        const d = zwei ? 0.55 : 0.32,
          N = Math.max(2, Math.round((z - gd) / (g.leicht ? 1.6 : 0.55)));
        for (let k = 0; k < N; k++) {
          const [v0, v1] = [lerp(gd - 0.5, z, k / N), lerp(gd - 0.5, z, (k + 1) / N)],
            t = d * lerp(1.25, 1, k / N) + r() * 0.03;
          g.hx(m, clamp(u - pw / 2, 0, L), clamp(u + pw / 2, 0, L), v0 + 0.008, v1 - 0.008, e * (B - 0.1), e * (B + t), vary(r, fo === 1 ? mixc(c, sc, 0.55) : sc, 0.16));
        }
        g.hq(m, clamp(u - pw / 2 - 0.05, 0, L), clamp(u + pw / 2 + 0.05, 0, L), clamp(u - pw / 2, 0, L), clamp(u + pw / 2, 0, L), z, z + 0.3, e * (B - 0.1), e * (B + d + 0.07), vary(r, lt, 0.1));
      });
  }
  // Gesims und Wangen der Rinne
  const N = Math.round(L / (g.leicht ? 2 : 0.85));
  steinig(g, () => {
    for (let k = 0; k < N; k++) {
      const [u0, u1] = [(k * L) / N + 0.006, ((k + 1) * L) / N - 0.006];
      for (const e of [-1, 1]) {
        g.hx(m, u0, u1, -0.22, -0.04, e * (B - 0.3), e * (B + 0.2), vary(r, lt, 0.12));
        g.hx(m, u0, u1, -0.04, 0.44 + r() * 0.02, e * (B - 0.24), e * (B + 0.03), vary(r, fo === 1 ? c : sc, 0.16));
        g.hx(m, u0, u1, 0.44, 0.56, e * (B - 0.29), e * (B + 0.1), vary(r, lt, 0.12));
      }
    }
    // Konsolen
    if (muster !== 1 && !g.leicht) for (let u = 0.35; u < L; u += 0.7) for (const e of [-1, 1]) g.hx(m, u - 0.09, u + 0.09, -0.4, -0.2, e * (B - 0.1), e * (B + 0.15), vary(r, lt, 0.12));
  });
}
// Holzrinne auf Böcken
function rinne({ g, m, r, B, sc, tc, wc, boden }, pf, L) {
  const b = B - 0.12;
  pf.forEach((u, i) => {
    u = clamp(u, 0.2, L - 0.2);
    const h = -Math.min(boden(u, -B), boden(u, B));
    if (h > 0.5) {
      const sp = clamp(h * 0.16, 0.12, 0.85);
      steinig(g, () => {
        for (const e of [-1, 1]) {
          const q = m.at(u, boden(u, e * (b + sp)) - 0.3, e * (b + sp));
          g.box(new Frame(q[0], q[1], q[2], r()), 0, 0, 0, 0.55, 0.45, 0.55, P.stoneC(r, sc, 0.6));
        }
      });
      holz(g, () => {
        for (const e of [-1, 1]) bar(g, m.at(u, boden(u, e * (b + sp)) + 0.05, e * (b + sp)), m.at(u, -0.2, e * b * 0.85), 0.19, 0.19, vary(r, tc, 0.1));
        const n = Math.max(1, Math.round(h / 1.9));
        for (let k = 1; k <= n; k++) {
          const t = k / (n + 0.35),
            t0 = (k - 1) / (n + 0.35),
            w = (t) => lerp(b + sp, b * 0.85, t),
            y = (t) => lerp(-h, -0.2, t);
          bar(g, m.at(u, y(t), -w(t) - 0.16), m.at(u, y(t), w(t) + 0.16), 0.13, 0.15, vary(r, tc, 0.1));
          const s = (k + i) % 2 ? 1 : -1;
          bar(g, m.at(u + 0.09, y(t0) + 0.25, -s * w(t0)), m.at(u + 0.09, y(t) - 0.05, s * w(t)), 0.08, 0.11, vary(r, tc, 0.12));
          if (h > 3) bar(g, m.at(u - 0.09, y(t0) + 0.25, s * w(t0)), m.at(u - 0.09, y(t) - 0.05, -s * w(t)), 0.08, 0.11, vary(r, tc, 0.12));
        }
        // Kopfbänder längs
        for (const e of [-1, 1])
          for (const s of [-1, 1]) {
            const v = clamp(u + s * 0.95, 0.05, L - 0.05);
            if (h > 1.4) bar(g, m.at(u, -1.15, e * b * 0.9), m.at(v, -0.28, e * b * 0.86), 0.1, 0.12, vary(r, tc, 0.1));
          }
        bar(g, m.at(u, -0.24, -B - 0.3), m.at(u, -0.24, B + 0.3), 0.19, 0.18, vary(r, tc, 0.1));
      });
    }
  });
  const N = Math.max(1, Math.round(L / 1.6));
  holz(g, () => {
    for (let k = 0; k < N; k++) {
      const [u0, u1] = [(k * L) / N, ((k + 1) * L) / N];
      for (const e of [-1, 1]) {
        bar(g, m.at(u0, -0.1, e * b * 0.86), m.at(u1, -0.1, e * b * 0.86), 0.17, 0.17, vary(r, tc, 0.1));
        for (const v of [0, 0.25]) g.hx(m, u0 + 0.005, u1 - 0.005, v, v + 0.24, e * (B - 0.12), e * (B - 0.05), vary(r, wc, 0.18));
      }
      for (let o = 0; o < 4; o++) g.hx(m, u0 + 0.005, u1 - 0.005, -0.03, 0.03, lerp(-b, b, o / 4) + 0.005, lerp(-b, b, (o + 1) / 4) - 0.005, vary(r, wc, 0.16));
    }
    for (let u = 0.3; u < L; u += 0.8) {
      for (const e of [-1, 1]) g.hx(m, u - 0.045, u + 0.045, -0.16, 0.6, e * (B - 0.05), e * (B + 0.03), vary(r, tc, 0.12));
      g.hx(m, u - 0.045, u + 0.045, 0.52, 0.6, -B - 0.03, B + 0.03, vary(r, tc, 0.12));
    }
  });
  // hier und da tropft es, darunter Moos
  for (let u = 1; u < L - 1; u += r.r(2.5, 5)) for (let k = 0; k < 4; k++) g.leaf(m.at(u + r.r(-0.3, 0.3), -0.12 - r() * 0.14, r.p([-1, 1]) * (B + 0.02)), 0.16, [0, -1, 0], hex(0x6d8f3f), K.leaf);
}
function wasser({ g, m, r, B }, L) {
  const y = 0.3,
    b = B - 0.22,
    n = Math.max(1, Math.round(L / 0.7));
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 3; k++) {
      const [u0, u1] = [(i * L) / n, ((i + 1) * L) / n],
        [a, c] = [lerp(-b, b, k / 3), lerp(-b, b, (k + 1) / 3)];
      g.quad(m.at(u0, y, a), m.at(u1, y, a), m.at(u1, y, c), m.at(u0, y, c), vary(r, mixc(WASSER, HELL, r() * 0.3), 0.06), 0, null, null, [0, 1, 0]);
    }
  // helle Strömungsfäden
  for (let u = 0.4; u < L - 0.8; u += r.r(0.5, 1.1)) {
    const o = r.r(-b + 0.08, b - 0.08),
      l = r.r(0.25, 0.6);
    g.quad(m.at(u, y + 0.012, o - 0.018), m.at(u + l, y + 0.012, o), m.at(u + l, y + 0.012, o + 0.02), m.at(u, y + 0.012, o + 0.018), GISCHT, 0, null, null, [0, 1, 0]);
  }
}
// Rahmen am Ende, +z zeigt vom Aquädukt weg
const ende = (m, u, s) => {
  const a = m.at(u, 0, 0),
    b = m.at(u - s * 0.3, 0, 0);
  return new Frame(a[0], a[1], a[2], Math.atan2(a[0] - b[0], a[2] - b[2]));
};
// Wasserschloss: hier kommt das Wasser an
function kopf({ g, m, B, c, sc, lt, tc }, r, fo, ctx) {
  const f = ende(m, 0, -1).sub(0, 0, 0.55),
    w = B + 0.55,
    un = Math.min(...[[-w, -w], [w, -w], [w, w], [-w, w]].map(([x, z]) => ((q) => ctx.h(q[0], q[2]) - f.y)(f.p(x, 0, z)))),
    pt = PAL.paint[r.i(7)],
    h = 1.95,
    rk = fo === 1 ? 'ziegel' : r.p(['schindel', 'schiefer', 'ziegel']),
    rc = PAL[rk][r.i(PAL[rk].length)];
  rectSides(f, w, w, 0).forEach((q, s) => {
    mauer(g, q, q.L, un - 0.7, fo === 2 ? -0.05 : h, fo === 1 ? c : sc, r, { t: 0.32, row: fo === 1 ? 0.24 : 0.36, len: fo === 1 ? 0.48 : 0.7, op: fo !== 2 && s === 2 ? [{ u: w, v: 0.02, w: 2 * B - 0.4, h: 0.9 }] : [], seg: 1.5 });
    if (fo !== 1 || s % 2) for (const [a, e] of [[0, 1], [q.L, -1]]) P.quoins(g, q, a, e, un - 0.2, fo === 2 ? -0.05 : h, lt, r, { o1: 0.12, w: [0.28, 0.44], h: 0.4 });
    steinig(g, () => {
      for (const v of [-0.2, ...(fo === 2 ? [] : [h - 0.12])]) g.hx(q, -0.1, q.L + 0.1, v, v + 0.17, -0.1, 0.13, vary(r, lt, 0.1));
    });
    if (fo === 2) {
      P.boards(g, q, q.L, 0, h, s === 2 ? [{ u: w, v: 0.02, w: 2 * B - 0.3, h: 0.9 }] : [], PAL.wood[r.i(4)], r);
      holz(g, () => {
        for (const a of [0.06, q.L - 0.06]) g.hx(q, a - 0.09, a + 0.09, 0, h, -0.04, 0.08, vary(r, tc, 0.1));
      });
    }
    if (s !== 2) P.win(g, q, w, 0.62, 0.62, 0.85, r, { kind: fo === 2 ? 'rect' : 'arch', frame: fo === 2 ? tc : lt, box: s === 0 });
  });
  const q = rectSides(f, w, w, 0);
  if (-un > 3) {
    P.door(g, { ...q[1], at: (a, v, o) => q[1].at(a, v + un, o) }, w, r, { w: 0.8, h: 1.8, paint: pt, frame: tc, stoneC: lt });
    if (-un > 3.6) P.win(g, q[3], w, un + (-un) * 0.45, 0.4, 0.8, r, { kind: 'slit', frame: lt });
  }
  schild(g, q[0], w, -1.15, 0.3, r, pt);
  pyramid(g, f, w + 0.35, h, (w + 0.35) * r.r(0.9, 1.5), { rk, rc }, r);
  P.banner(g, f, 0, h + (w + 0.35) * 0.9 - 0.1, 0, pt, 1.9, 1.1);
  const a = f.p(0, 0, 0);
  g.out.obst = [...(g.out.obst || []), [a[0], a[2], w + 0.5]];
}
// Auslauf: das Wasser fällt in ein Becken, oder in den Fluss
function auslauf({ g, m, B, sc, lt }, L, r, ctx) {
  const f = ende(m, L, 1),
    y = Math.max(...[1.1, 1.7].map((z) => ((q) => ctx.h(q[0], q[2]))(f.p(0, 0, z)))) - f.y,
    nass = f.y + y < WL + 0.05,
    y0 = nass ? WL - f.y : y,
    fall = -y0 - (nass ? 0 : 0.45);
  // Schnauze
  steinig(g, () => {
    g.box(f, 0, 0, 0.16, 2 * B - 0.35, 0.16, 0.6, vary(r, lt, 0.1));
    for (const e of [-1, 1]) g.box(f, e * (B - 0.24), 0.1, 0.16, 0.16, 0.34, 0.6, vary(r, lt, 0.1));
  });
  g.quad(f.p(-B + 0.32, 0.3, -0.1), f.p(-B + 0.32, 0.28, 0.48), f.p(B - 0.32, 0.28, 0.48), f.p(B - 0.32, 0.3, -0.1), WASSER, 0, null, null, [0, 1, 0]);
  if (fall > 0.3) {
    const n = 7,
      w = B - 0.34;
    for (const e of [0, 1])
      cloth(
        g,
        (u, v) => {
          const t = v * (e ? 0.98 : 1);
          return f.p((u - 0.5) * 2 * w * (1 - 0.18 * t), 0.28 - (fall + 0.28) * t * t, 0.46 + e * 0.05 + 0.62 * Math.min(1, fall / 2.4) * t);
        },
        5,
        n,
        (i, j) => mixc(e ? GISCHT : WASSER, e ? HELL : GISCHT, r() * 0.55 + (j > n - 3 ? 0.3 : 0)),
        f.p(0, 0.3, 0.45),
        (u, v) => 0.05 + v * 0.16,
      );
    const z1 = 0.46 + 0.62 * Math.min(1, fall / 2.4);
    for (let i = 0; i < 16; i++) {
      const a = r() * 6.283,
        R = r.r(0.12, 0.5);
      g.sphere(f.p(Math.sin(a) * R * 1.2, y0 + (nass ? 0.02 : 0.45) + r() * 0.09, z1 + Math.cos(a) * R * 0.7), 0.07 + r() * 0.05, 0.045, 0.07, GISCHT, 0, 5, 3);
    }
  }
  if (nass) return;
  // Becken
  const b = f.sub(0, y, 1.1),
    W = B + 0.65,
    D = 0.95;
  for (const q of rectSides(b, W, D, 0)) {
    mauer(g, q, q.L, -0.6, 0.55, sc, r, { t: 0.26, row: 0.28, len: 0.5, both: true });
    steinig(g, () => {
      for (let i = 0, n = Math.round(q.L / 0.6); i < n; i++) g.hx(q, (i * q.L) / n - (i ? -0.006 : 0.06), ((i + 1) * q.L) / n + (i < n - 1 ? -0.006 : 0.06), 0.55, 0.68, -0.32, 0.07, vary(r, lt, 0.12));
    });
  }
  g.box(b, 0, 0.3, 0, 2 * W - 0.4, 0.13, 2 * D - 0.4, WASSER);
  for (let i = 0; i < 5; i++) rough(g, ...b.p(r.p([-1, 1]) * (W + r.r(0.2, 0.6)), 0, r.r(-0.8, 1)), r.r(0.25, 0.45), sc, r);
  // zwei Krüge am Rand
  g.cyl(b, W * 0.72, 0.68, D - 0.1, 0.09, 0.14, 0.2, 8, hex(0xb0643c));
  g.cyl(b, W * 0.72, 0.88, D - 0.1, 0.14, 0.07, 0.14, 8, hex(0xb0643c));
  const q = b.p(0, 0, 0);
  g.out.obst = [...(g.out.obst || []), [q[0], q[2], W + 0.4]];
}
function schiff({ g, m }, it, L) {
  if (L < 9) return;
  const n = L > 26 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const r = rng(it.seed, 668, i),
      b = new G(it.seed + i),
      f = new Frame(),
      c = r.p(PAL.paint),
      w = r.p(PAL.wood),
      q = (z, x, y) => f.p(x, y, z);
    b.hex8([q(-0.2, -0.05, 0), q(-0.2, 0.05, 0), q(0.24, 0.01, 0.02), q(0.24, -0.01, 0.02), q(-0.24, -0.1, 0.11), q(-0.24, 0.1, 0.11), q(0.34, 0.01, 0.15), q(0.34, -0.01, 0.15)], w);
    b.tube([0, 0.08, 0.02], [0, 0.52, 0], 0.012, w, 4);
    b.quad([0, 0.5, 0], [0, 0.16, 0], [0.03, 0.16, -0.24], [0.02, 0.2, -0.2], c, 0);
    b.quad([0, 0.46, 0.03], [0, 0.16, 0.03], [0.02, 0.17, 0.2], [0.01, 0.2, 0.16], hex(0xf2ead6), 0);
    const v = r.r(0.34, 0.5),
      s0 = r() * L,
      a0 = m.at(0.6, 0.26, 0);
    g.out.anim.push({
      k: 'teil',
      g: b,
      p: a0,
      r: 0,
      s: 1.15,
      f(me, t, dt, e) {
        const T = L - 1.2,
          s = 0.6 + ((s0 + t * v) % T),
          o = 0.1 * Math.sin(t * 0.8 + i),
          p = m.at(s, 0.27 + 0.012 * Math.sin(t * 2.3), o),
          z = m.at(Math.min(L, s + 0.3), 0, o);
        me.position.set(e.x + p[0], e.y + p[1], e.z + p[2]);
        me.rotation.y = Math.atan2(z[0] - p[0], z[2] - p[2]) + 0.12 * Math.sin(t * 0.9);
        me.rotation.z = 0.05 * Math.sin(t * 1.9);
        // am Anfang taucht es auf, am Ende verschwindet es
        me.scale.setScalar(1.15 * clamp(Math.min(s - 0.6, L - 0.6 - s) * 2, 0.01, 1));
      },
    });
  }
}
