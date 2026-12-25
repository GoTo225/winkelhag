// Schloss: Flügel um einen Hof, Treppenturm, Türmchen mit steilen Dächern, Lauben, Kapelle und Garten auf einer flachen Terrasse.
// Der Grundriss steht in castle-plan.js (grund), Gelände und Graben wie bei der Festung. teile() zerlegt ihn, darunter die Baupläne
import { G, Frame, K, M, rectSides } from './geo.js';
import { hex, vary, mixc, rng, lerp, clamp, hyp, TAU, inside } from './util.js';
import * as P from './parts.js';
import { lean, courtTree } from './build2.js';
import { wappen } from './fort-bau.js';
import { grund, welt, GH, hoch } from './castle-plan.js';
const { PAL, GOLD } = P,
  f2 = (v) => +v.toFixed(2),
  PI = Math.PI,
  KUPFER = hex(0x73978a),
  BUCHS = hex(0x3f6a2c);
const als = (g, mk, f) => {
  const o = g.mk;
  g.mk = mk;
  f();
  g.mk = o;
};
// ---------- Teile ----------
const wf = (it, w) => {
  const p = welt(it, w.x, w.z);
  return { x: f2(p[0]), z: f2(p[1]), rot: f2((it.rot || 0) + (w.rot || 0)) };
};
const GEB = ['wa', 'wc', 'sc', 'rk', 'rc', 'ho', 'gi', 'fa'];
// Zerlegt das Schloss, y: Höhe der Terrasse
export function teile(it, y, lo) {
  const B = grund(it),
    S = { of: it.id, sd: it.seed, gm: y, ...Object.fromEntries(GEB.filter((k) => it[k] !== undefined).map((k) => [k, it[k]])) },
    q = rng(it.seed, 2),
    o = [],
    ne = B.fl.map((w) => {
      const p = wf(it, w);
      return [p.x, p.z, w.L, w.D, p.rot, w.H];
    }),
    nt = B.tu.map((t) => {
      const p = wf(it, t);
      return [p.x, p.z, t.R, t.H];
    });
  B.fl.forEach((w, i) => {
    const p = wf(it, w);
    if (w.kap && !lo) {
      const st = stil(S);
      o.push({ t: 'church', id: `S${it.id}:f${i}`, of: it.id, gm: y, ...p, rot: f2(p.rot + PI), w: w.L, d: w.D, h: 3 + Math.min(2, B.h - 1), ts: 'reiter', bo: 'saal', roof: st.rk, rc: PAL[st.rk].indexOf(st.rc) + 1, mat: 'stein', seed: it.seed + 9, stufe: 0.45 });
      return;
    }
    const { x, z, rot, L, D, ...rest } = w;
    o.push({ ...S, t: 'schlossf', id: `S${it.id}:f${i}`, ...p, w: L, d: D, h: w.H, ...rest, ne: ne.filter((_, j) => j !== i), nt, seed: it.seed + i * 13, stufe: w.haupt ? 0.3 : 0.42 });
  });
  B.tu.forEach((t, i) => {
    const p = wf(it, t);
    o.push({ ...S, t: 'schlosst', id: `S${it.id}:t${i}`, ...p, r: t.R, h: t.H, ty: t.ty, ed: t.ed, ne, seed: it.seed + 100 + i * 7, stufe: 0.5 + i * 0.01 });
  });
  if (B.ga) {
    const g = B.ga,
      p = wf(it, g);
    o.push({ ...S, t: 'schlossg', id: `S${it.id}:g`, ...p, w: f2(g.w), d: f2(g.d), h: 1, seed: it.seed + 3, stufe: 0.8 });
    if (Math.min(g.w, g.d) > 7.4) o.push({ t: 'deco', k: 'fountain', id: `S${it.id}:b`, of: it.id, gm: y, ...p, seed: it.seed + 4, stufe: 0.85 });
  }
  // Hof: Brunnen, Bäumchen und Bänke
  const h = B.hof;
  if (h && Math.min(h.w, h.d) > 7.8 && (B.typ === 'vier' || Math.min(h.w / 2 - 2.5, h.d - 1) <= 5.6) && !(B.ga && B.ga.w > 7.4 && B.typ !== 'vier')) {
    const e = B.typ === 'vier' ? Math.min(2.8, h.w * 0.22) : 0;
    o.push({ t: 'deco', k: q.is(0.5) ? 'fountain' : 'well', id: `S${it.id}:h`, of: it.id, gm: y, ...wf(it, { x: h.x + (e || h.w * 0.26) * (q.is(0.5) ? 1 : -1), z: h.z + 0.6 }), seed: it.seed + 6, stufe: 0.85 });
  }
  // Weiter Hof: runde Beete zu beiden Seiten des Wegs, dahinter Bäume
  if (h && B.typ !== 'vier' && Math.min(h.w / 2 - 2.5, h.d - 1) > 5.6) {
    const c = B.weg.at(-1)[0],
      R = f2(clamp(Math.min(h.w / 2 - 2.6, h.d - 2) * 0.4, 1.9, 4));
    for (const s of [-1, 1]) {
      const w = (s < 0 ? c - (h.x - h.w / 2) : h.x + h.w / 2 - c) - 1.5;
      if (w < 2 * R + 0.6) continue;
      const x = c + s * (1.5 + w / 2),
        z = h.z + (B.typ === 'U' ? 0.8 : 0);
      if (B.tu.some((t) => hyp(t.x - x, t.z - z) < t.R + R + 0.8)) continue;
      o.push({ ...S, t: 'schlossd', id: `S${it.id}:r${s}`, k: 'beet', ...wf(it, { x, z }), w: 2 * R, d: 2 * R, h: 1, seed: it.seed + 40, stufe: 0.86 });
    }
  }
  // Vor dem Schloss: Kübel mit geschnittenen Bäumchen am Weg
  const vx = B.weg?.at(0)[0] ?? 0;
  for (const s of [-1, 1])
    for (const k of [1.9, 5.2]) {
      const x = vx + s * k;
      if (Math.abs(x) < B.a - 2) o.push({ ...S, t: 'schlossd', id: `S${it.id}:k${s}${k}`, k: k < 2 ? 'loewe' : 'kugel', ...wf(it, { x, z: B.b - 2.3 - (k < 2 ? 0.4 : 0) }), w: 1, d: 1, h: 1.6, seed: it.seed + 20 + k, stufe: 0.9 });
    }
  return o;
}
// Pflaster und Kieswege im Garten. poly und line malen in die Bodenmasken
export function bemalen(it, { pflaster }) {
  const B = grund(it),
    W = (l) => l.map(([u, v]) => {
      const p = welt(it, u, v);
      return { x: p[0], z: p[1] };
    }),
    { x0, x1, z0, z1, b } = B.Z,
    an = -(it.rot || 0);
  // Hof und Vorplatz
  pflaster(W([[x0 - 1, z0 - 1], [x1 + 1, z0 - 1], [x1 + 1, b - 0.8], [x0 - 1, b - 0.8]]), it.pf ?? [4, 3, 1, 3, 2][it.seed % 5], an);
  const g = B.ga;
  if (!g) return;
  const kies = (u, v, w, d) => pflaster(W([[u - w, v - d], [u + w, v - d], [u + w, v + d], [u - w, v + d]]), 6, an),
    X = g.w / 2 - 0.5,
    Y = g.d / 2 - 0.5;
  for (const s of [-1, 0, 1]) {
    if (s || !schmal(g.d)) kies(g.x, g.z + s * Y, X + 0.6, 0.62);
    if (s || !schmal(g.w)) kies(g.x + s * X, g.z, 0.62, Y + 0.6);
  }
}
// ---------- Stil ----------
const WAND = ['putz', 'putz', 'putz', 'quader', 'ziegel'];
function stil(it) {
  const s = rng(it.sd, 5),
    wa = s.p(WAND),
    rk0 = s.p(['schiefer', 'schiefer', 'schiefer', 'ziegel']),
    rn = s.p([0, 0, 1, 2, 4]),
    sc = PAL.stone[it.sc ? it.sc - 1 : s.p([0, 2, 4])],
    pc = PAL.plaster[it.wc ? it.wc - 1 : s.p([0, 3, 3, 7, 1, 5, 2])],
    rk = it.rk || rk0,
    fa = s.i(7);
  return {
    wa: it.wa || wa,
    sc,
    lt: mixc(sc, PAL.plaster[3], 0.55),
    pc: mixc(pc, PAL.plaster[3], 0.25),
    bc: PAL.brick[s.i(5)],
    rk,
    rc: PAL[rk][it.rc ? it.rc - 1 : rk === 'ziegel' ? s.i(5) : rn],
    ku: s.is(0.55), // Hauben aus Kupfer
    p: s.r(1.35, 1.75),
    gi: it.gi || s.p([1, 1, 6, 6]),
    ho: it.ho || s.p(['bunt', 'spitz', 'haube', 'bunt']),
    pt: PAL.paint[it.fa ? it.fa - 1 : fa],
    pt2: PAL.paint[(fa + 3) % 7],
    tc: PAL.timber[s.i(5)],
    fen: s.i(3), // Fenster oben: Kreuzstock, Rundbogen, Spitzbogen
    ver: s.i(3), // Verdachung: keine, Gesims, Dreieck
    band: s.is(0.7),
  };
}
const kit = (it, ctx) => {
  const g = new G(it.seed);
  g.fm = { rs: rng(it.sd, 6).i(4), rp: 0, sd: it.sd };
  return { ...stil(it), g, it, lo: ctx.lo, r: rng(it.seed, 5), R: (...a) => rng(it.seed, ...a), ctx };
};
const wand = (Q, m, L, v0, v1, op, r) => {
  const { g } = Q;
  if (L < 0.05) return;
  if (Q.lo) {
    g.same = 1;
    P.plaster(g, m, L, v0, v1, [], Q.wa === 'putz' ? Q.pc : Q.wa === 'ziegel' ? Q.bc : Q.sc, r, m.round ? 1.2 : 99, 0.2, Q.sc, 0, Q.wa === 'putz' ? M.putz : M.bruch);
    g.same = 0;
  } else if (Q.wa === 'putz' || (m.round && Q.wa === 'ziegel')) P.plaster(g, m, L, v0, v1, op, Q.wa === 'putz' ? Q.pc : Q.bc, r, m.round ? 0.75 : 9, 0.25, Q.sc, 0.2, Q.wa === 'putz' ? M.putz : M.verband);
  else if (Q.wa === 'quader') P.stone(g, m, L, v0, v1, op, mixc(Q.sc, Q.lt, 0.45), r, { row: 0.36, len: 0.72, rough: 0.35, tint: 0.5, seg: m.round ? 0.8 : 9 });
  else P.mauer(g, m, L, v0, v1, op, Q.lt, r, { st: 3, bc: Q.bc });
};
const sims = (Q, m, a, b, v, r, o = 0.16, h = 0.18) =>
  als(Q.g, M.stone, () => {
    const st = m.round ? 0.7 : 1.4,
      n = Math.max(1, Math.round((b - a) / st));
    for (let i = 0; i < n; i++) {
      const u = lerp(a, b, i / n),
        w = lerp(a, b, (i + 1) / n);
      Q.g.hx(m, u, w, v, v + h * 0.5, -0.05, o * 0.6, vary(r, Q.lt, 0.05));
      Q.g.hx(m, u, w, v + h * 0.5, v + h, -0.05, o, vary(r, Q.lt, 0.05));
    }
  });
// Brüstung aus Balustern
export function balu(g, m, a, b, v, o, c, r, h = 0.85) {
  const n = Math.max(1, Math.round((b - a) / 0.3)),
    w = (b - a) / n;
  als(g, M.stone, () => {
    g.hx(m, a, b, v, v + 0.1, o - 0.13, o + 0.13, vary(r, c, 0.05));
    g.hx(m, a - 0.04, b + 0.04, v + h - 0.12, v + h, o - 0.15, o + 0.15, vary(r, c, 0.05));
    for (let i = 0; i < n; i++) {
      const u = a + (i + 0.5) * w;
      g.hq(m, u - 0.05, u + 0.05, u - 0.085, u + 0.085, v + 0.1, v + h * 0.42, o - 0.07, o + 0.07, vary(r, c, 0.05));
      g.hq(m, u - 0.085, u + 0.085, u - 0.045, u + 0.045, v + h * 0.42, v + h - 0.12, o - 0.07, o + 0.07, vary(r, c, 0.05));
    }
  });
}
// ---------- Fenster ----------
function fenster(Q, m, u, v, h, r, k) {
  const { g } = Q,
    f = Q.lt;
  if (k === 'saal') {
    // hoch und schmal mit Maßwerk
    P.win(g, m, u, v + 0.55, 1.15, Math.min(2.7, h - 1.05), r, { kind: 'gothic', frame: f, mull: 1 });
    return;
  }
  const w = 0.95,
    H = Math.min(1.75, h - 1.25);
  if (Q.fen && k !== 'unten') return P.win(g, m, u, v + 0.8, w, H + 0.1, r, { kind: Q.fen === 1 ? 'arch' : 'gothic', frame: f, mull: 1 });
  P.win(g, m, u, v + 0.8, w, H, r, { sh: 0.075, frame: f, cols: 1 });
  als(g, M.stone, () => {
    // Kreuzstock aus Stein
    g.hx(m, u - 0.05, u + 0.05, v + 0.8, v + 0.8 + H, 0.1, 0.19, f);
    if (H > 1.2) g.hx(m, u - w / 2, u + w / 2, v + 0.8 + H * 0.62, v + 0.8 + H * 0.62 + 0.09, 0.1, 0.19, f);
    const t = v + 0.8 + H + 0.2;
    if (Q.ver && k !== 'unten') g.hx(m, u - w / 2 - 0.3, u + w / 2 + 0.3, t, t + 0.1, 0, 0.3, f);
    if (Q.ver === 2 && k !== 'unten') g.hq(m, u - w / 2 - 0.26, u + w / 2 + 0.26, u - 0.04, u + 0.04, t + 0.1, t + 0.46, 0, 0.26, f);
  });
}
// ---------- Flügel ----------
export function schlossf(it, ctx) {
  const Q = kit(it, ctx),
    { g, lo, r, R } = Q,
    f = new Frame(it.x, it.gm, it.z, it.rot),
    hw = it.w / 2,
    hd = it.d / 2,
    H = it.h,
    S = rectSides(f, hw, hd, 0),
    // liegt eine Stelle in einem anderen Flügel, der so hoch reicht?
    drin = (p, y, m = -0.12) => it.ne.some(([x, z, w, d, rot, h]) => h > y && inside({ x, z, w, d, rot }, p[0], p[2], m)),
    turm = (p, m) => it.nt.some(([x, z, t]) => hyp(p[0] - x, p[2] - z) < t + m),
    // sichtbare Stücke einer Seite in Höhe y
    frei = (m, y) => {
      const l = [],
        n = Math.max(4, Math.ceil(m.L / 0.3));
      let a = -1;
      for (let i = 0; i <= n; i++) {
        const on = i < n && !drin(m.at(((i + 0.5) * m.L) / n, 0, -0.02), y);
        if (on && a < 0) a = i;
        if (!on && a >= 0) {
          l.push([(a * m.L) / n, (i * m.L) / n]);
          a = -1;
        }
      }
      return l;
    };
  g.out.obst = [];
  for (let u = -hw + 0.7; u < hw; u += 1.2)
    for (let v = -hd + 0.7; v < hd; v += 1.2) {
      if (it.tor && Math.abs(u) < 1.9) continue;
      const p = f.p(u, 0, v);
      g.out.obst.push([p[0], p[2], 0.95]);
    }
  g.out.top = it.gm + H + hd * Q.p;
  const rq = { p: Q.p, kind: Q.rk, col: Q.rc, mat: Q.wa === 'putz' ? 'putz' : 'stein', pc: Q.wa === 'putz' ? Q.pc : Q.sc, tc: Q.tc, X: { st: Q.wa === 'ziegel' ? 3 : 1, bc: Q.bc, sc: Q.lt, jk: 0 } },
    enden = [1, -1].map((s) => (drin(f.p(s * (hw + 0.05), 0, 0), H - 0.1, 0) ? 0 : 1));
  if (lo) {
    for (const m of S) wand(Q, m, m.L, 0, H, [], r);
    leicht(Q, f, hw, hd, H, hd * Q.p, enden);
    return g;
  }
  // Schmuckstücke, die Fensterplätze brauchen
  const weg = S.map(() => []); // [u, halbe Breite, von, bis]
  let laube = null;
  if (it.lau !== undefined) {
    const m = S[it.lau],
      l = frei(m, 1).map(([a, b]) => {
        a += a > 0.2 ? 0.1 : 0.4;
        b -= b < m.L - 0.2 ? 0.1 : 0.4;
        while (a < b && turm(m.at(a, 0, 1), 0.35)) a += 0.2;
        while (a < b && turm(m.at(b, 0, 1), 0.35)) b -= 0.2;
        return [a, b];
      }),
      [a, b] = l.reduce((x, y) => (y[1] - y[0] > x[1] - x[0] ? y : x), [0, 0]);
    if (b - a > 3.4) laube = [m, a, b, it.lau];
  }
  let auf = false; // Erker steht auf den Säulen des Portals
  const zwei = laube && it.n > 1 && R(12).is(0.5);
  if (it.er !== undefined && it.er && it.n > 1) {
    const s = it.er === 3 ? 3 : 0,
      m = S[s],
      u = s === 3 ? m.L / 2 : m.L * (it.er > 0 ? 0.8 : 0.2);
    if (!turm(m.at(u, 0, 0.6), 1.3) && !drin(m.at(u, 0, 1), GH[0] + 1, 0.4)) {
      const n = R(13).is(0.35) && it.n > 2 ? 2 : 1;
      weg[s].push([u, 1.55, 1, n]);
      auf = it.tuer !== undefined && s === (it.ris ? 3 : 0) && Math.abs(u - it.tuer) < 2.4;
      erker(Q, m, auf ? it.tuer : u, GH[0], hoch(n + 1) - GH[0] - 0.35, n, R(14), auf);
    }
  }
  const tuer = it.tuer !== undefined ? (it.ris ? 3 : 0) : -1;
  if (tuer >= 0) weg[tuer].push([it.tuer, 1.7, 0, 0]);
  // große Giebel über der Traufe
  const zw = [];
  if (it.zw)
    for (const s of it.zw === 2 ? [0, 2] : [0, 2]) {
      const m = S[s],
        t = R(15, s),
        n = it.zw === 2 ? 1 : clamp(Math.floor(m.L / 6.5), 1, 3),
        B = clamp(it.d * 0.55, 2.5, 3.6);
      for (let i = 0; i < n; i++) {
        const u = it.tuer !== undefined && n === 1 && s === 0 && !it.er ? clamp(it.tuer, B, m.L - B) : (m.L * (i + 0.5)) / n;
        if (u < B * 0.75 || u > m.L - B * 0.75 || turm(m.at(u, 0, 0), B / 2 + 0.2) || drin(m.at(u, 0, 0.6), H - 0.2, B / 2) || (s === 2 && t.is(0.35))) continue;
        zw.push([s, u, B]);
      }
    }
  // Wände je Geschoss
  let y = 0;
  for (let k = 0; k < it.n; k++) {
    const h = GH[k],
      last = k === it.n - 1;
    S.forEach((m, s) => {
      const q = R(20, k, s);
      for (const [a, b] of frei(m, y + 0.4)) {
        const l = b - a,
          n = { ...m, L: l, at: (u, v, o) => m.at(a + u, v, o) },
          op = it.tor && !(s % 2) ? [{ u: hw - a, v: y - 0.3, w: 2.9, h: (k ? 0 : 3) + 0.3, arch: true }].filter((o) => o.h > 1) : [];
        if (!k) {
          P.stone(g, { ...n, at: (u, v, o) => n.at(u, v, o + 0.1) }, l, -0.5, 0.75, op, Q.sc, q, { row: 0.36, len: 0.75, rough: 0.4 });
          als(g, M.stone, () => op.length || g.hx(n, -0.02, l + 0.02, 0.75, 0.85, -0.05, 0.17, Q.lt));
        }
        wand(Q, n, l, y + (k ? 0 : 0.75), y + h, op, q);
        for (const o of op) {
          P.mkArch(2.9).ring(g, n, o.u, 1.55, 0.36, -0.3, 0.17, () => vary(q, Q.lt, 0.12));
          for (const e of [-1, 1]) P.quoins(g, n, o.u + e * 1.45, e, 0, 1.55, Q.lt, q, { o0: -0.3, o1: 0.17, over: 0 });
          if (s === 0) {
            wappen(Q, n, o.u, it.n > 1 ? 4.45 : 3.72, it.n > 1 ? 0.62 : 0.42, q, 0.14);
            for (const e of [-1, 1]) {
              P.drape(g, n, o.u + e * 2.25, 3.2, 0.62, 1.7, e > 0 ? Q.pt : Q.pt2, q, 0.16);
              P.lantern(g, n, o.u + e * 1.95, 1.2, q);
            }
          }
        }
        // Ecken aus Quadern
        for (const [u, e] of [[0, 1], [l, -1]]) if ((u ? b > m.L - 0.05 : a < 0.05)) P.quoins(g, n, u, e, y + (k ? 0 : 0.85), y + h - (last ? 0.66 : 0), Q.lt, q, { o1: 0.09 });
        if (k && (Q.band || k === 1)) sims(Q, n, 0, l, y - 0.09, q, 0.13);
        if (last) {
          sims(Q, n, 0, l, y + h - 0.66, q, 0.2, 0.2);
          als(g, M.stone, () => {
            for (let u = 0.2; u < l - 0.1; u += 0.42) g.hx(n, u, u + 0.17, y + h - 0.82, y + h - 0.66, -0.02, 0.13, Q.lt);
          });
        }
        // Fenster
        const saal = k === 1 && (it.haupt || it.ris || it.n < 3 || R(21).is(0.5)),
          nb = Math.max(1, Math.round(l / (saal ? 2.05 : 1.95))) | (it.tor && k === 1 && !s ? 1 : 0);
        if (l > 1.5)
          for (let i = 0; i < nb; i++) {
            const u = ((i + 0.5) * l) / nb,
              U = a + u;
            if (weg[s].some(([x, w, i0, i1]) => k >= i0 && k <= i1 && Math.abs(x - U) < w + 0.35)) continue;
            if (turm(m.at(U, 0, 0.1), 0.62) || drin(m.at(U, 0, 0.9), y + 1, 0.2)) continue;
            if (k === 1 && it.tor && !s && Math.abs(U - hw) < 0.98) continue; // Platz für das Wappen
            if (!k && op.some((o) => Math.abs(o.u - u) < 2.6)) continue;
            if (!k && laube?.[3] === s && i % 2) continue;
            fenster(Q, n, u, y, last ? h - 0.42 : h, R(22, k, s, i), k ? (saal ? 'saal' : 'oben') : 'unten');
          }
      }
    });
    y += h;
  }
  if (laube) lauben(Q, laube, zwei ? 2 : 1, R(23), it.tuer);
  if (tuer >= 0) portal(Q, S[tuer], it.tuer, R(24), !!laube && laube[3] === tuer, auf);
  if (it.tor) {
    // Durchfahrt: Boden, Gewölbe und offene Torflügel
    als(g, M.stone, () => {
      const m = { at: (u, v, o) => f.p(o, v, u) };
      for (let i = 0; i < 7; i++) g.arc(m, 0, 0, 0, 0.001, 0, 0.001, 0, 0, 0, Q.sc);
      for (const e of [-1, 1]) g.hx({ at: (u, v, o) => f.p(e * (1.45 + o), v, u) }, -hd + 0.2, hd - 0.2, 0, 1.6, 0, 0.12, vary(r, Q.sc, 0.06));
      const n = 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI,
          b = ((i + 1) / n) * PI,
          p = (t, v, z) => f.p(Math.cos(t) * v, 1.55 + Math.sin(t) * v, z);
        g.quad(p(a, 1.47, -hd + 0.2), p(b, 1.47, -hd + 0.2), p(b, 1.47, hd - 0.2), p(a, 1.47, hd - 0.2), vary(r, Q.lt, 0.05), 0, f.p(0, 6, 0));
      }
    });
    als(g, M.wood, () => {
      for (const e of [-1, 1])
        for (let i = 0; i < 4; i++) g.hx({ at: (u, v, o) => f.p(e * (1.36 - o), v, hd - 0.3 - u) }, i * 0.34, i * 0.34 + 0.33, 0.05, 2.1 - i * 0.16 + (i === 0 ? 0.1 : 0), 0, 0.08, vary(r, PAL.wood[1], 0.12));
    });
    g.out.lamps.push([it.x, it.z, 5, it.gm + 2.4]);
  }
  // Dach
  const RF = P.gableRoof(g, f, { ...rq, L: 2 * hw, D: hd, y: H, ov: 0.42, ox: 0.05, gable: Q.gi, ends: enden, seed: it.seed, winr: 0, sag: 0 });
  // Fenster im Giebel, aus Stein wie alle anderen
  [1, -1].forEach((s, i) => {
    const m = { at: (u, v, o) => f.p(s * (hw + o), v, -s * u) };
    if (enden[i] && hd * Q.p > 2.2 && !turm(m.at(0, 0, 0.1), 0.7)) P.win(g, m, 0, H + 0.4, 0.85, 1.15, R(33, i), { kind: Q.fen === 2 ? 'gothic' : 'arch', frame: Q.lt, mull: 1 });
  });
  for (const [s, u, B] of zw) zwerch(Q, S[s], u, B, H, hd, rq, R(25, s, u | 0));
  gauben(Q, f, S, RF, hw, hd, H, zw, (p) => drin(p, H + 0.6, 0.3) || turm(p, 0.7), R(26));
  // Erkertürmchen an freien Ecken
  const et = R(27);
  for (const [i, sx, sz] of [[0, 1, 1], [1, 1, -1], [2, -1, -1], [3, -1, 1]]) {
    const p = f.p(sx * hw, 0, sz * hd);
    if (!et.is(0.75) || turm(p, 1.1) || it.ne.some(([x, z, w, d, rot, h]) => h > H - 2.5 && inside({ x, z, w, d, rot }, p[0], p[2], 0.9))) continue;
    tuermchen(Q, f.sub(sx * hw, 0, sz * hd), H, R(28, i));
  }
  // Schornsteine
  const ks = R(29),
    nk = clamp(Math.round(it.w / 6), 1, 3);
  for (let i = 0; i < nk; i++) {
    const x = lerp(-hw + 1.2, hw - 1.2, (i + ks.r(0.3, 0.7)) / nk),
      z = ks.r(0.18, 0.34) * hd * (ks.is(0.5) ? 1 : -1),
      p = f.p(x, 0, z);
    if (drin(p, H - 0.1, 0.5) || turm(p, 0.8)) continue;
    const yb = RF.at(x, z) - 0.4;
    P.chimney(g, f, x, yb, z, RF.ridge + 0.9 - yb, ks, Q.wa === 'ziegel' ? Q.bc : Q.lt);
  }
  // Dachreiter auf dem Hauptflügel
  if (it.haupt && R(30).is(0.6)) {
    const x = lerp(-hw * 0.4, hw * 0.4, R(31)()),
      e = f.sub(x, RF.top(x) - 0.75, 0);
    reiter(Q, e, 0.62, R(32));
  }
  return g;
}
// Einfaches Dach beim Ziehen
function leicht(Q, f, hw, hd, H, h, enden) {
  const { g, r } = Q;
  g.qk = M.tile;
  for (const s of [-1, 1]) g.quad(f.p(-hw - 0.1, H - 0.3, s * (hd + 0.35)), f.p(hw + 0.1, H - 0.3, s * (hd + 0.35)), f.p(hw + 0.1, H + h, 0), f.p(-hw - 0.1, H + h, 0), vary(r, Q.rc, 0.06), 0, f.p(0, H - 9, 0));
  g.qk = M.putz;
  [1, -1].forEach((s, i) => {
    if (enden[i]) g.quad(f.p(s * hw, H - 0.1, -hd), f.p(s * hw, H - 0.1, hd), f.p(s * hw, H + h, 0.02), f.p(s * hw, H + h, -0.02), Q.pc, 0, f.p(0, H, 0));
  });
  g.qk = 0;
}
// Zwerchhaus: Giebel mit eigenem Dach über der Traufe
function zwerch(Q, m, u, B, H, hd, rq, r) {
  const { g } = Q,
    o0 = m.at(u, 0, 0),
    o1 = m.at(u, 0, 1),
    a = Math.atan2(o1[0] - o0[0], o1[2] - o0[2]) - PI / 2,
    h = 1.9,
    n = { at: (x, v, o) => m.at(u - B / 2 + x, v, o + 0.07) },
    c = new Frame(o0[0], 0, o0[2], 0);
  wand(Q, { ...n, L: B }, B, H - 0.35, H + h, [], r);
  for (const e of [0, 1]) {
    const s = { L: hd, at: (x, v, o) => m.at(u + (e ? 1 : -1) * (B / 2 + o), v, 0.07 - (e ? x : hd - x)) };
    wand(Q, s, hd * 0.8, H - 0.2, H + h, [], r);
  }
  P.quoins(g, n, 0, 1, H, H + h, Q.lt, r, { o1: 0.09, w: [0.2, 0.32] });
  P.quoins(g, n, B, -1, H, H + h, Q.lt, r, { o1: 0.09, w: [0.2, 0.32] });
  P.win(g, n, B / 2, H + 0.35, 0.95, 1.3, r, { kind: Q.fen === 2 ? 'gothic' : 'arch', frame: Q.lt, mull: 1 });
  // Mitte des Dachs liegt zwischen Wand und First
  const mi = m.at(u, 0, -(hd - 0.07) / 2),
    f = new Frame(mi[0], o0[1], mi[2], a);
  P.gableRoof(g, f, { ...rq, L: hd + 0.07, D: B / 2, y: H + h, p: Math.max(1.3, Q.p), ov: 0.2, ox: 0.02, gable: Q.gi, ends: [1, 0], seed: (r() * 1e6) | 0, winr: 0, sag: 0 });
  c.y = 0;
}
// Gauben auf beiden Dachflächen
function gauben(Q, f, S, RF, hw, hd, H, zw, zu, r) {
  const { g } = Q,
    w = 0.95,
    spitz = r.is(0.6) ? 1.7 : 0.9,
    n = Math.max(1, Math.round((2 * hw) / 2.7)),
    z0 = hd * 0.62;
  for (const s of [1, -1])
    for (let i = 0; i < n; i++) {
      const x = -hw + ((i + 0.5) * 2 * hw) / n,
        u = s > 0 ? x + hw : hw - x;
      if (Math.abs(x) > hw - 1.1 || zw.some(([k, v, B]) => k === (s > 0 ? 0 : 2) && Math.abs(v - u) < B / 2 + 0.7) || zu(f.p(x, 0, s * hd * 0.8))) continue;
      const y = RF.at(x, s * z0) - 0.05,
        h = 1.05,
        t = Math.min(z0, h / Q.p + 0.25),
        c = Q.wa === 'putz' ? Q.pc : Q.lt,
        m = { at: (a, v, o) => f.p(x + a, y + v, s * (z0 + o)) },
        top = (w / 2 + 0.1) * spitz;
      als(g, M.putz, () => g.hx(m, -w / 2, w / 2, -0.35, h, -t, 0, c));
      als(g, M.stone, () => g.hq(m, -w / 2, w / 2, -0.03, 0.03, h, h + top - 0.12, -0.3, 0, c));
      P.win(g, m, 0, 0.14, 0.56, 0.78, r, { frame: Q.tc, cols: 2 });
      als(g, M.tile, () => {
        const d = Math.min(z0, (h + top) / Q.p + 0.2);
        for (const e of [-1, 1])
          for (let k = 0; k < 3; k++) {
            const A = (q, o, z) => m.at(e * (w / 2 + 0.16) * (1 - q), h - 0.16 + (top + 0.16) * q + o, z),
              q0 = k / 3,
              q1 = (k + 1) / 3 + 0.02;
            g.hex8([A(q0, 0, -d), A(q0, 0, 0.16), A(q1, 0, 0.16), A(q1, 0, -d), A(q0, 0.1, -d), A(q0, 0.1, 0.16), A(q1, 0.05, 0.16), A(q1, 0.05, -d)], vary(r, Q.rc, 0.12));
          }
      });
      g.sphere(m.at(0, h + top + 0.13, 0.08), 0.075, 0.12, 0.075, GOLD, 0, 6, 4);
    }
}
// Erker: halbes Achteck auf Kragsteinen
function erker(Q, m, u, v, h, n, r, auf) {
  const { g } = Q,
    E = [[-1.35, 0], [-0.8, 1], [0.8, 1], [1.35, 0]],
    ring = (k0, k1, v0, v1, col, mk) =>
      als(g, mk, () => {
        for (let i = 0; i < 3; i++) {
          const [a, b] = [E[i], E[i + 1]];
          g.hex8([m.at(u, v0, 0), m.at(u, v0, 0), m.at(u, v1, 0), m.at(u, v1, 0), m.at(u + a[0] * k0, v0, a[1] * k0), m.at(u + b[0] * k0, v0, b[1] * k0), m.at(u + b[0] * k1, v1, b[1] * k1), m.at(u + a[0] * k1, v1, a[1] * k1)], vary(r, col, 0.05));
        }
      });
  for (let i = 0; i < 4 && !auf; i++) ring(0.18 + i * 0.2, 0.36 + i * 0.2, v - 1.15 + i * 0.27, v - 0.9 + i * 0.27, Q.lt, M.stone);
  ring(1.08, 1.08, v - 0.08, v + 0.1, Q.lt, M.stone);
  for (let i = 0; i < 3; i++) {
    const [a, b] = [E[i], E[i + 1]],
      L = hyp(b[0] - a[0], b[1] - a[1]),
      dx = (b[0] - a[0]) / L,
      dz = (b[1] - a[1]) / L,
      s = { L, at: (x, w, o) => m.at(u + a[0] + dx * x - dz * o, w, a[1] + dz * x + dx * o) };
    wand(Q, s, L, v + 0.1, v + h, [], r);
    P.quoins(g, s, 0, 1, v + 0.1, v + h, Q.lt, r, { o1: 0.06, w: [0.1, 0.16] });
    P.quoins(g, s, L, -1, v + 0.1, v + h, Q.lt, r, { o1: 0.06, w: [0.1, 0.16] });
    for (let k = 0; k < n; k++) {
      const y = v + 0.75 + (k * h) / n;
      P.win(g, s, L / 2, y, i === 1 ? 0.95 : 0.55, Math.min(1.9, h / n - 1.2), r, { kind: 'gothic', frame: Q.lt, mull: i === 1 ? 1 : 0 });
      als(g, M.stone, () => g.hx(s, 0.02, L - 0.02, y - 0.5, y - 0.2, 0, 0.09, Q.lt));
      if (i === 1) g.bild(s, L / 2 - 0.5, L / 2 + 0.5, y - 0.48, y - 0.22, 0.1, M.zier + (r.i(6) % 6), Q.pt);
    }
  }
  ring(1.12, 1.18, v + h, v + h + 0.16, Q.lt, M.stone);
  // Haube
  const t = Q.ku ? KUPFER : Q.rc,
    pr = Q.ku ? [[1.24, 0], [1.12, 0.45], [0.78, 0.85], [0.4, 1.15], [0.16, 1.6], [0.03, 2.2]] : [[1.26, 0], [0.98, 0.45], [0.66, 1], [0.34, 1.6], [0.03, 2.2]];
  for (let i = 0; i < pr.length - 1; i++) ring(pr[i][0], pr[i + 1][0], v + h + 0.16 + pr[i][1], v + h + 0.17 + pr[i + 1][1], t, M.tile);
  g.sphere(m.at(u, v + h + 2.45, 0.03), 0.1, 0.14, 0.1, GOLD, 0, 7, 5);
}
// Lauben am Hof: Säulen und Bögen, darüber Gang mit Brüstung oder Pultdach
function lauben(Q, [m, a, b], n, r, tuer) {
  const { g } = Q,
    T = 1.75,
    L = b - a,
    z = Math.max(2, Math.round(L / 2.25)),
    w = L / z,
    A = P.mkArch(w - 0.42),
    q = { L, at: (u, v, o) => m.at(a + u, v, T + o) };
  let y = 0;
  for (let k = 0; k < n; k++) {
    const h = GH[k] - (k ? 0.35 : 0),
      sp = y + h - 0.45 - A.rise,
      ops = [...Array(z)].map((_, i) => ({ u: (i + 0.5) * w, v: sp, w: A.w, h: A.rise, half: A.half }));
    wand(Q, q, L, sp, y + h - 0.12, ops, r);
    for (let i = 0; i < z; i++) A.ring(g, q, (i + 0.5) * w, sp, 0.15, -0.27, 0.05, () => vary(r, Q.lt, 0.07));
    for (let i = 0; i <= z; i++) {
      const p = q.at(i * w, y, -0.12),
        e = new Frame(...p),
        t = sp - y,
        u0 = k ? 0.02 : 0;
      als(g, M.stone, () => {
        g.box(e, 0, u0, 0, 0.46, k ? 0.2 : 0.42, 0.46, vary(r, Q.lt, 0.06));
        g.cyl(e, 0, k ? 0.2 : 0.42, 0, 0.17, 0.145, t - (k ? 0.44 : 0.66), 9, vary(r, Q.lt, 0.05));
        g.cyl(e, 0, t - 0.25, 0, 0.15, 0.25, 0.14, 9, vary(r, Q.lt, 0.05));
        g.box(e, 0, t - 0.12, 0, 0.5, 0.14, 0.5, vary(r, Q.lt, 0.05));
      });
      if (!k) g.out.obst.push([p[0], p[2], 0.35]);
    }
    // Decke
    als(g, M.wood, () => g.hx(m, a - 0.1, b + 0.1, y + h - 0.2, y + h - 0.02, 0, T + 0.02, vary(r, Q.lt, 0.04)));
    sims(Q, q, -0.12, L + 0.12, y + h - 0.12, r, 0.14, 0.16);
    y += h;
    if (k < n - 1 || n === 1) {
      const e = n === 1 ? 0 : 0.02;
      for (let i = 0; i < z; i++) balu(g, q, i * w + 0.12 + e, (i + 1) * w - 0.12 - e, y + 0.04, -0.12, Q.lt, r, 0.95);
      if (n === 1) for (let i = 0; i <= z; i++) {
        als(g, M.stone, () => g.hx(q, i * w - 0.15, i * w + 0.15, y, y + 1.1, -0.27, 0.05, vary(r, Q.lt, 0.05)));
        if (i % 2 === 0) g.sphere(q.at(i * w, y + 1.25, -0.11), 0.17, 0.17, 0.17, Q.lt, 0, 8, 6);
      }
      if (n === 1) for (const e of [0, L]) balu(g, { at: (u, v, o) => m.at(a + e + o, v, u) }, 0.1, T - 0.2, y + 0.04, e ? -0.05 : 0.05, Q.lt, r, 0.95);
    }
  }
  if (n > 1) lean(g, { at: (u, v, o) => m.at(a + u, v, o) }, -0.25, L + 0.25, y + 0.95, y - 0.05, T + 0.35, { rk: Q.rk, rc: Q.rc, tc: Q.tc }, r);
}
// Portal mit Säulen, Wappen und Freitreppe
function portal(Q, m, u, r, eng, auf) {
  const { g } = Q,
    vo = auf ? 0.62 : 0,
    w = 1.5,
    h = 2.55;
  P.door(g, m, u, r, { w, h, paint: PAL.wood[1], stoneC: Q.lt, step: false, v: 0.12 });
  als(g, M.stone, () => {
    for (let i = 0; i < 3; i++) g.hx(m, u - 1.25 - i * 0.3, u + 1.25 + i * 0.3, -0.2, 0.36 - i * 0.12 - 0.24, 0, 0.55 + vo + i * 0.32, vary(r, Q.lt, 0.08));
    if (eng) return;
    for (const e of [-1, 1]) {
      const x = u + e * 1.16;
      g.hx(m, x - 0.2, x + 0.2, 0, 0.5, vo, 0.42 + vo, vary(r, Q.lt, 0.05));
      g.hq(m, x - 0.15, x + 0.15, x - 0.12, x + 0.12, 0.5, 2.75, 0.05 + vo, 0.36 + vo, vary(r, Q.lt, 0.05));
      g.hx(m, x - 0.22, x + 0.22, 2.75, 2.95, vo, 0.44 + vo, vary(r, Q.lt, 0.05));
    }
    g.hx(m, u - 1.5, u + 1.5, 2.95, 3.15, 0, 0.5 + vo, vary(r, Q.lt, 0.05));
  });
  if (!eng && !auf) {
    wappen(Q, m, u, 3.72, 0.4, r, 0.16);
    for (const e of [-1, 1]) g.sphere(m.at(u + e * 1.16, 3.34, 0.24), 0.17, 0.19, 0.17, Q.lt, 0, 8, 6);
  }
  for (const e of [-1, 1]) P.lantern(g, m, u + e * 1.62, 1.75, r);
}
// ---------- Türme ----------
const HAUBE = {
  glocke: [[1.16, 0], [1.14, 0.22], [1.02, 0.6], [0.78, 0.92], [0.5, 1.15], [0.34, 1.45], [0.3, 1.95], [0.42, 2.05], [0.3, 2.5], [0.12, 3.1], [0.03, 3.8]],
  zwiebel: [[1.14, 0], [0.92, 0.28], [0.7, 0.5], [0.82, 0.8], [1.02, 1.15], [1.06, 1.5], [0.86, 1.95], [0.5, 2.35], [0.22, 2.8], [0.1, 3.4], [0.03, 4]],
};
function dachspitze(Q, f, y, R, r, poly, gross) {
  const { g, lo } = Q,
    art = Q.ho === 'spitz' ? 'spitz' : Q.ho === 'haube' ? r.p(['glocke', 'zwiebel']) : r.p(['spitz', 'spitz', 'glocke', 'zwiebel']),
    fl = r.is(gross ? 0.95 : 0.4) ? r.p([Q.pt, Q.pt2]) : null;
  if (lo) return g.cyl(f, 0, y, 0, R + 0.25, 0.02, R * 3.6, 9, Q.rc);
  if (art === 'spitz') {
    const H = R * r.r(3.3, 4.6);
    P.coneRoof(g, poly === 4 ? f.sub(0, 0, 0, PI / 4) : f, y, (R + 0.3) * (poly === 4 ? 1.3 : 1), H, Q.rk === 'ziegel' && r.is(0.5) ? 'ziegel' : 'schiefer', Q.rk === 'ziegel' ? (r.is(0.5) ? Q.rc : PAL.schiefer[0]) : Q.rc, r, { fl: 0.22, flag: fl, poly });
    if (gross)
      for (let i = 0; i < 4; i++) {
        // kleine Gauben rundum
        const e = f.sub(0, 0, 0, (i * PI) / 2 + 0.4),
          t = R * 0.86,
          m = { at: (a, v, o) => e.p(a, y + R * 0.42 + v, t + o) };
        als(g, M.putz, () => g.hx(m, -0.26, 0.26, -0.1, 0.6, -0.6, 0, Q.wa === 'putz' ? Q.pc : Q.lt));
        P.win(g, m, 0, 0.06, 0.3, 0.42, r, { frame: Q.tc, cols: 1 });
        als(g, M.tile, () => {
          for (const s of [-1, 1]) g.hex8([m.at(s * 0.38, 0.5, -0.8), m.at(s * 0.38, 0.5, 0.12), m.at(0, 1.15, 0.12), m.at(0, 1.15, -0.8), m.at(s * 0.4, 0.58, -0.8), m.at(s * 0.4, 0.58, 0.12), m.at(0, 1.25, 0.12), m.at(0, 1.25, -0.8)], Q.rc);
        });
      }
  } else {
    // Profil runden, damit die Haube nicht kantig wirkt
    const H = HAUBE[art],
      k = R > 1.5 ? 0.92 : 1,
      l = [];
    for (let i = 0; i < H.length - 1; i++)
      for (let j = 0; j < 3; j++) {
        const t = j / 3,
          p = [H[Math.max(0, i - 1)], H[i], H[i + 1], H[Math.min(H.length - 1, i + 2)]],
          c = (e) => 0.5 * (2 * p[1][e] + (p[2][e] - p[0][e]) * t + (2 * p[0][e] - 5 * p[1][e] + 4 * p[2][e] - p[3][e]) * t * t + (3 * p[1][e] - p[0][e] - 3 * p[2][e] + p[3][e]) * t ** 3);
        l.push([Math.max(0.02, c(0)) * (R + 0.08) * lerp(1, k, clamp(i / 3)), c(1) * (R + 0.08) * k]);
      }
    l.push([0.03, H.at(-1)[1] * (R + 0.08) * k]);
    P.dome(g, f, y, l, Q.ku ? mixc(KUPFER, Q.rc, r.r(0, 0.22)) : Q.rc, r, R > 1 ? 22 : 14);
    if (fl) P.banner(g, f, 0, y + HAUBE[art].at(-1)[1] * (R + 0.08), 0, fl, 1.9, 1.1);
  }
}
export function schlosst(it, ctx) {
  const Q = kit(it, ctx),
    { g, lo, r, R } = Q,
    f = new Frame(it.x, it.gm, it.z, it.rot),
    tr = it.ty === 'treppe',
    rd = it.r,
    H = it.h,
    n = tr ? 8 : it.ed === 4 ? 8 : it.ed || 0,
    m = P.polyMap(f, rd, rd, H, 0, n),
    drin = (p, y, w = 0.1) => it.ne.some(([x, z, L, D, rot, h]) => h > y && inside({ x, z, w: L, d: D, rot }, p[0], p[2], w));
  g.out.obst = [[it.x, it.z, rd]];
  g.out.top = it.gm + H + rd * 3;
  if (lo) {
    wand(Q, m, m.L, -0.3, H, [], r);
    dachspitze(Q, f, H, rd, r, n);
    return g;
  }
  P.stone(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.1) }, m.L, -0.5, 0.85, [], Q.sc, r, { seg: 0.8, len: 0.7, row: 0.36, rough: 0.4 });
  wand(Q, m, m.L, 0.85, H, [], r);
  const eck = n ? n : 0;
  if (eck && Q.wa === 'putz')
    als(g, M.stone, () => {
      // Kanten des Achtecks aus Quadern
      for (let i = 0; i < n; i++) for (let v = 0.9, j = 0; v < H - 0.4; v += 0.44, j++) g.hx(m, (i * m.L) / n - (j % 2 ? 0.11 : 0.18), (i * m.L) / n + (j % 2 ? 0.18 : 0.11), v, v + 0.42, -0.06, 0.045, vary(r, Q.lt, 0.07));
    });
  if (tr) {
    // Wendeltreppe: Fenster und Gesims steigen rundherum mit
    const st = 1 / 7.2, // Steigung je Meter Umfang mal Radius
      a0 = r() * TAU,
      vv = (a) => 1.1 + ((a - a0) * 3.3) / TAU + st;
    const n1 = Math.floor(((H - 2.6) / 3.3) * TAU / 0.35);
    als(g, M.stone, () => {
      for (let i = 0; i < n1; i++) {
        const a = a0 + i * 0.35,
          b = a + 0.352,
          p = (t, dv, o) => m.at(t * rd, vv(t) + dv, o);
        g.hex8([p(a, 0, -0.05), p(b, 0, -0.05), p(b, 0.15, -0.05), p(a, 0.15, -0.05), p(a, 0, 0.13), p(b, 0, 0.13), p(b, 0.15, 0.13), p(a, 0.15, 0.13)], vary(r, Q.lt, 0.05));
      }
    });
    for (let k = 0; ; k++) {
      // auf den Flächen des Achtecks
      const a = (Math.ceil((a0 / TAU) * 8) + k + 0.5) * (TAU / 8),
        v = vv(a) + 0.42;
      if (v > H - 2) break;
      if (k % 2 && rd < 1.7) continue;
      if (drin(m.at(a * rd, 0, 0.35), v)) continue;
      P.win(g, m, a * rd, v, 0.5, 1.15, r, { kind: Q.fen === 2 ? 'gothic' : 'arch', frame: Q.lt, mull: 0 });
    }
  } else {
    for (let y = GH[0], k = 1; y < H - 1.2; y += GH[Math.min(k, 4)], k++) sims(Q, m, 0, m.L, y - 0.09, r, 0.12);
    for (let y = 0, k = 0; y < H - 2.4; y += GH[Math.min(k, 4)], k++)
      for (let i = 0; i < 4; i++) {
        const a = (n ? 0.5 : 0) * (TAU / 8) + (i * TAU) / 4 + (k % 2 && !n ? 0.5 : 0);
        if (!R(3, k, i).is(0.75) || drin(m.at(a * rd, 0, 0.4), y + 1.2)) continue;
        P.win(g, m, a * rd, y + 0.95, k ? 0.6 : 0.45, k === 1 ? 1.7 : 1.15, R(4, k, i), { kind: Q.fen === 2 ? 'gothic' : 'arch', frame: Q.lt, mull: 0 });
      }
  }
  // Kranz: Fensterband oben und Kragsteine
  const oben = tr || it.ty === 'haupt';
  als(g, M.stone, () => {
    const z = Math.round(m.L / 0.5);
    for (let i = 0; i < z; i++) g.hx(m, ((i + 0.25) * m.L) / z, ((i + 0.7) * m.L) / z, H - 0.5, H - 0.26, -0.03, 0.15, Q.lt);
  });
  sims(Q, m, 0, m.L, H - 0.26, r, 0.25, 0.26);
  if (oben) {
    sims(Q, m, 0, m.L, H - 2.15, r, 0.14);
    for (let i = 0; i < 8; i++) {
      const u = ((i + 0.5) * m.L) / 8;
      if (!drin(m.at(u, 0, 0.3), H - 1.5)) P.win(g, m, u, H - 1.85, Math.min(0.62, rd * 0.36), 1.2, r, { kind: 'arch', frame: Q.lt, mull: 0 });
    }
  }
  dachspitze(Q, f, H, rd, r, n, oben);
  return g;
}
// Türmchen, das an einer Ecke auskragt
function tuermchen(Q, f, H, r) {
  const { g } = Q,
    R = 0.72,
    a = H - 1.7,
    h = H + r.r(0.5, 1.5),
    m = P.polyMap(f, R, R, h, 0, 0);
  als(g, M.stone, () => {
    for (let i = 0; i < 5; i++) g.cyl(f, 0, a - 1.25 + i * 0.25, 0, 0.14 + i * 0.11, 0.25 + i * 0.11, 0.26, 10, vary(r, Q.lt, 0.06), 0, false);
  });
  wand(Q, m, m.L, a, h, [], r);
  sims(Q, m, 0, m.L, a, r, 0.12);
  sims(Q, m, 0, m.L, h - 0.16, r, 0.18);
  const p0 = m.at(0, 0, 0);
  for (let i = 0; i < 5; i++) {
    const u = (i * m.L) / 5 + p0[0] * 0;
    P.win(g, m, u, a + 0.7, 0.32, 0.85, r, { kind: 'arch', frame: Q.lt, mull: 0 });
  }
  dachspitze(Q, f, h, R, r, 0);
}
// Dachreiter mit offener Laterne und Glocke
function reiter(Q, f, R, r) {
  const { g } = Q;
  als(g, M.wood, () => {
    g.box(f, 0, 0, 0, 2 * R, 1, 2 * R, Q.wa === 'putz' ? Q.pc : Q.lt);
    g.box(f, 0, 1, 0, 2 * R + 0.22, 0.12, 2 * R + 0.22, Q.lt);
    for (const [x, z] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) g.box(f, x * (R - 0.1), 1.1, z * (R - 0.1), 0.15, 1.1, 0.15, Q.lt);
    g.box(f, 0, 2.2, 0, 2 * R + 0.2, 0.13, 2 * R + 0.2, Q.lt);
  });
  g.cyl(f, 0, 1.45, 0, 0.27, 0.1, 0.42, 9, GOLD);
  dachspitze(Q, f.sub(0, 0, 0, 0), 2.32, R, r, 8);
}
// ---------- Garten ----------
const hecke = (g, m, a, b, h, w, r) => {
  if (b - a < 0.2) return;
  g.hx(m, a, b, -0.05, h - 0.04, -w / 2 + 0.03, w / 2 - 0.03, BUCHS);
  for (let u = a + 0.08; u < b; u += 0.21) for (const o of [-w * 0.3, w * 0.3]) g.puff(m.at(u, h * 0.62, o), Math.max(0.17, w * 0.42), 5, vary(r, BUCHS, 0.12), 0.17);
};
const formbaum = (g, f, art, r) => {
  const c = vary(r, BUCHS, 0.12);
  if (art === 0) for (let i = 0; i < 6; i++) g.puff(f.p(0, 0.3 + i * 0.3, 0), 0.44 - i * 0.068, 26 - i * 3, c, 0.17);
  else {
    g.cyl(f, 0, 0, 0, 0.05, 0.045, 1.1, 5, PAL.timber[1]);
    g.sphere(f.p(0, 1.45, 0), 0.42, 0.42, 0.42, c, 0, 8, 6);
    g.puff(f.p(0, 1.45, 0), 0.47, 50, c, 0.17);
    if (art === 2) g.puff(f.p(0, 2.12, 0), 0.28, 24, c, 0.16);
  }
};
// Schmale Gärten bekommen in dieser Richtung keinen Weg in der Mitte
const schmal = (w) => w / 2 - 1.8 < 1.65;
export function schlossg(it, ctx) {
  const Q = kit(it, ctx),
    { g, lo, r } = Q,
    f = new Frame(it.x, it.gm, it.z, it.rot),
    X = it.w / 2 - 1.15,
    Y = it.d / 2 - 1.15,
    ge = 0.65; // halber Weg
  g.out.obst = [];
  const nb = Math.min(it.w, it.d) > 7.4 ? 2.75 : 0;
  if (lo) {
    for (const s of [-1, 1]) for (const t of [-1, 1]) g.box(f, (s * (X + ge)) / 2, -0.05, (t * (Y + ge)) / 2, X - ge, 0.5, Y - ge, BUCHS);
    return g;
  }
  const mus = r.i(3),
    fc = [r.p(P.FLOWERS), r.p(P.FLOWERS), r.p(P.FLOWERS)],
    baum = r.i(3);
  // vier Felder, mal der Länge nach geteilt, jedes gleich gemustert
  const sx = schmal(it.w),
    sy = schmal(it.d),
    nx = sx ? 1 : Math.max(1, Math.round((X - ge) / 6)),
    ny = sy ? 1 : Math.max(1, Math.round((Y - ge) / 6));
  for (const s of sx ? [1] : [-1, 1])
    for (const t of sy ? [1] : [-1, 1])
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const bw = sx ? 2 * X : (X - ge) / nx,
            bd = sy ? 2 * Y : (Y - ge) / ny,
            c = f.sub(sx ? 0 : s * (ge + (i + 0.5) * bw), 0, sy ? 0 : t * (ge + (j + 0.5) * bd)),
            a = bw / 2 - 0.12,
            b = bd / 2 - 0.12,
            rund = nb && i === 0 && j === 0, // Ecke zum Brunnen ausgespart
            q = rng(it.seed, 7);
          if (a < 0.7 || b < 0.7) continue;
          rectSides(c, a - 0.15, b - 0.15, 0).forEach((m) => {
            let l = null;
            for (let u = 0; u <= m.L + 0.01; u += 0.15) {
              const p = m.at(Math.min(u, m.L), 0, 0),
                zu = rund && hyp(p[0] - it.x, p[2] - it.z) < nb + 0.3;
              if (!zu && l === null) l = u;
              if ((zu || u + 0.15 > m.L + 0.01) && l !== null) {
                hecke(g, m, l, Math.min(u, m.L), 0.42, 0.3, r);
                l = null;
              }
            }
          });
          const ok = (x, z) => {
              const p = c.p(x, 0, z);
              return !rund || hyp(p[0] - it.x, p[2] - it.z) > nb + 0.75;
            },
            blume = (x, z, k) => {
              if (!ok(x, z)) return;
              g.puff(c.p(x, 0.1, z), 0.16, 3, P.LEAF, 0.16);
              for (let e = 0; e < 3; e++) g.leaf(c.p(x + q.r(-0.12, 0.12), 0.24 + q() * 0.1, z + q.r(-0.12, 0.12)), 0.15, [0, 1, 0], fc[Math.abs(k) % 3], K.cloth);
            };
          // Blumen in Mustern: Rauten, Ringe, Streifen
          for (let x = -a + 0.5; x < a - 0.35; x += 0.36)
            for (let z = -b + 0.5; z < b - 0.35; z += 0.36) {
              const e = mus === 0 ? Math.abs(x) / a + Math.abs(z) / b : mus === 1 ? hyp(x / a, z / b) * 1.05 : Math.abs(((x * s + z * t) / 1.5) % 1);
              if (mus < 2 ? e < 0.42 || (e > 0.62 && e < 0.92) : e < 0.5) blume(x, z, mus < 2 ? (e < 0.42 ? 0 : 1) : ((x * s + z * t) / 1.5) | 0);
            }
          if (Math.min(a, b) > 1.1 && ok(0, 0)) formbaum(g, c, baum, r);
          for (const e of [-1, 1]) for (const d of [-1, 1]) if (ok(e * (a - 0.15), d * (b - 0.15)) && (e === s || d === t)) formbaum(g, c.sub(e * (a - 0.15), 0.1, d * (b - 0.15)), 0, r);
          const p = c.p(0, 0, 0);
          g.out.obst.push([p[0], p[2], Math.min(a, b)]);
        }
  // Bänke am Ende der Wege
  g.out.seats = [];
  for (const [x, z, a] of [[0, -it.d / 2 + 0.55, 0], [0, it.d / 2 - 0.55, PI]]) {
    const e = f.sub(x + 1.6, 0, z, a);
    als(g, M.stone, () => {
      g.box(e, 0, 0.4, 0, 1.5, 0.1, 0.42, Q.lt);
      for (const s of [-0.55, 0.55]) g.box(e, s, 0, 0, 0.14, 0.4, 0.36, Q.lt);
    });
  }
  if (!nb) formbaum(g, f, 2, r);
  return g;
}
// Löwe auf Sockel, Kübel mit Kugelbaum
export function schlossd(it, ctx) {
  const Q = kit(it, ctx),
    { g, r } = Q,
    f = new Frame(it.x, it.gm, it.z, it.rot);
  g.out.obst = [[it.x, it.z, 0.5]];
  if (it.k === 'beet') {
    // Rundbeet: steinerner Rand, Blumenringe, in der Mitte ein Bäumchen
    const R = it.w / 2;
    g.out.obst[0][2] = R;
    als(g, M.stone, () => {
      const n = Math.round(R * 9);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          b = ((i + 0.94) / n) * TAU,
          p = (t, q, y) => f.p(Math.sin(t) * q, y, Math.cos(t) * q);
        g.hex8([p(a, R, -0.1), p(b, R, -0.1), p(b, R - 0.28, -0.1), p(a, R - 0.28, -0.1), p(a, R, 0.26), p(b, R, 0.26), p(b, R - 0.28, 0.26), p(a, R - 0.28, 0.26)], vary(r, Q.lt, 0.1));
      }
    });
    g.cyl(f, 0, -0.1, 0, R - 0.25, R - 0.25, 0.25, 18, hex(0x4b6b2c));
    if (ctx.lo) return g;
    const c = [r.p(P.FLOWERS), r.p(P.FLOWERS), r.p(P.FLOWERS)];
    for (let q = R - 0.55, i = 0; q > 0.7; q -= 0.4, i++)
      for (let a = 0, n = Math.round(q * 15); a < n; a++) {
        const t = ((a + (i % 2) / 2) / n) * TAU,
          p = f.p(Math.sin(t) * q, 0.24, Math.cos(t) * q);
        g.puff(p, 0.17, 3, P.LEAF, 0.17);
        for (let e = 0; e < 2; e++) g.leaf([p[0] + r.r(-0.1, 0.1), p[1] + 0.13 + r() * 0.08, p[2] + r.r(-0.1, 0.1)], 0.16, [0, 1, 0], c[i % 3], K.cloth);
      }
    if (R > 2.4) courtTree(g, f.sub(0, 0.1, 0), r.r(3.6, 4.6), r);
    else formbaum(g, f.sub(0, 0.12, 0), it.sd % 3, r);
  } else if (it.k === 'loewe') {
    const c = Q.lt;
    als(g, M.stone, () => {
      g.box(f, 0, -0.1, 0, 0.95, 0.25, 0.95, c);
      g.box(f, 0, 0.15, 0, 0.75, 0.75, 0.75, vary(r, c, 0.05));
      g.box(f, 0, 0.9, 0, 0.9, 0.12, 0.9, c);
    });
    if (ctx.lo) return g;
    // sitzender Löwe mit Schild
    g.sphere(f.p(0, 1.25, -0.12), 0.2, 0.3, 0.26, c, 0, 8, 6);
    g.sphere(f.p(0, 1.5, 0.06), 0.18, 0.28, 0.17, c, 0, 8, 6);
    g.sphere(f.p(0, 1.82, 0.12), 0.22, 0.23, 0.2, c, 0, 9, 7);
    g.sphere(f.p(0, 1.78, 0.29), 0.1, 0.09, 0.1, c, 0, 7, 5);
    for (const s of [-1, 1]) {
      g.cyl(f, s * 0.12, 1.02, 0.2, 0.075, 0.07, 0.42, 6, c);
      g.sphere(f.p(s * 0.12, 1.06, 0.27), 0.08, 0.06, 0.11, c, 0, 6, 4);
      g.sphere(f.p(s * 0.15, 2.02, 0.08), 0.06, 0.07, 0.04, c, 0, 6, 4);
    }
    wappen(Q, { at: (u, v, o) => f.p(u, v, 0.33 + o) }, 0, 1.33, 0.19, r, 0);
  } else {
    als(g, M.wood, () => {
      g.box(f, 0, 0, 0, 0.66, 0.5, 0.66, vary(r, PAL.wood[2], 0.1));
      for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(f, x * 0.32, 0, z * 0.32, 0.1, 0.6, 0.1, vary(r, PAL.wood[1], 0.1));
    });
    if (!ctx.lo) formbaum(g, f.sub(0, 0.45, 0), 1 + (it.sd % 2), r);
  }
  return g;
}
export const SCHLOSS = { schlossf, schlosst, schlossg, schlossd };
