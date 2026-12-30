// Detailmodus: die Treppe, die man an den Wänden entlang zieht. Den Weg mit allen Tritten rechnet treppenzug-weg.js aus,
// hier wird er gebaut: Tritte, Wangen, Geländer, Pfosten, Streben, Bögen und oben eine Tür. Die Bedienung steht in treppenzug-hand.js.
// Alles ist in den Achsen des Gebäudes gemessen: [x, z] im Grundriss, y über seinem Ursprung.
import { zutat, P, Frame, G, rng, lerp, clamp, vary, hyp, mal, IRON, GOLD, stoneC, holz, steinig, hlaterne } from './zutat-teile.js';
import { plan, verteile, stuecke, stelle, ABSATZ, lokal } from './treppenzug-weg.js';
import { strahl, hin } from './zutat-ort.js';
const add = (p, d, t) => [p[0] + d[0] * t, p[1] + d[1] * t],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1],
  eins = (v) => ((l) => [v[0] / l, v[1] / l])(hyp(...v) || 1),
  mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)],
  weit = (a, b) => hyp(a[0] - b[0], a[1] - b[1]);
let jetzt = null; // Plan der Treppe, die gerade gebaut wird, ohne ihn eine Probe für Bilder und Maße
// ---------- Körper aus Grundrissen ----------
const pt = (f, p, y) => f.p(p[0], y, p[1]);
// Platte über einem gewölbten Vieleck
function platte(g, f, l, y0, y1, c) {
  for (let i = 1; i < l.length - 1; i += 2) {
    const q = [l[0], l[i], l[i + 1], l[i + 2] || l[i + 1]];
    g.hex8([...q.map((p) => pt(f, p, y0)), ...q.map((p) => pt(f, p, y1))], typeof c === 'function' ? c() : c);
  }
}
// Vieleck in Streifen quer zu d, w breit
function streifen(l, d, w, fn) {
  const t = l.map((p) => dot(p, d)),
    a = Math.min(...t),
    b = Math.max(...t),
    n = Math.max(1, Math.round((b - a) / w)),
    teil = (l, k, e) => {
      const o = [];
      l.forEach((p, i) => {
        const q = l[(i + 1) % l.length],
          u = (dot(p, d) - k) * e,
          v = (dot(q, d) - k) * e;
        if (u >= -1e-9) o.push(p);
        if (u * v < -1e-12) o.push(mix(p, q, u / (u - v)));
      });
      return o;
    };
  for (let i = 0; i < n; i++) {
    let o = l;
    if (i) o = teil(o, lerp(a, b, i / n) + 0.004, 1);
    if (i < n - 1) o = teil(o, lerp(a, b, (i + 1) / n) - 0.004, -1);
    if (o.length > 2) fn(o, i);
  }
}
// Linie aus Knoten [x, z, y]. Punkte seitlich um o verschoben, an Knicken auf Gehrung
function neben(L, o) {
  return L.map((p, i) => {
    const a = L[i - 1],
      b = L[i + 1],
      n = (a, b) => ((u) => [-u[1], u[0]])(eins([b[0] - a[0], b[1] - a[1]])),
      m = a && b ? [n(a, p), n(p, b)] : [a ? n(a, p) : n(p, b)];
    if (m.length < 2) return add(p, m[0], o);
    const k = Math.max(0.3, 1 + dot(m[0], m[1]));
    return add(p, [m[0][0] + m[1][0], m[0][1] + m[1][1]], o / k);
  });
}
// Balken entlang der Linie L, Mitte um o verschoben, halb so breit wie 2 b, von y + h0 bis y + h1
function band(g, f, L, o, b, h0, h1, c) {
  const A = neben(L, o - b),
    B = neben(L, o + b);
  for (let i = 0; i < L.length - 1; i++) {
    if (weit(L[i], L[i + 1]) < 0.02) continue;
    const y = L[i][2],
      z = L[i + 1][2];
    g.hex8([pt(f, A[i], y + h0), pt(f, B[i], y + h0), pt(f, B[i], y + h1), pt(f, A[i], y + h1), pt(f, A[i + 1], z + h0), pt(f, B[i + 1], z + h0), pt(f, B[i + 1], z + h1), pt(f, A[i + 1], z + h1)], c());
  }
}
const pfahl = (g, f, p, d, y0, y1, b, c) => {
  const n = [-d[1], d[0]],
    q = [[-b, -b], [b, -b], [b, b], [-b, b]].map(([u, v]) => add(add(p, d, u), n, v));
  platte(g, f, q, y0, y1, c);
};
// Schräger Balken von [x, z, y] nach [x, z, y]
function schraeg(g, f, a, b, w, c) {
  const A = pt(f, a, a[2]),
    B = pt(f, b, b[2]),
    d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
    h = hyp(d[0], d[2]),
    l = hyp(h, d[1]) || 1,
    s = h < 0.01 ? [1, 0, 0] : [d[2] / h, 0, -d[0] / h],
    o = [(-d[0] * d[1]) / (h || 1) / l, h / l, (-d[2] * d[1]) / (h || 1) / l],
    e = (P, i, j) => P.map((v, k) => v + s[k] * w * i + o[k] * w * j);
  g.hex8([e(A, -1, -1), e(A, 1, -1), e(A, 1, 1), e(A, -1, 1), e(B, -1, -1), e(B, 1, -1), e(B, 1, 1), e(B, -1, 1)], c);
}
// ---------- Aus dem Plan ----------
// Knoten der Außenkante mit der Höhe des Laufs. Gerades wird zusammengefasst. knick: hier steht ein Pfosten
function kante(pl, seite) {
  const L = [],
    rein = (p, y) => {
      const a = L.at(-1),
        b = L.at(-2),
        n = [p[0], p[1], y];
      if (a && weit(a, p) < 0.02) return void (a[2] = Math.max(a[2], y));
      if (b) {
        const u = eins([a[0] - b[0], a[1] - b[1]]),
          v = eins([p[0] - a[0], p[1] - a[1]]),
          s = (a[2] - b[2]) / (weit(a, b) || 1),
          t = (y - a[2]) / (weit(a, p) || 1);
        if (dot(u, v) > 0.9999 && Math.abs(s - t) < 0.03) L.pop();
      }
      L.push(n);
    };
  for (const t of pl.T) {
    const l = t[seite],
      y0 = t.eben ? t.y : t.y - pl.hs;
    l.forEach((p, i) => rein(p, lerp(y0, t.y, l.length > 1 ? i / (l.length - 1) : 1)));
  }
  return L;
}
// Meter entlang der Linie, dazu Stellen im Abstand
const punktAuf = (L, s) => {
  for (let i = 0; i < L.length - 1; i++) {
    const l = weit(L[i], L[i + 1]);
    if (s <= l || i === L.length - 2) {
      const t = clamp(s / (l || 1));
      return { p: mix(L[i], L[i + 1], t), y: lerp(L[i][2], L[i + 1][2], t), u: eins([L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]]) };
    }
    s -= l;
  }
};
const laenge = (L) => L.reduce((s, p, i) => s + (i ? weit(p, L[i - 1]) : 0), 0);
// Tritte bis an die wirkliche Wand verlängern
function anWand(pl, z) {
  let d0 = 0.06;
  const alle = pl.T.map((t) => {
    const l = [];
    for (const [i, n] of t.in.length > 1 ? [[0, t.n0], [t.in.length - 1, t.n1]] : [[0, eins([t.n0[0] + t.n1[0], t.n0[1] + t.n1[1]])]])
      for (const h of [-0.12, -0.03]) {
        const d = pl.wand(t.in[i], n, t.y + h);
        if (d !== null) l.push(d);
      }
    return l.length ? Math.max(...l) : null;
  });
  pl.T.forEach((t, i) => {
    let d = alle[i];
    if (d === null || t.ecke) for (let k = 1; k < 4 && d === null; k++) d = alle[i - k] ?? alle[i + k] ?? null;
    d = d === null ? d0 : clamp(d + 0.07, 0.05, 1.25);
    d0 = d;
    t.d = d;
    const nm = eins([t.n0[0] + t.n1[0], t.n0[1] + t.n1[1]]);
    if (t.in.length === 1) t.tief = [add(t.in[0], nm, -d * 1.3)];
    else if (t.in.length === 2) t.tief = [add(t.in[0], t.n0, -d), add(t.in[1], t.n1, -d)];
    else t.tief = [add(t.in[0], t.n0, -d), add(add(t.in[1], t.n0, -d), t.n1, -d), add(t.in[2], t.n1, -d)];
    t.poly = [...t.tief, ...[...t.aus].reverse()];
  });
}
// ---------- Holz ----------
function holzbau(z, f, pl, streben) {
  const { g, r, S } = z,
    A = kante(pl, 'aus'),
    I = kante(pl, 'in'),
    // bunt gestrichen ist an Steinhäusern oft nur die Tür: das Gerüst bleibt aus dunklem Holz
    holzton = S.tc[2] > S.tc[0] * 0.9 ? P.PAL.timber[1] : S.tc,
    tc = () => vary(r, holzton, 0.1),
    wc = () => vary(r, S.wc, 0.14),
    gel = z.R(31).i(3),
    H = (p) => pl.boden(p);
  holz(g, () => {
    for (const t of pl.T) {
      if (t.eben) {
        const u = eins([-(t.n0[1] + t.n1[1]), t.n0[0] + t.n1[0]]);
        streifen(t.poly, u, 0.21, (l) => platte(g, f, l, t.y - 0.055, t.y - r() * 0.006, wc()));
      } else platte(g, f, t.poly, t.y - 0.055, t.y, wc());
    }
    band(g, f, A, -pl.li * 0.045, 0.045, -0.23, 0.1, tc);
    band(g, f, I, pl.li * 0.06, 0.045, -0.23, 0.02, tc);
    // Geländer, am Ende um den Absatz herum zur Wand
    const R = gelaender(pl, A);
    const o = -pl.li * 0.07;
    band(g, f, R, o, 0.05, 0.93, 1.02, tc);
    if (gel !== 1) band(g, f, R, o, 0.028, 0.5, 0.58, tc);
    const L = laenge(R),
      N = neben(R, o);
    N.forEach((p, i) => p.push(R[i][2]));
    if (gel === 1) for (let s = 0.12; s < L; s += 0.19) ((q) => pfahl(g, f, q.p, q.u, q.y + 0.08, q.y + 0.95, 0.018, vary(r, S.wc, 0.1)))(punktAuf(N, s));
    // Pfosten an Knicken und dazwischen
    const st = [];
    let s = 0;
    N.forEach((p, i) => {
      if (i) {
        const l = weit(p, N[i - 1]),
          m = Math.floor(l / 1.5);
        for (let k = 1; k <= m; k++) if (l - (k * l) / (m + 1) > 0.3) st.push([mix(N[i - 1], p, k / (m + 1)), lerp(N[i - 1][2], p[2], k / (m + 1)), 0]);
        s += l;
      }
      const l = [N[i - 1], N[i + 1]].filter(Boolean).map((q) => weit(p, q));
      if (Math.min(...l) > 0.55 || i === 0 || i === N.length - 1) st.push([p, p[2], 1]);
    });
    // auf runden Türmen sind die Stücke kurz: alle anderthalb Meter einer
    const da = [];
    for (const e of st) if (!da.some((q) => weit(q[0], e[0]) < 0.35)) da.push(e);
    for (let t = 0; t < s; t += 0.3) ((q) => !da.some((e) => weit(e[0], q.p) < 1.35) && da.push([q.p, q.y, 1]))(punktAuf(N, t));
    const nah = (p) => pl.T.reduce((b, t) => ((d) => (d < b[0] ? [d, t] : b))(weit(mix(t.aus[0], t.aus.at(-1), 0.5), p)), [1e9, null])[1];
    for (const [p, y, fest] of da) {
      const h = H(p),
        t = nah(p),
        n = eins([t.n0[0] + t.n1[0], t.n0[1] + t.n1[1]]),
        wand = t.tief.some((q) => weit(q, p) < 0.3);
      if (wand) continue;
      const hoch = y - h,
        steht = !wand && (hoch < 0.7 || !streben) && (fest || hoch < 2.6);
      pfahl(g, f, p, n, steht ? h - 0.3 : y - 0.3, y + 1.07, 0.06, tc());
      if (hoch < 0.7) continue;
      const innen = [...add(p, n, -(pl.B + t.d - 0.02)), 0];
      if (streben) {
        // Strebe zur Wand, unten ein Klotz
        const tief = Math.max(y - 1.15, h + 0.1);
        schraeg(g, f, [...innen.slice(0, 2), tief], [...add(p, n, -0.02), y - 0.2], 0.06, tc());
        schraeg(g, f, [...innen.slice(0, 2), y - 0.17], [...add(p, n, 0.08), y - 0.17], 0.055, tc());
        pfahl(g, f, add(innen, n, 0.04), n, tief - 0.18, tief + 0.14, 0.09, tc());
      } else if (steht && hoch > 1.3) {
        // Kopfbänder
        schraeg(g, f, [...p, y - 0.85], [...add(p, n, -0.6), y - 0.2], 0.045, tc());
        for (const e of [-1, 1]) {
          const u = [-n[1] * e, n[0] * e],
            q = add(p, u, 0.55),
            k = nah(q);
          if (weit(mix(k.aus[0], k.aus.at(-1), 0.5), q) < 0.4) schraeg(g, f, [...p, y - 0.9], [...q, Math.min(k.y, y + 0.6) - 0.28], 0.045, tc());
        }
      }
    }
  });
}
// Außenkante samt den offenen Enden bis zur Wand
function gelaender(pl, A) {
  const l = [...A.map((p) => [...p])],
    e = pl.T.at(-1),
    a = pl.T[0];
  // die Stirnseite des oberen Absatzes, an der Wand bleibt eine Handbreit
  if (!(pl.x & 1)) l.push([...mix(e.aus.at(-1), e.tief.at(-1), 0.97), e.y]);
  if (pl.u && !(pl.x & 2)) l.unshift([...mix(a.aus[0], a.tief[0], 0.97), a.y]);
  return l;
}
// ---------- Stein ----------
function steinbau(z, f, pl, art) {
  const { g, r, S } = z,
    A = kante(pl, 'aus'),
    lt = (k = 0.45) => stoneC(r, S.lt, k),
    krag = art === 'krag',
    R = gelaender(pl, A),
    L = laenge(R),
    li = pl.li;
  // Tritte und Platten, außen etwas über die Mauer
  steinig(g, () => {
    for (const t of pl.T) {
      const n0 = t.aus.length > 2 || t.ecke ? eins([t.n0[0] + t.n1[0], t.n0[1] + t.n1[1]]) : null,
        aus = t.aus.map((p, i) => add(p, n0 || (i ? t.n1 : t.n0), 0.05)),
        poly = [...t.tief, ...aus.reverse()];
      if (t.eben) {
        const u = eins([-(t.n0[1] + t.n1[1]), t.n0[0] + t.n1[0]]);
        streifen(poly, u, 0.55, (l) => platte(g, f, l, t.y - 0.17, t.y - r() * 0.008, lt()));
      } else platte(g, f, poly, t.y - (krag ? 0.24 : pl.hs + 0.12), t.y - r() * 0.006, lt());
    }
  });
  if (krag) kragsteine(z, f, pl, lt);
  else mauern(z, f, pl, R, art, lt);
  // Geländer
  const N = neben(R, -li * (krag ? 0.06 : 0.13));
  N.forEach((p, i) => p.push(R[i][2]));
  if (krag) {
    const c = () => IRON;
    band(g, f, N, 0, 0.022, 0.98, 1.02, c);
    band(g, f, N, 0, 0.014, 0.24, 0.27, c);
    const n = Math.max(1, Math.round(L / 0.17));
    for (let i = 0; i <= n; i++) {
      const q = punktAuf(N, (i / n) * L),
        dick = i % 8 === 0 || i === n;
      pfahl(g, f, q.p, q.u, q.y - 0.02, q.y + (dick ? 1.08 : 0.99), dick ? 0.022 : 0.011, IRON);
      if (dick) g.sphere(pt(f, q.p, q.y + 1.12), 0.045, 0.05, 0.045, GOLD, 0, 7, 5);
    }
    return;
  }
  steinig(g, () => {
    if (art === 'bogen') {
      band(g, f, N, 0, 0.1, 0, 0.14, lt);
      band(g, f, N, 0, 0.13, 0.78, 0.91, lt);
      const n = Math.max(1, Math.round(L / 0.3)),
        rund = z.R(33).is(0.5);
      for (let i = 0; i < n; i++) {
        const q = punktAuf(N, ((i + 0.5) / n) * L),
          c = vary(r, S.lt, 0.06),
          m = { at: (u, v, o) => pt(f, add(add(q.p, q.u, u), [-q.u[1], q.u[0]], o), q.y + v) };
        if (rund) for (const [b0, b1, v0, v1] of [[0.045, 0.085, 0.1, 0.36], [0.085, 0.04, 0.36, 0.68], [0.04, 0.07, 0.68, 0.8]]) g.hq(m, -b0, b0, -b1, b1, v0, v1, -0.06, 0.06, c);
        else g.hx(m, -0.055, 0.055, 0.1, 0.8, -0.055, 0.055, c);
      }
    } else band(g, f, N, 0, 0.15, 0.82, 0.93, lt);
    // Pfeiler an Ecken und Enden
    const E = N.filter((p, i) => {
      const a = N[i - 1],
        b = N[i + 1];
      return !a || !b || dot(eins([p[0] - a[0], p[1] - a[1]]), eins([b[0] - p[0], b[1] - p[1]])) < 0.75;
    });
    E.forEach((p, i) => {
      if (i === E.length - 1 && !(pl.x & 1)) return;
      if (i === 0 && pl.u && !(pl.x & 2)) return;
      const d = eins([N[1][0] - N[0][0], N[1][1] - N[0][1]]);
      pfahl(g, f, p, d, p[2] - 0.3, p[2] + 1.0, 0.16, lt(0.3));
      pfahl(g, f, p, d, p[2] + 1.0, p[2] + 1.08, 0.2, lt(0.3));
      if (z.R(34).is(0.6)) g.sphere(pt(f, p, p[2] + 1.2), 0.13, 0.14, 0.13, S.lt, 0, 9, 6);
    });
  });
}
// Kragsteine: unter jedem Tritt ein Stein aus der Wand, unter Absätzen eine Reihe
function kragsteine(z, f, pl, lt) {
  const { g } = z,
    eine = (p, n, y, l) => {
      const u = [-n[1], n[0]],
        m = { at: (a, v, o) => pt(f, add(add(p, u, a), n, o), y + v) };
      g.hq(m, -0.11, 0.11, -0.12, 0.12, -0.5, -0.36, -0.02, l * 0.4, lt());
      g.hq(m, -0.12, 0.12, -0.13, 0.13, -0.36, -0.2, -0.02, l * 0.72, lt());
    };
  steinig(g, () => {
    let war = null;
    for (const t of pl.T) {
      if (t.y - pl.boden(mix(t.in[0], t.aus[0], 0.4)) < 0.35) continue;
      const n = eins([t.n0[0] + t.n1[0], t.n0[1] + t.n1[1]]),
        b = weit(t.aus[0], t.aus.at(-1)),
        m = t.eben ? Math.max(1, Math.round(b / 0.55)) : 1;
      if (t.in.length === 1) {
        eine(t.tief[0], n, t.y, pl.B + t.d);
        continue;
      }
      for (let i = 0; i < m; i++) {
        const p = mix(t.tief[0], t.tief.at(-1), (i + 0.5) / m);
        if (war && weit(war, p) < 0.2) continue;
        eine(p, n, t.y, pl.B + t.d);
        war = p;
      }
    }
  });
}
// Mauer unter der Außenkante, mit Bögen, die mit dem Lauf steigen. R: Kante samt Stirnseite
function mauern(z, f, pl, R, art, lt) {
  const { g, r, S } = z,
    T = 0.3,
    // Stücke mit gleicher Richtung, auf runden Türmen mit gleichem Mittelpunkt
    W = [];
  for (let i = 0; i < R.length - 1; i++) {
    const a = R[i],
      b = R[i + 1],
      l = weit(a, b);
    if (l < 0.03) continue;
    const u = eins([b[0] - a[0], b[1] - a[1]]),
      w = W.at(-1),
      mitte = mix(a, b, 0.5),
      bog = pl.T.find((t) => t.e?.k === 'b' && weit(mix(t.aus[0], t.aus.at(-1), 0.5), mitte) < 0.25)?.e || null;
    if (w && ((bog && w.bog === bog) || (!bog && !w.bog && dot(w.u, u) > 0.999))) (w.l.push([w.L + l, b[2]]), (w.L += l), (w.b = b));
    else W.push({ a, b, u, bog, L: l, l: [[0, a[2]], [l, b[2]]] });
  }
  for (const w of W) {
    const quer = [-w.u[1] * pl.li, w.u[0] * pl.li], // nach außen
      // auf dem Bogen: u zählt die Sehnen, das reicht für die Steine
      m = w.bog
        ? ((e) => {
            const w0 = Math.atan2(w.a[0] - e.c[0], w.a[1] - e.c[1]),
              Ro = weit(w.a, e.c),
              ges = w.l.length - 1,
              dw = w.L / Ro;
            void ges;
            return { round: 1, at: (u, v, o) => ((a) => pt(f, add(e.c, [Math.sin(a), Math.cos(a)], Ro + o), v))(w0 + (e.r * u * dw) / w.L) };
          })(w.bog)
        : { at: (u, v, o) => pt(f, add(add(w.a, w.u, u), quer, o), v) },
      top = (u) => {
        const i = clamp(w.l.findIndex((e) => e[0] >= u - 1e-6), 1, w.l.length - 1),
          [a, b] = [w.l[i - 1], w.l[i]];
        return lerp(a[1], b[1], clamp((u - a[0]) / (b[0] - a[0] || 1)));
      },
      grund = (u) => ((p) => pl.boden(lokalVon(f, p)))(m.at(clamp(u, 0, w.L), 0, -0.1)),
      hoch = art === 'mauer' ? 0.82 : -0.1,
      y1 = top(w.L) + hoch,
      us = [0, 0.25, 0.5, 0.75, 1].map((k) => k * w.L),
      un = Math.min(...us.map(grund)) - 0.35,
      op = [];
    if (y1 - un < 0.4) continue;
    if (art === 'bogen') {
      const n = Math.max(1, Math.round(w.L / 1.75));
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i / n) * w.L, ((i + 1) / n) * w.L],
          c = (a + b) / 2,
          gr = Math.max(grund(a), grund(c), grund(b)),
          oben = Math.min(top(a + 0.25), top(b - 0.25)) - 0.48,
          Rb = Math.min((b - a - 0.42) / 2, oben - gr - 0.35);
        if (Rb < 0.26) continue;
        const k = oben - Rb - un;
        op.push({ u: c, w: 2 * Rb, v: un, h: oben - un, R: Rb, sp: oben - Rb, half: (y) => (y < k ? Rb : Math.sqrt(Math.max(0, Rb * Rb - (y - k) ** 2))) });
      }
    }
    // ab wo ist die Mauer so hoch wie v? Sie steigt immer in Laufrichtung
    const ab = (v) => {
      if (top(0) + hoch >= v) return 0;
      let [a, b] = [0, w.L];
      for (let i = 0; i < 12; i++) top((a + b) / 2) + hoch >= v ? (b = (a + b) / 2) : (a = (a + b) / 2);
      return b;
    };
    P.stone(g, m, w.L, un, y1, op, S.sc, r, { both: true, t: T, row: 0.3, len: 0.6, lim: (v) => [Math.min(w.L - 0.05, ab(v + 0.12)), w.L] });
    steinig(g, () => {
      for (const o of op) {
        g.arc(m, o.u, o.sp, o.R - 0.01, o.R + 0.2, 0, Math.PI, Math.max(5, Math.round(o.R * 11)), -T - 0.05, 0.05, () => lt(0.5));
        for (const s of [-1, 1]) g.hx(m, o.u + s * (o.R + 0.07) - 0.12, o.u + s * (o.R + 0.07) + 0.12, o.sp - 0.12, o.sp, -T - 0.07, 0.07, lt(0.4));
      }
    });
  }
  // Streifen aus langen Steinen deckt die Treppung der Mauer
  steinig(g, () => band(g, f, R, -pl.li * (T / 2 - 0.02), T / 2 + 0.03, art === 'mauer' ? 0.6 : -0.3, art === 'mauer' ? 0.84 : 0.02, lt));
}
const lokalVon = (f, p) => lokal(f, p[0], p[2]);
// ---------- Eintrag ----------
export const GRUPPE = 'Treppen und Vorbauten';
export function treppenzug(tuer) {
  const t = zutat(
    'treppenzug',
    'Treppe ziehen',
    GRUPPE,
    'wand',
    [4.8, 2.6],
    [['Holz auf Pfosten', 'pfosten'], ['Holz auf Streben', 'streben'], ['Stein auf Bögen', 'bogen'], ['Gemauert', 'mauer'], ['Kragstufen', 'krag']],
    (z) => {
      const pl = jetzt || probe(z),
        { g, f, r } = z,
        e = pl.P.find((e) => (e.k === 'l' || e.k === 'b') && pl.Q - ABSATZ / 2 <= e.q + e.lq + 1e-6),
        q = e && stelle(e, pl.Q - ABSATZ / 2 - e.q, 0);
      anWand(pl, z);
      if (z.a === 'pfosten' || z.a === 'streben') holzbau(z, f, pl, z.a === 'streben');
      else steinbau(z, f, pl, z.a);
      if (!q) return;
      // oben eine Tür, wenn dort noch keine ist
      const l = [0.4, 1, 1.6].flatMap((h) => [-0.35, 0, 0.35].map((u) => pl.wand(add(q.p, q.u, u), q.n, pl.y + h))).filter((d) => d !== null),
        d = l.length ? l.sort((a, b) => a - b)[l.length >> 2] : 0,
        w = f.sub(...((p) => [p[0], pl.y, p[1]])(add(q.p, q.n, -d)), Math.atan2(q.n[0], q.n[1]));
      if (!pl.o) {
        const b = new G(z.sd + 5);
        b.sd = g.sd;
        tuer.bau(b, w, rng(z.sd, 5), { allein: 1, v: [0, 0, 2, 1][z.R(6).i(4)], g: 1, neig: 0.8, st: z.S, h: () => -3, y0u: 3, frei: [0.6, 0.6, 2, 2], rund: e.k === 'b' ? e.R - d : 0, still: z.still });
        g.add(b);
        for (const k in b.out) if (g.out[k]) g.out[k].push(...b.out[k]);
      }
      if (z.R(7).is(0.75)) hlaterne(g, w.p(0.85, 1.75, 0.18), r, 0.85, 2.6);
      if (!jetzt) return;
      // Weg der Leute: vom Hof hinauf bis vor die Tür
      const c = pl.T.map((t) => [...mix(mix(t.in[0], t.in.at(-1), 0.5), mix(t.aus[0], t.aus.at(-1), 0.5), 0.55), t.y]),
        a = pl.T[0],
        u = eins([a.aus.at(-1)[0] - a.aus[0][0], a.aus.at(-1)[1] - a.aus[0][1]]),
        W = [];
      if (!pl.u) for (const k of [2.4, 1.6, 0.8]) ((p) => W.push([...p, pl.boden(p)]))(add(add(c[0], u, -k), a.n0, k * 0.25));
      for (const p of c) if (p[2] > pl.boden(p) - 0.05) W.push(p);
      if (pl.u) W[0] = [...mix(a.in[0], a.aus[0], 0.4), a.y];
      W[W.length - 1] = [...add(q.p, q.n, 0.35), pl.y];
      pl.lauf = W;
      pl.obst = [];
      for (const p of c) {
        const hoch = p[2] - pl.boden(p);
        if (hoch > 0 && (hoch < 1.9 || z.a === 'mauer' || z.a === 'bogen')) pl.obst.push(p);
      }
    },
    [0.8, 1.35],
  );
  return Object.assign(t, {
    zug: 1,
    // Platz am fertigen Gebäude. o: siehe plan()
    sitz(S, z, o) {
      let pl = plan(S, z, o);
      // nach dem Drehen können die Würfel um Haaresbreite anders liegen: dann etwas nachsichtiger prüfen
      if (!o && (!pl?.T || Math.abs(pl.w - z.w) + Math.abs(pl.y - z.h) > 0.06)) ((q) => q?.T && (pl = q))(plan(S, z, { milde: 1 }));
      if (!pl?.T) return null;
      return { ...ort(S, pl, z), plan: pl };
    },
    baue(S, z, s, st, still) {
      const pl = s.plan,
        g = new G(z.s),
        { F } = S;
      Object.assign(pl, {
        o: z.o,
        x: z.x | 0,
        li: seite(pl),
        boden: (p) => ((q) => S.W.T.h(q[0], q[2]) - F.y)(F.p(p[0], 0, p[1])),
        wand: (p, n, y) => {
          const a = 0.45,
            q = add(p, n, a),
            h = strahl(S, F.p(q[0], y, q[1]), hin(F, [-n[0], 0, -n[1]]), a + 1.3);
          return h ? h.t - a : null;
        },
      });
      jetzt = pl;
      try {
        t.bau(g, F, rng(z.s, 1), { v: clamp(z.v | 0, 0, t.arten.length - 1), g: 1, st, neig: 0, h: (x, y) => pl.boden([x, y]), still });
      } catch (e) {
        console.error('Detail', t.k, e);
      }
      jetzt = null;
      const welt = (p) => F.p(p[0], p[2], p[1]);
      g.out.lauf = pl.lauf?.map(welt);
      g.out.obst = (pl.obst || []).map((p) => ((q) => [q[0], q[2], 0.5])(welt(p)));
      return g;
    },
  });
}
// Auf welcher Seite der Laufrichtung liegt außen? 1: Richtung [-u.z, u.x]
const seite = (pl) => {
  const t = pl.T[0],
    u = eins([t.aus.at(-1)[0] - t.aus[0][0], t.aus.at(-1)[1] - t.aus[0][1]]);
  return dot([-u[1], u[0]], t.n0) > 0 ? 1 : -1;
};
// Fuß der Treppe als Platz wie bei anderen Teilen, dazu Punkte für den Umriss
function ort(S, pl, z) {
  const F = S.F,
    t = pl.T[0],
    n = hin(F, [t.n0[0], 0, t.n0[1]]),
    p = F.p(t.in[0][0], pl.y0, t.in[0][1]),
    huelle = [];
  for (const t of pl.T) for (const q of [...t.in, ...t.aus]) huelle.push(F.p(q[0], t.y - 0.2, q[1]), F.p(q[0], t.y + 1, q[1]));
  void z;
  return { f: new Frame(p[0], p[1], p[2], Math.atan2(n[0], n[2])), p, n, neig: 0, huelle, erde: false };
}
// Gerade Treppe für das Bild in der Leiste und die Maße
function probe(z) {
  const B = 1.05,
    P = stuecke([{ o: [-2.2, 0], u: [1, 0], n: [0, 1], L: 4.6 }], B),
    y0 = z.tief !== null && z.tief < 1 ? -z.tief : -2.4,
    V = verteile(P, 4.4, B, y0, y0 + 2.4, false, 0);
  return { P, Q: 4.4, T: V.T, y0, y: V.y, hs: V.hs, B, li: 1, boden: (p) => Math.min(y0 + 0.02, z.h(p[0], p[1])), wand: () => 0 };
}
