// Baukasten für Apotheke, Bibliothek, Sternwarte, Alchemistenturm, Spital und Theater. +z ist vorn, alles in Metern
import { Frame, K, M, boxMap, wallMap, roundMap, rectSides, phase } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp, local } from './util.js';
import * as P from './parts.js';
import { Spar } from './umland-spar.js';
import { mini } from './props.js';
import { bar, klotz } from './werk-teile.js';
import { loch } from './church.js';
import * as B from './kapelle-teile.js';
import { base, cloth, flat, swing, toPath, paving } from './build2.js';
import { U } from './shade.js';
export const { PAL, IRON, GOLD, DARK, LEAF, FLOWERS } = P;
export const KUPFER = hex(0xb8683c),
  PATINA = hex(0x5f9c88),
  MESSING = hex(0xc9973a),
  LEINEN = hex(0xeee6d2),
  SEIL = hex(0xbfa878),
  PAPIER = hex(0xf1e8d0),
  SAEFTE = [hex(0x4fd06a), hex(0xe0563c), hex(0x4aa8e8), hex(0xf0b43a), hex(0xb265e0), hex(0x3fd0c0)],
  EINBAND = [hex(0x8f2f28), hex(0x2f5d6f), hex(0x5a6f34), hex(0xb9862f), hex(0x5d3a63), hex(0x7a4a2c), hex(0xd8c8a0), hex(0x27405f)];
export const nacht = () => U.uNight.value;
export const wind = () => U.uWind.value;
// Bauplan und Aussehen
function plan(it, ctx, nr, roofs) {
  const g = new Spar(it.seed, ctx.lo),
    R = (...a) => rng(it.seed, nr, ...a),
    st = B.aussehen(it, R, roofs);
  g.flach = true;
  g.weit = clamp(Math.sqrt(it.r ? 0 : it.w * it.d) / 14, 1, 1.6); // sehr große Häuser: alles etwas weiter gestellt
  g.gross = ctx.lo ? 2 : clamp(1.08 + (it.r ? it.r * it.r * 4 : it.w * it.d) / 420, 1.15, 1.6);
  g.fm = { rs: R(95).i(3), rp: R(96).p([0, 0, 4, 1]), sd: it.seed };
  st.bs = R(97).i(12);
  return { g, R, st };
}
// Rechteckiger Grund: Sockel über die ganze Fläche, F zeigt mit +z zum Weg
export function anfang(it, ctx, nr, roofs) {
  const { g, R, st } = plan(it, ctx, nr, roofs),
    near = toPath(it, ctx),
    s = near ? near.s : 0,
    y0 = flat(it, ctx),
    [w, d] = s % 2 ? [it.d, it.w] : [it.w, it.d],
    F = new Frame(it.x, y0, it.z, (it.rot || 0) + (s * Math.PI) / 2);
  base(g, F, w, d, ctx.ymin, y0, st.sc, R(98));
  return { g, R, st, F, w, d, y0, near };
}
// Runder Grund: vorn liegt der Weg, sonst die Blickseite
export function anfangRund(it, ctx, nr, roofs) {
  const { g, R, st } = plan(it, ctx, nr, roofs),
    n = ctx.nearPath(it.x, it.z),
    a = n && n.d < 14 ? Math.atan2(n.x - it.x, n.z - it.z) : it.rot || 0;
  return { g, R, st, F: new Frame(it.x, ctx.y0, it.z, a), y0: ctx.y0, lo: ctx.ymin - ctx.y0 - 0.5 };
}
// Stufen vom Sockel auf die Wiese, m = Außenkante
export const treppe = (g, ctx, m, u, w, y0, st, r, v = -0.02, o = 0.1) => B.treppe(g, ctx, m, u, w, v, o, y0, st.lt, r);
export const holz = (g, f) => {
  const k = g.mk;
  g.mk = M.wood;
  f();
  g.mk = k;
};
export const steinig = (g, f) => {
  const k = g.mk;
  g.mk = M.stone;
  f();
  g.mk = k;
};
// Rückseiten von allem, was f in eine Wand steckt, bleiben weg
export function inWand(g, y, f) {
  const w = g.wand;
  g.wand = y;
  f();
  g.wand = w;
}
export const hoeher = (m, v) => (v ? { ...m, at: (a, b, o) => m.at(a, b + v, o) } : m);
// ---------- Wände ----------
// win(i, u, Breite) liefert {w, h, v, kind, ...} oder nichts. door = {u, w}: dort bleibt die Wand geschlossen
export function wand(g, m0, H, { mat, st, r, n = 0, v = 0, win = null, door = null, ctx = null, ecken = true, band = true, bs = st.bs }) {
  const m = hoeher(m0, v),
    L = m.L,
    k = n || Math.max(1, Math.round(L / 1.75)),
    bw = L / k,
    fach = mat === 'fach',
    q = rng(r.i(1e6)),
    fe = [],
    bays = [];
  for (let i = 0; i < k; i++) {
    const u = (i + 0.5) * bw,
      zu = (door && Math.abs(u - door.u) < door.w / 2 + 0.6) || (ctx && ctx.hit(...m.at(u, 1.3, 0.7))),
      f = !zu && win?.(i, u, bw);
    if (f) fe.push({ u, w: Math.min(0.8, bw * 0.56), h: Math.min(1.2, H - 1.35), v: 0.92, kind: 'rect', ...f });
    bays.push({ w: bw, u, blank: !f, sill: f ? (f.v ?? 0.92) : 0.92 });
  }
  const tief = !fach && mat !== 'holz' && !g.leicht;
  B.wand(g, m, 0, H, tief ? fe.map((f) => (f.kind === 'rect' ? { u: f.u, v: f.v, w: f.w, h: f.h } : loch(f.u, f.v, f.w, f.h, f.kind === 'gothic' ? 0.42 : 0))) : [], st, mat, r);
  if (fach) P.timber(g, m, L, H, bays, st.tc, q, bs, door);
  for (const f of fe) {
    const { u, v: y, w, h, ...o } = f;
    P.win(g, m, u, y, w, h, q, { frame: fach || mat === 'holz' ? st.tc : st.lt, sh: fach || mat === 'holz' ? 0 : 0.075, deep: tief ? 0.12 : 0, ...o });
  }
  if (ecken && !fach && mat !== 'holz' && !g.leicht) for (const e of [0, L]) P.quoins(g, m, e, e ? -1 : 1, 0.04, H - 0.14, st.lt, q, { o1: 0.1, w: [0.24, 0.4], h: 0.42 });
  if (mat === 'holz') for (const e of [0, L]) g.hx(m, e - 0.09, e + 0.09, 0, H, -0.05, 0.09, st.tc);
  if (band && !fach) g.hx(m, -0.05, L + 0.05, H - 0.15, H, -0.05, 0.12, mat === 'holz' ? st.tc : st.lt);
  return fe;
}
// Haus aus Geschossen. hs Höhen, ms Werkstoffe, vor = Überstand der oberen Geschosse, win(s, k, i, u, bw)
export function haus(g, F, { L, D, hs, ms, st, R, ctx, vor = 0, y = 0, win, door = null, zu = [], ecken = true, bw = 1.75 }) {
  let hw = L / 2,
    hd = D / 2;
  const S0 = rectSides(F, hw, hd, y);
  hs.forEach((h, k) => {
    if (k === 1 && vor) {
      hw += vor;
      hd += vor;
    }
    inWand(g, F.y + y + h - 0.02, () =>
      rectSides(F, hw, hd, y).forEach((m, s) => {
        if (zu[s]) return;
        wand(g, m, h, { mat: ms[Math.min(k, ms.length - 1)], st, r: R(20, k, s), n: Math.max(1, Math.round(m.L / bw / g.weit)), win: win && ((i, u, b) => win(s, k, i, u, b, m.L)), door: !k && door?.s === s ? door : null, ctx, ecken });
        if (k === 1 && vor)
          holz(g, () => {
            for (let u = 0.2; u < m.L; u += 0.7) g.hx(m, u - 0.07, u + 0.07, -0.18, 0, -vor - 0.1, 0.02, vary(R(21, s), st.tc, 0.12));
            g.hx(m, -0.02, m.L + 0.02, -0.03, 0.05, -vor - 0.05, 0.03, st.tc);
          });
      }),
    );
    y += h;
  });
  return { y, hw, hd, S: S0, O: rectSides(F, hw, hd, y) };
}
// Satteldach. quer: First entlang z
export function dach(g, F, { hw, hd, y, st, quer = false, ...o }) {
  const f = quer ? F.sub(0, 0, 0, Math.PI / 2) : F;
  return P.gableRoof(g, f, { L: 2 * (quer ? hd : hw), D: quer ? hw : hd, y, kind: st.rk, col: st.rc, mat: 'putz', pc: st.pc, tc: st.tc, winr: 0, style: st.bs, ov: 0.42, ox: 0.38, ...o });
}
// Tür samt Stufen und Laterne
export function eingang(g, ctx, m, u, st, r, { w = 1.05, h = 2.05, arch = true, licht = 1, y0, v = 0, hof = false, ...o } = {}) {
  const tp = !hof && treppe(g, ctx, m, u, w, y0, st, r);
  P.door(g, m, u, r, { w, h, v, paint: st.pt, frame: st.tc, arch, stoneC: st.lt, step: !tp, roofC: st.rk === 'stroh' ? undefined : st.rc, ...o });
  if (licht) P.lantern(g, m, u + licht * (w / 2 + 0.5), 1.65, r);
}
// ---------- Kleinteile ----------
// Kräuterbund, hängt kopfüber
const KRAUT = [hex(0x7f9a5a), hex(0x8a7ab8), hex(0xb9a45a), hex(0x5f7f45), hex(0xb0604a), hex(0x9aa88a)];
export function bund(g, p, r, l = 0.4) {
  const c = r.p(KRAUT);
  g.tube(p, [p[0], p[1] - l * 0.5, p[2]], 0.014, SEIL, 3);
  for (let i = 0; i < 8; i++) {
    const t = r();
    g.leaf([p[0] + r.r(-0.1, 0.1) * (0.4 + t), p[1] - 0.1 - t * l, p[2] + r.r(-0.1, 0.1) * (0.4 + t)], 0.17, [r.r(-1, 1), 0.3, r.r(-1, 1)], vary(r, c, 0.25), K.cloth);
  }
}
export function leine(g, a, b, r, d = 0.42, l = 0.4) {
  const L = hyp(b[0] - a[0], b[2] - a[2]),
    n = Math.max(1, Math.round(L / (g.leicht ? d * 2.5 : d)));
  g.tube(a, b, 0.018, PAL.wood[1], 3);
  for (let i = 0; i < n; i++) if (!r.is(0.1)) bund(g, [0, 1, 2].map((k) => lerp(a[k], b[k], (i + 0.5) / n)), r, l * r.r(0.8, 1.2));
}
// Glaskolben: leuchtet abends in seiner Farbe, immer = kräftig, auch am Tag
export function kolben(g, p, s, r, c = r.p(SAEFTE), k = r.i(3), immer = false) {
  const f = new Frame(p[0], p[1], p[2]),
    a = K.fire,
    n0 = g.n,
    gl = hex(0xd6e6e2);
  c = c.map((v) => v * (immer ? 0.8 : 0.42));
  if (k === 0) {
    g.sphere(f.p(0, s * 0.42, 0), s * 0.4, s * 0.4, s * 0.4, c, a, 6, 4);
    B.ruhig(g, n0);
    g.cyl(f, 0, s * 0.76, 0, s * 0.12, s * 0.1, s * 0.42, 5, gl, 0, false);
  } else if (k === 1) {
    g.cyl(f, 0, 0, 0, s * 0.42, s * 0.12, s * 0.7, 6, c, a, false);
    B.ruhig(g, n0);
    g.cyl(f, 0, s * 0.68, 0, s * 0.12, s * 0.11, s * 0.36, 5, gl, 0, false);
  } else {
    g.cyl(f, 0, 0, 0, s * 0.26, s * 0.26, s * 0.72, 6, c, a, false);
    B.ruhig(g, n0);
    g.cyl(f, 0, s * 0.72, 0, s * 0.15, s * 0.13, s * 0.2, 5, gl);
  }
  g.cyl(f, 0, s * 1.0, 0, s * 0.13, s * 0.11, s * 0.12, 5, PAL.wood[2]);
}
// Auslage: vorstehendes Fenster mit Brettern voller Dinge. stell(p, i, j) setzt eins davon
export function auslage(g, m, u, v, w, h, r, st, { fach = 2, tief = 0.42, dach = true, stell }) {
  const x0 = u - w / 2,
    x1 = u + w / 2;
  holz(g, () => {
    g.hx(m, x0 - 0.08, x1 + 0.08, v - 0.12, v, 0, tief + 0.08, vary(r, st.tc, 0.1));
    for (const e of [x0, x1]) for (const z of [0.06, tief]) g.hx(m, e - 0.045, e + 0.045, v, v + h, z - 0.05, z + 0.04, vary(r, st.pt, 0.08));
    g.hx(m, x0 - 0.08, x1 + 0.08, v + h, v + h + 0.12, 0, tief + 0.08, vary(r, st.pt, 0.08));
    for (const e of [-1, 1]) g.beam({ at: (a, b, o) => m.at(u + e * w * 0.4 + o, b, a) }, 0.02, v - 0.5, tief * 0.8, v - 0.1, 0.08, -0.04, 0.04, st.tc);
    const k = Math.max(1, Math.round(w / 0.45));
    for (let i = 1; i < k; i++) g.hx(m, x0 + (i * w) / k - 0.016, x0 + (i * w) / k + 0.016, v, v + h, tief - 0.02, tief + 0.015, st.pt);
    for (let j = 1; j < fach; j++) g.hx(m, x0, x1, v + (j * h) / fach - 0.03, v + (j * h) / fach, 0.02, tief - 0.04, vary(r, st.wc, 0.1));
  });
  // warme Rückwand, leuchtet abends
  g.quad(m.at(x0, v, 0.1), m.at(x1, v, 0.1), m.at(x1, v + h, 0.1), m.at(x0, v + h, 0.1), hex(0x5a4630), K.glow, null, 0.3);
  if (stell)
    for (let j = 0; j < fach; j++) {
      const n = Math.max(2, Math.round(w / 0.27));
      for (let i = 0; i < n; i++) stell(m.at(x0 + ((i + 0.5) * w) / n, v + (j * h) / fach + 0.005, tief * 0.58), i, j, h / fach);
    }
  if (dach) {
    const y = v + h + 0.12;
    P.tiles(g, { at: (a, b, o) => m.at(x0 - 0.16 + a, y + b * 0.62 + o * 0.75, tief + 0.2 - b * 0.78 + o * 0.6) }, 0.66, () => [0, w + 0.32], st.rk === 'stroh' ? 'schindel' : st.rk, st.rk === 'stroh' ? PAL.schindel[1] : st.rc, r);
  }
}
auslage = phase(auslage, 1);
// Ausleger mit Schild, schwingt im Wind. zeichen(b, F) malt auf die Scheibe
export const schild = phase(function (g, m, u, v, r, st, zeichen, { R = 0.34, l = 0.85, form = r.i(3) } = {}) {
  g.tube(m.at(u, v, 0), m.at(u, v, l + 0.1), 0.028, IRON, 4);
  g.tube(m.at(u, v - 0.5, 0.02), m.at(u, v - 0.03, l * 0.7), 0.02, IRON, 4);
  g.sphere(m.at(u, v, l + 0.12), 0.05, 0.05, 0.05, GOLD, 0, 5, 4);
  const h = m.at(u, v, l * 0.55),
    i = g.P.length / 3,
    c = m.at(u, v - 0.16 - R, l * 0.55),
    q = m.at(u, v - 0.16 - R, l * 0.55 + 1),
    F = new Frame(c[0], c[1], c[2], Math.atan2(q[0] - c[0], q[2] - c[2]) + Math.PI / 2),
    b = boxMap(F);
  for (const e of [-0.6, 0.6]) g.tube(F.p(e * R, R * 0.7, 0), F.p(e * R, R + 0.16, 0), 0.012, IRON, 3);
  holz(g, () => (form === 0 ? g.arc(b, 0, 0, 0, R, 0, TAU, 10, -0.03, 0.03, st.pt) : g.hq(b, -R, R, form === 1 ? -R : -R * 0.7, form === 1 ? R : R * 0.7, form === 1 ? -R : R * 0.95, form === 1 ? R : -R, -0.03, 0.03, st.pt)));
  if (form === 0) g.arc(b, 0, 0, R - 0.03, R + 0.03, 0, TAU, 12, -0.045, 0.045, GOLD);
  zeichen(b, F, R);
  swing(g, i, h, 2 * R + 0.2, 0.7);
}, 2);
// Kupferrohr durch Punkte der Welt, mit Muffen
export function rohr(g, pts, R, r, c = KUPFER, n = 7) {
  for (let i = 0; i < pts.length - 1; i++) {
    g.tube(pts[i], pts[i + 1], R, vary(r, c, 0.08), n);
    if (i) g.sphere(pts[i], R * 1.18, R * 1.18, R * 1.18, vary(r, c, 0.08), 0, 7, 4);
  }
}
// Brüstung oder Geländer auf einer Kante. art 0 Stäbe, 1 Kreuze, 2 Bretter, 3 Docken aus Stein
export function gelaender(g, m, u0, u1, v, st, r, art = 0, H = 0.92) {
  const L = u1 - u0;
  if (L < 0.2) return;
  if (art === 3)
    return steinig(g, () => {
      const n = Math.max(1, Math.round(L / 0.34));
      g.hx(m, u0, u1, v, v + 0.12, -0.12, 0.1, st.lt);
      for (let i = 0; i < n; i++) {
        const p = m.at(u0 + ((i + 0.5) * L) / n, v + 0.12, -0.01),
          f = new Frame(p[0], p[1], p[2]);
        g.cyl(f, 0, 0, 0, 0.05, 0.1, (H - 0.28) * 0.4, 6, st.lt, 0, false);
        g.cyl(f, 0, (H - 0.28) * 0.4, 0, 0.1, 0.05, (H - 0.28) * 0.6, 6, st.lt, 0, false);
      }
      for (let i = 0, k = Math.max(1, Math.round(L / 1.1)); i < k; i++) g.hx(m, u0 + (i * L) / k, u0 + ((i + 1) * L) / k - 0.01, v + H - 0.16, v + H, -0.15, 0.13, vary(r, st.lt, 0.08));
    });
  holz(g, () => {
    g.hx(m, u0, u1, v + H - 0.09, v + H, -0.06, 0.06, vary(r, st.tc, 0.1));
    g.hx(m, u0, u1, v + 0.08, v + 0.15, -0.04, 0.04, vary(r, st.tc, 0.1));
    const n = Math.max(1, Math.round(L / [0.24, 0.95, 0.22][art]));
    for (let i = 0; i < n; i++) {
      const a = u0 + (i * L) / n,
        b = u0 + ((i + 1) * L) / n;
      if (art === 0) g.hx(m, (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, v + 0.15, v + H - 0.09, -0.03, 0.03, vary(r, st.tc, 0.12));
      else if (art === 1) {
        g.beam(m, a, v + 0.15, b, v + H - 0.1, 0.06, -0.03, 0.025, vary(r, st.tc, 0.12));
        g.beam(m, a, v + H - 0.1, b, v + 0.15, 0.06, -0.025, 0.03, vary(r, st.tc, 0.12));
      } else g.hx(m, a + 0.015, b - 0.015, v + 0.12, v + H - 0.09, -0.025, 0.025, vary(r, st.wc, 0.16));
    }
  });
}
// Bücherregal: Rücken an Rücken als Flächen, o = Tiefe, kann nachts leuchten
export function buecher(g, m, u0, u1, v0, v1, o, r, k = K.glow) {
  const n = Math.max(1, Math.round((v1 - v0) / 0.36)),
    h = (v1 - v0) / n;
  g.quad(m.at(u0, v0, o - 0.03), m.at(u1, v0, o - 0.03), m.at(u1, v1, o - 0.03), m.at(u0, v1, o - 0.03), hex(0x3a281a), k, null, 0.3);
  for (let j = 0; j < n; j++) {
    const y = v0 + j * h;
    holz(g, () => g.hx(m, u0, u1, y - 0.02, y + 0.03, o - 0.02, o + 0.05, PAL.wood[1]));
    let u = u0 + 0.02,
      c = r.p(EINBAND);
    while (u < u1 - 0.06) {
      const b = Math.min(u1 - u, r.r(0.075, 0.16) * (g.leicht ? 3 : 1) * g.weit),
        t = r.r(0.62, 0.9) * h;
      if (r.is(0.45)) c = r.p(EINBAND);
      if (!r.is(0.06)) g.quad(m.at(u, y + 0.03, o), m.at(u + b - 0.01, y + 0.03, o), m.at(u + b - 0.01, y + 0.03 + t, o), m.at(u, y + 0.03 + t, o), vary(r, c, 0.2), k, null, 0.3);
      u += b;
    }
  }
}
export function stapel(g, f, r, n = 4) {
  let y = 0;
  for (let i = 0; i < n; i++) {
    const h = r.r(0.06, 0.1),
      e = f.sub(0, y, 0, r.r(-0.5, 0.5));
    g.box(e, 0, 0, 0, 0.36, h, 0.27, r.p(EINBAND));
    g.box(e, 0.014, 0.014, 0.008, 0.35, h - 0.028, 0.27, PAPIER);
    y += h;
  }
  return y;
}
// Offenes Buch, liegt auf (x, y, z) von f
export function aufgeschlagen(g, f, x, y, z, s = 1) {
  for (const e of [-1, 1]) {
    const q = (u, v, w) => f.p(x + e * u * 0.26 * s, y + v * s, z + (w - 0.5) * 0.34 * s);
    g.hex8([q(0, 0, 0), q(1, 0.015, 0), q(1, 0.015, 1), q(0, 0, 1), q(0, 0.035, 0), q(1, 0.055, 0), q(1, 0.055, 1), q(0, 0.035, 1)], PAPIER);
    for (let i = 0; i < 4; i++) g.quad(q(0.15, 0.052, 0.2 + i * 0.18), q(0.85, 0.062, 0.2 + i * 0.18), q(0.85, 0.062, 0.25 + i * 0.18), q(0.15, 0.052, 0.25 + i * 0.18), hex(0x6a5a48), 0, null, 0.3, [0, 1, 0]);
  }
}
// Himmelskugel aus Ringen, eigene Form zum Drehen. S = Halbmesser
export function ringe(g, f, S, y, r, voll = false) {
  const N = 18,
    ring = (R, b, c, at) => {
      for (let i = 0; i < N; i++) {
        const [a, e] = [(i / N) * TAU, ((i + 1) / N) * TAU];
        g.hex8([at(a, R, -b), at(e, R, -b), at(e, R, b), at(a, R, b), at(a, R * 1.07, -b), at(e, R * 1.07, -b), at(e, R * 1.07, b), at(a, R * 1.07, b)], c);
      }
    },
    p = (x, u, z) => f.p(x, y + u, z);
  ring(S, 0.035 * S, GOLD, (a, R, b) => p(Math.cos(a) * R, Math.sin(a) * R, b));
  ring(S * 0.9, 0.03 * S, MESSING, (a, R, b) => p(b, Math.sin(a) * R, Math.cos(a) * R));
  ring(S * 0.86, 0.07 * S, GOLD, (a, R, b) => p(Math.cos(a) * R, Math.cos(a) * R * 0.42 + b, Math.sin(a) * R * 0.95));
  ring(S * 0.8, 0.03 * S, MESSING, (a, R, b) => p(Math.cos(a) * R, b, Math.sin(a) * R));
  g.sphere(p(0, 0, 0), S * (voll ? 0.5 : 0.2), S * (voll ? 0.5 : 0.2), S * (voll ? 0.5 : 0.2), hex(0x35557a), 0, 9, 7);
  if (voll) for (let i = 0; i < 14; i++) {
    const a = r() * TAU,
      b = Math.asin(r.r(-0.9, 0.9)),
      n = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
    g.leaf(p(...n.map((v) => v * S * 0.515)), 0.13 * S, n, GOLD, K.solid);
  }
  g.tube(p(-0.1 * S, -S * 1.06, 0), p(0.1 * S, S * 1.06, 0), 0.02 * S + 0.008, GOLD, 5);
}
// Boden eines Hofs aus Platten
export const platten = (g, F, x0, x1, z0, z1, st, r, s = 0.62, y = 0.045) => paving(g, F, Math.min(x0, x1), Math.max(x0, x1), z0, z1, y, mixc(st.lt, hex(0xa39274), 0.4), r, g.leicht ? s * 2.2 : s);
// Kreis aus Platten
export function rundboden(g, f, R, y, c, r) {
  g.cyl(f, 0, y - 0.09, 0, R, R, 0.08, 18, c.map((v) => v * 0.5));
  const n = Math.max(1, Math.round(R / 0.62));
  for (let j = 0; j < n; j++) {
    const [a, b] = [(R * j) / n, (R * (j + 1)) / n],
      k = Math.max(5, Math.round((TAU * b) / 0.95)),
      o = r();
    for (let i = 0; i < k; i++) {
      const p = (t, q) => f.p(Math.sin(((i + t + o) / k) * TAU) * q, y + 0.002, Math.cos(((i + t + o) / k) * TAU) * q);
      g.quad(p(0.03, a + 0.02), p(0.97, a + 0.02), p(0.97, b - 0.015), p(0.03, b - 0.015), vary(r, c, 0.14), 0, null, null, [0, 1, 0]);
    }
  }
}
// Säule aus Stein auf f, mit Fuß und Kapitell
export function saeule(g, f, x, y, z, R, h, c, r, n = 9) {
  steinig(g, () => {
    g.box(f, x, y, z, R * 2.7, 0.12, R * 2.7, vary(r, c, 0.06));
    g.cyl(f, x, y + 0.12, z, R * 1.25, R * 1.02, 0.12, n, vary(r, c, 0.06), 0, false);
    g.cyl(f, x, y + 0.24, z, R, R * 0.86, h - 0.52, n, vary(r, c, 0.05), 0, false);
    g.cyl(f, x, y + h - 0.3, z, R * 0.88, R * 1.35, 0.16, n, vary(r, c, 0.06), 0, false);
    g.box(f, x, y + h - 0.14, z, R * 2.9, 0.14, R * 2.9, vary(r, c, 0.06));
  });
}
// Eule: s Größe, blickt nach +z
export function eule(g, f, x, y, z, s, c, r) {
  const p = (u, v, w) => f.p(x + u * s, y + v * s, z + w * s);
  g.sphere(p(0, 0.42, 0), 0.3 * s, 0.42 * s, 0.27 * s, c, 0, 8, 6);
  g.sphere(p(0, 0.92, 0.03), 0.25 * s, 0.23 * s, 0.23 * s, c, 0, 8, 6);
  for (const e of [-1, 1]) {
    g.sphere(p(e * 0.1, 0.96, 0.22), 0.09 * s, 0.09 * s, 0.05 * s, GOLD, 0, 7, 4);
    g.sphere(p(e * 0.1, 0.96, 0.262), 0.04 * s, 0.045 * s, 0.025 * s, DARK, 0, 5, 4);
    g.tube(p(e * 0.15, 1.05, 0), p(e * 0.22, 1.27, 0), 0.05 * s, c, 4);
    g.sphere(p(e * 0.28, 0.45, -0.02), 0.08 * s, 0.33 * s, 0.18 * s, c.map((v) => v * 0.82), 0, 6, 5);
  }
  g.tube(p(0, 0.9, 0.24), p(0, 0.82, 0.3), 0.035 * s, GOLD, 4);
}
// Kuppel über Halbmesser R, oben offen bis lr. rippen in dunklerem Ton. Liefert die Höhe des oberen Rands
export function kuppel(g, f, y, R, H, lr, c, r, n = 16, rippen = 8, N = 7) {
  const e = Math.acos(clamp(lr / R)),
    pr = [...Array(N + 1)].map((_, i) => [R * Math.cos((i / N) * e), H * Math.sin((i / N) * e)]);
  g.qk = M.tile;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < n; j++) {
      const q = (a, [b, v]) => f.p(Math.sin((a / n) * TAU) * b, y + v, Math.cos((a / n) * TAU) * b),
        o = (i % 2) * 0.5;
      g.quad(q(j + o, pr[i]), q(j + 1 + o, pr[i]), q(j + 1 + o, pr[i + 1]), q(j + o, pr[i + 1]), vary(r, c, 0.16), 0, f.p(0, y - R * 0.3, 0));
    }
  g.qk = 0;
  for (let k = 0; k < rippen; k++) {
    const a = ((k + 0.5) / rippen) * TAU,
      q = ([b, v]) => f.p(Math.sin(a) * (b + 0.03), y + v + 0.02, Math.cos(a) * (b + 0.03));
    for (let i = 0; i < N; i++) g.tube(q(pr[i]), q(pr[i + 1]), 0.05 + R * 0.008, c.map((v) => v * 0.72), 4);
  }
  return y + pr[N][1];
}
// Laterne auf einer Kuppel: leuchtende Scheiben zwischen Pfosten, spitzer Hut
export function laterne(g, f, y, R, h, c, dc, r, n = 8) {
  g.cyl(f, 0, y - 0.25, 0, R + 0.16, R + 0.13, 0.35, n, c);
  g.cyl(f, 0, y + 0.1, 0, R * 0.92, R * 0.92, h, n, hex(0xf2c878), K.glow, false);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      q = f.p(Math.sin(a) * R, y + 0.1, Math.cos(a) * R);
    g.box(new Frame(q[0], q[1], q[2], f.r + a), 0, 0, 0, 0.1, h, 0.1, c);
  }
  g.cyl(f, 0, y + 0.1 + h, 0, R + 0.14, R + 0.18, 0.1, n, c);
  const H = R * 1.7;
  g.qk = M.tile;
  g.cyl(f, 0, y + h + 0.2, 0, R + 0.16, R * 0.45, H * 0.45, n, dc, 0, false);
  g.cyl(f, 0, y + h + 0.2 + H * 0.45, 0, R * 0.45, 0.04, H * 0.75, n, dc.map((v) => v * 0.94), 0, false);
  g.qk = 0;
  const t = y + h + 0.2 + H * 1.2;
  g.sphere(f.p(0, t, 0), 0.12, 0.12, 0.12, GOLD, 0, 7, 5);
  g.cyl(f, 0, t, 0, 0.03, 0.015, 0.6, 5, GOLD);
  return t + 0.6;
}
// Stern oder Sonne als flaches Zeichen
export function stern(g, b, R, c = GOLD, n = 8, o = 0.04) {
  g.arc(b, 0, 0, 0, R * 0.42, 0, TAU, 8, -o, o, c);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      l = i % 2 ? 0.78 : 1;
    g.beam(b, Math.cos(a) * R * 0.45, Math.sin(a) * R * 0.45, Math.cos(a) * R * l, Math.sin(a) * R * l, R * 0.13, -o, o, c);
  }
}
// Bewegtes Teil: q = Form um ihren Angelpunkt, p = Ort in der Welt
export const teil = (g, q, p, r, f) => g.out.anim.push({ k: 'teil', g: q, p, r, f });
export const licht = (g, p, R = 3) => g.out.lamps.push([p[0], p[2], R, p[1]]);
export { P, B, G_ as G, Spar, Frame, K, M, boxMap, wallMap, roundMap, rectSides, phase, hex, vary, rng, lerp, clamp, TAU, mixc, hyp, local, mini, bar, klotz, loch, cloth, swing };
import { G as G_ } from './geo.js';
