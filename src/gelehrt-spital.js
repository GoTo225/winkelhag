// Spital: buntes Rautendach, Laubengänge um den Hof, eigene kleine Kapelle, Brunnen, Kräuter und Leinen auf der Leine
import * as T from './gelehrt-teile.js';
import { herbBed, laundry, courtTree } from './build2.js';
import { mensch } from './zierde-teile.js';
const { P, B, G, Frame, K, M, PAL, IRON, GOLD, TAU, vary, lerp, clamp, hex, wallMap, rectSides, holz, steinig, bar, mini, klotz, loch } = T;
export const SPITAL = { hof: 'Offener Hof', halle: 'Große Halle', winkel: 'Über Eck' };
export const MUSTER = { rauten: 'Rauten', zick: 'Zickzack', bund: 'Streifen', ohne: 'Ohne' };
const GLASUR = [
  [hex(0xc88a2a), hex(0x3f6b3a), hex(0x5a2f22), hex(0x9c3f26)],
  [hex(0xd8c490), hex(0x2f4f6f), hex(0x7a2f28), hex(0x3a3436)],
  [hex(0xd09a3a), hex(0x8f3324), hex(0x33291f), hex(0x4a6a4a)],
];
const WASSER = hex(0x5fa3a8);
// Farbe des Ziegels an einem Ort der Welt. f = Rahmen des Flügels, First entlang x
function dachmuster(f, art, pal, P0) {
  if (art === 'ohne') return null;
  const [hell, a, b, c] = pal,
    fr = (v) => v - Math.floor(v);
  return (w) => {
    const [u, z] = T.local({ x: f.x, z: f.z, rot: f.r }, w[0], w[2]),
      v = Math.abs(z) * 1.55 + 0.4;
    if (art === 'bund') {
      const k = fr(v / 2.7) * 5;
      return k < 1 ? hell : k < 2 ? a : k < 3 ? b : k < 4 ? a : c;
    }
    if (art === 'zick') {
      const k = fr((v + Math.abs(fr(u / P0) - 0.5) * P0) / 2.8) * 4;
      return k < 0.9 ? hell : k < 2 ? a : k < 3 ? b : c;
    }
    const p = (u + v) / P0,
      q = (u - v) / P0,
      [x, y] = [fr(p), fr(q)];
    if (x < 0.17 || y < 0.17) return hell;
    const e = Math.max(Math.abs(x - 0.585), Math.abs(y - 0.585));
    return e < 0.1 ? hell : e < 0.27 ? c : [a, b][(((Math.floor(p) + Math.floor(q)) % 2) + 2) % 2];
  };
}
const deck = (A, f, o) => {
  const { g, st } = A,
    k = g.gross;
  g.nah = dachmuster(f, A.mu, A.pal, clamp((o.D * 2 * 1.5) / 2, 2.8, 4.6));
  g.gross = g.leicht ? k : A.zg;
  const RF = P.gableRoof(g, f, { kind: st.rk, col: st.rc, mat: 'putz', pc: st.pc, tc: st.tc, winr: 0, style: st.bs, seed: A.seed, ov: 0.42, ox: 0.3, ...o });
  g.nah = null;
  g.gross = k;
  return RF;
};
const HE = 2.65;
// Zweigeschossiger Laubengang vor der Wand m, Tiefe b, von u0 bis u1
function laube(A, m, u0, u1, b, n, r) {
  const { g, st } = A,
    L = u1 - u0,
    k = Math.max(1, Math.round(L / (1.75 * A.jo))),
    bw = L / k,
    s = (u, y, o) => {
      const p = m.at(u, y, o);
      return new Frame(p[0], p[1], p[2], A.F.r);
    };
  for (let j = 0; j < n; j++) {
    const y = j * HE,
      art = A.gel;
    if (j)
      holz(g, () => {
        g.hx(m, u0 - 0.05, u1 + 0.05, y - 0.12, y, 0, b + 0.1, vary(r, st.wc, 0.08));
        g.hx(m, u0 - 0.05, u1 + 0.05, y - 0.3, y - 0.1, b - 0.12, b + 0.06, vary(r, st.tc, 0.08));
        for (let i = 0; i <= k * 2; i++) {
          const u = lerp(u0 + 0.08, u1 - 0.08, i / k / 2);
          g.hx(m, u - 0.05, u + 0.05, y - 0.24, y - 0.12, 0, b + 0.2, vary(r, st.tc, 0.1));
        }
      });
    for (let i = 0; i <= k; i++) {
      const u = clamp(u0 + i * bw, u0 + 0.12, u1 - 0.12);
      if (!j) T.saeule(g, s(u, 0, b - 0.03), 0, 0.02, 0, 0.15, HE - 0.3, st.lt, r, 8);
      else holz(g, () => g.hx(m, u - 0.08, u + 0.08, y, y + HE - 0.05, b - 0.11, b + 0.05, vary(r, st.tc, 0.08)));
      // geschwungene Kopfbänder
      holz(g, () => {
        for (const e of [-1, 1]) {
          if (i + e < 0 || i + e > k) continue;
          const q = (t) => m.at(u + e * (0.06 + 0.5 * bw * Math.sin(t)), y + HE - 0.32 - 0.62 * (1 - Math.sin(t) ** 2) ** 0.5 * (1 - t / 1.6) , b - 0.03);
          for (let a = 0; a < 3; a++) bar(g, q(a * 0.42), q((a + 1) * 0.42), 0.1, vary(r, st.tc, 0.08), 0.1, 0);
        }
      });
      if (j && i < k) {
        T.gelaender(g, { at: (a, c, o) => m.at(a, c, o + b - 0.03) }, u0 + i * bw + 0.08, u0 + (i + 1) * bw - 0.08, y, st, r, art, 0.85);
        if (r.is(0.35)) P.flowerBox(g, { at: (a, c, o) => m.at(a, c, o + b) }, u0 + (i + 0.5) * bw, y + 0.85, Math.min(1, bw * 0.6), r);
      }
    }
    if (n > 1 && j === n - 1) holz(g, () => g.hx(m, u0, u1, y + HE - 0.18, y + HE, b - 0.12, b + 0.06, st.tc));
  }
  if (n === 1) holz(g, () => g.hx(m, u0, u1, HE - 0.3, HE, b - 0.14, b + 0.06, st.tc));
  B.haenger(g, m.at(lerp(u0, u1, 0.5), HE - 0.2, b * 0.55), 0.25, r, 3.5);
}
// Flügel: First entlang x, der Hof liegt bei +z. gal = Laubengang unter demselben Dach
function fluegel(A, f, L, D, n, { gal = 0, g0 = 0, g1 = L, zu = [], tuer = null, ends = [1, 1], hip = 0, tief = [0, 0], kr = 0, p = 1.1, dach = true, gable = 0, stumm = 0 }) {
  const { g, st, R, ctx } = A,
    r = R(40, kr),
    H = n * HE,
    S = rectSides(f, L / 2, D / 2, 0),
    fm = wallMap(f, -L / 2, D / 2 - gal, L / 2, D / 2 - gal, 0);
  T.inWand(g, f.y + H, () => {
    for (let j = 0; j < n; j++)
      S.forEach((m0, s) => {
        if (zu[s]) return;
        const m = s || !gal ? m0 : fm;
        T.wand(g, m, HE, {
          v: j * HE, n: Math.max(1, Math.round(m.L / ((s ? 2.35 : 1.95) * A.jo))), mat: j ? A.oben : A.unten, st, r: R(41, kr, s, j), ctx, ecken: !(gal && !s),
          door: !j && tuer !== null && !s ? { u: tuer, w: 1.05 } : null,
          win: (i, u, bw) => {
            if (s === (stumm > 0 ? 1 : 3) && stumm) return null; // hier steht die Kapelle
            if (!s && gal && (u < g0 + 0.3 || u > g1 - 0.3)) return null;
            if (s === 3 && u > m0.L - tief[0]) return null;
            if (s === 1 && u < tief[1]) return null;
            const pf = j && n > 1;
            return { kind: !s && !j && A.jo < 1.3 ? 'arch' : 'rect', sh: j && A.jo > 1.3 ? 0 : 0.075, w: Math.min(0.78, bw * 0.5), h: 1.15, v: 0.9, lead: A.blei, paint: !gal && !j && A.lad ? st.pt : null, box: !gal && pf && r.is(0.4) };
          },
        });
      });
  });
  if (tuer !== null) T.eingang(g, ctx, fm, tuer, st, r, { hof: true, licht: 1 });
  if (gal) laube(A, fm, g0, g1, gal, n, R(42, kr));
  if (!dach) return { ridge: H };
  return deck(A, f, { L, D: D / 2, y: H, p, ends, hip, gable });
}
// Kleine Kapelle, der Giebel zeigt nach +z
function kapelle(A, f, w, l, H, { seite = 0, p = 1.55 } = {}) {
  const { g, st, R, ctx } = A,
    r = R(50),
    S = rectSides(f, w / 2, l / 2, 0),
    sto = { ...st, pc: st.pc };
  S.forEach((m, s) => {
    if (s === 2) return;
    const n = s ? Math.max(1, Math.round(m.L / 1.9)) : 1,
      ks = [];
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) * m.L) / n;
      if ((s && s === seite) || ctx.hit(...m.at(u, 1.5, 0.7))) continue;
      ks.push(s ? loch(u, 1.05, Math.min(0.75, (m.L / n) * 0.5), H - 1.75, 0.42) : loch(u, 1.15, Math.min(1.5, w * 0.42), H - 1.5, 0.42));
    }
    B.wand(g, m, 0, H, ks, sto, 'stein', r);
    for (const k of ks) P.win(g, m, k.u, k.v, k.w, k.h, r, { kind: 'gothic', frame: st.lt, deep: 0.14, mull: k.w > 0.9 ? 1 : 0, lead: M.raute });
    for (const u of s ? [0.22, m.L - 0.22] : [0.22, w - 0.22]) P.pier(g, m, u, 0.42, H * 0.86, st.lt, r, 0.4, -0.02);
    g.hx(m, -0.06, m.L + 0.06, H - 0.12, H + 0.05, -0.1, 0.14, st.lt);
  });
  const RF = deck(A, f.sub(0, 0, 0, Math.PI / 2), { L: l, D: w / 2, y: H, p, mat: 'stein', pc: st.sc, gable: 1, ox: 0.04, ends: [0, 1], X: { st: 1, bc: st.bc, sc: st.lt, jk: 0, band: 0 } });
  P.win(g, { ...S[0], at: (u, v, o) => S[0].at(u, v, o + 0.03) }, w / 2, H + w * 0.3, clamp(w * 0.2, 0.42, 0.8), 0, r, { kind: 'round', frame: st.lt });
  const k = clamp(w * 0.24, 0.7, 1.15),
    e = f.p(0, RF.ridge - 0.15, l * 0.12);
  return RF.ridge + B.reiter(g, new Frame(e[0], e[1], e[2], f.r), k, { ...st, rk: 'schiefer', rc: T.PATINA }, r, R(51).p([1, 2])) - 0.1;
}
// Brunnen: achteckiges Becken, Säule mit Speier, Wasser
function brunnen(g, f, S, r, st) {
  const e = 8,
    c = (i, q) => [Math.sin((i / e) * TAU) * q, Math.cos((i / e) * TAU) * q];
  steinig(g, () => {
    g.cyl(f, 0, 0, 0, S * 1.3, S * 1.25, 0.12, 8, vary(r, st.lt, 0.05));
    for (let i = 0; i < e; i++) {
      const m = wallMap(f, ...c(i, S), ...c(i + 1, S), 0.1);
      g.hx(m, 0, m.L, 0, 0.55, -0.16, 0, P.stoneC(r, st.sc, 0.5));
      g.hx(m, -0.04, m.L + 0.04, 0.55, 0.67, -0.2, 0.07, vary(r, st.lt, 0.06));
      if (!g.leicht) g.hx(m, m.L * 0.25, m.L * 0.75, 0.14, 0.42, 0, 0.04, vary(r, st.lt, 0.06));
    }
    g.cyl(f, 0, 0.1, 0, 0.24 * S, 0.17 * S, 1.35, 8, st.lt);
    g.cyl(f, 0, 1.42, 0, 0.17 * S, 0.42 * S, 0.16, 8, st.lt);
    g.cyl(f, 0, 1.58, 0, 0.42 * S, 0.42 * S, 0.07, 8, vary(r, st.lt, 0.06));
  });
  g.cyl(f, 0, 0.12, 0, S * 0.92, S * 0.92, 0.42, 8, WASSER);
  // Pelikan statt Heiliger: Zeichen des Hauses
  const p = (x, y, z) => f.p(x * S, 1.65 + y * S, z * S);
  g.sphere(p(0, 0.3, 0), 0.2 * S, 0.24 * S, 0.3 * S, GOLD, 0, 8, 6);
  g.tube(p(0, 0.42, 0.2), p(0, 0.72, 0.26), 0.07 * S, GOLD, 6);
  g.sphere(p(0, 0.76, 0.27), 0.1 * S, 0.1 * S, 0.12 * S, GOLD, 0, 7, 5);
  g.tube(p(0, 0.74, 0.35), p(0, 0.5, 0.42), 0.035 * S, GOLD, 4);
  for (const q of [-1, 1]) g.hex8([p(q * 0.16, 0.2, -0.2), p(q * 0.2, 0.2, 0.15), p(q * 0.55, 0.62, 0.05), p(q * 0.5, 0.62, -0.3), p(q * 0.16, 0.26, -0.2), p(q * 0.2, 0.26, 0.15), p(q * 0.55, 0.67, 0.05), p(q * 0.5, 0.67, -0.3)], GOLD);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4 + 0.125) * TAU,
      d = (t) => f.p(Math.sin(a) * S * (0.4 + 0.34 * t), 1.55 - 0.98 * t * t, Math.cos(a) * S * (0.4 + 0.34 * t));
    g.sphere(d(0), 0.055, 0.055, 0.055, IRON, 0, 5, 3);
    for (let k = 0; k < 4; k++) g.tube(d(k / 4), d((k + 1) / 4), 0.028, hex(0xbfe4ea), 4);
  }
}
// Bett auf Rollen mit Kissen und Decke, steht in der Sonne
function bett(g, f, r) {
  holz(g, () => {
    g.box(f, 0, 0.28, 0, 0.9, 0.12, 1.9, PAL.wood[1]);
    g.box(f, 0, 0.1, -0.95, 0.95, 0.95, 0.08, vary(r, PAL.wood[0], 0.1));
    g.box(f, 0, 0.1, 0.95, 0.95, 0.6, 0.08, vary(r, PAL.wood[0], 0.1));
  });
  g.box(f, 0, 0.4, 0, 0.84, 0.16, 1.82, T.LEINEN);
  g.box(f, 0, 0.55, -0.66, 0.66, 0.13, 0.36, hex(0xf8f4ea));
  const c = r.p([hex(0x9a3a34), hex(0x3a6a86), hex(0x5f8048)]);
  g.box(f, 0, 0.55, 0.25, 0.9, 0.07, 1.25, c);
  g.box(f, 0, 0.56, -0.32, 0.9, 0.09, 0.18, hex(0xf8f4ea));
  for (let i = 0; i < 3; i++) g.box(f, 0, 0.6, -0.05 + i * 0.36, 0.905, 0.03, 0.08, T.LEINEN);
}
// Waschkessel über dem Feuer, Zuber und Rührholz
function waschplatz(g, f, r, st, ctx) {
  steinig(g, () => {
    for (let i = 0; i < 8; i++) if (i) g.box(f.sub(Math.sin((i / 8) * TAU) * 0.46, 0, Math.cos((i / 8) * TAU) * 0.46, (i / 8) * TAU), 0, 0, 0, 0.36, 0.42, 0.18, P.stoneC(r, st.sc, 0.6));
  });
  for (let i = 0; i < 8; i++) g.leaf(f.p(r.r(-0.2, 0.2), 0.1 + r() * 0.2, r.r(-0.1, 0.45)), 0.22, [0, 1, 0], [hex(0xffa028), hex(0xff6a12), hex(0xffd45a)][i % 3], K.fire);
  g.cyl(f, 0, 0.36, 0, 0.36, 0.5, 0.42, 11, T.KUPFER, 0, false);
  g.cyl(f, 0, 0.7, 0, 0.47, 0.47, 0.03, 11, hex(0xe8f0f0));
  for (let i = 0; i < 9; i++) g.sphere(f.p(r.r(-0.3, 0.3), 0.74, r.r(-0.3, 0.3)), 0.09, 0.06, 0.09, hex(0xf6fafa), 0, 5, 3);
  g.out.smoke.push(f.p(0, 0.95, 0));
  T.licht(g, f.p(0, 0.3, 0.4), 2.5);
  if (ctx.pic) return;
  // das Rührholz kreist von allein
  const q = new G(6);
  q.mk = M.wood;
  q.tube([0, 0, 0], [0.12, 1.15, 0], 0.035, PAL.wood[2], 5);
  const p = f.p(0, 0.72, 0);
  T.teil(g, q, p, 0, (me, t, dt, v) => {
    me.position.set(p[0] + 0.24 * Math.sin(t * 1.3), p[1] + v.y, p[2] + 0.24 * Math.cos(t * 1.3));
    me.rotation.y = t * 1.3 + 2;
  });
}
// Schild mit Kreuz und Stab
const zeichen = (g) => (b, F, R) => {
  g.hx(b, -R * 0.14, R * 0.14, -R * 0.55, R * 0.62, -0.055, 0.055, hex(0xf4efe2));
  g.hx(b, -R * 0.5, R * 0.5, -R * 0.02, R * 0.26, -0.056, 0.056, hex(0xf4efe2));
};
// Torbogen in der Hofmauer
function tor(A, m, u, r) {
  const { g, st } = A,
    w = 1.5,
    h = 2.5;
  const AB = P.mkArch(w, 0, 0.1),
    m2 = { L: w + 1.1, at: (a, b, o) => m.at(u - w / 2 - 0.55 + a, b, o) };
  P.masonry(g, m2, w + 1.1, 0, h + 0.55, st.sc, r, { t: 0.42, both: true, row: 0.36, op: [{ u: (w + 1.1) / 2, v: 0, w, h: h - 0.4, half: (v) => (v < h - 0.45 - AB.rise ? w / 2 : AB.half(v - (h - 0.45 - AB.rise))) }] });
  AB.ring(g, m2, (w + 1.1) / 2, h - 0.45 - AB.rise, 0.2, -0.46, 0.12, () => P.stoneC(r, st.lt, 0.4));
  const a = m2.at(m2.L / 2, 0, -0.21),
    f = new Frame(a[0], a[1], a[2], A.F.r);
  P.gableRoof(g, f, { L: w + 1.2, D: 0.42, y: h + 0.55, p: 1, ov: 0.22, ox: 0.2, kind: st.rk, col: st.rc, mat: 'putz', pc: st.pc, tc: st.tc, winr: 0, seed: 5 });
  T.schild(g, m2, m2.L - 0.2, h + 0.35, r, { ...st, pt: hex(0x9c2f2a) }, zeichen(g), { R: 0.3, form: 1, l: 0.7 });
  P.lantern(g, m2, 0.24, 1.7, r);
}
function mauer(A, m, u0, u1, r, H = 1.05) {
  const { g, st } = A;
  if (u1 - u0 < 0.3) return;
  const q = { L: u1 - u0, at: (a, b, o) => m.at(u0 + a, b, o) };
  P.masonry(g, q, q.L, 0, H, st.sc, r, { t: 0.3, both: true, row: 0.34 });
  steinig(g, () => {
    const n = Math.max(1, Math.round(q.L / 0.9));
    for (let i = 0; i < n; i++) g.hx(q, (i * q.L) / n, ((i + 1) * q.L) / n - 0.012, H, H + 0.12, -0.42, 0.1, vary(r, st.lt, 0.08));
  });
}
// Leute: Pflegerin und jemand mit Krücke
function leute(g, f, r, k) {
  if (g.leicht) return;
  if (k) {
    mensch(g, f, 1, hex(0x6a7f9a), r, { kopf: 'haube', re: [0.2, 1.0, 0.26], li: [-0.2, 1.0, 0.26] });
    g.box(f, 0, 1.0, 0.32, 0.42, 0.03, 0.28, PAL.wood[2]);
    g.cyl(f, -0.08, 1.03, 0.32, 0.05, 0.06, 0.1, 6, T.LEINEN);
    T.kolben(g, f.p(0.1, 1.03, 0.32), 0.2, r);
  } else {
    mensch(g, f, 1, hex(0x7a6a50), r, { kopf: 'bart', kl: 'rock', re: [0.32, 0.95, 0.1] });
    holz(g, () => {
      bar(g, f.p(0.34, 0, 0.12), f.p(0.3, 1.3, 0.02), 0.05, PAL.wood[2]);
      bar(g, f.p(0.16, 1.3, 0.02), f.p(0.44, 1.3, 0.02), 0.06, PAL.wood[2]);
    });
  }
}
function hof(A, w, d, n) {
  const { g, st, F, R, ctx } = A,
    r = R(60),
    sg = R(61).is(0.5) ? 1 : -1,
    b = clamp(Math.min(w, d) * 0.1, 0.8, 1.25),
    D = clamp(d * 0.36, 2.8, 5), // hinterer Flügel samt Laube
    s = clamp(w * 0.29, 2.4, 4.6), // seitliche Flügel samt Laube
    zb = -d / 2 + 0.25 + D / 2,
    vorn = d / 2 - 0.35,
    lk = d > 9.5 && w > 9.5 ? clamp(d * 0.3, 2.8, 4.6) : 0,
    W = w - 0.5;
  const RF = fluegel(A, F.sub(0, 0, zb), W, D, n, { gal: b, g0: s - b, g1: W - s + b, tuer: W / 2, kr: 1, tief: [0, 0], p: 1.12 });
  let top = RF.ridge;
  for (const e of [-1, 1]) {
    const kap = e === sg ? lk : 0,
      z0 = zb + D / 2 - b,
      z1 = vorn - kap,
      L = z1 - z0;
    // First entlang z, die Hofseite zeigt nach innen
    const f = F.sub(e * (W / 2 - s / 2), 0, (z0 + z1) / 2, e > 0 ? -Math.PI / 2 : Math.PI / 2);
    if (L > 1) {
      fluegel(A, f, L, s, n, { gal: b, g1: L, zu: e > 0 ? [0, 0, 0, 1] : [0, 1, 0, 0], stumm: kap ? e : 0, kr: e > 0 ? 2 : 3, dach: false });
      // das Dach läuft bis unter den hinteren First
      const z2 = zb,
        L2 = z1 - z2;
      deck(A, F.sub(e * (W / 2 - s / 2), 0, (z1 + z2) / 2, Math.PI / 2), { L: L2, D: s / 2, y: n * HE, p: 1.12, ends: [0, 1], hip: kap ? 0 : [0, 0.5] });
    }
    if (kap) top = Math.max(top, kapelle(A, F.sub(e * (W / 2 - s / 2), 0, vorn - kap / 2), s * 0.76, kap, Math.max(3.3, n * HE - 0.7), {}));
  }
  // Hof
  const xi = W / 2 - s,
    zi = zb + D / 2,
    zm = (zi + vorn) / 2;
  T.platten(g, F, -xi - b, xi + b, zi - b, d / 2 - 0.05, st, r, 0.75);
  brunnen(g, F.sub(0, 0.04, zm), clamp(Math.min(xi * 0.42, (vorn - zi) * 0.2), 0.5, 1.15), r, st);
  const m = wallMap(F, -xi, vorn, xi, vorn, 0);
  if (xi > 1.35) {
    mauer(A, m, 0, xi - 1.3, r);
    mauer(A, m, xi + 1.3, 2 * xi, r);
    tor(A, m, xi, r);
  }
  if (xi > 1.9) {
    laundry(g, F.p(-xi + 0.15, 2.15, zm - 0.6), F.p(-0.4, 2.15, zi + 0.35), r);
    holz(g, () => bar(g, F.p(-0.4, 0, zi + 0.35), F.p(-0.4, 2.25, zi + 0.35), 0.09, st.tc));
    bett(g, F.sub(xi * 0.62, 0.05, zi + 0.6, 0.5), r);
    leute(g, F.sub(xi * 0.62 - 0.85, 0.05, zi + 0.9, 0.8), r, 1);
    waschplatz(g, F.sub(-xi * 0.66, 0.05, vorn - 0.95, 2.5), r, st, ctx);
    leute(g, F.sub(xi * 0.5, 0.05, vorn - 0.9, -0.5), r, 0);
  }
  // großer Hof: Bäume und Beete
  if (xi > 3.6 && vorn - zi > 5) for (const e of [-1, 1]) {
    courtTree(g, F.sub(e * xi * 0.55, 0.03, zm + (vorn - zi) * 0.2), 3.4, r);
    if (!g.leicht) herbBed(g, F.sub(e * xi * 0.6, 0.05, zm - (vorn - zi) * 0.14), 1.7, 1.3, r, st);
  }
  return { top, tx: 0 };
}
function halle(A, w, d, n0) {
  const { g, st, F, R, ctx } = A,
    r = R(60),
    sg = R(61).is(0.5) ? 1 : -1,
    b = clamp(d * 0.13, 0.9, 1.5),
    n = Math.max(1, n0 - 1),
    lk = w > 9 ? clamp(w * 0.2, 2.2, 3.6) : 0,
    L = w - 0.5 - lk,
    D = clamp(d * 0.62, 4, 9),
    fx = (-sg * lk) / 2,
    f = F.sub(fx, 0, -d / 2 + 0.25 + D / 2),
    p = R(62).r(1.35, 1.55);
  const RF = fluegel(A, f, L, D, n, { gal: b, tuer: L / 2, kr: 1, p, hip: lk ? (sg > 0 ? [0.5, 0] : [0, 0.5]) : 0.5 });
  let top = RF.ridge;
  // Gauben in zwei Reihen
  const H = n * HE;
  for (const e of [1, -1])
    for (let k = 0; k < 2; k++) {
      const z = (D / 2) * (k ? 0.42 : 0.82),
        c = Math.max(1, Math.round(L / 2.7) - k);
      for (let i = 0; i < c; i++) {
        const x = (i + 0.5 - c / 2) * (L / (c + 0.35));
        if (e < 0 && g.leicht) continue;
        gaube(A, f.sub(0, 0, 0, e > 0 ? 0 : Math.PI), RF, x * e, z, p, k ? 0.42 : 0.55, r, e);
      }
    }
  // Kapelle vor dem Giebel, schaut nach vorn
  if (lk) {
    const l = clamp(D * 0.8, 3, 5.4);
    top = Math.max(top, kapelle(A, F.sub(sg * (w / 2 - 0.25 - lk / 2), 0, -d / 2 + 0.25 + D / 2 + 0.3 - 0), lk + 0.05, l, H + 0.7, { seite: sg > 0 ? 3 : 1 }));
  } else {
    const e = f.p(0, RF.ridge - 0.1, 0);
    top += B.reiter(g, new Frame(e[0], e[1], e[2], f.r), 0.8, { ...st, rk: 'schiefer', rc: T.PATINA }, r, 1);
  }
  // Vorgarten
  const z0 = -d / 2 + 0.25 + D,
    z1 = d / 2 - 0.2,
    zm = (z0 + z1) / 2,
    t = z1 - z0;
  T.platten(g, F, -w / 2 + 0.1, w / 2 - 0.1, z0 - b, z0 + 0.5, st, r, 0.8);
  T.platten(g, F, fx - 0.8, fx + 0.8, z0 + 0.5, d / 2 - 0.05, st, r, 0.6);
  if (t > 1.6) {
    const S = clamp(t * 0.26, 0.5, 1);
    brunnen(g, F.sub(fx + sg * (1.1 + S * 1.3), 0.03, zm), S, r, st);
    const x0 = fx - sg * 1.2,
      x1 = -sg * (w / 2 - 0.4);
    if (Math.abs(x1 - x0) > 2) {
      holz(g, () => {
        for (const x of [x0, x1]) {
          bar(g, F.p(x, 0, zm), F.p(x, 2.2, zm), 0.1, st.tc);
          bar(g, F.p(x, 2.12, zm - 0.35), F.p(x, 2.12, zm + 0.35), 0.08, st.tc);
        }
      });
      for (const e of t > 2.4 ? [-0.3, 0.3] : [0]) laundry(g, F.p(x0, 2.12, zm + e), F.p(x1, 2.12, zm + e), r);
    }
    const x2 = sg * (w / 2 - 1.1);
    if (Math.abs(x2 - fx) > 5.2) waschplatz(g, F.sub(x2, 0.03, z1 - 0.75, 0), r, st, ctx);
    bett(g, F.sub(fx + sg * 2.0, 0.05, z0 - b * 0.45, Math.PI / 2), r);
    if (t > 3.4 && !g.leicht) for (const e of [-1, 1]) for (let i = 0; i < 2; i++) {
      const x = fx + e * (1.9 + i * 2.1);
      if (Math.abs(x) < w / 2 - 1.2) herbBed(g, F.sub(x, 0.03, z1 - 0.8), 1.8, 1.1, r, st);
    }
    leute(g, F.sub(fx + 0.35, 0.05, zm + 0.2, 0.3), r, 1);
    leute(g, F.sub(fx - 0.45, 0.05, zm - 0.3, 0.2), r, 0);
  }
  T.schild(g, wallMap(F, fx - L / 2, z0, fx + L / 2, z0, 0), L / 2 + 1.0, HE - 0.1, r, { ...st, pt: hex(0x9c2f2a) }, zeichen(g), { R: 0.3, form: 1, l: 0.8 });
  return { top, tx: fx };
}
// Dachgaube mit steilem Hut
function gaube(A, f, RF, x, z, p, w, r) {
  const { g, st } = A,
    y = RF.at(x, z) - 0.05,
    m = wallMap(f, x - w, z, x + w, z, y),
    h = w * 1.7,
    t = (h + w * 1.3) / p + 0.2;
  holz(g, () => {
    g.hx(m, 0, 2 * w, -0.25, h, -t * 0.6, 0, vary(r, st.pc, 0.05));
    for (const u of [0.02, 2 * w - 0.02]) g.hx(m, u - 0.06, u + 0.06, -0.2, h, -0.1, 0.05, st.tc);
    g.hx(m, -0.05, 2 * w + 0.05, h - 0.1, h + 0.02, -0.1, 0.07, st.tc);
    g.hq(m, 0, 2 * w, w - 0.02, w + 0.02, h, h + w * 1.25, -0.08, 0, st.pc);
  });
  P.win(g, m, w, 0.16, w * 1.15, h * 0.6, r, { frame: st.tc, sh: 0, lead: A.blei });
  for (const e of [-1, 1]) {
    const a = (u, v, o) => m.at(w + e * u, v, o),
      n = g.leicht ? 1 : 3;
    g.mk = M.tile;
    for (let i = 0; i < n; i++) {
      const [q0, q1] = [i / n, (i + 1) / n],
        X = (q) => (w + 0.16) * (1 - q),
        Y = (q) => h - 0.12 + (w * 1.25 + 0.25) * q,
        Z = (q) => -t * lerp(0.62, 1, q);
      g.hex8([a(X(q0), Y(q0) - 0.03, 0.16), a(X(q0), Y(q0) - 0.03, Z(q0)), a(X(q1), Y(q1), Z(q1)), a(X(q1), Y(q1), 0.16), a(X(q0) + 0.03, Y(q0) + 0.05, 0.16), a(X(q0) + 0.03, Y(q0) + 0.05, Z(q0)), a(X(q1), Y(q1) + 0.05, Z(q1)), a(X(q1), Y(q1) + 0.05, 0.16)], vary(r, A.mu === 'ohne' ? st.rc : A.pal[i % 2 ? 0 : 1], 0.12));
    }
    g.mk = 0;
  }
  g.sphere(m.at(w, h + w * 1.25 + 0.26, 0.1), 0.06, 0.09, 0.06, GOLD, 0, 5, 4);
}
function winkel(A, w, d, n) {
  const { g, st, F, R, ctx } = A,
    r = R(60),
    sg = R(61).is(0.5) ? 1 : -1,
    b = clamp(Math.min(w, d) * 0.1, 0.8, 1.3),
    D = clamp(d * 0.4, 3, 5.4),
    s = clamp(w * 0.36, 2.8, 5.4),
    W = w - 0.5,
    zb = -d / 2 + 0.25 + D / 2,
    vorn = d / 2 - 0.35,
    lk = d > 9 ? clamp(d * 0.3, 2.6, 4.4) : 0,
    p = 1.2;
  // langer Flügel hinten, kurzer nach vorn mit Kapelle
  const g0 = sg > 0 ? 0 : s - b,
    g1 = sg > 0 ? W - s + b : W,
    RF = fluegel(A, F.sub(0, 0, zb), W, D, n, { gal: b, g0, g1, tuer: sg > 0 ? (W - s) * 0.42 : W - (W - s) * 0.42, kr: 1, p, hip: sg > 0 ? [0, 0.5] : [0.5, 0] });
  let top = RF.ridge;
  const z0 = zb + D / 2 - b,
    z1 = vorn - lk,
    L = z1 - z0,
    xs = sg * (W / 2 - s / 2);
  if (L > 0.8) {
    fluegel(A, F.sub(xs, 0, (z0 + z1) / 2, sg > 0 ? -Math.PI / 2 : Math.PI / 2), L, s, n, { gal: b, g1: L, zu: sg > 0 ? [0, 0, 0, 1] : [0, 1, 0, 0], stumm: lk ? sg : 0, kr: 2, dach: false });
    deck(A, F.sub(xs, 0, (z1 + zb) / 2, Math.PI / 2), { L: z1 - zb, D: s / 2, y: n * HE, p, ends: [0, 1] });
  }
  if (lk) top = Math.max(top, kapelle(A, F.sub(xs, 0, vorn - lk / 2), s * 0.76, lk, Math.max(3.3, n * HE - 0.7), {}));
  // Treppenturm im Winkel
  const tr = clamp(Math.min(w, d) * 0.11, 0.9, 1.4),
    tx = xs - sg * (s / 2 + tr * 0.35),
    tz = zb + D / 2 + tr * 0.35,
    tf = F.sub(tx, 0, tz),
    H = RF.ridge + 0.5,
    e = 8,
    q = R(63),
    c = (i) => [(Math.sin(((i - 0.5) / e) * TAU) * tr) / 0.924, (Math.cos(((i - 0.5) / e) * TAU) * tr) / 0.924];
  for (let i = 0; i < e; i++) {
    const m = wallMap(tf, ...c(i), ...c(i + 1), 0),
      off = i === 0 || i === (sg > 0 ? 7 : 1);
    B.wand(g, m, 0, H, [], st, 'putz', q);
    if (!g.leicht) P.quoins(g, m, 0, 1, 0, H - 0.1, st.lt, q, { o1: 0.08, h: 0.42, w: [0.12, 0.26] });
    if (off) for (let k = 0; k < n + 1; k++) if (i || k) P.win(g, m, m.L / 2, 1.1 + k * HE * 0.9 + (i ? 0 : -0.5), Math.min(0.5, m.L * 0.55), 0.9, q, { kind: 'arch', mull: 0, frame: st.lt, lead: M.raute });
    if (i === 0) P.door(g, m, m.L / 2, q, { w: Math.min(0.9, m.L * 0.8), h: 1.95, paint: st.pt, frame: st.tc, arch: true, stoneC: st.lt });
    for (const v of [H - 0.16, H - 1.1]) g.hx(m, -0.05, m.L + 0.05, v, v + 0.16, -0.1, 0.13, st.lt);
    if (H > 7) P.win(g, m, m.L / 2, H - 0.52, 0.34, 0, q, { kind: 'round', frame: st.lt });
  }
  const rh = tr * R(64).r(2.2, 3);
  P.coneRoof(g, tf, H, tr + 0.35, rh, st.rk === 'stroh' ? 'schindel' : st.rk, A.mu === 'ohne' ? st.rc : A.pal[1], q, { poly: 8, fl: 0.14 });
  P.vane(g, tf, 0, H + rh + 0.3, 0, q);
  top = Math.max(top, H + rh + 1.4);
  // Garten: Beete, Brunnen, Baum, Leine
  const x0 = -sg * (w / 2 - 0.3),
    x1 = xs - sg * (s / 2),
    zi = zb + D / 2,
    gw = Math.abs(x1 - x0),
    gd = d / 2 - 0.3 - zi,
    X = (t) => lerp(x0, x1, t),
    fl = Math.min(x0, x1);
  T.platten(g, F, fl, fl + gw, zi - b, zi + 0.9, st, r, 0.75);
  T.platten(g, F, X(0.62) - 0.6, X(0.62) + 0.6, zi + 0.9, d / 2 - 0.05, st, r, 0.6);
  if (gw > 2.6 && gd > 2.4) {
    brunnen(g, F.sub(X(0.62), 0.03, zi + gd * 0.5), clamp(Math.min(gw, gd) * 0.15, 0.5, 0.95), r, st);
    const bw = gw * 0.42 - 0.5,
      k = Math.max(1, Math.round((gd - 1.2) / 1.5));
    for (let i = 0; i < k; i++) {
      const f = F.sub(X(0.2), 0.03, zi + 1.1 + ((i + 0.5) * (gd - 1.3)) / k);
      if (i === k - 1 && gw > 5) courtTree(g, f, 3.1, r);
      else if (!g.leicht) herbBed(g, f, Math.min(2.6, bw), Math.min(1.3, (gd - 1.3) / k - 0.25), r, st);
    }
    laundry(g, F.p(X(0.98), 2.3, zi + gd * 0.82), F.p(X(0.4), 2.2, zi + gd * 0.82), r);
    holz(g, () => bar(g, F.p(X(0.4), 0, zi + gd * 0.82), F.p(X(0.4), 2.3, zi + gd * 0.82), 0.09, st.tc));
    leute(g, F.sub(X(0.45), 0.05, zi + 0.6, 0.4), r, 1);
    leute(g, F.sub(X(0.3), 0.05, zi + 0.55, 0.9), r, 0);
    if (gd > 4) waschplatz(g, F.sub(X(0.9), 0.04, zi + gd * 0.55, 0), r, st, ctx);
    const m = wallMap(F, -w / 2 + 0.15, vorn, w / 2, vorn, 0),
      [a, z] = sg > 0 ? [0, gw] : [w / 2 + x1, w - 0.4],
      tu = w / 2 + X(0.62) - 0.15;
    mauer(A, m, a, tu - 0.8, r, 0.75);
    mauer(A, m, tu + 0.8, z, r, 0.75);
  }
  return { top, tx: X(0.62) };
}
export function spital(it, ctx) {
  const A = T.anfang(it, ctx, 731, ['ziegel', 'ziegel', 'schiefer']),
    { g, R, st, F, w, d, y0 } = A,
    fo = it.bo || R(2).p(['hof', 'halle', 'winkel']),
    n = clamp(it.h || 2, 1, 3);
  Object.assign(A, {
    ctx,
    seed: it.seed,
    zg: clamp(1.05 + (w * d) / 1000, 1.15, 1.55), // große Häuser: größere Ziegel
    jo: clamp((w * d) / 260, 1, 1.35) * (g.weit > 1.3 ? 1.2 : 1),
    mu: it.mu || (it.rc || it.roof === 'stroh' ? 'ohne' : R(3).p(['rauten', 'rauten', 'zick', 'bund'])), // gewählte Dachfarbe geht vor
    pal: R(4).p(GLASUR),
    unten: 'putz',
    oben: it.mat || R(6).p(['putz', 'fach', 'putz']),
    gel: R(7).p([0, 1, 2]),
    lad: R(8).is(0.5),
    blei: R(9).p([M.raute, M.blei]),
  });
  g.quad(F.p(-w / 2 + 0.05, 0.025, -d / 2 + 0.05), F.p(w / 2 - 0.05, 0.025, -d / 2 + 0.05), F.p(w / 2 - 0.05, 0.025, d / 2 - 0.05), F.p(-w / 2 + 0.05, 0.025, d / 2 - 0.05), hex(0xb7a67e), 0, null, 0.5, [0, 1, 0]);
  const o = { hof, halle, winkel }[fo](A, w, d, n);
  T.treppe(g, ctx, wallMap(F, -w / 2, d / 2, w / 2, d / 2, 0), w / 2 + o.tx, 1.6, y0, st, R(70));
  g.out.door = F.p(o.tx, 0, d / 2 + 0.8);
  g.out.top = y0 + o.top;
  return g;
}
