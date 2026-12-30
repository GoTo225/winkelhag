// Stadtseite der Stadtmauer: Sockel, Pfeiler, Bogenfries und Stützen, dazu die Türen der Türme, das Innere der Schalentürme und die
// Rückseiten der hölzernen Wehrgänge. Was am Fuß der Mauer steht, liegt in fort-kram.js. Alles hat eigenen Zufall, damit die übrige
// Mauer bleibt, wie sie war.
import { Frame, boxMap, K, M } from './geo.js';
import { hex, vary, mixc, rng, lerp, clamp, TAU } from './util.js';
import * as P from './parts.js';
import { mini } from './props.js';
import { WL } from './shade.js';
import { als } from './fort-bau.js';
const { PAL, IRON } = P,
  PI = Math.PI,
  HELL = hex(0xf1e6c8);
export const HEU = hex(0xd0a850);
// Neues zeichnen, ohne den Zufall der übrigen Teile zu verschieben
export function extra(g, sd, f) {
  const r = g.r,
    n = g.hn;
  g.r = rng(sd, 401);
  f();
  g.r = r;
  g.hn = n;
}
// Nur den Zufall verbrauchen, nichts zeichnen
export function weg(g, f) {
  const n = g.n,
    l = g.out.lamps.length;
  f();
  g.n = n;
  g.out.lamps.length = l;
}
// ---------- Gliederung der Wand ----------
// Glatte Mauern bekommen eine von drei Bauweisen. Eine Mauer mischt höchstens zwei davon
const GLATT = ['fries', 'pfeiler', 'entlastung'],
  JE = { hoch: ['fries', 'entlastung'], bast: ['entlastung', 'pfeiler'], alt: ['pfeiler', 'entlastung'], haus: ['fries', 'pfeiler'] };
// it.ws: Zufall des Mauerstücks, an dem ein Haus lehnt
export function bauweise(it, inner) {
  if (inner === 'bogen') return 'bogen';
  const s = rng(it.sd, 81),
    r = rng(it.ws ?? it.seed, 82);
  if (inner === 'holz') return it.h >= 3.4 && r.is(0.7) ? 'stuetzen' : 'kragen';
  const l = JE[it.art] || GLATT,
    a = s.i(l.length),
    b = (a + 1 + s.i(l.length - 1)) % l.length;
  return l[r.is(0.6) ? a : b];
}
// Teilung eines Abschnitts der Länge l: Breite eines Felds samt Pfeiler und die des Pfeilers
function teilung(bw, l) {
  if (bw === 'bogen') {
    const s = l / Math.max(1, Math.round(l / 2.9));
    return { s, pw: Math.min(0.62, s * 0.4) };
  }
  if (bw === 'stuetzen' || bw === 'kragen') return { s: l / Math.max(1, Math.round(l / 2.3)), pw: bw === 'stuetzen' ? 0.2 : 0 };
  return { s: l / Math.max(1, Math.round(l / (bw === 'entlastung' ? 3.5 : 3))), pw: bw === 'pfeiler' ? 0.66 : 0.5 };
}
// Felder, in denen etwas stehen kann
export function felder(it, inner, runs) {
  const bw = bauweise(it, inner),
    o = [];
  runs.forEach((R, k) => {
    const l = R.b - R.a,
      { s, pw } = teilung(bw, l);
    for (let i = 0; (i + 1) * s < l + 0.01; i++) o.push({ u: R.a + (i + 0.5) * s, w: s - pw, y: R.y, k, i });
  });
  return o;
}
export function gliedern(Q, m, l, R, k, inner, { gr, nass, frei }) {
  if (nass) return;
  const { g, lo, it } = Q,
    r = Q.R(83, k),
    bw = it.low ? 'kragen' : bauweise(it, inner),
    lt = (a = 0.12) => vary(r, Q.lt, a),
    y = R.y,
    v0 = R.lo - 0.8,
    unten = Math.min(R.lo + 0.62, y - 0.9),
    { s, pw } = teilung(bw, l),
    n = Math.round(l / s);
  if (bw !== 'bogen')
    // Sockel mit schräger Kante wie außen
    als(g, M.stone, () => {
      for (let u = 0; u < l - 0.02; ) {
        const e = u + (lo ? 4 : r.r(0.9, 1.5)),
          x = l - e < 0.5 ? l : e;
        g.hx(m, u + 0.008, x - 0.008, v0, unten, -0.05, 0.15, P.stoneC(r, Q.sc, 0.8));
        if (!lo) g.hq(m, u + 0.008, x - 0.008, u + 0.008, x - 0.008, unten, unten + 0.17, -0.05, 0.15, lt(), 0, 0.03);
        u = x;
      }
    });
  if (it.low) return;
  if (bw === 'stuetzen') return stuetzen(Q, m, l, k, y, n, s, r, gr, frei);
  if (bw === 'bogen' || bw === 'kragen') return;
  const kopf = bw === 'pfeiler' ? y - 0.42 : bw === 'fries' ? y - 0.16 : y - 0.75 - (s - pw) * 0.3;
  als(g, M.stone, () => {
    for (let i = 0; i <= n; i++) {
      const u = clamp(i * s, pw / 2, l - pw / 2);
      // am Übergang zweier Stufen steht nur ein Pfeiler
      if ((!i && k) || !frei(u)) continue;
      for (let v = v0, j = 0; v < kopf - 0.02; j++) {
        let e = lo ? kopf : v + r.r(0.36, 0.56);
        if (kopf - e < 0.26) e = kopf;
        const t = (v - R.lo) / (kopf - R.lo),
          z = (e - R.lo) / (kopf - R.lo),
          // Strebepfeiler werden nach oben in zwei Stufen dünner, Lisenen bleiben flach, Quader verzahnen sich mit der Wand
          d = bw === 'pfeiler' ? (t < 0.4 ? 0.62 : 0.4) : bw === 'fries' ? 0.2 : 0.16,
          w = bw === 'entlastung' ? pw / 2 + (j % 2 ? 0.13 : -0.02) : pw / 2,
          o1 = bw !== 'pfeiler' ? undefined : e === kopf ? 0.12 : t < 0.4 && z >= 0.4 ? 0.4 : undefined,
          [a, b] = [Math.max(0, u - w), Math.min(l, u + w)];
        g.hq(m, a, b, a, b, v + 0.006, e - 0.006, -0.05, d + (lo ? 0 : r() * 0.02), bw === 'entlastung' ? lt(0.16) : P.stoneC(r, mixc(Q.sc, Q.lt, 0.55), 0.6), 0, o1);
        v = e;
      }
    }
    if (bw === 'fries') {
      // kleine Bögen auf Kragsteinen tragen den Rand des Wehrgangs
      const z = Math.max(1, Math.round(l / 0.82)),
        q = l / z,
        h = q / 2 - 0.07;
      if (lo) return g.hx(m, 0, l, y - 0.62, y - 0.17, 0, 0.17, Q.lt);
      for (let i = 0; i <= z; i++) {
        const u = clamp(i * q, 0.1, l - 0.1);
        g.hq(m, u - 0.06, u + 0.06, u - 0.1, u + 0.1, y - 0.86, y - 0.56, -0.04, 0.04, lt(), 0, 0.17);
      }
      for (let i = 0; i < z; i++) g.arc(m, (i + 0.5) * q, y - 0.58, h, h + 0.14, 0, PI, 4, -0.03, 0.17, () => lt(0.14));
    } else if (bw === 'entlastung') {
      // flache Entlastungsbögen aus hellen Steinen, die Last geht auf die Quader daneben
      for (let i = 0; i < n; i++) {
        const a = (s - pw) / 2 + 0.12,
          h = a * 0.55,
          R1 = (a * a + h * h) / (2 * h),
          w = Math.asin(Math.min(1, a / R1));
        g.arc(m, (i + 0.5) * s, kopf - 0.05 + h - R1, R1, R1 + 0.3, PI / 2 - w, PI / 2 + w, lo ? 4 : 8, -0.04, 0.16, () => lt(0.16));
      }
    } else if (y - R.lo > 5)
      // Gesims gliedert hohe Mauern
      for (let i = 0, z = Math.max(1, Math.round(l / (lo ? 3 : 0.95))), v = lerp(R.lo, y, 0.55); i < z; i++) {
        const [a, b] = [(i * l) / z + 0.005, ((i + 1) * l) / z - 0.005];
        g.hq(m, a, b, a, b, v, v + 0.16, -0.05, 0.05, lt(), 0, 0.12);
      }
  });
}
// Ständer unter dem hölzernen Wehrgang, auf Steinen, mit Kopfbändern zum Rähm
function stuetzen(Q, m, l, k, y, n, s, r, gr, frei) {
  const { g, lo } = Q,
    o = 0.47,
    t = () => vary(r, Q.tc, 0.12);
  als(g, M.wood, () => {
    g.hx(m, 0, l, y - 0.44, y - 0.3, o - 0.07, o + 0.07, t());
    for (let i = 0; i <= n; i++) {
      const u = clamp(i * s, 0.1, l - 0.1),
        b = gr(u, o);
      if ((!i && k) || !frei(u) || b < WL) continue;
      g.hx(m, u - 0.085, u + 0.085, b + 0.1, y - 0.4, o - 0.085, o + 0.085, t());
      if (lo) continue;
      als(g, M.stone, () => g.hx(m, u - 0.17, u + 0.17, b - 0.35, b + 0.13, o - 0.17, o + 0.17, vary(r, Q.lt, 0.12)));
      for (const e of [-1, 1]) if (u + e * 0.75 > 0 && u + e * 0.75 < l) g.beam(m, u, y - 1.2, u + e * 0.7, y - 0.42, 0.11, o - 0.05, o + 0.05, t());
    }
  });
}
// ---------- Türme ----------
// Kommt an der Stadtseite eine Tür hin? Gibt die Höhe der Schwelle, sonst null
export function turmtuerY(it, ctx, f, R, y) {
  if (it.low || it.ty === 'knick' || it.ty === 'halb' || it.gm !== undefined) return null;
  const a = it.rot + PI;
  for (const q of [...it.na, ...(it.nb || []).map((q) => q[0])]) if (Math.cos(q - a) > 0.72) return null;
  const h = [];
  for (const x of [-0.8, 0, 0.8])
    for (const z of [0.35, 1]) {
      const p = f.p(x, 0, -R - z);
      if (!ctx.free(p[0], p[2], 0.05)) return null;
      h.push(ctx.h(p[0], p[2]));
    }
  const hi = Math.max(...h);
  return Math.min(...h) < WL + 0.25 || hi - Math.min(...h) > 0.45 || y - hi < 2.35 ? null : hi;
}
export function turmtuer(Q, m, u, v, y) {
  const { g } = Q,
    r = Q.R(87),
    e = r.p([-1, 1]);
  extra(g, Q.it.seed, () => {
    P.door(g, m, u, r, { w: 0.95, h: 1.95, v: v + 0.1, stoneC: Q.lt, frame: Q.tc, paint: r.p([Q.pt, Q.pt2, PAL.wood[1], PAL.wood[0]]), porch: y - v > 3.2 ? r.p([0, 0, 2, 1]) : 0, roofC: Q.rk === 'stroh' ? undefined : Q.rc });
    P.lantern(g, m, u + e * 0.85, v + 1.6, r);
    const p = m.at(u - e * 1.1, v, 0.5),
      [a, b] = [-0.4, 0.4].map((s) => m.at(u + s, v, 0.6));
    (g.out.tritt ??= []).push([a[0], a[2], b[0], b[2], 1.6]);
    if (r.is(0.5) && Q.ctx.free(p[0], p[2], 0.35)) (r.is(0.5) ? mini.barrel : mini.pot)(g, new Frame(p[0], Q.ctx.h(p[0], p[2]), p[2]), r);
  });
}
// Schild an einer Wand
export function schild(g, m, x, v, o, r, Q) {
  const c = r.p([Q.pt, Q.pt2, Q.pt]),
    p = (a, k = 0.33) => m.at(x + Math.cos(a) * k, v + Math.sin(a) * k, o - 0.03);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU,
      b = ((i + 1) / 8) * TAU;
    g.quad(m.at(x, v, o), p(a), p((a + b) / 2), p(b), i % 4 < 2 ? c : HELL);
  }
  g.sphere(m.at(x, v, o), 0.075, 0.075, 0.075, IRON, 0, 6, 4);
}
// Erdgeschoss der offenen Schale: Pflaster, Vorräte, Spieße. fl: erster Boden, T: Dicke der Schale
export function schale(Q, f, R, b, gm, fl, T) {
  const { g } = Q,
    r = Q.R(88),
    B = boxMap(f),
    i = R - T,
    h = Math.min(2.3, fl - gm - 0.3),
    m = { at: (u, v, o) => f.p(u, v, i * 0.72 - o) };
  extra(g, Q.it.seed, () => {
    als(g, M.stone, () => {
      for (let z = -b - 0.25; z < i * 0.75; z += 0.62)
        for (let x = -i; x < i - 0.05; x += 0.72) g.hx(B, x + 0.01, Math.min(i, x + 0.71), gm - 0.7, gm + 0.05 + r() * 0.02, z + 0.01, z + 0.61, vary(r, Q.lt, 0.16));
    });
    if (h > 1.4) {
      for (let k = 0; k < 4; k++) {
        const x = -i * 0.45 + k * 0.2,
          a = m.at(x + 0.03, gm + h * 0.86, 0.1);
        g.tube(m.at(x, gm, 0.45), a, 0.02, vary(r, PAL.wood[2], 0.15), 4);
        g.tube(a, m.at(x + 0.04, gm + h, 0.07), 0.028, IRON, 4);
      }
      als(g, 0, () => schild(g, m, i * 0.3, gm + 1.45, 0.14, r, Q));
    }
    mini[r.p(['barrel', 'barrel', 'crate'])](g, f.sub(-i * 0.62, gm + 0.06, -b * 0.25, 0.3), r);
    mini[r.p(['sack', 'crate', 'barrel'])](g, f.sub(-i * 0.5, gm + 0.06, i * 0.3, 1), r);
    // Streu, dazu ein Licht unter dem ersten Boden
    for (let k = 0; k < 26; k++) g.leaf(f.p(r.r(-i, i) * 0.75, gm + 0.08, r.r(-b, i * 0.5)), 0.22, [r.r(-0.3, 0.3), 1, r.r(-0.3, 0.3)], vary(r, HEU, 0.2), K.solid);
    const p = f.p(i * 0.45, fl - 0.55, -b * 0.3);
    g.tube([p[0], p[1] + 0.45, p[2]], [p[0], p[1] + 0.2, p[2]], 0.014, IRON, 3);
    g.box(new Frame(...p), 0, 0, 0, 0.17, 0.22, 0.17, hex(0xffc868), K.glow);
    g.out.lamps.push([p[0], p[2], 3, p[1]]);
  });
}
// ---------- Rückseiten der hölzernen Wehrgänge ----------
// hurde: Bohlen, zwischen denen die Schlitze offen bleiben. sonst Fachwerk mit einer Brüstung aus Brettern
export function gangwand(Q, m, l, y, oa, H, n, hurde) {
  const { g } = Q,
    r = Q.R(89),
    c = PAL.wood[r.i(4)],
    t = () => vary(r, Q.tc, 0.12),
    o1 = oa - (hurde ? 0.2 : 0.24),
    s = l / n,
    brett = (a, b, v0, v1) => g.hx(m, a, b, y + v0 + 0.008, y + v1 - 0.008, o1 - 0.045, o1, vary(r, c, 0.16));
  extra(g, Q.it.seed, () =>
    als(g, M.wood, () => {
      if (hurde) {
        for (const [a, b] of [[-0.02, 0.3], [0.3, 0.62], [1.12, 1.26]]) brett(0, l, a, b);
        for (let i = 0; i <= n; i++) for (const [a, b] of [[0.62, 0.87], [0.87, 1.12]]) brett(i ? (i - 0.5) * s + 0.1 : 0, i < n ? (i + 0.5) * s - 0.1 : l, a, b);
        return;
      }
      for (const [a, b] of [[0.02, 0.3], [0.3, 0.58], [0.58, 0.82]]) brett(0, l, a, b);
      g.hx(m, 0, l, y + 0.82, y + 0.92, o1 - 0.12, o1, t());
      g.hx(m, 0, l, y + H - 0.2, y + H - 0.06, o1 - 0.08, o1, t());
      for (let i = 0; i <= n; i++) {
        const u = clamp(i * s, 0.07, l - 0.07);
        g.hx(m, u - 0.07, u + 0.07, y, y + H - 0.08, o1 - 0.08, o1, t());
        if (i < n && i % 2 === 0) g.beam(m, u + 0.06, y + 0.95, u + s * 0.6, y + H - 0.2, 0.11, o1 - 0.06, o1, t());
      }
    }),
  );
}
