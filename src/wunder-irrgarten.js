// Heckenlabyrinth: echte Gänge aus dem Seed, genau ein Weg in die Mitte. Eckig, rund oder wild verwachsen
import { P, PAL, IRON, GOLD, DARK, M, K, B, Z, G, U, Frame, rectSides, wallMap, boxMap, lerp, clamp, hyp, TAU, vary, mixc, hex, rng, ast, dreh, holz, steinig, balken, mal, TUCH, LEINEN, WEISS, LEDER, bank, platz, sperr, lampe, flag, toPath, mini, teil, wiese, seite, rahmen, flaeche, kreis, form, gross } from './wunder-teile.js';
import { FOOT, LEICHT, noise } from './util.js';
import { pyramid } from './build2.js';
Object.assign(FOOT, { irrgarten: 2 });
Object.assign(LEICHT, { irrgarten: 1 });
export const IRRGARTEN = { eckig: 'Eckig', rund: 'Rund', wild: 'Verwachsen' },
  MITTE = { pavillon: 'Pavillon', brunnen: 'Brunnen', turm: 'Aussichtsturm' };
export const irrForm = (it) => form(it, IRRGARTEN, rng(it.seed, 843, 2));
// ---------- Gänge ----------
// Zellen mit Nachbarn und Wände dazwischen, dann ein Baum aus Gängen. Alles in Metern um die Mitte
export function gaenge(it, W, D) {
  const fo = irrForm(it),
    r = rng(it.seed, 843, 3),
    Z_ = new Map(), // Name → {x, z, n: [[Name, Wand]]}
    wand = [],
    zelle = (k, x, z) => (Z_.has(k) || Z_.set(k, { x, z, n: [] }), k),
    mauer = (a, b, l, linie) => {
      const w = { l, linie, offen: false };
      wand.push(w);
      if (a && b) {
        Z_.get(a).n.push([b, w]);
        Z_.get(b).n.push([a, w]);
      }
      return w;
    };
  let ein, tor, c, rm, rund = null;
  const eng = Math.min(W, D);
  if (fo === 'rund') {
    // Ringe um die Mitte, nach außen mehr Felder. Bei ungleichen Seiten eine Ellipse
    const A = W / 2 - 0.15,
      Q = D / 2 - 0.15,
      R = Math.min(A, Q);
    let n = clamp(Math.round(R / 1.75) - 1, 1, 5);
    c = R / (n + clamp(1.15, 0.8, 1.5));
    rm = R - n * c;
    const ob = (A + Q) / 2 / R; // längliche Ringe brauchen mehr Felder
    const p = (a, q) => [(Math.sin(a) * q * A) / R, (Math.cos(a) * q * Q) / R],
      bogen = (a, b, q) => ((m) => Array.from({ length: m + 1 }, (_, i) => p(lerp(a, b, i / m), q)))(Math.max(1, Math.ceil(((b - a) * q) / 0.8))),
      zahl = [];
    for (let i = 0; i < n; i++) zahl.push(i ? (TAU * ob * (rm + (i + 0.5) * c)) / zahl[i - 1] > c * 1.9 ? zahl[i - 1] * 2 : zahl[i - 1] : Math.max(5, Math.round((TAU * ob * (rm + c / 2)) / (c * 1.15))));
    rund = ([x, z]) => ((u, v) => [Math.atan2(u, v), hyp(u, v)])((x * R) / A, (z * R) / Q);
    rund.zurueck = p;
    zelle('M', 0, 0);
    const da = 0; // Feld 0 liegt vorn
    for (let i = 0; i < n; i++)
      for (let k = 0; k < zahl[i]; k++) {
        const a = ((k - 0.5) / zahl[i]) * TAU + da;
        zelle(i + ',' + k, ...p(a + Math.PI / zahl[i], rm + (i + 0.5) * c));
      }
    for (let i = 0; i < n; i++)
      for (let k = 0; k < zahl[i]; k++) {
        const s = TAU / zahl[i],
          a = (k - 0.5) * s,
          me = i + ',' + k;
        mauer(me, i + ',' + ((k + zahl[i] - 1) % zahl[i]), [p(a, rm + i * c), p(a, rm + (i + 1) * c)]);
        // zum inneren Ring; bei doppelter Zahl liegen die Kanten dieselben
        if (!i) mauer(me, 'M', bogen(a, a + s, rm));
        else {
          const d = zahl[i] / zahl[i - 1];
          if (d === 1) mauer(me, i - 1 + ',' + k, bogen(a, a + s, rm + i * c));
          else {
            // zwei Felder außen vor einem innen, um ein halbes Feld versetzt
            const N = zahl[i - 1],
              m = ((a + s / 2) / TAU) * N,
              kb = Math.round(m - 0.5),
              g0 = ((kb + 0.5) / N) * TAU, // nächste Grenze innen
              u = (Math.round(m) + N) % N;
            if (g0 > a + 0.01 && g0 < a + s - 0.01) {
              mauer(me, i - 1 + ',' + ((kb + N) % N), bogen(a, g0, rm + i * c));
              mauer(me, i - 1 + ',' + ((kb + 1 + N) % N), bogen(g0, a + s, rm + i * c));
            } else mauer(me, i - 1 + ',' + u, bogen(a, a + s, rm + i * c));
          }
        }
        if (i === n - 1) {
          const w = mauer(null, null, bogen(a, a + s, R));
          if (!k) (ein = me), (tor = w);
        }
      }
  } else {
    c = clamp(eng / Math.max(3, Math.round(eng / 2)), 0.8, 2.2);
    const nx = Math.max(3, Math.round((W - 0.3) / c)),
      nz = Math.max(3, Math.round((D - 0.3) / c)),
      cx = (W - 0.3) / nx,
      cz = (D - 0.3) / nz,
      m = Math.min(nx, nz) >= 6 ? 1 : 0,
      mx = nx % 2 ? nx >> 1 : (nx >> 1) - r.i(2),
      mz = nz % 2 ? nz >> 1 : (nz >> 1) - 1,
      ax = nx % 2 || !m ? [mx - m, mx + m] : [(nx >> 1) - 1 - m + 1, nx >> 1].map((v, i) => v + (i ? 0 : 0)),
      az = nz % 2 || !m ? [mz - m, mz + m] : [(nz >> 1) - 1, nz >> 1],
      mitte = (i, j) => i >= ax[0] && i <= ax[1] && j >= az[0] && j <= az[1],
      wild = fo === 'wild',
      s = (it.seed % 97) * 3.1,
      am = wild ? Math.min(cx, cz) * 0.36 : 0,
      p = (x, z) => {
        const X = -W / 2 + 0.15 + x * cx,
          Q = -D / 2 + 0.15 + z * cz,
          rand = Math.min(1, x, nx - x, z, nz - z) * 0.75 + 0.25;
        return [clamp(X + (noise(X * 0.33 + s, Q * 0.33) - 0.5) * 2.6 * am * rand, -W / 2 + 0.15, W / 2 - 0.15), clamp(Q + (noise(X * 0.33 - s, Q * 0.33 + 40) - 0.5) * 2.6 * am * rand, -D / 2 + 0.15, D / 2 - 0.15)];
      },
      name = (i, j) => (mitte(i, j) ? 'M' : i + ',' + j),
      m0 = p((ax[0] + ax[1] + 1) / 2, (az[0] + az[1] + 1) / 2),
      stueck = (a, b) => ((k) => Array.from({ length: k + 1 }, (_, i) => p(lerp(a[0], b[0], i / k), lerp(a[1], b[1], i / k))))(wild ? 3 : 1);
    rm = Math.min((ax[1] - ax[0] + 1) * cx, (az[1] - az[0] + 1) * cz) / 2;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) mitte(i, j) ? zelle('M', ...m0) : zelle(name(i, j), ...p(i + 0.5, j + 0.5));
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j < nz; j++) {
        const a = i > 0 ? name(i - 1, j) : null,
          b = i < nx ? name(i, j) : null;
        if (a !== b) mauer(a, b, stueck([i, j], [i, j + 1]), 'x' + i);
      }
    const e = nx >> 1;
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = j > 0 ? name(i, j - 1) : null,
          b = j < nz ? name(i, j) : null;
        if (a === b) continue;
        const w = mauer(a, b, stueck([i, j], [i + 1, j]), 'z' + j);
        if (j === nz && i === e) (ein = a), (tor = w);
      }
  }
  // Tiefensuche, die Mitte kommt zuletzt dran
  const da = new Set([ein, 'M']),
    st = [ein],
    weit = new Map([[ein, 0]]),
    von = new Map();
  while (st.length) {
    const k = st.at(-1),
      l = Z_.get(k).n.filter(([b]) => !da.has(b));
    if (!l.length) {
      st.pop();
      continue;
    }
    const [b, w] = r.p(l);
    w.offen = true;
    da.add(b);
    weit.set(b, weit.get(k) + 1);
    von.set(b, [k, w]);
    st.push(b);
  }
  // Die Mitte öffnet sich zum fernsten Nachbarn
  const l = Z_.get('M').n.filter(([b]) => weit.has(b)).sort((a, b) => weit.get(b[0]) - weit.get(a[0]));
  const auf = l[0];
  auf[1].offen = true;
  tor.offen = true;
  // Weg in die Mitte, durch die Mitte jeder Öffnung
  const halb = (l) => (l.length > 2 ? l[l.length >> 1] : l[0].map((v, i) => (v + l[1][i]) / 2)),
    ort = (k) => [Z_.get(k).x, Z_.get(k).z],
    wp = [ort('M'), halb(auf[1].l), ort(auf[0])];
  for (let e = von.get(auf[0]); e; e = von.get(e[0])) wp.push(halb(e[1].l), ort(e[0]));
  wp.reverse();
  const tp = halb(tor.l);
  if (rund) {
    // auf Bögen gehen statt quer durch die Hecke
    const l = [wp[0]];
    for (let i = 1; i < wp.length; i++) {
      const [a, b] = [rund(wp[i - 1]), rund(wp[i])];
      if (b[1] > 0.05) {
        let d = b[0] - a[0];
        d -= Math.round(d / TAU) * TAU;
        for (let k = 1; k < 4; k++) l.push(rund.zurueck(a[0] + (d * k) / 4, lerp(a[1], b[1], k / 4)));
      }
      l.push(wp[i]);
    }
    wp.splice(0, wp.length, ...l);
  }
  // letzte Strecke hört vor dem Bau in der Mitte auf
  const q = wp.at(-1),
    v = wp.at(-2) || tp,
    ab = clamp(1 - (rm * 0.72) / (hyp(q[0] - v[0], q[1] - v[1]) || 1), 0.1, 1);
  wp[wp.length - 1] = [lerp(v[0], q[0], ab), lerp(v[1], q[1], ab)];
  const mp = Z_.get('M'),
    mt = auf[1].l;
  return { fo, wand, tor: tor.l, tp, weg: [tp, ...wp], c, rm, m: [mp.x, mp.z], mitteTor: mt, sack: [...Z_.keys()].filter((k) => k !== 'M' && k !== ein && k !== auf[0] && Z_.get(k).n.filter((n) => n[1].offen).length === 1).map((k) => [Z_.get(k).x, Z_.get(k).z, k, Z_.get(k).n.find((n) => n[1].offen)[0]].map((v, i) => (i === 3 ? [Z_.get(v).x, Z_.get(v).z] : v))) };
}
// ---------- Hecke ----------
const GRUEN = [hex(0x3f6a2a), hex(0x4a7530), hex(0x355f30), hex(0x55782c), hex(0x2f5a3a)];
// Hecke entlang von Punkten im Rahmen, w breit, H hoch
export function hecke(g, ctx, F, pts, w, H, r, col, { wild = 0, zu = false, bl = null, dicht = 24 } = {}) {
  const L = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i],
      b = pts[i + 1],
      n = Math.max(1, Math.round(hyp(b[0] - a[0], b[1] - a[1]) / (g.leicht ? 2 : 1)));
    for (let k = 0; k < n; k++) L.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
  }
  L.push(pts.at(-1));
  const N = L.length,
    klein = clamp(H * 0.8, 0.34, 1.05);
  dicht *= clamp(0.9 / klein, 1, 1.9);
  // Enden etwas verlängern, damit die Ecken voll sind
  const zieh = (a, b) => ((l) => [a[0] + ((a[0] - b[0]) / l) * w * 0.46, a[1] + ((a[1] - b[1]) / l) * w * 0.46])(hyp(a[0] - b[0], a[1] - b[1]) || 1);
  if (!zu) {
    L[0] = zieh(L[0], L[1]);
    L[N - 1] = zieh(L[N - 1], L[N - 2]);
  }
  const Q = L.map((p, i) => {
    const a = L[zu ? (i + N - 2) % (N - 1) : Math.max(0, i - 1)],
      b = L[zu ? (i + 1) % (N - 1) : Math.min(N - 1, i + 1)],
      l = hyp(b[0] - a[0], b[1] - a[1]) || 1,
      n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
      o = F.p(p[0], 0, p[1]),
      y = ctx.h(o[0], o[2]),
      h = H * (1 + (wild ? 0.55 : 0.1) * (noise(o[0] * 0.7, o[2] * 0.7) - 0.45)),
      e = w * (1 + (wild ? 0.5 : 0.12) * (noise(o[0] * 1.3 + 9, o[2] * 1.3) - 0.5)),
      q = (s, v, k) => ((z) => [z[0], y + v, z[2]])(F.p(p[0] + n[0] * s * k, 0, p[1] + n[1] * s * k));
    return { n, y, h, e, q, p, R: [q(-1, -0.25, e * 0.46), q(-1, h * 0.55, e * 0.52), q(-1, h * 0.94, e * 0.42), q(1, h * 0.94, e * 0.42), q(1, h * 0.55, e * 0.52), q(1, -0.25, e * 0.46)] };
  });
  const kern = mal(col, 0.62);
  for (let i = 0; i < N - 1; i++) {
    const a = Q[i],
      b = Q[i + 1],
      piv = a.q(0, a.h * 0.5, 0);
    for (let k = 0; k < 5; k++) g.quad(a.R[k], a.R[k + 1], b.R[k + 1], b.R[k], mal(kern, [0.8, 1.05, 1.35, 1.05, 0.8][k]), 0, piv);
    const l = hyp(b.p[0] - a.p[0], b.p[1] - a.p[1]),
      m = Math.round(l * dicht * (g.leicht ? 0.3 : 1) * (0.6 + H * 0.28));
    const nw = F.p(a.n[0], 0, a.n[1]),
      no = F.p(0, 0, 0),
      nn = [nw[0] - no[0], nw[2] - no[2]];
    for (let j = 0; j < m; j++) {
      const t = r(),
        o = r() < 0.4 ? 0 : r.is(0.5) ? 1 : -1, // 0 oben
        v = o ? 0.08 + r() * 0.86 : 0.97,
        h = lerp(a.h, b.h, t),
        e = lerp(a.e, b.e, t),
        k = o ? o * 0.52 : r.r(-0.42, 0.42),
        c = [0, 1, 2].map((x) => lerp(a.q(1, v * h, k * e)[x], b.q(1, v * h, k * e)[x], t)),
        s = r.r(0.24, 0.42) * (wild ? 1.2 : 1) * klein;
      if (wild) c[1] += r() * 0.12;
      g.leaf(c, s, o ? [nn[0] * o * 0.8, 0.5, nn[1] * o * 0.8] : [0, 1, 0], vary(r, mal(col, o ? 0.7 + v * 0.42 : 1.24), 0.2));
      if (bl && r.is(0.09)) g.leaf([c[0] + nn[0] * o * 0.06, c[1] + 0.04, c[2] + nn[1] * o * 0.06], 0.17, [nn[0] * o, 0.6, nn[1] * o], vary(r, r.p(bl), 0.1), K.cloth);
    }
  }
  if (!zu)
    for (const [q, s] of [[Q[0], -1], [Q[N - 1], 1]]) {
      const R = q.R;
      g.quad(R[0], R[1], R[4], R[5], mal(kern, 0.8));
      g.quad(R[1], R[2], R[3], R[4], kern);
      const d = F.p(q.n[1] * s, 0, -q.n[0] * s),
        o = F.p(0, 0, 0);
      for (let j = 0; j < (g.leicht ? 3 : 9); j++) g.leaf(((c) => [c[0] + (d[0] - o[0]) * 0.03, c[1], c[2] + (d[2] - o[2]) * 0.03])(q.q(r.is(0.5) ? 1 : -1, r.r(0.1, 0.95) * q.h, r() * 0.42 * q.e)), 0.32 * klein, [(d[0] - o[0]) * 0.8, 0.5, (d[2] - o[2]) * 0.8], vary(r, mal(col, 0.95), 0.2));
    }
}
// Geschnittene Büsche: 0 Kugel, 1 Kegel, 2 Stufen, 3 Schnecke, 4 Vogel
function schnitt(g, e, r, s, col, art = r.i(5)) {
  const blatt = (c, n, k = 1) => g.leaf(e.p(...c), 0.26 * s * k, ((a, b) => [a[0] - b[0], n[1] + 0.3, a[2] - b[2]])(e.p(n[0], 0, n[2]), e.p(0, 0, 0)), vary(r, mal(col, 0.85 + clamp(n[1] * 0.4, -0.2, 0.4)), 0.18)),
    v = g.leicht ? 0.35 : 1,
    kugel = (x, y, z, R) => {
      g.sphere(e.p(x, y, z), R * 0.9, R * 0.9, R * 0.9, mal(col, 0.62), 0, 7, 5);
      for (let i = 0; i < 70 * R * v + 14 * v; i++) {
        const b = r.r(-0.9, 1),
          a = r() * TAU,
          q = Math.sqrt(1 - b * b);
        blatt([x + Math.cos(a) * q * R * 0.95, y + b * R * 0.95, z + Math.sin(a) * q * R * 0.95], [Math.cos(a) * q, b, Math.sin(a) * q], 0.9);
      }
    },
    kegel = (y0, h, R, T = 0.03) => {
      g.cyl(e, 0, y0, 0, R * 0.9, T * 0.9, h, 9, mal(col, 0.62));
      for (let i = 0; i < 46 * h * v; i++) {
        const t = 1 - Math.sqrt(1 - r()),
          a = r() * TAU,
          q = lerp(R, T, t) * 0.97;
        blatt([Math.cos(a) * q, y0 + t * h, Math.sin(a) * q], [Math.cos(a), 0.35, Math.sin(a)], 0.9);
      }
    };
  if (art !== 1) g.cyl(e, 0, -0.1, 0, 0.06 * s, 0.05 * s, 0.7 * s, 6, PAL.wood[2]);
  if (art === 0) kugel(0, 0.95 * s, 0, 0.48 * s);
  else if (art === 1) kegel(-0.05, 1.9 * s, 0.55 * s);
  else if (art === 2) {
    kugel(0, 0.55 * s, 0, 0.42 * s);
    kugel(0, 1.17 * s, 0, 0.3 * s);
    kugel(0, 1.62 * s, 0, 0.18 * s);
  } else if (art === 3) {
    let l = null;
    for (let i = 0; i <= 26; i++) {
      const t = i / 26,
        a = t * 13,
        q = lerp(0.36, 0.04, t) * s,
        p = [Math.sin(a) * q, (0.2 + t * 1.75) * s, Math.cos(a) * q];
      if (l) g.tube(e.p(...l), e.p(...p), lerp(0.17, 0.05, t) * s, mal(col, 0.75), 5);
      l = p;
      for (let k = 0; k < 5 * v; k++) blatt([p[0] * 1.35 + r.r(-0.07, 0.07), p[1] + r.r(-0.08, 0.1), p[2] * 1.35 + r.r(-0.07, 0.07)], [Math.sin(a), 0.4, Math.cos(a)], 0.65);
    }
  } else {
    kugel(0, 0.85 * s, 0, 0.4 * s);
    kugel(0, 1.05 * s, 0.3 * s, 0.24 * s);
    kugel(0, 1.42 * s, 0.42 * s, 0.17 * s);
    ast(g, e, [[0, 1.42 * s, 0.56 * s, 0.04 * s], [0, 1.38 * s, 0.72 * s, 0.008]], 4, hex(0xd0a040));
    for (let i = -3; i < 4; i++) for (let k = 0; k < 4 * v + 1; k++) blatt([i * 0.09 * s, (1.0 + 0.14 * k - Math.abs(i) * 0.03) * s, (-0.38 - k * 0.1) * s], [i * 0.2, 0.6, -0.5]);
  }
  sperr(g, e.p(0, 0, 0), 0.4 * s);
}
// ---------- Mitte ----------
function pavillon(g, ctx, e, R, r, st) {
  const n = R > 1.5 ? 8 : 6,
    H = clamp(R * 1.35, 1.9, 2.5),
    p = (i, q) => [Math.sin(((i + 0.5) / n) * TAU) * q, Math.cos(((i + 0.5) / n) * TAU) * q],
    c = r.p([WEISS, st.pt, WEISS, mixc(st.pt, WEISS, 0.5)]);
  steinig(g, () => {
    g.cyl(e, 0, -0.4, 0, R + 0.22, R + 0.2, 0.5, n * 2, st.lt);
    g.cyl(e, 0, 0.08, 0, R, R, 0.12, n * 2, vary(r, st.sc, 0.08));
  });
  for (let i = 0; i < n; i++) {
    const [x, z] = p(i, R - 0.15),
      [u, v] = p(i + 1, R - 0.15);
    dreh(g, e, [[0.11, 0.18], [0.12, 0.3], [0.065, 0.38], [0.055, H * 0.6], [0.06, H - 0.22], [0.12, H - 0.08], [0.12, H]], 7, c, { x, z });
    balken(g, e, [x, H, z], [u, H, v], 0.13, 0.16, c);
    // Bogen und Brüstung, vorn offen
    const m = wallMap(e, x, z, u, v, 0),
      L = hyp(u - x, v - z);
    for (const s of [0, 1]) g.beam(m, s ? L - 0.05 : 0.05, H - 0.5, s ? L - 0.4 : 0.4, H - 0.08, 0.06, -0.03, 0.03, c);
    if (i !== n - 1) {
      holz(g, () => g.hx(m, 0.05, L - 0.05, 0.72, 0.79, -0.05, 0.05, c));
      const k = Math.max(2, Math.round(L / 0.26));
      for (let j = 1; j < k; j++) g.tube(m.at((j * L) / k, 0.2, 0), m.at((j * L) / k, 0.72, 0), 0.02, c, 4);
      if (i % 2 === 0) {
        const a = ((i + 1) / n) * TAU,
          q = e.sub(Math.sin(a) * (R - 0.42), 0.2, Math.cos(a) * (R - 0.42), a + Math.PI);
        holz(g, () => g.box(q, 0, 0.3, 0, L * 0.75, 0.06, 0.34, PAL.wood[0]));
        for (const s of [-1, 1]) g.box(q, s * L * 0.3, 0, 0, 0.06, 0.3, 0.26, PAL.wood[1]);
        bank(g, ...q.p(0, 0.37, 0), q.r);
      }
    }
  }
  const T = R * r.r(0.75, 1.1);
  P.coneRoof(g, e, H + 0.06, R + 0.32, T, r.p(['schindel', 'ziegel', 'schiefer']), st.rc, r, { poly: n });
  B.haenger(g, e.p(0, H + T * 0.45, 0), T * 0.45 + 0.25, r, 5.5, 1.2);
  Z.rosen(g, (t) => ((q) => e.p(q[0], 0.2 + t * (H + 0.1), q[1]))(p(2 + t * 0.9, R - 0.02)), H * 1.6, r, st.bl, { d: 0.14 });
  sperr(g, e.p(0, 0, 0), R * 0.3);
  return H + T + 0.8;
}
function brunnen(g, ctx, e, R, r, st) {
  const q = clamp(R * 0.72, 0.5, 1.9),
    a = r.i(3);
  dreh(g, e, [[q + 0.12, -0.35], [q + 0.12, 0.06], [q + 0.02, 0.1], [q - 0.02, 0.4], [q + 0.09, 0.46], [q + 0.09, 0.55], [q - 0.13, 0.55], [q - 0.13, 0.2]], a === 1 ? 8 : 18, (i) => vary(r, i === 4 || i === 5 ? st.lt : st.sc, 0.06), a === 2 ? { falt: 0.07, nf: 6 } : {});
  Z.wasser(g, e, 0.42, q - 0.12, r, { N: 16 });
  const h = 0.9 + q * 0.5;
  dreh(g, e, [[q * 0.22, 0.2], [q * 0.13, 0.5], [q * 0.17, h * 0.6], [q * 0.1, h * 0.85], [q * 0.46, h], [q * 0.5, h + 0.08], [q * 0.42, h + 0.06], [0, h - 0.02]], 12, st.lt);
  dreh(g, e, [[q * 0.1, h], [q * 0.07, h + 0.3], [q * 0.22, h + 0.45], [q * 0.18, h + 0.44], [0, h + 0.42]], 10, st.lt);
  if (a === 0) g.sphere(e.p(0, h + 0.56, 0), 0.12, 0.13, 0.12, GOLD, 0, 8, 6);
  else Z.taube(g, e, 0, h + 0.45, 0, r() * 6, r);
  const n = q > 1 ? 8 : 5;
  for (let i = 0; i < n; i++) {
    const w = ((i + 0.5) / n) * TAU;
    Z.strahl(g, e.p(Math.sin(w) * q * 0.44, h + 0.06, Math.cos(w) * q * 0.44), e.p(Math.sin(w) * q * 0.75, 0.44, Math.cos(w) * q * 0.75), 0.1, r, 0.02);
  }
  sperr(g, e.p(0, 0, 0), q + 0.15);
  if (R > 2)
    for (let i = 0; i < 4; i++) {
      const w = (i / 4) * TAU + 0.78,
        b = e.sub(Math.sin(w) * (q + 0.75), 0, Math.cos(w) * (q + 0.75), w + Math.PI);
      if (i % 2) {
        steinig(g, () => {
          g.box(b, 0, 0.36, 0, 1.15, 0.1, 0.4, st.lt);
          for (const s of [-1, 1]) g.box(b, s * 0.42, -0.1, 0, 0.16, 0.47, 0.34, st.sc);
        });
        for (const s of [-0.28, 0.28]) bank(g, ...b.p(s, 0.46, 0), b.r + Math.PI);
      } else {
        g.cyl(b, 0, -0.1, 0, 0.05, 0.04, 1.7, 6, IRON);
        B.schein(g, b, 0, 1.6, 0, 0.2, 0.26);
        g.cyl(b, 0, 1.86, 0, 0.19, 0.02, 0.16, 6, IRON);
        lampe(g, b.p(0, 1.7, 0), 5);
      }
    }
  else {
    B.haenger(g, e.p(0, h + 0.95, 0), 0.1, r, 4.5);
    g.tube(e.p(0, h + 0.4, 0), e.p(0, h + 0.95, 0), 0.02, IRON, 4);
  }
  return h + 0.8;
}
// Schlanker Turm mit Wendeltreppe außen herum
function turm(g, ctx, e, R, r, st) {
  const q = clamp(R * 0.42, 0.42, 1.05),
    H = clamp(R * 2.4, 2.6, 6),
    n = 8,
    holzig = r.is(0.4),
    ring = { L: TAU * q, round: 1, at: (u, v, o) => e.p(Math.sin(u / q) * (q + o), v, Math.cos(u / q) * (q + o)) };
  if (holzig) {
    for (let i = 0; i < n; i++) {
      const w = (i / n) * TAU;
      holz(g, () => g.box(e.sub(Math.sin(w) * q, 0, Math.cos(w) * q, w), 0, -0.4, 0, 0.12, H + 0.4, 0.12, st.tc));
      for (let y = 0.3; y < H - 1; y += 1.3) balken(g, e, [Math.sin(w) * q, y, Math.cos(w) * q], [Math.sin(w + TAU / n) * q, y + 1.2, Math.cos(w + TAU / n) * q], 0.06, 0.06, st.wc);
    }
    g.cyl(e, 0, -0.3, 0, q * 0.35, q * 0.3, H + 0.3, 8, st.wc);
  } else P.masonry(g, ring, ring.L, -0.5, H, st.sc, r, { row: 0.3, len: 0.42, seg: 0.6 });
  // Stufen
  const N = Math.round(H / 0.2),
    b = clamp(R * 0.3, 0.32, 0.7);
  holz(g, () => {
    for (let i = 0; i < N; i++) {
      const w = i * 0.33,
        s = e.sub(Math.sin(w) * (q + b / 2), (i * H) / N, Math.cos(w) * (q + b / 2), w);
      g.box(s, 0, 0.1, 0, (q + b) * 0.36, 0.06, b + 0.1, vary(r, st.wc, 0.12));
      if (i % 2 === 0) g.tube(s.p(0, 0.1, b / 2), s.p(0, 0.8, b / 2), 0.02, st.tc, 4);
      if (i) g.tube(e.p(Math.sin(w - 0.33) * (q + b), ((i - 1) * H) / N + 0.8, Math.cos(w - 0.33) * (q + b)), e.p(Math.sin(w) * (q + b), (i * H) / N + 0.8, Math.cos(w) * (q + b)), 0.028, st.pt, 4);
    }
  });
  // Aussicht
  const o = q + b * 0.75;
  holz(g, () => {
    g.cyl(e, 0, H - 0.3, 0, q, o, 0.3, 12, st.tc);
    g.cyl(e, 0, H, 0, o + 0.05, o + 0.05, 0.09, 12, st.wc);
  });
  for (let i = 0; i < 12; i++) {
    const w = (i / 12) * TAU,
      v = ((i + 1) / 12) * TAU,
      p = (a, y, k = o) => e.p(Math.sin(a) * k, H + y, Math.cos(a) * k);
    g.tube(p(w, 0.05), p(w, 0.75), 0.025, i % 2 ? st.pt : WEISS, 4);
    g.tube(p(w, 0.75), p(v, 0.75), 0.035, st.pt, 4);
    if (i % 3 === 0) holz(g, () => g.tube(p(w, 0), p(w, 1.85), 0.045, st.tc, 5));
  }
  const T = o * r.r(1.3, 2);
  P.coneRoof(g, e, H + 1.8, o + 0.28, T, r.p(['schindel', 'ziegel', 'schiefer']), st.rc, r, { flag: st.pt });
  B.haenger(g, e.p(0, H + 2.1, 0), 0.4, r, 5.5);
  sperr(g, e.p(0, 0, 0), q + b);
  return H + 1.8 + T + 1.6;
}
// ---------- Bogen über Weg oder Tor ----------
function bogen(g, ctx, F, a, b, H, w, r, col, bl) {
  const pa = F.p(a[0], 0, a[1]),
    pb = F.p(b[0], 0, b[1]),
    y0 = ctx.h(pa[0], pa[2]),
    y1 = ctx.h(pb[0], pb[2]),
    n = 9,
    q = (t, k = 1) => [lerp(pa[0], pb[0], 0.5 - Math.cos(t * Math.PI) * 0.5), lerp(y0, y1, t) + H * 0.75 + Math.sin(t * Math.PI) * Math.max(H * 0.55, 2.15 * clamp(H / 1.1, 0.5, 1) - H * 0.75) * k, lerp(pa[2], pb[2], 0.5 - Math.cos(t * Math.PI) * 0.5)];
  for (let i = 0; i < n; i++) {
    g.tube(q(i / n), q((i + 1) / n), w * 0.42, mal(col, 0.62), 6);
    for (let k = 0; k < (g.leicht ? 4 : 15); k++) {
      const c = q((i + r()) / n),
        d = [r.r(-1, 1), r.r(-0.8, 1), r.r(-1, 1)],
        l = hyp(...d) || 1;
      g.leaf(c.map((v, j) => v + (d[j] / l) * w * 0.5), 0.34 * clamp(H, 0.4, 1), d.map((v) => v / l), vary(r, mal(col, 1.05), 0.22));
      if (bl && r.is(0.18)) g.leaf(c.map((v, j) => v + (d[j] / l) * w * 0.58), 0.18, d.map((v) => v / l), vary(r, r.p(bl), 0.1), K.cloth);
    }
  }
  return q(0.5)[1];
}
// Alte Mauer mit Efeu zwischen den wilden Hecken
function altmauer(g, ctx, F, l, H, r, sc) {
  const a = l[0],
    b = l.at(-1),
    L = hyp(b[0] - a[0], b[1] - a[1]),
    m = wallMap(F, a[0], a[1], b[0], b[1], 0),
    y = (u) => ((p) => ctx.h(p[0], p[2]) - F.y)(m.at(u, 0, 0)),
    rh = 0.3,
    n = Math.ceil(H / rh);
  for (let j = 0; j < n; j++)
    for (let u = -0.12 - (j % 2) * 0.2; u < L + 0.1; ) {
      const w = r.r(0.4, 0.75),
        e = Math.min(L + 0.14, u + w);
      if (j < 2 || noise(u * 0.8 + a[0] * 3, a[1] * 3) * 1.5 > j / n) steinig(g, () => g.hx(m, u, e - 0.02, y((u + e) / 2) + (j ? j * rh : -0.2), y((u + e) / 2) + (j + 1) * rh - 0.02, -0.17 + r() * 0.03, 0.17 - r() * 0.03, P.stoneC(r, sc, 0.8)));
      u = e;
    }
  for (let i = 0; i < L * 14; i++) {
    const u = r() * L,
      s = r.is(0.5) ? 1 : -1;
    g.leaf(m.at(u, y(u) + r() * r() * H, s * 0.2), 0.26, [0, 0.5, s * 0.6], vary(r, hex(0x4d7a35), 0.25));
  }
}
const ANSICHT = [hex(0xd84a5a), hex(0xf0e8e0), hex(0xe88aa0)],
  BLUETEN = [[hex(0xf2ece0), hex(0xf6dfe4)], [hex(0xd8405a), hex(0xe8728a)], [hex(0x8a6ac0), hex(0xb090d8)], [hex(0xf0b838), hex(0xf5e6a0)]];
// Dieselbe Hecke für den Gang zum nächsten Irrgarten: Höhe, Farbe, Blüten
export function heckenArt(it) {
  const R = (...a) => rng(it.seed, 843, ...a);
  return { H: Math.max(1.1, { 1: 0.85, 2: 1.5, 3: 2.15 }[it.hh] ?? R(4).p([1.25, 1.5, 1.7])), col: vary(R(5), R(6).p(GRUEN), 0.08), bl: R(7).is(0.35) ? BLUETEN[R(7, 1).i(4)] : null };
}
export function irrgarten(it, ctx) {
  const weg = toPath(it, ctx),
    { g, R, r, F, W, D, auf, top } = wiese(it, ctx, 843, it.vs ?? (weg ? weg.s : 0)),
    X = gaenge(it, W, D),
    { fo, c, rm } = X,
    wild = fo === 'wild',
    fein = clamp(Math.min(W, D) / 7, 0.45, 1), // ganz klein ist es ein Garten aus Buchs
    hs = { 1: 0.85, 2: 1.5, 3: 2.15 }[it.hh] ?? R(4).p([1.25, 1.5, 1.7]),
    H = hs * fein * (wild ? 1.12 : 1),
    w = clamp(c * (wild ? 0.34 : 0.27), 0.22, 0.66),
    col = vary(R(5), R(6).p(GRUEN), 0.08),
    bl = wild ? BLUETEN[R(7).i(4)] : R(7).is(0.35) ? BLUETEN[R(7, 1).i(4)] : null,
    sc = PAL.stone[R(8).i(5)],
    st = { sc, lt: mixc(sc, PAL.plaster[3], 0.45), pt: PAL.paint[R(9).i(7)], tc: PAL.timber[R(10).i(5)], wc: PAL.wood[R(11).i(4)], rc: R(12).p(PAL[R(12, 1).p(['schindel', 'ziegel', 'schiefer'])]), bl: BLUETEN[R(13).i(4)] };
  top(F.y + H + 0.5);
  // stehende Wände zu langen Zügen verbinden
  const zu = X.wand.filter((q) => !q.offen),
    alt = [],
    zug = [],
    offen = new Map();
  for (const q of zu) {
    if (wild && q.linie && R(14, zu.indexOf(q)).is(0.09)) {
      alt.push(q);
      continue;
    }
    const v = q.linie && offen.get(q.linie),
      e = v?.at(-1),
      a = q.l[0];
    if (e && hyp(e[0] - a[0], e[1] - a[1]) < 0.02) v.push(...q.l.slice(1));
    else {
      // Bogenstücke eines Rings hängen ebenfalls aneinander
      const z = !q.linie && q.l.length > 2 ? zug.find((l) => hyp(l.at(-1)[0] - a[0], l.at(-1)[1] - a[1]) < 0.02 && l.ring) : null;
      if (z) z.push(...q.l.slice(1));
      else {
        const l = [...q.l];
        l.ring = !q.linie && q.l.length > 1;
        zug.push(l);
        if (q.linie) offen.set(q.linie, l);
      }
    }
  }
  const lang = zug.reduce((s, l) => s + l.reduce((a, p, i) => (i ? a + hyp(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0), 0),
    dicht = clamp(6500 / (lang + 30), 12, 46);
  for (const l of zug) hecke(g, ctx, F, l, w, H, r, vary(r, col, wild ? 0.14 : 0.05), { wild, bl, dicht, zu: l.length > 6 && hyp(l[0][0] - l.at(-1)[0], l[0][1] - l.at(-1)[1]) < 0.02 });
  for (const q of alt) altmauer(g, ctx, F, q.l, H * 0.95, r, sc);
  // ---------- Tor ----------
  const [t0, t1] = [X.tor[0], X.tor.at(-1)];
  const ta = R(15).i(3);
  if (H > 0.7) {
    if (ta === 0 || wild) {
      top(bogen(g, ctx, F, t0, t1, H, w * 1.05, r, col, bl || (wild && ANSICHT)) + 0.5);
    }
    const dx = (t1[0] - t0[0]) / 2,
      s = clamp(H / 1.5, 0.6, 1.15);
    for (const [k, p] of [[-1, t0], [1, t1]]) {
      const e = auf(p[0] + Math.sign(p[0] - X.tp[0] || k) * 0.05, Math.min(D / 2 - 0.05, p[1] + w * 0.9), 0);
      if (ta === 1 && !wild) {
        // Steinpfeiler mit Kugel und Licht
        steinig(g, () => {
          g.box(e, 0, -0.3, 0, 0.5, H * 1.05 + 0.3, 0.5, vary(r, st.sc, 0.05));
          g.box(e, 0, H * 1.05, 0, 0.64, 0.12, 0.64, st.lt);
          g.box(e, 0, 0, 0, 0.62, 0.2, 0.62, st.lt);
        });
        g.sphere(e.p(0, H * 1.05 + 0.32, 0), 0.2, 0.21, 0.2, st.lt, 0, 9, 7);
        P.lantern(g, { at: (u, v, o) => e.p(u, v, 0.25 + o) }, 0, H * 0.72, r);
      } else {
        if (!wild) schnitt(g, e.sub(0, 0, 0.1), r, s, vary(r, col, 0.08), [1, 2, 0, 3][R(16).i(4)]);
        const q = e.sub(k * 0.5, 0, 0.12);
        if (hyp(q.x - it.x, q.z - it.z) > 0) {
          g.cyl(q, 0, -0.2, 0, 0.045, 0.035, 1.75 * s + 0.2, 6, st.tc);
          B.haenger(g, q.p(0, 1.75 * s, 0), 0.02, r, 3.6);
        }
      }
    }
  } else B.haenger(g, auf(X.tp[0], X.tp[1] - 0.05).p(0, 0.75, 0), 0.1, r, 3);
  // ---------- Mitte ----------
  const me = auf(X.m[0], X.m[1], 0),
    mt = X.mitteTor[X.mitteTor.length >> 1];
  me.r = F.r + Math.atan2(mt[0] - X.m[0], mt[1] - X.m[1]);
  const mi = MITTE[it.mi] ? it.mi : R(20).p(Object.keys(MITTE)),
    mr = rm - w * 0.5 - 0.12;
  if (mr < 1) {
    // zu eng für einen Bau: kleine Fassung
    const k = gross(me, clamp(mr / 1.25, 0.3, 1));
    k.r = me.r;
    top(F.y + { pavillon, brunnen, turm }[mi](g, ctx, k, 1.25, R(21), st) * clamp(mr / 1.25, 0.3, 1));
  } else top(me.y + { pavillon, brunnen, turm }[mi](g, ctx, me, mi === 'pavillon' ? Math.min(mr - 0.35, 2.3) : Math.min(mr, 3), R(21), st));
  // ---------- Sackgassen haben kleine Funde ----------
  const S = X.sack;
  S.sort((a, b) => (noise(a[0] * 9, a[1] * 7) > noise(b[0] * 9, b[1] * 7) ? 1 : -1));
  if (fein > 0.8)
    for (const [i, [x, z, , n]] of S.slice(0, 7).entries()) {
      const a = Math.atan2(n[0] - x, n[1] - z),
        e = auf(x - Math.sin(a) * c * 0.2, z - Math.cos(a) * c * 0.2, a),
        k = (i + (it.seed % 7)) % 7;
      if (k === 0) {
        steinig(g, () => {
          g.box(e, 0, 0.36, 0, 1.0, 0.09, 0.36, st.lt);
          for (const s of [-1, 1]) g.box(e, s * 0.36, -0.1, 0, 0.14, 0.46, 0.3, st.sc);
        });
        bank(g, ...e.p(0, 0.45, 0), e.r);
      } else if (k === 1) {
        dreh(g, e, [[0.26, -0.1], [0.28, 0.12], [0.12, 0.2], [0.1, 0.65], [0.2, 0.75], [0.32, 1.0], [0.36, 1.08], [0.3, 1.06], [0, 1.0]], 10, st.lt);
        Z.busch(g, e.p(0, 1.15, 0), 0.32, r, { n: 22, b: 14 });
      } else if (k === 2) Z.mensch(g, (steinig(g, () => g.box(e, 0, -0.1, 0, 0.6, 0.65, 0.6, st.sc)), e.sub(0, 0.55, 0)), 0.72, vary(r, st.lt, 0.06), r, { kl: r.p(['robe', 'rock']) });
      else if (k === 3) schnitt(g, e, r, 0.85, vary(r, col, 0.12), 4);
      else if (k === 4) {
        // Sonnenuhr
        dreh(g, e, [[0.22, -0.1], [0.2, 0.1], [0.09, 0.2], [0.08, 0.75], [0.28, 0.85], [0.28, 0.92], [0, 0.92]], 9, st.lt);
        g.quad(e.p(0, 0.92, -0.18), e.p(0, 0.92, 0.18), e.p(0, 1.16, -0.18), e.p(0, 1.16, -0.18), GOLD);
      } else if (k === 5) {
        // Pilzring und eine Laterne
        for (let j = 0; j < 7; j++) B.pilz(g, e, Math.sin(j * 0.9) * 0.36, 0, Math.cos(j * 0.9) * 0.36, r.r(0.5, 0.9), hex(0xc23b2e), r);
      } else {
        g.cyl(e, 0, -0.2, 0, 0.05, 0.04, 1.6, 6, st.tc);
        B.haenger(g, e.p(0, 1.45, 0), 0.03, r, 3.4);
      }
      if (k !== 5) sperr(g, e.p(0, 0, 0), 0.4);
    }
  // Laternen am Weg, damit man abends hineinfindet
  const wl = X.weg;
  for (let i = 3; i < wl.length - 2; i += fo === 'rund' ? 14 : 6) {
    const [x, z] = wl[i],
      [u, v] = wl[i - 1],
      a = Math.atan2(x - u, z - v),
      e = auf(x + Math.cos(a) * c * 0.26, z - Math.sin(a) * c * 0.26);
    if (g.out.lamps.length > 11) break;
    g.cyl(e, 0, -0.1, 0, 0.09, 0.07, 0.35 * fein, 6, st.sc);
    B.schein(g, e, 0, 0.27 * fein, 0, 0.17 * fein, 0.2 * fein);
    g.cyl(e, 0, 0.47 * fein, 0, 0.16 * fein, 0.02, 0.12 * fein, 5, IRON);
    lampe(g, e.p(0, 0.4, 0), 2.6);
  }
  // ---------- Wanderer mit Laterne auf der Suche nach der Mitte ----------
  if (fein > 0.62) {
    const P_ = wl.map(([x, z]) => ((p) => [p[0], ctx.h(p[0], p[2]), p[2]])(F.p(x, 0, z))),
      S_ = [0];
    for (let i = 1; i < P_.length; i++) S_.push(S_[i - 1] + hyp(P_[i][0] - P_[i - 1][0], P_[i][2] - P_[i - 1][2]));
    const L = S_.at(-1),
      v0 = 0.75,
      dauer = L / v0 + 5,
      ph = R(30)() * dauer * 2,
      ort = (s) => {
        s = clamp(s, 0, L - 0.001);
        let i = 0;
        while (i < P_.length - 2 && S_[i + 1] < s) i++;
        return P_[i].map((v, k) => lerp(v, P_[i + 1][k], (s - S_[i]) / (S_[i + 1] - S_[i] || 1)));
      },
      kl = r.p([hex(0x6a3f7c), hex(0x8a2e28), hex(0x35557a), hex(0x7a5a2a)]),
      p0 = ort(L * 0.4),
      p1 = ort(L * 0.4 + 0.5);
    teil(g, ctx, p0, Math.atan2(p1[0] - p0[0], p1[2] - p0[2]), (q, f) => {
      dreh(q, f, [[0.3, 0.02], [0.24, 0.4], [0.18, 0.85], [0.2, 1.08], [0.1, 1.2]], 8, (i, j) => (j % 2 ? kl : mal(kl, 0.9)), { qz: 0.85 });
      q.sphere(f.p(0, 1.32, 0.02), 0.13, 0.15, 0.13, hex(0xe2b48c), 0, 7, 5);
      ast(q, f, [[0, 1.2, -0.05, 0.15], [0, 1.36, -0.05, 0.155], [0, 1.5, -0.04, 0.09], [0, 1.56, -0.16, 0.02]], 7, mal(kl, 0.85));
      for (const s of [-1, 1]) ast(q, f, [[s * 0.18, 1.02, 0, 0.07], [s * 0.24, 0.84, 0.12, 0.06], [s * 0.2, 0.86, 0.34, 0.045]], 5, kl);
      q.tube(f.p(0.2, 0.88, 0.34), f.p(0.2, 0.78, 0.4), 0.012, IRON, 3);
      q.box(f, 0.2, 0.54, 0.4, 0.13, 0.19, 0.13, hex(0xffc05a), K.fire);
      for (const y of [0.52, 0.73]) q.box(f, 0.2, y, 0.4, 0.17, 0.03, 0.17, IRON);
    }, (me, t, dt, v) => {
      const k = ((t + ph) % (2 * dauer)) / dauer,
        hin = k < 1,
        s = (hin ? k : k - 1) * dauer * v0,
        a = hin ? s : L - s,
        p = ort(a),
        q = ort(a + (hin ? 0.35 : -0.35)),
        geht = s < L;
      me.position.set(p[0] + v.x, p[1] + v.y + (geht ? 0.035 * Math.abs(Math.sin(t * 5)) : 0), p[2] + v.z);
      if (geht && hyp(q[0] - p[0], q[2] - p[2]) > 0.05) {
        const w = Math.atan2(q[0] - p[0], q[2] - p[2]),
          d = ((w - me.rotation.y + Math.PI * 3) % TAU) - Math.PI;
        me.rotation.y += d * Math.min(1, dt * 5);
      } else me.rotation.y += Math.sin(t * 0.9) * dt * 0.8;
      me.rotation.z = geht ? 0.03 * Math.sin(t * 5) : 0;
    }, 8);
  }
  platz(g, 'stand', F.p(X.tp[0] + 0.9, 0, X.tp[1] + 0.9), F.r + Math.PI);
  return g;
}
// Kies in den Gängen
export function irrBoden(it, { c1, poly }) {
  const { F, W, D } = rahmen(it, seite(it));
  if (irrForm(it) === 'rund') {
    poly(c1, kreis(F, 0, 0, W / 2 + 0.2, D / 2 + 0.2, 40), 'rgb(60,60,0)');
    poly(c1, kreis(F, 0, 0, W / 2 - 0.3, D / 2 - 0.3, 40), 'rgb(80,90,0)');
  } else for (const [m, k] of [[0.2, 'rgb(60,60,0)'], [-0.3, 'rgb(80,90,0)']]) poly(c1, flaeche(F, [[-W / 2 - m, -D / 2 - m], [W / 2 + m, -D / 2 - m], [W / 2 + m, D / 2 + m], [-W / 2 - m, D / 2 + m]]), irrForm(it) === 'wild' ? k.replace('80,90', '30,60') : k);
}
