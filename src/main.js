import { ende } from './auftakt.js';
import * as T from '../vendor/three.webgpu.js';
import { U, WL, pieceMat, sonne } from './shade.js';
import { Terrain, PLAY, N } from './terrain.js';
import { STUFE, MEHR, stufeVon } from './mass.js';
import { World, buildAny, freeCtx } from './world.js';
import { Sky } from './sky.js';
import { Post } from './post.js';
import { Lod } from './lod.js';
import { laden } from './sieb.js';
import { Weit } from './weit.js';
import { ruhe, ruhig } from './ruhe.js';
import { Life } from './life.js';
import { Sound } from './audio.js';
import { village } from './gen.js';
import { vollbild } from './vollbild.js';
import { KARTEN, WALD, GROSS, anlegen, skizze, code, lies, echt, wuerfel } from './karten.js';
import { treeG, TREES } from './nature.js';
import { BAU, TURM, HELM, CHOR, FORM, GLAS, MOTIV } from './church.js';
import { radierer } from './radierer.js';
import { magic } from './magic.js';
import { menu, NAMES, PANEL } from './extra.js';
import { brueckenName } from './umland.js';
import { DECOS } from './props.js';
import { PAL } from './parts.js';
import { ell, joins } from './join.js';
import { spanne } from './fluegel.js';
import { Frame, entlasse } from './geo.js';
import { smooth, clamp, lerp, hyp, FOOT, sample, inside } from './util.js';
import { dachwahl, putz } from './passend.js';
import { input } from './input.js';
import { pathHeights } from './lines.js';
import { shift } from './handles.js';
import { checkItems } from './saves.js';
import { villages } from './villages.js';
import { guide } from './guide.js';
import { photo } from './photo.js';
import { detail } from './detail.js';
import { abbild } from './zutat.js';
import { txt, uhr, EN, wechsleSprache } from './sprache.js';
import { VERSION } from './version.js';
import { NEUES } from './neues.js';
const $ = (s) => document.querySelector(s),
  cv = $('#c'),
  store = {
    get(k) {
      try {
        return JSON.parse(localStorage.getItem('winkelhag.' + k));
      } catch {
        return null;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem('winkelhag.' + k, JSON.stringify(v));
        return true;
      } catch {
        return false;
      }
    },
  };
// WebGPU, sonst WebGL 2. #webgl erzwingt WebGL 2 zum Testen
const panne = (s, rat) => {
    $('#load').classList.remove('off');
    $('#load').innerHTML = `<img src="schrift/winkelhag.svg" alt="Winkelhag"><p>${txt(s)}</p><p>${txt(rat)}</p>`;
  },
  R = new T.WebGPURenderer({ canvas: cv, powerPreference: 'high-performance', antialias: false, forceWebGL: location.hash.includes('webgl') });
try {
  await R.init();
  ruhig(R);
} catch (e) {
  panne('Dein Browser kann das Dorf leider nicht zeichnen.', 'Nimm einen aktuellen Browser und schalte in den Einstellungen die Hardwarebeschleunigung ein.');
  throw e;
}
R.onDeviceLost = (i) => {
  console.error('Grafikkarte verloren:', i.message);
  panne('Die Grafikkarte hat kurz aufgegeben. Dein Dorf ist gesichert.', 'Lade die Seite neu, dann geht es weiter.');
};
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFShadowMap;
R.toneMapping = T.NoToneMapping;
R.outputColorSpace = T.LinearSRGBColorSpace; // post.js rechnet selbst um
R.info.autoReset = false;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(34, 1, 0.8, 1500),
  ter = new Terrain(scene, R),
  W = new World(scene, ter),
  sky = new Sky(scene),
  post = new Post(R),
  lod = new Lod(R),
  weit = STUFE ? new Weit(scene, W.mat, lod, ter) : null,
  life = new Life(scene, W),
  snd = new Sound();
cam.coordinateSystem = R.coordinateSystem;
sonne(sky.l);
// ---------- Einstellungen und Umgebung ----------
const Q = {
  hoch: { px: 1.5, s: 4, g: 1, ao: true, dof: 1, ray: 1, rel: 1, sh: 4096, n: 2, w: 2, lod: 0.7, leaf: [80, 0.45] },
  mittel: { px: 1, s: 4, g: 0.6, ao: true, dof: 1, rel: 0.4, sh: 2048, n: 4, w: 3, aoN: 9, lod: 0.9, leaf: [60, 0.35] },
  flott: { px: 0.87, s: 4, g: 0.3, ao: false, dof: 0, sh: 2048, n: 8, w: 6, lod: 1.2, leaf: [36, 0.22] },
};
const E = { t: 16.6, run: false, season: 1, wx: 0, fest: false, q: 'hoch', ...store.get('env') };
let wx = { grey: 0, rain: 0, snow: 0, s: new T.Vector4(0, 1, 0, 0) };
wx.s.setComponent(1, 0).setComponent(E.season, 1);
const view = { x: 0, z: 0, y: 1, d: 62, a: 0.7, e: 0.52 },
  goal = { ...view };
// ---------- Speichern, Rückgängig ----------
let hist = [],
  fut = [],
  pend = null; // Stand vor der laufenden Handlung
// Höhen in Stücken: was sich nicht geändert hat, teilen sich alle Stände. STK durch 3 teilbar, siehe pack
const STK = 6144;
let stuecke = [];
const hoehen = () => {
  const G = ter.G,
    l = [];
  for (let a = 0, k = 0; a < G.length; a += STK, k++) {
    const o = stuecke[k],
      e = Math.min(G.length, a + STK);
    let i = a;
    if (o) while (i < e && o[i - a] === G[i]) i++;
    l.push(o && i === e ? o : G.slice(a, e));
  }
  return (stuecke = l);
};
const gleich = (a, b) => a.every((v, i) => v === b[i] || v.every((x, j) => x === b[i][j]));
const ganz = (h) => {
  if (!Array.isArray(h)) return h;
  stuecke = h;
  const G = new Float32Array(N * N);
  h.forEach((v, k) => G.set(v, k * STK));
  return G;
};
const snap = () => ({ i: JSON.stringify(W.items), h: hoehen() });
// Handlung abschließen. Hat sich nichts geändert, entsteht kein Schritt
const commit = () => {
  if (!pend) return true;
  const p = pend;
  pend = null;
  if (p.i === JSON.stringify(W.items) && gleich(p.h, hoehen())) return false;
  hist.push(p);
  if (hist.length > 60) hist.shift();
  fut = [];
  btns();
  return true;
};
// mark() vor einer Änderung, save() danach: das ist genau ein Schritt
const mark = () => {
  inp.endNudge();
  if (commit()) vil.dirt();
  pend = snap();
};
const apply = (s) => {
  const a = new Map(W.items.map((i) => [i.id, i])),
    g = group.map((i) => i.id);
  W.items = JSON.parse(s.i).map((n) => {
    const o = a.get(n.id);
    if (o) {
      for (const k in o) delete o[k];
      return Object.assign(o, n);
    }
    return n;
  });
  W.id = Math.max(W.id, 1, ...W.items.map((i) => i.id + 1));
  const glatt = gleich(s.h, hoehen());
  if (!glatt) ter.load(ganz(s.h), true);
  // auf großen Karten nur vergleichen, was sich geändert hat, wenn das Gelände gleich bleibt
  if (glatt && STUFE) W.lv++;
  else W.tv++;
  pickAll(g.map((i) => W.get(i)).filter(Boolean));
  W.ruhig();
  det.nach();
};
// laufende Handlung verwerfen
const revert = () => {
  if (!pend) return;
  const p = pend;
  pend = null;
  apply(p);
};
const step = (from, to) => {
    inp.endNudge();
    if (inp.act?.kind || inp.hd) return inp.cancel();
    commit();
    if (!from.length) return;
    to.push(snap());
    apply(from.pop());
    btns();
    vil.dirt();
  },
  undo = () => step(hist, fut),
  redo = () => step(fut, hist);
const texte = new WeakMap(); // Stück -> Text. Jedes Stück hat ein Vielfaches von 3 Bytes, darum passen die Texte aneinander
const text = (h) => {
  let t = texte.get(h);
  if (t) return t;
  const b = new Uint8Array(Int16Array.from(h, (v) => Math.round(v * 400)).buffer);
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  texte.set(h, (t = btoa(s)));
  return t;
};
const pack = () => ({ v: 1, items: W.items, h: hoehen().map(text).join('') });
const unpack = (d, soft) => {
  const b = Uint8Array.from(atob(d.h), (c) => c.charCodeAt(0)),
    a = new Int16Array(b.buffer);
  const gr = stufeVon(a.length);
  if (gr < 0) throw Error('Datei passt nicht');
  return { gr, i: JSON.stringify(checkItems(d.items, soft)), h: Float32Array.from(a, (v) => v / 400) };
};
const save = () => {
  if (commit()) vil.dirt();
};
// ---------- Werkzeuge ----------
const I = {
  sel: '<path d="M6 3l13 8-6 1.5L10 19z"/>',
  up: '<path d="M3 19c5 0 5-9 9-9s4 9 9 9M12 7V2m-2.5 2.5L12 2l2.500 2.500"/>',
  down: '<path d="M3 9c5 0 5 9 9 9s4-9 9-9M12 3v7m-2.500-2.500L12 10l2.500-2.500"/>',
  flat: '<path d="M3 16h18M3 20h18M7 11l5-4 5 4"/>',
  dig: '<path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>',
  flower:
    '<circle cx="12" cy="8" r="2"/><path d="M12 6c0-4 4-3 2 1 4-1 4 3 0 2 2 4-2 5-2 1 0 4-4 3-2-1-4 1-4-3 0-2-2-4 2-5 2-1M12 11v10M12 17c-3 0-4-2-4-3"/>',
  radier: '<path d="M4.600 13.800l8.600-8.600a2 2 0 0 1 2.800 0l3.600 3.600a2 2 0 0 1 0 2.800L13 18.200l-1.800 1.800H8.600l-4-3.400a2 2 0 0 1 0-2.800zM9.400 9l6.600 6.400M13 20h7"/>',
  del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  undo: '<path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6"/>',
  redo: '<path d="M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.500 8.500h.01M15.500 15.500h.01M12 12h.01M15.500 8.500h.01M8.500 15.500h.01" stroke-width="2.600"/>',
  new: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>',
  save: '<path d="M4 4h13l3 3v13H4zM8 4v5h7V4M8 20v-6h8v6"/>',
  datei: '<path d="M12 3v12m-4-4l4 4 4-4M4 20h16"/>',
  load: '<path d="M12 15V3m-4 4l4-4 4 4M4 20h16"/>',
  cam: '<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
  snd: '<path d="M4 10v4h4l5 4V6L8 10zM17 9c1.500 2 1.500 4 0 6M19.500 6.500c3 4 3 7 0 11"/>',
  mute: '<path d="M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4"/>',
  help: '<path d="M8.500 9a3.500 3.500 0 1 1 5 3c-1 .6-1.500 1-1.500 2.500M12 18h.01"/>',
  play: '<path d="M7 4l12 8-12 8z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  spring: '<path d="M12 21V11M12 14c-5 0-7-3-7-6 5 0 7 3 7 6zM12 11c0-4 3-6 7-6 0 4-3 6-7 6z"/>',
  summer:
    '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>',
  autumn: '<path d="M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19l8-8"/>',
  winter: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500"/>',
  clear: '<circle cx="12" cy="12" r="4.500"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2"/>',
  cloud: '<path d="M7 18a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500 1A3.500 3.500 0 0 1 17 18z"/>',
  rain: '<path d="M7 14a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500 1A3.500 3.500 0 0 1 17 14zM8 17l-1 3M12.500 17l-1 3M17 17l-1 3"/>',
  move: '<path d="M12 3v18M3 12h18M9.500 5.500L12 3l2.500 2.500M9.500 18.500L12 21l2.500-2.500M5.500 9.500L3 12l2.500 2.500M18.500 9.500L21 12l-2.500 2.500"/>',
  zug: '<path d="M5 4v16M9 12h11M15.500 7.500L20 12l-4.500 4.500"/>',
  high: '<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>',
  rot: '<path d="M19 12a7 7 0 1 1-2.500-5.400M17 2v5h-5"/>',
  copy: '<path d="M8 8h11v12H8zM16 8V4H5v12h3"/>',
  plus: '<path d="M12 6v12M6 12h12"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  fold: '<path d="M6 9.500l6 6 6-6"/>',
  pen: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  dorf: '<path d="M2 12l5-5 5 5v8H2zM12 11l5-4 5 4v9H12M6 20v-4h2v4"/>',
  snap: '<path d="M7 4v7a5 5 0 0 0 10 0V4M4 4h6M14 4h6M4 8h6M14 8h6"/>',
  river: '<path d="M5 3c6 3-3 7 4 10s1 6 4 8M13 3c6 3-3 7 4 10s1 6 4 8"/>',
  sea: '<path d="M2 9c3-3 5-3 7 0s4 3 6 0 4-3 7 0M2 14c3-3 5-3 7 0s4 3 6 0 4-3 7 0M2 19c3-3 5-3 7 0s4 3 6 0 4-3 7 0"/>',
  lake: '<path d="M3 13c0-5 6-3 9-5s9 0 9 5-6 6-10 6-8-2-8-6zM8 13h4M12 16h4"/>',
  hill: '<path d="M2 19c5 0 6-10 10-10s5 10 10 10zM12 6V2M10 4l2-2 2 2"/>',
  fest: '<path d="M2.500 5c5 4 14 4 19 0M5 6.600l1 6 3-4.600M10 8l2 6 2-6M15 8l3 4.600 1-6"/><path d="M12 18v3M7 18l-1.500 2M17 18l1.500 2"/>',
  teilen: '<circle cx="6" cy="12" r="2.500"/><circle cx="17.500" cy="5.500" r="2.500"/><circle cx="17.500" cy="18.500" r="2.500"/><path d="M8.200 10.800l7.100-4M8.200 13.200l7.100 4"/>',
  zier: '<path d="M4 20l9-9M11 7l1.500 1.500M12 3l1 2.800L16 7l-3 1.200L12 11l-1-2.800L8 7l3-1.200zM18.500 12l.7 1.800 1.800.7-1.800.7-.7 1.800-.7-1.800-1.800-.7 1.800-.7z"/>',
  voll: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  buch: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
};
const ic = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const B = (name, o, w, d) => ({ name, kind: 'box', o, w, d });
const TOOLS = [
  { id: 'sel', name: 'Auswählen', icon: 'sel', hint: 'Klick ein Bauwerk an, um es zu ändern. Mausrad drücken dreht die Ansicht, am Fensterrand schiebt sich die Karte.', list: null },
  {
    id: 'haus',
    name: 'Häuser',
    list: [
      ['Haus', { t: 'house' }, 6, 4.8],
      ['Fachwerk', { t: 'house', mat: 'fach' }, 6, 5],
      ['Steinhaus', { t: 'house', mat: 'stein' }, 6, 4.6],
      ['Strohdach', { t: 'house', roof: 'stroh', h: 1 }, 6.4, 4.8],
      ['Scheune', { t: 'barn', h: 1 }, 7.5, 5.5],
      ['Winkelhaus', { t: 'house', h: 2 }, 8.4, 8, 1],
    ]
      .map((a) => ({ name: a[0], kind: 'box', o: a[1], w: a[2], d: a[3], ell: a[4] }))
      .concat([
        { name: 'Häuserzeile', kind: 'row', o: { t: 'house' } },
        { name: 'Fachwerkzeile', kind: 'row', o: { t: 'house', mat: 'fach' } },
        { name: 'Straßenzug', kind: 'row', o: { t: 'house' }, road: { t: 'path', w: 3, cob: 1 } },
      ]),
    hint: 'Zieh ein Haus auf oder mit der Zeile gleich eine ganze Straße. Mausrad beim Ziehen: Stockwerke.',
  },
  {
    id: 'burg',
    name: 'Burg',
    list: [
      { name: 'Bergfried', kind: 'box', o: { t: 'keep', h: 3 }, w: 7, d: 6.4 },
      { name: 'Zinnenturm', kind: 'round', o: { t: 'tower', top: 'zinnen' }, r: 1.9 },
      { name: 'Spitzturm', kind: 'round', o: { t: 'tower', top: 'kegel' }, r: 1.7 },
      { name: 'Turmstube', kind: 'round', o: { t: 'tower', top: 'stube' }, r: 1.7 },
      { name: 'Burgmauer', kind: 'line', o: { t: 'wall', kind: 'mauer', h: 3.8 } },
      ...menu('burg'),
      { name: 'Ruine', kind: 'box', o: { t: 'ruin', h: 2 }, w: 9, d: 6.5 },
      { name: 'Turmruine', kind: 'round', o: { t: 'ruin', h: 3 }, r: 2.4 },
    ],
    hint: 'Zieh Turm, Festung oder Schloss nach außen auf. Burgmauern ziehst du als Linie, wo ein Weg kreuzt, entsteht ein Torhaus.',
  },
  {
    id: 'stadt',
    name: 'Stadtmauer',
    list: menu('stadt'),
    hint: 'Drück mitten im Dorf und zieh nach außen, dann legt sich ein Ring herum. Oder zieh eine Mauer frei. Rechte Maustaste dabei: andere Mauerart, Mausrad: Höhe.',
  },
  {
    id: 'bes',
    name: 'Besonderes',
    list: [
      { name: 'Kirche', kind: 'box', o: { t: 'church', h: 3 }, w: 15, d: 8, pic: { w: 11, d: 6.4, h: 2, ts: 'west', bo: 'kreuz', top: 'spitz', fs: 'mass', th: 0.8 } },
      { name: 'Windmühle', kind: 'round', o: { t: 'mill', h: 3 }, r: 2.2 },
      { name: 'Kloster', kind: 'box', o: { t: 'abbey', h: 2 }, w: 16, d: 14.5 },
      { name: 'Gasthof', kind: 'box', o: { t: 'inn', h: 2 }, w: 13, d: 11 },
      { name: 'Schmiede', kind: 'box', o: { t: 'smithy', h: 1 }, w: 7, d: 5.4 },
      { name: 'Markthalle', kind: 'box', o: { t: 'market' }, w: 10, d: 6 },
      ...menu('bes'),
    ],
    hint: 'Zieh den Grundriss auf. Häuser direkt am Wasser bekommen von selbst ein Mühlrad.',
  },
  { id: 'werk', name: 'Handwerk', list: menu('werk'), hint: 'Zieh eine Werkstatt auf. Am Wasser drehen sich die Räder.' },
  { id: 'hof', name: 'Bauernhof', list: menu('hof'), hint: 'Zieh Hof und Ställe auf. Kleines setzt du mit einem Klick.' },
  {
    id: 'wand',
    name: 'Mauern',
    list: [
      { name: 'Steinmauer', kind: 'line', o: { t: 'wall', kind: 'mauer', h: 1.3 } },
      { name: 'Palisade', kind: 'line', o: { t: 'wall', kind: 'palisade', h: 2.6 } },
      { name: 'Holzzaun', kind: 'line', o: { t: 'wall', kind: 'zaun', h: 1 } },
      { name: 'Hecke', kind: 'line', o: { t: 'wall', kind: 'hecke', h: 1.5 } },
    ],
    hint: 'Zieh eine Linie. Kreuzt sie einen Weg, entsteht von selbst ein Durchgang.',
  },
  {
    id: 'weg',
    name: 'Wege',
    list: [
      { name: 'Pflasterstraße', kind: 'line', o: { t: 'path', w: 3, cob: 1 } },
      { name: 'Gasse', kind: 'line', o: { t: 'path', w: 2, cob: 1 } },
      { name: 'Feldweg', kind: 'line', o: { t: 'path', w: 2, cob: 0 } },
      { name: 'Trampelpfad', kind: 'line', o: { t: 'path', w: 1.2, cob: 0 } },
      { name: 'Brücke', kind: 'bridge', o: { t: 'path', w: 3, cob: 1, bridge: 1 } },
      { name: 'Holzbrücke', kind: 'bridge', o: { t: 'path', w: 1.5, cob: 0, bridge: 1 } },
      ...menu('weg'),
      { name: 'Steg', kind: 'line', o: { t: 'jetty', w: 2 } },
    ],
    hint: 'Zieh Wege durch Häuser (Durchfahrt), Mauern (Tor) oder Wasser (Brücke).',
  },
  {
    id: 'hafen',
    name: 'Hafen',
    list: menu('hafen'),
    hint: 'Zieh am Ufer entlang einen Hafen. Schiffe ziehst du auf dem Wasser auf.',
  },
  {
    id: 'land',
    name: 'Land',
    size: 6,
    list: [
      { name: 'Meer', kind: 'sea', o: { t: 'sea' }, icon: 'sea' },
      { name: 'Fluss', kind: 'river', o: { t: 'river', w: 5 }, icon: 'river' },
      { name: 'See', kind: 'lake', o: { t: 'lake' }, icon: 'lake' },
      { name: 'Hügel', kind: 'hill', o: { t: 'hill' }, icon: 'hill' },
      { name: 'Graben', kind: 'land', m: 'dig', icon: 'dig' },
      { name: 'Heben', kind: 'land', m: 'up', icon: 'up' },
      { name: 'Senken', kind: 'land', m: 'down', icon: 'down' },
      { name: 'Glätten', kind: 'land', m: 'flat', icon: 'flat' },
    ],
    hint: 'Zieh fürs Meer die Küste entlang, Mausrad macht sie steil. Fluss und See ziehst du auf. Hügel: drücken und nach oben ziehen, nach unten wird es ein Tal.',
  },
  {
    id: 'natur',
    name: 'Natur',
    size: 3,
    list: [...Object.entries(TREES).map(([k, n]) => ({ name: n, kind: 'spray', k })), { name: 'Blumen', kind: 'spray', k: 'blumen', icon: 'flower' }],
    hint: 'Klick setzt eine Pflanze, Ziehen streut mehrere.',
  },
  {
    id: 'feld',
    name: 'Felder',
    list: [
      ['Weizen', 'weizen'],
      ['Kohl', 'kohl'],
      ['Wein', 'wein'],
      ['Kürbis', 'kuerbis'],
      ['Lavendel', 'lavendel'],
      ['Sonnenblumen', 'sonne'],
    ].map((a) => ({ name: a[0], kind: 'box', o: { t: 'field', crop: a[1] }, w: 8, d: 6 })),
    hint: 'Zieh ein Feld auf. Der Zaun lässt Platz für Wege und Häuser.',
  },
  {
    id: 'deko',
    name: 'Deko',
    list: [...Object.entries(DECOS).map(([k, n]) => ({ name: n, kind: 'spot', o: { t: 'deco', k } })), ...menu('deko')],
    hint: 'Klick setzt das Stück und richtet es zum nächsten Weg aus.',
  },
  { id: 'leben', name: 'Stadtleben', list: menu('leben'), hint: 'Zieh den Grundriss auf. Hier wird geforscht, geheilt und gefeiert.' },
  { id: 'weg-damit', name: 'Radierer', icon: 'radier', size: 1, list: null, hint: 'Klick nimmt weg, was markiert ist. Drücken und ziehen radiert, Großes braucht kurzes Reiben. Wege und Mauern gehen stückweise, mit Umschalt ganz.' },
].filter((t) => !t.list || t.list.length);
let tool = TOOLS[0],
  subI = {},
  size = { land: 6, natur: 3, 'weg-damit': 1 };
const cur = () => tool.list?.[subI[tool.id] || 0];
let ht = 0;
const hint = (s, ms = 5200) => {
  const h = $('#hint');
  if (!s) return h.classList.remove('on');
  h.textContent = txt(s);
  h.classList.add('on');
  clearTimeout(ht);
  ht = setTimeout(() => h.classList.remove('on'), ms);
};
let regung = 0; // letzte Eingabe
for (const k of ['pointermove', 'pointerdown', 'wheel', 'keydown']) addEventListener(k, () => (regung = performance.now()), { passive: true, capture: true });
// Gelesene Pixel im Nebenfaden entwickeln und packen, sonst stockt das Spiel je Bildchen bis 40 ms
let labor,
  nr = 0;
const wartet = new Map();
function bildchen(buf, S, oben) {
  if (!labor) {
    labor = new Worker(
      URL.createObjectURL(
        new Blob([
          `const half = (h) => { const e = (h >> 10) & 31, m = h & 1023, s = h & 32768 ? -1 : 1; return s * (e ? (e === 31 ? 65504 : 2 ** (e - 15) * (1 + m / 1024)) : (m / 1024) * 2 ** -14); };
          onmessage = async ({ data: { id, buf, S, oben } }) => {
            try {
              const c = new OffscreenCanvas(S, S), x = c.getContext('2d'), im = x.createImageData(S, S);
              for (let j = 0; j < S; j++)
                for (let i = 0; i < S; i++) {
                  const a = ((oben ? j : S - 1 - j) * S + i) * 4, k = (j * S + i) * 4, A = half(buf[a + 3]);
                  for (let n = 0; n < 3; n++) {
                    const v = A ? (half(buf[a + n]) / A) * 0.8 : 0;
                    im.data[k + n] = 255 * Math.min(1, Math.max(0, (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14))) ** (1 / 2.2);
                  }
                  im.data[k + 3] = A * 255;
                }
              x.putImageData(im, 0, 0);
              postMessage({ id, u: new FileReaderSync().readAsDataURL(await c.convertToBlob({ type: 'image/webp', quality: 0.9 })) });
            } catch (e) {
              postMessage({ id, f: String(e) });
            }
          };`,
        ]),
      ),
    );
    labor.onmessage = ({ data: d }) => {
      const [r, x] = wartet.get(d.id);
      wartet.delete(d.id);
      d.u ? r(d.u) : x(new Error(d.f));
    };
    labor.onerror = (e) => {
      for (const [, x] of wartet.values()) x(new Error(e.message));
      wartet.clear();
    };
  }
  return new Promise((r, x) => {
    wartet.set(++nr, [r, x]);
    labor.postMessage({ id: nr, buf, S, oben });
  });
}
// Vorschaubilder für die Leiste. Gezeichnet wird sofort, gelesen erst, wenn die Grafikkarte fertig ist
async function thumbs() {
  const S = 128,
    rt = new T.RenderTarget(S * 2, S * 2, { type: T.HalfFloatType, samples: 4 }),
    sc = new T.Scene(),
    c = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 400),
    l = new T.DirectionalLight(0xfff0d8, 3.6);
  l.position.set(3, 5, 4);
  sc.add(l, new T.HemisphereLight(0xcfe2ff, 0x77704a, 1.5));
  const m = pieceMat();
  const oben = R.coordinateSystem === T.WebGPUCoordinateSystem, // erste Zeile ist oben
    lauf = [];
  const shot = (e, g) => {
    const ge = g.geometry(),
      me = new T.Mesh(ge, m);
    sc.add(me);
    const s = ge.boundingSphere,
      um = e.u && ge.userData.um?.wo[e.u];
    let b = ge.boundingBox;
    if (um) {
      // Umbau: seine Seite nach vorn drehen und nah heran, mit etwas Haus ringsum
      const [x, z] = [(um[0] + um[3]) / 2, (um[2] + um[5]) / 2],
        k = Math.hypot(um[3] - um[0], um[4] - um[1], um[5] - um[2]) * 0.22 + 0.5;
      b = new T.Box3(new T.Vector3(um[0] - k, um[1] - k, um[2] - k), new T.Vector3(um[3] + k, um[4] + k, um[5] + k)).intersect(b);
      if (Math.hypot(x, z) > 0.8) me.rotation.y = Math.round((0.35 - Math.atan2(x, z)) / 0.05) * 0.05;
      me.updateMatrixWorld();
    }
    const ce = b.getCenter(new T.Vector3());
    ce.y = lerp(Math.max(b.min.y, -0.2), b.max.y, 0.5);
    ce.applyMatrix4(me.matrixWorld);
    const d = new T.Vector3(0.75, 0.55, 1).normalize();
    c.position.copy(ce).addScaledVector(d, 120);
    c.lookAt(ce);
    c.updateMatrixWorld();
    let r = 0;
    const q = new T.Vector3();
    for (const u of [b.min.x, b.max.x])
      for (const v of [Math.max(-0.2, b.min.y), b.max.y])
        for (const w of [b.min.z, b.max.z]) {
          q.set(u, v, w).applyMatrix4(me.matrixWorld).applyMatrix4(c.matrixWorldInverse);
          r = Math.max(r, Math.abs(q.x), Math.abs(q.y));
        }
    r *= 0.93;
    c.left = c.bottom = -r;
    c.right = c.top = r;
    c.updateProjectionMatrix();
    R.setRenderTarget(rt);
    R.setClearColor(0, 0);
    R.clear();
    R.render(sc, c);
    lauf.push(R.readRenderTargetPixelsAsync(rt, 0, 0, S * 2, S * 2).then((buf) => bildchen(buf, S * 2, oben)).then((u) => (e.img = u)));
    entlasse(me);
  };
  for (const e of det.bilder.values()) e.bild = () => abbild(e.teil);
  const f = { ...freeCtx };
  // Was das Bild zeigt: ein Ding in der Größe aus dem Menü
  const ding = (e) => {
    const it = { seed: e.name.length * 7 + 3, rot: 0, x: 0, z: 0, h: 2, ...e.o };
    if (e.kind === 'box') {
      it.w = e.w * (e.o.t === 'field' ? 0.55 : 1);
      it.d = e.d * (e.o.t === 'field' ? 0.55 : 1);
    }
    Object.assign(it, e.pic);
    if (e.kind === 'round') it.r = e.r;
    return it;
  };
    const zeichne = (e) => {
      if (e.icon) return;
      if (e.bild) {
        shot(e, e.bild(f));
        return;
      }
      if (e.kind === 'bridge') {
        shot(e, bridgeG(e.o));
        return;
      }
      if (e.kind === 'spray') {
        shot(e, treeG(e.k, 2));
        return;
      }
      const it = ding(e);
      if (e.kind === 'line') {
        const L = e.o.t === 'path' ? 2.2 : e.o.t === 'jetty' ? 5 : it.h > 3 ? 4 : 1.8;
        it.pts = [
          [-L, L * 0.35],
          [0, -0.1 * L],
          [L, -L * 0.35],
        ];
        const p = sample(it.pts, 0.5).map((q) => ({ ...q, y: 0 }));
        p.br = [];
        if (it.t === 'path') {
          e.img = roadImg(it);
          return;
        }
      }
      try {
        if (e.kind === 'row') {
          const l = [0, 1, 2].map((i) => ({ ...it, id: i + 1, seed: [61, 12, 33][i] + (e.o.mat ? 7 : 0), w: 4.6, d: 5.4, h: [2, 3, 2][i], x: (i - 1) * 4.6, z: 0 })),
            J = joins(l, () => 0),
            g = l.map((i) => buildAny(i, { ...f, J: J.get(i.id) }));
          shot(e, g[0].add(g[1]).add(g[2]));
          return;
        }
        if (e.ell) {
          const wi = { ...it, id: 2, seed: 5 };
          Object.assign(it, { id: 1, seed: 61, roof: 'ziegel' });
          ell({ x: -4, z: -4 }, 0, e.w, e.d, it, wi);
          const J = joins([it, wi], () => 0),
            [a, b] = [it, wi].map((i) => buildAny(i, { ...f, J: J.get(i.id) }));
          shot(e, a.add(b));
          return;
        }
        shot(e, buildAny(it, e.o.t === 'jetty' ? { ...f, h: () => -1.6 } : f));
      } catch (err) {
        console.error('Bildchen', e.name, err);
      }
    };
  const einzeln = (e) => {
    zeichne(e);
    R.setRenderTarget(null);
  };
  if (oben) {
    // das große Programm der Baustoffe nebenher übersetzen, sonst steht so lange auch das Ladebild
    const me = new T.Mesh(buildAny({ t: 'house', seed: 5, rot: 0, x: 0, z: 0, w: 5, d: 5, h: 1 }, f).geometry(), m);
    sc.add(me);
    R.setRenderTarget(rt);
    const p = R.compileAsync(sc, c);
    R.setRenderTarget(null);
    await p.catch((e) => console.warn('Bildchen', e));
    entlasse(me);
  }
  for (const t of TOOLS) if (!t.icon) einzeln(t.list[0]);
  await Promise.all(lauf).catch((e) => console.error('Bildchen', e));
  // Der Rest kommt nach dem Start, eins nach dem anderen und nie, während die Hand etwas zieht. Die offene Gruppe zuerst
  const offen = new Set(TOOLS.flatMap((t) => (t.icon ? t.list || [] : t.list.slice(1))).filter((e) => !e.icon).concat([...det.bilder.values()]));
  return async () => {
    for (;;) {
      await new Promise((r) => setTimeout(r, offen.size ? (det.on ? 16 : 60) : 200));
      if (inp.act || inp.hd || W.queue.length || document.hidden) continue;
      // was gerade zu sehen ist sofort, der Rest nur in einer Pause
      const um = det.art.fehlt(); // Umbauten des Gebäudes, das gerade verschönert wird
      const da = um || (det.on ? det.liste().map((t) => det.bilder.get(t)) : tool.list)?.find((e) => offen.has(e));
      if (!da && performance.now() - regung < 2500) continue;
      // Teile zum Verschönern erst, wenn jemand verschönert: beim Bauen soll nichts nebenher laufen
      const e = da || [...offen].find((q) => det.on || !q.teil);
      if (!e) continue;
      offen.delete(e);
      lauf.length = 0;
      // Große Baupläne rechnet der Nebenfaden, hier wird dann nur gezeichnet
      const ge = um ? await W.faden?.bild({ it: um.it }) : e.teil ? await W.faden?.bild({ teil: e.teil.k }) : e.bild || ((e.kind === 'box' || e.kind === 'round') && !e.ell) ? await W.faden?.bild(e.bild ? { name: e.name } : { it: ding(e) }) : null;
      if (ge) {
        if (um) um.eng = !!ge.userData.um?.nein.includes(um.u);
        while (inp.act || inp.hd) await new Promise((r) => setTimeout(r, 60));
        shot(e, { geometry: () => ge });
        R.setRenderTarget(null);
      } else einzeln(e);
      await Promise.all(lauf).catch((err) => console.error('Bildchen', e.name, err));
      const b = tool.list?.includes(e) && $(`#sub button[data-i="${tool.list.indexOf(e)}"] .ic`);
      if (b && e.img) b.outerHTML = pic(e);
      if (um) det.art.zeig(um);
      if (e.teil) det.bild(e);
    }
  };
}
const bridgeG = (o) => {
  const it = { ...o, seed: 5, pts: [[-4, 0], [4, 0]] },
    h = (x) => (Math.abs(x) > 3 ? 0 : -1.2);
  return buildAny(it, { ...freeCtx, h, self: pathHeights(it, h) });
};
const roadImg = (it) => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const w = it.w * 17;
  x.lineCap = 'round';
  const p = new Path2D('M20 118C30 70 100 80 104 14');
  x.strokeStyle = it.cob ? '#7d725f' : '#8a6844';
  x.lineWidth = w + 6;
  x.stroke(p);
  x.save();
  x.setLineDash(it.cob ? [9, 3] : [2, 17]);
  x.lineCap = it.cob ? 'butt' : 'round';
  for (let i = 0, n = Math.max(1, Math.round(w / 10)); i < n; i++) {
    x.lineDashOffset = i * 5.3;
    x.strokeStyle = it.cob ? ['#b9ac93', '#a59a86', '#c6b89c'][i % 3] : '#a98659';
    x.lineWidth = it.cob ? 8 : 4;
    x.save();
    x.translate((i - (n - 1) / 2) * 10, (i - (n - 1) / 2) * 3);
    x.stroke(p);
    x.restore();
  }
  x.restore();
  return c.toDataURL();
};
const pic = (e) => (e.img ? `<img src="${e.img}" alt="">` : `<span class="ic">${e.icon ? ic(e.icon) : ''}</span>`);
// Leisten werden neu gezeichnet, der Tastaturfokus bleibt an seinem Platz
const keep = (el, f) => {
  const i = [...el.querySelectorAll('button,input')].indexOf(document.activeElement);
  f();
  if (i >= 0) [...el.querySelectorAll('button,input')][i]?.focus({ preventScroll: true });
};
function bar() {
  const l = $('#bar').scrollLeft,
    m = $('#sub').scrollLeft;
  keep($('#bar'), barUI);
  keep($('#sub'), subUI);
  $('#bar').scrollLeft = l;
  $('#sub').scrollLeft = m;
  for (const e of [$('#bar'), $('#sub')]) {
    const b = e.querySelector('[aria-pressed="true"]');
    if (b && (b.offsetLeft < e.scrollLeft || b.offsetLeft + b.offsetWidth > e.scrollLeft + e.clientWidth)) e.scrollLeft = b.offsetLeft - e.clientWidth / 2 + b.offsetWidth / 2;
  }
  layout();
}
function barUI() {
  $('#bar').innerHTML = TOOLS.map(
    (t, i) =>
      `<button data-i="${i}" aria-pressed="${t === tool}" title="${txt(t.id === 'weg-damit' || i < 10 ? '{name} (Taste {k})' : '{name}', { name: txt(t.name), k: t.id === 'weg-damit' ? 'X' : (i + 1) % 10 })}">${pic(t.icon ? t : t.list[0].img ? t.list[0] : t.list[0])}<span>${txt(t.name)}</span></button>`,
  ).join('');
}
function subUI() {
  const n = tool.list?.length || 0;
  $('#sub').classList.toggle('viel', n > 15);
  $('#sub').style.setProperty('--n', Math.ceil((n + 1) / 2));
  $('#sub').innerHTML =
    (tool.list || []).map((e, i) => `<button data-i="${i}" aria-pressed="${e === cur()}">${pic(e)}<span>${txt(e.name, null, 'Werkzeug')}</span></button>`).join('') +
    (tool.size && ['land', 'spray', 'hill'].includes(cur()?.kind)
      ? `<label>${txt('Pinselgröße')}<input type="range" id="size" min="${tool.id === 'land' ? 2 : 1}" max="${tool.id === 'land' ? 16 : 9}" step=".5" value="${size[tool.id]}"></label>`
      : '') +
    (tool.id === 'weg-damit' ? `<label>${txt('Größe des Radierers')}<input type="range" id="size" min=".5" max="8" step=".5" value="${size[tool.id]}"></label>` : '') +
    (tool.list?.some((e) => e.kind === 'box' || e.kind === 'round' || e.kind === 'row')
      ? `<button id="snap" class="sn" aria-pressed="${inp.snap}" title="${txt('Einrasten an Nachbarn und Straßen (G). Alt gedrückt halten schaltet es kurz um.')}">${pic({ icon: 'snap' })}<span>${txt('Einrasten')}</span></button>`
      : '');
}
$('#bar').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) setTool(TOOLS[b.dataset.i]);
};
$('#sub').onclick = (e) => {
  const b = e.target.closest('button');
  if (b?.id === 'snap') return inp.toggleSnap();
  if (b) {
    subI[tool.id] = +b.dataset.i;
    zauber?.hand.show(cur());
    inp.stale();
    bar();
  }
};
// lange Leiste: das Mausrad rollt sie seitwärts
$('#sub').addEventListener('wheel', (e) => Math.abs(e.deltaY) > Math.abs(e.deltaX) && ($('#sub').scrollLeft += e.deltaY), { passive: true });
$('#sub').oninput = (e) => {
  if (e.target.id === 'size') size[tool.id] = +e.target.value;
};
// Hinweise für Finger, wo die für die Maus nicht passen
const FINGER = {
  sel: 'Tipp ein Bauwerk an, um es zu ändern. Ein Finger dreht die Ansicht, zwei verschieben sie.',
  haus: 'Zieh auf der Wiese ein Haus auf oder tipp. Lange drücken wählt etwas aus.',
  land: 'Mal mit dem Finger. Senken unter den Wasserspiegel füllt sich mit Wasser.',
  natur: 'Tippen setzt eine Pflanze, Ziehen streut mehrere.',
  deko: 'Tippen setzt das Stück und richtet es zum nächsten Weg aus.',
  'weg-damit': 'Tippen nimmt weg, Ziehen radiert. Großes braucht kurzes Reiben.',
};
// again: nochmal dieselbe Taste nimmt die nächste Variante
const setTool = (t, again) => {
  if (!t) return;
  if (again && t === tool && t.list) subI[t.id] = ((subI[t.id] || 0) + 1) % t.list.length;
  tool = t;
  inp.stale();
  select(null);
  bar();
  if (!gui.on) {
    zauber?.hand.show(cur());
    hint((document.body.classList.contains('touch') && FINGER[t.id]) || t.hint);
  }
};
// ---------- Kopfzeile, Umgebung ----------
const SYS = [
  ['undo', 'Rückgängig (Strg+Z)', () => undo()],
  ['redo', 'Wiederholen (Strg+Y)', () => redo()],
  ['dorf', 'Karten (O)', () => vil.open()],
  [
    'new',
    'Neue Karte (N)',
    () => neueKarte(),
  ],
  ['save', 'Spielstände (Strg+S sichert sofort)', () => vil.staende()],
  ['cam', 'Fotomodus (F)', () => pho.open()],
  [
    'gear',
    'Bildqualität',
    () => {
      const k = Object.keys(Q);
      E.q = k[(k.indexOf(E.q) + 1) % 3];
      resize();
      hint(txt('Bildqualität: {q}', { q: txt(E.q, null, 'Bildqualität') }));
      store.set('env', E);
    },
  ],
  ['voll', 'Vollbild (F11)', () => voll.wechsel()],
  ['snd', 'Ton an oder aus (M)', () => sound()],
  ['help', 'Hilfe (H)', () => help()],
];
const voll = vollbild({ E, hint, merken: () => store.set('env', E), zeig: (an) => $('#b-voll').setAttribute('aria-pressed', an) });
$('#sys').innerHTML = SYS.map(([k, t], i) => `<button data-i="${i}" id="b-${k}" title="${txt(t)}" aria-label="${txt(t)}">${ic(k)}</button>`).join('');
$('#sys').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) SYS[b.dataset.i][2]();
};
const btns = () => {
  $('#b-undo').disabled = !hist.length;
  $('#b-redo').disabled = !fut.length;
};
btns();
let muted = store.get('mute') === true;
const sound = () => {
  muted = !muted;
  store.set('mute', muted);
  muted ? snd.stop() : snd.start();
  $('#b-snd').innerHTML = ic(muted ? 'mute' : 'snd');
};
$('#b-snd').innerHTML = ic(muted ? 'mute' : 'snd');
addEventListener(
  'pointerdown',
  () => {
    if (!muted && !snd.on) snd.start();
  },
  true,
);
const SEA = [
    ['spring', 'Frühling'],
    ['summer', 'Sommer'],
    ['autumn', 'Herbst'],
    ['winter', 'Winter'],
  ],
  WX = [
    ['clear', 'Klar'],
    ['cloud', 'Bewölkt'],
    ['rain', 'Regen oder Schnee'],
  ];
function envUI() {
  $('#env').innerHTML =
    `<div class="t"><b></b><button id="run" title="${txt('Tageslauf')}" aria-label="${txt('Tageslauf an oder aus')}" aria-pressed="${E.run}">${ic(E.run ? 'pause' : 'play')}</button><input type="range" id="time" aria-label="${txt('Uhrzeit')}" min="0" max="24" step=".05" value="${E.t}"></div><div class="row">${SEA.map(([k, n], i) => `<button data-s="${i}" title="${txt(n)}" aria-label="${txt(n)}" aria-pressed="${E.season === i}">${ic(k)}</button>`).join('')}</div><div class="row">${WX.map(([k, n], i) => `<button data-w="${i}" title="${txt(n)}" aria-label="${txt(n)}" aria-pressed="${E.wx === i}">${ic(k)}</button>`).join('')}<button id="fest" title="${txt('Dorffest')}" aria-label="${txt('Dorffest an oder aus')}" aria-pressed="${!!E.fest}">${ic('fest')}</button></div>`;
  clock();
}
const clock = () => {
  const m = Math.round(E.t * 60) % 1440;
  $('#env b').textContent = $('#b-env b').textContent = uhr(m);
};
$('#env').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'run') E.run = !E.run;
  if (b.id === 'fest') E.fest = !E.fest;
  if (b.dataset.s) E.season = +b.dataset.s;
  if (b.dataset.w) E.wx = +b.dataset.w;
  keep($('#env'), envUI);
  store.set('env', E);
};
$('#env').oninput = (e) => {
  E.t = +e.target.value;
  clock();
};
$('#env').onchange = () => store.set('env', E);
envUI();
const dlg = $('#help');
const ask = (h, p, b, f, no, noText = 'Abbrechen') => {
  dlg.innerHTML = `<h2>${txt(h)}</h2><p style="margin-top:14px">${txt(p)}</p><button class="ok" id="ok">${txt(b)}</button> ${no === null ? '' : `<button class="ok no" id="no">${txt(noText)}</button>`}`;
  let yes = false;
  dlg.onclose = () => {
    dlg.onclose = null;
    yes ? f() : no?.();
  };
  $('#ok').onclick = () => {
    yes = true;
    dlg.close();
  };
  if ($('#no')) $('#no').onclick = () => dlg.close();
  if (!dlg.open) dlg.showModal();
};
// Die letzten Fassungen zum Nachlesen. zu: was nach dem Schließen kommt
const neuigkeiten = (zu) => {
  dlg.onclose = null;
  dlg.innerHTML = `<h2>${txt('Was ist neu?')}</h2>${NEUES.map((n) => `<h4>${n.v === 'neu' ? VERSION : n.v}</h4><dl>${n.l.map(([a, b]) => `<dt>${txt(a)}</dt><dd>${txt(b)}</dd>`).join('')}</dl>`).join('')}<button class="ok" id="ok">${txt('Losbauen')}</button>${zu ? ` <button class="ok no" id="no">${txt('Zur Hilfe')}</button>` : ''}`;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
  $('#ok').onclick = () => dlg.close();
  if (zu) $('#no').onclick = zu;
};
const help = () => {
  const dl = (l) => `<dl>${l.map(([a, b]) => `<dt>${txt(a)}</dt><dd>${txt(b)}</dd>`).join('')}</dl>`;
  dlg.onclose = null;
  const maus = `<h4>${txt('Maus')}</h4>${dl([
    ['Links', 'Bauen, malen, auswählen'],
    ['Links ziehen', 'Bauwerke verschieben, Häuser und ganze Zeilen aufziehen'],
    ['Mausrad drücken', 'Ansicht drehen und neigen'],
    ['Maus am Rand', 'Karte verschieben'],
    ['Rechts ziehen', 'Karte verschieben'],
    ['Rechtsklick', 'Werkzeug weglegen oder Auswahl aufheben. Beim Bauen: neu würfeln oder Zeile auf die andere Seite'],
    ['Rad', 'Näher heran. Beim Ziehen eines Hauses: Stockwerke'],
    ['Umschalt und Klick', 'Mehrere Dinge auswählen'],
    ['Umschalt beim Ziehen', 'Gerade Linien mit rechten Winkeln'],
    ['Radierer', 'Klick nimmt das Markierte weg, Ziehen radiert. Mit Umschalt gehen Wege und Mauern ganz, das Rad ändert beim Drücken die Größe, Esc bringt alles zurück'],
  ])}`,
    finger = `<h4>${txt('Finger')}</h4>${dl([
    ['Ein Finger', 'Bauen. Mit „Auswählen“: Ansicht drehen und neigen'],
    ['Zwei Finger', 'Verschieben, zoomen, drehen'],
    ['Lange drücken', 'Auswählen, danach weitere dazu'],
  ])}`,
    zier = `<h4>${txt('Gebäude verschönern')}</h4>${dl([
    ['Doppelklick oder V', 'Gebäude von nahem verzieren'],
    ['Klick', 'Teil anbringen. Ein Teil, das schon da ist, lässt sich so ändern'],
    ['Teil ziehen', 'Teil versetzen'],
    ['Links ziehen', 'Ansicht drehen. Rechts ziehen verschiebt sie'],
    ['Rad', 'Größe des Teils, sonst näher heran'],
    ['Rechtsklick', 'Nächste Spielart'],
    ['Komma, Punkt', 'Teil am Boden drehen'],
    ['Entf, Esc', 'Teil entfernen, zurück ins Dorf'],
  ])}`;
  dlg.innerHTML = `<h2>${txt('So baust du')} <small>Winkelhag ${VERSION}</small></h2><div class="cols"><section>${document.body.classList.contains('touch') ? finger + maus : maus + finger}</section><section><h4>${txt('Tasten')}</h4>${dl([
    ['1 bis 0, X', 'Werkzeuge. Nochmal drücken: nächste Variante'],
    ['WASD, Q, E', 'Karte verschieben und drehen'],
    ['Pos1', 'Ansicht gerade ausrichten'],
    ['Pfeile', 'Auswahl schieben, mit Umschalt weiter'],
    ['Bild auf, Bild ab', 'Höher oder niedriger'],
    ['Komma, Punkt', 'Auswahl drehen'],
    ['Strg+D, R, Entf', 'Kopieren, neu würfeln, abreißen'],
    ['Strg+Z, Strg+Y', 'Rückgängig, wiederholen'],
    ['G, Alt halten', 'Einrasten aus und an'],
    ['Strg+S', 'Spielstand sichern'],
    ['N, O', 'Neue Karte, alle Karten'],
    ['F, M', 'Fotomodus, Ton'],
    ['F11', 'Vollbild. Esc lange halten beendet es auch'],
  ])}${zier}</section></div><h4>${txt('Probier das aus')}</h4><p>${txt('Zieh unter Land einen Fluss quer über eine Straße: Die Brücke baut sich von selbst. Klick ihn später an, um seinen Lauf und seine Breite zu ändern. Hügel ziehst du mit gedrückter Maus aus dem Boden. Das Mausrad ändert dabei die Größe. Brücken über Täler gibt es unter Wege.')}</p><p>${txt('Zieh einen Weg durch ein Haus, durch eine Burgmauer und über einen Fluss. Stell ein Haus ans Wasser. Setz Häuser dicht an eine Straße, dann ziehen Bäcker, Schmied oder Wirt ein. Doppelklick auf einen Punkt entfernt ihn aus der Linie.')}</p><button class="ok" id="ok">${txt('Losbauen')}</button> <button class="ok no" id="tour">${txt('Erste Schritte zeigen')}</button> <button class="ok no" id="neues">${txt('Was ist neu?')}</button> <button class="ok no" id="rand"></button> <button class="ok no" id="sprache" lang="${EN ? 'de' : 'en'}">${EN ? 'Deutsch' : 'English'}</button>`;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
  $('#ok').onclick = () => dlg.close();
  const rand = () => ($('#rand').textContent = txt(E.rand === false ? 'Karte am Rand schieben: aus' : 'Karte am Rand schieben: an'));
  rand();
  $('#rand').onclick = () => {
    E.rand = E.rand === false;
    store.set('env', E);
    rand();
  };
  $('#neues').onclick = () => neuigkeiten(help);
  $('#sprache').onclick = () => vil.neuLaden(wechsleSprache);
  $('#tour').onclick = () => {
    dlg.close();
    select(null);
    gui.start();
  };
};
// ---------- Auswahl ----------
let sel = null, // zuletzt gewählt, Griffe und Optionen gehören dazu
  group = []; // alles Gewählte
const NAME = {
  house: 'Haus',
  barn: 'Scheune',
  keep: 'Bergfried',
  tower: 'Turm',
  church: 'Kirche',
  mill: 'Windmühle',
  path: 'Weg',
  wall: 'Mauer',
  field: 'Feld',
  flower: 'Blumen',
  abbey: 'Kloster',
  inn: 'Gasthof',
  smithy: 'Schmiede',
  ruin: 'Ruine',
  market: 'Markthalle',
  jetty: 'Steg',
  river: 'Fluss',
  lake: 'See',
  sea: 'Meer',
  hill: 'Hügel',
  ...NAMES,
};
const css = (c) => `rgb(${c.map((v) => Math.round(255 * Math.pow(clamp(v), 1 / 2.2))).join()})`;
// add: dazunehmen oder wieder abwählen
function select(it, add) {
  if (add && !it) return;
  if (add && it) pickAll(group.includes(it) ? group.filter((i) => i !== it) : [...group, it]);
  else pickAll(it ? [it] : []);
}
function pickAll(l) {
  if (det.on && l[0] !== det.it) det.close();
  inp.endNudge();
  group = l;
  sel = l.at(-1) || null;
  $('#sel').hidden = !sel;
  if (sel) selUI();
  inp.handles();
  layout();
}
let putzDa = null;
// Ein Würfeln oder andere Wände: die Putzfarbe kommt und geht mit dem fertigen Haus
const putzNeu = () => {
  if (!sel || det.on || group.length > 1 || !FOOT[sel.t] || sel.wc || inp.act || inp.hd) return;
  const p = putz(W.M.get(sel.id)?.mesh?.geometry);
  if (p !== null && p !== putzDa) (putzDa = p), selUI();
};
function selUI() {
  keep($('#sel'), selHTML);
}
const titel = (it) => (it.t === 'deco' ? DECOS[it.k] : it.t === 'tree' ? TREES[it.k] : brueckenName(it) || NAME[it.t] || String(it.t).replace(/[^\wäöüß -]/gi, '')); // Unbekanntes kann aus einer fremden Datei stammen
function selHTML() {
  if (det.on) return det.panel($('#sel'), titel(sel));
  const btn = (a, k, n, t) => `<button data-a="${a}" title="${txt(t)}" aria-label="${txt(t)}">${ic(k)}<span>${txt(n, null, 'Auswahl')}</span></button>`,
    head = (n) =>
      `<div class="hd"><h3>${txt(n)}</h3><button data-a="fold" class="fo" title="${txt('Optionen auf oder zu')}" aria-label="${txt('Optionen auf oder zu')}" aria-expanded="${document.body.classList.contains('opts')}">${ic('fold')}</button><button data-a="x" title="${txt('Auswahl aufheben (Escape)')}" aria-label="${txt('Auswahl aufheben')}">${ic('x')}</button></div>`,
    acts = `<div class="act">${group.length === 1 && det.geht(sel) ? btn('zier', 'zier', 'Verschönern', 'Verschönern mit Fässern, Gauben, Türen und mehr (V oder Doppelklick)') : ''}${btn('dice', 'dice', 'Neu würfeln', 'Neu würfeln (R)')}${btn('copy', 'copy', 'Kopie', 'Kopie anlegen (Strg+D)')}${btn('del', 'del', 'Weg', 'Abreißen (Entf)')}</div>`;
  if (group.length > 1) {
    $('#sel').innerHTML = head(txt('{n} Dinge', { n: group.length })) + `<div class="opts"><small>${txt('Zieh eins davon, dann wandern alle mit.')}</small></div>` + acts;
    return;
  }
  const it = sel,
    o = [],
    chips = (k, l, t) =>
      o.push(
        `<div><small>${txt(t, null, 'Titel')}</small><div class="g">${l.map(([v, n]) => `<button data-k="${k}" data-v='${JSON.stringify(v)}' aria-pressed="${(it[k] ?? null) === v}">${txt(n, null, t)}</button>`).join('')}</div></div>`,
      ),
    sw = (k, l, t) =>
      o.push(
        `<div><small>${txt(t, null, 'Titel')}</small><div class="g sw">${l.map((c, i) => `<button data-k="${k}" data-v="${it[k] === i + 1 ? 'null' : i + 1}" aria-pressed="${it[k] === i + 1}" aria-label="${txt(t, null, 'Titel')} ${i + 1}" style="background:${css(c)}"></button>`).join('')}</div></div>`,
      );
  const b = it.t;
  if (b === 'house')
    chips(
      'mat',
      [
        [null, 'Zufall'],
        ['fach', 'Fachwerk'],
        ['stein', 'Stein'],
        ['putz', 'Putz'],
        ['holz', 'Holz'],
      ],
      'Wände',
    );
  if (b === 'barn')
    chips(
      'mat',
      [
        [null, 'Zufall'],
        ['holz', 'Holz'],
        ['stein', 'Stein'],
      ],
      'Wände',
    );
  if (b === 'church') {
    const all = (k, l, t) => chips(k, [[null, 'Zufall'], ...Object.entries(l)], t);
    all('bo', BAU, 'Bauform');
    all('ts', TURM, 'Turm');
    all('top', HELM, 'Turmdach');
    all('fs', FORM, 'Fenster');
    all('gl', GLAS, 'Glas');
    all('mo', MOTIV, 'Bilder im Glas');
    all('ch', CHOR, 'Chor');
    chips('mat', [[null, 'Stein'], ['ziegel', 'Backstein'], ['putz', 'Putz']], 'Wände');
  }
  if (b === 'tower' || b === 'mill')
    chips('mat', [[null, 'Zufall'], ['stein', 'Stein'], ['putz', 'Putz'], ...(b === 'mill' ? [['holz', 'Holz']] : [])], 'Wände');
  if (b === 'tower')
    chips(
      'top',
      [
        ['zinnen', 'Zinnen'],
        ['kegel', 'Spitze'],
        ['stube', 'Stube'],
      ],
      'Oben',
    );
  if (b === 'inn' || b === 'abbey' || b === 'smithy')
    chips(
      'mat',
      [
        [null, 'Zufall'],
        ['stein', 'Stein'],
        b === 'abbey' ? ['putz', 'Putz'] : ['fach', 'Fachwerk'],
      ],
      'Wände',
    );
  if (b === 'market')
    chips(
      'mat',
      [
        [null, 'Zufall'],
        ['holz', 'Holz'],
        ['stein', 'Stein'],
      ],
      'Stützen',
    );
  if (b === 'jetty') {
    chips(
      'end',
      [
        [null, 'Zufall'],
        ['kran', 'Kran'],
        ['huette', 'Hütte'],
        ['netze', 'Netze'],
        ['leer', 'Frei'],
      ],
      'Am Ende',
    );
    chips(
      'w',
      [
        [1.4, 'Schmal'],
        [2, 'Mittel'],
        [3, 'Breit'],
      ],
      'Breite',
    );
  }
  if (FOOT[b] && dachwahl(it)) {
    const rs = b === 'keep' ? ['ziegel', 'schiefer'] : b === 'speicher' ? ['ziegel', 'schiefer', 'schindel'] : b === 'mill' ? ['schindel', 'stroh', 'ziegel'] : ['ziegel', 'schiefer', 'schindel', 'stroh'];
    chips(
      'roof',
      [[null, 'Zufall'], ...rs.map((k) => [k, { ziegel: 'Ziegel', schiefer: 'Schiefer', schindel: 'Schindeln', stroh: 'Stroh' }[k]])],
      'Dach',
    );
    if (b === 'house' || b === 'barn')
      chips(
        'hip',
        [
          [null, 'Zufall'],
          [0, 'Giebel'],
          [0.5, 'Krüppelwalm'],
          [1, 'Walm'],
        ],
        'Dachform',
      );
    if (it.roof) sw('rc', PAL[it.roof], 'Dachfarbe');
  }
  if (FOOT[b]) {
    // nur wo wirklich Putz ist. Steht das Haus noch nicht, kommt die Zeile nach, siehe putzNeu
    if (b === 'church' ? it.mat === 'putz' : b !== 'speicher' && (it.wc || (putzDa = putz(W.M.get(it.id)?.mesh?.geometry)))) sw('wc', PAL.plaster, 'Putzfarbe');
    if (b === 'church' && it.mat === 'ziegel') sw('wc', PAL.brick, 'Ziegelfarbe');
  }
  if (b === 'wall')
    chips(
      'kind',
      [
        ['mauer', 'Stein'],
        ['palisade', 'Palisade'],
        ['zaun', 'Zaun'],
        ['hecke', 'Hecke'],
      ],
      'Art',
    );
  PANEL[b]?.(it, { chips, sw });
  if (b === 'sea') {
    chips(
      'st',
      [
        [0, 'Strand'],
        [0.5, 'Felsen'],
        [1, 'Klippen'],
      ],
      'Küste',
    );
    chips(
      's',
      [
        [it.s, 'Hier'],
        [-it.s, 'Drüben'],
      ],
      'Meer liegt',
    );
  }
  if (b === 'river')
    chips(
      'w',
      [
        [2.5, 'Bach'],
        [5, 'Fluss'],
        [8, 'Breit'],
        [12, 'Strom'],
      ],
      'Breite',
    );
  if (b === 'path') {
    chips(
      'cob',
      [
        [1, 'Pflaster'],
        [0, 'Erde'],
      ],
      'Belag',
    );
    chips(
      'w',
      [
        [1.2, 'Pfad'],
        [2, 'Gasse'],
        [3, 'Straße'],
        [4.5, 'Breit'],
      ],
      'Breite',
    );
  }
  if (b === 'field')
    chips(
      'crop',
      [
        ['weizen', 'Weizen'],
        ['kohl', 'Kohl'],
        ['wein', 'Wein'],
        ['kuerbis', 'Kürbis'],
        ['lavendel', 'Lavendel'],
        ['sonne', 'Sonnenblumen'],
      ],
      'Anbau',
    );
  if (b === 'deco') chips('k', Object.entries(DECOS), 'Stück');
  if (b === 'tree') chips('k', Object.entries(TREES), 'Art');
  $('#sel').innerHTML =
    head(titel(it)) + `<div class="opts">${o.join('')}</div>` + acts;
}
$('#sel').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b || !sel) return;
  const a = b.dataset.a;
  if (det.on && a !== 'fold') return det.klick(b);
  if (a === 'zier') return det.open(sel);
  if (a === 'x') return select(null);
  if (a === 'fold') {
    document.body.classList.toggle('opts');
    selUI();
    return layout();
  }
  if (a === 'del') return remove();
  if (a === 'dice') return reroll();
  if (a === 'copy') return copy();
  inp.endNudge();
  mark();
  const v = JSON.parse(b.dataset.v);
  if (v === null) delete sel[b.dataset.k];
  else sel[b.dataset.k] = v;
  if (b.dataset.k === 'roof') delete sel.rc;
  if (b.dataset.k === 'mat' && sel.t === 'church') delete sel.wc;
  if (b.dataset.k === 'bo' && sel.t === 'church' && sel.qh !== undefined) {
    // neue Bauform: das gezogene Querhaus gehört zur alten, das Schiff bleibt so breit, wie es ist
    if (sel.bo !== 'kreuz') sel[sel.d > sel.w ? 'w' : 'd'] -= 2 * sel.qh;
    delete sel.qh;
    delete sel.qx;
  }
  if (b.dataset.k === 'kind') sel.h = Math.max(1, sel.h);
  W.sync(sel);
  selUI();
  snd.clack(3);
  save();
};
for (const k of ['input', 'change']) $('#sel').addEventListener(k, (e) => det.on && e.target.dataset.r && det.regler(e.target, k === 'change'));
const reroll = () => {
    if (!sel) return;
    mark();
    for (const it of group) {
      it.seed = (Math.random() * 1e6) | 0;
      const n = W.M.get(it.id);
      if (n) n.grow = W.now;
      W.nat.born.delete(it.id);
    }
    W.sync(sel);
    snd.clack(6);
    save();
  },
  remove = () => {
    if (!sel) return;
    mark();
    for (const it of group) W.del(it);
    select(null);
    W.sync();
    snd.clack(4, 0.5);
    save();
  },
  // Kopie auf den nächsten freien Platz daneben, mehrere behalten ihre Anordnung
  copy = () => {
    if (!sel) return;
    mark();
    const one = group.length === 1 && !sel.pts,
      f = new Frame(0, 0, 0, sel.rot || 0),
      m = one ? (sel.fluegel ? spanne(sel)[0] : sel.w || sel.r * 2 || 2) + (FOOT[sel.t] && sel.w ? 0 : 1) : sel.t === 'fleet' ? 42 : 3, // eine Speicherstadt ist breit
      n = one ? (sel.fluegel ? spanne(sel)[1] : sel.d || sel.r * 2 || 2) + 1.5 : sel.t === 'fleet' ? 42 : 3,
      make = ([u, v]) => {
        const p = f.p(u, 0, v);
        return group.map((o) => {
          const c = JSON.parse(JSON.stringify(o));
          shift(c, o, p[0], p[2]);
          return c;
        });
      },
      bad = (l) =>
        l.some((c) => (c.pts || [[c.x, c.z]]).some((p) => hyp(p[0], p[1]) > PLAY)) ||
        (one && FOOT[sel.t] && W.items.some((o) => FOOT[o.t] && (inside(o, l[0].x, l[0].z, 1) || inside(l[0], o.x, o.z, 1))));
    let l = [
      [m, 0],
      [-m, 0],
      [0, -n],
      [0, n],
      [m * 2, 0],
      [-m * 2, 0],
    ]
      .map(make)
      .find((l) => !bad(l));
    if (!l && sel.t === 'fleet') {
      revert();
      return hint('Für eine Kopie ist hier kein Platz mehr. Versuch es mit einer kürzeren Speicherstadt.');
    }
    l ??= make([m, 0]);
    for (const c of l) {
      delete c.id;
      if (!c.zu && !c.um) c.seed = (Math.random() * 1e6) | 0; // selbst Gestaltetes bleibt, wie es ist
      W.add(c);
    }
    W.sync();
    pickAll(l);
    snd.clack();
    save();
  };
const MIN = { house: 2.8, barn: 3.5, keep: 4, church: 4, field: 2.5, abbey: 10, inn: 8, smithy: 4, ruin: 3, market: 4, wmuehle: 5.4, saege: 4.4, toepfer: 4.4, faerber: 4.6, gerber: 4.6, koehler: 5.4, wagner: 4.4, backhaus: 3, kelter: 5, heuschober: 2.6, rathaus: 6, zunfthaus: 4.4, uhrturm: 3, badehaus: 5, kornhaus: 5.5, schule: 5, zBuehne: 4, mine: 8, bruch: 8, zoll: 4.6 };
Object.assign(MIN, { imkerei: 4, darre: 5, almhaus: 5, raeucherei: 4.4, gradier: 4, forsthaus: 5 }); // weite.js
Object.assign(MIN, { baecker: 5, brauer: 6.5, glashuette: 6, seiler: 4, giesser: 6.5, muenze: 6.5 }); // gilde.js
Object.assign(MIN, { apotheke: 5, bibliothek: 6, spital: 8, theater: 6.5 });
const cursor = new T.Mesh(
  new T.RingGeometry(0.94, 1, 64).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthTest: false }),
);
cursor.renderOrder = 9;
scene.add(cursor);
// ---------- Eingabe, Dörfer, Hilfe: siehe input.js, villages.js, guide.js, photo.js ----------
const soon = []; // läuft, sobald das Dorf steht
let zauber;
const inp = input({
  cv,
  cam,
  W,
  ter,
  view,
  goal,
  snd,
  MIN,
  size,
  hint,
  TOOLS,
  ic,
  cur,
  bar,
  select,
  selUI,
  setTool,
  mark,
  save,
  revert,
  undo,
  redo,
  copy,
  remove,
  reroll,
  help,
  sound,
  villages: () => vil.open(),
  sichern: () => vil.sichern(),
  neueKarte: () => neueKarte(),
  rand: () => E.rand !== false,
  // Klick auf Tier oder Mensch, solange kein Bau davor steht
  pet(rc) {
    const e = life.touch(rc.ray, W.pick(rc)?.d ?? 1e3, time);
    if (e?.k) snd.pet(e.k);
    return e;
  },
  get tool() {
    return tool;
  },
  get sel() {
    return sel;
  },
  get group() {
    return group;
  },
  get photo() {
    return pho;
  },
  get detail() {
    return det;
  },
  get rad() {
    return rad;
  },
});
const rad = radierer({
  W,
  ter,
  cam,
  view,
  scene,
  life,
  snd,
  size,
  R,
  inp,
  hint,
  save,
  titel: (it) => titel(it),
  get tool() {
    return tool;
  },
  get photo() {
    return pho;
  },
  get detail() {
    return det;
  },
});
const { keys } = inp;
const pho = photo({
  R,
  cam,
  post,
  E,
  cv,
  ic,
  snd,
  hint,
  envUI,
  resize,
  stop() {
    inp.cancel();
    select(null);
  },
  render: () => frame(performance.now(), true),
  name: () => vil.name,
  pick(e) {
    const r = inp.aim(e),
      h = W.pick(r),
      p = inp.ground(e);
    if (h) return r.ray.at(h.d, new T.Vector3());
    return p && { x: p.x, y: Math.max(ter.h(p.x, p.z), WL), z: p.z };
  },
});
const det = detail({
  W,
  ter,
  cam,
  view,
  goal,
  snd,
  hint,
  ic,
  life,
  inp,
  select,
  setTool,
  selUI,
  titel: (it) => titel(it),
  layout,
  mark,
  save,
  TOOLS,
  calm: () => calm.matches,
  busy: () => !!(inp.act || inp.hd || pho.on),
  get tool() {
    return tool;
  },
  get sel() {
    return sel;
  },
  get group() {
    return group;
  },
});
const gui = guide({ W, E, goal, store, hint, snd, TOOLS, tool: () => tool.id, layout, busy: () => !!(inp.act || inp.hd) });
// Welt gegen ein anderes Dorf tauschen: Inhalt s, sonst Zufallsdorf seed, sonst leere Wiese
const show = (s, seed, v, first) => {
  const old = first ? null : snap();
  const put = (s) => {
    W.items = [];
    W.sync();
    if (s) {
      W.items = JSON.parse(s.i);
      W.id = Math.max(1, ...W.items.map((i) => i.id + 1));
      ter.load(ganz(s.h));
    } else ter.reset();
    ter.mold(W.items, true);
    ter.update();
    W.tv++;
    W.ruhig();
  };
  if (inp.act || inp.hd) inp.cancel();
  select(null);
  try {
    if (seed?.art === 'dorf') build(seed.seed);
    else if (seed?.art) {
      put(null);
      const d = anlegen(W, seed);
      W.tv++;
      W.sync();
      Object.assign(goal, { x: 0, z: 0, d, a: 0.7, e: 0.62 });
    } else if (!s && seed !== null) build(seed);
    else {
      put(s);
      Object.assign(goal, { x: 0, z: 0, d: 62, a: 0.7, e: 0.52 });
    }
  } catch (e) {
    if (old) put(old);
    throw e;
  }
  for (const k of ['x', 'z', 'd', 'a', 'e']) if (Number.isFinite(v?.[k])) goal[k] = v[k];
  if (first || v) Object.assign(view, goal, { y: view.y });
  pend = null;
  hist = [];
  fut = [];
  btns();
};
// ---------- Neue Karte: Landschaft, Größe, Wald, Seed und Name wählen ----------
const neueKarte = () => {
  const k = { art: 'fluss', gr: 1, wald: null, seed: wuerfel() },
    plan = (art = k.art) => ({ art, gr: k.gr, seed: k.seed, wald: k.wald ?? KARTEN[art].wald ?? 1 });
  dlg.onclose = null;
  let lauf = 0;
  const malen = (tippt) => {
    const nr = ++lauf,
      q = [];
    for (const b of dlg.querySelectorAll('.lk button')) {
      const o = plan(b.dataset.k),
        z = code(o);
      b.setAttribute('aria-pressed', o.art === k.art);
      if (b.dataset.z !== z) q[o.art === k.art ? 'unshift' : 'push']([b, o, z]);
    }
    // eine Skizze je Bild, dann bleibt der Dialog flott
    const weiter = () => {
      const e = nr === lauf && dlg.open && q.shift();
      if (!e) return;
      skizze(e[0].querySelector('canvas'), e[1]);
      e[0].dataset.z = e[2];
      requestAnimationFrame(weiter);
    };
    weiter();
    const fest = k.art === 'dorf' || k.art === 'zufall';
    dlg.querySelectorAll('#kwald button').forEach((b, i) => {
      b.setAttribute('aria-pressed', !fest && i === plan().wald);
      b.disabled = fest;
    });
    dlg.querySelectorAll('#kgross button').forEach((b, i) => b.setAttribute('aria-pressed', i === k.gr));
    if (!tippt) $('#kseed').value = k.seed;
    $('#kcode').textContent = code(echt(plan()));
  };
  const reihe = (id, name, l) => `<div><small>${txt(name, null, 'Titel')}</small><div class="wd" id="${id}">${l.map((n) => `<button>${txt(n, null, name)}</button>`).join('')}</div></div>`;
  dlg.innerHTML = `<h2>${txt('Neue Karte')}</h2><p>${txt('Such dir eine Landschaft aus. Deine jetzige Karte bleibt gesichert.')}</p>
<div class="lk">${Object.entries(KARTEN)
    .map(([k, o]) => `<button data-k="${k}"><canvas width="176" height="116" aria-hidden="true"></canvas><b>${txt(o.n)}</b><small>${txt(o.t)}</small></button>`)
    .join('')}</div>
<div class="nk">${reihe('kgross', 'Größe', GROSS)}${reihe('kwald', 'Bäume', WALD)}
<label class="sd"><small>${txt('Seed oder Kartencode')}</small><span><input type="text" id="kseed" maxlength="60" autocomplete="off" spellcheck="false"><button id="wuerfel" title="${txt('Neu würfeln')}" aria-label="${txt('Neu würfeln')}">${ic('dice')}</button></span></label>
<label><small>${txt('Name')}</small><input type="text" id="kname" maxlength="40" placeholder="${txt('Wird sonst ausgesucht')}" autocomplete="off"></label></div>
<p class="kc">${txt('Gleicher Code, gleiche Karte:')} <code id="kcode"></code></p>
<button class="ok" id="ok">${txt('Karte anlegen')}</button> <button class="ok no" id="no">${txt('Abbrechen')}</button>`;
  dlg.querySelector('.lk').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    k.art = b.dataset.k;
    malen();
  };
  for (const [id, w] of [['kwald', 'wald'], ['kgross', 'gr']])
    $('#' + id).onclick = (e) => {
      const i = [...$('#' + id).children].indexOf(e.target);
      if (i < 0) return;
      k[w] = i;
      malen();
    };
  $('#wuerfel').onclick = (e) => {
    e.preventDefault();
    k.seed = wuerfel();
    malen();
  };
  $('#kseed').oninput = (e) => {
    Object.assign(k, lies(e.target.value));
    malen(true);
  };
  $('#no').onclick = () => dlg.close();
  dlg.querySelectorAll('.nk input').forEach((i) => (i.onkeydown = (e) => e.key === 'Enter' && $('#ok').click()));
  $('#ok').onclick = () => {
    const name = $('#kname').value.trim();
    dlg.close();
    vil.fresh({ name: name || undefined, karte: echt(plan()) });
  };
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
  malen();
};
const vil = villages({
  neueKarte,
  store,
  hint,
  ask,
  ic,
  pack,
  unpack,
  roh: () => ter.roh,
  show,
  view: goal,
  count: () => W.items.length,
  after: (f) => (booting ? soon.push(f) : f()),
  // Handlung abschließen, bevor gesichert wird
  settle() {
    if (inp.act?.kind || inp.hd) inp.cancel();
    inp.endNudge();
    if (pend) save();
  },
  // kleines Bild der jetzigen Ansicht, null solange noch gebaut wird. ruhig: aus dem nächsten Bild und ohne den Hauptfaden anzuhalten, dann ein Promise
  thumb(ruhig) {
    if (booting || W.queue.length || inp.act || inp.hd || pho.on || !cv.width) return null;
    if (!ruhig) frame(performance.now(), true);
    const o = document.createElement('canvas'),
      a = 1.6;
    o.width = 320;
    o.height = 200;
    const w = Math.min(cv.width, cv.height * a),
      h = w / a;
    const c = o.getContext('2d'),
      q = [(cv.width - w) / 2, (cv.height - h) / 2, w, h];
    if (ruhig)
      return new Promise((r) => (knips = r))
        .then(() => createImageBitmap(cv, ...q.map(Math.round), { resizeWidth: 320, resizeHeight: 200, resizeQuality: 'medium' }))
        .then(packen);
    c.drawImage(cv, ...q, 0, 0, 320, 200);
    return o.toDataURL('image/webp', 0.8);
  },
});
// Höhe der Leisten für die Anordnung, siehe style.css
function layout() {
  const s = document.documentElement.style,
    h = (q) => $(q).offsetHeight || 0;
  s.setProperty('--dock', h('#dock') + 'px');
  s.setProperty('--env', h('#env') + 'px');
  s.setProperty('--gui', h('#guide') + 'px');
}
new ResizeObserver(layout).observe($('#dock'));
new ResizeObserver(layout).observe($('#env'));
$('#b-env').innerHTML = `${ic('clear')}<b></b>`;
$('#b-env').onclick = () => {
  $('#b-env').setAttribute('aria-expanded', document.body.classList.toggle('env'));
  layout();
};
clock();
// ---------- Bild ----------
let curQ;
function resize() {
  const q = Q[E.q] || Q.hoch,
    p = Math.min(devicePixelRatio, q.px) * (q.px < 1 ? q.px : 1);
  R.setPixelRatio(p);
  R.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  const s = R.getDrawingBufferSize(new T.Vector2());
  post.size(s.x, s.y, q.s);
  if (sky.l.shadow.mapSize.x !== q.sh) {
    sky.l.shadow.mapSize.set(q.sh, q.sh);
    sky.l.shadow.needsUpdate = true;
  }
  curQ = q;
  U.uRel.value = q.rel || 0;
}
addEventListener('resize', resize);
resize();
life.fx.link(R, sky, ter);

W.on = (ev, it) => {
  if (ev === 'built') life.fx.built(it);
  if (ev === 'done') life.fx.done(it);
  if (ev === 'settled') {
    life.settle();
    lodNew = true;
  }
};
// Spiegelung im Wasser: See und Meer, dazu der nächste gestaute Burggraben. Sind beide im Bild, wechseln sie sich ab
const rcam = new T.PerspectiveCamera(),
  pl = new T.Plane(),
  clip = new T.Vector4(),
  qv = new T.Vector4();
let zuletzt = false;
function mirror(once) {
  const l = ter.wmesh.visible && ter.lake,
    h = ter.hoch !== null;
  // ohne Wasser im Bild beim Laden nur die Steinchen aus W.warm, damit der erste Bau am Wasser nicht ruckelt
  if (!l && !h) return void (W.pre && spiegeln(WL, ter.refl, ter.wu.uRM, true));
  if (once && l && h) {
    spiegeln(WL, ter.refl, ter.wu.uRM);
    zuletzt = false;
  }
  zuletzt = h && (!l || !zuletzt);
  if (!zuletzt) return spiegeln(WL, ter.refl, ter.wu.uRM);
  ter.wu.uY2.value = ter.hoch;
  spiegeln(ter.hoch, ter.refl2, ter.wu.uRM2);
}
function spiegeln(y, ziel, uRM, nur) {
  rcam.copy(cam, false);
  if (nur) rcam.layers.set(1);
  const e = cam.matrixWorld.elements;
  const m = new T.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1);
  rcam.matrixAutoUpdate = false;
  rcam.matrixWorldAutoUpdate = false;
  const p = new T.Vector3().setFromMatrixPosition(cam.matrixWorld),
    d = new T.Vector3();
  cam.getWorldDirection(d);
  p.y = 2 * y - p.y;
  d.y *= -1;
  rcam.position.copy(p);
  rcam.up.set(0, 1, 0);
  rcam.matrixWorld.setPosition(p); // lookAt liest den Ort von hier
  rcam.lookAt(p.clone().add(d));
  rcam.updateMatrix();
  rcam.matrixWorld.copy(rcam.matrix);
  rcam.matrixWorldInverse.copy(rcam.matrixWorld).invert();
  rcam.projectionMatrix.copy(cam.projectionMatrix);
  uRM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(rcam.projectionMatrix).multiply(rcam.matrixWorldInverse);
  pl.set(new T.Vector3(0, 1, 0), -y + 0.03).applyMatrix4(rcam.matrixWorldInverse);
  clip.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
  const P = rcam.projectionMatrix.elements;
  const gl = R.coordinateSystem === T.WebGLCoordinateSystem; // dort Tiefe -1..1, sonst 0..1
  qv.set((Math.sign(clip.x) + P[8]) / P[0], (Math.sign(clip.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
  clip.multiplyScalar((gl ? 2 : 1) / clip.dot(qv));
  P[2] = clip.x;
  P[6] = clip.y;
  P[10] = clip.z + (gl ? 1 : 0);
  P[14] = clip.w;
  rcam.projectionMatrixInverse.copy(rcam.projectionMatrix).invert();
  const hid = [ter.wmesh, cursor, ...rad.dinge, life.smoke, life.glow, ...ter.chunks, ...life.parts].filter((o) => o.visible);
  if (weit && y === WL && !nur) hid.push(...weit.trocken(cam));
  if (weit && view.d > 120) hid.push(...scene.children.filter((o) => o.visible && o.material?.name === 'figur')); // zu klein, um sie im Wasser zu sehen
  hid.forEach((o) => (o.visible = false));
  R.setRenderTarget(ziel);
  R.setClearColor(0, 1);
  // Hier fehlt vieles, was Schatten wirft. Die Schattenkarte wartet darum auf das Hauptbild, sonst flackern die Schatten beim Ziehen
  const sh = sky.l.shadow,
    neu = sh.needsUpdate;
  if (!nur) sh.needsUpdate = false;
  R.render(scene, rcam);
  hid.forEach((o) => (o.visible = true));
  sh.needsUpdate = neu || !!nur; // nach dem Aufwärmen kennt sie sonst nur die Steinchen
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let lodNew = false,
  lodWait = 0,
  last = 0,
  fr = 0,
  brushT = 0,
  ft = 16,
  time = 0;
const env = { rain: 0, snowfall: 0, wind: 0, night: 0 };
// Bild im Nebenfaden packen: toBlob und toDataURL warten auf die Grafikkarte und hielten das Spiel 15 bis 140 ms an
let packer,
  reihe = Promise.resolve();
function packen(b) {
  packer ??= new Worker(
    URL.createObjectURL(
      new Blob([
        `onmessage = async ({ data: b }) => {
          const c = new OffscreenCanvas(b.width, b.height);
          c.getContext('2d').drawImage(b, 0, 0);
          b.close();
          postMessage(new FileReaderSync().readAsDataURL(await c.convertToBlob({ type: 'image/webp', quality: 0.8 })));
        };`,
      ]),
    ),
  );
  // eins nach dem anderen, sonst bekäme ein Dorf das Bild des anderen
  const p = reihe.then(
    () =>
      new Promise((r, x) => {
        packer.onmessage = (e) => r(e.data);
        packer.onerror = x;
        packer.postMessage(b, [b]);
      }),
  );
  reihe = p.catch(() => {});
  return p;
}
let knips = null; // wartet auf das nächste fertige Bild, siehe thumb
function frame(ms, once) {
  if (!once) requestAnimationFrame(frame);
  const raw = ms - last,
    dt = Math.min(0.06, raw / 1000 || 0.016);
  last = ms;
  ft = lerp(ft, dt * 1000, 0.05);
  time += dt;
  fr++;
  // Kamera
  const v = dt * view.d * 0.75,
    c = Math.cos(view.a),
    s = Math.sin(view.a);
  let kx = (keys.has('d') || keys.has('arrowright')) - (keys.has('a') || keys.has('arrowleft')),
    kz = (keys.has('s') || keys.has('arrowdown')) - (keys.has('w') || keys.has('arrowup'));
  const ka = booting || once ? null : inp.kante(dt);
  if (ka) {
    kx += ka[0] * 0.55;
    kz += ka[1] * 0.55;
  }
  if (kx || kz) {
    goal.x += (kx * c + kz * s) * v;
    goal.z += (-kx * s + kz * c) * v;
    const l = hyp(goal.x, goal.z);
    if (l > 62 + MEHR) {
      goal.x *= (62 + MEHR) / l;
      goal.z *= (62 + MEHR) / l;
    }
  }
  goal.a += ((keys.has('q') ? 1 : 0) - (keys.has('e') ? 1 : 0)) * dt * 1.6;
  const k = calm.matches ? 1 : 1 - Math.exp(-dt * 9);
  for (const q of ['x', 'z', 'd', 'a', 'e']) view[q] += (goal[q] - view[q]) * k;
  det.tick(dt, once);
  putzNeu();
  view.y += (Math.max(ter.h(view.x, view.z), WL) + 1.4 + det.hoch - view.y) * (det.on && calm.matches ? 1 : 1 - Math.exp(-dt * (det.on ? 7 : 4)));
  const ce = Math.cos(view.e);
  cam.position.set(view.x + Math.sin(view.a) * ce * view.d, view.y + Math.sin(view.e) * view.d, view.z + Math.cos(view.a) * ce * view.d);
  cam.position.y = Math.max(cam.position.y, ter.h(clamp(cam.position.x, -71 - MEHR, 71 + MEHR), clamp(cam.position.z, -71 - MEHR, 71 + MEHR)) + 1.2);
  cam.lookAt(view.x, view.y, view.z);
  cam.updateMatrixWorld();
  if (kx || kz) inp.nach();
  // Zeit und Wetter
  if (E.run) {
    E.t = (E.t + (dt * 24) / 240) % 24;
    if (fr % 10 === 0) {
      clock();
      const i = $('#time');
      if (i) i.value = E.t;
    }
  }
  const f = 1 - Math.exp(-dt * 1.3);
  for (let i = 0; i < 4; i++) wx.s.setComponent(i, lerp(wx.s.getComponent(i), +(E.season === i), f));
  wx.grey = lerp(wx.grey, [0, 0.55, 0.95][E.wx], f);
  const wet = E.wx === 2;
  wx.rain = lerp(wx.rain, +(wet && E.season !== 3), f);
  wx.snow = lerp(wx.snow, +(wet && E.season === 3), f);
  U.uSnow.value = lerp(U.uSnow.value, E.season === 3 ? 1 : 0, f * 0.7);
  U.uWet.value = lerp(U.uWet.value, +(wet && E.season !== 3), f * 0.6);
  U.uWind.value = lerp(U.uWind.value, [0.8, 1.1, 1.7][E.wx], f);
  U.uSeason.value.copy(wx.s);
  U.uTime.value = time;
  Object.assign(env, { t: E.t, fest: !!E.fest, season: E.season, cold: E.season === 3, rain: wx.rain, snowfall: wx.snow, wind: U.uWind.value - 0.8, night: U.uNight.value, warm: E.season < 2, birds: E.season < 3 });
  sky.set(E.t, wx.grey, U.uSnow.value, Math.max(1, view.d / 62)); // am Blickpunkt immer gleich klar, auch von weit oben
  const sm = sky.follow(view, view.d);
  if (sm) W.nat.schein(sky.l);
  const w = ter.wu;
  w.uSun.value.copy(sky.dir);
  w.uSunC.value.copy(sky.lc).multiplyScalar(0.35 * (1 - wx.grey));
  w.uSky.value.copy(sky.top).lerp(sky.hor, 0.5);
  w.fogColor.value.copy(scene.fog.color);
  w.fogDensity.value = scene.fog.density;
  const act = inp.act,
    fl = ter.flow(dt); // Gelände gleitet in seine neue Form
  if (fl === 2 || (fl && ms - brushT > 220)) {
    brushT = ms;
    W.ground(ter.moved);
    if (fl === 2) W.lv++;
    W.sync(null, 'zug');
  }
  if (act?.kind === 'land') {
    ter.brush(act.p.x, act.p.z, size.land, act.m, act.m === 'dig' ? dt * 5 : act.m === 'flat' ? dt * 2.5 : dt * 3.2, act.ref);
    life.fx.dig(act.p, size.land, act.m, dt);
    if (ms - brushT > 180) {
      brushT = ms;
      W.tv++;
      W.sync();
    }
  }
  W.hand = !!(act || inp.hd); // zieht gerade jemand?
  const mv = W.tick(time, dt, booting ? 26 : 8);
  life.fx.k = curQ.g;
  life.fx.vor = booting;
  life.tick(time, dt, cam, view, env, inp.act);
  (zauber ??= magic({ W, ter, life, snd, inp, cur, view })).tick(dt);
  rad.tick(ms, dt, once);
  if (fr % 6 === 0) snd.tick(env, time, cam, view, life);
  const wl = ter.spiegel(cam);
  ter.lod(cam, curQ.g, wl, curQ.leaf[0]);
  const br = once || knips ? null : inp.brush();
  cursor.visible = !!br;
  if (br) {
    cursor.position.set(br.x, Math.max(ter.h(br.x, br.z), WL) + 0.3, br.z);
    cursor.scale.setScalar(size[tool.id]);
  }
  // Was sich bewegt oder gerade neu dasteht, stünde sonst ein paar Bilder lang in seinem eigenen alten Schatten
  if (sm || fr % (STUFE && view.d > 120 ? curQ.n * 2 : curQ.n) === 0 || once || W.hand || fl || W.frisch) sky.l.shadow.needsUpdate = true;
  W.frisch = false;
  W.nat.view(cam, curQ.leaf, ter.lake || ter.hoch !== null ? wl : null);
  if (lodNew || fr % 90 === 0) {
    lodNew = false;
    lod.scan(scene);
  }
  // Fernansichten rechnen, wenn gerade niemand baut
  if (act || W.queue.length || W.late) lodWait = ms + 700;
  if (booting && W.steine && !lod.rt) {
    zugleich = true;
    wart++;
    lod
      .vor(W.steine[0].geometry)
      .catch((e) => console.warn('Fernansicht', e))
      .finally(() => wart--);
    zugleich = false;
  }
  // Hinter dem Ladebild bremst niemand: ohne Grenze stauen sich auf langsamen Karten Dutzende Bilder, und das erste sichtbare
  // wartet auf alle (Intel: über eine Sekunde). Darum höchstens zwei unterwegs, und am Ende wird leer gearbeitet
  const malt = !booting || once || (offen < 2 && glatt < 8);
  // Nach dem Bauen sind es nur ein paar Häuser, die haben Zeit: wenig je Bild, und nicht zusammen mit der Spiegelung
  const gemach = !booting && lod.jobs.length < 16;
  if (!once && malt && ms > lodWait && !wart && !(gemach && fr % curQ.w === curQ.w - 1)) lod.tick(gemach ? 0.5 : raw < 21 ? 4 : raw < 34 ? 2 : 1, gemach);
  const tan = Math.tan((cam.fov * Math.PI) / 360) * 2;
  lod.k = window.__g.k ?? curQ.lod;
  const fern = STUFE ? smooth(80, 190, view.d) : 0; // große Karten von weit oben: gröber, seltener
  lod.k *= 1 + fern;
  lod.shadow = (sky.l.shadow.camera.right * 2) / curQ.sh;
  R.info.reset();
  lod.px = (tan / ter.refl.height) * 2; // im gekräuselten Wasser reicht grob
  zugleich = booting;
  if (weit) {
    if (!booting && !lod.jobs.length && ms > lodWait && fr % 2) weit.ruhe(ms);
    weit.vor(cam);
  }
  // Bild, Spiegelung und Schatten zeigen denselben Stand: Lage aller Dinge nur einmal rechnen
  scene.updateMatrixWorld();
  scene.matrixWorldAutoUpdate = false;
  if (once || (booting ? malt && ++mb % curQ.w === 0 : fr % curQ.w === curQ.w - 1)) mirror(once); // versetzt, damit Schatten und Spiegelung nicht im selben Bild anfallen
  lod.px = tan / post.h;
  if (malt) post.render(scene, cam, { foc: pho.foc(view.d), dof: pho.on ? pho.dof : curQ.dof * (once || view.d < 120 ? 1 : 0.4), night: U.uNight.value, ao: curQ.ao, aoN: curQ.aoN || 14, t: time, sky, rays: curQ.ray || 0, feld: det.feld() });
  scene.matrixWorldAutoUpdate = true;
  zugleich = false;
  weit?.nach();
  if (booting && malt && !once) unterwegs();
  if (knips && !once) {
    knips();
    knips = null;
  }
  if (!once) inp.draw();
  window.__g.calls = R.info.render.drawCalls;
  window.__g.tris = R.info.render.triangles;
  window.__g.ms = ft;
  // Bildqualität: Median über je 4 s; Baustellen, Ziehen und Aussetzer zählen nicht. Selbst gewählte Stufen bleiben.
  if (E.q !== autoQ) autoQ = null;
  if (autoQ && !booting && !once && !act && !pho.on && !W.queue.length && !lod.jobs.length && raw < 250 && window.__g.auto !== false) {
    pace.push(raw);
    paceMs += raw;
    if (paceMs > 4000) {
      const m = pace.sort((x, y) => x - y)[pace.length >> 1],
        k = Object.keys(Q),
        i = k.indexOf(E.q);
      slow = m > (i ? 36 : 30) ? slow + 1 : 0;
      pace = [];
      paceMs = 0;
      if (slow > 1 && i < 2) {
        slow = 0;
        autoQ = E.q = k[i + 1];
        resize();
        store.set('env', E);
        hint(txt('Damit es flüssig läuft, ist die Bildqualität jetzt auf {q}. Oben kannst du sie ändern.', { q: txt(E.q, null, 'Bildqualität') }));
      }
    }
  }
  if (booting) {
    const n = W.queue.length;
    // erst zeigen, wenn die Grafikkarte alle Programme übersetzt hat und es flüssig läuft, sonst stockt das erste Bild
    glatt = n || wart || raw > 90 ? 0 : glatt + 1;
    leer = n ? 0 : leer || ms;
    $('#load i').style.width = clamp(1 - n / (boot0 || 1), 0.05) * 100 + '%';
    if (glatt === 8) {
      const q = R.backend.device?.queue;
      durch = !q;
      q?.onSubmittedWorkDone().then(
        () => (durch = true),
        () => (durch = true),
      );
    }
    if (!n && !(W.zu.offen && ms - leer < 9000) && ((glatt > 8 && durch) || ms - leer > 9000)) {
      booting = false;
      laden.an = null;
      W.nebenher();
      if (document.body.classList.contains('probe')) {
        select(null);
        document.body.classList.remove('probe');
      }
      $('#load').classList.add('off');
      ende();
      if (tour) {
        gui.frisch();
        gui.start();
      } else if (gui.neues(neuigkeiten)) soon.length || hint('');
      else if (!soon.length) hint(document.body.classList.contains('touch') ? 'Willkommen in Winkelhag. Zwei Finger bewegen die Ansicht.' : 'Willkommen in Winkelhag. Mausrad drücken und ziehen dreht die Ansicht, am Fensterrand schiebt sich die Karte. H zeigt die Hilfe.', 8000);
      soon.splice(0).forEach((f) => f());
    }
  }
}
const build = (seed) => {
  W.items = [];
  W.sync(); // räumt auch ein altes Meer weg
  ter.reset();
  const v = village(W, seed);
  W.tv++;
  W.sync();
  Object.assign(goal, { x: 0, z: 0, d: 64, e: 0.5, a: v.base * -1 + Math.PI / 2 + 2.6 });
};
// ersetzt das offene Dorf, mit Rückgängig
const newVillage = (seed) => {
  mark();
  select(null);
  build(seed);
  save();
};
// Beim Laden entstehen die Programme nebeneinander statt nacheinander. three lässt so lange aus, was noch nicht fertig ist.
// Nur für Durchgänge, die jedes Bild wiederkommen: Bildchen und Fernansicht zeichnen einmal, dort darf nichts fehlen.
// Eingriff in backend.createRenderPipeline von three 0.188. Sieht es anders aus, bleibt alles beim Alten.
let mb = 0, // gemalte Bilder
  offen = 0; // beim Laden: Bilder, an denen die Grafikkarte noch arbeitet
function unterwegs() {
  const q = R.backend.device?.queue;
  if (!q) return;
  offen++;
  const f = () => offen--;
  q.onSubmittedWorkDone().then(f, f);
}
let zugleich = false,
  wart = 0; // so viele Programme fehlen noch
{
  const B = R.backend,
    alt = B.createRenderPipeline;
  if (typeof alt === 'function' && alt.length === 2)
    B.createRenderPipeline = function (ro, p = null) {
      if (p || !zugleich) return alt.call(this, ro, p);
      const l = [];
      alt.call(this, ro, l);
      for (const q of l) {
        wart++;
        q.finally(() => wart--);
      }
    };
}
laden.an = (p) => {
  wart++;
  p.finally(() => wart--);
};
let glatt = 0, // flüssige Bilder in Folge beim Laden
  leer = 0, // seit wann alles gebaut ist
  durch = false, // die Grafikkarte hat alles abgearbeitet
  slow = 0,
  autoQ = E.q,
  pace = [],
  paceMs = 0,
  booting = true,
  boot0 = 1,
  tour = false;
window.__g = {
  snd,
  ruhe,
  weit,
  R,
  post,
  sky,
  lod,
  scene,
  cam,
  W,
  ter,
  E,
  view,
  goal,
  U,
  life,
  select,
  setTool,
  TOOLS,
  newVillage,
  village,
  undo,
  redo,
  inp,
  rad,
  vil,
  pho,
  det,
  gui,
  get group() {
    return group;
  },
  get steps() {
    return [hist.length, fut.length];
  },
  get sel() {
    return sel;
  },
  subI,
  ready: () => !booting && !W.queue.length && !W.bodenOffen && !W.zu.offen,
};
if (!muted) snd.vor();
const bilder = thumbs();
// #neu startet immer frisch und rührt kein gesichertes Dorf an
const how = await vil.boot(location.hash === '#neu');
tour = how === 'neu' && !gui.seen();
boot0 = W.queue.length;
Object.assign(view, goal);
const rest = await bilder;
bar();
// Tafel, Griffe und Umriss einmal kaum sichtbar über dem Ladebild zeigen: der Browser übersetzt seine eigenen Zeichenprogramme
// erst beim ersten Zeigen, das hielt sonst das Bild beim ersten Bau auf
const muster = W.items.find((i) => i.t === 'house');
if (muster) {
  document.body.classList.add('probe');
  select(muster);
}
setInterval(() => store.set('view', { ...goal, id: vil.id }), 4000);
(function wart() {
  if (booting || W.queue.length) setTimeout(wart, 200);
  else rest();
})();
requestAnimationFrame(frame);
