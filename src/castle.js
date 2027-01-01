// Festungen mit mehreren Ebenen, Terrassen und Burggräben.
// Grundriss und Gelände in castle-plan.js, Baupläne in castle-bau.js, Zugbrücken in castle-bridge.js.
// Mauern, Türme und Tore sind die der Stadtmauer (fort-plan.js, fort-bau.js), je Ebene ein eigener Ring.
import { txt } from './sprache.js';
import { clamp, hyp, rng, lerp, FOOT, inside, half, kenn } from './util.js';
import { Frame } from './geo.js';
import { PLAY } from './terrain.js';
import { WL } from './shade.js';
import { PAL } from './parts.js';
import { layout } from './fort-plan.js';
import { formOf, alleFormen } from './land.js';
import { pathHeights } from './lines.js';
import { grund, stock, ebenen, stufen, aufgang, sd, segD, geh, kanten, punkt, memo, area, welt, lokal } from './castle-plan.js';
import { festm, festk, festh, festd } from './castle-bau.js';
import { SCHLOSS, teile, bemalen } from './castle-schloss.js';
import { burgGriffe, buMass } from './burg-hand.js';
import { bruecken } from './castle-bridge.js';
import { fortw, fortt, fortg } from './fort-bau.js';
const seed = () => (Math.random() * 1e6) | 0,
  f2 = (v) => +v.toFixed(2),
  m1 = (v) => (Math.round(v * 10) / 10).toLocaleString('de-DE'),
  STIL = ['st', 'sc', 'zf', 'rk', 'rc', 'fa'],
  stil = (it) => Object.fromEntries(STIL.filter((k) => it[k] !== undefined).map((k) => [k, it[k]])),
  strassen = (W, b) => W.paths.filter((p) => typeof p.id === 'number' && p.b[0] < b[2] + 20 && p.b[2] > b[0] - 20 && p.b[1] < b[3] + 20 && p.b[3] > b[1] - 20);
// Boden außen vor einer Kante, etwa jeden Meter
const davor = (h, e, o) => {
  const n = Math.max(2, Math.round(e.L / 1.1));
  return [...Array(n)].map((_, i) => {
    const p = punkt(e, ((i + 0.5) / n) * e.L);
    return f2(Math.min(...[0.6, 1.2].map((d) => h(p[0] + e.nx * (o + d), p[1] + e.nz * (o + d)))));
  });
};
// Beide Ufermauern eines Grabens in Stücken
const ufer = (it, G, h, S) => {
  if (!G.stein) return [];
  const o = [],
    N = G.l.length - 1,
    n = Math.max(1, Math.round((N * 0.6) / 13));
  for (const e of [-1, 1])
    for (let k = 0; k < n; k++) {
      const a = Math.round((k * N) / n),
        b = Math.round(((k + 1) * N) / n),
        l = [];
      for (let i = a; i < b; i += 2) l.push(G.l[i]);
      l.push(G.l[b]);
      const q = (p, d) => [p.x - p.tz * e * d, p.z + p.tx * e * d],
        gr = l.map((p) => f2(h(...q(p, G.w / 2 + 1.35))));
      o.push({ ...S, t: 'festk', id: `U${it.id}:${e}.${k}`, of: it.id, seed: it.seed + k * 7 + e, pts: l.map((p) => q(p, G.w / 2).map(f2)), w: 1, si: -e, gr, yw: G.yw, un: f2(G.nass ? G.yw - 1.3 : Math.max(Math.min(...gr) - 2.35, WL)), gm: 0, stufe: -1 });
    }
  return o;
};
// ---------- Festung in Teile zerlegen ----------
function festung(it, W) {
  const F = formOf(it.id);
  if (!F?.E.length) return [];
  const lo = W.lite.has(it.id),
    ro = strassen(W, F.b);
  return memo('t' + lo + JSON.stringify([kenn(it), F.y, ro.map((p) => p.key)]), () => {
    const L = ebenen(it),
      n = L.length,
      h = (x, z) => W.T.hz(x, z),
      out = [],
      S = { of: it.id, sd: it.seed, ...stil(it) },
      R = (...a) => rng(it.seed, ...a),
      Y = L.map((e) => f2(F.y.fuss + e.h)),
      A = aufgang(it, ro),
      weg = { ...S, t: 'path', id: 'P' + it.id, pts: A.pts.map((p) => [f2(p[0]), f2(p[1]), ...p.slice(2)]), w: A.w, cob: 1, seed: it.seed, gm: Y[0], stufe: 0.5 },
      wp = { id: weg.id, w: A.w, pts: pathHeights(weg, h) },
      wege = [wp, ...ro],
      // wird je Festung hunderttausendfach gefragt: die Wegpunkte liegen in einem Raster, gefragt werden nur die nahen
      ras = new Map(),
      wmax = Math.max(...wege.map((w) => w.w)) / 2,
      wo = (x, z, m) => {
        const r0 = wmax + m,
          i1 = Math.floor((x + r0) / 4),
          k0 = Math.floor((z - r0) / 4),
          k1 = Math.floor((z + r0) / 4);
        for (let i = Math.floor((x - r0) / 4); i <= i1; i++)
          for (let k = k0; k <= k1; k++) {
            const l = ras.get(i * 4096 + k);
            if (!l) continue;
            for (const q of l) {
              const r = q.r + m,
                dx = q.x - x,
                dz = q.z - z;
              if (dx < r && dx > -r && dz < r && dz > -r && hyp(dx, dz) < r) return true;
            }
          }
        return false;
      },
      haus = [];
    for (const w of wege)
      for (const q of w.pts) {
        const k = Math.floor(q.x / 4) * 4096 + Math.floor(q.z / 4),
          l = ras.get(k);
        l ? l.push({ x: q.x, z: q.z, r: w.w / 2 }) : ras.set(k, [{ x: q.x, z: q.z, r: w.w / 2 }]);
      }
    if (F.G) out.push(...ufer(it, F.G, h, S));
    L.forEach((e, k) => {
      const y = Y[k],
        si = area(e.P) > 0 ? -1 : 1,
        l = layout(
          {
            ...stil(it),
            tt: it.tt,
            tk: it.tk,
            dk: it.dk,
            id: it.id,
            seed: it.seed + k * 31,
            pts: ecken(it, e, k, n),
            h: k === 0 ? 3.4 : k === n - 1 ? 2.9 : 3.1,
            d: e.th > 0.7 ? 2 : 1,
            mo: k === 0 && it.mo ? 1 : undefined,
            td: k ? 'ohne' : 'normal',
          },
          wege,
          [],
          'L' + k,
        ),
        // Tore dieser Ebene, damit davor nichts steht
        tore = l.filter((p) => p.t === 'fortg').map((p) => ({ x: p.x, z: p.z, w: p.w }));
      e.E.forEach((q, i) =>
        out.push({
          ...S,
          t: 'festm',
          id: `M${it.id}:${k}.${i}`,
          seed: it.seed + k * 57 + i * 3,
          pts: [q.a.map(f2), q.b.map(f2)],
          w: 2 * e.th,
          th: e.th,
          si,
          y,
          gm: y,
          gr: davor(k ? () => Y[k - 1] : h, q, e.th),
          str: (it.seed + k + i) % 3 === 0 ? 1 : 0,
          tor: tore.filter((t) => segD(q.a, q.b, t.x, t.z) < 1).map((t) => [f2((t.x - q.a[0]) * q.tx + (t.z - q.a[1]) * q.tz), f2(t.w / 2)]),
          stufe: k,
        }),
      );
      const bau = hof(it, L, k, y, wo, tore, S, lo, R, A);
      for (const p of l) {
        const o = { ...p, sd: it.seed, gm: y, stufe: k + 0.3 };
        // Fundament bis auf den Boden davor
        if (p.x !== undefined) {
          let g = y;
          for (let i = 0; i < 8; i++) {
            const a = p.x + Math.sin(i * 0.785) * ((p.r || p.w / 2) + 0.4),
              b = p.z + Math.cos(i * 0.785) * ((p.r || p.w / 2) + 0.4);
            if (sd(e.P, a, b) > 0) g = Math.min(g, k ? Y[k - 1] : h(a, b));
          }
          o.fu = f2(g);
        }
        if (p.t === 'fortg') o.kette = 0;
        if (p.t === 'fortw') {
          o.str = 0;
          const [a, b] = p.pts;
          if (o.tr && bau.some((q) => segD(a, b, q.x, q.z) < e.th + 2.4 + Math.max(q.w || 2, q.d || 2) / 2)) o.tr = 0;
        }
        out.push(Object.defineProperty(o, 's', { value: (p.s || 0) + k * 1e4 }));
      }
      haus.push(...bau.map((b) => ({ ...b, stufe: k + 0.7 })));
    });
    out.push(weg, ...haus);
    return out;
  });
}
// Ecken eines Rings. Innen trägt nicht jede einen Turm, sonst sieht man vor lauter Dächern die Burg nicht
function ecken(it, e, k, n) {
  const r = rng(it.seed, 71, k),
    m = e.P.length,
    o = r.i(m),
    l = e.P.map((p, i) => [f2(p[0]), f2(p[1]), 1, ...(k && (i + o) % m % 2 ? ['knick'] : k && k === n - 1 && n > 2 && r.is(0.4) ? ['warte'] : [])]);
  // einzelne Stücke der äußeren Mauer sind höher gezogen
  if (!k && it.out) l.forEach((q, i) => it.out[i]?.[2] && q.push(null, 0, it.out[i][2]));
  return [...l, [...l[0]]];
}
// Was auf Ebene k im Hof steht: an die Mauern gerückt, Wege und Tore bleiben frei
function hof(it, L, k, y, wo, tore, S, lo, R, A) {
  const e = L[k],
    n = L.length,
    inn = L[k + 1],
    o = [],
    q = R(k, 91),
    s = rng(it.seed, 3);
  if (!it.sc) s.i(5);
  const dach = it.rk || s.p(['ziegel', 'ziegel', 'ziegel', 'schiefer', 'schindel']),
    // Eckpunkte, Kantenmitten und Mitte
    netz = (b) => {
      const f = new Frame(b.x, 0, b.z, b.rot || 0),
        l = [];
      for (const u of [-1, -0.5, 0, 0.5, 1])
        for (const v of [-1, 0, 1]) {
          const p = f.p((u * b.w) / 2, 0, (v * b.d) / 2);
          l.push([p[0], p[2]]);
        }
      return l;
    },
    frei = (b, rand, wm = 0.5) => {
      const N = netz(b);
      for (const p of N) {
        if (sd(e.P, ...p) > -(e.th + rand)) return false;
        if (inn && sd(inn.P, ...p) < inn.th + 1.5) return false;
        if (wo(...p, wm)) return false;
      }
      for (const h of o) {
        const g = { ...h, w: h.w || 2, d: h.d || 2 };
        if (N.some((p) => inside(g, ...p, 0.75)) || netz(g).some((p) => inside(b, ...p, 0.75))) return false;
      }
      return !e.P.some((p) => inside(b, p[0], p[1], rand < 0.5 ? 1.2 : 2)) && !tore.some((t) => inside(b, t.x, t.z, 3.2));
    },
    rein = (b, H, pl) => {
      const id = `H${it.id}:${k}.${o.length}`;
      o.push(lo ? { ...S, t: 'festh', id, seed: b.seed, x: b.x, z: b.z, w: b.w, d: b.d, rot: b.rot, H, pl, gm: y, ...(b.kern && { kern: 1, h: b.h }) } : { id, of: it.id, gm: y, ...b });
    },
    // an die Mauer stellen, je Versuch etwas kleiner
    wand = (w, d, b, H, pl) => {
      const r = R(k, 17, o.length, w | 0);
      for (const z of [1, 0.88, 0.76]) {
        const c = [];
        for (const g of e.E)
          for (let u = (w * z) / 2 + 1.6; u <= g.L - (w * z) / 2 - 1.6; u += 0.9) {
            const p = punkt(g, u);
            c.push([g, p, r() + (tore[0] ? 6 / (4 + hyp(p[0] - tore[0].x, p[1] - tore[0].z)) : 0)]);
          }
        c.sort((a, b) => a[2] - b[2]);
        for (const [g, p] of c) {
          const t = e.th + 0.85 + (d * z) / 2,
            h = { x: f2(p[0] - g.nx * t), z: f2(p[1] - g.nz * t), w: f2(w * z), d: f2(d * z), rot: f2(Math.atan2(-g.nx, -g.nz)), seed: (r() * 1e6) | 0, ...b };
          if (!frei(h, 0.7)) continue;
          rein(h, H, pl);
          return true;
        }
      }
      return false;
    },
    // freie Stelle im Hof
    platz = (r0, b) => {
      const r = R(k, 23, o.length),
        x = e.P.map((p) => p[0]),
        z = e.P.map((p) => p[1]);
      for (let i = 0; i < 60; i++) {
        const h = { x: f2(r.r(Math.min(...x), Math.max(...x))), z: f2(r.r(Math.min(...z), Math.max(...z))), w: 2 * r0, d: 2 * r0, rot: f2(r() * 6.28) };
        if (!frei(h, 0.9, 0.35)) continue;
        o.push({ id: `D${it.id}:${k}.${o.length}`, of: it.id, gm: y, seed: (r() * 1e6) | 0, ...b, x: h.x, z: h.z, rot: h.rot });
        return true;
      }
      return false;
    },
    Q = Math.sqrt(Math.abs(area(e.P)) / Math.PI),
    H = (w, d, h, m) => wand(w, d, { t: 'house', h, mat: m, roof: dach }, 2.7 * h, m !== 'stein');
  if (k === n - 1) {
    // Bergfried, dem Tor gegenüber
    const t = tore[0] || A.tore[0],
      a = Math.atan2(t.x - e.c[0], t.z - e.c[1]);
    let best = null;
    for (const z of n > 1 ? [1.15, 1.05, 0.95, 0.85, 0.75, 0.65, 0.57, 0.5] : [0.85, 0.75, 0.65, 0.56])
      for (const [b, l] of [[0.18, 0], [0.3, 0.15], [0.3, -0.15], [0.05, 0.25], [0.05, -0.25], [0.42, 0]]) {
        if (best) break;
        const h = { x: f2(e.c[0] - Math.sin(a) * Q * b + Math.cos(a) * Q * l), z: f2(e.c[1] - Math.cos(a) * Q * b - Math.sin(a) * Q * l), w: f2(clamp(Q * z * 1.05, 3.9, 9.5)), d: f2(clamp(Q * z * 0.95, 3.7, 8.5)), rot: f2(a + q.r(-0.12, 0.12)) };
        if (frei(h, 0.3, 0.1)) best = h;
      }
    if (best) {
      const g = clamp(Math.round(2.4 + it.r / 9 + q.r(-0.3, 0.6)), 3, 5);
      rein({ ...best, t: 'keep', kern: 1, h: it.kh ?? g, roof: dach === 'schindel' ? 'schiefer' : dach, seed: it.seed + 5, ...(it.rc && dach !== 'schindel' ? { rc: it.rc } : {}) }, (it.kh ?? g) * 2.7);
    } else {
      // zu eng: ein schlanker runder Bergfried
      const r = R(k, 29);
      let b = null;
      for (let i = 0; i < 150; i++) {
        const w = 2 * lerp(2.7, 1.7, i / 150),
          h = { x: f2(e.c[0] + r.r(-0.6, 0.6) * Q), z: f2(e.c[1] + r.r(-0.6, 0.6) * Q), w, d: w, rot: a };
        if (!frei(h, 0.2, 0.1)) continue;
        b = h;
        break;
      }
      if (b) lo ? rein({ ...b, seed: it.seed, kern: 1, h: it.kh ?? 5 }, (it.kh ?? 5) * 2.8) : o.push({ id: `H${it.id}:${k}.k`, of: it.id, gm: y, t: 'tower', x: b.x, z: b.z, r: f2(b.w / 2), rot: b.rot, kern: 1, h: it.kh ?? 5, top: r.p(['kegel', 'stube', 'zinnen']), mat: 'stein', roof: dach, seed: it.seed + 5 });
    }
  }
  if (k === 0) {
    if (n > 1 || Q > 7) wand(6.4, 4.4, { t: 'barn', h: 1, roof: dach }, 3, 1);
    if (n > 1) wand(6, 4.6, { t: 'smithy', h: 1 }, 2.8, 0);
    if (n === 2) wand(7.4, 4.2, { t: 'church', h: 1, th: 0.6, roof: dach }, 4, 0);
    if (n > 2) wand(4.6, 3.4, { t: 'field', crop: 'kohl' }, 0.3, 1);
    for (let i = 0; i < Math.round(Q / (n > 1 ? 4.6 : 6)); i++) H(q.r(4, 5.4), q.r(3.4, 4.2), 1 + q.i(2), q.p(['fach', 'fach', 'stein', 'putz']));
    if (n > 2) wand(4, 3, { t: 'field', crop: 'lavendel' }, 0.3, 1);
  } else if (k < n - 1) {
    if (k === n - 2) wand(9.4, 5, { t: 'house', h: 2, mat: 'stein', roof: dach }, 5.4, 0);
    if (k === 1) wand(8.6, 4.4, { t: 'church', h: 2, th: 0.7, roof: dach }, 4.6, 0);
    for (let i = 0; i < Math.round(Q / 4.5); i++) H(q.r(3.8, 5), q.r(3.2, 4), 1 + q.i(2), q.p(['fach', 'stein', 'putz']));
  }
  if (lo) return o;
  if (k === Math.max(0, n - 2)) platz(1.3, { t: 'deco', k: 'well' });
  for (const t of ['korb', k === 0 ? 'puppe' : 'waffen', 'kram', 'korb', 'kram']) platz(t === 'korb' ? 0.6 : 1.1, { t: 'festd', k: t, sd: it.seed });
  return o;
}
// ---------- Terrasse und freier Graben ----------
function terrasse(it, W, P = geh(it), mehr = [], o = {}) {
  const F = formOf(it.id);
  if (!F?.E.length) return [];
  const ro = [...strassen(W, F.b), ...mehr],
    si = area(P) > 0 ? -1 : 1,
    y = f2(F.E[0].y),
    h = (x, z) => W.T.hz(x, z);
  return kanten(P).map((e, i) => {
    const tor = [];
    for (const w of ro)
      for (let j = 1; j < w.pts.length; j++) {
        const a = w.pts[j - 1],
          b = w.pts[j],
          va = (a.x - e.a[0]) * e.nx + (a.z - e.a[1]) * e.nz,
          vb = (b.x - e.a[0]) * e.nx + (b.z - e.a[1]) * e.nz;
        if (va < 0 === vb < 0) continue;
        const t = va / (va - vb),
          u = (lerp(a.x, b.x, t) - e.a[0]) * e.tx + (lerp(a.z, b.z, t) - e.a[1]) * e.tz;
        if (u > -0.5 && u < e.L + 0.5) tor.push([f2(u), f2((w.w / 2 + 0.35) / Math.max(0.5, Math.abs(va - vb) / (hyp(b.x - a.x, b.z - a.z) || 1)))]);
      }
    return { t: 'festm', id: `T${it.id}:${i}`, of: it.id, sd: it.seed, ...stil(it), seed: it.seed + i * 3, pts: [e.a.map(f2), e.b.map(f2)], w: 0.9, th: 0.45, si, y, gm: y, gr: davor(h, e, 0.45), tor, terr: 1, bh: it.bh, str: it.str === 0 ? 0 : (it.seed + i) % 2, ...o };
  });
}
// Schloss: Terrasse mit Balustrade, Zufahrt bis zum Portal, darauf die Teile aus castle-schloss.js
function schloss(it, W) {
  const F = formOf(it.id);
  if (!F?.E.length) return [];
  const ro = strassen(W, F.b),
    lo = W.lite.has(it.id);
  return memo('q' + lo + JSON.stringify([kenn(it), F.y, ro.map((p) => p.key)]), () => {
    const h = (x, z) => W.T.hz(x, z),
      B = grund(it),
      y = f2(F.E[0].y),
      S = { of: it.id, sd: it.seed, ...stil(it) },
      A = aufgang(it, ro),
      t = A.tore[0],
      pts = A.pts.map((p) => [f2(p[0]), f2(p[1]), ...p.slice(2)]),
      vorn = lokal(it, t.x, t.z);
    // liegt das Tor vorn, führt der Weg weiter bis zur Tür
    if (B.weg && vorn[1] > B.b * 0.6) for (const [u, v] of B.weg) pts.push(welt(it, u, v).map(f2));
    const weg = { ...S, t: 'path', id: 'P' + it.id, pts, w: A.w, cob: 1, seed: it.seed, gm: y, stufe: 0.1 },
      wp = { id: weg.id, w: A.w, pts: pathHeights(weg, h) };
    return [...(F.G ? ufer(it, F.G, h, S) : []), ...terrasse(it, W, ebenen(it)[0].P, [wp], { str: 0, balu: 1, bh: 0.75 }), weg, ...teile(it, y, lo)];
  });
}
function graben(it, W) {
  const F = formOf(it.id);
  return F?.G ? ufer(it, F.G, (x, z) => W.T.hz(x, z), { sd: it.seed, ...stil(it) }) : [];
}
// ---------- Werkzeuge ----------
const ARTEN = [{}, { mo: 1 }, { st: 'ziegel' }, { dk: 'hurde', tk: 'kegel' }, { mo: 'trocken', dk: 'dach' }, { tk: 'zinnen', tt: 'eck' }, { mo: 1, rk: 'schiefer', tt: 'rund', tk: 'kegel' }];
const text = (it) => {
  if (it.t === 'fest') {
    const l = ebenen(it);
    return `${l.length} ${l.length === 1 ? 'Ebene' : 'Ebenen'}, ${Math.round(it.r * 2)} m breit, ${m1(l.at(-1).h)} m hoch`;
  }
  if (it.t === 'schloss') {
    const B = grund(it);
    return `${{ lust: 'Schlösschen', T: 'Schloss mit Mittelbau', L: 'Schloss mit zwei Flügeln', U: 'Schloss mit drei Flügeln', vier: 'Vierflügelschloss' }[B.typ]}, ${B.h} Geschosse, ${B.tu.length} Türme`;
  }
  if (it.t === 'terr') return `${m1(it.h)} m hoch, ${Math.round(Math.abs(area(geh(it))))} m²`;
  return `${m1(it.w)} m breit, ${it.wa === 'trocken' ? 'trocken' : 'mit Wasser'}`;
};
// Von unten nach oben: Graben, Stützmauern, Mauern und Türme, Häuser
export function errichten(W, it) {
  const l = [...W.virt.values()].filter((p) => p.of === it.id).sort((a, b) => (a.stufe || 0) - (b.stufe || 0)),
    z = it.t === 'fest' || it.t === 'schloss' ? clamp(3 + it.r * 0.32, 5, 11) : clamp(l.length * 0.3, 0.5, 5);
  W.site(l.map((p) => p.id), z / Math.max(1, l.length));
}
const innen = (W, p) => {
  const F = alleFormen().find((F) => (F.it.t === 'fest' || F.it.t === 'schloss') && sd(F.E[0].P, p.x, p.z) < 0);
  return F && W.get(F.it.id);
};
const kinds = (S, c, h) => {
  CASTLE.c = c;
  const { W, snd, hint, view } = c;
  let letzt = 0;
  const zeig = (a, e) => {
      if (!a.on) {
        a.on = true;
        W.add(a.it);
        W.lite.set(a.it.id, Infinity);
      }
      const n = performance.now(),
        full = n - letzt > 700;
      if (full) letzt = n;
      W.sync(a.it, full);
      S.dim(text(a.it), e);
    },
    fertig = (a) => {
      const it = a.it;
      W.voll(it.id);
      errichten(W, it);
      snd.clack(8);
      c.save();
      c.select(it);
    },
    // Tor zur nächsten Straße, sonst zur Kamera
    richt = (it) => {
      let b = null;
      for (const p of W.paths)
        if (typeof p.id === 'number')
          for (const q of p.pts) {
            const d = hyp(q.x - it.x, q.z - it.z);
            if (d < it.r + 16 && d > 3 && (!b || d < b.d)) b = { d, x: q.x, z: q.z };
          }
      it.ga = f2((b ? Math.atan2(b.x - it.x, b.z - it.z) : view.a + 0.35) - it.rot);
    },
    passt = (it, r) => Math.floor(2 * Math.min(r, PLAY - 2 - hyp(it.x, it.z) - (it.mo ? 6 : 0))) / 2,
    // Umriss aus der gezogenen Spur
    glatt = (raw, m) => {
      const o = [raw[0]];
      let a = 0;
      for (let i = 1; i < raw.length; i++) {
        let b = m,
          k = -1;
        for (let j = a + 1; j < i; j++) {
          const d = segD(raw[a], raw[i], raw[j][0], raw[j][1]);
          if (d > b && hyp(raw[j][0] - raw[a][0], raw[j][1] - raw[a][1]) > 2.6) {
            b = d;
            k = j;
          }
        }
        if (k > 0) {
          o.push(raw[k]);
          a = k;
        }
      }
      if (hyp(raw.at(-1)[0] - o.at(-1)[0], raw.at(-1)[1] - o.at(-1)[1]) > 1.6) o.push(raw.at(-1));
      return o;
    },
    spur = (a, p) => {
      const n = a.raw.length;
      for (let i = 1; i < n - 5; i++)
        if (hyp(a.raw[i][0] - p.x, a.raw[i][1] - p.z) < 1.3 && !(hyp(a.raw[0][0] - p.x, a.raw[0][1] - p.z) < 4)) {
          a.raw.length = i + 1;
          break;
        }
      const l = a.raw.at(-1);
      if (hyp(p.x - l[0], p.z - l[1]) < 0.8) return a.raw.length !== n;
      a.raw.push([p.x, p.z]);
      return true;
    },
    lang = (P) => P.reduce((s, p, i) => (i ? s + hyp(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0),
    zu = (P, ...o) => [...P, P[0]].map((p) => [f2(p[0]), f2(p[1]), ...o]),
    // Ring um ein Haus oder einen Turm
    rund = (b, w) => {
      if (b.r) return zu([...Array(8)].map((_, i) => [b.x + Math.sin(i * 0.785) * (b.r + 3 + w / 2), b.z + Math.cos(i * 0.785) * (b.r + 3 + w / 2)]));
      const f = new Frame(b.x, 0, b.z, b.rot || 0),
        [u, v] = half(b).map((q) => q + 2.6 + w / 2);
      return zu(
        [[-u, -v], [0, -v - 0.6], [u, -v], [u + 0.6, 0], [u, v], [0, v + 0.6], [-u, v], [-u - 0.6, 0]].map(([x, z]) => {
          const p = f.p(x, 0, z);
          return [p[0], p[2]];
        }),
      );
    };
  // Schloss: ziehen wie die Festung, Mausrad sind die Geschosse
  const LOOK = [{}, { ho: 'haube' }, { wa: 'ziegel' }, { gi: 6 }, { ho: 'spitz', rk: 'schiefer' }, { mo: 1 }, { wa: 'quader' }, { ka: 1 }, { gi: 1, wa: 'putz' }],
    vorn = (it) => {
      it.rot = 0;
      richt(it);
      it.rot = it.ga;
      delete it.ga;
    };
  return {
    schlosszug: {
      hover(p, t, ov) {
        ov.ring('ghost', p.x, p.z, 4);
      },
      start: (p, t) => ({ it: { ...t.o, x: f2(p.x), z: f2(p.z), r: 6.5, rot: 0, seed: seed() }, on: false, v: 0 }),
      drag(e, p, a) {
        const d = hyp(p.x - a.it.x, p.z - a.it.z),
          r = passt(a.it, clamp(d, 7, 29));
        if (r < 7 || (!a.on && d < 3) || (a.on && r === a.it.r)) return;
        a.it.r = r;
        vorn(a.it);
        zeig(a, e);
      },
      wheel(d, a, e) {
        a.it.h = clamp(stock(a.it) + Math.sign(d), 1, 5);
        if (a.on) zeig(a, e);
        else S.dim(a.it.h + ' Geschosse', e);
      },
      right(a, e) {
        a.v = (a.v + 1) % LOOK.length;
        for (const k of ['mo', 'wa', 'ho', 'gi', 'rk', 'ka']) delete a.it[k];
        Object.assign(a.it, LOOK[a.v], { seed: seed() });
        if (!a.on) return;
        a.it.r = passt(a.it, a.it.r);
        vorn(a.it);
        zeig(a, e);
      },
      end(a) {
        if (!a.on) {
          a.it.r = passt(a.it, 14);
          if (a.it.r < 7) {
            c.revert();
            return hint('Hier ist zu wenig Platz. Drück weiter innen und zieh das Schloss nach außen auf.');
          }
          vorn(a.it);
          W.add(a.it);
        }
        fertig(a);
      },
    },
    festzug: {
      hover(p, t, ov) {
        ov.ring('ghost', p.x, p.z, 2.5);
        ov.ring('ghost', p.x, p.z, 5);
      },
      start: (p, t) => ({ it: { ...t.o, x: f2(p.x), z: f2(p.z), r: 5.5, rot: f2(Math.random() * 6.28), seed: seed() }, on: false, v: 0 }),
      drag(e, p, a) {
        const d = hyp(p.x - a.it.x, p.z - a.it.z),
          r = passt(a.it, clamp(d, 6, 32));
        if (r < 6 || (!a.on && d < 3) || (a.on && r === a.it.r)) return;
        a.it.r = r;
        richt(a.it);
        zeig(a, e);
      },
      wheel(d, a, e) {
        a.it.lv = clamp(stufen(a.it) + Math.sign(d), 1, 4);
        if (a.on) zeig(a, e);
        else S.dim(a.it.lv + ' Ebenen', e);
      },
      right(a, e) {
        a.v = (a.v + 1) % ARTEN.length;
        for (const k of ['mo', 'st', 'dk', 'tk', 'tt', 'rk']) delete a.it[k];
        Object.assign(a.it, ARTEN[a.v], { seed: seed() });
        if (!a.on) return;
        a.it.r = passt(a.it, a.it.r);
        richt(a.it);
        zeig(a, e);
      },
      end(a) {
        if (!a.on) {
          a.it.r = passt(a.it, 16);
          if (a.it.r < 6) {
            c.revert();
            return hint('Hier ist zu wenig Platz. Drück weiter innen und zieh die Festung nach außen auf.');
          }
          richt(a.it);
          W.add(a.it);
        }
        fertig(a);
      },
    },
    terrzug: {
      hover: (p, t, ov) => ov.ring('ghost', p.x, p.z, 1),
      start: (p, t) => ({ it: { ...t.o, pts: [], seed: seed() }, on: false, raw: [[p.x, p.z]], p0: p, frei: t.frei }),
      drag(e, p, a) {
        if (a.frei) {
          if (!spur(a, p) || lang(a.raw) < 7) return;
          const P = glatt(a.raw, 0.8);
          if (P.length > 3 && hyp(P.at(-1)[0] - P[0][0], P.at(-1)[1] - P[0][1]) < 2) P.pop();
          if (P.length < 3 || Math.abs(area(P)) < 9) return;
          a.it.pts = zu(P, 1);
        } else {
          // Fläche in Blickrichtung aufziehen, mit leicht schiefen Ecken
          const s = Math.sin(view.a),
            q = Math.cos(view.a),
            dx = p.x - a.p0.x,
            dz = p.z - a.p0.z,
            u = dx * q - dz * s,
            v = dx * s + dz * q;
          if (Math.abs(u) < 3 || Math.abs(v) < 3) return;
          const r = rng(a.it.seed, 6),
            z = () => r.r(-0.06, 0.06),
            n = Math.max(Math.abs(u), Math.abs(v)) > 13,
            K = [[0, 0], [0.5, -0.05, 1], [1, 0], [1.05, 0.55, 1], [1, 1], [0.45, 1.05, 1], [0, 1]].filter((k) => n || !k[2]);
          a.it.pts = zu(
            K.map((k) => {
              const x = (k[0] + z()) * u,
                y = (k[1] + z()) * v;
              return [a.p0.x + x * q + y * s, a.p0.z - x * s + y * q];
            }),
            1,
          );
        }
        zeig(a, e);
      },
      wheel(d, a, e) {
        a.it.h = clamp(a.it.h + Math.sign(d) * 0.25, 0.5, 7);
        if (a.on) zeig(a, e);
        else S.dim(m1(a.it.h) + ' m hoch', e);
      },
      right(a, e) {
        if (a.it.bh === 0) delete a.it.bh;
        else a.it.bh = 0;
        if (a.on) zeig(a, e);
      },
      end(a) {
        if (a.on) return fertig(a);
        c.revert();
        hint('Halte die Maustaste gedrückt und zieh die Terrasse auf. Mausrad: Höhe.');
      },
    },
    grabenzug: {
      hover(p, t, ov, e) {
        const b = e && h.pick(e);
        if (b && FOOT[b.t]) ov.shape('dock', b, 3);
        else ov.ring('ghost', p.x, p.z, t.o.w / 2);
      },
      start: (p, t, e) => ({ it: { ...t.o, pts: [], seed: seed() }, on: false, raw: [[p.x, p.z]], ziel: h.pick(e), p0: p }),
      drag(e, p, a) {
        if (!spur(a, p) || lang(a.raw) < 5) return;
        const P = glatt(a.raw, 0.7),
          r = lang(P) > 18 && hyp(P.at(-1)[0] - P[0][0], P.at(-1)[1] - P[0][1]) < 5;
        if (r) {
          P.pop();
          if (!a.zu) snd.glanz(4);
        }
        a.zu = r;
        a.it.pts = r ? zu(P) : P.map((p) => [f2(p[0]), f2(p[1])]);
        if (P.length > 1) zeig(a, e);
      },
      wheel(d, a, e) {
        a.it.w = clamp(a.it.w + Math.sign(d) * 0.5, 3, 9);
        if (a.on) zeig(a, e);
        else S.dim(m1(a.it.w) + ' m breit', e);
      },
      right(a, e) {
        a.v = ((a.v || 0) + 1) % 4;
        delete a.it.wa;
        delete a.it.uf;
        if (a.v % 2) a.it.wa = 'trocken';
        if (a.v > 1) a.it.uf = 'gras';
        if (a.on) zeig(a, e);
      },
      end(a) {
        if (a.on) return fertig(a);
        const b = a.ziel || innen(W, a.p0);
        if (b?.t === 'fest' || b?.t === 'schloss' || b?.t === 'fort') {
          b.mo = 1;
          W.sync(b);
          W.voll(b.id);
          if (b.t !== 'fort') W.site([...W.virt.values()].filter((p) => p.of === b.id && p.t === 'festk').map((p) => p.id), 0.12);
          snd.glanz(5, true);
          c.save();
          return c.select(b);
        }
        if (b && FOOT[b.t]) {
          a.it.pts = rund(b, a.it.w);
          W.add(a.it);
          return fertig(a);
        }
        c.revert();
        hint('Zieh den Graben um deine Burg herum, er schließt sich von selbst. Ein Klick auf eine Festung oder ein Haus legt ihn gleich ringsum an.');
      },
    },
  };
};
// ---------- Werkzeugbilder ----------
const BAU = { fortw, fortt, fortg };
const summe = (l) => l.reduce((a, b) => a.add(b));
const bildF = (o) => (ctx) => {
  const it = { id: 0, seed: 21, x: 0, z: 0, rot: 0, ga: 0.3, r: 16, ...o },
    c = (k) => ({ ...ctx, paths: [], lo: k }),
    L = ebenen(it),
    A = aufgang(it, []),
    l = [];
  L.forEach((e, k) => {
    const u = k ? L[k - 1].h : 0;
    for (const q of e.E) l.push(festm({ seed: 3, sd: it.seed, pts: [q.a, q.b], th: e.th, si: area(e.P) > 0 ? -1 : 1, y: e.h, gr: [u, u], tor: [] }, c(true)));
    for (const p of layout({ id: 0, seed: it.seed, pts: [...e.P, e.P[0]], h: 3, d: 2, tk: 'kegel' }, [{ w: A.w, pts: A.pts.map((p) => ({ x: p[0], z: p[1], y: e.h })) }], [])) l.push(BAU[p.t]({ ...p, sd: it.seed, gm: e.h, fu: u, tr: 0, kette: 0 }, c(true)));
  });
  const t = L.at(-1);
  l.push(festh({ seed: 4, sd: it.seed, x: t.c[0], z: t.c[1], w: 5, d: 4.6, rot: 0.3, H: 9, gm: t.h }, c(true)));
  return summe(l);
};
// Kleines Schloss für das Werkzeug
const bildS = (ctx) => {
  const it = { id: 0, seed: 8, x: 0, z: 0, rot: 0.35, r: 9, h: 2, gar: 0 };
  return summe(teile(it, 0).filter((p) => SCHLOSS[p.t] && p.t !== 'schlossd').map((p) => SCHLOSS[p.t](p, { ...ctx, paths: [], lo: false })));
};
const bildT = (ctx) => {
  const P = [[-6, -4], [5, -5], [6, 3], [-5, 5]];
  return summe(kanten(P).map((q) => festm({ seed: 3 + q.i, sd: 8, pts: [q.a, q.b], th: 0.45, si: area(P) > 0 ? -1 : 1, y: 2.2, gr: [0, 0, 0], tor: [], terr: 1 }, ctx)));
};
const bildG = (ctx) => summe([-1, 1].map((e) => festk({ seed: 3, sd: 8, pts: [[-6, e * 2.4], [0, e * 2.6], [6, e * 2.4]], si: -e, gr: [0, 0, 0], yw: null, un: -1.6 }, { ...ctx, paths: [] })));
const ZIEH = 'M0 0C30 10 60 20 90 26';
export const CASTLE = {
  build: { festm, festk, festh, festd, ...SCHLOSS },
  names: { fest: 'Festung', schloss: 'Schloss', terr: 'Terrasse', moat: 'Burggraben' },
  menu: {
    burg: [
      { name: 'Festung', kind: 'festzug', o: { t: 'fest' }, bild: bildF({}), demo: ZIEH },
      { name: 'Wasserfestung', kind: 'festzug', o: { t: 'fest', mo: 1 }, bild: bildF({ seed: 77, lv: 2 }), demo: ZIEH },
      { name: 'Schloss', kind: 'schlosszug', o: { t: 'schloss' }, bild: bildS, demo: ZIEH },
      { name: 'Terrasse', kind: 'terrzug', o: { t: 'terr', h: 1.75 }, bild: bildT, demo: ZIEH },
      { name: 'Terrasse frei', kind: 'terrzug', frei: 1, o: { t: 'terr', h: 1.75 }, bild: bildT },
      { name: 'Burggraben', kind: 'grabenzug', o: { t: 'moat', w: 5 }, bild: bildG },
    ],
  },
  kinds,
  parts: { fest: festung, schloss, terr: terrasse, moat: graben },
  measure: { fest: (it, w) => buMass(it, w) ?? text(it), schloss: text, terr: text, moat: text },
  paint: {
    fest(it, { c1, line, pflaster }) {
      const F = formOf(it.id);
      if (!F) return;
      F.E.forEach((e, k) => {
        const P = e.P.map((p) => ({ x: p[0], z: p[1] }));
        // oben Pflaster, im unteren Hof festgetretene Erde an den Mauern
        if (k || F.E.length === 1) {
          pflaster(P, [1, 4, 3, 1][(it.seed + k) % 4], it.rot);
        } else line(c1, [...P, P[0]], 6, 'rgb(58,0,0)');
      });
      if (F.G) line(c1, F.G.l, F.G.w + 1.9, 'rgb(0,110,0)');
    },
    schloss(it, p) {
      const F = formOf(it.id);
      if (!F) return;
      bemalen(it, p);
      if (F.G) p.line(p.c1, F.G.l, F.G.w + 1.9, 'rgb(0,110,0)');
    },
    moat(it, { c1, line }) {
      const F = formOf(it.id);
      if (F?.G) line(c1, F.G.l, F.G.w + (F.G.stein ? 1.9 : 0), 'rgb(0,110,0)');
    },
    terr(it, { c1, line }) {
      const P = geh(it).map((p) => ({ x: p[0], z: p[1] }));
      line(c1, [...P, P[0]], 2.6, 'rgb(0,90,0)');
    },
  },
  panel: {
    fest: (it, { chips, sw }) => {
      chips('lv', [[null, 'Von selbst'], [1, '1'], [2, '2'], [3, '3'], [4, '4']], 'Ebenen');
      chips('mo', [[null, 'Ohne'], [1, 'Wasser'], ['trocken', 'Trocken']], 'Burggraben');
      if (it.mo) {
        chips('uf', [[null, 'Gemauert'], ['gras', 'Wiese']], 'Ufer');
        chips('zb', [[null, 'Nachts hoch'], [1, 'Unten'], [2, 'Oben']], 'Zugbrücke');
      }
      chips('st', [[null, 'Bruchstein'], ['ziegel', 'Backstein']], 'Bauart');
      chips('tt', [[null, 'Bunt'], ['rund', 'Rund'], ['eck', 'Eckig'], ['halb', 'Schale'], ['acht', 'Achteck'], ['bastion', 'Bastion']], 'Türme');
      chips('tk', [[null, 'Bunt'], ['kegel', 'Dächer'], ['zinnen', 'Zinnen']], 'Turmspitzen');
      chips('dk', [[null, 'Bunt'], ['offen', 'Offen'], ['dach', 'Überdacht'], ['hurde', 'Holzgang']], 'Wehrgang');
      chips('zf', [[null, 'Zufall'], [1, 'Gerade'], [2, 'Dächlein'], [3, 'Schwalbe'], [4, 'Rund']], 'Zinnen');
      chips('rk', [[null, 'Zufall'], ['ziegel', 'Ziegel'], ['schiefer', 'Schiefer'], ['schindel', 'Schindel']], 'Dächer');
      if (it.rk) sw('rc', PAL[it.rk], 'Dachfarbe');
      sw('sc', PAL.stone, 'Steinfarbe');
      sw('fa', PAL.paint, 'Fahnen');
    },
    schloss: (it, { chips, sw }) => {
      chips('h', [[null, 'Von selbst'], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']], 'Geschosse');
      chips('wa', [[null, 'Zufall'], ['putz', 'Putz'], ['quader', 'Quader'], ['ziegel', 'Backstein']], 'Wände');
      if (it.wa === 'putz') sw('wc', PAL.plaster, 'Putzfarbe');
      chips('ho', [[null, 'Zufall'], ['bunt', 'Bunt'], ['spitz', 'Spitz'], ['haube', 'Hauben']], 'Turmdächer');
      chips('gi', [[null, 'Zufall'], [1, 'Stufen'], [6, 'Geschweift']], 'Giebel');
      chips('rk', [[null, 'Zufall'], ['schiefer', 'Schiefer'], ['ziegel', 'Ziegel']], 'Dach');
      if (it.rk) sw('rc', PAL[it.rk], 'Dachfarbe');
      chips('gar', [[null, 'Mit'], [0, 'Ohne']], 'Garten');
      chips('ka', [[null, 'Zufall'], [1, 'Mit'], [0, 'Ohne']], 'Kapelle');
      chips('mo', [[null, 'Ohne'], [1, 'Wasser'], ['trocken', 'Trocken']], 'Schlossgraben');
      if (it.mo) {
        chips('uf', [[null, 'Gemauert'], ['gras', 'Wiese']], 'Ufer');
        chips('zb', [[null, 'Nachts hoch'], [1, 'Unten'], [2, 'Oben']], 'Zugbrücke');
      }
      sw('sc', PAL.stone, 'Steinfarbe');
      sw('fa', PAL.paint, 'Fahnen');
    },
    terr: (it, { chips, sw }) => {
      chips('bh', [[null, 'Stein'], [0, 'Keine']], 'Brüstung');
      chips('str', [[null, 'Mit'], [0, 'Ohne']], 'Strebepfeiler');
      sw('sc', PAL.stone, 'Steinfarbe');
    },
    moat: (it, { chips, sw }) => {
      chips('wa', [[null, 'Wasser'], ['trocken', 'Trocken']], 'Graben');
      chips('uf', [[null, 'Gemauert'], ['gras', 'Wiese']], 'Ufer');
      chips('w', [[4, 'Schmal'], [5, 'Mittel'], [7, 'Breit']], 'Breite');
      chips('zb', [[null, 'Nachts hoch'], [1, 'Unten'], [2, 'Oben']], 'Zugbrücke');
      chips('dreh', [[null, 'Hier'], [1, 'Drüben']], 'Zugbrücke steht');
      if (it.uf !== 'gras') sw('sc', PAL.stone, 'Steinfarbe');
    },
  },
  handles: {
    fest: (add, it, { W, ter, gp, S, cam }) => {
      const L = () => ebenen(it),
        y0 = () => formOf(it.id)?.y.fuss ?? ter.h(it.x, it.z);
      // Höhe je Ebene
      L().forEach((_, k) =>
        add(
          '',
          'high',
          txt('Ebene {k} höher oder niedriger', { k: k + 1 }),
          () => {
            const e = L()[k];
            if (!e || (L().length > 1 && !k === ((q) => q?.of === it.id && W.virt.get(q.id)?.stufe >= 1)(W.klick?.of === it.id ? W.klick : W.teil))) return null;
            const p = e.P.reduce((a, b) => (b[0] < a[0] ? b : a));
            return [p[0], y0() + e.h + 0.3, p[1]];
          },
          (ev, { s, dy }) => {
            const a = ebenen(s).map((e) => e.dh);
            a[k] = clamp(Math.round((a[k] + dy / 34) * 4) / 4, k ? 1.25 : 0.5, 7);
            it.hs = a;
          },
        ),
      );
      add(
        'dot wide',
        '',
        'Tor versetzen',
        () => {
          const a = aufgang(it, []).tore[0];
          return a && [a.x + a.nx * 3, y0() + L()[0].h + 0.6, a.z + a.nz * 3];
        },
        (e, { p }) => {
          if (p) it.ga = f2(Math.atan2(p.x - it.x, p.z - it.z) - (it.rot || 0));
        },
        { tip: 'Tor versetzen. Eine Straße durch die Mauer bekommt immer ihr eigenes Tor.' },
      );
      burgGriffe(add, it, { W, ter, gp, S, cam, c: () => CASTLE.c });
    },
    schloss: (add, it) =>
      add(
        '',
        'high',
        'Mehr oder weniger Geschosse',
        () => {
          const w = grund(it).fl[0],
            p = welt(it, w.x, w.z);
          return [p[0], (formOf(it.id)?.E[0].y ?? 0) + w.H + w.D * 0.8 + 1.5, p[1]];
        },
        (e, { s, dy }) => (it.h = clamp(stock(s) + Math.round(dy / 45), 1, 5)),
      ),
    terr: (add, it, { ter }) =>
      add(
        '',
        'high',
        'Höhe ändern',
        () => {
          const p = geh(it)[0];
          return [p[0], (formOf(it.id)?.y.hoch ?? ter.h(p[0], p[1])) + 1.4, p[1]];
        },
        (e, { s, dy }) => (it.h = clamp(Math.round((s.h + dy / 34) * 4) / 4, 0.5, 7)),
      ),
  },
  life(W, scene, life) {
    return (CASTLE.bruecken = bruecken(W, scene, life, () => CASTLE.c?.snd));
  },
};
