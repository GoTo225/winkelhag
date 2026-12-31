// Stadtmauer: Grundriss. Aus den gezogenen Punkten werden Mauerstücke, Türme und Tore, jedes ein eigenes kleines Ding,
// damit beim Ziehen nur neu gebaut wird, was sich geändert hat. Rechnet nur, zeichnet nichts.
import { seaAt } from './sea.js';
import { rng, clamp, lerp, hyp, inside, FOOT, sample } from './util.js';
import { bauwerke, schnitte, strecken, kreuz, anlehnen, laeufe, wandhoehe, podest } from './fort-verbund.js';
export const STARK = { 1: 0.6, 2: 0.8, 3: 1.15 }; // halbe Mauerdicke
const DICHT = { viel: 11, normal: 17, wenig: 27, ohne: 1e9 };
export const isRing = (P) => P.length > 3 && hyp(P[0][0] - P.at(-1)[0], P[0][1] - P.at(-1)[1]) < 0.1;
const near = (p, q, m) => hyp(p[0] - q[0], p[1] - q[1]) < m;
// Eckpunkte ohne Doppelte
export function corners(pts) {
  const shut = isRing(pts),
    P = [];
  for (const p of pts) if (!P.length || !near(P.at(-1), p, 1)) P.push(p);
  if (shut) while (P.length > 3 && near(P[0], P.at(-1), 1)) P.pop();
  return { P, shut: shut && P.length > 2 };
}
// Offene Enden im Meer: die Mauer hört mit den Füßen im Wasser auf, dort steht der Endturm
function amUfer(P) {
  const nass = (p) => seaAt(p[0], p[1]) > 1.6;
  if (P.every(nass)) return;
  for (let k = 0; k < 2; k++) {
    while (P.length > 2 && nass(P[0]) && nass(P[1])) P.shift();
    if (nass(P[0])) {
      let a = 0, b = 1; // a nass, b trocken
      const [p, q] = P,
        at = (t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
      for (let i = 0; i < 12; i++) nass(at((a + b) / 2)) ? (a = (a + b) / 2) : (b = (a + b) / 2);
      const e = at(b);
      if (hyp(e[0] - q[0], e[1] - q[1]) > 3) P[0] = [...e, ...p.slice(2)];
      else if (P.length > 2) P.shift();
    }
    P.reverse();
  }
}
const area = (P) => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
// Auf welcher Seite liegt draußen? 1 = links der Linie (Normale -dz, dx)
export const side = (it, P, shut) => (shut ? (area(P) > 0 ? -1 : 1) * (it.dreh ? -1 : 1) : (it.si || 1) * (it.dreh ? -1 : 1));
// Linie um d nach außen versetzt, Ecken auf Gehrung und bei spitzen Winkeln gekappt
export function offset(P, shut, si, d) {
  const n = P.length,
    N = (i) => {
      const a = P[(i + n) % n],
        b = P[(i + 1) % n],
        l = hyp(b[0] - a[0], b[1] - a[1]) || 1;
      return [(-(b[1] - a[1]) / l) * si, ((b[0] - a[0]) / l) * si];
    };
  return P.map((p, i) => {
    const a = shut || i ? N(i - 1 < 0 ? n - 1 : i - 1) : N(0),
      b = shut || i < n - 1 ? N(i) : a,
      x = a[0] + b[0],
      z = a[1] + b[1],
      l = x * x + z * z,
      k = l < 0.7 ? 1.7 / Math.sqrt(l || 1) : 2 / l;
    return [p[0] + x * k * d, p[1] + z * k * d];
  });
}
// Wo kreuzen Wege? [{e Kante, u Stelle, w Breite des Durchgangs, y Höhe}]
function crossings(E, paths) {
  const o = [];
  for (const w of paths) {
    const p = w.pts;
    E.forEach((e, i) => {
      const x0 = Math.min(e.a[0], e.b[0]) - 1, x1 = Math.max(e.a[0], e.b[0]) + 1, z0 = Math.min(e.a[1], e.b[1]) - 1, z1 = Math.max(e.a[1], e.b[1]) + 1;
      if (w.b && (w.b[0] > x1 || w.b[2] < x0 || w.b[1] > z1 || w.b[3] < z0)) return;
      for (let j = 0; j < p.length - 1; j++) {
        const q = p[j], n = p[j + 1];
        if ((q.x < x0 && n.x < x0) || (q.x > x1 && n.x > x1) || (q.z < z0 && n.z < z0) || (q.z > z1 && n.z > z1)) continue;
        const rx = n.x - q.x, rz = n.z - q.z,
          D = e.tx * rz - e.tz * rx;
        if (Math.abs(D) < 1e-6) continue;
        const u = ((q.x - e.a[0]) * rz - (q.z - e.a[1]) * rx) / D,
          t = ((q.x - e.a[0]) * e.tz - (q.z - e.a[1]) * e.tx) / D;
        if (u < 0 || u > e.L || t < 0 || t >= 1) continue;
        const sn = Math.abs(D) / (hyp(rx, rz) || 1);
        o.push({ e: i, u, w: clamp((w.w + 0.5) / Math.max(0.62, sn), 1.9, 5.4), y: lerp(q.y ?? 0, n.y ?? 0, t), pw: w.w });
      }
    });
  }
  return o;
}
// Mauerarten. n Name, o Vorgaben fürs Werkzeug, tt Turmformen, kr deren Abschluss, fo Torformen, dk Wehrgang, inn Stadtseite
const ENDTURM = { bunt: ['eck', 'eck', 'rund', 'acht'], back: ['eck'], hoch: ['eck', 'rund'], fach: ['eck'], pult: ['eck'], bast: ['eck'], haus: ['eck', 'rund'], alt: ['eck', 'rund'] }; // vor einem Gebäude
export const ARTEN = {
  bunt: { n: 'Stadtmauer', o: { h: 4.5, d: 2 } },
  pult: { n: 'Pultdachgang', o: { h: 4, d: 2 }, dk: ['pult'], inn: ['holz', 'holz', 'glatt'], tt: ['eck', 'halb', 'eck', 'rund'], kr: { eck: ['giebel', 'zelt', 'giebel', 'stube'], halb: ['kegel'], rund: ['kegel'] }, fo: ['turm', 'haus'] },
  back: { n: 'Backsteinmauer', o: { h: 5, d: 2 }, st: 'ziegel', dk: ['offen'], inn: ['bogen'], str: 0, tt: ['eck', 'acht', 'eck', 'rund', 'halb'], kr: { eck: ['giebel', 'zinnen', 'giebel'], acht: ['kegel', 'zinnen'], rund: ['kegel', 'zinnen'], halb: ['zinnen'] }, fo: ['turm', 'turm', 'doppel'] },
  hoch: { n: 'Hohe Quadermauer', o: { h: 6.5, d: 2 }, dk: ['offen'], inn: ['glatt', 'bogen'], str: 0, tt: ['rund', 'rund', 'eck', 'acht'], kr: { rund: ['zinnen', 'helm', 'zinnen'], eck: ['zinnen', 'helm'], acht: ['helm', 'zinnen'] }, fo: ['doppel', 'turm'] },
  fach: { n: 'Fachwerkgang', o: { h: 3.25, d: 2 }, dk: ['fach'], inn: ['holz', 'bogen'], tt: ['eck', 'rund', 'eck', 'acht'], kr: { eck: ['stube', 'stube', 'zelt'], rund: ['stube'], acht: ['stube', 'kegel'] }, fo: ['haus'] },
  haus: { n: 'Mauer mit Häuschen', o: { h: 4.75, d: 2 }, dk: ['offen', 'dach', 'offen', 'pult'], inn: ['glatt'], tt: ['halb', 'eck', 'rund'], hs: 1 },
  zwei: { n: 'Doppelmauer', o: { h: 5.5, d: 2 }, zw: 1 },
  bast: { n: 'Bastionsmauer', o: { h: 3.75, d: 3 }, dk: ['offen'], inn: ['glatt'], str: 0, tt: ['bastion', 'rondell', 'bastion'], kr: {}, fo: ['portal'] },
  alt: { n: 'Alte Mauer', o: { h: 4, d: 2 }, dk: ['offen'], inn: ['glatt'], tt: ['rund', 'halb', 'eck'], kr: { rund: ['zinnen'], halb: ['zinnen'], eck: ['zinnen', 'zelt'] }, fo: ['turm', 'haus'] },
  erd: { n: 'Erdwall', o: { h: 2.25, d: 1 }, st: 'palisade' },
  palisade: { n: 'Palisade', o: { h: 3.25, d: 1 }, st: 'palisade' },
};
const TYPEN = ['rund', 'rund', 'eck', 'halb', 'halb', 'acht', 'eck', 'warte'],
  KRONE = { rund: ['kegel', 'kegel', 'zinnen', 'stube'], acht: ['kegel', 'stube', 'zinnen', 'kegel'], eck: ['stube', 'zelt', 'zinnen', 'giebel'], halb: ['zinnen', 'zinnen', 'kegel'], warte: ['stube', 'kegel', 'zinnen'], bastion: ['zinnen'], stumpf: ['zinnen'], rondell: ['zinnen'] };
// Andere Mauern in der Nähe, mit Enden wie gezogen. Eine Palisade überlässt den gemeinsamen Turm der Steinmauer
const rang = (it) => ((it.st || ARTEN[it.art]?.st) === 'palisade' ? 1e9 : it.t === 'wall' ? 5e8 : 0) + it.id;
function nachbarn(it, P, items) {
  const o = [],
    kasten = (P) => P.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]),
    a = kasten(P);
  for (const q of items) {
    if (q.id === it.id || !q.pts || q.pts.length < 2 || !(q.t === 'fort' || (q.t === 'wall' && (q.kind || 'mauer') === 'mauer' && (q.h || 2) >= 3.4))) continue;
    const { P: Q, shut } = corners(q.pts),
      b = kasten(Q);
    if (Q.length < 2 || a[0] - 4 > b[2] || a[2] + 4 < b[0] || a[1] - 4 > b[3] || a[3] + 4 < b[1]) continue;
    if (shut) Q.push(Q[0]);
    o.push({ it: q, P: Q, shut, th: q.t === 'wall' ? 0.42 : STARK[q.d] || STARK[2], vor: rang(q) < rang(it) });
  }
  return o;
}
// Gebäude auf der Stadtseite, deren Hof bis an die Mauer reicht: [von, bis, Art], auf ganze Meter
const hofart = (b) => (b.t === 'barn' || b.t === 'hof' ? 'hof' : 'haus');
function hoefe(a, b, e, th, bau) {
  const L = hyp(b[0] - a[0], b[1] - a[1]),
    o = [];
  for (const q of bau) {
    if (q.b.t === 'burg') continue;
    const x = q.x - a[0],
      z = q.z - a[1],
      u = x * e.tx + z * e.tz,
      d = -(x * e.nx + z * e.nz) - th - (q.b.r || Math.min(q.b.w, q.b.d) / 2);
    if (d > 0 && d < 8 && u > -q.R && u < L + q.R) o.push([Math.round(u - q.R), Math.round(u + q.R), hofart(q.b)]);
  }
  return o.length ? o : undefined;
}
// Alle Teile einer Stadtmauer. paths: Wege mit Höhen, items: alles, was herumsteht.
// geo: { h(x, z) Boden, base(b) Fußboden eines Bauwerks, virt Teile zusammengesetzter Dinge }. Ohne geo steht die Mauer für sich
// Höhe des Mauerstücks, das am Punkt a beginnt: a[5] mehr oder weniger als die ganze Mauer
export const hoch = (it, a) => (a[5] ? clamp(it.h + a[5], 2, 9) : it.h);
export function layout(it, paths, items, pre = '', geo = null) {
  const { P, shut } = corners(it.pts),
    A = ARTEN[it.art] || {};
  if (P.length < 2) return [];
  if (!shut) amUfer(P);
  const bau = geo ? (geo.bau ??= bauwerke(items, geo.virt)) : [],
    andere = geo && !it.low ? nachbarn(it, P, items) : [];
  if (geo && !shut) for (const k of [0, 1]) strecken(P, k, bau, andere);
  it = { ...it, st: it.st || A.st };
  const n = P.length,
    si = side(it, P, shut),
    E = [],
    holz = it.st === 'palisade',
    th = STARK[it.d] || STARK[2],
    low = !!it.low;
  let s0 = 0;
  for (let i = 0; i < (shut ? n : n - 1); i++) {
    const a = P[i], b = P[(i + 1) % n], L = hyp(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
    E.push({ a, b, L, tx, tz, nx: -tz * si, nz: tx * si, s0, i, h: hoch(it, a) });
    s0 += L;
  }
  const S = { sd: it.seed, h: it.h, th, st: it.st, sc: it.sc, zf: it.zf, rk: it.rk, rc: it.rc, si, art: it.art, of: it.id, low: low || undefined },
    R = (...a) => rng(it.seed, ...a),
    out = [],
    // s = Stelle entlang der Linie. Unsichtbar für JSON, sonst würde ein neuer Punkt vorn alles dahinter neu bauen
    add = (o, s) => out.push(Object.defineProperty(o, 's', { value: s })),
    at = (e, u) => [e.a[0] + e.tx * u, e.a[1] + e.tz * u];
  const C = schnitte(E, th, it.h, bau, geo), // Bauwerke, die auf der Mauer stehen
    imBau = (e, u, m = 0) => e && C[e.i].some((c) => u > c.a - m && u < c.b + m);
  // ---------- Tore ----------
  const X = crossings(E, paths).map((x) => ({ ...x, s: E[x.e].s0 + x.u })).sort((a, b) => a.s - b.s),
    G = [];
  // Ring ohne Straße: ein Tor muss trotzdem sein, möglichst zur nächsten Straße hin
  if (shut && !X.length) {
    let b = null;
    for (const e of E) {
      if (e.L < 8) continue;
      const m = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2];
      let d = 200 - e.L;
      for (const w of paths) for (const q of w.pts) d = Math.min(d, hyp(q.x - m[0], q.z - m[1]));
      if (!b || d < b.d - 1) b = { d, e };
    }
    if (b) X.push({ e: b.e.i, u: b.e.L / 2, w: 2.8, pw: 2.2, y: -9, s: b.e.s0 + b.e.L / 2 });
  }
  for (const x of X) {
    if (imBau(E[x.e], x.u, x.w / 2 + 0.3)) continue; // der Weg führt durch das Haus
    const q = G.find((q) => q.e === x.e && Math.abs(q.u - x.u) < (q.w + x.w) / 2 + 0.8);
    if (q) {
      // Gabelung: ein breites Tor für beide
      const a = Math.min(q.u - q.w / 2, x.u - x.w / 2), b = Math.max(q.u + q.w / 2, x.u + x.w / 2);
      q.u = (a + b) / 2;
      q.w = Math.min(5.4, b - a);
      q.pw = Math.max(q.pw, x.pw);
      q.y = Math.max(q.y, x.y);
    } else G.push(x);
  }
  const node = new Map(); // Tor genau an einer Ecke
  for (const g of [...G]) {
    const e = E[g.e], c = g.w / 2 + 1.1,
      k = g.u < c && (shut || g.e > 0) ? g.e : e.L - g.u < c && (shut || g.e < E.length - 1) ? (g.e + 1) % n : -1;
    if (k < 0) continue;
    G.splice(G.indexOf(g), 1);
    const o = node.get(k);
    if (!o || o.w < g.w) node.set(k, g);
  }
  const big = Math.max(0, ...X.map((x) => x.pw));
  const form = (g, room, id) => {
    const l = [],
      q = R(id, 61);
    if (holz) return room > g.w / 2 + 1.7 ? 'holz' : 'holzklein';
    if (low) return room > g.w / 2 + 1.3 ? 'vor' : 'klein';
    if (g.pw < 1.7) return 'klein';
    if (A.fo) return room > g.w / 2 + 3.4 ? q.p(A.fo) : room > g.w / 2 + 1.5 ? A.fo.find((f) => f !== 'doppel') || 'turm' : 'klein';
    if (room > g.w / 2 + 3.4) l.push('doppel', 'doppel', ...(g.pw >= big - 0.1 ? ['doppel', 'doppel'] : []));
    if (room > g.w / 2 + 1.5) l.push('turm', 'haus');
    return l.length ? q.p(l) : 'klein';
  };
  const arm = { portal: 1.5, doppel: 1.6, turm: 1.0, haus: 1.1, klein: 0.35, vor: 0.8, holz: 0.8, holzklein: 0.15 };
  // ---------- Treffen und Kreuzungen mit anderen Mauern ----------
  // Eine von beiden stellt dort den Turm, die andere endet darin
  const treff = E.map(() => []),
    ecke = new Map(); // Treffpunkt an einer eigenen Ecke: Richtungen und Höhen der anderen Mauer
  for (const m of andere)
    for (const e of E)
      for (let j = 1; j < m.P.length; j++) {
        const [p, q] = [m.P[j - 1], m.P[j]],
          l = hyp(q[0] - p[0], q[1] - p[1]),
          vx = (q[0] - p[0]) / l,
          vz = (q[1] - p[1]) / l,
          // ein Ende kurz vor der Linie zählt schon als Treffen, strecken zieht es heran
          va = !m.shut && j === 1 ? 1.7 + th : 0.05,
          vb = !m.shut && j === m.P.length - 1 ? 1.7 + th : 0.05,
          x = kreuz(e.a[0] - e.tx * 0.05, e.a[1] - e.tz * 0.05, e.b[0] + e.tx * 0.05, e.b[1] + e.tz * 0.05, [p[0] - vx * va, p[1] - vz * va], [q[0] + vx * vb, q[1] + vz * vb]);
        if (!x || x.sn < 0.3) continue;
        const u = clamp(x.s * (e.L + 0.1) - 0.05, 0, e.L),
          s = x.t * (l + va + vb) - va,
          na = [];
        if (s > 0.8) na.push([+Math.atan2(-vx, -vz).toFixed(2), m.it.h]);
        if (l - s > 0.8) na.push([+Math.atan2(vx, vz).toFixed(2), m.it.h]);
        // an der Ecke der anderen Mauer: auch deren zweite Kante geht hier weg
        const k = u < 2.6 ? e.i : e.L - u < 2.6 ? (e.i + 1) % n : -1;
        if (imBau(e, u, 0.5)) continue;
        if (m.vor) {
          // die Ecke der anderen Mauer hat ihren eigenen Turm
          treff[e.i].push({ u, weg: 1 });
          if (k >= 0 && (k === e.i ? u : e.L - u) < 0.6) ecke.set(k, null);
        } else if (k >= 0) {
          if (ecke.get(k) !== null) ecke.set(k, [...(ecke.get(k) || []), ...na]);
        } else {
          const t = treff[e.i].find((t) => Math.abs(t.u - u) < 3);
          t ? t.na?.push(...na) : treff[e.i].push({ u, na, r: Math.max(th, m.th) + 0.95 });
        }
      }
  // ---------- Pfosten entlang der Linie: Türme, Tore, Ecken ----------
  const ends = [false, false];
  if (!shut)
    for (const k of [0, 1]) {
      // Ende im Haus oder an einer anderen Mauer: kein Turm
      const p = k ? P.at(-1) : P[0];
      if (geo && ecke.get(k ? n - 1 : 0) !== undefined) ends[k] = ecke.get(k ? n - 1 : 0) === null;
      else ends[k] = items.some(
        (o) => (FOOT[o.t] && inside(o, p[0], p[1], 0.7)) || (o.t === 'fort' && o.id !== it.id && o.pts.some((q, i) => i && segD(o.pts[i - 1], q, p[0], p[1]) < 1.6)),
      );
    }
  let prev = '', cnt = 0;
  // mehr: Richtungen und Höhen anderer Mauern, die hier ankommen
  const tower = (s, id, x, z, e1, e2, fix, pt, room = 9, mehr = null, mind = 0) => {
    const q = R(id, 7),
      nx = (e1?.nx ?? e2.nx) + (e2?.nx ?? e1.nx), nz = (e1?.nz ?? e2.nz) + (e2?.nz ?? e1.nz),
      l = hyp(nx, nz) || 1,
      bend = e1 && e2 ? e1.tx * e2.tx + e1.tz * e2.tz : 1,
      base = Math.max(1.55, th + 0.75);
    // Zwei verschieden hohe Stücke: der Turm ist für beide da, wie bei einer fremden Mauer
    const h = Math.min(e1?.h ?? 99, e2?.h ?? 99),
      fremd = mehr;
    if (e1 && e2 && e1.h !== e2.h) {
      const [x, z] = e1.h > e2.h ? [-e1.tx, -e1.tz] : [e2.tx, e2.tz];
      mehr = [...(mehr || []), [+Math.atan2(x, z).toFixed(2), Math.max(e1.h, e2.h)]];
    }
    let ty = pt?.[3] || (it.tt && it.tt !== 'mix' ? it.tt : null);
    if (it.tt === 'ohne' && !pt?.[3]) ty = mehr ? null : 'weg';
    if (fremd && ['weg', 'knick', 'bastion', 'rondell', 'halb'].includes(ty)) ty = null;
    if (ty === 'weg') {
      if (bend > 0.985) return;
      ty = 'knick';
    }
    if (low) ty ??= 'stumpf';
    if (holz) ty = 'holz';
    if (!ty) {
      const L = fremd ? ['eck', 'eck', 'rund', 'acht'] : A.tt || TYPEN.filter((t) => t !== prev);
      for (let i = 0; i < 6 && (!ty || (ty === 'warte' && (i > 4 ? false : cnt % 5 !== 3))); i++) ty = q.p(L);
      if (ty === 'warte' && prev === 'warte') ty = 'eck';
    }
    prev = ty;
    cnt++;
    // Diese Formen haben nur einen Wehrgang, siehe fortt
    if (mehr && !fremd && ['weg', 'knick', 'bastion', 'rondell', 'halb'].includes(ty)) ty = 'eck';
    const r = Math.max(mind, Math.min(room, { knick: th + 0.1, bastion: it.art === 'bast' ? 3.9 : 3.1, rondell: 3.3, stumpf: 1.7, warte: base + 0.05, holz: 1.25, eck: base + q.r(0, 0.25), halb: base + q.r(0.15, 0.5) }[ty] ?? base + q.r(0, 0.45))),
      hh = { knick: 0.12, bastion: it.art === 'bast' ? 0.1 : -0.5, rondell: 0.1, stumpf: 0.5, warte: q.r(4.4, 6), holz: 1.6 }[ty] ?? q.p([1.3, 1.8, 2.4, 3]);
    add({
      ...S,
      id: pre + it.id + ':t' + id,
      t: 'fortt',
      seed: (R(id, 9)() * 1e6) | 0,
      x: +x.toFixed(2), z: +z.toFixed(2), r: +r.toFixed(2),
      rot: Math.atan2(nx / l, nz / l),
      h,
      ty, up: +(hh + (pt?.[4] || 0)).toFixed(2),
      top: A.kr && !it.tk ? q.p(A.kr[ty] || KRONE[ty] || ['zinnen']) : it.tk && KRONE[ty]?.includes(it.tk) ? it.tk : it.tk === 'zinnen' || it.tk === 'kegel' ? (ty === 'eck' && it.tk === 'kegel' ? 'zelt' : it.tk) : q.p(KRONE[ty] || ['zinnen']),
      na: [e1 && [-e1.tx, -e1.tz], e2 && [e2.tx, e2.tz]].filter(Boolean).map((d) => +Math.atan2(d[0], d[1]).toFixed(2)),
      knick: bend < 0.97 ? 1 : 0,
      nb: mehr?.length ? mehr : undefined,
      pk: id,
    }, s);
    return r;
  };
  const gate = (s, id, x, z, e, g, room, tx = e.tx, tz = e.tz, nx = e.nx, nz = e.nz) => {
    const fo = form(g, room, id),
      a = g.w / 2 + arm[fo];
    add({
      ...S,
      id: pre + it.id + ':g' + id,
      t: 'fortg',
      seed: (R(id, 19)() * 1e6) | 0,
      x: +x.toFixed(2), z: +z.toFixed(2), w: +(2 * a + 0.6).toFixed(2), d: 3.4,
      rot: Math.atan2(nx, nz),
      h: e.h,
      fo, gw: +g.w.toFixed(2), y: +g.y.toFixed(1), mo: it.mo || undefined, zw: it.zw || A.zw ? 1 : undefined, pw: g.pw,
    }, s);
    return a;
  };
  const step = DICHT[it.td] || DICHT.normal,
    trim = {}; // so weit reicht der Turm an Ecke i in die Mauer
  const put = (i) => {
    const p = P[i], e1 = shut || i ? E[(i - 1 + E.length) % E.length] : null, e2 = shut || i < n - 1 ? E[i] : null,
      g = node.get(i);
    if (g) {
      const a = e1 || e2, b = e2 || e1;
      let tx = a.tx + b.tx, tz = a.tz + b.tz;
      const l = hyp(tx, tz) || 1;
      tx /= l; tz /= l;
      return (trim[i] = gate(e2?.s0 ?? s0, 'n' + i, p[0], p[1], a, g, Math.min(a.L, b.L) * 0.6, tx, tz, -tz * si, tx * si));
    }
    if ((!e1 && ends[0]) || (!e2 && ends[1])) return (trim[i] = 0);
    // die Ecke liegt in einem Gebäude oder im Turm einer anderen Mauer
    if (imBau(e1, e1?.L - 0.02) || imBau(e2, 0.02)) return (trim[i] = 0);
    if (ecke.get(i) === null) return (trim[i] = 0);
    // Tor dicht an der Ecke: der Turm rückt zusammen
    let room = 9;
    for (const q of G) {
      if (e2 && q.e === e2.i) room = Math.min(room, q.u - q.w / 2 - 0.15);
      if (e1 && q.e === e1.i) room = Math.min(room, e1.L - q.u - q.w / 2 - 0.15);
    }
    return (trim[i] = tower(e2?.s0 ?? s0, i, p[0], p[1], e1, e2, true, p, Math.max(1, room), ecke.get(i)) ?? -0.02);
  };
  put(0);
  let wn = 0;
  // Ein Bauwerk steht auf der Mauer: davor und dahinter endet sie mit Pforte in die Wand oder mit einem Endturm
  const bruch = (e, p, from, seg, auf) => {
    const c = p.c,
      rt = holz ? 1.25 : th + 0.8, // halbe Breite der Endtürme
      ende = (art, pt, n, id, t) => (art === 'tuer' && !low ? { id, t, p: pt.map((v) => +v.toFixed(2)), n: n.map((v) => +v.toFixed(3)) } : null),
      turm = (u, k) => {
        const [x, z] = at(e, u),
          vor = [prev, cnt]; // die übrigen Türme bleiben, wie sie sind
        const t = tower(e.s0 + u, e.i + '.' + (p.k + k), x, z, k ? null : e, k ? e : null, false, [0, 0, 1, holz ? null : R(e.i, p.k, 23).p(ENDTURM[it.art] || ENDTURM.bunt)], rt, null, rt);
        [prev, cnt] = vor;
        return t;
      };
    if (c.hier && from) {
      const platz = c.a - from.u - Math.max(0, from.t);
      if (c.art === 'turm' && !low && platz > 2 * rt + 0.4) {
        const u = c.a - rt + 0.4;
        seg(from.u, from.t, u, turm(u, 0), from.k, [auf]);
      } else seg(from.u, from.t, c.a + (c.art === 'tuer' ? 0.3 : 0.6), 0, from.k, [auf, platz > 0.8 ? ende(c.art, c.pa, c.na, c.id, c.t) : null]);
    }
    if (!c.dort) return null;
    const art = c.art2 || c.art,
      nach = posten(e, c.b);
    if (art === 'turm' && !low && nach > 2 * rt + 0.4) {
      const u = c.b + rt - 0.4;
      return { u, t: turm(u, 1), k: p.k + 1 };
    }
    return { u: c.b - (art === 'tuer' ? 0.3 : 0.6), t: 0, k: p.k + 1, auf: nach > 0.8 ? ende(art, c.pb, c.nb, c.id2 ?? c.id, c.t2 || c.t) : null };
  };
  // Wie viel gerade Mauer bleibt hinter u bis zum nächsten Tor, Bauwerk oder Eckturm?
  const posten = (e, u) => {
    let m = e.L - u - (imBau(e, e.L - 0.02) ? 0 : 1.7);
    for (const g of G) if (g.e === e.i && g.u > u) m = Math.min(m, g.u - g.w / 2 - 1.2 - u);
    for (const c of C[e.i]) if (c.a > u) m = Math.min(m, c.a - u);
    for (const t of treff[e.i]) if (t.u > u) m = Math.min(m, t.u - 1.5 - u);
    return m;
  };
  // Wie viel Platz nimmt die Mauer um die Ecke auf der Stadtseite weg? c Ecke, b Stück bis zu ihr
  const winkel = (c, b) => {
    const p = shut || c ? E[(c - 1 + E.length) % E.length] : null,
      q = shut || c < n - 1 ? E[c] : null;
    if (!p || !q || q.tx * p.nx + q.tz * p.nz > -0.05) return 0.35;
    const t = Math.acos(clamp(p.tx * q.tx + p.tz * q.tz, -1, 1)); // so weit knickt die Mauer zur Stadt
    return Math.max(0.35, +((th + 2.1) * Math.tan(t / 2) - b).toFixed(1));
  };
  E.forEach((e, i) => {
    const j = (i + 1) % n,
      own = G.filter((g) => g.e === i).sort((a, b) => a.u - b.u),
      posts = [];
    own.forEach((g, k) => {
      const l = k ? (g.u - own[k - 1].u) / 2 - 0.4 : g.u - (node.has(i) ? 3 : 1.7),
        r = k < own.length - 1 ? (own[k + 1].u - g.u) / 2 - 0.4 : e.L - g.u - (node.has(j) ? 3 : 1.7);
      posts.push({ u: g.u, g, room: Math.min(l, r), id: i + '.' + k });
    });
    // Türme in regelmäßigem Abstand, Tore haben Vorrang
    for (let u = step, k = 1; e.L - u > step * 0.55; u += step, k++) if (!own.some((g) => Math.abs(g.u - u) < g.w / 2 + 6) && !imBau(e, u, 4.5) && !treff[i].some((t) => Math.abs(t.u - u) < 6)) posts.push({ u, k });
    C[i].forEach((c, k) => posts.push({ u: (c.a + c.b) / 2, c, k: 900 + k * 2 }));
    treff[i].forEach((t, k) => !own.some((g) => Math.abs(g.u - t.u) < g.w / 2 + 1.5) && posts.push({ u: t.u, x: t, k: 960 + k }));
    posts.sort((a, b) => a.u - b.u);
    let from = null;
    const seg = (a, ta, b, tb, key, an) => {
      const u0 = a + Math.max(0, ta - 0.45), u1 = b - Math.max(0, tb - 0.45);
      if (u1 - u0 < 0.35) return;
      const q = R(i, key, 31),
        va = at(e, u0), vb = at(e, u1),
        // für die Stadtseite: Tor am Anfang (1) oder Ende (2), Platz an den Ecken
        wa = (String(key)[0] === 'g' ? 1 : 0) + (own.some((g) => g.u > u1 - 0.3 && g.u - g.w / 2 - u1 < 2.6) ? 2 : 0),
        ek = [winkel(i, u0), winkel(j, e.L - u1)];
      if (!(key >= 900)) wn++;
      add({
        ...S,
        id: pre + it.id + ':w' + i + '.' + key,
        t: 'fortw',
        h: e.h,
        seed: (q() * 1e6) | 0,
        pts: [va, vb].map((p) => p.map((v) => +v.toFixed(2))),
        w: 2 * th,
        dk: low ? 'offen' : it.dk || q.p(A.dk || ['offen', 'offen', 'offen', 'offen', 'dach', 'hurde', 'offen']),
        inn: q.p(A.inn || ['bogen', 'holz', 'glatt', 'holz']),
        str: q.is(A.str ?? 0.45) ? 1 : 0,
        hs: A.hs && !low && !(!low && u1 - u0 > 9 && wn % 3 === 1) ? 1 : undefined,
        tr: !low && u1 - u0 > 9 && wn % 3 === 1 ? 1 : 0,
        an: an?.some(Boolean) ? an : undefined,
        wa: (!low && wa) || undefined,
        ek: low || (ek[0] === 0.35 && ek[1] === 0.35) ? undefined : ek,
        hf: low ? undefined : hoefe(va, vb, e, th, bau),
      }, e.s0 + (u0 + u1) / 2);
    };
    // erst die Ecke am Ende bestimmen, damit die Reihenfolge entlang der Linie stimmt
    from = { u: 0, t: trim[i] ?? 0, k: 0 };
    let auf = null; // Pforte am Anfang des nächsten Stücks
    for (const p of posts) {
      if (p.c) {
        from = bruch(e, p, from, seg, auf);
        auf = from?.auf;
        continue;
      }
      if (p.x?.weg) {
        // Turm der anderen Mauer: bis dicht an seine Mitte
        if (from) seg(from.u, from.t, p.u - 0.6, 0, from.k, [auf]);
        auf = null;
        from = { u: p.u + 0.6, t: 0, k: p.k };
        continue;
      }
      const [x, z] = at(e, p.u),
        vor = [prev, cnt],
        t = p.x ? tower(e.s0 + p.u, i + '.' + p.k, x, z, e, e, false, null, 9, p.x.na, p.x.r) : p.g ? gate(e.s0 + p.u, p.id, x, z, e, p.g, p.room) : (tower(e.s0 + p.u, i + '.' + p.k, x, z, e, e, false, null) ?? -0.02);
      if (from) seg(from.u, from.t, p.u, t, from.k, [auf]);
      auf = null;
      if (p.x) [prev, cnt] = vor;
      from = { u: p.u, t, k: p.g ? 'g' + p.id : p.k };
    }
    if (j !== 0) put(j);
    if (from) seg(from.u, from.t, e.L, trim[j] ?? 0, from.k, [auf]);
  });
  // ---------- Hofmauern: vom Endturm am Umriss bis zum Haus, siehe fort-hof.js ----------
  if (geo)
    for (const e of E)
      for (const c of C[e.i])
        for (const k of c.id2 === undefined ? [0] : [0, 1]) {
          // zwei Bauwerke hintereinander: jedes schließt auf seiner Seite an
          const b = bau.find((q) => q.id === (k ? c.id2 : c.id)).b,
            hier = c.hier && !k,
            dort = c.dort && (k || c.id2 === undefined),
            art = k ? c.art2 : c.art;
          if (art !== 'turm' || b.t === 'burg' || b.t === 'house' || b.t === 'barn' || !(hier || dort)) continue;
          const p = (u) => at(e, u).map((v) => +v.toFixed(2)),
            hh = clamp(Math.round(it.h * (low ? 4 : 2)) / 4, 1.5, 2.5);
          add({ ...S, id: pre + it.id + ':h' + b.id + '.' + e.i, t: 'forth', hid: b.id, seed: (R(b.seed || 0, e.i, 47)() * 1e6) | 0, x: b.x, z: b.z, w: b.w, d: b.d, r: b.r, rot: b.rot || 0, a: p(c.a), b: p(c.b), t_: [e.tx, e.tz].map((v) => +v.toFixed(4)), n: [e.nx, e.nz].map((v) => +v.toFixed(4)), hier: hier ? 1 : undefined, dort: dort ? 1 : undefined, hh }, e.s0 + (c.a + c.b) / 2 + 1e6);
        }
  // ---------- Gebäude, die Teil der Mauer sind oder an ihr lehnen ----------
  if (geo && !low) {
    for (const e of E)
      for (const c of C[e.i]) {
        const b = bau.find((q) => q.id === c.id)?.b;
        // Haus auf einer Ecke: die Schale folgt beiden Kanten
        const e2 = !c.dort && (E[e.i + 1] || (shut && E[0])),
          c2 = e2 && C[e2.i].find((q) => q.id === c.id && !q.hier && q.dort && q.art === 'tuer');
        if (c.art !== 'tuer' || c.id2 !== undefined || !c.hier || !(c.dort || c2) || !(b.t === 'house' || b.t === 'barn')) continue;
        // so hoch wie der Wehrgang, der links und rechts ankommt
        const y = [];
        for (const w of out) if (w.t === 'fortw') w.an?.forEach((a, k) => a?.id === b.id && y.push(laeufe(w, geo.h).runs.at(k ? -1 : 0).y));
        if (!y.length) continue;
        const kr = R(b.seed, 44).is(0.4) && !holz ? 1 : undefined;
        add({ ...S, id: pre + it.id + ':b' + b.id + '.' + e.i, t: 'fortb', hid: b.id, seed: (R(b.seed, 41)() * 1e6) | 0, x: b.x, z: b.z, w: b.w, d: b.d, rot: b.rot || 0, li: [e, ...(c2 ? [e2] : [])].map((e) => ({ x: +e.a[0].toFixed(2), z: +e.a[1].toFixed(2), nx: +e.nx.toFixed(4), nz: +e.nz.toFixed(4) })), in: c2 && e2.tx * e.nx + e2.tz * e.nz > 0 ? 1 : undefined, yk: +Math.max(...y).toFixed(2), kr }, e.s0 + (c.a + c.b) / 2 + 1e6);
      }
    for (const w of out.filter((o) => o.t === 'fortw'))
      for (const l of anlehnen(w, bau)) {
        const b = l.q.b;
        if (C.some((k) => k.some((c) => c.id === b.id || c.id2 === b.id))) continue;
        if (l.sg < 0) {
          w.tr = 0; // die Treppe hätte zwischen Haus und Mauer keinen Platz
          (w.bl ??= []).push([+(l.a - 4.6).toFixed(1), +(l.b + 4.6).toFixed(1)]); // hier richtet sich das Haus ein, siehe forta
        }
        // Tür vom Obergeschoss auf den Wehrgang, wenn das Haus hoch genug ist
        let br;
        if (l.sg < 0 && !holz && it.h >= 3 && w.dk === 'offen' && (b.t === 'house' || b.t === 'barn') && l.b - l.a > 2.4) {
          const u = l.a + 1.1 + R(b.seed, 45)() * (l.b - l.a - 2.2),
            q = laeufe(w, geo.h),
            y = (q.runs.find((r) => u <= r.b) || q.runs.at(-1)).y,
            y0 = geo.base(b),
            v = -th - podest(w) - Math.max(l.d, 0) - 0.4;
          if (y - y0 > 1.7 && wandhoehe(b, y0, w.pts[0][0] + q.dx * u + q.nx * v, w.pts[0][1] + q.dz * u + q.nz * v) > y + 1.95) {
            br = +u.toFixed(2);
            (w.br ??= []).push(br);
          }
        }
        add({ ...S, id: w.id.replace(':w', ':a') + '-' + b.id, t: 'forta', hid: b.id, seed: (R(b.seed || 0, 43)() * 1e6) | 0, pts: w.pts, inn: w.inn, dk: w.dk, w: 2 * th, sg: l.sg, gap: +l.d.toFixed(2), u: [l.a, l.b].map((v) => +v.toFixed(2)), rund: l.q.U.r ? 1 : undefined, br, hs: w.hs, ws: w.seed, ek: w.ek, hb: hofart(b) }, w.s + 1e6);
      }
  }
  // ---------- Zwinger: niedrige Mauer davor ----------
  if ((it.zw || A.zw) && !holz && !low) {
    const Q = offset(P, shut, si, 5.2);
    if (shut) Q.push([...Q[0]]);
    out.push(...layout({ ...it, pts: Q, h: Math.max(1.6, it.h * 0.42), low: 1, zw: 0, d: 1, art: it.art === 'zwei' ? undefined : it.art === 'alt' ? 'alt' : undefined, tt: null, td: 'wenig', dk: 'offen', dreh: shut ? it.dreh : 0, si }, paths, items, 'z', geo && { ...geo, bau }));
  }
  return out;
}
export const segD = (a, b, x, z) => {
  const dx = b[0] - a[0], dz = b[1] - a[1],
    t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1));
  return hyp(a[0] + dx * t - x, a[1] + dz * t - z);
};
// Der Graben: Linie vor der Mauer
export function moat(it) {
  if (!it.mo || it.pts.length < 2) return null;
  const { P, shut } = corners(it.pts);
  if (P.length < 2) return null;
  const si = side(it, P, shut),
    w = 4.6,
    Q = offset(P, shut, si, (STARK[it.d] || 0.8) + (it.zw || ARTEN[it.art]?.zw ? 5.6 : 0) + (it.art === 'bast' ? 1 : it.art === 'erd' ? 2.6 : 0) + 2.1 + w / 2);
  if (shut) Q.push([...Q[0]]);
  return { pts: Q.map((p) => [p[0], p[1], 1]), w, seed: 0 };
}
// Erdwall unter der Palisade, weg = Stellen, an denen Wege hindurchführen
export function damm(it, items) {
  const { P, shut } = corners(it.pts),
    Q = P.map((p) => [p[0], p[1], 1]),
    weg = [];
  if (shut) Q.push([...Q[0]]);
  for (const w of items) {
    if (w.t !== 'path') continue;
    for (const p of sample(w.pts, 1)) if (Q.some((q, i) => i && segD(Q[i - 1], q, p.x, p.z) < 6)) weg.push([+p.x.toFixed(1), +p.z.toFixed(1), w.w / 2 + 0.6]);
  }
  // Rücken und davor ein trockener Graben
  const F = offset(P, shut, side(it, P, shut), 6);
  if (shut) F.push([...F[0]]);
  return [{ pts: Q, w: 4.8, seed: 0, auf: 2.4, weg }, ...(it.mo ? [] : [{ pts: F.map((p) => [p[0], p[1], 1]), w: 2.4, seed: 0, auf: -1, weg }])];
}
