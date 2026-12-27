// Neue Karten: Landschaften aus Flüssen, Seen, Hügeln und Meer. Alles sind gewöhnliche Dinge, die sich später anklicken und ändern lassen.
import { rng, hyp, sample, TAU, clamp, fbm } from './util.js';
import { WL } from './shade.js';
// wald: 0 keine, 1 wenige, 2 viele Bäume
export const KARTEN = {
    wiese: { n: 'Wiese', t: 'Leer und flach', wald: 0 },
    fluss: { n: 'Flusstal', t: 'Ein Fluss, sanfte Hügel', wald: 1 },
    kueste: { n: 'Küste', t: 'Strand und offenes Meer', wald: 1 },
    muendung: { n: 'Flussmündung', t: 'Ein Fluss läuft ins Meer', wald: 1 },
    insel: { n: 'Insel', t: 'Rundum nur Meer', wald: 1 },
    berge: { n: 'Bergland', t: 'Hohe Hügel und ein Tal', wald: 2 },
    seen: { n: 'Seenland', t: 'Seen, durch einen Bach verbunden', wald: 2 },
    dorf: { n: 'Zufallsdorf', t: 'Ein fertiges Dorf' },
  },
  WALD = ['Keine', 'Wenige', 'Viele'];
// Was die Landschaft formt. Gleicher Würfel, gleiche Karte
export function landschaft({ art, seed }) {
  const r = rng(seed, 71),
    l = [],
    sd = () => (r() * 1e6) | 0,
    a0 = r() * TAU,
    P = (a, R) => [Math.cos(a + a0) * R, Math.sin(a + a0) * R],
    hill = (p, R, h) => l.push({ t: 'hill', x: p[0], z: p[1], r: R, h, seed: sd() }),
    lake = (p, R) => l.push({ t: 'lake', x: p[0], z: p[1], r: R, seed: sd() }),
    // quer durch die Karte, off neben der Mitte. bis: 1 ganz hindurch, sonst nur so weit
    fluss = (off, w, a = 0, von = -76, bis = 76) => {
      const pts = [],
        k = r.r(4, 8),
        q = r() * TAU,
        n = P(a, 1),
        t = [-n[1], n[0]];
      for (let u = von; u <= bis; u += 9.5) {
        const v = off + Math.sin(u * 0.06 + q) * k;
        pts.push([n[0] * v + t[0] * u, n[1] * v + t[1] * u]);
      }
      l.push({ t: 'river', w, pts, seed: sd() });
      return pts;
    },
    // Küste quer zu Richtung a im Abstand R, das Meer liegt außen
    meer = (a, R, breit, buchten, st) => {
      const n = P(a, 1),
        t = [-n[1], n[0]],
        q = r() * TAU,
        pts = [];
      for (let i = -5; i <= 5; i++) {
        const u = (i / 5) * breit,
          v = R + Math.sin(i * 0.9 + q) * buchten + Math.sin(i * 1.9 + q * 2) * buchten * 0.4;
        pts.push([n[0] * v + t[0] * u, n[1] * v + t[1] * u]);
      }
      // Seite: positiv heißt links der Zugrichtung
      const c = [pts.at(-1)[0] - pts[0][0], pts.at(-1)[1] - pts[0][1]];
      l.push({ t: 'sea', st, pts, s: -c[1] * n[0] + c[0] * n[1] > 0 ? 1 : -1, seed: sd() });
    };
  if (art === 'fluss') {
    fluss(r.r(-8, 8), r.r(5, 7));
    for (const s of [0, Math.PI]) for (let i = 0, n = 2 + r.i(2); i < n; i++) hill(P(s + r.r(-0.9, 0.9), r.r(33, 52)), r.r(10, 17), r.r(2.5, 5));
  } else if (art === 'kueste') {
    meer(0, r.r(16, 24), 70, r.r(4, 7), r.p([0, 0, 0.5]));
    for (let i = 0; i < 3; i++) hill(P(Math.PI + r.r(-1, 1), r.r(28, 50)), r.r(10, 17), r.r(2.5, 5.5));
  } else if (art === 'muendung') {
    const R = r.r(20, 27);
    meer(0, R, 70, r.r(3, 5), 0);
    fluss(r.r(-7, 7), r.r(5.5, 7), Math.PI / 2, -R - 9, 76);
    for (const s of [2, -2]) hill(P(s + r.r(-0.3, 0.3), r.r(34, 48)), r.r(11, 16), r.r(3, 5.5));
  } else if (art === 'insel') {
    const n = 6;
    for (let i = 0; i < n; i++) meer((i / n) * TAU + r.r(-0.12, 0.12), r.r(35, 44), 34, r.r(1.5, 4), r.is(0.25) ? 0.5 : 0);
    hill(P(r() * TAU, r.r(12, 20)), r.r(11, 15), r.r(3.5, 6));
    if (r.is(0.6)) lake(P(r() * TAU, r.r(4, 12)), r.r(4, 6));
  } else if (art === 'berge') {
    fluss(r.r(-6, 6), r.r(4.5, 5.5));
    for (const s of [0, Math.PI])
      for (const a of [-0.95, -0.3, 0.35, 1]) {
        const h = r.r(5.5, 10);
        hill(P(s + a + r.r(-0.15, 0.15), r.r(34, 50)), h * r.r(1.9, 2.4), h);
      }
  } else if (art === 'seen') {
    const p = fluss(r.r(-6, 6), r.r(3.6, 4.4));
    for (const i of [3, 8, 13]) lake([p[i][0] + r.r(-3, 3), p[i][1] + r.r(-3, 3)], r.r(8, 12));
    for (const s of [0, Math.PI]) lake(P(s + r.r(-0.6, 0.6), r.r(32, 42)), r.r(6, 9)), hill(P(s + r.p([1.1, -1.1]), r.r(36, 48)), r.r(10, 14), r.r(2.5, 4.5));
  }
  return l;
}
// Liegt hier Wasser? Grob, für Skizze und Uferbäume
const nass = (l) => {
  const S = l.map((o) => (o.pts ? sample(o.pts, 2) : null));
  return (x, z, m = 0) =>
    l.some((o, i) => {
      if (o.t === 'lake') return hyp(o.x - x, o.z - z) < o.r + m;
      if (o.t === 'river') return S[i].some((p) => hyp(p.x - x, p.z - z) < o.w / 2 + m);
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
const GROSS = { eiche: 2, tanne: 1.6, birke: 1.3, pappel: 1.1, obst: 1.5, weide: 2.1, busch: 1, fels: 1.4 };
// Gruppen aus verwandten Arten, am Rand dichter, in der Mitte bleibt Platz zum Bauen
function baeume({ seed, wald }, l, frei) {
  const r = rng(seed, 72),
    w = nass(l),
    o = [],
    max = [0, 110, 230][wald];
  for (let i = 0; i < 400 && o.length < max; i++) {
    const R = Math.sqrt(r()) * 59,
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
      if (hyp(X, Z) > 59.5 || w(X, Z, 1) || !frei(X, Z) || o.some((t) => hyp(t.x - X, t.z - Z) < (GROSS[t.k] * t.s + GROSS[k] * s) * 0.72)) continue;
      o.push({ t: 'tree', k, x: X, z: Z, s, seed: (r() * 1e6) | 0 });
    }
  }
  return o;
}
// Karte in die leere Welt legen. Gibt den Abstand der ersten Ansicht zurück
export function anlegen(W, o) {
  const l = landschaft(o),
    T = W.T,
    put = (i) => W.add(i);
  l.forEach(put);
  T.mold(W.items, true);
  baeume(o, l, (x, z) => T.h(x, z) > WL + 0.55).forEach(put);
  if (o.art !== 'wiese' || o.wald) {
    const r = rng(o.seed, 73);
    for (let i = 0, n = 0; i < 40 && n < 9; i++) {
      const a = r() * TAU,
        R = r.r(8, 50),
        x = Math.cos(a) * R,
        z = Math.sin(a) * R;
      if (T.h(x, z) < WL + 0.6) continue;
      put({ t: 'flower', x, z, r: r.r(3, 6), seed: (r() * 1e6) | 0 });
      n++;
    }
  }
  T.update();
  return { wiese: 62, insel: 100 }[o.art] || 82;
}
// Kleine Karte von oben
export function skizze(cv, o) {
  const g = cv.getContext('2d'),
    { width: B, height: H } = cv,
    M = o.art === 'insel' ? 118 : 104, // Meter in der Breite
    l = landschaft(o),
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
          s = clamp((h(x + 1.2, z + 1.2) - y) * 0.4, -0.3, 0.3) + (fbm(x * 0.07 + 9, z * 0.07) - 0.5) * 0.16 + y * 0.018;
        c = c.map((v) => v * (1 + s));
      }
      for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const q = ((j + v) * B + i + u) * 4;
        if (i + u < B && j + v < H) D.data.set([...c, 255], q);
      }
    }
  g.putImageData(D, 0, 0);
  const px = (x, z) => [(x / M + 0.5) * B, (z / M) * B + H / 2];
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
      g.quadraticCurveTo(...px(Math.cos(b + 0.3) * 25, Math.sin(b + 0.3) * 25), ...px(Math.cos(b) * 60, Math.sin(b) * 60));
      g.stroke();
    }
    for (let i = 0; i < 34; i++) {
      const b = r() * TAU,
        R = r.r(9, 34),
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
  for (const t of baeume({ seed: o.seed, wald: o.art === 'dorf' ? 1 : o.wald }, l, (x, z) => o.art !== 'dorf' || hyp(x, z) > 36)) {
    const [x, y] = px(t.x, t.z),
      R = GROSS[t.k] * t.s * 1.5;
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
