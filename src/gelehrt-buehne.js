// Was auf und vor der Bühne steht: bewegtes Bühnenbild, Vorhang, Rampenlicht, Masken, Spieler und Zuschauer
import * as T from './gelehrt-teile.js';
import { mensch } from './zierde-teile.js';
const { P, G, Frame, K, PAL, GOLD, TAU, vary, lerp, clamp, hex, wallMap } = T;
export const BUNT = [hex(0xc23b30), hex(0xe0a52e), hex(0x2f6a8a), hex(0x4f8a4a), hex(0xe9dfc6)];
// Stoffbahn mit Falten zwischen u0 und u1, hängt h tief. raff = unten zu u0 hin gerafft
export function vorhang(g, m, u0, u1, v1, h, o, c, r, raff = 0) {
  const n = Math.max(4, Math.round(Math.abs(u1 - u0) / 0.16)),
    p = (i, t) => {
      const k = i / n,
        s = raff ? k * (1 - 0.6 * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.5)) : k;
      return m.at(lerp(u0, u1, s), v1 - h * t, o + (i % 2 ? 0.07 : -0.05) * (0.4 + t));
    };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 4; j++) {
      const q = [p(i, j / 4), p(i + 1, j / 4), p(i + 1, (j + 1) / 4), p(i, (j + 1) / 4)],
        k = vary(r, c, 0.06).map((v) => v * (i % 2 ? 0.86 : 1.06));
      for (const s of [-1, 1]) g.quad(...q, k, 0, m.at((u0 + u1) / 2, v1 - h / 2, o + s), 0.3);
    }
    g.tube(p(i, 0.985), p(i + 1, 0.985), 0.035, GOLD, 4);
  }
}
// Gemalter Hintergrund: Hügel, Burg, Wolken
function prospekt(g, m, W, H, r) {
  g.hx(m, 0, W, 0, H, -0.08, 0, hex(0x7fb4cf));
  for (let i = 0; i < 5; i++) {
    const u = ((i + 0.5) * W) / 5;
    g.hq(m, u - W * 0.17, u + W * 0.17, u - W * 0.05, u + W * 0.05, 0, H * r.r(0.26, 0.44), 0, 0.02 + (i % 2) * 0.012, vary(r, i % 2 ? hex(0x5f8a4e) : hex(0x7f9f5a), 0.1));
  }
  const b = W * r.r(0.2, 0.35),
    s = W * 0.5;
  for (const [u, w, h] of [[0, 0.16, 0.5], [0.14, 0.24, 0.38], [0.3, 0.16, 0.56]]) {
    const y = H * (0.28 + h * 0.62);
    g.hx(m, b + (u - w / 2) * s, b + (u + w / 2) * s, H * 0.28, y, 0.035, 0.05, hex(0xd8c9ac));
    if (w < 0.2) g.hq(m, b + (u - w * 0.7) * s, b + (u + w * 0.7) * s, b + (u - 0.01) * s, b + (u + 0.01) * s, y, y + H * 0.14, 0.035, 0.055, hex(0xa83a30));
  }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.arc(m, W * (0.2 + i * 0.3) + (j - 1) * 0.2, H * (0.8 + 0.06 * (i % 2)) + (j === 1 ? 0.06 : 0), 0, 0.17, 0, TAU, 8, 0.02, 0.05 + j * 0.004, hex(0xf6f2e6));
}
// Bretter mit Wellenkamm
function welle(q, W, o, c, ph) {
  const n = Math.max(4, Math.round(W / 0.42)),
    w = (W * 0.96) / n;
  for (let i = 0; i < n; i++) {
    const m = { at: (a, b, z) => o(-W * 0.48 + (i + 0.5) * w + a, b, z) };
    q.hq(m, -w * 0.52, w * 0.52, -w * 0.1 + ph, w * 0.34 + ph, 0, w * 0.8, -0.02, 0.02, i % 2 ? c : c.map((v) => v * 1.12));
    q.hx(m, -w * 0.52, w * 0.52, -0.25, 0.02, -0.02, 0.02, c);
  }
}
function schiff(q, s, o) {
  const m = { at: (a, b, z) => o(a * s, b * s, z) },
    rot = hex(0xb8322c);
  q.hq(m, -0.34, 0.34, -0.55, 0.62, 0, 0.3, -0.03, 0.03, hex(0x8a5a30));
  q.hx(m, -0.55, 0.62, 0.27, 0.34, -0.04, 0.04, GOLD);
  q.hx(m, -0.02, 0.03, 0.3, 1.4, -0.025, 0.025, PAL.wood[1]);
  q.hq(m, -0.36, 0.4, -0.26, 0.3, 0.52, 1.12, 0.03, 0.05, hex(0xf3ead2));
  q.hx(m, -0.3, 0.34, 0.74, 0.86, 0.03, 0.06, rot);
  q.hx(m, 0.03, 0.3, 1.24, 1.38, -0.02, 0.02, rot);
}
function gestirn(q, W, H, o) {
  T.stern(q, { at: (a, b, z) => o(a + W * 0.3, b, z) }, H * 0.13, GOLD, 12, 0.03);
  q.arc({ at: (a, b, z) => o(a - W * 0.3, b, z) }, 0, 0, H * 0.07, H * 0.13, 0.9, 5.4, 9, -0.03, 0.03, hex(0xe4e8ee));
}
// Bühnenbild auf f (Bühnenboden, Zuschauer bei +z), Breite W, Höhe H, Tiefe t. Wellen rollen, das Schiff fährt hin und her
export function kulisse(g, f, W, H, t, r, ctx, seed) {
  prospekt(g, wallMap(f, -W / 2, -t, W / 2, -t, 0), W, H, r);
  const teile = [
    [(q, o) => gestirn(q, W, H, o), H * 0.45, -t + 0.12],
    [(q, o) => welle(q, W, o, hex(0x2f6f8e), 0.03), 0.42, -t * 0.72],
    [(q, o) => schiff(q, clamp(W * 0.24, 0.6, 1), o), 0.42, -t * 0.55],
    [(q, o) => welle(q, W, o, hex(0x3f8fae), -0.03), 0.22, -t * 0.38],
  ];
  teile.forEach(([bau, y, z], was) => {
    if (ctx.pic) return bau(g, (a, b, c) => f.p(a, y + b, z + c));
    const q = new G(seed + was);
    bau(q, (a, b, c) => [a, b, c]);
    const p = f.p(0, y, z);
    T.teil(g, q, p, f.r, (me, t0, dt, v) => {
      let [a, h, w] = [0, 0, 0];
      if (was === 0) w = 0.32 * Math.sin(t0 * 0.09);
      else if (was === 2) {
        a = W * 0.27 * Math.sin(t0 * 0.13);
        h = 0.07 * Math.sin(t0 * 1.3 + 0.6);
        w = 0.13 * Math.sin(t0 * 1.05);
      } else {
        a = 0.09 * Math.sin(t0 * 0.9 + was * 2.4);
        h = 0.05 * Math.sin(t0 * 1.3 + was * 1.7);
      }
      me.position.set(p[0] + f.c * a, p[1] + v.y + h, p[2] - f.s * a);
      me.rotation.order = 'YXZ';
      me.rotation.z = w;
    });
  });
}
// Rampenlichter: Muscheln vor kleinen Flammen
export function rampe(g, f, W, z) {
  const n = Math.max(3, Math.round(W / 0.75));
  for (let i = 0; i < n; i++) {
    const x = -W / 2 + ((i + 0.5) * W) / n;
    g.leaf(f.p(x, 0.12, z - 0.08), 0.15, [0, 1, 0], hex(0xffc860), K.fire);
    g.arc({ at: (u, v, o) => f.p(x + u, v, z + o) }, 0, 0, 0, 0.15, 0, Math.PI, 6, 0, 0.04, GOLD);
  }
  T.licht(g, f.p(0, 1, z), 4.5);
}
// Zwei Spieler: König und Narr
export function spieler(g, f, r, W) {
  if (g.leicht) return;
  mensch(g, f.sub(-W * 0.2, 0, 0, 0.5), 1, hex(0x8f2f3a), r, { kopf: 'krone', mantel: hex(0x5a2a6a), re: [0.45, 1.45, 0.25], gold: GOLD });
  mensch(g, f.sub(W * 0.22, 0, 0.1, -0.6), 1, hex(0x3f7a58), r, { kopf: 'hut', kl: 'rock', li: [-0.5, 1.35, 0.2] });
}
// Zuschauer: Kopf und Schultern
export function gast(g, p, a, r) {
  const f = new Frame(p[0], p[1], p[2], a);
  g.sphere(f.p(0, 0.32, 0), 0.19, 0.34, 0.14, vary(r, r.p(BUNT), 0.15), 0, 6, 4);
  g.sphere(f.p(0, 0.76, 0.02), 0.11, 0.13, 0.11, hex(0xd9a47c), 0, 6, 4);
  if (r.is(0.55)) {
    const c = vary(r, hex(0x7a5a34), 0.2);
    g.cyl(f, 0, 0.83, 0, 0.2, 0.17, 0.025, 7, c);
    g.cyl(f, 0, 0.85, 0, 0.11, 0.08, 0.1, 6, c);
  } else g.sphere(f.p(0, 0.79, -0.03), 0.12, 0.12, 0.11, vary(r, hex(0x4a3020), 0.3), 0, 6, 4);
}
// Maske, lachend oder weinend
export function maske(g, b, S, froh, c) {
  g.arc(b, 0, 0, 0, S, Math.PI, TAU, 9, -0.03, 0.05, c);
  g.hx(b, -S, S, 0, S * 0.62, -0.03, 0.05, c);
  for (const e of [-1, 1]) g.arc(b, e * S * 0.42, S * 0.18, 0, S * 0.19, 0, TAU, 7, 0.03, 0.062, P.DARK);
  const [a0, a1, y] = froh ? [1.1, 1.9, -0.18] : [0.1, 0.9, -0.72];
  g.arc(b, 0, S * y, S * 0.3, S * 0.46, Math.PI * a0, Math.PI * a1, 7, 0.03, 0.062, P.DARK);
}
export const maskenschild = (g) => (b, F, R) => {
  maske(g, { at: (u, v, o) => b.at(u - R * 0.22, v + R * 0.12, o * 1.2) }, R * 0.42, true, GOLD);
  maske(g, { at: (u, v, o) => b.at(u + R * 0.3, v - R * 0.12, o * 1.2) }, R * 0.38, false, T.PAPIER);
};
