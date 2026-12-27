// Stabkirche: geteertes Holz, Dach über Dach bis zum Dachreiter, Drachenköpfe an den Giebeln, ringsum ein niedriger Umgang
import { G, rectSides } from './geo.js';
import { mini } from './props.js';
import { toPath, lean, bell } from './build2.js';
import * as B from './kapelle-teile.js';
const { P, PAL, GOLD, M, K, Frame, rng, lerp, clamp, hyp, TAU, vary, mixc, hex, wallMap, boxMap } = B;
const HOLZ = { teer: hex(0x3a2c24), braun: hex(0x63432a), rot: hex(0x6e3b2a), grau: hex(0x7d766a) },
  DACH = { teer: [hex(0x4b3a30), hex(0x584236)], braun: [hex(0x6a5038), hex(0x54463a)], rot: [hex(0x54403a), hex(0x6a4a38)], grau: [hex(0x6f6a60), hex(0x5c5348)] };
// Drachenkopf: f am First, +x zeigt hinaus. Hals in einem Bogen, Maul offen, Zacken im Nacken
export function drache(g, f, s, c, r) {
  const N = [[-0.1, -0.12, 0.15], [0.2, 0.06, 0.15], [0.42, 0.34, 0.135], [0.5, 0.68, 0.12], [0.58, 0.98, 0.11], [0.78, 1.2, 0.115]],
    mk = g.mk,
    p = (x, y, z) => f.p(x * s, y * s, z * s),
    d = c.map((v) => v * 0.72),
    dir = N.map((_, i) => {
      const a = N[Math.max(0, i - 1)],
        b = N[Math.min(N.length - 1, i + 1)],
        l = hyp(b[0] - a[0], b[1] - a[1]);
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    }),
    q = (i, e, z, k = 1) => p(N[i][0] - dir[i][1] * N[i][2] * e * k, N[i][1] + dir[i][0] * N[i][2] * e * k, z * N[i][2] * 0.62);
  g.mk = M.wood;
  for (let i = 0; i < N.length - 1; i++) {
    g.hex8([q(i, -1, -1), q(i + 1, -1, -1), q(i + 1, 1, -1), q(i, 1, -1), q(i, -1, 1), q(i + 1, -1, 1), q(i + 1, 1, 1), q(i, 1, 1)], i % 2 ? c : vary(r, c, 0.06));
    // Mähne auf der Rückseite
    if (i) {
      const a = q(i, 1, 0),
        b = q(i + 1, 1, 0),
        z = [lerp(a[0], b[0], 0.75), lerp(a[1], b[1], 0.75), lerp(a[2], b[2], 0.75)],
        e = q(i, 2.5, 0),
        w = f.p(0, 0, 0.03 * s),
        o = f.p(0, 0, 0),
        n = [w[0] - o[0], 0, w[2] - o[2]],
        P3 = (v, k) => [v[0] + n[0] * k, v[1], v[2] + n[2] * k];
      g.hex8([P3(a, -1), P3(z, -1), P3(e, -0.3), P3(e, -0.3), P3(a, 1), P3(z, 1), P3(e, 0.3), P3(e, 0.3)], d);
    }
  }
  const [hx, hy] = N.at(-1),
    H = (x0, x1, y0, y1, y2, y3, w0, w1, col) => g.hex8([p(hx + x0, hy + y0, -w0), p(hx + x1, hy + y2, -w1), p(hx + x1, hy + y3, -w1), p(hx + x0, hy + y1, -w0), p(hx + x0, hy + y0, w0), p(hx + x1, hy + y2, w1), p(hx + x1, hy + y3, w1), p(hx + x0, hy + y1, w0)], col);
  H(-0.08, 0.2, -0.1, 0.14, -0.03, 0.13, 0.09, 0.085, c); // Schädel
  H(0.2, 0.5, -0.03, 0.12, 0.0, 0.07, 0.085, 0.045, c); // Oberkiefer
  H(0.46, 0.56, 0.0, 0.08, 0.05, 0.15, 0.045, 0.02, d); // Nasenspitze rollt sich auf
  H(-0.02, 0.36, -0.13, -0.05, -0.2, -0.15, 0.075, 0.035, d); // Unterkiefer
  H(0.12, 0.52, -0.07, -0.045, -0.12, -0.105, 0.022, 0.01, hex(0xa8322a)); // Zunge
  for (const z of [-1, 1]) {
    g.sphere(p(hx + 0.13, hy + 0.085, z * 0.088), 0.028 * s, 0.028 * s, 0.028 * s, GOLD, 0, 5, 4);
    g.tube(p(hx, hy + 0.12, z * 0.06), p(hx - 0.26, hy + 0.26, z * 0.1), 0.03 * s, d, 4); // Horn
  }
  g.mk = mk;
}
// Verkleidung aus stehenden Bohlen, dazwischen dunkle Fugen, an den Ecken runde Stäbe
export function stabkirche(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 25, ...a),
    q = R(1),
    near = toPath(it, ctx),
    { f: f0, L, D, giebel, F: FF, a: brt, b: tf } = B.richte(it, ctx, near ? near.s : it.w >= it.d ? 1 : 0),
    st = B.aussehen(it, R, ['schindel']),
    hk = it.hz || R(2).p(['teer', 'braun', 'teer', 'rot', 'grau', 'braun']),
    hc = HOLZ[hk],
    c2 = mixc(hc, PAL.wood[2], 0.4), // geschnitzte Teile sind heller
    bo = it.bo || R(3).p(L > 7.4 && D > 6 ? ['lang', 'kreuz', 'mitte'] : L / D < 1.25 ? ['mitte', 'mitte', 'lang'] : ['lang', 'lang', 'mitte']),
    gw = (it.ug ?? (D > 4.6 ? 1 : 0)) && D > 3.6 ? clamp(D * 0.15, 0.62, 1.2) : 0,
    lo = ctx.ymin - ctx.y0 - 0.5,
    h = it.h || 2,
    y0 = 0.32; // Schwelle über der Wiese
  if (!it.roof) Object.assign(st, { rk: 'schindel', rc: it.rc ? PAL.schindel[(it.rc - 1) % 5] : R(4).p(DACH[hk]) });
  if (st.rk === 'stroh') st.rk = 'schindel';
  Object.assign(st, { tc: hc, wc: vary(q, hc, 0.08), lt: c2 });
  g.fm = { rs: R(5).p([1, 1, 0]), rp: 0, sd: it.seed };
  // Grundriss entlang x: Schiff, Chor, runder Abschluss. Der Umgang läuft außen herum
  const f = f0,
    wi = D - 2 * gw, // Breite des Schiffs
    li = L - 2 * gw,
    ar = li > wi * 1.18 && li > 3.6 ? wi * 0.24 : 0,
    cl = li > wi * 1.3 ? clamp(li * 0.24, 0.9, 3) : 0,
    nl = li - cl - ar * 0.95,
    nx = -li / 2 + nl / 2, // Mitte des Schiffs
    cw = wi * 0.62,
    A = y0 + 1.95 + h * 0.5 + wi * 0.1, // Traufe des Schiffs
    ob = clamp(wi * 0.17, 0.35, 0.95), // so weit springt der obere Teil zurück
    HO = 0.75 + h * 0.16 + wi * 0.04, // Höhe der oberen Wand
    dachz = { kind: st.rk, col: st.rc, tc: c2, mat: 'holz', pc: st.wc, winr: 0, gable: 5, ov: 0.26, X: { band: 1 + R(6).i(5), jk: 0 } };
  const bohlen = (m, v0, v1, key, op = []) => {
      P.boards(g, m, m.L, v0, v1, op, st.wc, R(10, key), { w: 0.3 });
      g.mk = M.wood;
      for (const u of [0, m.L]) {
        const p = m.at(u, v0, 0),
          e = new Frame(p[0], p[1], p[2]);
        g.cyl(e, 0, 0, 0, 0.13, 0.115, v1 - v0, 7, c2, 0, false);
      }
      g.hx(m, -0.05, m.L + 0.05, v0 - 0.02, v0 + 0.17, -0.1, 0.12, c2);
      g.hx(m, -0.05, m.L + 0.05, v1 - 0.17, v1, -0.1, 0.12, c2);
      g.mk = M.box;
    },
    // Andreaskreuze und kleine Bögen unter der Traufe
    kreuzband = (m, v, hh, n) => {
      const w = m.L / n;
      g.mk = M.wood;
      for (let i = 0; i < n; i++) {
        g.beam(m, i * w + 0.08, v, (i + 1) * w - 0.08, v + hh, 0.07, 0, 0.07, c2);
        g.beam(m, i * w + 0.08, v + hh, (i + 1) * w - 0.08, v, 0.07, 0, 0.065, c2);
      }
      g.mk = M.box;
    },
    // kleine runde Öffnungen hoch oben
    auge = (m, u, v, rr) => {
      const o = 0.075;
      g.piv = m.at(u, v, o);
      g.qk = M.raute;
      for (let i = 0; i < 6; i++) {
        const a = (k) => ((i + k) / 6) * TAU;
        g.quad(m.at(u, v, o), ...[0, 0.5, 1].map((k) => m.at(u + Math.cos(a(k)) * rr, v + Math.sin(a(k)) * rr, o)), P.GLASS, K.glow, null, 0.25);
      }
      g.qk = 0;
      g.piv = null;
      g.mk = M.wood;
      g.arc(m, u, v, rr, rr + 0.07, 0, TAU, 9, 0, 0.13, c2);
      g.mk = M.box;
    },
    drachen = (rf, x, y, s, e = [1, 1]) => {
      for (const k of [1, -1]) if (e[k > 0 ? 0 : 1]) drache(g, rf.sub(k * x, y, 0, k > 0 ? 0 : Math.PI), s, c2, R(13, (y * 9) | 0, k + 1));
    };
  const nf = f.sub(nx, 0, 0),
    S = rectSides(nf, nl / 2, wi / 2, 0),
    door = giebel ? 3 : 0,
    tu = giebel ? wi / 2 : nl * 0.5;
  // ---------- Steinsockel ----------
  if (gw) B.sockel(g, rectSides(f, L / 2 - 0.05, D / 2 - 0.05, 0), st.sc, R(8), lo, y0 - 0.12);
  B.sockel(g, S, st.sc, R(7), gw ? 0 : lo, y0 - 0.05);
  // ---------- Schiff ----------
  const dw = clamp(wi * 0.26, 0.85, 1.15),
    dh = Math.min(A - y0 - 0.35, 2.05);
  S.forEach((m, s) => {
    bohlen(m, y0, A, s);
    if (A - y0 > 2.5 && !gw) kreuzband(m, A - 0.75, 0.55, Math.max(2, Math.round(m.L / 0.8)));
    if (!gw && s % 2 === 0) for (let i = 0, n = Math.max(1, Math.round(m.L / 1.8)); i < n; i++) if (s !== door || Math.abs((i + 0.5) / n - 0.5) * m.L > 0.9) auge(m, ((i + 0.5) * m.L) / n, y0 + 1.5, 0.17);
  });
  // Unteres Dach: Ring um die obere Wand
  const mitte = bo === 'mitte',
    ohw = Math.max(0.5, nl / 2 - ob),
    ohd = wi / 2 - ob,
    O = rectSides(nf, ohw, ohd, 0),
    run = ob + 0.36,
    y1 = A + run * 1.25 - 0.2;
  O.forEach((m, s) => lean(g, m, 0, m.L, y1, A - 0.2, run, st, R(14, s), { ma: -1, mb: -1 }));
  const yo = y1 - 0.12,
    A2 = yo + HO;
  O.forEach((m, s) => {
    bohlen(m, yo, A2, 10 + s);
    const n = Math.max(1, Math.round(m.L / 1.15));
    for (let i = 0; i < n; i++) auge(m, ((i + 0.5) * m.L) / n, yo + HO * 0.55, Math.min(0.15, HO * 0.2));
  });
  let top;
  const ds = clamp(0.55 + wi * 0.09, 0.6, 1.1); // Größe der Drachen
  // Dachreiter in Stufen: jede kleiner als die darunter
  const stufen = (x, y, w, n, spitz) => {
    let k = w,
      z = y;
    for (let i = 0; i < n; i++) {
      const e = nf.sub(x, 0, 0),
        T = rectSides(e, k, k, 0),
        hh = 0.55 + k * 0.62;
      T.forEach((m, s) => {
        bohlen(m, z - (i ? 0.1 : 0.7), z + hh, 40 + i * 4 + s);
        if (k > 0.42) auge(m, m.L / 2, z + hh * 0.5, Math.min(0.16, k * 0.24));
      });
      z += hh;
      const last = i === n - 1,
        k2 = k * 0.62,
        o = 0.22 + k * 0.12;
      if (last) {
        const hs = k * spitz;
        for (let s = 0; s < 4; s++) {
          // geschweifte Spitze
          const p = e.sub(0, 0, 0, (s * Math.PI) / 2),
            W = k + o,
            sl = hyp(W, hs);
          P.tiles(g, { at: (u, v, t) => {
            const a = v / sl,
              c = 1 - 0.34 * Math.sin(Math.PI * Math.min(1, a * 1.02));
            return p.p((u - W) * c, z - 0.12 + hs * a + (t * W) / sl, W * (1 - a) * c + (t * hs) / sl);
          } }, sl, (v) => [(W * v) / sl, 2 * W - (W * v) / sl], st.rk, st.rc, R(15, s));
        }
        z += hs;
      } else {
        const T2 = rectSides(e, k2, k2, 0),
          rn = k - k2 + o;
        T2.forEach((m, s) => lean(g, m, 0, m.L, z - 0.12 + rn * 1.3, z - 0.12, rn, st, R(16, i, s), { ma: -1, mb: -1 }));
        z += rn * 1.3 - 0.2;
        k = k2;
      }
    }
    return z;
  };
  if (mitte) {
    // Zeltdach statt First, darauf ein hoher Turm in drei Stufen
    const tw = clamp(Math.min(ohw, ohd) * 0.56, 0.42, 1.5),
      rn = ohd - tw + 0.3,
      T = rectSides(nf, ohw - (ohd - tw), tw, 0),
      up = rn * 1.35;
    T.forEach((m, s) => lean(g, m, 0, m.L, A2 - 0.16 + up, A2 - 0.16, rn, st, R(17, s), { ma: -1, mb: -1 }));
    // vier kleine Giebel mit Drachen über den Seiten
    if (ohd > 0.8) for (let s = 0; s < 4; s++) {
      const m = O[s],
        w = Math.min(0.75, m.L * 0.32),
        c = m.at(m.L / 2, 0, -rn * 0.32),
        e = new Frame(c[0], ctx.y0, c[2], nf.r + (s * Math.PI) / 2 - Math.PI / 2),
        rf = P.gableRoof(g, e, { ...dachz, L: rn * 0.75, D: w, y: A2 + 0.12, p: 1.35, ox: 0.16, ov: 0.14, seed: it.seed + s, ends: [1, 0] });
      const wm = wallMap(e, rn * 0.375, w, rn * 0.375, -w, 0);
      P.boards(g, wm, 2 * w, A2 - 0.2, A2 + 0.14, [], st.wc, R(18, s), { w: 0.25 });
      drachen(e, rn * 0.375 + 0.1, rf.ridge, ds * 0.72, [1, 0]);
    }
    top = stufen(0, A2 - 0.16 + up, tw * 0.94, wi > 2.6 ? 3 : 2, 3.6);
  } else {
    const RF = P.gableRoof(g, nf, { ...dachz, L: 2 * ohw, D: ohd, y: A2, p: 1.75, ox: 0.3, seed: it.seed });
    drachen(nf, ohw + 0.18, RF.ridge - 0.02, ds);
    for (const s of [1, 3]) auge(O[s], ohd, A2 + (RF.ridge - A2) * 0.36, 0.17);
    top = RF.ridge;
    if (bo === 'kreuz') {
      // Querarme mit eigenen Giebeln
      const kw = clamp(nl * 0.36, 1.2, 3),
        kl = 2 * Math.min(wi / 2 + gw * 0.7, D / 2 - 0.1),
        kf = nf.sub(0, 0, 0, Math.PI / 2),
        KA = A - 0.05,
        KS = rectSides(kf, kl / 2, kw / 2, 0);
      for (const s of [0, 1, 2, 3]) {
        if (s % 2 === 0) for (const e of [-1, 1]) {
          const l = kl / 2 - ohd,
            u = e > 0 ? kl - l : 0;
          P.boards(g, { L: l, at: (a, v, o) => KS[s].at(u + a, v, o) }, l, y0, A2 - 0.1, [], st.wc, R(19, s, e + 1));
        }
        else bohlen(KS[s], y0, A2 - 0.1, 20 + s), auge(KS[s], kw / 2, KA - 0.1, 0.2), kreuzband(KS[s], y0 + 0.3, 0.7, 2);
      }
      const KR = P.gableRoof(g, kf, { ...dachz, L: kl, D: kw / 2, y: A2 - 0.12, p: 1.6, ox: 0.28, seed: it.seed + 3 });
      drachen(kf, kl / 2 + 0.16, KR.ridge, ds * 0.85);
      B.sockel(g, [KS[1], KS[3]], st.sc, R(20), lo, y0 - 0.05);
    }
    const tw = clamp(ohd * 0.42, 0.34, 0.75);
    top = stufen(bo === 'kreuz' ? 0 : R(21).p([0, 0, -ohw * 0.4]), RF.ridge - tw * 0.5, tw, wi > 2.8 ? 2 : 1, 4.2);
  }
  B.kreuz(g, nf.sub(bo === 'lang' ? R(21).p([0, 0, -ohw * 0.4]) : 0, 0, 0), 0, top - 0.1, 0, 1.15);
  // ---------- Chor und Apsis ----------
  let ex = nx + nl / 2;
  if (cl) {
    const cf = f.sub(ex + cl / 2 - 0.05, 0, 0),
      C = rectSides(cf, cl / 2 + 0.05, cw / 2, 0),
      ch = A - 0.12;
    B.sockel(g, [C[0], C[1], C[2]], st.sc, R(22), gw ? 0 : lo, y0 - 0.05);
    for (const s of [0, 1, 2]) {
      bohlen(C[s], y0, ch, 30 + s);
      if (s !== 1) auge(C[s], cl / 2, y0 + (ch - y0) * 0.62, 0.17);
    }
    const CR = P.gableRoof(g, cf, { ...dachz, L: cl + 0.1, D: cw / 2, y: ch, p: 1.5, ox: 0.24, seed: it.seed + 9, ends: [1, 0] });
    drachen(cf, cl / 2 + 0.2, CR.ridge, ds * 0.8, [1, 0]);
    ex += cl;
  }
  if (ar) {
    const af = f.sub(ex - 0.08, 0, 0),
      ah = A - 0.55,
      N = 9,
      hh = ar * 1.5;
    g.mk = M.wood;
    for (let i = 0; i <= N; i++) {
      const a = Math.PI - (i / N) * Math.PI,
        p = [Math.sin(a) * ar, Math.cos(a) * -ar];
      g.cyl(af, p[0], y0 - 0.1, -p[1], ar * 0.19, ar * 0.18, ah - y0 + 0.1, 5, vary(q, hc, 0.12), 0, false);
    }
    g.mk = M.box;
    P.coneRoof(g, af, ah - 0.05, ar + 0.28, hh, st.rk, st.rc, R(23), { fl: 0.06 });
    // zierliches Türmchen auf dem Kegel
    g.cyl(af, 0, ah + hh * 0.72, 0, ar * 0.3, ar * 0.27, hh * 0.42, 8, hc);
    P.coneRoof(g, af, ah + hh * 1.12, ar * 0.42, ar * 1.3, st.rk, st.rc, R(24), { poly: 8 });
  }
  // ---------- Umgang ----------
  const eS = rectSides(f, L / 2 - 0.12, D / 2 - 0.12, 0),
    es = giebel ? 3 : 0,
    mu = giebel ? eS[3].L / 2 : eS[0].L / 2 + nx,
    hu = y0 + 1.72;
  if (gw) {
    g.box(f, 0, y0 - 0.14, 0, L - 0.2, 0.12, D - 0.2, vary(q, c2, 0.05));
    const I = rectSides(f, L / 2 - gw, D / 2 - gw, 0),
      rn = gw + 0.26,
      yi = Math.min(hu + rn * 0.85, A - 0.35);
    I.forEach((m, s) => {
      lean(g, m, 0, m.L, yi, hu - 0.05, rn, st, R(26, s), { ma: -1, mb: -1 });
    });
    eS.forEach((m, s) => {
      const n = Math.max(2, Math.round(m.L / 0.78)),
        bw = m.L / n;
      let gi = -9;
      if (s === es) gi = Math.round(mu / bw - 0.5);
      const mitteU = (gi + 0.5) * bw;
      // Brüstung aus Bohlen, darüber Bögen auf gedrechselten Säulen
      const zu = (a, b) => b - a > 0.1 && P.boards(g, { L: b - a, at: (u, v, o) => m.at(a + u, v, o) }, b - a, y0, y0 + 0.78, [], st.wc, R(27, s, (a * 9) | 0), { w: 0.26 });
      if (s === es) zu(0, mitteU - bw * 0.62), zu(mitteU + bw * 0.62, m.L);
      else zu(0, m.L);
      g.mk = M.wood;
      for (let i = 0; i <= n; i++) {
        const u = i * bw,
          p = m.at(u, 0, -0.05),
          e = new Frame(p[0], p[1], p[2]),
          am = s === es && (i === gi || i === gi + 1);
        g.cyl(e, 0, y0 + (am ? 0 : 0.8), 0, 0.055, 0.045, hu - y0 - (am ? 0 : 0.8), 6, c2, 0, false);
        if (!am) g.cyl(e, 0, y0 + 0.8, 0, 0.085, 0.06, 0.1, 6, c2);
        g.cyl(e, 0, hu - 0.42, 0, 0.05, 0.09, 0.09, 6, c2);
      }
      for (const [a, b] of s === es ? [[0, mitteU - bw * 0.62], [mitteU + bw * 0.62, m.L]] : [[0, m.L]]) g.hx(m, a, b, y0 + 0.76, y0 + 0.84, -0.12, 0.08, c2);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) * bw,
          rr = bw / 2 - 0.05;
        // Bogenbrett: oben gerade, unten rund
        for (let j = 0; j < 6; j++) {
          const a = (j / 6) * Math.PI,
            b = ((j + 1) / 6) * Math.PI,
            x0 = u - Math.cos(a) * rr,
            x1 = u - Math.cos(b) * rr;
          g.hex8([m.at(x0, hu - 0.36 + Math.sin(a) * 0.28, -0.08), m.at(x1, hu - 0.36 + Math.sin(b) * 0.28, -0.08), m.at(x1, hu + 0.02, -0.08), m.at(x0, hu + 0.02, -0.08), m.at(x0, hu - 0.36 + Math.sin(a) * 0.28, -0.01), m.at(x1, hu - 0.36 + Math.sin(b) * 0.28, -0.01), m.at(x1, hu + 0.02, -0.01), m.at(x0, hu + 0.02, -0.01)], st.wc);
        }
      }
      g.hx(m, -0.12, m.L + 0.12, hu - 0.02, hu + 0.14, -0.14, 0.08, c2);
      g.mk = M.box;
      if (s === es) {
        // Eingang: kleines Vordach mit Drachen
        const c = m.at(mitteU, 0, 0.12),
          e = new Frame(c[0], ctx.y0, c[2], f.r + (s === 3 ? Math.PI : -Math.PI / 2)),
          w = bw * 0.62 + 0.16,
          RP = P.gableRoof(g, e, { ...dachz, L: 0.7, D: w, y: hu + 0.12, p: 1.3, ov: 0.16, ox: 0.14, seed: it.seed + 21, ends: [1, 0] });
        drachen(e, 0.42, RP.ridge, ds * 0.62, [1, 0]);
        g.mk = M.wood;
        for (const z of [-1, 1]) {
          g.cyl(e, 0.28, 0, z * w, 0.075, 0.06, hu + 0.12, 7, c2);
          g.tube(e.p(0.28, hu - 0.4, z * w), e.p(0.28, hu + 0.1, z * (w - 0.4)), 0.04, c2, 4);
        }
        g.mk = M.stone;
        if (!B.treppe(g, ctx, m, mitteU, w * 2 - 0.4, y0 - 0.02, 0.05, ctx.y0, st.sc, R(45))) for (let i = 0; i < 2; i++) g.box(e, 0.42 + i * 0.3, lo, 0, 0.42, y0 - 0.12 - i * 0.14 - lo, w * 2 - 0.1 + i * 0.2, P.stoneC(q, st.sc, 0.5));
        g.mk = M.box;
        g.out.door = e.p(1.2, 0, 0);
        B.haenger(g, e.p(0.15, hu + 0.2, 0), 0.12, q, 3.2);
        P.lantern(g, m, mitteU + bw * 1.1, y0 + 1.12, q);
      }
    });
  }
  // ---------- Portal am Schiff: geschnitzte Pfosten, Bogen, Beschläge ----------
  {
    const m = S[door],
      u = gw ? clamp(tu, 0.8, m.L - 0.8) : tu;
    P.door(g, m, u, R(28), { w: dw, h: dh, v: y0, paint: st.pt, frame: c2, stoneC: c2, arch: true, step: false });
    g.mk = M.wood;
    for (const z of [-1, 1]) {
      const p = m.at(u + z * (dw / 2 + 0.3), y0, 0.14),
        e = new Frame(p[0], p[1], p[2]);
      g.cyl(e, 0, 0, 0, 0.105, 0.085, dh - 0.5, 7, c2, 0, false);
      for (let k = 0; k < 5; k++) g.cyl(e, 0, 0.1 + k * 0.3, 0, 0.125, 0.125, 0.05, 7, k % 2 ? GOLD.map((v) => v * 0.6) : hc);
      g.sphere([p[0], p[1] + dh - 0.42, p[2]], 0.13, 0.13, 0.13, c2, 0, 7, 5);
    }
    g.mk = M.box;
    if (!gw) {
      const g0 = m.at(u, 0, 0.35);
      g.mk = M.stone;
      if (!B.treppe(g, ctx, m, u, dw, y0 - 0.02, 0.1, ctx.y0, st.sc, R(45))) for (let i = 0; i < 2; i++) g.brick(m, u - dw / 2 - 0.3 + i * 0.1, u + dw / 2 + 0.3 - i * 0.1, lo, y0 - 0.18 + i * 0.17, -0.05, 0.85 - i * 0.35, P.stoneC(q, st.sc, 0.5));
      g.mk = M.box;
      const e = new Frame(g0[0], ctx.y0, g0[2], f.r + (door === 3 ? Math.PI : -Math.PI / 2)),
        w = dw / 2 + 0.32,
        yv = y0 + dh + 0.12,
        RP = P.gableRoof(g, e, { ...dachz, L: 0.75, D: w, y: yv, p: 1.25, ov: 0.14, ox: 0.12, seed: it.seed + 21, ends: [1, 0] });
      drachen(e, 0.44, RP.ridge, ds * 0.62, [1, 0]);
      for (const z of [-1, 1]) g.tube(e.p(-0.3, yv - 0.55, z * w), e.p(0.3, yv + 0.02, z * w), 0.05, c2, 4);
      g.out.door = m.at(u, 0, 1.2);
      for (const k of [-1, 1]) P.lantern(g, m, u + k * (dw / 2 + 0.62), y0 + 1.35, q);
    }
  }
  // ---------- Glockenhaus und Kleinkram ----------
  const v = R(30),
    hw = brt / 2,
    hd = tf / 2;
  if (L > 6 && v.is(0.6)) B.stell(g, ctx, FF, (v.is(0.5) ? 1 : -1) * (hw + 1.5), hd - 0.6, v.r(-0.2, 0.2), (e) => {
    // Glockenturm: vier schräge Stützen, darüber ein Schindeldach
    g.mk = M.wood;
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.tube(e.p(x * 0.75, -0.3, z * 0.75), e.p(x * 0.42, 2.5, z * 0.42), 0.09, c2, 6);
    for (const y of [0.9, 2.45]) for (let s = 0; s < 4; s++) {
      const k = lerp(0.75, 0.42, y / 2.5),
        m = e.sub(0, y, 0, (s * Math.PI) / 2);
      g.box(m, 0, 0, k, 2 * k, 0.12, 0.1, c2);
      if (y > 1) for (const z of [-1, 1]) g.tube(m.p(z * k * 1.2, -1.45, k * 1.25), m.p(-z * k * 0.9, 0, k), 0.035, hc, 4);
    }
    g.mk = M.box;
    bell(g, e.p(0, 2.5, 0), 1.1);
    P.gableRoof(g, e, { ...dachz, L: 1.2, D: 0.62, y: 2.6, p: 1.4, ox: 0.22, seed: it.seed + 31 });
    drachen(e, 0.72, 2.6 + 1.05, ds * 0.5);
  }, 0.95);
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? 1 : -1;
    B.stell(g, ctx, FF, s * (hw + 0.6), lerp(-hd, hd, v()), (s * Math.PI) / 2, (e) => mini[v.p(['pot', 'bush', 'logs', 'bush', e.steil ? 'bush' : 'bench'])](g, e, v), 0.4);
  }
  // Runenstein am Weg
  if (v.is(0.5)) B.stell(g, ctx, FF, (v.is(0.5) ? 1 : -1) * (hw * 0.75), hd + 0.8, v.r(-0.4, 0.4), (e) => {
    g.mk = M.stone;
    g.hq(boxMap(e), -0.42, 0.42, -0.26, 0.2, -0.3, 1.25, -0.11, 0.11, vary(v, st.sc, 0.1), 0, 0.07, 0.05);
    g.mk = M.box;
    const m = boxMap(e),
      l = [...Array(17)].map((_, i) => {
        const a = (i / 16) * 5.4 - 0.4;
        return [Math.cos(a) * 0.2 * (1 - i * 0.022), 0.55 + Math.sin(a) * 0.38 * (1 - i * 0.022)];
      });
    for (let i = 0; i < 16; i++) g.beam(m, ...l[i], ...l[i + 1], 0.045, 0.06, 0.115, hex(0x8e3a2c));
  }, 0.45);
  g.out.top = ctx.y0 + top + 1.2;
  return g;
}
