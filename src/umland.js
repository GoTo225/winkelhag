// Umland: Brücken mit Aufbau an Wegen, dazu Aquädukt, Bergwerk, Steinbruch, Wachturm und Zollhaus.
// umland-bruecke.js baut die Brücken, umland-aqua.js das Aquädukt, umland-berg.js Bergwerk und Steinbruch, umland-bau.js Turm und Zoll
import { BA, FORMEN } from './umland-bruecke.js';
import { buildAny } from './world.js';
import { pathHeights } from './lines.js';
import { aqua, AQUA } from './umland-aqua.js';
import { mine, bruch, MINE, BRUCH, bruchPlan, bergMalen } from './umland-berg.js';
import { wacht, zoll, WACHT, ZOLL, wachtHoch } from './umland-bau.js';
import { sample, hyp, clamp, local } from './util.js';
import { OHNEFELS } from './land.js';
import { MEHR } from './harbor-plan.js';
const UFER = (x) => (Math.abs(x) > 6 ? 0 : -1.4),
  bruecke = (o) => (c) => {
    const it = { t: 'path', cob: 1, bridge: 1, ...o };
    return buildAny(it, { ...c, h: UFER, self: pathHeights(it, UFER) });
  };
const stueck = (l) => [[null, 'Zufall'], ...l.map((n, i) => [i, n])],
  SEITEN = [[null, 'Von selbst'], [0, 'Vorn'], [1, 'Rechts'], [2, 'Hinten'], [3, 'Links']],
  bild = (bau, o) => (c) => bau({ x: 0, z: 0, rot: 0, seed: 7, h: 3, ...o }, { ...c, bs: [], ws: [], pic: true });
let WELT = null;
export const UMLAND = {
  build: { aqua, mine, bruch, wacht, zoll },
  names: { aqua: 'Aquädukt', mine: 'Bergwerk', bruch: 'Steinbruch', wacht: 'Wachturm', zoll: 'Zollhaus' },
  menu: {
    weg: [
      { name: 'Krämerbrücke', kind: 'bridge', o: { t: 'path', w: 3, cob: 1, bridge: 1, ba: 'kraem' }, bild: bruecke({ w: 3, ba: 'kraem', bf: 0, seed: 12, pts: [[-9, 0], [9, 0]] }) },
      { name: 'Gedeckte Brücke', kind: 'bridge', o: { t: 'path', w: 2.6, cob: 1, bridge: 1, ba: 'dach' }, bild: bruecke({ w: 2.6, ba: 'dach', bf: 0, seed: 12, pts: [[-7, 0], [7, 0]] }) },
      { name: 'Turmbrücke', kind: 'bridge', o: { t: 'path', w: 3, cob: 1, bridge: 1, ba: 'turm' }, bild: bruecke({ w: 3, ba: 'turm', bf: 0, seed: 12, pts: [[-9, 0], [9, 0]] }) },
    ],
    bes: [
      { name: 'Aquädukt', kind: 'line', o: { t: 'aqua', h: 5 }, demo: 'M-90 14C-40 -10 40 -10 95 12', bild: bild(aqua, { bf: 0, h: 4.4, pts: [[-7, 0], [7, 0]] }) },
      { name: 'Bergwerk', kind: 'box', o: { t: 'mine', h: 1 }, w: 11, d: 11, bild: bild(mine, { bf: 0, w: 10, d: 9.5 }) },
      { name: 'Steinbruch', kind: 'box', o: { t: 'bruch', h: 1 }, w: 12, d: 10, bild: bild(bruch, { bf: 0, w: 11, d: 9 }) },
      { name: 'Wachturm', kind: 'round', o: { t: 'wacht', h: 3 }, r: 1.9, bild: bild(wacht, { bf: 1, r: 1.9 }) },
      { name: 'Zollhaus', kind: 'box', o: { t: 'zoll', h: 2 }, w: 6, d: 5.6, bild: bild(zoll, { bf: 0, h: 1, w: 5.4, d: 5.2 }) },
    ],
  },
  paint: bergMalen,
  hoch: { mine: () => 9, bruch: () => 4.5, wacht: (it) => wachtHoch(it) + 4, zoll: (it) => it.h * 2.6 + 3, aqua: (it) => it.h + 2 },
  measure: {
    aqua: (it, was) => (was === 'h' ? it.h + ' m hoch' : Math.round(sample(it.pts, 1).at(-1).s) + ' m lang'),
    bruch: (it) => bruchPlan(it).n + ' Stufen',
  },
  panel: {
    aqua(it, { chips }) {
      chips('bf', stueck(AQUA), 'Bauart');
      chips('h', [[3.4, 'Niedrig'], [5, 'Mittel'], [7.5, 'Hoch'], [10, 'Sehr hoch']], 'Höhe');
    },
    mine(it, { chips }) {
      chips('bf', stueck(MINE), 'Schacht');
      chips('vs', SEITEN, 'Eingang');
    },
    bruch(it, { chips }) {
      chips('bf', stueck(BRUCH), 'Form');
      chips('vs', SEITEN, 'Offene Seite');
    },
    wacht: (it, { chips }) => chips('bf', stueck(WACHT), 'Form'),
    zoll(it, { chips }) {
      chips('bf', stueck(ZOLL), 'Form');
      chips('mat', [[null, 'Zufall'], ['fach', 'Fachwerk'], ['stein', 'Stein'], ['putz', 'Putz']], 'Wände');
    },
    // Jede Brücke im Weg lässt sich umbauen
    path: (it, { chips }) => {
      if (!it.bridge && !it.ba) return;
      chips('ba', [[null, 'Offen'], ['kraem', 'Mit Häusern'], ['dach', 'Gedeckt'], ['turm', 'Mit Türmen']], 'Brücke');
      if (!it.ba) return;
      chips('bf', stueck(FORMEN[it.ba]), 'Form');
      if (it.ba === 'kraem') chips('hh', [[null, 'Gemischt'], [1, 'Niedrig'], [2, 'Mittel'], [3, 'Hoch']], 'Häuser');
      if (it.ba === 'turm') chips('hh', [[null, 'Nach Länge'], [1, 'Niedrig'], [2, 'Mittel'], [3, 'Hoch']], 'Türme');
    },
  },
  handles: {
    aqua(add, it) {
      add(
        '',
        'high',
        'Höhe ändern',
        () => {
          const p = it.pts[it.pts.length >> 1];
          return [p[0], (WELT.M.get(it.id)?.out.top ?? it.h + 3.5) - 1.6, p[1]];
        },
        (e, { s, dy }) => (it.h = Math.round(clamp(s.h + dy / 38, 2.2, 12) * 5) / 5),
        { what: 'h' },
      );
    },
  },
  // Schlagbäume gehen auf, wenn jemand kommt
  life(W, scene, life) {
    let S = [];
    WELT = W;
    return {
      build() {
        S = [...W.M.values()].flatMap((n) => n.out.schranke || []);
      },
      tick() {
        if (!S.length) return;
        for (const s of S) s.soll = 0;
        for (const p of [...(life.people?.L || []), ...(life.people?.cars || [])]) for (const s of S) if (hyp(p.x - s.x, p.z - s.z) < s.r + (p.kind ? 2.4 : 0)) s.soll = 1;
      },
    };
  },
};
// Bäume weichen dem Aquädukt
let leitung = null; // Linien, gemerkt solange alle Bäume geprüft werden (vor und nach, siehe Nature.sync)
const linien = () => (WELT?.items || []).filter((i) => i.t === 'aqua' && i.pts.length > 1).map((i) => sample(i.pts, 1));
MEHR.push(Object.assign((x, z) => (leitung || linien()).some((l) => l.some((p) => hyp(p.x - x, p.z - z) < 1.7)), { vor: () => (leitung = linien()), nach: () => (leitung = null) }));
// Um den Steinbruch steht nur sein eigener heller Stein, nicht der graugrüne Fels der Hänge
let brueche = [],
  stand = 0;
OHNEFELS.push((x, z) => {
  const t = performance.now();
  if (t - stand > 4) brueche = WELT ? WELT.items.filter((i) => i.t === 'bruch') : [];
  stand = t;
  return brueche.some((it) => ((p) => Math.abs(p[0]) < it.w / 2 + 5 && Math.abs(p[1]) < it.d / 2 + 5)(local(it, x, z)));
});
export const brueckenName = (it) => BA[it.ba];
