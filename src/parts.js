// Bauteile: Mauerwerk, Fachwerk, Dächer, Fenster, Türen.
import { Frame, wallMap, roundMap, K, M, phase, REG, TEILWERK as TW } from './geo.js';
import { hex, vary, mixc, rng, lerp, clamp, smooth, noise, TAU, hyp } from './util.js';
import { dachform } from './dach.js';
export const PAL = {
  stone: [hex(0xb0a48b), hex(0x9f9b92), hex(0xb9a681), hex(0x929186), hex(0xb19c88)],
  plaster: [hex(0xeadfc6), hex(0xe2c48c), hex(0xdc8d78), hex(0xf1ecdd), hex(0xb4c096), hex(0xb2c6ca), hex(0xd68f5c), hex(0xe8cdbb)],
  timber: [hex(0x584029), hex(0x745535), hex(0x463a31), hex(0x84633c), hex(0x5f402d)],
  wood: [hex(0x8a6540), hex(0x745238), hex(0x9b7b55), hex(0x7d7060)],
  ziegel: [hex(0xa3523b), hex(0x84403a), hex(0xad7450), hex(0x725046), hex(0x9c845f)],
  schiefer: [hex(0x5a6c79), hex(0x4f8279), hex(0x65696d), hex(0x667857), hex(0x5c6276)],
  stroh: [hex(0xab9060), hex(0x9c8357), hex(0x958869), hex(0xb39c6c), hex(0x878160)],
  schindel: [hex(0x7b6248), hex(0x8f7f69), hex(0x6a5344), hex(0x6c724c), hex(0x968671)],
  brick: [hex(0xa36a52), hex(0x8e5a48), hex(0xb38564), hex(0xa8906a), hex(0x80584c)],
  paint: [hex(0x3f6b5c), hex(0x8e2f2a), hex(0x35557a), hex(0xb9822f), hex(0x5b4a78), hex(0x55702f), hex(0x2f7d86)],
};
const fr1 = (x) => x - Math.floor(x);
export const IRON = hex(0x2c2b2d),
  GOLD = hex(0xd9a23a),
  GLASS = hex(0x2c3f4a),
  DARK = hex(0x1d1712),
  LEAF = hex(0x4d7a26);
export const FLOWERS = [hex(0xd8392f), hex(0xe87ba0), hex(0xf2c230), hex(0xf3efe6), hex(0x8a5cc4)];
// Abschnitte einer Reihe ohne die Öffnungen. o = {u, v, w, h, arch} oder {u, v, h, half(Höhe über v)}, pad = Rand
function spans(a, b, v, op, pad = 0) {
  let l = [[a, b]];
  for (const o of op) {
    if (o.v !== undefined && (v < o.v || v > o.v + o.h)) continue;
    let w = o.w / 2;
    if (o.half) w = o.half(v - (o.v ?? 0));
    else if (o.arch) {
      const s = o.v + o.h - o.w / 2;
      if (v > s) w = Math.sqrt(Math.max(0, w * w - (v - s) ** 2));
    }
    if (w <= 0) continue;
    w += pad;
    l = l.flatMap(([p, q]) =>
      o.u + w <= p || o.u - w >= q
        ? [[p, q]]
        : [
            [p, o.u - w],
            [o.u + w, q],
          ].filter((x) => x[1] - x[0] > 0.03),
    );
  }
  return l;
}
// Schichten zwischen v0 und v1, genau an den Öffnungen geteilt, Bögen in feinen Stufen
function bands(v0, v1, op, max = 9) {
  const c = [v0, v1];
  for (const o of op) {
    const a = o.v ?? v0,
      b = o.h === undefined ? v1 : a + o.h;
    c.push(a, b);
    if (o.arch || o.half) for (let i = 0, s = o.half ? a : b - o.w / 2, n = Math.ceil((b - s) / 0.16); i < n; i++) c.push(lerp(s, b, i / n));
  }
  const l = c.filter((v) => v >= v0 && v <= v1).sort((a, b) => a - b),
    out = [];
  for (let i = 0; i < l.length - 1; i++) {
    if (l[i + 1] - l[i] < 0.004) continue;
    const n = Math.ceil((l[i + 1] - l[i]) / max);
    for (let k = 0; k < n; k++) out.push([lerp(l[i], l[i + 1], k / n), lerp(l[i], l[i + 1], (k + 1) / n)]);
  }
  return out;
}
// Steine: Grundton mit Ocker, Blaugrau, Grün, hellen und rötlichen Einzelstücken
const TINT = [hex(0xc2a165), hex(0x84939f), hex(0x8b9470), hex(0xd8cdb6), hex(0x7a7066), hex(0xbd8a6a)],
  TP = [0.16, 0.3, 0.41, 0.53, 0.61, 0.7];
export function stoneC(r, c, a = 1) {
  const x = r(),
    k = vary(r, c, 0.13 * a),
    i = TP.findIndex((p) => x < p);
  return i < 0 ? k : mixc(k, TINT[i], (0.24 + 0.36 * r()) * a);
}
// Mauerwerk: große, ungleich hohe Blöcke, manche über zwei Schichten, Lagen leicht krumm
export function masonry(g, m, L, v0, v1, c, r, { t = 0.28, row = 0.36, len = 0.6, both = false, seg = 9, rough = 1, op = [], lim = null, keep = null, bev = 0.018, tint = 1 } = {}) {
  // Jede Lage und jeder Abschnitt hat eigenen Zufall: ändert sich ein Fenster, bleiben die übrigen Steine liegen
  const sd = (r() * 1e6) | 0,
    mk = g.mk,
    mo = [c[0] * 0.5, c[1] * 0.47, c[2] * 0.43],
    at = (v) => (lim ? lim(v) : [0, L]),
    snap = [v0, v1];
  if (m.round) len = Math.min(len, L / 14);
  for (const o of op) for (const v of o.half ? [o.v] : [o.v, o.v + o.h]) if (v > v0 + 0.16 && v < v1 - 0.16 && snap.every((s) => Math.abs(s - v) > 0.16)) snap.push(v);
  snap.sort((a, b) => a - b);
  const R = [];
  for (let i = 0; i < snap.length - 1; i++) {
    const z = rng(sd, (snap[i] * 100) | 0);
    for (let v = snap[i]; v < snap[i + 1] - 0.01; ) {
      const q = snap[i + 1] - v;
      let h = row * z.r(0.7, 1.34);
      if (q < row * 1.45) h = q;
      else if (q - h < row * 0.7) h = q / 2;
      R.push([v, v + h]);
      v += h;
    }
  }
  // Mörtel dahinter
  const wt = g.wt,
    ru = m.round ? TW.RUND : 0;
  g.wt = TW.mortel | ru;
  g.mk = 0;
  const bk = (p, q, a, b) => {
    for (let k = 0, z = Math.max(1, Math.ceil((q - p) / seg)); k < z; k++) g.hx(m, lerp(p, q, k / z), lerp(p, q, (k + 1) / z), a, b, -t, both ? 0 : -0.02, mo);
  };
  if (lim || keep)
    for (const [a, b] of R) {
      const [la, lb] = at((a + b) / 2);
      if (lb - la > 0.05)
        for (const [p, q] of spans(la, lb, (a + b) / 2, op)) {
          if (!keep) bk(p, q, a, b);
          else for (let u = p; u < q - 0.02; u += 0.4) if (keep(Math.min(q, u + 0.2), b)) bk(u, Math.min(q, u + 0.4), a, b);
        }
    }
  else for (const [a, b] of bands(v0, v1, op, g.cut ? 0.4 : 9)) for (const [p, q] of spans(0, L, (a + b) / 2, op)) bk(p, q, a, b);
  g.wt = TW.haut | ru;
  g.mk = M.stone;
  const ph = (sd % 97) / 16,
    wob = (u, v) => (0.03 * Math.sin(u * 1.9 + v * 2.3 + ph) + 0.018 * Math.sin(u * 4.3 - v * 3.1 + ph * 2)) * clamp(Math.min(v - v0, v1 - v) * 5),
    put = (p, q, a, b) => {
      const k = stoneC(r, c, tint),
        d = 0.028 + r() ** 1.6 * 0.085 * rough,
        x = r.r(-0.01, 0.01),
        s = Math.min(bev, (q - p) * 0.3, (b - a) * 0.3),
        P = (u, v, o) => m.at(u, v + wob(u, v), o),
        [u0, u1, a0, a1, b0, b1] = [p + 0.01, q - 0.01, a + 0.01 + x, a + 0.01 - x, b - 0.01 + x, b - 0.01 - x],
        o0 = both ? -t - d : -0.04;
      g.hex8([P(u0, a0, o0), P(u1, a1, o0), P(u1, b1, o0), P(u0, b0, o0), P(u0 + s, a0 + s, d), P(u1 - s, a1 + s, d), P(u1 - s, b1 - s, d), P(u0 + s, b0 - s, d)], k, 0, both ? 0 : 1);
    };
  let busy = [];
  R.forEach(([a, b], i) => {
    const [la, lb] = at(lim ? b * 0.7 + a * 0.3 : (a + b) / 2),
      nx = R[i + 1],
      up = [],
      nl = nx && at((nx[0] + nx[1]) / 2),
      nsp = nl && nl[1] - nl[0] > 0.05 ? spans(nl[0], nl[1], (nx[0] + nx[1]) / 2, op, op.length ? 0.03 : 0) : [];
    if (lb - la > 0.05)
      for (const [p, q] of spans(la, lb, (a + b) / 2, op.concat(busy))) {
        r = rng(sd, (a * 100) | 0, (p * 50) | 0);
        let u = p;
        while (u < q - 0.02) {
          let e = u + len * r.r(0.5, 1.45);
          if (q - e < len * 0.42) e = q;
          const mid = (u + e) / 2,
            big = nx && e - u < len * 1.25 && r.is(0.17) && b - a + nx[1] - nx[0] < row * 2.3 && nsp.some((s) => s[0] <= u + 0.01 && s[1] >= e - 0.01) && (!keep || keep(mid, nx[1]));
          if (!keep || keep(mid, b)) {
            if (big) {
              put(u, e, a, nx[1]);
              up.push({ u: mid, w: e - u, v: -99, h: 999 });
            } else if (b - a > row * 0.95 && e - u > len * 0.6 && r.is(0.16)) {
              const s = lerp(a, b, r.r(0.38, 0.62));
              put(u, e, a, s);
              put(u, e, s, b);
            } else put(u, e, a, b);
          }
          u = e;
        }
      }
    busy = up;
  });
  g.mk = mk;
  g.wt = wt;
}
export function stone(g, m, L, v0, v1, op, c, r, o = {}) {
  masonry(g, m, L, v0, v1, c, r, { ...o, op, row: (o.row ?? 0.27) * 1.28, len: (o.len ?? 0.5) * 1.2 });
}
// Mauer nach Art des Hauses. st: 0 Bruchstein, 1 Quader, 2 Feldsteine, 3 Ziegel, 4 Ziegel mit Steinlagen; bc = Ziegelton
export function mauer(g, m, L, v0, v1, op, c, r, { st = 0, bc = PAL.brick[0], lim = null, ...o } = {}) {
  if (st < 3 || m.round || !g.fm) return stone(g, m, L, v0, v1, op, c, r, { lim, ...o, ...[{}, { row: 0.4, len: 0.8, rough: 0.3, tint: 0.45 }, { row: 0.235, len: 0.36, bev: 0.055, rough: 1.2, tint: 0.85 }][st] });
  g.same = 1;
  const mk = g.mk,
    wt = g.wt;
  g.wt = TW.wand;
  g.mk = M.verband;
  if (lim) flat(g, m, v1, op, lim, bc, 0.25, v0);
  else for (const [a, b] of bands(v0, v1, op)) for (const [p, q] of spans(0, L, (a + b) / 2, op)) g.hx(m, p, q, a, b, -0.25, 0.01, bc);
  g.mk = mk;
  g.wt = wt;
  g.same = 0;
  if (st === 4)
    for (let v = v0 + 0.55, i = 0; v < v1 - 0.4; v += 0.86, i++) masonry(g, m, L, v, v + 0.24, c, rng(r.i(1e6), i), { t: 0.1, row: 0.3, len: 0.8, rough: 0.25, tint: 0.5, op, lim });
}
// Glatte Giebelwand mit Öffnungen, folgt der Dachschräge
function flat(g, m, top, wn, lim, c, t = 0.2, v0 = 0) {
  for (const [a, b] of bands(v0, top, wn, top / 5)) {
    const [l0, r0] = lim(a),
      [l1, r1] = lim(b),
      on = wn.filter((o) => (a + b) / 2 > o.v && (a + b) / 2 < o.v + o.h);
    let p0 = l0,
      p1 = l1;
    for (const o of on) {
      const w = spans(-99, 99, (a + b) / 2, [o]);
      if (w.length < 2) continue;
      g.hq(m, p0, w[0][1], p1, w[0][1], a, b, -t, 0, c);
      p0 = p1 = w[1][0];
    }
    g.hq(m, p0, r0, p1, r1, a, b, -t, 0, c);
  }
}
// Eckquader und Gewände: lang und kurz im Wechsel. e: Seite, auf der sie liegen (1 = nach rechts)
export function quoins(g, m, u, e, v0, v1, c, r, { o0 = -0.05, o1 = 0.1, w = [0.28, 0.46], over = 0.09, h = 0.42, ops } = {}) {
  const n = Math.max(1, Math.round((v1 - v0) / h)),
    x = r.i(2);
  for (let i = 0, v = v0; i < n; i++) {
    const b = i === n - 1 ? v1 : v0 + ((v1 - v0) * (i + 1 + r.r(-0.12, 0.12))) / n,
      l0 = w[(i + x) % 2] * r.r(0.88, 1.14);
    let l = l0;
    // nie vor ein Fenster nahe der Ecke
    if (ops) for (const p of ops) if (b > p.v && v < p.v + p.h) l = Math.min(l, Math.max(0.1, Math.abs(p.u - u) - p.w / 2 - 0.05));
    g.brick(m, e > 0 ? u - over : u - l, e > 0 ? u + l : u + over, v + 0.008, b - 0.008, o0, o1 + r() * 0.025, stoneC(r, c, 0.75));
    v = b;
  }
}
// Strebepfeiler aus Blöcken, nach oben in zwei Absätzen schmaler werdend
export function pier(g, m, u, w, h, c, r, d = 0.7, v0 = -0.8) {
  for (let v = v0; v < h - 0.05; ) {
    let e = v + r.r(0.32, 0.5);
    if (h - e < 0.25) e = h;
    const t = v / h,
      k = t < 0.36 ? 1 : t < 0.7 ? 0.72 : 0.42,
      last = e === h || (t < 0.36 && e / h >= 0.36) || (t < 0.7 && e / h >= 0.7),
      x = r.r(-0.015, 0.015);
    g.mk = M.stone;
    g.hq(m, u - w / 2 + x, u + w / 2 + x, u - w / 2 + x, u + w / 2 + x, v + 0.006, e - 0.006, -0.02, d * k + r() * 0.03, stoneC(r, c, 0.7), 0, last ? d * (k - 0.26) : undefined);
    g.mk = M.box;
    v = e;
  }
}
// Fass: gebauchte Dauben, Deckel etwas tiefer, eiserne Reifen. A braucht nur p()
export function cask(g, A, r, c = PAL.wood[0]) {
  const m = { at: (u, v, o) => A.p(Math.sin(u) * o, v, Math.cos(u) * o) },
    mk = g.mk,
    n = 10,
    s = TAU / n;
  g.mk = M.wood;
  for (let i = 0; i < n; i++) {
    const k = vary(r, c, 0.16),
      a = i * s + 0.018,
      b = (i + 1) * s - 0.018;
    g.hq(m, a, b, a, b, 0, 0.38, 0.17, 0.245, k, 0, 0.315, 0, 1);
    g.hq(m, a, b, a, b, 0.38, 0.77, 0.17, 0.315, k, 0, 0.245, 0, 1);
  }
  g.mk = mk;
  g.cyl(A, 0, 0.68, 0, 0.2, 0.2, 0.03, n, vary(r, c, 0.1));
  for (const [y, q] of [[0.09, 0.272], [0.24, 0.302], [0.49, 0.306], [0.64, 0.278]]) g.cyl(A, 0, y, 0, q, q, 0.045, n, IRON, 0, false);
}
// Abgeplatzter Putz: rauer Rand, darunter Mörtel und Steine. s: -1 linke Ecke, 1 rechte Ecke, 0 mitten in der Wand
function scar(g, m, u, v, w, h, r, c, s = 0) {
  const n = Math.max(3, Math.round(h / 0.27)),
    mo = mixc([c[0] * 0.55, c[1] * 0.5, c[2] * 0.45], PAL.plaster[0], 0.12),
    f = (i) => clamp(s ? 1.05 - i / n : Math.sin(((i + 0.7) / (n + 0.4)) * Math.PI) + 0.1) * w * r.r(0.75, 1.15);
  let q = f(0);
  for (let i = 0; i < n; i++) {
    const a = v + (i * h) / n,
      b = v + ((i + 1) * h) / n,
      q1 = f(i + 1),
      k = Math.max(q, q1),
      l0 = s < 0 ? 0 : s > 0 ? m.L - q : u - q / 2,
      r0 = s < 0 ? q : s > 0 ? m.L : u + q / 2,
      l1 = s < 0 ? 0 : s > 0 ? m.L - q1 : u - q1 / 2,
      r1 = s < 0 ? q1 : s > 0 ? m.L : u + q1 / 2;
    if (k < 0.12) break;
    g.mk = 0;
    g.hq(m, l0 - 0.04, r0 + 0.04, l1 - 0.04, r1 + 0.04, a, b, -0.02, 0.006, mo);
    let x = Math.max(0, (l0 + l1) / 2);
    const e = Math.min(m.L, (r0 + r1) / 2);
    while (x < e - 0.08) {
      let y = x + r.r(0.24, 0.5);
      if (e - y < 0.16) y = e;
      g.brick(m, x + 0.012, y - 0.012, a + 0.012, b - 0.012, -0.02, 0.024 + r() * 0.022, stoneC(r, c, 0.8));
      x = y;
    }
    q = q1;
  }
}
export function plaster(g, m, L, v0, v1, op, c, r, seg = 9, t = 0.25, sc = PAL.stone[2], wear = 1, mark = M.putz) {
  r = rng((r() * 1e6) | 0); // wer danach kommt, würfelt immer gleich
  const mk = g.mk,
    wt = g.wt;
  g.wt = TW.wand | (m.round ? TW.RUND : 0);
  g.mk = mark;
  g.same = 1;
  for (const [a, b] of bands(v0, v1, op))
    for (const [p, q] of spans(0, L, (a + b) / 2, op))
      for (let k = 0, z = Math.max(1, Math.ceil((q - p) / seg)); k < z; k++) g.hx(m, lerp(p, q, k / z), lerp(p, q, (k + 1) / z), a, b, -t, 0, c);
  g.same = 0;
  g.wt = TW.narbe;
  // abgeplatzter Putz zeigt Stein: Ecken, Sockel, mitten in der Wand
  if (v1 - v0 > 1.5 && L > 1.3 && !m.round && t < 0.4 && wear > 0.01) {
    const free = (u, w, a, b) => op.every((o) => Math.abs(o.u - u) > (o.w ?? 1) / 2 + w / 2 + 0.12 || a > (o.v ?? 0) + (o.h ?? 9) || b < (o.v ?? 0)),
      N = { ...m, L };
    for (const s of [-1, 1])
      if (r.is(0.55 * wear)) {
        const w = Math.min(L * 0.34, r.r(0.6, 1.4)),
          h = Math.min(v1 - v0 - 0.3, r.r(0.7, 2.1));
        if (free(s < 0 ? w / 2 : L - w / 2, w, v0, v0 + h)) scar(g, N, 0, v0, w, h, r, sc, s);
      }
    if (r.is(0.4 * wear)) {
      const w = r.r(0.8, 1.4),
        h = r.r(0.8, 1.25),
        u = r.r(w * 0.7, L - w * 0.7),
        v = r.is(0.6) ? v0 : v0 + r.r(0.3, v1 - v0 - h - 0.3);
      if (free(u, w, v, v + h)) scar(g, N, u, v, w, h, r, sc);
    }
  }
  g.wt = wt;
  g.mk = mk;
}
export function boards(g, m, L, v0, v1, op, c, r, { lim = null, w = 0.25, tuer = false } = {}) {
  const sd = (r() * 1e6) | 0,
    n = Math.max(2, Math.round(L / w)),
    bw = L / n,
    mk = g.mk,
    dk = [c[0] * 0.34, c[1] * 0.32, c[2] * 0.3];
  // Rückwand: zwischen den Brettern bleibt es dunkel
  const wt = g.wt;
  g.wt = tuer ? 0 : TW.brett;
  g.mk = 0;
  if (lim) {
    for (let i = 0; i < n; i++) {
      const [u0, u1] = [i * bw, (i + 1) * bw],
        [a, b] = [Math.max(v0, lim(u0)), Math.max(v0, lim(u1))];
      if (Math.max(a, b) <= v0 + 0.05) continue;
      const o = op.find((o) => Math.abs(o.u - (u0 + u1) / 2) < o.w / 2),
        wand = (y0, a, b) => g.hex8([m.at(u0, y0, -0.2), m.at(u1, y0, -0.2), m.at(u1, b, -0.2), m.at(u0, a, -0.2), m.at(u0, y0, -0.05), m.at(u1, y0, -0.05), m.at(u1, b, -0.05), m.at(u0, a, -0.05)], dk);
      if (!o) wand(v0, a, b);
      else {
        // über und unter dem Fenster: zu sehen erst, wenn eine neue Oberfläche die Bretter ersetzt. Der Zufall bleibt unberührt
        const zu = g.r;
        g.r = () => 0.5;
        if (o.v > v0 + 0.05) wand(v0, Math.min(a, o.v), Math.min(b, o.v));
        if (Math.min(a, b) > o.v + o.h + 0.05) wand(o.v + o.h, a, b);
        g.r = zu;
      }
    }
  } else for (const [a, b] of bands(v0, v1, op, g.cut ? 0.4 : 9)) for (const [p, q] of spans(0, L, (a + b) / 2, op)) g.hx(m, p, q, a, b, -0.2, -0.05, dk);
  g.wt = tuer ? TW.tuer : TW.haut;
  g.mk = M.wood;
  for (let i = 0; i < n; i++) {
    r = rng(sd, i);
    const u = i * bw,
      x = u + bw / 2,
      k = vary(r, c, 0.17),
      top0 = lim ? lim(u) : v1,
      top1 = lim ? lim(u + bw) : v1,
      d = r() * 0.04;
    if (r.is(0.12)) k.forEach((y, j) => (k[j] = y * [0.8, 0.84, 0.92][j]));
    if (Math.max(top0, top1) <= v0 + 0.02) continue;
    // Bretter enden über und unter den Öffnungen
    let l = [[v0 - r() * 0.06, Math.max(top0, top1)]];
    for (const o of op) {
      const s = Math.abs(o.u - x);
      if (s > o.w / 2) continue;
      const hi = o.arch ? o.v + o.h - o.w / 2 + Math.sqrt(Math.max(0, (o.w / 2) ** 2 - s * s)) : o.v + o.h;
      l = l.flatMap(([a, b]) =>
        hi <= a || o.v >= b
          ? [[a, b]]
          : [
              [a, o.v],
              [hi, b],
            ].filter((y) => y[1] - y[0] > 0.04),
      );
    }
    for (const [a, b] of l) {
      const [t0, t1] = [Math.max(a, Math.min(b, top0)), Math.max(a, Math.min(b, top1))],
        p = u + 0.007,
        q = u + bw - 0.007;
      g.hex8([m.at(p, a, -0.06), m.at(q, a, -0.06), m.at(q, t1, -0.06), m.at(p, t0, -0.06), m.at(p, a, d), m.at(q, a, d), m.at(q, t1, d), m.at(p, t0, d)], k, 0, 1);
    }
  }
  g.wt = wt;
  g.mk = mk;
}
// Fachwerk: Balken leicht krumm, jeder mit eigenem Holzton. door = {u, w, h}: dort bleiben Streben weg.
// X = Aussehen des Hauses (look in join.js): bl Muster unter den Fenstern, tw Balkenstärke, inf Gefach, orn Ornament
const SILL = { 1: 2, 3: 3, 4: 1, 5: 4, 6: 1 };
export function timber(g, m, L, h, bays, c, r, style, door = null, X = null) {
  const w = X?.tw ?? 0.17,
    o = X?.to ?? 0.055,
    mk = g.mk,
    c2 = mixc(c, PAL.wood[2], 0.35),
    orn = X && !X.inf ? X.orn : 0,
    bl = orn ? 0 : (X?.bl ?? SILL[style] ?? 0),
    q = () => vary(r, r.is(0.3) ? mixc(c, c2, r()) : c, 0.13),
    j = (a = 0.022) => (r() - 0.5) * 2 * a,
    // Gefach: gemalte Fläche knapp vor dem Putz
    feld = (a, z, v0, v1, art = 0) => {
      if (!X || z - a < 0.2 || v1 - v0 < 0.2) return;
      const t = rng(g.wid | 0, bi, (v0 * 9) | 0, X.js | 0);
      if (X.inf > 5) return;
      g.wt = TW.haut;
      if (X.inf) {
        if (t.is(X.inf > 1 ? 0.72 : 0.12)) g.bild(m, a, z, v0, v1, 0.012, M.verband + (X.inf > 1 ? X.inf - 1 : t.p([1, 2, 4])), vary(t, X.bc, 0.12));
      } else g.bild(m, a, z, v0, v1, 0.012, art && orn && (art > 1 || (g.wid >> 3 === 1 + (X.js & 1) && (orn === 1 || (bi + X.js) % 2))) ? M.zier + orn - 1 : t.is(0.05) ? M.feld + 1 : M.feld, X.pc);
      g.wt = TW.balken;
    },
    H = (u0, u1, v0, v1, o1) => {
      const a = j(0.015),
        b = j(0.015);
      g.hex8([m.at(u0, v0 + a, -0.05), m.at(u1, v0 + b, -0.05), m.at(u1, v1 + b * 0.4, -0.05), m.at(u0, v1 + a * 0.4, -0.05), m.at(u0, v0 + a, o1), m.at(u1, v0 + b, o1), m.at(u1, v1 + b * 0.4, o1), m.at(u0, v1 + a * 0.4, o1)], q());
    },
    V = (u, v0, v1, n = 1) => {
      const a = j(),
        b = j(),
        k = (w / 2) * r.r(0.88, 1.16) * n;
      g.hq(m, u - k + a, u + k + a, u - k * 0.92 + b, u + k * 0.92 + b, v0, v1, -0.03, o, q());
    };
  const wt = g.wt;
  g.wt = TW.balken;
  g.mk = M.wood;
  H(-0.06, L + 0.06, 0, w, o + 0.02);
  H(-0.06, L + 0.06, h - w, h, o + 0.03);
  g.hx(m, -0.06, w, 0, h, -0.05, o + 0.03, q());
  g.hx(m, L - w, L + 0.06, 0, h, -0.05, o + 0.03, q());
  let u = 0,
    bi = 0;
  bays.forEach((b, i) => {
    bi = i;
    const e = u + b.w,
      dr = door && Math.abs(door.u - (u + e) / 2) < (door.w + b.w) / 2;
    if (i) V(u, door && Math.abs(u - door.u) < door.w / 2 + 0.2 ? Math.min(h - w - 0.05, door.h + 0.15) : w, h - w);
    const a = u + w * 0.5,
      z = e - w * 0.5,
      c = (a + z) / 2,
      si = b.sill - 0.09,
      B = (p, s, x, y, k = w * 0.85) => g.beam(m, p + j(0.012), s + j(0.014), x + j(0.012), y + j(0.014), k * r.r(0.88, 1.14), -0.03, o - 0.012 + r() * 0.012, q()),
      // gebogene Strebe: f = Bauch quer zur Linie
      C = (p, s, x, y, f, k = w * 0.8) => {
        const col = q(),
          l = hyp(x - p, y - s) || 1,
          cx = (p + x) / 2 - ((y - s) / l) * f * 2,
          cy = (s + y) / 2 + ((x - p) / l) * f * 2,
          at = (t) => [(1 - t) ** 2 * p + 2 * t * (1 - t) * cx + t * t * x, (1 - t) ** 2 * s + 2 * t * (1 - t) * cy + t * t * y];
        for (let i = 0; i < 4; i++) {
          const [A, D] = [at(i / 4 - 0.015), at((i + 1) / 4 + 0.015)];
          g.beam(m, ...A, ...D, k, -0.03, o - 0.008 + (i % 2) * 0.003, col);
        }
      },
      split = (v, k = 0) => (feld(a, z, w, v), feld(a, z, v, h - w, k));
    if (dr) {
      if (door.h + 0.3 < h - w) B(a, door.h + 0.22, z, door.h + 0.22);
    } else if (b.blank) {
      const zier = orn && g.wid > 7 && b.w > 0.8 && b.w < 2 && i === rng(X.js | 0, g.wid | 0).i(bays.length * 1.6);
      if (zier) {
        const v = h * 0.42;
        split(v, 2);
        B(a, v, z, v);
      } else if (style === 2 || style === 3 || style === 7) split(h * (style === 3 ? 0.55 : 0.5));
      else if (style === 6 || style === 11) {
        feld(a, z, w, h * 0.36);
        feld(a, z, h * 0.36, h * 0.68);
        feld(a, z, h * 0.68, h - w);
      } else feld(a, z, w, h - w);
      if (zier);
      else if (style === 0) i % 2 ? B(a, h - w, z, w) : B(a, w, z, h - w);
      else if (style === 1) {
        B(a, w, z, h - w);
        B(a, h - w, z, w);
      } else if (style === 2) {
        B(a, h * 0.5, z, h * 0.5);
        B(a, w, c, h * 0.5);
        B(z, w, c, h * 0.5);
      } else if (style === 4) {
        // Wilder Mann
        V(c, w, h - w);
        B(c, h * 0.32, a, h * 0.72);
        B(c, h * 0.32, z, h * 0.72);
        B(c, h * 0.5, a, w);
        B(c, h * 0.5, z, w);
      } else if (style === 5) {
        // Fischgrat
        for (let k = 0; k < 3; k++) {
          const v = lerp(w, h - w - 0.55, k / 2);
          B(a, v, c, v + 0.5, w * 0.6);
          B(z, v, c, v + 0.5, w * 0.6);
        }
      } else if (style === 6) {
        // Riegel und kleine Kreuze
        for (const v of [0.36, 0.68]) B(a, h * v, z, h * v);
        B(a, w, z, h * 0.36, w * 0.65);
        B(a, h * 0.36, z, w, w * 0.65);
      } else if (style === 7) {
        V(c, w, h - w);
        B(a, h * 0.5, z, h * 0.5);
        B(i % 2 ? c : a, h * 0.5, i % 2 ? z : c, h - w, w * 0.7);
      } else if (style === 8) {
        // gebogene Streben an den Ständern
        C(a, h * 0.66, c, w, -0.13);
        C(z, h * 0.66, c, w, 0.13);
      } else if (style === 9) {
        // enge Ständer
        const n = Math.max(2, Math.round((z - a) / 0.36));
        for (let k = 1; k < n; k++) V(lerp(a, z, k / n), w, h - w, 0.72);
      } else if (style === 10) {
        // Riegel mit runden Bügen
        B(a, h * 0.62, z, h * 0.62);
        C(a, h * 0.5, a + (z - a) * 0.42, w, 0.1);
        C(z, h * 0.5, z - (z - a) * 0.42, w, -0.1);
      } else if (style === 11) for (const v of [0.36, 0.68]) B(a, h * v, z, h * v);
      else {
        B(a, h * 0.55, z, h * 0.55);
        B(a, h * 0.55, c, h - w);
        B(z, h * 0.55, c, h - w);
        B(a, h * 0.55, c, w);
        B(z, h * 0.55, c, w);
      }
    } else {
      feld(a, z, w, si, 1);
      B(a, si, z, si);
      if (bl === 1) {
        B(a, w, z, si, w * 0.55);
        B(a, si, z, w, w * 0.55);
      } else if (bl === 4) {
        const v = (w + si) / 2;
        for (const [p, s, x, y] of [
          [a, v, c, si],
          [c, si, z, v],
          [z, v, c, w],
          [c, w, a, v],
        ])
          B(p, s, x, y, w * 0.55);
      } else if (bl === 2) {
        B(a, w, c, si, w * 0.6);
        B(z, w, c, si, w * 0.6);
      } else if (bl === 3)
        for (let k = 1; k < 4; k++) {
          const x = lerp(a, z, k / 4);
          g.hx(m, x - 0.05, x + 0.05, w, si, -0.03, o - 0.02, q());
        }
      else if (bl === 5) {
        C(a, si, c, w, -0.09, w * 0.6);
        C(z, si, c, w, 0.09, w * 0.6);
      } else if (bl === 6) i % 2 ? B(a, si, z, w, w * 0.6) : B(a, w, z, si, w * 0.6);
      else if (bl === 7) {
        B(a, (w + si) / 2, a + (z - a) * 0.3, w, w * 0.7);
        B(z, (w + si) / 2, z - (z - a) * 0.3, w, w * 0.7);
        g.hx(m, c - 0.05, c + 0.05, w, si, -0.03, o - 0.02, q());
      }
    }
    u = e;
  });
  g.mk = mk;
  g.wt = wt;
}
// Bogenform: e > 0 macht ihn spitz, c > 0 flach
export function mkArch(w, e = 0, c = 0) {
  const a = w / 2 + e,
    r = hyp(a, c),
    rise = Math.sqrt(r * r - e * e) - c;
  return {
    w,
    rise,
    half: (v) => (v <= 0 ? w / 2 : v >= rise ? 0 : Math.max(0, Math.sqrt(Math.max(0, r * r - (v + c) ** 2)) - e)),
    ring(g, m, u, v, th, o0, o1, col, keep = null, step = 0.24) {
      const a0 = Math.atan2(c, a),
        a1 = Math.atan2(rise + c, e || 0.0001),
        n = Math.max(step > 0.3 ? 2 : 3, Math.round(((a1 - a0) * r) / step)),
        mk = g.mk;
      if (mk === M.box && th > 0.1) g.mk = M.stone;
      for (const s of [1, -1])
        for (let i = 0; i < n; i++) {
          let x = lerp(a0, a1, i / n),
            y = lerp(a0, a1, (i + 1) / n);
          const z = (x + y) / 2;
          if (keep && !keep(u + s * (Math.cos(z) * r - e), v + Math.sin(z) * r - c + 0.1)) continue;
          if (s < 0) [x, y] = [Math.PI - y, Math.PI - x];
          g.arc(m, u - s * e, v - c, r, r + th * (th > 0.1 && i % 2 ? 1.18 : 1), x, y, 1, o0, o1, col);
        }
      if (e && th > 0.1 && (!keep || keep(u, v + rise + 0.1))) g.hq(m, u - 0.09, u + 0.09, u - 0.15, u + 0.15, v + rise - 0.03, v + rise + th + 0.08, o0, o1 + 0.03, col());
      g.mk = mk;
    },
  };
}
const flower = (g, m, u, v, o, r, c) => {
  const p = m.at(u, v, o),
    n = m.at(u, v, o + 1).map((x, i) => x - p[i]);
  n[1] = 0.7;
  const l = hyp(...n);
  g.leaf(
    p,
    0.14,
    n.map((x) => x / l),
    c || r.p(FLOWERS),
    K.cloth,
  );
};
// Blumenkasten: Brett mit Rand, Polster und hängende Ranken, zwei Blütenfarben
export function flowerBox(g, m, u, v, w, r) {
  const c = vary(r, PAL.wood[r.i(3)], 0.12),
    f = [r.p(FLOWERS), r.p(FLOWERS)],
    l = r.is(0.4) ? hex(0x7d9a3a) : LEAF,
    mk = g.mk;
  g.mk = M.wood;
  g.hq(m, u - w / 2 - 0.03, u + w / 2 + 0.03, u - w / 2 - 0.08, u + w / 2 + 0.08, v - 0.3, v - 0.1, 0.09, 0.3, c, 0, 0.36);
  for (const e of [-1, 1]) g.hx(m, u + e * w * 0.36 - 0.03, u + e * w * 0.36 + 0.03, v - 0.42, v - 0.29, 0, 0.24, c);
  g.mk = mk;
  const n = Math.max(3, Math.round(w / 0.2));
  for (let i = 0; i < n; i++) {
    const a = u + ((i + 0.5) / n - 0.5) * w * 1.08;
    g.puff(m.at(a, v - 0.06 + r() * 0.05, 0.22), 0.13, 6, l, 0.17);
    if (r.is(0.55)) for (let k = 1; k < 3; k++) g.leaf(m.at(a + r.r(-0.05, 0.05), v - 0.1 - k * 0.1, 0.37), 0.15, [0, 0.4, 0.6], vary(r, l, 0.2));
    for (let k = 0; k < 3; k++) flower(g, m, a + r.r(-0.1, 0.1), v + r.r(-0.08, 0.12), 0.2 + r.r(-0.04, 0.2), r, f[r.is(0.7) ? 0 : 1]);
  }
}
// Fenster. deep > 0: die Wand ist dort offen, die Scheibe liegt so tief in der Laibung. lead: Rauten, Rechtecke oder 0 = Sprossen
export function win(g, m0, u, v, w, h, r, { kind = 'rect', cols = 2, frame, paint = null, box = false, lit = null, sh = kind === 'rect' ? 0 : 0.075, deep = 0, lead = M.raute, mull = null, sf = 7, vorhang = null, vor = 0 } = {}) {
  if (kind !== 'rect' && !lead) lead = M.raute; // Sprossen gibt es nur in eckigen Fenstern
  const // ohne offene Wand liegt die Scheibe vor den vorstehenden Steinen
    lift = deep || kind === 'slit' ? 0 : sh ? 0.095 : 0.085,
    m = lift ? { ...m0, at: (a, b, o) => m0.at(a, b, o > 0 ? o + lift : o) } : m0,
    id = lit ?? r() * 0.98,
    o = deep ? -deep : 0.03,
    oi = deep ? -deep - 0.03 : -0.02,
    f = frame,
    st = sh > 0 || kind !== 'rect',
    mk = g.mk,
    glass = (l) => {
      // Angelpunkt = Fenstermitte: danach richten sich die Rauten, und das Fenster ploppt als Ganzes auf
      g.piv = m.at(u, kind === 'round' ? v : v + h / 2, o);
      g.qk = lead;
      for (const q of l) g.quad(...q.map(([a, b]) => m.at(a, b, o)), GLASS, K.glow, null, id);
      g.qk = 0;
      g.piv = null;
    },
    rect = (a, b, c, d) => [
      [a, c],
      [b, c],
      [b, d],
      [a, d],
    ],
    W = (...a) => {
      g.mk = M.wood;
      g.hx(m, ...a);
      g.mk = mk;
    },
    col = () => stoneC(r, f, 0.5);
  // Vorhang vor der Scheibe, leuchtet nachts mit ihr
  if (vorhang)
    for (const s of [-1, 1]) {
      const [a, b] = [u + (s * w) / 2, u + s * w * 0.24].sort((x, y) => x - y),
        z = o + 0.009;
      g.quad(m.at(a, v, z), m.at(b, v, z), m.at(s > 0 ? b : b - w * 0.07, v + h, z), m.at(s > 0 ? a + w * 0.07 : a, v + h, z), vorhang, K.glow, null, id);
    }
  if (kind === 'rect') {
    const e = deep ? 0.02 : 0,
      t = 0.075,
      c = st ? PAL.timber[1] : f;
    glass([rect(u - w / 2 - e, u + w / 2 + e, v - e, v + h + e)]);
    if (st) {
      // Gewände aus Stein, darin ein schmaler Holzrahmen
      for (const s of [-1, 1]) {
        quoins(g, m, u + (s * w) / 2, s, v, v + h, f, r, { o0: oi, o1: 0.09, w: [0.15, 0.27], over: 0.02, h: 0.36 });
        W(u + (s * (w - 0.05)) / 2 - 0.035, u + (s * (w - 0.05)) / 2 + 0.035, v, v + h, oi, o + 0.06, c);
      }
      g.brick(m, u - w / 2 - 0.24, u + w / 2 + 0.24, v + h, v + h + 0.21, oi, 0.12, col());
      g.brick(m, u - w / 2 - 0.2, u + w / 2 + 0.2, v - 0.14, v, oi, 0.19, col());
      for (const y of [v + 0.03, v + h - 0.03]) W(u - w / 2, u + w / 2, y - 0.03, y + 0.03, oi, o + 0.055, c);
    } else {
      for (const s of [-1, 1]) W(u + (s * w) / 2 - (s < 0 ? t : 0.02), u + (s * w) / 2 + (s > 0 ? t : 0.02), v - 0.04, v + h + 0.04, oi, 0.1 + vor, vary(r, f, 0.1));
      W(u - w / 2 - 0.1, u + w / 2 + 0.1, v + h - 0.01, v + h + t * 1.3, oi, 0.13 + vor * 1.4, vary(r, f, 0.1));
      W(u - w / 2 - 0.12, u + w / 2 + 0.12, v - t * 1.3, v + 0.01, oi, 0.17 + vor * 1.4, vary(r, f, 0.1));
    }
    for (let i = 1; i < cols; i++) {
      const x = u - w / 2 + (w * i) / cols,
        q = cols > 2 ? 0.04 : 0.028;
      W(x - q, x + q, v, v + h, o - 0.01, o + 0.05, c);
    }
    if (!lead) {
      const n = h > 1 ? 3 : 2;
      for (let i = 1; i < n; i++) W(u - w / 2, u + w / 2, v + (h * i) / n - 0.018, v + (h * i) / n + 0.018, o - 0.01, o + 0.03, c);
    }
  } else if (kind === 'arch' || kind === 'gothic') {
    const A = mkArch(w, kind === 'gothic' ? w * 0.42 : 0),
      s = v + h - A.rise;
    if (deep) glass([rect(u - w / 2 - 0.02, u + w / 2 + 0.02, v - 0.02, v + h + 0.02)]);
    else {
      const l = [rect(u - w / 2, u + w / 2, v, s)];
      for (let i = 0; i < 5; i++) {
        const [y0, y1] = [(A.rise * i) / 5, (A.rise * (i + 1)) / 5],
          [a, b] = [A.half(y0), A.half(y1)];
        l.push([
          [u - a, s + y0],
          [u + a, s + y0],
          [u + b, s + y1],
          [u - b, s + y1],
        ]);
      }
      glass(l);
    }
    A.ring(g, m, u, s, 0.18, oi, 0.12, col);
    for (const k of [-1, 1]) quoins(g, m, u + (k * w) / 2, k, v, s, f, r, { o0: oi, o1: 0.1, w: [0.16, 0.27], over: 0, h: 0.34 });
    g.brick(m, u - w / 2 - 0.22, u + w / 2 + 0.22, v - 0.14, v, oi, 0.2, col());
    const n = mull ?? (w > 0.72 ? 1 : 0);
    g.mk = M.stone;
    if (n) {
      // Maßwerk: Pfosten, zwei kleine Bögen, ein Rund darüber
      const B = mkArch(w / 2 - 0.04, kind === 'gothic' ? w * 0.2 : 0);
      g.hx(m, u - 0.035, u + 0.035, v, s + B.rise * 0.75, o - 0.01, o + 0.08, f);
      for (const k of [-1, 1]) B.ring(g, m, u + (k * w) / 4, s - 0.02, 0.05, o - 0.01, o + 0.07, f, null, 0.34);
      if (A.rise > 0.5) g.arc(m, u, s + A.rise * 0.62, w * 0.1, w * 0.1 + 0.05, 0, TAU, 7, o - 0.01, o + 0.07, f);
    } else if (kind === 'arch' && w > 0.55) g.hx(m, u - 0.025, u + 0.025, v, v + h, o - 0.01, o + 0.04, IRON);
    g.mk = mk;
  } else if (kind === 'round') {
    const N = 12,
      R = w / 2,
      q = (x) => [u + Math.cos(x) * R, v + Math.sin(x) * R],
      l = [];
    for (let i = 0; i < N; i++) l.push([[u, v], q((i / N) * TAU), q(((i + 0.5) / N) * TAU), q(((i + 1) / N) * TAU)]);
    glass(l);
    g.mk = M.stone;
    g.arc(m, u, v, R, R + 0.17, 0, TAU, 10, -0.02, 0.12, col);
    const spoke = (a, r0, t) => g.beam(m, u + Math.cos(a) * r0, v + Math.sin(a) * r0, u + Math.cos(a) * R, v + Math.sin(a) * R, t, 0.02, 0.08, f);
    if (w > 0.75) {
      // Rosette
      const k = w > 1.05 ? 6 : 4;
      g.arc(m, u, v, R * 0.24, R * 0.24 + 0.05, 0, TAU, 8, 0.02, 0.09, f);
      for (let i = 0; i < k; i++) spoke((i / k) * TAU + 0.26, R * 0.28, 0.055);
    } else for (let i = 0; i < 2; i++) spoke(i * 1.571, -R, 0.045);
    g.mk = mk;
  } else {
    g.quad(m.at(u - 0.09, v, 0.095), m.at(u + 0.09, v, 0.095), m.at(u + 0.09, v + h, 0.095), m.at(u - 0.09, v + h, 0.095), DARK, K.glow, null, id);
    for (const s of [-1, 1]) quoins(g, m, u + s * 0.09, s, v - 0.05, v + h + 0.05, f, r, { o0: -0.02, o1: 0.13, w: [0.14, 0.23], over: 0, h: 0.32 });
    g.brick(m, u - 0.3, u + 0.3, v + h, v + h + 0.18, -0.02, 0.15, col());
    g.brick(m, u - 0.26, u + 0.26, v - 0.16, v - 0.01, -0.02, 0.16, col());
  }
  if (paint && (kind === 'rect' || !st)) {
    g.mk = M.wood;
    // Beide Läden teilen eine Zufallszahl: daraus lesen Bauplan und Shader, wie weit sie tags offen stehen und wann sie schließen
    const rd = fr1(id * 13.7),
      a = 0.06 + 0.44 * fr1(rd * 3.7) ** 3,
      C = Math.cos(a),
      S = Math.sin(a);
    for (const s of [-1, 1]) {
      const x0 = u + s * (w / 2 + (st ? 0.03 : 0.07)),
        zo = st ? 0.13 : 0.03 + vor,
        l = w * 0.5,
        reg = s < 0 ? REG.links : REG.rechts,
        q = { at: (x, y, z) => m.at(x0 + s * (x * C - z * S), y, zo + x * S + z * C) },
        c = vary(r, paint, 0.1),
        K8 = (x, X, y, Y, z, Z, c) => g.hex8([q.at(x, y, z), q.at(X, y, z), q.at(X, Y, z), q.at(x, Y, z), q.at(x, y, Z), q.at(X, y, Z), q.at(X, Y, Z), q.at(x, Y, Z)], c, 0, 0, rd * 0.98);
      g.piv = m.at(x0, v + h / 2, zo);
      g.mk = M.wood + reg;
      g.wt = TW.laden;
      if (sf < 7) {
        // ein Blatt, das Muster malt der Shader, innen und außen
        K8(0.004, l - 0.004, v - 0.03, v + h + 0.02, 0, 0.045, c);
        g.qk = M.laden + sf + reg;
        for (const [z, e] of [[0.05, s], [-0.005, -s]]) {
          const [p, n] = e > 0 ? [0.012, l - 0.012] : [l - 0.012, 0.012];
          g.quad(q.at(p, v - 0.02, z), q.at(n, v - 0.02, z), q.at(n, v + h + 0.01, z), q.at(p, v + h + 0.01, z), c, 0, null, rd * 0.98);
        }
        g.qk = 0;
      } else {
        for (let i = 0; i < 2; i++) K8((i * l) / 2 + 0.004, ((i + 1) * l) / 2 - 0.004, v - 0.02 - r() * 0.015, v + h + 0.02, 0, 0.045, vary(r, c, 0.12));
        for (const y of [0.2, 0.8]) K8(0.01, l - 0.03, v + h * y - 0.04, v + h * y + 0.04, 0.04, 0.07, c.map((k) => k * 0.68));
      }
      g.piv = null;
      g.wt = 0;
    }
    g.mk = mk;
  }
  if (box) flowerBox(g, m, u, v - (st ? 0.04 : 0), w, r);
}
// Eisenband mit Spitze
const strap = (g, m, a, b, v, o) => {
  g.hx(m, Math.min(a, b), Math.max(a, b), v - 0.03, v + 0.03, o - 0.02, o + 0.018, IRON);
  g.arc(m, b, v, 0, 0.065, 0, TAU, 4, o - 0.02, o + 0.018, IRON);
};
export function door(g, m0, u, r, { w = 1.05, h = 2.05, paint = PAL.wood[1], frame = PAL.timber[0], arch = true, stoneC: sc = PAL.stone[0], porch = 0, roofC, v = 0, step = true, deep = 0, goth = 0, leaf = 0, year = 0 } = {}) {
  const m = deep ? m0 : { ...m0, at: (a, b, o) => m0.at(a, b, o > 0 ? o + 0.075 : o) },
    mk = g.mk,
    n = w > 1.3 ? 6 : 4,
    A = mkArch(w, goth * w),
    s = arch ? v + h - A.rise : v + h,
    o = deep ? -deep : 0,
    oi = deep ? -deep - 0.04 : -0.02,
    top = (x) => (arch ? s + A.rise * Math.sqrt(Math.max(0.02, 1 - ((x - u) / (w / 2)) ** 2)) : v + h);
  if (deep) {
    g.mk = 0;
    g.hx(m, u - w / 2 - 0.05, u + w / 2 + 0.05, v - 0.1, v + h + 0.03, o - 0.06, o - 0.01, DARK);
  }
  g.mk = M.wood;
  g.wt = TW.tuer;
  for (let i = 0; i < n; i++) {
    const p = u - w / 2 + (w * i) / n + 0.006,
      q = p + w / n - 0.012,
      z = o + 0.035 + r() * 0.015;
    g.hex8([m.at(p, v, o - 0.02), m.at(q, v, o - 0.02), m.at(q, top(q), o - 0.02), m.at(p, top(p), o - 0.02), m.at(p, v, z), m.at(q, v, z), m.at(q, top(q), z), m.at(p, top(p), z)], vary(r, paint, 0.14), 0, 1);
  }
  g.wt = 0;
  if (arch) {
    g.mk = M.stone;
    A.ring(g, m, u, s, 0.25, oi, 0.13, () => stoneC(r, sc, 0.6));
    g.mk = M.wood;
    for (const k of [-1, 1]) quoins(g, m, u + (k * w) / 2, k, v, s, sc, r, { o0: oi, o1: 0.12, w: [0.21, 0.35], over: 0, h: 0.36 });
  } else {
    for (const k of [-1, 1]) g.hx(m, u + k * (w / 2 + 0.06) - 0.08, u + k * (w / 2 + 0.06) + 0.08, v, v + h + 0.05, oi, 0.13, vary(r, frame, 0.1));
    g.hx(m, u - w / 2 - 0.25, u + w / 2 + 0.25, v + h, v + h + 0.2, oi, 0.15, vary(r, frame, 0.1));
    if (year) [...String(year)].forEach((z, i) => g.bild(m, u - 0.31 + i * 0.17, u - 0.2 + i * 0.17, v + h + 0.035, v + h + 0.165, 0.155, M.ziffer + +z, frame));
  }
  // Füllung mit Muster statt nackter Bretter
  g.wt = TW.tuer;
  if (leaf && w < 1.3) for (const [y0, y1] of [[0.1, 0.52], [0.66, (s - v) / h - 0.04]]) if (y1 - y0 > 0.1) g.bild(m, u - w / 2 + 0.07, u + w / 2 - 0.07, v + h * y0, v + h * y1, o + 0.056, leaf, vary(r, paint, 0.1));
  g.wt = 0;
  g.mk = mk;
  const z = o + 0.05,
    ring = (x) => g.arc(m, x, v + h * 0.44, 0.04, 0.07, 0, TAU, 6, z, z + 0.035, IRON);
  if (w > 1.3) {
    // zweiflügelig
    for (const y of [0.35, h * 0.58]) for (const k of [-1, 1]) strap(g, m, u + k * (w / 2 - 0.03), u + k * w * 0.13, v + y, z);
    g.hx(
      m,
      u - 0.035,
      u + 0.035,
      v,
      v + h - 0.05,
      z - 0.02,
      z + 0.03,
      paint.map((x) => x * 0.6),
    );
    for (const k of [-1, 1]) ring(u + k * 0.13);
  } else {
    for (const y of [0.32, h * 0.6]) strap(g, m, u - w / 2 + 0.03, u + w * 0.24, v + y, z);
    ring(u + w * 0.33);
  }
  if (step)
    for (let i = 0; i < 2; i++) {
      const a = u - w / 2 - 0.28 + i * 0.13,
        b = u + w / 2 + 0.28 - i * 0.13,
        x = lerp(a, b, r.r(0.35, 0.65)),
        y = v - (1 - i) * 0.17;
      for (const [p, q] of [
        [a, x],
        [x, b],
      ])
        g.brick(m, p + 0.006, q - 0.006, v - 0.5, y - r() * 0.015, deep ? o - 0.02 : -0.05, 0.78 - i * 0.34 + r() * 0.03, stoneC(r, sc, 0.5));
    }
  if (porch === 2) {
    // Brett auf geschwungenen Bügen
    const y = v + h + 0.42;
    g.mk = M.wood;
    for (const k of [-1, 1]) for (const [a, b, c] of [[-0.42, -0.2, 0.14], [-0.2, -0.08, 0.34], [-0.08, 0, 0.58]]) g.hx(m, u + k * (w / 2 + 0.16) - 0.05, u + k * (w / 2 + 0.16) + 0.05, y + a, y + b, 0, c, frame);
    g.hq(m, u - w / 2 - 0.36, u + w / 2 + 0.36, u - w / 2 - 0.3, u + w / 2 + 0.3, y, y + 0.09, 0, 0.72, vary(r, frame, 0.1));
    g.hq(m, u - w / 2 - 0.3, u + w / 2 + 0.3, u - w / 2 - 0.24, u + w / 2 + 0.24, y + 0.09, y + 0.15, 0, 0.62, roofC || PAL.schindel[0]);
    g.mk = mk;
  } else if (porch === 3) {
    // kleiner Giebel
    const a = m.at(u, v + h + 0.32, 0.4),
      b = m.at(u, v + h + 0.32, 1.4),
      f = new Frame(a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2]) - Math.PI / 2),
      pt = g.part;
    for (const k of [-1, 1]) g.tube(m.at(u + k * (w / 2 + 0.12), v + h - 0.35, 0.1), m.at(u + k * (w / 2 + 0.12), v + h + 0.3, 0.72), 0.05, frame, 4);
    gableRoof(g, f, { L: 0.8, D: w / 2 + 0.16, y: 0, p: 0.95, ov: 0.12, ox: 0.06, kind: 'schindel', col: roofC || PAL.schindel[0], mat: 'putz', pc: frame, tc: frame, seed: 3, winr: 0, ends: [1, 0] });
    g.part = pt;
  } else if (porch) {
    const y = v + h + 0.45;
    for (const k of [-1, 1]) {
      g.beam(m, u + k * (w / 2 + 0.3), y - 0.6, u + k * (w / 2 + 0.3), y + 0.02, 0.1, 0.0, 0.12, frame);
      g.tube(m.at(u + k * (w / 2 + 0.3), y - 0.55, 0.1), m.at(u + k * (w / 2 + 0.3), y - 0.02, 0.85), 0.05, frame, 4);
    }
    const q = { at: (U, V, O) => m.at(U, y + 0.62 - V * 0.55 + O * 0.8, V * 0.83 + O * 0.5) };
    tiles(g, { at: (U, V, O) => q.at(U, 1.15 - V, O) }, 1.15, () => [u - w / 2 - 0.5, u + w / 2 + 0.5], 'schindel', roofC || PAL.schindel[0], r);
  }
}
export function lantern(g, m, u, v, r) {
  const a = m.at(u, v + 0.35, 0),
    b = m.at(u, v + 0.35, 0.42),
    c = m.at(u, v + 0.02, 0.42);
  g.tube(a, b, 0.022, IRON, 4);
  const f = new Frame(c[0], c[1], c[2]);
  g.box(f, 0, 0, 0, 0.17, 0.24, 0.17, hex(0xffc868), K.glow);
  g.cyl(f, 0, 0.24, 0, 0.15, 0.01, 0.12, 4, IRON, 0, false);
  g.box(f, 0, -0.03, 0, 0.2, 0.04, 0.2, IRON);
  g.out.lamps.push([c[0], c[2], 3.6, c[1]]);
}
// Dachfarbe: läuft über die Fläche langsam in einen zweiten Ton, von der Traufe her wächst Moos
const MOSS = [hex(0x616b3c), hex(0x71774a), hex(0x566345)],
  ALT = {
    ziegel: [hex(0x8a5a48), hex(0xb08058), hex(0x7a4550), hex(0x86805a)],
    schiefer: [hex(0x58857f), hex(0x66727f), hex(0x748263), hex(0x4f6478)],
    stroh: [hex(0x998b66), hex(0xb79c66), hex(0x87835f), hex(0xa07c50)],
    schindel: [hex(0x8a8478), hex(0x6f7350), hex(0x94714e), hex(0x6a5a5c)],
  };
export function roofTone(g, kind, c) {
  const q = rng(g.sd | 0, (c[0] * 4096) | 0, (c[1] * 4096) | 0, 91),
    c2 = mixc(c, q.p(ALT[kind]), q.r(0.45, 0.8)),
    ms = q.p(MOSS),
    m0 = kind === 'stroh' ? q.r(0, 0.55) : q.p([0.12, 0.3, 0.6, 0.95]),
    ph = q() * 50,
    x = q.r(0.22, 0.4);
  return (r, u, v, t, a) => {
    const n = noise(u * x + ph, v * 0.5 + ph * 0.7),
      k = vary(r, mixc(c, c2, smooth(0.3, 0.75, n)), a),
      // Moos sitzt in Flecken: dicht an der Traufe, vereinzelt bis zum First
      w = m0 * (Math.max(0, 1 - t * 1.2) ** 1.2 * smooth(0.34, 0.62, noise(u * 0.55 + ph, v * 0.8)) + 0.5 * smooth(0.7, 0.84, n));
    return w > 0.02 ? mixc(k, vary(r, ms, 0.12), w * 0.85) : k;
  };
}
// Ziegelform je Haus (rs) und Muster im Dach (rp): 1 Streifen, 2 Rauten, 3 Zickzack, 4 geflickte Stelle
const DACH = { ziegel: [0, M.biber, M.pfanne, M.biber, 0], schiefer: [0, M.biber, M.spitz, 0, M.spitz], schindel: [0, M.biber, 0, 0, 0] };
function dachMuster({ rs, rp, sd }, kind, n) {
  if (!rp || kind === 'stroh' || n < 7 || (kind === 'schindel' && rp < 4)) return null;
  const q = rng(sd, 95),
    t = kind === 'ziegel' ? q.p([[0.62, 0.55, 0.6], [1.3, 1.24, 1.05], [0.72, 0.8, 0.9]]) : q.p([[0.66, 0.68, 0.74], [1.28, 1.22, 1.12], [1.18, 0.98, 0.9]]),
    put = (k) => k.forEach((x, i) => (k[i] = x * t[i])),
    P = q.r(1.9, 2.7),
    a = 2 + q.i(3),
    u0 = q.r(1, 4),
    v0 = q.r(0.12, 0.5) * n;
  if (rp === 1) return (k, u, v, i) => i % 7 > a && i % 7 < a + 3 && i < n - 1 && put(k);
  if (rp === 2) return (k, u, v) => Math.abs((((u / P) % 1) + 1) % 1 - 0.5) + Math.abs((((v / P) % 1) + 1) % 1 - 0.5) < 0.24 && put(k);
  if (rp === 3) return (k, u, v, i) => Math.abs(v - 1.5 - Math.abs((((u / 1.7) % 1) + 1) % 1 - 0.5) * 1.5) < 0.24 && put(k);
  return (k, u, v, i) => Math.abs(u - u0 + 0.13 * (i % 3)) < 0.75 && Math.abs(i - v0) < 2.4 && put(k);
}
// Ziegelreihen auf einer geneigten Fläche
export function tiles(g, m, S, lim, kind, c, r, round = false) {
  const T = { ziegel: [0.4, 0.33, 0.05], schiefer: [0.41, 0.36, 0.032], stroh: [0.62, 0.34, 0.012], schindel: [0.46, 0.31, 0.045] }[kind],
    gr = g.gross || 1, // gröbere Ziegel für kleine, eng stehende Häuser
    n = Math.max(1, Math.round(S / (T[0] * gr))),
    h = S / n,
    th = T[2],
    deck = kind === 'stroh' ? c.map((x) => x * 0.75) : [c[0] * 0.5, c[1] * 0.46, c[2] * 0.44],
    st = kind === 'stroh',
    tone = roofTone(g, kind, c),
    mk = g.mk,
    fm = g.fm,
    form = (fm && DACH[kind]?.[fm.rs]) || M.tile,
    muster = fm && dachMuster(fm, kind, n, m),
    zu = rng(g.sd | 0, (S * 4096) | 0, 61), // eigener Zufall für alles Schiefe
    dz = Array.from({ length: n + 1 }, () => zu.r(-0.17, 0.17)),
    dv = (i) => (i <= 0 || i >= n ? i * h : (i + dz[i]) * h),
    weit = !round && S > 1.7 && n > 4,
    // geflickte Stellen: andere Ziegel, aus einem fremden Dach oder frisch gebrannt
    fl = weit && !st && zu.is(0.55) ? Array.from({ length: 1 + zu.i(2) }, () => [zu(), zu.r(0.12, 0.85) * n, zu.r(0.5, 1.15), zu.r(1.1, 2.6), mixc(c, zu.p(FLICK[kind]), zu.r(0.5, 0.85))]) : [];
  const wt = g.wt,
    ru = round ? TW.RUND : 0;
  let frei = 0,
    nn = null; // Richtung nach außen, auf einer Dachfläche überall gleich
  const hoch = (p, o) => [p[0] + nn[0] * o, p[1] + nn[1] * o, p[2] + nn[2] * o];
  for (let i = 0; i < n; i++) {
    const v0 = dv(i),
      v1 = dv(i + 1),
      [a0, b0] = lim(v0),
      [a1, b1] = lim(v1 - 0.001),
      L = b0 - a0,
      z = round ? 14 : Math.max(1, Math.ceil(L / (g.krumm ? 1.8 : 4)));
    g.mk = 0;
    g.wt = TW.dach | ru;
    // Unterlage: über dem Knick reicht ein Streifen für zwei Reihen, wenn die Ränder gerade weiterlaufen
    if (i >= frei) {
      let [vo, ao, bo] = [v1, a1, b1];
      frei = i + 1;
      if (!round && i + 1 < n && v0 > S * 0.42) {
        const w = dv(i + 2),
          [a2, b2] = lim(w - 0.001),
          k = (v1 - v0) / (w - v0);
        if (Math.abs(lerp(a0, a2, k) - a1) + Math.abs(lerp(b0, b2, k) - b1) < 0.02) {
          [vo, ao, bo] = [w, a2, b2];
          frei = i + 2;
        }
      }
      for (let k = 0; k < z; k++) g.hq(m, lerp(a0, b0, k / z), lerp(a0, b0, (k + 1) / z), lerp(ao, bo, k / z), lerp(ao, bo, (k + 1) / z), v0, vo, st ? -0.2 : -0.13, st ? -0.06 : -0.03, deck);
    }
    g.mk = st ? M.wood : form;
    g.wt = TW.ziegel | ru;
    const cnt = Math.max(round ? 5 : 1, Math.round(L / (T[1] * gr))),
      off = i % 2 ? 0.5 : 0,
      row = 1 + (r() - 0.5) * 0.07,
      nah = g.nah && !round;
    let p0 = 0;
    for (let j = -(off ? 1 : 0); j < cnt; j++) {
      const p = p0,
        e = j + 1 + off,
        q = clamp((e < cnt && !round ? e + r.r(-0.08, 0.08) * (st ? 2 : 1.9) : e) / cnt);
      p0 = q;
      if (q - p < 0.02 / Math.max(L, 1)) continue;
      const k = tone(r, lerp(a0, b0, (p + q) / 2), v0, v0 / S, st ? 0.055 : 0.13),
        dk = !st && r.is(0.07) ? 0.74 : row,
        los = weit && !st ? zu() : 0.5, // verrutscht, angehoben, schief
        j0 = v0 - h * 0.18 - (st ? r() * 0.2 : r() * 0.035) - (i ? 0 : zu() ** 2 * (st ? 0.05 : 0.11)) - (los < 0.035 ? 0.05 + los * 2 : 0),
        tl = st ? 0 : r.r(-0.014, 0.014) * (los > 0.9 ? 3.2 : 1),
        l = th * (1 + r() * 0.7) + (st ? 0.022 : 0.035) + (los > 0.035 && los < 0.085 ? 0.045 : 0),
        gp = st ? -0.012 : 0.007,
        [x0, x1, y0, y1] = [lerp(a0, b0, p) + gp, lerp(a0, b0, q) - gp, lerp(a1, b1, p) + gp, lerp(a1, b1, q) - gp];
      for (let e = 0; e < 3; e++) k[e] *= dk;
      muster?.(k, lerp(a0, b0, (p + q) / 2), v0, i);
      const um = lerp(a0, b0, (p + q) / 2);
      for (const [fu, fv, fw, fh, fc] of fl)
        if (Math.abs(um - lerp(a0, b0, fu)) < fw * (0.75 + 0.5 * zu()) && Math.abs(i - fv) < fh) {
          const w = vary(zu, fc, 0.14);
          for (let j = 0; j < 3; j++) k[j] = w[j];
        }
      if (nah) {
        const w = g.nah(m.at(um, (v0 + v1) / 2, 0));
        if (w) for (let j = 0; j < 3; j++) k[j] = w[j];
      }
      const A = m.at(x0, j0 + tl, -0.01),
        B = m.at(x1, j0 - tl, -0.01),
        C = m.at(y1, v1, -0.01),
        D = m.at(y0, v1, -0.01);
      if (round) g.hex8([A, B, C, D, m.at(x0, j0 + tl, l), m.at(x1, j0 - tl, l), m.at(y1, v1, 0.02), m.at(y0, v1, 0.02)], k, 0, 1);
      else {
        if (!nn) {
          const o = m.at(x0, j0 + tl, 0.99);
          nn = [o[0] - A[0], o[1] - A[1], o[2] - A[2]];
        }
        g.hex8([A, B, C, D, hoch(A, l + 0.01), hoch(B, l + 0.01), hoch(C, 0.03), hoch(D, 0.03)], k, 0, 1);
      }
    }
  }
  g.wt = wt;
  g.mk = mk;
}
const RIDGE = hex(0xb09a7c),
  GRAT = hex(0x6a5a4c),
  FLICK = {
    ziegel: [hex(0xc98a5c), hex(0x8f4a3a), hex(0x9a7a5a), hex(0xb8604a)],
    schiefer: [hex(0x8a8f94), hex(0x4a5560), hex(0x8a7a64), hex(0x6f8a88)],
    schindel: [hex(0xb8925c), hex(0x8f8a80), hex(0x6a5038), hex(0xa88a62)],
  };
export function gableRoof(
  g,
  f,
  {
    L,
    D,
    y,
    p = 1.1,
    ov = 0.45,
    ox = 0.4,
    kind = 'ziegel',
    col,
    hip = 0,
    sag = 0,
    up = 0, // Dach etwas höher als die Mauerkrone
    mat = 'putz',
    pc,
    tc,
    seed = 1,
    winr = 1,
    style = 0,
    sides = [1, 1],
    ends = [1, 1],
    gw = true,
    add = [0, 0], // Verlängerung am Giebel (geschlossene Zeile)
    ext = [0, 0], // Dach läuft weiter in den Nachbarn hinein
    gable = 0, // 0 glatt, 1 Treppengiebel, 2 Freigespärre, 3 gekreuzte Windbretter, 4 Kranbalken, 5 verzierte Windbretter, 6 geschweift
    clear = null,
    kante = null, // Wo Ziegel am Nachbarn enden, siehe join.js
    X: LK = null, // Aussehen des Hauses, siehe look() in join.js
    F: FO = null, // Form aus dach.js, sonst sanft gewellt nach seed
    wob = 0.09,
  },
) {
  const r = rng(seed, 31),
    W = D + ov,
    H = p * W,
    S = hyp(W, H),
    fl = kind === 'stroh' ? 0.0 : 0.045 * H,
    ye = y + up - p * ov + 0.05 + fl * Math.sin((Math.PI * ov) / W),
    X = L / 2 + ox,
    sg = hyp(1, p),
    hp = Array.isArray(hip) ? hip : [hip, hip],
    pt0 = g.part,
    pt = (k) => (g.part = pt0 === 'roof' ? k : pt0),
    mk0 = g.mk;
  const prof = (t) => H * t - fl * Math.sin(Math.PI * t),
    Fm = FO || dachform({ W, H, X, ov, sag, wob, seed }),
    zm = Fm.dz,
    E = hp.map((h) => (h === 1 ? W * 0.85 : W * 0.42)),
    th = hp.map((h) => (h === 1 ? 0 : h ? 0.58 : 2));
  const cut = (t, i) => (hp[i] && t > th[i] ? (E[i] * (t - th[i])) / (1 - th[i]) : 0),
    slope = (s, xa) => ({
      at: (u, v, o) => {
        const t = v / S;
        let x = xa + u * s;
        if (kante) x = kante(x, s * W * (1 - t) + zm * t, ye + prof(t));
        return f.p(x, ye + prof(t) + Fm.dy(x, t, s) + o / sg, s * (W * (1 - t) + (o * p) / sg) + zm * t);
      },
    });
  const kr0 = g.krumm;
  g.krumm = 1;
  [1, -1].forEach((s, i) => {
    if (!sides[i]) return;
    const a = s > 0 ? 1 : 0;
    tiles(g, slope(s, -X * s), S, (v) => [cut(v / S, a), 2 * X - cut(v / S, 1 - a)], kind, col, r);
  });
  const edge = kind === 'stroh' ? mixc(col, tc, 0.35) : tc,
    step = (gable === 1 || gable === 6) && kind !== 'stroh',
    clad = LK && !step && mat !== 'stein' && mat !== 'holz' ? LK.clad : 0;
  for (const e of [0, 1]) {
    const s = e ? -1 : 1,
      m = add[e] || ext[e],
      q = rng(seed, 33, e),
      xe = X + add[e];
    if (m) {
      // Verlängerung mit eigener Reihe, das vorhandene Dach bleibt, wie es ist
      const seg = (x0, x1, k) => {
        if (x1 - x0 < 0.03) return;
        pt(k);
        for (const z of [1, -1]) if (sides[z > 0 ? 0 : 1]) tiles(g, slope(z, s * z > 0 ? s * x0 : s * x1), S, () => [0, x1 - x0], kind, col, q);
        ridge(s * x0, s * x1, q);
        pt('roof');
      };
      seg(X, xe, 'roof');
      if (ext[e]) seg(xe, L / 2 + add[e] + ext[e], 'xtd' + e);
    }
    if (hp[e] === 1 || !ends[e]) continue;
    pt('end' + e);
    const N = 5,
      tm = Math.min(1, th[e]);
    if (!step || hp[e])
      for (const z of [1, -1]) {
        if (!sides[z > 0 ? 0 : 1]) continue;
        const V = slope(z, 0);
        g.mk = M.wood;
        if (kind === 'stroh') {
          rolle((v, a, b) => V.at(s * z * (xe - 0.12 + a), v, b), S * tm);
          g.mk = mk0;
          continue;
        }
        for (let k = 0; k < N; k++)
          g.hx(
            V,
            s * z * xe - 0.06,
            s * z * xe + 0.06,
            (S * tm * k) / N,
            (S * tm * (k + 1)) / N,
            -0.24,
            0.1,
            vary(r, edge, 0.1),
          );
        if (gable === 3 && !hp[e]) g.hx(V, s * z * xe - 0.05, s * z * xe + 0.05, S - 0.1, S + 0.55, -0.16, 0.08, vary(q, edge, 0.1));
        if (gable === 5 && !hp[e]) {
          // geschnitztes Windbrett: Muster außen, unten ein Zapfen
          const F = { at: (u, v, o) => V.at(s * z * (xe + 0.06 + o), z * s > 0 ? S * tm - u : u, v) };
          for (let k = 0; k < 3; k++) g.bild({ at: (u, v, o) => F.at(u, v, o) }, (S * tm * k) / 3, (S * tm * (k + 1)) / 3, -0.23, 0.09, 0.012, M.fries + (LK?.band && LK.band !== 4 ? LK.band - 1 : 0), edge);
          g.hx(V, s * z * xe - 0.07, s * z * xe + 0.07, -0.1, 0.12, -0.42, -0.2, edge);
        }
        g.mk = mk0;
      }
    if (gable === 5 && !hp[e]) {
      const x = s * (xe - 0.02);
      const yr = ye + H + Fm.dy(x, 1, 0);
      g.box(f, x, yr - 0.5, zm, 0.12, 1.15, 0.13, edge);
      g.sphere(f.p(x, yr + 0.72, zm), 0.1, 0.13, 0.1, edge, 0, 6, 4);
    }
    if (gable === 2 && !hp[e] && D > 1.6) {
      // Freigespärre vor dem Giebel
      const x = s * (xe - 0.08),
        v = H * 0.62,
        w = W * 0.33 - 0.2;
      g.box(f, x, ye + v - 0.08, 0, 0.13, 0.15, 2 * w, tc);
      g.box(f, x, ye + v - 0.5, 0, 0.13, H - v + 0.35, 0.13, tc);
      for (const z of [-1, 1]) g.tube(f.p(x, ye + v, z * w * 0.1), f.p(x, ye + H * 0.86, z * W * 0.13), 0.05, tc, 4);
    }
    pt('roof');
  }
  for (const e of [0, 1])
    if (hp[e]) {
      const s = e ? -1 : 1,
        m = {
          at: (u, v, o) => {
            const t = v / S,
              q = (t - th[e]) / (1 - th[e]),
              n = hyp(H * (1 - th[e]), E[e]);
            return f.p(
              s * (X - E[e] * q + (o * H * (1 - th[e])) / n),
              ye + prof(t) + Fm.dy(s * (X - E[e] * q), t, clamp(((u - W) * -s) / (W * (1 - t) || 1), -1, 1)) + (o * E[e]) / n,
              (u - W) * s * -1 + zm * t,
            );
          },
        },
        k0 = th[e] * S;
      tiles(
        g,
        { at: (u, v, o) => m.at(u, v + k0, o) },
        S - k0,
        (v) => [(W * (v + k0)) / S, 2 * W - (W * (v + k0)) / S],
        kind,
        col,
        r,
      );
      // Grate mit eigenen Ziegeln, die Reihe setzt sich im First fort
      const q3 = rng(seed, 38, e);
      for (const z of [1, -1]) {
        const p = (t) => {
            const x = s * (X - (E[e] * (t - th[e])) / (1 - th[e]));
            return [x, ye + prof(t) + Fm.dy(x, t, z), z * W * (1 - t) + zm * t];
          },
          N = Math.max(3, Math.round((hyp(H, W, E[e]) * (1 - th[e])) / 0.44));
        for (let i = 0; i < N; i++) kamm(p(lerp(th[e] - 0.02, 1, i / N)), p(lerp(th[e], 1, (i + 1) / N)), q3, i, 0.96);
      }
    }
  // Strohkante: dickes, rundes Ende statt eines Bretts. at(Länge, nach außen, über der Fläche)
  function rolle(at, len) {
    const q = rng(seed, 37, (len * 512) | 0),
      N = Math.max(2, Math.round(len / 0.55)),
      R = [[-0.12, 0.09], [0.08, 0.07], [0.2, -0.05], [0.19, -0.2], [0.05, -0.33], [-0.2, -0.38]];
    g.wt = TW.kante;
    for (let i = 0; i < N; i++) {
      const [a, b] = [(len * i) / N, (len * (i + 1)) / N],
        c = vary(q, mixc(col, edge, 0.25), 0.05),
        cen = at((a + b) / 2, -0.12, -0.08);
      for (let j = 0; j < 5; j++) g.quad(at(a, ...R[j]), at(b, ...R[j]), at(b, ...R[j + 1]), at(a, ...R[j + 1]), c.map((x) => x * (1 - j * 0.09)), 0, cen, q() * 0.98);
    }
    g.wt = 0;
  }
  if (kind === 'stroh')
    for (const s of [1, -1])
      if (sides[s > 0 ? 0 : 1]) rolle((v, a, b) => slope(s, 0).at(v - X, -a, b), 2 * X);
  // First
  // Ein Reiter auf First oder Grat, quer zur Strecke von a nach b
  function kamm(a, b, r, i, k = 1) {
    const st = kind === 'stroh',
      l = hyp(b[0] - a[0], b[2] - a[2]) || 1,
      [nx, nz] = [-(b[2] - a[2]) / l, (b[0] - a[0]) / l],
      c = vary(r, st ? mixc(col, [0.2, 0.13, 0.07], 0.22) : mixc(col, k < 1 ? GRAT : RIDGE, 0.2), 0.18),
      mk = g.mk,
      w = (st ? 0.36 + (i % 2) * 0.05 : 0.18 + (i % 2) * 0.012) * k,
      d = (st ? 0.15 : 0.1 + (i % 2) * 0.016) * (k < 1 ? 0.75 : 1),
      dr = w * (st ? 0.62 : 0.7) * k,
      sch = st ? 0 : r.r(-0.03, 0.03),
      e = 0.03 / l,
      at = (p, o, y) => f.p(p[0] + nx * o, p[1] + y, p[2] + nz * o),
      B = [lerp(a[0], b[0], 1 + e), lerp(a[1], b[1], 1 + e), lerp(a[2], b[2], 1 + e)];
    g.mk = st ? M.wood : M.tile;
    g.wt = TW.first;
    g.hex8([at(a, -w + sch, -dr), at(B, -w - sch, -dr), at(B, w - sch, -dr), at(a, w + sch, -dr), at(a, -w * 0.4 + sch, d), at(B, -w * 0.4 - sch, d * 1.2), at(B, w * 0.4 - sch, d * 1.2), at(a, w * 0.4 + sch, d)], c);
    g.wt = 0;
    g.mk = mk;
  }
  function ridge(x0, x1, r) {
    if (x0 > x1) [x0, x1] = [x1, x0];
    const N = Math.max(x1 - x0 > 1 ? 3 : 1, Math.round((x1 - x0) / 0.42));
    for (let i = 0; i < N; i++) {
      let a = lerp(x0, x1, i / N),
        b = lerp(x0, x1, (i + 1) / N);
      if (kante) {
        a = kante(a, zm, ye + H);
        b = kante(b, zm, ye + H);
        if (b - a < 0.03) continue;
      }
      kamm([a, ye + H + Fm.dy(a, 1, 0), zm], [b, ye + H + Fm.dy(b, 1, 0), zm], r, i);
    }
  }
  ridge(-X + (hp[1] ? E[1] : 0), X - (hp[0] ? E[0] : 0), r);
  // Giebel
  if (gw)
    [1, -1].forEach((s, i) => {
      if (!ends[i] || hp[i] === 1) return;
      pt('end' + i);
      const xe = s * (L / 2 + add[i]),
        m1 = s > 0 ? wallMap(f, xe, D, xe, -D, y) : wallMap(f, xe, -D, xe, D, y),
        top = (ye + H * Math.min(1, th[i]) - y) * 0.985 - (Fm.A + Fm.sag) * 0.25,
        gd = 0.1 + Fm.A * 0.3 + Fm.sag * 0.12 + 0.045 * H * (kind === 'stroh' ? 0 : 1) + (mat === 'stein' ? 0.17 : 0) - up,
        hw = (v) => D * Math.max(0, 1 - (v + gd) / (p * D)),
        lim = (v) => [D - hw(v), D + hw(v)],
        // First aus der Mitte: der Giebel lehnt sich mit, um das Fenster herum bleibt er gerade
        ta = (v) => clamp((v + y - ye) / H),
        tf = (v) => ta(v < 1 ? lerp(v, 0.95, smooth(0, 0.4, v)) : lerp(0.95, v, smooth(1.5, 2.1, v))),
        m = zm ? { ...m1, at: (u, v, o) => m1.at(u - s * zm * lerp(tf(v), ta(v), smooth(0.3, 0.8, Math.abs(u - D) / Math.max(0.3, hw(v)))), v, o) } : m1;
      const nr = m.at(D, 0, 1),
        n0 = m.at(D, 0, 0);
      g.nrm = [nr[0] - n0[0], nr[2] - n0[2]];
      // Giebelfenster in die Mauer schneiden
      const wn = [],
        kr = gable === 4 && top > 2.2 && i === (seed & 1);
      if (winr && top > 1.5 && !kr && D > 1.4 && (!clear || clear(m, D, 0.55, 0.8, 0.9))) for (const k of D > 2.5 && style % 3 === 1 ? [-0.42, 0.42] : [0]) wn.push({ u: D + k, v: 0.55, w: k ? 0.51 : 0.6, h: k ? 0.8 : 0.78, arch: mat === 'stein' });
      if (mat === 'stein') mauer(g, m, 2 * D, 0, top, wn, pc, r, { lim, st: LK?.st, bc: LK?.bc });
      else if (mat === 'holz')
        boards(g, m, 2 * D, 0, top, wn, pc, r, { lim: (u) => Math.min(top, Math.max(0, (1 - Math.abs(u - D) / D) * p * D - gd)) });
      else {
        const inf = LK?.inf || 0;
        g.mk = clad ? [M.stuelp, M.schuppe, M.schiefer][clad - 1] : inf ? (inf > 5 ? M.bruch : M.verband) : M.putz;
        g.same = 1;
        g.wt = TW.wand;
        flat(g, m, top, wn, lim, clad ? [PAL.wood[(LK.jk + 1) % 4], PAL.schindel[LK.jk], PAL.schiefer[[0, 2, 4, 2][LK.jk]]][clad - 1] : inf ? (inf > 5 ? LK.sc : LK.bc) : pc);
        g.same = 0;
        g.wt = TW.balken;
        g.mk = mk0;
        if (clad) g.hx(m, -0.02, 2 * D + 0.02, -0.02, 0.14, -0.05, 0.1, vary(r, tc, 0.1));
        else if (mat === 'fach') {
          g.mk = M.wood;
          const q = () => vary(r, tc, 0.15),
            h2 = Math.min(1.75, top * 0.5);
          if (top > 1.2) {
            g.hx(m, ...lim(h2), h2 - 0.08, h2 + 0.08, -0.03, 0.055, q());
            const w2 = hw(h2);
            for (const k of D > 2.2 ? [-0.55, 0, 0.55] : [0]) {
              if (k === 0 && winr) continue;
              const u = D + k * D;
              g.hx(m, u - 0.08, u + 0.08, 0, Math.min(h2, (1 - Math.abs(k)) * p * D), -0.03, 0.05, q());
            }
            if (style > 7) {
              const n = Math.round(D / (style === 9 ? 0.42 : 0.8));
              for (let k = 1; k < n; k++) for (const e of [-1, 1]) g.hx(m, D + e * (D * k) / n - 0.055, D + e * (D * k) / n + 0.055, 0, Math.min(h2, (1 - k / n) * p * D - 0.05), -0.03, 0.045, q());
            } else if (style % 2) for (const k of [-1, 1]) g.beam(m, D + k * w2 * 0.92, h2 * 0.1, D + k * w2 * 0.35, h2, 0.13, -0.03, 0.045, q());
            if (style % 4 === 2 && style < 8) for (const k of [-1, 1]) g.beam(m, D + k * w2 * 0.3, h2, D + k * hw(top * 0.8), top * 0.8, 0.12, -0.03, 0.045, q());
            if (style === 5 || style === 6)
              for (const k of [-1, 1]) {
                g.beam(m, D + k * D * 0.3, 0.1, D + k * D * 0.62, h2 * 0.75, 0.12, -0.03, 0.045, q());
                g.beam(m, D + k * D * 0.62, 0.1, D + k * D * 0.3, h2 * 0.9, 0.12, -0.03, 0.04, q());
              }
            if (top > 2.4) g.hx(m, D - 0.08, D + 0.08, h2, top * 0.97, -0.03, 0.05, q());
          }
          g.mk = mk0;
        }
        g.wt = 0;
      }
      if (step && !hp[i]) {
        // Treppengiebel: Mauer steigt in Stufen über das Dach
        const q = rng(seed, 34, i),
          c = mat === 'stein' ? pc : LK?.sc || PAL.stone[2],
          n = Math.max(3, Math.round(D / 0.62)),
          w = D / n;
        if (gable === 6) {
          // Schweifgiebel: Bögen und Kehlen steigen zur Spitze, oben ein Halbrund
          const N = 14,
            w = D / N,
            hi = (x) => {
              const t = clamp(x / D);
              return p * D * t + 0.34 + 0.3 * Math.sin(t * TAU * 1.5) * (1 - t) + (t < 0.05 ? 0.25 : 0);
            },
            wc = mat === 'stein' ? stoneC(q, c, 0.4) : pc,
            vor = mat === 'stein' && !(LK?.st > 2) ? 0.115 : 0.055,
            lt = mixc(c, PAL.plaster[3], 0.35);
          for (const k of [-1, 1])
            for (let j = 0; j < N; j++) {
              const [x0, x1] = [j * w, (j + 1) * w],
                [a, b] = k < 0 ? [x0, x1] : [2 * D - x1, 2 * D - x0],
                [ha, hb] = k < 0 ? [hi(x0), hi(x1)] : [hi(x1), hi(x0)],
                lo = (x) => Math.max(-0.25, p * D * clamp(x / D) - 0.3),
                bx = (a, b, l0, l1, h0, h1, o0, o1, col) => g.hex8([m.at(a, l0, o0), m.at(b, l1, o0), m.at(b, h1, o0), m.at(a, h0, o0), m.at(a, l0, o1), m.at(b, l1, o1), m.at(b, h1, o1), m.at(a, h0, o1)], col);
              g.same = 1;
              g.wt = TW.wand;
              g.mk = mat === 'stein' ? (LK?.st > 2 ? M.verband : M.stone) : M.putz;
              bx(a, b, lo(k < 0 ? x0 : x1), lo(k < 0 ? x1 : x0), ha, hb, -0.34, vor, mat === 'stein' && LK?.st > 2 ? LK.bc : wc);
              g.same = g.wt = 0;
              g.mk = M.stone;
              bx(a - 0.005, b + 0.005, ha, hb, ha + 0.1, hb + 0.1, -0.39, vor + 0.08, vary(q, lt, 0.08));
              g.mk = mk0;
            }
          g.arc(m, D, D * p + 0.3, 0, 0.42, 0, Math.PI, 7, -0.33, vor, wc);
          g.arc(m, D, D * p + 0.3, 0.42, 0.52, 0, Math.PI, 7, -0.38, 0.14, () => vary(q, lt, 0.1));
          g.sphere(m.at(D, D * p + 0.92, -0.12), 0.13, 0.15, 0.13, lt, 0, 7, 5);
        } else for (const k of [-1, 1])
          for (let j = 0; j < n; j++) {
            const a = D + k * (D - j * w),
              b = a - k * w,
              t = (j + 1) * w * p + 0.32,
              v0 = Math.max(-0.25, j * w * p - 0.55),
              l = Math.min(a, b),
              h = Math.max(a, b);
            for (let v = v0; v < t - 0.02; v += 0.3)
              g.brick(m, l + 0.01, h - 0.01, v, Math.min(t, v + 0.29), -0.34, 0.09 + q() * 0.03, vary(q, c, 0.16));
            g.hx(m, l - 0.05, h + 0.05, t, t + 0.1, -0.39, 0.15, vary(q, mixc(c, PAL.plaster[3], 0.3), 0.1));
          }
        if (gable === 1) g.hx(m, D - 0.22, D + 0.22, D * p + 0.3, D * p + 0.75, -0.3, 0.1, vary(q, c, 0.12));
        if (gable === 1) g.hx(m, D - 0.28, D + 0.28, D * p + 0.75, D * p + 0.85, -0.35, 0.15, vary(q, mixc(c, PAL.plaster[3], 0.3), 0.1));
      }
      if (winr && top > 1.5 && (!clear || clear(m, D, 0.55, 0.8, 0.9))) {
        const fr = mat === 'stein' ? mixc(pc, PAL.plaster[3], 0.3) : tc,
          kd = { kind: mat === 'stein' ? 'arch' : 'rect', frame: fr };
        if (gable === 4 && top > 2.2 && i === (seed & 1)) {
          // Ladeluke mit Kranbalken
          door(g, m, D, rng(seed, 35), { w: 0.85, h: 1.25, paint: PAL.wood[1], frame: tc, arch: false, v: 0.25, step: false });
          const v = Math.min(top - 0.35, 2.35);
          g.beam({ at: (a, b, o) => m.at(D + o, b, a) }, -0.2, v, 0.95, v, 0.15, -0.075, 0.075, tc);
          g.tube(m.at(D, v, 0.82), m.at(D, v - 1.15, 0.82), 0.016, PAL.wood[2], 4);
          const b = m.at(D, v - 1.5, 0.82);
          g.sphere([b[0], b[1] + 0.18, b[2]], 0.2, 0.22, 0.2, PAL.stroh[3], 0, 7, 5);
        }
        for (const o of wn) win(g, m, o.u, o.v, o.w, o.h, r, { ...kd, deep: 0.13 });
        if (top > 3.2 && hp[i] === 0 && !kr) win(g, m, D, top * 0.62, 0.42, 0.42, r, { kind: 'round', frame: mat === 'stein' ? fr : PAL.stone[0] });
      }
      g.nrm = null;
    });
  g.part = pt0;
  g.krumm = kr0;
  return {
    ridge: ye + H,
    F: Fm,
    top: (x) => ye + H + Fm.dy(x, 1, 0),
    at: (x, z) => {
      const i = x > 0 ? 0 : 1;
      let [t, zz] = Fm.tz(z);
      const e = hp[i] ? th[i] + ((1 - th[i]) * (X - Math.abs(x))) / E[i] : 1;
      if (e < t) (t = e), (zz = clamp((z - zm * t) / (W * (1 - t) || 1), -1, 1));
      t = clamp(t);
      return ye + prof(t) + Fm.dy(x, t, zz);
    },
    S,
    H,
    W,
    ye,
    X,
  };
}
// Vieleck statt Kreis: Faktor für den Radius beim Winkel a
export const eck = (a, n) => {
  if (!n) return 1;
  const s = TAU / n,
    b = (((a % s) + s) % s) - s / 2;
  return (Math.cos(s / 2) / Math.cos(b)) * 1.05;
};
export const polyMap = (f, r0, r1, H, y = 0, n = 0) => {
  const m = roundMap(f, r0, r1, H, y);
  if (!n) return m;
  return {
    ...m,
    at: (u, v, o) => {
      const a = u / r0,
        r = lerp(r0, r1, v / H) * eck(a, n) + o;
      return f.p(Math.sin(a) * r, y + v, Math.cos(a) * r);
    },
  };
};
// Haube aus gedrehtem Profil [Radius, Höhe] (Zwiebel, Glocke), mit Schindelreihen
export function dome(g, f, y, prof, col, r, n = 12) {
  g.qk = M.tile;
  g.wt = TW.dach | TW.RUND;
  g.vo = TW.VORN;
  for (let i = 0; i < prof.length - 1; i++) {
    const [r0, y0] = prof[i],
      [r1, y1] = prof[i + 1],
      row = vary(r, col, 0.06),
      off = i % 2 ? 0.5 : 0,
      q = (a, R, v) => f.p(Math.sin((a / n) * TAU) * R, y + v, Math.cos((a / n) * TAU) * R),
      c = f.p(0, y + (y0 + y1) / 2 - (r1 > r0 ? -0.3 : 0.3), 0);
    for (let j = 0; j < n; j++) g.quad(q(j + off, r0 + 0.03, y0), q(j + 1 + off, r0 + 0.03, y0), q(j + 1 + off, r1, y1), q(j + off, r1, y1), vary(r, row, 0.2), 0, c);
  }
  g.qk = g.wt = g.vo = 0;
  const [, t] = prof.at(-1);
  g.cyl(f, 0, y + t - 0.1, 0, 0.09, 0.04, 0.5, 6, IRON);
  g.sphere(f.p(0, y + t + 0.45, 0), 0.11, 0.11, 0.11, GOLD, 0, 6, 4);
}
// Wetterfahne mit Hahn
export function vane(g, f, x, y, z, r) {
  const a = r() * 6,
    q = f.sub(x, y, z, a);
  g.cyl(q, 0, -0.2, 0, 0.03, 0.02, 1.1, 5, IRON);
  g.box(q, 0, 0.5, 0, 0.75, 0.035, 0.035, IRON);
  g.box(q, 0.36, 0.43, 0, 0.14, 0.17, 0.02, GOLD);
  g.sphere(q.p(0, 1.02, 0), 0.17, 0.12, 0.03, GOLD, 0, 7, 5);
  g.sphere(q.p(0.15, 1.16, 0), 0.07, 0.08, 0.03, GOLD, 0, 6, 4);
  for (let i = 0; i < 3; i++) g.sphere(q.p(-0.17 - i * 0.03, 1.06 + i * 0.07, 0), 0.1, 0.05, 0.02, GOLD, 0, 5, 4);
}
export function coneRoof(g, f, y, R, H, kind, col, r, { fl = 0.12, flag = null, poly = 0 } = {}) {
  // leicht schief und bauchig, die Traufe läuft nicht ganz waagerecht
  const e = rng(g.sd | 0, (R * 4096) | 0, (H * 512) | 0, 63),
    kl = clamp(R / 2, 0.25, 1),
    [sx, sz] = [e.r(-1, 1) * 0.035 * H * kl, e.r(-1, 1) * 0.035 * H * kl],
    [f1, f2, f3] = [e() * 6, e() * 6, e.r(2, 4)],
    S = hyp(R, H),
    m = {
      at: (u, v, o) => {
        const t = v / S,
          a = u * TAU,
          q = R * (1 - t) * (1 - fl * Math.sin(Math.PI * t)) * eck(a, poly) * (1 + 0.022 * Math.sin(2 * a + f1 + t * f3)) + (o * H) / S;
        return f.p(Math.sin(a) * q + sx * t * t, y + H * t + (o * R) / S + 0.05 * kl * (1 - t) * (0.5 + Math.sin(2 * a + f2)), Math.cos(a) * q + sz * t * t);
      },
    };
  const n = Math.round(S / 0.42),
    tone = roofTone(g, kind, col);
  // je Reihe eigene Breite, damit die Ziegel zur Spitze hin nicht schrumpfen
  const vs = Array.from({ length: n + 1 }, (_, i) => ((i && i < n ? i + e.r(-0.16, 0.16) : i) * S) / n),
    deck = col.map((x) => x * 0.42),
    dk = Array.from({ length: 23 }, () => (e.is(0.12) ? e.r(0.72, 0.85) : e.r(0.96, 1.04)));
  for (let i = 0; i < n; i++) {
    g.mk = 0;
    g.wt = TW.dach | TW.RUND;
    const t = i / n,
      v0 = vs[i],
      v1 = vs[i + 1],
      h = v1 - v0,
      c = TAU * R * (1 - t),
      k = Math.max(6, Math.round(c / 0.34));
    const dn = poly ? poly * 2 : 14;
    for (let j = 0; j < dn; j++) g.hq(m, j / dn, (j + 1) / dn, j / dn, (j + 1) / dn, v0, v1, -0.1, 0, deck, 0, 0, 0, 1);
    g.mk = kind === 'stroh' ? M.wood : M.tile;
    g.wt = TW.ziegel | TW.RUND;
    for (let j = 0; j < k; j++) {
      const a = (j + (i % 2) * 0.5) / k,
        b = a + 1 / k;
      g.hq(
        m,
        a + 0.02 / k,
        b - 0.02 / k,
        a + 0.02 / k,
        b - 0.02 / k,
        v0 - h * 0.18 - r() * 0.03 - (i ? (e.is(0.05) ? 0.07 : 0) : e() ** 2 * 0.1),
        v1,
        -0.01,
        (kind === 'stroh' ? 0.13 : 0.075) + r() * 0.03 + (e.is(0.05) ? 0.04 : 0),
        tone(r, R * Math.sin(a * TAU) * 1.5, v0 + a * 3, t, 0.13).map((x) => x * dk[(i * 7 + j * 3) % 23]),
        0,
        0.02,
        0,
        1,
      );
    }
    g.mk = M.box;
    g.wt = 0;
  }
  g.cyl(f, sx, y + H - 0.12, sz, 0.11, 0.05, 0.45, 6, IRON);
  if (flag) banner(g, f, sx, y + H + 0.2, sz, flag);
  else g.sphere(f.p(sx, y + H + 0.42, sz), 0.1, 0.1, 0.1, GOLD, 0, 6, 4);
}
// Gesticktes Tuch: q(i, j) = Ecke, 8 Spalten in der Länge (vom Mast oder von unten), 4 Zeilen. Das Muster malt shade.js
function embroid(g, q, em, col, cen, w, nrm) {
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 4; j++) {
      g.qk = M.tuch + em * 128 + j * 16 + i;
      g.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), col(i, j), K.cloth, cen && cen(j), w, nrm);
    }
  g.qk = 0;
}
// Fahne: feines Tuch, am Mast befestigt (Drehpunkt = Mast, dort bewegt es sich nicht). Form und Zeichen nach Farbe und Ort
const FL = hex(0xf1e6c8);
export function banner(g, f, x, y, z, c, h = 1.5, l = 1.15) {
  g.cyl(f, x, y, z, 0.035, 0.025, h, 5, PAL.wood[0]);
  const s = rng((f.x * 91) | 0, (f.z * 57) | 0, (y * 31) | 0),
    sh = s.p(['wimpel', 'schwalbe', 'schwalbe', 'platz', 'zunge']),
    em = s.i(4),
    c2 = s.is(0.55) ? FL : s.p(PAL.paint),
    pt = s.p([0, 0, 1, 2]),
    hh = Math.min(sh === 'wimpel' ? 0.68 : 0.85, h * 0.46),
    top = y + h - 0.08;
  // Umriss: obere und untere Kante je Spalte
  const lo = (t) => (sh === 'wimpel' ? lerp(0, 0.47, t) : sh === 'zunge' && t > 0.55 ? 0.5 - 0.5 * Math.sqrt(Math.max(0, 1 - ((t - 0.55) / 0.45) ** 2)) : 0),
    q = (i, j) => {
      const t = i / 8,
        v = lerp(1 - lo(t), lo(t), j / 4),
        e = sh === 'schwalbe' ? Math.max(0, (t - 0.55) / 0.45) * 0.42 * (1 - Math.abs(v - 0.5) * 2) : 0;
      return f.p(x + 0.03 + l * (t - e), top - v * hh, z + 0.05 * Math.sin(t * 5) * t);
    },
    n0 = f.p(0, 0, 0),
    n1 = f.p(0, 0, 1);
  embroid(
    g,
    q,
    em,
    (i, j) => ((pt === 1 && j < 2) || (pt === 2 && i < 3) ? c2 : c),
    (j) => f.p(x + 0.03, top - (1 - (j + 0.5) / 4) * hh, z),
    0.1,
    [n1[0] - n0[0], 0, n1[2] - n0[2]],
  );
  g.sphere(f.p(x, y + h + 0.04, z), 0.06, 0.06, 0.06, GOLD, 0, 5, 4);
}
// Wandbehang mit Stange: hängt von v nach unten
export function drape(g, m, u, v, w, h, c, r, o = 0.14) {
  const em = 4 + r.i(4),
    sh = r.i(3),
    c2 = r.is(0.4) ? r.p([FL, r.p(PAL.paint)]) : c,
    q = (i, j) => {
      const t = 1 - i / 8,
        k = j / 4 - 0.5,
        e = t > 0.7 ? (t - 0.7) / 0.3 : 0;
      return m.at(u + k * w * (sh === 2 ? 1 - e * 0.85 : 1), v - t * h + (sh === 1 ? e * (1 - Math.abs(k) * 2) * h * 0.14 : 0), o + 0.02 * Math.sin(t * 7));
    };
  embroid(g, q, em, (i) => (i > 6 || (i < 2 && c2 !== c) ? c2 : c), null, 0.1);
  g.tube(m.at(u - w / 2 - 0.1, v + 0.02, o), m.at(u + w / 2 + 0.1, v + 0.02, o), 0.03, PAL.wood[1], 5);
  for (const e of [-1, 1]) g.sphere(m.at(u + e * (w / 2 + 0.12), v + 0.02, o), 0.055, 0.055, 0.055, GOLD, 0, 5, 4);
}
export function battle(g, m, L, v, r, c, { w = 0.62, h = 0.68, t = 0.38, gap = 0.5, out = 0.12, both = false, form = 0 } = {}) {
  const n = Math.max(2, Math.round(L / (w + gap))),
    s = L / n,
    mk = g.mk;
  g.mk = M.stone;
  stone(g, m, L, v - 0.32, v, [], c, r, { t: t, row: 0.32, len: 0.6, seg: m.round ? 0.9 : 9 });
  for (let i = 0; i < Math.ceil(L / 0.55); i++) {
    const u = ((i + 0.5) * L) / Math.ceil(L / 0.55);
    g.hx(m, u - 0.1, u + 0.1, v - 0.6, v - 0.3, -0.02, out + 0.06, vary(r, c, 0.15));
  }
  for (let k = 0, z = Math.ceil(L / (m.round ? 0.9 : 4)); k < z; k++)
    g.hx(m, (L * k) / z, (L * (k + 1)) / z, v, v + 0.3, -t + 0.1, out, vary(r, c, 0.08));
  for (let i = 0; i < n; i++) {
    const a = i * s + (s - w) / 2,
      x = r.r(-0.04, 0.04);
    g.hx(m, a, a + w, v + 0.3, v + 0.3 + h * (0.5 + x), -t + 0.1, out + r() * 0.02, stoneC(r, c));
    g.hx(m, a + 0.01, a + w - 0.01, v + 0.3 + h * (0.5 + x), v + 0.3 + h, -t + 0.12, out - 0.02 + r() * 0.02, stoneC(r, c));
    merlon(g, m, a, w, v + 0.3 + h, -t + 0.12, out - 0.02, stoneC(r, c, 0.6), form);
  }
  g.mk = mk;
}
// Aufsatz einer Zinne: 0 Platte, 1 Spitze, 2 Schwalbenschwanz, 3 rund
export function merlon(g, m, a, w, v, o0, o1, c, form) {
  if (form === 1) g.hq(m, a - 0.04, a + w + 0.04, a + w * 0.42, a + w * 0.58, v, v + w * 0.55, o0 - 0.04, o1 + 0.04, c);
  else if (form === 2) {
    g.hq(m, a, a + w * 0.5, a - 0.03, a + w * 0.22, v, v + 0.34, o0, o1, c);
    g.hq(m, a + w * 0.5, a + w, a + w * 0.78, a + w + 0.03, v, v + 0.34, o0, o1, c);
  } else if (form === 3) {
    const R = w / 2;
    for (let i = 0; i < 5; i++) {
      const p = (k, o) => m.at(a + R - Math.cos((k / 5) * Math.PI) * R, v + Math.sin((k / 5) * Math.PI) * R * 0.75, o),
        b = (o) => m.at(a + R, v - 0.05, o);
      g.hex8([b(o0), p(i, o0), p(i + 1, o0), b(o0), b(o1), p(i, o1), p(i + 1, o1), b(o1)], c);
    }
  } else g.hq(m, a - 0.05, a + w + 0.05, a - 0.02, a + w + 0.02, v, v + 0.12, o0 - 0.05, o1 + 0.07, c);
}
// Schornstein aus Blöcken, Fuge im Wechsel längs und quer
export function stack(g, f, x, y, z, h, w, d, r, c) {
  const mk = g.mk;
  g.mk = M.stone;
  for (let v = 0, i = r.i(2); v < h - 0.02; i++) {
    let e = v + r.r(0.24, 0.38);
    if (h - e < 0.2) e = h;
    const k = lerp(0.4, 0.6, r()),
      a = i % 2;
    for (const s of [0, 1]) {
      const l = (s ? 1 - k : k) * (a ? w : d),
        q = (s ? k + (1 - k) / 2 : k / 2) - 0.5,
        j = () => (r() - 0.5) * 0.03;
      g.box(f, x + (a ? q * w : 0) + j(), y + v, z + (a ? 0 : q * d) + j(), (a ? l : w) - 0.01, e - v - 0.012, (a ? d : l) - 0.01, stoneC(r, c));
    }
    v = e;
  }
  g.mk = mk;
}
export function crown(g, f, x, y, z, w, d, k, r, c) {
  const l = mixc(c, PAL.plaster[0], 0.25);
  g.mk = M.stone;
  g.box(f, x, y, z, w + 0.12, 0.1, d + 0.12, stoneC(r, l, 0.4));
  g.box(f, x, y + 0.1, z, w + 0.22, 0.13, d + 0.22, stoneC(r, l, 0.4));
  let t = y + 0.23;
  if (k === 1) {
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(f, x + a * w * 0.38, t, z + b * d * 0.38, 0.12, 0.24, 0.12, stoneC(r, c, 0.6));
    g.hq({ at: (u, v, o) => f.p(x + u, t + 0.24 + v, z + o) }, -w * 0.62, w * 0.62, -0.05, 0.05, 0, 0.34, -d * 0.62, d * 0.62, vary(r, PAL.ziegel[r.i(4)], 0.12));
    t += 0.55;
  } else {
    // Rand mit dunklem Schlund, darin ein bis zwei schlanke Röhren
    for (const a of [-1, 1]) g.box(f, x + a * w * 0.42, t, z, 0.13, 0.12, d + 0.08, stoneC(r, c, 0.6));
    for (const b of [-1, 1]) g.box(f, x, t, z + b * d * 0.42, w * 0.7, 0.12, 0.13, stoneC(r, c, 0.6));
    g.mk = 0;
    g.box(f, x, t, z, w * 0.7, 0.03, d * 0.7, DARK);
    if (k) for (const a of k === 3 ? [-0.17, 0.17] : [0]) g.cyl(f, x + a, t, z, 0.1, 0.075, 0.34 + 0.12 * r(), 7, vary(r, PAL.ziegel[0], 0.15));
    t += 0.3;
  }
  g.mk = M.box;
  g.out.smoke.push(f.p(x, t + 0.05, z));
}
export function chimney(g, f, x, y0, z, h, r, c) {
  const k = rng((x * 97) | 0, (h * 131) | 0).i(4),
    w = k === 3 ? 0.86 : 0.54,
    d = k === 2 ? 0.62 : 0.54;
  stack(g, f, x, y0, z, h + 0.12, w, d, r, c);
  crown(g, f, x, y0 + h + 0.12, z, w, d, k, r, c);
}
// Kamin außen an der Wand: breiter Fuß, Absatz auf Traufhöhe, schlank über den First
export function wallStack(g, m, u, v0, vs, top, r, c) {
  const a = m.at(u, 0, 0),
    b = m.at(u, 0, 1),
    f = new Frame(a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2])),
    w = r.r(0.95, 1.2),
    d = 0.6;
  stack(g, f, 0, v0, d / 2 - 0.05, vs - v0, w, d, r, c);
  g.mk = M.stone;
  for (let i = 0; i < 3; i++) g.box(f, 0, vs + i * 0.17, d / 2 - 0.05 - i * 0.015, lerp(w, 0.62, (i + 0.6) / 3), 0.17, d - i * 0.03, stoneC(r, c, 0.6));
  g.mk = M.box;
  stack(g, f, 0, vs + 0.5, d / 2 - 0.08, top - vs - 0.5, 0.58, 0.52, r, c);
  crown(g, f, 0, top, d / 2 - 0.08, 0.58, 0.52, r.p([0, 1, 2]), r, c);
}
export function ivy(g, m, L, h, r, bloom = false, avoid = []) {
  let u = r.r(0.3, L - 0.3),
    n = 16 + r.i(16);
  const c = r.is(0.3) ? hex(0x7d8a2e) : hex(0x3f6a24);
  for (let k = 0; k < 3; k++) {
    let a = u + r.r(-0.6, 0.6),
      v = 0;
    const top = h * r.r(0.45, 1);
    while (v < top) {
      v += 0.13;
      a += r.r(-0.16, 0.16);
      a = clamp(a, 0.1, L - 0.1);
      if (avoid.some((o) => Math.abs(o.u - a) < o.w / 2 + 0.12 && v > o.v - 0.1 && v < o.v + o.h + 0.1)) continue;
      const p = m.at(a, v, 0.08),
        q = m.at(a, v, 1.08),
        w = [q[0] - p[0], 0.35, q[2] - p[2]];
      const sp = 0.42 * (1 - (v / h) * 0.55);
      for (let i = 0; i < 5; i++) {
        const e = m.at(clamp(a + r.r(-sp, sp), 0.02, L - 0.02), v + r.r(-0.1, 0.1), 0.06 + r() * 0.13);
        g.leaf(e, r.r(0.15, 0.26), w, vary(r, c, 0.3));
      }
      if (bloom && r.is(0.5)) g.leaf(m.at(a + r.r(-sp, sp), v, 0.2), 0.15, w, r.p(FLOWERS), K.cloth);
    }
  }
}
// Reihenfolge auf der Baustelle, siehe phase() in geo.js
win = phase(win, 1);
door = phase(door, 1);
flowerBox = phase(flowerBox, 2);
lantern = phase(lantern, 2);
ivy = phase(ivy, 2);
banner = phase(banner, 2);
vane = phase(vane, 2);
chimney = phase(chimney, 3);
wallStack = phase(wallStack, 3);
