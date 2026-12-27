// Flüsse, Seen und Hügel: Dinge wie Häuser, die das Gelände formen. Rechnet nur Höhen, zeichnet nichts.
import { rng, clamp, lerp, smooth, hyp, noise, sample, TAU } from './util.js';
import { WL } from './shade.js';
import { MEHR, STUFE } from './mass.js';
import { moat, damm } from './fort-plan.js';
import { FORM, formBox, fuss, form, formen, steigen, imBau, sd } from './castle-plan.js';
import { sea, field, shore, seaAt } from './sea.js';
export const LAND = { river: 1, lake: 1, hill: 1, sea: 1 };
const REACH = 9; // so weit wirkt das Ufer in die Wiese
// b: Abstand zur Wasserlinie (innen negativ), hw: halbe Breite. Ufer erst flach, dann steiler
const bank = (b, hw, g) => {
  if (b >= REACH) return g;
  if (b <= 0) {
    const q = clamp(1 + b / hw);
    return Math.min(g, WL - Math.min(1.7, 0.7 + hw * 0.2) * (1 - q * q));
  }
  const y = WL + 0.22 * b + 0.1 * b * b,
    k = 0.5,
    h = clamp(0.5 + (g - y) / (2 * k)); // weicher Übergang statt Kante
  return y >= g + k ? g : lerp(lerp(g, y, h) - k * h * (1 - h), g, smooth(REACH * 0.55, REACH, b));
};
// ungleichmäßiger Rand eines Sees oder Hügels
const rim = (seed, amp) => {
  const r = rng(seed, 3),
    f = [2, 3, 5].map((n, i) => [n, r() * TAU, (amp * r.r(0.5, 1)) / (i + 1)]);
  return (a) => 1 + f.reduce((s, [n, p, k]) => s + Math.sin(a * n + p) * k, 0);
};
const box = (it) => {
  if (it.t === 'sea') return [-99 - MEHR, -99 - MEHR, 99 + MEHR, 99 + MEHR];
  if (FORM[it.t]) return formBox(it);
  if (it.pts) {
    const m = it.w * 0.65 + REACH,
      x = it.pts.map((p) => p[0]),
      z = it.pts.map((p) => p[1]);
    return [Math.min(...x) - m, Math.min(...z) - m, Math.max(...x) + m, Math.max(...z) + m];
  }
  const m = it.r * 1.45 + (it.t === 'lake' ? REACH : 0);
  return [it.x - m, it.z - m, it.x + m, it.z + m];
};
const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
export const join = (a, b) => (!a ? b : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
// Fluss umgelegt: nur das Stück zwischen den Punkten, die gleich geblieben sind
const part = (a, b) => {
  if (!a?.pts || a.t === 'sea' || a.w !== b.w || a.seed !== b.seed) return null;
  const same = (p, q) => p && q && p[0] === q[0] && p[1] === q[1],
    n = a.pts.length,
    m = b.pts.length;
  let i = 0,
    j = 0;
  while (i < Math.min(n, m) && same(a.pts[i], b.pts[i])) i++;
  while (j < Math.min(n, m) - i && same(a.pts[n - 1 - j], b.pts[m - 1 - j])) j++;
  const cut = (it, l) => box({ ...it, pts: it.pts.slice(Math.max(0, i - 2), Math.max(1, l - j + 2)) });
  return join(cut(a, n), cut(b, m));
};
let graben = [],
  werk = [];
export const OHNEFELS = []; // weitere Orte ohne gewachsenen Fels
export const amWerk = (x, z) => OHNEFELS.some((f) => f(x, z)) || werk.some((g) => x > g.b[0] && x < g.b[2] && z > g.b[1] && z < g.b[3] && g.l.some((p) => hyp(p.x - x, p.z - z) < g.r));
// Abstand zum Rand des nächsten Burggrabens, innen negativ
export const imGraben = (x, z) => {
  let d = 99;
  for (const g of graben) if (x > g.b[0] && x < g.b[2] && z > g.b[1] && z < g.b[3]) for (const p of g.l) d = Math.min(d, hyp(p.x - x, p.z - z) - g.w / 2);
  return d;
};
// Welche Ecke der Karte hat sich geändert? old: Stand vom letzten Mal
export function changed(items, old) {
  const now = new Map();
  let d = null,
    m = false; // hat sich ein Meer geändert?
  // Burggräben folgen aus der Stadtmauer
  const gr = items.flatMap((i) => i.t !== 'fort' ? [] : [i.mo && moat(i) && { ...moat(i), t: 'graben', id: 'g' + i.id }, ...(i.art === 'erd' && i.pts.length > 1 ? damm(i, items) : []).map((q, k) => ({ ...q, t: 'graben', id: 'd' + k + i.id }))].filter(Boolean));
  werk = gr.map((g) => ({ r: g.auf ? g.w + 1.2 : g.w / 2 + 1.8, b: box(g), l: sample(g.pts, 1) }));
  graben = gr.filter((g) => !g.auf).map((g) => ({ w: g.w, b: box(g), l: sample(g.pts, 0.5) }));
  for (const it of [...items, ...gr]) {
    if ((!LAND[it.t] && !FORM[it.t] && it.t !== 'graben') || (it.pts && it.pts.length < 2)) continue;
    const k = JSON.stringify(it),
      o = old.get(it.id);
    if (o?.k === k) {
      now.set(it.id, o);
      continue;
    }
    const b = box(it);
    m ||= it.t === 'sea';
    now.set(it.id, { k, b, it: JSON.parse(k) });
    if (STUFE && it.t === 'sea') continue; // field misst selbst, wo sich etwas ändert
    d = join(d, (it.pts && !FORM[it.t] && part(o?.it, it)) || join(b, o?.b));
  }
  for (const [id, o] of old) if (!now.has(id)) {
      if (!STUFE || o.it.t !== 'sea') d = join(d, o.b);
      m ||= o.it.t === 'sea';
    }
  if (m) {
    const b = field([...now.values()].map((o) => o.it).filter((i) => i.t === 'sea'));
    if (b) d = join(d, b);
  }
  // Festungen, Terrassen und Gräben immer im Ganzen, ihre Höhe hängt am Boden ringsum
  if (d)
    for (let i = 0, l = [...now.values()].filter((o) => FORM[o.it.t]); i < l.length; i++) {
      const [o] = l.slice(i).filter((o) => hit(o.b, d) && (o.b[0] < d[0] || o.b[1] < d[1] || o.b[2] > d[2] || o.b[3] > d[3]));
      if (!o) break;
      d = join(d, o.b);
      i = -1;
    }
  return [d, now];
}
// Höhen T im Bereich z = [i0, j0, i1, j1] aus der Wiese G und allen Dingen neu bestimmen
export function shape(G, T, feats, z, { N, S, SIZE }) {
  const [i0, j0, i1, j1] = z,
    X = (i) => i * S - SIZE / 2,
    c = (v) => Math.round((v + SIZE / 2) / S),
    area = [X(i0), X(j0), X(i1), X(j1)];
  for (let j = j0; j <= j1; j++) for (let a = j * N + i0, e = j * N + i1; a <= e; a++) T[a] = G[a];
  if (sea.on)
    for (let j = j0; j <= j1; j++) {
      const z = j * S - SIZE / 2;
      for (let i = i0; i <= i1; i++) T[j * N + i] = shore(G[j * N + i], i * S - SIZE / 2, z);
    }
  const each = (b, f) => {
    for (let j = Math.max(j0, c(b[1])); j <= Math.min(j1, c(b[3])); j++) for (let i = Math.max(i0, c(b[0])); i <= Math.min(i1, c(b[2])); i++) f(j * N + i, X(i), X(j), i, j);
  };
  const l = [...feats.values()].filter((f) => hit(f.b, area));
  for (const { it, b } of l) {
    if (it.t !== 'hill') continue;
    const e = rim(it.seed, 0.13);
    each(b, (a, x, z) => {
      const dx = x - it.x,
        dz = z - it.z,
        d = hyp(dx, dz) / (it.r * e(Math.atan2(dz, dx)));
      if (d < 1) T[a] = clamp(T[a] + (it.h + (it.h > 0 ? Math.max(0, WL - T[a]) : 0)) * smooth(1, 0.1, d) * (1 + 0.14 * (noise(x * 0.16 + it.seed, z * 0.16) - 0.5)), -3, 16);
    });
  }
  const w = i1 - i0 + 1,
    B = new Float32Array(w * (j1 - j0 + 1)).fill(99),
    HW = new Float32Array(B.length).fill(1);
  for (const { it, b } of l) {
    if (it.t === 'lake') {
      const e = rim(it.seed, 0.17);
      each(b, (a, x, z, i, j) => {
        const dx = x - it.x,
          dz = z - it.z,
          d = hyp(dx, dz) - it.r * e(Math.atan2(dz, dx)),
          k = (j - j0) * w + i - i0;
        if (d < B[k]) {
          B[k] = d;
          HW[k] = it.r;
        }
      });
    }
    if (it.t === 'river')
      for (const p of sample(it.pts, 0.5)) {
        const hw = (it.w / 2) * (0.88 + 0.36 * noise(p.x * 0.11 + it.seed, p.z * 0.11)),
          m = hw + REACH,
          a0 = Math.max(i0, c(p.x - m)),
          a1 = Math.min(i1, c(p.x + m));
        for (let j = Math.max(j0, c(p.z - m)), je = Math.min(j1, c(p.z + m)); j <= je; j++) {
          const dz = j * S - SIZE / 2 - p.z;
          for (let i = a0, k = (j - j0) * w + i - i0; i <= a1; i++, k++) {
            // erst grob ohne Wurzel: die meisten Punkte haben schon einen näheren
            const dx = i * S - SIZE / 2 - p.x,
              g = B[k] + hw + 0.001;
            if (dx * dx + dz * dz > g * g) continue;
            const d = hyp(dx, dz) - hw;
            if (d < B[k]) {
              B[k] = d;
              HW[k] = hw;
            }
          }
        }
      }
  }
  for (let j = j0, k = 0; j <= j1; j++)
    for (let i = i0; i <= i1; i++, k++) {
      if (B[k] >= REACH) continue;
      const a = j * N + i,
        f = smooth(67 + MEHR, 61 + MEHR, hyp(X(i), X(j))); // am Kartenrand läuft das Wasser aus
      if (f > 0) T[a] = lerp(T[a], bank(B[k], HW[k], T[a]), f);
    }
  aushub(T, l, each);
  // Festungen, Terrassen und freie Gräben, spätere auf früheren
  const at = (x, z) => {
    const u = clamp((x + SIZE / 2) / S, 0, N - 1.001),
      v = clamp((z + SIZE / 2) / S, 0, N - 1.001),
      a = (v | 0) * N + (u | 0),
      f = u % 1;
    return lerp(lerp(T[a], T[a + 1], f), lerp(T[a + N], T[a + N + 1], f), v % 1);
  };
  for (const o of l)
    if (FORM[o.it.t]) {
      // nur neu messen, wenn die ganze Form im Bereich liegt
      if (!o.F || (o.b[0] >= area[0] && o.b[1] >= area[1] && o.b[2] <= area[2] && o.b[3] <= area[3])) o.F = form(o.it, fuss(o.it, at));
      formen(o.F, T, each);
    }
  forms = [...feats.values()].map((f) => f.F).filter(Boolean);
}
let forms = [];
export const formOf = (id) => forms.find((F) => F.it.id === id);
// Wasser, das höher steht als der See: nichts für Boote
export const gestaut = (x, z) => forms.some((F) => F.G?.yw > WL + 0.01 && x > F.b[0] && x < F.b[2] && z > F.b[1] && z < F.b[3] && F.G.d(x, z, F.G.w) < F.G.w / 2 + 0.5);
export const alleFormen = () => forms;
// Linie und Breite aller Burggräben mit Wasser
export const nasseGraeben = () => [...graben, ...forms.filter((F) => F.G?.nass).map((F) => F.G)];
// Weg steigt auf eine Terrasse oder quert einen Graben
export const klettern = (it, p, gy, ys) => (forms.length ? steigen(it, p, gy, ys, forms) : []);
export const verbaut = (x, z, m) => forms.some((F) => imBau(F, x, z, m));
// Burggraben: steile Ufer, im Tal voll Wasser, oben am Hang trocken
function aushub(T, l, each) {
  for (const { it } of l) {
    if (it.t !== 'graben') continue;
    const D = new Map();
    if (it.auf) {
      // Erdwall: Rücken unter der Palisade, an Wegen eingeschnitten
      for (const p of sample(it.pts, 0.5))
        each([p.x - 4.5, p.z - 4.5, p.x + 4.5, p.z + 4.5], (a, x, z) => {
          const d = hyp(x - p.x, z - p.z);
          if (!(D.get(a)?.[0] <= d)) D.set(a, [d, x, z]);
        });
      for (const [a, [d, x, z]] of D) {
        let k = smooth(it.w, it.w * 0.14, d) * (0.92 + 0.16 * noise(x * 0.3, z * 0.3));
        for (const w of it.weg) k *= smooth(w[2], w[2] + 2.4, hyp(x - w[0], z - w[1]));
        if (T[a] > WL - 0.3) T[a] = it.auf > 0 ? T[a] + it.auf * k : Math.max(T[a] + it.auf * k, Math.min(T[a], WL + 0.5));
      }
      continue;
    }
    for (const p of sample(it.pts, 0.5))
      each([p.x - 4, p.z - 4, p.x + 4, p.z + 4], (a, x, z) => {
        const d = hyp(x - p.x, z - p.z) - it.w / 2;
        if (d < 1 && !(D.get(a) <= d)) D.set(a, d);
      });
    for (const [a, d] of D) {
      const g = T[a],
        t = lerp(Math.min(g, WL - 0.95), g - 2.1, smooth(WL + 2, WL + 3.2, g));
      T[a] = lerp(g, t, smooth(0.95, -1.05, d));
    }
  }
}
// Welches Wasser, welcher Hügel liegt hier?
export function landAt(items, p, h, hills = true) {
  let b = null;
  for (const it of items) {
    let d = 9;
    if (FORM[it.t]) {
      const F = formOf(it.id);
      if (F && (F.G?.d(p.x, p.z, 9) < F.G?.w / 2 || (F.E[0] && sd(F.E[0].P, p.x, p.z) < 0))) b = { d: 0.9, it };
      continue;
    }
    if (it.t === 'river' && it.pts.length > 1 && h < WL + 0.08) for (const q of sample(it.pts, 0.8)) d = Math.min(d, hyp(q.x - p.x, q.z - p.z) / (it.w * 0.75));
    else if (it.t === 'sea' && h < WL + 0.08 && seaAt(p.x, p.z) > 0) d = 0.95;
    else if (it.t === 'lake' && h < WL + 0.08) d = hyp(it.x - p.x, it.z - p.z) / (it.r * 1.25);
    else if (it.t === 'platz') d = hyp(it.x - p.x, it.z - p.z) / it.r;
    else if (it.t === 'hill' && hills && h > WL) d = 0.4 + hyp(it.x - p.x, it.z - p.z) / it.r;
    if (d < 1 && (!b || d < b.d)) b = { d, it };
  }
  return b?.it || null;
}
