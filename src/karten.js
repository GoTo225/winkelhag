// Neue Karten: Landschaften aus Flüssen, Seen, Hügeln und Meer. Alles sind gewöhnliche Dinge, die sich später anklicken und ändern lassen.
import { rng, hyp, sample, TAU, clamp, fbm, lerp, smooth } from './util.js';
import { N, SIZE, PLAY } from './mass.js';
import { WL } from './shade.js';
import { EN } from './sprache.js';
// wald: 0 keine, 1 wenige, 2 viele Bäume
export const KARTEN = {
    wiese: { n: 'Wiese', t: 'Leer, sanft gewellt', wald: 0 },
    fluss: { n: 'Flusstal', t: 'Ein Fluss, sanfte Hügel', wald: 1 },
    kueste: { n: 'Küste', t: 'Strand und offenes Meer', wald: 1 },
    muendung: { n: 'Flussmündung', t: 'Ein Fluss läuft ins Meer', wald: 1 },
    halbinsel: { n: 'Halbinsel', t: 'Meer auf drei Seiten', wald: 1 },
    insel: { n: 'Insel', t: 'Rundum nur Meer', wald: 1 },
    berge: { n: 'Bergland', t: 'Hohe Hügel und ein Tal', wald: 2 },
    seen: { n: 'Seenland', t: 'Seen und ein Bach', wald: 2 },
    dorf: { n: 'Zufallsdorf', t: 'Ein fertiges Dorf' },
    zufall: { n: 'Überraschung', t: 'Der Seed entscheidet' },
  },
  WALD = ['Keine', 'Wenige', 'Viele'],
  GROSS = ['Normal', 'Groß', 'Riesig'];
// Wörter im Kartencode, je Sprache. Gelesen werden immer beide
const WORT = ['keine', 'wenige', 'viele'],
  MASS = ['normal', 'gross', 'riesig'],
  WORT_EN = ['none', 'few', 'many'],
  MASS_EN = ['normal', 'large', 'huge'],
  ART_EN = { wiese: 'meadow', fluss: 'river', kueste: 'coast', muendung: 'estuary', halbinsel: 'peninsula', insel: 'island', berge: 'mountains', seen: 'lakes', dorf: 'village', zufall: 'surprise' },
  artVon = (w) => (Object.hasOwn(KARTEN, w) ? w : Object.keys(ART_EN).find((k) => ART_EN[k] === w)),
  stelle = (w, ...l) => Math.max(...l.map((a) => a.indexOf(w)));
// Überraschung auflösen: der Seed bestimmt Landschaft und Wald
export const echt = (k) => {
  if (k.art !== 'zufall') return k;
  const r = rng(k.seed, 70),
    art = r.p(['fluss', 'fluss', 'kueste', 'muendung', 'halbinsel', 'insel', 'berge', 'berge', 'seen', 'seen']);
  return { ...k, art, wald: 1 + r.i(2) };
};
// Kartencode zum Weitergeben, etwa insel-gross-viele-482913. Gleicher Code, gleiche Karte
export const code = (k) => [EN ? (ART_EN[k.art] ?? k.art) : k.art, (EN ? MASS_EN : MASS)[k.gr], ...(k.art === 'dorf' ? [] : [(EN ? WORT_EN : WORT)[k.wald]]), k.seed].join('-');
// Eingabe lesen: ganzer Code, Zahl oder beliebiges Wort. Gibt nur zurück, was drinsteht
export const lies = (t) => {
  const l = t.trim().toLowerCase().replace(/ß/g, 'ss').split(/[-\s]+/).filter(Boolean),
    o = {};
  if (l.length > 1 && artVon(l[0]) && stelle(l[1], MASS, MASS_EN) >= 0) {
    o.art = artVon(l[0]);
    o.gr = stelle(l[1], MASS, MASS_EN);
    const w = stelle(l[2], WORT, WORT_EN);
    if (w >= 0) o.wald = w;
    l.splice(0, w >= 0 ? 3 : 2);
  }
  const s = l.join(' ');
  if (/^\d{1,9}$/.test(s)) o.seed = +s;
  else if (s) {
    let h = 7;
    for (const c of s) h = (Math.imul(h, 31) + c.codePointAt(0)) >>> 0;
    o.seed = h % 1e9;
  }
  return o;
};
export const wuerfel = () => (Math.random() * 1e6) | 0;
// Was die Landschaft formt. R = Radius zum Bauen, F = Fläche gegenüber der normalen Karte
export function landschaft({ art, seed, gr = 0 }) {
  const r = rng(seed, 71),
    R = 60 + 72 * gr,
    k = R / 60,
    F = k * k,
    l = [],
    sd = () => (r() * 1e6) | 0,
    a0 = r() * TAU,
    P = (a, d) => [Math.cos(a + a0) * d, Math.sin(a + a0) * d],
    hill = (p, d, h) => l.push({ t: 'hill', x: p[0], z: p[1], r: d, h, seed: sd() }),
    lake = (p, d) => l.push({ t: 'lake', x: p[0], z: p[1], r: d, seed: sd() }),
    // quer durch die Karte, off neben der Mitte, von u bis u
    fluss = (off, w, a = 0, von = -R - 16, bis = R + 16) => {
      const pts = [],
        K = r.r(4, 8) * Math.sqrt(k),
        q = r() * TAU,
        q2 = r() * TAU,
        n = P(a, 1),
        t = [-n[1], n[0]],
        m = Math.round((bis - von) / 9.5);
      for (let i = 0; i <= m; i++) {
        const u = von + ((bis - von) * i) / m,
          v = off + Math.sin(u * 0.06 + q) * K + (gr ? Math.sin(u * 0.021 + q2) * K * 2 : 0);
        pts.push([n[0] * v + t[0] * u, n[1] * v + t[1] * u]);
      }
      l.push({ t: 'river', w, pts, seed: sd() });
      return pts;
    },
    // Bach, der vom Rand in einen Fluss läuft
    zufluss = (pts, seite) => {
      const p = pts[Math.round(pts.length * r.r(0.3, 0.7))],
        e = P(seite + r.r(-0.5, 0.5), R + 16),
        n = Math.round(hyp(e[0] - p[0], e[1] - p[1]) / 10),
        q = r() * TAU,
        d = hyp(e[0] - p[0], e[1] - p[1]),
        o = [-(e[1] - p[1]) / d, (e[0] - p[0]) / d],
        z = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          v = (Math.sin(t * 7 + q) - Math.sin(q)) * 6 * Math.min(1, t * 4);
        z.push([p[0] + (e[0] - p[0]) * t + o[0] * v, p[1] + (e[1] - p[1]) * t + o[1] * v]);
      }
      l.push({ t: 'river', w: r.r(3.4, 4.4), pts: z, seed: sd() });
    },
    // Küste quer zu Richtung a im Abstand d, das Meer liegt außen
    meer = (a, d, breit, buchten, st) => {
      const n = P(a, 1),
        t = [-n[1], n[0]],
        q = r() * TAU,
        pts = [],
        m = Math.max(5, Math.round(breit / 14));
      for (let i = -m; i <= m; i++) {
        const u = (i / m) * breit,
          v = d + Math.sin((u * 0.065) / Math.sqrt(k) + q) * buchten + Math.sin(u * 0.13 + q * 2) * buchten * 0.4;
        pts.push([n[0] * v + t[0] * u, n[1] * v + t[1] * u]);
      }
      const c = [pts.at(-1)[0] - pts[0][0], pts.at(-1)[1] - pts[0][1]];
      l.push({ t: 'sea', st, pts, s: -c[1] * n[0] + c[0] * n[1] > 0 ? 1 : -1, seed: sd() });
    };
  // n Stellen ringsum, fern von Wasser und voneinander. Die Mitte bleibt frei zum Bauen
  const streu = (n, frei, innen, f) => {
    const w = nass(l),
      da = [];
    for (let i = 0; i < n * 30 && da.length < n; i++) {
      const a = r() * TAU,
        d = Math.sqrt(r.r((innen / R) ** 2, 0.88)) * R,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      if (w(x, z, frei * 0.75) || da.some((q) => hyp(q[0] - x, q[1] - z) < frei * 1.5)) continue;
      da.push([x, z]);
      f([x, z]);
    }
  };
  const sanft = (n) => streu(n, 15, 26, (p) => hill(p, r.r(10, 17), r.r(2.5, 5.2)));
  const mehr = (n) => Math.round(n * (1 + (F - 1) * 0.75));
  if (art === 'fluss') {
    const p = fluss(r.r(-8, 8) * k, r.r(5, 7) + gr);
    if (gr) zufluss(p, 0), zufluss(p, Math.PI);
    if (gr > 1) streu(3, 14, 60, (p) => lake(p, r.r(8, 14)));
    sanft(mehr(5));
  } else if (art === 'kueste') {
    meer(0, r.r(0.27, 0.4) * R, R + 10, r.r(4, 7) * Math.sqrt(k), r.p([0, 0, 0.5]));
    if (gr) streu(gr, 14, 50, (p) => lake(p, r.r(7, 12)));
    sanft(mehr(3));
  } else if (art === 'muendung') {
    const d = r.r(0.34, 0.45) * R;
    meer(0, d, R + 10, r.r(3, 5) * Math.sqrt(k), 0);
    const p = fluss(r.r(-7, 7) * k, r.r(5.5, 7) + gr, Math.PI / 2, -d - 9 - 6 * gr);
    if (gr) zufluss(p.slice(p.length >> 1), 2.2), gr > 1 && zufluss(p.slice(p.length >> 1), -2.2);
    sanft(mehr(3));
  } else if (art === 'halbinsel') {
    for (const [a, d] of [[0, 0.7], [1.75, 0.5], [-1.75, 0.5]]) meer(a + r.r(-0.12, 0.12), d * R * r.r(0.9, 1.1), R + 10, r.r(3, 5) * Math.sqrt(k), r.is(0.3) ? 0.5 : 0);
    sanft(mehr(3));
  } else if (art === 'insel') {
    const n = 6 + gr * 2;
    for (let i = 0; i < n; i++) meer((i / n) * TAU + r.r(-0.12, 0.12), r.r(0.6, 0.74) * R, Math.tan(Math.PI / n) * R * 0.98, r.r(1.5, 4) * Math.sqrt(k), r.is(0.25) ? 0.5 : 0);
    streu(1, 15, 12, (p) => hill(p, r.r(11, 15), r.r(3.5, 6)));
    if (gr || r.is(0.6)) streu(1 + gr, 9, 4, (p) => lake(p, r.r(4, 6 + gr * 3)));
    if (gr) sanft(mehr(1));
  } else if (art === 'berge') {
    const p = fluss(r.r(-6, 6) * k, r.r(4.5, 5.5) + gr);
    if (gr) zufluss(p, r.p([0, Math.PI]));
    streu(mehr(8), 14, 27, (p) => {
      const h = r.r(5.5, gr ? 12 : 10);
      hill(p, Math.min(30, h * r.r(1.9, 2.5)), h);
    });
  } else if (art === 'seen') {
    const p = fluss(r.r(-6, 6) * k, r.r(3.6, 4.4) + gr * 0.5);
    for (const q of gr ? [0.12, 0.3, 0.5, 0.68, 0.88] : [0.2, 0.5, 0.8]) {
      const i = Math.round(q * (p.length - 1));
      lake([p[i][0] + r.r(-3, 3), p[i][1] + r.r(-3, 3)], r.r(8, 12) + gr * 3);
    }
    streu(mehr(2), 15, 26, (p) => lake(p, r.r(6, 9 + gr * 3)));
    sanft(mehr(2));
  }
  return l;
}
// Liegt hier Wasser? Grob, für Skizze und Uferbäume
const nass = (l) => {
  const S = l.map((o) => (o.pts ? sample(o.pts, 2) : null)),
    B = S.map((s) => s && [Math.min(...s.map((p) => p.x)), Math.min(...s.map((p) => p.z)), Math.max(...s.map((p) => p.x)), Math.max(...s.map((p) => p.z))]);
  return (x, z, m = 0) =>
    l.some((o, i) => {
      if (o.t === 'lake') return hyp(o.x - x, o.z - z) < o.r + m;
      if (o.t === 'river') {
        const b = B[i],
          e = o.w / 2 + m;
        if (x < b[0] - e || z < b[1] - e || x > b[2] + e || z > b[3] + e) return false;
        for (const p of S[i]) if ((p.x - x) ** 2 + (p.z - z) ** 2 < e * e) return e > 0;
        return false;
      }
      if (o.t !== 'sea') return false;
      const a = o.pts[0],
        b = o.pts.at(-1),
        d = hyp(b[0] - a[0], b[1] - a[1]),
        tx = (b[0] - a[0]) / d,
        tz = (b[1] - a[1]) / d,
        u = (x - a[0]) * tx + (z - a[1]) * tz,
        v = ((z - a[1]) * tx - (x - a[0]) * tz) * o.s;
      // Küste an dieser Stelle der Sehne
      let k = 0,
        e = 1e9;
      for (const p of S[i]) {
        const q = Math.abs((p.x - a[0]) * tx + (p.z - a[1]) * tz - u);
        if (q < e) {
          e = q;
          k = ((p.z - a[1]) * tx - (p.x - a[0]) * tz) * o.s;
        }
      }
      return v > k - m;
    });
};
const GROB = { eiche: 2, tanne: 1.6, birke: 1.3, pappel: 1.1, obst: 1.5, weide: 2.1, busch: 1, fels: 1.4 };
// Gruppen aus verwandten Arten, am Rand dichter, in der Mitte bleibt Platz zum Bauen
function baeume({ seed, wald, gr = 0 }, l, frei) {
  const r = rng(seed, 72),
    w = nass(l),
    o = [],
    max = [0, [110, 300, 480][gr], [230, 640, 1050][gr]][wald],
    A = 59 + 72 * gr;
  for (let i = 0; i < 400 * (gr + 1) ** 2 && o.length < max; i++) {
    const R = Math.sqrt(r()) * A,
      a = r() * TAU,
      x = Math.cos(a) * R,
      z = Math.sin(a) * R;
    if (r() > clamp((R - 14) / 34) || fbm(x * 0.045 + (seed % 50), z * 0.045) < 0.4) continue;
    const berg = l.some((h) => h.t === 'hill' && h.h > 4.5 && hyp(h.x - x, h.z - z) < h.r * 0.8),
      mix = w(x, z, 6) ? r.p([['weide', 'busch'], ['weide', 'birke']]) : berg ? r.p([['tanne', 'tanne', 'fels'], ['tanne', 'birke']]) : r.p([['eiche', 'eiche', 'busch'], ['eiche', 'birke'], ['tanne', 'tanne', 'eiche'], ['birke', 'birke', 'busch'], ['obst', 'busch']]),
      n = 3 + r.i(6),
      sp = Math.sqrt(n) * 2.1;
    for (let j = 0; j < n * 2 && o.length < max; j++) {
      const b = r() * TAU,
        e = Math.sqrt(r()) * sp,
        k = r.p(mix),
        s = r.r(0.8, 1.35),
        X = x + Math.cos(b) * e,
        Z = z + Math.sin(b) * e;
      if (hyp(X, Z) > A + 0.5 || w(X, Z, 1) || !frei(X, Z) || o.some((t) => hyp(t.x - X, t.z - Z) < (GROB[t.k] * t.s + GROB[k] * s) * 0.72)) continue;
      o.push({ t: 'tree', k, x: X, z: Z, s, seed: (r() * 1e6) | 0 });
    }
  }
  return o;
}
// Die Wiese selbst wellt sich auf jeder Karte anders. Zum Rand hin geht sie in die gewohnte Landschaft über
const welle = (seed) => {
  const r = rng(seed, 74),
    a = r() * 900,
    b = r() * 900;
  return (x, z) => Math.max(-0.05, 0.35 + (fbm(x * 0.022 + a, z * 0.022 + b) - 0.42) * 4.2 + (fbm(x * 0.09 + b, z * 0.09) - 0.5) * 0.5);
};
function wellen(G, seed) {
  const f = welle(seed);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = i * 0.5 - SIZE / 2,
        z = j * 0.5 - SIZE / 2,
        k = smooth(PLAY + 2, PLAY - 16, hyp(x, z));
      if (k) G[j * N + i] = lerp(G[j * N + i], f(x, z), k);
    }
  return G;
}
// Unberührter Boden einer Karte, seed null: die gewohnte Wiese. Für Links, siehe teilen.js
export const grund = (T, seed) => (seed === null ? T.roh : wellen(T.roh.slice(), seed));
// Karte in die leere Welt legen. Gibt den Abstand der ersten Ansicht zurück
export function anlegen(W, o) {
  const l = landschaft(o),
    T = W.T,
    put = (i) => W.add(i);
  wellen(T.G, o.seed);
  T.all = true;
  l.forEach(put);
  T.mold(W.items, true);
  baeume(o, l, (x, z) => T.h(x, z) > WL + 0.55).forEach(put);
  if (o.art !== 'wiese' || o.wald) {
    const r = rng(o.seed, 73);
    for (let i = 0, n = 0; i < 200 && n < 9 * (o.gr + 1); i++) {
      const a = r() * TAU,
        R = r.r(8, PLAY - 10),
        x = Math.cos(a) * R,
        z = Math.sin(a) * R;
      if (T.h(x, z) < WL + 0.6) continue;
      put({ t: 'flower', x, z, r: r.r(3, 6), seed: (r() * 1e6) | 0 });
      n++;
    }
  }
  T.update();
  return ({ wiese: 62, insel: 100 }[o.art] || 82) + o.gr * 30;
}
// Kleine Karte von oben
export function skizze(cv, o) {
  const g = cv.getContext('2d'),
    { width: B, height: H } = cv,
    gr = o.gr || 0,
    M = (o.art === 'insel' ? 118 : 104) + 144 * gr * (o.art === 'insel' ? 1.05 : 0.95), // Meter in der Breite
    l = landschaft(o),
    we = welle(o.seed),
    w = nass(l),
    D = g.createImageData(B, H),
    X = (i) => ((i + 0.5) / B - 0.5) * M,
    Z = (j) => ((j + 0.5) / B - (0.5 * H) / B) * M,
    F = [[88, 146, 170], [116, 170, 184], [222, 203, 150], [146, 168, 88]];
  const h = (x, z) => l.reduce((s, q) => (q.t === 'hill' ? s + q.h * Math.max(0, 1 - (hyp(q.x - x, q.z - z) / q.r) ** 2) ** 1.5 : s), 0);
  for (let j = 0; j < H; j += 2)
    for (let i = 0; i < B; i += 2) {
      const x = X(i),
        z = Z(j),
        k = w(x, z, -2) ? 0 : w(x, z) ? 1 : w(x, z, 1.3) ? 2 : 3;
      let c = F[k];
      if (k === 3) {
        // Licht von links oben, dazu etwas Fleckigkeit
        const y = h(x, z),
          s = clamp((h(x + 1.2, z + 1.2) - y) * 0.4, -0.3, 0.3) + (we(x, z) - 0.6) * 0.09 + y * 0.018;
        c = c.map((v) => v * (1 + s));
      }
      for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const q = ((j + v) * B + i + u) * 4;
        if (i + u < B && j + v < H) D.data.set([...c, 255], q);
      }
    }
  g.putImageData(D, 0, 0);
  const px = (x, z) => [(x / M + 0.5) * B, (z / M) * B + H / 2];
  if (o.art === 'zufall') {
    g.fillStyle = '#4a3222cc';
    g.fillRect(0, 0, B, H);
    g.fillStyle = '#f3ecdc';
    g.font = '700 74px Winkelhag, sans-serif';
    g.textAlign = 'center';
    return g.fillText('?', B / 2, H / 2 + 26);
  }
  if (o.art === 'dorf') {
    // ein paar Dächer um einen Platz, dazu Straßen
    const r = rng(o.seed, 74),
      a = r() * TAU;
    g.lineCap = 'round';
    g.strokeStyle = '#d9c7a0';
    g.lineWidth = 6;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(...px(0, 0));
      const b = a + (i * TAU) / 4 + r.r(-0.3, 0.3);
      g.quadraticCurveTo(...px(Math.cos(b + 0.3) * M * 0.24, Math.sin(b + 0.3) * M * 0.24), ...px(Math.cos(b) * M, Math.sin(b) * M));
      g.stroke();
    }
    for (let i = 0; i < 34 * (1 + gr); i++) {
      const b = r() * TAU,
        R = r.r(9, 34 * (1 + gr)),
        [x, y] = px(Math.cos(b) * R, Math.sin(b) * R * 0.8);
      g.save();
      g.translate(x, y);
      g.rotate(b);
      g.fillStyle = r.p(['#b4502f', '#c9683c', '#8b3f2b', '#5d6b7a', '#b59a58']);
      g.fillRect(-4, -3, 8, 6);
      g.fillStyle = '#0003';
      g.fillRect(-4, 0, 8, 3);
      g.restore();
    }
  }
  for (const t of baeume({ seed: o.seed, gr, wald: o.art === 'dorf' ? 1 : o.wald }, l, (x, z) => o.art !== 'dorf' || hyp(x, z) > 36 * (1 + gr))) {
    const [x, y] = px(t.x, t.z),
      R = Math.max(1.1, (GROB[t.k] * t.s * 1.5) / (1 + gr * 0.8));
    g.fillStyle = '#2b3a1c55';
    g.beginPath();
    g.arc(x + 1, y + 1.3, R, 0, TAU);
    g.fill();
    g.fillStyle = { tanne: '#3f6b45', birke: '#8fae4c', weide: '#a5b84f', obst: '#7fa04a', fels: '#8d8a80' }[t.k] || '#5f8a3c';
    g.beginPath();
    g.arc(x, y, R, 0, TAU);
    g.fill();
  }
}
