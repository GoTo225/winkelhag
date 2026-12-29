// Speicher der Hansezeit: Giebel zum Wasser, Ladeluken übereinander, Winde im Giebel. Jedes Haus würfelt seinen Schmuck,
// alles Wichtige lässt sich festlegen: h Stockwerke, mat Wände, gi Giebel, wc Ziegelfarbe, kb Winde, er Erker, tu Türmchen, wt Wassertor
import { WL } from './shade.js';
import { rng, vary, lerp, clamp, TAU, mixc, hex, hyp } from './util.js';
import { wallMap, phase } from './geo.js';
import * as H from './harbor-parts.js';
const { P, PAL, IRON, GOLD, mini, G, Frame, K, M, bar, ROPE, holz, steinig } = H;
export const ZIEGEL = [hex(0x9c4a38), hex(0x7c3a34), hex(0x6e4350), hex(0xb0653f), hex(0xb98a50), hex(0x86503c), hex(0xa85a48)],
  KUPFER = hex(0x5f9a86),
  EG = 2.75, // Höhe des Erdgeschosses
  OG = 2.3; // Höhe der Böden darüber
const GLASUR = [hex(0x26302c), hex(0x3d5a3e), hex(0x4a3020), hex(0xb08a3c), hex(0x2f4456)],
  MOOS = [hex(0x5e6650), hex(0x4f5b42), hex(0x666a55)],
  DUNKEL = hex(0x17120f);
export const traufe = (it) => EG + OG * (Math.max(1, it.h) - 1);
// Aussehen eines Speichers. Nur aus ihm selbst, damit Nachbarn nichts verschieben
export function gesicht(it) {
  const R = (...a) => rng(it.seed, 58, ...a),
    mat = it.mat || 'ziegel',
    bc = it.wc ? ZIEGEL[(it.wc - 1) % ZIEGEL.length] : R(1).p(ZIEGEL),
    sc = PAL.stone[R(2).i(5)],
    n = Math.max(1, it.h);
  return {
    R,
    saat: [it.seed, 58],
    mat,
    n,
    bc,
    sc,
    lt: mixc(sc, PAL.plaster[3], 0.35),
    gl: R(3).p(GLASUR), // glasierte Ziegel
    tc: PAL.timber[R(4).i(5)],
    pt: R(5).p(PAL.paint),
    gi: it.gi || (mat === 'holz' ? 'holz' : R(6).p(['treppe', 'treppe', 'welle', 'spitz', 'treppe', 'welle', 'fach'])),
    fw: mat === 'fach' ? Math.max(1, n - 1 - R(7).i(2)) : mat === 'ziegel' && n > 3 && R(7).is(0.22) ? n - 1 : 99, // ab diesem Boden Fachwerk
    kb: it.kb ?? 1,
    er: it.er ?? (n > 2 && R(8).is(0.26) ? 1 : 0),
    tu: it.tu ?? (n > 2 && R(9).is(0.16) ? 1 : 0),
    wt: it.wt ?? (R(10).is(0.4) ? 1 : 0),
    pu: it.w > 6.4 || (it.w > 5.6 && R(11).is(0.5)) ? 2 : 1, // Fensterachsen je Seite
    band: R(12).i(4),
    blend: R(13).i(4), // 0 glatt, 1 Lisenen mit Bögen, 2 helle Blenden, 3 nur im Giebel
    rk: it.roof || R(14).p(['ziegel', 'ziegel', 'ziegel', 'schiefer', 'schindel']),
    p: R(15).r(1.2, 1.55),
    lu: R(16).p([PAL.paint[0], PAL.paint[1], PAL.wood[1], PAL.paint[5], PAL.wood[0]]),
    gew: R(17).i(3), // Gewände: Sandstein, glasiert, eigener Ziegel
    anker: R(18).i(4),
    hl: n > 1 && R(48).is(0.55) ? 1 : 0, // auch zur Gasse hin Luken und eine Winde
    jahr: 1380 + R(19).i(210),
  };
}
// Ziffern und Buchstaben aus Eisen als Maueranker. Striche in einem Feld von 1 auf 1.6
const STRICH = {
  0: [[0, 0.3, 0, 1.3], [0, 1.3, 0.5, 1.6], [0.5, 1.6, 1, 1.3], [1, 1.3, 1, 0.3], [1, 0.3, 0.5, 0], [0.5, 0, 0, 0.3]],
  1: [[0.5, 0, 0.5, 1.6], [0.15, 1.25, 0.5, 1.6]],
  2: [[0, 1.3, 0.5, 1.6], [0.5, 1.6, 1, 1.2], [1, 1.2, 0, 0], [0, 0, 1, 0]],
  3: [[0, 1.6, 1, 1.6], [1, 1.6, 0.45, 0.95], [0.45, 0.95, 1, 0.45], [1, 0.45, 0.45, 0], [0.45, 0, 0, 0.2]],
  4: [[0.75, 0, 0.75, 1.6], [0.75, 1.6, 0, 0.5], [0, 0.5, 1, 0.5]],
  5: [[1, 1.6, 0.1, 1.6], [0.1, 1.6, 0.1, 0.95], [0.1, 0.95, 0.75, 0.95], [0.75, 0.95, 1, 0.5], [1, 0.5, 0.5, 0], [0.5, 0, 0, 0.15]],
  6: [[0.85, 1.6, 0.1, 0.7], [0.1, 0.7, 0.1, 0.3], [0.1, 0.3, 0.5, 0], [0.5, 0, 1, 0.35], [1, 0.35, 0.6, 0.8], [0.6, 0.8, 0.1, 0.6]],
  7: [[0, 1.6, 1, 1.6], [1, 1.6, 0.35, 0]],
  8: [[0.5, 0.85, 0.05, 1.25], [0.05, 1.25, 0.5, 1.6], [0.5, 1.6, 0.95, 1.25], [0.95, 1.25, 0.5, 0.85], [0.5, 0.85, 0, 0.4], [0, 0.4, 0.5, 0], [0.5, 0, 1, 0.4], [1, 0.4, 0.5, 0.85]],
  9: [[0.15, 0, 0.9, 0.9], [0.9, 0.9, 0.9, 1.3], [0.9, 1.3, 0.5, 1.6], [0.5, 1.6, 0, 1.25], [0, 1.25, 0.4, 0.8], [0.4, 0.8, 0.9, 1]],
  S: [[1, 1.35, 0.5, 1.6], [0.5, 1.6, 0, 1.25], [0, 1.25, 1, 0.4], [1, 0.4, 0.5, 0], [0.5, 0, 0, 0.25]],
  X: [[0, 0, 1, 1.6], [0, 1.6, 1, 0]],
  Y: [[0.5, 0, 0.5, 0.8], [0.5, 0.8, 0, 1.6], [0.5, 0.8, 1, 1.6]],
  I: [[0.5, 0, 0.5, 1.6], [0.2, 0.8, 0.8, 0.8]],
};
const anker = (g, m, u, v, z, k = 0.3, o = 0.05) => {
  for (const [a, b, c, d] of STRICH[z] || []) g.beam(m, u + (a - 0.5) * k, v + b * k, u + (c - 0.5) * k, v + d * k, 0.05, o - 0.03, o + 0.035, IRON);
};
// Fries aus Ziegeln: 0 Zahnschnitt, 1 glasierter Wechsel, 2 Sandstein, 3 Deutsches Band (über Eck gestellt)
function fries(g, m, u0, u1, v, X, r, o = 0) {
  const L = u1 - u0;
  if (L < 0.3) return;
  if (X.band === 2) {
    for (let a = u0; a < u1 - 0.05; ) {
      let b = a + r.r(0.6, 1);
      if (u1 - b < 0.35) b = u1;
      g.brick(m, a + 0.006, b - 0.006, v, v + 0.2, -0.05, o + 0.09, P.stoneC(r, X.lt, 0.5));
      a = b;
    }
    return;
  }
  const n = Math.max(2, Math.round(L / (X.band === 1 ? 0.3 : 0.24))),
    b = L / n;
  steinig(g, () => {
    g.hx(m, u0, u1, v + 0.17, v + 0.25, -0.05, o + 0.1, vary(r, X.bc, 0.1));
    if (X.band !== 1) g.hx(m, u0, u1, v - 0.06, v, -0.05, o + 0.06, vary(r, X.bc, 0.1));
    for (let i = 0; i < n; i++) {
      const a = u0 + i * b;
      if (X.band === 1) g.hx(m, a + 0.012, a + b - 0.012, v, v + 0.16, -0.05, o + 0.045, vary(r, i % 2 ? X.gl : X.lt, 0.12));
      else if (X.band === 0) i % 2 && g.hx(m, a, a + b, v, v + 0.17, -0.05, o + 0.09, vary(r, X.bc, 0.12));
      else {
        const q = (x, o1) => m.at(a + x * b, v + 0.005, o1),
          t = (x, o1) => m.at(a + x * b, v + 0.165, o1),
          c = vary(r, X.bc, 0.14);
        g.quad(q(0, o), q(0.5, o + 0.1), t(0.5, o + 0.1), t(0, o), c);
        g.quad(q(0.5, o + 0.1), q(1, o), t(1, o), t(0.5, o + 0.1), c.map((x) => x * 0.72));
      }
    }
  });
}
// Ladeluke mit zwei Flügeln, bei offen stehen sie auf und man sieht in den Boden hinein
function luke(g, m, u, v, b, h, X, r, offen) {
  const w = 0.1,
    tc = X.tc;
  if (offen) {
    g.quad(m.at(u - b, v, 0.02), m.at(u + b, v, 0.02), m.at(u + b, v + h, 0.02), m.at(u - b, v + h, 0.02), DUNKEL, K.glow, null, r() * 0.98);
    // drinnen Säcke im Halbdunkel
    const n = r.i(5);
    for (let i = 0; i < n; i++) {
      const w = r.r(0.13, 0.22),
        c = m.at(u + r.r(-0.75, 0.75) * b, v + w * 0.8 + (i > 2 ? 0.26 : 0), 0.05);
      g.sphere(c, w, w * r.r(0.75, 1.1), 0.1, vary(r, r.p([hex(0x8f7a58), hex(0x9c8660), hex(0x7a5f42)]), 0.18), 0, 6, 4);
    }
  }
  holz(g, () => {
    for (const e of [-1, 1]) {
      const c = vary(r, X.lu, 0.12);
      if (offen) {
        // Flügel nach außen geklappt
        const a = r.r(1.75, 2.5),
          q = { at: (x, y, z) => m.at(u + e * (b - x * Math.cos(a) + z * Math.sin(a)), y, 0.05 + x * Math.sin(a) + z * Math.cos(a)) };
        g.hx(q, 0, b, v, v + h, 0, 0.05, c);
        for (const y of [0.25, h - 0.3]) g.hx(q, 0.04, b - 0.05, v + y, v + y + 0.09, -0.03, 0.08, c.map((k) => k * 0.7));
      } else {
        g.hx(m, u + (e > 0 ? 0.008 : -b), u + (e > 0 ? b : -0.008), v, v + h, -0.08, 0.05, c);
        for (const y of [0.25, h - 0.3]) g.hx(m, u + (e > 0 ? 0.04 : -b + 0.02), u + (e > 0 ? b - 0.02 : -0.04), v + y, v + y + 0.08, 0.04, 0.075, IRON);
      }
      g.hx(m, u + e * (b + w / 2) - w / 2, u + e * (b + w / 2) + w / 2, v, v + h, -0.1, 0.11, vary(r, tc, 0.1));
    }
    g.hx(m, u - b - 0.2, u + b + 0.2, v + h, v + h + 0.16, -0.1, 0.14, vary(r, tc, 0.1));
    g.hx(m, u - b - 0.2, u + b + 0.2, v - 0.14, v, -0.1, 0.3, vary(r, tc, 0.1));
  });
}
// Fachwerkfront, Gefache aus Ziegeln oder hell verputzt
function fachwand(g, m, L, v0, v1, op, X, r, q) {
  P.plaster(g, m, L, v0, v1, op, mixc(X.bc, PAL.plaster[0], X.hell), q, 0.9, 0.22, X.sc, 0, X.hell > 0.5 ? M.putz : M.verband);
  const hh = v1 - v0,
    c = () => vary(r, X.tc, 0.13),
    us = [0.09, L - 0.09];
  for (const o of op) us.push(o.u - o.w / 2 - 0.1, o.u + o.w / 2 + 0.1);
  us.sort((a, b) => a - b);
  holz(g, () => {
    g.hx(m, 0, L, v0, v0 + 0.19, -0.05, 0.08, c());
    g.hx(m, 0, L, v1 - 0.17, v1, -0.05, 0.08, c());
    us.forEach((u, i) => {
      if (i && u - us[i - 1] < 0.17) return;
      g.hx(m, u - 0.085, u + 0.085, v0 + 0.19, v1 - 0.17, -0.05, 0.06, c());
      const n = us[i + 1];
      if (n === undefined) return;
      const o = op.find((o) => o.u > u && o.u < n);
      if (o) {
        // Riegel über und unter der Öffnung
        for (const v of [o.v - 0.08, o.v + o.h + 0.08]) if (v > v0 + 0.3 && v < v1 - 0.25) g.hx(m, u, n, v - 0.07, v + 0.07, -0.05, 0.055, c());
        return;
      }
      if (n - u < 0.5) return;
      g.hx(m, u, n, v0 + hh * 0.52 - 0.07, v0 + hh * 0.52 + 0.07, -0.05, 0.05, c());
      if (n - u > 0.7) {
        g.beam(m, u + 0.08, v0 + 0.2, n - 0.08, v0 + hh * 0.48, 0.13, -0.04, 0.045, c());
        if (r.is(0.5)) g.beam(m, u + 0.08, v0 + hh * 0.48, n - 0.08, v0 + 0.2, 0.13, -0.04, 0.05, c());
      }
    });
  });
}
// Umriss des Giebels von unten nach oben: [Fuß, Kopf, halbe Breite unten, oben]. Er steht überall etwas über dem Dach
function umriss(X, W2, Hd) {
  const dach = (v) => W2 * (1 - v / Hd),
    l = [];
  if (X.gi === 'treppe') {
    const n = clamp(Math.round(W2 * 1.55), 3, 6);
    for (let i = 0, v = 0; i < n; i++) {
      const last = i === n - 1,
        b = Math.max(W2 * (1 - i / n) + 0.16, last ? 0.5 : 0),
        bn = W2 * (1 - (i + 1) / n) + 0.16,
        t = last ? Hd + 0.75 : Hd * (1 - bn / W2) + 0.62;
      l.push([v, t, b, b]);
      v = t;
    }
  } else if (X.gi === 'welle') {
    const n = 22,
      f = (t) => dach(t * Hd) + 0.2 + 0.34 * Math.abs(Math.sin(t * Math.PI * 2.5)) * (1 - t * 0.4),
      b = f(1),
      k = 5,
      kr = (i) => b * Math.sqrt(Math.max(0.02, 1 - (i / k) ** 2));
    for (let i = 0; i < n; i++) l.push([(Hd * i) / n, (Hd * (i + 1)) / n, f(i / n), f((i + 1) / n)]);
    for (let i = 0; i < k; i++) l.push([Hd + (b * i) / k, Hd + (b * (i + 1)) / k, kr(i), kr(i + 1)]);
  } else for (let i = 0; i < 7; i++) l.push([(Hd * i) / 7, (Hd * (i + 1)) / 7, dach((Hd * i) / 7) + 0.2, dach((Hd * (i + 1)) / 7) + 0.2]);
  return l;
}
// Gemauerter Giebel mit Blenden und Abdeckung. m: Wand, u0: Mitte, y: Traufhöhe
function giebel(g, m, u0, y, W2, Hd, X, vorn, frei) { // vorn 0: Rückseite, etwas schlichter
  const r = X.R(30, vorn),
    U = umriss(X, W2, Hd),
    mk = g.mk,
    halb = (v) => {
      const s = U.find((q) => v <= q[1]) || U.at(-1);
      return lerp(s[2], s[3], clamp((v - s[0]) / (s[1] - s[0])));
    };
  g.mk = X.mat === 'stein' ? M.bruch : M.verband;
  g.same = 1;
  for (const [a, b, p, q] of U) for (const k of [-1, 1]) g.hq(m, u0 + (k > 0 ? 0 : -p), u0 + (k > 0 ? p : 0), u0 + (k > 0 ? 0 : -q), u0 + (k > 0 ? q : 0), y + a, y + b, -0.34, 0, X.mat === 'stein' ? X.sc : X.bc);
  g.same = 0;
  g.mk = mk;
  // Abdeckung
  const dk = X.gew === 1 ? X.gl : X.lt;
  U.forEach(([a, b, p, q], i) => {
    const nx = U[i + 1];
    if (X.gi === 'treppe') {
      const auf = (u, v) => g.brick(m, u, v, y + b, y + b + 0.13, -0.42, 0.1, P.stoneC(r, dk, 0.5));
      if (!nx) auf(u0 - p - 0.07, u0 + p + 0.07);
      else {
        auf(u0 + nx[2] - 0.02, u0 + p + 0.07);
        auf(u0 - p - 0.07, u0 - nx[2] + 0.02);
      }
      return;
    }
    steinig(g, () => {
      for (const k of [-1, 1]) {
        const t = 0.1,
          A = (o) => m.at(u0 + k * p, y + a, o),
          B = (o) => m.at(u0 + k * q, y + b, o),
          A2 = (o) => m.at(u0 + k * (p + t), y + a + t * 0.6, o),
          B2 = (o) => m.at(u0 + k * (q + t), y + b + t * 0.6, o);
        g.hex8([A(-0.42), B(-0.42), B2(-0.42), A2(-0.42), A(0.1), B(0.1), B2(0.1), A2(0.1)], P.stoneC(r, dk, 0.4));
      }
    });
  });
  if (X.gi === 'spitz')
    // Fialen an den Ecken und auf der Spitze
    for (const [u, v, s] of [[u0 - W2 - 0.05, 0, 1], [u0 + W2 + 0.05, 0, 1], [u0 - W2 * 0.5, Hd * 0.5, 0.85], [u0 + W2 * 0.5, Hd * 0.5, 0.85], [u0, Hd, 1.05]]) {
      const c = m.at(u, y + v - 0.35, -0.16),
        d = m.at(u, y + v, 1),
        f = new Frame(c[0], c[1], c[2], Math.atan2(d[0] - c[0], d[2] - c[2]));
      steinig(g, () => {
        g.box(f, 0, 0, 0, 0.42 * s, 1.15 * s, 0.42 * s, vary(r, X.bc, 0.1));
        g.box(f, 0, 1.12 * s, 0, 0.52 * s, 0.1, 0.52 * s, vary(r, dk, 0.1));
      });
      g.cyl(f, 0, 1.2 * s, 0, 0.27 * s, 0.02, 0.62 * s, 4, r.is(0.5) ? KUPFER : X.gl);
    }
  if (vorn ? !X.blend && X.gi === 'treppe' : !X.hl && X.blend !== 2) return;
  // Blenden: hohe schmale Nischen mit Bogen, oft hell verputzt
  const hell = X.blend === 2 || (X.blend === 3 && r.is(0.6)),
    bl = hell ? PAL.plaster[r.i(4)] : X.bc.map((x) => x * 0.8),
    rahmen = X.gew === 1 ? X.gl : X.bc,
    st = clamp(W2 / 3.1, 0.62, 0.95),
    w = st * 0.6;
  for (const k of [-1, 1])
    for (let i = 1; i < 9; i++) {
      const u = u0 + k * (0.62 + st * i - st * 0.25),
        x = Math.abs(u - u0) + st * 0.36;
      if (x > W2 - 0.1) break;
      let t = 0.4;
      while (t < Hd && halb(t + 0.1) > x + 0.12) t += 0.1;
      t -= 0.22;
      if (t < 0.95) break;
      const o = { u, v: y + 0.28, w, h: t - 0.28 };
      if (!frei(o)) continue;
      const s = o.v + o.h - w / 2,
        qk = g.qk;
      g.bild(m, u - w / 2, u + w / 2, o.v, s, 0.012, hell ? M.putz : M.verband + 1 + (X.anker % 3), bl);
      g.qk = hell ? M.putz : 0;
      for (let j = 0; j < 4; j++) {
        const [h0, h1] = [(j / 4) * (w / 2), ((j + 1) / 4) * (w / 2)],
          b0 = Math.sqrt((w / 2) ** 2 - h0 ** 2),
          b1 = Math.sqrt(Math.max(0, (w / 2) ** 2 - h1 ** 2));
        g.quad(m.at(u - b0, s + h0, 0.012), m.at(u + b0, s + h0, 0.012), m.at(u + b1, s + h1, 0.012), m.at(u - b1, s + h1, 0.012), bl, 0, null, g.house());
      }
      g.qk = qk;
      steinig(g, () => {
        for (const e of [-1, 1]) g.hx(m, u + e * (w / 2 + 0.05) - 0.055, u + e * (w / 2 + 0.05) + 0.055, o.v, s, -0.03, 0.085, vary(r, rahmen, 0.12));
        g.arc(m, u, s, w / 2, w / 2 + 0.12, 0, Math.PI, 6, -0.03, 0.09, () => vary(r, rahmen, 0.14));
        g.hx(m, u - w / 2 - 0.12, u + w / 2 + 0.12, o.v - 0.09, o.v, -0.03, 0.12, vary(r, dk, 0.1));
      });
    }
}
// Winde im Giebel: Balken mit Haube, Rad, Seil. Die Last fährt als eigenes Teil auf und ab
function winde(g, f, X, zo, v, it, ctx, unten, stopp, dachC) {
  const r = X.R(40),
    ov = 1.55,
    p = (x, y, z) => f.p(x, y, zo + z),
    tc = X.tc;
  holz(g, () => {
    bar(g, p(0, v, -1), p(0, v, ov), 0.2, 0.25, tc);
    bar(g, p(0, v - 0.85, 0.02), p(0, v - 0.1, ov * 0.72), 0.12, 0.14, tc);
    bar(g, p(-0.56, v + 0.2, ov - 0.2), p(0.56, v + 0.2, ov - 0.2), 0.1, 0.12, tc);
    for (const x of [-0.52, 0.52]) {
      bar(g, p(x, v + 0.32, 0), p(x, v + 0.32, ov - 0.1), 0.1, 0.12, tc);
      bar(g, p(x, v - 0.5, 0.02), p(x, v + 0.28, ov * 0.62), 0.09, 0.1, tc);
    }
  });
  const kup = r.is(0.35);
  P.gableRoof(g, f.sub(0, 0, zo + ov / 2 - 0.02, -Math.PI / 2), { L: ov + 0.3, D: 0.56, y: v + 0.36, p: 1.05, ov: 0.22, ox: 0.1, kind: kup ? 'schiefer' : X.rk, col: kup ? KUPFER : dachC, mat: 'holz', pc: PAL.wood[1], tc, seed: it.seed + 1, winr: 0 });
  g.arc({ at: (a, b, d) => p(d, v - 0.24 + b, ov - 0.16 + a) }, 0, 0, 0.03, 0.17, 0, TAU, 10, -0.05, 0.05, IRON);
  const top = p(0, v - 0.38, ov - 0.02),
    art = WAREN[r.i(3)],
    y0 = f.y + unten,
    hoch = stopp.map((s) => f.y + s);
  if (ctx.pic || it.kb === 2 || r.is(0.35)) {
    // steht still, hängt irgendwo dazwischen
    const F = new Frame(top[0], lerp(y0, hoch[0], ctx.pic ? 0.55 : r.r(0.15, 0.9)), top[2], f.r);
    haengt(g, F, art, r);
    g.tube(top, F.p(0, 1, 0), 0.02, ROPE, 4);
    return;
  }
  faehrt(g, r, art, top, y0, hoch, f.r, it.seed, X.saat && ['winde', X.saat, top, y0, hoch, f.r, it.seed]);
}
const WAREN = [mini.crate, mini.sack, mini.barrel];
// Last am Haken, liefert die Zahl der Ecken des Hakens allein
function haengt(g, F, art, r) {
  const n = g.out.obst?.length;
  g.box(F, 0, 0.98, 0, 0.09, 0.14, 0.09, IRON); // zuerst der Haken, siehe setDrawRange
  const haken = g.n * 6;
  art(g, F, r);
  if (art === mini.sack) art(g, F.sub(0.22, 0.02, 0.1, 1), r);
  if (n !== undefined) g.out.obst.length = n;
  for (const x of [-0.24, 0.24]) g.tube(F.p(x, 0.05, x * 0.6), F.p(0, 1, 0), 0.014, ROPE, 3);
  return haken;
}
// Wurde das Haus im Nebenfaden gebaut, entstehen Last und Seil hier noch einmal. Gewürfelt wird genauso oft wie in winde
H.NEU.winde = (g, saat, top, y0, hoch, dreh, seed) => {
  const r = rng(...saat, 40);
  r.is(0.35);
  const art = WAREN[r.i(3)];
  r.is(0.35);
  faehrt(g, r, art, top, y0, hoch, dreh, seed);
};
function faehrt(g, r, art, top, y0, hoch, dreh, seed, von) {
  const L = new G(seed + 2),
    S = new G(3),
    ph = r() * 40,
    T = r.r(20, 34),
    e = (x) => x * x * (3 - 2 * x),
    // unten warten, hinauf zu einer Luke, dort hängen, wieder hinab
    lage = (t) => {
      const u = ((t + ph) / T) % 1,
        k = Math.floor((t + ph) / T) % hoch.length,
        q = u < 0.18 ? 0 : u < 0.46 ? e((u - 0.18) / 0.28) : u < 0.62 ? 1 : u < 0.9 ? e(1 - (u - 0.62) / 0.28) : 0;
      return lerp(y0, hoch[k], q);
    },
    // Ware nur auf einem Weg: hinauf und durch die Luke hinein, jede dritte Fahrt von oben herab. Liefert, wie weit sie zur Luke schwingt, oder -1 ohne Ware
    ware = (t) => {
      const w = (t + ph) / T,
        u = w % 1,
        ab = Math.floor(w) % 3 === 2;
      return ab ? (u > 0.52 && u < 0.97 ? 1 - e(clamp((u - 0.54) / 0.08)) : -1) : u > 0.09 && u < 0.56 ? e(clamp((u - 0.46) / 0.09)) : -1;
    };
  const haken = haengt(L, new Frame(), art, r),
    [fs, fc] = [Math.sin(dreh), Math.cos(dreh)];
  S.tube([0, -1, 0], [0, 0, 0], 0.02, ROPE, 4);
  g.out.anim.push(
    {
      k: 'teil',
      g: L,
      p: [top[0], lage(0), top[2]],
      r: dreh,
      von,
      f: (me, t, dt, v) => {
        const s = ware(t),
          z = Math.max(0, s) * 1.15; // zur Hauswand hin
        me.position.set(top[0] + v.x + 0.03 * Math.sin(t * 1.3 + ph) - fs * z, lage(t) + v.y, top[2] + v.z - fc * z);
        me.rotation.y = dreh + 0.35 * Math.sin(t * 0.5 + ph) * (1 - Math.max(0, s));
        me.geometry.setDrawRange(0, s < 0 ? haken : Infinity);
      },
    },
    {
      k: 'teil',
      g: S,
      p: top,
      r: 0,
      von,
      f: (me, t, dt, v) => {
        me.castShadow = false;
        const z = Math.max(0, ware(t)) * 1.15,
          h = top[1] - lage(t) - 1;
        me.position.set(top[0] + v.x, top[1] + v.y, top[2] + v.z);
        me.rotation.set(Math.atan2(z, Math.max(0.05, h)), dreh, 0);
        me.scale.y = Math.max(0.05, hyp(h, z));
      },
    },
  );
}
// Erker über ein oder zwei Böden mit Kupferdach
function erker(g, m, X, r, n) {
  const [u, v0] = X.erker,
    h = n > 3 && r.is(0.6) ? OG * 2 - 0.2 : OG - 0.15,
    b = 0.72,
    t = 0.72,
    v = v0 + 0.12,
    hell = r.is(0.5),
    mk = g.mk,
    F = [
      { L: b * 2, at: (a, y, o) => m.at(u - b + a, y, t + o) },
      { L: t, at: (a, y, o) => m.at(u + b + o, y, t - a) },
      { L: t, at: (a, y, o) => m.at(u - b - o, y, a) },
    ];
  steinig(g, () => {
    for (let i = 0; i < 3; i++) g.hx(m, u - b * (0.45 + i * 0.22), u + b * (0.45 + i * 0.22), v - 0.5 + i * 0.17, v - 0.33 + i * 0.17, -0.05, t * (0.35 + i * 0.3), vary(r, X.lt, 0.08));
  });
  for (const q of F) {
    g.mk = hell ? M.putz : M.verband;
    g.same = 1;
    g.hx(q, 0, q.L, v, v + h, -0.15, 0, hell ? PAL.plaster[3] : X.bc);
    g.same = 0;
    g.mk = M.wood;
    for (const a of [0.05, q.L - 0.05]) g.hx(q, a - 0.06, a + 0.06, v, v + h, -0.02, 0.05, vary(r, X.tc, 0.1));
    for (const y of [v, v + h - 0.12]) g.hx(q, -0.04, q.L + 0.04, y, y + 0.12, -0.02, 0.07, vary(r, X.tc, 0.1));
    g.mk = mk;
  }
  phase((g) => {
    for (const q of F) for (let y = v + 0.5; y < v + h - 0.8; y += OG) P.win(g, q, q.L / 2, y, q.L > 1 ? 1 : 0.4, 1.05, r, { kind: 'rect', frame: X.tc, cols: q.L > 1 ? 3 : 1 });
  }, 1)(g);
  const e = 0.14,
    y = v + h;
  g.mk = M.tile;
  g.hex8([m.at(u - b - e, y, t + e), m.at(u + b + e, y, t + e), m.at(u + b + e, y, 0), m.at(u - b - e, y, 0), m.at(u - 0.3, y + 0.75, 0.12), m.at(u + 0.3, y + 0.75, 0.12), m.at(u + 0.3, y + 0.75, 0), m.at(u - 0.3, y + 0.75, 0)], vary(r, KUPFER, 0.1));
  g.mk = mk;
}
// Ecktürmchen mit Kupferhaube, hängt an der Fassade
function turm(g, F, X, gf, r) {
  const m = P.polyMap(F, 0.62, 0.62, 2.7, 0, 8);
  for (let i = 0; i < 4; i++) g.cyl(F, 0, -0.95 + i * 0.24, 0, 0.12 + i * 0.13, 0.25 + i * 0.13, 0.24, 8, vary(r, i % 2 ? X.lt : X.bc, 0.08));
  const mk = g.mk;
  g.mk = M.verband;
  g.same = 1;
  for (let i = 0; i < 8; i++) for (let v = 0; v < 2.6; v += 0.65) g.hx(m, (i * m.L) / 8, ((i + 1) * m.L) / 8, v, v + 0.65, -0.2, 0, X.bc);
  g.same = 0;
  g.mk = mk;
  phase((g) => {
    for (let i = 0; i < 8; i++) P.win(g, m, ((i + 0.5) * m.L) / 8, 1.3, 0.26, 0.75, r, { kind: 'rect', frame: gf, cols: 1 });
  }, 1)(g);
  g.cyl(F, 0, 2.55, 0, 0.72, 0.74, 0.14, 8, X.lt);
  P.coneRoof(g, F, 2.66, 0.84, r.r(1.7, 2.5), 'schiefer', KUPFER, r, { poly: 8 });
}
// Was am Wasser hängt: Tor für Kähne oder Podest mit Treppe, Ringe, Streichpfähle
function wasserseite(g, m, u0, W2, tief, y0, X, gf, r) {
  if (X.wt) {
    const s = 0.15;
    g.hx(m, u0 - 1.1, u0 + 1.1, -tief - 0.7, 1.3, -1.5, -1.4, DUNKEL);
    for (const e of [-1, 1]) g.hx(m, u0 + e * 1.05 - 0.06, u0 + e * 1.05 + 0.06, -tief - 0.7, 1.2, -1.45, -0.3, X.sc.map((x) => x * 0.35));
    g.hx(m, u0 - 1.1, u0 + 1.1, 1.15, 1.3, -1.45, -0.3, DUNKEL);
    steinig(g, () => g.arc(m, u0, s, 1, 1.26, 0, Math.PI, 9, -0.3, 0.14, () => P.stoneC(r, gf, 0.6)));
    for (const e of [-1, 1]) P.quoins(g, m, u0 + e, e, -tief - 0.6, s, gf, X.R(43, e), { o0: -0.3, o1: 0.13, w: [0.24, 0.4], over: 0 });
    // hochgezogenes Gitter
    for (let x = -0.8; x < 0.9; x += 0.32) g.hx(m, u0 + x - 0.025, u0 + x + 0.025, s + 0.35 - Math.abs(x) * 0.15, s + Math.sqrt(Math.max(0, 1 - x * x)) + 0.02, -0.2, -0.15, IRON);
    g.hx(m, u0 - 0.93, u0 + 0.93, s + 0.42, s + 0.47, -0.21, -0.14, IRON);
    P.lantern(g, m, u0 + 1.55, 0.7, r);
  } else {
    const b = 1.25,
      e = X.R(44).i(2) ? 1 : -1,
      wc = PAL.wood[X.anker],
      st = Math.ceil((tief + 0.2) / 0.24);
    holz(g, () => {
      for (let i = 0; i < 9; i++) g.hx(m, u0 - b + (i * 2 * b) / 9 + 0.01, u0 - b + ((i + 1) * 2 * b) / 9 - 0.01, -0.1, 0, 0, 1.05, vary(r, wc, 0.16));
      for (const u of [u0 - b + 0.12, u0 + b - 0.12]) {
        bar(g, m.at(u, -tief - 1.1, 0.95), m.at(u, 0.15, 0.95), 0.17, 0.17, vary(r, X.tc, 0.1));
        bar(g, m.at(u, -0.85, 0.05), m.at(u, -0.12, 0.85), 0.1, 0.11, X.tc);
      }
      for (let i = 0; i < st; i++) {
        const u = u0 + e * (b + 0.14 + i * 0.27);
        g.hx(m, u - 0.14, u + 0.14, -0.3 - i * 0.24, -0.23 - i * 0.24, 0.1, 0.8, vary(r, i > st - 3 ? mixc(wc, MOOS[1], 0.6) : wc, 0.12));
      }
      bar(g, m.at(u0 + e * b, -0.18, 0.78), m.at(u0 + e * (b + 0.14 + st * 0.27), -0.18 - st * 0.24, 0.78), 0.08, 0.16, X.tc);
    });
  }
  for (const e of [-1, 1]) {
    const p = m.at(u0 + e * (W2 - 0.2), 0, 0.27),
      a = u0 + e * (W2 * 0.62);
    holz(g, () => {
      g.cyl(new Frame(p[0], y0 - tief - 1.3, p[2]), 0, 0, 0, 0.16, 0.14, tief + 1.55, 7, vary(r, X.tc, 0.14));
      g.cyl(new Frame(p[0], WL - 0.3, p[2]), 0, 0, 0, 0.175, 0.17, 0.5, 7, mixc(X.tc, MOOS[0], 0.75), 0, false);
    });
    if (Math.abs(a - u0) > 1.35) {
      g.tube(m.at(a, -0.35, 0), m.at(a, -0.35, 0.12), 0.03, IRON, 4);
      g.arc({ at: (x, y, o) => m.at(a + x, -0.35 + y, 0.12 + o) }, 0, -0.13, 0.095, 0.13, 0, TAU, 8, -0.018, 0.018, IRON);
    }
  }
}
export function speicher(it, ctx) {
  const g = new G(it.seed),
    X = gesicht(it),
    { R, n } = X,
    W = it.w,
    D = it.d,
    f = new Frame(it.x, ctx.y0, it.z, it.rot || 0),
    r = R(21),
    te = traufe(it),
    tief = ctx.y0 - WL,
    wasser = (x, z) => !ctx.pic && ((p) => ctx.h(p[0], p[2]) < WL - 0.2)(f.p(x, 0, z)),
    W2 = W / 2,
    Hd = X.p * W2,
    u0 = W2,
    dachC = PAL[X.rk][it.rc ? (it.rc - 1) % 5 : R(20).i(5)],
    ziegelig = X.mat === 'ziegel' || X.mat === 'fach',
    lb = 0.62, // halbe Breite der Luken
    gf = X.gew === 0 || !ziegelig ? X.lt : X.gew === 1 ? mixc(X.gl, X.bc, 0.25) : X.bc.map((x) => x * 0.72),
    stopp = [],
    hinten = [];
  X.hell = X.mat === 'fach' && R(22).is(0.45) ? 0.86 : 0;
  g.fm = { rs: R(23).i(5), rp: R(24).is(0.3) ? 1 + R(24, 1).i(4) : 0, sd: it.seed };
  // Nachbarn Wand an Wand: so hoch bleibt die Seite weg
  const drin = (b, p) => {
      const c = Math.cos(b.rot || 0),
        s = Math.sin(b.rot || 0),
        dx = p[0] - b.x,
        dz = p[2] - b.z;
      return Math.abs(dx * c - dz * s) < b.w / 2 && Math.abs(dx * s + dz * c) < b.d / 2;
    },
    nah = (e) => {
      let h = 0;
      for (const b of ctx.bs || []) if (b.w && b.id !== it.id && [-0.3, 0, 0.3].every((k) => drin(b, f.p(e * (W2 + 0.35), 0, k * D)))) h = Math.max(h, b.t === 'speicher' ? traufe(b) : b.h * 2.5);
      return h;
    },
    wand = [
      { m: wallMap(f, -W2, D / 2, W2, D / 2, 0), L: W, s: 0, nass: it.nass ?? wasser(0, D / 2 + 1), hin: 0 },
      { m: wallMap(f, W2, D / 2, W2, -D / 2, 0), L: D, s: 1, nass: wasser(W2 + 1, 0), hin: nah(1) },
      { m: wallMap(f, W2, -D / 2, -W2, -D / 2, 0), L: W, s: 2, nass: wasser(0, -D / 2 - 1), hin: 0 },
      { m: wallMap(f, -W2, -D / 2, -W2, D / 2, 0), L: D, s: 3, nass: wasser(-W2 - 1, 0), hin: nah(-1) },
    ],
    nass = wand[0].nass;
  for (const { m, L, s, nass, hin } of wand) {
    if (hin >= te) continue;
    const vorn = s === 0,
      quer = s % 2,
      ax = vorn ? X.pu : quer ? Math.max(2, Math.round(L / 2.7)) : X.hl ? X.pu : Math.max(2, Math.round(L / 1.75)),
      sock = -Math.max(tief + 0.75, ctx.y0 - ctx.ymin + 0.35),
      tor = vorn && nass && X.wt ? [{ u: u0, v: -tief - 0.8, w: 2, h: tief + 1.95, arch: true, tor: 1 }] : [];
    // Sockel aus Quadern, am Wasser mit Algenrand
    if (!hin) {
      if (nass) {
        P.masonry(g, m, L, sock, -tief + 0.22, mixc(X.sc, MOOS[r.i(3)], 0.58), R(25, s), { t: 0.35, row: 0.36, len: 0.8, op: tor, seg: 0.9, tint: 0.4 });
        P.masonry(g, m, L, -tief + 0.22, 0.1, mixc(X.sc, MOOS[1], 0.12), R(26, s), { t: 0.35, row: 0.36, len: 0.8, op: tor, seg: 0.9 });
        const a = m.at(0, 0, 0),
          b = m.at(0, 0, 1);
        for (let u = 0.4; u < L; u += 0.75) if (r.is(0.55)) H.tang(g, m.at(u + r.r(-0.3, 0.3), -tief + r.r(-0.04, 0.12), 0.08), [b[0] - a[0], 0.2, b[2] - a[2]], r);
      } else P.stone(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.07) }, L, sock, 0.32, [], X.sc, R(25, s), { t: 0.4, row: 0.34, len: 0.62, seg: 0.9 });
    }
    // Stockwerke
    for (let k = 0; k < n; k++) {
      const v0 = k ? EG + OG * (k - 1) : 0.1,
        v1 = EG + OG * k;
      if (hin > v1 - 0.4) continue;
      const fw = k >= X.fw,
        holzig = X.mat === 'holz' && k > 0,
        aus = vorn && fw ? 0.12 * (k - X.fw + 1) : 0, // Fachwerk kragt vorn etwas aus
        M1 = aus ? { ...m, at: (u, v, o) => m.at(u, v, o + aus) } : m,
        q = R(27, s, k),
        op = k ? [] : [...tor],
        fe = [],
        ww = X.pu > 1 && !quer ? 0.5 : 0.62;
      if (vorn && !k && !tor.length) op.push({ u: u0, v: 0.03, w: 1.5, h: 2.15, arch: true, tuer: 1 });
      if ((vorn || (s === 2 && X.hl)) && k) op.push({ u: u0, v: v0 + 0.16, w: lb * 2 + 0.2, h: 1.62, luke: 1 });
      if (s === 2 && !k) op.push({ u: u0, v: 0.05, w: 1.15, h: 2.05, arch: true, tuer: 1 });
      if (vorn || (s === 2 && X.hl)) {
        for (const e of [-1, 1]) for (let i = 0; i < ax; i++) fe.push(u0 + e * lerp(lb + 0.35, W2 - 0.35, (i + 0.5) / ax));
        if (vorn && X.er && k === 1) {
          const e = r.i(2) ? 1 : -1;
          X.erker = [u0 + e * (lb + 0.3 + (W2 - lb - 0.3) / 2), v0, e];
        }
      } else for (let i = 0; i < ax; i++) fe.push((L * (i + 0.5)) / ax);
      for (const u of fe) {
        if (op.some((o) => Math.abs(o.u - u) < o.w / 2 + ww / 2 + 0.2)) continue;
        if (X.erker && vorn && k && k < 3 && (u - u0) * X.erker[2] > 0) continue;
        if (!vorn && q.is(quer ? 0.3 : 0.14)) continue;
        op.push({ u, v: k ? v0 + 0.55 : 1, w: ww, h: k ? (X.anker > 1 ? 1.12 : 0.95) : 1.05, arch: !fw && !holzig, fe: 1 });
      }
      if (fw) fachwand(g, M1, L, v0, v1, op, X, R(28, s, k), R(29, s, k));
      else if (holzig) P.boards(g, m, L, v0, v1, op, PAL.wood[R(31).i(4)], q);
      else P.mauer(g, m, L, v0, v1, op, X.sc, q, { st: X.mat === 'stein' ? R(32).i(3) : X.mat === 'holz' ? 0 : R(32).is(0.2) ? 4 : 3, bc: X.bc, seg: 0.9 });
      phase((g) => {
        for (const o of op) {
          if (o.fe) P.win(g, M1, o.u, o.v, o.w, o.h, q, fw || holzig ? { kind: 'rect', frame: X.tc, paint: q.is(0.6) ? X.pt : null, deep: 0.06, sf: X.anker } : { kind: 'arch', frame: gf, deep: 0.13, mull: 0, box: vorn && !nass && k === 1 && q.is(0.25) });
          else if (o.luke) {
            luke(g, M1, o.u, o.v, lb, 1.5, X, q, q.is(0.4));
            (vorn ? stopp : hinten).push(o.v - 0.05);
          } else if (o.tuer) {
            P.door(g, m, o.u, q, { w: o.w - 0.1, h: o.h, v: o.v, paint: X.lu, frame: X.tc, arch: true, stoneC: gf, step: !nass && !vorn });
            P.lantern(g, m, o.u + o.w / 2 + 0.42, 1.75, q);
          }
        }
        // Klappläden neben den Bögen
        if (!quer && !fw && !holzig) for (const o of op) if (o.fe && q.is(0.3)) for (const e of [-1, 1]) g.hx(m, o.u + e * (o.w / 2 + 0.29) - 0.15, o.u + e * (o.w / 2 + 0.29) + 0.15, o.v + 0.05, o.v + o.h - 0.12, 0.1, 0.14, vary(q, X.lu, 0.12));
      }, 1)(g);
      if (aus) holz(g, () => {
        for (let u = 0.15; u < L; u += 0.62) g.hx(m, u - 0.08, u + 0.08, v0 - 0.16, v0 + 0.02, -0.1, aus + 0.09, vary(q, X.tc, 0.12));
      });
      if (!k || fw || holzig) continue;
      if ((vorn || s === 2) && ziegelig) fries(g, m, 0.02, L - 0.02, v0 - 0.18, X, q);
      if (quer) continue;
      if (vorn && k === 1 && X.anker < 2) {
        // Jahreszahl, je zwei Ziffern links und rechts der Luke
        const z = String(X.jahr),
          a = lb + 0.5,
          b = Math.min(a + 0.62, W2 - 0.25);
        [-b, -a, a, b].forEach((x, i) => anker(g, m, u0 + x, v1 - 0.62, z[i], 0.26));
      } else for (const e of [-1, 1]) anker(g, m, u0 + e * (W2 - 0.28), v0 + 0.75, 'SXYI'[(X.anker + k) % 4], 0.34);
    }
    // Lisenen, oben durch Bögen verbunden
    if (vorn && X.blend === 1 && X.fw > n && X.mat === 'ziegel' && n > 1) {
      const us = [0.14, u0 - lb - 0.3, u0 + lb + 0.3, L - 0.14],
        c = () => vary(r, X.bc, 0.12);
      steinig(g, () => {
        for (const u of us) for (let v = 0.35; v < te - 0.3; v += 0.55) if (Math.abs(u - u0) > 1.25 || v > 2.4) g.hx(m, u - 0.12, u + 0.12, v, Math.min(te - 0.3, v + 0.55), -0.02, 0.13, c());
        for (const [a, b] of [[us[0], us[1]], [us[2], us[3]]]) {
          const k = Math.max(1, Math.round((b - a) / 0.75)),
            w = (b - a) / k;
          for (let i = 0; i < k; i++) g.arc(m, a + (i + 0.5) * w, te - 0.34 - w * 0.3, w / 2 - 0.1, w / 2 + 0.02, 0, Math.PI, 6, -0.02, 0.13, c);
        }
      });
    }
    if (X.mat !== 'holz' && !hin && R(33).is(0.55)) for (const [u, e] of [[0, 1], [L, -1]]) P.quoins(g, m, u, e, 0.3, Math.min(te, X.fw < n ? EG + OG * (X.fw - 1) : te) - 0.05, gf, R(34, s, e), { o1: 0.07 });
  }
  // Giebel und Dach
  const vm = X.fw < n ? 0.12 * (n - X.fw) : 0,
    m0 = wand[0].m,
    mv = { ...m0, at: (u, v, o) => m0.at(u, v, o + vm) },
    gemauert = X.gi !== 'fach' && X.gi !== 'holz',
    vl = te + Math.min(Hd * 0.2, 0.7), // Luke im Giebel
    vk = Math.min(te + Hd * 0.62, vl + 2.5);
  P.gableRoof(g, f.sub(0, 0, 0, -Math.PI / 2), {
    L: D - (gemauert ? 0.5 : 0),
    D: W2,
    y: te,
    p: X.p,
    ov: 0.3,
    ox: gemauert ? 0 : 0.32,
    kind: X.rk,
    col: dachC,
    mat: X.gi === 'holz' ? 'holz' : 'fach',
    pc: X.gi === 'holz' ? PAL.wood[R(31).i(4)] : mixc(X.bc, PAL.plaster[0], X.hell),
    tc: X.tc,
    seed: it.seed,
    winr: 0,
    gw: !gemauert,
    ends: gemauert ? [0, 0] : [1, 1],
    sag: R(35).r(0, 0.12),
    gable: gemauert ? 0 : R(36).p([0, 5]),
    style: 9,
    X: gemauert ? null : { inf: X.hell ? 0 : 2, bc: X.bc, sc: X.sc, clad: 0, js: it.seed },
  });
  if (gemauert) {
    const zu = (o) => o.v > vl + 1.75 || Math.abs(o.u - u0) > lb + 0.2 + o.w / 2;
    giebel(g, mv, u0, te, W2, Hd, X, 1, zu);
    giebel(g, wand[2].m, u0, te, W2, Hd, X, 0, zu);
    if (ziegelig) fries(g, mv, 0.02, W - 0.02, te - 0.02, X, r);
  } else holz(g, () => g.hx(mv, -0.05, W + 0.05, te - 0.1, te + 0.12, -0.1, 0.1, X.tc));
  phase((g) => {
    if (W > 4) {
      luke(g, mv, u0, vl, 0.5, 1.4, X, r, r.is(0.35));
      stopp.push(vl - 0.05);
    }
    if (Hd > 3.6 && gemauert) P.win(g, mv, u0, vk + 1.15, 0.42, 0.42, r, { kind: 'round', frame: gf });
    if (X.hl && W > 4) {
      luke(g, wand[2].m, u0, vl, 0.5, 1.4, X, r, false);
      hinten.push(vl - 0.05);
      if (X.kb) winde(g, f.sub(0, 0, 0, Math.PI), X, D / 2, vk, { ...it, kb: 2, seed: it.seed + 9 }, ctx, 0.05, hinten, dachC);
    } else P.win(g, wand[2].m, u0, te + 0.5, 0.6, 1, r, { kind: gemauert ? 'arch' : 'rect', frame: gemauert ? gf : X.tc });
    // Hausmarke in einem hellen Feld
    const hm = R(37);
    if (hm.is(0.5) && n > 1) {
      const u = u0 + (hm.i(2) ? 1 : -1) * (W2 - 0.75),
        z = hm.is(0.5);
      if (Math.abs(u - u0) > 1.5) {
        g.hx(m0, u - 0.27, u + 0.27, 2.12, 2.7, 0, 0.09, X.lt);
        for (const [a, b, c, d] of z ? [[0, 0.28, 0, 0.7], [0, 0.7, 0.14, 0.56], [-0.13, 0.3, 0.13, 0.48], [0, 0.7, -0.14, 0.56]] : [[0, 0.28, 0, 0.7], [-0.13, 0.62, 0.13, 0.62], [0, 0.48, -0.14, 0.32], [0, 0.42, 0.14, 0.42]]) g.beam(m0, u + a, 1.92 + b, u + c, 1.92 + d, 0.045, 0.08, 0.12, X.pt);
      }
    }
    if (X.kb && n > 1) winde(g, f, X, D / 2 + vm, vk, it, ctx, nass ? -tief + 0.55 : 0.05, stopp, dachC);
    // Aushängeschild
    const sd = R(38);
    if (sd.is(0.4)) {
      const u = u0 + (sd.i(2) ? 1 : -1) * (W2 - 0.3);
      g.tube(m0.at(u, 2.72, 0), m0.at(u, 2.72, 0.95), 0.025, IRON, 4);
      g.tube(m0.at(u, 2.35, 0), m0.at(u, 2.7, 0.6), 0.018, IRON, 4);
      holz(g, () => g.hx({ at: (a, v, o) => m0.at(u + o, v, a) }, 0.3, 0.9, 2.05, 2.55, -0.03, 0.03, sd.p(PAL.paint)));
      g.sphere(m0.at(u, 2.3, 0.6), 0.09, 0.12, 0.12, GOLD, 0, 6, 5);
    }
  }, 2)(g);
  if (X.erker) erker(g, m0, X, R(39), n);
  if (X.tu) turm(g, f.sub((R(41).i(2) ? 1 : -1) * (W2 - 0.1), te - 1.6, D / 2 + vm - 0.05), X, gf, R(42));
  if (nass) wasserseite(g, m0, u0, W2, tief, ctx.y0, X, gf, R(46));
  const ks = R(45);
  if (ks.is(0.7)) P.chimney(g, f, (ks.i(2) ? 1 : -1) * W2 * 0.45, te + Hd * 0.35, -D * ks.r(0.08, 0.3), Hd * 0.65 + 0.7, r, X.bc);
  const d = f.p(0, 0, -D / 2 - 0.7);
  g.out.door = [d[0], d[1], d[2]];
  // Tore, durch die Ware geht: vorn zum Kai, hinten zur Straße
  g.out.tore = [{ p: f.p(0, 0, -D / 2), a: f.r + Math.PI, w: 1.05, h: 2.05, arch: true }];
  if (!wand[0].nass) g.out.tore.unshift({ p: f.p(0, 0, D / 2), a: f.r, w: 1.4, h: 2.15, arch: true });
  g.out.top = ctx.y0 + te + Hd + 1;
  return g;
}
export { umriss, fries as ziegelfries, luke as ladeluke, winde as ladewinde, anker as eisenanker };
