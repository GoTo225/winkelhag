// Oberflächen im Detailmodus: Leiste, Feld rechts und Vorschau. Gebaut wird in umbau-flaeche.js, detail.js ruft von hier.
// Die Vorschau ist das echte Haus: der Bauplan ohne Oberflächen bleibt liegen, bei jeder Bewegung wird nur neu bemalt. Sie bleibt
// nach dem Klick stehen, bis der Neubau aus dem Nebenfaden da ist, so blitzt nichts auf.
import * as T from '../vendor/three.webgpu.js';
import { TEILE } from './extra.js';
import { txt } from './sprache.js';
import { rng } from './util.js';
import { strahl, dot } from './zutat-ort.js';
import { rest } from './umbau.js';
import { STOFFE, FARBEN, AKZENTE, AKZENTFARBEN, PALETTEN, gruppe, rahmen, mitte, seite, suchliste, erbe } from './umbau-flaeche.js';
export const NAME = 'Oberflächen';
const REITER = [
    ['wand', 'Wand'],
    ['dach', 'Dach'],
    ['holz', 'Holz'],
  ],
  css = (h) => '#' + h.toString(16).padStart(6, '0'),
  ohne = (it) => {
    if (!it.um?.fl) return it;
    const { fl, ...um } = it.um;
    void fl;
    return { ...it, um: Object.keys(um).length ? um : undefined };
  },
  kopie = (g) => Object.assign(Object.create(Object.getPrototypeOf(g)), g, { D: g.D.map((a, i) => a.slice(0, (g.n + 600) * [12, 16, 6, 1, 1][i])), out: { ...g.out } });
export function wahl(c, D, H) {
  const { W, snd } = c;
  let reiter = 'wand',
    was = null, // Schlüssel aus STOFFE, 'farbe' = nur die Farbe, 'weg' = alte Fläche
    farbe = null,
    zweit = null,
    ganz = false,
    ptr = null, // letzte Stelle
    umschalt = false,
    ziel = null, // { e: Einträge, l: neue Liste, ort }
    letzte = -1, // zuletzt gewürfelt
    roh = new WeakMap(); // fertiges Bauwerk -> Bauplan ohne Oberflächen
  const da = new Map(), // Vorschau je Bauwerk: { n, key, mesh }
    liste = () => D.it?.um?.fl?.l || [],
    werke = () => (TEILE[D.it.t] ? [...W.virt.values()].filter((p) => p.of === D.it.id && p.t !== 'path') : [D.it]).filter((p) => W.M.get(p.id)?.mesh && !W.M.get(p.id).roh);
  const A = {
    get an() {
      return H.gruppe() === NAME;
    },
    get wahl() {
      return A.an && was;
    },
    // Für Prüfungen
    get ziel() {
      return ziel;
    },
    get vorschau() {
      return [...da.values()].filter((v) => v.mesh).length;
    },
  };
  for (const t of ['keydown', 'keyup']) addEventListener(t, (e) => (umschalt = e.shiftKey));
  addEventListener('blur', () => (umschalt = false));
  // ---------- Bauplan und Stelle ----------
  const grund = (p) => {
    const n = W.M.get(p.id);
    let r = roh.get(n);
    if (!r) {
      const w = W.werk({ it: ohne(p), nb: n.nb || [], vb: n.vb }, true);
      if (!w) return null;
      r = { g: w.g, c: w.c, L: suchliste(w.g) };
      roh.set(n, r);
    }
    return r;
  };
  const rahm = () => {
    if (TEILE[D.it.t]) return rahmen({ um: { fl: { q: mitte(D.it, (x, z) => W.T.hz(x, z)) } } });
    return rahmen(D.it, grund(D.it).c);
  };
  function stelle(e) {
    const r = c.inp.aim(e).ray,
      o = r.origin.toArray(),
      d = r.direction.toArray(),
      S = H.szene(),
      h = strahl(S, o, d, 300);
    if (!h) return null;
    const p = [0, 1, 2].map((i) => o[i] + d[i] * h.t);
    let L = [];
    for (const w of werke()) {
      const b = W.M.get(w.id).mesh.geometry.boundingBox;
      if (b.min.x < p[0] + 0.4 && b.max.x > p[0] - 0.4 && b.min.y < p[1] + 0.4 && b.max.y > p[1] - 0.4 && b.min.z < p[2] + 0.4 && b.max.z > p[2] - 0.4) L = L.concat(grund(w)?.L || []);
    }
    if (!L.length) return null;
    const s = seite(L, rahm(), p, h.n, reiter, d);
    return s && { s, p, n: h.n };
  }
  // Was ein Klick hier ändern würde
  function plane({ s, p, n }) {
    const l = liste(),
      wem = !ganz ? [s] : reiter === 'wand' ? [{ o: 'wand' }] : reiter === 'dach' ? [{ o: 'dach' }] : s.o === 'balken' ? [{ o: 'balken' }] : [{ o: 'tuer' }, { o: 'laden' }],
      gleich = (a, b) => gruppe(a.o) === gruppe(b.o) && (gruppe(a.o) !== 'holz' || a.o === b.o) && (!!a.r === !!b.r) && dot(a.n, b.n) > (a.r ? -2 : 0.93) && (a.r ? Math.hypot(a.p[0] - a.n[0] * a.r - b.p[0] + b.n[0] * b.r, a.p[2] - a.n[2] * a.r - b.p[2] + b.n[2] * b.r) < 0.5 : Math.abs((a.p[0] - b.p[0]) * b.n[0] + (a.p[1] - b.p[1]) * b.n[1] + (a.p[2] - b.p[2]) * b.n[2]) < 0.35);
    let neu = l;
    const vorher = l.findLast((x) => gruppe(x.o) === reiter && (x.p ? !ganz && gleich(x, s) : x.o === s.o || x.o === 'wand')),
      extra = { ...(farbe ? { c: farbe } : {}), ...(STOFFE[was]?.zweit !== undefined && zweit !== null ? { a: zweit } : {}) };
    for (const w of wem) {
      const deckt = (x) => (w.o === 'wand' ? gruppe(x.o) === 'wand' : x.o === w.o),
        weg = (x) => (w.p ? !!x.p && gleich(x, w) : deckt(x));
      if (was === 'weg') {
        neu = neu.filter((x) => !weg(x));
        // liegt noch etwas fürs ganze Haus darunter, bleibt diese Seite ausdrücklich alt
        if (w.p && neu.some((x) => gruppe(x.o) === reiter && (!x.p || gleich(x, w)))) neu = [...neu, { ...w, x: 1 }];
      } else if (was === 'farbe') {
        const { m, a } = vorher && !vorher.x ? vorher : {};
        if (w.p) neu = [...neu.filter((x) => !weg(x)), { ...w, ...(m ? { m } : {}), ...(farbe ? { c: farbe } : {}), ...(a !== undefined ? { a } : {}) }];
        else {
          neu = neu.map((x) => {
            if (!deckt(x) || x.x) return x;
            const { c: _, ...y } = x;
            void _;
            return farbe ? { ...y, c: farbe } : y;
          });
          if (farbe && !neu.some((x) => !x.p && x.o === w.o)) neu = [{ ...w, c: farbe }, ...neu];
        }
        neu = neu.filter((x) => x.m || x.c || x.x);
      } else neu = [...neu.filter((x) => !weg(x)), { ...w, m: was, ...extra }];
    }
    return { l: neu, s, p, n, key: JSON.stringify(neu) };
  }
  // ---------- Vorschau ----------
  function zeige(l) {
    const t0 = performance.now(),
      hz = (x, z) => W.T.hz(x, z);
    for (const p of werke()) {
      const n = W.M.get(p.id),
        teil = TEILE[D.it.t] ? erbe({ ...D.it, um: { fl: { l } } }, { ...ohne(p) }, hz) : { ...D.it, um: { ...D.it.um, fl: { l } } },
        key = JSON.stringify(teil.um?.fl?.l || []);
      let v = da.get(p.id);
      if (v && v.n !== n) {
        fort(v);
        da.delete(p.id);
        v = null;
      }
      if (key === JSON.stringify(n.fla || [])) {
        if (v) {
          fort(v);
          da.delete(p.id);
        }
        continue;
      }
      if (v?.key !== key) {
        if (performance.now() - t0 > 7) continue; // der Rest im nächsten Bild
        const b = grund(p);
        if (!b) continue;
        const g = kopie(b.g);
        rest(g, teil, b.c);
        if (v) fort(v, true);
        v = { n, key, mesh: null };
        if (g.n) {
          const m = (v.mesh = new T.Mesh(g.geometry(), W.mat));
          m.castShadow = m.receiveShadow = true;
          m.userData.bau = true; // lod.js soll sich nicht darum kümmern
          m.position.copy(n.mesh.position);
          W.s.add(m);
        }
        da.set(p.id, v);
      }
      n.mesh.visible = false;
    }
  }
  function fort(v, still) {
    if (v.mesh) {
      v.mesh.removeFromParent();
      v.mesh.geometry.dispose();
    }
    if (!still && v.n.mesh) v.n.mesh.visible = true;
  }
  A.weg = () => {
    ptr = ziel = null;
  };
  A.aus = () => {
    for (const v of da.values()) fort(v);
    da.clear();
    roh = new WeakMap();
    A.weg();
    was = null;
  };
  // Je Bild: Vorschau an den Zeiger. Liefert den Mauszeiger
  A.male = () => {
    const e = c.inp.ptr,
      a = c.inp.act;
    if (was && e && !a && e.pointerType !== 'touch') {
      const g = umschalt,
        j = [e.clientX, e.clientY, was, farbe, zweit, ganz || g, c.cam.position.x.toFixed(2), c.cam.position.y.toFixed(2), c.cam.position.z.toFixed(2), liste().length, H.szene().key].join('|');
      if (j !== ptr) {
        ptr = j;
        ziel = suche(e, g);
        if (ziel) c.inp.dim(null);
        else c.inp.dim(strahlDa(e) ? { wand: 'Fahr über eine Wand.', dach: 'Fahr über ein Dach.', holz: 'Fahr über einen Balken, eine Tür oder einen Laden.' }[reiter] : null, e);
      }
    } else if (!a || a.kind) A.weg();
    return was ? (ziel ? 'copy' : 'default') : 'default';
  };
  const strahlDa = (e) => {
      const r = c.inp.aim(e).ray;
      return !!strahl(H.szene(), r.origin.toArray(), r.direction.toArray(), 300);
    },
    suche = (e, g) => {
      const s = stelle(e),
        war = ganz;
      if (!s) return null;
      ganz ||= !!g;
      const z = plane(s);
      ganz = war;
      return z;
    };
  A.tick = () => {
    if (D.it && (ziel || da.size || A.an)) zeige(ziel?.l || liste());
  };
  // ---------- Ändern ----------
  // stumm: zu sehen war es schon
  function nimm(l, stumm) {
    c.mark();
    const { fl, ...um } = D.it.um || {};
    void fl;
    if (l.length) um.fl = { l };
    if (Object.keys(um).length) D.it.um = um;
    else delete D.it.um;
    W.stumm = new Set(stumm ? [...da].filter(([, v]) => v.mesh).map(([id]) => id) : []);
    W.sync();
    c.save();
    c.selUI();
  }
  A.setze = (e) => {
    const z = suche(e, e.shiftKey);
    if (!z) return false;
    if (z.key === JSON.stringify(liste())) return snd.clack(1, 0.7), true;
    nimm(z.l, true);
    ziel = null;
    ptr = null;
    staub(z.p, z.n);
    snd.clack(5, was === 'weg' ? 0.6 : 1.1);
    if (was !== 'weg') snd.perle(523.3 * 2 ** ([0, 4, 7, 9, 12][z.l.length % 5] / 12));
    return true;
  };
  const staub = (p, n) => {
    const R = Math.random,
      fx = c.life.fx;
    for (let i = 0; i < 12; i++) {
      const q = [p[0] + (R() - 0.5) * 1.6 * (1 - Math.abs(n[0])), p[1] + (R() - 0.5) * 1.4, p[2] + (R() - 0.5) * 1.6 * (1 - Math.abs(n[2]))];
      fx.put(0, q[0] + n[0] * 0.12, q[1], q[2] + n[2] * 0.12, n[0] * 0.5, 0.1 + R() * 0.3, n[2] * 0.5, 0.6 + R() * 0.4, 0.2 + R() * 0.16, [0.86, 0.8, 0.68], 0, 0.4);
      if (i < 8) fx.star(q[0] + n[0] * 0.2, q[1], q[2] + n[2] * 0.2, 0.05 + R() * 0.3, 0.07);
    }
  };
  A.wuerfel = (zahl = Math.floor(Math.random() * 1e6)) => {
    const r = rng(zahl, 77),
      L = werke().flatMap((p) => grund(p)?.L || []),
      hat = new Set(L.map((t) => t.o)),
      fach = L.filter((t) => t.w === 5).length > 12, // Fachwerk soll zu sehen bleiben
      wand = (l) => r.p(fach && l.some((w) => !STOFFE[w[0]].deckt) ? l.filter((w) => !STOFFE[w[0]].deckt) : l);
    let i = r.i(PALETTEN.length);
    if (i === letzte) i = (i + 1) % PALETTEN.length;
    letzte = i;
    const [name, stein, putz, dach, balken, tuer] = PALETTEN[i],
      l = [],
      nimmt = (o, [m, f, a]) => hat.has(o) && l.push({ o, ...(m ? { m } : {}), ...(f ? { c: f } : {}), ...(a !== undefined ? { a } : {}) });
    // reine Steinbauten dürfen auch verputzt werden
    nimmt('stein', wand(hat.has('putz') || hat.has('holz') || r() < 0.65 ? stein : putz));
    nimmt('ziegel', wand(fach ? putz : stein));
    const p = wand(putz);
    nimmt('putz', p);
    nimmt('holz', ['schindel', 'leisten'].includes(p[0]) ? p : [r.p(['schindel', 'leisten']), r.p(['eich', 'honig', 'umbr', 'silb'])]);
    nimmt('dach', r.p(dach));
    nimmt('balken', balken);
    nimmt('tuer', tuer);
    nimmt('laden', tuer);
    if (!l.length) return;
    A.nimm(null);
    nimm(l);
    snd.clack(4);
    snd.perle(659.3);
    c.hint(name);
  };
  // ---------- Leiste und Feld ----------
  const kachel = (k, name, ic) => `<button data-fl="${k}" aria-pressed="${was === k}">${ic}<span>${txt(name, null, 'Oberfläche')}</span></button>`;
  A.leiste = () => {
    const s = Object.entries(STOFFE).filter(([, s]) => s.o === reiter);
    return `<div class="tl flaechen"><div class="rt" role="tablist">${REITER.map(([k, n]) => `<button role="tab" data-rt="${k}" aria-selected="${k === reiter}">${txt(n, null, 'Oberfläche')}</button>`).join('')}</div>${kachel('farbe', 'Nur Farbe', '<span class="ic pal" aria-hidden="true"></span>')}${s.map(([k, x]) => kachel(k, x.name, H.bild(k))).join('')}${kachel('weg', 'Wie vorher', '<span class="ic alt" aria-hidden="true"></span>')}</div>`;
  };
  A.klick = (b) => {
    if (b.dataset.rt) {
      if (reiter !== b.dataset.rt) {
        reiter = b.dataset.rt;
        if (was !== 'farbe' && was !== 'weg') was = null;
        zweit = null;
      }
      A.weg();
      H.leiste(true);
      c.selUI();
      snd.clack(2, 1.2);
      return true;
    }
    if (!b.dataset.fl) return false;
    A.nimm(b.dataset.fl === was ? null : b.dataset.fl);
    snd.clack(2, 1.2);
    return true;
  };
  A.nimm = (k) => {
    was = k;
    zweit = STOFFE[k]?.zweit ?? null;
    if (STOFFE[k] && STOFFE[k].o !== reiter) reiter = STOFFE[k].o;
    if (k === 'farbe' && !farbe) farbe = 'ocker';
    A.weg();
    H.leiste();
    c.selUI();
    if (k) c.hint(k === 'weg' ? 'Klick eine Seite an, dann sieht sie wieder aus wie vorher.' : 'Klick färbt eine Seite, mit Umschalt gleich das ganze Haus.');
  };
  A.panel = (tafel, kopf, btn) => {
    const s = STOFFE[was],
      o = [];
    if (was && was !== 'weg') {
      o.push(`<div><small>${txt('Farbe', null, 'Titel')}</small><div class="g sw">${s ? `<button data-c="" class="natur" aria-pressed="${!farbe}" title="${txt('Naturton')}" aria-label="${txt('Naturton')}"></button>` : ''}${Object.entries(FARBEN).map(([k, f]) => `<button data-c="${k}" aria-pressed="${farbe === k}" title="${txt(f.name, null, 'Farbe')}" aria-label="${txt(f.name, null, 'Farbe')}" style="background:${css(f.hex)}"></button>`).join('')}</div></div>`);
      if (s?.zweit !== undefined) o.push(`<div><small>${txt('Zweite Farbe', null, 'Titel')}</small><div class="g sw">${AKZENTFARBEN.map((h, i) => `<button data-n="${i}" aria-pressed="${zweit === i}" title="${txt(AKZENTE[i], null, 'Farbe')}" aria-label="${txt(AKZENTE[i], null, 'Farbe')}" style="background:${css(h)}"></button>`).join('')}</div></div>`);
    }
    if (was) o.push(`<div><small>${txt('Wo', null, 'Titel')}</small><div class="g"><button data-z="0" aria-pressed="${!ganz}">${txt('Eine Seite')}</button><button data-z="1" aria-pressed="${ganz}">${txt('Ganzes Haus')}</button></div></div>`);
    else o.push(`<small>${txt('Such unten einen Stoff aus und fahr damit über das Gebäude. Klick, wenn es dir gefällt.')}</small>`);
    tafel.innerHTML = kopf(txt(was === 'farbe' ? 'Nur Farbe' : was === 'weg' ? 'Wie vorher' : s ? s.name : NAME, null, 'Oberfläche'), was ? 'Weglegen (Escape)' : 'Verschönern beenden (Escape)', was ? 'x' : 'fertig') + `<div class="opts">${o.join('')}</div><div class="act">${btn('wurf', 'dice', 'Überrasch mich', 'Wand, Dach und Holz auswürfeln, die zusammenpassen (R)')}${liste().length ? btn('weg', 'del', 'Zurücksetzen', 'Alle Oberflächen entfernen') : ''}</div>`;
  };
  A.knopf = (b) => {
    const { d: a, c: f, n, z } = b.dataset;
    if (a === 'fertig') return false;
    if (a === 'x') A.nimm(null);
    else if (a === 'wurf') A.wuerfel();
    else if (a === 'weg') {
      nimm([]);
      snd.clack(4, 0.5);
    } else if (f !== undefined) (farbe = f || null), snd.clack(2, 1.3);
    else if (n !== undefined) (zweit = +n), snd.clack(2, 1.3);
    else if (z !== undefined) (ganz = z === '1'), snd.clack(2, 1.3);
    ptr = null;
    c.selUI();
    return true;
  };
  // Tasten. true: erledigt
  A.taste = (k) => {
    if (k === 'escape' && was) A.nimm(null);
    else if (k === 'r') A.wuerfel();
    else if ((k === 'delete' || k === 'backspace') && c.inp.ptr) {
      const war = was;
      was = 'weg';
      const z = suche(c.inp.ptr);
      if (z && z.key !== JSON.stringify(liste())) {
        nimm(z.l);
        snd.clack(4, 0.5);
      }
      was = war;
      A.weg();
    } else return false;
    return true;
  };
  // Mausrad und rechte Taste: nächste zweite Farbe
  A.rechts = () => {
    if (STOFFE[was]?.zweit === undefined) return;
    zweit = (zweit + 1) % 8;
    c.selUI();
    snd.clack(2, 1.3);
  };
  return A;
}
