// Stadtbauten ohne unsichtbare Flächen: Rückseiten in der Wand, Ziegelkanten unter der nächsten Reihe.
// ctx.lo ist die leichte Fassung beim Ziehen: gemaltes Mauerwerk, breite Dachschichten, einfache Fenster, kein Kleinkram
import { G, K, M, phase } from './geo.js';
import { clamp, hex } from './util.js';
import * as P from './parts.js';
import * as B2 from './build2.js';
const H8 = G.prototype.hex8,
  FL = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]],
  DECK = [1, 2], // Vorderseite und untere Kante
  ZIEGEL = [1, 2],
  FUGE = [1, 3, 5],
  STEIN = [1, 2, 3, 4, 5],
  RING = [1, 2, 4], // geschlossener kleiner Kreis: Stoßflächen verdeckt
  leer = () => {};
export function sparen(g, flaeche, lo) {
  g.lo = lo;
  g.dach = 0;
  g.zk = lo ? 2.1 : clamp(Math.sqrt(flaeche / 62), 1.12, 1.65); // Größe der Ziegel
  const teil = (p, col, k, w, l) => {
    const c = [0, 0, 0];
    for (const q of p) for (let i = 0; i < 3; i++) c[i] += q[i] / 8;
    w ??= g.same ? g.house() : g.r() * 0.98;
    g.h8 = 1;
    for (const i of l) {
      const f = FL[i];
      g.vo = i === 1 ? 0x2000 : 0;
      g.quad(p[f[0]], p[f[1]], p[f[2]], p[f[3]], col, k, c, w);
    }
    g.h8 = g.vo = 0;
  };
  const klein = (p) => {
    const [a, b, c] = [1, 3, 4].map((i) => Math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1], p[i][2] - p[0][2]));
    return a * b + b * c + a * c < 0.09;
  };
  g.hex8 = function (p, col, k = 0, from = 0, w = null) {
    if (g.cut) return H8.call(this, p, col, k, from, w);
    if (g.seiten) return lo && klein(p) ? undefined : teil(p, col, k, w, g.seiten);
    if (g.dach && !k && g.mk !== M.stone) {
      if (from === 1) return teil(p, col, k, w, ZIEGEL);
      if (!g.mk) return teil(p, col, k, w, DECK);
    }
    if (g.fuge && (!g.mk || g.same)) return teil(p, col, k, w, FUGE);
    if (lo && klein(p)) return;
    return H8.call(this, p, col, k, from, w);
  };
  // Was in der Wand steckt, zeigt seine Rückseite nie
  g.hq = function (m, a0, b0, a1, b1, v0, v1, o0, o1, col, k = 0, o2 = o1, bev = 0, from = 0) {
    return G.prototype.hq.call(this, m, a0, b0, a1, b1, v0, v1, o0, o1, col, k, o2, bev, from || +(o0 <= 0.001 && o0 >= -0.12 && o1 > 0.01 && !k));
  };
  g.arc = function (m, u, v, r0, r1, a0, a1, n, o0, o1, col, k = 0) {
    if (o1 > o0 && o0 <= 0.12 && o0 > -0.35) g.seiten = r1 < 0.5 && n > 5 ? RING : STEIN;
    G.prototype.arc.call(this, m, u, v, r0, r1, a0, a1, n, o0, o1, col, k);
    g.seiten = null;
  };
  if (!lo) return;
  g.tube = function (a, b, r, col, n) {
    if (r > 0.05) G.prototype.tube.call(this, a, b, r, col, 4);
  };
  g.sphere = function (c, x, y, z, col, k = 0) {
    if (x + z > 0.3) G.prototype.sphere.call(this, c, x, y, z, col, k, 6, 4);
  };
  g.leaf = g.puff = leer;
}
const imDach = (g, f) => {
  const a = g.dach;
  g.dach = 1;
  const q = f();
  g.dach = a;
  return q;
};
export const satteldach = (g, f, o) => imDach(g, () => B2.roof(g, f, g.lo && o.mat === 'stein' ? { ...o, mat: 'putz' } : o, o.D > 1.6 || g.lo ? g.zk : 1)),
  kegeldach = (g, ...a) => imDach(g, () => P.coneRoof(g, ...a)),
  zeltdach = (g, ...a) => imDach(g, () => B2.zelt(g, ...a)),
  schleppdach = (g, ...a) => imDach(g, () => B2.lean(g, ...a)),
  gaube = (g, ...a) => imDach(g, () => B2.gaube(g, ...a));
// Fenster. Leicht: Scheibe, Sturz und Bank
export function fenster(g, m, u, v, w, h, r, o = {}) {
  if (!g.lo && (g.grob > 1.3 || g.fern) && o.deep && (o.kind === 'arch' || o.kind === 'gothic')) return schlicht(g, m, u, v, w, h, r, o);
  if (!g.lo) return P.win(g, m, u, v, w, h, r, o);
  const id = r() * 0.98,
    z = o.deep ? -o.deep : 0.09,
    c = o.frame || P.PAL.timber[1];
  g.qk = o.lead || M.raute;
  g.quad(m.at(u - w / 2, v, z), m.at(u + w / 2, v, z), m.at(u + w / 2, v + h, z), m.at(u - w / 2, v + h, z), hex(0x2c3f4a), K.glow, null, id);
  g.qk = 0;
  for (const [a, b] of [[v - 0.14, v], [v + h, v + h + 0.18]]) g.hx(m, u - w / 2 - 0.16, u + w / 2 + 0.16, a, b, -0.02, 0.14, c);
  for (const s of [-1, 1]) g.hx(m, u + (s * w) / 2 - (s < 0 ? 0.16 : 0), u + (s * w) / 2 + (s > 0 ? 0.16 : 0), v, v + h, -0.02, 0.11, c);
}
// Bogenfenster aus wenigen großen Steinen, für Rückseiten und sehr große Bauten
const schlicht = phase(function (g, m, u, v, w, h, r, { kind, frame, deep, lead, mull, vorhang, box }) {
  const A = P.mkArch(w, kind === 'gothic' ? w * 0.42 : 0),
    s = v + h - A.rise,
    id = r() * 0.98,
    o = -deep,
    mk = g.mk,
    c = () => P.stoneC(r, frame, 0.5),
    fl = (x0, x1, y0, y1, z, col, l) => {
      g.qk = l;
      g.quad(m.at(x0, y0, z), m.at(x1, y0, z), m.at(x1, y1, z), m.at(x0, y1, z), col, K.glow, null, id);
      g.qk = 0;
    };
  g.piv = m.at(u, v + h / 2, o);
  fl(u - w / 2 - 0.02, u + w / 2 + 0.02, v - 0.02, v + h + 0.02, o, hex(0x2c3f4a), lead || M.raute);
  g.piv = null;
  if (vorhang) for (const e of [-1, 1]) fl(...[u + (e * w) / 2, u + e * w * 0.27].sort((a, b) => a - b), v, v + h, o + 0.009, vorhang, 0);
  A.ring(g, m, u, s, 0.19, o - 0.03, 0.12, c, null, 0.36);
  for (const e of [-1, 1]) P.quoins(g, m, u + (e * w) / 2, e, v, s, frame, r, { o0: o - 0.03, o1: 0.1, w: [0.17, 0.27], over: 0, h: 0.52 });
  g.brick(m, u - w / 2 - 0.22, u + w / 2 + 0.22, v - 0.14, v, o - 0.03, 0.2, c());
  g.mk = M.stone;
  if (mull ?? w > 0.72) {
    const B = P.mkArch(w / 2 - 0.04, kind === 'gothic' ? w * 0.2 : 0);
    g.hq(m, u - 0.035, u + 0.035, u - 0.035, u + 0.035, v, s + B.rise * 0.75, o, o + 0.08, frame, 0, o + 0.08, 0, 1);
    for (const e of [-1, 1]) B.ring(g, m, u + (e * w) / 4, s - 0.02, 0.05, o, o + 0.07, frame, null, 0.34);
  } else if (w > 0.55) g.hq(m, u - 0.025, u + 0.025, u - 0.025, u + 0.025, v, v + h, o, o + 0.04, P.IRON, 0, o + 0.04, 0, 1);
  g.mk = mk;
  if (box) P.flowerBox(g, m, u, v - 0.04, w, r);
}, 1);
// Mauer aus einem Stück, der Stein ist gemalt
export function gemalt(g, m, L, v0, v1, mat, ops, st, r) {
  P.plaster(g, m, L, v0, v1, ops, mat === 'stein' ? st.sc : mat === 'ziegel' ? st.bc : mat === 'holz' ? st.wc : st.pc, r, 9, 0.25, st.sc, 0, mat === 'stein' ? M.bruch : mat === 'ziegel' ? M.verband : mat === 'holz' ? M.stuelp : M.putz);
}
