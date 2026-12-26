// Übergänge: wo ein Haus an ein anderes Bauwerk stößt, greift dessen Mauerwerk in Stufen in die eigene Wand,
// Putz bricht ab, einzelne Gefache sind ausgemauert. Jede Naht hat ihren eigenen Zufall aus beiden Häusern
// und legt nur Teile auf die fertige Wand, alles andere bleibt, wo es ist.
import { M } from './geo.js';
import { rng, clamp, mixc, vary, hyp, lerp } from './util.js';
import * as P from './parts.js';
import { solid, roofY, loc, endX } from './join.js';
const { PAL, stoneC } = P;
// Zufall eines Hauspaars, von beiden Seiten gleich
const paar = (a, b, ...k) => rng(Math.min(a.seed, b.seed), Math.max(a.seed, b.seed), ...k);
// Woraus besteht der Nachbar auf dieser Höhe? [Art, Farbe]: ziegel, stein, fach, putz, holz
function stoff(O, y) {
  const s = O.s;
  if (O.box) return [s.st > 2 ? 'ziegel' : 'stein', s.st > 2 ? s.bc : s.sc];
  const unten = y < O.y0 + O.lv[0].h;
  if (!unten && s.mid && O.lv[1] && y < O.y0 + O.lv[1].y + O.lv[1].h) return ['ziegel', s.bc];
  const m = unten ? s.gm : s.mat;
  if (m === 'stein') return s.st > 2 ? ['ziegel', s.bc] : ['stein', s.sc];
  if (m === 'fach' && s.inf) return ['fach', s.inf > 5 ? s.sc : s.bc, s.inf > 5 ? 'stein' : 'ziegel'];
  return [m, s.pc];
}
// Freie Breite ab u in Richtung e, bis eine Öffnung kommt
const platz = (ops, u, e, a, b, w) => {
  for (const o of ops)
    if (b > (o.v ?? 0) - 0.12 && a < (o.v ?? 0) + (o.h ?? 9) + 0.14) {
      const d = (o.u - u) * e - (o.w ?? 1) / 2 - 0.16;
      if (d > -(o.w ?? 1) - 0.3) w = Math.min(w, d);
    }
  return w;
};
// Eine Lage: flach gemalte Mauer mit einzelnen vortretenden Steinen
function lage(g, m, u, e, w, a, b, art, c, q, { o = 0.018, vor = 0.05, rand = 0 } = {}) {
  const [p, r] = e > 0 ? [u, u + w] : [u - w, u];
  if (rand) {
    const mo = mixc([rand[0] * 0.6, rand[1] * 0.56, rand[2] * 0.5], PAL.plaster[0], 0.12);
    g.bild(m, p - (e < 0 ? 0.05 : 0), r + (e > 0 ? 0.05 : 0), a - 0.02, b + 0.02, o - 0.006, 0, mo);
  }
  if (art === 'ziegel') g.bild(m, p, r, a, b, o, M.verband, c);
  else {
    let x = p;
    while (x < r - 0.04) {
      let z = x + q.r(0.24, 0.46);
      if (r - z < 0.16) z = r;
      g.brick(m, x + 0.01, z - 0.01, a + 0.01, b - 0.01, -0.02, vor * 0.55 + q() * 0.02, stoneC(q, c, 0.75));
      x = z;
    }
    return;
  }
  // einzelne Ziegel stehen vor
  if (q.is(0.6)) {
    const l = Math.min(w, q.r(0.2, 0.34)),
      z = q.is(0.5) ? r - l : p;
    g.brick(m, z + 0.01, z + l - 0.01, a + 0.02, a + Math.min(b - a, 0.14), -0.02, vor * 0.7, vary(q, c, 0.16));
  }
}
// Alle Nähte einer Wand. m0: eigener Werkstoff, y: Fuß der Wand über dem Haus, ops: Öffnungen, k: Stockwerk, s: Seite
export function nahte(g, PL, m, { k, s, y, h, m0, ops, tc, X }) {
  const L = PL.naht;
  if (!L?.length || m.L < 0.16) return;
  const r0 = g.r,
    hn = g.hn,
    mk = g.mk,
    Y = PL.y0 + y;
  L.forEach((O) => {
    const mitte = m.at(m.L / 2, 0, 0);
    if (hyp(mitte[0] - O.f.x, mitte[2] - O.f.z) > m.L / 2 + hyp(O.L, O.D) / 2 + 0.6) return;
    const da = (u, v, d = 0.16) => {
        const p = m.at(u, v, -0.2);
        return solid(O, p[0], p[1], p[2], d);
      },
      vm = Math.min(h * 0.4, 1),
      N = Math.ceil((m.L + 0.9) / 0.22),
      du = (m.L + 0.9) / N;
    let v0 = da(-0.45, vm);
    for (let i = 1; i <= N; i++) {
      const u1 = -0.45 + i * du,
        v1 = da(u1, vm);
      if (v1 === v0) continue;
      let [a, b] = [u1 - du, u1];
      for (let j = 0; j < 5; j++) da((a + b) / 2, vm) === v0 ? (a = (a + b) / 2) : (b = (a + b) / 2);
      const e = v1 ? -1 : 1, // vom Nachbarn weg
        u = clamp((a + b) / 2, 0, m.L);
      v0 = v1;
      if (e > 0 ? u > m.L - 0.16 : u < 0.16) continue;
      eine(O, u, e, (v) => da(u - e * 0.25, v, 0.3));
    }
  });
  function eine(O, u, e, da) {
    const id = [k, s, e + 2],
      q = paar(PL.it, O.it, ...id),
      z = paar(PL.it, O.it, 7),
      [art, col, ein] = stoff(O, Y + h * 0.4),
      eigen = m0 === 'stein' && X.st > 2 ? 'ziegel' : m0,
      mauer = art === 'ziegel' || art === 'stein';
    g.r = q;
    if (eigen === 'holz') {
      // Holz endet an einem kräftigen Eckpfosten
      g.mk = M.wood;
      const [a, b] = e > 0 ? [u - 0.02, u + 0.26] : [u - 0.26, u + 0.02];
      if (da(h * 0.5) && platz(ops, u, e, 0, h, 0.3) > 0.28) g.hx(m, a, b, 0, h, -0.05, 0.15, vary(q, tc, 0.12));
      g.mk = mk;
      if (!mauer || k) return;
    }
    let A = art,
      c = col;
    if (!mauer) {
      // Fachwerk an Fachwerk oder Putz: manchmal sind die letzten Gefache mit Ziegeln geschlossen
      if (eigen === 'stein' || eigen === 'ziegel' || (eigen === 'fach' && X.inf)) return;
      if (!ein && !z.is(0.5)) return;
      A = ein || 'ziegel';
      c = ein ? col : z.p(PAL.brick);
    }
    if (A === eigen && z.is(0.3)) return;
    const hoch = z.is(0.6) ? 9 : z.r(1.4, 4.4), // so weit klettert das Mauerwerk
      breit = (eigen === 'stein' || eigen === 'ziegel' ? 0.42 : eigen === 'holz' ? 0.5 : z.r(0.75, 1.35)) * (k ? 0.85 : 1),
      n = Math.max(3, Math.round(h / (A === 'ziegel' ? 0.27 : 0.3))),
      vor = eigen === 'stein' ? 0.13 : eigen === 'fach' ? (X.to ?? 0.055) + 0.03 : eigen === 'holz' ? 0.1 : 0.055,
      top = h - (eigen === 'putz' ? 0.15 : 0.04);
    let lang = q.i(2);
    const B = [];
    for (let i = 0; i < n; i++) {
      const a = (i * top) / n,
        b = ((i + 1) * top) / n,
        t = (y + a) / hoch;
      if (t > 1 && q.is(0.75)) break;
      if (eigen === 'holz' && a > 0.9) break;
      if (!da((a + b) / 2)) continue;
      lang ^= 1;
      const welle = 0.72 + 0.38 * Math.sin(i * 0.9 + q.r(-0.4, 0.4)),
        w = platz(ops, u, e, a, b, Math.min(breit, e > 0 ? m.L - u : u) * welle * lerp(1, 0.55, clamp(t)) * (lang ? 1.12 : 0.72) * q.r(0.85, 1.15));
      if (w >= 0.12) B[i] = [a, b, w, lang];
    }
    // einzelne verlorene Lagen zwischen Fenster und Gesims fallen weg
    const lauf = (i) => {
      let l = 1;
      for (let j = i; B[--j]; ) l++;
      for (let j = i; B[++j]; ) l++;
      return l;
    };
    for (let i = 0; i < n; i++) {
      if (!B[i] || lauf(i) < Math.min(3, n)) continue;
      const [a, b, w, lang] = B[i];
      if (eigen === 'fach' || eigen === 'putz') {
        if (A === 'stein' && eigen === 'fach') g.bild(m, e > 0 ? u : u - w, e > 0 ? u + w : u, a, b, 0.018, M.bruch, c);
        else lage(g, m, u, e, w, a, b, A, c, q, { vor, rand: eigen === 'putz' ? c : 0 });
        // am Rand liegen echte Steine über dem Pfosten
        if (eigen === 'fach' && lang) {
          const l = Math.min(w, A === 'ziegel' ? q.r(0.24, 0.4) : q.r(0.3, 0.5));
          g.brick(m, e > 0 ? u - 0.04 : u - l, e > 0 ? u + l : u + 0.04, a + 0.01, b - 0.01, -0.02, vor + q() * 0.02, A === 'ziegel' ? vary(q, c, 0.14) : stoneC(q, c, 0.75));
        }
      } else {
        // Mauer an Mauer: die Lagen verzahnen sich
        if (!lang && q.is(0.7)) continue;
        g.brick(m, e > 0 ? u - 0.04 : u - w, e > 0 ? u + w : u + 0.04, a + 0.01, b - 0.01, -0.02, vor + q() * 0.02, A === 'ziegel' ? vary(q, c, 0.14) : stoneC(q, c, 0.75));
      }
    }
  }
  g.r = r0;
  g.hn = hn;
  g.mk = mk;
}
// Unregelmäßige Grenze im eigenen Haus: das Mauerwerk unten steigt in Stufen in die Wand darüber
export function stufen(g, m, { h, ops, art, c, m0, q }) {
  const r0 = g.r,
    hn = g.hn,
    mk = g.mk,
    f1 = q() * 6,
    f2 = q() * 6,
    hm = q.r(0.6, 1.15);
  g.r = q;
  for (let u = 0; u < m.L - 0.05; ) {
    let b = u + q.r(0.3, 0.62);
    if (m.L - b < 0.25) b = m.L;
    const x = (u + b) / 2,
      ecke = Math.max(0, 1 - Math.min(x, m.L - x) / 1.1);
    let v = clamp(hm * (0.35 + 0.5 * Math.sin(x * 1.3 + f1) + 0.35 * Math.sin(x * 2.9 + f2)) + ecke * 0.7 + q.r(-0.08, 0.08), 0, h * 0.7);
    for (const o of ops) if (b > o.u - o.w / 2 - 0.2 && u < o.u + o.w / 2 + 0.2) v = Math.min(v, (o.v ?? 0) - 0.2);
    const n = Math.round(v / 0.27);
    for (let i = 0; i < n; i++) {
      if (m0 === 'fach' && art === 'stein') g.bild(m, u, b, i * 0.27, (i + 1) * 0.27, 0.018, M.bruch, c);
      else if (m0 === 'fach' || art === 'ziegel') g.bild(m, u, b, i * 0.27, (i + 1) * 0.27, 0.018, M.verband, c);
      else g.brick(m, u + 0.01, b - 0.01, i * 0.27 + 0.01, (i + 1) * 0.27 - 0.01, -0.02, 0.03 + q() * 0.02, stoneC(q, c, 0.75));
    }
    u = b;
  }
  g.r = r0;
  g.hn = hn;
  g.mk = mk;
}
// Dächer an der Kehle: nahe am anderen Dach mischen sich dessen Ziegel darunter
export function kehle(PL) {
  const L = PL.rel.filter(({ O }) => !O.box && (O.s.rk !== PL.s.rk || O.s.rc !== PL.s.rc) && O.s.rk !== 'stroh' && PL.s.rk !== 'stroh').map(({ O }) => [O, paar(PL.it, O.it, 9)]);
  if (!L.length) return null;
  return (p) => {
    for (const [O, q] of L) {
      const [x, z] = loc(O, p[0], p[2]),
        d = Math.abs(p[1] - roofY(O, x, z));
      // roofY kennt am Giebel kein Ende
      if (d < 0.62 && Math.abs(x) < endX(O, x > 0 ? 0 : 1) + 0.15) {
        // Zufall aus dem Ort, damit nichts springt, wenn sich nur der Schnitt ändert
        const w = Math.sin(p[0] * 91.7 + p[2] * 47.3 + p[1] * 13.1) * 4375.5;
        if (w - Math.floor(w) > d / 0.62 + 0.18) return vary(q, O.s.rc, 0.14);
      }
    }
    return null;
  };
}
