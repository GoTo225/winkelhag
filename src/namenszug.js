// Der Namenszug: gebrochene Buchstaben mit der Breitfeder, umrankt von einer Hecke (Hag), mit zwei Vögeln.
// male(z, t) malt den Stand nach t Sekunden, t = Infinity das fertige Bild. runde(z, u) malt eine Schleife ohne Anfang und Ende, u 0 bis 1. z ist eine Leinwand (faden-name.js) oder schreibt SVG (tools/schrift.mjs)
import { Weg } from './strich.js';
const { cos, sin, PI, hypot, atan2, min, max, abs, floor } = Math,
  r1 = (v) => Math.round(v * 10) / 10,
  cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v),
  weich = (v) => ((v = cl(v)), v * v * (3 - 2 * v)),
  // geht kurz über das Ziel hinaus, wie ein aufspringendes Blatt
  auf = (v) => ((v = cl(v)), 1 + 2.4 * (v - 1) ** 3 + 1.4 * (v - 1) ** 2);
const X = 480,
  A = 800,
  TUSCHE = '#2c190c',
  W = () => new Weg();
const fuss = (w, x) => w.C(x, 62, x + 14, 40, x + 62, 34),
  stamm = (x) => fuss(W().M(x - 52, X - 34).C(x - 20, X - 40, x, X - 62, x, X - 104).L(x, 104), x),
  hoch = (x) => fuss(W().M(x - 58, A - 6).C(x - 22, A - 18, x, A - 46, x, A - 96).L(x, 104), x),
  bein = () => fuss(W().M(118, X - 20).C(168, X - 36, 190, X - 62, 190, X - 104).L(190, 104), 190);
// b Breite, s Striche der breiten Feder, f feine Verbindungen
const B = {
  W: {
    b: 700,
    s: [W().M(-70, 700).C(-40, 800, 70, 800, 96, 690).C(120, 560, 60, 420, 60, 300).C(60, 150, 90, 70, 190, 26), W().M(196, 806).C(262, 790, 300, 740, 300, 640).L(300, 220).C(300, 110, 330, 60, 410, 26), W().M(430, 806).C(520, 800, 560, 700, 566, 560).C(574, 340, 540, 150, 410, 26)],
    f: [W().M(190, 26).L(300, 168), W().M(70, 610).L(196, 806), W().M(306, 640).L(430, 806)],
  },
  i: { b: 176, s: [stamm(0)] },
  n: { b: 366, s: [stamm(0), bein()], f: [W().M(0, X - 128).L(118, X - 20)] },
  k: {
    b: 340,
    s: [hoch(0), W().M(112, X - 10).C(196, X - 22, 214, X - 100, 160, X - 170).L(92, X - 222), W().M(92, X - 222).C(170, X - 250, 176, X - 330, 180, 104).C(182, 62, 196, 40, 240, 34)],
    f: [W().M(0, X - 150).L(112, X - 10), W().M(0, X - 262).L(100, X - 218)],
  },
  e: {
    b: 290,
    s: [W().M(0, X - 100).L(0, 110).C(0, 60, 30, 36, 92, 30), W().M(74, X - 14).C(120, X - 20, 168, X - 70, 176, X - 130)],
    f: [W().M(0, X - 100).L(74, X - 14), W().M(176, X - 130).L(4, X - 292), W().M(92, 30).L(196, 112)],
  },
  l: { b: 192, s: [hoch(0)] },
  h: { b: 322, s: [hoch(0), W().M(114, X - 14).C(178, X - 30, 196, X - 90, 196, X - 170).C(196, 130, 190, 0, 84, -110)], f: [W().M(0, X - 128).L(114, X - 14)] },
  a: { b: 366, s: [W().M(26, X - 74).C(70, X - 6, 120, X - 6, 152, X - 40), bein(), W().M(0, 236).L(0, 112).C(0, 62, 20, 40, 76, 30)], f: [W().M(76, 30).L(190, 120), W().M(0, 226).L(186, X - 178)] },
  g: {
    b: 330,
    s: [W().M(0, X - 100).L(0, 130).C(0, 78, 22, 52, 80, 40), W().M(118, X - 20).C(170, X - 34, 190, X - 62, 190, X - 104).L(190, 20).C(190, -90, 130, -170, 20, -196).C(-30, -206, -70, -190, -96, -160)],
    f: [W().M(0, X - 100).L(118, X - 20), W().M(80, 40).L(190, 140)],
  },
};
// flache Feder: ihre beiden Enden laufen gleich weit neben dem Weg her
const feder = (weg, n, grad) => {
  const a = (grad * PI) / 180,
    dx = n * cos(a),
    dy = n * sin(a),
    P = weg.p;
  let s = '';
  for (let i = 1; i < P.length; i++) {
    const p = P[i - 1],
      q = P[i];
    if (hypot(p.x - q.x, p.y - q.y) < 0.5) continue;
    const l = [[p.x + dx, p.y + dy], [q.x + dx, q.y + dy], [q.x - dx, q.y - dy], [p.x - dx, p.y - dy]];
    if ((q.x - p.x) * dy < (q.y - p.y) * dx) l.reverse();
    s += 'M' + l.map(([x, y]) => `${r1(x)} ${r1(-y)}`).join('L') + 'Z';
  }
  return s;
};
const kreis = (x, y, r) => `M${r1(x - r)} ${r1(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const BLATT = {
  eiche: ['M0 0C8 -9 14 -15 24 -12C20 -24 34 -32 44 -20C44 -34 62 -38 68 -22C74 -34 92 -26 90 -13C100 -14 108 -6 110 0C108 6 100 14 90 13C92 26 74 34 68 22C62 38 44 34 44 20C34 32 20 24 24 12C14 15 8 9 0 0Z', 'M6 -2C30 -14 40 -16 68 -14C90 -10 100 -4 106 -1C70 -5 40 -4 6 -2Z', 92],
  spitz: ['M0 0C16 -30 52 -32 96 0C52 32 16 30 0 0Z', 'M6 -3C26 -24 54 -22 86 -2C56 -9 30 -8 6 -3Z', 82],
  dorn: ['M0 0C10 -6 18 -10 26 -10L30 -30L46 -22L56 -40L70 -22L88 -24L84 -8L104 0L84 8L88 24L70 22L56 40L46 22L30 30L26 10C18 10 10 6 0 0Z', 'M8 -2L30 -20L46 -14L56 -28L68 -14L82 -16L80 -4L98 -1Z', 92],
};
const ROSA = ['#d9637a', '#f2a7ae'],
  WEISS = ['#e9b9a8', '#fff1df'],
  GRUEN = ['#5f8a3a', '#8fb653'],
  DUNKEL = ['#4f7a35', '#7fa64a'],
  LAUB = ['#6e8a34', '#a3b850'];
// klein: für die Ecke im Spiel, nur was bei 60 Punkten Höhe noch zu erkennen ist
export function namenszug(klein) {
  let sa = klein ? 5 : 11;
  const zuf = () => ((sa = (sa * 16807) % 2147483647) / 2147483647);
  const S = [],
    x = {};
  let bx = 0;
  for (const c of 'Winkelhag') {
    S.push({ c, x: bx, ...B[c] });
    x[c] = bx;
    bx += B[c].b + (c === 'W' && !klein ? 95 : 0); // Platz für den Rahmen
  }
  for (const l of S) {
    const n = l.c === 'W' ? 74 : 58;
    l.d = l.s.map((w) => feder(w, n, 38)).join('') + (l.f || []).map((w) => feder(w, 13, -2)).join('');
    // Lichtkante links in jedem Strich
    l.licht = l.s.map((w) => w.p.slice(2, -3)).filter((P) => P.length > 2).map((P) => 'M' + P.map((p) => `${r1(p.x - (l.c === 'W' ? 30 : 23))} ${r1(6 - p.y)}`).join('L')).join('');
    // Schraffur rechts, nach unten dichter
    l.schatten = '';
    const kn = l.c === 'W' ? 57 : 44;
    if (!klein)
      for (const { p: a } of l.s)
        for (let i = 1; i < a.length; i++) {
          const p = a[i - 1],
            q = a[i],
            len = hypot(q.x - p.x, q.y - p.y);
          if (len < 1 || min(abs(q.ty), abs(p.ty)) < 0.9) continue;
          for (let u = 7; u < len; u += 15) {
            const y = p.y + ((q.y - p.y) * u) / len,
              k = y < 330 ? 1 - y / 330 : y > 640 ? 0 : 0.12,
              g = (0.18 + 0.82 * k) * kn * 0.95 * (0.8 + zuf() * 0.35);
            if (k > 0) l.schatten += `M${r1(p.x + ((q.x - p.x) * u) / len + kn - 3)} ${r1(-y - kn * 0.68)}l${r1(-g)} ${r1(g * 0.62)}`;
          }
        }
  }
  // ---------- Pflanzen. t0: wann sie erscheinen ----------
  const hinten = [],
    vorn = [],
    grund = [];
  const blatt = (bx, by, w, g = 1, art = 'spitz', f = GRUEN, t0 = 0) => ({ t0, x: bx, y: by, w, g, wie: 'blatt', art, f }),
    rose = (bx, by, g = 1, w = 0, f = ROSA, t0 = 0) => ({ t0, x: bx, y: by, w, g, f, wie: 'rose' }),
    beere = (bx, by, g = 1, t0 = 0) => ({ t0, x: bx, y: by, w: 0, g, wie: 'beere' }),
    eichel = (bx, by, w, g, t0 = 0) => ({ t0, x: bx, y: by, w, g, wie: 'eichel' });
  // Ranke wächst von t0 bis t1 am Weg entlang, die Blätter sitzen abwechselnd links und rechts
  const ranke = (w, d0, d1, t0, t1, o = {}) => {
    const P = [];
    let L = 0,
      nx = o.ab ?? 50,
      k = 0;
    const blaetter = [];
    w.p.forEach((p, i) => {
      if (i) L += hypot(p.x - w.p[i - 1].x, p.y - w.p[i - 1].y);
      if (i && P.at(-1).s === L) return;
      P.push({ x: p.x, y: p.y, tx: p.tx, ty: p.ty, s: L });
      if (L > nx && i < w.p.length - 1) {
        nx += o.alle || 78;
        const q = k++ % 2 ? 1 : -1;
        blaetter.push({ ...blatt(p.x, p.y, (atan2(p.ty, p.tx) * 180) / PI + q * (52 + zuf() * 16), (o.g || 0.6) * (0.85 + zuf() * 0.3), o.art, o.c || (zuf() < 0.35 ? DUNKEL : GRUEN)), s: L });
      }
    });
    for (const b of blaetter) b.t0 = t0 + ((t1 - t0) * b.s) / L + 0.05;
    return { wie: 'ranke', P, L, d0, d1, t0, t1, blaetter, f: o.f || '#6b7a35', h: o.h || '#a9b85e', fest: o.fest, spitz: o.spitz !== false };
  };
  const kringel = (cx, cy, r, g0, um) => {
    const w = W();
    let v;
    for (let i = 0; i <= 30; i++) {
      const t = i / 30,
        a = ((g0 + um * t) * PI) / 180,
        q = r * (1 - t * 0.88),
        p = [cx + q * cos(a), cy + q * sin(a)];
      if (v) w.pt(...v, p[0] - v[0], p[1] - v[1]);
      v = p;
    }
    return w;
  };
  if (klein) {
    vorn.push(blatt(-60, 10, 150, 1.7), blatt(-50, 20, 60, 1.5), rose(-60, -10, 2.1, 10), rose(x.i + 4, -664, 1.5, 8), blatt(x.l + 90, -850, -140, 1.35), blatt(x.l + 95, -845, -35, 1.45), blatt(x.g + 215, -470, -60, 1.5), blatt(x.g + 215, -460, 5, 1.3), beere(x.g + 225, -420, 2.4), beere(x.g + 285, -400, 2.1));
  } else {
    const T = (px) => 0.15 + (px + 145) / 2100; // wann die untere Ranke an dieser Stelle ist
    hinten.push(ranke(W().M(-145, 20).C(40, 20, 200, 175, 420, 130).C(700, 70, 980, 195, 1300, 130).C(1600, 70, 1800, 195, 2100, 130).C(2280, 90, 2400, 200, x.g - 90, 176), 28, 13, 0.15, T(x.g - 90), { alle: 74, ab: 80, g: 0.9 }));
    hinten.push(ranke(kringel(-130, -150, 170, 95, 500), 17, 6, 0.1, 1.5, { alle: 105, ab: 70, g: 0.72 }));
    hinten.push(ranke(kringel(960, 252, 95, -110, 460), 11, 5, T(930), T(930) + 1, { alle: 90, ab: 60, g: 0.55 }));
    hinten.push(ranke(kringel(1790, 240, 85, -100, -430), 11, 5, T(1780), T(1780) + 1, { alle: 90, ab: 60, g: 0.5 }));
    hinten.push(ranke(W().M(-273, -165).C(-285, -310, -165, -420, -168, -570).C(-172, -720, -120, -840, 10, -910).C(120, -960, 260, -950, 330, -900), 15, 7, 0.35, 1.75, { alle: 76, ab: 60, g: 0.8, art: 'dorn' }));
    hinten.push(ranke(kringel(400, -870, 78, 200, 480), 9, 4, 1.7, 2.4, { alle: 90, ab: 80, g: 0.45, art: 'dorn' }));
    // Windet sich um einen Schaft: jede zweite halbe Welle liegt hinter dem Buchstaben
    const winde = (c, y0, y1, k, ta, tb, o) => {
      const n = 9,
        H = (y1 - y0) / n;
      for (let i = 0; i < n; i++) {
        const u = i % 2 ? k : -k,
          y = -(y0 + H * i),
          w = W().M(x[c] + u, y).C(x[c] + u, y - H / 2, x[c] - u, y - H / 2, x[c] - u, y - H, 12);
        (i % 2 ? hinten : vorn).push(ranke(w, 14, 14, ta + ((tb - ta) * i) / n, ta + ((tb - ta) * (i + 1)) / n, { alle: 70, ab: i % 2 ? 1e3 : 46, g: 0.56, fest: 1, spitz: false, ...o }));
      }
    };
    winde('k', 60, 840, 72, 0.9, 2.3);
    winde('h', 60, 780, -72, 1.2, 2.6, { art: 'eiche', c: LAUB });
    vorn.push(ranke(W().M(x.k + 72, -838).C(x.k + 74, -960, x.k + 190, -960, x.k + 190, -880).C(x.k + 188, -820, x.k + 120, -830, x.k + 128, -876), 13, 5, 2.3, 2.9, { alle: 58, ab: 40, g: 0.5 }));
    vorn.push(ranke(W().M(x.g + 200, -470).C(x.g + 230, -560, x.g + 330, -600, x.g + 390, -540).C(x.g + 430, -490, x.g + 390, -430, x.g + 340, -450), 11, 5, 1.7, 2.5, { alle: 62, ab: 40, g: 0.58, art: 'eiche', c: LAUB }));
    vorn.push(ranke(W().M(x.g - 100, 170).C(x.g - 150, 100, x.g - 190, 170, x.g - 160, 210).C(x.g - 130, 268, x.g + 10, 290, x.g + 110, 235), 10, 5, T(x.g - 90), T(x.g - 90) + 0.8, { alle: 60, ab: 30, g: 0.5 }));
    vorn.push(eichel(x.g + 330, -440, 12, 0.95, 2.5), eichel(x.g + 292, -462, 34, 0.8, 2.65));
    vorn.push(rose(-128, -150, 1.35, 10, ROSA, 1.2), rose(150, 112, 1.05, 30, ROSA, 0.6), rose(330, -908, 0.92, 0, WEISS, 1.8), rose(-168, -560, 0.8, 20, WEISS, 0.95), rose(x.k + 140, -880, 0.72, 12, ROSA, 2.8), rose(1290, 118, 0.95, 50, ROSA, T(1290) + 0.2), rose(2050, 96, 0.8, 0, WEISS, T(2050) + 0.2));
    // der Punkt auf dem i ist eine Blüte
    vorn.push(blatt(x.i + 20, -640, -30, 0.55, 'spitz', GRUEN, 1.0), blatt(x.i - 20, -640, 205, 0.55, 'spitz', GRUEN, 1.05), rose(x.i, -645, 0.95, 8, ROSA, 0.9));
    [[500, 96], [528, 124], [486, 134], [1010, 190], [1040, 214], [1690, 128], [1720, 104], [1728, 142]].forEach(([a, b], i) => vorn.push(beere(a, b, 1.05, T(a) + 0.3 + i * 0.04)));
    [[-20, -905], [-52, -880], [-14, -866]].forEach(([a, b], i) => vorn.push(beere(a, b, 1.05, 1.4 + i * 0.1)));
    const weiss = { f: '#e9e2c9', h: '#ffffff', alle: 58, ab: 40, g: 0.62, c: ['#dfe3cf', '#ffffff'] };
    [[-10, -520, 135, 60, 520], [600, -170, 120, 200, 500], [20, -90, 120, 280, -500], [610, -640, 125, 120, -500], [330, -690, 95, 40, 480], [330, -60, 90, 200, -470], [200, -330, 100, 90, 470], [420, -380, 95, 90, -470]].forEach((k, i) => grund.push(ranke(kringel(...k), 14, 6, 0.1 + i * 0.12, 1.3 + i * 0.12, weiss)));
  }
  // ---------- Malen ----------
  let kreislauf = null; // in der Schleife 0 bis 1, dann ist alles gewachsen
  const ding = (z, b, t) => {
    const u = t === Infinity ? 1 : (t - b.t0) / (b.wie === 'blatt' ? 0.45 : 0.7);
    if (u <= 0) return;
    const wind = kreislauf !== null ? sin(kreislauf * 4 * PI + b.x * 0.006 + b.y * 0.004) : t === Infinity ? 0 : weich(u - 1) * sin(t * 1.5 + b.x * 0.006 + b.y * 0.004),
      g = b.g * max(0.01, auf(u));
    z.an(b.x, b.y, b.w + (b.wie === 'blatt' ? wind * 5 : b.wie === 'eichel' ? wind * 7 : b.wie === 'rose' ? wind * 3 + (1 - weich(u)) * -70 : 0), g, g);
    if (b.wie === 'blatt') {
      const [d, h, l] = BLATT[b.art || 'spitz'];
      z.f(d, b.f[0], TUSCHE, 5);
      z.f(h, b.f[1]);
      z.f(`M4 0C30 3 60 3 ${l} 0M30 1l12 -11M30 1l12 11M52 1l12 -11M52 1l12 11`, null, TUSCHE, 2.6, 0.75);
    } else if (b.wie === 'rose') {
      for (let i = 0; i < 5; i++) {
        z.an(0, 0, i * 72);
        z.f('M0 -6C-26 -16 -34 -48 -14 -56C-6 -60 -3 -52 0 -48C3 -52 6 -60 14 -56C34 -48 26 -16 0 -6Z', b.f[1], TUSCHE, 5);
        z.f('M0 -8C-12 -18 -14 -30 -8 -38C-3 -30 3 -30 8 -38C14 -30 12 -18 0 -8Z', b.f[0]);
        z.f('M0 -14V-34', null, TUSCHE, 2.6, 0.75);
        z.aus();
      }
      let s = '';
      for (let i = 0; i < 9; i++) s += kreis(17 * cos(i * 0.698), 17 * sin(i * 0.698), 3);
      z.f(s, '#f3c64e', '#4a2a14', 1.6);
      z.f(kreis(0, 0, 10), '#e9b13b', TUSCHE, 5);
      z.f('M-4 -3a5 5 0 0 1 7 -1', null, '#fff3d8', 4, 0.85);
    } else if (b.wie === 'beere') {
      z.f(kreis(0, 0, 15), '#b8322a', TUSCHE, 5);
      z.f('M-7.5 -3a9 9 0 0 1 9 -6', null, '#fff3d8', 4, 0.85);
      z.f('M-3 12l3 4l3 -4', null, TUSCHE, 2.6, 0.75);
    } else {
      z.f('M-17 6C-18 34 -8 46 0 54C8 46 18 34 17 6Z', '#c98b3c', TUSCHE, 5);
      z.f('M-9 14C-10 30 -6 36 -2 42', null, '#fff3d8', 4, 0.85);
      z.f('M-23 6C-24 -12 -12 -20 0 -20C12 -20 24 -12 23 6C10 12 -10 12 -23 6Z', '#7d5a2f', TUSCHE, 5);
      z.f('M-14 -12L2 8M-3 -18L14 4M14 -12L-2 8M3 -18L-14 4', null, TUSCHE, 2.6, 0.75);
    }
    z.aus();
  };
  const stiel = (z, k, t) => {
    const u = t === Infinity ? 1 : (t - k.t0) / (k.t1 - k.t0);
    if (u <= 0) return;
    if (u >= 1 && k.fertig) {
      z.f(k.fertig[0], k.f, TUSCHE, 5);
      return z.f(k.fertig[1], null, k.h, k.fertig[2]);
    }
    const E = k.L * cl(u),
      l = [],
      r = [],
      m = [];
    for (let i = 0; i < k.P.length; i++) {
      let p = k.P[i];
      if (p.s > E) {
        const v = k.P[i - 1];
        if (!v) return;
        const q = (E - v.s) / (p.s - v.s);
        p = { x: v.x + (p.x - v.x) * q, y: v.y + (p.y - v.y) * q, tx: p.tx, ty: p.ty, s: E };
      }
      // die Spitze ist dünn und tastet beim Wachsen hin und her
      const nah = u < 1 ? cl(1 - (E - p.s) / 260) : 0,
        such = k.fest || !nah ? 0 : sin(t * 9 - p.s * 0.025) * 26 * nah * nah * min(1, (1 - u) * 5) * min(1, E / 200),
        d = ((k.d0 + ((k.d1 - k.d0) * p.s) / k.L) / 2) * (u < 1 && k.spitz ? 0.25 + 0.75 * cl((E - p.s) / 120) : 1),
        px = p.x - p.ty * such,
        py = p.y + p.tx * such;
      l.push(`${r1(px - p.ty * d)} ${r1(py + p.tx * d)}`);
      r.push(`${r1(px + p.ty * d)} ${r1(py - p.tx * d)}`);
      m.push(`${r1(px - p.ty * d * 0.35)} ${r1(py + p.tx * d * 0.35)}`);
      if (p.s >= E) break;
    }
    if (l.length < 2) return;
    const w = [`M${l.join('L')}L${r.reverse().join('L')}Z`, 'M' + m.join('L'), k.d1 * 0.35 + 1];
    if (u >= 1) k.fertig = w;
    z.f(w[0], k.f, TUSCHE, 5);
    z.f(w[1], null, k.h, w[2]);
  };
  const pflanzen = (z, l, t) => {
    for (const k of l)
      if (k.wie === 'ranke') {
        for (const b of k.blaetter) ding(z, b, t);
        stiel(z, k, t);
      } else ding(z, k, t);
  };
  const buchstaben = (z, L, farbe, licht, schatten, dick) => {
    for (const f of [0, 1, 2, 3])
      for (const l of L) {
        z.an(l.x, 0);
        if (!f) z.f(l.d, TUSCHE, TUSCHE, dick);
        else if (f === 1) z.f(l.d, farbe, farbe, 1.5);
        else if (f === 2) klein || z.f(l.licht, null, licht, 7);
        else if (l.schatten) z.f(l.schatten, null, schatten, 4.5, 0.62);
        z.aus();
      }
  };
  // ---------- Vögel ----------
  // o: Lage, blick 1 rechts oder -1 links, flug 0 sitzt oder 1 fliegt, kopf Neigung, auf Schnabel, schwanz
  const vogel = (z, art, o) => {
    const M = art === 'meise',
      ruecken = M ? '#7f9a5b' : '#8c6b46',
      flug = M ? '#5b86b5' : '#64492e',
      brust = M ? '#f1cf4f' : '#d2622f',
      schlag = sin(o.t * 46);
    z.an(o.x, o.y, o.w || 0, o.g * o.blick, o.g);
    const fluegel = (f) => {
      z.an(-6, 4, -14, 1, -0.15 + 0.85 * schlag);
      z.f('M-26 4C-52 34 -72 92 -58 138C-28 122 26 72 24 4Z', f, TUSCHE, 5);
      z.f('M-40 50C-48 76 -52 98 -50 118M-22 44C-28 66 -30 84 -30 102M-4 38C-8 54 -10 66 -12 80', null, TUSCHE, 2.6, 0.75);
      z.aus();
    };
    if (o.flug) fluegel(M ? '#44698f' : '#4c3722');
    else z.f('M-14 58L-16 82M-24 83H-8M6 58L6 82M-2 83H14', null, TUSCHE, 5);
    z.an(-46, 26, o.schwanz || 0);
    z.f('M4 -10C-32 0 -58 18 -78 40C-52 38 -24 32 2 18Z', M ? '#4f79a8' : '#6d5236', TUSCHE, 5);
    z.aus();
    z.f('M-58 22C-52 -8 -22 -24 8 -24C40 -24 56 0 48 26C38 54 12 62 -10 62C-40 62 -60 46 -58 22Z', ruecken, TUSCHE, 5);
    z.f('M24 -20C52 -14 54 22 38 40C26 54 10 58 -6 58C-16 44 -4 6 24 -20Z', brust);
    z.f('M-4 59C-20 60 -32 54 -38 46C-22 46 -8 42 -4 59Z', '#efe0c0');
    // Kopf dreht sich um den Hals
    z.an(22, -18, o.kopf || 0);
    z.f('M-26 6C-30 -28 -8 -50 16 -48C38 -46 46 -22 36 -4C26 14 -4 22 -26 6Z', M ? '#f6f1e2' : ruecken, TUSCHE, 5);
    if (M) {
      z.f('M-25 -8C-22 -34 -4 -48 16 -46C28 -45 36 -36 38 -26C18 -34 -4 -28 -25 -8Z', '#4f7fb5');
      z.f('M-27 -4C-8 -16 14 -20 39 -18M-24 6C-8 16 14 16 30 4', null, '#26415f', 6);
    } else z.f('M16 -46C38 -44 46 -22 36 -4C26 12 6 16 -8 12C-6 -10 -2 -36 16 -46Z', brust);
    const s = (o.auf || 0) * 13;
    z.an(37, -20, -s);
    z.f('M0 -8L26 1L0 3Z', M ? '#4a4038' : '#d9a441', TUSCHE, 4);
    z.aus();
    z.an(37, -18, s);
    z.f('M0 0L20 2L-2 7Z', M ? '#4a4038' : '#c08a30', TUSCHE, 4);
    z.aus();
    // ab und zu blinzelt er
    if ((o.t * 0.37 + (M ? 0.4 : 0)) % 1 < 0.035) z.f('M8 -25h12', null, TUSCHE, 4);
    else {
      z.f(kreis(15, -25, 6), '#241409');
      z.f(kreis(17, -27, 2), '#ffffff');
    }
    z.aus();
    if (o.flug) fluegel(flug);
    else {
      z.f('M-54 22C-34 -6 -8 -6 6 12C-4 40 -34 48 -66 42Z', flug, TUSCHE, 5);
      z.f('M-44 25C-28 14 -14 13 -2 17M-48 34C-32 28 -20 26 -10 28', null, M ? '#dfe9f2' : TUSCHE, M ? 4 : 2.6, 0.75);
    }
    z.aus();
  };
  // Sitzen: ruckartige Blicke, wippender Schwanz, kleine Hüpfer. n macht jeden Vogel anders
  const sitzen = (t, n) => {
      const b = (i) => ((sin(i * 91.7 + n * 13) * 43758.5) % 1) * 24,
        k = t * 0.9 + n,
        i = floor(k),
        h = (t * 0.31 + n * 0.37) % 1;
      return { kopf: b(i - 1) + (b(i) - b(i - 1)) * weich((k - i) * 7), schwanz: max(0, sin(t * 11 + n)) * 13 * (sin(t * 1.7 + n) > 0.55), huepf: h < 0.07 ? sin((h / 0.07) * PI) * 24 : 0 };
    },
    // Flug auf einem Bogen von a nach b, u 0 bis 1
    fliegen = (a, b, u, hoehe) => ({ x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u - sin(u * PI) * hoehe }),
    AST = { rot: [x.l - 12, -914], ecke: [560, -990], n: [x.n + 165, -572] };
  const rotkehlchen = (z, t) => {
    if (t === Infinity) return vogel(z, 'rot', { x: AST.rot[0], y: AST.rot[1], g: 1.12, blick: 1, t: 1 });
    const T0 = 1.1,
      u = (t - T0) / 1.2;
    if (u <= 0) return;
    if (u < 1) {
      const p = fliegen([x.g + 700, -660], AST.rot, 1 - (1 - u) ** 1.7, 90);
      return vogel(z, 'rot', { ...p, g: 1.12, blick: -1, w: 6 - 22 * weich(u * 3 - 2), flug: 1, t });
    }
    const s = sitzen(t, 1),
      l = t - T0 - 1.2,
      sing = l > 0.7 && (l - 0.7) % 5 < 1.9; // Schnabel hoch und trillern
    vogel(z, 'rot', { x: AST.rot[0], y: AST.rot[1] - (l < 0.25 ? sin(l * 4 * PI) * 26 : s.huepf), g: 1.12, blick: l < 0.12 ? -1 : 1, kopf: sing ? -16 + sin(t * 24) * 3 : s.kopf, auf: sing ? 0.5 + 0.5 * sin(t * 24) : 0, schwanz: s.schwanz, t });
  };
  // Die Meise fliegt zwischen Rahmen und n hin und her
  const meise = (z, t) => {
    if (t === Infinity) return vogel(z, 'meise', { x: AST.n[0], y: AST.n[1], g: 0.95, blick: -1, t: 1 });
    const l = t - 2.1;
    if (l <= 0) return;
    const D = 5.2,
      n = floor(l / D),
      u = (l % D) / 1.15,
      von = n ? (n % 2 ? AST.ecke : AST.n) : [-700, -640],
      nach = n % 2 ? AST.n : AST.ecke,
      blick = n % 2 || !n ? 1 : -1;
    if (u < 1) {
      const v = weich(u);
      return vogel(z, 'meise', { ...fliegen(von, nach, v, n ? 150 : 90), g: 0.95, blick, w: blick * (n ? -20 + 34 * v : 8 - 20 * v), flug: 1, t });
    }
    const s = sitzen(t, 2.6);
    vogel(z, 'meise', { x: nach[0], y: nach[1] - s.huepf, g: 0.95, blick: u > 2.4 ? -blick : blick, kopf: s.kopf, schwanz: s.schwanz, t });
  };
  // Schleife: jeder Vogel sitzt, fliegt hinüber, sitzt und kommt zurück. ab, zu: wann er losfliegt, dauer der Flug
  const RUNDE = 3 / 0.37; // Sekunden, dann gehen auch Blinzeln und Blicke glatt auf
  const pendeln = (z, art, u, a, b, g, ab, zu, dauer, hoehe, n) => {
    const t = u * RUNDE,
      hin = (u - ab) / dauer,
      her = (u - zu) / dauer,
      k = u * 8,
      i = floor(k),
      blicke = (j) => ((sin(((j + 8) % 8) * 91.7 + n * 13) * 43758.5) % 1) * 22,
      flug = hin > 0 && hin < 1 ? hin : her > 0 && her < 1 ? her : 0,
      dort = hin >= 1 && her < 1,
      weg = flug === hin && flug > 0;
    if (flug) {
      const v = weich(flug),
        [q, w] = weg ? [a, b] : [b, a],
        blick = w[0] > q[0] ? 1 : -1;
      return vogel(z, art, { ...fliegen(q, w, v, hoehe), g, blick, w: blick * (-16 + 28 * v), flug: 1, t });
    }
    // kurz vor dem Abflug dreht er sich um, davor hüpft er einmal
    const bald = (ab - u + 1) % 1 < 0.05 || (zu - u + 1) % 1 < 0.05,
      seit = dort ? u - ab - dauer : (u - zu - dauer + 1) % 1,
      [x0, y0] = dort ? b : a,
      zum = b[0] > a[0] === !dort ? 1 : -1;
    const hupf = seit > 0.16 && seit < 0.2 ? sin(((seit - 0.16) / 0.04) * PI) * 26 : 0,
      sing = art === 'rot' && !bald && seit > 0.22 && seit < 0.36;
    vogel(z, art, { x: x0, y: y0 - hupf, g, blick: bald ? zum : -zum, kopf: sing ? -16 + sin(t * 24) * 3 : bald ? 0 : blicke(i - 1) + (blicke(i) - blicke(i - 1)) * weich((k - i) * 7), auf: sing ? 0.5 + 0.5 * sin(t * 24) : 0, schwanz: seit < 0.1 ? max(0, sin(seit * 200)) * 13 : 0, t });
  };
  // Einzelne Blütenblätter segeln herab
  const blueten = (z, t) => {
    if (t === Infinity) return;
    for (let i = 0; i < 7; i++) {
      const l = (t - 2.2 - i * 1.1) / 7,
        u = l % 1;
      if (l < 0) continue;
      const n = i + floor(l) * 7,
        px = 200 + ((n * 0.618) % 1) * 2900;
      z.an(px + sin(u * 9 + n) * 90 - u * 120, -980 + u * 1300, sin(u * 11 + n) * 80, 0.7, 0.35 + 0.35 * abs(cos(u * 13 + n)));
      z.f('M0 0C-22 -8 -28 -36 -12 -46C-4 -48 4 -48 12 -46C28 -36 22 -8 0 0Z', n % 3 ? ROSA[1] : WEISS[1], TUSCHE, 4, min(1, u * 8, (1 - u) * 5));
      z.aus();
    }
  };
  const rahmen = (z) => {
    z.f('M-215 -905H785V105H-215Z', TUSCHE);
    z.f('M-203 -893H773V93H-203Z', '#e0ac3c');
    z.f('M-190 -880H760V80H-190Z', null, '#f9e09a', 7);
    z.f('M-148 -838H718V38H-148Z', '#24507f', TUSCHE, 12);
    z.f('M-122 -812H692V12H-122Z', null, '#6fa0c9', 5);
  };
  const ecken = (z) => {
    for (const [a, b] of [[-175, -865], [745, -865], [-175, 65], [745, 65]]) {
      z.an(a, b);
      z.f('M-40 -40H40V40H-40Z', '#a3322a', TUSCHE, 5);
      z.f('M0 -30C10 -10 10 -10 30 0C10 10 10 10 0 30C-10 10 -10 10 -30 0C-10 -10 -10 -10 0 -30Z', '#f0c75a', TUSCHE, 5);
      z.aus();
    }
  };
  const bild = (z, t, voegel) => {
    pflanzen(z, hinten, t);
    rahmen(z);
    pflanzen(z, grund, t);
    ecken(z);
    buchstaben(z, S.slice(1), '#6d231c', '#d0705c', '#2f0c09', 26);
    buchstaben(z, S.slice(0, 1), '#e3ad38', '#fff0b8', '#8a5410', 34);
    pflanzen(z, vorn, t);
    voegel();
  };
  return {
    dauer: RUNDE,
    runde(z, u) {
      kreislauf = u;
      bild(z, Infinity, () => {
        pendeln(z, 'rot', u, AST.rot, [x.h - 14, -914], 1.12, 0.36, 0.86, 0.07, 45, 1);
        pendeln(z, 'meise', u, AST.ecke, AST.n, 0.95, 0.12, 0.62, 0.12, 150, 2.6);
      });
      kreislauf = null;
    },
    kasten: klein ? [-260, -1000, bx + 520, 1260] : [-380, -1100, bx + 640, 1470],
    male(z, t = Infinity) {
      if (klein) {
        buchstaben(z, S, '#f7ecd2', null, null, 62);
        return pflanzen(z, vorn, t);
      }
      bild(z, t, () => {
        rotkehlchen(z, t);
        meise(z, t);
      });
      blueten(z, t);
    },
  };
}
