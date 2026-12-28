// Eigene Umbauten auf Dach und Turm: Dachreiter, Terrassen, Winden, Hauben, Kuppeln, Leuchtfeuer.
import * as U from './umbau-art-teile.js';
import { INHALT } from './umbau-art-hof.js';
import * as GT from './gilde-teile.js';
import * as KT from './kapelle-teile.js';
import * as ZI from './zierde-teile.js';
import * as GL from './gelehrt-teile.js';
import * as B2 from './build2.js';
const { M, P, PAL, RT, TAU, boxMap, wallMap, rectSides, roundMap, hex, vary, lerp, clamp, hyp, mixc, stoneC, Frame, TUCH, LAST, stueck, leuchte, licht, sattel, kegel } = U,
  { IRON, GOLD } = P,
  NACHT = [0.012, 0.01, 0.009];
// Schmaler Sockel, der auf dem First reitet: liefert den Rahmen seiner Oberkante
const sockel = (z, w, d, h, { stein = 0, versatz = 0 } = {}) => {
  const R = z.T.first();
  if (!R || R.L < w * 0.7) return null;
  const { T } = z;
  let x = null;
  // Platz auf dem First: Mitte, dann zu den Enden, nicht wo schon etwas steht
  for (const u of [versatz, 0, -0.25, 0.25, -0.4, 0.4]) {
    const q = u * Math.max(0, R.L - w),
      f = R.f.sub(q, 0, 0),
      y = [-0.45, 0, 0.45].map((k) => T.dach(f, k * w, 0)?.y);
    if (y.some((v) => v === undefined || Math.abs(v) > 0.3)) continue;
    if (T.B.some((b) => b.y1 > f.y + 0.2 && hyp(b.f.x - f.x, b.f.z - f.z) < (b.b + w) / 2)) continue;
    x = q;
    break;
  }
  if (x === null) return null;
  const f = R.f.sub(x, 0, 0),
    ab = Math.min(2.6, (d / 2) * Math.tan(R.neig) + 0.35),
    { g, S } = z;
  T.B.push({ f: f.sub(0, 0, -d / 2), b: w, t: d, y0: f.y - 0.5, y1: f.y + 6 });
  for (const m of rectSides(f, w / 2, d / 2, 0)) {
    if (stein) RT.wand(g, m, m.L, -ab, h, S.mat === 'fach' || S.mat === 'holz' ? 'stein' : S.mat, [], S, z.r, { t: 0.2 });
    else P.boards(g, m, m.L, -ab, h, [], S.wc, z.r, {});
  }
  return { f: f.sub(0, h, 0), R };
};
// Dachreiter in voller Größe mit Glocke, Uhr oder Glockenspiel
export function dachreiter(z, { T: B = 1.5, h = 2.5, helm = 'spitz', uhr = 0, stein = 1, versatz = 0, glocken = 1 }) {
  const { g, S, r } = z,
    q = sockel(z, B, B, 0.5, { stein, versatz });
  if (!q) return false;
  const f = q.f,
    S4 = rectSides(f, B / 2, B / 2, 0);
  // Uhrgeschoss
  let y = 0;
  if (uhr) {
    for (const m of S4) RT.wand(g, m, B, 0, 1.35, S.mat === 'fach' || S.mat === 'holz' ? 'putz' : S.mat, [], S, r, { t: 0.2 });
    for (const m of S4) RT.uhrwerk(g, { at: (u, v, o) => m.at(u, v, o + 0.02) }, B / 2, 0.68, B * 0.36, z.c, S);
    y = 1.35;
  }
  for (const m of S4) RT.sims(g, m, y, 0, B, 0.15, S.lt, r, 0.16);
  // offene Stube: Ecken und Bögen
  const A = P.mkArch(B - 0.56),
    sp = y + h - 0.45 - A.rise;
  g.mk = stein ? M.stone : M.wood;
  g.box(f, 0, y + 0.02, 0, B, 0.12, B, S.lt);
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(f, a * (B / 2 - 0.14), y + 0.1, b * (B / 2 - 0.14), 0.28, h - 0.1, 0.28, stein ? stoneC(r, S.lt, 0.3) : S.tc);
  g.mk = M.box;
  for (const m of S4) {
    if (stein) A.ring(g, m, B / 2, sp, 0.17, -0.26, 0.05, () => stoneC(r, S.lt, 0.35));
    g.mk = stein ? M.stone : M.wood;
    g.hx(m, 0, B, sp + A.rise + 0.1, y + h, -0.26, 0.02, stein ? S.lt : S.tc);
    for (const e of [-1, 1]) g.hq(m, B / 2 + e * (B / 2 - 0.2) - 0.14, B / 2 + e * (B / 2 - 0.2) + 0.14, B / 2 + e * (B / 2 - 0.32) - 0.26, B / 2 + e * (B / 2 - 0.32) + 0.26, sp + A.rise * 0.45, sp + A.rise + 0.12, -0.24, 0, stein ? S.lt : S.tc);
    g.mk = M.box;
    GL.gelaender(g, m, 0.28, B - 0.28, y + 0.14, S, r, stein ? 3 : 1, 0.55);
  }
  const n = glocken > 1 ? 4 : 1;
  for (let i = 0; i < n; i++) GT.glocke(g, f.p(n > 1 ? (i % 2 ? 0.26 : -0.26) : 0, y + h - 0.12 - (n > 1 ? 0.35 * (i >> 1) : 0), n > 1 ? (i < 2 ? 0.2 : -0.2) : 0), n > 1 ? 0.17 + i * 0.03 : clamp(B * 0.24, 0.24, 0.42), r, { joch: n === 1 });
  RT.haube(g, f, B, y + h, helm, S, (...a) => z.R(91, ...a));
  licht(z, f.p(0, y + 0.8, B * 0.7), 3);
  return true;
}
// Terrasse quer über dem First, mit Treppchen und Inhalt
export function terrasse(z, { was, b = 3.4, t = 2.6, art = 0, zelt = 0 }) {
  const { g, S, r, T } = z;
  let R = T.first();
  if (!R) return false;
  b = Math.min(b, R.L + 0.6);
  if (b < 1.5) return false;
  const q = R.L > b ? R.f.sub(clamp((z.sd % 3) - 1, -1, 1) * (R.L - b) * 0.25, 0, 0) : R.f,
    f = q.sub(0, 0.18, 0),
    tn = Math.tan(R.neig);
  if (T.B.some((e) => e.y1 > f.y && hyp(e.f.x - f.x, e.f.z - f.z) < (e.b + b) / 2)) return false;
  T.B.push({ f: f.sub(0, 0, -t / 2), b, t, y0: f.y - 1, y1: f.y + 3 });
  g.mk = M.wood;
  const n = Math.max(2, Math.round(b / 1.2));
  for (let i = 0; i <= n; i++) {
    const x = lerp(-b / 2 + 0.1, b / 2 - 0.1, i / n);
    g.box(f, x, -0.2, 0, 0.15, 0.16, t, S.tc);
    for (const e of [-1, 1]) {
      const ab = (T.dach(f, x, e * (t / 2 - 0.12))?.y ?? -tn * t * 0.5) - 0.12;
      g.box(f, x, Math.max(ab, -2.4), e * (t / 2 - 0.12), 0.14, -Math.max(ab, -2.4) - 0.1, 0.14, S.tc);
      g.beam({ at: (o, v, u) => f.p(x + u, v, o) }, e * (t / 2 - 0.15), -0.85, e * (t / 2 - 0.8), -0.14, 0.11, -0.045, 0.045, S.tc);
    }
  }
  for (let i = 0, k = Math.round(t / 0.26); i < k; i++) g.box(f, 0, -0.05, lerp(-t / 2, t / 2, (i + 0.5) / k), b, 0.06, t / k - 0.012, vary(r, S.wc, 0.14));
  g.mk = M.box;
  for (const m of rectSides(f, b / 2, t / 2, 0)) GL.gelaender(g, m, 0, m.L, 0, S, r, art, 0.85);
  if (zelt) {
    // Sonnensegel an vier Stangen
    const c = [S.fa, hex(0xf0e8d2)];
    for (const x of [-1, 1]) for (const e of [-1, 1]) g.tube(f.p(x * (b / 2 - 0.1), 0, e * (t / 2 - 0.1)), f.p(x * (b / 2 - 0.1), 2.15, e * (t / 2 - 0.1)), 0.04, S.tc, 6);
    const N = 8;
    for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) {
      const p = (u, v) => f.p((u / N - 0.5) * (b + 0.1), 2.15 + Math.sin((v / 4) * Math.PI) * 0.55 - Math.sin((u / N) * Math.PI) * 0.1, (v / 4 - 0.5) * (t + 0.2));
      g.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), c[i % 2], 2, f.p(0, 0, 0));
    }
  }
  INHALT[was](z, f.sub(0, 0.02, -t / 2 + 0.1), b - 0.3, t - 0.2, 0);
  leuchte(z, f.p(b / 2 - 0.08, 1.25, t / 2 - 0.08), 3.4);
  g.tube(f.p(b / 2 - 0.08, 0.8, t / 2 - 0.08), f.p(b / 2 - 0.08, 1.3, t / 2 - 0.08), 0.03, IRON, 4);
  return true;
}
// Gaube mit Winde und schwebender Last
export function windengaube(z, { last = 'sack', b = 1.7, seiten = [0, 1, 3, 2] }) {
  const { g, S, r } = z;
  let p = null,
    k;
  for (k of [1, 0.85, 0.7, 0.58]) if ((p = z.T.schraege({ b: b * k + 0.3, h: 2 * k, seiten, wo: z.wo, eben: 0.45 + z.T.mild * 0.5 }))) break;
  if (!p) return false;
  const w = (b * k) / 2,
    f = p.f,
    tn = Math.tan(p.neig),
    h = 1.45 * k + 0.1,
    t = Math.min(h / tn + 1.2, 4.5);
  z.T.B.push({ f: f.sub(0, 0, -0.6), b: w * 2 + 0.3, t: 1.2, y0: f.y - 0.4, y1: f.y + 3 });
  for (const e of [-1, 1]) P.boards(g, e > 0 ? wallMap(f, w, 0.05, w, -t, 0) : wallMap(f, -w, -t, -w, 0.05, 0), t + 0.05, -0.2, h, [], S.wc, r, {});
  g.mk = M.wood;
  for (const e of [-1, 1]) g.box(f, e * (w - 0.08), -0.3, 0.02, 0.17, h + 0.35, 0.17, S.tc);
  g.box(f, 0, -0.1, 0.04, w * 2 + 0.2, 0.16, 0.24, S.tc);
  g.box(f, 0, h - 0.08, 0.02, w * 2 + 0.1, 0.18, 0.18, S.tc);
  g.mk = M.box;
  g.hx(boxMap(f), -w + 0.1, w - 0.1, 0, h, -0.5, -0.45, NACHT);
  for (const e of [-1, 1]) { g.mk = M.wood; g.hq(boxMap(f), e * (w + 0.26) - 0.27, e * (w + 0.26) + 0.27, e * (w + 0.26) - 0.27, e * (w + 0.26) + 0.27, 0.08, h - 0.12, 0.02, 0.08, S.pt); g.mk = M.box; }
  sattel(z, f.sub(0, 0, -t / 2 + 0.25, Math.PI / 2), t + 0.4, w, h + 0.02, { p: 1.15, k: 0.55, ov: 0.22, ox: 0.3, ends: [0, 1], mat: S.mat === 'fach' ? 'fach' : 'putz' });
  // Balken mit Rolle
  const y = h + 0.42,
    m = { at: (o, v, x) => f.p(x, v, o) };
  g.mk = M.wood;
  g.beam(m, -0.8, y, 1.55, y + 0.05, 0.19, -0.09, 0.09, S.tc);
  g.beam(m, 0.12, h - 0.1, 0.9, y, 0.1, -0.04, 0.04, S.tc);
  g.mk = M.box;
  g.arc({ at: (a, v, o) => m.at(1.35 + a, y - 0.2 + v, o) }, 0, 0, 0.03, 0.15, 0, TAU, 12, -0.045, 0.045, S.wc);
  const gy = z.T.grund(f.p(0, 0, 1.35)) - f.y;
  U.seil(z, f.p(0, y - 0.3, 1.35), clamp(-gy * 0.4, 0.7, 2.8), LAST[last]);
  GT.person(g, f.sub(0, 0, -0.1), r, { re: [0.12, 1.25, 0.36], li: [-0.12, 1.3, 0.36] });
  licht(z, f.p(0, 0.8, 0.9), 2.8);
  return true;
}
// Haube auf dem First, aus der Dampf oder Rauch zieht
export function dunsthaube(z, { L = 2.6, n = 1, farbe, feuer = 0 }) {
  const { g, S, r, T } = z,
    R = T.first();
  if (!R) return false;
  let da = 0;
  for (let i = 0; i < n; i++) {
    const l = Math.min(L, R.L * (n > 1 ? 0.34 : 0.7));
    if (l < 0.9) continue;
    const x0 = n > 1 ? (i / (n - 1) - 0.5) * (R.L - l) * 0.8 : 0,
      w = 0.62,
      h = 0.85,
      ab = w * Math.tan(R.neig) + 0.3;
    // neben Kaminen und Gauben ausweichen
    let f = null;
    for (const k of [0, 0.2, -0.2, 0.4, -0.4, 0.55, -0.55]) {
      const q = R.f.sub(clamp(x0 + k * R.L, -(R.L - l) / 2 - 0.2, (R.L - l) / 2 + 0.2), 0, 0);
      if (f || [-0.4, 0, 0.4].some((u) => !((T.dach(q, u * l, 0)?.y ?? 9) < 0.45)) || T.B.some((b) => b.y1 > q.y && hyp(b.f.x - q.x, b.f.z - q.z) < (b.b + l) / 2)) continue;
      f = q;
    }
    if (!f) continue;
    T.B.push({ f: f.sub(0, 0, -w), b: l, t: 2 * w, y0: f.y - 0.5, y1: f.y + 2.5 });
    g.mk = M.wood;
    g.box(f, 0, -ab, 0, l, ab + 0.18, w * 2, S.wc);
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(f, a * (l / 2 - 0.08), 0.1, b * (w - 0.08), 0.15, h, 0.15, S.tc);
    // schräge Lamellen
    for (const m of rectSides(f, l / 2, w, 0)) for (let k = 0; k < 4; k++) g.hq({ at: (u, v, o) => m.at(u, v, o - (v - 0.2 - k * 0.18) * 0.55) }, 0.12, m.L - 0.12, 0.12, m.L - 0.12, 0.2 + k * 0.18, 0.34 + k * 0.18, -0.06, -0.02, vary(r, S.wc, 0.12));
    g.mk = M.box;
    g.box(f, 0, 0.18, 0, l - 0.3, h - 0.1, w * 2 - 0.4, feuer ? hex(0x7a2a0c) : NACHT, feuer ? 4 : 0);
    const q = sattel(z, f, l, w, h + 0.1, { p: 0.85, k: 0.5, ov: 0.22, ox: 0.2, gable: 0, kind: 'schindel', col: farbe || S.wc, mat: 'putz' });
    for (const u of [-0.3, 0.3]) g.out.smoke.push(f.p(u * l, q.ridge + 0.15, 0));
    if (feuer) licht(z, f.p(0, 0.6, w + 0.6), 4);
    da++;
  }
  return da > 0;
}
// Ohne First: das Zeichen groß an der Wand, in einem Kranz aus Stein
function wandzeichen(z, zeichen) {
  const { g, S, r } = z;
  let p = null,
    v,
    R;
  q: for (R of [0.95, 0.75, 0.6]) for (v of [4.6, 5.4, 3.9, 3.3, 6.4]) if ((p = z.T.wand({ b: R * 2.3, v0: v - R, v1: v + R, t: 0.4, seiten: [0, 1, 3, 2], eben: 0.4, hoch: 1, tuer: false, mitte: 0.6, weg: false }))) break q;
  if (!p) return false;
  z.T.nimm(p.f, R * 2.6, 0.4, v - R * 1.3, v + R * 1.3);
  const m = { at: (u, w, o) => p.f.p(u, v + w, o) };
  g.arc(m, 0, 0, 0, R, 0, TAU, 22, -p.tief, 0.09, S.fa);
  g.mk = M.stone;
  for (let i = 0; i < 18; i++) g.arc(m, 0, 0, R, R * 1.2, (i / 18) * TAU + 0.01, ((i + 1) / 18) * TAU - 0.01, 1, -p.tief, 0.2, stoneC(r, S.lt, 0.35));
  g.mk = M.box;
  g.arc(m, 0, 0, R * 0.9, R * 0.97, 0, TAU, 22, 0.08, 0.13, GOLD);
  RT.ZEICHEN[zeichen](g, { at: (u, w, o) => m.at(u * R * 1.9, w * R * 1.9, 0.1 + o * R * 1.5) });
  licht(z, m.at(0, 0, 0.9), 3.4);
  return true;
}
// Großes Zeichen in Gold auf dem First
export function firstzeichen(z, { zeichen, s = 3.2 }) {
  const { g, S, r } = z,
    q = sockel(z, 0.9, 0.5, 0.25, { stein: 0 });
  if (!q) return wandzeichen(z, zeichen);
  const f = q.f;
  g.mk = M.wood;
  g.box(f, 0, 0, 0, 1.1, 0.12, 0.62, S.tc);
  g.mk = M.box;
  g.cyl(f, 0, 0.1, 0, 0.09, 0.06, 0.45, 7, IRON);
  // Das Zeichen steht mit seiner Unterkante auf dem Dorn, wie hoch es auch gezeichnet ist
  const probe = U.neu(1);
  RT.ZEICHEN[zeichen](probe, { at: (u, v, o) => [u, v, o] });
  let tief = 0;
  for (let i = 1; i < probe.n * 12; i += 3) tief = Math.min(tief, probe.D[0][i]);
  for (const e of [1, -1]) RT.ZEICHEN[zeichen](g, { at: (u, v, o) => f.p(e * u * s, 0.5 + (v - tief) * s, e * o * s * 0.9) });
  for (const e of [-1, 1]) g.tube(f.p(e * 0.48, 0.1, 0), f.p(e * 0.1, 0.7, 0), 0.03, IRON, 4);
  licht(z, f.p(0, 1, 0.9), 4);
  return true;
}
// Gewächshaus oder Atelier: Glas auf dem First
export function glasdach(z, { b = 3.2, was = 'blumen' }) {
  const { g, S, r, T } = z,
    R = T.first();
  if (!R || R.L < 1.6) return false;
  const l = Math.min(b, R.L),
    w = 1.05,
    q = sockel(z, l, w * 2, 0.35);
  if (!q) return false;
  const f = q.f,
    h = 1.25,
    H = 0.95,
    e = 0.3;
  g.mk = M.wood;
  g.box(f, 0, -0.03, 0, l + 0.1, 0.09, w * 2 + 0.1, S.wc);
  g.mk = M.box;
  const GLAS = P.GLASS;
  const flaeche = (p) => {
    g.qk = M.klar;
    g.quad(...p, GLAS, 1, null, 0.6);
    g.qk = 0;
  };
  for (const m of rectSides(f, l / 2, w, 0)) {
    flaeche([m.at(0, 0.06, 0), m.at(m.L, 0.06, 0), m.at(m.L, h, 0), m.at(0, h, 0)]);
    const n = Math.max(2, Math.round(m.L / 0.62));
    for (let i = 0; i <= n; i++) g.hx(m, (i / n) * m.L - 0.035, (i / n) * m.L + 0.035, 0, h, -0.03, 0.04, S.pt);
    for (const v of [0.02, h * 0.55, h - 0.05]) g.hx(m, 0, m.L, v, v + 0.06, -0.03, 0.045, S.pt);
  }
  for (const s of [-1, 1]) {
    const p = (u, k) => f.p(u, lerp(h, h + H, k), s * lerp(w + 0.08, 0, k));
    flaeche(s > 0 ? [p(-l / 2 - e * 0.3, 0), p(l / 2 + e * 0.3, 0), p(l / 2 + e * 0.3, 1), p(-l / 2 - e * 0.3, 1)] : [p(l / 2 + e * 0.3, 0), p(-l / 2 - e * 0.3, 0), p(-l / 2 - e * 0.3, 1), p(l / 2 + e * 0.3, 1)]);
    const n = Math.max(2, Math.round(l / 0.62));
    for (let i = 0; i <= n; i++) g.tube(p(lerp(-l / 2, l / 2, i / n), 0), p(lerp(-l / 2, l / 2, i / n), 1), 0.032, S.pt, 4);
    g.tube(p(-l / 2, 0.5), p(l / 2, 0.5), 0.028, S.pt, 4);
    // Giebel
    const x = (s * l) / 2;
    flaeche([f.p(x, h, s * w), f.p(x, h, -s * w), f.p(x, h + H, 0), f.p(x, h + H, 0)]);
  }
  g.tube(f.p(-l / 2 - 0.1, h + H, 0), f.p(l / 2 + 0.1, h + H, 0), 0.05, S.pt, 6);
  for (const s of [-1, 1]) g.sphere(f.p(s * (l / 2 + 0.1), h + H + 0.06, 0), 0.08, 0.1, 0.08, GOLD, 0, 6, 4);
  INHALT[was](z, f.sub(0, 0.06, -w + 0.1), l - 0.3, w * 2 - 0.2, 1);
  licht(z, f.p(0, 0.8, w + 0.6), 4.5);
  return true;
}
// ---------- Köpfe von Türmen ----------
// Oberkante der runden oder eckigen Mauer: z.oben. Alles darüber weicht dem neuen Helm
export function helm(z, { art, uhr = 0 }) {
  const { g, S, r, T, it } = z,
    F = T.F,
    H = z.oben;
  if (H === undefined) return false;
  const y = F.y + H,
    rund = it.r && !it.pts;
  z.weg((px, py) => py > y + 0.02);
  const f = F.sub(0, H, 0),
    q = rund ? T.rund(H - 0.3) : null,
    R = rund ? q.max : Math.min(T.e[2] - T.e[0], T.e[3] - T.e[1]) / 2,
    ku = (pr, n = 18) => P.dome(g, f, 0.12, pr.map(([a, b]) => [a * R, b * R]), S.ku, r, n);
  if (R < 0.5) return false;
  T.B.push({ f: f.sub(0, 0, -R), b: 2 * R, t: 2 * R, y0: f.y - 0.2, y1: f.y + 9 });
  // Gesims und Decke
  g.mk = M.stone;
  g.cyl(f, 0, -0.12, 0, R + 0.02, R + 0.02, 0.2, 20, S.lt);
  const m = roundMap(f, R, R, 1);
  for (let i = 0; i < 16; i++) RT.sims(g, m, 0.02, (i / 16) * m.L, ((i + 1) / 16) * m.L, 0.2, S.lt, r, 0.22);
  g.mk = M.box;
  if (art === 'zwiebel') ku([[1.14, 0], [1.05, 0.1], [0.84, 0.24], [0.78, 0.36], [0.94, 0.58], [1.1, 0.86], [1.12, 1.1], [0.96, 1.4], [0.66, 1.68], [0.34, 1.95], [0.14, 2.3], [0.05, 2.7]]);
  else if (art === 'laterne') {
    ku([[1.14, 0], [1.1, 0.14], [1, 0.4], [0.84, 0.62], [0.62, 0.78], [0.46, 0.84]]);
    GL.laterne(g, f, 0.12 + 0.84 * R, 0.4 * R, 0.9 * Math.min(1.5, R), S.lt, S.ku, r, 8);
    licht(z, f.p(0, 1.4 * R, R), 6);
  } else if (art === 'krone') {
    // spitzer Helm mit vier kleinen Türmchen
    kegel(z, f, 0.12, R * 0.92, R * 3, { flag: S.fa });
    for (let i = 0; i < 4; i++) {
      const a = ((i + 0.5) / 4) * TAU,
        e = f.sub(Math.sin(a) * R * 0.92, 0, Math.cos(a) * R * 0.92),
        q = R * 0.27;
      ZI.dreh(g, e, [[0.1, -0.9], [q * 0.7, -0.45], [q * 1.15, -0.05], [q, 0.02], [q, 1.1]], 9, () => stoneC(r, S.lt, 0.3), { mark: M.stone });
      const w = roundMap(e, q, q, 1);
      P.win(g, w, a * q, 0.3, q * 0.7, 0.6, r, { kind: 'arch', frame: S.lt, lead: M.klar, mull: 0 });
      kegel(z, e, 1.08, q + 0.14, q * 4);
    }
  } else if (art === 'stern') {
    // Kuppel mit Spalt, das Fernrohr schaut heraus
    const n = 22,
      N = 8,
      Q = R * 1.02,
      p = (a, k) => f.p(Math.sin(a) * Q * Math.cos((k / N) * 1.571), 0.1 + Q * 0.95 * Math.sin((k / N) * 1.571), Math.cos(a) * Q * Math.cos((k / N) * 1.571));
    g.qk = M.tile;
    for (let j = 0; j < N; j++) for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU + 0.35;
      if (i === n - 1 || (i === 0 && j > 1) || (i === n - 2 && j > 4)) continue;
      const c = vary(r, S.ku, 0.1);
      g.quad(p(a, j), p(a + TAU / n, j), p(a + TAU / n, j + 1), p(a, j + 1), c, 0, f.p(0, -R, 0));
      g.quad(p(a, j), p(a, j + 1), p(a + TAU / n, j + 1), p(a + TAU / n, j), c.map((v) => v * 0.5), 0, f.p(0, 0.2, 0).map((v, x) => v + (p(a, j)[x] - v) * 3));
    }
    g.qk = 0;
    const e = f.sub(0, 0, 0, 0.35);
    g.tube(e.p(0, R * 0.25, -R * 0.15), e.p(0, R * 0.95, R * 1.0), R * 0.13, hex(0xb8863a), 12);
    g.tube(e.p(0, R * 0.9, R * 0.92), e.p(0, R * 1.12, R * 1.24), R * 0.18, GOLD, 12);
    g.cyl(f, 0, 0.1, 0, R * 0.16, R * 0.1, R * 0.5, 9, S.tc);
    GL.stern(g, { at: (u, v, o) => f.p(u, 0.1 + Q * 0.95 + 0.45 + v, o) }, 0.32, GOLD, 8, 0.03);
    licht(z, e.p(0, R * 0.7, R * 1.3), 5);
  } else if (art === 'garten') {
    // Garten hinter Zinnen mit einem Bäumchen
    P.battle(g, roundMap(f, R + 0.04, R + 0.04, 1), TAU * (R + 0.04), 0.36, r, S.sc, { w: 0.5, gap: 0.36, h: 0.5, t: 0.3 });
    g.cyl(f, 0, 0, 0, R - 0.1, R - 0.1, 0.2, 18, hex(0x6b8f3a));
    KT.baum(g, f.sub(R * 0.18, 0.15, -R * 0.15), r, 1.5, R * 0.55, 'linde', 260);
    for (let i = 0; i < 12; i++) ZI.busch(g, f.p(Math.sin(i * 0.524) * R * 0.72, 0.36, Math.cos(i * 0.524) * R * 0.72), 0.22, r, { n: 9, b: 10 });
    stueck(z, 'bank', 'Mit Katze', f.sub(-R * 0.35, 0.18, R * 0.15, 0.6), { g: 0.85 });
  } else if (art === 'feuer') {
    // Leuchtfeuer in einem eisernen Korb auf Säulen
    P.battle(g, roundMap(f, R + 0.04, R + 0.04, 1), TAU * (R + 0.04), 0.36, r, S.sc, { w: 0.46, gap: 0.34, h: 0.45, t: 0.28 });
    g.cyl(f, 0, 0, 0, R, R, 0.16, 18, S.lt);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      g.tube(f.p(Math.sin(a) * 0.35, 0.1, Math.cos(a) * 0.35), f.p(Math.sin(a) * 0.62, 1.6, Math.cos(a) * 0.62), 0.04, IRON, 5);
    }
    for (const [w, v] of [[0.42, 0.55], [0.52, 1.05], [0.63, 1.58]]) g.arc({ at: (a, b, o) => f.p(a, v + o, b) }, 0, 0, w - 0.035, w + 0.035, 0, TAU, 16, -0.03, 0.03, IRON);
    GT.flammen(g, f.p(0, 0.75, 0), 0.95, 1.5, 34, r, 0.36);
    for (let i = 0; i < 7; i++) g.tube(f.p(Math.sin(i) * 0.4, 0.6, Math.cos(i) * 0.4), f.p(-Math.sin(i + 0.5) * 0.35, 1.0, -Math.cos(i + 0.5) * 0.35), 0.075, PAL.wood[1], 6);
    g.out.fire.push([...f.p(0, 1.1, 0), 0]);
    licht(z, f.p(0, 1.4, R * 0.4), 9);
  } else if (art === 'pilz') {
    // Pilzhut mit Tupfen
    const Q = R * 1.7,
      pr = [[0.55, -0.12], [1, 0.02], [1.03, 0.14], [0.94, 0.4], [0.74, 0.66], [0.44, 0.84], [0, 0.92]];
    ZI.dreh(g, f, pr.map(([a, b]) => [a * Q, 0.1 + b * Q * 0.75]), 20, (i) => (i ? vary(r, hex(0xb8322e), 0.06) : hex(0xe8d8b8)));
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4,
        k = Math.sqrt((i + 0.6) / 22);
      g.sphere(f.p(Math.sin(a) * k * Q * 0.93, 0.1 + Q * 0.75 * 0.92 * Math.sqrt(Math.max(0.03, 1 - (k * 0.93) ** 2.1)), Math.cos(a) * k * Q * 0.93), Q * 0.09, Q * 0.05, Q * 0.09, hex(0xf6efe2), 0, 8, 5);
    }
  } else if (art === 'stube') {
    // Wohnstube aus Fachwerk, breiter als der Turm
    const n = 8,
      Q = R + 0.55,
      h = 2.15,
      st = { ...S, mat: 'fach' };
    for (let i = 0; i < n; i++) {
      const a = ((i - 0.5) / n) * TAU,
        b = ((i + 0.5) / n) * TAU,
        w = wallMap(f, Math.sin(a) * Q, Math.cos(a) * Q, Math.sin(b) * Q, Math.cos(b) * Q, 0.25),
        e = f.sub(0, 0, 0, a);
      if (z.c.hit(...w.at(w.L / 2, 1, 0.3))) continue;
      P.plaster(g, w, w.L, 0, h, [], st.pc, r, 9, 0.2, st.sc, 0);
      P.timber(g, w, w.L, h, [{ w: w.L, u: w.L * 0, blank: false, sill: 0.8 }], st.tc, r, st.bs, null, st.X);
      P.win(g, w, w.L / 2, 0.82, Math.min(0.75, w.L - 0.5), 0.95, r, { frame: st.tc, lead: M.raute, box: i % 2 === 0 });
      g.mk = M.wood;
      g.beam({ at: (o, v, x) => e.p(x, v, o) }, R - 0.12, -0.85, Q - 0.05, 0.2, 0.17, -0.08, 0.08, st.tc);
      g.mk = M.box;
    }
    g.mk = M.wood;
    g.cyl(f.sub(0, 0, 0, TAU / 16), 0, 0.12, 0, Q * 1.0, Q * 1.0, 0.16, 8, S.tc);
    g.mk = M.box;
    kegel(z, f, 0.25 + h, Q + 0.35, Q * 1.45, { poly: 8 });
    licht(z, f.p(0, 1.2, Q + 0.7), 5);
  } else if (art === 'kuppelgold') {
    ku([[1.1, 0], [1.08, 0.2], [1, 0.48], [0.82, 0.76], [0.55, 0.98], [0.22, 1.1], [0.06, 1.14]]);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      GL.stern(g, { at: (u, v, o) => ((e) => e.p(u, 0.12 + 0.5 * R + v, 0.98 * R + 0.1 + o - v * 0.45))(f.sub(0, 0, 0, a)) }, 0.17 + R * 0.03, GOLD, 5, 0.02);
    }
    GL.ringe(g, f, 0.5, 1.14 * R + 1.1, r);
  }
  if (uhr) for (let i = 0; i < 4; i++) {
    const m = wallMap(F.sub(0, 0, 0, (i * TAU) / 4), -1, R + 0.05, 1, R + 0.05, 0);
    RT.uhrwerk(g, m, 1, H - 1.2, Math.min(0.9, R * 0.5), z.c, S);
  }
  return true;
}
// Dreiecks- oder Kreuzaufsatz für kleine Bauten: Krone aus Eisen und Blumen, Kugel, Hahn
export function spitze(z, { was = 'krone', s = 1 }) {
  const { g, S, r, T } = z,
    F = T.F;
  let best = null;
  const { e } = T;
  for (let i = 0; i <= 14; i++) for (let j = 0; j <= 14; j++) {
    const x = lerp(e[0], e[2], i / 14),
      y = lerp(e[1], e[3], j / 14),
      h = T.dach(F, x, y);
    if (h && h.y > 0.6 && (!best || h.y - hyp(x, y) * 0.08 > best.w)) best = { w: h.y - hyp(x, y) * 0.08, x, y, h: h.y };
  }
  if (!best) return false;
  const f = F.sub(best.x, best.h - 0.06, best.y);
  T.B.push({ f: f.sub(0, 0, -0.4), b: 0.8, t: 0.8, y0: f.y, y1: f.y + 2 });
  if (was === 'krone') {
    g.cyl(f, 0, 0, 0, 0.12 * s, 0.07 * s, 0.35 * s, 7, IRON);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU,
        p = (R, y) => f.p(Math.sin(a) * R * s, (0.3 + y) * s, Math.cos(a) * R * s);
      g.tube(p(0.38, 0), p(0.44, 0.3), 0.03, GOLD, 4);
      g.tube(p(0.44, 0.3), p(0.02, 0.72), 0.022, GOLD, 4);
      g.sphere(p(0.45, 0.34), 0.06 * s, 0.07 * s, 0.06 * s, i % 2 ? S.fa : GOLD, 0, 6, 4);
    }
    g.arc({ at: (a, b, o) => f.p(a * s, (0.32 + o) * s, b * s) }, 0, 0, 0.34, 0.41, 0, TAU, 16, -0.05, 0.05, GOLD);
    g.sphere(f.p(0, 1.1 * s, 0), 0.1 * s, 0.1 * s, 0.1 * s, GOLD, 0, 8, 6);
  } else if (was === 'engel') {
    g.cyl(f, 0, 0, 0, 0.25 * s, 0.18 * s, 0.3 * s, 9, S.lt);
    ZI.mensch(g, f.sub(0, 0.3 * s, 0), 0.62 * s, mixc(S.lt, GOLD, 0.55), r);
    for (const k of [-1, 1]) for (let i = 0; i < 5; i++) g.quad(f.p(k * 0.05, (0.95 - i * 0.07) * s, -0.12), f.p(k * (0.2 + i * 0.03) * s, (0.8 - i * 0.09) * s, -0.14), f.p(k * (0.62 - i * 0.07) * s, (1.25 - i * 0.16) * s, -0.2), f.p(k * (0.4 - i * 0.05) * s, (1.35 - i * 0.14) * s, -0.16), GOLD);
  } else if (was === 'vogel') GL.eule(g, f, 0, 0, 0, 0.9 * s, hex(0x9a7a54), r);
  else if (was === 'laterne') GL.laterne(g, f, 0.1, 0.3 * s, 0.6 * s, S.lt, S.ku, r, 6), licht(z, f.p(0, 0.6, 0.6), 4.5);
  return true;
}
