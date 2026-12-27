// Fassaden der Stadtbauten: große Flächen werden in ungleiche Felder geteilt, jedes Geschoss und jedes Feld bekommt andere Fenster.
// Dazu Pilaster, Friese, Balkon, Auslagen, Schmuck für Seitenwände und der hohe Sockel am Hang
import { Frame, wallMap, rectSides, M, phase } from './geo.js';
import { hex, vary, lerp, clamp, mixc, TAU } from './util.js';
import * as P from './parts.js';
import * as B2 from './build2.js';
import { mini } from './props.js';
import * as T from './rathaus-teile.js';
const { PAL, GOLD, IRON, stoneC, DARK } = P,
  { ab, vor, holz, stein, sims, LEIN, DUNKEL } = T;
// ---------- Felder ----------
// Schnitte durch eine Wand, spiegelgleich zur Mitte. Türen und Luken in extra bleiben ganz
export function felder(L, extra, r) {
  const l = L > 13.5 ? [r.r(0.15, 0.19), r.r(0.35, 0.39)] : L > 7.4 ? [r.r(0.28, 0.36)] : [],
    c = [...l, ...l.map((x) => 1 - x).reverse()].map((x) => x * L).filter((u) => !extra.some((e) => Math.abs(e.u - u) < e.w / 2 + 0.55));
  if (!l.length && L > 5.6) c.push(L * (r.is(0.5) ? 0.4 : 0.6));
  return [0, ...c.filter((u) => !extra.some((e) => Math.abs(e.u - u) < e.w / 2 + 0.55)), L];
}
// Fenster eines Felds. f: Grundmaß {w, h, v, kind}
const REIHE = {
  einzel: (l, f) => gleich(l, 1.95 + f.w * 0.2, f),
  gross: (l, f) => gleich(l, 2.7, { ...f, w: f.w * 1.35, h: f.h + 0.18, v: f.v - 0.08, mull: 1 }),
  klein: (l, f) => gleich(l, 1.55, { ...f, w: f.w * 0.72, h: f.h * 0.72, v: f.v + f.h * 0.2, mull: 0 }),
  paar: (l, f) => gruppe(l, 2.7, [-0.5, 0.5], { ...f, w: f.w * 0.72, mull: 0 }, f.w * 0.72 + 0.36),
  drei: (l, f) => gruppe(l, 4, [-1, 0, 1], { ...f, w: f.w * 0.72, mull: 0 }, f.w * 0.72 + 0.36, 0.26),
  rund: (l, f) => {
    const n = Math.max(1, Math.round(l / (1.7 * (f.dicht || 1)))),
      d = Math.min(f.w, f.h, 0.85);
    return [...Array(n)].map((_, i) => ({ u: ((i + 0.5) * l) / n, bw: l / n, ...(n > 2 && i % 2 === (n >> 1) % 2 ? { v: f.v, w: f.w, h: f.h } : { v: f.v + (f.h - d) / 2, w: d, h: d, kind: 'round' }) }));
  },
};
function gleich(l, takt, f) {
  const n = Math.max(1, Math.round(l / (takt * (f.dicht || 1)))),
    w = Math.min(f.w, l / n - 0.45);
  return [...Array(n)].map((_, i) => ({ u: ((i + 0.5) * l) / n, bw: l / n, v: f.v, w, h: f.h, mull: f.mull }));
}
function gruppe(l, takt, k, f, ab0, hoch = 0) {
  const n = Math.max(1, Math.round(l / (takt * (f.dicht || 1)))),
    b = l / n,
    a = Math.min(ab0, (b - 0.4) / k.length),
    w = Math.min(f.w, a - 0.32);
  if (w < 0.34) return gleich(l, 1.95, f);
  return [...Array(n)].flatMap((_, i) => k.map((x) => ({ u: (i + 0.5) * b + x * a, bw: a, v: f.v, w, h: f.h + (x ? 0 : hoch), mull: 0 })));
}
const FACH = { einzel: [1.6, 1], gross: [2.15, 1.35], klein: [1.35, 0.75], paar: [1.05, 0.82], drei: [1.25, 0.9], rund: [1.9, 0.8] };
// Ein Geschoss, in Felder geteilt. o wie bei geschoss, dazu R, i (Geschoss), s (Seite), cuts, typen, ms[k]: Feld k steht vor der Wand.
// Gibt die Fenster zurück
// Fachwerk ohne Fenster in jedem Gefach: jedes zweite blind, die Ränder oder die Mitte
const BLIND = [null, (b) => b % 2 > 0, (b, n) => n > 2 && (!b || b === n - 1), (b, n) => n > 2 && Math.abs(b - (n - 1) / 2) < 0.8];
export function flaeche(g, m, L, y, h, { R, i = 0, s = 0, cuts, ms, typen = ['einzel', 'gross', 'paar', 'drei', 'klein', 'rund'], extra = [], zu, ecken = 1, fen, r, ...o }) {
  const c = cuts || felder(L, extra, R(300, s)),
    n = c.length - 1,
    f = { w: 0.85, h: 1.25, v: 0.95, ...fen },
    wahl = ((g.typ ??= {})[s] ??= {}),
    fach = o.mat === 'fach' || o.mat === 'holz',
    all = [];
  g.fern = s > 0;
  for (let k = 0; k < n; k++) {
    const a = c[k],
      l = c[k + 1] - a,
      j = Math.min(k, n - 1 - k), // gespiegelt
      q = R(301, i, s, j);
    if (k === j) {
      const weg = [wahl[j], wahl[j - 1]],
        t = typen.filter((t) => !weg.includes(t) && (t !== 'drei' || l > 2.6) && (t !== 'gross' || l > 1.9));
      wahl[j] = q.p(t.length ? t : typen);
    }
    const t = wahl[j],
      ex = extra.filter((e) => e.u > a && e.u < c[k + 1]).map((e) => ({ ...e, u: e.u - a })),
      x = { ...o, r, fen: f, extra: ex, zu: zu && ((u, w) => zu(u + a, w)), ecken: ms?.[k] ? [1, 1] : ecken ? [k === 0, k === n - 1] : 0 };
    if (fach) {
      const [takt, w] = FACH[t];
      x.n = Math.max(1, Math.round(l / (takt * (f.dicht || 1))));
      x.fen = { ...f, w: f.w * w };
      if (s || (f.dicht < 1 && L > 11)) x.blind = BLIND[(R(302, s).i(4) + i + 2 * j) % 4];
      if (o.st.X) x.st = { ...o.st, bs: j % 2 ? [2, 4, 7, 10][q.i(4)] : o.st.bs };
    } else x.achsen = REIHE[t](l, f);
    for (const e of T.geschoss(g, ab(ms?.[k] || m, a), l, y, h, x)) all.push({ ...e, u: e.u + a });
  }
  g.fern = false;
  return all;
}
// ---------- Schmuck der Schauseite ----------
export function pilaster(g, m, u, y, h, st, r, art = 0, w = 0.24) {
  if (g.lo) return;
  stein(g, () => {
    const c = stoneC(r, st.lt, 0.35),
      a = w / 2;
    g.hx(m, u - a - 0.06, u + a + 0.06, y + 0.06, y + 0.3, -0.02, 0.17, c);
    if (art === 1)
      // gequadert
      for (let v = y + 0.3, k = 0; v < y + h - 0.4; v += 0.34, k++) g.brick(m, u - a - (k % 2) * 0.05, u + a + (k % 2) * 0.05, v + 0.01, Math.min(v + 0.33, y + h - 0.36), -0.02, 0.13, stoneC(r, st.lt, 0.5));
    else {
      g.hq(m, u - a, u + a, u - a + 0.02, u + a - 0.02, y + 0.3, y + h - 0.34, -0.02, 0.11, c);
      if (art === 2) g.hx(m, u - a + 0.07, u + a - 0.07, y + 0.45, y + h - 0.5, 0.1, 0.125, mixc(st.pt, st.lt, 0.35));
    }
    g.hq(m, u - a + 0.02, u + a - 0.02, u - a - 0.07, u + a + 0.07, y + h - 0.36, y + h - 0.12, -0.02, 0.12, c, 0, 0.19);
    if (art !== 1) for (const e of [-1, 1]) g.arc(m, u + e * (a + 0.01), y + h - 0.2, 0.01, 0.06, 0, TAU, 7, 0.1, 0.2, GOLD);
  });
}
// Gemaltes Band mit Leisten
export const fries = phase(function (g, m, a, b, y, st, k, h = 0.3) {
  if (g.lo) return;
  stein(g, () => {
    g.hx(m, a, b, y, y + h, -0.02, 0.1, mixc(st.pt, st.lt, 0.55));
    for (const v of [y - 0.05, y + h]) g.hx(m, a, b, v, v + 0.05, -0.02, 0.14, st.lt);
  });
  g.bild(m, a, b, y + 0.02, y + h - 0.02, 0.106, M.fries + (k % 7), st.pt);
}, 1);
// Balkon auf Konsolen, die Tür dazu setzt der Bau selbst
export function balkon(g, m, u, w, y, st, r, art = 0, tief = 0.95) {
  stein(g, () => {
    g.hx(m, u - w / 2, u + w / 2, y - 0.14, y, -0.05, tief, stoneC(r, st.lt, 0.4));
    g.hx(m, u - w / 2 + 0.08, u + w / 2 - 0.08, y - 0.24, y - 0.14, -0.05, tief - 0.1, stoneC(r, st.lt, 0.5));
    for (let i = 0, n = Math.max(1, Math.round(w / 1.1)); i <= n; i++) {
      const x = lerp(u - w / 2 + 0.2, u + w / 2 - 0.2, i / n);
      g.hq(m, x - 0.09, x + 0.09, x - 0.09, x + 0.09, y - 0.72, y - 0.24, -0.02, 0.1, stoneC(r, st.lt, 0.5), 0, tief * 0.72);
    }
  });
  if (g.lo) return;
  T.bruestung(g, m, u - w / 2 + 0.08, y, u + w / 2 - 0.08, y, tief, st, r, art, 0.8);
  for (const e of [-1, 1]) {
    const p = m.at(u + (e * w) / 2, 0, 0),
      q = m.at(u + (e * w) / 2, 0, tief - 0.1),
      z = { L: tief, at: (a, v, o) => m.at(u + e * (w / 2 - 0.08 + o), v, e > 0 ? tief - 0.12 - a : a) };
    if (p && q) T.bruestung(g, z, 0.05, y, tief - 0.15, y, 0.05, st, r, art, 0.8);
    T.pfosten(g, m, u + e * (w / 2 - 0.12), y + 0.5, tief - 0.12, 0.38, st, r, 1);
  }
}
// ---------- Auslagen ----------
const STOFF = [hex(0xc23b2e), hex(0x2f6d8f), hex(0xd9a233), hex(0x55803a), hex(0x7a4a86), hex(0xe0d3b0)],
  FRUCHT = [hex(0xd98a2b), hex(0xa8412a), hex(0xc9b037), hex(0x7f9a3a), hex(0x8a4a7a), hex(0xe6c25a)];
// Was auf dem Tisch liegt. f: Platz, k: Farbe
const WARE = {
  brezel(g, f, r) {
    for (let j = 0; j < 3; j++) g.sphere(f.p(r.r(-0.08, 0.08), 0.05 + (j > 1 ? 0.09 : 0), (j % 2) * 0.2 - 0.1), 0.13, 0.075, 0.09, vary(r, hex(0xc98842), 0.15), 0, 7, 4);
  },
  schere: (g, f, r, k) => g.tube(f.p(0, 0.09, -0.22), f.p(0, 0.09, 0.22), 0.1, k, 7),
  stiefel(g, f, r) {
    const c = vary(r, PAL.wood[1], 0.2);
    g.box(f, 0, 0, 0.05, 0.1, 0.1, 0.26, c);
    g.box(f, 0, 0.05, -0.04, 0.1, 0.24, 0.11, c);
  },
  krug: (g, f, r) => g.cyl(f, 0, 0, 0, 0.1, 0.075, 0.24, 8, vary(r, r.p([PAL.ziegel[2], hex(0x4d7f8a), hex(0xd8cfb8)]), 0.12)),
  fisch(g, f, r) {
    for (const z of [-0.12, 0.1]) g.sphere(f.p(0, 0.05, z), 0.05, 0.045, 0.16, vary(r, hex(0xaebcc4), 0.12), 0, 6, 4);
  },
  hammer(g, f, r) {
    g.cyl(f, 0, 0, 0, 0.12, 0.14, 0.12, 8, vary(r, hex(0x8a8d92), 0.15));
    g.arc({ at: (x, y, o) => f.p(x, 0.2 + y, o) }, 0, 0, 0.09, 0.115, 0, Math.PI, 5, -0.01, 0.01, IRON);
  },
  waage(g, f, r) {
    g.cyl(f, 0, 0, 0, 0.13, 0.15, 0.1, 8, vary(r, hex(0xb98d50), 0.1));
    g.cyl(f, 0, 0.08, 0, 0.12, 0.02, 0.1, 8, vary(r, r.p(FRUCHT), 0.1));
  },
  // Obst im Korb, Blumen, Käse, Kerzen, Bücher
  obst(g, f, r) {
    const c = r.p(FRUCHT);
    g.cyl(f, 0, 0, 0, 0.12, 0.16, 0.12, 8, vary(r, hex(0xa9814a), 0.12));
    for (let i = 0; i < 5; i++) g.sphere(f.p(Math.sin(i * 1.26) * 0.08, 0.14 + (i === 4 ? 0.06 : 0), Math.cos(i * 1.26) * 0.08), 0.055, 0.055, 0.055, vary(r, c, 0.14), 0, 6, 4);
  },
  blumen(g, f, r) {
    g.cyl(f, 0, 0, 0, 0.08, 0.11, 0.17, 7, vary(r, PAL.ziegel[2], 0.12));
    for (let i = 0; i < 5; i++) g.leaf(f.p(r.r(-0.1, 0.1), 0.24 + r() * 0.12, r.r(-0.1, 0.1)), 0.13, [0, 0.4, 0.9], i ? r.p(P.FLOWERS) : hex(0x5a8a3a));
  },
  kaese(g, f, r) {
    g.cyl(f, 0, 0, 0, 0.14, 0.14, 0.09, 10, vary(r, hex(0xe0b04a), 0.08));
    if (r.is(0.5)) g.cyl(f, 0.03, 0.09, 0, 0.11, 0.11, 0.08, 9, vary(r, hex(0xd8c890), 0.08));
  },
  kerzen(g, f, r) {
    for (const [x, z] of [[-0.07, 0.05], [0.06, -0.04], [0.02, 0.12]]) g.cyl(f, x, 0, z, 0.028, 0.025, r.r(0.16, 0.3), 6, hex(0xf2e6c4));
  },
};
WARE.schluessel = WARE.hammer;
export const WAREN = Object.keys(WARE);
// Stand vor einem Laden. bau 0 gestreiftes Tuch, 1 Tuch mit Zacken, 2 Schindeldach auf Streben, 3 ohne Dach, Ware hängt an der Stange
export function auslage(g, m, u, w, art, st, r, bau = 0, c = r.p(STOFF)) {
  const y = 2.5;
  if (bau === 2) {
    T.schleppdach(g, m, u - w / 2 - 0.08, u + w / 2 + 0.08, y + 0.06, y - 0.42, 1.05, st, r, st.rk === 'stroh' || r.is(0.5) ? { kind: 'schindel', col: r.p(PAL.schindel) } : {});
    holz(g, () => {
      for (const e of [-1, 1]) g.beam({ at: (a, v, o) => m.at(u + e * (w / 2 - 0.06) + o, v, a) }, 0, y - 1, 0.85, y - 0.4, 0.09, -0.05, 0.05, st.tc);
    });
  } else if (bau < 2) {
    const n = bau ? Math.max(5, Math.round(w / 0.28)) : 10;
    B2.cloth(g, (a, b) => m.at(u + (a - 0.5) * w * (1 + b * 0.06), y - b * 0.55 - (b > 0.86 ? (bau ? 0.06 + 0.12 * Math.abs(Math.sin(a * n * Math.PI * 0.5)) : 0.12) : 0), 0.05 + Math.min(b, 0.87) * 1.15), bau ? n : 10, 4, bau ? (i, j) => (j === 3 ? LEIN : c) : (i) => (i % 2 ? c : LEIN), m.at(u, y, 0.05), (a, b) => Math.max(0, b - 0.7) * 1.2);
    for (const e of [-1, 1]) g.tube(m.at(u + e * w * 0.48, 1.75, 0), m.at(u + e * w * 0.5, 2.04, 1.02), 0.022, IRON, 4);
  } else {
    g.tube(m.at(u - w / 2, 2.32, 0.42), m.at(u + w / 2, 2.32, 0.42), 0.025, IRON, 5);
    for (const e of [-1, 1]) g.tube(m.at(u + e * w * 0.46, 2.4, 0), m.at(u + e * w * 0.46, 2.32, 0.42), 0.02, IRON, 4);
    for (let i = 0, n = Math.round(w / 0.3); i < n; i++) {
      const p = m.at(u - w / 2 + ((i + 0.5) * w) / n, 2.3, 0.42);
      if (r.is(0.2)) continue;
      const k = vary(r, r.p(STOFF), 0.12),
        l = r.r(0.22, 0.4);
      if (i % 3 === 1) g.sphere([p[0], p[1] - l, p[2]], 0.08, 0.12, 0.08, vary(r, r.p(FRUCHT), 0.12), 0, 7, 5);
      else g.hx(m, u - w / 2 + ((i + 0.5) * w) / n - 0.09, u - w / 2 + ((i + 0.5) * w) / n + 0.09, 2.3 - l - 0.06, 2.3, 0.405, 0.435, k);
      g.tube(p, [p[0], p[1] - l + 0.06, p[2]], 0.008, IRON, 3);
    }
  }
  const stufig = bau === 3 || r.is(0.3); // hintere Reihe steht höher
  holz(g, () => {
    g.hx(m, u - w / 2, u + w / 2, 0.82, 0.92, 0, 0.62, vary(r, st.wc, 0.1));
    if (stufig) g.hx(m, u - w / 2 + 0.04, u + w / 2 - 0.04, 0.92, 1.08, 0.02, 0.24, vary(r, st.wc, 0.1));
    for (const e of w > 1.4 ? [-1, 0, 1] : [-1, 1]) g.beam(m, u + e * w * 0.4, 0.3, u + e * w * 0.4, 0.84, 0.09, 0.02, 0.5, st.tc);
    // Kisten oder ein Tuch vor dem Tisch
    if (r.is(0.4)) g.hx(m, u - w / 2 + 0.05, u + w / 2 - 0.05, 0.3, 0.84, 0.6, 0.625, mixc(c, st.wc, 0.35));
  });
  if (g.lo) return;
  const n = Math.max(2, Math.floor(w / 0.32));
  for (const [v, o, z] of stufig ? [[0.93, 0.42, 1], [1.09, 0.13, 0]] : [[0.93, 0.33, 1]])
    for (let i = 0; i < n; i++) {
      const p = m.at(u - w / 2 + ((i + 0.5) * w) / n, v, o);
      if (!z && r.is(0.25)) continue;
      WARE[art](g, new Frame(p[0], p[1], p[2], B2.at(m, u).r + r.r(-0.3, 0.3)), r, vary(r, r.p(STOFF), 0.12));
    }
}
// ---------- Seitenwände ----------
// Größte Lücken zwischen den Öffnungen einer Wand von v0 bis v1
function luecken(L, ops, v0, v1, min) {
  const l = ops.filter((o) => o.v < v1 && o.v + o.h > v0).map((o) => [o.u - o.w / 2 - 0.3, o.u + o.w / 2 + 0.3]).sort((a, b) => a[0] - b[0]),
    k = [];
  let u = 0.45;
  for (const [a, b] of [...l, [L - 0.45, L]]) {
    if (a - u >= min) k.push([u, a]);
    u = Math.max(u, b);
  }
  return k;
}
// Damit keine Wand kahl bleibt: Rosengitter, Nischenfigur, Bank mit Kübeln, Efeu. ops: Öffnungen im Erdgeschoss
export function seitenschmuck(g, m, ops, h, O, ctx, st, R) {
  if (g.lo || m.L < 3.5 || ctx.hit(...m.at(m.L / 2, 1, 0.6))) return;
  const r = R(1),
    l = luecken(m.L, ops, 0.1, 2.3, 0.95).sort((a, b) => b[1] - b[0] - a[1] + a[0]),
    art = r.p([['gitter', 'figur'], ['gitter', 'bank'], ['figur', 'efeu'], ['bank', 'gitter'], ['efeu', 'bank']]);
  for (const [i, [a, b]] of l.slice(0, 2).entries()) {
    const u = (a + b) / 2,
      w = Math.min(b - a, 1.9),
      p = m.at(u, 0, 0.45),
      y = O.gy(p);
    if (art[i] === 'figur') T.figur(g, m, u, 1.15, Math.min(1.25, w), st, r);
    else if (art[i] === 'gitter' && y > -0.8) spalier(g, m, u, w * 0.9, Math.max(y, -0.2), Math.min(h - 0.4, 2.5), st, r);
    else if (art[i] === 'bank' && w > 1.3 && Math.abs(y) < 0.7 && ctx.free(p[0], p[2], 0.25)) {
      const f = B2.at(m, u, 0.45, y);
      mini.bench(g, f, r);
      if (w > 1.7) mini.pot(g, f.sub(w / 2, 0, 0), r);
    } else P.ivy(g, vor(m, 0.04), m.L, h * 1.5, r, r.is(0.3), ops);
  }
}
const spalier = phase(function (g, m, u, w, y, h, st, r) {
  holz(g, () => {
    const c = mixc(st.tc, LEIN, 0.25);
    for (let i = 0, n = Math.max(2, Math.round(w / 0.34)); i <= n; i++) {
      const x = u - w / 2 + (i * w) / n;
      g.hx(m, x - 0.02, x + 0.02, y, y + h, 0.16, 0.2, c);
    }
    for (let v = y + 0.3; v < y + h; v += 0.36) g.hx(m, u - w / 2 - 0.06, u + w / 2 + 0.06, v, v + 0.04, 0.12, 0.16, c);
  });
  const bl = r.p(P.FLOWERS),
    gr = r.p([hex(0x4f7a34), hex(0x5f8a3f), hex(0x3f6a2c)]);
  for (let i = 0, n = w * h * 20; i < n; i++) {
    const t = r() ** 0.8,
      a = u + r.r(-0.5, 0.5) * w * (0.55 + 0.45 * Math.sin(t * 5 + 1));
    g.leaf(m.at(a, y + t * h, 0.2 + r() * 0.1), r.r(0.14, 0.22), [m.at(0, 0, 1)[0] - m.at(0, 0, 0)[0], 0.3, m.at(0, 0, 1)[2] - m.at(0, 0, 0)[2]], vary(r, gr, 0.22));
    if (i % 5 === 0) g.leaf(m.at(a, y + t * h, 0.32), 0.13, [m.at(0, 0, 1)[0] - m.at(0, 0, 0)[0], 0.2, m.at(0, 0, 1)[2] - m.at(0, 0, 0)[2]], vary(r, bl, 0.1));
  }
}, 2);
// ---------- Hoher Sockel ----------
// Am Hang steht der Bau auf einer hohen Mauer. Je nach Höhe: Stufe, Band, Pfeiler, Kellertür, Luftlöcher, Efeu.
// weg(s, u): dort ist eine Treppe oder ein Anbau
export function hangsockel(g, F, W, D, O, ctx, st, R, weg = () => false) {
  if (g.lo) return;
  let keller = 0;
  rectSides(F, W / 2, D / 2, 0).forEach((m0, s) => {
    const m = vor(m0, 0.14),
      r = R(1, s),
      n = Math.max(2, Math.round(m.L / 2.3)),
      b = m.L / n,
      tief = (u) => -O.gy(m.at(u, 0, 0.35)),
      T0 = [...Array(n)].map((_, i) => tief((i + 0.5) * b));
    if (Math.max(...T0) < 0.95) return;
    const frei = (u, w = 0.5) => !weg(s, u, w) && !ctx.hit(...m.at(u, -0.5, 0.5)),
      mitte = (T0.indexOf(Math.max(...T0)) + 0.5) * b,
      efeu = R(2, s).is(0.45);
    // Abstufung: unten dicker, darüber eine Kante
    if (Math.max(...T0) > 2.3) {
      const t = Math.max(...T0),
        ho = -t + Math.min(t * 0.45, 1.6);
      for (let i = 0; i < n; i++) {
        const [a, c] = [i * b, (i + 1) * b];
        if (Math.min(tief(a), tief(c), T0[i]) < -ho + 0.15 && T0[i] < -ho + 0.25) continue;
        if (!frei((a + c) / 2, b / 2)) continue;
        P.stone(g, vor(ab(m, a), 0.14), b, O.tief - 0.5, ho, [], st.sc, R(3, s, i), { t: 0.3, row: 0.46, len: 0.95 });
        sims(g, vor(m, 0.12), ho + 0.02, a, c, 0.16, st.lt, r, 0.16);
      }
    }
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * b,
        t = T0[i],
        q = R(4, s, i);
      // Pfeiler zwischen den Feldern
      if (i && tief(i * b) > 1.3 && frei(i * b, 0.4)) {
        const d = tief(i * b);
        P.pier(g, ab(m, 0, -d), i * b, 0.5, d - 0.08, st.lt, q, 0.62, -0.5);
      }
      if (t < 0.95 || !frei(u, 0.7)) continue;
      if (t > 2.15 && !keller && (u === mitte || t > 2.5)) {
        keller = 1;
        const y = -t + 0.06;
        P.door(g, vor(m, 0.12), u, q, { w: 1.05, h: Math.min(1.95, t - 0.35), v: y, paint: st.wc, frame: st.tc, stoneC: st.lt, step: false });
        stein(g, () => g.hx(m, u - 0.8, u + 0.8, y - 0.5, y, 0, 0.62, stoneC(q, st.lt, 0.5)));
        P.lantern(g, vor(m, 0.1), u + 0.85, y + 1.6, q);
        if (b > 2) mini.barrel(g, B2.at(m, u - 1.0, 0.55, O.gy(m.at(u - 1, 0, 0.55))), q);
      } else if (t > 1.05 && q.is(0.75)) luftloch(g, vor(m, 0.02), u, -Math.min(0.95, t * 0.55), st, q);
      else if (efeu && t > 1.2) P.ivy(g, { ...ab(m, u - b / 2, -t), L: b }, b, t * 1.25, q, q.is(0.3));
    }
    if (efeu && Math.max(...T0) > 1.5 && frei(mitte, 1)) P.ivy(g, ab(vor(m, 0.1), Math.max(0, mitte - 1.4), -Math.max(...T0)), Math.min(2.6, m.L), Math.max(...T0) * 1.15, r, r.is(0.35), keller ? [{ u: 1.4, w: 1.3, v: 0, h: 2.1 }] : []);
  });
}
// Kleines vergittertes Kellerfenster
const luftloch = phase(function (g, m, u, v, st, r) {
  g.hx(m, u - 0.26, u + 0.26, v, v + 0.34, 0, 0.02, DUNKEL);
  stein(g, () => {
    const A = P.mkArch(0.52);
    A.ring(g, m, u, v + 0.3, 0.17, -0.02, 0.11, () => stoneC(r, st.lt, 0.5));
    g.arc(m, u, v + 0.3, 0, 0.26, 0, Math.PI, 7, 0, 0.02, DARK);
    for (const e of [-1, 1]) g.brick(m, u + e * 0.35 - 0.1, u + e * 0.35 + 0.1, v - 0.02, v + 0.3, -0.02, 0.1, stoneC(r, st.lt, 0.5));
    g.brick(m, u - 0.5, u + 0.5, v - 0.15, v, -0.02, 0.16, stoneC(r, st.lt, 0.5));
  });
  for (const x of [-0.13, 0, 0.13]) g.hx(m, u + x - 0.015, u + x + 0.015, v, v + 0.52 - Math.abs(x) * 0.4, 0.04, 0.07, IRON);
}, 1);
export { STOFF };
