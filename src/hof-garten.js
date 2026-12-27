// Bauernhof, offene Teile: Hofraum, Koppel, Auslauf, Bauerngarten, Obstwiese. Alles folgt dem Boden, Punkt für Punkt
import { Frame, boxMap, wallMap, rectSides, K, M, REG } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp } from './util.js';
import * as P from './parts.js';
import { mini, DECO } from './props.js';
import { HERBS, roof, laundry } from './build2.js';
import { stil, zaun, hofmauer, hoftor, bodenlinie, misthaufen, traenke, raufe, schubkarre, eimer, sprossen, obstkorb, kugel, kiesel, heu, heuhaufen, hackklotz, rundbank, gabel, bar, holz, steinig, sfr, HEU, STROH, WASSER, WEISS } from './hof-teile.js';
const { PAL, IRON, DARK, LEAF, FLOWERS } = P;
const Q = Math.PI / 2,
  ERDE = hex(0x4a3423),
  ROSE = [hex(0xc8324a), hex(0xe87ba0), hex(0xf3efe6), hex(0xf0c05a), hex(0xa8243c)],
  GELB = hex(0xe8b93a),
  UP = [0, 1, 0];
// Rahmen am Boden: gf(x, z, a)
const am = (it, ctx) => {
  const F = new Frame(it.x, 0, it.z, it.rot || 0);
  return (x, z, a = 0) => {
    const p = F.p(x, 0, z);
    return new Frame(p[0], ctx.h(p[0], p[2]), p[2], F.r + a);
  };
};
const start = (it, ctx) => {
  const g = new ctx.G(it.seed);
  g.out.lo = ctx.lo; // leichte Fassung beim Ziehen
  g.out.obst = [];
  g.out.seats = [];
  g.out.platz = [];
  return g;
};
const frei = (ctx, f) => f.y > -0.35 && ctx.open(f.x, f.z);
// Kleine Stücke mit Hindernis für alle, die hier laufen
const DING = {
  heu: (g, f, r) => (heuhaufen(g, f, r), 0.9),
  heugabel: (g, f, r) => (heuhaufen(g, f, r), gabel(g, f.sub(0.25, 1, 0.2), r), 0.9),
  karre: (g, f, r) => (schubkarre(g, f, r), 0),
  wagen: (g, f, r) => (DECO.cart(g, f, r), 1.3),
  brunnen: (g, f, r) => (DECO.well(g, f, r), 1.2),
  traenke: (g, f, r) => (traenke(g, f, r, true), 0),
  trog: (g, f, r) => (traenke(g, f, r, false), 0),
  holz: (g, f, r) => (mini.logs(g, f, r), mini.logs(g, f.sub(1.45, 0, 0), r), 1),
  hack: (g, f, r) => (hackklotz(g, f, r), 0),
  fass: (g, f, r) => (mini.barrel(g, f, r), eimer(g, f.sub(0.55, 0, 0.2), r), 0.5),
  kiste: (g, f, r) => (mini.crate(g, f, r), mini.sack(g, f.sub(0.6, 0, 0.1), r), 0.6),
  bank: (g, f, r) => (mini.bench(g, f, r), 0),
  tisch: (g, f, r) => (mini.table(g, f, r), 0),
  topf: (g, f, r) => (mini.pot(g, f, r), 0.3),
  raufe: (g, f, r) => (raufe(g, f, r), 0),
  mist: (g, f, r) => (misthaufen(g, f, r, 1), 0),
  mistk: (g, f, r) => (misthaufen(g, f, r, 0.72), 0),
  rad: (g, f, r) => (mini.wheel(g, f, r, 0.42), 0.3),
  rundbank: (g, f, r) => (rundbank(g, f, r), 0),
  bienen: (g, f, r) => (DECO.bees(g, f, r), 1),
  kannen: (g, f, r) => {
    // Milchbank mit Kannen
    holz(g, () => {
      g.box(f, 0, 0.42, 0, 1.35, 0.07, 0.42, vary(r, PAL.wood[1], 0.1));
      for (const x of [-0.55, 0.55]) g.box(f, x, -0.05, 0, 0.09, 0.48, 0.36, vary(r, PAL.wood[1], 0.12));
    });
    for (const x of [-0.42, 0, 0.4]) {
      const c = vary(r, hex(0x9aa3a8), 0.08);
      g.cyl(f, x, 0.49, 0, 0.13, 0.13, 0.3, 10, c);
      g.cyl(f, x, 0.79, 0, 0.13, 0.075, 0.1, 10, c);
      g.cyl(f, x, 0.89, 0, 0.09, 0.085, 0.06, 10, c.map((v) => v * 1.1));
    }
    return 0.7;
  },
  futter: (g, f, r) => {
    holz(g, () => {
      for (const e of [-1, 1]) bar(g, f.p(-0.6, 0.15, e * 0.1), f.p(0.6, 0.15, e * 0.1), 0.03, 0.17, vary(r, PAL.wood[2], 0.12));
      for (const x of [-0.6, 0.6]) g.box(f, x, 0, 0, 0.05, 0.27, 0.3, vary(r, PAL.wood[1], 0.12));
      g.box(f, 0, 0.06, 0, 1.18, 0.03, 0.2, vary(r, PAL.wood[1], 0.12));
    });
    g.box(f, 0, 0.09, 0, 1.15, 0.08, 0.17, hex(0xd9b45a));
    return 0;
  },
  stange: (g, f, r) => {
    // Sitzstangen für Hühner
    holz(g, () => {
      for (const x of [-0.7, 0.7]) for (const e of [-1, 1]) bar(g, f.p(x, -0.1, e * 0.4), f.p(x, 0.95, -e * 0.06), 0.06, 0.06, vary(r, PAL.wood[1], 0.12));
      for (const [y, z] of [[0.35, 0.24], [0.35, -0.24], [0.62, 0.12], [0.9, 0]]) g.tube(f.p(-0.85, y, z), f.p(0.85, y, z), 0.03, vary(r, PAL.wood[2], 0.14), 5);
    });
    return 0.7;
  },
  wasser: (g, f, r) => (g.cyl(f, 0, 0, 0, 0.26, 0.31, 0.13, 11, vary(r, PAL.ziegel[1], 0.1)), g.cyl(f, 0, 0.1, 0, 0.27, 0.27, 0.02, 11, WASSER), 0),
  huette: (g, f, r) => {
    // Gluckenhäuschen: kleines Zelt aus Brettern
    holz(g, () => {
      for (const e of [-1, 1]) for (let i = 0; i < 4; i++) g.hex8([f.p(-0.4 + i * 0.2, 0, e * 0.4), f.p(-0.21 + i * 0.2, 0, e * 0.4), f.p(-0.21 + i * 0.2, 0.55, 0), f.p(-0.4 + i * 0.2, 0.55, 0), f.p(-0.4 + i * 0.2, 0.02, e * 0.45), f.p(-0.21 + i * 0.2, 0.02, e * 0.45), f.p(-0.21 + i * 0.2, 0.6, 0), f.p(-0.4 + i * 0.2, 0.6, 0)], vary(r, PAL.wood[1], 0.16));
    });
    g.quad(f.p(0.36, 0, -0.34), f.p(0.36, 0, 0.34), f.p(0.36, 0.5, 0), f.p(0.36, 0.5, 0), DARK);
    return 0.5;
  },
  pfuetze: (g, f, r, ctx) => (pfuetze(g, f, r, 1.5, ctx), 0),
};
function dinge(g, L, gf, ctx, r) {
  for (const [k, x, z, a = 0, s = 1] of L || []) {
    const f = gf(x, z, a);
    if (!frei(ctx, f)) continue;
    const R = DING[k](g, s === 1 ? f : sfr(f, s), r, ctx);
    if (R) g.out.obst.push([f.x, f.z, R * s]);
  }
}
function pfuetze(g, f, r, R, ctx) {
  const n = 18,
    ring = [...Array(n)].map(() => r.r(0.75, 1.15)),
    q = (i, k, y) => {
      const a = (i / n) * TAU,
        e = R * k * (ring[i % n] * 0.6 + ring[(i + 1) % n] * 0.4),
        p = f.p(Math.sin(a) * e, 0, Math.cos(a) * e * 0.8);
      return [p[0], ctx.h(p[0], p[2]) + y, p[2]];
    },
    m = [f.x, f.y + 0.05, f.z];
  for (let i = 0; i < n; i++) {
    g.quad(q(i, 1.3, 0.015), q(i + 1, 1.3, 0.015), q(i + 1, 1, 0.09), q(i, 1, 0.09), hex(0x4a3524), 0, null, null, UP);
    g.quad(q(i, 1, 0.09), q(i + 1, 1, 0.09), q(i + 1, 0.86, 0.05), q(i, 0.86, 0.05), hex(0x3a281b), 0, null, null, UP);
    g.quad(q(i, 0.87, 0.052), q(i + 1, 0.87, 0.052), m, m, hex(0x55473a), 0, null, null, UP);
  }
}
// ---------- Hof: Mauern, Tor, Misthaufen, was herumsteht ----------
export function hofplatz(it, ctx) {
  const g = start(it, ctx),
    r = rng(it.seed, 5),
    st = stil(it),
    gf = am(it, ctx);
  g.fm = st.fm;
  let top = 2;
  for (const [x0, z0, x1, z1, h] of it.mau || []) {
    const a = gf(x0, z0),
      b = gf(x1, z1);
    hofmauer(g, [a.x, a.z], [b.x, b.z], { h: ctx.h }, st, r, h);
  }
  for (const [p, o] of it.zau || []) zaun(g, p.map(([x, z]) => ((f) => [f.x, f.z])(gf(x, z))), ctx, r, { ...o, zu: false, c: st.wc });
  if (it.tor) {
    const [x, z, a, w, art] = it.tor,
      l = [-1, 0, 1].map((e) => gf(x + Math.cos(a) * e * (w / 2 + 0.4), z - Math.sin(a) * e * (w / 2 + 0.4)).y),
      f = gf(x, z, a);
    f.y = l[0] * 0.25 + l[1] * 0.5 + l[2] * 0.25;
    top = hoftor(g, f, st, r, { w, art, jahr: 1500 + rng(it.sd, 77).i(330) });
    g.out.door = f.p(0, 0, 1.2);
  }
  dinge(g, it.dinge, gf, ctx, r);
  if (it.leine) {
    const [x0, z0, x1, z1] = it.leine,
      a = gf(x0, z0),
      b = gf(x1, z1);
    holz(g, () => { for (const f of [a, b]) g.box(f, 0, -0.3, 0, 0.11, 2.4, 0.11, vary(r, PAL.wood[1], 0.1)); });
    laundry(g, a.p(0, 2.02, 0), b.p(0, 2.02, 0), r);
  }
  g.out.top = ctx.y0 + top;
  return g;
}
// ---------- Koppel und Auslauf ----------
export function koppel(it, ctx) {
  const g = start(it, ctx),
    r = rng(it.seed, 5),
    st = stil(it),
    gf = am(it, ctx),
    pts = it.zaun.map(([x, z]) => ((f) => [f.x, f.z])(gf(x, z)));
  zaun(g, pts, ctx, r, { art: it.art, h: it.zh || 1.15, tor: it.tor, zu: !!it.zu, c: it.weiss ? WEISS : [PAL.wood[1], PAL.wood[3], PAL.wood[0], mixc(PAL.wood[1], hex(0x8a8379), 0.5)][rng(it.sd, 41).i(4)] });
  dinge(g, it.dinge, gf, ctx, r);
  // Stroh vor dem Stall, Blumen und hohes Gras am Zaun
  const [sx, sz, sw] = it.streu || [0, 0, 0];
  for (let i = 0; i < sw * 34; i++) {
    const f = gf(sx + r.r(-0.55, 0.55) * sw, sz + r.r(-0.1, 1.4) * (it.sd ? 1 : 1));
    heu(g, [f.x, f.y + 0.04, f.z], UP, r, STROH);
  }
  const N = it.zu ? pts.length : pts.length - 1;
  for (let i = 0; i < N; i++) {
    const m = bodenlinie(pts[i], pts[(i + 1) % pts.length], ctx.h);
    for (let u = 0.3; u < m.L; u += r.r(0.5, 1.5)) {
      const p = m.at(u, 0, r.r(-0.3, 0.3)),
        b = r.is(0.35) ? r.p(FLOWERS) : null;
      if (!ctx.open(p[0], p[2])) continue;
      for (let j = 0; j < 5; j++) g.leaf([p[0] + r.r(-0.2, 0.2), p[1] + 0.13 + r() * 0.15, p[2] + r.r(-0.2, 0.2)], r.r(0.25, 0.42), UP, vary(r, hex(0x6d8c3c), 0.25));
      if (b) for (let j = 0; j < 4; j++) bluete(g, [p[0] + r.r(-0.2, 0.2), p[1] + 0.38 + r() * 0.12, p[2] + r.r(-0.2, 0.2)], 0.15, [r.r(-0.3, 0.3), 1, r.r(-0.3, 0.3)], vary(r, b, 0.08), r);
    }
  }
  g.out.top = ctx.y0 + 1.6;
  return g;
}
// ---------- Bauerngarten ----------
// Einzelne Blüte: Stern aus zwei Blättern mit heller Mitte, im Winter weg
function bluete(g, p, s, n, c, r) {
  // ausgeschrieben, weil ein Garten Hunderte davon hat
  const l = hyp(n[0], n[1], n[2]) || 1,
    N = [n[0] / l, n[1] / l, n[2] / l],
    a = r() * TAU,
    ca = Math.cos(a),
    sa = Math.sin(a),
    k = ca * N[0] + sa * N[2],
    ux = ca - N[0] * k, uy = -N[1] * k, uz = sa - N[2] * k,
    vx = N[1] * uz - N[2] * uy, vy = N[2] * ux - N[0] * uz, vz = N[0] * uy - N[1] * ux,
    w = r() * 0.98,
    z = g.qk;
  g.qk = REG.saison;
  const stern = (t, R, h, col) => {
    const C = Math.cos(t) * R, S = Math.sin(t) * R,
      x = p[0] + N[0] * h, y = p[1] + N[1] * h, q = p[2] + N[2] * h,
      ax = ux * C + vx * S, ay = uy * C + vy * S, az = uz * C + vz * S,
      bx = vx * C - ux * S, by = vy * C - uy * S, bz = vz * C - uz * S;
    g.quad([x + ax, y + ay, q + az], [x + bx, y + by, q + bz], [x - ax, y - ay, q - az], [x - bx, y - by, q - bz], col, K.cloth, p, w, N);
  };
  if (g.out.lo) stern(0, 0.8 * s, 0, c);
  else {
    stern(0, 0.62 * s, 0, c);
    stern(Math.PI / 4, 0.62 * s, 0.012, [Math.min(1, c[0] * 1.16), Math.min(1, c[1] * 1.16), Math.min(1, c[2] * 1.16)]);
    stern(0.4, 0.2 * s, 0.03, GELB);
  }
  g.qk = z;
}
// Pflanzen: (g, f, r, c) auf einem Fleck von etwa einem halben Meter
const halm = (g, f, x, z, h, c, w = 0.03, k = K.leaf) => g.quad(f.p(x - w, 0, z), f.p(x + w, 0, z), f.p(x + w * 0.4 + 0.03, h, z + 0.03), f.p(x - w * 0.4 + 0.03, h, z + 0.03), c, k, null, null, UP);
const PF = {
  kohl(g, f, r, v) {
    const c = v ? hex(0x7a4a86) : hex(0x7fa85a);
    kiesel(g, f.p(0, 0.15, 0), 0.14, 0.14, 0.14, vary(r, c, 0.12));
    for (let j = 0; j < 9; j++) {
      const a = j * 0.7 + r() * 0.3,
        d = j % 2 ? 0.2 : 0.14;
      g.leaf(f.p(Math.sin(a) * d, 0.1 + (j % 2 ? 0 : 0.06), Math.cos(a) * d), 0.3, [Math.sin(a) * 0.5, 0.85, Math.cos(a) * 0.5], vary(r, c.map((x) => x * 0.8), 0.2), K.solid);
    }
  },
  salat(g, f, r, v) {
    const c = v ? hex(0x8c3f46) : hex(0xa2c653);
    for (const s of [-0.13, 0.14]) for (let j = 0; j < 8; j++) g.leaf(f.p(s + Math.sin(j * 0.8) * 0.07, 0.07 + (j > 4 ? 0.06 : 0), s * 0.6 + Math.cos(j * 0.8) * 0.07), 0.18, [Math.sin(j * 0.8) * 0.6, 0.7, Math.cos(j * 0.8) * 0.6], vary(r, c, 0.2), K.solid);
  },
  lauch(g, f, r) {
    for (const x of [-0.16, 0, 0.16]) {
      g.tube(f.p(x, 0, 0), f.p(x, 0.2, 0), 0.028, hex(0xe6e8cf), 5);
      for (const e of [-1, 1]) g.quad(f.p(x, 0.18, -0.03), f.p(x, 0.18, 0.03), f.p(x + e * 0.17, 0.5, 0.02), f.p(x + e * 0.17, 0.5, -0.02), vary(r, hex(0x5f8f6a), 0.16), K.leaf, null, null, UP);
      halm(g, f, x, 0, 0.55, vary(r, hex(0x6fa076), 0.14));
    }
  },
  moehre(g, f, r) {
    for (const x of [-0.17, 0, 0.17]) {
      g.cyl(f, x, 0, r.r(-0.05, 0.05), 0.035, 0.03, 0.05, 6, hex(0xe0782a));
      for (let j = 0; j < 5; j++) g.leaf(f.p(x + r.r(-0.07, 0.07), 0.13 + r() * 0.13, r.r(-0.1, 0.1)), 0.18, [r.r(-0.5, 0.5), 1, r.r(-0.5, 0.5)], vary(r, hex(0x5f9a3a), 0.2));
    }
  },
  tomate(g, f, r) {
    holz(g, () => g.box(f, 0, -0.1, 0, 0.04, 1.35, 0.04, PAL.wood[2]));
    for (let j = 0; j < 16; j++) {
      const y = 0.18 + (j / 16) * 0.95;
      g.leaf(f.p(r.r(-0.17, 0.17), y, r.r(-0.17, 0.17)), 0.23, [r.r(-0.6, 0.6), 0.8, r.r(-0.6, 0.6)], vary(r, hex(0x4f7f34), 0.22));
    }
    for (let j = 0; j < 6; j++) kugel(g, f.p(r.r(-0.16, 0.16), 0.3 + r() * 0.6, r.r(-0.16, 0.16)), 0.052, 0.05, 0.052, r.is(0.75) ? hex(0xd23a22) : hex(0x9fae3c));
  },
  kuerbis(g, f, r) {
    if (r.is(0.55)) {
      const s = r.r(0.14, 0.25);
      for (let i = 0; i < 6; i++) g.sphere(f.p(Math.sin(i * 1.047) * s * 0.4, s * 0.75, Math.cos(i * 1.047) * s * 0.4), s * 0.68, s * 0.76, s * 0.68, vary(r, hex(0xe07a1f), 0.08), 0, 6, 4);
      g.cyl(f, 0, s * 1.35, 0, 0.035, 0.025, 0.12, 5, hex(0x6b7a3a));
    }
    for (let j = 0; j < 6; j++) g.leaf(f.p(r.r(-0.3, 0.3), 0.12 + r() * 0.12, r.r(-0.3, 0.3)), 0.34, [r.r(-0.4, 0.4), 1, r.r(-0.4, 0.4)], vary(r, hex(0x5a8338), 0.22), K.solid);
  },
  kraut(g, f, r, v, c = HERBS[r.i(6)]) {
    g.puff(f.p(0, 0.2, 0), 0.22, 17, c, 0.17);
    if (v) for (let j = 0; j < 7; j++) {
      const x = r.r(-0.18, 0.18), z = r.r(-0.18, 0.18), h = r.r(0.36, 0.52);
      halm(g, f, x, z, h, hex(0x7d5cc0), 0.022, K.cloth);
    }
  },
  blume(g, f, r, v, c = r.p(FLOWERS)) {
    g.puff(f.p(0, 0.17, 0), 0.19, 9, LEAF, 0.18);
    for (let j = 0; j < 8; j++) {
      const x = r.r(-0.21, 0.21), z = r.r(-0.21, 0.21);
      bluete(g, f.p(x, 0.34 + r() * 0.13, z), r.r(0.13, 0.18), [x * 2, 1, z * 2 + 0.25], vary(r, c, 0.1), r);
    }
  },
  stock(g, f, r, v, c = r.p([hex(0xe87ba0), hex(0xc8324a), hex(0xf3efe6), hex(0xf0c05a), hex(0x6b2440)])) {
    // Stockrose
    const h = r.r(1.4, 2),
      l = r.r(-0.08, 0.08);
    g.tube(f.p(0, 0, 0), f.p(l, h, 0), 0.02, hex(0x6d8c3c), 4);
    for (let j = 0; j < 5; j++) g.leaf(f.p(r.r(-0.18, 0.18), 0.15 + r() * 0.3, r.r(-0.18, 0.18)), 0.3, [r.r(-0.4, 0.4), 1, r.r(-0.4, 0.4)], vary(r, LEAF, 0.2));
    for (let j = 0; j < 9; j++) {
      const t = 0.35 + (j / 9) * 0.6,
        a = j * 2.4;
      bluete(g, f.p(l * t + Math.sin(a) * 0.07, h * t, Math.cos(a) * 0.07), 0.23 * (1.25 - t * 0.7), [Math.sin(a) * f.c + Math.cos(a) * f.s, 0.25, Math.cos(a) * f.c - Math.sin(a) * f.s], vary(r, c, 0.1), r);
    }
  },
  sonne(g, f, r) {
    const h = r.r(1.5, 2.1);
    g.tube(f.p(0, 0, 0), f.p(0.02, h, 0.05), 0.027, hex(0x5f8a35), 5);
    for (let j = 0; j < 6; j++) g.leaf(f.p((j % 2 ? 1 : -1) * 0.15, 0.3 + j * h * 0.13, 0), 0.3, [j % 2 ? 0.5 : -0.5, 0.8, 0.2], vary(r, LEAF, 0.2));
    const e = f.sub(0.02, h, 0.08);
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * TAU,
        q = (R, o) => e.p(Math.sin(a + o) * R, Math.cos(a + o) * R + 0.02, 0.03);
      g.quad(q(0.08, -0.2), q(0.2, -0.12), q(0.24, 0), q(0.2, 0.12), vary(r, hex(0xf2b81e), 0.1), K.cloth, null, null, [f.s, 0.3, f.c]);
    }
    g.arc({ at: (u, v, o) => e.p(u, v + 0.02, o) }, 0, 0, 0, 0.12, 0, TAU, 9, 0.02, 0.06, hex(0x4a2f1c));
  },
  beere(g, f, r, v, c = r.p([hex(0xc22a35), hex(0x2f2a55), hex(0xc9d06a)])) {
    g.puff(f.p(0, 0.45, 0), 0.4, 42, hex(0x55803a), 0.2);
    for (let j = 0; j < 14; j++) {
      const a = r() * TAU, y = r.r(-0.5, 0.6);
      kugel(g, f.p(Math.sin(a) * 0.4 * Math.sqrt(1 - y * y), 0.45 + y * 0.36, Math.cos(a) * 0.4 * Math.sqrt(1 - y * y)), 0.036, 0.036, 0.036, vary(r, c, 0.12), 0, 4);
    }
  },
};
// Bohnenstangen: Zelt oder Reihe, umrankt
function bohnen(g, gf, x, z, a, L, r) {
  const c = hex(0x5b8c36),
    rank = (p, q) => {
      for (let i = 0; i < 26; i++) {
        const t = (r() * 0.92) ** 0.85,
          e = i * 0.9;
        g.leaf([lerp(p[0], q[0], t) + Math.sin(e) * 0.09, lerp(p[1], q[1], t), lerp(p[2], q[2], t) + Math.cos(e) * 0.09], 0.2, [Math.sin(e), 0.4, Math.cos(e)], vary(r, c, 0.24));
      }
      for (let i = 0; i < 4; i++) {
        const t = r.r(0.25, 0.8),
          y = lerp(p[1], q[1], t);
        halm(g, new Frame(lerp(p[0], q[0], t) + r.r(-0.1, 0.1), y, lerp(p[2], q[2], t) + r.r(-0.1, 0.1), r() * 3), 0, 0, -0.24, hex(0x86b04a), 0.014);
      }
      if (r.is(0.7)) for (let i = 0; i < 4; i++) g.leaf([lerp(p[0], q[0], 0.4 + i * 0.13) + 0.08, lerp(p[1], q[1], 0.4 + i * 0.13), lerp(p[2], q[2], 0.4 + i * 0.13)], 0.1, UP, hex(0xd8392f), K.cloth);
    },
    pf = (p, q) => g.tube(p, q, 0.024, vary(r, PAL.wood[2], 0.14), 5);
  if (L < 1.3) {
    const T = gf(x, z).p(0, 2.15, 0);
    for (let i = 0; i < 5; i++) {
      const f = gf(x + Math.sin(i * 1.257) * 0.48, z + Math.cos(i * 1.257) * 0.48),
        p = f.p(0, -0.05, 0),
        q = [T[0] + (T[0] - p[0]) * 0.12, T[1] + 0.22, T[2] + (T[2] - p[2]) * 0.12];
      pf(p, q);
      rank(p, T);
    }
    g.cyl(new Frame(T[0], T[1], T[2]), 0, -0.05, 0, 0.055, 0.055, 0.09, 7, hex(0xbfa878));
    return;
  }
  const n = Math.max(2, Math.round(L / 0.5)),
    s = Math.sin(a), k = Math.cos(a);
  let v = null;
  for (let i = 0; i <= n; i++) {
    const u = (i / n - 0.5) * L,
      o = gf(x + k * u, z - s * u).p(0, 1.85, 0);
    for (const e of [-0.33, 0.33]) {
      const f = gf(x + k * u + s * e, z - s * u + k * e),
        p = f.p(0, -0.05, 0);
      pf(p, [o[0] + (o[0] - p[0]) * 0.13, o[1] + 0.24, o[2] + (o[2] - p[2]) * 0.13]);
      rank(p, o);
    }
    if (v) pf(v, o);
    v = o;
  }
}
// Rosenbogen über dem Weg
function rosenbogen(g, f, w, r, c, st) {
  const h = 1.75,
    t = 0.5,
    n = 9,
    q = (i, z) => {
      const a = (i / n) * Math.PI;
      return f.p(-Math.cos(a) * (w / 2 + 0.1), h + Math.sin(a) * w * 0.42, z);
    },
    hz = r.is(0.5) ? WEISS : vary(r, st.wc, 0.1);
  holz(g, () => {
    for (const z of [-t / 2, t / 2]) {
      for (const e of [-1, 1]) g.box(f, e * (w / 2 + 0.1), -0.3, z, 0.075, h + 0.35, 0.075, hz);
      for (let i = 0; i < n; i++) bar(g, q(i, z), q(i + 1, z), 0.06, 0.06, hz);
    }
    for (const e of [-1, 1]) for (let y = 0.3; y < h; y += 0.32) g.box(f, e * (w / 2 + 0.1), y, 0, 0.035, 0.045, t, hz);
    for (let i = 1; i < n; i++) bar(g, q(i, -t / 2), q(i, t / 2), 0.04, 0.04, hz);
  });
  const an = (p, d, N) => {
    for (let i = 0; i < d; i++) {
      const o = [p[0] + r.r(-0.2, 0.2), p[1] + r.r(-0.2, 0.2), p[2] + r.r(-0.2, 0.2)];
      if (g.out.lo && i % 3) continue;
      g.leaf(o, r.r(0.14, 0.23) * (g.out.lo ? 1.5 : 1), [N[0] + r.r(-0.4, 0.4), N[1] + 0.3, N[2] + r.r(-0.4, 0.4)], vary(r, hex(0x4a7a30), 0.26));
    }
    for (let i = 0; i < d * 0.42; i++) {
      const o = [p[0] + N[0] * 0.13 + r.r(-0.2, 0.2), p[1] + N[1] * 0.13 + r.r(-0.18, 0.18), p[2] + N[2] * 0.13 + r.r(-0.24, 0.24)],
        k = vary(r, c, 0.12);
      g.out.lo ? kugel(g, o, 0.056, 0.05, 0.056, k, K.cloth) : kiesel(g, o, 0.056, 0.048, 0.056, k, 4, K.cloth);
      g.leaf(o, 0.13, N, k.map((v) => v * 0.86), K.cloth);
    }
  };
  for (const e of [-1, 1]) for (let y = 0.15; y < h; y += 0.23) an(f.p(e * (w / 2 + 0.13), y, 0), 10, [e * f.c, 0, -e * f.s]);
  for (let i = 0; i <= n; i++) an(q(i, 0), 12, ((a) => [-Math.cos(a) * f.c, Math.sin(a), Math.cos(a) * f.s])((i / n) * Math.PI));
}
// Beet: Erde folgt dem Boden, Rand aus Brettern, Flechtwerk, Steinen oder Buchs. Reihen quer zur langen Seite
function beet(g, gf, ctx, x0, z0, x1, z1, r, st, rand, wahl, weit = 1) {
  if (g.out.lo && rand !== 'brett') rand = 'brett';
  const w = x1 - x0,
    d = z1 - z0;
  if (w < 0.5 || d < 0.5 || !frei(ctx, gf((x0 + x1) / 2, (z0 + z1) / 2))) return;
  const nx = Math.max(1, Math.ceil(w / 0.8)),
    nz = Math.max(1, Math.ceil(d / 0.8)),
    q = (i, j) => gf(lerp(x0, x1, i / nx), lerp(z0, z1, j / nz)).p(0, 0.11, 0);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) g.quad(q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j), vary(r, ERDE, 0.12), 0, null, null, UP);
  const E = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([x, z]) => ((f) => [f.x, f.z])(gf(x, z)));
  for (let s = 0; s < 4; s++) {
    const m = bodenlinie(E[s], E[(s + 1) % 4], ctx.h),
      n = Math.max(1, Math.ceil(m.L / 0.8));
    if (rand === 'brett')
      holz(g, () => {
        for (let i = 0; i < n; i++) bar(g, m.at((i * m.L) / n, 0.09, 0), m.at(((i + 1) * m.L) / n, 0.09, 0), 0.05, 0.24, vary(r, PAL.wood[1], 0.12));
        const e = m.at(0, 0, 0);
        g.box(new Frame(e[0], e[1], e[2], gf(0, 0).r), 0, -0.2, 0, 0.1, 0.47, 0.1, vary(r, PAL.wood[0], 0.12));
      });
    else if (rand === 'stein')
      steinig(g, () => {
        for (let u = 0.12; u < m.L; u += 0.27 * Math.sqrt(weit)) {
          const e = m.at(u, 0.06, r.r(-0.02, 0.02));
          kiesel(g, e, 0.14 * Math.sqrt(weit), 0.11, 0.13, P.stoneC(r, st.lt, 0.7), weit > 1.2 ? 5 : 6);
        }
      });
    else if (rand === 'buchs') {
      // Buchs: dunkler Kern, darauf die Blättchen
      for (let i = 0; i < n; i++) bar(g, m.at((i * m.L) / n, 0.13, 0), m.at(((i + 1) * m.L) / n, 0.13, 0), 0.17, 0.26, vary(r, hex(0x2f5424), 0.1));
      for (let u = 0; u < m.L; u += 0.22 * weit) g.puff(m.at(u, 0.17, 0), 0.165, 7, hex(0x3f6d2e), 0.14 + 0.02 * weit);
    }
    else
      holz(g, () => {
        const k = Math.max(2, Math.round(m.L / (0.36 * weit)));
        for (let i = 0; i < k; i++) {
          const a = m.at((i * m.L) / k, 0, 0);
          g.box(new Frame(a[0], a[1], a[2]), 0, -0.1, 0, 0.045, 0.44, 0.045, vary(r, PAL.wood[1], 0.14));
          for (let y = 0; y < 3; y++) bar(g, m.at((i * m.L) / k, 0.08 + y * 0.09, (i + y) % 2 ? 0.03 : -0.03), m.at(((i + 1) * m.L) / k, 0.08 + y * 0.09, (i + y) % 2 ? -0.03 : 0.03), 0.03, 0.075, vary(r, PAL.wood[3], 0.2));
        }
      });
  }
  // Bepflanzung: je Reihe eine Art
  const lang = w >= d,
    L = lang ? w : d,
    B = lang ? d : w;
  for (let u = 0.32; u < L - 0.2; ) {
    const k = r.p(wahl),
      gr = { kuerbis: 0.75, tomate: 0.62, beere: 0.95 }[k] || 0.47,
      v = r.i(2),
      gw = gr * (g.out.lo ? 1.5 : weit),
      col = k === 'blume' ? r.p(FLOWERS) : k === 'kraut' ? HERBS[r.i(6)] : k === 'beere' ? r.p([hex(0xc22a35), hex(0x2f2a55)]) : undefined,
      n = Math.max(1, Math.round((B - 0.3) / gw));
    for (let i = 0; i < n; i++) {
      const b = 0.15 + ((i + 0.5) * (B - 0.3)) / n;
      const f = gf(lang ? x0 + u : x0 + b, lang ? z0 + b : z0 + u, r.r(-0.3, 0.3)).sub(0, 0.1, 0);
      PF[k](g, weit > 1.02 ? sfr(f, 0.45 + weit * 0.55) : f, r, v, col);
    }
    u += gr * weit;
  }
}
export function bauerngarten(it, ctx) {
  const g = start(it, ctx),
    r = rng(it.seed, 5),
    st = stil(it),
    gf = am(it, ctx),
    w = it.w,
    d = it.d,
    ga = gartenplan(it),
    rand = rng(it.seed, 8).p(['brett', 'buchs', 'stein', 'flecht', 'buchs']),
    rc = r.p(ROSE),
    art = it.za || rng(it.seed, 9).p(['latten', 'latten', 'flecht', 'kreuz']),
    zc = rng(it.seed, 10).p([WEISS, st.wc, PAL.wood[1], mixc(st.pt, WEISS, 0.35)]);
  // Zaun, vorn der Rosenbogen im Durchgang
  const eck = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]].map(([x, z]) => ((f) => [f.x, f.z])(gf(x, z)));
  zaun(g, [eck[1], eck[2], eck[3], eck[0]], ctx, r, { art, h: 0.95, zu: false, c: zc });
  for (const e of [-1, 1]) {
    const a = gf(e * w / 2, d / 2),
      b = gf(e * 0.68 + ga.tx, d / 2),
      l = [[a.x, a.z], [b.x, b.z]];
    zaun(g, e < 0 ? l : l.reverse(), ctx, r, { art, h: 0.95, zu: false, c: zc });
  }
  const bo = gf(ga.tx, d / 2);
  if (frei(ctx, bo)) rosenbogen(g, bo, 1.15, r, rc, st);
  const gem = ['kohl', 'salat', 'lauch', 'moehre', 'tomate', 'kohl', 'kraut'],
    blu = ['blume', 'blume', 'kraut', 'blume'];
  // in sehr großen Gärten stehen die Pflanzen weiter und sind etwas größer
  const A = ga.beete.reduce((a, [x0, z0, x1, z1]) => a + (x1 - x0) * (z1 - z0), 0),
    weit = clamp(Math.sqrt(A / 34), 1, 1.5);
  ga.beete.forEach(([x0, z0, x1, z1, k], i) => beet(g, gf, ctx, x0, z0, x1, z1, r, st, rand, k === 'b' ? blu : k === 'g' ? gem : k === 'k' ? ['kuerbis', 'kuerbis', 'tomate'] : k === 'o' ? ['beere'] : [...gem, ...blu], weit));
  // Mitte: Rondell mit Rose, Sonnenuhr, Brunnen oder Vogelscheuche
  if (ga.mitte) {
    const f = gf(...ga.mitte),
      R = ga.mr,
      k = rng(it.seed, 11).i(4);
    if (frei(ctx, f)) {
      if (k === 1 && R > 0.75) {
        DECO.well(g, sfr(f, 0.8), r);
        g.out.obst.push([f.x, f.z, 1]);
      } else {
        g.cyl(f, 0, -0.1, 0, R, R, 0.21, 14, ERDE);
        for (let i = 0; i < R * 34; i++) {
          const a = (i / (R * 34)) * TAU;
          if (rand === 'stein') steinig(g, () => i % 2 || kiesel(g, f.p(Math.sin(a) * R, 0.06, Math.cos(a) * R), 0.12, 0.11, 0.12, P.stoneC(r, st.lt, 0.7)));
          else g.puff(f.p(Math.sin(a) * R, 0.16, Math.cos(a) * R), 0.14, 6, hex(0x3f6d2e), 0.13);
        }
        for (let i = 0; i < 5 + R * 4; i++) {
          const a = i * 2.4,
            e = R * 0.78 * Math.sqrt((i + 1) / (6 + R * 4));
          PF[k === 2 ? 'kraut' : 'blume'](g, f.sub(Math.sin(a) * e, 0.1, Math.cos(a) * e), r, 1);
        }
        if (k === 0) {
          // Hochstammrose
          g.tube(f.p(0, 0, 0), f.p(0.03, 1.1, 0), 0.035, hex(0x5a4632), 5);
          g.puff(f.p(0.03, 1.35, 0), 0.4, 60, hex(0x4a7a30), 0.18);
          for (let i = 0; i < 26; i++) {
            const a = i * 2.4, y = 1 - (i / 26) * 1.7, q = Math.sqrt(Math.max(0, 1 - y * y));
            kiesel(g, f.p(0.03 + Math.sin(a) * q * 0.4, 1.35 + y * 0.36, Math.cos(a) * q * 0.4), 0.06, 0.052, 0.06, vary(r, rc, 0.12), 5, K.cloth);
          }
        } else if (k === 3) DECO.scare(g, f.sub(0, 0.1, 0), r);
        else
          steinig(g, () => {
            // Sonnenuhr
            g.cyl(f, 0, 0.05, 0, 0.17, 0.13, 0.85, 9, P.stoneC(r, st.lt, 0.4));
            g.cyl(f, 0, 0.88, 0, 0.27, 0.27, 0.07, 12, P.stoneC(r, st.lt, 0.4));
            g.hex8([f.p(-0.02, 0.95, -0.16), f.p(0.02, 0.95, -0.16), f.p(0.02, 0.95, 0.14), f.p(-0.02, 0.95, 0.14), f.p(-0.02, 1.2, -0.16), f.p(0.02, 1.2, -0.16), f.p(0.02, 0.96, 0.14), f.p(-0.02, 0.96, 0.14)], hex(0xb8892e));
          });
        g.out.obst.push([f.x, f.z, R]);
      }
    }
  }
  for (const [x, z, a, L] of ga.bohnen) if (frei(ctx, gf(x, z))) {
    bohnen(g, gf, x, z, a, L, r);
    g.out.obst.push([gf(x, z).x, gf(x, z).z, Math.max(0.6, L / 2)]);
  }
  // Stockrosen und Sonnenblumen hinten am Zaun
  const hoch = rng(it.seed, 12).p(['stock', 'sonne', 'stock']);
  for (const e of [-1, 1]) for (let z = -d / 2 + 0.4; z < d / 2 - 0.5; z += r.r(0.45, 0.9)) {
    const f = gf(e * (w / 2 - 0.24), z, -e * 0.5);
    if (r.is(0.55) && frei(ctx, f)) PF[r.is(0.8) ? hoch : 'blume'](g, f, r);
  }
  for (let x = -w / 2 + 0.4; x < w / 2 - 0.3; x += r.r(0.4, 0.7)) {
    const f = gf(x, -d / 2 + 0.24, 0);
    if (frei(ctx, f) && !(ga.hinten && Math.abs(x - ga.hinten[0]) < 1)) PF[r.is(0.8) ? hoch : 'blume'](g, f, r);
  }
  dinge(g, ga.dinge, gf, ctx, r);
  for (const [k, x, z] of ga.klein) {
    const f = gf(x, z, r() * 6);
    if (!frei(ctx, f)) continue;
    if (k === 'kanne') {
      const c = vary(r, hex(0x8d979c), 0.1);
      g.cyl(f, 0, 0, 0, 0.12, 0.1, 0.24, 9, c);
      g.tube(f.p(0.1, 0.06, 0), f.p(0.3, 0.27, 0), 0.02, c, 5);
      g.cyl(f.sub(0.31, 0.28, 0), 0, -0.02, 0, 0.03, 0.055, 0.04, 7, c);
      for (let i = 0; i < 4; i++) g.tube(f.p(-0.1 - Math.sin(i * 0.78) * 0.1, 0.04 + i * 0.05, 0), f.p(-0.1 - Math.sin((i + 1) * 0.78) * 0.1, 0.09 + i * 0.05, 0), 0.012, c, 4);
    } else obstkorb(g, f, r, r.p([hex(0xd23a22), hex(0xe0782a), hex(0x86a83c), hex(0xe07a1f)]), 0.9);
  }
  for (const [x, z, a] of ga.platz) {
    const f = gf(x, z, a);
    if (frei(ctx, f)) g.out.platz.push({ k: 'stand', x: f.x, z: f.z, a: f.r, e: ((e) => [e.x, 0, e.z])(gf(ga.tx, d / 2 + 1.6)) });
  }
  g.out.top = ctx.y0 + 2.2;
  return g;
}
// Aufteilung des Gartens: Kreuzweg mit Rondell, lange Reihen oder Rahmenbeete. Auch das Bodenbild nimmt sie
export function gartenplan(it) {
  const { w, d } = it,
    r = rng(it.seed, 6),
    kl = Math.min(w, d) < 5.2,
    form = it.form ?? (kl ? r.p(['reihen', 'rahmen']) : r.p(['kreuz', 'kreuz', 'reihen', 'rahmen'])),
    e = 0.55, // Streifen am Zaun
    X = w / 2 - e,
    Z = d / 2 - e,
    P0 = { form, tx: 0, beete: [], bohnen: [], dinge: [], klein: [], platz: [], wege: [], mitte: null, mr: 0 };
  if (form === 'kreuz') {
    const g = 0.45,
      R = clamp(Math.min(w, d) * 0.12, 0.6, 1.15);
    P0.mitte = [0, 0];
    P0.mr = R;
    P0.wege = [[0, d / 2 + 0.6, 0, -Z], [-X, 0, X, 0]];
    const ty = ['b', 'g', 'g', 'b'],
      m = r.i(4),
      nx = Math.max(1, Math.round((X - g) / 3.2)),
      nz = Math.max(1, Math.round((Z - g) / 2.4));
    [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([a, b], i) => {
      const bw = (X - g - (nx - 1) * 0.5) / nx,
        bd = (Z - g - (nz - 1) * 0.5) / nz;
      for (let p = 0; p < nx; p++)
        for (let q = 0; q < nz; q++) {
          const x0 = g + p * (bw + 0.5),
            z0 = g + q * (bd + 0.5),
            innen = !p && !q ? R * 0.75 : 0, // Platz um das Rondell
            l = [x0 + innen * 0.5, z0 + innen * 0.5, x0 + bw, z0 + bd];
          if (i === m && p === nx - 1 && q === nz - 1) P0.bohnen.push([a * (x0 + bw / 2), b * (z0 + bd / 2), 0, clamp(bw - 0.5, 1, 4)]);
          else P0.beete.push([Math.min(a * l[0], a * l[2]), Math.min(b * l[1], b * l[3]), Math.max(a * l[0], a * l[2]), Math.max(b * l[1], b * l[3]), (p + q) % 2 ? 'g' : ty[(i + m) % 4]]);
        }
    });
    P0.platz.push([0.1, R + 0.65, Math.PI], [-R - 0.7, 0, Q]);
    P0.klein.push(['kanne', 0.35, R + 1.1], ['korb', -R - 1.2, 0.2]);
    if (Z > 3.4) P0.dinge.push(['bank', 0, -Z + 0.15, 0]);
  } else if (form === 'reihen') {
    // Lange Beete quer zum Eingang, Weg an der Seite oder in der Mitte
    const sp = 0.55,
      mitte = w > 5.5,
      n = Math.max(2, Math.round((2 * Z) / 1.75)),
      bd = (2 * Z - (n - 1) * sp) / n,
      t = [...Array(n)].map(() => r.p(['g', 'g', 'b', 'k', 'g', 'o'])),
      bi = r.i(n);
    P0.tx = mitte ? 0 : -X + 0.35;
    P0.wege = [[P0.tx, d / 2 + 0.6, P0.tx, -Z]];
    for (let i = 0; i < n; i++) {
      const z0 = -Z + i * (bd + sp),
        l = mitte ? [[-X, -0.5], [0.5, X]] : [[-X + 0.95, X]];
      l.forEach(([a, b], j) => {
        if (i === bi && !j && b - a > 1.4) P0.bohnen.push([(a + b) / 2, z0 + bd / 2, 0, b - a - 0.4]);
        else P0.beete.push([a, z0, b, z0 + bd, j ? r.p(['g', 'b', 'g']) : t[i]]);
      });
      if (i % 2) P0.wege.push([P0.tx, z0 - sp / 2, X, z0 - sp / 2]);
    }
    P0.platz.push([P0.tx, 0, mitte ? Q : Q]);
    P0.klein.push(['kanne', P0.tx + 0.1, Z * 0.4], ['korb', P0.tx, -Z * 0.5]);
  } else {
    // Beete am Rand, in der Mitte ein Platz mit Bank, Tisch oder Bienen
    const b = clamp(Math.min(w, d) * 0.2, 0.8, 1.5);
    P0.wege = [[0, d / 2 + 0.6, 0, 0]];
    P0.beete.push([-X, -Z, X, -Z + b, 'g'], [-X, -Z + b + 0.5, -X + b, Z, 'b'], [X - b, -Z + b + 0.5, X, Z, r.p(['g', 'k', 'o'])]);
    const iw = 2 * (X - b) - 1,
      id = 2 * Z - b - 1;
    if (iw > 3.4 && id > 2.6) {
      P0.dinge.push([r.p(['tisch', 'bienen', 'tisch']), 0, b / 2 - 0.1, 0]);
      P0.bohnen.push([-iw / 2 + 0.3, Z - 0.6, 0, 1]);
      if (iw > 5) P0.beete.push([iw / 2 - 1.4, Z - 1.7, iw / 2 + 0.2, Z - 0.1, 'b']);
    } else {
      P0.mitte = [0, b / 2];
      P0.mr = clamp(Math.min(iw, id) * 0.2, 0.42, 0.8);
      P0.bohnen.push([-X + b / 2, Z + 9, 0, 1]);
      P0.bohnen.length = 0;
      if (iw > 1.6) P0.bohnen.push([iw / 2 - 0.35, Z - 0.6, 0, 1]);
    }
    P0.platz.push([-iw * 0.3, 0.4, -Q]);
    P0.klein.push(['kanne', -0.6, Z - 0.5], ['korb', iw * 0.3, -Z + b + 0.45]);
  }
  return P0;
}
// ---------- Obstwiese ----------
const OBST = { apfel: hex(0xb9382a), birne: hex(0xd9b23f) };
export function obstwiese(it, ctx) {
  const g = start(it, ctx),
    r = rng(it.seed, 5),
    st = stil(it),
    gf = am(it, ctx);
  g.fm = st.fm;
  // Leitern an den Bäumen, Körbe und Kisten darunter
  for (const [x, z, s, k] of it.b) {
    const q = rng(it.seed, 20, (x * 10) | 0, (z * 10) | 0),
      c = OBST[k] || OBST.apfel;
    if (q.is(it.fleiss ?? 0.4)) {
      const a = q() * TAU,
        u = gf(x + Math.sin(a) * 1.25, z + Math.cos(a) * 1.25),
        o = gf(x + Math.sin(a) * 0.38, z + Math.cos(a) * 0.38);
      if (frei(ctx, u)) {
        sprossen(g, u.p(0, -0.05, 0), [o.x, u.y + 2.5 * s, o.z], q, 0.5);
        g.out.obst.push([u.x, u.z, 0.35]);
        const e = gf(x + Math.sin(a + 0.6) * 1.35, z + Math.cos(a + 0.6) * 1.35, q() * 6);
        if (frei(ctx, e)) {
          obstkorb(g, e, q, c);
          g.out.obst.push([e.x, e.z, 0.3]);
          if (q.is(0.5)) obstkorb(g, e.sub(0.5, 0, 0.2), q, q.is(0.5) ? c : null);
        }
        const p = gf(x + Math.sin(a - 0.55) * 1.45, z + Math.cos(a - 0.55) * 1.45);
        if (frei(ctx, p)) g.out.platz.push({ k: 'stand', x: p.x, z: p.z, a: p.r + a + Math.PI, e: ((e) => [e.x, 0, e.z])(gf(x + Math.sin(a) * 3, z + Math.cos(a) * 3)) });
      }
    } else if (q.is(0.4)) {
      const e = gf(x + q.r(-1, 1), z + q.r(0.7, 1.2), q() * 6);
      if (frei(ctx, e)) {
        q.is(0.5) ? mini.crate(g, e, q) : obstkorb(g, e, q, c);
        g.out.obst.push([e.x, e.z, 0.4]);
      }
    }
    // Fallobst im Gras
    for (let i = 0; i < 7; i++) {
      const a = q() * TAU,
        R = q.r(0.4, 1.5),
        e = gf(x + Math.sin(a) * R, z + Math.cos(a) * R);
      kugel(g, e.p(0, 0.05, 0), 0.055, 0.05, 0.055, vary(q, c, 0.2));
    }
    // Baumscheibe mit Pfahl bei jungen Bäumen
    if (s < 1.1) holz(g, () => g.box(gf(x + 0.22, z), 0, -0.2, 0, 0.07, 1.5, 0.07, vary(q, PAL.wood[1], 0.14)));
  }
  if (it.haus) bienenhaus(g, it, gf, ctx, r, st);
  dinge(g, it.dinge, gf, ctx, r);
  if (it.zaun) {
    const e = it.zaun.map(([x, z]) => ((f) => [f.x, f.z])(gf(x, z)));
    if (it.zaunart === 'hecke') {
      for (let s = 0; s < e.length; s++) {
        const m = bodenlinie(e[s], e[(s + 1) % e.length], ctx.h);
        for (let u = 0; u < m.L; u += 0.42) {
          if (s === 0 && Math.abs(u - m.L / 2) < 1.3) continue;
          const p = m.at(u, 0.42, 0);
          if (!ctx.open(p[0], p[2]) || p[1] < 0.1) continue;
          g.puff(p, 0.46, 19, hex(0x4f7a34), 0.27);
          if (r.is(0.3)) for (let i = 0; i < 4; i++) g.leaf([p[0] + r.r(-0.3, 0.3), p[1] + 0.32 + r() * 0.12, p[2] + r.r(-0.3, 0.3)], 0.13, UP, WEISS, K.cloth);
          g.out.obst.push([p[0], p[2], 0.45]);
        }
      }
    } else zaun(g, e, ctx, r, { art: it.zaunart, h: 1, tor: it.tor, c: st.wc });
  }
  g.out.top = ctx.y0 + 3;
  return g;
}
// Bienenhaus: bunte Fluglöcher unter einem Dach, auf Pfosten
function bienenhaus(g, it, gf, ctx, r, st) {
  const [x, z, a, L] = it.haus,
    f0 = gf(x, z, a),
    T = 1.3,
    E = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => f0.p((i * L) / 2, 0, (j * T) / 2)),
    hs = E.map((p) => ctx.h(p[0], p[2]));
  if (!frei(ctx, f0) || Math.min(...hs) < 0.1) return;
  const f = new Frame(f0.x, Math.max(...hs) + 0.45, f0.z, f0.r),
    n = Math.max(3, Math.round(L / 0.62)),
    farb = [hex(0x3f6f93), hex(0xd9a233), hex(0xa8443a), hex(0x5f8a5a), hex(0xe6dcc4), hex(0xc97c3c)],
    H = 1.75,
    S = rectSides(f, L / 2, T / 2, 0);
  for (const p of E) g.out.obst.push([p[0], p[2], 0.6]);
  for (let u = -L / 2; u <= L / 2; u += 0.6) g.out.obst.push([...((p) => [p[0], p[2]])(f.p(u, 0, 0)), 0.75]);
  holz(g, () => {
    E.forEach((p, i) => g.box(new Frame(p[0], hs[i], p[2], f.r), 0, -0.35, 0, 0.16, f.y - hs[i] + 0.35 + H, 0.16, vary(r, st.tc, 0.12)));
    g.box(f, 0, -0.12, 0, L + 0.1, 0.13, T + 0.1, vary(r, st.tc, 0.1));
    g.box(f, 0, H - 0.05, T / 2, L, 0.14, 0.14, vary(r, st.tc, 0.1));
  });
  for (const i of [1, 2, 3]) P.boards(g, S[i], S[i].L, 0, H, [], st.wc, r);
  g.box(f, 0, 0, -0.35, L - 0.1, H, 0.1, DARK);
  holz(g, () => {
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n - 0.5) * L,
          b = L / n - 0.05,
          y = 0.08 + j * 0.84,
          c = vary(r, farb[(i * 2 + j * 3 + it.seed) % 6], 0.08);
        g.box(f, u, y, T / 2 - 0.36, b, 0.72, 0.6, c);
        g.box(f, u, y + 0.05, T / 2 - 0.02, b * 0.55, 0.075, 0.03, DARK);
        g.box(f, u, y, T / 2 + 0.03, b * 0.75, 0.035, 0.14, vary(r, WEISS, 0.08));
        g.box(f, u, y + 0.34, T / 2 - 0.05, b * 0.36, 0.2, 0.03, vary(r, WEISS, 0.06));
        for (let k = 0; k < 3; k++) g.sphere(f.p(u + r.r(-0.22, 0.22), y + 0.12 + r() * 0.25, T / 2 + 0.05 + r() * 0.25), 0.018, 0.014, 0.022, hex(0xc98a1e), 0, 4, 3);
      }
    g.box(f, 0, 0.82, T / 2 - 0.3, L, 0.06, 0.7, vary(r, st.tc, 0.1));
  });
  roof(g, f, { L, D: T / 2, y: H + 0.08, p: 0.85, ov: 0.42, ox: 0.3, kind: st.rk, col: st.rc, mat: 'holz', pc: st.wc, tc: st.tc, seed: r.i(1e6), winr: 0, gable: st.rk === 'stroh' ? 0 : 3 });
}
