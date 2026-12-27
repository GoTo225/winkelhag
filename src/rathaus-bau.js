// Rathaus und Zunfthaus. Aus der Form des Grundrisses und der Zufallszahl folgt zuerst der Bautyp, dann Geschosse, Giebel, Turm, Schmuck
import { Frame, wallMap, rectSides, M, K, phase } from './geo.js';
import { hex, vary, lerp, clamp, mixc } from './util.js';
import * as P from './parts.js';
import { mini } from './props.js';
import { erker } from './fassade.js';
import * as B2 from './build2.js';
import { loch, glasfenster } from './church.js';
import { ladeluke, ladewinde, eisenanker } from './speicher-haus.js';
import * as T from './rathaus-teile.js';
const { PAL, GOLD, IRON, stoneC } = P,
  { ab, vor, holz, stein, sims, LEIN, DUNKEL } = T;
// Fußboden, Balkendecke und Laternen einer offenen Laube zwischen x0..x1 und z0..z1
function laube(g, f, x0, x1, z0, z1, top, st, r) {
  B2.paving(g, f, x0, x1, z0, z1, 0.03, mixc(st.lt, st.sc, 0.5), r, 0.55);
  holz(g, () => {
    g.box(f, (x0 + x1) / 2, top - 0.08, (z0 + z1) / 2, x1 - x0, 0.1, z1 - z0, st.wc);
    for (let i = 0, n = Math.max(2, Math.round((x1 - x0) / 0.8)); i <= n; i++) g.box(f, lerp(x0 + 0.1, x1 - 0.1, i / n), top - 0.27, (z0 + z1) / 2, 0.15, 0.2, z1 - z0, vary(r, st.tc, 0.12));
  });
}
function haenger(g, p, r) {
  const f = new Frame(p[0], p[1], p[2]);
  g.tube(p, [p[0], p[1] - 0.45, p[2]], 0.012, IRON, 3);
  g.box(f, 0, -0.75, 0, 0.18, 0.24, 0.18, hex(0xffc868), K.glow);
  g.cyl(f, 0, -0.51, 0, 0.16, 0.01, 0.12, 4, IRON, 0, false);
  g.box(f, 0, -0.78, 0, 0.21, 0.04, 0.21, IRON);
  g.out.lamps.push([p[0], p[2], 4.2, p[1] - 0.7]);
}
// Schwarzes Brett mit Aushängen
const aushang = phase(function (g, m, u, st, r) {
  holz(g, () => {
    g.hx(m, u - 0.62, u + 0.62, 1.05, 1.95, 0, 0.06, st.wc);
    for (const e of [-1, 1]) g.hx(m, u + e * 0.62 - 0.05, u + e * 0.62 + 0.05, 0.98, 2.02, 0, 0.1, st.tc);
    g.hq(m, u - 0.76, u + 0.76, u - 0.7, u + 0.7, 1.98, 2.08, 0, 0.24, st.tc);
  });
  for (let i = 0; i < 5; i++) {
    const x = u - 0.45 + (i % 3) * 0.4 + r.r(-0.05, 0.05),
      v = 1.12 + (i > 2 ? 0.42 : 0) + r.r(0, 0.05),
      t = r.r(-0.03, 0.03);
    g.quad(m.at(x - 0.13, v - t, 0.075), m.at(x + 0.13, v + t, 0.075), m.at(x + 0.13 - t, v + 0.34 + t, 0.075), m.at(x - 0.13 - t, v + 0.34 - t, 0.075), vary(r, LEIN, 0.1));
    if (i % 2) g.hx(m, x + 0.03, x + 0.09, v + 0.02, v + 0.08, 0.07, 0.095, hex(0xa82c22));
  }
}, 2);
// ---------- Rathaus ----------
export const HAUBEN = { spitz: 'Spitz', zelt: 'Zelt', acht: 'Achteck', zwiebel: 'Zwiebel', welsch: 'Laterne', zinnen: 'Zinnen' };
export function rathaus(it, ctx) {
  const O = T.ort(it, ctx, 71),
    { g, R, L, D, y0 } = O,
    q = R(1),
    n = clamp(it.h || 2, 1, 4),
    st = T.stil(it, R, { mat: it.mat || R(2).p(['fach', 'ziegel', 'stein', 'fach', 'putz']) }),
    r = R(3),
    form = it.bo || (L < D * 0.95 ? q.p(['giebel', 'giebel', 'turm']) : L < D * 1.2 ? q.p(['giebel', 'turm', 'breit']) : L > 13.5 ? q.p(['doppel', 'breit', 'turm', 'doppel']) : q.p(['breit', 'turm', 'breit'])),
    f = O.f,
    kunst = it.tu || R(4).p(st.mat === 'fach' ? ['spitz', 'welsch', 'acht', 'zelt'] : st.mat === 'putz' ? ['zwiebel', 'welsch', 'acht'] : ['spitz', 'acht', 'welsch', 'zinnen']),
    ga = it.gi || (st.mat === 'fach' ? 'fach' : R(5).p(st.mat === 'ziegel' ? ['treppe', 'treppe', 'spitz', 'volute'] : ['volute', 'volute', 'welle', 'treppe'])),
    TT = form === 'turm' ? clamp(Math.min(L * 0.3, D * 0.52), 2.3, 4.4) : 0,
    sx = R(6).is(0.5) ? 1 : -1, // Seite des Turms und der Treppe
    // Freitreppe an der Wand: einfach oder von beiden Seiten
    lz = L - TT > 10.8 && D > 6.4 && form !== 'turm' ? (R(7).is(0.62) ? 2 : 1) : L - TT > 7.6 && D > 6.4 && R(7).is(0.75) ? 1 : 0,
    vz = lz ? 1.5 : 0,
    Lb = L - (TT ? 0.5 : 0.1),
    Db = D - vz - (TT ? 0.55 : 0.1),
    F = f.sub(TT ? -sx * 0.25 : 0, 0, -D / 2 + 0.05 + Db / 2);
  const hw = Lb / 2,
    hd = Db / 2,
    HE = 3.35,
    hs = [3.35, 2.75, 2.65, 2.6].slice(0, n),
    dl = clamp(Db * 0.3, 1.5, 2.5),
    laubig = Db > 4.4; // tief genug für eine Laube
  // Grund
  B2.sockel(g, F, Lb, Db, ctx.ymin, y0, st.sc, R(8));
  const S = rectSides(F, hw, hd, 0),
    // Bereich der Schauseite ohne Turm
    a0 = TT && sx < 0 ? TT - 0.2 : 0,
    a1 = TT && sx > 0 ? Lb - TT + 0.2 : Lb,
    LA = a1 - a0,
    m0 = ab(S[0], a0),
    nb = Math.max(form === 'giebel' ? 2 : 3, Math.round(LA / 2.35)) | (LA < 4.4 ? 0 : LA / 2.35 > 4 || form === 'turm' ? 0 : 1),
    bw = LA / nb,
    hoelzern = st.mat === 'fach' && R(9).is(0.4),
    mE = st.mat === 'fach' ? 'stein' : st.mat,
    spitzb = !hoelzern && st.mat !== 'putz' && R(9, 1).is(0.35) ? 0.3 : 0,
    stE = { ...st, mat: mE, gf: st.lt };
  const inTurm = (s, u) => TT && ((s === 0 && (u < a0 || u > a1)) || (s === (sx > 0 ? 1 : 3) && (sx > 0 ? u < TT - 0.1 : u > Db - TT + 0.1)));
  // ---- Erdgeschoss ----
  if (laubig) {
    hoelzern ? T.staender(g, m0, LA, HE, st, R(10), { n: nb }) : T.bogen(g, m0, LA, HE, stE, R(10), { n: nb, e: spitzb });
    const zr = hd - dl;
    laube(g, F, -hw + 0.1, hw - 0.1, zr, hd - 0.05, HE, st, R(11));
    for (const s of [1, 3]) {
      const m = S[s],
        off = s === 1 ? 0 : Db - dl;
      if (TT && s === (sx > 0 ? 1 : 3)) continue;
      if (ctx.hit(...m.at(off + dl / 2, 1, 0.5))) T.wand(g, ab(m, off), dl, 0, HE, mE, [], st, R(12, s));
      else if (hoelzern) T.staender(g, ab(m, off), dl, HE, st, R(12, s), { n: 1 });
      else T.bogen(g, ab(m, off), dl, HE, stE, R(12, s), { n: 1, e: spitzb, pf: 0.7 });
    }
    const h = wallMap(F, -hw, zr, hw, zr, 0),
      tu = [],
      nt = Lb > 12 ? 3 : 1;
    for (let i = 0; i < nt; i++) tu.push({ u: a0 + (Math.floor(nb / 2) + (i ? (i === 1 ? -2 : 2) : 0) + 0.5) * bw, v: 0.02, w: i ? 1.1 : 1.5, h: i ? 2.1 : 2.45, arch: true, tuer: 1 });
    T.geschoss(g, h, Lb, 0, HE - 0.3, { mat: mE, st: stE, r: R(13), ctx: { hit: () => false }, n: Math.max(2, Math.round(Lb / 1.9)), fen: { w: 0.8, h: 1.3, v: 1, kind: 'arch', mull: 0 }, extra: tu, ecken: 0, zu: (u) => inTurm(0, u) });
    for (const o of tu) P.door(g, h, o.u, R(14), { w: o.w - 0.1, h: o.h, v: 0.03, paint: st.pt, frame: st.tc, stoneC: st.lt, step: false, goth: spitzb });
    const e = R(15).is(0.5) ? 1 : -1;
    aushang(g, vor(h, 0.02), clamp(tu[0].u + e * 1.65, a0 + 0.8, a1 - 0.8), st, r);
    if (LA > 7) mini.bench(g, B2.at(h, clamp(tu[0].u - e * 2.3, a0 + 1, a1 - 1), 0.35, 0.05), r);
    for (let i = 0; i < nb; i++) if (nb < 4 || i % 2 === (nb >> 1) % 2) haenger(g, m0.at((i + 0.5) * bw, HE - 0.22, -dl / 2), r);
  } else {
    const o = { u: LA / 2, v: 0.02, w: 1.5, h: 2.45, arch: true, tuer: 1 };
    T.geschoss(g, m0, LA, 0, HE, { mat: mE, st: stE, r: R(13), ctx, n: nb, fen: { w: 0.8, h: 1.3, v: 1 }, extra: [o] });
    P.door(g, m0, o.u, R(14), { w: 1.4, h: 2.45, v: 0.03, paint: st.pt, frame: st.tc, stoneC: st.lt, step: false });
    for (const e of [-1, 1]) P.lantern(g, m0, o.u + e * 1.2, 1.9, r);
  }
  for (const s of [1, 2, 3]) {
    const m = S[s],
      a = s === 1 && laubig ? dl : 0,
      b = s === 3 && laubig ? Db - dl : m.L,
      hint = s === 2 ? [{ u: m.L * 0.5, v: 0.02, w: 1.05, h: 2.1, arch: true, tuer: 1 }] : [];
    T.geschoss(g, ab(m, a), b - a, 0, HE, { mat: mE, st: stE, r: R(16, s), ctx, n: Math.round((b - a) / 2.3), fen: { w: 0.7, h: 1.05, v: 1.15, mull: 0 }, extra: hint, zu: (u) => inTurm(s, u + a) });
    if (hint.length && !ctx.hit(...m.at(m.L / 2, 1, 0.6))) {
      P.door(g, m, m.L / 2, R(17), { w: 0.95, h: 2.05, paint: st.wc, frame: st.tc, stoneC: st.lt, step: false, v: 0.03 });
      T.stufen(g, m, m.L / 2, 1.2, 0, 0.05, O, st, r);
    }
  }
  g.box(F, 0, HE - 0.02, 0, Lb - 0.1, 0.1, Db - 0.1, st.wc);
  // ---- Obergeschosse ----
  const fach = st.mat === 'fach',
    jet = fach && !TT ? 0.2 : 0,
    takt = R(18).p([3, 4, 5]), // jedes wievielte Gefach zu bleibt
    // Austritt der Freitreppe
    ut = lz === 2 ? LA / 2 : lz ? (sx > 0 ? LA - 1.05 : 1.05) : 0;
  let y = HE,
    hw2 = hw,
    hd2 = hd,
    Sx = S;
  for (let i = 0; i < n; i++) {
    const h = hs[i];
    if (jet) {
      hw2 += jet;
      if (i || !lz) hd2 += jet;
    }
    Sx = rectSides(F, hw2, hd2, 0);
    if (jet)
      holz(g, () => {
        for (const m of Sx) {
          for (let u = 0.2; u < m.L; u += 0.66) g.hx(m, u - 0.08, u + 0.08, y - 0.19, y + 0.02, -0.4, 0.06, vary(r, st.tc, 0.12));
          g.hx(m, -0.04, m.L + 0.04, y - 0.02, y + 0.08, -0.1, 0.05, st.tc);
        }
      });
    Sx.forEach((m, s) => {
      const vorn = s === 0,
        saal = i === 0,
        a = vorn ? a0 : 0,
        l = vorn ? (TT ? LA : m.L) : m.L,
        mm = vorn ? ab(m, a) : m,
        k = R(20, i, s),
        ex = [];
      if (vorn && saal && lz) ex.push({ u: lz === 2 ? l / 2 : ut + (l - LA) / 2, v: y + 0.02, w: 1.15, h: 2.2, arch: !fach, tuer: 1 });
      // das Ratsfenster mit buntem Glas
      const rats = vorn && saal && !fach && lz !== 2 && l > 6 && R(21).is(0.6) ? loch(l / 2, y + 0.7, Math.min(1.9, bw - 0.4), h - 1.05, 0.42) : null;
      if (rats) ex.push(rats);
      const fen = saal && s !== 2 ? { w: fach ? 0.86 : Math.min(1.25, (vorn ? bw : 2.2) - 0.75), h: 2.05, v: 0.78, kind: fach ? 'rect' : R(22).p(['gothic', 'arch', 'gothic']), mull: 1, box: fach && vorn ? 0.4 : 0, paint: 0, lead: M.raute, vorhang: fach ? 0.15 : 0 } : { w: 0.8, h: 1.25, v: 0.9, box: vorn ? 0.45 : 0.1, paint: R(23).is(0.6) ? 0.9 : 0, mull: 0, vorhang: 0.4 };
      T.geschoss(g, mm, l, y, h, { mat: st.mat, st, r: k, ctx, n: fach ? Math.round(l / (saal && vorn ? 1.25 : 1.6)) : vorn ? (saal ? nb : Math.round(l / 1.75)) : Math.round(l / 2.3), fen, extra: ex, zu: (u) => inTurm(s, u + a) || (fach && saal && Math.floor((u / l) * Math.round(l / (vorn ? 1.25 : 1.6))) % takt === takt - 1) });
      if (rats) glasfenster(g, mm, rats, R(24), { fr: st.lt, form: 'mass', pal: R(25).i(5), mot: R(25, 1).i(3), n: 3 });
      if (ex[0]?.tuer) P.door(g, mm, ex[0].u, R(26), { w: 1.05, h: 2.15, v: y + 0.03, paint: st.pt, frame: st.tc, arch: !fach, stoneC: st.lt, step: false });
      if (!fach) sims(g, mm, y, 0, l, 0.17, st.lt, k);
      // Wappenreihe zwischen den Saalfenstern
      if (vorn && saal) {
        const N = fach ? Math.round(l / 1.25) : nb;
        for (let j = 1; j < N; j++) {
          const u = (j * l) / N;
          if (ex.some((e) => Math.abs(e.u - u) < e.w / 2 + 0.5) || (fach && j % 2)) continue;
          if (!fach && R(27).is(0.4) && h > 3) T.figur(g, mm, u, y + 1.15, Math.min(1.15, bw * 0.45), st, R(28, j));
          else T.wappen(g, vor(mm, fach ? 0.07 : 0.03), u, y + (fach ? 0.48 : 1.65), fach ? 0.44 : 0.6, R(28, j));
        }
      }
    });
    y += h;
  }
  // ---- Freitreppe ----
  let fuss;
  if (lz) {
    const m = m0,
      v1 = HE,
      art = R(30).i(3),
      hoehe = v1 - O.gy(m.at(LA / 2, 0, 0.8)),
      lauf = Math.min(hoehe * 1.18, lz === 2 ? LA / 2 - 1.1 : LA - 2.3),
      b = 1.05,
      wege = lz === 2 ? [-1, 1] : [sx];
    for (const e of wege) {
      const ub = lz === 2 ? ut + e * b : ut - e * b,
        ua = lz === 2 ? ub + e * lauf : ub - e * lauf,
        p = T.lauf(g, m, ua, ub, v1, 0.06, 1.36, O, st, R(31, e + 1), art);
      fuss = lz === 2 && fuss && R(32).is(0.5) ? fuss : p;
    }
    // Podest auf Bögen
    const u0 = ut - b,
      u1 = ut + b,
      mp = ab(m, u0),
      A = { ...vor(mp, 1.3) },
      un = Math.min(O.tief, O.gy(m.at(ut, 0, 1.3))) - 0.5;
    g.box(B2.at(m, ut, 0.68, 0), 0, v1 - 0.2, 0, 2 * b, 0.2, 1.36, st.sc);
    P.stone(g, A, 2 * b, un, v1 - 0.18, [{ u: b, v: -0.4, w: 1.25, h: 2.55, arch: true }], st.sc, R(33), { t: 0.3 });
    P.mkArch(1.25).ring(g, A, b, 2.15 - 0.625, 0.2, -0.32, 0.1, () => stoneC(r, st.lt, 0.5));
    B2.paving(g, B2.at(m, ut, 0, 0), -b, b, 0.05, 1.36, v1 + 0.02, st.lt, r, 0.5);
    sims(g, vor(mp, 1.33), v1 - 0.06, 0, 2 * b, 0.1, st.lt, r, 0.14);
    T.bruestung(g, m, u0 + 0.1, v1, u1 - 0.1, v1, 1.36, st, r, art);
    if (lz === 1) {
      const e = sx > 0 ? u1 : u0,
        zs = wallMap(B2.at(m, e, 0, 0), 0, sx > 0 ? 1.36 : 0.05, 0, sx > 0 ? 0.05 : 1.36, 0);
      T.bruestung(g, zs, 0.1, v1, 1.25, v1, 0.05, st, r, art);
      P.stone(g, zs, 1.3, un, v1 - 0.18, [], st.sc, R(34), { t: 0.3 });
    }
    // Verkündlaube: kleines Dach auf Säulen
    const e = B2.at(m, ut, 0.7, 0),
      hs2 = 2.55;
    for (const k of [-1, 1]) {
      const c = e.sub(k * (b - 0.14), v1, 0.52);
      stein(g, () => {
        g.box(c, 0, 0, 0, 0.3, 0.9, 0.3, stoneC(r, st.lt, 0.4));
        g.box(c, 0, hs2 - 0.2, 0, 0.34, 0.2, 0.34, stoneC(r, st.lt, 0.4));
      });
      g.cyl(c, 0, 0.9, 0, 0.11, 0.09, hs2 - 1.1, 8, st.lt);
      holz(g, () => g.box(e, k * (b - 0.14), v1 + hs2, -0.06, 0.2, 0.2, 1.36, st.tc));
    }
    holz(g, () => g.box(e, 0, v1 + hs2, 0.52, 2 * b, 0.2, 0.2, st.tc));
    B2.roof(g, e.sub(0, 0, -0.04, -Math.PI / 2), { L: 1.36, D: b, y: v1 + hs2 + 0.18, p: 1.05, ov: 0.24, ox: 0.16, kind: st.rk, col: st.rc, mat: 'putz', pc: st.pc, tc: st.tc, winr: 0, ends: [1, 0], gable: 5, seed: 5 });
    T.wappen(g, vor(m, 1.42), ut, v1 + hs2 + 0.62, 0.42, R(35));
    B2.spitze(g, e, 0, v1 + hs2 + 0.2 + (b + 0.24) * 1.05, 0.6, r, st);
    haenger(g, e.p(0, v1 + hs2 + 0.05, 0.1), r);
  }
  // Stufen in die Laube
  {
    const mi = Math.floor(nb / 2),
      us = laubig && !lz ? (nb > 3 && R(36).is(0.6) ? [mi - 1, mi, mi + 1] : [mi]) : lz ? (lz === 1 ? [sx > 0 ? 0 : nb - 1] : []) : [],
      w = laubig ? bw - 0.7 : 1.7;
    const u = laubig ? (us.length ? (us[0] + us.at(-1) + 1) * bw * 0.5 : 0) : LA / 2;
    if (!lz) fuss = T.stufen(g, m0, u, us.length > 1 ? bw * 3 - 0.8 : Math.min(w, 2.4), 0.03, laubig ? -0.06 : 0.05, O, st, R(37));
  }
  // ---- Dach ----
  const p = clamp(it.st || R(40).r(1.15, 1.5), 0.8, 1.8),
    quer = form === 'giebel',
    rl = quer ? 2 * hd2 : 2 * hw2,
    rd = quer ? hw2 : hd2,
    schau = ga !== 'fach',
    enden = schau && (quer || R(41).is(0.5)),
    RFF = F.sub(0, 0, 0, quer ? -Math.PI / 2 : 0),
    hip = !enden && !quer ? R(42).p([0.5, 1, 0]) : !schau && quer ? R(42).p([0, 0.5, 0]) : 0,
    RF = B2.roof(g, RFF, {
      L: rl - (enden ? 0.4 : 0),
      D: rd,
      y,
      p,
      ov: 0.38,
      ox: enden ? 0 : 0.34,
      kind: st.rk,
      col: st.rc,
      mat: st.mat === 'fach' ? 'fach' : st.mat === 'putz' ? 'putz' : 'stein',
      pc: st.mat === 'stein' || st.mat === 'ziegel' ? st.sc : st.pc,
      tc: st.tc,
      hip,
      seed: it.seed,
      winr: quer && fach ? 0 : 1,
      ends: enden ? [0, 0] : [1, 1],
      gw: !enden,
      gable: 5,
      style: st.bs,
      sag: R(43).r(0, 0.1),
      X: { ...st.X, st: st.mat === 'ziegel' ? st.zs : st.q0, clad: 0, jk: 0 },
    });
  let top = RF.ridge;
  const Hd = p * rd,
    fr = quer ? Sx[0] : null;
  if (enden) {
    const es = quer ? [Sx[0], Sx[2]] : [Sx[1], Sx[3]];
    es.forEach((m, i) => (top = Math.max(top, T.schau(g, m, m.L / 2, y, rd, Hd, ga, st, (...a) => R(44, i, ...a), { uhr: quer && !i && !TT, ctx, voll: quer ? !i : 0 }).top)));
  } else if (quer) {
    // Fachwerkgiebel mit Uhr und Fensterreihe
    const m = vor(fr, 0.07),
      v = y + 0.55,
      nf = Math.max(1, Math.floor((rd * 1.15) / 1.0));
    for (let i = 0; i < nf; i++) P.win(g, m, m.L / 2 + ((i + 0.5) / nf - 0.5) * rd * 1.2, v, 0.66, 0.95, r, { frame: st.tc, box: i % 2 === 0, lead: M.raute });
    if (!TT) T.uhrwerk(g, m, m.L / 2, y + Math.min(2.35, Hd * 0.55), clamp(rd * 0.2, 0.42, 0.75), ctx, st);
  }
  if (!fach) for (const s of quer ? [1, 3] : [0, 2]) sims(g, s ? Sx[s] : ab(Sx[s], a0), y - 0.52, 0, s ? Sx[s].L : LA, 0.14, st.lt, r, 0.18);
  // ---- Zwerchhäuser ----
  const zw = (x, w, hz, uhr, k) => {
    const z = T.zwerch(g, F, x, hd2, w, y, hz, p * (ga === 'fach' ? 1 : 1.05), st, (...a) => R(45, k, ...a), { art: ga, uhr, ctx, tiefe: hd2 + 0.1 });
    if (R(46).is(0.7)) B2.flag(g, F, x, z.top - 0.15, hd2 - 0.2, st.pt, R(47, k), { h: 1.5, l: 1.2, w: 0.55 });
    top = Math.max(top, z.top);
  };
  if (form === 'breit') zw(0, clamp(Lb * 0.2, 1.4, 2.9), R(48).r(0.3, 1), 1, 0);
  else if (form === 'doppel') for (const e of [-1, 1]) zw(e * Lb * 0.27, clamp(Lb * 0.155, 1.4, 2.7), 0.4, e < 0 ? 1 : 0, e + 1);
  else if (form === 'turm' && LA > 5.5) zw(-sx * TT * 0.45, clamp(LA * 0.2, 1.1, 2.1), 0.3, 0, 0);
  // ---- Turm oder Dachreiter ----
  if (TT) {
    const e = f.sub(sx * (L / 2 - TT / 2 - 0.02), 0, D / 2 - vz - TT / 2);
    top = T.turm(g, e, TT, {
      TH: Math.max(y + 3.6, RF.ridge + 1.6) + n * 0.25,
      bh: clamp(TT * 0.75, 1.9, 2.7),
      mat: fach ? R(50).p(['stein', 'fach', 'putz']) : st.mat,
      st: fach ? { ...st, gf: st.lt } : st,
      R: (...a) => R(51, ...a),
      ctx,
      uhr: [0, sx > 0 ? 1 : 3],
      art: kunst,
      fuss: -O.tief,
      fahne: 1,
      frei: (s, v) => s === 0 || s === (sx > 0 ? 1 : 3) || v > y + 1.5,
    });
  } else {
    const rt = clamp(Math.min(rd * 0.36, 0.7 + L * 0.055), 0.9, 1.7),
      x = form === 'doppel' ? 0 : quer ? -rl * 0.12 : R(52).p([0, 0, rl * 0.22, -rl * 0.22]),
      e = (form === 'breit' ? F.sub(0, 0, 0) : RFF.sub(x, 0, 0)).sub(0, 0, 0, quer ? Math.PI / 2 : 0),
      hz = R(53).r(0.4, 1);
    top = Math.max(top, T.turm(g, e, rt, { v0: RF.ridge - rt * p * 0.62 - 0.35, TH: RF.ridge + 1.35 + hz, bh: 1.15 + hz * 0.3, mat: 'holz', st, R: (...a) => R(54, ...a), ctx, uhr: form === 'doppel' ? [0] : [], art: kunst === 'zinnen' ? 'spitz' : kunst, fahne: 1 }));
  }
  // Gauben und Kamin
  const GA = R(55),
    G2 = { ...st, pc: st.mat === 'fach' || st.mat === 'putz' ? st.pc : mixc(st.pc, st.sc, 0.5) };
  if (rl > 6.5 && GA.is(0.75))
    for (const s of [1, -1])
      for (let i = 0, N = Math.floor(rl / 2.7); i < N; i++) {
        const x = ((i + 0.5) / N - 0.5) * (rl - 2),
          vorn = !quer && s > 0;
        if (vorn && (form === 'doppel' || Math.abs(x + (form === 'turm' ? sx * TT * 0.45 : 0)) < Lb * 0.2 + 0.8 || (TT && x * sx > rl / 2 - TT - 0.8))) continue;
        if (GA.is(0.8)) B2.gaube(g, RFF, RF, x * s, s, rd, G2, R(56, i, s + 1), ctx);
      }
  const kx = rl * 0.31 * (R(57).is(0.5) ? 1 : -1),
    kz = -rd * 0.3,
    ky = RF.at(kx, kz) - 0.4;
  P.chimney(g, RFF, kx, ky, kz, RF.ridge - ky + 0.7, R(58), st.mat === 'ziegel' ? st.bc : st.sc);
  // ---- Fahnen, Behänge, Kübel ----
  const FA = R(60),
    fm = ab(Sx[0], TT ? a0 : 0),
    fl = TT ? LA : Sx[0].L,
    vf = HE + hs[0] + (n > 1 ? 0.15 : -0.55),
    wo = lz === 2 || form === 'giebel' || form === 'breit' ? [0.17, 0.83] : [0.25, 0.75];
  for (const t of wo) T.fahne(g, fm, fl * t, vf, st.pt, FA.is(0.6) ? GOLD : LEIN, R(61), { l: 1.6, h: 1.9 });
  if (!laubig) for (const t of [0.12, 0.88]) P.drape(g, m0, LA * t, 2.6, 0.7, 1.6, st.pt, FA, 0.14);
  for (const e of [-1, 1]) {
    const u = LA / 2 + e * (lz ? LA * 0.36 : Math.min(LA / 2 - 0.4, (nb > 3 && !lz ? bw * 1.5 : bw / 2) + 0.55)),
      z = m0.at(u, 0, lz ? 1.9 : 0.5);
    if (ctx.free(z[0], z[2], 0.2) && FA.is(0.85)) mini.pot(g, new Frame(z[0], ctx.h(z[0], z[2]), z[2], 0), FA);
  }
  B2.kram(g, ctx, S[2], R(62), ['bush', 'barrel', 'crate', 'logs', 'bush'], { y0, n: 2 });
  g.out.door = fuss;
  g.out.top = y0 + top + 0.8;
  T.zeiger(g);
  return g;
}
// ---------- Zunfthaus ----------
export const ZUNFT = { brezel: 'Bäcker', schere: 'Schneider', stiefel: 'Schuster', krug: 'Brauer', fisch: 'Fischer', hammer: 'Schmiede', waage: 'Kaufleute', schluessel: 'Schlosser' };
const STOFF = [hex(0xc23b2e), hex(0x2f6d8f), hex(0xd9a233), hex(0x55803a), hex(0x7a4a86)];
// Auslage unter gestreiftem Tuch
function auslage(g, m, u, w, art, st, r) {
  const c = r.p(STOFF);
  B2.cloth(g, (a, b) => m.at(u + (a - 0.5) * w * (1 + b * 0.06), 2.5 - b * 0.55 - (b > 0.86 ? 0.12 : 0), 0.05 + Math.min(b, 0.87) * 1.15), 10, 4, (i) => (i % 2 ? c : LEIN), m.at(u, 2.5, 0.05), (a, b) => Math.max(0, b - 0.7) * 1.2);
  for (const e of [-1, 1]) g.tube(m.at(u + e * w * 0.48, 1.75, 0), m.at(u + e * w * 0.5, 2.04, 1.02), 0.022, IRON, 4);
  holz(g, () => {
    g.hx(m, u - w / 2, u + w / 2, 0.82, 0.92, 0, 0.62, vary(r, st.wc, 0.1));
    for (const e of [-1, 0, 1]) g.beam(vor(m, 0), u + e * w * 0.4, 0.3, u + e * w * 0.4, 0.84, 0.09, 0.02, 0.5, st.tc);
  });
  const n = Math.floor(w / 0.32),
    D = (i) => m.at(u - w / 2 + ((i + 0.5) * w) / n, 0.93, 0.33);
  for (let i = 0; i < n; i++) {
    const p = D(i),
      f = new Frame(p[0], p[1], p[2], B2.at(m, u).r + r.r(-0.3, 0.3)),
      k = vary(r, r.p(STOFF), 0.12);
    if (art === 'brezel') for (let j = 0; j < 3; j++) g.sphere(f.p(r.r(-0.08, 0.08), 0.05 + (j > 1 ? 0.09 : 0), (j % 2) * 0.2 - 0.1), 0.13, 0.075, 0.09, vary(r, hex(0xc98842), 0.15), 0, 7, 4);
    else if (art === 'schere') g.tube(f.p(0, 0.09, -0.22), f.p(0, 0.09, 0.22), 0.1, k, 7);
    else if (art === 'stiefel') {
      g.box(f, 0, 0, 0.05, 0.1, 0.1, 0.26, vary(r, PAL.wood[1], 0.2));
      g.box(f, 0, 0.05, -0.04, 0.1, 0.24, 0.11, vary(r, PAL.wood[1], 0.2));
    } else if (art === 'krug') g.cyl(f, 0, 0, 0, 0.1, 0.075, 0.24, 8, vary(r, r.p([PAL.ziegel[2], hex(0x4d7f8a), hex(0xd8cfb8)]), 0.12));
    else if (art === 'fisch') for (const z of [-0.12, 0.1]) g.sphere(f.p(0, 0.05, z), 0.05, 0.045, 0.16, vary(r, hex(0xaebcc4), 0.12), 0, 6, 4);
    else if (art === 'hammer' || art === 'schluessel') {
      g.cyl(f, 0, 0, 0, 0.12, 0.14, 0.12, 8, vary(r, hex(0x8a8d92), 0.15));
      g.arc({ at: (x, y, o) => f.p(x, 0.2 + y, o) }, 0, 0, 0.09, 0.115, 0, Math.PI, 5, -0.01, 0.01, IRON);
    } else {
      g.cyl(f, 0, 0, 0, 0.13, 0.15, 0.1, 8, vary(r, hex(0xb98d50), 0.1));
      g.cyl(f, 0, 0.08, 0, 0.12, 0.02, 0.1, 8, vary(r, r.p([hex(0xd98a2b), hex(0xa8412a), hex(0xc9b037)]), 0.1));
    }
  }
}
export function zunfthaus(it, ctx) {
  const O = T.ort(it, ctx, 72),
    { g, R, f, L, D, y0 } = O,
    q = R(1),
    art = it.bo || q.p(['fach', 'fach', 'stein', 'kauf', 'kauf', 'stein']),
    n = clamp(it.h || 3, 1, 5),
    mat = it.mat || (art === 'fach' ? 'fach' : art === 'kauf' ? R(2).p(['ziegel', 'ziegel', 'stein']) : R(2).p(['putz', 'stein', 'putz'])),
    st = T.stil(it, R, { mat }),
    zu = it.zu || R(3).p(art === 'kauf' ? ['waage', 'krug', 'fisch', 'waage'] : Object.keys(ZUNFT)),
    fach = mat === 'fach',
    quer = L > D * 1.3,
    r = R(4),
    HE = 3.1,
    jet = fach ? 0.24 : 0,
    // Vorkragung muss im Grundriss bleiben
    hw = L / 2 - (fach ? Math.min(0.3, jet * n * 0.4) : 0.05),
    hd = D / 2 - (fach ? jet * n * 0.5 : 0.08),
    F = f.sub(0, 0, fach ? -jet * n * 0.32 : 0),
    stE = fach ? { ...st, mat: 'stein', gf: st.lt } : st,
    mE = stE.mat,
    hoch = art === 'kauf' ? 2.45 : art === 'stein' ? 2.95 : 2.6;
  B2.sockel(g, F, 2 * hw, 2 * hd, ctx.ymin, y0, st.sc, R(5));
  // ---- Erdgeschoss: Tor in der Mitte oder seitlich, daneben Bogenläden mit Auslage ----
  const S = rectSides(F, hw, hd, 0),
    W = 2 * hw,
    nb = Math.max(2, Math.round(W / 2.5)) | (art === 'kauf' && W > 6 ? 1 : 0),
    bw = W / nb,
    ti = art === 'kauf' ? nb >> 1 : R(6).i(nb),
    ops = [];
  for (let i = 0; i < nb; i++) {
    const w = Math.min(bw - 0.75, i === ti ? (art === 'kauf' ? 2.1 : 1.35) : 1.7);
    ops.push({ u: (i + 0.5) * bw, v: i === ti ? 0.02 : 0.72, w, h: i === ti ? 2.5 : 1.85, arch: true, ti: i === ti });
  }
  const stein2 = R(7).is(0.5);
  T.wand(g, S[0], W, 0, HE, mE, ops, stE, R(8));
  for (const u of [0, W]) P.quoins(g, S[0], u, u ? -1 : 1, 0, HE - 0.1, st.lt, r, { o1: 0.12, w: [0.34, 0.52] });
  if (art === 'stein') for (let v = 0.35; v < HE - 0.3; v += 0.42) stein(g, () => { for (let i = 0; i <= nb; i++) g.hx(S[0], clamp(i * bw - 0.33, 0, W), clamp(i * bw + 0.33, 0, W), v, v + 0.36, -0.02, 0.1, stoneC(r, st.lt, 0.5)); });
  phase(() => {
    for (const o of ops) {
      if (o.ti) {
        P.door(g, S[0], o.u, R(9), { w: o.w - 0.08, h: o.h, v: 0.03, paint: st.pt, frame: st.tc, stoneC: st.lt, step: false });
        for (const e of [-1, 1]) P.lantern(g, S[0], o.u + e * (o.w / 2 + 0.36), 1.85, r);
        relief2(o.u, o.v + o.h + 0.38);
      } else {
        P.win(g, S[0], o.u, o.v, o.w, o.h, r, { kind: 'arch', frame: st.lt, deep: 0.16, mull: 1, lead: M.blei });
        if (bw > 1.9) auslage(g, vor(S[0], 0.1), o.u, o.w + 0.3, zu, st, R(10, o.u * 9));
      }
    }
  }, 1)(g);
  function relief2(u, v) {
    if (v < HE - 0.12) T.wappen(g, vor(S[0], 0.12), u, v - 0.1, 0.3, r);
  }
  for (const s of [1, 2, 3]) {
    const m = S[s],
      tor = s === 2 ? [{ u: m.L / 2, v: 0.02, w: art === 'kauf' ? 2 : 1.05, h: art === 'kauf' ? 2.5 : 2.1, arch: true, tuer: 1 }] : [];
    T.geschoss(g, m, m.L, 0, HE, { mat: mE, st: stE, r: R(11, s), ctx, n: Math.round(m.L / 2.2), fen: { w: 0.7, h: 1.1, v: 1.1, mull: 0 }, extra: tor });
    if (tor.length) {
      P.door(g, m, m.L / 2, R(12), { w: tor[0].w - 0.08, h: tor[0].h, v: 0.03, paint: st.wc, frame: st.tc, stoneC: st.lt, step: false });
      T.stufen(g, m, m.L / 2, tor[0].w + 0.1, 0.03, 0.05, O, st, r);
    }
  }
  const fuss = T.stufen(g, S[0], ops[ti].u, ops[ti].w + 0.2, 0.03, 0.05, O, st, R(13));
  // ---- Obergeschosse ----
  let y = HE,
    w2 = hw,
    d2 = hd,
    Sx = S;
  const ach = Math.max(2, Math.round(W / (art === 'stein' ? 1.9 : 1.55))) | (art === 'kauf' ? 1 : 0),
    luken = art === 'kauf' && !(it.kb === 0),
    stopp = [],
    erk = art !== 'kauf' && n > 1 && (it.er ?? R(14).is(0.65)) && W > 4.4,
    eu = quer ? W * R(15).p([0.25, 0.5, 0.75]) : W / 2,
    eh = Math.min(2, n - 1) || 1,
    mus = R(16).i(6),
    xs = { ...st.X, orn: art === 'fach' ? 1 + R(17).i(6) : st.X.orn };
  for (let i = 0; i < n; i++) {
    const h = i === 0 ? hoch + 0.25 : hoch - (i > 2 ? 0.2 : 0);
    w2 += jet * 0.4;
    d2 += jet;
    const Fi = F;
    Sx = rectSides(Fi, w2, d2, 0);
    if (jet)
      holz(g, () => {
        for (const m of Sx) {
          const c = () => vary(r, st.tc, 0.12);
          for (let u = 0.18, k = 0; u < m.L; u += 0.6, k++) {
            g.hx(m, u - 0.085, u + 0.085, y - 0.2, y + 0.02, -0.4, 0.07, c());
            // geschnitzte Knaggen
            if (m === Sx[0] && k % 2 === 0) g.hq(m, u - 0.07, u + 0.07, u - 0.07, u + 0.07, y - 0.62, y - 0.2, -jet - 0.05, -jet + 0.05, k % 4 ? st.pt : GOLD, 0, 0.02);
          }
          g.hx(m, -0.05, m.L + 0.05, y - 0.03, y + 0.09, -0.1, 0.09, c());
          if (m === Sx[0]) g.bild(m, 0, m.L, y - 0.02, y + 0.08, 0.1, M.fries + mus, st.pt);
        }
      });
    Sx.forEach((m, s) => {
      const k = R(20, i, s),
        vorn = s === 0,
        ex = [];
      if (luken && (vorn || (s === 2 && i % 2))) {
        ex.push({ u: m.L / 2, v: y + 0.14, w: 1.44, h: Math.min(1.7, h - 0.4), luke: 1 });
        if (vorn) stopp.push(y + 0.1);
      }
      if (vorn && erk && i < eh) ex.push({ u: eu + w2 - hw, v: y, w: 1.7, h, zu: 1 });
      if (vorn && !quer && art === 'stein' && !erk && i === 0 && ach % 2 === 0) ex.push({ u: m.L / 2, v: y, w: 0.5, h, zu: 1, fig: 1 });
      const nn = vorn ? ach : Math.max(1, Math.round(m.L / 2)),
        fen = { w: art === 'stein' ? 1.0 : fach ? 0.88 : 0.74, h: h - (art === 'kauf' ? 1.25 : 1.2), v: fach ? 0.95 : 0.8, kind: fach || (art === 'stein' && stein2) ? 'rect' : 'arch', mull: art === 'stein' ? 1 : 0, box: vorn && art !== 'kauf' ? 0.35 : 0, paint: fach ? 0 : art === 'kauf' ? 0.8 : 0, vorhang: art === 'kauf' ? 0 : 0.45, lead: i % 2 ? M.raute : M.blei };
      T.geschoss(g, m, m.L, y, h, { mat, st: { ...st, X: xs }, r: k, ctx, n: nn, fen, extra: ex });
      for (const o of ex) {
        if (o.luke) phase(() => ladeluke(g, m, o.u, o.v + 0.02, 0.62, o.h - 0.1, { tc: st.tc, lu: st.pt }, k, k.is(0.45)), 1)(g);
        else if (o.fig) T.figur(g, m, o.u, y + 0.95, 1.25, st, R(21));
      }
      if (!fach) {
        sims(g, m, y, 0, m.L, vorn ? 0.19 : 0.13, st.lt, k, 0.18);
        if (vorn && art === 'stein')
          // Pilaster zwischen den Achsen
          stein(g, () => {
            for (let j = 0; j <= nn; j++) {
              const u = clamp((j * m.L) / nn, 0.14, m.L - 0.14);
              if (ex.some((o) => Math.abs(o.u - u) < o.w / 2 + 0.15)) continue;
              const c = stoneC(r, st.lt, 0.35);
              g.hq(m, u - 0.12, u + 0.12, u - 0.1, u + 0.1, y + 0.28, y + h - 0.34, -0.02, 0.11, c);
              g.hx(m, u - 0.16, u + 0.16, y + 0.08, y + 0.3, -0.02, 0.16, c);
              g.hq(m, u - 0.1, u + 0.1, u - 0.18, u + 0.18, y + h - 0.36, y + h - 0.12, -0.02, 0.12, c, 0, 0.18);
              for (const e of [-1, 1]) g.arc(m, u + e * 0.13, y + h - 0.2, 0.01, 0.06, 0, 6.28, 7, 0.1, 0.2, GOLD);
            }
          });
        if (art === 'kauf' && vorn && i < 2) for (const e of [-1, 1]) eisenanker(g, m, m.L / 2 + e * (m.L / 2 - 0.25), y + h * 0.42, 'SXYI'[R(22).i(4)], 0.32);
      }
    });
    if (erk && i < eh) {
      const m = ab(Sx[0], 0, y);
      erker(g, m, eu + w2 - hw, h, 0.92, R(23), { pc: st.pc, tc: st.tc, pt: st.pt, rk: st.rk === 'stroh' ? 'schindel' : st.rk, rc: st.rc, lead: M.raute, lt: st.lt, stein: !fach, bc: mat === 'ziegel' ? st.bc : null, vorhang: LEIN, hoch: R(24).is(0.35) && i === eh - 1 && eh === n }, i === 0, i === eh - 1, xs.orn ? xs.orn - 1 : R(25).i(6));
    }
    y += h;
  }
  // ---- Dach und Giebel ----
  const p = R(30).r(quer ? 1.1 : 1.25, quer ? 1.4 : 1.65),
    ga = it.gi || (fach ? 'fach' : art === 'kauf' ? R(31).p(['treppe', 'treppe', 'spitz', 'welle']) : R(31).p(['volute', 'volute', 'welle'])),
    schau = ga !== 'fach',
    RFF = F.sub(0, 0, 0, quer ? 0 : -Math.PI / 2),
    rl = quer ? 2 * w2 : 2 * d2,
    rd = quer ? d2 : w2,
    Hd = p * rd,
    RF = B2.roof(g, RFF, {
      L: rl - (schau ? 0.4 : 0),
      D: rd,
      y,
      p,
      ov: 0.34,
      ox: schau ? 0 : 0.42,
      kind: st.rk,
      col: st.rc,
      mat: 'fach',
      pc: st.pc,
      tc: st.tc,
      seed: it.seed,
      winr: quer || !fach ? 1 : 0,
      ends: schau ? [0, 0] : [1, 1],
      gw: !schau,
      gable: 5,
      style: st.bs,
      hip: !schau && !quer ? R(32).p([0, 0, 0.5]) : 0,
      X: { ...xs, clad: 0, jk: 0 },
    });
  let top = RF.ridge,
    vk = 0;
  const kran = luken || (it.kb ?? 0) > 0 || (art === 'fach' && R(33).is(0.45));
  if (schau) (quer ? [Sx[1], Sx[3]] : [Sx[0], Sx[2]]).forEach((m, i) => (top = Math.max(top, T.schau(g, m, m.L / 2, y, rd, Hd, ga, st, (...a) => R(34, i, ...a), { ctx, voll: !i && !quer, luke: kran && !i && !quer ? 1 : 0 }).top)));
  if (!quer) {
    const m = vor(Sx[0], fach ? 0.06 : 0);
    if (kran) {
      ladeluke(g, m, m.L / 2, y + 0.4, 0.52, 1.45, { tc: st.tc, lu: st.pt }, r, true);
      stopp.push(y + 0.35);
      vk = Math.min(y + 2.5, y + Hd * 0.6);
    } else if (fach) {
      const nf = Math.max(1, Math.floor(rd * 1.1));
      for (let i = 0; i < nf; i++) P.win(g, m, m.L / 2 + ((i + 0.5) / nf - 0.5) * rd * 1.1, y + 0.6, 0.64, 0.95, r, { frame: st.tc, paint: nf < 3 ? st.pt : null, sf: st.lade, box: 1, lead: M.raute });
    }
    if (fach) T.relief(g, vor(Sx[0], 0.03), Sx[0].L / 2, y + (kran ? Hd * 0.76 : Math.min(Hd * 0.62, 2.55)), clamp(rd * 0.3, 0.55, 0.85), zu, st, r);
  } else {
    const nz = W > 11 ? 2 : 1;
    for (let i = 0; i < nz; i++) {
      const x = nz > 1 ? (i - 0.5) * W * 0.5 : 0,
        w = clamp(W * 0.17, 1.3, 2.4),
        kr = kran && (nz === 1 || !i || art === 'kauf'),
        z = T.zwerch(g, F, x, d2, w, y, 0.9, p * 1.08, { ...st, X: xs }, (...a) => R(35, i, ...a), { art: ga, ctx, tiefe: d2 + 0.1, luke: kr && nz === 1 ? 1 : 0, win: 0 });
      top = Math.max(top, z.top);
      if (kr && nz === 1) {
        ladeluke(g, vor(wallMap(F, x - w, d2, x + w, d2, 0), fach ? 0.06 : 0), w, y + 0.35, 0.52, 1.45, { tc: st.tc, lu: st.pt }, r, true);
        stopp.push(y + 0.3);
        vk = Math.min(y + 2.35, y + 0.9 + p * w * 0.62);
      } else T.relief(g, vor(wallMap(F, x - w, d2, x + w, d2, 0), 0.03), w, y + 0.44, 0.58, zu, st, r);
    }
  }
  if (kran && vk && (stopp.length || fach)) {
    const m = d2 + (fach ? 0.05 : 0);
    phase(() => ladewinde(g, F, { R: (...a) => R(40, ...a), tc: st.tc, rk: st.rk === 'stroh' ? 'schindel' : st.rk }, m, vk, { seed: it.seed, kb: erk && !quer ? 2 : it.kb === 2 ? 2 : 1 }, ctx, erk && !quer ? y - 0.6 : 0.35 + O.gy(S[0].at(W / 2, 0, 1.5)), stopp, st.rk === 'stroh' ? PAL.schindel[1] : st.rc), 2)(g);
  }
  // ---- Zeichen, Fahnen, Kamin ----
  T.ausleger(g, S[0], clamp(ops[ti].u + (ti ? -1 : 1) * (bw / 2), 0.35, W - 0.35), HE - 0.32, zu, st, r, 1.3 + (fach ? 0.25 : 0));
  if (schau && !quer) B2.flag(g, F, 0, top - 0.25, d2 - 0.15, st.pt, R(41), { h: 1.6, l: 1.25, w: 0.6 });
  else B2.spitze(g, RFF, rl / 2 + 0.3, RF.ridge + 0.1, 0, R(41), st);
  if (art === 'stein' || R(42).is(0.4)) for (const t of [0.1, 0.9]) if (!erk || Math.abs(t * W - eu) > 1.6) T.fahne(g, Sx[0], Sx[0].L * t, HE + hoch + 0.35, st.pt, st.pt2, R(43), { l: 1.25, h: 1.5 });
  const kx = -rl * 0.2,
    kz = rd * 0.32 * (R(44).is(0.5) ? 1 : -1),
    ky = RF.at(kx, kz) - 0.4;
  P.chimney(g, RFF, kx, ky, kz, RF.ridge - ky + 0.6, R(45), mat === 'ziegel' ? st.bc : st.sc);
  if (rl > 5.5) for (const s of [1, -1]) for (let i = 0, N = Math.floor(rl / 3); i < N; i++) if ((!quer || s < 0) && R(46, i, s + 1).is(0.7)) B2.gaube(g, RFF, RF, ((i + 0.5) / N - 0.5) * (rl - 1.6) * s, s, rd, st, R(47, i, s + 1), ctx);
  if (art === 'kauf') {
    const p = S[0].at(clamp(ops[ti].u + 1.9, 0.8, W - 0.4), 0, 0.75);
    if (ctx.free(p[0], p[2], 0.4)) {
      const e = new Frame(p[0], ctx.h(p[0], p[2]), p[2], f.r);
      mini.crate(g, e, r);
      mini.sack(g, e.sub(0.62, 0, 0.1), r);
      mini.barrel(g, e.sub(-0.1, 0, 0.7), r);
    }
  }
  B2.kram(g, ctx, S[2], R(48), ['bush', 'barrel', 'crate', 'sack', 'logs'], { y0, n: 2, avoid: [S[2].L / 2] });
  g.out.door = fuss;
  g.out.top = y0 + top + 0.9;
  T.zeiger(g);
  return g;
}
