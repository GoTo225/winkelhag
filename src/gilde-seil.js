// Seilerei: lange schmale Seilbahn mit Rad, gespannten Strängen und wanderndem Schlitten. Die lange Seite gibt die Richtung vor
import * as Q from './gilde-teile.js';
import { rolle, seil } from './harbor-parts.js';
const { hex, vary, lerp, clamp, TAU, mixc, P, B2, T, M, PAL, IRON, DARK, HANF, wallMap, stoneC, holz, stein, klotz, bar } = Q;
export const SEILER = { dach: 'Lange Halle', offen: 'Unter freiem Himmel', turm: 'Mit Seilturm' };
// Bock mit Zapfen, über den die Stränge laufen
function bock(g, f, b, h, r, st, kappe) {
  const c = () => vary(r, st.tc, 0.12);
  holz(g, () => {
    for (const e of [-1, 1]) for (const k of [-1, 1]) bar(g, f.p(k * 0.24, 0, e * (b / 2 + 0.1)), f.p(k * 0.03, h, e * (b / 2 - 0.05)), 0.085, c());
    klotz(g, f, 0, h - 0.05, 0, 0.12, 0.13, b + 0.3, c());
    if (!g.lo) for (let i = 0; i <= 4; i++) klotz(g, f, 0, h + 0.07, (i / 4 - 0.5) * b, 0.05, 0.17, 0.05, c());
    if (kappe) {
      klotz(g, f, 0, h, 0, 0.12, 0.85, 0.12, c());
      for (const s of [-1, 1]) g.hex8([[-0.5, 0, s], [0.5, 0, s], [0.5, 0.42, 0], [-0.5, 0.42, 0], [-0.5, 0.06, s], [0.5, 0.06, s], [0.5, 0.5, 0], [-0.5, 0.5, 0]].map(([x, y, z]) => f.p(x, h + 0.62 + y, z * (b / 2 + 0.35))), vary(r, PAL.schindel[1], 0.12));
    }
  });
}
// Großes Seilrad im Gestell, dreht sich um die lange Achse
function seilrad(O, f, R, r) {
  const { g, st } = O,
    c = () => vary(r, st.tc, 0.12),
    y = R + 0.32;
  holz(g, () => {
    for (const x of [-0.28, 0.28]) {
      for (const e of [-1, 1]) bar(g, f.p(x, 0, e * R * 0.72), f.p(x, y + 0.12, e * 0.06), 0.13, c());
      klotz(g, f, x, 0, 0, 0.16, 0.14, R * 1.7, c());
    }
  });
  Q.teil(O, f.sub(0, y, 0), (w, e) => {
    w.mk = M.wood;
    const n = O.g.lo ? 10 : 18,
      q = (a, k, x) => e.p(x, Math.cos(a) * k, Math.sin(a) * k);
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
      w.hex8([q(a, R - 0.12, -0.08), q(b, R - 0.12, -0.08), q(b, R - 0.12, 0.08), q(a, R - 0.12, 0.08), q(a, R, -0.08), q(b, R, -0.08), q(b, R, 0.08), q(a, R, 0.08)], vary(r, PAL.wood[1], 0.12));
    }
    for (let i = 0; i < 4; i++) w.tube(q((i / 8) * TAU, R - 0.1, 0), q((i / 8) * TAU + Math.PI, R - 0.1, 0), 0.04, PAL.wood[2], 4);
    w.mk = 0;
    w.tube(e.p(-0.42, 0, 0), e.p(0.42, 0, 0), 0.05, IRON, 6);
    w.tube(e.p(-0.42, 0, 0), e.p(-0.42, R * 0.45, 0), 0.03, IRON, 4);
    w.tube(e.p(-0.7, R * 0.45, 0), e.p(-0.42, R * 0.45, 0), 0.035, PAL.wood[2], 5);
  }, (me, t) => {
    me.rotation.order = 'YXZ';
    me.rotation.x = -t * 1.7;
  });
}
// Die ganze Bahn zwischen x0 (Rad) und x1 (Schlitten), dir = Richtung vom Rad weg
function bahn(O, E, x0, x1, b, r, { kappe = 0, leute = 2 } = {}) {
  const { g, st } = O,
    dir = Math.sign(x1 - x0),
    len = Math.abs(x1 - x0),
    h = 1.12,
    f0 = E.sub(x0, 0, 0, dir > 0 ? 0 : Math.PI),
    n = clamp(Math.round(b / 0.42), 2, 5),
    R = clamp(Math.min(0.95, len * 0.16), 0.55, 0.95);
  // Rad und Hakenbrett
  seilrad(O, f0.sub(0, 0, 0), R, r);
  const hx = 0.75;
  holz(g, () => {
    for (const e of [-1, 1]) klotz(g, f0, hx, 0, e * (b / 2 + 0.12), 0.16, 1.62, 0.16, vary(r, st.tc, 0.1));
    klotz(g, f0, hx, h - 0.18, 0, 0.13, 0.42, b + 0.3, vary(r, st.wc, 0.1));
    klotz(g, f0, hx, 1.56, 0, 0.18, 0.14, b + 0.5, vary(r, st.tc, 0.1));
  });
  for (const e of [-0.1, 0.1]) g.tube(f0.p(0.05, R + 0.32 + e * R * 9, e), f0.p(hx, h + e * 0.6, e), 0.016, HANF, 3);
  // Schlitten mit Steinen beschwert, wandert langsam
  const L = len - 0.6,
    weit = clamp(len * 0.08, 0.15, 0.7),
    nb = Math.max(0, Math.round(L / 2.9) - 1);
  for (let i = 1; i <= nb; i++) bock(g, f0.sub(hx + ((L - weit - hx - 0.4) * i) / (nb + 1), 0, 0), b, h - 0.1, r, st, kappe);
  const z = (i) => (i / (n - 1) - 0.5) * b,
    ende = L - weit;
  for (let i = 0; i < n; i++) {
    g.tube(f0.p(hx + 0.06, h, z(i)), f0.p(hx + 0.24, h, z(i)), 0.022, IRON, 4);
    const k = nb + 1;
    for (let j = 0; j < k; j++) {
      const a = lerp(hx + 0.22, ende - 0.3, j / k),
        e = lerp(hx + 0.22, ende - 0.3, (j + 1) / k);
      if (g.lo) g.tube(f0.p(a, h, z(i)), f0.p(e, h, z(i)), 0.03, HANF, 3);
      else seil(g, f0.p(a, h, z(i)), f0.p(e, h, z(i)), 0.035, 0.026, 3, vary(r, HANF, 0.1));
    }
  }
  const s = f0.sub(ende, 0.02, 0);
  Q.teil(O, s, (w, e) => {
    w.mk = M.wood;
    for (const k of [-1, 1]) w.box(e, 0.1, 0, k * 0.32, 1.1, 0.12, 0.13, PAL.wood[0]);
    w.box(e, 0.1, 0.12, 0, 0.95, 0.07, 0.8, PAL.wood[1]);
    w.box(e, -0.22, 0.15, 0, 0.14, 1.15, 0.14, PAL.timber[1]);
    w.box(e, -0.22, 0.95, 0, 0.1, 0.3, b * 0.5 + 0.2, PAL.wood[1]);
    w.mk = M.stone;
    for (const [x, z2, k] of [[0.18, -0.15, 0.3], [0.4, 0.14, 0.26], [0.2, 0.16, 0.2]]) w.box(e.sub(x, 0.18, z2, x * 5), 0, 0, 0, k, k * 0.8, k, st.sc);
    w.mk = 0;
    w.tube(e.p(-0.4, h - 0.02, 0), e.p(-0.2, h - 0.02, 0), 0.03, IRON, 4);
    // Das fertige Seil läuft in den Haken, die Leitkugel hält die Stränge
    for (let i = 0; i < n; i++) w.tube(e.p(-1.2 - weit, h, z(i)), e.p(-0.4, h - 0.02, 0), 0.026, HANF, 3);
    w.sphere(e.p(-0.75, h, 0), 0.13, 0.12, 0.12, PAL.wood[2], 0, 7, 5);
  }, (me, t, dt, v) => {
    const k = weit * (0.5 + 0.5 * Math.sin(t * 0.22)),
      p = s.p(k, 0, 0);
    me.position.set(p[0] + v.x, p[1] + v.y, p[2] + v.z);
  });
  if (g.lo) return f0;
  // Am Rad kurbelt jemand, ein Seiler geht rückwärts und spinnt aus dem Hanf um seinen Bauch
  Q.phase(() => Q.person(g, f0.sub(-0.78, 0, R * 0.2, Math.PI / 2), r, { re: [0.12, 1.15, 0.36], li: [-0.12, 1.0, 0.36] }), 2)(g);
  if (len > 6 && leute > 1) {
    const w0 = f0.sub(hx + 1.4, 0, b / 2 + 0.55),
      wl = L * 0.55;
    const rr = O.R(88);
    Q.teil(O, w0, (w, e) => {
      const q = e.sub(0, 0, 0, -Math.PI / 2);
      Q.person(w, q, rr, { re: [0.1, 1.1, 0.4], li: [-0.08, 1.05, 0.34], art: 'kittel' });
      w.cyl(q, 0, 0.9, 0, 0.27, 0.27, 0.2, 9, HANF);
      w.tube(q.p(0.02, 1.1, 0.4), q.p(0, 1.12, 1.35), 0.018, HANF, 3);
    }, (me, t, dt, v) => {
      const c = (t * 0.035 + 0.2) % 1,
        k = c < 0.8 ? c / 0.8 : 1 - (c - 0.8) / 0.2,
        p = w0.p(k * wl, 0.02 * Math.abs(Math.sin(t * 5)), 0);
      me.position.set(p[0] + v.x, p[1] + v.y, p[2] + v.z);
      me.rotation.y = w0.r + (c < 0.8 ? 0 : Math.PI) + 0.04 * Math.sin(t * 5);
    });
  }
  return f0;
}
// Hanfbündel, hängende Seile, Rollen
const docke = (g, p, r, l = 0.9) => {
  g.tube(p, [p[0], p[1] - l * 0.35, p[2]], 0.05, vary(r, HANF, 0.12), 5);
  g.sphere([p[0], p[1] - l * 0.68, p[2]], 0.11, l * 0.36, 0.11, vary(r, hex(0xd8c48c), 0.14), 0, 6, 5);
};
const ring = (g, m, u, v, r, R = 0.26) => {
  for (let i = 0; i < 2; i++) g.arc(m, u, v - R - i * 0.03, R - 0.075, R, 0, TAU, 10, 0.04 + i * 0.06, 0.1 + i * 0.06, vary(r, [HANF, hex(0x8a6a44)][r.i(2)], 0.12));
};
function trommel(g, f, r, s = 1) {
  const c = PAL.wood[r.i(3)];
  for (const z of [-0.42, 0.42]) {
    const e = { p: (x, y, w) => f.p(x * s, (0.55 + w) * s, (z + y) * s) };
    g.cyl(e, 0, -0.04, 0, 0.55, 0.55, 0.08, 12, vary(r, c, 0.1));
  }
  const e = { p: (x, y, w) => f.p(x * s, (0.55 + w) * s, y * s) };
  for (let i = 0; i < 6; i++) g.cyl(e, 0, -0.38 + i * 0.127, 0, 0.36, 0.36, 0.115, 10, vary(r, HANF, 0.14), 0, false);
}
export function seiler(it, ctx) {
  const O = Q.beginn(it, ctx, 744, { roofs: ['schindel', 'schindel', 'ziegel', 'stroh', 'schiefer'], mats: ['fach', 'holz', 'fach', 'ziegel', 'stein'] }),
    { g, R, L, D, F, st, q } = O,
    n = clamp(it.h || 2, 1, 4),
    r = R(3),
    hv = R(50),
    quer = L >= D,
    E = quer ? F : F.sub(0, 0, 0, -Math.PI / 2),
    [A, B] = quer ? [L, D] : [D, L],
    form = it.bo || Q.reihum(it, ['dach', 'offen', 'turm']),
    sg = quer ? q.p([-1, 1]) : 1, // Seite des Kopfhauses, bei tiefem Grund vorn
    pl = Q.plaetze(L, D),
    sperr = (x, z, a, b) => ((p, w) => pl.eck(p[0] - w[0], p[0] + w[0], p[1] - w[1], p[1] + w[1]))(quer ? [x, z] : [-z, x], quer ? [a, b] : [b, a]);
  let top = 5;
  Q.grund(O, 'erde');
  Q.hausplatz(it, F, L, D);
  const bw = clamp(B - 0.7, 2, 4.3), // Breite der Bahn
    bz = quer ? -(B - bw) / 2 + 0.35 : ((B - bw) / 2 - 0.35) * q.p([-1, 1]),
    turm = form === 'turm',
    kl = clamp(A * 0.24, 1.5, turm ? clamp(bw + 0.4, 1.6, 4.2) : 4.6), // Länge des Kopfhauses
    kb = Math.min(B - 0.3, bw + 0.35),
    kx = sg * (A / 2 - kl / 2 - 0.1),
    kz = clamp(bz, -(B - kb) / 2 + 0.1, (B - kb) / 2 - 0.1),
    H = E.sub(kx, 0, kz),
    fach = st.mat === 'fach',
    unten = fach || st.mat === 'holz' ? R(4).p(['stein', 'ziegel', 'putz']) : st.mat,
    // Seite, an der die Tür liegt, und Seite zur Bahn
    tS = quer ? 0 : 1,
    bS = sg > 0 ? 3 : 1;
  sperr(kx, kz, kl / 2 + 0.2, kb / 2 + 0.3);
  const gesch = turm ? Math.max(2, n) : Math.max(1, n - (form === 'offen' ? 0 : 1)),
    hs = [2.6, ...Array(gesch - 1).fill(2.25)],
    KB = Q.koerper(O, H, kl, kb, hs, [unten, ...Array(gesch - 1).fill(st.mat)], {
      jet: fach && !turm ? 0.14 : 0,
      fen: (i, s, m) => ({ n: (s === bS && !i) || (s === tS && !i && m.L < 3) ? 0 : Q.achsen(m.L, 1.9), w: 0.7 }),
      extra: (i, s, m) =>
        i ? [] : s === tS ? [{ u: m.L / 2, v: 0.03, w: Math.min(1.05, m.L - 0.6), h: 2.05, arch: true, tuer: 1, zu: 1 }] : s === bS && m.L > 1.9 ? [{ u: m.L / 2, v: 0.03, w: Math.min(2.2, m.L - 0.8), h: 2.2, arch: true }] : [],
    });
  Q.tuer(O, KB.S0[tS], KB.S0[tS].L / 2, Math.min(1.05, KB.S0[tS].L - 0.6), 2.05, r, { stufe: 0 });
  if (kb > 1.9) Q.nische(g, KB.S0[bS], kb / 2, 0.06, Math.min(2.2, kb - 0.8), 2.2, Math.min(1.1, kl * 0.6), mixc(st.wc, DARK, 0.35), 4);
  if (turm) {
    // Seilturm: aus der offenen Laube unter dem Dach hängen Taue zum Trocknen herab
    const lh = 1.9,
      y = KB.y,
      LB = Q.halle(O, H, KB.W + 0.3, KB.D + 0.3, lh, { dachAn: 0, y0: y, feld: 1.5 });
    B2.railing?.length;
    for (const m of T && LB.S) {
      m.y = y;
      holz(g, () => {
        g.hx(m, 0, m.L, 0.85, 0.95, -0.14, -0.03, st.tc);
        for (let u = 0.2; u < m.L; u += g.lo ? 0.6 : 0.28) g.hx(m, u - 0.035, u + 0.035, 0.05, 0.87, -0.11, -0.05, vary(r, st.wc, 0.12));
      });
    }
    g.box(H, 0, y - 0.05, 0, KB.W + 0.5, 0.14, KB.D + 0.5, st.tc);
    T.zeltdach(g, H, Math.max(KB.W, KB.D) / 2 + 0.4, y + lh, Math.max(KB.W, KB.D) * 0.75, st, R(6), 1, 0.12);
    top = y + lh + Math.max(KB.W, KB.D) * 0.75 + 1;
    const lp = H.p(0, y + 1.4, 0);
    g.out.lamps.push([lp[0], lp[2], 5, lp[1]]);
    g.box(H, 0, y + 1.25, 0, 0.2, 0.26, 0.2, Q.SCHEIN, Q.K.glow);
    // Balken stehen vor, daran die Taue
    for (const s of [0, 1, 2, 3]) {
      if (s === bS) continue;
      const m = Q.rectSides(H, KB.W / 2, KB.D / 2, 0)[s],
        k = Math.max(2, Math.round(m.L / 0.75));
      for (let i = 0; i < k; i++) {
        const u = ((i + 0.5) * m.L) / k;
        if (s === tS && Math.abs(u - m.L / 2) < 0.2) continue;
        holz(g, () => g.hx(m, u - 0.05, u + 0.05, y - 0.22, y - 0.1, -0.2, 0.75, st.tc));
        if (g.lo) continue;
        const von = g.n * 4,
          l = s === tS ? r.r(0.8, Math.max(0.9, y - 3)) : r.r(1.2, y - 0.9),
          p = m.at(u, y - 0.15, 0.6),
          c = vary(r, r.p([HANF, HANF, hex(0x6a4e34)]), 0.12);
        g.tube(p, m.at(u, y - 0.15 - l, 0.6), 0.038, c, 5);
        g.tube(m.at(u + 0.09, y - 0.15, 0.6), m.at(u + 0.09, y - 0.15 - l, 0.6), 0.038, c, 5);
        g.arc({ at: (a, b, o) => m.at(u + 0.045 + a, y - 0.15 - l + b, 0.6 + o) }, 0, 0, 0.02, 0.09, Math.PI, TAU, 5, -0.03, 0.03, c);
        B2.swing(g, von, p, l, 0.5);
      }
    }
  } else {
    const KD = Q.dach(O, H, KB, { p: clamp(5.5 / kb, 0.9, 1.5), gable: R(8).p([3, 5, 2]), hip: R(8, 1).p([0, 0.5, 0]), winr: 0, quer: form === 'offen' && kl < kb ? 1 : 0 });
    top = KD.ridge + 0.8;
    if (!g.lo) Q.kamin(O, KD, 0, KD.rd * 0.4, 0.7);
  }
  const sm = KB.S0[tS];
  Q.phase(() => ring(g, sm, clamp(sm.L / 2 + 0.95, 0.3, sm.L - 0.3), 1.75, r, 0.28), 2)(g);
  // Endhäuschen
  const el = A > 9 ? clamp(A * 0.09, 1.1, 1.9) : 0,
    x0 = kx - sg * (kl / 2 + (A > 7 ? 1.25 : 0.95)),
    xe = -sg * (A / 2 - el - 0.25),
    BF = E.sub(0, 0, bz);
  if (el) {
    const e = E.sub(-sg * (A / 2 - el / 2 - 0.15), 0, bz),
      EB = Q.halle(O, e, el, bw * 0.92, 2.15, { feld: 9, zu: [1, 1, 1, 1].map((v, s) => (s === (sg > 0 ? 1 : 3) ? 0 : v)), dachAn: form === 'dach' ? 0 : 1, p: 0.8, ov: 0.3, ox: 0.25 });
    void EB;
  }
  sperr((x0 + xe) / 2, bz, Math.abs(x0 - xe) / 2 + 1, bw / 2);
  if (form !== 'offen') {
    // Langes Dach auf Ständern
    const a0 = kx - sg * (kl / 2 - 0.05),
      a1 = -sg * (A / 2 - 0.15),
      l = Math.abs(a0 - a1),
      HF = E.sub((a0 + a1) / 2, 0, bz),
      hh = turm ? 2.45 : 2.75,
      HD = Q.halle(O, HF, l, bw - 0.3, hh, { feld: 3, p: clamp((turm ? 2.8 : 3.2) / bw, 0.6, 1.15), hip: turm ? 0.5 : 0, winr: 0, ohne: (s, i) => s % 2 === 1 && i > 0, ends: [1, 1] });
    top = Math.max(top, HD.ridge);
    // Licht und Hanfzöpfe unter dem Dach
    for (let i = 1, k = Math.max(2, Math.round(l / 5)); i < k; i++) {
      const p = HF.p(-l / 2 + (i * l) / k, hh - 0.75, 0);
      g.box({ p: (x, y, z) => [p[0] + x, p[1] + y, p[2] + z], x: p[0], y: p[1], z: p[2] }, 0, 0, 0, 0.17, 0.22, 0.17, Q.SCHEIN, Q.K.glow);
      g.tube([p[0], p[1] + 0.2, p[2]], [p[0], p[1] + 0.75, p[2]], 0.015, IRON, 3);
      g.out.lamps.push([p[0], p[2], 4.5, p[1]]);
    }
    if (!g.lo) for (let x = -l / 2 + 0.7; x < l / 2 - 0.4; x += r.r(0.55, 1.5)) docke(g, HF.p(x, hh - 0.22, (r.is(0.5) ? 1 : -1) * (bw / 2 - 0.28)), r, r.r(0.6, 0.95));
    // Rückwand halbhoch aus Brettern
    const hs2 = quer ? 2 : bz > 0 ? 0 : 2,
      wm = Q.rectSides(HF, l / 2, bw / 2 - 0.2, 0)[hs2];
    T.wand(g, wm, l, 0.05, R(7).is(0.5) ? hh - 0.2 : 1.15, 'holz', [], st, R(12));
    if (!g.lo) for (let i = 0; i < l / 2.4; i++) ring(g, { at: (u, v, o) => wm.at(wm.L - u, v, -0.15 - o) }, r.r(0.4, l - 0.4), 1.12, r, r.r(0.18, 0.28));
  } else if (!g.lo) {
    // Pfosten mit Laternen und Wimpeln entlang der Bahn
    for (let i = 0, k = Math.max(1, Math.round(A / 7)); i < k; i++) Q.phase(() => Q.standlampe(g, E.sub(lerp(xe, x0, (i + 0.5) / k), 0.03, bz + (quer ? -1 : bz > 0 ? 1 : -1) * (bw / 2 - 0.1), Math.PI / 2), hv, 2.3), 2)(g);
  }
  bahn(O, BF, x0, xe, Math.min(bw * 0.42, 1.5), r, { kappe: form === 'offen' });
  // Hof: Trommeln, Taurollen, Hanfballen, Trockengestell
  Q.phase(() => {
    const gestell = (f, r) => {
      holz(g, () => {
        for (const x of [-1.1, 1.1]) for (const z of [-1, 1]) bar(g, f.p(x, 0, z * 0.4), f.p(x, 1.75, 0), 0.08, vary(r, st.tc, 0.1));
        bar(g, f.p(-1.25, 1.72, 0), f.p(1.25, 1.72, 0), 0.08, vary(r, st.tc, 0.1));
      });
      for (let i = 0; i < 7; i++) docke(g, f.p(-0.95 + i * 0.32, 1.7, 0), r, r.r(0.9, 1.25));
    };
    const ballen = (f, r) => {
      for (const [x, y, z] of r.is(0.5) ? [[-0.32, 0, 0], [0.33, 0, 0.05], [0, 0.42, 0]] : [[0, 0, 0]]) {
        klotz(g, f, x, y, z, 0.62, 0.42, 0.46, vary(r, hex(0xcdb87c), 0.1));
        for (const k of [-0.15, 0.15]) klotz(g, f, x + k, y - 0.005, z, 0.035, 0.435, 0.475, hex(0x7a5a38));
      }
    };
    const liste = [
      [0.7, (f, r) => trommel(g, f, r)],
      [0.35, (f, r) => { for (let i = 0; i < 1 + r.i(3); i++) rolle(g, f.sub(0, i * 0.15, 0), r, 0.32 - i * 0.02); }],
      [0.68, ballen],
      [0.35, (f, r) => rolle(g, f, r, 0.3)],
      [0.36, (f, r) => { g.cyl(f, 0, 0, 0, 0.3, 0.33, 0.5, 10, PAL.wood[0], 0, false); g.cyl(f, 0, 0.42, 0, 0.3, 0.3, 0.03, 10, hex(0x241c18)); g.tube(f.p(0.05, 0.3, 0), f.p(0.3, 0.95, 0.1), 0.02, PAL.wood[2], 4); }],
      [0.6, (f, r) => trommel(g, f, r, 0.75)],
    ];
    const frei = Math.max(0, L * D - A * bw);
    if (frei > 12 && !g.lo) for (let i = 0; i < clamp(frei / 45, 1, 4); i++) {
      const s = pl.such(hv, 1.3, 0.55);
      if (s) gestell(F.sub(s[0], 0.05, s[1]), hv);
    }
    Q.fuelle(O, pl, hv, Q.misch(liste, hv), clamp(Math.round(frei / 5), 2, 24));
  }, 2)(g);
  Q.hofstufen(O, quer ? kx : clamp(-kz, -L / 2 + 0.9, L / 2 - 0.9), 1.5, R(51));
  void stein; void stoneC; void wallMap;
  g.out.top = O.y0 + top;
  return g;
}
