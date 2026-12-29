// Baupläne an der Kante: Kai mit allem, was darauf steht, Anleger und Mole.
// Alles hängt an festen Abschnitten vom Anfang her, darum bleibt beim Ziehen stehen, was schon steht.
import { WL } from './shade.js';
import { rng, vary, lerp, clamp, hyp, TAU, mixc, hex, sample } from './util.js';
import { roundMap, phase } from './geo.js';
import { flag } from './build2.js';
import { kante, auf, kaiY, boden, moleW, moleY } from './harbor-ground.js';
import * as H from './harbor-parts.js';
const { P, PAL, IRON, mini, G, Frame, K, M, bar, ROPE, holz, steinig } = H;
export const ZELLE = 3.2; // Länge eines Abschnitts
export const NASS = [hex(0x5e6650), hex(0x585f52), hex(0x666a55)];
const UP = [0, 1, 0];
// Platte im Boden, immer von oben zu sehen, gleich wie die Ecken laufen
const platte = (g, a, b, c, d, col) => ((b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]) < 0 ? g.quad(a, d, c, b, col, 0, null, null, UP) : g.quad(a, b, c, d, col, 0, null, null, UP));
export const kaiW = (it) => it.w || 4.4;
// Was in welchem Abschnitt liegt: Kran, Wassertreppe oder frei. Auch Anlegeplätze und angehängte Bauten richten sich danach
export function teilung(it, L) {
  const n = Math.floor((L + 0.2) / ZELLE),
    l = [];
  for (let i = 0; i < n; i++) l.push({ i, s: (i + 0.5) * ZELLE, kran: it.kran !== 0 && i % 7 === 2, tritt: i % 7 === 4, steg: i % 7 === 5 && !!it.an });
  return l;
}
export const farbe = (it, R) => ({
  mat: it.mat || 'stein',
  sc: [PAL.stone[0], PAL.stone[2], PAL.stone[4], hex(0xa99a86), hex(0xc0ab88)][R(1).i(5)],
  lt: mixc([PAL.stone[0], PAL.stone[2], PAL.stone[4]][R(2).i(3)], PAL.plaster[3], 0.25),
  bc: PAL.brick[R(3).i(5)],
  tc: PAL.timber[R(4).i(5)],
  wc: PAL.wood[R(5).i(4)],
  pol: R(6).i(3),
  lat: R(7).i(2),
});
// ---------- Kaimauer ----------
// Fertige Ufermauer zum Wiederverwenden (Kais, Kanäle): Wand bis unter Wasser, Decksteine, Streichpfähle, Ringe, Tang,
// dazu Wassertreppen und Poller. F = Kante, siehe linie(): Land liegt auf Seite k. y = Höhe der Oberkante (Welt).
// st = farbe({mat: 'stein' | 'ziegel' | 'holz'}, (...a) => rng(seed, ...a)). tritte, poller = Stellen in Metern entlang.
// w = Länge der Mauern, die an den Enden ins Land laufen, 0 = keine. Liefert die Wandkarte m für weiteren Schmuck
export function kaimauer(g, F, { y, st, seed = 1, w = 3.2, grund = WL - y - 1.35, tritte = [], poller = [] }) {
  const R = (...a) => rng(seed, 40, ...a),
    L = F.L,
    tief = y - WL,
    hw = st.mat === 'holz',
    at = (s, o, h = 0) => {
      const p = auf(F, s, o);
      return [p.x, y + h, p.z];
    },
    // freie Pfahlköpfe, darauf sitzen die Möwen
    sitz = (g.out.sitz ??= []),
    // Wand: u entlang, v hoch, o zum Wasser. Nach unten leicht vorstehend
    m = { L, at: (u, v, o) => at(u, -o + v * 0.07, v) };
  if (hw) {
    // Bohlwand: Pfähle, dahinter liegende Bohlen, oben ein Holm
    holz(g, () => {
      const h = 0.27;
      for (let j = 0, v = -0.16; v > -tief - 0.75; j++, v -= h)
        for (let a = j % 2 ? -1.1 : 0, i = 0; a < L - 0.05; a += 2.2, i++) {
          const r = R(10, j, i),
            c = vary(r, v < -tief + 0.25 ? mixc(st.wc, NASS[r.i(3)], 0.62) : st.wc, 0.13),
            d = -0.02 + r() * 0.02;
          for (let e = a; e < Math.min(L, a + 2.2) - 0.02; e += 1.1) if (e > -0.02) g.hx(m, e + (e === a ? 0.012 : 0), Math.min(L, e + 1.1, a + 2.188), v - h + 0.015, v, -0.12, d, c);
        }
      for (let s = 0.12, i = 0; s < L; s += 1.6, i++) {
        const r = R(11, i),
          c = vary(r, st.tc, 0.12),
          p = at(s, -0.16),
          up = i % 2 ? 0.02 : 0.12 + r() * 0.1;
        g.cyl(new Frame(p[0], y + grund, p[2]), 0, 0, 0, 0.17, 0.15, up - grund, 8, c);
        g.cyl(new Frame(p[0], WL - 0.25, p[2]), 0, 0, 0, 0.185, 0.185, 0.5, 8, mixc(c, NASS[0], 0.7), 0, false);
        if (i % 2 === 0) {
          g.cyl(new Frame(p[0], y + up - 0.02, p[2]), 0, 0, 0, 0.18, 0.12, 0.08, 8, IRON);
          sitz.push([p[0], y + up + 0.06, p[2]]);
        }
      }
      for (let a = 0, i = 0; a < L - 0.05; a += 1.2, i++) g.hx(m, a, Math.min(L, a + 1.2), -0.17, 0.05, -0.34, 0.05, vary(R(12, i >> 1), st.tc, 0.08));
    });
  } else {
    P.masonry(g, m, L, -tief - 0.8, -tief + 0.18, mixc(st.sc, NASS[1], 0.55), R(13), { t: 0.42, row: 0.42, len: 0.95, seg: 0.9, tint: 0.35 });
    if (st.mat === 'ziegel') {
      const k = g.mk;
      g.mk = M.verband;
      g.same = 1;
      for (let a = 0; a < L - 0.02; a += 0.8) g.hx(m, a, Math.min(L, a + 0.8), -tief + 0.18, -0.2, -0.35, 0.0, st.bc);
      g.same = 0;
      g.mk = k;
      P.masonry(g, m, L, -tief * 0.52, -tief * 0.52 + 0.22, st.lt, R(14), { t: 0.1, row: 0.3, len: 0.9, rough: 0.3, tint: 0.4, seg: 0.9 });
    } else P.masonry(g, m, L, -tief + 0.18, -0.2, st.sc, R(14), { t: 0.42, row: 0.38, len: 0.82, seg: 0.9 });
    // Decksteine
    steinig(g, () => {
      for (let a = 0, i = 0; a < L - 0.05; i++) {
        const r = R(15, i);
        let b = a + r.r(0.8, 1.25);
        if (L - b < 0.4) b = L;
        const e = r() * 0.03;
        g.hq(m, a + 0.012, b - 0.012, a + 0.012, b - 0.012, -0.22, 0.02 + r() * 0.018, -0.72 - r() * 0.12, 0.1 + e, vary(r, st.lt, 0.1), 0, 0.1 + e, 0.02);
        a = b;
      }
    });
    // Streichpfähle vor der Mauer, daran legen die Schiffe an
    for (let s = 0.8, i = 0; s < L - 0.3; s += ZELLE, i++) {
      if (tritte.some((t) => Math.abs(t - s) < 1.7)) continue;
      const r = R(16, i),
        p = at(s, -0.3),
        c = vary(r, st.tc, 0.14);
      sitz.push([p[0], y + 0.16, p[2]]);
      holz(g, () => {
        g.cyl(new Frame(p[0], y + grund, p[2]), 0, 0, 0, 0.17, 0.15, 0.16 - grund, 7, c);
        g.cyl(new Frame(p[0], WL - 0.3, p[2]), 0, 0, 0, 0.185, 0.183, 0.52, 7, mixc(c, NASS[0], 0.7), 0, false);
      });
      g.cyl(new Frame(p[0], y - 0.32, p[2]), 0, 0, 0, 0.17, 0.17, 0.07, 7, IRON, 0, false);
      if (r.is(0.4)) g.cyl(new Frame(p[0], y - 0.05, p[2]), 0, 0, 0, 0.19, 0.19, 0.13, 7, vary(r, ROPE, 0.1), 0, false);
    }
    // Eisenringe
    for (let s = ZELLE; s < L - 0.4; s += ZELLE) {
      g.tube(m.at(s, -0.42, 0), m.at(s, -0.42, 0.12), 0.03, IRON, 4);
      g.arc({ at: (u, v, o) => m.at(s + u, -0.42 + v, 0.12 + o) }, 0, -0.13, 0.095, 0.13, 0, TAU, 9, -0.018, 0.018, IRON);
    }
    // Tang und Gras in den Fugen
    for (let s = 0.3, i = 0; s < L; s += 0.7, i++) {
      const r = R(17, i),
        q = auf(F, s);
      if (r.is(0.6)) H.tang(g, m.at(s + r.r(-0.3, 0.3), -tief + r.r(-0.02, 0.1), 0.08), [-q.nx, 0.2, -q.nz], r);
      if (r.is(0.12)) for (let j = 0; j < 4; j++) g.leaf(m.at(s + r.r(-0.15, 0.15), -0.3 - r() * 0.5, 0.1), 0.2, UP, vary(r, hex(0x5f8431), 0.2));
    }
  }
  // Enden
  for (const e of w ? [0, 1] : []) {
    const p = auf(F, e ? L : 0),
      d = e ? 1 : -1,
      q = R(18, e),
      l = w,
      me = { at: (u, v, o) => [p.x + p.nx * u + p.tx * d * o, y + v, p.z + p.nz * u + p.tz * d * o] };
    if (hw)
      holz(g, () => {
        for (let v = -0.16; v > -tief - 0.75; v -= 0.27) g.hx(me, 0, l, v - 0.255, v, -0.1, 0.02 + q() * 0.02, vary(q, v < -tief + 0.25 ? mixc(st.wc, NASS[0], 0.6) : st.wc, 0.14));
        g.hx(me, -0.05, l, -0.17, 0.05, -0.3, 0.08, vary(q, st.tc, 0.08));
      });
    else {
      P.masonry(g, me, l, -tief - 0.8, -0.2, st.sc, q, { t: 0.4, row: 0.4, len: 0.8 });
      steinig(g, () => {
        for (let a = -0.1; a < l - 0.1; ) {
          const b = Math.min(l, a + q.r(0.7, 1.1));
          g.hq(me, a + 0.012, b - 0.012, a + 0.012, b - 0.012, -0.22, 0.03, -0.6, 0.1, vary(q, st.lt, 0.1), 0, 0.1, 0.02);
          a = b;
        }
      });
    }
  }
  phase((g) => {
    for (const s of tritte) tritt(g, m, s, R(19, Math.round(s * 10)), st, tief);
    for (const s of poller) {
      const q = R(22, Math.round(s * 10)),
        p = auf(F, s, 0.42);
      H.poller(g, new Frame(p.x, y + 0.02, p.z, Math.atan2(-p.nx, -p.nz) + q.r(-0.1, 0.1)), q, q.is(0.75) ? st.pol : q.i(3));
    }
  }, 2)(g);
  return m;
}
// Kante aus Punkten [x, z]. k = 1: das Land liegt links der Laufrichtung (-tz, tx), sonst -1
export const linie = (pts, k = 1) => {
  const l = sample(pts, 0.5);
  return { pts: l, L: l.at(-1).s, k };
};
// ---------- Kai ----------
export function kai(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 40, ...a),
    F = ctx.pic ? linie(it.pts) : kante(it),
    L = F.L,
    w = kaiW(it),
    y = kaiY(it),
    tief = y - WL,
    st = farbe(it, R),
    leb = it.leb ?? 2,
    hw = st.mat === 'holz',
    at = (s, o, h = 0) => {
      const p = auf(F, s, o);
      return [p.x, y + h, p.z];
    },
    // Rahmen auf dem Kai, +z zum Wasser
    fr = (s, o, h = 0, ro = 0) => {
      const p = auf(F, clamp(s, 0, L), o);
      return new Frame(p.x, y + h, p.z, Math.atan2(-p.nx, -p.nz) + ro);
    },
    // in engen Bögen reicht der Belag nur bis zur Mitte des Bogens, sonst falten sich die Steine
    eng = F.pts.map((p, i) => {
      const a = F.pts[Math.max(0, i - 3)],
        b = F.pts[Math.min(F.pts.length - 1, i + 3)],
        dreh = (a.tx * b.tz - a.tz * b.tx) * F.k; // > 0: das Land liegt innen
      return dreh > 0.02 ? Math.max(0.9, ((b.s - a.s) / Math.asin(Math.min(1, dreh))) * 0.92) : 99;
    }),
    flur = (s, o, h) => at(s, Math.min(o, eng[clamp(Math.round(s * 2), 0, eng.length - 1)]), h),
    T = teilung(it, L);
  const m = kaimauer(g, F, {
    y,
    st,
    seed: it.seed,
    w: Math.min(w, 3.2),
    grund: -tief - (ctx.pic ? 0.7 : 1.35),
    tritte: T.filter((z) => z.tritt).map((z) => z.s),
    poller: T.map((z) => z.s + ZELLE / 2).filter((s) => s < L - 0.3),
  });
  // ---------- Belag ----------
  if (hw)
    holz(g, () => {
      for (let a = 0.05, i = 0; a < L - 0.04; i++) {
        const r = R(20, i),
          b = Math.min(L, a + r.r(0.2, 0.3)),
          t = w - 0.1 + r.r(-0.25, 0.12),
          h = r() * 0.02,
          cut = r.is(0.45) ? t * r.r(0.4, 0.6) : 0,
          c = r.is(0.12) ? PAL.wood[3] : st.wc;
        for (const [o0, o1] of cut ? [[0.3, cut - 0.01], [cut + 0.01, t]] : [[0.3, t]]) {
          const p = [];
          for (const v of [-0.07, 0.03 + h]) p.push(flur(a + 0.012, o0, v), flur(b - 0.012, o0, v), flur(b - 0.012, o1, v), flur(a + 0.012, o1, v));
          g.hex8(p, vary(r, c, 0.2));
        }
        a = b;
      }
    });
  else {
    const n = Math.max(3, Math.round((w - 0.7) / 0.6)),
      gr = mixc(st.sc, PAL.stone[1], 0.55),
      zi = st.mat === 'ziegel',
      qk = g.qk;
    g.qk = M.stone;
    for (let j = 0; j < n; j++) {
      const o0 = 0.76 + ((w - 0.76) * j) / n,
        o1 = 0.76 + ((w - 0.76) * (j + 1)) / n,
        luck = j === n - 1 ? 0.5 : j === n - 2 ? 0.16 : 0.012;
      for (let a = 0.06, i = 0; a < L - 0.1; i++) {
        const r = R(21, j, i);
        let b = a + (zi ? r.r(0.5, 0.75) : r.r(0.55, 1.1));
        if (L - b < 0.3) b = L - 0.04;
        if (r() > luck) {
          const c = zi && j % 4 ? mixc(st.bc, PAL.stone[1], 0.35) : P.stoneC(r, gr, 0.55),
            h = 0.004 + r() * 0.022,
            k = () => 0.018 + r() * 0.03;
          platte(g, flur(a + k(), o0 + k(), h), flur(b - k(), o0 + k(), h), flur(b - k(), o1 - k(), h), flur(a + k(), o1 - k(), h), vary(r, c, 0.07));
        }
        a = b;
      }
    }
    g.qk = qk;
  }
  // ---------- Was darauf steht ----------
  const obst = (g.out.obst ??= []),
    platz = (g.out.platz = []),
    kahn = [];
  phase((g) => {
    for (const z of T) {
      const { i, s, kran, tritt: tr } = z;
      const R2 = (k) => rng(it.seed, 61, i, k);
      if (it.lat !== 0 && i % 2 === 0) {
        const f = fr(s - 0.9, 0.95, 0, Math.PI);
        H.laterne(g, f, R2(2), 2.45, st.lat);
        obst.push([f.x, f.z, 0.3, f.y]);
      }
      if (kran) H.kran(g, fr(s, 1.35), it.seed + i * 7, { pic: ctx.pic, tc: st.tc });
      else if (tr) {
        // Ruderboot an der Treppe, dort legt kein Schiff an
        if (leb > 0 && R2(6).is(0.75)) kahn.push([s, i]);
      } else if (!z.steg) {
        const q = R2(4);
        if (leb > 0 && q.is(0.18 + leb * 0.16)) {
          // Kleines an der Kante: Körbe, Kisten zum Verladen, Taue
          const f = fr(s + q.r(-0.7, 0.7), 1.05, 0.02, q.r(-0.5, 0.5)),
            k = q.i(5);
          if (k === 0) {
            H.korb(g, f, q);
            if (q.is(0.6)) H.korb(g, f.sub(0.55, 0, 0.1), q);
          } else if (k === 1) H.rolle(g, f, q, 0.34);
          else if (k === 2) mini.crate(g, f, q);
          else if (k === 3) {
            mini.barrel(g, f, q);
            if (q.is(0.4)) mini.barrel(g, f.sub(0.62, 0, 0), q);
          } else H.net(g, f, 0.42, q);
        }
      }
      // Rückseite
      if (w < 3.3) continue;
      const o = w - 1.05,
        q = R2(5),
        p = auf(F, s, o);
      if (!q.is([0, 0.3, 0.62, 0.9][leb]) || !ctx.free(p.x, p.z, 0.4, it.id)) continue;
      const k = q.i(10),
        f = fr(s + q.r(-0.25, 0.25), o, 0.015, q.r(-0.12, 0.12));
      if (k === 0 || (k === 1 && leb > 2)) {
        H.fischstand(g, f, q);
        for (const x of [-0.7, 0, 0.7]) ((a) => obst.push([a[0], a[2], 0.75, a[1]]))(f.p(x, 0, 0));
        const v = f.p(0.1, 0, -0.95);
        platz.push({ k: 'stand', x: v[0], z: v[2], a: f.r });
        for (const x of [-0.6, 0.5]) {
          const c = f.p(x, 0, 1.35);
          platz.push({ k: 'markt', x: c[0], z: c[2], a: f.r + Math.PI });
        }
      } else if (k < 3) {
        H.netzgestell(g, f, q);
        for (const x of [-0.8, 0.8]) ((a) => obst.push([a[0], a[2], 0.6, a[1]]))(f.p(x, 0, 0));
        const c = f.p(0.4, 0, 1.0);
        platz.push({ k: 'stand', x: c[0], z: c[2], a: f.r + Math.PI });
      } else if (k === 3) {
        mini.bench(g, f, q);
        H.korb(g, f.sub(1.2, 0, 0.1), q);
      } else if (k === 4) {
        H.boot(g, f.sub(0, 0.02, 0, Math.PI / 2 + q.r(-0.2, 0.2)), q, true);
        obst.push([f.x, f.z, 1.1, f.y]);
      } else H.waren(g, f, q, leb / 3);
    }
    // Fahne am Anfang
    if (L > 11) {
      const q = R(30),
        f = fr(0.55, 0.55);
      holz(g, () => g.cyl(f, 0, 0, 0, 0.07, 0.045, 4.6, 7, PAL.wood[2]));
      flag(g, f, 0, 3.0, 0, q.p(H.STREIF), q, { h: 1.65, l: 1.5, w: 0.8, pole: false });
    }
    // Festgemachte Ruderboote
    for (const [s, i] of kahn) {
      const q = rng(it.seed, 62, i),
        a = at(s, -1.95),
        f = new Frame(a[0], WL + 0.02, a[2], fr(s, 0).r + Math.PI / 2 + (q.is(0.5) ? Math.PI : 0) + q.r(-0.08, 0.08));
      if (ctx.belegt?.(f.x, f.z)) continue; // hier liegt ein Schiff
      H.boot(g, f, q);
      const b = m.at(s + 1.6, 0.05, -0.4),
        [c, e] = [f.p(0, 0.5, 1.5), f.p(0, 0.5, -1.5)];
      H.seil(g, b, hyp(b[0] - c[0], b[2] - c[2]) < hyp(b[0] - e[0], b[2] - e[2]) ? c : e, 0.12);
    }
  }, 2)(g);
  g.out.top = Math.max(g.out.top || 0, y + 3);
  g.out.bau = { hw: w / 2, H: tief, deck: y };
  return g;
}
// Wassertreppe: Stufen laufen an der Mauer entlang hinab
function tritt(g, m, s, r, st, tief) {
  const n = Math.max(5, Math.round((tief + 0.35) / 0.19)),
    du = 0.34,
    d = r.is(0.5) ? 1 : -1,
    u0 = s - (d * n * du) / 2,
    b = 1.05,
    ho = st.mat === 'holz';
  (ho ? holz : steinig)(g, () => {
    for (let i = 0; i < n; i++) {
      const v = -((i + 1) * (tief + 0.35)) / n,
        a = u0 + d * i * du,
        e = a + d * (du + 0.03),
        x = Math.min(a, e),
        z = Math.max(a, e);
      if (ho) g.hx(m, x, z, v, v + 0.08, 0.02, b, vary(r, st.wc, 0.14));
      else {
        g.hq(m, x, z, x, z, v - 0.02, v + 0.17, 0.02, b + r() * 0.03, vary(r, v < -tief + 0.1 ? mixc(st.lt, NASS[1], 0.55) : st.lt, 0.12), 0, b, 0.012);
        g.hx(m, x, z, -tief - 0.75, v, 0.02, b - 0.05, vary(r, mixc(st.sc, NASS[1], 0.35), 0.12));
      }
    }
    if (ho) for (const o of [0.08, b - 0.05]) bar(g, m.at(u0, -0.12, o), m.at(u0 + d * n * du, -tief - 0.4, o), 0.08, 0.2, st.tc);
  });
  // Handlauf aus Tau
  let p = null;
  for (const t of [0, 0.5, 1]) {
    const u = u0 + d * t * n * du,
      v = -t * (tief + 0.2),
      a = m.at(u, v + 0.95, b - 0.05);
    g.tube(m.at(u, v - 0.2, b - 0.05), a, 0.035, ho ? st.tc : IRON, 5);
    if (p) H.seil(g, p, a, 0.12);
    p = a;
  }
}
// ---------- Anleger ----------
// Laufhöhe und Linie. Beginnt der Steg an einem Kai (an), geht er in dessen Höhe hinaus
export function steg(it, h = boden) {
  const P0 = sample(it.pts, 0.5),
    W = it.w || 2.2,
    yb = it.y ?? WL + 0.95;
  let ys = P0.map((p) => {
    let m = h(p.x, p.z);
    for (const e of [-1, 1]) m = Math.max(m, h(p.x - p.tz * e * W * 0.45, p.z + p.tx * e * W * 0.45));
    return Math.max(yb, m + 0.08);
  });
  for (let k = 0; k < 8; k++) ys = ys.map((y, i) => Math.max(yb, (ys[Math.max(0, i - 1)] + y * 2 + ys[Math.min(ys.length - 1, i + 1)]) / 4));
  P0.forEach((p, i) => (p.y = ys[i]));
  return P0;
}
// Querstück am Ende: a bis b quer (+ = +x des Rahmens), d Tiefe
export function kopf(it, L) {
  const k = it.kopf || 'T',
    W = it.w || 2.2,
    q = W * 1.05 + 1;
  if (k === 'ohne' || L < 4) return null;
  const [a, b] = k === 'T' ? [-q, q] : [-W / 2, W / 2 + 3.4],
    d = Math.max(1.9, W * 0.95);
  return it.dreh ? { a: -b, b: -a, d } : { a, b, d };
}
export function anleger(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 45, ...a),
    h = ctx.pic ? () => WL - 1 : boden,
    P0 = steg(it, h),
    n = P0.length,
    L = P0[n - 1].s,
    W = it.w || 2.2,
    st = farbe({ mat: 'holz', ...it }, R),
    leb = it.leb ?? 2,
    stein = st.mat !== 'holz',
    pos = (s, o = 0, dy = 0) => {
      const i = clamp(Math.floor(s / 0.5), 0, n - 2),
        a = P0[i],
        b = P0[i + 1],
        t = (s - a.s) / (b.s - a.s || 1),
        q = clamp(t),
        tx = lerp(a.tx, b.tx, q),
        tz = lerp(a.tz, b.tz, q);
      return new Frame(lerp(a.x, b.x, t) + tz * o, lerp(a.y, b.y, q) + dy, lerp(a.z, b.z, t) - tx * o, Math.atan2(tx, tz));
    },
    pt = (s, o, dy) => ((f) => [f.x, f.y, f.z])(pos(s, o, dy)),
    HD = kopf(it, L),
    E = pos(L); // +z zeigt hinaus
  const nass = (x, z) => h(x, z) < WL + 0.05,
    pfahl = (x, y0, z, up, r) => {
      const b = Math.max(h(x, z), WL - 2.3) - 0.4,
        c = vary(r, st.tc, 0.15),
        X = x + r.r(-0.03, 0.03),
        Z = z + r.r(-0.03, 0.03);
      holz(g, () => {
        g.cyl(new Frame(X, b, Z), 0, 0, 0, 0.165, 0.14, y0 + up - b, 7, c);
        if (nass(x, z)) g.cyl(new Frame(X, WL - 0.3, Z), 0, 0, 0, 0.174, 0.171, 0.5, 7, mixc(c, NASS[0], 0.7), 0, false);
      });
    },
    // Bohlen zwischen zwei Linien
    bohlen = (n0, q, von, bis) =>
      holz(g, () => {
        for (let a = 0, i = 0; a < n0 - 0.02; i++) {
          const r = R(q, i),
            b = Math.min(n0, a + r.r(0.18, 0.27)),
            t = r.r(-0.018, 0.018),
            y = r() * 0.018,
            e = r.r(-0.07, 0.07),
            p = [];
          for (const v of [-0.07, 0]) p.push(von(a + 0.01, e, v + y - t), von(b - 0.01, e, v + y - t), bis(b - 0.01, e, v + y + t), bis(a + 0.01, e, v + y + t));
          if (!r.is(0.012)) g.hex8(p, vary(r, r.is(0.12) ? PAL.wood[3] : st.wc, 0.2));
          a = b;
        }
      });
  if (stein) {
    // gemauerte Brücke auf Bögen
    const r = R(3),
      y0 = E.y,
      nb = Math.max(1, Math.round(L / 2.6)),
      bw = L / nb,
      A = P.mkArch(bw * 0.66),
      dach = -0.5 - A.rise,
      zi = st.mat === 'ziegel';
    for (const e of [-1, 1]) {
      const m = { L, at: (u, v, o) => pt(u, e * (W / 2 + o), v) },
        ops = [];
      for (let i = 0; i < nb; i++) {
        const f = pos((i + 0.5) * bw);
        if (nass(f.x, f.z)) ops.push({ u: (i + 0.5) * bw, half: (v) => (v < dach ? (bw * 0.66) / 2 : A.half(v - dach)) });
      }
      P.masonry(g, m, L, WL - y0 - 1.6, -0.18, zi ? mixc(st.bc, st.sc, 0.15) : st.sc, R(4, e), { op: ops, t: 0.4, row: zi ? 0.2 : 0.32, len: zi ? 0.36 : 0.62, seg: 0.8 });
      for (const o of ops) A.ring(g, m, o.u, dach, 0.22, -0.42, 0.08, () => vary(r, st.lt, 0.12));
      steinig(g, () => {
        for (let a = 0, i = 0; a < L - 0.05; i++) {
          const q = R(5, e, i),
            b = L - a < 1.3 ? L : a + q.r(0.7, 1.1);
          g.hq(m, a + 0.01, b - 0.01, a + 0.01, b - 0.01, -0.2, 0.03, -0.45, 0.1, vary(q, st.lt, 0.1), 0, 0.1, 0.02);
          a = b;
        }
      });
    }
    const qk = g.qk;
    g.qk = M.stone;
    for (let j = 0, nr = Math.max(2, Math.round((W - 0.7) / 0.55)); j < nr; j++)
      for (let a = 0, i = 0; a < L - 0.05; i++) {
        const q = R(6, j, i),
          b = Math.min(L, a + q.r(0.5, 0.9)),
          o0 = -W / 2 + 0.4 + ((W - 0.8) * j) / nr,
          o1 = o0 + (W - 0.8) / nr - 0.03,
          y = q() * 0.02;
        platte(g, pt(a + 0.015, o0, y), pt(b - 0.015, o0, y), pt(b - 0.015, o1, y), pt(a + 0.015, o1, y), P.stoneC(q, st.sc, 0.5));
        a = b;
      }
    g.qk = qk;
    // dunkle Decke unter den Platten, von oben und unten
    const k = st.sc.map((v) => v * 0.4);
    for (let a = 0; a < L - 0.05; a += 1) {
      const b = Math.min(L, a + 1);
      g.hex8([pt(a, -W / 2 + 0.2, -0.4), pt(b, -W / 2 + 0.2, -0.4), pt(b, W / 2 - 0.2, -0.4), pt(a, W / 2 - 0.2, -0.4), pt(a, -W / 2 + 0.2, -0.03), pt(b, -W / 2 + 0.2, -0.03), pt(b, W / 2 - 0.2, -0.03), pt(a, W / 2 - 0.2, -0.03)], k);
    }
    const me = { L: W, at: (u, v, o) => E.p(u - W / 2, v, o) };
    P.masonry(g, me, W, WL - y0 - 1.6, -0.18, st.sc, R(7), { t: 0.4, row: 0.34, len: 0.6 });
    steinig(g, () => g.hx(me, -0.1, W + 0.1, -0.2, 0.03, -0.45, 0.1, vary(r, st.lt, 0.08)));
  } else {
    bohlen(L, 1, (a, e, v) => pt(a, -W / 2 + e, v), (a, e, v) => pt(a, W / 2 + e, v));
    // Joche in festem Abstand, damit beim Ziehen nichts wandert
    const sj = [];
    for (let s = 0.15; s < L - 0.7; s += 2.1) sj.push(s);
    sj.push(L - 0.15);
    sj.forEach((s, i) => {
      const r = R(8, i),
        f = pos(s);
      holz(g, () => bar(g, f.p(-W / 2 - 0.2, -0.16, 0), f.p(W / 2 + 0.2, -0.16, 0), 0.15, 0.17, vary(r, st.tc, 0.1)));
      for (const e of [-1, 1]) {
        const p = f.p(e * (W / 2 + 0.1), 0, 0),
          up = nass(p[0], p[2]) ? (i % 2 ? 0.12 : 0.62 + r() * 0.2) : 0.06;
        pfahl(p[0], f.y, p[2], up, r);
        if (up > 0.5) {
          g.cyl(new Frame(p[0], f.y + up - 0.03, p[2]), 0, 0, 0, 0.17, 0.09, 0.09, 7, IRON);
          if (r.is(0.4)) g.cyl(new Frame(p[0], f.y + 0.2, p[2]), 0, 0, 0, 0.19, 0.19, 0.14, 7, vary(r, ROPE, 0.1), 0, false);
        }
        // Streben unter den Bohlen
        if (i && i % 2 === 0) {
          const a = pos(sj[i - 1], e * (W / 2 + 0.1), -0.25),
            b = pos(s, e * (W / 2 + 0.1));
          if (nass(a.x, a.z)) holz(g, () => bar(g, [a.x, a.y, a.z], [b.x, WL + 0.05, b.z], 0.08, 0.1, vary(r, st.tc, 0.1)));
        }
      }
    });
    holz(g, () => {
      for (const o of [-W * 0.34, W * 0.34]) for (let i = 0; i < n - 1; i++) bar(g, pt(P0[i].s, o, -0.13), pt(P0[i + 1].s, o, -0.13), 0.12, 0.13, st.tc);
    });
  }
  const HF = HD && E.sub(0, 0.014, 0);
  if (HD) {
    const { a, b, d } = HD,
      l = b - a,
      k = Math.max(2, Math.round(l / 2));
    bohlen(l, 2, (s, e, v) => HF.p(a + s, v, -0.05 + e * 0.5), (s, e, v) => HF.p(a + s, v, d + e * 0.5));
    for (let i = 0; i <= k; i++)
      for (const z of [0.16, d - 0.16]) {
        const x = lerp(a + 0.12, b - 0.12, i / k),
          p = HF.p(x, 0, z);
        if (z < 1 && Math.abs(x) < W / 2) continue;
        pfahl(p[0], HF.y, p[2], z > 1 && i % 2 === 0 ? 0.6 : 0.02, R(9, i, z > 1));
      }
    holz(g, () => {
      for (const z of [0.16, d - 0.16]) bar(g, HF.p(a - 0.05, -0.17, z), HF.p(b + 0.05, -0.17, z), 0.15, 0.18, st.tc);
    });
  }
  g.out.obst ??= [];
  const platz = (g.out.platz = []);
  phase((g) => {
    const q = R(20);
    // Kleinkram am Rand, die Mitte bleibt frei
    for (let s = 1.6, i = 0; s < L - 0.6; s += 1.25, i++) {
      const r = R(21, i),
        c = pos(s, (r.is(0.5) ? 1 : -1) * (W / 2 - 0.36), 0.015).sub(0, 0, 0, r.r(-0.4, 0.4));
      if (W < 1.8 || !r.is([0, 0.16, 0.34, 0.55][leb]) || !nass(c.x, c.z)) continue;
      const k = r.i(6);
      if (k === 0) mini.crate(g, c, r);
      else if (k === 1) mini.barrel(g, c, r);
      else if (k === 2) H.korb(g, c, r);
      else if (k === 3) {
        H.pot(g, c, r);
        if (r.is(0.5)) H.pot(g, c.sub(0.03, 0.36, 0, 0.2), r);
      } else if (k === 4) H.rolle(g, c, r);
      else mini.sack(g, c, r);
    }
    if (it.lat !== 0) {
      H.laterne(g, (HD ? HF.sub(HD.b - 0.25, 0, HD.d - 0.25) : E.sub(W / 2 - 0.12, 0, -0.2)).sub(0, 0, 0, -Math.PI / 2 - 0.5), q, 2.3, st.lat);
      for (let s = 5.2; s < L - 3; s += 7) H.laterne(g, pos(s, -(W / 2 - 0.05)).sub(0, 0, 0, Math.PI / 2), R(22, s | 0), 2.3, st.lat);
    }
    if (HD && it.kran) H.kran(g, HF.sub(HD.a + 1.0, 0, HD.d - 0.9), it.seed, { pic: ctx.pic, big: 0.62, tc: st.tc });
    else if (HD && leb > 0) {
      if (q.is(0.5)) H.netzgestell(g, HF.sub((HD.a + HD.b) / 2 - 0.3, 0.01, HD.d - 0.35), q, Math.min(2.4, HD.b - HD.a - 1.4));
      else H.waren(g, HF.sub(lerp(HD.a, HD.b, 0.26), 0.015, HD.d - 0.6), q, 0.4);
    }
    H.leiter(g, E.sub(HD ? 0.5 : -W * 0.2, 0, HD ? HD.d + 0.03 : 0.03), 0.35, 1.5, q);
    if (q.is(0.6)) {
      const f = HD ? HF.sub(HD.a + 0.2, 0, HD.d - 0.2) : E.sub(-W / 2 + 0.05, 0, -0.25);
      holz(g, () => g.cyl(f, 0, 0, 0, 0.055, 0.035, 3.1, 6, PAL.wood[2]));
      flag(g, f, 0, 1.8, 0, q.p(H.STREIF), q, { h: 1.35, l: 1.1, w: 0.5, pole: false });
    }
    if (leb > 1)
      for (const i of [0, 1]) {
        const p = HD ? HF.p(lerp(HD.a + 0.5, HD.b - 0.9, i), 0, HD.d - 0.35) : E.p(i ? 0.4 : -0.5, 0, -0.4);
        platz.push({ k: 'angeln', x: p[0], z: p[2], a: E.r + (i ? 0.2 : -0.2) });
      }
  }, 2)(g);
  g.out.top = Math.max(g.out.top || 0, E.y + 3);
  g.out.bau = { hw: W / 2, H: E.y - WL, deck: E.y };
  return g;
}
// ---------- Mole ----------
export const brocken = (g, x, y, z, s, c, r, fl = 0.75) => {
  const f = new Frame(x, y, z, r() * TAU),
    j = () => r.r(0.4, 0.6) * s,
    p = [];
  for (const h of [-0.45, 0.55]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(f.p(a * j() * (h > 0 ? 0.8 : 1), h * s * fl * r.r(0.8, 1.1), b * j() * (h > 0 ? 0.8 : 1)));
  g.hex8(p, c);
};
export function mole(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 50, ...a),
    l = sample(it.pts, 0.5),
    L = l.at(-1).s,
    E = l.at(-1),
    w = moleW(it),
    st = farbe(it, R),
    y = moleY,
    h = ctx.pic ? () => -1.6 : boden,
    at = (s, o) => {
      const i = clamp(Math.floor(s / 0.5), 0, l.length - 2),
        a = l[i],
        b = l[i + 1],
        t = (s - a.s) / (b.s - a.s || 1);
      return [lerp(a.x, b.x, t) - a.tz * o, lerp(a.z, b.z, t) + a.tx * o, a];
    },
    ton = (r, v) => (v < WL + 0.2 ? mixc(P.stoneC(r, st.sc, 0.7), NASS[r.i(3)], 0.5) : P.stoneC(r, st.sc, 1));
  steinig(g, () => {
    // Kern, damit man nirgends hindurchsieht
    const kern = mixc(st.sc, PAL.stone[1], 0.6).map((v) => v * 0.55);
    for (let s = 0; s < L - 0.2; s += 0.8) {
      const b = Math.min(L, s + 0.8),
        p = [];
      for (const [v, o] of [[-1.7, w / 2 + 0.9], [-0.3, w / 2 - 0.1]]) for (const [u, e] of [[s, -1], [b, -1], [b, 1], [s, 1]]) ((q) => p.push([q[0], y + v, q[1]]))(at(u, e * o));
      g.hex8(p, kern);
    }
    // Brocken in Lagen: unten groß, oben kleiner
    for (let k = 0; k < 4; k++) {
      const o = w / 2 - 0.25 + k * 0.72,
        v = y - 0.12 - k * 0.55,
        s0 = 0.75 + k * 0.09;
      for (const e of [-1, 1])
        for (let s = (k % 2) * 0.35, i = 0; s < L; i++) {
          const r = R(1, k, e, i),
            q = s0 * r.r(0.8, 1.25),
            [x, z] = at(s, e * (o + r.r(-0.14, 0.14)));
          if (h(x, z) < y - 0.02) brocken(g, x, v + r.r(-0.1, 0.12), z, q * 1.18, ton(r, v), r);
          s += q * 0.82;
        }
      // rund um den Kopf
      const n = Math.round((Math.PI * o) / 0.62),
        a0 = Math.atan2(E.tx, E.tz) - Math.PI / 2;
      for (let i = 0; i <= n; i++) {
        const r = R(2, k, i),
          a = a0 + (i / n) * Math.PI;
        brocken(g, E.x + Math.sin(a) * o, v + r.r(-0.1, 0.12), E.z + Math.cos(a) * o, s0 * r.r(0.95, 1.4), ton(r, v), r);
      }
    }
    // Laufweg aus großen Platten
    const n = Math.max(2, Math.round((w - 0.5) / 0.85));
    for (let j = 0; j < n; j++)
      for (let s = 0, i = 0; s < L + w / 2 - 0.35; i++) {
        const r = R(3, j, i),
          b = s + r.r(0.7, 1.2),
          o0 = -w / 2 + 0.3 + ((w - 0.6) * j) / n,
          o1 = o0 + (w - 0.6) / n,
          p = [];
        for (const v of [-0.35, r() * 0.035]) for (const [u, o] of [[s + 0.012, o0 + 0.012], [b - 0.012, o0 + 0.012], [b - 0.012, o1 - 0.012], [s + 0.012, o1 - 0.012]]) ((q) => p.push([q[0], y + v, q[1]]))(at(u, o));
        const m = (s + b) / 2 - L;
        if ((m < 0 || hyp(m, (o0 + o1) / 2) < w / 2 - 0.2) && h(p[0][0], p[0][2]) < y + 0.25) g.hex8(p, P.stoneC(r, mixc(st.sc, st.lt, 0.5), 0.5));
        s = b;
      }
  });
  const f = new Frame(E.x, y, E.z, Math.atan2(E.tx, E.tz)),
    bk = it.bake ?? 'feuer';
  g.out.obst ??= [];
  g.out.platz = [];
  phase((g) => {
    for (let s = 2.2, i = 0; s < L - 1.5; s += 3.4, i++) {
      const r = R(6, i),
        e = i % 2 ? 1 : -1,
        [x, z, a] = at(s, e * (w / 2 - 0.45));
      if (h(x, z) > y + 0.2) continue;
      H.poller(g, new Frame(x, y, z, Math.atan2(-a.tz * e, a.tx * e)), r, st.pol);
      if (r.is(0.3)) {
        const [X, Z] = at(s + 1.5, -e * (w / 2 - 0.55)),
          q = new Frame(X, y + 0.02, Z);
        if (r.is(0.5)) H.korb(g, q, r);
        else H.net(g, q, 0.4, r);
      }
    }
    for (const e of [-1, 1]) {
      const p = f.p(e * (w / 2 - 0.4), 0, -1.4);
      g.out.platz.push({ k: 'angeln', x: p[0], z: p[2], a: f.r + e * 1.3 });
    }
  }, 2)(g);
  if (bk === 'feuer') bake(g, f, R(5), st);
  else if (bk === 'laterne') H.laterne(g, f, R(5), 3, 1);
  g.out.top = y + (bk === 'feuer' ? 5 : 3);
  g.out.bau = { hw: w / 2, H: y - WL, deck: y };
  return g;
}
// Kleines Leuchtfeuer am Ende der Mole
function bake(g, f, r, st) {
  const c = r.p([hex(0xb5402f), hex(0x3f7a5c), hex(0xb5402f)]),
    HH = 2.7,
    q = (v) => lerp(0.78, 0.56, v / HH),
    m = roundMap(f, 0.78, 0.56, HH, 0.35);
  steinig(g, () => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU,
        b = ((i + 0.96) / 9) * TAU,
        p = [];
      for (const v of [-0.1, 0.36]) for (const [t, R] of [[a, 0.3], [b, 0.3], [b, 1.05], [a, 1.05]]) p.push(f.p(Math.sin(t) * R, v, Math.cos(t) * R));
      g.hex8(p, P.stoneC(r, st.sc, 0.6));
    }
  });
  const mk = g.mk;
  g.mk = M.putz;
  for (let k = 0; k < 4; k++) {
    const a = (k * HH) / 4,
      b = ((k + 1) * HH) / 4;
    g.cyl(f, 0, 0.35 + a, 0, q(a), q(b), b - a, 14, k % 2 ? PAL.plaster[3] : c, 0, false);
  }
  g.mk = mk;
  const y = 0.35 + HH,
    ring = (t, R, v) => f.p(Math.sin(t) * R, y + v, Math.cos(t) * R);
  g.cyl(f, 0, y, 0, 0.62, 0.84, 0.14, 14, st.lt);
  g.cyl(f, 0, y + 0.14, 0, 0.84, 0.84, 0.05, 14, st.lt);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    g.tube(ring(a, 0.78, 0.15), ring(a, 0.78, 0.55), 0.016, IRON, 3);
    g.tube(ring(a, 0.78, 0.55), ring(a + TAU / 12, 0.78, 0.55), 0.02, IRON, 3);
    if (i % 2) g.tube(ring(a, 0.32, 0.15), ring(a, 0.32, 0.76), 0.022, IRON, 4);
  }
  g.cyl(f, 0, y + 0.19, 0, 0.3, 0.3, 0.55, 8, hex(0xffd27a), K.glow, true);
  g.cyl(f, 0, y + 0.74, 0, 0.46, 0.05, 0.42, 10, c);
  g.sphere(f.p(0, y + 1.2, 0), 0.06, 0.09, 0.06, P.GOLD, 0, 6, 4);
  P.door(g, m, m.L / 2, r, { w: 0.62, h: 1.5, paint: c, frame: st.lt, step: false });
  g.out.lamps.push([f.x, f.z, 5, f.y + y]);
  g.out.obst.push([f.x, f.z, 1, f.y]);
}
