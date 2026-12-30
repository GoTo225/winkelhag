// Der gemeinsame Hof: stehen drei oder mehr Häuser um einen freien Fleck, bekommt er einen Brunnen, eine Linde oder ein Waschhaus,
// dazu Pflaster, Bänke und Trittsteine zu jedem Haus. Eine Gruppenregel hat:
//   finde(vb, I, L, alt, fern) => [{ k, a, b, R, gap, L }]  sucht alle Gruppen. alt: gemerkte vom letzten Mal, fern(a, b): dort ist nichts neu
//   skizze, bau, mal wie bei einer Regel für Paare
import { lot } from './verbund.js';
import { laternenpfahl, fr } from './verbund-boden.js';
import * as B from './kapelle-teile.js';
import * as H from './hof-teile.js';
import { mini, DECO } from './props.js';
import { kette } from './wunder-teile.js';
import { busch, TUCH } from './zierde-teile.js';
import { misch } from './gilde-teile.js';
const { P, PAL, Frame, lerp, clamp, hyp, TAU, vary, hex, WL } = B;
const ART = new Set(['house', 'inn', 'barn', 'smithy', 'zunfthaus', 'baecker', 'brauer', 'backhaus', 'toepfer', 'wagner', 'faerber', 'gerber', 'schule', 'badehaus', 'zoll', 'apotheke', 'kelter', 'kapelle', 'gutshof', 'rathaus', 'muenze', 'bibliothek', 'uhrturm']),
  um = (i) => i.r || hyp(i.w, i.d) / 2;
// Freier Fleck in der Mitte von drei Häusern: von allen etwa gleich weit weg. null: es gibt keinen
function fleck(l) {
  let x = l.reduce((s, i) => s + i.x, 0) / l.length,
    z = l.reduce((s, i) => s + i.z, 0) / l.length,
    q;
  for (let k = 0; k < 7; k++) {
    q = l.map((i) => ((p) => [hyp(p[0] - x, p[1] - z), p])(lot(i, x, z)));
    if (!k && q.some((e) => e[0] < 0.6 || e[0] > 12)) return null;
    const m = q.reduce((s, e) => s + e[0], 0) / q.length;
    for (const [d, p] of q) (x += ((p[0] - x) / (d || 1)) * (d - m) * 0.4), (z += ((p[1] - z) / (d || 1)) * (d - m) * 0.4);
  }
  const d = q.map((e) => e[0]),
    r = Math.min(...d);
  if (r < 2.7 || Math.max(...d) > 7.2 || Math.max(...d) - r > 1.8) return null;
  // die Häuser müssen herum stehen, nicht nur auf einer Seite
  const w = q.map((e) => Math.atan2(e[1][0] - x, e[1][1] - z)).sort((a, b) => a - b),
    luecke = Math.max(...w.map((a, i) => (i ? a - w[i - 1] : a - w.at(-1) + TAU)));
  return luecke > 3.75 ? null : { x, z, r: Math.min(r - 0.9, 3.4), zu: q.map((e) => e[1]) };
}
function pruefe(vb, l) {
  const f = fleck(l);
  if (!f) return null;
  const W = vb.W,
    hs = [];
  for (let i = 0; i < 13; i++) {
    const a = (i / 12) * TAU,
      R = i === 12 ? 0 : f.r,
      x = f.x + Math.sin(a) * R,
      z = f.z + Math.cos(a) * R,
      h = W.T.h(x, z);
    if (h < WL + 0.3 || !vb.frei(x, z, 0.15) || (i % 3 === 0 && !vb.frei(f.x + Math.sin(a) * f.r * 0.5, f.z + Math.cos(a) * f.r * 0.5, 0.3)) || W.items.some((o) => o.t === 'platz' && Math.abs(o.x - x) < (o.w || o.r * 2 || 0) / 2 && Math.abs(o.z - z) < (o.d || o.r * 2 || 0) / 2)) return null;
    hs.push(h);
  }
  return Math.max(...hs) - Math.min(...hs) > 0.8 ? null : { ...f, y: Math.max(hs[12], (Math.max(...hs) + Math.min(...hs)) / 2) };
}
const nummer = (l) => l.reduce((s, i) => (s * 31 + (i.seed || 0)) % 999983, 7);
export const brunnenhof = {
  n: 'hof',
  finde(vb, I, L, alt, fern) {
    const S = I.filter((i) => ART.has(i.t)),
      F = new Map(),
      fach = (x, z) => Math.floor(x / 28) * 4096 + Math.floor(z / 28),
      l = [],
      M0 = alt && vb.hofM, // was um jeden Bau stand und was daraus wurde. Fern der Änderung gilt es weiter
      M1 = (vb.hofM = new Map());
    if (S.length < 3) return l;
    for (const i of S) ((k) => F.get(k)?.push(i) ?? F.set(k, [i]))(fach(i.x, i.z));
    for (const a of S) {
      const v = M0?.get(a.id),
        gilt = (v) => !v.E.some((e) => vb.schwebt(e)) && fern(a, a, 40),
        weiter = (v) => {
          M1.set(a.id, v);
          for (const e of v.E) vb.C.set(e.k, e), e.f && l.push(e);
        };
      if (vb.still && v?.a === a && gilt(v)) {
        weiter(v);
        continue;
      }
      const N = [];
      for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) for (const b of F.get(fach(a.x + u * 28, a.z + w * 28)) || []) if (b.id > a.id && hyp(a.x - b.x, a.z - b.z) < um(a) + um(b) + 13) N.push(b);
      if (N.length > 9) N.sort((p, q) => hyp(p.x - a.x, p.z - a.z) - hyp(q.x - a.x, q.z - a.z)), (N.length = 9);
      if (v && v.a === a && v.N.length === N.length && v.N.every((o, i) => o === N[i]) && gilt(v)) {
        weiter(v);
        continue;
      }
      const E = [];
      M1.set(a.id, { a, N, E });
      for (let i = 0; i < N.length; i++)
        for (let j = i + 1; j < N.length; j++) {
          const [b, c] = [N[i], N[j]];
          if (hyp(b.x - c.x, b.z - c.z) > um(b) + um(c) + 13) continue;
          const M = [a, b, c].sort((p, q) => p.seed - q.seed || p.id - q.id),
            k = 'h' + M.map((o) => o.id).join('.');
          let e = alt && alt.get(k);
          if (!e || vb.schwebt(e) || !M.every((o) => fern(o, o, 6))) {
            const f = pruefe(vb, M);
            e = { k, a: M[0], b: M[1], c: M[2], R: brunnenhof, gap: 0, f, fl: vb.unruhig({ a: M[0], b: M[1] }) };
          } else [e.a, e.b, e.c] = M;
          vb.C.set(k, e);
          E.push(e);
          if (e.f) l.push(e);
        }
    }
    // die größten Höfe zuerst, keiner im Weg einer anderen Verbindung, jedes Haus gehört zu höchstens einem
    l.sort((p, q) => q.f.r - p.f.r || nummer([p.a, p.b, p.c]) - nummer([q.a, q.b, q.c]));
    const da = new Set(),
      o = [];
    for (const e of l) {
      const { f } = e,
        M = [e.a, e.b, e.c];
      if (M.some((i) => da.has(i.id)) || o.some((q) => hyp(q.f.x - f.x, q.f.z - f.z) < q.f.r + f.r + 3)) continue;
      if (L.some((c) => c.L.weg.some((p, i) => i && [0, 0.25, 0.5, 0.75, 1].some((t) => hyp(lerp(c.L.weg[i - 1][0], p[0], t) - f.x, lerp(c.L.weg[i - 1][2], p[2], t) - f.z) < f.r + (c.L.breit || 1) / 2)))) continue;
      for (const i of M) da.add(i.id);
      e.L = { weg: [[f.x - f.r, f.y, f.z], [f.x + f.r, f.y, f.z], ...Array.from({ length: 8 }, (_, i) => ((w) => [f.x + Math.cos(w) * f.r, f.y, f.z + Math.sin(w) * f.r])(((i + 1) / 8) * TAU))], breit: f.r * 2, key: JSON.stringify([f.x, f.y, f.z, f.r, ...f.zu].flat().map((q) => +q.toFixed(2))) };
      o.push(e);
    }
    return o;
  },
  skizze(v, L) {
    const { x, y, z, r } = v.f,
      kreis = (R, h) => Array.from({ length: 29 }, (_, k) => [x + Math.sin((k / 28) * TAU) * R, y + h, z + Math.cos((k / 28) * TAU) * R]);
    return [kreis(r, 0.1), kreis(0.75, 0.1), kreis(0.75, 0.9), ...v.f.zu.map((p) => ((l) => [[x + ((p[0] - x) / l) * r, y + 0.1, z + ((p[1] - z) / l) * r], [p[0], v.h(...p) + 0.1, p[1]]])(hyp(p[0] - x, p[1] - z) || 1))];
  },
  bau(g, v) {
    const f = v.f,
      r = v.R(1, nummer([v.a, v.b, v.c])),
      F = new Frame(f.x, f.y, f.z, r() * TAU),
      art = r.p(['ziehbrunnen', 'springbrunnen', 'linde', 'waschtrog', 'ziehbrunnen', 'linde']),
      ob = (g.out.obst ??= []),
      cs = [r.p(P.FLOWERS), r.p(P.FLOWERS)],
      stein = PAL.stone[r.i(5)],
      am = (a, R, dreh = 0) => ((p) => fr([p[0], v.h(p[0], p[2]), p[2]], a + F.r + dreh))(F.p(Math.sin(a) * R, 0, Math.cos(a) * R)),
      ok = (e, m) => v.vb.frei(e.x, e.z, m, [v.a, v.b, v.c]);
    // Pflaster in Ringen, folgt dem Boden
    const rand = f.r - 0.15;
    g.mk = B.M.stone;
    for (let R = 0.45, k = 0; R < rand; R += 0.44, k++) {
      const n = Math.max(6, Math.round((TAU * R) / 0.55));
      for (let i = 0; i < n; i++) {
        if (R > rand - 0.5 && r.is(0.22)) continue; // am Rand wächst Gras hinein
        const e = am(((i + (k % 2) * 0.5) / n) * TAU, R);
        g.box(e, 0, -0.1, 0, (TAU * R) / n - 0.035, 0.15 + r() * 0.015, 0.4, P.stoneC(r, k % 3 === 2 ? vary(r, stein, 0.05) : PAL.stone[2], 0.6));
      }
    }
    g.mk = B.M.box;
    const M = new Frame(F.x, v.h(F.x, F.z) + 0.04, F.z, F.r);
    if (art === 'ziehbrunnen') DECO.well(g, M, r), ob.push([F.x, F.z, 1]);
    else if (art === 'springbrunnen') DECO.fountain(g, M, r), ob.push([F.x, F.z, 1.3]);
    else if (art === 'waschtrog') H.traenke(g, M, r, true, 1), ob.push([F.x, F.z, 1.1]);
    else {
      B.baum(g, M, r, 2.1, clamp(f.r * 0.62, 1.2, 1.9), 'linde', 420);
      H.rundbank(g, M, r, 0.95);
      const n = 5,
        q = (i) => F.p(Math.sin((i / n) * TAU) * 1.3, 2.25, Math.cos((i / n) * TAU) * 1.3);
      const c = misch(TUCH, r);
      for (let i = 0; i < n; i++) kette(g, q(i), q(i + 1), r, { cols: c, je: 0.8, s: 0.8, R: i % 2 ? 0 : 2.6, hang: 0.14 });
    }
    // Trittsteine zu jedem Haus
    const wege = f.zu.map(([x, z]) => Math.atan2(x - f.x, z - f.z) - F.r);
    f.zu.forEach(([x, z]) => {
      const l = hyp(x - f.x, z - f.z),
        n = Math.max(1, Math.round((l - f.r) / 0.6));
      for (let i = 0; i < n; i++) {
        const t = (f.r + ((i + 0.5) * (l - f.r)) / n) / l,
          p = [lerp(f.x, x, t) + r.r(-0.08, 0.08), lerp(f.z, z, t) + r.r(-0.08, 0.08)];
        if (v.vb.frei(...p, 0, [v.a, v.b, v.c])) g.cyl(new Frame(p[0], v.h(...p) - 0.08, p[1], r() * 3), 0, 0, 0, r.r(0.28, 0.36), r.r(0.24, 0.3), 0.13, 7, P.stoneC(r, PAL.stone[2], 0.7));
      }
    });
    // Zwischen den Wegen stehen Bänke, Kübel und eine Laterne
    const n = 7,
      dinge = misch(['bank', 'bank', 'kuebel', 'kuebel', 'busch', 'laterne', art === 'waschtrog' ? 'korb' : 'fass'], r);
    let licht = false;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU,
        e = am(a, f.r - 0.35);
      if (wege.some((w) => Math.cos(w - a) > 0.9) || !ok(e, 0.35)) continue;
      const k = !licht && i > n - 3 ? 'laterne' : dinge[i];
      if (k === 'bank') mini.bench(g, fr([e.x, e.y + 0.04, e.z], e.r + Math.PI), r), ob.push([e.x, e.z, 0.6]);
      else if (k === 'laterne') (licht = true), laternenpfahl(g, fr([e.x, e.y, e.z], e.r + Math.PI), r), ob.push([e.x, e.z, 0.2]);
      else if (k === 'busch') busch(g, [e.x, e.y + 0.22, e.z], 0.36, r, { cs, b: 16 });
      else if (k === 'fass') mini.barrel(g, e, r), ob.push([e.x, e.z, 0.35]);
      else if (k === 'korb') H.obstkorb(g, e, r, hex(0xf0ebe0), 1.1);
      else {
        g.cyl(e, 0, 0, 0, 0.2, 0.28, 0.36, 9, vary(r, hex(0xb0623c), 0.1));
        busch(g, [e.x, e.y + 0.48, e.z], 0.27, r, { cs, n: 15, b: 12 });
        ob.push([e.x, e.z, 0.3]);
      }
    }
  },
  mal(L, { c1, dot, poly }) {
    const [p, q] = L.weg, // die ersten zwei: Durchmesser, dann der Kreis
      R = (q[0] - p[0]) / 2 + 0.3,
      x = (p[0] + q[0]) / 2,
      l = Array.from({ length: 20 }, (_, i) => ({ x: x + Math.sin((i / 20) * TAU) * R, z: p[2] + Math.cos((i / 20) * TAU) * R }));
    poly(c1, l, 'rgb(60,140,0)');
  },
};
