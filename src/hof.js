// Bauernhof: Gutshof, Stall mit Koppel, Hühnerhof, Schweinestall, Taubenturm, Backhaus, Kelter, Heuschober, Bauerngarten, Obstwiese.
// hof-plan.js teilt auf, hof-haus.js baut die Häuser, hof-garten.js alles unter freiem Himmel, hof-teile.js den Kleinkram, hof-leben.js bewegt die Tiere
import { Frame } from './geo.js';
import { FOOT, clamp, local, hyp } from './util.js';
import { align, corner, stretch, dock } from './snap.js';
import { house } from './house.js';
import { treeG } from './nature.js';
import { hofbau, backhaus, kelter, heuschober, taubenturm } from './hof-haus.js';
import { hofplatz, koppel, bauerngarten, obstwiese as wiese, gartenplan } from './hof-garten.js';
import { gutshof, hofraum, hofName, stallkoppel, huehnerhof, schweinestall, obstwiese, garten } from './hof-plan.js';
import { hofleben } from './hof-leben.js';
Object.assign(FOOT, { hofbau: 1, backhaus: 1, kelter: 1, heuschober: 1, taubenturm: 1, gutshof: 1, stallkoppel: 1, huehnerhof: 1, schweinestall: 1, bauerngarten: 1, obstwiese: 1 });
const Q = Math.PI / 2,
  m1 = (v) => (Math.round(v * 10) / 10).toString().replace('.', ','),
  // kleinste Kante, größte Kante, Schrittweite der Größe
  MASZ = { gutshof: [10, 24], stallkoppel: [6.5, 24], huehnerhof: [4.4, 16], schweinestall: [4.6, 16], bauerngarten: [3.4, 20], obstwiese: [4, 30] };
const parts = { gutshof, stallkoppel, huehnerhof, schweinestall, obstwiese, bauerngarten: garten };
// Seite, die zum nächsten Weg schaut. Ohne Weg bleibt es die Seite zur Kamera
const seite = (W, it) => {
  let b = null;
  for (const p of W.paths)
    if (typeof p.id === 'number')
      for (const q of p.pts) {
        const [x, z] = local(it, q.x, q.z),
          dx = Math.abs(x) - it.w / 2,
          dz = Math.abs(z) - it.d / 2,
          d = hyp(Math.max(0, dx), Math.max(0, dz));
        if (d < 8 && (!b || d < b.d - 0.05)) b = { d, s: dz > dx ? (z > 0 ? 0 : 2) : x > 0 ? 1 : 3 };
      }
  if (b || it.t !== 'stallkoppel') return b ? b.s : 0;
  // Am Hang schaut der Stall mit den Türen bergauf
  const F = new Frame(it.x, 0, it.z, it.rot || 0),
    h = (x, z) => ((p) => W.T.h(p[0], p[2]))(F.p(x, 0, z)),
    dx = (h(it.w / 2, 0) - h(-it.w / 2, 0)) / it.w,
    dz = (h(0, it.d / 2) - h(0, -it.d / 2)) / it.d;
  return Math.max(Math.abs(dx), Math.abs(dz)) < 0.14 ? 0 : Math.abs(dz) >= Math.abs(dx) ? (dz > 0 ? 0 : 2) : dx > 0 ? 1 : 3;
};
const masz = (it) => (it.t === 'gutshof' ? hofName(it) + ', ' : '') + `${m1(it.w)} × ${m1(it.d)} m`;
function kinds(S, c, h) {
  const { W, view, snd } = c;
  let letzt = 0,
    vor = null;
  const zeig = (a, e, jetzt) => {
      const it = a.it;
      if (!a.on) {
        a.on = true;
        W.add(it);
        W.lite.set(it.id, Infinity);
      }
      it.v = seite(W, it);
      const n = performance.now(),
        voll = jetzt || n - letzt > 500;
      if (voll) letzt = n;
      W.sync(it, voll);
      const f = [...W.virt.values()].filter((p) => p.of === it.id).length;
      if (a.n !== undefined && a.n !== f) snd.clack(2, 0.9 + (f % 6) * 0.05);
      a.n = f;
      if (e) S.dim(masz(it), e);
    },
    // Größe für den nächsten Klick, damit die Vorschau stimmt
    naechst = (t) => (vor?.t === t ? vor : (vor = { t, w: t.w * (0.9 + Math.random() * 0.25), d: t.d * (0.9 + Math.random() * 0.25), seed: h.seed() })),
    gesetzt = (p, t) => {
      const n = naechst(t),
        it = { ...t.o, x: p.x, z: p.z, seed: n.seed, w: n.w, d: n.d, rot: S.snapping() ? align(W, p, view) : view.a, h: t.o.h || 2 };
      S.docks = S.snapping() ? dock(W, it) : [];
      return it;
    };
  return {
    hof: {
      hover(p, t, ov) {
        const it = gesetzt(p, t);
        ov.shape('ghost', it);
        for (const l of S.docks) ov.line('dock', l);
        return it; // damit die Verbindungen zu den Nachbarn aufscheinen
      },
      start(p, t) {
        const rot = S.snapping() ? align(W, p, view) : view.a,
          [m] = MASZ[t.o.t],
          n = naechst(t);
        return { it: { ...t.o, h: t.o.h || 2, rot, x: p.x, z: p.z, w: m, d: m, seed: n.seed }, on: false, p0: p, c0: S.snapping() ? corner(W, p, rot) : p, t };
      },
      drag(e, p, a) {
        const it = a.it,
          [m, M] = MASZ[it.t],
          [x0, z0] = local({ x: a.p0.x, z: a.p0.z, rot: it.rot }, p.x, p.z);
        if (!a.on && hyp(x0, z0) < 1.2) return;
        const f0 = { x: a.c0.x, z: a.c0.z, rot: it.rot },
          lim = (v) => (v < 0 ? -1 : 1) * clamp(Math.abs(v), m, M);
        let [lx, lz] = local(f0, p.x, p.z).map(lim);
        S.docks = [];
        if (S.snapping()) [lx, lz, S.docks] = stretch(W, f0, lx, lz, (q) => q === it);
        lx = lim(lx);
        lz = lim(lz);
        const f = new Frame(f0.x, 0, f0.z, it.rot).p(lx / 2, 0, lz / 2);
        Object.assign(it, { w: Math.abs(lx), d: Math.abs(lz), x: f[0], z: f[2] });
        zeig(a, e);
      },
      wheel(d, a, e) {
        a.it.h = clamp((a.it.h || 2) + d, 1, 3);
        if (a.on) zeig(a, e, true);
        S.dim(a.it.t === 'gutshof' ? 'Wohnhaus ' + (a.it.h === 1 ? '1 Stockwerk' : a.it.h + ' Stockwerke') : masz(a.it), e);
      },
      right(a, e) {
        a.it.seed = h.seed();
        if (a.on) zeig(a, e, true);
      },
      end(a) {
        if (!a.on) a.it = gesetzt(a.p0, a.t);
        vor = null;
        zeig(a, null, true);
        const it = a.it;
        S.docks = [];
        W.voll(it.id);
        // erst die Häuser, dann Zaun und Hof
        const l = [...W.virt.values()].filter((p) => p.of === it.id && p.t !== 'tree').sort((x, y) => !FOOT[x.t] - !FOOT[y.t]);
        W.site(l.map((p) => p.id), clamp(3 / l.length, 0.3, 0.9));
        snd.clack(8);
        c.save();
        c.select(it);
      },
    },
  };
}
// ---------- Werkzeugbilder ----------
const flach = (f) => ({ ...f, h: () => 0, y0: 0, ymin: 0, bs: [], open: () => true, free: () => true, hit: () => false, near: () => false, nearPath: () => null });
const BAU = { hofbau, hofplatz, koppel, gartenbeet: bauerngarten, obstgarten: wiese, taubenturm, house };
// setzt ein zusammengesetztes Ding aus seinen Teilen zusammen
const bildAus = (it) => (ctx) => {
  const c = flach(ctx),
    o = { id: 1, x: 0, z: 0, rot: 0.25, h: 1, ...it };
  let g = null;
  for (const p of parts[o.t](o, null)) {
    let q;
    if (p.t === 'tree') {
      q = treeG(p.k, (p.seed % 4) + 1);
      const P = q.P;
      for (let i = 0; i < P.length; i += 3) (P[i] = P[i] * p.s + p.x), (P[i + 1] *= p.s), (P[i + 2] = P[i + 2] * p.s + p.z);
    } else q = BAU[p.t](p, c);
    g = g ? g.add(q) : q;
  }
  return g;
};
const bildEin = (f, o) => (ctx) => f({ x: 0, z: 0, rot: 0.25, h: 2, ...o }, flach(ctx));
const dachArt = [[null, 'Zufall'], ['stein', 'Stein'], ['putz', 'Putz'], ['fach', 'Fachwerk'], ['ziegel', 'Backstein']],
  nah = (it) => it.w * it.d > 150;
export const HOF = {
  build: { hofbau, hofplatz, koppel, gartenbeet: bauerngarten, obstgarten: wiese, backhaus, kelter, heuschober, taubenturm },
  names: {
    gutshof: 'Gutshof', stallkoppel: 'Stall mit Koppel', huehnerhof: 'Hühnerhof', schweinestall: 'Schweinestall', taubenturm: 'Taubenturm', backhaus: 'Backhaus', kelter: 'Kelter', heuschober: 'Heuschober', bauerngarten: 'Bauerngarten', obstwiese: 'Obstwiese',
    hofbau: 'Stall', hofplatz: 'Hof', koppel: 'Koppel', gartenbeet: 'Garten', obstgarten: 'Obstwiese',
  },
  menu: {
    hof: [
      { name: 'Gutshof', kind: 'hof', o: { t: 'gutshof', h: 2 }, w: 18, d: 15, bild: bildAus({ t: 'gutshof', w: 16, d: 13, seed: 12, h: 2, roof: 'ziegel' }) },
      { name: 'Pferdestall', kind: 'hof', o: { t: 'stallkoppel', tier: 'pferd' }, w: 13, d: 11.5, bild: bildAus({ t: 'stallkoppel', w: 9, d: 8.6, seed: 5, tier: 'pferd', kahl: 1 }) },
      { name: 'Kuhstall', kind: 'hof', o: { t: 'stallkoppel', tier: 'kuh' }, w: 14, d: 10, bild: bildAus({ t: 'stallkoppel', w: 9.5, d: 8.4, seed: 8, tier: 'kuh', kahl: 1, roof: 'stroh' }) },
      { name: 'Hühnerhof', kind: 'hof', o: { t: 'huehnerhof' }, w: 7, d: 6, bild: bildAus({ t: 'huehnerhof', w: 5.2, d: 4.8, seed: 3, bau: 'stelze' }) },
      { name: 'Schweinestall', kind: 'hof', o: { t: 'schweinestall' }, w: 7.5, d: 7, bild: bildAus({ t: 'schweinestall', w: 5.8, d: 5.6, seed: 4 }) },
      { name: 'Taubenturm', kind: 'round', o: { t: 'taubenturm', h: 2 }, r: 1.45, bild: bildEin(taubenturm, { r: 1.4, seed: 4, form: 'rund' }) },
      { name: 'Backhaus', kind: 'box', o: { t: 'backhaus', h: 1 }, w: 4.4, d: 5.2, bild: bildEin(backhaus, { w: 4.2, d: 4.8, seed: 9, form: 'giebel' }) },
      { name: 'Kelter', kind: 'box', o: { t: 'kelter', h: 1 }, w: 8, d: 5.6, bild: bildEin(kelter, { w: 6.6, d: 5, seed: 6, form: 'halle' }) },
      { name: 'Heuschober', kind: 'box', o: { t: 'heuschober', h: 1 }, w: 4.6, d: 4, bild: bildEin(heuschober, { w: 4, d: 3.6, seed: 7, form: 'stadel' }) },
      { name: 'Bauerngarten', kind: 'hof', o: { t: 'bauerngarten' }, w: 8, d: 7, bild: bildAus({ t: 'bauerngarten', w: 5.4, d: 5, seed: 2, form: 'kreuz' }) },
      { name: 'Obstwiese', kind: 'hof', o: { t: 'obstwiese' }, w: 12, d: 9.5, bild: bildAus({ t: 'obstwiese', w: 6, d: 5.6, seed: 5, zaun: '', fleiss: 1 }) },
    ],
  },
  kinds,
  parts,
  // Höhe ohne Griff: diese Dinge haben keine Stockwerke
  flach: { stallkoppel: 1, huehnerhof: 1, schweinestall: 1, bauerngarten: 1, obstwiese: 1, backhaus: 1, kelter: 1, heuschober: 1 },
  hoch: {
    hofbau: (b) => (b.k === 'huehnerhaus' ? 3.4 : b.k === 'schweinehaus' ? 3.6 : 3 + Math.min(b.w, b.d) * 0.6),
    backhaus: (b) => 2.6 + Math.min(b.w, b.d) * 0.6,
    kelter: (b) => 3.4 + Math.min(b.w, b.d) * 0.6,
    heuschober: (b) => 3.4 + Math.min(b.w, b.d) * 0.45,
    taubenturm: (b) => 2.6 + (b.h || 2) * 1.35 + b.r * 1.7,
    gutshof: () => 5, stallkoppel: () => 3, huehnerhof: () => 2.4, schweinestall: () => 2.6, bauerngarten: () => 1.4, obstwiese: () => 2.4,
    hofplatz: () => 2, koppel: () => 1.2, gartenbeet: () => 1.6, obstgarten: () => 2.4,
  },
  paint: {
    gutshof(it, { c1, poly, pflaster }) {
      const [hof, ein] = hofraum(it),
        k = it.seed % 5;
      if (k < 3) for (const p of [hof, ein]) pflaster(p, [1, 3, 5][k], it.rot || 0);
      else for (const p of [hof, ein]) poly(c1, p, 'rgb(125,0,0)');
    },
    stallkoppel: tritt, schweinestall: tritt, huehnerhof: tritt,
    bauerngarten(it, { c1, line, poly }) {
      // Wege im Garten: festgetretene Erde, kein Gras zwischen den Beeten
      const [p] = garten(it),
        F = new Frame(p.x, 0, p.z, p.rot),
        P = gartenplan(p),
        q = (x, z) => ((a) => ({ x: a[0], z: a[2] }))(F.p(x, 0, z));
      poly(c1, [q(-p.w / 2, -p.d / 2), q(p.w / 2, -p.d / 2), q(p.w / 2, p.d / 2), q(-p.w / 2, p.d / 2)], 'rgb(40,122,0)');
      for (const [a, b, c, d] of P.wege) line(c1, [q(a, b), q(c, d)], 0.95, 'rgb(68,125,0)');
    },
  },
  measure: {
    gutshof: (it, was) => (was === 'h' ? 'Wohnhaus ' + (it.h === 1 ? '1 Stockwerk' : it.h + ' Stockwerke') : was === 'rot' ? grad(it) : masz(it)),
    ...Object.fromEntries(['stallkoppel', 'huehnerhof', 'schweinestall', 'bauerngarten', 'obstwiese', 'backhaus', 'kelter', 'heuschober'].map((k) => [k, (it, was) => (was === 'rot' ? grad(it) : was === 'h' ? '' : masz(it))])),
  },
  panel: {
    gutshof(it, { chips }) {
      if (Math.min(it.w, it.d) >= 12) chips('form', [[null, 'Nach Größe'], ['haken', 'Hakenhof'], ['drei', 'Dreiseithof'], ...(nah(it) && Math.min(it.w, it.d) >= 15.5 ? [['vier', 'Vierseithof']] : [])], 'Hof');
      chips('h', [[1, '1'], [2, '2'], [3, '3']], 'Wohnhaus');
      chips('mat', [[null, 'Zufall'], ['stein', 'Stein'], ['putz', 'Putz'], ['fach', 'Fachwerk']], 'Wohnhaus aus');
      chips('tier', [[null, 'Zufall'], ['kuh', 'Kühe'], ['pferd', 'Pferde']], 'Im Stall');
    },
    stallkoppel(it, { chips }) {
      chips('tier', [['pferd', 'Pferde'], ['kuh', 'Kühe']], 'Tiere');
      chips('bau', [[null, 'Zufall'], ['laube', 'Laubengang'], ['fach', 'Heuboden'], ['giebel', 'Giebel vorn'], ['traufe', 'Schlicht']], 'Stall');
      chips('mat', dachArt.filter((a) => a[0] !== 'fach'), 'Wände');
      chips('lage', [[null, 'Zufall'], ['hinten', 'Hinten'], ['seite', 'Seitlich']], 'Stall steht');
      chips('zaun', [[null, 'Zufall'], ['riegel', 'Balken'], ['kreuz', 'Gekreuzt'], ['flecht', 'Geflochten']], 'Zaun');
    },
    huehnerhof(it, { chips }) {
      chips('bau', [[null, 'Zufall'], ['stelze', 'Auf Stelzen'], ['stein', 'Aus Stein'], ['wagen', 'Auf Rädern']], 'Hühnerhaus');
      chips('zaun', [[null, 'Zufall'], ['flecht', 'Geflochten'], ['latten', 'Latten']], 'Zaun');
    },
    schweinestall(it, { chips }) {
      chips('bau', [[null, 'Zufall'], ['pult', 'Schräges Dach'], ['sattel', 'Giebel'], ['rund', 'Walmdach']], 'Stall');
      chips('mat', dachArt, 'Wände');
      chips('zaun', [[null, 'Zufall'], ['latten', 'Latten'], ['riegel', 'Balken'], ['flecht', 'Geflochten']], 'Zaun');
    },
    taubenturm(it, { chips }) {
      chips('form', [[null, 'Zufall'], ['rund', 'Rund'], ['eckig', 'Eckig'], ['acht', 'Achteckig'], ['stelze', 'Auf Pfosten']], 'Form');
      chips('h', [[1, 'Niedrig'], [2, 'Mittel'], [3, 'Hoch'], [4, 'Sehr hoch']], 'Höhe');
      chips('mat', dachArt.filter((a) => a[0] !== 'fach'), 'Wände');
    },
    backhaus(it, { chips }) {
      chips('form', [[null, 'Zufall'], ['giebel', 'Steinhaus'], ['fach', 'Fachwerk'], ['kuppel', 'Offene Laube']], 'Form');
    },
    kelter(it, { chips }) {
      chips('form', [[null, 'Zufall'], ['halle', 'Presshalle'], ['keller', 'Weinkeller'], ...(it.w >= 7 ? [['winkel', 'Weinlaube']] : [])], 'Form');
      chips('mat', [[null, 'Zufall'], ['stein', 'Stein'], ['putz', 'Putz']], 'Wände');
    },
    heuschober(it, { chips }) {
      chips('form', [[null, 'Zufall'], ['stadel', 'Stadel'], ['schraeg', 'Schräge Wände'], ...(Math.min(it.w, it.d) >= 3 ? [['speicher', 'Kornspeicher']] : []), ['rute', 'Offenes Dach']], 'Form');
    },
    bauerngarten(it, { chips }) {
      chips('form', [[null, 'Zufall'], ['kreuz', 'Kreuzweg'], ['reihen', 'Lange Beete'], ['rahmen', 'Mit Sitzplatz']], 'Beete');
      chips('za', [[null, 'Zufall'], ['latten', 'Latten'], ['flecht', 'Geflochten'], ['kreuz', 'Gekreuzt']], 'Zaun');
    },
    obstwiese(it, { chips }) {
      chips('frucht', [[null, 'Gemischt'], ['apfel', 'Äpfel'], ['birne', 'Birnen']], 'Obst');
      chips('form', [[null, 'Zufall'], ['reihen', 'Reihen'], ['versetzt', 'Versetzt'], ['allee', 'Mit Allee']], 'Bäume');
      chips('zaun', [[null, 'Zufall'], ['', 'Ohne'], ['riegel', 'Zaun'], ['hecke', 'Hecke']], 'Rand');
      chips('bienen', [[null, 'Ja'], [0, 'Nein']], 'Bienenhaus');
    },
  },
  life: (W, scene) => hofleben(W, scene),
};
const grad = (it) => (Math.round((((it.rot * 180) / Math.PI) % 360) + 360) % 360) + ' Grad';
// Zertretene Erde vor dem Stall und am Gatter
function tritt(it, { c1, dot, line, poly }) {
  const p = parts[it.t](it, null).find((q) => q.innen),
    F = new Frame(p.x, 0, p.z, p.rot),
    [x0, z0, x1, z1] = p.innen,
    q = (x, z) => ((a) => ({ x: a[0], z: a[2] }))(F.p(x, 0, z)),
    l = Math.min(x1 - x0, z1 - z0),
    schwein = it.t === 'schweinestall';
  // abgeweidet: kurzes Gras, nur wenige Blumen
  if (it.t === 'stallkoppel') poly(c1, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map((p) => q(...p)), 'rgb(34,98,0)');
  if (schwein) line(c1, [q(x0 + l / 2, (z0 + z1) / 2), q(x1 - l / 2, (z0 + z1) / 2)], l * 0.8, 'rgb(95,70,0)');
  else if (it.t === 'huehnerhof') dot(c1, F.p(p.streu[0], 0, p.streu[1] + 0.8)[0], F.p(p.streu[0], 0, p.streu[1] + 0.8)[2], 2.6, '120,90,0');
  for (const [k, x, z] of p.dinge) if (k !== 'heu') ((a) => dot(c1, a.x, a.z, 1.9, '95,60,0'))(q(x, z));
  const [s, u, w] = p.tor,
    a = p.zaun[s],
    b = p.zaun[(s + 1) % p.zaun.length],
    t = u / hyp(b[0] - a[0], b[1] - a[1]);
  ((c) => dot(c1, c.x, c.z, w * 1.3, '110,70,0'))(q(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t));
  // vor den Boxen
  const st = parts[it.t](it, null).find((o) => o.t === 'hofbau'),
    f = new Frame(st.x, 0, st.z, st.rot);
  if (!schwein && it.t !== 'huehnerhof') line(c1, [f.p(-st.w / 2 + 0.6, 0, st.d / 2 + 0.6), f.p(st.w / 2 - 0.6, 0, st.d / 2 + 0.6)].map((v) => ({ x: v[0], z: v[2] })), 2.6, 'rgb(70,128,0)');
}
