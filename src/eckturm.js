// Ecktürmchen an Häusern: wo eins hinpasst und wie es gebaut wird. Benutzt von house.js (reiche Häuser)
// und vom Umbau „Ecktürmchen“ in umbau-art-wand.js, damit beide gleich gut in der Ecke sitzen.
import { Frame, roundMap, M } from './geo.js';
import { hyp, clamp, mixc, vary, TAU } from './util.js';
import * as P from './parts.js';
import * as J from './join.js';
const { PAL, stoneC, polyMap } = P;
// Platz an der Ecke cx, cz (je 1 oder -1) des obersten Stockwerks. Das Türmchen sitzt etwas in der Ecke,
// so greifen beide Wände in seine Mauer. x, z: Mitte im Haus, y: Fußboden, tief: Länge der Konsole darunter,
// zt: wo ihre Spitze auf der Hausecke des Stockwerks darunter liegt, längs der Schräge gemessen
export function lage(PL, cx, cz) {
  const { lv, n, f, L, D } = PL,
    o = lv[n - 1],
    u = lv[Math.max(0, n - 2)],
    X = PL.tight[cx > 0 ? 0 : 1] ? L / 2 : o.hw,
    Z = PL.tight[cz > 0 ? 2 : 3] ? D / 2 : o.hd,
    R = clamp(Math.min(o.hw, o.hd) * 0.36, 0.72, 0.98),
    i = R * 0.2,
    x = cx * (X - i),
    z = cz * (Z - i),
    y = n > 1 ? o.y - 0.14 : PL.eave - 1.1,
    auf = clamp(0.4 + PL.p * 0.4, 0.75, 1.05) + (PL.s.rk === 'stroh' ? 0.12 : 0),
    p = f.p(x, 0, z);
  return { cx, cz, x, z, y, R, H: PL.eave + auf - y, tief: n > 2 ? 1.4 : n > 1 ? 1.25 : 1.05, zt: Math.SQRT2 * (i - (n > 1 ? Math.min(X - u.hw, Z - u.hd) : 0)) - 0.05, f: [p[0], p[1] + y, p[2], f.r + Math.atan2(cx, cz)] };
}
// Halbmesser in der Höhe y über dem Hausboden, Konsole eingerechnet
const rund = (t, y) => (y > t.y + t.H + 0.4 || y < t.y - t.tief ? 0 : y > t.y ? t.R : t.R * (1 - (t.y - y) / t.tief) ** 0.75);
// Steht an der Wandkarte m bei u, Breite w, zwischen v0 und v1 ein Türmchen im Weg?
export const imWeg = (T, PL, m, u, w, v0, v1, luft = 0.12) =>
  T.some((t) =>
    [-0.5, 0, 0.5].some((a) => {
      const p = m.at(u + a * w, v0, 0),
        [x, z] = J.loc(PL, p[0], p[2]),
        d = hyp(x - t.x, z - t.z);
      return [0, 0.5, 1].some((b) => {
        const r = rund(t, p[1] - PL.f.y + b * (v1 - v0));
        return r && d < r + luft;
      });
    }),
  );
// Liegt die Ecke von t an der Seite s (0 vorn, 1 rechts, 2 hinten, 3 links), und bei welchem u der Wand mit Länge L?
export const anSeite = (t, s, L) => {
  if ((s % 2 ? t.cx : t.cz) !== (s === 0 || s === 1 ? 1 : -1)) return null;
  return [t.cx, -t.cz, -t.cx, t.cz][s] > 0 ? L : 0;
};
// Ring aus einzelnen Steinen um die Mauer m
function ring(g, m, v, h, o, c, q, N = 14) {
  const mk = g.mk,
    U = m.L;
  g.mk = M.stone;
  for (let i = 0; i < N; i++) g.hq(m, (U * i) / N + 0.003, (U * (i + 1)) / N - 0.003, (U * i) / N + 0.003, (U * (i + 1)) / N - 0.003, v, v + h, -0.06, o, stoneC(q, c, 0.45), 0, o * 0.85, 0.01, 1);
  g.mk = mk;
}
// t: aus lage(), X: Aussehen des Hauses, r: Würfel. helm: kegel, zwiebel oder zinnen, ku: Farbe der Zwiebel
export function eckturm(g, t, X, r, { rk, rc, lead, helm = 'kegel', ku = null, flag = null } = {}) {
  const { R, H, tief, zt } = t,
    holz = X.mat === 'fach' || X.mat === 'holz',
    n = holz ? 8 : 0, // Zimmerleute bauen achteckig, Maurer rund
    // eine Fläche des Achtecks schaut genau über die Ecke, die beiden daneben laufen mit den Hauswänden
    f = new Frame(t.f[0], t.f[1], t.f[2], t.f[3] - (n ? TAU / 16 : 0)),
    e = n ? TAU / 16 : 0,
    m = polyMap(f, R, R, H, 0, n),
    U = m.L,
    mk = g.mk,
    r0 = g.r,
    fr = mixc(X.sc, PAL.plaster[3], 0.3),
    ziegel = X.mat === 'stein' && X.st > 2,
    // die Mitte wandert auf dem Weg nach unten zur Hausecke. k: 0 oben, 1 Spitze
    q = (k) => R * (1 - k) ** 0.75 + 0.13 * k,
    fuss = {
      at: (u, v, o) => {
        const k = clamp(-v / tief),
          a = u / R,
          w = q(k) * P.eck(a, n) + o,
          c = zt * k;
        return f.p(Math.sin(a) * w + Math.sin(e) * c, v, Math.cos(a) * w + Math.cos(e) * c);
      },
    };
  g.r = r;
  // Fenster schauen nach vorn und an beiden Hauswänden entlang
  const fen = holz ? [-1, 0, 1].map((i) => i * (TAU / 8) + e) : [-1.02, 0, 1.02],
    sims = H > 2.6 ? 0.96 : 0.58,
    fh = Math.min(1.02, H - sims - (H > 2.6 ? 0.6 : 0.36));
  if (holz) {
    const tc = () => vary(r, X.tc, 0.1),
      to = X.to || 0.1,
      ecken = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i / 8) * U);
    // Konsole: Haut zwischen acht geschwungenen Knaggen, die auf dem Eckpfosten des Hauses stehen
    const N = 5,
      brett = X.mat === 'holz' || X.inf; // unter Ziegeln und Bruchstein Bretter
    for (let j = 0; j < N; j++) {
      const [a, b] = [(-tief * (j + 1)) / N, (-tief * j) / N];
      for (const u of ecken) {
        g.mk = brett ? M.wood : M.putz;
        g.hx(fuss, u, u + U / 8, a, b, -0.1, 0, brett ? vary(r, X.wc, 0.08) : X.pc);
        g.mk = M.wood;
        const w = 0.075 * (1 - (0.45 * (j + 0.5)) / N) * (R / q((j + 0.5) / N)); // u zählt am oberen Rand
        g.hx(fuss, u - w, u + w, a - 0.01, b + 0.01, -0.05, 0.07, tc());
      }
    }
    g.cyl(f, Math.sin(e) * zt, -tief - 0.2, Math.cos(e) * zt, 0.07, 0.19, 0.26, 8, X.tc);
    // Wände
    if (X.mat === 'holz') P.boards(g, m, U, 0, H, [], X.wc, r, { w: U / 24 });
    else {
      const inf = X.inf || 0;
      P.plaster(g, m, U, 0, H, [], inf ? (inf > 5 ? X.sc : X.bc) : X.pc, r, U / 7.999, 0.2, X.sc, 0, inf ? (inf > 5 ? M.bruch : M.verband) : M.putz);
    }
    g.mk = M.wood;
    for (const u of ecken) g.hx(m, u - 0.075, u + 0.075, 0, H, -0.03, to, tc());
    const riegel = (v, h, o) => ecken.forEach((u) => g.hx(m, u - 0.02, u + U / 8 + 0.02, v, v + h, -0.03, o, tc()));
    riegel(-0.02, 0.17, to + 0.05);
    riegel(H - 0.14, 0.15, to + 0.03);
    if (X.mat === 'fach') {
      riegel(sims - 0.14, 0.1, to - 0.015);
      riegel(sims + fh + 0.05, 0.1, to - 0.015);
      // Brüstung: Kreuze, Rauten oder Streben
      const art = r.i(3),
        k = U / 8;
      ecken.forEach((u, i) => {
        const [a, b, c, d] = [u + 0.07, u + k - 0.07, 0.15, sims - 0.14],
          s = (...l) => g.beam(m, ...l, 0.085, -0.02, to - 0.03, tc());
        if (art === 0) s(a, c, b, d), s(b, c, a, d);
        else if (art === 1) for (const [p, q] of [[0, 1], [1, 2], [2, 3], [3, 0]]) {
          const o = [[(a + b) / 2, c], [b, (c + d) / 2], [(a + b) / 2, d], [a, (c + d) / 2]];
          s(...o[p], ...o[q]);
        } else i % 2 ? s(a, c, b, d) : s(b, c, a, d);
      });
    }
  } else {
    // Konsole aus Steinringen, jeder steht ein Stück über den darunter vor
    const N = 4;
    for (let j = 0; j < N; j++) {
      const [a, b] = [(-tief * (j + 1)) / N, (-tief * j) / N],
        k = j / N,
        w = q(k),
        c = zt * ((j + 0.5) / N),
        T = roundMap(f.sub(0, 0, c), w, w, 1, 0),
        z = j < 2 ? 12 : 8,
        h = b - a;
      g.mk = M.stone;
      for (let i = 0; i < z; i++) {
        const [u, v] = [(T.L * i) / z + 0.003, (T.L * (i + 1)) / z - 0.003],
          l = stoneC(r, j % 2 ? X.sc : fr, 0.45);
        g.hq(T, u, v, u, v, a - 0.02, a + h * 0.6, -Math.min(0.42, w), -0.16 * w, l, 0, 0.02);
        g.hq(T, u, v, u, v, a + h * 0.6, b, -Math.min(0.42, w), 0.03, l, 0, 0.03, 0.01, 1);
      }
    }
    g.mk = mk;
    if (X.mat === 'stein' && !ziegel) P.mauer(g, m, U, 0, H, [], X.sc, r, { st: X.st, seg: 0.5, bc: X.bc });
    else P.plaster(g, m, U, 0, H, [], ziegel ? X.bc : X.pc, r, 0.42, 0.2, X.sc, 0, ziegel ? M.verband : M.putz);
    ring(g, m, -0.02, 0.16, 0.12, fr, r);
    if (ziegel && X.st === 4) for (const v of [sims + 0.1, sims + 0.96]) ring(g, m, v, 0.22, 0.03, X.sc, r);
    if (H > 3) ring(g, m, sims + fh + 0.42, 0.12, 0.09, fr, r);
    ring(g, m, H - 0.2, 0.2, 0.15, fr, r);
  }
  g.mk = mk;
  for (const a of fen)
    P.win(g, m, ((a + TAU) % TAU) * R, sims, R > 0.85 && !holz ? 0.5 : 0.44, fh, r, {
      kind: holz ? 'rect' : 'arch',
      frame: holz ? X.fc || X.tc : fr,
      lead,
      vor: holz ? 0.05 : 0,
    });
  const d = new Frame(f.x, f.y, f.z, f.r);
  if (helm === 'zinnen') {
    P.battle(g, roundMap(d, R + 0.06, R + 0.06, 1, H), TAU * (R + 0.06), 0.35, r, X.sc, { w: 0.34, gap: 0.24, h: 0.4, t: 0.25 });
    g.cyl(d, 0, H, 0, R, R, 0.12, 12, fr);
  } else if (helm === 'zwiebel') P.dome(g, d, H + 0.02, [[1.32, 0], [1.1, 0.16], [0.86, 0.34], [0.95, 0.65], [1.06, 0.95], [0.86, 1.3], [0.4, 1.7], [0.08, 2.2]].map(([a, b]) => [a * R * 0.94, b * R * 0.94]), ku || PAL.schiefer[0], r, holz ? 8 : 12);
  else {
    const stroh = rk === 'stroh';
    P.coneRoof(g, d, H, (R + 0.3) * (n ? 1.02 : 1), R * r.r(2.3, 2.9) + 0.3, stroh ? 'schindel' : rk, stroh ? PAL.schindel[1] : rc, r, { flag, poly: n });
  }
  g.r = r0;
  g.mk = mk;
}
