// Bausteine für die Stadtbauten (rathaus.js): Lage am Weg, Wände mit Fenstern, Schmuckgiebel, Zwerchhaus, Türme mit Hauben,
// Freitreppen, Lauben, Uhren mit der Zeit des Dorfs, Wappen, Zunftzeichen und Fahnen
import { G, Frame, wallMap, rectSides, boxMap, M, phase } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc } from './util.js';
import * as P from './parts.js';
import { WL } from './shade.js';
import * as B2 from './build2.js';
import { loch, kreuzblume } from './church.js';
import { umriss } from './speicher-haus.js';
import { sparen, satteldach, kegeldach, zeltdach, schleppdach, gaube, fenster, gemalt } from './rathaus-sparen.js';
export { satteldach, kegeldach, zeltdach, schleppdach, gaube, fenster };
const { PAL, IRON, GOLD, stoneC } = P;
export const KUPFER = [hex(0x5f9a86), hex(0x6fa48c), hex(0x4f8478), hex(0x7f8f6a)],
  LEIN = hex(0xf1e6c8),
  DUNKEL = hex(0x17120f),
  ZIEGEL = [hex(0xa34a34), hex(0x8a4032), hex(0xb0653f), hex(0xb98a50), hex(0x86503c)];
const mit = (mk) => (g, f) => {
  const k = g.mk;
  g.mk = mk;
  f();
  g.mk = k;
};
export const holz = mit(M.wood),
  stein = mit(M.stone);
export const ab = (m, a, b = 0) => ({ ...m, at: (u, v, o) => m.at(u + a, v + b, o) }), // Wandstück ab u = a, v = b
  vor = (m, d) => ({ ...m, at: (u, v, o) => m.at(u, v, o + d) });
// ---------- Lage ----------
// Vorn ist die Seite zum Weg, sonst die erste freie. wasser: ein Ufer zählt wie ein Weg, das Nähere gewinnt. f schaut mit +z dorthin, L ist die Breite vorn, D die Tiefe
export function ort(it, ctx, key, wasser) {
  const R = (...a) => rng(it.seed, key, ...a),
    near = B2.toPath(it, ctx),
    F = new Frame(it.x, 0, it.z, it.rot || 0),
    frei = (s, tief = 0.1) => {
      const h = (s % 2 ? it.w : it.d) / 2,
        e = F.sub(0, 0, 0, (s * Math.PI) / 2);
      return [-0.25, 0, 0.25].every((u) => {
        const p = e.p(u * (s % 2 ? it.d : it.w), 0, h + 1);
        return !ctx.hit(p[0], ctx.y0 + 1, p[2]) && ctx.h(p[0], p[2]) > WL - tief;
      });
    },
    ufer = (s) => {
      const h = (s % 2 ? it.w : it.d) / 2,
        e = F.sub(0, 0, 0, (s * Math.PI) / 2);
      for (let d = 1; d < 12; d += 0.75)
        if ([-0.3, 0, 0.3].filter((u) => ((p) => ctx.h(p[0], p[2]) < WL - 0.05)(e.p(u * (s % 2 ? it.d : it.w), 0, h + d))).length > 1) return d;
      return 99;
    },
    // am Ufer dürfen die Stufen ins Wasser führen
    see = wasser ? [0, 1, 2, 3].filter((s) => frei(s, 1.6)).map((s) => [ufer(s), s]).sort((a, b) => a[0] - b[0])[0] : null,
    s = see && see[0] < Math.min(12, near ? near.d : 99) ? see[1] : near && frei(near.s) ? near.s : ([0, 2, 1, 3].find((s) => frei(s)) ?? 0),
    L = s % 2 ? it.d : it.w,
    D = s % 2 ? it.w : it.d,
    g = new G(it.seed),
    y0 = B2.ebene(it, ctx) + 0.04,
    f = new Frame(it.x, y0, it.z, (it.rot || 0) + (s * Math.PI) / 2);
  g.fm = { rs: R(90).i(5), rp: R(91).is(0.3) ? 1 + R(91, 1).i(4) : 0, sd: it.seed };
  g.uhren = [];
  sparen(g, L * D, ctx.lo);
  g.grob = clamp(Math.sqrt((L * D * (1 + (it.h || 2))) / 215), 1.05, 1.75); // große Bauten aus größeren Steinen
  return { g, R, f, L, D, y0, tief: ctx.ymin - y0, gy: (p) => ctx.h(p[0], p[2]) - y0 };
}
// ---------- Aussehen ----------
export function stil(it, R, { roofs = ['ziegel', 'ziegel', 'schiefer', 'schindel'], mat }) {
  const rk = it.roof || R(100).p(roofs),
    sc = PAL.stone[R(101).i(5)],
    pc = it.wc ? PAL.plaster[(it.wc - 1) % 8] : R(103).p(PAL.plaster),
    tc = PAL.timber[R(104).i(5)],
    bc = R(105).p(ZIEGEL),
    lt = mixc(sc, PAL.plaster[3], 0.45);
  return {
    mat,
    rk,
    rc: it.rc ? PAL[rk][(it.rc - 1) % 5] : R(102).p(PAL[rk]),
    sc,
    lt,
    pc,
    tc,
    bc,
    wc: R(106).p(PAL.wood),
    pt: R(107).p(PAL.paint),
    pt2: R(108).p(PAL.paint),
    ku: R(109).p(KUPFER),
    q0: R(110).i(3), // Mauerart
    zs: R(111).is(0.3) ? 4 : 3, // Ziegel, manchmal mit Steinlagen
    bs: R(112).p([0, 1, 2, 4, 5, 6, 7, 8, 10]),
    lade: R(113).i(8), // Muster der Läden, 7 = Bretter
    X: { bl: 1 + R(114).i(7), tw: R(115).r(0.15, 0.19), to: 0.06, inf: 0, orn: R(116).i(7), pc, bc, sc, js: it.seed },
    gf: mat === 'fach' ? tc : lt,
  };
}
// ---------- Wände ----------
export function wand(g, m, L, v0, v1, mat, ops, st, r, o = {}) {
  if (g.lo) return gemalt(g, m, L, v0, v1, mat, ops, st, r);
  g.fuge = (o.t ?? 0) < 0.29; // hinter dünnen Mauern sieht niemand die Fugen von innen
  if (mat === 'stein') {
    const { row, len, ...a } = [{ row: 0.29, len: 0.54 }, { row: 0.37, len: 0.8, rough: 0.3, tint: 0.45 }, { row: 0.265, len: 0.44, bev: 0.05, rough: 1.2, tint: 0.85 }][st.q0],
      k = L > 3 ? g.grob * (g.fern ? 1.12 : 1) : 1;
    P.stone(g, m, L, v0, v1, ops, st.sc, r, { ...a, row: row * k, len: len * k, ...o });
  }
  else if (mat === 'ziegel') P.mauer(g, m, L, v0, v1, ops, st.sc, r, { st: st.zs, bc: st.bc, ...o });
  else if (mat === 'holz') P.boards(g, m, L, v0, v1, ops, st.wc, r, o);
  else P.plaster(g, m, L, v0, v1, ops, st.pc, r, 9, o.t ?? 0.25, st.sc, mat === 'fach' ? 0 : 0.35);
  g.fuge = false;
}
export function sims(g, m, v, a, b, o, c, r, h = 0.16) {
  stein(g, () => {
    for (let u = a - o * 0.6, e = b + o * 0.6; u < e - 0.05; ) {
      let z = u + r.r(0.8, 1.5);
      if (e - z < 0.5) z = e;
      const k = stoneC(r, c, 0.35);
      g.hq(m, u + 0.004, z - 0.004, u + 0.004, z - 0.004, v - h * 0.55, v, -0.05, o * 0.55, k, 0, o);
      g.hx(m, u + 0.004, z - 0.004, v, v + h * 0.45, -0.05, o, k);
      u = z;
    }
  });
}
// Ein Geschoss einer Wand mit n gleichmäßigen Fenstern oder freien achsen [{u, v, w, h, kind, mull, bw}]. zu(u, w): dort kein Fenster.
// extra: weitere Öffnungen (Türen, Luken), ecken: Ecksteine, auch [links, rechts]
export function geschoss(g, m, L, v0, h, { mat, st, r, ctx, n = 1, fen = {}, zu, extra = [], ecken = 1, achsen, blind }) {
  const nb = Math.max(1, n),
    bw = L / nb,
    fach = mat === 'fach',
    { v = 0.95, kind = fach || mat === 'holz' ? 'rect' : 'arch', cols = 2, mull, box = 0, paint = 0, lead, vorhang = 0, glas } = fen,
    w = clamp(fen.w ?? 0.85, 0.35, bw - 0.36),
    hh = Math.min(fen.h ?? 1.25, h - v - 0.3),
    l = [],
    bays = [];
  const belegt = (u, w, v, hh) => extra.some((e) => Math.abs(e.u - u) < (e.w + w) / 2 + 0.18 && e.v < v0 + v + hh && e.v + e.h > v0 + v) || zu?.(u, w) || ctx.hit(...m.at(u, v0 + v + 0.4, 0.6));
  if (achsen) for (const a of achsen) {
    const { u, w } = a,
      b = a.kind || kind,
      rund = b === 'round',
      hz = Math.min(a.h, h - a.v - (rund ? 0.2 : 0.3));
    if (w < 0.3 || hz < 0.4 || belegt(u, w, a.v, hz)) continue;
    l.push({ ...a, v: v0 + a.v + (rund ? hz / 2 : 0), h: hz, kind: b, arch: b === 'arch', ...(b === 'gothic' ? loch(u, v0 + a.v, w, hz, 0.42) : {}) });
  }
  else for (let i = 0; i < nb; i++) {
    const u = (i + 0.5) * bw,
      weg = blind?.(i, nb) || belegt(u, w, v, hh);
    if (!weg) l.push({ u, v: v0 + v, w, h: hh, arch: kind === 'arch', ...(kind === 'gothic' ? loch(u, v0 + v, w, hh, 0.42) : {}) });
    bays.push({ w: bw, u, blank: weg, sill: v });
  }
  const deep = fach || (mat === 'holz') ? 0 : 0.15;
  wand(g, m, L, v0, v0 + h, mat, [...extra.filter((e) => !e.zu), ...(deep ? l.filter((o) => o.kind !== 'round') : [])], st, r);
  if (fach) {
    g.wid = (g.wid || 0) + 1;
    const t = extra.find((e) => e.tuer);
    P.timber(g, ab(m, 0, v0), L, h, bays, st.tc, r, st.bs, t && { u: t.u, w: t.w, h: t.h }, st.X);
  } else if (ecken && mat !== 'holz') for (const u of [0, L]) if (ecken.length ? ecken[+!!u] : 1) P.quoins(g, m, u, u ? -1 : 1, v0 + 0.02, v0 + h - 0.02, st.lt, r, { o1: 0.09, ops: l });
  phase(() => {
    for (const o of l) {
      const q = rng(r.i(1e6));
      fenster(g, m, o.u, o.v, o.w, o.h, q, {
        kind: o.kind || kind,
        frame: o.kind === 'round' ? st.lt : st.gf,
        cols: o.w > 1.3 ? 3 : o.w < 0.6 ? 1 : cols,
        mull: o.mull ?? mull,
        deep: o.kind === 'round' ? 0 : deep,
        lead: lead ?? (st.lade % 2 ? M.raute : M.blei),
        sh: fach || mat === 'holz' ? 0 : 0.075,
        paint: paint && q.is(paint) && (o.bw || bw) > o.w * 2 + 0.16 ? st.pt : null,
        sf: st.lade,
        box: o.kind !== 'round' && q.is(box),
        vorhang: q.is(vorhang) && o.kind !== 'round' ? mixc(LEIN, st.pt2, 0.25) : null,
      });
    }
  }, 1)(g);
  return l;
}
// ---------- Giebel ----------
// Schauwand vor dem Dach. art: treppe, volute, welle, spitz. m: Wand, u0: Mitte, y: Traufe, W2: halbe Breite, Hd: Dachhöhe
export function schau(g, m, u0, y, W2, Hd, art, st, R, { mat = st.mat, uhr = 0, ctx, voll = 1, luke = 0 } = {}) {
  const r = R(1),
    n = clamp(Math.round(Hd / 1.45), 2, 5),
    dach = (v) => W2 * (1 - v / Hd) + 0.17;
  let U = [];
  if (art === 'volute') {
    // Stockwerke mit Schnecken an den Seiten
    for (let i = 0; i < n; i++) {
      const [a, b] = [(Hd * i) / n, (Hd * (i + 1)) / n],
        in0 = Math.max(0.42, dach(b) - 0.12);
      for (let k = 0; k < 5; k++) {
        const c = (t) => Math.max(dach(lerp(a, b, t)) + 0.02, lerp(in0, dach(a) + 0.16, (1 - t) ** 2.4));
        U.push([lerp(a, b, k / 5), lerp(a, b, (k + 1) / 5), c(k / 5), c((k + 1) / 5)]);
      }
    }
    for (let k = 0; k < 5; k++) U.push([Hd + k * 0.1, Hd + k * 0.1 + 0.1, 0.5 * Math.sqrt(1 - (k / 5) ** 2), 0.5 * Math.sqrt(Math.max(0.01, 1 - ((k + 1) / 5) ** 2))]);
  } else U = umriss({ gi: art }, W2, Hd);
  const halb = (v) => {
    const s = U.find((q) => v <= q[1]) || U.at(-1);
    return lerp(s[2], s[3], clamp((v - s[0]) / (s[1] - s[0])));
  };
  // Mauer
  const mk = g.mk,
    farbe = mat === 'ziegel' ? st.bc : mat === 'stein' ? st.sc : st.pc;
  g.mk = mat === 'ziegel' ? M.verband : mat === 'stein' ? M.bruch : M.putz;
  g.same = 1;
  for (const [a, b, p, q] of U) g.hq(m, u0 - p, u0 + p, u0 - q, u0 + q, y + a, y + b, -0.34, 0, farbe);
  g.same = 0;
  g.mk = mk;
  const dk = () => stoneC(r, st.lt, 0.4),
    knauf = (u, v, s = 1, k = 0) => {
      const p = m.at(u, y + v, -0.14),
        f = new Frame(...p, 0);
      stein(g, () => g.box(f, 0, 0, 0, 0.26 * s, 0.2 * s, 0.26 * s, dk()));
      if (k) g.cyl(f, 0, 0.2 * s, 0, 0.11 * s, 0.02, 0.75 * s, 4, dk());
      else g.sphere(f.p(0, 0.34 * s, 0), 0.15 * s, 0.17 * s, 0.15 * s, dk(), 0, 7, 5);
    },
    zack = R(2).i(2);
  // Abdeckung
  U.forEach(([a, b, p, q], i) => {
    const nx = U[i + 1];
    if (art === 'treppe') {
      const auf = (u, z) => g.brick(m, u, z, y + b, y + b + 0.13, -0.42, 0.11, dk());
      if (!nx) auf(u0 - p - 0.07, u0 + p + 0.07);
      else for (const k of [-1, 1]) {
        auf(...[u0 + k * (nx[2] - 0.02), u0 + k * (p + 0.07)].sort((x, z) => x - z));
        if (voll) knauf(u0 + k * (p - 0.12), b + 0.12, 0.85, zack);
      }
      return;
    }
    stein(g, () => {
      for (const k of [-1, 1]) {
        const t = 0.1,
          at = (x, v, o) => m.at(u0 + k * x, y + v, o);
        g.hex8([at(p, a, -0.42), at(q, b, -0.42), at(q + t, b + t * 0.6, -0.42), at(p + t, a + t * 0.6, -0.42), at(p, a, 0.11), at(q, b, 0.11), at(q + t, b + t * 0.6, 0.11), at(p + t, a + t * 0.6, 0.11)], dk());
      }
    });
  });
  // Gliederung: Gesimse, Pfeiler, Fenster, Muscheln
  const lv = [...Array(n)].map((_, i) => (Hd * i) / n),
    hl = Hd / n,
    muschel = R(3).i(2);
  lv.forEach((v, i) => {
    const b = halb(v + 0.02);
    if (i || voll) sims(g, m, y + v, u0 - b + 0.02, u0 + b - 0.02, 0.14, st.lt, r, 0.15);
    if (art === 'volute')
      for (const k of [-1, 1]) {
        const x = u0 + k * (b - 0.2);
        stein(g, () => {
          g.arc(m, x, y + v + 0.3, 0.03, 0.12, 0, TAU, 7, 0, 0.14, GOLD);
          g.arc(m, x, y + v + 0.3, 0.15, 0.23, 0, TAU, 9, -0.02, 0.11, st.lt);
        });
        if (voll && i) knauf(u0 + k * (b + 0.06), v + 0.1, 0.8, zack);
      }
    const oben = halb(v + hl * 0.8) - 0.22;
    if (oben < 0.35) return;
    if (i === 0 && uhr) {
      const rr = clamp(Math.min(hl * 0.62, oben * 0.4), 0.42, 0.95);
      uhrwerk(g, vor(m, 0.02), u0, y + v + 0.22 + rr, rr, ctx, st);
      for (const k of [-1, 1]) if (oben > rr + 0.95) fensterchen(u0 + k * lerp(rr + 0.2, oben, 0.5), v, Math.min(0.62, oben - rr - 0.55));
      return;
    }
    if (luke && i < luke) return;
    // jede Reihe anders: dicht, mit blinden Feldern, weit und groß, rund
    const w0 = R(4).i(4),
      wie = (w0 + i * (1 + R(4, 1).i(2))) % 4,
      nw = Math.max(1, Math.floor((oben * 2) / [1.2, 1.15, 1.75, 1.45][wie])),
      wm = Math.min([0.62, 0.62, 0.9, 0.72][wie], (oben * 2) / nw - 0.34);
    for (let j = 0; j < nw; j++) {
      const x = u0 + ((j + 0.5) / nw - 0.5) * oben * 2;
      if (wie === 1 && nw > 2 && (j + (nw >> 1)) % 2) g.hx(m, x - wm / 2, x + wm / 2, y + v + 0.3, y + v + hl - 0.4, 0, 0.025, mixc(farbe, st.lt, 0.5));
      else if (wie === 3 && wm > 0.5 && hl > 1.2 && !g.lo) fenster(g, m, x, y + v + hl * 0.5, wm, wm, r, { kind: 'round', frame: st.lt });
      else fensterchen(x, v, wm);
    }
    stein(g, () => {
      for (let j = 0; j <= nw; j++) {
        const x = u0 + (j / nw - 0.5) * oben * 2;
        g.hx(m, x - 0.09, x + 0.09, y + v + 0.08, y + v + hl - 0.1, -0.03, 0.08, dk());
        g.hx(m, x - 0.13, x + 0.13, y + v + hl - 0.22, y + v + hl - 0.1, -0.03, 0.12, dk());
      }
    });
  });
  function fensterchen(u, v, w) {
    const h = Math.min(hl - 0.62, 1.15);
    if (w < 0.26 || h < 0.35) return;
    fenster(g, m, u, y + v + 0.3, w, h, r, { kind: mat === 'fach' ? 'rect' : 'arch', frame: st.lt, mull: 0, cols: 1 });
    if (muschel && hl > 1.55 && art !== 'treppe') for (let k = 0; k < 5; k++) g.beam(m, u, y + v + h + 0.42, u + Math.cos((k + 0.5) * 0.628) * 0.26, y + v + h + 0.42 + Math.sin((k + 0.5) * 0.628) * 0.24, 0.09, 0, 0.1, st.lt);
  }
  return { top: y + Hd + (art === 'treppe' ? 0.9 : 0.6), halb };
}
// Zwerchhaus: Wand wächst über die Traufe, eigenes Dach läuft quer in das Hauptdach
export function zwerch(g, f, x, zf, w, y, hz, p, st, R, { art = 'treppe', mat = st.mat, uhr = 0, ctx, tiefe, luke = 0, win = 1 } = {}) {
  const r = R(0),
    e = f.sub(x, 0, zf),
    m = wallMap(e, -w, 0, w, 0, 0),
    Hd = p * w,
    fach = art === 'fach';
  if (hz > 0.05) {
    wand(g, m, 2 * w, y - 0.15, y + hz, mat, [], st, r, { t: 0.25 });
    const t = Math.min(tiefe, hz / 0.8 + 0.8);
    for (const k of [-1, 1]) {
      const s = k > 0 ? wallMap(e, w, 0, w, -t, 0) : wallMap(e, -w, -t, -w, 0, 0);
      wand(g, s, t, y - 0.3, y + hz, mat === 'fach' ? 'putz' : mat, [], st, r);
    }
    if (win && hz > 1.5) {
      const n = Math.max(1, Math.round((2 * w) / 1.5));
      for (let i = 0; i < n; i++) if (!(luke && Math.abs((i + 0.5) / n - 0.5) < 0.2)) fenster(g, m, ((i + 0.5) * 2 * w) / n, y + 0.35, Math.min(0.95, (2 * w) / n - 0.35), hz - 0.75, r, { kind: fach ? 'rect' : 'arch', frame: st.gf, lead: M.raute });
    }
    if (fach) P.timber(g, ab(m, 0, y), 2 * w, hz, [...Array(Math.max(1, Math.round((2 * w) / 1.5)))].map((_, i, a) => ({ w: (2 * w) / a.length, u: 0, blank: hz < 1.5, sill: 0.35 })), st.tc, r, st.bs, null, st.X);
  }
  const RF = satteldach(g, e.sub(0, 0, -tiefe / 2 + (fach ? 0 : -0.16), -Math.PI / 2), {
    L: tiefe - (fach ? 0 : 0.3),
    D: w,
    y: y + hz,
    p,
    ov: 0.26,
    ox: fach ? 0.34 : 0,
    kind: st.rk,
    col: st.rc,
    mat: 'fach',
    pc: st.pc,
    tc: st.tc,
    seed: r.i(1e6),
    winr: uhr || !fach ? 0 : 1,
    ends: [fach ? 1 : 0, 0],
    gable: 5,
    style: st.bs,
    gw: fach,
    X: fach ? { ...st.X, clad: 0 } : null,
  });
  if (!fach) schau(g, m, w, y + hz, w, Hd, art, st, R, { mat, uhr, ctx, luke, voll: w > 1.3 });
  else if (uhr) uhrwerk(g, vor(m, 0.07), w, y + hz + Math.min(1, Hd * 0.32), clamp(w * 0.36, 0.42, 0.85), ctx, st);
  return { ...RF, top: y + hz + Hd };
}
// ---------- Uhr ----------
export const uhrzeit = { t: 10.15 };
const uhrwerk = phase(function (g, m, u, v, R, ctx, st) {
  const N = 20,
    k = R / 0.6;
  g.arc(m, u, v, 0.02, R, 0, TAU, N, 0, 0.1, LEIN);
  g.arc(m, u, v, R * 0.6, R * 0.66, 0, TAU, N, 0.08, 0.115, st.pt);
  g.arc(m, u, v, R * 0.98, R + 0.12 * k, 0, TAU, N, -0.02, 0.17, GOLD);
  g.arc(m, u, v, R + 0.12 * k, R + 0.2 * k, 0, TAU, N, -0.02, 0.12, st.lt);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      c = Math.cos(a),
      s = Math.sin(a);
    g.beam(m, u + c * R * (i % 3 ? 0.76 : 0.7), v + s * R * (i % 3 ? 0.76 : 0.7), u + c * R * 0.93, v + s * R * 0.93, (i % 3 ? 0.04 : 0.075) * k, 0.09, 0.13, IRON);
  }
  // Sonne in der Mitte
  for (let i = 0; i < 8; i++) g.beam(m, u, v, u + Math.cos(i * 0.785) * R * 0.34, v + Math.sin(i * 0.785) * R * 0.34, 0.05 * k, 0.09, 0.115, GOLD);
  g.arc(m, u, v, 0.01, R * 0.17, 0, TAU, 9, 0.1, 0.19, GOLD);
  g.uhren.push({ m, u, v, R });
}, 2);
export { uhrwerk };
// Alle Zeiger eines Baus sind ein bewegtes Teil. Sie springen alle fünf Minuten weiter wie an alten Türmen
export function zeiger(g) {
  if (!g.uhren.length) return;
  const h = new G(7),
    p0 = g.uhren[0].m.at(g.uhren[0].u, g.uhren[0].v, 0),
    T = [];
  for (const { m, u, v, R } of g.uhren) {
    const c = m.at(u, v, 0).map((x, i) => x - p0[i]),
      ax = (a, b, o) => m.at(u + a, v + b, o).map((x, i) => x - p0[i] - c[i]),
      Z = { c, x: ax(1, 0, 0), y: ax(0, 1, 0), z: ax(0, 0, 1) },
      E = { at: (a, b, o) => [a, b, o] },
      zeig = (k, l, w, o) => {
        const i = h.n;
        h.hq(E, -w * 0.6, w * 0.6, -w, w, -l * 0.24, l * 0.7, o, o + 0.025, IRON);
        h.hq(E, -w, w, -0.004, 0.004, l * 0.7, l, o, o + 0.025, IRON);
        T.push({ ...Z, k, i, n: h.n });
      };
    zeig(12, R * 0.6, 0.05 * (R / 0.6), 0.135);
    zeig(1, R * 0.9, 0.036 * (R / 0.6), 0.165);
  }
  const roh = h.P.slice();
  let P0 = null;
  const stell = (t, z) => {
    for (const { c, x, y, z: n, k, i, n: e } of T) {
      const a = (t / k) * TAU,
        [C, S] = [Math.cos(a), Math.sin(a)];
      for (let j = i * 12; j < e * 12; j += 3) {
        const p = roh[j] * C + roh[j + 1] * S,
          q = roh[j + 1] * C - roh[j] * S,
          o = roh[j + 2];
        for (let l = 0; l < 3; l++) z[j + l] = c[l] + x[l] * p + y[l] * q + n[l] * o;
      }
    }
  };
  const schritt = () => Math.floor(uhrzeit.t * 12 + 0.01) / 12;
  let jetzt = schritt();
  stell(jetzt, h.D[0]);
  h.D[1].fill(0);
  const geo = h.geometry();
  geo.boundingSphere.radius += 1;
  g.out.anim.push({
    k: 'teil',
    g: geo,
    p: p0,
    r: 0,
    f: (me, t, dt, v) => {
      me.position.set(p0[0] + v.x, p0[1] + v.y, p0[2] + v.z);
      const s = schritt();
      if (s === jetzt) return;
      jetzt = s;
      P0 = geo.attributes.position;
      stell(s, P0.array);
      P0.needsUpdate = true;
    },
  });
}
// ---------- Türme ----------
// Hauben. T: Breite, y: Höhe der Krone. spitz, zelt, acht, zwiebel, welsch, zinnen
export function haube(g, F, T, y, art, st, R, { fahne = 0 } = {}) {
  const r = R(5),
    W = T / 2 + Math.min(0.32, T * 0.13);
  let top = y;
  const knopf = (v) => (fahne ? P.banner(g, F, 0, v - 0.1, 0, st.pt, 1.7 + T * 0.1, 1.3) : r.is(0.5) ? P.vane(g, F, 0, v + 0.1, 0, r) : B2.spitze(g, F, 0, v, 0, r, st));
  if (art === 'zinnen') {
    rectSides(F, T / 2, T / 2, 0).forEach((m, s) => P.battle(g, m, T, y + 0.1, R(6, s), st.sc, { w: 0.46, gap: 0.36, h: 0.55, form: st.q0 }));
    kegeldach(g, F, y + 0.15, T * 0.4, T * 0.8, st.rk === 'stroh' ? 'schindel' : st.rk, st.rc, r, { poly: 8 });
    top = y + T * 0.8 + 0.4;
    knopf(top);
  } else if (art === 'zwiebel' || art === 'welsch') {
    const k = W * 1.02,
      N = 12,
      zw = [[1.05, 0], [0.98, 0.12], [0.8, 0.26], [0.74, 0.38], [0.88, 0.56], [1.02, 0.8], [1.02, 1.05], [0.86, 1.3], [0.58, 1.52], [0.3, 1.74], [0.12, 2.0], [0.05, 2.3]],
      wl = [[1.08, 0], [1.02, 0.12], [0.94, 0.34], [0.8, 0.6], [0.62, 0.78], [0.46, 0.88]];
    for (const m of rectSides(F, T / 2, T / 2, 0)) sims(g, m, y + 0.02, 0, T, 0.24, st.lt, r, 0.2);
    if (art === 'zwiebel') {
      P.dome(g, F, y + 0.1, zw.map(([a, b]) => [a * k, b * k]), st.ku, r, N);
      top = y + 2.3 * k + 0.5;
    } else {
      // Welsche Haube: Glocke, offene Laterne, kleine Zwiebel
      const q = 0.44 * k,
        h = 0.95 * k,
        y1 = y + 0.1 + 0.88 * k;
      P.dome(g, F, y + 0.1, wl.map(([a, b]) => [a * k, b * k]), st.ku, r, N);
      g.cyl(F, 0, y1 - 0.06, 0, q * 1.15, q * 1.15, 0.12, 8, st.lt);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.39;
        g.cyl(F, Math.sin(a) * q * 0.88, y1, Math.cos(a) * q * 0.88, 0.06, 0.055, h, 5, st.lt, 0, false);
      }
      g.cyl(F, 0, y1 + h, 0, q * 1.12, q * 1.2, 0.12, 8, st.lt);
      if (q > 0.35) B2.glocke(g, F.p(0, y1 + h, 0), Math.min(0.75, q * 1.1));
      P.dome(g, F, y1 + h + 0.1, zw.map(([a, b]) => [a * q * 1.25, b * q * 1.05]), st.ku, r, 8);
      top = y1 + h + 2.4 * q + 0.5;
    }
    if (fahne) P.banner(g, F, 0, top - 0.2, 0, st.pt, 1.3, 1.1);
  } else if (art === 'acht') {
    for (const m of rectSides(F, T / 2, T / 2, 0)) sims(g, m, y, 0, T, 0.2, st.lt, r, 0.18);
    kegeldach(g, F, y + 0.05, W * 1.12, T * 2, st.rk === 'stroh' ? 'schindel' : st.rk, st.rc, r, { fl: 0.06, poly: 8, flag: fahne ? st.pt : null });
    if (T > 1.8)
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const e = F.sub(a * (T / 2 - 0.02), y, b * (T / 2 - 0.02));
          stein(g, () => g.box(e, 0, 0, 0, 0.34, 0.75, 0.34, stoneC(r, st.lt, 0.4)));
          kegeldach(g, e, 0.72, 0.3, 0.95, 'schiefer', st.ku, r);
        }
    top = y + T * 2;
  } else {
    const h = T * (art === 'spitz' ? 1.95 : 1.05);
    zeltdach(g, F, W, y - 0.05, h, st, r, 1, art === 'spitz' ? 0.24 : 0.12);
    if (art === 'spitz' && T > 1.9)
      for (let s = 0; s < 4; s++) {
        // Wächterhäuschen im Dach
        const e = F.sub(0, 0, 0, (s * Math.PI) / 2).sub(0, y + h * 0.1, W * 0.68, Math.PI / 2);
        satteldach(g, e, { L: 0.8, D: 0.34, y: 0.72, p: 1.6, ov: 0.12, ox: 0.1, kind: st.rk === 'stroh' ? 'schindel' : st.rk, col: st.rc, mat: 'putz', pc: st.tc, tc: st.tc, winr: 0, ends: [0, 1], seed: s });
        g.box(e, 0, -0.1, 0, 0.8, 0.86, 0.62, st.tc);
        const m = wallMap(F.sub(0, 0, 0, (s * Math.PI) / 2), -0.3, W * 0.68 + 0.4, 0.3, W * 0.68 + 0.4, y + h * 0.1);
        g.hx(m, 0.12, 0.48, 0.1, 0.62, 0, 0.03, DUNKEL);
      }
    top = y + h;
    knopf(top);
  }
  return top + 0.5;
}
// Turm auf quadratischem Grund: Schaft, Uhr, offene Glockenstube, Haube. fuss: so tief reicht der Sockel, 0 = steht im Dach
export function turm(g, F, T, { v0 = 0, TH, bh = 2, mat, st, R, ctx, uhr = [0, 1, 2, 3], art = 'spitz', fuss = 0, offen = null, tuer = 0, fahne = 0, frei = () => true, eck = 1, tiefer = 0 }) {
  const S = rectSides(F, T / 2, T / 2, 0),
    ys = TH - bh, // Boden der Glockenstube
    ur = clamp(T * 0.29, 0.34, 1.05),
    uv = ys - 0.35 - ur * 1.25 - tiefer, // tiefer: Platz für einen Umgang darüber
    zart = T < 1.9,
    nl = Math.max(1, Math.round((ys - Math.max(v0, 0)) / 3.3)),
    na = T > 3.1 ? 2 : 1,
    aw = clamp((T / na) * 0.5, 0.42, 1.2);
  if (fuss) for (const [s, m] of S.entries()) P.stone(g, vor(m, 0.09), T, -fuss - 0.5, 0.35, tuer && s === 0 ? [{ u: T / 2, v: 0, w: tuer + 0.1, h: 0.5 }] : [], st.sc, R(10, s), { t: 0.4, row: 0.34, len: 0.62 });
  S.forEach((m, s) => {
    const r = R(11, s),
      op = [],
      fe = [];
    if (tuer && s === 0) op.push({ u: T / 2, v: 0.04, w: tuer, h: 2.25, arch: true, tuer: 1 });
    if (offen) for (const o of offen(s, m)) op.push(o);
    if (!zart)
      for (let i = 0; i < nl; i++) {
        const v = lerp(Math.max(v0, 0), uv - ur - 0.2, (i + 0.42) / nl),
          o = { u: T / 2, v, w: clamp(T * 0.2, 0.4, 0.72), h: 1.15, arch: true };
        if (v > v0 + 0.3 && v + o.h < uv - ur - 0.2 && frei(s, v) && !op.some((z) => z.v + z.h > v - 0.25) && !ctx.hit(...m.at(T / 2, v, 0.6))) fe.push(o);
      }
    const bo = [...Array(na)].map((_, i) => ({ u: (T * (i + 0.5)) / na, v: ys + 0.55, w: aw, h: bh - 0.95, arch: true })),
      fach = mat === 'fach',
      putz = fach ? 'putz' : mat;
    wand(g, m, T, v0, ys, putz, mat === 'holz' ? [] : [...op, ...fe], st, r, mat === 'holz' ? { w: 0.2 } : { t: 0.3 });
    if (mat === 'holz' || fach) {
      if (fach) {
        const n = Math.max(1, Math.round((ys - Math.max(0, v0)) / 2.7)),
          a = Math.max(0, v0);
        for (let i = 0; i < n; i++) P.timber(g, ab(m, 0, lerp(a, ys, i / n)), T, (ys - a) / n, [{ w: T / 2, u: T / 4, blank: true, sill: 1 }, { w: T / 2, u: T * 0.75, blank: true, sill: 1 }], st.tc, R(12, s, i), st.bs, null, st.X);
      }
      // Glockenstube aus Pfosten und Bögen
      holz(g, () => {
        const w = zart ? 0.12 : 0.2,
          c = () => vary(r, st.tc, 0.12),
          h1 = zart ? 0.35 : 0.6;
        g.hx(m, 0, T, ys, ys + h1, -0.1, 0, st.wc);
        for (const v of [ys, ys + h1]) g.hx(m, -0.04, T + 0.04, v, v + w * 0.7, -0.16, 0.07, c());
        g.hx(m, -0.04, T + 0.04, TH - w * 1.2, TH, -0.16, 0.05, c());
        for (let i = 0; i <= na; i++) {
          const u = clamp((T * i) / na, w / 2, T - w / 2);
          g.hx(m, u - w / 2, u + w / 2, ys + h1, TH - w, -w, 0.03, c());
          for (const e of [-1, 1]) if ((e > 0 ? i < na : i > 0)) g.beam(m, u, TH - w - aw * 0.75, u + e * aw * 0.62, TH - w * 0.9, w * 0.7, -w * 0.8, 0, c());
        }
      });
    } else {
      wand(g, m, T, ys, TH, mat, bo, st, r, { t: 0.3 });
      for (const o of bo) {
        const A = P.mkArch(o.w);
        A.ring(g, m, o.u, o.v + o.h - A.rise, 0.15, -0.32, 0.11, () => stoneC(r, st.lt, 0.5));
        for (const e of [-1, 1]) P.quoins(g, m, o.u + (e * o.w) / 2, e, o.v, o.v + o.h - A.rise, st.lt, r, { o0: -0.32, o1: 0.1, w: [0.14, 0.22], over: 0, h: 0.34 });
        g.brick(m, o.u - o.w / 2 - 0.16, o.u + o.w / 2 + 0.16, o.v - 0.13, o.v, -0.34, 0.16, stoneC(r, st.lt, 0.5));
        for (let i = 1; i < 4; i++) g.hx(m, o.u - o.w / 2 + (o.w * i) / 4 - 0.025, o.u - o.w / 2 + (o.w * i) / 4 + 0.025, o.v, o.v + 0.42, -0.2, -0.15, IRON);
        g.hx(m, o.u - o.w / 2, o.u + o.w / 2, o.v + 0.42, o.v + 0.47, -0.22, -0.13, IRON);
      }
      if (eck) for (const u of [0, T]) P.quoins(g, m, u, u ? -1 : 1, Math.max(0.3, v0), TH - 0.12, st.lt, r, { o1: 0.1, ops: [...op, ...fe, ...bo] });
      for (let i = 1; i < nl; i++) {
        const v = lerp(Math.max(v0, 0), uv - ur, i / nl);
        if (v > v0 + 1 && !op.some((o) => o.v + o.h > v - 0.3) && !fe.some((o) => v > o.v - 0.3 && v < o.v + o.h + 0.3)) sims(g, m, v, 0, T, 0.13, st.lt, r);
      }
      sims(g, m, ys + 0.1, 0, T, 0.2, st.lt, r, 0.2);
    }
    for (const o of fe) fenster(g, m, o.u, o.v, o.w, o.h, r, { kind: 'arch', frame: st.lt, deep: fach ? 0 : 0.16, mull: 0 });
    if (uhr.includes(s) && uv - ur > v0 && !ctx.hit(...m.at(T / 2, uv, 0.5))) uhrwerk(g, vor(m, fach || mat === 'holz' ? 0.07 : mat === 'stein' ? 0.1 : 0.01), T / 2, uv, ur, ctx, st);
  });
  g.box(F, 0, ys, 0, T - 0.1, 0.12, T - 0.1, st.wc);
  g.box(F, 0, TH - 0.22, 0, T - 0.2, 0.16, 0.16, st.tc);
  // bei zwei Bögen je Seite hängen zwei Glocken über Eck, so ist von überall eine zu sehen
  if (na > 1) for (const e of [-1, 1]) {
    g.box(F, 0, TH - 0.22 - bh * 0.2, (e * T) / 4, T - 0.2, 0.16, 0.16, st.tc);
    B2.glocke(g, F.p((e * T) / 4, TH - 0.2 - bh * 0.2, (e * T) / 4), clamp(T * (e > 0 ? 0.33 : 0.28), 0.6, 1.4));
  }
  else B2.glocke(g, F.p(0, TH - 0.2, 0), clamp(T * 0.42, 0.45, 1.5));
  return haube(g, F, T, TH, art, st, (...a) => R(13, ...a), { fahne });
}
// ---------- Treppen ----------
// Stufen vor einer Tür hinab bis zum Boden, auch am Hang. v: Höhe der Schwelle, o0: Abstand der ersten Stufe. Liefert den Fuß
export function stufen(g, m, u, w, v, o0, L, st, r, { wange = w > 1.7, podest = 0 } = {}) {
  const bo = (o) => Math.max(Math.max(...[-0.4, 0, 0.4].map((k) => L.gy(m.at(u + k * w, 0, o)))), WL - L.y0 + 0.05),
    T = 0.31,
    n0 = Math.ceil((v - bo(o0 + podest + 0.6)) / 0.18),
    n = clamp(n0, 0, 18),
    ho = n ? (v - bo(o0 + podest + n * T)) / (n + 0.2) : 0.18,
    h = clamp(ho, 0.1, 0.26);
  let o = o0;
  const block = (a, b, v1, breit) => {
    for (let x = u - breit / 2; x < u + breit / 2 - 0.05; ) {
      let e = x + r.r(0.7, 1.3);
      if (u + breit / 2 - e < 0.45) e = u + breit / 2;
      g.brick(m, x + 0.004, e - 0.004, Math.min(v1 - 0.4, bo(b) - 0.5), v1, a - 0.02, b + r() * 0.02, stoneC(r, st.lt, 0.5));
      x = e;
    }
  };
  if (podest) {
    block(o, o + podest, v, w + 0.3);
    o += podest;
  }
  for (let i = 1; i <= n; i++) {
    block(o, o + T, v - i * h, w + (wange ? 0 : i * 0.12));
    o += T;
  }
  if (wange && n > 1)
    for (const e of [-1, 1]) {
      const x = u + e * (w / 2 + 0.17),
        q = (a, b, v0, v1) => g.brick(m, x - 0.17, x + 0.17, v0, v1, a, b, stoneC(r, st.lt, 0.5));
      for (let i = 0; i < n; i += 2) q(o0 + podest + i * T, o0 + podest + Math.min(n, i + 2) * T, bo(o) - 0.6, v - i * h + 0.12);
      // hohe Treppen haben gemauerte Seiten
      if (n > 6 && !g.lo) {
        const l = n * T,
          a0 = o0 + podest,
          z = { L: l, at: (a, b, c) => m.at(x + e * (0.15 + c), b, a0 + (e > 0 ? l - a : a)) };
        P.stone(g, z, l, Math.min(bo(o), bo(a0)) - 0.5, v - 0.1, [], st.sc, r, { t: 0.12, row: 0.36, len: 0.7, lim: (b) => ((t) => (e > 0 ? [l - t, l] : [0, t]))(clamp(((v - b) / h) * T, 0, l)) });
      }
      const p = m.at(x, bo(o), o + 0.12),
        k = new Frame(...p, 0);
      stein(g, () => g.box(k, 0, -0.5, 0, 0.42, 1.35, 0.42, stoneC(r, st.lt, 0.4)));
      g.sphere(k.p(0, 1.04, 0), 0.21, 0.21, 0.21, stoneC(r, st.lt, 0.4), 0, 8, 6);
    }
  const p = m.at(u, 0, o + 0.55);
  return [p[0], L.gy(p) + L.y0, p[2]];
}
// Brüstung von (ua, va) nach (ub, vb): 0 steinerne Docken, 1 Eisen mit Goldknöpfen, 2 Maßwerk aus Kreisen
export function bruestung(g, m, ua, va, ub, vb, o, st, r, art = 0, h = 0.85) {
  const l = Math.abs(ub - ua),
    n = Math.max(1, Math.round(l / (art === 2 ? 0.5 : 0.24)));
  if (l < 0.2) return;
  if (art === 1) {
    for (let i = 0; i <= n; i++) {
      const u = lerp(ua, ub, i / n),
        v = lerp(va, vb, i / n);
      g.hx(m, u - 0.018, u + 0.018, v, v + h, o - 0.05, o - 0.015, IRON);
      if (i % 3 === 0) g.sphere(m.at(u, v + h + 0.08, o - 0.03), 0.05, 0.06, 0.05, GOLD, 0, 6, 4);
    }
    for (const y of [0.12, h - 0.05]) g.beam(m, ua, va + y, ub, vb + y, 0.045, o - 0.06, o, IRON);
    return;
  }
  stein(g, () => {
    g.beam(m, ua, va + 0.06, ub, vb + 0.06, 0.13, o - 0.2, o + 0.02, stoneC(r, st.lt, 0.4));
    g.beam(m, ua, va + h, ub, vb + h, 0.13, o - 0.24, o + 0.05, stoneC(r, st.lt, 0.4));
    if (art === 2)
      for (let i = 0; i < n; i++) {
        const u = lerp(ua, ub, (i + 0.5) / n),
          v = lerp(va, vb, (i + 0.5) / n) + h * 0.52;
        g.arc(m, u, v, l / n / 2 - 0.09, l / n / 2 + 0.01, 0, TAU, 8, o - 0.15, o - 0.03, st.lt);
        g.hx(m, u - 0.03, u + 0.03, v - 0.16, v + 0.16, o - 0.13, o - 0.05, st.lt);
      }
    else
      for (let i = 0; i < n; i++) {
        const u = lerp(ua, ub, (i + 0.5) / n),
          v = lerp(va, vb, (i + 0.5) / n),
          c = vary(r, st.lt, 0.06);
        g.hq(m, u - 0.05, u + 0.05, u - 0.075, u + 0.075, v + 0.1, v + h * 0.42, o - 0.15, o - 0.03, c);
        g.hq(m, u - 0.075, u + 0.075, u - 0.04, u + 0.04, v + h * 0.42, v + h - 0.05, o - 0.15, o - 0.03, c);
      }
  });
}
// Treppe an der Wand entlang, gemauert, von ua (unten) nach ub (oben)
export function lauf(g, m, ua, ub, v1, o0, o1, L, st, r, art) {
  const s = Math.sign(ub - ua),
    fuss = L.gy(m.at(ua, 0, (o0 + o1) / 2)),
    n = Math.max(4, Math.round((v1 - fuss) / 0.2)),
    du = (ub - ua) / n,
    dv = (v1 - fuss) / n,
    au = vor(m, o1 - 0.06),
    unten = Math.min(fuss, L.tief) - 0.5;
  for (let i = 0; i < n; i++) {
    const [a, b] = [ua + i * du, ua + (i + 1) * du].sort((x, y) => x - y),
      v = fuss + (i + 1) * dv;
    g.brick(m, a, b + 0.012, v - Math.max(dv * 2, 0.5), v, o0, o1 + 0.03, stoneC(r, st.lt, 0.45));
  }
  const at = (v) => ua + ((v - fuss - 0.1) / (v1 - fuss)) * (ub - ua);
  P.stone(g, au, 1, unten, v1 - 0.12, [], st.sc, r, { t: 0.3, lim: (v) => (s > 0 ? [Math.max(ua, at(v)), ub] : [ub, Math.min(ua, at(v))]) });
  g.hx(m, Math.min(ub - s * 0.02, ub - s * 0.5), Math.max(ub - s * 0.02, ub - s * 0.5), unten, v1 - 0.4, o0, o1 - 0.1, st.sc);
  bruestung(g, m, ua + s * 0.12, fuss + dv, ub, v1, o1, st, r, art);
  pfosten(g, m, ua + s * 0.02, fuss, o1 - 0.1, 1.15, st, r, 1);
  return m.at(ua - s * 0.6, fuss, (o0 + o1) / 2).map((x, i) => (i === 1 ? L.y0 + fuss : x));
}
export function pfosten(g, m, u, v, o, h, st, r, kugel) {
  const e = B2.at(m, u, o, v);
  stein(g, () => {
    g.box(e, 0, -0.5, 0, 0.3, h + 0.5, 0.3, stoneC(r, st.lt, 0.4));
    g.box(e, 0, h, 0, 0.38, 0.08, 0.38, stoneC(r, st.lt, 0.4));
  });
  if (kugel) g.sphere(e.p(0, h + 0.24, 0), 0.16, 0.17, 0.16, stoneC(r, st.lt, 0.4), 0, 8, 6);
}
// ---------- Lauben ----------
// Bogenreihe im Erdgeschoss, durch die man geht. e: Spitzbogen
export function bogen(g, m, L, top, st, r, { n, mat = st.mat, e = 0, zu = [], pf = 0.62, v0 = -0.4 } = {}) {
  const bw = L / n,
    w = bw - pf,
    A = P.mkArch(w, e * w),
    sp = top - 0.45 - A.rise,
    op = [];
  for (let i = 0; i < n; i++) if (!zu.includes(i)) op.push({ u: (i + 0.5) * bw, v: v0, w, h: sp - v0 + A.rise, half: (y) => A.half(Math.max(0, y - sp + v0)) });
  wand(g, m, L, v0, top, mat === 'fach' ? 'stein' : mat, op, st, r, { t: 0.42 });
  for (const o of op) {
    A.ring(g, m, o.u, sp, 0.2, -0.44, 0.1, () => stoneC(r, st.lt, 0.5));
    for (const k of [-1, 1]) {
      P.quoins(g, m, o.u + (k * w) / 2, k, 0.3, sp, st.lt, r, { o0: -0.44, o1: 0.09, w: [0.17, Math.min(0.3, pf / 2)], over: 0.02, h: 0.4 });
      g.brick(m, o.u + (k * w) / 2 - (k > 0 ? 0.08 : pf / 2), o.u + (k * w) / 2 + (k > 0 ? pf / 2 : 0.08), sp - 0.13, sp + 0.05, -0.5, 0.17, stoneC(r, st.lt, 0.4));
      g.brick(m, o.u + (k * w) / 2 - (k > 0 ? 0.08 : pf / 2), o.u + (k * w) / 2 + (k > 0 ? pf / 2 : 0.08), -0.35, 0.32, -0.5, 0.17, stoneC(r, st.lt, 0.4));
    }
  }
  return { bw, sp, w };
}
// Hölzerne Laube: Ständer mit geschwungenen Kopfbändern
export function staender(g, m, L, top, st, r, { n, w = 0.28 } = {}) {
  const bw = L / n;
  holz(g, () => {
    g.hx(m, -0.05, L + 0.05, top - 0.34, top, -0.32, 0.04, vary(r, st.tc, 0.1));
    for (let i = 0; i <= n; i++) {
      const u = clamp(i * bw, w / 2, L - w / 2),
        c = vary(r, st.tc, 0.1);
      g.hx(m, u - w / 2, u + w / 2, 0.42, top - 0.3, -w, 0, c);
      g.hx(m, u - w * 0.7, u + w * 0.7, top - 0.62, top - 0.32, -w * 1.15, 0.05, c);
      for (const e of [-1, 1]) {
        if (e > 0 ? i === n : !i) continue;
        const q = Math.min(0.95, bw * 0.4);
        let p = null;
        for (let k = 0; k <= 4; k++) {
          const a = (k / 4) * (Math.PI / 2),
            z = [u + e * (w / 2 - 0.05 + (1 - Math.cos(a)) * q), top - 0.34 - (1 - Math.sin(a)) * q * 1.15];
          if (p) g.beam(m, ...p, ...z, 0.17, -w * 0.8, -w * 0.15, c);
          p = z;
        }
      }
    }
  });
  stein(g, () => {
    for (let i = 0; i <= n; i++) g.box(B2.at(m, clamp(i * bw, w / 2, L - w / 2), -w / 2), 0, -0.5, 0, w + 0.18, 0.94, w + 0.18, stoneC(r, st.lt, 0.5));
  });
  return { bw };
}
// ---------- Schmuck ----------
const SCHILD = [hex(0xb23a2c), hex(0x2f5d8f), hex(0x3f6b3c), hex(0xf0e4c4), hex(0x2c2b2d), hex(0xd9a23a)];
export const wappen = phase(function (g, m, u, v, s, r, o = 0) {
  const a = r.p(SCHILD),
    b = r.p(SCHILD.filter((c) => c !== a)),
    t = r.i(4),
    F = (x0, x1, y0, y1, c, k = 1) => g.hq(m, u + x0 * s * k, u + x1 * s * k, u + x0 * s, u + x1 * s, v + y0 * s, v + y1 * s, o, o + 0.075, c);
  // Rand, dann vier Felder
  g.hq(m, u - 0.56 * s, u + 0.56 * s, u - 0.56 * s, u + 0.56 * s, v - 0.06 * s, v + 0.62 * s, o - 0.02, o + 0.045, GOLD);
  g.hq(m, u - 0.12 * s, u + 0.12 * s, u - 0.56 * s, u + 0.56 * s, v - 0.7 * s, v - 0.06 * s, o - 0.02, o + 0.045, GOLD);
  F(-0.5, 0, 0, 0.56, a);
  F(0, 0.5, 0, 0.56, t === 1 ? a : b);
  F(-0.5, 0, -0.62, 0, t === 0 ? b : a, 0.14);
  F(0, 0.5, -0.62, 0, t === 0 ? a : t === 1 ? a : b, 0.14);
  const e = boxMap({ p: (x, y, z) => m.at(u + x * s * 1.5, v + y * s * 1.5 + 0.04 * s, o + 0.09 + z) }),
    c = a === SCHILD[3] || b === SCHILD[3] || a === GOLD ? IRON : GOLD;
  if (t === 1) ZEICHEN[r.p(['stern', 'krone', 'schluessel', 'turm'])](g, e, c);
  else if (t === 2) g.beam(m, u - 0.42 * s, v + 0.5 * s, u + 0.22 * s, v - 0.36 * s, 0.17 * s, o + 0.05, o + 0.095, c);
}, 2);
const hx = (g, b, x0, x1, y0, y1, c) => g.hx(b, x0, x1, y0, y1, -0.025, 0.025, c),
  bm = (g, b, x0, y0, x1, y1, w, c) => g.beam(b, x0, y0, x1, y1, w, -0.025, 0.025, c),
  rg = (g, b, x, y, r0, r1, a0, a1, n, c) => g.arc(b, x, y, r0, r1, a0, a1, n, -0.028, 0.028, c);
// Goldene Zeichen, etwa 0.5 hoch, Mitte bei 0
export const ZEICHEN = {
  brezel(g, b, c = GOLD) {
    for (const e of [-1, 1]) {
      rg(g, b, e * 0.12, 0.03, 0.08, 0.14, e > 0 ? -1.2 : 0.6, e > 0 ? 2.6 : 4.35, 7, c);
      bm(g, b, e * 0.17, -0.09, -e * 0.09, 0.03, 0.055, c);
    }
    rg(g, b, 0, 0.0, 0.2, 0.26, 3.5, 5.92, 6, c);
  },
  schere(g, b, c = GOLD) {
    for (const e of [-1, 1]) {
      bm(g, b, -e * 0.1, -0.1, e * 0.09, 0.27, 0.05, c);
      rg(g, b, -e * 0.13, -0.17, 0.05, 0.095, 0, TAU, 8, c);
    }
  },
  stiefel(g, b, c = GOLD) {
    g.hq(b, -0.08, 0.06, -0.1, 0.08, -0.12, 0.26, -0.03, 0.03, c);
    g.hq(b, -0.09, 0.2, -0.08, 0.09, -0.24, -0.1, -0.03, 0.03, c);
    hx(g, b, -0.1, -0.02, -0.28, -0.22, c);
    hx(g, b, -0.12, 0.1, 0.2, 0.27, hex(0xf0e4c4));
  },
  krug(g, b, c = GOLD) {
    g.hq(b, -0.15, 0.11, -0.12, 0.08, -0.2, 0.14, -0.04, 0.04, c);
    g.hq(b, -0.15, 0.11, -0.12, 0.08, 0.13, 0.22, -0.05, 0.05, hex(0xf5f0e0));
    rg(g, b, 0.12, -0.03, 0.07, 0.115, -1.6, 1.6, 5, c);
  },
  fisch(g, b, c = GOLD) {
    g.hq(b, -0.2, -0.02, -0.1, 0.02, 0, 0.1, -0.03, 0.03, c);
    g.hq(b, -0.1, 0.02, -0.2, -0.02, -0.1, 0, -0.03, 0.03, c);
    g.hq(b, -0.03, 0.13, 0, 0.05, 0, 0.1, -0.03, 0.03, c);
    g.hq(b, 0, 0.05, -0.03, 0.13, -0.1, 0, -0.03, 0.03, c);
    bm(g, b, 0.1, 0, 0.24, 0.12, 0.07, c);
    bm(g, b, 0.1, 0, 0.24, -0.12, 0.07, c);
    hx(g, b, -0.15, -0.11, 0.01, 0.045, IRON);
  },
  hammer(g, b, c = GOLD) {
    bm(g, b, -0.15, -0.24, 0.1, 0.14, 0.05, c);
    bm(g, b, -0.03, 0.24, 0.22, 0.05, 0.13, c);
    bm(g, b, 0.15, -0.24, -0.1, 0.14, 0.05, c);
    bm(g, b, -0.22, 0.05, -0.08, 0.2, 0.1, c);
  },
  waage(g, b, c = GOLD) {
    bm(g, b, 0, -0.24, 0, 0.26, 0.035, c);
    bm(g, b, -0.22, 0.17, 0.22, 0.17, 0.035, c);
    hx(g, b, -0.09, 0.09, -0.27, -0.22, c);
    for (const e of [-1, 1]) {
      bm(g, b, e * 0.21, 0.17, e * 0.13, -0.02, 0.014, c);
      bm(g, b, e * 0.21, 0.17, e * 0.29, -0.02, 0.014, c);
      rg(g, b, e * 0.21, -0.01, 0.0, 0.1, Math.PI, TAU, 5, c);
    }
  },
  schluessel(g, b, c = GOLD) {
    rg(g, b, 0, 0.14, 0.05, 0.1, 0, TAU, 8, c);
    hx(g, b, -0.025, 0.025, -0.24, 0.06, c);
    hx(g, b, 0, 0.11, -0.24, -0.18, c);
    hx(g, b, 0, 0.08, -0.13, -0.08, c);
  },
  buch(g, b, c = GOLD) {
    for (const e of [-1, 1]) {
      g.hex8([b.at(0, -0.17, 0), b.at(e * 0.25, -0.13, 0), b.at(e * 0.25, 0.17, 0), b.at(0, 0.13, 0), b.at(0, -0.17, 0.02), b.at(e * 0.25, -0.13, 0.05), b.at(e * 0.25, 0.17, 0.05), b.at(0, 0.13, 0.02)], hex(0xf5efdc));
      for (let i = 0; i < 3; i++) g.beam(b, e * 0.05, 0.07 - i * 0.08, e * 0.2, 0.095 - i * 0.08, 0.018, 0.02, 0.055, IRON);
    }
    hx(g, b, -0.27, 0.27, -0.2, -0.15, c);
  },
  zuber(g, b, c = GOLD) {
    g.hq(b, -0.17, 0.17, -0.22, 0.22, -0.2, 0.04, -0.04, 0.04, hex(0x9b7b55));
    for (const v of [-0.15, -0.03]) g.hx(b, -0.2, 0.2, v, v + 0.03, -0.05, 0.05, c);
    for (const e of [-0.11, 0, 0.11]) {
      bm(g, b, e, 0.08, e + 0.035, 0.16, 0.026, hex(0xe8eef0));
      bm(g, b, e + 0.035, 0.16, e, 0.25, 0.026, hex(0xe8eef0));
    }
  },
  aehre(g, b, c = GOLD) {
    for (const e of [-0.12, 0, 0.12]) {
      bm(g, b, e * 0.2, -0.26, e, 0.04, 0.022, c);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) bm(g, b, e + e * i * 0.12, 0.03 + i * 0.06, e + e * i * 0.12 + s * 0.045, 0.08 + i * 0.06, 0.03, c);
    }
  },
  stern(g, b, c = GOLD) {
    for (let i = 0; i < 6; i++) bm(g, b, 0, 0, Math.cos(i * 1.047 + 0.52) * 0.2, Math.sin(i * 1.047 + 0.52) * 0.2, 0.07, c);
  },
  krone(g, b, c = GOLD) {
    hx(g, b, -0.17, 0.17, -0.13, -0.05, c);
    for (const x of [-0.14, 0, 0.14]) g.hq(b, x - 0.06, x + 0.06, x - 0.01, x + 0.01, -0.05, 0.14, -0.025, 0.025, c);
  },
  turm(g, b, c = GOLD) {
    hx(g, b, -0.1, 0.1, -0.2, 0.1, c);
    for (const x of [-0.1, 0, 0.1]) hx(g, b, x - 0.035, x + 0.035, 0.1, 0.18, c);
  },
};
// Großes Zeichen auf der Wand in einem runden Feld
export const relief = phase(function (g, m, u, v, s, art, st, r) {
  g.arc(m, u, v, 0.01, s * 0.52, 0, TAU, 14, -0.02, 0.05, st.pt);
  stein(g, () => g.arc(m, u, v, s * 0.5, s * 0.64, 0, TAU, 14, -0.02, 0.13, () => stoneC(r, st.lt, 0.4)));
  ZEICHEN[art](g, boxMap({ p: (x, y, z) => m.at(u + x * s * 1.35, v + y * s * 1.35, 0.08 + z * 1.5) }));
}, 2);
// Ausleger aus Eisen mit schwingendem Zunftschild
export const ausleger = phase(function (g, m, u, v, art, st, r, l = 1.25) {
  g.tube(m.at(u, v, 0), m.at(u, v, l), 0.028, IRON, 5);
  g.tube(m.at(u, v - 0.65, 0), m.at(u, v, l * 0.7), 0.02, IRON, 4);
  const q = { at: (a, b, o) => m.at(u + o, b, a) };
  g.arc(q, l * 0.3, v - 0.19, 0.1, 0.13, 0, TAU, 9, -0.015, 0.015, IRON);
  g.arc(q, l + 0.02, v + 0.1, 0.075, 0.105, -1.57, 2.6, 7, -0.015, 0.015, IRON);
  g.sphere(m.at(u, v + 0.02, l + 0.05), 0.05, 0.05, 0.05, GOLD, 0, 6, 4);
  const von = g.n * 4,
    h = m.at(u, v, l * 0.62),
    y = v - 0.52,
    k = r.i(3),
    c = r.is(0.5) ? st.pt : st.pt2,
    z = l * 0.62;
  for (const e of [-0.17, 0.17]) g.tube(m.at(u, v, z + e), m.at(u, y + 0.26, z + e), 0.012, IRON, 3);
  if (k === 0) g.arc(q, z, y, 0.01, 0.35, 0, TAU, 14, -0.03, 0.03, c);
  else if (k === 1) g.hx(q, z - 0.36, z + 0.36, y - 0.3, y + 0.3, -0.03, 0.03, c);
  else {
    g.hx(q, z - 0.33, z + 0.33, y - 0.08, y + 0.3, -0.03, 0.03, c);
    g.hq(q, z - 0.08, z + 0.08, z - 0.33, z + 0.33, y - 0.38, y - 0.08, -0.03, 0.03, c);
  }
  if (k === 0) g.arc(q, z, y, 0.33, 0.39, 0, TAU, 14, -0.045, 0.045, GOLD);
  else g.hx(q, z - 0.38, z + 0.38, y + 0.28, y + 0.34, -0.045, 0.045, GOLD);
  for (const s of [-1, 1]) ZEICHEN[art](g, boxMap({ p: (x, b, o) => m.at(u + s * (0.05 + o), y + b, z - s * x) }));
  schwing(g, von, h, 0.95);
}, 2);
function schwing(g, from, h, len) {
  const P = g.P,
    A = g.A;
  for (let i = from; i < P.length / 3; i++) A.splice(i * 4, 4, h[0], h[1], h[2], 6 + 0.97 * clamp((h[1] - P[i * 3 + 1]) / len));
}
// Lange Fahne an einer schrägen Stange
export const fahne = phase(function (g, m, u, v, c, c2, r, { l = 1.7, h = 1.9 } = {}) {
  const e = (t) => m.at(u, v + t * l * 0.55, 0.05 + t * l * 0.85);
  g.tube(e(0), e(1.06), 0.03, PAL.wood[0], 5);
  g.sphere(e(1.1), 0.065, 0.065, 0.065, GOLD, 0, 6, 4);
  g.box(B2.at(m, u, 0.04, v - 0.09), 0, 0, 0, 0.12, 0.2, 0.12, IRON);
  const k = r.i(3),
    z = r.i(3);
  B2.cloth(
    g,
    (a, b) => {
      const p = e(0.3 + a * 0.7),
        q = z === 0 ? Math.abs(a - 0.5) * 0.45 : z === 1 ? (1 - Math.abs(a - 0.5) * 2) * -0.25 : 0;
      return [p[0], p[1] - b * (h - q * (b > 0.6 ? 1 : 0)), p[2]];
    },
    6,
    8,
    (i, j) => (k === 0 ? (i < 3 ? c : c2) : k === 1 ? (j % 4 < 2 ? c : c2) : j === 0 || j === 7 || i === 0 || i === 5 ? c2 : c),
    e(0.65),
    (a, b) => b * 0.75,
  );
}, 2);
// Statue in einer Nische
export const figur = phase(function (g, m, u, v, h, st, r) {
  const c = stoneC(r, st.lt, 0.3),
    b = h * 0.34,
    d = c.map((x) => x * 0.55);
  g.hx(m, u - b, u + b, v, v + h, 0, 0.03, d);
  g.arc(m, u, v + h, 0, b, 0, Math.PI, 7, 0, 0.03, d);
  stein(g, () => {
    g.arc(m, u, v + h, b, b + 0.1, 0, Math.PI, 7, -0.02, 0.17, () => stoneC(r, st.lt, 0.4));
    for (const e of [-1, 1]) g.hx(m, u + e * (b + 0.05) - 0.05, u + e * (b + 0.05) + 0.05, v, v + h, -0.02, 0.15, c);
    g.hq(m, u - 0.12, u + 0.12, u - b - 0.1, u + b + 0.1, v - 0.32, v - 0.1, -0.02, 0.1, c, 0, 0.3);
    g.hx(m, u - b - 0.12, u + b + 0.12, v - 0.1, v, -0.02, 0.32, c);
  });
  const e = B2.at(m, u, 0.17, v);
  g.cyl(e, 0, 0, 0, b * 0.52, b * 0.36, h * 0.72, 7, c, 0, false);
  g.sphere(e.p(0, h * 0.72, 0), b * 0.42, h * 0.09, b * 0.34, c, 0, 7, 4);
  g.sphere(e.p(0, h * 0.92, 0), b * 0.24, h * 0.1, b * 0.24, c, 0, 7, 5);
  g.tube(e.p(b * 0.55, 0, b * 0.35), e.p(b * 0.5, h * 0.95, b * 0.4), 0.02, GOLD, 4);
}, 2);
// Pflasterstreifen vor dem Bau, folgt dem Boden
export function vorplatz(g, f, x0, x1, z0, z1, L, ctx, st, r) {
  for (let z = z0 + 0.25; z < z1; z += 0.55)
    for (let x = x0 + r.r(0.1, 0.4); x < x1 - 0.2; ) {
      const w = r.r(0.4, 0.75),
        c = f.p(x + w / 2, 0, z);
      if (r.is(0.9) && ctx.free(c[0], c[2], 0.1) && L.gy(c) > WL - L.y0 + 0.1)
        g.quad(...[[0.02, -0.25], [w - 0.02, -0.25], [w - 0.02, 0.25], [0.02, 0.25]].map(([a, b]) => ((p) => [p[0], ctx.h(p[0], p[2]) + 0.045 + r() * 0.012, p[2]])(f.p(x + a, 0, z + b))), vary(r, mixc(st.lt, st.sc, 0.6), 0.14), 0, null, null, [0, 1, 0]);
      x += w;
    }
}
export { kreuzblume };
