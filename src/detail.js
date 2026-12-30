// Detailmodus: ein Gebäude von nahem mit Teilen verzieren. Bedienung und Leiste. Woher die Teile kommen und wie sie sitzen,
// steht in zutat.js und zutat-ort.js. Ein Klick setzt, Ziehen versetzt, jede Handlung ist ein Schritt zum Zurücknehmen.
import * as T from '../vendor/three.webgpu.js';
import { WL } from './shade.js';
import { Frame, entlasse } from './geo.js';
import { clamp, lerp, hyp, TAU } from './util.js';
import { txt } from './sprache.js';
import { KATALOG, TEIL, verzierbar, masse, baue } from './zutat.js';
import { umbauLeiste } from './umbau-art-leiste.js';
import { eigene } from './zutat-eigen.js';
import { doppelt, szene, unterZeiger, platz, merken, weite, wandNah, boden, strahl, vorrat, plus, dot } from './zutat-ort.js';
import { hand as oeffnen } from './umbau-loch-hand.js';
import { hand as ziehen } from './treppenzug-hand.js';
import { MUSTER } from './umbau-flaeche.js';
import * as FL from './umbau-flaeche-wahl.js';
import { hat, passend } from './passend.js';
const $ = (s) => document.querySelector(s),
  GR = [...new Set(KATALOG.map((t) => t.gruppe)), FL.NAME],
  DAZU = 'Passend dazu', // Karte mit den Teilen, die zu diesem Gebäude gehören, siehe zutat-eigen.js
  NAH = 3.5, // so nah darf die Ansicht heran
  WOHIN = { wand: 'Das passt nur an eine Wand.', dach: 'Das gehört aufs Dach.', first: 'Das gehört oben auf den First.', boden: 'Hier ist kein Platz dafür.' };
export function detail(c) {
  const { W, ter, cam, view, goal, snd } = c,
    el = $('#teile'),
    D = { on: false, it: null, hoch: 0, sel: null, fokus: 0, nah: NAH };
  let gr = GR[0],
    wahl = null, // Teil aus der Leiste, das am Zeiger hängt
    muster = null, // seine Spielart, Größe und Drehung
    vor = null, // Vorschau: {mesh, key, s, nein}
    zug = null, // ein gesetztes Teil wird versetzt
    ueber = null, // Teil unter der Maus
    von = null, // Ansicht vor dem Betreten
    alt = null, // letzte Zeigerstelle
    S0 = null,
    linien = [],
    ruht = null,
    bauT = 0,
    gleich = null, // soll geöffnet werden, sobald es steht
    fertigT = 0;
  const art0 = (D.art = umbauLeiste(D, c, el)); // Karte mit dem Namen des Gebäudes, siehe umbau-art-leiste.js
  const zahl = () => (Math.random() * 1e6) | 0,
    fx = () => c.life.fx,
    eintrag = (z) => W.zu.M.get(D.it?.id)?.L.find((e) => e.z === z),
    szen = () => {
      const k = W.zu.schluessel(D.it.zu ? D.it : { ...D.it, zu: [] });
      if (S0?.key !== k) S0 = Object.assign(szene(W, D.it), { key: k });
      return S0;
    };
  // ---------- Betreten und verlassen ----------
  D.geht = verzierbar;
  // Liegt die Vorschau gerade an einer passenden Stelle? Für Prüfungen
  D.raum = () => szen().b;
  D.passt = () => !!vor?.s && wahl?.k;
  D.open = (it, p) => {
    gleich = null;
    if (D.on || !verzierbar(it) || c.busy()) return;
    if (!W.zu.steht(it)) {
      // geht auf, sobald die Handwerker fertig sind
      gleich = { it, p, t: performance.now() };
      return c.hint('Einen Moment noch, hier wird gerade gebaut.');
    }
    if (c.tool.id !== 'sel') c.setTool(c.TOOLS[0]);
    if (c.sel !== it || c.group.length > 1) c.select(it);
    D.it = it;
    D.on = true;
    const { b } = szen(),
      R = hyp(b[3] - b[0], b[5] - b[2]) / 2,
      H = b[4] - b[1];
    von = { d: goal.d, e: goal.e };
    // Großes nur dort, wo man hingeklickt hat
    const gross = R > 13,
      q = gross && !p ? { x: clamp(view.x, b[0], b[3]), z: clamp(view.z, b[2], b[5]) } : p,
      [x, z] = gross ? [q.x, q.z] : [(b[0] + b[3]) / 2, (b[2] + b[5]) / 2];
    D.mitte = [(b[0] + b[3]) / 2, (b[2] + b[5]) / 2, R, H];
    Object.assign(goal, { x, z, d: clamp(Math.max(Math.min(R, 11) * 2.5, Math.min(H, 16) * 2) + 5, 12, 40), e: 0.36 });
    D.hoch = clamp(H * 0.4 - 2.2, -0.8, 8); // die Leiste verdeckt unten etwas
    W.zu.edit = it.id;
    W.zu.neu = true;
    if (gr === DAZU && !eigene(it).length) gr = GR[0];
    wahl = muster = zug = ueber = D.sel = null;
    document.body.classList.add('detail');
    el.hidden = false;
    leiste();
    c.inp.handles();
    c.selUI();
    c.layout();
    snd.clack(3, 1.3);
    c.hint(document.body.classList.contains('touch') ? 'Such unten ein Teil aus und zieh es mit dem Finger ans Gebäude. Zwei Finger bewegen die Ansicht.' : 'Such unten ein Teil aus und klick es ans Gebäude. Ziehen dreht die Ansicht, Escape beendet das Verschönern.', 7000);
  };
  D.close = () => {
    if (!D.on) return;
    D.ab();
    art0.zu();
    D.on = false;
    const it = D.it;
    W.zu.edit = null;
    W.zu.neu = true;
    wahl = muster = D.sel = D.it = S0 = ueber = null;
    linien = [];
    weg();
    fl.aus();
    D.hoch = 0;
    goal.d = Math.max(goal.d, von.d);
    goal.e = Math.max(goal.e, von.e);
    document.body.classList.remove('detail');
    el.hidden = true;
    c.inp.dim(null);
    c.inp.handles();
    if (c.sel === it) c.selUI();
    c.layout();
  };
  const fl = (D.flaeche = FL.wahl(c, D, { gruppe: () => (art0.offen || D.loch?.offen ? null : gr), szene: () => szen(), leiste: (oben) => leiste(oben), bild: (k) => bild(MUSTER.get('fl-' + k)) }));
  D.umschalten = () => {
    if (D.on) return D.close();
    if (c.sel && c.group.length === 1 && verzierbar(c.sel)) return D.open(c.sel);
    c.hint(c.sel ? 'Das hier lässt sich nicht verschönern. Klick ein Gebäude an.' : 'Klick erst ein Gebäude an, dann kannst du es verschönern.');
  };
  // Nach Rückgängig sind die Teile neue Objekte, vielleicht ist sogar das Haus weg
  D.nach = () => {
    if (!D.on) return;
    if (!W.items.includes(D.it)) return D.close();
    const j = D.sel && JSON.stringify(D.sel);
    D.sel = (j && D.it.zu?.find((z) => JSON.stringify(z) === j)) || null;
    ueber = null;
    zug = null;
    weg();
    fl.weg();
    W.zu.sofort(D.it);
    c.selUI();
    art0.neu();
  };
  // ---------- Leiste ----------
  // Gruppen, in denen es für dieses Ding etwas gibt
  const gruppen = () => GR.filter((g) => !D.it || (g === FL.NAME ? hat(D.it, 'o') : KATALOG.some((t) => t.gruppe === g && passend(D.it, t))));
  const dazu = () => (D.it ? eigene(D.it).filter((t) => passend(D.it, t)) : []);
  D.liste = () => (!D.on || art0.offen ? [] : gr === DAZU ? dazu() : [...D.bilder.keys()].filter((t) => t.gruppe === gr && (!t.ort || passend(D.it, t))));
  const bild = (t) => (D.bilder.get(t)?.img ? `<img src="${D.bilder.get(t).img}" alt="">` : '<span class="ic"></span>');
  D.bilder = new Map([...KATALOG, ...MUSTER.values()].map((t) => [t, { name: t.name, teil: t }]));
  D.bild = (e) => {
    const b = D.on && el.querySelector(`[data-k="${e.teil.k}"] .ic, [data-fl="${e.teil.k.slice(3)}"] .ic`);
    if (b && e.img) b.outerHTML = bild(e.teil);
  };
  function leiste(oben) {
    const da = gruppen();
    if (gr === DAZU ? !dazu().length : !da.includes(gr)) gr = da[0];
    const l = D.liste(),
      n = [oben ? 0 : el.querySelector('.tl')?.scrollLeft || 0, el.querySelector('.gr')?.scrollLeft || 0];
    const eig = art0.offen && art0.karte();
    el.innerHTML = `<div class="kopf"><div class="gr" role="tablist">${art0.da() ? `<button role="tab" data-g="eigen" aria-selected="${!!eig}">${txt(c.titel(D.it))}</button>` : ''}${dazu().length ? `<button role="tab" data-g="dazu" aria-selected="${!eig && gr === DAZU}">${txt(DAZU)}</button>` : ''}${da.map((g) => `<button role="tab" data-g="${GR.indexOf(g)}" aria-selected="${!eig && g === gr}">${txt(g, null, 'Teile')}</button>`).join('')}</div><button data-a="fertig" title="${txt('Zurück ins Dorf (Escape)')}">${txt('Fertig')}</button></div>
${fl.an ? fl.leiste() : `<div class="tl${l.length > 14 ? ' viel' : ''}" style="--n:${Math.ceil(l.length / 2)}">${eig ? eig.join('') : l.map((t) => `<button data-k="${t.k}" aria-pressed="${t === wahl}">${bild(t)}<span>${txt(t.name, null, 'Teil')}</span></button>`).join('')}</div>`}`;
    el.querySelector('.tl').scrollLeft = n[0];
    el.querySelector('.gr').scrollLeft = n[1];
    D.nachLeiste?.();
    c.layout();
  }
  D.leiste = leiste;
  const druecke = () => el.querySelectorAll('.tl button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === wahl?.k));
  const nimm = (t, z) => {
    if (t && MUSTER.has(t.k)) {
      nimm(null);
      gr = FL.NAME;
      return fl.nimm(t.k.slice(3));
    }
    wahl = t;
    if (t) fl.nimm(null);
    D.sel = null;
    muster = t && { k: t.k, s: zahl(), ...(z?.v ? { v: z.v } : {}), ...(z?.g ? { g: z.g } : {}), dreh: 0 };
    weg();
    if (t && ((t.gruppe !== gr && !(gr === DAZU && eigene(D.it).includes(t))) || art0.offen)) {
      art0.offen = false;
      gr = t.gruppe;
      leiste();
    } else druecke();
    c.selUI();
  };
  D.nimm = nimm;
  el.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.a === 'fertig') return D.close();
    if (fl.an && fl.klick(b)) return;
    if (b.dataset.g) {
      art0.offen = b.dataset.g === 'eigen';
      art0.waehle(null);
      if (!art0.offen) gr = GR[b.dataset.g] || DAZU;
      fl.nimm(null);
      if (art0.offen || fl.an) nimm(null);
      const t = el.querySelector('.tl');
      if (t) t.scrollLeft = 0;
      leiste();
      el.querySelector(`[data-g="${b.dataset.g}"]`).focus({ preventScroll: true });
      el.querySelector(`[data-g="${b.dataset.g}"]`).scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return;
    }
    if (b.dataset.u) return (D.sel = null), art0.klick(b.dataset.u);
    const t = TEIL.get(b.dataset.k);
    nimm(t === wahl ? null : t);
    snd.clack(2, 1.2);
  };
  el.addEventListener(
    'wheel',
    (e) => {
      const t = e.target.closest('.tl, .gr');
      if (t && Math.abs(e.deltaY) > Math.abs(e.deltaX)) t.scrollLeft += e.deltaY;
    },
    { passive: true },
  );
  // ---------- Feld rechts ----------
  const NAME = (t) => txt(t.name, null, 'Teil');
  D.panel = (tafel, haus) => {
    const z = D.sel || muster,
      t = z && TEIL.get(z.k),
      kopf = (n, x, k) => `<div class="hd"><h3>${n}</h3><button data-a="fold" class="fo" title="${txt('Optionen auf oder zu')}" aria-label="${txt('Optionen auf oder zu')}" aria-expanded="${document.body.classList.contains('opts')}">${c.ic('fold')}</button><button data-d="${k}" title="${txt(x)}" aria-label="${txt(x)}">${c.ic('x')}</button></div>`,
      btn = (a, k, n, h) => `<button data-d="${a}" title="${txt(h)}" aria-label="${txt(h)}">${c.ic(k)}<span>${txt(n, null, 'Auswahl')}</span></button>`;
    const um = !t && art0.gewaehlt() && art0.panel(btn);
    if (um) return void (tafel.innerHTML = kopf(um.name, 'Auswahl aufheben (Escape)', 'x') + um.html);
    if (!t && fl.an) return fl.panel(tafel, kopf, btn);
    if (!t) {
      const n = (D.it.zu || []).filter((q) => TEIL.has(q.k) && eintrag(q) && !eintrag(q).s).length;
      tafel.innerHTML =
        kopf(txt(haus), 'Verschönern beenden (Escape)', 'fertig') +
        `<div class="opts"><small>${txt(D.it.zu?.length ? 'Klick ein Teil an, um es zu ändern. Ziehen versetzt es.' : 'Such unten ein Teil aus und setz es ans Gebäude.')}</small>${n ? `<small>${txt(n === 1 ? 'Ein Teil findet gerade keinen Platz. Es kommt wieder, sobald es passt.' : '{n} Teile finden gerade keinen Platz. Sie kommen wieder, sobald es passt.', { n })}</small>` : ''}</div>`;
      return;
    }
    const o = [];
    if (t.arten.length > 1) o.push(`<div><small>${txt('Art', null, 'Titel')}</small><div class="g">${t.arten.map((a, i) => `<button data-v="${i}" aria-pressed="${(z.v || 0) === i}">${txt(a, null, 'Spielart')}</button>`).join('')}</div></div>`);
    o.push(`<label><small>${txt('Größe', null, 'Titel')}</small><input type="range" data-r="g" min="${t.gr[0]}" max="${t.gr[1]}" step=".05" value="${z.g || 1}"></label>`);
    if (t.ort === 'boden') o.push(`<label><small>${txt('Drehung', null, 'Titel')}</small><input type="range" data-r="a" min="-180" max="180" step="5" value="${Math.round((((D.sel ? z.a || 0 : muster.dreh) * 180) / Math.PI + 540 + 3600) % 360) - 180}"></label>`);
    tafel.innerHTML =
      kopf(NAME(t), D.sel ? 'Auswahl aufheben (Escape)' : 'Teil weglegen (Escape)', 'x') +
      `<div class="opts">${o.join('')}</div><div class="act">${btn('wurf', 'dice', 'Neu würfeln', 'Neu würfeln (R)')}${D.sel ? btn('kopie', 'copy', 'Kopie', 'Kopie anlegen (Strg+D)') + btn('weg', 'del', 'Weg', 'Teil entfernen (Entf)') : ''}</div>`;
  };
  D.klick = (b) => {
    const a = b.dataset.d;
    if (fl.an && !D.sel && fl.knopf(b)) return;
    if (a === 'fertig') return D.close();
    if (!D.sel && !wahl && art0.gewaehlt()) {
      if (a === 'x') return art0.waehle(null), c.selUI();
      if (art0.chip(b)) return;
    }
    if (a === 'x') return D.sel ? waehle(null) : nimm(null);
    if (a === 'wurf') return D.sel ? aendere({ s: zahl() }) : ((muster.s = zahl()), snd.clack(4));
    if (a === 'kopie') return kopie();
    if (a === 'weg') return entferne();
    if (b.dataset.v !== undefined) art(+b.dataset.v);
  };
  let reglerT = 0;
  D.regler = (r, fertig) => {
    const v = +r.value,
      n = r.dataset.r === 'g' ? { g: v } : { a: (v * Math.PI) / 180 };
    if (!D.sel) return r.dataset.r === 'g' ? (muster.g = v) : (muster.dreh = n.a);
    if (!reglerT) c.mark();
    reglerT = 1;
    tausche(n);
    if (fertig) {
      reglerT = 0;
      c.save();
      c.selUI();
    }
  };
  const art = (v) => {
      if (D.sel) return aendere({ v });
      muster.v = v;
      c.selUI();
      snd.clack(2, 1.3);
    },
    kopie = () => {
      if (!D.sel) return;
      nimm(TEIL.get(D.sel.k), D.sel);
      c.hint('Klick, wo die Kopie hinsoll.');
    };
  // ---------- Ändern ----------
  const waehle = (z) => {
    D.sel = z;
    wahl = muster = null;
    art0.waehle(null);
    weg();
    druecke();
    c.selUI();
  };
  // gewähltes Teil durch ein geändertes ersetzen, ohne Schritt
  const tausche = (n, z = D.sel) => {
    const q = { ...z, ...n };
    if (!q.v) delete q.v;
    if (q.g === 1) delete q.g;
    if (!q.a) delete q.a;
    else q.a = Math.round(q.a * 1000) / 1000;
    D.it.zu = D.it.zu.map((o) => (o === z ? q : o));
    if (D.sel === z) D.sel = q;
    if (ueber === z) ueber = null;
    W.zu.sofort(D.it);
    return q;
  };
  const aendere = (n) => {
    c.mark();
    const q = tausche(n),
      e = eintrag(q);
    if (e) e.auf = W.now;
    snd.clack(4, 1.1);
    c.save();
    c.selUI();
  };
  const entferne = () => {
    if (!D.sel && !wahl && art0.gewaehlt()) return art0.weg();
    const z = D.sel;
    if (!z) return;
    c.mark();
    puder(eintrag(z), 0.7);
    D.it.zu = D.it.zu.filter((o) => o !== z && !doppelt(o, z)); // auch, was genau darin steckt
    if (!D.it.zu.length) delete D.it.zu;
    W.zu.sofort(D.it);
    if (!D.it.zu) W.zu.neu = true;
    waehle(null);
    snd.clack(4, 0.5);
    c.save();
  };
  // Staub und ein paar Funken rund um das Teil
  const puder = (e, k = 1) => {
    if (!e?.s) return;
    const { f } = e.s,
      m = masse(e.t, e.z.v, e.z.g),
      R = Math.random;
    for (let i = 0; i < 9 * k; i++) {
      const u = lerp(m.x0, m.x1, R()),
        p = f.p(u, e.t.ort === 'wand' ? lerp(m.y0, m.y1, R()) : 0.05, e.t.ort === 'boden' ? m.z1 * R() : 0.1),
        d = f.p(u * 1.4, 0, 0.6);
      fx().put(0, p[0], p[1], p[2], (d[0] - f.x) * 0.7, 0.15 + R() * 0.3, (d[2] - f.z) * 0.7, 0.6 + R() * 0.4, 0.2 + R() * 0.16, [0.82, 0.76, 0.64], 0, 0.45);
    }
    if (k === 1)
      for (let i = 0; i < 9; i++) {
        const p = f.p(lerp(m.x0, m.x1, R()) * 1.2, lerp(m.y0, m.y1, R()), m.z1 + 0.1);
        fx().star(...p, 0.05 + R() * 0.35, 0.07);
      }
  };
  // ---------- Vorschau ----------
  function weg() {
    if (zug) zeig(zug.z, true);
    if (vor?.mesh) entlasse(vor.mesh);
    vor = null;
    linien = [];
    alt = null;
  }
  const zeig = (z, an) => {
    const e = eintrag(z);
    if (e?.mesh) e.mesh.visible = an;
    for (const [a] of e?.anim || []) a.visible = an;
  };
  // Einrasten: gleiche Höhe, gleiche Achse, gleicher Abstand, Mitte der Fläche, Boden und Wand
  function rasten(S, t, z, s) {
    linien = [];
    const M = masse(t, z.v, z.g),
      L = (W.zu.M.get(D.it.id)?.L || []).filter((e) => e.s && e.z !== zug?.z && e.t.ort === t.ort),
      f = s.f,
      an = 0.2;
    if (t.ort === 'boden') {
      const w = wandNah(S, s.p, 2.2);
      let p = [...s.p],
        a = z.a || 0;
      if (w) {
        a = w.a + (z.dreh || 0) - S.F.r;
        const tief = -M.z0 + 0.04;
        if (!z.dreh && Math.abs(w.t - tief) < 0.35) p = plus(p, w.n, tief - w.t);
        // in einer Reihe mit anderen an dieser Wand
        for (const e of L) {
          const d = [e.s.p[0] - p[0], 0, e.s.p[2] - p[2]],
            v = dot(d, w.n);
          if (hyp(d[0], d[2]) < 7 && Math.abs(v) < an && Math.abs(v) > 1e-3 && Math.abs(e.s.f.r - w.a) < 0.1) {
            p = plus(p, w.n, v);
            linien.push([[p[0], p[1] + 0.1, p[2]], [e.s.p[0], e.s.p[1] + 0.1, e.s.p[2]]]);
            break;
          }
        }
      } else {
        a = (z.dreh || 0) + (z.a0 ?? Math.atan2(cam.position.x - p[0], cam.position.z - p[2]) - S.F.r);
      }
      const n = platz(S, t.ort, M, p, [0, 1, 0], a) || platz(S, t.ort, M, s.p, [0, 1, 0], a);
      if (n) n.a = a;
      else linien = [];
      return n || Object.assign(s, { a: z.a || 0 });
    }
    const re = [f.c, 0, -f.s],
      hang = t.ort === 'wand' ? [0, 1, 0] : [-f.s * Math.cos(s.neig), Math.sin(s.neig), -f.c * Math.cos(s.neig)],
      n = s.n,
      R = L.filter((e) => dot(e.s.n, n) > 0.985 && Math.abs(dot([0, 1, 2].map((i) => e.s.p[i] - s.p[i]), n)) < 0.45)
        .map((e) => {
          const d = [0, 1, 2].map((i) => e.s.p[i] - s.p[i]);
          return { e, u: dot(d, re), v: t.ort === 'wand' ? d[1] : d[1] / Math.max(0.2, hang[1]) };
        })
        .sort((a, b) => Math.abs(a.u) + Math.abs(a.v) - Math.abs(b.u) - Math.abs(b.v));
    let du = null,
      dv = t.ort === 'first' ? 0 : null,
      zu = [];
    // Höhe: Boden für Türen, sonst die Nachbarn
    if (t.ort === 'wand' && M.y1 - M.y0 > 1.6 && M.y0 > -0.35) {
      const v = f.p(0, 0, 0.5),
        y = boden(S, v[0], s.p[1] + 0.4, v[2]).y + 0.1;
      if (Math.abs(s.p[1] - y) < 0.9) dv = y - s.p[1];
    }
    if (dv === null) {
      const h = R.find((q) => Math.abs(q.v) < an);
      if (h) (dv = h.v), zu.push(h);
    }
    const reihe = R.filter((q) => Math.abs(q.v - (dv || 0)) < 0.25 || t.ort === 'first').sort((a, b) => a.u - b.u);
    // gleicher Abstand: neben zwei Nachbarn oder genau dazwischen
    for (let i = 1; i < reihe.length && du === null; i++) {
      const [a, b] = [reihe[i - 1], reihe[i]];
      for (const u of [2 * b.u - a.u, 2 * a.u - b.u, (a.u + b.u) / 2]) if (Math.abs(u) < an) (du = u), zu.push(a, b);
    }
    if (du === null) {
      const h = R.find((q) => Math.abs(q.u) < an);
      if (h) (du = h.u), zu.push(h);
    }
    if (du === null && t.ort !== 'first') {
      const [l, r] = weite(S, t.ort, M, s, 5);
      if (l < 5 && r < 5 && Math.abs(r - l) / 2 < an + 0.1) du = (r - l) / 2;
    }
    if (!du && !dv) return s;
    const p = plus(plus(s.p, re, du || 0), hang, dv || 0),
      q = platz(S, t.ort, M, p, n);
    if (!q || hyp(q.p[0] - s.p[0], q.p[2] - s.p[2]) > 1.2) return s;
    const mitte = (e, m) => plus(e.f.p(0, (m.y0 + m.y1) / 2, 0), e.n, 0.2);
    for (const h of zu) linien.push([mitte(q, M), mitte(h.e.s, masse(h.e.t, h.e.z.v, h.e.z.g))]);
    return q;
  }
  let sagT = 0;
  const still = () => performance.now() > sagT && c.inp.dim(null);
  const strahlVon = (e) => {
    const r = c.inp.aim(e).ray;
    return [r.origin.toArray(), r.direction.toArray()];
  };
  // Vorschau an die Stelle unter dem Zeiger setzen
  function suche(e) {
    let z = zug ? { ...zug.z, dreh: zug.dreh, a0: zug.a0 } : muster;
    const t = z && TEIL.get(z.k);
    if (!t) return;
    const S = szen(),
      j = [e.clientX, e.clientY, JSON.stringify(z), S.key, c.inp.snapping(), cam.position.x.toFixed(2), cam.position.y.toFixed(2), cam.position.z.toFixed(2)].join('|');
    if (alt !== j) {
      alt = j;
      const g = c.inp.ground(e),
        [o, d] = strahlVon(e),
        an = (k) => unterZeiger(S, t.ort, masse(t, z.v, k), o, d, g && [g.x, Math.max(ter.h(g.x, g.z), WL), g.z], z.a);
      let s = an(z.g),
        klein = null;
      // an einem niedrigen Haus wird das Teil von selbst etwas kleiner
      if (s?.nein && t.ort !== 'boden' && t.ort !== 'first')
        for (const f of [0.8, 0.62]) {
          const k = Math.round((z.g || 1) * f * 100) / 100;
          if (k < t.gr[0]) break;
          const q = an(k);
          if (!q || q.nein) continue;
          s = q;
          klein = k;
          break;
        }
      if (klein) z = { ...z, g: klein };
      const M = masse(t, z.v, z.g);
      linien = [];
      if (s && !s.nein) {
        if (c.inp.snapping()) s = rasten(S, t, z, s);
        else if (t.ort === 'boden') {
          const a = (z.dreh || 0) + (z.a0 ?? Math.atan2(cam.position.x - s.p[0], cam.position.z - s.p[2]) - S.F.r);
          s = Object.assign(platz(S, t.ort, M, s.p, [0, 1, 0], a) || s, { a });
        }
      }
      vor ??= { mesh: null, key: '', s: null };
      vor.nein = !!s?.nein;
      vor.s = s?.nein ? null : s;
      vor.g = klein;
    }
    if (!vor) return;
    if (vor.g) z = { ...z, g: vor.g };
    if (vor.s) {
      const s = vor.s,
        now = performance.now(),
        lauf = t.ort === 'boden' ? [boden(S, ...plus(s.p, [0.5, 0, 0.5], 1)).y - s.p[1], boden(S, ...plus(s.p, [-0.5, 0, -0.5], 1)).y - s.p[1]] : [boden(S, ...s.f.p(0, 0, 0.45)).y - s.p[1], ...weite(S, t.ort, masse(t, z.v, z.g), s, 3)],
        k = [z.k, z.s, z.v || 0, z.g || 1, s.neig.toFixed(2), ...lauf.map((v) => Math.round(v * 8))].join();
      if (k !== vor.key && (!vor.mesh || now - bauT > 60)) {
        bauT = now;
        vor.key = k;
        const g = baue(S, t, z, s, new Frame(), true);
        if (vor.mesh) {
          entlasse(vor.mesh);
          vor.mesh = null;
        }
        if (g.n) {
          const m = (vor.mesh = new T.Mesh(g.geometry(), W.mat));
          m.castShadow = m.receiveShadow = true;
          m.userData.bau = true; // lod.js soll sich nicht darum kümmern
          W.s.add(m);
        }
      }
      if (vor.mesh) {
        // gleitet weich an die nächste Stelle
        const m = vor.mesh,
          p = new T.Vector3(...s.p);
        if (vor.da) m.position.copy(vor.da).lerp(p, c.calm() ? 1 : 0.42);
        else m.position.copy(p);
        vor.da = m.position.clone();
        m.rotation.y = s.f.r;
      }
    }
    if (vor.mesh) vor.mesh.visible = !!vor.s;
    if (vor.nein) c.inp.dim(WOHIN[t.ort], e);
    else still();
  }
  // Teil an die Stelle der Vorschau setzen
  const setze = (e) => {
    alt = null;
    suche(e);
    const s = vor?.s;
    if (!s) {
      if (vor?.nein) snd.clack(1, 0.5);
      return false;
    }
    const S = szen(),
      { dreh, a0, ...z } = zug ? { ...zug.z } : muster;
    void dreh, a0;
    if (vor.g) z.g = vor.g;
    if (s.a) z.a = Math.round((((s.a % TAU) + TAU) % TAU) * 1000) / 1000;
    else if (TEIL.get(z.k).ort === 'boden') delete z.a;
    if (z.g === 1) delete z.g;
    if (!z.v) delete z.v;
    const n = merken(S, z, s);
    if (D.it.zu?.some((o) => o !== zug?.z && doppelt(o, n))) return snd.clack(1, 0.5), false; // steht schon da
    c.mark();
    if (zug) D.it.zu = D.it.zu.map((o) => (o === zug.z ? n : o));
    else D.it.zu = [...(D.it.zu || []), n];
    const war = zug;
    zug = null;
    weg();
    ruht = [e.clientX, e.clientY]; // nächste Vorschau erst, wenn die Maus weiterzieht
    W.zu.sofort(D.it);
    const q = eintrag(n);
    if (q) q.auf = W.now;
    puder(q, war ? 0.6 : 1);
    snd.clack(war ? 3 : 5, 1);
    if (!war) snd.perle(523.3 * 2 ** ([0, 2, 4, 7, 9][D.it.zu.length % 5] / 12));
    c.save();
    if (war) D.sel = n;
    else muster.s = zahl();
    c.selUI();
    return true;
  };
  // ---------- Zeiger, von input.js gerufen ----------
  const teilBei = (e) => {
    const h = W.zu.treffer(c.inp.aim(e));
    if (!h) return null;
    const [o, d] = strahlVon(e),
      w = strahl(szen(), o, d, 300);
    return w && w.t < h.d - 0.05 ? null : h.e.z; // hinter der Wand
  };
  D.teilBei = teilBei;
  D.waehle = waehle;
  D.druck = (e, touch) => {
    if (wahl && touch) return { kind: 'zutat', finger: 1 };
    const z = !fl.wahl && teilBei(e);
    if (z) return { kind: 'zutat', z, x: e.clientX, y: e.clientY, dead: touch ? 10 : 5 };
    return { cam: 'orb', x: e.clientX, y: e.clientY, m: 0, click: 'teil', dead: touch ? 12 : 5 };
  };
  D.zieh = (e, a) => {
    if (!a.z || a.on) return;
    if (hyp(e.clientX - a.x, e.clientY - a.y) < a.dead) return;
    a.on = true;
    const e0 = eintrag(a.z);
    waehle(null);
    zug = { z: a.z, dreh: 0, a0: a.z.a || 0 };
    const w = e0?.s && TEIL.get(a.z.k).ort === 'boden' && wandNah(szen(), e0.s.p, 2.2);
    // eigene Drehung gegenüber der Wand behalten
    if (w) {
      const d = (((e0.s.f.r - w.a) % TAU) + TAU * 1.5) % TAU - Math.PI;
      if (Math.abs(d) > 0.03) zug.dreh = d;
      zug.a0 = (a.z.a || 0) - zug.dreh;
    }
    zeig(a.z, false);
  };
  // Loslassen
  D.los = (e, a) => {
    c.inp.dim(null);
    if (a.finger) {
      setze(e);
      weg();
      return;
    }
    if (!a.on) return wahl ? setze(e) : waehle(D.sel === a.z ? null : a.z);
    const z = zug?.z;
    if (!setze(e)) {
      weg();
      zug = null;
      waehle(z);
    }
  };
  D.tipp = (e) => {
    if (fl.wahl) return fl.setze(e);
    if (wahl) return setze(e);
    const z = teilBei(e);
    if (!z && D.sel) waehle(null);
    else if (!z) {
      // ein anderes Gebäude angeklickt? Doppelklick wechselt dorthin
      const it = c.inp.pick(e);
      if (it && it !== D.it) c.hint('Mit „Fertig“ gehst du zurück ins Dorf.');
    }
  };
  D.rechts = () => {
    if (fl.wahl) return fl.rechts();
    const z = D.sel || muster || (zug && zug.z);
    if (!z) return;
    const n = TEIL.get(z.k).arten.length;
    if (n < 2) return D.sel ? aendere({ s: zahl() }) : void (muster.s = zahl());
    art(((z.v || 0) + 1) % n);
  };
  // Mausrad: Größe. false = Ansicht zoomen
  D.rad = (d, e) => {
    if (zug || !(D.sel || (wahl && vor?.s))) return false;
    if (D.sel && ueber !== D.sel) return false;
    const z = D.sel || muster,
      { gr: G } = TEIL.get(z.k),
      g = Math.round(clamp((z.g || 1) + d * 0.05, G[0], G[1]) * 100) / 100;

    if (g === (z.g || 1)) return true;
    if (D.sel) {
      if (!radT) c.mark();
      clearTimeout(radT);
      radT = setTimeout(radEnde, 450);
      ueber = tausche({ g });
    } else muster.g = g;
    c.inp.dim('Größe ' + Math.round(g * 100) + ' %', e);
    sagT = performance.now() + 800;
    c.selUI();
    snd.clack(1, 0.8 + g * 0.5);
    return true;
  };
  let radT = 0;
  const radEnde = () => {
    clearTimeout(radT);
    if (radT) c.save();
    radT = 0;
  };
  D.ende = radEnde;
  D.ab = () => {
    radEnde();
    if (!zug) return void (wahl && c.inp.act && weg());
    const { z } = zug;
    weg();
    zeig(z, true);
    zug = null;
  };
  const drehe = (d) => {
    const z = D.sel || muster || zug;
    if (!z) return;
    if (!zug && TEIL.get(z.k).ort !== 'boden') return c.hint('Das richtet sich von selbst nach der Wand oder dem Dach.');
    if (zug) zug.dreh += d;
    else if (D.sel) aendere({ a: (((z.a || 0) + d) % TAU + TAU) % TAU });
    else muster.dreh += d;
    alt = null;
    snd.clack(1, 1.4);
  };
  // Tasten. true: erledigt
  D.taste = (k, e) => {
    if (e.ctrlKey || e.metaKey) {
      if (k !== 'd') return false;
      e.preventDefault();
      if (!e.repeat) kopie();
      return true;
    }
    if (e.target.tagName === 'INPUT' && k.startsWith('arrow')) return true;
    if (/^(w|a|s|d|q|e|arrow.*)$/.test(k)) {
      c.inp.keys.add(k);
      if (k.startsWith('arrow')) e.preventDefault();
      return true;
    }
    if (k === ',' || k === '.') return drehe(((k === ',' ? 1 : -1) * Math.PI) / 12), true;
    if (e.repeat) return true;
    if (fl.an && !D.sel && fl.taste(k)) return true;
    if (k === 'escape') {
      if (c.inp.act?.kind) c.inp.cancel();
      else if (wahl) nimm(null);
      else if (D.sel || art0.gewaehlt()) waehle(null);
      else D.close();
    } else if (k === 'v') D.sel || wahl ? D.rechts() : D.close();
    else if (k === 'delete' || k === 'backspace') entferne();
    else if (k === 'r') D.sel ? aendere({ s: zahl() }) : muster && (muster.s = zahl());
    else if (k === '+' || k === '-') {
      if (D.sel) {
        const G = TEIL.get(D.sel.k).gr;
        aendere({ g: Math.round(clamp((D.sel.g || 1) + (k === '+' ? 0.1 : -0.1), ...G) * 100) / 100 });
      } else if (muster) muster.g = clamp((muster.g || 1) + (k === '+' ? 0.1 : -0.1), ...TEIL.get(muster.k).gr);
    } else if (k === '0') el.querySelector('[data-g="eigen"]')?.click();
    else if (/^[1-9]$/.test(k) && GR[k - 1]) el.querySelector(`[data-g="${k - 1}"]`).click();
    else return !'hmg'.includes(k);
    return true;
  };
  // ---------- Ansicht ----------
  D.zoom = (k, e) => {
    const d = clamp(goal.d * k, NAH, 60);
    if (d < goal.d) {
      const [o, r] = strahlVon(e),
        h = strahl(szen(), o, r, 200),
        f = 1 - d / goal.d;
      if (h) {
        const p = plus(o, r, h.t);
        goal.x = lerp(goal.x, p[0], f);
        goal.z = lerp(goal.z, p[2], f);
        D.hoch = lerp(D.hoch, p[1] - Math.max(ter.h(goal.x, goal.z), WL) - 1.4, f);
      }
    }
    goal.d = d;
  };
  // rechts ziehen: seitwärts und hoch oder runter
  D.schieb = (dx, dy) => {
    const k = (2 * Math.tan((cam.fov * Math.PI) / 360) * view.d) / innerHeight;
    goal.x -= dx * Math.cos(view.a) * k;
    goal.z += dx * Math.sin(view.a) * k;
    D.hoch += dy * k;
  };
  const q = new T.Vector3();
  // je Bild
  D.tick = (dt, once) => {
    if (once) return;
    if (gleich && fertigT++ % 12 === 0) {
      const { it, p, t } = gleich;
      if (performance.now() - t > 20000 || c.sel !== it) gleich = null;
      else if (W.zu.steht(it)) D.open(it, p);
    }
    D.fokus = c.calm() ? +D.on : clamp(D.fokus + (D.on ? dt : -dt) * 2.2);
    if (!D.on) return;
    vorrat(szen());
    art0.tick();
    fl.tick();
    const [x, z, R, H] = D.mitte,
      l = hyp(goal.x - x, goal.z - z);
    if (l > R + 5) {
      goal.x = x + ((goal.x - x) * (R + 5)) / l;
      goal.z = z + ((goal.z - z) * (R + 5)) / l;
    }
    D.hoch = clamp(D.hoch, -1.2, H + 1);
    D.wohin = [x, W.zu.M.get(D.it.id)?.F.y ?? ter.h(x, z), z, R + 1.5, R + 9];
  };
  // Mitte des Gebäudes im Kameraraum für post.js
  D.feld = () => {
    if (!D.wohin || !D.fokus) return null;
    const [x, y, z, a, b] = D.wohin;
    q.set(x, y + 2, z).applyMatrix4(cam.matrixWorldInverse);
    return { p: q, a, b: b + 2, k: D.fokus };
  };
  // Umriss eines Teils auf dem Bild
  const kante = (e) => {
    if (e.s.huelle) return e.s.huelle;
    const m = masse(e.t, e.z.v, e.z.g),
      l = [];
    for (const x of [m.x0, m.x1]) for (const y of [m.y0, m.y1]) for (const u of [Math.max(m.z0, e.t.ort === 'wand' ? 0 : -9), m.z1]) l.push(e.s.f.p(x, y, u));
    return l;
  };
  // Vorschau, Umrisse und Hilfslinien
  D.male = (ov) => {
    if (fl.wahl) return fl.male();
    const e = c.inp.ptr,
      a = c.inp.act;
    const zieht = a?.kind === 'zutat' && (a.finger || a.on);
    if (ruht && e && (zieht || hyp(e.clientX - ruht[0], e.clientY - ruht[1]) > 14)) ruht = null;
    if (e && !ruht && (zieht || (wahl && !a && e.pointerType !== 'touch'))) suche(e);
    else if (vor && !a) weg();
    if (e && !a && !wahl && e.pointerType !== 'touch') ueber = teilBei(e);
    else if (!e) ueber = null;
    if (e && !a && !wahl && !vor) still();
    for (const z of new Set([ueber, D.sel])) {
      const k = z && !zug && eintrag(z);
      if (k?.s) ov.huelle(z === D.sel ? 'sel' : 'over', kante(k));
    }
    if (vor?.s) for (const l of linien) ov.line('high', l);
    return wahl ? (vor?.nein ? 'not-allowed' : 'copy') : ueber ? 'grab' : 'default';
  };
  ziehen(D, c, { teil: () => wahl, muster: () => muster, neu: () => muster && (muster.s = zahl()), szene: () => szen(), eintrag, waehle, puder }); // Treppe an den Wänden entlang
  oeffnen(D, c, el); // eigene Umbauten: Öffnungen
  return D;
}
