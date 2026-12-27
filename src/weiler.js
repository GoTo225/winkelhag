// Zufallsdorf auf großen Karten: was rings um den Ort liegt. Straßen bis zum Rand, Rundwege, Weiler, Felder, Seen, Hügel und Wald.
// Alle Winkel zählen ab der Burg wie in gen.js, lange Straßen bestehen aus Stücken: ein Umbau trifft dann nur das Stück.
import { sample, TAU, fbm, clamp } from './util.js';
import { WL } from './shade.js';
import { Frame } from './geo.js';
import { STUFE, MEHR, PLAY } from './mass.js';
const RINGE = [76, 148].slice(0, STUFE),
  STRAHL = [1.35, 2.6, 3.44, 4.15, 5.13, 0.15]; // zwischen ihnen liegt überall Platz, der Fluss läuft bei 1.9 und 4.6
const d2 = (a, b, x, z) => (a - x) ** 2 + (b - z) ** 2;
// Straßen festlegen, dann Hügel und Seen dorthin, wo keine läuft
export function planen({ r, P, ca, ma, castle, river }) {
  const wege = [],
    orte = [],
    zug = (pts, w, cob) => wege.push({ pts, w, cob }),
    q = [r() * TAU, r() * TAU],
    ringR = (k, a) => RINGE[k] + Math.sin(a * 3 + q[0] + k) * 4 + Math.sin(a * 5 + q[1]) * 2.5,
    bogen = (von, bis, f) => {
      const n = Math.max(3, Math.round((Math.abs(bis - von) * f((von + bis) / 2)) / 11)),
        l = [];
      for (let i = 0; i <= n; i++) {
        const a = von + ((bis - von) * i) / n;
        l.push(P(ca + a, f(a)));
      }
      return l;
    },
    // Straße nach außen von a0, R0 zu a1, R1, sanft geschlängelt
    strahl = (a0, R0, a1, R1, w, cob) => {
      const n = Math.max(2, Math.round((R1 - R0) / 12)),
        o = r() * TAU,
        l = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          s = Math.sin(Math.PI * t) * Math.sin(t * 5 + o) * 4;
        l.push(P(ca + a0 + (a1 - a0) * t + s / (R0 + (R1 - R0) * t), R0 + (R1 - R0) * t));
      }
      zug(l, w, cob);
    };
  STRAHL.forEach((a, i) => {
    const aus = (k) => ringR(k, a);
    // vom Ort bis zum ersten Rundweg: die drei alten Straßen gehen weiter, eine neue beginnt am Weg zur Mühle
    if (i === 0) {
      const b = ma - ca - 0.4;
      strahl(b, 17.5, a, aus(0), 2.4, 1);
    } else if (i === 2) strahl(Math.PI + 0.35, 56, a, aus(0), 2.8, 1);
    else if (i === 3) strahl(TAU - 1.9, 50, a, aus(0), 2.2, 0);
    else if (i === 4) strahl(TAU - 1.15, 55, a, aus(0), 2.8, 1);
    else if (i === 5 && !castle) strahl(0, 50, a, aus(0), 2.2, 0);
    for (let k = 0; k < STUFE; k++) {
      const letzter = k === STUFE - 1;
      // vom Rundweg weiter zum nächsten oder zum Rand
      strahl(a, aus(k), a + r.r(-0.05, 0.05) * +letzter, letzter ? PLAY - 4 : aus(k + 1), i % 2 ? 2 : 2.6, +(i === 2 || i === 4));
      orte.push({ p: P(ca + a, aus(k)), k, n: 6 + r.i(6) + k });
    }
  });
  // Rundwege von Strahl zu Strahl, lange Bögen in zwei Stücken mit einem Weiler dazwischen
  const st = [...STRAHL].sort((a, b) => a - b);
  for (let k = 0; k < STUFE; k++)
    st.forEach((a, i) => {
      const b = i + 1 < st.length ? st[i + 1] : st[0] + TAU,
        teile = Math.ceil(((b - a) * RINGE[k]) / 85);
      for (let j = 0; j < teile; j++) {
        const u = a + ((b - a) * j) / teile;
        zug(bogen(u, a + ((b - a) * (j + 1)) / teile, (v) => ringR(k, v)), 2, 0);
        if (j && r.is(0.55)) orte.push({ p: P(ca + u, ringR(k, u)), k, n: 3 + r.i(4) });
      }
    });
  // Gassen, die den Ort selbst breiter machen
  const gasse = (a, b, R) => zug(bogen(a, b, () => R), 2, 1);
  gasse(TAU - 1.88, TAU - 1.13, 27);
  gasse(TAU - 1.89, TAU - 1.14, 41);
  if (!castle) gasse(TAU - 1.13, TAU, 34);
  const S = wege.flatMap((w) => sample(w.pts, 3)),
    fern = (x, z) => Math.sqrt(S.reduce((m, s) => Math.min(m, d2(s.x, s.z, x, z)), 1e9)),
    formen = [],
    frei = (x, z, R) => formen.every((f) => d2(f.x, f.z, x, z) > (f.r + R * 0.7) ** 2) && (!river || river.every((p) => d2(p.x, p.z, x, z) > (R + 7) ** 2));
  const leg = (t, n, R0, R1, mach) => {
    for (let i = 0, c = 0; i < 160 && c < n; i++) {
      const p = P(r() * TAU, r.r(R0, R1)),
        o = mach(),
        f = fern(...p);
      if (f < (t === 'lake' ? o.r * 1.2 + 4 : o.r * (o.h > 6 ? 0.95 : 0.6)) || !frei(p[0], p[1], o.r)) continue;
      formen.push({ t, x: p[0], z: p[1], ...o });
      c++;
    }
  };
  leg('lake', 1 + STUFE, 62, PLAY - 22, () => ({ r: r.r(7, 12) }));
  leg('hill', 2 * STUFE, PLAY - 26, PLAY - 14, () => ({ r: r.r(17, 23), h: r.r(7, 10) })); // Berge am Rand
  leg('hill', 4 * STUFE, 66, PLAY - 18, () => ({ r: r.r(11, 18), h: r.r(2.2, 4.6) }));
  return { wege, orte, formen };
}
// Weiler, Höfe und Felder. c: Helfer aus gen.js
export function bauen({ W, r, P, I, RS, put, clear, freeP, orte, formen, tree, seed }) {
  const T = W.T,
    alle = RS.slice(6).flatMap((R) => R.s.map((s) => ({ s, w: R.p.w }))),
    an = (o, L, gap, m, n) => {
      for (let i = 0; i < n && L.length; i++) {
        const { s, w } = r.p(L),
          sd = r.p([-1, 1]),
          off = w / 2 + o.d / 2 + gap,
          nx = -s.tz * sd,
          nz = s.tx * sd,
          b = { ...o, x: s.x + nx * off, z: s.z + nz * off, rot: Math.atan2(-nx, -nz) };
        if (b.r) delete b.w, delete b.d;
        if (clear(b, m, 0.12)) return put(b);
      }
      return null;
    },
    acker = (x, z, R0, R1, n) => {
      const crops = ['weizen', 'weizen', 'kohl', 'wein', 'kuerbis', 'lavendel', 'sonne'];
      for (let i = 0, c = 0; i < n * 14 && c < n; i++) {
        const a = r() * TAU,
          R = r.r(R0, R1),
          b = { t: 'field', x: x + Math.cos(a) * R, z: z + Math.sin(a) * R, w: r.r(8, 14), d: r.r(6.5, 10.5), rot: 0, crop: r.p(crops) };
        let e = null,
          ed = 1e9;
        for (const { s } of alle) {
          const d = d2(s.x, s.z, b.x, b.z);
          if (d < ed) (ed = d), (e = s);
        }
        b.rot = -Math.atan2(e.tz, e.tx);
        if (!clear(b, 1) || Math.abs(T.h(b.x + 4, b.z) - T.h(b.x - 4, b.z)) > 1.4 || Math.abs(T.h(b.x, b.z + 4) - T.h(b.x, b.z - 4)) > 1.4) continue;
        put(b);
        c++;
        if (r.is(0.35))
          for (const k of [1, -1]) {
            const p = new Frame(b.x, 0, b.z, b.rot).p(k * (b.w / 2 + 4.4), 0, 0),
              h = { t: 'barn', x: p[0], z: p[2], w: 6.5, d: 5, rot: b.rot, h: 1 };
            if (clear(h, 0.5)) {
              put(h);
              break;
            }
          }
        else if (r.is(0.3)) put({ t: 'deco', k: 'scare', x: b.x, z: b.z, rot: r() * 6 });
      }
    },
    mitte = [
      { t: 'kapelle', w: 4.2, d: 6, h: 2 },
      { t: 'inn', w: 10.5, d: 9, h: 2 },
      { t: 'smithy', w: 6.4, d: 5.2, h: 1 },
      { t: 'backhaus', w: 4.2, d: 5, h: 1 },
      { t: 'rundkap', r: 2.3, d: 4.6, w: 4.6, h: 2 },
      { t: 'wagner', w: 8.5, d: 7, h: 1 },
      { t: 'toepfer', w: 7.5, d: 7.5, h: 1 },
      { t: 'uhrturm', w: 4.2, d: 4.2, h: 2 },
    ],
    hof = [
      { t: 'gutshof', w: 16, d: 14, h: 2 },
      { t: 'stallkoppel', tier: 'pferd', w: 13, d: 11, h: 1 },
      { t: 'stallkoppel', tier: 'kuh', w: 13, d: 11, h: 1 },
      { t: 'obstwiese', w: 11, d: 9, h: 1 },
      { t: 'bauerngarten', w: 7.5, d: 6.5, h: 1 },
    ];
  let nm = r.i(8);
  for (const { p, n } of orte) {
    const L = alle.filter(({ s }) => d2(s.x, s.z, ...p) < 24 * 24),
      nah = L.filter(({ s }) => d2(s.x, s.z, ...p) < 12 * 12);
    // am Wegkreuz: Brunnen, Linde oder Bildstock
    for (let i = 0; i < 24; i++) {
      const a = r() * TAU,
        x = p[0] + Math.cos(a) * 4.6,
        z = p[1] + Math.sin(a) * 4.6;
      if (!freeP(x, z, 1.6)) continue;
      put(r.p([{ t: 'deco', k: 'well', x, z, rot: r() * 6 }, { t: 'zLinde', r: 2, h: 1, x, z, rot: r() * 6 }, { t: 'deco', k: 'shrine', x, z, rot: Math.atan2(p[0] - x, p[1] - z) }]));
      break;
    }
    if (n > 5) an(mitte[nm++ % 8], nah, 0.8, 0.5, 40);
    for (let i = 0, c = 0; i < n * 9 && c < n; i++) if (an({ t: 'house', w: r.r(4.2, 7), d: r.r(4.2, 5.8), h: r.p([1, 1, 2, 2, 2, 3]) }, c < n * 0.6 ? nah : L, r.r(0.5, 1.7), 0.15, 1)) c++;
    if (r.is(0.6)) an(r.p(hof), L, 1.2, 0.9, 30);
    acker(p[0], p[1], 14, 34, 1 + r.i(3));
  }
  acker(0, 0, 60, PLAY - 8, 5 * STUFE);
  // Windmühle auf einem der Hügel, einsame Orte im Wald
  const m = formen.find((f) => f.t === 'hill' && f.h < 5);
  if (m && clear({ t: 'mill', x: m.x, z: m.z, r: 2.3 }, 0.5)) put({ t: 'mill', x: m.x, z: m.z, r: 2.3, h: 3, rot: 0 });
  const still = [{ t: 'hexenhaus', w: 5.2, d: 4.6, h: 1 }, { t: 'einsiedel', w: 6.5, d: 5.6, h: 2 }, { t: 'koehler', w: 7.5, d: 6.5, h: 2 }, { t: 'ruin', w: 10, d: 7, h: 3 }, { t: 'ruin', r: 2.8, h: 4 }, { t: 'tower', r: 2, h: 4 }];
  for (let i = 0, c = 0, o = r.i(6); i < 60 && c < 2 + STUFE; i++) {
    const p = P(r() * TAU, r.r(64, PLAY - 10));
    if (!clear({ ...still[(o + c) % 6], x: p[0], z: p[1], rot: 0 }, 1.5, 7)) continue;
    put({ ...still[(o + c) % 6], x: p[0], z: p[1], rot: r() * TAU });
    c++;
  }
  for (let i = 0; i < 9 * STUFE; i++) {
    const p = P(r() * TAU, r.r(50, PLAY - 6));
    put({ t: 'flower', x: p[0], z: p[1], r: r.r(3, 7) });
  }
  // Wald: am Rand geschlossen, dazwischen Inseln, um die Weiler Obst
  const wald = (n, wo) => {
    for (let i = 0; i < n; i++) {
      const [x, z, art] = wo();
      if (x === undefined) continue;
      const nass = T.h(x, z) < WL + 0.7,
        mix = art || (nass ? ['weide', 'birke', 'busch'] : r.p([['eiche', 'eiche', 'busch'], ['eiche', 'birke'], ['tanne', 'tanne', 'eiche'], ['tanne', 'tanne', 'fels'], ['birke', 'birke', 'busch']])),
        k = art ? 2 + r.i(3) : 6 + r.i(7),
        sp = Math.sqrt(k) * 2.1;
      for (let j = 0; j < k * 1.6; j++) {
        const b = r() * TAU,
          e = Math.sqrt(r()) * sp,
          q = r.p(mix);
        tree(q, x + Math.cos(b) * e, z + Math.sin(b) * e, q === 'busch' ? r.r(0.75, 1.3) : q === 'fels' ? r.r(0.7, 1.6) : art ? r.r(0.8, 1.2) : r.r(0.95, 1.5));
      }
    }
  };
  wald(orte.length * 3, () => {
    const o = r.p(orte).p,
      a = r() * TAU,
      R = r.r(9, 26);
    return [o[0] + Math.cos(a) * R, o[1] + Math.sin(a) * R, r.p([['obst', 'obst', 'busch'], ['obst', 'eiche'], ['birke', 'busch']])];
  });
  wald(150 * STUFE, () => {
    const R = Math.sqrt(3200 + r() * ((PLAY - 1) ** 2 - 3200)),
      [x, z] = P(r() * TAU, R),
      saum = clamp((R - (PLAY - 24)) / 14) * 0.17; // zum Rand hin dichter
    return fbm(x * 0.03 + (seed % 50), z * 0.03, 3) < 0.56 - saum || orte.some((o) => d2(...o.p, x, z) < 17 * 17) ? [] : [x, z];
  });
}
