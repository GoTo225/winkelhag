// Neue Oberflächen für Wand, Dach und Holz. Siehe umbau.js
// it.um.fl.l = [{ o, m?, c?, a?, p?, n?, r? }], der letzte Eintrag, der passt, gilt.
//   o  worauf: wand oder nur stein, ziegel, putz, holz (Wände nach ihrem ersten Stoff), dach, balken, tuer, laden
//   m  Stoff aus STOFFE, fehlt = der alte bleibt    c  Farbe aus FARBEN, fehlt = Naturton des Stoffs    a  zweite Farbe 0 bis 7
//   x  diese Seite bleibt, wie sie war    p, n  Stelle und Richtung einer einzelnen Seite im Gebäude, ohne sie gilt der Eintrag überall    r  Halbmesser bei runden Wänden
// Woran ein Viereck zu erkennen ist, steht im fertigen Modell (TEILWERK in geo.js). Gemalt wird in shade-flaeche.js
import { Frame, G, K, M, FL, TEILWERK as TW } from './geo.js';
import { tiles } from './parts.js';
import { hex, clamp, hyp, mixc, rng, vary, TAU } from './util.js';
const lin = (o) => Object.fromEntries(Object.entries(o).map(([k, [name, v]]) => [k, { name, hex: v, c: hex(v) }]));
// Reihenfolge = Reihenfolge in der Leiste. Nie umbenennen oder löschen, gespeicherte Karten nennen den Schlüssel
export const FARBEN = lin({
  kalk: ['Kalkweiß', 0xf0ebdc],
  rahm: ['Rahm', 0xe8d8b0],
  ocker: ['Ocker', 0xcfac6e],
  honig: ['Honig', 0xa98757],
  apri: ['Aprikose', 0xd6a98a],
  rose: ['Altrosa', 0xc99e94],
  terra: ['Terrakotta', 0xae694e],
  blut: ['Ochsenblut', 0x86463b],
  wein: ['Weinrot', 0x6a2b38],
  salb: ['Salbei', 0xa9b592],
  moos: ['Moosgrün', 0x66763f],
  tann: ['Tannengrün', 0x35574a],
  span: ['Grünspan', 0x74a896],
  taub: ['Taubenblau', 0x8ba4b0],
  smal: ['Smalteblau', 0x3f6590],
  schi: ['Schieferblau', 0x55626e],
  sand: ['Sandstein', 0xc4ac80],
  stei: ['Steingrau', 0x9d998f],
  silb: ['Silbergrau', 0xa8a49a],
  umbr: ['Umbra', 0x6d5138],
  eich: ['Eiche', 0x8f6a42],
  nuss: ['Nussbaum', 0x4d3626],
  ruß: ['Rußschwarz', 0x35312f],
});
// Reine Kurzform für die Listen unten
const S = (o, name, m, c, x) => ({ o, name, m, c, ...x });
// deckt: verkleidet auch das Fachwerk. zweit: hat eine zweite Farbe. band: Zierband unter jeder Decke. ecken: Eckquader.
// heb: so weit kommt eine glatte Dachdeckung über die alte Unterlage. bild: Farbmuster aus einzelnen Ziegeln
export const STOFFE = {
  rauten: S('wand', 'Rautenziegel', FL.rauten, 'terra'),
  graete: S('wand', 'Fischgrätziegel', FL.graete, 'terra'),
  feldstein: S('wand', 'Feldstein', FL.feldstein, 'stei', { deckt: 1 }),
  quader: S('wand', 'Quader', FL.quader, 'sand', { deckt: 1, P: 0.8 }),
  schach: S('wand', 'Schachbrett', FL.schach, 'rahm', { deckt: 1, P: 0.8 }),
  moos: S('wand', 'Bemooster Stein', FL.moos, 'stei', { deckt: 1 }),
  kalk: S('wand', 'Kalkputz', FL.kalk, null, { putz: 1 }),
  eck: S('wand', 'Eckquader', FL.kalk, null, { putz: 1, ecken: 1, deckt: 1 }),
  kamm: S('wand', 'Kammputz', FL.kamm, null, { putz: 1 }),
  sgraffito: S('wand', 'Zierband', FL.kamm, null, { putz: 1, band: 1, zweit: 4, deckt: 1 }),
  ranken: S('wand', 'Rankenmalerei', FL.ranken, null, { putz: 1, zweit: 3, motiv: 1, P: 1 }),
  wappen: S('wand', 'Lilien und Rosen', FL.wappen, null, { putz: 1, zweit: 1, motiv: 1, P: 0.8 }),
  lehm: S('wand', 'Gekalkter Lehm', FL.lehm, 'kalk', { putz: 1 }),
  flecht: S('wand', 'Flechtwerk', FL.flecht, 'eich'),
  schindel: S('wand', 'Holzschindeln', FL.schindel, 'eich', { deckt: 1 }),
  schuppen: S('wand', 'Schieferschuppen', FL.schuppen, 'schi', { deckt: 1 }),
  leisten: S('wand', 'Leistenbretter', FL.leisten, 'eich', { deckt: 1, P: 0.25 }),
  biber: S('dach', 'Biberschwänze', M.biber, 'terra', { zie: 1 }),
  biberraute: S('dach', 'Rautendach', M.biber, 'terra', { zie: 1, bild: 'raute' }),
  glasur: S('dach', 'Glasierte Ziegel', FL.glasur, 'tann', { zie: 1 }),
  bunt: S('dach', 'Bunte Ziegel', FL.glasur, 'blut', { zie: 1, bild: 'bunt' }),
  dachschiefer: S('dach', 'Schiefermuster', M.spitz, 'schi', { zie: 1, bild: 'schiefer' }),
  dachschindel: S('dach', 'Dachschindeln', M.wood, 'silb', { zie: 1 }),
  stroh: S('dach', 'Strohdach', FL.stroh, 'honig', { heb: 0.16 }),
  kupfer: S('dach', 'Kupferdach', FL.kupfer, 'span', { heb: 0.05 }),
  platten: S('dach', 'Steinplatten', FL.platten, 'stei', { heb: 0.06 }),
  gras: S('dach', 'Grasdach', FL.gras, 'moos', { heb: 0.13 }),
  schnitz: S('holz', 'Kerbschnitt', FL.schnitz, null),
  bemalt: S('holz', 'Bauernmalerei', FL.bemalt, null, { zweit: 0 }),
  alt: S('holz', 'Verwittert', FL.alt, 'silb'),
};
export const AKZENTE = ['Ocker', 'Ochsenblut', 'Smalteblau', 'Tannengrün', 'Umbra', 'Schieferblau', 'Kalkweiß', 'Weinrot'];
export const AKZENTFARBEN = [0xbc9148, 0x9a463a, 0x65819e, 0x65865e, 0x73593f, 0x555960, 0xe2dbcb, 0x7c5482];
// Was zusammenpasst: Name, Wände (Stoff, Farbe, zweite Farbe) für Stein und für Putz, Dach, Balken, Türen und Läden
export const PALETTEN = [
  ['Hansestadt', [['quader', 'stei']], [['rauten', 'terra'], ['graete', 'blut']], [['bunt', 'blut'], ['kupfer', 'span']], ['schnitz', 'nuss'], ['', 'tann']],
  ['Alte Mühle', [['moos', 'stei'], ['feldstein', 'stei']], [['lehm', 'kalk'], ['flecht', 'eich']], [['gras', 'moos'], ['stroh', 'honig']], ['alt', 'silb'], ['alt', 'eich']],
  ['Schneiderzunft', [['quader', 'sand']], [['ranken', 'rahm', 3], ['ranken', 'taub', 2]], [['biberraute', 'terra']], ['bemalt', 'nuss', 0], ['bemalt', 'smal', 6]],
  ['Schieferberg', [['feldstein', 'schi'], ['moos', 'stei']], [['schuppen', 'schi'], ['kalk', 'kalk']], [['dachschiefer', 'schi'], ['platten', 'stei']], ['', 'ruß'], ['', 'span']],
  ['Weingut', [['feldstein', 'sand']], [['eck', 'ocker'], ['kamm', 'apri']], [['biber', 'terra'], ['biberraute', 'blut']], ['', 'umbr'], ['schnitz', 'wein']],
  ['Ratsherr', [['schach', 'rahm'], ['quader', 'sand']], [['wappen', 'kalk', 1], ['sgraffito', 'rahm', 4]], [['bunt', 'tann'], ['glasur', 'tann']], ['schnitz', 'nuss'], ['bemalt', 'blut', 6]],
  ['Almhütte', [['feldstein', 'stei']], [['schindel', 'silb'], ['leisten', 'eich']], [['dachschindel', 'silb'], ['platten', 'stei']], ['alt', 'eich'], ['bemalt', 'tann', 6]],
  ['Rosengarten', [['quader', 'rahm']], [['ranken', 'rose', 1], ['kalk', 'rose']], [['biber', 'wein'], ['dachschiefer', 'schi']], ['', 'kalk'], ['', 'salb']],
  ['Köhlerhof', [['moos', 'stei']], [['flecht', 'umbr'], ['leisten', 'ruß']], [['gras', 'moos'], ['stroh', 'eich']], ['alt', 'nuss'], ['', 'ocker']],
];
const HOLZ = ['balken', 'tuer', 'laden'],
  WAND = ['stein', 'ziegel', 'putz', 'holz'];
export const gruppe = (o) => (HOLZ.includes(o) ? 'holz' : o === 'dach' ? 'dach' : 'wand');
export const gruppen = { wand: WAND, dach: ['dach'], holz: HOLZ };
// ---------- Erkennen ----------
const lum = (c) => c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1;
function klasse(w, mk, st) {
  if (w >= TW.dach && w <= TW.kante) return 'dach';
  if (w === TW.balken) return 'balken';
  if (w === TW.tuer) return 'tuer';
  if (w === TW.laden) return 'laden';
  if (w === TW.mortel) return 'stein';
  if (w === TW.brett) return 'holz';
  if (w === TW.narbe) return 'putz';
  if (!w) {
    // aus Bauplänen, die ihre Wände selbst zusammensetzen
    if (st) return null;
    if (mk === M.wood || (mk >= M.fries && mk < M.quader)) return 'balken';
    if (mk >= M.tile && mk <= M.pfanne) return 'dach';
    if (mk !== M.putz && (mk < M.feld || mk > M.stuelp || (mk >= M.laden && mk < M.schuppe))) return null;
  }
  if (mk === M.stone || mk === M.bruch) return 'stein';
  if (mk >= M.verband && mk < M.bruch) return 'ziegel';
  if (mk === M.wood || mk >= M.schuppe) return 'holz';
  return 'putz';
}
// Zusammengehörige Vierecke: von q bis e, Klasse o, Teilwerk w, Mitte und Richtung der Außenseite v
export function teilen(g) {
  const [P, A, N, B, W] = g.D,
    L = [];
  for (let q = 0; q < g.n; ) {
    const a = q * 16,
      w = A[a + 3];
    let e = q + 1;
    while (e < g.n && A[e * 16 + 3] === w && A[e * 16] === A[a] && A[e * 16 + 1] === A[a + 1] && A[e * 16 + 2] === A[a + 2] && !((B[e] ^ B[q]) & 0x1f00)) e++;
    if (w < 1) {
      let v = -1,
        gr = -1;
      for (let i = q; i < e; i++) {
        const o = i * 12,
          f = B[i] & TW.VORN ? 1e6 : hyp(P[o + 6] - P[o], P[o + 7] - P[o + 1], P[o + 8] - P[o + 2]) * hyp(P[o + 9] - P[o + 3], P[o + 10] - P[o + 4], P[o + 11] - P[o + 5]);
        if (f > gr) (gr = f), (v = i);
      }
      const t = (B[q] >> 8) & 15,
        k = klasse(t, W[v] & 255, (B[q] >> 3) & 3),
        o = v * 12,
        ny = N[v * 6 + 1];
      // Fremdes ohne Kennung zählt nur, wo es wirklich Wand oder Dach ist
      if (k && (t || (k === 'dach' ? ny > 0.25 && ny < 0.97 : Math.abs(ny) < 0.3)))
        L.push({ q, e, o: k, w: t, ru: (B[q] >> 12) & 1, v, c: [0, 1, 2].map((i) => (P[o + i] + P[o + 3 + i] + P[o + 6 + i] + P[o + 9 + i]) / 4), n: [N[v * 6], ny, N[v * 6 + 2]] });
    }
    q = e;
  }
  return L;
}
export const rahmen = (it, c) => {
  const q = it.um?.fl?.q;
  if (q) return new Frame(q[0], q[3], q[1], q[2]);
  return it.pts ? new Frame(it.pts[0][0], c.h(it.pts[0][0], it.pts[0][1]), it.pts[0][1], 0) : new Frame(it.x, c.y0, it.z, it.rot || 0);
};
const dreh = (F, n) => [n[0] * F.c + n[2] * F.s, n[1], -n[0] * F.s + n[2] * F.c];
// Eintrag in Weltmaßen
const welt = (F, e) => {
  if (!e.p) return e;
  const p = F.p(...e.p),
    n = dreh(F, e.n);
  return { ...e, p, n, ax: e.r ? [p[0] - n[0] * e.r, p[2] - n[2] * e.r] : null };
};
export function passt(e, t) {
  // eine einzelne Seite nimmt alles, was in ihrer Mauer steckt, auch Steinlagen im Ziegel
  if (e.o !== t.o && !(WAND.includes(t.o) && (e.p ? WAND.includes(e.o) : e.o === 'wand'))) return false;
  if (!e.p) return true;
  if (e.ax) {
    if (!t.ru) return false;
    const r = hyp(t.c[0] - e.ax[0], t.c[2] - e.ax[1]);
    return t.o === 'dach' ? r < e.r + 0.35 : Math.abs(r - e.r) < 0.55;
  }
  if (t.ru) return false;
  const d = (t.c[0] - e.p[0]) * e.n[0] + (t.c[1] - e.p[1]) * e.n[1] + (t.c[2] - e.p[2]) * e.n[2],
    s = t.n[0] * e.n[0] + t.n[1] * e.n[1] + t.n[2] * e.n[2];
  if (e.o === 'dach') return s > 0.88 && Math.abs(d) < 0.8;
  if (e.o === 'balken') return s > 0.8 && Math.abs(d) < 0.45;
  if (e.o === 'laden' || e.o === 'tuer') return s > 0.25 && Math.abs(d) < 0.6;
  return s > 0.93 && Math.abs(d) < 0.38;
}
function treffer(L, p, n, will, min, tief) {
  let b = null,
    bd = 0.5;
  for (const t of L) {
    if (will && gruppe(t.o) !== will) continue;
    const x = p[0] - t.c[0],
      y = p[1] - t.c[1],
      z = p[2] - t.c[2],
      d = x * t.n[0] + y * t.n[1] + z * t.n[2];
    if (Math.abs(d) > tief || t.n[0] * n[0] + t.n[1] * n[1] + t.n[2] * n[2] < min) continue;
    const l = hyp(x - d * t.n[0], y - d * t.n[1], z - d * t.n[2]),
      s = Math.max(0, l - t.g) + Math.abs(d) * 0.4 + t.g * 0.01 + (t.w === TW.haut || t.w === TW.ziegel ? 0 : 0.02);
    if (s < bd) (bd = s), (b = t);
  }
  return b;
}
// Aus einem Treffer (Stelle p, Richtung n in der Welt) die Seite: Eintrag mit o, p, n, r in Gebäudemaßen. null: hier geht nichts
export function seite(L, F, p, n, will, d) {
  // sonst die Fläche gleich dahinter: ein Fenster gehört zu seiner Wand
  const b = treffer(L, p, n, will, 0.55, 0.3) || treffer(L, p, [-d[0], -d[1], -d[2]], will, 0.15, 0.45);
  if (!b) return null;
  const r3 = (v) => Math.round(v * 1000) / 1000 || 0,
    lok = (v) => [r3(v[0] * F.c - v[2] * F.s), r3(v[1]), r3(v[0] * F.s + v[2] * F.c)],
    e = { o: b.o };
  let q = b.c,
    m = b.n;
  if (b.ru) {
    // Achse aus den Streifen ringsum
    const a = achse(L.filter((t) => t.ru && t.o === b.o && Math.abs(t.c[1] - b.c[1]) < 2.5), b);
    if (!a) return null;
    e.r = r3(a[2]);
    const l = hyp(q[0] - a[0], q[2] - a[1]) || 1;
    m = [(q[0] - a[0]) / l, 0, (q[2] - a[1]) / l];
    q = [a[0] + m[0] * e.r, q[1], a[1] + m[2] * e.r];
  } else if (b.o !== 'dach') {
    const l = hyp(m[0], m[2]) || 1;
    m = [m[0] / l, 0, m[2] / l];
  }
  e.p = lok([q[0] - F.x, q[1] - F.y, q[2] - F.z]);
  e.n = lok(m);
  return e;
}
function achse(L, b) {
  let best = null;
  for (const t of L) {
    const k = b.n[0] * t.n[2] - b.n[2] * t.n[0];
    if (Math.abs(k) < 0.25 || b.n[0] * t.n[0] + b.n[2] * t.n[2] < -0.5) continue;
    // Schnitt der beiden Geraden nach innen
    const dx = t.c[0] - b.c[0],
      dz = t.c[2] - b.c[2],
      s = (dx * t.n[2] - dz * t.n[0]) / k,
      a = [b.c[0] + b.n[0] * s, b.c[2] + b.n[2] * s];
    if (s > -0.3 || s < -14) continue;
    const r = hyp(b.c[0] - a[0], b.c[2] - a[1]),
      v = Math.abs(hyp(t.c[0] - a[0], t.c[2] - a[1]) - r) + Math.abs(t.c[1] - b.c[1]) * 0.2 + r * 0.02;
    if (!best || v < best[3]) best = [...a, r, v];
  }
  if (!best || best[3] > 0.8) return null;
  if (b.o === 'dach') for (const t of L) if (hyp(t.c[0] - best[0], t.c[2] - best[1]) < 14 && (t.c[0] - best[0]) * t.n[0] + (t.c[2] - best[1]) * t.n[2] > 0) best[2] = Math.max(best[2], hyp(t.c[0] - best[0], t.c[2] - best[1]));
  return best;
}
// Halbe Größe jedes Teils, nur für die Suche unter dem Zeiger
export function suchliste(g) {
  const L = teilen(g),
    P = g.D[0];
  for (const t of L) {
    const o = t.v * 12;
    t.g = Math.min(hyp(P[o + 3] - P[o], P[o + 4] - P[o + 1], P[o + 5] - P[o + 2]), hyp(P[o + 9] - P[o], P[o + 10] - P[o + 1], P[o + 11] - P[o + 2])) * 0.5;
    // lange Wände: Abstand zum Rechteck statt zur Mitte
    t.g = Math.max(t.g, hyp(P[o + 6] - P[o], P[o + 7] - P[o + 1], P[o + 8] - P[o + 2]) * 0.5);
  }
  return L;
}
// ---------- Bauen ----------
// Teile eines zusammengesetzten Baus erben die Oberflächen des Ganzen, gemessen vom Ursprung des Ganzen aus
export const mitte = (it, hz) => {
  const [x, z, r] = it.pts ? [...it.pts[0], 0] : [it.x, it.z, it.rot || 0];
  return [x, z, r, hz(x, z)];
};
// Einzelne Seiten bekommt nur, wer nahe genug steht. So baut ein Klick an einem Turm nicht die ganze Burg neu
export function erbe(it, p, hz) {
  // Teile dürfen vom letzten Mal stammen
  if (p.um?.fl) {
    const { fl, ...um } = p.um;
    void fl;
    p.um = Object.keys(um).length ? um : undefined;
  }
  if (!it.um?.fl?.l.length || p.t === 'path') return p;
  const q = mitte(it, hz),
    F = new Frame(q[0], q[3], q[1], q[2]),
    nah = (e) => {
      if (!e.p) return true;
      const [x, , z] = F.p(...e.p);
      if (!p.pts) return !(p.r || p.w) || hyp(p.x - x, p.z - z) < (p.r || hyp(p.w, p.d || p.w) / 2) + 2.5;
      return p.pts.some(([a, b], i) => {
        const [c, d] = p.pts[i + 1] || [a, b],
          t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1));
        return hyp(a + (c - a) * t - x, b + (d - b) * t - z) < 6;
      });
    },
    l = it.um.fl.l.filter(nah);
  if (l.length) p.um = { ...p.um, fl: { l, q } };
  return p;
}
const RAUTE = (u, v, P) => Math.abs((((u / P) % 1) + 1) % 1 - 0.5) + Math.abs((((v / P) % 1) + 1) % 1 - 0.5),
  C = (k) => FARBEN[k].c,
  // Farbmuster aus Ziegeln: u entlang der Traufe von der Mitte aus, v die Schräge hinauf
  BILD = {
    raute: (u, v, c) => {
      const a = RAUTE(u, v, 3.2);
      return Math.abs(a - 0.5) < 0.09 ? c.map((x, i) => x * [0.36, 0.42, 0.52][i]) : a < 0.12 || a > 0.88 ? c.map((x, i) => x * [1.6, 1.7, 1.3][i] + 0.04) : c;
    },
    bunt: (u, v, c) => {
      const a = RAUTE(u, v, 4);
      return a < 0.1 ? C('tann') : a < 0.28 ? C('honig') : Math.abs(a - 0.5) < 0.075 ? C('ruß') : a > 0.9 ? C('honig') : a > 0.73 ? C('tann') : c;
    },
    schiefer: (u, v, c) => {
      const a = RAUTE(u, v, 2.8);
      return Math.abs(a - 0.5) < 0.1 ? c.map((x) => x * 1.7 + 0.05) : a < 0.14 || a > 0.86 ? mixc(c, C('wein'), 0.55) : c;
    },
  };
const quer = (n) => {
  const l = hyp(n[0], n[2]) || 1;
  return [n[2] / l, -n[0] / l];
};
const rest = (v, m) => ((v % m) + m) % m;
export function nach(g, it, c) {
  const l = it.um?.fl?.l;
  if (!l?.length || !g.n) return 0;
  const F = rahmen(it, c),
    E = l.map((e) => welt(F, e)),
    L = teilen(g),
    [P, A, N, , W] = g.D,
    weg = new Uint8Array(L.length),
    // Ebene Flächen je Eintrag: Mitte und Ausdehnung, damit Muster mittig sitzen und Stücke zusammenpassen
    G = E.map(() => []);
  let zahl = 0;
  const flaeche = (i, t) => {
    const n = t.o === 'dach' ? t.n : [t.n[0], 0, t.n[2]],
      d = t.c[0] * n[0] + t.c[1] * n[1] + t.c[2] * n[2],
      dach = t.o === 'dach';
    let f = G[i].find((f) => f.ru === t.ru && (t.ru ? hyp(t.c[0] - f.c[0], t.c[2] - f.c[2]) < 14 && dach === f.dach : f.n[0] * n[0] + f.n[1] * n[1] + f.n[2] * n[2] > (dach ? 0.97 : 0.995) && Math.abs(f.d - d) < (dach ? 0.9 : 0.2)));
    if (!f) G[i].push((f = { ru: t.ru, dach, n, d, c: t.c, X: quer(n), u0: 1e9, u1: -1e9, y0: 1e9, L: [], s: 0, z: 0, mx: 0, mz: 0 }));
    const [x, z] = f.X;
    for (let o = t.v * 12, k = o + 12; o < k; o += 3) {
      const u = P[o] * x + P[o + 2] * z;
      if (u < f.u0) f.u0 = u;
      if (u > f.u1) f.u1 = u;
      if (P[o + 1] < f.y0) f.y0 = P[o + 1];
    }
    f.mx += t.c[0];
    f.mz += t.c[2];
    f.z++;
    return f;
  };
  for (const t of L) {
    let k = -1;
    for (let j = E.length - 1; j >= 0 && k < 0; j--) if (passt(E[j], t)) k = j;
    t.k = k;
    if (k >= 0 && E[k].x) t.k = k = -1; // ausdrücklich wie vorher
    if (k < 0) continue;
    zahl++;
    t.s = STOFFE[E[k].m];
    t.f = flaeche(k, t);
    // Helligkeit: alte Unterschiede von Stein zu Stein bleiben erhalten
    const o = t.v * 6 + 3;
    t.h = lum([N[o], N[o + 1], N[o + 2]]);
    if (t.w === TW.haut || t.w === TW.ziegel || t.w === TW.balken || t.w === TW.wand || !t.w || t.w >= TW.tuer) (t.f.s += t.h), (t.f.L.push(t.h));
  }
  if (!zahl) return 0;
  for (const f of G.flat()) f.h = f.L.length ? f.s / f.L.length : 0;
  const farbe = (q, c) => {
      const o = q * 6 + 3;
      N[o] = c[0];
      N[o + 1] = c[1];
      N[o + 2] = c[2];
    },
    alt = (t) => {
      const o = t.v * 6 + 3;
      return [N[o], N[o + 1], N[o + 2]];
    },
    // Außenseite nach vorn schieben, die Seitenflächen wachsen mit
    schieb = (t, d) => {
      const a = t.v * 12,
        V = P.slice(a, a + 12);
      for (let o = t.q * 12; o < t.e * 12; o += 3)
        for (let k = 0; k < 12; k += 3)
          if (Math.abs(P[o] - V[k]) + Math.abs(P[o + 1] - V[k + 1]) + Math.abs(P[o + 2] - V[k + 2]) < 2e-4) {
            P[o] += t.n[0] * d;
            P[o + 1] += t.n[1] * d;
            P[o + 2] += t.n[2] * d;
            break;
          }
    },
    lage = (t, w) => {
      for (let o = t.q * 16 + 3; o < t.e * 16; o += 4) A[o] = w;
    },
    neu = []; // was zum Schluss dazukommt
  let nr = 0;
  const kreis = (t) => {
    const f = t.f,
      x = f.mx / f.z,
      z = f.mz / f.z,
      a = Math.atan2(t.c[0] - x, t.c[2] - z);
    return [a, hyp(t.c[0] - x, t.c[2] - z)];
  };
  for (const [i, t] of L.entries()) {
    if (t.k < 0) continue;
    const e = E[t.k],
      s = t.s,
      f = t.f,
      fc = e.c && FARBEN[e.c]?.c;
    if (HOLZ.includes(t.o)) {
      if (!s && !fc) continue;
      const k = clamp(t.h / (f.h || 1), 0.6, 1.5),
        z = fc || (s?.c && C(s.c)),
        ton = z && z.map((v) => v * k);
      for (let q = t.q; q < t.e; q++) {
        const w = W[q] & 255,
          mal = (w >= M.laden && w < M.ziffer) || (w >= M.fries && w < M.quader);
        if (w && w !== M.wood && !mal) continue;
        if (ton) farbe(q, ton);
        if (s && (mal || q === t.v || s === STOFFE.alt || t.o === 'laden')) W[q] = (W[q] & 768) | (s.m + (s.zweit !== undefined ? (e.a ?? s.zweit) & 7 : 0));
      }
      continue;
    }
    if (!s) {
      // gleicher Stoff, andere Farbe
      if (!fc) continue;
      const k = clamp((t.h / (f.h || 1)) ** 0.9, 0.5, 1.6),
        z = t.w === TW.mortel ? fc.map((v, j) => v * [0.5, 0.47, 0.43][j]) : t.w === TW.brett ? fc.map((v) => v * 0.32) : t.w === TW.dach && !W[t.v] ? fc.map((v) => v * 0.46) : t.w === TW.narbe ? null : fc.map((v) => v * k);
      if (z) for (let q = t.q; q < t.e; q++) farbe(q, z);
      continue;
    }
    if (t.o === 'dach') {
      const z = fc || C(s.c),
        st = t.w === TW.first,
        k = clamp((t.h / (f.h || 1)) ** 0.7, 0.72, 1.3);
      if (t.w === TW.kante) {
        const d = s === STOFFE.stroh ? z : mixc(z, C('nuss'), 0.7);
        for (let q = t.q; q < t.e; q++) farbe(q, d.map((v) => v * (0.7 + 0.3 * clamp(t.h * 4))));
        continue;
      }
      if (st) {
        const d = s === STOFFE.stroh ? mixc(z, C('nuss'), 0.35) : s === STOFFE.gras ? mixc(z, C('umbr'), 0.5) : mixc(z, [0.05, 0.045, 0.04], 0.18);
        for (let q = t.q; q < t.e; q++) {
          farbe(q, d.map((v) => v * clamp(0.75 + ((q * 7) % 5) * 0.02 + t.h * 0.6, 0.7, 1.2)));
          W[q] = s === STOFFE.stroh || s === STOFFE.dachschindel ? M.wood : M.tile;
        }
        if (s.heb > 0.1) for (let o = t.q * 12 + 1; o < t.e * 12; o += 3) P[o] += s.heb * 0.8;
        if (s === STOFFE.stroh) {
          const V = P.slice(t.v * 12, t.v * 12 + 12),
            m = (i, j) => [0, 1, 2].map((k) => (V[i * 3 + k] + V[j * 3 + k]) / 2),
            d = (i, j) => hyp(V[i * 3] - V[j * 3], V[i * 3 + 2] - V[j * 3 + 2]),
            [a, b] = d(0, 1) < d(0, 3) ? [m(0, 1), m(2, 3)] : [m(0, 3), m(1, 2)];
          neu.push(() => zierfirst(g, a, b, z, it));
        }
        continue;
      }
      if (s.zie) {
        if (t.w === TW.dach && !W[t.v]) {
          for (let q = t.q; q < t.e; q++) farbe(q, z.map((v) => v * 0.42));
          continue;
        }
        let u, v;
        if (t.ru) {
          const [a, r] = kreis(t);
          f.R = Math.max(f.R || 0, r);
          u = (a / TAU) * Math.max(4, Math.round((TAU * 2.6) / 2.4)) * 2.4;
        } else u = t.c[0] * f.X[0] + t.c[2] * f.X[1] - (f.u0 + f.u1) / 2;
        v = (t.c[1] - f.y0) / Math.max(0.3, hyp(t.n[0], t.n[2]));
        const ton = (s.bild ? BILD[s.bild](u, v, z) : z).map((x) => x * k);
        for (let q = t.q; q < t.e; q++) {
          farbe(q, ton);
          W[q] = s.m;
        }
        continue;
      }
      if (t.w === TW.ziegel) {
        weg[i] = 1;
        continue;
      }
      const kuppel = !!W[t.v]; // Hauben haben keine Unterlage, ihre Schuppen sind schon die Haut
      if (!kuppel) schieb(t, s.heb);
      let w = rest(-(f.u0 + f.u1) / 2, 8) / 8;
      if (t.ru) w = (rest(Math.floor((kreis(t)[0] / TAU) * 14 + 0.5), 16) + 0.5) / 16;
      lage(t, w * 0.979 + (nr++ & 1) * 0.0003);
      for (let q = t.q; q < t.e; q++) {
        farbe(q, z);
        W[q] = s.m + (t.ru ? FL.RUND : 0);
      }
      if (s === STOFFE.gras) {
        const V = P.slice(t.v * 12, t.v * 12 + 12);
        neu.push(() => halme(g, t, V, z, it));
      }
      continue;
    }
    // ---------- Wand ----------
    if (t.w === TW.haut || t.w === TW.narbe || (!t.w && t.e - t.q === 1 && W[t.v] >= M.feld)) {
      weg[i] = 1;
      continue;
    }
    if (t.w === TW.mortel) schieb(t, g.D[3][t.v] & TW.TIEF ? 0.15 : 0.02);
    else if (t.w === TW.brett) schieb(t, 0.05);
    const z = fc || (s.c ? C(s.c) : t.o === 'putz' ? alt(t) : C('rahm'));
    let w;
    if (t.ru) {
      const [a, r] = kreis(t);
      w = rest(a * r + (s.P || 0) / 2, 16) / 16;
    } else w = rest((s.P || 0.8) / 2 - (f.u0 + f.u1) / 2, 8) / 8;
    w = w * 0.9795;
    lage(t, w + (nr++ & 1) * 0.0003);
    const mk = s.m + (s.motiv ? (e.a ?? s.zweit) & 7 : 0) + (t.ru ? FL.RUND : 0);
    for (let q = t.q; q < t.e; q++) {
      farbe(q, z);
      W[q] = mk;
    }
    (f.W ??= []).push({ t, w, z, V: P.slice(t.v * 12, t.v * 12 + 12) });
    f.e = e;
    f.st = s;
    f.mk = mk;
  }
  // Stirnseiten der Wände um die Ecke liegen in derselben Ebene, sonst deckt sie der Eckpfosten
  const eben = G.flat().filter((f) => f.W && !f.ru);
  if (eben.length)
    for (const t of L) {
      if (t.ru || !(t.w === TW.wand || t.w === TW.mortel || t.w === TW.brett)) continue;
      for (let q = t.q; q < t.e; q++) {
        if (q === t.v) continue;
        const o = q * 12,
          n = q * 6;
        if (Math.abs(N[n + 1]) > 0.1) continue;
        for (const f of eben) {
          if (N[n] * f.n[0] + N[n + 2] * f.n[2] < 0.98) continue;
          const x = (P[o] + P[o + 6]) / 2,
            z = (P[o + 2] + P[o + 8]) / 2,
            u = x * f.X[0] + z * f.X[1];
          if (Math.abs(x * f.n[0] + z * f.n[2] - f.d) > 0.06 || u < f.u0 - 0.3 || u > f.u1 + 0.3) continue;
          const v = f.W[0];
          farbe(q, v.z);
          W[q] = f.mk;
          for (let k = q * 16 + 3; k < q * 16 + 16; k += 4) A[k] = v.w + (nr & 1) * 0.0003;
          nr++;
        }
      }
    }
  // Verkleidetes Fachwerk: die Balken vor der neuen Haut verschwinden
  const zu = G.flat().filter((f) => f.st?.deckt && !f.ru);
  if (zu.length)
    for (const [i, t] of L.entries()) {
      if (t.o !== 'balken' || t.w !== TW.balken) continue;
      for (const f of zu) {
        const d = t.c[0] * f.n[0] + t.c[2] * f.n[2] - f.d,
          u = t.c[0] * f.X[0] + t.c[2] * f.X[1];
        if (d > -0.05 && d < 0.17 && t.n[0] * f.n[0] + t.n[2] * f.n[2] > 0.9 && u > f.u0 - 0.1 && u < f.u1 + 0.1 && t.c[1] > f.y0 - 0.1) weg[i] = 1;
      }
    }
  if (weg.some(Boolean)) {
    const w = [12, 16, 6, 1, 1];
    let k = 0,
      q0 = 0;
    const nimm = (a, b) => {
      if (k !== a) g.D.forEach((o, j) => o.copyWithin(k * w[j], a * w[j], b * w[j]));
      k += b - a;
    };
    // erst was dazukommt, gemessen wird noch am alten Stand
    for (const [i, t] of L.entries())
      if (weg[i]) {
        nimm(q0, t.q);
        q0 = t.e;
      }
    nimm(q0, g.n);
    g.n = k;
  }
  // Zutaten der neuen Haut
  const cut = g.cut,
    alt0 = [g.mk, g.qk, g.wt, g.st, g.part, g.nrm, g.piv, g.same];
  g.cut = g.nrm = g.piv = null;
  g.wt = g.st = g.qk = g.same = 0;
  g.part = '';
  for (const f of neu) f();
  for (const f of G.flat())
    if (f.W && !f.dach) {
      if (f.st.band) zierband(g, f);
      if (f.st.ecken && !f.ru) eckquader(g, f, it);
    }
  [g.mk, g.qk, g.wt, g.st, g.part, g.nrm, g.piv, g.same] = alt0;
  g.cut = cut;
  return zahl;
}
// Zierband unter jeder Decke: auf Stücken, über denen die Wand aufhört
function zierband(g, f) {
  const Q = f.W.map(({ V, w, z }) => {
      const u = [0, 3, 6, 9].map((o) => V[o] * f.X[0] + V[o + 2] * f.X[1]),
        y = [1, 4, 7, 10].map((o) => V[o]);
      return { V, w, z, u0: Math.min(...u), u1: Math.max(...u), y0: Math.min(...y), y1: Math.max(...y), eben: y.filter((v) => v > Math.max(...y) - 0.02).length > 1 };
    }),
    a = (f.e.a ?? 4) & 7;
  for (const q of Q) {
    if (!q.eben || q.y1 - q.y0 < 0.24) continue;
    const m = (q.u0 + q.u1) / 2;
    if (!f.ru && Q.some((o) => o !== q && o.u0 < m && o.u1 > m && o.y0 < q.y1 + 0.06 && o.y1 > q.y1 + 0.06)) continue;
    const y1 = q.y1 - Math.min(0.15, (q.y1 - q.y0) * 0.15),
      y0 = Math.max(q.y0 + 0.02, y1 - 0.4);
    if (y1 - y0 < 0.18) continue;
    // Ecken der Außenseite, unten und oben
    const pt = [0, 3, 6, 9].map((o) => [q.V[o], q.V[o + 1], q.V[o + 2]]),
      un = pt.filter((p) => p[1] < (q.y0 + q.y1) / 2),
      ob = pt.filter((p) => p[1] >= (q.y0 + q.y1) / 2);
    if (un.length !== 2 || ob.length !== 2) continue;
    // von außen gesehen links zuerst, X zeigt nach rechts
    const X = f.ru ? quer(f.W.find((w) => w.V === q.V).t.n) : f.X,
      s = (a, b) => a[0] * X[0] + a[2] * X[1] - b[0] * X[0] - b[2] * X[1];
    un.sort(s);
    ob.sort(s);
    const n = f.ru ? f.W.find((w) => w.V === q.V).t.n : f.n,
      at = (i, y) => {
        const t = (y - un[i][1]) / (ob[i][1] - un[i][1]);
        return [0, 1, 2].map((j) => un[i][j] + (ob[i][j] - un[i][j]) * t + n[j] * 0.02);
      };
    g.qk = FL.band + a + (f.ru ? FL.RUND : 0);
    // der Angelpunkt zählt bei runden Wänden als Mitte des Streifens
    if (f.ru) g.piv = [0, 1, 2].map((j) => (at(0, y0)[j] + at(1, y1)[j]) / 2);
    g.quad(at(0, y0), at(1, y0), at(1, y1), at(0, y1), q.z, 0, null, q.w + 0.0006);
    g.piv = null;
    g.qk = 0;
  }
}
// Eckquader an beiden Enden, kurz und lang im Wechsel, nie in eine Öffnung
function eckquader(g, f, it) {
  const Q = f.W.map(({ V }) => {
      const u = [0, 3, 6, 9].map((o) => V[o] * f.X[0] + V[o + 2] * f.X[1]),
        y = [1, 4, 7, 10].map((o) => V[o]);
      return [Math.min(...u), Math.max(...u), Math.min(...y), Math.max(...y), [0, 3, 6, 9].map((o) => [V[o] * f.X[0] + V[o + 2] * f.X[1], V[o + 1]])];
    }),
    da = (u, y) => Q.some((q) => u > q[0] - 1e-3 && u < q[1] + 1e-3 && y > q[2] - 1e-3 && y < q[3] + 1e-3 && innen(q[4], u, y)),
    y1 = Math.max(...Q.map((q) => q[3])),
    r = rng(it.seed || 1, 811, Math.round(f.n[0] * 9), Math.round(f.n[2] * 9)),
    c = mixc(C('sand'), C('stei'), r() * 0.7),
    at = (u, y, o) => [f.X[0] * u + f.n[0] * (f.d + o), y, f.X[1] * u + f.n[2] * (f.d + o)];
  g.mk = M.stone;
  for (const e of [-1, 1]) {
    const u0 = e < 0 ? f.u0 : f.u1;
    let i = r.i(2);
    for (let y = f.y0; y < y1 - 0.2; i++) {
      const h = r.r(0.32, 0.4),
        l = (i % 2 ? 0.52 : 0.32) * r.r(0.94, 1.06),
        x = u0 - e * l;
      if ([[0.03, 0.03], [l, 0.03], [0.03, h - 0.02], [l, h - 0.02], [l * 0.5, h * 0.5]].every(([a, b]) => da(u0 - e * a, y + b))) {
        const [a, b] = [Math.min(u0 + e * 0.055, x), Math.max(u0 + e * 0.055, x)],
          t = 0.012;
        g.hex8([at(a, y + 0.006, -0.03), at(b, y + 0.006, -0.03), at(b, y + h - 0.006, -0.03), at(a, y + h - 0.006, -0.03), at(a + t, y + 0.006 + t, 0.055), at(b - t, y + 0.006 + t, 0.055), at(b - t, y + h - 0.006 - t, 0.055), at(a + t, y + h - 0.006 - t, 0.055)], vary(r, c, 0.12), 0, 1);
      }
      y += h;
    }
  }
  g.mk = M.box;
}
// Liegt u, y im Viereck?
function innen(q, u, y) {
  let s = 0;
  for (let i = 0; i < 4; i++) {
    const a = q[i],
      b = q[(i + 1) % 4],
      k = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (u - a[0]);
    if (Math.abs(k) < 1e-6) continue;
    if (s && Math.sign(k) !== s) return false;
    s = Math.sign(k);
  }
  return true;
}
// Gekreuzte Haselruten halten den First aus Stroh
function zierfirst(g, a, b, c, it) {
  const r = rng(it.seed || 1, 821, Math.round(a[0] * 8), Math.round(a[2] * 8)),
    l = hyp(b[0] - a[0], b[2] - a[2]) || 1,
    q = [-(b[2] - a[2]) / l, (b[0] - a[0]) / l],
    k = mixc(C('nuss'), c, 0.15),
    at = (p, o, y) => [p[0] + q[0] * o, p[1] + y, p[2] + q[1] * o];
  g.wt = TW.first;
  g.mk = M.wood;
  for (const s of [-1, 1]) {
    g.tube(at(a, s * 0.1, 0.05), at(b, s * 0.34, -0.16), 0.014, vary(r, k, 0.2), 3);
    g.tube(at(a, s * 0.34, -0.16), at(b, s * 0.1, 0.05), 0.014, vary(r, k, 0.2), 3);
  }
  g.tube(at(a, 0.35, -0.17), at(b, 0.35, -0.17), 0.016, vary(r, k, 0.2), 3);
  g.tube(at(a, -0.35, -0.17), at(b, -0.35, -0.17), 0.016, vary(r, k, 0.2), 3);
  g.mk = M.box;
  g.wt = 0;
}
// Büschel und Blumen auf dem Grasdach
function halme(g, t, V, c, it) {
  const r = rng(it.seed || 1, 831, Math.round(t.c[0] * 8), Math.round(t.c[1] * 8), Math.round(t.c[2] * 8)),
    F = hyp(V[3] - V[0], V[4] - V[1], V[5] - V[2]) * hyp(V[9] - V[0], V[10] - V[1], V[11] - V[2]),
    n = Math.min(14, Math.round(F * 4.5 + r()));
  for (let i = 0; i < n; i++) {
    const u = r(),
      v = r(),
      p = [0, 1, 2].map((j) => (V[j] * (1 - u) + V[3 + j] * u) * (1 - v) + (V[9 + j] * (1 - u) + V[6 + j] * u) * v + t.n[j] * 0.02),
      bl = r.is(0.07);
    g.leaf([p[0], p[1] + 0.02, p[2]], r.r(0.16, 0.34), [t.n[0] * 0.5, 0.85, t.n[2] * 0.5], bl ? r.p([[0.62, 0.55, 0.12], [0.7, 0.68, 0.62], [0.5, 0.2, 0.42]]) : vary(r, c.map((x) => x * 1.15), 0.25), K.leaf);
  }
}
// ---------- Muster für die Leiste ----------
// Ein Mauerstück, ein Stück Dach oder ein Stück Fachwerk mit Laden
function probe(k) {
  const s = STOFFE[k],
    g = new G(7),
    m = { L: 2.2, at: (u, v, o) => [u - 1.1, v, o] };
  g.vo = 0;
  if (s.o === 'wand') {
    g.wt = TW.wand;
    g.mk = M.putz;
    g.same = 1;
    g.hx(m, 0, 2.2, 0, 2.2, -0.5, 0, C('rahm'));
    g.same = g.wt = 0;
  } else if (s.o === 'dach') {
    const c = 0.72,
      n = 0.694,
      d = { at: (u, v, o) => [u - 1.3, v * n + o * c, -v * c + o * n] };
    tiles(g, d, 2.6, () => [0, 2.6], 'ziegel', C(s.c), rng(5), []);
    g.wt = TW.first;
    g.mk = M.tile;
    for (let i = 0; i < 6; i++) g.hx(d, (i * 2.6) / 6, ((i + 1) * 2.6) / 6 - 0.01, 2.5, 2.72, -0.06, 0.12, C(s.c));
  } else {
    const h = C('nuss');
    g.mk = M.putz;
    g.hx(m, 0, 2.2, 0, 2.2, -0.3, 0, C('rahm'));
    g.mk = M.wood;
    g.wt = TW.balken;
    for (const [a, b, u, v] of [[0, 2.2, 0, 0.34], [0, 2.2, 1.86, 2.2], [0, 0.34, 0.34, 1.86], [1.86, 2.2, 0.34, 1.86]]) g.hx(m, a, b, u, v, 0, 0.1, h);
    g.wt = TW.tuer;
    g.hx(m, 0.62, 1.58, 0.34, 1.86, 0, 0.07, C('taub'));
  }
  g.wt = 0;
  const z = { t: '', x: 0, z: 0, seed: 7, um: { fl: { l: gruppen[s.o].map((o) => ({ o, m: k })) } } };
  nach(g, z, { y0: 0, h: () => 0 });
  return g;
}
export const MUSTER = new Map(Object.entries(STOFFE).map(([k, s]) => ['fl-' + k, { k: 'fl-' + k, name: s.name, gruppe: 'Oberflächen', abbild: () => probe(k) }]));
