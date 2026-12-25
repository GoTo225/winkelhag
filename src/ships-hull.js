// Rümpfe und Segel. y = 0 ist die Wasserlinie, der Bug zeigt nach +z. Alles steht um den Ursprung, bewegt wird das fertige Modell.
import { G, Frame, M, K } from './geo.js';
import { hyp, clamp, lerp, smooth, vary, TAU } from './util.js';
export const Z0 = new Frame();
export const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
  dark = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const nor = (a) => {
    const l = hyp(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Bauplan, der sich je Fläche merkt, wann sie beim Bau kommt, und der runde Flächen weich beleuchtet
export class Werft extends G {
  constructor(seed) {
    super(seed);
    this.at = [];
    this.ph = [0, 6, 0.4];
    this.nv = new Map();
    this.mk = this.qk = M.wood;
  }
  // Beginn als Anteil der Bauzeit, Bewegung (siehe bauP in shade.js), Dauer
  wann(t, ty = 6, du = 0.4) {
    this.ph = [t, ty, du];
    return this;
  }
  quad(...a) {
    const n = this.n;
    super.quad(...a);
    if (this.n > n) this.at.push(this.ph);
  }
  // Viereck mit eigener Normale je Ecke
  glatt(p, n, col, k = 0, w = null) {
    const m = nor([0, 1, 2].map((i) => n[0][i] + n[1][i] + n[2][i] + n[3][i]));
    if (dot(cross(sub3(p[2], p[0]), sub3(p[3], p[1])), m) < 0) {
      p = [p[0], p[3], p[2], p[1]];
      n = [n[0], n[3], n[2], n[1]];
    }
    const q = this.n;
    this.quad(...p, col, k, null, w, m);
    if (this.n > q) this.nv.set(q, n);
  }
  geometry() {
    const g = super.geometry(),
      N = g.attributes.normal.array;
    for (const [q, n] of this.nv) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) N[q * 16 + i * 4 + j] = n[i][j] * 127;
    return g;
  }
  // Rundholz, das sich verjüngt
  holz(a, b, r0, r1, col, n = 6) {
    const d = nor(sub3(b, a)),
      X = nor(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      Y = cross(d, X),
      w = this.r() * 0.98,
      c = mix3(a, b, 0.5),
      q = (e, r, t) => add3(add3(e, X, Math.cos(t) * r), Y, Math.sin(t) * r);
    for (let i = 0; i < n; i++) {
      const s = (i / n) * TAU,
        t = ((i + 1) / n) * TAU;
      this.quad(q(a, r0, s), q(a, r0, t), q(b, r1, t), q(b, r1, s), col, 0, c, w);
      if (r1 > 0.03) this.quad(b, q(b, r1, s), q(b, r1, (s + t) / 2), q(b, r1, t), dark(col, 0.85), 0, c, w);
    }
  }
  // Balken mit Dicke w (quer) und h zwischen zwei Punkten; up: Richtung der Höhe
  balken(a, b, w, h, col, up = [0, 1, 0]) {
    const d = nor(sub3(b, a)),
      X = nor(cross(up, d)),
      Y = cross(d, X),
      o = (e, i, j) => add3(add3(e, X, (i * w) / 2), Y, (j * h) / 2);
    this.hex8([o(a, -1, -1), o(b, -1, -1), o(b, 1, -1), o(a, 1, -1), o(a, -1, 1), o(b, -1, 1), o(b, 1, 1), o(a, 1, 1)], col);
  }
  // Tau mit Durchhang
  tau(a, b, sag = 0, r = 0.018, col = [0.2, 0.15, 0.09], n = sag ? 5 : 1) {
    const q = this.qk;
    this.qk = 0;
    let p = a;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        e = mix3(a, b, t);
      e[1] -= Math.sin(Math.PI * t) * sag;
      this.tube(p, e, r, col, 3);
      p = e;
    }
    this.qk = q;
  }
}
// Rumpf aus wenigen Zahlen. L Länge, B Breite, fb Bordhöhe mittschiffs, dr Tiefgang
export class Rumpf {
  constructor(o) {
    Object.assign(this, { eb: 2.6, kb: 0.75, es: 2.6, ks: 0.75, tb: 0, ts: 0, sb: 0.3, pb: 2.2, ss: 0.2, ps: 2.2, kr: -0.1, krs: null, kp: 5, sp: 2.2, sq: 0.6, fl: 0.2, th: 0, rk: 0, rks: null }, o);
  }
  pl(t) {
    const a = Math.min(1, Math.abs(t));
    return t > 0 ? Math.max(this.tb, (1 - a ** this.eb) ** this.kb) : Math.max(this.ts, (1 - a ** this.es) ** this.ks);
  }
  S(t) {
    const a = Math.min(1.1, Math.abs(t));
    return this.fb + (t > 0 ? this.sb * a ** this.pb : this.ss * a ** this.ps);
  }
  Ki(t) {
    return -this.dr + (this.dr + (t < 0 && this.krs !== null ? this.krs : this.kr)) * Math.min(1, Math.abs(t)) ** this.kp;
  }
  se(v) {
    const s = (1 - (1 - clamp(v)) ** this.sp) ** this.sq;
    return s * (1 - this.fl + this.fl * v) * (1 - this.th * Math.max(0, v - 0.55) ** 2 * 4.9);
  }
  // Punkt der Außenhaut: Seite s, Länge t (-1 Heck bis 1 Bug), Höhe v (0 Kiel bis 1 Bordkante), o nach außen
  p(s, t, v, o = 0) {
    const y = lerp(this.Ki(t), this.S(t), v),
      a = Math.abs(t),
      rk = t < 0 && this.rks !== null ? this.rks : this.rk;
    return [s * Math.max(0, (this.pl(t) * this.B * this.se(v)) / 2 + o), y, (t * this.L) / 2 + Math.sign(t) * rk * (y + this.dr) * a ** 5];
  }
  n(s, t, v) {
    t = clamp(t, -0.985, 0.985);
    const e = 0.01,
      a = this.p(s, t - e, v),
      b = this.p(s, t + e, v),
      c = this.p(s, t, clamp(v - e)),
      d = this.p(s, t, clamp(v + e));
    return nor(cross(sub3(b, a), sub3(d, c)).map((x) => x * s * -1));
  }
  // Höhe v, in der die Haut y erreicht
  v(t, y) {
    return clamp((y - this.Ki(t)) / (this.S(t) - this.Ki(t)));
  }
  hw(t, y) {
    return (this.pl(t) * this.B * this.se(this.v(t, y))) / 2;
  }
  z(t, y = this.S(t)) {
    return this.p(1, t, this.v(t, y))[2];
  }
}
const stat = (M_, i) => Math.sin((-0.5 + i / M_) * Math.PI);
// Beplankung: Plankengänge, die sich überlappen wie Dachschindeln
export function haut(g, H, r, { n = 7, m = 14, col, off = 0.028, lo = 0, hi = 1, t0 = 0.1, dt = 0.4 }) {
  for (const s of [-1, 1])
    for (let j = 0; j < n; j++) {
      const v0 = lerp(lo, hi, j / n),
        v1 = lerp(lo, hi, (j + 1) / n),
        c = col(j, n, (H.S(0) - H.Ki(0)) * v1 + H.Ki(0)),
        sh = r.r(-0.3, 0.3),
        T = [];
      for (let i = 0; i <= m; i++) T.push(i && i < m ? stat(m, i + sh) : i ? 1 : -1);
      for (let i = 0; i < m; i++) {
        const [a, b] = [T[i], T[i + 1]],
          N = (t, v) => H.n(s, t, v);
        g.wann(t0 + (dt * (j + 0.7 * Math.abs(a))) / n, 5, 0.42);
        const cc = vary(r, c, 0.13),
          u = v0 - (j ? 0.012 : 0);
        g.glatt([H.p(s, a, u, off), H.p(s, b, u, off), H.p(s, b, v1), H.p(s, a, v1)], [N(a, v0), N(b, v0), N(b, v1), N(a, v1)], cc);
        // Unterkante der Planke
        if (j && lerp(H.Ki(0), H.S(0), v0) > -0.2) g.quad(H.p(s, a, u, off), H.p(s, b, u, off), H.p(s, b, v0 + 0.01), H.p(s, a, v0 + 0.01), dark(cc, 0.45), 0, null, null, [s * 0.4, -0.9, 0]);
      }
    }
}
// Innenseite von der Höhe y(t) bis zur Bordkante
export function innen(g, H, r, { y, m = 12, n = 3, col, d = 0.07, t0 = 0.35 }) {
  for (const s of [-1, 1])
    for (let i = 0; i < m; i++) {
      const a = stat(m, i) * 0.985,
        b = stat(m, i + 1) * 0.985;
      for (let j = 0; j < n; j++) {
        const q = (t, j) => {
            const v = lerp(H.v(t, y(t)), 1, j / n);
            return [H.p(s, t, v, -d), H.n(s, t, v).map((x) => -x)];
          },
          e = [q(a, j), q(b, j), q(b, j + 1), q(a, j + 1)];
        g.wann(t0 + (0.12 * j) / n, 5, 0.35).glatt(e.map((x) => x[0]), e.map((x) => x[1]), vary(r, col, 0.14));
      }
    }
}
// Leiste, die der Bordwand folgt: v in Metern über der Bordkante oder Funktion der Höhe
export function leiste(g, H, { y, h = 0.09, o0 = -0.04, o1 = 0.05, col, t0 = -1, t1 = 1, m = 14, sides = [-1, 1] }) {
  const Y = typeof y === 'function' ? y : (t) => H.S(t) + y;
  for (const s of sides) {
    const w = g.r() * 0.98;
    for (let i = 0; i < m; i++) {
      const a = lerp(t0, t1, i / m),
        b = lerp(t0, t1, (i + 1) / m),
        P = (t, k, o) => {
          const p = H.p(s, t, H.v(t, Y(t)), o);
          return [p[0], Y(t) + k, p[2]];
        };
      g.hex8([P(a, 0, o0), P(b, 0, o0), P(b, h, o0), P(a, h, o0), P(a, 0, o1), P(b, 0, o1), P(b, h, o1), P(a, h, o1)], col, 0, 0, w);
    }
  }
}
// Spanten und Kiel. Stehen schon, während man das Schiff noch zieht
export function gerippe(g, H, r, { m = 9, col, w = 0.09, y0 = null, stand }) {
  for (let i = 1; i < m; i++) {
    const t = lerp(-0.94, 0.94, i / m);
    g.wann(stand ? -9 : 0.02 + i * 0.012, 6, 0.4);
    const c = vary(r, col, 0.12);
    for (const s of [-1, 1]) {
      let a = null;
      for (let k = 0; k <= 5; k++) {
        const v = lerp(y0 === null ? 0.02 : H.v(t, y0), 0.985, k / 5),
          b = H.p(s, t, v, -0.05);
        if (a) g.balken(a, b, w, 0.08, c, [0, 0, 1]);
        a = b;
      }
    }
  }
}
// Kiel mit Vorder- und Achtersteven
export function kiel(g, H, { col, w = 0.14, up = 0.12, h = 0.2, stand, bug = true, heck = true }) {
  g.wann(stand ? -9 : 0, 6, 0.4);
  const l = [];
  if (heck) for (let i = 4; i >= 0; i--) l.push(add3(H.p(1, -1, i / 4), [0, i === 4 ? up : 0, -0.05]));
  for (let i = 1; i < 12; i++) l.push(add3([0, 0, 0], H.p(0, stat(12, i), 0)));
  if (bug) for (let i = 0; i <= 4; i++) l.push(add3(H.p(1, 1, i / 4), [0, i === 4 ? up : 0, 0.05]));
  for (const p of l) p[0] = 0;
  for (let i = 0; i < l.length - 1; i++) {
    const a = l[i],
      b = l[i + 1];
    if (hyp(b[1] - a[1], b[2] - a[2]) < 0.02) continue;
    g.balken(a, b, w, h, col, nor([0, Math.abs(b[2] - a[2]) + 1e-3, -(b[1] - a[1]) * Math.sign(b[2] - a[2] || 1)]));
  }
}
// Deck aus Längsplanken in Höhe y(t)
export function deck(g, H, r, { y, t0 = -0.97, t1 = 0.97, m = 9, col, w = 0.26, in: ins = 0.06, at = 0.5, hole = null }) {
  const n = Math.max(4, Math.round(H.B / w));
  for (let j = 0; j < n; j++) {
    const c = vary(r, col, 0.16),
      sh = r.r(-0.4, 0.4);
    for (let i = 0; i < m; i++) {
      const T = (i) => lerp(t0, t1, clamp(i <= 0 || i >= m ? i / m : (i + sh) / m)),
        a = T(i),
        b = T(i + 1),
        q = (t, e) => {
          const h = Math.max(0, H.hw(t, y(t)) - ins);
          return [lerp(-h, h, e), y(t) + 0.02 * (1 - (e * 2 - 1) ** 2), H.z(t, y(t))];
        };
      if (hole && hole((a + b) / 2, (j + 0.5) / n)) continue;
      g.wann(at + 0.1 * (i / m) + 0.03 * r(), 4, 0.35);
      g.quad(q(a, j / n), q(b, j / n), q(b, (j + 1) / n), q(a, (j + 1) / n), vary(r, c, 0.06), 0, null, null, [0, 1, 0]);
    }
  }
}
// Flaches Ende: Spiegel aus Querplanken
export function spiegel(g, H, r, { e = -1, n = 6, col, d = 0.02, lo = 0, at = 0.42 }) {
  const N = nor([0, 0.12, e]);
  for (let j = 0; j < n; j++) {
    const a = lerp(lo, 1, j / n),
      b = lerp(lo, 1, (j + 1) / n),
      q = (s, v) => add3(H.p(s, e, v), [0, 0, e * d]);
    g.wann(at + j * 0.012, 5, 0.35).quad(q(-1, a), q(1, a), q(1, b), q(-1, b), vary(r, typeof col === 'function' ? col(j) : col, 0.14), 0, null, null, N);
  }
}
// Aufbau auf der Bordkante: Seiten folgen dem Rumpf, vorn und hinten gerade Wände, oben ein Deck
export function kastell(g, H, r, o) {
  const { t0, t1, h, wall = 0.6, base = 0, out = 1, sq = 0.6, col, rail, c2 = col, top = 'zinnen', at = 0.62, m = 5, deckC = col, flat = 0, tief = 0 } = o,
    mx = Math.max(...[0, 1, 2, 3, 4].map((i) => H.pl(lerp(t0, t1, i / 4)))),
    lev = (t) => lerp(H.S(t), Math.max(H.S(t0), H.S(t1)) - Math.abs(H.S(t1) - H.S(t0)) * 0.35, flat),
    y0 = (t) => lev(t) + base,
    y1 = (t) => lev(t) + h,
    hw = (t) => ((lerp(H.pl(t), mx, sq) * H.B * H.se(1)) / 2) * out,
    z = (t) => H.z(clamp(t, -1, 1)) + (Math.abs(t) > 1 ? ((t - Math.sign(t)) * H.L) / 2 : 0),
    P = (s, t, y, d = 0) => [s * (hw(t) + d), y, z(t)];
  // Wandstück aus senkrechten Brettern zwischen zwei Grundpunkten
  const wand = (A, B, ya0, yb0, ya1, yb1, nn, ph, c = col) => {
    const l = hyp(B[0] - A[0], B[2] - A[2]),
      k = Math.max(1, Math.round(l / 0.24));
    for (let i = 0; i < k; i++) {
      const a = i / k,
        b = (i + 1) / k - 0.01 / l,
        q = (t, u, d) => [lerp(A[0], B[0], t) + nn[0] * d, lerp(lerp(ya0, yb0, t), lerp(ya1, yb1, t), u), lerp(A[2], B[2], t) + nn[2] * d],
        cc = vary(r, c, 0.15);
      g.wann(ph + 0.05 * (i / k), 5, 0.35);
      g.hex8([q(a, 0, -0.03), q(b, 0, -0.03), q(b, 1, -0.03), q(a, 1, -0.03), q(a, 0, 0.025), q(b, 0, 0.025), q(b, 1, 0.025), q(a, 1, 0.025)], cc);
    }
  };
  const seg = [];
  for (const s of [-1, 1]) for (let i = 0; i < m; i++) seg.push([P(s, lerp(t0, t1, i / m), 0), P(s, lerp(t0, t1, (i + 1) / m), 0), lerp(t0, t1, i / m), lerp(t0, t1, (i + 1) / m), [s, 0, 0]]);
  const ends = [
    [P(-1, t0, 0), P(1, t0, 0), t0, t0, [0, 0, -1]],
    [P(1, t1, 0), P(-1, t1, 0), t1, t1, [0, 0, 1]],
  ];
  if (o.unten !== false) for (const [A, B, a, b, n] of seg) wand(A, B, y0(a) - tief, y0(b) - tief, y1(a), y1(b), n, at);
  if (o.zu !== false) for (const [A, B, a, b, n] of ends) if (o.zu === undefined || o.zu === n[2]) wand(A, B, y0(a) - tief, y0(b) - tief, y1(a), y1(b), n, at, o.cz || col);
  // Boden
  const dn = Math.max(3, Math.round((z(t1) - z(t0)) / 0.28));
  for (let i = 0; i < dn; i++) {
    const a = lerp(t0, t1, i / dn),
      b = lerp(t0, t1, (i + 1) / dn - 0.004);
    g.wann(at + 0.06 + 0.04 * (i / dn), 4, 0.35);
    const q = (s, t, y) => P(s, t, y1(t) + y, 0.03);
    g.hex8([q(-1, a, -0.07), q(-1, b, -0.07), q(1, b, -0.07), q(1, a, -0.07), q(-1, a, 0), q(-1, b, 0), q(1, b, 0), q(1, a, 0)], vary(r, deckC, 0.15));
  }
  // Brüstung
  const all = [...seg, ...ends.filter((e) => o.offen !== e[4][2])];
  for (const [A, B, a, b, n] of all) {
    const l = hyp(B[0] - A[0], B[2] - A[2]),
      F = (t, y) => [lerp(A[0], B[0], t), lerp(y1(a), y1(b), t) + y, lerp(A[2], B[2], t)];
    g.wann(at + 0.1, 6, 0.35);
    if (top === 'zinnen') {
      wand(A, B, y1(a) - 0.05, y1(b) - 0.05, y1(a) + wall * 0.62, y1(b) + wall * 0.62, n, at + 0.1, c2);
      const k = Math.max(1, Math.round(l / 0.78));
      for (let i = 0; i < k; i++) {
        const u = (i + 0.5) / k,
          w = (0.42 * 0.78) / l / (0.78 / (l / k)) ;
        g.wann(at + 0.14 + 0.02 * r(), 6, 0.35).balken(F(u - (0.24 / l), wall * 0.8), F(u + (0.24 / l), wall * 0.8), 0.075, wall * 0.42, vary(r, c2, 0.12));
        void w;
      }
    } else {
      const k = Math.max(1, Math.round(l / 0.36));
      for (let i = 0; i < k; i++) g.balken(F((i + 0.5) / k, 0), F((i + 0.5) / k, wall), 0.055, 0.055, vary(r, rail, 0.1), [n[2], 0, -n[0]]);
      g.balken(F(0, wall), F(1, wall), 0.1, 0.075, rail);
    }
    g.balken(F(0, 0.02), F(1, 0.02), 0.13, 0.12, rail);
  }
  for (const s of [-1, 1]) for (const t of [t0, t1]) g.wann(at + 0.09, 3, 0.35).balken(P(s, t, y1(t) - 0.1, 0.01), P(s, t, y1(t) + wall + 0.12, 0.01), 0.12, 0.12, rail, [0, 0, 1]);
  return { y1, hw, z, P, y0 };
}
// ---------- Segel ----------
// {typ, c Mitte der Rah, wy halbe Breite oben, wf unten, h Höhe, b Bauch, a Drehung um den Mast, r Dicke der Rolle}
export function tuch(s) {
  const ca = Math.cos(s.a || 0),
    sa = Math.sin(s.a || 0),
    at = (x, y, z) => [s.c[0] + x * ca + z * sa, s.c[1] + y, s.c[2] - x * sa + z * ca],
    R = s.r || 0.15;
  return (u, v, k, o = 0) => {
    const e = u * 2 - 1,
      q = Math.min(v, k),
      f = v > k ? (v - k) / Math.max(1e-3, 1 - k) : 0;
    let p, bz;
    if (s.typ === 'latein') {
      // u läuft die schräge Rah hinauf, v zum Unterliek
      const Y = mix3(s.A, s.E, u),
        F = mix3(s.A, s.C, u),
        d = sub3(F, Y);
      p = add3(Y, d, q);
      bz = s.b * Math.sin(Math.PI * clamp(u * 0.9 + 0.05)) * Math.sin(Math.PI * clamp(q * 0.8 + 0.12)) * Math.sqrt(k);
      p[0] += bz + o;
      const rr = R * (1 - k) * (0.65 + 0.35 * f) * (0.72 + 0.28 * Math.abs(Math.cos(u * 14))),
        w = f * TAU * 1.6;
      if (f) p = add3(p, [Math.sin(w) * rr, -R * (1 - k) - Math.cos(w) * rr, 0]);
      return p;
    }
    bz = s.b * 1.45 * Math.cos((e * Math.PI) / 2) ** 0.8 * Math.sin(Math.PI * clamp(q * 0.72 + 0.1)) * Math.sqrt(k) * 1.02 + s.b * 0.28 * q * k;
    const w = lerp(s.wy, s.wf, q),
      foot = 0.07 * s.h * q * (1 - e * e) * k; // Unterliek hebt sich in der Mitte
    let x = e * w,
      y = -q * s.h + foot,
      z = 0.08 + bz + o;
    if (f) {
      const rr = R * (1 - k) * (0.6 + 0.4 * f) * (0.7 + 0.3 * Math.abs(Math.cos(e * Math.PI * 2.5))),
        g = f * TAU * 1.6;
      y -= R * (1 - k) + Math.cos(g) * rr - rr;
      z += Math.sin(g) * rr;
    }
    return at(x, y, z);
  };
}
// Netz aller Segel eines Schiffs. stell(k) rollt sie auf und zu, ohne neu zu bauen
export function segelwerk(S, seed) {
  const g = new Werft(seed);
  g.qk = 0;
  const V = [];
  S.forEach((s, i) => {
    const f = tuch(s),
      put = (q, col, o) => {
        const p = q.map(([u, v]) => f(u, v, 1, o)),
          n = g.n;
        g.quad(...p, col, K.cloth, null, 0.1);
        if (g.n > n) for (const [u, v] of q) V.push([i, u, v, o]);
      };
    for (let a = 0; a < s.nu; a++)
      for (let b = 0; b < s.nv; b++) {
        const U = (i) => i / s.nu,
          W = (i) => i / s.nv;
        put(
          [
            [U(a), W(b)],
            [U(a + 1), W(b)],
            [U(a + 1), W(b + 1)],
            [U(a), W(b + 1)],
          ],
          s.farbe((a + 0.5) / s.nu, (b + 0.5) / s.nv, a, b),
          0,
        );
      }
    // Zeichen auf beiden Seiten
    for (const q of s.zeichen || []) for (const o of [0.03, -0.03]) put(q.p, q.c, o);
  });
  const geo = g.geometry(),
    F = S.map(tuch),
    P = geo.attributes.position.array,
    A = geo.attributes.aP.array,
    N = geo.attributes.normal.array;
  geo.userData.n = 0; // nicht für die Fernansicht sortieren
  const stell = (k) => {
    for (let q = 0; q < V.length; q++) {
      const [i, u, v, o] = V[q],
        s = S[i],
        kk = clamp(k * (1 + S.length * 0.12) - i * 0.12, 0.001, 1),
        f = F[i],
        p = f(u, v, kk, o),
        e = 0.03,
        du = sub3(f(Math.min(1, u + e), v, kk), f(Math.max(0, u - e), v, kk)),
        dv = sub3(f(u, Math.min(1, v + e), kk), f(u, Math.max(0, v - e), kk)),
        n = nor(cross(dv, du)),
        c = s.typ === 'latein' ? mix3(s.A, s.E, 0.5) : s.c,
        t = q * 4;
      for (let j = 0; j < 3; j++) {
        P[q * 3 + j] = p[j];
        A[t + j] = clamp(((c[j] - p[j]) * 32767) / 16, -32767, 32767);
        N[t + j] = n[j] * 127;
      }
      // am Rand fest, in der Mitte und am freien Unterliek lebendig
      A[t + 3] = Math.ceil(((5.004 + 0.2 * kk * kk * smooth(0, 0.35, v) * (0.35 + 0.65 * Math.sin(Math.PI * u))) * 32767) / 8);
    }
    for (const a of ['position', 'aP', 'normal']) geo.attributes[a].needsUpdate = true;
  };
  stell(1);
  return { geo, stell, g };
}
