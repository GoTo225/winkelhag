// Eigene Umbauten im Detailmodus: die Karte mit dem Namen des Gebäudes in der Leiste und ihr Feld rechts.
// Ein Klick baut um, ein zweiter nimmt es zurück. Ruht die Maus auf einem Bild, steht der Umbau zur Probe schon da.
import { liste, wert } from './umbau-art.js';
import { txt } from './sprache.js';
import { buildAny } from './world.js';
const SEITEN = ['Von selbst', 'Vorn', 'Rechts', 'Hinten', 'Links'];
export function umbauLeiste(D, c, el) {
  const { W, snd } = c,
    bilder = new Map(); // Haus samt Umbau -> { it, img }
  let k = null, // gewählter Umbau
    zur = null, // Probe: { k, um: was vorher galt }
    uhr = 0,
    stand = '',
    blick = ''; // Umbau, zu dem die Kamera noch schwenken soll
  const it = () => D.it,
    da = () => (D.it ? liste(D.it) : []),
    // was angeboten wird: das Passende und was schon da ist
    bietet = () => da().filter((e) => e.k in ei() || (!e.alt && (!e.wenn || e.wenn(D.it)))),
    ei = () => D.it?.um?.ei || {},
    eintrag = (q) => da().find((e) => e.k === q);
  const setze = (um) => {
      if (um && Object.keys(um).length) it().um = um;
      else delete it().um;
      W.sanft = true;
      W.sync(it());
      W.sanft = false;
    },
    mit = (q, w) => {
      const { [q]: _, ...rest } = ei(),
        n = w === null ? rest : q in ei() ? { ...ei(), [q]: w } : { ...rest, [q]: w },
        { ei: __, ...um } = it().um || {};
      return Object.keys(n).length ? { ...um, ei: n } : um;
    };
  // Probe beenden, ohne Schritt. still: gleich folgt der echte Umbau, dann lohnt kein Neubau dazwischen
  const ab = (still) => {
    clearTimeout(uhr);
    if (!zur) return;
    const { um } = zur;
    zur = null;
    if (!it()) return;
    if (still) um ? (it().um = um) : delete it().um;
    else {
      setze(um);
      c.save();
    }
  };
  const baue = (q, w) => {
    ab(true);
    c.mark();
    setze(mit(q, w));
    c.save();
    snd.clack(w === null ? 4 : 5, w === null ? 0.5 : 1);
    if (w !== null) snd.perle(587.3);
    blick = w === null ? '' : q;
    U.neu();
    c.selUI();
  };
  // Woran man den Umbau zeigt: das Haus für sich auf ebener Wiese, bei Ganzen aus Teilen das Stück, das er trifft
  const muster = (e) => {
    const { id, x, z, zu, um, ...o } = it();
    let q = { ...o, um: { ei: { [e.k]: 1 } } };
    if (e.an) {
      const p = [...W.virt.values()].find((p) => p.of === id && e.an(p));
      if (!p) return null;
      q = { ...p, zu: undefined, um: { ei: { [e.k]: 1 }, von: o.t } };
      for (const n of ['id', 'of', 'hid', 'gm', 'an', 'J']) delete q[n];
    }
    if (q.pts) {
      const m = q.pts[q.pts.length >> 1];
      q.pts = q.pts.map(([a, b]) => [a - m[0], b - m[1]]).filter(([a, b]) => Math.hypot(a, b) < 14);
      if (q.pts.length < 2) return null;
    }
    return { ...q, x: 0, z: 0, id: 1, rot: 0 };
  };
  const bildVon = (e) => {
    const m = muster(e);
    if (!m) return null;
    const s = JSON.stringify(m);
    let b = bilder.get(s);
    if (!b) {
      bilder.set(s, (b = { name: e.name, it: m, u: e.k, bild: (f) => buildAny(m, f) }));
      if (bilder.size > 80) bilder.delete(bilder.keys().next().value);
    }
    return b;
  };
  // Auf dem Bild hat er keinen Platz gefunden: an diesem Haus ginge er wohl auch nicht
  const eng = (e) => !!bildVon(e)?.eng && !(e.k in ei()),
    ENG = 'Dafür ist an diesem Gebäude wohl kein Platz.';
  const kachel = (e) => {
    const b = bildVon(e);
    return b?.img ? `<img src="${b.img}" alt="">` : '<span class="ic"></span>';
  };
  const U = {
    offen: false, // ist die Karte gerade zu sehen?
    da: () => bietet().length > 0,
    gewaehlt: () => (U.offen ? k : null),
    karte: () =>
      bietet().map((e) => `<button data-u="${e.k}" aria-pressed="${e.k in ei()}"${eng(e) ? ` title="${txt(ENG)}"` : ''} class="${e.k === k ? 'an ' : ''}${eng(e) ? 'eng' : ''}">${kachel(e)}<span>${txt(e.name, null, 'Umbau')}</span></button>`),
    // nächstes Bild, das noch fehlt, für thumbs() in main.js
    fehlt() {
      if (!D.on || !U.offen) return null;
      for (const e of bietet()) {
        const b = bildVon(e);
        if (b && !b.img && !b.los) return (b.los = true), b;
      }
      return null;
    },
    zeig(b) {
      const q = U.offen && b.img && el.querySelector(`[data-u="${b.u}"] .ic`);
      if (!q || bildVon(eintrag(b.u)) !== b) return;
      if (b.eng && !(b.u in ei())) Object.assign(q.closest('button'), { title: txt(ENG) }).classList.add('eng');
      q.outerHTML = `<img src="${b.img}" alt="">`;
    },
    neu() {
      el.querySelectorAll('[data-u]').forEach((b) => (b.setAttribute('aria-pressed', b.dataset.u in ei()), b.classList.toggle('an', b.dataset.u === k)));
    },
    waehle(q) {
      k = q;
      U.neu();
    },
    klick(q) {
      if (!eintrag(q)) return;
      if (zur?.k === q || !(q in ei())) {
        k = q;
        baue(q, 1);
      } else if (k !== q) {
        k = q;
        U.neu();
        c.selUI();
        snd.clack(2, 1.2);
      } else U.weg();
    },
    weg() {
      const q = k;
      if (!q || !(q in ei())) return false;
      k = null;
      baue(q, null);
      return true;
    },
    // Welche Umbauten finden gerade keinen Platz?
    nein() {
      const id = D.it?.id,
        l = [W.M.get(id), ...[...W.virt.values()].filter((p) => p.of === id && p.um).map((p) => W.M.get(p.id))].map((m) => m?.out.um).filter(Boolean),
        ok = new Set(l.flatMap((u) => u.ok));
      // Bei Ganzen kann das Teil fehlen, an das er gehört, etwa das Tor einer Mauer
      return new Set([...l.flatMap((u) => u.nein), ...da().filter((e) => e.an && e.k in ei() && ![...W.virt.values()].some((p) => p.of === id && e.an(p))).map((e) => e.k)].filter((q) => !ok.has(q)));
    },
    // Feld rechts
    panel(btn) {
      const e = eintrag(k);
      if (!e || !(k in ei())) return null;
      const { a, wo } = wert(ei()[k]),
        o = [];
      if (e.arten.length > 1) o.push(`<div><small>${txt('Art', null, 'Titel')}</small><div class="g">${e.arten.map(([n], i) => `<button data-uv="${i}" aria-pressed="${a === i}">${txt(n, null, 'Umbau')}</button>`).join('')}</div></div>`);
      if (e.seite && !e.an) o.push(`<div><small>${txt('Seite', null, 'Titel')}</small><div class="g">${SEITEN.map((n, i) => `<button data-us="${i}" aria-pressed="${wo === i}">${txt(n, null, 'Umbau')}</button>`).join('')}</div></div>`);
      if (U.nein().has(k)) o.push(`<small>${txt(wo ? 'An dieser Seite ist kein Platz dafür. Probier eine andere.' : 'Dafür ist hier gerade kein Platz. Er kommt von selbst, sobald es passt.')}</small>`);
      return { name: txt(e.name, null, 'Umbau'), html: `<div class="opts">${o.join('')}</div><div class="act">${btn('uweg', 'del', 'Weg', 'Umbau zurücknehmen (Entf)')}</div>` };
    },
    chip(b) {
      if (b.dataset.d === 'uweg') return U.weg(), true;
      const { a, wo } = wert(ei()[k]),
        [n, s] = b.dataset.uv !== undefined ? [+b.dataset.uv, wo] : b.dataset.us !== undefined ? [a, +b.dataset.us] : [];
      if (n === undefined) return false;
      if (n !== a || s !== wo) baue(k, s ? [n + 1, s] : n + 1);
      return true;
    },
    ab,
    // Nach dem Bau weiß man erst, ob Platz war
    tick() {
      if (blick && !W.queue.length) {
        const id = D.it?.id,
          b = [W.M.get(id), ...[...W.virt.values()].filter((p) => p.of === id && p.um).map((p) => W.M.get(p.id))].map((m) => m?.out.um?.wo[blick]).find(Boolean);
        if (b) {
          // Steht der Umbau auf der abgewandten Seite, geht der Blick herum
          const [x, z] = [(b[0] + b[3]) / 2 - D.mitte[0], (b[2] + b[5]) / 2 - D.mitte[1]],
            d = Math.atan2(Math.sin(Math.atan2(x, z) - c.view.a), Math.cos(Math.atan2(x, z) - c.view.a));
          if (Math.hypot(x, z) > 1 && Math.abs(d) > 0.9) c.goal.a = c.view.a + d - Math.sign(d) * 0.5;
        }
        blick = '';
      }
      const s = k && U.offen ? k + U.nein().has(k) : '';
      if (s === stand) return;
      stand = s;
      if (s) c.selUI();
    },
    zu() {
      ab();
      blick = '';
      k = null;
      U.offen = false;
    },
  };
  el.addEventListener('pointerover', (e) => {
    const b = e.target.closest('[data-u]'),
      q = b?.dataset.u;
    if (e.pointerType === 'touch' || q === zur?.k) return;
    ab();
    if (!q || q in ei()) return;
    uhr = setTimeout(() => {
      if (!D.on || q in ei() || c.busy()) return;
      zur = { k: q, um: it().um };
      setze(mit(q, 1));
    }, 260);
  });
  el.addEventListener('pointerleave', () => ab());
  // Tasten wie Rückgängig dürfen die Probe nie als Schritt sehen
  addEventListener('keydown', () => ab(), true);
  return U;
}
