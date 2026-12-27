// Bausteine für Spiel und Wunder: Greifvögel, Lampions, Zuschauer, kleine Häuser, Dinge, die sich bewegen
import { rectSides, G } from './geo.js';
import { U } from './shade.js';
import * as B from './kapelle-teile.js';
import * as Z from './zierde-teile.js';
import { Spar, mauer } from './umland-spar.js';
import { cloth, flag, bunting, toPath } from './build2.js';
import { mini } from './props.js';
export { B, Z, Spar, mauer, cloth, flag, bunting, toPath, mini, rectSides, G, U };
export const { P, PAL, IRON, GOLD, DARK, M, K, Frame, WL, rng, lerp, clamp, hyp, TAU, vary, mixc, hex, wallMap, boxMap } = B;
export const { ast, dreh, tuch, zacken, balken, holz, steinig, mal, TUCH, LEINEN, SEIL, GRUEN, gross } = Z;
export const WEISS = hex(0xefe6d2),
  ROST = hex(0x8a4a2a),
  LEDER = hex(0x7a4a2a),
  STROH = hex(0xd0a850),
  GLUT = [hex(0xffa028), hex(0xff6a12), hex(0xffd45a)],
  HAUT = [hex(0xe2b48c), hex(0xd09a70), hex(0xb67e56), hex(0xedc6a2)];
export const wahl = (o, t = 'Zufall') => [[null, t], ...Object.entries(o)];
// gewählte Form oder eine aus der Liste, Unbekanntes zählt als Zufall
export const form = (it, o, r, l = Object.keys(o)) => (o[it.bf] ? it.bf : r.p(l));
// Rahmen auf der Wiese
export const auf = (ctx, F, x, z, a = 0) => ((p) => new Frame(p[0], Math.max(ctx.h(p[0], p[2]), ctx.nass ? -9 : WL - 0.1), p[2], F.r + a))(F.p(x, 0, z));
// Höchster und tiefster Boden unter einem Rechteck, über F
export function grund(ctx, F, x0, x1, z0, z1) {
  let hi = -99,
    lo = 99;
  for (let i = 0; i <= 4; i++)
    for (let j = 0; j <= 2; j++) {
      const p = F.p(lerp(x0, x1, i / 4), 0, lerp(z0, z1, j / 2)),
        y = Math.max(ctx.h(p[0], p[2]), WL - 0.1) - F.y;
      hi = Math.max(hi, y);
      lo = Math.min(lo, y);
    }
  return { hi, lo };
}
export const bank = (g, x, y, z, a, t = false) => (g.out.seats ??= []).push({ x, y, z, a, t });
export const platz = (g, k, p, a) => (g.out.platz ??= []).push({ k, x: p[0], z: p[2], a });
export const sperr = (g, p, r) => (g.out.obst ??= []).push([p[0], p[2], r]);
export const lampe = (g, p, R) => g.out.lamps.push([p[0], p[2], R, p[1]]);
// Alles aus fn leuchtet jeden Abend, keines bleibt dunkel
export function sicher(g, fn) {
  const z = g.r;
  g.r = () => 0.1 + 0.3 * z();
  fn();
  g.r = z;
}
// Papierlampion, hängt mit der Oberkante an p
export function lampion(g, p, r, c, s = 1, R = 0) {
  const f = new Frame(p[0], p[1] - 0.34 * s, p[2], r() * 3),
    form = r.i(3),
    pr = form === 0 ? [[0.05, 0], [0.15, 0.08], [0.15, 0.2], [0.05, 0.29]] : form === 1 ? [[0.08, 0], [0.1, 0.02], [0.1, 0.27], [0.08, 0.29]] : [[0.03, 0], [0.07, 0.05], [0.16, 0.2], [0.06, 0.29]];
  sicher(g, () => {
    for (let i = 0; i < 3; i++) g.cyl(f, 0, pr[i][1] * s, 0, pr[i][0] * s, pr[i + 1][0] * s, (pr[i + 1][1] - pr[i][1]) * s, 7, mixc(c, hex(0xffd080), 0.25 + (i % 2) * 0.25), K.glow, false);
  });
  g.cyl(f, 0, 0.29 * s, 0, 0.055 * s, 0.03 * s, 0.05 * s, 5, IRON, 0, false);
  if (R) lampe(g, f.p(0, 0.1, 0), R);
}
// Kette mit Lampions von a nach b
export function kette(g, a, b, r, { cols = TUCH, hang = 0.09, s = 1, je = 0.95, R = 2.4 } = {}) {
  const L = hyp(b[0] - a[0], b[2] - a[2]),
    n = Math.max(2, Math.round(L / je)),
    q = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(Math.PI * t) * L * hang, lerp(a[2], b[2], t)];
  for (let i = 0; i < n; i++) {
    g.tube(q(i / n), q((i + 1) / n), 0.013, SEIL, 3);
    lampion(g, q((i + 0.5) / n), r, cols[(i + r.i(2)) % cols.length], s, i % 2 ? 0 : R);
  }
}
// Lagerfeuer, um das man sitzen kann. sitz: Winkel der Stämme
export function lagerfeuer(g, e, r, { s = 1, sitz = [0.6, 2.7, 4.6], kessel = true, wc = PAL.wood[1] } = {}) {
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    steinig(g, () => g.sphere(e.p(Math.sin(a) * 0.46 * s, 0.04, Math.cos(a) * 0.46 * s), 0.13, 0.11, 0.12, P.stoneC(r, PAL.stone[3], 0.8), 0, 6, 4));
  }
  for (let i = 0; i < 6; i++) g.tube(e.p(Math.sin(i * 1.05) * 0.36 * s, 0.03, Math.cos(i * 1.05) * 0.36 * s), e.p(0, 0.38 * s, 0), 0.055, hex(0x3a2619), 5);
  for (let i = 0; i < 18; i++) g.leaf(e.p(r.r(-0.17, 0.17) * s, 0.2 + r() * 0.5 * s, r.r(-0.17, 0.17) * s), 0.27 * s, [0, 1, 0], r.p(GLUT), K.fire);
  if (kessel) {
    for (let i = 0; i < 3; i++) g.tube(e.p(Math.sin(i * 2.09) * 0.75, -0.05, Math.cos(i * 2.09) * 0.75), e.p(0, 1.6, 0), 0.03, wc, 4);
    g.tube(e.p(0, 1.56, 0), e.p(0, 1.05, 0), 0.012, IRON, 3);
    dreh(g, e, [[0.05, 0.68], [0.22, 0.75], [0.27, 0.9], [0.22, 1.03], [0.24, 1.05], [0.19, 1.03], [0, 0.98]], 10, IRON);
  }
  g.out.lamps.push([e.x, e.z, 5.2, e.y + 0.6]);
  g.out.smoke.push(e.p(0, 1.05, 0));
  g.out.fire.push([...e.p(0, 0.4, 0), 0]);
  sperr(g, e.p(0, 0, 0), 0.7);
  for (const a of sitz) {
    const q = e.sub(0, 0, 0, a);
    ast(g, q, [[-0.55, 0.15, 1.45, 0.16], [0.55, 0.15, 1.45, 0.155]], 9, vary(r, wc, 0.12));
    for (const k of [-1, 1]) g.arc({ at: (u, v, o) => q.p(k * (0.55 + o), 0.15 + v, 1.45 + u) }, 0, 0, 0, 0.13, 0, TAU, 8, 0, 0.008, hex(0xd2b07a));
    for (const u of [-0.28, 0.28]) {
      const p = q.p(u, 0.32, 1.45);
      bank(g, ...p, q.r + Math.PI);
    }
  }
}
// ---------- Greifvögel ----------
// Falke, Habicht, Adler, Uhu: sitzt aufrecht auf dem Ursprung, 0,5 m hoch mal s
export const VOEGEL = {
  falke: { s: 1, d: hex(0x4d5a68), b: hex(0xe9dfc9), k: hex(0x333b46) },
  turm: { s: 0.9, d: hex(0xa9663a), b: hex(0xe6cfa4), k: hex(0x8a8f9a) },
  habicht: { s: 1.15, d: hex(0x6a5a4c), b: hex(0xd9d2c4), k: hex(0x4a4038) },
  adler: { s: 1.55, d: hex(0x5a3f28), b: hex(0x7a5a38), k: hex(0xc09a5a) },
  uhu: { s: 1.3, d: hex(0x8a6a44), b: hex(0xc8a878), k: hex(0x9a7a50) },
  schnee: { s: 1.2, d: hex(0xece8de), b: hex(0xf4f1ea), k: hex(0xf0ece4) },
};
export function greif(g, F, r, { art = 'falke', haube = r.is(0.3), s = 1.15, blick = r.r(-0.9, 0.9) } = {}) {
  const V = VOEGEL[art],
    f = gross(F, s * V.s),
    d = vary(r, V.d, 0.1),
    b = vary(r, V.b, 0.06),
    eule = art === 'uhu' || art === 'schnee',
    dick = eule ? 1.2 : 1;
  ast(g, f, [[0, 0.03, -0.13, 0.03, 0.02], [0, 0.12, -0.05, 0.075 * dick, 0.06], [0, 0.25, 0, 0.1 * dick, 0.09 * dick], [0, 0.36, 0.03, 0.09 * dick, 0.085 * dick], [0, 0.42, 0.035, 0.055 * dick]], 6, d);
  g.sphere(f.p(0, 0.25, 0.04), 0.075 * dick * f.gk, 0.13 * f.gk, 0.07 * dick * f.gk, b, 0, 6, 4);
  // angelegte Flügel, Stoß
  for (const e of [-1, 1]) ast(g, f, [[e * 0.075 * dick, 0.38, 0, 0.03, 0.05], [e * 0.1 * dick, 0.24, -0.03, 0.028, 0.075], [e * 0.06, 0.02, -0.13, 0.012, 0.03]], 5, mal(d, 0.86));
  ast(g, f, [[0, 0.12, -0.1, 0.045, 0.014], [0, -0.1, -0.2, 0.055, 0.01]], 5, mal(d, 0.75));
  for (const e of [-1, 1]) {
    g.tube(f.p(e * 0.035, 0.12, 0.03), f.p(e * 0.04, 0, 0.03), 0.017 * f.gk, hex(0xd9a83a), 4);
    if (!eule) g.tube(f.p(e * 0.04, 0.02, 0.03), f.p(e * 0.05, -0.09, 0.02), 0.008 * f.gk, LEDER, 3);
  }
  const q = f.sub(0, 0.45, 0.04, blick),
    k = f.gk;
  if (haube && !eule) {
    const h = r.p([hex(0x9a2a24), hex(0x2f5a7a), hex(0x3f6b3a), hex(0x7a4a86)]);
    g.sphere(q.p(0, 0.02, 0.005), 0.062 * k, 0.062 * k, 0.066 * k, h, 0, 7, 5);
    for (const a of [-0.35, 0, 0.35]) g.tube(q.p(0, 0.07, 0), q.p(a * 0.09, 0.15, -0.02), 0.009 * k, GOLD, 3);
  } else {
    g.sphere(q.p(0, 0.02, 0), (eule ? 0.085 : 0.058) * k, (eule ? 0.08 : 0.058) * k, (eule ? 0.075 : 0.062) * k, V.k, 0, 7, 5);
    for (const e of [-1, 1]) {
      g.sphere(q.p(e * (eule ? 0.034 : 0.042), 0.03, eule ? 0.062 : 0.038), (eule ? 0.022 : 0.013) * k, (eule ? 0.022 : 0.013) * k, 0.012 * k, eule ? hex(0xe8a020) : hex(0x14110e), 0, 5, 3);
      if (art === 'uhu') g.tube(q.p(e * 0.045, 0.08, 0.02), q.p(e * 0.075, 0.16, 0), 0.014 * k, mal(d, 0.8), 3);
    }
  }
  ast(g, q, [[0, 0.015, 0.05, 0.022], [0, 0.005, 0.085, 0.015], [0, -0.028, 0.092, 0.004]], 4, art === 'falke' || eule ? hex(0x4a4640) : hex(0xe0b040));
}
export const vogelart = (r) => r.p(['falke', 'falke', 'turm', 'habicht', 'habicht', 'adler', 'uhu', 'schnee']);
// Block aus Holz mit Dorn, darauf ein Vogel. fluegelschlag: Vogel fehlt manchmal
export function block(g, e, r, o = {}) {
  const c = vary(r, PAL.wood[r.i(4)], 0.12);
  holz(g, () => {
    g.cyl(e, 0, -0.1, 0, 0.09, 0.07, 0.35, 6, mal(c, 0.8), 0, false);
    g.cyl(e, 0, 0.22, 0, 0.09, 0.19, 0.24, 9, c, 0, false);
    g.cyl(e, 0, 0.45, 0, 0.2, 0.2, 0.07, 9, r.p([hex(0x8a2e28), hex(0x3f6b3a), hex(0x35557a), hex(0xb9822f)]));
  });
  g.arc({ at: (u, v, w) => e.p(u, 0.28 + w, v) }, 0, 0, 0.17, 0.2, 0, TAU, 8, 0, 0.025, IRON);
  if (o.leer) return;
  greif(g, e.sub(0, 0.52, 0, r.r(-0.6, 0.6)), r, o);
}
// Bogensitz: gebogener Ast, in der Mitte umwickelt
export function bogensitz(g, e, r, o = {}) {
  const c = vary(r, PAL.wood[1], 0.12),
    q = (t) => [Math.cos(t * Math.PI) * 0.48, Math.sin(t * Math.PI) * 0.55 - 0.05, 0];
  ast(g, e, [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => [...q(t), 0.032]), 5, c);
  ast(g, e, [0.4, 0.5, 0.6].map((t) => [...q(t), 0.058]), 6, r.p([hex(0x8a2e28), LEDER, hex(0x3f6b3a)]));
  if (!o.leer) greif(g, e.sub(0, 0.55, 0, r.r(-0.3, 0.3)), r, o);
}
// Vogel mit offenen Schwingen, Schnabel nach +z: Rumpf und ein Flügel, der an der Schulter ansetzt. Spannweite rund 1,3 m
function flugrumpf(g, f, V) {
  ast(g, f, [[0, 0.01, -0.3, 0.02, 0.015], [0, 0.01, -0.16, 0.055, 0.05], [0, 0, 0.02, 0.08, 0.075], [0, 0.01, 0.16, 0.065, 0.06], [0, 0.03, 0.24, 0.05, 0.05], [0, 0.03, 0.3, 0.03]], 7, V.d);
  g.sphere(f.p(0, -0.025, 0.05), 0.06, 0.06, 0.16, V.b, 0, 6, 4);
  ast(g, f, [[0, 0.03, 0.29, 0.02], [0, 0, 0.35, 0.004]], 4, hex(0xe0b040));
  for (let i = -2; i < 3; i++) g.quad(f.p(i * 0.012 - 0.02, 0.012, -0.2), f.p(i * 0.012 + 0.02, 0.012, -0.2), f.p(i * 0.055 + 0.03, 0.01, -0.52 + Math.abs(i) * 0.02), f.p(i * 0.055 - 0.03, 0.01, -0.52 + Math.abs(i) * 0.02), mal(i % 2 ? V.d : V.b, 0.85), 0);
}
function flugfluegel(g, f, e, V) {
  const q = (u, v) => f.p(e * (0.05 + u * 0.68), 0.05 * Math.sin(u * 2.4), lerp(0.13 + 0.13 * Math.sin(u * 2.2) - u * u * 0.16, -0.17 - 0.03 * Math.sin(u * 3) + u * 0.06, v)),
    n = 5;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 3; j++) g.quad(q(i / n, j / 3), q((i + 1) / n, j / 3), q((i + 1) / n, (j + 1) / 3), q(i / n, (j + 1) / 3), j === 0 ? V.d : mixc(V.d, V.b, j === 1 ? 0.35 : (i % 2) * 0.35), 0);
  // Handschwingen
  for (let i = 0; i < 4; i++) {
    const a = q(1, i / 4),
      b = q(1, (i + 1) / 4),
      t = f.p(e * (0.98 - i * 0.05), 0.05, 0.0 - i * 0.1),
      t2 = f.p(e * (0.96 - i * 0.05), 0.05, -0.04 - i * 0.1);
    g.quad(a, b, t2, t, mal(V.d, 0.72), 0);
  }
}
// Ein Vogel kreist über p: ruhige Kreise, ab und zu stößt er zur Wiese (Winkel tief) hinab. Nachts schläft er
export function kreist(g, ctx, p, r, { R = 5, h = 9, art = 'falke', s = 1.9, tief = 0, stoss = 0.7, pic = [1.2, 0.4] } = {}) {
  const V = VOEGEL[art];
  if (ctx.pic) {
    const f = gross(new Frame(p[0] + pic[0], p[1] + h * 0.72, p[2] + pic[1], 0.9), s);
    f.gk = 1;
    flugrumpf(g, f, V);
    for (const e of [-1, 1]) flugfluegel(g, f, e, V);
    return;
  }
  const teil = [new G(3), new G(4), new G(5)],
    o = new Frame(),
    ph = r() * 40,
    S = { t: -1 },
    w = 0.52;
  flugrumpf(teil[0], o, V);
  flugfluegel(teil[1], o, 1, V);
  flugfluegel(teil[2], o, -1, V);
  const lage = (t) => {
    if (S.t === t) return S;
    S.t = t;
    const a = (t + ph) * w,
      runde = Math.floor((a - tief + Math.PI) / TAU),
      d = ((a - tief + Math.PI) % TAU) - Math.PI, // Abstand vom tiefsten Punkt
      k = runde % 4 === 3 ? Math.exp(-d * d * 2.2) : 0,
      dk = -4.4 * d * w * k,
      q = R * (1 + 0.12 * Math.sin(a * 0.37));
    S.x = p[0] + Math.sin(a) * q;
    S.z = p[2] + Math.cos(a) * q;
    S.y = p[1] + h * (1 - stoss * k) + 0.5 * Math.sin(a * 0.53);
    S.r = a + Math.PI / 2;
    S.n = clamp(h * stoss * dk * 0.16, -0.75, 0.75);
    S.b = -0.3 - 0.25 * k;
    const schlag = clamp(Math.sin(t * 0.55 + ph) * 3 - 1.6) * (1 - k) + (dk < -0.05 ? clamp(-dk * 2) : 0);
    S.f = 0.1 + 0.5 * k * (dk > 0 ? 1 : 0.2) + clamp(schlag) * 0.62 * Math.sin(t * 13);
    return S;
  };
  teil.forEach((L, i) =>
    g.out.anim.push({
      k: 'teil',
      g: L,
      p: [p[0], p[1] + h, p[2]],
      r: 0,
      s,
      f: (me, t, dt, v) => {
        const q = lage(t);
        me.visible = U.uNight.value < 0.55;
        me.position.set(q.x + v.x, q.y + v.y, q.z + v.z);
        me.rotation.set(q.n, q.r, q.b + (i ? (i === 1 ? q.f : -q.f) : 0));
      },
    }),
  );
}
// Ein sitzender Vogel schlägt ab und zu mit den Flügeln. e = Rahmen, in dem greif() ihn gebaut hat
export function flattert(g, ctx, e, r, art, s = 1.15) {
  if (ctx.pic) return;
  const V = VOEGEL[art],
    k = s * V.s,
    o = new Frame(),
    ph = r() * 30,
    p = e.p(0, 0.36 * k, -0.02);
  for (const q of [1, -1]) {
    const w = new G(6 + q);
    flugfluegel(w, o, q, V);
    g.out.anim.push({
      k: 'teil',
      g: w,
      p,
      r: e.r,
      s: k * 0.95,
      f: (me, t) => {
        const a = ((t + ph) % 11) / 1.7;
        me.visible = a < 1 && U.uNight.value < 0.55;
        if (me.visible) me.rotation.set(-0.85, e.r, q * (0.25 + 0.65 * Math.sin(t * 17)) * Math.sin(a * Math.PI));
      },
    });
  }
}
// ---------- Leute, die nur zusehen ----------
// Sitzende Figur aus wenigen Flächen. f auf der Bank, blickt nach +z
export function zuschauer(g, f, r) {
  const c = vary(r, r.p([...TUCH, ...TUCH, hex(0x8a7a5a), hex(0x5a6a7a)]), 0.12),
    s = r.r(0.88, 1.06),
    h = vary(r, r.p(HAUT), 0.06),
    q = f.sub(0, 0, 0, r.r(-0.35, 0.35)),
    n = r.r(-0.05, 0.12);
  // Beine und Rock, Rumpf, Kopf
  g.hex8([[-0.15, -0.42, 0.24], [0.15, -0.42, 0.24], [0.17, 0.02, -0.12], [-0.17, 0.02, -0.12], [-0.16, -0.42, 0.42], [0.16, -0.42, 0.42], [0.15, 0.16, 0.3], [-0.15, 0.16, 0.3]].map((p) => q.p(p[0] * s, p[1], p[2])), mal(c, 0.82));
  g.cyl(q, 0, 0.0, n * 0.4, 0.17 * s, 0.13 * s, 0.5 * s, 6, c);
  g.sphere(q.p(0, 0.64 * s, n), 0.1 * s, 0.12 * s, 0.1 * s, h, 0, 6, 5);
  const k = r.i(4),
    kc = r.p([...TUCH, WEISS, hex(0x4a3222)]);
  if (k === 0) g.cyl(q, 0, 0.7 * s, n, 0.17 * s, 0.03, 0.14, 7, kc);
  else if (k === 1) g.sphere(q.p(0, 0.68 * s, n - 0.025), 0.115 * s, 0.115 * s, 0.11 * s, kc, 0, 6, 4);
  else g.sphere(q.p(0, 0.68 * s, n - 0.03), 0.105 * s, 0.1 * s, 0.1 * s, vary(r, r.p([hex(0x4a3222), hex(0x7a5230), hex(0x2a211c), hex(0xb08a4a)]), 0.1), 0, 6, 4);
  const jubel = r.is(0.22);
  for (const e of [-1, 1]) g.tube(q.p(e * 0.15 * s, 0.44 * s, n * 0.8), jubel ? q.p(e * 0.3, 0.88 * s, 0.12) : q.p(e * 0.12, 0.17, 0.26), 0.045, c, 4);
}
// ---------- Kleines Haus ----------
// f Mitte auf Bodenhöhe, Tür auf der Seite +z. giebel: First läuft von vorn nach hinten
export function haus(g, ctx, f, w, d, H, st, mat, R, k, { lo = -0.4, tuer = 0.5, giebel = false, p = 1.15, hip = 0, gable = null, ov = 0.36, ox = 0.3, fen = [1, 1, 1, 1], sockel = true, offen = null, sag = 0.05, tw = 0.95, th = Math.min(2, H - 0.22), dach = {} } = {}) {
  const S = rectSides(f, w / 2, d / 2, 0),
    stein = mat === 'feld' || mat === 'stein' || mat === 'ziegel',
    q = R(k, 1),
    tu = tuer === null ? null : S[0].L * tuer;
  if (sockel) for (const m of S) mauer(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.1) }, m.L, lo, 0.24, st.sc, R(k, 2), { t: 0.36, row: 0.32, len: 0.62 });
  S.forEach((m, s) => {
    if (offen === s) return;
    const n = Math.max(1, Math.round(m.L / 1.7)),
      bw = m.L / n;
    const us = [...Array(n)].map((_, i) => (i + 0.5) * bw).filter((u) => fen[s] && !(s === 0 && tu !== null && Math.abs(u - tu) < tw / 2 + 0.55) && !ctx.hit(...m.at(u, 1.4, 0.6)));
    if (mat === 'stein' || mat === 'feld') mauer(g, m, m.L, 0, H, st.sc, R(k, 3, s), { row: mat === 'feld' ? 0.3 : 0.4, len: mat === 'feld' ? 0.45 : 0.75, rough: mat === 'feld' ? 1.1 : 0.4 });
    else B.wand(g, m, 0, H, [], st, mat, R(k, 3, s));
    if (mat === 'holz' || mat === 'putz') holz(g, () => [0, m.L].forEach((u) => g.hx(m, u - 0.08, u + 0.08, 0.05, H, -0.08, 0.11, vary(q, st.tc, 0.1))));
    holz(g, () => g.hx(m, -0.06, m.L + 0.06, H - 0.14, H, -0.05, 0.12, vary(q, st.tc, 0.1)));
    const ns = Math.max(1, Math.round((H - 0.3) / 2.3)),
      hs = H / ns;
    for (let e = 0; e < ns; e++) {
      const o = { ...m, at: (u, v, w) => m.at(u, v + e * hs, w) },
        l = e ? [...Array(n)].map((_, i) => (i + 0.5) * bw).filter((u) => (fen[s] || fen[s] === 0) && !ctx.hit(...m.at(u, 1.4 + e * hs, 0.6))) : us;
      if (mat === 'fach') P.timber(g, o, m.L, hs, [...Array(n)].map((_, i) => ({ w: bw, blank: !l.includes((i + 0.5) * bw), sill: 0.86 })), st.tc, R(k, 4, s, e), R(k, 5).i(4), s === 0 && tu !== null && !e ? { u: tu, w: tw + 0.2, h: th } : null);
      else if (e && !stein) holz(g, () => g.hx(o, -0.06, m.L + 0.06, -0.09, 0.09, -0.05, 0.12, vary(q, st.tc, 0.1)));
      l.forEach((u, i) => P.win(g, o, u, 0.9, clamp(bw * 0.42, 0.45, 0.8), clamp(hs - 1.45, 0.55, 0.95), R(k, 6, s, i, e), { frame: stein ? st.lt : st.tc, sh: stein ? 0.075 : 0, kind: stein ? 'arch' : 'rect', paint: R(k, 7).is(0.6) ? st.pt : null, box: R(k, 8, s, i, e).is(0.45), mull: stein ? 1 : null, sf: 5 }));
    }
  });
  if (tu !== null) P.door(g, S[0], tu, R(k, 9), { w: tw, h: th, paint: st.pt, frame: st.tc, stoneC: st.lt, arch: stein, step: ctx.stufe !== false });
  const RF = P.gableRoof(g, giebel ? f.sub(0, 0, 0, Math.PI / 2) : f, { L: giebel ? d : w, D: (giebel ? w : d) / 2, y: H, p, ov, ox, kind: st.rk, col: st.rc, gable: gable ?? (mat === 'fach' ? 5 : 3), hip, mat: mat === 'fach' ? 'fach' : mat === 'putz' ? 'putz' : stein ? 'stein' : 'holz', pc: mat === 'holz' ? st.wc : stein ? st.sc : st.pc, tc: st.tc, seed: it0(g) + k, winr: 0, sag, style: R(k, 5).i(4), ...dach });
  return { S, front: S[0], tu, ridge: RF.ridge, stein };
}
const it0 = (g) => g.sd | 0;

// Bauplatz mit Vorderseite zum Weg: Frame F in der Mitte, +z ist vorn, W breit, D tief
export function start(it, ctx, nr, dach, seite = 0) {
  const g = new Spar(it.seed, ctx.lo),
    R = (...a) => rng(it.seed, nr, ...a),
    weg = toPath(it, ctx),
    s = it.vs ?? (weg ? weg.s : seite),
    [W, D] = s % 2 ? [it.d, it.w] : [it.w, it.d],
    F = new Frame(it.x, ctx.y0, it.z, (it.rot || 0) + (s * Math.PI) / 2);
  g.flach = true;
  return { g, R, r: R(1), F, W, D, weg, s, st: dach && B.aussehen(it, R, dach) };
}
// Eigenes Bauteil für etwas, das sich bewegt: bau(G, Rahmen) um den Ursprung. Im Menübild steht es einfach da
export function teil(g, ctx, p, rot, bau, f, seed = 1, s = 1) {
  if (ctx.pic) {
    const e = new Frame(p[0], p[1], p[2], rot);
    bau(g, s === 1 ? e : gross(e, s));
    return;
  }
  const w = new G(seed);
  bau(w, new Frame());
  if (w.n) g.out.anim.push({ k: 'teil', g: w, p: [...p], r: rot, s, f });
}
// Gemerkte Vorderseite je Ding: Bodenfarbe und Bauplan rechnen damit gleich
const SEITE = new Map();
export const seite = (it, s) => (s === undefined ? it.vs ?? SEITE.get(it.id) ?? 0 : (it.id !== undefined && SEITE.set(it.id, s), s));
export function rahmen(it, s) {
  const [W, D] = s % 2 ? [it.d, it.w] : [it.w, it.d];
  return { F: new Frame(it.x, 0, it.z, (it.rot || 0) + (s * Math.PI) / 2), W, D };
}
// Punkte für Bodenmasken aus Punkten im Rahmen
export const flaeche = (F, l) => l.map(([x, z]) => ((p) => ({ x: p[0], z: p[2] }))(F.p(x, 0, z)));
export const kreis = (F, x, z, a, b = a, n = 20) => flaeche(F, Array.from({ length: n }, (_, i) => [x + Math.sin((i / n) * TAU) * a, z + Math.cos((i / n) * TAU) * b]));
// Festplatz auf der Wiese: s = Vorderseite. auf(x, z, a) steht auf dem Boden
export function wiese(it, ctx, nr, s) {
  const g = new Spar(it.seed, ctx.lo),
    R = (...a) => rng(it.seed, nr, ...a),
    { F, W, D } = rahmen(it, seite(it, s));
  g.flach = true;
  F.y = Math.max(ctx.h(it.x, it.z), WL - 0.1);
  return { g, R, r: R(1), F, W, D, auf: (x, z, a) => auf(ctx, F, x, z, a), top: (y) => (g.out.top = Math.max(g.out.top || 0, y)) };
}
// ---------- Zelte ----------
// Rundes Zelt in zwei Farben, vorn offen. art: 0 spitz, 1 geschweift, 2 mit Absatz
export function zelt(g, ctx, e, R, r, c1, c2, { H = lerp(1.65, 2.2, clamp(R - 1)), T = R * r.r(1.05, 1.45) + 0.3, art = r.i(3), eckig = 0, licht = true, fahne = true } = {}) {
  const n = eckig || Math.max(12, Math.round(R * 6) * 2),
    b = !eckig && r.is(0.35) ? 2 : 1,
    c = (j) => (((j / b) | 0) % 2 ? c2 : c1),
    tor = eckig ? Math.PI / n : 0.4 / R,
    un = Math.min(0, ...Array.from({ length: 6 }, (_, i) => ((p) => ctx.h(p[0], p[2]) - e.y)(e.p(Math.sin(i * 1.05) * R, 0, Math.cos(i * 1.05) * R)))),
    q = (w, y, k) => e.p(Math.sin(w) * k, y, Math.cos(w) * k);
  for (let j = 0; j < n; j++) {
    const a = lerp(tor, TAU - tor, j / n),
      d = lerp(tor, TAU - tor, (j + 1) / n);
    for (let k = 0; k < 2; k++) g.quad(q(a, lerp(un, H, k / 2), R * 1.04 - k * 0.02 * R), q(d, lerp(un, H, k / 2), R * 1.04 - k * 0.02 * R), q(d, lerp(un, H, (k + 1) / 2), R * 1.02 - k * 0.02 * R), q(a, lerp(un, H, (k + 1) / 2), R * 1.02 - k * 0.02 * R), mal(c(j), j % 2 ? 1 : 0.95), K.cloth);
  }
  // Eingang: zwei geraffte Bahnen
  for (const s of [-1, 1])
    for (let k = 0; k < 4; k++) {
      const w = (v) => 1 - 0.75 * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.62),
        y = (v) => lerp(H - 0.05, un + 0.05, v),
        p = (u, v) => e.p(Math.sin(s * tor * (1 - u * w(v) * 0.92)) * R * 1.03, y(v), Math.cos(s * tor * (1 - u * w(v) * 0.92)) * R * 1.03 + 0.05 + u * v * 0.14);
      g.quad(p(0, k / 4), p(1, k / 4), p(1, (k + 1) / 4), p(0, (k + 1) / 4), mal(s > 0 ? c1 : c2, 0.9), K.cloth);
    }
  // Dach
  const pr = art === 0 ? [[1.13, 0], [0.68, 0.36], [0.32, 0.67], [0.03, 1]] : art === 1 ? [[1.16, 0], [0.86, 0.13], [0.5, 0.34], [0.22, 0.62], [0.03, 1]] : [[1.13, 0], [0.62, 0.38], [0.62, 0.52], [0.7, 0.5], [0.34, 0.76], [0.03, 1.05]];
  for (let i = 0; i < pr.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const a = (j / n) * TAU + (eckig ? tor : 0),
        d = ((j + 1) / n) * TAU + (eckig ? tor : 0);
      g.quad(q(a, H + pr[i][1] * T, R * pr[i][0]), q(d, H + pr[i][1] * T, R * pr[i][0]), q(d, H + pr[i + 1][1] * T, R * pr[i + 1][0]), q(a, H + pr[i + 1][1] * T, R * pr[i + 1][0]), art === 2 && (i === 1 || i === 2) ? mal(c2, 0.8) : c(j), K.cloth);
    }
  zacken(g, (u) => q(u * TAU + (eckig ? tor : 0), H + 0.02, R * pr[0][0]), eckig ? n * 3 : n, 0.24, (j) => (eckig ? (j % 2 ? c1 : c2) : c(j + b)), r.i(3));
  const T_ = e.sub(0, H + pr.at(-1)[1] * T, 0);
  dreh(g, T_, [[0.07, -0.1], [0.1, 0.03], [0.04, 0.1], [0.08, 0.18], [0, 0.28]], 7, GOLD);
  if (fahne) flag(g, T_, 0, 0.12, 0, c1, r, { h: 0.95, l: 0.9, w: 0.4 });
  // Seile und Heringe
  const m = Math.max(5, Math.round(R * 4));
  for (let i = 0; i < m; i++) {
    const w = ((i + 0.5) / m) * TAU,
      s = q(w, 0, R * 1.1 + 0.6),
      y = ctx.h(s[0], s[2]);
    g.tube(q(w, H, R * 1.1), [s[0], y + 0.08, s[2]], 0.01, SEIL, 3);
    g.tube([s[0], y - 0.05, s[2]], [s[0], y + 0.15, s[2]], 0.025, PAL.wood[0], 4);
  }
  // drinnen: Teppich, Kissen, Licht
  g.cyl(e, 0, 0.015, 0, R * 0.96, R * 0.96, 0.02, 14, mal(c1, 0.55));
  for (let i = 0; i < 3; i++) g.sphere(q(2.4 + i * 0.7, 0.14, R * 0.66), 0.2, 0.12, 0.18, r.p(TUCH), 0, 7, 4);
  if (licht) B.haenger(g, e.p(0, H + 0.1, R * 0.3), 0.15, r, 3.4);
  sperr(g, e.p(0, 0, 0), R + 0.1);
  return e.y + H + T + (fahne ? 1.2 : 0.4);
}
