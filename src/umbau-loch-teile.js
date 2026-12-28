// Öffnungen, der Katalog: was in die Wand geschnitten wird und wie es innen aussieht. Siehe umbau-loch.js
//   loch(k, Name, [[Spielart, { w, h, d Tiefe oder durch, form, unten (reicht bis zum Boden), hoch (Mindesthöhe), rand }], ...], bau(z), [kleinste, größte])
// bau bekommt z: g, m (Fläche: u quer ab der Mitte, v hoch, o nach außen; innen ist o negativ bis -D), w, h, D, A (Werte der
// Spielart), S (Farben und Stoffe des Gebäudes), F (Bogenform), P (Umriss), sag (so weit weicht eine runde oder schräge Wand
// am Rand zurück), r, R(n), still. Der Rahmen reicht immer ein Stück in die Wand hinein, sonst klafft ein Spalt.
import { M, K, hex, vary, lerp, clamp, mixc, hyp, TAU, P as PA, B2, Z, HO, mini, hlaterne, LICHT, stoneC, IRON, DARK, GOLD, SEIL, FLOWERS, PAL } from './zutat-teile.js';
const { mkArch, masonry, quoins, door, win } = PA,
  { at } = B2;
export const GRUPPE = 'Öffnungen';
export const LOECHER = [];
export const LOCH = new Map();
const loch = (k, name, arten, bau, gr = [0.75, 1.35]) => {
  const t = { k, name, gruppe: GRUPPE, arten: arten.map((a) => a[0]), werte: arten.map((a) => a[1]), gr, bau };
  LOECHER.push(t);
  LOCH.set(k, t);
};
// ---------- Umriss ----------
export function form(art, w, h) {
  if (art === 'eck' || art === 'kreis') return { art, s: h, rise: 0, half: () => w / 2 };
  const e = art === 'spitz' ? w * 0.42 : 0,
    c = art === 'flach' ? w * 0.45 : 0,
    A = mkArch(w, e, c);
  return { art, e, c, R: hyp(w / 2 + e, c), A, rise: A.rise, s: h - A.rise, half: A.half, w };
}
// Vieleck gegen den Uhrzeigersinn, von unten rechts. v0: Unterkante
export function umriss(f, v0, n = 6) {
  if (f.art === 'kreis') {
    const R = f.s / 2;
    return Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * TAU) * R, R + Math.sin((i / 16) * TAU) * R]);
  }
  const w = f.half(-1),
    l = [[w, v0], [w, f.s]];
  if (f.A) {
    const a0 = Math.atan2(f.c, w + f.e),
      a1 = Math.atan2(f.rise + f.c, f.e || 1e-4),
      p = [];
    for (let i = 1; i < n; i++) p.push([Math.cos(lerp(a0, a1, i / n)) * f.R - f.e, f.s - f.c + Math.sin(lerp(a0, a1, i / n)) * f.R]);
    l.push(...p, [0, f.s + f.rise], ...p.reverse().map(([u, v]) => [-u, v]));
  }
  l.push([-w, f.s], [-w, v0]);
  return l;
}
// ---------- Flächen ----------
const mal = (c, k) => c.map((v) => v * k),
  hell = (c, k = 0.35) => mixc(c, PAL.plaster[3], k);
// Viereck, das zur Seite t (Vektor) schaut
function fl(g, a, b, c, d, col, t, w = null) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
    n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  n[0] * t[0] + n[1] * t[1] + n[2] * t[2] < 0 ? g.quad(d, c, b, a, col, 0, null, w) : g.quad(a, b, c, d, col, 0, null, w);
}
const werk = (g, k, f) => {
  const o = g.qk;
  g.qk = k;
  f();
  g.qk = o;
};
// Seitenwände (s = -1 links, 1 rechts), Rückwand, Decke von unten: Flächen wie von innen gesehen
const seite = (z, s, D = z.D, w = z.w / 2) => ({ L: D, at: s < 0 ? (q, v, o) => z.m.at(-w + o, v, -q) : (q, v, o) => z.m.at(w - o, v, -D + q) }),
  hinten = (z, D = z.D) => ({ L: z.w, at: (u, v, o) => z.m.at(u, v, -D + o) }),
  drueben = (z) => ({ at: (u, v, o) => z.m.at(-u, v, -z.D - o) }),
  richtung = (z, u, v, o) => {
    const a = z.m.at(0, 0, 0),
      b = z.m.at(u, v, o);
    return [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  };
// Laibung: glatte Innenhaut am Umriss von o0 bis o1. teil: 'bogen' nur über den Seiten, sonst alles außer dem Boden
function haut(z, o0, o1, col, mark, { teil = 'alles', kasten = 1.6 } = {}) {
  const { g, m, F, P } = z,
    n = Math.max(1, Math.round((o0 - o1) / kasten)),
    ring = F.art === 'kreis',
    w = g.house();
  werk(g, mark, () => {
    for (let i = 0; i < (ring ? P.length : P.length - 1); i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        senk = Math.abs(a[0] - b[0]) < 1e-6;
      if (teil === 'bogen' && senk) continue;
      const t = richtung(z, (b[1] - a[1]) * -1, b[0] - a[0], 0);
      // in die Öffnung hinein: links vom Weg um das Vieleck
      for (let k = 0; k < n; k++) {
        const p = lerp(o0, o1, k / n),
          q = lerp(o0, o1, (k + 1) / n);
        fl(g, m.at(a[0], a[1], p), m.at(b[0], b[1], p), m.at(b[0], b[1], q), m.at(a[0], a[1], q), typeof col === 'function' ? col(i, k) : col, t, w);
      }
    }
  });
}
// Dunkler Grund hinter Mauerwerk: durch keine Fuge schaut man ins leere Haus
function fugen(z, h, hinten = false) {
  const { g, m, w, D, P } = z,
    c = mal(z.S.sc, 0.45),
    b = w / 2 + 0.07,
    e = D + 0.08;
  for (const s of [-1, 1]) fl(g, m.at(s * b, -0.12, 0), m.at(s * b, -0.12, -e), m.at(s * b, h + 0.3, -e), m.at(s * b, h + 0.3, 0), c, richtung(z, -s, 0, 0));
  if (!hinten) return;
  const l = P.map(([u, v]) => m.at(u * (1 + 0.24 / w), v * 1.05 - 0.04, -e));
  for (let i = 1; i < l.length - 1; i += 2) fl(g, l[0], l[i], l[i + 1], l[i + 2] || l[i + 1], c, richtung(z, 0, 0, 1));
}
// Pflaster aus Platten, eine Lage ohne Fugenlücken. Reicht vorn und hinten bis unter die Schwelle
function pflaster(z, o0, o1, c, { rinne = false } = {}) {
  const { g, m, w } = z,
    r = z.R(31),
    auf = richtung(z, 0, 1, 0),
    n = Math.max(3, Math.round(w / 0.42)),
    k = Math.max(1, Math.round((o0 - o1) / 0.44));
  werk(g, M.stone, () => {
    for (let j = 0; j < k; j++) {
      const p = lerp(o0, o1, j / k),
        q = lerp(o0, o1, (j + 1) / k),
        U = [-w / 2];
      for (let i = 1; i < n; i++) U.push(-w / 2 + ((i + (j % 2 ? 0.22 : -0.22) + r.r(-0.12, 0.12)) * w) / n);
      U.push(w / 2);
      for (let i = 0; i < n; i++) {
        const d = rinne && i === n >> 1 ? 0.72 : 1;
        fl(g, m.at(U[i], 0, p), m.at(U[i + 1], 0, p), m.at(U[i + 1], 0, q), m.at(U[i], 0, q), mal(stoneC(r, c, 0.6), 0.82 * d), auf);
      }
    }
  });
  // Kante, falls die Wiese davor tiefer liegt
  werk(g, M.stone, () => fl(g, m.at(-w / 2, -0.45, o0), m.at(w / 2, -0.45, o0), m.at(w / 2, 0, o0), m.at(-w / 2, 0, o0), mal(c, 0.8), richtung(z, 0, 0, o0 > -0.5 ? 1 : -1)));
}
const dielen = (z, o0, o1, v, c, { unten = false, quer = false } = {}) => {
  const { g, m, w } = z,
    r = z.R(unten ? 32 : 33),
    L = quer ? o0 - o1 : w,
    n = Math.max(3, Math.round(L / 0.24)),
    t = richtung(z, 0, unten ? -1 : 1, 0);
  werk(g, M.wood, () => {
    for (let i = 0; i < n; i++) {
      const k = vary(r, c, 0.16),
        [a, b] = [i / n, (i + 1) / n];
      if (quer) fl(g, m.at(-w / 2, v, lerp(o0, o1, a)), m.at(w / 2, v, lerp(o0, o1, a)), m.at(w / 2, v, lerp(o0, o1, b)), m.at(-w / 2, v, lerp(o0, o1, b)), k, t);
      else fl(g, m.at(lerp(-w, w, a) / 2, v, o0), m.at(lerp(-w, w, b) / 2, v, o0), m.at(lerp(-w, w, b) / 2, v, o1), m.at(lerp(-w, w, a) / 2, v, o1), k, t);
    }
  });
};
const H = (g, m, u0, u1, v0, v1, o0, o1, c) => Z.holz(g, () => g.hx(m, u0, u1, v0, v1, o0, o1, c)),
  ST = (g, m, ...a) => Z.steinig(g, () => g.hx(m, ...a));
// ---------- Rahmen ----------
// Gewände und Bogen aus Quadern um den Umriss, vorn oder drüben
function gewaende(z, m, { th = 0.24, c = z.S.lt, o1 = 0.13, v0 = -0.12, schluss = 0 } = {}) {
  const { g, F, w, h } = z,
    r = z.R(41, m === z.m ? 0 : 1),
    o0 = -0.1 - z.sag,
    col = () => stoneC(r, c, 0.55);
  if (F.art === 'kreis') {
    Z.steinig(g, () => g.arc(m, 0, h / 2, h / 2, h / 2 + th, 0, TAU, 14, o0, o1, col));
    return;
  }
  for (const k of [-1, 1]) quoins(g, m, (k * w) / 2, k, v0, F.s, c, r, { o0, o1: o1 - 0.02, w: [th, th * 1.6], over: 0, h: 0.38 });
  if (F.A) F.A.ring(g, m, 0, F.s, th, o0, o1, col);
  else g.brick(m, -w / 2 - th * 1.2, w / 2 + th * 1.2, h, h + th, o0, o1 + 0.02, col());
  if (schluss && F.A) {
    // Schlussstein mit kleinem Schild
    const v = h - 0.04;
    ST(g, m, -0.13, 0.13, v, v + th + 0.12, o0, o1 + 0.06, col());
    if (schluss === 2) {
      const f = z.S.pt;
      g.hq(m, -0.05, 0.05, -0.1, 0.1, v + 0.03, v + 0.13, o1 + 0.05, o1 + 0.085, f);
      g.hq(m, -0.1, 0.1, -0.1, 0.1, v + 0.13, v + 0.26, o1 + 0.05, o1 + 0.085, f);
      g.hx(m, -0.018, 0.018, v + 0.05, v + 0.25, o1 + 0.08, o1 + 0.095, GOLD);
    }
  }
}
// Ständer, Sturz und geschwungene Bügen
function holzrahmen(z, m, { c = z.S.tc, buege = true, b = 0.22, sturz = 0.24, o1 = 0.13 } = {}) {
  const { g, w, h } = z,
    r = z.R(42, m === z.m ? 0 : 1),
    o0 = -0.12 - z.sag,
    k = () => vary(r, c, 0.12);
  for (const s of [-1, 1]) {
    H(g, m, ...[(s * w) / 2, s * (w / 2 + b)].sort((x, y) => x - y), -0.14, h, o0, o1, k());
    ST(g, m, ...[s * (w / 2 - 0.03), s * (w / 2 + b + 0.05)].sort((x, y) => x - y), -0.2, 0.16, o0, o1 + 0.05, stoneC(r, z.S.sc, 0.5));
    if (buege)
      Z.holz(g, () => {
        const q = k();
        let p = [s * (w / 2 + 0.02), h - 0.72];
        for (let i = 1; i < 5; i++) {
          const t = i / 4,
            e = [s * (w / 2 - 0.62 * t * t + 0.02), h - 0.72 + 0.74 * Math.sin((t * Math.PI) / 2)];
          g.beam(m, ...p, ...e, 0.15, o0 + 0.05, o1 - 0.03, q);
          p = e;
        }
      });
  }
  H(g, m, -w / 2 - b - 0.12, w / 2 + b + 0.12, h, h + sturz, o0, o1 + 0.04, k());
}
// ---------- Dinge ----------
// Laternen brennen jede Nacht, Fenster nur manchmal
const immer = (g, n) => {
  for (let i = n; i < g.n; i++) if (g.D[1][i * 16 + 3] >= 1 && g.D[1][i * 16 + 3] < 2) for (let j = 3; j < 16; j += 4) g.D[1][i * 16 + j] = 1.2;
};
function laterne(z, u, v, o, s = 1.15, R = 3.6, haken = 0.3) {
  const { g, m } = z,
    n = g.n,
    p = m.at(u, v, o),
    q = m.at(u, v + haken + 0.42 * s, o);
  g.tube(m.at(u, v + 0.4 * s, o), q, 0.014, IRON, 4);
  hlaterne(g, p, z.r, s, R);
  immer(g, n);
}
const kerze = (g, f, x, y, o, h = 0.13) => {
  const n = g.n;
  g.cyl(f, x, y, o, 0.028, 0.024, h, 6, hex(0xe9dfc0));
  g.sphere(f.p(x, y + h + 0.035, o), 0.017, 0.04, 0.017, LICHT, K.glow, 5, 4);
  immer(g, n);
};
const fass = (z, u, o, s = 1) => PA.cask(z.g, Z.gross(at(z.m, u, o), s), z.r);
// Blüten und Laub an einer Linie [[u, v], ...]
function ranken(z, m, l, o, r, dicht = 9, bl = r.p(FLOWERS)) {
  Z.rosen(
    z.g,
    (t) => {
      const i = Math.min(l.length - 2, Math.floor(t * (l.length - 1))),
        k = t * (l.length - 1) - i;
      return m.at(lerp(l[i][0], l[i + 1][0], k), lerp(l[i][1], l[i + 1][1], k), o);
    },
    l.reduce((s, p, i) => s + (i ? hyp(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0),
    r,
    [bl, bl, mal(bl, 0.8)],
    { d: 0.16, dicht, s: 0.17 },
  );
}
const schmuck = (z, f) => {
  const s = z.g.st;
  z.g.st = 2;
  f();
  z.g.st = s;
};
// ---------- Durchgang ----------
// Gurtbogen mit Wandpfeilern bei Tiefe o, etwas enger als der Gang
function gurt(z, o, b = 0.3, c = z.S.lt) {
  const { g, F, w } = z,
    r = z.R(43, Math.round(o * 10)),
    t = 0.09,
    m = { at: (u, v, x) => z.m.at(u, v, o + x) },
    A = mkArch(w - 2 * t, F.e, F.c * (1 - (2 * t) / w)),
    col = () => stoneC(r, c, 0.5);
  A.ring(g, m, 0, F.s, t + 0.05, -b / 2, b / 2, col, null, 0.34);
  for (const s of [-1, 1]) {
    const [a, e] = [(s * w) / 2 - s * t, (s * w) / 2 + s * 0.05].sort((x, y) => x - y);
    for (let v = -0.02, i = 0; v < F.s - 0.02; i++) {
      const q = Math.min(F.s, v + 0.4);
      ST(g, m, a, e, v, q, -b / 2 - (i ? 0 : 0.04), b / 2 + (i ? 0 : 0.04), col());
      v = q;
    }
    const k = [(s * w) / 2 - s * (t + 0.06), (s * w) / 2 + s * 0.05].sort((x, y) => x - y);
    ST(g, m, ...k, F.s - 0.1, F.s + 0.02, -b / 2 - 0.05, b / 2 + 0.05, col());
  }
}
// Kleine Tür in der Seitenwand des Gangs
function seitentuer(z, s, q) {
  const w = seite(z, s),
    r = z.R(44);
  door(z.g, { ...w, at: (u, v, o) => w.at(u, v, o - 0.03) }, s < 0 ? q : z.D - q, r, { w: 0.86, h: Math.min(1.85, z.F.s - 0.02), arch: false, paint: z.S.pt, frame: z.S.tc, stoneC: z.S.lt, step: false });
}
function steingang(z, { gewoelbe = null, mark = M.putz, rippen = 2.3 } = {}) {
  const { g, D, F, S, R } = z,
    c = S.wand === 'bc' ? S.bc : S.sc;
  fugen(z, F.s);
  haut(z, 0.02, -D - 0.02, gewoelbe || hell(S.pc, 0.45), mark, { teil: 'bogen' });
  for (const s of [-1, 1]) {
    const m = seite(z, s, D + 0.04);
    masonry(g, { ...m, at: (u, v, o) => m.at(u, v, o - 0.05) }, D + 0.04, -0.1, F.s + 0.02, c, R(45, s + 1), { t: 0.12, rough: 0.35, row: 0.32, len: 0.62, tint: 0.7 });
  }
  pflaster(z, 0.42, -D - 0.42, S.sc, { rinne: z.w > 1.4 });
  const n = Math.max(0, Math.round(D / rippen) - 1);
  for (let i = 1; i <= n; i++) gurt(z, -(D * i) / (n + 1));
  return n;
}
loch(
  'durchgang',
  'Durchgang',
  [
    ['Rundbogen', { w: 1.9, h: 2.4, form: 'rund', durch: 1, unten: 1 }],
    ['Spitzbogen', { w: 1.75, h: 2.55, form: 'spitz', durch: 1, unten: 1 }],
    ['Balkendecke', { w: 1.9, h: 2.25, form: 'eck', durch: 1, unten: 1, rand: 0.3 }],
    ['Durchfahrt mit Tor', { w: 2.7, h: 2.75, form: 'flach', durch: 1, unten: 1, rand: 0.32 }],
    ['Sternengewölbe', { w: 1.9, h: 2.45, form: 'rund', durch: 1, unten: 1 }],
    ['Enge Schlupfgasse', { w: 1.15, h: 2.15, form: 'flach', durch: 1, unten: 1, rand: 0.22 }],
  ],
  (z) => {
    const { g, m, w, h, D, S, v, F, R } = z,
      b = drueben(z),
      r = R(2),
      mitte = -D / 2;
    if (v === 2) {
      // Fachwerk: Schwelle, Ständer, Füllung, darüber Unterzüge und Dielen
      const n = Math.max(1, Math.round(D / 1.5)),
        tc = S.tc,
        k = () => vary(r, tc, 0.13);
      dielen(z, 0.02, -D - 0.02, h, mal(S.wc, 0.9), { unten: true });
      for (const s of [-1, 1]) {
        const q = seite(z, s);
        werk(g, M.putz, () => fl(g, q.at(0, 0.3, -0.05), q.at(D, 0.3, -0.05), q.at(D, h, -0.05), q.at(0, h, -0.05), hell(S.pc, 0.3), richtung(z, -s, 0, 0), g.house()));
        masonry(g, { ...q, at: (a, c, o) => q.at(a, c, o - 0.03) }, D, -0.12, 0.34, S.sc, R(45, s + 1), { t: 0.1, rough: 0.4, row: 0.24, len: 0.5 });
        H(g, q, 0, D, 0.34, 0.5, -0.08, 0.02, k());
        H(g, q, 0, D, h - 0.2, h - 0.02, -0.08, 0.02, k());
        for (let i = 0; i <= n; i++) {
          const x = clamp((D * i) / n, 0.09, D - 0.09);
          H(g, q, x - 0.09, x + 0.09, 0.5, h - 0.2, -0.08, 0.025, k());
          if (i < n) Z.holz(g, () => g.beam(q, x + 0.1, i % 2 ? 0.52 : h - 0.24, x + D / n - 0.1, i % 2 ? h - 0.24 : 0.52, 0.13, -0.08, 0.01, k()));
        }
      }
      for (let i = 0; i <= n; i++) {
        const o = -clamp((D * i) / n, 0.12, D - 0.12);
        H(g, m, -w / 2, w / 2, h - 0.2, h + 0.02, o - 0.1, o + 0.1, k());
        for (const s of [-1, 1]) Z.holz(g, () => g.beam({ at: (a, c, x) => m.at(a, c, o + x) }, (s * w) / 2, h - 0.62, s * (w / 2 - 0.42), h - 0.16, 0.12, -0.06, 0.06, k()));
      }
      pflaster(z, 0.42, -D - 0.42, S.sc);
      holzrahmen(z, m);
      holzrahmen(z, b);
    } else if (v === 4) {
      steingang(z, { gewoelbe: hex(0x27406e), rippen: 3.2 });
      // goldene Sterne auf Blau
      const q = R(6),
        G = mal(GOLD, 1.1);
      schmuck(z, () => {
        for (let i = 0, n = Math.round(D * 9); i < n; i++) {
          const a = q.r(0.22, Math.PI - 0.22),
            o = -q.r(0.15, D - 0.15),
            s = q.r(0.035, 0.075),
            t = (x, y) => m.at(Math.cos(a + x / F.R) * (F.R - 0.05), F.s + Math.sin(a + x / F.R) * (F.R - 0.05), o + y);
          for (const e of [0, 0.785]) {
            const c = Math.cos(e) * s,
              d = Math.sin(e) * s,
              k = 0.28;
            fl(g, t(-c, -d), t(-d * k, c * k), t(c, d), t(d * k, -c * k), G, richtung(z, -Math.cos(a), -Math.sin(a), 0));
          }
        }
      });
      gewaende(z, m, { schluss: 2 });
      gewaende(z, b, { schluss: 1 });
    } else {
      steingang(z, { rippen: v === 5 ? 9 : 2.3, mark: v === 3 && S.wand === 'sc' ? M.bruch : M.putz, gewoelbe: v === 3 && S.wand === 'sc' ? S.sc : null });
      gewaende(z, m, { schluss: v === 5 ? 0 : v === 3 ? 2 : 1, th: v === 5 ? 0.2 : v === 3 ? 0.3 : 0.24 });
      gewaende(z, b, { schluss: v === 5 ? 0 : 1, th: v === 5 ? 0.2 : v === 3 ? 0.3 : 0.24 });
    }
    if (v === 3) {
      // offene Torflügel, innen an die Wand gelehnt, und Radabweiser an den Ecken
      const H1 = F.s - 0.03,
        B = Math.min(w / 2 - 0.02, D * 0.42);
      for (const [M0, s] of [[m, -1], [m, 1]]) {
        const f = at(M0, s * (w / 2 - 0.15), -0.12).sub(0, 0, 0, -s * (Math.PI / 2 + 0.07)),
          q = { at: (u, a, o) => f.p(-s * u, a, o) },
          c = vary(r, S.pt, 0.08),
          n = 6;
        Z.holz(g, () => {
          for (let i = 0; i < n; i++) g.hx(q, (i * B) / n + 0.005, ((i + 1) * B) / n - 0.005, 0.05, H1, -0.03, 0.03, vary(r, c, 0.12));
          for (const e of [-1, 1]) for (const a of [0.3, H1 - 0.35]) g.hx(q, 0.02, B - 0.03, a, a + 0.14, e > 0 ? 0.03 : -0.065, e > 0 ? 0.065 : -0.03, mal(c, 0.72));
          for (const e of [-1, 1]) g.beam(q, 0.1, 0.45, B - 0.12, H1 - 0.35, 0.11, e > 0 ? 0.03 : -0.06, e > 0 ? 0.06 : -0.03, mal(c, 0.78));
        });
        for (const e of [-1, 1]) for (const a of [0.37, H1 - 0.28]) g.hx(q, -0.02, B * 0.62, a - 0.025, a + 0.025, e > 0 ? 0.062 : -0.078, e > 0 ? 0.078 : -0.062, IRON);
      }
      for (const M0 of [m, b])
        for (const s of [-1, 1]) {
          const f = at(M0, s * (w / 2 + 0.06), 0.2);
          Z.dreh(g, f, [[0.17, -0.3], [0.17, 0.1], [0.14, 0.42], [0.07, 0.55], [0.003, 0.58]], 9, () => stoneC(r, S.lt, 0.3), { mark: M.stone });
        }
    }
    // Licht und ein bisschen Leben
    const eng = v === 5,
      oben = v === 2 ? h - 0.2 : h - 0.05;
    schmuck(z, () => {
      const k = D > 7 ? [-D * 0.27, -D * 0.73] : [mitte];
      for (const o of k) laterne(z, 0, oben - 0.62 - (eng ? 0 : 0.08), o, eng ? 0.9 : 1.2, 4, 0.12);
      if (eng) return;
      const s = r.is(0.5) ? 1 : -1,
        tuer = D > 3.4 && r.is(0.8) && v !== 3;
      if (tuer) seitentuer(z, s, D * 0.5 + (D > 7 ? 1.4 : 0));
      const rand = w / 2 - 0.12;
      if (D > 2.6) {
        const q = seite(z, -s);
        if (r.is(0.65)) mini.bench(g, at(q, D * (D > 5 ? 0.36 : 0.5), 0.27), r);
        else fass(z, -s * (rand - 0.24), mitte - 0.3);
      }
      if (D > 4.4) {
        const o = -D * r.r(0.7, 0.78);
        fass(z, -s * (rand - 0.24), o, 0.95);
        if (r.is(0.6)) mini.sack(g, at(m, -s * (rand - 0.2), o - 0.66).sub(0, 0, 0, r() * 3), r);
      }
      if (v === 3 && D > 3) mini.crate(g, at(m, s * (w / 2 - 0.42), -D * 0.72).sub(0, 0, 0, 0.3), r);
      // Kräuterbündel oder ein Ring Zwiebeln am Balken
      if (v === 2)
        for (let i = 0; i < 4; i++) {
          const p = m.at(s * (w / 2 - 0.18 - i * 0.13), h - 0.22, -Math.min(0.3, D * 0.3) - 0.05);
          g.tube(p, [p[0], p[1] - 0.09, p[2]], 0.008, SEIL, 3);
          for (let j = 0; j < 7; j++) g.leaf([p[0] + r.r(-0.05, 0.05), p[1] - 0.12 - j * 0.03, p[2] + r.r(-0.05, 0.05)], 0.1, [0, 0.2, 1], vary(r, B2.HERBS[i], 0.2));
        }
      if (r.is(0.55)) {
        // Grün am Eingang
        const e = -s,
          l = z.P.filter((p) => p[0] * e >= -0.05 && p[1] >= 0).map((p) => [p[0] * 1.09 + e * 0.05, p[1] + 0.06]);
        if (e < 0) l.reverse();
        ranken(z, m, [[e * (w / 2 + 0.16), -0.02], ...l.slice(0, 6)], 0.16, r, 13);
      }
    });
  },
  [0.75, 1.3],
);
// ---------- Bogengang ----------
const wandfarbe = (S) => (S.wand === 'sc' ? [S.sc, M.bruch] : S.wand === 'bc' ? [S.bc, M.verband] : S.wand === 'wc' ? [S.wc, M.stuelp] : [S.pc, M.putz]);
// Raum hinter einer eckigen Öffnung: Rückwand, Seiten, Decke mit Balken
function stube(z, { boden = 'stein', balken = 0.75, decke = null } = {}) {
  const { g, m, w, h, D, S, R } = z,
    r = R(51),
    [c, mk] = wandfarbe(S),
    k = mk === M.putz ? hell(c, 0.25) : c,
    hs = g.house();
  werk(g, mk, () => {
    fl(g, m.at(-w / 2, 0, -D), m.at(w / 2, 0, -D), m.at(w / 2, h, -D), m.at(-w / 2, h, -D), k, richtung(z, 0, 0, 1), hs);
    for (const s of [-1, 1]) fl(g, m.at((s * w) / 2, 0, 0.02), m.at((s * w) / 2, 0, -D), m.at((s * w) / 2, h, -D), m.at((s * w) / 2, h, 0.02), k, richtung(z, -s, 0, 0), hs);
  });
  dielen(z, 0.02, -D, h, decke || mal(S.wc, 0.9), { unten: true });
  const n = Math.max(2, Math.round(w / balken));
  for (let i = 0; i <= n; i++) {
    const u = lerp(-w / 2 + 0.07, w / 2 - 0.07, i / n);
    H(g, m, u - 0.065, u + 0.065, h - 0.15, h + 0.01, -D, -0.05, vary(r, S.tc, 0.12));
  }
  if (boden === 'stein') pflaster(z, 0.3, -D, S.sc);
  else dielen(z, 0.1, -D, 0, S.wc, { quer: false });
  // Sockel ringsum
  if (boden === 'stein')
    for (const [q, L] of [[{ at: (a, b, o) => m.at(a - w / 2, b, -D + o) }, w], [seite(z, -1), D], [seite(z, 1), D]])
      for (let u = 0; u < L - 0.05; ) {
        let e = u + r.r(0.5, 0.8);
        if (L - e < 0.3) e = L;
        ST(g, q, u, e, -0.05, 0.3, -0.04, 0.05, stoneC(r, S.sc, 0.6));
        u = e;
      }
}
// Vorderwand mit n Bögen zwischen Pfeilern, von o0 (innen) bis o1
function bogenwand(z, n, { pf = 0.34, o0 = -0.4, o1 = 0.06, art = 'rund', saeule = false } = {}) {
  const { g, m, w, h, S, R } = z,
    r = R(52),
    [c, mk] = wandfarbe(S),
    b = w / n,
    q = b - pf,
    F = form(art, q, h - 0.16),
    col = () => stoneC(r, S.lt, 0.5),
    hs = g.house(),
    U = umriss(F, 0, 5).filter((p) => p[1] >= F.s - 1e-6);
  for (let i = 0; i < n; i++) {
    const u = -w / 2 + b * (i + 0.5),
      vm = { at: (a, v, o) => m.at(u + a, v, o) };
    // Zwickel: vorn, hinten und die Unterseite des Bogens
    werk(g, mk, () => {
      for (let j = 0; j < U.length - 1; j++) {
        const [x, y] = [U[j], U[j + 1]];
        for (const [o, s] of [[o1, 1], [o0, -1]]) fl(g, vm.at(y[0], y[1], o), vm.at(x[0], x[1], o), vm.at(x[0], h + 0.02, o), vm.at(y[0], h + 0.02, o), c, richtung(z, 0, 0, s), hs);
      }
      for (const e of [-1, 1]) for (const [o, s] of [[o1, 1], [o0, -1]]) fl(g, vm.at((e * q) / 2, F.s, o), vm.at((e * b) / 2, F.s, o), vm.at((e * b) / 2, h + 0.02, o), vm.at((e * q) / 2, h + 0.02, o), c, richtung(z, 0, 0, s), hs);
    });
    werk(g, M.stone, () => {
      for (let j = 0; j < U.length - 1; j++) fl(g, vm.at(...U[j], o0), vm.at(...U[j + 1], o0), vm.at(...U[j + 1], o1), vm.at(...U[j], o1), col(), richtung(z, 0, -1, 0));
    });
    F.A.ring(g, vm, 0, F.s, 0.17, o1 - 0.06, o1 + 0.06, col);
  }
  for (let i = 0; i <= n; i++) {
    const u = -w / 2 + b * i,
      a = Math.max(-w / 2, u - pf / 2),
      e = Math.min(w / 2, u + pf / 2),
      om = (o0 + o1) / 2;
    if (saeule && i && i < n) {
      const f = at(m, u, om),
        k = col();
      Z.dreh(g, f, [[0.17, 0], [0.17, 0.1], [0.12, 0.17], [0.105, F.s * 0.5], [0.095, F.s - 0.22], [0.12, F.s - 0.2]], 12, () => k, { mark: M.stone });
    } else
      for (let v = -0.04, j = 0; v < F.s - 0.17; j++) {
        const t = Math.min(F.s - 0.15, v + 0.4);
        g.brick(m, a, e, v, t, o0 - 0.01, o1 + (j ? 0.03 : 0.07), col());
        ST(g, m, a, e, v, t, o0 - 0.02, o0 + 0.02, col());
        v = t;
      }
    g.brick(m, a - (i ? 0.05 : 0), e + (i < n ? 0.05 : 0), F.s - 0.15, F.s + 0.01, o0 - 0.05, o1 + 0.09, col());
    ST(g, m, a - (i ? 0.05 : 0), e + (i < n ? 0.05 : 0), F.s - 0.15, F.s + 0.01, o0 - 0.05, o0 + 0.05, col());
  }
  // Gesims darüber deckt den Schnitt
  for (let u = -w / 2 - 0.16; u < w / 2 + 0.1; ) {
    let e = u + r.r(0.6, 0.95);
    if (w / 2 + 0.16 - e < 0.35) e = w / 2 + 0.16;
    g.brick(m, u + 0.004, e - 0.004, h - 0.02, h + 0.16, -0.12 - z.sag, o1 + 0.13, col());
    u = e;
  }
  for (const s of [-1, 1]) quoins(g, m, (s * w) / 2, s, -0.12, h, S.lt, r, { o0: -0.1 - z.sag, o1: o1 + 0.03, w: [0.14, 0.24], over: 0, h: 0.4 });
  return { b, q, F };
}
// Ständerreihe mit Bügen
function staenderwand(z, n, { o = -0.12, blumen = 0 } = {}) {
  const { g, m, w, h, S, R } = z,
    r = R(53),
    k = () => vary(r, S.tc, 0.12),
    vm = { at: (u, v, x) => m.at(u, v, o + x) };
  H(g, m, -w / 2 - 0.2, w / 2 + 0.2, h - 0.12, h + 0.16, -0.24 - z.sag, 0.14, k());
  for (let i = 0; i <= n; i++) {
    const u = lerp(-w / 2 + 0.09, w / 2 - 0.09, i / n);
    ST(g, vm, u - 0.15, u + 0.15, -0.1, 0.22, -0.15, 0.15, stoneC(r, S.sc, 0.5));
    H(g, vm, u - 0.085, u + 0.085, 0.2, h - 0.1, -0.085, 0.085, k());
    for (const s of [-1, 1]) {
      if ((!i && s < 0) || (i === n && s > 0)) continue;
      Z.holz(g, () => {
        let p = [u + s * 0.06, h - 0.62];
        const c = k();
        for (let j = 1; j < 4; j++) {
          const t = j / 3,
            e = [u + s * (0.06 + 0.46 * t * t), h - 0.62 + 0.54 * Math.sin((t * Math.PI) / 2)];
          g.beam(vm, ...p, ...e, 0.12, -0.05, 0.05, c);
          p = e;
        }
      });
    }
    if (blumen && i && i < n) schmuck(z, () => ranken(z, vm, [[u, 0.2], [u + 0.06, h * 0.4], [u - 0.05, h * 0.75], [u + 0.3, h - 0.1]], 0.1, r, 10));
  }
  for (const s of [-1, 1]) H(g, m, ...[(s * w) / 2, s * (w / 2 + 0.2)].sort((x, y) => x - y), -0.14, h, -0.14 - z.sag, 0.1, k());
}
// Tür und Fenster in der Rückwand
function rueckwand(z, tuer, fenster, { v0 = 0 } = {}) {
  const { g, S, R } = z,
    r = R(54),
    m = hinten(z);
  if (tuer !== null) door(g, m, tuer, r, { w: 0.95, h: Math.min(1.95, z.h - 0.3), arch: false, paint: S.pt, frame: S.tc, stoneC: S.lt, step: false, v: v0, leaf: 0 });
  for (const u of fenster) win(g, m, u, v0 + 0.85, 0.7, Math.min(0.9, z.h - 1.25), r, { kind: 'rect', frame: S.tc, lead: M.raute });
}
loch(
  'bogengang',
  'Bogengang',
  [
    ['Zwei Bögen', { w: 3.1, h: 2.4, d: 1.7, form: 'eck', unten: 1, n: 2 }],
    ['Drei Bögen', { w: 4.5, h: 2.4, d: 1.7, form: 'eck', unten: 1, n: 3 }],
    ['Vier Bögen', { w: 5.8, h: 2.4, d: 1.7, form: 'eck', unten: 1, n: 4 }],
    ['Spitze Bögen auf Säulen', { w: 4.3, h: 2.5, d: 1.7, form: 'eck', unten: 1, n: 3, spitz: 1 }],
    ['Holzlaube', { w: 4.2, h: 2.3, d: 1.6, form: 'eck', unten: 1, n: 3, holz: 1 }],
  ],
  (z) => {
    const { g, m, w, h, D, A, R } = z,
      r = R(2);
    stube(z);
    const b = w / A.n,
      t = r.i(A.n);
    rueckwand(z, -w / 2 + b * (t + 0.5), [...Array(A.n).keys()].filter((i) => i !== t).map((i) => -w / 2 + b * (i + 0.5)));
    if (A.holz) staenderwand(z, A.n, { blumen: r.is(0.5) });
    else bogenwand(z, A.n, A.spitz ? { art: 'spitz', saeule: true, pf: 0.3 } : { saeule: A.n > 2 && r.is(0.35) });
    schmuck(z, () => {
      for (let i = 0; i < A.n; i++) if (i % 2 === (A.n > 2 ? 1 : 0) || A.n === 2) laterne(z, -w / 2 + b * (i + 0.5), h - 0.72, -D * 0.5, 1.05, 3.4, 0.1);
      const f = t ? 0 : A.n - 1;
      mini.bench(g, at(m, -w / 2 + b * (f + 0.5), -D + 0.3), r);
      const e = f ? -1 : 1;
      fass(z, e * (w / 2 - 0.36), -D + 0.42);
      if (A.n > 2) mini[r.p(['crate', 'sack'])](g, at(m, e * (w / 2 - 0.95), -D + 0.42).sub(0, 0, 0, r.r(-0.3, 0.3)), r);
      if (A.n > 3) Z.kuebel(g, at(m, -e * (w / 2 - 0.3), -0.72), 0, 0, 0, 0.2, 0.3, r), Z.busch(g, m.at(-e * (w / 2 - 0.3), 0.45, -0.72), 0.24, r);
    });
  },
  [0.8, 1.3],
);
// ---------- Nischen am Boden ----------
function bogenstube(z, { decke = null, stein = false } = {}) {
  const { g, m, w, h, D, S, F, R } = z,
    c = S.wand === 'bc' ? S.bc : S.sc,
    p = hell(S.pc, 0.35);
  if (stein) fugen(z, F.s, true);
  haut(z, 0.02, -D, decke || p, M.putz, { teil: stein ? 'bogen' : 'alles' });
  if (stein) for (const s of [-1, 1]) {
    const q = seite(z, s);
    masonry(g, { ...q, at: (a, v, o) => q.at(a, v, o - 0.05) }, D, z.A.unten ? -0.1 : 0, F.s + 0.02, c, R(45, s + 1), { t: 0.1, rough: 0.35, row: 0.32 });
  }
  // Rückwand, etwas größer als der Umriss
  if (stein) masonry(g, { at: (a, v, o) => m.at(a - w / 2 - 0.02, v, -D + o - 0.02) }, w + 0.04, z.A.unten ? -0.1 : 0, h + 0.02, c, R(46), { t: 0.1, rough: 0.35, row: 0.34, lim: (v) => [w / 2 - F.half(v - F.s), w / 2 + 0.04 + F.half(v - F.s)] });
  else werk(g, M.putz, () => fl(g, m.at(-w / 2, -0.1, -D), m.at(w / 2, -0.1, -D), m.at(w / 2, h, -D), m.at(-w / 2, h, -D), p, richtung(z, 0, 0, 1), g.house()));
}
loch(
  'mauernische',
  'Laube und Nische',
  [
    ['Eingangslaube', { w: 2, h: 2.45, d: 1.35, form: 'rund', unten: 1 }],
    ['Ruheplatz mit Rosen', { w: 1.95, h: 2.15, d: 0.95, form: 'flach', unten: 1 }],
    ['Werkstatt', { w: 2.3, h: 2.15, d: 1.2, form: 'eck', unten: 1, rand: 0.3 }],
    ['Brennholzlager', { w: 2, h: 1.9, d: 0.85, form: 'flach', unten: 1 }],
    ['Verkaufsbogen', { w: 2.2, h: 2.2, d: 1.15, form: 'rund', unten: 1 }],
  ],
  (z) => {
    const { g, m, w, h, D, S, v, F, R } = z,
      r = R(2),
      b = hinten(z);
    if (v === 2) {
      stube(z);
      holzrahmen(z, m);
      schmuck(z, () => {
        // Werkbank mit Brett, Werkzeug an der Wand, Hocker, Späne
        const k = () => vary(r, S.wc, 0.14),
          y = 0.82;
        for (let i = 0; i < 3; i++) H(g, b, -w / 2 + 0.12, w / 2 - 0.5, y, y + 0.08, 0.06 + i * 0.17, 0.225 + i * 0.17, k());
        for (const u of [-w / 2 + 0.22, w / 2 - 0.62]) for (const o of [0.12, 0.48]) H(g, b, u - 0.045, u + 0.045, 0, y, o - 0.045, o + 0.045, k());
        HO.wandwerkzeug(g, b, -0.1, 1.5, r);
        H(g, b, -w / 2 + 0.2, w / 2 - 0.3, 1.86, 1.9, 0.02, 0.24, k());
        for (let i = 0; i < 4; i++) Z.krug(g, at(b, -w / 2 + 0.42 + i * 0.36, 0.13, 1.9), 0, 0, 0, 0.42, r);
        g.box(at(b, -0.5, 0.3, y + 0.08), 0, 0, 0, 0.5, 0.08, 0.16, k());
        const f = at(m, 0.35, -0.42).sub(0, 0, 0, 0.6);
        Z.dreh(g, f, [[0.17, 0.42], [0.17, 0.47], [0.003, 0.47]], 10, () => k(), { mark: M.wood });
        for (let i = 0; i < 3; i++) g.tube(f.p(Math.sin(i * 2.1) * 0.15, 0, Math.cos(i * 2.1) * 0.15), f.p(Math.sin(i * 2.1) * 0.09, 0.43, Math.cos(i * 2.1) * 0.09), 0.022, S.tc, 4);
        for (let i = 0; i < 26; i++) g.leaf(m.at(r.r(-0.8, 0.7), 0.025, -r.r(0.15, D - 0.2)), 0.09, [0, 1, 0], vary(r, hex(0xd8b476), 0.2), K.cloth);
        fass(z, w / 2 - 0.34, -D + 0.38, 0.9);
        laterne(z, -0.2, h - 0.72, -0.45, 1, 3.4, 0.12);
      });
      return;
    }
    bogenstube(z, { stein: v !== 1 });
    gewaende(z, m, { schluss: v === 0 ? 2 : v === 4 ? 1 : 0 });
    pflaster(z, 0.34, -D, S.sc);
    if (v === 0) {
      door(g, b, 0, r, { w: 1.02, h: 1.95, paint: S.pt, frame: S.tc, stoneC: S.lt, step: false });
      schmuck(z, () => {
        // gemauerte Sitze links und rechts
        for (const s of [-1, 1]) {
          const q = seite(z, s, D);
          for (let i = 0; i < 2; i++) g.brick(q, (i * D) / 2 + 0.02, ((i + 1) * D) / 2 - 0.02, -0.02, 0.4, -0.05, 0.3, stoneC(r, S.sc, 0.5));
          H(g, q, 0.03, D - 0.03, 0.4, 0.46, -0.03, 0.34, vary(r, S.wc, 0.1));
        }
        laterne(z, 0, h - 0.58, -0.34, 1.15, 3.8, 0.08);
      });
    } else if (v === 1) {
      schmuck(z, () => {
        mini.bench(g, at(b, 0, 0.33), r);
        const l = z.P.filter((p) => p[1] >= 0).map((p) => [p[0] * 1.08, p[1] * 1.03]);
        ranken(z, m, [[w / 2 + 0.2, 0], ...l, [-w / 2 - 0.2, 0]], 0.17, r, 15);
        for (const s of [-1, 1]) Z.kuebel(g, at(m, s * (w / 2 + 0.28), 0.34), 0, 0, 0, 0.19, 0.3, r, r.i(3)), Z.busch(g, m.at(s * (w / 2 + 0.28), 0.44, 0.34), 0.24, r);
        laterne(z, 0, h - 0.5, -0.3, 0.9, 3.2, 0.06);
      });
    } else if (v === 3) {
      // Scheite bis unter den Bogen, davor der Hackklotz
      const R0 = 0.092;
      for (let y = R0 + 0.02, j = 0; y < h - 0.14; y += R0 * 1.76, j++) {
        const x = F.half(y + R0 - F.s) - R0 - 0.02 - (y > h * 0.62 ? r.r(0, 0.4) : 0);
        for (let u = -x + (j % 2) * R0; u <= x + 0.01; u += R0 * 2.03) {
          const c = vary(r, PAL.wood[r.i(3)], 0.2),
            o = -0.14 - r() * 0.07,
            p = R0 * r.r(0.86, 1);
          g.tube(m.at(u, y, -D + 0.05), m.at(u, y, o), p, c, 6);
          g.cyl({ p: (a, q, e) => m.at(u + a, y + e, o + q) }, 0, -0.01, 0, p, p, 0.012, 6, vary(r, hex(0xd2ad72), 0.14));
        }
      }
      schmuck(z, () => {
        const f = at(m, w / 2 + 0.1, 0.62);
        HO.hackklotz(g, f, r);
      });
    } else {
      // Laden: Theke im Bogen, Borde mit Ware, Laterne
      schmuck(z, () => {
        const k = () => vary(r, S.wc, 0.13),
          y = 0.92,
          t = w * 0.82;
        for (let i = 0; i < 6; i++) H(g, m, -t / 2 + (i * t) / 6 + 0.004, -t / 2 + ((i + 1) * t) / 6 - 0.004, 0, y, -0.42, -0.36, k());
        H(g, m, -t / 2 - 0.05, t / 2 + 0.05, y, y + 0.07, -0.56, -0.12, k());
        for (const [i, a] of [1.1, 1.52].entries()) {
          const q = F.half(a + 0.35 - F.s) * 2 - 0.16;
          H(g, b, -q / 2, q / 2, a, a + 0.045, -0.02, 0.27, k());
          for (let x = -q / 2 + 0.16; x < q / 2 - 0.1; x += 0.27) i ? Z.krug(g, at(b, x, 0.13, a + 0.045), 0, 0, 0, 0.5, r) : g.sphere(b.at(x, a + 0.12, 0.14), 0.11, 0.08, 0.1, vary(r, hex(0xc08a48), 0.16), 0, 8, 5);
        }
        for (let i = 0; i < 3; i++) {
          const f = at(m, -t / 2 + 0.3 + i * 0.52, -0.33, y + 0.07);
          Z.korb(g, f, 0, 0, 0, 0.17, 0.12, r);
          const c = r.p([hex(0xc7402e), hex(0x7fa03a), hex(0xe0902f), hex(0xd8b04a)]);
          for (let j = 0; j < 7; j++) g.sphere(f.p(Math.sin(j * 2.4) * 0.1 * (j ? 1 : 0), 0.13 + (j < 3 ? 0.04 : 0), Math.cos(j * 2.4) * 0.1 * (j ? 1 : 0)), 0.055, 0.052, 0.055, vary(r, c, 0.16), 0, 6, 4);
        }
        laterne(z, 0, h - 0.62, -0.24, 1.1, 3.8, 0.1);
      });
    }
  },
);
// ---------- Brunnen und Bilder ----------
loch(
  'brunnenloch',
  'Brunnen und Bildnische',
  [
    ['Löwenbrunnen', { w: 1.5, h: 2.05, d: 0.7, form: 'rund', unten: 1 }],
    ['Quelle im Spitzbogen', { w: 1.35, h: 2.2, d: 0.75, form: 'spitz', unten: 1 }],
    ['Kerzennische', { w: 0.8, h: 1.2, d: 0.4, form: 'rund', rand: 0.2, hoch: 0.5 }],
    ['Blumennische', { w: 0.95, h: 1.05, d: 0.36, form: 'flach', rand: 0.2, hoch: 0.4 }],
    ['Steinfigur', { w: 1, h: 1.95, d: 0.55, form: 'spitz', rand: 0.2, hoch: 0.4 }],
  ],
  (z) => {
    const { g, m, w, h, D, S, v, F, R } = z,
      r = R(2),
      b = hinten(z),
      lt = () => stoneC(r, S.lt, 0.45);
    bogenstube(z, { stein: v === 1, decke: v === 2 ? hex(0x93adc6) : null });
    gewaende(z, m, { th: v < 2 ? 0.22 : 0.17, schluss: v === 0 ? 1 : 0 });
    if (v < 2) {
      pflaster(z, 0.32, -D, S.sc);
      // Becken: vorn ein rund ausgebauchter Trog
      const a = 0.62,
        N = 9,
        B = w / 2 - 0.02,
        q = (i, k, y) => {
          const t = (i / N) * Math.PI;
          return m.at(-Math.cos(t) * B * k, y, -D * 0.55 + Math.sin(t) * (D * 0.55 + 0.42) * k);
        };
      Z.steinig(g, () => {
        for (let i = 0; i < N; i++) {
          const c = lt();
          g.hex8([q(i, 0.8, -0.1), q(i + 1, 0.8, -0.1), q(i + 1, 0.86, a - 0.12), q(i, 0.86, a - 0.12), q(i, 0.86, -0.1), q(i + 1, 0.86, -0.1), q(i + 1, 1, a - 0.12), q(i, 1, a - 0.12)], c);
          g.hex8([q(i, 0.82, a - 0.12), q(i + 1, 0.82, a - 0.12), q(i + 1, 0.82, a), q(i, 0.82, a), q(i, 1.05, a - 0.12), q(i + 1, 1.05, a - 0.12), q(i + 1, 1.05, a), q(i, 1.05, a)], lt());
        }
      });
      const c = hex(0x4c8f96);
      for (let i = 0; i < N; i++) fl(g, m.at(0, a - 0.1, -D * 0.55), q(i, 0.84, a - 0.1), q(i + 0.5, 0.84, a - 0.1), q(i + 1, 0.84, a - 0.1), vary(r, c, 0.06), richtung(z, 0, 1, 0));
      fl(g, m.at(-B, a - 0.1, -D), m.at(B, a - 0.1, -D), m.at(B, a - 0.1, -D * 0.55), m.at(-B, a - 0.1, -D * 0.55), c, richtung(z, 0, 1, 0));
      const y = v ? 1.2 : 1.32;
      if (v === 0) {
        // Löwenkopf mit Mähne
        const f = at(b, 0, 0.04, y),
          k = mal(S.lt, 0.92);
        for (let i = 0; i < 13; i++) {
          const t = (i / 13) * TAU;
          g.sphere(f.p(Math.sin(t) * 0.2, 0.04 + Math.cos(t) * 0.2, 0.03), 0.085, 0.085, 0.06, mal(k, i % 2 ? 0.82 : 0.94), 0, 6, 4);
        }
        g.sphere(f.p(0, 0.03, 0.08), 0.17, 0.18, 0.12, k, 0, 10, 7);
        g.sphere(f.p(0, -0.03, 0.19), 0.085, 0.07, 0.075, mal(k, 1.05), 0, 8, 5);
        for (const s of [-1, 1]) g.sphere(f.p(s * 0.065, 0.075, 0.185), 0.02, 0.018, 0.014, DARK, 0, 5, 3), g.sphere(f.p(s * 0.13, 0.17, 0.07), 0.045, 0.045, 0.03, k, 0, 6, 4);
        g.sphere(f.p(0, -0.075, 0.225), 0.03, 0.022, 0.03, DARK, 0, 6, 4);
        Z.strahl(g, f.p(0, -0.075, 0.24), m.at(0, a - 0.09, 0.02), 0.03, r, 0.026);
      } else {
        // drei Rohre aus der Quellfassung
        g.brick(b, -0.42, 0.42, y - 0.13, y + 0.16, -0.05, 0.12, lt());
        for (const u of [-0.27, 0, 0.27]) {
          g.tube(b.at(u, y, 0.08), b.at(u, y - 0.03, 0.27), 0.03, hex(0x6a4a2c), 7);
          Z.strahl(g, b.at(u, y - 0.03, 0.27), m.at(u, a - 0.09, -D * 0.42), 0.02, r, 0.018);
        }
        for (let i = 0; i < 40; i++) g.leaf(b.at(r.r(-0.5, 0.5), y + 0.2 + r() * 0.25, 0.06 + r() * 0.08), r.r(0.09, 0.16), [0, 0.5, 0.8], vary(r, hex(0x4f7a34), 0.25));
      }
      schmuck(z, () => {
        Z.eimer(g, at(m, w / 2 + 0.32, 0.36), 0, 0, 0, r, S.wc, 1);
        laterne(z, 0, h - 0.5, -0.16, 0.9, 3.2, 0.06);
      });
      g.out.obst = [...(g.out.obst || []), ((p) => [p[0], p[2], 0.55, p[1]])(m.at(0, 0, 0.1))];
      return;
    }
    // Sohlbank
    g.brick(m, -w / 2 - 0.2, w / 2 + 0.2, -0.15, 0.015, -0.12 - z.sag, 0.24, lt());
    werk(g, M.stone, () => fl(g, m.at(-w / 2, 0.012, 0.05), m.at(w / 2, 0.012, 0.05), m.at(w / 2, 0.012, -D), m.at(-w / 2, 0.012, -D), lt(), richtung(z, 0, 1, 0)));
    const f = at(m, 0, -D * 0.52, 0.015);
    if (v === 2) {
      // kleiner Schrein: Stern an der Rückwand, Kerzen, Blumen
      const G = mal(GOLD, 1.1),
        y = h * 0.62;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU,
          l = i % 2 ? 0.1 : 0.19;
        fl(g, b.at(0, y, 0.03), b.at(Math.sin(a - 0.3) * 0.05, y + Math.cos(a - 0.3) * 0.05, 0.03), b.at(Math.sin(a) * l, y + Math.cos(a) * l, 0.03), b.at(Math.sin(a + 0.3) * 0.05, y + Math.cos(a + 0.3) * 0.05, 0.03), G, richtung(z, 0, 0, 1));
      }
      for (const [x, o, l] of [[-0.24, 0.02, 0.2], [-0.12, 0.09, 0.12], [0.02, -0.03, 0.26], [0.14, 0.08, 0.15], [0.25, 0, 0.1]]) kerze(g, f, x * w * 1.25, 0, o, l);
      Z.busch(g, f.p(0, 0.05, 0.2), 0.11, r, { n: 14, b: 8, s: 0.1 });
      const p = m.at(0, 0.4, 0);
      g.out.lamps.push([p[0], p[2], 3, p[1]]);
    } else if (v === 3) {
      const n = 3;
      for (let i = 0; i < n; i++) {
        const x = (i - 1) * w * 0.29,
          y = Z.kuebel(g, f, x, 0, 0.02, 0.12, 0.2, r, r.p([1, 1, 2]), S);
        Z.busch(g, f.p(x, y + 0.13, 0.02), 0.17, r, { n: 22, b: 12, s: 0.13 });
      }
      ranken(z, m, [[-w * 0.4, -0.02], [0, -0.1], [w * 0.4, -0.02]], 0.24, r, 14);
    } else {
      // Figur mit Buch und Stab auf einem Sockel
      const c = mal(S.lt, 1.02);
      Z.dreh(g, f, [[0.24, 0], [0.24, 0.1], [0.18, 0.15], [0.18, 0.22], [0.003, 0.22]], 8, () => c, { mark: M.stone });
      const e = f.sub(0, 0.22, 0),
        H0 = h - F.rise * 0.45 - 0.22,
        s = H0 / 1.75;
      Z.dreh(g, Z.gross(e, s), [[0.25, 0], [0.21, 0.5], [0.17, 0.95], [0.21, 1.22], [0.1, 1.36], [0.003, 1.38]], 12, () => c, { falt: 0.1, nf: 7, qz: 0.8 });
      const q = Z.gross(e, s);
      g.sphere(q.p(0, 1.5, 0), 0.105 * s, 0.13 * s, 0.11 * s, c, 0, 9, 6);
      Z.dreh(g, q, [[0.125, 1.42], [0.15, 1.5], [0.12, 1.62], [0.003, 1.7]], 10, () => mal(c, 0.9), { z: -0.02 });
      for (const x of [-1, 1]) Z.ast(g, q, [[x * 0.18, 1.2, 0, 0.075], [x * 0.24, 1, 0.09, 0.065], [x * 0.1, 0.96, 0.2, 0.05]], 7, c);
      g.box(q, 0.02, 0.93, 0.24, 0.2 * s, 0.05 * s, 0.14 * s, mal(c, 0.86));
      g.tube(q.p(0.27, 0, 0.12), q.p(0.27, 1.75, 0.1), 0.02 * s, mal(c, 0.85), 5);
      kerze(g, f, -0.26 * w, 0, 0.14, 0.12);
      kerze(g, f, 0.3 * w, 0, 0.13, 0.09);
      const p = m.at(0, 0.3, 0);
      g.out.lamps.push([p[0], p[2], 2.6, p[1]]);
    }
  },
  [0.75, 1.4],
);
// ---------- Loggia ----------
loch(
  'loggia',
  'Loggia',
  [
    ['Holzsäulen', { w: 3.2, h: 2, d: 1.3, form: 'eck', hoch: 1.7, n: 3 }],
    ['Steinbögen', { w: 3.3, h: 2, d: 1.3, form: 'eck', hoch: 1.7, n: 3, stein: 1 }],
    ['Blumenlaube', { w: 2.5, h: 1.95, d: 1.2, form: 'eck', hoch: 1.7, n: 2, blumen: 1 }],
    ['Wäscheleine', { w: 3, h: 1.95, d: 1.25, form: 'eck', hoch: 1.7, n: 2, leine: 1 }],
  ],
  (z) => {
    const { g, m, w, h, D, S, A, R } = z,
      r = R(2),
      k = () => vary(r, S.tc, 0.12),
      b = w / A.n;
    stube(z, { boden: 'holz' });
    const t = r.i(A.n);
    rueckwand(z, -w / 2 + b * (t + 0.5), [...Array(A.n).keys()].filter((i) => i !== t).map((i) => -w / 2 + b * (i + 0.5)));
    // Schwelle deckt den Schnitt unten
    if (A.stein) {
      g.brick(m, -w / 2 - 0.18, w / 2 + 0.18, -0.2, 0.02, -0.14 - z.sag, 0.2, stoneC(r, S.lt, 0.4));
      bogenwand(z, A.n, { art: 'rund', saeule: true, pf: 0.24, o0: -0.26, o1: 0.05 });
    } else {
      H(g, m, -w / 2 - 0.22, w / 2 + 0.22, -0.2, 0.02, -0.16 - z.sag, 0.17, k());
      H(g, m, -w / 2 - 0.22, w / 2 + 0.22, h - 0.06, h + 0.17, -0.2 - z.sag, 0.15, k());
      for (const s of [-1, 1]) H(g, m, ...[(s * w) / 2 - s * 0.02, s * (w / 2 + 0.2)].sort((x, y) => x - y), -0.02, h, -0.14 - z.sag, 0.11, k());
      for (let i = 0; i <= A.n; i++) {
        const f = at(m, lerp(-w / 2 + 0.1, w / 2 - 0.1, i / A.n), -0.06),
          c = k();
        // gedrechselt
        Z.dreh(g, f, [[0.1, 0], [0.1, 0.12], [0.065, 0.2], [0.095, 0.5], [0.06, 0.86], [0.09, 0.95], [0.06, 1.02], [0.07, h - 0.4], [0.1, h - 0.32], [0.1, h - 0.05]], 10, () => c, { mark: M.wood });
        for (const s of [-1, 1]) {
          if ((!i && s < 0) || (i === A.n && s > 0)) continue;
          Z.holz(g, () => g.beam({ at: (u, v, o) => f.p(u, v, o) }, s * 0.04, h - 0.5, s * 0.4, h - 0.08, 0.1, -0.045, 0.045, c));
        }
      }
    }
    // Brüstung
    const o = A.stein ? -0.1 : -0.06,
      n = Math.round(w / 0.19),
      c = A.stein ? S.wc : S.tc;
    H(g, m, -w / 2, w / 2, 0.84, 0.92, o - 0.07, o + 0.07, vary(r, c, 0.1));
    H(g, m, -w / 2, w / 2, 0.1, 0.17, o - 0.05, o + 0.05, vary(r, c, 0.1));
    for (let i = 0; i < n; i++) {
      const u = -w / 2 + ((i + 0.5) * w) / n;
      Z.dreh(g, at(m, u, o, 0.17), [[0.022, 0], [0.042, 0.2], [0.02, 0.36], [0.034, 0.5], [0.024, 0.67]], 5, () => vary(r, c, 0.08));
    }
    schmuck(z, () => {
      laterne(z, A.n === 3 ? 0 : b / 2, h - 0.62, -D * 0.5, 0.95, 3.2, 0.08);
      if (A.blumen) for (let i = 0; i < A.n; i++) PA.flowerBox(g, { at: (u, v, x) => m.at(u, v, x + 0.05) }, -w / 2 + b * (i + 0.5), 0.86, b * 0.78, r);
      if (A.blumen) ranken(z, m, [[-w / 2, 0.3], [-w / 2 - 0.05, h * 0.6], [-w / 2 + 0.2, h], [0, h + 0.06], [w / 2 - 0.2, h], [w / 2 + 0.05, h * 0.7]], 0.12, r, 9);
      if (A.leine) B2.laundry(g, m.at(-w / 2 + 0.1, h - 0.22, -D * 0.42), m.at(w / 2 - 0.1, h - 0.22, -D * 0.42), r);
      else if (t !== 0) mini.bench(g, at(m, -w / 2 + b * 0.5, -D + 0.3), r);
      else Z.kuebel(g, at(m, w / 2 - 0.3, -D + 0.32), 0, 0, 0, 0.19, 0.3, r, 1), Z.busch(g, m.at(w / 2 - 0.3, 0.5, -D + 0.32), 0.26, r);
    });
  },
  [0.75, 1.3],
);
// ---------- Große Fenster ----------
loch(
  'fensterloch',
  'Großes Fenster',
  [
    ['Dreiteilig', { w: 2, h: 1.45, d: 0.3, form: 'eck', rand: 0.22 }],
    ['Kirchenfenster', { w: 1.5, h: 2.5, d: 0.34, form: 'spitz' }],
    ['Rosette', { w: 1.7, h: 1.7, d: 0.32, form: 'kreis' }],
    ['Rundbogenfenster', { w: 1.35, h: 1.9, d: 0.32, form: 'rund', rand: 0.22 }],
    ['Fensterband', { w: 3.2, h: 1.15, d: 0.24, form: 'eck', rand: 0.22 }],
    ['Erntefenster mit Läden', { w: 1.5, h: 1.35, d: 0.3, form: 'eck', rand: 0.22 }],
  ],
  (z) => {
    const { g, m, w, h, D, S, v, F, R } = z,
      r = R(2),
      lt = () => stoneC(r, S.lt, 0.45),
      stein = S.wand !== 'pc' && S.wand !== 'wc' ? true : v === 1 || v === 2 || v === 3,
      e = { at: (a, y, o) => m.at(a, y, -D + 0.02 + o) },
      p = hell(S.pc, 0.4);
    haut(z, 0.03, -D, stein ? lt : p, stein ? M.stone : M.putz);
    if (F.art === 'eck') werk(g, M.wood, () => fl(g, m.at(-w / 2, h, 0.03), m.at(w / 2, h, 0.03), m.at(w / 2, h, -D), m.at(-w / 2, h, -D), stein ? mal(S.lt, 0.9) : p, richtung(z, 0, -1, 0)));
    // Dahinter dunkel, damit nirgends das leere Haus durchscheint
    g.quad(m.at(-w / 2, 0, -D - 0.02), m.at(w / 2, 0, -D - 0.02), m.at(w / 2, h, -D - 0.02), m.at(-w / 2, h, -D - 0.02), DARK);
    // Glas in einem Stück je Feld, der Angelpunkt ist die Mitte des Felds
    const glas = (l, c, w0) => {
      g.piv = e.at(c[0], c[1], 0);
      werk(g, M.raute, () => {
        for (const q of l) g.quad(...q.map(([a, y]) => e.at(a, y, 0)), PA.GLASS, K.glow, null, w0);
      });
      g.piv = null;
    };
    const st = g.st;
    if (F.art === 'eck') {
      const n = v === 4 ? 6 : v === 0 ? 3 : 2,
        c = stein ? S.lt : S.tc,
        id = r() * 0.98;
      for (let i = 0; i < n; i++) {
        const [a, b] = [-w / 2 + (i * w) / n, -w / 2 + ((i + 1) * w) / n];
        glas([[[a, 0], [b, 0], [b, h], [a, h]]], [(a + b) / 2, h / 2], (id + (v === 4 ? 0 : i * 0.13)) % 0.98);
        if (i) (stein ? ST : H)(g, m, a - 0.055, a + 0.055, 0, h, -D, -0.05, stein ? lt() : vary(r, c, 0.1));
      }
      if (v === 0 || v === 5) (stein ? ST : H)(g, m, -w / 2, w / 2, h * 0.64, h * 0.64 + 0.08, -D, -0.07, stein ? lt() : vary(r, c, 0.1));
      for (const y of [0.03, h - 0.03]) H(g, e, -w / 2, w / 2, y - 0.03, y + 0.03, -0.01, 0.06, vary(r, S.tc, 0.1));
      if (stein) gewaende(z, m, { th: 0.18, v0: 0 });
      else {
        const k = () => vary(r, S.tc, 0.1);
        for (const s of [-1, 1]) H(g, m, ...[(s * w) / 2, s * (w / 2 + 0.16)].sort((x, y) => x - y), -0.1, h + 0.05, -0.1 - z.sag, 0.11, k());
        H(g, m, -w / 2 - 0.26, w / 2 + 0.26, h, h + 0.18, -0.1 - z.sag, 0.15, k());
      }
      (stein ? ST : H)(g, m, -w / 2 - 0.24, w / 2 + 0.24, -0.15, 0.02, -D, 0.22, stein ? lt() : vary(r, S.tc, 0.1));
      schmuck(z, () => {
        if (v === 5) {
          for (const s of [-1, 1]) {
            const q = { at: (a, y, o) => m.at(s * (w / 2 + 0.18 + a * 0.985), y, 0.17 + a * 0.1 + o) },
              c = vary(r, S.pt, 0.08),
              B = w * 0.46;
            Z.holz(g, () => {
              for (let i = 0; i < 4; i++) g.hx(q, (i * B) / 4 + 0.004, ((i + 1) * B) / 4 - 0.004, 0, h, 0, 0.045, vary(r, c, 0.12));
              for (const y of [0.18, h - 0.28]) g.hx(q, 0.02, B - 0.02, y, y + 0.1, 0.045, 0.075, mal(c, 0.7));
            });
          }
        }
        if (v !== 4) PA.flowerBox(g, m, 0, -0.02, w * 0.9, r);
        else for (const s of [-1, 1]) PA.flowerBox(g, m, (s * w) / 4, -0.02, w * 0.4, r);
      });
    } else if (F.art === 'kreis') {
      const R0 = h / 2,
        N = 16,
        q = (i, k) => [Math.cos((i / N) * TAU) * R0 * k, R0 + Math.sin((i / N) * TAU) * R0 * k],
        l = [];
      for (let i = 0; i < N; i += 2) l.push([[0, R0], q(i, 1), q(i + 1, 1), q(i + 2, 1)]);
      glas(l, [0, R0], r() * 0.98);
      gewaende(z, m, { th: 0.24 });
      // Maßwerk: Nabe, Speichen, Kranz aus kleinen Bögen
      Z.steinig(g, () => {
        const T0 = [-0.02, 0.09];
        g.arc(e, 0, R0, R0 * 0.2, R0 * 0.2 + 0.055, 0, TAU, 10, ...T0, lt);
        g.arc(e, 0, R0, R0 - 0.09, R0 + 0.02, 0, TAU, 16, -0.02, 0.12, lt);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + 0.39,
            [x, y] = [Math.cos(a), Math.sin(a)];
          g.beam(e, x * R0 * 0.22, R0 + y * R0 * 0.22, x * R0 * 0.66, R0 + y * R0 * 0.66, 0.055, ...T0, lt());
          const b = a + TAU / 16;
          g.arc(e, Math.cos(b) * R0 * 0.7, R0 + Math.sin(b) * R0 * 0.7, R0 * 0.21, R0 * 0.21 + 0.045, 0, TAU, 8, ...T0, lt);
        }
      });
    } else {
      // Bogenfenster: Glas bis zum Umriss, Maßwerk davor
      const U = z.P,
        l = [[[-w / 2, 0], [w / 2, 0], [w / 2, F.s], [-w / 2, F.s]]],
        o = U.filter((p) => p[1] > F.s - 1e-6);
      for (let i = 0, j = o.length - 1; i < j; i++, j--) l.push([o[j], o[i], o[i + 1], o[j - 1]]);
      glas(l, [0, h / 2], r() * 0.98);
      gewaende(z, m, { th: 0.22, v0: 0, schluss: v === 3 ? 1 : 0 });
      g.brick(m, -w / 2 - 0.26, w / 2 + 0.26, -0.17, 0.02, -D, 0.24, lt());
      Z.steinig(g, () => {
        const n = v === 1 ? 2 : 2,
          b = w / n,
          B = mkArch(b - 0.06, v === 1 ? b * 0.4 : 0),
          s = F.s - (v === 1 ? 0.1 : 0.05);
        for (let i = 1; i < n; i++) g.hx(e, -w / 2 + b * i - 0.045, -w / 2 + b * i + 0.045, 0, s + B.rise * 0.7, -0.02, 0.12, S.lt);
        for (let i = 0; i < n; i++) B.ring(g, e, -w / 2 + b * (i + 0.5), s, 0.065, -0.02, 0.1, lt, null, 0.26);
        const y = s + B.rise + (h - s - B.rise) * 0.36,
          q = Math.min(w * 0.16, (h - s - B.rise) * 0.4);
        g.arc(e, 0, y, q, q + 0.055, 0, TAU, 10, -0.02, 0.1, lt);
        if (v === 1) for (let i = 0; i < 4; i++) g.arc(e, Math.cos(i * 1.571 + 0.785) * q * 0.5, y + Math.sin(i * 1.571 + 0.785) * q * 0.5, q * 0.4, q * 0.4 + 0.03, 0, TAU, 6, -0.02, 0.08, lt);
        for (const t of v === 1 ? [0.3, 0.62] : [0.5]) g.hx(e, -w / 2, w / 2, F.s * t - 0.022, F.s * t + 0.022, 0, 0.05, IRON);
      });
    }
    g.st = st;
  },
  [0.65, 1.5],
);
// ---------- Türen ----------
loch(
  'tuerloch',
  'Neue Tür in der Wand',
  [
    ['Bogentür', { w: 1.2, h: 2.2, d: 0.42, form: 'rund', unten: 1 }],
    ['Doppeltor', { w: 2.3, h: 2.55, d: 0.45, form: 'flach', unten: 1 }],
    ['Stufenportal', { w: 2, h: 2.65, d: 0.62, form: 'spitz', unten: 1 }],
    ['Halbtür, oben offen', { w: 1.1, h: 2.05, d: 0.36, form: 'eck', unten: 1 }],
    ['Bohlentür im Holzrahmen', { w: 1.05, h: 2, d: 0.3, form: 'eck', unten: 1, rand: 0.3 }],
  ],
  (z) => {
    const { g, m, w, h, D, S, v, F, R, sag } = z,
      r = R(2),
      lt = () => stoneC(r, S.lt, 0.5),
      e = { at: (a, y, o) => m.at(a, y, -D + 0.06 + o) },
      A = F.half;
    haut(z, 0.02, -D, v === 4 ? hell(S.pc, 0.3) : lt, v === 4 ? M.putz : M.stone, { kasten: 9 });
    werk(g, 0, () => fl(g, m.at(-w / 2, -0.1, -D), m.at(w / 2, -0.1, -D), m.at(w / 2, h, -D), m.at(-w / 2, h, -D), mal(DARK, 0.7), richtung(z, 0, 0, 1)));
    if (v === 4) holzrahmen(z, m, { buege: false, b: 0.2 });
    else gewaende(z, m, { schluss: v === 1 ? 2 : v === 0 ? 1 : 0, th: v === 1 ? 0.3 : 0.23 });
    // Schwellstein
    g.brick(m, -w / 2 - 0.02, w / 2 + 0.02, -0.4, 0.02, -D, 0.3, lt());
    g.brick(m, -w / 2 - 0.2, w / 2 + 0.2, -0.45, -0.1, 0.1, 0.62, lt());
    // Türblatt aus Bohlen, oben dem Bogen nach
    const blatt = (a, b, c, y0 = 0.03, y1 = null, x = e, n = Math.max(2, Math.round((b - a) / 0.2))) =>
      Z.holz(g, () => {
        for (let i = 0; i < n; i++) {
          const p = lerp(a, b, i / n) + 0.005,
            q = lerp(a, b, (i + 1) / n) - 0.005,
            top = (u) => {
              if (y1 !== null) return y1;
              if (!F.A) return h - 0.01;
              // Höhe des Bogens über u
              let lo = 0,
                hi = F.rise;
              for (let k = 0; k < 14; k++) A((lo + hi) / 2) > Math.abs(u) ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
              return F.s + lo;
            };
          g.hex8([x.at(p, y0, -0.05), x.at(q, y0, -0.05), x.at(q, top(q), -0.05), x.at(p, top(p), -0.05), x.at(p, y0, 0.02), x.at(q, y0, 0.02), x.at(q, top(q), 0.02), x.at(p, top(p), 0.02)], vary(r, c, 0.13));
        }
      });
    const band = (a, b, y) => {
      g.hx(e, Math.min(a, b), Math.max(a, b), y - 0.032, y + 0.032, 0.018, 0.04, IRON);
      g.arc(e, b, y, 0, 0.07, 0, TAU, 4, 0.018, 0.04, IRON);
    };
    const ring = (u, y) => g.arc(e, u, y, 0.04, 0.07, 0, TAU, 7, 0.03, 0.06, IRON);
    if (v === 2) {
      // zurückgestufte Bögen, jeder enger als der davor
      let q = w;
      for (let i = 0; i < 2; i++) {
        q -= 0.3;
        const B = mkArch(q, q * 0.42),
          o = -0.17 - i * 0.17,
          t = { at: (a, y, x) => m.at(a, y, o + x) };
        B.ring(g, t, 0, F.s, 0.17, -0.3, 0, lt);
        for (const s of [-1, 1]) {
          const [a, b] = [(s * q) / 2, (s * q) / 2 + s * 0.17].sort((x, y) => x - y);
          ST(g, t, a, b, 0, F.s, -0.3, 0, lt());
          Z.dreh(g, at(t, (s * q) / 2 + s * 0.075, 0.075), [[0.075, 0], [0.075, 0.1], [0.05, 0.16], [0.05, F.s - 0.2], [0.09, F.s - 0.04], [0.09, F.s + 0.03]], 9, () => S.lt, { mark: M.stone });
        }
      }
      // Bogenfeld mit Stern und Tür darunter
      ST(g, e, -q / 2, q / 2, F.s - 0.06, F.s + 0.12, -0.04, 0.07, lt());
      const B = mkArch(q, q * 0.42);
      werk(g, M.stone, () => {
        for (let i = 0; i < 6; i++) {
          const [y0, y1] = [(B.rise * i) / 6, (B.rise * (i + 1)) / 6];
          fl(g, e.at(-B.half(y0), F.s + y0, 0), e.at(B.half(y0), F.s + y0, 0), e.at(B.half(y1), F.s + y1, 0), e.at(-B.half(y1), F.s + y1, 0), mal(S.lt, 0.95), richtung(z, 0, 0, 1));
        }
      });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU,
          y = F.s + B.rise * 0.4,
          l = 0.17;
        fl(g, e.at(0, y, 0.03), e.at(Math.sin(a - 0.5) * l * 0.42, y + Math.cos(a - 0.5) * l * 0.42, 0.03), e.at(Math.sin(a) * l, y + Math.cos(a) * l, 0.03), e.at(Math.sin(a + 0.5) * l * 0.42, y + Math.cos(a + 0.5) * l * 0.42, 0.03), GOLD, richtung(z, 0, 0, 1));
      }
      for (const s of [-1, 1]) {
        blatt(...[0, (s * q) / 2].sort((x, y) => x - y), S.pt, 0.03, F.s - 0.05);
        for (const y of [0.35, F.s - 0.4]) band((s * q) / 2, s * 0.14, y);
        ring(s * 0.09, F.s * 0.52);
      }
    } else if (v === 1) {
      for (const s of [-1, 1]) {
        blatt(...[0, (s * w) / 2].sort((x, y) => x - y), S.pt);
        for (const y of [0.38, F.s - 0.25]) band((s * w) / 2, s * 0.2, y);
        ring(s * 0.12, h * 0.46);
      }
      H(g, e, -0.04, 0.04, 0.03, h - 0.03, 0.01, 0.06, mal(S.pt, 0.6));
    } else if (v === 3) {
      // unten zu, oben schaut man in die warme Stube
      const y = 1.05,
        n = g.n;
      g.piv = e.at(0, (y + h) / 2, -0.02);
      werk(g, M.klar, () => g.quad(e.at(-w / 2, y, -0.02), e.at(w / 2, y, -0.02), e.at(w / 2, h, -0.02), e.at(-w / 2, h, -0.02), PA.GLASS, K.glow, null, 0.2));
      g.piv = null;
      immer(g, n);
      blatt(-w / 2, w / 2, S.pt, 0.03, y);
      H(g, e, -w / 2, w / 2, y, y + 0.06, -0.06, 0.16, vary(r, S.wc, 0.1));
      band(-w / 2, w * 0.24, 0.3);
      band(-w / 2, w * 0.24, 0.8);
      // oberer Flügel steht offen
      const f = at(m, -w / 2 - 0.02, 0.1).sub(0, 0, 0, 0.5),
        q = { at: (a, b, o) => f.p(-a, b, o) },
        c = vary(r, S.pt, 0.06);
      Z.holz(g, () => {
        for (let i = 0; i < 4; i++) g.hx(q, (i * w) / 4 + 0.004, ((i + 1) * w) / 4 - 0.004, y + 0.08, h - 0.04, 0, 0.05, vary(r, c, 0.12));
        for (const b of [y + 0.2, h - 0.25]) g.hx(q, 0.03, w - 0.03, b, b + 0.09, 0.05, 0.08, mal(c, 0.7));
      });
      schmuck(z, () => Z.krug(g, at(e, w * 0.2, 0.06, y + 0.06), 0, 0, 0, 0.5, r));
    } else {
      blatt(-w / 2, w / 2, S.pt);
      for (const y of [0.35, h * 0.62]) band(-w / 2, w * 0.24, y);
      ring(w * 0.34, h * 0.46);
      if (v === 0) {
        // kleines Guckfenster
        const n = g.n;
        werk(g, M.raute, () => g.quad(e.at(-0.11, h * 0.68, 0.045), e.at(0.11, h * 0.68, 0.045), e.at(0.11, h * 0.68 + 0.24, 0.045), e.at(-0.11, h * 0.68 + 0.24, 0.045), PA.GLASS, K.glow, null, 0.2));
        immer(g, n);
        for (const s of [-1, 1]) H(g, e, s * 0.125 - 0.02, s * 0.125 + 0.02, h * 0.68 - 0.04, h * 0.68 + 0.28, 0.01, 0.06, S.tc), H(g, e, -0.145, 0.145, h * 0.68 + 0.12 + s * 0.14 - 0.02, h * 0.68 + 0.12 + s * 0.14 + 0.02, 0.01, 0.06, S.tc);
      }
    }
    schmuck(z, () => {
      const s = v === 3 || r.is(0.5) ? 1 : -1,
        n = g.n;
      PA.lantern(g, { at: (a, y, o) => m.at(a, y, o - sag * 0.8) }, s * (w / 2 + 0.44), 1.6, r);
      immer(g, n);
      if (r.is(0.5)) Z.kuebel(g, at(m, -s * (w / 2 + 0.42), 0.36), 0, -0.04, 0, 0.18, 0.28, r, r.i(3)), Z.busch(g, m.at(-s * (w / 2 + 0.42), 0.38, 0.36), 0.22, r);
    });
  },
  [0.75, 1.4],
);
