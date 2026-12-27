// Bausteine für die Gebäude draußen: Grundstück auf der Wiese, Hauskörper, Blockwände, Blumen, Hund, Fische, Zuber
import { G, Frame, wallMap, rectSides, boxMap, roundMap, K, M } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp } from './util.js';
import * as P from './parts.js';
import { mini } from './props.js';
import { WL } from './shade.js';
import { style, toPath, swing } from './build2.js';
import { bar, klotz, hausplatz, plaetze } from './werk-teile.js';
import { wand, hofdach, kiesel } from './hof-teile.js';
import { treppe } from './kapelle-teile.js';
export const { PAL, IRON, GOLD, DARK, LEAF, FLOWERS } = P;
export const OBEN = [0, 1, 0],
  WEISS = hex(0xefe9dc),
  STROH = hex(0xcfa558),
  WASSER = hex(0x4c8f97),
  RINDE = [hex(0x8a6a4a), hex(0x755639), hex(0x98785a), hex(0x6b4f37)],
  STIRN = hex(0xd0ab74),
  GLUT = hex(0xff7a22);
// Boden rund um die Häuser, gemalt nach dem Bau: Kennung => [{p: Ecken, c: Farbe}]
export const BODEN = new Map();
export const bodenMalen = (it, { c1, poly, line }) => {
  for (const b of BODEN.get(it.id) || []) b.w ? line(c1, b.p, b.w, b.c) : poly(c1, b.p, b.c);
};
// Gemeinsamer Anfang: nichts steht auf einem Sockel, jedes Teil holt sich seine Höhe von der Wiese
export function grund(it, ctx, nr, roofs, seite = 0) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, nr, ...a),
    st = style(it, R, { roofs, stone: 0.5 }),
    near = toPath(it, ctx),
    s = near ? near.s : seite,
    w = s % 2 ? it.d : it.w,
    d = s % 2 ? it.w : it.d,
    F0 = new Frame(it.x, 0, it.z, (it.rot || 0) + (s * Math.PI) / 2),
    lo = (g.out.lo = !!ctx.lo),
    boden = [];
  st.ms = R(120).p([0, 0, 1, 2]);
  st.bc = R(121).p(PAL.brick);
  g.out.obst = [];
  if (it.id !== undefined) {
    if (BODEN.size > 4000) BODEN.clear();
    BODEN.set(it.id, boden);
  }
  const H = (x, z) => ((p) => ctx.h(p[0], p[2]))(F0.p(x, 0, z)),
    // Rahmen auf der Wiese
    on = (x, z, rot = 0) => ((p) => new Frame(p[0], Math.max(ctx.h(p[0], p[2]), WL + 0.06), p[2], F0.r + rot))(F0.p(x, 0, z)),
    // Bodenhöhen unter einem Rechteck
    spanne = (x, z, a, b, rot = 0) => {
      const f = F0.sub(x, 0, z, rot);
      let l = 1e9,
        h = -1e9;
      for (let i = 0; i <= 4; i++)
        for (let j = 0; j <= 4; j++) {
          const p = f.p((i / 4 - 0.5) * a, 0, (j / 4 - 0.5) * b),
            y = ctx.h(p[0], p[2]);
          l = Math.min(l, y);
          h = Math.max(h, y);
        }
      return [l, h];
    },
    // Fläche ohne Gras. rot: Weg, sonst nackte Erde
    kahl = (x, z, a, b, c = 'rgb(0,150,0)', rot = 0) => {
      const f = F0.sub(x, 0, z, rot);
      boden.push({ c, p: [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => ((p) => ({ x: p[0], z: p[2] }))(f.p((i * a) / 2, 0, (j * b) / 2))) });
    },
    pfad = (l, br, c = 'rgb(90,90,0)') => boden.push({ w: br, c, p: l.map(([x, z]) => ((p) => ({ x: p[0], z: p[2] }))(F0.p(x, 0, z))) }),
    // Haus auf eigenem Fundament. tief: Anteil des Hangs, den es sich eingräbt
    haus = (x, z, a, b, { rot = 0, tief = 0, ueber = 0.16, stein = true, col = st.sc } = {}) => {
      const [l, h] = spanne(x, z, a, b, rot),
        y = Math.max(lerp(h, l, tief), WL + 0.35) + ueber,
        f = ((p) => new Frame(p[0], y, p[2], F0.r + rot))(F0.p(x, 0, z)),
        S = rectSides(f, a / 2, b / 2, 0);
      if (stein) {
        for (const m of S) if (lo) g.hx(m, -0.06, m.L + 0.06, l - y - 0.4, 0.02, -0.2, 0.08, col);
        else P.stone(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.08) }, m.L, l - y - 0.4, 0.04, [], col, R(70, Math.round(x * 3)), { t: 0.3, row: 0.32, len: 0.7 });
        g.quad(f.p(-a / 2, 0.02, b / 2), f.p(a / 2, 0.02, b / 2), f.p(a / 2, 0.02, -b / 2), f.p(-a / 2, 0.02, -b / 2), col.map((v) => v * 0.55), 0, null, 0.3, OBEN);
      }
      kahl(x, z, a + 0.3, b + 0.3, undefined, rot);
      f.fall = y - l;
      return f;
    };
  const pl = plaetze(w, d);
  g.out.door = F0.p(0, 0, d / 2 + 0.7);
  return {
    g, R, st, near, s, w, d, F0, lo, H, on, haus, kahl, pfad, spanne, pl,
    tuer(m, u, r, o = {}) {
      P.door(g, m, u, r, { paint: st.pt, frame: st.tc, stoneC: st.lt, h: 1.95, ...o });
      if (!lo && !o.v) treppe(g, ctx, m, u, (o.w || 1.05) + 0.2, 0, 0.3 + (o.vor || 0), m.at(u, 0, 0)[1], st.lt, r);
      const p = m.at(u, 0, 0.8 + (o.vor || 0));
      g.out.door = [p[0], ctx.h(p[0], p[2]), p[2]];
    },
    // Gerüst und Leute nur an diesem Haus
    platz: (f, a, b) => hausplatz(it, f, a, b),
    // freie Stelle suchen und dort auf die Wiese stellen
    stell(r, a, b, fn, B) {
      const p = pl.such(r, a, b, B);
      if (!p || H(...p) < WL + 0.1) return false;
      const f = on(p[0], p[1], r.r(-0.25, 0.25));
      fn(f, r);
      g.out.obst.push([f.x, f.z, Math.max(a, b)]);
      return true;
    },
  };
}
// Vier Wände, je Seite eigene Öffnungen. mat wie in hof-teile.js: stein, putz, fach, holz, dazu block
export function waende(g, f, a, b, h, st, R, { mat = 'putz', ops = [[], [], [], []], frei = [[], [], [], []], fen = 0.7, sp = 1.9, laden = null, box = 0, nur = [1, 1, 1, 1], nr = 0, gr = [0.62, 0.72], sill = 0.95, hit = null } = {}) {
  const S = rectSides(f, a / 2, b / 2, 0);
  S.forEach((m, s) => {
    if (!nur[s]) return;
    const leer = (u) => !frei[s].some(([x, w]) => Math.abs(x - u) < w / 2 + 0.55) && !(hit && hit(...m.at(u, 1.3, 0.7))),
      r = R(71, nr, s);
    if (mat === 'block') blockwand(g, m, h, st, r, { ops: ops[s], fen, sp, leer, laden, box, gr, sill });
    else wand(g, m, h, st, r, { mat, ops: ops[s], fen, sp, frei: leer, laden, box, gr, sill });
  });
  return S;
}
// Wand aus liegenden Stämmen, an den Ecken verkämmt
export function blockwand(g, m, h, st, r, { ops = [], fen = 0, sp = 1.9, leer = () => true, laden = null, box = 0, gr = [0.62, 0.72], sill = 0.95, dick = 0.13 } = {}) {
  const L = m.L,
    n = Math.max(3, Math.round(h / (dick * 1.9))),
    v1 = h / n,
    lo = g.out.lo,
    c = st.blk || mixc(st.tc, RINDE[2], 0.45),
    F = [];
  for (let i = 0, k = Math.max(1, Math.round(L / sp)); i < k; i++) {
    const u = ((i + 0.5) * L) / k;
    if (r.is(fen) && leer(u) && u > 0.6 && u < L - 0.6 && ops.every((o) => Math.abs(o.u - u) > (o.w + gr[0]) / 2 + 0.3)) F.push({ u, v: sill, w: gr[0], h: gr[1] });
  }
  if (lo) {
    g.hx(m, 0, L, 0, h, -0.2, 0.05, c);
    return;
  }
  const q = g.qk;
  g.hx(m, 0.05, L - 0.05, 0, h, -0.2, 0.0, c.map((x) => x * 0.35));
  g.qk = M.wood;
  const vers = r.is(0.5) ? 0 : 0.5;
  for (let i = 0; i < n; i++) {
    const y = (i + 0.5) * v1,
      ue = i % 2 ? 0.28 + r() * 0.05 : 0.16;
    let l = [[-ue, L + ue]];
    for (const o of ops)
      if (y > o.v && y < o.v + o.h) l = l.flatMap(([a, b]) => (o.u + o.w / 2 <= a || o.u - o.w / 2 >= b ? [[a, b]] : [[a, o.u - o.w / 2], [o.u + o.w / 2, b]].filter((e) => e[1] - e[0] > 0.05)));
    for (const [a, b] of l) rundholz(g, m, a, b, y, vers * 0, v1 * 0.54, vary(r, c, 0.14), r, a < 0, b > L);
  }
  g.qk = q;
  for (const o of F) P.win(g, { ...m, at: (u, v, e) => m.at(u, v, e > 0 ? e + 0.05 : e) }, o.u, o.v, o.w * r.r(0.95, 1.1), o.h * r.r(0.95, 1.1), r, { frame: st.tc, sh: 0, paint: laden, box: r.is(box) });
}
// Halber Stamm vor der Wand, vorn vier Flächen, an freien Enden mit Hirnholz
export function rundholz(g, m, u0, u1, v, o, R, c, r, e0 = false, e1 = false) {
  const N = 4,
    w = r() * 0.98,
    q = (u, i) => ((a) => m.at(u, v + Math.sin(a) * R, o + Math.cos(a) * R))(-Math.PI / 2 + (i / N) * Math.PI),
    cc = m.at((u0 + u1) / 2, v, o - 0.3);
  for (let i = 0; i < N; i++) g.quad(q(u0, i), q(u1, i), q(u1, i + 1), q(u0, i + 1), c, 0, cc, w);
  for (const [f, u, s] of [[e0, u0, -1], [e1, u1, 1]]) {
    if (!f) continue;
    const z = (i, k = 1) => ((a) => m.at(u + s * 0.005, v + Math.sin(a) * R * k, o + Math.cos(a) * R * k))((i / 6) * TAU),
      h = vary(r, mixc(STIRN, c, 0.35), 0.1);
    g.quad(z(0), z(1), z(2), z(3), h, 0, cc, w);
    g.quad(z(3), z(4), z(5), z(0), h, 0, cc, w);
    // Rückseite des überstehenden Endes
    g.quad(q(u, 0), m.at(u, v, o - R), m.at(u - s * 0.4, v, o - R), q(u - s * 0.4, 0), c, 0, null, w);
    g.quad(q(u, N), m.at(u, v, o - R), m.at(u - s * 0.4, v, o - R), q(u - s * 0.4, N), c, 0, null, w);
  }
}
// Giebeldach mit den üblichen Werten des Hauses
export const dach = (g, f, a, b, y, st, R, o = {}) =>
  hofdach(g, f, { L: a, D: b / 2, y, p: 1.05, ov: 0.42, ox: 0.38, kind: st.rk, col: st.rc, mat: 'putz', pc: st.pc, tc: st.tc, seed: R(72, o.nr || 0).i(1e6), style: st.bs, winr: 0, sag: 0.05, ...o });
// Laterne an einem Pfosten auf der Wiese
export function laternenpfahl(g, f, r, c, h = 1.9) {
  klotz(g, f, 0, -0.15, 0, 0.1, h + 0.15, 0.1, vary(r, c, 0.1));
  P.lantern(g, { at: (u, v, o) => f.p(u, v, o + 0.05) }, 0, h - 0.45, r);
}
// Blumen auf einer Fläche: Stängel und Blüte, in Tupfen gleicher Farbe
export const WIESE = [hex(0xd84a3a), hex(0xf2c53a), hex(0xf4efe2), hex(0x7a5cc8), hex(0x4f78d0), hex(0xe58bb0), hex(0xf09a3c)];
export function blumen(g, A, r, n, frei, { cs = WIESE, h = [0.32, 0.62] } = {}) {
  const { w, d, F0, H, lo } = A;
  if (lo) return;
  let c = cs[0],
    x = 0,
    z = 0;
  for (let i = 0; i < n; i++) {
    if (i % 9 === 0) {
      for (let t = 0; t < 12; t++) {
        x = r.r(-w / 2 + 0.3, w / 2 - 0.3);
        z = r.r(-d / 2 + 0.3, d / 2 - 0.3);
        if (frei(x, z)) break;
      }
      c = r.p(cs);
    }
    const a = x + r.r(-0.75, 0.75),
      b = z + r.r(-0.75, 0.75),
      l = r.r(...h);
    if (Math.abs(a) > w / 2 || Math.abs(b) > d / 2 || !frei(a, b)) continue;
    const y = H(a, b);
    if (y < WL + 0.1) continue;
    const p = F0.p(a, y, b),
      k = r.r(-0.06, 0.06),
      s = 0.012;
    g.quad([p[0] - s, p[1] - 0.05, p[2]], [p[0] + s, p[1] - 0.05, p[2]], [p[0] + s + k, p[1] + l, p[2] + k], [p[0] - s + k, p[1] + l, p[2] + k], hex(0x5f8a38), K.leaf, null, null, OBEN);
    g.leaf([p[0] + k, p[1] + l, p[2] + k], r.r(0.13, 0.22), OBEN, vary(r, c, 0.14), K.cloth);
    if (i % 2) g.leaf([p[0], p[1] + l * 0.4, p[2]], 0.2, OBEN, vary(r, LEAF, 0.2));
  }
}
// Geflochtener Bienenkorb. s = Größe
export function bienenkorb(g, f, s, r, zier = r.i(3)) {
  const c = vary(r, STROH, 0.1),
    n = 6,
    N = s > 0.7 ? 12 : 8,
    rad = (t) => 0.33 * s * Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.2) * 0.97));
  for (let i = 0; i < n; i++) {
    const v = i / n,
      e = (i + 1) / n,
      a = rad(v) + 0.012 * s;
    g.cyl(f, 0, v * 0.6 * s, 0, a, rad(e) + 0.03 * s, 0.1 * s, N, vary(r, i % 2 ? c : c.map((x) => x * 0.86), 0.08), 0, i === n - 1);
  }
  g.box(f, 0, 0.03 * s, 0.31 * s, 0.13 * s, 0.09 * s, 0.07 * s, DARK);
  if (zier === 1) g.cyl(f, 0, 0.58 * s, 0, 0.09 * s, 0.03 * s, 0.12 * s, 6, c);
  for (let i = 0; i < 2; i++) g.sphere(f.p(r.r(-0.1, 0.1) * s, 0.12 * s, 0.38 * s), 0.018, 0.015, 0.024, hex(0xc98a1e), 0, 4, 3);
}
// Hängende Glocke für Kühe, schwingt im Wind
export function kuhglocke(g, p, s, r) {
  const i = g.P.length / 3,
    f = new Frame(p[0], p[1], p[2], r.r(-0.4, 0.4)),
    c = vary(r, r.p([GOLD, hex(0xa8763a), hex(0x7d6a52)]), 0.1);
  g.box(f, 0, -0.16 * s, 0, 0.13 * s, 0.17 * s, 0.03 * s, r.p([hex(0x8e2f2a), hex(0x5a3a22), hex(0x35557a)]));
  const m = boxMap(f);
  g.hq(m, -0.13 * s, 0.13 * s, -0.08 * s, 0.08 * s, -0.42 * s, -0.15 * s, -0.08 * s, 0.08 * s, c);
  g.sphere(f.p(0, -0.43 * s, 0), 0.04 * s, 0.045 * s, 0.04 * s, IRON, 0, 5, 3);
  swing(g, i, p, 0.6 * s, 0.7);
}
// Fisch am Haken, flach aus wenigen Flächen. a: Drehung
export function haengfisch(g, p, s, r, c) {
  const f = new Frame(p[0], p[1], p[2], r() * TAU),
    k = vary(r, c, 0.16),
    q = (x, y, z = 0) => f.p(x * s, -y * s, z * s),
    w = r() * 0.98;
  for (const z of [-1, 1]) {
    g.quad(q(0, 0.03), q(0.075, 0.13), q(0.06, 0.3), q(0, 0.2, 0.05 * z), k, 0, null, w);
    g.quad(q(0, 0.03), q(0, 0.2, 0.05 * z), q(-0.055, 0.3), q(-0.07, 0.13), k.map((v) => v * 0.9), 0, null, w);
    g.quad(q(0, 0.2, 0.05 * z), q(0.06, 0.3), q(0, 0.45), q(-0.055, 0.3), k.map((v) => v * 1.06), 0, null, w);
  }
  g.quad(q(0, 0.42), q(0.075, 0.54), q(0, 0.49), q(-0.075, 0.54), k.map((v) => v * 0.75), 0, null, w);
}
// Stange voller Fische zwischen zwei Punkten
export function fischreihe(g, a, b, r, c, { s = 1, dicht = 0.17 } = {}) {
  const l = hyp(b[0] - a[0], b[2] - a[2]),
    n = Math.max(1, Math.floor(l / dicht));
  g.tube(a, b, 0.02, vary(r, PAL.wood[0], 0.12), 4);
  for (let i = 0; i < n; i++) {
    if (r.is(0.08)) continue;
    const t = (i + 0.5) / n;
    haengfisch(g, [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], s * r.r(0.85, 1.15), r, c);
  }
}
// Holzstoß zwischen zwei Pfosten, vorn und hinten Hirnholz. Längs x
export function holzstoss(g, f, L, H, r, { dachl = false, tief = 0.42 } = {}) {
  const lo = g.out.lo,
    m = wallMap(f, -L / 2, tief / 2, L / 2, tief / 2, 0),
    m2 = wallMap(f, L / 2, -tief / 2, -L / 2, -tief / 2, 0);
  g.box(f, 0, 0.06, 0, L - 0.05, H - 0.1, tief - 0.1, RINDE[1].map((v) => v * 0.5));
  for (const e of [-1, 1]) klotz(g, f, (e * L) / 2, -0.15, 0, 0.09, H + 0.35, tief + 0.04, vary(r, RINDE[1], 0.12));
  if (lo) return;
  const D = 0.2,
    n = Math.max(2, Math.floor(L / D)),
    k = Math.max(2, Math.round(H / 0.175)),
    q = g.qk;
  g.qk = 0;
  for (const e of [m, m2])
    for (let j = 0; j < k; j++)
      for (let i = 0; i < n - (j % 2); i++) {
        const u = ((i + 0.5 + (j % 2) / 2) * L) / n,
          v = 0.15 + j * 0.175,
          R = D * r.r(0.4, 0.52),
          o = 0.01 + r() * 0.05,
          a0 = r() * 2,
          p = (t, s = 1) => e.at(u + Math.cos(a0 + t) * R * s, v + Math.sin(a0 + t) * R * s, o),
          c = vary(r, r.is(0.2) ? mixc(STIRN, RINDE[0], 0.5) : STIRN, 0.15);
        // rund oder als Scheit gespalten
        if (r.is(0.45)) g.quad(p(0), p(1.5), p(3), p(4.6), c, 0, null, 0.3);
        else {
          g.quad(p(0), p(1.05), p(2.1), p(3.14), c, 0, null, 0.3);
          g.quad(p(3.14), p(4.2), p(5.24), p(0), c, 0, null, 0.3);
        }
      }
  for (let i = 0; i < n; i++) g.tube(f.p(-L / 2 + ((i + 0.5) * L) / n, H, -tief / 2), f.p(-L / 2 + ((i + 0.5) * L) / n, H, tief / 2), D * 0.46, vary(r, r.p(RINDE), 0.14), 5);
  g.qk = q;
  if (dachl) for (const e of [-1, 1]) g.hex8([[-0.2, 0.3, 0], [L + 0.2, 0.3, 0], [L + 0.2, 0.08, e], [-0.2, 0.08, e], [-0.2, 0.36, 0], [L + 0.2, 0.36, 0], [L + 0.2, 0.14, e], [-0.2, 0.14, e]].map(([x, y, z]) => f.p(x - L / 2, H + y, z * (tief / 2 + 0.25))), vary(r, PAL.schindel[r.i(5)], 0.12));
}
// Hund, liegt oder sitzt vor seiner Hütte. Der Schwanz wedelt, der Kopf schaut sich um
export const FELLE = [hex(0x8a5a34), hex(0x3a2c24), hex(0xc9a36a), hex(0x6e5a48), hex(0xd8c9b0)];
export function hund(g, ctx, f, r, sitzt = r.is(0.6)) {
  const c = r.p(FELLE),
    c2 = r.is(0.5) ? hex(0xe9dcc4) : c.map((v) => v * 0.8),
    kopf = (w, e) => {
      w.sphere(e.p(0, 0.03, 0.05), 0.1, 0.1, 0.12, c, 0, 8, 6);
      w.sphere(e.p(0, -0.01, 0.17), 0.05, 0.048, 0.09, c2, 0, 6, 5);
      w.sphere(e.p(0, 0.01, 0.255), 0.022, 0.02, 0.02, DARK, 0, 5, 3);
      for (const s of [-1, 1]) {
        w.sphere(e.p(s * 0.095, 0.02, 0.02), 0.025, 0.085, 0.05, c.map((v) => v * 0.7), 0, 5, 4);
        w.sphere(e.p(s * 0.045, 0.06, 0.145), 0.014, 0.016, 0.012, DARK, 0, 4, 3);
      }
    },
    schwanz = (w, e) => {
      let p = e.p(0, 0, 0);
      for (let i = 1; i <= 4; i++) {
        const q = e.p(0, 0.05 * i + 0.012 * i * i, -0.075 * i + 0.008 * i * i);
        w.tube(p, q, 0.034 - i * 0.004, i === 4 ? c2 : c, 5);
        p = q;
      }
    },
    teil = (bau, p, f1) => {
      if (ctx.pic || g.out.lo) return bau(g, f.sub(...p));
      const w = new G((r() * 1e6) | 0);
      bau(w, new Frame());
      const o = w.geometry();
      o.userData.tief = -99;
      g.out.anim.push({ k: 'teil', g: o, p: f.p(...p), r: f.r, f: f1 });
    },
    ph = r() * 20;
  if (sitzt) {
    g.sphere(f.p(0, 0.2, -0.1), 0.15, 0.17, 0.19, c, 0, 9, 6);
    g.sphere(f.p(0, 0.34, 0.03), 0.125, 0.2, 0.13, c, 0, 9, 6);
    g.sphere(f.p(0, 0.34, 0.09), 0.09, 0.15, 0.09, c2, 0, 7, 5);
    for (const s of [-1, 1]) {
      g.tube(f.p(s * 0.075, 0.3, 0.1), f.p(s * 0.075, 0.02, 0.15), 0.036, c, 6);
      g.sphere(f.p(s * 0.075, 0.025, 0.18), 0.04, 0.03, 0.06, c2, 0, 5, 4);
      g.sphere(f.p(s * 0.13, 0.12, -0.05), 0.06, 0.1, 0.13, c, 0, 6, 5);
      g.sphere(f.p(s * 0.14, 0.025, 0.06), 0.04, 0.03, 0.08, c2, 0, 5, 4);
    }
  } else {
    g.sphere(f.p(0, 0.13, -0.08), 0.145, 0.13, 0.32, c, 0, 10, 6);
    for (const s of [-1, 1]) {
      g.tube(f.p(s * 0.1, 0.07, 0.12), f.p(s * 0.1, 0.035, 0.38), 0.036, c, 6);
      g.sphere(f.p(s * 0.15, 0.09, -0.25), 0.06, 0.09, 0.13, c, 0, 6, 5);
    }
  }
  const hals = sitzt ? [0, 0.55, 0.06] : [0, 0.27, 0.22];
  g.tube(f.p(0, hals[1] - 0.14, hals[2] - 0.04), f.p(0, hals[1] + 0.02, hals[2] + 0.02), 0.075, r.p([hex(0x8e2f2a), hex(0x35557a), hex(0xb9822f)]), 7);
  teil(kopf, hals, (me, t) => {
    me.rotation.y = f.r + 0.55 * Math.sin(t * 0.37 + ph) * Math.sin(t * 0.21 + ph);
    me.rotation.x = 0.1 * Math.sin(t * 0.9 + ph);
  });
  teil(schwanz, sitzt ? [0, 0.08, -0.26] : [0, 0.14, -0.38], (me, t) => {
    me.rotation.y = f.r + (0.5 + 0.5 * Math.sin(t * 0.25 + ph)) * 0.6 * Math.sin(t * 9 + ph);
  });
}
// Hundehütte, Öffnung nach +z
export function hundehuette(g, f, r, st) {
  const c = r.p(PAL.wood),
    S = rectSides(f, 0.42, 0.5, 0);
  S.forEach((m, s) => P.boards(g, m, m.L, -0.05, 0.62, s ? [] : [{ u: 0.42, v: -0.1, w: 0.42, h: 0.62, arch: true }], c, r, { w: 0.17 }));
  g.box(f, 0, 0, -0.1, 0.7, 0.5, 0.5, DARK);
  const p = (x, y, z) => f.p(x, y, z);
  for (const [z, s] of [[0.5, 1], [-0.5, -1]]) g.quad(p(-0.42, 0.6, z), p(0.42, 0.6, z), p(0.01, 0.97, z), p(-0.01, 0.97, z), vary(r, c, 0.1), 0, f.p(0, 0.7, 0));
  const mk = g.mk;
  g.mk = M.wood;
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const a = i / 3,
        b = (i + 1.12) / 3,
        q = (t, y, z) => p(s * lerp(0.56, 0, t), lerp(0.5, 1.02, t) + y, z);
      g.hex8([q(a, -0.02, -0.62), q(b, -0.02, -0.62), q(b, -0.02, 0.64), q(a, -0.02, 0.64), q(a, 0.05, -0.62), q(b, 0.025, -0.62), q(b, 0.025, 0.64), q(a, 0.05, 0.64)], vary(r, st.rk === 'stroh' ? PAL.schindel[1] : st.rc, 0.14));
    }
  g.mk = mk;
  g.cyl(f.sub(0.7, 0, 0.55), 0, 0, 0, 0.15, 0.12, 0.09, 8, PAL.stone[1]);
}
// Geweih an einer Wand oder am First. m: Fläche
export function geweih(g, m, u, v, s, r, schaedel = true) {
  const c = vary(r, hex(0xcbb48c), 0.1),
    q = (x, y, z) => m.at(u + x * s, v + y * s, 0.06 + z * s);
  if (schaedel) {
    g.hq(m, u - 0.13 * s, u + 0.13 * s, u - 0.17 * s, u + 0.17 * s, v - 0.3 * s, v + 0.12 * s, 0.02, 0.07, PAL.wood[1]);
    g.sphere(q(0, -0.04, 0.05), 0.07 * s, 0.13 * s, 0.07 * s, hex(0xe4dac4), 0, 6, 5);
  }
  for (const e of [-1, 1]) {
    const P0 = [[0.05, 0.05, 0.06], [0.2, 0.2, 0.12], [0.34, 0.42, 0.14], [0.36, 0.68, 0.08], [0.27, 0.9, 0.02]];
    for (let i = 0; i < 4; i++) g.tube(q(e * P0[i][0], P0[i][1], P0[i][2]), q(e * P0[i + 1][0], P0[i + 1][1], P0[i + 1][2]), (0.03 - i * 0.004) * s, c, 4);
    for (const [i, x, y, z] of [[1, 0.12, 0.42, 0.3], [2, 0.52, 0.6, 0.2], [3, 0.55, 0.84, 0.1]]) g.tube(q(e * P0[i][0], P0[i][1], P0[i][2]), q(e * x, y, z), 0.017 * s, c, 4);
  }
}
// Kessel am Haken über dem Feuer, mit Dampf. bock: eigenes Gestell
export function kessel(g, f, s, r, inhalt = hex(0xf1e6c6), { bock = true, kupfer = true } = {}) {
  const c = kupfer ? hex(0xb8683a) : hex(0x3a3838),
    y = 0.5 * s,
    prof = [[0.16, 0], [0.36, 0.1], [0.44, 0.28], [0.42, 0.5], [0.46, 0.54]];
  for (let i = 0; i < 9; i++) kiesel(g, f.p(Math.sin(i * 0.7) * 0.52 * s, 0.05, Math.cos(i * 0.7) * 0.52 * s), 0.13, 0.11, 0.12, P.stoneC(r, PAL.stone[i % 5], 0.5));
  for (let i = 0; i < 5; i++) g.tube(f.p(Math.sin(i * 1.26) * 0.42 * s, 0.05, Math.cos(i * 1.26) * 0.42 * s), f.p(0, 0.2, 0), 0.05, vary(r, RINDE[i % 4], 0.12), 5);
  for (let i = 0; i < 8; i++) g.leaf(f.p(r.r(-0.18, 0.18) * s, 0.14 + r() * 0.25, r.r(-0.18, 0.18) * s), 0.24, OBEN, r.p([hex(0xffa028), hex(0xff6a12), hex(0xffd45a)]), K.fire);
  for (let i = 0; i < 4; i++) g.cyl(f, 0, y + prof[i][1] * s, 0, prof[i][0] * s, prof[i + 1][0] * s, (prof[i + 1][1] - prof[i][1]) * s, 12, vary(r, c, 0.05), 0, false);
  g.cyl(f, 0, y + 0.42 * s, 0, 0.36 * s, 0.4 * s, 0.03, 12, inhalt);
  if (bock) {
    for (const e of [-1, 1]) for (const z of [-1, 1]) bar(g, f.p(e * 0.75 * s, 0, z * 0.32 * s), f.p(e * 0.72 * s, 1.75 * s, 0), 0.08, vary(r, PAL.timber[1], 0.1));
    bar(g, f.p(-0.9 * s, 1.72 * s, 0), f.p(0.9 * s, 1.72 * s, 0), 0.1, vary(r, PAL.timber[1], 0.1));
  }
  for (const e of [-1, 1]) g.tube(f.p(e * 0.43 * s, y + 0.5 * s, 0), f.p(0, 1.45 * s, 0), 0.014, IRON, 4);
  g.tube(f.p(0, 1.44 * s, 0), f.p(0, 1.75 * s, 0), 0.02, IRON, 4);
  g.out.fire.push([...f.p(0, 0.25, 0), 0]);
  g.out.lamps.push([f.x, f.z, 3.6, f.y + 0.5]);
  (g.out.hauch ??= []).push([...f.p(0, y + 0.55 * s, 0), 0.25]);
}
// Rahmen mit Früchten der Arbeit: Eimer, Fass, Sack, Kiste auf freie Stellen
export function kleinkram(A, g, r, n, arten = ['barrel', 'sack', 'crate', 'bench', 'pot']) {
  if (A.lo) return;
  for (let i = 0; i < n; i++) {
    const k = r.p(arten);
    A.stell(r, k === 'bench' ? 0.8 : 0.36, k === 'bench' ? 0.35 : 0.36, (f) => mini[k](g, f, r));
  }
}
// Etwas, das sich um die eigene Achse bewegt. bau(w, Rahmen): Form um den Ursprung
export function beweglich(g, ctx, f, bau, f1, seed = 5) {
  if (ctx.pic) return bau(g, f);
  const w = new G(seed);
  bau(w, new Frame());
  const o = w.geometry();
  o.userData.tief = -99;
  g.out.anim.push({ k: 'teil', g: o, p: [f.x, f.y, f.z], r: f.r, f: f1 });
}
export { G, Frame, wallMap, rectSides, boxMap, roundMap, K, M, P, mini, WL, hex, vary, rng, lerp, clamp, TAU, mixc, hyp, bar, klotz, kiesel };
