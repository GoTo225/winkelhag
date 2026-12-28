// Detailmodus, Katalog für Dach und First. +z zeigt die Dachfläche hinab, y = 0 liegt auf den Ziegeln.
// Auf dem First läuft x den First entlang, zu beiden Seiten fällt das Dach mit z.neig.
import * as T from './zutat-teile.js';
import * as RT from './rathaus-teile.js';
import { rabe } from './kapelle-teile.js';
const { zutat, P, B2, Z, HO, K, M, PAL, IRON, GOLD, DARK, LEAF, FLOWERS, LEINEN, SEIL, LICHT, NACHT, ROT, WEISS, KUPFER, stoneC, hex, vary, clamp, TAU, mixc, hyp, mal, boxMap, wallMap, Frame, H, holz, steinig, vor, ab, quer, scheibe, eckig, giebeldach, lampe, hlaterne, ast, dreh, gross, mini, regt } = T;
const GD = 'Dach';
const tan = (z) => Math.max(0.12, Math.tan(z.neig));
// Rumpf einer Gaube: vorn bei z = 0, läuft waagerecht zurück, bis er unter den Ziegeln verschwindet
function rumpf(z, w, h, mat, c, vorn = 0) {
  const { g, m } = z,
    t = (h + 0.1) / tan(z) + 0.1,
    k = g.mk,
    v = -0.35 - vorn * tan(z);
  g.mk = mat;
  g.hx(m, -w / 2, w / 2, v, h, -t, vorn, c);
  g.mk = k;
  return t;
}
// Rahmenhölzer an der Vorderseite
function ecken(z, w, h, o = 0) {
  const { g, m, r, S } = z;
  holz(g, () => {
    for (const k of [-1, 1]) g.hx(m, k * (w / 2 - 0.05) - 0.075, k * (w / 2 - 0.05) + 0.075, -0.4, h, o - 0.12, o + 0.055, vary(r, S.tc, 0.1));
    g.hx(m, -w / 2 - 0.06, w / 2 + 0.06, h - 0.12, h + 0.02, o - 0.12, o + 0.07, vary(r, S.tc, 0.1));
    g.hx(m, -w / 2 - 0.1, w / 2 + 0.1, 0.0, 0.13, o - 0.2, o + 0.12, vary(r, S.tc, 0.1));
  });
}
// Blech, das die Fuge zwischen Teil und Ziegeln schließt
const blech = (z, w, l0, l1, c = hex(0x6f7678)) => {
  const { g, m } = z,
    t = tan(z),
    n = 1 / hyp(1, t);
  g.hex8([m.at(-w / 2, -l1 * t - 0.1, l1), m.at(w / 2, -l1 * t - 0.1, l1), m.at(w / 2, l0 * t - 0.1, -l0), m.at(-w / 2, l0 * t - 0.1, -l0), m.at(-w / 2, -l1 * t + 0.07 * n, l1 + 0.05 * t * n), m.at(w / 2, -l1 * t + 0.07 * n, l1 + 0.05 * t * n), m.at(w / 2, l0 * t + 0.07 * n, -l0 + 0.05 * t * n), m.at(-w / 2, l0 * t + 0.07 * n, -l0 + 0.05 * t * n)], c);
};
const wand = (z) => {
  const { S, r } = z,
    k = z.R(4).i(4);
  return k < 2 ? [M.putz, S.pc] : k === 2 ? [M.wood, S.wc] : [M.schuppe, S.c2];
};
// Blüten und Laub im Kasten vor dem Fenster
const kasten = (z, w, v, o) => P.flowerBox(z.g, vor(z.m, o), 0, v, w, z.r);
// Sattel, der einen Aufsatz auf dem First trägt und beide Dachseiten berührt
function sattel(z, a, h, c, mat = M.wood, b = a) {
  const { g, m } = z,
    k = g.mk,
    t = tan(z);
  g.mk = mat;
  g.hx(m, -a, a, -b * t - 0.22, h, -b, b, c);
  g.mk = k;
}
// ---------- Gauben ----------
const GAUBEN = [
  zutat('giebelgaube', 'Giebelgaube', GD, 'dach', [1.7, 2.0], [['Fachwerk', 'fach'], ['Geputzt', 'putz'], ['Holz', 'holz'], ['Zwei Fenster', 'zwei'], ['Mit Blumen', 'blume'], ['Ladeluke', 'luke']], (z) => {
    const { g, m, f, r, S, a } = z,
      w = a === 'zwei' ? 1.9 : 1.35,
      h = 1.15,
      p = r.p([0.9, 1.15, 1.35]),
      top = (w / 2) * p;
    rumpf(z, w, h, a === 'holz' || a === 'luke' ? M.wood : M.putz, a === 'holz' || a === 'luke' ? S.wc : S.pc);
    ecken(z, w, h);
    if (a === 'fach') holz(g, () => {
      for (const k of [-1, 1]) g.beam(m, k * (w / 2 - 0.1), 0.1, k * (w / 2 - 0.3), 0.42, 0.07, 0, 0.045, vary(r, S.tc, 0.1));
    });
    if (a === 'luke') {
      const q = ab(m, 0, 0.18);
      g.hx(q, -0.4, 0.4, 0, 0.8, 0, 0.03, NACHT);
      for (const k of [-1, 1]) HO.fluegel(g, HO.angel(q, k * 0.41, 0.0, -k, r.is(0.5) ? -2.4 : 0, 0.06), -k, 0.4, 0.8, r, S.pt, mal(S.pt, 0.7));
      for (let i = 0; i < 10; i++) HO.heu(g, q.at(r.r(-0.35, 0.35), 0.02 + r() * 0.08, 0.05 + r() * 0.1), [0, 1, 0], r);
      H(g, m, -0.06, 0.06, h + 0.18, h + 0.32, -0.3, 0.75, S.tc);
      g.tube(m.at(0, h + 0.2, 0.62), m.at(0, h - 0.35, 0.62), 0.014, SEIL, 4);
      g.arc(quer(m), 0.62, h - 0.4, 0.03, 0.055, -2, 2.8, 7, -0.012, 0.012, IRON);
    } else
      for (const u of a === 'zwei' ? [-0.42, 0.42] : [0]) P.win(g, m, u, 0.24, 0.62, 0.72, r, { frame: S.tc, lead: r.is(0.6) ? M.raute : 0, paint: a === 'putz' && u === 0 ? S.pt : null, sh: a === 'putz' ? 0.2 : undefined });
    if (a === 'blume') kasten(z, 0.72, 0.18, 0.12);
    const L = (h + top) / tan(z) + 0.35;
    giebeldach(z, f.sub(0, h, -L / 2 + 0.02, -Math.PI / 2), { L, D: w / 2, p, ends: [1, 0], mat: a === 'holz' || a === 'luke' ? 'holz' : 'fach', pc: a === 'holz' || a === 'luke' ? S.wc : S.pc, gable: r.p([0, 3, 5]), ov: 0.16, ox: a === 'luke' ? 0.4 : 0.16 });
  }, [0.6, 1.5], 2.1),
  zutat('schleppgaube', 'Schleppgaube', GD, 'dach', [2.1, 1.4], [['Ein Fenster', 1], ['Zwei Fenster', 2], ['Lange Reihe', 4], ['Holz', 3], ['Mit Blumen', 5]], (z) => {
    const { g, m, r, S, a } = z,
      w = { 1: 1.2, 2: 1.8, 3: 1.5, 4: 2.7, 5: 1.8 }[a],
      n = { 1: 1, 2: 2, 3: 2, 4: 4, 5: 2 }[a],
      h = 1.0,
      ho = a === 3,
      t = tan(z),
      p = Math.min(0.42, t * 0.5), // Neigung des Schleppdachs
      L = h / (t - p) + 0.12;
    const k = g.mk;
    g.mk = ho ? M.wood : M.putz;
    // Seitenwände folgen dem flachen Dach
    g.hex8([m.at(-w / 2, -0.4, -L), m.at(w / 2, -0.4, -L), m.at(w / 2, h + p * L - 0.02, -L), m.at(-w / 2, h + p * L - 0.02, -L), m.at(-w / 2, -0.4, 0), m.at(w / 2, -0.4, 0), m.at(w / 2, h, 0), m.at(-w / 2, h, 0)], ho ? S.wc : S.pc);
    g.mk = k;
    ecken(z, w, h);
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * (w - 0.16);
      P.win(g, m, u, 0.2, Math.min(0.6, (w - 0.2) / n - 0.16), 0.6, r, { frame: S.tc, lead: M.raute });
      if (i) H(g, m, u - (w - 0.16) / n / 2 - 0.05, u - (w - 0.16) / n / 2 + 0.05, 0, h, -0.05, 0.05, vary(r, S.tc, 0.1));
    }
    if (a === 5) kasten(z, 1.3, 0.14, 0.12);
    const o = 0.3,
      l = hyp(1, p),
      s = p / l,
      c = 1 / l,
      G0 = g.gross,
      Lg = (L + o + 0.1) * l;
    g.gross = 0.62;
    P.tiles(g, { at: (u, v, q) => m.at(u - w / 2 - 0.16, h + 0.1 - o * p + v * s + q * c, o - v * c + q * s) }, Lg, () => [0, w + 0.32], S.k2, S.c2, r);
    g.gross = G0;
    holz(g, () => {
      for (const e of [-1, 1]) g.beam(quer(m, e * (w / 2 + 0.12)), o - 0.02, h + 0.02 - o * p, -L, h + 0.02 + L * p, 0.1, -0.035, 0.035, vary(r, S.tc, 0.1));
      for (let i = 0; i <= n * 2; i++) g.hx(m, -w / 2 + (i * w) / (n * 2) - 0.035, -w / 2 + (i * w) / (n * 2) + 0.035, h - 0.02 - o * p * 0.5, h + 0.06 - o * p * 0.5, -0.1, o - 0.06, S.tc);
    });
  }, [0.6, 1.5], 1.9),
  zutat('rundgaube', 'Rundgaube', GD, 'dach', [1.5, 1.6], [['Kupfer', 'kupfer'], ['Ziegel', 'ziegel'], ['Stein', 'stein'], ['Ochsenauge', 'auge']], (z) => {
    const { g, m, r, S, a } = z,
      auge = a === 'auge',
      w = auge ? 1.1 : 1.25,
      R = w / 2,
      h = auge ? 0.55 : 0.75,
      N = 10,
      t = tan(z),
      c = a === 'kupfer' || auge ? r.p(KUPFER) : S.c2,
      rand = (i, q) => {
        const b = (i / N) * Math.PI;
        return [-Math.cos(b) * q, h + Math.sin(b) * q];
      },
      tief = (y) => (Math.max(0.05, y) + 0.12) / t + 0.1;
    rumpf(z, w - 0.04, h, a === 'stein' ? M.stone : M.putz, a === 'stein' ? S.lt : S.pc);
    // Tonne: Bögen nach hinten, bis sie im Dach stecken
    const kk = g.mk;
    if (a === 'ziegel') g.mk = M.tile;
    for (let i = 0; i < N; i++) {
      const p = rand(i, R + 0.1),
        q = rand(i + 1, R + 0.1),
        p1 = rand(i, R - 0.02),
        q1 = rand(i + 1, R - 0.02),
        n = 3,
        L = Math.max(tief(p[1]), tief(q[1]));
      for (let j = 0; j < n; j++) {
        const z0 = 0.16 - ((L + 0.16) * j) / n,
          z1 = 0.16 - ((L + 0.16) * (j + 1)) / n,
          e = (n - j) * 0.006;
        g.hex8([m.at(p1[0], p1[1], z1), m.at(q1[0], q1[1], z1), m.at(q1[0], q1[1], z0), m.at(p1[0], p1[1], z0), m.at(p[0], p[1] + e, z1), m.at(q[0], q[1] + e, z1), m.at(q[0], q[1] + e, z0), m.at(p[0], p[1] + e, z0)], vary(r, c, 0.09));
      }
    }
    g.mk = kk;
    g.arc(m, 0, h, 0, R, 0, Math.PI, 10, -0.2, 0, a === 'stein' ? S.lt : S.pc);
    if (auge) {
      const y = h - 0.02;
      scheibe(g, m, [...Array(10)].map((_, i) => [[0, y], ...[i, i + 0.5, i + 1].map((k) => [Math.cos((k / 10) * TAU) * 0.33, y + Math.sin((k / 10) * TAU) * 0.33])]), 0.03, P.GLASS, M.raute, r() * 0.9);
      holz(g, () => {
        g.arc(m, 0, y, 0.33, 0.45, 0, TAU, 12, -0.05, 0.09, () => vary(r, S.tc, 0.1));
        g.hx(m, -0.02, 0.02, y - 0.33, y + 0.33, 0.02, 0.065, S.tc);
        g.hx(m, -0.33, 0.33, y - 0.02, y + 0.02, 0.02, 0.065, S.tc);
        g.hx(m, -R - 0.06, R + 0.06, -0.05, 0.1, -0.2, 0.12, vary(r, S.tc, 0.1));
      });
    } else {
      P.win(g, m, 0, 0.2, 0.68, 0.95, r, { kind: 'arch', frame: a === 'stein' ? S.lt : S.tc, lead: M.raute, mull: 1 });
      (a === 'stein' ? steinig : holz)(g, () => {
        for (const k of [-1, 1]) g.hx(m, k * (R - 0.05) - 0.08, k * (R - 0.05) + 0.08, -0.4, h, -0.15, 0.08, vary(r, a === 'stein' ? S.lt : S.tc, 0.08));
        g.arc(m, 0, h, R - 0.12, R + 0.04, 0, Math.PI, 10, -0.15, 0.09, () => vary(r, a === 'stein' ? S.lt : S.tc, 0.08));
        g.hx(m, -R - 0.08, R + 0.08, -0.02, 0.12, -0.2, 0.14, vary(r, a === 'stein' ? S.lt : S.tc, 0.08));
      });
      if (r.is(0.4)) kasten(z, 0.75, 0.16, 0.14);
    }
    if (a !== 'ziegel') g.sphere(m.at(0, h + R + 0.16, 0.05), 0.06, 0.08, 0.06, GOLD, 0, 7, 5);
  }, [0.6, 1.5], 1.6),
  zutat('fledermausgaube', 'Fledermausgaube', GD, 'dach', [3.0, 0.9], [['Schmal', 1.15], ['Breit', 1.6], ['Auge', 0.85]], (z) => {
    const { g, m, r, S, a } = z,
      W = a,
      h = a === 0.85 ? 0.6 : 0.68,
      t = tan(z),
      N = 14,
      // sanfte Welle: ab und auf
      hh = (u) => (Math.abs(u) >= W ? 0 : (h * (1 + Math.cos((u / W) * Math.PI))) / 2),
      J = 5,
      k = g.mk;
    // Haut der Welle: vorn hoch, hinten ausgelaufen
    const p = 0.28 * t,
      an = (i, j, e = 0) => {
        const u = -W + (2 * W * i) / N,
          y0 = hh(u),
          L = y0 / Math.max(0.15, t - p) + 0.02,
          q = j / J,
          zz = 0.14 - (L + 0.14) * q,
          y = Math.max(-zz * t, y0 + -zz * p) + (y0 > 0.01 || e ? 0 : 0);
        return m.at(u, y + 0.07 + e - q * 0.012, zz);
      };
    const G0 = S.k2;
    g.mk = G0 === 'schiefer' ? M.schiefer : M.schuppe;
    for (let i = 0; i < N; i++) for (let j = 0; j < J; j++) {
      g.quad(an(i, j), an(i + 1, j), an(i + 1, j + 1), an(i, j + 1), vary(r, S.rk === 'stroh' ? S.rc : S.c2, 0.13), 0, null, null, [0, 1, 0.4]);
    }
    g.mk = k;
    // Stirn: dunkles Holz und Glas
    for (let i = 0; i < N; i++) {
      const u0 = -W + (2 * W * i) / N,
        u1 = -W + (2 * W * (i + 1)) / N;
      g.quad(m.at(u0, -0.15, 0.02), m.at(u1, -0.15, 0.02), m.at(u1, hh(u1) + 0.06, 0.02), m.at(u0, hh(u0) + 0.06, 0.02), S.wc);
      if (Math.abs((u0 + u1) / 2) < W * 0.62) scheibe(g, m, [[[u0, 0.07], [u1, 0.07], [u1, Math.max(0.08, hh(u1) - 0.06)], [u0, Math.max(0.08, hh(u0) - 0.06)]]], 0.035, P.GLASS, M.raute, 0.4);
      holz(g, () => g.beam(m, u0, hh(u0) + 0.035, u1, hh(u1) + 0.035, 0.085, -0.03, 0.17, vary(r, S.tc, 0.08)));
    }
    holz(g, () => {
      g.hx(m, -W * 0.72, W * 0.72, -0.03, 0.075, -0.1, 0.13, vary(r, S.tc, 0.1));
      for (const e of a > 1 ? [-0.42, -0.14, 0.14, 0.42] : [-0.25, 0.25]) g.hx(m, e * W - 0.025, e * W + 0.025, 0.05, hh(e * W), 0.02, 0.075, S.tc);
    });
  }, [0.6, 1.6], 1.0),
  zutat('turmgaube', 'Turmgaube', GD, 'dach', [1.5, 3.4], [['Rund', 'rund'], ['Achteck', 'acht'], ['Zwiebel', 'zwiebel'], ['Fachwerk', 'fach']], (z) => {
    const { g, f, r, S, a } = z,
      t = tan(z),
      R = 0.72,
      n = a === 'rund' || a === 'zwiebel' ? 14 : 8,
      h = 1.5,
      e = f.sub(0, 0, -0.25),
      un = -(R + 0.05) * t - 0.35,
      st = a === 'rund' && r.is(0.5);
    const poly = (y0, y1, r0, r1, c, mk) => {
      const k = g.mk;
      g.mk = mk;
      const q = (i, rr, y) => e.p(Math.sin(((i + 0.5) / n) * TAU) * rr, y, Math.cos(((i + 0.5) / n) * TAU) * rr);
      for (let i = 0; i < n; i++) g.quad(q(i, r0, y0), q(i + 1, r0, y0), q(i + 1, r1, y1), q(i, r1, y1), typeof c === 'function' ? c() : c, 0, e.p(0, (y0 + y1) / 2, 0));
      g.mk = k;
    };
    const w = a === 'fach' ? S.pc : st ? S.sc : S.pc;
    poly(un, h, R, R, w, st ? M.stone : M.putz);
    const hz = () => vary(r, st ? S.lt : S.tc, 0.1),
      mk = st ? M.stone : M.wood;
    for (const [y, b] of [[0.24, 0.1], [h - 0.12, 0.14]]) {
      poly(y, y + b, R + 0.06, R + 0.06, hz, mk);
      poly(y + b, y + b + 0.01, R + 0.06, R - 0.02, hz, mk);
      poly(y - 0.01, y, R - 0.02, R + 0.06, hz, mk);
    }
    for (let i = 0; i < n; i++) {
      const b = (i / n) * TAU,
        kante = 2 * R * Math.sin(Math.PI / n),
        ap = R * Math.cos(Math.PI / n),
        q = boxMap(e.sub(Math.sin(b) * ap, 0, Math.cos(b) * ap, b)),
        hin = Math.cos(b) > -0.3;
      if (n === 8 && hin) holz(g, () => g.hx({ at: (u, v, o) => q.at(u + kante / 2, v, o) }, -0.055, 0.055, un, h, -0.03, 0.05, vary(r, S.tc, 0.1)));
      if (n === 8 ? hin : i % 3 === 0 && hin) {
        const fw = n === 8 ? kante - 0.16 : 0.32;
        if (n === 8) P.win(g, q, 0, 0.45, fw, 0.78, r, { frame: S.tc, lead: M.raute, cols: 1 });
        else P.win(g, vor(q, 0.02), 0, 0.42, fw + 0.02, 0.85, r, { kind: 'arch', frame: st ? S.lt : S.tc, lead: M.raute, mull: 0 });
      }
    }
    if (a === 'zwiebel') {
      const c = r.p(KUPFER);
      dreh(g, e, [[R + 0.16, h], [R + 0.12, h + 0.1], [0.62, h + 0.22], [0.7, h + 0.42], [0.78, h + 0.62], [0.7, h + 0.86], [0.44, h + 1.1], [0.2, h + 1.32], [0.08, h + 1.6], [0.02, h + 1.9]], 16, () => vary(r, c, 0.05));
      g.sphere(e.p(0, h + 1.93, 0), 0.08, 0.08, 0.08, GOLD, 0, 8, 6);
      g.tube(e.p(0, h + 1.9, 0), e.p(0, h + 2.25, 0), 0.014, GOLD, 4);
    } else {
      const G0 = g.gross;
      g.gross = 0.62;
      P.coneRoof(g, e, h, R + 0.06, a === 'fach' ? 1.5 : 1.8, S.k2, S.c2, r, { poly: n === 8 ? 8 : 0, fl: 0.1 });
      g.gross = G0;
      const y = h + (a === 'fach' ? 1.5 : 1.8);
      g.sphere(e.p(0, y + 0.04, 0), 0.075, 0.1, 0.075, GOLD, 0, 7, 5);
      if (r.is(0.5)) B2.flag(g, z.f, 0, y + 0.02, -0.25, S.fa, windr(z), { h: 0.8, l: 0.6, w: 0.32 });
    }
  }, [0.6, 1.4], 2.3),
];
// flag nimmt die Windrichtung der Welt, hier zählt die des Teils
const windr = (z) => {
  const r = z.R(77),
    q = (...a) => r(...a);
  Object.assign(q, r);
  q.r = (a, b) => (a === -0.25 && b === 0.25 ? z.wind - T.WINDDIR + r.r(-0.2, 0.2) : r.r(a, b));
  return q;
};
// ---------- Dach ----------
const AUFDACH = [
  zutat('kamin', 'Kamin', GD, 'dach', [0.9, 1.9], [['Stein', 'stein'], ['Ziegelstein', 'ziegel'], ['Zwei Rohre', 'zwei'], ['Mit Haube', 'haube'], ['Rund', 'rund'], ['Ofenrohr', 'rohr']], (z) => {
    const { g, f, m, r, S, a } = z,
      t = tan(z),
      un = -0.42 * t - 0.3;
    if (a === 'rohr') {
      const c = hex(0x4a4d50),
        pts = [[0, -0.2, 0], [0, 0.75, 0], [0.16, 1.0, 0.04], [0.16, 1.5, 0.04]];
      blech(z, 0.62, 0.35, 0.35, hex(0x6a6f72));
      for (let i = 0; i < 3; i++) g.tube(f.p(...pts[i]), f.p(...pts[i + 1]), 0.1, c, 9);
      for (const p of [pts[1], pts[2]]) g.sphere(f.p(...p), 0.112, 0.112, 0.112, c, 0, 9, 6);
      for (const y of [0.3, 1.25]) g.cyl(f, y > 1 ? 0.16 : 0, y, y > 1 ? 0.04 : 0, 0.118, 0.118, 0.045, 9, mal(c, 0.75));
      for (const k of [0, 1, 2]) g.tube(f.p(0.16 + Math.sin(k * 2.1) * 0.09, 1.48, 0.04 + Math.cos(k * 2.1) * 0.09), f.p(0.16 + Math.sin(k * 2.1) * 0.09, 1.62, 0.04 + Math.cos(k * 2.1) * 0.09), 0.012, IRON, 3);
      g.cyl(f, 0.16, 1.6, 0.04, 0.2, 0.02, 0.13, 10, mal(c, 0.85));
      g.tube(f.p(0.08, 0.6, 0), f.p(0.5, 0.02, -0.02), 0.01, IRON, 3);
      g.out.smoke.push(f.p(0.16, 1.72, 0.04));
      return;
    }
    if (a === 'rund') {
      const c = r.is(0.5) ? S.sc : S.pc;
      blech(z, 1.0, 0.5, 0.5, mal(S.lt, 0.8));
      for (let y = un, i = 0; y < 1.35; i++) {
        const e = Math.min(1.35, y + 0.22);
        steinig(g, () => {
          for (let j = 0; j < 8; j++) {
            const q = (k, R) => [Math.sin(((k + (i % 2) * 0.5) / 8) * TAU) * R, Math.cos(((k + (i % 2) * 0.5) / 8) * TAU) * R],
              R = 0.36 - y * 0.05;
            const [p0, p1, i0, i1] = [q(j + 0.02, R), q(j + 0.98, R), q(j, 0.1), q(j + 1, 0.1)];
            g.hex8([f.p(i0[0], y, i0[1]), f.p(p0[0], y, p0[1]), f.p(p1[0], y, p1[1]), f.p(i1[0], y, i1[1]), f.p(i0[0], e - 0.01, i0[1]), f.p(p0[0], e - 0.01, p0[1]), f.p(p1[0], e - 0.01, p1[1]), f.p(i1[0], e - 0.01, i1[1])], stoneC(r, c, 0.6));
          }
        });
        y = e;
      }
      g.cyl(f, 0, 1.33, 0, 0.42, 0.42, 0.12, 12, S.lt);
      g.cyl(f, 0, 1.45, 0, 0.2, 0.15, 0.32, 9, PAL.ziegel[0]);
      g.cyl(f, 0, 1.765, 0, 0.12, 0.12, 0.012, 9, DARK);
      g.out.smoke.push(f.p(0, 1.85, 0));
      return;
    }
    const w = a === 'zwei' ? 0.95 : 0.66,
      d = 0.6,
      h = 1.3,
      c = a === 'ziegel' ? S.bc : a === 'haube' ? r.p([S.sc, S.bc]) : S.sc;
    blech(z, w + 0.24, d / 2 + 0.12, d / 2 + 0.12, mal(S.lt, 0.75));
    if (a === 'ziegel') {
      const k = g.mk;
      g.mk = M.stone;
      g.box(f, 0, un, 0, w - 0.06, h - un - 0.02, d - 0.06, mixc(c, PAL.plaster[0], 0.5));
      for (let y = un, i = 0; y < h - 0.02; y += 0.115, i++)
        for (const s of [0, 1, 2, 3]) {
          const L = s % 2 ? d : w,
            q = boxMap(f.sub(s % 2 ? (s === 1 ? w / 2 : -w / 2) : 0, y, s % 2 ? 0 : s ? -d / 2 : d / 2, (s * Math.PI) / 2)),
            N = 3;
          if (y + 0.1 < -0.5 * t - 0.1) continue;
          for (let j = -1; j < N; j++) {
            const x0 = clamp(-L / 2 + ((j + (i % 2) * 0.5) * L) / N, -L / 2, L / 2) + 0.004,
              x1 = clamp(-L / 2 + ((j + 1 + (i % 2) * 0.5) * L) / N, -L / 2, L / 2) - 0.004;
            if (x1 - x0 > 0.04) g.hx(q, x0, x1, 0.004, 0.107, -0.06, r() * 0.012, stoneC(r, c, 0.55));
          }
        }
      g.mk = k;
    } else P.stack(g, f, 0, un, 0, h - un, w, d, r, c);
    P.crown(g, f, 0, h, 0, w, d, a === 'haube' ? 1 : a === 'zwei' ? 3 : 2, r, c);
    if (a === 'stein' && r.is(0.4)) T.Z.taube(g, f, w * 0.42, h + 0.33, d * 0.2, r() * 6, r);
  }, [0.6, 1.6]),
  zutat('dachfenster', 'Dachfenster', GD, 'dach', [0.9, 0.5], [['Geschlossen', 'flach'], ['Aufgeklappt', 'auf'], ['Mit Katze', 'katze'], ['Reihe', 'reihe']], (z) => {
    const { g, m, r, S, a } = z,
      t = tan(z),
      l = hyp(1, t),
      [sn, cs] = [t / l, 1 / l],
      // Fläche des Dachs: u quer, v den Hang hinauf, o heraus
      q = { at: (u, v, o) => m.at(u, v * sn + o * cs, -v * cs + o * sn) };
    for (const x of a === 'reihe' ? [-0.72, 0, 0.72] : [0]) {
      const w = a === 'reihe' ? 0.55 : 0.75,
        h = 0.95,
        k = { at: (u, v, o) => q.at(u + x, v, o) };
      g.hx(k, -w / 2 - 0.12, w / 2 + 0.12, -h / 2 - 0.16, h / 2 + 0.12, -0.15, 0.055, hex(0x6f7678));
      holz(g, () => {
        for (const e of [-1, 1]) {
          g.hx(k, e * (w / 2) - 0.045, e * (w / 2) + 0.045, -h / 2 - 0.04, h / 2 + 0.04, -0.1, 0.15, vary(r, S.tc, 0.1));
          g.hx(k, -w / 2, w / 2, e * (h / 2) - 0.045, e * (h / 2) + 0.045, -0.1, 0.15, vary(r, S.tc, 0.1));
        }
      });
      const offen = a === 'auf' || a === 'katze';
      if (offen) {
        g.hx(k, -w / 2 + 0.04, w / 2 - 0.04, -h / 2 + 0.04, h / 2 - 0.04, 0, 0.06, NACHT);
        scheibe(g, k, [eckig(-w / 2 + 0.05, w / 2 - 0.05, -h / 2 + 0.05, h / 2 - 0.05)], 0.066, mixc(LICHT, hex(0x7a4a22), 0.5), M.klar, 0.35);
      }
      const b = offen ? 0.75 : 0,
        C = Math.cos(b),
        Si = Math.sin(b),
        fl = { at: (u, v, o) => k.at(u, h / 2 - (h / 2 - v) * C + o * Si, 0.14 + (h / 2 - v) * Si + o * C) };
      scheibe(g, fl, [eckig(-w / 2 + 0.05, w / 2 - 0.05, -h / 2 + 0.05, h / 2 - 0.05)], 0.012, P.GLASS, M.klar, r() * 0.9);
      if (offen) scheibe(g, fl, [eckig(-w / 2 + 0.05, w / 2 - 0.05, -h / 2 + 0.05, h / 2 - 0.05).reverse()], -0.012, P.GLASS, M.klar, 0.5);
      holz(g, () => {
        for (const e of [-1, 1]) {
          g.hx(fl, e * (w / 2 - 0.03) - 0.035, e * (w / 2 - 0.03) + 0.035, -h / 2, h / 2, -0.02, 0.04, S.pt);
          g.hx(fl, -w / 2, w / 2, e * (h / 2 - 0.03) - 0.035, e * (h / 2 - 0.03) + 0.035, -0.02, 0.04, S.pt);
        }
        g.hx(fl, -0.015, 0.015, -h / 2, h / 2, -0.01, 0.032, S.pt);
        g.hx(fl, -w / 2, w / 2, -0.015, 0.015, -0.01, 0.032, S.pt);
      });
      if (offen) g.tube(k.at(w / 2 - 0.08, -h / 2 + 0.06, 0.12), fl.at(w / 2 - 0.08, -h / 2 + 0.06, 0), 0.01, IRON, 4);
      if (a === 'katze') {
        const p = k.at(-0.02, -h / 2 + 0.03, 0.15);
        T.katze(g, new Frame(p[0], p[1] - 0.02, p[2], r.r(-0.5, 0.5)), r, 'sitz');
      }
    }
  }, [0.6, 1.7]),
  zutat('storchennest', 'Storchennest', GD, 'first', [1.3, 1.6], [['Mit Storch', 'storch'], ['Auf Wagenrad', 'rad'], ['Leer', 'leer'], ['Küken', 'kueken']], (z) => {
    const { g, f, r, S, a } = z,
      y = a === 'rad' ? 0.75 : 0.22;
    if (a === 'rad') {
      H(g, z.m, -0.06, 0.06, -0.5, y - 0.02, -0.06, 0.06, S.tc);
      for (const k of [-1, 1]) for (const e of [-1, 1]) g.tube(f.p(k * 0.06, 0.12, e * 0.04), f.p(k * 0.42, y - 0.05, e * 0.4), 0.03, vary(r, S.tc, 0.1), 5);
      const m = { at: (u, v, o) => f.p(u, y + o, v) };
      holz(g, () => {
        g.arc(m, 0, 0, 0.56, 0.64, 0, TAU, 14, -0.05, 0.05, () => vary(r, S.wc, 0.1));
        for (let i = 0; i < 4; i++) g.beam(m, Math.cos(i * 0.785) * 0.58, Math.sin(i * 0.785) * 0.58, -Math.cos(i * 0.785) * 0.58, -Math.sin(i * 0.785) * 0.58, 0.05, -0.03, 0.03, vary(r, S.wc, 0.1));
      });
    } else {
      sattel(z, 0.3, 0.08, S.lt, M.stone);
      g.cyl(f, 0, -0.1, 0, 0.5, 0.56, 0.3, 11, hex(0x5a4630));
    }
    if (a === 'storch' || a === 'rad') return HO.storchennest(g, f.p(0, y + 0.12, 0), r);
    // Nest aus Zweigen, leer mit Eiern oder mit Jungen
    const e = f.sub(0, y + 0.05, 0);
    g.cyl(e, 0, -0.06, 0, 0.42, 0.6, 0.22, 12, hex(0x5a4630), 0, false);
    g.cyl(e, 0, 0.1, 0, 0.5, 0.5, 0.012, 12, hex(0x7a6442));
    for (let i = 0; i < 44; i++) {
      const b = r() * TAU,
        R = r.r(0.44, 0.62),
        yy = r() * 0.26 - 0.03;
      g.tube(e.p(Math.sin(b) * R, yy, Math.cos(b) * R), e.p(Math.sin(b + 0.8) * (R + 0.05), yy + r.r(-0.05, 0.1), Math.cos(b + 0.8) * (R + 0.05)), 0.015, vary(r, hex(0x8a7250), 0.25), 3);
    }
    for (let i = 0; i < 3; i++) {
      const b = i * 2.1 + r(),
        x = Math.sin(b) * 0.2,
        zz = Math.cos(b) * 0.2;
      if (a === 'leer') g.sphere(e.p(x * 0.7, 0.16, zz * 0.7), 0.065, 0.085, 0.065, hex(0xf4efe4), 0, 8, 6);
      else {
        const q = e.sub(x, 0.1, zz, b);
        ast(g, q, [[0, 0.02, 0, 0.1], [0, 0.14, 0.01, 0.1], [0, 0.27, 0.03, 0.045], [0, 0.37, 0.05, 0.05], [0, 0.43, 0.05, 0.02]], 8, vary(r, hex(0xe8e6e0), 0.05));
        for (const k of [-1, 1]) g.sphere(q.p(k * 0.036, 0.385, 0.085), 0.009, 0.01, 0.009, DARK, 0, 4, 3);
        g.tube(q.p(0, 0.37, 0.09), q.p(0, 0.43, 0.24), 0.014, hex(0x4a4240), 4);
      }
    }
  }),
  zutat('taubenschlag', 'Taubenschlag', GD, 'dach', [1.3, 1.7], [['Häuschen', 'haus'], ['Rund', 'rund'], ['Breit', 'breit']], (z) => {
    const { g, m, f, r, S, a } = z,
      c = r.p([S.wc, S.pt, mixc(S.wc, WEISS, 0.4)]),
      loch = (q, u, v) => {
        g.hx(q, u - 0.07, u + 0.07, v, v + 0.11, 0, 0.025, NACHT);
        g.arc(q, u, v + 0.11, 0, 0.07, 0, Math.PI, 5, 0, 0.025, NACHT);
      };
    if (a === 'rund') {
      const e = f.sub(0, 0, -0.1),
        un = -0.5 * tan(z) - 0.4;
      g.mk = M.wood;
      g.cyl(e, 0, un, 0, 0.48, 0.48, 1.15 - un, 12, c);
      g.mk = 0;
      for (const y of [0.28, 0.7, 1.12]) holz(g, () => g.cyl(e, 0, y - 0.05, 0, 0.58, 0.58, 0.045, 12, S.tc));
      for (const y of [0.33, 0.75]) for (const b of [-1.05, 0, 1.05]) loch(boxMap(e.sub(Math.sin(b) * 0.47, 0, Math.cos(b) * 0.47, b)), 0, y);
      const G0 = g.gross;
      g.gross = 0.6;
      P.coneRoof(g, e, 1.1, 0.58, 0.85, S.k2, S.c2, r, { fl: 0.08 });
      g.gross = G0;
      g.sphere(e.p(0, 2.0, 0), 0.06, 0.08, 0.06, GOLD, 0, 7, 5);
      for (const [b, y] of [[0.5, 0.7], [-0.6, 0.28], [1.3, 0.7]]) Z.taube(g, e, Math.sin(b) * 0.53, y - 0.005, Math.cos(b) * 0.53, b + r.r(-1, 1), r);
      return;
    }
    const w = a === 'breit' ? 1.6 : 1.05,
      h = a === 'breit' ? 0.62 : 1.0,
      n = a === 'breit' ? 4 : 2;
    rumpf(z, w, h, M.wood, c);
    ecken(z, w, h);
    for (let j = 0; j < (a === 'breit' ? 1 : 2); j++) {
      const v = 0.22 + j * 0.38;
      H(g, m, -w / 2, w / 2, v - 0.05, v, -0.02, 0.2, vary(r, S.tc, 0.1));
      for (let i = 0; i < n; i++) loch(m, ((i + 0.5) / n - 0.5) * (w - 0.2), v);
      Z.taube(g, f, r.r(-w / 2 + 0.2, w / 2 - 0.2), v, 0.13, r.r(-1.2, 1.2), r);
    }
    const L = (h + w * 0.55) / tan(z) + 0.3;
    giebeldach(z, f.sub(0, h, -L / 2, -Math.PI / 2), { L, D: w / 2, p: 1.05, ends: [1, 0], mat: 'holz', pc: c, ov: 0.16, ox: 0.18 }, 0.55);
    Z.taube(g, f, 0, h + (w / 2) * 1.05 + 0.12, -0.15, r() * 6, r);
  }, [0.6, 1.5], 1.7),
  zutat('dachgarten', 'Dachgarten', GD, 'dach', [2.2, 1.3], [['Kräuter', 'kraut'], ['Blumen', 'blume'], ['Mit Stuhl', 'stuhl'], ['Moos und Gras', 'moos']], (z) => {
    const { g, m, f, r, S, a } = z,
      t = tan(z),
      l = hyp(1, t),
      [sn, cs] = [t / l, 1 / l];
    if (a === 'moos') {
      for (let i = 0; i < 26; i++) {
        const u = r.r(-1, 1) * r.r(0.4, 1),
          v = r.r(-0.6, 0.6),
          b = r.r(0.1, 0.22);
        g.sphere(m.at(u, v * sn, -v * cs), b, b * 0.5, b * 0.9, vary(r, r.p([hex(0x6d8a3e), hex(0x8a9a48), hex(0x557a3a)]), 0.15), 0, 7, 4);
      }
      for (let i = 0; i < 110; i++) {
        const u = r.r(-1, 1),
          v = r.r(-0.65, 0.65);
        g.leaf(m.at(u, v * sn + 0.09, -v * cs + 0.04), r.r(0.1, 0.22), [0, 1, 0.2], vary(r, r.p([hex(0x7f9a48), hex(0x9aa850), hex(0x5f8a40)]), 0.2));
        if (i % 6 === 0) g.leaf(m.at(u, v * sn + 0.17, -v * cs + 0.06), 0.1, [0, 1, 0.2], r.p([hex(0xf0d050), WEISS, S.bl]), K.cloth);
      }
      return;
    }
    // Terrasse: Brett auf Stützen, waagerecht aus dem Dach
    const w = 2.0,
      T1 = 1.15,
      b = f.sub(0, 0, 0);
    holz(g, () => {
      const N = 6;
      for (let i = 0; i < N; i++) g.hx(m, -w / 2, w / 2, 0.02, 0.09, -0.12 + (i * T1) / N, -0.13 + ((i + 1) * T1) / N, vary(r, S.wc, 0.14));
      for (const k of [-1, 1]) {
        g.hx(m, k * 0.85 - 0.05, k * 0.85 + 0.05, -0.08, 0.03, -0.15, T1 - 0.12, S.tc);
        g.hx(m, k * 0.85 - 0.05, k * 0.85 + 0.05, -(T1 - 0.2) * t - 0.15, 0.0, T1 - 0.28, T1 - 0.18, vary(r, S.tc, 0.1));
        if (t > 0.5) g.beam(quer(m, k * 0.85), 0.35, -0.35 * t, T1 - 0.25, -0.06, 0.07, -0.035, 0.035, S.tc);
      }
    });
    const q = [wallMap(f, -w / 2 + 0.03, -0.05, -w / 2 + 0.03, T1 - 0.16), wallMap(f, -w / 2 + 0.03, T1 - 0.16, w / 2 - 0.03, T1 - 0.16), wallMap(f, w / 2 - 0.03, T1 - 0.16, w / 2 - 0.03, -0.05)];
    for (const e of q) holz(g, () => {
      g.hx(e, -0.03, e.L + 0.03, 0.66, 0.72, -0.035, 0.035, vary(r, S.tc, 0.1));
      const n = Math.max(3, Math.round(e.L / 0.2));
      for (let i = 0; i <= n; i++) g.hx(e, (i * e.L) / n - 0.02, (i * e.L) / n + 0.02, 0.05, 0.67, -0.018, 0.018, vary(r, S.tc, 0.12));
    });
    if (a === 'stuhl') {
      const e = b.sub(-0.35, 0.09, 0.42, r.r(-0.4, 0.4));
      holz(g, () => {
        g.box(e, 0, 0.36, 0, 0.38, 0.045, 0.36, S.wc);
        for (const x of [-0.16, 0.16]) for (const y of [-0.15, 0.15]) g.box(e, x, 0, y, 0.045, y < 0 ? 0.85 : 0.37, 0.045, S.tc);
        for (const y of [0.52, 0.72]) g.box(e, 0, y, -0.15, 0.32, 0.09, 0.03, S.wc);
      });
      g.sphere(e.p(0, 0.42, 0.01), 0.16, 0.05, 0.15, S.fa, 0, 8, 4);
      const n = b.sub(0.25, 0.09, 0.4);
      g.cyl(n, 0, 0, 0, 0.12, 0.05, 0.05, 8, S.tc);
      g.cyl(n, 0, 0.03, 0, 0.03, 0.03, 0.44, 6, S.tc);
      g.cyl(n, 0, 0.46, 0, 0.22, 0.22, 0.04, 11, S.wc);
      Z.krug(g, n, 0.05, 0.5, 0, 0.5, r);
      for (const x of [-0.78, 0.78]) mini.pot(g, gross(b.sub(x, 0.09, 0.72), 0.55), r);
      hlaterne(g, b.p(0.78, 0.09, 0.15), r, 0.9, 3);
    } else
      for (let j = 0; j < 2; j++) {
        const y = 0.1,
          zz = 0.2 + j * 0.45;
        holz(g, () => g.hx(m, -0.82, 0.82, 0.08, 0.32, zz - 0.15, zz + 0.15, vary(r, S.wc, 0.12)));
        g.hx(m, -0.76, 0.76, 0.3, 0.335, zz - 0.1, zz + 0.1, hex(0x3f2d1f));
        for (let i = 0; i < 12; i++) {
          const u = -0.72 + i * 0.13,
            c = a === 'kraut' ? r.p([hex(0x6f9a4a), hex(0x8aa67a), hex(0x4f7a38), hex(0x9ab05a)]) : LEAF;
          for (let k = 0; k < 6; k++) g.leaf(m.at(u + r.r(-0.07, 0.07), y + 0.26 + r() * 0.2, zz + r.r(-0.1, 0.1)), r.r(0.1, 0.18), [0, 1, 0.2], vary(r, c, 0.22));
          if (a === 'blume' || i % 4 === 0) for (let k = 0; k < 3; k++) g.leaf(m.at(u + r.r(-0.07, 0.07), y + 0.42 + r() * 0.1, zz + r.r(-0.1, 0.1)), 0.12, [0, 1, 0.3], vary(r, a === 'kraut' ? hex(0x9a7ac8) : [S.bl, S.bl2, r.p(FLOWERS)][(i / 4) | 0], 0.12), K.cloth);
        }
      }
  }, [0.6, 1.5]),
  zutat('dachkatze', 'Katze auf dem Dach', 'Tiere', 'first', [0.8, 0.6], [['Schläft', 'schlaf'], ['Sitzt', 'sitz'], ['Ausgestreckt', 'lieg'], ['Zwei Katzen', 'zwei']], (z) => {
    const { g, f, r, S, a } = z;
    if (a === 'schlaf' || a === 'zwei') {
      // Kissen aus Stroh, damit sie auf dem Grat liegt
      g.sphere(f.p(0, 0.0, 0), 0.34, 0.09, 0.26, mal(S.fa, 0.9), 0, 12, 5);
      T.katze(g, f.sub(0, 0.06, 0, r() * 6), r, 'schlaf');
      if (a === 'zwei') T.katze(g, f.sub(0.52, 0.0, 0, r.r(-0.6, 0.6)), z.R(8), 'sitz');
    } else if (a === 'sitz') T.katze(g, f.sub(0, 0, 0, r.r(-0.7, 0.7)), r, 'sitz');
    else T.katze(g, f.sub(0, 0.0, 0, r.is(0.5) ? Math.PI : 0), r, 'lieg');
  }, [0.7, 1.8]),
  zutat('raben', 'Vögel auf dem First', 'Tiere', 'first', [1.6, 0.6], [['Tauben', 'taube'], ['Raben', 'rabe'], ['Spatzen', 'spatz'], ['Eule', 'eule']], (z) => {
    const { g, f, r, a } = z,
      n = a === 'eule' ? 1 : a === 'spatz' ? 6 : a === 'rabe' ? 3 : 4;
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? 0 : ((i + 0.5) / n - 0.5) * 1.6 + r.r(-0.09, 0.09),
        q = f.sub(x, -0.01, 0, r.r(-1.3, 1.3) + (r.is(0.3) ? Math.PI : 0));
      if (a === 'taube') Z.taube(g, gross(q, 1.15), 0, 0, 0, 0, r);
      else if (a === 'rabe') rabe(g, q, r, 1.1);
      else if (a === 'spatz') {
        const c = r.p([hex(0x8a6a48), hex(0x7a5c40), hex(0xa08058)]);
        ast(g, q, [[0, 0.07, -0.15, 0.007, 0.018], [0, 0.055, -0.06, 0.03], [0, 0.055, 0, 0.047], [0, 0.085, 0.04, 0.034], [0, 0.1, 0.05, 0.02]], 7, c);
        g.sphere(q.p(0, 0.112, 0.045), 0.035, 0.034, 0.036, mal(c, 0.85), 0, 7, 5);
        g.sphere(q.p(0, 0.05, 0.03), 0.034, 0.038, 0.028, hex(0xe0cfb0), 0, 6, 4);
        g.cyl({ p: (u, v, w) => q.p(u, 0.108 - w, 0.075 + v) }, 0, 0, 0, 0.012, 0.001, 0.03, 4, hex(0x5a4a3a), 0, false);
        for (const k of [-1, 1]) g.sphere(q.p(k * 0.028, 0.12, 0.062), 0.006, 0.006, 0.006, DARK, 0, 4, 3);
      } else {
        const c = r.p([hex(0x8a6b4a), hex(0xb8a486), hex(0xe0d6c2)]);
        dreh(g, q, [[0.07, 0], [0.15, 0.08], [0.165, 0.22], [0.12, 0.36], [0.14, 0.46], [0.09, 0.57], [0.01, 0.6]], 11, () => vary(r, c, 0.08), { qz: 0.9 });
        for (const k of [-1, 1]) {
          g.sphere(q.p(k * 0.06, 0.46, 0.115), 0.06, 0.06, 0.026, WEISS, 0, 8, 5);
          g.sphere(q.p(k * 0.06, 0.46, 0.137), 0.034, 0.034, 0.016, hex(0xf4b030), 0, 7, 4);
          g.sphere(q.p(k * 0.06, 0.46, 0.151), 0.016, 0.017, 0.008, DARK, 0, 5, 3);
          g.cyl(q, k * 0.095, 0.54, 0, 0.036, 0.002, 0.1, 4, mal(c, 0.8), 0, false);
          g.sphere(q.p(k * 0.15, 0.22, -0.01), 0.04, 0.16, 0.1, mal(c, 0.75), 0, 6, 5);
        }
        g.cyl({ p: (u, v, w) => q.p(u, 0.43 - w, 0.135 + v) }, 0, 0, 0, 0.02, 0.002, 0.055, 4, hex(0xd8902f), 0, false);
      }
    }
  }, [0.7, 1.8]),
  zutat('dachleiter', 'Dachleiter', GD, 'dach', [0.8, 0.4], [['Leiter', 'leiter'], ['Mit Eimer', 'eimer'], ['Laufbrett', 'brett']], (z) => {
    const { g, m, f, r, S, a } = z,
      t = tan(z),
      l = hyp(1, t),
      [sn, cs] = [t / l, 1 / l],
      q = { at: (u, v, o) => m.at(u, v * sn + o * cs, -v * cs + o * sn) },
      L0 = -Math.min(1.3, z.frei[3] * 0.9),
      L1 = Math.min(1.5, z.frei[2] * 0.95);
    if (a === 'brett') {
      const w = 1.5;
      for (const k of [-0.6, 0.6]) {
        g.hx(q, k - 0.025, k + 0.025, -0.1, 0.3, -0.05, 0.075, IRON);
        g.tube(m.at(k, -0.05, 0.05), m.at(k, 0.14, 0.32), 0.014, IRON, 4);
        g.tube(q.at(k, 0.2, 0.05), m.at(k, 0.14, 0.34), 0.012, IRON, 4);
      }
      holz(g, () => [0, 1].forEach((i) => g.hx(m, -w / 2, w / 2, 0.14, 0.18, -0.02 + i * 0.18, 0.15 + i * 0.18, vary(r, S.wc, 0.12))));
      Z.eimer(g, f, 0.4, 0.18, 0.15, r);
      rabe(g, f.sub(-0.35, 0.18, 0.15, r.r(-1, 1)), r, 0.9);
      return;
    }
    for (const k of [-0.2, 0.2]) g.tube(q.at(k, L0, 0.13), q.at(k, L1, 0.13), 0.03, vary(r, S.wc, 0.1), 5);
    for (let v = L0 + 0.12; v < L1 - 0.05; v += 0.28) {
      g.tube(q.at(-0.24, v, 0.135), q.at(0.24, v, 0.135), 0.02, vary(r, S.wc, 0.15), 5);
    }
    for (const v of [L0 + 0.2, L1 - 0.2]) for (const k of [-0.2, 0.2]) g.hx(q, k - 0.018, k + 0.018, v - 0.02, v + 0.02, -0.08, 0.17, IRON);
    if (a === 'eimer') {
      const p = q.at(0.24, 0.15, 0.13),
        e = new Frame(p[0] + 0.02, p[1] - 0.42, p[2] + 0.12);
      g.tube(p, e.p(0, 0.38, 0), 0.01, IRON, 3);
      Z.eimer(g, e, 0, 0, 0, r, PAL.wood[0], 1);
    }
  }),
];
// ---------- First ----------
const AUFFIRST = [
  zutat('dachreiter', 'Dachreiter', GD, 'first', [1.4, 3.6], [['Glocke', 'glocke'], ['Laterne', 'licht'], ['Zwiebel', 'zwiebel'], ['Uhrtürmchen', 'uhr']], (z) => {
    const { g, f, m, r, S, a } = z,
      b = 0.48,
      c = r.is(0.5) ? S.wc : S.pc,
      t = tan(z),
      e = (i) => boxMap(f.sub(Math.sin((i * Math.PI) / 2) * b, 0, Math.cos((i * Math.PI) / 2) * b, (i * Math.PI) / 2)),
      h0 = 0.62,
      h1 = 1.75;
    const k = g.mk;
    g.mk = c === S.wc ? M.wood : M.putz;
    g.hx(m, -b, b, -b * t - 0.3, h0, -b, b, c);
    g.mk = k;
    for (let i = 0; i < 4; i++) {
      const q = e(i);
      holz(g, () => {
        g.hx(q, -b - 0.08, b + 0.08, h0 - 0.05, h0 + 0.07, -0.1, 0.09, vary(r, S.tc, 0.1));
        g.hx(q, -b - 0.06, b + 0.06, h1 - 0.13, h1 + 0.02, -0.12, 0.07, vary(r, S.tc, 0.1));
        g.hx(q, b - 0.1, b + 0.03, i % 2 ? -0.5 : -b * t - 0.3, h1, -0.09, 0.03, vary(r, S.tc, 0.1));
        if (a !== 'uhr') for (const s of [-1, 1]) g.beam(q, s * (b - 0.08), h1 - 0.42, s * (b - 0.36), h1 - 0.1, 0.07, -0.06, 0.02, vary(r, S.tc, 0.1));
      });
      if (a === 'glocke' || a === 'zwiebel') holz(g, () => {
        g.hx(q, -b, b, h0 + 0.36, h0 + 0.42, -0.05, 0.03, vary(r, S.tc, 0.1));
        for (let j = -2; j < 3; j++) g.hx(q, j * 0.15 - 0.018, j * 0.15 + 0.018, h0, h0 + 0.38, -0.03, 0.01, vary(r, S.tc, 0.1));
      });
      else if (a === 'licht') {
        scheibe(g, q, [eckig(-b + 0.08, b - 0.08, h0 + 0.05, h1 - 0.1)], -0.03, P.GLASS, M.raute, 0.35);
        H(g, q, -0.02, 0.02, h0, h1, -0.04, 0.0, S.tc);
      }
    }
    if (a === 'glocke' || a === 'zwiebel') {
      H(g, m, -b, b, h1 - 0.16, h1 - 0.06, -0.05, 0.05, S.tc);
      B2.glocke(g, f.p(0, h1 - 0.12, 0), 0.75);
    } else if (a === 'licht') lampe(g, f.p(0, 1.2, 0), 5);
    else {
      g.mk = M.putz;
      g.hx(m, -b + 0.02, b - 0.02, h0, h1, -b + 0.02, b - 0.02, S.pc);
      g.mk = 0;
      g.uhren = [];
      RT.uhrwerk(g, vor(m, b - 0.02), 0, (h0 + h1) / 2 - 0.02, 0.32, {}, S);
      const q = e(2);
      RT.uhrwerk(g, vor(q, -0.02), 0, (h0 + h1) / 2 - 0.02, 0.32, {}, S);
      RT.zeiger(g);
    }
    if (a === 'zwiebel') {
      const c2 = r.p(KUPFER);
      dreh(g, f, [[0.7, h1], [0.64, h1 + 0.1], [0.46, h1 + 0.24], [0.5, h1 + 0.42], [0.58, h1 + 0.6], [0.52, h1 + 0.82], [0.3, h1 + 1.05], [0.13, h1 + 1.28], [0.05, h1 + 1.55]], 16, () => vary(r, c2, 0.05));
      g.sphere(f.p(0, h1 + 1.6, 0), 0.08, 0.08, 0.08, GOLD, 0, 8, 6);
      g.tube(f.p(0, h1 + 1.55, 0), f.p(0, h1 + 1.95, 0), 0.014, GOLD, 4);
      g.box(f, 0, h1 + 1.8, 0, 0.2, 0.025, 0.025, GOLD);
    } else {
      const G0 = g.gross;
      g.gross = 0.85;
      P.coneRoof(g, f, h1 - 0.02, 0.72, a === 'uhr' ? 1.5 : 1.3, S.k2, S.c2, r, { poly: 4, fl: 0.1 });
      g.gross = G0;
      const y = h1 + (a === 'uhr' ? 1.45 : 1.25);
      g.sphere(f.p(0, y + 0.06, 0), 0.07, 0.1, 0.07, GOLD, 0, 7, 5);
      B2.flag(g, f, 0, y, 0, S.fa, windr(z), { h: 0.85, l: 0.6, w: 0.34 });
    }
  }, [0.5, 1.6]),
  zutat('wetterhahn', 'Wetterfahne', GD, 'first', [1.0, 1.7], [['Hahn', 'hahn'], ['Pfeil', 'pfeil'], ['Schiff', 'schiff'], ['Drache', 'drache'], ['Katze', 'katze'], ['Hexe', 'hexe']], (z) => {
    const { g, f, r, S, a } = z,
      c = r.p([GOLD, GOLD, hex(0x3a3c3e), KUPFER[0]]),
      h = 1.05;
    sattel(z, 0.09, 0.08, S.lt, M.stone, 0.12);
    g.cyl(f, 0, 0.05, 0, 0.05, 0.03, 0.2, 7, IRON);
    g.cyl(f, 0, 0.2, 0, 0.022, 0.018, h - 0.2, 6, IRON);
    g.sphere(f.p(0, 0.3, 0), 0.06, 0.06, 0.06, GOLD, 0, 8, 5);
    // Windrose steht fest
    for (let i = 0; i < 4; i++) {
      const e = f.sub(0, 0.6, 0, (i * Math.PI) / 2);
      g.box(e, 0, 0, 0.16, 0.018, 0.018, 0.32, IRON);
      g.sphere(e.p(0, 0.01, 0.34), 0.035, 0.035, 0.035, i % 2 ? IRON : GOLD, 0, 6, 4);
    }
    const ph = z.R(5)() * 20;
    regt(z, [0, h, 0], (w, e) => {
      const q = { at: (u, v, o) => e.p(u, v, o) },
        fl = (l, k = c, o = 0.014) => {
          // flache Figur aus Vielecken, von beiden Seiten
          for (const p of l) {
            const n = p.length;
            for (let i = 1; i < n - 1; i += 2) {
              const x = [p[0], p[i], p[i + 1], p[Math.min(i + 2, n - 1)]];
              w.quad(...x.map(([u, v]) => q.at(u, v, o)), k);
              w.quad(...[...x].reverse().map(([u, v]) => q.at(u, v, -o)), k);
            }
          }
        };
      w.sphere(e.p(0, 0, 0), 0.04, 0.04, 0.04, GOLD, 0, 7, 5);
      w.box(e, 0, 0.0, 0, 0.72, 0.022, 0.022, IRON);
      if (a !== 'schiff') {
        fl([[[0.34, 0.075], [0.34, -0.055], [0.48, 0.01]]], GOLD);
        fl([[[-0.36, 0.01], [-0.46, 0.09], [-0.34, 0.09], [-0.27, 0.01]], [[-0.36, 0.012], [-0.27, 0.012], [-0.34, -0.07], [-0.46, -0.07]]], GOLD);
      }
      if (a === 'hahn') {
        ast(w, e, [[-0.1, 0.24, 0, 0.03, 0.06], [-0.02, 0.2, 0, 0.045, 0.09], [0.08, 0.24, 0, 0.04, 0.075], [0.13, 0.36, 0, 0.03, 0.04], [0.15, 0.42, 0, 0.026, 0.035]], 8, c);
        w.tube(e.p(0.0, 0.12, 0), e.p(0, 0, 0), 0.012, c, 4);
        w.sphere(e.p(0.155, 0.43, 0), 0.042, 0.042, 0.03, c, 0, 7, 5);
        fl([[[0.19, 0.44], [0.19, 0.41], [0.26, 0.42]]], hex(0xe0a030));
        for (let i = 0; i < 3; i++) w.sphere(e.p(0.115 + i * 0.035, 0.48 + (i === 1 ? 0.015 : 0), 0), 0.02, 0.028, 0.012, ROT, 0, 5, 4);
        for (let i = 0; i < 6; i++) {
          const b = 1.2 + i * 0.32;
          ast(w, e, [[-0.08, 0.24, 0, 0.012, 0.025], [-0.1 + Math.cos(b) * 0.17 - 0.06, 0.26 + Math.sin(b) * 0.2, 0, 0.012, 0.03], [-0.12 + Math.cos(b + 0.45) * 0.27 - 0.07, 0.25 + Math.sin(b + 0.3) * 0.22, 0, 0.006, 0.008]], 5, mal(c, 0.8 + (i % 2) * 0.2));
        }
      } else if (a === 'pfeil') {
        w.arc(q, 0, 0.2, 0.09, 0.115, 0, TAU, 14, -0.012, 0.012, c);
        w.arc(q, 0, 0.2, 0, 0.06, 0, TAU, 10, -0.02, 0.02, GOLD);
        for (let i = 0; i < 8; i++) w.tube(e.p(Math.cos(i * 0.785) * 0.115, 0.2 + Math.sin(i * 0.785) * 0.115, 0), e.p(Math.cos(i * 0.785) * 0.2, 0.2 + Math.sin(i * 0.785) * 0.2, 0), 0.01, c, 3);
      } else if (a === 'schiff') {
        fl([[[-0.34, 0.16], [-0.24, 0.03], [0.24, 0.03], [0.38, 0.17]]], hex(0x7a4a2a));
        w.tube(e.p(0, 0.1, 0), e.p(0, 0.62, 0), 0.012, IRON, 4);
        fl([[[0.02, 0.2], [0.24, 0.2], [0.26, 0.36], [0.02, 0.55]]], c);
        fl([[[-0.02, 0.2], [-0.02, 0.5], [-0.2, 0.22]]], c);
        fl([[[0, 0.62], [0, 0.55], [-0.16, 0.6]]], ROT);
      } else if (a === 'drache') {
        ast(w, e, [[-0.4, 0.2, 0, 0.012], [-0.26, 0.12, 0, 0.03], [-0.1, 0.18, 0, 0.05, 0.06], [0.08, 0.16, 0, 0.055, 0.07], [0.2, 0.26, 0, 0.035], [0.26, 0.38, 0, 0.034], [0.36, 0.38, 0, 0.026], [0.42, 0.36, 0, 0.012]], 7, c);
        for (const s of [-1, 1]) {
          const p = [[0.08, 0.2, s * 0.03], [0.02, 0.5, s * 0.16], [-0.16, 0.42, s * 0.22], [-0.08, 0.2, s * 0.04]].map((x) => e.p(...x));
          w.quad(...p, mal(c, 0.8));
          w.quad(...[...p].reverse(), mal(c, 0.8));
        }
        fl([[[0.24, 0.41], [0.29, 0.41], [0.2, 0.52]]], mal(c, 0.7));
        fl([[[0.42, 0.37], [0.56, 0.42], [0.52, 0.36], [0.57, 0.31]]], ROT);
      } else if (a === 'katze') {
        ast(w, e, [[-0.16, 0.08, 0, 0.04, 0.05], [-0.13, 0.2, 0, 0.05, 0.06], [0.02, 0.26, 0, 0.045, 0.05], [0.12, 0.2, 0, 0.045, 0.055]], 8, hex(0x2a2826));
        for (const x of [-0.16, -0.1, 0.1, 0.15]) w.tube(e.p(x, 0.18, 0), e.p(x, 0.02, 0), 0.02, hex(0x2a2826), 5);
        w.sphere(e.p(0.2, 0.24, 0), 0.062, 0.058, 0.05, hex(0x2a2826), 0, 8, 6);
        for (const s of [-1, 1]) w.cyl(e, 0.19, 0.28, s * 0.03, 0.02, 0.002, 0.055, 4, hex(0x2a2826), 0, false);
        ast(w, e, [[-0.17, 0.18, 0, 0.018], [-0.26, 0.3, 0, 0.018], [-0.2, 0.44, 0, 0.016], [-0.26, 0.5, 0, 0.008]], 5, hex(0x2a2826));
      } else {
        const k = hex(0x2c2a30);
        w.tube(e.p(-0.4, 0.14, 0), e.p(0.34, 0.2, 0), 0.014, hex(0x7a5232), 4);
        fl([[[-0.4, 0.14], [-0.54, 0.2], [-0.56, 0.12], [-0.53, 0.05]]], hex(0xc9a050));
        ast(w, e, [[-0.06, 0.17, 0, 0.07, 0.05], [-0.02, 0.28, 0, 0.05], [0.03, 0.4, 0, 0.03]], 7, k);
        w.sphere(e.p(0.05, 0.44, 0), 0.042, 0.045, 0.042, hex(0xd8b890), 0, 7, 5);
        w.cyl(e, 0.045, 0.465, 0, 0.09, 0.085, 0.015, 9, k);
        w.cyl(e, 0.045, 0.475, 0, 0.05, 0.004, 0.17, 8, k, 0, false);
        fl([[[-0.06, 0.34], [0.0, 0.2], [-0.12, 0.18], [-0.3, 0.26]]], mal(k, 1.3));
        w.tube(e.p(0.02, 0.34, 0), e.p(0.2, 0.2, 0), 0.016, k, 4);
      }
    }, (me, t) => {
      // zeigt gegen den Wind und schwankt
      me.rotation.y = z.wind + Math.PI / 2 + 0.38 * Math.sin(t * 0.31 + ph) + 0.16 * Math.sin(t * 1.13 + ph * 2);
    });
  }, [0.6, 2]),
  zutat('dachfahne', 'Dachfahne', GD, 'first', [1.4, 2.4], [['Fahne', 'fahne'], ['Wimpel', 'wimpel'], ['Zwei Fahnen', 'zwei'], ['Windsack', 'sack']], (z) => {
    const { g, f, r, S, a } = z;
    if (a === 'sack') {
      sattel(z, 0.09, 0.07, S.lt, M.stone, 0.12);
      g.cyl(f, 0, 0, 0, 0.03, 0.022, 1.7, 6, S.wc);
      const e = f.sub(0, 1.62, 0, z.wind);
      g.arc({ at: (u, v, o) => e.p(o + 0.04, v, u) }, 0, 0, 0.13, 0.15, 0, TAU, 10, -0.01, 0.01, IRON);
      const n = 6;
      const von = g.n,
        w = (u, b, R = 0.14 - u * 0.06) => e.p(0.04 + u * 0.95, Math.sin(b) * R - u * u * 0.28, Math.cos(b) * R);
      for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) {
        const [a0, a1] = [(j / 8) * TAU, ((j + 1) / 8) * TAU],
          k = w((i + 0.5) / n, 0, 0);
        g.quad(w(i / n, a0), w((i + 1) / n, a0), w((i + 1) / n, a1), w(i / n, a1), i % 2 ? LEINEN : S.fa, K.cloth, k);
      }
      // flattert wie eine Fahne: am Ring fest, am Ende am meisten
      for (let i = von * 4; i < g.n * 4; i++) {
        const u = ((i >> 2) - von) / (n * 8);
        g.D[1].set([...e.p(0.04, 0, 0), 5 + 0.55 * Math.min(1, (Math.floor(u * n) + (i % 4 === 1 || i % 4 === 2 ? 1 : 0)) / n)], i * 4);
      }
      g.sphere(f.p(0, 1.74, 0), 0.05, 0.05, 0.05, GOLD, 0, 7, 5);
      return;
    }
    for (const x of a === 'zwei' ? [-0.7, 0.7] : [0]) {
      const e = f.sub(x, 0, 0);
      sattel({ ...z, m: boxMap(e) }, 0.09, 0.07, S.lt, M.stone, 0.12);
      if (a === 'fahne') B2.flag(g, e, 0, -0.1, 0, S.fa, windr(z), { h: 2.3, l: 1.3, w: 0.7 });
      else if (a === 'zwei') B2.flag(g, e, 0, -0.1, 0, x < 0 ? S.fa : S.fb, windr(z), { h: 1.7, l: 0.9, w: 0.46 });
      else {
        g.cyl(e, 0, -0.1, 0, 0.032, 0.02, 2.2, 6, S.wc);
        g.sphere(e.p(0, 2.13, 0), 0.055, 0.055, 0.055, GOLD, 0, 7, 5);
        const w = e.sub(0, 1.78, 0, z.wind);
        B2.cloth(g, (u, v) => w.p(0.03 + u * 1.5, (0.5 - v) * 0.42 * (1 - u * 0.94) + 0.1, 0.05 * Math.sin(u * 6) * u), 9, 3, (i) => (i > 1 && i < 4 ? LEINEN : S.fa), w.p(0.03, 0.1, 0), (u) => u);
      }
    }
  }, [0.5, 1.8]),
  zutat('firstziegel', 'Firstschmuck', GD, 'first', [2.4, 0.7], [['Kämme', 'kamm'], ['Kugeln', 'kugel'], ['Eisenspitzen', 'eisen'], ['Lilien', 'lilie'], ['Pferdeköpfe', 'pferd']], (z) => {
    const { g, m, f, r, S, a } = z,
      w = 2.4,
      c = S.k2 === 'schindel' ? S.wc : S.c2,
      t = Math.min(1.3, tan(z));
    if (a === 'pferd') {
      // gekreuzte Giebelbretter mit Pferdeköpfen
      for (const k of [-1, 1]) {
        const q = { at: (u, v, o) => f.p(k * o * 0.5, v, u * k) };
        holz(g, () => {
          g.beam(q, -0.62, -0.62 * t + 0.03, 0.16, 0.36, 0.17, 0.03, 0.12, vary(r, S.wc, 0.08));
          g.beam(q, 0.13, 0.33, 0.36, 0.64, 0.17, 0.03, 0.12, vary(r, S.wc, 0.08));
          g.beam(q, 0.33, 0.62, 0.56, 0.5, 0.13, 0.03, 0.12, vary(r, S.wc, 0.08));
          g.hq(q, 0.24, 0.31, 0.25, 0.27, 0.68, 0.8, 0.04, 0.11, S.wc);
        });
        g.sphere(q.at(0.37, 0.62, 0.12), 0.02, 0.02, 0.02, DARK, 0, 5, 3);
      }
      return;
    }
    // Sattel aus Ziegeln
    const N = 8;
    for (let i = 0; i < N; i++) for (const k of [-1, 1]) {
      const [x0, x1] = [-w / 2 + (i * w) / N, -w / 2 + ((i + 1) * w) / N + 0.03],
        y = i % 2 ? 0.05 : 0.06;
      g.mk = M.tile;
      g.hex8([f.p(x0, -0.16 * t - 0.03, k * 0.17), f.p(x1, -0.16 * t - 0.03, k * 0.17), f.p(x1, y - 0.05, 0), f.p(x0, y - 0.05, 0), f.p(x0, -0.16 * t + 0.04, k * 0.19), f.p(x1, -0.16 * t + 0.04, k * 0.19), f.p(x1, y + 0.02, 0), f.p(x0, y + 0.02, 0)], vary(r, c, 0.12));
      g.mk = 0;
    }
    const n = a === 'kugel' ? 5 : a === 'eisen' ? 13 : 9;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / n,
        q = boxMap(f.sub(x, 0.05, 0));
      if (a === 'kamm') {
        const k = vary(r, c, 0.1);
        g.hq(q, -0.11, 0.11, -0.07, 0.07, 0, 0.16, -0.035, 0.035, k);
        g.arc(q, 0, 0.17, 0, 0.09, 0, TAU, 9, -0.03, 0.03, k);
      } else if (a === 'kugel') {
        g.cyl(f, x, 0.04, 0, 0.08, 0.05, 0.12, 8, S.lt);
        g.sphere(f.p(x, 0.25, 0), 0.11, 0.115, 0.11, i % 2 ? S.lt : GOLD, 0, 10, 7);
      } else if (a === 'eisen') {
        g.tube(f.p(x, 0, 0), f.p(x, 0.4 + (i % 2) * 0.12, 0), 0.013, IRON, 4);
        g.cyl(f, x, 0.4 + (i % 2) * 0.12, 0, 0.032, 0.001, 0.1, 5, i % 2 ? GOLD : IRON);
        if (i < n - 1) g.arc(q, w / n / 2, 0.2, 0.055, 0.075, 0, TAU, 9, -0.01, 0.01, IRON);
      } else {
        g.hx(q, -0.018, 0.018, 0, 0.3, -0.015, 0.015, IRON);
        g.hq(q, -0.035, 0.035, -0.003, 0.003, 0.26, 0.42, -0.018, 0.018, GOLD);
        for (const k of [-1, 1]) g.arc(q, k * 0.065, 0.25, 0.035, 0.06, k > 0 ? -1.4 : 1.6, k > 0 ? 3 : 6, 7, -0.014, 0.014, GOLD);
        g.hx(q, -0.07, 0.07, 0.19, 0.22, -0.02, 0.02, GOLD);
      }
    }
    if (a === 'eisen') for (const y of [0.12, 0.29]) g.tube(f.p(-w / 2, y, 0), f.p(w / 2, y, 0), 0.011, IRON, 4);
  }, [0.6, 1.8]),
  zutat('drachenkopf', 'Drachenkopf', GD, 'first', [1.4, 1.4], [['Drache', 'drache'], ['Speit Rauch', 'feuer'], ['Schlange', 'schlange'], ['Widder', 'widder']], (z) => {
    const { g, f, r, S, a } = z,
      d = r.is(0.5) ? 1 : -1,
      e = f.sub(0, 0, 0, d > 0 ? Math.PI / 2 : -Math.PI / 2), // schaut den First entlang
      c = r.p([vary(r, S.wc, 0.1), KUPFER[0], hex(0x4f7a52), hex(0x8a4a30)]),
      hell = mixc(c, hex(0xf0d890), 0.45),
      zu = tan(z) * 0.24;
    // Kragen sitzt auf dem First
    holz(g, () => g.hx(z.m, -0.32, 0.32, -zu - 0.24, 0.07, -0.24, 0.24, vary(r, S.tc, 0.1)));
    if (a === 'widder') {
      ast(g, e, [[0, 0, -0.25, 0.16, 0.12], [0, 0.18, -0.05, 0.17, 0.18], [0, 0.42, 0.08, 0.14, 0.15], [0, 0.6, 0.16, 0.13], [0, 0.56, 0.36, 0.09, 0.09], [0, 0.5, 0.48, 0.06, 0.05]], 10, (i) => vary(r, c, 0.05));
      for (const k of [-1, 1]) {
        const p = [];
        for (let i = 0; i <= 9; i++) {
          const b = 1.4 - i * 0.62,
            R = 0.2 - i * 0.012;
          p.push([k * (0.09 + i * 0.022), 0.62 + Math.sin(b) * R - 0.06, 0.02 + Math.cos(b) * R - 0.02, 0.062 - i * 0.0055]);
        }
        ast(g, e, p, 7, (i) => (i % 2 ? hell : mal(hell, 0.8)));
        g.sphere(e.p(k * 0.1, 0.63, 0.25), 0.024, 0.024, 0.024, DARK, 0, 5, 4);
      }
      return;
    }
    const sl = a === 'schlange',
      hals = sl ? [[0, 0.02, -0.5, 0.05], [0, 0.1, -0.3, 0.1], [0.06, 0.16, -0.05, 0.13], [-0.04, 0.38, 0.1, 0.12], [0, 0.66, 0.02, 0.1], [0, 0.88, 0.08, 0.1], [0, 0.95, 0.22, 0.13, 0.085], [0, 0.9, 0.42, 0.07, 0.045]] : [[0, 0, -0.42, 0.13], [0, 0.12, -0.15, 0.17], [0, 0.36, 0.06, 0.15], [0, 0.64, 0.12, 0.12], [0, 0.84, 0.22, 0.12], [0, 0.9, 0.38, 0.13, 0.11], [0, 0.88, 0.58, 0.09, 0.07], [0, 0.9, 0.74, 0.065, 0.05]];
    ast(g, e, hals, 10, (i) => vary(r, i % 2 ? c : mal(c, 0.88), 0.05));
    if (sl) {
      g.tube(e.p(0, 0.88, 0.45), e.p(0, 0.86, 0.6), 0.012, ROT, 4);
      for (const k of [-1, 1]) {
        g.tube(e.p(0, 0.86, 0.6), e.p(k * 0.05, 0.84, 0.7), 0.009, ROT, 4);
        g.sphere(e.p(k * 0.09, 0.99, 0.28), 0.026, 0.026, 0.026, GOLD, 0, 6, 4);
      }
      return;
    }
    ast(g, e, [[0, 0.78, 0.34, 0.085], [0, 0.72, 0.55, 0.06, 0.035], [0, 0.73, 0.68, 0.035, 0.02]], 8, mal(c, 0.85));
    for (let i = 0; i < 6; i++) {
      const [x, y, zz] = [0, [0.2, 0.4, 0.62, 0.8, 0.96, 1.0][i], [-0.32, -0.12, -0.03, 0.06, 0.2, 0.36][i]];
      g.cyl(e, x, y - 0.03, zz, 0.05, 0.003, 0.15, 4, hell, 0, false);
    }
    for (const k of [-1, 1]) {
      ast(g, e, [[k * 0.08, 0.95, 0.3, 0.035], [k * 0.14, 1.08, 0.14, 0.028], [k * 0.13, 1.16, -0.04, 0.004]], 6, hell);
      g.sphere(e.p(k * 0.095, 0.95, 0.47), 0.034, 0.034, 0.034, hex(0xf0b030), K.glow, 7, 5);
      g.sphere(e.p(k * 0.115, 0.95, 0.485), 0.012, 0.026, 0.014, DARK, 0, 5, 3);
      g.sphere(e.p(k * 0.04, 0.945, 0.76), 0.018, 0.014, 0.014, DARK, 0, 5, 3);
      for (let i = 0; i < 3; i++) g.cyl({ p: (x, y, q) => e.p(x, 0.83 - y, q) }, k * 0.055, 0, 0.5 + i * 0.08, 0.015, 0.001, 0.05, 4, WEISS, 0, false);
      const p = [[k * 0.12, 0.72, 0.2], [k * 0.36, 0.95, 0.02], [k * 0.3, 0.66, 0.0], [k * 0.12, 0.55, 0.12]].map((x) => e.p(...x));
      g.quad(...p, mal(c, 0.8));
      g.quad(...[...p].reverse(), mal(c, 0.72));
    }
    ast(g, e, [[0, 0.8, 0.55, 0.03, 0.012], [0, 0.79, 0.78, 0.024, 0.01], [0, 0.74, 0.86, 0.006]], 5, ROT);
    if (a === 'feuer') g.out.smoke.push(e.p(0, 0.95, 0.85));
  }, [0.6, 1.8]),
];
export const DACH = [...GAUBEN, ...AUFDACH, ...AUFFIRST];
