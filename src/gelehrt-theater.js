// Theater: rundes Fachwerkhaus mit offenem Hof, halbrunde Ränge oder eine Wanderbühne. Auf der Bühne rollen gemalte Wellen, ein Schiff schaukelt
import * as T from './gelehrt-teile.js';
import { bunting, courtTree } from './build2.js';
import { kulisse, rampe, vorhang, maske, maskenschild, spieler, gast, BUNT } from './gelehrt-buehne.js';
const { P, B, Frame, K, M, PAL, GOLD, TAU, vary, lerp, clamp, hex, wallMap, rectSides, holz, steinig, bar, mini } = T;
export const THEATER = { rund: 'Rundbau', halb: 'Halbrund', wander: 'Wanderbühne' };
export const VORHANG = { rot: ['Rot', hex(0xa02a2c)], blau: ['Blau', hex(0x2f4f86)], gruen: ['Grün', hex(0x3f6b46)], violett: ['Violett', hex(0x6a3a78)] };
const SAND = hex(0xc4ab7c);
const ecke = (n, R, d = 0.5) => (i) => [(Math.sin(((i - d) / n) * TAU) * R) / Math.cos(Math.PI / n), (Math.cos(((i - d) / n) * TAU) * R) / Math.cos(Math.PI / n)];
const feld = (F, n, R, i) => wallMap(F, ...ecke(n, R)(i), ...ecke(n, R)(i + 1), 0);
// Körper über vier Punkten des Grundrisses
const platte = (g, F, v, y0, y1, c) => g.hex8([...v.map((t) => F.p(t[0], y0, t[1])), ...v.map((t) => F.p(t[0], y1, t[1]))], c);
// Ringförmiges Dach: außen und innen eine Schräge. ks = Felder, die gedeckt werden
function ringdach(g, f, n, Ra, Ri, y, p, st, r, ks) {
  const Rm = (Ra + Ri) / 2,
    yr = y + p * (Ra - Rm);
  for (const i of ks) {
    for (const s of [1, -1]) {
      const R0 = s > 0 ? Ra + 0.35 : Ri - 0.3,
        run = Math.abs(R0 - Rm),
        y0 = yr - p * run,
        [i0, i1] = s > 0 ? [i, i + 1] : [i + 1, i],
        [a, b, c, d] = [ecke(n, R0)(i0), ecke(n, R0)(i1), ecke(n, Rm)(i0), ecke(n, Rm)(i1)],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        L1 = Math.hypot(d[0] - c[0], d[1] - c[1]),
        S = Math.hypot(run, yr - y0),
        ux = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
        nx = [((c[0] + d[0]) / 2 - (a[0] + b[0]) / 2) / run, ((c[1] + d[1]) / 2 - (a[1] + b[1]) / 2) / run],
        h = (yr - y0) / S,
        w = run / S;
      P.tiles(g, { at: (u, v, o) => f.p(a[0] + ux[0] * u + nx[0] * (v * w - o * h), y0 + v * h + o * w, a[1] + ux[1] * u + nx[1] * (v * w - o * h)) }, S, (v) => [((L - L1) / 2) * (v / S), L - ((L - L1) / 2) * (v / S)], st.rk, st.rc, r);
    }
    const c = ecke(n, Rm)(i),
      d = ecke(n, Rm)(i + 1);
    for (let k = 0; k < 3; k++) {
      const q = (t) => f.p(lerp(c[0], d[0], t), yr + 0.03, lerp(c[1], d[1], t));
      bar(g, q(k / 3), q((k + 1) / 3 - 0.015), 0.2, vary(r, st.rk === 'stroh' ? PAL.stroh[2] : st.rc, 0.12), 0.13, 0);
    }
  }
  return yr;
}
const buehnendach = (g, f, L, D, y, p, st, o) => P.gableRoof(g, f, { L, D, y, p, kind: st.rk, col: st.rc, tc: st.tc, winr: 0, ...o });
// ---------- Rundbau ----------
function rundbau(A, it, ctx, R0) {
  const { g, st, F, R } = A,
    r = R(10),
    n = R0 > 4.4 ? 12 : 10,
    e = clamp(it.h || 3, 2, 4),
    HE = 2.35,
    H = e * HE,
    b = clamp(R0 * 0.27, 1.0, 2), // Tiefe des Rings
    Ri = R0 - b,
    bk = n / 2, // Feld 0 vorn ist der Eingang, gegenüber die Bühne
    unten = R(12).p(['stein', 'ziegel', 'putz']);
  for (let i = 0; i < n; i++) {
    const q = R(13, i),
      m = feld(F, n, R0, i),
      dreh = ((i - 0.5) / n) * TAU,
      c = ecke(n, R0)(i);
    for (let k = 0; k < e; k++)
      T.inWand(g, F.y + (k + 1) * HE - 0.02, () =>
        T.wand(g, m, HE, {
          v: k * HE, mat: k ? 'fach' : unten, st, r: R(14, i, k), n: Math.max(1, Math.round(m.L / 1.7 / g.weit)), ctx, ecken: false,
          door: !k && !i ? { u: m.L / 2, w: 1.6 } : null,
          win: (j, u, bw) => (k ? q.is(k === e - 1 ? 0.75 : 0.55) : q.is(0.4)) && { w: Math.min(0.62, bw * 0.45), h: k ? 0.95 : 0.8, v: k ? 0.92 : 1.05, lead: M.raute, mull: 0 },
        }),
      );
    // Eckständer über alle Geschosse
    holz(g, () => {
      g.box(F.sub(c[0], 0, c[1], dreh), 0, HE, 0, 0.24, H - HE, 0.26, vary(q, st.tc, 0.08));
      for (let k = 1; k < e; k++) g.hx(m, -0.05, m.L + 0.05, k * HE - 0.1, k * HE + 0.1, -0.05, 0.13, vary(q, st.tc, 0.08));
    });
    // unten Strebepfeiler
    if (!g.leicht) {
      const c2 = ecke(n, R0 + 0.12)(i),
        f = F.sub(c2[0], 0, c2[1], dreh),
        [v0, v1] = [HE * 0.72, HE * 0.75];
      steinig(g, () => {
        g.box(f, 0, 0, 0, 0.5, v0, 0.42, P.stoneC(q, st.lt, 0.5));
        g.hex8([f.p(-0.25, v0, 0.21), f.p(0.25, v0, 0.21), f.p(0.25, v0, -0.2), f.p(-0.25, v0, -0.2), f.p(-0.25, v1, 0.19), f.p(0.25, v1, 0.19), f.p(0.25, HE, -0.12), f.p(-0.25, HE, -0.12)], P.stoneC(q, st.lt, 0.5));
      });
    }
  }
  // Ränge: Böden, Brüstungen, Pfosten, Gäste
  for (let i = 0; i < n; i++) {
    const q = R(15, i),
      ci = ecke(n, Ri),
      a = ecke(n, R0 - 0.1),
      m = feld(F, n, Ri, i),
      bh = Math.abs(i - bk) < 2,
      f = F.sub(ci(i)[0], 0, ci(i)[1], ((i - 0.5) / n) * TAU);
    holz(g, () => {
      for (let k = 0; k < e; k++) g.box(f, 0, k * HE, 0, 0.15, HE, 0.15, vary(q, k % 2 ? st.pt : st.tc, 0.08));
      g.hx(m, 0, m.L, H - 0.18, H, -0.1, 0.08, st.tc);
      for (let k = 1; k < e; k++) platte(g, F, [ci(i), ci(i + 1), a(i + 1), a(i)], k * HE - 0.14, k * HE, vary(q, st.wc, 0.08));
    });
    // Brüstung und Gäste blicken nach innen
    const mi = wallMap(F, ...ci(i + 1), ...ci(i), 0);
    for (let k = bh ? 2 : 1; k < e; k++) {
      T.gelaender(g, mi, 0.08, m.L - 0.08, k * HE, st, q, 2, 0.8);
      if (!g.leicht && q.is(0.35)) P.drape(g, mi, m.L / 2, k * HE + 0.76, 0.55, 0.85, q.p(BUNT), q, 0.05);
      const z = Math.round(m.L / 0.6);
      if (!g.leicht) for (let j = 0; j < z; j++) if (q.is(0.38 / g.weit ** 2)) gast(g, m.at(((j + 0.5) * m.L) / z, k * HE + 0.12, 0.32), F.r + (i / n) * TAU + Math.PI, q);
    }
    // warme Wand hinter den Rängen
    const m2 = wallMap(F, ...ecke(n, R0 - 0.35)(i + 1), ...ecke(n, R0 - 0.35)(i), 0);
    if (i) g.quad(m2.at(0, 0.02, 0), m2.at(m2.L, 0.02, 0), m2.at(m2.L, H, 0), m2.at(0, H, 0), hex(0x8a6a44), 0, null, 0.4);
    // abends leuchtet jede Loge von hinten
    if (i) for (let k = 1; k < e; k++) for (const [u0, u1] of [[0.12, 0.46], [0.54, 0.88]]) if (q.is(0.7)) g.quad(m2.at(u0 * m2.L, k * HE + 0.5, 0.03), m2.at(u1 * m2.L, k * HE + 0.5, 0.03), m2.at(u1 * m2.L, k * HE + 1.75, 0.03), m2.at(u0 * m2.L, k * HE + 1.75, 0.03), hex(0x9a744a), K.glow, null, 0.3);
    if (!bh && i % 2) B.haenger(g, m.at(m.L / 2, H - 0.2, 0.3), 0.2, q, 3, 0.8);
  }
  T.rundboden(g, F, Ri + 0.1, 0.05, SAND, r);
  const yr = ringdach(g, F, n, R0, Ri, H, R(11).r(0.75, 1), st, r, [...Array(n).keys()]);
  // Bühne im Hof
  const W = clamp(Ri * 1.15, 2.2, 7),
    zt = clamp(Ri * 0.75, 1.3, 4),
    bf = F.sub(0, 1.05, -Ri * 0.93 + zt);
  holz(g, () => {
    g.box(bf, 0, -0.12, -zt / 2, W, 0.14, zt, vary(r, st.wc, 0.06));
    const m = wallMap(bf, -W / 2, 0, W / 2, 0, -1.05),
      k = Math.round(W / 0.24);
    for (let i = 0; i < k; i++) g.hx(m, (i * W) / k + 0.01, ((i + 1) * W) / k - 0.01, 0.02, 0.95, -0.03, 0.03, vary(r, st.wc, 0.16));
    for (const s of [-1, 1]) g.box(bf, s * (W / 2 - 0.05), -1.05, -zt / 2, 0.1, 0.95, zt, vary(r, st.wc, 0.1));
  });
  const yb = HE * 1.55;
  kulisse(g, bf.sub(0, 0, -0.35), W * 0.86, yb - 0.1, zt - 0.5, r, ctx, it.seed);
  rampe(g, bf, W * 0.9, -0.12, r);
  spieler(g, bf.sub(0, 0, -0.5), r, W);
  // Bühnendach auf bunten Säulen, davor der Vorhang
  const m = wallMap(bf, -W / 2, -0.35, W / 2, -0.35, 0),
    rot = vary(r, hex(0xb8483a), 0.05);
  for (const s of [-1, 1]) {
    T.saeule(g, bf, s * (W / 2 - 0.2), 0, -0.35, 0.15, yb, rot, r, 10);
    g.cyl(bf, s * (W / 2 - 0.2), yb * 0.32, -0.35, 0.19, 0.19, 0.1, 10, GOLD, 0, false);
    vorhang(g, m, s < 0 ? 0.35 : W - 0.35, s < 0 ? W * 0.32 : W * 0.68, yb - 0.02, yb - 0.15, -0.12, A.vh, r, 1);
  }
  buehnendach(g, bf.sub(0, 0, -zt / 2 - 0.1, -Math.PI / 2), zt * 0.9, W / 2 - 0.05, yb, 0.7, st, { ov: 0.25, ox: 0.2, mat: 'putz', pc: hex(0x35557a), tc: GOLD, seed: 3 });
  T.stern(g, { at: (u, v, o) => bf.p(u, yb + W * 0.13 + v, 0.02 + o) }, W * 0.09, GOLD, 12, 0.03);
  // Turmhaus über der Bühne, überragt den Ring
  const hw = clamp(W * 0.36, 1, 1.9),
    hf = F.sub(0, 0, -(R0 + Ri) / 2),
    h0 = yr - 0.5,
    h1 = 2.1;
  rectSides(hf, hw, b * 0.5, h0).forEach((ms, s) => T.wand(g, ms, h1, { mat: 'fach', st, r: R(16, s), n: s % 2 ? 1 : 2, win: () => ({ w: 0.55, h: 0.9, v: 0.75, lead: M.raute, mull: 0 }) }));
  const RF = buehnendach(g, hf, 2 * hw, b * 0.5, h0 + h1, 1.25, st, { mat: 'fach', pc: st.pc, style: st.bs, seed: it.seed, ov: 0.35, ox: 0.3 });
  P.banner(g, hf, 0, RF.ridge - 0.1, 0, A.vh, 2.4, 1.5);
  // Fähnchen auf dem Ring und quer über den Hof
  for (let i = 0; i < n; i += 2) {
    const c = ecke(n, (R0 + Ri) / 2)(i);
    if (Math.abs(i - bk) > 1) P.banner(g, F, c[0], yr, c[1], BUNT[(i / 2) % 5], 1.05, 0.55);
  }
  for (const s of [-1, 1]) {
    const c = ecke(n, Ri)(s > 0 ? 1 : 0);
    bunting(g, F.p(s * W * 0.3, h0 + 0.7, -(R0 + Ri) / 2 + b * 0.5), F.p(c[0], H + 0.15, c[1]), r);
  }
  eingang(A, feld(F, n, R0, 0), r, ctx);
  T.licht(g, F.p(0, 2.5, 0), 7);
  // Stehplätze im Hof
  if (Ri > 2.3 && !g.leicht)
    for (let i = 0; i < Math.min(9, (Ri * 2.4) | 0); i++) {
      const a = r.r(-1.3, 1.3),
        d = r.r(0.15, 0.62) * Ri,
        p = F.p(Math.sin(a) * d, 0, Math.cos(a) * d * 0.7 + Ri * 0.2);
      g.cyl(new Frame(...p), 0, 0.03, 0, 0.21, 0.13, 0.85, 7, vary(r, r.p(BUNT), 0.2));
      gast(g, [p[0], p[1] + 0.72, p[2]], F.r + Math.PI + r.r(-0.3, 0.3), r);
    }
  return { top: RF.ridge + 2.6 };
}
// Tor mit Giebelchen und zwei Masken
function eingang(A, m, r, ctx) {
  const { g, st } = A,
    u = m.L / 2,
    w = Math.min(1.5, m.L * 0.6);
  T.eingang(g, ctx, m, u, st, r, { w, h: 2.15, y0: A.y0, hof: true, licht: 0, porch: 0 });
  for (const s of [-1, 1]) if (u > w / 2 + 0.3) P.lantern(g, m, u + s * (w / 2 + 0.3), 1.9, r);
  holz(g, () => {
    g.hq(m, u - w * 0.72, u + w * 0.72, u - 0.05, u + 0.05, 2.62, 2.62 + w * 0.72, 0, 0.3, A.vh);
    for (const s of [-1, 1]) g.beam(m, u + s * w * 0.82, 2.56, u, 2.68 + w * 0.75, 0.13, 0, 0.42, st.tc);
    g.hx(m, u - w * 0.82, u + w * 0.82, 2.5, 2.64, 0, 0.42, st.tc);
  });
  for (const s of [-1, 1]) maske(g, { at: (a, b, o) => m.at(u + s * w * 0.19 + a, 2.92 + b, 0.31 + o) }, w * 0.15, s < 0, s < 0 ? GOLD : T.PAPIER);
}
// ---------- Halbrunde Ränge, freie Bühne davor ----------
function halbrund(A, it, ctx, R0) {
  const { g, st, F, R } = A,
    r = R(10),
    n = 12,
    e = clamp((it.h || 3) - 1, 1, 3),
    HE = 2.35,
    b = clamp(R0 * 0.3, 1.1, 2.1),
    Ri = R0 - b,
    sitz = (j) => 0.55 + j * 0.5,
    reihen = [[2, 3, 4], [8, 9, 10]], // Hufeisen: vorn und hinten offen
    ks = reihen.flat(),
    stufen = Math.max(2, Math.round(b / 0.6)),
    yo = e * HE,
    unten = R(12).p(['ziegel', 'stein', 'putz']);
  for (const i of ks) {
    const q = R(13, i),
      m = feld(F, n, R0, i);
    for (let k = 0; k < e; k++) T.wand(g, m, HE, { v: k * HE, mat: k ? 'fach' : unten, st, r: R(14, i, k), n: Math.max(1, Math.round(m.L / 1.8)), ctx, ecken: false, win: (j, u, bw) => q.is(k ? 0.7 : 0.35) && { w: Math.min(0.62, bw * 0.45), h: 0.95, v: 0.95, lead: M.raute, mull: 0 } });
    // Sitzstufen, zum Hof hin fallend, unten und oben
    for (let j = 0; j < stufen; j++) {
      const [ra, rb] = [lerp(Ri, R0 - 0.12, j / stufen), lerp(Ri, R0 - 0.12, (j + 1) / stufen)],
        v = [ecke(n, ra)(i), ecke(n, ra)(i + 1), ecke(n, rb)(i + 1), ecke(n, rb)(i)],
        mi = feld(F, n, lerp(ra, rb, 0.55), i),
        z = Math.round(mi.L / 0.62);
      for (const y of e > 1 ? [0, yo - HE] : [0]) {
        const yt = y + sitz(j) * (y || e === 1 ? 1 : 0.8);
        holz(g, () => platte(g, F, v, y ? yt - 0.52 : 0, yt, vary(q, st.wc, 0.12)));
        if (!g.leicht && (y || e === 1)) for (let a = 0; a < z; a++) if (q.is(0.34 / g.weit ** 2)) gast(g, mi.at(((a + 0.5) * mi.L) / z, yt - 0.02, 0), F.r + (i / n) * TAU + Math.PI, q);
      }
    }
    const ci = ecke(n, Ri);
    if (e > 1) T.gelaender(g, wallMap(F, ...ci(i + 1), ...ci(i), 0), 0.05, feld(F, n, Ri, i).L - 0.05, yo - HE + sitz(0) - 0.1, st, q, 2, 0.7);
  }
  // Dach auf Pfosten
  const Hd = (e > 1 ? yo - HE : 0) + sitz(stufen - 1) + 1.95;
  for (const g2 of reihen)
    for (const i of [...g2, g2.at(-1) + 1])
      holz(g, () => {
        for (const [q, y] of [[Ri, 0], [R0 - 0.06, HE * e - 0.1]]) {
          if (Hd < y + 0.1) continue;
          const c = ecke(n, q)(i);
          g.box(F.sub(c[0], 0, c[1], ((i - 0.5) / n) * TAU), 0, y, 0, 0.17, Hd - y, 0.17, vary(r, q === Ri ? st.pt : st.tc, 0.06));
        }
      });
  for (const i of ks)
    for (const q of [Ri, R0 - 0.06]) {
      const m = feld(F, n, q, i);
      holz(g, () => {
        g.hx(m, 0, m.L, Hd - 0.18, Hd, -0.08, 0.08, st.tc);
        for (const [a, c] of [[0, 0.35], [1, 0.65]]) g.beam(m, m.L * a, Hd - 0.75, m.L * c, Hd - 0.14, 0.09, -0.04, 0.04, st.tc);
      });
    }
  const yr = ringdach(g, F, n, R0, Ri, Hd, 0.6, st, r, ks);
  for (const i of [3, 9]) {
    const c = ecke(n, (R0 + Ri) / 2, 0)(i);
    P.banner(g, F, c[0], yr, c[1], BUNT[i % 5], 1.3, 0.8);
  }
  T.rundboden(g, F, Ri + 0.05, 0.05, SAND, r);
  // Bühnenhaus hinten: zwei Türmchen, großer Bogen
  const W = clamp(Ri * 1.25, 2.6, 6.6),
    zt = clamp(R0 * 0.55, 1.6, 3.6),
    bf = F.sub(0, 0.95, -R0 + zt + 0.15),
    Hb = clamp(W * 0.72, 2.7, 3.9);
  holz(g, () => {
    g.box(bf, 0, -0.12, -zt / 2 + 0.3, W + 0.4, 0.14, zt + 0.6, vary(r, st.wc, 0.06));
    const m = wallMap(bf, -W / 2 - 0.2, 0.6, W / 2 + 0.2, 0.6, -0.95),
      k = Math.round(W / 0.26);
    for (let i = 0; i < k; i++) g.hx(m, (i * m.L) / k + 0.01, ((i + 1) * m.L) / k - 0.01, 0.02, 0.86, -0.04, 0.03, vary(r, i % 2 ? st.pt : st.wc, 0.1));
    for (let j = 0; j < 4; j++) g.box(bf, W * 0.36, -0.95, 0.72 + (3 - j) * 0.26, 0.9, 0.22 * (j + 1), 0.26, vary(r, st.wc, 0.1));
  });
  kulisse(g, bf.sub(0, 0, -0.25), W * 0.8, Hb * 0.95, zt - 0.8, r, ctx, it.seed);
  rampe(g, bf, W * 0.85, 0.42, r);
  spieler(g, bf.sub(0, 0, 0.1), r, W);
  const tw = clamp(W * 0.17, 0.5, 0.85),
    Ht = Hb + 1.5;
  for (const s of [-1, 1]) {
    const f = bf.sub(s * (W / 2 + tw * 0.55), -0.95, -0.35),
      S = rectSides(f, tw, tw, 0);
    S.forEach((m, k) => T.wand(g, m, Ht + 0.95, { mat: 'fach', st, r: R(17, s, k), n: 1, ecken: false }));
    for (const v of [1.7, 3.6]) P.win(g, S[0], tw, v, 0.5, 0.8, r, { kind: 'arch', mull: 0, frame: st.tc, lead: M.raute, sh: 0 });
    P.coneRoof(g, f, Ht + 0.95, tw * 1.55, tw * 3.2, st.rk, st.rc, r, { poly: 4, fl: 0.16, flag: BUNT[s > 0 ? 1 : 0] });
  }
  // Bogen, Vorhang, Masken
  const m = wallMap(bf, -W / 2, -0.2, W / 2, -0.2, 0),
    bogen = (t) => [W / 2 - Math.cos(t) * W * 0.5, Hb * 0.72 + Math.sin(t) * Hb * 0.26];
  for (let i = 0; i < 9; i++) {
    const [a, c] = bogen((i / 9) * Math.PI),
      [a2, c2] = bogen(((i + 1) / 9) * Math.PI),
      o = Hb + 0.5;
    g.hex8([m.at(a, c, -0.1), m.at(a2, c2, -0.1), m.at(a2, o, -0.1), m.at(a, o, -0.1), m.at(a, c, 0.12), m.at(a2, c2, 0.12), m.at(a2, o, 0.12), m.at(a, o, 0.12)], A.vh.map((v) => v * 0.9));
    g.beam(m, a, c, a2, c2, 0.12, 0.08, 0.17, GOLD);
  }
  for (const s of [-1, 1]) {
    vorhang(g, m, s < 0 ? 0.05 : W - 0.05, s < 0 ? W * 0.3 : W * 0.7, Hb * 0.95, Hb * 0.93, -0.22, A.vh, r, 1);
    maske(g, { at: (a, b2, o) => m.at(W / 2 + s * W * 0.11 + a, Hb + 0.2 + b2, 0.14 + o) }, W * 0.075, s < 0, s < 0 ? GOLD : T.PAPIER);
  }
  holz(g, () => g.hx(m, -0.1, W + 0.1, Hb + 0.46, Hb + 0.62, -0.2, 0.22, st.tc));
  const RF = buehnendach(g, bf.sub(0, 0, -zt / 2 + 0.1), W + 0.1, zt / 2 + 0.05, Hb + 0.6, 0.95, st, { mat: 'fach', pc: st.pc, ov: 0.3, ox: 0, seed: 4 });
  // Rückwand des Bühnenhauses
  const bw = wallMap(bf, W / 2, -zt + 0.2, -W / 2, -zt + 0.2, -0.95);
  T.wand(g, bw, Hb + 1.5, { mat: 'holz', st, r: R(18), n: 2, ecken: false });
  P.door(g, bw, W * 0.3, r, { w: 0.9, h: 1.95, paint: st.pt, frame: st.tc, arch: false });
  for (const s of [-1, 1]) {
    const c = ecke(n, Ri)(s > 0 ? 2 : 11);
    bunting(g, bf.p(s * (W / 2 + tw), Ht * 0.92, 0.3), F.p(c[0], Hd + 0.2, c[1]), r);
  }
  // Torbogen vorn, daneben das Kassenhäuschen
  const z = R0 * 0.93,
    t = wallMap(F, -1.35, z, 1.35, z, 0);
  for (const s of [-1, 1]) holz(g, () => g.box(F, s * 1.05, 0, z, 0.2, 2.4, 0.2, vary(r, st.pt, 0.05)));
  g.arc(t, 1.35, 2.3, 1.0, 1.45, 0.02, Math.PI - 0.02, 9, -0.07, 0.07, A.vh);
  g.arc(t, 1.35, 2.3, 1.4, 1.52, 0.02, Math.PI - 0.02, 9, -0.1, 0.1, GOLD);
  for (const s of [-1, 1]) maske(g, { at: (a, b2, o) => t.at(1.35 + s * 0.26 + a, 3.5 + b2, 0.08 + o) }, 0.2, s < 0, s < 0 ? GOLD : T.PAPIER);
  T.schild(g, t, 2.45, 2.25, r, st, maskenschild(g), { R: 0.32, form: 2 });
  if (R0 > 4) {
    const f = F.sub(-2.1, 0.03, R0 * 0.8, 0.35);
    holz(g, () => {
      for (const s of [-1, 1]) for (const q of [-1, 1]) g.box(f, s * 0.5, 0, q * 0.4, 0.09, 2, 0.09, st.tc);
      g.box(f, 0, 0, 0.4, 1.05, 0.95, 0.06, A.vh);
      g.box(f, 0, 0.95, 0.46, 1.15, 0.06, 0.3, st.wc);
    });
    P.coneRoof(g, f, 1.95, 0.85, 0.9, 'schindel', A.vh, r, { poly: 4, fl: 0.05 });
    B.haenger(g, f.p(0, 2, 0), 0.2, r, 2.5, 0.8);
  }
  T.licht(g, F.p(0, 2, 0), 7);
  return { top: Math.max(RF.ridge + 0.95, Ht + 0.95 + tw * 3.2) + 1.9 };
}
// ---------- Wanderbühne ----------
function wanderbuehne(A, it, ctx, w, d) {
  const { g, st, F, R } = A,
    r = R(10),
    n = clamp(it.h || 2, 1, 4),
    W = clamp(w * 0.62, 3, w > 14 ? 8 : 6.2),
    zt = clamp(d * 0.26, 1.7, 2.8),
    bf = F.sub(0, 1.05, -d / 2 + zt + 0.35),
    Hb = clamp(W * 0.62, 2.4, 3.3),
    vh = A.vh,
    hell = hex(0xf0e6ca);
  // Wagen: Räder, Deichsel, Bretterboden
  holz(g, () => {
    g.box(bf, 0, -0.16, -zt / 2, W, 0.16, zt, vary(r, PAL.wood[0], 0.06));
    for (const z of [0, -zt]) g.box(bf, 0, -0.34, z, W, 0.2, 0.14, vary(r, vh, 0.05));
    for (const x of [-1, 1]) g.box(bf, x * W * 0.32, -0.5, -zt / 2, 0.16, 0.2, zt + 0.1, st.tc);
    bar(g, bf.p(-W / 2, -0.45, -zt / 2), bf.p(-W / 2 - 1.1, -0.9, -zt / 2), 0.11, st.tc);
    for (let j = 0; j < 4; j++) g.box(bf, W * 0.33, -1.05, 0.32 + (3 - j) * 0.27, 0.95, 0.24 * (j + 1), 0.27, vary(r, st.wc, 0.1));
  });
  for (const x of [-1, 1])
    for (const z of [0.12, -zt - 0.12]) {
      const c = bf.p(x * W * 0.32, 0, z);
      mini.wheel(g, new Frame(c[0], F.y + 0.04, c[2], F.r), r, 0.58);
    }
  // Schürze mit Zacken
  const ms = wallMap(bf, -W / 2, 0.09, W / 2, 0.09, 0),
    kz = Math.round(W / 0.42);
  for (let i = 0; i < kz; i++) g.hq(ms, ((i + 0.45) * W) / kz, ((i + 0.55) * W) / kz, (i * W) / kz, ((i + 1) * W) / kz, -0.62, -0.18, -0.01, 0.02, i % 2 ? vh : hell);
  kulisse(g, bf.sub(0, 0, -0.2), W * 0.84, Hb * 0.98, zt - 0.4, r, ctx, it.seed);
  rampe(g, bf, W * 0.8, 0.02, r);
  spieler(g, bf.sub(0, 0, -0.35), r, W);
  // Rahmen aus bemalten Pfosten, darauf ein gestreiftes Zeltdach
  const m = wallMap(bf, -W / 2, -0.08, W / 2, -0.08, 0);
  holz(g, () => {
    for (const x of [-1, 1])
      for (const z of [-0.08, -zt + 0.08]) {
        g.box(bf, x * (W / 2 - 0.09), 0, z, 0.17, Hb, 0.17, vary(r, st.pt, 0.05));
        g.sphere(bf.p(x * (W / 2 - 0.09), Hb + 0.1, z), 0.1, 0.1, 0.1, GOLD, 0, 7, 4);
      }
    g.hx(m, 0, W, Hb - 0.16, Hb, -0.08, 0.08, st.tc);
  });
  const rund = R(20).is(0.4),
    sn = Math.round(W / 0.5) | 1,
    fi = Hb + (rund ? 1.5 : 1.15);
  for (let i = 0; i < sn; i++) {
    const x0 = -W / 2 - 0.2 + (i * (W + 0.4)) / sn,
      x1 = x0 + (W + 0.4) / sn,
      c = i % 2 ? vh : hell;
    for (const s of [1, -1]) {
      for (let k = 0; k < 4; k++) {
        const z = (t) => -zt / 2 + s * (zt / 2 + 0.28) * t,
          y = (t) => fi - (fi - Hb) * (rund ? t ** 1.7 : t) - (rund ? 0 : 0.14 * Math.sin(Math.PI * t)),
          [a, b] = [k / 4, (k + 1) / 4],
          q = [bf.p(x0, y(a), z(a)), bf.p(x1, y(a), z(a)), bf.p(x1, y(b), z(b)), bf.p(x0, y(b), z(b))];
        g.hex8([...q.map((p) => [p[0], p[1] - 0.05, p[2]]), ...q], vary(r, c, 0.05));
      }
      const v = wallMap(bf, x0, -zt / 2 + s * (zt / 2 + 0.29), x1, -zt / 2 + s * (zt / 2 + 0.29), Hb);
      g.hq(v, (x1 - x0) * 0.35, (x1 - x0) * 0.65, 0, x1 - x0, -0.36, 0.03, -0.02, 0.02, c);
    }
  }
  // Giebelwände aus Stoff
  for (const e of [-1, 1]) {
    const x = e * (W / 2 - 0.02),
      q = (a, y, z) => bf.p(x + a * 0.03, y, z);
    g.hex8([q(-1, Hb, 0), q(1, Hb, 0), q(1, Hb, -zt), q(-1, Hb, -zt), q(-1, fi - 0.12, -zt / 2 + 0.1), q(1, fi - 0.12, -zt / 2 + 0.1), q(1, fi - 0.12, -zt / 2 - 0.1), q(-1, fi - 0.12, -zt / 2 - 0.1)], hell);
    vorhang(g, m, e < 0 ? 0.15 : W - 0.15, e < 0 ? W * 0.3 : W * 0.7, Hb - 0.1, Hb - 0.12, -0.16, vh, r, 1);
    vorhang(g, wallMap(bf, e * (W / 2 - 0.09), e > 0 ? -0.1 : -zt + 0.1, e * (W / 2 - 0.09), e > 0 ? -zt + 0.1 : -0.1, 0), 0.1, zt - 0.3, Hb - 0.05, Hb - 0.1, 0, vh, r);
    P.banner(g, bf, e * (W / 2 + 0.1), fi, -zt / 2, BUNT[e > 0 ? 1 : 2], 1.5, 0.85);
  }
  bar(g, bf.p(-W / 2 - 0.25, fi, -zt / 2), bf.p(W / 2 + 0.25, fi, -zt / 2), 0.09, GOLD);
  // Tafel mit Masken
  holz(g, () => g.hq(m, W / 2 - W * 0.24, W / 2 + W * 0.24, W / 2 - W * 0.17, W / 2 + W * 0.17, Hb - 0.05, Hb + 0.75, 0.3, 0.37, vh));
  for (const s of [-1, 1]) {
    maske(g, { at: (a, b, o) => m.at(W / 2 + s * 0.3 + a, Hb + 0.36 + b, 0.4 + o) }, 0.24, s < 0, s < 0 ? GOLD : T.PAPIER);
    g.beam(m, W / 2 + s * W * 0.24, Hb - 0.05, W / 2 + s * W * 0.17, Hb + 0.75, 0.09, 0.28, 0.41, GOLD);
  }
  // Ränge: Bänke, nach hinten höher
  const z0 = -d / 2 + zt + 1.75,
    z1 = d / 2 - 0.3,
    k = Math.max(1, Math.min(2 + n + (d > 14 ? 3 : 0), Math.floor((z1 - z0) / 0.85))),
    tz = (z1 - z0) / k,
    Lb = Math.min(w - 0.8, W * (w > 14 ? 1.45 : 1.15)),
    gang = 0.55,
    L = Lb / 2 - gang;
  for (let i = 0; i < k; i++) {
    const y = i * 0.34;
    for (const s of [-1, 1]) {
      const f = F.sub(s * (gang + L / 2), 0.03, z0 + (i + 0.5) * tz);
      holz(g, () => {
        g.box(f, 0, y + 0.4, -0.05, L, 0.07, 0.34, vary(r, PAL.wood[2], 0.12));
        if (y) g.box(f, 0, y - 0.07, 0, L, 0.08, tz, vary(r, PAL.wood[0], 0.1));
        for (const e of [-1, 0, 1]) {
          const x = e * (L / 2 - 0.12);
          g.box(f, x, 0, -0.05, 0.09, y + 0.4, 0.26, vary(r, st.tc, 0.1));
          if (y > 0.5 && e < 1) bar(g, f.p(x, 0.05, 0.12), f.p(x + L / 2 - 0.12, y - 0.05, 0.12), 0.06, st.tc);
        }
      });
      const c = Math.round(L / 0.55);
      if (!g.leicht) for (let j = 0; j < c; j++) if (r.is(0.42)) gast(g, f.p(-L / 2 + ((j + 0.5) * L) / c, y + 0.45, -0.05), F.r + Math.PI, r);
      if (i === k - 1 && y) T.gelaender(g, wallMap(f, -L / 2, tz / 2, L / 2, tz / 2, 0), 0, L, y - 0.02, st, r, 1, 0.95);
    }
  }
  // Masten mit Wimpeln und Laternen
  const x = Math.min(w / 2 - 0.2, Lb / 2 + 0.25),
    mh = 3.6 + n * 0.3,
    mast = [];
  for (const s of [-1, 1])
    for (const z of [z1 - 0.1, z0 - 0.4]) {
      holz(g, () => g.box(F, s * x, 0, z, 0.13, mh, 0.13, vary(r, st.pt, 0.05)));
      P.banner(g, F, s * x, mh, z, BUNT[mast.length % 5], 0.9, 0.5);
      mast.push(F.p(s * x, mh - 0.15, z));
    }
  for (const [a, b] of [[0, 1], [2, 3], [0, 2], [1, 3]]) bunting(g, mast[a], mast[b], r);
  for (const a of [0, 2]) B.haenger(g, [mast[a][0], mast[a][1] - 0.6, mast[a][2]], 0.25, r, 3.5, 1);
  // großer Platz: Umkleidezelte und Bäume am Rand
  const rand = w / 2 - x;
  if (rand > 2)
    for (const s of [-1, 1]) {
      const cx = s * (x + rand / 2),
        q = clamp(rand * 0.36, 0.8, 1.6);
      for (let i = 0; i < 3; i++) {
        const f = F.sub(cx, 0.03, lerp(-d / 2 + 2, d / 2 - 2, i / 2), i);
        if (i % 2) courtTree(g, f, 3.4, r);
        else {
          for (let k = 0; k < 12; k++) {
            const m = wallMap(f, ...ecke(12, q)(k), ...ecke(12, q)(k + 1), 0);
            if (k) g.hq(m, 0, m.L, 0, m.L, 0, 1.75, -0.03, 0.02, k % 2 ? hell : BUNT[i + (s > 0 ? 1 : 0)]);
          }
          for (let k = 0; k < 12; k++) {
            const [a, b] = [ecke(12, q + 0.2)(k), ecke(12, q + 0.2)(k + 1)];
            g.quad(f.p(a[0], 1.65, a[1]), f.p(b[0], 1.65, b[1]), f.p(0, 1.75 + q * 1.3, 0), f.p(0, 1.75 + q * 1.3, 0), k % 2 ? hell : BUNT[i + (s > 0 ? 1 : 0)], 0, f.p(0, 1, 0), 0.4);
          }
          P.banner(g, f, 0, 1.7 + q * 1.3, 0, BUNT[(i + 2) % 5], 0.8, 0.5);
        }
      }
    }
  // Kiste mit Requisiten
  if (w > 7.5) {
    const f = F.sub(-w / 2 + 0.75, 0.03, -d / 2 + 0.9, 0.5);
    mini.crate(g, f, r);
    mini.barrel(g, f.sub(0.2, 0, 1.0), r);
    maske(g, { at: (a, b, o) => f.p(a, 0.78 + b, 0.1 + o) }, 0.2, true, GOLD);
  }
  return { top: Math.max(fi + 1.05 + 1.65, mh + 1) };
}
export function theater(it, ctx) {
  const A = T.anfang(it, ctx, 753, ['stroh', 'schindel', 'ziegel', 'schiefer']),
    { g, R, st, F, w, d, y0 } = A,
    fo = it.bo || R(2).p(['rund', 'halb', 'wander']),
    r = R(3),
    R0 = Math.min(w, d) / 2 - 0.45,
    X = w / 2 - 0.05,
    Z = d / 2 - 0.05;
  A.vh = (VORHANG[it.vh] || R(4).p(Object.values(VORHANG)))[1];
  g.quad(F.p(-X, 0.025, -Z), F.p(X, 0.025, -Z), F.p(X, 0.025, Z), F.p(-X, 0.025, Z), hex(0xb7a67e), 0, null, 0.5, [0, 1, 0]);
  const o = fo === 'wander' ? wanderbuehne(A, it, ctx, w, d) : (fo === 'halb' ? halbrund : rundbau)(A, it, ctx, R0);
  // Ecken neben dem Rund: Fass, Kisten, Anschlagtafel
  if (fo !== 'wander') {
    mini.barrel(g, F.sub(-w / 2 + 0.65, 0.03, d / 2 - 0.65), r);
    for (const s of [-1, 1]) mini.crate(g, F.sub(s * (w / 2 - 0.65), 0.03, -d / 2 + 0.65, r()), r);
    const e = F.sub(w / 2 - 0.75, 0.03, d / 2 - 0.55, 0.15);
    holz(g, () => {
      for (const s of [-1, 1]) g.box(e, s * 0.45, 0, 0, 0.09, 1.9, 0.09, st.tc);
      g.box(e, 0, 0.8, 0, 1, 0.95, 0.06, st.wc);
    });
    for (const [a, b] of [[-0.22, 1.0], [0.24, 1.12]]) g.box(e, a, b, 0.045, 0.36, 0.5, 0.01, vary(r, T.PAPIER, 0.06));
    maske(g, { at: (a, b, c) => e.p(a - 0.22, 1.3 + b, 0.05 + c * 0.2) }, 0.11, true, A.vh);
  }
  T.treppe(g, ctx, wallMap(F, -w / 2, d / 2, w / 2, d / 2, 0), w / 2, 1.7, y0, st, R(70));
  g.out.door = F.p(0, 0, d / 2 + 0.8);
  g.out.top = y0 + o.top;
  return g;
}
