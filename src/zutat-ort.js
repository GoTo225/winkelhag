// Detailmodus, die Stellen: Strahlen auf das fertige Modell und daraus der Platz für ein Teil an Wand, Dach, First oder Boden.
// Alles hier rechnet nur mit fertigen Modellen und ruhigem Gelände. Gleiches Modell, gleicher Platz: die Reihenfolge der Flächen
// im Index (lod.js sortiert sie um) spielt keine Rolle.
import { WL } from './shade.js';
import { Frame } from './geo.js';
import { clamp, hyp, TAU } from './util.js';
import { TEILE } from './extra.js';
const ZELLE = 0.6,
  QUER = [-0.4, -0.2, 0, 0.2, 0.4],
  RA = new WeakMap(); // Geometrie -> Raster
// ---------- Strahlen ----------
// Flächen nach Würfeln sortiert. Laub, Stoff und Feuer zählen nicht, daran hängt man nichts auf
// g.roh = {P, N, L, z}: rohe Vierecke eines G (umbau-loch.js), ohne Kopie. L: welche davon zählen, z: Zahlen je Normale
function raster(g) {
  let r = RA.get(g);
  if (r) return r;
  const { roh } = g,
    P = roh ? roh.P : g.attributes.position.array,
    N = roh ? roh.N : g.attributes.normal.array,
    A = roh ? null : g.attributes.aP.array,
    n = g.userData.n,
    b = g.boundingBox,
    { x: bx, y: by, z: bz } = b.min,
    cs = Math.max(ZELLE, (b.max.x - bx) / 100, (b.max.z - bz) / 100),
    nx = Math.max(1, Math.ceil((b.max.x - bx) / cs)),
    nz = Math.max(1, Math.ceil((b.max.z - bz) / cs)),
    ny = Math.max(1, Math.ceil((b.max.y - by) / cs)),
    m = roh ? P.length / 12 : n,
    Y = new Float32Array(m * 2),
    Z = new Int16Array(n * 6),
    st = new Uint32Array(nx * nz * ny + 1),
    c = (v, m) => ((v = (v / cs) | 0), v < 0 ? 0 : v >= m ? m - 1 : v);
  for (let e = 0, a = 0; e < n; e++, a += 6) {
    const q = roh ? roh.L[e] : e;
    if (A && A[q * 16 + 3] >= 8191) {
      Z[a] = -1;
      continue;
    }
    const o = q * 12;
    let x0 = P[o],
      x1 = x0,
      y0 = P[o + 1],
      y1 = y0,
      z0 = P[o + 2],
      z1 = z0;
    for (let i = o + 3; i < o + 12; i += 3) {
      const x = P[i],
        y = P[i + 1],
        z = P[i + 2];
      if (x < x0) x0 = x;
      else if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      else if (y > y1) y1 = y;
      if (z < z0) z0 = z;
      else if (z > z1) z1 = z;
    }
    Y[q * 2] = y0;
    Y[q * 2 + 1] = y1;
    const i0 = (Z[a] = c(x0 - bx, nx)),
      i1 = (Z[a + 1] = c(x1 - bx, nx)),
      j0 = (Z[a + 2] = c(z0 - bz, nz)),
      j1 = (Z[a + 3] = c(z1 - bz, nz)),
      l0 = (Z[a + 4] = c(y0 - by, ny)),
      l1 = (Z[a + 5] = c(y1 - by, ny));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let l = l0, k = (j * nx + i) * ny + 1; l <= l1; l++) st[k + l]++;
  }
  for (let i = 1; i < st.length; i++) st[i] += st[i - 1];
  const L = new Uint32Array(st[st.length - 1]),
    p = st.slice();
  for (let e = 0, a = 0; e < n; e++, a += 6) {
    if (Z[a] < 0) continue;
    const q = roh ? roh.L[e] : e,
      i0 = Z[a],
      i1 = Z[a + 1],
      j1 = Z[a + 3],
      l0 = Z[a + 4],
      l1 = Z[a + 5];
    for (let j = Z[a + 2]; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let l = l0, k = (j * nx + i) * ny; l <= l1; l++) L[p[k + l]++] = q;
  }
  RA.set(g, (r = { g, P, N, zn: roh ? roh.z : 16, b, cs, nx, nz, ny, Y, st, L, mal: new Uint32Array(m), nr: 0 }));
  return r;
}
// Dreieck a, b, c der Fläche ab Ecke o, sonst -1
function drei(P, a, b, c, ox, oy, oz, dx, dy, dz) {
  const ax = P[a],
    ay = P[a + 1],
    az = P[a + 2],
    ux = P[b] - ax,
    uy = P[b + 1] - ay,
    uz = P[b + 2] - az,
    vx = P[c] - ax,
    vy = P[c + 1] - ay,
    vz = P[c + 2] - az,
    px = dy * vz - dz * vy,
    py = dz * vx - dx * vz,
    pz = dx * vy - dy * vx,
    D = ux * px + uy * py + uz * pz;
  if (D < 1e-10 && D > -1e-10) return -1;
  const k = 1 / D,
    tx = ox - ax,
    ty = oy - ay,
    tz = oz - az,
    s = (tx * px + ty * py + tz * pz) * k;
  if (s < -1e-5 || s > 1.00001) return -1;
  const qx = ty * uz - tz * uy,
    qy = tz * ux - tx * uz,
    qz = tx * uy - ty * ux,
    t = (dx * qx + dy * qy + dz * qz) * k;
  if (t < -1e-5 || s + t > 1.00001) return -1;
  return (vx * qx + vy * qy + vz * qz) * k;
}
// Nächster Treffer im Raster r, der besser ist als best. alle: sammelt jeden
function durch(g, o, d, tm, vorn, best, alle) {
  const b = g.boundingBox,
    [ox, oy, oz] = o,
    [dx, dy, dz] = d;
  let t0 = 0,
    t1 = best ? best.t : tm;
  for (let i = 0; i < 3; i++) {
    const lo = (i ? (i < 2 ? b.min.y : b.min.z) : b.min.x) - 0.01,
      hi = (i ? (i < 2 ? b.max.y : b.max.z) : b.max.x) + 0.01;
    if (Math.abs(d[i]) < 1e-9) {
      if (o[i] < lo || o[i] > hi) return best;
      continue;
    }
    const p = (lo - o[i]) / d[i],
      q = (hi - o[i]) / d[i];
    t0 = Math.max(t0, Math.min(p, q));
    t1 = Math.min(t1, Math.max(p, q));
  }
  if (t0 > t1) return best;
  const r = raster(g),
    { cs, nx, nz, ny, P, N, zn, Y, st, L } = r,
    nr = ++r.nr,
    x = ox + dx * t0 - b.min.x,
    z = oz + dz * t0 - b.min.z;
  let i = clamp(Math.floor(x / cs), 0, nx - 1),
    j = clamp(Math.floor(z / cs), 0, nz - 1),
    t = t0;
  const si = dx > 1e-9 ? 1 : dx < -1e-9 ? -1 : 0,
    sj = dz > 1e-9 ? 1 : dz < -1e-9 ? -1 : 0;
  let ti = si ? ((i + (si > 0)) * cs + b.min.x - ox) / dx : Infinity,
    tj = sj ? ((j + (sj > 0)) * cs + b.min.z - oz) / dz : Infinity;
  for (;;) {
    const te = Math.min(ti, tj, t1),
      ya = oy + dy * t,
      yb = oy + dy * te,
      y0 = Math.min(ya, yb) - 0.01,
      y1 = Math.max(ya, yb) + 0.01,
      c = (j * nx + i) * ny,
      e1 = st[c + clamp(Math.floor((y1 - b.min.y) / cs), 0, ny - 1) + 1];
    // die Stockwerke eines Feldes liegen hintereinander
    for (let e = st[c + clamp(Math.floor((y0 - b.min.y) / cs), 0, ny - 1)]; e < e1; e++) {
      const q = L[e];
      if (Y[q * 2] > y1 || Y[q * 2 + 1] < y0 || r.mal[q] === nr) continue;
      const m = q * zn,
        f = N[m] * dx + N[m + 1] * dy + N[m + 2] * dz;
      if (vorn && f >= 0) continue;
      const a = q * 12;
      let h = drei(P, a, a + 3, a + 6, ox, oy, oz, dx, dy, dz);
      if (h < 0) h = drei(P, a, a + 6, a + 9, ox, oy, oz, dx, dy, dz);
      if (h < 0 || h > tm) continue;
      r.mal[q] = nr;
      if (alle) alle.push({ t: h, q, r });
      // gleich weit weg: immer dieselbe Fläche, egal wie der Index sortiert ist
      else if (!best || h < best.t - 1e-5 || (h < best.t + 1e-5 && best.r === r && q < best.q)) best = { t: h, q, r };
    }
    if (te >= t1 || (best && !alle && best.t < te)) return best;
    t = te;
    if (ti < tj) {
      i += si;
      ti += cs / Math.abs(dx);
      if (i < 0 || i >= nx) return best;
    } else {
      j += sj;
      tj += cs / Math.abs(dz);
      if (j < 0 || j >= nz) return best;
    }
  }
}
const richtung = (h) => {
  const m = h.q * h.r.zn,
    [x, y, z] = [h.r.N[m], h.r.N[m + 1], h.r.N[m + 2]],
    l = hyp(x, y, z) || 1;
  h.n = [x / l, y / l, z / l];
  return h;
};
// Ein Raster auf Vorrat, eins je Bild, damit der erste Strahl nicht stockt
export const vorrat = (S) => {
  const g = S.K.find((g) => !RA.has(g));
  if (g) raster(g);
};
// Nächster Treffer: {t, n, q} oder null. vorn: nur Flächen, die herschauen
export function strahl(S, o, d, tm = 200, vorn = true) {
  let b = null;
  for (const g of S.K) b = durch(g, o, d, tm, vorn, b, null);
  return b && richtung(b);
}
const alleTreffer = (S, o, d, tm) => {
  const l = [];
  for (const g of S.K) durch(g, o, d, tm, true, null, l);
  return l.sort((a, b) => a.t - b.t || a.q - b.q).map(richtung);
};
const plus = (p, d, t) => [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  norm = (v) => {
    const l = hyp(...v) || 1;
    return v.map((x) => x / l);
  },
  r3 = (v) => Math.round(v * 1000) / 1000 || 0;
export { plus, dot };
// ---------- Das Ding ----------
// Ursprung, von dem aus die Teile gemessen sind: Mitte des Dings, bei Linien ihr erster Punkt
export function ursprung(W, it) {
  if (it.pts) return new Frame(it.pts[0][0], W.T.hz(it.pts[0][0], it.pts[0][1]), it.pts[0][1], 0);
  return new Frame(it.x, TEILE[it.t] ? W.T.hz(it.x, it.z) : (W.M.get(it.id)?.y0 ?? W.T.h(it.x, it.z)), it.z, it.rot || 0);
}
// Alle Bauwerke der Welt, aus denen das Ding besteht
// Was die Stadtmauer an ein Haus anbaut, gehört zu seiner Oberfläche. virt wird bei jeder Änderung neu angelegt
const SCHALE = new WeakMap();
export function schale(W, id) {
  let m = SCHALE.get(W.virt);
  if (!m) {
    SCHALE.set(W.virt, (m = new Map()));
    for (const p of W.virt.values()) if (p.hid !== undefined) (m.get(p.hid) || m.set(p.hid, []).get(p.hid)).push(p.id);
  }
  return m.get(id) || [];
}
export const bauten = (W, it) => (TEILE[it.t] ? [...W.virt.values()].filter((p) => p.of === it.id).map((p) => p.id) : [it.id]).flatMap((id) => [id, ...schale(W, id)]).map((id) => W.M.get(id)).filter(Boolean);
export function szene(W, it) {
  const K = bauten(W, it)
      .map((n) => n.mesh?.geometry)
      .filter((g) => g?.attributes.aP),
    b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const { boundingBox: q } of K) {
    b[0] = Math.min(b[0], q.min.x);
    b[1] = Math.min(b[1], q.min.y);
    b[2] = Math.min(b[2], q.min.z);
    b[3] = Math.max(b[3], q.max.x);
    b[4] = Math.max(b[4], q.max.y);
    b[5] = Math.max(b[5], q.max.z);
  }
  return { W, it, K, b, F: ursprung(W, it) };
}
export const hin = (F, n) => [n[0] * F.c + n[2] * F.s, n[1], -n[0] * F.s + n[2] * F.c];
const zurueck = (F, x, z) => [x * F.c - z * F.s, x * F.s + z * F.c];
// Platz in das Teil schreiben, gemessen vom Gebäude aus
export function merken(S, z, s) {
  const F = S.F,
    p = zurueck(F, s.p[0] - F.x, s.p[2] - F.z),
    n = zurueck(F, s.n[0], s.n[2]);
  const { rd, ...o } = z;
  return { ...o, p: [r3(p[0]), r3(s.p[1] - F.y), r3(p[1])], n: [r3(n[0]), r3(s.n[1]), r3(n[1])], ...(s.rund ? { rd: s.rund } : {}) };
}
// Das Gebäude wurde anders aufgezogen (s vorher, it jetzt): was nicht mitwandert, bleibt in der Welt stehen, wo es ist
export function halten(it, s) {
  const off = s.um?.off?.length && s.um.off; // Öffnungen in der Wand ebenso
  if (!s.zu?.length && !off) return;
  const f = (i) => (i.pts ? { x: i.pts[0][0], z: i.pts[0][1], c: 1, s: 0 } : { x: i.x, z: i.z, c: Math.cos(i.rot || 0), s: Math.sin(i.rot || 0) }),
    a = f(s),
    b = f(it),
    ganz = it.pts ? it.pts.length === s.pts.length && it.pts.every((p, i) => Math.abs(p[0] - s.pts[i][0] - b.x + a.x) + Math.abs(p[1] - s.pts[i][1] - b.z + a.z) < 1e-6) : it.w === s.w && it.d === s.d && it.r === s.r;
  if (ganz) {
    if (s.zu) it.zu = s.zu;
    if (off) it.um = s.um;
    return;
  }
  const mit = (z) => {
    const w = hin(a, z.p),
      p = zurueck(b, w[0] + a.x - b.x, w[2] + a.z - b.z);
    return { ...z, p: [r3(p[0]), z.p[1], r3(p[1])] };
  };
  if (s.zu) it.zu = s.zu.map(mit);
  if (off) it.um = { ...s.um, off: off.map(mit) };
}
// Nur, was höchstens R von p entfernt ist, das spart bei Burgen die meisten Strahlen
const um = (S, p, R) => ({
  ...S,
  K: S.K.filter(({ boundingBox: { min: a, max: b } }) => p[0] > a.x - R && p[0] < b.x + R && p[1] > a.y - R && p[1] < b.y + R && p[2] > a.z - R && p[2] < b.z + R),
});
// ---------- Boden ----------
// Höchste Standfläche nicht über y: Wiese, Weg, Podest oder Wehrgang
export function boden(S, x, y, z) {
  const T = S.W.T,
    e = T.h(x, z);
  let b = { y: e, erde: true };
  for (const h of alleTreffer(S, [x, y + 0.5, z], [0, -1, 0], Math.max(1, y + 1 - e))) if (h.n[1] > 0.88 && y + 0.5 - h.t > b.y) b = { y: y + 0.5 - h.t, erde: false };
  return b;
}
// Steht der Punkt im Haus? Dach darüber und ringsum Wände
function drin(S, x, y, z) {
  if (!strahl(S, [x, y + 0.6, z], [0, 1, 0], 60, false)) return false;
  let n = 0;
  for (let i = 0; i < 8; i++) if (strahl(S, [x, y + 0.6, z], [Math.sin((i * TAU) / 8 + 0.1), 0, Math.cos((i * TAU) / 8 + 0.1)], 40, false)) n++;
  return n > 6;
}
// ---------- Flächen ----------
// Ausgleichsebene um P: Balken, Ziegel und Fugen mitteln sich heraus
function flaeche(S, P, N) {
  const U = norm(Math.abs(N[1]) > 0.999 ? [1, 0, 0] : [N[2], 0, -N[0]]),
    V = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]],
    l = [];
  for (const a of QUER)
    for (const b of QUER) {
      const h = strahl(S, plus(plus(plus(P, U, a), V, b), N, 0.7), N.map((v) => -v), 1.5);
      if (h && dot(h.n, N) > 0.5) l.push([a, b, 0.7 - h.t]);
    }
  if (l.length < 9) return null;
  const m = l.map((q) => q[2]).sort((a, b) => a - b)[l.length >> 1],
    g = l.filter((q) => Math.abs(q[2] - m) < 0.15);
  if (g.length < 9) return null;
  // kleinste Quadrate: e = k + a * u + b * v
  let [n, sa, sb, se, aa, bb, ab, ae, be] = [g.length, 0, 0, 0, 0, 0, 0, 0, 0];
  for (const [a, b, e] of g) {
    sa += a;
    sb += b;
    se += e;
    aa += a * a;
    bb += b * b;
    ab += a * b;
    ae += a * e;
    be += b * e;
  }
  aa -= (sa * sa) / n;
  bb -= (sb * sb) / n;
  ab -= (sa * sb) / n;
  ae -= (sa * se) / n;
  be -= (sb * se) / n;
  const D = aa * bb - ab * ab;
  let u = 0,
    v = 0;
  if (D > 1e-4) {
    u = clamp((ae * bb - be * ab) / D, -0.5, 0.5);
    v = clamp((be * aa - ae * ab) / D, -0.5, 0.5);
  }
  const k = (se - u * sa - v * sb) / n,
    // lieber auf den Balken als dahinter
    vor = g.map((q) => q[2] - k - u * q[0] - v * q[1]).sort((a, b) => a - b)[(g.length * 0.7) | 0];
  return { p: plus(P, N, k + vor), n: norm([0, 1, 2].map((i) => N[i] - U[i] * u - V[i] * v)) };
}
// Kanten des Dachs: höchste Stelle quer zu N bei (x, z). Liefert die nächste mit Gefälle nach beiden Seiten
function firstBei(S, x, z, N, R) {
  const top = S.b[4] + 1,
    s = 0.12,
    m = Math.ceil(R / s),
    h = (u, w = 0) => {
      const k = strahl(S, [x + N[0] * u + N[2] * w, top, z + N[2] * u - N[0] * w], [0, -1, 0], 300);
      return k && { y: top - k.t, n: k.n };
    },
    L = [];
  for (let i = -m - 5; i <= m + 5; i++) L.push(h(i * s));
  let best = null;
  for (let i = 5; i < L.length - 5; i++) {
    const c = L[i];
    if (!c || !L[i - 1] || !L[i + 1] || L[i - 1].y > c.y || L[i + 1].y > c.y) continue;
    const flanke = (e) => [4, 5].map((k) => L[i + e * k]).find((q) => q && q.y < c.y - 0.08 && q.n[1] > 0.1 && q.n[1] < 0.985 && (q.n[0] * N[0] + q.n[2] * N[2]) * e > 0.12),
      a = flanke(-1),
      b = flanke(1);
    if (!a || !b) continue;
    const u = (i - m - 5) * s;
    if (best && Math.abs(best.u) <= Math.abs(u)) continue;
    // Mitte der Firstziegel
    let [p, q] = [u, u];
    for (let k = 1; k < 9; k++) {
      if (p === u - (k - 1) * 0.03 && (h(u - k * 0.03)?.y ?? -99) > c.y - 0.05) p = u - k * 0.03;
      if (q === u + (k - 1) * 0.03 && (h(u + k * 0.03)?.y ?? -99) > c.y - 0.05) q = u + k * 0.03;
    }
    best = { u, m: (p + q) / 2, y: c.y, neig: Math.acos(b.n[1]) };
  }
  if (!best) return null;
  const at = (w) => [x + N[0] * best.m + N[2] * w, z + N[2] * best.m - N[0] * w];
  let w = 0;
  // Spitze eines Turms: auch längs bergauf
  for (let i = 0, d = 0.24; i < 30 && d > 0.02; i++) {
    const y0 = h(best.m, w)?.y ?? -99,
      g = [-d, d].map((e) => h(best.m, w + e)?.y ?? -99),
      e = g[0] > g[1] ? 0 : 1;
    if (g[e] > y0 + d * 0.12) w += e ? d : -d;
    else d /= 2;
    if (Math.abs(w) > R) return null;
  }
  const p = at(w);
  return { p: [p[0], (h(best.m, w)?.y ?? best.y) - 0.03, p[1]], neig: best.neig };
}
// Runde Wand? Aus den Richtungen der Steine quer zu N der Halbmesser, aus ihrer Tiefe der Beweis. Liefert {R, p, n} auf
// dem Kreis vor P oder null. Gerade Wände und Ecken von Vielecken fallen durch und behalten ihre Ebene. Stört hier ein
// Fenster oder eine Laterne, gilt die Rundung ein Stück darüber oder darunter
export function rundung(S, P, N) {
  for (const y of [0, 0.9, -0.9, 1.7]) {
    const q = kreis(S, plus(P, [0, 1, 0], y), N);
    if (q === 0) return null;
    if (q) return (q.p[1] = P[1]), q;
  }
  return null;
}
const BREIT = [-0.8, -0.65, -0.5, -0.35, -0.2, 0, 0.2, 0.35, 0.5, 0.65, 0.8];
// 0: gerade, null: unklar
function kreis(S, P, N) {
  const U = [N[2], 0, -N[0]],
    ab = N.map((v) => -v),
    h = (u, v) => {
      const o = plus(plus(P, U, u), N, 0.7);
      o[1] += v;
      const k = strahl(S, o, ab, 2.2);
      return k && dot(k.n, N) > 0.2 && Math.abs(k.n[1]) < 0.35 ? [u, 0.7 - k.t, dot(k.n, U) / hyp(k.n[0], k.n[2])] : null;
    },
    mitte = (l) => l.sort((a, b) => a - b)[l.length >> 1];
  // Drehung der Steine je Meter zur Seite, der mittlere Wert vieler Paare: ein schiefer Stein zählt nicht
  const steig = (l, d) => {
    const st = [];
    for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) if (Math.abs(l[i][0] - l[j][0]) > d) st.push((l[i][2] - l[j][2]) / (l[i][0] - l[j][0]));
    return st.length ? mitte(st) : 0;
  };
  // erst grob: gerade Wände kosten nur wenige Strahlen
  const dreh = (e) => mitte([-0.3, 0, 0.3].flatMap((v) => [0.5, 0.65, 0.8].map((u) => h(u * e, v)?.[2])).filter((v) => v !== undefined));
  if (!(dreh(1) - dreh(-1) > 0.12)) return 0;
  const l = [];
  for (const v of [-0.55, -0.37, -0.18, 0, 0.18, 0.37, 0.55]) for (const u of BREIT) {
    const q = h(u, v);
    if (q) l.push(q);
  }
  if (l.length < 40) return null;
  const k = steig(l, 0.5),
    R = Math.round(20 / k) / 20;
  if (!(R > 0.85 && R < 9)) return null;
  // an der Ecke eines Vielecks dreht sich alles auf einmal, links und rechts davon nichts
  for (const e of [-1, 1]) if (steig(l.filter((q) => q[0] * e >= 0), 0.3) < k * 0.3) return null;
  const u0 = mitte(l.map((q) => q[0] - q[2] * R)),
    tief = l.map((q) => q[1] - Math.sqrt(Math.max(0, R * R - (q[0] - u0) ** 2))),
    m = mitte([...tief]),
    g = tief.filter((t) => Math.abs(t - m) < 0.11).sort((a, b) => a - b),
    w = g[(g.length * 0.7) | 0], // lieber auf den Steinen als dahinter
    s = -u0 / R,
    c = Math.sqrt(1 - s * s),
    n = [N[0] * c + U[0] * s, 0, N[2] * c + U[2] * s];
  if (Math.abs(u0) > R * 0.6 || g.length < l.length * 0.7) return null;
  return { R, n, p: plus(plus(plus(P, U, u0), N, w), n, R) };
}
// Dasselbe Teil noch einmal an derselben Stelle: zwei Klicks kurz nacheinander setzen es sonst doppelt, und man sieht nur eins
export const doppelt = (a, b) => a.k === b.k && Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]) < 0.25 && (!a.n || !b.n || a.n[0] * b.n[0] + a.n[1] * b.n[1] + a.n[2] * b.n[2] > 0.9);
// Punkt auf der Wand, x quer und y hoch ab dem Platz s, samt Richtung. Auf runden Wänden um den Turm herum
const wandort = (s, x, y) => {
  if (!s.rund) return { p: s.f.p(x, y, 0), n: s.n };
  const t = x / s.rund,
    a = Math.sin(t),
    b = Math.cos(t);
  return { p: s.f.p(a * s.rund, y, (b - 1) * s.rund), n: [s.n[0] * b + s.f.c * a, 0, s.n[2] * b - s.f.s * a] };
};
// ---------- Platz für ein Teil ----------
// M = {x0, x1, y0, y1, z0, z1} Maße des Teils in seinem Rahmen. Liefert {f, p, n, neig} oder null
// rund: gemerkter Halbmesser eines Teils, das hier schon saß. Ist die Wand noch dieselbe, bleibt es genau da
export function platz(S, ort, M, P, N, a = 0, rund = 0) {
  if (ort === 'boden') {
    const b = boden(S, P[0], P[1], P[2]);
    if (b.erde && b.y < WL + 0.02) return null;
    if (drin(S, P[0], b.y, P[2])) return null;
    const f = new Frame(P[0], b.y, P[2], S.F.r + a);
    for (const u of [M.x0, M.x1]) for (const v of [M.z0, M.z1]) {
      const p = f.p(u * 0.7, 0, v * 0.7);
      if (Math.abs(boden(S, p[0], b.y, p[2]).y - b.y) > 0.55) return null;
      // nicht durch die Wand
      const d = norm([p[0] - f.x, 0, p[2] - f.z]),
        l = hyp(p[0] - f.x, p[2] - f.z),
        h = l > 0.05 && strahl(S, [f.x, b.y + 0.35, f.z], d, l);
      if (h && Math.abs(h.n[1]) < 0.4) return null;
    }
    return { f, p: [P[0], b.y, P[2]], n: [0, 1, 0], neig: 0, erde: b.erde };
  }
  if (ort === 'first') {
    const n = norm([N[0], 0, N[2]]),
      q = firstBei(S, P[0], P[2], n, 5);
    return q && { f: new Frame(...q.p, Math.atan2(n[0], n[2])), p: q.p, n, neig: q.neig };
  }
  // an der Linie entlang der Flächenrichtung liegt die neue Wand, auch wenn das Haus gewachsen ist
  const W = 12,
    l = alleTreffer(S, plus(P, N, W), N.map((v) => -v), 2 * W)
      .filter((h) => dot(h.n, N) > 0.5)
      .sort((x, y) => Math.abs(x.t - W) - Math.abs(y.t - W) || x.q - y.q),
    war = [];
  for (const h of l) {
    if (war.some((t) => Math.abs(t - h.t) < 0.3)) continue;
    if (war.push(h.t) > 4) break;
    const o = plus(P, N, W - h.t),
      U = um(S, o, 2 + Math.max(M.x1 - M.x0, M.y1 - M.y0)),
      q = flaeche(U, o, N);
    if (!q) continue;
    if (ort === 'wand' ? Math.abs(q.n[1]) > 0.32 : q.n[1] < 0.1 || q.n[1] > 0.975) continue;
    const n = ort === 'wand' ? norm([q.n[0], 0, q.n[2]]) : q.n,
      f = new Frame(...q.p, Math.atan2(n[0], n[2])),
      s = { f, p: q.p, n, neig: Math.acos(clamp(q.n[1], 0, 1)) },
      rd = ort === 'wand' && rundung(U, q.p, n);
    if (rd) {
      const alt = rund && Math.abs(rd.R - rund) < rund * 0.35 && dot(rd.n, N) > 0.85 && hyp(rd.p[0] - P[0], rd.p[2] - P[2]) < 0.3 ? { R: rund, p: P, n: N } : rd;
      s.treu = alt !== rd; // schon einmal für gut befunden, ein Grenzfall darf nicht kippen
      Object.assign(s, { rund: alt.R, p: alt.p, n: alt.n, f: new Frame(...alt.p, Math.atan2(alt.n[0], alt.n[2])) });
    }
    // nicht an die Innenseite einer Mauer
    const v = plus(s.p, s.n, 0.5);
    // frei: ob es hier hält, prüft der Aufrufer selbst (umbau-loch.js)
    if ((M.frei || haelt(U, ort, M, s)) && !(ort === 'wand' && drin(S, v[0], v[1], v[2]))) return s;
  }
  return null;
}
// Liegt die Fläche s (Rahmen) an Stelle quer u, hoch v noch da?
const da = (S, s, p, tol = 0.3, wand = false, n = s.n) => {
  const h = strahl(S, plus(p, n, 0.6), n.map((v) => -v), 0.6 + tol);
  // nicht hinter eine Traufe oder in einen Erker
  if (wand && strahl(S, plus(p, n, 0.35), n, 1.3, false)) return false;
  return !!h && h.t > 0.6 - tol && dot(h.n, n) > 0.3 && !(wand && Math.abs(h.n[1]) > 0.45);
};
function haelt(S, ort, M, s) {
  let n = 0,
    k = 0,
    oben = 0;
  const w = (M.x1 - M.x0) * 0.42,
    x = (M.x0 + M.x1) / 2;
  if (ort === 'dach') {
    const hang = [s.f.s * Math.cos(s.neig), -Math.sin(s.neig), s.f.c * Math.cos(s.neig)];
    for (const i of [-1, 0, 1]) for (const j of [-0.3, 0.3]) {
      n++;
      if (da(S, s, plus(s.f.p(x + i * w, 0, 0), hang, j))) k++;
    }
    return k > 4;
  }
  if (w > s.rund * 1.1) return false; // zu breit für diesen Turm
  for (const i of [-1, 0, 1])
    for (const j of [0.1, 0.5, 0.97]) {
      const { p, n: q } = wandort(s, x + i * w, M.y0 + (M.y1 - M.y0) * j),
        v = plus(p, q, 0.3);
      if (p[1] < S.W.T.h(v[0], v[2]) + 0.03) continue;
      n++;
      if (!da(S, s, p, 0.3, true, q)) continue;
      k++;
      if (j > 0.8) oben++;
    }
  // oben darf das Teil nicht durch die Traufe oder in einen Erker stoßen
  const h = M.y1 - M.y0;
  for (const i of [-1, 0, 1]) {
    const { p, n: q } = wandort(s, x + i * w, M.y0 + h * 0.3);
    if (h > 0.5 && strahl(S, plus(p, q, 0.4), [0, 1, 0], h * 0.68, false)) return false;
  }
  return n > 2 && k >= n * (s.treu ? 0.5 : 0.65) && oben > (s.treu ? 0 : 1);
}
// Stellen der Art ort im Umkreis R um P, die nächste zuerst: [Punkt, Richtung]
export function stellen(S, ort, P, R, step, auge = null) {
  const o = [],
    m = Math.ceil(R / step),
    merk = (p, n) => o.push([hyp(p[0] - P[0], p[1] - P[1], p[2] - P[2]), p, n]),
    dreh = (u, w) => hin(S.F, [u, 0, w]);
  if (ort === 'wand') {
    const [cy0, cy1] = [Math.max(P[1] - R, S.b[1]), Math.min(P[1] + R, S.b[4])];
    for (const d of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const n = dreh(...d);
      if (auge && dot(n, auge) > -0.2) continue;
      for (let i = -m; i <= m; i++)
        for (let y = cy0 + step / 2; y < cy1; y += step) {
          const h = strahl(S, [P[0] + n[0] * R * 1.4 + n[2] * i * step, y, P[2] + n[2] * R * 1.4 - n[0] * i * step], n.map((v) => -v), R * 2.8);
          if (h && Math.abs(h.n[1]) < 0.3) merk([P[0] + n[0] * (R * 1.4 - h.t) + n[2] * i * step, y, P[2] + n[2] * (R * 1.4 - h.t) - n[0] * i * step], norm([h.n[0], 0, h.n[2]]));
        }
    }
  } else
    for (let i = -m; i <= m; i++)
      for (let j = -m; j <= m; j++) {
        const d = dreh(i * step, j * step),
          x = P[0] + d[0],
          z = P[2] + d[2];
        if (ort === 'boden') {
          merk([x, boden(S, x, P[1], z).y, z], [0, 1, 0]);
          continue;
        }
        const t = S.b[4] + 1,
          h = strahl(S, [x, t, z], [0, -1, 0], 300);
        if (h && h.n[1] > 0.1 && h.n[1] < 0.97 && !(auge && dot(h.n, auge) > 0.2)) merk([x, t - h.t, z], ort === 'first' ? norm([h.n[0], 0, h.n[2]]) : h.n);
      }
  return o.sort((a, b) => a[0] - b[0]);
}
// Platz eines gespeicherten Teils, sonst die nächste passende Stelle, sonst null
export function sitz(S, ort, M, z) {
  if (!S.K.length) return null;
  const P = plus(S.F.p(z.p[0], z.p[1], z.p[2]), [0, 0, 0], 0),
    N = norm(hin(S.F, z.n)),
    s = platz(S, ort, M, P, N, z.a, z.rd);
  if (s) return s;
  let k = 0;
  for (const [, p, n] of stellen(S, ort, P, 5, 0.5)) {
    if (ort !== 'boden' && dot(n, N) < 0.3) continue;
    const q = platz(S, ort, M, p, n, z.a);
    if (q) return q;
    if (++k > 40) break;
  }
  return null;
}
// Sieht die Kamera bei o das Teil?
const sichtbar = (S, ort, M, s, o) => {
  const p = plus(s.f.p(0, ort === 'wand' ? (M.y0 + M.y1) / 2 : 0.4, 0), s.n, 0.35),
    l = hyp(p[0] - o[0], p[1] - o[1], p[2] - o[2]);
  return !strahl(S, o, [0, 1, 2].map((i) => (p[i] - o[i]) / l), l - 0.05);
};
// ---------- Unter dem Zeiger ----------
// o, d: Strahl der Kamera. bodenP: Stelle auf der Wiese oder null. Liefert den Platz oder {nein: 1}, null heißt zu weit weg
export function unterZeiger(S, ort, M, o, d, bodenP, a) {
  let b = strahl(S, o, d, 400);
  const tb = bodenP ? hyp(bodenP[0] - o[0], bodenP[1] - o[1], bodenP[2] - o[2]) : Infinity;
  if (b && b.t > tb + 0.05) b = null;
  const P = b ? plus(o, d, b.t) : bodenP;
  if (!P) return null;
  const weg = hyp(Math.max(S.b[0] - P[0], 0, P[0] - S.b[3]), Math.max(S.b[2] - P[2], 0, P[2] - S.b[5]));
  if (weg > (ort === 'boden' ? 9 : 2.5)) return null;
  let N = null;
  if (b) {
    // Mehrheit rund um den Zeiger, damit Balken und Fugen nicht stören
    const U = norm([d[2], 0, -d[0]]),
      V = [d[1] * U[2] - d[2] * U[1], d[2] * U[0] - d[0] * U[2], d[0] * U[1] - d[1] * U[0]],
      l = [b.n, b.n];
    for (let i = 0; i < 12; i++) {
      const r = i % 2 ? 0.34 : 0.16,
        h = strahl(S, plus(plus(o, U, Math.sin((i * TAU) / 12) * r), V, Math.cos((i * TAU) / 12) * r), d, b.t + 1.5);
      if (h && h.t > b.t - 1.5) l.push(h.n);
    }
    let best = [];
    for (const n of l) {
      const g = l.filter((q) => dot(q, n) > 0.92);
      if (g.length > best.length) best = g;
    }
    N = norm([0, 1, 2].map((i) => best.reduce((s, n) => s + n[i], 0)));
  }
  if (ort === 'boden') {
    // an der Wand: davor abstellen
    const q = !b ? P : N[1] > 0.6 && N[1] > 0.85 ? P : plus(P, norm([N[0], 0, N[2]]), Math.abs(M.z0) + 0.05),
      s = (!b || N[1] > 0.85 || Math.abs(N[1]) < 0.35) && platz(S, ort, M, [q[0], b && N[1] < 0.85 ? Math.max(S.F.y, S.W.T.h(q[0], q[2])) + 0.3 : q[1], q[2]], [0, 1, 0], a);
    if (s) return s;
  } else if (b) {
    if (ort === 'wand' && Math.abs(N[1]) < 0.32) {
      // die Mitte des Teils liegt unter dem Zeiger
      const n = norm([N[0], 0, N[2]]);
      for (const [u, v] of [[0, 0], [0, -0.45], [0, -0.9], [0, 0.45], [0.5, 0], [-0.5, 0], [0, -1.4], [0.5, -0.7], [-0.5, -0.7]]) {
        const s = platz(S, ort, M, [P[0] + n[2] * u, P[1] + v - (M.y0 + M.y1) / 2, P[2] - n[0] * u], n);
        if (s) return s;
      }
    }
    if (ort !== 'wand' && N[1] > 0.1 && N[1] < 0.97) {
      const s = platz(S, ort, M, P, N);
      if (s) return s;
    }
  }
  let k = 0;
  const mitte = ort === 'wand' ? (M.y0 + M.y1) / 2 : 0;
  for (const [, p, n] of stellen(S, ort, [P[0], P[1] - mitte, P[2]], 4, 0.8, ort === 'boden' ? null : d)) {
    if (!sichtbar(S, ort, M, { f: new Frame(...p, Math.atan2(n[0], n[2])), n }, o)) continue;
    const s = platz(S, ort, M, p, n, a);
    if (s) return s;
    if (++k > 11) break;
  }
  return { nein: 1 };
}
// ---------- Umgebung ----------
// Platz an der Fläche nach links, rechts, oben, unten in Metern
export function weite(S, ort, M, s, max = 6) {
  if (ort === 'boden' || ort === 'first') return [max, max, max, max];
  const y = ort === 'wand' ? (M.y0 + M.y1) / 2 : 0,
    x = (M.x0 + M.x1) / 2,
    hang = ort === 'wand' ? [0, 1, 0] : [-s.f.s * Math.cos(s.neig), Math.sin(s.neig), -s.f.c * Math.cos(s.neig)],
    c = s.f.p(x, y, 0),
    // zur Seite ab der Mitte des Teils, nach oben und unten ab seinem Ursprung
    lauf = (d, c0 = c) => {
      let t = 0.3;
      while (t < max && da(S, s, plus(c0, d, t))) t += 0.3;
      return Math.min(max, t - 0.15);
    },
    q = [s.f.c, 0, -s.f.s];
  const u = s.f.p(x, ort === 'wand' ? clamp(0.15, M.y0, M.y1) : 0, 0);
  if (s.rund) {
    // zur Seite um den Turm herum, höchstens ein gutes Stück der Rundung
    const um = (e) => {
      const g = Math.min(max, s.rund * 1.2);
      let t = 0.3;
      for (; t < g; t += 0.3) {
        const o = wandort(s, x + e * t, y);
        if (!da(S, s, o.p, 0.3, false, o.n)) break;
      }
      return Math.min(g, t - 0.15);
    };
    return [um(-1), um(1), lauf(hang, u), lauf(hang.map((v) => -v), u)];
  }
  return [lauf(q.map((v) => -v)), lauf(q), lauf(hang, u), lauf(hang.map((v) => -v), u)];
}
// Wand hinter einer Stelle am Boden: {a: Richtung von ihr weg, t: Abstand, n}
export function wandNah(S, p, R = 2.2) {
  let b = null;
  for (let i = 0; i < 16; i++) {
    const g = (i / 16) * TAU + S.F.r,
      h = strahl(S, [p[0], p[1] + 0.4, p[2]], [Math.sin(g), 0, Math.cos(g)], R);
    if (h && Math.abs(h.n[1]) < 0.35 && (!b || h.t < b.t - 0.01)) b = { t: h.t, n: norm([h.n[0], 0, h.n[2]]), d: [Math.sin(g), 0, Math.cos(g)] };
  }
  if (!b) return null;
  // senkrecht gemessen
  b.t *= Math.max(0.2, -dot(b.d, b.n));
  b.a = Math.atan2(b.n[0], b.n[2]);
  return b;
}
