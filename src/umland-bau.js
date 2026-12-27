// Wachturm aus Holz und Zollhaus mit Schlagbaum
import { G, Frame, K, M, rectSides, wallMap } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp, local, FOOT, LEICHT } from './util.js';
import { WL } from './shade.js';
import * as P from './parts.js';
import { house } from './house.js';
import { bar, holz, steinig, laterne, waren } from './harbor-parts.js';
import { mini, DECO } from './props.js';
import { pyramid, toPath, cloth } from './build2.js';
import { schild } from './umland-bruecke.js';
import { Spar, mauer, hausplan } from './umland-spar.js';
const { PAL, IRON, GOLD, DARK } = P;
Object.assign(LEICHT, { zoll: 1, wacht: 1 });
Object.assign(FOOT, { wacht: 1, zoll: 1 });
const FEUER = [hex(0xffa028), hex(0xff6a12), hex(0xffd45a)],
  ROT = hex(0xb23a2c),
  WEISS = hex(0xefe6d2);
export const WACHT = ['Mit Feuerkorb', 'Mit Dach', 'Mit Blockhaus'],
  ZOLL = ['Mit Laube', 'Mit Türmchen', 'Mit Vordach'];
export const wachtForm = (it) => it.bf ?? rng(it.seed, 641).i(3),
  zollForm = (it) => it.bf ?? rng(it.seed, 651).i(3),
  wachtHoch = (it) => (it.h || 3) * 2.1 + 1.2;
// Plattform des Wachturms und wo ein Wehrgang ansetzen kann, ohne den Turm zu bauen. Vorn ist die Leiter, links hängt das Feuer
const wachtOben = (it) => clamp(it.r * 0.7 * rng(it.seed, 642, 2).r(0.74, 0.9), 0.8, 1.7);
function wachtDreh(it, ctx) {
  const near = ctx.nearPath(it.x, it.z);
  // die Leiter zeigt zum Weg, gerastet auf Vierteldrehungen
  return near && near.d < 14 ? ((a) => Math.round((Math.atan2(a[0], a[1]) / Math.PI) * 2))(local(it, near.x, near.z)) : 0;
}
export function wachtLage(it, ctx) {
  const f = new Frame(it.x, ctx.y0, it.z, (it.rot || 0) + (wachtDreh(it, ctx) * Math.PI) / 2),
    O = wachtOben(it) + 0.42;
  return [[1, 1, 0], [2, 0, -1], ...(wachtForm(it) ? [] : [[3, -1, 0]])].map(([s, x, z]) => ((p, n) => ({ x: p[0], y: p[1], z: p[2], nx: n[0] - f.x, nz: n[2] - f.z, s, u: 0, v: 0, p: 0 }))(f.p(x * O, wachtHoch(it), z * O), f.p(x, 0, z)));
}
// Feuer im Eisenkorb
function feuerkorb(g, f, r, s = 1) {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    g.tube(f.p(Math.sin(a) * 0.2 * s, 0, Math.cos(a) * 0.2 * s), f.p(Math.sin(a) * 0.4 * s, 0.5 * s, Math.cos(a) * 0.4 * s), 0.022, IRON, 4);
  }
  for (const [y, R] of [[0.02, 0.22], [0.27, 0.32], [0.5, 0.42]]) g.cyl(f, 0, y * s, 0, R * s, R * s, 0.05, 10, IRON, 0, y < 0.1);
  holz(g, () => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + r();
      g.tube(f.p(Math.sin(a) * 0.3 * s, 0.42 * s, Math.cos(a) * 0.3 * s), f.p(-Math.sin(a) * 0.14 * s, 0.68 * s, -Math.cos(a) * 0.14 * s), 0.06 * s, vary(r, hex(0x4a3322), 0.2), 5);
    }
  });
  for (let i = 0; i < 18; i++) {
    const a = r() * TAU,
      R = r() * 0.24 * s;
    g.leaf(f.p(Math.sin(a) * R, (0.5 + r() * 0.55) * s, Math.cos(a) * R), 0.32 * s, [0, 1, 0], r.p(FEUER), K.fire);
  }
  const p = f.p(0, 0.8 * s, 0);
  g.out.lamps.push([p[0], p[2], 8, p[1]]);
  g.out.smoke.push(f.p(0, 1.1 * s, 0));
  g.out.fire.push([...p, 0]);
}
const rund = (g, a, b, R, col, n = 7) => g.tube(a, b, R, col, n);
// ---------- Wachturm ----------
export function wacht(it, ctx) {
  const g = new Spar(it.seed, ctx.lo),
    R = (...a) => rng(it.seed, 642, ...a),
    fo = wachtForm(it),
    r = R(1),
    side = wachtDreh(it, ctx),
    f = new Frame(it.x, ctx.y0, it.z, (it.rot || 0) + (side * Math.PI) / 2),
    B = it.r * 0.7, // halbe Breite am Fuß
    H = wachtHoch(it), // Höhe der Plattform
    b = wachtOben(it), // halbe Breite oben
    tc = PAL.timber[R(3).i(5)],
    wc = PAL.wood[R(4).i(4)],
    sc = PAL.stone[R(5).i(5)],
    rk = it.roof || R(6).p(['schindel', 'schindel', 'stroh', 'ziegel']),
    st = { rk, rc: it.roof && it.rc ? PAL[rk][it.rc - 1] : PAL[rk][R(7).i(PAL[rk].length)], tc },
    pt = PAL.paint[R(8).i(7)],
    boden = (x, z) => ((p) => ctx.h(p[0], p[2]) - ctx.y0)(f.p(x, 0, z)),
    block = fo === 2 && H > 4 ? Math.min(2.5, H * 0.45) : 0,
    w = (y) => lerp(B, b, clamp(y / H)),
    po = f.p(0, H, 0)[1];
  const E = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  // Füße auf Steinen
  for (const [x, z] of E) {
    const y = boden(x * B, z * B);
    steinig(g, () => {
      g.cyl(f, x * B, y - 0.35, z * B, 0.36, 0.3, 0.52, 8, P.stoneC(r, sc, 0.6));
      g.cyl(f, x * B, y + 0.17, z * B, 0.29, 0.25, 0.1, 8, P.stoneC(r, sc, 0.6));
    });
    holz(g, () => rund(g, f.p(x * B, y + 0.2, z * B), f.p(x * b, H + (fo === 0 ? 1.1 : 2.15), z * b), 0.135, vary(r, tc, 0.08), 8));
  }
  // Streben, je Feld anders gekreuzt
  const n = Math.max(1, Math.round((H - block) / 1.9)),
    mu = R(9).i(3);
  holz(g, () => {
    for (let k = 0; k < n; k++) {
      const y0 = lerp(block + 0.25, H - 0.3, k / n),
        y1 = lerp(block + 0.25, H - 0.3, (k + 1) / n);
      for (let s = 0; s < 4; s++) {
        const [p, q] = [E[s], E[(s + 1) % 4]],
          a = w(y0),
          c = w(y1),
          col = () => vary(r, tc, 0.14);
        rund(g, f.p(p[0] * c, y1, p[1] * c), f.p(q[0] * c, y1, q[1] * c), 0.085, col(), 6);
        if (!k) rund(g, f.p(p[0] * a, y0, p[1] * a), f.p(q[0] * a, y0, q[1] * a), 0.085, col(), 6);
        if (s === 3 && !block && k === 0) continue; // Seite der Leiter bleibt unten frei
        const o = 1.05;
        if (mu !== 1 || (k + s) % 2) rund(g, f.p(p[0] * a * o, y0, p[1] * a * o), f.p(q[0] * c * o, y1, q[1] * c * o), 0.065, col(), 6);
        if (mu !== 2) rund(g, f.p(q[0] * a, y0, q[1] * a), f.p(p[0] * c, y1, p[1] * c), 0.065, col(), 6);
      }
      // Bindung an den Ecken
      for (const [x, z] of E) g.cyl(f, x * w(y1), y1 - 0.09, z * w(y1), 0.165, 0.165, 0.17, 8, vary(r, hex(0xbfa878), 0.1), 0, false);
    }
  });
  // Blockhaus unten
  if (block) {
    const t = B * 0.97,
      N = Math.round(block / 0.26),
      dw = 0.86;
    holz(g, () => {
      for (let i = 0; i < N; i++) {
        const y = (i + 0.5) * (block / N);
        for (let s = 0; s < 4; s++) {
          const e = f.sub(0, 0, 0, (s * Math.PI) / 2),
            v = y + (s % 2 ? 0.06 : -0.06),
            c = () => vary(r, wc, 0.16);
          if (s === 0 && y < 1.95) for (const k of [-1, 1]) rund(g, e.p(k * dw * 0.55, v, t), e.p(k * (t + 0.24), v, t), 0.135, c(), 7);
          else rund(g, e.p(-t - 0.24, v, t), e.p(t + 0.24, v, t), 0.135, c(), 7);
        }
      }
      g.box(f, 0, block - 0.05, 0, 2 * t + 0.5, 0.14, 2 * t + 0.5, vary(r, wc, 0.1));
      g.box(f, 0, -0.6, 0, 2 * t, 0.7, 2 * t, vary(r, tc, 0.1));
    });
    const m = rectSides(f, t, t, 0.08);
    P.door(g, m[0], t, r, { w: dw, h: 1.82, paint: pt, frame: tc, arch: false });
    for (const s of [1, 2, 3]) P.win(g, { ...m[s], at: (u, v, o) => m[s].at(u, v, o + 0.12) }, t, 0.9, 0.5, 0.6, r, { frame: tc, paint: pt, box: s === 1 });
  }
  // Plattform
  const O = b + 0.42;
  holz(g, () => {
    for (const s of [-1, 1]) {
      rund(g, f.p(-O - 0.1, H - 0.17, s * b), f.p(O + 0.1, H - 0.17, s * b), 0.11, vary(r, tc, 0.1));
      rund(g, f.p(s * b, H - 0.12, -O - 0.1), f.p(s * b, H - 0.12, O + 0.1), 0.1, vary(r, tc, 0.1));
      for (const [x, z] of E) if (x === s) bar(g, f.p(x * w(H - 1.1), H - 1.1, z * w(H - 1.1)), f.p(x * O * 0.96, H - 0.12, z * O * 0.96), 0.1, 0.1, vary(r, tc, 0.1));
    }
    const k = Math.round((2 * O) / 0.24),
      ld = b * 0.42;
    for (let i = 0; i < k; i++) {
      const x = -O + ((i + 0.5) * 2 * O) / k,
        // Luke für die Leiter
        z1 = Math.abs(x) < ld && !block ? O - 0.75 : O;
      g.box(f, x, H - 0.03, (z1 - O) / 2, (2 * O) / k - 0.015, 0.07, O + z1 + (z1 === O ? r() * 0.05 : 0), vary(r, wc, 0.16));
    }
  });
  // Brüstung: Pfähle mit Spitzen, Bretter oder Kreuze
  const br = R(10).i(3),
    sd = rectSides(f, O - 0.06, O - 0.06, H + 0.03),
    steg = new Set((ctx.verbund || []).map((v) => v.s));
  holz(g, () => {
    sd.flatMap((m, s) => {
      // dort geht der Wehrgang zum nächsten Turm ab
      if (!steg.has(s)) return [m];
      const l = m.L / 2 - 0.62;
      return l < 0.2 ? [] : [0, m.L - l].map((u) => ({ ...m, L: l, at: (a, v, o) => m.at(u + a, v, o) }));
    }).forEach((m) => {
      const L = m.L;
      if (br === 0) {
        const k = Math.round(L / 0.23);
        for (let i = 0; i < k; i++) {
          const p = m.at(((i + 0.5) * L) / k, 0, 0),
            e = new Frame(...p),
            h = 0.86 + r() * 0.1;
          g.cyl(e, 0, -0.28, 0, 0.1, 0.095, h + 0.28, 6, vary(r, wc, 0.16));
          g.cyl(e, 0, h, 0, 0.095, 0.01, 0.2, 6, vary(r, FRISCH, 0.1), 0, false);
        }
      } else {
        for (const v of br === 1 ? [0.12, 0.42, 0.72] : [0.1, 0.8]) g.hx(m, 0, L, v, v + (br === 1 ? 0.24 : 0.09), -0.03, 0.035, vary(r, wc, 0.13));
        if (br === 2) {
          const k = Math.max(2, Math.round(L / 0.8));
          for (let i = 0; i < k; i++) {
            const [a, c] = [(i * L) / k, ((i + 1) * L) / k];
            g.beam(m, a, 0.14, c, 0.84, 0.07, -0.03, 0.03, vary(r, tc, 0.1));
            g.beam(m, a, 0.84, c, 0.14, 0.07, -0.02, 0.04, vary(r, tc, 0.1));
          }
        }
        g.hx(m, -0.05, L + 0.05, 0.96, 1.05, -0.07, 0.09, vary(r, tc, 0.1));
      }
    });
  });
  // Schilde und Tuch an der Brüstung
  const q = R(11);
  for (const s of [0, 1, 2, 3])
    if (q.is(0.6) && !steg.has(s)) {
      const m = sd[s];
      if (s === 0 || q.is(0.5)) P.drape(g, m, m.L / 2, 0.95, Math.min(0.8, m.L * 0.4), 1.3, pt, q, 0.13);
      else for (const u of [m.L * 0.3, m.L * 0.7]) schild(g, { ...m, at: (a, v, o) => m.at(a, v, o + 0.02) }, u, 0.25, 0.22, q, pt);
    }
  // Leiter, führt durch die Luke
  holz(g, () => {
    const y0 = block ? block : boden(0, B + 0.95),
      z0 = block ? b + 0.0 : B + 0.95,
      z1 = block ? b - 0.65 : O - 0.42,
      N = Math.round((H - y0) / 0.3),
      x = 0.25,
      a = (k, e) => f.p(e * x, lerp(y0 - 0.05, H + 0.95, k), lerp(z0, z1, k * 1.0));
    for (const e of [-1, 1]) rund(g, a(0, e), a(1, e), 0.045, vary(r, FRISCH, 0.12), 6);
    for (let i = 1; i <= N + 2; i++) {
      const k = i / (N + 3.6);
      rund(g, a(k, -1.12), a(k, 1.12), 0.032, vary(r, FRISCH, 0.14), 5);
    }
  });
  let oben = po + 1.4;
  if (fo === 0) {
    // offen: großer Feuerkorb auf einem Steinherd, Fahne an der Ecke
    steinig(g, () => {
      g.cyl(f, 0, H + 0.04, -b * 0.15, 0.6, 0.52, 0.2, 9, P.stoneC(r, sc, 0.5));
    });
    holz(g, () => {
      for (let i = 0; i < 3; i++) rund(g, f.p(Math.sin(i * 2.1) * 0.42, H + 0.22, Math.cos(i * 2.1) * 0.42 - b * 0.15), f.p(-Math.sin(i * 2.1) * 0.12, H + 0.86, -Math.cos(i * 2.1) * 0.12 - b * 0.15), 0.05, IRON, 5);
    });
    feuerkorb(g, f.sub(0, H + 0.75, -b * 0.15), r, 1.15);
    P.banner(g, f, -b, H + 1.05, -b, pt, 1.9, 1.3);
    mini.logs(g, f.sub(b * 0.5, H + 0.04, b * 0.2, Math.PI / 2).sub(0, 0, 0), r);
    oben += 2;
  } else {
    const h = 2.15;
    holz(g, () => {
      for (const s of [-1, 1]) {
        rund(g, f.p(-b - 0.25, H + h, s * b), f.p(b + 0.25, H + h, s * b), 0.1, vary(r, tc, 0.1));
        rund(g, f.p(s * b, H + h - 0.06, -b - 0.25), f.p(s * b, H + h - 0.06, b + 0.25), 0.1, vary(r, tc, 0.1));
      }
      for (const [x, z] of E) {
        bar(g, f.p(x * b, H + h - 0.7, z * b), f.p(x * (b - 0.55), H + h - 0.08, z * b), 0.09, 0.09, vary(r, tc, 0.1));
        bar(g, f.p(x * b, H + h - 0.7, z * b), f.p(x * b, H + h - 0.08, z * (b - 0.55)), 0.09, 0.09, vary(r, tc, 0.1));
      }
    });
    const dh = (b + 0.55) * R(12).r(1.0, 1.7);
    if (R(13).is(0.55)) {
      pyramid(g, f, b + 0.55, H + h, dh, st, r);
      R(14).is(0.6) ? P.banner(g, f, 0, H + h + dh - 0.2, 0, pt, 1.7, 1.25) : P.vane(g, f, 0, H + h + dh + 0.1, 0, r);
    } else {
      P.gableRoof(g, f.sub(0, 0, 0, R(15).is(0.5) ? Math.PI / 2 : 0), { L: 2 * b + 0.3, D: b + 0.1, y: H + h, p: R(12).r(0.8, 1.25), ov: 0.42, ox: 0.4, kind: st.rk, col: st.rc, hip: R(16).p([0, 0.5]), mat: 'holz', pc: wc, tc, seed: it.seed + 3, winr: 0 });
      P.banner(g, f, b + 0.1, H + h - 0.2, -b - 0.1, pt, 2.9, 1.3);
    }
    // Feuerkorb am Ausleger, vorn die Alarmglocke
    const e = f.sub(-O - 0.62, H + 0.5, 0);
    holz(g, () => {
      bar(g, f.p(-b + 0.1, H - 0.02, 0), f.p(-O - 0.85, H - 0.02, 0), 0.13, 0.14, vary(r, tc, 0.1));
      bar(g, f.p(-w(H - 1), H - 0.95, 0), f.p(-O - 0.6, H - 0.06, 0), 0.1, 0.1, vary(r, tc, 0.1));
      g.cyl(e, 0, -0.5, 0, 0.09, 0.09, 0.5, 6, IRON);
    });
    feuerkorb(g, e, r, 0.85);
    const k = f.p(0, H + h - 0.25, b - 0.35),
      G_ = new Frame(k[0], k[1], k[2], f.r);
    g.tube(f.p(0, H + h, b - 0.35), k, 0.02, IRON, 4);
    g.cyl(G_, 0, -0.32, 0, 0.2, 0.09, 0.32, 9, hex(0xb07a34));
    g.sphere(G_.p(0, -0.35, 0), 0.05, 0.07, 0.05, IRON, 0, 5, 4);
    g.out.lamps.push([f.x, f.z, 3, po + 1.4]);
    oben += h + dh;
  }
  // Kleinkram am Fuß
  const c = R(17),
    kr = ['barrel', 'crate', 'logs', 'sack', 'hay'];
  for (const [x, z] of [[-1, 1], [1, 1], [1, -0.2], [-1, -0.4]]) {
    if (!c.is(0.6)) continue;
    const X = x * (B + 0.75),
      Z = z * (B + 0.35),
      p = f.p(X, 0, Z);
    if (!ctx.free(p[0], p[2]) || Math.abs(boden(X, Z)) > 0.8) continue;
    mini[c.p(kr)](g, f.sub(X, boden(X, Z), Z, c() * 6), c);
  }
  // Lanze und Schilde lehnen am Bein
  g.tube(f.p(B + 0.3, boden(B, B), B + 0.2), f.p(B * 0.86, 2.1, B * 0.86), 0.025, PAL.wood[1], 4);
  g.out.top = oben;
  return g;
}
const FRISCH = hex(0xc9a066);
// ---------- Zollhaus ----------
// Fußboden: am Hang steckt die Rückseite ein Stück im Berg, dafür bleibt der Sockel vorn niedrig
function sohle(it, ctx) {
  const weg = toPath(it, ctx),
    s = weg ? weg.s : 0,
    [W, D] = s % 2 ? [it.d, it.w] : [it.w, it.d],
    F = new Frame(it.x, 0, it.z, (it.rot || 0) + (s * Math.PI) / 2),
    y = (z) => [-W / 2, 0, W / 2].map((x) => ((p) => ctx.h(p[0], p[2]))(F.p(x, 0, z))),
    vorn = Math.max(...y(D / 2)),
    rest = Math.max(...y(0), ...y(-D / 2));
  return Math.min(ctx.y0, Math.max(vorn + 0.15, rest - 1.05, WL + 0.45));
}
// Schlagbäume im Dorf: {x, z, r Reichweite, auf 0..1}. umland.js öffnet sie, wenn jemand kommt
export function zoll(it, ctx) {
  ctx = { ...ctx, y0: sohle(it, ctx) };
  const R = (...a) => rng(it.seed, 652, ...a),
    fo = zollForm(it),
    weg = toPath(it, ctx),
    s = weg ? weg.s : 0,
    [W, D] = s % 2 ? [it.d, it.w] : [it.w, it.d],
    F = new Frame(it.x, ctx.y0, it.z, (it.rot || 0) + (s * Math.PI) / 2), // +z zeigt zum Weg
    vor = clamp(D * 0.3, 1.1, 1.9), // Tiefe der Laube
    HD = D - vor,
    c = F.p(0, 0, -vor / 2),
    h = clamp(it.h || 2, 1, 4),
    mat = it.mat || R(1).p(fo === 1 ? ['stein', 'putz'] : ['fach', 'fach', 'putz']),
    rk = it.roof || R(2).p(['ziegel', 'ziegel', 'schiefer', 'schindel']),
    rn = it.roof && it.rc ? it.rc : 1 + R(3).i(5),
    // das Haus selbst baut house.js, die Tür zeigt zum Weg
    H = { t: 'house', id: it.id, x: c[0], z: c[2], rot: F.r, w: W, d: HD, h, seed: it.seed, mat, roof: rk, rc: rn, wc: it.wc || 1 + R(4).i(8) },
    g = house(H, { ...ctx, G: hausplan(ctx.y0 + h * 2.6 - 0.1, ctx.lo), J: null, paths: [{ w: 2, pts: [-1, 0, 1].map((k) => ((p) => ({ x: p[0], z: p[2] }))(F.p(k, 0, D / 2 + 1.4))) }], nearPath: () => ({ d: 1.4, x: F.p(0, 0, D / 2 + 1.4)[0], z: F.p(0, 0, D / 2 + 1.4)[2], p: { w: 2 } }), free: () => false }),
    r = R(5),
    tc = PAL.timber[R(6).i(5)],
    pt = R(7).is(0.5) ? ROT : PAL.paint[R(7, 1).i(7)],
    sc = PAL.stone[R(8).i(5)],
    lt = mixc(sc, PAL.plaster[3], 0.3),
    rc = PAL[rk][rn - 1],
    z0 = D / 2 - vor, // Hauswand
    boden = (x, z) => ((p) => ctx.h(p[0], p[2]) - ctx.y0)(F.p(x, 0, z)),
    frei = (x, z) => ((p) => ctx.free(p[0], p[2]))(F.p(x, 0, z));
  g.out.lamps ??= [];
  // Sockel der Laube
  const y = 0.16,
    un = Math.min(0, ...[-W / 2, 0, W / 2].map((x) => boden(x, D / 2))) - 0.5;
  for (const [k, m] of rectSides(F.sub(0, 0, D / 2 - vor / 2), W / 2, vor / 2, 0).entries()) if (k !== 2) mauer(g, m, m.L, un, y - 0.02, sc, r, { t: 0.4, row: 0.32, len: 0.7 });
  steinig(g, () => {
    const n = Math.round(W / 0.55),
      k = Math.round(vor / 0.55);
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) g.box(F, -W / 2 + ((i + 0.5) * W) / n, y - 0.1, z0 + ((j + 0.5) * vor) / k, W / n - 0.02, 0.12 + r() * 0.02, vor / k - 0.02, vary(r, lt, 0.14));
  });
  // hoher Sockel: unten steht er breiter, mit schräger Abdeckung
  for (const [k, m] of rectSides(F.sub(0, 0, D / 2 - vor / 2), W / 2, vor / 2, 0).entries()) {
    const v = un * 0.5;
    if (k === 2 || v > -0.55) continue;
    mauer(g, { at: (a, b, o) => m.at(a, b, o + 0.2) }, m.L, un, v, sc, r, { t: 0.3, row: 0.36, len: 0.8 });
    steinig(g, () => {
      for (let i = 0, N = Math.max(1, Math.round(m.L / 0.8)); i < N; i++) g.hq(m, (i * m.L) / N - (i ? 0 : 0.24), ((i + 1) * m.L) / N + (i < N - 1 ? -0.01 : 0.24), (i * m.L) / N - (i ? 0 : 0.06), ((i + 1) * m.L) / N + (i < N - 1 ? -0.01 : 0.06), v, v + 0.17, -0.1, 0.27, vary(r, lt, 0.12), 0, 0.08);
    });
  }
  const n = Math.max(2, Math.round(W / 1.9)),
    bw = W / n,
    yt = 2.45,
    m = wallMap(F, -W / 2, D / 2 - 0.18, W / 2, D / 2 - 0.18, 0);
  if (fo === 1) {
    // gemauerte Bögen
    const A = P.mkArch(bw * 0.72),
      sp = yt - 0.32 - A.rise,
      op = [...Array(n)].flatMap((_, i) => [
        { u: (i + 0.5) * bw, v: sp, h: A.rise, w: bw * 0.72, half: (v) => A.half(v) },
        { u: (i + 0.5) * bw, v: y - 0.3, w: bw * 0.72, h: sp - y + 0.3 },
      ]);
    mauer(g, m, W, y, yt, sc, r, { t: 0.34, row: 0.32, len: 0.5, both: true, op });
    for (let i = 0; i < n; i++) A.ring(g, m, (i + 0.5) * bw, sp, 0.2, -0.38, 0.07, () => P.stoneC(r, lt, 0.5));
    steinig(g, () => {
      for (let i = 0; i <= n; i++) g.hx(m, i * bw - 0.28 + (i ? 0 : 0.28), i * bw + 0.28 - (i < n ? 0 : 0.28), sp - 0.12, sp + 0.04, -0.4, 0.08, vary(r, lt, 0.1));
    });
  } else
    holz(g, () => {
      for (let i = 0; i <= n; i++) {
        const u = clamp(i * bw, 0.14, W - 0.14),
          p = F.sub(-W / 2 + u, y, D / 2 - 0.2);
        g.box(p, 0, 0, 0, 0.34, 0.22, 0.34, vary(r, lt, 0.1));
        g.box(p, 0, 0.2, 0, 0.19, yt - y - 0.35, 0.19, vary(r, tc, 0.08));
        g.box(p, 0, 0.75, 0, 0.25, 0.1, 0.25, vary(r, pt, 0.08));
        for (const e of [-1, 1]) if (u + e > 0 && u + e < W) bar(g, p.p(0, yt - y - 0.85, 0), p.p(e * 0.62, yt - y - 0.2, 0), 0.12, 0.13, vary(r, tc, 0.1));
      }
      for (let i = 0; i < n; i++) g.hx(m, i * bw - (i ? 0 : 0.1), (i + 1) * bw + (i < n - 1 ? 0 : 0.1), yt - 0.2, yt, -0.13, 0.12, vary(r, tc, 0.08));
    });
  // ---------- Treppe vor die Laube ----------
  // vor dem Bogen, der der Haustür am nächsten liegt: geradeaus, oder an der Laube entlang, wenn dort der Weg liegt
  const tx = g.out.door ? local({ x: F.x, z: F.z, rot: F.r }, g.out.door[0], g.out.door[2])[0] : 0,
    fach = clamp(Math.round((tx + W / 2) / bw - 0.5), n > 2 ? 1 : 0, n - 1),
    xt = (fach + 0.5) * bw - W / 2,
    tw = Math.min(bw * 0.72, 1.5),
    treppe = stufen(g, F, D / 2, xt, tw, y, boden, frei, (x, z, m) => ctx.paths.some((p) => p.pts.some((q) => ((l) => Math.abs(l[0] - x) < m && l[1] - z < p.w / 2 + 0.15)(local({ x: F.x, z: F.z, rot: F.r }, q.x, q.z)))), W, { sc, lt, tc }, r);
  // Pultdach der Laube
  {
    const y1 = Math.min(3.05, h * 2.6 - 0.1) + 0.12,
      run = vor + 0.42,
      ri = y1 - yt + 0.14,
      sl = hyp(run, ri),
      Q = { at: (u, v, o) => F.p(-W / 2 - 0.2 + u, yt - 0.14 + (ri * v) / sl + (o * run) / sl, D / 2 + 0.42 - 0.02 - (run * v) / sl + (o * ri) / sl) };
    P.tiles(g, Q, sl, () => [0, W + 0.4], rk === 'stroh' ? 'schindel' : rk, rc, r);
    holz(g, () => {
      for (const u of [0.02, W + 0.38]) g.hx(Q, u - 0.05, u + 0.05, -0.02, sl, -0.2, 0.08, vary(r, tc, 0.1));
      const k = Math.round(W / 0.7);
      for (let i = 0; i <= k; i++) g.hx(Q, 0.2 + (i * W) / k - 0.05, 0.2 + (i * W) / k + 0.05, 0, sl, -0.24, -0.1, vary(r, tc, 0.12));
    });
    for (const e of [0, 1]) {
      const q = e ? { at: (u, v, o) => F.p(W / 2 + o - 0.12, v, D / 2 - 0.2 - u) } : { at: (u, v, o) => F.p(-W / 2 - o + 0.12, v, z0 + u) };
      P.boards(g, q, vor - 0.2, yt, yt + ri, [], PAL.wood[R(9).i(4)], r, { lim: (u) => yt - 0.12 + (ri * (e ? u + 0.6 : vor + 0.4 - u)) / run });
    }
  }
  // Schilder und Wappen
  schild(g, m, W / 2, yt - 0.12, 0.34, r, pt);
  if (fo === 1) {
    // Ecktürmchen neben der Laube
    const rr = clamp(W * 0.15, 0.75, 1.05),
      e = F.sub((R(10).is(0.5) ? 1 : -1) * (W / 2 - 0.1), 0, z0 - 0.1),
      hh = h * 2.6 + 1.9,
      q = P.polyMap(e, rr, rr, hh, 0, 8);
    mauer(g, { ...q }, q.L, un, hh, sc, r, { t: 0.3, row: 0.34, len: 0.5, seg: q.L / 8 });
    for (let k = 0; k < h + 1; k++) P.win(g, q, q.L * (0.07 + 0.06 * k), k * 2.3 + 1.3, 0.42, 0.85, r, { kind: 'slit', frame: lt });
    P.battle(g, { ...P.polyMap(e, rr + 0.12, rr + 0.12, 1, hh, 8) }, P.polyMap(e, rr + 0.12, rr + 0.12, 1, hh, 8).L, 0.1, r, sc, {});
    P.coneRoof(g, e, hh + 0.75, rr + 0.12, (rr + 0.4) * 2.4, rk === 'stroh' ? 'schindel' : rk, rc, r, { flag: pt, poly: 8 });
    holz(g, () => g.cyl(e, 0, hh, 0, rr * 0.86, rr * 0.86, 0.85, 8, vary(r, tc, 0.1)));
  }
  if (fo === 2) {
    // breites Tuch vorn, darunter der Zolltisch
    const dep = 1.25,
      w = Math.min(W * 0.6, 3.2),
      x0 = -W / 2 + w / 2 + 0.2;
    if (frei(x0, D / 2 + dep) && !(treppe && Math.abs(treppe.x - x0) < (treppe.w + w) / 2)) {
      cloth(g, (u, v) => F.p(x0 + (u - 0.5) * w, lerp(yt - 0.2, yt - 0.62, v) - Math.sin(u * Math.PI) * 0.07 * v, D / 2 - 0.1 + v * dep), 10, 3, (i) => vary(r, i % 2 ? pt : WEISS, 0.05), F.p(x0, yt, D / 2), (u, v) => 0.05 + 0.1 * v);
      cloth(g, (u, v) => F.p(x0 + (u - 0.5) * w, yt - 0.62 - Math.sin(u * Math.PI) * 0.07 - v * 0.24, D / 2 - 0.1 + dep), 10, 1, (i) => vary(r, i % 2 ? pt : WEISS, 0.05), F.p(x0, yt, D / 2 + dep), (u, v) => v * 0.5);
      holz(g, () => {
        for (const e of [-1, 1]) bar(g, F.p(x0 + e * w * 0.48, boden(x0 + e * w * 0.48, D / 2 + dep), D / 2 + dep - 0.12), F.p(x0 + e * w * 0.48, yt - 0.62, D / 2 + dep - 0.12), 0.09, 0.09, vary(r, tc, 0.1));
      });
    }
  }
  // In der Laube: Zolltisch mit Waage, Truhe, Bank, Fässer
  const ti = F.sub(-W / 2 + Math.min(1.25, W * 0.25), y, z0 + vor * 0.52);
  tisch(g, ti, r, tc);
  const k = F.sub(W / 2 - 0.75, y, z0 + 0.5);
  truhe(g, k, r);
  if (W > 5.2) mini[r.p(['barrel', 'crate', 'sack'])](g, F.sub(W / 2 - 1.55, y, z0 + 0.45), r);
  P.lantern(g, m, bw * Math.max(1, n >> 1) + 0.05, 1.75, r);
  // ---------- Schlagbaum ----------
  const Lg = weg && wegBei(ctx, F, D);
  if (Lg) {
    // Pfosten am nahen Wegrand, der Baum liegt quer über dem Weg
    const { q, w } = Lg,
      nx = -q.tz,
      nz = q.tx,
      sg = (F.x - q.x) * nx + (F.z - q.z) * nz > 0 ? 1 : -1,
      o = w / 2 + 0.45,
      A = [q.x + nx * o * sg, q.z + nz * o * sg],
      E = [q.x - nx * o * sg, q.z - nz * o * sg],
      ya = ctx.h(A[0], A[1]),
      ye = ctx.h(E[0], E[1]);
    baum(g, A, E, ya, ye, r, pt, tc, lt, it);
    // Schilderhaus neben dem Pfosten
    const l = local({ x: F.x, z: F.z, rot: F.r }, A[0], A[1]),
      Z = clamp(l[1] - 0.95, D / 2 + 0.75, D / 2 + 4),
      X = clamp(l[0] + (l[0] > 0 ? 1 : -1) * 1.2, -W / 2 - 1.2, W / 2 + 1.2);
    if (l[1] > D / 2 + 1.7 && frei(X, Z) && !(treppe && Math.abs(X - treppe.x) < treppe.w / 2 + 0.6 && Math.abs(Z - treppe.z) < treppe.d / 2 + 0.6)) schilderhaus(g, F.sub(X, boden(X, Z), Z), r, pt, tc);
  } else {
    // ohne Weg steht der Schlagbaum vor dem Haus
    // und endet vor der Treppe, läuft sie an der Laube entlang, liegt er davor
    const seit = treppe && treppe.d <= 1,
      z = D / 2 + (seit ? 1.75 : 1.1),
      platz = (s) => Math.min(3, W / 2 + 0.3 - (treppe && !seit ? s * treppe.x + treppe.w / 2 + 0.4 : -9)),
      s = platz(1) >= 1.7 || platz(1) >= platz(-1) ? 1 : -1,
      l = platz(s),
      x = s * (W / 2 + (l < 3 ? 0.3 : -0.3)),
      a = F.p(x, 0, z),
      e = F.p(x - s * l, 0, z);
    if (l >= 1.7 && frei(x, z) && frei(x - s * l, z)) baum(g, [a[0], a[2]], [e[0], e[2]], ctx.h(a[0], a[2]), ctx.h(e[0], e[2]), r, pt, tc, lt, it);
  }
  P.banner(g, F, -W / 2 - 0.05, yt + 0.5, D / 2 + 0.1, pt, 2.2, 1.3);
  if (R(12).is(0.6) && frei(-W / 2 - 0.9, D / 2 + 0.6)) DECO.sign(g, F.sub(-W / 2 - 0.9, boden(-W / 2 - 0.9, D / 2 + 0.6), D / 2 + 0.6), r);
  if (R(13).is(0.7) && frei(W / 2 + 0.95, 0)) waren(g, F.sub(W / 2 + 0.95, boden(W / 2 + 0.95, 0), 0, Math.PI / 2), r, 0.6);
  return g;
}
// Stufen von der Höhe y hinab auf die Wiese. Liefert den belegten Platz {x, z, w, d}
function stufen(g, F, z0, x, w, y, boden, frei, weg, W, { sc, lt, tc }, r) {
  const T = 0.3,
    // gerade nach vorn
    vorn = (() => {
      let n = 1;
      while (n < 14 && y - n * 0.18 > boden(x, z0 + n * T + 0.1)) n++;
      return n;
    })(),
    H = y - boden(x, z0 + 0.3);
  if (H < 0.24) return null;
  const gerade = frei(x, z0 + vorn * T) && frei(x, z0 + vorn * T * 0.5) && !weg(x, z0 + vorn * T, w / 2 + 0.2) && vorn < 14;
  let e = x > 0 ? -1 : 1,
    n = vorn,
    M,
    b = w / 2;
  if (gerade) M = (a, v, o) => F.p(x + o, v, z0 + a);
  else {
    // Podest vor dem Bogen, die Stufen laufen an der Laube entlang, lieber bergauf
    const lang = (e) => {
      let n = 1;
      while (n < 14 && y - n * 0.18 > boden(x + e * (w / 2 + n * T + 0.1), z0 + 0.5)) n++;
      return n;
    };
    const [l, q] = [lang(-1), lang(1)];
    e = l === q ? e : l < q ? -1 : 1;
    n = Math.min(l, q);
    b = 0.48;
    M = (a, v, o) => F.p(x + e * (w / 2 + a), v, z0 + 0.5 + o);
    const m = wallMap(F, x - w / 2, z0 + 0.98, x + w / 2, z0 + 0.98, 0),
      un = Math.min(boden(x - w / 2, z0 + 1), boden(x + w / 2, z0 + 1)) - 0.3;
    mauer(g, m, w, un, y - 0.14, sc, r, { t: 0.3, row: 0.32, len: 0.6 });
    mauer(g, { at: (u, v, o) => F.p(x - e * (w / 2 + o), v, z0 + (e > 0 ? u : 0.98 - u)) }, 0.98, un, y - 0.14, sc, r, { t: 0.3, row: 0.32, len: 0.6 });
    steinig(g, () => {
      for (let i = 0; i < 3; i++) g.box(F, x + (i - 1) * (w / 3), y - 0.14, z0 + 0.5, w / 3 - 0.012, 0.14, 1.06, vary(r, lt, 0.12));
    });
  }
  const m = { at: M },
    h = (y - boden(...(gerade ? [x, z0 + n * T] : [x + e * (w / 2 + n * T), z0 + 0.5]))) / n;
  steinig(g, () => {
    for (let i = 0; i < n; i++) {
      const v = y - (i + 1) * h,
        [a, c] = [M(i * T, 0, -b), M(i * T, 0, b)],
        fu = Math.min(...[a, c].map((p) => ((l) => boden(l[0], l[1]))(local({ x: F.x, z: F.z, rot: F.r }, p[0], p[2])))) - 0.3;
      if (v < fu + 0.2) continue;
      for (let k = 0; k < 2; k++) {
        const [o0, o1] = [lerp(-b, b, k / 2), lerp(-b, b, (k + 1) / 2)].map((o, j) => o + (j ? -0.006 : 0.006));
        g.hx(m, i * T - 0.02, (i + 1) * T + 0.03, v - 0.13, v, o0, o1, vary(r, lt, 0.12));
      }
      for (let q = fu; q < v - 0.14; q += 0.36) g.hx(m, i * T, (i + 1) * T, q, Math.min(v - 0.13, q + 0.35), -b + 0.05, b - 0.05, vary(r, sc, 0.15));
    }
  });
  if (H > 0.75)
    holz(g, () => {
      for (const s of gerade ? [-1, 1] : [1]) {
        const o = s * (b - 0.05);
        for (const i of [0, n - 0.6]) g.hx(m, i * T + 0.04, i * T + 0.13, y - (i + 1) * h - 0.05, y - (i + 1) * h + 0.95, o - 0.045, o + 0.045, vary(r, tc, 0.1));
        g.beam(m, 0.02, y - h + 0.9, (n - 0.6) * T + 0.1, y - (n + 0.4) * h + 0.9, 0.09, o - 0.05, o + 0.05, vary(r, tc, 0.1));
      }
    });
  return gerade ? { x, z: z0 + (n * T) / 2, w, d: n * T } : { x: x + (e * n * T) / 2, z: z0 + 0.5, w: w + n * T, d: 1 };
}
// Stelle auf dem Weg vor dem Haus, möglichst neben der Tür
function wegBei(ctx, F, D) {
  let b = null;
  for (const p of ctx.paths)
    p.pts.forEach((q, i) => {
      if (i < 3 || i > p.pts.length - 4) return;
      const [x, z] = local({ x: F.x, z: F.z, rot: F.r }, q.x, q.z),
        d = Math.abs(x - 1.2) * 0.6 + Math.abs(z - D / 2) + (Math.abs(q.tx * F.c - q.tz * F.s) < 0.7 ? 3 : 0);
      if (z - D / 2 < p.w / 2 + 0.2 || z - D / 2 > 7) return;
      if (!b || d < b.d) b = { d, p, q, w: p.w };
    });
  return b;
}
function baum(g, A, E, ya, ye, r, pt, tc, lt, it) {
  const a = Math.atan2(E[0] - A[0], E[1] - A[1]),
    L = hyp(E[0] - A[0], E[1] - A[1]),
    f = new Frame(A[0], ya, A[1], a), // +z zeigt über den Weg
    e = new Frame(E[0], ye, E[1], a),
    hp = 1.08;
  steinig(g, () => {
    g.box(f, 0, -0.4, 0, 0.62, 0.62, 0.62, vary(r, lt, 0.1));
    g.box(e, 0, -0.4, 0, 0.5, 0.58, 0.5, vary(r, lt, 0.1));
  });
  holz(g, () => {
    for (const x of [-0.17, 0.17]) {
      g.box(f, x, 0.2, 0, 0.12, hp + 0.12, 0.26, vary(r, tc, 0.1));
    }
    g.box(e, 0, 0.15, 0, 0.17, hp - 0.32 + ya - ye, 0.17, vary(r, tc, 0.1));
    for (const x of [-0.12, 0.12]) bar(g, e.p(0, hp - 0.3 + ya - ye, 0), e.p(x * 1.3, hp + 0.02 + ya - ye, 0), 0.08, 0.1, vary(r, tc, 0.1));
  });
  g.sphere(f.p(-0.17, hp + 0.38, 0), 0.08, 0.08, 0.08, GOLD, 0, 6, 5);
  g.sphere(f.p(0.17, hp + 0.38, 0), 0.08, 0.08, 0.08, GOLD, 0, 6, 5);
  laterne(g, f.sub(0.55, 0, -0.25, Math.PI / 2), r, 2.2);
  // der Baum dreht sich um den Bolzen, hinten ein Gewicht aus Stein
  const b = new G(it.seed + 9),
    o = new Frame(),
    n = Math.max(5, Math.round((L + 0.2) / 0.46));
  for (let i = 0; i < n; i++) {
    const [z0, z1] = [lerp(-0.1, L + 0.15, i / n), lerp(-0.1, L + 0.15, (i + 1) / n)];
    b.cyl({ ...o, p: (x, y, z) => [x, z, y] }, 0, z0, 0, lerp(0.105, 0.07, i / n), lerp(0.105, 0.07, (i + 1) / n), z1 - z0, 8, vary(r, i % 2 ? pt : WEISS, 0.05), 0, i === n - 1);
  }
  b.mk = M.wood;
  b.box(o, 0, -0.09, -0.6, 0.15, 0.18, 1.1, tc);
  b.mk = M.stone;
  b.box(o, 0, -0.3, -1.12, 0.42, 0.5, 0.4, vary(r, lt, 0.1));
  b.mk = M.box;
  b.tube([-0.25, 0, 0], [0.25, 0, 0], 0.04, IRON, 6);
  b.tube([0, -0.05, L - 0.1], [0, -0.42, L - 0.1], 0.012, IRON, 3);
  for (const z of [L * 0.35, L * 0.6]) b.tube([0, -0.05, z], [0, -0.3, z], 0.01, IRON, 3);
  const S = { x: (A[0] + E[0]) / 2, z: (A[1] + E[1]) / 2, r: L / 2 + 2.6, soll: 0, auf: 0 };
  (g.out.schranke ??= []).push(S);
  g.out.anim.push({
    k: 'teil',
    g: b,
    p: [A[0], ya + hp + 0.02, A[1]],
    r: a,
    s: 1,
    f(me, t, dt) {
      S.auf += clamp(S.soll - S.auf, -dt * 0.45, dt * 0.8);
      const k = S.auf * S.auf * (3 - 2 * S.auf);
      me.rotation.x = -k * 1.25 + 0.004 * Math.sin(t * 2.1);
    },
  });
}
function schilderhaus(g, f, r, pt, tc) {
  const w = 0.48,
    h = 2.05,
    sd = rectSides(f, w, w, 0);
  sd.forEach((m, s) => {
    const n = 5;
    if (s === 0) {
      for (const [a, b] of [[0, 0.16], [m.L - 0.16, m.L]]) g.hx(m, a, b, 0, h, -0.05, 0.03, vary(r, pt, 0.06));
      g.hx(m, 0, m.L, h - 0.22, h, -0.05, 0.035, vary(r, WEISS, 0.05));
      return;
    }
    // schräge Streifen aus Brettern
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 5; k++) g.hx(m, (i * m.L) / n + 0.006, ((i + 1) * m.L) / n - 0.006, (k * h) / 5, ((k + 1) * h) / 5, -0.05, 0.03, vary(r, (i + k) % 3 ? WEISS : pt, 0.06));
  });
  g.box(f, 0, -0.35, 0, 2 * w + 0.1, 0.42, 2 * w + 0.1, vary(r, PAL.stone[1], 0.1));
  g.box(f, 0, 0.1, 0, 2 * w - 0.08, h - 0.15, 0.04, DARK);
  pyramid(g, f, w + 0.2, h, 0.85, { rk: 'schindel', rc: PAL.schindel[1] }, r);
  g.sphere(f.p(0, h + 0.92, 0), 0.09, 0.09, 0.09, GOLD, 0, 7, 5);
}
// Zolltisch: Buch, Waage, Münzen
function tisch(g, f, r, tc) {
  holz(g, () => {
    for (let i = 0; i < 4; i++) g.box(f, 0, 0.74, -0.27 + i * 0.18, 1.5, 0.06, 0.17, vary(r, PAL.wood[2], 0.12));
    for (const x of [-0.62, 0.62]) for (const z of [-0.24, 0.24]) g.box(f, x, 0, z, 0.08, 0.74, 0.08, tc);
    g.box(f, 0, 0.16, 0, 1.3, 0.06, 0.07, tc);
  });
  const w = f.sub(0.35, 0.8, 0);
  g.cyl(w, 0, 0, 0, 0.12, 0.09, 0.05, 8, GOLD);
  g.tube(w.p(0, 0.04, 0), w.p(0, 0.5, 0), 0.02, GOLD, 5);
  g.tube(w.p(-0.27, 0.45, 0), w.p(0.27, 0.51, 0), 0.016, GOLD, 5);
  for (const [x, y] of [[-0.27, 0.45], [0.27, 0.51]]) {
    for (const a of [-0.09, 0.09]) g.tube(w.p(x, y, 0), w.p(x + a, y - 0.26, 0), 0.006, IRON, 3);
    g.cyl(w, x, y - 0.3, 0, 0.05, 0.12, 0.04, 9, GOLD);
  }
  const b = f.sub(-0.3, 0.8, 0.02, 0.2);
  for (const e of [-1, 1]) g.hex8([[0, 0.01, -0.15], [e * 0.22, 0, -0.15], [e * 0.22, 0, 0.15], [0, 0.01, 0.15], [0, 0.045, -0.15], [e * 0.22, 0.03, -0.15], [e * 0.22, 0.03, 0.15], [0, 0.045, 0.15]].map((p) => b.p(...p)), WEISS);
  for (let i = 0; i < 7; i++) g.cyl(f, 0.02 + r() * 0.18, 0.8, 0.05 + r() * 0.18, 0.03, 0.03, 0.015 + r() * 0.05, 7, GOLD);
}
function truhe(g, f, r) {
  const c = vary(r, PAL.wood[1], 0.1);
  holz(g, () => {
    g.box(f, 0, 0, 0, 0.86, 0.38, 0.5, c);
    for (let i = 0; i < 4; i++) {
      const [a, b] = [(i / 4) * Math.PI, ((i + 1) / 4) * Math.PI],
        q = (t, x) => f.p(x, 0.38 + Math.sin(t) * 0.2, Math.cos(t) * 0.25);
      g.hex8([f.p(-0.43, 0.38, Math.cos(a) * 0.1), f.p(0.43, 0.38, Math.cos(a) * 0.1), f.p(0.43, 0.38, Math.cos(b) * 0.1), f.p(-0.43, 0.38, Math.cos(b) * 0.1), q(a, -0.43), q(a, 0.43), q(b, 0.43), q(b, -0.43)], vary(r, c, 0.1));
    }
  });
  for (const x of [-0.32, 0.32]) g.box(f, x, -0.01, 0, 0.07, 0.4, 0.53, IRON);
  g.box(f, 0, 0.27, 0.26, 0.14, 0.17, 0.05, GOLD);
}
