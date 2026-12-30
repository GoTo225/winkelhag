// Eigene Umbauten je Bauart: it.um.ei = { Schlüssel: 1 + Ausführung } oder [1 + Ausführung, Seite 1 bis 4].
// Was es für welche Bauart gibt, steht in umbau-art-liste.js, die Bausteine in umbau-art-wand, -dach und -hof.
// Jeder Umbau tastet das fertige Haus ab und sucht sich dort Platz. Sie kommen in der Reihenfolge dran, in der sie gewählt wurden,
// deshalb rückt ein neuer nie einen alten weg.
import * as T from './umbau-art-teile.js';
import { LISTE } from './umbau-art-liste.js';
import * as RT from './rathaus-teile.js';
import { MEHR } from './harbor-plan.js';
import { alsZahl, alsKarte } from './geo.js';
export const vor = (it, c) => it;
export const art = (it) => it.um?.von || it.t;
export const liste = (it) => LISTE[art(it)] || [];
// Wert lesen: { a: Ausführung, wo: Seite oder 0 }
export const wert = (w) => (Array.isArray(w) ? { a: (w[0] | 0) - 1, wo: clampSeite(w[1]) } : { a: (w | 0) - 1, wo: 0 });
const clampSeite = (s) => (s >= 1 && s <= 4 ? s | 0 : 0);
// Uhren der Umbauten gehen wie alle anderen, als bewegtes Teil, das durch den Nebenfaden passt
const uhren = (g, l) => {
  for (const { m, u, v, R } of l) {
    const n = alsZahl({ at: m.at });
    if (n) g.out.anim.push({ k: 'um', was: 'uhr', n, u, v, R, p: m.at(u, v, 0), r: 0 });
  }
};
// Im Hauptfaden: aus der Beschreibung wird das bewegte Teil
export function regung(a) {
  const o = { uhren: [{ m: alsKarte(a.n), u: a.u, v: a.v, R: a.R }], out: { anim: [] } };
  RT.zeiger(o);
  return o.out.anim[0];
}
// Was das Ganze (Burg, Gutshof, Graben) an Umbauten hat, bekommen die passenden Teile
export function teile(it, l) {
  const ei = it.um?.ei;
  if (!ei) return l;
  const L = LISTE[it.t] || [],
    m = new Map();
  for (const k of Object.keys(ei)) {
    const e = L.find((q) => q.k === k);
    if (!e?.an) continue;
    const da = l.filter((p) => e.an(p));
    for (const p of e.max && da.length > e.max ? da.filter((_, i) => i % Math.ceil(da.length / e.max) === 0) : da) m.set(p, { ...m.get(p), [k]: ei[k] });
  }
  return m.size ? l.map((p) => (m.has(p) ? { ...p, um: { ei: m.get(p), von: it.t } } : p)) : l;
}
function huelle(n) {
  const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = 0; i < n.n * 12; i++) (b[i % 3] = Math.min(b[i % 3], n.D[0][i])), (b[3 + (i % 3)] = Math.max(b[3 + (i % 3)], n.D[0][i]));
  return b;
}
export function nach(g, it, c) {
  const ei = it.um.ei;
  if (!ei) return;
  const L = liste(it),
    keys = Object.keys(ei).filter((k) => L.some((e) => e.k === k));
  if (!keys.length) return;
  // Tore einer Festung: vor ihnen fällt das Gelände ab, gebaut wird auf der wirklichen Wiese
  if (c.h0 && it.t === 'fortg') c = { ...c, h: c.h0 };
  const S = T.stoff(g, it, it.t),
    info = (g.out.um = { ok: [], nein: [], boden: [], wo: {} }); // wo: Hülle jedes Umbaus, für Bild und Blick
  const eck = g.out.eck; // Ecken, die house.js für Türmchen freihält
  delete g.out.eck;
  let tast = null,
    deckel = 1e9; // Unterkante eines neuen Turmhelms: Gänge rundum bleiben darunter
  // Neue Köpfe zuerst: sie räumen das Dach ab, alles andere findet dann das neue vor
  for (const k of [...keys.filter((k) => L.find((e) => e.k === k).kopf), ...keys.filter((k) => !L.find((e) => e.k === k).kopf)]) {
    const e = L.find((q) => q.k === k),
      { a, wo } = wert(ei[k]),
      A = e.arten[a] || e.arten[0],
      sd = ((it.seed | 0) * 31 + L.indexOf(e) * 977 + 5) | 0,
      n = T.neu(sd, !!c.lo),
      R = (...q) => T.rng(sd, ...q);
    n.uhren = [];
    tast ??= new T.Tast(g, it, c);
    const oben = e.oben?.(it, tast),
      z = { g: n, it, c, tor: g.out.tor, eck, sails: g.out.anim.find((q) => q.k === 'sails'), T: tast, F: tast.F, r: R(1), R, S, st: S, sd, lo: !!c.lo, deckel, wo: e.seite ? wo : 0, oben, pic: !!c.pic, weg: (f) => ((z.fort = f)) };
    z.O = { g: n, st: S, ctx: c, R, F: tast.F, L: 4, D: 4 };
    let ok = false;
    const B = tast.B.length;
    tast.boden = [];
    // erst genau, dann nachsichtig: lieber ein Anbau über einen Pfeiler hinweg als gar keiner
    for (const [m, [fn, o]] of [...[0, 0.45, 0.9].map((m) => [m, A.slice(1)]), ...(e.sonst ? [[0, e.sonst], [0.9, e.sonst]] : [])]) {
      if (ok) break;
      tast.mild = m;
      tast.B.length = B;
      tast.boden.length = 0;
      try {
        ok = fn(z, o || {});
      } catch (x) {
        // Ein Umbau, der hier nicht geht, darf nie das Haus mitnehmen
        if (c.pruef) throw x;
        break;
      }
      if (n.n && !ok) break;
    }
    if (ok && z.fluegel) {
      g.out.anim = g.out.anim.map((q) => (q.k === 'sails' ? { ...q, art: z.fluegel } : q));
      info.ok.push(k);
      if (z.sails) info.wo[k] = ((p, R) => [p[0] - R, p[1] - R, p[2] - R, p[0] + R, p[1] + R, p[2] + R])(z.sails.p, z.sails.R * 0.8);
      continue;
    }
    if (!ok || !n.n) {
      tast.B.length = B;
      info.nein.push(k);
      continue;
    }
    if (z.fort) T.weg(g, z.fort);
    info.boden.push(...tast.boden);
    info.wo[k] = huelle(n);
    if (e.kopf) deckel = info.wo[k][1];
    if (z.frei) g.out.anim = g.out.anim.map((q) => (q.k === 'sails' ? { ...q, R: Math.min(q.R, q.p[1] - z.frei) } : q));
    g.add(n);
    for (const q of ['smoke', 'lamps', 'fire', 'anim']) g.out[q].push(...n.out[q]);
    if (!c.pic) uhren(g, n.uhren);
    info.ok.push(k);
    if (z.fort) {
      // Unter dem neuen Kopf wird neu getastet, belegte Stellen bleiben belegt
      const alt = tast.B;
      tast = new T.Tast(g, it, c);
      tast.B = alt;
    }
  }
}
// Unter den Umbauten auf der Wiese wächst nichts, siehe world.paint
export function male(M, poly, c1) {
  for (const n of M.values()) for (const l of n.out.um?.boden || []) poly(c1, l.map(([x, z]) => ({ x, z })), 'rgb(0,150,0)');
}
// Auch Bäume und Büsche machen Platz und kommen zurück, wenn der Umbau weg ist. Vor jedem Abgleich der Natur werden die Flächen neu gesammelt
let flaechen = [];
MEHR.push((x, z) => flaechen.some((l) => l.every(([a, b], i) => ((q, d) => ((q[0] - a) * (z - b) - (q[1] - b) * (x - a)) * l.dreh > -1.5 * d)(l[(i + 1) % l.length], Math.hypot(l[(i + 1) % l.length][0] - a, l[(i + 1) % l.length][1] - b)))));
export function platz(M) {
  flaechen = [];
  for (const n of M.values())
    for (const l of n.out.um?.boden || []) {
      const [[a, b], [c, d], [e, f]] = l;
      l.dreh = Math.sign((c - a) * (f - b) - (d - b) * (e - a));
      flaechen.push(l);
    }
}
// Hat dieser Bau seine Flächen auf der Wiese verändert?
export const anders = (a, b) => JSON.stringify(a?.out.um?.boden || []) !== JSON.stringify(b.out.um?.boden || []);
