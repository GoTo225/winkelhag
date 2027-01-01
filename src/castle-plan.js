// Festungen, Terrassen und Gräben: Grundrisse, Höhen und Wege. Rechnet nur, zeichnet nichts.
import { rng, clamp, lerp, hyp, sample, smooth, noise, TAU } from './util.js';
import { WL } from './shade.js';
export const FORM = { fest: 1, schloss: 1, terr: 1, moat: 1 }; // formen das Gelände und sind zugleich Bauwerke
export const STEIL = 0.34, // Rampe für Wagen
  STUFE = 0.62, // Treppe
  ZUG = 4.1; // Länge der Zugbrücke
const PI = Math.PI;
// ---------- Vielecke ----------
export const segD = (a, b, x, z) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1));
  return hyp(a[0] + dx * t - x, a[1] + dz * t - z);
};
// Abstand zum Rand, innen negativ
export function sd(P, x, z) {
  let d = 1e9,
    c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[j],
      b = P[i],
      ex = b[0] - a[0],
      ez = b[1] - a[1],
      wx = x - a[0],
      wz = z - a[1],
      t = clamp((wx * ex + wz * ez) / (ex * ex + ez * ez || 1)),
      qx = wx - ex * t,
      qz = wz - ez * t,
      v = qx * qx + qz * qz;
    if (v < d) d = v;
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c ? -Math.sqrt(d) : Math.sqrt(d);
}
export const area = (P) => P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2;
export const mitte = (P) => {
  let a = 0,
    x = 0,
    z = 0;
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length],
      k = p[0] * q[1] - q[0] * p[1];
    a += k;
    x += (p[0] + q[0]) * k;
    z += (p[1] + q[1]) * k;
  });
  return Math.abs(a) < 0.01 ? [P[0][0], P[0][1]] : [x / (3 * a), z / (3 * a)];
};
// Vieleck um d nach außen, spitze Ecken gekappt
export function weiter(P, d) {
  const s = area(P) > 0 ? 1 : -1,
    n = P.length,
    N = (i) => {
      const a = P[(i + n) % n],
        b = P[(i + 1) % n],
        l = hyp(b[0] - a[0], b[1] - a[1]) || 1;
      return [((b[1] - a[1]) / l) * s, (-(b[0] - a[0]) / l) * s];
    };
  return P.map((p, i) => {
    const a = N(i - 1),
      b = N(i),
      x = a[0] + b[0],
      z = a[1] + b[1],
      l = x * x + z * z,
      k = l < 0.7 ? 1.7 / Math.sqrt(l || 1) : 2 / l;
    return [p[0] + x * k * d, p[1] + z * k * d];
  });
}
// Kanten mit Richtung und Normale nach außen
export function kanten(P) {
  const s = area(P) > 0 ? 1 : -1;
  return P.map((a, i) => {
    const b = P[(i + 1) % P.length],
      L = hyp(b[0] - a[0], b[1] - a[1]) || 1e-3,
      tx = (b[0] - a[0]) / L,
      tz = (b[1] - a[1]) / L;
    return { i, a, b, L, tx, tz, nx: tz * s, nz: -tx * s };
  });
}
// so weit ist es von c in Richtung t (0 = +z) bis zum letzten Rand
const strahl = (P, c, t) => {
  const dx = Math.sin(t),
    dz = Math.cos(t);
  let b = 0;
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length],
      ex = q[0] - p[0],
      ez = q[1] - p[1],
      D = dx * ez - dz * ex;
    if (Math.abs(D) < 1e-6) return;
    const u = ((p[0] - c[0]) * ez - (p[1] - c[1]) * ex) / D,
      v = ((p[0] - c[0]) * dz - (p[1] - c[1]) * dx) / D;
    if (u > 0 && v >= 0 && v <= 1) b = Math.max(b, u);
  });
  return b;
};
export const drehung = (a) => a - TAU * Math.round(a / TAU);
// ---------- Festung: Ebenen ----------
export const dicke = (k, n) => (k === n - 1 && n > 1 ? 0.6 : 0.8); // halbe Mauerdicke
const TEIL = { 1: [1], 2: [1, 0.52], 3: [1, 0.69, 0.41], 4: [1, 0.78, 0.56, 0.34] };
export const stufen = (it) => it.lv || (it.r >= 23 ? 4 : it.r >= 15 ? 3 : it.r >= 9.6 ? 2 : 1);
export const welt = (it, u, v) => {
  const c = Math.cos(it.rot || 0),
    s = Math.sin(it.rot || 0);
  return [it.x + u * c + v * s, it.z - u * s + v * c];
};
export const lokal = (it, x, z) => {
  const c = Math.cos(it.rot || 0),
    s = Math.sin(it.rot || 0),
    dx = x - it.x,
    dz = z - it.z;
  return [dx * c - dz * s, dx * s + dz * c];
};
const merk = new Map();
export const memo = (k, f) => {
  let v = merk.get(k);
  if (!v) {
    if (merk.size > 80) merk.clear();
    merk.set(k, (v = f()));
  }
  return v;
};
const formKey = (it) => JSON.stringify([it.x, it.z, it.r, it.rot, it.lv, it.seed, it.hs, it.out, it.iv, it.ig]);
// [{P Mauerlinie, h Höhe über dem Boden, th halbe Dicke, E Kanten}], außen zuerst
export function ebenen(it) {
  if (it.t === 'schloss')
    return memo('se' + JSON.stringify([it.x, it.z, it.r, it.rot, it.seed, it.dh]), () => {
      const P = grund(it).P.map(([u, v]) => welt(it, u, v)),
        h = it.dh ?? 0.75 + (it.seed % 4) * 0.2;
      return [{ P, h, dh: h, k: 0, th: 0.45, c: mitte(P), E: kanten(P) }];
    });
  return memo('e' + formKey(it), () => {
    const R = (...a) => rng(it.seed, ...a),
      q = R(1),
      art = q.i(4), // rund, Sporn, quer, Birne
      stretch = (t) => [1, 0.84 + 0.42 * Math.cos(t) ** 2, 0.82 + 0.42 * Math.sin(t) ** 2, 1 + 0.17 * Math.cos(t)][art],
      stern = (n, r, z, j) =>
        [...Array(n)].map((_, i) => {
          const t = ((i + 0.5 + z.r(-0.24, 0.24)) / n) * TAU;
          return [t, r * z.r(0.87, 1.1) * stretch(t) * (i === j ? 1.14 : 1)];
        }),
      an = (c, l) => l.map(([t, r]) => [c[0] + Math.sin(t) * r, c[1] + Math.cos(t) * r]);
    let A = it.out;
    if (!A) {
      const n = Math.min(q.p([6, 7, 7, 8, 8, 9]), it.r < 9 ? 6 : 9);
      A = an([0, 0], stern(n, it.r, q, q.i(n)));
    }
    const c0 = it.out ? mitte(A) : [0, 0],
      r0 = it.out ? Math.sqrt(Math.abs(area(A)) / PI) : it.r,
      L = [{ P: A }],
      n = stufen(it),
      z = R(2),
      back = z.r(0.3, 0.66),
      lat = z.r(-0.34, 0.34);
    for (let k = 1; k < n; k++) {
      const f = TEIL[n][k],
        w = R(3, k),
        c = [c0[0] + lat * r0 * (1 - f) + (it.iv?.[0] || 0), c0[1] - back * r0 * (1 - f) + (it.iv?.[1] || 0)], // iv, ig: vom Spieler versetzt, siehe burg-hand.js
        out = L[k - 1].P,
        eng = k === n - 1 ? 4.7 : 5.2,
        S = stern(w.p([5, 6, 6, 7]), r0 * f * (it.ig || 1), w, -1);
      let P = an(c, S);
      // überall Platz zur Mauer davor lassen
      for (let g = 0; g < 60; g++) {
        let ok = true;
        P.forEach((p, i) => {
          const m = P[(i + 1) % P.length],
            j = (i + 1) % P.length;
          if (sd(out, ...p) > -eng) {
            S[i][1] *= 0.94;
            ok = false;
          } else if (sd(out, (p[0] + m[0]) / 2, (p[1] + m[1]) / 2) > -eng) {
            S[i][1] *= 0.97;
            S[j][1] *= 0.97;
            ok = false;
          }
        });
        P = an(c, S);
        if (ok) break;
      }
      // zu eng geworden: diese Ebene fällt weg
      if (Math.sqrt(Math.abs(area(P)) / PI) < 4.3) break;
      L.push({ P });
    }
    let h = 0;
    const y = R(4);
    L.forEach((e, k) => {
      const v = k ? y.r(3.1, 4.1) + (k === L.length - 1 ? 0.6 : 0) : y.r(1.2, 2.2);
      e.dh = it.hs?.[k] ?? +v.toFixed(2);
      h += e.dh;
      e.h = h;
      e.k = k;
      e.P = e.P.map(([u, v]) => welt(it, u, v));
      e.th = dicke(k, L.length);
      e.c = mitte(e.P);
      e.E = kanten(e.P);
    });
    return L;
  });
}
// Mauerlinie einer Terrasse
export const geh = (it) => {
  const P = it.pts.map((p) => [p[0], p[1]]);
  if (P.length > 3 && hyp(P[0][0] - P.at(-1)[0], P[0][1] - P.at(-1)[1]) < 0.1) P.pop();
  return P;
};
// ---------- Graben ----------
export const BERME = 3.1; // so weit liegt er vor der Mauer
export const grabenW = (it) => (it.t === 'moat' ? it.w || 5 : it.gw || 5.2);
export function grabenLinie(it) {
  if (it.t === 'moat') return it.pts;
  const P = weiter(ebenen(it)[0].P, BERME + grabenW(it) / 2);
  return [...P, P[0]];
}
export const ringSample = (pts, s = 0.6) => {
  const shut = pts.length > 3 && hyp(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 0.1;
  if (!shut) return sample(pts, s);
  // Naht mitten auf eine Kante, sonst bleibt dort eine harte Ecke stehen
  const m = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2],
    l = sample([m, ...pts.slice(1, -1).map((p) => [p[0], p[1]]), [pts[0][0], pts[0][1]], m], s),
    a = l[1],
    b = l.at(-2),
    h = hyp(a.x - b.x, a.z - b.z) || 1;
  for (const q of [l[0], l.at(-1)]) {
    q.tx = (a.x - b.x) / h;
    q.tz = (a.z - b.z) / h;
  }
  l.shut = true;
  return l;
};
// ---------- Geländeform ----------
export const kasten = (P, m) => {
  const x = P.map((p) => p[0]),
    z = P.map((p) => p[1]);
  return [Math.min(...x) - m, Math.min(...z) - m, Math.max(...x) + m, Math.max(...z) + m];
};
export const formBox = (it) =>
  it.t === 'moat' ? kasten(it.pts, grabenW(it) / 2 + 3) : it.t === 'terr' ? kasten(geh(it), 2) : kasten(ebenen(it)[0].P, it.mo ? BERME * 1.5 + grabenW(it) + 4 : 2);
// Abstand zu einer Linie, in Kästchen vorsortiert
const linie = (l) => {
  const B = [];
  for (let i = 0; i < l.length - 1; i += 8) {
    const s = l.slice(i, i + 9).map((q) => [q.x, q.z]);
    B.push([kasten(s, 0), s]);
  }
  return (x, z, m) => {
    let d = m;
    for (const [b, s] of B) {
      if (x < b[0] - d || x > b[2] + d || z < b[1] - d || z > b[3] + d) continue;
      for (let i = 1; i < s.length; i++) d = Math.min(d, segD(s[i - 1], s[i], x, z));
    }
    return d;
  };
};
// Alles, was andere über die Form wissen müssen. y: Höhen aus fuss()
export function form(it, y) {
  const F = { it, y, E: [], b: formBox(it) };
  if (it.t === 'terr') F.E.push({ P: geh(it), th: 0.45, y: y.hoch, land: 0.9 });
  if (it.t === 'fest') for (const e of ebenen(it)) F.E.push({ P: e.P, th: e.th, y: y.fuss + e.h, land: 2.7, tor: 1 });
  if (it.t === 'schloss') F.E.push({ P: ebenen(it)[0].P, th: 0.45, y: y.fuss + ebenen(it)[0].h, land: 0.9 });
  if (it.t === 'moat' || it.mo) {
    const l = ringSample(grabenLinie(it)),
      nass = (it.t === 'moat' ? it.wa : it.mo) !== 'trocken';
    F.G = { l, w: grabenW(it), nass, yw: nass ? y.wasser : null, d: linie(l), stein: it.uf !== 'gras', tief: 2.3 };
  }
  return F;
}
// Umrisspunkte, an denen der Boden gemessen wird
function messen(it) {
  const o = { rand: [], tief: [] };
  if (it.t !== 'moat') {
    const P = it.t === 'terr' ? geh(it) : ebenen(it)[0].P;
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        n = Math.max(1, Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 2));
      for (let j = 0; j < n; j++) o.rand.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]);
    });
  }
  if (it.t === 'moat' || it.mo) for (const q of ringSample(grabenLinie(it), 1.6)) o.tief.push([q.x, q.z]);
  return o;
}
// Worauf steht die Form? h: Boden ohne sie
export function fuss(it, h) {
  const m = messen(it),
    y = {};
  if (m.rand.length) {
    const l = m.rand.map((p) => Math.max(h(...p), WL + 0.25)),
      av = l.reduce((a, b) => a + b) / l.length,
      mx = Math.max(...l);
    if (it.t === 'terr') y.hoch = Math.max(av + it.h, mx + 0.15);
    else y.fuss = Math.max(av, mx + 0.15 - ebenen(it)[0].h);
  }
  if (m.tief.length) {
    const v = Math.min(...m.tief.map((p) => Math.max(h(...p), WL + 0.4))) - 0.75;
    y.wasser = v < WL + 1 ? WL : v; // wenn es geht mit dem See verbunden, dann fahren dort Boote
  }
  return y;
}
// Höhen formen. each(box, f(Stelle, x, z)) kommt aus land.js
export function formen(F, T, each) {
  if (F.G) {
    const { w, d, yw, stein, tief, nass } = F.G,
      m = w / 2 + (stein ? 0.95 : 1.9);
    each(F.b, (a, x, z) => {
      const v = d(x, z, m);
      if (v >= m) return;
      const bo = nass ? yw - 1.25 : Math.max(T[a] - tief, WL + 0.15),
        q = stein ? clamp((m - v) / 0.7) : smooth(m, w * 0.24, v);
      if (bo < T[a]) T[a] = lerp(T[a], bo, q);
    });
  }
  for (const e of F.E)
    each(kasten(e.P, 1), (a, x, z) => {
      const v = -sd(e.P, x, z) + e.th;
      if (v > 0.35) T[a] = lerp(T[a], e.y + 0.05 * (noise(x * 0.5, z * 0.5) - 0.5) * clamp(v - 2), clamp((v - 0.35) / 0.7));
    });
}
// ---------- Wege über Kanten und Gräben ----------
// Wo ein Weg eine Terrasse erklimmt, wird er zur Rampe oder Treppe, über dem Graben zur Brücke mit Zugbrücke.
// p: abgetastete Wegpunkte, gy Boden, ys Höhen (werden geändert). Liefert Abschnitte [a, b] mit .art für p.br
export function steigen(it, p, gy, ys, forms) {
  const n = p.length,
    out = [];
  if (n < 4) return out;
  const near = forms.filter(({ b }) => p.some((q) => q.x > b[0] && q.x < b[2] && q.z > b[1] && q.z < b[3]));
  if (!near.length) return out;
  const art = new Array(n).fill(0),
    top = new Array(n).fill(null),
    ang = new Array(n), // Angel der Zugbrücke: Ende des Abschnitts, steht dort ein Tor?
    G = [];
  for (const F of near)
    if (F.G) {
      const m = F.G.w / 2 + 1;
      let a = -1;
      for (let i = 0; i <= n; i++) {
        const on = i < n && F.G.d(p[i].x, p[i].z, m) < m;
        if (on && a < 0) a = i;
        if (!on && a >= 0) {
          G.push({ a: Math.max(0, a - 1), b: Math.min(n - 1, i), F, zug: 0 });
          a = -1;
        }
      }
    }
  // Kanten der Ebenen. d: Richtung nach draußen entlang des Wegs
  const K = [];
  for (const F of near)
    for (const e of F.E) {
      let v0 = sd(e.P, p[0].x, p[0].z);
      for (let i = 1; i < n; i++) {
        const v = sd(e.P, p[i].x, p[i].z);
        if (v < 0 !== v0 < 0) K.push({ i, d: v < 0 ? -1 : 1, e, F });
        v0 = v;
      }
    }
  const set = (i, y, k) => {
    if (top[i] === null || y > top[i]) top[i] = y;
    if (!art[i] || k === 'zug') art[i] = k;
  };
  for (const { i, d, e } of K) {
    const s0 = p[i].s,
      steil0 = (it.w || 2) < 1.7 ? STUFE : STEIL;
    // innen bis über die Mauerkrone, dort liegt das Gelände noch schräg
    for (let j = i; j >= 0 && j < n && Math.abs(p[j].s - s0) < 2.6; j -= d) set(j, e.y, 'rampe');
    let flat = e.land;
    const g = G.find((g) => (d > 0 ? g.a >= i - 6 && p[g.a].s - s0 < 5 : g.b <= i + 6 && s0 - p[g.b].s < 5));
    if (g) {
      flat = (e.tor ? e.th + 1.3 : 0.9) + ZUG;
      g.zug = 1;
    }
    // reicht der Platz bis zum Ende des Wegs?
    const end = d > 0 ? p[n - 1].s - s0 : s0 - p[0].s,
      yE = gy[d > 0 ? n - 1 : 0],
      st = Math.max(steil0, Math.min(1.1, (e.y - yE) / Math.max(1, end - flat - 0.6))),
      bank = g && Math.max(gy[d > 0 ? g.b : g.a], WL + 0.3);
    for (let j = i; j >= 0 && j < n; j += d) {
      const s = Math.abs(p[j].s - s0),
        y = e.y - Math.max(0, s - flat) * st,
        im = g && j >= g.a && j <= g.b;
      if (!im && s > flat && y < gy[j] + 0.03) break;
      if (g && s > flat - ZUG && s <= flat) set(j, y, 'zug'), (ang[j] = { ende: d > 0 ? 0 : 1, tor: !!e.tor, id: g.F.it.id });
      else set(j, im ? Math.max(y, bank + 0.06) : y, im ? 'steg' : s > flat - 0.01 && st > 0.5 ? 'stufen' : 'rampe');
    }
  }
  // Graben ohne Mauer: waagerecht hinüber, Zugbrücke auf der Seite des Tors
  for (const g of G) {
    if (g.zug) continue;
    const y = Math.max(gy[g.a], gy[g.b], WL + 0.35) + 0.12,
      L = p[g.b].s - p[g.a].s,
      inner = seite(g.F, p[g.a], p[g.b]);
    for (let i = g.a; i <= g.b; i++) {
      const u = inner > 0 ? p[g.b].s - p[i].s : p[i].s - p[g.a].s;
      const zug = u > 0.9 && u < 0.9 + Math.min(ZUG, L - 1.8);
      set(i, y, zug ? 'zug' : 'steg');
      if (zug) ang[i] = { ende: inner > 0 ? 1 : 0, tor: false, id: g.F.it.id };
    }
    for (const [k, d] of [[g.a, -1], [g.b, 1]])
      for (let i = k; i >= 0 && i < n; i += d) {
        const v = y - Math.abs(p[i].s - p[k].s) * 0.3;
        if (v < gy[i] + 0.03) break;
        set(i, v, 'rampe');
      }
    g.frei = inner;
  }
  for (let i = 0; i < n; i++) {
    if (top[i] === null) continue;
    let j = i;
    while (j < n - 1 && top[j + 1] !== null && art[j + 1] === art[i]) j++;
    for (let k = i; k <= j; k++) ys[k] = top[k];
    // Nachbarstücke stoßen aneinander
    const b = [i, top[j + 1] != null ? j + 1 : j];
    b.art = art[i];
    b.angel = ang[i];
    if (b[1] > b[0]) out.push(b);
    i = j;
  }
  return out;
}
// Auf welcher Seite des Grabens liegt das Geschützte? 1: am Ende des Wegs
const seite = (F, a, b) => {
  if (F.G.l.shut) {
    F.G.P ??= F.G.l.map((q) => [q.x, q.z]);
    return sd(F.G.P, b.x, b.z) < sd(F.G.P, a.x, a.z) ? 1 : -1;
  }
  const m = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 },
    q = F.G.l.reduce((k, q) => (hyp(q.x - m.x, q.z - m.z) < hyp(k.x - m.x, k.z - m.z) ? q : k));
  return ((b.x - a.x) * -q.tz + (b.z - a.z) * q.tx) * (F.it.dreh ? -1 : 1) < 0 ? 1 : -1;
};
// ---------- Tore und der Weg nach oben ----------
export const punkt = (e, u) => [e.a[0] + e.tx * u, e.a[1] + e.tz * u];
const RW = 2.4;
// Weg von draußen durch alle Tore bis zum Bergfried. strassen: Wege der Leute (abgetastet)
export function aufgang(it, strassen) {
  const L = ebenen(it),
    R = rng(it.seed, 11),
    n = L.length,
    pts = [],
    tore = [];
  let g = null,
    fremd = false;
  // Kreuzt eine Straße die äußere Mauer, ist dort das Tor
  for (const w of strassen)
    for (let i = 1; i < w.pts.length && !g; i++) {
      const a = w.pts[i - 1],
        b = w.pts[i],
        va = sd(L[0].P, a.x, a.z),
        vb = sd(L[0].P, b.x, b.z);
      if (va < 0 === vb < 0) continue;
      const t = va / (va - vb),
        x = lerp(a.x, b.x, t),
        z = lerp(a.z, b.z, t),
        e = L[0].E.reduce((m, e) => (segD(e.a, e.b, x, z) < segD(m.a, m.b, x, z) ? e : m));
      g = { e, u: clamp((x - e.a[0]) * e.tx + (z - e.a[1]) * e.tz, 0, e.L) };
      fremd = true;
    }
  if (!g) {
    // sonst die Kante, die am besten in die gewünschte Richtung schaut
    const t = (it.rot || 0) + (it.ga || 0),
      dx = Math.sin(t),
      dz = Math.cos(t),
      f = (e) => e.nx * dx + e.nz * dz + Math.min(0, e.L - 7) * 0.2,
      e = L[0].E.reduce((m, e) => (f(e) > f(m) ? e : m)),
      D = Math.max(0.2, dx * e.nx + dz * e.nz),
      k = ((e.a[0] - L[0].c[0]) * e.nx + (e.a[1] - L[0].c[1]) * e.nz) / D,
      x = L[0].c[0] + dx * k,
      z = L[0].c[1] + dz * k,
      m = Math.min(5, e.L / 2);
    g = { e, u: clamp((x - e.a[0]) * e.tx + (z - e.a[1]) * e.tz, m, e.L - m) };
  }
  const rein = (g, l) => {
    const p = punkt(g.e, g.u);
    return [p[0] - g.e.nx * l, p[1] - g.e.nz * l];
  };
  let q = punkt(g.e, g.u);
  tore.push({ x: q[0], z: q[1], nx: g.e.nx, nz: g.e.nz, k: 0 });
  if (!fremd) {
    // Zufahrt, wenn möglich bis zur nächsten Straße
    const h = Math.max(1.4, L[0].dh),
      vor = it.mo ? BERME * 1.2 + grabenW(it) + 3.4 : 3.4 + h / STEIL,
      a = rein(g, -vor);
    let b = null;
    for (const w of strassen)
      for (const s of w.pts) {
        const d = hyp(s.x - a[0], s.z - a[1]),
          f = (s.x - q[0]) * g.e.nx + (s.z - q[1]) * g.e.nz;
        if (f > 5 && d < (b?.d ?? 17) && sd(L[0].P, s.x, s.z) > 5) b = { d, s };
      }
    if (!b) pts.push(rein(g, -vor - 2.6));
    else if (b.d > 0.8) pts.push([b.s.x, b.s.z]);
    pts.push([...a, 1], [...q, 1]);
  }
  pts.push([...rein(g, 3.2), 1]);
  for (let k = 1; k < n; k++) {
    const A = L[k - 1],
      B = L[k],
      t0 = Math.atan2(q[0] - B.c[0], q[1] - B.c[1]);
    let best = null;
    for (const e of B.E)
      for (const f of [0.5, 0.36, 0.64]) {
        const u = e.L * f;
        if (Math.min(u, e.L - u) < 2.4) continue;
        const p = punkt(e, u),
          want = Math.min(2.6, 1.15 + k * 0.4 + (it.seed % 5) * 0.2),
          dt = Math.abs(drehung(Math.atan2(e.nx, e.nz) - t0));
        for (const m of [1, -1, 0]) {
          const lg = 2.7 + B.dh / STEIL,
            o = m ? 3.5 : lg + 0.4,
            a = [p[0] + e.nx * o, p[1] + e.nz * o],
            r = Math.max(2, lg - o + 0.8),
            c = m ? [a[0] + e.tx * m * r, a[1] + e.tz * m * r] : a,
            v = Math.max(...[a, c, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]].map((p) => Math.max(sd(A.P, ...p) + A.th + 1.7, 2.2 - sd(B.P, ...p)))),
            wa = Math.atan2(a[0] - B.c[0], a[1] - B.c[1]);
          let s = Math.max(0, v) * 6 + Math.abs(dt - want) + (f === 0.5 ? 0 : 0.1) + (m ? 0 : 0.15) + Math.max(0, 8 - e.L) * 0.2;
          // die Rampe kommt dem Weg entgegen
          if (m && drehung(Math.atan2(c[0] - B.c[0], c[1] - B.c[1]) - wa) * drehung(t0 - wa) < 0) s += 0.5;
          if (!best || s < best.s) best = { s, e, u, a, c, m };
        }
      }
    if (!best) break;
    // im Hof außen herum bis zum Fuß der Rampe
    const c = best.c,
      I = pts.at(-1),
      ti = Math.atan2(I[0] - B.c[0], I[1] - B.c[1]),
      D = drehung(Math.atan2(c[0] - B.c[0], c[1] - B.c[1]) - ti),
      m = Math.floor(Math.abs(D) / 0.42);
    for (let j = 1; j <= m; j++) {
      const t = ti + (D * j) / (m + 1),
        r = lerp(strahl(B.P, B.c, t) + B.th, strahl(A.P, B.c, t) - A.th, 0.5) + R.r(-0.3, 0.3);
      pts.push([B.c[0] + Math.sin(t) * r, B.c[1] + Math.cos(t) * r]);
    }
    if (best.m) pts.push([...c]);
    pts.push([...best.a, 1]);
    g = best;
    q = punkt(g.e, g.u);
    tore.push({ x: q[0], z: q[1], nx: g.e.nx, nz: g.e.nz, k });
    pts.push([...q, 1], [...rein(g, 2.6), 1]);
  }
  return { pts, tore, w: RW, fremd, g };
}
// Verbauter Boden: hier wachsen keine Bäume
export const imBau = (F, x, z, m = 0) => {
  const b = F.b;
  if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) return false;
  if (F.G && F.G.d(x, z, F.G.w / 2 + 1.1 + m) < F.G.w / 2 + 1 + m) return true;
  return F.it.t === 'fest' || F.it.t === 'schloss' ? sd(F.E[0].P, x, z) < 1.4 + m : F.E.some((e) => Math.abs(sd(e.P, x, z)) < 1.5 + m);
};
// ---------- Schloss: Grundriss ----------
const f2 = (v) => +v.toFixed(2);
export const stock = (it) => it.h || (it.r > 17 ? 3 : 2) + (it.seed % 5 === 0 ? 1 : 0);
// Geschosse: unten niedrig, darüber das hohe Hauptgeschoss mit dem Saal
export const GH = [3.1, 3.9, 3, 2.8, 2.7],
  hoch = (n) => GH.slice(0, n).reduce((a, b) => a + b, 0);
// {P Umriss, D, fl Flügel, tu Türme, ga Garten, typ, weg} in eigenen Koordinaten, +v ist vorn
export function grund(it) {
  return memo('sg' + JSON.stringify([it.r, it.seed, it.h, it.gar, it.ka, it.out]), () => {
    const q = rng(it.seed, 1),
      r = it.r,
      h = stock(it),
      a = r * q.r(0.94, 1.06),
      b = r * q.r(0.94, 1.06),
      c = q.is(0.7) ? Math.min(q.r(1.6, 3.4), r * 0.3) : 0,
      U = c ? [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]] : [[-a, -b], [a, -b], [a, b], [-a, b]],
      fl = [],
      tu = [];
    let [x0, x1, z0, z1] = [-a + 2.3, a - 2.3, -b + 2.3, b - 4.4],
      ga = null;
    const wo = q.p(['hinten', 'hinten', 'links', 'rechts']);
    if (it.gar !== 0 && r > 8.4) {
      if (wo === 'hinten') {
        const d = clamp((z1 - z0) * 0.37, 5.5, 14);
        if (z1 - z0 - d > 8.5) {
          ga = { x: 0, z: z0 + d / 2 - 0.5, w: x1 - x0, d: d - 1 };
          z0 += d + 0.8;
        }
      } else {
        const w = clamp((x1 - x0) * 0.35, 5.5, 13),
          s = wo === 'links' ? -1 : 1;
        if (x1 - x0 - w > 10) {
          ga = { x: s < 0 ? x0 + w / 2 - 0.5 : x1 - w / 2 + 0.5, z: (z0 + b - 2.3) / 2, w: w - 1, d: b - 2.3 - z0 };
          if (s < 0) x0 += w + 0.8;
          else x1 -= w + 0.8;
        }
      }
    }
    const zw = x1 - x0,
      zd = z1 - z0,
      D = f2(clamp(Math.min(zw, zd) * 0.3, 4.3, 6.6)),
      mx = (x0 + x1) / 2,
      kann = ['lust'];
    if (zw > 2 * D + 2 && zd > D + 3.4) kann.push('T', 'L');
    if (zw > 2 * D + 5.4 && zd > D + 5) kann.push('U');
    if (zw > 2 * D + 5.4 && zd > 2 * D + 5.6) kann.push('vier', 'vier');
    const typ = kann.length === 1 ? 'lust' : q.p(kann.slice(-3)),
      rs = clamp(D * 0.33, 1.45, 2.1),
      flg = (x, z, L, d, rot, n, o = {}) => {
        const w = { x, z, L: f2(L), D: f2(d), rot, n, H: f2(hoch(n)), ...o };
        fl.push(w);
        return w;
      },
      turm = (x, z, R, H, o = {}) => tu.push({ x, z, R: f2(R), H: f2(H), ...o });
    let tuer = null, // Ziel des Wegs
      hof = null,
      ecken = [];
    if (typ === 'lust') {
      const L = Math.min(zw - 1, Math.max(8, r * 1.4)),
        d = clamp(zd * 0.6, 4.6, 7),
        z = z0 + d / 2 + Math.max(0, zd - d) * 0.35,
        s = q.is(0.5) ? 1 : -1;
      const w = flg(mx, z, L, d, 0, h, { zw: q.is(0.7) ? 1 : 0, er: -s });
      turm(mx + s * L * 0.2, z + d / 2 + rs * 0.35, rs, w.H + q.r(2.4, 4.4), { ty: 'treppe' });
      w.tuer = f2(L / 2 - s * L * 0.08);
      tuer = [mx - s * L * 0.08, z + d / 2];
      ecken = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [mx + (i * L) / 2, z + (j * d) / 2, w.H]);
    } else {
      const s = q.is(0.5) ? 1 : -1,
        cz = z0 + D / 2,
        co = flg(mx, cz, zw, D, 0, h, { zw: 1, haupt: 1 }),
        vz = typ === 'vier' ? z1 - D * 0.43 : z1,
        n2 = [Math.max(1, h - q.i(2)), Math.max(1, h - q.i(2))],
        kap = it.ka !== 0 && (typ === 'U' || typ === 'vier') && zd > D + 6.5 && (it.ka || q.is(0.65)) ? (q.is(0.5) ? 1 : -1) : 0,
        lau = q.i(3);
      ecken.push([x0, z0, co.H], [x1, z0, co.H]);
      if (typ === 'T') {
        const l = D / 2 + clamp(zd - D, 2.4, 4.2),
          B = clamp(D * 0.95, 4.4, 6);
        flg(mx, cz + l / 2, l, B, PI / 2, Math.min(5, h + (q.is(0.4) ? 1 : 0)), { ris: 1, er: 3 });
        turm(mx + s * (B / 2 + rs * 0.55), z0 + D + rs * 0.5, rs, co.H + q.r(3, 5.5), { ty: 'treppe' });
        tuer = [mx, cz + l];
        fl[1].tuer = f2(B / 2);
        ecken.push([x0, z0 + D, co.H], [x1, z0 + D, co.H]);
      } else {
        for (const [i, e] of [[0, -1], [1, 1]]) {
          if (typ === 'L' && e !== s) continue;
          const x = e < 0 ? x0 + D / 2 : x1 - D / 2,
            l = vz - cz;
          if (kap === e) {
            flg(x, z0 + D + (vz - z0 - D) / 2 - 0.4, vz - z0 - D + 0.4 + (typ === 'vier' ? 0 : -0.6), D * 0.94, PI / 2, 2, { kap: 1 });
            continue;
          }
          const w = flg(x, cz + l / 2, l, D, PI / 2, n2[i], { zw: typ === 'U' && q.is(0.4) ? 1 : 0, er: typ !== 'vier' && q.is(0.75) ? 3 : 0, st: 1 });
          if (lau === 1 && !kap) w.lau = e < 0 ? 0 : 2;
          if (typ !== 'vier') ecken.push([e < 0 ? x0 : x1, z1, w.H]);
        }
        const t = typ === 'L' ? s : kap ? -kap : s;
        turm(t < 0 ? x0 + D + rs * 0.5 : x1 - D - rs * 0.5, z0 + D + rs * 0.5, rs, co.H + q.r(3, 6), { ty: 'treppe' });
        if (lau !== 1 || kap) co.lau = 0;
        const hx0 = x0 + (typ === 'L' && s > 0 ? 0 : D),
          hx1 = x1 - (typ === 'L' && s < 0 ? 0 : D);
        hof = { x: (hx0 + hx1) / 2, z: (z0 + D + vz - (typ === 'vier' ? D * 0.43 : 0)) / 2, w: hx1 - hx0, d: vz - z0 - D - (typ === 'vier' ? D * 0.43 : 0) };
        tuer = [clamp(mx - t * 1, hx0 + 2, hx1 - 2), z0 + D];
        co.tuer = f2(tuer[0] - x0);
        if (typ === 'vier') {
          flg(mx, vz, zw, D * 0.86, 0, clamp(h, 1, 2), { tor: 1, zw: 2 });
          ecken.push([x0, z1, hoch(clamp(h, 1, 2))], [x1, z1, hoch(clamp(h, 1, 2))]);
        }
      }
    }
    // Ecktürme, einer davon der hohe
    const z = q.i(ecken.length),
      ed = q.p([0, 0, 8, 8, 4]);
    ecken.forEach(([x, v, H], i) => {
      const m = i === z && typ !== 'lust';
      if (!m && !q.is(typ === 'lust' ? 0.8 : 0.72)) return;
      const R = clamp(D * 0.24, 1, 1.6) * q.r(0.9, 1.15) * (m ? 1.4 : 1);
      turm(x, v, R, H + (m ? q.r(4.5, 7.5) : q.r(0.6, 2.8)), { ty: m ? 'haupt' : 'eck', ed });
    });
    const Z = { x0, x1, z0, z1, b };
    const weg = tuer && [[tuer[0], b - 3.2], ...(typ === 'vier' ? [[mx, b - 3.6], [mx, z1 - D - 1]] : []), [tuer[0], tuer[1] + (typ === 'vier' || typ === 'U' || typ === 'L' ? 1.2 : 1.4)]];
    if (weg && typ === 'vier') weg.shift();
    return { P: U, a, b, D, fl, tu, ga, typ, h, Z, hof, weg };
  });
}
