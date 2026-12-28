// Plan der Speicherstadt: Lauf des Fleets, Blöcke aus Speichern, Seitenfleete, Brücken und Gassen. Rechnet nur, zeichnet nichts.
// Alles hängt an festen Strecken vom Anfang her, darum bleibt beim Ziehen stehen, was schon steht.
import { WL } from './shade.js';
import { rng, clamp, hyp, lerp, smooth, sample, inside, FOOT } from './util.js';
import { MEHR as WEITER } from './mass.js';
import { PRESS, natur, kante, auf, lot } from './harbor-ground.js';
import { HAFEN, MEHR, NASS } from './harbor-plan.js';
export const TIEFE = 11.3, // so tief sind die Speicher höchstens
  GASSE = 2.8,
  FLACH = TIEFE + GASSE + 2.2, // ebener Grund hinter der Kante
  RAND = 62 + WEITER;
const rund = (v) => Math.round(v * 100) / 100,
  REACH = 8;
export const breit = (it) => it.w || 7,
  hoeheY = (it) => WL + (it.hoch ?? 1.3);
// Mittellinie des Fleets, weich gezogen, Punkte alle halben Meter. Quer dazu: o > 0 liegt links der Laufrichtung
const C = new Map();
export function lauf(it) {
  if (it.ufer) return kante(it);
  const key = it.pts.join() + '|' + it.seed, // die Länge hängt am Würfel, siehe rast()
    c = C.get(it.id ?? 0);
  if (c?.key === key) return c.F;
  const P = sample(it.pts, 0.5);
  let X = P.map((p) => p.x),
    Z = P.map((p) => p.z);
  const n = X.length;
  for (let j = 0; j < 14; j++)
    [X, Z] = [X, Z].map((l) => l.map((v, i) => (i && i < n - 1 ? (l[i - 1] + v * 2 + l[i + 1]) / 4 : v)));
  const q = [];
  let s = 0,
    next = 0;
  for (let i = 1; i < n; i++) {
    const l = hyp(X[i] - X[i - 1], Z[i] - Z[i - 1]);
    while (next <= s + l && l > 1e-6) {
      const t = (next - s) / l;
      q.push({ x: lerp(X[i - 1], X[i], t), z: lerp(Z[i - 1], Z[i], t), s: next });
      next += 0.5;
    }
    s += l;
  }
  if (q.length < 2 || s - q.at(-1).s > 0.08) q.push({ x: X[n - 1], z: Z[n - 1], s });
  // endet immer an einer Hauswand, so bleibt kein leerer Platz übrig
  s = rast(it, s);
  while (q.length > 2 && q.at(-2).s >= s - 0.01) q.pop();
  if (q.at(-1).s > s) {
    const [a, b] = [q.at(-2), q.pop()],
      t = (s - a.s) / (b.s - a.s);
    q.push({ x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), s });
  }
  q.forEach((p, i) => {
    const a = q[Math.max(0, i - 1)],
      b = q[Math.min(q.length - 1, i + 1)],
      l = hyp(b.x - a.x, b.z - a.z) || 1;
    p.tx = (b.x - a.x) / l;
    p.tz = (b.z - a.z) / l;
  });
  const F = { pts: q, L: s, k: 1 };
  C.set(it.id ?? 0, { key, F });
  return F;
}
// Blöcke entlang des Fleets, feste Maße aus dem Würfel. Nach jedem kommt eine Lücke: Brücke, Seitenfleet oder am Ufer eine Gasse
function* folge(it) {
  for (let i = 0, s = 0.4; i < 40; i++) {
    const r = rng(it.seed, 81, i),
      a = s,
      b = a + r.r(16.5, 23),
      art = it.ufer ? 'gasse' : i % 2 ? 'seit' : 'bruecke',
      w = { gasse: 3, seit: 4.8, bruecke: 3.6 }[art];
    s = b + w;
    yield { i, a, b, w, m: b + w / 2, art, e: r.is(0.5) ? 1 : -1 };
  }
}
// Hauswände eines Blocks auf der Seite e
function waende(it, b, e) {
  const r = rng(it.seed, 82, b.i, e + 2),
    n = Math.max(2, Math.round((b.b - b.a) / 6.1)),
    g = [...Array(n)].map(() => r.r(0.82, 1.2)),
    T = g.reduce((x, y) => x + y),
    l = [b.a];
  for (const w of g) l.push(l.at(-1) + ((b.b - b.a) * w) / T);
  return l;
}
// Länge, bei der gerade eine Hauswand endet
export function rast(it, L) {
  let k = 0;
  for (const b of folge(it)) {
    if (b.a > L) break;
    for (const w of waende(it, b, 1).slice(1)) if (w + 0.4 <= L) k = w + 0.4;
  }
  return k || L;
}
export function bloecke(it, L) {
  const l = [];
  for (const b of folge(it)) {
    if (b.a > L) break;
    b.da = b.b + b.w + 3.7 < L; // geht es dahinter weiter?
    l.push(b);
  }
  return l;
}
// Seitenfleete als kurze gerade Arme: Anfang auf der Mittellinie, Richtung vom Fleet weg
export function arme(it, F = lauf(it)) {
  if (it.ufer) return [];
  return bloecke(it, F.L)
    .filter((b) => b.art === 'seit' && b.da)
    .map((b) => {
      const p = auf(F, b.m, 0);
      return { x: p.x, z: p.z, dx: p.nx * b.e, dz: p.nz * b.e, tx: p.tx, tz: p.tz, h: b.w / 2, l0: breit(it) / 2, l: breit(it) / 2 + FLACH + 1.5, b };
    });
}
export const seiten = (it) => (it.ufer ? [1] : [1, -1]);
export const vorn = (it) => (it.ufer ? 0 : breit(it) / 2);
// Grundstücke der Speicher
export function plaetze(it, F = lauf(it)) {
  const out = [],
    o0 = vorn(it);
  for (const e of seiten(it)) {
    let alt = null;
    for (const b of bloecke(it, F.L)) {
      const G = waende(it, b, e),
        E = F.L - 0.4;
      if (G[1] > E && b.i && E - b.a < 3.7) break;
      // das letzte Haus schließt mit dem Ende ab: breiter, schmaler oder noch ein kleines dazu
      const k = G.findIndex((v) => v > E + 0.05);
      if (k > 0) {
        G.length = k;
        if (E - G[k - 1] >= 3.7 || k === 1) G.push(E);
        else if (E - G[k - 2] < 8.4) G[k - 1] = E;
        else G.splice(k - 1, 1, (G[k - 2] + E) / 2, E);
      }
      for (let j = 0; j < G.length - 1; j++) {
        const q = rng(it.seed, 83, b.i * 40 + j, e + 2),
          s = G[j],
          w = G[j + 1] - s,
          A = auf(F, s, e * o0),
          B = auf(F, s + w, e * o0),
          d = rund(q.r(8.6, TIEFE)),
          up = q.p([-1, 0, 0, 1, 1, 2]),
          l = hyp(B.x - A.x, B.z - A.z),
          ux = (B.x - A.x) / l,
          uz = (B.z - A.z) / l,
          // Normale zum Land
          nx = -uz * F.k * e,
          nz = ux * F.k * e,
          rot = Math.atan2(-nx, -nz);
        if (l < 3.4 || (alt !== null && Math.abs(Math.atan2(Math.sin(rot - alt), Math.cos(rot - alt))) > 0.7)) {
          alt = null;
          continue;
        }
        alt = rot;
        out.push({
          key: 's' + (e > 0 ? 'a' : 'b') + b.i + '.' + j,
          s: s + w / 2,
          e,
          b: b.i,
          o: { t: 'speicher', x: rund((A.x + B.x) / 2 + nx * (d / 2 - 0.15)), z: rund((A.z + B.z) / 2 + nz * (d / 2 - 0.15)), rot: rund(rot * 10) / 10, w: rund(l + 0.02), d, h: clamp((it.h || 3) + up, 1, 7), mat: it.mat || (q.is(0.14) ? 'fach' : 'ziegel') },
          seed: q.i(1e6),
        });
      }
    }
  }
  return out;
}
// Schuten: feste Plätze vor den Speichern und in den Seitenfleeten
export function schuten(it, F = lauf(it)) {
  if (it.ufer) return [];
  const o0 = vorn(it),
    BL = bloecke(it, F.L),
    l = arme(it, F).map((q) => {
      const r = rng(it.seed, 88, q.b.i),
        v = q.l0 + 4 + r() * 3,
        s = (r.i(2) ? 1 : -1) * (q.h - 1.15);
      return { x: q.x + q.dx * v + q.tx * s, z: q.z + q.dz * v + q.tz * s, a: Math.atan2(q.dx, q.dz) + (r.i(2) ? Math.PI : 0), r };
    });
  for (let i = 0, s = 6; s < F.L - 4; i++, s += 11) {
    const r = rng(it.seed, 89, i),
      u = s + r.r(-2, 2),
      e = r.i(2) ? 1 : -1;
    if (!r.is(0.62) || BL.some((b) => b.da && Math.abs(b.m - u) < b.w / 2 + 3)) continue;
    const p = auf(F, u, e * (o0 - 1.75));
    l.push({ x: p.x, z: p.z, a: Math.atan2(p.tx, p.tz) + (r.i(2) ? Math.PI : 0), r, s: u, e });
  }
  return l;
}
NASS.sperre.push((W, l) => {
  for (const it of W.items) {
    if (it.t !== 'fleet' || it.pts.length < 2 || it.ufer) continue;
    const F = lauf(it);
    for (const q of schuten(it, F)) for (const k of [-1.8, 0, 1.8]) l.push({ x: q.x + Math.sin(q.a) * k, z: q.z + Math.cos(q.a) * k, r: 1 });
    // Podeste und Streichpfähle vor den Häusern
    for (const e of [1, -1]) for (let s = 1; s < F.L; s += 1.3) ((p) => l.push({ x: p.x, z: p.z, r: 0.6 }))(auf(F, s, e * (vorn(it) - 0.45)));
  }
});
// Wo keine Schute liegt, kann ein kleines Schiff festmachen
NASS.liege.push((W, l) => {
  for (const it of W.items) {
    if (it.t !== 'fleet' || it.pts.length < 2 || it.ufer) continue;
    const F = lauf(it),
      S = schuten(it, F);
    for (const e of [1, -1])
      for (const b of bloecke(it, F.L))
        for (let s = b.a + 4; s < Math.min(b.b, F.L) - 3.5; s += 8) {
          if (S.some((q) => q.e === e && Math.abs(q.s - s) < 6.6)) continue;
          const p = auf(F, s, e * (vorn(it) - 1.1));
          l.push({ x: p.x, z: p.z, rot: Math.atan2(p.tx, p.tz), len: 7.4, id: it.id + ':f' + (e > 0 ? 'a' : 'b') + Math.round(s), side: -e, y: hoeheY(it) });
        }
  }
});
// Wege: Gassen hinter den Speichern, Kopfstraßen an den Enden, Brücken
function wege(it, F) {
  const l = [],
    o = vorn(it) + TIEFE + 0.7 + GASSE / 2,
    pt = (s, q) => ((p) => [rund(p.x), rund(p.z)])(auf(F, s, q)),
    K = it.ufer ? 0 : 2.6,
    pf = it.pf ?? 1 + (it.seed % 2),
    weg = (key, pts, w = GASSE) => pts.every((p) => hyp(p[0], p[1]) < 68 + WEITER) && l.push({ key, o: { t: 'path', w, pts, pf } });
  for (const e of seiten(it)) {
    const p = [];
    for (let s = -K; s < F.L + K - 2; s += 5) p.push(pt(s, e * o));
    p.push(pt(F.L + K, e * o));
    weg('g' + (e > 0 ? 'a' : 'b'), p);
  }
  if (it.ufer) return l;
  weg('k0', [pt(-K, -o), pt(-K, 0), pt(-K, o)]);
  weg('k1', [pt(F.L + K, -o), pt(F.L + K, 0), pt(F.L + K, o)]);
  for (const b of bloecke(it, F.L)) if (b.da && b.art === 'bruecke') weg('b' + b.i, [pt(b.m, -o), pt(b.m, -vorn(it) - 0.5), pt(b.m, vorn(it) + 0.5), pt(b.m, o)], 2.2);
  return l;
}
// ---------- Kinder ----------
const ORT = ['x', 'z', 'rot', 'w', 'd', 'pts'],
  ort = (o) => JSON.stringify(ORT.map((k) => o[k])),
  art = (o) => JSON.stringify(Object.keys(o).filter((k) => !ORT.includes(k) && !['id', 'an', 'seed', 'ls', 'zu'].includes(k)).sort().map((k) => [k, o[k]]));
// Steht etwas Fremdes im Weg?
function frei(W, it, o) {
  if (hyp(o.x, o.z) > RAND) return false;
  const R = hyp(o.w, o.d) / 2,
    c = Math.cos(o.rot),
    s = Math.sin(o.rot),
    E = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [o.x + (i * o.w * c + j * o.d * s) / 2.2, o.z + (-i * o.w * s + j * o.d * c) / 2.2]));
  for (const q of W.items) {
    if (q.an?.id === it.id || q.x === undefined || !FOOT[q.t]) continue;
    if (hyp(q.x - o.x, q.z - o.z) > R + (q.r || hyp(q.w, q.d) / 2) + 1) continue;
    if (E.some(([x, z]) => inside(q, x, z)) || inside(o, q.x, q.z)) return false;
  }
  return true;
}
let sts = [];
export function pflege(W) {
  sts = W.items.filter((i) => i.t === 'fleet' && i.pts?.length > 1);
  W.schuten = sts.flatMap((it) => schuten(it).map((q) => [q.x, q.z, q.a])); // die Ruderboote fahren darum herum
  if (W.still) return; // geladenes oder zurückgeholtes Dorf: nichts umplanen
  const alle = new Map();
  for (const o of W.items) if (o.an?.me !== undefined && o.an.me !== o.id) delete o.an; // Kopie eines Hauses: steht für sich
  for (const o of W.items) if (o.an?.f !== undefined) (alle.get(o.an.f) ?? alle.set(o.an.f, []).get(o.an.f)).push(o);
  for (const it of sts) {
    // kopiertes Fleet: baut sich seine eigenen Häuser
    if (it.ich !== it.id) (it.ich = it.id), (it.kids = []);
    const F = lauf(it),
      da = new Map();
    for (const o of alle.get(it.id) || []) {
      // verschoben oder verdreht: gehört nun dem Spieler. Andere Änderungen behält das Haus, es bleibt aber Teil der Zeile
      if (ort(o) !== o.an.q) {
        (it.weg ??= []).push(o.an.i);
        delete o.an;
      } else {
        if (art(o) !== o.an.a) o.an.fix = 1;
        da.set(o.an.i, o);
      }
    }
    alle.delete(it.id);
    for (const k of it.kids || []) if (!da.has(k) && !it.weg?.includes(k)) (it.weg ??= []).push(k);
    const will = new Map(),
      dort = [];
    for (const p of plaetze(it, F)) {
      if (it.weg?.includes(p.key) || (!da.has(p.key) && !frei(W, it, p.o))) continue;
      will.set(p.key, p);
      dort.push(p);
    }
    for (const p of wege(it, F)) if (!it.weg?.includes(p.key)) will.set(p.key, p);
    for (const [k, { o, seed }] of will) {
      const alt = da.get(k),
        q = ort(o),
        a = art(o);
      if (!alt) {
        const n = W.add({ ...o, seed: seed ?? rng(it.seed, 84, k.length, k.charCodeAt(k.length - 1)).i(1e6), an: { f: it.id, i: k, q, a, s: seed } });
        n.an.me = n.id;
        continue;
      }
      // neu gewürfelt: auch die Häuser sehen neu aus, außer der Spieler hat sie selbst eingerichtet
      if (seed !== undefined && alt.an.s !== seed) {
        alt.an.s = seed;
        if (!alt.an.fix) alt.seed = seed;
      }
      if (alt.an.q !== q || (alt.an.a !== a && !alt.an.fix)) {
        for (const x in o) if (ORT.includes(x) || !alt.an.fix) alt[x] = o[x];
        alt.an.q = q;
        if (!alt.an.fix) alt.an.a = a;
      }
    }
    for (const [k, o] of da) if (!will.has(k)) W.del(o);
    it.kids = [...will.keys()];
    // Stege hoch über dem Fleet zwischen zwei Speichern, die beide hoch genug sind
    const hb = [],
      haus = new Map(W.items.filter((i) => i.an?.f === it.id && i.t === 'speicher').map((i) => [i.an.i, i]));
    if (!it.ufer && it.hs !== 0)
      for (const b of bloecke(it, F.L)) {
        const r = rng(it.seed, 85, b.i);
        if (!r.is(it.hs === 2 ? 1 : 0.7)) continue;
        const A = dort.filter((p) => p.b === b.i && p.e > 0 && haus.get(p.key)?.h > 2),
          B = dort.filter((p) => p.b === b.i && p.e < 0 && haus.get(p.key)?.h > 2);
        let best = null;
        for (const p of A) for (const q of B) {
          const d = Math.abs(p.s - q.s) + r() * 0.8;
          if (d < (best?.d ?? 2.6)) best = { d, p, q };
        }
        if (best) {
          const s = (best.p.s + best.q.s) / 2 + 1.9;
          hb.push([rund(s), Math.min(haus.get(best.p.key).h, haus.get(best.q.key).h) > 3 && r.is(0.5) ? 2 : 1]);
        }
      }
    it.hb = hb;
  }
  // Fleet abgerissen: alles geht mit, nur was der Spieler selbst eingerichtet hat, bleibt
  for (const l of alle.values()) for (const o of l) o.an.fix || o.zu?.length || art(o) !== o.an.a ? delete o.an : W.del(o);
}
// ---------- Gelände ----------
PRESS.fleet = (it, Y, Z, each) => {
  const F = lauf(it),
    y = hoeheY(it),
    h = vorn(it),
    R = h + FLACH + REACH,
    P = F.pts,
    X = P.map((p) => p.x),
    V = P.map((p) => p.z),
    n4 = P.length - 1,
    kopf = [0, F.L].map((s) => ((p) => natur(p.x, p.z) < WL - 0.15)(auf(F, s + (s ? 2 : -2), 0))), // offenes Wasser vor dem Ende?
    AR = arme(it, F),
    BL = bloecke(it, F.L);
  each([Math.min(...X) - R, Math.min(...V) - R, Math.max(...X) + R, Math.max(...V) + R], (a, x, z) => {
    // nächster Punkt der Mitte, erst grob, dann genau
    let m = 1e9,
      i = 0;
    for (let k = 0; k <= n4; k += 4) {
      const e = (x - X[k]) ** 2 + (z - V[k]) ** 2;
      if (e < m) [m, i] = [e, k];
    }
    if (m > (R + 1) ** 2) return;
    for (let k = Math.max(0, i - 3), e = Math.min(n4, i + 3); k <= e; k++) {
      const e2 = (x - X[k]) ** 2 + (z - V[k]) ** 2;
      if (e2 < m) [m, i] = [e2, k];
    }
    if (m > R * R) return;
    const p = P[i],
      dx = x - p.x,
      dz = z - p.z,
      u = p.s + dx * p.tx + dz * p.tz,
      q0 = -dx * p.tz + dz * p.tx,
      o = it.ufer ? q0 * F.k : Math.abs(q0) - h, // so weit hinter der Kante, davor negativ
      e = Math.max(0, -u, u - F.L),
      n = Y[a];
    // unter den Speichern reicht das Wasser weiter hinein, sonst liegt hinter dem Wassertor Sand
    const tief = BL.some((b) => u > b.a + 0.7 && u < Math.min(b.b, F.L - 0.4) - 0.7) ? 1.9 : 0.4;
    let t;
    // gegraben wird bis knapp hinter die Mauer, sonst schaut die Böschung davor heraus
    if (it.ufer && o < tief) {
      // davor offenes Wasser wie am Kai, das andere Ufer bleibt stehen
      t = n < WL - 0.12 || o > -1.6 ? Math.min(n, lerp(WL - 1.5, n, Math.max(smooth(1.5, 4.2, -o), smooth(0, 2, e)))) : n;
    } else if (o < tief && (e < 0.4 || kopf[u < 0 ? 0 : 1])) t = Math.min(n, lerp(WL - 1.5, n, smooth(0.5, 4, e)));
    else {
      // Grund hinter der Kante, zur Wiese hin weich auslaufend
      const w = Math.max(smooth(FLACH - 0.5, FLACH + Math.min(2.4 + 1.7 * Math.abs(n - y), REACH - 1), o), smooth(5, 5 + Math.min(2 + 1.5 * Math.abs(n - y), 6), e));
      t = lerp(y - 0.07, n, w);
    }
    for (const q of AR) {
      const v = (x - q.x) * q.dx + (z - q.z) * q.dz,
        s = Math.abs((x - q.x) * q.tx + (z - q.z) * q.tz);
      // auch um das Ende des Seitenfleets ist der Grund eben
      if (v > q.l0 + 6 && v < q.l + 7 && s < q.h + 7) t = lerp(y - 0.07, t, Math.max(smooth(q.l + 2, q.l + 7, v), smooth(q.h + 2, q.h + 7, s)));
      if (v > 0 && v < q.l + 0.4 && s < q.h + 0.4) t = Math.min(t, WL - 1.4);
    }
    Z[a] = t;
  });
};
PRESS.fleet.box = (it) => {
  const m = breit(it) / 2 + FLACH + REACH + 2,
    x = it.pts.map((p) => p[0]),
    z = it.pts.map((p) => p[1]);
  return [Math.min(...x) - m, Math.min(...z) - m, Math.max(...x) + m, Math.max(...z) + m];
};
// Bäume und Gras weichen
MEHR.push((x, z) =>
  sts.some((it) => {
    const q = lot(lauf(it), x, z);
    return q.d < vorn(it) + FLACH + 2 && Math.abs(q.o) < vorn(it) + FLACH - 0.8 && (!it.ufer || q.o > -1);
  }),
);
// Pflaster auf dem ganzen Grund
HAFEN.fleet = (it, { line, c1, c2 }) => {
  if (it.pts.length < 2) return;
  const F = lauf(it);
  for (const e of seiten(it))
    for (let o = 1; o < FLACH - 0.6; o += 1.5) {
      const p = [];
      for (let s = it.ufer ? 1.2 : -2.5; s < F.L + (it.ufer ? -1 : 2.5); s += 0.9) p.push(auf(F, s, e * (vorn(it) + o)));
      if (p.length < 2) continue;
      line(c1, p, 2.9, 'rgb(105,0,0)');
      line(c2, p, 2.8, 'rgb(255,0,0)');
    }
};
