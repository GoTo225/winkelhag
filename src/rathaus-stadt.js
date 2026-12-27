// Uhrturm, Badehaus, Kornhaus und Schule. Jede Art hat mehrere Grundformen, gewählt nach Grundriss und Zufallszahl
import { Frame, wallMap, rectSides, K, phase } from './geo.js';
import { hex, vary, lerp, clamp, mixc, TAU } from './util.js';
import { WL } from './shade.js';
import * as P from './parts.js';
import { mini, DECO } from './props.js';
import { erker } from './fassade.js';
import * as B2 from './build2.js';
import { ladeluke, ladewinde } from './speicher-haus.js';
import * as T from './rathaus-teile.js';
import { flaeche, seitenschmuck, hangsockel } from './rathaus-front.js';
const { PAL, GOLD, IRON, stoneC, DARK } = P,
  { ab, vor, holz, stein, sims, LEIN, DUNKEL } = T,
  WASSER = hex(0x3f8f96),
  WASSER2 = hex(0x74b6b8),
  HAUT = [hex(0xe8b48e), hex(0xc98a62), hex(0x8a5a3c), hex(0xf0c4a0)],
  HAAR = [hex(0x4a2c1a), hex(0xc98a3a), hex(0x2a2422), hex(0xa8502a), hex(0xd8d0c4)],
  GRUEN = [hex(0x4f7a34), hex(0x6f8f4a), hex(0x3f6a2c)];
// ---------- gemeinsam ----------
// Baukörper mit Sockel und Geschossen. hs: Höhen, mats: Wandart je Geschoss, fen(i, s): Fenster, extra(i, s, m, v): Öffnungen,
// typen: erlaubte Fensterreihen, hang: Schmuck am hohen Sockel, seite(s): Schmuck an der Seitenwand
function koerper(g, O, F, W, D, hs, mats, st, R, ctx, { fen, extra = () => [], zu, jet = 0, ecken = 1, gesims = 1, typen, hang = () => true, seite = (s) => s % 2 } = {}) {
  B2.sockel(g, F, W, D, ctx.ymin, O.y0, st.sc, R(200));
  const S0 = rectSides(F, W / 2, D / 2, 0),
    auf = S0.map((m, s) => extra(0, s, m, 0).filter((e) => e.tuer)),
    ops0 = [];
  hangsockel(g, F, W, D, O, ctx, st, (...a) => R(203, ...a), (s, u, b) => !hang(s) || auf[s].some((e) => Math.abs(e.u - u) < e.w / 2 + b + 0.55) || zu?.(0, s, u, b, S0[s]));
  g.typ = {};
  let y = 0,
    w = W / 2,
    d = D / 2,
    S;
  hs.forEach((h, i) => {
    const fach = mats[i] === 'fach',
      r = R(201, i);
    if (jet && i && fach) {
      w += jet;
      d += jet;
    }
    S = rectSides(F, w, d, 0);
    if (fach && i)
      holz(g, () => {
        for (const m of S) {
          for (let u = 0.2; u < m.L; u += 0.68) g.hx(m, u - 0.08, u + 0.08, y - 0.19, y + 0.02, -0.4, 0.07, vary(r, st.tc, 0.12));
          g.hx(m, -0.04, m.L + 0.04, y - 0.02, y + 0.08, -0.1, 0.06, st.tc);
        }
      });
    S.forEach((m, s) => {
      const ex = extra(i, s, m, y),
        l = flaeche(g, m, m.L, y, h, { R: (...a) => R(204, ...a), i, s, mat: mats[i], st: fach ? { ...st, gf: st.tc } : { ...st, gf: st.lt }, r: R(202, i, s), ctx, fen: fen(i, s), typen, extra: ex, zu: zu && ((u, b) => zu(i, s, u, b, m)), ecken });
      if (!i) ops0[s] = [...l, ...ex];
      if (!fach && i && gesims) sims(g, m, y, 0, m.L, 0.14, st.lt, r);
    });
    y += h;
  });
  S0.forEach((m, s) => {
    if (!seite(s) || mats[0] === 'fach') return;
    for (let u = 0.25; zu && u < m.L; u += 0.5) if (zu(0, s, u, 0.5, m)) ops0[s].push({ u, w: 0.5, v: 0, h: 3 });
    seitenschmuck(g, m, ops0[s], hs[0], O, ctx, st, (...a) => R(205, s, ...a));
  });
  return { S, y, w, d, W: 2 * w, D: 2 * d };
}
// Satteldach auf dem Körper. quer: Giebel vorn
function dach(g, F, B, st, it, R, { p, quer = 0, hip = 0, ov = 0.4, ox = 0.36, mat, gw = 1, winr, ends = [1, 1], sag }) {
  const RFF = F.sub(0, 0, 0, quer ? -Math.PI / 2 : 0),
    rl = quer ? B.D : B.W,
    rd = quer ? B.w : B.d,
    RF = T.satteldach(g, RFF, { L: rl, D: rd, y: B.y, p, ov, ox, kind: st.rk, col: st.rc, mat, pc: mat === 'stein' ? st.sc : st.pc, tc: st.tc, hip, seed: it.seed, winr: winr ?? (rd > 2 ? 1 : 0), ends, gw, gable: 5, style: st.bs, sag: sag ?? R(210).r(0, 0.12), X: { ...st.X, st: st.mat === 'ziegel' ? st.zs : st.q0, clad: 0, jk: 0 } });
  return { ...RF, RFF, rl, rd, p, quer };
}
function tuer(g, O, m, u, w, h, st, r, { matS = 1, stufe = 1, hell = 1, paint = st.pt } = {}) {
  P.door(g, m, u, r, { w: w - 0.08, h, v: 0.03, paint, frame: st.tc, arch: !!matS, stoneC: st.lt, step: false });
  if (hell) for (const e of w > 1.7 ? [-1, 1] : [r.is(0.5) ? 1 : -1]) P.lantern(g, m, u + e * (w / 2 + 0.38), 1.85, r);
  return stufe ? T.stufen(g, m, u, w + 0.2, 0.03, 0.05, O, st, r) : m.at(u, 0, 0.8);
}
const kamin = (g, D, x, z, h, R, st) => {
  const y = D.at(x, z) - 0.4;
  P.chimney(g, D.RFF, x, y, z, D.ridge - y + h, R(220), st.mat === 'ziegel' ? st.bc : st.sc);
};
// Kleine Schleppluke im Dach mit bunter Klappe
function schlepp(g, D, x, s, z, w, h, st, r, ctx) {
  const f = D.RFF.sub(0, 0, 0, s > 0 ? 0 : Math.PI),
    yb = D.at(x * s, z) - 0.06,
    p2 = D.p * 0.36,
    t = Math.min(h / (D.p - p2), z - 0.1),
    m = wallMap(f, x - w / 2, z, x + w / 2, z, 0),
    e = wallMap(f, x - w / 2, z - t, x + w / 2, z - t, 0);
  if (ctx.hit(...f.p(x, yb + 0.6, z + 0.3))) return;
  const b = (u, o) => [m.at(u, yb - 0.25, o), m.at(u, yb + h + (-o) * p2, o)],
    [a, c, d, i] = [b(0, -t), b(w, -t), b(w, 0), b(0, 0)];
  holz(g, () => g.hex8([a[0], c[0], c[1], a[1], i[0], d[0], d[1], i[1]], st.wc));
  T.schleppdach(g, e, -0.16, w + 0.16, yb + h + p2 * t + 0.03, yb + h - p2 * 0.22 + 0.03, t + 0.22, st, r, {});
  const k = r.i(4),
    q = w - 0.16;
  g.hx(m, 0.08, w - 0.08, yb + 0.06, yb + h - 0.08, 0, 0.02, DUNKEL);
  holz(g, () => {
    for (const u of [0.04, w - 0.04]) g.hx(m, u - 0.05, u + 0.05, yb - 0.1, yb + h, -0.05, 0.06, st.tc);
    g.hx(m, -0.02, w + 0.02, yb - 0.04, yb + 0.07, -0.05, 0.09, st.tc);
    // zu, halb offen oder nach oben aufgestellt
    if (k < 2) {
      g.hx(m, 0.09, 0.08 + q / 2, yb + 0.08, yb + h - 0.08, 0.02, 0.05, vary(r, st.pt, 0.1));
      g.hx(m, 0.09 + q / 2, 0.07 + q, yb + 0.08, yb + h - 0.08, 0.02, 0.05, vary(r, st.pt, 0.1));
    } else if (k === 2) {
      const v = yb + h - 0.1,
        l = h - 0.16;
      g.hex8([m.at(0.09, v - l * 0.6, l * 0.75), m.at(w - 0.09, v - l * 0.6, l * 0.75), m.at(w - 0.09, v, 0.03), m.at(0.09, v, 0.03), m.at(0.09, v - l * 0.57, l * 0.8), m.at(w - 0.09, v - l * 0.57, l * 0.8), m.at(w - 0.09, v + 0.04, 0.06), m.at(0.09, v + 0.04, 0.06)], vary(r, st.pt, 0.1));
    }
  });
}
// Storchennest auf dem First
const nest = phase(function (g, D, x, r) {
  const f = D.RFF.sub(x, D.ridge, 0);
  g.cyl(f, 0, 0, 0, 0.35, 0.62, 0.34, 9, hex(0x6b5237));
  for (let i = 0; i < 26; i++) {
    const a = r() * TAU,
      b = a + r.r(0.5, 1.1),
      R = r.r(0.5, 0.72),
      y = r.r(0.1, 0.42);
    g.tube(f.p(Math.sin(a) * R, y, Math.cos(a) * R), f.p(Math.sin(b) * R, y + r.r(-0.08, 0.12), Math.cos(b) * R), 0.022, vary(r, hex(0x7a5f40), 0.2), 3);
  }
  const s = f.sub(0.05, 0.3, 0, r() * 6),
    w = hex(0xf4f1ea),
    o = hex(0xd8552a);
  for (const e of [-0.07, 0.07]) g.tube(s.p(e, 0, 0), s.p(e, 0.5, 0), 0.018, o, 4);
  g.sphere(s.p(0, 0.62, -0.04), 0.16, 0.17, 0.3, w, 0, 8, 6);
  g.sphere(s.p(0, 0.6, -0.28), 0.1, 0.09, 0.16, hex(0x222022), 0, 6, 4);
  g.tube(s.p(0, 0.7, 0.18), s.p(0, 1.02, 0.28), 0.05, w, 5);
  g.sphere(s.p(0, 1.07, 0.3), 0.08, 0.075, 0.1, w, 0, 7, 5);
  g.tube(s.p(0, 1.05, 0.36), s.p(0, 0.97, 0.66), 0.022, o, 4);
}, 2);
// Achteckiger Treppenturm mit steigenden Fenstern
function wendel(g, O, F, rad, TH, st, R, ctx, { mat = st.mat, frei = () => true, tuerS = -1, kegel = 1.75, fahne = 1, zeichen = 'buch' } = {}) {
  const L = 2 * rad * Math.tan(Math.PI / 8),
    r = R(230),
    um = [...Array(8)].map((_, s) => wallMap(F.sub(0, 0, 0, (s * TAU) / 8), -L / 2, rad, L / 2, rad, 0));
  let fuss = null;
  um.forEach((m, s) => {
    const op = [];
    if (s === tuerS) op.push({ u: L / 2, v: 0.02, w: Math.min(1, L - 0.35), h: 2.1, arch: true, tuer: 1 });
    for (let v = 1.0 + ((s * 0.62) % 2.6); v < TH - 1.5; v += 2.75) if (frei(s, v) && (s !== tuerS || v > 3.2) && !ctx.hit(...m.at(L / 2, v + 0.4, 0.5))) op.push({ u: L / 2, v, w: Math.min(0.55, L - 0.4), h: 0.95, arch: true });
    P.stone(g, vor(m, 0.08), L, O.tief - 0.5, 0.3, op.filter((o) => o.tuer), st.sc, R(231, s), { t: 0.35, row: 0.36 });
    T.wand(g, m, L, 0, TH, mat === 'fach' ? 'putz' : mat, op, st, R(232, s));
    P.quoins(g, m, 0, 1, 0.3, TH - 0.1, st.lt, r, { o1: 0.08, w: [0.13, 0.22], h: 0.5, ops: op });
    P.quoins(g, m, L, -1, 0.3, TH - 0.1, st.lt, r, { o1: 0.08, w: [0.13, 0.22], h: 0.5, ops: op });
    for (const o of op)
      if (o.tuer) {
        P.door(g, m, o.u, r, { w: o.w - 0.08, h: o.h, v: 0.03, paint: st.pt, frame: st.tc, stoneC: st.lt, step: false });
        T.relief(g, vor(m, 0.04), L / 2, 2.72, clamp(L * 0.36, 0.3, 0.5), zeichen, st, r);
        fuss = T.stufen(g, m, o.u, o.w + 0.1, 0.03, 0.05, O, st, r);
      } else T.fenster(g, m, o.u, o.v, o.w, o.h, r, { kind: 'arch', frame: st.lt, deep: 0.14, mull: 0, cols: 1 });
    sims(g, m, TH - 0.06, 0, L, 0.17, st.lt, r, 0.2);
  });
  const h = rad * 2 * kegel;
  T.kegeldach(g, F.sub(0, 0, 0), TH + 0.05, (rad + 0.3) * 1.04, h, st.rk === 'stroh' ? 'schindel' : st.rk, st.rc, r, { fl: 0.08, poly: 8, flag: fahne ? st.pt : null });
  return { top: TH + h + 1, fuss };
}
// Kragsteine und hölzerner Umgang um einen Turm
function umgang(g, F, W, y, st, r, tief = 0.75, uhr = 0) {
  rectSides(F, W / 2, W / 2, 0).forEach((m) => {
    holz(g, () => {
      const n = Math.max(2, Math.round(m.L / 0.75));
      for (let i = 0; i <= n; i++) {
        const u = clamp((i * m.L) / n, 0.1, m.L - 0.1);
        g.hx(m, u - 0.07, u + 0.07, y - 0.2, y, -0.1, tief, vary(r, st.tc, 0.12));
        // über der Uhr nur kurze Streben, damit das Zifferblatt frei bleibt
        const l = Math.abs(u - m.L / 2) < uhr ? 0.34 : 0.85;
        g.hq(m, u - 0.05, u + 0.05, u - 0.05, u + 0.05, y - l, y - 0.2, -0.02, 0.08, st.tc, 0, tief * (l < 0.5 ? 0.35 : 0.8));
      }
      for (let i = 0; i < 3; i++) g.hx(m, -tief, m.L + tief, y, y + 0.06, 0.02 + (i * tief) / 3, ((i + 1) * tief) / 3, vary(r, st.wc, 0.14));
      for (const v of [0.45, 0.92]) g.hx(m, -tief, m.L + tief, y + v, y + v + 0.09, tief - 0.1, tief - 0.01, vary(r, st.tc, 0.1));
      const k = Math.round((m.L + 2 * tief) / 0.3);
      for (let i = 0; i <= k; i++) {
        const u = lerp(-tief + 0.06, m.L + tief - 0.06, i / k);
        g.hx(m, u - 0.035, u + 0.035, y + 0.06, y + (i % 5 ? 0.46 : 1.08), tief - 0.09, tief - 0.02, i % 5 ? st.pt : st.tc);
      }
    });
  });
}
// ---------- Uhrturm ----------
export function uhrturm(it, ctx) {
  const O = T.ort(it, ctx, 81),
    { g, R, f, L, D } = O,
    q = R(1),
    n = clamp(it.h || 3, 1, 6),
    lang = Math.max(L, D) > Math.min(L, D) * 1.42 && Math.max(L, D) > 5.4, // Platz für ein Wächterhaus
    form = it.bo || q.p(['tor', 'fach', 'stein', 'schlank', 'tor']),
    mat = it.mat || R(2).p(form === 'fach' ? ['stein', 'putz'] : form === 'schlank' ? ['ziegel', 'ziegel', 'putz'] : ['stein', 'ziegel', 'putz', 'stein']),
    st = T.stil(it, R, { mat }),
    kunst = it.tu || R(4).p({ tor: ['spitz', 'acht', 'zinnen'], fach: ['zelt', 'spitz', 'welsch'], stein: ['welsch', 'zwiebel', 'acht'], schlank: ['acht', 'zelt', 'zwiebel'] }[form]),
    r = R(5),
    B = clamp(Math.min(L, D) - 0.5, 2.3, 7),
    TT = form === 'schlank' ? Math.max(2.2, B * 0.8) : B,
    sx = R(6).is(0.5) ? 1 : -1,
    F = lang ? (L > D ? f.sub(sx * (L / 2 - TT / 2 - 0.25), 0, 0) : f.sub(0, 0, D / 2 - TT / 2 - 0.25)) : f,
    dg = TT > 2.7 && form === 'tor', // Durchgang
    bw = clamp(TT * 0.5, 1.2, 2.6),
    tw = clamp(TT * 0.34, 0.85, 1.4),
    bh = clamp(TT * 0.7, 1.7, 2.8),
    gang = form === 'fach' || (form === 'tor' && R(8).is(0.35)) ? clamp(TT * 0.17, 0.45, 0.75) : 0, // hölzerner Umgang
    zu = clamp(TT * 0.29, 0.34, 1.05) * 2.6 + 0.35 + bh + gang * 0.8, // Uhr und Glockenstube
    tor = dg ? 2.25 + bw * 0.6 : 2.75, // so hoch reicht der Eingang, die Uhr bleibt darüber
    TH = Math.max(3.2 + TT * 0.55 + n * 2.1 + (form === 'schlank' ? 1.2 : 0), zu + tor),
    schild = TH - zu > tor + 0.75; // Platz für ein Wappen
  let fuss, top;
  if (dg) {
    const E = P.mkArch(bw, R(7).is(0.4) ? bw * 0.25 : 0),
      hb = 1.75 + E.rise,
      op = () => [{ u: TT / 2, v: -1.2, w: bw, h: hb + 1.2, half: (y) => E.half(Math.max(0, y - 1.75 - 1.2)) }];
    top = T.turm(g, F, TT, { TH, bh, mat, st, R: (...a) => R(20, ...a), ctx, tiefer: gang * 0.8, art: kunst, fuss: 0, offen: (s) => (s % 2 ? [] : op()), fahne: 1 });
    rectSides(F, TT / 2, TT / 2, 0).forEach((m, s) => {
      P.stone(g, vor(m, 0.09), m.L, O.tief - 0.5, 0.4, s % 2 ? [] : [{ u: TT / 2, v: 0, w: bw, h: 1 }], st.sc, R(21, s), { t: 0.4, row: 0.34, len: 0.62 });
      if (s % 2) return;
      E.ring(g, m, TT / 2, 1.75, 0.26, -0.36, 0.14, () => stoneC(r, st.lt, 0.5));
      for (const e of [-1, 1]) {
        P.quoins(g, m, TT / 2 + (e * bw) / 2, e, 0.05, 1.75, st.lt, r, { o0: -0.36, o1: 0.12, w: [0.22, 0.34], over: 0.02 });
        P.lantern(g, m, TT / 2 + e * (bw / 2 + 0.42), 2.1, r);
      }
      if (schild) T.wappen(g, vor(m, 0.1), TT / 2, 1.75 + E.rise + 0.62, 0.5, R(22));
    });
    // Tonne, Seitenwände, Boden
    const t = TT / 2 - 0.3;
    for (const e of [-1, 1]) P.stone(g, wallMap(F, e * (bw / 2), -e * t, e * (bw / 2), e * t, 0), 2 * t, -0.1, 1.8, [], st.sc, R(23, e + 1), { t: 0.2 });
    stein(g, () => {
      const m = wallMap(F, -bw / 2, 0, bw / 2, 0, 0),
        N = 9;
      for (let i = 0; i < N; i++) {
        const v = (k) => 1.75 + E.rise * Math.sin((k / N) * Math.PI) ** 0.9,
          u = (k) => bw / 2 - (bw / 2) * Math.cos((k / N) * Math.PI);
        g.hex8([m.at(u(i), v(i), -t), m.at(u(i + 1), v(i + 1), -t), m.at(u(i + 1), v(i + 1) + 0.25, -t), m.at(u(i), v(i) + 0.25, -t), m.at(u(i), v(i), t), m.at(u(i + 1), v(i + 1), t), m.at(u(i + 1), v(i + 1) + 0.25, t), m.at(u(i), v(i) + 0.25, t)], stoneC(r, st.sc, 0.5));
      }
    });
    B2.paving(g, F, -bw / 2, bw / 2, -TT / 2 - 0.1, TT / 2 + 0.1, 0.03, mixc(st.lt, st.sc, 0.5), r, 0.5);
    const mz = rectSides(F, TT / 2, TT / 2, 0);
    fuss = T.stufen(g, mz[0], TT / 2, bw, 0.03, 0.08, O, st, R(24), { wange: 0 });
    T.stufen(g, mz[2], TT / 2, bw, 0.03, 0.08, O, st, R(25), { wange: 0 });
  } else {
    top = T.turm(g, F, TT, { TH, bh, mat, st, R: (...a) => R(20, ...a), ctx, tiefer: gang * 0.8, art: kunst, fuss: -O.tief, tuer: tw, fahne: 1, frei: (s, v) => s || v > 3.5 });
    const m = rectSides(F, TT / 2, TT / 2, 0)[0];
    P.door(g, m, TT / 2, R(26), { w: tw - 0.08, h: 2.25, v: 0.05, paint: st.pt, frame: st.tc, stoneC: st.lt, step: false });
    fuss = T.stufen(g, m, TT / 2, tw + 0.35, 0.03, 0.1, O, st, R(27));
    if (TT > 3) for (const e of [-1, 1]) P.lantern(g, vor(m, 0.08), TT / 2 + e * (tw / 2 + 0.4), 1.9, r);
    if (schild) T.wappen(g, vor(m, 0.09), TT / 2, 2.95, 0.5, R(28));
  }
  hangsockel(g, F, TT, TT, O, ctx, st, (...a) => R(38, ...a), (s) => !s || (dg && s === 2));
  // Umgang unter der Glockenstube, Strebepfeiler oder Kletterpflanzen
  const ys = TH - bh;
  if (gang) umgang(g, F, TT, ys + 0.1, st, R(9), gang, clamp(TT * 0.29, 0.34, 1.05) * 1.4);
  if (form === 'stein' && TT > 2.8)
    rectSides(F, TT / 2, TT / 2, 0).forEach((m, s) => {
      for (const u of [0.24, m.L - 0.24]) if (!ctx.hit(...m.at(u, 1, 0.5))) P.pier(g, m, u, 0.46, TH * 0.42, st.lt, R(10, s, u | 0), 0.42, O.tief - 0.4);
    });
  if (R(11).is(0.45)) P.ivy(g, vor(rectSides(F, TT / 2, TT / 2, 0)[R(12).p(dg ? [1, 3] : [1, 2, 3])], 0.05), TT, TH * 0.45, R(13), R(14).is(0.3));
  // Sonnenuhr auf der Seite
  if (n > 1 && R(15).is(0.4) && !lang) {
    const m = vor(rectSides(F, TT / 2, TT / 2, 0)[sx > 0 ? 1 : 3], 0.1),
      v = TH * 0.42,
      s = TT * 0.22;
    phase(() => {
      g.hx(m, TT / 2 - s, TT / 2 + s, v - s * 1.1, v + s * 0.5, 0, 0.05, LEIN);
      for (let i = 0; i < 9; i++) g.beam(m, TT / 2, v + s * 0.3, TT / 2 + Math.cos(Math.PI * (1.08 + i * 0.105)) * s * 0.9, v + s * 0.3 + Math.sin(Math.PI * (1.08 + i * 0.105)) * s * 0.9, 0.025, 0.05, 0.065, i % 4 ? IRON : st.pt);
      g.tube(m.at(TT / 2, v + s * 0.3, 0.05), m.at(TT / 2, v - s * 0.2, 0.45), 0.02, GOLD, 4);
    }, 2)(g);
  }
  // Wächterhaus daneben
  if (lang) {
    const quer = L <= D,
      W = quer ? Math.min(TT * 0.92, L - 0.3) : L - TT - 0.35,
      T2 = quer ? D - TT - 0.35 : Math.min(TT - 0.55, D - 0.3),
      H = quer ? f.sub(0, 0, -D / 2 + T2 / 2 + 0.1) : f.sub(-sx * (L / 2 - W / 2 - 0.1), 0, -Math.max(0, (TT - T2) / 2 - 0.05)),
      fa = R(30).is(0.6),
      hs = [2.6, ...(n > 2 && R(31).is(0.6) ? [2.4] : [])],
      ms = [mat, fa ? 'fach' : mat],
      an = quer ? 0 : sx > 0 ? 1 : 3, // diese Seite stößt an den Turm
      st2 = { ...st, mat: hs.length > 1 && fa ? 'fach' : mat },
      vs = quer ? (R(32).is(0.5) ? 1 : 3) : 0,
      B = koerper(g, O, H, W, T2, hs, ms, st2, (...a) => R(33, ...a), ctx, {
        fen: () => ({ w: 0.75, h: 1.1, v: 0.95, box: 0.4, paint: 0.5, vorhang: 0.4 }),
        extra: (i, s, m) => (i || s !== vs ? [] : [{ u: m.L / 2, v: 0.02, w: 1, h: 2.05, arch: true, tuer: 1 }]),
        zu: (i, s) => s === an,
      }),
      DA = dach(g, H, B, st2, it, (...a) => R(34, ...a), { p: R(35).r(0.95, 1.3), quer, mat: st2.mat, ends: quer ? [0, 1] : sx > 0 ? [1, 0] : [0, 1], ox: 0.3 });
    tuer(g, O, rectSides(H, W / 2, T2 / 2, 0)[vs], (vs % 2 ? T2 : W) / 2, 1, 2.05, st, R(36));
    kamin(g, DA, DA.rl * 0.12 * (quer ? 1 : -sx), -DA.rd * 0.3, 0.6, R, st);
    B2.kram(g, ctx, rectSides(H, W / 2, T2 / 2, 0)[0], R(37), ['bench', 'pot', 'barrel'], { y0: O.y0, n: 2, avoid: quer ? [] : [W / 2] });
  } else {
    const m = rectSides(F, TT / 2, TT / 2, 0)[sx > 0 ? 3 : 1],
      p = B2.at(m, TT / 2, 0.5);
    if (ctx.free(p.x, p.z, 0.3)) mini.bench(g, new Frame(p.x, ctx.h(p.x, p.z), p.z, p.r), r);
  }
  g.out.door = fuss;
  g.out.top = O.y0 + top + 0.8;
  T.zeiger(g);
  return g;
}
// ---------- Badehaus ----------
const dampf = (g, p, k = 1) => g.out.smoke.push([p[0], p[1] + 0.05 * k, p[2]]);
// Zuber mit Wasser, Schaum und manchmal einem Badegast
function zuber(g, f, R0, st, r, gast, laken = 0) {
  const n = 16,
    h = 0.78;
  holz(g, () => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        e = f.sub(Math.sin(a) * R0, 0, Math.cos(a) * R0, a),
        w = (TAU * R0) / n;
      g.hq({ at: (u, v, o) => e.p(u, v, o) }, -w * 0.46, w * 0.46, -w * 0.52, w * 0.52, 0, h + (i % 8 === 0 ? 0.16 : r.r(0, 0.03)), -0.05, 0.02, vary(r, st.wc, 0.16), 0, 0.07);
    }
  });
  for (const v of [0.14, 0.52])
    for (let i = 0; i < n; i++) {
      const p = (k) => f.p(Math.sin((k / n) * TAU) * (R0 + 0.05 + v * 0.06), v, Math.cos((k / n) * TAU) * (R0 + 0.05 + v * 0.06));
      g.tube(p(i), p(i + 1), 0.025, IRON, 3);
    }
  g.cyl(f, 0, 0.1, 0, R0 - 0.06, R0 - 0.01, 0.52, n, WASSER);
  for (let i = 0; i < 7; i++) {
    const a = r() * TAU,
      d = R0 * r.r(0.35, 0.82);
    g.sphere(f.p(Math.sin(a) * d, 0.63, Math.cos(a) * d), r.r(0.08, 0.17), 0.07, r.r(0.08, 0.17), hex(0xf6fafa), 0, 6, 3);
  }
  if (gast) {
    const e = f.sub(0, 0, 0, r() * TAU).sub(0, 0, -R0 * 0.5),
      c = r.p(HAUT),
      hc = r.p(HAAR);
    g.sphere(e.p(0, 0.66, 0), 0.2, 0.2, 0.12, c, 0, 8, 5);
    g.cyl(e, 0, 0.78, 0, 0.055, 0.05, 0.12, 6, c);
    g.sphere(e.p(0, 1.0, 0.01), 0.125, 0.145, 0.13, c, 0, 9, 7);
    g.sphere(e.p(0, 1.05, -0.03), 0.14, 0.13, 0.13, hc, 0, 8, 5);
    if (r.is(0.5)) g.cyl(e, 0, 1.12, 0, 0.15, 0.1, 0.1, 9, LEIN);
    else g.sphere(e.p(0, 1.22, -0.04), 0.07, 0.07, 0.07, hc, 0, 6, 4);
    for (const s of [-1, 1]) {
      g.sphere(e.p(s * 0.045, 1.01, 0.128), 0.016, 0.02, 0.01, hex(0x2a2422), 0, 5, 3);
      g.tube(e.p(s * 0.19, 0.74, 0), e.p(s * 0.42, 0.84, 0.02), 0.045, c, 5);
    }
  }
  if (laken) {
    const y = h + 0.02;
    const a = r() * TAU,
      at = (u, v) => {
        const b = a + (u - 0.5) * (0.62 / R0),
          R1 = R0 + (v < 0.5 ? -0.12 + v * 0.44 : 0.12);
        return f.p(Math.sin(b) * R1, y + 0.05 - Math.max(0, v - 0.45) * 0.75, Math.cos(b) * R1);
      };
    B2.cloth(g, at, 3, 4, (i) => (i % 2 ? st.pt2 : LEIN), f.p(Math.sin(a) * R0, y, Math.cos(a) * R0), (u, v) => v * 0.3);
  }
}
const eimer = (g, f, r) => holz(g, () => {
  g.cyl(f, 0, 0, 0, 0.13, 0.17, 0.27, 8, vary(r, PAL.wood[r.i(3)], 0.15));
  g.cyl(f, 0, 0.22, 0, 0.14, 0.14, 0.055, 8, WASSER2);
  g.tube(f.p(-0.16, 0.26, 0), f.p(0, 0.46, 0), 0.012, IRON, 3);
  g.tube(f.p(0.16, 0.26, 0), f.p(0, 0.46, 0), 0.012, IRON, 3);
});
// Großer Holzstapel an der Wand, mit kleinem Dach
function holzwand(g, m, u0, u1, h, st, r) {
  const b = 0.21;
  for (let j = 0, v = 0.02; v < h; j++, v += b * 0.86)
    for (let u = u0 + (j % 2 ? b : b / 2); u < u1 - 0.05; u += b) {
      const c = vary(r, PAL.wood[r.i(3)], 0.18);
      g.tube(m.at(u, v + b / 2, 0.05), m.at(u, v + b / 2, r.r(0.52, 0.6)), b * 0.5, c, 5);
      const z = B2.at(m, u, 0.6, v + b / 2);
      g.cyl({ p: (x, y, o) => z.p(x, o, y) }, 0, 0, 0, b * 0.4, b * 0.4, 0.02, 5, vary(r, hex(0xcfae7c), 0.12));
    }
  holz(g, () => {
    for (const u of [u0 - 0.04, u1 + 0.04]) g.hx(m, u - 0.05, u + 0.05, -0.4, h + 0.35, 0.5, 0.62, st.tc);
  });
  T.schleppdach(g, m, u0 - 0.2, u1 + 0.2, h + 0.72, h + 0.36, 0.85, st, r, {});
}
// Ziegelofen mit großem Kessel und rundem Schlot
function ofen(g, O, F, rad, top, st, R, ctx) {
  const r = R(1),
    um = [...Array(8)].map((_, s) => wallMap(F.sub(0, 0, 0, (s * TAU) / 8), -rad * 0.4142, rad, rad * 0.4142, rad, 0)),
    L = rad * 0.8284,
    y1 = top * 0.52;
  um.forEach((m, s) => {
    const vorn = s === 0,
      op = vorn ? [{ u: L / 2, v: 0.35, w: 0.72, h: 0.8, arch: true }] : [];
    T.wand(g, m, L, O.tief - 0.4, y1, 'stein', op, st, R(2, s));
    sims(g, m, y1 - 0.05, 0, L, 0.14, st.lt, r);
    if (vorn) {
      g.hx(m, L / 2 - 0.42, L / 2 + 0.42, 0.3, 1.2, -0.42, -0.3, DARK);
      P.mkArch(0.72).ring(g, m, L / 2, 0.79, 0.17, -0.3, 0.1, () => stoneC(r, st.lt, 0.5));
      for (let i = 0; i < 3; i++) g.leaf(m.at(L / 2 + (i - 1) * 0.18, 0.55, -0.2), 0.34, [0, 0.3, 1], hex(0xff9a3a), K.glow);
      g.hx(m, L / 2 - 0.55, L / 2 + 0.55, 0.22, 0.34, -0.1, 0.28, st.lt);
      const p = m.at(L / 2, 0.7, 0.5);
      g.out.lamps.push([p[0], p[2], 4, p[1]]);
    }
  });
  T.kegeldach(g, F, y1, (rad + 0.18) * 1.04, (top - y1) * 0.75, st.rk === 'stroh' ? 'schindel' : st.rk, st.rc, r, { poly: 8, fl: 0.2 });
  P.chimney(g, F, 0, y1 + (top - y1) * 0.3, 0, (top - y1) * 0.7, r, st.bc);
}
export function badehaus(it, ctx) {
  const O = T.ort(it, ctx, 82, true),
    { g, R, f, L, D, y0 } = O,
    q = R(1),
    n = clamp(it.h || 1, 1, 3),
    form = it.bo || (D < L * 0.55 ? q.p(['laube', 'laube', 'ofen']) : q.p(['laube', 'becken', 'ofen', 'becken'])),
    mat = it.mat || R(2).p(form === 'becken' ? ['putz', 'stein', 'ziegel'] : form === 'ofen' ? ['fach', 'fach', 'holz'] : ['fach', 'holz', 'stein', 'putz']),
    st = T.stil(it, R, { mat, roofs: ['ziegel', 'schindel', 'stroh', 'ziegel'] }),
    fach = mat === 'fach',
    r = R(3),
    sx = R(4).is(0.5) ? 1 : -1,
    Or = form === 'ofen' ? clamp(Math.min(L * 0.19, D * 0.3), 0.85, 1.6) : 0, // Halbmesser des Ofenturms
    W = L - (form === 'ofen' ? Or * 1.7 : 0.2),
    T2 = clamp(D * (form === 'becken' ? 0.46 : 0.56), 2.4, D - 1.3),
    F = f.sub(form === 'ofen' ? -sx * (L - W) * 0.5 + sx * 0.1 : 0, 0, -D / 2 + T2 / 2 + 0.1),
    hs = [2.85, 2.5, 2.4].slice(0, n),
    ms = [mat === 'fach' ? R(5).p(['stein', 'fach']) : mat, mat, mat],
    vt = D - T2 - 0.15, // Tiefe des Hofs vorn
    tu = clamp(W * R(6).p([0.5, 0.3, 0.7]), 1, W - 1);
  const B = koerper(g, O, F, W, T2, hs, ms, st, (...a) => R(7, ...a), ctx, {
    jet: n > 1 ? 0.1 : 0,
    hang: (s) => s !== 0,
    seite: () => false,
    fen: (i, s) => ({ w: 0.8, h: i ? 1.1 : 1.0, v: i ? 0.9 : 1.25, box: s || !i ? 0 : 0.5, paint: 0.4, vorhang: 0.8, mull: 0 }),
    extra: (i, s, m) => (i || (s !== 0 && s !== 2) ? [] : [{ u: s ? m.L / 2 : tu, v: 0.02, w: 1.1, h: 2.1, arch: ms[0] !== 'fach', tuer: 1 }]),
    zu: (i, s, u) => form === 'ofen' && s === (sx > 0 ? 1 : 3) && i === 0,
  });
  const S0 = rectSides(F, W / 2, T2 / 2, 0),
    DA = dach(g, F, B, { ...st, mat }, it, (...a) => R(8, ...a), { p: R(9).r(1.0, 1.35), mat: fach || mat === 'holz' ? 'fach' : mat === 'putz' ? 'putz' : 'stein', hip: R(10).p([0, 0.5, 1, 0]) });
  tuer(g, O, S0[0], tu, 1.1, 2.1, st, R(11), { matS: ms[0] !== 'fach', stufe: 0 });
  const hinten = !ctx.hit(...S0[2].at(W / 2, 1, 0.6)) && tuer(g, O, S0[2], W / 2, 1.1, 2.1, st, R(12), { matS: ms[0] !== 'fach', hell: 0, paint: st.wc });
  // ---- Hof ----
  const z0 = -D / 2 + T2 + 0.1,
    z1 = D / 2 - 0.1,
    x0 = -L / 2 + 0.1,
    x1 = L / 2 - 0.1,
    H = f.sub(0, 0, (z0 + z1) / 2);
  B2.sockel(g, H, x1 - x0, z1 - z0, ctx.ymin, y0, st.sc, R(13));
  B2.paving(g, f, x0, x1, z0, z1, 0.03, mixc(st.lt, st.sc, 0.45), R(14), 0.55);
  const mv = wallMap(f, x0, z1, x1, z1, 0);
  let fuss;
  const gast = () => r.is(0.6);
  let freiU = null; // hier bleibt der Weg zur Tür offen
  const fx = form === 'ofen' ? -sx * (L - W) * 0.5 + sx * 0.1 : 0,
    tx = -W / 2 + tu + fx;
  if (form !== 'becken') {
    // Laube über den Zubern
    const lt = form === 'laube' ? vt - 0.15 : Math.min(vt * 0.62, 2.4),
      hl = 2.35,
      ma = wallMap(f, fx - W / 2, z0, fx + W / 2, z0, 0),
      u0 = 0.05,
      u1 = ma.L - 0.05,
      ho = Math.min(B.y - 0.15, n > 1 ? hs[0] - 0.05 : B.y - 0.12);
    T.schleppdach(g, ma, u0 - 0.15, u1 + 0.15, Math.max(ho, hl + 0.25), hl - 0.12, lt + 0.3, st, R(15), {});
    const np = Math.max(2, Math.round((u1 - u0) / 2.3));
    holz(g, () => {
      g.hx(ma, u0, u1, hl - 0.24, hl, lt - 0.22, lt - 0.02, vary(r, st.tc, 0.1));
      for (let i = 0; i <= np; i++) {
        const u = lerp(u0 + 0.1, u1 - 0.1, i / np);
        g.hx(ma, u - 0.09, u + 0.09, 0.3, hl - 0.2, lt - 0.21, lt - 0.03, vary(r, st.tc, 0.1));
        for (const e of [-1, 1]) if (e > 0 ? i < np : i) g.beam(ma, u, hl - 0.85, u + e * 0.6, hl - 0.22, 0.12, lt - 0.18, lt - 0.06, vary(r, st.tc, 0.1));
        g.hx(ma, u - 0.06, u + 0.06, hl - 0.2, hl - 0.06, 0, lt - 0.1, st.tc);
      }
    });
    for (let i = 0; i <= np; i++) stein(g, () => g.box(B2.at(ma, lerp(u0 + 0.1, u1 - 0.1, i / np), lt - 0.12), 0, -0.3, 0, 0.34, 0.62, 0.34, stoneC(r, st.lt, 0.5)));
    // Zuber stehen in den Feldern, eines bleibt frei
    const ti = clamp(Math.floor((tu / W) * np), 0, np - 1);
    freiU = lerp(u0, u1, (ti + 0.5) / np);
    let nz = 0;
    for (let i = 0; i < np; i++) {
      if (i === ti) continue;
      const u = lerp(u0, u1, (i + 0.5) / np),
        rr = clamp(Math.min((u1 - u0) / np, lt) * 0.36, 0.5, 0.95),
        z = B2.at(ma, u, lt * 0.52, 0.04);
      zuber(g, z, rr, st, R(16, i), gast(), 1);
      if (nz++ < 2) dampf(g, z.p(0.1, 0.95, 0));
      // Vorhänge zwischen den Feldern
      if (R(17, i).is(0.65)) {
        const c = R(18, i).p([st.pt, st.pt2, LEIN]),
          e = R(18, i, 1).is(0.5) ? 1 : -1,
          a = u + e * ((u1 - u0) / np) * 0.46;
        B2.cloth(g, (p, v) => ma.at(a - e * p * 0.55 * (1 - 0.35 * Math.sin(v * 3)), hl - 0.26 - v * 1.75, lt - 0.12 + Math.sin(p * 9) * 0.05), 7, 5, (k) => (k % 3 ? c : LEIN), ma.at(a, hl - 0.26, lt - 0.12), (p, v) => v * 0.35);
      }
    }
    // unter freiem Himmel vor der Laube: Bänke, Eimer
    if (form === 'ofen') {
      const zf = z0 + lt + (z1 - z0 - lt) / 2;
      if (vt - lt > 1.3) {
        const rr = clamp((vt - lt) * 0.4, 0.55, 1.25),
          z = f.sub(tx + (tx > 0 ? -1 : 1) * (rr + 1), 0.04, zf); // neben dem Eingang
        zuber(g, z, rr, st, R(19), 1, 1);
        dampf(g, z.p(0, 0.9, 0));
      }
    }
  } else {
    // Becken unter freiem Himmel mit Säulengang
    const bx0 = x0 + 1.05,
      bx1 = x1 - 1.05,
      bz0 = z0 + clamp(vt * 0.26, 0.9, 1.5),
      bz1 = z1 - clamp(vt * 0.16, 0.45, 0.9),
      c = f.sub((bx0 + bx1) / 2, 0, (bz0 + bz1) / 2),
      bw = (bx1 - bx0) / 2,
      bd = (bz1 - bz0) / 2;
    for (const m of rectSides(c, bw, bd, 0)) {
      P.stone(g, m, m.L, 0, 0.42, [], st.lt, R(20), { t: 0.32, row: 0.24 });
      for (let u = 0, i = 0; u < m.L - 0.05; i++) {
        const e = Math.min(m.L, u + r.r(0.55, 0.95));
        g.brick(m, u, m.L - e < 0.3 ? m.L : e, 0.42, 0.54, -0.38, 0.08, stoneC(r, st.lt, 0.5));
        u = m.L - e < 0.3 ? m.L : e;
      }
    }
    g.box(c, 0, 0.05, 0, 2 * bw - 0.5, 0.36, 2 * bd - 0.5, WASSER);
    for (let i = 0; i < 9; i++) g.cyl(c, r.r(-0.8, 0.8) * bw, 0.41, r.r(-0.75, 0.75) * bd, 0.05 + r() * 0.2, 0.05 + r() * 0.1, 0.006, 9, WASSER2);
    for (let i = 0; i < 14; i++) {
      const e = r.i(4),
        t = r.r(-0.85, 0.85);
      g.sphere(c.p(e < 2 ? t * bw : (e < 3 ? 1 : -1) * (bw - 0.42), 0.43, e < 2 ? (e ? 1 : -1) * (bd - 0.42) : t * bd), r.r(0.08, 0.2), 0.06, r.r(0.08, 0.2), hex(0xf6fafa), 0, 6, 3);
    }
    const ng = Math.min(4, Math.floor(bw * bd * 0.45) + 1);
    for (let i = 0; i < ng; i++) {
      const e = c.sub(lerp(-bw + 0.7, bw - 0.7, (i + 0.5) / ng), -0.22, (i % 2 ? 0.4 : -0.4) * bd, r() * TAU);
      kopf(g, e, R(21, i));
    }
    for (const x of [-0.45, 0.5]) dampf(g, c.p(x * bw, 0.5, (x > 0 ? 0.2 : -0.2) * bd));
    // Stufen ins Becken und wasserspeiender Fisch
    for (let i = 0; i < 2; i++) g.brick(wallMap(c, -0.8, bd, 0.8, bd, 0), 0, 1.6, -0.2, i ? 0.18 : 0.22, 0.08 + i * 0.3, 0.38 + i * 0.3 - (i ? 0.3 : 0), stoneC(r, st.lt, 0.5));
    const sp = c.sub(Math.abs(tx - (bx0 + bx1) / 2) < 1.3 ? (tx > 0 ? -1 : 1) * Math.min(1.8, bw - 0.4) : 0, 0.5, -bd + 0.12);
    stein(g, () => {
      g.box(sp, 0, 0, 0, 0.5, 0.62, 0.36, stoneC(r, st.lt, 0.4));
      g.box(sp, 0, 0.62, 0, 0.62, 0.1, 0.46, stoneC(r, st.lt, 0.4));
    });
    g.sphere(sp.p(0, 0.36, 0.22), 0.14, 0.13, 0.17, GOLD, 0, 8, 5);
    for (let k = 0; k < 4; k++) {
      const w = (t) => sp.p(0, 0.34 - 0.42 * t * t, 0.34 + t * 0.42);
      g.tube(w(k / 4), w((k + 1) / 4), 0.035, hex(0xcfe8ea), 4);
    }
    // Pergola links und rechts, hinten Laubengang
    const hp = 2.4;
    for (const e of [-1, 1]) {
      const m = wallMap(f, e * (L / 2 - 0.35), z0 + 0.2, e * (L / 2 - 0.35), z1 - 0.2, 0),
        np = Math.max(1, Math.round(m.L / 2));
      for (let i = 0; i <= np; i++) {
        const z = B2.at(m, lerp(0.1, m.L - 0.1, i / np), 0);
        stein(g, () => {
          g.box(z, 0, 0, 0, 0.4, 0.34, 0.4, stoneC(r, st.lt, 0.5));
          g.box(z, 0, hp - 0.2, 0, 0.38, 0.16, 0.38, stoneC(r, st.lt, 0.5));
        });
        g.cyl(z, 0, 0.34, 0, 0.15, 0.125, hp - 0.54, 9, vary(r, st.lt, 0.06));
      }
      holz(g, () => {
        for (const o of [-0.13, 0.13]) g.hx(m, -0.25, m.L + 0.25, hp - 0.04, hp + 0.12, o - 0.05, o + 0.05, vary(r, st.tc, 0.1));
        for (let u = 0; u < m.L; u += 0.42) g.hx(m, u, u + 0.09, hp + 0.12, hp + 0.22, -0.5, 0.5, vary(r, st.wc, 0.12));
      });
      for (let i = 0; i < m.L * 9; i++) {
        const u = r.r(0, m.L);
        g.puff(m.at(u, hp + 0.2 + r.r(-0.12, 0.16), r.r(-0.4, 0.4)), 0.22, 4, r.p(GRUEN), 0.2);
        if (i % 5 === 0) g.leaf(m.at(u, hp + r.r(-0.35, 0.2), r.r(-0.4, 0.4)), 0.16, [0, 0.5, 0.5], r.p(P.FLOWERS), K.cloth);
      }
    }
    freiU = tx - x0;
  }
  // Zaun oder Wäscheleine vorn, Eingang auf der Türseite
  const gu = clamp(tx - x0, 0.9, mv.L - 0.9);
  fuss = T.stufen(g, mv, gu, 1.5, 0.03, 0.05, O, st, R(22), { wange: 0 });
  hangsockel(g, H, x1 - x0, z1 - z0, O, ctx, st, (...a) => R(35, ...a), (s, u, b) => s === 2 || (!s && Math.abs(u - gu) < b + 1.4));
  if (form !== 'becken' ? R(23).is(0.6) && form === 'ofen' : R(23).is(0.7)) {
    const c = form === 'becken' ? 0 : 1;
    for (const [a, b] of [[0.1, gu - 0.95], [gu + 0.95, mv.L - 0.1]]) {
      if (b - a < 0.8) continue;
      if (c) flechtzaun(g, mv, a, b, st, r);
      else T.bruestung(g, mv, a, 0.05, b, 0.05, -0.05, st, r, R(24).i(3), 0.75);
    }
    if (!c) for (const e of [-1, 1]) T.pfosten(g, mv, gu + e * 0.9, 0, -0.15, 1.05, st, r, 1);
  }
  // Wäsche, Holz, Eimer
  const se = [S0[1], S0[3]],
    hw = R(25).i(2);
  for (const [i, m] of se.entries()) {
    if (form === 'ofen' && i === (sx > 0 ? 0 : 1)) continue;
    const a = m.at(m.L / 2, 1, 1.1);
    if (ctx.hit(...a) || O.gy(a) < -0.6 || O.gy(a) + y0 < WL + 0.2) continue;
    if (i === hw && m.L > 2) holzwand(g, { ...m, at: (u, v, o) => m.at(u, v + Math.min(0, O.gy(m.at(m.L / 2, 0, 0.4))), o) }, 0.3, Math.min(m.L - 0.3, 2.6), 1.25, st, R(26));
  }
  {
    const m = S0[2],
      a = m.at(0.25, 1.95, 0.25),
      b = m.at(m.L * 0.42, 1.95, 0.25);
    if (!ctx.hit(...m.at(m.L * 0.25, 1, 0.5)) && m.L > 4) B2.laundry(g, a, b, R(27));
    B2.kram(g, ctx, m, R(28), ['logs', 'barrel', 'bush'], { y0, n: 2, avoid: [m.L / 2, m.L * 0.25] });
  }
  for (let i = 0; i < 3; i++) eimer(g, f.sub(tx + (i - 0.5) * 0.4 + (i ? 0.75 : -0.95), 0.05, z0 + 0.35 + (i % 2) * 0.2), r);
  if (form === 'ofen') {
    ofen(g, O, f.sub(sx * (L / 2 - Or * 1.08 - 0.05), 0, -D / 2 + Math.max(Or * 1.1, T2 * 0.55), 0), Or, DA.ridge + 1.6, st, (...a) => R(29, ...a), ctx);
    const m = wallMap(f, sx * (L / 2 - Or * 2.1) - 0.0, z1 - 0.85, sx * (L / 2 - 0.2), z1 - 0.85, 0);
    if (vt > 2.2) mini.logs(g, B2.at(sx > 0 ? m : wallMap(f, -L / 2 + 0.2, z1 - 0.85, -L / 2 + Or * 2.1, z1 - 0.85, 0), Or, 0, 0.04), r);
  } else {
    P.wallStack(g, S0[2], S0[2].L * (sx > 0 ? 0.8 : 0.2), O.tief - 0.3, B.y - 0.2, DA.ridge + 0.9, R(30), mat === 'ziegel' ? st.bc : st.sc);
  }
  // Badeschild mit Zuber
  T.ausleger(g, S0[0], clamp(tu + (tu > W / 2 ? -1 : 1) * 1.15, 0.3, W - 0.3), form === 'becken' ? 2.55 : 2.3, 'zuber', st, r, 0.95);
  if (DA.rd > 2.3 && (n > 1 || R(31).is(0.4))) for (const s of [1, -1]) for (let i = 0, N = Math.floor(DA.rl / 3); i < N; i++) if (R(32, i, s + 1).is(0.7)) T.gaube(g, DA.RFF, DA, ((i + 0.5) / N - 0.5) * (DA.rl - 1.8) * s, s, DA.rd, st, R(33, i, s + 1), ctx);
  // Dachreiter als Dampfabzug
  if (R(34).is(0.6)) {
    const e = DA.RFF.sub(DA.rl * 0.12 * -sx, 0, 0),
      w = clamp(DA.rd * 0.3, 0.42, 0.7),
      yb = DA.ridge - 0.35;
    T.zeltdach(g, e, w + 0.22, yb + 1.05, w * 1.3, st, r, 1, 0.1);
    for (const m of rectSides(e, w, w, 0))
      holz(g, () => {
        for (const u of [0.06, m.L - 0.06]) g.hx(m, u - 0.06, u + 0.06, yb - 0.4, yb + 1.05, -0.12, 0, st.tc);
        for (let i = 0; i < 4; i++) g.hq(m, 0.1, m.L - 0.1, 0.1, m.L - 0.1, yb + 0.2 + i * 0.2, yb + 0.32 + i * 0.2, -0.14, 0.0, vary(r, st.wc, 0.1), 0, -0.1);
      });
    g.box(e, 0, yb - 0.4, 0, 2 * w - 0.3, 1.4, 2 * w - 0.3, DUNKEL);
    dampf(g, e.p(w + 0.15, yb + 0.95, 0));
  }
  // führen die Stufen vorn ins Wasser, kommen die Leute von hinten
  g.out.door = hinten && fuss[1] < WL && hinten[1] > WL ? hinten : fuss;
  g.out.top = y0 + (form === 'ofen' ? DA.ridge + 2.6 : DA.ridge + 1.3);
  return g;
}
// Kopf und Schultern über dem Wasser
function kopf(g, e, r) {
  const c = r.p(HAUT),
    hc = r.p(HAAR);
  g.sphere(e.p(0, 0.62, 0), 0.2, 0.17, 0.12, c, 0, 8, 5);
  g.cyl(e, 0, 0.74, 0, 0.055, 0.05, 0.1, 6, c);
  g.sphere(e.p(0, 0.95, 0.01), 0.125, 0.145, 0.13, c, 0, 9, 7);
  g.sphere(e.p(0, 1.0, -0.03), 0.14, 0.13, 0.13, hc, 0, 8, 5);
  for (const s of [-1, 1]) g.sphere(e.p(s * 0.045, 0.96, 0.128), 0.016, 0.02, 0.01, hex(0x2a2422), 0, 5, 3);
  if (r.is(0.5)) for (const s of [-1, 1]) g.tube(e.p(s * 0.19, 0.68, 0), e.p(s * 0.34, 1.05 - r() * 0.4, 0.1), 0.045, c, 5);
}
function flechtzaun(g, m, a, b, st, r) {
  const n = Math.max(2, Math.round((b - a) / 0.42));
  for (let i = 0; i <= n; i++) g.tube(m.at(lerp(a, b, i / n), -0.3, -0.12), m.at(lerp(a, b, i / n) + r.r(-0.03, 0.03), 1.12 + r() * 0.1, -0.12), 0.035, PAL.wood[r.i(2)], 4);
  for (let j = 0; j < 8; j++) for (let i = 0; i < n; i++) g.tube(m.at(lerp(a, b, i / n), 0.12 + j * 0.12, -0.12 + ((i + j) % 2 ? 0.05 : -0.05)), m.at(lerp(a, b, (i + 1) / n), 0.12 + j * 0.12, -0.12 + ((i + j) % 2 ? -0.05 : 0.05)), 0.04, vary(r, hex(0x8a6a44), 0.22), 3);
}
// ---------- Kornhaus ----------
export function kornhaus(it, ctx) {
  const O = T.ort(it, ctx, 83),
    { g, R, f, L, D, y0 } = O,
    q = R(1),
    n = clamp(it.h || 2, 1, 4),
    form = it.bo || q.p(['scheune', 'fach', 'treppe', 'scheune', 'fach']),
    mat = it.mat || (form === 'fach' ? 'fach' : form === 'treppe' ? R(2).p(['ziegel', 'ziegel', 'stein']) : R(2).p(['stein', 'stein', 'putz'])),
    st = T.stil(it, R, { mat, roofs: form === 'scheune' ? ['ziegel', 'stroh', 'schindel', 'ziegel'] : ['ziegel', 'ziegel', 'schindel'] }),
    fach = mat === 'fach',
    quer = L < D * 0.95 || (L < D * 1.15 && form === 'treppe'),
    r = R(3),
    schau = form === 'treppe',
    jet = fach ? 0.16 : 0,
    ns = fach ? n : Math.max(1, n),
    W = L - 0.2 - 2 * jet * (ns - 1),
    T2 = D - 0.2 - 2 * jet * (ns - 1) - (form === 'scheune' && !quer ? 0.8 : 0),
    F = f,
    hs = [form === 'scheune' ? 3.7 : 3.3, 2.1, 2.05, 2].slice(0, ns),
    gw = clamp(W * 0.24, 1.7, form === 'scheune' ? 3.1 : 2.5), // Tor
    gh = form === 'scheune' ? 3.05 : 2.65,
    zwei = W > 13 && !quer, // zwei Tore in langen Häusern
    tore = zwei ? [W * 0.27, W * 0.73] : [quer ? W / 2 : W * R(4).p([0.5, 0.5, 0.34, 0.66])],
    ms = [fach ? 'stein' : mat, mat, mat, mat],
    laden = it.kb !== 0,
    // Strebepfeiler der Zehntscheune, Fenster und Zeichen weichen ihnen aus
    pf = (s, l) => {
      if (fach || form !== 'scheune') return [];
      const k = Math.max(1, Math.round(l / 3.1));
      return [...Array(k + 1)].map((_, i) => clamp((i * l) / k, 0.3, l - 0.3)).filter((u) => !(s === 0 && tore.some((t) => Math.abs(t - u) < gw / 2 + 0.75)) && !(s === 2 && Math.abs(u - l / 2) < 1.7));
    };
  const B = koerper(g, O, F, W, T2, hs, ms, st, (...a) => R(5, ...a), ctx, {
    jet,
    zu: (i, s, u, b, m) => !i && (pf(s, m.L).some((x) => Math.abs(x - u) < b / 2 + 0.5) || (s === 0 && tore.some((t) => Math.abs(u - t) < gw / 2 + 1.5 && (u > t) === (t <= W / 2)))),
    // viele kleine Luken in dichten Reihen
    typen: ['einzel', 'paar', 'klein', 'gross'],
    fen: (i) => (i ? { dicht: 0.62, w: 0.55, h: 0.72, v: 0.72, mull: 0, cols: 1, paint: 0.85, kind: fach ? 'rect' : 'arch' } : { w: 0.5, h: 0.85, v: 1.45, mull: 0, cols: 1, kind: 'arch' }),
    extra: (i, s, m, v) => {
      if (i) return (s === 0 || (s === 2 && i % 2)) && laden ? (s ? [m.L / 2] : tore).map((u) => ({ u: u + (m.L - W) / 2 * (s ? 0 : 1), v: v + 0.12, w: 1.36, h: Math.min(1.6, hs[i] - 0.3), luke: 1 })) : [];
      return s === 0 ? tore.map((u) => ({ u, v: 0.02, w: gw, h: gh, arch: true, tuer: 1 })) : s === 2 ? [{ u: m.L / 2, v: 0.02, w: Math.min(gw, 2.2), h: 2.5, arch: true, tuer: 1 }] : [];
    },
  });
  // Luken und Tore
  const S0 = rectSides(F, W / 2, T2 / 2, 0),
    stopp = [];
  let y = hs[0],
    fuss = null;
  for (let i = 1; i < ns; i++) {
    const Si = rectSides(F, W / 2 + jet * i, T2 / 2 + jet * i, 0);
    if (laden) {
      for (const [k, u] of tore.entries()) phase(() => ladeluke(g, fach ? vor(Si[0], 0.05) : Si[0], u + jet * i, y + 0.14, 0.58, Math.min(1.5, hs[i] - 0.4), { tc: st.tc, lu: st.pt }, R(6, i, k), R(7, i, k).is(0.5)), 1)(g);
      if (i % 2) phase(() => ladeluke(g, fach ? vor(Si[2], 0.05) : Si[2], Si[2].L / 2, y + 0.14, 0.58, Math.min(1.5, hs[i] - 0.4), { tc: st.tc, lu: st.pt }, R(8, i), false), 1)(g);
      stopp.push(y + 0.12);
    }
    y += hs[i];
  }
  for (const [k, u] of tore.entries()) {
    const p = tuer(g, O, S0[0], u, gw, gh, st, R(9, k), { paint: k ? st.pt : st.wc });
    fuss ||= p;
    T.relief(g, vor(S0[0], 0.06), clamp(u + (u > W / 2 ? -1 : 1) * (gw / 2 + 0.82), 0.6, W - 0.6), gh - 0.3, 0.56, 'aehre', st, r);
  }
  if (!ctx.hit(...S0[2].at(W / 2, 1, 0.7))) tuer(g, O, S0[2], W / 2, Math.min(gw, 2.2), 2.5, st, R(10), { hell: 0, paint: st.wc });
  S0.forEach((m, s) => pf(s, m.L).forEach((u, i) => ctx.hit(...m.at(u, 1, 0.6)) || P.pier(g, m, u, 0.6, Math.min(B.y - 0.35, 4.2), st.lt, R(11, s, i), s % 2 && quer ? 0.36 : 0.5, O.tief - 0.4)));
  // ---- Dach: hoch, steil, voller Luken ----
  const p = clamp(it.st || R(12).r(1.35, 1.7), 1, 1.9),
    enden = schau ? [0, 0] : [1, 1],
    hip = schau ? 0 : R(13).p(form === 'scheune' ? [0.5, 0.5, 1, 0] : [0, 0.5, 0]),
    DA = dach(g, F, schau ? { ...B, W: B.W - (quer ? 0 : 0.4), D: B.D - (quer ? 0.4 : 0) } : B, st, it, (...a) => R(14, ...a), { p, quer, mat: fach ? 'fach' : mat === 'putz' ? 'putz' : 'stein', hip, ends: enden, ov: 0.5, ox: schau ? 0 : 0.42, gw: !schau, winr: quer ? 0 : 1 });
  let top = DA.ridge;
  const Hd = p * DA.rd;
  if (schau) (quer ? [B.S[0], B.S[2]] : [B.S[1], B.S[3]]).forEach((m, i) => (top = Math.max(top, T.schau(g, m, m.L / 2, B.y, DA.rd, Hd, it.gi || 'treppe', st, (...a) => R(15, i, ...a), { ctx, voll: 0, luke: quer && !i && laden ? 1 : 0 }).top)));
  const reihen = clamp(Math.floor((DA.rd - 0.5) / 1.15), 1, 4),
    zk = [];
  // Zwerchhaus mit Ladewinde über dem Tor, sonst Winde im Giebel
  let vk = 0;
  if (laden) {
    if (quer) {
      const m = vor(B.S[0], fach ? 0.06 : 0);
      ladeluke(g, m, m.L / 2, B.y + 0.35, 0.55, 1.45, { tc: st.tc, lu: st.pt }, r, true);
      stopp.push(B.y + 0.3);
      vk = B.y + Math.min(2.4, Hd * 0.6);
      phase(() => ladewinde(g, F, { R: (...a) => R(16, ...a), tc: st.tc, rk: st.rk === 'stroh' ? 'schindel' : st.rk }, B.d + (fach ? 0.05 : 0), vk, { seed: it.seed, kb: it.kb || 1 }, ctx, 0.35 + O.gy(S0[0].at(W / 2, 0, 1.5)), stopp, st.rk === 'stroh' ? PAL.schindel[1] : st.rc), 2)(g);
    } else
      for (const [k, u] of tore.entries()) {
        const x = u - W / 2,
          w = clamp(W * 0.11, 1.15, 1.7),
          z = T.zwerch(g, F, x, B.d, w, B.y, 0.75, p, st, (...a) => R(17, k, ...a), { art: schau ? 'spitz' : 'fach', ctx, tiefe: B.d + 0.1, luke: 1, win: 0 });
        zk.push([x, w]);
        top = Math.max(top, z.top);
        ladeluke(g, vor(wallMap(F, x - w, B.d, x + w, B.d, 0), fach || !schau ? 0.06 : 0), w, B.y + 0.25, 0.52, 1.4, { tc: st.tc, lu: st.pt }, r, true);
        vk = B.y + 0.75 + p * w * 0.55;
        phase(() => ladewinde(g, F.sub(x, 0, 0), { R: (...a) => R(18, k, ...a), tc: st.tc, rk: st.rk === 'stroh' ? 'schindel' : st.rk }, B.d + 0.05, vk, { seed: it.seed + k * 7, kb: k ? 2 : it.kb || 1 }, ctx, 0.35 + O.gy(S0[0].at(u, 0, 1.5)), [...stopp, B.y + 0.2], st.rk === 'stroh' ? PAL.schindel[1] : st.rc), 2)(g);
      }
  }
  const bh = clamp(DA.rl / 2.1, 2, 14) | 0;
  if (st.rk !== 'stroh')
    for (const s of [1, -1])
      for (let j = 0; j < reihen; j++) {
        const z = DA.rd * (1 - (j + 0.62) / (reihen + 0.55)),
          h2 = 0.62 - j * 0.05,
          k = Math.max(1, bh - j);
        for (let i = 0; i < k; i++) {
          const rand = (hip ? (DA.rd - z) * (hip === 1 ? 0.85 : 0.35) : 0) + 0.8,
            x = ((i + 0.5) / k - 0.5) * (DA.rl - 2 * rand);
          if (!quer && s > 0 && zk.some(([a, w]) => Math.abs(a - x) < w + 0.75 && z > DA.rd - (0.75 / p + w) - 0.6)) continue;
          if (z > 0.8) schlepp(g, DA, x, s, z, 0.78 - j * 0.06, h2, st, R(19, s + 1, j, i), ctx);
        }
      }
  else
    for (const s of [1, -1])
      for (let i = 0, N = Math.floor(DA.rl / 3.2); i < N; i++) {
        const x = ((i + 0.5) / N - 0.5) * (DA.rl - 2.5);
        if (DA.rd > 2.3 && (quer || s < 0 || !zk.some(([a, w]) => Math.abs(a - x) < w + 1))) T.gaube(g, DA.RFF, DA, x * s, s, DA.rd, st, R(19, i, s + 1), ctx);
      }
  if (it.ne ?? R(20).is(0.45)) nest(g, DA, DA.re * 0.55 * (R(21).is(0.5) ? 1 : -1), R(22));
  for (const e of [-1, 1]) if (schau) B2.spitze(g, DA.RFF, e * (DA.rl / 2 + 0.05), top - 0.2, 0, r, st);
  // ---- Ware vor dem Tor ----
  const wa = R(23);
  for (const u of tore) {
    for (const e of [-1, 1]) {
      const p = S0[0].at(clamp(u + e * (gw / 2 + 1.5), 0.7, W - 0.7), 0, form === 'scheune' ? 0.95 : 0.6),
        z = new Frame(p[0], ctx.h(p[0], p[2]), p[2], f.r);
      if (!ctx.free(p[0], p[2], 0.5) || wa.is(0.2)) continue;
      for (let i = 0; i < 3; i++) mini.sack(g, z.sub((i - 1) * 0.5, 0, wa.r(-0.1, 0.1), wa()), wa);
      mini.sack(g, z.sub(0.2, 0.42, 0, wa()), wa);
    }
  }
  if (L > 7) {
    const m = B.S[2],
      p = m.at(m.L * (R(24).is(0.5) ? 0.2 : 0.8), 0, 1.4);
    if (ctx.free(p[0], p[2], 1.2) && Math.abs(ctx.h(p[0], p[2]) - y0) < 0.6) DECO.cart(g, new Frame(p[0], ctx.h(p[0], p[2]), p[2], f.r + r.r(-0.2, 0.2)), R(25));
  }
  B2.kram(g, ctx, S0[1], R(26), ['sack', 'crate', 'barrel', 'hay', 'bush'], { y0, n: 2, o: 0.9 });
  g.out.door = fuss;
  g.out.top = y0 + top + 0.8;
  return g;
}
// ---------- Schule und Bibliothek ----------
const EINBAND = [hex(0x8f2f28), hex(0x2f5d6f), hex(0x5a6f34), hex(0xb9862f), hex(0x5d3a63), hex(0x7a4a2c), hex(0xd8c8a0), hex(0x27405f)];
// Bücherstapel auf der Bank
function buecher(g, f, r) {
  let y = 0;
  for (let i = 0, n = 3 + r.i(4); i < n; i++) {
    const h = r.r(0.05, 0.09),
      e = f.sub(0, y, 0, r.r(-0.5, 0.5));
    g.box(e, 0, 0, 0, 0.34, h, 0.25, r.p(EINBAND));
    g.box(e, 0.012, 0.012, 0.006, 0.33, h - 0.024, 0.25, hex(0xf3ecd8));
    y += h;
  }
}
export function schule(it, ctx) {
  const O = T.ort(it, ctx, 84),
    { g, R, f, L, D, y0 } = O,
    q = R(1),
    n = clamp(it.h || 2, 1, 4),
    form = it.bo || (Math.min(L, D) > 8.5 && Math.max(L, D) < 1.7 * Math.min(L, D) ? q.p(['kolleg', 'bib', 'kolleg', 'schule']) : q.p(['bib', 'schule', 'bib', 'schule'])),
    mat = it.mat || (form === 'schule' ? R(2).p(['fach', 'fach', 'ziegel']) : form === 'bib' ? R(2).p(['stein', 'putz', 'ziegel']) : R(2).p(['putz', 'fach', 'ziegel', 'stein'])),
    st = T.stil(it, R, { mat, roofs: ['schiefer', 'ziegel', 'schiefer', 'schindel'] }),
    fach = mat === 'fach',
    r = R(3),
    sx = R(4).is(0.5) ? 1 : -1,
    zeichen = it.zu || 'buch';
  let fuss,
    top = 0;
  const hs = [form === 'bib' ? 3.5 : 3.1, form === 'bib' ? 3.1 : 2.75, 2.6, 2.6].slice(0, n),
    ms = hs.map((_, i) => (fach && !i ? 'stein' : mat)),
    dt = fach || mat === 'holz' ? 'fach' : mat === 'putz' ? 'putz' : 'stein',
    hoch = (i, s) => ({ w: i || !fach ? (form === 'bib' ? 1.05 : 0.92) : 0.85, h: hs[i] - 1.25, v: 0.78, kind: fach ? (i ? 'rect' : 'arch') : form === 'bib' ? 'gothic' : 'arch', mull: 1, lead: undefined, box: s === 0 && i ? 0.35 : 0, vorhang: 0.1, paint: form === 'schule' && fach && i ? 0.5 : 0 });
  if (form === 'kolleg') {
    // Zwei Flügel über Eck, der Treppenturm steht im Winkel
    const wt = clamp(Math.min(L, D) * 0.44, 3, 6),
      A = f.sub(0, 0, -D / 2 + wt / 2 + 0.1),
      Bf = f.sub(sx * (L / 2 - wt / 2 - 0.1), 0, wt / 2 + 0.1),
      Lb = D - wt - 0.2,
      rad = clamp(wt * 0.3, 0.9, 1.6),
      ue = (s, u, m) => s === 0 && (sx > 0 ? u > m.L - wt : u < wt),
      op = { fen: hoch };
    const a = koerper(g, O, A, L - 0.2, wt, hs, ms, st, (...x) => R(5, ...x), ctx, { ...op, zu: (i, s, u, b, m) => ue(s, u, m), extra: (i, s, m) => (i || s !== 2 ? [] : [{ u: m.L / 2, v: 0.02, w: 1, h: 2.1, arch: true, tuer: 1 }]) }),
      b = koerper(g, O, Bf, wt, Lb, hs, ms, { ...st }, (...x) => R(6, ...x), ctx, { ...op, zu: (i, s) => s === 2 }),
      p = R(7).r(1.05, 1.4),
      DA = dach(g, A, a, st, it, (...x) => R(8, ...x), { p, mat: dt, sag: 0, hip: R(9).p([0, 0.5]) }),
      DB = dach(g, f.sub(sx * (L / 2 - wt / 2 - 0.1), 0, wt / 4 + 0.1), { ...b, D: Lb + wt / 2 }, st, it, (...x) => R(10, ...x), { p, quer: 1, mat: dt, sag: 0, ends: [1, 0], winr: 1 });
    tuer(g, O, rectSides(A, (L - 0.2) / 2, wt / 2, 0)[2], (L - 0.2) / 2, 1, 2.1, st, R(11), { hell: 0, paint: st.wc });
    const cx = sx * (L / 2 - wt - 0.1 - rad * 0.55),
      cz = -D / 2 + wt + 0.1 + rad * 0.55,
      W = wendel(g, O, f.sub(cx, 0, cz), rad, a.y + p * (wt / 2) * 0.62 + 1.2, st, (...x) => R(12, ...x), ctx, { mat: fach ? 'putz' : mat, tuerS: sx > 0 ? 7 : 1, zeichen, frei: (s) => (sx > 0 ? [0, 7, 6, 5].includes(s) : [0, 1, 2, 3].includes(s)) });
    fuss = W.fuss;
    top = Math.max(W.top, DA.ridge);
    // Erker mit Büchern am Flügel vorn
    if (n > 1) buecherErker(g, rectSides(Bf, wt / 2, Lb / 2, 0)[0], wt / 2, hs, st, R, fach, form);
    const gi = B2.at(rectSides(Bf, wt / 2, Lb / 2, 0)[0], wt / 2, 0);
    T.relief(g, vor(wallMap(gi, -1, 0, 1, 0, 0), fach ? 0.05 : 0.03), 1, a.y + Math.min(1.1, p * wt * 0.2), clamp(wt * 0.14, 0.4, 0.7), zeichen, st, r);
    // Schulhof im Winkel
    const hx0 = sx > 0 ? -L / 2 + 0.2 : -L / 2 + wt + 0.2,
      hx1 = sx > 0 ? L / 2 - wt - 0.2 : L / 2 - 0.2,
      hz0 = -D / 2 + wt + 0.2;
    T.vorplatz(g, f, hx0, hx1, hz0, D / 2 - 0.2, O, ctx, st, R(13));
    const bx = (hx0 + hx1) / 2 - sx * (hx1 - hx0) * 0.2,
      bz = hz0 + (D / 2 - hz0) * 0.6,
      bp = f.p(bx, 0, bz);
    if (hx1 - hx0 > 3 && D / 2 - hz0 > 2.6 && ctx.free(bp[0], bp[2], 0.4)) {
      B2.courtTree(g, new Frame(bp[0], ctx.h(bp[0], bp[2]), bp[2], 0), clamp((hx1 - hx0) * 0.55, 2.4, 4), R(14));
      const z = f.p(bx, 0, bz + 1.2);
      mini.bench(g, new Frame(z[0], ctx.h(z[0], z[2]), z[2], f.r), r);
    }
    for (let i = 0, N = Math.floor(DA.rl / 2.8); i < N; i++) if (R(15, i).is(0.8)) T.gaube(g, DA.RFF, DA, -((i + 0.5) / N - 0.5) * (DA.rl - 1.6), -1, DA.rd, st, R(16, i), ctx);
    for (let i = 0, N = Math.floor((Lb - 0.5) / 2.4); i < N; i++) T.gaube(g, DB.RFF, DB, DB.rl / 2 - 1.4 - i * 2.4, -1, DB.rd, st, R(17, i), ctx);
    kamin(g, DA, -sx * DA.rl * 0.3, -DA.rd * 0.3, 0.7, R, st);
  } else {
    const bib = form === 'bib',
      tr = bib ? clamp(Math.min(L, D) * 0.2, 0.9, 1.7) : 0, // Treppenturm an der Ecke
      quer = L < D * 0.9,
      W = L - 0.2 - (bib ? tr * 0.9 : 0),
      T2 = D - 0.2 - (bib ? tr * 0.75 : 0.5),
      F = f.sub(bib ? -sx * tr * 0.45 : 0, 0, bib ? -tr * 0.37 : -0.25),
      tu = bib ? null : W / 2,
      eck = (s, u, m) => bib && ((s === 0 && (sx > 0 ? u > m.L - tr * 1.35 : u < tr * 1.35)) || (s === (sx > 0 ? 1 : 3) && (sx > 0 ? u < tr * 1.35 : u > m.L - tr * 1.35))),
      B = koerper(g, O, F, W, T2, hs, ms, st, (...x) => R(5, ...x), ctx, {
        jet: 0,
        fen: hoch,
        zu: (i, s, u, b, m) => eck(s, u, m),
        extra: (i, s, m, v) => {
          if (i) return bib && s === 0 && i < 3 && n > 1 ? [{ u: m.L / 2 - sx * tr * 0.5, v, w: 2.0, h: hs[i], zu: 1 }] : [];
          if (s === 2) return [{ u: m.L / 2, v: 0.02, w: 1, h: 2.1, arch: true, tuer: 1 }];
          return s || bib ? [] : [{ u: tu, v: 0.02, w: 1.45, h: 2.35, arch: true, tuer: 1 }];
        },
      }),
      S0 = rectSides(F, W / 2, T2 / 2, 0),
      schau = bib && R(18).is(0.6) && !it.gi ? R(19).p(['treppe', 'volute', 'welle']) : it.gi && it.gi !== 'fach' ? it.gi : null,
      p = R(7).r(1.1, 1.5),
      DA = dach(g, F, schau ? { ...B, W: B.W - (quer ? 0 : 0.4), D: B.D - (quer ? 0.4 : 0) } : B, st, it, (...x) => R(8, ...x), { p, quer, mat: dt, ends: schau ? [0, 0] : [1, 1], ox: schau ? 0 : 0.34, gw: !schau, hip: schau ? 0 : R(9).p([0, 0.5, 1]) });
    if (schau) (quer ? [B.S[0], B.S[2]] : [B.S[1], B.S[3]]).forEach((m, i) => (top = Math.max(top, T.schau(g, m, m.L / 2, B.y, DA.rd, p * DA.rd, schau, st, (...x) => R(20, i, ...x), { ctx, voll: quer && !i }).top)));
    top = Math.max(top, DA.ridge);
    if (!ctx.hit(...S0[2].at(W / 2, 1, 0.6))) tuer(g, O, S0[2], W / 2, 1, 2.1, st, R(11), { hell: 0, paint: st.wc });
    if (bib) {
      const cx = sx * (L / 2 - tr - 0.12),
        cz = D / 2 - tr - 0.12,
        Wd = wendel(g, O, f.sub(cx, 0, cz), tr, DA.quer ? B.y + p * W * 0.25 + 1.4 : B.y + 1.6 + tr * 0.5, st, (...x) => R(12, ...x), ctx, { tuerS: 0, zeichen, frei: (s) => (sx > 0 ? [0, 1, 2, 7].includes(s) : [0, 1, 6, 7].includes(s)) });
      fuss = Wd.fuss;
      top = Math.max(top, Wd.top);
      const u = W / 2 - sx * tr * 0.5;
      if (n > 1) buecherErker(g, S0[0], u, hs, st, R, fach, form);
      if (!quer && L > 7) {
        const z = T.zwerch(g, F, -sx * tr * 0.5, B.d, clamp(W * 0.17, 1.2, 2.2), B.y, 0.5, p, st, (...x) => R(21, ...x), { art: schau || (fach ? 'fach' : 'welle'), ctx, tiefe: B.d + 0.1 });
        top = Math.max(top, z.top);
      }
    } else {
      // Schulhaus: Vordach, Glocke im Dachreiter, Tafel, Bänke
      const m = S0[0];
      P.door(g, m, tu, R(22), { w: 1.38, h: 2.35, v: 0.03, paint: st.pt, frame: st.tc, stoneC: st.lt, step: false });
      fuss = T.stufen(g, m, tu, 2.1, 0.03, 0.06, O, st, R(23), { podest: 0.35 });
      for (const e of [-1, 1]) P.lantern(g, m, tu + e * 1.05, 1.85, r);
      T.relief(g, vor(m, 0.04), tu, 2.78 + 0.02, 0.44, zeichen, st, r);
      const rt = clamp(DA.rd * 0.34, 0.8, 1.5),
        e = DA.RFF.sub(quer ? -DA.rl * 0.3 : 0, 0, 0, quer ? Math.PI / 2 : 0);
      top = T.turm(g, e, rt, { v0: DA.ridge - rt * p * 0.62 - 0.35, TH: DA.ridge + 1.6 + rt * 0.4, bh: 1.35, mat: 'holz', st, R: (...x) => R(24, ...x), ctx, uhr: rt > 1.05 ? [0] : [], art: it.tu || R(25).p(['zelt', 'acht', 'spitz', 'zwiebel']), fahne: 1 });
      tafel(g, m, tu + sx * Math.min(2.2, W * 0.32), st, R(26), O, ctx);
      if (!quer && W > 7.5 && R(27).is(0.7)) {
        const z = T.zwerch(g, F, 0, B.d, clamp(W * 0.17, 1.2, 2), B.y, 0.4, p, st, (...x) => R(28, ...x), { art: fach ? 'fach' : R(29).p(['treppe', 'welle']), ctx, tiefe: B.d + 0.1, uhr: rt > 1.05 ? 0 : 1 });
        top = Math.max(top, z.top);
      }
    }
    for (const s of [1, -1])
      for (let i = 0, N = Math.floor(DA.rl / 2.7); i < N; i++) {
        const x = ((i + 0.5) / N - 0.5) * (DA.rl - 1.8);
        if (!quer && s > 0 && (Math.abs(x + (bib ? sx * tr * 0.5 : 0)) < W * 0.17 + 1 || (bib && x * sx > W / 2 - tr * 2 - 0.6))) continue;
        if (quer && bib && s * sx >= 0 && x > DA.rl / 2 - tr * 2.4) continue;
        if (R(30, i, s + 1).is(0.8)) T.gaube(g, DA.RFF, DA, x * s, s, DA.rd, st, R(31, i, s + 1), ctx);
      }
    kamin(g, DA, -sx * DA.rl * 0.32, -DA.rd * 0.3, 0.7, R, st);
    // vor dem Haus: Bänke, Bücherstapel, Kübel
    for (const e of [-1, 1]) {
      const u = clamp((bib ? W / 2 - sx * tr : W / 2) + e * W * 0.27, 0.9, W - 0.9),
        z = S0[0].at(u, 0, 0.55);
      if ((bib && Math.abs(u - (sx > 0 ? W : 0)) < tr * 2 + 0.8) || (!bib && e === sx) || !ctx.free(z[0], z[2], 0.2) || Math.abs(ctx.h(z[0], z[2]) - y0) > 0.7) continue;
      const k = new Frame(z[0], ctx.h(z[0], z[2]), z[2], f.r);
      mini.bench(g, k, r);
      buecher(g, k.sub(0.4, 0.47, 0), r);
    }
    B2.kram(g, ctx, S0[2], R(32), ['bush', 'pot', 'barrel', 'bush'], { y0, n: 2, avoid: [W / 2] });
  }
  g.out.door = fuss || f.p(0, 0, D / 2 + 0.6);
  g.out.top = y0 + top + 0.8;
  T.zeiger(g);
  return g;
}
// Erker über ein oder zwei Geschosse, in seinen Fenstern stehen Bücher
function buecherErker(g, m0, u, hs, st, R, fach, form) {
  const no = Math.min(2, hs.length - 1),
    c = { pc: st.pc, tc: st.tc, pt: st.pt, rk: st.rk === 'stroh' ? 'schindel' : st.rk, rc: st.rc, lead: undefined, lt: st.lt, stein: !fach, bc: st.mat === 'ziegel' ? st.bc : null, vorhang: null, hoch: false };
  let y = hs[0];
  for (let i = 0; i < no; i++) {
    const m = ab(m0, 0, y),
      h = hs[i + 1],
      sl = 1.05;
    erker(g, m, u, h, sl, R(40), c, i === 0, i === no - 1, form === 'bib' ? 2 : 4);
    y += h;
  }
  buecherband(g, m0, u, hs, no, st, R(41));
}
// Buchreihen auf den Fensterbänken des Erkers
const buecherband = phase(function (g, m, u, hs, no, st, r) {
  let y = hs[0];
  for (let i = 0; i < no; i++) {
    const h = hs[i + 1];
    for (const v of [1.09, 1.52]) {
      if (v > h - 0.95 && v > 1.1) continue;
      holz(g, () => g.hx(m, u - 0.46, u + 0.46, y + v - 0.03, y + v, 0.88, 1.05, st.tc));
      for (let x = u - 0.43; x < u + 0.38; ) {
        const b = r.r(0.05, 0.09);
        if (r.is(0.85)) g.hx(m, x, x + b - 0.008, y + v, y + v + r.r(0.2, 0.31), 0.9, 1.0, vary(r, r.p(EINBAND), 0.12));
        x += b;
      }
    }
    y += h;
  }
}, 2);
// Schiefertafel mit Kreide neben der Tür
const tafel = phase(function (g, m, u, st, r, O, ctx) {
  const e = m.at(u, 0, 0.75);
  if (!ctx.free(e[0], e[2], 0.3)) return;
  const y = O.gy(e),
    f = B2.at(m, u, 0.75, y),
    b = { at: (a, v, o) => f.p(a, v, o - v * 0.2 + 0.15) };
  holz(g, () => {
    for (const s of [-1, 1]) g.beam(b, s * 0.62, 0, s * 0.5, 1.75, 0.08, -0.06, 0.02, st.tc);
    g.beam({ at: (a, v, o) => f.p(a, v, -0.55 + v * 0.22 + o) }, 0, 0, 0, 1.6, 0.07, -0.05, 0, st.tc);
    g.hx(b, -0.66, 0.66, 0.62, 0.7, -0.02, 0.12, st.tc);
    g.hx(b, -0.6, 0.6, 0.66, 1.62, 0, 0.05, st.wc);
  });
  g.hx(b, -0.53, 0.53, 0.73, 1.55, 0.05, 0.06, hex(0x2c3a36));
  const w = hex(0xeef0e6),
    l = (a, c, d, k, s = 0.022) => g.beam(b, a, c, d, k, s, 0.06, 0.067, w);
  if (r.is(0.5)) {
    // 1 + 2 = 3
    l(-0.42, 1.05, -0.42, 1.35);
    l(-0.3, 1.2, -0.18, 1.2);
    l(-0.24, 1.14, -0.24, 1.26);
    l(-0.12, 1.33, 0, 1.33), l(0, 1.33, 0, 1.2), l(0, 1.2, -0.12, 1.06), l(-0.12, 1.06, 0.02, 1.06);
    l(0.09, 1.23, 0.2, 1.23), l(0.09, 1.16, 0.2, 1.16);
    l(0.28, 1.34, 0.4, 1.34), l(0.4, 1.34, 0.4, 1.06), l(0.29, 1.2, 0.4, 1.2), l(0.28, 1.06, 0.4, 1.06);
  } else {
    // Haus mit Sonne
    l(-0.3, 0.9, 0, 0.9), l(-0.3, 0.9, -0.3, 1.15), l(0, 0.9, 0, 1.15), l(-0.34, 1.13, -0.15, 1.35), l(-0.15, 1.35, 0.04, 1.13), l(-0.3, 1.15, 0, 1.15);
    g.arc(b, 0.28, 1.32, 0.06, 0.085, 0, TAU, 9, 0.06, 0.067, w);
    for (let i = 0; i < 6; i++) l(0.28 + Math.cos(i * 1.05) * 0.11, 1.32 + Math.sin(i * 1.05) * 0.11, 0.28 + Math.cos(i * 1.05) * 0.16, 1.32 + Math.sin(i * 1.05) * 0.16, 0.016);
  }
}, 2);
