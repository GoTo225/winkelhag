// Detailmodus: Menschen und Tiere, die zu einem Teil gehören, dazu kleine Bausteine der Kataloge zutat-zunft.js, zutat-ritter.js und zutat-mehr.js.
// Wer hier steht, gehört fest zum Teil: er arbeitet, liest oder schläft an seinem Platz. Bewegt wird nur, was die Arbeit tut.
import * as T from './zutat-teile.js';
import { person } from './gilde-teile.js';
const { K, hex, vary, lerp, mal, ast, dreh, gross, boxMap, GOLD, DARK, LEINEN, SEIL, WEISS, TUCH, holz, auf, regt } = T;
export const STAHL = hex(0x9aa2aa),
  LEDER = hex(0x6b4528),
  STROH = hex(0xd2ad5a),
  PAPIER = hex(0xf1e8d0),
  GLUT = [hex(0xffa028), hex(0xff6a12), hex(0xffd45a)],
  HAUT = [0xe8b995, 0xc98f68, 0x8a5a3c, 0xf0cbaa, 0xdca57c].map(hex),
  HAAR = [0x4a2c1a, 0x8a5a2a, 0x2a2422, 0x9a9288, 0xb07a3a].map(hex);
// ---------- Kleine Bausteine: Maße wachsen mit dem Rahmen ----------
export const kug = (g, e, x, y, z, rx, ry, rz, c, n = 6, m = 4, k = 0) => ((q) => g.sphere(e.p(x, y, z), rx * q, ry * q, rz * q, c, k, n, m))(e.gk || 1);
export const stab = (g, e, a, b, r, c, n = 5) => g.tube(e.p(...a), e.p(...b), r * (e.gk || 1), c, n);
export const brett = (g, e, x0, x1, y0, y1, z0, z1, c) => holz(g, () => g.hx(boxMap(e), x0, x1, y0, y1, z0, z1, c));
export const klotz = (g, e, x0, x1, y0, y1, z0, z1, c, k = 0) => g.hx(boxMap(e), x0, x1, y0, y1, z0, z1, c, k);
// Rahmen aus einer Abbildung, damit auch Gekipptes Unterrahmen hat
export const rahm = (p, gk = 1, r = 0) => ({
  p,
  gk,
  r,
  sub(x, y, z, a = 0) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return rahm((X, Y, Z) => p(x + X * c + Z * s, y + Y, z - X * s + Z * c), gk, r + a);
  },
});
// um die Querachse gekippt, a > 0: nach hinten; um die Tiefe geneigt, a > 0: nach links
export const kipp = (e, a, x = 0, y = 0, z = 0) => ((c, s) => rahm((X, Y, Z) => e.p(x + X, y + Y * c + Z * s, z + Z * c - Y * s), e.gk, e.r))(Math.cos(a), Math.sin(a));
export const neige = (e, a, x = 0, y = 0, z = 0) => ((c, s) => rahm((X, Y, Z) => e.p(x + X * c - Y * s, y + X * s + Y * c, z + Z), e.gk, e.r))(Math.cos(a), Math.sin(a));
export const pfahl = (z, x, y, h, b = 0.06, c = z.S.tc) => {
  const t = z.h(x, y);
  holz(z.g, () => z.g.box(z.f, x, t - 0.25, y, b * 2, h - t + 0.25, b * 2, vary(z.r, c, 0.1)));
};
// Tisch: Platte bei y, vier Beine in die Erde
export function tisch(z, e, w, d, y = 0.76, c = z.S.wc) {
  brett(z.g, e, -w / 2, w / 2, y - 0.05, y, -d / 2, d / 2, vary(z.r, c, 0.1));
  for (const x of [-1, 1]) for (const k of [-1, 1]) brett(z.g, e, x * (w / 2 - 0.1) - 0.035, x * (w / 2 - 0.1) + 0.035, -0.3, y - 0.05, k * (d / 2 - 0.09) - 0.035, k * (d / 2 - 0.09) + 0.035, z.S.tc);
}
export function hocker(z, e, h = 0.45) {
  z.g.cyl(e, 0, h - 0.06, 0, 0.18, 0.18, 0.06, 8, vary(z.r, z.S.wc, 0.1));
  for (let i = 0; i < 3; i++) stab(z.g, e, [Math.sin(i * 2.1) * 0.2, -0.15, Math.cos(i * 2.1) * 0.2], [Math.sin(i * 2.1) * 0.11, h - 0.05, Math.cos(i * 2.1) * 0.11], 0.024, z.S.tc, 4);
}
export function becher(g, e, x, y, z, r, c = hex(0xb79a62), voll = 0) {
  const q = e.gk || 1;
  g.cyl(e, x, y, z, 0.05 * 1, 0.058, 0.13, 8, vary(r, c, 0.15));
  g.arc({ at: (u, v, o) => e.p(x + 0.055 + u, y + 0.065 + v, z + o) }, 0, 0, 0.025, 0.04, -1.7, 1.7, 5, -0.01, 0.01, mal(c, 0.9));
  if (voll) g.sphere(e.p(x, y + 0.13, z), 0.055 * q, 0.025 * q, 0.055 * q, WEISS, 0, 7, 3);
}
export function flamme(g, e, x, y, z, s, r, n = 7) {
  for (let i = 0; i < n; i++) g.leaf(e.p(x + r.r(-0.3, 0.3) * s, y + r() * 0.7 * s, z + r.r(-0.3, 0.3) * s), s * r.r(0.6, 1), [0, 1, 0], GLUT[i % 3], K.fire);
}
export function kerze(g, e, x, y, z, h = 0.14, R = 0.022) {
  g.cyl(e, x, y, z, R, R * 0.92, h, 6, hex(0xf3ead2));
  g.leaf(e.p(x, y + h + 0.03, z), 0.06, [0, 1, 0], GLUT[0], K.fire);
  g.leaf(e.p(x, y + h + 0.03, z), 0.05, [0, 1, 0], GLUT[2], K.fire);
}
// Offenes Buch, flach in e
export function buch(g, e, s = 1, c = hex(0x8f2f28)) {
  const q = rahm((x, y, z) => e.p(x * s, y * s, z * s), e.gk);
  klotz(g, q, -0.28, 0.28, 0, 0.02, -0.19, 0.19, c);
  for (const k of [-1, 1]) {
    const p = (u, v, w) => q.p(k * u, v, w);
    g.hex8([p(0, 0.02, -0.17), p(0.26, 0.02, -0.17), p(0.26, 0.02, 0.17), p(0, 0.02, 0.17), p(0, 0.05, -0.17), p(0.26, 0.065, -0.17), p(0.26, 0.065, 0.17), p(0, 0.05, 0.17)], PAPIER);
    for (let i = 0; i < 5; i++) g.quad(p(0.04, 0.058, -0.13 + i * 0.055), p(0.22, 0.069, -0.13 + i * 0.055), p(0.22, 0.069, -0.115 + i * 0.055), p(0.04, 0.058, -0.115 + i * 0.055), i ? hex(0x5a4a3a) : hex(0xa8382a), 0, null, 0.3, [0, 1, 0]);
  }
}
// ---------- Menschen ----------
// Bewegtes Stück an einer Stelle p von e, gezeichnet in der Richtung von e. hub(Zeit) = Winkel um die Querachse
export function schlaegt(z, e, p, bau, hub, achse = 'x') {
  const da = e.r - z.f.r;
  if (z.still) return bau(z.g, achse === 'x' ? kipp(e, -hub(0.4), ...p) : achse === 'z' ? neige(e, hub(0.4), ...p) : e.sub(...p, hub(0.4)));
  regt(z, e.p(...p), (g, f) => bau(g, rahm((x, y, w) => f.p(x, y, w), 1, 0)), (me, t) => {
    me.rotation.y = da + (achse === 'y' ? hub(t) : 0);
    if (achse !== 'y') me.rotation[achse] = hub(t);
  });
}
const armTeil = (g, e, a, h, s, w, c, haut) => {
  const m = [lerp(a[0], h[0], 0.5) + s * 0.07, lerp(a[1], h[1], 0.5) - 0.06, lerp(a[2], h[2], 0.5) - 0.04];
  ast(g, e, [[...a, 0.072 * w], [...m, 0.056 * w], [h[0], h[1], h[2], 0.044 * w]], 5, c, { zu: 0 });
  kug(g, e, ...h, 0.05, 0.05, 0.05, haut, 5, 3);
};
// Ein Mensch, 1.75 hoch, blickt nach +z. o: pose steh | sitz (auf 0.45) | knie | rumpf (ohne Beine), re und li Hände in stehenden Maßen (im Sitzen 0.35 tiefer),
// art: hemd | kleid | schurze | kutte | rock (Waffenrock in c und c2) | ruestung | robe, hut: haar | kappe | stroh | kapuze | haube | helm | eisenhut | feder | krone | spitz | keiner,
// schlag: { arm: 're' | 'li', hub, was(g, e) } bewegter Arm samt Werkzeug in der Hand. Liefert den Rahmen des Oberkörpers
export function mann(z, e, o = {}) {
  const { r } = z,
    g = o.g || z.g,
    pose = o.pose || 'steh',
    art = o.art || 'hemd',
    c = vary(r, o.c || r.p(TUCH), 0.08),
    c2 = o.c2 || mal(c, 0.7),
    haut = o.haut || r.p(HAUT),
    haar = o.haar || r.p(HAAR),
    beug = o.beug || 0,
    lang = art === 'kleid' || art === 'kutte' || art === 'robe',
    bein = art === 'ruestung' ? STAHL : o.hose || r.p([hex(0x5a4632), hex(0x4a4a52), hex(0x6b5a3a)]),
    schuh = art === 'ruestung' ? mal(STAHL, 0.8) : hex(0x3a2a20),
    dy = pose === 'sitz' ? -0.35 : pose === 'knie' ? -0.38 : 0,
    b = beug ? kipp(e, -beug, 0, 0.85 + dy, 0).sub(0, -0.85, 0) : e.sub(0, dy, 0);
  // Beine
  for (const s of [-1, 1]) {
    if (pose === 'rumpf') break;
    if (pose === 'steh') {
      if (!lang) ast(g, e, [[s * 0.1, 0.85, 0, 0.1], [s * 0.12, 0.45, 0.02 * s, 0.075], [s * 0.13, 0.08, 0.02 * s, 0.055]], 5, bein, { zu: 0 });
      g.box(e, s * 0.13, 0, 0.05 + 0.02 * s, 0.11, 0.09, 0.26, schuh);
    } else if (pose === 'sitz') {
      ast(g, e, [[s * 0.1, 0.52, -0.02, 0.1], [s * 0.13, 0.53, 0.36, lang ? 0.11 : 0.08], [s * 0.13, 0.3, 0.41, lang ? 0.12 : 0.065], [s * 0.13, 0.08, 0.4, lang ? 0.13 : 0.055]], 5, lang ? mal(c, 0.95) : bein, { zu: 0 });
      g.box(e, s * 0.13, 0, 0.45, 0.11, 0.09, 0.26, schuh);
    } else {
      const v = s > 0 ? 1 : 0; // ein Knie am Boden, eins aufgestellt
      ast(g, e, v ? [[0.1, 0.47, 0, 0.1], [0.13, 0.48, 0.34, 0.078], [0.13, 0.08, 0.34, 0.055]] : [[-0.1, 0.47, 0, 0.1], [-0.12, 0.09, 0.06, 0.08], [-0.12, 0.07, -0.32, 0.055]], 5, lang ? mal(c, 0.95) : bein, { zu: 0 });
      g.box(e, s * 0.13, 0, v ? 0.38 : -0.36, 0.11, 0.09, v ? 0.26 : 0.12, schuh);
    }
  }
  // Rumpf mit Rock oder Kutte
  const f = (i, j, n) => (art === 'rock' ? (j < n / 2 ? c : c2) : art === 'ruestung' ? vary(r, STAHL, 0.05) : c),
    unten = pose !== 'steh' ? [[0.17, 0.82], [0.19, 0.95]] : lang ? [[0.3, 0.05], [0.24, 0.55], [0.19, 0.95]] : [[art === 'rock' ? 0.25 : 0.22, art === 'rock' ? 0.52 : 0.68], [0.18, 0.95]],
    prof = [...unten, [0.205, 1.24], [0.185, 1.38], [0.07, 1.44], [0.055, 1.52]],
    N = 9;
  dreh(g, b, prof, N, (i, j) => (i === prof.length - 2 ? (art === 'ruestung' || o.kragen ? mal(STAHL, 0.7) : haut) : f(i, j, N)), { qz: 0.74 * (o.dick || 1), qx: o.dick || 1 });
  g.cyl(b, 0, 0.93, 0, 0.19 * (o.dick || 1), 0.19 * (o.dick || 1), 0.055, 9, o.gurt || (art === 'kutte' ? SEIL : hex(0x4a3020)), 0, false);
  if (art === 'schurze') {
    const y = pose === 'steh' ? 0.5 : 0.84;
    for (const [w0, w1, v0, v1, o0, o1] of [[0.17, 0.15, y, 1.0, 0.2, 0.16], [0.15, 0.1, 1.0, 1.32, 0.16, 0.165]]) g.quad(b.p(-w0, v0, o0), b.p(w0, v0, o0), b.p(w1, v1, o1), b.p(-w1, v1, o1), o.schurz || LEINEN);
  }
  if (art === 'rock' && o.zeichen) o.zeichen(g, { at: (u, v, w) => b.p(u, 1.17 + v, 0.158 + w) }, 0.13);
  // Kopf
  const kf = b.sub(...[0, 0, 0], o.blick || 0),
    nick = o.nick || 0,
    h = nick ? kipp(kf, -nick, 0, 1.5, 0).sub(0, -1.5, 0) : kf,
    hut = o.hut || r.p(['haar', 'kappe', 'stroh', 'haar']);
  kug(g, h, 0, 1.61, 0.01, 0.092, 0.115, 0.098, haut, 7, 5);
  if (hut !== 'helm') {
    kug(g, h, 0, 1.595, 0.108, 0.015, 0.024, 0.018, mal(haut, 0.94), 3, 3);
    for (const s of [-1, 1]) o.schlaf ? klotz(g, h, s * 0.036 - 0.016, s * 0.036 + 0.016, 1.622, 1.628, 0.09, 0.104, DARK) : kug(g, h, s * 0.036, 1.63, 0.095, 0.011, 0.013, 0.008, DARK, 4, 2);
    if (o.bart) ast(g, h, [[0, 1.575, 0.075, 0.062, 0.035], [0, 1.5, 0.1, 0.055, 0.035], [0, 1.4, 0.11, 0.015]], 6, haar);
  }
  if (['haar', 'kappe', 'stroh', 'feder', 'krone', 'spitz'].includes(hut)) kug(g, h, 0, 1.64, -0.028, 0.101, 0.105, 0.1, haar, 6, 4);
  if (lang && art === 'kleid' && hut === 'haar') kug(g, h, 0, 1.62, -0.125, 0.055, 0.06, 0.05, haar, 6, 4);
  if (hut === 'kappe') dreh(g, h, [[0.112, 1.66], [0.115, 1.7], [0.06, 1.76], [0, 1.77]], 9, o.hc || mal(c, 0.75));
  else if (hut === 'stroh') {
    g.cyl(h, 0, 1.675, 0, 0.21, 0.2, 0.02, 10, STROH);
    g.cyl(h, 0, 1.695, 0, 0.112, 0.085, 0.09, 9, STROH);
  } else if (hut === 'feder') {
    dreh(g, h, [[0.15, 1.67], [0.155, 1.695], [0.11, 1.7], [0.115, 1.76], [0, 1.78]], 10, o.hc || c2);
    ast(g, h, [[0.1, 1.71, -0.02, 0.012], [0.15, 1.83, -0.08, 0.028, 0.012], [0.13, 1.92, -0.2, 0.004]], 4, WEISS);
  } else if (hut === 'kapuze') dreh(g, h, [[0.16, 1.43], [0.135, 1.56], [0.128, 1.67], [0.08, 1.75], [0, 1.77]], 10, mal(c, 0.88), { z: -0.045 });
  else if (hut === 'haube') kug(g, h, 0, 1.65, -0.02, 0.118, 0.112, 0.112, o.hc || LEINEN, 7, 4);
  else if (hut === 'spitz') {
    g.cyl(h, 0, 1.68, 0, 0.21, 0.2, 0.018, 11, o.hc || c);
    ast(g, h, [[0, 1.69, 0, 0.112], [0, 1.84, -0.01, 0.07], [0.02, 1.96, -0.05, 0.035], [0.05, 2.02, -0.12, 0.006]], 8, o.hc || c);
  } else if (hut === 'krone') {
    g.cyl(h, 0, 1.7, 0, 0.102, 0.108, 0.045, 10, GOLD, 0, false);
    for (let i = 0; i < 6; i++) g.cyl(h, Math.sin(i * 1.047) * 0.104, 1.74, Math.cos(i * 1.047) * 0.104, 0.024, 0.003, 0.06, 4, GOLD, 0, false);
  } else if (hut === 'eisenhut') {
    dreh(g, h, [[0.19, 1.655], [0.12, 1.69], [0.115, 1.73], [0.06, 1.79], [0, 1.8]], 11, vary(r, STAHL, 0.05));
    dreh(g, h, [[0.125, 1.44], [0.11, 1.55], [0.112, 1.64]], 9, mal(STAHL, 0.62), { z: -0.02 });
  } else if (hut === 'helm') helm(g, h.sub(0, 1.5, 0), r, o.zier || c);
  // Arme, einer davon vielleicht in Bewegung
  const w = art === 'kutte' || art === 'robe' ? 1.3 : 1,
    ac = art === 'ruestung' ? STAHL : art === 'rock' ? mal(STAHL, 0.72) : art === 'schurze' ? o.arm || LEINEN : c;
  for (const [n, s] of [['re', 1], ['li', -1]]) {
    const a = [s * 0.2, 1.33, 0],
      ha = o[n] || [s * 0.27, 0.93, 0.08];
    if (o.schlag?.arm === n && !beug) {
      schlaegt(z, b, a, (g, q) => {
        const t = [ha[0] - a[0], ha[1] - a[1], ha[2] - a[2]];
        armTeil(g, q, [0, 0, 0], t, s, w, ac, haut);
        o.schlag.was?.(g, q.sub(...t));
      }, o.schlag.hub, o.schlag.achse);
    } else armTeil(g, b, a, ha, s, w, ac, haut);
    if (art === 'ruestung') kug(g, b, s * 0.21, 1.36, 0, 0.1, 0.085, 0.1, STAHL, 7, 5);
  }
  return b;
}
export const kind = (z, e, s, o) => mann(z, gross(e, s), o);
// Topfhelm mit Sehschlitz und Zier, Hals bei y = 0
export function helm(g, e, r, c = GOLD, o = {}) {
  const k = o.c || vary(r, STAHL, 0.05);
  if (o.art === 'nasal') {
    dreh(g, e, [[0.115, 0.08], [0.115, 0.16], [0.08, 0.26], [0, 0.31]], 10, k);
    klotz(g, e, -0.014, 0.014, 0.04, 0.17, 0.1, 0.125, k);
    g.cyl(e, 0, 0.13, 0, 0.12, 0.12, 0.03, 10, GOLD, 0, false);
    return;
  }
  if (o.art === 'huelle') dreh(g, e, [[0.19, 0.12], [0.12, 0.155], [0.115, 0.2], [0.06, 0.27], [0, 0.28]], 11, k);
  else {
    dreh(g, e, [[0.1, -0.04], [0.128, 0.03], [0.128, 0.17], [0.09, 0.26], [0, 0.29]], 11, k, { qz: 1.06 });
    klotz(g, e, -0.09, 0.09, 0.12, 0.14, 0.09, 0.139, DARK);
    klotz(g, e, -0.013, 0.013, -0.02, 0.2, 0.09, 0.145, GOLD);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) kug(g, e, s * (0.035 + i * 0.022), 0.04 - (i % 2) * 0.025, 0.125 - i * 0.012, 0.007, 0.007, 0.007, DARK, 4, 2);
  }
  if (c) ast(g, e, [[0, 0.25, 0.02, 0.018], [0, 0.38, -0.02, 0.05, 0.028], [0, 0.4, -0.12, 0.055, 0.03], [0, 0.26, -0.21, 0.035, 0.022], [0, 0.12, -0.22, 0.006]], 6, c);
}
// ---------- Tiere ----------
// Vierbeiner. o: c Fell, b Bauch und Schnauze, L halbe Länge, H Höhe des Rumpfs, R Dicke, hals [y, z] vom Widerrist, k Kopfgröße, sn Schnauze, ohr, horn, schweif: quaste | stummel | busch | ringel | hoch, bein Dicke, steht false: liegt
export function vier(g, e, r, o) {
  const { L = 0.5, H = 0.75, R = 0.2, k = 0.12, sn = 0.2, hals = [0.35, 0.3], b = mal(o.c, 1.15), c = o.c, bein = R * 0.3, d = mal(o.c, 0.7) } = o,
    y = o.liegt ? R * 1.05 : H,
    F = () => vary(r, c, 0.05);
  ast(g, e, [[0, y + R * 0.05, -L, R * 0.45, R * 0.5], [0, y + R * 0.1, -L * 0.72, R * 0.95, R], [0, y, 0, R, R * 1.05], [0, y + R * 0.1, L * 0.65, R * 0.9, R], [0, y + R * 0.2, L, R * 0.5, R * 0.6]], 8, F);
  const hx = o.dreh || 0,
    K_ = [hx * 0.6, y + hals[0], L * 0.9 + hals[1]];
  if (hals[0] > 0.05) ast(g, e, [[0, y + R * 0.3, L * 0.7, R * 0.72, R * 0.85], [hx * 0.3, y + hals[0] * 0.6, L * 0.8 + hals[1] * 0.6, k * 1.0, k * 1.25], [...K_, k * 0.85]], 7, F);
  const q = e.sub(...K_, hx * 1.6),
    n = o.nick ?? 0.35;
  ast(g, q, [[0, k * 0.1, -k * 0.7, k * 0.7], [0, 0, k * 0.1, k, k * 1.05], [0, -sn * n * 0.6, k * 0.7 + sn * 0.45, k * 0.66, k * 0.62], [0, -sn * n, k * 0.7 + sn, k * 0.5, k * 0.45]], 7, (i) => (i > 1 ? b : c));
  if (o.ruessel) g.cyl({ p: (x, v, w) => q.p(x, -sn * n + w, k * 0.7 + sn + v), gk: 1 }, 0, 0, 0, k * 0.46, k * 0.46, 0.02, 7, hex(0xd88a86));
  else kug(g, q, 0, -sn * n + k * 0.12, k * 0.75 + sn, k * 0.25, k * 0.18, k * 0.16, DARK, 5, 3);
  for (const s of [-1, 1]) {
    kug(g, q, s * k * 0.72, k * 0.28, k * 0.55, k * 0.13, k * 0.15, k * 0.1, DARK, 5, 3);
    const l = o.ohr || k,
      [x, v] = o.haengt ? [1.5, -0.35] : o.quer ? [1.5, 0.35] : [0.6, 1];
    ast(g, q, [[s * k * 0.5, k * 0.6, -k * 0.1, k * 0.24], [s * (k * 0.5 + l * 0.32 * x), k * 0.6 + l * 0.5 * v, -k * 0.15, k * 0.3, k * 0.14], [s * (k * 0.5 + l * 0.4 * x), k * 0.6 + l * v, 0, 0.004]], 5, d);
    if (o.horn) ast(g, q, [[s * k * 0.3, k * 0.8, 0, k * 0.17], [s * k * 0.55, k * 0.8 + o.horn * 0.7, -o.horn * 0.35, k * 0.12], [s * k * 0.8, k * 0.8 + o.horn * 0.75, -o.horn * 0.95, 0.005]], 5, hex(0xb8a888));
    // Beine
    for (const [zz, h] of [[-L * 0.68, 1], [L * 0.62, 0]]) {
      const x0 = s * R * 0.55,
        v0 = o.schritt ? (s * (h ? -1 : 1) * o.schritt) : 0;
      if (o.liegt) ast(g, e, [[x0 * 1.5, y * 0.7, zz, bein * 1.8, bein * 2], [x0 * 1.9, bein, zz + (h ? 0.12 : 0.05), bein * 1.2], [x0 * 1.6, bein * 0.9, zz + R * 1.2 + 0.08, bein]], 5, F());
      else {
        ast(g, e, [[x0, y - R * 0.2, zz, bein * 1.9, bein * 2.3], [x0, y * 0.5, zz + (h ? -0.05 : 0.02) + v0 * 0.5, bein * 1.05], [x0, 0.05, zz + v0, bein * 0.85]], 6, F, { zu: 0 });
        g.cyl(e, x0, 0, zz + v0 + bein * 0.2, bein * 1.25, bein * 0.95, 0.06, 6, d);
      }
    }
  }
  if (o.bart) ast(g, q, [[0, -sn * n - k * 0.3, k * 0.5 + sn * 0.7, k * 0.2], [0, -sn * n - k * 1.3, k * 0.4 + sn * 0.6, 0.005]], 4, d);
  const S = o.schweif || 'quaste',
    y1 = y + R * 0.3;
  if (S === 'busch') ast(g, e, [[0, y1, -L * 0.95, R * 0.25], [0, y1 - 0.02, -L * 1.25, R * 0.55], [0, y1 - R * 0.3, -L * 1.7, R * 0.6], [0, y1 - R * 0.5, -L * 2.05, 0.01]], 6, (i) => (i === 2 ? WEISS : c));
  else if (S === 'stummel') ast(g, e, [[0, y1, -L * 0.95, R * 0.25], [0, y1 + R * 0.5, -L * 1.12, 0.01]], 5, b);
  else if (S === 'hoch') ast(g, e, [[0, y1, -L * 0.95, R * 0.28], [0, y1 + R * 1.1, -L * 1.25, R * 0.25], [0, y1 + R * 2.3, -L * 1.2, 0.008]], 5, c); // Hund, der sich freut
  else if (S === 'ringel') {
    const P0 = [];
    for (let i = 0; i <= 6; i++) P0.push([Math.sin(i * 1.3) * R * 0.22, y1 + Math.cos(i * 1.3) * R * 0.22, -L - i * R * 0.07, R * 0.08]);
    ast(g, e, P0, 4, c);
  } else ast(g, e, [[0, y1, -L * 0.97, R * 0.14], [0, y * 0.75, -L * 1.12, R * 0.1], [0, y * 0.5, -L * 1.1, R * 0.2], [0, y * 0.3, -L * 1.08, 0.005]], 5, (i) => (i > 0 ? d : c));
  return { kopf: q, y, L, R };
}
const GRAU = hex(0x8d8478);
export const esel = (g, e, r, o = {}) => vier(g, e, r, { c: o.c || r.p([GRAU, hex(0x6e5c4c), hex(0xa39684)]), b: hex(0xe4dccc), L: 0.52, H: 0.82, R: 0.23, hals: [0.42, 0.26], k: 0.13, sn: 0.24, ohr: 0.3, nick: 0.75, bein: 0.055, ...o });
export const ziege = (g, e, r, o = {}) => vier(g, e, r, { c: r.p([hex(0xe9e2d4), hex(0x8a6a4a), hex(0x4a403a)]), L: 0.34, H: 0.5, R: 0.15, hals: [0.3, 0.16], k: 0.085, sn: 0.12, ohr: 0.13, quer: 1, horn: 0.2, bart: 1, schweif: 'stummel', bein: 0.036, nick: 0.6, ...o });
export const schwein = (g, e, r, o = {}) => vier(g, e, r, { c: r.p([hex(0xe0a69a), hex(0xe8b8aa), hex(0xc98f84)]), L: 0.42, H: 0.36, R: 0.22, hals: [0.03, 0.05], k: 0.15, sn: 0.09, ohr: 0.12, haengt: 1, ruessel: 1, schweif: 'ringel', bein: 0.05, ...o });
export const fuchs = (g, e, r, o = {}) => vier(g, e, r, { c: vary(r, hex(0xc8642a), 0.08), b: hex(0xf0e4d4), L: 0.27, H: 0.27, R: 0.095, hals: [0.13, 0.08], k: 0.07, sn: 0.09, ohr: 0.1, schweif: 'busch', bein: 0.026, nick: 0.4, ...o });
export const reh = (g, e, r, o = {}) => vier(g, e, r, { c: vary(r, hex(0xa8703e), 0.08), b: hex(0xe6d2b4), L: 0.4, H: 0.68, R: 0.16, hals: [0.42, 0.16], k: 0.085, sn: 0.14, ohr: 0.17, quer: 1, schweif: 'stummel', bein: 0.034, nick: 0.5, ...o });
// Ente, s Größe; kueken: gelb und klein
export function ente(g, e0, r, s = 1, art = r.p(['braun', 'erpel'])) {
  const e = gross(e0, s),
    c = art === 'kueken' ? hex(0xf0cf5a) : art === 'weiss' ? hex(0xf4f0e6) : art === 'erpel' ? hex(0xb8b0a4) : hex(0x8a6a48),
    k = art === 'erpel' ? hex(0x2a5f48) : c;
  ast(g, e, [[0, 0.17, -0.2, 0.012], [0, 0.13, -0.13, 0.055, 0.05], [0, 0.12, 0, 0.085, 0.08], [0, 0.14, 0.09, 0.055, 0.065], [0, 0.17, 0.12, 0.02]], 6, () => vary(r, c, 0.07));
  ast(g, e, [[0, 0.15, 0.09, 0.045], [0, 0.23, 0.115, 0.032], [0, 0.285, 0.125, 0.045], [0, 0.29, 0.165, 0.02]], 5, k);
  ast(g, e, [[0, 0.283, 0.155, 0.026, 0.016], [0, 0.272, 0.225, 0.026, 0.007]], 5, hex(0xe0a030));
  for (const x of [-1, 1]) {
    kug(g, e, x * 0.036, 0.3, 0.145, 0.008, 0.009, 0.008, DARK, 4, 3);
    kug(g, e, x * 0.075, 0.14, -0.02, 0.02, 0.05, 0.1, mal(c, 0.85), 5, 3);
    klotz(g, e, x * 0.04 - 0.025, x * 0.04 + 0.025, 0, 0.012, -0.01, 0.06, hex(0xe08a2a));
    stab(g, e, [x * 0.04, 0.01, 0], [x * 0.04, 0.07, 0], 0.01, hex(0xe08a2a), 3);
  }
}
export function maus(g, e0, r, s = 1, c = r.p([hex(0x9a8f84), hex(0x7a6a5a), hex(0xb8a890)]), steht = 0) {
  const e = gross(e0, s),
    q = steht ? kipp(e, 0.9, 0, 0.03, -0.03) : e;
  ast(g, q, [[0, 0.03, -0.06, 0.012], [0, 0.045, -0.02, 0.042], [0, 0.05, 0.03, 0.034], [0, 0.052, 0.055, 0.02]], 6, c);
  const h = steht ? e.sub(0, 0.12, 0.0) : e.sub(0, 0.06, 0.055);
  ast(g, h, [[0, 0, -0.02, 0.015], [0, 0.002, 0.01, 0.03], [0, -0.008, 0.05, 0.006]], 6, c);
  kug(g, h, 0, -0.007, 0.052, 0.007, 0.006, 0.006, hex(0xd88a86), 4, 2);
  for (const x of [-1, 1]) {
    kug(g, h, x * 0.027, 0.03, -0.004, 0.02, 0.021, 0.006, hex(0xd8a49a), 6, 3);
    kug(g, h, x * 0.015, 0.01, 0.033, 0.005, 0.006, 0.005, DARK, 4, 2);
    kug(g, e, x * 0.022, 0.008, 0.02, 0.012, 0.008, 0.02, hex(0xd8a49a), 4, 2);
  }
  ast(g, e, [[0, 0.02, -0.06, 0.008], [0.04, 0.01, -0.12, 0.006], [0.02, 0.012, -0.19, 0.003]], 4, hex(0xd8a49a));
}
export { T, person };
