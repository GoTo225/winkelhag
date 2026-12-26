// Menschen: Körper aus Einzelteilen, viele Staturen und Kleider, dazu Haltungen, die aus Hand- und Fußzielen entstehen.
import { Frame, K } from './geo.js';
import { Rig, ik } from './rig.js';
import { hex, vary, mixc, rng, lerp, clamp, TAU, hyp } from './util.js';
const Z = new Frame(),
  WOOL = [0xa33b2e, 0x35607f, 0x6f8a3c, 0xc08a35, 0x6b4a7a, 0x8a6a4a, 0x4f7a74, 0xb86a48, 0x7d8f9a, 0x9a4a5c, 0x47583a, 0xc9a24e, 0x5a6fa0].map(hex),
  LINEN = [0xe9e1cc, 0xd8ccb0, 0xf1ead8, 0xcfc3a4].map(hex),
  SKIN = [0xe8b995, 0xc98f68, 0x8a5a3c, 0xf0cbaa, 0xdca57c, 0x6e4630].map(hex),
  HAIR = [0x2a1a12, 0x4a2e1c, 0x7a4a26, 0xb07a3a, 0xd8ac5a, 0x8f3f1e, 0x9c958a, 0xe4ded0].map(hex),
  LEATHER = [0x5b3a22, 0x3e2a1c, 0x7a5230].map(hex),
  STRAW = hex(0xd2ad62),
  DARKC = hex(0x1c1410),
  IRONC = hex(0x8a8f94),
  WOODC = [0x8a6540, 0x745238, 0x9b7b55].map(hex);
// Knochen: 0 Becken 1 Rumpf 2 Kopf 3/4 Arm links 5/6 Arm rechts 7/8/9 Bein links 10/11/12 Bein rechts 13 Rock 14 Umhang
export const BONES = 15;
const TH = 0.34,
  SH = 0.33,
  UA = 0.25,
  FA = 0.26,
  AN = 0.07;
export const OUTFITS = ['bauer', 'magd', 'hemd', 'kleid', 'moench', 'herr', 'dame', 'wache', 'kind', 'alt', 'schmied', 'gaukler'];
export function figure(seed, kind) {
  const g = new Rig(seed),
    r = rng(seed, 21),
    kid = kind === 'kind',
    old = kind === 'alt',
    fem = { magd: 1, kleid: 1, dame: 1 }[kind] || (kid || old ? r.is(0.5) : 0),
    fat = kind === 'moench' ? r.r(1.05, 1.35) : kid ? 0.92 : r.p([0.88, 0.94, 1, 1, 1.08, 1.26]),
    sk = vary(r, r.p(SKIN), 0.06),
    a = vary(r, r.p(WOOL), 0.12),
    b = vary(r, r.p(WOOL), 0.12),
    li = vary(r, r.p(LINEN), 0.05),
    le = r.p(LEATHER),
    hair = old ? HAIR[6 + r.i(2)] : r.p(HAIR.slice(0, 6)),
    robe = kind === 'moench',
    skirt = fem || robe || (kind === 'herr' && r.is(0.4)),
    top = robe ? a.map((v) => v * 0.4 + 0.05) : kind === 'hemd' || kind === 'schmied' || (fem && r.is(0.4)) ? li : a,
    leg = kind === 'wache' ? b : r.p([b, vary(r, r.p(WOOL), 0.1).map((v) => v * 0.6), le]),
    long = skirt && !(kid && r.is(0.6)),
    pat = kind === 'gaukler';
  const col2 = (i) => (pat ? (i % 2 ? a : b) : top);
  // Becken
  g.on(0).loft(
    [
      [-0.05, 0.1 * fat, 0.09 * fat],
      [0.02, 0.145 * fat, 0.115 * fat],
      [0.13, 0.13 * fat, 0.105 * fat],
    ],
    9,
    skirt ? b : leg,
  );
  // Rumpf: Taille, Brust, Schultern
  const be = fat > 1.1 ? 0.05 : 0,
    ch = fem ? 0.03 : 0.012;
  g.on(1);
  g.loft(
    [
      [-0.02, 0.135 * fat, 0.11 * fat + be, be * 0.6],
      [0.1, 0.13 * fat, 0.108 * fat + be, be * 0.8],
      [0.24, 0.155 * fat, 0.112 * fat + ch, ch + be * 0.2],
      [0.36, 0.158, 0.1, 0],
      [0.42, 0.075, 0.066, 0],
    ],
    10,
    (j) => (pat ? col2 : kind === 'wache' && j ? hex(0x6c7076) : top),
  );
  g.loft(
    [
      [0.4, 0.06, 0.058],
      [0.5, 0.055, 0.055, 0.01],
    ],
    7,
    sk,
  );
  // Kragen, Gürtel, Schürze, Weste
  if (r.is(0.5) && !robe)
    g.loft(
      [
        [0.385, 0.115, 0.092],
        [0.43, 0.075, 0.07],
      ],
      9,
      kind === 'herr' || kind === 'dame' ? hex(0xefe6d2) : li,
    );
  g.loft(
    [
      [-0.015, 0.142 * fat, 0.117 * fat + be, be * 0.6],
      [0.035, 0.142 * fat, 0.117 * fat + be, be * 0.7],
    ],
    10,
    robe ? hex(0xd8c9a0) : fem ? mixc(b, li, 0.4) : le,
  );
  if (kind === 'hemd' || kind === 'bauer' || (kind === 'magd' && r.is(0.6))) {
    // offene Weste oder Mieder
    for (const e of [-1, 1])
      g.loft(
        [
          [0.0, 0.075, 0.12 * fat + be, be * 0.6 + 0.004, e * 0.072 * fat],
          [0.24, 0.085, 0.117 * fat + ch, ch + 0.004, e * 0.08 * fat],
          [0.385, 0.05, 0.075, 0, e * 0.105],
        ],
        7,
        kind === 'magd' ? b : a.map((v) => v * 0.7),
      );
  }
  if (kind === 'wache') {
    // Wappenrock
    for (const e of [-1, 1]) {
      const q = (x, y) => [x, y, e * (0.122 + (y < 0 ? 0.012 : 0))];
      g.quad(q(-0.1, 0.36), q(0, 0.36), q(0, -0.3), q(-0.12, -0.3), a, K.cloth, null, 0.2);
      g.quad(q(0, 0.36), q(0.1, 0.36), q(0.12, -0.3), q(0, -0.3), b, K.cloth, null, 0.2);
    }
  }
  if (kind === 'herr') {
    g.sphere([0, 0.27, 0.115], 0.03, 0.03, 0.012, hex(0xd9a23a), 0, 6, 4);
    g.tube([-0.1, 0.4, 0.05], [0, 0.28, 0.12], 0.009, hex(0xd9a23a), 4);
    g.tube([0.1, 0.4, 0.05], [0, 0.28, 0.12], 0.009, hex(0xd9a23a), 4);
  }
  if (r.is(0.5) && !kid) g.sphere([0.13 * fat, -0.05, 0.05], 0.045, 0.06, 0.035, le, 0, 6, 4);
  // Kopf
  g.on(2);
  const hs = kid ? 1.16 : 1,
    H = (x, y, z) => [x * hs, y * hs + 0.02, z * hs];
  g.sphere(H(0, 0.15, 0.005), 0.142 * hs, 0.163 * hs, 0.145 * hs, sk, 0, 10, 7);
  g.sphere(H(0, 0.075, 0.03), 0.105 * hs, 0.09 * hs, 0.11 * hs, sk, 0, 8, 5);
  g.sphere(H(0, 0.125, 0.152), 0.022, 0.03, 0.03, vary(r, sk, 0.05), 0, 5, 4);
  for (const e of [-1, 1]) {
    g.sphere(H(e * 0.054, 0.165, 0.134), 0.0155, 0.022, 0.012, DARKC, 0, 5, 4);
    g.sphere(H(e * 0.145, 0.14, 0), 0.02, 0.035, 0.026, sk, 0, 5, 3);
    if (r.is(0.5)) g.sphere(H(e * 0.078, 0.105, 0.12), 0.026, 0.019, 0.012, mixc(sk, hex(0xe0705a), 0.35), 0, 5, 3);
  }
  const hat = kid
      ? r.p([0, 0, 1, 2, 3])
      : { bauer: r.p([1, 1, 3, 4]), magd: r.p([5, 6, 1]), hemd: r.p([0, 3, 4, 1]), kleid: r.p([0, 5, 6]), moench: r.p([0, 2]), herr: r.p([7, 8]), dame: r.p([9, 7]), wache: 10, alt: fem ? 6 : r.p([3, 2, 0]), schmied: r.p([0, 11]), gaukler: 12 }[
          kind
        ];
  // Haare
  const hc = vary(r, hair, 0.1),
    hs2 = fem ? r.i(4) : r.i(4);
  if (!(kind === 'moench') && !(old && !fem && r.is(0.4)))
    g.sphere(H(0, hat && hat !== 5 ? 0.158 : 0.2, -0.042), (hat ? 0.152 : 0.158) * hs, (hat ? 0.128 : 0.142) * hs, (hat ? 0.14 : 0.15) * hs, hc, 0, 9, 6);
  else
    g.loft(
      [
        [0.13, 0.155, 0.158, -0.012],
        [0.2, 0.158, 0.16, -0.014],
      ],
      10,
      hc,
    );
  if (fem) {
    if (hs2 === 0) g.sphere(H(0, 0.25, -0.15), 0.07, 0.07, 0.07, hc, 0, 7, 5);
    else if (hs2 === 1)
      for (const e of [-1, 1]) for (let i = 0; i < 4; i++) g.sphere(H(e * (0.13 + i * 0.006), 0.07 - i * 0.065, 0.01 + i * 0.022), 0.034, 0.042, 0.034, hc, 0, 5, 4);
    else if (hs2 === 2)
      g.loft(
        [
          [-0.13, 0.09, 0.03, -0.12],
          [0.05, 0.135, 0.06, -0.1],
          [0.2, 0.13, 0.08, -0.07],
        ],
        7,
        hc,
      );
    else for (let i = 0; i < 5; i++) g.sphere(H(0, 0.1 - i * 0.065, -0.15 + i * 0.002), 0.045 - i * 0.004, 0.045, 0.04, hc, 0, 5, 4);
  } else if (!kid) {
    const bt = old ? 2 + r.i(2) : r.i(5);
    if (bt === 1) g.sphere(H(0, 0.085, 0.15), 0.06, 0.018, 0.022, hc, 0, 7, 3);
    else if (bt === 2) g.sphere(H(0, 0.03, 0.09), 0.1, 0.09, 0.075, hc, 0, 8, 5);
    else if (bt === 3)
      g.loft(
        [
          [-0.15, 0.012, 0.012, 0.12],
          [-0.05, 0.07, 0.045, 0.105],
          [0.075, 0.105, 0.06, 0.09],
        ],
        7,
        hc,
      );
  }
  // Kopfbedeckung
  const hcA = vary(r, r.p([a, b, r.p(WOOL)]), 0.1),
    hy = 0.22;
  const lo = (l, ...z) => g.loft(l.map((q) => [0.02 + (q[0] - 0.02) * hs, q[1] * hs, q[2] * hs, (q[3] || 0) * hs, (q[4] || 0) * hs]), ...z);
  if (hat === 1) {
    const s = vary(r, STRAW, 0.1),
      R = r.r(0.27, 0.35);
    lo(
      [
        [hy, R, R],
        [hy + 0.02, 0.165, 0.165],
        [hy + 0.12, 0.13, 0.13],
        [hy + 0.14, 0.06, 0.06],
      ],
      11,
      s,
    );
    lo(
      [
        [hy + 0.02, 0.17, 0.17],
        [hy + 0.055, 0.158, 0.158],
      ],
      11,
      hcA,
    );
  } else if (hat === 2) {
    const c = robe ? top : hcA;
    lo(
      [
        [-0.05, 0.185, 0.16, -0.01],
        [0.03, 0.17, 0.15, -0.035],
        [0.2, 0.18, 0.165, -0.05],
        [0.32, 0.12, 0.13, -0.06],
        [0.37, 0.03, 0.06, -0.12],
      ],
      10,
      c,
    );
    // Gesicht liegt vorn frei
    g.sphere(H(0, 0.14, 0.07), 0.118 * hs, 0.125 * hs, 0.1 * hs, sk, 0, 8, 6);
    for (const e of [-1, 1]) g.sphere(H(e * 0.05, 0.165, 0.163), 0.0155, 0.022, 0.012, DARKC, 0, 5, 4);
    g.sphere(H(0, 0.125, 0.175), 0.022, 0.03, 0.026, sk, 0, 5, 4);
  } else if (hat === 3) {
    lo(
      [
        [hy - 0.01, 0.166, 0.17, -0.01],
        [hy + 0.045, 0.195, 0.19, -0.02],
        [hy + 0.1, 0.145, 0.14, -0.02],
        [hy + 0.135, 0.06, 0.06, -0.02],
      ],
      10,
      hcA,
    );
    g.sphere([0, 0.02 + (hy + 0.12) * hs, -0.02], 0.02, 0.02, 0.02, hcA, 0, 5, 4);
  } else if (hat === 4) {
    lo(
      [
        [hy - 0.015, 0.165, 0.168, -0.008],
        [hy + 0.03, 0.17, 0.172, -0.008],
        [hy + 0.13, 0.115, 0.12, -0.03],
        [hy + 0.2, 0.03, 0.05, -0.08],
        [hy + 0.17, 0.012, 0.012, -0.17],
      ],
      9,
      hcA,
    );
  } else if (hat === 5) g.sphere(H(0, 0.185, -0.022), 0.166 * hs, 0.15 * hs, 0.156 * hs, li, 0, 9, 6);
  else if (hat === 6) {
    const c = r.is(0.5) ? li : hcA;
    g.sphere(H(0, 0.185, -0.022), 0.166 * hs, 0.152 * hs, 0.156 * hs, c, 0, 9, 6);
    lo(
      [
        [-0.07, 0.16, 0.05, -0.09],
        [0.05, 0.155, 0.08, -0.08],
        [0.2, 0.15, 0.09, -0.07],
      ],
      8,
      c,
      K.cloth,
    );
  } else if (hat === 7 || hat === 8) {
    lo(
      [
        [hy, hat === 7 ? 0.25 : 0.2, hat === 7 ? 0.22 : 0.27, 0.01],
        [hy + 0.025, 0.165, 0.165],
        [hy + 0.12, 0.14, 0.14],
      ],
      10,
      hcA,
    );
    const f = hex(0xf0ead8);
    for (let i = 0; i < 4; i++) g.quad([0.13, hy + 0.05 + i * 0.05, 0.02 - i * 0.06], [0.17, hy + 0.05 + i * 0.05, -i * 0.06], [0.17, hy + 0.12 + i * 0.05, -0.06 - i * 0.06], [0.13, hy + 0.12 + i * 0.05, -0.05 - i * 0.06], i % 2 ? f : vary(r, a, 0.1), K.cloth);
  } else if (hat === 9) {
    // Spitzhaube mit Schleier
    lo(
      [
        [0.21, 0.16, 0.16, -0.03],
        [0.3, 0.13, 0.13, -0.06],
        [0.58, 0.012, 0.012, -0.2],
      ],
      9,
      hcA,
    );
    g.quad([0, 0.57, -0.2], [0.02, 0.56, -0.2], [0.1, 0.1, -0.34], [-0.08, 0.1, -0.34], hex(0xf6efe4), K.cloth);
  } else if (hat === 10) {
    lo(
      [
        [hy - 0.02, 0.23, 0.23],
        [hy + 0.015, 0.165, 0.165],
        [hy + 0.11, 0.12, 0.12],
        [hy + 0.14, 0.02, 0.02],
      ],
      10,
      IRONC,
    );
  } else if (hat === 11) {
    lo(
      [
        [0.18, 0.166, 0.168, -0.01],
        [0.235, 0.16, 0.162, -0.012],
      ],
      10,
      hcA,
    );
    g.quad([0.02, 0.21, -0.17], [0.06, 0.2, -0.17], [0.09, 0.08, -0.2], [0.03, 0.08, -0.2], hcA, K.cloth);
  } else if (hat === 12) {
    for (const e of [-1, 1]) {
      lo(
        [
          [0.17, 0.09, 0.16, -0.01, e * 0.075],
          [0.3, 0.08, 0.11, -0.01, e * 0.1],
          [0.36, 0.04, 0.05, 0, e * 0.19],
          [0.28, 0.01, 0.01, 0, e * 0.27],
        ],
        8,
        e < 0 ? a : b,
      );
      g.sphere([e * 0.275, 0.265, 0], 0.028, 0.028, 0.028, hex(0xe8b63a), 0, 6, 4);
    }
  }
  // Arme
  const roll = kind === 'hemd' || kind === 'schmied' || r.is(0.3),
    aw = kid ? 0.9 : fat > 1.1 ? 1.1 : 1;
  for (const [o, e] of [
    [3, -1],
    [5, 1],
  ]) {
    const c = pat ? (e < 0 ? a : b) : top;
    g.on(o).loft(
      [
        [-UA - 0.02, 0.043 * aw, 0.045 * aw],
        [-0.1, 0.056 * aw, 0.056 * aw],
        [0.02, 0.066 * aw, 0.062 * aw],
        [0.055, 0.03, 0.03],
      ],
      7,
      c,
    );
    g.on(o + 1);
    if (robe || (fem && r.is(0.3)))
      g.loft(
        [
          [-0.2, 0.085, 0.085],
          [0.02, 0.05, 0.05],
        ],
        7,
        c,
      );
    g.loft(
      [
        [-0.22, 0.03, 0.03],
        [-0.02, 0.041 * aw, 0.043 * aw],
        [0.03, 0.03, 0.03],
      ],
      7,
      roll ? sk : c,
    );
    if (roll)
      g.loft(
        [
          [-0.04, 0.05, 0.05],
          [0.03, 0.05, 0.05],
        ],
        7,
        c,
      );
    g.sphere([0, -0.25, 0.004], 0.036, 0.048, 0.04, sk, 0, 6, 5);
    g.sphere([-e * 0.03, -0.235, 0.022], 0.014, 0.024, 0.014, sk, 0, 4, 3);
  }
  // Beine und Schuhe
  const boot = r.is(0.5),
    lw = kid ? 0.92 : fat > 1.1 ? 1.12 : 1;
  for (const o of [7, 10]) {
    const c = pat ? (o === 7 ? b : a) : fem && !kid ? li : leg;
    g.on(o).loft(
      [
        [-TH - 0.015, 0.052 * lw, 0.054 * lw],
        [-0.14, 0.066 * lw, 0.068 * lw],
        [0.03, 0.076 * lw, 0.08 * lw],
      ],
      7,
      c,
    );
    g.on(o + 1).loft(
      [
        [-SH, 0.036, 0.038],
        [-0.12, 0.05 * lw, 0.055 * lw, -0.006],
        [0.015, 0.05 * lw, 0.052 * lw],
      ],
      7,
      boot ? le : c,
    );
    if (boot)
      g.loft(
        [
          [-0.11, 0.062, 0.066],
          [-0.07, 0.06, 0.064],
        ],
        7,
        le.map((v) => v * 1.5),
      );
    g.on(o + 2);
    const sc = boot ? le : r.is(0.4) ? DARKC : LEATHER[2];
    g.sphere([0, -0.022, 0.05], 0.05, 0.048, 0.105, sc, 0, 8, 5);
    g.box(Z, 0, -AN, 0.045, 0.086, 0.025, 0.19, sc.map((v) => v * 0.6));
  }
  // Rock mit Falten, mit oder ohne Schürze
  g.on(13);
  if (skirt) {
    const n = 14,
      ln = long ? (robe ? 0.63 : 0.6) : 0.42,
      wv = (k) => (i) => vary(r, robe ? top : pat ? col2(i) : b, 0.05).map((v) => v * (i % 2 ? 0.86 : 1.04) * k);
    g.loft(
      [
        [-ln, robe ? 0.24 : 0.31 * Math.sqrt(fat), robe ? 0.235 : 0.3 * Math.sqrt(fat)],
        [-ln * 0.92, robe ? 0.232 : 0.292 * Math.sqrt(fat), robe ? 0.228 : 0.285 * Math.sqrt(fat)],
        [-ln * 0.45, 0.205 * Math.sqrt(fat), 0.195 * Math.sqrt(fat)],
        [0.03, 0.146 * fat, 0.12 * fat],
      ],
      n,
      (j) => (j === 0 && !robe ? (i) => (kind === 'dame' ? hex(0xe0b75a) : mixc(b, i % 2 ? DARKC : li, 0.3)) : wv(j ? 1 : 0.92)),
    );
    if (fem && !kid && kind !== 'dame' && r.is(0.75)) {
      const q = (u, v) => {
        const R = lerp(0.128 * fat, 0.29 * Math.sqrt(fat), v) + 0.014,
          an = u * lerp(0.8, 0.62, v);
        return [Math.sin(an) * R * 1.04, 0.03 - v * ln * 0.84, Math.cos(an) * R];
      };
      for (let j = 0; j < 3; j++) for (let i = -2; i < 2; i++) g.quad(q(i / 2, j / 3), q((i + 1) / 2, j / 3), q((i + 1) / 2, (j + 1) / 3), q(i / 2, (j + 1) / 3), vary(r, li, 0.05));
    }
  } else {
    // Schoß der Tunika oder Lederschürze
    const ln = kind === 'hemd' ? 0.12 : r.r(0.16, 0.3);
    g.loft(
      [
        [-ln, 0.185 * fat, 0.16 * fat + be],
        [0.03, 0.143 * fat, 0.118 * fat + be * 0.6],
      ],
      10,
      (j) => (pat ? col2 : kind === 'hemd' ? li : a),
    );
    if (kind === 'schmied') {
      const q = (x, y, z) => [x, y, z];
      for (let i = -1; i < 1; i++) g.quad(q(i * 0.13, 0.05, 0.135 * fat), q((i + 1) * 0.13, 0.05, 0.135 * fat), q((i + 1) * 0.16, -0.42, 0.2 * fat), q(i * 0.16, -0.42, 0.2 * fat), le);
      g.on(1);
      g.quad(q(-0.1, 0.32, 0.13), q(0.1, 0.32, 0.13), q(0.13, 0, 0.135 * fat + be), q(-0.13, 0, 0.135 * fat + be), le);
      g.on(13);
    }
  }
  // Winterumhang
  const cl = vary(r, r.p([r.p(WOOL), r.p(WOOL), le, hex(0x5d5a55)]), 0.1).map((v) => v * 0.85),
    fur = r.is(0.5) ? hex(0xd9cfbd) : cl.map((v) => v * 1.35);
  g.on(14);
  const n = 12,
    wl = kid ? 0.62 : 0.78,
    q = (i, t) => {
      const an = lerp(0.62, TAU - 0.62, i / n),
        R = lerp(0.185, 0.27 * Math.sqrt(fat), t) * (1 + (i % 2 ? 0.05 : -0.02) * t);
      return [Math.sin(an) * R * 1.12, 0.41 - t * wl, Math.cos(an) * R * 0.98 - 0.01];
    };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 4; j++) {
      g.quad(q(i, j / 4), q(i + 1, j / 4), q(i + 1, (j + 1) / 4), q(i, (j + 1) / 4), cl.map((v) => v * (i % 2 ? 0.88 : 1.05)), j > 1 ? K.cloth : 0);
    }
  for (let i = 0; i < 11; i++) {
    const an = (i / 11) * TAU;
    g.sphere([Math.sin(an) * 0.165, 0.405, Math.cos(an) * 0.13], 0.055, 0.045, 0.05, fur, 0, 5, 4);
  }
  g.fill();
  return { g, s: kid ? r.r(0.56, 0.74) : old ? r.r(0.88, 0.96) : r.r(0.93, 1.1) * (fem ? 0.97 : 1.02), fem, kid, old, robe, skirt: long };
}
// Haltung: Zahlenfeld, damit sich Übergänge einfach mischen lassen
export const Q = {};
'hx,hy,hz,pp,pr,py,tp,tr,ty,np,nr,ny,lx,ly,lz,rx,ry,rz,ax,ay,az,ap,bx,by,bz,bp,sp,sl'.split(',').forEach((k, i) => (Q[k] = i));
export const QN = 28;
export const stand = (q) => {
  q.fill(0);
  q[Q.hy] = 0.725;
  q[Q.lx] = -0.225;
  q[Q.rx] = 0.225;
  q[Q.ly] = q[Q.ry] = -0.09;
  q[Q.lz] = q[Q.rz] = 0.05;
  q[Q.ax] = -0.09;
  q[Q.bx] = 0.09;
  q[Q.ay] = q[Q.by] = AN;
  q[Q.sl] = 1;
  return q;
};
// Schritte ohne Rutschen: in der Standphase wandert der Fuß genau so schnell zurück, wie der Körper vorankommt
export function gait(q, ph, vx, vz, amp, lift) {
  let low = 0;
  for (const [o, d] of [
    [Q.ax, 0],
    [Q.bx, 0.5],
  ]) {
    const f = (ph + d) % 1,
      s = f < 0.5;
    let u, y;
    if (s) {
      u = amp * (1 - 4 * f);
      y = 0;
      low = Math.max(low, Math.abs(u));
      q[o + 3] = f > 0.4 ? (f - 0.4) * 5 : 0;
    } else {
      const t = (f - 0.5) * 2;
      u = -amp + 2 * amp * t * t * (3 - 2 * t);
      y = Math.sin(Math.PI * t) * lift;
      q[o + 3] = t < 0.5 ? 0.5 - t : -(t - 0.5) * 0.7;
    }
    q[o] = (o === Q.ax ? -0.085 : 0.085) * (1 - Math.min(0.5, Math.abs(vz))) + (o === Q.ax ? -0.045 : 0.045) * Math.min(1, Math.abs(vz)) + vx * u;
    q[o + 1] = AN + y + (s && q[o + 3] > 0 ? q[o + 3] * 0.06 : 0);
    q[o + 2] = vz * u;
  }
  q[Q.hy] = AN + Math.min(0.652, Math.sqrt(Math.max(0.2, 0.664 * 0.664 - low * low))) - 0.004;
}
const S1 = [0, 0, 0],
  T1 = [0, 0, 0],
  M1 = [0, 0, 0],
  PO = [0, 0, 0],
  FW = [0, 0, 0];
// Haltung in Knochen übersetzen. f: {b,x,y,z,a,s}
export function pose(C, f, q, cloak) {
  const b = f.b,
    s = f.s,
    sn = Math.sin(f.a),
    cs = Math.cos(f.a);
  const w = (x, y, z, o) => {
    o[0] = f.x + (x * cs + z * sn) * s;
    o[1] = f.y + y * s;
    o[2] = f.z + (-x * sn + z * cs) * s;
  };
  w(q[0], q[1], q[2], S1);
  C.set(b, S1[0], S1[1], S1[2], f.a + q[5], q[3], q[4], s);
  C.sub(b + 1, b, 0, 0.11, 0, q[8], q[6], q[7]);
  C.sub(b + 2, b + 1, 0, 0.46, 0.005, q[11], q[9], q[10]);
  // Beine
  for (const [o, e, i] of [
    [7, -1, Q.ax],
    [10, 1, Q.bx],
  ]) {
    C.pt(b, e * 0.075, 0, 0, S1);
    w(q[i], q[i + 1], q[i + 2], T1);
    const k = q[i] - q[0];
    PO[0] = sn + cs * k * 0.8;
    PO[1] = 0.12;
    PO[2] = cs - sn * k * 0.8;
    FW[0] = sn;
    FW[1] = 0;
    FW[2] = cs;
    ik(S1, T1, TH * s, SH * s, PO, M1);
    C.limb(b + o, S1, M1, FW, s);
    C.limb(b + o + 1, M1, T1, FW, s);
    C.set(b + o + 2, T1[0], T1[1], T1[2], f.a + e * 0.16, q[i + 3], 0, s);
  }
  // Arme, Ziele im Raum des Rumpfs
  for (const [o, e, i] of [
    [3, -1, Q.lx],
    [5, 1, Q.rx],
  ]) {
    C.pt(b + 1, e * 0.178, 0.35, 0, S1);
    C.pt(b + 1, q[i], q[i + 1], q[i + 2], T1);
    const M = C.M,
      p = (b + 1) * 12;
    for (let j = 0; j < 3; j++) {
      PO[j] = M[p + j * 4] * e * 0.55 - M[p + j * 4 + 1] * 0.5 - M[p + j * 4 + 2] * 0.75;
      FW[j] = M[p + j * 4 + 2] + M[p + j * 4 + 1] * 0.35;
    }
    ik(S1, T1, UA * s, FA * s, PO, M1);
    C.limb(b + o, S1, M1, FW, s);
    C.limb(b + o + 1, M1, T1, FW, s);
  }
  C.sub(b + 13, b, 0, 0.06, 0, 0, q[Q.sp] - q[3], -q[4], 1, q[Q.sl]);
  if (cloak) C.sub(b + 14, b + 1, 0, 0, 0, 0, 0.03 - Math.min(0.5, q[6] * 0.6), 0, 1);
  else C.hide(b + 14);
}
// Hand an einen Punkt der Welt legen, nach pose. k: wie fest (0 = Haltung bleibt)
export function greif(C, b, s, e, P, k = 1) {
  const o = b + (e < 0 ? 3 : 5);
  C.pt(b + 1, e * 0.178, 0.35, 0, S1);
  C.pt(o + 1, 0, -FA, 0, T1);
  const M = C.M,
    p = (b + 1) * 12;
  for (let j = 0; j < 3; j++) {
    T1[j] += (P[j] - T1[j]) * k;
    PO[j] = M[p + j * 4] * e * 0.55 - M[p + j * 4 + 1] * 0.5 - M[p + j * 4 + 2] * 0.75;
    FW[j] = M[p + j * 4 + 2] + M[p + j * 4 + 1] * 0.35;
  }
  ik(S1, T1, UA * s, FA * s, PO, M1);
  C.limb(o, S1, M1, FW, s);
  C.limb(o + 1, M1, T1, FW, s);
}
// ---------- Handwerkszeug ----------
const PROPS = {
  hacke: [5, (g, r, w) => (g.tube([0, -0.85, 0], [0, 0.45, 0], 0.018, w, 5), g.box(Z, 0, -0.88, 0.07, 0.11, 0.025, 0.2, IRONC))],
  rechen: [
    4,
    (g, r, w) => {
      g.tube([0, -1.1, 0], [0, 0.5, 0], 0.017, w, 5);
      g.box(Z, 0, -1.12, 0, 0.5, 0.035, 0.04, w);
      for (let i = 0; i < 7; i++) g.box(Z, -0.21 + i * 0.07, -1.2, 0.02, 0.012, 0.09, 0.012, w);
    },
  ],
  sense: [
    3,
    (g, r, w) => {
      g.tube([0, -1.15, 0], [0, 0.4, 0], 0.018, w, 5);
      for (let i = 0; i < 5; i++) {
        const q = (t) => [-t * 0.75, -1.15 + 0.03 * t, 0.12 * Math.sin(t * 2.6)];
        const a = q(i / 5),
          b = q((i + 1) / 5),
          h = 0.07 * (1 - i / 5.5),
          h2 = 0.07 * (1 - (i + 1) / 5.5);
        g.quad(a, b, [b[0], b[1], b[2] + h2], [a[0], a[1], a[2] + h], IRONC);
      }
    },
  ],
  axt: [3, (g, r, w) => (g.tube([0, -0.5, 0], [0, 0.2, 0], 0.02, w, 5), g.box(Z, 0, -0.52, 0.07, 0.03, 0.14, 0.16, IRONC))],
  besen: [
    3,
    (g, r, w) => {
      g.tube([0, -0.75, 0], [0, 0.5, 0], 0.016, w, 5);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        g.tube([Math.sin(a) * 0.02, -0.7, Math.cos(a) * 0.02], [Math.sin(a) * 0.1, -1.08, Math.cos(a) * 0.07], 0.014, vary(r, STRAW, 0.25), 3);
      }
      g.loft(
        [
          [-0.8, 0.04, 0.035],
          [-0.74, 0.034, 0.03],
        ],
        6,
        hex(0x8a3a2a),
      );
    },
  ],
  angel: [3, (g, r, w) => (g.tube([0, -0.35, 0], [0, 1.9, 0], 0.013, w, 4), g.tube([0, 1.9, 0], [0, 2.3, 0.1], 0.007, w, 3))],
  schnur: [3, (g) => (g.tube([0, 0, 0], [0, -1, 0], 0.004, hex(0xe8e2d0), 3), g.sphere([0, -1, 0], 0.035, 0.02, 0.035, hex(0xc8402e), 0, 6, 4))],
  spiess: [
    4,
    (g, r, w) => {
      g.tube([0, -1.05, 0], [0, 1.15, 0], 0.02, w, 6);
      g.loft(
        [
          [1.12, 0.03, 0.012],
          [1.22, 0.045, 0.012],
          [1.48, 0.004, 0.004],
        ],
        4,
        IRONC,
      );
      if (r.is(0.7)) g.quad([0, 1.1, 0.03], [0, 1.12, 0.24], [0, 0.86, 0.2], [0, 0.95, 0.03], IRONC);
      g.quad([0, 0.8, 0.02], [0, 0.78, 0.34], [0, 0.62, 0.27], [0, 0.55, 0.02], r.p(WOOL), K.cloth);
    },
  ],
  stab: [
    6,
    (g, r, w) => {
      g.tube([0, -0.86, 0], [0, 0.36, 0], 0.019, w, 5);
      if (r.is(0.5)) for (let i = 0; i < 6; i++) {
        const q = (t) => [0, 0.36 + Math.sin(t * Math.PI) * 0.13, 0.07 - Math.cos(t * Math.PI) * 0.07];
        g.tube(q((i / 6) * 1.25), q(((i + 1) / 6) * 1.25), 0.017, w, 4);
      }
      else g.sphere([0, 0.37, 0], 0.03, 0.03, 0.03, w, 0, 6, 4);
    },
  ],
  laterne: [
    16,
    (g, r) => {
      const c = r.p([hex(0x2c2b2d), hex(0x4a3a24), hex(0x6a4a22)]),
        k = r.i(3);
      g.tube([0, 0.0, 0], [0, -0.08, 0], 0.006, c, 3);
      g.loft(
        [
          [-0.15, 0.085, 0.085],
          [-0.07, 0.012, 0.012],
        ],
        k ? 6 : 4,
        c,
      );
      g.loft(
        k === 2
          ? [
              [-0.31, 0.05, 0.05],
              [-0.23, 0.085, 0.085],
              [-0.15, 0.05, 0.05],
            ]
          : [
              [-0.3, 0.062, 0.062],
              [-0.15, 0.062, 0.062],
            ],
        k ? 6 : 4,
        hex(0xffc868),
        K.glow,
      );
      g.loft(
        [
          [-0.335, 0.08, 0.08],
          [-0.3, 0.08, 0.08],
        ],
        k ? 6 : 4,
        c,
      );
    },
  ],
  krug: [
    22,
    (g, r) => {
      const c = vary(r, r.p([hex(0xb79a62), hex(0x9c6a44), hex(0x7d8f9a), hex(0xa0684a)]), 0.15);
      g.loft(
        [
          [-0.05, 0.045, 0.045],
          [0.06, 0.04, 0.04],
        ],
        8,
        c,
      );
      g.sphere([0, 0.065, 0], 0.036, 0.018, 0.036, hex(0xf6eed8), 0, 7, 3);
      g.tube([0.04, 0.035, 0], [0.075, 0.01, 0], 0.009, c, 4);
      g.tube([0.075, 0.01, 0], [0.04, -0.03, 0], 0.009, c, 4);
    },
  ],
  korb: [
    9,
    (g, r) => {
      const c = vary(r, hex(0xb0834a), 0.12),
        w = r.r(0.13, 0.18);
      g.loft(
        [
          [-0.3, w * 0.75, w * 0.6],
          [-0.24, w * 0.95, w * 0.72],
          [-0.17, w * 1.05, w * 0.8],
        ],
        9,
        (j) => (i) => c.map((v) => v * ((i + j) % 2 ? 0.8 : 1.1)),
      );
      for (let i = 0; i < 6; i++) {
        const q = (t) => [Math.cos(t * Math.PI) * w, -0.17 + Math.sin(t * Math.PI) * 0.17, 0];
        g.tube(q(i / 6), q((i + 1) / 6), 0.01, c, 4);
      }
      const k = r.i(5),
        L = [hex(0xc8452e), hex(0x86a83c), hex(0xe58a2b), hex(0xc98842), hex(0xf0e8d6)][k];
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          R = w * 0.7 * Math.sqrt(i / 9);
        if (k === 3) g.sphere([Math.cos(a) * R, -0.15 + (i % 3) * 0.02, Math.sin(a) * R * 0.75], 0.04, 0.035, 0.08, vary(r, L, 0.15), 0, 6, 4);
        else g.sphere([Math.cos(a) * R, -0.16 + (i % 3) * 0.02, Math.sin(a) * R * 0.75], 0.042, 0.042, 0.042, vary(r, L, 0.2), 0, 6, 4);
      }
    },
  ],
  eimer: [
    7,
    (g, r, w) => {
      g.loft(
        [
          [-0.36, 0.085, 0.085],
          [-0.16, 0.115, 0.115],
        ],
        9,
        (j) => (i) => w.map((v) => v * (i % 2 ? 0.85 : 1.1)),
      );
      g.loft(
        [
          [-0.31, 0.1, 0.1],
          [-0.285, 0.105, 0.105],
        ],
        9,
        hex(0x3a3a3c),
      );
      g.loft(
        [
          [-0.175, 0.1, 0.1],
          [-0.155, 0.1, 0.1],
        ],
        9,
        hex(0x5fa3b8),
      );
      for (const e of [-1, 1]) g.tube([e * 0.112, -0.17, 0], [0, 0, 0], 0.007, hex(0x3a3a3c), 3);
    },
  ],
  sack: [5, (g, r) => (g.sphere([0, 0.02, 0], 0.15, 0.13, 0.25, vary(r, hex(0xbfa878), 0.15), 0, 8, 6), g.sphere([0, 0.03, 0.27], 0.05, 0.05, 0.05, hex(0xa58c5c), 0, 6, 4))],
  heu: [
    3,
    (g, r) => {
      for (let i = 0; i < 46; i++) g.leaf([r.r(-0.18, 0.18), r.r(-0.1, 0.14), r.r(-0.3, 0.3)], 0.24, [0, 1, 0], vary(r, hex(0xd0a850), 0.25), 0);
      g.loft(
        [
          [-0.2, 0.17, 0.12],
          [0.2, 0.17, 0.12],
        ],
        8,
        hex(0xc79c46),
        0,
        1,
      );
    },
  ],
  karre: [
    3,
    (g, r, w) => {
      g.loft(
        [
          [0.16, 0.14, 0.2, 0.55],
          [0.46, 0.25, 0.34, 0.5],
        ],
        4,
        (j) => (i) => w.map((v) => v * (i % 2 ? 0.85 : 1.05)),
      );
      for (const e of [-1, 1]) {
        g.tube([e * 0.24, 0.62, -0.05], [e * 0.1, 0.2, 1.05], 0.022, w, 5);
        g.tube([e * 0.2, 0.42, 0.3], [e * 0.22, 0, 0.25], 0.02, w, 4);
      }
      g.sphere([0, 0.17, 1.05], 0.03, 0.17, 0.17, w.map((v) => v * 0.7), 0, 10, 8);
      const k = r.i(3);
      for (let i = 0; i < 16; i++)
        k === 0
          ? g.leaf([r.r(-0.18, 0.18), 0.45 + r() * 0.2, 0.5 + r.r(-0.24, 0.24)], 0.26, [0, 1, 0], vary(r, hex(0xd0a850), 0.2), 0)
          : g.sphere([r.r(-0.15, 0.15), 0.44 + r() * 0.12, 0.5 + r.r(-0.2, 0.2)], 0.085, 0.075, 0.085, vary(r, k === 1 ? hex(0xe07f22) : hex(0x7fa85a), 0.2), 0, 6, 4);
    },
  ],
  klotz: [
    3,
    (g, r, w) => {
      g.loft(
        [
          [-0.05, 0.25, 0.25],
          [0.4, 0.22, 0.22],
        ],
        9,
        (j) => (i) => w.map((v) => v * (0.7 + (i % 3) * 0.12)),
      );
      g.sphere([0, 0.405, 0], 0.21, 0.012, 0.21, hex(0xd0b07c), 0, 9, 3);
      for (let i = 0; i < 9; i++) {
        const a = r.r(0.6, 5.7),
          R = r.r(0.42, 0.72),
          x = Math.sin(a) * R,
          z = -Math.cos(a) * R * 0.5 - 0.05;
        g.tube([x - 0.16, 0.05 + (i % 3) * 0.07, z], [x + 0.16, 0.05 + (i % 3) * 0.07, z + r.r(-0.08, 0.08)], 0.05, vary(r, hex(0xb98d58), 0.2), 5);
      }
    },
  ],
  scheit: [3, (g) => g.loft([[0, 0.055, 0.045], [0.3, 0.05, 0.05]], 5, hex(0xc09560))],
  laute: [
    2,
    (g, r, w) => {
      g.sphere([0, -0.02, 0.0], 0.13, 0.17, 0.07, vary(r, hex(0xb5763a), 0.1), 0, 10, 7);
      g.sphere([0, 0, 0.06], 0.04, 0.04, 0.014, DARKC, 0, 8, 3);
      g.box(Z, 0, 0.12, 0.035, 0.045, 0.36, 0.025, w);
      g.box(Z, 0, 0.47, 0.01, 0.055, 0.1, 0.025, DARKC);
    },
  ],
  floete: [2, (g, r, w) => g.tube([0, -0.02, 0], [0, -0.36, 0.0], 0.014, w, 6)],
  trommel: [
    1,
    (g, r) => {
      const a = r.p(WOOL);
      g.loft(
        [
          [-0.17, 0.17, 0.17],
          [0.02, 0.17, 0.17],
        ],
        12,
        (j) => (i) => (i % 2 ? a : hex(0xe9e1cc)),
      );
      g.sphere([0, 0.02, 0], 0.165, 0.014, 0.165, hex(0xf0e6d0), 0, 12, 3);
    },
  ],
  ball: [2, (g, r) => g.sphere([0, 0, 0], 0.09, 0.09, 0.09, r.p(WOOL), 0, 9, 7)],
  reifen: [
    1,
    (g) => {
      for (let i = 0; i < 16; i++) {
        const q = (i) => [0, Math.cos((i / 16) * TAU) * 0.3, Math.sin((i / 16) * TAU) * 0.3];
        g.tube(q(i), q(i + 1), 0.015, WOODC[2], 4);
      }
    },
  ],
  kreuzer: [2, (g, r) => (g.box(Z, 0, 0, 0, 0.2, 0.035, 0.26, r.p(LEATHER)), g.box(Z, 0, 0.035, 0, 0.19, 0.006, 0.24, hex(0xf2ead4)))],
};
export class Props {
  constructor(C) {
    this.C = C;
    this.P = {};
    let s = 5;
    for (const k in PROPS) {
      const [n, f] = PROPS[k];
      this.P[k] = [...Array(n)].map(() => {
        const g = new Rig(s * 31),
          r = rng(s++, 3);
        f(g, r, vary(r, r.p(WOODC), 0.15));
        return { b: C.add(g, 1), k, u: null };
      });
    }
  }
  take(k, who) {
    const p = this.P[k]?.find((p) => !p.u);
    if (p) p.u = who;
    return p || null;
  }
  give(p) {
    if (!p) return null;
    p.u = null;
    this.C.hide(p.b);
    return null;
  }
}
export const HAND = (C, b, e, o) => C.pt(b + (e < 0 ? 4 : 6), 0, -0.25, 0.01, o);
