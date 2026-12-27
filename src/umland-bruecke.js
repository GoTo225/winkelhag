// Brücken mit Aufbau: Krämerbrücke (Häuser auf Bögen), gedeckte Holzbrücke, Turmbrücke. it.ba am Weg wählt die Art, it.bf die Form.
// brueckenlauf legt die Höhe fest (Rampe, eben, Rampe), umbau zeichnet. Beides ruft lines.js für jeden Brückenabschnitt eines Wegs.
import { Frame, K, M, rectSides } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp, smooth, LEICHT } from './util.js';
import { WL } from './shade.js';
import * as P from './parts.js';
import * as J from './join.js';
import { house, tower } from './house.js';
import { bar, holz, steinig } from './harbor-parts.js';
import { mini } from './props.js';
import { Spar, mauer, hausplan, gemerkt, leichtHaus } from './umland-spar.js';
import { pyramid } from './build2.js';
import { boegen, oeffnung } from './durchfahrt.js';
const { PAL, IRON, GOLD } = P;
export const BA = { kraem: 'Krämerbrücke', dach: 'Gedeckte Brücke', turm: 'Turmbrücke' },
  FORMEN = {
    kraem: ['Häuserreihen', 'Mit Torkapelle', 'Mit Schwibbogen'],
    dach: ['Offen', 'Verbrettert', 'Fachwerk'],
    turm: ['Zwei Tortürme', 'Mittelturm', 'Rundtürme'],
  };
Object.assign(LEICHT, { kraem: 1, dach: 1, turm: 1 });
export const form = (it) => it.bf ?? rng(it.seed, 611).i(3);
const HANG = 2.35, // so breit trägt die Mauer unter den Krämerhäusern, der Rest kragt aus
  TIEF = 3, // Haustiefe
  RAND = 0.34; // Bordstein vor den Häusern
// ---------- Verlauf ----------
export function brueckenlauf(it, p, seg, gy, ys) {
  const [a, b] = seg,
    L = p[b].s - p[a].s,
    [ya, yb] = [a, b].map((k) => Math.max(gy[k], WL + 0.3)),
    k = it.arch ?? 1,
    ar = { kraem: Math.min(2.2, 0.7 + L * 0.055), dach: Math.min(1.5, 0.45 + L * 0.04), turm: Math.min(2.3, 0.7 + L * 0.06) }[it.ba] * k,
    H = Math.max(ya, yb) + ar,
    ra = [ya, yb].map((y) => clamp((H - y) * 2.5, 1.4, L * 0.34));
  for (let i = a; i <= b; i++) {
    const s = p[i].s - p[a].s;
    ys[i] = Math.min(ya + (H - ya) * smooth(0, ra[0], s), yb + (H - yb) * smooth(0, ra[1], L - s));
  }
  Object.assign(seg, { ra, H });
}
// ---------- Bauplan an eine andere Stelle setzen ----------
function dazu(g, b, f) {
  const n0 = g.n;
  g.add(b);
  const [A, C, N] = g.D;
  const dreh = (a, i, y) => {
    const x = a[i],
      z = a[i + 2];
    a[i] = f.x + x * f.c + z * f.s;
    a[i + 1] += y;
    a[i + 2] = f.z - x * f.s + z * f.c;
  };
  for (let i = n0 * 12, e = g.n * 12; i < e; i += 3) dreh(A, i, f.y);
  for (let i = n0 * 16, e = g.n * 16; i < e; i += 4) dreh(C, i, f.y);
  for (let i = n0 * 6, e = g.n * 6; i < e; i += 6) {
    const x = N[i],
      z = N[i + 2];
    N[i] = x * f.c + z * f.s;
    N[i + 2] = -x * f.s + z * f.c;
  }
  for (const [x, z, r, y] of b.out.lamps) {
    const q = f.p(x, y ?? 1.8, z);
    g.out.lamps.push([q[0], q[2], r, q[1]]);
  }
  for (const s of b.out.smoke) g.out.smoke.push(f.p(...s));
}
const frei = (d, plan = Spar) => ({
  G: plan,
  werk: true, // Uhren gehen hier mit Zeigern
  schlicht: true, // Krämer, keine Patrizier
  paths: [],
  bs: [],
  ws: [],
  y0: 0,
  ymin: 0.34,
  wet: false,
  wind: 0.65,
  h: () => 0,
  hit: () => false,
  // Kram nur dicht vor der Tür, dahinter ist der Fluss
  free: (x, z) => z > d / 2 && z < d / 2 + 0.62,
  open: () => false,
  near: (x, z) => Math.abs(z) > d / 2 + 0.8, // hinten kein Anbau, dort ist Wasser
  nearPath: (x, z) => ({ d: Math.abs(z - d / 2 - 1.9), x, z: d / 2 + 1.9, p: { w: 3 } }),
  street: () => true,
});
// ---------- Bögen ----------
const flach = (w, h) => P.mkArch(w, 0, h >= w / 2 ? 0 : (w * w * 0.25 - h * h) / (2 * h));
// Brückenleib von u0 bis u1, halbe Breite B. Liefert die Pfeiler
function bogenwerk(g, m, ctx, u0, u1, B, c, lt, r) {
  const L = u1 - u0,
    tief = (a, b) => {
      let y = 1e9;
      for (let i = 0; i <= 6; i++) for (const o of [-B, 0, B]) y = Math.min(y, ((q) => ctx.h(q[0], q[2]) - q[1])(m.at(lerp(a, b, i / 6), 0, o)));
      return y;
    },
    top = m.at((u0 + u1) / 2, 0, 0)[1],
    luft = clamp(top - WL, 1, 6), // über dem Wasser
    n = boegen(L, clamp(luft * 2.1, 3.2, 6.6)),
    bw = L / n,
    pw = clamp(bw * 0.24, 0.7, 1.35),
    pf = [];
  for (let i = 0; i < n; i++) {
    const a = u0 + i * bw,
      gd = tief(a, a + bw),
      unten = Math.max(gd, WL - top - 0.1), // Wasser oder Boden
      w = bw - pw,
      rise = clamp(Math.min(w / 2, -0.62 - unten - 0.25), 0.3, w / 2),
      A = flach(w, rise),
      sp = -0.62 - A.rise,
      vb = gd - 0.4,
      op = [{ u: bw / 2, v: sp, h: A.rise, w, half: (v) => A.half(v) }, { u: bw / 2, v: vb - 1, w, h: sp - vb + 1 }];
    for (const e of [-1, 1]) {
      const q = { at: (u, v, o) => m.at(a + u, v, e * (B + o)) };
      mauer(g, q, bw, vb, -0.02, c, r, { t: 0.4, row: 0.39, len: 0.76, op, seg: 1.3 });
      A.ring(g, q, bw / 2, sp, 0.3, -0.5, 0.1, () => P.stoneC(r, lt, 0.55));
      // Schlussstein
      steinig(g, () => g.hq(q, bw / 2 - 0.13, bw / 2 + 0.13, bw / 2 - 0.2, bw / 2 + 0.2, sp + A.rise - 0.05, sp + A.rise + 0.42, 0, 0.17, vary(r, lt, 0.08)));
    }
    oeffnung(g, m, a + pw / 2, a + bw - pw / 2, B, (u) => m.at(u, 0, 0)[1] + sp + Math.sqrt(Math.max(0, 1 - ((u - a - bw / 2) / (w / 2)) ** 2)) * A.rise);
    // Gewölbe
    const N = 10,
      a0 = [];
    for (let k = 0; k <= N; k++) {
      const v = Math.sin((k / N) * Math.PI) * A.rise,
        x = A.half(Math.min(v, A.rise - 0.001)) * (k < N / 2 ? -1 : 1);
      a0.push([bw / 2 + (k === N / 2 ? 0 : x), sp + v]);
    }
    a0.unshift([a0[0][0], vb]);
    a0.push([a0.at(-1)[0], vb]);
    g.qk = M.stone;
    const S = g.leicht ? 1 : Math.max(2, Math.round((2 * B) / 1.6));
    for (let k = 0; k < a0.length - 1; k++)
      for (let s = 0; s < S; s++) {
        const [p, q] = [a0[k], a0[k + 1]],
          o0 = lerp(-B, B, s / S) + 0.02,
          o1 = lerp(-B, B, (s + 1) / S) - 0.02,
          cen = m.at(a + bw / 2, sp - 0.2, 0),
          f = vary(r, c, 0.14).map((x) => x * 0.72),
          Q = [m.at(a + p[0], p[1], o0), m.at(a + q[0], q[1], o0), m.at(a + q[0], q[1], o1), m.at(a + p[0], p[1], o1)],
          mi = [0, 1, 2].map((j) => (Q[0][j] + Q[2][j]) / 2);
        g.quad(...Q, f, 0, mi.map((x, j) => 2 * x - cen[j])); // zeigt nach innen
      }
    g.qk = 0;
    pf.push({ u: a, sp, vb, pw: i ? pw : pw / 2 });
    if (i === n - 1) pf.push({ u: a + bw, sp, vb, pw: pw / 2, ende: 1 });
  }
  // Eisbrecher: Spitzen vor den Pfeilern mit schräger Kappe
  pf.forEach((k, i) => {
    if (k.pw < 0.6) return;
    const y1 = Math.min(k.sp + 0.5, -0.9),
      t = 0.95;
    steinig(g, () => {
      for (const e of [-1, 1]) {
        const e4 = (v, s, z) => [m.at(k.u - k.pw / 2 * s - 0.02, v, e * (B - 0.1)), m.at(k.u + k.pw / 2 * s + 0.02, v, e * (B - 0.1)), m.at(k.u + 0.1 * s, v, e * (B + z)), m.at(k.u - 0.1 * s, v, e * (B + z))];
        for (let v = k.vb; v < y1 - 0.05; ) {
          const h = Math.min(r.r(0.34, 0.46), y1 - v);
          g.hex8([...e4(v + 0.01, 1, t + r() * 0.05), ...e4(v + h - 0.01, 1, t + r() * 0.05)], P.stoneC(r, c, 0.7));
          v += h;
        }
        g.hex8([...e4(y1, 1.12, t + 0.1), ...e4(y1 + 0.12, 1.12, t + 0.1)], vary(r, lt, 0.1));
        g.hex8([...e4(y1 + 0.12, 1.05, t), ...e4(y1 + 0.75, 0.75, 0.12)], vary(r, lt, 0.1));
      }
    });
  });
  return pf;
}
// Rampe: massive Wangen
function rampe(g, m, ctx, u0, u1, hw, c, r) {
  for (const e of [-1, 1]) {
    const L = u1 - u0,
      N = 6,
      t = [];
    for (let i = 0; i <= N; i++) t.push(((q) => ctx.h(q[0], q[2]) - q[1] - 0.35)(m.at(lerp(u0, u1, i / N), 0, e * hw)));
    // unter der Wiese liegen keine Steine: je Schicht nur dort, wo der Boden tief genug ist
    const lim = (v) => {
      let a = 0,
        b = N;
      while (a < N && t[a] > v) a++;
      while (b > a && t[b] > v) b--;
      return [(Math.max(0, a - 1) * L) / N, (Math.min(N, b + 1) * L) / N];
    };
    mauer(g, { at: (u, v, o) => m.at(u0 + u, v, e * (hw + o)) }, L, Math.min(-0.3, ...t), -0.02, c, r, { t: 0.4, row: 0.39, len: 0.76, seg: 0.7, lim });
  }
}
function belag(g, m, u0, u1, hw, c, r) {
  // in den Fugen liegt dunkler Grund, darüber reicht von jedem Stein die Oberseite
  const n = Math.max(1, Math.round((u1 - u0) / (g.leicht ? 1.1 : 0.42))),
    k = Math.max(2, Math.round((2 * hw) / (g.leicht ? 1.2 : 0.54))),
    d = c.map((x) => x * 0.42),
    qk = g.qk;
  for (let i = 0; i < n; i++) {
    const a = lerp(u0, u1, i / n),
      b = lerp(u0, u1, (i + 1) / n),
      s = i % 2 ? 0.5 : 0;
    g.quad(m.at(a, -0.01, -hw), m.at(b, -0.01, -hw), m.at(b, -0.01, hw), m.at(a, -0.01, hw), d, 0, null, null, [0, 1, 0]);
    g.qk = M.stone;
    for (let j = -s; j < k; j++) {
      const p = Math.max(-hw, lerp(-hw, hw, j / k)) + 0.014,
        q = Math.min(hw, lerp(-hw, hw, (j + 1) / k)) - 0.014,
        y = 0.02 + r() * 0.022;
      if (q - p > 0.08) g.quad(m.at(a + 0.014, y, p), m.at(a + 0.014, y, q), m.at(b - 0.014, y, q), m.at(b - 0.014, y, p), vary(r, r.is(0.15) ? c.map((x) => x * 0.8) : c, 0.13));
    }
    g.qk = qk;
  }
}
// Brüstung mit Deckplatten
function wange(g, m, u0, u1, e, o, c, lt, r) {
  if (u1 - u0 < 0.25) return;
  const q = { at: (u, v, w) => m.at(u0 + u, v, e * (o + w)) },
    L = u1 - u0;
  mauer(g, q, L, -0.02, 0.66, c, r, { t: 0.26, row: 0.32, len: 0.56, both: true, seg: 0.7 });
  const n = Math.max(1, Math.round(L / 0.8));
  steinig(g, () => {
    for (let i = 0; i < n; i++) g.hx(q, (L * i) / n + 0.008, (L * (i + 1)) / n - 0.008, 0.66, 0.8, -0.34, 0.08, vary(r, lt, 0.14));
  });
}
// fuss: so tief reicht der Pfosten, über Bögen nur bis über den Schlussstein
function pfosten(g, m, u, o, lt, r, licht, fuss = 0.9) {
  const q = m.at(u, 0, o),
    f = new Frame(q[0], q[1], q[2], Math.atan2(...((p) => [p[0] - q[0], p[2] - q[2]])(m.at(u + 0.1, 0, o))));
  steinig(g, () => {
    g.box(f, 0, -fuss, 0, 0.5, 1 + fuss, 0.5, vary(r, lt, 0.1));
    g.box(f, 0, 1, 0, 0.62, 0.13, 0.62, vary(r, lt, 0.1));
  });
  if (licht) {
    g.box(f, 0, 1.15, 0, 0.2, 0.28, 0.2, hex(0xffc868), K.glow);
    for (const a of [-0.11, 0.11]) for (const b of [-0.11, 0.11]) g.box(f, a, 1.13, b, 0.03, 0.31, 0.03, IRON);
    g.cyl(f, 0, 1.43, 0, 0.21, 0.02, 0.18, 4, IRON, 0, false);
    g.out.lamps.push([q[0], q[2], 4, q[1] + 1.3]);
  } else g.sphere(f.p(0, 1.28, 0), 0.19, 0.19, 0.19, vary(r, lt, 0.08), 0, 8, 6);
}
// Rahmen auf der Brücke, +z zeigt den Weg entlang
const quer = (m, u) => {
  const a = m.at(u, 0, 0),
    b = m.at(u + 0.2, 0, 0);
  return new Frame(a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2]));
};
// ---------- Torturm über dem Weg ----------
// W halbe innere Breite, B halbe äußere, T halbe Tiefe, n Geschosse, kopf 0 Zinnen mit Helm, 1 steiler Walm mit Ecktürmchen, 2 Fachwerkstube
function torturm(g, f, W, B, T, n, kopf, S, r, unten = 0) {
  g.gross = g.leicht ? 2 : 1.2;
  const { c, lt, pt, tc, rk, rc, pc } = S,
    gh = Math.min(W * 0.9 + 2.2, 4.2), // Scheitel der Durchfahrt
    A = P.mkArch(2 * W, S.spitz ? 0.35 : 0),
    sp = gh - A.rise,
    H0 = gh + 0.75,
    H = H0 + n * 2.35,
    sd = rectSides(f, B, T, 0),
    tor = [{ u: B, v: sp, h: A.rise, w: 2 * W, half: (v) => A.half(v) }, { u: B, v: -3, w: 2 * W, h: sp + 3 }];
  sd.forEach((m, s) => {
    const vorn = s % 2 === 0,
      ops = vorn ? [...tor] : [],
      fe = [];
    for (let k = 0; k < n; k++) {
      const v = H0 + k * 2.35 + 0.55,
        us = vorn ? (k % 2 || B < 2 ? [m.L / 2] : [m.L * 0.3, m.L * 0.7]) : T > 1.5 ? [m.L / 2] : [];
      for (const u of us) {
        const o = { u, v, w: k % 2 ? 0.95 : 0.62, h: 1.2, arch: true, k };
        ops.push(o);
        fe.push(o);
      }
    }
    mauer(g, m, m.L, -unten, H, c, r, { t: 0.3, row: 0.38, len: 0.72, op: ops, seg: 1.4 });
    for (const [u, e] of [[0, 1], [m.L, -1]]) P.quoins(g, m, u, e, -Math.min(unten, 0.3), H, lt, r, { o1: 0.13, w: [0.34, 0.56], h: 0.46 });
    for (const o of fe) P.win(g, m, o.u, o.v, o.w, o.h, r, { kind: S.spitz ? 'gothic' : 'arch', frame: lt, deep: 0.16, mull: o.w > 0.8 ? 1 : 0 });
    steinig(g, () => {
      for (const v of [H0 - 0.12, ...(n > 1 ? [H0 + 2.35 * (n - 1) - 0.12] : [])]) for (let i = 0, k = Math.ceil(m.L / 0.9); i < k; i++) g.hx(m, (m.L * i) / k - (i ? 0 : 0.08), (m.L * (i + 1)) / k + (i < k - 1 ? 0 : 0.08), v, v + 0.2, -0.1, 0.17, vary(r, lt, 0.1));
    });
    if (!vorn) return;
    A.ring(g, m, B, sp, 0.36, -0.5, 0.16, () => P.stoneC(r, lt, 0.5));
    for (const e of [-1, 1]) P.quoins(g, m, B + e * W, e, 0, sp, lt, r, { o0: -0.5, o1: 0.14, w: [0.3, 0.44], over: 0, h: 0.42 });
    // Fallgatter, halb hochgezogen
    if (S.gatter)
      for (let i = 1; i < 9; i++) {
        const x = lerp(-W, W, i / 9),
          y0 = sp + A.rise * 0.42 - (i % 2) * 0.1;
        g.hx(m, B + x - 0.035, B + x + 0.035, y0, sp + A.half ? sp + Math.sqrt(Math.max(0.02, 1 - (x / W) ** 2)) * A.rise + 0.1 : y0 + 1, -0.5, -0.43, IRON);
      }
    // Wappen über dem Tor, Laternen und Behänge daneben
    schild(g, m, B, H0 + 0.24, 0.34, r, pt);
    for (const e of [-1, 1]) {
      P.lantern(g, m, B + e * (W + 0.36), 2.1, r);
      if (S.tuch && B > 2) P.drape(g, m, B + e * (B - 0.5), H0 + 2.15, 0.62, 1.75, pt, r, 0.17);
    }
  });
  // Durchfahrt innen
  g.qk = M.stone;
  const N = 8,
    li = [[-W, -0.05]];
  for (let k = 0; k <= N; k++) {
    const v = Math.sin((k / N) * Math.PI) * A.rise;
    li.push([(k === N / 2 ? 0 : A.half(Math.min(v, A.rise - 0.001)) * (k < N / 2 ? -1 : 1)), sp + v]);
  }
  li.push([W, -0.05]);
  for (let k = 0; k < li.length - 1; k++)
    for (let s = 0; s < 3; s++) {
      const [p, q] = [li[k], li[k + 1]],
        z0 = lerp(-T, T, s / 3),
        z1 = lerp(-T, T, (s + 1) / 3),
        Q = [f.p(p[0], p[1], z0), f.p(q[0], q[1], z0), f.p(q[0], q[1], z1), f.p(p[0], p[1], z1)],
        cen = f.p(0, 1.6, (z0 + z1) / 2);
      g.quad(...Q, vary(r, c, 0.12).map((x) => x * 0.62), 0, [0, 1, 2].map((j) => Q[0][j] + Q[2][j] - cen[j]));
    }
  g.qk = 0;
  const F = f.sub(0, H, 0),
    st = { rk, rc, tc };
  g.box(F, 0, -0.1, 0, 2 * B - 0.3, 0.12, 2 * T - 0.3, PAL.wood[1]);
  if (kopf === 0) {
    for (const m of rectSides(F, B + 0.1, T + 0.1, 0)) P.battle(g, m, m.L, 0.3, r, c, { form: S.zinne });
    const b = Math.min(B, T) - 0.55;
    for (const m of rectSides(F, b, b, 0)) {
      P.plaster(g, m, m.L, 0, 1.75, [], pc, r, 9, 0.2, c, 0);
      holz(g, () => {
        for (const u of [0.08, m.L / 2, m.L - 0.08]) g.hx(m, u - 0.08, u + 0.08, 0, 1.75, -0.02, 0.06, vary(r, tc, 0.1));
        g.hx(m, 0, m.L, 1.6, 1.78, -0.02, 0.08, tc);
      });
      P.win(g, m, m.L / 2 + (m.L > 2.4 ? m.L * 0.24 : 0.36), 0.6, 0.44, 0.7, r, { frame: tc });
    }
    pyramid(g, F, b + 0.42, 1.7, (b + 0.42) * 2.3, st, r);
    P.banner(g, F, 0, 1.7 + (b + 0.42) * 2.3 - 0.15, 0, pt, 1.6, 1.3);
  } else {
    let y = 0,
      [b, t] = [B, T];
    if (kopf === 2) {
      // Fachwerkstube kragt aus
      b += 0.32;
      t += 0.32;
      for (const m of rectSides(F, b, t, 0)) {
        const nb = Math.max(2, Math.round(m.L / 1.35)),
          bays = [...Array(nb)].map((_, i) => ({ w: m.L / nb, u: ((i + 0.5) * m.L) / nb, blank: i % 2 === (nb > 3 ? 0 : 1), sill: 0.85 }));
        P.plaster(g, m, m.L, 0, 2.3, [], pc, r, 9, 0.2, c, 0);
        P.timber(g, m, m.L, 2.3, bays, tc, r, S.spitz ? 5 : 2);
        for (const q of bays) if (!q.blank) P.win(g, m, q.u, 0.87, 0.72, 1, r, { frame: tc, paint: pt, box: r.is(0.5) });
        holz(g, () => {
          for (let u = 0.2; u < m.L; u += 0.62) g.hx(m, u - 0.08, u + 0.08, -0.22, 0, -0.45, 0.03, vary(r, tc, 0.1));
        });
      }
      y = 2.3;
    } else
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          // Ecktürmchen
          const e = F.sub(x * (B + 0.05), 0, z * (T + 0.05)),
            q = P.polyMap(e, 0.5, 0.5, 2, -0.9);
          steinig(g, () => {
            g.cyl(e, 0, -1.7, 0, 0.12, 0.54, 0.8, 9, vary(r, lt, 0.08));
          });
          P.plaster(g, q, q.L, 0, 1.75, [], pc, r, 0.55, 0.1, c, 0);
          P.win(g, q, ((Math.atan2(x, z) + TAU) % TAU) * 0.5, 0.7, 0.3, 0.6, r, { kind: 'slit', frame: lt });
          g.gross = g.leicht ? 2 : 1.5;
          P.coneRoof(g, e, 0.8, 0.72, 1.9, rk, rc, r);
          g.gross = g.leicht ? 2 : 1.2;
        }
    P.gableRoof(g, b >= t ? F : F.sub(0, 0, 0, Math.PI / 2), { L: 2 * Math.max(b, t), D: Math.min(b, t), y, p: S.steil, ov: 0.4, ox: 0.35, kind: rk, col: rc, hip: 1, mat: 'putz', pc, tc, seed: S.seed + 7, winr: 0 });
    const hr = y + (Math.min(b, t) + 0.4) * S.steil;
    if (S.fahne) P.banner(g, F, 0, hr - 0.1, 0, pt, 1.7, 1.35);
    else P.vane(g, F, 0, hr + 0.15, 0, r);
  }
  return f.y + H;
}
// kleines Wappen
export function schild(g, m, u, v, s, r, c) {
  const c2 = r.p([GOLD, PAL.plaster[3], ...PAL.paint.slice(0, 4)]),
    z = 0.13;
  steinig(g, () => {
    g.hx(m, u - s * 1.15, u + s * 1.15, v - 0.05, v + s * 2.3, 0.02, z - 0.02, vary(r, PAL.stone[2], 0.08));
  });
  for (const e of [0, 1]) {
    const k = e ? c2 : c,
      a = e ? u : u - s * 0.85,
      b = e ? u + s * 0.85 : u;
    g.hx(m, a, b, v + s * 0.95, v + s * 2.05, z - 0.03, z + 0.03, k);
    g.hq(m, e ? a : a + s * 0.75, e ? b - s * 0.75 : b, a, b, v + 0.02, v + s * 0.95, z - 0.03, z + 0.03, k);
  }
  g.sphere(m.at(u, v + s * 1.25, z + 0.04), s * 0.26, s * 0.3, s * 0.12, GOLD, 0, 7, 5);
}
// ---------- Krämerbrücke ----------
function haeuser(g, m, it, u0, u1, r, X) {
  const W = it.w / 2 + RAND,
    L = u1 - u0;
  for (const e of [-1, 1]) {
    const q = rng(it.seed, 621, e + 2),
      n = Math.max(1, Math.round(L / 3.55));
    if (L < 2.7) return;
    const ws = [...Array(n)].map(() => q.r(0.86, 1.16)),
      sum = ws.reduce((a, b) => a + b),
      // eine Lücke mit Ausblick, wenn genug Häuser da sind
      lu = n > (g.leer ?? 3) ? 1 + q.i(n - 2) : -1;
    let u = 0;
    const lose = ws.map((k, i) => {
      const w = (k / sum) * L,
        o = { t: 'house', id: i + 1, x: u + w / 2, z: 0, rot: 0, w: w - 0.01, d: TIEF + 0.02 * (i % 3), h: it.hh ?? q.p([2, 2, 2, 3, 2, 1, 2]), seed: q.i(1e6), u: u + w / 2, w0: w, roof: it.roof || q.p(['ziegel', 'ziegel', 'schiefer', 'schindel']), hip: q.p([0, 0, 0, 0.5]), pitch: q.r(1.05, 1.5), rc: 1 + q.i(5) };
      // Wand an Wand zu benachbarten Farben: abwechselnd Fachwerk und Putz
      o.mat = q.is(0.62) ? 'fach' : q.is(0.75) ? 'putz' : 'stein';
      o.wc = ((X.farbe + i * 3 + (e > 0 ? 4 : 0)) % PAL.plaster.length) + 1;
      u += w;
      return o;
    });
    lose.forEach((o, i) => {
      if (i === lu) return terrasse(g, m, u0 + o.u, o.w0, e, W, X, q);
      const p = m.at(u0 + o.u, 0, e * (W + TIEF / 2)),
        a = m.at(u0 + o.u, 0, 0),
        F = new Frame(p[0], a[1], p[2], Math.atan2(a[0] - p[0], a[2] - p[2]));
      if (g.leicht) return leichtHaus(g, F, o.w, TIEF, o.h, o.mat === 'stein' ? PAL.stone[2] : PAL.plaster[o.wc - 1], PAL[o.roof][o.rc - 1], X.tc, rng(o.seed, 5));
      const nb = [i - 1, i, i + 1].filter((k) => lose[k] && k !== lu).map((k) => lose[k]),
        key = 'h' + nb.map((k) => [(o.id - k.id) * e, k.id % 3, k.w.toFixed(1), k.h, k.seed, k.roof, k.rc, k.mat, k.wc].join()).join('|'),
        b = gemerkt(key, () => {
          // auf der einen Seite schaut das Haus andersherum, sein Nachbar steht dann links statt rechts.
          // nur gerundete Maße, sonst hinge das Haus davon ab, wie gezogen wurde
          const b_ = (k) => +k.w.toFixed(1),
            l = nb.map((k) => ({ ...k, x: (Math.sign(o.id - k.id) * e * (b_(k) + b_(o))) / 2, u: 0, w0: 0, d: +k.d.toFixed(2), w: b_(k) }));
          return house(l[nb.indexOf(o)], { ...frei(TIEF, hausplan(o.h * 2.6 - 0.1, false, 1.28)), J: J.joins(l, () => 0).get(o.id) });
        });
      dazu(g, b, F);
    });
  }
}
// Lücke zwischen den Häusern: Bank, Blumen, Blick aufs Wasser
function terrasse(g, m, u, w, e, W, X, r) {
  const q = { at: (a, v, o) => m.at(u - w / 2 + a, v, e * (W + HANG + o)) };
  wange(g, m, u - w / 2, u + w / 2, e, W + HANG - 0.12, X.c, X.lt, r);
  steinig(g, () => {
    const k = Math.round(HANG / 0.55);
    for (let i = 0, n = Math.round(w / 0.6); i < n; i++) for (let j = 0; j < k; j++) g.hx(q, (w * i) / n + 0.01, (w * (i + 1)) / n - 0.01, -0.06, 0.03 + r() * 0.02, -HANG + (HANG * j) / k + 0.01, -HANG + (HANG * (j + 1)) / k - 0.01, vary(r, X.lt, 0.14));
  });
  const s = (a, o, d = 0) => {
    const p = m.at(u + a, 0.03, e * (W + o)),
      z = m.at(u + a, 0.03, 0);
    return new Frame(p[0], p[1], p[2], Math.atan2(z[0] - p[0], z[2] - p[2]) + d);
  };
  mini.bench(g, s(0, HANG - 0.62), r);
  for (const a of [-1, 1]) mini.pot(g, s(a * (w / 2 - 0.42), HANG - 0.6), r);
  if (w > 2.9) mini[r.p(['barrel', 'crate', 'sack'])](g, s(r.p([-1, 1]) * (w / 2 - 0.45), 0.55), r);
  P.flowerBox(g, { at: (a, v, o) => q.at(a, v, o) }, w / 2, 0.72, w * 0.62, r);
}
function kraemer(g, m, seg, it, ctx, s0, s1, X, r) {
  const hw = it.w / 2 + 0.2,
    [a, b] = [s0 + seg.ra[0], s1 - seg.ra[1]],
    B = it.w / 2 + RAND + HANG,
    fo = form(it),
    lang = b - a,
    // Torkapelle am Anfang, wenn Platz für Häuser bleibt
    tt = fo === 1 && lang > 6.4 ? 3.3 : 0,
    h0 = a + tt;
  bogenwerk(g, m, ctx, a, b, B, X.c, X.lt, r);
  rampe(g, m, ctx, s0, a, hw, X.c, r);
  rampe(g, m, ctx, b, s1, hw, X.c, r);
  // Stirnseiten des breiten Teils
  // wo ein Haus endet, steht es auf einem Eckpfeiler statt auf Streben
  const ECK = 0.8,
    aus = it.w / 2 + RAND + TIEF + 0.1;
  for (const [u, e] of [[a, -1], [b, 1]])
    for (const k of [-1, 1]) {
      const eck = !(tt && e < 0),
        C = eck ? aus : B,
        v0 = Math.max(-7, Math.min(...[hw, B, C].map((o) => ((q) => ctx.h(q[0], q[2]) - q[1])(m.at(u, 0, k * o)))) - 0.5),
        at = (d, o) => (x, v, z) => m.at(u - e * (d + (o ? x : -z)), v, k * (o ? o + z : hw + x));
      mauer(g, { at: at(0, 0) }, C - hw + (eck ? 0 : 0.05), v0, -0.02, X.c, r, { t: 0.3, row: 0.39, len: 0.76 });
      if (!eck) continue;
      mauer(g, { at: at(0, C) }, ECK, v0, -0.02, X.c, r, { t: 0.3, row: 0.34, len: 0.5 });
      mauer(g, { at: (x, v, z) => m.at(u - e * (ECK + z), v, k * (C - x)) }, C - B + 0.1, v0, -0.02, X.c, r, { t: 0.3, row: 0.34, len: 0.5 });
      P.quoins(g, { at: at(0, C) }, 0, 1, v0, -0.02, X.lt, r, { o1: 0.12, w: [0.3, 0.46], h: 0.42 });
    }
  belag(g, m, s0, s1, it.w / 2 + 0.1, X.lt, r);
  // Gesims und Balkenlage unter den Häusern
  const n = Math.max(1, Math.round(lang / 1.1));
  steinig(g, () => {
    for (let i = 0; i < n; i++)
      for (const e of [-1, 1]) {
        const [p, q] = [lerp(a, b, i / n), lerp(a, b, (i + 1) / n)];
        g.hx(m, p + 0.008, q - 0.008, -0.05, 0.1, e * (it.w / 2 + 0.06), e * (it.w / 2 + RAND + 0.06), vary(r, X.lt, 0.1));
        g.hx(m, p + 0.004, q - 0.004, -0.34, -0.16, e * (B - 0.2), e * (B + 0.16), vary(r, X.lt, 0.1));
      }
  });
  const da = h0,
    db = b;
  holz(g, () => {
    for (const e of [-1, 1]) {
      const k = Math.max(1, Math.round((db - da) / 1.12));
      for (let i = 0; i < k; i++) {
        const [p, q] = [lerp(da, db, i / k), lerp(da, db, (i + 1) / k)];
        g.hx(m, p + 0.006, q - 0.006, -0.15, 0.0, e * (it.w / 2 + RAND), e * (B + 0.72), vary(r, X.tc, 0.12));
      }
      for (let i = 0; i <= k; i++) {
        const u = clamp(lerp(da, db, i / k), da + 0.12, db - 0.12);
        if (u > b - ECK || (!tt && u < a + ECK)) continue;
        bar(g, m.at(u, -0.24, e * (B - 0.3)), m.at(u, -0.24, e * (B + 0.76)), 0.16, 0.17, vary(r, X.tc, 0.12));
        bar(g, m.at(u, -1.35, e * (B + 0.02)), m.at(u, -0.3, e * (B + 0.62)), 0.13, 0.13, vary(r, X.tc, 0.12));
      }
    }
  });
  g.leer = tt ? 2 : 3; // ab wie vielen Plätzen einer frei bleibt
  haeuser(g, m, it, h0, b, r, X);
  if (tt) {
    const f = quer(m, a + tt / 2);
    torturm(g, f, it.w / 2 + 0.05, it.w / 2 + 1.15, tt / 2 - 0.1, 2, 1 + (it.seed & 1), { ...X, spitz: 1, steil: 1.9, seed: it.seed, fahne: 1 }, rng(it.seed, 623), 0.4);
    for (const e of [-1, 1]) {
      // schmaler Platz neben dem Turm
      wange(g, m, a, a + tt, e, B - 0.15, X.c, X.lt, r);
      const p = m.at(a + tt / 2, 0.02, e * (it.w / 2 + 1.15 + 0.85)),
        z = m.at(a + tt / 2, 0, 0),
        F = new Frame(p[0], p[1], p[2], Math.atan2(z[0] - p[0], z[2] - p[2]) + Math.PI);
      steinig(g, () => {
        for (let i = 0; i < 5; i++) g.hx(m, a + (tt * i) / 5 + 0.01, a + (tt * (i + 1)) / 5 - 0.01, -0.08, 0.02, e * (it.w / 2 + 1), e * (B - 0.1), vary(r, X.lt, 0.12));
      });
      mini[e > 0 ? 'bench' : 'barrel'](g, F, r);
      mini.pot(g, F.sub(1.05, 0, 0), r);
    }
  }
  // Schwibbogen: ein Zimmer über der Gasse verbindet zwei Häuser
  if (fo === 2 && lang > 5.5) {
    const us = lang > 15 ? [0.3, 0.72] : [0.5];
    for (const [i, t] of us.entries()) zimmer(g, quer(m, lerp(a, b, t)), it.w / 2 + RAND + 0.15, X, rng(it.seed, 625, i));
  }
  for (const [u, e] of [[s0 + 0.3, 1], [s1 - 0.3, -1]]) for (const k of [-1, 1]) pfosten(g, m, u, k * hw, X.lt, r, 1), wange(g, m, e > 0 ? u : b, e > 0 ? a : u, k, hw, X.c, X.lt, r);
  g.out.bau = { hw: B + 0.5, H: 6 };
  g.out.dam = true;
  g.out.top = seg.H + 8.5;
  // zu Fuß geht es unter den Häusern nicht durch
  for (let u = a + 0.6; u < b; u += 1.3) for (const k of [-1, 1]) for (const o of [1.1, 2.3]) sperre(g, m, u, k * (it.w / 2 + o), 1.05);
}
const sperre = (g, m, u, o, r) => {
  const q = m.at(u, 0, o);
  (g.out.obst ??= []).push([q[0], q[2], r]);
};
function zimmer(g, f, W, X, r) {
  const T = 1.05,
    y = 2.95,
    h = 2.05,
    F = f.sub(0, y, 0);
  holz(g, () => {
    for (const z of [-T, -T / 3, T / 3, T]) bar(g, F.p(-W, -0.02, z), F.p(W, -0.02, z), 0.17, 0.2, vary(r, X.tc, 0.1));
    for (const z of [-T, T]) for (const e of [-1, 1]) bar(g, F.p(e * W, -0.75, z), F.p(e * (W - 0.72), -0.06, z), 0.13, 0.13, vary(r, X.tc, 0.1));
    g.box(F, 0, 0.06, 0, 2 * W, 0.08, 2 * T, vary(r, PAL.wood[1], 0.1));
  });
  const pc = r.p(PAL.plaster);
  for (const s of [0, 2]) {
    const m = rectSides(F, W, T, 0.1)[s],
      n = Math.max(3, Math.round(m.L / 1.05)),
      bays = [...Array(n)].map((_, i) => ({ w: m.L / n, u: ((i + 0.5) * m.L) / n, blank: i === 0 || i === n - 1, sill: 0.6 }));
    P.plaster(g, m, m.L, 0, h, [], pc, r, 9, 0.18, X.c, 0);
    P.timber(g, m, m.L, h, bays, X.tc, r, 1);
    for (const b of bays) if (!b.blank) P.win(g, m, b.u, 0.68, 0.62, 0.98, r, { frame: X.tc, box: b === bays[n >> 1] });
  }
  P.gableRoof(g, F, { L: 2 * W + 0.7, D: T, y: h + 0.1, p: 1.05, ov: 0.3, ox: 0, kind: X.rk, col: X.rc, mat: 'putz', pc, tc: X.tc, seed: r.i(1e6), winr: 0, ends: [0, 0] });
  P.lantern(g, { at: (u, v, o) => F.p(u, v - 0.72, T + o * 0.3) }, 0, 0, r);
}
// ---------- Turmbrücke ----------
function tuerme(g, m, seg, it, ctx, s0, s1, X, r) {
  const hw = it.w / 2 + 0.22,
    fo = form(it),
    [a, b] = [s0 + seg.ra[0], s1 - seg.ra[1]],
    lang = b - a,
    W = it.w / 2 + 0.02,
    B = W + 0.95,
    T = clamp(lang * 0.16, 1.15, 1.75),
    S = { ...X, gatter: 1, tuch: 1, spitz: rng(it.seed, 631).i(2), steil: rng(it.seed, 632).r(1.5, 2.1), seed: it.seed, zinne: X.zi, fahne: 1 },
    h = it.hh ?? clamp(Math.round(1 + lang / 14), 1, 2);
  // wo Türme stehen, wird der Leib breiter
  let us = fo === 1 ? [(a + b) / 2] : [a + T + 0.1, b - T - 0.1];
  if (lang < 4 * T + 1.5 && us.length > 1) us = [(a + b) / 2];
  const feld = [];
  let u = s0 + seg.ra[0] * 0.55;
  const ende = s1 - seg.ra[1] * 0.55;
  rampe(g, m, ctx, s0, u, hw, X.c, r);
  for (const t of us) {
    if (t - T - u > 0.3) feld.push([u, t - T]);
    u = t + T;
  }
  if (ende - u > 0.3) feld.push([u, ende]);
  for (const [p, q] of feld) q - p > 2.6 ? bogenwerk(g, m, ctx, p, q, hw, X.c, X.lt, r) : rampe(g, m, ctx, p, q, hw, X.c, r);
  rampe(g, m, ctx, ende, s1, hw, X.c, r);
  belag(g, m, s0, s1, it.w / 2 + 0.12, X.lt, r);
  let v = s0 + 0.3;
  const st = [];
  for (const [i, t] of us.entries()) {
    const f = quer(m, t),
      tief = (o, z) => ((q) => q[1] - ctx.h(q[0], q[2]))(f.p(o, 0, z)),
      un = Math.max(1, ...[-B, 0, B].flatMap((o) => [-T, T].map((z) => tief(o, z)))) + 0.7;
    st.push([v, t - T - 0.05]);
    v = t + T + 0.05;
    if (fo === 2) rund(g, f, W, T, h + 1, S, it, i, un, r);
    else {
      const f2 = i ? f.sub(0, 0, 0, Math.PI) : f;
      torturm(g, f2, W, B, T, fo === 1 ? h + 1 : h, (X.kopf + (fo === 0 ? 0 : 1)) % 3, S, rng(it.seed, 633, fo === 0 && it.seed % 3 ? 0 : i), 0.05);
      // Pfeiler unter dem Turm, nach unten breiter
      pfeiler(g, f, B, T, un, X, r);
    }
    for (const e of [-1, 1]) for (const z of [-T * 0.5, T * 0.5]) sperre(g, m, t + z, e * (W + 0.75), 0.75);
  }
  st.push([v, s1 - 0.3]);
  for (const e of [-1, 1]) {
    for (const [p, q] of st) {
      wange(g, m, p, q, e, hw, X.c, X.lt, r);
      const n = Math.floor((q - p) / 5);
      for (let i = 1; i <= n; i++) pfosten(g, m, lerp(p, q, i / (n + 1)), e * (hw - 0.05), X.lt, r, i % 2, 0.1);
    }
    for (const x of [s0 + 0.3, s1 - 0.3]) pfosten(g, m, x, e * hw, X.lt, r, 1);
  }
  g.out.bau = { hw: B + 0.4, H: 7 };
  g.out.dam = true;
  g.out.top = seg.H + 14;
}
function pfeiler(g, f, B, T, un, X, r) {
  for (const m of rectSides(f, B + 0.08, T + 0.08, 0)) mauer(g, { ...m, at: (u, v, o) => m.at(u, v, o - v * 0.05) }, m.L, -un, 0.02, X.c, r, { t: 0.4, row: 0.4, len: 0.8, seg: 1.4 });
  steinig(g, () => {
    for (const e of [-1, 1]) {
      const q = (y, s, z) => [f.p(e * B, y, -T * s), f.p(e * B, y, T * s), f.p(e * (B + z), y, 0.14 * s), f.p(e * (B + z), y, -0.14 * s)],
        y1 = -0.75;
      for (let y = -un; y < y1 - 0.05; ) {
        const h = Math.min(r.r(0.38, 0.5), y1 - y);
        g.hex8([...q(y + 0.01, 0.95, 1.35 + r() * 0.05), ...q(y + h - 0.01, 0.95, 1.35 + r() * 0.05)], P.stoneC(r, X.c, 0.7));
        y += h;
      }
      g.hex8([...q(y1, 1.02, 1.47), ...q(y1 + 0.14, 1.02, 1.47)], vary(r, X.lt, 0.1));
      g.hex8([...q(y1 + 0.14, 0.98, 1.36), ...q(y1 + 1.1, 0.7, 0.1)], vary(r, X.lt, 0.1));
    }
  });
}
// Zwei runde Türme mit Torbogen dazwischen
function rund(g, f, W, T, n, S, it, i, un, r) {
  const R0 = 1.32,
    top = ['kegel', 'kegel', 'zinnen'][S.zi % 3];
  for (const e of [-1, 1]) {
    const o = { t: 'tower', x: 0, z: 0, rot: (e * -Math.PI) / 2, r: R0, h: n + (e > 0 && it.seed % 2 ? 1 : 0), seed: (it.seed % 1e5) + 7, top, mat: 'stein', roof: S.rk, rc: S.rn };
    const b = gemerkt('t' + JSON.stringify(o) + un.toFixed(1), () => tower(o, { ...frei(0, hausplan(-99)), free: () => false, nearPath: () => null, ymin: -un + 0.4 }));
    dazu(g, b, f.sub(e * (W + R0 + 0.02), 0, 0));
  }
  // Torhaus dazwischen
  const A = P.mkArch(2 * W, 0),
    gh = Math.min(W * 0.9 + 2.2, 4.2),
    sp = gh - A.rise,
    H = gh + 1.5,
    F = f;
  for (const s of [0, 2]) {
    const m = rectSides(F, W + 0.25, 0.75, 0)[s],
      op = [{ u: W + 0.25, v: sp, h: A.rise, w: 2 * W, half: (v) => A.half(v) }, { u: W + 0.25, v: -3, w: 2 * W, h: sp + 3 }];
    mauer(g, m, m.L, 0, H, S.c, r, { t: 0.3, row: 0.36, len: 0.66, op, seg: 1.4 });
    A.ring(g, m, W + 0.25, sp, 0.34, -0.75, 0.14, () => P.stoneC(r, S.lt, 0.5));
    P.battle(g, m, m.L, H, r, S.c, { form: S.zinne });
    schild(g, m, W + 0.25, gh + 0.42, 0.3, r, S.pt);
    for (let k = 1; k < 9; k++) {
      const x = lerp(-W, W, k / 9);
      g.hx(m, W + 0.25 + x - 0.035, W + 0.25 + x + 0.035, sp + A.rise * 0.42 - (k % 2) * 0.1, sp + Math.sqrt(Math.max(0.02, 1 - (x / W) ** 2)) * A.rise + 0.1, -0.55, -0.48, IRON);
    }
  }
  g.box(F, 0, H - 0.1, 0, 2 * W, 0.12, 1.4, PAL.wood[1]);
}
// ---------- Gedeckte Holzbrücke ----------
function gedeckt(g, m, p, seg, it, ctx, s0, s1, X, r) {
  const hw = it.w / 2 + 0.24,
    fo = form(it),
    [a, b] = [s0 + seg.ra[0], s1 - seg.ra[1]],
    L = b - a,
    h = 2.55,
    n = Math.max(2, Math.round(L / 2.15)),
    bw = L / n,
    un = (u, o = 0) => ((q) => ctx.h(q[0], q[2]) - q[1])(m.at(u, 0, o)),
    J_ = X.joch, // 0 Stein, 1 Holz
    k = boegen(L, 7),
    tc = X.tc;
  // Widerlager
  for (const [u0, u1] of [[s0, a + 0.35], [b - 0.35, s1]]) rampe(g, m, ctx, u0, u1, hw, X.c, r);
  for (const [u, e] of [[a + 0.35, 1], [b - 0.35, -1]]) {
    const v0 = Math.min(un(u, -hw), un(u), un(u, hw)) - 0.6;
    mauer(g, { at: (x, v, o) => m.at(u + e * o, v, x - hw) }, 2 * hw, v0, -0.02, X.c, r, { t: 0.3, row: 0.39, len: 0.76 });
  }
  belag(g, m, s0, a, it.w / 2 + 0.1, X.lt, r);
  belag(g, m, b, s1, it.w / 2 + 0.1, X.lt, r);
  // Pfeiler oder Joche, dazwischen das Sprengwerk
  for (let i = 1; i < k; i++) {
    const u = lerp(a, b, i / k);
    if (J_ === 0) {
      const y = Math.min(un(u, -hw), un(u, hw), un(u)) - 0.6;
      for (const e of [-1, 1]) mauer(g, { at: (x, v, o) => m.at(u - 0.5 + x, v, e * (hw - 0.1 + o)) }, 1, y, -0.45, X.c, r, { t: 0.3, row: 0.34, len: 0.5 });
      for (const e of [-1, 1]) mauer(g, { at: (x, v, o) => m.at(u + e * (0.5 + o), v, x - hw + 0.1) }, 2 * hw - 0.2, y, -0.45, X.c, r, { t: 0.3, row: 0.34, len: 0.6 });
      steinig(g, () => {
        for (const e of [-1, 1]) {
          const q = (v, z) => [m.at(u - 0.5, v, e * (hw - 0.15)), m.at(u + 0.5, v, e * (hw - 0.15)), m.at(u + 0.08, v, e * (hw + z)), m.at(u - 0.08, v, e * (hw + z))];
          for (let v = y; v < -1; v += 0.4) g.hex8([...q(v + 0.01, 0.62), ...q(v + 0.39, 0.6)], P.stoneC(r, X.c, 0.7));
          g.hex8([...q(-1.02, 0.6), ...q(-0.55, 0)], vary(r, X.lt, 0.1));
        }
        g.hx(m, u - 0.6, u + 0.6, -0.5, -0.38, -hw - 0.05, hw + 0.05, vary(r, X.lt, 0.1));
      });
    } else
      holz(g, () => {
        for (const o of [-hw - 0.35, -hw * 0.4, hw * 0.4, hw + 0.35]) bar(g, m.at(u, un(u, o) - 0.6, o * 1.12), m.at(u, -0.4, o * 0.9), 0.24, 0.24, vary(r, tc, 0.12));
        bar(g, m.at(u, -0.45, -hw - 0.35), m.at(u, -0.45, hw + 0.35), 0.24, 0.26, vary(r, tc, 0.1));
        for (const e of [-1, 1]) bar(g, m.at(u, -0.55, -e * hw), m.at(u, Math.max(un(u), -2.6), e * hw), 0.12, 0.14, vary(r, tc, 0.12));
      });
  }
  holz(g, () => {
    const sf = L / k;
    for (let i = 0; i < k; i++) {
      const u0 = lerp(a, b, i / k) + 0.42,
        u1 = lerp(a, b, (i + 1) / k) - 0.42,
        v = -clamp(seg.H - WL - 0.25, 0.75, Math.min(2.1, sf * 0.34)),
        t = (u1 - u0) * 0.3;
      oeffnung(g, m, u0, u1, hw + 0.35, (u) => m.at(u, 0, 0)[1] - 0.7 + (v + 0.6) * clamp(1 - Math.min(u - u0, u1 - u) / t));
      for (const o of [-hw + 0.12, 0, hw - 0.12]) {
        bar(g, m.at(u0 - 0.1, v, o), m.at(u0 + t, -0.46, o), 0.17, 0.2, vary(r, tc, 0.1));
        bar(g, m.at(u1 + 0.1, v, o), m.at(u1 - t, -0.46, o), 0.17, 0.2, vary(r, tc, 0.1));
        bar(g, m.at(u0 + t - 0.15, -0.46, o), m.at(u1 - t + 0.15, -0.46, o), 0.17, 0.18, vary(r, tc, 0.1));
      }
      for (const u of [u0 + t, u1 - t]) bar(g, m.at(u, -0.6, -hw - 0.1), m.at(u, -0.6, hw + 0.1), 0.16, 0.16, vary(r, tc, 0.1));
    }
    // Längsbalken und Bohlen
    for (const o of [-hw + 0.1, 0, hw - 0.1]) for (let i = 0; i < n; i++) bar(g, m.at(a + i * bw, -0.24, o), m.at(a + (i + 1) * bw, -0.24, o), 0.24, 0.27, vary(r, tc, 0.1));
    for (let u = a - 0.02; u < b - 0.05; u += 0.27) g.hx(m, u + 0.01, Math.min(b, u + 0.262), -0.1, 0.03 + r() * 0.025, -hw - 0.06, hw + 0.06, vary(r, PAL.wood[r.i(4)], 0.14));
  });
  // Ständer, Rähm, Kopfbänder, Querbalken
  const bg = seg.H + h;
  holz(g, () => {
    for (let i = 0; i <= n; i++) {
      const u = a + i * bw + (i ? (i < n ? 0 : -0.1) : 0.1);
      for (const e of [-1, 1]) {
        g.hx(m, u - 0.1, u + 0.1, -0.35, h, e * hw - 0.1, e * hw + 0.1, vary(r, tc, 0.1));
        if (i < n) bar(g, m.at(a + i * bw, h - 0.09, e * hw), m.at(a + (i + 1) * bw, h - 0.09, e * hw), 0.2, 0.2, vary(r, tc, 0.1));
        bar(g, m.at(u, h - 0.62, e * (hw - 0.06)), m.at(u, h - 0.04, e * (hw - 0.62)), 0.11, 0.12, vary(r, tc, 0.12));
      }
      bar(g, m.at(u, h + 0.02, -hw - 0.18), m.at(u, h + 0.02, hw + 0.18), 0.17, 0.2, vary(r, tc, 0.1));
    }
    // Tragwerk in der Wand: großer Bogen, Kreuze oder Doppelstreben
    for (const e of [-1, 1]) {
      const o = e * (hw - (fo ? 0.12 : 0));
      if (X.werk === 0 && L > 5) {
        const N = Math.max(8, Math.round(L / 1.1)),
          y = (t) => 0.1 + Math.sin(Math.PI * t) * (h - 0.35);
        for (let i = 0; i < N; i++) bar(g, m.at(lerp(a, b, i / N), y(i / N), o - e * 0.08), m.at(lerp(a, b, (i + 1.04) / N), y((i + 1) / N), o - e * 0.08), 0.13, 0.26, vary(r, tc, 0.1));
      } else
        for (let i = 0; i < n; i++) {
          const [p, q] = [a + i * bw + 0.08, a + (i + 1) * bw - 0.08],
            s = i < n / 2;
          bar(g, m.at(s ? p : q, 0.12, o), m.at(s ? q : p, h - 0.2, o), 0.12, 0.15, vary(r, tc, 0.12));
          if (X.werk === 1) bar(g, m.at(s ? q : p, 0.12, o - e * 0.03), m.at(s ? p : q, h - 0.2, o - e * 0.03), 0.12, 0.13, vary(r, tc, 0.12));
        }
    }
  });
  // Seiten: Geländer mit Blumen, Bretter mit Luken oder Fachwerk
  const mitte = n >> 1;
  for (const e of [-1, 1])
    for (let i = 0; i < n; i++) {
      const q = { L: bw - 0.2, at: (u, v, o) => m.at(a + i * bw + 0.1 + u, v, e * (hw + o)) },
        w = bw - 0.2;
      if (fo === 0) {
        holz(g, () => {
          for (const v of [0.18, 0.92]) g.hx(q, 0, w, v, v + 0.09, -0.05, 0.05, vary(r, tc, 0.1));
          for (let j = 0, N = Math.round(w / 0.21); j < N; j++) g.hx(q, ((j + 0.5) * w) / N - 0.03, ((j + 0.5) * w) / N + 0.03, 0.26, 0.93, -0.03, 0.03, vary(r, X.gel, 0.12));
        });
        if ((i + (e > 0)) % 2 === 0 || n < 4) P.flowerBox(g, q, w / 2, 0.98, w * 0.72, r);
      } else {
        const oben = fo === 1 ? h - 0.1 : 1.0;
        const o = fo === 1 ? [{ u: w / 2, v: 1.05, w: w * 0.5, h: 0.75 }] : [];
        if (fo === 1) P.boards(g, q, w, -0.3, oben, o, X.brett, r);
        else {
          P.plaster(g, q, w, 0, oben, [], X.pc, r, 9, 0.12, X.c, 0);
          holz(g, () => {
            for (const v of [-0.02, oben - 0.12]) g.hx(q, 0, w, v, v + 0.16, -0.14, 0.07, vary(r, tc, 0.1));
            g.beam(q, 0.05, 0.1, w * 0.5, oben - 0.1, 0.12, -0.02, 0.05, vary(r, tc, 0.1));
            g.beam(q, w * 0.5, oben - 0.1, w - 0.05, 0.1, 0.12, -0.02, 0.05, vary(r, tc, 0.1));
            for (const v of [h * 0.72]) g.hx(q, 0, w, v, v + 0.1, -0.05, 0.05, vary(r, tc, 0.1));
          });
          if (i % 2 === (e > 0 ? 1 : 0)) P.flowerBox(g, q, w / 2, 1.06, w * 0.7, r);
        }
        if (fo === 1) {
          holz(g, () => {
            for (const [v, t] of [[0.99, 0.08], [1.78, 0.08]]) g.hx(q, w * 0.22, w * 0.78, v, v + t, -0.06, 0.09, vary(r, X.gel, 0.1));
            for (const x of [0.23, 0.77]) g.hx(q, w * x - 0.045, w * x + 0.045, 1.02, 1.8, -0.06, 0.08, vary(r, X.gel, 0.1));
          });
          if (i === mitte || r.is(0.35)) P.flowerBox(g, q, w / 2, 1.0, w * 0.5, r);
        }
      }
    }
  // Dach: gerade in einem Stück, bei Biegung in Stücken
  const am = (u) => {
      const q = m.at(u, 0, 0),
        z = m.at(u + 0.1, 0, 0);
      return Math.atan2(z[0] - q[0], z[2] - q[2]);
    },
    krumm = Math.abs(Math.sin(am(b - 0.2) - am(a + 0.1))) > 0.03 || Math.abs(Math.sin(am((a + b) / 2) - am(a + 0.1))) > 0.03,
    T = krumm ? n : 1,
    D = hw + 0.05,
    F = [];
  for (let i = 0; i < T; i++) {
    const [p, q] = [m.at(lerp(a, b, i / T), 0, 0), m.at(lerp(a, b, (i + 1) / T), 0, 0)],
      f = new Frame((p[0] + q[0]) / 2, seg.H, (p[2] + q[2]) / 2, Math.atan2(q[0] - p[0], q[2] - p[2]) - Math.PI / 2);
    F.push(f);
    P.gableRoof(g, f, { L: hyp(q[0] - p[0], q[2] - p[2]) + (krumm ? 0.16 : 0.1), D, y: h + 0.12, p: X.p, ov: 0.5, ox: krumm ? 0.02 : 0.42, kind: X.rk, col: X.rc, mat: fo === 2 ? 'fach' : 'holz', pc: fo === 2 ? X.pc : X.brett, tc, seed: it.seed + i, winr: 0, gable: krumm ? 0 : [2, 5, 3][X.zi % 3], ends: krumm ? [i === T - 1 ? 1 : 0, i ? 0 : 1] : [1, 1], sag: krumm ? 0 : 0.1 });
  }
  const first = h + 0.12 + X.p * D;
  // Dachreiter mit Glocke oder Zwerchhäuser über der Mitte
  if (!krumm && L > 6 && X.zi < 3) {
    const f = F[0];
    if (X.zi === 0) {
      const y = first - 0.35,
        e = f.sub(0, 0, 0);
      holz(g, () => {
        for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) g.box(e, x, y - 0.4, z, 0.13, 1.75, 0.13, vary(r, tc, 0.1));
        for (const s of [-1, 1]) (g.box(e, 0, y + 0.42, s * 0.42, 0.98, 0.1, 0.12, tc), g.box(e, s * 0.42, y + 0.42, 0, 0.12, 0.1, 0.98, tc));
      });
      for (const q of rectSides(e, 0.46, 0.46, 0)) P.boards(g, q, q.L, y - 0.7, y + 0.44, [], X.brett, r);
      g.cyl(e, 0, y + 0.62, 0, 0.24, 0.1, 0.36, 9, hex(0xb07a34));
      g.sphere(e.p(0, y + 0.62, 0), 0.06, 0.08, 0.06, IRON, 0, 5, 4);
      pyramid(g, e, 0.72, y + 1.3, 1.35, X, r);
      P.vane(g, e, 0, y + 2.7, 0, r);
    } else if (X.zi === 1)
      for (const s of [0, Math.PI]) {
        const e = f.sub(0, 0, 0, s - Math.PI / 2).sub(D / 2 + 0.12, 0, 0);
        P.gableRoof(g, e, { L: D + 0.24, D: 0.95, y: h + 0.32, p: 1.15, ov: 0.24, ox: 0.28, kind: X.rk, col: X.rc, mat: 'holz', pc: X.brett, tc, seed: it.seed + 3, winr: 0, ends: [1, 0], gable: 5 });
      }
  }
  // Laternen unter den Querbalken, Fahnen am Eingang
  for (let i = 1; i < n; i += n > 5 ? 2 : 1) {
    const q = m.at(a + i * bw, h - 0.12, 0),
      f = new Frame(...q);
    g.tube([q[0], q[1] + 0.1, q[2]], [q[0], q[1] - 0.22, q[2]], 0.015, IRON, 3);
    g.box(f, 0, -0.5, 0, 0.17, 0.24, 0.17, hex(0xffc868), K.glow);
    g.cyl(f, 0, -0.27, 0, 0.16, 0.02, 0.12, 4, IRON, 0, false);
    g.box(f, 0, -0.53, 0, 0.2, 0.04, 0.2, IRON);
    g.out.lamps.push([q[0], q[2], 3.4, q[1] - 0.4]);
  }
  for (const [u, k_] of [[s0 + 0.25, 1], [s1 - 0.25, -1]])
    for (const e of [-1, 1]) {
      wange(g, m, k_ > 0 ? u : b, k_ > 0 ? a : u, e, hw - 0.05, X.c, X.lt, r);
      pfosten(g, m, u, e * hw, X.lt, r, e * k_ > 0);
    }
  g.out.bau = { hw: hw + 0.6, H: h + 1.5 };
  g.out.top = bg + 2.5;
}
// ---------- Einstieg ----------
export function umbau(ziel, m, p, seg, it, ctx) {
  const g = new Spar(it.seed, ctx.lo);
  const R = (...a) => rng(it.seed, 601, ...a),
    c = PAL.stone[R(1).i(5)],
    rk = it.roof || R(2).p(it.ba === 'dach' ? ['schindel', 'schindel', 'ziegel', 'schiefer', 'stroh'] : ['ziegel', 'ziegel', 'schiefer', 'schindel']),
    rn = 1 + R(3).i(5),
    X = {
      c,
      lt: mixc(c, PAL.plaster[3], 0.3),
      pt: PAL.paint[R(4).i(7)],
      tc: PAL.timber[R(5).i(5)],
      rk: rk === 'stroh' && it.ba !== 'dach' ? 'schindel' : rk,
      rn,
      pc: PAL.plaster[R(6).i(8)],
      farbe: R(7).i(8),
      zi: R(8).i(4),
      kopf: R(9).i(3),
      joch: R(10).i(2),
      werk: R(11).i(3),
      brett: R(12).p([PAL.wood[0], PAL.wood[2], PAL.wood[3], hex(0x8e3b2c), hex(0x5d6f5a)]),
      gel: R(13).p([PAL.wood[2], PAL.paint[1], PAL.paint[0], PAL.plaster[3]]),
      p: R(14).r(0.78, 1.1),
    },
    r = R(15);
  X.rc = PAL[X.rk][rn - 1];
  const [s0, s1] = [p[seg[0]].s, p[seg[1]].s];
  if (it.ba === 'kraem') kraemer(g, m, seg, it, ctx, s0, s1, X, r);
  else if (it.ba === 'turm') tuerme(g, m, seg, it, ctx, s0, s1, X, r);
  else gedeckt(g, m, p, seg, it, ctx, s0, s1, X, r);
  ziel.add(g);
  for (const k in g.out) ziel.out[k] = Array.isArray(g.out[k]) ? [...(ziel.out[k] || []), ...g.out[k]] : g.out[k];
}
