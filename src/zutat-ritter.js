// Detailmodus, Katalog der Ritter: Rüstkammer, Turnierplatz und Wache. Alles trägt die Farben der Burg, an der es steht (z.S.wa, siehe wappenfarben).
import { PAL } from './parts.js';
import { rng } from './util.js';
import * as L from './zutat-leute.js';
import { eigen, klinge } from './zutat-zunft.js';
const { T, STAHL, LEDER, STROH, kug, stab, brett, klotz, rahm, kipp, neige, pfahl, tisch, hocker, becher, flamme, kerze, schlaegt, mann, helm, maus } = L,
  { HO, K, IRON, GOLD, DARK, SEIL, ROT, WEISS, hex, vary, lerp, TAU, mal, mixc, boxMap, H, holz, steinig, auf, lampe, ast, dreh, gross, katze, stoneC, balken, schwing } = T;
const GR = 'Ritter',
  BURG = 'keep tower wall fort fest schloss',
  BEIN = hex(0xe8dcc0);
// Die Farben und das Zeichen einer Burg, dieselben wie auf ihren Fahnen. Burgen würfeln wie ihr Bau, alle anderen für sich
export function wappenfarben(it) {
  const P = PAL.paint;
  let n = 0,
    fa = it.fa ? it.fa - 1 : -1;
  if (it.t === 'fort' || it.t === 'fest') {
    const s = rng(it.seed, 3);
    if (!it.sc) s.i(5);
    if (!it.rk) s();
    s.i(5);
    n = s.i(7);
  } else if (it.t === 'schloss') {
    const s = rng(it.seed, 5);
    s(), s(), s();
    if (!it.sc) s();
    if (!it.wc) s();
    n = s.i(7);
  } else if (it.t === 'keep' || it.t === 'tower') {
    const s = rng(it.seed, 1);
    if (it.t === 'tower') s();
    s.i(5);
    n = s.i(7);
  } else if (it.t === 'wall') n = (it.seed || 0) % 7;
  else n = rng(it.seed || 1, 97).i(7);
  return { a: P[fa >= 0 ? fa : n], b: P[(n + 3) % 7], z: (it.seed || 0) % 6 };
}
const wa = (z) => z.S.wa || ((n) => ({ a: PAL.paint[n], b: PAL.paint[(n + 3) % 7], z: n % 6 }))(z.R(77).i(7)),
  hell = (c) => (0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2] > 0.35 ? DARK : GOLD);
// Zeichen auf Schild, Fahne und Rock: Kreuz, Turm, Stern, Lilie, Schlüssel, Löwentatze
function zeichen(g, m, s, k, c) {
  const x = (u0, u1, v0, v1) => g.hx(m, u0 * s, u1 * s, v0 * s, v1 * s, 0, 0.012, c),
    b = (a, d, e, f, w) => g.beam(m, a * s, d * s, e * s, f * s, w * s, 0, 0.012, c),
    r = (u, v, R) => g.arc(m, u * s, v * s, 0, R * s, 0, TAU, 6, 0, 0.012, c);
  if (k === 0) x(-0.12, 0.12, -0.6, 0.6), x(-0.5, 0.5, -0.02, 0.22);
  else if (k === 1) {
    x(-0.3, 0.3, -0.5, 0.25);
    for (const u of [-0.4, -0.1, 0.2]) x(u, u + 0.2, 0.25, 0.5);
  } else if (k === 2) for (let i = 0; i < 5; i++) b(0, 0, Math.sin(i * 1.257) * 0.55, Math.cos(i * 1.257) * 0.55, 0.22);
  else if (k === 3) x(-0.08, 0.08, -0.55, 0.55), b(-0.05, -0.1, -0.4, 0.3, 0.16), b(0.05, -0.1, 0.4, 0.3, 0.16), x(-0.28, 0.28, -0.18, -0.06);
  else if (k === 4) g.arc(m, 0, 0.32 * s, 0.1 * s, 0.24 * s, 0, TAU, 8, 0, 0.012, c), x(-0.07, 0.07, -0.55, 0.12), x(0.07, 0.3, -0.55, -0.42), x(0.07, 0.24, -0.32, -0.2);
  else r(0, -0.2, 0.3), r(-0.32, 0.12, 0.14), r(0, 0.3, 0.15), r(0.32, 0.12, 0.14);
}
// Schild, Mitte (0, 0), Höhe 2 s. form: dreieck | rund | lang
function schild(g, m, s, w, form = 'dreieck', teil = 0) {
  const f = (i, n) => (teil === 0 ? (i < n / 2 ? w.a : w.b) : teil === 1 ? w.a : i % 2 ? w.a : WEISS);
  if (form === 'rund') {
    let i = 0;
    g.arc(m, 0, 0, 0, 0.8 * s, 0, TAU, 12, 0, 0.03, () => f(i++ % 12, 12));
    g.arc(m, 0, 0, 0.8 * s, 0.9 * s, 0, TAU, 12, -0.01, 0.045, IRON);
    g.sphere(m.at(0, 0, 0.03), 0.2 * s, 0.2 * s, 0.07, STAHL, 0, 7, 4);
    return;
  }
  const n = 6,
    B = form === 'lang' ? 0.62 : 0.8,
    u = (i) => (i / 3 - 1) * B * s,
    unten = (t) => (form === 'lang' ? -1.15 : -0.95) * s * Math.sqrt(Math.max(0.02, 1 - Math.pow(Math.abs(t), 1.7))) - 0.0,
    wb = (t) => 0.05 * s * (1 - t * t) + 0.012;
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / 3 - 1, (i + 1) / 3 - 1],
      [y0, y1] = [unten(a), unten(b)],
      top = 0.8 * s;
    g.hex8([m.at(u(i), y0, 0), m.at(u(i + 1), y1, 0), m.at(u(i + 1), top, 0), m.at(u(i), top, 0), m.at(u(i), y0, wb(a)), m.at(u(i + 1), y1, wb(b)), m.at(u(i + 1), top, wb(b)), m.at(u(i), top, wb(a))], f(i, n));
    g.beam(m, u(i), y0, u(i + 1), y1, 0.05 * s + 0.008, 0, wb(0) + 0.006, IRON);
  }
  g.beam(m, u(0), 0.8 * s, u(6), 0.8 * s, 0.05 * s + 0.008, 0, wb(0) + 0.006, IRON);
  zeichen(g, { at: (x, y, o) => m.at(x, y + 0.05 * s, 0.05 * s + 0.012 + o) }, 0.5 * s, w.z, teil === 2 ? w.a : hell(teil === 0 ? mixc(w.a, w.b, 0.5) : w.a));
}
const knappe = (z, e, w, o = {}) => mann(z, e, { art: 'rock', c: w.a, c2: w.b, hut: 'haar', zeichen: (g, m, s) => zeichen(g, m, s * 0.7, w.z, GOLD), ...o }),
  // Banner, hängend von (0, 0) nach unten, weht leicht
  tuch = (z, e, b, h, w, spitz = 1) => {
    const { g } = z,
      n = g.n,
      m = boxMap(e);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const u0 = (i / 4 - 0.5) * b,
        u1 = u0 + b / 4,
        y = (u, v) => -v * h - (spitz && v === 1 ? Math.abs(u / b) * -h * 0.22 : 0);
      for (const o of [0.008, -0.008]) {
        const q = [m.at(u0, y(u0, (j + 1) / 4), o), m.at(u1, y(u1, (j + 1) / 4), o), m.at(u1, y(u1, j / 4), o), m.at(u0, y(u0, j / 4), o)];
        g.quad(...(o > 0 ? q : q.reverse()), j === 0 ? GOLD : i < 2 ? w.a : w.b, K.solid);
      }
    }
    zeichen(g, { at: (u, v, o) => m.at(u, -h * 0.5 + v, 0.012 + o) }, b * 0.42, w.z, GOLD);
    schwing(g, n, e.p(0, 0, 0), h, 0.3);
  },
  speer = (g, e, h, c = PAL.wood[2]) => (stab(g, e, [0, 0, 0], [0, h, 0], 0.02, c), g.cyl(e, 0, h, 0, 0.034, 0.002, 0.2, 4, STAHL)),
  // Streitross mit Decke in den Farben der Burg
  ross = (z, e, w, o = {}) => {
    const { g, r } = z,
      { kopf, y, L: Lh, R } = L.vier(g, e, r, { c: o.c || r.p([hex(0x5a3a26), hex(0xd8d0c4), hex(0x2e2624), hex(0x8a5a34)]), b: hex(0x9a8878), L: 0.62, H: 0.98, R: 0.27, hals: [0.52, 0.3], k: 0.125, sn: 0.27, ohr: 0.12, nick: 0.8, bein: 0.062, schweif: 'quaste', ...o });
    for (let i = 0; i < 6; i++) g.leaf(e.p(0, y + 0.3 + i * 0.075, Lh * 0.72 + i * 0.035), 0.2, [0, 1, -0.6], hex(0x2e2420), K.solid);
    if (o.decke !== 0) for (const s of [-1, 1]) for (const [z0, z1, c] of [[-Lh * 1.02, -0.05, w.a], [-0.05, Lh * 0.95, w.b]]) {
      const p = (x, v, q) => e.p(s * x, v, q);
      g.hex8([p(0.03, y + R * 1.12, z0), p(0.03, y + R * 1.12, z1), p(R * 0.95, y + R * 0.55, z1), p(R * 0.95, y + R * 0.55, z0), p(0.03, y + R * 1.22, z0), p(0.03, y + R * 1.22, z1), p(R * 1.12, y + R * 0.6, z1), p(R * 1.12, y + R * 0.6, z0)], c);
      g.hex8([p(R * 1.02, 0.52, z0), p(R * 1.02, 0.52, z1), p(R * 0.95, y + R * 0.6, z1), p(R * 0.95, y + R * 0.6, z0), p(R * 1.14, 0.52, z0), p(R * 1.14, 0.52, z1), p(R * 1.12, y + R * 0.6, z1), p(R * 1.12, y + R * 0.6, z0)], c);
      klotz(g, e, s * R * 1.08 - 0.03, s * R * 1.08 + 0.03, 0.49, 0.55, z0, z1, GOLD);
      if (z1 < 0) zeichen(g, { at: (u, v, q) => p(R * 1.14 + q, 0.86 + v, (z0 + z1) / 2 + u * -s) }, 0.17, w.z, GOLD);
    }
    ast(g, kopf, [[-0.1, 0.05, 0.05, 0.012], [0, 0.13, 0.03, 0.014], [0.1, 0.05, 0.05, 0.012]], 4, w.a);
    return { kopf, y };
  };
export const RITTER = [
  // ---------- Rüstkammer ----------
  eigen(BURG + ' wacht', 'ruestung', 'Rüstung', GR, 'boden', [1.0, 1.9], [['Auf dem Ständer', 'stand'], ['Mit Lanze', 'wache'], ['Maus im Helm', 'maus']], (z) => {
    const { g, r, S, a } = z,
      w = wa(z),
      e = auf(z, 0, 0, 0, 0.3);
    if (a === 'maus') {
      g.cyl(e, 0, -0.1, 0, 0.26, 0.24, 0.55, 11, hex(0x6e5a44));
      helm(g, gross(neige(kipp(e.sub(0, 0.55, 0, 0.3), -0.25), 0.2), 1.5), r, w.a);
      const f = e.sub(0.42, 0, 0.25, 0.4);
      helm(g, gross(kipp(auf(z, 0.42, 0.25, 0.4, 0.1).sub(0, 0.18, -0.12), 1.4), 1.3), r, w.b);
      maus(g, f.sub(0.02, 0.02, 0.17), r, 1.2);
      return;
    }
    holz(g, () => (g.hx(boxMap(e), -0.32, 0.32, -0.15, 0.12, -0.28, 0.28, S.tc), g.hx(boxMap(e), -0.04, 0.04, 0.1, 0.9, -0.05, 0.03, S.wc)));
    const q = e.sub(0, 0.12, 0);
    mann(z, q, { art: a === 'wache' ? 'rock' : 'ruestung', c: w.a, c2: w.b, hut: 'helm', zier: w.a, bein: STAHL, haut: mal(STAHL, 0.75), zeichen: (g, m, s) => zeichen(g, m, s * 0.8, w.z, GOLD), re: [0.3, a === 'wache' ? 1.15 : 0.98, 0.2], li: [-0.14, 0.98, 0.26] });
    if (a === 'wache') {
      speer(g, q.sub(0.33, 0, 0.22), 2.0);
      schild(g, { at: (u, v, o) => q.p(-0.24 + u, 0.5 + v, 0.28 + o) }, 0.32, w);
    } else klinge(g, neige(q.sub(-0.02, 1.02, 0.27), Math.PI), 0.85);
  }, [0.7, 1.4]),
  eigen(BURG + ' wacht turnier', 'waffen', 'Waffenständer', GR, 'boden', [1.7, 1.8], [['Speere und Schwerter', 'speer'], ['Bögen und Pfeile', 'bogen'], ['Streitäxte', 'axt']], (z) => {
    const { g, r, S, a } = z,
      w = wa(z),
      e = auf(z, 0, 0, 0, 0.55);
    for (const x of [-0.7, 0.7]) for (const s of [-1, 1]) balken(g, e, [x, -0.2, s * 0.28], [x, 1.1, s * 0.05], 0.065, 0.065, S.tc);
    for (const [y, d] of [[0.3, 0.2], [1.02, 0.08]]) brett(g, e, -0.78, 0.78, y, y + 0.07, d - 0.03, d + 0.03, S.wc);
    const q = (x) => kipp(e.sub(x, 0, 0.32), 0.22);
    if (a === 'speer') {
      for (let i = 0; i < 4; i++) speer(g, q(-0.58 + i * 0.17), 1.75 + (i % 2) * 0.12);
      for (let i = 0; i < 3; i++) klinge(g, neige(q(0.18 + i * 0.2).sub(0, 1.0, 0), Math.PI), 0.9);
    } else if (a === 'bogen') {
      for (let i = 0; i < 4; i++) {
        const m = boxMap(q(-0.56 + i * 0.24).sub(-0.25, 0.75, 0));
        holz(g, () => g.arc(m, 0, 0, 0.78, 0.81, -1.05, 1.05, 8, -0.014, 0.014, vary(r, PAL.wood[2], 0.15)));
        g.beam(m, 0.4, -0.69, 0.4, 0.69, 0.008, -0.004, 0.004, WEISS);
      }
      const k = auf(z, 0.5, 0.42, 0, 0.1);
      g.cyl(k, 0, 0, 0, 0.12, 0.15, 0.45, 9, LEDER);
      g.cyl(k, 0, 0.38, 0, 0.152, 0.155, 0.05, 9, w.a, 0, false);
      for (let i = 0; i < 9; i++) {
        const b = i * 2.4,
          p = [Math.sin(b) * 0.09, 0.66 + (i % 3) * 0.03, Math.cos(b) * 0.09];
        stab(g, k, [p[0] * 0.8, 0.4, p[2] * 0.8], p, 0.007, PAL.wood[2], 3);
        for (const c of [0, 1]) g.leaf(k.p(...p), 0.1, [c, 0.2, 1 - c], i % 2 ? w.a : WEISS, K.solid);
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const k = q(-0.52 + i * 0.34),
          m = boxMap(k);
        stab(g, k, [0, 0, 0], [0, 1.35, 0], 0.022, PAL.wood[2]);
        for (const s of i % 2 ? [1] : [-1, 1]) g.hq(m, s * 0.02, s * 0.16, s * 0.02, s * 0.2, 1.1, 1.36, -0.012, 0.012, STAHL), g.hq(m, s * 0.14, s * 0.2, s * 0.18, s * 0.2, 1.06, 1.4, -0.006, 0.006, mal(STAHL, 1.3));
        g.cyl(k, 0, 1.35, 0, 0.025, 0.004, 0.12, 5, STAHL);
      }
    }
    schild(g, { at: (u, v, o) => kipp(auf(z, a === 'bogen' ? -0.35 : 0.62, 0.42, 0, 0.1), 0.3).p(u, 0.3 + v, o) }, 0.3, w, a === 'axt' ? 'rund' : 'dreieck', 1);
  }, [0.6, 1.5]),
  eigen(BURG + ' wacht turnier zunfthaus', 'schildwand', 'Schilde', GR, 'wand', [1.8, 1.4, -0.7], [['Reihe', 'reihe'], ['Gekreuzte Schwerter', 'kreuz'], ['Rundschilde', 'rund']], (z) => {
    const { g, m, a } = z,
      w = wa(z);
    const e = rahm((x, y, o) => m.at(x, y, o)),
      nagel = (u, v) => g.tube(m.at(u, v, -0.1), m.at(u, v, 0.09), 0.02, IRON, 5);
    if (a === 'reihe') {
      H(g, m, -0.95, 0.95, 0.42, 0.5, -0.14, 0.07, z.S.tc);
      for (let i = 0; i < 3; i++) {
        nagel(-0.62 + i * 0.62, 0.44);
        schild(g, { at: (u, v, o) => m.at(-0.62 + i * 0.62 + u, 0.05 + v - (i === 1 ? 0.06 : 0), 0.08 + o) }, i === 1 ? 0.4 : 0.32, i === 1 ? w : { a: w.b, b: w.a, z: (w.z + 1 + i) % 6 }, i === 1 ? 'dreieck' : 'lang', i === 1 ? 0 : i ? 2 : 1);
      }
    } else if (a === 'kreuz') {
      for (const s of [-1, 1]) klinge(g, neige(e.sub(s * 0.55, -0.42, 0.07 + s * 0.012), s * 0.9), 1.4);
      schild(g, { at: (u, v, o) => m.at(u, v, 0.1 + o) }, 0.34, w);
      nagel(-0.2, 0.05), nagel(0.2, 0.05);
      helm(g, e.sub(0, 0.42, 0.14), z.r, w.a);
    } else for (let i = 0; i < 5; i++) {
      const [u, v] = [(i < 3 ? -0.64 : -0.32) + (i % 3) * 0.64, i < 3 ? 0.24 : -0.3];
      nagel(u, v);
      schild(g, { at: (x, y, o) => m.at(u + x, v + y, 0.07 + o) }, 0.33, i % 2 ? { a: w.b, b: WEISS } : w, 'rund', i % 3 === 2 ? 2 : 0);
    }
  }, [0.6, 1.8]),
  eigen(BURG + ' wacht', 'helmbrett', 'Helme und Kettenhemd', GR, 'wand', [1.5, 1.3, -0.7], [['Helme', 'helm'], ['Kettenhemd', 'kette'], ['Handschuhe und Sporen', 'sporen']], (z) => {
    const { g, m, r, S, a } = z,
      w = wa(z),
      e = rahm((x, y, o) => m.at(x, y, o));
    H(g, m, -0.72, 0.72, a === 'helm' ? -0.12 : 0.42, a === 'helm' ? -0.06 : 0.5, -0.14, a === 'helm' ? 0.32 : 0.08, vary(r, S.tc, 0.1));
    if (a === 'helm') {
      for (const s of [-1, 1]) g.hq(m, s * 0.55 - 0.03, s * 0.55 + 0.03, s * 0.55 - 0.03, s * 0.55 + 0.03, -0.4, -0.12, -0.1, 0.08, S.tc);
      helm(g, gross(e.sub(-0.46, -0.02, 0.17), 1.05), r, w.a);
      helm(g, gross(e.sub(0, -0.13, 0.17), 1.05), r, 0, { art: 'huelle' });
      helm(g, gross(e.sub(0.46, -0.13, 0.17), 1.05), r, 0, { art: 'nasal' });
      for (let i = 0; i < 3; i++) g.beam(m, -0.46 + i * 0.46, -0.12, -0.46 + i * 0.46, -0.32, 0.18, 0.1, 0.13, i === 1 ? w.b : w.a);
    } else if (a === 'kette') {
      const c = () => vary(r, mal(STAHL, 0.8), 0.14);
      stab(g, e, [-0.5, 0.36, 0.14], [0.5, 0.36, 0.14], 0.022, S.wc);
      for (const s of [-1, 1]) stab(g, e, [s * 0.35, 0.45, 0.06], [s * 0.35, 0.36, 0.14], 0.012, IRON, 4);
      for (let j = 0; j < 7; j++) {
        const b0 = j < 2 ? 0.46 - j * 0.02 : 0.27 + (j - 2) * 0.012;
        for (let i = 0; i < 6; i++) g.hx(m, -b0 + (i * b0) / 3, -b0 + ((i + 1) * b0) / 3 - 0.005, 0.28 - j * 0.115, 0.39 - j * 0.115, 0.1, 0.17 + (i % 2) * 0.006, c());
      }
      g.arc(m, 0, 0.4, 0, 0.1, Math.PI, TAU, 5, 0.165, 0.182, DARK);
      g.beam(m, -0.3, -0.12, 0.3, -0.12, 0.05, 0.17, 0.19, LEDER);
    } else for (const s of [-1, 1]) {
      const q = e.sub(s * 0.4, 0.0, 0.12);
      stab(g, q, [0, 0.45, -0.06], [0, 0.3, 0.02], 0.01, SEIL, 3);
      ast(g, q, [[0, 0.3, 0, 0.1, 0.075], [0, 0.12, 0, 0.055, 0.045], [0, 0.02, 0, 0.065, 0.045], [0, -0.06, 0, 0.055, 0.035]], 7, (i) => (i ? STAHL : w.a));
      for (let i = 0; i < 4; i++) stab(g, q, [-0.045 + i * 0.03, -0.05, 0], [-0.05 + i * 0.034, -0.17 + Math.abs(i - 1.5) * 0.02, 0.01], 0.014, STAHL, 4);
      stab(g, q, [-s * 0.05, 0.02, 0], [-s * 0.12, -0.07, 0.02], 0.015, STAHL, 4);
      const k = { at: (u, v, o) => m.at(s * 0.12 + u, 0.12 + v, 0.12 + o) };
      g.arc(k, 0, 0, 0.06, 0.08, Math.PI * 0.05, Math.PI * 0.95 + 0, 6, -0.012, 0.012, GOLD);
      g.beam(k, 0, 0.08, 0, 0.15, 0.018, -0.008, 0.008, GOLD);
      for (let i = 0; i < 6; i++) g.beam(k, 0, 0.17, Math.cos(i * 1.05) * 0.05, 0.17 + Math.sin(i * 1.05) * 0.05, 0.014, -0.005, 0.005, GOLD);
      g.beam(k, 0, 0.17, 0, 0.32, 0.01, -0.02, -0.01, LEDER);
    }
  }, [0.6, 1.6]),
  eigen(BURG + ' wacht turnier smithy', 'knappe', 'Knappe bei der Arbeit', GR, 'boden', [1.6, 1.6], [['Putzt die Rüstung', 'putzt'], ['Schärft das Schwert', 'schaerft'], ['Trägt den Helm', 'traegt']], (z) => {
    const { g, r, S, a } = z,
      w = wa(z),
      e = auf(z, 0, 0, 0, 0.5);
    if (a === 'putzt') {
      tisch(z, e.sub(0, 0, 0.18), 1.25, 0.55, 0.72);
      const t = e.sub(0, 0.72, 0.18);
      ast(g, neige(t.sub(0.28, 0.1, 0.05), -1.5), [[0, -0.22, 0, 0.13, 0.1], [0, 0, 0, 0.15, 0.12], [0, 0.18, 0, 0.17, 0.1], [0, 0.25, 0, 0.08]], 9, () => vary(r, STAHL, 0.05)); // Brustpanzer
      helm(g, t.sub(-0.4, 0.04, 0.06, 0.4), r, w.a);
      knappe(z, e.sub(0, 0, -0.35), w, { re: [0.24, 1.08, 0.42], li: [-0.1, 1.02, 0.4], nick: 0.3, schlag: { arm: 're', achse: 'z', hub: (t) => 0.13 * Math.sin(t * 5), was: (g, q) => kug(g, q, 0, -0.04, 0.03, 0.07, 0.035, 0.06, WEISS, 6, 3) } });
      schild(g, { at: (u, v, o) => kipp(auf(z, 0.55, 0.55, 0.2, 0.1), 0.35).p(u, 0.3 + v, o) }, 0.3, w);
    } else if (a === 'schaerft') {
      hocker(z, e.sub(0, 0, -0.2), 0.45);
      knappe(z, e.sub(0, 0, -0.24), w, { pose: 'sitz', re: [0.3, 1.08, 0.42], li: [-0.24, 1.02, 0.36], nick: 0.35, schlag: { arm: 're', achse: 'z', hub: (t) => 0.2 * Math.sin(t * 2.4), was: (g, q) => klotz(g, q, -0.05, 0.05, -0.05, -0.01, -0.04, 0.05, hex(0x8a8478)) } });
      klinge(g, neige(e.sub(-0.3, 0.65, 0.15), -1.45), 0.95);
      const k = auf(z, 0.55, 0.2, 0, 0.12);
      for (let i = 0; i < 3; i++) klinge(g, neige(k.sub(-0.06 + i * 0.07, 0.86, 0, i * 2), Math.PI + (i - 1) * 0.12), 0.7);
      g.cyl(k, 0, 0, 0, 0.13, 0.17, 0.4, 9, S.wc);
      for (const y of [0.06, 0.3]) g.cyl(k, 0, y, 0, 0.14 + y * 0.1, 0.145 + y * 0.1, 0.035, 9, IRON, 0, false);
    } else {
      const q = e.sub(0, 0, 0);
      knappe(z, q, w, { re: [0.12, 1.12, 0.32], li: [-0.12, 1.12, 0.32] });
      klotz(g, q, -0.18, 0.18, 1.06, 1.12, 0.18, 0.46, w.b);
      helm(g, gross(q.sub(0, 1.17, 0.33), 1.0), r, w.a);
      speer(g, q.sub(-0.42, 0, -0.1), 2.0);
      tuch(z, q.sub(-0.42 + 0.17, 1.85, -0.1), 0.32, 0.4, w, 0);
    }
  }, [0.7, 1.4]),
  // ---------- Übungsplatz ----------
  eigen(BURG + ' turnier wacht', 'uebung', 'Übungsplatz', GR, 'boden', [1.9, 2.0], [['Drehende Stechpuppe', 'puppe'], ['Strohritter', 'stroh'], ['Zielscheibe', 'ziel']], (z) => {
    const { g, r, S, a } = z,
      w = wa(z),
      e = auf(z, 0, 0, 0, 0.55);
    if (a === 'puppe') {
      for (let i = 0; i < 4; i++) balken(g, e, [0, 0.1, 0], [Math.sin(i * 1.571) * 0.45, -0.08, Math.cos(i * 1.571) * 0.45], 0.09, 0.09, S.tc);
      brett(g, e, -0.06, 0.06, 0, 1.4, -0.06, 0.06, S.tc);
      schlaegt(z, e, [0, 1.42, 0], (g, q) => {
        balken(g, q, [-0.8, 0.06, 0], [0.75, 0.06, 0], 0.08, 0.08, S.wc);
        ast(g, q, [[0, 0, 0, 0.12], [0, 0.2, 0, 0.17, 0.14], [0, 0.42, 0, 0.14, 0.1], [0, 0.5, 0, 0.05]], 8, () => vary(r, STROH, 0.1));
        helm(g, q.sub(0, 0.5, 0), r, w.a);
        schild(g, { at: (u, v, o) => q.p(-0.68 + u, 0 + v, 0.05 + o) }, 0.34, w, 'dreieck', 1);
        stab(g, q, [0.7, 0.05, 0], [0.7, -0.35, 0], 0.012, IRON, 3);
        kug(g, q, 0.7, -0.45, 0, 0.11, 0.12, 0.11, hex(0x9a7a4c), 7, 5);
      }, (t) => 0.9 * Math.sin(t * 0.7) + 0.5 * Math.sin(t * 1.9), 'y');
    } else if (a === 'stroh') {
      const q = e.sub(0.35, 0, 0.1, -0.6);
      brett(g, q, -0.05, 0.05, -0.2, 0.9, -0.05, 0.05, S.tc);
      ast(g, q, [[0, 0.65, 0, 0.14], [0, 0.9, 0, 0.17, 0.15], [0, 1.25, 0, 0.18, 0.14], [0, 1.38, 0, 0.06]], 8, () => vary(r, STROH, 0.12));
      ast(g, q, [[-0.55, 1.22, 0, 0.05], [0, 1.27, 0, 0.075], [0.55, 1.22, 0, 0.05]], 6, () => vary(r, STROH, 0.12));
      kug(g, q, 0, 1.52, 0, 0.13, 0.14, 0.13, hex(0xd8c090), 7, 5);
      helm(g, q.sub(0, 1.44, 0), r, 0, { art: 'huelle' });
      schild(g, { at: (u, v, o) => q.p(-0.42 + u, 1.05 + v, 0.09 + o) }, 0.26, { a: w.b, b: WEISS, z: 2 }, 'rund');
      for (let i = 0; i < 7; i++) HO.heu(g, q.p(r.r(-0.5, 0.5), 1.15 + r.r(-0.1, 0.1), 0.1), [0, 0, 1], r);
      const k = e.sub(-0.45, 0, 0.35, 1.7);
      knappe(z, k, w, { hut: 'eisenhut', re: [0.24, 1.35, 0.32], li: [-0.24, 1.05, 0.3], schlag: { arm: 're', hub: (t) => -0.5 + 0.75 * Math.pow(Math.max(0, Math.sin(t * 2)), 2), was: (g, p) => klinge(g, kipp(p, -0.5), 0.7, PAL.wood[2], LEDER) } });
      schild(g, { at: (u, v, o) => k.p(-0.24 + u, 1.02 + v, 0.34 + o) }, 0.25, w);
    } else {
      const q = kipp(e, 0.14),
        m = { at: (u, v, o) => q.p(u, 0.92 + v, o) };
      for (const s of [-1, 1]) balken(g, e, [s * 0.45, -0.2, 0.18], [s * 0.1, 1.55, -0.12], 0.06, 0.06, S.tc);
      balken(g, e, [0, -0.2, -0.75], [0, 1.45, -0.18], 0.06, 0.06, S.tc);
      g.arc(m, 0, 0, 0, 0.56, 0, TAU, 14, 0, 0.13, () => vary(r, STROH, 0.1));
      for (const [R0, R1, c] of [[0.4, 0.52, WEISS], [0.27, 0.4, w.a], [0.13, 0.27, WEISS], [0, 0.13, ROT]]) g.arc(m, 0, 0, R0, R1, 0, TAU, 14, 0.12, 0.142, c);
      for (let i = 0; i < 5; i++) {
        const u = r.r(-0.3, 0.3),
          v = r.r(-0.3, 0.3);
        g.tube(m.at(u, v, 0.13), m.at(u + 0.03, v + 0.06, 0.6), 0.008, PAL.wood[2], 3);
        for (const c of [0, 1]) g.leaf(m.at(u + 0.03, v + 0.06, 0.58), 0.1, [c, 1 - c, 0], i % 2 ? w.a : WEISS, K.solid);
      }
    }
  }, [0.7, 1.4]),
  eigen(BURG + ' turnier schule', 'jungritter', 'Kleine Ritter', GR, 'boden', [1.8, 1.4], [['Fechten mit Holz', 'fechten'], ['Steckenpferde', 'pferd'], ['Schlag den Drachen', 'drache']], (z) => {
    const { g, r, a } = z,
      w = wa(z),
      e = auf(z, 0, 0, 0, 0.5),
      w2 = { a: w.b, b: WEISS, z: (w.z + 1) % 6 },
      jung = (q, s, k, o) => knappe({ ...z }, gross(q, s), k, { ...o }),
      holzschwert = (g, p) => klinge(g, kipp(p, -0.7), 0.62, PAL.wood[2], PAL.wood[1]);
    if (a === 'fechten') {
      for (const [s, k] of [[-1, w], [1, w2]]) {
        const q = e.sub(s * 0.5, 0, 0, (-s * Math.PI) / 2);
        jung(q, 0.7, k, { hut: s < 0 ? 'eisenhut' : 'haar', re: [0.22, 1.25, 0.36], li: [-0.24, 1.1, 0.28], schlag: { arm: 're', hub: (t) => 0.35 * Math.sin(t * 3.2 + (s > 0 ? 1.4 : 0)), was: holzschwert } });
        schild(g, { at: (u, v, o) => q.p(-0.17 + u, 0.74 + v, 0.24 + o) }, 0.2, k, s < 0 ? 'dreieck' : 'rund');
      }
    } else if (a === 'pferd') {
      for (const [x, y, k, b] of [[-0.4, 0.1, w, 0.9], [0.4, -0.15, w2, 1.2]]) {
        const q = auf(z, x, y, b, 0.12);
        jung(q, 0.68, k, { hut: x < 0 ? 'helm' : 'haar', zier: k.a, re: [0.09, 1.02, 0.3], li: [-0.09, 1.05, 0.3] });
        ast(g, q, [[0, 0.08, -0.45, 0.018], [0, 0.72, 0.3, 0.02]], 5, PAL.wood[2]);
        const c = vary(r, r.p([hex(0xd8c8a8), hex(0x8a5a34)]), 0.08);
        ast(g, q, [[0, 0.7, 0.26, 0.07], [0, 0.86, 0.33, 0.07], [0, 0.88, 0.45, 0.055], [0, 0.8, 0.57, 0.04]], 6, c);
        for (const s of [-1, 1]) g.cyl(q, s * 0.035, 0.92, 0.33, 0.02, 0.003, 0.08, 4, c, 0, false), kug(g, q, s * 0.05, 0.88, 0.42, 0.01, 0.012, 0.01, DARK, 4, 2);
        for (let i = 0; i < 4; i++) g.leaf(q.p(0, 0.78 + i * 0.05, 0.25), 0.13, [0, 1, -1], k.a, K.solid);
      }
    } else {
      // Drache aus Holz und Stoff auf Rollen
      const q = e.sub(0.3, 0, 0.0, -1.35),
        c = hex(0x4f8a3a);
      brett(g, q, -0.16, 0.16, 0.09, 0.14, -0.42, 0.35, z.S.wc);
      for (const x of [-1, 1]) for (const y of [-0.3, 0.24]) g.arc({ at: (u, v, o) => q.p(x * 0.18 + o, 0.08 + v, y + u) }, 0, 0, 0, 0.08, 0, TAU, 8, -0.02, 0.02, PAL.wood[2]);
      ast(g, q, [[0, 0.3, -0.75, 0.01], [0, 0.22, -0.5, 0.05], [0, 0.3, -0.25, 0.14], [0, 0.38, 0.02, 0.16], [0, 0.62, 0.22, 0.09], [0, 0.85, 0.28, 0.08]], 8, (i, j) => vary(r, j % 4 ? c : mixc(c, GOLD, 0.5), 0.08));
      ast(g, q, [[0, 0.86, 0.22, 0.08], [0, 0.89, 0.36, 0.1, 0.08], [0, 0.86, 0.56, 0.065, 0.04]], 7, c);
      ast(g, q, [[0, 0.8, 0.34, 0.06, 0.02], [0, 0.75, 0.53, 0.045, 0.015]], 5, ROT);
      for (const s of [-1, 1]) {
        kug(g, q, s * 0.07, 0.95, 0.4, 0.03, 0.03, 0.02, GOLD, 5, 3);
        g.cyl(q, s * 0.05, 0.94, 0.27, 0.022, 0.003, 0.12, 4, GOLD, 0, false);
        g.hex8([q.p(s * 0.1, 0.5, 0.08), q.p(s * 0.1, 0.45, -0.2), q.p(s * 0.42, 0.72, -0.32), q.p(s * 0.45, 0.88, -0.02), q.p(s * 0.1, 0.52, 0.08), q.p(s * 0.1, 0.47, -0.2), q.p(s * 0.42, 0.74, -0.32), q.p(s * 0.45, 0.9, -0.02)], w.b);
      }
      for (let i = 0; i < 6; i++) g.cyl(q, 0, [0.35, 0.44, 0.53, 0.6, 0.75, 0.86][i], [-0.35, -0.2, -0.05, 0.08, 0.13, 0.18][i], 0.03, 0.003, 0.08, 4, w.a, 0, false);
      jung(e.sub(-0.5, 0, 0.1, 1.5), 0.68, w, { hut: 'eisenhut', re: [0.24, 1.45, 0.3], li: [-0.24, 1.1, 0.28], schlag: { arm: 're', hub: (t) => 0.4 * Math.sin(t * 2.6), was: holzschwert } });
    }
  }, [0.7, 1.4]),
  eigen(BURG + ' turnier stallkoppel wacht', 'ross', 'Streitross', GR, 'boden', [1.2, 2.0], [['Mit Decke', 'decke'], ['Am Balken', 'balken'], ['Knappe hält es', 'knappe']], (z) => {
    const { g, r, S, a } = z,
      w = wa(z),
      e = auf(z, 0, a === 'balken' ? -0.25 : -0.1, 0, 0.7),
      { kopf, y } = ross(z, e, w, { dreh: 0.12, liegt: 0 });
    // Sattel
    ast(g, e, [[0, y + 0.42, -0.3, 0.15, 0.05], [0, y + 0.33, -0.18, 0.17, 0.05], [0, y + 0.32, 0.05, 0.15, 0.05], [0, y + 0.42, 0.18, 0.07]], 7, LEDER);
    if (a === 'balken') {
      for (const x of [-0.55, 0.55]) pfahl(z, x, 0.95, 0.95, 0.055);
      stab(g, z.f, [-0.7, 0.9, 0.95], [0.7, 0.9, 0.95], 0.045, S.wc, 6);
      ast(g, e, [[kopf.p(0, 0, 0)[0] - e.p(0, 0, 0)[0], y + 0.42, 1.05, 0.012], [0.12, 0.92, 1.2, 0.012]], 4, LEDER);
    } else if (a === 'knappe') {
      const q = auf(z, 0.62, 0.72, -0.9, 0.15);
      knappe(z, q, w, { li: [-0.3, 1.32, 0.2], re: [0.24, 1.0, 0.24] });
      stab(g, q, [-0.3, 1.32, 0.2], [-0.42, 1.42, 0.02], 0.012, LEDER, 3);
      helm(g, q.sub(0.26, 0.86, 0.3), r, w.a);
    }
  }, [0.75, 1.25]),
  // ---------- Hof und Turnier ----------
  eigen(BURG + ' turnier zBanner', 'herold', 'Herold', GR, 'boden', [1.2, 2.0], [['Fanfare', 'fanfare'], ['Liest vor', 'liest'], ['Hält das Banner', 'banner']], (z) => {
    const { g, a } = z,
      w = wa(z),
      e = auf(z, 0, 0, 0, 0.35);
    if (a === 'fanfare') {
      knappe(z, e, w, { hut: 'feder', re: [0.1, 1.55, 0.36], li: [-0.24, 0.98, 0.1], nick: -0.12 });
      ast(g, e, [[0, 1.6, 0.13, 0.014], [0, 1.68, 0.75, 0.016], [0, 1.7, 0.88, 0.035], [0, 1.72, 0.98, 0.085]], 7, GOLD);
      const q = rahm((x, y, o) => e.p(o, 1.62 + y + x * 0.13, 0.5 + x));
      tuch(z, q, 0.36, 0.42, w);
    } else if (a === 'liest') {
      knappe(z, e, w, { hut: 'feder', re: [0.2, 1.3, 0.38], li: [-0.2, 1.3, 0.38] });
      const m = { at: (u, v, o) => e.p(u, 1.25 + v, 0.42 + o) };
      g.hx(m, -0.16, 0.16, -0.32, 0.05, 0, 0.01, L.PAPIER);
      for (const v of [0.06, -0.33]) g.tube(m.at(-0.21, v, 0), m.at(0.21, v, 0), 0.025, GOLD, 6);
      for (const u of [-0.08, 0.08]) g.arc(m, u, -0.35, 0, 0.035, 0, TAU, 7, 0, 0.02, u > 0 ? w.a : w.b);
    } else {
      knappe(z, e, w, { hut: 'eisenhut', re: [0.3, 1.25, 0.26], li: [-0.24, 0.98, 0.1] });
      stab(g, e, [0.32, 0, 0.28], [0.32, 2.75, 0.28], 0.024, PAL.wood[2]);
      kug(g, e, 0.32, 2.8, 0.28, 0.05, 0.06, 0.05, GOLD);
      stab(g, e, [0.0, 2.6, 0.28], [0.64, 2.6, 0.28], 0.016, PAL.wood[2]);
      tuch(z, e.sub(0.32, 2.6, 0.3), 0.6, 0.95, w);
    }
  }, [0.7, 1.4]),
  eigen(BURG + ' turnier', 'lanzen', 'Lanzen und Schranken', GR, 'boden', [2.2, 1.9], [['Lanzenständer', 'staender'], ['Schranke', 'schranke'], ['Sonnensegel', 'schirm']], (z) => {
    const { g, r, S, a } = z,
      w = wa(z),
      e = auf(z, 0, 0, 0, 0.7),
      lanze = (q, h, c) => {
        const n = 5;
        ast(g, q, Array.from({ length: n + 1 }, (_, i) => [0, (i / n) * h, 0, 0.034 - i * 0.004]), 6, (i) => (i % 2 ? WEISS : c));
        g.cyl(q, 0, h * 0.18, 0, 0.09, 0.03, 0.1, 8, STAHL);
        g.cyl(q, 0, h, 0, 0.03, 0.003, 0.12, 5, STAHL);
      };
    if (a === 'staender') {
      for (const x of [-0.55, 0.55]) for (const s of [-1, 1]) balken(g, e, [x, -0.2, s * 0.35], [x, 1.2, 0], 0.07, 0.07, S.tc);
      brett(g, e, -0.68, 0.68, 1.14, 1.24, -0.08, 0.08, S.wc);
      for (let i = 0; i < 5; i++) lanze(kipp(e.sub(-0.46 + i * 0.23, 0, 0.38), 0.27), 2.35, i % 2 ? w.b : w.a);
      schild(g, { at: (u, v, o) => e.p(u, 0.75 + v, 0.33 + o) }, 0.36, w);
    } else if (a === 'schranke') {
      for (let i = 0; i < 4; i++) {
        const x = -1.05 + i * 0.7;
        pfahl(z, x, 0, 1.12, 0.05, WEISS);
        kug(g, z.f, x, 1.17, 0, 0.07, 0.07, 0.07, GOLD, 7, 4);
      }
      for (const y of [0.45, 0.98]) klotz(g, z.f, -1.1, 1.1, y, y + 0.08, -0.045, 0.045, w.b);
      for (let i = 0; i < 12; i++) {
        const u = -1.05 + i * 0.175,
          m = boxMap(z.f);
        for (const s of [-1, 1]) g.hx(m, u, u + 0.17, 0.5, 0.98, s * 0.05 - 0.008, s * 0.05 + 0.008, i % 2 ? WEISS : w.a);
      }
      for (const u of [-0.7, 0, 0.7]) schild(g, { at: (x, v, o) => z.f.p(u + x, 0.74 + v, 0.065 + o) }, 0.2, u ? { a: w.b, b: w.a, z: (w.z + 2) % 6 } : w);
    } else {
      // offenes Zeltdach, darunter Hocker und Krug
      for (const [x, y] of [[-0.8, -0.5], [0.8, -0.5], [-0.8, 0.5], [0.8, 0.5]]) stab(g, e, [x, -0.2, y], [x, 1.65, y], 0.03, PAL.wood[2]);
      const T0 = e.p(0, 2.35, 0),
        P = [[-0.85, -0.55], [0.85, -0.55], [0.85, 0.55], [-0.85, 0.55]];
      for (let i = 0; i < 4; i++) {
        const [a0, b0] = [P[i], P[(i + 1) % 4]];
        for (let k = 0; k < 4; k++) {
          const p = (t, y = 1.65) => e.p(lerp(a0[0], b0[0], t), y, lerp(a0[1], b0[1], t)),
            c = k % 2 ? WEISS : w.a;
          g.quad(p(k / 4), p((k + 1) / 4), T0, T0, c, K.solid);
          g.quad(p((k + 1) / 4, 1.64), p(k / 4, 1.64), T0, T0, mal(c, 0.7), K.solid);
          g.quad(p(k / 4), p((k + 1) / 4), p((k + 0.5) / 4, 1.42), p((k + 0.5) / 4, 1.42), c, K.solid);
          g.quad(p((k + 1) / 4), p(k / 4), p((k + 0.5) / 4, 1.42), p((k + 0.5) / 4, 1.42), c, K.solid);
        }
      }
      stab(g, e, [0, 2.3, 0], [0, 2.75, 0], 0.018, PAL.wood[2]);
      kug(g, e, 0, 2.36, 0, 0.06, 0.06, 0.06, GOLD);
      tuch(z, e.sub(0.17, 2.72, 0), 0.32, 0.26, w, 0);
      hocker(z, e.sub(-0.3, 0, 0), 0.45);
      helm(g, e.sub(-0.3, 0.49, 0, 0.3), r, w.a);
      schild(g, { at: (u, v, o) => kipp(e.sub(0.42, 0, 0.05), 0.25).p(u, 0.4 + v, o) }, 0.4, w);
    }
  }, [0.7, 1.4]),
  eigen(BURG + ' wacht zoll', 'wache', 'Wache', GR, 'boden', [1.2, 1.9], [['Mit Speer', 'speer'], ['Eingenickt', 'schlaf'], ['Am Feuerkorb', 'feuer']], (z) => {
    const { g, r, S, a } = z,
      w = wa(z),
      e = auf(z, 0, 0, 0, 0.35),
      o = { hut: 'eisenhut' };
    if (a === 'speer') {
      knappe(z, e, w, { ...o, re: [0.34, 1.2, 0.2], li: [-0.24, 0.95, 0.2], bart: r.is(0.5) });
      speer(g, e.sub(0.36, 0, 0.22), 2.1);
      schild(g, { at: (u, v, k) => e.p(-0.28 + u, 0.75 + v, 0.25 + k) }, 0.34, w);
    } else if (a === 'schlaf') {
      hocker(z, e.sub(0, 0, -0.1), 0.45);
      knappe(z, e.sub(0, 0, -0.14), w, { ...o, pose: 'sitz', schlaf: 1, nick: 0.5, bart: 1, re: [0.14, 1.12, 0.34], li: [-0.1, 1.06, 0.34] });
      speer(g, neige(kipp(e.sub(0.2, 0, 0.3), 0.12), 0.06), 2.0);
      becher(g, auf(z, -0.4, 0.25, 0, 0.05), 0, 0, 0, r);
      maus(g, auf(z, -0.42, 0.45, 2.6, 0.04), r, 1.1, undefined, 1);
    } else {
      const q = e.sub(0.35, 0, 0.3);
      for (let i = 0; i < 3; i++) stab(g, q, [Math.sin(i * 2.1) * 0.24, -0.1, Math.cos(i * 2.1) * 0.24], [Math.sin(i * 2.1 + 2.6) * 0.13, 0.75, Math.cos(i * 2.1 + 2.6) * 0.13], 0.018, IRON, 4);
      for (let i = 0; i < 9; i++) stab(g, q, [Math.sin(i * 0.7) * 0.14, 0.66, Math.cos(i * 0.7) * 0.14], [Math.sin(i * 0.7) * 0.22, 0.95, Math.cos(i * 0.7) * 0.22], 0.012, IRON, 4);
      g.cyl(q, 0, 0.64, 0, 0.15, 0.15, 0.03, 9, IRON);
      g.cyl(q, 0, 0.93, 0, 0.225, 0.225, 0.03, 9, IRON, 0, false);
      for (let i = 0; i < 4; i++) stab(g, q, [-0.12, 0.7 + i * 0.05, -0.05 + i * 0.03], [0.13, 0.78 + i * 0.05, 0.08 - i * 0.05], 0.035, hex(0x3a2a20), 5);
      flamme(g, q, 0, 0.95, 0, 0.32, r, 10);
      g.out.fire.push(q.p(0, 1.0, 0));
      lampe(g, q.p(0, 1.2, 0), 5);
      knappe(z, e.sub(-0.32, 0, -0.1, 0.8), w, { ...o, re: [0.16, 1.18, 0.4], li: [-0.16, 1.18, 0.4] });
    }
  }, [0.7, 1.3]),
  eigen(BURG + ' ruin', 'burgbanner', 'Langes Banner', GR, 'wand', [1.0, 3.0, -2.2], [['Mit Spitze', 'spitz'], ['Gerade', 'gerade'], ['Drei schmale', 'drei']], (z) => {
    const { g, m, S, a } = z,
      w = wa(z),
      e = rahm((x, y, o) => m.at(x, y, o)),
      eins = (u, b, h, k, sp) => {
        for (const s of [-1, 1]) g.tube(m.at(u + s * b * 0.35, 0.6, -0.1), m.at(u + s * b * 0.35, 0.6, 0.16), 0.022, IRON, 5);
        g.tube(m.at(u - b * 0.62, 0.6, 0.15), m.at(u + b * 0.62, 0.6, 0.15), 0.028, S.tc, 6);
        for (const s of [-1, 1]) g.sphere(m.at(u + s * b * 0.64, 0.6, 0.15), 0.045, 0.045, 0.045, GOLD, 0, 6, 4);
        tuch(z, e.sub(u, 0.6, 0.16), b, h, k, sp);
      };
    if (a === 'drei') for (let i = 0; i < 3; i++) eins(-0.5 + i * 0.5, 0.34, i === 1 ? 2.1 : 1.7, i % 2 ? { ...w, a: w.b, b: w.a } : w, 1);
    else eins(0, 0.85, a === 'spitz' ? 2.4 : 2.1, w, a === 'spitz');
  }, [0.6, 2]),
  eigen(BURG + ' zDenkmal ruin', 'burgtier', 'Steinerne Wächter', GR, 'boden', [0.9, 1.5], [['Löwe mit Schild', 'loewe'], ['Greif', 'greif'], ['Drachenschädel', 'schaedel']], (z) => {
    const { g, r, S, a } = z,
      w = wa(z),
      e = auf(z, 0, 0, 0, 0.35);
    if (a === 'schaedel') {
      steinig(g, () => g.box(e, 0, -0.2, 0, 0.85, 0.42, 0.95, stoneC(r, S.sc, 0.3)));
      const q = e.sub(0, 0.22, 0),
        c = () => vary(r, BEIN, 0.06);
      ast(g, q, [[0, 0.2, -0.35, 0.12], [0, 0.32, -0.2, 0.24, 0.2], [0, 0.3, 0.02, 0.22, 0.17], [0, 0.22, 0.25, 0.14, 0.1], [0, 0.18, 0.5, 0.12, 0.07], [0, 0.16, 0.56, 0.05]], 9, c);
      ast(g, q, [[0, 0.06, -0.2, 0.15, 0.04], [0, 0.03, 0.2, 0.12, 0.03], [0, 0.03, 0.5, 0.08, 0.025]], 6, c);
      for (const s of [-1, 1]) {
        kug(g, q, s * 0.17, 0.36, 0.04, 0.055, 0.06, 0.07, DARK, 6, 4);
        kug(g, q, s * 0.05, 0.225, 0.5, 0.018, 0.02, 0.025, DARK, 5, 3);
        ast(g, q, [[s * 0.15, 0.42, -0.22, 0.06], [s * 0.32, 0.62, -0.42, 0.045], [s * 0.36, 0.85, -0.45, 0.005]], 6, mal(BEIN, 0.75));
        for (let i = 0; i < 5; i++) g.cyl(q, s * (0.13 - i * 0.012), 0.07, 0.15 + i * 0.08, 0.003, 0.018, 0.085, 4, WEISS, 0, false), g.cyl(q, s * (0.11 - i * 0.01), 0.04, 0.18 + i * 0.075, 0.016, 0.003, 0.06, 4, WEISS, 0, false);
      }
      return;
    }
    steinig(g, () => {
      g.box(e, 0, -0.2, 0, 0.8, 0.42, 0.95, stoneC(r, S.sc, 0.3));
      g.box(e, 0, 0.22, 0, 0.7, 0.07, 0.85, S.lt);
      const c = () => vary(r, S.lt, 0.06),
        q = e.sub(0, 0.29, 0),
        gr = a === 'greif';
      // sitzt aufrecht
      ast(g, q, [[0, 0.02, -0.18, 0.18], [0, 0.2, -0.16, 0.24, 0.22], [0, 0.5, 0.02, 0.2, 0.18], [0, 0.72, 0.1, 0.15]], 9, c);
      for (const s of [-1, 1]) {
        ast(g, q, [[s * 0.13, 0.5, 0.12, 0.075], [s * 0.14, 0.2, 0.2, 0.06], [s * 0.14, 0.04, 0.22, 0.065], [s * 0.14, 0.03, 0.3, 0.05]], 6, c);
        ast(g, q, [[s * 0.17, 0.22, -0.18, 0.13], [s * 0.24, 0.1, 0.0, 0.08], [s * 0.24, 0.04, 0.12, 0.05]], 6, c);
      }
      ast(g, q, [[0, 0.05, -0.35, 0.03], [0.2, 0.08, -0.4, 0.03], [0.3, 0.2, -0.32, 0.03], [0.28, 0.3, -0.28, 0.055], [0.27, 0.36, -0.27, 0.01]], 5, c);
      kug(g, q, 0, 0.9, 0.14, 0.15, 0.15, 0.15, c(), 8, 6);
      if (gr) {
        ast(g, q, [[0, 0.92, 0.24, 0.07], [0, 0.89, 0.35, 0.045], [0, 0.8, 0.39, 0.008]], 6, c);
        for (const s of [-1, 1]) {
          ast(g, q, [[s * 0.08, 1.0, 0.08, 0.035], [s * 0.12, 1.16, 0.02, 0.004]], 4, c);
          for (let i = 0; i < 4; i++) g.hex8([[0.14, 0.45 + i * 0.05, -0.05], [0.16, 0.5 + i * 0.07, -0.15], [0.32 - i * 0.02, 0.45 + i * 0.26, -0.5 + i * 0.04], [0.3 - i * 0.02, 0.33 + i * 0.26, -0.42 + i * 0.04]].flatMap((p) => [p]).concat([[0.17, 0.45 + i * 0.05, -0.05], [0.19, 0.5 + i * 0.07, -0.15], [0.35 - i * 0.02, 0.45 + i * 0.26, -0.5 + i * 0.04], [0.33 - i * 0.02, 0.33 + i * 0.26, -0.42 + i * 0.04]]).map(([x, y, w2]) => q.p(s * x, y, w2)), c());
        }
      } else {
        for (let i = 0; i < 13; i++) {
          const t = i * 0.4833;
          kug(g, q, Math.sin(t) * 0.17, 0.88 + Math.cos(t) * 0.18, 0.06, 0.075, 0.075, 0.08, c(), 5, 3); // Mähne
        }
        ast(g, q, [[0, 0.87, 0.24, 0.08, 0.06], [0, 0.85, 0.32, 0.05, 0.045]], 6, c);
        for (const s of [-1, 1]) kug(g, q, s * 0.1, 1.05, 0.12, 0.04, 0.045, 0.03, c(), 5, 3);
      }
      for (const s of [-1, 1]) kug(g, q, s * 0.06, 0.94, 0.265, 0.016, 0.018, 0.012, mal(S.lt, 0.4), 4, 2);
    });
    schild(g, { at: (u, v, o) => kipp(e, 0.12).p(u, 0.58 + v, 0.47 + o) }, 0.27, w);
  }, [0.7, 1.8]),
  eigen(BURG + ' ruin', 'geschuetz', 'Geschütz', GR, 'boden', [1.8, 1.7], [['Schleuder', 'schleuder'], ['Große Armbrust', 'balliste'], ['Steinkugeln', 'kugel']], (z) => {
    const { g, r, S, a } = z,
      w = wa(z),
      e = auf(z, 0, 0, 0, 0.6),
      STEIN = () => stoneC(r, S.sc, 0.35),
      raeder = () => {
        for (const x of [-1, 1]) for (const y of [-0.45, 0.45]) holz(g, () => {
          const m = { at: (u, v, o) => e.p(x * 0.42 + o, 0.17 + v, y + u) };
          g.arc(m, 0, 0, 0, 0.17, 0, TAU, 9, -0.035, 0.035, vary(r, S.wc, 0.1));
          g.arc(m, 0, 0, 0, 0.05, 0, TAU, 6, -0.05, 0.05, IRON);
        });
      };
    if (a === 'schleuder') {
      for (const s of [-1, 1]) {
        brett(g, e, s * 0.32 - 0.045, s * 0.32 + 0.045, 0.14, 0.25, -0.75, 0.75, S.tc);
        balken(g, e, [s * 0.32, 0.22, -0.3], [s * 0.32, 1.0, 0.1], 0.08, 0.08, S.wc);
        balken(g, e, [s * 0.32, 0.22, 0.55], [s * 0.32, 1.0, 0.12], 0.08, 0.08, S.wc);
      }
      for (const y of [-0.65, 0.65]) brett(g, e, -0.36, 0.36, 0.15, 0.24, y - 0.05, y + 0.05, S.tc);
      brett(g, e, -0.42, 0.42, 0.96, 1.08, 0.05, 0.17, S.tc);
      stab(g, e, [-0.4, 0.38, 0.0], [0.4, 0.38, 0.0], 0.06, SEIL, 7);
      ast(g, e, [[0, 0.36, 0.02, 0.05], [0, 0.62, -0.5, 0.045], [0, 0.82, -0.92, 0.04]], 6, S.wc);
      dreh(g, e.sub(0, 0.78, -1.0), [[0.05, 0], [0.18, 0.05], [0.2, 0.13], [0.15, 0.12], [0.02, 0.05]], 9, S.tc);
      steinig(g, () => kug(g, e, 0, 0.93, -1.0, 0.13, 0.13, 0.13, STEIN(), 8, 6));
      raeder();
    } else if (a === 'balliste') {
      raeder();
      for (const x of [-0.42, 0.42]) stab(g, e, [x, 0.17, -0.45], [-x, 0.17, -0.45], 0.03, IRON, 5), stab(g, e, [x, 0.17, 0.45], [-x, 0.17, 0.45], 0.03, IRON, 5);
      brett(g, e, -0.09, 0.09, 0.14, 0.26, -0.7, 0.7, S.tc);
      brett(g, e, -0.08, 0.08, 0.24, 0.7, -0.08, 0.08, S.tc);
      const k = e.sub(0, 0.74, 0);
      const p = (x, y, w2) => k.p(x, y + w2 * 0.16, w2);
      const f = rahm(p);
      brett(g, f, -0.07, 0.07, -0.06, 0.06, -0.8, 0.75, S.wc);
      const m = { at: (u, v, o) => f.p(u, 0.02 + o, 0.62 + v) };
      holz(g, () => g.arc(m, 0, -0.95, 0.93, 1.0, 0.72, 2.42, 10, -0.045, 0.045, S.tc));
      for (const s of [-1, 1]) stab(g, f, [s * 0.73, 0.02, 0.32], [0, 0.08, -0.35], 0.012, SEIL, 3);
      stab(g, f, [0, 0.09, -0.35], [0, 0.09, 0.85], 0.022, PAL.wood[2]);
      g.cyl({ p: (x, y, w2) => f.p(x, 0.09 + w2, 0.85 + y), gk: 1 }, 0, 0, 0, 0.05, 0.002, 0.2, 5, STAHL);
      for (const s of [-1, 1]) g.leaf(f.p(s * 0.03, 0.12, -0.28), 0.14, [1, 0, 0], w.a, K.solid);
      schild(g, { at: (u, v, o) => f.p(u, -0.1 + v, 0.66 + o) }, 0.2, w);
    } else {
      steinig(g, () => {
        const R = 0.17;
        for (const [n, y] of [[3, 0], [2, 1], [1, 2]]) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) kug(g, e, (i - (n - 1) / 2) * R * 2, R + y * R * 1.42, (j - (n - 1) / 2) * R * 2, R, R, R, STEIN(), 7, 5);
      });
      for (const s of [-1, 1]) brett(g, e, -0.58, 0.58, -0.1, 0.09, s * 0.54 - 0.04, s * 0.54 + 0.04, S.tc), brett(g, e, s * 0.54 - 0.04, s * 0.54 + 0.04, -0.1, 0.09, -0.5, 0.5, S.tc);
      stab(g, e, [0.7, -0.15, 0.3], [0.7, 1.35, 0.3], 0.022, S.wc);
      tuch(z, e.sub(0.86, 1.3, 0.3), 0.3, 0.3, w, 0);
    }
  }, [0.7, 1.4]),
  eigen(BURG + ' wacht zoll', 'sperre', 'Verteidigung', GR, 'boden', [2.0, 1.2], [['Spitze Pfähle', 'pfahl'], ['Pfeilfässer', 'pfeil'], ['Schutzwand', 'wand']], (z) => {
    const { g, r, S, a } = z,
      w = wa(z),
      e = auf(z, 0, 0, 0, 0.6);
    if (a === 'pfahl') {
      stab(g, e, [-1.0, 0.45, 0], [1.0, 0.45, 0], 0.075, S.tc, 7);
      for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
        if ((i + (s > 0)) % 2) continue;
        const x = -0.85 + i * 0.283;
        ast(g, e, [[x, -0.05, -s * 0.5, 0.045], [x, 0.85, s * 0.48, 0.042], [x, 1.0, s * 0.64, 0.004]], 6, vary(r, S.wc, 0.12));
      }
    } else if (a === 'pfeil') {
      for (const [x, y, h] of [[-0.4, 0, 0.5], [0.3, 0.1, 0.42]]) {
        const q = auf(z, x, y, r(), 0.18);
        g.cyl(q, 0, -0.05, 0, 0.2, 0.24, h + 0.05, 10, vary(r, S.wc, 0.1));
        for (const v of [0.08, h - 0.1]) g.cyl(q, 0, v, 0, 0.215 + v * 0.05, 0.22 + v * 0.05, 0.04, 10, IRON, 0, false);
        g.cyl(q, 0, h - 0.03, 0, 0.2, 0.2, 0.02, 9, DARK);
        for (let i = 0; i < 14; i++) {
          const b = i * 2.4,
            R = 0.045 * Math.sqrt(i),
            p = [Math.sin(b) * R * 1.3, h + 0.28 + (i % 3) * 0.04, Math.cos(b) * R * 1.3];
          stab(g, q, [Math.sin(b) * R, h - 0.05, Math.cos(b) * R], p, 0.007, PAL.wood[2], 3);
          g.leaf(q.p(p[0], p[1] - 0.04, p[2]), 0.1, [Math.sin(b), 0.2, Math.cos(b)], i % 3 ? WEISS : w.a, K.solid);
        }
      }
      schild(g, { at: (u, v, o) => kipp(auf(z, -0.05, 0.42, 0, 0.1), 0.35).p(u, 0.3 + v, o) }, 0.3, w);
    } else {
      const q = kipp(e, 0.16);
      for (let i = 0; i < 9; i++) brett(g, q, -0.9 + i * 0.2, -0.71 + i * 0.2, -0.1, 1.3 + (i % 2) * 0.1, -0.035, 0.035, vary(r, S.wc, 0.13));
      for (const y of [0.3, 0.95]) brett(g, q, -0.92, 0.92, y, y + 0.1, 0.035, 0.07, S.tc);
      for (const s of [-1, 1]) balken(g, e, [s * 0.6, -0.2, -0.85], [s * 0.6, 1.0, -0.2], 0.07, 0.07, S.tc);
      schild(g, { at: (u, v, o) => q.p(u, 0.68 + v, 0.07 + o) }, 0.34, w);
      for (const [x, y] of [[-0.6, 0.75], [0.55, 0.9], [0.7, 0.5]]) {
        g.tube(q.p(x, y, 0.04), q.p(x + 0.02, y + 0.12, 0.42), 0.009, PAL.wood[2], 3);
        g.leaf(q.p(x + 0.02, y + 0.12, 0.42), 0.12, [1, 0, 0], ROT, K.solid);
      }
    }
  }, [0.6, 1.6]),
  eigen(BURG + ' ruin turnier', 'sage', 'Aus den Sagen', GR, 'boden', [1.8, 1.7], [['Schwert im Stein', 'stein'], ['Runder Tisch', 'tisch'], ['Drachenhort', 'hort']], (z) => {
    const { g, r, S, a } = z,
      w = wa(z),
      e = auf(z, 0, 0, 0, 0.5);
    if (a === 'stein') {
      steinig(g, () => {
        g.sphere(e.p(0, 0.18, 0), 0.52, 0.42, 0.45, stoneC(r, S.sc, 0.4), 0, 9, 5);
        for (let i = 0; i < 4; i++) g.sphere(auf(z, Math.sin(i * 1.7) * 0.55, Math.cos(i * 1.7) * 0.5, 0, 0.1).p(0, 0.05, 0), r.r(0.1, 0.18), 0.12, 0.13, stoneC(r, S.sc, 0.4), 0, 6, 3);
      });
      klinge(g, neige(e.sub(0.02, 1.45, 0), Math.PI + 0.06), 1.0, hex(0xc8d4e0));
      for (let i = 0; i < 12; i++) g.leaf(e.p(r.r(-0.4, 0.4), 0.5 - r() * 0.15, r.r(0.05, 0.4)), 0.17, [0, 1, 0.5], vary(r, T.LEAF, 0.25));
      lampe(g, e.p(0, 1.1, 0.3), 1.8);
    } else if (a === 'tisch') {
      steinig(g, () => g.cyl(e, 0, -0.15, 0, 0.2, 0.16, 0.8, 9, stoneC(r, S.sc, 0.3)));
      for (let i = 0; i < 12; i++) g.quad(e.p(0, 0.75, 0), ...[0, 0.5, 1].map((k) => e.p(Math.sin((i + k) * 0.5236) * 0.72, 0.75, Math.cos((i + k) * 0.5236) * 0.72)), i % 2 ? w.a : WEISS, 0, null, 0.3, [0, 1, 0]);
      g.cyl(e, 0, 0.66, 0, 0.72, 0.74, 0.088, 16, S.tc, 0, false);
      dreh(g, e, [[0.06, 0.75], [0.015, 0.79], [0.015, 0.86], [0.075, 0.92], [0.07, 1.03], [0.055, 1.0]], 8, GOLD);
      for (let i = 0; i < 5; i++) {
        const t = i * 1.257 + 0.3,
          q = auf(z, Math.sin(t) * 1.0, Math.cos(t) * 1.0, t + Math.PI, 0.12);
        brett(g, q, -0.15, 0.15, 0.4, 0.45, -0.15, 0.15, S.wc);
        for (const s of [-1, 1]) brett(g, q, s * 0.12 - 0.025, s * 0.12 + 0.025, -0.15, 0.4, -0.13, 0.13, S.tc);
        brett(g, q, -0.15, 0.15, 0.45, 0.95, -0.17, -0.13, S.wc);
        klotz(g, q, -0.1, 0.1, 0.62, 0.86, -0.185, -0.17, i % 2 ? w.a : w.b);
      }
    } else {
      for (const [R, h] of [[0.55, 0.16], [0.36, 0.3], [0.18, 0.4]]) dreh(g, e, [[R, -0.03], [R * 0.7, h * 0.8], [0, h]], 11, () => vary(r, GOLD, 0.12), { falt: 0.06 });
      for (let i = 0; i < 20; i++) g.cyl(auf(z, r.r(-0.6, 0.6), r.r(-0.55, 0.6), 0, 0.02).sub(0, 0, 0), 0, 0, 0, 0.035, 0.035, 0.014, 6, vary(r, GOLD, 0.1));
      const k = e.sub(-0.25, 0.22, 0.18, 0.3);
      g.cyl(k, 0, 0, 0, 0.11, 0.12, 0.06, 9, GOLD, 0, false);
      for (let i = 0; i < 6; i++) g.cyl(k, Math.sin(i * 1.05) * 0.115, 0.05, Math.cos(i * 1.05) * 0.115, 0.032, 0.003, 0.08, 4, GOLD, 0, false);
      klinge(g, neige(e.sub(0.3, 0.95, 0), Math.PI - 0.2), 0.8);
      schild(g, { at: (u, v, o) => kipp(e.sub(0.35, 0.05, 0.42, 0.3), 0.6).p(u, 0.25 + v, o) }, 0.27, w);
      for (let i = 0; i < 6; i++) kug(g, e, r.r(-0.35, 0.35), 0.24, r.r(-0.1, 0.35), 0.035, 0.03, 0.035, [ROT, hex(0x3a8ad0), hex(0x3fae6a)][i % 3], 5, 3, i % 2 ? K.fire : 0);
      // ein kleiner Drache schläft obenauf
      const c = hex(0x7a3a5a),
        P = Array.from({ length: 9 }, (_, i) => [Math.sin(i * 0.62) * 0.2, 0.44 + (i === 8 ? 0.02 : 0), -0.05 + Math.cos(i * 0.62) * 0.17, [0.01, 0.03, 0.05, 0.07, 0.085, 0.085, 0.065, 0.05, 0.05][i]]);
      ast(g, e, P, 6, () => vary(r, c, 0.1));
      ast(g, e, [[P[8][0], 0.47, P[8][2], 0.055], [P[8][0] + 0.1, 0.46, P[8][2] + 0.09, 0.04, 0.03], [P[8][0] + 0.15, 0.45, P[8][2] + 0.13, 0.015]], 6, c);
      for (const s of [-1, 1]) g.cyl(e, P[8][0] - s * 0.03, 0.5, P[8][2] + s * 0.03, 0.015, 0.003, 0.07, 4, GOLD, 0, false);
      lampe(g, e.p(0, 0.6, 0.3), 1.8);
    }
  }, [0.7, 1.5]),
  eigen(BURG + ' turnier', 'thron', 'Thron', GR, 'boden', [1.6, 2.0], [['Leerer Thron', 'leer'], ['König sitzt', 'koenig'], ['Tribüne', 'tribuene']], (z) => {
    const { g, r, S, a } = z,
      w = wa(z),
      e = auf(z, 0, 0, 0, 0.6);
    if (a === 'tribuene') {
      for (let i = 0; i < 2; i++) brett(g, e, -0.95, 0.95, -0.15, 0.3 + i * 0.35, i ? -0.65 : -0.1, i ? -0.1 : 0.4, vary(r, S.wc, 0.08));
      for (let i = 0; i < 10; i++) klotz(g, e, -0.95 + i * 0.19, -0.765 + i * 0.19, 0, 0.3, 0.4, 0.42, i % 2 ? WEISS : w.a);
      for (const x of [-0.92, 0.92]) for (const y of [-0.62, 0.36]) stab(g, e, [x, 0, y], [x, y < 0 ? 2.15 : 1.9, y], 0.032, S.tc);
      for (let i = 0; i < 8; i++) {
        const u = -1.0 + i * 0.25,
          c = i % 2 ? WEISS : w.a;
        g.hex8([e.p(u, 1.9, 0.45), e.p(u + 0.25, 1.9, 0.45), e.p(u + 0.25, 2.16, -0.7), e.p(u, 2.16, -0.7), e.p(u, 1.93, 0.45), e.p(u + 0.25, 1.93, 0.45), e.p(u + 0.25, 2.19, -0.7), e.p(u, 2.19, -0.7)], c);
        g.quad(e.p(u, 1.92, 0.455), e.p(u + 0.25, 1.92, 0.455), e.p(u + 0.125, 1.74, 0.455), e.p(u + 0.125, 1.74, 0.455), c, K.solid);
      }
      const z2 = (q, o) => mann(z, q, { pose: 'sitz', nick: 0.05, ...o });
      z2(e.sub(-0.35, 0.2, -0.32), { art: 'kleid', c: w.b, hut: 'krone', re: [0.28, 1.42, 0.3], li: [-0.12, 1.0, 0.34] });
      z2(e.sub(0.38, 0.2, -0.32), { art: 'robe', c: w.a, hut: 'feder', bart: 1, re: [0.2, 1.05, 0.32], li: [-0.2, 1.05, 0.32] });
      return;
    }
    steinig(g, () => {
      g.box(e, 0, -0.2, 0.05, 1.3, 0.32, 1.1, stoneC(r, S.sc, 0.3));
      g.box(e, 0, 0.12, -0.03, 1.0, 0.13, 0.85, S.lt);
    });
    klotz(g, e, -0.22, 0.22, 0.245, 0.26, -0.3, 0.41, w.a);
    klotz(g, e, -0.22, 0.22, 0.12, 0.135, 0.4, 0.62, w.a);
    const q = e.sub(0, 0.25, -0.12),
      m = boxMap(q);
    brett(g, q, -0.3, 0.3, 0, 0.42, -0.24, 0.2, S.tc);
    klotz(g, q, -0.27, 0.27, 0.42, 0.47, -0.2, 0.2, w.a);
    brett(g, q, -0.32, 0.32, 0.3, 1.25, -0.3, -0.2, S.tc);
    klotz(g, q, -0.24, 0.24, 0.5, 1.15, -0.2, -0.185, w.a);
    zeichen(g, { at: (u, v, o) => m.at(u, 0.92 + v, -0.184 + o) }, 0.17, w.z, GOLD);
    g.hq(m, -0.32, 0.32, -0.02, 0.02, 1.25, 1.5, -0.29, -0.21, S.tc);
    kug(g, q, 0, 1.53, -0.25, 0.06, 0.06, 0.06, GOLD);
    for (const s of [-1, 1]) {
      kug(g, q, s * 0.32, 1.31, -0.25, 0.05, 0.05, 0.05, GOLD);
      brett(g, q, s * 0.32 - 0.045, s * 0.32 + 0.045, 0.3, 0.72, 0.1, 0.18, S.tc);
      brett(g, q, s * 0.32 - 0.05, s * 0.32 + 0.05, 0.7, 0.76, -0.2, 0.22, S.wc);
      kug(g, q, s * 0.32, 0.76, 0.22, 0.05, 0.05, 0.05, GOLD);
    }
    if (a === 'koenig') {
      mann(z, q.sub(0, 0.0, 0), { pose: 'sitz', art: 'robe', c: w.a, hut: 'krone', bart: 1, haar: hex(0xc8c0b4), re: [0.31, 1.17, 0.2], li: [-0.31, 1.15, 0.18] });
      stab(g, q, [0.31, 0.72, 0.24], [0.33, 1.3, 0.26], 0.014, GOLD);
      kug(g, q, 0.33, 1.34, 0.26, 0.045, 0.05, 0.045, GOLD);
    } else {
      katze(g, q.sub(0, 0.47, 0.0, 0.4), r, 'schlaf');
      for (const s of [-1, 1]) {
        stab(g, auf(z, s * 0.75, 0.1, 0, 0.05), [0, -0.1, 0], [0, 1.9, 0], 0.024, PAL.wood[2]);
        tuch(z, auf(z, s * 0.75, 0.1, 0, 0.05).sub(0, 1.85, 0.03), 0.3, 0.75, s > 0 ? w : { ...w, a: w.b, b: w.a });
      }
    }
  }, [0.7, 1.4]),
  eigen(BURG + ' turnier rathaus wacht', 'pokal', 'Preise und Kränze', GR, 'boden', [1.4, 1.6], [['Siegerpokal', 'pokal'], ['Wappenpfahl', 'pfahl'], ['Truhe voll Gold', 'truhe']], (z) => {
    const { g, r, S, a } = z,
      w = wa(z),
      e = auf(z, 0, 0, 0, 0.45);
    if (a === 'pokal') {
      steinig(g, () => (g.box(e, 0, -0.2, 0, 0.6, 0.7, 0.6, stoneC(r, S.sc, 0.3)), g.box(e, 0, 0.5, 0, 0.7, 0.08, 0.7, S.lt)));
      klotz(g, e, -0.2, 0.2, 0.1, 0.59, 0.3, 0.36, w.a);
      klotz(g, e, -0.2, 0.2, 0.58, 0.595, -0.34, 0.36, w.a);
      zeichen(g, { at: (u, v, o) => e.p(u, 0.36 + v, 0.36 + o) }, 0.15, w.z, GOLD);
      dreh(g, e, [[0.14, 0.595], [0.12, 0.64], [0.035, 0.68], [0.04, 0.78], [0.16, 0.86], [0.2, 1.05], [0.19, 1.12], [0.15, 1.08]], 13, () => vary(r, GOLD, 0.05));
      for (const s of [-1, 1]) g.arc({ at: (u, v, o) => e.p(s * (0.19 + u), 0.99 + v, o) }, 0, 0, 0.07, 0.1, -1.6, 1.6, 6, -0.015, 0.015, GOLD);
      for (let i = 0; i < 18; i++) g.leaf(e.p(Math.sin(i * 0.35) * 0.27, 0.64, Math.cos(i * 0.35) * 0.27), 0.14, [Math.sin(i), 1, Math.cos(i)], vary(r, T.LEAF, 0.2));
    } else if (a === 'pfahl') {
      stab(g, e, [0, -0.2, 0], [0, 2.2, 0], 0.05, S.tc, 7);
      kug(g, e, 0, 2.26, 0, 0.08, 0.08, 0.08, GOLD);
      const vs = [w, { a: w.b, b: WEISS, z: (w.z + 1) % 6 }, { a: PAL.paint[(w.z + 2) % 7], b: GOLD, z: (w.z + 2) % 6 }, { a: WEISS, b: w.a, z: (w.z + 3) % 6 }];
      for (let i = 0; i < 4; i++) schild(g, { at: (u, v, o) => e.p((i % 2 ? 0.24 : -0.24) + u, 1.85 - ((i / 2) | 0) * 0.62 + v, 0.07 + o) }, 0.27, vs[i], i % 3 ? 'lang' : 'dreieck');
      for (const y of [1.88, 1.26]) stab(g, e, [-0.42, y, 0.04], [0.42, y, 0.04], 0.025, S.wc);
    } else {
      brett(g, e, -0.45, 0.45, -0.1, 0.38, -0.25, 0.25, vary(r, S.wc, 0.08));
      for (const x of [-0.33, 0.33]) klotz(g, e, x - 0.035, x + 0.035, -0.1, 0.39, -0.26, 0.265, IRON);
      klotz(g, e, -0.06, 0.06, 0.2, 0.36, 0.25, 0.28, GOLD);
      const d = kipp(e.sub(0, 0.38, -0.25), 0.45),
        m = { at: (u, v, o) => d.p(o, 0.25 + v, u) };
      holz(g, () => g.arc(m, 0, 0, 0.22, 0.27, Math.PI * 0.5, Math.PI * 1.5, 6, -0.46, 0.46, S.wc));
      dreh(g, e, [[0.4, 0.36], [0.3, 0.46], [0, 0.53]], 11, () => vary(r, GOLD, 0.12), { falt: 0.06, qz: 0.55 });
      for (let i = 0; i < 16; i++) g.cyl(e, r.r(-0.35, 0.35), 0.43 + r() * 0.05, r.r(-0.14, 0.18), 0.035, 0.035, 0.014, 6, vary(r, GOLD, 0.1));
      for (let i = 0; i < 5; i++) kug(g, e, r.r(-0.3, 0.3), 0.49, r.r(-0.08, 0.14), 0.035, 0.03, 0.035, [ROT, hex(0x3a8ad0), hex(0x3fae6a)][i % 3], 5, 3);
      schild(g, { at: (u, v, o) => kipp(auf(z, 0.62, 0.15, -0.3, 0.1), 0.25).p(u, 0.3 + v, o) }, 0.3, w);
    }
  }, [0.6, 1.5]),
  eigen(BURG + ' turnier wacht zLager', 'ritterzelt', 'Ritterzelt', GR, 'boden', [2.4, 2.8], [['Rund mit Fahne', 'rund'], ['Offen mit Lager', 'offen'], ['Doppelt gestreift', 'streif']], (z) => {
    const { g, r, a } = z,
      w = wa(z),
      e = auf(z, 0, 0, 0, 0.9),
      n = 12,
      R0 = 1.0,
      p = (i, R, y) => e.p(Math.sin((i / n) * TAU + 0.262) * R, y, Math.cos((i / n) * TAU + 0.262) * R),
      c = (i) => (a === 'streif' ? (i % 2 ? WEISS : w.a) : i % 4 < 2 ? w.a : w.b);
    for (let i = 0; i < n; i++) {
      const k = i % n,
        tor = k === n - 1; // vorn offen
      if (!tor) {
        g.quad(p(i, R0, -0.05), p(i + 1, R0, -0.05), p(i + 1, R0 * 0.94, 1.35), p(i, R0 * 0.94, 1.35), c(i), K.solid);
        g.quad(p(i + 1, R0 - 0.02, -0.05), p(i, R0 - 0.02, -0.05), p(i, R0 * 0.94 - 0.02, 1.35), p(i + 1, R0 * 0.94 - 0.02, 1.35), mal(c(i), 0.6), K.solid);
      }
      g.quad(p(i, R0 * 1.02, 1.33), p(i + 1, R0 * 1.02, 1.33), p(i + 1, 0.42, 1.98), p(i, 0.42, 1.98), c(i + 1), K.solid);
      g.quad(p(i, 0.42, 1.98), p(i + 1, 0.42, 1.98), p(i + 1, 0.03, 2.6), p(i, 0.03, 2.6), c(i + 1), K.solid);
      g.quad(p(i, R0 * 1.03, 1.34), p(i + 0.5, R0 * 1.04, 1.16), p(i + 1, R0 * 1.03, 1.34), p(i + 0.5, R0 * 1.03, 1.34), GOLD, K.solid);
    }
    for (const s of [0, 1]) { // aufgeschlagene Tür
      const q = (t, y) => p(n - 1 + s + (s ? 1 : -1) * t * 0.35, R0 * 1.0 + t * 0.12, y);
      const v = [q(0, 1.33), q(1, 0.9), q(0.6, -0.03), q(0, -0.05)];
      g.quad(...v, w.b, K.solid), g.quad(...v.slice().reverse(), w.b, K.solid);
    }
    stab(g, e, [0, 2.5, 0], [0, 3.05, 0], 0.02, PAL.wood[2]);
    kug(g, e, 0, 2.62, 0, 0.055, 0.055, 0.055, GOLD);
    tuch(z, e.sub(0.2, 3.02, 0), 0.38, 0.28, w, 0);
    if (a === 'offen') {
      const q = e.sub(0.0, 0, 0.25);
      klotz(g, q, -0.5, 0.45, 0, 0.16, -0.55, -0.05, hex(0x8a6a48));
      kug(g, q, -0.36, 0.2, -0.3, 0.11, 0.06, 0.17, WEISS, 7, 4);
      helm(g, auf(z, 0.35, 1.05, 0.2, 0.1).sub(0, 0.04, 0), r, w.a);
      lampe(g, e.p(0, 1.2, 0.3), 3);
      g.box(e, 0, 1.25, 0.3, 0.1, 0.14, 0.1, T.LICHT, K.glow);
    } else schild(g, { at: (u, v, o) => kipp(auf(z, 0.72, 0.95, 0.5, 0.1), 0.25).p(u, 0.4 + v, o) }, 0.36, w);
  }, [0.8, 1.4]),
  eigen(BURG + ' wacht turnier rathaus', 'lagekarte', 'Burgrat', GR, 'boden', [2.0, 1.9], [['Karte der Gegend', 'karte'], ['Festmahl', 'mahl'], ['Schach', 'schach']], (z) => {
    const { g, r, a } = z,
      w = wa(z),
      e = auf(z, 0, 0, 0, 0.6),
      q = e.sub(0, 0.74, 0);
    tisch(z, e, 1.25, 0.72, 0.74);
    if (a === 'karte') {
      const p = (u, v) => q.p(u, 0.012 + 0.01 * Math.sin(u * 6), v);
      for (let i = 0; i < 6; i++) g.quad(p(-0.5 + i / 6, 0.3), p(-0.5 + (i + 1) / 6, 0.3), p(-0.5 + (i + 1) / 6, -0.3), p(-0.5 + i / 6, -0.3), vary(r, L.PAPIER, 0.03), 0, null, 0.3, [0, 1, 0]);
      for (let i = 0; i < 5; i++) g.quad(p(-0.45 + i * 0.17, 0.05 + 0.1 * Math.sin(i)), p(-0.28 + i * 0.17, 0.05 + 0.1 * Math.sin(i + 1)), p(-0.28 + i * 0.17, 0.0 + 0.1 * Math.sin(i + 1)), p(-0.45 + i * 0.17, 0.0 + 0.1 * Math.sin(i)), hex(0x5a9ab8), 0, null, 0.3, [0, 1, 0]);
      for (const [x, y] of [[-0.3, -0.18], [0.25, 0.2]]) for (const [dx, h] of [[-0.05, 0.1], [0, 0.07], [0.05, 0.1]]) klotz(g, q, x + dx - 0.025, x + dx + 0.025, 0.02, 0.02 + h, y - 0.025, y + 0.025, x < 0 ? w.a : w.b);
      for (let i = 0; i < 4; i++) stab(g, q, [-0.05 + i * 0.1, 0.02, -0.1 + (i % 2) * 0.2], [-0.05 + i * 0.1, 0.13, -0.1 + (i % 2) * 0.2], 0.005, DARK, 3), klotz(g, q, -0.05 + i * 0.1, 0.0 + i * 0.1, 0.09, 0.13, -0.102 + (i % 2) * 0.2, -0.098 + (i % 2) * 0.2, i % 2 ? w.b : w.a);
      knappe(z, e.sub(0.05, 0, -0.6), w, { hut: 'krone', bart: 1, beug: 0.12, re: [0.24, 1.0, 0.4], li: [-0.24, 1.0, 0.36] });
      kerze(g, q, 0.52, 0, -0.28, 0.16);
      lampe(g, q.p(0.5, 0.4, -0.2), 2);
    } else if (a === 'mahl') {
      klotz(g, q, -0.3, 0.3, 0, 0.012, -0.37, 0.37, w.a);
      g.cyl(q, 0, 0.012, 0, 0.27, 0.27, 0.02, 12, GOLD);
      ast(g, q, [[-0.2, 0.09, 0, 0.05], [-0.1, 0.13, 0, 0.11, 0.1], [0.08, 0.12, 0, 0.09], [0.16, 0.1, 0, 0.04]], 8, hex(0xa8622a)); // Braten
      for (const s of [-1, 1]) ast(g, q, [[0.05, 0.1, s * 0.08, 0.045], [0.17, 0.13, s * 0.12, 0.03], [0.25, 0.17, s * 0.13, 0.014]], 5, hex(0xb8702e)), kug(g, q, 0.27, 0.18, s * 0.13, 0.022, 0.022, 0.022, WEISS, 5, 3);
      for (let i = 0; i < 7; i++) kug(g, q, Math.sin(i * 0.9) * 0.22, 0.05, Math.cos(i * 0.9) * 0.2, 0.035, 0.035, 0.035, [ROT, hex(0xb8b83a)][i % 2], 5, 3);
      for (const s of [-1, 1]) {
        becher(g, q, s * 0.5, 0, 0.15, r, GOLD);
        dreh(g, q, [[0.04, 0], [0.012, 0.03], [0.012, 0.13], [0.04, 0.15]], 7, GOLD, { x: s * 0.42, z: -0.2 });
        kerze(g, q, s * 0.42, 0.15, -0.2, 0.12);
      }
      hocker(z, e.sub(0, 0, -0.62), 0.45);
      mann(z, e.sub(0, 0, -0.66), { pose: 'sitz', art: 'robe', c: w.b, hut: 'krone', bart: 1, re: [0.26, 1.42, 0.38], li: [-0.24, 1.15, 0.4] });
      becher(g, e.sub(0.26, 1.03, -0.24), 0, 0, 0, r, GOLD);
      lampe(g, q.p(0, 0.5, 0), 2.6);
    } else {
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) klotz(g, q, -0.24 + i * 0.08, -0.16 + i * 0.08, 0, 0.02, -0.24 + j * 0.08, -0.16 + j * 0.08, (i + j) % 2 ? hex(0xe8d8b0) : hex(0x5a3a24));
      for (let i = 0; i < 9; i++) {
        const s = i % 2 ? 1 : -1,
          x = s * (0.2 - ((i * 5) % 3) * 0.08),
          y = -0.2 + ((i * 7) % 6) * 0.08;
        g.cyl(q, x, 0.02, y, 0.024, 0.012, 0.07 + (i % 3) * 0.02, 6, s > 0 ? w.a : WEISS);
        kug(g, q, x, 0.1 + (i % 3) * 0.02, y, 0.017, 0.018, 0.017, s > 0 ? w.a : WEISS, 5, 3);
      }
      for (const s of [-1, 1]) {
        const k = e.sub(s * 0.92, 0, 0, (-s * Math.PI) / 2);
        hocker(z, k, 0.45);
        mann(z, k.sub(0, 0, -0.04), s < 0 ? { pose: 'sitz', art: 'rock', c: w.a, c2: w.b, hut: 'haar', bart: 1, re: [0.1, 1.42, 0.24], li: [-0.24, 1.14, 0.36], nick: 0.25 } : { pose: 'sitz', art: 'kleid', c: w.b, hut: 'krone', re: [0.12, 1.2, 0.44], li: [-0.2, 1.12, 0.36], nick: 0.25 });
      }
    }
  }, [0.7, 1.4]),
  eigen(BURG + ' forsthaus turnier', 'trophaee', 'Trophäen', GR, 'wand', [1.4, 1.4, -0.7], [['Drachenkopf', 'drache'], ['Zerbrochene Lanze', 'lanze'], ['Fahnenfächer', 'faecher']], (z) => {
    const { g, m, r, S, a } = z,
      w = wa(z),
      e = rahm((x, y, o) => m.at(x, y, o));
    if (a === 'drache') {
      const c = r.p([hex(0x4f8a3a), hex(0x8a3a2e), hex(0x3a6a8a)]);
      g.arc(m, 0, 0, 0, 0.42, 0, TAU, 12, -0.1, 0.07, vary(r, S.wc, 0.06));
      g.arc(m, 0, 0, 0.42, 0.47, 0, TAU, 12, -0.1, 0.09, GOLD);
      ast(g, e, [[0, -0.1, 0.02, 0.26, 0.24], [0, -0.02, 0.22, 0.2, 0.22], [0, 0.1, 0.4, 0.17, 0.17]], 9, (i, j) => vary(r, j % 5 ? c : mixc(c, GOLD, 0.45), 0.08));
      ast(g, e, [[0, 0.13, 0.34, 0.15, 0.14], [0, 0.17, 0.5, 0.18, 0.13], [0, 0.12, 0.68, 0.11, 0.07], [0, 0.1, 0.82, 0.1, 0.06], [0, 0.09, 0.88, 0.05]], 8, c);
      ast(g, e, [[0, 0.02, 0.45, 0.12, 0.035], [0, -0.05, 0.64, 0.085, 0.025], [0, -0.07, 0.79, 0.05, 0.02]], 6, mal(c, 0.8));
      for (const s of [-1, 1]) {
        kug(g, e, s * 0.12, 0.24, 0.55, 0.045, 0.045, 0.035, GOLD, 6, 4);
        kug(g, e, s * 0.13, 0.245, 0.58, 0.012, 0.032, 0.012, DARK, 4, 3);
        ast(g, e, [[s * 0.1, 0.24, 0.42, 0.045], [s * 0.2, 0.42, 0.28, 0.035], [s * 0.21, 0.6, 0.26, 0.004]], 5, L.PAPIER);
        for (let i = 0; i < 4; i++) g.cyl(e, s * (0.09 - i * 0.008), 0.02, 0.62 + i * 0.065, 0.003, 0.015, 0.06, 4, WEISS, 0, false);
      }
    } else if (a === 'lanze') {
      schild(g, { at: (u, v, o) => m.at(u, v - 0.05, 0.08 + o) }, 0.4, w);
      for (const s of [-1, 1]) {
        const q = neige(e.sub(s * 0.55, -0.5, 0.05), s * 0.75);
        ast(g, q, Array.from({ length: 6 }, (_, i) => [0, i * 0.24, 0, 0.036 - i * 0.002]), 6, (i) => (i % 2 ? WEISS : s > 0 ? w.a : w.b));
        if (s > 0) g.cyl(q, 0, 1.2, 0, 0.04, 0.003, 0.12, 5, STAHL);
        else for (let i = 0; i < 4; i++) stab(g, q, [0, 1.18, 0], [(i - 1.5) * 0.03, 1.32 + (i % 2) * 0.06, 0.01], 0.01, PAL.wood[2], 3);
      }
      g.arc(m, 0, 0.42, 0.13, 0.19, 0, TAU, 10, 0.06, 0.1, T.LEAF);
      for (let i = 0; i < 10; i++) g.leaf(m.at(Math.cos(i * 0.628) * 0.16, 0.42 + Math.sin(i * 0.628) * 0.16, 0.12), 0.1, [0, 0.3, 1], vary(r, i % 3 ? T.LEAF : GOLD, 0.2));
    } else {
      for (let i = 0; i < 5; i++) {
        const q = neige(e.sub(0, -0.45, 0.06 + (i % 2) * 0.03), (i - 2) * -0.38),
          c = [w.a, WEISS, w.b, WEISS, w.a][i];
        stab(g, q, [0, 0, 0], [0, 1.05, 0], 0.016, PAL.wood[2]);
        g.cyl(q, 0, 1.05, 0, 0.022, 0.002, 0.09, 4, GOLD);
        for (const o of [0.006, -0.006]) {
          const v = [q.p(0.01, 0.62, o), q.p(0.24, 0.68, o), q.p(0.3, 0.98, o), q.p(0.01, 1.02, o)];
          g.quad(...(o > 0 ? v : v.reverse()), c, K.solid);
        }
      }
      schild(g, { at: (u, v, o) => m.at(u, -0.38 + v, 0.13 + o) }, 0.28, w);
    }
  }, [0.6, 1.7]),
];
