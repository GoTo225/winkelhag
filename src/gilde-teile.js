// Bausteine der Gilden: Anfang am Weg, Baukörper, Dächer, runde Bauten aus Ziegeln, Glut, Kessel, Figuren bei der Arbeit, Ware.
// Wände, Fenster und die leichte Fassung (g.lo) kommen aus rathaus-teile.js. Maße in Metern, +z ist vorn
import { G, Frame, wallMap, roundMap, rectSides, boxMap, K, M, phase } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp } from './util.js';
import * as P from './parts.js';
import * as B2 from './build2.js';
import * as T from './rathaus-teile.js';
import { mini } from './props.js';
import { hausplatz, feld, bar, klotz, plaetze } from './werk-teile.js';
import { dreh, ast, busch } from './zierde-teile.js';
import { baum } from './kapelle-teile.js';
import { kugel } from './hof-teile.js';
const { PAL, IRON, GOLD, DARK, stoneC } = P,
  { ab, vor, holz, stein, sims } = T;
export const KUPFER = [hex(0xb4633a), hex(0xc27445), hex(0xa65a38)],
  BRONZE = hex(0xb07a34),
  GLUT = [hex(0xffa028), hex(0xff6a12), hex(0xffd45a)],
  HEISS = hex(0xff6a18),
  LEIN = hex(0xeee6d2),
  HANF = hex(0xc9b27c),
  ERDE = hex(0xa8967a),
  SCHEIN = hex(0xffc868),
  HAUT = [hex(0xe0a880), hex(0xc98a62), hex(0xd79b72)],
  TUCH = [hex(0xc23b2e), hex(0x2f6d8f), hex(0xd9a233), hex(0x55803a), hex(0x7a4a86), hex(0xc8663a)];
export { G, Frame, wallMap, roundMap, rectSides, boxMap, K, M, phase, hex, vary, rng, lerp, clamp, TAU, mixc, hyp, P, B2, T, mini, hausplatz, feld, bar, klotz, plaetze, dreh, ast, kugel, PAL, IRON, GOLD, DARK, stoneC, ab, vor, holz, stein, sims };
// ---------- Anfang ----------
// O: g, R, f (+z zum Weg), L Breite vorn, D Tiefe, y0. st: Aussehen, st.mat Wandart
export function beginn(it, ctx, nr, { roofs = ['ziegel', 'ziegel', 'schiefer', 'schindel'], mats }) {
  const O = T.ort(it, ctx, nr),
    st = T.stil(it, O.R, { roofs, mat: it.mat || O.R(2).p(mats) });
  O.g.out.door = O.f.p(0, 0, O.D / 2 + 0.8);
  return { ...O, st, it, ctx, q: O.R(1), F: O.f };
}
// Der Shader tönt alles in Bodennähe moosig braun, das gleicht die Farbe vorher aus
const hellauf = (c) => [Math.min(1, c[0] * 1.3), Math.min(1, c[1] * 1.32), Math.min(1, c[2] * 1.75)];
// Sockel unter dem ganzen Grundstück und Boden darauf. art: stein, erde, dunkel
export function grund(O, art, { x0 = -O.L / 2, x1 = O.L / 2, z0 = -O.D / 2, z1 = O.D / 2, sockel = 1, y = 0.07 } = {}) {
  const { g, F, st, R, ctx } = O,
    r = R(201);
  if (sockel) B2.sockel(g, F, O.L, O.D, ctx.ymin, O.y0, st.sc, R(200));
  if (x1 - x0 < 0.2 || z1 - z0 < 0.2) return;
  const fl = (x1 - x0) * (z1 - z0);
  if (art === 'stein') return B2.paving(g, F, x0, x1, z0, z1, y, hellauf(mixc(st.lt, hex(0xa39274), 0.45)), r, g.lo ? 2 : clamp(Math.sqrt(fl / 70) * 0.72, 0.62, 1.5));
  const c = hellauf(art === 'dunkel' ? hex(0x675645) : ERDE),
    s = g.lo ? 4 : clamp(Math.sqrt(fl / 60), 0.9, 1.8),
    n = Math.max(1, Math.round((x1 - x0) / s)),
    k = Math.max(1, Math.round((z1 - z0) / s)),
    up = [0, 1, 0];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      const [a, b, p, q] = [lerp(x0, x1, i / n), lerp(x0, x1, (i + 1) / n), lerp(z0, z1, j / k), lerp(z0, z1, (j + 1) / k)];
      g.quad(F.p(a, y, p), F.p(b, y, p), F.p(b, y, q), F.p(a, y, q), vary(r, c, 0.07), 0, null, null, up);
    }
  if (g.lo) return;
  for (let i = 0, m = Math.min(70, fl); i < m; i++) {
    const x = r.r(x0 + 0.3, x1 - 0.3),
      z = r.r(z0 + 0.3, z1 - 0.3),
      a = r() * TAU,
      l = r.r(0.12, 0.3),
      p = [];
    for (let e = 0; e < 4; e++) p.push(F.p(x + Math.sin(a + e * 1.57) * l * r.r(0.7, 1.2), y + 0.012, z + Math.cos(a + e * 1.57) * l * r.r(0.7, 1.2)));
    g.quad(...p, vary(r, mixc(c, st.lt, 0.45), 0.14), 0, null, null, up);
  }
}
// Form reihum nach der Nummer: nebeneinander gebaut sieht so nie alles gleich aus
export const reihum = (it, l) => l[(it.seed >>> 0) % l.length];
// ---------- Baukörper ----------
// hs: Höhen, mats: Wandart je Geschoss. fen(i, s): {n, w, h, v, ...}, n 0 = keine. extra(i, s, m, v): Öffnungen, weg: Seiten ohne Wand
export function koerper(O, F, W, D, hs, mats, { fen = () => ({}), extra = () => [], zu, jet = 0, ecken = 1, gesims = 1, nr = 210, weg = [], y0 = 0 } = {}) {
  const { g, R, st, ctx } = O;
  let y = y0,
    w = W / 2,
    d = D / 2,
    S;
  hs.forEach((h, i) => {
    const fach = mats[i] === 'fach',
      r = R(nr, i);
    if (jet && i && fach) {
      w += jet;
      d += jet;
    }
    S = rectSides(F, w, d, 0);
    if (fach && i)
      holz(g, () => {
        for (const m of S) {
          for (let u = 0.2; u < m.L; u += g.lo ? 1.4 : 0.7) g.hx(m, u - 0.08, u + 0.08, y - 0.19, y + 0.02, -0.4, 0.07, vary(r, st.tc, 0.12));
          g.hx(m, -0.04, m.L + 0.04, y - 0.02, y + 0.08, -0.1, 0.06, st.tc);
        }
      });
    S.forEach((m, s) => {
      if (weg.includes(s) && !i) return;
      g.fern = s === 2; // hinten gröber
      const { n = Math.max(1, Math.round(m.L / ((fach ? 1.6 : 2.1) * (g.grob > 1.3 ? 1.3 : 1)))), ...f } = fen(i, s, m) || { n: 0 };
      T.geschoss(g, m, m.L, y, h, { mat: mats[i], st: { ...st, gf: fach || mats[i] === 'holz' ? st.tc : st.lt }, r: R(nr + 1, i, s), ctx, n: n || Math.max(1, Math.round(m.L / 1.7)), blind: n ? null : () => 1, fen: { w: 0.8, h: 1.15, paint: fach ? 0.6 : 0, box: s === 2 ? 0 : 0.25, ...f }, extra: extra(i, s, m, y), zu: zu && ((u, b) => zu(i, s, u, b, m)), ecken });
      if (!fach && i && gesims) sims(g, m, y, 0, m.L, 0.13, st.lt, r);
    });
    g.fern = 0;
    y += h;
  });
  return { S, S0: rectSides(F, W / 2, D / 2, 0), y, w, d, W: 2 * w, D: 2 * d };
}
// Satteldach auf dem Körper. quer: Giebel vorn
export function dach(O, F, B, { p = 1.1, quer = 0, hip = 0, ov = 0.4, ox = 0.36, mat = O.st.mat, winr, ends = [1, 1], sag, gable = 5, gw = 1, nr = 220 } = {}) {
  const { g, R, st, it } = O,
    RFF = F.sub(0, 0, 0, quer ? -Math.PI / 2 : 0),
    rl = quer ? B.D : B.W,
    rd = quer ? B.w : B.d,
    RF = T.satteldach(g, RFF, { L: rl, D: rd, y: B.y, p, ov, ox, kind: st.rk, col: st.rc, mat: mat === 'ziegel' ? 'stein' : mat, pc: mat === 'stein' || mat === 'ziegel' ? st.sc : mat === 'holz' ? st.wc : st.pc, tc: st.tc, hip, seed: it.seed + nr, winr: winr ?? (rd > 2 ? 1 : 0), ends, gw, gable, style: st.bs, sag: sag ?? R(nr).r(0, 0.1), X: { ...st.X, st: mat === 'ziegel' ? st.zs : st.q0, clad: 0, jk: 0 } });
  return { ...RF, RFF, rl, rd, p, quer };
}
export const kamin = (O, D, x, z, h, nr = 230) => {
  const y = D.at(x, z) - 0.4;
  P.chimney(O.g, D.RFF, x, y, z, D.ridge - y + h, O.R(nr), O.st.mat === 'ziegel' ? O.st.bc : O.st.sc);
};
// Tür mit Laterne. Liegt sie am Rand, führen Stufen hinab
export function tuer(O, m, u, w, h, r, { matS = 1, stufe = 1, hell = 1, paint = O.st.pt } = {}) {
  const { g, st } = O;
  phase(() => P.door(g, m, u, r, { w: w - 0.08, h, v: 0.05, paint, frame: st.tc, arch: !!matS, stoneC: st.lt, step: !stufe }), 1)(g);
  if (hell) for (const e of w > 1.7 ? [-1, 1] : [r.is(0.5) ? 1 : -1]) P.lantern(g, m, clamp(u + e * (w / 2 + 0.38), 0.2, m.L - 0.2), 1.85, r);
  g.out.door = stufe ? T.stufen(g, m, u, w + 0.2, 0.03, 0.05, O, st, r) : m.at(u, 0.05, 0.9);
}
// Stufen vom Hof hinab zur Wiese
export function hofstufen(O, x, w, r) {
  const m = wallMap(O.F, -O.L / 2, O.D / 2, O.L / 2, O.D / 2, 0);
  const p = T.stufen(O.g, m, x + O.L / 2, w, 0.03, 0.06, O, O.st, r);
  O.g.out.door = p;
  return p;
}
// Zahl gerundet auf Felder: n gleiche Achsen der Breite nahe b
export const achsen = (L, b) => Math.max(1, Math.round(L / b));
// Offene Halle auf Ständern, x läuft mit dem First. H: Traufe, zu: Seiten mit Brettern oder Mauer (0 offen, 1 zu, 0.5 halbhoch)
export function halle(O, F, L, D, H, { zu = [0, 0, 0, 0], p = 1, hip = 0, ov = 0.5, ox = 0.4, feld = 2.8, nr = 240, mat = 'holz', dachAn = 1, ohne, y0 = 0, w = 0.22, gable = 5, winr = 0, gw = 1 } = {}) {
  const { g, st, R } = O,
    r = R(nr),
    S = rectSides(F, L / 2, D / 2, y0),
    c = () => vary(r, st.tc, 0.12);
  S.forEach((m, s) => {
    const n = achsen(m.L, feld);
    holz(g, () => {
      g.hx(m, -0.06, m.L + 0.06, H - 0.24, H, -0.22, 0.02, c());
      for (let i = 0; i <= n; i++) {
        const u = clamp((i * m.L) / n, w / 2, m.L - w / 2);
        if (i === n || ohne?.(s, i, u)) continue; // die Ecke gehört zur nächsten Seite
        g.hx(m, u - w / 2, u + w / 2, 0.3, H - 0.2, -w, 0, c());
        if (g.lo) continue;
        for (const e of [-1, 1]) {
          if (e < 0 && !i) continue;
          const b = Math.min(0.8, (m.L / n) * 0.36);
          g.beam(m, u + e * w * 0.4, H - 0.26 - b, u + e * (w * 0.4 + b), H - 0.2, 0.13, -w * 0.75, -w * 0.2, c());
        }
      }
      // Kopfband an der rechten Ecke
      if (!g.lo) g.beam(m, m.L - w, H - 0.26 - 0.7, m.L - w - 0.7, H - 0.2, 0.13, -w * 0.75, -w * 0.2, c());
    });
    stein(g, () => {
      for (let i = 0; i < n; i++) if (!ohne?.(s, i, (i * m.L) / n)) g.box(B2.at(m, clamp((i * m.L) / n, w / 2, m.L - w / 2), -w / 2), 0, -0.15, 0, w + 0.18, 0.48, w + 0.18, stoneC(r, st.lt, 0.5));
    });
    if (zu[s]) T.wand(g, m, m.L, 0, zu[s] === 1 ? H - 0.15 : 1.05, mat === 'fach' ? 'putz' : mat, [], st, R(nr + 1, s), mat === 'holz' ? {} : { t: 0.28 });
  });
  if (!dachAn) return { S, y: y0 + H, w: L / 2, d: D / 2, W: L, D };
  const RF = dach(O, F, { y: y0 + H, w: L / 2, d: D / 2, W: L, D }, { p, hip, ov, ox, mat: mat === 'holz' ? 'holz' : mat, nr: nr + 2, gable, winr, gw });
  if (!g.lo)
    for (let i = 1, n = achsen(L, feld); i < n; i++) {
      const x = -L / 2 + (i * L) / n;
      klotz(g, F, x, y0 + H - 0.22, 0, 0.16, 0.2, D - 0.2, c());
      for (const s of [-1, 1]) bar(g, F.p(x, y0 + H - 0.02, s * (D / 2 - 0.2)), F.p(x, RF.ridge - 0.42, s * 0.06), 0.11, c());
    }
  return { ...RF, S, y: y0 + H };
}
// ---------- Rund ----------
// Mauerkörper aus Ziegelringen. prof: [[Halbmesser, Höhe]...], op: [{a Winkel, w, v, h}] Bogenöffnungen
export function ringe(g, f, prof, b, c, r, { op = [], russ = 0, dick = 0.2 } = {}) {
  const N = prof.length - 1,
    dk = c.map((v) => v * 0.42),
    ty = prof[N][1],
    offen = (a, y, R) =>
      op.some((o) => {
        const d = Math.abs(((((a - o.a) % TAU) + TAU * 1.5) % TAU) - Math.PI) * R,
          s = o.v + o.h - o.w / 2;
        return y > o.v && y < o.v + o.h && d < (y < s ? o.w / 2 : Math.sqrt(Math.max(0, (o.w / 2) ** 2 - (y - s) ** 2)));
      });
  for (let i = 0; i < N; i++) {
    const [r0, y0] = prof[i],
      [r1, y1] = prof[i + 1],
      rm = (r0 + r1) / 2,
      k = g.lo ? 12 : Math.max(8, Math.round((TAU * rm) / b)),
      m = { at: (u, v, o) => ((t) => f.p(Math.sin(u) * (lerp(r0, r1, t) + o), y0 + (y1 - y0) * t, Math.cos(u) * (lerp(r0, r1, t) + o)))(v) },
      dunkel = russ * clamp((y0 / ty - 0.62) / 0.38);
    // Mörtel
    const n = 16;
    for (let j = 0; j < n; j++) {
      const a = (j / n) * TAU,
        e = ((j + 1) / n) * TAU;
      if (offen((a + e) / 2, (y0 + y1) / 2, rm) || offen(a + 0.05, (y0 + y1) / 2, rm) || offen(e - 0.05, (y0 + y1) / 2, rm)) continue;
      g.quad(m.at(a, 0, -0.03), m.at(e, 0, -0.03), m.at(e, 1, -0.03), m.at(a, 1, -0.03), g.lo ? mixc(c, DARK, dunkel) : dk);
    }
    if (g.lo) continue;
    const mk = g.mk,
      se = g.seiten;
    g.mk = M.stone;
    g.seiten = [1, 2, 4];
    for (let j = 0; j < k; j++) {
      const a = ((j + (i % 2) * 0.5) / k) * TAU,
        e = a + TAU / k,
        z = 0.012 / rm;
      if (offen((a + e) / 2, (y0 + y1) / 2, rm)) continue;
      const o = r() * 0.03;
      g.hq(m, a + z, e - z, a + z, e - z, 0.03, 0.97, -dick, o, stoneC(r, mixc(c, DARK, dunkel * r.r(0.7, 1)), 0.42), 0, o, 0, 1);
    }
    g.seiten = se;
    g.mk = mk;
  }
}
// Profil aus Stützpunkten [[Radius, Höhe]...] in Lagen der Höhe s
export function profil(p, s) {
  const o = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b] = [p[i], p[i + 1]],
      n = Math.max(1, Math.round(hyp(b[0] - a[0], b[1] - a[1]) / s));
    for (let k = i ? 1 : 0; k <= n; k++) o.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
  }
  return o;
}
// Vieleckiger Bau: N Seiten, hs Höhen. fen und extra wie beim Baukörper, die Seite 0 schaut nach vorn
export function rundbau(O, F, rad, N, hs, mats, { fen = () => null, extra = () => [], nr = 250, ecken = 1, gesims = 1, y0 = 0, weg = () => 0 } = {}) {
  const { g, R, st, ctx } = O,
    L = 2 * rad * Math.tan(Math.PI / N),
    S = [...Array(N)].map((_, s) => wallMap(F.sub(0, 0, 0, (s * TAU) / N), -L / 2, rad, L / 2, rad, 0));
  let y = y0;
  hs.forEach((h, i) => {
    S.forEach((m, s) => {
      if (weg(i, s)) return;
      const f = fen(i, s, m),
        r = R(nr, i, s);
      T.geschoss(g, m, L, y, h, { mat: mats[i], st: { ...st, gf: mats[i] === 'fach' ? st.tc : st.lt }, r, ctx, n: 1, blind: f ? null : () => 1, fen: { w: Math.min(0.7, L - 0.45), h: 1, ...f }, extra: extra(i, s, m, y), ecken: 0 });
      if (ecken && mats[i] !== 'fach' && !g.lo) {
        if (N <= 8) for (const u of [0, L]) P.quoins(g, m, u, u ? -1 : 1, y + 0.02, y + h - 0.02, st.lt, r, { o1: 0.08, w: [0.13, 0.22], h: 0.5 });
      }
      if (i && gesims) sims(g, m, y, 0, L, 0.15, st.lt, r);
    });
    y += h;
  });
  return { S, L, y, rad };
}
// Kegelstumpf aus Dachreihen über N Seiten: Halbmesser r0 in Höhe y0 bis r1 in Höhe y1
export function schirm(O, F, N, r0, y0, r1, y1, r, { kind = O.st.rk, col = O.st.rc, weg = () => 0 } = {}) {
  const { g } = O,
    T2 = Math.tan(Math.PI / N),
    S = hyp(r0 - r1, y1 - y0),
    [c, s] = [(r0 - r1) / S, (y1 - y0) / S],
    al = g.dach,
    gr = g.gross;
  g.dach = 1;
  g.gross = g.lo ? 2.2 : clamp(Math.sqrt(r0 / 3.2), 1, 1.45);
  for (let i = 0; i < N; i++) {
    if (weg(i)) continue;
    const e = F.sub(0, 0, 0, (i * TAU) / N),
      m = { at: (u, v, o) => e.p(u - r0 * T2, y0 + v * s + o * c, r0 - v * c + o * s) };
    P.tiles(g, m, S, (v) => [v * c * T2, (2 * r0 - v * c) * T2], kind, col, r);
    // Grat
    if (!g.lo)
      holz(g, () => {
        const n = Math.max(2, Math.round(S / 0.5));
        for (let k = 0; k < n; k++) {
          const q = (t) => {
            const R = lerp(r0, r1, t) / Math.cos(Math.PI / N);
            return F.p(Math.sin(((i + 0.5) * TAU) / N) * R, lerp(y0, y1, t) + 0.05, Math.cos(((i + 0.5) * TAU) / N) * R);
          };
          bar(g, q(k / n), q(Math.min(1, (k + 1.08) / n)), 0.17, vary(r, kind === 'ziegel' ? col : mixc(col, DARK, 0.25), 0.1), 0.09, kind === 'stroh' ? M.wood : M.tile);
        }
      });
  }
  g.dach = al;
  g.gross = gr;
}
// ---------- Glut und Licht ----------
export function flammen(g, p, b, h, n, r, s = 0.24) {
  for (let i = 0; i < n; i++) g.leaf([p[0] + r.r(-b, b), p[1] + r() * h, p[2] + r.r(-b, b)], s, [0, 1, 0], r.p(GLUT), K.fire);
}
// Glühendes Loch in einer Wand mit Steinbogen: Mitte u, Schwelle v
export function glutloch(g, m, u, v, w, h, r, c, { R = 4.5, bank = 1, tiefe = 0.02, ring = 0.2, feuer = 1 } = {}) {
  const A = P.mkArch(w),
    sp = v + h - A.rise;
  g.hx(m, u - w / 2, u + w / 2, v, sp, tiefe - 0.03, tiefe, hex(0x5a1c08), K.fire);
  g.arc(m, u, sp, 0, w / 2, 0, Math.PI, 6, tiefe - 0.03, tiefe, hex(0x5a1c08), K.fire);
  g.hx(m, u - w * 0.42, u + w * 0.42, v + 0.01, v + h * 0.28, tiefe, tiefe + 0.03, HEISS, K.fire);
  g.hx(m, u - w * 0.3, u + w * 0.3, v + h * 0.28, v + h * 0.5, tiefe, tiefe + 0.02, hex(0xd8430c), K.fire);
  for (let i = 0, n = Math.round(6 + w * 9); i < n; i++) g.leaf(m.at(u + r.r(-0.36, 0.36) * w, v + 0.08 + r() * h * 0.42, tiefe + 0.05), 0.22, [0, 0.4, 1], r.p(GLUT), K.fire);
  const k = () => stoneC(r, c, 0.5);
  if (ring) {
    A.ring(g, m, u, sp, ring, -0.1, 0.15, k);
    stein(g, () => {
      for (const s of [-1, 1]) for (let i = 0, n = Math.max(1, Math.round((sp - v) / 0.28)); i < n; i++) g.hx(m, u + s * (w / 2 + ring / 2) - ring / 2, u + s * (w / 2 + ring / 2) + ring / 2, lerp(v, sp, i / n) + 0.006, lerp(v, sp, (i + 1) / n) - 0.006, -0.1, 0.13 + r() * 0.03, k());
      if (bank) g.hx(m, u - w / 2 - 0.3, u + w / 2 + 0.3, v - 0.14, v, -0.05, 0.36, k());
    });
  }
  const p = m.at(u, v, 0.9);
  g.out.lamps.push([p[0], p[2], R, p[1]]);
  if (feuer) g.out.fire.push([...m.at(u, v + h * 0.3, 0.25), 0]);
}
// Feld, das abends warm leuchtet
export function schein(g, m, u0, u1, v0, v1, o, c = SCHEIN) {
  g.quad(m.at(u0, v0, o), m.at(u1, v0, o), m.at(u1, v1, o), m.at(u0, v1, o), c, K.glow, null, 0.2);
}
// Offener Raum hinter einer Öffnung: Boden, Rückwand, Seiten. t Tiefe
export function nische(g, m, u, v, w, h, t, c, licht = 0) {
  const a = u - w / 2 - 0.02,
    b = u + w / 2 + 0.02,
    q = (...l) => g.quad(...l.map((p) => m.at(...p)), c, 0, m.at(u, v + h / 2, -t - 3)),
    d = c.map((x) => x * 0.6);
  g.quad(m.at(a, v, -t), m.at(b, v, -t), m.at(b, v + h, -t), m.at(a, v + h, -t), c);
  g.quad(m.at(a, v, 0), m.at(a, v, -t), m.at(a, v + h, -t), m.at(a, v + h, 0), d);
  g.quad(m.at(b, v, -t), m.at(b, v, 0), m.at(b, v + h, 0), m.at(b, v + h, -t), d);
  g.quad(m.at(a, v, 0), m.at(b, v, 0), m.at(b, v, -t), m.at(a, v, -t), d);
  g.quad(m.at(a, v + h, -t), m.at(b, v + h, -t), m.at(b, v + h, 0), m.at(a, v + h, 0), d);
  void q;
  if (licht) {
    schein(g, m, u - w * 0.42, u + w * 0.42, v + h * 0.12, v + h * 0.92, -t + 0.015, mixc(c, SCHEIN, 0.6));
    const p = m.at(u, v + h * 0.6, 0.4);
    g.out.lamps.push([p[0], p[2], licht, p[1]]);
  }
}
// ---------- Bewegtes ----------
// Teil mit eigenem Netz: bau(g, Rahmen), tun(Netz, Zeit, dt, Versatz). Im Bildchen steht es still
export function teil(O, f, bau, tun) {
  if (O.ctx.pic) return bau(O.g, f);
  const w = new G(3);
  w.lo = O.g.lo;
  bau(w, new Frame());
  const o = w.geometry();
  o.userData.tief = -99;
  O.g.out.anim.push({ k: 'teil', g: o, p: [f.x, f.y, f.z], r: f.r, f: tun });
}
export const RAHMEN = 1;
// ---------- Kessel ----------
// Kupferner Braukessel auf gemauertem Herd. Liefert die Höhe des Halses
export function kessel(O, f, R, r, { rohr = 0, feuer = 0 } = {}) {
  const { g, st } = O,
    c = r.p(KUPFER),
    hell = mixc(c, [1, 0.85, 0.6], 0.35),
    hh = R * 0.75,
    k = 14;
  if (g.lo) g.cyl(f, 0, 0, 0, R * 1.1, R * 1.1, hh, 10, st.bc);
  else ringe(g, f, profil([[R * 1.12, 0], [R * 1.1, hh]], 0.26), 0.42, st.bc, r);
  stein(g, () => g.cyl(f, 0, hh, 0, R * 1.2, R * 1.16, 0.1, k, vary(r, st.lt, 0.05)));
  const y = hh + 0.1,
    pr = [[0.98, 0], [1.04, 0.16], [1.0, 0.42], [1.05, 0.46], [1.03, 0.5], [0.94, 0.66], [0.72, 0.9], [0.42, 1.08], [0.24, 1.18], [0.2, 1.36], [0.26, 1.4], [0.2, 1.44]];
  dreh(g, f, pr.map(([a, b]) => [a * R, y + b * R]), g.lo ? 10 : 18, (i, j) => (i === 2 || i === 3 || i === 9 || i === 10 ? hell : vary(r, mixc(c, hell, 0.25 + 0.3 * Math.sin(j * 1.1)), 0.07)));
  if (!g.lo) {
    // Nieten und Mannloch
    for (let i = 0; i < 16; i++) g.box(f.sub(0, 0, 0, (i / 16) * TAU), 0, y + 0.45 * R, R * 1.05, 0.045, 0.045, 0.05, hell);
    const m = f.sub(0, y + 0.76 * R, R * 0.84);
    g.cyl({ ...m, p: (a, b, d) => m.p(a, d * 0.5 + b * 0.72, b * 0.62 - d * 0.6) }, 0, 0, 0, R * 0.24, R * 0.22, 0.09, 10, hell);
  }
  if (feuer) glutloch(g, wallMap(f, -0.6, R * 1.12, 0.6, R * 1.12, 0), 0.6, 0.1, Math.min(0.5, R * 0.6), Math.min(0.5, hh * 0.8), r, st.lt, { R: 4, bank: 0, ring: 0.13, tiefe: 0.05 });
  const top = y + 1.44 * R;
  if (rohr) g.cyl(f, 0, top - 0.05, 0, R * 0.2, R * 0.16, rohr - top, 9, c, 0, false);
  return top;
}
// Fass, liegend mit dem Deckel nach +z, R Halbmesser, L Länge
export function riesenfass(O, f, R, L, r, { n = 16, c = O.st.wc, ohneDeckel = 0 } = {}) {
  const { g, st } = O,
    k = [[0.88, -0.5], [0.97, -0.22], [1, 0], [0.97, 0.22], [0.88, 0.5]],
    P2 = (a, e, o = 0) => f.p(Math.sin(a) * (R * k[e][0] + o), R + Math.cos(a) * (R * k[e][0] + o), k[e][1] * L);
  g.mk = M.wood;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.012,
      b = ((i + 1) / n) * TAU - 0.012,
      col = vary(r, c, 0.15);
    for (let e = 0; e < 4; e++) g.hex8([P2(a, e, -0.12), P2(b, e, -0.12), P2(b, e + 1, -0.12), P2(a, e + 1, -0.12), P2(a, e), P2(b, e), P2(b, e + 1), P2(a, e + 1)], col, 0, 1);
  }
  g.mk = M.box;
  for (const [t, w] of [[-0.44, 0.88 + 0.03], [-0.25, 0.965], [0.25, 0.965], [0.44, 0.88 + 0.03]])
    for (let i = 0; i < n; i++) {
      const q = (a, o, z) => f.p(Math.sin(a) * (R * w + o), R + Math.cos(a) * (R * w + o), t * L + z),
        [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
      g.hex8([q(a, -0.02, -0.06), q(b, -0.02, -0.06), q(b, -0.02, 0.06), q(a, -0.02, 0.06), q(a, 0.04, -0.06), q(b, 0.04, -0.06), q(b, 0.04, 0.06), q(a, 0.04, 0.06)], IRON, 0, 1);
    }
  // Deckel aus Brettern
  const rd = R * 0.86;
  for (const s of ohneDeckel ? [-1] : [-1, 1]) {
    const m = { at: (u, v, o) => f.p(s * u, R + v, s * (0.44 * L + o)) },
      w = Math.max(5, Math.round(rd * 5));
    g.mk = M.wood;
    for (let i = 0; i < w; i++) {
      const [a, b] = [lerp(-rd, rd, i / w) + 0.006, lerp(-rd, rd, (i + 1) / w) - 0.006],
        h = (x) => Math.sqrt(Math.max(0, rd * rd - x * x)) || 0.01;
      g.hex8([m.at(a, -h(a), -0.05), m.at(b, -h(b), -0.05), m.at(b, h(b), -0.05), m.at(a, h(a), -0.05), m.at(a, -h(a), 0.02), m.at(b, -h(b), 0.02), m.at(b, h(b), 0.02), m.at(a, h(a), 0.02)], vary(r, c, 0.14), 0, 1);
    }
    g.mk = M.box;
  }
  void st;
}
// Glocke mit Zierbändern, hängt am Punkt p und schwingt. s: Halbmesser am Rand
export function glocke(g, p, s, r, { joch = 1, c = BRONZE, schwing = 1, drehung = 0 } = {}) {
  const f = new Frame(p[0], p[1], p[2], drehung),
    i = g.n * 4,
    hell = mixc(c, GOLD, 0.5),
    dk = c.map((v) => v * 0.72),
    pr = [[0.86, -1.86], [1.0, -1.88], [1.01, -1.78], [0.9, -1.62], [0.78, -1.4], [0.7, -1.15], [0.655, -0.9], [0.64, -0.82], [0.63, -0.6], [0.58, -0.42], [0.44, -0.32], [0.2, -0.29], [0.004, -0.28]];
  dreh(g, f, pr.map(([a, b]) => [a * s, b * s]), g.lo ? 10 : 20, (k, j) => (k === 2 || k === 7 || k === 9 ? hell : k === 0 ? dk : vary(r, mixc(c, hell, 0.18 + 0.18 * Math.sin(j * 0.95)), 0.05)));
  g.sphere(f.p(0, -1.86 * s, 0), 0.14 * s, 0.17 * s, 0.14 * s, IRON, 0, 7, 5);
  g.tube(f.p(0, -0.4 * s, 0), f.p(0, -1.8 * s, 0), 0.04 * s, IRON, 5);
  // Krone
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + 0.4;
    g.tube(f.p(Math.sin(a) * 0.22 * s, -0.3 * s, Math.cos(a) * 0.22 * s), f.p(Math.sin(a) * 0.1 * s, -0.04 * s, Math.cos(a) * 0.1 * s), 0.05 * s, c, 5);
  }
  if (joch) klotz(g, f, 0, -0.06 * s, 0, 1.5 * s, 0.26 * s, 0.3 * s, PAL.timber[1]);
  if (schwing) B2.swing(g, i, p, 1.9 * s, schwing);
}
// ---------- Leute bei der Arbeit ----------
// Kleine Figur, 1.7 hoch. re, li: Hände [x, y, z]; art: schurze, kittel, wache. Beine leicht gegrätscht
export function person(g, f, r, { re = [0.28, 0.95, 0.2], li = [-0.28, 0.95, 0.2], art = 'schurze', c = r.p(TUCH), hut = r.i(3), beug = 0, haut = r.p(HAUT) } = {}) {
  if (g.lo) return;
  const hose = r.p([hex(0x5a4632), hex(0x4a4a52), hex(0x6b5a3a)]),
    bz = (y) => beug * Math.max(0, y - 0.8),
    e = { x: f.x, y: f.y, z: f.z, r: f.r, p: (x, y, z) => f.p(x, y, z + bz(y)) },
    k = vary(r, c, 0.08);
  for (const s of [-1, 1]) {
    ast(g, e, [[s * 0.1, 0.8, 0, 0.1], [s * 0.13, 0.42, 0.03 * s, 0.075], [s * 0.14, 0.1, 0.02 * s, 0.055]], 6, hose, { zu: 0 });
    g.box(e, s * 0.14, 0, 0.05 + 0.02 * s, 0.12, 0.1, 0.27, hex(0x3a2a20));
  }
  dreh(g, e, [[0.23, 0.62], [0.19, 0.95], [0.21, 1.25], [0.19, 1.38], [0.07, 1.44], [0.06, 1.52]], 9, (i) => (i === 4 ? haut : i === 0 && art === 'wache' ? k.map((v) => v * 0.7) : k), { qz: 0.72 });
  g.cyl(e, 0, 0.93, 0, 0.195, 0.195, 0.06, 9, hex(0x4a3020), 0, false);
  if (art === 'schurze') {
    const l = [hex(0x8a6a48), LEIN, LEIN][r.i(3)],
      q = (x, y, z) => e.p(x, y, z);
    g.quad(q(-0.17, 0.5, 0.2), q(0.17, 0.5, 0.2), q(0.15, 1.0, 0.15), q(-0.15, 1.0, 0.15), l);
    g.quad(q(-0.15, 1.0, 0.15), q(0.15, 1.0, 0.15), q(0.11, 1.3, 0.165), q(-0.11, 1.3, 0.165), l);
  }
  // Kopf mit Haar oder Kappe
  g.sphere(e.p(0, 1.61, 0.01), 0.095, 0.115, 0.1, haut, 0, 8, 6);
  g.box(e, 0, 1.58, 0.1, 0.03, 0.045, 0.03, haut);
  const haar = r.p([hex(0x4a2c1a), hex(0x8a5a2a), hex(0x2a2422), hex(0x9a9288)]);
  if (art === 'wache') {
    dreh(g, e, [[0.125, 1.6], [0.12, 1.68], [0.07, 1.75], [0, 1.79]], 9, hex(0x9aa0a6));
    g.cyl(e, 0, 1.61, 0, 0.19, 0.15, 0.03, 10, hex(0x8a9096));
    for (const s of [-1, 1]) g.sphere(e.p(s * 0.21, 1.35, 0), 0.09, 0.07, 0.09, hex(0x9aa0a6), 0, 6, 4);
  } else if (hut === 0) {
    g.cyl(e, 0, 1.65, 0, 0.2, 0.19, 0.02, 9, hex(0xb89a5a));
    g.cyl(e, 0, 1.67, 0, 0.11, 0.08, 0.1, 8, hex(0xb89a5a));
  } else if (hut === 1) g.sphere(e.p(0, 1.68, -0.01), 0.115, 0.08, 0.115, LEIN, 0, 8, 5);
  else g.sphere(e.p(0, 1.645, -0.03), 0.103, 0.105, 0.1, haar, 0, 7, 5);
  for (const [h, s] of [[re, 1], [li, -1]]) {
    const a = [s * 0.2, 1.34, 0],
      z = h[2] - bz(h[1]),
      m = [lerp(a[0], h[0], 0.5) + s * 0.07, lerp(a[1], h[1], 0.5) - 0.07, z * 0.5 - 0.04];
    ast(g, e, [[...a, 0.07], [...m, 0.055], [h[0], h[1], z, 0.045]], 6, (i) => (i || art === 'wache' ? k : k), { zu: 0 });
    g.sphere(f.p(...h), 0.05, 0.05, 0.05, haut, 0, 6, 4);
  }
}
// ---------- Ware und Zeug ----------
export function laib(g, f, x, y, z, a, r, s = 1) {
  const c = vary(r, r.p([hex(0xb9732f), hex(0xc98840), hex(0xa5622a), hex(0xd6a35c)]), 0.12),
    e = f.sub(x, y, z, a),
    l = r.is(0.5) ? 1 : 1.5;
  kugel(g, e.p(0, 0.04 * s, 0), 0.15 * s * l, 0.11 * s, 0.13 * s, c, 0, 7);
  if (!g.lo) bar(g, e.p(-0.07 * s * l, 0.125 * s, 0), e.p(0.07 * s * l, 0.125 * s, 0), 0.025, hex(0xe8cf9c));
}
// Brett voller Brote von (−L/2) bis L/2, reihen hintereinander
export function brote(g, f, L, r, { reihen = 2, t = 0.3 } = {}) {
  const n = Math.max(1, Math.floor(L / 0.36));
  for (let j = 0; j < reihen; j++) for (let i = 0; i < n; i++) if (r.is(0.9)) laib(g, f, ((i + 0.5) / n - 0.5) * L, 0, (j - (reihen - 1) / 2) * t, r.r(-0.4, 0.4), r, r.r(0.85, 1.05));
}
// Brezel als Wulst in der Ebene b(u, v), s = halbe Höhe. Halbe Form, die andere Hälfte gespiegelt
const BREZEL = [[0.46, -0.6], [0.16, -0.22], [-0.06, 0.06], [-0.2, 0.42], [-0.46, 0.72], [-0.82, 0.66], [-1.02, 0.24], [-0.92, -0.32], [-0.52, -0.78], [0, -0.94]];
export function brezel(g, b, s, c = GOLD, t = 0.13) {
  const Z = [...BREZEL, ...BREZEL.slice(0, -1).reverse().map(([x, y]) => [-x, y])],
    k = g.lo ? 1 : 2;
  let p = null;
  const n = (Z.length - 1) * k,
    P1 = (i) => Z[clamp(i, 0, Z.length - 1)];
  for (let i = 0; i <= n; i++) {
    const j = Math.min(Z.length - 2, Math.floor(i / k)),
      e = i / k - j,
      [A, B, C, D] = [P1(j - 1), P1(j), P1(j + 1), P1(j + 2)],
      x = (m) => 0.5 * (2 * B[m] + (C[m] - A[m]) * e + (2 * A[m] - 5 * B[m] + 4 * C[m] - D[m]) * e * e + (3 * B[m] - A[m] - 3 * C[m] + D[m]) * e * e * e),
      h = i < n * 0.14 ? 1 : i > n * 0.86 ? -0.6 : 0,
      q = b.at(x(0) * s, x(1) * s, h * t * s);
    if (p) g.tube(p, q, t * s * (0.72 + 0.5 * Math.sin((i / n) * Math.PI)), c, g.lo ? 4 : 6);
    p = q;
  }
}
// Stehende und liegende Fässer
export function fass(g, f, r, k = 1, c = PAL.wood[r.i(3)]) {
  const e = { p: (x, y, z) => f.p(x * k, y * k, z * k) };
  if (g.lo) return g.cyl(f, 0, 0, 0, 0.3 * k, 0.3 * k, 0.76 * k, 7, c);
  P.cask(g, e, r, vary(r, c, 0.12));
}
export function liegefass(g, f, r, k = 1, c = PAL.wood[r.i(3)]) {
  const e = { p: (x, y, z) => f.p(x * k, 0.31 * k + z * k, (y - 0.38) * k) };
  if (g.lo) return g.box(f, 0, 0, 0, 0.6 * k, 0.6 * k, 0.76 * k, c);
  P.cask(g, e, r, vary(r, c, 0.12));
}
// Fassreihe an der Wand auf Lagerbalken, Länge entlang x, Deckel nach +z
export function fasslager(g, f, L, r, { k = 1, lagen = 2 } = {}) {
  const b = 0.66 * k,
    n = Math.max(1, Math.floor(L / b));
  for (const z of [-0.2 * k, 0.2 * k]) klotz(g, f, 0, 0, z, n * b, 0.1, 0.12, PAL.timber[1]);
  for (let j = 0; j < Math.min(lagen, n); j++) for (let i = 0; i < n - j; i++) liegefass(g, f.sub((i - (n - 1 - j) / 2) * b, 0.1 + j * 0.56 * k, 0), r, k);
}
export function holzstoss(g, f, L, H, r) {
  // Scheite mit der Stirn nach +z, Länge entlang x
  const s = 0.17,
    nx = Math.floor(L / s),
    ny = Math.floor(H / 0.15);
  if (g.lo) return g.box(f, 0, 0, 0, L, H, 0.5, PAL.wood[1]);
  g.box(f, 0, 0, -0.03, L - 0.05, H - 0.06, 0.4, PAL.wood[1].map((v) => v * 0.45));
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = (i + 0.5 + (j % 2) * 0.5) * s - L / 2;
      if (x > L / 2 - 0.05 || r.is(0.05)) continue;
      const e = f.sub(x, j * 0.15 + 0.075, 0.2 + r() * 0.05),
        a = r() * 2,
        R = 0.078 * r.r(0.85, 1.12),
        c = vary(r, r.p([hex(0xc9a873), hex(0xb98d54), hex(0xd2ae78)]), 0.14),
        q = (t, z) => e.p(Math.cos(t + a) * R, Math.sin(t + a) * R, z);
      const p = [0, 1.57, 3.14, 4.71];
      g.quad(...p.map((t) => q(t, 0)), c);
      for (let k = 0; k < 4; k++) g.quad(q(p[k], 0), q(p[(k + 1) % 4], 0), q(p[(k + 1) % 4], -0.12), q(p[k], -0.12), PAL.wood[1], 0, e.p(0, 0, -0.06));
    }
}
// Gestreiftes Vordach aus Tuch an der Wand m von u0 bis u1
export function markise(g, m, u0, u1, v, t, r, c = r.p(TUCH), h = 0.55) {
  const n = Math.max(2, Math.round((u1 - u0) / 0.34));
  for (let i = 0; i < n; i++) {
    const a = lerp(u0, u1, i / n),
      b = lerp(u0, u1, (i + 1) / n),
      k = i % 2 ? c : LEIN;
    for (let j = 0; j < 3; j++) {
      const q = (e) => [v - h * (e / 3) - 0.07 * Math.sin((e / 3) * Math.PI), 0.05 + t * (e / 3)];
      const [v0, o0] = q(j),
        [v1, o1] = q(j + 1);
      g.quad(m.at(a, v0, o0), m.at(b, v0, o0), m.at(b, v1, o1), m.at(a, v1, o1), k, K.cloth);
    }
    g.quad(m.at(a, v - h, 0.05 + t), m.at(b, v - h, 0.05 + t), m.at(lerp(a, b, 0.85), v - h - 0.2, 0.05 + t), m.at(lerp(a, b, 0.15), v - h - 0.2, 0.05 + t), k, K.cloth);
  }
  for (const u of [u0 + 0.06, u1 - 0.06]) g.tube(m.at(u, v - h - 0.45, 0), m.at(u, v - h, t), 0.025, IRON, 4);
}
// Laterne auf einem Pfosten
export function standlampe(g, f, r, h = 2.2) {
  klotz(g, f, 0, -0.05, 0, 0.12, h, 0.12, PAL.timber[1]);
  P.lantern(g, { at: (u, v, o) => f.p(o, v, u) }, 0, h - 0.45, r);
}
// Freie Plätze im Hof füllen: Liste [Halbmesser, (Rahmen, r) => {}]
export function fuelle(O, pl, r, liste, n, B, y = 0.05) {
  if (O.g.lo) return;
  // Weite Höfe bekommen runde Beete mit Baum und Blumen, sonst wirken sie kahl
  const weit = O.L * O.D - 190;
  if (weit > 0)
    for (let i = 0, m = clamp(Math.round(weit / 42), 1, 7), q = O.R(241); i < m; i++) {
      const R = q.r(1.3, 2),
        p = pl.such(q, R + 0.2, R + 0.2, B);
      if (p) beet(O.g, O.F.sub(p[0], y, p[1], q() * TAU), R, q);
    }
  for (let i = 0; i < n; i++) {
    const [a, fn] = liste[i % liste.length],
      p = pl.such(r, a, a, B);
    if (p) fn(O.F.sub(p[0], y, p[1], r.r(-0.4, 0.4) + (r.i(4) * Math.PI) / 2), r);
  }
}
function beet(g, f, R, r) {
  const n = 12,
    p = (k, q, y) => f.p(Math.sin((k * TAU) / n) * q, y, Math.cos((k * TAU) / n) * q),
    c = hex(0x86a83c);
  for (let i = 0; i < n; i++) {
    const s = stoneC(r, PAL.stone[0], 0.6),
      h = r.r(0.24, 0.32);
    g.quad(p(i, R, 0), p(i + 1, R, 0), p(i + 1, R, h), p(i, R, h), s);
    g.quad(p(i, R, h), p(i + 1, R, h), p(i + 1, R - 0.24, h), p(i, R - 0.24, h), s);
    g.quad(p(i, R - 0.2, 0.2), p(i + 1, R - 0.2, 0.2), p(0, 0, 0.3), p(0, 0, 0.3), vary(r, c, 0.12));
  }
  const kr = R * r.r(0.62, 0.8);
  baum(g, f.sub(0, 0.2, 0), r, r.r(1.7, 2.3), kr, 'linde', Math.round(150 * kr * kr + 110));
  for (let i = 0, a = r() * TAU; i < 5; i++) busch(g, f.p(Math.sin(a + i * 1.26) * R * 0.66, 0.36, Math.cos(a + i * 1.26) * R * 0.66), r.r(0.2, 0.3), r, { n: 12, b: 8 });
}
export const misch = (l, r) => l.map((e) => [e, r()]).sort((a, b) => a[1] - b[1]).map((e) => e[0]);
// Bank ohne Lehne und Tisch, sparsam
export function tafel(g, f, L, r, { krug = 1 } = {}) {
  const c = PAL.wood[r.i(3)];
  for (const z of [-0.22, 0, 0.22]) klotz(g, f, 0, 0.7, z, L, 0.06, 0.21, vary(r, c, 0.12));
  for (const x of [-L * 0.36, L * 0.36]) {
    klotz(g, f, x, 0, 0, 0.09, 0.7, 0.5, vary(r, c, 0.12));
    for (const z of [-0.66, 0.66]) klotz(g, f, x, 0, z, 0.08, 0.42, 0.22, vary(r, c, 0.12));
  }
  for (const z of [-0.66, 0.66]) klotz(g, f, 0, 0.42, z, L, 0.055, 0.27, vary(r, c, 0.12));
  if (g.lo || !krug) return;
  for (let i = 0, n = Math.round(L * 2.2); i < n; i++) {
    const x = r.r(-L / 2 + 0.15, L / 2 - 0.15),
      z = r.r(-0.24, 0.24);
    g.cyl(f, x, 0.76, z, 0.055, 0.05, 0.13, 6, r.p([hex(0xb8a88a), hex(0x8a9aa0), hex(0xa8794a)]), 0, false);
    g.cyl(f, x, 0.87, z, 0.05, 0.055, 0.04, 6, hex(0xf6efdc));
  }
}
