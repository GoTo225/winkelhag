// Vom Baumhaus zu gewöhnlichen Bauten: Hängebrücke, Steg, Treppe, Rutsche oder Kletternetz zu einer Tür im Obergeschoss, im
// Giebel oder in einer Gaube, zur Tür im Turm, auf den Wehrgang, die Galerie einer Windmühle oder die Plattform nebenan.
// Passt keine Brücke, hängt eine Leine. Kein Haus wird dafür neu gebaut: die Tür sitzt als eigenes Teil auf der fertigen Wand.
import { haenge, steg, rutsche, kletternetz, stab, holz, lampe, stelle, richtung, am, notiz, frei, wohl } from './verbund-baum.js';
import { fuehler, pforte } from './verbund-boden.js';
import { stelzLage } from './wunder-stelzen.js';
import { wachtLage } from './umland-bau.js';
import { single, roofY, loc, clearAt, solid } from './join.js';
import { laeufe, podest, schirm, koerper } from './fort-verbund.js';
import { bunting, laundry } from './build2.js';
import { kette } from './wunder-teile.js';
import { bar } from './harbor-parts.js';
import { rectSides } from './geo.js';
import * as B from './kapelle-teile.js';
const { P, PAL, IRON, SEIL, M, Frame, rng, lerp, clamp, hyp, vary, mixc, WL } = B;
const BREIT = 1.05,
  WAND = 0.8; // so tief ist das Podest vor einer Tür
// ---------- Wo es hingehen kann ----------
// Ein Ziel: { art, f(t) Rahmen am Fuß der Tür mit +z nach außen, t um so viel längs verschoben, lim [von, bis], h Türhöhe,
// tief Podest davor, mal Abzug } oder { punkt(A) } für Plattformen ohne Tür. an: Notiz für den Bau, wer: für welches Teil
const wand = (m, u0, v, o = 0) => (t = 0) => {
  const p = m.at(u0 + t, v, o),
    q = m.at(u0 + t, v, o + 1);
  return new Frame(p[0], p[1], p[2], Math.atan2(q[0] - p[0], q[2] - p[2]));
};
const plan = (v, it) => v.W.J.get(it.id) || single(it, v.vb.umfeld(it).y0);
// So hoch steigt das Dach hinter einer Stelle der Traufe, auch neben ihr
const first = (PL, m, u) => Math.min(...[-0.8, 0.8].map((x) => ((p) => roofY(PL, ...loc(PL, p[0], p[2])) - PL.y0 - PL.eave)(m.at(u + x, 0, 0.35 - PL.hd))));
function hausZiele(v, A) {
  const it = v.b,
    PL = plan(v, it),
    zu = [PL.gz[0], PL.gx[0], PL.gz[1], PL.gx[1]],
    // Teil der Stadtmauer: dort steht eine Schale vor der Wand
    S = [...v.W.virt.values()].filter((o) => o.t === 'fortb' && o.hid === it.id).map(schirm),
    o = [];
  const nimm = (s, m, vy, art, aus, mal) => {
    // Stelle der Wand, die dem Baumhaus am nächsten liegt
    const a = m.at(0, 0, 0),
      b = m.at(1, 0, 0),
      rand = art === 'gaube' ? 1.35 : 0.85,
      u = clamp((A.x - a[0]) * (b[0] - a[0]) + (A.z - a[2]) * (b[2] - a[2]), rand, m.L - rand);
    if (m.L < 2 * rand) return;
    const dach = (u, v, o) => {
        const p = m.at(u, v, o);
        return roofY(PL, ...loc(PL, p[0], p[2])) - PL.y0;
      },
      passt = (u, h) => [-0.66, 0, 0.66].every((x) => ((p) => solid(PL, p[0], PL.y0 + vy + h, p[2], 0, 0.12))(m.at(u + x, 0, -0.15))) && clearAt(PL, m, u, vy, 1.5, h);
    let h = 0;
    if (art === 'gaube') h = ((e) => (e > 2.35 ? 1.62 : e > 2.05 ? 1.45 : 0))(first(PL, m, u));
    // unter der Traufe bleibt Platz für den Sturz
    else for (const k of [1.92, 1.75, 1.58]) if (!h && passt(u, k + 0.18) && (s % 2 || k + 0.24 < dach(u, 0, PL.ov) - vy - 0.1)) h = k;
    if (!h) return;
    const f = wand(m, u, vy, aus);
    if (S.some((k) => ((p) => k.in(p[0], p[1] + 1, p[2]))(f().p(0, 0, 0.3)))) return;
    const l = [Math.max(rand - u, -1.8), Math.min(m.L - rand - u, 1.8)];
    o.push({ art, f, h, mal, PL, m, u, vy, s, lim: l, ok: (t, d = 0) => t >= l[0] - 1e-6 && t <= l[1] + 1e-6 && (art === 'gaube' || (passt(u + t, h + d + 0.18) && (!d || s % 2 || vy + d + h + 0.24 < dach(u + t, 0, PL.ov) - 0.1))) });
    return true;
  };
  const top = PL.lv.at(-1);
  for (let s = 0; s < 4; s++) {
    if (zu[s]) continue;
    for (const l of PL.lv.slice(1)) nimm(s, rectSides(PL.f, l.hw, l.hd, 0)[s], l.y, 'tuer', 0, 0);
    const m = rectSides(PL.f, top.hw, top.hd, 0)[s];
    if (s % 2) {
      // im Giebel, bei flachem Dach etwas unter der Traufe
      for (const e of [0.06, -0.35, -0.75, -1.1]) if (PL.eave + e > 1.7 && nimm(s, m, PL.eave + e, 'tuer', 0, 0.2)) break;
    }
    else nimm(s, m, PL.eave + 0.04, 'gaube', PL.ov + 0.17, 0.9);
  }
  return o;
}
// Tür in beliebiger Höhe: in einem Turm liegen die Böden, wo man sie braucht
const inHoehe = (v, A, y0, y1) => (y1 < y0 ? null : clamp(A.y + v.R(4).r(-0.25, 0.7), y0, y1));
function turmZiele(v, A) {
  const it = v.b,
    y0 = v.vb.umfeld(it).y0,
    H = it.t === 'keep' ? Math.max(2, it.h) * 2.7 : it.h * 2.6,
    y = inHoehe(v, A, y0 + 2.4, y0 + H - 2.9);
  if (y === null) return [];
  if (it.t === 'keep')
    return rectSides(new Frame(it.x, 0, it.z, it.rot || 0), it.w / 2, it.d / 2, 0).map((m) => {
      const a = m.at(0, 0, 0),
        b = m.at(1, 0, 0),
        u = clamp((A.x - a[0]) * (b[0] - a[0]) + (A.z - a[2]) * (b[2] - a[2]), 1, m.L - 1);
      return { art: 'turm', f: wand(m, u, y), h: 1.95, mal: 0, lim: [Math.max(1 - u, -1.3), Math.min(m.L - 1 - u, 1.3)], ok: () => true };
    });
  return [rund(it.x, it.z, it.r, y, richtung(it, A))];
}
const rund = (x, z, r, y, w0) => ({ art: 'turm', f: (t = 0) => ((w) => new Frame(x + Math.sin(w) * r, y, z + Math.cos(w) * r, w))(w0 + t / r), h: 1.95, mal: 0, lim: [-0.9, 0.9], ok: () => true });
// Offene Plattform mit eigener Lücke im Geländer
const stufe = (e) => ({ art: 'rand', f: () => new Frame(e.x, e.y, e.z, Math.atan2(e.nx, e.nz)), mal: 0, an: { s: e.s, u: +e.u.toFixed(2), v: +e.v.toFixed(2), p: e.p } });
function hochZiele(v, A) {
  const it = v.b,
    c = v.vb.umfeld(it);
  if (it.t === 'wacht') return wachtLage(it, c).map(stufe);
  if (it.t === 'stelzenhaus') return stelzLage(it, c).map(stufe);
  // Galerie der Windmühle, nicht dort, wo sich die Flügel drehen
  const w = richtung(it, A);
  if (it.h < 2 || Math.cos(w - c.wind) > 0.35) return [];
  const H = it.h * 2.5 + 1,
    r = lerp(it.r, it.r * 0.66, 0.42) + 1.1;
  return [{ ...rund(it.x, it.z, r - 0.08, c.y0 + H * 0.42 + 0.1, w), art: 'rand', an: { w: +w.toFixed(2), b: +Math.asin(Math.min(0.9, 0.7 / r)).toFixed(2) } }];
}
// Stadtmauer: von der Stadtseite auf den Wehrgang, oder von überall in einen Turm
function mauerZiele(v, A) {
  const o = [];
  for (const q of v.W.virt.values()) {
    if (q.of !== v.b.id || q.low || q.gm !== undefined || q.st === 'palisade') continue;
    if (q.t === 'fortw' && q.h >= 2.2 && !q.hs) {
      const { L, dx, dz, nx, nz, runs } = laeufe(q, v.h),
        e = -q.th - podest(q),
        [X] = q.pts,
        a = A.x - X[0],
        b = A.z - X[1],
        u = a * dx + b * dz;
      if (a * nx + b * nz > e - 0.3 - A.r) continue;
      for (const R of runs) {
        const l = R.b - R.a,
          n = q.dk === 'offen' || l < 1.2 ? 0 : Math.max(1, Math.round(l / (q.dk === 'pult' ? 1.8 : 1.75)));
        if (l < 1.5) continue;
        let k = clamp(u - R.a, 0.76, l - 0.76);
        // zwischen zwei Ständern des Dachs hindurch
        if (n) k = (clamp(Math.floor((k / l) * n), 0, n - 1) + 0.5) * (l / n);
        if (k < 0.72 || k > l - 0.72 || q.br?.some((c) => Math.abs(c - R.a - k) < 1.3)) continue;
        const s = R.a + k;
        o.push({ art: 'kante', f: () => new Frame(X[0] + dx * s + nx * e, R.y + 0.01, X[1] + dz * s + nz * e, Math.atan2(-nx, -nz)), mal: 0.3, wer: q.id, an: { u: +s.toFixed(2) }, mitte: -e * 0.55 + 0.1 });
      }
    } else if (q.t === 'fortt' && ['eck', 'rund', 'acht'].includes(q.ty)) {
      const l = [v.h(q.x, q.z)];
      for (let i = 0; i < 8; i++) l.push(v.h(q.x + Math.sin(i * 0.785) * q.r, q.z + Math.cos(i * 0.785) * q.r));
      const g = Math.max(WL + 0.3, l.reduce((a, b) => a + b) / 9),
        y = inHoehe(v, A, g + 2.4, Math.max(q.h + g, g + q.h + q.up - 2.9)),
        w = richtung(q, A);
      if (y === null) continue;
      const zu = [...q.na, ...(q.nb || []).map((n) => n[0])];
      if (q.ty !== 'eck') zu.some((a) => Math.cos(a - w) > 0.35) || o.push({ ...rund(q.x, q.z, q.r, y, w), wer: q.id });
      else
        for (let i = 0; i < 4; i++) {
          const d = q.rot + (i * Math.PI) / 2;
          if (Math.cos(d - w) < 0.6 || zu.some((a) => Math.cos(a - d) > 0.6)) continue;
          const R = q.r * 0.94,
            s = clamp((A.x - q.x) * Math.cos(d) - (A.z - q.z) * Math.sin(d), -0.3, 0.3);
          o.push({ art: 'turm', f: (t = 0) => ((p) => new Frame(p[0], p[1], p[2], d))(new Frame(q.x, y, q.z, d).p(s + t, 0, R)), h: 1.95, mal: 0, lim: [-0.3 - s, 0.3 - s], ok: () => true, wer: q.id });
        }
    }
  }
  return o;
}
// ---------- Entscheidung ----------
function art(D, dh, r) {
  const sl = Math.abs(dh) / D,
    [a, b] = [r(), r()];
  if (sl > 0.9) return D > 0.8 && D < 6 && Math.abs(dh) < 7 ? 'netz' : null;
  if (Math.abs(dh) > 1.2 && sl > 0.26 && D > 2.6 && D < 8 && a < 0.55) return 'rutsche';
  if (sl > 0.4) return 'treppe';
  if (D < 1.5) return 'steg';
  return ['haenge', 'haenge', 'steg', D < 6.5 ? 'dachsteg' : 'haenge'][Math.floor(b * 4)];
}
// Der beste freie Weg zu einem der Ziele, null: keiner
function waehle(v, ziele) {
  const l = [];
  for (const A of stelle(v, v.a))
    for (const d of ziele(v, A)) {
      const f = d.f(),
        nx = Math.sin(f.r),
        nz = Math.cos(f.r),
        ab = hyp(f.x - A.x, f.z - A.z) - A.r, // Rand der Plattform bis zur Wand
        tuer = d.art !== 'rand' && d.art !== 'kante',
        tief = !tuer ? 0 : ab < 1.9 ? 0.07 : WAND;
      if (ab < 0.3 || ab > 10.5) continue;
      const q = f.p(0, 0, tief),
        Q = { x: q[0], z: q[2] },
        p = am(A, Q),
        D = hyp(q[0] - p[0], q[2] - p[2]),
        c = ((p[0] - q[0]) * nx + (p[2] - q[2]) * nz) / D;
      if (D > 10 || D < 0.2 || c < (D < 1.2 || d.art === 'rand' ? 0.5 : 0.7)) continue;
      const a = art(D, q[1] - p[1], v.R(5));
      if (a) l.push({ A, d, weg: [p, q], art: a, tief, ko: Math.abs(q[1] - p[1]) * 0.9 + D * 0.35 + (1 - c) * 3 + d.mal, an: [notiz(A, Q, BREIT), d.an || null], wer: d.wer && [v.a.id, d.wer] });
    }
  l.sort((a, b) => a.ko - b.ko);
  for (const e of l) {
    if (!frei(v, e.weg, e.art === 'haenge' ? 0.4 : 0)) {
      if (e.art !== 'haenge' || !frei(v, e.weg, -0.1, 0.25)) continue;
      e.art = 'steg';
    }
    const L = { ...e, breit: e.lim ? 1.4 : BREIT + 0.15, hoch: true };
    if (v.vb.versperrt(L, v) || durchMauer(v, L)) continue;
    // Was am Ziel steht, zählt mit: die Tür rückt danach noch etwas zur Seite
    const [, q] = e.weg;
    L.key = [e.art, e.d.art, e.tief, ...v.vb.hindernis(q[0], q[2]).filter(({ o }) => o !== v.a && o !== v.b && o.x !== undefined && hyp(o.x - q[0], o.z - q[2]) < 9).map(({ o }) => [o.t, o.x.toFixed(1), o.z.toFixed(1)])].join();
    return L;
  }
  return null;
}
// Eine Mauer zählt als Ganzes zum Ziel. Durch ihre anderen Teile darf der Weg trotzdem nicht
function durchMauer(v, L) {
  if (!v.b.pts) return false;
  const [p, q] = L.weg;
  for (const o of v.W.virt.values()) {
    if (o.of !== v.b.id || o.id === L.d.wer) continue;
    const k = o.t === 'fortw' ? koerper(o, v.h) : null,
      r = o.t === 'fortt' ? o.r + 0.6 : o.t === 'fortg' ? hyp(o.w, o.d) / 2 : 0;
    for (let i = 0; i <= 12; i++) {
      const [x, y, z] = [0, 1, 2].map((j) => lerp(p[j], q[j], i / 12));
      if (k ? k.in(x, y, z, 0.6) : r && hyp(x - o.x, z - o.z) < r) return true;
    }
  }
  return false;
}
// ---------- Leine, wo keine Brücke passt ----------
function leinen(v) {
  const l = [];
  for (const A of stelle(v, v.a)) {
    const PL = plan(v, v.b);
    for (let s = 0; s < 4; s++) {
      if ([PL.gz[0], PL.gx[0], PL.gz[1], PL.gx[1]][s] || (s % 2 && PL.hips[s === 1 ? 0 : 1] === 1)) continue;
      const m = rectSides(PL.f, PL.hw, PL.hd, 0)[s],
        a = m.at(0, 0, 0),
        b = m.at(1, 0, 0),
        // am Giebel oben an den Windbrettern, sonst an der Traufe
        u = s % 2 ? m.L / 2 : clamp((A.x - a[0]) * (b[0] - a[0]) + (A.z - a[2]) * (b[2] - a[2]), 0.5, m.L - 0.5),
        ov = s % 2 ? PL.ox : PL.ov,
        i = m.at(u, 0, ov - 0.06),
        q = m.at(u, 0, ov + 0.02);
      q[1] = roofY(PL, ...loc(PL, i[0], i[2])) - (s % 2 ? 0.3 : 0.12);
      if (q[1] < v.h(q[0], q[2]) + 1.7) continue;
      const p = am(A, { x: q[0], z: q[2] }, 0.1),
        n = m.at(u, 0, ov + 1),
        D = hyp(q[0] - p[0], q[2] - p[2]);
      p[1] += 2.35;
      if (D < 1.6 || D > 11 || ((p[0] - q[0]) * (n[0] - q[0]) + (p[2] - q[2]) * (n[2] - q[2])) / D < 0.55 || Math.abs(p[1] - q[1]) > D * 1.1) continue;
      l.push({ A, weg: [p, q], art: 'leine', key: 'leine', breit: 0.5, hoch: true, ko: D + Math.abs(p[1] - q[1]) + (s % 2 ? 0 : 1) });
    }
  }
  return l.sort((a, b) => a.ko - b.ko).filter((L) => !v.vb.versperrt(L, v));
}
// Streift die Leine ein angebautes Dach?
function streift(v, { weg: [p, q] }, n) {
  const D = hyp(q[0] - p[0], q[2] - p[2]),
    f = fuehler(v, null, [n])([p[0], q[1], p[2]], [(q[0] - p[0]) / D, (q[2] - p[2]) / D], 0.4, 1.2);
  return [-0.45, -0.2].some((y) => [-0.15, 0.15].some((s) => f(s, q[1] + y) < D - 0.4));
}
function baueLeine(g, v) {
  const st = wohl(v.a),
    r = v.R(2),
    n = v.W.M.get(v.b.id),
    l = leinen(v),
    L = l.find((e) => !n?.mesh || !streift(v, e, n));
  if (!l.length) return;
  const [p, q] = (L || l[0]).weg,
    k = r.p(['wimpel', 'waesche', 'lampion', 'lampion', 'wimpel']),
    ab = (e, d) => [e[0], e[1] - d, e[2]];
  stab(g, ab(p, 2.5), ab(p, -0.12), 0.055, vary(r, st.tc, 0.1), 6);
  g.sphere(ab(p, -0.16), 0.075, 0.07, 0.075, st.wc, 0, 6, 4);
  g.tube(ab(p, 0.7), ab(p, 0.1), 0.075, SEIL, 6);
  // nichts ist frei: am Mast hängt nur eine Laterne
  if (!L) {
    const D = hyp(q[0] - p[0], q[2] - p[2]),
      e = [p[0] + ((q[0] - p[0]) / D) * 0.42, p[1] - 0.08, p[2] + ((q[2] - p[2]) / D) * 0.42];
    g.tube(ab(p, 0.08), e, 0.03, st.tc, 5);
    return lampe(g, e, 0.22, r);
  }
  g.sphere(q, 0.05, 0.05, 0.05, IRON, 0, 6, 4);
  if (k === 'waesche') laundry(g, p, q, r);
  else if (k === 'wimpel') {
    bunting(g, p, q, r);
    kette(g, ab(p, 0.45), ab(q, 0.02), r, { je: 1.5, s: 0.85 });
  } else kette(g, p, q, r);
}
// ---------- Bau ----------
// Tastet die fertige Wand ab und sucht um die geplante Stelle herum die ruhigste. { t, b halbe Breite des Vorbaus, o wie weit er
// vor der Wand steht, voll: verdeckte Fenster } oder null, wenn überall etwas im Weg ist
function suche(v, L) {
  const d = L.d,
    n = L.wer ? v.W.M.get(L.wer[1]) : v.W.M.get(v.b.id);
  if (!n?.mesh) return null;
  const X = Array.from({ length: 11 }, (_, i) => (i - 5) * 0.14),
    Y = [0.12, 0.45, 0.8, 1.15, 1.5, d.h + 0.05];
  let best = null,
    F0 = null,
    ruf = null;
  const T = [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6, 0.8, -0.8, 1, -1, 1.2, -1.2, 1.4, -1.4, 1.7, -1.7].filter((t) => !t || (t >= d.lim[0] && t <= d.lim[1]));
  // Liegt ein Vordach im Weg, geht es ein paar Stufen darüber
  for (const [t, dy] of (L.tief > 0.2 && d.art !== 'gaube' ? [0, 0.25, 0.5, 0.75, 1] : [0]).flatMap((e) => T.map((t) => [t, e]))) {
    const m = Math.abs(t) * 0.5 + dy * 1.4;
    if (!d.ok(t, dy) || (best && best.k <= m + 0.1)) continue;
    const f = d.f(t),
      z = [-Math.sin(f.r), -Math.cos(f.r)];
    f.y += dy;
    // an einer ebenen Wand reicht einmal vorsortieren
    if (!F0 || F0.r !== f.r) (F0 = f), (ruf = fuehler(v, null, [n])(f.p(0, 1.4, 3), z, d.lim[1] - d.lim[0] + 1.2, 2.5));
    const s = (f.x - F0.x) * F0.c - (f.z - F0.z) * F0.s,
      o = (x, y) => 3 - ruf(s + x, f.y + y);
    let hoch = -9,
      loch = 0,
      weg = false;
    if (d.art === 'gaube') {
      // Über dem Dach dürfen keine Gauben und Kamine stehen
      for (const x of [-0.8, -0.4, 0, 0.4, 0.8])
        for (const y of [0.35, 0.8, 1.3, 1.8]) {
          let e = 0;
          const p = (e) => f.p(x, 0, -e);
          while (e < 4 && roofY(d.PL, ...loc(d.PL, ...((q) => [q[0], q[2]])(p(e)))) < f.y + y) e += 0.1;
          if (o(x, y) > -e + 0.4) weg = true;
        }
      hoch = 0;
    } else {
      // Unter dem Podest: Vordach oder Mühlrad
      if (L.tief > 0.2) weg = [-0.6, -0.2, 0.2, 0.6].some((x) => o(x, -0.14) > 0.42);
      for (const y of Y)
        for (const x of X) {
          const e = o(x, y);
          if (e > 0.42 || e < -0.75) weg = true;
          hoch = Math.max(hoch, e);
          if (e < -0.09) loch++;
        }
    }
    if (weg) continue;
    // Fenster, deren Rahmen oder Läden in die Tür ragen, verschwinden ganz hinter dem Vorbau
    let b = 0.62,
      voll = [];
    if (d.art === 'tuer')
      for (const w of n.out.fen || []) {
        if (!Array.isArray(w)) continue;
        const p = w[0].at(w[1], w[2] + w[4] / 2, 0),
          x = (p[0] - f.x) * f.c - (p[2] - f.z) * f.s,
          zz = (p[0] - f.x) * f.s + (p[2] - f.z) * f.c,
          h = (w[3] / 2) * (w[6] ? 2.05 : 1) + 0.13;
        if (Math.abs(zz) > 0.8 || p[1] + w[4] / 2 + 0.2 < f.y || p[1] - w[4] / 2 - 0.2 > f.y + d.h + 0.2 || Math.abs(x) > h + b) continue;
        b = Math.max(b, Math.abs(x) + h);
        voll.push(w[8]);
      }
    if (b > 1.35) continue;
    const k = m + (b - 0.62) * 1.6 + voll.length * 0.5 + (voll.length ? 0 : loch * 0.04) + Math.max(0, hoch - 0.12) * 2;
    if (!best || k < best.k - 1e-6) best = { t, dy, k, b, o: d.art === 'gaube' ? 0 : clamp(hoch + 0.02, 0.02, 0.5), voll: voll.filter(Boolean) };
  }
  return best;
}
// Farben des Baus, damit die Tür zu ihm gehört
const farben = (v, d) => {
  const s = d.PL?.s;
  return s ? { ...s, rk: s.rk === 'stroh' ? 'schindel' : s.rk, rc: s.rk === 'stroh' ? PAL.schindel[1] : s.rc, lt: mixc(s.sc, PAL.plaster[3], 0.3) } : { ...B.aussehen(v.b, (...a) => rng(v.b.seed, 711, ...a), ['ziegel', 'schindel', 'schiefer']) };
};
const kasten = (g, f, x0, x1, y0, y1, z0, z1, c) => g.box(f, (x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c);
// Rahmen, Sturz und Türblatt vor der Wand, breiter mit Brettern, wo ein Fenster darunter verschwindet. m: Fläche, u 0 in der Mitte
function tuerblatt(g, f, w, h, st, r) {
  const { b, o } = w,
    tb = 0.43,
    c = vary(r, st.wc, 0.08);
  holz(g, () => {
    if (b > 0.64) {
      // Bretterwand
      const n = Math.max(2, Math.round((b - tb - 0.08) / 0.2));
      for (const s of [-1, 1]) for (let i = 0; i < n; i++) ((a) => kasten(g, f, Math.min(a(i), a(i + 0.94)), Math.max(a(i), a(i + 0.94)), -0.02, h + 0.3, -0.16, o + 0.02, vary(r, c, 0.14)))((k) => s * lerp(tb + 0.06, b, k / n));
      for (const s of [-1, 1]) kasten(g, f, s * b - 0.06, s * b + 0.06, -0.12, h + 0.32, -0.16, o + 0.07, vary(r, st.tc, 0.08));
    }
    for (const s of [-1, 1]) kasten(g, f, s * (tb + 0.08) - 0.08, s * (tb + 0.08) + 0.08, -0.1, h + 0.02, -0.16, o + 0.09, vary(r, st.tc, 0.08));
    kasten(g, f, -b - 0.04, b + 0.04, h, h + 0.19, -0.16, o + 0.12, vary(r, st.tc, 0.08));
    kasten(g, f, -b, b, -0.14, 0, -0.16, o + 0.1, vary(r, st.tc, 0.08));
  });
  P.door(g, { at: (u, y, z) => f.p(u, y, z - 0.045 + o) }, 0, r, { w: 2 * tb, h, paint: st.pt, frame: st.tc, arch: false, step: false, stoneC: st.lt, leaf: r.is(0.5) ? M.laden + 4 : 0 });
}
// Podest vor der Tür: f am Fuß der Wand, z0..z1 die Bohlen. ps: Wand unter dem Podest, für die Streben
function podestVor(g, v, f, z0, z1, wz, st, r) {
  const hw = 0.72;
  holz(g, () => {
    const n = Math.max(2, Math.round((2 * hw) / 0.21));
    for (let i = 0; i < n; i++) kasten(g, f, lerp(-hw, hw, i / n) + 0.008, lerp(-hw, hw, (i + 1) / n) - 0.008, -0.07, 0, z0, z1 + r.r(-0.02, 0.03), vary(r, st.wc, 0.15));
    for (const x of [-hw + 0.14, hw - 0.14]) bar(g, f.p(x, -0.15, wz - 0.1), f.p(x, -0.15, z1 - 0.02), 0.13, 0.16, vary(r, st.tc, 0.1));
    bar(g, f.p(-hw, -0.13, z1 - 0.12), f.p(hw, -0.13, z1 - 0.12), 0.11, 0.12, vary(r, st.tc, 0.1));
  });
  const e = f.p(0, 0, z1),
    boden = v.h(e[0], e[2]),
    H = f.y - boden;
  for (const s of [-1, 1]) {
    const p = f.p(s * (hw - 0.1), 0, z1 - 0.14),
      y = v.h(p[0], p[2]);
    // niedrig: Pfosten bis in den Boden. Sonst Streben an die Wand
    if (z1 - wz > 1.2 && H < 4.2 && v.frei(p[0], p[2], 0.1)) stab(g, [p[0], y - 0.4, p[2]], [p[0], f.y - 0.1, p[2]], 0.085, vary(r, st.tc, 0.1), 7);
    else g.tube(f.p(s * (hw - 0.14), -0.2 - Math.min(1.1, (z1 - wz) * 1.05), wz - 0.02), f.p(s * (hw - 0.14), -0.16, z1 - 0.18), 0.06, vary(r, st.tc, 0.1), 5);
    // Geländer an den Seiten
    if (z1 - z0 < 0.4) continue;
    for (const z of [z0 + 0.12, z1 - 0.06]) stab(g, f.p(s * hw, -0.1, z), f.p(s * hw, 0.98, z), 0.045, vary(r, st.tc, 0.12), 5);
    for (const y of [0.5, 0.93]) g.tube(f.p(s * hw, y, z0 + 0.05), f.p(s * hw, y, z1 - 0.02), 0.032, vary(r, st.tc, 0.1), 5);
  }
}
// Dach über der Tür
function schutz(g, f, w, h, st, r, k) {
  const m = { at: (u, y, z) => f.p(u, y, z + w.o) };
  if (k === 0) {
    // kleiner Giebel, quer zur Wand
    const D = Math.max(0.72, w.b + 0.06),
      T = 0.86;
    for (const s of [-1, 1]) g.tube(f.p(s * (D - 0.1), h - 0.35, w.o + 0.02), f.p(s * (D - 0.08), h + 0.2, T - 0.1), 0.05, st.tc, 5);
    P.gableRoof(g, f.sub(0, 0, T / 2 - 0.12, Math.PI / 2), { L: T + 0.24, D, y: h + 0.2, p: 0.95, ov: 0.13, ox: 0.05, kind: st.rk, col: st.rc, gable: 3, mat: 'holz', pc: st.wc, tc: st.tc, seed: r.i(1e6), winr: 0, sag: 0.03, ends: [0, 1] });
  } else {
    // Pultdach auf Streben
    const D = w.b + 0.14,
      q = (u, y, z) => m.at(u, y, z);
    for (const s of [-1, 1]) g.tube(q(s * (D - 0.12), h - 0.25, 0.03), q(s * (D - 0.12), h + 0.2, 0.66), 0.045, st.tc, 5);
    P.tiles(g, { at: (u, y, o) => q(u - D, h + 0.62 - (0.9 - y) * 0.5 + o * 0.86, (0.9 - y) * 0.9 + o * 0.45) }, 0.9, () => [0, 2 * D], st.rk, st.rc, r);
    holz(g, () => kasten(g, f, -D, D, h + 0.12, h + 0.22, w.o + 0.6, w.o + 0.7, st.tc));
  }
}
// Gaube mit Tür: steht über der Traufe und läuft hinten ins Dach
function gaube(g, f, d, st, r) {
  const b = 0.76,
    hh = d.h + 0.22,
    tr = (e) => roofY(d.PL, ...loc(d.PL, ...((q) => [q[0], q[2]])(f.p(0, 0, -e)))) - f.y; // Höhe des Dachs dahinter
  // flache Dächer: die Gaube bleibt unter dem First
  let T = 0.6,
    k = 0;
  const W = d.PL.hd + d.PL.ov;
  for (let e = 0.6; e < W; e += 0.1) k = Math.max(k, tr(e));
  const p = clamp((k - hh - 0.12) / b, 0.35, 1.05);
  while (T < W && tr(T) < hh + b * p + 0.1) T += 0.1;
  let S = 0.4;
  while (S < T && tr(S) < hh) S += 0.1;
  const yu = tr(0.3) - 0.22,
    mat = d.PL.s.mat,
    c = mat === 'holz' ? st.wc : mat === 'stein' ? (st.st > 2 ? st.bc : st.sc) : st.pc;
  g.mk = mat === 'holz' ? M.wood : M.putz;
  for (const s of [-1, 1]) kasten(g, f, s > 0 ? b - 0.12 : -b, s > 0 ? b : -b + 0.12, yu, hh, -S - 0.2, -0.02, c);
  kasten(g, f, -b, b, yu, hh, -0.2, -0.04, c);
  g.mk = M.box;
  holz(g, () => {
    for (const s of [-1, 1]) kasten(g, f, s * b - 0.07, s * b + 0.07, yu - 0.04, hh, -0.2, 0.05, vary(r, st.tc, 0.08));
    kasten(g, f, -b - 0.1, b + 0.1, yu - 0.06, yu + 0.1, -0.2, 0.07, vary(r, st.tc, 0.08));
  });
  P.gableRoof(g, f.sub(0, 0, -T / 2, Math.PI / 2), { L: T, D: b, y: hh, p, ov: 0.2, ox: 0.2, kind: d.PL.s.rk, col: d.PL.s.rc, gable: mat === 'holz' ? 3 : 0, mat: mat === 'holz' ? 'holz' : 'putz', pc: c, tc: st.tc, seed: r.i(1e6), winr: 0, sag: 0.03, ends: [0, 1] });
}
// Gatter in der Lücke des Geländers, f auf dem Rand der Plattform mit +z nach außen
function gatter(g, f, st, r) {
  const w = BREIT / 2 + 0.03;
  for (const s of [-1, 1]) stab(g, f.p(s * w, -0.12, -0.08), f.p(s * w, 1.12, -0.08), 0.055, vary(r, st.tc, 0.1), 6);
  for (const y of [0.2, 0.92]) g.tube(f.p(-w, y, -0.08), f.p(w, y, -0.08), 0.034, vary(r, st.tc, 0.1), 5);
  holz(g, () => {
    for (let i = 0; i < 6; i++) kasten(g, f, lerp(-w + 0.08, w - 0.08, i / 6) + 0.015, lerp(-w + 0.08, w - 0.08, (i + 1) / 6) - 0.015, 0.1, 0.98 + r.r(-0.04, 0.05), -0.06, -0.025, vary(r, st.wc, 0.15));
  });
}
function bau(g, v, L) {
  if (L.art === 'leine') return baueLeine(g, v);
  const sa = wohl(v.a),
    { d, A } = L,
    r = v.R(2),
    q = v.R(3),
    p = L.weg[0],
    ende = [];
  let z = L.weg[1];
  if (d.art === 'tuer' || d.art === 'gaube' || d.art === 'turm') {
    const w = suche(v, L),
      st = farben(v, d),
      f = d.f(w ? w.t : 0);
    if (!w) {
      // Nirgends ist Platz an der Wand: ein Gatter schließt die Lücke im Geländer, und eine Leine hängt hinüber
      gatter(g, new Frame(p[0], p[1], p[2], Math.atan2(z[0] - p[0], z[2] - p[2])), sa, r);
      return d.PL && baueLeine(g, v);
    }
    f.y += w.dy;
    z = f.p(0, 0, L.tief + (L.tief < 0.2 ? w.o : 0));
    if (d.art === 'turm') {
      pforte(g, f.p(0, 0, w.o - 0.02), [Math.sin(f.r), Math.cos(f.r)], 0.35 + w.o, st, q, { b: 1.1, h: d.h, seiten: true, stein: !!v.b.pts || v.b.t === 'keep' || v.b.mat !== 'putz' });
    } else {
      if (d.art === 'gaube') gaube(g, f, d, st, q);
      tuerblatt(g, f, w, d.h, st, q);
      // unter der Traufe und im Giebel ist wenig Platz: nur wo es passt, kommt ein Dach darüber
      const hoch = d.art === 'tuer' && (() => {
        const o = (y, z) => ((e) => roofY(d.PL, ...loc(d.PL, e[0], e[2])) - f.y > y || z > (d.s % 2 ? d.PL.ox : d.PL.ov) + 0.1)(f.p(0, 0, z));
        const s = f.p(0.75, 0, -0.1);
        return roofY(d.PL, ...loc(d.PL, s[0], s[2])) - f.y > d.h + 1.25 && o(d.h + 1.2, 0.3);
      })();
      if (hoch) schutz(g, f, w, d.h, st, q, q.i(2));
      if (!/steg|treppe/.test(L.art) || L.tief < 0.2) P.lantern(g, { at: (u, y, o) => f.p(u, y, o + w.o) }, (q.is(0.5) ? 1 : -1) * (w.b > 0.8 ? 0.75 : w.b + 0.1), 1.3, q);
      g.out.voll = w.voll.filter((o) => !o.voll);
      for (const o of g.out.voll) o.voll = true;
    }
    podestVor(g, v, f, d.art === 'gaube' ? -0.05 : 0, Math.max(L.tief, 0.12) + w.o * (L.tief < 0.2), d.art === 'gaube' ? -d.PL.ov - 0.17 : 0, st, q);
    ende.push(f.p(0, 0, 0.32));
  } else if (d.art === 'kante') ende.push(d.f().p(0, 0, -d.mitte));
  const dh = z[1] - p[1],
    D = hyp(z[0] - p[0], z[2] - p[2]);
  let s;
  if (L.art === 'rutsche') rutsche(g, p, z, sa, r, v.h);
  else if (L.art === 'netz') kletternetz(g, p, z, 1, sa, r);
  else if (L.art === 'haenge') s = haenge(g, p, z, 0.92, sa, r);
  else s = steg(g, p, z, 0.96, sa, r, v.h, { dach: L.art === 'dachsteg' && Math.abs(dh) < 1.4 && D > 1.6 && ohneDach(L, d) ? 1 : 0, stufen: L.art === 'treppe' ? 1 : 0, licht: D > 1.6 ? 1 : 0 });
  if (s && (L.art === 'haenge' || L.art === 'steg') && s.L > 3 && r.is(0.35)) {
    for (const t of [0.02, 0.98]) stab(g, s.at(t, 0.9, 0.56), s.at(t, 2.05, 0.56), 0.045, sa.tc, 5);
    bunting(g, s.at(0.02, 2, 0.56), s.at(0.98, 2, 0.56), r);
  }
  if (!s) return;
  const n = Math.max(2, Math.round(s.L / 0.5)),
    l = [...Array.from({ length: n + 1 }, (_, i) => s.at(i / n)), ...ende],
    c = l.at(-1);
  g.out.lauf = { l, e: [{ k: A.id + '|' + A.i, x: A.x, y: A.y, z: A.z, r: A.r }, { k: 'h' + v.b.id + (L.d.wer || ''), x: c[0], y: c[1], z: c[2], r: 0 }] };
}
// Ein Steg mit Dach stößt unter der Traufe an: dort bleibt er offen
const ohneDach = (L, d) => d.art === 'rand' || (d.art === 'turm' && L.tief > 0.2);
const regel = (mit, weite, max, ziele, mehr) => ({
  mit,
  rang: 1,
  weite,
  max: [4, max],
  tasten: true,
  plan: (v) => waehle(v, ziele) || (mehr ? mehr(v) : null),
  bau,
});
export const baumHaus = regel(['house', 'barn'], 9, 2, hausZiele, (v) => leinen(v)[0] || null),
  baumTurm = regel(['tower', 'keep'], 9, 2, turmZiele),
  baumHoch = regel(['wacht', 'stelzenhaus', 'mill'], 10, 3, hochZiele),
  baumMauer = { linie: ['fort'], rang: 1, hin: 3, tasten: true, lose: (v) => waehle(v, mauerZiele), bau };
