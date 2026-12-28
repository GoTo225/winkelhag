// Warenfluss zwischen Nachbarn, die voneinander leben: Mehl rutscht von der Mühle zum Bäcker, Fässer rollen vom Brauer zum Wirt,
// Kohle, Räder und Erz gehen zum Schmied. Was fließt, sagt FLUSS, wie es fließt, folgt aus Abstand, Höhe und Zufall des Paars.
import { waende, bogenweg, gerade, trocken, steil, gleis, fr, laternenpfahl, aus } from './verbund-boden.js';
import { strecke, holz } from './verbund-baum.js';
import * as B from './kapelle-teile.js';
import * as H from './hof-teile.js';
import * as W from './werk-teile.js';
import { fasslager, liegefass, glocke } from './gilde-teile.js';
import { mini, DECO } from './props.js';
import { stueck } from './ware.js';
import { G } from './geo.js';
import { korb, tuch, TUCH } from './zierde-teile.js';
const { P, PAL, IRON, GOLD, SEIL, K, Frame, lerp, clamp, hyp, TAU, vary, hex, wallMap } = B;
const JUTE = hex(0xbfa878),
  KOHLE = hex(0x24221f),
  STEINE = [hex(0xb9a98a), hex(0xa39a88), hex(0xc8b795)];
// ---------- Einzelne Stücke ----------
// Ein Stück Ware mit dem Ursprung in der Mitte, etwa 0,6 m groß
function einzeln(g, k, r, f) {
  if (k === 'fass' || k === 'wein') return liegefass(g, f.sub(0, -0.28, 0), r, 0.9);
  if (k === 'mehl' || k === 'korn' || k === 'salz' || k === 'hopfen') {
    stueck(g, 'sack', r, f);
    // ein Tupfer Farbe sagt, was drin ist
    const c = { mehl: hex(0xf1ead8), korn: hex(0xd9ac4a), salz: hex(0xf6f4ee), hopfen: hex(0x7fa345) }[k];
    g.sphere(f.p(0, 0.05, 0.02), 0.13, 0.12, 0.17, c, 0, 7, 5);
    return;
  }
  if (k === 'stein') return g.brick(wallMap(f, -0.3, 0.2, 0.3, 0.2), 0, 0.6, -0.2, 0.2, -0.4, 0, r.p(STEINE));
  if (k === 'tuch') {
    for (let i = 0; i < 3; i++) g.tube(f.p(-0.34, -0.08 + (i === 2) * 0.17, (i % 2) * 0.18 - (i === 2 ? 0 : 0.09)), f.p(0.34, -0.08 + (i === 2) * 0.17, (i % 2) * 0.18 - (i === 2 ? 0 : 0.09)), 0.09, r.p(TUCH), 7);
    return;
  }
  // alles andere liegt im Korb
  korb(g, f, 0, -0.17, 0, 0.27, 0.3, r);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      q = f.p(Math.cos(a) * 0.2 * Math.sqrt(i / 9), 0.11 + (i < 3) * 0.05, Math.sin(a) * 0.2 * Math.sqrt(i / 9));
    if (k === 'kohle' || k === 'erz') g.sphere(q, 0.085, 0.07, 0.08, vary(r, k === 'erz' ? r.p([hex(0x8a6a4a), hex(0xb0703a), hex(0x77706a)]) : KOHLE, 0.2), 0, 5, 3);
    else if (k === 'fisch') g.sphere(q, 0.05, 0.03, 0.13, vary(r, hex(0x9fb4bd), 0.15), 0, 6, 3);
    else if (k === 'flasche') g.cyl(new Frame(...q), 0, -0.02, 0, 0.045, 0.02, 0.17, 6, r.p([hex(0x63d8b0), hex(0x9a7cff), hex(0xffb04a), hex(0xe8607a)]), K.glow);
    else if (k === 'honig') g.cyl(new Frame(...q), 0, 0, 0, 0.06, 0.05, 0.12, 6, hex(0xe0a02c));
    else g.sphere(q, 0.07, 0.06, 0.07, vary(r, r.p([hex(0xc8452e), hex(0x86a83c), hex(0xe0a030)]), 0.15), 0, 6, 4);
  }
}
const rad = (g, f, r, R) => mini.wheel(g, f, r, R);
// Was am Ende der Strecke liegt, etwa 1,8 breit und 1 tief, Vorderseite +z
function lager(g, k, f, r) {
  (g.out.obst ??= []).push([f.x, f.z, 0.95]);
  const c = PAL.wood[r.i(3)],
    pal = () => holz(g, () => { for (let i = 0; i < 5; i++) g.box(f, 0, 0.05, -0.42 + i * 0.21, 1.8, 0.07, 0.17, vary(r, c, 0.14)); for (const x of [-0.7, 0.7]) g.box(f, x, -0.15, 0, 0.12, 0.22, 1, vary(r, PAL.timber[1], 0.1)); });
  if (k === 'fass' || k === 'wein') return fasslager(g, f, 1.75, r, { k: 0.92, lagen: 2 });
  if (k === 'holz') return r.is(0.5) ? W.stammlager(g, f, 2, 1, r, 2) : W.bretter(g, f, 2, 0.9, 0.7, r);
  if (k === 'kohle') {
    W.haufen(g, f.sub(-0.35, 0, 0), 0.65, 0.6, KOHLE, r, 34);
    einzeln(g, k, r, f.sub(0.65, 0.17, 0.2));
    return einzeln(g, k, r, f.sub(0.72, 0.17, -0.35));
  }
  if (k === 'rad') {
    // Bock mit neuen Rädern
    holz(g, () => { for (const x of [-0.85, 0.85]) for (const z of [-0.3, 0.3]) H.bar(g, f.p(x, -0.15, z), f.p(x, 1.05, 0), 0.09, 0.09, vary(r, c, 0.12)); H.bar(g, f.p(-1, 1.02, 0), f.p(1, 1.02, 0), 0.09, 0.09, vary(r, c, 0.12)); });
    for (let i = 0; i < 4; i++) rad(g, f.sub(-0.63 + i * 0.4, 0, 0.12, Math.PI / 2 + r.r(-0.08, 0.08)), r, r.r(0.4, 0.5));
    return;
  }
  if (k === 'stein' || k === 'erz') {
    if (k === 'erz') return W.haufen(g, f, 0.85, 0.6, hex(0x7a6a58), r, 40, 0.2);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - j; i++) g.brick(wallMap(f, -0.9, 0.3, 0.9, 0.3), 0.04 + i * 0.6 + j * 0.3, 0.6 + i * 0.6 + j * 0.3, j * 0.36, (j + 1) * 0.36 - 0.02, -0.62, 0, vary(r, r.p(STEINE), 0.12));
    return;
  }
  pal();
  if (k === 'ton') {
    for (let i = 0; i < 11; i++) W.gefaess(g, f, -0.75 + (i % 6) * 0.3 + (i > 5) * 0.15, 0.12, i > 5 ? 0.25 : -0.22, r.r(0.32, 0.5), r);
    return;
  }
  if (k === 'glocke') return glocke(g, f.p(0, 1.35, 0), 0.6, r, { schwing: 0 });
  const n = k === 'mehl' || k === 'korn' || k === 'salz' || k === 'hopfen' ? [[-0.62, 0], [-0.2, 0], [0.22, 0], [0.64, 0], [-0.4, 1], [0.02, 1], [0.44, 1]] : [[-0.6, 0], [0, 0], [0.6, 0], [-0.3, 1.6]];
  for (const [x, y] of n) if (y < 1.5 || r.is(0.5)) einzeln(g, k, r, f.sub(x, (n.length > 4 ? 0.27 : 0.29) + y * 0.25, r.r(-0.06, 0.06), r.r(-0.12, 0.12)));
}
// Ein Teil, das sich bewegt. bau baut um den Ursprung
const teil = (g, r, bau, p, f) => {
  const t = new G(r.i(1e6));
  bau(t, new Frame());
  g.out.anim.push({ g: t, p, r: 0, f });
};
// ---------- Wege der Ware ----------
// Karrenweg: zwei Bohlenspuren, ein beladener Wagen, an beiden Enden liegt etwas bereit
function karren(g, v, L, st, r) {
  const w = bogenweg(v, 0.06),
    n = Math.round(w.L / 0.62),
    ok = (p, m) => v.frei(p[0], p[2], m);
  holz(g, () => {
    for (let i = 0; i < n; i++) for (const o of [-0.42, 0.42]) {
      const a = w.at((i + 0.03) / n, o),
        b = w.at((i + 0.95) / n, o + r.r(-0.03, 0.03));
      if (ok(a, 0) && ok(b, 0)) H.bar(g, [a[0], a[1] + 0.03, a[2]], [b[0], b[1] + 0.03, b[2]], 0.3, 0.07, vary(r, st.wc, 0.18));
    }
  });
  const t = r.r(0.42, 0.58),
    p = w.at(t);
  if (w.L > 3.4 && ok(p, 0.9)) {
    const f = fr(p, p[3] - Math.PI / 2 + r.r(-0.08, 0.08) + (r.is(0.5) ? Math.PI : 0));
    if (L.ware === 'glocke') {
      // eine neue Glocke auf dem Schlitten, mit Kranz
      holz(g, () => { for (const z of [-0.5, 0.5]) H.bar(g, f.p(-0.95, 0.2, z), f.p(0.95, 0.2, z), 0.14, 0.16, st.tc); for (const x of [-0.55, 0, 0.55]) g.tube(f.p(x, 0.07, -0.7), f.p(x, 0.07, 0.7), 0.075, vary(r, PAL.wood[1], 0.15), 7); for (const z of [-0.5, 0.5]) for (const s of [-1, 1]) H.bar(g, f.p(s * 0.7, 0.25, z), f.p(0, 1.95, z), 0.1, 0.1, st.tc); });
      glocke(g, f.p(0, 2, 0), 0.72, r, { schwing: 0.25 });
      for (let i = 0; i < 26; i++) ((a) => g.leaf(f.p(Math.sin(a) * 0.42, 1.68 + r.r(-0.05, 0.05), Math.cos(a) * 0.42), 0.17, [Math.sin(a), 0.5, Math.cos(a)], i % 3 ? vary(r, hex(0x5b8230), 0.2) : r.p(P.FLOWERS)))((i / 26) * TAU);
    } else if (L.ware === 'fass' || w.L > 5.5 || L.ware === 'rad' || L.ware === 'holz') {
      DECO.cart(g, f, r);
      const m = { rad: 0, holz: 0 }[L.ware] ?? 3;
      for (let i = 0; i < m; i++) einzeln(g, L.ware, r, f.sub(-0.55 + i * 0.55, 1.0, r.r(-0.12, 0.12), r.r(-0.2, 0.2)));
      if (L.ware === 'rad') for (const x of [-0.45, 0.05]) rad(g, f.sub(x, 0.72, 0, Math.PI / 2 + 0.05), r, 0.42);
      if (L.ware === 'holz') for (let i = 0; i < 5; i++) W.stamm(g, f.p(-1.2, 0.85 + (i > 2) * 0.24, -0.27 + (i % 3) * 0.27 + (i > 2) * 0.13), f.p(1.25, 0.87 + (i > 2) * 0.24, -0.27 + (i % 3) * 0.27 + (i > 2) * 0.13), 0.13, r, 7);
    } else {
      H.schubkarre(g, f, r, 0);
      einzeln(g, L.ware, r, f.sub(0, 0.68, 0, Math.PI / 2));
    }
    (g.out.obst ??= []).push([p[0], p[2], 0.9]);
  }
  enden(g, v, L, w, r, st, 1.35);
}
// Lager an beiden Enden und eine Laterne, dort wo Platz ist
function enden(g, v, L, w, r, st, quer, nur = null) {
  const s = v.R(8).is(0.5) ? 1 : -1;
  for (const [t, o] of [[clamp(1.05 / w.L, 0, 0.45), s], [clamp(1 - 1.05 / w.L, 0.55, 1), -s]]) {
    if (nur !== null && nur !== t > 0.5) continue;
    for (const e of [o, -o]) {
      const p = w.at(t, e * (quer + 0.55));
      if (!v.frei(p[0], p[2], 0.75)) continue;
      lager(g, L.ware, fr(p, p[3] - Math.PI / 2 + (e > 0 ? Math.PI : 0)), r);
      break;
    }
  }
  const q = w.at(0.5, s * (quer + 0.1));
  if (w.L > 3 && v.frei(q[0], q[2], 0.3)) laternenpfahl(g, fr(q, q[3] + (s > 0 ? -Math.PI / 2 : Math.PI / 2)), r);
}
// Rollbahn: Balken auf Schwellen, darauf rollt es bergab
function roll(g, v, L, st, r) {
  const w = bogenweg(v, 0),
    f = (t, o = 0, y = 0) => w.at(t, o, y).slice(0, 3),
    hoch = (t) => lerp(0.62, 0.2, t),
    n = Math.max(3, Math.round(w.L / 0.85)),
    k = L.ware === 'holz' ? 0.85 : 0.42;
  holz(g, () => {
    for (let i = 0; i <= n; i++) {
      const t = clamp(i / n, 0.02, 0.98),
        p = w.at(t);
      g.box(fr([p[0], p[1], p[2]], p[3]), 0, hoch(t) - 0.17, 0, k * 2 + 0.5, 0.12, 0.16, vary(r, st.tc, 0.14));
      for (const s of [-1, 1]) g.box(fr(p), s * k, -0.35, 0, 0.13, hoch(t) + 0.2, 0.13, vary(r, st.tc, 0.14));
    }
    for (const o of [-k, k]) for (let i = 0; i < n; i++) H.bar(g, f(i / n, o, hoch(i / n)), f((i + 1) / n, o, hoch((i + 1) / n)), 0.12, 0.12, vary(r, st.wc, 0.1));
    // Prellbock
    for (const o of [-k, k]) H.bar(g, f(0.985, o, 0), f(0.985, o, 0.75), 0.13, 0.13, st.tc);
    H.bar(g, f(0.985, -k - 0.15, 0.6), f(0.985, k + 0.15, 0.6), 0.14, 0.14, st.tc);
  });
  const R = L.ware === 'holz' ? 0.2 : 0.279,
    ry = Math.atan2(v.Q[0] - v.P[0], v.Q[1] - v.P[1]) - Math.PI / 2,
    q = (t) => f(t, 0, hoch(t) + 0.12 + R),
    eins = (t, F) => (L.ware === 'holz' ? W.stamm(t, F.p(0, 0, -1.05), F.p(0, 0, 1.05), R, r, 8) : liegefass(t, F.sub(0, -R, 0), r, 0.9)),
    ende = 1 - 0.55 / w.L,
    ruh = r.i(3);
  for (let i = 0; i < ruh; i++) eins(g, new Frame(...q(ende - (i * (R * 2 + 0.03)) / w.L), ry));
  const e = ende - (ruh * (R * 2 + 0.03)) / w.L,
    a = 0.35 / w.L,
    P0 = r() * 9,
    T = 5 + w.L * 0.5;
  // es rollt an, wird schneller, stößt an und liegt eine Weile
  teil(g, r, eins, q(a), (m, now) => {
    const u = ((now + P0) % T) / T,
      t = u < 0.12 ? 0 : u > 0.62 ? 1 : ((u - 0.12) / 0.5) ** 1.6,
      s = lerp(a, e, t),
      p = q(s);
    m.position.set(p[0], p[1], p[2]);
    m.rotation.set(0, ry, (-(s - a) * w.L) / R);
    m.scale.setScalar(clamp(u * 14) * clamp((1 - u) * 14) + 1e-3);
  });
  enden(g, v, L, w, r, st, k + 0.5);
}
// Luke in der Wand: Rahmen, dunkle Öffnung, Dächlein
function luke(g, p, d, st, r, b = 0.8, h = 0.85) {
  const f = new Frame(p[0], p[1], p[2], Math.atan2(d[0], d[1]));
  holz(g, () => {
    g.box(f, 0, -0.12, 0.02, b + 0.3, 0.12, 0.42, vary(r, st.tc, 0.08));
    for (const s of [-1, 1]) g.box(f, s * (b / 2 + 0.06), 0, 0, 0.13, h, 0.34, vary(r, st.tc, 0.08));
    g.box(f, 0, h, 0.02, b + 0.34, 0.14, 0.4, vary(r, st.tc, 0.08));
    g.hex8([[-b / 2 - 0.28, h + 0.12, 0.62], [b / 2 + 0.28, h + 0.12, 0.62], [b / 2 + 0.28, h + 0.42, -0.1], [-b / 2 - 0.28, h + 0.42, -0.1], [-b / 2 - 0.28, h + 0.17, 0.62], [b / 2 + 0.28, h + 0.17, 0.62], [b / 2 + 0.28, h + 0.49, -0.1], [-b / 2 - 0.28, h + 0.49, -0.1]].map((e) => f.p(...e)), vary(r, st.rk === 'stroh' ? PAL.schindel[1] : st.rc, 0.1));
  });
  g.box(f, 0, 0, 0.03, b, h, 0.04, P.DARK);
  return f;
}
// Rutsche von der Luke hinab zu einem Podest vor dem Nachbarn
function rutsche(g, v, L, st, r) {
  const y0 = Math.max(v.h(...v.P), v.h(...v.Q)),
    G_ = waende(v, y0 + 3, [0, -0.35, 0.35], 2.6, 2.4);
  let w = null;
  for (const y of [3.1, 2.7, 3.5, 2.3]) {
    const a = G_(y0 + y),
      b = a && G_(y0 + y + 0.7);
    if (b && a.a1 < 0.4 && b.a1 < 0.4 && Math.abs(hyp(a.p[0] - b.p[0], a.p[2] - b.p[2])) < 0.35) { w = [a, y0 + y]; break; }
  }
  if (!w) return karren(g, v, L, st, r);
  const [a, y] = w,
    d = a.d,
    p = [a.p[0] + d[0] * 0.1, y, a.p[2] + d[1] * 0.1],
    e = [v.Q[0] - d[0] * 0.75, 0, v.Q[1] - d[1] * 0.75],
    l = hyp(e[0] - p[0], e[2] - p[2]);
  if (l < 1.3) return karren(g, v, L, st, r);
  e[1] = v.h(e[0], e[2]) + 0.72;
  luke(g, p, d, st, r);
  const s = strecke(p, e, clamp(l * 0.05, 0.08, 0.3)), // hängt etwas durch, so läuft es unten aus
    n = Math.max(3, Math.round(l / 0.55)),
    b = 0.36;
  holz(g, () => {
    for (let i = 0; i < n; i++) {
      const [t0, t1] = [i / n, (i + 1) / n + 0.01];
      for (let j = 0; j < 3; j++) ((o) => H.bar(g, s.at(t0, 0, o), s.at(t1, 0, o), 0.22, 0.05, vary(r, st.wc, 0.12)))((j - 1) * 0.23);
      for (const o of [-b, b]) H.bar(g, s.at(t0, 0.13, o), s.at(t1, 0.13, o), 0.05, 0.26, vary(r, st.wc, 0.14));
    }
    // Böcke
    const m = Math.max(1, Math.round(l / 1.7));
    for (let i = 0; i < m; i++) {
      const t = (i + 0.6) / (m + 0.35),
        q = s.at(t, -0.08);
      if (q[1] - v.h(q[0], q[2]) < 0.5) continue;
      for (const o of [-1, 1]) {
        const k = s.at(t, -0.06, o * 0.34),
          u = s.at(t, 0, o * (0.42 + (q[1] - v.h(q[0], q[2])) * 0.12));
        H.bar(g, [u[0], v.h(u[0], u[2]) - 0.25, u[2]], k, 0.11, 0.11, vary(r, st.tc, 0.1));
      }
      H.bar(g, s.at(t, -0.1, -0.5), s.at(t, -0.1, 0.5), 0.11, 0.11, st.tc);
      const u = q[1] - v.h(q[0], q[2]);
      if (u > 1.4) H.bar(g, s.at(t, -u * 0.75, -0.42), s.at(t, -0.25, 0.36), 0.07, 0.07, st.tc);
    }
    // Podest am Ende
    const f = new Frame(e[0], e[1], e[2], s.r);
    for (let i = 0; i < 4; i++) g.box(f, (i - 1.5) * 0.28, -0.1, 0.42, 0.26, 0.08, 0.95, vary(r, st.wc, 0.14));
    for (const x of [-0.48, 0.48]) for (const z of [0.05, 0.8]) ((k) => g.box(new Frame(k[0], v.h(k[0], k[2]) - 0.25, k[2], s.r), 0, 0, 0, 0.11, e[1] - v.h(k[0], k[2]) + 0.17, 0.11, st.tc))(f.p(x, 0, z));
  });
  einzeln(g, L.ware, r, new Frame(...s.at(1 + 0.42 / l, 0.17), s.r));
  const T = 4.5 + r() * 2,
    n0 = L.ware === 'mehl' || L.ware === 'korn' ? 2 : 1;
  for (let i = 0; i < n0; i++) teil(g, r, (t, F) => einzeln(t, L.ware, r, F), s.at(0, 0.16), (m, now) => {
    const u = ((now + (i * T) / n0) % T) / T,
      t = clamp((u - 0.05) / 0.5) ** 1.7,
      q = s.at(t * 0.93, 0.17);
    m.position.set(q[0], q[1], q[2]);
    m.rotation.set(Math.atan2(p[1] - e[1], l) * (1 - t * 0.6), s.r, Math.sin(now * 9) * 0.03 * (t > 0 && t < 1));
    m.scale.setScalar(clamp(u * 16) * clamp((0.92 - u) * 12) + 1e-3);
  });
  if (l > 2.4) enden(g, v, L, bogenweg(v, 0), r, st, 0.9, true);
}
// Seilbahn: zwei Masten mit Rad, daran wandern Körbe hinüber und zurück
function seil(g, v, L, st, r) {
  const [a, b] = L.weg,
    s = strecke(a, b),
    l = s.L,
    t0 = 0.55 / l,
    o = 0.36,
    ob = (g.out.obst ??= []),
    y0 = (t) => Math.max(a[1], b[1]) - Math.sin(Math.PI * t) * l * 0.035,
    q = (t, e, y = 0) => ((p) => [p[0], y0(t) + y, p[2]])(s.at(lerp(t0, 1 - t0, t), 0, e));
  for (const t of [0, 1]) {
    const p = q(t, 0),
      f = new Frame(p[0], v.h(p[0], p[2]), p[2], s.r + (t ? Math.PI : 0)),
      h = p[1] - f.y;
    ob.push([p[0], p[2], 0.45]);
    holz(g, () => {
      for (const e of [-1, 1]) H.bar(g, f.p(e * 0.75, -0.3, -0.12), f.p(e * 0.09, h + 0.42, -0.02), 0.15, 0.15, vary(r, st.tc, 0.08));
      H.bar(g, f.p(-0.5, h * 0.45, -0.08), f.p(0.5, h * 0.45, -0.08), 0.11, 0.11, st.tc);
      H.bar(g, f.p(0, -0.3, -0.95), f.p(0, h + 0.1, -0.06), 0.12, 0.12, vary(r, st.tc, 0.08));
      g.box(f, 0, h + 0.36, 0, 0.42, 0.14, 0.34, st.tc);
    });
    // liegendes Rad
    for (let i = 0; i < 12; i++) ((c, d) => g.tube(f.p(Math.sin(c) * o, h, Math.cos(c) * o), f.p(Math.sin(d) * o, h, Math.cos(d) * o), 0.045, st.wc, 5))((i / 12) * TAU, ((i + 1) / 12) * TAU);
    for (const c of [0, 1.047, 2.094]) H.bar(g, f.p(Math.sin(c) * o, h, Math.cos(c) * o), f.p(-Math.sin(c) * o, h, -Math.cos(c) * o), 0.05, 0.05, st.tc);
    g.tube(f.p(0, h - 0.12, 0), f.p(0, h + 0.4, 0), 0.05, IRON, 6);
    // Dächlein
    P.gableRoof(g, f, { L: 1.15, D: 0.42, y: h + 0.5, p: 0.8, ov: 0.12, ox: 0.05, kind: st.rk === 'stroh' ? 'schindel' : st.rk, col: st.rk === 'stroh' ? PAL.schindel[1] : st.rc, gable: 3, mat: 'holz', pc: st.wc, tc: st.tc, seed: r.i(1e6), winr: 0, sag: 0.02 });
    B.haenger(g, f.p(t ? -0.5 : 0.5, h * 0.72, -0.05), 0.1, r, 3.4);
  }
  const n = Math.max(5, Math.round(l / 0.9));
  for (const e of [-o, o]) for (let i = 0; i < n; i++) g.tube(q(i / n, e), q((i + 1) / n, e), 0.018, SEIL, 4);
  const m = l > 7 ? 3 : 2,
    T = (l * 2) / 0.55,
    gruen = L.ware === 'hopfen';
  for (let i = 0; i < m; i++) teil(g, r, (t, F) => {
    for (const x of [-0.2, 0.2]) t.tube(F.p(0, 0, 0), F.p(x, -0.42, 0), 0.012, SEIL, 3);
    t.sphere(F.p(0, 0, 0), 0.05, 0.05, 0.05, IRON, 0, 5, 4);
    einzeln(t, L.ware, r, F.sub(0, -0.6, 0));
    if (gruen) for (let k = 0; k < 14; k++) t.leaf(F.p(r.r(-0.25, 0.25), -0.42 - r() * 0.45, r.r(-0.25, 0.25)), 0.2, [0, 0.5, 0.6], vary(r, hex(0x86a84a), 0.25));
  }, q(0, o), (k, now) => {
    const u = ((now / T + i / m) % 1) * 2,
      t = u < 1 ? u : 2 - u,
      p = q(t, u < 1 ? o : -o);
    k.position.set(p[0], p[1], p[2]);
    k.rotation.set(Math.sin(now * 1.7 + i * 2) * 0.07, s.r, Math.sin(now * 1.3 + i) * 0.05);
  });
  // Hopfenranken am Seil
  if (gruen) for (let i = 0; i < l * 14; i++) g.leaf(q(r(), r.p([-o, o]), r.r(-0.2, 0.02)), r.r(0.12, 0.22), [r.r(-0.5, 0.5), 0.5, r.r(-0.5, 0.5)], vary(r, r.p([hex(0x5f8f3c), hex(0x9fb95a)]), 0.2));
  const w = bogenweg(v, 0);
  enden(g, v, L, w, r, st, 1);
}
// Rohrleitung aus ausgehöhlten Stämmen: Bier und Wein laufen von selbst zum Wirt
function rohr(g, v, L, st, r) {
  const y0 = Math.max(v.h(...v.P), v.h(...v.Q)),
    a = waende(v, y0 + 2.2, [0], 2.6, 1.4)(y0 + 2.2);
  if (!a) return roll(g, v, L, st, r);
  const d = a.d,
    p = [a.p[0] - d[0] * 0.15, y0 + 2.2, a.p[2] - d[1] * 0.15],
    e = [v.Q[0] - d[0] * 0.95, y0 + 1.45, v.Q[1] - d[1] * 0.95],
    l = hyp(e[0] - p[0], e[2] - p[2]),
    s = strecke(p, e),
    n = Math.max(1, Math.round(l / 1.9)),
    bier = L.ware === 'wein' ? hex(0x6a1f33) : hex(0xd99a35);
  if (l < 1.2) return roll(g, v, L, st, r);
  for (let i = 0; i < n; i++) {
    const A = s.at(i / n, i % 2 ? 0.02 : 0),
      E = s.at((i + 1) / n + 0.02, i % 2 ? 0.02 : 0);
    g.mk = B.M.wood;
    g.tube(A, E, 0.13 - (i % 2) * 0.012, vary(r, PAL.wood[1], 0.14), 8);
    g.mk = B.M.box;
    // Wicklung an der Naht
    if (i) for (const k of [-0.1, 0, 0.1]) g.tube(s.at(i / n + (k - 0.03) / l), s.at(i / n + (k + 0.03) / l), 0.15, k ? SEIL : IRON, 8);
    const t = (i + 0.85) / n,
      u = s.at(Math.min(0.96, t)),
      f = new Frame(u[0], v.h(u[0], u[2]), u[2], s.r),
      h = u[1] - f.y;
    // Gabelpfosten
    holz(g, () => { H.bar(g, f.p(0, -0.3, 0), f.p(0, h - 0.3, 0), 0.13, 0.13, vary(r, st.tc, 0.12)); for (const x of [-1, 1]) H.bar(g, f.p(0, h - 0.38, 0), f.p(x * 0.2, h + 0.06, 0), 0.08, 0.08, vary(r, st.tc, 0.12)); });
    (g.out.obst ??= []).push([u[0], u[2], 0.2]);
  }
  g.tube(s.at(0), s.at(0.16 / l), 0.2, IRON, 8);
  // Hahn, Bottich und Krüge
  const z = [e[0] + d[0] * 0.18, e[1] - 0.05, e[2] + d[1] * 0.18],
    f = new Frame(z[0], v.h(z[0], z[2]), z[2], s.r);
  g.tube(e, z, 0.05, GOLD, 6);
  g.tube([z[0], z[1] + 0.02, z[2]], [z[0], z[1] - 0.14, z[2]], 0.045, GOLD, 6);
  g.box(new Frame(z[0], z[1] + 0.05, z[2], s.r), 0, 0, 0, 0.2, 0.05, 0.05, GOLD);
  g.tube([z[0], z[1] - 0.1, z[2]], [z[0], f.y + 0.5, z[2]], 0.028, bier, 5);
  W.bottich(g, f, 0.48, 0.62, r, bier);
  for (let i = 0; i < 10; i++) ((a) => g.sphere(f.p(Math.sin(a) * 0.2 * r(), 0.55, Math.cos(a) * 0.2), 0.07, 0.03, 0.07, hex(0xf6efdc), 0, 5, 3))(i * 0.7);
  (g.out.obst ??= []).push([f.x, f.z, 0.6]);
  enden(g, v, L, bogenweg(v, 0), r, st, 0.75, true);
}
const schiene = (g, v, L, st, r) => {
  gleis.bau(g, v);
  const w = bogenweg({ ...v, P: L.P, Q: L.Q }, 0.1);
  enden(g, v, L, w, r, st, 1.0);
};
const ART = { karren, roll, rutsche, seil, rohr, schiene };
// ---------- Wer liefert wem ----------
const MARKT = ['market', 'inn', 'speicher'],
  // [von, zu, Ware, Wege]
  FLUSS = [
    [['mill', 'wmuehle'], ['baecker', 'backhaus', 'inn', 'house', 'speicher', 'abbey'], 'mehl', ['rutsche', 'seil', 'karren', 'rutsche']],
    [['barn', 'gutshof', 'heuschober', 'kornhaus'], ['mill', 'wmuehle', 'brauer', 'baecker'], 'korn', ['seil', 'karren', 'karren']],
    [['brauer'], ['inn', 'market', 'abbey', 'rathaus', 'speicher', 'theater', 'badehaus', 'gauklerlager', 'keep'], 'fass', ['roll', 'rohr', 'roll', 'karren']],
    [['kelter'], ['inn', 'market', 'abbey', 'barn', 'speicher', 'rathaus', 'church', 'keep'], 'wein', ['roll', 'rohr', 'karren']],
    [['darre'], ['brauer', 'inn', 'barn'], 'hopfen', ['seil', 'seil', 'karren']],
    [['wagner'], ['smithy', 'barn', 'gutshof', 'inn', 'stallkoppel'], 'rad', ['karren']],
    [['koehler'], ['smithy', 'giesser', 'glashuette', 'muenze', 'backhaus', 'badehaus'], 'kohle', ['schiene', 'karren', 'seil']],
    [['mine'], ['smithy', 'giesser', 'muenze', 'glashuette'], 'erz', ['schiene', 'schiene', 'seil']],
    [['bruch'], ['church', 'abbey', 'keep', 'tower', 'smithy', 'house', 'speicher', 'rathaus'], 'stein', ['schiene', 'karren']],
    [['saege'], ['wagner', 'barn', 'koehler', 'werft', 'house', 'inn', 'forsthaus', 'smithy'], 'holz', ['roll', 'roll', 'karren']],
    [['forsthaus'], ['smithy', 'koehler', 'inn', 'house', 'werft'], 'holz', ['roll', 'karren']],
    [['giesser'], ['church', 'abbey', 'kapelle', 'stabkirche', 'keep'], 'glocke', ['karren']],
    [['smithy'], ['giesser', 'muenze', 'keep', 'mill', 'tower'], 'kohle', ['karren', 'schiene']],
    [['toepfer'], [...MARKT, 'apotheke', 'brauer'], 'ton', ['karren']],
    [['faerber', 'gerber'], [...MARKT, 'seiler', 'theater', 'werft'], 'tuch', ['karren', 'seil']],
    [['alchemie', 'apotheke'], ['apotheke', 'spital', 'sternwarte', 'hexenhaus', 'bauerngarten', 'house', 'market'], 'flasche', ['seil', 'seil', 'karren']],
    [['raeucherei'], [...MARKT, 'house'], 'fisch', ['karren', 'seil']],
    [['gradier'], [...MARKT, 'raeucherei', 'kornhaus', 'badehaus', 'house'], 'salz', ['karren', 'schiene']],
    [['imkerei'], [...MARKT, 'baecker', 'apotheke', 'abbey'], 'honig', ['karren']],
    [['almhaus', 'gutshof', 'huehnerhof'], MARKT, 'korb', ['karren', 'seil']],
    [['werft'], ['speicher', 'seiler', 'house'], 'holz', ['karren']],
  ];
function planen(v, ware, wege) {
  const alt = v.alt,
    r = v.R(3),
    hb = v.breit / 2,
    l = hyp(v.Q[0] - v.P[0], v.Q[1] - v.P[1]) || 1,
    q = [(v.Q[1] - v.P[1]) / l, -(v.Q[0] - v.P[0]) / l],
    // Steht zwischen den beiden schon ein Bogen oder Tor, führt der Weg daneben vorbei
    seit = r.is(0.5) ? 1 : -1,
    rand = Math.min(hb - 0.9, 3.4),
    O = alt ? (hb > 2.9 ? [seit * rand, -seit * rand] : []) : hb > 2.6 ? [0, seit * rand * 0.6, -seit * rand * 0.6] : [0];
  if (steil(v) > 0.5 || v.gap < 1.3) return null;
  const los = r.i(wege.length);
  for (const o of O)
    for (let i = 0; i < wege.length; i++) {
      const art = wege[(los + i) % wege.length],
        [P_, Q_] = [v.P, v.Q].map((p) => [p[0] + q[0] * o, p[1] + q[1] * o]),
        w = { ...v, P: P_, Q: Q_ };
      if (!trocken(w)) continue;
      let L = null;
      if (art === 'karren' && v.gap > 1.6) L = { weg: gerade(w), breit: 1.5, locker: true };
      else if (art === 'roll' && v.gap > 2.2) L = { weg: gerade(w), breit: ware === 'holz' ? 2.1 : 1.3 };
      else if (art === 'rutsche' && v.gap > 1.8 && v.gap < 7.5) L = { weg: gerade(w, 0.4), breit: 1 };
      else if (art === 'rohr' && v.gap > 2 && v.gap < 9) L = { weg: gerade(w, 0.4), breit: 0.9 };
      else if (art === 'seil' && v.gap > 3.6) {
        const p = gerade(w, 3.35);
        if (Math.abs(p[0][1] - p[1][1]) < 1.6) L = { weg: p, breit: 1.2, hoch: true, wegfrei: true };
        // die Masten brauchen festen Grund
        if (L && [0.55 / l, 1 - 0.55 / l].some((t) => !v.frei(lerp(P_[0], Q_[0], t), lerp(P_[1], Q_[1], t), 0.45))) L = null;
      } else if (art === 'schiene' && v.gap > 2.4) {
        L = gleis.plan({ ...w, gap: v.gap });
        if (L) L = { ...L, P: L.P, Q: L.Q };
      }
      if (!L) continue;
      Object.assign(L, { P: P_, Q: Q_, ...(art === 'schiene' ? { P: L.P, Q: L.Q } : {}), ware, art, key: art + ware });
      if (!v.vb.versperrt(L, v)) return L;
    }
  return null;
}
export const WAREN = FLUSS.map(([von, zu, ware, wege]) => ({
  n: ware,
  von,
  zu,
  weite: 11,
  nah: 1.3,
  max: 4,
  neben: true,
  tasten: true,
  plan: (v) => planen(v, ware, wege),
  bau(g, v, L) {
    const w = { ...v, L, P: L.P, Q: L.Q };
    ART[L.art](g, w, L, aus(v.a), v.R(1));
  },
  mal: (L, { c1, line }) => L.art !== 'seil' && line(c1, L.weg.map((p) => ({ x: p[0], z: p[2] })), L.art === 'karren' ? 2.2 : 1.5, 'rgb(105,50,0)'),
}));
