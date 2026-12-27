// Baustelle: legt fest, in welcher Reihenfolge ein Bau entsteht, und stellt Rohbau, Gerüst, Material und Leute dazu.
// Der Zeitplan steckt als aS in den Ecken (Beginn, Bewegung, Abgang), die Bewegung selbst rechnet bauP in shade.js.
import * as T from '../vendor/three.webgpu.js';
import { G, Frame, M, K, takt } from './geo.js';
import { hex, vary, mixc, rng, lerp, clamp, inside, sample, TAU, hyp, FELD } from './util.js';
import { roofY, hipE, endX, endZ } from './join.js';
import { WL } from './shade.js';
import { PAL, FLOWERS } from './parts.js';
import { mini } from './props.js';
import { OFFEN } from './extra.js';
// Bewegungen: siehe bauP
const STEIN = 1,
  WAND = 2,
  STAND = 3,
  FALL = 4,
  SEITE = 5,
  POP = 6,
  ZIEGEL = 7,
  RAD = 8,
  LAST = 9,
  SEIL = 10;
// Abgang: 0 schrumpft, 1 rutscht am Gerüst hinab, 2 nach oben weg, 3 wandert in den Bau
const WEG = 0,
  AB = 1,
  AUF = 2,
  REIN = 3;
const FRESH = [hex(0xc9a066), hex(0xb98d54), hex(0xd2ae78)],
  POLE = [hex(0x9a7b50), hex(0x8a6c45), hex(0xaa8a5c)],
  PLANK = [hex(0xb8935c), hex(0xa58050), hex(0xc4a26c)],
  ROPE = hex(0x9c8455),
  ERDE = [hex(0x7a5a3a), hex(0x6a4c30), hex(0x8a6a46)],
  EISEN = hex(0x3a3a3e);
const ti = (t) => clamp(Math.round((t + 20) * 250), 1, 65535),
  mo = (ty, du) => ty * 4096 + clamp(Math.round(du * 100), 1, 4095);
// Alle Ziegelarten; und Bemaltes, das erst auf die fertige Wand darf
const ziegel = (m) => m >= M.tile && m <= M.pfanne,
  farbe = (m) => (m >= M.zier && m < M.verband) || (m >= M.fries && m < M.schuppe);
export { FELD };
export const AFTER = 2.6; // so lange bleibt der Richtkranz nach dem letzten Handgriff
// Eckdaten eines Baus. P = Bauplan aus join.js, sonst grob nach Höhe
export function plan(it, P, c, top) {
  if (it.pts || it.t === 'platz' || OFFEN[it.t] === 2) {
    // ein Platz wird im Kreis gepflastert, ein Friedhof an seiner Mauer entlang
    const l = sample(it.pts || (it.w && [[-1, 1], [1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => ((q) => [q[0], q[2]])(new Frame(it.x, 0, it.z, it.rot || 0).p((a * it.w) / 2, 0, (b * it.d) / 2)))) || [...Array(13)].map((_, i) => [it.x + Math.sin(i * 0.5236) * it.r * 0.6, it.z + Math.cos(i * 0.5236) * it.r * 0.6]), 0.5),
      L = l.at(-1).s;
    return { it, pts: l, L, T: Math.min(3.6, 0.8 + L * 0.09), y0: 0, f: new Frame(), hw: 1, hd: 1, top: 1 };
  }
  const S = { it, y0: c.y0, ym: c.ymin };
  if (P?.lv && !P.box) {
    Object.assign(S, { P, f: P.f, hw: P.hw, hd: P.hd, lv: P.lv, eave: P.eave, ridge: P.ye + P.H, y0: P.y0 });
    S.T = clamp(4.5 + P.n * 0.75 + Math.max(0, P.L * P.D - 26) * 0.018, 5.2, 9);
  } else {
    const h = Math.max(1.2, top - c.y0),
      r = it.r && !it.w ? it.r : 0,
      // nicht aus der fertigen Höhe, damit der Rohbau beim Loslassen stehen bleibt
      e = { tower: it.h * 2.6, keep: Math.max(2, it.h) * 2.7, mill: it.h * 2.5, church: 2.6 + it.h * 0.9, inn: it.h * 2.6, abbey: it.h * 2.6, market: 3, smithy: 2.8 }[it.t] || Math.min(h * 0.6, 5.5),
      n = Math.max(1, Math.round(e / 2.6));
    Object.assign(S, { round: r, f: new Frame(it.x, c.y0, it.z, it.rot || 0), hw: r || (it.w || 1.4) / 2, hd: r || (it.d || 1.4) / 2, eave: e, ridge: h });
    // Bootswerft: Gerüst und Leute nur um das Dach am Land, davor ist Wasser
    if (it.t === 'werft') Object.assign(S, { f: S.f.sub(-it.w * 0.12, 0, 2.3 - it.d / 2), hw: Math.min(it.w * 0.36, 2.5), hd: 2.1 });
    if (FELD[it.t]) Object.assign(S, FELD[it.t](it, S));
    S.lv = [...Array(n)].map((_, k) => ({ y: (k * e) / n, h: e / n, hw: S.hw, hd: S.hd }));
    S.T = clamp(4 + h * 0.36 + (S.hw * S.hd) / 26, 5.2, 10);
  }
  S.top = S.ridge;
  return S;
}
// Wann beginnt Stockwerk k, wie lange dauert eines
const slot = (S, k) => (S.P ? S.T * (0.11 + (0.46 * k) / S.lv.length) : S.T * (0.1 + (0.74 * S.lv[Math.min(k, S.lv.length - 1)].y) / Math.max(S.ridge, 1))),
  span = (S) => (S.P ? (S.T * 0.46) / S.lv.length : (S.T * 0.74 * S.lv[0].h) / Math.max(S.ridge, 1));
// Zeitplan für jedes Teil eines fertigen Bauwerks, zwei Zahlen je Ecke
export function stages(g, S) {
  const n = g.n,
    [P, A, , F, W] = g.D,
    out = new Uint16Array(n * 8),
    { T: D, f, lv } = S,
    { c, s } = f,
    fy = S.y0,
    house = !!S.P,
    straw = S.P?.s.rk === 'stroh',
    slope = house ? hyp(S.P.W, S.P.H) / 0.42 : 1,
    hx = house ? endX(S.P, 0) : 0,
    hx1 = house ? endX(S.P, 1) : 0,
    ph = ((S.it.seed || 0) % 97) / 97,
    nl = lv?.length || 1,
    d = lv ? span(S) : 0;
  let near = 0;
  for (let q = 0, e; q < n; q = e) {
    const a = q * 16,
      w = A[a + 3],
      px = A[a],
      py = A[a + 1],
      pz = A[a + 2];
    for (e = q + 1; e < n && A[e * 16 + 3] === w && A[e * 16 + 1] === py && A[e * 16] === px; ) e++;
    let x0 = 1e9,
      y0 = 1e9,
      z0 = 1e9,
      x1 = -1e9,
      y1 = -1e9,
      z1 = -1e9;
    for (let i = q * 12, m = e * 12; i < m; i += 3) {
      const x = P[i],
        y = P[i + 1],
        z = P[i + 2];
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
    const hy = y1 - y0,
      hh = hyp(x1 - x0, z1 - z0),
      k = Math.floor(w),
      rd = ((w - k) * 97.13) % 1,
      fl = F[q],
      st = (fl >> 3) & 3,
      mk = W[q],
      y = py - fy;
    let t = 0,
      ty = POP,
      du = 0.4;
    if (S.pts) {
      // Weg oder Mauer: eine Welle von einem Ende zum anderen
      for (let i = 0, b = 1e9; i < 5; i++) {
        const o = [near - 1, near, near + 1, near + 2, near - 2][i],
          l = S.pts[o];
        if (l) {
          const v = hyp(l.x - px, l.z - pz);
          if (v < b) (b = v), i || (near = o);
        }
      }
      let b = 1e9;
      for (let i = 0; i < S.pts.length; i++) {
        const v = (S.pts[i].x - px) ** 2 + (S.pts[i].z - pz) ** 2;
        if (v < b) (b = v), (near = i);
      }
      t = front(S, S.pts[near].s) + clamp((y0 - S.gy(px, pz)) / S.H, 0, 1.6) * S.wv * 0.62 + rd * 0.12;
      ty = mk === M.stone || S.it.t === 'path' ? STEIN : mk === M.wood ? STAND : POP;
      du = 0.45;
    } else {
      const lx = (px - f.x) * c - (pz - f.z) * s,
        lz = (px - f.x) * s + (pz - f.z) * c,
        g0 = (Math.atan2(lx / S.hw, lz / S.hd) / TAU + 0.5 + ph) % 1;
      let l = 0;
      while (l < nl - 1 && y > lv[l + 1].y - 0.03) l++;
      const h = lv[l].h,
        v = clamp((y - lv[l].y) / h),
        v0 = clamp((y0 - fy - lv[l].y) / h),
        at = slot(S, l),
        up = clamp((y - S.eave) / Math.max(0.5, S.ridge - S.eave));
      if (st === 2 || (k > 1 && !st)) t = D * (0.87 + 0.1 * rd);
      else if (y < 0.16 && !st && y0 < fy + 0.1) {
        // Fundament
        t = D * (0.015 + 0.06 * g0 + 0.035 * clamp((y0 - S.ym) / Math.max(0.6, fy - S.ym)));
        ty = mk === M.stone ? STEIN : WAND;
        du = 0.5;
      } else if (!house) {
        // Alles andere: einfach nach Höhe, je Werkstoff etwas versetzt
        const u = clamp((y0 - fy) / S.ridge),
          b = D * (0.1 + 0.74 * u);
        if (st === 1) (t = b + D * 0.07 + rd * 0.05), (ty = k === K.glow ? POP : SEITE);
        else if (mk === M.stone) (t = D * (0.1 + (0.74 * (Math.floor((y0 - fy) / 0.36) + g0) * 0.36) / S.ridge)), (ty = STEIN), (du = 0.42);
        else if (mk === M.wood) (t = b - D * 0.015 + g0 * 0.2), (ty = hy > hh * 1.4 ? (hy > 1 ? STAND : SEITE) : FALL), (du = 0.5);
        else if (ziegel(mk)) (t = b + D * 0.05 + g0 * 0.35), (ty = ZIEGEL), (du = 0.35);
        else if (farbe(mk)) (t = b + D * 0.08), (ty = POP);
        else if (hy > 0.3) (t = b + 0.15), (ty = WAND), (du = Math.max(0.2, (D * 0.74 * hy) / S.ridge));
        else (t = b + D * 0.03 + g0 * 0.1), (ty = FALL);
        t = Math.min(t, D * 0.9);
      } else if (st === 3) {
        // Kamin: außen wächst er mit der Wand, über dem Dach zuletzt
        t = y < S.eave ? at + d * (0.1 + 0.75 * v) : D * (0.84 + 0.07 * clamp((y - S.eave) / (S.ridge + 1.3 - S.eave)));
        ty = STEIN;
        du = 0.35;
      } else if (fl & 4) {
        if (fl & 32) {
          // Giebel
          t = D * (st || farbe(mk) ? 0.69 + 0.02 * rd : 0.575 + 0.085 * up);
          ty = farbe(mk) ? POP : st ? (k === K.glow ? POP : SEITE) : mk === M.stone ? STEIN : mk === M.wood ? FALL : WAND;
          du = ty === WAND ? 0.25 : 0.4;
        } else {
          // Dach: Reihe für Reihe von der Traufe zum First, jede läuft einmal durch
          const r = Math.floor(clamp((y - S.eave + 0.45) / (S.ridge - S.eave + 0.4)) * slope),
            u = clamp((lx + hx1) / (hx + hx1));
          t = D * (0.66 + (0.2 * (r + (r % 2 ? 1 - u : u) * 0.9 - (mk ? 0 : 0.35))) / (slope + 1));
          ty = mk ? ZIEGEL : SEITE;
          du = mk ? 0.36 : 0.26;
        }
      } else if (y > S.eave + 0.12) {
        // Gauben, Türmchen
        t = D * (0.8 + 0.09 * up + (st ? 0.03 : ziegel(mk) ? 0.02 : 0));
        ty = st ? (k === K.glow ? POP : SEITE) : ziegel(mk) ? ZIEGEL : mk === M.stone ? STEIN : mk === M.wood ? FALL : WAND;
        du = 0.35;
      } else {
        const holz = (l ? S.P.s.mat : S.P.s.gm) === 'holz';
        if (st === 1) {
          t = at + d * (0.72 + 0.25 * g0);
          ty = k === K.glow ? POP : SEITE;
        } else if (farbe(mk)) {
          t = at + d * (0.84 + 0.12 * g0);
          du = 0.3;
        } else if (mk === M.stone) {
          const r = Math.max(3, Math.round(h / 0.36));
          t = at + (d * (0.03 + 0.78 * (Math.min(r - 1, Math.floor(v * r)) + g0))) / r;
          ty = STEIN;
        } else if (mk === M.wood || mk === M.box) {
          if (holz && hy > 0.35 && hy > hh) (t = at + d * (0.2 + 0.55 * g0)), (ty = SEITE);
          else if (hy > hh * 1.8) (t = at + d * (0.04 + 0.2 * g0)), (ty = hy > 0.9 ? STAND : SEITE), (du = 0.62);
          else if (hh > hy * 2.2 && hh > 0.5) (t = at + d * ((v < 0.12 ? 0 : v > 0.86 ? 0.28 : 0.38) + 0.12 * g0)), (ty = FALL), (du = 0.55);
          else (t = at + d * (0.34 + 0.16 * g0)), (ty = SEITE);
        } else if (mk === 0) {
          // Mörtel hinter den Steinen
          t = at + d * (0.08 + 0.76 * v0);
          ty = WAND;
          du = Math.max(0.12, (d * 0.76 * hy) / h);
        } else {
          // Gefache und jeder andere Wandbelag
          t = at + d * ((mk === M.feld || mk === M.feld + 1 ? 0.5 : 0.42) + 0.32 * v0 + 0.06 * g0);
          ty = hy < 0.12 ? POP : WAND;
          du = Math.max(0.2, (d * 0.34 * hy) / h);
        }
      }
    }
    const a0 = ti(t + rd * 0.05),
      m = mo(ty, du);
    for (let i = q * 8, z = e * 8; i < z; i += 2) {
      out[i] = a0;
      out[i + 1] = m;
    }
  }
  return takt(out, 2);
}
// Umbau: nur neue Teile bewegen sich, kurz und von unten nach oben. on(q) sagt, ob Fläche q neu ist
export function quick(g, on, b, hi) {
  const [, A, , , W] = g.D,
    out = new Uint16Array(g.n * 8);
  for (let q = 0; q < g.n; q++) {
    if (!on(q)) continue;
    const a = q * 16,
      rd = (A[a + 3] * 7.3) % 1,
      mk = W[q],
      t = ti(clamp((A[a + 1] - b) / hi) * 0.5 + rd * 0.14),
      m = mo(mk === M.stone ? STEIN : ziegel(mk) ? ZIEGEL : POP, 0.42);
    for (let i = q * 8; i < q * 8 + 8; i += 2) {
      out[i] = t;
      out[i + 1] = m;
    }
  }
  return takt(out, 2);
}
// Bauplan, der sich zu jedem Teil merkt, wann es kommt und geht
class Werk extends G {
  constructor(seed) {
    super(seed);
    this.L = [];
    this.mk = M.wood;
    this.on();
  }
  // Beginn (null = steht schon), Bewegung, Dauer, Ende (null = bleibt), Abgang, Hubhöhe
  on(t = null, ty = POP, du = 0.45, t1 = null, st = WEG, am = 0) {
    this.w = [t === null ? 0 : ti(t), t === null ? mo(POP, 0.01) : mo(ty, du), t1 === null ? 0 : ti(t1), st * 4096 + Math.round(am * 100)];
    return this;
  }
  quad(...a) {
    const n = this.n;
    super.quad(...a);
    if (this.n > n) this.L.push(this.w);
  }
  aS() {
    const o = new Uint16Array(this.n * 16);
    this.L.forEach((w, q) => {
      for (let i = 0; i < 4; i++) o.set(w, q * 16 + i * 4);
    });
    return takt(o, 4);
  }
}
// Seite s eines Gerüsts: at(u entlang, v hoch, o nach außen) im Rahmen des Baus
export function seite(S, s) {
  const hw = Math.max(...S.lv.map((l) => l.hw)),
    hd = Math.max(...S.lv.map((l) => l.hd));
  if (S.round) return { s: -1, L: TAU * (hw + 0.6), at: (u, v, o) => [Math.sin(u / (hw + 0.6)) * (hw + o), v, Math.cos(u / (hw + 0.6)) * (hw + o)] };
  const [L, at] = [
    [2 * hw, (u, v, o) => [u - hw, v, hd + o]],
    [2 * hd, (u, v, o) => [hw + o, v, hd - u]],
    [2 * hw, (u, v, o) => [hw - u, v, -hd - o]],
    [2 * hd, (u, v, o) => [-hw - o, v, u - hd]],
  ][s];
  return { s, L, at };
}
// Rohbau und Gerüst. full: ganze Baustelle, sonst nur die leichte Hülle beim Ziehen. env: Umgebung aus world.js
export function works(S, full, env) {
  const { it, f, lv, T: D, y0 } = S,
    g = new Werk((it.seed || 1) + 5),
    r = rng(it.seed || 1, 71),
    base = [];
  if (S.pts) return full ? zug(S, g, r, env) : { g };
  const w3 = (p) => f.p(p[0], p[1], p[2]),
    // Kantholz zwischen zwei Punkten in Hauskoordinaten
    bar = (p, q, w, col, h = w) => {
      const a = w3(p),
        b = w3(q),
        X = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        l = hyp(...X) || 1,
        z = Math.abs(X[1]) / l > 0.92 ? [f.c, 0, -f.s] : [-X[2] / hyp(X[0], X[2]), 0, X[0] / hyp(X[0], X[2])],
        y = [(z[1] * X[2] - z[2] * X[1]) / l, (z[2] * X[0] - z[0] * X[2]) / l, (z[0] * X[1] - z[1] * X[0]) / l],
        o = (e, i, j) => [0, 1, 2].map((k) => e[k] + (z[k] * i * w) / 2 + (y[k] * j * h) / 2);
      g.hex8([o(a, -1, -1), o(b, -1, -1), o(b, 1, -1), o(a, 1, -1), o(a, -1, 1), o(b, -1, 1), o(b, 1, 1), o(a, 1, 1)], col);
    },
    rod = (p, q, R, col, n = 5) => g.tube(w3(p), w3(q), R, col, n),
    gy = (p) => env.h(...((a) => [a[0], a[2]])(w3(p))) - y0,
    fr = () => vary(r, r.p(FRESH), 0.14),
    po = () => vary(r, r.p(POLE), 0.14),
    d = span(S),
    P = S.P,
    n = lv.length,
    kit = mixc(P ? P.s.sc : PAL.stone[0], PAL.stone[2], 0.4);
  // ---------- Hülle ----------
  // Grundmauer als flacher Kranz
  g.mk = M.stone;
  const ring = (hw, hd, st, fn) => {
    if (S.round) {
      const N = Math.max(10, Math.round((TAU * hw) / st));
      for (let i = 0; i < N; i++) {
        const a = (i / N) * TAU,
          b = ((i + 1) / N) * TAU;
        fn([Math.sin(a) * hw, Math.cos(a) * hw], [Math.sin(b) * hw, Math.cos(b) * hw], i);
      }
      return;
    }
    const C = [[-hw, hd], [hw, hd], [hw, -hd], [-hw, -hd]];
    for (let s = 0; s < 4; s++) {
      if (P && [P.gz[0], P.gx[0], P.gz[1], P.gx[1]][s] && fn.solo) continue;
      const [a, b] = [C[s], C[(s + 1) % 4]],
        N = Math.max(1, Math.round(hyp(b[0] - a[0], b[1] - a[1]) / st));
      for (let i = 0; i < N; i++) fn([lerp(a[0], b[0], i / N), lerp(a[1], b[1], i / N)], [lerp(a[0], b[0], (i + 1) / N), lerp(a[1], b[1], (i + 1) / N)], i + s, s);
    }
  };
  const stoneW = P ? P.s.gm === 'stein' : it.t !== 'mill' || S.round,
    rows = stoneW ? 2 : 1;
  g.on(null, POP, 1, D * 0.24, WEG);
  const g0 = Math.max(S.ym - y0 - 0.1, -1.6);
  ring(lv[0].hw - 0.1, lv[0].hd - 0.1, 0.85, (a, b, i) => {
    const k = (q) => [lerp(a[0], b[0], q), lerp(a[1], b[1], q)],
      [p, q] = [k(0.015), k(0.985)];
    for (let j = 0; j < rows; j++) {
      const y = 0.16 + (j ? 0.3 * (0.75 + r() * 0.5) : r() * 0.05),
        lo = j ? 0.17 : g0;
      bar([p[0], (lo + y) / 2, p[1]], [q[0], (lo + y) / 2, q[1]], y - lo, vary(r, kit, 0.2), 0.3);
    }
  });
  g.mk = M.wood;
  // Ständer, Schwellen, Rähme aus frischem Holz
  lv.forEach((l, k) => {
    const a = slot(S, k),
      hw = l.hw - 0.12,
      hd = l.hd - 0.12,
      top = l.y + l.h - 0.08;
    g.on(null, POP, 1, a + d * 0.62, WEG);
    if (S.round) {
      const N = Math.max(6, Math.round(hw * 3));
      ring(hw, hw, (TAU * hw) / N, (p, q) => {
        bar([p[0], l.y, p[1]], [p[0], top, p[1]], 0.12, fr());
        bar([p[0], top, p[1]], [q[0], top, q[1]], 0.12, fr());
      });
      return;
    }
    ring(hw, hd, 2.3, (p, q, i) => {
      bar([p[0], l.y + (k ? 0 : 0.2), p[1]], [p[0], top, p[1]], 0.14, fr());
      bar([p[0], top, p[1]], [q[0], top, q[1]], 0.14, fr());
      if (i % 3 === 0 && k < 5) bar([p[0], l.y + l.h * 0.45, p[1]], [lerp(p[0], q[0], 0.55), top, lerp(p[1], q[1], 0.55)], 0.09, fr());
    });
    // Deckenbalken
    g.on(null, POP, 1, D * 0.9, WEG);
    const N = Math.max(2, Math.round((2 * hw) / 1.5));
    for (let i = 1; i < N; i++) {
      const x = lerp(-hw, hw, i / N);
      bar([x, top + 0.02, -hd], [x, top + 0.02, hd], 0.12, fr());
    }
  });
  // Dachstuhl
  if (P) {
    const W = P.W,
      x0 = -endX(P, 1) - P.ox * 0.5,
      x1 = endX(P, 0) + P.ox * 0.5,
      F = P.form(),
      ry = (x, z) => roofY(P, x, z) - y0 - 0.2 * hyp(1, P.p),
      tm = (x) => {
        const i = x > 0 ? 0 : 1,
          h = P.hips[i];
        if (!h) return 1;
        const th = h === 1 ? 0 : 0.58;
        return clamp(th + ((1 - th) * (endX(P, i) + P.ox - Math.abs(x))) / hipE(P, h));
      },
      sp = (x, w) => {
        const t = tm(x);
        if (t < 0.12) return;
        for (const s of [1, -1]) {
          const q = (u) => {
            const z = F.z(u * 0.995, s);
            return [x, ry(x, z * 0.999), z];
          };
          bar(q(0.02), q(t * 0.5), w, fr());
          bar(q(t * 0.5), q(t * 0.985), w, fr());
        }
        if (t > 0.72) {
          const y = ry(x, W * 0.42) + 0.02;
          bar([x, y, -W * 0.4], [x, y, W * 0.4], w * 0.8, fr());
        }
      },
      N = Math.max(2, Math.round((x1 - x0) / 1.35));
    g.on(null, POP, 1, D * 0.9, WEG);
    for (let i = 0; i <= N; i++) sp(lerp(x0 + 0.06, x1 - 0.06, i / N), 0.13);
    const e = [0, 1].map((i) => (P.hips[i] ? endX(P, i) + P.ox - hipE(P, P.hips[i]) : i ? -x0 : x1)),
      rg = P.ye + P.H - 0.2 * hyp(1, P.p) - F.sag * 0.9;
    bar([-e[1], rg, F.dz], [e[0], rg, F.dz], 0.15, fr());
    for (const i of [0, 1])
      if (P.hips[i])
        for (const s of [1, -1]) {
          const th = P.hips[i] === 1 ? 0.03 : 0.58,
            k = i ? -1 : 1;
          bar([k * (endX(P, i) + P.ox - 0.05), P.ye + P.H * th - 0.2, F.z(th, s)], [k * e[i], rg, F.dz], 0.13, fr());
        }
    if (full) {
      // weitere Sparren schweben ein, dann Latten von der Traufe her
      for (let i = 0; i < N; i++) {
        g.on(D * (0.5 + (0.06 * i) / N), FALL, 0.55, D * 0.9, WEG);
        sp(lerp(x0, x1, (i + 0.5) / N), 0.11);
      }
      const R = Math.round(hyp(W, P.H) / 0.55);
      for (let j = 0; j < R; j++) {
        const u = (j + 0.4) / R,
          c = (i) => {
            const h = P.hips[i];
            if (!h) return i ? -x0 : x1;
            const th = h === 1 ? 0 : 0.58;
            return endX(P, i) + P.ox - (u > th ? (hipE(P, h) * (u - th)) / (1 - th) : 0);
          };
        for (const s of [1, -1]) {
          g.on(D * (0.575 + 0.07 * u + r() * 0.01), SEITE, 0.4, D * 0.9, WEG);
          const z = F.z(u, s),
            l = vary(r, FRESH[2], 0.12),
            y = (x) => ry(x, z) + 0.11,
            x = [-c(1) * 0.98, (c(0) - c(1)) / 2, c(0) * 0.98];
          for (const i of [0, 1]) bar([x[i], y(x[i]), z], [x[i + 1], y(x[i + 1]), z], 0.075, l, 0.045);
        }
      }
      // Richtkranz auf dem First
      const x = clamp(r.r(-0.3, 0.3) * (e[0] + e[1]), -e[1] + 0.3, e[0] - 0.3),
        t0 = D * 0.64;
      const q = [x, P.ye + P.H + F.dy(x, 1, 0), F.dz];
      S.kranz = w3([x, q[1] + 1.2, F.dz]);
      g.on(t0, STAND, 0.7, D + AFTER - 0.9, AUF);
      rod([q[0], q[1] - 0.3, q[2]], [q[0], q[1] + 0.95, q[2]], 0.035, fr());
      g.on(t0 + 0.35, POP, 0.6, D + AFTER - 0.9, AUF);
      const c0 = w3([q[0], q[1] + 0.95, q[2]]);
      g.mk = 0;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU,
          p = [q[0] + Math.sin(a) * 0.33, q[1] + 0.95 + Math.cos(a) * 0.33, q[2]];
        g.puff(w3(p), 0.1, 6, vary(r, hex(0x2f6a2a), 0.2), 0.15, 0.9, 0);
        if (i % 3 === 0) g.sphere(w3([p[0], p[1], p[2] + 0.09]), 0.05, 0.05, 0.05, FLOWERS[(i / 3) % 4 | 0], 0, 5, 4);
      }
      // bunte Bänder
      const B = [hex(0xc8342a), hex(0xe9b52e), hex(0x2f6aa8), hex(0xf0e8d6), hex(0xc8342a)];
      for (let i = 0; i < 5; i++) {
        const u = (i - 2) * 0.1,
          o = q[2] + (i % 2 ? 0.05 : -0.05),
          a = [q[0] + u, q[1] + 0.62, o];
        for (let j = 0; j < 4; j++) {
          const p = (k, e) => w3([a[0] + u * k * 0.5 + e * 0.035, a[1] - k * 0.17, o]);
          g.quad(p(j, -1), p(j, 1), p(j + 1, 1), p(j + 1, -1), B[i], K.cloth, w3([a[0], a[1] + 0.05, o]), 0.4);
        }
      }
      g.mk = M.wood;
      void c0;
    }
  }
  // Brandwand: solange nebenan schon ein Haus steht, sieht man nicht hinein
  if (P)
    for (const { O } of P.rel) {
      if (O.box) continue;
      const st = env.state(O.it.id);
      if (st === 'roh') continue;
      const t = st === 'da' ? null : st.at + slot(st.S, 0) + 0.3 - (env.at ?? 0);
      for (const i of [0, 1]) {
        if (!P.gx[i]) continue;
        const X = (i ? -1 : 1) * (P.L / 2 + P.gx[i] - 0.05),
          q = f.p(X * 1.02 + (i ? -0.3 : 0.3), 0, 0);
        if (!inside(O.it, q[0], q[2], 0.4)) continue;
        g.on(t, WAND, 1.6);
        g.mk = M.putz;
        const N = Math.ceil((2 * P.hd) / 0.7);
        for (let j = 0; j < N; j++) {
          const a = lerp(-P.hd, P.hd, j / N),
            b = lerp(-P.hd, P.hd, (j + 1) / N),
            h = (z) => roofY(P, X * 0.98, z) - y0 - 0.12,
            m = { at: (u, v, o) => f.p(X + o, v, u) };
          g.hq(m, a, b, a, b, -0.4, Math.min(h(a), h(b), P.ye + P.H - 0.3), -0.03, 0.03, vary(r, mixc(P.s.sc, PAL.plaster[0], 0.45), 0.05));
        }
        g.mk = M.wood;
      }
    }
  // ---------- Gerüst ----------
  const hwT = Math.max(...lv.map((l) => l.hw)),
    hdT = Math.max(...lv.map((l) => l.hd)),
    sides = [],
    gone = P ? [P.gz[0], P.gx[0], P.gz[1], P.gx[1]] : [0, 0, 0, 0];
  const mk = (s) => seite(S, s);
  for (let s = 0; s < (S.round ? 1 : 4); s++) {
    if (gone[s]) continue;
    const m = mk(s),
      ok = (u, o, pad) => {
        const p = w3(m.at(u, 0, o));
        return env.free(p[0], p[2], pad) && (it.t === 'speicher' || env.h(p[0], p[2]) > WL - 0.3); // Speicher: Gerüst auf Pfählen im Fleet
      },
      N = S.round ? Math.max(6, Math.round(m.L / 2)) : Math.max(2, Math.round(m.L / 2.1)),
      u0 = S.round ? 0 : -0.1,
      us = [...Array(N + (S.round ? 0 : 1))].map((_, i) => lerp(u0, m.L - u0, i / N)),
      str = us.some((u) => env.path(...((p) => [p[0], p[2]])(w3(m.at(u, 0, 1)))));
    m.oo = str ? 0.78 : 1.02;
    m.str = str;
    m.us = us;
    m.fr = us.map((u) => ok(clamp(u, 0.1, m.L - 0.1), m.oo, 0.1));
    if (m.fr.filter(Boolean).length > 1) sides.push(m);
  }
  const eh = S.eave,
    ds = n > 1 ? lv.slice(1).map((l) => l.y - 0.08) : [];
  ds.push(Math.max(1.3, eh - 0.5));
  const nd = ds.length,
    born = (j) => (j < nd - 1 ? slot(S, j + 1) - d * 0.22 : slot(S, n - 1) + d * 0.3),
    die = (j) => D * (0.875 + 0.085 * (1 - (j + 0.5) / nd));
  S.decks = ds.map((y, j) => ({ y: y + 0.06, a: born(j) + 0.35, b: die(j) }));
  S.sides = sides;
  for (const m of sides) {
    const { us, oo, fr: ok } = m,
      N = us.length,
      lad = r.i(N - 1),
      next = (i) => (S.round ? (i + 1) % N : i + 1),
      end = (i) => us[i] + (S.round && i === N ? m.L : 0);
    us.forEach((u, i) => {
      if (!ok[i]) return;
      for (const [a, o] of [0.24, oo].entries()) {
        const lo = gy(m.at(u, 0, o)) - 0.1;
        for (let j = 0; j < nd; j++) {
          const hint = !j && a && !m.str;
          if (!full && !hint) continue;
          const y = j ? ds[j - 1] + 0.75 : lo,
            z = ds[j] + (j === nd - 1 ? (a ? 1.05 : 0.5) : 0.95),
            x = (r() - 0.5) * 0.08;
          g.on(hint ? null : (j ? born(j - 1) + 0.25 : D * 0.05) + ((i * 0.31 + a * 0.4) % 1) * 0.35, STAND, 0.6, die(j) + r() * 0.012 * D, AB);
          rod(m.at(u + x, y, o), m.at(u - x, z, o), 0.05, po());
        }
      }
    });
    if (!full) continue;
    for (let i = 0; i < (S.round ? N : N - 1); i++) {
      const j = next(i);
      if (!ok[i] || !ok[j]) continue;
      const a = us[i],
        b = S.round && j === 0 ? m.L : end(j);
      ds.forEach((y, k) => {
        const t = born(k) + (i / N) * 0.3,
          t1 = die(k),
          ab = () => t1 + r() * 0.02 * D;
        // Riegel, Streichstangen, Geländer
        g.on(t, FALL, 0.5, ab(), AB);
        rod(m.at(a, y - 0.05, 0.02), m.at(a, y - 0.05, oo + 0.12), 0.04, po(), 4);
        if (i === N - 2) rod(m.at(b, y - 0.05, 0.02), m.at(b, y - 0.05, oo + 0.12), 0.04, po(), 4);
        g.on(t + 0.08, SEITE, 0.45, ab(), AB);
        rod(m.at(a - 0.12, y - 0.11, oo + 0.05), m.at(b + 0.12, y - 0.11, oo + 0.05), 0.042, po(), 4);
        rod(m.at(a - 0.12, y + 0.8, oo - 0.03), m.at(b + 0.12, y + 0.8 + (r() - 0.5) * 0.1, oo - 0.03), 0.035, po(), 4);
        // Bretter
        const q = m.str ? 2 : 3,
          w = (oo - 0.24) / q;
        for (let e = 0; e < q; e++) {
          g.on(t + 0.2 + e * 0.07, FALL, 0.45, ab(), AB);
          const o = 0.24 + (e + 0.5) * w,
            x = r() * 0.18;
          bar(m.at(a - 0.1 - x, y + 0.01 + r() * 0.012, o), m.at(b + 0.16 - x, y + 0.01 + r() * 0.012, o), w - 0.025, vary(r, r.p(PLANK), 0.16), 0.045);
        }
        // Stricke an den Knoten
        g.on(t + 0.3, POP, 0.3, t1, WEG);
        const p = w3(m.at(a, y - 0.1, oo));
        g.sphere(p, 0.075, 0.07, 0.075, ROPE, 0, 5, 3);
        // Kreuzstrebe
        if ((i + k) % 2 === 0) {
          g.on(t + 0.3, SEITE, 0.5, ab(), AB);
          const lo = k ? ds[k - 1] : gy(m.at(a, 0, oo + 0.06));
          rod(m.at(a, lo, oo + 0.06), m.at(b, y, oo + 0.06), 0.035, po(), 4);
        }
        // Leiter
        if (i === lad) {
          const lo = k ? ds[k - 1] + 0.05 : gy(m.at(a + 0.5, 0, oo + 0.55)),
            x = lerp(a, b, k % 2 ? 0.7 : 0.35),
            A = (v, e) => m.at(x + e * 0.17, lerp(lo, y + 0.75, v), k ? lerp(0.95, 0.5, v) * (oo / 1.02) : lerp(oo + 0.65, oo + 0.08, v));
          g.on(t + 0.25, STAND, 0.6, t1 + 0.01 * D, AB);
          for (const e of [-1, 1]) rod(A(0, e), A(1, e), 0.03, fr(), 4);
          const R = Math.round((y + 0.75 - lo) / 0.32);
          g.on(t + 0.45, POP, 0.3, t1, WEG);
          for (let v = 1; v < R; v++) rod(A(v / R, -1), A(v / R, 1), 0.02, fr(), 4);
        }
      });
    }
  }
  if (!full) return { g };
  // Dachleiter
  if (P)
    for (const z of [1, -1]) {
      if (P.gz[z > 0 ? 0 : 1] || !sides.some((m) => m.s === (z > 0 ? 0 : 2))) continue;
      const x = r.r(-0.35, 0.35) * P.hw,
        q = (u, e) => {
          const Z = P.form().z(u, z);
          return [x + e * 0.19, roofY(P, x, Z) - y0 + 0.17, Z];
        };
      g.on(D * 0.655, FALL, 0.5, D * 0.885, AB);
      for (const e of [-1, 1]) rod(q(0.03, e), q(0.9, e), 0.032, fr(), 4);
      g.on(D * 0.67, POP, 0.3, D * 0.885, WEG);
      const R = Math.round(hyp(P.W, P.H) / 0.4);
      for (let i = 1; i < R; i++) rod(q(0.03 + (i / R) * 0.87, -1), q(0.03 + (i / R) * 0.87, 1), 0.022, fr(), 4);
    }
  // ---------- Erde und Schnur ----------
  const co = hwT + 0.55,
    cd = hdT + 0.55;
  g.on(0, STAND, 0.4, D * 0.13, WEG);
  if (!S.round) {
    const C = [[-co, cd], [co, cd], [co, -cd], [-co, -cd]].map(([x, z]) => [x, gy([x, 0, z]), z]);
    C.forEach((p) => rod([p[0], p[1] - 0.1, p[2]], [p[0], p[1] + 0.6, p[2]], 0.035, fr(), 4));
    g.on(0.15, POP, 0.35, D * 0.12, WEG);
    C.forEach((p, i) => {
      const q = C[(i + 1) % 4];
      if (!gone[i]) rod([p[0], p[1] + 0.48, p[2]], [q[0], q[1] + 0.48, q[2]], 0.012, hex(0xefe3c4), 3);
    });
  }
  g.mk = 0;
  ring(hwT + 0.42, hdT + 0.42, 0.75, (a, b, i, s) => {
    if (gone[s] || r.is(0.25)) return;
    const x = lerp(a[0], b[0], r()),
      z = lerp(a[1], b[1], r()),
      p = w3([x, 0, z]);
    if (!env.free(p[0], p[2], 0) || env.h(p[0], p[2]) < WL) return;
    g.on(D * (0.01 + 0.06 * r()), POP, 0.5, D * r.r(0.8, 0.95), WEG);
    const R = r.r(0.22, 0.42);
    g.sphere([p[0], env.h(p[0], p[2]) - 0.03, p[2]], R, R * r.r(0.3, 0.5), R * r.r(0.7, 1), vary(r, r.p(ERDE), 0.2), 0, 7, 4);
  });
  // ---------- Lager ----------
  const spots = [],
    big = eh > 7 || hwT * hdT > 26,
    place = (R, o = R + 1.3) => {
      // freier Platz neben dem Bau, möglichst eben
      let b = null;
      for (let i = 0; i < 16; i++) {
        const s = r.i(4),
          m = mk(S.round ? 0 : s);
        if (!S.round && gone[s]) continue;
        const L = m.at(r.r(0.1, 0.9) * m.L, 0, o + r() * 0.6),
          p = w3(L);
        if (!env.free(p[0], p[2], R) || env.path(p[0], p[2], R * 0.6) || spots.some((q) => hyp(q.p[0] - p[0], q.p[2] - p[2]) < R + q.R)) continue;
        const h = env.h(p[0], p[2]),
          e = [[R, 0], [-R, 0], [0, R], [0, -R]].reduce((a, [x, z]) => Math.max(a, Math.abs(env.h(p[0] + x, p[2] + z) - h)), 0);
        if (h < WL + 0.15 || e > 0.7) continue;
        if (!b || e < b.e - 0.1) b = { p, h, e, R, s, L };
      }
      if (b) spots.push(b);
      return b;
    },
    woody = !P || P.s.mat !== 'stein';
  g.mk = M.wood;
  // Laufradkran für Großes
  if (big) {
    let b = place(1.5, 2.7);
    // am Fleet steht er auf einem Floß im Wasser, aber nicht vor jedem Haus
    if (!b && it.t === 'speicher' && it.an?.i[1] !== 'b' && it.seed % 3 === 0) {
      const L = mk(0).at(hwT, 0, 3.1),
        p = w3(L);
      if (env.h(p[0], p[2]) < WL - 0.8) {
        b = { p: [p[0], WL + 0.2, p[2]], h: WL + 0.2, R: 1.5, s: 0, L };
        const F = new Frame(p[0], WL - 0.12, p[2], S.f.r);
        for (let i = 0; i < 8; i++) {
          g.on(D * 0.03 + i * 0.05, POP, 0.4, D * 0.93, WEG);
          g.box(F, 0, i % 2 ? 0 : 0.01, -1.4 + i * 0.4, 3.4, 0.32, 0.37, vary(r, r.p(POLE), 0.14));
        }
      }
    }
    if (b) kran(g, S, r, kit, b, [-b.L[0], -b.L[2]], D * 0.06, D * 0.885, Math.min(S.eave + 2.4, 13), woody);
  }
  // Balkenstapel
  const use = (i, N) => lerp(D * 0.13, D * 0.62, (i + r() * 0.4) / N);
  let b = woody && place(1.1);
  if (b) {
    const F = new Frame(b.p[0], b.h, b.p[2], f.r + r.r(-0.3, 0.3) + (b.s % 2 ? Math.PI / 2 : 0)),
      N = 9;
    g.on(D * 0.02, FALL, 0.5, D * 0.8, WEG);
    for (const x of [-0.6, 0.6]) g.box(F, x, -0.05, 0, 0.12, 0.15, 0.9, po());
    for (let i = N - 1; i >= 0; i--) {
      const l = i < 4 ? 0 : i < 7 ? 1 : 2,
        k = i - [0, 4, 7][l];
      g.on(D * 0.02 + 0.06 * i, FALL, 0.5, use(N - i, N), REIN);
      g.box(F, r.r(-0.1, 0.1), 0.1 + l * 0.17, (k - (3 - l) / 2) * 0.2, r.r(1.7, 2.3), 0.15, 0.17, fr());
    }
    S.lager = b.p;
  }
  // Steinhaufen mit Mörteltrog
  b = place(0.95);
  if (b) {
    const F = new Frame(b.p[0], b.h, b.p[2], r() * 3),
      N = stoneW ? 15 : 8;
    g.mk = M.stone;
    for (let i = N - 1; i >= 0; i--) {
      const l = i < 7 ? 0 : i < 12 ? 1 : 2,
        a = i * 2.4,
        R = [0.52, 0.3, 0.1][l] * Math.sqrt((i % 7) / 7 + 0.15);
      g.on(D * 0.015 + 0.05 * i, STEIN, 0.5, use(N - i, N), REIN);
      g.box(F.sub(Math.sin(a) * R, l * 0.2 - 0.03, Math.cos(a) * R, r() * 3), 0, 0, 0, r.r(0.28, 0.42), 0.21, r.r(0.22, 0.3), stoneOf(r, kit));
    }
    g.mk = M.wood;
    g.on(D * 0.03, FALL, 0.5, D * 0.86, WEG);
    const q = F.sub(0.95, 0, 0.1, 0.4);
    for (const z of [-0.22, 0.22]) g.box(q, 0, 0, z, 0.9, 0.24, 0.05, po());
    for (const x of [-0.42, 0.42]) g.box(q, x, 0, 0, 0.05, 0.24, 0.42, po());
    g.mk = 0;
    g.box(q, 0, 0.05, 0, 0.8, 0.13, 0.4, hex(0xcfc6b2));
    S.lager ??= b.p;
  }
  // Ziegelstapel, wird erst am Dach gebraucht
  b = place(0.7);
  if (b) {
    const F = new Frame(b.p[0], b.h, b.p[2], f.r + r.r(-0.4, 0.4)),
      col = P ? P.s.rc : PAL.ziegel[0];
    g.mk = M.tile;
    for (let i = 0; i < 12; i++) {
      g.on(D * 0.3 + i * 0.05, FALL, 0.45, lerp(D * 0.64, D * 0.82, (11 - i) / 12), REIN);
      g.box(F, ((i % 3) - 1) * 0.36 + r.r(-0.02, 0.02), Math.floor(i / 3) * 0.15, 0, 0.32, 0.135, 0.42, vary(r, col, 0.16));
    }
  }
  // Sägebock
  b = woody && place(0.9);
  if (b) {
    const F = new Frame(b.p[0], b.h, b.p[2], f.r + r.r(-0.6, 0.6));
    g.mk = M.wood;
    g.on(D * 0.05, STAND, 0.5, D * 0.85, WEG);
    for (const x of [-0.5, 0.5]) for (const z of [-1, 1]) g.tube(F.p(x, 0, z * 0.32), F.p(x, 0.82, -z * 0.12), 0.035, po(), 4);
    g.on(D * 0.05 + 0.3, FALL, 0.5, D * 0.84, WEG);
    g.box(F, 0.1, 0.62, 0, 2, 0.13, 0.15, fr());
    g.mk = 0;
    g.on(D * 0.12, POP, D * 0.4, D * 0.93, WEG);
    g.sphere(F.p(-0.55, 0, 0.1), 0.35, 0.09, 0.3, hex(0xd9b478), 0, 8, 4);
    S.bock = { p: F.p(-0.35, 0, 0.55), a: Math.atan2(-Math.sin(F.r) * 1, -Math.cos(F.r) * 1) };
  }
  void base, void mini, void endZ, void EISEN;
  return { g };
}
const stoneOf = (r, c) => vary(r, mixc(c, [hex(0xc2a165), hex(0x84939f), hex(0xd8cdb6)][r.i(3)], r() * 0.35), 0.14);
// Laufradkran: b = Platz, dir = Weg zum Bau
function kran(g, S, r, kit, b, dir, t0, t1, top, woody) {
  const F = new Frame(b.p[0], b.h, b.p[2], S.f.r),
    q = (x, y, z) => F.p(x, y, z),
    D = S.T,
    po = () => vary(r, r.p(POLE), 0.14),
    fr = () => vary(r, r.p(FRESH), 0.14),
    R = 1.15,
    l = hyp(...dir) || 1,
    reach = Math.min(l * 0.75, 3.2),
    tip = [(dir[0] / l) * reach, top + 0.9, (dir[1] / l) * reach],
    rd = (a, c, R, n) => g.tube(q(...a), q(...c), R, po(), n);
  b.kran = { p: q(0.5, 0, 0), h: b.h, R };
  g.on(t0, STAND, 0.8, t1, AB);
  rd([-0.35, -0.1, 0], [-0.1, top, 0], 0.09, 6);
  for (const [x, z] of [[-1.2, 0.9], [-1.2, -0.9], [0.1, 1.5], [0.1, -1.5]]) rd([x, -0.1, z], [-0.2, top * 0.62, 0], 0.06, 5);
  for (const x of [0.02, 0.98]) for (const z of [-0.6, 0.6]) rd([x, -0.1, z], [x, 1.45, 0], 0.055, 5);
  g.on(t0 + 0.4, FALL, 0.6, t1 - 0.02 * D, AB);
  rd([(-dir[0] / l) * 0.9, top - 0.9, (-dir[1] / l) * 0.9], tip, 0.075, 6);
  rd([-0.12, top - 1.6, 0], [tip[0] * 0.6, lerp(top, tip[1], 0.45), tip[2] * 0.6], 0.05, 5);
  // Rad
  g.piv = q(0.5, 1.4, 0);
  g.on(t0 + 0.3, RAD, 0.6, t1 - 0.01 * D, WEG);
  const m = (x) => ({ at: (u, v, o) => q(x + o, 1.4 + v, u) });
  for (const x of [0.12, 0.88]) {
    g.arc(m(x), 0, 0, R - 0.1, R, 0, TAU, 14, -0.035, 0.035, () => vary(r, FRESH[1], 0.15));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      g.beam(m(x), Math.cos(a) * -R, Math.sin(a) * -R, Math.cos(a) * R, Math.sin(a) * R, 0.07, -0.03, 0.03, vary(r, FRESH[0], 0.12));
    }
  }
  for (let i = 0; i < 14; i++) {
    const a = ((i + 0.5) / 14) * TAU;
    g.beam({ at: (u, v, o) => q(u, 1.4 + Math.sin(a) * (R - 0.05 + o) + Math.cos(a) * v, Math.cos(a) * (R - 0.05 + o) - Math.sin(a) * v) }, 0.12, 0, 0.88, 0, 0.13, -0.02, 0.02, vary(r, PLANK[0], 0.15));
  }
  g.piv = null;
  // Seil und Last
  const H = tip[1] - 0.5;
  g.on(t0 + 0.8, SEIL, 0.3, t1 - 0.04 * D, WEG, H - 1.1);
  g.tube(q(tip[0], 0.75, tip[2]), q(tip[0], tip[1], tip[2]), 0.018, ROPE, 4);
  g.on(t0 + 0.8, LAST, 0.3, t1 - 0.04 * D, WEG, H - 1.1);
  const L = new Frame(...q(tip[0], 0, tip[2]), S.f.r + 0.4);
  g.piv = L.p(0, 0.35, 0);
  if (woody) for (let i = 0; i < 3; i++) g.box(L, (i - 1) * 0.15, 0.22 + (i % 2) * 0.03, 0, 0.13, 0.14, 1.5, fr());
  else {
    g.mk = M.stone;
    g.box(L, 0, 0.1, 0, 0.55, 0.38, 0.45, stoneOf(r, kit));
    g.mk = M.wood;
  }
  g.tube(L.p(-0.25, 0.35, 0), L.p(0, 0.78, 0), 0.015, ROPE, 3);
  g.tube(L.p(0.25, 0.35, 0), L.p(0, 0.78, 0), 0.015, ROPE, 3);
  g.piv = null;
  S.kran = b.kran;
}
// ---------- Baustelle an einer Linie: Mauer, Kai, Weg ----------
const ZUG = 22; // so lang ist ein Abschnitt, alle Abschnitte wachsen gleichzeitig
// g.out.bau = {hw: halbe Dicke, H: Höhe, deck: Höhe des Belags über dem Wasser}, alles freiwillig
export function strecke(S, o, top) {
  const { it, pts: l } = S,
    low = it.t === 'path' || it.t === 'platz' || it.t === 'jetty' || it.kind === 'zaun' || it.kind === 'hecke',
    g = l.reduce((m, p) => Math.max(m, S.gy(p.x, p.z)), -9);
  S.hw = o?.hw ?? (it.t === 'wall' ? 0.45 : it.t === 'platz' ? 0.6 : (it.w || 0.8) / 2);
  S.H = clamp(o?.H ?? (low ? 0.6 : it.h || top - g), 0.3, 12);
  S.deck = o?.deck ?? (it.t === 'jetty' ? WL + 0.75 : null);
  S.n = Math.max(1, Math.round(S.L / ZUG));
  S.z = S.L / S.n;
  S.hoch = S.H > 1.9;
  S.wv = S.hoch ? clamp(S.H * 0.4, 1, 3) : 0.5;
  S.T = clamp((S.hoch ? 2.6 : 1.4) + S.z * (S.hoch ? 0.15 : 0.12) + S.wv, 2, 10);
  S.sides = [];
  S.gerüst = [];
  S.lagers = [];
}
// Wann kommt die Welle an der Stelle s vorbei? Und wo ist sie zur Zeit t im Abschnitt k
export const front = (S, s) => (Math.min(s - Math.min(S.n - 1, Math.floor(s / S.z)) * S.z, S.z) / Math.max(S.z, 0.1)) * Math.max(0.2, S.T - S.wv - 0.9) + (S.hoch ? 0.35 : 0),
  welle = (S, k, t) => (k + clamp((t - (S.hoch ? 0.35 : 0)) / Math.max(0.2, S.T - S.wv - 0.9))) * S.z;
function zug(S, g, r, env) {
  const { it, pts: l, T: D } = S,
    po = () => vary(r, r.p(POLE), 0.14),
    fr = () => vary(r, r.p(FRESH), 0.14),
    at = (s) => l[clamp(Math.round((s / Math.max(S.L, 0.1)) * (l.length - 1)), 0, l.length - 1)],
    kit = PAL.stone[r.i(3)],
    // Punkt neben der Linie: Seite e, Abstand o
    nb = (p, e, o) => [p.x - p.tz * e * o, p.z + p.tx * e * o],
    dry = (q) => env.h(q[0], q[1]) > WL + 0.05,
    ok = (q, pad) => dry(q) && env.free(q[0], q[1], pad) && !env.path(q[0], q[1], pad);
  g.mk = M.wood;
  // ---------- Gerüst, wandert mit der Mauer ----------
  if (S.hoch) {
    const ds = [];
    for (let y = Math.max(1.25, ((S.H - 0.7) % 1.9) + (S.H > 3.2 ? 0 : 0.6)); y < S.H - 0.45; y += 1.9) ds.push(y);
    if (!ds.length) ds.push(1.25);
    S.ds = ds;
    const N = Math.max(2, Math.round(S.L / 2.2)),
      o0 = S.hw + 0.2,
      o1 = S.hw + 1.12,
      half = it.kind === 'palisade' ? [1] : [1, -1];
    for (const e of half) {
      const P = [...Array(N + 1)].map((_, i) => {
        const p = at((i / N) * S.L),
          a = nb(p, e, o0),
          b = nb(p, e, o1);
        return { p, a, b, y: Math.min(env.h(p.x, p.z), env.h(...a) + 0.5), ok: ok(a, 0.05) && ok(b, 0.12) };
      });
      for (let i = 0; i < N; i++) {
        const A = P[i],
          B = P[i + 1],
          s = ((i + 0.5) / N) * S.L,
          // ein Feld nur, wenn beide Enden stehen können und die Linie hier nicht zu scharf knickt
          go = A.ok && B.ok && hyp(A.b[0] - B.b[0], A.b[1] - B.b[1]) < 3.6 && hyp(A.b[0] - B.b[0], A.b[1] - B.b[1]) > 0.7 && (e > 0 || i % 7 < 5);
        if (!go) continue;
        const t0 = Math.max(0.05, front(S, s) - 0.55),
          t1 = Math.min(D * 0.97, front(S, s) + S.wv + 1.15),
          ab = () => t1 + r() * 0.3,
          q = (F, o, y) => [lerp(F.a[0], F.b[0], o), F.y + y, lerp(F.a[1], F.b[1], o)],
          fuss = (F, o) => {
            const v = q(F, o, 0);
            return [v[0], env.h(v[0], v[2]) - 0.1, v[2]];
          };
        S.gerüst.push({ s, e, a: t0 + 0.5, b: t1, y: Math.max(A.y, B.y), k: Math.min(S.n - 1, Math.floor(s / S.z)) });
        const last = !(i + 1 < N && P[i + 2]?.ok);
        for (const F of last ? [A, B] : [A])
          for (const o of [0, 1]) {
            g.on(t0 + r() * 0.2, STAND, 0.45, ab(), AB);
            g.tube(fuss(F, o), q(F, o, ds.at(-1) + (o ? 1.05 : 0.45)), 0.05, po(), 5);
          }
        ds.forEach((y, k) => {
          const t = t0 + 0.2 + k * 0.22;
          g.on(t, FALL, 0.4, ab(), AB);
          g.tube(q(A, -0.18, y - 0.05), q(A, 1.12, y - 0.05), 0.04, po(), 4);
          if (last) g.tube(q(B, -0.18, y - 0.05), q(B, 1.12, y - 0.05), 0.04, po(), 4);
          g.on(t + 0.06, SEITE, 0.4, ab(), AB);
          g.tube(q(A, 1.05, y - 0.11), q(B, 1.05, y - 0.11), 0.042, po(), 4);
          g.tube(q(A, 0.97, y + 0.8), q(B, 0.97, y + 0.8 + (r() - 0.5) * 0.1), 0.035, po(), 4);
          if ((i + k) % 2 === 0) g.tube(q(A, 1.08, k ? ds[k - 1] : 0.1), q(B, 1.08, y), 0.033, po(), 4);
          for (let b = 0; b < 3; b++) {
            const m = (b + 0.5) / 3,
              x = r() * 0.02;
            g.on(t + 0.12 + b * 0.05, FALL, 0.4, ab(), AB);
            const c0 = q(A, m - 0.15, y),
              c1 = q(A, m + 0.15, y),
              d0 = q(B, m - 0.15, y + x),
              d1 = q(B, m + 0.15, y + x),
              dn = (v) => [v[0], v[1] - 0.045, v[2]],
              H = e > 0 ? [dn(c0), dn(d0), dn(d1), dn(c1), c0, d0, d1, c1] : [dn(c1), dn(d1), dn(d0), dn(c0), c1, d1, d0, c0];
            g.hex8(H, vary(r, r.p(PLANK), 0.16));
          }
          // Leiter
          if (i % 5 === 2) {
            const lo = k ? ds[k - 1] + 0.05 : null,
              n = Math.round((y + 0.75 - (lo ?? 0)) / 0.32),
              u = k % 2 ? 0.7 : 0.3,
              X = (v, z) => {
                const m = u + z * 0.08,
                  o = lo === null ? lerp(1.75, 1.12, v) : lerp(0.9, 0.5, v),
                  a = q(A, o, 0),
                  c = q(B, o, 0),
                  x = lerp(a[0], c[0], m),
                  w = lerp(a[2], c[2], m);
                return [x, lerp(lo === null ? env.h(x, w) : A.y + lo, A.y + y + 0.75, v), w];
              };
            g.on(t + 0.15, STAND, 0.5, t1, AB);
            for (const z of [-1, 1]) g.tube(X(0, z), X(1, z), 0.03, fr(), 4);
            g.on(t + 0.3, POP, 0.3, t1, WEG);
            for (let v = 1; v < n; v++) g.tube(X(v / n, -1), X(v / n, 1), 0.02, fr(), 4);
          }
        });
      }
    }
  }
  // ---------- Lager: Stein, Holz, Mörtel, je Abschnitt ----------
  const stein = it.t === 'path' ? it.cob : it.kind !== 'palisade' && it.kind !== 'zaun' && it.kind !== 'hecke' && it.t !== 'jetty',
    used = [],
    platz = (s, R, o) => {
      for (let i = 0; i < 14; i++) {
        const p = at(clamp(s + (i >> 1) * (i % 2 ? 0.9 : -0.9), 0, S.L)),
          e = (i >> 2) % 2 ? -1 : 1,
          q = nb(p, e, o);
        if (!ok(q, R * 0.7) || used.some((u) => hyp(u[0] - q[0], u[1] - q[1]) < R + u[2])) continue;
        if (l.some((v) => hyp(v.x - q[0], v.z - q[1]) < S.hw + R * 0.8)) continue; // die Linie kommt noch einmal vorbei
        const h = env.h(...q);
        if ([[R, 0], [-R, 0], [0, R], [0, -R]].some(([x, z]) => Math.abs(env.h(q[0] + x, q[1] + z) - h) > 0.7)) continue;
        used.push([...q, R]);
        return { p: [q[0], h, q[1]], h, e, P: p };
      }
    },
    off = S.hw + (S.hoch ? 2.5 : 1.5);
  // Kran an hohen Mauern
  if (S.H > 3 && S.L > 6) {
    const b = platz(S.z * 0.5, 1.5, S.hw + 3.6);
    if (b) kran(g, S, r, kit, b, [(b.P.x - b.p[0]) * 1.33, (b.P.z - b.p[2]) * 1.33], 0.05, D * 0.93, Math.min(S.H + 2.2, 11), !stein);
  }
  for (let k = 0; k < S.n; k++)
    for (const [j, w] of (S.hoch ? [0.25, 0.7] : [0.45]).entries()) {
      const s = (k + w) * S.z,
        t0 = 0.05 + j * 0.2,
        t1 = Math.min(D * 0.95, front(S, s) + S.wv + 0.8),
        use = (i, n) => lerp(t0 + 0.9, t1, (i + r() * 0.4) / n);
      let b = platz(s, 0.9, off);
      if (b) {
        S.lagers.push({ p: b.p, k });
        const F = new Frame(b.p[0], b.h, b.p[2], Math.atan2(b.P.tx, b.P.tz) + Math.PI / 2 + r.r(-0.3, 0.3));
        if (stein) {
          g.mk = M.stone;
          for (let i = 12; i >= 0; i--) {
            const y = i < 7 ? 0 : i < 11 ? 1 : 2,
              a = i * 2.4,
              R = [0.5, 0.28, 0.1][y] * Math.sqrt((i % 7) / 7 + 0.15);
            g.on(t0 + 0.04 * i, STEIN, 0.45, use(12 - i, 13), REIN);
            g.box(F.sub(Math.sin(a) * R, y * 0.2 - 0.03, Math.cos(a) * R, r() * 3), 0, 0, 0, r.r(0.28, 0.42), 0.21, r.r(0.22, 0.3), stoneOf(r, kit));
          }
          g.mk = M.wood;
          if (S.hoch) {
            // Mörteltrog
            const q = F.sub(1, 0, 0.1, 0.4);
            g.on(t0 + 0.2, FALL, 0.4, t1, WEG);
            for (const z of [-0.22, 0.22]) g.box(q, 0, 0, z, 0.9, 0.24, 0.05, po());
            for (const x of [-0.42, 0.42]) g.box(q, x, 0, 0, 0.05, 0.24, 0.42, po());
            g.mk = 0;
            g.box(q, 0, 0.05, 0, 0.8, 0.13, 0.4, hex(0xcfc6b2));
          }
        } else {
          for (let i = 8; i >= 0; i--) {
            const y = i < 4 ? 0 : i < 7 ? 1 : 2;
            g.mk = M.wood;
            g.on(t0 + 0.05 * i, FALL, 0.45, use(8 - i, 9), REIN);
            g.box(F, r.r(-0.1, 0.1), 0.02 + y * 0.17, (i - [0, 4, 7][y] - (3 - y) / 2) * 0.2, r.r(1.5, 2.1), 0.15, 0.17, fr());
          }
        }
        g.mk = M.wood;
      }
      // Balken und Sägebock auch bei Mauern, fürs Gerüst
      if (S.hoch && !j && (b = platz(s + 3, 1, off + 0.2))) {
        const F = new Frame(b.p[0], b.h, b.p[2], Math.atan2(b.P.tx, b.P.tz) + Math.PI / 2 + r.r(-0.2, 0.2));
        g.on(t0, STAND, 0.4, t1, WEG);
        for (const x of [-0.5, 0.5]) for (const z of [-1, 1]) g.tube(F.p(x, 0, z * 0.32), F.p(x, 0.82, -z * 0.12), 0.035, po(), 4);
        g.on(t0 + 0.25, FALL, 0.4, t1, WEG);
        g.box(F, 0.1, 0.62, 0, 2, 0.13, 0.15, fr());
        S.bock ??= { p: F.p(-0.35, 0, 0.55), a: Math.atan2(-Math.sin(F.r), -Math.cos(F.r)) };
      }
    }
  // ---------- Schnur und Pflöcke geben die Linie vor ----------
  for (let i = 0; i + 4 < l.length; i += 4) {
    const a = l[i],
      b = l[i + 4],
      A = [a.x, env.h(a.x, a.z), a.z],
      B = [b.x, env.h(b.x, b.z), b.z],
      t1 = Math.max(0.3, front(S, a.s) - 0.1);
    if (A[1] < WL || B[1] < WL) continue;
    g.on(null, POP, 0.1, t1, WEG);
    g.tube([A[0], A[1] - 0.1, A[2]], [A[0], A[1] + 0.55, A[2]], 0.03, fr(), 4);
    g.tube([A[0], A[1] + 0.45, A[2]], [B[0], B[1] + 0.45, B[2]], 0.011, hex(0xefe3c4), 3);
  }
  return { g };
}
