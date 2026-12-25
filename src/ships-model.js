// Schiffe: Arten, Farben, Ladung, Zier. Jedes Schiff ist anders, der Zufall hängt nur an seiner Nummer.
import { K, M } from './geo.js';
import { hex, rng, vary, lerp, clamp, mixc, hyp, TAU } from './util.js';
import { PAL, IRON, GOLD, DARK } from './parts.js';
import { Werft, Rumpf, haut, innen, leiste, gerippe, kiel, deck, spiegel, kastell, segelwerk, Z0, add3, mix3, dark } from './ships-hull.js';
// L: von bis, std: Länge bei einem Klick, b: Breite je Länge
export const ART = {
  boot: { n: 'Ruderboot', L: [2.9, 4.6], std: 3.6, b: 0.37 },
  fischer: { n: 'Fischerboot', L: [4.4, 7.4], std: 5.8, b: 0.34 },
  faehre: { n: 'Fähre', L: [5, 9], std: 6.6, b: 0.4 },
  kahn: { n: 'Lastkahn', L: [6.4, 12], std: 9, b: 0.27 },
  lang: { n: 'Langschiff', L: [8.5, 17], std: 12.5, b: 0.215 },
  kogge: { n: 'Kogge', L: [8.5, 14.5], std: 11.5, b: 0.36 },
  karavelle: { n: 'Karavelle', L: [12, 20], std: 16, b: 0.29 },
};
export const breite = (k, L) => Math.round(ART[k].b * L * (k === 'boot' ? 1 : lerp(1.06, 0.95, (L - ART[k].L[0]) / (ART[k].L[1] - ART[k].L[0]))) * 100) / 100;
export const SEGEL = [0xeee4cc, 0xb23a2c, 0x2f6288, 0xd9a13a, 0x4e7a45, 0x8c4a34, 0x5d4680, 0x3b3f4a].map(hex);
export const MUSTER = ['Glatt', 'Längs gestreift', 'Quer gestreift', 'Halbiert', 'Geviert', 'Rauten', 'Rand'];
export const LADUNG = { faesser: 'Fässer', kisten: 'Kisten', saecke: 'Säcke', wolle: 'Ballen', fisch: 'Fisch', leer: 'Leer' };
// ---------- Zeichen aus Vierecken im Feld -1 bis 1, y nach oben ----------
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]],
  ringQ = (cx, cy, r0, r1, n, a0 = 0, a1 = TAU) =>
    [...Array(n)].map((_, i) => {
      const a = lerp(a0, a1, i / n),
        b = lerp(a0, a1, (i + 1) / n),
        f = (t, r) => [cx + Math.sin(t) * r, cy + Math.cos(t) * r];
      return [f(a, r0), f(b, r0), f(b, r1), f(a, r1)];
    }),
  zack = (n, r0, r1, w = 0.5) =>
    [...Array(n)].map((_, i) => {
      const a = (i / n) * TAU,
        d = (TAU / n) * w,
        f = (t, r) => [Math.sin(t) * r, Math.cos(t) * r];
      return [f(a - d, r0), f(a, r0 * 0.96), f(a + d, r0), f(a, r1)];
    });
const tatze = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => {
  const f = (u, v) => [x * u - y * v, y * u + x * v];
  return [f(0.1, -0.1), f(0.9, -0.36), f(0.9, 0.36), f(0.1, 0.1)];
});
export const ZEICHEN = {
  kreuz: ['Kreuz', () => [...tatze, box(-0.1, -0.1, 0.1, 0.1)]],
  sonne: ['Sonne', () => [...ringQ(0, 0, 0, 0.42, 12), ...zack(12, 0.52, 0.98, 0.42)]],
  krone: ['Krone', () => [box(-0.72, -0.6, 0.72, -0.32), ...[-0.62, 0, 0.62].map((x) => [[x - 0.26, -0.27], [x + 0.26, -0.27], [x * 1.12 + 0.03, 0.5], [x * 1.12 - 0.03, 0.5]]), ...[-0.36, 0.36].map((x) => [[x - 0.2, -0.27], [x + 0.2, -0.27], [x + 0.03, 0.12], [x - 0.03, 0.12]]), ...[-0.7, 0, 0.7].flatMap((x) => ringQ(x, 0.6, 0, 0.12, 6))]],
  anker: ['Anker', () => [box(-0.09, -0.72, 0.09, 0.5), box(-0.42, 0.24, 0.42, 0.4), ...ringQ(0, 0.68, 0.1, 0.22, 10), ...ringQ(0, -0.1, 0.55, 0.74, 8, TAU * 0.28, TAU * 0.72), [[-0.86, -0.18], [-0.45, -0.3], [-0.66, 0.02], [-0.76, 0.12]], [[0.45, -0.3], [0.86, -0.18], [0.76, 0.12], [0.66, 0.02]]]],
  fisch: ['Fisch', () => [[[-0.9, -0.02], [-0.5, -0.27], [-0.5, 0.27], [-0.9, 0.02]], box(-0.5, -0.27, -0.1, 0.27), [[-0.1, -0.27], [0.45, -0.09], [0.45, 0.09], [-0.1, 0.27]], [[0.4, -0.05], [0.9, -0.36], [0.76, 0], [0.4, 0.05]], [[0.4, -0.05], [0.76, 0], [0.9, 0.36], [0.4, 0.05]], [[-0.35, 0.27], [0.05, 0.25], [0.1, 0.46], [-0.1, 0.44]]]],
  stern: ['Stern', () => [...ringQ(0, 0, 0, 0.38, 8), ...zack(8, 0.36, 0.98, 0.5)]],
  mond: [
    'Mond',
    () => {
      const f = (t) => {
        const a = lerp(0.06, 0.94, t) * TAU,
          w = 0.36 * Math.sin(Math.PI * t);
        return [
          [Math.sin(a) * 0.86, Math.cos(a) * 0.86],
          [Math.sin(a) * (0.86 - w), Math.cos(a) * (0.86 - w) + w * 0.2],
        ];
      };
      return [...Array(10)].map((_, i) => {
        const a = f(i / 10),
          b = f((i + 1) / 10);
        return [a[0], b[0], b[1], a[1]];
      });
    },
  ],
  turm: ['Turm', () => [box(-0.45, -0.85, -0.16, 0.2), box(0.16, -0.85, 0.45, 0.2), box(-0.16, -0.3, 0.16, 0.2), box(-0.58, 0.2, 0.58, 0.46), box(-0.58, 0.46, -0.3, 0.74), box(-0.14, 0.46, 0.14, 0.74), box(0.3, 0.46, 0.58, 0.74), box(-0.7, -0.98, 0.7, -0.85)]],
  rose: ['Rose', () => [0, 1, 2, 3, 4].flatMap((i) => ringQ(Math.sin((i / 5) * TAU) * 0.55, Math.cos((i / 5) * TAU) * 0.55, 0.0, 0.33, 8))],
  baum: ['Baum', () => [box(-0.1, -0.86, 0.1, 0), ...[[0, 0.62, 0.3], [-0.38, 0.4, 0.3], [0.38, 0.4, 0.3], [-0.58, 0.02, 0.28], [0.58, 0.02, 0.28], [0, 0.2, 0.42]].flatMap(([x, y, q]) => ringQ(x, y, 0, q, 9)), [[-0.42, -0.98], [0.42, -0.98], [0.1, -0.72], [-0.1, -0.72]]]],
  rad: [
    'Steuerrad',
    () => [
      ...ringQ(0, 0, 0.5, 0.66, 16),
      ...ringQ(0, 0, 0, 0.17, 8),
      ...[...Array(8)].map((_, i) => {
        const a = (i / 8) * TAU,
          c = Math.cos(a),
          s = Math.sin(a),
          f = (x, y) => [x * c + y * s, y * c - x * s];
        return [f(-0.045, 0.15), f(0.045, 0.15), f(0.06, 0.95), f(-0.06, 0.95)];
      }),
    ],
  ],
};
// ---------- Aussehen ----------
export function stil(it) {
  const r = rng(it.seed || 1, 91),
    big = it.k === 'kogge' || it.k === 'karavelle',
    s = {
      holz: vary(r, r.p([PAL.wood[0], PAL.wood[1], PAL.wood[2], hex(0x6f4a2c), hex(0xa07a4c)]), 0.12),
      teer: vary(r, r.p([hex(0x3a2b20), hex(0x4a3526), hex(0x2f2a28)]), 0.12),
      deck: vary(r, r.p([hex(0xa68a62), hex(0x937650), hex(0xb0976e)]), 0.08),
      farbe: r.p(PAL.paint),
      farbe2: r.p([hex(0xd9cba8), GOLD, hex(0xc8bfae), hex(0xb9822f)]),
      mast: vary(r, r.p([hex(0x9a7a4e), hex(0x866239), hex(0xae9164)]), 0.08),
    };
  const a0 = big ? r.p([0, 0, 1, 2, 3, 4]) : it.k === 'lang' ? r.p([1, 1, 2, 3, 0]) : r.p([5, 5, 0, 3, 1]),
    a = it.sc ? it.sc - 1 : a0;
  s.sc = vary(r, SEGEL[a], 0.05);
  s.s2 = a === 0 ? vary(r, SEGEL[r.p([1, 1, 2, 4, 3])], 0.05) : vary(r, SEGEL[r.is(0.8) ? 0 : 3], 0.04);
  if (a === 3) s.s2 = vary(r, SEGEL[r.p([0, 1, 0])], 0.05);
  const mu = it.k === 'lang' ? r.p([1, 1, 2, 5]) : big ? r.p([0, 0, 1, 3, 4, 6, 6]) : r.p([0, 0, 0, 1, 2]),
    em = big ? r.p(Object.keys(ZEICHEN)) : it.k === 'lang' && r.is(0.35) ? r.p(['sonne', 'mond', 'stern']) : 'ohne',
    la = r.p({ boot: ['leer', 'saecke', 'fisch'], fischer: ['fisch'], faehre: ['saecke', 'kisten', 'leer', 'faesser'], kahn: ['faesser', 'kisten', 'saecke', 'wolle'], lang: ['leer', 'kisten', 'faesser'], kogge: ['faesser', 'kisten', 'wolle', 'saecke'], karavelle: ['kisten', 'faesser', 'leer', 'saecke'] }[it.k]);
  s.mu = it.mu ?? mu;
  s.em = it.em ?? em;
  s.la = it.la ?? la;
  s.gold = a === 3 ? hex(0x8e2f2a) : r.is(0.5) ? GOLD : null;
  return s;
}
// Farbe eines Segels an der Stelle u, v
const segelFarbe = (s, r, mu = s.mu) => {
  const z = [];
  for (let i = 0; i < 40; i++) z.push(vary(r, [1, 1, 1], 0.045));
  return (u, v, a, b) => {
    let k = 0;
    if (mu === 1) k = (a >> 1) % 2;
    if (mu === 2) k = Math.floor(v * 7) % 2;
    if (mu === 3) k = +(u > 0.5);
    if (mu === 4) k = +(u > 0.5) ^ +(v > 0.5);
    if (mu === 5) k = ((a >> 1) + (b >> 1)) % 2;
    if (mu === 6) k = +(u < 0.09 || u > 0.91 || v < 0.1 || v > 0.9);
    const c = k ? s.s2 : s.sc,
      t = z[(a * 3 + (b >> 2) * 7) % 40], // Tuchbahnen
      n = 1 - 0.14 * Math.max(0, v - 0.75) * (1 + Math.sin(a * 7.3)); // unten etwas dunkler
    return [c[0] * t[0] * n, c[1] * t[1] * n, c[2] * t[2] * n];
  };
};
function zeichen(s, em, w, h, r) {
  const E = ZEICHEN[em];
  if (!E) return [];
  const hell = (c) => c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1,
    grund = s.mu === 0 || s.mu === 6 ? s.sc : mixc(s.sc, s.s2, 0.5),
    c = s.gold && hell(grund) < 0.3 ? s.gold : hell(grund) > 0.35 ? r.p([hex(0x8e2f2a), hex(0x2b3f5c), hex(0x3a2b20)]) : hex(0xf0e6cf),
    R = Math.min(w * 0.56, h * 0.36),
    out = [];
  for (const q of E[1]()) {
    const n = Math.max(1, Math.ceil((Math.max(hyp(q[1][0] - q[0][0], q[1][1] - q[0][1]), hyp(q[3][0] - q[0][0], q[3][1] - q[0][1]), hyp(q[2][0] - q[0][0], q[2][1] - q[0][1]) * 0.7) * R) / 0.4)),
      at = (a, b) => {
        const x = lerp(lerp(q[0][0], q[1][0], a), lerp(q[3][0], q[2][0], a), b),
          y = lerp(lerp(q[0][1], q[1][1], a), lerp(q[3][1], q[2][1], a), b);
        return [0.5 + (x * R) / (w * 2), 0.5 - (y * R) / h];
      };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) out.push({ p: [at(i / n, j / n), at((i + 1) / n, j / n), at((i + 1) / n, (j + 1) / n), at(i / n, (j + 1) / n)], c: vary(r, c, 0.05) });
  }
  return out;
}
// ---------- Kleinteile ----------
const fass = (g, r, x, y, z, s = 1, lie = 0) => {
  const c = vary(r, r.p(PAL.wood), 0.16),
    R = 0.24 * s,
    h = 0.62 * s,
    q = (a, t) => {
      const k = R * (0.82 + 0.18 * Math.sin(Math.PI * t)),
        u = Math.sin(a) * k,
        v = Math.cos(a) * k,
        w = t * h;
      return lie ? [x + w - h / 2, y + R + u, z + v] : [x + u, y + w, z + v];
    },
    cen = lie ? [x, y + R, z] : [x, y + h / 2, z],
    ww = r();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU,
      b = ((i + 1) / 9) * TAU,
      cc = vary(r, c, 0.12);
    for (const [t, u, k] of [[0, 0.14, 1], [0.14, 0.2, 0], [0.2, 0.8, 1], [0.8, 0.86, 0], [0.86, 1, 1]]) g.quad(q(a, t), q(b, t), q(b, u), q(a, u), k ? cc : IRON, 0, cen, ww * 0.97);
    g.quad(lie ? [x + h / 2, y + R, z] : [x, y + h - 0.03, z], q(a, 1), q((a + b) / 2, 1), q(b, 1), dark(c, 0.8), 0, cen, ww * 0.97);
  }
};
const kiste = (g, r, x, y, z, w, h, d) => {
  const c = vary(r, r.p([hex(0xb08a54), hex(0x9a7444), hex(0xc09c68)]), 0.12);
  for (let i = 0; i < 3; i++) g.box(Z0, x, y + (i * h) / 3, z, w, h / 3 - 0.012, d, vary(r, c, 0.1));
  for (const s of [-1, 1]) g.box(Z0, x + s * (w / 2 - 0.05), y - 0.005, z, 0.07, h + 0.02, d + 0.03, dark(c, 0.75));
};
const glattes = (g, f) => {
  const q = g.qk,
    m = g.mk;
  g.qk = 0;
  g.mk = 0;
  f();
  g.qk = q;
  g.mk = m;
};
const sack = (g, r, x, y, z, s = 1) =>
  glattes(g, () => {
    g.sphere([x, y + 0.13 * s, z], 0.24 * s, 0.16 * s, 0.2 * s, vary(r, r.p([hex(0xc4ad7e), hex(0xb49a6a), hex(0xa99a78)]), 0.12), 0, 8, 5);
    g.sphere([x + 0.22 * s, y + 0.17 * s, z], 0.05 * s, 0.06 * s, 0.05 * s, hex(0xa58c5c), 0, 5, 3);
  });
const ballen = (g, r, x, y, z) =>
  glattes(g, () => {
    g.box(Z0, x, y, z, 0.62, 0.36, 0.42, vary(r, r.p([hex(0xe0d6bd), hex(0xb9635a), hex(0x6f8fa6), hex(0xd2b36a)]), 0.1));
    for (const s of [-0.17, 0.17]) g.box(Z0, x + s, y - 0.01, z, 0.05, 0.385, 0.45, hex(0x8a7448));
  });
const korb = (g, r, x, y, z, s = 1) => {
  g.cyl(Z0, x, y, z, 0.16 * s, 0.22 * s, 0.2 * s, 9, vary(r, hex(0xb0834a), 0.12), 0, false);
  glattes(g, () => {
    for (let i = 0; i < 9; i++) g.sphere([x + r.r(-0.12, 0.12) * s, y + 0.19 * s + r() * 0.05, z + r.r(-0.12, 0.12) * s], 0.03, 0.025, 0.1, vary(r, hex(0xc2ced3), 0.15), 0, 5, 3);
  });
};
export function fracht(g, r, k, l, scale = 1) {
  if (k === 'leer') return;
  for (const [x, y, z] of l) {
    const a = [x + r.r(-0.05, 0.05), y, z + r.r(-0.05, 0.05)],
      s = scale * r.r(0.88, 1.08);
    g.wann(0.8 + 0.1 * r(), 6, 0.35);
    if (r.is(0.12)) continue;
    if (k === 'faesser') fass(g, r, ...a, s, r.is(0.35));
    else if (k === 'kisten') {
      const w = r.r(0.4, 0.62) * scale,
        h = r.r(0.32, 0.5) * scale;
      kiste(g, r, ...a, w, h, r.r(0.38, 0.55) * scale);
      if (r.is(0.4)) kiste(g, r, a[0], y + h, a[2], w * 0.7, h * 0.7, 0.32);
    } else if (k === 'saecke') {
      sack(g, r, ...a, s);
      if (r.is(0.5)) sack(g, r, a[0] + 0.06, y + 0.24 * s, a[2] + 0.05, s * 0.9);
    } else if (k === 'wolle') {
      ballen(g, r, ...a);
      if (r.is(0.45)) ballen(g, r, a[0] + 0.05, y + 0.37, a[2]);
    } else korb(g, r, ...a, s * 1.1);
  }
}
const lampe = (g, x, y, z, s = 1) => {
  const c = hex(0x3a3026);
  g.wann(0.88, 6, 0.4);
  g.box(Z0, x, y, z, 0.17 * s, 0.03, 0.17 * s, c);
  const n = g.n;
  glattes(g, () => g.box(Z0, x, y + 0.03, z, 0.13 * s, 0.2 * s, 0.13 * s, hex(0xffc868), K.glow));
  // immer an, wenn es dunkel ist
  for (let i = n; i < g.n; i++) for (let j = 3; j < 16; j += 4) g.D[1][i * 16 + j] = K.glow + 0.1;
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(Z0, x + a * 0.07 * s, y + 0.03, z + b * 0.07 * s, 0.022, 0.2 * s, 0.022, c);
  g.cyl(Z0, x, y + 0.03 + 0.2 * s, z, 0.13 * s, 0.02, 0.1 * s, 6, c);
  g.out.licht.push([x, y + 0.14, z]);
};
// Wimpel oder Fahne am Mast, weht nach vorn wie die Segel
const fahne = (g, x, y, z, l, h, c, c2, spitz = 1, at = 0.92) => {
  const cen = [x, y, z],
    n = 7,
    H = (t) => (spitz ? h * (1 - 0.85 * t) : h) / 2,
    w = g.r() * 0.9;
  g.wann(at, 6, 0.4);
  glattes(g, () => {
    for (let i = 0; i < n; i++)
      for (const k of [-1, 1]) {
        const a = i / n,
          b = (i + 1) / n;
        g.quad([x, y, z + a * l], [x, y, z + b * l], [x, y + k * H(b), z + b * l], [x, y + k * H(a), z + a * l], k > 0 ? c : c2, K.cloth, cen, w, [1, 0, 0]);
      }
  });
};
// runder Schild, zeigt waagerecht nach n
const schild = (g, r, p, n, R, a, b) => {
  const X = [n[2], 0, -n[0]],
    mu = r.i(3),
    c = add3(p, n, 0.07),
    q = (t, k) => add3(add3(add3(p, X, Math.cos(t) * k), [0, 1, 0], Math.sin(t) * k), n, 0.02),
    ww = r() * 0.98,
    m = 12;
  glattes(g, () => {
    for (let i = 0; i < m; i++) {
      const s = (i / m) * TAU,
        t = ((i + 1) / m) * TAU,
        col = mu === 0 ? (((i / 3) | 0) % 2 ? a : b) : mu === 1 ? (i < m / 2 ? a : b) : i % 2 ? a : b;
      g.quad(c, q(s, R), q((s + t) / 2, R), q(t, R), vary(r, col, 0.08), 0, add3(p, n, -0.2), ww);
    }
    g.sphere(add3(p, n, 0.07), 0.055, 0.055, 0.055, hex(0x8d8a80), 0, 6, 4);
  });
};
// Wappenschild mit Spitze an einer Wand
const wappen = (g, p, n, w, a, b) => {
  const X = [n[2], 0, -n[0]],
    P = (x, y) => add3(add3(add3(p, X, x * w), [0, 1, 0], y * w), n, 0.045);
  glattes(g, () => {
    g.quad(P(-0.5, 0.6), P(0, 0.6), P(0, 0), P(-0.5, 0), a, 0, null, 0.3, n);
    g.quad(P(0, 0.6), P(0.5, 0.6), P(0.5, 0), P(0, 0), b, 0, null, 0.3, n);
    g.quad(P(-0.5, 0), P(0, 0), P(0, -0.65), P(-0.32, -0.36), b, 0, null, 0.3, n);
    g.quad(P(0, 0), P(0.5, 0), P(0.32, -0.36), P(0, -0.65), a, 0, null, 0.3, n);
  });
};
// Tau in Ringen auf dem Deck
const taurolle = (g, r, x, y, z) => {
  g.wann(0.86, 6);
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 9; i++) {
      const R = 0.2 - k * 0.012,
        f = (i) => [x + Math.sin((i / 9) * TAU) * R, y + 0.03 + k * 0.045, z + Math.cos((i / 9) * TAU) * R];
      g.tube(f(i), f(i + 1), 0.026, vary(r, hex(0xb49c6a), 0.12), 4);
    }
};
// ---------- Tierköpfe am Bug ----------
function bugtier(g, H, r, art, st, stand) {
  if (art === 'ohne') return;
  const p0 = H.p(1, 1, 1);
  p0[0] = 0;
  g.wann(stand ? -9 : 0.3, 6, 0.5);
  const s = clamp(H.L / 12.5, 0.7, 1.25),
    col = art === 'schwan' ? hex(0xe8e2d2) : r.is(0.5) ? st.holz : dark(st.farbe, 1.05),
    gold = st.farbe2,
    // Hals schwingt erst nach vorn, dann zurück
    C = [[0, -0.5], [0.16, 0], [0.24, 0.5], [0.12, 0.95], [0.02, 1.25], [0.12, 1.5], [0.34, 1.6]].map(([z, y]) => [0, p0[1] + y * s, p0[2] + z * s]),
    R = [0.17, 0.165, 0.15, 0.13, 0.12, 0.125, 0.11].map((v) => v * s);
  for (let i = 0; i < 6; i++) for (const [a, b] of [[0, 0.5], [0.5, 1]]) g.holz(mix3(C[i], C[i + 1], a), mix3(C[i], C[i + 1], b), lerp(R[i], R[i + 1], a), lerp(R[i], R[i + 1], b), !a || art === 'schwan' ? col : mixc(col, gold, 0.5), 8);
  const h = C[6],
    at = (x, y, z) => [h[0] + x * s, h[1] + y * s, h[2] + z * s],
    bx = (y0, y1, z0, z1, w0, w1, c) => g.hex8([at(-w0, y0, z0), at(w0, y0, z0), at(w0, y1, z0), at(-w0, y1, z0), at(-w1, y0 + 0.02, z1), at(w1, y0 + 0.02, z1), at(w1, y1 - 0.04, z1), at(-w1, y1 - 0.04, z1)], c);
  if (art === 'schwan') {
    g.sphere(at(0, 0, 0.02), 0.13 * s, 0.13 * s, 0.19 * s, col, 0, 9, 6);
    bx(-0.09, 0.03, 0.16, 0.44, 0.07, 0.03, hex(0xd9822f));
    for (const e of [-1, 1]) g.sphere(at(e * 0.1, 0.05, 0.1), 0.025 * s, 0.025 * s, 0.03 * s, DARK, 0, 5, 3);
  } else if (art === 'pferd') {
    bx(-0.12, 0.15, -0.12, 0.24, 0.12, 0.1, col);
    bx(-0.14, 0.09, 0.22, 0.56, 0.095, 0.075, col);
    for (const e of [-1, 1]) {
      g.holz(at(e * 0.07, 0.12, -0.05), at(e * 0.09, 0.34, -0.03), 0.045 * s, 0.01, col, 5);
      g.sphere(at(e * 0.105, 0.06, 0.16), 0.022 * s, 0.028 * s, 0.03 * s, DARK, 0, 5, 3);
    }
    for (let i = 0; i < 9; i++) {
      const u = 1 + (i * 5) / 9,
        k = u | 0,
        p = mix3(C[k], C[k + 1], u - k);
      g.sphere([0, p[1], p[2] - 0.17 * s], 0.05 * s, 0.13 * s, 0.09 * s, gold, 0, 6, 4);
    }
  } else {
    // Drache: Oberkiefer, Unterkiefer, Zähne, Hörner, Kamm
    bx(-0.05, 0.16, -0.14, 0.2, 0.13, 0.12, col);
    bx(-0.01, 0.13, 0.18, 0.6, 0.115, 0.07, col);
    g.sphere(at(0, 0.13, 0.57), 0.075 * s, 0.06 * s, 0.06 * s, gold, 0, 6, 4);
    g.hex8([at(-0.1, -0.12, 0), at(0.1, -0.12, 0), at(0.1, -0.04, 0), at(-0.1, -0.04, 0), at(-0.055, -0.27, 0.5), at(0.055, -0.27, 0.5), at(0.055, -0.21, 0.5), at(-0.055, -0.21, 0.5)], col);
    g.balken(at(0, -0.1, 0.12), at(0, -0.15, 0.62), 0.07 * s, 0.03, hex(0xb23a2c));
    for (const e of [-1, 1]) {
      for (let i = 0; i < 4; i++) g.holz(at(e * 0.08, 0, 0.27 + i * 0.09), at(e * 0.075, -0.09, 0.28 + i * 0.09), 0.02 * s, 0.004, hex(0xefe6d2), 4);
      g.holz(at(e * 0.09, 0.13, -0.05), at(e * 0.17, 0.3, -0.26), 0.05 * s, 0.03, gold, 6);
      g.holz(at(e * 0.17, 0.3, -0.26), at(e * 0.13, 0.5, -0.32), 0.03 * s, 0.005, gold, 5);
      g.sphere(at(e * 0.115, 0.1, 0.13), 0.035 * s, 0.035 * s, 0.04 * s, hex(0xe9b93a), 0, 6, 4);
      g.sphere(at(e * 0.135, 0.1, 0.145), 0.016 * s, 0.022 * s, 0.022 * s, DARK, 0, 5, 3);
    }
    for (let i = 0; i < 8; i++) {
      const u = 0.6 + i * 0.6,
        k = u | 0,
        p = mix3(C[k], C[k + 1], u - k),
        q = (x, y, z) => [x, p[1] + y * s, p[2] + z * s];
      g.hex8([q(-0.02, -0.1, -0.1), q(0.02, -0.1, -0.1), q(0.02, 0.12, -0.1), q(-0.02, 0.12, -0.1), q(-0.01, -0.02, -0.15), q(0.01, -0.02, -0.15), q(0.01, 0.2, -0.3), q(-0.01, 0.2, -0.3)], gold);
    }
  }
}
// ---------- Mast mit Rah, Wanten, Mastkorb ----------
function mast(g, H, r, o, st, stand) {
  const { z, h, y = 0, R = 0.12, korb: kb, wanten = 3, top = 0.9, S = [] } = o,
    c = st.mast,
    P = (t) => [0, lerp(y, h, t), z];
  g.wann(stand ? -9 : 0.34, 3, 0.6);
  for (let i = 0; i < 4; i++) g.wann(stand ? -9 : 0.3 + i * 0.045, 6, 0.5).holz(P(i / 4), P((i + 1) / 4), R * (1 - 0.13 * i), R * (1 - 0.13 * (i + 1)), c, 8);
  g.sphere(add3(P(1), [0, 0.04, 0]), R * 0.75, R * 0.75, R * 0.75, st.farbe2, 0, 7, 5);
  for (const t of [0.12, 0.2]) g.cyl(Z0, 0, lerp(y, h, t), z, R * 1.12, R * 1.12, 0.09, 8, IRON, 0, false);
  g.wann(stand ? -9 : 0.44, 4, 0.5);
  for (const s of S) {
    const f = s.c,
      yard = s.typ === 'latein' ? [s.A, s.E] : [-1, 1].map((k) => [f[0] + Math.cos(s.a || 0) * s.wy * 1.06 * k, f[1] + 0.03, f[2] - Math.sin(s.a || 0) * s.wy * 1.06 * k]),
      m = mix3(yard[0], yard[1], 0.5),
      q = clamp(s.wy * 0.03, 0.045, 0.12);
    g.holz(m, yard[0], q, q * 0.55, c, 7);
    g.holz(m, yard[1], q, q * 0.55, c, 7);
    if (s.typ === 'latein') continue;
    for (const e of yard) g.tau(P(Math.min(1, (f[1] + s.wy * 0.42 - y) / (h - y))), e, 0, 0.014);
    // Brassen zum Rumpf
    for (const k of [-1, 1]) g.tau(yard[k > 0 ? 1 : 0], H.p(k, clamp(((f[2] - s.wy * 0.9) * 2) / H.L, -0.94, 0.9), 1), 0.25, 0.014);
  }
  g.wann(stand ? -9 : 0.56, 6, 0.45);
  if (wanten) {
    const T = P(top),
      sp = Math.min(0.62, H.L * 0.05);
    for (const s of [-1, 1]) {
      const F = [];
      for (let i = 0; i < wanten; i++) {
        const t = clamp(((z - sp * (0.25 + i)) * 2) / H.L, -0.96, 0.96),
          b = H.p(s, t, 1, 0.06);
        b[1] = o.want ?? b[1];
        F.push(b);
        g.tau(add3(T, [s * R, 0, 0]), b, 0, 0.02);
        g.box(Z0, b[0], b[1] - 0.12, b[2], 0.07, 0.16, 0.07, DARK);
      }
      if (H.L > 7 && wanten > 1) {
        const n = Math.floor((T[1] - F[0][1]) / 0.46);
        for (let i = 1; i < n - 1; i++) g.tau(mix3(F[0], T, i / n), mix3(F.at(-1), T, i / n), 0, 0.013);
      }
    }
  }
  if (kb) {
    const yk = lerp(y, h, top) - 0.05,
      w = kb;
    g.wann(stand ? -9 : 0.5, 6, 0.45);
    g.cyl(Z0, 0, yk - 0.12, z, w * 0.55, w * 0.8, 0.14, 10, st.holz);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU,
        b = ((i + 1) / 10) * TAU,
        q = (t, k, y) => [Math.sin(t) * k * w, yk + y, z + Math.cos(t) * k * w];
      g.hex8([q(a, 0.78, 0), q(b, 0.78, 0), q(b, 0.95, 0.5), q(a, 0.95, 0.5), q(a, 0.84, 0), q(b, 0.84, 0), q(b, 1.02, 0.5), q(a, 1.02, 0.5)], i % 2 ? st.farbe : st.farbe2);
    }
    g.out.platz.push({ p: [0, yk + 0.02, z + R + 0.12], a: 0, job: 'ausguck' });
  }
}
// Ruderblatt am Achtersteven mit Pinne
const ruder = (g, H, st, y, stand) => {
  g.wann(stand ? -9 : 0.36, 5, 0.45);
  const a = H.p(1, -1, 0.05),
    b = H.p(1, -1, 1),
    w = clamp(H.L * 0.045, 0.18, 0.6);
  g.hex8(
    [-0.05, 0.05].flatMap((x) => [
      [x, a[1] - 0.05, a[2] - 0.1],
      [x, a[1] - 0.05, a[2] - 0.1 - w],
      [x, lerp(a[1], b[1], 0.6), b[2] - 0.1 - w * 0.6],
      [x, b[1] + 0.05, b[2] - 0.1],
    ]),
    dark(st.holz, 0.85),
  );
  g.balken([0, b[1] + 0.1, b[2] - 0.22], [0, Math.max(y + 0.7, b[1] + 0.12), b[2] + 0.75], 0.07, 0.07, st.mast);
};
const segel = (o, s, r, em) => ({ nu: 12, nv: 10, a: 0, farbe: segelFarbe(s, r, o.mu ?? s.mu), zeichen: em ? zeichen(s, em, (o.wy + o.wf) / 2, o.h, r) : [], ...o });
const BAU = {
  boot(g, L, B, r, st, o) {
    const sp = r.is(0.45), // Heck mit Spiegel
      H = new Rumpf({ L, B, fb: 0.36, dr: 0.22, eb: 2.4, kb: 0.8, es: 2.4, ks: 0.8, ts: sp ? 0.62 : 0, sb: r.r(0.16, 0.3), ss: 0.12, kr: 0.02, krs: sp ? -0.05 : 0.02, sp: 2.4, sq: 0.62, fl: 0.24, rk: 0.35, rks: 0.12 });
    huelle(g, H, r, st, o, { n: 5, m: 9, floor: () => 0.07, band: r.is(0.7) ? 1 : 0, w: 0.055, spg: sp });
    g.wann(0.62, 4, 0.35);
    [-L * 0.3, -L * 0.02, L * 0.25].forEach((z, i) => g.box(Z0, 0, 0.24, z, H.hw((z * 2) / L, 0.26) * 1.94, 0.045, 0.22, vary(r, i ? st.deck : st.holz, 0.1)));
    const bx = H.hw(-0.2, 0.36);
    for (const s of [-1, 1]) g.box(Z0, s * bx, 0.37, -L * 0.1, 0.05, 0.09, 0.14, IRON);
    fracht(g, r, st.la, [[0.05, 0.09, L * 0.34], [-0.1, 0.09, -L * 0.36]], 0.72);
    g.out.riemen = [-1, 1].map((s) => [s * (bx + 0.02), 0.42, -L * 0.1, 1.05]);
    g.out.platz.push({ p: [0, 0.285, -0.02 * L], a: Math.PI, job: 'rudern' });
    if (L > 3.6) g.out.platz.push({ p: [0, 0.285, L * 0.25], a: Math.PI, job: 'sitzen' });
    if (r.is(0.5)) {
      g.wann(0.8, 6).tube([0.02, 0.2, -L * 0.47], [0.02, 1.0, -L * 0.47], 0.016, st.mast, 4);
      fahne(g, 0.02, 0.88, -L * 0.47, 0.42, 0.24, st.farbe, st.farbe2, r.i(2), 0.88);
    }
    return { H, S: [], deck: 0.1 };
  },
  fischer(g, L, B, r, st, o) {
    const H = new Rumpf({ L, B, fb: 0.5, dr: 0.34, eb: 2.4, kb: 0.8, es: 2.6, ks: 0.7, ts: r.is(0.5) ? 0.55 : 0, sb: 0.5, ss: 0.26, kr: 0.05, krs: 0, sp: 2.4, sq: 0.6, fl: 0.2, rk: 0.35, rks: 0.12 }),
      yb = 0.1;
    huelle(g, H, r, st, o, { n: 7, m: 12, floor: () => yb, band: 1, w: 0.075, spg: H.ts });
    deck(g, H, r, { y: (t) => H.S(t) - 0.12, t0: 0.5, t1: 0.96, m: 3, col: st.deck, at: 0.55 });
    g.wann(0.62, 4, 0.35);
    for (const z of [-0.62, -0.2]) g.box(Z0, 0, 0.3, (z * L) / 2, H.hw(z, 0.32) * 1.94, 0.05, 0.26, vary(r, st.deck, 0.1));
    const h = L * 0.92 + 0.5,
      z = L * 0.13,
      s = r.is(0.4)
        ? segel({ typ: 'latein', c: [0.1, h * 0.8, z], A: [0.1, h * 0.36, z + L * 0.34], E: [0.1, h * 1.02, z - L * 0.24], C: [0.1, 0.95, z - L * 0.42], wy: L * 0.34, wf: L * 0.3, h: h * 0.5, b: L * 0.07, r: 0.1, nu: 10, nv: 8 }, st, r)
        : segel({ c: [0, h * 0.86, z + 0.12], wy: L * 0.27, wf: L * 0.31, h: h * 0.6, b: L * 0.09, a: r.r(-0.25, 0.25), r: 0.11, nu: 10, nv: 8 }, st, r, st.em);
    ruder(g, H, st, 0.1, o.stand);
    mast(g, H, r, { z, h, R: 0.07, wanten: L > 5.4 ? 2 : 1, S: [s] }, st, o.stand);
    // Netz über der Bordwand, Bojen, Körbe mit Fang
    netz(g, H, r, r.is(0.5) ? 1 : -1, -0.5, 0.35);
    g.wann(0.86, 6);
    glattes(g, () => {
      for (let i = 0; i < 3; i++) g.sphere(H.p(r.is(0.5) ? 1 : -1, r.r(-0.5, 0.5), 0.8, 0.08), 0.09, 0.11, 0.09, r.p([hex(0xc8452e), hex(0xe0d6bd), hex(0xd9a233)]), 0, 7, 5);
    });
    fracht(g, r, st.la, [[-0.2, yb, -L * 0.2], [0.22, yb, -L * 0.17], [0, yb, L * 0.04], [0.2, yb, -L * 0.36]], 0.85);
    lampe(g, 0.09, H.S(-1) + 0.35, -L / 2 + 0.05, 0.9);
    g.tube([0.09, H.S(-1) - 0.1, -L / 2 + 0.05], [0.09, H.S(-1) + 0.35, -L / 2 + 0.05], 0.02, st.mast, 4);
    fahne(g, 0, h + 0.02, z, L * 0.16, 0.26, st.farbe, st.farbe2, 1);
    g.out.platz.push({ p: [0, yb, -L * 0.42], a: 0, job: 'steuer' }, { p: [0.1, yb, 0], a: 1.2, job: 'netz' });
    return { H, S: [s], deck: yb };
  },
  faehre(g, L, B, r, st, o) {
    const H = new Rumpf({ L, B, fb: 0.42, dr: 0.26, eb: 5, kb: 0.7, es: 5, ks: 0.7, tb: 0.82, ts: 0.82, sb: 0.12, ss: 0.12, kr: 0.12, krs: 0.12, kp: 4, sp: 5, sq: 0.4, fl: 0.05 }),
      yb = 0.2;
    huelle(g, H, r, st, o, { n: 5, m: 10, floor: () => yb, band: 1, w: 0.09, spg: 1, spb: 1 });
    // Klappen vorn und achtern, Geländer an den Seiten
    for (const e of [-1, 1]) {
      const a = H.p(1, e, 1),
        w = a[0] * 0.86,
        up = e > 0 ? 0.62 : 0.4;
      for (let i = 0; i < 6; i++) {
        const x = lerp(-w, w, (i + 0.5) / 6);
        g.wann(0.6, 5, 0.4).balken([x, a[1] - 0.12, a[2] + e * 0.02], [x, a[1] + up, a[2] + e * 0.75], (w * 2) / 6 - 0.02, 0.05, vary(r, st.deck, 0.14), [0, 0, 1]);
      }
      for (const s of [-1, 1]) g.tau([s * w, a[1] + up, a[2] + e * 0.75], [s * w * 1.05, a[1] + 0.62, a[2] - e * 0.6], 0, 0.018);
    }
    g.wann(0.62, 3, 0.4);
    const n = Math.round(L / 1.15);
    for (const s of [-1, 1]) {
      let p = null;
      for (let i = 0; i <= n; i++) {
        const b = H.p(s, lerp(-0.8, 0.8, i / n), 1, -0.05),
          c = add3(b, [0, 0.62, 0]);
        g.balken(b, c, 0.07, 0.07, st.holz, [0, 0, 1]);
        if (p) for (const k of [0, -0.3]) g.balken(add3(p, [0, k, 0]), add3(c, [0, k, 0]), 0.05, 0.06, vary(r, st.farbe, 0.1));
        p = c;
      }
    }
    if (r.is(0.5)) dachplane(g, r, st, H, -0.55, 0.1, H.S(0) + 0.6, 0.95, 0.6);
    fracht(g, r, st.la, [[-B * 0.24, yb + 0.02, L * 0.24], [B * 0.24, yb + 0.02, L * 0.2], [B * 0.25, yb + 0.02, L * 0.06]], 0.9);
    for (const e of [-1, 1]) lampe(g, e * B * 0.44, H.S(0) + 0.68, e * L * 0.36, 1);
    g.tube([B * 0.4, yb, -L * 0.38], [B * 0.4, 2.7, -L * 0.38], 0.04, st.mast, 5);
    fahne(g, B * 0.4, 2.5, -L * 0.38, 0.8, 0.36, st.farbe, st.farbe2, 0);
    g.out.riemen = [-1, 1].map((s) => [s * (H.hw(-0.4, 0.4) + 0.02), H.S(0) + 0.12, -L * 0.2, 1.5]);
    g.out.platz.push({ p: [0, yb + 0.03, -L * 0.34], a: 0, job: 'steuer' }, { p: [-B * 0.2, yb + 0.03, L * 0.19], a: 0.6, job: 'stehen' }, { p: [B * 0.12, yb + 0.03, L * 0.1], a: -0.9, job: 'stehen' });
    return { H, S: [], deck: yb };
  },
  kahn(g, L, B, r, st, o) {
    const H = new Rumpf({ L, B, fb: 0.5, dr: 0.36, eb: 4.5, kb: 0.8, es: 4.5, ks: 0.7, tb: 0.16, ts: 0.5, sb: 0.55, pb: 4, ss: 0.32, ps: 3, kr: 0.1, krs: 0.05, kp: 5, sp: 4.5, sq: 0.42, fl: 0.06, rk: 0.2, rks: 0.1 }),
      yd = (t) => H.S(t) - 0.14;
    huelle(g, H, r, st, o, { n: 6, m: 14, floor: yd, band: 2, w: 0.09, spg: 1, spb: 1, inn: 1, teer: r.is(0.5) });
    const hz = r.is(0.5); // Laderaum mit Plane oder offen
    deck(g, H, r, { y: yd, m: 10, col: st.deck, w: 0.26, at: 0.5, hole: hz ? null : (t, e) => t > -0.3 && t < 0.5 && e > 0.16 && e < 0.84 });
    const z0 = -L * 0.15,
      z1 = L * 0.25,
      w = B * 0.34;
    if (hz) dachplane(g, r, st, H, -0.28, 0.5, yd(0) + 0.05, 0.78, 0.62, 1);
    else {
      g.wann(0.6, 5, 0.4);
      const y = yd(0);
      for (const s of [-1, 1]) g.box(Z0, s * w, y - 0.05, (z0 + z1) / 2, 0.09, 0.3, z1 - z0 + 0.1, st.holz);
      for (const z of [z0, z1]) g.box(Z0, 0, y - 0.05, z, w * 2, 0.3, 0.09, st.holz);
      g.box(Z0, 0, 0.02, (z0 + z1) / 2, w * 2, 0.04, z1 - z0, dark(st.deck, 0.5));
      const l = [];
      for (let z = z0 + 0.35; z < z1 - 0.2; z += 0.6) for (let x = -w + 0.32; x < w - 0.2; x += 0.55) l.push([x, 0.06, z]);
      fracht(g, r, st.la, l, 1);
      fracht(g, r, st.la, l.filter(() => r.is(0.45)).map((p) => [p[0], 0.5, p[2]]), 0.9);
    }
    huette(g, r, st, H, -0.72, -0.4, yd(-0.55), 1.25);
    const h = L * 0.62 + 1,
      z = L * 0.31,
      s = segel({ c: [0, h * 0.88, z + 0.14], wy: L * 0.2, wf: L * 0.23, h: h * 0.62, b: L * 0.055, a: r.r(-0.3, 0.3), r: 0.12, nu: 10, nv: 9 }, st, r, st.em);
    mast(g, H, r, { z, h, y: 0, R: 0.09, wanten: 2, S: [s] }, st, o.stand);
    ruder(g, H, st, yd(-1), o.stand);
    taurolle(g, r, B * 0.12, yd(0.75), L * 0.4);
    lampe(g, 0, H.S(1) + 0.12, L * 0.47, 1);
    fahne(g, 0, h + 0.02, z, 1.1, 0.34, st.farbe, st.farbe2, 1);
    g.out.platz.push({ p: [0.15, yd(-0.88), -L * 0.435], a: 0, job: 'steuer' }, { p: [-B * 0.2, yd(0.66), L * 0.34], a: 0.4, job: 'arbeit' });
    return { H, S: [s], deck: yd(0) };
  },
  lang(g, L, B, r, st, o) {
    const hi = r.r(1.15, 1.6) * clamp(L / 12.5, 0.75, 1.2),
      H = new Rumpf({ L, B, fb: 0.52, dr: 0.34, eb: 2.1, kb: 0.95, es: 2.1, ks: 0.95, sb: hi, pb: 5, ss: hi * 0.95, ps: 5, kr: hi * 0.62, krs: hi * 0.6, kp: 7, sp: 2.1, sq: 0.62, fl: 0.34, rk: 0.12, rks: 0.12 }),
      yd = (t) => 0.12 + 1.5 * Math.max(0, Math.abs(t) - 0.6) ** 2;
    huelle(g, H, r, st, o, { n: 8, m: 18, floor: yd, band: 1, w: 0.07, rib: 13 });
    bugtier(g, H, r, o.it.bu ?? r.p(['drache', 'drache', 'drache', 'pferd', 'schwan']), st, o.stand);
    // Schwanz am Heck
    g.wann(o.stand ? -9 : 0.32, 6, 0.5);
    let a = H.p(1, -1, 0.7);
    a[0] = 0;
    for (let i = 1; i <= 9; i++) {
      const w = i / 9,
        b = [0, H.S(-1) + Math.sin(w * 3.4) * 0.56 * hi + w * 0.1, H.p(1, -1, 1)[2] - Math.sin(w * 2.6) * 0.5 + w * w * 0.75];
      g.holz(a, b, 0.13 * (1 - w * 0.75) + 0.02, 0.13 * (1 - (w + 0.11) * 0.75) + 0.02, i % 2 ? st.holz : st.farbe2, 7);
      a = b;
    }
    // Schilde an der Bordwand, Bänke, Riemen
    const n = Math.round(L * 0.62),
      ca = r.p(PAL.paint),
      cb = r.p(PAL.paint),
      cw = hex(0xd9cba8);
    g.out.riemen = [];
    for (let i = 0; i < n; i++) {
      const t = lerp(-0.62, 0.62, i / (n - 1));
      for (const s of [-1, 1]) {
        const p = H.p(s, t, 0.98, 0.05),
          nn = H.n(s, t, 0.9),
          l = hyp(nn[0], nn[2]);
        g.wann(0.76 + 0.1 * (i / n), 5, 0.35);
        schild(g, r, [p[0], H.S(t) - 0.02, p[2]], [nn[0] / l, 0, nn[2] / l], 0.27, i % 2 ? ca : cb, i % 3 ? cw : GOLD);
        if (i % 2) g.out.riemen.push([p[0], H.S(t) - 0.12, p[2] + 0.26, 1.75]);
      }
      if (i % 2) g.wann(0.64, 4, 0.35).box(Z0, 0, yd(t) + 0.2, (t * L) / 2, H.hw(t, 0.36) * 1.86, 0.05, 0.2, vary(r, st.holz, 0.12));
    }
    const h = L * 0.6 + 0.7,
      z = L * 0.03,
      s = segel({ c: [0, h * 0.9, z + 0.14], wy: L * 0.24, wf: L * 0.255, h: h * 0.62, b: L * 0.06, a: r.r(-0.22, 0.22), r: 0.13, nu: 14, nv: 12 }, st, r, st.em);
    mast(g, H, r, { z, h, R: 0.1, wanten: 2, S: [s] }, st, o.stand);
    g.wann(o.stand ? -9 : 0.6, 6);
    g.tau([0, h * 0.95, z], [0, H.S(0.92), L * 0.46], 0, 0.02);
    g.tau([0, h * 0.95, z], [0, H.S(-0.92), -L * 0.46], 0, 0.02);
    fracht(g, r, st.la, [[0.2, yd(0), z + 0.5], [-0.25, yd(0), z + 0.45], [0.1, yd(0), z - 0.55], [-0.2, yd(0), z - 0.5]], 0.85);
    // Steuerruder an der Seite
    const p = H.p(-1, -0.74, 1, 0.1),
      q = (x, y, z) => [p[0] + x, y, p[2] + z];
    g.wann(0.7, 3, 0.4).holz(q(0, p[1] + 0.7, 0.1), q(-0.05, 0, -0.1), 0.035, 0.035, st.mast, 6);
    g.hex8([q(-0.08, 0.1, -0.22), q(-0.02, 0.1, -0.22), q(-0.02, 0.1, 0.02), q(-0.08, 0.1, 0.02), q(-0.08, -0.8, -0.4), q(-0.02, -0.8, -0.4), q(-0.02, -0.8, 0), q(-0.08, -0.8, 0)], st.holz);
    lampe(g, 0.18, H.S(-0.8) + 0.3, -L * 0.4, 0.9);
    g.tube([0.18, yd(-0.8), -L * 0.4], [0.18, H.S(-0.8) + 0.3, -L * 0.4], 0.022, st.mast, 4);
    fahne(g, 0, h + 0.05, z, L * 0.12, 0.42, st.farbe, st.farbe2, 1);
    g.out.platz.push({ p: [p[0] + 0.32, yd(-0.72) + 0.02, p[2] - 0.1], a: 0, job: 'steuer' }, { p: [0.2, yd(0.3) + 0.02, L * 0.17], a: 0, job: 'arbeit' }, { p: [0, yd(0.7) + 0.03, L * 0.355], a: 0, job: 'ausguck' });
    // Ruderer auf den Bänken
    for (let i = 1; i < n; i += 2) {
      const t = lerp(-0.62, 0.62, i / (n - 1));
      if (Math.abs(t) > 0.12 && Math.abs(t) < 0.5) for (const s of [-1, 1]) g.out.platz.push({ p: [s * H.hw(t, 0.36) * 0.52, yd(t) + 0.25, (t * L) / 2], a: Math.PI, job: 'rudern' });
    }
    return { H, S: [s], deck: yd(0) };
  },
  kogge(g, L, B, r, st, o) {
    const f = L / 11.5,
      H = new Rumpf({ L: L * 0.94, B, fb: 1.12 * f ** 0.6, dr: 0.6, eb: 3.1, kb: 0.72, es: 3.1, ks: 0.66, sb: 0.75, pb: 2.6, ss: 0.6, ps: 2.6, kr: -0.42, krs: -0.42, kp: 6, sp: 2.8, sq: 0.55, fl: 0.14, rk: 0.42, rks: 0.2 }),
      yd = (t) => H.S(t) - 0.62;
    huelle(g, H, r, st, o, { n: 9, m: 16, floor: yd, band: 3, w: 0.12, inn: 2, teer: r.is(0.4) });
    // Querbalken, deren Köpfe außen vorstehen
    g.wann(0.3, 5, 0.4);
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1]) {
        const p = H.p(s, lerp(-0.6, 0.62, i / 5), 0.66, 0.05);
        g.box(Z0, p[0], p[1], p[2], 0.2, 0.17, 0.17, dark(st.holz, 0.8));
      }
    deck(g, H, r, { y: yd, m: 11, col: st.deck, w: 0.27, at: 0.5 });
    const kc = r.is(0.6) ? st.holz : mixc(st.holz, st.farbe, 0.75),
      hc = clamp(1.05 * f, 0.85, 1.3),
      rail = dark(st.holz, 0.85),
      A = kastell(g, H, r, { t0: -1.05, t1: -0.45, h: hc, base: 0.02, out: 1.08, sq: 0.75, col: kc, c2: r.is(0.6) ? st.farbe : st.holz, rail, deckC: st.deck, at: 0.62, flat: 0.8, zu: -1, m: 4 }),
      F = kastell(g, H, r, { t0: 0.6, t1: 1.04, h: hc * 0.9, base: hc * 0.5, out: 1.1, sq: 0.7, col: kc, c2: r.is(0.6) ? st.farbe : st.holz, rail, deckC: st.deck, at: 0.64, flat: 0.8, m: 3 });
    // Stützen des Vorkastells, Schott mit Tür und Fenstern unter dem Achterkastell
    g.wann(0.6, 3, 0.4);
    for (const s of [-1, 1]) for (const t of [0.62, 0.8, 0.96]) g.balken(H.p(s, t, 0.95, -0.04), F.P(s, t, F.y0(t) + 0.05, -0.08), 0.11, 0.11, st.holz, [0, 0, 1]);
    schott(g, r, st, A, -0.47, yd(-0.47), A.y1(-0.47) - yd(-0.47));
    for (const s of [-1, 1]) for (const t of [-0.62, -0.84]) fenster(g, A.P(s, t, A.y1(t) - hc * 0.62, 0.04), [s, 0, 0], 0.34, 0.36, st);
    fenster(g, [0, A.y1(-1) - hc * 0.65, A.z(-1.05) - 0.05], [0, 0, -1], 0.7, 0.42, st);
    g.wann(0.84, 5, 0.35);
    const w2 = st.farbe2,
      w1 = st.farbe;
    for (const s of [-1, 1]) {
      for (const t of [-0.52, -0.73, -0.95]) wappen(g, A.P(s, t, A.y1(t) + 0.2, 0.05), [s, 0, 0], 0.36, w1, w2);
      for (const t of [0.7, 0.9]) wappen(g, F.P(s, t, F.y1(t) + 0.2, 0.05), [s, 0, 0], 0.34, w2, w1);
    }
    leiter(g, st, [B * 0.2, yd(-0.4), -L * 0.18], [B * 0.2, A.y1(-0.45) + 0.02, A.z(-0.45) + 0.06]);
    const h = L * 0.86 + 0.6,
      z = L * 0.02,
      s = segel({ c: [0, h * 0.86, z + 0.22], wy: L * 0.3, wf: L * 0.33, h: h * 0.55, b: L * 0.095, a: r.r(-0.22, 0.22), r: 0.19, nu: 14, nv: 12 }, st, r, st.em);
    mast(g, H, r, { z, h, y: yd(0) - 0.1, R: 0.17, korb: 0.62 * f ** 0.5, wanten: 4, top: 0.93, S: [s] }, st, o.stand);
    ruder(g, H, st, yd(-1), o.stand);
    // Bugspriet
    g.wann(o.stand ? -9 : 0.4, 4, 0.5);
    g.holz([0, F.y1(0.8) - 0.25, F.z(0.75)], [0, F.y1(1) + 1.25, F.z(1) + 1.7], 0.1, 0.055, st.mast, 7);
    g.tau([0, h * 0.95, z], [0, F.y1(1) + 1.2, F.z(1) + 1.6], 0.1, 0.022);
    g.tau([0, h * 0.95, z], [0, A.y1(-1) + 0.5, A.z(-1)], 0.1, 0.022);
    luke(g, r, st, yd(0.28), L * 0.14, B * 0.4, 0.9);
    fracht(g, r, st.la, [[-B * 0.3, yd(0), -L * 0.08], [-B * 0.3, yd(0), -L * 0.15], [B * 0.3, yd(0), L * 0.06], [B * 0.29, yd(0.2), L * 0.12], [-B * 0.29, yd(0.2), L * 0.14], [-B * 0.3, yd(0.1), L * 0.05]], 1);
    taurolle(g, r, B * 0.22, yd(0.45), L * 0.21);
    for (const s of [-1, 1]) anker(g, H, s, 0.72, st);
    const zl = A.z(-1.05) + 0.05;
    lampe(g, 0, A.y1(-1) + 0.95, zl, 1.5);
    g.tube([0, A.y1(-1), zl], [0, A.y1(-1) + 0.95, zl], 0.03, IRON, 5);
    lampe(g, 0, F.y1(1) + 0.66, F.z(1.0), 1.1);
    lampe(g, B * 0.12, yd(-0.45) + 1.3, A.z(-0.45) + 0.12, 0.9);
    fahne(g, 0, h - 0.06, z, L * 0.17, 0.62, w1, w2, 1);
    fahne(g, B * 0.36, A.y1(-1) + 1.5, A.z(-1), 1.15, 0.6, w2, w1, 0);
    g.tube([B * 0.36, A.y1(-1), A.z(-1)], [B * 0.36, A.y1(-1) + 1.85, A.z(-1)], 0.03, st.mast, 5);
    g.out.platz.push({ p: [0.2, A.y1(-0.8) + 0.01, A.z(-0.82)], a: 0, job: 'steuer' }, { p: [B * 0.18, yd(0.1), -0.5], a: 1.4, job: 'arbeit' }, { p: [0.25, F.y1(0.8) + 0.01, F.z(0.86)], a: 0.1, job: 'ausguck' }, { p: [-B * 0.14, yd(-0.3), -L * 0.13], a: -0.6, job: 'arbeit' });
    return { H, S: [s], deck: yd(0), hoch: 1 };
  },
  karavelle(g, L, B, r, st, o) {
    const f = L / 16,
      H = new Rumpf({ L: L * 0.9, B, fb: 1.35 * f ** 0.6, dr: 0.7, eb: 2.5, kb: 0.62, es: 3.4, ks: 0.7, ts: 0.6, sb: 1.0, pb: 2.4, ss: 1.15, ps: 2.2, kr: 0.1, krs: -0.1, kp: 5, sp: 2.5, sq: 0.55, fl: 0.1, th: 0.16, rk: 0.4, rks: 0.12 }),
      yd = (t) => 0.72 * f ** 0.6 + 0.3 * t * t;
    huelle(g, H, r, st, o, { n: 11, m: 18, floor: yd, band: 4, w: 0.13, inn: 2, spg: 1, teer: r.is(0.35) });
    deck(g, H, r, { y: yd, m: 12, col: st.deck, w: 0.27, at: 0.5 });
    const gold = st.farbe2,
      kc = mixc(st.holz, st.farbe, r.p([0, 0.8, 0.8])),
      kk = { col: kc, rail: gold, top: 'gel', deckC: st.deck },
      Q = kastell(g, H, r, { ...kk, t0: -1.02, t1: -0.34, h: 0.55 * f, out: 0.98, sq: 0.2, wall: 0.55, at: 0.6, flat: 0.55, m: 6, zu: -1, offen: -1 }),
      PO = kastell(g, H, r, { ...kk, t0: -1.04, t1: -0.68, h: 1.35 * f, base: 0.55 * f, out: 0.93, sq: 0.25, wall: 0.5, at: 0.66, flat: 0.55, m: 4 }),
      F = kastell(g, H, r, { ...kk, t0: 0.6, t1: 0.97, h: 0.5 * f, out: 1, sq: 0.25, wall: 0.5, at: 0.62, flat: 0.6, m: 4, zu: 9 });
    schott(g, r, st, Q, -0.35, yd(-0.35), Q.y1(-0.35) - yd(-0.35));
    schott(g, r, st, PO, -0.68, Q.y1(-0.68), PO.y1(-0.68) - Q.y1(-0.68));
    // Heckspiegel mit Fensterreihe, Schnitzwerk, Laterne
    const zh = PO.z(-1.04) - 0.06,
      yh = PO.y0(-1.04),
      bw = PO.hw(-1.04);
    for (const x of [-0.72, -0.24, 0.24, 0.72]) fenster(g, [x * bw, yh + 0.12 * f, zh], [0, 0, -1], 0.36 * f, 0.5 * f, st);
    for (const x of [-0.5, 0.5]) fenster(g, [x * bw, H.S(-1) - 0.5 * f, H.z(-1) - 0.05], [0, 0, -1], 0.42 * f, 0.4 * f, st);
    g.wann(0.8, 5, 0.35);
    for (const y of [yh - 0.12, yh + 0.72 * f]) g.box(Z0, 0, y, zh, bw * 2.04, 0.1, 0.12, gold);
    wappen(g, [0, H.S(-1) - 0.28 * f, H.z(-1) - 0.02], [0, 0, -1], 0.6 * f, st.farbe, gold);
    for (const s of [-1, 1]) {
      for (const t of [-0.46, -0.6]) fenster(g, H.p(s, t, 0.86, 0.05), [s, 0, 0], 0.3 * f, 0.32 * f, st);
      fenster(g, PO.P(s, -0.86, PO.y0(-0.86) + 0.12, 0.04), [s, 0, 0], 0.36 * f, 0.42 * f, st);
      g.wann(0.84, 5, 0.35);
      for (const t of [0.0, 0.16, 0.32]) wappen(g, H.p(s, t, 0.93, 0.05), [s, 0, 0], 0.36, st.farbe, gold);
    }
    leiter(g, st, [B * 0.24, yd(-0.25), H.z(-0.27)], [B * 0.24, Q.y1(-0.34) + 0.02, H.z(-0.34)]);
    leiter(g, st, [-B * 0.18, Q.y1(-0.6), H.z(-0.58)], [-B * 0.18, PO.y1(-0.68) + 0.02, H.z(-0.67)]);
    // Drei Masten
    const hm = L * 0.82 + 0.6,
      hf = L * 0.62 + 0.8,
      hb = L * 0.5 + 1.4,
      zf = L * 0.27,
      zm = 0,
      zb = -L * 0.3,
      an = r.r(-0.2, 0.2),
      A = segel({ c: [0, hm * 0.7, zm + 0.24], wy: L * 0.19, wf: L * 0.215, h: hm * 0.45, b: L * 0.06, a: an, r: 0.17, nu: 14, nv: 11 }, st, r, st.em),
      A2 = segel({ c: [0, hm * 0.9, zm + 0.18], wy: L * 0.115, wf: L * 0.175, h: hm * 0.175, b: L * 0.03, a: an, r: 0.1, nu: 10, nv: 5, mu: st.mu === 6 ? 0 : st.mu }, st, r),
      C = segel({ c: [0, hf * 0.8, zf + 0.2], wy: L * 0.145, wf: L * 0.165, h: hf * 0.46, b: L * 0.05, a: an, r: 0.14, nu: 12, nv: 9 }, st, r, r.is(0.4) ? st.em : 0),
      D = segel({ typ: 'latein', c: [0.14, hb * 0.8, zb], A: [0.14, hb * 0.5, zb + L * 0.14], E: [0.14, hb * 1.06, zb - L * 0.12], C: [0.14, hb * 0.44, zb - L * 0.17], wy: L * 0.15, wf: L * 0.12, h: 3, b: L * 0.03, r: 0.1, nu: 9, nv: 7 }, st, r),
      big = L > 14.5;
    mast(g, H, r, { z: zm, h: hm, y: yd(0) - 0.1, R: 0.17, korb: 0.55 * f, wanten: 4, top: 0.735, S: big ? [A, A2] : [A] }, st, o.stand);
    mast(g, H, r, { z: zf, h: hf, y: yd(0.55) - 0.1, R: 0.13, wanten: 3, top: 0.86, S: [C] }, st, o.stand);
    mast(g, H, r, { z: zb, h: hb, y: Q.y1(-0.5) - 0.1, R: 0.1, wanten: 2, top: 0.84, S: [D], want: Q.y1(-0.6) }, st, o.stand);
    g.wann(o.stand ? -9 : 0.42, 4, 0.5);
    const b0 = [0, F.y1(0.8) - 0.1, H.z(0.8)],
      b1 = [0, F.y1(0.97) + L * 0.09, H.z(0.97) + L * 0.15];
    g.holz(b0, b1, 0.13, 0.055, st.mast, 7);
    g.wann(o.stand ? -9 : 0.6, 6);
    for (const [a, b] of [[[0, hf * 0.96, zf], b1], [[0, hm * 0.74, zm], [0, yd(0.5) + 0.3, zf - 0.2]], [[0, hf * 0.86, zf], mix3(b0, b1, 0.6)], [[0, hm * 0.97, zm], [0, hf * 0.8, zf]], [[0, hb * 0.95, zb], [0, yd(-0.2) + 1.4, zm - 0.2]]]) g.tau(a, b, 0.12, 0.022);
    bugtier(g, { L: 9, p: () => [0, F.y1(0.97) - 0.2, H.z(1) + 0.05] }, r, o.it.bu ?? r.p(['schwan', 'pferd', 'drache']), st, o.stand);
    ruder(g, H, st, yd(-1), o.stand);
    luke(g, r, st, yd(0.25), L * 0.12, B * 0.4, 1);
    fracht(g, r, st.la, [[-B * 0.3, yd(0), -L * 0.04], [-B * 0.3, yd(0), -L * 0.09], [B * 0.3, yd(0), L * 0.05], [B * 0.29, yd(0.2), L * 0.1], [-B * 0.29, yd(0.2), L * 0.12]], 1);
    taurolle(g, r, B * 0.24, yd(0.4), L * 0.18);
    for (const s of [-1, 1]) {
      anker(g, H, s, 0.7, st);
      const q = [s * bw * 0.72, PO.y1(-1), PO.z(-1.03)];
      lampe(g, q[0], q[1] + 0.9, q[2], 1.5);
      g.tube(q, add3(q, [0, 0.9, 0]), 0.03, IRON, 5);
    }
    lampe(g, B * 0.1, yd(-0.35) + 1.0, H.z(-0.34) + 0.1, 0.9);
    lampe(g, 0.3, F.y1(0.62) + 0.62, F.z(0.6), 1);
    fahne(g, 0, hm + 0.02, zm, L * 0.13, 0.62, st.farbe, gold, 1);
    fahne(g, 0, hf + 0.02, zf, L * 0.09, 0.46, gold, st.farbe, 1);
    fahne(g, 0, hb + 0.02, zb, L * 0.08, 0.42, st.farbe, gold, 1);
    fahne(g, 0, PO.y1(-1) + 1.55, PO.z(-1.03), 1.6, 0.95, st.farbe, gold, 0);
    g.tube([0, PO.y1(-1), PO.z(-1.03)], [0, PO.y1(-1) + 2.1, PO.z(-1.03)], 0.035, st.mast, 5);
    g.out.platz.push({ p: [0.25, PO.y1(-0.85) + 0.01, PO.z(-0.8)], a: 0, job: 'steuer' }, { p: [B * 0.16, yd(0.1), L * 0.03], a: 1.4, job: 'arbeit' }, { p: [0.3, F.y1(0.75) + 0.01, F.z(0.76)], a: 0.1, job: 'ausguck' }, { p: [-B * 0.15, yd(-0.2), -L * 0.09], a: -0.5, job: 'arbeit' }, { p: [-0.3, Q.y1(-0.5) + 0.01, H.z(-0.48)], a: 0.3, job: 'stehen' });
    return { H, S: big ? [A, C, A2, D] : [A, C, D], deck: yd(0), hoch: 1 };
  },
};
// Kiel, Spanten, Haut, Bordkante. floor: Höhe des Bodens innen
function huelle(g, H, r, st, o, { n, m, floor, band = 0, w, spg = 0, spb = 0, inn = 3, teer = 0, rib = 9 }) {
  const { stand } = o,
    c2 = st.farbe,
    unten = mixc(st.holz, hex(0x4d4a34), 0.55),
    col = (j, n, y) => {
      if (y < 0.12) return y < -0.1 ? dark(unten, 0.7) : unten; // Algen und Teer an der Wasserlinie
      if (band && j === n - 1) return c2;
      if (band > 2 && j === n - 3) return st.farbe2;
      return teer ? st.teer : st.holz;
    };
  kiel(g, H, { col: dark(st.holz, 0.75), w: w * 1.5, h: w * 2.1, up: H.dr > 0.5 ? 0.25 : 0.12, stand, bug: !spb, heck: !spg });
  gerippe(g, H, r, { m: rib + (H.L > 11 ? 4 : 0), col: mixc(st.holz, hex(0xc9a066), inn < 3 ? 0.4 : 0), w, stand });
  g.wann(stand ? -9 : 0.14, 5, 0.4);
  leiste(g, H, { y: -0.02, h: w * 0.75, o0: -w, o1: w * 0.62, col: dark(st.holz, 0.72), m });
  if (o.roh) return;
  haut(g, H, r, { n, m, col, off: w * 0.33, t0: 0.04, dt: 0.36 });
  innen(g, H, r, { y: floor, m: Math.round(m * 0.75), n: inn === 3 ? 3 : 2, col: dark(st.holz, 0.8), d: w * 0.8 });
  if (inn === 3) deck(g, H, r, { y: floor, m: 5, col: dark(st.deck, 0.9), w: 0.22, at: 0.44, t0: spg ? -0.99 : -0.94, t1: spb ? 0.99 : 0.94 });
  if (spg) spiegel(g, H, r, { e: -1, n: Math.max(4, n - 2), col: (j) => (j > n - 4 && band ? c2 : st.holz) });
  if (spb) spiegel(g, H, r, { e: 1, n: Math.max(4, n - 2), col: st.holz });
  // Berghölzer
  [0.62, 0.36].slice(0, Math.max(0, band - 1)).forEach((y, k) => {
    g.wann(0.44 + k * 0.03, 5, 0.4);
    leiste(g, H, { y: (t) => H.S(t) * y, h: w * 0.9, o0: 0, o1: w * 0.75, col: dark(st.holz, 0.66), m, t0: spg ? -1 : -0.985, t1: spb ? 1 : 0.985 });
  });
}
// Netz: geknüpfte Maschen über der Bordwand
function netz(g, H, r, s, t0, t1) {
  const c = r.p([hex(0x9a8c6a), hex(0x7d8a72), hex(0x8f6a4a)]),
    n = Math.round(((t1 - t0) * H.L) / 2 / 0.17),
    P = (i, j) => {
      const b = H.p(s, lerp(t0, t1, i / n), 1, (j < 2 ? (1 - j) * -0.16 : 0.06) + 0.03),
        fall = Math.max(0, j - 1.5) * 0.14 * (0.8 + 0.3 * Math.sin(i * 0.9) + 0.2 * Math.sin(i * 2.3));
      return [b[0], b[1] + (j < 2 ? 0.07 : 0.05) - fall, b[2]];
    };
  g.wann(0.86, 6);
  glattes(g, () => {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 5; j++) {
        const a = (i + j) % 2;
        g.tube(P(i, j + a), P(i + 1, j + 1 - a), 0.012, vary(r, c, 0.15), 3);
      }
    for (let i = 0; i < n; i += 2) g.sphere(P(i, 5), 0.04, 0.03, 0.04, hex(0xc9a066), 0, 5, 3);
  });
}
// Plane über Bögen. zu: geschlossener Laderaum
function dachplane(g, r, st, H, t0, t1, y0, h, k, zu) {
  const n = Math.max(3, Math.round(((t1 - t0) * H.L) / 2 / 0.55)),
    w = H.B * 0.5 * (zu ? 0.74 : 0.82),
    m = 8,
    c = vary(r, r.p([hex(0xd8c9a4), hex(0xb79a6a), st.sc, hex(0xa9553f)]), 0.06),
    P = (i, j) => {
      const a = (j / m) * Math.PI;
      return [-Math.cos(a) * w, y0 + Math.sin(a) ** k * h - (i % 1 ? 0.05 : 0), (lerp(t0, t1, i / n) * H.L) / 2];
    },
    N = (j) => [-Math.cos((j / m) * Math.PI), Math.sin((j / m) * Math.PI) * 0.8 + 0.1, 0];
  g.wann(0.74, 6, 0.4);
  glattes(g, () => {
    for (let i = 0; i < n * 2; i++) for (let j = 0; j < m; j++) g.glatt([P(i / 2, j), P((i + 1) / 2, j), P((i + 1) / 2, j + 1), P(i / 2, j + 1)], [N(j), N(j), N(j + 1), N(j + 1)], (i >> 1) % 2 ? c : dark(c, 0.9), 0, 0.2);
    if (zu) for (const i of [0, n]) for (let j = 0; j < m; j++) g.quad([0, y0, P(i, 0)[2]], P(i, j), P(i, j + 0.5), P(i, j + 1), dark(c, 0.82), 0, null, 0.2, [0, 0.1, i ? 1 : -1]);
  });
  g.wann(0.68, 6, 0.4);
  const d = [0, zu ? 0.015 : -0.03, 0];
  for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) g.tube(add3(P(i, j), d), add3(P(i, j + 1), d), 0.026, st.holz, 4);
}
function huette(g, r, st, H, t0, t1, y, h) {
  const z0 = (t0 * H.L) / 2,
    z1 = (t1 * H.L) / 2,
    w = H.B * 0.33,
    n = Math.round((w * 2) / 0.22),
    k = Math.round((z1 - z0) / 0.22);
  g.wann(0.6, 5, 0.4);
  for (const z of [z0, z1]) for (let i = 0; i < n; i++) g.box(Z0, lerp(-w, w, (i + 0.5) / n), y, z, (w * 2) / n - 0.012, h * 0.98, 0.05, vary(r, st.holz, 0.15));
  for (const s of [-1, 1]) for (let i = 0; i < k; i++) g.box(Z0, s * w, y, lerp(z0, z1, (i + 0.5) / k), 0.05, h * 0.86, (z1 - z0) / k - 0.012, vary(r, st.holz, 0.15));
  // gewölbtes Dach aus Leisten
  g.wann(0.68, 4, 0.4);
  const f = (i) => {
    const a = lerp(-1, 1, i / 9);
    return [a * (w + 0.13), y + h * 0.82 + 0.34 * (1 - a * a)];
  };
  for (let i = 0; i < 9; i++) {
    const [a, b] = [f(i), f(i + 1)],
      q = (p, d, z) => [p[0], p[1] + d, z];
    g.hex8([q(a, 0, z0 - 0.13), q(b, 0, z0 - 0.13), q(b, 0, z1 + 0.13), q(a, 0, z1 + 0.13), q(a, 0.05, z0 - 0.13), q(b, 0.05, z0 - 0.13), q(b, 0.05, z1 + 0.13), q(a, 0.05, z1 + 0.13)], vary(r, dark(st.farbe, 0.9), 0.14));
  }
  for (const s of [-1, 1]) fenster(g, [s * (w + 0.03), y + h * 0.32, (z0 + z1) / 2], [s, 0, 0], 0.32, 0.32, st);
  tuer(g, [0, y, z1 + 0.03], [0, 0, 1], 0.5, h * 0.82, st);
  g.wann(0.78, 6);
  g.cyl(Z0, w * 0.5, y + h, z0 + 0.35, 0.07, 0.07, 0.5, 7, IRON);
  g.cyl(Z0, w * 0.5, y + h + 0.5, z0 + 0.35, 0.12, 0.02, 0.1, 7, IRON);
}
// p: Mitte unten, n: zeigt nach außen
function fenster(g, p, n, w, h, st) {
  const X = [n[2], 0, -n[0]],
    P = (x, y, o) => add3(add3(add3(p, X, x), [0, 1, 0], y), n, o),
    q = g.qk;
  g.wann(0.82, 5, 0.35);
  g.qk = M.blei;
  g.quad(P(-w / 2, 0, 0.012), P(w / 2, 0, 0.012), P(w / 2, h, 0.012), P(-w / 2, h, 0.012), [0.05, 0.07, 0.08], K.glow, null, 0.35, n);
  g.qk = q;
  for (const s of [-1, 1]) g.balken(P((s * w) / 2, -0.04, 0.02), P((s * w) / 2, h + 0.04, 0.02), 0.06, 0.06, st.farbe2, n);
  for (const y of [0, h]) g.balken(P(-w / 2 - 0.04, y, 0.03), P(w / 2 + 0.04, y, 0.03), 0.06, 0.06, st.farbe2, n);
}
function tuer(g, p, n, w, h, st) {
  const X = [n[2], 0, -n[0]],
    P = (x, y, o) => add3(add3(add3(p, X, x), [0, 1, 0], y), n, o);
  g.wann(0.8, 5, 0.35);
  for (let i = -1; i < 2; i++) g.balken(P((i * w) / 3, 0.02, 0.02), P((i * w) / 3, h - 0.04, 0.02), w / 3 - 0.01, 0.05, dark(st.farbe, 0.8), n);
  for (const s of [-1, 1]) g.balken(P((s * w) / 2, 0, 0.03), P((s * w) / 2, h, 0.03), 0.07, 0.08, dark(st.holz, 0.7), n);
  g.balken(P(-w / 2, h, 0.03), P(w / 2, h, 0.03), 0.08, 0.08, dark(st.holz, 0.7), n);
}
// Querwand unter einem Aufbau, mit Tür und Fenster
function schott(g, r, st, A, t, y, h) {
  const w = A.hw(t) * 0.97,
    z = A.z(t),
    n = Math.round((w * 2) / 0.24);
  g.wann(0.64, 5, 0.4);
  for (let i = 0; i < n; i++) g.box(Z0, lerp(-w, w, (i + 0.5) / n), y, z, (w * 2) / n - 0.012, h, 0.06, vary(r, st.holz, 0.15));
  tuer(g, [-w * 0.28, y, z + 0.04], [0, 0, 1], 0.52, Math.min(1.25, h * 0.86), st);
  if (h > 0.8) fenster(g, [w * 0.52, y + h * 0.42, z + 0.04], [0, 0, 1], 0.34, 0.34, st);
}
function leiter(g, st, a, b) {
  g.wann(0.8, 3, 0.4);
  const n = Math.max(3, Math.round((b[1] - a[1]) / 0.24));
  for (const s of [-1, 1]) g.balken(add3(a, [s * 0.2, 0, 0]), add3(b, [s * 0.2, 0.1, 0]), 0.05, 0.09, st.holz);
  for (let i = 1; i <= n; i++) {
    const p = mix3(a, b, (i - 0.4) / n);
    g.box(Z0, p[0], p[1], p[2], 0.38, 0.035, 0.12, st.deck);
  }
}
function luke(g, r, st, y, z, w, d) {
  g.wann(0.72, 5, 0.4);
  for (const s of [-1, 1]) {
    g.box(Z0, (s * w) / 2, y, z, 0.09, 0.2, d + 0.09, st.holz);
    g.box(Z0, 0, y, z + (s * d) / 2, w, 0.2, 0.09, st.holz);
  }
  g.box(Z0, 0, y + 0.02, z, w, 0.03, d, dark(st.deck, 0.25));
  for (let i = 1; i < 6; i++) {
    g.box(Z0, lerp(-w / 2, w / 2, i / 6), y + 0.15, z, 0.045, 0.045, d, st.deck);
    g.box(Z0, 0, y + 0.16, lerp(z - d / 2, z + d / 2, i / 6), w, 0.045, 0.045, vary(r, st.deck, 0.1));
  }
}
function anker(g, H, s, t, st) {
  const p = H.p(s, t, 0.8, 0.12),
    q = (y, z) => [p[0], p[1] + y, p[2] + z];
  g.wann(0.88, 6);
  g.holz(q(0.35, 0), q(-0.45, 0), 0.035, 0.035, IRON, 5);
  g.balken(q(0.27, -0.27), q(0.27, 0.27), 0.07, 0.07, st.holz);
  for (const e of [-1, 1]) {
    g.holz(q(-0.45, 0), q(-0.3, e * 0.27), 0.035, 0.028, IRON, 5);
    g.holz(q(-0.3, e * 0.27), q(-0.12, e * 0.3), 0.05, 0.01, IRON, 5);
  }
}
// ---------- Bauen ----------
// o.roh: nur Gerippe, Masten und Tauwerk (beim Ziehen), o.stand: das Gerippe steht schon
export function schiff(it, o = {}) {
  const g = new Werft(it.seed || 1);
  Object.assign(g.out, { licht: [], platz: [], riemen: null });
  const L = Math.round(it.d * 2) / 2,
    st = stil(it),
    B = breite(it.k, L),
    x = BAU[it.k](g, L, B, rng(it.seed || 1, 92), st, { ...o, stand: o.roh || o.stand, it });
  // Beim Ziehen bleibt nur, was die Zeit -9 trägt
  if (o.roh) {
    behalte(g, (q) => g.at[q][0] < -1);
    g.out.licht = [];
  }
  Object.assign(g.out, { S: x.S, H: x.H, L, B, deck: x.deck, hoch: x.hoch, top: 3, st });
  return g;
}
function behalte(g, f) {
  const w = [12, 16, 6, 1, 1],
    nv = new Map(),
    at = [];
  let k = 0;
  for (let q = 0; q < g.n; q++) {
    if (!f(q)) continue;
    g.D.forEach((d, i) => d.copyWithin(k * w[i], q * w[i], (q + 1) * w[i]));
    if (g.nv.has(q)) nv.set(k, g.nv.get(q));
    at.push(g.at[q]);
    k++;
  }
  g.n = k;
  g.nv = nv;
  g.at = at;
}
// Bild fürs Werkzeug: Schiff mit gesetzten Segeln, schräg von vorn
export function bild(k, seed = 5, x = {}) {
  const g = schiff({ k, seed, d: ART[k].std, rot: 0, ...x });
  if (g.out.S.length) g.add(segelwerk(g.out.S, seed).g);
  const c = Math.cos(1.1),
    e = Math.sin(1.1),
    turn = (a, i) => ([a[i], a[i + 2]] = [a[i] * c + a[i + 2] * e, a[i + 2] * c - a[i] * e]);
  for (let i = 0; i < g.n * 12; i += 3) turn(g.D[0], i);
  for (let i = 0; i < g.n * 16; i += 4) turn(g.D[1], i);
  for (let i = 0; i < g.n * 6; i += 6) turn(g.D[2], i);
  for (const [q, v] of g.nv) g.nv.set(q, v.map((a) => (turn((a = [...a]), 0), a)));
  return g;
}
export { segelwerk };
