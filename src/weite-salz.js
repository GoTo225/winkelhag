// Gradierwerk: lange Wand aus Reisig, an der Sole herabtropft, Windrad mit Pumpe, Siedehaus mit Dampf und Salzhaufen
import { railing, zelt, steps } from './build2.js';
import { leiter, haufen } from './werk-teile.js';
import { schubkarre } from './hof-teile.js';
import { grund, waende, dach, kleinkram, holzstoss, laternenpfahl, beweglich, PAL, IRON, DARK, LEAF, OBEN, WEISS, WASSER, GLUT, RINDE, Frame, wallMap, rectSides, boxMap, K, M, P, mini, WL, hex, vary, rng, lerp, clamp, TAU, mixc, hyp, bar, klotz } from './weite-teile.js';
export const SALZ = [['offen', 'Mit Wandelgang'], ['dach', 'Mit Dach'], ['turm', 'Mit Turm'], ['doppel', 'Zwei Wände']];
const DORN = [hex(0x8a7258), hex(0xa08765), hex(0x735c48), hex(0xb39b78)],
  NASS = hex(0x5a4636),
  SALZW = hex(0xf2f3f0),
  HELL = hex(0xa9ced0);
// Ein Stück Dornwand zwischen x0 und x1, y Boden, H Höhe, T halbe Dicke unten
function dornwand(g, f, x0, x1, H, T, st, r, { fuss = 0.5, tor = null, dicht = 0.13 } = {}) {
  const lo = g.out.lo,
    n = Math.max(1, Math.round((x1 - x0) / 1.75)),
    dick = (v) => lerp(T, T * 0.62, v / H),
    ab = tor ? 2.5 : fuss + 0.12,
    q = (x, v, s, o = 0) => f.p(x, v, s * (dick(v) + o));
  // Kern
  g.hex8([q(x0, ab, -1), q(x1, ab, -1), q(x1, H, -1), q(x0, H, -1), q(x0, ab, 1), q(x1, ab, 1), q(x1, H, 1), q(x0, H, 1)], DORN[2].map((v) => v * 0.55));
  if (!lo) {
    const zeilen = Math.round((H - ab) / 0.3),
      qk = g.qk;
    g.qk = M.wood;
    for (const s of [-1, 1])
      for (let j = 0; j < zeilen; j++) {
        const k = Math.round((x1 - x0) / dicht),
          v0 = ab + (j * (H - ab)) / zeilen;
        for (let i = 0; i < k; i++) {
          // Reisigbündel: schräg nach unten zeigende Zweige, unten dunkler und nass, dazwischen Salzkruste
          const x = x0 + ((i + r()) * (x1 - x0)) / k,
            v = v0 + r() * 0.3,
            l = r.r(0.28, 0.52),
            e = r.r(-0.14, 0.14),
            t = 0.011 + r() * 0.017,
            c = r.is(0.09) ? mixc(SALZW, DORN[0], 0.35) : vary(r, mixc(r.p(DORN), NASS, 0.5 * (1 - v / H)), 0.2),
            a = q(x, Math.min(H, v + l * 0.5), s, 0.0),
            b = q(x + e, Math.max(ab - 0.08, v - l * 0.5), s, r.r(0.07, 0.17));
          g.quad([a[0] - t * f.c, a[1], a[2] + t * f.s], [a[0] + t * f.c, a[1], a[2] - t * f.s], [b[0] + t * f.c, b[1], b[2] - t * f.s], [b[0] - t * f.c, b[1], b[2] + t * f.s], c, 0, null, null, [s * f.s * 0.8, 0.5, s * f.c * 0.8]);
        }
      }
    // Stirnseiten
    for (const [x, e] of [[x0, -1], [x1, 1]])
      for (let i = 0; i < (H - ab) * T * 26; i++) {
        const v = r.r(ab + 0.2, H - 0.1),
          z = r.r(-0.95, 0.95) * dick(v),
          l = r.r(0.14, 0.26),
          t = 0.012 + r() * 0.016,
          a = f.p(x + e * 0.01, v + l, z),
          b = f.p(x + e * r.r(0.07, 0.15), v - l, z + r.r(-0.12, 0.12));
        g.quad([a[0] - t * f.s, a[1], a[2] - t * f.c], [a[0] + t * f.s, a[1], a[2] + t * f.c], [b[0] + t * f.s, b[1], b[2] + t * f.c], [b[0] - t * f.s, b[1], b[2] - t * f.c], vary(r, r.p(DORN), 0.2), 0, null, null, [e * f.c * 0.8, 0.5, -e * f.s * 0.8]);
      }
    g.qk = qk;
    // Rinnsale: helle Streifen, die im Wind flimmern
    for (const s of [-1, 1])
      for (let i = 0; i < (x1 - x0) * 3.2; i++) {
        const x = r.r(x0 + 0.05, x1 - 0.05),
          v = r.r(ab + 0.3, H),
          l = r.r(0.25, 0.8),
          a = q(x, v, s, 0.13),
          b = q(x + r.r(-0.03, 0.03), Math.max(ab - 0.2, v - l), s, 0.17),
          t = 0.011;
        g.quad([a[0] - t * f.c, a[1], a[2] + t * f.s], [a[0] + t * f.c, a[1], a[2] - t * f.s], [b[0] + t * f.c, b[1], b[2] - t * f.s], [b[0] - t * f.c, b[1], b[2] + t * f.s], HELL, K.cloth, null, null, [s * f.s, 0.4, s * f.c]);
      }
  }
  // Gerüst: schräge Stiele, Riegel, Streben im Wechsel
  for (let i = 0; i <= n; i++) {
    const x = lerp(x0 + 0.08, x1 - 0.08, i / n);
    for (const s of [-1, 1]) {
      bar(g, q(x, fuss - 0.2, s, 0.17), q(x, H + 0.02, s, 0.17), 0.15, vary(r, st.tc, 0.12));
      if (!lo && i < n && !tor) bar(g, q(x, fuss + 0.1, s, 0.18), q(lerp(x0 + 0.08, x1 - 0.08, (i + 1) / n), H * 0.52, s, 0.18), 0.09, vary(r, st.tc, 0.12));
    }
    if (!lo && !tor) bar(g, f.p(x, fuss - 0.1, 0), f.p(x, H, 0), 0.12, vary(r, st.tc, 0.1));
  }
  for (const s of [-1, 1]) for (const v of lo ? [H * 0.52] : tor ? [ab, H * 0.76] : [ab, H * 0.52, H * 0.78]) bar(g, q(x0, v, s, 0.19), q(x1, v, s, 0.19), 0.11, vary(r, st.tc, 0.12));
}
// Gerinne oben mit Wasser, darunter das Becken
function rinne(g, f, x0, x1, y, z, b, r, st) {
  const c = vary(r, st.wc, 0.1);
  for (const s of [-1, 1]) klotz(g, f, (x0 + x1) / 2, y, z + (s * b) / 2, x1 - x0, 0.26, 0.06, vary(r, c, 0.1));
  g.quad(f.p(x0, y + 0.17, z + b / 2), f.p(x1, y + 0.17, z + b / 2), f.p(x1, y + 0.17, z - b / 2), f.p(x0, y + 0.17, z - b / 2), WASSER, 0, null, 0.3, OBEN);
  klotz(g, f, (x0 + x1) / 2, y - 0.03, z, x1 - x0, 0.05, b, c);
}
function becken(g, f, x0, x1, B, r, st) {
  const L = x1 - x0,
    n = Math.max(1, Math.round(L / 1.8)),
    F = f.sub((x0 + x1) / 2, 0, 0);
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) klotz(g, F, ((i + 0.5) / n - 0.5) * L, -0.05, s * B, L / n - 0.015, 0.42 + r() * 0.02, 0.13, vary(r, st.wc, 0.12));
    klotz(g, F, (s * L) / 2, -0.05, 0, 0.13, 0.42, 2 * B, vary(r, st.wc, 0.12));
    if (!g.out.lo) for (let i = 0; i <= n; i++) klotz(g, F, (i / n - 0.5) * L, -0.15, s * (B + 0.1), 0.12, 0.58, 0.1, vary(r, st.tc, 0.12));
  }
  const m = Math.max(2, Math.round(L / 1.1));
  for (let i = 0; i < m; i++) for (const s of [-1, 1]) {
    const a = (i / m - 0.5) * L,
      b = ((i + 1) / m - 0.5) * L;
    g.quad(F.p(a, 0.27, s > 0 ? B : 0), F.p(b, 0.27, s > 0 ? B : 0), F.p(b, 0.27, s > 0 ? 0 : -B), F.p(a, 0.27, s > 0 ? 0 : -B), vary(r, mixc(WASSER, HELL, r() * 0.25), 0.06), 0, null, 0.3, OBEN);
  }
  if (g.out.lo) return;
  // Ringe, wo es tropft
  for (let i = 0; i < L * 2.2; i++) {
    const x = r.r(-L / 2 + 0.2, L / 2 - 0.2),
      z = r.p([-1, 1]) * r.r(B * 0.72, B - 0.12),
      R = r.r(0.05, 0.12),
      p = (k, e) => F.p(x + Math.sin(k * 1.05) * (R + e), 0.278, z + Math.cos(k * 1.05) * (R + e));
    for (let k = 0; k < 6; k += 1) g.quad(p(k, 0), p(k + 1, 0), p(k + 1, 0.022), p(k, 0.022), HELL, 0, null, 0.3, OBEN);
  }
}
// Windrad auf Gitterturm, treibt eine Pumpenstange auf und ab
function windrad(g, ctx, A, x, z, H, Rr, r, st, rot) {
  const [l, h] = A.spanne(x, z, 1.6, 1.6),
    p = A.F0.p(x, 0, z),
    f = new Frame(p[0], h, p[2], A.F0.r + rot),
    b = 0.72,
    c = () => vary(r, st.tc, 0.12),
    e = [[-1, 1], [1, 1], [1, -1], [-1, -1]],
    k = (i, t) => f.p(e[i % 4][0] * lerp(b, 0.24, t), t * H, e[i % 4][1] * lerp(b, 0.24, t));
  for (let i = 0; i < 4; i++) {
    const u = k(i, 0);
    bar(g, [u[0], l - 0.3, u[2]], k(i, 1), 0.14, c());
    for (let j = 0; j < 4; j++) {
      const t = j / 4,
        t2 = (j + 1) / 4;
      bar(g, k(i, t2), k(i + 1, t2), 0.08, c());
      if (!g.out.lo) bar(g, k(i, t + 0.02), k(i + 1, t2), 0.06, c());
    }
  }
  klotz(g, f, 0, H - 0.05, 0, 0.75, 0.12, 0.75, c());
  klotz(g, f, 0, H + 0.05, -0.05, 0.34, 0.42, 0.85, vary(r, st.pt, 0.08));
  // Schwanz
  klotz(g, f, 0, H + 0.22, -0.95, 0.06, 0.08, 1.2, c());
  g.hex8([[-0.02, 0.0, -1.2], [0.02, 0.0, -1.2], [0.02, -0.12, -1.95], [-0.02, -0.12, -1.95], [-0.02, 0.45, -1.2], [0.02, 0.45, -1.2], [0.02, 0.62, -1.95], [-0.02, 0.62, -1.95]].map((v) => f.p(v[0], H + v[1], v[2])), vary(r, st.pt, 0.06));
  if (!g.out.lo) leiter(g, f.p(0.25, 0, b + 0.35), f.p(0.12, H - 0.1, 0.32), r, 0.34);
  const hub = f.sub(0, H + 0.27, 0.55),
    flug = r.p([8, 10, 12]);
  beweglich(g, ctx, hub, (w, F) => {
    const m = boxMap(F);
    w.arc(m, 0, 0, 0, 0.15, 0, TAU, 8, -0.12, 0.1, IRON);
    for (let i = 0; i < flug; i++) {
      const a = (i / flug) * TAU,
        [C, S] = [Math.cos(a), Math.sin(a)],
        q = (u, v, o) => F.p(C * u - S * v, S * u + C * v, o);
      bar(w, q(0.1, 0, 0), q(Rr, 0, 0), 0.055, PAL.wood[0]);
      w.quad(q(Rr * 0.34, 0.02, 0.03), q(Rr, 0.02, 0.03), q(Rr, Rr * 0.36, -0.12), q(Rr * 0.34, Rr * 0.15, -0.06), vary(r, i % 2 ? WEISS : mixc(WEISS, st.pt, 0.55), 0.05), 0, null, 0.4);
    }
    w.arc(m, 0, 0, Rr * 0.66, Rr * 0.66 + 0.05, 0, TAU, 16, -0.02, 0.025, PAL.wood[1]);
  }, (me, t, dt) => (me.rotation.z -= dt * (0.9 + 0.5 * Math.sin(t * 0.23))));
  // Pumpenstange
  const Y = f.y + H * 0.45;
  beweglich(g, ctx, f.sub(0, H * 0.45, 0), (w, F) => {
    w.tube(F.p(0, -H * 0.42, 0), F.p(0, H * 0.5, 0), 0.03, IRON, 5);
    klotz(w, F, 0, -H * 0.3, 0, 0.16, 0.3, 0.16, PAL.wood[0]);
  }, (me, t, dt, v) => (me.position.y = Y + v.y + 0.12 * Math.sin(t * 2.4)));
  klotz(g, f, 0, -0.2, 0, 0.6, 0.55, 0.6, vary(r, st.sc, 0.08));
  g.out.obst.push([f.x, f.z, 1]);
  return { f, top: h + H + Rr + 0.3 };
}
function salzhaufen(g, f, R, H, r) {
  haufen(g, f, R, H, SALZW, r, g.out.lo ? 0 : 14, 0.13);
  if (!g.out.lo) for (let i = 0; i < 9; i++) g.sphere(f.p(Math.sin(i * 0.7) * R * r.r(0.9, 1.25), 0.03, Math.cos(i * 0.7) * R * r.r(0.9, 1.25)), 0.09, 0.05, 0.08, SALZW, 0, 5, 3);
}
export function gradier(it, ctx) {
  const A = grund(it, ctx, 745, ['schindel', 'schindel', 'ziegel', 'schiefer'], it.d > it.w ? 1 : 0),
    { g, R, st, w, d, lo, pl } = A,
    q = R(1),
    r = R(20),
    quer = w >= d,
    // Rahmen mit der langen Seite entlang x. Bei tiefen Grundstücken steht die Wand mit der Schmalseite zum Weg
    L = quer ? w : d,
    D = quer ? d : w,
    sg = q.p([-1, 1]),
    F2 = quer ? A.F0 : A.F0.sub(0, 0, 0, Math.PI / 2),
    // Umrechnung in den Rahmen des Grundstücks
    um = (x, z) => (quer ? [x, z] : [z, -x]),
    rot = quer ? 0 : Math.PI / 2,
    eck = (x, z, a, b) => ((p) => pl.eck(p[0] - (quer ? a : b) / 2, p[0] + (quer ? a : b) / 2, p[1] - (quer ? b : a) / 2, p[1] + (quer ? b : a) / 2))(um(x, z)),
    haus = (x, z, a, b, o) => A.haus(...um(x, z), a, b, { rot, ...o }),
    n = clamp(it.h || 2, 1, 4);
  let form = it.form || R(3).p(['offen', 'dach', 'turm', 'offen', 'dach', 'doppel']);
  if (form === 'doppel' && D < 6.6) form = 'offen';
  // Vor der Wand steht das Siedehaus, auf schmalen Grundstücken am Ende
  const vorn = D > 6.8 && form !== 'doppel',
    ende = !vorn && L > 8.2,
    hl = ende ? clamp(L * 0.24, 2.6, 4.4) : vorn ? clamp(L * 0.42, 2.8, 5) : 0,
    hb = ende ? Math.min(D - 0.5, 4.4) : vorn ? clamp(D * 0.36, 2.4, 3.6) : 0,
    T = clamp(D * 0.13, 0.42, 0.85),
    B = T + clamp(D * 0.08, 0.38, 0.6),
    rad = L > 5.2,
    x0 = -L / 2 + 0.35 + (sg > 0 && rad ? 1.55 : 0) + (sg < 0 && ende ? hl + 0.7 : 0),
    x1 = L / 2 - 0.35 - (sg < 0 && rad ? 1.55 : 0) - (sg > 0 && ende ? hl + 0.7 : 0),
    H = clamp(2.7 + n * 0.75 + L * 0.035, 3.2, 6.4),
    zw = vorn ? -D / 2 + B + 0.4 : 0,
    wz = form === 'doppel' ? [-(D / 2 - B - 0.45), D / 2 - B - 0.45] : [zw],
    lang = x1 - x0;
  const dicht = clamp(lang * wz.length * 0.0135, 0.12, 0.42);
  let y1 = 0,
    wf = null;
  for (const [nr, z] of wz.entries()) {
    const f = haus((x0 + x1) / 2, z, lang, 2 * B + 0.2, { ueber: 0.12 }),
      a = -lang / 2 + 0.25,
      b = lang / 2 - 0.25,
      e = f;
    if (!nr) {
      wf = f;
      A.platz(f, lang, 2 * B);
    }
    eck((x0 + x1) / 2, z, lang + 0.3, 2 * B + 0.7);
    becken(g, e, a - 0.15, b + 0.15, B, r, st);
    const tm = form === 'turm' && lang > 5 ? clamp(lang * 0.24, 1.9, 2.8) : 0;
    if (tm) {
      dornwand(g, e, a, -tm / 2, H, T, st, r, { dicht });
      dornwand(g, e, tm / 2, b, H, T, st, r, { dicht });
      // Turm in der Mitte: unten Durchblick auf Kessel und Schacht, oben Stube mit Zeltdach
      const t2 = Math.max(tm / 2, B * 0.9),
        th = H + 2.15;
      for (const i of [-1, 1]) for (const j of [-1, 1]) klotz(g, e, i * (tm / 2 - 0.02), 0, j * t2, 0.2, th, 0.2, vary(r, st.tc, 0.1));
      const S = rectSides(e.sub(0, H + 0.1, 0), tm / 2, t2, 0),
        U = rectSides(e, tm / 2 - 0.06, t2 - 0.06, 0);
      for (const s of [0, 2]) {
        if (lo) g.hx(U[s], 0, U[s].L, 0.4, H, -0.1, 0, st.wc);
        else {
          P.boards(g, U[s], U[s].L, 0.4, H, [], st.wc, r);
          for (const v of [0.45, H * 0.5]) for (const k of [0, 1]) g.beam(U[s], k ? U[s].L : 0, v, k ? 0 : U[s].L, v + H * 0.46, 0.11, 0.05, 0.1 + k * 0.004, vary(r, st.tc, 0.1));
          P.win(g, U[s], U[s].L / 2, H * 0.62, 0.55, 0.7, r, { frame: st.tc });
        }
      }
      S.forEach((m) => {
        if (lo) return g.hx(m, 0, m.L, 0, 2.05, -0.1, 0, st.pc);
        P.plaster(g, m, m.L, 0, 2.05, [], st.pc, r);
        P.timber(g, m, m.L, 2.05, [...Array(Math.max(1, Math.round(m.L / 1.3)))].map((_, i, l) => ({ w: m.L / l.length, blank: true, sill: 0.8 })), st.tc, r, st.bs);
        P.win(g, m, m.L / 2, 0.85, 0.7, 0.75, r, { frame: st.tc, paint: st.pt });
      });
      klotz(g, e, 0, H - 0.02, 0, tm + 0.35, 0.14, t2 * 2 + 0.35, vary(r, st.tc, 0.1));
      const tf = e.sub(0, 0, 0),
        W = Math.max(tm / 2, t2) + 0.32;
      zelt(g, tf, W, th, W * 1.35, st, r, 1.15, 0.12);
      g.cyl(tf, 0, th + W * 1.35 - 0.15, 0, 0.06, 0.03, 0.7, 5, IRON);
      y1 = Math.max(y1, f.y + th + W * 1.35 + 0.5);
    } else dornwand(g, e, a, b, H, T, st, r, { dicht });
    // Rinnen oben, darunter tropft es
    const to = T * 0.62;
    for (const s of [-1, 1]) for (const [p, k] of tm ? [[a, -tm / 2], [tm / 2, b]] : [[a, b]]) {
      rinne(g, e, p, k, H + 0.02, s * (to + 0.12), 0.3, r, st);
      const [u, v] = [e.p(p, H, s * (T + 0.2)), e.p(k, H, s * (T + 0.2))];
      (g.out.tropf ??= []).push([...u, ...v, f.y + 0.3], [...u, ...v, f.y + 0.3]);
    }
    if (form === 'dach') {
      // Schmales langes Dach auf kurzen Stielen
      const k = Math.max(2, Math.round((b - a) / 2.2));
      for (let i = 0; i <= k; i++) for (const s of [-1, 1]) klotz(g, e, lerp(a + 0.1, b - 0.1, i / k), H, s * (to + 0.32), 0.12, 0.95, 0.12, vary(r, st.tc, 0.1));
      const RF = dach(g, e, b - a, 2 * to + 0.75, H + 0.95, st, R, { nr, p: 0.8, ov: 0.45, ox: 0.4, mat: 'holz', pc: st.wc, hip: q.p([0, 0, 1]) });
      y1 = Math.max(y1, f.y + RF.ridge);
      if (!lo && lang > 7) for (let i = -1; i < 2; i += 2) {
        const p = e.sub((i * lang) / 4, RF.ridge - 0.12, 0);
        klotz(g, p, 0, 0, 0, 0.7, 0.4, 0.5, vary(r, st.wc, 0.1));
        zelt(g, p, 0.5, 0.38, 0.6, st, r, 1.3, 0.1);
      }
    } else {
      // Wandelgang zum Begehen
      const by = H + 0.3,
        bb = to + 0.42;
      if (!tm || lang > 6)
        for (const [p, k] of tm ? [[a, -tm / 2], [tm / 2, b]] : [[a, b]]) {
          for (let i = 0, m = Math.round((k - p) / (lang > 12 ? 0.7 : 0.36)); i < m; i++) if (!lo) klotz(g, e, lerp(p, k, (i + 0.5) / m), by, 0, (k - p) / m - 0.02, 0.06, bb * 1.25, vary(r, st.wc, 0.14));
          if (lo) klotz(g, e, (p + k) / 2, by, 0, k - p, 0.06, bb * 1.25, st.wc);
          else for (const s of [-1, 1]) railing(g, wallMap(e, s > 0 ? p : k, s * bb * 0.62, s > 0 ? k : p, s * bb * 0.62, 0), 0, k - p, by + 0.05, 0.02, st, lang > 12 ? 1 : R(21).i(3));
        }
      y1 = Math.max(y1, f.y + H + 1.4);
    }
    // Treppe an der Stirn
    if (!lo && form !== 'dach' && !nr) {
      const s = sg > 0 ? 1 : -1,
        run = Math.min(H * 0.55, ende ? 0.6 : 0.8);
      if (!ende) leiter(g, ((p) => [p[0], ctx.h(p[0], p[2]), p[2]])(e.p(s * (lang / 2 + run - 0.2), 0, 0)), e.p(s * (lang / 2 - 0.2), H + 0.3, 0), r, 0.55);
      else leiter(g, ((p) => [p[0], ctx.h(p[0], p[2]), p[2]])(e.p(s * (lang / 2 - 0.9), 0, B + 0.75)), e.p(s * (lang / 2 - 0.9), H + 0.3, to + 0.3), r, 0.5);
      void steps;
    }
  }
  if (form === 'doppel' && !lo) {
    // Stege verbinden beide Wände
    const z = wz[1];
    for (const t of lang > 9 ? [-0.28, 0.28] : [0]) {
      const p = F2.p((x0 + x1) / 2 + t * lang, 0, 0),
        f = new Frame(p[0], wf.y + H + 0.26, p[2], F2.r),
        l = z * 2 - 1;
      for (const e of [-0.4, 0.4]) klotz(g, f, e, -0.2, 0, 0.14, 0.2, l, vary(r, st.tc, 0.1));
      for (let i = 0, m = Math.round(l / 0.3); i < m; i++) klotz(g, f, 0, 0, ((i + 0.5) / m - 0.5) * l, 1.05, 0.05, l / m - 0.02, vary(r, st.wc, 0.14));
      for (const e of [-1, 1]) railing(g, wallMap(f, e * 0.48, (e * l) / 2, e * 0.48, (-e * l) / 2, 0), 0, l, 0.05, 0.02, st, 1);
      for (const e of [-1, 1]) bar(g, f.p(0, -1.1, (e * l) / 2 + e * 0.1), f.p(0, -0.15, (e * l) / 2 - e * 0.8), 0.12, vary(r, st.tc, 0.1));
    }
  }
  if (rad) {
    const x = -sg * (L / 2 - 0.95),
      z = form === 'doppel' ? 0 : zw,
      Hr = H + 1.5,
      Rr = clamp(1.0 + n * 0.12 + L * 0.02, 1.1, 1.75),
      [a, b] = um(x, z),
      W = windrad(g, ctx, A, a, b, Hr, Rr, r, st, q.r(-0.3, 0.3) + (quer ? 0 : q.p([0, Math.PI / 2])));
    eck(x, z, 1.8, 1.8);
    y1 = Math.max(y1, W.top);
    // Steigrohr und Rinne zur Wand
    const p = W.f.p(0, 0, 0),
      e = wf.p((-sg * lang) / 2 + sg * 0.3, H + 0.2, form === 'doppel' ? -0.0 : 0);
    g.tube([p[0], W.f.y + 0.3, p[2]], [p[0], wf.y + H + 0.62, p[2]], 0.07, vary(r, PAL.wood[1], 0.1), 7);
    bar(g, [p[0], wf.y + H + 0.58, p[2]], form === 'doppel' ? wf.p((-sg * lang) / 2 + sg * 0.4, H + 0.35, 0) : e, 0.2, vary(r, st.wc, 0.1), 0.13);
  }
  if (hl) {
    // Siedehaus: Pfanne über dem Feuer, Dampf zieht durch den Dachreiter
    const x = ende ? sg * (L / 2 - hl / 2 - 0.35) : sg * (L / 2 - hl / 2 - 0.5) * q.r(0.55, 1),
      z = ende ? 0 : D / 2 - hb / 2 - 0.85,
      f = haus(x, z, hl, hb),
      h = 2.25,
      s = quer ? 0 : 3, // Seite zum Weg
      ds = ende ? s : quer ? 0 : 0;
    eck(x, z, hl + 0.6, hb + 1.6);
    const mat = st.stone ? 'fach' : 'holz',
      m = rectSides(f, hl / 2, hb / 2, 0),
      tl = m[ds].L,
      offen = tl > 3.4,
      tu = offen ? tl - 0.85 : tl / 2;
    waende(g, f, hl, hb, h, st, R, { mat, fen: 0.75, frei: [0, 1, 2, 3].map((i) => (i === ds ? [[tu, 1.3], [tl * 0.34, 1.9]] : [])), laden: st.pt, hit: ctx.hit });
    A.tuer(m[ds], tu, r, { w: 0.95, h: 1.9, arch: false });
    if (!lo && offen) {
      // Feuerloch und Blick auf die dampfende Pfanne
      const c = tl * 0.34;
      g.hx(m[ds], c - 0.75, c + 0.75, 0.05, 1.55, 0, 0.06, DARK);
      for (const e of [-0.8, 0.8]) g.hx(m[ds], c + e - 0.07, c + e + 0.07, 0, 1.6, 0, 0.14, vary(r, st.tc, 0.1));
      g.hx(m[ds], c - 0.95, c + 0.95, 1.55, 1.72, 0, 0.16, vary(r, st.tc, 0.1));
      g.hx(m[ds], c - 0.7, c + 0.7, 0.62, 0.76, 0.03, 0.34, IRON);
      g.hx(m[ds], c - 0.64, c + 0.64, 0.7, 0.78, 0.05, 0.3, SALZW);
      for (let i = 0; i < 9; i++) g.leaf(m[ds].at(c + r.r(-0.5, 0.5), 0.14 + r() * 0.26, 0.12), 0.22, OBEN, r.p([GLUT, hex(0xffb038), hex(0xff5a12)]), K.fire);
      g.out.fire.push([...m[ds].at(c, 0.2, 0.15), 0]);
      const p = m[ds].at(c, 0.4, 0.5);
      g.out.lamps.push([p[0], p[2], 3.2, p[1]]);
      (g.out.hauch ??= []).push([...m[ds].at(c, 0.95, 0.25), 0.4]);
    }
    if (!lo) P.lantern(g, m[ds], tu - 0.72, 1.55, r);
    const lx = hl >= hb,
      df = lx ? f : f.sub(0, 0, 0, Math.PI / 2),
      [a, b] = lx ? [hl, hb] : [hb, hl],
      RF = dach(g, df, a, b, h, st, R, { nr: 5, p: 0.95, hip: q.p([0, 0.5]), mat: mat === 'holz' ? 'holz' : 'putz', pc: mat === 'holz' ? st.wc : st.pc });
    y1 = Math.max(y1, f.y + RF.ridge + 0.7);
    if (!lo) {
      const l = a * 0.36,
        t = df.sub(0, RF.ridge - 0.12, 0);
      g.box(t, 0, -0.2, 0, l, 0.62, 0.5, DARK);
      for (const e of [-1, 1]) for (let k = 0; k < 3; k++) klotz(g, t, 0, 0.02 + k * 0.15, e * 0.27, l, 0.07, 0.05, vary(r, st.wc, 0.12));
      dach(g, t, l, 0.5, 0.46, st, R, { nr: 6, p: 0.8, ov: 0.2, ox: 0.12, mat: 'holz', pc: st.wc, sag: 0 });
      for (const u of [-0.35, 0, 0.35]) {
        g.out.smoke.push(t.p(u * l, 0.75, 0.15));
        (g.out.hauch ??= []).push([...t.p(u * l, 0.75, 0), 0.3]);
      }
    }
  } else {
    const p = A.F0.p(0, 0, d / 2 - 0.1);
    g.out.door = [p[0], ctx.h(p[0], p[2]), p[2]];
  }
  // Salz, Fässer, Karren, Holz fürs Sieden
  const k = R(40),
    F = w * d;
  for (let i = 0, m = clamp(Math.round(F / 22), 1, 5); i < m; i++) {
    const s = k.r(0.5, 0.85);
    A.stell(k, s + 0.1, s + 0.1, (f) => salzhaufen(g, f, s, s * 1.15, k)) || A.stell(k, 0.42, 0.42, (f) => salzhaufen(g, f, 0.38, 0.5, k));
  }
  if (!lo) {
    if (F > 30) A.stell(k, 0.6, 1.0, (f) => {
      schubkarre(g, f, k, 0);
      g.sphere(f.p(0, 0.66, 0), 0.32, 0.26, 0.42, SALZW, 0, 9, 6);
    });
    if (hl) A.stell(k, 0.95, 0.35, (f) => holzstoss(g, f, 1.6, 1.05, k));
    for (let i = 0; i < clamp(Math.round(F / 40), 1, 3); i++) A.stell(k, 0.45, 0.45, (f) => {
      // Salzkörbe, spitz gefüllt
      for (const [a, b] of [[-0.22, 0], [0.22, 0.05]]) {
        g.cyl(f, a, 0, b, 0.13, 0.2, 0.34, 9, vary(k, hex(0xb98d50), 0.12), 0, false);
        g.cyl(f, a, 0.3, b, 0.19, 0.02, 0.24, 9, SALZW);
      }
    });
    kleinkram(A, g, k, clamp(Math.round(F / 32), 1, 5), ['barrel', 'sack', 'bench', 'barrel']);
    A.stell(k, 0.25, 0.25, (f) => laternenpfahl(g, f, k, st.tc));
  }
  A.kahl(0, 0, w - 0.4, d - 0.4, 'rgb(28,110,0)');
  g.out.top = y1;
  return g;
}
