// Schreibt schrift/: die Schrift des Spiels und den Namenszug als Bild. Nach einer Änderung hier oder in src/namenszug.js: node tools/schrift.mjs
// Serifenlose Schrift für das Spiel, ganz gezeichnet aus Federstrichen. Schäfte schwingen leicht ein, Punkte sind Rauten wie von der Breitfeder
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { namenszug } from '../src/namenszug.js';
import { Weg, zug, eckig, kurve } from '../src/strich.js';
const X = 500, C = 690, A = 750, D = -205, o = 10;
export function schrift(s, h) {
  const hs = s / 2, F = { a: hs, b: h / 2, w: 0.14 }, bd = (s - 88) / 40, G = new Map(), W0 = 432 + bd * 34;
  const w = () => new Weg(), fein = (k0, k1, bis = 0.35) => (t) => { const f = t < bis ? k0 + (1 - k0) * (t / bis) : t > 1 - bis ? k1 + (1 - k1) * ((1 - t) / bis) : 1; return { a: hs * f, b: (h / 2) * (0.35 + 0.65 * f), w: 0.14 }; };
  const Z = (weg, f = F) => zug(weg, f);
  const stamm = (x, y0, y1, dach = 0) => { const a = hs * 1.05, m = hs * 0.93, y = (y0 + y1) / 2, k = (X, Y, e, ty = 1) => ({ x: X, y: Y, tx: 0, ty, eck: e }); return [[k(x - a, y0, 1), k(x + a, y0, 0), k(x + m, y, 0), k(x + a, y1, 0), k(x - a, y1 - dach, 1), k(x - m, y, 0, -1)]].map((l) => { l[1].tx = -0.03; l[3].tx = 0.03; l[4].tx = 0.03; l[4].ty = -1; l[4].eck = 0; l[0].tx = 0.03; l[0].ty = -1; l[0].eck = 0; l[1].eck = 0; return l; }).map((l) => { /* waagerechte Enden bleiben gerade */ l[0].kante = 1; l[3].kante = 1; return l; }); };
  const balken = (x0, x1, y, d = h) => eckig([[x0, y - d / 2], [x1, y - d / 2], [x1, y + d / 2], [x0, y + d / 2]]);
  const schraeg = (x0, y0, x1, y1, k = 1) => { const b = (hs * k * Math.hypot(x1 - x0, y1 - y0)) / Math.abs(y1 - y0); return eckig([[x0 - b, y0], [x0 + b, y0], [x1 + b, y1], [x1 - b, y1]]); };
  const ring = (cx, cy, rx, ry) => zug(w().A(cx, cy, rx - hs, ry - h / 2, 0, 360), F, true);
  const raute = (x, y, r = s * 0.7) => eckig([[x - r, y + r * 0.06], [x - r * 0.06, y - r], [x + r, y - r * 0.06], [x + r * 0.06, y + r]]);
  const spiegel = (K, m) => K.map((l) => l.map((p) => ({ ...p, x: m - p.x, tx: p.tx, ty: -p.ty })).reverse());
  const drehe = (K, m, n) => K.map((l) => l.map((p) => ({ ...p, x: m - p.x, y: n - p.y })));
  const g = (c, K, l = 1, r = 1, breit) => G.set(c, { K: K.flat(), l, r, breit });
  const T = X + o - h / 2, B = -o + h / 2;
  const bauch = (W, top = X) => { const x = W - hs, m = W * 0.55, t = top + o - h / 2; return Z(w().M(hs + 6, top - 150).C(hs + 20, top - 70, m - 95, t, m, t).C(m + 105, t, x, top - 95, x, top / 2).C(x, 95, m + 105, B, m, B).C(m - 95, B, hs + 20, 70, hs + 6, 150), fein(0.5, 0.5, 0.18)); };
  const bogen = (W, x0 = hs) => { const x = x0 + W - s, m = x0 + W * 0.5; return Z(w().M(x0 + 6, X - 185).C(x0 + 24, X - 80, m - 85, T, m, T).C(m + 90, T, x, X - 78, x, X - 205).L(x, 0), (t) => { const f = Math.min(1, 0.5 + t * 1.5); return { a: hs * f * (t > 0.95 ? 1.03 : 1), b: (h / 2) * (0.35 + 0.65 * f), w: 0.14 }; }); };
  const rund = (W, H, y = 0) => ring(W / 2, H / 2 + y, W / 2, H / 2 + o);
  const Wb = W0 + 26;
  // ---------- klein ----------
  { const W = 408 + bd * 34, x = W - hs, m = W * 0.5; g('a', [Z(w().M(x, 0).L(x, X - 185).C(x, X - 60, m + 85, T, m + 2, T).C(m - 60, T, 100, X - 34, 62, X - 66), (t) => ({ a: hs * (t > 0.85 ? 0.94 : 1), b: h / 2, w: 0.14 })), Z(w().M(x, X * 0.585).C(x - 150, X * 0.585, hs - 2, X * 0.52, hs - 2, X * 0.27).C(hs - 2, 50, 95, B, m - 38, B).C(m + 50, B, x - 14, 60, x - 4, 150), fein(0.75, 0.5, 0.2))], 0.6, 1); }
  g('b', [stamm(hs, 0, A, 16), bauch(Wb)], 1, 0.55);
  g('d', [stamm(Wb - hs, 0, A, 16), spiegel(bauch(Wb), Wb)], 0.55, 1);
  g('p', [stamm(hs, D, X, 14), bauch(Wb)], 1, 0.55);
  g('q', [stamm(Wb - hs, D, X, 0), spiegel(bauch(Wb), Wb)], 0.55, 1);
  { const W = 400 + bd * 20, c = 240 + bd * 12; g('c', [Z(w().A(c, X / 2, c - hs, X / 2 + o - h / 2, 48, 312))], 0.55, 0.3); }
  { const W = 462 + bd * 28, c = W / 2; g('e', [Z(w().A(c, X / 2, c - hs, X / 2 + o - h / 2, 3, 316)), balken(hs, W - hs * 0.55, X * 0.5 + 4, h * 0.86)], 0.55, 0.45); }
  g('f', [Z(w().M(150, 0).L(150, A - 165).C(150, A - 60, 190, A - h / 2 + 6, 262, A - h / 2 + 6).C(290, A - h / 2 + 6, 306, A - h / 2 + 2, 322, A - h / 2 - 6)), balken(20, 298, X - h / 2)], 0.25, 0.05);
  { const x = Wb - hs; g('g', [spiegel(bauch(Wb), Wb), Z(w().M(x, X).L(x, 10).C(x, -110, x - 80, D + h / 2 - 6, Wb * 0.45, D + h / 2 - 6).C(150, D + h / 2 - 6, 95, D + h / 2 + 8, 58, D + h / 2 + 26))], 0.55, 1); }
  g('h', [stamm(hs, 0, A, 16), bogen(W0)], 1, 0.95);
  g('ı', [stamm(hs, 0, X, 14)], 1, 1); g('i', [stamm(hs, 0, X, 14), raute(hs, 652)], 1, 1);
  g('j', [Z(w().M(150, X).L(150, -40).C(150, -140, 112, D + h / 2 - 4, 40, D + h / 2 - 4).L(18, D + h / 2 - 2)), raute(150, 652)], -0.2, 1);
  { const W = 415 + bd * 36; g('k', [stamm(hs, 0, A, 16), schraeg(s * 0.95, X * 0.4, W - hs * 1.2, X, 0.86), schraeg(W - hs * 1.02, 0, s + 82, X * 0.6, 1)], 1, 0.15); }
  g('l', [stamm(hs, 0, A, 16)], 1, 1);
  { const W = 398 + bd * 30; g('m', [stamm(hs, 0, X, 14), bogen(W), bogen(W, hs + W - s)], 1, 0.95); }
  g('n', [stamm(hs, 0, X, 14), bogen(W0)], 1, 0.95);
  g('o', [rund(480 + bd * 28, X)], 0.55, 0.55);
  g('r', [stamm(hs, 0, X, 14), Z(w().M(hs + 6, X - 200).C(hs + 26, X - 80, 165, T + 2, 250, T + 2).C(272, T + 2, 286, T, 300, T - 5), (t) => { const f = Math.min(1, 0.5 + t); return { a: hs * f, b: (h / 2) * (0.4 + 0.6 * f), w: 0.14 }; })], 1, 0.05);
  const S = (W, H, y0 = 0) => { const l = hs + 8, r = W - hs - 4, t = H + o - h / 2, m = W / 2; return Z(w().M(r - 16, H - H * 0.13).C(r - 60, t - 14, m + 50, t, m + 4, t).C(l + 60, t, l, H * 0.9, l, H * 0.735).C(l, H * 0.58, l + 60, H * 0.545, m, H * 0.5).C(r - 55, H * 0.455, r, H * 0.41, r, H * 0.262).C(r, H * 0.1, r - 70, B, m - 6, B).C(m - 70, B, l + 40, B + 12, l - 10, H * 0.125)); };
  g('s', [S(382 + bd * 30, X)], 0.45, 0.45);
  g('t', [Z(w().M(140, X + 132).L(140, 150).C(140, 60, 168, B, 236, B).C(262, B, 282, B + 4, 300, B + 12)), balken(14, 288, X - h / 2)], 0.2, 0.3);
  g('u', [drehe(bogen(W0), W0, X), stamm(W0 - hs, 0, X, 0)], 0.95, 1);
  { const W = 450 + bd * 40, q = hs * 1.12; const v = [schraeg(W / 2, 0, q, X, 1), schraeg(W / 2, 0, W - q, X, 0.92)]; g('v', v, 0.1, 0.1); g('y', [schraeg(W / 2 + 4, 0, q, X, 1), Z(w().M(W - q, X).L(W / 2 + 8, -20).C(W / 2 - 26, -120, W / 2 - 74, D + h / 2 - 2, 96, D + h / 2 - 2), { a: hs * 0.94, b: h / 2, w: 0.14 })], 0.1, 0.1); }
  { const W = 700 + bd * 60, q = hs * 1.08, d = (W - 2 * q) / 4; g('w', [schraeg(q + d, 0, q, X, 1), schraeg(q + d, 0, q + 2 * d, X, 0.86), schraeg(q + 3 * d, 0, q + 2 * d, X, 1), schraeg(q + 3 * d, 0, W - q, X, 0.92)], 0.1, 0.1); }
  { const W = 440 + bd * 40, q = hs * 1.25; g('x', [schraeg(W - q, 0, q, X, 1), schraeg(q, 0, W - q, X, 0.9)], 0.1, 0.1); }
  const zz = (W, H) => [balken(18, W - 10, H - h / 2), balken(10, W, h / 2), schraeg(hs * 1.35 + 8, h * 0.6, W - hs * 1.4 - 8, H - h * 0.6, 0.98)];
  g('z', zz(396 + bd * 30, X), 0.35, 0.35);
  { const W = 448 + bd * 34, x = W - hs, t = A + 4 - h / 2; g('ß', [Z(w().M(hs, 0).L(hs, A - 195).C(hs, A - 62, 118, t, 208, t).C(308, t, x - 42, A - 62, x - 42, A - 158).C(x - 42, A - 268, 246, A - 276, 246, A - 352).C(246, A - 430, x, A - 440, x, 172).C(x, 62, x - 62, B, 268, B).C(236, B, 208, B + 6, 184, B + 18))], 1, 0.5); }
  // ---------- groß ----------
  const Ac = () => { const W = 610 + bd * 40, q = hs * 1.12; return { W, K: [schraeg(q, 0, W / 2, C, 0.95), schraeg(W - q, 0, W / 2, C, 1.04), balken(W * 0.24, W * 0.76, C * 0.27, h * 0.9)] }; };
  g('A', Ac().K, 0.1, 0.1);
  const buch = (x, y0, y1, xs = hs) => { const r = (y1 - y0) / 2, xe = x - hs, k = Math.min(r * 1.35, xe - xs - 40); return Z(w().M(xs, y1 - h / 2).L(xe - k, y1 - h / 2).C(xe - k * 0.38, y1 - h / 2, xe, y1 - r * 0.42, xe, (y0 + y1) / 2).C(xe, y0 + r * 0.42, xe - k * 0.38, y0 + h / 2, xe - k, y0 + h / 2).L(xs, y0 + h / 2)); };
  g('B', [stamm(hs, 0, C), buch(470 + bd * 34, C * 0.525 - h / 2, C), buch(510 + bd * 36, 0, C * 0.525 + h / 2)], 1, 0.5);
  { const c = 330 + bd * 14; g('C', [Z(w().A(c, C / 2, c - hs, C / 2 + o - h / 2, 47, 313))], 0.55, 0.3); g('G', [Z(w().A(c, C / 2, c - hs, C / 2 + o - h / 2, 47, 318)), stamm(c * 2 - hs - 46, 70, C * 0.46), balken(c + 60, c * 2 - 46, C * 0.46 - h / 2)], 0.55, 0.85); }
  g('D', [stamm(hs, 0, C), buch(610 + bd * 30, 0, C)], 1, 0.55);
  g('E', [stamm(hs, 0, C), balken(hs, 432, C - h / 2), balken(hs, 400, C * 0.525), balken(hs, 442, h / 2)], 1, 0.35);
  g('F', [stamm(hs, 0, C), balken(hs, 430, C - h / 2), balken(hs, 392, C * 0.5)], 1, 0.2);
  { const W = 590 + bd * 36; g('H', [stamm(hs, 0, C), stamm(W - hs, 0, C), balken(hs, W - hs, C * 0.525)], 1, 1); g('N', [stamm(hs, 0, C), stamm(W - hs, 0, C), schraeg(W - hs * 1.12, 0, hs * 1.12, C, 0.98)], 1, 1); }
  g('I', [stamm(hs, 0, C)], 1, 1);
  g('J', [Z(w().M(268, C).L(268, 190).C(268, 62, 205, B, 118, B).C(80, B, 48, B + 10, 20, B + 28))], 0.25, 1);
  { const W = 560 + bd * 40; g('K', [stamm(hs, 0, C), schraeg(s, C * 0.36, W - hs * 1.35, C, 0.88), schraeg(W - hs * 1.12, 0, s + 118, C * 0.55, 1.02)], 1, 0.1); }
  g('L', [stamm(hs, 0, C), balken(hs, 428, h / 2)], 1, 0.15);
  { const W = 740 + bd * 60; g('M', [stamm(hs, 0, C), stamm(W - hs, 0, C), schraeg(W / 2, C * 0.12, hs * 1.15, C, 0.92), schraeg(W / 2, C * 0.12, W - hs * 1.15, C, 0.86)], 1, 1); }
  g('O', [rund(690 + bd * 26, C)], 0.55, 0.55);
  g('Q', [rund(690 + bd * 26, C), Z(w().M(400, 150).C(450, 70, 520, -20, 640, -70))], 0.55, 0.4);
  g('P', [stamm(hs, 0, C), buch(492 + bd * 36, C * 0.42, C)], 1, 0.4);
  g('R', [stamm(hs, 0, C), buch(496 + bd * 36, C * 0.44, C), schraeg(530 + bd * 36 - hs * 1.1, 0, 268, C * 0.46, 1.02)], 1, 0.15);
  g('S', [S(480 + bd * 34, C)], 0.5, 0.5);
  { const W = 530 + bd * 24; g('T', [stamm(W / 2, 0, C - 4), balken(0, W, C - h / 2)], 0.15, 0.15); }
  { const W = 570 + bd * 34, x = W - hs; g('U', [Z(w().M(hs, C).L(hs, 235).C(hs, 80, 150, B, W / 2, B).C(W - 150, B, x, 80, x, 235).L(x, C))], 0.95, 0.95); }
  { const W = 590 + bd * 40, q = hs * 1.12; g('V', [schraeg(W / 2, 0, q, C, 1.04), schraeg(W / 2, 0, W - q, C, 0.95)], 0.1, 0.1); }
  { const W = 890 + bd * 60, q = hs * 1.08, d = (W - 2 * q) / 4; g('W', [schraeg(q + d, 0, q, C, 1.02), schraeg(q + d, 0, q + 2 * d, C, 0.88), schraeg(q + 3 * d, 0, q + 2 * d, C, 1.02), schraeg(q + 3 * d, 0, W - q, C, 0.93)], 0.1, 0.1); }
  { const W = 570 + bd * 40, q = hs * 1.22; g('X', [schraeg(W - q, 0, q, C, 1.03), schraeg(q, 0, W - q, C, 0.92)], 0.1, 0.1); g('Y', [stamm(W / 2, 0, C * 0.46), schraeg(W / 2, C * 0.38, q, C, 1.02), schraeg(W / 2, C * 0.38, W - q, C, 0.92)], 0.05, 0.05); }
  g('Z', zz(520 + bd * 26, C), 0.35, 0.35);
  // ---------- Ziffern, alle gleich breit ----------
  const zi = 540 + bd * 26, zif = (c, K, b) => g(c, K, 0, 0, zi); const N = 670;
  zif('0', [rund(450 + bd * 20, N)]);
  zif('1', [stamm(270, 0, N), schraeg(110, N * 0.76, 270 + hs * 0.2, N, 0.72)]);
  { const x = 418 + bd * 12, t = N + o - h / 2; zif('2', [Z(w().M(56, N * 0.79).C(90, N * 0.92, 140, t, 232, t).C(340, t, x - hs, N * 0.92, x - hs, N * 0.735).C(x - hs, N * 0.5, 250, N * 0.36, hs + 32, h * 0.7)), balken(34, 440 + bd * 12, h / 2)]);
    zif('3', [Z(w().M(60, N * 0.85).C(100, N * 0.96, 160, t, 222, t).C(330, t, x - hs - 16, N * 0.93, x - hs - 16, N * 0.765).C(x - hs - 16, N * 0.62, 300, N * 0.545, 178, N * 0.535)), Z(w().M(178, N * 0.535).C(320, N * 0.535, x - hs, N * 0.44, x - hs, N * 0.275).C(x - hs, N * 0.08, 320, B, 214, B).C(140, B, 84, B + 20, 44, N * 0.13))]);
    zif('5', [Z(w().M(48, N * 0.12).C(90, B + 14, 150, B, 208, B).C(330, B, x - hs, N * 0.11, x - hs, N * 0.31).C(x - hs, N * 0.5, 320, N * 0.585, 216, N * 0.585).C(160, N * 0.585, 120, N * 0.57, 92, N * 0.545)), stamm(96, N * 0.52, N), balken(96 - hs, 396, N - h / 2)]); }
  zif('4', [stamm(330, 0, N), balken(20, 460 + bd * 12, N * 0.245), schraeg(hs + 34, N * 0.24, 330 - hs * 0.1, N, 0.84)]);
  { const W = 450 + bd * 20, m = W / 2, R = (N * 0.6) / 2; const K = [ring(m, R - o / 2, m, R + o / 2), Z(w().M(hs, R).C(hs, N * 0.72, m - 90, N * 0.98, W - 86, N - h / 2 + 4))]; zif('6', K); zif('9', drehe(K.flat(), W, N) && [drehe(K.flat(), W, N)]); }
  zif('7', [balken(30, 440, N - h / 2), schraeg(170, 0, 440 - hs * 1.12, N - h * 0.6, 1)]);
  zif('8', [ring(225, N * 0.755, 188 + bd * 10, N * 0.245 + o), ring(225, N * 0.27, 215 + bd * 12, N * 0.27 + o)]);
  // ---------- Zeichen ----------
  const p = s * 0.72, komma = (x, y) => Z(w().M(x + 12, y + 34).L(x - 34, y - 138), (t) => ({ a: hs * (1.12 - 0.4 * t), b: h * 0.4, w: 0.14 }));
  g('.', [raute(p, p)], 0.8, 0.8); g(',', [komma(p, p)], 0.8, 0.8); g(':', [raute(p, p), raute(p, X - p)], 0.9, 0.9); g(';', [komma(p, p), raute(p, X - p)], 0.9, 0.9); g('…', [raute(p, p), raute(p + 210, p), raute(p + 420, p)], 0.8, 0.8); g('·', [raute(p, 270)], 0.9, 0.9); g('•', [raute(p * 1.5, 270, p * 1.5)], 0.9, 0.9);
  g('!', [stamm(p, 210, C), raute(p, p)], 1, 1); g('¡', [stamm(p, D + 10, 280), raute(p, X - p)], 1, 1);
  { const q = (y) => [Z(w().M(40, C * 0.84).C(80, C * 0.96, 130, C + o - h / 2, 190, C + o - h / 2).C(290, C + o - h / 2, 340, C * 0.9, 340, C * 0.76).C(340, C * 0.58, 196, C * 0.56, 196, C * 0.36).L(196, 212)), raute(196, p)]; g('?', q(), 0.4, 0.4); }
  g('-', [balken(0, 240, 255)], 0.7, 0.7); g('–', [balken(0, 440, 255)], 0.7, 0.7); g('—', [balken(0, 760, 255)], 0.5, 0.5); g('_', [balken(0, 480, -90)], 0, 0); g('+', [balken(0, 420, 320), eckig([[210 - h / 2, 110], [210 + h / 2, 110], [210 + h / 2, 530], [210 - h / 2, 530]])], 0.8, 0.8); g('=', [balken(0, 420, 230), balken(0, 420, 410)], 0.8, 0.8);
  const kreuz = (a) => [Z(w().M(30, 150).L(360, 480), { a: h / 2, b: h / 2 }), Z(w().M(30, 480).L(360, 150), { a: h / 2, b: h / 2 })]; g('×', kreuz(), 0.8, 0.8);
  const ho = (x) => Z(w().M(x, C + 20).L(x - 6, C - 170), (t) => ({ a: hs * (1 - 0.3 * t), b: h * 0.4 })); g("'", [ho(hs)], 0.8, 0.8); g('"', [ho(hs), ho(hs + s * 1.9)], 0.8, 0.8);
  const o9 = (x, y) => komma(x, y), o6 = (x, y) => drehe(komma(0, 0), x, y); const hy = C - 40;
  g('’', [o9(p, hy)], 0.6, 0.6); g('‘', [o6(p, hy - 60)], 0.6, 0.6); g('“', [o6(p, hy - 60), o6(p + s * 2, hy - 60)], 0.6, 0.6); g('”', [o9(p, hy), o9(p + s * 2, hy)], 0.6, 0.6); g('„', [o9(p, p), o9(p + s * 2, p)], 0.6, 0.6); g('‚', [o9(p, p)], 0.6, 0.6);
  const kl = Z(w().M(200, A + 20).C(80, A - 120, hs, 430, hs, 280).C(hs, 130, 80, -20, 200, D + 60)); g('(', [kl], 0.7, 0.4); g(')', [drehe(kl, 200 + hs, A + D + 80)], 0.4, 0.7);
  const ek = [stamm(hs, D + 50, A + 20), balken(hs, 190, A + 20 - h / 2), balken(hs, 190, D + 50 + h / 2)]; g('[', ek, 0.9, 0.4); g(']', [drehe(ek.flat(), 190, A + D + 70)], 0.4, 0.9);
  g('/', [schraeg(hs, D + 80, 330, A + 20, 0.8)], 0.2, 0.2); g('\\', [schraeg(330, D + 80, hs, A + 20, 0.8)], 0.2, 0.2); g('|', [eckig([[0, D], [h * 0.8, D], [h * 0.8, A + 20], [0, A + 20]])], 1.2, 1.2);
  const win = [Z(w().M(370, 520).L(40, 320), { a: h / 2, b: h / 2 }), Z(w().M(40, 320).L(370, 120), { a: h / 2, b: h / 2 })]; g('<', win, 0.7, 0.7); g('>', [drehe(win.flat(), 410, 640)], 0.7, 0.7);
  const kr = (cx, cy, r, k) => zug(w().A(cx, cy, r - (s * k) / 2, r - (h * k) / 2, 0, 360, 2), { a: (s * k) / 2, b: (h * k) / 2 }, true);
  g('°', [kr(120, C - 110, 120, 0.72)], 0.6, 0.6); g('%', [kr(150, 510, 150, 0.8), kr(620, 160, 150, 0.8), schraeg(180, 0, 590, N, 0.72)], 0.4, 0.4);
  g('*', [0, 60, 120].map((a) => { const r = 150, u = (a * Math.PI) / 180 + Math.PI / 6; return Z(w().M(150 - r * Math.cos(u), 560 - r * Math.sin(u)).L(150 + r * Math.cos(u), 560 + r * Math.sin(u)), { a: h * 0.42, b: h * 0.42 }); }), 0.5, 0.5);
  g('#', [schraeg(120, 0, 200, N, 0.7), schraeg(320, 0, 400, N, 0.7), balken(20, 500, N * 0.35, h * 0.85), balken(20, 500, N * 0.66, h * 0.85)], 0.5, 0.5);
  g('&', [Z(w().M(590, 20).L(215, 400).C(130, 490, 130, C + o - h / 2, 270, C + o - h / 2).C(400, C + o - h / 2, 410, 490, 270, 400).C(110, 310, hs + 10, 270, hs + 10, 165).C(hs + 10, 50, 120, B, 230, B).C(390, B, 490, 130, 530, 320))], 0.5, 0.2);
  { const c = 330; g('€', [Z(w().A(c, N / 2, c - hs - 50, N / 2 + o - h / 2, 50, 310)), balken(0, 430, N * 0.58, h * 0.8), balken(0, 410, N * 0.41, h * 0.8)], 0.2, 0.2); }
  g('@', [ring(420, 250, 400, 420), kr(410, 250, 190, 0.85), Z(w().M(585, 420).L(585, 190).C(585, 100, 700, 90, 760, 170), { a: hs * 0.8, b: h * 0.4 })], 0.5, 0.5);
  g('§', [S(360 + bd * 30, C * 0.66), S(360 + bd * 30, C * 0.66).map((l) => l.map((q) => ({ ...q, y: q.y + C * 0.36 })))], 0.5, 0.5);
  for (const [c, q] of [['²', '2'], ['³', '3']]) g(c, [G.get(q).K.map((l) => l.map((r) => ({ ...r, x: r.x * 0.58, y: r.y * 0.58 + N * 0.46 })))], 0.5, 0.5);
  // ---------- Akzente ----------
  const mitte = (c) => { const x = G.get(c).K.flat().map((r) => r.x); return (Math.min(...x) + Math.max(...x)) / 2; };
  const akz = { trema: (x, y) => [raute(x - 98 - bd * 14, y + 60, s * 0.62), raute(x + 98 + bd * 14, y + 60, s * 0.62)], akut: (x, y) => [Z(w().M(x - 45, y).L(x + 70, y + 130), (t) => ({ a: hs * (0.6 + 0.4 * t), b: h * 0.4 }))], grav: (x, y) => [Z(w().M(x + 45, y).L(x - 70, y + 130), (t) => ({ a: hs * (0.6 + 0.4 * t), b: h * 0.4 }))], zirk: (x, y) => [Z(w().M(x - 115, y).L(x, y + 120), { a: h * 0.42, b: h * 0.42 }), Z(w().M(x, y + 120).L(x + 115, y), { a: h * 0.42, b: h * 0.42 })], tilde: (x, y) => [Z(w().M(x - 125, y + 30).C(x - 90, y + 120, x - 40, y + 95, x, y + 65).C(x + 40, y + 35, x + 90, y + 15, x + 125, y + 100), { a: h * 0.42, b: h * 0.42 })], ringel: (x, y) => [kr(x, y + 85, 88, 0.62)], cedille: (x) => [Z(w().M(x + 10, 10).L(x + 4, -60).C(x + 90, -60, x + 90, -190, x - 60, -178), { a: h * 0.4, b: h * 0.4 })] };
  for (const [m, l] of Object.entries({ trema: 'aäoöuüeëiïAÄOÖUÜEËIÏyÿ', akut: 'aáeéiíoóuúyýAÁEÉIÍOÓUÚcćnńsśzź', grav: 'aàeèiìoòuùAÀEÈ', zirk: 'aâeêiîoôuûAÂEÊ', tilde: 'nñaãoõNÑ', ringel: 'aåAÅuů', cedille: 'cçCÇsş' })) for (let i = 0; i < l.length; i += 2) { const b = l[i], q = G.get(b === 'i' ? 'ı' : b), y = b < 'a' ? C + 50 : X + 70; g(l[i + 1], [q.K, ...akz[m](mitte(b === 'i' ? 'ı' : b), y)], q.l, q.r); if (b === 'i') G.get(l[i + 1]).fest = 1; }
  g('ø', [G.get('o').K, schraeg(40, -50, 440 + bd * 28, X + 50, 0.62)], 0.5, 0.5); g('æ', [G.get('a').K, G.get('e').K.map((l) => l.map((r) => ({ ...r, x: r.x + 408 + bd * 34 - s * 1.05 })))], 0.6, 0.45);
  // Weißraum: gerade Seiten brauchen mehr, runde weniger, schräge fast keinen
  const luft = 74 - bd * 10;
  for (const [c, q] of G) { const xs = q.K.flat().map((r) => r.x), a = Math.min(...xs), b = Math.max(...xs); let l = q.l * luft, br = b - a + l + q.r * luft; if (q.breit) (br = q.breit), (l = (br - (b - a)) / 2); if (q.fest) { const m = q.K[0].map((r) => r.x), n = Math.min(...m); l += 0; } q.K = q.K.map((k) => k.map((r) => ({ ...r, x: r.x - a + l }))); q.b = Math.round(br); }
  G.set(' ', { K: [], b: 230 }); G.set('\u00a0', { K: [], b: 230 });
  return G;
}
const PAARE = (() => { const o = {}, p = (a, b, v) => { for (const x of a) for (const y of b) o[x + y] = v; }; p('TYV', 'aeocsäödgq', -58); p('W', 'aeoäöcdgq', -32); p('TV', '.,', -90); p('YW', '.,', -70); p('rvwy', '.,', -44); p('AÄ', 'TVYvy', -48); p('AÄ', 'W', -36); p('TVYW', 'AÄ', -50); p('L', 'TVYWvy', -52); p('P', '.,', -92); p('P', 'aAÄeo', -26); p('F', 'aAÄ.,', -48); p('T', 'urnmüwyz', -46); p('k', 'eoö', -16); p('f', 'f', -8); p('K', 'oeöüuv', -20); p('R', 'TVY', -14); return o; })();
// ---------- TrueType schreiben ----------
export function ttf(G, name, stil, dick) {
  const cs = [...G.keys()].sort((a, b) => a.codePointAt(0) - b.codePointAt(0)), gl = [{ K: G.get('–').K, b: 500 }, ...cs.map((c) => G.get(c))], U = (n) => Buffer.alloc(n), all = [0, 0, 0, 0];
  let mp = 0, mc = 0; const loca = [0], glyf = [], hm = U(gl.length * 4); let off = 0;
  gl.forEach((g, i) => {
    // TrueType füllt rechts herum, hier läuft außen links herum
    const K = g.K.map((l) => kurve(l).map(([x, y, a]) => [Math.round(x), Math.round(y), a]).reverse()).filter((l) => l.length > 2), P = K.flat(); let b = U(0), lsb = 0;
    if (P.length) {
      const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; lsb = bb[0]; all[0] = Math.min(all[0], bb[0]); all[1] = Math.min(all[1], bb[1]); all[2] = Math.max(all[2], bb[2]); all[3] = Math.max(all[3], bb[3]); mp = Math.max(mp, P.length); mc = Math.max(mc, K.length);
      const kopf = U(10 + K.length * 2 + 2); kopf.writeInt16BE(K.length, 0); bb.forEach((v, j) => kopf.writeInt16BE(v, 2 + j * 2)); let e = -1; K.forEach((l, j) => kopf.writeUInt16BE((e += l.length), 10 + j * 2));
      const f = [], X = [], Y = []; let px = 0, py = 0; for (const [x, y, a] of P) { let q = a; for (const [d, A, s, m] of [[x - px, X, 2, 16], [y - py, Y, 4, 32]]) if (!d) q |= m; else if (Math.abs(d) < 256) { q |= s; if (d > 0) q |= m; A.push(Math.abs(d)); } else A.push((d >> 8) & 255, d & 255); f.push(q); px = x; py = y; }
      b = Buffer.concat([kopf, Buffer.from([...f, ...X, ...Y])]); if (b.length % 4) b = Buffer.concat([b, U(4 - (b.length % 4))]);
    }
    glyf.push(b); loca.push((off += b.length)); hm.writeUInt16BE(g.b, i * 4); hm.writeInt16BE(lsb, i * 4 + 2);
  });
  const T = {}, asc = 930, desc = -250; T.glyf = Buffer.concat(glyf); T.hmtx = hm; T.loca = U(loca.length * 4); loca.forEach((v, i) => T.loca.writeUInt32BE(v, i * 4));
  let b = (T.head = U(54)); b.writeUInt32BE(0x10000, 0); b.writeUInt32BE(0x10000, 4); b.writeUInt32BE(0x5f0f3cf5, 12); b.writeUInt16BE(3, 16); b.writeUInt16BE(1000, 18); all.forEach((v, i) => b.writeInt16BE(v, 36 + i * 2)); b.writeUInt16BE(dick > 600 ? 1 : 0, 44); b.writeUInt16BE(8, 46); b.writeInt16BE(2, 48); b.writeInt16BE(1, 50);
  b = T.hhea = U(36); b.writeUInt32BE(0x10000, 0); b.writeInt16BE(asc, 4); b.writeInt16BE(desc, 6); b.writeUInt16BE(Math.max(...gl.map((g) => g.b)), 10); b.writeInt16BE(1, 18); b.writeUInt16BE(gl.length, 34);
  b = T.maxp = U(32); b.writeUInt32BE(0x10000, 0); b.writeUInt16BE(gl.length, 4); b.writeUInt16BE(mp, 6); b.writeUInt16BE(mc, 8); b.writeUInt16BE(2, 14);
  b = T.post = U(32); b.writeUInt32BE(0x30000, 0); b.writeInt16BE(-90, 8); b.writeInt16BE(60, 10);
  b = T['OS/2'] = U(96); b.writeUInt16BE(4, 0); b.writeInt16BE(500, 2); b.writeUInt16BE(dick, 4); b.writeUInt16BE(5, 6); b.write('WHAG', 58, 'latin1'); b.writeUInt16BE(dick > 600 ? 32 : 64, 62); b.writeUInt16BE(32, 64); b.writeUInt16BE(0x20ac, 66); b.writeInt16BE(asc, 68); b.writeInt16BE(desc, 70); b.writeUInt16BE(asc, 74); b.writeUInt16BE(-desc, 76); b.writeUInt32BE(1, 78); b.writeInt16BE(500, 86); b.writeInt16BE(690, 88); b.writeUInt16BE(32, 92);
  const seg = [...cs.map((c, i) => [c.codePointAt(0), i + 1]), [0xffff, 0]], n = seg.length, q = 2 ** Math.floor(Math.log2(n)) * 2; b = T.cmap = U(12 + 16 + n * 8); b.writeUInt16BE(1, 2); b.writeUInt16BE(3, 4); b.writeUInt16BE(1, 6); b.writeUInt32BE(12, 8); b.writeUInt16BE(4, 12); b.writeUInt16BE(16 + n * 8, 14); b.writeUInt16BE(n * 2, 18); b.writeUInt16BE(q, 20); b.writeUInt16BE(Math.log2(q / 2), 22); b.writeUInt16BE(n * 2 - q, 24); seg.forEach(([c, i], k) => { b.writeUInt16BE(c, 26 + k * 2); b.writeUInt16BE(c, 28 + n * 2 + k * 2); b.writeUInt16BE((i - c) & 0xffff, 28 + n * 4 + k * 2); });
  const na = [[1, name], [2, stil], [4, `${name} ${stil}`], [6, `${name}-${stil}`.replace(/ /g, '')]], te = na.map(([, t]) => Buffer.from(t, 'utf16le').swap16()); b = U(6 + na.length * 12); b.writeUInt16BE(na.length, 2); b.writeUInt16BE(b.length, 4); let v = 0; na.forEach(([id], i) => { [3, 1, 0x409, id, te[i].length, v].forEach((x, j) => b.writeUInt16BE(x, 6 + i * 12 + j * 2)); v += te[i].length; }); T.name = Buffer.concat([b, ...te]);
  const ix = new Map(cs.map((c, i) => [c, i + 1])), kp = Object.entries(PAARE).filter(([k]) => ix.has(k[0]) && ix.has(k[1])).map(([k, w]) => [ix.get(k[0]), ix.get(k[1]), w]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), kq = 2 ** Math.floor(Math.log2(kp.length)) * 6; b = T.kern = U(18 + kp.length * 6); b.writeUInt16BE(1, 2); b.writeUInt16BE(14 + kp.length * 6, 6); b.writeUInt16BE(1, 8); b.writeUInt16BE(kp.length, 10); b.writeUInt16BE(kq, 12); b.writeUInt16BE(Math.log2(kq / 6), 14); b.writeUInt16BE(kp.length * 6 - kq, 16); kp.forEach(([l, r, w], i) => { b.writeUInt16BE(l, 18 + i * 6); b.writeUInt16BE(r, 20 + i * 6); b.writeInt16BE(w, 22 + i * 6); });
  const tg = Object.keys(T).sort(), m = 2 ** Math.floor(Math.log2(tg.length)), kopf = U(12 + tg.length * 16); kopf.writeUInt32BE(0x10000, 0); kopf.writeUInt16BE(tg.length, 4); kopf.writeUInt16BE(m * 16, 6); kopf.writeUInt16BE(Math.log2(m), 8); kopf.writeUInt16BE(tg.length * 16 - m * 16, 10); let pos = kopf.length; const te2 = [kopf], sum = (b) => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + b.readUInt32BE(i)) >>> 0; return s; };
  tg.forEach((t, i) => { let d = T[t]; const l = d.length; if (l % 4) d = Buffer.concat([d, U(4 - (l % 4))]); kopf.write(t, 12 + i * 16, 'latin1'); kopf.writeUInt32BE(sum(d), 16 + i * 16); kopf.writeUInt32BE(pos, 20 + i * 16); kopf.writeUInt32BE(l, 24 + i * 16); if (t === 'head') T.hp = pos; te2.push(d); pos += d.length; });
  const f = Buffer.concat(te2); f.writeUInt32BE((0xb1b0afba - sum(f)) >>> 0, T.hp + 8); return f;
}
// WOFF: dieselben Tabellen, jede für sich gepackt
const woff = (t) => {
  const n = t.readUInt16BE(4), kopf = Buffer.alloc(44 + n * 20), te = [];
  let pos = kopf.length, roh = 12 + n * 16;
  for (let i = 0; i < n; i++) {
    const e = 12 + i * 16, l = t.readUInt32BE(e + 12), d = t.subarray(t.readUInt32BE(e + 8)).subarray(0, l), z = deflateSync(d, { level: 9 }), b = z.length < l ? z : d;
    t.copy(kopf, 44 + i * 20, e, e + 4); kopf.writeUInt32BE(pos, 48 + i * 20); kopf.writeUInt32BE(b.length, 52 + i * 20); kopf.writeUInt32BE(l, 56 + i * 20); t.copy(kopf, 60 + i * 20, e + 4, e + 8);
    te.push(b, Buffer.alloc((4 - (b.length % 4)) % 4)); pos += (b.length + 3) & ~3; roh += (l + 3) & ~3;
  }
  kopf.write('wOFF', 0, 'latin1'); kopf.writeUInt32BE(0x10000, 4); kopf.writeUInt32BE(pos, 8); kopf.writeUInt16BE(n, 12); kopf.writeUInt32BE(roh, 16); kopf.writeUInt16BE(1, 20);
  return Buffer.concat([kopf, ...te]);
};
// Derselbe Maler wie im Ladebild, nur als SVG
const alsSvg = (b) => {
  const z = (v) => +v.toFixed(2), s = [];
  b.male({
    an: (x, y, w = 0, a = 1, c = 1) => s.push(`<g transform="translate(${z(x)} ${z(y)})${w ? ` rotate(${z(w)})` : ''}${a !== 1 || c !== 1 ? ` scale(${z(a)} ${z(c)})` : ''}">`),
    aus: () => s.push('</g>'),
    f: (d, f, st, w, o = 1) => s.push(`<path d="${d}"${f ? ` fill="${f}"` : ' fill="none"'}${st ? ` stroke="${st}" stroke-width="${z(w)}"` : ''}${o < 1 ? ` opacity="${o}"` : ''}/>`),
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.kasten.join(' ')}" stroke-linejoin="round" stroke-linecap="round">${s.join('')}</svg>\n`;
};
const ziel = new URL('../schrift/', import.meta.url), schreibe = (n, d) => { writeFileSync(new URL(n, ziel), d); console.log(n, d.length); };
mkdirSync(ziel, { recursive: true });
for (const [n, s, h, d] of [['Regular', 86, 72, 500], ['Bold', 126, 98, 700]]) schreibe(`winkelhag-sans-${d}.woff`, woff(ttf(schrift(s, h), 'Winkelhag Sans', n, d)));
schreibe('winkelhag.svg', alsSvg(namenszug())); schreibe('winkelhag-klein.svg', alsSvg(namenszug(true)));
