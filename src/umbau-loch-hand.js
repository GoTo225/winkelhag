// Öffnungen, die Bedienung im Detailmodus: eigene Gruppe in der Leiste, Vorschau am Zeiger, wählen, versetzen, ändern.
// Die Vorschau ist echt: das Haus wird einmal hier gebaut und an jeder Stelle probeweise aufgeschnitten. detail.js ruft
// D.panel, D.druck, D.male und so weiter; hand() setzt sich davor und gibt weiter, was nicht zu einer Öffnung gehört.
import * as T from '../vendor/three.webgpu.js';
import { G, netz, entlasse } from './geo.js';
import { clamp, hyp, FOOT, inside } from './util.js';
import { txt } from './sprache.js';
import { doppelt, ursprung, strahl, vorrat, plus, dot } from './zutat-ort.js';
import { LOCH, LOECHER, geht, mass, flaechen, szeneVon, passt, sucht, schnitt, stoff, merken, woran } from './umbau-loch.js';
import { GRUPPE } from './umbau-loch-teile.js';
import { koerper } from './umbau-loch-schnitt.js';
import { hat } from './passend.js';
const WARUM = {
  platz: 'Dafür braucht es ein Stück gerade Wand.',
  eng: 'Hier ist die Wand zu schmal dafür.',
  hoch: 'Hier ist die Wand zu niedrig dafür.',
  drueben: 'Auf der anderen Seite ist kein Platz für den Ausgang.',
  tief: 'Das Haus ist hier nicht tief genug.',
  hang: 'Der Boden davor ist zu schief.',
};
export function hand(D, c, el) {
  const { W, cam, snd } = c,
    alt = { ...D },
    zahl = () => (Math.random() * 1e6) | 0;
  let mein = false, // die eigene Gruppe ist offen
    wahl = null, // Art aus der Leiste
    muster = null,
    sel = null, // gewählte Öffnung: der Eintrag in it.um.off
    ueber = null,
    zug = null, // ein Eintrag, der gerade versetzt wird
    vor = null, // {z, s, netz, key, nein}: netz ist die Vorschau, siehe bild()
    grund = null, // Haus ohne die versetzte Öffnung, roh auf dem Hauptfaden: {key, g, S, F, c, fen}
    such = null, // läuft gerade: die nächste gute Stelle, über mehrere Bilder verteilt
    frisch = null, // Netz für das Neue, immer dasselbe, nur sein Inhalt wechselt
    zeigt = null, // alte Vorschau, bis das neue Haus steht
    letzt = '',
    bauT = 0,
    kosten = 20,
    ruht = null,
    radT = 0,
    reglerT = 0;
  const liste = (it = D.it) => it?.um?.off || [],
    haus = () => W.M.get(D.it?.id),
    loecher = () => haus()?.out?.loch || [],
    da = (z) => loecher().find((l) => l.i === liste().indexOf(z)),
    aktiv = () => !!(wahl || sel || zug);
  for (const t of LOECHER) D.bilder.set(t, { name: t.name, teil: t });
  D.loch = { get offen() { return mein; }, get wahl() { return wahl; }, get sel() { return sel; }, get vor() { return vor; } }; // für Prüfungen
  // ---------- Leiste ----------
  D.liste = () => (D.on && mein ? LOECHER : alt.liste());
  D.nachLeiste = () => {
    if (!geht(D.it) || !hat(D.it, 'h')) return void (mein = false);
    const gr = el.querySelector('.gr'),
      b = document.createElement('button');
    b.setAttribute('role', 'tab');
    b.dataset.loch = '1';
    b.textContent = txt(GRUPPE, null, 'Teile');
    b.setAttribute('aria-selected', mein);
    gr.append(b);
    if (!mein) return;
    for (const q of gr.querySelectorAll('[data-g]')) q.setAttribute('aria-selected', false);
    const l = el.querySelector('.tl');
    l.className = 'tl';
    l.style.setProperty('--n', Math.ceil(LOECHER.length / 2));
    l.innerHTML = LOECHER.map((t) => `<button data-o="${t.k}" data-k="${t.k}" aria-pressed="${t === wahl}">${D.bilder.get(t).img ? `<img src="${D.bilder.get(t).img}" alt="">` : '<span class="ic"></span>'}<span>${txt(t.name, null, 'Teil')}</span></button>`).join('');
  };
  el.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.g) return void (mein = false), nimm(null);
      if (!b.dataset.loch && !b.dataset.o) return;
      e.stopImmediatePropagation();
      if (b.dataset.loch) {
        alt.nimm(null);
        D.art.offen = false;
        D.art.waehle(null);
        mein = true;
        el.querySelector('.tl').scrollLeft = 0;
        D.leiste();
        const q = el.querySelector('[data-loch]');
        q.focus({ preventScroll: true });
        q.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        return;
      }
      const t = LOCH.get(b.dataset.o);
      nimm(t === wahl ? null : t);
      snd.clack(2, 1.2);
    },
    true,
  );
  const nimm = (t, z) => {
    const war = wahl || sel;
    if (t) alt.nimm(null);
    wahl = t;
    sel = null;
    muster = t && { k: t.k, s: zahl(), ...(z?.v ? { v: z.v } : {}), ...(z?.g ? { g: z.g } : {}) };
    weg();
    if (t && !mein) {
      mein = true;
      D.leiste();
    } else for (const b of el.querySelectorAll('[data-o]')) b.setAttribute('aria-pressed', b.dataset.o === wahl?.k);
    if (war || t) c.selUI();
  };
  D.nimm = (t, z) => {
    if (LOCH.get(t?.k) === t && t) return nimm(t, z);
    nimm(null);
    alt.nimm(t, z);
  };
  const waehle = (z) => {
    if (z) alt.nimm(null);
    nimm(null);
    sel = z;
    c.selUI();
  };
  // ---------- Feld rechts ----------
  D.panel = (tafel, haus) => {
    const z = sel || muster,
      t = z && LOCH.get(z.k);
    if (!t) return alt.panel(tafel, haus);
    const btn = (a, k, n, h) => `<button data-d="${a}" title="${txt(h)}" aria-label="${txt(h)}">${c.ic(k)}<span>${txt(n, null, 'Auswahl')}</span></button>`,
      x = sel ? 'Auswahl aufheben (Escape)' : 'Teil weglegen (Escape)',
      auf = txt('Optionen auf oder zu');
    tafel.innerHTML = `<div class="hd"><h3>${txt(t.name, null, 'Teil')}</h3><button data-a="fold" class="fo" title="${auf}" aria-label="${auf}" aria-expanded="${document.body.classList.contains('opts')}">${c.ic('fold')}</button><button data-d="x" title="${txt(x)}" aria-label="${txt(x)}">${c.ic('x')}</button></div>
<div class="opts"><div><small>${txt('Art', null, 'Titel')}</small><div class="g">${t.arten.map((a, i) => `<button data-v="${i}" aria-pressed="${(z.v || 0) === i}">${txt(a, null, 'Spielart')}</button>`).join('')}</div></div><label><small>${txt('Größe', null, 'Titel')}</small><input type="range" data-r="g" min="${t.gr[0]}" max="${t.gr[1]}" step=".05" value="${z.g || 1}"></label></div>
<div class="act">${btn('wurf', 'dice', 'Neu würfeln', 'Neu würfeln (R)')}${sel ? btn('kopie', 'copy', 'Kopie', 'Kopie anlegen (Strg+D)') + btn('weg', 'del', 'Weg', 'Öffnung wieder zumauern (Entf)') : ''}</div>`;
  };
  D.klick = (b) => {
    if (!aktiv()) return alt.klick(b);
    const a = b.dataset.d;
    if (a === 'fertig') return D.close();
    if (a === 'x') return sel ? waehle(null) : nimm(null);
    if (a === 'wurf') return sel ? aendere({ s: zahl() }) : ((muster.s = zahl()), snd.clack(4));
    if (a === 'kopie') return kopie();
    if (a === 'weg') return entferne();
    if (b.dataset.v !== undefined) art(+b.dataset.v);
  };
  D.regler = (r, fertig) => {
    if (!aktiv() || r.dataset.r !== 'g') return alt.regler(r, fertig);
    const g = +r.value;
    if (!sel) return void (muster.g = g);
    if (!reglerT) c.mark();
    reglerT = 1;
    tausche({ g });
    if (fertig) {
      reglerT = 0;
      c.save();
      c.selUI();
    }
  };
  const art = (v) => {
      if (sel) return aendere({ v });
      muster.v = v;
      c.selUI();
      snd.clack(2, 1.3);
    },
    kopie = () => {
      if (!sel) return;
      nimm(LOCH.get(sel.k), sel);
      c.hint('Klick, wo die Kopie hinsoll.');
    };
  // ---------- Ändern ----------
  // Einträge werden nie verändert, immer ersetzt: der Schritt davor hält sie noch fest
  const setz = (off) => {
      const { it } = D,
        um = { ...it.um };
      if (off.length) um.off = off;
      else delete um.off;
      if (Object.keys(um).length) it.um = um;
      else delete it.um;
      W.sync(it);
    },
    tausche = (n, z = sel) => {
      const q = { ...z, ...n };
      if (!q.v) delete q.v;
      if (q.g === 1) delete q.g;
      setz(liste().map((o) => (o === z ? q : o)));
      if (sel === z) sel = q;
      return q;
    },
    aendere = (n) => {
      c.mark();
      tausche(n);
      snd.clack(4, 1.1);
      c.save();
      c.selUI();
    },
    entferne = () => {
      const z = sel;
      if (!z) return;
      c.mark();
      staub(da(z));
      setz(liste().filter((o) => o !== z && !doppelt(o, z))); // auch, was genau darin steckt
      waehle(null);
      snd.clack(4, 0.5);
      c.save();
    };
  const staub = (l) => {
    if (!l) return;
    const R = Math.random,
      [s, k] = [Math.sin(l.r), Math.cos(l.r)];
    for (let i = 0; i < 26; i++) {
      const u = (R() - 0.5) * l.w * 1.1,
        v = R() * l.h;
      c.life.fx.put(0, l.x + u * k + s * 0.15, l.y + v, l.z - u * s + k * 0.15, s * 0.5 + (R() - 0.5) * 0.4, 0.1 + R() * 0.3, k * 0.5 + (R() - 0.5) * 0.4, 0.7 + R() * 0.5, 0.22 + R() * 0.2, [0.82, 0.76, 0.64], 0, 0.45);
    }
  };
  // ---------- Vorschau ----------
  const sicht = (an) => {
    const m = haus()?.mesh;
    if (m) m.visible = an;
  };
  // Vorschau wegnehmen. Das Grundnetz gehört grund und lebt, solange der es braucht
  const raeume = (b) => {
    b.removeFromParent();
    frisch?.removeFromParent();
    if (grund?.netz !== b) entlasse(b);
  };
  function weg(warten) {
    const m = vor?.netz;
    vor = such = null;
    letzt = '';
    if (!m) return;
    if (warten) zeigt = { m, war: haus()?.mesh, t: performance.now() };
    else {
      raeume(m);
      sicht(true);
    }
  }
  // Das Haus noch einmal, roh und ohne die Öffnung, die gerade am Zeiger hängt. In vier Schritten, einer je Bild, damit
  // nichts stockt: bauen, Raster für die Strahlen, Körper und Fenster, Netz. ganz: alles jetzt
  function unter(ganz) {
    const n = haus();
    if (!n?.mesh || !W.zu.steht(D.it)) return null;
    const key = n.mesh.geometry.id + '|' + (zug ? liste().indexOf(zug) : '');
    if (grund?.key !== key) {
      vergiss();
      const off = liste().filter((z) => z !== zug),
        it = { ...D.it, um: { ...D.it.um, off } };
      if (!off.length) delete it.um.off;
      const w = W.werk({ it, nb: n.nb || [], vb: n.vb });
      if (!w) return null;
      const { g } = w,
        F = ursprung(W, D.it);
      F.y = w.c.y0;
      grund = { key, g, it, F, S: null, st: null, netz: null, da: 0 };
      if (!ganz) return null;
    }
    while (grund.da < 3) {
      const B = grund,
        { g } = B;
      if (!B.da++) vorrat((B.S = szeneVon([flaechen(g)], (x, z) => W.T.h(x, z), B.F, g.out)));
      else if (B.da === 2) {
        B.fen = fenster(g);
        B.K = kaesten(g);
      } else {
        const m = (B.netz = new T.Mesh(g.geometry(), W.mat));
        m.castShadow = m.receiveShadow = true;
        m.userData.bau = true; // lod.js soll sich nicht darum kümmern
        B.aus = [];
      }
      if (!ganz) return B.da < 3 ? null : B;
    }
    return grund;
  }
  const vergiss = () => {
    const m = grund?.netz;
    grund = null;
    if (m && vor?.netz !== m && zeigt?.m !== m) entlasse(m);
  };
  // Kasten je Körper von oben gesehen, damit der Schnitt nur ansieht, was in der Nähe steht
  function kaesten(g) {
    const { K, m } = koerper(g),
      P = g.D[0],
      B = new Float32Array(m * 4);
    for (let k = 0; k < m; k++) {
      let a = 1e9,
        b = -1e9,
        c = 1e9,
        d = -1e9;
      for (let i = K[k * 2] * 12; i < K[k * 2 + 1] * 12; i += 3) {
        a = Math.min(a, P[i]);
        b = Math.max(b, P[i]);
        c = Math.min(c, P[i + 2]);
        d = Math.max(d, P[i + 2]);
      }
      B.set([(a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2], k * 4);
    }
    return { K, m, B };
  }
  const nahe = ({ K, m, B }, s) => {
    const o = new Uint32Array(m * 2),
      [nx, , nz] = s.n,
      R = s.w / 2 + 4.7;
    let j = 0;
    for (let k = 0; k < m; k++)
      if (Math.abs((B[k * 4] - s.p[0]) * nz - (B[k * 4 + 1] - s.p[2]) * nx) < R + B[k * 4 + 2] * Math.abs(nz) + B[k * 4 + 3] * Math.abs(nx)) {
        o[j * 2] = K[k * 2];
        o[j++ * 2 + 1] = K[k * 2 + 1];
      }
    return { K: o, m: j };
  };
  // Zeigt den Schnitt q: im Grundnetz verschwinden die geschnittenen Vierecke aus dem Index, das Neue kommt ins kleine Netz
  function bild(B, q) {
    const I = B.netz.geometry.index,
      a = I.array;
    for (const k of B.aus) {
      const v = k * 4,
        i = k * 6;
      a[i] = a[i + 3] = v;
      a[i + 1] = v + 1;
      a[i + 2] = a[i + 4] = v + 2;
      a[i + 5] = v + 3;
    }
    B.aus.length = 0;
    for (let k = 0; k < q.weg.length; k++) if (q.weg[k]) B.aus.push(k), a.fill(0, k * 6, k * 6 + 6);
    I.needsUpdate = true;
    q.neu.add(q.b);
    const d = q.neu.daten(),
      n = d.n;
    if (!frisch || frisch.userData.platz < n) {
      if (frisch) entlasse(frisch);
      const z = Math.max(3000, Math.ceil(n * 1.4)),
        i = new Uint16Array(z * 6);
      for (let k = 0; k < z; k++) i.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3], k * 6);
      const o = netz({ n: z, P: new Float32Array(z * 12), N: new Int8Array(z * 16), C: new Uint16Array(z * 16), A: new Int16Array(z * 16), I: i, b: d.b });
      frisch = new T.Mesh(o, W.mat);
      frisch.castShadow = frisch.receiveShadow = true;
      frisch.frustumCulled = false; // der Inhalt wandert
      frisch.userData = { bau: true, platz: z };
    }
    const o = frisch.geometry,
      { position, normal, color, aP } = o.attributes;
    position.array.set(d.P);
    normal.array.set(d.N);
    if (color.array.BYTES_PER_ELEMENT === 2) new Uint16Array(color.array.buffer).set(d.C);
    else for (let i = 0; i < d.C.length; i++) color.array[i] = T.DataUtils.fromHalfFloat(d.C[i]);
    aP.array.set(d.A);
    for (const k of [position, normal, color, aP]) {
      k.clearUpdateRanges();
      k.addUpdateRange(0, n * 4 * k.itemSize);
      k.needsUpdate = true;
    }
    o.setDrawRange(0, n * 6);
    o.boundingBox.min.set(d.b[0], d.b[1], d.b[2]);
    o.boundingBox.max.set(d.b[3], d.b[4], d.b[5]);
    if (!B.netz.parent) W.s.add(B.netz);
    if (!frisch.parent) W.s.add(frisch);
  }
  // Mitten der Fenster und Türen: [x, y unten, z]
  function fenster(g) {
    const [P, A, , , V] = g.D,
      o = new Map();
    for (let q = 0; q < g.n; q++) {
      const k = A[q * 16 + 3];
      if (k < 1 || k >= 2 || !V[q]) continue;
      const n = [0, 1, 2].map((i) => A[q * 16 + i].toFixed(2)).join(),
        e = o.get(n) || o.set(n, [A[q * 16], 1e9, A[q * 16 + 2]]).get(n);
      for (let j = 1; j < 12; j += 3) e[1] = Math.min(e[1], P[q * 12 + j]);
    }
    return [...o.values()];
  }
  // Einrasten: Achse und Brüstung vorhandener Fenster, Mitte der Wand
  function rasten(B, z, P, N) {
    const U = [N[2], 0, -N[0]],
      l = [];
    let du = null,
      dv = null;
    for (const [x, y, w] of B.fen) {
      const d = [x - P[0], y - P[1], w - P[2]];
      if (Math.abs(dot([d[0], 0, d[2]], N)) > 0.6) continue;
      const u = dot(d, U);
      if (Math.abs(u) < 0.35 && (du === null || Math.abs(u) < Math.abs(du))) du = u;
      if (Math.abs(u) < 6 && Math.abs(d[1]) < 0.3 && (dv === null || Math.abs(d[1]) < Math.abs(dv))) dv = d[1];
    }
    if (du === null) {
      const rand = (e) => {
          for (let t = 0.3; t < 6; t += 0.3) {
            const h = strahl(B.S, plus(plus([P[0], P[1] + (mass(z).unten ? 1.2 : 0.5), P[2]], U, t * e), N, 0.6), N.map((v) => -v), 1);
            if (!h || dot(h.n, N) < 0.8) return t - 0.15;
          }
          return 9;
        },
        [a, b] = [rand(-1), rand(1)];
      if (a < 9 && b < 9 && Math.abs(b - a) / 2 < 0.4) du = (b - a) / 2;
    }
    if (du !== null) l.push(plus([P[0], P[1] + (dv || 0), P[2]], U, du));
    if (dv) l.push([P[0], P[1] + dv, P[2]]);
    return l;
  }
  // Kein Ausgang mitten ins Haus nebenan
  const offen = (s) => !s.durch || [0.9, -s.D - 0.9].every((w) => !W.items.some((o) => o !== D.it && FOOT[o.t] === 1 && inside(o, s.p[0] + s.n[0] * w, s.p[2] + s.n[2] * w, 0.1)));
  const strahlVon = (e) => {
    const r = c.inp.aim(e).ray;
    return [r.origin.toArray(), r.direction.toArray()];
  };
  // jetzt: beim Klick, da wird nichts auf später verschoben
  function zeige(e, jetzt) {
    const z = zug || muster;
    if (!z) return;
    // das neue Haus ist noch unterwegs, bis dahin bleibt die alte Vorschau stehen
    if (zeigt && !jetzt) return;
    const j = [e.clientX, e.clientY, JSON.stringify(z), haus()?.mesh?.geometry.id, c.inp.snapping(), cam.position.x.toFixed(2), cam.position.y.toFixed(2), cam.position.z.toFixed(2)].join('|');
    // nie viel mehr als die halbe Zeit für die Vorschau
    if (!jetzt && ((letzt === j && !such) || performance.now() - bauT < kosten)) return;
    const t0 = performance.now(),
      B = unter(jetzt);
    let s = null;
    if (!B) letzt = '';
    else {
      if (jetzt) such = null;
      if (!such) {
        letzt = j;
        const [o, d] = strahlVon(e),
          h = strahl(B.S, o, d, 300);
        woran.g = '';
        if (h && Math.abs(h.n[1]) < 0.35) {
          const N = [h.n[0], 0, h.n[2]],
            l = hyp(N[0], N[2]);
          N[0] /= l;
          N[2] /= l;
          const P = plus(o, d, h.t),
            ms = mass(z);
          P[1] -= ms.unten ? 0 : ms.h / 2;
          for (const p of [...(c.inp.snapping() ? rasten(B, z, P, N) : []), P]) if ((s = passt(B.S, z, p, N))) break;
          if (s && !offen(s)) (s = null), (woran.g = 'drueben');
          else if (!s) such = { B, z, w: woran.g || 'platz', l: sucht(B.S, z, P, N, 2.6, 9, 0.65) };
        } else woran.g = h ? 'platz' : '';
      }
      if (such) {
        if (such.B !== B || such.z !== z) return void ((such = null), (letzt = ''));
        let r;
        do r = such.l.next();
        while (!r.done && (jetzt || performance.now() - t0 < 6));
        if (r.done) {
          s = r.value && offen(r.value) ? r.value : null;
          woran.g = such.w;
          such = null;
        }
      }
      if (!such) steht(B, z, s, e);
    }
    bauT = performance.now();
    D.loch.kosten = kosten = bauT - t0;
    D.loch.schritt = (D.loch.schritt || 0) + 1;
  }
  function steht(B, z, s, e) {
    if (!s) {
      const nein = woran.g,
        j = letzt;
      weg();
      vor = { nein };
      letzt = j;
    } else {
      const key = JSON.stringify([s.p, s.n, s.w, s.h, z, B.key]);
      if (vor?.key !== key) {
        B.st ??= stoff(B.g, B.it, s);
        s.nah = nahe(B.K, s);
        bild(B, schnitt(B.g, B.it, z, s, B.st, true));
        vor = { key, netz: B.netz, s, z, F: B.F };
        sicht(false);
      }
    }
    vor.nein ? c.inp.dim(WARUM[vor.nein], e) : c.inp.dim(null);
  }
  const setze = (e) => {
    if (zeigt) fertig(); // der nächste Klick wartet nicht auf das neue Haus
    zeige(e, true);
    if (!vor?.s) {
      if (vor?.nein) snd.clack(1, 0.5);
      return false;
    }
    const n = merken(vor.F, zug || muster, vor.s),
      war = zug;
    if (n.g === 1) delete n.g;
    if (!n.v) delete n.v;
    if (liste().some((o) => o !== war && doppelt(o, n))) return snd.clack(1, 0.5), false; // steht schon da
    c.mark();
    const off = war ? liste().map((o) => (o === war ? n : o)) : [...liste(), n];
    staub({ ...vor.s.f, r: vor.s.f.r, w: vor.s.w, h: vor.s.h });
    weg(true);
    ruht = [e.clientX, e.clientY];
    zug = null;
    setz(off);
    snd.clack(war ? 3 : 5, 0.8);
    if (!war) snd.perle(523.3 * 2 ** ([0, 2, 4, 7, 9][off.length % 5] / 12));
    c.save();
    if (war) sel = n;
    else muster.s = zahl();
    c.selUI();
    return true;
  };
  // Öffnung unter dem Zeiger
  const bei = (e) => {
    const [o, d] = strahlVon(e);
    let b = null;
    for (const l of loecher()) {
      const n = l.n;
      for (const [x, y, z, s] of [[l.x, l.y, l.z, 1], ...(l.durch ? [[l.x - n[0] * l.D, l.y - l.st * l.D, l.z - n[2] * l.D, -1]] : [])]) {
        const k = dot(d, n) * s;
        if (k > -0.05) continue;
        const t = (dot([x - o[0], 0, z - o[2]], n) * s) / k,
          p = plus(o, d, t),
          u = (p[0] - x) * n[2] - (p[2] - z) * n[0];
        if (t > 0 && (!b || t < b.t) && Math.abs(u) < l.w / 2 + 0.1 && p[1] > y - 0.1 && p[1] < y + l.h + 0.1) b = { t, z: liste()[l.i] };
      }
    }
    if (!b?.z) return null;
    const m = haus()?.mesh,
      h = m?.visible && c.inp.aim(e).intersectObject(m, false)[0];
    return h && h.distance < b.t - 0.5 ? null : b.z;
  };
  D.lochBei = bei;
  // ---------- Zeiger ----------
  D.druck = (e, touch) => {
    if (wahl && touch) return { kind: 'zutat', finger: 1, loch: 1 };
    if (wahl) return { cam: 'orb', x: e.clientX, y: e.clientY, m: 0, click: 'teil', dead: 5 };
    if (!alt.teilBei(e) && D.sel === null && !alt.passt()) {
      const z = bei(e);
      if (z && (mein || z === sel || !zubehoer())) return { kind: 'zutat', loch: 1, z, x: e.clientX, y: e.clientY, dead: touch ? 10 : 5 };
    }
    return alt.druck(e, touch);
  };
  const zubehoer = () => el.querySelector('.tl [aria-pressed="true"]') && !wahl; // ein anderes Teil hängt am Zeiger
  D.zieh = (e, a) => {
    if (!a.loch) return alt.zieh(e, a);
    if (!a.z || a.on || hyp(e.clientX - a.x, e.clientY - a.y) < a.dead) return;
    a.on = true;
    waehle(null);
    zug = a.z;
  };
  D.los = (e, a) => {
    if (!a.loch) return alt.los(e, a);
    c.inp.dim(null);
    if (a.finger) {
      setze(e);
      if (vor) weg();
      return;
    }
    if (!a.on) return waehle(sel === a.z ? null : a.z);
    const z = zug;
    if (!setze(e)) {
      weg();
      zug = null;
      waehle(z);
    }
  };
  D.tipp = (e) => {
    if (wahl) return setze(e);
    if (sel) return waehle(null);
    return alt.tipp(e);
  };
  D.rechts = () => {
    const z = sel || muster;
    if (!z) return alt.rechts();
    art(((z.v || 0) + 1) % LOCH.get(z.k).arten.length);
  };
  D.rad = (d, e) => {
    if (!aktiv()) return alt.rad(d, e);
    if (zug || (sel ? ueber !== sel : !vor?.s)) return false;
    const z = sel || muster,
      [a, b] = LOCH.get(z.k).gr,
      g = Math.round(clamp((z.g || 1) + d * 0.05, a, b) * 100) / 100;
    if (g === (z.g || 1)) return true;
    if (sel) {
      if (!radT) c.mark();
      clearTimeout(radT);
      radT = setTimeout(radEnde, 450);
      ueber = tausche({ g });
    } else muster.g = g;
    c.selUI();
    snd.clack(1, 0.8 + g * 0.5);
    return true;
  };
  const radEnde = () => {
    clearTimeout(radT);
    if (radT) c.save();
    radT = 0;
  };
  D.ende = () => (radEnde(), alt.ende());
  D.ab = () => {
    radEnde();
    zug = null;
    if (vor) weg();
    alt.ab();
  };
  D.taste = (k, e) => {
    if (!aktiv() || (/^(w|a|s|d|q|e|arrow.*)$/.test(k) && !e.ctrlKey && !e.metaKey)) {
      if (/^[1-9]$/.test(k)) (mein = false), nimm(null);
      return alt.taste(k, e);
    }
    if (e.ctrlKey || e.metaKey) {
      if (k !== 'd') return false;
      e.preventDefault();
      if (!e.repeat) kopie();
      return true;
    }
    if (e.repeat) return true;
    if (k === 'escape') {
      if (c.inp.act?.kind) c.inp.cancel();
      else if (wahl) nimm(null);
      else waehle(null);
    } else if (k === 'v') D.rechts();
    else if (k === 'delete' || k === 'backspace') entferne();
    else if (k === 'r') sel ? aendere({ s: zahl() }) : (muster.s = zahl());
    else if (k === '+' || k === '-') {
      const z = sel || muster,
        [a, b] = LOCH.get(z.k).gr,
        g = Math.round(clamp((z.g || 1) + (k === '+' ? 0.1 : -0.1), a, b) * 100) / 100;
      sel ? aendere({ g }) : (muster.g = g);
    } else if (/^[1-9]$/.test(k)) (mein = false), nimm(null), alt.taste(k, e);
    else return !'hmg'.includes(k);
    return true;
  };
  // ---------- Betreten, verlassen, Schritte ----------
  D.open = (it, p) => {
    mein = false;
    wahl = muster = sel = zug = ueber = null;
    alt.open(it, p);
  };
  D.close = () => {
    if (D.on) {
      nimm(null);
      zug = ueber = null;
      vergiss();
      mein = false;
    }
    alt.close();
  };
  D.nach = () => {
    const j = sel && JSON.stringify(sel);
    weg();
    zug = ueber = null;
    sel = (j && D.on && liste(W.items.includes(D.it) ? D.it : null).find((z) => JSON.stringify(z) === j)) || null;
    alt.nach();
  };
  D.passt = () => (wahl ? !!vor?.s && wahl.k : alt.passt());
  D.tick = (dt, once) => {
    alt.tick(dt, once);
    // die Vorschau bleibt stehen, bis das neue Haus fertig ist
    if (zeigt && (haus()?.mesh !== zeigt.war || performance.now() - zeigt.t > 4000)) fertig();
    else if (vor?.netz || zeigt) sicht(false);
    // gleich wieder bereit sein, bevor sich der Zeiger rührt
    else if (D.on && mein && grund?.da !== 3) unter();
  };
  const fertig = () => {
    const { m } = zeigt;
    zeigt = null;
    raeume(m);
    if (!vor?.netz) sicht(true);
  };
  D.male = (ov) => {
    const e = c.inp.ptr,
      a = c.inp.act,
      zieht = a?.loch && (a.finger || a.on);
    if (!aktiv() && !zieht) {
      const r = alt.male(ov);
      if (r !== 'default' || a || !e || e.pointerType === 'touch') return (ueber = null), r;
      ueber = bei(e);
      if (ueber) rahmen(ov, 'over', ueber);
      return ueber ? 'grab' : r;
    }
    if (ruht && e && (zieht || hyp(e.clientX - ruht[0], e.clientY - ruht[1]) > 14)) ruht = null;
    if (e && !ruht && (zieht || (wahl && !a && e.pointerType !== 'touch'))) zeige(e);
    else if (vor && !a) weg();
    if (sel && e && !a) ueber = bei(e);
    for (const z of new Set([ueber, sel])) if (z && !zug) rahmen(ov, z === sel ? 'sel' : 'over', z);
    if (zug) return 'grabbing';
    return wahl ? (vor?.nein ? 'not-allowed' : 'copy') : ueber ? 'grab' : 'default';
  };
  const rahmen = (ov, art, z) => {
    const l = da(z);
    if (!l) return;
    const o = [];
    for (const u of [-l.w / 2 - 0.2, l.w / 2 + 0.2]) for (const v of [0, l.h + 0.25]) for (const w of [0, 0.2]) o.push([l.x + u * l.n[2] + w * l.n[0], l.y + v, l.z - u * l.n[0] + w * l.n[2]]);
    ov.huelle(art, o);
  };
}
