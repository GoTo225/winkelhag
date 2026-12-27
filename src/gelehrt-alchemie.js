// Alchemistenturm: krumm gestapelte Geschosse aus allem, was gerade da war, Kupferrohre, bunte Dämpfe und Kolben, die immer leuchten
import * as T from './gelehrt-teile.js';
const { P, B, G, Frame, K, M, PAL, IRON, GOLD, TAU, vary, lerp, clamp, hex, wallMap, holz, steinig, bar, mini, KUPFER, PATINA, MESSING, SAEFTE } = T;
export const ALCHEMIE = { schief: 'Schiefer Turm', kessel: 'Kupferkessel', glas: 'Glaskuppel' };
export const DAMPF = { bunt: ['Bunt', SAEFTE], gruen: ['Grün', [SAEFTE[0], SAEFTE[5]]], violett: ['Violett', [SAEFTE[4], hex(0xe070b8)]], gold: ['Gold', [SAEFTE[3], hex(0xf07a2a)]] };
// Eckpunkte eines Vielecks, R bis zur Wand
const ecke = (n, R) => (i) => [(Math.sin(((i - 0.5) / n) * TAU) * R) / Math.cos(Math.PI / n), (Math.cos(((i - 0.5) / n) * TAU) * R) / Math.cos(Math.PI / n)];
// Haut aus Kupferplatten, genietet
function platten(g, m, H, r, c) {
  const n = Math.max(1, Math.round(m.L / 0.75)),
    k = Math.max(2, Math.round(H / 0.62));
  g.hx(m, 0, m.L, 0, H, -0.2, 0, c.map((v) => v * 0.6));
  for (let j = 0; j < k; j++)
    for (let i = 0; i < n; i++) {
      const o = r.is(0.3) ? PATINA : c;
      g.hx(m, (i * m.L) / n + 0.01, ((i + 1) * m.L) / n - 0.01, (j * H) / k + 0.01, ((j + 1) * H) / k - 0.01, 0, 0.035 + r() * 0.025, vary(r, o, 0.14));
      if (!g.leicht) for (const [a, b] of [[0.08, 0.1], [0.92, 0.9]]) g.hx(m, ((i + a) * m.L) / n - 0.025, ((i + a) * m.L) / n + 0.025, ((j + b) * H) / k - 0.025, ((j + b) * H) / k + 0.025, 0, 0.085, GOLD);
    }
}
// Zahnrad als eigene Form, Achse +z
function rad(R, c, n = 12) {
  const g = new G(3),
    b = { at: (u, v, o) => [u, v, o] };
  g.arc(b, 0, 0, R * 0.72, R * 0.9, 0, TAU, 14, -0.05, 0.05, c);
  g.arc(b, 0, 0, 0, R * 0.2, 0, TAU, 8, -0.09, 0.09, GOLD);
  for (let i = 0; i < 5; i++) g.beam(b, 0, 0, Math.cos((i / 5) * TAU) * R * 0.8, Math.sin((i / 5) * TAU) * R * 0.8, R * 0.12, -0.03, 0.03, c);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    g.beam(b, Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86, Math.cos(a) * R * 1.08, Math.sin(a) * R * 1.08, R * 0.2, -0.045, 0.045, c);
  }
  return g;
}
function raeder(g, m, u, v, R, r, ctx) {
  const q = (x, y) => m.at(u + x, v + y, 0.16),
    a = m.at(u, v, 0),
    b = m.at(u, v, 1),
    ry = Math.atan2(b[0] - a[0], b[2] - a[2]),
    R2 = R * 0.62,
    d = (R + R2) * 0.97,
    w = r.r(0.4, 1.1);
  for (const [x, y, S, n, s, c] of [[0, 0, R, 14, 1, KUPFER], [Math.cos(w) * d, Math.sin(w) * d, R2, 9, -14 / 9, MESSING]]) {
    g.tube(m.at(u + x, v + y, 0), m.at(u + x, v + y, 0.24), 0.045, IRON, 6);
    if (ctx.pic) {
      const k = rad(S, c, n);
      for (let i = 0; i < k.P.length; i += 3) [k.P[i], k.P[i + 1], k.P[i + 2]] = m.at(u + x + k.P[i], v + y + k.P[i + 1], 0.16 + k.P[i + 2]);
      g.add(k);
    } else
      T.teil(g, rad(S, c, n), q(x, y), ry, (me, t) => {
        me.rotation.order = 'YXZ';
        me.rotation.z = t * 0.5 * s + (s < 0 ? 0.2 : 0);
      });
  }
}
// Großer Glasballon mit leuchtendem Sud, darin steigen Blasen auf
function ballon(g, f, S, r, c, ctx, fuss = true) {
  if (fuss)
    steinig(g, () => {
      for (let i = 0; i < 7; i++) if (i) g.box(f.sub(Math.sin((i / 7) * TAU) * S * 0.62, 0, Math.cos((i / 7) * TAU) * S * 0.62, (i / 7) * TAU), 0, 0, 0, S * 0.56, S * 0.5, S * 0.34, vary(r, PAL.stone[1], 0.14));
    });
  for (let i = 0; i < (fuss ? 7 : 0); i++) g.leaf(f.p(r.r(-0.3, 0.3) * S, S * 0.28 + r() * 0.1, r.r(-0.1, 0.75) * S), 0.3 * S, [0, 1, 0], [hex(0xffa028), hex(0xff6a12), hex(0xffd45a)][i % 3], K.fire);
  const y = fuss ? S * 1.25 : S * 0.8,
    n0 = g.n;
  g.sphere(f.p(0, y, 0), S * 0.8, S * 0.8, S * 0.8, c.map((v) => v * 0.62), K.fire, 12, 9);
  B.ruhig(g, n0);
  const gl = hex(0xdcebe6);
  g.cyl(f, 0, y + S * 0.7, 0, S * 0.24, S * 0.18, S * 0.7, 9, gl, 0, false);
  g.arc({ at: (u, v, o) => f.p(u, y + o, v) }, 0, 0, S * 0.79, S * 0.86, 0, TAU, 14, -0.045 * S, 0.045 * S, KUPFER);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4 + 0.125) * TAU,
      q = (t) => f.p(Math.sin(a) * Math.cos(t) * S * 0.83, y + Math.sin(t) * S * 0.83, Math.cos(a) * Math.cos(t) * S * 0.83);
    for (let k = 0; k < 4; k++) g.tube(q(-1.1 + k * 0.6), q(-0.5 + k * 0.6), 0.028 * S + 0.012, KUPFER, 4);
  }
  const t = f.p(0, y + S * 1.4, 0);
  g.cyl(f, 0, y + S * 1.32, 0, S * 0.27, S * 0.22, S * 0.12, 9, KUPFER);
  if (!ctx.pic)
    for (let i = 0; i < 3; i++) {
      const b = new G(4),
        a = i * 2.1 + r(),
        z = 0.09 * S + 0.02;
      b.sphere([0, 0, 0], z, z, z, c, K.fire, 6, 4);
      B.ruhig(b, 0);
      const p = f.p(Math.sin(a) * S * 0.74, y, Math.cos(a) * S * 0.74);
      T.teil(g, b, p, 0, (me, T0, dt, v) => {
        const k = (T0 * (0.32 + i * 0.07) + i * 0.37) % 1,
          w = (k - 0.5) * 2.4,
          h = Math.cos(w);
        const e = f.p(Math.sin(a) * S * 0.8 * h, y + Math.sin(w) * S * 0.8, Math.cos(a) * S * 0.8 * h);
        me.position.set(e[0], e[1] + v.y, e[2]);
        me.scale.setScalar(0.6 + 0.7 * k);
      });
    }
  return t;
}
export function alchemie(it, ctx) {
  const { g, R, st, F, y0, lo } = T.anfangRund(it, ctx, 742, ['schiefer', 'ziegel', 'schindel', 'schindel']),
    fo = it.bo || R(2).p(['schief', 'kessel', 'glas']),
    A = it.r,
    n = clamp(it.h || 4, 2, 6),
    r = R(3),
    farbe = (DAMPF[it.df] || DAMPF.bunt)[1],
    saft = () => r.p(farbe),
    out = (g.out.dampf = []),
    // ganzer Turm krumm: erst nach einer Seite, oben wieder zurück
    a0 = R(4)() * TAU,
    lean = R(5).r(0.2, 0.34) * A,
    H1 = 2.35,
    HT = n * H1,
    bogen = (y) => lean * Math.sin(clamp(y / HT, 0, 1.6) * 2.5) * 1.1,
    b2 = (y) => lean * 0.6 * Math.sin(clamp(y / HT, 0, 1.6) * 4.6),
    Q = B.biege(F, (x, y, z) => [x + Math.sin(a0) * bogen(y) + Math.cos(a0) * b2(y), y, z + Math.cos(a0) * bogen(y) - Math.sin(a0) * b2(y)]),
    ms = ['fach', 'holz', 'ziegel', 'kupfer', 'putz', 'fach'];
  // Werkstoffe mischen, damit kein Turm dem anderen gleicht
  const q0 = R(7);
  for (let i = ms.length - 1; i > 0; i--) {
    const j = q0.i(i + 1);
    [ms[i], ms[j]] = [ms[j], ms[i]];
  }
  const G0 = [];
  let y = 0;
  for (let k = 0; k < n; k++) {
    const q = R(10, k),
      e = k === 0 ? 7 : q.p([5, 6, 7, 6]),
      Rk = A * (k === 0 ? 0.76 : clamp(0.7 - k * 0.035 + (k % 2 ? 0.1 : -0.06) + q.r(-0.03, 0.05), 0.42, 0.86)),
      h = H1 * q.r(0.88, 1.1);
    G0.push({ e, R: Rk, h, y, rot: k === 0 ? 0 : q.r(-0.5, 0.5), mat: k === 0 ? R(8).p(['bruch', 'feld']) : ms[(k - 1) % ms.length] });
    y += h;
  }
  const erker = [];
  G0.forEach((s, k) => {
    const q = R(11, k),
      f = Q.sub(0, s.y, 0, s.rot),
      c = ecke(s.e, s.R),
      s2 = { ...st, pc: q.p(PAL.plaster), wc: q.p(PAL.wood), tc: st.tc, sc: k ? q.p(PAL.stone) : st.sc },
      vorn = k ? q.i(s.e) : 0,
      zwei = (vorn + 2 + q.i(s.e - 3)) % s.e;
    for (let i = 0; i < s.e; i++) {
      const m = wallMap(f, ...c(i), ...c(i + 1), 0),
        frei = !ctx.hit(...m.at(m.L / 2, 1.2, 0.7));
      const ausl = k && frei && m.L > 0.95 && (i === vorn || (i === zwei && q.is(0.6))),
        fen = !ausl && frei && !(k === 0 && i === 0) && q.is(k ? 0.6 : 0.5),
        fw = Math.min(0.75, m.L * 0.5);
      T.inWand(g, F.y + s.y + s.h, () => {
        if (s.mat === 'kupfer') platten(g, m, s.h, q, KUPFER);
        else B.wand(g, m, k ? 0 : lo, s.h, [], s2, s.mat, q);
        if (s.mat === 'fach') P.timber(g, m, m.L, s.h, [{ w: m.L, u: m.L / 2, blank: !fen, sill: 0.85 }], st.tc, q, q.i(12));
        if (fen) P.win(g, m, m.L / 2, 0.85, fw, 1.0, q, { kind: q.p(['round', 'arch', 'gothic', 'rect']), frame: s.mat === 'bruch' || s.mat === 'feld' ? st.lt : st.tc, lead: M.raute, mull: 0, sh: s.mat === 'fach' || s.mat === 'holz' || s.mat === 'kupfer' ? 0 : 0.075 });
      });
      // Eckpfosten
      if (k) holz(g, () => g.hx(m, -0.09, 0.1, 0, s.h, -0.1, 0.09, vary(q, s.mat === 'kupfer' ? MESSING : st.tc, 0.1)));
      if (ausl) erker.push([m, k, Math.min(1.15, m.L * 0.74), s2, q]);
      if (k === 0 && i === 0) T.eingang(g, ctx, m, m.L / 2, { ...st, tc: st.tc }, r, { w: Math.min(1, m.L * 0.62), h: 2, y0, licht: m.L > 1.7 ? 1 : 0, porch: 0 });
    }
    // Übergang zum nächsten Geschoss
    const o = G0[k + 1];
    if (o) {
      const f2 = Q.sub(0, s.y + s.h, 0, o.rot);
      holz(g, () => g.cyl(f2, 0, -0.12, 0, Math.max(o.R, s.R * 0.9) * 1.12 + 0.08, Math.max(o.R, s.R * 0.9) * 1.12 + 0.08, 0.16, o.e * 2, vary(q, st.tc, 0.1)));
      if (o.R > s.R - 0.02) {
        const c2 = ecke(o.e, o.R);
        for (let i = 0; i < o.e; i++) {
          const m = wallMap(f2, ...c2(i), ...c2(i + 1), 0);
          for (const u of [0.05, m.L / 2]) bar(g, m.at(u, -0.75, -0.42 - (o.R - s.R)), m.at(u, -0.08, -0.02), 0.13, vary(q, st.tc, 0.12));
        }
      } else {
        // Schürze aus Ziegeln
        const N = o.e * 3;
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < N; i++) {
            const a = ((i + j * 0.5) / N) * TAU,
              b = ((i + 0.94 + j * 0.5) / N) * TAU,
              r0 = s.R + 0.34 - j * 0.24,
              r1 = r0 - 0.34,
              v = -0.16 + j * 0.17;
            g.mk = M.tile;
            g.hex8([f2.p(Math.sin(a) * r0, v - 0.05, Math.cos(a) * r0), f2.p(Math.sin(b) * r0, v - 0.05, Math.cos(b) * r0), f2.p(Math.sin(b) * r1, v + 0.2, Math.cos(b) * r1), f2.p(Math.sin(a) * r1, v + 0.2, Math.cos(a) * r1), f2.p(Math.sin(a) * r0, v + 0.02, Math.cos(a) * r0), f2.p(Math.sin(b) * r0, v + 0.02, Math.cos(b) * r0), f2.p(Math.sin(b) * r1, v + 0.27, Math.cos(b) * r1), f2.p(Math.sin(a) * r1, v + 0.27, Math.cos(a) * r1)], vary(q, st.rc, 0.2));
            g.mk = 0;
          }
      }
    }
  });
  // Erker voller Kolben
  erker.forEach(([m, k, w, s2, q], i) => {
    T.auslage(g, m, m.L / 2, 0.62, w, 1.15, q, { ...s2, pt: st.pt, rk: st.rk, rc: st.rc }, { tief: 0.46, stell: (p, a, b, H) => T.kolben(g, p, H * q.r(0.6, 0.82), q, q.p(farbe), q.i(3), true) });
    if (i < 3) T.licht(g, m.at(m.L / 2, 1.2, 0.6), 3);
  });
  const oben = G0.at(-1),
    Yt = y,
    f = Q.sub(0, Yt, 0, oben.rot),
    Rt = oben.R;
  let top;
  if (fo === 'schief') {
    // hoher krummer Hut, an der Seite ein hängendes Türmchen
    const H = Rt * R(20).r(3, 3.8),
      kn = R(21).r(0.3, 0.5) * A,
      ka = R(22)() * TAU,
      hut = B.biege(f, (x, y, z) => {
        const t = clamp(y / H, 0, 1.1);
        return [x + Math.sin(ka) * kn * t * t, y, z + Math.cos(ka) * kn * t * t];
      });
    P.coneRoof(g, hut, -0.05, Rt + 0.42, H, st.rk, st.rc, r, { fl: 0.24, poly: oben.e });
    // Gaube im Hut
    const m = T.hoeher(wallMap(f, -0.6, Rt * 0.8, 0.6, Rt * 0.8, 0), H * 0.16);
    holz(g, () => g.hx(m, 0.2, 1, -0.3, 0.95, -0.5, 0.05, vary(r, st.wc, 0.1)));
    P.win(g, T.hoeher(m, 0), 0.6, 0.1, 0.5, 0.62, r, { kind: 'arch', frame: st.tc, lead: M.raute, mull: 0 });
    for (const e of [-1, 1]) g.hex8([[0.6, 1.42, -0.75], [0.6 + e * 0.62, 0.8, -0.65], [0.6 + e * 0.62, 0.8, 0.2], [0.6, 1.42, 0.2], [0.6, 1.5, -0.75], [0.6 + e * 0.66, 0.86, -0.65], [0.6 + e * 0.66, 0.86, 0.2], [0.6, 1.5, 0.2]].map(([a, b, c]) => m.at(a, b, c)), vary(r, st.rc, 0.1), 0);
    T.stern(g, { at: (u, v, o) => hut.p(u, H + 0.95 + v, o) }, 0.36, GOLD, 8, 0.03);
    top = Yt + H + 1.4;
    // Türmchen hängt am obersten Geschoss
    const w = R(23)() * TAU,
      tr = clamp(A * 0.26, 0.42, 0.7),
      tf = f.sub(Math.sin(w) * (Rt + tr * 0.35), -oben.h * 0.35, Math.cos(w) * (Rt + tr * 0.35), w),
      tm = T.roundMap(tf, tr, tr, 1);
    g.qk = M.tile;
    g.cyl(tf, 0, -1.1, 0, 0.06, tr + 0.06, 1.1, 10, vary(r, PATINA, 0.08), 0, false);
    g.qk = 0;
    P.boards(g, tm, tm.L, 0, 1.55, [], vary(r, st.wc, 0.1), r);
    for (const a of [0.0001, 0.25, 0.75]) P.win(g, tm, a * tm.L, 0.45, 0.36, 0.7, r, { kind: 'arch', mull: 0, frame: st.tc, lead: M.raute, sh: 0 });
    P.coneRoof(g, tf, 1.5, tr + 0.24, tr * 2.7, st.rk, st.rc, r, { fl: 0.16 });
    // zwei krumme Schlote
    for (let i = 0; i < 2; i++) {
      const b = w + 2 + i * 1.3,
        p = (x, y) => f.p(Math.sin(b) * x, y, Math.cos(b) * x);
      T.rohr(g, [p(Rt * 0.55, 0.3), p(Rt * 0.78, 1.2), p(Rt * 1.25, 1.75), p(Rt * 1.2, 2.8 + i * 0.5)], 0.12, r, i ? KUPFER : IRON);
      const e = p(Rt * 1.2, 2.9 + i * 0.5);
      g.cyl(new Frame(...e), 0, -0.1, 0, 0.16, 0.22, 0.2, 8, GOLD);
      out.push([...e, saft()]);
    }
  } else if (fo === 'kessel') {
    // riesiger Kupferkessel mit Schwanenhals bis hinunter in den Glasballon
    const S = Math.max(Rt * 1.12, 0.95);
    steinig(g, () => {
      for (let i = 0; i < 12; i++) if (i % 4 !== 0) g.box(f.sub(Math.sin((i / 12) * TAU) * Rt * 0.86, 0, Math.cos((i / 12) * TAU) * Rt * 0.86, (i / 12) * TAU), 0, 0, 0, Rt * 0.46, 0.62, 0.3, vary(r, st.bc, 0.14));
    });
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU,
        d = Math.sqrt(r()) * Rt * 0.86;
      g.leaf(f.p(Math.sin(a) * d, 0.12 + r() * 0.3, Math.cos(a) * d), 0.34, [0, 1, 0], [hex(0xffa028), hex(0xff6a12), hex(0xffd45a)][i % 3], K.fire);
    }
    const prof = [[0.62, 0.5], [1.0, 0.95], [1.06, 1.35], [0.94, 1.75], [0.55, 2.1], [0.3, 2.3], [0.26, 2.7], [0.46, 2.95], [0.44, 3.15], [0.16, 3.4]].map(([a, b]) => [a * S, 0.2 + (b - 0.35) * S * 0.92]);
    for (let i = 0; i < prof.length - 1; i++) {
      const [a, ya] = prof[i],
        [b, yb] = prof[i + 1];
      for (let j = 0; j < 14; j++) {
        const p = (t, R2, v) => f.p(Math.sin((t / 14) * TAU) * R2, v, Math.cos((t / 14) * TAU) * R2);
        g.quad(p(j, a, ya), p(j + 1, a, ya), p(j + 1, b, yb), p(j, b, yb), vary(r, r.is(0.12) ? PATINA : KUPFER, 0.13), 0, f.p(0, (ya + yb) / 2 - (b - a) * 0.8, 0));
      }
    }
    for (const i of [2, 5]) g.cyl(f, 0, prof[i][1] - 0.05, 0, prof[i][0] + 0.04, prof[i][0] + 0.04, 0.12, 16, GOLD, 0, false);
    for (let i = 0; i < 12; i++) g.sphere(f.p(Math.sin((i / 12) * TAU) * (prof[2][0] + 0.05), prof[2][1] + 0.01, Math.cos((i / 12) * TAU) * (prof[2][0] + 0.05)), 0.05, 0.05, 0.05, GOLD, 0, 5, 3);
    // Guckloch mit Glut des Suds
    const gz = prof[2][0] - 0.02,
      gy = (prof[2][1] + prof[3][1]) / 2 - 0.05,
      gl = { at: (u, v, o) => Q.p(u, Yt + gy + v, gz + o) },
      n0 = g.n;
    g.arc(gl, 0, 0, 0, S * 0.3, 0, TAU, 12, -0.12, 0.05, saft().map((v) => v * 0.62), K.fire);
    B.ruhig(g, n0);
    g.arc(gl, 0, 0, S * 0.28, S * 0.38, 0, TAU, 12, -0.12, 0.09, GOLD);
    // Schwanenhals und Rohrschlange
    const sg = R(20).is(0.5) ? 1 : -1,
      w0 = sg * 1.15,
      p = (a, R2, v) => Q.p(Math.sin(a) * R2, v, Math.cos(a) * R2),
      Rm = Math.max(...G0.map((s) => s.R)) + 0.62,
      weg = [f.p(0, prof.at(-1)[1] - 0.12, 0), p(w0, S * 0.9, Yt + prof.at(-1)[1] + 0.2), p(w0, S * 1.5, Yt + 1.6 * S), p(w0, Math.max(S * 1.45, Rm), Yt + 0.2)];
    const N = 11,
      ye = 2.6;
    for (let i = 1; i <= N; i++) weg.push(p(w0 + sg * (i / N) * TAU * 1.0, lerp(Rm, A * 0.86, i / N), lerp(Yt, ye, i / N)));
    T.rohr(g, weg, 0.13, r);
    for (let i = 4; i < weg.length; i += 3) g.tube(weg[i], Q.p(0, weg[i][1] - F.y - 0.1, 0), 0.035, IRON, 4);
    const we = w0 + sg * TAU,
      bf = F.sub(Math.sin(we) * A * 0.86, 0, Math.cos(we) * A * 0.86),
      gy2 = ctx.h(bf.x, bf.z),
      bb = ballon(g, new Frame(bf.x, gy2 - 0.03, bf.z, F.r + we), clamp(A * 0.27, 0.42, 0.75), r, saft(), ctx);
    T.rohr(g, [weg.at(-1), [weg.at(-1)[0], Math.max(bb[1] + 0.3, weg.at(-1)[1] - 0.2), weg.at(-1)[2]], bb], 0.11, r);
    T.licht(g, [bf.x, gy2 + 0.6, bf.z], 4);
    // Ventil oben
    const v = f.p(S * 0.3, prof[7][1], 0);
    T.rohr(g, [f.p(S * 0.3, prof[7][1] - 0.1, 0), f.p(S * 0.72, prof[7][1] + 0.1, 0), f.p(S * 0.75, prof[7][1] + 0.7, 0)], 0.08, r, IRON);
    out.push([...f.p(S * 0.75, prof[7][1] + 0.8, 0), saft()], [...f.p(-S * 0.7, 0.7, 0), saft()]);
    g.out.smoke.push(f.p(-S * 0.5, 0.9, -S * 0.5));
    top = Yt + prof.at(-1)[1] + 0.8;
    T.licht(g, v, 4);
  } else {
    // gläserne Kuppel über dem Labor, innen ein leuchtender Ballon
    const S = Rt + 0.12,
      H = S * 1.35,
      nr = 10,
      N = 6,
      pr = (i) => [S * Math.cos((i / N) * 1.5), 0.55 + H * Math.sin((i / N) * (Math.PI / 2))],
      q = (j, i) => {
        const [a, v] = pr(i);
        return f.p(Math.sin((j / nr) * TAU) * a, v, Math.cos((j / nr) * TAU) * a);
      },
      gl = hex(0xa8d4c8);
    holz(g, () => g.cyl(f, 0, -0.1, 0, S + 0.22, S + 0.22, 0.16, 16, st.wc));
    g.cyl(f, 0, 0.06, 0, S + 0.02, S + 0.02, 0.5, 20, vary(r, KUPFER, 0.06), 0, false);
    g.cyl(f, 0, 0.5, 0, S + 0.1, S + 0.1, 0.1, 20, GOLD);
    for (let j = 0; j < nr; j++)
      for (let i = 0; i < N; i++) {
        g.tube(q(j, i), q(j, i + 1), 0.045, KUPFER, 5);
        if (i) g.tube(q(j, i), q(j + 1, i), 0.03, KUPFER, 4);
        if (r.is(0.3)) g.quad(q(j + 0.04, i + 0.03), q(j + 0.96, i + 0.03), q(j + 0.96, i + 0.97), q(j + 0.04, i + 0.97), vary(r, r.is(0.2) ? r.p(farbe) : gl, 0.12), K.glow, f.p(0, 0, 0));
      }
    const yk = 0.55 + H;
    g.cyl(f, 0, yk - 0.05, 0, S * 0.2, S * 0.12, 0.3, 10, KUPFER);
    g.sphere(f.p(0, yk + 0.45, 0), S * 0.16, S * 0.16, S * 0.16, GOLD, 0, 9, 6);
    T.stern(g, { at: (u, v, o) => f.p(u, yk + 1.05 + v, o) }, 0.34, GOLD, 8, 0.03);
    g.cyl(f, 0, yk + 0.5, 0, 0.025, 0.025, 0.4, 5, GOLD);
    top = Yt + yk + 1.5;
    const c = saft(),
      b = ballon(g, f.sub(0, 0.1, 0), S * 0.42, r, c, ctx);
    T.rohr(g, [b, f.p(S * 0.5, b[1] - f.y + 0.25, 0), f.p(S * 0.86, 0.75, 0), f.p(S * 1.12, 0.35, 0), f.p(S * 1.18, -1.1, 0)], 0.07, r);
    out.push([...f.p(S * 1.2, 1.3, 0), saft()], [...f.p(0, yk + 0.2, 0), c]);
    T.rohr(g, [f.p(S * 0.95, 0.3, 0.2), f.p(S * 1.2, 0.35, 0.2), f.p(S * 1.2, 1.25, 0)], 0.075, r, IRON);
    for (let i = 0; i < 6; i++) T.kolben(g, f.p(Math.sin(i * 1.05 + 0.5) * S * 0.72, 0.56, Math.cos(i * 1.05 + 0.5) * S * 0.72), S * 0.3, r, r.p(farbe), i % 3, true);
    for (const a of [0, 2, 4]) T.licht(g, f.p(Math.sin(a) * S, 1, Math.cos(a) * S), 4);
  }
  // Rohre an der Fassade: aus einer Wand hinaus, hoch und in die nächste hinein
  if (n > 2)
    for (let i = 0; i < 3; i++) {
      const q = R(30, i),
        a = 1.3 + i * 1.75 + q.r(-0.3, 0.3),
        k = 1 + (i % (n - 2)),
        y1 = G0[k - 1].y + 1.6,
        y2 = G0[k + 1].y + 0.7,
        Rm = Math.max(G0[k - 1].R, G0[k].R, G0[k + 1].R) * 1.12 + 0.32,
        p = (R2, v, d = 0) => Q.p(Math.sin(a + d) * R2, v, Math.cos(a + d) * R2);
      T.rohr(g, [p(G0[k - 1].R * 0.8, y1), p(Rm, y1), p(Rm, (y1 + y2) / 2 - 0.1), p(Rm, (y1 + y2) / 2 + 0.35, 0.35), p(Rm, y2, 0.35), p(G0[k + 1].R * 0.8, y2, 0.35)], 0.085, q, i === 1 ? PATINA : KUPFER);
      const v = p(Rm + 0.12, (y1 + y2) / 2 - 0.35);
      g.sphere(v, 0.11, 0.11, 0.11, GOLD, 0, 7, 4);
      if (i === 0) {
        // kleiner Auslass, aus dem es faucht
        const e = p(Rm + 0.5, y1 + 0.25);
        T.rohr(g, [p(Rm, y1), p(Rm + 0.42, y1), e], 0.06, q);
        out.push([...e, saft()]);
      }
    }
  // Zahnräder am Erdgeschoss
  const s0 = G0[0],
    c0 = ecke(s0.e, s0.R),
    zi = R(31).p([2, 5]),
    zm = wallMap(Q.sub(0, 0, 0, 0), ...c0(zi), ...c0(zi + 1), 0);
  if (!ctx.hit(...zm.at(zm.L / 2, 1.2, 0.7))) raeder(g, zm, zm.L * 0.36, 1.05, clamp(zm.L * 0.3, 0.3, 0.55), r, ctx);
  // Draußen: Säcke, Fass, Kolbenkiste
  const drum = R(32);
  [[-0.62, 0], [0.75, 1], [2.6, 2]].forEach(([a, w]) => {
    B.stell(g, ctx, F, Math.sin(a) * A * 0.98, Math.cos(a) * A * 0.98, a, (f) => {
      if (w === 0) {
        mini.crate(g, f, drum);
        for (const x of [-0.14, 0.14]) T.kolben(g, f.p(x, 0.52, 0.05), 0.34, drum, drum.p(farbe), drum.i(3), true);
      } else if (w === 1) mini.barrel(g, f, drum);
      else mini.sack(g, f, drum);
    });
  });
  g.out.door = F.p(0, 0, A * 0.76 + 1.2);
  g.out.top = y0 + top;
  return g;
}
