import * as T from 'three';
import { U, WL, pieceMat, bakeNoise } from './shade.js';
import { Terrain, PLAY, N } from './terrain.js';
import { World, buildAny, freeCtx, topOf } from './world.js';
import { Sky } from './sky.js';
import { Post } from './post.js';
import { Lod } from './lod.js';
import { Life } from './life.js';
import { Sound } from './audio.js';
import { village } from './gen.js';
import { treeG, TREES } from './nature.js';
import { DECOS } from './props.js';
import { PAL } from './parts.js';
import { Frame } from './geo.js';
import { clamp, lerp, hyp, TAU, FOOT, half, inside, sample, local } from './util.js';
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
const R = new T.WebGLRenderer({ canvas: cv, powerPreference: 'high-performance', antialias: false });
R.extensions.get('OES_texture_float_linear');
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFSoftShadowMap;
R.shadowMap.autoUpdate = false;
R.toneMapping = T.NoToneMapping;
R.info.autoReset = false;
bakeNoise(R);
cv.addEventListener('webglcontextrestored', () => setTimeout(() => bakeNoise(R)));
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(34, 1, 0.8, 1500),
  ter = new Terrain(scene),
  W = new World(scene, ter),
  sky = new Sky(scene),
  post = new Post(R),
  lod = new Lod(R),
  life = new Life(scene, W),
  snd = new Sound();
// ---------- Einstellungen und Umgebung ----------
const Q = {
  hoch: { px: 1.5, s: 4, g: 1, ao: true, dof: 1, sh: 4096, n: 2, w: 2, lod: 0.7, leaf: [80, 0.45] },
  mittel: { px: 1, s: 4, g: 0.6, ao: true, dof: 1, sh: 2048, n: 4, w: 3, aoN: 9, lod: 0.9, leaf: [60, 0.35] },
  flott: { px: 0.8, s: 0, g: 0.22, ao: false, dof: 0, sh: 2048, n: 8, w: 6, lod: 1.2, leaf: [36, 0.22] },
};
const E = { t: 16.6, run: false, season: 1, wx: 0, q: 'hoch', ...store.get('env') };
let wx = { grey: 0, rain: 0, snow: 0, s: new T.Vector4(0, 1, 0, 0) };
wx.s.setComponent(1, 0).setComponent(E.season, 1);
const view = { x: 0, z: 0, y: 1, d: 62, a: 0.7, e: 0.52 },
  goal = { ...view };
// ---------- Speichern, Rückgängig ----------
let hist = [],
  fut = [];
const snap = () => ({ i: JSON.stringify(W.items), h: ter.H.slice() });
const mark = () => {
  hist.push(snap());
  if (hist.length > 60) hist.shift();
  fut = [];
  btns();
};
const apply = (s) => {
  const a = new Map(W.items.map((i) => [i.id, i]));
  W.items = JSON.parse(s.i).map((n) => {
    const o = a.get(n.id);
    if (o) {
      for (const k in o) delete o[k];
      return Object.assign(o, n);
    }
    return n;
  });
  W.id = Math.max(W.id, 1, ...W.items.map((i) => i.id + 1));
  ter.H.set(s.h);
  ter.update();
  W.tv++;
  if (sel && !W.get(sel.id)) select(null);
  else if (sel) select(W.get(sel.id));
  W.sync();
  save();
};
const undo = () => {
    if (hist.length) {
      fut.push(snap());
      apply(hist.pop());
      btns();
    }
  },
  redo = () => {
    if (fut.length) {
      hist.push(snap());
      apply(fut.pop());
      btns();
    }
  };
const pack = () => {
  const a = new Int16Array(ter.H.length);
  ter.H.forEach((v, i) => (a[i] = Math.round(v * 400)));
  let s = '';
  const b = new Uint8Array(a.buffer);
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return { v: 1, items: W.items, h: btoa(s) };
};
const unpack = (d) => {
  const b = Uint8Array.from(atob(d.h), (c) => c.charCodeAt(0)),
    a = new Int16Array(b.buffer);
  if (a.length !== N * N || !Array.isArray(d.items)) throw Error('Datei passt nicht');
  return { i: JSON.stringify(d.items), h: Float32Array.from(a, (v) => v / 400) };
};
let st = 0;
const save = () => {
  clearTimeout(st);
  st = setTimeout(() => {
    if (!store.set('dorf', pack())) hint('Automatisch speichern geht gerade nicht. Sichere dein Dorf als Datei.');
  }, 900);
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
  del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  undo: '<path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6"/>',
  redo: '<path d="M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.500 8.500h.01M15.500 15.500h.01M12 12h.01M15.500 8.500h.01M8.500 15.500h.01" stroke-width="2.600"/>',
  new: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>',
  save: '<path d="M12 3v12m-4-4l4 4 4-4M4 20h16"/>',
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
  high: '<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>',
  rot: '<path d="M19 12a7 7 0 1 1-2.500-5.400M17 2v5h-5"/>',
  copy: '<path d="M8 8h11v12H8zM16 8V4H5v12h3"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
};
const ic = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const B = (name, o, w, d) => ({ name, kind: 'box', o, w, d });
const TOOLS = [
  { id: 'sel', name: 'Auswählen', icon: 'sel', hint: 'Klick ein Bauwerk an, um es zu ändern. Leere Wiese ziehen dreht die Ansicht.', list: null },
  {
    id: 'haus',
    name: 'Häuser',
    list: [
      ['Haus', { t: 'house' }, 6, 4.8],
      ['Fachwerk', { t: 'house', mat: 'fach' }, 6, 5],
      ['Steinhaus', { t: 'house', mat: 'stein' }, 6, 4.6],
      ['Strohdach', { t: 'house', roof: 'stroh', h: 1 }, 6.4, 4.8],
      ['Scheune', { t: 'barn', h: 1 }, 7.5, 5.5],
    ].map((a) => ({ name: a[0], kind: 'box', o: a[1], w: a[2], d: a[3] })),
    hint: 'Zieh auf der Wiese ein Haus auf. Mausrad beim Ziehen: Stockwerke.',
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
    ],
    hint: 'Zieh Türme und Bergfried auf. Burgmauern ziehst du als Linie, wo ein Weg kreuzt, entsteht ein Torhaus.',
  },
  {
    id: 'bes',
    name: 'Kirche, Mühle',
    list: [
      { name: 'Kirche', kind: 'box', o: { t: 'church', h: 2 }, w: 12, d: 5.6 },
      { name: 'Windmühle', kind: 'round', o: { t: 'mill', h: 3 }, r: 2.2 },
    ],
    hint: 'Zieh den Grundriss auf. Häuser direkt am Wasser bekommen von selbst ein Mühlrad.',
  },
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
    ],
    hint: 'Zieh Wege durch Häuser (Durchfahrt), Mauern (Tor) oder Wasser (Brücke).',
  },
  {
    id: 'land',
    name: 'Land',
    size: 6,
    list: [
      { name: 'Wasser', kind: 'land', m: 'dig', icon: 'dig' },
      { name: 'Heben', kind: 'land', m: 'up', icon: 'up' },
      { name: 'Senken', kind: 'land', m: 'down', icon: 'down' },
      { name: 'Glätten', kind: 'land', m: 'flat', icon: 'flat' },
    ],
    hint: 'Mal mit gedrückter Maustaste. Senken unter den Wasserspiegel füllt sich mit Wasser.',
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
    list: Object.entries(DECOS).map(([k, n]) => ({ name: n, kind: 'spot', o: { t: 'deco', k } })),
    hint: 'Klick setzt das Stück und richtet es zum nächsten Weg aus.',
  },
  { id: 'weg-damit', name: 'Abreißen', icon: 'del', list: null, hint: 'Klick oder zieh über alles, was weg soll.' },
];
let tool = TOOLS[0],
  subI = {},
  size = { land: 6, natur: 3 };
const cur = () => tool.list?.[subI[tool.id] || 0];
let ht = 0;
const hint = (s, ms = 5200) => {
  const h = $('#hint');
  h.textContent = s;
  h.classList.add('on');
  clearTimeout(ht);
  ht = setTimeout(() => h.classList.remove('on'), ms);
};
function thumbs() {
  const S = 128,
    rt = new T.WebGLRenderTarget(S * 2, S * 2, { type: T.HalfFloatType, samples: 4 }),
    sc = new T.Scene(),
    c = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 400),
    l = new T.DirectionalLight(0xfff0d8, 3.6);
  l.position.set(3, 5, 4);
  sc.add(l, new T.HemisphereLight(0xcfe2ff, 0x77704a, 1.5));
  const m = pieceMat(),
    buf = new Uint16Array(S * S * 16),
    o = document.createElement('canvas');
  o.width = o.height = S * 2;
  const x = o.getContext('2d'),
    half = T.DataUtils.fromHalfFloat;
  const shot = (g) => {
    const ge = g.geometry(),
      me = new T.Mesh(ge, m);
    sc.add(me);
    const s = ge.boundingSphere,
      b = ge.boundingBox,
      ce = b.getCenter(new T.Vector3());
    ce.y = lerp(Math.max(b.min.y, -0.2), b.max.y, 0.5);
    const d = new T.Vector3(0.75, 0.55, 1).normalize();
    c.position.copy(ce).addScaledVector(d, 120);
    c.lookAt(ce);
    c.updateMatrixWorld();
    let r = 0;
    const q = new T.Vector3();
    for (const u of [b.min.x, b.max.x])
      for (const v of [Math.max(-0.2, b.min.y), b.max.y])
        for (const w of [b.min.z, b.max.z]) {
          q.set(u, v, w).applyMatrix4(c.matrixWorldInverse);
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
    R.readRenderTargetPixels(rt, 0, 0, S * 2, S * 2, buf);
    const im = x.createImageData(S * 2, S * 2);
    for (let j = 0; j < S * 2; j++)
      for (let i = 0; i < S * 2; i++) {
        const a = ((S * 2 - 1 - j) * S * 2 + i) * 4,
          k = (j * S * 2 + i) * 4,
          A = half(buf[a + 3]);
        for (let n = 0; n < 3; n++) {
          const v = A ? (half(buf[a + n]) / A) * 0.8 : 0,
            t = clamp((v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14));
          im.data[k + n] = 255 * Math.pow(t, 1 / 2.2);
        }
        im.data[k + 3] = A * 255;
      }
    x.putImageData(im, 0, 0);
    sc.remove(me);
    ge.dispose();
    return o.toDataURL('image/webp', 0.9);
  };
  const f = { ...freeCtx };
  for (const t of TOOLS)
    for (const e of t.list || []) {
      if (e.icon) continue;
      if (e.kind === 'spray') {
        e.img = shot(treeG(e.k, 2));
        continue;
      }
      const it = { seed: e.name.length * 7 + 3, rot: 0, x: 0, z: 0, h: 2, ...e.o };
      if (e.kind === 'box') {
        it.w = e.w * (e.o.t === 'field' ? 0.55 : 1);
        it.d = e.d * (e.o.t === 'field' ? 0.55 : 1);
      }
      if (e.kind === 'round') it.r = e.r;
      if (e.kind === 'line') {
        const L = e.o.t === 'path' ? 2.2 : it.h > 3 ? 4 : 1.8;
        it.pts = [
          [-L, L * 0.35],
          [0, -0.1 * L],
          [L, -L * 0.35],
        ];
        const p = sample(it.pts, 0.5).map((q) => ({ ...q, y: 0 }));
        p.br = [];
        if (it.t === 'path') {
          e.img = roadImg(it);
          continue;
        }
      }
      try {
        e.img = shot(buildAny(it, f));
      } catch (err) {
        console.error('Bildchen', e.name, err);
      }
    }
  R.setRenderTarget(null);
  rt.dispose();
  m.dispose();
}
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
const pic = (e) => (e.img ? `<img src="${e.img}" alt="">` : `<span class="ic">${ic(e.icon || 'sel')}</span>`);
function bar() {
  $('#bar').innerHTML = TOOLS.map(
    (t, i) =>
      `<button data-i="${i}" aria-pressed="${t === tool}" title="Taste ${i === 9 ? 0 : i === 10 ? 'X' : i + 1}">${pic(t.icon ? t : t.list[0].img ? t.list[0] : t.list[0])}<span>${t.name}</span></button>`,
  ).join('');
  $('#sub').innerHTML =
    (tool.list || []).map((e, i) => `<button data-i="${i}" aria-pressed="${e === cur()}">${pic(e)}<span>${e.name}</span></button>`).join('') +
    (tool.size
      ? `<label>Pinselgröße<input type="range" id="size" min="${tool.id === 'land' ? 2 : 1}" max="${tool.id === 'land' ? 16 : 9}" step=".5" value="${size[tool.id]}"></label>`
      : '');
}
$('#bar').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) setTool(TOOLS[b.dataset.i]);
};
$('#sub').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    subI[tool.id] = +b.dataset.i;
    bar();
  }
};
$('#sub').oninput = (e) => {
  if (e.target.id === 'size') size[tool.id] = +e.target.value;
};
const setTool = (t) => {
  tool = t;
  select(null);
  bar();
  hint(t.hint);
  cv.style.cursor = t.id === 'sel' ? 'default' : 'crosshair';
};
// ---------- Kopfzeile, Umgebung ----------
const SYS = [
  ['undo', 'Rückgängig (Strg+Z)', () => undo()],
  ['redo', 'Wiederholen (Strg+Y)', () => redo()],
  [
    'dice',
    'Neues Zufallsdorf',
    () =>
      ask('Neues Zufallsdorf bauen?', 'Dein jetziges Dorf wird ersetzt. Mit Rückgängig bekommst du es zurück.', 'Dorf bauen', () =>
        newVillage((Math.random() * 1e6) | 0),
      ),
  ],
  [
    'new',
    'Leere Wiese',
    () =>
      ask('Mit leerer Wiese anfangen?', 'Dein jetziges Dorf wird ersetzt. Mit Rückgängig bekommst du es zurück.', 'Leeren', () => {
        mark();
        W.items = [];
        ter.reset();
        ter.update();
        W.tv++;
        select(null);
        W.sync();
        save();
      }),
  ],
  [
    'save',
    'Als Datei sichern',
    () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(pack())], { type: 'application/json' }));
      a.download = 'winkelhag-dorf.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
    },
  ],
  [
    'load',
    'Datei öffnen',
    () => {
      const f = document.createElement('input');
      f.type = 'file';
      f.accept = '.json';
      f.onchange = async () => {
        try {
          const s = unpack(JSON.parse(await f.files[0].text()));
          mark();
          apply(s);
        } catch {
          hint('Diese Datei ist kein Dorf aus Winkelhag.');
        }
      };
      f.click();
    },
  ],
  ['cam', 'Foto aufnehmen (F)', () => photo()],
  [
    'gear',
    'Bildqualität',
    () => {
      const k = Object.keys(Q);
      E.q = k[(k.indexOf(E.q) + 1) % 3];
      resize();
      hint('Bildqualität: ' + E.q);
      store.set('env', E);
    },
  ],
  ['snd', 'Ton an oder aus (M)', () => sound()],
  ['help', 'Hilfe (H)', () => help()],
];
$('#sys').innerHTML = SYS.map(([k, t], i) => `<button data-i="${i}" id="b-${k}" title="${t}" aria-label="${t}">${ic(k)}</button>`).join('');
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
    `<div class="t"><b></b><button id="run" title="Tageslauf" aria-label="Tageslauf an oder aus" aria-pressed="${E.run}">${ic(E.run ? 'pause' : 'play')}</button><input type="range" id="time" aria-label="Uhrzeit" min="0" max="24" step=".05" value="${E.t}"></div><div class="row">${SEA.map(([k, n], i) => `<button data-s="${i}" title="${n}" aria-label="${n}" aria-pressed="${E.season === i}">${ic(k)}</button>`).join('')}</div><div class="row">${WX.map(([k, n], i) => `<button data-w="${i}" title="${n}" aria-label="${n}" aria-pressed="${E.wx === i}">${ic(k)}</button>`).join('')}</div>`;
  clock();
}
const clock = () => {
  const m = Math.round(E.t * 60) % 1440;
  $('#env b').textContent = `${(m / 60) | 0}:${String(m % 60).padStart(2, '0')}`;
};
$('#env').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'run') E.run = !E.run;
  if (b.dataset.s) E.season = +b.dataset.s;
  if (b.dataset.w) E.wx = +b.dataset.w;
  envUI();
  store.set('env', E);
};
$('#env').oninput = (e) => {
  E.t = +e.target.value;
  clock();
};
$('#env').onchange = () => store.set('env', E);
envUI();
const dlg = $('#help');
const ask = (h, p, b, f) => {
  dlg.innerHTML = `<h2>${h}</h2><p style="margin-top:14px">${p}</p><button class="ok" id="ok">${b}</button> <button class="ok" style="background:#e6dabd;color:inherit" id="no">Abbrechen</button>`;
  dlg.showModal();
  $('#ok').onclick = () => {
    dlg.close();
    f();
  };
  $('#no').onclick = () => dlg.close();
};
const help = () => {
  dlg.innerHTML = `<h2>So baust du</h2><dl><dt>Linke Maustaste</dt><dd>Bauen, malen oder auswählen</dd><dt>Rechte Maustaste</dt><dd>Ansicht drehen</dd><dt>Mittlere Taste, WASD</dt><dd>Ansicht verschieben</dd><dt>Mausrad</dt><dd>Näher heran. Beim Ziehen eines Hauses: Stockwerke</dd><dt>1 bis 0, X</dt><dd>Werkzeuge</dd><dt>R, Entf</dt><dd>Ausgewähltes neu würfeln, abreißen</dd><dt>Strg+Z, Strg+Y</dt><dd>Rückgängig, wiederholen</dd></dl><h4>Probier das aus</h4><p>Zieh einen Weg durch ein Haus, durch eine Burgmauer und über einen Fluss. Stell ein Haus ans Wasser. Setz Häuser dicht an eine Straße, dann ziehen Bäcker, Schmied oder Wirt ein. Dreh die Uhr auf 21 Uhr.</p><button class="ok" id="ok">Losbauen</button>`;
  dlg.showModal();
  $('#ok').onclick = () => dlg.close();
};
const photo = () => {
  document.body.classList.add('photo');
  frame(performance.now(), true);
  cv.toBlob((b) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = 'winkelhag.png';
    a.click();
    document.body.classList.remove('photo');
    setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
  });
};
// ---------- Auswahl ----------
let sel = null;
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
};
const css = (c) => `rgb(${c.map((v) => Math.round(255 * Math.pow(clamp(v), 1 / 2.2))).join()})`;
function select(it) {
  sel = it;
  $('#sel').hidden = !it;
  if (it) selUI();
  handles();
}
function selUI() {
  const it = sel,
    o = [],
    chips = (k, l, t) =>
      o.push(
        `<div><small>${t}</small><div class="g">${l.map(([v, n]) => `<button data-k="${k}" data-v='${JSON.stringify(v)}' aria-pressed="${(it[k] ?? null) === v}">${n}</button>`).join('')}</div></div>`,
      ),
    sw = (k, l, t) =>
      o.push(
        `<div><small>${t}</small><div class="g sw">${l.map((c, i) => `<button data-k="${k}" data-v="${it[k] === i + 1 ? 'null' : i + 1}" aria-pressed="${it[k] === i + 1}" aria-label="${t} ${i + 1}" style="background:${css(c)}"></button>`).join('')}</div></div>`,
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
  if (b === 'tower' || b === 'church' || b === 'mill')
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
  if (b === 'church')
    chips(
      'top',
      [
        ['spitz', 'Spitz'],
        ['zelt', 'Flach'],
        ['zinnen', 'Zinnen'],
      ],
      'Turmdach',
    );
  if (FOOT[b]) {
    const rs = b === 'keep' ? ['ziegel', 'schiefer'] : b === 'mill' ? ['schindel', 'stroh', 'ziegel'] : ['ziegel', 'schiefer', 'schindel', 'stroh'];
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
    if (b !== 'barn' && b !== 'keep') sw('wc', PAL.plaster, 'Putzfarbe');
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
    `<h3>${b === 'deco' ? DECOS[it.k] : b === 'tree' ? TREES[it.k] : NAME[b]}</h3>${o.join('')}<div class="act"><button data-a="dice">${ic('dice')} Neu würfeln</button><button data-a="copy">${ic('copy')} Kopie</button><button data-a="del">${ic('del')} Weg</button></div>`;
}
$('#sel').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b || !sel) return;
  const a = b.dataset.a;
  if (a === 'del') return remove(sel);
  if (a === 'dice') return reroll();
  if (a === 'copy') {
    mark();
    const c = JSON.parse(JSON.stringify(sel));
    delete c.id;
    c.seed = (Math.random() * 1e6) | 0;
    const m = (c.w || c.r * 2 || 2) + 1.5;
    if (c.pts) c.pts = c.pts.map((p) => [p[0] + 3, p[1] + 3]);
    else {
      const f = new Frame(c.x, 0, c.z, c.rot || 0).p(m, 0, 0);
      c.x = f[0];
      c.z = f[2];
    }
    W.add(c);
    W.sync();
    select(c);
    snd.clack();
    save();
    return;
  }
  mark();
  const v = JSON.parse(b.dataset.v);
  if (v === null) delete sel[b.dataset.k];
  else sel[b.dataset.k] = v;
  if (b.dataset.k === 'roof') delete sel.rc;
  if (b.dataset.k === 'kind') sel.h = Math.max(1, sel.h);
  W.sync(sel);
  selUI();
  snd.clack(3);
  save();
};
const reroll = () => {
    if (!sel) return;
    mark();
    sel.seed = (Math.random() * 1e6) | 0;
    const n = W.M.get(sel.id);
    if (n) n.grow = W.now;
    W.nat.born.delete(sel.id);
    W.sync(sel);
    snd.clack(6);
    save();
  },
  remove = (it) => {
    mark();
    W.del(it);
    select(null);
    W.sync();
    snd.clack(4, 0.5);
    save();
  };
// Griffe
let hs = [];
function handles() {
  const H = $('#handles');
  H.innerHTML = '';
  hs = [];
  const it = sel;
  if (!it) return;
  const add = (cls, icon, label, pos, drag) => {
    const b = document.createElement('button');
    b.className = cls;
    b.innerHTML = icon ? ic(icon) : '';
    b.title = label;
    b.setAttribute('aria-label', label);
    H.append(b);
    const h = { b, pos };
    hs.push(h);
    b.onpointerdown = (e) => {
      if (e.button) return;
      e.preventDefault();
      e.stopPropagation();
      b.setPointerCapture(e.pointerId);
      mark();
      const s = JSON.parse(JSON.stringify(it)),
        p0 = ground(e),
        y0 = e.clientY;
      let last = 0;
      b.onpointermove = (m) => {
        drag(m, { s, p0, p: ground(m), dy: y0 - m.clientY });
        const n = performance.now(),
          full = n - last > 140;
        if (full) last = n;
        W.sync(it, full);
        if (!FOOT[it.t] && !it.pts) W.nat.sync(W, W.now);
      };
      b.onpointerup = () => {
        b.onpointermove = b.onpointerup = null;
        W.sync(it);
        selUI();
        snd.clack(4);
        save();
      };
    };
    return h;
  };
  const y = () => ter.h(it.x, it.z),
    F = () => new Frame(it.x, 0, it.z, it.rot || 0),
    gp = (p) => [p[0], Math.max(ter.h(p[0], p[2]), WL) + 0.4, p[2]];
  if (it.pts) {
    it.pts.forEach((_, i) => {
      const closed = hyp(it.pts[0][0] - it.pts.at(-1)[0], it.pts[0][1] - it.pts.at(-1)[1]) < 0.1;
      if (closed && i === it.pts.length - 1) return;
      add(
        'dot',
        '',
        'Punkt verschieben',
        () => it.pts[i] && gp([it.pts[i][0], 0, it.pts[i][1]]),
        (e, { p }) => {
          if (p) {
            it.pts[i] = [p.x, p.z];
            if (closed && i === 0) it.pts[it.pts.length - 1] = [p.x, p.z];
          }
        },
      );
    });
    const m = () => it.pts[it.pts.length >> 1];
    if (it.t === 'wall')
      add(
        '',
        'high',
        'Höhe ändern',
        () => {
          const p = m();
          return [p[0], ter.h(...p) + it.h + 1.6, p[1]];
        },
        (e, { s, dy }) => (it.h = clamp(s.h + dy / 38, 0.7, 8)),
      );
    add(
      'big',
      'move',
      'Verschieben',
      () => {
        const p = m();
        return [p[0], ter.h(...p) + (it.h || 0) * 0.5 + 0.6, p[1]];
      },
      (e, { s, p, p0 }) => {
        if (p && p0) it.pts = s.pts.map((q) => [q[0] + p.x - p0.x, q[1] + p.z - p0.z]);
      },
    );
    return;
  }
  add(
    'big',
    'move',
    'Verschieben',
    () => [it.x, y() + 0.6, it.z],
    (e, { s, p, p0 }) => {
      if (!p || !p0) return;
      const x = s.x + p.x - p0.x,
        z = s.z + p.z - p0.z;
      if (hyp(x, z) < PLAY) {
        it.x = x;
        it.z = z;
      }
    },
  );
  if (FOOT[it.t] && it.t !== 'barn')
    add(
      '',
      'high',
      'Höhe ändern',
      () => {
        const n = W.M.get(it.id);
        return [it.x, (n?.out.top ?? y() + topOf(it)) + 1, it.z];
      },
      (e, { s, dy }) => (it.h = clamp(Math.round(s.h + dy / 42), 1, it.t === 'tower' ? 8 : it.t === 'church' ? 7 : 6)),
    );
  if (it.t === 'tree')
    add(
      '',
      'high',
      'Größe ändern',
      () => [it.x, y() + 5 * it.s, it.z],
      (e, { s, dy }) => (it.s = clamp(s.s + dy / 150, 0.4, 2.2)),
    );
  if (it.t !== 'flower' && it.t !== 'tree' && it.t !== 'tower' && it.t !== 'mill')
    add(
      '',
      'rot',
      'Drehen',
      () => {
        const h = it.w ? half(it) : [1.4, 1.4];
        return gp(F().p(0, 0, h[1] + 2.4));
      },
      (e, { p }) => {
        if (p) {
          let a = Math.atan2(p.x - it.x, p.z - it.z);
          if (e.shiftKey) a = (Math.round(a / (Math.PI / 12)) * Math.PI) / 12;
          it.rot = a;
        }
      },
    );
  if (it.r)
    add(
      'dot',
      '',
      'Größe ändern',
      () => gp([it.x + it.r, 0, it.z]),
      (e, { p }) => {
        if (p) it.r = clamp(hyp(p.x - it.x, p.z - it.z), it.t === 'flower' ? 1 : 1.2, it.t === 'flower' ? 9 : 4.5);
      },
    );
  if (it.w)
    for (const [a, b] of [
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ])
      add(
        'dot',
        '',
        'Größe ändern',
        () => gp(F().p((a * it.w) / 2, 0, (b * it.d) / 2)),
        (e, { s, p }) => {
          if (!p) return;
          const f = new Frame(s.x, 0, s.z, s.rot),
            o = f.p((-a * s.w) / 2, 0, (-b * s.d) / 2),
            [lx, lz] = local({ x: o[0], z: o[2], rot: s.rot }, p.x, p.z),
            w = clamp(Math.abs(lx), MIN[it.t] || 2.6, 22),
            d = clamp(Math.abs(lz), MIN[it.t] || 2.6, 22),
            c = new Frame(o[0], 0, o[2], s.rot).p((a * w) / 2, 0, (b * d) / 2);
          Object.assign(it, { w, d, x: c[0], z: c[2] });
        },
      );
}
const MIN = { house: 2.8, barn: 3.5, keep: 4, church: 4, field: 2.5 };
const pv = new T.Vector3();
function placeHandles() {
  for (const h of hs) {
    const p = h.pos();
    if (!p) {
      h.b.hidden = true;
      continue;
    }
    pv.set(...p).project(cam);
    h.b.hidden = pv.z > 1;
    h.b.style.transform = `translate(${(pv.x * 0.5 + 0.5) * innerWidth}px,${(0.5 - pv.y * 0.5) * innerHeight}px)`;
  }
}
// ---------- Eingabe ----------
const rc = new T.Raycaster(),
  nd = new T.Vector2();
const aim = (e) => {
  nd.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  rc.setFromCamera(nd, cam);
};
function ground(e) {
  aim(e);
  const o = rc.ray.origin,
    d = rc.ray.direction;
  let a = 0;
  for (let t = 1; t < 420; t += Math.max(0.35, t * 0.012)) {
    const x = o.x + d.x * t,
      z = o.z + d.z * t,
      y = o.y + d.y * t;
    if (y < Math.max(ter.h(x, z), WL)) {
      let b = t;
      for (let i = 0; i < 14; i++) {
        const m = (a + b) / 2;
        o.y + d.y * m < Math.max(ter.h(o.x + d.x * m, o.z + d.z * m), WL) ? (b = m) : (a = m);
      }
      const p = { x: o.x + d.x * b, z: o.z + d.z * b };
      const l = hyp(p.x, p.z);
      if (l > PLAY) {
        p.x *= PLAY / l;
        p.z *= PLAY / l;
        p.out = l > PLAY + 4;
      }
      return p;
    }
    a = t;
  }
  return null;
}
// Ausrichtung: am nächsten Weg oder Haus, sonst zur Kamera
const align = (p) => {
  let b = { d: 9, r: view.a };
  for (const q of W.paths)
    for (const s of q.pts) {
      const d = hyp(s.x - p.x, s.z - p.z) - q.w / 2;
      if (d < b.d) {
        const n = (p.x - s.x) * -s.tz + (p.z - s.z) * s.tx > 0 ? -1 : 1;
        b = { d, r: Math.atan2(-s.tz * n, s.tx * n) };
      }
    }
  for (const o of W.items)
    if (((FOOT[o.t] && o.w) || o.t === 'field') && hyp(o.x - p.x, o.z - p.z) - Math.max(...half(o)) < Math.min(b.d, 4))
      b = { d: Math.min(b.d, 4) - 0.01, r: o.rot };
  return b.r;
};
const cursor = new T.Mesh(
  new T.RingGeometry(0.94, 1, 64).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthTest: false }),
);
cursor.renderOrder = 9;
scene.add(cursor);
let act = null,
  ptr = null,
  pts = new Map(),
  keys = new Set();
const snapEnd = (p, t) => {
  let b = null;
  for (const q of W.items)
    if (q.t === t && q.pts && q !== act?.it)
      for (const s of t === 'path' ? W.paths.find((k) => k.id === q.id)?.pts || [] : [q.pts[0], q.pts.at(-1)].map((a) => ({ x: a[0], z: a[1] }))) {
        const d = hyp(s.x - p.x, s.z - p.z);
        if (d < 1.5 && (!b || d < b.d)) b = { d, x: s.x, z: s.z };
      }
  return b || p;
};
cv.onpointerdown = (e) => {
  cv.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) {
    if (act?.kind) cancel();
    act = { cam: 'touch', ...two() };
    return;
  }
  if (e.button === 2 || e.button === 1) {
    act = { cam: e.button === 1 || e.shiftKey ? 'pan' : 'orb', x: e.clientX, y: e.clientY };
    return;
  }
  if (e.button) return;
  const p = ground(e),
    t = cur();
  if (tool.id === 'sel') {
    aim(e);
    const h = W.pick(rc);
    if (h?.it && h.it === sel && !sel.pts && p) {
      mark();
      act = { kind: 'move', s: { x: sel.x, z: sel.z }, p0: p, last: 0 };
      return;
    }
    act = { cam: 'orb', x: e.clientX, y: e.clientY, click: h?.it || null, m: 0 };
    return;
  }
  if (!p || p.out) return;
  if (tool.id === 'weg-damit') {
    mark();
    act = { kind: 'del' };
    erase(e);
    return;
  }
  select(null);
  mark();
  if (t.kind === 'box') {
    const it = {
      ...t.o,
      rot: align(p),
      x: p.x,
      z: p.z,
      w: MIN[t.o.t],
      d: MIN[t.o.t],
      h: t.o.h || 1 + ((Math.random() * 3) | 0),
      seed: (Math.random() * 1e6) | 0,
    };
    act = { kind: 'box', it, p0: p, t };
  } else if (t.kind === 'round')
    act = { kind: 'round', it: { ...t.o, x: p.x, z: p.z, r: t.r, h: t.o.h || 3, seed: (Math.random() * 1e6) | 0 }, p0: p, t };
  else if (t.kind === 'line') {
    const s = snapEnd(p, t.o.t);
    act = { kind: 'line', it: { ...t.o, pts: [[s.x, s.z]], seed: (Math.random() * 1e6) | 0 }, raw: [[s.x, s.z]] };
  } else if (t.kind === 'land') {
    act = { kind: 'land', m: t.m, ref: ter.h(p.x, p.z), p };
  } else if (t.kind === 'spray') {
    act = { kind: 'spray', t };
    spray(p, true);
  } else {
    let rot = view.a;
    let b = 9;
    for (const q of W.paths)
      for (const s of q.pts) {
        const d = hyp(s.x - p.x, s.z - p.z);
        if (d < b) {
          b = d;
          if (d > 0.3) rot = Math.atan2(s.x - p.x, s.z - p.z);
        }
      }
    const it = W.add({ ...t.o, x: p.x, z: p.z, rot: t.o.k === 'boat' ? Math.random() * 6 : rot });
    W.sync(it);
    snd.clack(3);
    save();
    act = { kind: 'spot', it, p0: p, s: { x: p.x, z: p.z } };
  }
};
const two = () => {
  const [a, b] = [...pts.values()];
  return { mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2, l: hyp(a[0] - b[0], a[1] - b[1]), an: Math.atan2(b[1] - a[1], b[0] - a[0]) };
};
const cancel = () => {
  if (act?.it && act.kind !== 'spot') W.del(act.it);
  if (hist.length) hist.pop();
  btns();
  W.sync();
  act = null;
};
const erase = (e) => {
  aim(e);
  const h = W.pick(rc);
  if (h?.it) {
    W.del(h.it);
    W.sync();
    snd.clack(3, 0.5);
  } else {
    const p = ground(e);
    const f = p && W.items.find((i) => i.t === 'flower' && hyp(i.x - p.x, i.z - p.z) < i.r * 0.6);
    if (f) {
      W.del(f);
      W.sync();
    }
  }
};
function spray(p, first) {
  const k = act.t.k,
    r = size.natur;
  if (k === 'blumen') {
    if (!first && W.items.some((i) => i.t === 'flower' && hyp(i.x - p.x, i.z - p.z) < r * 0.6)) return;
    W.add({ t: 'flower', x: p.x, z: p.z, r: Math.max(1.5, r) });
    W.masks();
    return;
  }
  const gap = k === 'busch' || k === 'fels' ? 1.3 : 2.1;
  for (let i = 0; i < (first ? 1 : 3); i++) {
    const a = Math.random() * TAU,
      q = first ? 0 : Math.sqrt(Math.random()) * r,
      x = p.x + Math.cos(a) * q,
      z = p.z + Math.sin(a) * q;
    if (
      hyp(x, z) > PLAY ||
      W.items.some((o) => (o.t === 'tree' && hyp(o.x - x, o.z - z) < gap) || (FOOT[o.t] && inside(o, x, z, 0.8))) ||
      W.pathNear(x, z, 0.4) ||
      ter.h(x, z) < WL
    )
      continue;
    W.add({ t: 'tree', k, x, z, s: 0.75 + Math.random() * 0.5 });
    W.nat.sync(W, W.now);
    snd.clack(1, 1.5);
    if (first) break;
  }
}
const orbit = (dx, dy) => {
    goal.a -= dx * 0.005;
    goal.e = clamp(goal.e + dy * 0.004, 0.09, 1.45);
  },
  pan = (dx, dy) => {
    const k = view.d * 0.0011,
      c = Math.cos(view.a),
      s = Math.sin(view.a);
    goal.x += (-dx * c - dy * s) * k;
    goal.z += (dx * s - dy * c) * k;
    const l = hyp(goal.x, goal.z);
    if (l > 62) {
      goal.x *= 62 / l;
      goal.z *= 62 / l;
    }
  };
let lastSync = 0;
cv.onpointermove = (e) => {
  ptr = e;
  if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (!act) return;
  if (act.cam === 'touch') {
    if (pts.size < 2) return;
    const n = two();
    pan(n.mx - act.mx, n.my - act.my);
    goal.d = clamp((goal.d * act.l) / n.l, 9, 150);
    goal.a += n.an - act.an;
    Object.assign(act, n);
    return;
  }
  if (act.cam) {
    const dx = e.clientX - act.x,
      dy = e.clientY - act.y;
    act.m = (act.m || 0) + Math.abs(dx) + Math.abs(dy);
    act.x = e.clientX;
    act.y = e.clientY;
    if (act.m > 4 || act.click === undefined) act.cam === 'pan' ? pan(dx, dy) : orbit(dx, dy);
    return;
  }
  if (act.kind === 'del') return erase(e);
  const p = ground(e);
  if (!p) return;
  const it = act.it,
    now = performance.now();
  if (act.kind === 'box') {
    const [lx, lz] = local({ x: act.p0.x, z: act.p0.z, rot: it.rot }, p.x, p.z),
      m = MIN[it.t];
    if (!act.on && hyp(lx, lz) < 1.2) return;
    if (!act.on) {
      act.on = true;
      W.add(it);
    }
    it.w = clamp(Math.abs(lx), m, 22);
    it.d = clamp(Math.abs(lz), m, 22);
    const f = new Frame(act.p0.x, 0, act.p0.z, it.rot).p(((lx < 0 ? -1 : 1) * it.w) / 2, 0, ((lz < 0 ? -1 : 1) * it.d) / 2);
    it.x = f[0];
    it.z = f[2];
  } else if (act.kind === 'round') {
    const d = hyp(p.x - act.p0.x, p.z - act.p0.z);
    if (!act.on && d < 0.8) return;
    if (!act.on) {
      act.on = true;
      W.add(it);
    }
    it.r = clamp(d, 1.2, 4.5);
  } else if (act.kind === 'line') {
    const l = act.raw.at(-1);
    if (hyp(p.x - l[0], p.z - l[1]) < 1.1) return;
    act.raw.push([p.x, p.z]);
    if (!act.on) {
      act.on = true;
      W.add(it);
    }
    it.pts = smoothLine(act.raw);
  } else if (act.kind === 'spray') {
    if (now - lastSync < 60) return;
    lastSync = now;
    spray(p);
    return;
  } else if (act.kind === 'land') {
    act.p = p;
    return;
  } else if (act.kind === 'move' || act.kind === 'spot') {
    const T_ = act.kind === 'move' ? sel : it;
    T_.x = act.s.x + p.x - act.p0.x;
    T_.z = act.s.z + p.z - act.p0.z;
    const full = now - lastSync > 140;
    if (full) lastSync = now;
    W.sync(T_, full);
    if (T_.t === 'tree') W.nat.sync(W, W.now);
    return;
  }
  const full = now - lastSync > 150;
  if (full) lastSync = now;
  W.sync(it, full);
};
// Hand glätten und ausdünnen
const smoothLine = (r) => {
  if (r.length < 3) return r.map((p) => [...p]);
  let q = r.map((p, i) => (i && i < r.length - 1 ? [(r[i - 1][0] + p[0] * 2 + r[i + 1][0]) / 4, (r[i - 1][1] + p[1] * 2 + r[i + 1][1]) / 4] : p));
  const o = [q[0]];
  const rec = (a, b) => {
    let m = 0.32,
      k = 0;
    const l = hyp(q[b][0] - q[a][0], q[b][1] - q[a][1]) || 1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((q[b][0] - q[a][0]) * (q[a][1] - q[i][1]) - (q[a][0] - q[i][0]) * (q[b][1] - q[a][1])) / l;
      if (d > m) {
        m = d;
        k = i;
      }
    }
    if (k) {
      rec(a, k);
      rec(k, b);
    } else o.push(q[b]);
  };
  rec(0, q.length - 1);
  return o;
};
cv.onpointerup = cv.onpointercancel = (e) => {
  pts.delete(e.pointerId);
  const a = act;
  act = null;
  if (!a) return;
  if (a.cam) {
    if (a.click !== undefined && a.m <= 4) select(a.click);
    return;
  }
  const it = a.it;
  if (a.kind === 'box' && !a.on) {
    W.add(it);
    const w = a.t.w * (0.85 + Math.random() * 0.4),
      d = a.t.d * (0.88 + Math.random() * 0.3);
    Object.assign(it, { w, d });
  }
  if (a.kind === 'round' && !a.on) W.add(it);
  if (a.kind === 'line') {
    if (!a.on) {
      hist.pop();
      btns();
      hint('Halte die Maustaste gedrückt und zieh eine Linie.');
      return;
    }
    const l = a.raw.at(-1),
      f = a.raw[0],
      n = snapEnd({ x: l[0], z: l[1] }, it.t);
    if (a.raw.length > 5 && hyp(l[0] - f[0], l[1] - f[1]) < 2.6) a.raw[a.raw.length - 1] = [...f];
    else a.raw[a.raw.length - 1] = [n.x, n.z];
    it.pts = smoothLine(a.raw);
  }
  if (a.kind === 'land') {
    W.tv++;
  }
  if (a.kind === 'move') snd.clack(3);
  W.sync(it);
  if (['box', 'round', 'line'].includes(a.kind)) {
    snd.clack(7);
    select(it);
  }
  save();
};
cv.oncontextmenu = (e) => e.preventDefault();
cv.onpointerleave = () => (ptr = null);
cv.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (act?.on && act.it.h && FOOT[act.it.t]) {
      act.it.h = clamp(act.it.h - Math.sign(e.deltaY), 1, 6);
      W.sync(act.it, false);
      snd.clack(2);
      return;
    }
    const p = ground(e),
      k = Math.exp(clamp(e.deltaY, -240, 240) * 0.0011),
      d = clamp(goal.d * k, 9, 150);
    if (p && d < goal.d) {
      const f = 1 - d / goal.d;
      goal.x = lerp(goal.x, p.x, f);
      goal.z = lerp(goal.z, p.z, f);
    }
    goal.d = d;
  },
  { passive: false },
);
addEventListener('keydown', (e) => {
  if (dlg.open) return;
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    if (k === 'z') {
      e.preventDefault();
      e.shiftKey ? redo() : undo();
    }
    if (k === 'y') {
      e.preventDefault();
      redo();
    }
    return;
  }
  if (e.target.tagName === 'INPUT' && k.startsWith('arrow')) return;
  keys.add(k);
  if (/^[0-9]$/.test(k)) setTool(TOOLS[k === '0' ? 9 : k - 1]);
  if (k === 'x') setTool(TOOLS[10]);
  if (k === 'escape') {
    act?.kind && act.it ? cancel() : sel ? select(null) : setTool(TOOLS[0]);
  }
  if ((k === 'delete' || k === 'backspace') && sel) remove(sel);
  if (k === 'r') reroll();
  if (k === 'h') help();
  if (k === 'm') sound();
  if (k === 'f') photo();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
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
    sky.l.shadow.map?.dispose();
    sky.l.shadow.map = null;
  }
  curQ = q;
}
addEventListener('resize', resize);
resize();
W.on = (ev) => {
  if (ev === 'settled') {
    life.settle();
    lodNew = true;
  }
};
// Ebene 1 nur für die Schattenkarte sichtbar machen
{
  const f = R.shadowMap.render;
  R.shadowMap.render = (l, s, c) => {
    c.layers.enable(1);
    f.call(R.shadowMap, l, s, c);
    c.layers.disable(1);
  };
}
// Spiegelung im Wasser
const rcam = new T.PerspectiveCamera(),
  pl = new T.Plane(),
  clip = new T.Vector4(),
  qv = new T.Vector4();
function mirror() {
  if (!ter.wmesh.visible || !ter.lake) return;
  rcam.copy(cam, false);
  const e = cam.matrixWorld.elements;
  const m = new T.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * WL, 0, 0, 1, 0, 0, 0, 0, 1);
  rcam.matrixAutoUpdate = false;
  rcam.matrixWorldAutoUpdate = false;
  const p = new T.Vector3().setFromMatrixPosition(cam.matrixWorld),
    d = new T.Vector3();
  cam.getWorldDirection(d);
  p.y = 2 * WL - p.y;
  d.y *= -1;
  rcam.position.copy(p);
  rcam.up.set(0, 1, 0);
  rcam.matrixWorld.setPosition(p); // lookAt liest den Ort von hier
  rcam.lookAt(p.clone().add(d));
  rcam.updateMatrix();
  rcam.matrixWorld.copy(rcam.matrix);
  rcam.matrixWorldInverse.copy(rcam.matrixWorld).invert();
  rcam.projectionMatrix.copy(cam.projectionMatrix);
  ter.wu.uRM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(rcam.projectionMatrix).multiply(rcam.matrixWorldInverse);
  pl.set(new T.Vector3(0, 1, 0), -WL + 0.03).applyMatrix4(rcam.matrixWorldInverse);
  clip.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
  const P = rcam.projectionMatrix.elements;
  qv.set((Math.sign(clip.x) + P[8]) / P[0], (Math.sign(clip.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
  clip.multiplyScalar(2 / clip.dot(qv));
  P[2] = clip.x;
  P[6] = clip.y;
  P[10] = clip.z + 1;
  P[14] = clip.w;
  rcam.projectionMatrixInverse.copy(rcam.projectionMatrix).invert();
  const hid = [ter.wmesh, cursor, life.smoke, ...ter.chunks, ...life.parts].filter((o) => o.visible);
  hid.forEach((o) => (o.visible = false));
  R.setRenderTarget(ter.refl);
  R.setClearColor(0, 1);
  R.clear();
  R.render(scene, rcam);
  hid.forEach((o) => (o.visible = true));
}
let lodNew = false,
  lodWait = 0,
  last = 0,
  fr = 0,
  ft = 16,
  time = 0;
const env = { rain: 0, snowfall: 0, wind: 0, night: 0 };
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
    s = Math.sin(view.a),
    kx = (keys.has('d') || keys.has('arrowright')) - (keys.has('a') || keys.has('arrowleft')),
    kz = (keys.has('s') || keys.has('arrowdown')) - (keys.has('w') || keys.has('arrowup'));
  if (kx || kz) {
    goal.x += (kx * c + kz * s) * v;
    goal.z += (-kx * s + kz * c) * v;
    const l = hyp(goal.x, goal.z);
    if (l > 62) {
      goal.x *= 62 / l;
      goal.z *= 62 / l;
    }
  }
  goal.a += ((keys.has('q') ? 1 : 0) - (keys.has('e') ? 1 : 0)) * dt * 1.6;
  const k = 1 - Math.exp(-dt * 9);
  for (const q of ['x', 'z', 'd', 'a', 'e']) view[q] += (goal[q] - view[q]) * k;
  view.y += (Math.max(ter.h(view.x, view.z), WL) + 1.4 - view.y) * (1 - Math.exp(-dt * 4));
  const ce = Math.cos(view.e);
  cam.position.set(view.x + Math.sin(view.a) * ce * view.d, view.y + Math.sin(view.e) * view.d, view.z + Math.cos(view.a) * ce * view.d);
  cam.position.y = Math.max(cam.position.y, ter.h(clamp(cam.position.x, -71, 71), clamp(cam.position.z, -71, 71)) + 1.2);
  cam.lookAt(view.x, view.y, view.z);
  cam.updateMatrixWorld();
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
  Object.assign(env, { rain: wx.rain, snowfall: wx.snow, wind: U.uWind.value - 0.8, night: U.uNight.value, warm: E.season < 2, birds: E.season < 3 });
  sky.set(E.t, wx.grey, U.uSnow.value);
  const sm = sky.follow(view, view.d);
  const w = ter.wu;
  w.uSun.value.copy(sky.dir);
  w.uSunC.value.copy(sky.lc).multiplyScalar(0.35 * (1 - wx.grey));
  w.uSky.value.copy(sky.top).lerp(sky.hor, 0.5);
  w.fogColor.value.copy(scene.fog.color);
  w.fogDensity.value = scene.fog.density;
  if (act?.kind === 'land') {
    ter.brush(act.p.x, act.p.z, size.land, act.m, act.m === 'dig' ? dt * 5 : act.m === 'flat' ? dt * 2.5 : dt * 3.2, act.ref);
    if (ms - lastSync > 180) {
      lastSync = ms;
      W.tv++;
      W.sync();
    }
  }
  const mv = W.tick(time, dt, booting ? 26 : 8);
  life.tick(time, dt, cam, view, env);
  if (fr % 6 === 0) snd.tick(env);
  ter.lod(cam, curQ.g, ter.wmesh.visible ? WL : null, curQ.leaf[0]);
  const br = tool.size && ptr && !act?.cam;
  cursor.visible = !!br && !once;
  if (br) {
    const p = ground(ptr);
    if (p) {
      cursor.position.set(p.x, Math.max(ter.h(p.x, p.z), WL) + 0.3, p.z);
      cursor.scale.setScalar(size[tool.id]);
    }
  }
  if (sm || fr % curQ.n === 0 || once || act) R.shadowMap.needsUpdate = true;
  W.nat.view(cam, curQ.leaf, ter.wmesh.visible && ter.lake ? WL : null);
  if (lodNew || fr % 90 === 0) {
    lodNew = false;
    lod.scan(scene);
  }
  // Fernansichten rechnen, wenn gerade niemand baut
  if (act || W.queue.length || W.late) lodWait = ms + 700;
  if (!once && ms > lodWait) lod.tick(raw < 21 ? 4 : raw < 34 ? 2 : 1);
  const tan = Math.tan((cam.fov * Math.PI) / 360) * 2;
  lod.k = window.__g.k ?? curQ.lod;
  lod.shadow = (sky.l.shadow.camera.right * 2) / curQ.sh;
  R.info.reset();
  lod.px = (tan / ter.refl.height) * 2; // im gekräuselten Wasser reicht grob
  if (fr % curQ.w === 0 || once) mirror();
  lod.px = tan / post.h;
  post.render(scene, cam, { foc: view.d, dof: curQ.dof * (once || view.d < 120 ? 1 : 0.4), night: U.uNight.value, ao: curQ.ao, aoN: curQ.aoN || 14, t: time });
  placeHandles();
  window.__g.calls = R.info.render.calls;
  window.__g.tris = R.info.render.triangles;
  window.__g.ms = ft;
  // Bildqualität: Median über je 4 s; Baustellen, Ziehen und Aussetzer zählen nicht. Selbst gewählte Stufen bleiben.
  if (E.q !== autoQ) autoQ = null;
  if (autoQ && !booting && !once && !act && !W.queue.length && !lod.jobs.length && raw < 250 && window.__g.auto !== false) {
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
        hint('Damit es flüssig läuft, ist die Bildqualität jetzt auf ' + E.q + '. Oben kannst du sie ändern.');
      }
    }
  }
  if (booting) {
    const n = W.queue.length;
    $('#load i').style.width = clamp(1 - n / (boot0 || 1), 0.05) * 100 + '%';
    if (!n) {
      booting = false;
      $('#load').classList.add('off');
      hint('Willkommen in Winkelhag. Rechte Maustaste dreht die Ansicht, H zeigt die Hilfe.', 8000);
    }
  }
}
const newVillage = (seed, first) => {
  if (!first) mark();
  select(null);
  W.items = [];
  ter.reset();
  const v = village(W, seed);
  W.tv++;
  W.sync();
  Object.assign(goal, { x: 0, z: 0, d: 64, e: 0.5, a: v.base * -1 + Math.PI / 2 + 2.6 });
  if (first) Object.assign(view, goal);
  save();
};
let slow = 0,
  autoQ = E.q,
  pace = [],
  paceMs = 0,
  booting = true,
  boot0 = 1;
window.__g = {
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
  get sel() {
    return sel;
  },
  subI,
  ready: () => !booting && !W.queue.length,
};
thumbs();
const old = store.get('dorf');
try {
  if (!old || location.hash === '#neu') throw 0;
  const s = unpack(old);
  W.items = JSON.parse(s.i);
  W.id = Math.max(1, ...W.items.map((i) => i.id + 1));
  ter.H.set(s.h);
  ter.update();
  W.sync();
  Object.assign(goal, store.get('view') || {});
} catch {
  newVillage(7, true);
}
boot0 = W.queue.length;
Object.assign(view, goal);
bar();
setInterval(() => store.set('view', goal), 4000);
requestAnimationFrame(frame);
