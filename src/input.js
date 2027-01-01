// Maus, Finger und Tasten: bauen, auswählen, Ansicht bewegen. Dazu Vorschau, Einrasten und Maßangaben.
import { ell } from './join.js';
import * as T from '../vendor/three.webgpu.js';
import { WL } from './shade.js';
import { PLAY } from './terrain.js';
import { MEHR } from './mass.js';
import { Frame } from './geo.js';
import { clamp, lerp, hyp, TAU, FOOT, KLEIN, inside, local, sample } from './util.js';
import { align, dock, stretch, corner, wallEnd } from './snap.js';
import { greifbar, festigen, schieben } from './harbor-rast.js';
import { makeHandles, shift } from './handles.js';
import { Overlay } from './overlay.js';
import * as R from './row.js';
import { kinds, MASS } from './extra.js';
import { masse } from './sprache.js';
import { flMass } from './fluegel-hand.js';
import { kiMass } from './kirche-hand.js';
import { LAND, landAt } from './land.js';
import { side } from './sea.js';
const m1 = (v) => (Math.round(v * 10) / 10).toLocaleString('de-DE');
const seed = () => (Math.random() * 1e6) | 0;
// Mauszeiger des Radierers, die Spitze ist seine untere Ecke
const RADIERER = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" stroke="#2b1c0c" stroke-width="1.6" stroke-linejoin="round"><path fill="#fff3dc" d="M3 21L17.500 6.500q2-2 4 0l5 5q2 2 0 4L13 29H8L3 24q-1.500-1.500 0-3z"/><path fill="#c4513a" d="M11.500 12.500l6-6q2-2 4 0l5 5q2 2 0 4l-6 6z"/></svg>')}") 6 27, crosshair`;
export function input(c) {
  const { cv, cam, W, ter, view, goal, snd, MIN, size, hint } = c,
    $ = (s) => document.querySelector(s),
    rc = new T.Raycaster(),
    nd = new T.Vector2(),
    pts = new Map(),
    ov = new Overlay($('#ov'), cam, ter),
    dimEl = $('#dim'),
    S = { act: null, hd: null, ptr: null, keys: new Set(), snap: true, alt: false, docks: [] };
  let lastSync = 0,
    next = null,
    ghost = null,
    hover = null,
    hoverT = 0,
    hoverP = null,
    lp = 0,
    nudgeT = 0,
    nudging = false,
    rest = null; // hier wurde gerade gebaut: Vorschau erst zeigen, wenn die Maus weiterzieht
  S.snapping = () => S.snap !== S.alt;
  const aim = (e) => {
    nd.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    rc.setFromCamera(nd, cam);
  };
  const ground = (S.ground = (e) => {
    aim(e);
    const o = rc.ray.origin,
      d = rc.ray.direction;
    let a = 0;
    for (let t = 1; t < 420 + MEHR * 3; t += Math.max(0.35, t * 0.012)) {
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
  });
  const flowerAt = (e) => {
    const p = ground(e);
    return p && W.items.find((i) => i.t === 'flower' && hyp(i.x - p.x, i.z - p.z) < i.r * 0.6);
  };
  const pick = (e, soft) => {
    aim(e);
    return W.pick(rc)?.it || (soft ? flowerAt(e) : null) || null;
  };
  // Fluss, See oder Hügel unter der Maus
  const pickLand = (e, hills) => {
    const p = ground(e);
    return p && landAt(W.items, p, ter.h(p.x, p.z), hills);
  };
  // ---------- Maße ----------
  S.dim = (s, e) => {
    dimEl.hidden = !s;
    if (!s) return;
    dimEl.textContent = masse(s);
    if (!e) return;
    const up = e.pointerType === 'touch' ? 84 : 44;
    dimEl.style.left = clamp(e.clientX, 80, innerWidth - 80) + 'px';
    dimEl.style.top = Math.max(8, e.clientY - up) + 'px';
  };
  const floors = (it) => (it.t === 'house' || it.t === 'keep' || it.t === 'tower' || it.t === 'mill' || it.t === 'church' ? (it.h === 1 ? '1 Stockwerk' : it.h + ' Stockwerke') : '');
  S.measure = (it, what) => {
    if (c.group.length > 1) return '';
    if (MASS[it.t]) return MASS[it.t](it, what) || '';
    if (what?.startsWith('fluegel')) return flMass(it, what);
    if (what?.startsWith('kirch')) return kiMass(it, what);
    if (what === 'rot') return Math.round((((it.rot * 180) / Math.PI) % 360) + 360) % 360 + ' Grad';
    if (it.t === 'hill') return m1(Math.abs(it.h)) + (it.h < 0 ? ' m tief' : ' m hoch') + ', ' + m1(it.r * 2) + ' m breit';
    if (it.t === 'path' && what === 'arch') return 'Brücke ' + m1(Math.max(...W.paths.find((p) => p.id === it.id).pts.map((q) => q.y)) - WL) + ' m über dem Wasser';
    if (it.t === 'sea') return it.st > 0.7 ? 'Steilküste' : it.st > 0.25 ? 'Felsküste' : 'Sandstrand';
    if (it.t === 'river' && what === 'w') return m1(it.w) + ' m breit';
    if (what === 'th') return 'Turm ' + m1((W.M.get(it.id)?.out.top || 0) - ter.h(it.x, it.z)) + ' m hoch';
    if (what === 'fen') return 'Fenster ' + Math.round((it.fw ?? 1) * 100) + ' % breit, ' + Math.round((it.fh ?? 0.92) * 100) + ' % hoch';
    if (it.pts) return what === 'h' ? m1(it.h) + ' m hoch' : m1(sample(it.pts, 0.5).at(-1)?.s || 0) + ' m lang';
    if (what === 'h') return floors(it);
    const f = floors(it);
    if (it.w) return `${m1(it.w)} × ${m1(it.d)} m${f ? ' · ' + f : ''}`;
    if (it.r) return `${m1(it.r * 2)} m breit${f ? ' · ' + f : ''}`;
    return '';
  };
  // ---------- Auswahl bewegen ----------
  S.grab = () => c.group.map((it) => structuredClone(it));
  S.move = (st, dx, dz) => {
    for (const s of st) {
      const q = s.pts || [[s.x, s.z]];
      if (q.some((p) => hyp(p[0] + dx, p[1] + dz) > PLAY + (s.pts ? 6 : 0) && hyp(p[0] + dx, p[1] + dz) > hyp(p[0], p[1]))) return;
    }
    S.docks = [];
    const l = c.group;
    if (l.length === 1 && FOOT[l[0].t] && S.snapping()) {
      const it = l[0],
        t = { ...st[0], x: st[0].x + dx, z: st[0].z + dz };
      S.docks = dock(W, t, (q) => q === it);
      Object.assign(it, { x: t.x, z: t.z, rot: t.rot });
      return;
    }
    if (l.length === 1 && greifbar(l[0]) && S.snapping()) {
      festigen(st[0]);
      return schieben(W, l[0], st[0], dx, dz);
    }
    l.forEach((it, i) => shift(it, st[i], dx, dz));
  };
  // ---------- Vorschau ----------
  // Maße und Aussehen des nächsten Baus stehen vorher fest, damit die Vorschau stimmt
  const nextFor = (t) => {
    if (next?.t !== t)
      next = {
        t,
        seed: seed(),
        w: t.w * (0.85 + Math.random() * 0.4),
        d: t.d * (0.88 + Math.random() * 0.3),
        h: t.o?.h || (t.kind === 'round' ? 3 : 1 + ((Math.random() * 3) | 0)),
        rot: Math.random() * 6,
      };
    return next;
  };
  const lookPath = (p) => {
    let rot = view.a,
      b = 9;
    for (const q of W.paths)
      for (const s of q.pts) {
        const d = hyp(s.x - p.x, s.z - p.z);
        if (d < b) {
          b = d;
          if (d > 0.3) rot = Math.atan2(s.x - p.x, s.z - p.z);
        }
      }
    return rot;
  };
  // so entsteht ein Bau bei einem einfachen Klick auf p
  const placed = (p, t) => {
    const n = nextFor(t),
      it = { ...t.o, x: p.x, z: p.z, seed: n.seed };
    if (t.kind === 'box') {
      Object.assign(it, { rot: S.snapping() ? align(W, p, view) : view.a, w: n.w, d: n.d, h: n.h });
      S.docks = S.snapping() ? dock(W, it) : [];
    } else if (t.kind === 'round') {
      Object.assign(it, { r: t.r, h: n.h });
      if (S.snapping()) dock(W, it);
    } else if (t.kind === 'spot') it.rot = t.o.k === 'boat' ? n.rot : lookPath(p);
    return it;
  };
  const snapEnd = (p, t, self = S.act?.it) => {
    if (!S.snapping()) return p;
    let b = null;
    const far = t === 'river' ? 4 : 1.5;
    for (const q of W.items)
      if (q.t === t && q.pts && q !== self)
        for (const s of t === 'river' ? sample(q.pts, 0.8) : t === 'path' ? W.paths.find((k) => k.id === q.id)?.pts || [] : [q.pts[0], q.pts.at(-1)].map((a) => ({ x: a[0], z: a[1] }))) {
          const d = hyp(s.x - p.x, s.z - p.z);
          if (d < far && (!b || d < b.d)) b = { d, x: s.x, z: s.z };
        }
    // Wege führen bis vor einen Durchgang im Haus, drinnen liegt eigenes Pflaster
    if (t === 'path')
      for (const n of W.M.values())
        for (const l of n.out?.loch || [])
          if (l.durch)
            for (const w of [0.55, -l.D - 0.55]) {
              const x = l.x + l.n[0] * w,
                z = l.z + l.n[2] * w,
                d = hyp(x - p.x, z - p.z);
              if (d < 1.8 && (!b || d < b.d)) b = { d, x, z };
            }
    return b || (t === 'wall' && wallEnd(W, p)) || p;
  };
  // ---------- Häuserzeile ----------
  const turnUp = (x, z) => x * Math.sin(view.a) + z * Math.cos(view.a) >= 0; // schaut zur Kamera
  function rowStart(p, t) {
    const a = { kind: 'row', t, p0: p, k: 0, h: t.o.h || 2, plot: R.plots(seed(), t.o), my: new Map(), ids: new Set(), raw: [[p.x, p.z]], flip: 1 };
    if (t.road) {
      const s = snapEnd(p, 'path');
      a.raw = [[s.x, s.z]];
      a.road = { ...t.road, pts: a.raw.map((q) => [...q]), seed: seed() };
      return a;
    }
    if (!S.snapping()) return a;
    const c = R.frontCorner(W, p);
    if (c) {
      a.raw = [[c.x, c.z]];
      a.at = c;
    }
    a.st = R.street(W, c || p);
    return a;
  }
  // Bauflucht von der Startstelle bis zur Maus
  const rowLines = (a, p) => {
    if (a.road) {
      const l = R.curve(a.raw);
      return [1, -1].map((k) => ({ line: R.beside(l, a.road.w / 2 + R.STREET, k), k: -k }));
    }
    if (a.st) {
      const { q, k } = a.st,
        l = R.beside(q.pts, q.w / 2 + R.STREET, k * a.flip),
        i = R.nearest(l, a.raw[0].length ? { x: a.raw[0][0], z: a.raw[0][1] } : a.p0),
        j = R.nearest(l, p),
        s = i <= j ? l.slice(i, j + 1) : l.slice(j, i + 1).reverse();
      return s.length > 1 ? [{ line: s, k: (i <= j ? -k : k) * a.flip, own: q.id }] : [];
    }
    const l = R.curve(a.raw);
    if (l.length < 2) return [];
    // Vorderseiten zur Kamera, beim Weiterbauen wie das Haus daneben
    if (!a.k) {
      const m = l[Math.min(l.length - 1, 16)],
        x = -(m.z - l[0].z),
        z = m.x - l[0].x;
      a.k = (a.at ? x * Math.sin(a.at.rot) + z * Math.cos(a.at.rot) >= 0 : turnUp(x, z)) ? 1 : -1;
    }
    return [{ line: l, k: a.k * a.flip }];
  };
  function rowDrag(e, p) {
    const a = S.act;
    // von der Straße weg gezogen: freie Zeile
    if (a.st && !a.on) {
      const s = a.st.q.pts[a.st.i],
        dx = p.x - a.raw[0][0],
        dz = p.z - a.raw[0][1],
        l = hyp(dx, dz);
      if (l < 2.5) return;
      if (Math.abs(dx * s.tx + dz * s.tz) / l < 0.55) a.st = null;
    }
    if (!a.st) {
      if (e.shiftKey) {
        if (!straight(a, p)) return;
      } else {
        if (a.sq) {
          a.sq = null;
          a.raw.at(-1)[2] = 1;
        }
        // zurückgezogen: die Zeile wird wieder kürzer
        const n = a.raw.length;
        if (n > 4) {
          let m = n - 1,
            b = hyp(p.x - a.raw[m][0], p.z - a.raw[m][1]);
          for (let i = 0; i < n - 1; i++) {
            const d = hyp(p.x - a.raw[i][0], p.z - a.raw[i][1]);
            if (d < b - 0.01 && d < 3.2) {
              b = d;
              m = i;
            }
          }
          if (m < n - 2) a.raw.length = Math.max(1, m + 1);
        }
        const l = a.raw.at(-1);
        if (hyp(p.x - l[0], p.z - l[1]) >= 1.1) a.raw.push([p.x, p.z]);
        else if (n === a.raw.length) return;
      }
    }
    a.p = p;
    rowBuild(e);
  }
  function rowBuild(e) {
    const a = S.act,
      p = a.p;
    if (!p) return;
    let fresh = false;
    if (a.road) {
      if (a.raw.length < 2) return;
      a.road.pts = a.raw.map((q) => [...q]);
      if (!a.on) {
        W.add(a.road);
        a.ids.add(a.road.id);
      }
    }
    const want = new Map(),
      done = [];
    rowLines(a, p).forEach(({ line, k, own }, s) => {
      const l = R.lots(W, line, k, { plot: s ? (i) => a.plot(i + 50) : a.plot, o: a.t.o, h: a.h, mine: a.ids, own, done });
      done.push(...l);
      l.forEach((it, i) => want.set(s * 100 + i, it));
    });
    let last = null;
    for (const [k, it] of a.my)
      if (!want.has(k)) {
        W.del(it);
        W.draft.delete(it.id);
        a.ids.delete(it.id);
        a.my.delete(k);
        fresh = true;
      }
    for (const [k, n] of want) {
      let it = a.my.get(k);
      if (!it) {
        it = W.add(n);
        a.my.set(k, it);
        a.ids.add(it.id);
        W.draft.add(it.id);
        fresh = true;
        snd.clack(3, 0.9 + (a.my.size % 5) * 0.08);
      } else Object.assign(it, n);
      last = it;
    }
    if (!a.on && (a.my.size || a.road)) a.on = true;
    const now = performance.now(),
      full = fresh || now - lastSync > 150;
    if (full) lastSync = now;
    W.sync(a.road || last, full);
    const n = a.my.size;
    S.dim(n ? (n === 1 ? '1 Haus' : n + ' Häuser') : '', e);
  }
  // ---------- Flüsse, Seen, Hügel, Brücken ----------
  const LANDS = ['sea', 'river', 'lake', 'hill', 'bridge'];
  function landDrag(e, p) {
    const a = S.act,
      it = a.it;
    if (a.kind === 'river' || a.kind === 'sea') {
      const n = a.raw.length;
      // zurückgezogen: der Fluss wird wieder kürzer
      for (let i = 0; i < n - 3; i++)
        if (hyp(p.x - a.raw[i][0], p.z - a.raw[i][1]) < 1.6) {
          a.raw.length = i + 1;
          break;
        }
      const l = a.raw.at(-1);
      if (hyp(p.x - l[0], p.z - l[1]) >= 1.2) a.raw.push([p.x, p.z]);
      else if (a.raw.length === n) return;
      if (a.raw.length < 3) return;
      it.pts = smoothLine(a.raw);
      if (a.kind === 'sea') {
        if (hyp(p.x - a.raw[0][0], p.z - a.raw[0][1]) < 6) return;
        if (!a.flip) it.s = side(it.pts, a.own);
      }
    } else if (a.kind === 'bridge') {
      const s = snapEnd(p, 'path');
      if (hyp(s.x - a.raw[0][0], s.z - a.raw[0][1]) < 3.4) return;
      it.pts = [a.raw[0], [s.x, s.z]];
    } else if (a.kind === 'lake') it.r = clamp(hyp(p.x - a.p0.x, p.z - a.p0.z), 2.5, 24);
    else {
      const dy = a.y - e.clientY,
        dx = Math.abs(e.clientX - a.x);
      if (!a.on && Math.abs(dy) < 6) return;
      it.h = clamp((dy * view.d) / 1500, -5, 12);
      it.r = clamp(a.r + Math.max(0, dx - 25) * view.d * 0.0008, 3, 30);
    }
    if (!a.on) {
      a.on = true;
      W.add(it);
    }
    landShow(e);
  }
  function landShow(e) {
    const a = S.act,
      now = performance.now(),
      full = now - lastSync > 150;
    if (full) lastSync = now;
    if (a.kind === 'bridge') W.sync(a.it, full);
    else ter.mold(W.items); // Häuser und Wege ziehen nach, während das Gelände gleitet
    S.dim(S.measure(a.it, a.kind === 'river' || a.kind === 'sea' || a.kind === 'bridge' ? '' : 'h') || m1(a.it.r * 2) + ' m breit', e);
  }
  const landWheel = (e) => {
    const a = S.act,
      d = -Math.sign(e.deltaY);
    if (a.kind === 'sea') {
      a.it.st = Math.round(clamp((a.it.st || 0) + d * 0.2) * 10) / 10;
      if (a.on) landShow(e);
      return S.dim(S.measure(a.it), e);
    }
    if (a.kind === 'river') a.it.w = clamp(a.it.w + d * 0.7, 1.8, 16);
    else if (a.kind === 'bridge') a.it.arch = Math.round(clamp((a.it.arch ?? 1) + d * 0.2, 0, 5) * 10) / 10;
    else if (a.kind === 'hill') a.it.r = a.r = clamp(a.r + d, 3, 30);
    else return;
    if (a.on) landShow(e);
    if (a.kind === 'river') S.dim(m1(a.it.w) + ' m breit', e);
  };
  function landEnd(a) {
    const it = a.it;
    if (!a.on) {
      if (a.kind === 'river' || a.kind === 'bridge' || a.kind === 'sea') {
        c.revert();
        hint(a.kind === 'sea' ? 'Halte die Maustaste gedrückt und zieh die Küste entlang. Das Meer füllt sich von selbst.' : a.kind === 'river' ? 'Halte die Maustaste gedrückt und zieh den Lauf des Flusses.' : 'Zieh die Brücke von einem Ufer zum anderen.');
        return;
      }
      // einfacher Klick
      if (a.kind === 'hill') it.h = 3;
      else it.r = 5;
      W.add(it);
    } else if (a.kind === 'river') {
      const l = it.pts.at(-1),
        n = snapEnd({ x: l[0], z: l[1] }, 'river', it);
      a.raw[a.raw.length - 1] = [n.x, n.z];
      it.pts = smoothLine(a.raw);
    }
    W.sync(a.kind === 'bridge' ? it : null);
    if (it.ba) W.site([it.id]);
    snd.clack(5);
    c.save();
    c.select(it);
  }
  function rowEnd(a) {
    if (!a.my.size) {
      c.revert();
      hint('Halte die Maustaste gedrückt und zieh eine Linie. Daraus wird eine Häuserzeile.');
      return;
    }
    if (a.road) a.road.pts = smoothLine(a.raw);
    W.sync();
    // Baustellen wandern die Straße entlang, bei zwei Seiten abwechselnd
    const l = [...a.my].sort((p, q) => (p[0] % 100) - (q[0] % 100) || p[0] - q[0]).map((q) => q[1].id);
    W.site(l, clamp(7 / l.length, 0.35, 0.9));
    snd.clack(7);
    c.save();
    if (!rowTold) hint('Zieh an der Ecke des letzten Hauses weiter, dann wächst die Zeile. Ein Rechtsklick legt das Werkzeug weg.', 7000);
    rowTold = true;
  }
  let rowTold = false;
  const top = (it) => (it.t === 'field' || it.t === 'deco' || KLEIN[it.t] === 1 ? 0 : it.t === 'barn' ? 3.4 : it.h * 2.6);
  const X = kinds(S, c, { snapEnd, seed, pick: (e) => pick(e), pickLand, ground, m1, smoothLine: (r) => smoothLine(r) });
  S.stale = () => (next = ghost = hover = rest = null);
  const isMouse = () => S.ptr && S.ptr.pointerType !== 'touch';
  // Höchstens alle 70 ms neu, wenn sich etwas bewegt hat
  let ah = { k: '', l: [], t: 0, ms: 0 };
  const ahnung = (it) => {
    const k = [it.t, it.x, it.z, it.w, it.d, it.r, it.h, it.rot].map((v) => (typeof v === 'number' ? v.toFixed(2) : v)).join(),
      n = performance.now();
    if (k !== ah.k && n - ah.t > Math.max(70, ah.ms * 12)) ah = { k, l: [...W.verbund.ahnung(it), ...W.btw.ahnung(it)], t: n, ms: performance.now() - n };
    return ah.l;
  };
  // je Bild: Umrisse zeichnen
  S.draw = () => {
    ov.begin();
    if (c.detail.on) {
      const z = c.detail.male(ov);
      ov.end();
      const m = S.act?.cam ? S.act.m > 4 && 'move' : S.act?.on && 'grabbing';
      cv.style.cursor = m || z;
      return;
    }
    const a = S.act,
      t = c.cur();
    ghost = null;
    let gleich = null; // Bau, den ein Werkzeug eines Bereichs hier hinstellen würde
    if (rest && S.ptr && hyp(S.ptr.clientX - rest[0], S.ptr.clientY - rest[1]) > 24) rest = null;
    if (!a && !S.hd && !rest && isMouse() && !c.photo.on) {
      if (t && X[t.kind]) {
        const p = ground(S.ptr);
        if (p && !p.out) gleich = X[t.kind].hover?.(p, t, ov, S.ptr);
      } else if (t && ['box', 'round', 'spot', 'line', 'row', 'sea', 'river', 'lake', 'hill', 'bridge'].includes(t.kind)) {
        const p = ground(S.ptr);
        if (p && !p.out) {
          if (t.kind === 'row') {
            const s = t.road ? snapEnd(p, 'path') : (S.snapping() && R.frontCorner(W, p)) || p;
            ov.ring(s === p ? 'ghost' : 'dock', s.x, s.z, t.road ? t.road.w / 2 : 0.6);
            const q = !t.road && S.snapping() && R.street(W, s);
            if (q) {
              const l = R.beside(q.q.pts, q.q.w / 2 + R.STREET, q.k),
                i = R.nearest(l, s);
              ov.line('dock', l.slice(Math.max(0, i - 14), i + 15).map((v) => [v.x, v.z]));
            }
          } else if (t.kind === 'river' || t.kind === 'bridge') {
            const s = snapEnd(p, t.o.t);
            ov.ring(s === p ? 'ghost' : 'dock', s.x, s.z, t.o.w / 2);
          } else if (t.kind === 'sea') ov.ring('ghost', p.x, p.z, 1.5);
          else if (t.kind === 'lake' || t.kind === 'hill') ov.ring('ghost', p.x, p.z, t.kind === 'hill' ? size.land * 1.5 : 4);
          else if (t.kind === 'line') {
            const s = snapEnd(p, t.o.t);
            ov.ring(s === p ? 'ghost' : 'dock', s.x, s.z, Math.max(0.5, (t.o.w || 0.8) / 2));
          } else {
            ghost = placed(p, t);
            ov.ghost(ghost, top(ghost));
          }
        } else S.docks = [];
      } else if (c.tool.id === 'sel') {
        const n = performance.now();
        if (S.ptr !== hoverP && n - hoverT > 90) {
          hoverT = n;
          hoverP = S.ptr;
          hover = pick(S.ptr) || pickLand(S.ptr, false);
        }
        if (hover && W.get(hover.id) && !c.group.includes(hover)) ov.shape('over', hover);
      }
    }
    if (a?.it && a.on) ov.shape('ghost', a.it, 0);
    // Was sich gleich mit den Nachbarn verbindet, glänzt schon als feine Linie. Steht der Bau selbst schon, zeigt es sich von allein
    const neu = ghost || (gleich?.t && gleich) || (a?.it && a.on && W.draft.has(a.it.id) && a.it);
    if (neu) for (const l of ahnung(neu)) ov.line('band', l);
    if (a?.kind === 'row') for (const it of a.my.values()) ov.shape('ghost', it, 0);
    if (!c.photo.on) for (const it of c.group) ov.shape('sel', it);
    if (a?.kind || S.hd || ghost) for (const l of S.docks) ov.line('dock', l);
    c.rad.male(ov);
    ov.end();
    H.place();
    cv.style.cursor = S.randl ? ['nw', 'n', 'ne', 'w', '', 'e', 'sw', 's', 'se'][(S.randl[1] + 1) * 3 + S.randl[0] + 1] + '-resize' : a?.cam ? (a.cam === 'orb' ? 'move' : 'grabbing') : c.tool.id === 'sel' || c.photo.on ? (hover && isMouse() ? 'pointer' : 'default') : c.tool.id === 'weg-damit' ? RADIERER : 'crosshair';
  };
  // Pinselkreis: Punkt auf dem Boden oder null
  S.brush = () => (c.tool.size && ['land', 'spray'].includes(c.cur()?.kind) && S.ptr && !S.act?.cam && !c.photo.on ? ground(S.ptr) : null);
  // ---------- Zeiger ----------
  const two = () => {
    const [a, b] = [...pts.values()];
    return { mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2, l: Math.max(20, hyp(a[0] - b[0], a[1] - b[1])), an: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  };
  // laufende Handlung abbrechen, als wäre nichts gewesen
  S.cancel = () => {
    clearTimeout(lp);
    if (S.hd) return S.hd.cancel();
    const a = S.act;
    S.act = null;
    S.docks = [];
    S.dim(null);
    if (c.detail.on) return c.detail.ab();
    W.draft.clear();
    if (a?.kind === 'del') c.rad.abbruch();
    if (a?.kind && a.kind !== 'arm') c.revert();
  };
  addEventListener(
    'pointerdown',
    (e) => document.body.classList.toggle('touch', e.pointerType === 'touch' || (e.pointerType !== 'mouse' && matchMedia('(pointer:coarse)').matches)),
    true,
  );
  document.body.classList.toggle('touch', matchMedia('(pointer:coarse)').matches);
  // Doppelklick auf ein Gebäude: verschönern. Eigene Uhr, weil der zweite Klick auf einem Griff landen kann
  let tippT = 0,
    tippE = null;
  S.tipp = (e, it) => {
    W.klick = W.teil; // W.teil wandert beim Zeigen weiter, die Griffe bleiben beim angeklickten Stück
    const t = e.timeStamp,
      zwei = tippE && it && tippE.it === it && t - tippT < 450 && hyp(e.clientX - tippE.x, e.clientY - tippE.y) < 12;
    tippT = t;
    tippE = zwei ? null : { it, x: e.clientX, y: e.clientY };
    if (!zwei || !c.detail.geht(it)) return false;
    const h = W.pick((aim(e), rc)),
      p = h && rc.ray.at(h.d, new T.Vector3());
    c.detail.open(it, p && { x: p.x, z: p.z });
    return true;
  };
  cv.onpointerdown = (e) => {
    if (S.hd) return;
    document.activeElement?.blur?.();
    endNudge();
    cv.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    const touch = e.pointerType === 'touch';
    S.ptr = e;
    if (pts.size === 2) {
      S.cancel();
      S.ptr = null;
      S.act = { cam: 'touch', ...two() };
      return;
    }
    if (pts.size > 2) return;
    if (e.button === 2 || e.button === 1) {
      if (S.act) return;
      // Mausrad gedrückt dreht, rechts schiebt
      S.act = { cam: e.button === 1 ? 'orb' : 'pan', x: e.clientX, y: e.clientY, m: 0, right: e.button === 2 };
      return;
    }
    if (e.button) return;
    if (c.detail.on) return void (S.act = c.detail.druck(e, touch));
    if (c.photo.on) {
      S.act = { cam: e.shiftKey ? 'pan' : 'orb', x: e.clientX, y: e.clientY, m: 0, click: 'foto' };
      return;
    }
    if (c.tool.id === 'sel') {
      const it = pick(e);
      if (it && c.group.includes(it) && !e.shiftKey && (!it.pts || c.group.length > 1)) {
        const p = ground(e);
        if (p) {
          c.mark();
          S.act = { kind: 'move', p0: p, x: e.clientX, y: e.clientY, dead: touch ? 9 : 4 };
          return;
        }
      }
      // Bauwerk direkt anfassen und schieben, ohne es vorher zu wählen
      if (it && !it.pts && !touch && !e.shiftKey) {
        const p = ground(e);
        if (p) {
          S.act = { kind: 'move', p0: p, x: e.clientX, y: e.clientY, dead: 7, take: it };
          return;
        }
      }
      S.act = { cam: touch ? 'orb' : 'pan', x: e.clientX, y: e.clientY, click: it, m: 0, dead: touch ? 12 : 4, add: e.shiftKey };
      // Wasser und Hügel wählt nur ein Klick, Ziehen bewegt weiter die Ansicht
      if (!it) S.act.click = pickLand(e, !c.sel);
      if (touch && it) hold(e, it);
      return;
    }
    if (!touch) return begin(e);
    // Finger: erst abwarten, ob ein zweiter dazukommt oder lange gedrückt wird
    S.act = { kind: 'arm', e };
    if (c.cur()?.kind === 'land') lp = setTimeout(() => S.act?.kind === 'arm' && begin(e), 150);
    else hold(e);
  };
  const hold = (e, it) => {
    clearTimeout(lp);
    lp = setTimeout(() => {
      const a = S.act;
      if (!(a?.kind === 'arm' || (a?.cam === 'orb' && a.m <= a.dead))) return;
      it ??= pick(e, true);
      if (!it) return;
      S.act = null;
      S.ptr = null;
      navigator.vibrate?.(15);
      c.select(it, c.tool.id === 'sel' && c.group.length > 0);
    }, 480);
  };
  function begin(e) {
    clearTimeout(lp);
    S.act = null;
    const p = ground(e),
      t = c.cur();
    if (!p || p.out) return;
    if (c.tool.id === 'weg-damit') {
      c.mark();
      c.rad.druck(e, (S.act = { kind: 'del' }));
      return;
    }
    c.select(null);
    c.mark();
    if (X[t.kind]) S.act = { ...X[t.kind].start(p, t, e), kind: t.kind, t };
    else if (t.kind === 'row') S.act = rowStart(p, t);
    else if (t.kind === 'box') {
      const n = nextFor(t),
        rot = S.snapping() ? align(W, p, view) : view.a,
        it = { ...t.o, rot, x: p.x, z: p.z, w: MIN[t.o.t] || 2.6, d: MIN[t.o.t] || 2.6, h: n.h, seed: n.seed };
      S.act = { kind: 'box', it, p0: p, c0: S.snapping() ? corner(W, p, rot) : p, t };
      if (t.ell) S.act.wing = { ...it, seed: seed() };
    } else if (t.kind === 'round') S.act = { kind: 'round', it: placed(p, t), p0: p, t };
    else if (t.kind === 'line') {
      const s = snapEnd(p, t.o.t);
      S.act = { kind: 'line', it: { ...t.o, pts: [[s.x, s.z]], seed: seed() }, raw: [[s.x, s.z]] };
    } else if (t.kind === 'sea') {
      S.act = { kind: 'sea', it: { ...t.o, st: 0, s: 1, pts: [[p.x, p.z]], seed: seed() }, raw: [[p.x, p.z]], own: W.items.filter((i) => FOOT[i.t]).map((i) => [i.x, i.z]) };
    } else if (t.kind === 'river' || t.kind === 'bridge') {
      const s = snapEnd(p, t.o.t);
      S.act = { kind: t.kind, it: { ...t.o, pts: [[s.x, s.z]], seed: seed() }, raw: [[s.x, s.z]], w: t.o.w };
    } else if (t.kind === 'lake' || t.kind === 'hill')
      S.act = { kind: t.kind, it: { ...t.o, x: p.x, z: p.z, r: t.kind === 'hill' ? size.land * 1.5 : 4, h: 0, seed: seed() }, p0: p, x: e.clientX, y: e.clientY, r: size.land * 1.5 };
    else if (t.kind === 'land') S.act = { kind: 'land', m: t.m, ref: ter.h(p.x, p.z), p };
    else if (t.kind === 'spray') {
      S.act = { kind: 'spray', t };
      spray(p, true);
    } else {
      const it = W.add(placed(p, t));
      next = null;
      W.sync(it);
      snd.clack(3);
      S.act = { kind: 'spot', it, p0: p, s: { x: p.x, z: p.z } };
    }
  }
  function spray(p, first) {
    const k = S.act.t.k,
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
        W.items.some((o) => (o.t === 'tree' && hyp(o.x - x, o.z - z) < gap) || ((FOOT[o.t] || KLEIN[o.t] === 2) && inside(o, x, z, 0.8))) ||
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
  // Karte am Fensterrand schieben, wie in Anno. rand: letzte Mausstelle im Fenster, null = Maus ist draußen
  const RAND = 12;
  let rand = null,
    randK = 0;
  addEventListener('pointermove', (e) => (rand = e.pointerType === 'mouse' ? [e.clientX, e.clientY] : null), true);
  document.documentElement.addEventListener('mouseleave', () => (rand = null));
  addEventListener('blur', () => (rand = null));
  // Richtung [x, z] mit weichem Anlauf, null: keine
  S.kante = (dt) => {
    const [x, y] = rand || [99, 99],
      u = !rand ? 0 : x < RAND ? -1 : x > innerWidth - RAND ? 1 : 0,
      v = !rand ? 0 : y < RAND ? -1 : y > innerHeight - RAND ? 1 : 0,
      an = (u || v) && c.rand() && !c.detail.on && !S.act?.cam && !S.hd && !c.photo.on && document.hasFocus() && !document.querySelector('dialog[open]');
    randK = an ? Math.min(1, randK + dt * 2.6) : 0;
    S.randl = an && randK > 0.25 ? [u, v] : null;
    // kurz warten: wer nur über den Rand huscht, verschiebt nichts
    return S.randl && [(u * (randK - 0.25)) / 0.75, (v * (randK - 0.25)) / 0.75];
  };
  // Die Karte ist unter der Maus weitergewandert: was gerade gezogen wird, kommt mit
  S.nach = () => {
    if (S.ptr && S.act?.kind && S.act.kind !== 'arm') drag(S.ptr);
  };
  const orbit = (dx, dy) => {
      goal.a -= dx * 0.005;
      goal.e = clamp(goal.e + dy * 0.004, 0.09, 1.45);
    },
    pan = (dx, dy) => {
      if (c.detail.on) return c.detail.schieb(dx, dy);
      // die Stelle unter der Maus bleibt unter der Maus
      const k = (2 * Math.tan((cam.fov * Math.PI) / 360) * view.d) / innerHeight,
        C = Math.cos(view.a),
        s = Math.sin(view.a);
      dy /= Math.max(0.4, Math.sin(view.e));
      goal.x += (-dx * C - dy * s) * k;
      goal.z += (dx * s - dy * C) * k;
      const l = hyp(goal.x, goal.z);
      if (l > 62 + MEHR) {
        goal.x *= (62 + MEHR) / l;
        goal.z *= (62 + MEHR) / l;
      }
    };
  // Umschalt beim Ziehen einer Linie: gerade Stücke mit rechten Winkeln
  const straight = (a, p) => {
    if (!a.sq) {
      const l = a.raw.at(-1);
      let r = null;
      // Richtung aus dem letzten geraden Stück oder aus der Umgebung
      if (a.dir !== undefined) r = a.dir;
      else r = align(W, { x: l[0], z: l[1] }, view);
      a.dir = r;
      l[2] = 1;
      a.sq = { i: a.raw.length - 1, ax: null };
    }
    const q = a.sq,
      o = a.raw[q.i],
      C = Math.cos(a.dir),
      s = Math.sin(a.dir),
      dx = p.x - o[0],
      dz = p.z - o[1],
      u = dx * C - dz * s,
      v = dx * s + dz * C,
      at = (u, v) => [o[0] + u * C + v * s, o[1] - u * s + v * C, 1];
    if (q.ax === null || (hyp(u, v) < 2.5 && q.first !== false)) q.ax = Math.abs(u) >= Math.abs(v) ? 0 : 1;
    const along = q.ax ? v : u,
      off = q.ax ? u : v;
    a.raw.length = q.i + 1;
    if (Math.abs(off) > 2.5 && Math.abs(along) > 1) {
      // Ecke setzen und quer weiter
      a.raw.push(q.ax ? at(0, v) : at(u, 0));
      a.sq = { i: q.i + 1, ax: 1 - q.ax, first: false };
      a.raw.push(q.ax ? at(u, v) : at(u, v));
      return true;
    }
    if (Math.abs(along) < 0.6) {
      if (q.first === false && Math.abs(off) > 1 && q.i > 0) {
        // zurückgezogen: letzte Ecke wieder lösen
        a.raw.length = q.i;
        a.sq = { i: q.i - 1, ax: 1 - q.ax, first: q.i - 1 > 0 && a.raw[q.i - 1][2] ? false : undefined };
        a.raw.push([p.x, p.z, 1]);
        const b = a.raw[a.sq.i];
        const du = (p.x - b[0]) * C - (p.z - b[1]) * s,
          dv = (p.x - b[0]) * s + (p.z - b[1]) * C;
        a.raw[a.raw.length - 1] = a.sq.ax ? [b[0] + dv * s, b[1] + dv * C, 1] : [b[0] + du * C, b[1] - du * s, 1];
        return true;
      }
      return a.on && a.raw.length > 1;
    }
    a.raw.push(q.ax ? at(0, v) : at(u, 0));
    return true;
  };
  cv.onpointermove = (e) => {
    if (!pts.size || pts.size === 1) S.ptr = e;
    if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
    const a = S.act;
    if (!a) return;
    if (a.cam === 'touch') {
      if (pts.size < 2) return;
      const n = two();
      let da = n.an - a.an;
      da -= Math.round(da / TAU) * TAU;
      pan(n.mx - a.mx, n.my - a.my);
      goal.d = clamp((goal.d * a.l) / n.l, c.detail.on ? c.detail.nah : 9, c.detail.on ? 60 : 150 + MEHR);
      goal.a += da;
      Object.assign(a, n);
      return;
    }
    if (a.cam) {
      const dx = e.clientX - a.x,
        dy = e.clientY - a.y;
      a.m = (a.m || 0) + Math.abs(dx) + Math.abs(dy);
      if (a.right && a.m <= 5) return;
      a.x = e.clientX;
      a.y = e.clientY;
      if (a.m > (a.dead || 4) || a.click === undefined) a.cam === 'pan' ? pan(dx, dy) : orbit(dx, dy);
      return;
    }
    if (a.kind === 'arm') {
      if (hyp(e.clientX - a.e.clientX, e.clientY - a.e.clientY) < 8) return;
      begin(a.e);
      if (!S.act) return;
      return drag(e);
    }
    drag(e);
  };
  function drag(e) {
    const a = S.act;
    if (a.kind === 'zutat') return c.detail.zieh(e, a);
    if (a.kind === 'del') return c.rad.zieh(e, a);
    // rechte Taste beim Ziehen: Zeile auf die andere Seite, Haus neu würfeln
    const two = (e.buttons & 2) > 0;
    if (two && !a.two && X[a.kind]) X[a.kind].right?.(a, e);
    else if (two && !a.two) {
      if (a.kind === 'sea') {
        a.flip = true;
        a.it.s *= -1;
        if (a.on) landShow(e);
      } else if (a.kind === 'row' && !a.road) a.flip *= -1;
      else if (a.kind === 'row') a.plot = R.plots(seed(), a.t.o);
      else if (a.on && a.it?.seed !== undefined && a.kind !== 'line') a.it.seed = seed();
      snd.clack(4, 1.2);
      if (a.kind === 'row') {
        const n = a.my.size;
        rowBuild(e);
        // drüben ist kein Platz: hier bleiben
        if (n && !a.my.size && !a.road) {
          a.flip *= -1;
          rowBuild(e);
        }
      }
    }
    a.two = two;
    const p = ground(e);
    if (!p) return;
    if (X[a.kind]) return X[a.kind].drag(e, p, a);
    if (a.kind === 'row') return rowDrag(e, p);
    if (LANDS.includes(a.kind)) return landDrag(e, p);
    const it = a.it,
      now = performance.now();
    if (a.kind === 'box') {
      let [lx, lz] = local({ x: a.p0.x, z: a.p0.z, rot: it.rot }, p.x, p.z);
      if (!a.on && hyp(lx, lz) < 1.2) return;
      if (!a.on) {
        a.on = true;
        W.draft.add(W.add(it).id);
        if (a.wing) W.draft.add(W.add(a.wing).id);
        next = null;
      }
      const m = MIN[it.t] || 2.6,
        f0 = { x: a.c0.x, z: a.c0.z, rot: it.rot },
        lim = (v) => (v < 0 ? -1 : 1) * clamp(Math.abs(v), m, 22);
      [lx, lz] = local(f0, p.x, p.z).map(lim);
      S.docks = [];
      if (S.snapping()) [lx, lz, S.docks] = stretch(W, f0, lx, lz, (q) => q === it || q === a.wing);
      lx = lim(lx);
      lz = lim(lz);
      const f = new Frame(f0.x, 0, f0.z, it.rot).p(lx / 2, 0, lz / 2);
      if (a.wing) ell(f0, it.rot, lx, lz, it, a.wing);
      else Object.assign(it, { w: Math.abs(lx), d: Math.abs(lz), x: f[0], z: f[2] });
    } else if (a.kind === 'round') {
      const d = hyp(p.x - a.p0.x, p.z - a.p0.z);
      if (!a.on && d < 0.8) return;
      if (!a.on) {
        a.on = true;
        W.draft.add(W.add(it).id);
        next = null;
      }
      it.r = clamp(d, 1.2, 4.5);
    } else if (a.kind === 'line') {
      if (e.shiftKey) {
        if (!straight(a, p)) return;
      } else {
        if (a.sq) {
          a.sq = null;
          a.raw.at(-1)[2] = 1;
        }
        const l = a.raw.at(-1);
        if (hyp(p.x - l[0], p.z - l[1]) < 1.1) return;
        a.raw.push([p.x, p.z]);
      }
      if (!a.on) {
        a.on = true;
        W.add(it);
      }
      it.pts = smoothLine(a.raw);
    } else if (a.kind === 'spray') {
      if (now - lastSync < 60) return;
      lastSync = now;
      spray(p);
      return;
    } else if (a.kind === 'land') {
      a.p = p;
      return;
    } else if (a.kind === 'move') {
      if (!a.st) {
        if (hyp(e.clientX - a.x, e.clientY - a.y) < a.dead) return;
        if (a.take) {
          c.select(a.take);
          c.mark();
        }
        a.st = S.grab();
      }
      S.move(a.st, p.x - a.p0.x, p.z - a.p0.z);
      follow(now);
      return;
    } else if (a.kind === 'spot') {
      it.x = a.s.x + p.x - a.p0.x;
      it.z = a.s.z + p.z - a.p0.z;
      if (it.k !== 'boat') it.rot = lookPath(it);
    }
    S.dim(S.measure(it), e);
    const full = now - lastSync > 150;
    if (full) lastSync = now;
    W.sync(it, full);
  }
  const follow = (now) => {
    const full = now - lastSync > 140 || c.group.length > 1;
    if (full) lastSync = now;
    W.sync(c.sel, full);
    if (c.group.some((i) => i.t === 'tree')) W.nat.sync(W, W.now);
  };
  // Hand glätten und ausdünnen. Punkte mit drittem Wert sind feste Ecken
  const smoothLine = (r) => {
    const cut = r.map((p, i) => (p[2] ? i : -1)).filter((i) => i > 0 && i < r.length - 1);
    if (cut.length) {
      const o = [];
      let a = 0;
      for (const b of [...cut, r.length - 1]) {
        const s = smoothLine(r.slice(a, b + 1).map((p) => [p[0], p[1]]));
        if (o.length) s.shift();
        o.push(...s);
        if (b < r.length - 1) o.at(-1)[2] = 1;
        a = b;
      }
      return o;
    }
    if (r.length < 3) return r.map((p) => [p[0], p[1]]);
    const q = r.map((p, i) => (i && i < r.length - 1 ? [(r[i - 1][0] + p[0] * 2 + r[i + 1][0]) / 4, (r[i - 1][1] + p[1] * 2 + r[i + 1][1]) / 4] : [p[0], p[1]])),
      o = [q[0]];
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
  cv.onpointercancel = (e) => {
    pts.delete(e.pointerId);
    S.cancel();
    S.ptr = null;
  };
  cv.onpointerup = (e) => {
    pts.delete(e.pointerId);
    clearTimeout(lp);
    let a = S.act;
    if (e.pointerType === 'touch') setTimeout(() => S.ptr === e && (S.ptr = null));
    if (a?.kind === 'arm') {
      begin(a.e);
      a = S.act;
    }
    S.act = null;
    S.ptr = e.pointerType === 'touch' ? null : e;
    S.dim(null);
    if (!a) return;
    if (a.kind === 'zutat') return c.detail.los(e, a);
    if (a.cam && c.detail.on) {
      if (a.right) a.m <= 5 && c.detail.rechts(e);
      else if (a.click && a.m <= a.dead) c.detail.tipp(e);
      return;
    }
    if (a.cam) {
      if (a.right) {
        if (a.m <= 5 && !c.photo.on) {
          // Rechtsklick bricht ab: Werkzeug weglegen, sonst Auswahl aufheben
          if (c.tool.id !== 'sel') c.setTool(c.TOOLS[0]);
          else c.select(null);
        }
        return;
      }
      if (a.click === 'foto') {
        if (a.m <= 6) c.photo.focus(e);
      } else if (a.click !== undefined && a.m <= (a.dead || 4)) {
        aim(e);
        if (a.add || !c.pet(rc)) {
          c.select(a.click, a.add);
          if (!a.add) S.tipp(e, a.click);
        }
      }
      return;
    }
    if (a.take && !a.st) {
      aim(e);
      if (!c.pet(rc)) c.select(a.take);
      S.tipp(e, a.take);
      return;
    }
    if (a.kind === 'del') return c.rad.los(e, a);
    rest = [e.clientX, e.clientY];
    if (a.kind === 'move' && !a.st && S.tipp(e, c.sel)) return c.save();
    if (X[a.kind]) return X[a.kind].end(a, e);
    if (a.kind === 'row') return rowEnd(a);
    if (LANDS.includes(a.kind)) return landEnd(a);
    let it = a.it;
    if (a.kind === 'box' && !a.on) {
      it = placed(a.p0, a.t);
      W.add(it);
      if (a.wing) {
        W.add(a.wing);
        const o = new Frame(it.x, 0, it.z, it.rot).p(-it.w / 2, 0, -it.d / 2);
        ell({ x: o[0], z: o[2] }, it.rot, it.w, it.d, it, a.wing);
      }
    }
    if (a.kind === 'round' && !a.on) W.add(it);
    S.docks = [];
    if (a.kind === 'line') {
      if (!a.on) {
        c.revert();
        hint(e.pointerType === 'touch' ? 'Zieh mit dem Finger eine Linie.' : 'Halte die Maustaste gedrückt und zieh eine Linie.');
        return;
      }
      const l = a.raw.at(-1),
        f = a.raw[0],
        n = snapEnd({ x: l[0], z: l[1] }, it.t, it);
      if (a.raw.length > 5 && hyp(l[0] - f[0], l[1] - f[1]) < 2.6) a.raw[a.raw.length - 1] = [f[0], f[1]];
      else if (!a.sq) a.raw[a.raw.length - 1] = [n.x, n.z];
      it.pts = smoothLine(a.raw);
    }
    if (a.kind === 'land') W.tv++;
    if (a.kind === 'move' && a.st) snd.clack(3);
    W.sync(it);
    if (['box', 'round', 'line'].includes(a.kind)) {
      next = null;
      W.site(a.wing ? [it.id, a.wing.id] : [it.id]);
      snd.clack(7);
      c.save();
      c.select(it);
      return;
    }
    c.save();
  };
  cv.oncontextmenu = (e) => e.preventDefault();
  cv.onmousedown = (e) => e.button === 1 && e.preventDefault(); // sonst rollt der Browser selbst
  cv.onauxclick = (e) => e.preventDefault();
  cv.onpointerleave = () => {
    if (!S.act) S.ptr = null;
    if (!S.act && !S.hd) S.docks = [];
  };
  cv.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (c.detail.on) return void (c.detail.rad(-Math.sign(e.deltaY), e) || c.detail.zoom(Math.exp(clamp(e.deltaY, -240, 240) * 0.0011), e));
      if (X[S.act?.kind]) return X[S.act.kind].wheel?.(-Math.sign(e.deltaY), S.act, e);
      if (LANDS.includes(S.act?.kind)) return landWheel(e);
      if (S.act?.kind === 'del') return c.rad.rad(-Math.sign(e.deltaY));
      if (S.act?.kind === 'land') {
        size.land = clamp(size.land - Math.sign(e.deltaY), 2, 16);
        return;
      }
      if (S.act?.kind === 'row') {
        S.act.h = clamp(S.act.h - Math.sign(e.deltaY), 1, 5);
        rowBuild(e);
        S.dim('Etwa ' + (S.act.h === 1 ? '1 Stockwerk' : S.act.h + ' Stockwerke'), e);
        snd.clack(2);
        return;
      }
      if (S.act?.on && S.act.it?.h && FOOT[S.act.it.t]) {
        S.act.it.h = clamp(S.act.it.h - Math.sign(e.deltaY), 1, 6);
        if (S.act.wing) S.act.wing.h = S.act.it.h;
        W.sync(S.act.it, false);
        S.dim(S.measure(S.act.it), e);
        snd.clack(2);
        return;
      }
      const p = ground(e),
        k = Math.exp(clamp(e.deltaY, -240, 240) * 0.0011),
        d = clamp(goal.d * k, 9, 150 + MEHR);
      if (p && d < goal.d) {
        const f = 1 - d / goal.d;
        goal.x = lerp(goal.x, p.x, f);
        goal.z = lerp(goal.z, p.z, f);
      }
      goal.d = d;
    },
    { passive: false },
  );
  // ---------- Tasten ----------
  // Pfeile schieben die Auswahl. Mehrere Schritte hintereinander sind eine Handlung
  const endNudge = (S.endNudge = () => {
    clearTimeout(nudgeT);
    if (!nudging) return;
    nudging = false;
    W.sync(c.sel);
    c.save();
  });
  const step = (f) => {
    if (S.act || S.hd) return;
    if (!nudging) {
      c.mark();
      nudging = true;
    }
    f();
    follow(performance.now());
    clearTimeout(nudgeT);
    nudgeT = setTimeout(endNudge, 600);
  };
  const nudge = (k, far) => {
    const s = far ? 1 : 0.25,
      a = view.a,
      [u, v] = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
    step(() => {
      const on = S.snap;
      S.snap = S.alt; // Schrittweise ohne Einrasten
      S.move(S.grab(), (u * Math.cos(a) + v * Math.sin(a)) * s, (-u * Math.sin(a) + v * Math.cos(a)) * s);
      S.snap = on;
      S.docks = [];
    });
  };
  S.toggleSnap = () => {
    S.snap = !S.snap;
    hint(S.snap ? 'Einrasten ist an. Häuser docken an Nachbarn und Straßen an.' : 'Einrasten ist aus. Du setzt alles frei.');
    c.bar();
  };
  addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return;
    const k = e.key.toLowerCase(),
      tag = e.target.tagName;
    if (k === 'alt') {
      S.alt = true;
      e.preventDefault();
      return;
    }
    if (c.photo.on) {
      if (k === 'escape' || k === 'f') return c.photo.close();
      if (!e.ctrlKey && !e.metaKey && !(tag === 'INPUT' && k.startsWith('arrow'))) S.keys.add(k);
      return;
    }
    if (c.detail.on && c.detail.taste(k, e)) return;
    if (e.ctrlKey || e.metaKey) {
      if (k === 's') {
        e.preventDefault();
        if (!e.repeat && !S.act && !S.hd) c.sichern();
        return;
      }
      if (!'zyd'.includes(k)) return;
      e.preventDefault();
      if (S.act || S.hd) {
        if (k === 'z') S.cancel();
        return;
      }
      endNudge();
      if (k === 'z') e.shiftKey ? c.redo() : c.undo();
      if (k === 'y') c.redo();
      if (k === 'd' && c.sel && !e.repeat) c.copy();
      return;
    }
    if (tag === 'INPUT' && (k.startsWith('arrow') || e.target.type === 'text')) return;
    if (k.startsWith('arrow') && c.sel) {
      e.preventDefault();
      return nudge(k, e.shiftKey);
    }
    if (c.sel && (k === 'pageup' || k === 'pagedown' || k === '+' || k === '-')) {
      const it = c.sel,
        d = k === 'pageup' || k === '+' ? 1 : -1;
      e.preventDefault();
      if (c.group.length > 1 || (!FOOT[it.t] && it.t !== 'wall') || it.t === 'barn') return;
      step(() => (it.h = it.t === 'wall' ? clamp(it.h + d * 0.25, 0.7, 8) : clamp(it.h + d, 1, it.t === 'tower' ? 8 : it.t === 'church' ? 7 : 6)));
      return;
    }
    if (c.sel && (k === ',' || k === '.') && !c.sel.pts && c.group.length === 1) {
      step(() => (c.sel.rot = (c.sel.rot || 0) + ((k === ',' ? 1 : -1) * Math.PI) / 12));
      return;
    }
    S.keys.add(k);
    if (e.repeat) return;
    const busy = S.act?.kind || S.hd;
    if (k === 'escape') {
      if (busy) S.cancel();
      else if (c.sel) c.select(null);
      else c.setTool(c.TOOLS[0]);
      return;
    }
    if (busy) return;
    if (/^[0-9]$/.test(k)) c.setTool(c.TOOLS[k === '0' ? 9 : k - 1], true);
    if (k === 'x') c.setTool(c.TOOLS.find((t) => t.id === 'weg-damit'));
    if ((k === 'delete' || k === 'backspace') && c.sel) c.remove();
    if (k === 'r') c.reroll();
    if (k === 'h') c.help();
    if (k === 'm') c.sound();
    if (k === 'f') c.photo.open();
    if (k === 'v') c.detail.umschalten();
    if (k === 'g') S.toggleSnap();
    if (k === 'o') c.villages();
    if (k === 'n') c.neueKarte();
    if (k === 'home') (goal.a = Math.round(goal.a / TAU) * TAU), (goal.e = 0.75);
  });
  addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'alt') {
      S.alt = false;
      e.preventDefault();
    }
    S.keys.delete(k);
  });
  addEventListener('blur', () => {
    S.keys.clear();
    S.alt = false;
    if (S.act?.kind || S.hd) S.cancel();
    S.act = null;
    pts.clear();
  });
  const H = makeHandles(c, S);
  S.handles = H.build;
  S.pick = pick;
  S.pickLand = pickLand;
  S.V = T.Vector3; // für Prüfungen
  S.aim = (e) => (aim(e), rc);
  return S;
}
