// Stelzenhaus: windschiefe Fischerhütten auf Pfählen, mit Stegen, Leitern und einem Hebenetz. Steht im Wasser und an Land
import { P, PAL, IRON, GOLD, DARK, M, K, B, Z, G, U, Frame, rectSides, wallMap, lerp, clamp, hyp, TAU, vary, mixc, hex, rng, ast, dreh, holz, balken, mal, haus, TUCH, SEIL, WEISS, bank, platz, sperr, lampe, flag, mini, teil, start, form, toPath, gross, WL } from './wunder-teile.js';
import { FOOT, LEICHT } from './util.js';
import * as H from './harbor-parts.js';
import { laundry } from './build2.js';
Object.assign(FOOT, { stelzenhaus: 1 });
Object.assign(LEICHT, { stelzenhaus: 1 });
export const STELZEN = { huette: 'Fischerhütte', dorf: 'Hüttendorf', turm: 'Schiefer Turm', netz: 'Netzhaus' };
export const stelzenForm = (it) => form(it, STELZEN, rng(it.seed, 845, 2));
const FISCH = [hex(0xb9c6cc), hex(0x8fa8b4), hex(0xd8b48a)];
// Plattform auf Pfählen: Rechteck im Rahmen f (Oberkante bei y 0). lücke: Abschnitte ohne Geländer
function deck(g, ctx, f, x0, x1, z0, z1, r, st, { gel = [1, 1, 1, 1], luecke = [], quer = false } = {}) {
  const bo = (x, z) => ((p) => ctx.h(p[0], p[2]) - f.y)(f.p(x, 0, z)),
    nx = Math.max(1, Math.round((x1 - x0) / 1.9)),
    nz = Math.max(1, Math.round((z1 - z0) / 1.9)),
    nass = (x, z) => ((p) => ctx.h(p[0], p[2]) < WL - 0.05 && p)(f.p(x, 0, z)),
    tc = mal(st.tc, 0.92),
    P_ = [];
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++) {
      const rand = i === 0 || i === nx || j === 0 || j === nz;
      if (!rand && (i + j) % 2) continue;
      const x = lerp(x0 + 0.12, x1 - 0.12, i / nx),
        z = lerp(z0 + 0.12, z1 - 0.12, j / nz),
        y = bo(x, z),
        a = r.r(-0.12, 0.12),
        b = r.r(-0.12, 0.12),
        c = vary(r, tc, 0.12);
      ast(g, f, [[x + a, y - 0.5, z + b, 0.125], [x + a * 0.4, lerp(y, 0, 0.5), z + b * 0.4, 0.11], [x, -0.05, z, 0.1]], 6, c);
      P_.push([x, z, y, i, j]);
      const p = nass(x, z);
      if (p && r.is(0.7)) H.tang(g, [p[0], WL + 0.05, p[2]], [a, 0.2, b + 0.13], r);
      if (p) for (let k = 0; k < 6; k++) {
        const w = (k / 6) * TAU; // Schaumring
        g.quad(...[[0.13, 0], [0.13, 1], [0.24, 1], [0.24, 0]].map(([R, d]) => [p[0] + a * 0.4 + Math.sin(w + d * 1.05) * R, WL + 0.03, p[2] + b * 0.4 + Math.cos(w + d * 1.05) * R]), hex(0xd3eaea), K.cloth);
      }
    }
  // Streben
  for (const [x, z, y, i, j] of P_)
    for (const [u, v] of [[1, 0], [0, 1]]) {
      const q = P_.find((e) => e[3] === i + u && e[4] === j + v);
      if (!q || !r.is(0.65) || Math.min(-y, -q[2]) < 0.9) continue;
      const t = r.is(0.5);
      balken(g, f, [x, (t ? Math.max(y, WL - f.y) + 0.25 : -0.3), z], [q[0], (t ? -0.3 : Math.max(q[2], WL - f.y) + 0.25), q[1]], 0.07, 0.07, vary(r, st.wc, 0.14));
    }
  holz(g, () => {
    for (let j = 0; j <= nz; j++) g.box(f, (x0 + x1) / 2, -0.24, lerp(z0 + 0.12, z1 - 0.12, j / nz), x1 - x0 + 0.1, 0.16, 0.13, tc);
    // Bretter mit ungleichen Enden
    const L = quer ? z1 - z0 : x1 - x0,
      n = Math.round(L / 0.24);
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) * L) / n,
        a = r() * 0.14,
        b = r() * 0.14,
        c = vary(r, st.wc, 0.16),
        y = -0.08 + r() * 0.015;
      if (quer) g.box(f, (x0 + x1 + b - a) / 2, y, z0 + u, x1 - x0 + a + b, 0.07, L / n - 0.02, c);
      else g.box(f, x0 + u, y, (z0 + z1 + b - a) / 2, L / n - 0.02, 0.07, z1 - z0 + a + b, c);
    }
  });
  // Geländer aus krummen Stangen
  const seiten = [[x0, z1, x1, z1], [x1, z1, x1, z0], [x1, z0, x0, z0], [x0, z0, x0, z1]];
  seiten.forEach(([a, b, c, d], s) => {
    if (!gel[s]) return;
    const l = hyp(c - a, d - b),
      n = Math.max(1, Math.round(l / 1.25)),
      q = (t) => [lerp(a, c, t), lerp(b, d, t)],
      zu = (t) => luecke.some(([e, x, z, w]) => e === s && hyp(q(t)[0] - x, q(t)[1] - z) < w);
    for (let i = 0; i < n; i++) {
      if (zu((i + 0.5) / n)) continue;
      const [p, o] = [q(i / n), q((i + 1) / n)],
        h = 0.86 + r.r(-0.05, 0.05);
      for (const e of [p, o]) g.tube(f.p(e[0], -0.1, e[1]), f.p(e[0], 0.95, e[1]), 0.045, vary(r, st.wc, 0.1), 5);
      g.tube(f.p(p[0], h, p[1]), f.p(o[0], h + r.r(-0.05, 0.05), o[1]), 0.035, vary(r, st.wc, 0.12), 5);
      if (r.is(0.7)) g.tube(f.p(p[0], 0.45 + r.r(-0.1, 0.1), p[1]), f.p(o[0], 0.45 + r.r(-0.1, 0.1), o[1]), 0.026, vary(r, st.wc, 0.12), 4);
    }
  });
}
// Schiefe Hütte aus Brettern, Tür vorn
function huette(g, ctx, f, w, d, h, st, R, k, o = {}) {
  const r = R(k, 40),
    a = r.r(-0.07, 0.07),
    b = r.r(-0.04, 0.04),
    e = B.biege(f, (x, y, z) => [x + y * a + Math.sin(y * 1.1) * 0.05 * a * 9, y, z + y * b]),
    fa = r.i(4),
    wc = st.farbe ? vary(r, st.farbe, 0.05) : fa === 0 ? st.wc : mixc(st.wc, r.p([hex(0x5f8f9a), hex(0xb5533c), hex(0xd2a24c), hex(0x6f9468), hex(0xdcd6c4), st.pt]), fa === 1 ? 0.35 : 0.62),
    s = { ...st, wc, tc: r.is(0.5) ? st.tc : mixc(st.tc, WEISS, 0.5), pt: r.p(PAL.paint) },
    A = haus(g, { ...ctx, stufe: false }, e, w, d, h, s, 'holz', R, k, { sockel: false, p: r.r(1.0, 1.7), gable: r.p([2, 3, 3, 0]), hip: r.p([0, 0, 0, 0.5]), tw: 0.85, th: Math.min(1.9, h - 0.2), ov: 0.34, ox: 0.28, sag: 0.12, ...o });
  // Flicken auf der Wand
  for (let i = 0; i < 3; i++) {
    const m = A.S[1 + r.i(3)],
      u = r.r(0.25, m.L - 0.25);
    holz(g, () => g.hx(m, u - 0.22, u + 0.22, 0.25 + r() * 0.3, 0.7 + r() * 0.2, 0.03, 0.075, vary(r, st.wc, 0.2)));
  }
  return { ...A, e };
}
// Krummes Ofenrohr mit Hut
function rohr(g, f, x, y, z, r, h = 1) {
  const k = r.r(-0.2, 0.2);
  ast(g, f, [[x, y - 0.5, z, 0.085], [x, y + h * 0.4, z, 0.085], [x + k * 0.5, y + h * 0.6, z, 0.085], [x + k, y + h, z, 0.085]], 7, IRON);
  dreh(g, f, [[0.17, y + h + 0.04], [0, y + h + 0.2]], 7, hex(0x5a4a40), { x: x + k, z });
  g.out.smoke.push(f.p(x + k, y + h + 0.25, z));
}
// Wetterfisch auf dem First, dreht sich im Wind
function wetterfisch(g, ctx, f, x, y, z, r) {
  g.tube(f.p(x, y - 0.4, z), f.p(x, y + 0.75, z), 0.022, IRON, 5);
  const c = r.p([GOLD, hex(0x6f9f94), hex(0xb5533c)]),
    a = r() * 6;
  teil(g, ctx, f.p(x, y + 0.75, z), a, (q, e) => {
    ast(q, e, [[0, 0, 0.42, 0.02, 0.02], [0, 0.02, 0.28, 0.04, 0.1], [0, 0.03, 0.05, 0.05, 0.15], [0, 0.01, -0.2, 0.03, 0.08], [0, 0, -0.32, 0.015, 0.03]], 6, c);
    for (const s of [-1, 1]) q.quad(e.p(0, 0, -0.28), e.p(0.01, s * 0.05, -0.3), e.p(0, s * 0.2, -0.52), e.p(0, s * 0.03, -0.42), c);
    q.quad(e.p(0, 0.14, 0.12), e.p(0, 0.28, -0.05), e.p(0, 0.24, -0.12), e.p(0, 0.1, -0.12), mal(c, 0.8));
  }, (me, t) => {
    me.rotation.y = a + 0.7 * Math.sin(t * 0.31) + 0.35 * Math.sin(t * 0.83 + 1);
  }, 2);
}
// Leine mit Fischen zum Trocknen
function fischleine(g, a, b, r) {
  const L = hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    n = Math.max(2, Math.round(L / 0.24)),
    q = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * L * 0.05, lerp(a[2], b[2], t)];
  for (let i = 0; i < n; i++) {
    const p = q((i + 0.5) / n),
      f = new Frame(...p, r() * 3),
      c = vary(r, r.p(FISCH), 0.1),
      s = r.r(0.8, 1.2);
    g.tube(q(i / n), q((i + 1) / n), 0.011, SEIL, 3);
    ast(g, f, [[0, 0, 0, 0.012, 0.012], [0, -0.1 * s, 0, 0.028, 0.05], [0, -0.24 * s, 0, 0.026, 0.045], [0, -0.34 * s, 0, 0.012, 0.018]], 5, c);
    g.quad(f.p(0, -0.33 * s, 0), f.p(0, -0.42 * s, -0.06), f.p(0, -0.39 * s, 0), f.p(0, -0.42 * s, 0.06), mal(c, 0.8));
  }
}
// Hebenetz: Ausleger, an dem ein großes Netz ins Wasser taucht und mit Fang wieder hochkommt. f am Rand, +z zeigt hinaus
function hebenetz(g, ctx, f, L, w, r, st, unten) {
  const c = vary(r, st.wc, 0.1),
    y0 = 1.5,
    sig = r() * 13;
  holz(g, () => {
    for (const s of [-0.32, 0.32]) {
      balken(g, f, [s, -0.1, 0], [s, y0 + 0.15, 0], 0.13, 0.13, st.tc);
      balken(g, f, [s, 0, -0.75], [s, y0 - 0.25, -0.05], 0.09, 0.09, st.tc);
    }
    balken(g, f, [-0.45, y0, 0], [0.45, y0, 0], 0.12, 0.12, st.tc);
  });
  // Winde
  const v = f.sub(0, 0.7, -0.85);
  g.tube(v.p(-0.35, 0, 0), v.p(0.35, 0, 0), 0.12, SEIL, 8);
  for (const s of [-1, 1]) {
    g.tube(v.p(s * 0.42, 0, 0), v.p(s * 0.36, 0, 0), 0.24, PAL.wood[1], 8);
    for (let i = 0; i < 4; i++) g.tube(v.p(s * 0.43, 0, 0), v.p(s * 0.43, Math.sin(i * 1.57) * 0.42, Math.cos(i * 1.57) * 0.42), 0.022, PAL.wood[0], 4);
    holz(g, () => g.box(v, s * 0.3, -0.75, 0, 0.09, 0.85, 0.09, st.tc));
  }
  const len = L * 1.12,
    lage = (t) => {
      const k = ((t + sig) % 18) / 18,
        s = (a, b) => ((x) => x * x * (3 - 2 * x))(clamp((k - a) / (b - a)));
      return s(0.1, 0.28) - s(0.5, 0.72); // 1 = unten
    },
    hang = 1.55,
    oben = 0.5, // Winkel des Auslegers
    tiefe = clamp(Math.asin(clamp((unten + 0.35 - y0 + hang) / len, -0.95, 0.95)), -0.9, oben - 0.25),
    wi = (t) => lerp(oben, tiefe, lage(t)),
    o = f.p(0, y0 + 0.1, 0),
    an = wi(-sig + (ctx.pic ? 0 : 0));
  teil(g, ctx, o, f.r, (q, e) => {
    const z = ctx.pic ? { p: (x, y, u) => e.p(x, y * Math.cos(oben) + u * Math.sin(oben), u * Math.cos(oben) - y * Math.sin(oben)) } : e;
    for (let i = 0; i < 5; i++) q.tube(z.p(0, 0, -0.9 + (i * (len + 0.9)) / 5), z.p(0, 0, -0.9 + ((i + 1) * (len + 0.9)) / 5), 0.075 - i * 0.008, c, 6);
    q.tube(z.p(0, 0, len * 0.9), z.p(0, 0.75, len * 0.2), 0.015, SEIL, 3);
    q.tube(z.p(0, 0.75, len * 0.2), z.p(0, 0, -0.8), 0.015, SEIL, 3);
    q.tube(z.p(0, 0, len * 0.2), z.p(0, 0.75, len * 0.2), 0.04, c, 5);
    q.sphere(z.p(0, -0.05, -0.85), 0.2, 0.16, 0.2, P.stoneC(r, PAL.stone[3], 0.5), 0, 7, 5);
  }, (me, t) => {
    me.rotation.x = -wi(t);
  }, 3);
  // Netz an zwei gekreuzten Bögen, bleibt waagerecht
  const tip = (w_) => [0, y0 + 0.1 + Math.sin(w_) * len * 0.97, Math.cos(w_) * len * 0.97],
    n0 = f.p(...tip(oben));
  teil(g, ctx, n0, f.r, (q, e) => {
    const nc = hex(0xa08a5a),
      E = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [(x * w) / 2, -hang + 0.25, (z * w) / 2]);
    q.tube(e.p(0, 0, 0), e.p(0, -0.28, 0), 0.02, SEIL, 4);
    for (const [i, p] of E.entries()) {
      ast(q, e, [[0, -0.28, 0, 0.032], [p[0] * 0.55, -0.4, p[2] * 0.55, 0.028], [p[0] * 0.88, -0.75, p[2] * 0.88, 0.022], [...p, 0.016]], 4, c);
      const o_ = E[(i + 1) % 4];
      q.tube(e.p(...p), e.p(...o_), 0.016, SEIL, 3);
    }
    const N = 9,
      y = (u, v_) => -hang + 0.25 - 0.62 * Math.sin(u * Math.PI) ** 0.8 * Math.sin(v_ * Math.PI) ** 0.8,
      p = (u, v_) => e.p((u - 0.5) * w, y(u, v_), (v_ - 0.5) * w);
    for (let i = 0; i <= N; i++)
      for (let k = 0; k < 6; k++) {
        if (i % N === 0) continue;
        q.tube(p(i / N, k / 6), p(i / N, (k + 1) / 6), 0.011, nc, 3);
        q.tube(p(k / 6, i / N), p((k + 1) / 6, i / N), 0.011, nc, 3);
      }
    for (let i = 0; i < 9; i++) H.fisch(q, e.p(r.r(-0.28, 0.28) * w * 0.7, -hang - 0.27 + r() * 0.1, r.r(-0.28, 0.28) * w * 0.7), r, 1.1);
  }, (me, t, dt, v_) => {
    const q = f.p(...tip(wi(t)));
    me.position.set(q[0] + v_.x, q[1] + v_.y, q[2] + v_.z);
    me.rotation.z = 0.05 * Math.sin(t * 1.3);
    me.rotation.x = 0.05 * Math.sin(t * 1.7 + 1);
  }, 4);
}
// Boot, das auf dem Wasser schaukelt, an Land liegt es kieloben
function kahn(g, ctx, p, a, r) {
  if (ctx.h(p[0], p[2]) < WL - 0.35) {
    teil(g, ctx, [p[0], WL - 0.2, p[2]], a, (q, e) => H.boot(q, e, r), (me, t, dt, v) => {
      me.position.y = (me.userData.y0 ??= me.position.y) + 0.04 * Math.sin(t * 1.3);
      me.rotation.z = 0.05 * Math.sin(t * 1.1);
      me.rotation.x = 0.025 * Math.sin(t * 0.9 + 1);
      me.rotation.y = a + 0.04 * Math.sin(t * 0.4);
    }, 12);
    return true;
  }
  if (ctx.h(p[0], p[2]) > WL + 0.1) H.boot(g, new Frame(p[0], ctx.h(p[0], p[2]) + 0.03, p[2], a), r, true);
  return false;
}
// Aufgang entlang der Vorderkante: Treppe an Land, Leiter ins Wasser. f auf Deckhöhe
function aufgang(g, ctx, f, x, z, ri, platz_, r, st) {
  const bo = (u, v) => ((p) => ctx.h(p[0], p[2]) - f.y)(f.p(u, 0, v)),
    nass = (u, v) => bo(u, v) + f.y < WL + 0.05;
  const n = clamp(Math.ceil(-bo(x + ri * 1.6, z + 0.5) / 0.21), 2, 22),
    run = Math.min(0.26, (platz_ - 0.2) / n),
    ex = x + ri * n * run;
  if (nass(ex, z + 0.5)) {
    const y = WL - f.y;
    H.leiter(g, f.sub(x, 0, z + 0.05), 0.75, -y + 0.5, r);
    // Führt von hier ein Weg ans Ufer? Dann ein Steg hinüber
    for (let l = 1.2; l < 6; l += 0.4)
      if (!nass(x, z + l) && -bo(x, z + l) < 2.6) {
        const m = Math.round(l / 0.3),
          e = bo(x, z + l + 0.3);
        holz(g, () => {
          for (let i = 0; i < m; i++) {
            const t = (i + 0.5) / m;
            g.box(f, x, lerp(0, e, t * t) - 0.05, z + t * (l + 0.3), 1.05, 0.06, 0.27, vary(r, st.wc, 0.15));
          }
        });
        for (const s of [-0.5, 0.5]) {
          for (let i = 0; i < 4; i++) g.tube(f.p(x + s, lerp(0, e, (i / 4) ** 2) - 0.09, z + (i / 4) * (l + 0.3)), f.p(x + s, lerp(0, e, ((i + 1) / 4) ** 2) - 0.09, z + ((i + 1) / 4) * (l + 0.3)), 0.05, st.tc, 5);
          for (const t of [0.35, 0.7]) g.tube(f.p(x + s, bo(x + s, z + t * l) - 0.3, z + t * l), f.p(x + s, lerp(0, e, t * t) + 0.75, z + t * l), 0.05, st.tc, 5);
        }
        return f.p(x, e, z + l + 0.7);
      }
    return f.p(x, y, z + 0.8);
  }
  holz(g, () => {
    for (let i = 0; i < n; i++) g.box(f, x + ri * (i + 0.5) * run, (-(i + 1) * -bo(ex, z + 0.5)) / (n + 0.4), z + 0.5, run + 0.05, 0.06, 0.9, vary(r, st.wc, 0.15));
  });
  const yb = bo(ex, z + 0.5);
  for (const s of [0.06, 0.94]) {
    balken(g, f, [x - ri * 0.1, -0.06, z + s], [ex, yb - 0.02, z + s], 0.07, 0.2, st.tc);
    if (s > 0.5) {
      g.tube(f.p(x, 0.88, z + s), f.p(ex, yb + 0.88, z + s), 0.035, st.wc, 5);
      for (const t of [0, 0.5, 1]) g.tube(f.p(lerp(x, ex, t), lerp(0, yb, t) - 0.1, z + s), f.p(lerp(x, ex, t), lerp(0, yb, t) + 0.92, z + s), 0.045, st.wc, 5);
    }
  }
  return f.p(ex + ri * 0.7, yb, z + 0.5);
}
// im Wasser ohne Weg zeigt die Vorderseite zum Ufer
function vorn(it, ctx) {
  let vs = 0;
  if (ctx.wet && !toPath(it, ctx)) {
    const f = new Frame(it.x, 0, it.z, it.rot || 0),
      h = [[0, it.d / 2 + 1.5], [it.w / 2 + 1.5, 0], [0, -it.d / 2 - 1.5], [-it.w / 2 - 1.5, 0]].map(([x, z]) => ((p) => ctx.h(p[0], p[2]))(f.p(x, 0, z)));
    if (Math.max(...h) - Math.min(...h) > 0.15) vs = h.indexOf(Math.max(...h));
  }
  return vs;
}
const deckhoehe = (it, ctx, fo, h) => Math.max((ctx.wet ? 1.0 : 1.25) + (fo === 'turm' ? 0 : (h - 2) * 0.55) + rng(it.seed, 845, 3).r(-0.1, 0.25), 0.75);
// Podeste des Hüttendorfs
function podeste(it, W, D, x0, x1, z0, z1, h) {
  const sp_ = clamp(Math.round(W / 4), W >= D ? 2 : 1, 3),
    ze = clamp(Math.round(D / 5.5), sp_ < 2 ? 2 : 1, 2),
    n = sp_ * ze - (sp_ * ze > 4 && rng(it.seed, 845, 9).is(0.4) ? 1 : 0),
    cw = (x1 - x0) / sp_,
    cd = (z1 - z0) / ze,
    l = [];
  for (let i = 0; i < n; i++) {
    const c = i % sp_,
      e = (i / sp_) | 0,
      y = i ? [0, 0.75, -0.3, 0.45, 0.1, 0.6][i] * (h > 1 ? 1 : 0.5) : 0,
      // Podeste wachsen nur bis 5,6 m, danach werden die Brücken länger
      gx = Math.max(0.45, (cw - 5.6) * (sp_ > 2 ? 0.75 : 1)),
      a0 = c ? Math.max(x0 + c * cw + 0.45, x0 + c * cw + (c === sp_ - 1 ? cw - 5.6 : gx / 2)) : x0,
      a1 = Math.min(x0 + (c + 1) * cw - (c < sp_ - 1 ? 0.45 : 0), a0 + 5.6),
      b1 = z1 - e * cd - (e ? 0.45 : 0) - (c % 2 ? 0.35 : 0) - (e ? Math.max(0, cd - 6) : 0),
      b0 = Math.max(z1 - (e + 1) * cd + (e < ze - 1 ? 0.45 : 0), b1 - 5.6);
    l.push({ c, e, y, a0, a1, b0, b1, li: c === 0, re: c === sp_ - 1 || i === n - 1 });
  }
  return { sp_, ze, n, l };
}
// Wo ein Steg ansetzen kann, ohne das Haus zu bauen: { x, y, z, nx, nz Richtung hinaus, s Seite, u, v im Rahmen, p Podest }
export function stelzLage(it, ctx) {
  const weg = toPath(it, ctx),
    s = it.vs ?? (weg ? weg.s : vorn(it, ctx)),
    [W, D] = s % 2 ? [it.d, it.w] : [it.w, it.d],
    fo = stelzenForm(it),
    h = clamp(it.h || 2, 1, 6),
    klein = Math.min(W, D) < 3.9,
    f = new Frame(it.x, ctx.y0 + deckhoehe(it, ctx, fo, h), it.z, (it.rot || 0) + (s * Math.PI) / 2),
    x0 = -W / 2 + 0.1,
    x1 = W / 2 - 0.1,
    z0 = -D / 2 + 0.1,
    z1 = D / 2 - (klein ? 0.55 : 1),
    o = [],
    // um: hinter der Hütte herum, wenn der Nachbar dort steht
    da = (S, u, v, y = 0, p = 0, b = z0) => ((q, n) => o.push({ um: S ? ((e) => [e[0], e[1], e[2]])(f.p(u + (S === 1 ? 1.15 : -1.15), y, b - 0.9)) : null, x: q[0], y: q[1], z: q[2], nx: n[0] - f.x, nz: n[2] - f.z, s: S, u, v, p }))(f.p(u, y, v), S ? f.p(S === 1 ? 1 : -1, 0, 0) : f.p(0, 0, 1));
  if (fo === 'dorf' && !klein && W * D > 26)
    podeste(it, W, D, x0, x1, z0, z1, h).l.forEach((q, i) => {
      if (q.li) da(3, q.a0, q.b1 - 0.75, q.y, i, q.b0);
      if (q.re) da(1, q.a1, q.b1 - 0.75, q.y, i, q.b0);
    });
  else {
    // Das Hebenetz braucht seine Seite für sich. Liegt nur dort Wasser, bleibt es da, sonst weicht es dem Nachbarn aus
    let a = [x0, x1];
    if (fo === 'netz' && W > 4.2) {
      const nass = (x) => ((p) => ctx.h(p[0], p[2]) < WL - 0.1)(f.p(x, 0, 0)),
        sd = ctx.wet ? nass(W / 2) - nass(-W / 2) : 0;
      if (sd) a = sd > 0 ? [x0, null] : [null, x1];
    }
    if (a[0] !== null) da(3, a[0], z1 - 0.75);
    if (a[1] !== null) da(1, a[1], z1 - 0.75);
    // vorn, wo die Treppe nicht hinreicht
    const sp = rng(it.seed, 845, 4).is(0.5) ? -1 : 1,
      ri = klein ? 0 : sp,
      hv = ctx.h(...((q) => [q[0], q[2]])(f.p(0, 0, z1 + 0.5))),
      n = hv < WL ? 0 : Math.ceil((f.y - hv) / 0.21); // im Wasser steht nur eine Leiter
    if (ri && fo !== 'netz' && W > n * 0.26 + 3) da(0, ri > 0 ? x1 - 0.8 : x0 + 0.8, z1);
  }
  return o;
}
export function stelzenhaus(it, ctx) {
  const vs = vorn(it, ctx);
  const { g, R, r, F, W, D, st } = start(it, ctx, 845, ['schindel', 'schindel', 'stroh', 'ziegel', 'schindel'], vs),
    fo = stelzenForm(it),
    h = clamp(it.h || 2, 1, 6),
    nass = (x, z) => ((p) => ctx.h(p[0], p[2]) < WL - 0.1)(F.p(x, 0, z)),
    dh = deckhoehe(it, ctx, fo, h),
    f = new Frame(F.x, ctx.y0 + dh, F.z, F.r),
    sp = R(4).is(0.5) ? -1 : 1,
    klein = Math.min(W, D) < 3.9,
    vor = klein ? 0.55 : 1.0, // Streifen für die Treppe
    x0 = -W / 2 + 0.1,
    x1 = W / 2 - 0.1,
    z0 = -D / 2 + 0.1,
    z1 = D / 2 - vor;
  st.farbe = it.wc ? st.pc : null;
  let top = dh + 4,
    rand = [x0, x1], // Deck von links nach rechts
    tx = 0,
    tuer = null;
  // Hier setzen Stege der Nachbarn an, siehe stelzLage
  const stege = (p) => (ctx.verbund || []).filter((v) => v.p === p).map((v) => [v.s, v.u, v.v, 0.62]);
  const frei = []; // belegte Flächen auf einem großen Deck
  const laterne = (x, z, y = 0, a = 0) => H.laterne(g, f.sub(x, y, z, a), r, 1.95);
  if (fo === 'dorf' && !klein && W * D > 26) {
    // zwei bis vier Hütten auf eigenen Podesten, dazwischen Brücken
    const { sp_, ze, n, l: pl } = podeste(it, W, D, x0, x1, z0, z1, h),
      L = [];
    for (let i = 0; i < n; i++) {
      const { c, e, y, a0, a1, b0, b1 } = pl[i],
        q = f.sub(0, y, 0),
        lu = stege(i);
      if (c) lu.push([3, a0, (b0 + b1) / 2 + (b1 - b0) * 0.3, 0.8]);
      if (c < sp_ - 1 && i + 1 < n) lu.push([1, a1, (b0 + b1) / 2 + (b1 - b0) * 0.3, 0.8]);
      if (e) lu.push([0, (a0 + a1) / 2, b1, 0.9]);
      if (i + sp_ < n) lu.push([2, (a0 + a1) / 2, b0, 0.9]);
      if (!i) lu.push([0, a0 + 0.7, b1, 0.95]);
      deck(g, ctx, q, a0, a1, b0, b1, R(10, i), st, { luecke: lu, quer: i % 2 > 0 });
      const w = clamp((a1 - a0) * 0.72, 1.7, 4.2),
        d = clamp((b1 - b0) * 0.6, 1.6, 3.6),
        hh = R(11, i).r(2.05, 2.35) + (h > 3 && i === 1 ? 2.2 : 0),
        A = huette(g, ctx, q.sub((a0 + a1) / 2 + R(12, i).r(-0.1, 0.1), 0, b0 + d / 2 + 0.2), w, d, hh, st, R, 20 + i, { giebel: R(13, i).is(0.5), tuer: R(14, i).p([0.35, 0.5, 0.65]) });
      top = Math.max(top, dh + y + A.ridge + 1.2);
      if (i === 1) wetterfisch(g, ctx, A.e, 0, A.ridge + 0.1, 0, r);
      if (i % 2 === 0) rohr(g, A.e, w * 0.25, A.ridge - 0.3, -d * 0.22, r, 0.9);
      P.lantern(g, A.front, clamp(A.tu + 0.75, 0.3, A.front.L - 0.2), 1.6, r);
      L.push({ a0, a1, b0, b1, y, z: (b0 + b1) / 2 + (b1 - b0) * 0.3 });
    }
    // Brücken
    for (let i = 0; i < n; i++)
      for (const [j, quer] of [[i + 1, false], [i + sp_, true]]) {
        if (!L[j] || (!quer && j % sp_ === 0) || (quer && ze < 2)) continue;
        const A = L[i],
          C = L[j],
          a = quer ? [(A.a0 + A.a1) / 2, A.y, A.b0] : [A.a1, A.y, A.z],
          b = quer ? [(C.a0 + C.a1) / 2, C.y, C.b1] : [C.a0, C.y, C.z],
          l = hyp(b[0] - a[0], b[2] - a[2]),
          m = Math.max(5, Math.round(l / 0.27));
        holz(g, () => {
          for (let k = 0; k < m; k++) {
            const t = (k + 0.5) / m,
              p = a.map((v, o) => lerp(v, b[o], t));
            g.box(f, p[0], p[1] - 0.02 - Math.sin(t * Math.PI) * l * 0.03, p[2], quer ? 0.95 : 0.24, 0.06, quer ? 0.24 : 0.95, vary(r, st.wc, 0.15));
          }
        });
        for (const s of [-0.45, 0.45]) H.seil(g, f.p(a[0] + (quer ? s : 0), a[1] + 0.85, a[2] + (quer ? 0 : s)), f.p(b[0] + (quer ? s : 0), b[1] + 0.85, b[2] + (quer ? 0 : s)), 0.1 + l * 0.03, 0.022, 6);
        if (l > 2.4)
          for (const s of [-0.45, 0.45])
            for (const t of l > 5 ? [0.33, 0.67] : [0.5]) {
              const p = f.p(lerp(a[0], b[0], t) + (quer ? s : 0), 0, lerp(a[2], b[2], t) + (quer ? 0 : s));
              g.tube([p[0], ctx.h(p[0], p[2]) - 0.4, p[2]], [p[0], f.y + lerp(a[1], b[1], t) + 0.85 - l * 0.03, p[2]], 0.07, st.tc, 6);
            }
      }
    // Laternen am Seil zwischen den Hütten
    const E = [L[0], L.at(-1)].map((e, i) => f.p(i ? e.a1 - 0.1 : e.a0 + 0.1, e.y, e.b1 - 0.1));
    for (const e of E) g.tube(e, [e[0], e[1] + 2.5, e[2]], 0.045, st.tc, 5);
    const [p, q] = E.map((e) => [e[0], e[1] + 2.45, e[2]]),
      m = Math.max(3, Math.round(hyp(p[0] - q[0], p[2] - q[2]) / 1.5));
    H.seil(g, p, q, 0.5, 0.014, 8);
    for (let i = 1; i < m; i++) {
      const t = i / m;
      B.haenger(g, [lerp(p[0], q[0], t), lerp(p[1], q[1], t) - Math.sin(t * Math.PI) * 0.5, lerp(p[2], q[2], t)], 0.05, r, i % 2 ? 3 : 0, 0.8);
    }
    tx = L[0].a0 + 0.7;
    tuer = aufgang(g, ctx, f, tx, L[0].b1, 1, Math.min(4.5, x1 - tx), r, st);
    const e = L[1];
    fischleine(g, f.p(e.a0 + 0.1, e.y + 1.7, e.b0 + 0.1), f.p(e.a0 + 0.1, e.y + 1.7, e.b1 - 0.1), r);
  } else if (fo === 'turm') {
    // gestapelte Kammern, jede etwas verdreht
    const n = clamp(h + 1, 2, 6),
      w = clamp(Math.min(W * 0.46, D * 0.5), 1.6, 3.4),
      cx = klein ? 0 : sp * (W / 2 - w / 2 - 0.65),
      cz = z0 + w / 2 + (klein ? 0.1 : 0.45);
    deck(g, ctx, f, x0, x1, z0, z1, R(10), st, { luecke: [[0, -sp * (W / 2 - 1), z1, 1], ...stege(0)] });
    let y = 0,
      e = f.sub(cx, 0, cz),
      b = w,
      A = null;
    for (let i = 0; i < n; i++) {
      const q = R(12, i),
        hh = i ? q.r(1.85, 2.2) : 2.3,
        letzt = i === n - 1,
        dr = i ? q.r(0.08, 0.24) * (i % 2 ? 1 : -1) : 0;
      e = f.sub(cx + (i ? (i % 2 ? 1 : -1) * q.r(0.05, 0.24) : 0), y, cz + (i ? q.r(0, 0.2) : 0), dr);
      const bb = i ? b * (i % 2 ? q.r(1.02, 1.12) : q.r(0.8, 0.92)) : b;
      if (letzt) {
        A = huette(g, ctx, e, bb * 1.04, bb, hh, st, R, 20 + i, { tuer: null, giebel: q.is(0.5), p: q.r(1.1, 1.6), hip: 0 });
        top = dh + y + A.ridge + 1.5;
        rohr(g, A.e, bb * 0.28, A.ridge - 0.4, -bb * 0.2, r, 1.1);
        flag(g, A.e, -bb * 0.3, A.ridge - 0.3, 0, st.pt, r, { h: 1.3, l: 0.9, w: 0.4 });
      } else {
        // Kammer mit Tropfdach ringsum
        const S = rectSides(e, bb / 2, bb / 2, 0),
          fa = q.i(3),
          wc = st.farbe || (fa ? mixc(st.wc, q.p([hex(0x5f8f9a), hex(0xb5533c), hex(0xd2a24c), hex(0x6f9468), hex(0xdcd6c4)]), 0.5) : st.wc);
        S.forEach((m, s) => {
          P.boards(g, m, m.L, 0, hh, [], wc, R(13, i, s));
          holz(g, () => {
            for (const u of [0, m.L]) g.hx(m, u - 0.08, u + 0.08, -0.1, hh, -0.08, 0.11, st.tc);
            g.hx(m, -0.1, m.L + 0.1, hh - 0.12, hh + 0.05, -0.08, 0.16, st.tc);
          });
          if (!(s === 0 && i === 0)) P.win(g, m, m.L * q.r(0.35, 0.65), 0.8, 0.5, 0.65, R(14, i, s), { frame: st.tc, paint: q.p(PAL.paint), kind: q.p(['rect', 'round', 'rect']), box: q.is(0.4) });
          // kleines Vordach
          const N = Math.round(bb / 0.3);
          holz(g, () => {
            for (let k = 0; k < N; k++) for (let o = 0; o < 2; o++) {
              const u0 = (k / N) * (m.L + 0.5) - 0.25,
                u1 = u0 + (m.L + 0.5) / N - 0.02,
                v = hh - 0.02 - o * 0.2,
                d_ = 0.06 + o * 0.24;
              g.hex8([m.at(u0, v + 0.12, d_), m.at(u1, v + 0.12, d_), m.at(u1, v - 0.08, d_ + 0.27), m.at(u0, v - 0.08, d_ + 0.27), m.at(u0, v + 0.17, d_ + 0.02), m.at(u1, v + 0.17, d_ + 0.02), m.at(u1, v - 0.03, d_ + 0.29), m.at(u0, v - 0.03, d_ + 0.29)], vary(r, st.rc, 0.12));
            }
          });
        });
        if (!i) {
          P.door(g, S[0], bb / 2, R(15), { w: 0.85, h: 1.9, paint: st.pt, frame: st.tc, arch: false, step: false });
          P.lantern(g, S[0], bb / 2 + 0.72, 1.65, r);
        } else if (i % 2) {
          // Austritt mit Leiter zum Stockwerk darunter
          const m = S[sp > 0 ? 3 : 1],
            o = f.sub(cx - sp * (bb / 2 + 0.42), y, cz);
          holz(g, () => {
            for (let k = 0; k < 6; k++) g.box(o, 0, -0.02, -0.7 + k * 0.27, 0.95, 0.06, 0.25, vary(r, st.wc, 0.15));
            for (const z of [-0.6, 0.6]) balken(g, o, [-sp * 0.4, -0.05, z], [sp * 0.42, -0.85, z], 0.08, 0.08, st.tc);
          });
          for (const z of [-0.8, 0.05, 0.9]) g.tube(o.p(-sp * 0.45, 0, z), o.p(-sp * 0.45, 0.85, z), 0.035, st.wc, 5);
          g.tube(o.p(-sp * 0.45, 0.85, -0.8), o.p(-sp * 0.45, 0.85, 0.9), 0.03, st.wc, 5);
          const l = o.sub(-sp * 0.52, 0, 0, sp > 0 ? -Math.PI / 2 : Math.PI / 2);
          H.leiter(g, l, 0.7, i === 1 ? y : 2.1, r);
          B.haenger(g, o.p(-sp * 0.4, 1.6, 0.9), 0.05, r, 3.4);
          g.tube(o.p(-sp * 0.45, 0.8, 0.9), o.p(-sp * 0.45, 1.65, 0.9), 0.03, st.wc, 5);
        }
      }
      y += hh + 0.02;
    }
    // Stützen gegen den Turm
    for (const s of [-1, 1]) balken(g, f, [cx + s * (w / 2 + 0.55), 0, cz + w * 0.3], [cx + s * w * 0.48, 2.6, cz + w * 0.3], 0.11, 0.11, st.tc);
    if (!klein) {
      H.netzgestell(g, f.sub(-sp * (W * 0.24), 0, z0 + 0.7), r, clamp(W - w - 1.8, 1.2, 2.6));
      H.korb(g, f.sub(-sp * (W / 2 - 0.6), 0, z1 - 1.6), r);
    }
    if (W * D > 44) frei.push([cx - w / 2 - 1, cx + w / 2 + 1, z0, cz + w / 2 + 1], [-sp * W * 0.24 - 1.5, -sp * W * 0.24 + 1.5, z0, z0 + 1.3]);
    tx = klein ? 0 : -sp * (W / 2 - 1);
    tuer = aufgang(g, ctx, f, tx, z1, klein ? 1 : sp, klein ? W / 2 + 0.6 : W - 1.6, r, st);
  } else {
    // eine Hütte mit Veranda; beim Netzhaus hängt an der Seite das große Hebenetz
    const zu = [3, 1].map((s) => (ctx.verbund || []).some((v) => v.s === s)),
      nt = fo === 'netz' && W > 4.2 && !(zu[0] && zu[1]), // Stege auf beiden Seiten lassen dem Netz keinen Platz
      nb = nt ? clamp(W * 0.42, 1.8, 5) : 0, // so breit bleibt es offen
      ws = ctx.wet ? nass(W / 2, 0) - nass(-W / 2, 0) : 0,
      sd = nt ? ws || (zu[0] ? 1 : zu[1] ? -1 : sp) : sp,
      a0 = sd > 0 ? x0 : x0 + nb,
      a1 = sd > 0 ? x1 - nb : x1;
    rand = [a0, a1];
    deck(g, ctx, f, a0, a1, z0, z1, R(10), st, { gel: [1, nt && sd > 0 ? 0 : 1, 1, nt && sd < 0 ? 0 : 1], luecke: [[0, (a0 + a1) / 2 - sd * ((a1 - a0) / 2 - 0.7), z1, 0.95], ...stege(0)] });
    const w = clamp((a1 - a0) * (nt ? 0.8 : 0.66), 1.6, 6.5),
      d = clamp((z1 - z0) * 0.58, 1.5, 4.8),
      cx = (a0 + a1) / 2 + (nt ? -sd * ((a1 - a0 - w) / 2 - 0.12) : sp * ((a1 - a0 - w) / 2 - 0.12)),
      hh = klein ? 2.0 : 2.25,
      A = huette(g, ctx, f.sub(cx, 0, z0 + d / 2 + 0.1), w, d, hh, st, R, 20, { tuer: R(14).p([0.35, 0.5, 0.65]), giebel: R(13).is(nt ? 0.3 : 0.45) });
    top = dh + A.ridge + 1.4;
    rohr(g, A.e, w * 0.27, A.ridge - 0.35, -d * 0.2, r, 1);
    if (!nt) wetterfisch(g, ctx, A.e, 0.1, A.ridge + 0.1, 0, r);
    P.lantern(g, A.front, clamp(A.tu + 0.72, 0.3, w - 0.2), 1.6, r);
    if (!klein && !nt && w > 3) {
      // zweite, kleine Kammer schräg obendrauf
      const q = A.e.sub(-w * 0.24, hh + 0.35, d * 0.12, 0),
        k = huette(g, ctx, q, w * 0.4, d * 0.72, 1.55, st, R, 24, { tuer: null, giebel: true, fen: [1, 1, 1, 1] });
      top = Math.max(top, dh + hh + k.ridge + 1);
    }
    // Vordach über der Veranda
    const vt = Math.min(2.6, z1 - (z0 + d + 0.1)),
      zv = z0 + d + 0.1 + vt; // Vorderkante
    if (W * D > 44) frei.push([cx - w / 2 - 0.6, cx + w / 2 + 0.6, z0, zv + 0.6], [sd > 0 ? a1 - (nt ? 2 : 0.8) : a0, sd > 0 ? a1 : a0 + (nt ? 2 : 0.8), z0, z1]);
    if (vt > 1.1 && w > 2) {
      const u0 = cx - w / 2 + 0.05,
        u1 = cx + w / 2 - 0.05;
      for (const x of [u0, u1]) balken(g, f, [x, 0, zv - 0.3], [x, 1.85, zv - 0.3], 0.1, 0.1, st.tc);
      const q = (u, v) => f.p(lerp(u0 - 0.1, u1 + 0.1, u), lerp(hh + 0.02, 1.86, v) - Math.sin(u * Math.PI) * 0.05, lerp(z0 + d + 0.05, zv - 0.05, v)),
        N = Math.round(w / 0.5),
        art = R(16).i(2),
        c = [r.p(TUCH), WEISS];
      if (art) for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) g.quad(q(i / N, j / 3), q((i + 1) / N, j / 3), q((i + 1) / N, (j + 1) / 3), q(i / N, (j + 1) / 3), c[i % 2], K.cloth);
      else holz(g, () => {
        for (let i = 0; i < N * 2; i++) {
          const a = i / N / 2,
            b = (i + 0.95) / N / 2,
            o = r() * 0.03;
          g.hex8([q(a, 0), q(b, 0), q(b, 1), q(a, 1), ...[q(a, 0), q(b, 0), q(b, 1), q(a, 1)].map((v) => [v[0], v[1] + 0.05 + o, v[2]])], vary(r, st.wc, 0.16));
        }
      });
      fischleine(g, f.p(u0 + 0.15, 1.75, zv - 0.3), f.p(u1 - 0.15, 1.75, zv - 0.3), r);
    }
    if (nt) {
      const m = f.sub(sd > 0 ? a1 - 0.35 : a0 + 0.35, 0, (z0 + z1) / 2 + (z1 - z0) * 0.12, (sd * Math.PI) / 2),
        s = clamp(nb * 0.9, 1.6, 3.6),
        p = m.p(0, 0, nb * 0.6),
        gr = Math.max(ctx.h(p[0], p[2]), WL) - f.y;
      hebenetz(g, ctx, m, nb * 0.62, s, r, st, gr);
      top = Math.max(top, dh + 4);
      if (!nass(sd * (W / 2 - nb / 2), 0)) {
        // an Land taucht das Netz in einen Bottich
        const b = new Frame(p[0], ctx.h(p[0], p[2]), p[2], f.r),
          R_ = Math.min(s * 0.62, 1.5);
        dreh(g, b, [[R_, -0.3], [R_ + 0.05, 0.4], [R_ - 0.08, 0.4], [R_ - 0.1, 0.05]], 14, (i, j) => vary(r, st.wc, 0.1));
        g.arc({ at: (u, v, o) => b.p(u, 0.15 + o, v) }, 0, 0, R_ + 0.02, R_ + 0.07, 0, TAU, 14, 0, 0.06, IRON);
        Z.wasser(g, b, 0.28, R_ - 0.08, r, { N: 14 });
        sperr(g, b.p(0, 0, 0), R_ + 0.1);
      }
    }
    tx = (a0 + a1) / 2 - sd * ((a1 - a0) / 2 - 0.7);
    tuer = aufgang(g, ctx, f, tx, z1, sd, W - 1.5, r, st);
    if (!klein) {
      const x = cx - w * 0.3;
      if (vt > 1) mini.bench(g, f.sub(cx + w * 0.22, 0, z0 + d + 0.45), r), bank(g, ...f.p(cx + w * 0.22, 0.48, z0 + d + 0.45), f.r);
      if (a1 - a0 - w > 0.9) for (let i = 0; i < 2; i++) [H.korb, mini.crate, mini.barrel][(i + r.i(3)) % 3](g, f.sub(nt || sp < 0 ? a1 - 0.45 : a0 + 0.45, 0, z0 + 0.5 + i * 0.8), r);
    }
  }
  g.out.door = tuer;
  // Große Plattformen bekommen weitere Hütten, Netze und Kisten
  if (frei.length) {
    const [a0, a1] = rand,
      zu = [...frei, [tx - 1.2, tx + 1.2, z1 - 1.6, z1]],
      ok = (x, z, a, b) => x - a > a0 + 0.15 && x + a < a1 - 0.15 && z - b > z0 + 0.15 && z + b < z1 - 0.15 && zu.every((q) => x + a < q[0] || x - a > q[1] || z + b < q[2] || z - b > q[3]),
      flaeche_ = (a1 - a0) * (z1 - z0);
    let nh = clamp(Math.floor((flaeche_ - 50) / 45), 0, 5);
    const versuch = (a, b, m, fn, tries = 30) => {
      for (let i = 0; i < tries; i++) {
        const wand = r.i(3),
          x = m && wand ? (wand === 1 ? a0 + a + 0.35 : a1 - a - 0.35) : r.r(a0 + a + 0.2, a1 - a - 0.2),
          z = m && !wand ? z0 + b + 0.35 : r.r(z0 + b + 0.2, z1 - b - 0.2);
        if (!ok(x, z, a, b)) continue;
        zu.push([x - a - 0.5, x + a + 0.5, z - b - 0.5, z + b + 0.9]);
        fn(x, z);
        return;
      }
    };
    for (let i = 0; i < nh; i++) {
      const w = r.r(2.3, 3.6),
        d = r.r(2.1, 3),
        dr = r.r(-0.12, 0.12);
      versuch(w / 2 + 0.2, d / 2 + 0.2, true, (x, z) => {
        const A = huette(g, ctx, f.sub(x, 0, z, dr), w, d, 2.15, st, R, 30 + i, { giebel: r.is(0.5) });
        P.lantern(g, A.front, clamp(A.tu + 0.7, 0.3, w - 0.2), 1.6, r);
        if (i % 2) rohr(g, A.e, w * 0.25, A.ridge - 0.3, -d * 0.2, r, 0.8);
      });
    }
    const kr = [(e) => H.netzgestell(g, e, r, 1.8), (e) => H.korb(g, e, r), (e) => mini.barrel(g, e, r), (e) => mini.crate(g, e, r), (e) => mini.table(g, e, r), (e) => {
      for (const x of [-0.9, 0.9]) balken(g, e, [x, 0, 0], [x, 1.75, 0], 0.08, 0.08, st.tc);
      for (const y of [1.65, 1.1]) fischleine(g, e.p(-0.9, y, 0), e.p(0.9, y, 0), r);
    }];
    for (let i = 0; i < clamp(flaeche_ / 14, 0, 14); i++) versuch(i % 6 === 0 || i % 6 > 3 ? 1 : 0.45, 0.5, false, (x, z) => kr[i % 6](f.sub(x, 0, z, r.r(-0.3, 0.3))));
  }
  // ---------- Drumherum ----------
  if (!klein) {
    // Netze am Geländer, Bojen, Rettungsring
    const m = wallMap(f, rand[1] - 0.2, z0 - 0.02, rand[0] + 0.2, z0 - 0.02, 0),
      l = rand[1] - rand[0] - 0.4;
    if (fo !== 'dorf') H.netWall(g, { at: (u, v, o) => m.at(u, v, o) }, 0.1, Math.min(2.4, l * 0.6), 0.85, 0.9, r);
    for (let i = 0; i < 4; i++) {
      const u = r.r(0.2, l - 0.2);
      g.tube(m.at(u, 0.85, 0.08), m.at(u, 0.5, 0.12), 0.012, SEIL, 3);
      g.sphere(m.at(u, 0.38, 0.14), 0.13, 0.15, 0.13, r.p([hex(0xc8432e), hex(0xe0a030), WEISS, hex(0x35688a)]), 0, 7, 5);
    }
  }
  if (fo !== 'dorf' && !klein) laterne(tx > (rand[0] + rand[1]) / 2 ? rand[0] + 0.25 : rand[1] - 0.25, z1 - 0.2, 0, tx > 0 ? -0.6 : 0.6);
  // Boot: im Wasser vor der Seite, an Land kieloben unter dem Haus
  const bs = tx > 0 ? -1 : 1;
  if (!klein) {
    const p = F.p(bs * (W * 0.24), 0, D / 2 + 0.3);
    if (ctx.h(p[0], p[2]) < WL - 0.35) {
      kahn(g, ctx, p, F.r + Math.PI / 2 + 0.1, r);
      H.seil(g, f.p(bs * W * 0.24, -0.05, z1), [p[0], WL + 0.35, p[2]], 0.15, 0.015, 4);
    } else if (dh > 1) {
      const q = F.p(bs * W * 0.18, 0, -D * 0.1);
      if (ctx.y0 + dh - ctx.h(q[0], q[2]) > 0.95) kahn(g, ctx, q, F.r + 1.45, r);
    }
  }
  // Möwen
  if (R(60).is(0.75)) Z.taube(g, f, rand[0] + 0.1, 0.95, z0 + 0.1, r() * 6, r);
  platz(g, 'stand', [tuer[0], tuer[1], tuer[2]], F.r + 2.6);
  g.out.top = ctx.y0 + top;
  return g;
}
