// Sternwarte: die Kuppel dreht sich nachts, das Fernrohr sucht den Himmel ab. Auf der Terrasse Himmelskugel und Sonnenuhr
import * as T from './gelehrt-teile.js';
const { P, B, G, Frame, K, M, PAL, IRON, GOLD, TAU, vary, lerp, clamp, hex, mixc, wallMap, roundMap, boxMap, holz, steinig, bar, KUPFER, PATINA, MESSING } = T;
export const STERNWARTE = { turm: 'Hoher Turm', kuppel: 'Kuppelhaus', doppel: 'Zwei Türme' };
export const KUPPELTON = { gruen: ['Grünspan', PATINA], kupfer: ['Kupfer', hex(0xb06a42)], blau: ['Nachtblau', hex(0x3a5078)], blei: ['Blei', hex(0x7c8894)] };
// Kuppel mit Spalt, als eigene Form um den Angelpunkt am Boden. Der Spalt zeigt nach +z
function drehkuppel(g, R, c, r) {
  const f = new Frame(),
    n = 26,
    N = 8,
    sp = clamp(R * 0.24, 0.24, 0.62), // halbe Breite des Spalts
    H = R * 1.02,
    rand = MESSING;
  g.cyl(f, 0, 0, 0, R + 0.07, R + 0.07, 0.16, 26, c.map((v) => v * 0.7));
  g.qk = M.tile;
  const pr = [...Array(N + 1)].map((_, i) => [R * Math.cos((i / N) * (Math.PI / 2)), 0.16 + H * Math.sin((i / N) * (Math.PI / 2))]);
  for (let i = 0; i < N; i++) {
    const seg = (a, b, k, o) => {
      const q = (w, [b2, v]) => [Math.sin(w) * b2 * o, 0.16 + (v - 0.16) * o, Math.cos(w) * b2 * o];
      g.quad(q(a, pr[i]), q(b, pr[i]), q(b, pr[i + 1]), q(a, pr[i + 1]), k, 0, [0, -R * 0.4, 0]);
    };
    // Spalt: unten und oben gleich breit, er endet kurz hinter dem Scheitel
    const m = (pr[i][0] + pr[i + 1][0]) / 2,
      w = sp < m * 0.98 ? Math.asin(sp / m) : Math.PI / 2;
    const L = TAU - 2 * w,
      k = Math.max(3, Math.round((n * L) / TAU));
    for (let j = 0; j < k; j++) seg(w + (j * L) / k, w + ((j + 1) * L) / k, vary(r, c, 0.14), 1);
  }
  g.qk = 0;
  // Innenseite: dunkel, nachts warm
  g.sphere([0, 0.1, 0], R * 0.93, H * 0.93, R * 0.93, hex(0x2a2f44), K.glow, 14, 8);
  // Bügel neben dem Spalt und Rippen
  for (const e of [-1, 1]) {
    const q = (t) => {
      const y = Math.sin(t) * H,
        z = Math.cos(t) * R;
      return [e * sp, 0.16 + y * Math.sqrt(1 - (sp / R) ** 2), z * Math.sqrt(1 - (sp / R) ** 2) + 0.03];
    };
    for (let i = 0; i < 9; i++) bar(g, q((i / 9) * 1.72), q(((i + 1) / 9) * 1.72), 0.1, rand, 0.1, 0);
  }
  for (let k = 1; k < 8; k++) {
    const a = (k / 8) * TAU;
    if (Math.sin(a) * R < sp && Math.sin(a) * R > -sp && Math.cos(a) > 0) continue;
    for (let i = 0; i < N; i++) g.tube([Math.sin(a) * (pr[i][0] + 0.02), pr[i][1], Math.cos(a) * (pr[i][0] + 0.02)], [Math.sin(a) * (pr[i + 1][0] + 0.02), pr[i + 1][1] + 0.01, Math.cos(a) * (pr[i + 1][0] + 0.02)], 0.035, c.map((v) => v * 0.7), 4);
  }
  g.cyl(f, 0, H + 0.12, -0.12, 0.14, 0.1, 0.16, 8, rand);
  T.stern(g, { at: (u, v, o) => [u, H + 0.62 + v, -0.12 + o] }, clamp(R * 0.17, 0.2, 0.36), GOLD, 8, 0.025);
  g.cyl(f, 0, H + 0.2, -0.12, 0.025, 0.02, 0.3, 5, rand);
  return { sp, H };
}
// Fernrohr, zeigt nach +z, liegt um seine Achse
function fernrohr(g, L, R, r) {
  const q = (z) => [0, 0, z],
    f = { p: (x, y, z) => [x, z, y] };
  for (const [a, b, d] of [[-0.42, 0.05, 0.62], [0.05, 0.4, 0.8], [0.4, 0.98, 1]]) {
    g.tube(q(a * L), q(b * L), R * d, vary(r, MESSING, 0.06), 10);
    g.tube(q(b * L - 0.06), q(b * L + 0.03), R * d * 1.14, GOLD, 10);
  }
  g.tube(q(-0.5 * L), q(-0.42 * L), R * 0.36, IRON, 8);
  g.tube(q(0.985 * L), q(1.003 * L), R * 0.86, hex(0x9fd4ec), 10);
  g.tube([0, R * 1.2, -0.3 * L], [0, R * 1.2, 0.15 * L], R * 0.2, KUPFER, 6);
  return f;
}
// Alles zusammen auf f, y = Mauerkrone. Ohne Bewegung steht die Kuppel schräg offen
function warte(g, f, y, R, c, r, ctx, seed) {
  const k = new G(3),
    t = new G(4),
    { sp } = drehkuppel(k, R, c, r),
    L = R * 1.42;
  fernrohr(t, L, Math.min(sp * 0.68, 0.34), r);
  const p = f.p(0, y, 0),
    p2 = f.p(0, y + R * 0.42, 0),
    a0 = f.r + r.r(-0.5, 0.5),
    ph = seed % 60;
  if (ctx.pic) {
    // Menübild: fest eingebaut
    const [s, o] = [Math.sin(a0), Math.cos(a0)],
      e = 0.72;
    k.drehe?.();
    fest(g, k, (v) => [p[0] + v[0] * o + v[2] * s, p[1] + v[1], p[2] - v[0] * s + v[2] * o]);
    fest(g, t, (v) => {
      const y1 = v[1] * Math.cos(e) + v[2] * Math.sin(e),
        z1 = -v[1] * Math.sin(e) + v[2] * Math.cos(e);
      return [p2[0] + v[0] * o + z1 * s, p2[1] + y1, p2[2] - v[0] * s + z1 * o];
    });
    return;
  }
  // nachts wandert der Blick, tags steht er
  let w = ph,
    letzt = -1;
  const winkel = (T0, dt) => {
    if (T0 !== letzt) {
      w += Math.min(dt, 0.1) * T.nacht();
      letzt = T0;
    }
    return a0 + 0.9 * Math.sin(w * 0.075) + 1.7 * Math.sin(w * 0.021 + 1);
  };
  T.teil(g, k, p, a0, (me, T0, dt) => (me.rotation.y = winkel(T0, dt)));
  T.teil(g, t, p2, a0, (me, T0, dt) => {
    me.rotation.order = 'YXZ';
    me.rotation.y = winkel(T0, dt);
    me.rotation.x = -0.72 + 0.22 * Math.sin(w * 0.053);
  });
}
// Fügt eine bewegte Form fest ein, d dreht jeden Punkt
function fest(g, q, d) {
  const o = d([0, 0, 0]),
    n0 = g.P.length;
  g.add(q);
  for (let i = n0; i < g.P.length; i += 3) {
    const v = d([g.P[i], g.P[i + 1], g.P[i + 2]]);
    g.P[i] = v[0];
    g.P[i + 1] = v[1];
    g.P[i + 2] = v[2];
  }
  return o;
}
// Himmelskugel auf Säule, dreht sich langsam
function himmelskugel(g, f, S, r, st, ctx, h = 0.75) {
  steinig(g, () => {
    g.cyl(f, 0, 0, 0, S * 0.75, S * 0.7, 0.14, 10, st.lt);
    g.cyl(f, 0, 0.14, 0, S * 0.34, S * 0.26, h - 0.24, 10, vary(r, st.lt, 0.05), 0, false);
    g.cyl(f, 0, h - 0.1, 0, S * 0.3, S * 0.5, 0.12, 10, st.lt);
  });
  const y = h + S * 1.02;
  for (const e of [-1, 1]) g.arc({ at: (u, v, o) => (e > 0 ? f.p(u, y + v, o) : f.p(o, y + v, u)) }, 0, 0, S * 1.12, S * 1.2, Math.PI, TAU, 10, -0.04 * S, 0.04 * S, IRON);
  if (ctx.pic) return T.ringe(g, f, S, y, r);
  const q = new G(9);
  T.ringe(q, new Frame(), S, 0, r);
  T.teil(g, q, f.p(0, y, 0), f.r, (me, t) => (me.rotation.y = t * 0.22));
}
// Sonnenuhr: schräge Scheibe mit Zeiger auf einem Sockel
function sonnenuhr(g, f, r, st) {
  steinig(g, () => {
    g.box(f, 0, 0, 0, 0.62, 0.14, 0.62, st.lt);
    g.box(f, 0, 0.14, 0, 0.36, 0.62, 0.36, vary(r, st.sc, 0.08));
    g.box(f, 0, 0.76, 0, 0.54, 0.1, 0.54, st.lt);
  });
  const q = (u, v, o) => f.p(u, 0.98 + v * 0.42 + o * 0.9, 0.02 - v * 0.9 + o * 0.42);
  g.arc({ at: q }, 0, 0, 0, 0.42, 0, TAU, 16, -0.04, 0.02, T.PAPIER);
  g.arc({ at: q }, 0, 0, 0.37, 0.43, 0, TAU, 16, 0, 0.045, GOLD);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    g.beam({ at: q }, Math.cos(a) * 0.24, Math.sin(a) * 0.24, Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0.03, 0, 0.032, IRON);
  }
  g.hex8([q(-0.015, 0.05, 0.02), q(0.015, 0.05, 0.02), q(0.015, -0.3, 0.02), q(-0.015, -0.3, 0.02), q(-0.015, 0.05, 0.36), q(0.015, 0.05, 0.36), q(0.015, 0, 0.02), q(-0.015, 0, 0.02)], GOLD);
}
// Große Sonnenuhr an der Wand
function wanduhr(g, m, u, v, R, r) {
  const b = { at: (a, c, o) => m.at(u + a, v + c, o + 0.05) };
  g.arc(b, 0, 0, 0, R, 0, TAU, 18, 0, 0.05, T.PAPIER);
  g.arc(b, 0, 0, R * 0.92, R * 1.06, 0, TAU, 18, 0, 0.1, hex(0x35557a));
  T.stern(g, { at: (a, c, o) => b.at(a, c + R * 0.25, o + 0.06) }, R * 0.34, GOLD, 12, 0.03);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    g.beam(b, Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62 + R * 0.1, Math.cos(a) * R * 0.84, Math.sin(a) * R * 0.84 + R * 0.1, 0.045, 0.05, 0.08, IRON);
  }
  g.tube(b.at(0, R * 0.25, 0.05), b.at(0.05, -R * 0.35, R * 0.7), 0.025, IRON, 5);
}
// Runder oder eckiger Mauerkörper mit Fenstern, Bändern und Tür
function trommel(g, f, R0, R1, v0, H, st, r, mat, { fen = [], tuer = 0, y0, ctx, eck = 0 }) {
  if (eck) {
    for (let i = 0; i < eck; i++) {
      const c = (k, q) => [Math.sin(((k - 0.5) / eck) * TAU) * q, Math.cos(((k - 0.5) / eck) * TAU) * q],
        z = Math.cos(Math.PI / eck),
        m = wallMap(f, ...c(i, R0 / z), ...c(i + 1, R0 / z), 0);
      B.wand(g, m, v0, H, [], st, mat, r);
      for (const w of fen) if (Math.abs(w.a * eck - i) < 0.01) P.win(g, m, m.L / 2, w.v, Math.min(w.w, m.L * 0.62), w.h, r, { frame: st.lt, ...w.o });
      if (tuer && i === 0) tuer(m, m.L / 2);
      if (i === 0 && m.L < 1.9) continue; // die Tür braucht den Platz
      if (!g.leicht) P.quoins(g, m, 0, 1, v0, H - 0.1, st.lt, r, { o1: 0.1, h: 0.42 });
      if (!g.leicht) P.quoins(g, m, m.L, -1, v0, H - 0.1, st.lt, r, { o1: 0.1, h: 0.42 });
    }
    return;
  }
  const m = roundMap(f, R0, R1, H),
    op = [];
  if (mat === 'putz') {
    P.stone(g, m, m.L, v0, 0.9, op, st.sc, r, { t: 0.2, row: 0.32, seg: 0.7 });
    P.plaster(g, m, m.L, 0.9, H, op, st.pc, r, 0.55);
    for (let i = 0; i < 16; i++) g.hx(m, (i / 16) * m.L, ((i + 1) / 16) * m.L, 0.86, 1.0, -0.05, 0.1, vary(r, st.lt, 0.07));
  } else P.mauer(g, m, m.L, v0, H, op, mat === 'ziegel' ? st.bc : st.sc, r, { st: { feld: 2, stein: 1, bruch: 0, ziegel: 3 }[mat], t: 0.25, seg: 0.7 });
  for (const w of fen) P.win(g, m, ((w.a + 1) % 1) * m.L, w.v, w.w, w.h, r, { frame: st.lt, ...w.o });
  if (tuer) tuer(m, m.L * 0.0001 + m.L);
}
// Gesims ringsum, k = Kragsteine
function gesims(g, f, R, y, st, r, { h = 0.2, o = 0.2, k = 0, n = 20 } = {}) {
  const m = roundMap(f, R, R, 1);
  for (let i = 0; i < n; i++) g.hx(m, (i / n) * m.L, ((i + 1) / n) * m.L, y, y + h, -0.2, o, vary(r, st.lt, 0.07));
  for (let i = 0; i < k; i++) g.hq(m, ((i + 0.4) / k) * m.L, ((i + 0.6) / k) * m.L, ((i + 0.33) / k) * m.L, ((i + 0.67) / k) * m.L, y - 0.34, y, -0.05, o * 0.85, vary(r, st.lt, 0.1));
}
// Treppe, die sich außen um den Turm windet
function wendel(g, f, rad, H, b, sg, a0, um, st, r, ctx) {
  const n = Math.round(H / (g.leicht ? 0.5 : 0.27)),
    w = b * 0.95,
    P0 = (i, q, y) => {
      const a = (a0 + (i / n) * um) * TAU * sg;
      return f.p(Math.sin(a) * q, y, Math.cos(a) * q);
    };
  let alt;
  for (let i = 0; i < n; i++) {
    const y = ((i + 1) / n) * H,
      q0 = rad(y) - 0.12,
      q1 = rad(y) + w,
      [e, h] = sg > 0 ? [i, i + 1.25] : [i + 1.25, i],
      u = i < 3 ? -0.6 : y - 0.17;
    g.mk = M.stone;
    g.hex8([P0(e, q1, u), P0(h, q1, u), P0(h, q0, i < 3 ? u : y - 0.3), P0(e, q0, i < 3 ? u : y - 0.3), P0(e, q1, y), P0(h, q1, y), P0(h, q0, y), P0(e, q0, y)], P.stoneC(r, st.lt, 0.5));
    if (i % 3 === 0 || i === n - 1) {
      const p = P0(i + 0.5, q1 - 0.07, y),
        t = P0(i + 0.5, q1 - 0.07, y + 0.95);
      bar(g, p, t, 0.075, st.tc, 0.075, 0);
      if (alt) bar(g, alt, t, 0.07, st.tc, 0.07, 0);
      alt = t;
    }
  }
  g.mk = 0;
}
// Umlaufender Balkon: Platte, Kragsteine, Geländer
function umgang(g, f, R, y, b, st, r, art, lam = 1) {
  steinig(g, () => {
    g.cyl(f, 0, y - 0.16, 0, R + b, R + b, 0.16, 20, st.lt);
  });
  gesims(g, f, R, y - 0.4, st, r, { h: 0.26, o: b * 0.6, k: 12, n: 14 });
  const n = 10,
    q = R + b - 0.1;
  for (let i = 0; i < n; i++) {
    const c = (k) => [Math.sin((k / n) * TAU) * q, Math.cos((k / n) * TAU) * q],
      m = wallMap(f, ...c(i), ...c(i + 1), 0);
    T.gelaender(g, m, 0, m.L, y, st, r, art);
    const p = f.p(c(i)[0], y, c(i)[1]),
      e = new Frame(p[0], p[1], p[2], f.r + (i / n) * TAU);
    if (art === 3) steinig(g, () => g.box(e, 0, 0, 0, 0.24, 1.02, 0.24, vary(r, st.lt, 0.06)));
    else holz(g, () => g.box(e, 0, 0, 0, 0.12, 1.05, 0.12, st.tc));
    if (i % 3 === 1 || !lam) g.sphere(e.p(0, 1.13, 0), 0.1, 0.1, 0.1, GOLD, 0, 7, 5);
  }
}
export function sternwarte(it, ctx) {
  const { g, R, st, F, y0, lo } = T.anfangRund(it, ctx, 723, ['schiefer', 'ziegel', 'schindel']),
    fo = it.bo || R(2).p(['turm', 'kuppel', 'doppel']),
    n = clamp(it.h || 3, 1, 5),
    A = it.r,
    r = R(3),
    mat = it.mat || R(4).p(['putz', 'stein', 'putz', 'feld', 'ziegel']),
    c = (KUPPELTON[it.kt] || R(5).p(Object.values(KUPPELTON)))[1],
    art = R(6).p([3, 0, 1, 3]),
    tuer = (g2) => (m, u) => T.eingang(g2, ctx, m, u, st, r, { w: clamp(A * 0.6, 0.72, 1.05), h: A < 1.7 ? 1.85 : 2.1, y0, porch: A < 1.7 ? 0 : R(7).p([0, 3]), licht: A < 1.7 ? 0 : 1 });
  let top;
  const plan = (f, RR, y, s) => {
    gesims(g, f, RR, y - 0.12, st, r, { h: 0.26, o: 0.16, n: 18 });
    warte(g, f, y + 0.14, RR * 0.98, c, R(8, s), ctx, it.seed + s * 17);
    T.licht(g, f.p(0, y + 0.5, 0), 5);
    return y + 0.14 + RR * 1.02 + 1.1;
  };
  const fenster = (R0, H, k, a0 = 0.14, v0 = 1.5, dv = 2.4) => {
    const o = [];
    for (let v = v0, i = 0; v < H - 1.5; v += dv, i++)
      for (let j = 0; j < k; j++) {
        const a = a0 + (j + (i % 2) * 0.5) / k;
        if (v < 4.7 && Math.min(a % 1, 1 - (a % 1)) < 0.12) continue;
        o.push({ a: a % 1, v, w: clamp(R0 * 0.36, 0.45, 0.85), h: 1.15, o: { kind: 'arch', mull: R0 > 1.6 ? 1 : 0, lead: M.raute } });
      }
    return o;
  };
  if (fo === 'turm') {
    // schlanker Turm, oben breiter Umgang, darauf die Kuppel
    const b = clamp(A * 0.26, 0.5, 0.95),
      R0 = A - b * 0.75,
      R1 = R0 * 0.8,
      H = 3.2 + n * 1.9,
      sg = R(11).is(0.5) ? 1 : -1,
      um = clamp(H / (A * 3.1), 0.62, Math.min(1.7, H / 3)), // Umdrehungen der Treppe
      sa = 0.13;
    wendel(g, F, (v) => lerp(R0, R1, v / H), H, b, sg, sa, um, st, r, ctx);
    trommel(g, F, R0, R1, lo, H, st, r, mat, {
      fen: fenster(R0, H, 3).filter((w) => {
        // keine Fenster, wo die Treppe läuft
        const a = sg > 0 ? w.a : 1 - w.a;
        for (let k = 0; k < 3; k++) {
          const y = ((a + k - sa) / um) * H;
          if (y > w.v - 2.2 && y < w.v + w.h + 0.6 && y > -0.5 && y < H) return false;
        }
        return true;
      }),
      tuer: tuer(g), y0, ctx,
    });
    umgang(g, F, R1, H, b, st, r, art);
    const R2 = R1 * 0.93,
      h2 = 1.15,
      m = roundMap(F, R2, R2, 1);
  
    P.plaster(g, m, m.L, H, H + h2, [], st.pc, r, 0.6);
    for (let i = 0; i < 6; i++) P.win(g, m, ((i + 0.5) / 6) * m.L, H + 0.3, Math.min(0.55, R2 * 0.4), 0.55, r, { kind: 'arch', mull: 0, frame: st.lt });
    top = plan(F, R2, H + h2, 0);
    // Bänder am Schaft, große Sonnenuhr über der Tür
    const s = roundMap(F, R0, R1, H);
    for (const v of [H * 0.42, H * 0.72]) for (let i = 0; i < 18; i++) g.hx(s, (i / 18) * s.L, ((i + 1) / 18) * s.L, v, v + 0.13, -0.05, 0.1, vary(r, st.lt, 0.07));
    wanduhr(g, s, 0.0001, 3.55, clamp(R0 * 0.36, 0.42, 0.8), r);
    // Instrumente auf dem Umgang
    if (b > 0.7) himmelskugel(g, F.sub(Math.sin(0.9) * (R1 + b * 0.52), H, Math.cos(0.9) * (R1 + b * 0.52), 0.9), 0.3, r, st, ctx, 0.95);
    B.haenger(g, F.p(0, H - 0.4, R1 + b * 0.75), 0.1, r, 4, 1);
  } else if (fo === 'kuppel') {
    // breites Achteck, flache Terrasse, große Kuppel in der Mitte
    const e = 8,
      H = 2.5 + n * 0.55,
      R0 = A * Math.cos(Math.PI / e),
      Rk = A * 0.62;
    const fen = [];
    for (let i = 1; i < e; i++) fen.push({ a: i / e, v: 0.85, w: 1.25, h: H - 1.45 - 0.35, o: { kind: 'arch', lead: M.blei, mull: 1 } });
    trommel(g, F, R0, R0, lo, H, st, r, mat, { fen, tuer: tuer(g), y0, ctx, eck: e });
    for (let i = 0; i < e; i++) {
      const z = Math.cos(Math.PI / e),
        C = (k, q) => [Math.sin(((k - 0.5) / e) * TAU) * (q / z), Math.cos(((k - 0.5) / e) * TAU) * (q / z)],
        m = wallMap(F, ...C(i, R0), ...C(i + 1, R0), 0),
        m2 = wallMap(F, ...C(i, R0 - 0.05), ...C(i + 1, R0 - 0.05), 0);
      g.hx(m, -0.1, m.L + 0.1, H - 0.05, H + 0.16, -0.4, 0.2, vary(r, st.lt, 0.05));
      T.gelaender(g, m2, 0.14, m2.L - 0.14, H + 0.16, st, r, art === 0 ? 3 : art, 0.82);
      const p = F.p(C(i, R0 - 0.06)[0], H + 0.16, C(i, R0 - 0.06)[1]),
        f = new Frame(p[0], p[1], p[2], F.r + ((i - 0.5) / e) * TAU);
      steinig(g, () => g.box(f, 0, 0, 0, 0.3, 0.94, 0.3, st.lt));
      if (i % 2) g.sphere(f.p(0, 1.12, 0), 0.17, 0.17, 0.17, GOLD, 0, 8, 6);
      else T.stern(g, { at: (u, v, o) => f.p(u, 1.24 + v, o) }, 0.26, GOLD, 8, 0.03);
    }
    T.rundboden(g, F, A * 0.93, H + 0.17, mixc(st.lt, st.sc, 0.3), r);
    const m = roundMap(F, Rk, Rk, 1),
      h2 = 1.1 + Rk * 0.18;
    if (mat === 'putz') P.plaster(g, m, m.L, H + 0.16, H + h2, [], st.pc, r, 0.6);
    else P.mauer(g, m, m.L, H + 0.16, H + h2, [], mat === 'ziegel' ? st.bc : st.sc, r, { st: { feld: 2, stein: 1, ziegel: 3 }[mat], seg: 0.7 });
    for (let i = 0; i < 8; i++) P.win(g, m, ((i + 0.5) / 8) * m.L, H + h2 * 0.58, clamp(Rk * 0.32, 0.4, 0.62), 0, r, { kind: 'round', frame: st.lt });
    top = plan(F, Rk, H + h2, 0);
    const q = (A * 0.93 + Rk) / 2;
    if (A > 2.2) {
      himmelskugel(g, F.sub(Math.sin(0.85) * q, H + 0.17, Math.cos(0.85) * q), clamp(A * 0.13, 0.28, 0.55), r, st, ctx, 0.6);
      sonnenuhr(g, F.sub(Math.sin(-0.8) * q, H + 0.17, Math.cos(-0.8) * q), r, st);
      sextant(g, F.sub(Math.sin(2.5) * q, H + 0.17, Math.cos(2.5) * q, 2.5), r);
    }
    P.banner(g, F, 0, H - 0.25, R0 + 0.12, hex(0x2f4570), 0.5, 0.3);
  } else {
    // zwei Türme, ein hoher mit Kuppel, ein kleiner mit Spitzhut, oben eine Brücke
    const sg = R(9).is(0.5) ? 1 : -1,
      Ra = A * 0.52,
      Rb = A * 0.29,
      fa = F.sub(sg * (A - Ra - 0.1), 0, -A * 0.12),
      fb = F.sub(-sg * (A - Rb - 0.08), 0, A * 0.12),
      H = 3 + n * 1.75,
      Hb = H * 0.92 + 0.6,
      m2 = mat === 'putz' ? 'feld' : 'putz';
    trommel(g, fa, Ra, Ra * 0.88, lo, H, st, r, mat, { fen: fenster(Ra, H, 3, 0.17), tuer: tuer(g), y0, ctx });
    trommel(g, fb, Rb, Rb * 0.92, lo, Hb, st, r, m2, { fen: fenster(Rb * 1.3, Hb, 2, 0.06, 2.4), y0, ctx });
    gesims(g, fa, Ra * 0.88, H, st, r, { h: 0.3, o: 0.26, k: 10, n: 14 });
    const R2 = Ra * 0.95,
      m = roundMap(fa, R2, R2, 1);
    P.plaster(g, m, m.L, H + 0.3, H + 1.3, [], st.pc, r, 0.6);
    for (let i = 0; i < 6; i++) P.win(g, m, (i / 6) * m.L + 0.001, H + 0.8, clamp(R2 * 0.36, 0.36, 0.6), 0, r, { kind: 'round', frame: st.lt });
    top = plan(fa, R2, H + 1.3, 0);
    const rh = Rb * R(10).r(2.6, 3.4);
    gesims(g, fb, Rb * 0.92, Hb - 0.1, st, r, { h: 0.18, o: 0.2, n: 12 });
    P.coneRoof(g, fb, Hb + 0.05, Rb + 0.22, rh, st.rk, st.rc, r, { fl: 0.12 });
    P.vane(g, fb, 0, Hb + rh + 0.35, 0, r);
    top = Math.max(top, Hb + rh + 1.5);
    // Brücke mit Dach
    const yb = H * 0.62,
      a = fa.p(0, yb, 0),
      b = fb.p(0, yb, 0),
      d = T.hyp(b[0] - a[0], b[2] - a[2]),
      u = (d - Ra * 0.9 - Rb) / 2 + 0.25,
      mi = (Ra * 0.9 - Rb) / 2,
      bf = new Frame(lerp(a[0], b[0], 0.5 + mi / d), yb, lerp(a[2], b[2], 0.5 + mi / d), Math.atan2(b[0] - a[0], b[2] - a[2]) - Math.PI / 2),
      bb = Math.min(0.62, Rb * 0.75);
    holz(g, () => {
      g.box(bf, 0, -0.14, 0, 2 * u, 0.16, 2 * bb, st.wc);
      for (const e of [-1, 1]) {
        g.box(bf, 0, -0.32, e * bb * 0.8, 2 * u, 0.2, 0.16, st.tc);
        for (const x of [-1, 0, 1]) g.box(bf, x * (u - 0.1), 0, e * bb, 0.1, 1.95, 0.1, st.tc);
        g.box(bf, 0, 1.87, e * bb, 2 * u + 0.1, 0.12, 0.13, st.tc);
      }
    });
    for (const e of [-1, 1]) T.gelaender(g, wallMap(bf, -u * e, bb * e, u * e, bb * e, 0), 0, 2 * u, 0, st, r, 2, 0.85);
    P.gableRoof(g, bf, { L: 2 * u, D: bb + 0.05, y: 1.97, p: 0.95, ov: 0.2, ox: 0, kind: st.rk, col: st.rc, mat: 'holz', pc: st.wc, tc: st.tc, winr: 0, seed: it.seed, ends: [0, 0] });
    B.haenger(g, bf.p(0, 1.9, 0), 0.2, r, 3, 0.9);
    // Hof zwischen den Türmen
    if (A > 2) {
      const z = F.sub(0, 0, A * 0.66);
      if (ctx.free(...z.p(0, 0, 0).filter((_, i) => i !== 1))) himmelskugel(g, new Frame(z.x, ctx.h(z.x, z.z) - 0.04, z.z, z.r), clamp(A * 0.13, 0.28, 0.5), r, st, ctx, 0.7);
    }
    wanduhr(g, roundMap(fa, Ra, Ra * 0.88, H), 0.0001, 3.4, clamp(Ra * 0.42, 0.4, 0.75), r);
  }
  g.out.door = F.p(0, 0, A + 1.1);
  g.out.top = y0 + top;
  return g;
}
// Sextant: großer Messingbogen auf einem Dreibein
function sextant(g, f, r) {
  holz(g, () => {
    for (let i = 0; i < 3; i++) bar(g, f.p(Math.sin(i * 2.1) * 0.42, 0, Math.cos(i * 2.1) * 0.42), f.p(0, 0.85, 0), 0.07, PAL.timber[1]);
  });
  const b = { at: (u, v, o) => f.p(u, 1.75 + v, o) };
  g.arc(b, 0, 0, 0.72, 0.84, Math.PI * 1.15, Math.PI * 1.85, 10, -0.03, 0.03, MESSING);
  for (const a of [1.15, 1.5, 1.85]) g.beam(b, 0, 0, Math.cos(a * Math.PI) * 0.75, Math.sin(a * Math.PI) * 0.75, 0.05, -0.02, 0.02, MESSING);
  g.tube(f.p(-0.75, 1.5, 0.07), f.p(0.6, 2.05, 0.07), 0.05, GOLD, 7);
}
