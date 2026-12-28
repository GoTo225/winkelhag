// Nachbarn verschiedener Art: Burgmauern, Klostergärten, Ruinenreste, Pilgerwege, Marktsegel, Feldtore, Treppen am Hang, Gärten.
// Jede Regel hat mehrere Spielarten. Welche es wird, folgt aus Lage und Zufall des Paars. Aufbau einer Regel: siehe verbund.js
import { waende, gang, bruecke, bogenweg, flachweg, gerade, trocken, steil, laternenpfahl, fr, aus, wimpel, irrlicht, hecken, blumenband, tuecher } from './verbund-boden.js';
import { strecke, holz } from './verbund-baum.js';
import * as B from './kapelle-teile.js';
import * as H from './hof-teile.js';
import { mini, DECO } from './props.js';
import { courses, mkArch, creeper, rough, herbBed, courtTree, laundry, bunting, cloth } from './build2.js';
import { hecke } from './wunder-irrgarten.js';
import { kette } from './wunder-teile.js';
import { tafel, misch } from './gilde-teile.js';
import { busch, rosen, TUCH } from './zierde-teile.js';
import { kante, auf, lot as zurKante } from './harbor-ground.js';
import { kran, waren } from './harbor-parts.js';
import { zwischen } from './verbund.js';
import { half } from './util.js';
const { P, PAL, IRON, GOLD, SEIL, M, K, Frame, lerp, clamp, hyp, vary, hex, WL, wallMap } = B;
const ob = (g, p, r) => (g.out.obst ??= []).push([p[0], p[2], r]),
  // die echten Wände beider Bauten auf der Verbindungslinie, sonst ihr Umriss
  echt = (v, h = 1.3) => {
    const y = Math.max(v.h(...v.P), v.h(...v.Q)) + h,
      w = waende(v, y, [0], 4)(y);
    return w ? [[w.p[0], w.p[2]], [w.q[0], w.q[2]]] : [v.P, v.Q];
  },
  // Rahmen in der Mitte, +x von p nach q
  mitte = (p, q, y) => new Frame((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2, Math.atan2(q[0] - p[0], q[1] - p[1]) - Math.PI / 2),
  auf2 = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)],
  weit = (p, q) => hyp(q[0] - p[0], q[1] - p[1]),
  erde = (b, c) => (L, { c1, line }) => line(c1, L.weg.map((p) => ({ x: p[0], z: p[2] })), b, c);
// Wo soll das Tor stehen? Über dem Weg, der hindurchführt, sonst in der Mitte
function torstelle(v, p, q, W) {
  let t = 0.5,
    d = 9;
  const l = weit(p, q);
  for (let i = 2; i < 19; i++) if (v.W.pathNear(...auf2(p, q, i / 20), 0.1) && Math.abs(i / 20 - 0.5) < d) (t = i / 20), (d = Math.abs(t - 0.5));
  return clamp(t, (W / 2 + 0.1) / l, 1 - (W / 2 + 0.1) / l);
}
// Trittsteine entlang eines Bogenwegs
function platten(g, v, w, r, c = PAL.stone[2], b = 0.55, je = 0.62) {
  const n = Math.round(w.L / je);
  for (let i = 0; i < n; i++) for (const o of b > 0.7 ? [-0.36, 0.3] : [0]) {
    const p = w.at((i + 0.5) / n, o + r.r(-0.1, 0.1));
    if (v.nass(p[0], p[2]) || !v.frei(p[0], p[2], 0.05)) continue;
    g.cyl(fr([p[0], p[1] - 0.08, p[2]], r() * 3), 0, 0, 0, r.r(0.28, 0.38), r.r(0.24, 0.31), 0.13, 7, P.stoneC(r, c, 0.7));
  }
}
// Fackel am eisernen Korb
function fackel(g, m, u, y, r) {
  const a = m.at(u, y, 0.02),
    b = m.at(u, y + 0.18, 0.3),
    f = new Frame(...b);
  g.tube(a, b, 0.03, IRON, 5);
  g.cyl(f, 0, 0, 0, 0.06, 0.13, 0.2, 7, IRON, 0, false);
  for (let i = 0; i < 4; i++) g.leaf([b[0], b[1] + 0.27 + i * 0.06, b[2]], 0.24 - i * 0.035, [0, 1, 0], hex([0xff8a2a, 0xffb040, 0xffd070, 0xfff0b0][i]), K.fire);
  g.out.lamps.push([b[0], b[2], 4.2, b[1] + 0.3]);
}
// ---------- Burg: Zinnenmauer mit Tor, hohe Brücke, Wehrgang aus Holz ----------
function zinnenmauer(g, v, st, r, art) {
  const [p, q] = echt(v, 1.6),
    l = weit(p, q);
  if (l < 0.5) return;
  const voll = v.b.t === 'keep' || v.b.t === 'tower' || v.b.t === 'church' || v.b.t === 'abbey',
    H0 = voll ? 3.1 : 2.3,
    t = 0.62,
    form = r.i(4),
    tw = l > 6.4 ? 2.5 : l > 3.4 ? 1.7 : 0,
    W = tw && tw + 1.5,
    tt = tw ? torstelle(v, p, q, W) : 0.5,
    boden = (a, b) => [0, 0.25, 0.5, 0.75, 1].map((k) => ((e) => v.h(...e))(auf2(p, q, lerp(a, b, k)))),
    stueck = (a, b, h, tor) => {
      if ((b - a) * l < 0.12) return;
      const y = boden(a, b),
        A = auf2(p, q, a),
        E = auf2(p, q, b),
        F = mitte(A, E, tor ? Math.min(...y) * 0.5 + Math.max(...y) * 0.5 : Math.max(...y)),
        L = (b - a) * l,
        u = Math.max(0.7, F.y - Math.min(...y) + 0.5),
        m = wallMap(F, -L / 2, t / 2, L / 2, t / 2),
        n = wallMap(F, L / 2, -t / 2, -L / 2, -t / 2);
      if (!tor) {
        P.stone(g, m, L, -u, h, [], st.sc, r, { t, both: true, len: 0.62 });
        P.battle(g, m, L, h, r, st.sc, { t, form, w: Math.min(0.62, L * 0.5) });
        for (let k = 0.25; k < L; k += 0.5) ob(g, m.at(k, 0, -t / 2), 0.42);
        return;
      }
      const X = mkArch(tw, r.p([0, 0, 0.25]) * tw, 0),
        hh = Math.max(2.3, 1.2 + X.rise),
        o = Math.max(h + 0.55, hh + 0.6);
      P.stone(g, m, L, -u, o, [{ u: L / 2, v: -u - 0.1, w: tw, h: hh + u + 0.1, arch: true }], st.sc, r, { t, both: true, len: 0.62 });
      for (const k of [m, n]) {
        X.ring(g, k, L / 2, hh - X.rise, 0.3, -t / 2, 0.12, () => P.stoneC(r, st.lt, 0.5));
        for (const e of [-1, 1]) P.quoins(g, k, L / 2 + (e * tw) / 2, e, -0.2, hh - X.rise, st.lt, r, { o0: -t / 2, o1: 0.11, over: 0, w: [0.26, 0.4] });
      }
      if (art === 'stube' && L > 3) {
        // kleine Wachstube über dem Tor
        const f = F.sub(0, o - 0.05, 0);
        holz(g, () => { for (const x of [-L / 2 + 0.1, L / 2 - 0.1]) for (const z of [-0.72, 0.72]) H.bar(g, F.p(x, o - 0.75, Math.sign(z) * t * 0.5), f.p(x, 0.02, z), 0.13, 0.13, st.tc); g.box(f, 0, -0.02, 0, L + 0.1, 0.16, 1.66, st.tc); });
        for (const k of [wallMap(f, -L / 2, 0.76, L / 2, 0.76, 0.12), wallMap(f, L / 2, -0.76, -L / 2, -0.76, 0.12)]) {
          P.boards(g, k, L, 0, 1.45, [], st.wc, r, {});
          holz(g, () => { for (const x of [0.08, L / 2, L - 0.08]) g.hx(k, x - 0.08, x + 0.08, 0, 1.5, -0.1, 0.06, vary(r, st.tc, 0.08)); g.hx(k, 0, L, 1.38, 1.52, -0.1, 0.07, st.tc); });
          for (const x of [L * 0.27, L * 0.73]) P.win(g, k, x, 0.55, 0.5, 0.6, r, { frame: st.tc, paint: st.pt, kind: 'rect', sh: 0 });
        }
        for (const k of [wallMap(f, L / 2, 0.76, L / 2, -0.76, 0.12), wallMap(f, -L / 2, -0.76, -L / 2, 0.76, 0.12)]) P.boards(g, k, 1.52, 0, 1.45, [], st.wc, r, {});
        P.gableRoof(g, f, { L: L + 0.05, D: 0.8, y: 1.55, p: 1.05, ov: 0.3, ox: 0.25, kind: st.rk === 'stroh' ? 'schindel' : st.rk, col: st.rk === 'stroh' ? PAL.schindel[1] : st.rc, gable: 3, mat: 'holz', pc: st.wc, tc: st.tc, seed: r.i(1e6), winr: 0, sag: 0.03 });
      } else {
        P.battle(g, m, L, o, r, st.sc, { t, form });
        const c = PAL.paint[r.i(7)];
        for (const k of [m, n]) P.drape(g, k, r.is(0.5) ? 0.4 : L - 0.4, o - 0.4, 0.44, 1.35, c, r);
      }
      // Fallgitter, halb hochgezogen, oder Torflügel
      if (r.is(0.5)) {
        for (let i = 0; i <= Math.round(tw / 0.26); i++) ((x) => g.hx(m, x - 0.025, x + 0.025, hh - 0.75, hh + 0.1, -t / 2 - 0.03, -t / 2 + 0.03, IRON))(L / 2 - tw / 2 + 0.06 + (i * (tw - 0.12)) / Math.round(tw / 0.26));
        for (const y of [hh - 0.6, hh - 0.28]) g.hx(m, L / 2 - tw / 2, L / 2 + tw / 2, y, y + 0.05, -t / 2 - 0.035, -t / 2 + 0.035, IRON);
      } else for (const e of [-1, 1]) H.fluegel(g, F.sub((e * tw) / 2 - e * 0.02, 0.06, -t / 2, -e * (Math.PI - 1.75 - r() * 0.3)), e, tw / 2 - 0.05, hh - X.rise * 0.6, r, st.pt, IRON);
      for (const e of [-1, 1]) fackel(g, m, L / 2 + e * (tw / 2 + 0.42), 1.75, r), ob(g, F.p(e * (tw / 2 + 0.4), 0, 0), 0.45);
    },
    zug = (a, b) => {
      // in Stufen am Hang
      const dy = Math.abs(v.h(...auf2(p, q, a)) - v.h(...auf2(p, q, b))),
        n = clamp(Math.ceil(dy / 0.55), 1, Math.max(1, Math.floor(((b - a) * l) / 1.3)));
      for (let i = 0; i < n; i++) stueck(lerp(a, b, i / n), lerp(a, b, (i + 1) / n), H0, false);
    },
    e0 = -0.3 / l,
    e1 = 1 + 0.3 / l;
  if (!tw) return zug(e0, e1);
  zug(e0, tt - W / 2 / l);
  stueck(tt - W / 2 / l, tt + W / 2 / l, H0, true);
  zug(tt + W / 2 / l, e1);
  if (r.is(0.6)) ((m) => creeper(g, m, m.L * 0.5, 0.5, () => H0 * r.r(0.6, 0.95), r))(wallMap(mitte(p, auf2(p, q, Math.max(0.05, tt - W / 2 / l)), v.h(...p)), -0.3, t / 2, 0.3, t / 2));
}
const TURM = ['keep', 'tower'];
const wehr = {
  n: 'wehr',
  von: TURM,
  zu: ['keep', 'tower', 'church', 'abbey', 'inn', 'house', 'barn', 'smithy', 'kapelle', 'rundkap', 'stabkirche', 'rathaus', 'ruin', 'stallkoppel', 'uhrturm', 'zunfthaus', 'muenze', 'sternwarte', 'alchemie', 'kornhaus', 'theater', 'bibliothek'],
  weite: 11,
  nah: 0.5,
  max: 4,
  tasten: true,
  plan(v) {
    if (zwischen(v.a, v.b, v.gap) || !trocken(v) || steil(v) > 0.55) return null;
    const r = v.R(3),
      turm = TURM.includes(v.b.t) || ['uhrturm', 'sternwarte', 'alchemie'].includes(v.b.t),
      hoch = turm && v.gap > 2.4 && r.is(0.4),
      weg = gerade(v, hoch ? 4.4 : 0);
    if (hoch && Math.abs(weg[0][1] - weg[1][1]) < 2.4) {
      const y = Math.max(weg[0][1], weg[1][1]);
      return { weg: weg.map((p) => [p[0], y, p[2]]), breit: 1.9, hoch: true, art: r.p(['bruecke', 'gang']), key: 'hoch' };
    }
    return { weg: gerade(v), breit: 0.8, wegfrei: true, tor: v.gap > 3 ? 2 : 0, art: r.p(['zinnen', 'zinnen', 'stube']), key: 'zinnen' };
  },
  bau(g, v, L) {
    const st = aus(v.a, ['schiefer', 'ziegel', 'schindel']),
      r = v.R(1);
    if (L.art === 'gang') {
      const y0 = L.weg[0][1] - 4.4,
        G = waende(v, y0 + 4.2, [0, -0.85, 0.85], 2.6, 2.6),
        a = G(y0 + 3.6),
        b = a && G(y0 + 5.2);
      if (b && Math.max(a.a1, a.b1, b.a1, b.b1) < 0.75 && Math.abs(a.L - b.L) < 0.8 && a.L > 1.2) return gang(g, a.L > b.L ? a.p : b.p, a.L > b.L ? a.q : b.q, st, r, y0 + 3.4);
      return zinnenmauer(g, v, st, r, 'zinnen');
    }
    if (L.art === 'bruecke') return bruecke.bau(g, v, L);
    zinnenmauer(g, v, st, r, L.art);
  },
};
// ---------- Kloster und Kirche: Klostermauer mit Pforte, Kräutergarten, Lindengang ----------
const kloster = {
  n: 'kloster',
  von: ['abbey', 'church', 'spital', 'stabkirche', 'kapelle'],
  zu: ['bauerngarten', 'kelter', 'brauer', 'imkerei', 'obstwiese', 'rathaus', 'schule', 'bibliothek', 'badehaus', 'zunfthaus', 'uhrturm', 'zPavillon', 'zLinde', 'zBrunnen', 'field', 'mill', 'apotheke'],
  weite: 10,
  nah: 1.2,
  max: 3,
  tasten: true,
  plan(v) {
    const weg = gerade(v);
    if (!trocken(v, weg) || steil(v) > 0.5) return null;
    const art = v.gap < 2.6 ? 'mauer' : v.R(3).p(['mauer', 'kraeuter', 'linden']);
    return { weg, breit: art === 'mauer' ? 0.6 : 2.4, locker: art !== 'mauer', wegfrei: true, tor: art === 'mauer' ? 1.5 : 0, art, key: art };
  },
  bau(g, v, L) {
    const st = { ...aus(v.a), ...H.stil(v.a) },
      r = v.R(1),
      ctx = { h: v.h };
    if (L.art === 'mauer') {
      const [p, q] = echt(v),
        l = weit(p, q);
      if (l < 0.5) return;
      const W = Math.min(2.2, l);
      if (l < 2.4) return v.W.pathNear(...auf2(p, q, 0.5), 0.5) || H.hofmauer(g, p, q, ctx, st, r, 1.9);
      const t = torstelle(v, p, q, W),
        c = auf2(p, q, t),
        F = mitte(p, q, v.h(...c)),
        E = new Frame(c[0], F.y, c[1], F.r),
        m = wallMap(E, -W / 2, 0.24, W / 2, 0.24),
        n = wallMap(E, W / 2, -0.24, -W / 2, -0.24),
        A = mkArch(1.2, 0.3, 0);
      H.hofmauer(g, p, auf2(p, q, t - (W / 2 - 0.05) / l), ctx, st, r, 1.8);
      H.hofmauer(g, auf2(p, q, t + (W / 2 - 0.05) / l), q, ctx, st, r, 1.8);
      // Spitzbogen, darüber eine Nische mit Licht und ein Kreuz
      courses(g, m, W, -0.7, 3.5, st.sc, r, { ops: [{ u: W / 2, half: (y) => A.half(y - 1.15) }, { u: W / 2, half: (y) => (y > 2.72 && y < 3.2 ? 0.17 : 0) }], t: 0.48 });
      for (const k of [m, n]) {
        A.ring(g, k, W / 2, 1.15, 0.2, -0.24, 0.08, () => P.stoneC(r, st.lt, 0.5));
        for (const e of [-1, 1]) for (let y = 0; y < 1.1; y += 0.37) g.hx(k, W / 2 + e * 0.71 - 0.11, W / 2 + e * 0.71 + 0.11, y, Math.min(1.15, y + 0.36), -0.24, 0.08, P.stoneC(r, st.lt, 0.5));
      }
      B.kerze(g, E.p(0, 2.75, 0), 0.2, r, 0.045);
      g.out.lamps.push([E.x, E.z, 3.2, E.y + 2.9]);
      P.gableRoof(g, E, { L: W + 0.1, D: 0.3, y: 3.5, p: 1.1, ov: 0.18, ox: 0.1, kind: st.rk, col: st.rc, tc: st.tc, pc: st.sc, mat: 'stein', seed: r.i(1e6), winr: 0, gable: 0 });
      B.kreuz(g, E, 0, 4.0, 0, 0.8);
      for (const s of [-1, 1]) ob(g, E.p(s * 0.9, 0, 0), 0.35);
      if (l > 4.5) for (const s of [-1, 1]) ((c) => v.frei(c[0], c[2], 0.35) && busch(g, [c[0], v.h(c[0], c[2]) + 0.2, c[2]], 0.34, r, { cs: P.FLOWERS }))(E.p(s * 1.5, 0, 0.6));
      return;
    }
    const w = bogenweg(v, 0),
      n = Math.max(1, Math.round((w.L - 0.4) / 2));
    platten(g, v, w, r, PAL.stone[2], 0.8);
    for (const o of [-1, 1]) for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        p = w.at(t, o * 1.45);
      if (!v.frei(p[0], p[2], 0.6)) continue;
      const f = fr(p);
      if (L.art === 'kraeuter') {
        herbBed(g, f, 0.95, Math.min(1.8, w.L / n - 0.35), r, st, 1);
        for (const z of [-0.6, 0.6]) ob(g, f.p(0, 0, z), 0.5);
        const e = w.at(clamp((i + 1) / n, 0, 0.97), o * 1.45);
        if (i < n - 1 && v.frei(e[0], e[2], 0.3)) busch(g, [e[0], e[1] + 0.3, e[2]], 0.3, r, { b: 0, s: 0.13, fl: 1 });
      } else if ((i + (o > 0)) % 2 || n < 2) {
        // ein Baum, dem nächsten gegenüber eine Bank
        courtTree(g, f, r.r(2.9, 3.6), r);
        ob(g, p, 0.3);
      } else mini.bench(g, fr(p, p[3] - (o * Math.PI) / 2), r), ob(g, p, 0.6);
    }
    if (w.L > 3.2) ((q) => v.frei(q[0], q[2], 0.3) && laternenpfahl(g, fr(q, q[3] - Math.PI / 2), r))(w.at(0.5, 0.85));
  },
  mal: erde(1.9, 'rgb(120,20,0)'),
};
// ---------- Ruinen: der Rest einer Mauer, ein Bogen, Efeu ----------
const rest = {
  n: 'rest',
  von: ['ruin'],
  zu: ['ruin', 'house', 'church', 'abbey', 'inn', 'barn', 'keep', 'kapelle', 'einsiedel', 'hexenhaus', 'friedhof', 'steinkreis', 'smithy', 'alchemie', 'wacht', 'pilzhaus', 'baumhaus'],
  weite: 10,
  nah: 0.8,
  max: 3,
  plan: (v) => (trocken(v) && steil(v) < 0.7 ? { weg: gerade(v), breit: 0.9, locker: true, wegfrei: true, tor: v.gap > 3 ? 1.8 : 0 } : null),
  bau(g, v) {
    const r = v.R(1),
      st = aus(v.a),
      ph = r() * 9,
      p = v.P,
      q = v.Q,
      l = weit(p, q),
      m = H.bodenlinie(p, q, v.h),
      tw = l > 5.5 ? 2 : l > 3 ? 1.5 : 0,
      T = tw ? torstelle(v, p, q, tw + 1.1) * l : 0,
      A = tw && mkArch(tw, r.p([0, 0.25, 0.3]) * tw, 0),
      sp = 1.5,
      // hoch an den Ruinen und am Bogen, dazwischen eingestürzt
      ro = v.b.t === 'ruin',
      top = (u) => {
        const e = Math.max(1.9 - u * 0.8, ro ? 1.9 - (l - u) * 0.8 : 0),
          b = tw ? 3.4 + A.rise * 0.6 - Math.max(0, Math.abs(u - T) - tw * 0.36) * 2.4 : 0;
        return Math.max(0.25, e, b, 0.45 + 0.35 * Math.sin(u * 1.9 + ph)) + 0.16 * Math.sin(u * 5.3 + ph);
      },
      frei = (u) => ((e) => !v.W.pathNear(e[0], e[2], 0.15))(m.at(u, 0, 0)),
      W = { ...m, at: (u, y, o) => m.at(u, y, o + 0.26) };
    courses(g, W, l, -0.6, 3.8 + (tw ? A.rise * 0.6 : 0), st.sc, r, { t: 0.52, step: 2, ops: tw ? [{ u: T, half: (y) => A.half(y - sp) }] : [], keep: (u, y) => y <= top(u) && (frei(u) || (tw && Math.abs(u - T) < tw / 2 + 0.6)) });
    if (tw) {
      A.ring(g, W, T, sp, 0.26, -0.56, 0.06, () => P.stoneC(r, st.lt, 0.8));
      for (const s of [-1, 1]) for (let y = 0; y < sp - 0.05; y += 0.38) g.hx(W, T + s * (tw / 2 + 0.13) - 0.14, T + s * (tw / 2 + 0.13) + 0.14, y, y + 0.36, -0.56, 0.06, P.stoneC(r, st.lt, 0.8));
      for (const s of [-1, 1]) ob(g, m.at(T + s * (tw / 2 + 0.2), 0, 0), 0.35);
      // manchmal hat hier jemand eine Schaukel aufgehängt
      if (r.is(0.5) && !v.W.pathNear(...((e) => [e[0], e[2]])(m.at(T, 0, 0)), 0.4)) {
        const c = m.at(T, sp + A.rise - 0.02, 0);
        H.pendelt(g, c, sp + A.rise - 0.5, () => {
          for (const s of [-0.24, 0.24]) g.tube(m.at(T + s, sp + A.rise - 0.05, 0), m.at(T + s, 0.55, 0), 0.016, SEIL, 4);
          g.hx(m, T - 0.33, T + 0.33, 0.5, 0.56, -0.13, 0.13, PAL.wood[1]);
        }, 0.5);
      }
    }
    for (let u = 0.3; u < l; u += 0.5) if (top(u) > 0.7 && (!tw || Math.abs(u - T) > tw / 2)) ob(g, m.at(u, 0, 0), 0.4);
    // Efeu, Gras und gefallene Steine
    for (const u of [0.5, l - 0.5, ...(tw ? [T - tw / 2 - 0.3, T + tw / 2 + 0.3] : [])]) for (const s of [1, -1]) if (r.is(0.55) && frei(u)) creeper(g, { ...m, at: (a, y, o) => m.at(a, y, s * (o + 0.27)) }, u, 0.5, (a) => clamp(top(clamp(a, 0, l)) - 0.1, 0.3, 3), r);
    for (let i = 0; i < l * 2.2; i++) {
      const e = m.at(r.r(0, l), 0, r.r(0.5, 1.5) * (r.is(0.5) ? 1 : -1));
      if (!v.frei(e[0], e[2], 0.1)) continue;
      r.is(0.6) ? rough(g, e[0], e[1] - 0.05, e[2], r.r(0.2, 0.5), st.sc, r) : B.halme(g, e, r, 7);
    }
    if (tw && r.is(0.4)) B.rabe(g, new Frame(...m.at(T + r.r(-0.3, 0.3), top(T) - 0.05, 0), r() * 6), r, 0.9);
  },
};
// ---------- Pilgerweg: Lichter und Rosen von der Haustür zur Kapelle ----------
const pilger = {
  n: 'pilger',
  von: ['kapelle', 'rundkap', 'stabkirche', 'friedhof', 'spital', 'steinkreis', 'einsiedel'],
  zu: ['house', 'inn', 'rathaus', 'market', 'schule', 'barn', 'smithy', 'zunfthaus', 'uhrturm', 'zPavillon', 'zLinde', 'zBrunnen', 'baecker', 'apotheke'],
  weite: 11,
  nah: 1.2,
  max: 3,
  plan(v) {
    const weg = flachweg(v);
    return trocken(v, weg) && steil(v) < 0.6 ? { weg, breit: 1, locker: true, wegfrei: true } : null;
  },
  bau(g, v) {
    const r = v.R(1),
      w = bogenweg(v),
      art = v.R(3).p(['kerzen', 'rosen', 'bildstock']),
      st = aus(v.a),
      n = Math.max(1, Math.round(w.L / 1.6)),
      cs = r.p([[hex(0xf3efe6), hex(0xf0d8dc)], [hex(0xe87ba0), hex(0xf3efe6)], [hex(0xd8392f), hex(0xf2c230)]]);
    platten(g, v, w, r, st.lt);
    for (let i = 0; i < n; i++) for (const o of [-1, 1]) {
      const p = w.at((i + 0.5) / n, o * 0.95);
      if (!v.frei(p[0], p[2], 0.25)) continue;
      const f = fr(p);
      if (art === 'rosen' && (i + (o > 0)) % 2) {
        // Rosenstock
        g.tube(f.p(0, -0.2, 0), f.p(0, 0.85, 0), 0.03, PAL.wood[1], 5);
        busch(g, f.p(0, 0.98, 0), 0.3, r, { cs, n: 22, b: 20, fl: 0.95 });
        B.halme(g, p, r, 5);
      } else if (art === 'bildstock' && i === n >> 1 && o === 1) {
        DECO.shrine(g, fr(p, p[3] - Math.PI / 2), r);
        ob(g, p, 0.45);
        for (const x of [-0.3, 0.3]) B.kerze(g, f.p(-0.35, 0, x), 0.16, r);
        continue;
      } else {
        // Lichtstein: ein Pfeilerchen mit Kerze unter einem Dach
        const h = r.r(0.42, 0.6);
        g.mk = M.stone;
        g.box(f, 0, -0.2, 0, 0.3, 0.3, 0.3, P.stoneC(r, st.sc));
        g.box(f, 0, 0.1, 0, 0.2, h, 0.2, P.stoneC(r, st.lt));
        g.box(f, 0, 0.1 + h, 0, 0.34, 0.06, 0.34, P.stoneC(r, st.lt));
        for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.box(f, x * 0.12, 0.16 + h, z * 0.12, 0.05, 0.24, 0.05, P.stoneC(r, st.lt));
        g.mk = M.box;
        B.kerze(g, f.p(0, 0.16 + h, 0), 0.13, r, 0.04);
        g.cyl(f, 0, 0.4 + h, 0, 0.26, 0.02, 0.22, 4, st.rk === 'stroh' ? PAL.schiefer[1] : st.rc, 0, false);
        if ((i + (o > 0)) % 2) g.out.lamps.push([p[0], p[2], 2.6, p[1] + h + 0.25]);
      }
      ob(g, p, 0.2);
    }
    // ein paar Blumen am Rand
    for (let i = 0; i < w.L * 5; i++) {
      const p = w.at(r(), r.p([-1, 1]) * r.r(0.55, 0.8));
      if (v.frei(p[0], p[2], 0.05)) g.leaf([p[0], p[1] + 0.13, p[2]], 0.13, [0, 1, 0], r.is(0.5) ? r.p(cs) : hex(0x7aa548), K.cloth);
    }
  },
  mal: erde(1.4, 'rgb(70,40,0)'),
};
// ---------- Markt: Segel über der Gasse, darunter Körbe und Tische ----------
const markt = {
  n: 'markt',
  von: ['market'],
  zu: ['house', 'inn', 'rathaus', 'church', 'market', 'zunfthaus', 'uhrturm', 'baecker', 'keep', 'zoll', 'smithy', 'zBrunnen', 'zLinde', 'zBuehne', 'apotheke', 'kornhaus', 'badehaus', 'muenze', 'speicher', 'bibliothek'],
  weite: 9,
  nah: 1,
  max: 4,
  tasten: true,
  plan(v) {
    const weg = gerade(v, 3);
    return trocken(v) && Math.abs(weg[0][1] - weg[1][1]) < 1.6 ? { weg, breit: 1.4, hoch: true, wegfrei: true, art: v.R(3).p(['segel', 'segel', 'reihe', 'lampions']) } : null;
  },
  bau(g, v, L) {
    const r = v.R(1),
      s = strecke(gerade(v)[0], gerade(v)[1]),
      tief = clamp(v.breit - 0.6, 2, 4.6),
      cs = misch(TUCH, r),
      y0 = Math.max(v.h(...v.P), v.h(...v.Q)),
      E = (t, o, y) => ((p) => [p[0], y, p[2]])(s.at(t, 0, o)),
      t0 = 0.12 / s.L,
      mast = (t, o, y) => {
        const p = E(t, o, y),
          h = v.h(p[0], p[2]);
        if (!v.frei(p[0], p[2], 0.12)) return false;
        g.mk = M.wood;
        g.tube([p[0], h - 0.3, p[2]], [p[0], y + 0.12, p[2]], 0.055, vary(r, PAL.wood[1], 0.14), 7);
        g.mk = M.box;
        g.sphere([p[0], y + 0.17, p[2]], 0.075, 0.075, 0.075, GOLD, 0, 6, 4);
        ob(g, p, 0.15);
        return true;
      },
      n = Math.max(1, Math.round(tief / 2.1));
    // Streifentuch zwischen zwei schrägen Linien, hängt in der Mitte durch
    for (let k = 0; k < n; k++) {
      const [o0, o1] = [k / n - 0.5, (k + 1) / n - 0.5].map((e) => e * tief),
        a = y0 + (k % 2 ? 3.15 : 2.6),
        b = y0 + (k % 2 ? 2.6 : 3.15),
        [c, d] = [cs[k % cs.length], hex(0xefe3cd)],
        A = E(t0, 0, a),
        ecke = [[t0, o0 + 0.06, a], [1 - t0, o0 + 0.06, b], [1 - t0, o1 - 0.06, b], [t0, o1 - 0.06, a]],
        steht = ecke.map((e) => mast(...e));
      if (steht.filter(Boolean).length < 3) continue;
      const bahn = (u, w) => E(lerp(t0, 1 - t0, u), lerp(o0 + 0.1, o1 - 0.1, w), lerp(a, b, u) - Math.sin(u * Math.PI) * (0.16 + s.L * 0.035) - Math.sin(w * Math.PI) * 0.09),
        nu = Math.max(5, Math.round(s.L / 0.45)) | 1;
      if (L.art !== 'lampions') {
        cloth(g, bahn, nu, 4, (i) => (i % 2 ? c : d), A, (u, w) => Math.sin(u * Math.PI) * 0.22);
        for (const w of [0, 1]) cloth(g, (u, e) => ((q) => [q[0], q[1] - e * 0.2 * (0.6 + 0.4 * Math.abs(Math.sin(u * nu * Math.PI * 0.5))), q[2]])(bahn(u, w)), nu * 2, 1, (i) => ((i >> 1) % 2 ? c : d), A, (u, e) => Math.sin(u * Math.PI) * 0.22 + e * 0.1);
      } else {
        kette(g, E(t0, o0 + 0.06, a), E(1 - t0, o1 - 0.06, b), r);
        bunting(g, E(t0, o1 - 0.06, a), E(1 - t0, o0 + 0.06, b), r);
      }
      if (k === n >> 1 && L.art !== 'lampions') B.haenger(g, bahn(0.5, 0.5), 0.15, r, 4);
    }
    // Ware auf den Seiten, der Weg in der Mitte bleibt frei
    const dinge = [(f) => H.obstkorb(g, f, r), (f) => mini.crate(g, f, r), (f) => mini.barrel(g, f, r), (f) => mini.sack(g, f, r), (f) => H.obstkorb(g, f, r, null, 1.15)];
    for (const [t, dir] of [[0.55 / s.L, 0], [1 - 0.55 / s.L, 1]]) for (let i = 0, m = Math.floor(tief / 0.75); i < m; i++) {
      const o = ((i + 0.5) / m - 0.5) * (tief - 0.4),
        p = E(t, o, 0);
      if (Math.abs(o) < 0.6 || r.is(0.25) || s.L < 2.4 || !v.frei(p[0], p[2], 0.35)) continue;
      r.p(dinge)(new Frame(p[0], v.h(p[0], p[2]), p[2], s.r + (dir ? Math.PI : 0) + r.r(-0.3, 0.3)));
      ob(g, p, 0.35);
    }
    if (L.art === 'reihe' && s.L > 3.6) for (const o of [-1, 1]) {
      const p = E(0.5, o * (tief / 2 - 0.45), 0);
      if (v.frei(p[0], p[2], 0.7)) tisch(g, new Frame(p[0], v.h(p[0], p[2]), p[2], s.r + (o > 0 ? -Math.PI / 2 : Math.PI / 2)), r, cs[2]), ob(g, p, 0.8);
    }
  },
  mal: (L, { c1, c2, line }) => {
    const l = L.weg.map((p) => ({ x: p[0], z: p[2] }));
    line(c1, l, 3, 'rgb(110,0,0)');
    line(c2, l, 2.6, 'rgb(255,0,0)');
  },
};
// Verkaufstisch mit Decke und Ware
function tisch(g, f, r, c) {
  g.box(f, 0, 0.72, 0, 1.7, 0.06, 0.75, PAL.wood[2]);
  for (const x of [-0.75, 0.75]) for (const z of [-0.28, 0.28]) g.box(f, x, -0.15, z, 0.07, 0.88, 0.07, PAL.wood[1]);
  g.box(f, 0, 0.36, 0.385, 1.72, 0.42, 0.015, c);
  g.box(f, 0, 0.775, 0, 1.72, 0.012, 0.77, c);
  const o = [hex(0xc8452e), hex(0x86a83c), hex(0xe0a030), hex(0xe9dfb8)];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.54;
    g.box(f, x, 0.78, 0, 0.46, 0.13, 0.52, PAL.wood[3]);
    for (let k = 0; k < 10; k++) g.sphere(f.p(x + r.r(-0.17, 0.17), 0.94, r.r(-0.2, 0.2)), 0.075, 0.065, 0.075, vary(r, o[(i + (f.x | 0) + 9) % 4], 0.18), 0, 6, 4);
  }
}
// ---------- Feld: eine Gasse aus Zäunen vom Hof zum Gatter, je nach Frucht anders ----------
const feldtor = {
  n: 'feld',
  von: ['barn', 'house', 'gutshof', 'stallkoppel', 'huehnerhof', 'schweinestall', 'kelter', 'heuschober', 'almhaus', 'darre', 'backhaus', 'mill', 'wmuehle', 'inn', 'taubenturm', 'imkerei', 'hexenhaus', 'forsthaus', 'zoll', 'brauer'],
  zu: ['field'],
  weite: 8.5,
  nah: 0.5,
  max: [2, 2],
  plan(v) {
    const weg = gerade(v);
    return trocken(v, weg) && steil(v) < 0.6 ? { weg, breit: 1.5, locker: true, wegfrei: true, tor: v.gap > 1.5 ? 1.5 : 0, art: v.R(3).i(3) } : null;
  },
  bau(g, v, L) {
    const r = v.R(1),
      [p, q] = [v.P, v.Q],
      l = weit(p, q),
      t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l],
      hb = clamp(v.breit / 2 - 0.3, 0.95, 2.2),
      e = (u, o) => [p[0] + t[0] * u + t[1] * o, p[1] + t[1] * u - t[0] * o],
      ctx = { h: v.h, open: (x, z) => v.frei(x, z, 0.1) },
      c = PAL.wood[r.i(4)],
      art = r.p(['riegel', 'kreuz', 'flecht', 'latten']),
      kr = v.b.crop || ['weizen', 'kohl', 'wein', 'kuerbis', 'lavendel', 'sonne'][v.b.seed % 6],
      rand = l - 0.15,
      f = (u, o, a = 0) => ((x) => new Frame(x[0], v.h(...x), x[1], Math.atan2(t[0], t[1]) + a))(e(u, o));
    if (l > 1.2) for (const o of [-hb, hb]) H.zaun(g, [e(0.1, o), e(rand, o)], ctx, r, { art, zu: false, c, h: 1.05 });
    // Gatter vor dem Feld, einen Spalt offen
    const G0 = f(rand, 0, -Math.PI / 2),
      b = Math.min(hb, 0.85),
      bogen = kr === 'wein' || (kr === 'lavendel' && L.art) || L.art === 2,
      auf_ = r.r(0.5, 1.2);
    if (!v.W.pathNear(G0.x, G0.z, 0.1)) {
      if (hb > b + 0.3) for (const s of [-1, 1]) H.zaun(g, [e(rand, s * hb), e(rand, s * (b + 0.12))], ctx, r, { art, zu: false, c, h: 1.05 });
      const hp = bogen ? 2.1 : 1.35;
      // G0: +x läuft vom Hof zum Feld, die Pfosten stehen quer dazu
      holz(g, () => {
        for (const s of [-1, 1]) g.box(G0, 0, -0.35, s * (b + 0.08), 0.15, hp + 0.35, 0.15, vary(r, c, 0.1)), ob(g, G0.p(0, 0, s * (b + 0.08)), 0.15);
        const T = G0.sub(0, 0, b, auf_);
        for (const y of [0.22, 0.5, 0.78]) g.box(T, 0, y, -b, 0.05, 0.11, 2 * b - 0.1, vary(r, c, 0.14));
        for (const z of [-0.12, -2 * b + 0.12]) g.box(T, 0.045, 0.15, z, 0.05, 0.85, 0.09, vary(r, c, 0.1));
        H.bar(g, T.p(0.045, 0.24, -0.14), T.p(0.045, 0.86, -2 * b + 0.14), 0.07, 0.04, vary(r, c, 0.1));
        if (bogen) {
          for (const x of [-0.3, 0.3]) g.box(G0, x, hp - 0.04, 0, 0.1, 0.1, 2 * b + 0.8, vary(r, c, 0.1));
          for (let i = 0; i < 6; i++) g.box(G0, 0, hp + 0.06, (i / 5 - 0.5) * (2 * b + 0.6), 0.95, 0.07, 0.07, vary(r, c, 0.12));
        }
      });
      if (bogen) {
        const lb = kr === 'wein' ? [hex(0x5b8230), hex(0x86a03c)] : [hex(0x6a8f42), hex(0x4d7a36)],
          bl = kr === 'wein' ? hex(0x56305f) : r.p(P.FLOWERS);
        for (let i = 0; i < 90; i++) g.leaf(G0.p(r.r(-0.5, 0.5), hp + r.r(0, 0.35), r.r(-b - 0.4, b + 0.4)), r.r(0.18, 0.3), [r.r(-0.4, 0.4), 0.8, 0.2], vary(r, r.p(lb), 0.2));
        for (const s of [-1, 1]) for (let i = 0; i < 22; i++) g.leaf(G0.p(r.r(-0.16, 0.16), r() * hp, s * (b + 0.08) + r.r(-0.16, 0.16)), r.r(0.14, 0.24), [r.r(-0.5, 0.5), 0.4, s], vary(r, r.p(lb), 0.2));
        for (let i = 0; i < 9; i++) {
          const a = G0.p(r.r(-0.35, 0.35), hp - 0.05, r.r(-b, b));
          for (let k = 0; k < 5; k++) g.sphere([a[0] + r.r(-0.05, 0.05), a[1] - k * 0.055, a[2] + r.r(-0.05, 0.05)], 0.045, 0.045, 0.045, bl, 0, 5, 3);
        }
      }
      if (r.is(0.5)) B.haenger(g, G0.p(-0.1, bogen ? hp : hp - 0.1, bogen ? 0.3 : b + 0.16), 0.08, r, 3);
    }
    // Ernte am Rand der Gasse
    const berg = {
        weizen: (F) => H.heuhaufen(g, F, r),
        kohl: (F) => H.obstkorb(g, F, r, hex(0x7fa85a), 1.2),
        wein: (F) => H.obstkorb(g, F, r, hex(0x56305f), 1.2),
        kuerbis: (F) => { for (let i = 0; i < 7; i++) g.sphere(F.p(r.r(-0.45, 0.45), 0.14 + (i > 4) * 0.24, r.r(-0.35, 0.35)), 0.22, 0.17, 0.22, vary(r, hex(0xd9782a), 0.2), 0, 8, 5); },
        lavendel: (F) => { for (let i = 0; i < 4; i++) B.bund(g, F.p((i - 1.5) * 0.28, 0.45, r.r(-0.1, 0.1)), r, 0.45); },
        sonne: (F) => H.obstkorb(g, F, r, hex(0xe8b030), 1.2),
      }[kr],
      dinge = [berg, (F) => H.schubkarre(g, F, r), (F) => H.eimer(g, F, r), (F) => mini.sack(g, F, r), (F) => DECO.scare(g, F, r)];
    for (const [i, u] of [l * 0.35, l * 0.7].entries()) {
      const o = (i ? -1 : 1) * (hb - 0.6),
        x = e(u, o);
      if (l < 2.6 || hb < 1.5 || !v.frei(...x, 0.5)) continue;
      const F = f(u, o, r.r(-0.5, 0.5));
      (i ? r.p(dinge) : berg)(F);
      ob(g, [F.x, 0, F.z], 0.5);
    }
  },
  mal: erde(1.9, 'rgb(95,55,0)'),
};
// ---------- Am Hang: Treppe mit Wangen, Holzstiege oder bepflanzte Terrassen ----------
const WOHN = ['house', 'inn', 'barn', 'church', 'smithy', 'abbey', 'keep', 'tower', 'mill', 'kapelle', 'rundkap', 'zunfthaus', 'rathaus', 'schule', 'baecker', 'brauer', 'zoll', 'badehaus', 'uhrturm', 'apotheke', 'toepfer', 'wagner', 'backhaus', 'kelter', 'market', 'spital', 'stabkirche', 'friedhof', 'ruin'];
const quer = (v, o) => ((l) => [v.P, v.Q].map((p) => [p[0] + ((v.Q[1] - v.P[1]) / l) * o, p[1] - ((v.Q[0] - v.P[0]) / l) * o]))(weit(v.P, v.Q) || 1);
// Steht auf diesem Streifen schon etwas, das zu einem der beiden Bauten gehört?
function belegt(v, o) {
  const [p, q] = quer(v, o),
    l = weit(p, q) || 1,
    [tx, tz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  let n = 0;
  for (const it of [v.a, v.b]) for (const { mesh } of v.vb.netze(it)) {
    const X = mesh.geometry.attributes.position.array,
      m = mesh.position;
    for (let i = 0; i < X.length; i += 3) {
      const x = X[i] + m.x - p[0],
        z = X[i + 2] + m.z - p[1],
        u = x * tx + z * tz;
      if (u < 0.5 || u > l - 0.5 || Math.abs(x * tz - z * tx) > 0.75) continue;
      const y = X[i + 1] + m.y - v.h(X[i] + m.x, X[i + 2] + m.z);
      if (y > 0.35 && y < 2 && ++n > 6) return true;
    }
  }
  return false;
}
const hang = {
  n: 'hang',
  von: WOHN,
  zu: WOHN,
  weite: 12,
  nah: 1.4,
  max: 3,
  plan(v) {
    const weg = gerade(v),
      dh = Math.abs(weg[0][1] - weg[1][1]);
    if (dh < 1.15 || dh / v.gap > 1.25 || dh / v.gap < 0.2 || !trocken(v, weg)) return null;
    // unter 2,2 m Unterschied schließt between.js die Lücke oft selbst
    if (zwischen(v.a, v.b, v.gap) && dh < 2.2) return null;
    const W = Array.from({ length: 9 }, (_, i) => ((p) => [p[0], v.h(...p), p[1]])(auf2(v.P, v.Q, i / 8)));
    return { weg: W, breit: 1.5, locker: true, wegfrei: true, art: v.R(3).p(['stein', 'stein', 'holz', 'terrassen', 'terrassen']) };
  },
  tasten: true,
  bau(g, v, L) {
    // Hat ein Bau hier schon eine eigene Treppe, führt der Weg daneben hinauf. Kein Platz: dann bleibt es bei ihr
    const o = [0, 1.7, -1.7, 2.8, -2.8].find((e) => Math.abs(e) <= Math.max(0, v.breit / 2 - 0.6) && !belegt(v, e));
    if (o === undefined) return;
    const k = quer(v, o),
      st = aus(v.a),
      r = v.R(1);
    v = { ...v, P: k[0], Q: k[1] };
    L.hier = k; // dort liegt auch der Boden
    const // von unten nach oben
      [p, q] = v.h(...v.P) < v.h(...v.Q) ? [v.P, v.Q] : [v.Q, v.P],
      l = weit(p, q),
      n = Math.max(4, Math.round(l / 0.32)),
      F = (t, y) => ((e) => new Frame(e[0], y, e[1], Math.atan2(q[0] - p[0], q[1] - p[1])))(auf2(p, q, t)),
      frei = (t, o, m = 0.1) => ((e) => v.frei(e[0], e[2], m))(F(t, 0).p(o, 0, 0)),
      b = L.art === 'holz' ? 1.1 : 1.35,
      Y = [];
    // Stufen folgen dem Gelände, nie bergab. Wo es flach ist, wird daraus ein Absatz
    let y = -1e9;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      y = Math.max(y, ...[-b / 2, 0, b / 2].map((o) => ((e) => v.h(e[0], e[2]))(F(t, 0).p(o, 0, 0)))) + (i ? 0 : 0.04);
      Y.push(y + 0.05);
    }
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      if (!frei(t, 0)) continue;
      const d = i ? Math.max(0.2, Y[i] - Y[i - 1]) : 0.2,
        m = Math.max(1, Math.ceil(d / 0.24)),
        f = F(t, Y[i]);
      // ist eine Stufe zu hoch, teilt sie sich
      for (let k = 0; k < m; k++) {
        const z = ((k + 0.5) / m - 0.5) * (l / n),
          yy = -d + (d * (k + 1)) / m;
        if (L.art === 'holz') holz(g, () => { g.box(f, 0, yy - 0.09, z, b, 0.09, l / n / m + 0.06, vary(r, st.wc, 0.16)); if (m === 1) g.box(f, 0, yy - 0.3, z - l / n / 2 + 0.05, b - 0.1, 0.24, 0.05, vary(r, st.tc, 0.12)); });
        else {
          g.mk = M.stone;
          for (const [x0, x1] of i % 2 ? [[-b / 2, 0.12], [0.12, b / 2]] : [[-b / 2, -0.2], [-0.2, b / 2]]) g.box(f, (x0 + x1) / 2, yy - d / m - 0.35, z, x1 - x0 - 0.015, d / m + 0.35, l / n / m + 0.05, P.stoneC(r, i % 3 ? PAL.stone[2] : st.lt, 0.6));
          g.mk = M.box;
        }
      }
    }
    if (L.art === 'holz') {
      // Geländer, oben und unten eine Laterne
      const m = Math.max(2, Math.round(l / 1.3));
      for (const o of [-b / 2 - 0.06, b / 2 + 0.06]) {
        let a = null;
        for (let i = 0; i <= m; i++) {
          const t = clamp(i / m, 0.02, 0.98),
            f = F(t, Y[Math.min(n - 1, Math.floor(t * n))]),
            k = f.p(o, 0.95, 0);
          if (!frei(t, o, 0)) { a = null; continue; }
          g.tube(f.p(o, -0.5, 0), k, 0.05, vary(r, st.tc, 0.1), 6);
          if (a) holz(g, () => { H.bar(g, a, k, 0.07, 0.07, vary(r, st.wc, 0.1)); H.bar(g, [a[0], a[1] - 0.45, a[2]], [k[0], k[1] - 0.45, k[2]], 0.05, 0.05, vary(r, st.wc, 0.1)); });
          a = k;
        }
      }
    }
    for (const [t, s] of [[0.06, 1], [0.94, -1]]) ((f) => frei(t, s * (b / 2 + 0.35), 0.2) && laternenpfahl(g, new Frame(...((e) => [e[0], v.h(e[0], e[2]), e[2]])(f.p(s * (b / 2 + 0.35), 0, 0)), f.r - (s * Math.PI) / 2), r))(F(t, 0));
    // Wangen aus Stein, die mit den Stufen steigen, darauf Töpfe. Bei den Terrassen daneben Reihen aus Steinen, Blumen und Reben
    if (L.art === 'holz') return;
    const m = Math.max(2, Math.round(n / 4)),
      aussen = clamp(v.breit / 2, 1.9, 3.8),
      pf = r.p(['blumen', 'wein', 'kraut', 'wein']);
    for (const s of [-1, 1]) for (let k = 0; k < m; k++) {
      const [i, j] = [Math.floor((k * n) / m), Math.floor(((k + 1) * n) / m) - 1],
        t = (i + j + 1) / 2 / n,
        x = s * (b / 2 + 0.13),
        ende = k === 0 || k === m - 1,
        oben = Y[j] + (ende ? 0.42 : 0.2),
        lang = ((j - i + 1) * l) / n,
        f = F(t, 0),
        tief = Math.min(...[-0.5, 0.5].map((e) => ((q) => v.h(q[0], q[2]))(f.p(x, 0, e * lang)))) - 0.4;
      if (!frei(t, x, 0.12)) continue;
      const w = wallMap(new Frame(f.x, oben, f.z, f.r), x + s * 0.14, -lang / 2, x + s * 0.14, lang / 2),
        e = s > 0 ? w : wallMap(new Frame(f.x, oben, f.z, f.r), x + s * 0.14, lang / 2, x + s * 0.14, -lang / 2);
      P.masonry(g, e, e.L, tief - oben, 0, st.sc, r, { t: 0.28, both: true, len: 0.42, row: 0.23, seg: 3 });
      g.mk = M.stone;
      g.box(f, x, oben, 0, 0.38, 0.09, lang + 0.04, P.stoneC(r, st.lt, 0.5));
      g.mk = M.box;
      ob(g, f.p(x, 0, 0), 0.25);
      const q = f.p(x, oben + 0.09, 0);
      if (ende || r.is(0.35)) {
        g.cyl(new Frame(...q), 0, 0, 0, 0.12, 0.17, 0.22, 8, vary(r, hex(0xb0623c), 0.1));
        busch(g, [q[0], q[1] + 0.32, q[2]], 0.2, r, { n: 12, b: 10, s: 0.14 });
      } else for (let u = 0; u < 7; u++) g.leaf(f.p(x + s * 0.21, oben + 0.05 - r() * 0.45, r.r(-0.5, 0.5) * lang), 0.17, [s, 0.3, 0], r.is(0.75) ? vary(r, hex(0x6a8f42), 0.2) : r.p(P.FLOWERS));
      if (L.art !== 'terrassen' || ende) continue;
      for (let u = b / 2 + 0.55; u < aussen; u += 0.42) {
        // jeder Stein liegt für sich auf dem Boden, so schwebt am schiefen Hang nichts
        if (!frei(t, s * u, 0.25)) continue;
        const c = f.p(s * u, 0, -lang * 0.2),
          h = v.h(c[0], c[2]);
        g.mk = M.stone;
        g.box(new Frame(c[0], h, c[2], f.r + r.r(-0.1, 0.1)), 0, -0.3, 0, 0.42, 0.3 + r.r(0.2, 0.32), 0.3, P.stoneC(r, st.sc));
        g.mk = M.box;
        const d = f.p(s * u, 0, lang * 0.12),
          y1 = v.h(d[0], d[2]);
        if (pf === 'wein') {
          g.tube([d[0], y1 - 0.2, d[2]], [d[0], y1 + 1.05, d[2]], 0.025, PAL.wood[1], 4);
          g.puff([d[0], y1 + 0.75, d[2]], 0.27, 14, hex(0x5b8230), 0.2);
          for (let z = 0; z < 5; z++) g.sphere([d[0] + r.r(-0.14, 0.14), y1 + 0.5 + r() * 0.2, d[2] + r.r(-0.14, 0.14)], 0.05, 0.05, 0.05, hex(0x56305f), 0, 5, 3);
        } else busch(g, [d[0], y1 + 0.18, d[2]], r.r(0.22, 0.3), r, { n: 12, b: pf === 'kraut' ? 3 : 10, s: 0.15 });
      }
    }
  },
  mal: (L, { c1, line }) => L.hier && line(c1, L.hier.map(([x, z]) => ({ x, z })), 1.7, 'rgb(20,150,0)'),
};
// ---------- Häuser mit etwas mehr Platz dazwischen: gemeinsamer Hof, Hecke, Garten, Wäsche ----------
const garten = {
  n: 'garten',
  von: ['house', 'inn', 'barn', 'smithy'],
  zu: ['house', 'inn', 'smithy', 'barn'],
  weite: 10,
  nah: 6.45,
  max: 2,
  tasten: true,
  plan(v) {
    if (!trocken(v) || steil(v) > 0.2 || v.breit < 2.4) return null;
    const art = v.R(3).p(['mauer', 'mauer', 'hecke', 'beete', 'leine']);
    return { weg: gerade(v), breit: art === 'beete' ? 2.4 : 1, wegfrei: art === 'mauer', tor: art === 'beete' || art === 'leine' ? 0 : 2, art };
  },
  bau(g, v, L) {
    const r = v.R(1),
      st = { ...aus(v.a), ...H.stil(v.a) },
      [p, q] = echt(v),
      l = weit(p, q),
      ctx = { h: v.h, open: () => true },
      W0 = new Frame();
    if (L.art === 'mauer') {
      const art = r.p(['bogen', 'balken', 'pfeiler', 'bogen']),
        w = art === 'bogen' ? 4.4 : art === 'balken' ? 3.2 : 3.4,
        t = torstelle(v, p, q, w),
        c = auf2(p, q, t),
        n = v.vb.umfeld(v.a).nearPath?.(...c),
        F = mitte(p, q, v.h(...c));
      F.x = c[0];
      F.z = c[1];
      // Schauseite zur Straße
      const E = n && (n.x - c[0]) * F.s + (n.z - c[1]) * F.c < 0 ? new Frame(F.x, F.y, F.z, F.r + Math.PI) : F;
      H.hoftor(g, E, st, r, { w: 2.6, art, jahr: 1380 + r.i(280) });
      H.hofmauer(g, p, auf2(p, q, t - (w / 2 - 0.05) / l), ctx, st, r, 1.9);
      H.hofmauer(g, auf2(p, q, t + (w / 2 - 0.05) / l), q, ctx, st, r, 1.9);
      return;
    }
    if (L.art === 'hecke') {
      const col = r.p([hex(0x3f6b2e), hex(0x4f7a34), hex(0x557f3e)]),
        h = r.r(1.15, 1.5),
        a = 0.5 - 0.75 / l,
        b = 0.5 + 0.75 / l;
      hecke(g, ctx, W0, [p, auf2(p, q, a)], 0.6, h, r, col, { bl: P.FLOWERS });
      hecke(g, ctx, W0, [auf2(p, q, b), q], 0.6, h, r, col, { bl: P.FLOWERS });
      for (let i = 0; i < l; i += 0.5) if (Math.abs(i / l - 0.5) > 0.75 / l) ob(g, ((e) => [e[0], 0, e[1]])(auf2(p, q, i / l)), 0.4);
      // Rosenbogen über dem Durchgang
      const c = auf2(p, q, 0.5),
        F = mitte(p, q, v.h(...c)),
        bo = (t) => (t < 0.3 ? F.p(-0.72, (t / 0.3) * 1.6, 0) : t > 0.7 ? F.p(0.72, ((1 - t) / 0.3) * 1.6, 0) : F.p(-Math.cos(((t - 0.3) / 0.4) * Math.PI) * 0.72, 1.6 + Math.sin(((t - 0.3) / 0.4) * Math.PI) * 0.7, 0));
      for (let i = 0; i < 14; i++) for (const z of [-0.22, 0.22]) ((A, E) => g.tube([A[0] + F.s * z, A[1], A[2] + F.c * z], [E[0] + F.s * z, E[1], E[2] + F.c * z], 0.03, hex(0xf0e8d8), 5))(bo(i / 14), bo((i + 1) / 14));
      rosen(g, bo, 5, r, [r.p(P.FLOWERS), hex(0xf3efe6)], { d: 0.2, dicht: 28, s: 0.22, bl: 0.45 });
      B.haenger(g, bo(0.5), 0.1, r, 3.2);
      return;
    }
    const s = strecke([p[0], v.h(...p), p[1]], [q[0], v.h(...q), q[1]]),
      y = Math.max(v.h(...p), v.h(...q));
    if (L.art === 'leine') {
      // Leine von Wand zu Wand, in der Mitte ein Pfosten mit Gabel
      const c = s.at(0.5),
        h = v.h(c[0], c[2]);
      g.tube([c[0], h - 0.3, c[2]], [c[0], y + 2.4, c[2]], 0.06, PAL.wood[1], 6);
      for (const o of [-1, 1]) g.tube([c[0], y + 2.3, c[2]], s.at(0.5, y + 2.62 - c[1], o * 0.55), 0.035, PAL.wood[1], 5);
      ob(g, c, 0.2);
      for (const o of [-0.5, 0.5]) for (const [a, b] of [[0, 0.5], [0.5, 1]]) {
        const k = (t) => ((e) => [e[0], y + 2.6 - (t === 0.5 ? 0.02 : 0), e[2]])(s.at(t, 0, o));
        r.is(0.75) ? laundry(g, k(a), k(b), r) : bunting(g, k(a), k(b), r);
      }
      const e = s.at(0.5, 0, 1.1);
      if (v.frei(e[0], e[2], 0.5)) H.obstkorb(g, new Frame(e[0], v.h(e[0], e[2]), e[2]), r, hex(0xf0ebe0));
      return;
    }
    // Beete und ein Baum mit Rundbank
    const c = s.at(0.5),
      f = new Frame(c[0], v.h(c[0], c[2]), c[2], s.r);
    if (v.frei(c[0], c[2], 1.1)) courtTree(g, f, r.r(3.2, 4.2), r), H.rundbank(g, f, r, 0.85);
    for (const t of [0.2, 0.8]) for (const o of [-0.95, 0.95]) {
      const e = s.at(t, 0, o);
      if (v.frei(e[0], e[2], 0.7)) herbBed(g, new Frame(e[0], v.h(e[0], e[2]), e[2], s.r), 1.15, 1.5, r, st), ob(g, e, 0.75);
    }
  },
  mal: (L, { c1, line }) => line(c1, L.weg.map((p) => ({ x: p[0], z: p[2] })), 1.8, L.art === 'beete' ? 'rgb(30,70,0)' : 'rgb(60,40,0)'),
};
// ---------- Schmuck vor dem Haus: Lichterkette zur Linde, Blumenweg zur Laube, Biergarten ----------
const SCHMUCK = ['zBrunnen', 'zLinde', 'zPavillon', 'zLaube', 'zBuehne', 'zLager'],
  HAUS = ['house', 'inn', 'rathaus', 'zunfthaus', 'brauer', 'baecker', 'badehaus', 'schule', 'theater', 'bibliothek', 'apotheke', 'gutshof', 'barn', 'zoll'];
const vorplatz = {
  n: 'schmuck',
  von: HAUS,
  zu: SCHMUCK,
  weite: 9,
  nah: 0.8,
  max: [2, 3],
  tasten: true,
  plan(v) {
    const weg = flachweg(v);
    if (!trocken(v, weg) || steil(v) > 0.5) return null;
    const wirt = (v.a.t === 'inn' || v.a.t === 'brauer') && v.gap > 2.6,
      fest = v.b.t === 'zBuehne' || v.b.t === 'zLager';
    return { weg, breit: 1, locker: true, wegfrei: true, art: wirt ? 'bier' : fest ? 'licht' : v.R(3).p(v.b.t === 'zLinde' || v.b.t === 'zPavillon' ? ['licht', 'licht', 'blumen'] : ['blumen', 'blumen', 'licht', 'buchs']) };
  },
  bau(g, v, L) {
    const r = v.R(1),
      w = bogenweg(v, 0.08);
    if (L.art === 'blumen') return blumenband.bau(g, v, L);
    platten(g, v, w, r);
    if (L.art === 'buchs') {
      // Kugeln und Kegel aus Buchs in Töpfen
      const n = Math.max(1, Math.round(w.L / 1.3));
      for (let i = 0; i < n; i++) for (const o of [-1, 1]) {
        const p = w.at((i + 0.5) / n, o * 0.85);
        if (!v.frei(p[0], p[2], 0.25)) continue;
        const f = fr(p);
        g.cyl(f, 0, -0.05, 0, 0.17, 0.24, 0.34, 9, vary(r, hex(0xb0623c), 0.1));
        if (i % 2) for (let k = 0; k < 3; k++) g.puff(f.p(0, 0.48 + k * 0.27, 0), 0.27 - k * 0.07, 22, hex(0x3f6b2e), 0.13, 0.9);
        else g.puff(f.p(0, 0.6, 0), 0.31, 40, hex(0x4a7534), 0.13, 1);
        ob(g, p, 0.28);
      }
      return;
    }
    // Lichterkette von der Hauswand
    const y0 = Math.max(v.h(...v.P), v.h(...v.Q)) + 2.9,
      a = waende(v, y0, [0], 3)(y0),
      A = a ? a.p : [v.P[0], y0 - 0.3, v.P[1]],
      e = [v.Q[0], y0 - 0.15, v.Q[1]],
      h = v.h(e[0], e[2]),
      cs = misch(TUCH, r);
    if (!a) g.tube([A[0], v.h(A[0], A[2]) - 0.3, A[2]], A, 0.05, PAL.wood[1], 6);
    if (v.frei(e[0], e[2], 0)) {
      g.tube([e[0], h - 0.3, e[2]], [e[0], e[1] + 0.1, e[2]], 0.05, PAL.wood[1], 6);
      g.sphere([e[0], e[1] + 0.14, e[2]], 0.07, 0.07, 0.07, GOLD, 0, 6, 4);
      ob(g, e, 0.15);
      kette(g, A, e, r, { cols: cs });
      bunting(g, [A[0], A[1] + 0.35, A[2]], [e[0], e[1] + 0.05, e[2]], r, cs);
    }
    if (L.art === 'bier') {
      const n = Math.max(1, Math.floor((w.L - 0.6) / 1.9));
      for (let i = 0; i < n; i++) for (const o of [-1, 1]) {
        const p = w.at((i + 0.5) / n, o * 1.75);
        if (!v.frei(p[0], p[2], 0.95)) continue;
        tafel(g, fr(p, p[3] + r.r(-0.1, 0.1)), 1.6, r);
        ob(g, p, 0.95);
      }
      const p = w.at(0.12, 1.3);
      if (v.frei(p[0], p[2], 0.45)) mini.barrel(g, fr(p), r);
    } else if (w.L > 3) for (const o of [-1, 1]) ((p) => v.frei(p[0], p[2], 0.7) && (mini.bench(g, fr(p, p[3] - (o * Math.PI) / 2), r), ob(g, p, 0.6)))(w.at(0.5, o * 1.15));
  },
  mal: erde(1.3, 'rgb(75,40,0)'),
};
// ---------- Hafen: Ladeweg vom Speicher zur Kaikante, dort ein Kran ----------
const ladeweg = {
  n: 'kai',
  von: ['speicher', 'kornhaus', 'zoll', 'raeucherei', 'barn', 'market', 'inn', 'brauer', 'kelter', 'werft', 'seiler', 'house'],
  linie: ['kai', 'anleger', 'jetty'],
  hin: 1,
  weite: 12,
  lose(v) {
    const { a, b } = v,
      m = { ...a };
    let Z = null;
    if (b.t === 'kai') {
      if (b.hoch !== undefined && b.hoch > 2.5) return null;
      const F = kante(b);
      if (!F?.pts?.length) return null;
      const l = zurKante(F, a.x, a.z);
      if (l.s < 1.2 || l.s > F.L - 1.2) return null;
      const p = auf(F, l.s, (b.w || 4.4) - 0.25), // hinterer Rand der Kaifläche
        k = auf(F, l.s, 1.7);
      Z = { x: p.x, z: p.z, k, nx: p.nx, nz: p.nz };
    } else {
      const e = [b.pts[0], b.pts.at(-1)].sort((p, q) => hyp(p[0] - a.x, p[1] - a.z) - hyp(q[0] - a.x, q[1] - a.z))[0];
      if (v.nass(e[0], e[1])) return null;
      Z = { x: e[0], z: e[1] };
    }
    const [hw, hd] = half(a),
      f = new Frame(a.x, 0, a.z, a.rot || 0),
      c = f.c,
      s = f.s,
      u = (Z.x - a.x) * c - (Z.z - a.z) * s,
      w = (Z.x - a.x) * s + (Z.z - a.z) * c,
      p = f.p(clamp(u, -hw, hw), 0, clamp(w, -hd, hd)),
      l = hyp(p[0] - Z.x, p[2] - Z.z);
    if (l < 1.2 || l > 11) return null;
    const weg = [[p[0], v.h(p[0], p[2]), p[2]], [Z.x, v.h(Z.x, Z.z), Z.z]];
    if (Math.abs(weg[0][1] - weg[1][1]) > l * 0.5 || !trocken(v, weg)) return null;
    return { weg, breit: 1.4, locker: true, wegfrei: true, Z, an: [], key: b.t + (b.kran ?? '') };
  },
  bau(g, v, L) {
    const st = aus(v.a),
      r = v.R(1),
      w = bogenweg({ ...v, P: [L.weg[0][0], L.weg[0][2]], Q: [L.weg[1][0], L.weg[1][2]] }, 0),
      n = Math.max(3, Math.round(w.L / 0.33));
    // Bohlenweg quer, mit zwei Fahrspuren
    holz(g, () => {
      for (let i = 0; i < n; i++) {
        const p = w.at((i + 0.5) / n);
        if (v.nass(p[0], p[2])) continue;
        g.box(fr(p, p[3] + r.r(-0.03, 0.03)), 0, -0.03, 0, 1.55 + r.r(-0.1, 0.1), 0.08, 0.27, vary(r, st.wc, 0.18));
      }
      for (const o of [-0.45, 0.45]) for (let i = 0; i < n; i++) H.bar(g, w.at(i / n, o, 0.07).slice(0, 3), w.at((i + 1) / n, o, 0.07).slice(0, 3), 0.09, 0.05, vary(r, st.tc, 0.1));
    });
    const s = r.is(0.5) ? 1 : -1;
    for (const [t, o] of [[0.8 / w.L, s], [1 - 0.9 / w.L, -s]]) {
      const p = w.at(clamp(t, 0.1, 0.9), o * 1.65);
      if (v.frei(p[0], p[2], 0.6)) waren(g, fr(p, p[3] - (o * Math.PI) / 2), r, 1), ob(g, p, 0.8);
    }
    const p = w.at(0.52);
    if (w.L > 3.2 && v.frei(p[0], p[2], 0.6)) {
      const f = fr(p, p[3] + (r.is(0.5) ? Math.PI : 0) + r.r(-0.06, 0.06));
      H.schubkarre(g, f, r, 0);
      mini.sack(g, f.sub(0, 0.38, 0), r);
    }
    const q = w.at(0.3, -s * 1.05);
    if (v.frei(q[0], q[2], 0.25)) laternenpfahl(g, fr(q, q[3] + (s * Math.PI) / 2), r);
    // Hat der Kai keinen eigenen Kran, steht hier einer
    const k = L.Z.k;
    if (k && v.b.kran === 0 && ['speicher', 'kornhaus', 'zoll'].includes(v.a.t)) {
      const y = v.h(k.x, k.z);
      if (y > WL + 0.2) kran(g, new Frame(k.x, y, k.z, Math.atan2(k.nx, k.nz)), v.a.seed, { big: 0.72, tc: st.tc }), ob(g, [k.x, 0, k.z], 1);
    }
  },
  mal: erde(1.7, 'rgb(110,40,0)'),
};
// ---------- Bekannte Regeln für neue Paare ----------
const neu = (n, R, von, zu, o = {}) => ({ ...R, n, von, zu, ...o });
export const NACHBARSCHAFT = [
  wehr,
  hang,
  rest,
  markt,
  feldtor,
  pilger,
  kloster,
  garten,
  vorplatz,
  ladeweg,
  neu('fest', wimpel, ['turnier', 'gauklerlager', 'falknerei', 'theater'], ['keep', 'tower', 'inn', 'house', 'market', 'zBuehne', 'zLager', 'rathaus', 'church', 'zunfthaus', 'gutshof', 'stallkoppel'], { weite: 11 }),
  neu('irrlicht', irrlicht, ['hexenhaus', 'einsiedel', 'pilzhaus', 'steinkreis', 'alchemie'], ['house', 'inn', 'mill', 'friedhof', 'alchemie', 'apotheke', 'barn', 'kapelle', 'zLinde', 'forsthaus', 'hexenhaus', 'steinkreis'], { weite: 10 }),
  neu('hecken', hecken, ['irrgarten'], ['house', 'inn', 'abbey', 'rathaus', 'bibliothek', 'bauerngarten', 'zPavillon', 'zBrunnen', 'theater', 'keep'], { weite: 11 }),
  neu('tuch', tuecher, ['faerber', 'gerber', 'seiler'], ['barn', 'toepfer', 'inn'], { weite: 9 }),
  neu('turmbruecke', bruecke, ['sternwarte', 'alchemie'], ['apotheke', 'church', 'abbey', 'rathaus', 'house', 'spital', 'theater', 'schule'], { weite: 11, nah: 2 }),
  neu('beet', blumenband, ['imkerei', 'bauerngarten', 'obstwiese'], ['inn', 'field', 'church', 'mill', 'backhaus', 'apotheke', 'schule', 'barn', 'zLaube', 'zPavillon', 'zBrunnen', 'gutshof'], { weite: 9 }),
];
