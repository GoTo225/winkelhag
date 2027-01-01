// Erste Schritte: kleine Aufgaben, die merken, wenn sie erledigt sind
import { inside, hyp, half } from './util.js';
import { MEHR, FACH, PLAY } from './mass.js';
import { WL } from './shade.js';
import { streetAt } from './snap.js';
import { txt } from './sprache.js';
import { seit, STAND } from './neues.js';
import { VERSION } from './version.js';
const $ = (s) => document.querySelector(s);
export function guide(c) {
  const { W, E, store } = c,
    el = $('#guide');
  let i = -1,
    tick = 0,
    known = new Map(),
    seen = null,
    done = false;
  const touch = () => document.body.classList.contains('touch');
  // Was seit Beginn des Schritts neu ist oder sich geändert hat
  const fresh = () => W.items.filter((o) => known.get(o.id) !== JSON.stringify(o));
  const through = () => W.paths.some((p) => W.items.some((h) => h.t === 'house' && p.pts.some((q) => inside(h, q.x, q.z, -0.8))));
  const tool = (id) => `#bar button[data-i="${c.TOOLS.findIndex((t) => t.id === id)}"]`;
  const STEPS = [
    {
      t: 'Zieh einen Weg',
      p: () => (touch() ? 'Nimm unten „Wege“ und zieh mit dem Finger über die Wiese.' : 'Nimm unten „Wege“ und zieh mit gedrückter Maustaste über die Wiese.'),
      at: () => tool('weg'),
      ok: () => fresh().some((o) => o.t === 'path' && o.pts.length > 1),
    },
    {
      t: 'Bau ein Haus an den Weg',
      p: () => 'Nimm „Häuser“ und setz eins neben den Weg. Es dreht sich von selbst zur Straße.',
      at: () => tool('haus'),
      ok: () => fresh().some((o) => o.w && o.t !== 'field' && (streetAt(W, o, 4 + o.d / 2 + 1)?.d ?? 99) < 4 + o.d / 2),
    },
    {
      t: 'Zieh eine ganze Häuserzeile',
      p: () => 'Nimm bei „Häuser“ die „Fachwerkzeile“ und zieh am Weg entlang. Zurückziehen macht sie wieder kürzer.',
      at: () => (c.tool() === 'haus' ? '#sub button[data-i="7"]' : tool('haus')),
      ok: () => fresh().filter((o) => o.t === 'house').length > 2,
    },
    {
      t: 'Zieh einen Weg durch das Haus',
      p: () => 'Fang vor dem Haus an und hör dahinter auf. Schau, was mit dem Haus passiert.',
      at: () => tool('weg'),
      ok: () => fresh().some((o) => o.t === 'path' || o.t === 'house') && through(),
    },
    {
      t: 'Lass es Abend werden',
      p: () => 'Schieb die Uhr oben rechts auf 21 Uhr. Dann gehen die Lichter an.',
      at: () => (getComputedStyle($('#b-env')).display !== 'none' && !document.body.classList.contains('env') ? '#b-env' : '#time'),
      ok: () => E.t >= 19.5 || E.t < 5,
    },
    { t: 'Das war schon alles', p: () => 'Mauern bekommen Tore, Flüsse bekommen Brücken. Probier einfach aus. Mehr steht in der Hilfe.', at: () => null, end: true },
  ];
  const mark = (s) => {
    document.querySelectorAll('.look').forEach((e) => e.classList.remove('look'));
    const e = s && $(s);
    if (!e) return;
    e.classList.add('look');
    if (e !== seen) e.scrollIntoView({ inline: 'center', block: 'nearest' }); // auf dem Telefon rollt die Leiste
    seen = e;
  };
  const draw = () => {
    const s = STEPS[i];
    el.hidden = !s;
    c.layout();
    if (!s) return mark(null);
    el.innerHTML = `<small>${s.end ? txt('Erste Schritte') : txt('Schritt {i} von {n}', { i: i + 1, n: STEPS.length - 1 })}</small><b>${txt(s.t)}</b><p>${txt(s.p())}</p><div class="dots" aria-hidden="true">${STEPS.slice(0, -1)
      .map((_, k) => `<i${k < i || done ? ' class="on"' : ''}></i>`)
      .join('')}</div><button data-a="${s.end ? 'end' : 'next'}">${txt(s.end ? 'Losbauen' : 'Weiter')}</button>${s.end ? '' : `<button data-a="end">${txt('Überspringen')}</button>`}`;
    c.layout();
  };
  // Ansicht über eine freie Wiese setzen, sonst fehlt der Platz zum Üben
  const meadow = () => {
    const room = (x, z) => {
      let d = PLAY - hyp(x, z);
      for (const o of W.items) {
        if (o.pts) for (const p of o.pts) d = Math.min(d, hyp(p[0] - x, p[1] - z) - (o.w || 1) / 2);
        else if (o.t !== 'flower') d = Math.min(d, hyp(o.x - x, o.z - z) - (o.w ? Math.max(...half(o)) : 0) + (o.t === 'tree' ? 5 : 0));
      }
      for (const [u, v] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) if (W.T.h(x + u, z + v) < WL + 0.1) d = Math.min(d, 1);
      return d;
    };
    if (room(c.goal.x, c.goal.z) > 9) return;
    let b = { d: 0 };
    const M = 48 + MEHR;
    for (let x = -M; x <= M; x += 4 * FACH)
      for (let z = -M; z <= M; z += 4 * FACH) {
        const d = Math.min(12, room(x, z)) - hyp(x, z) * 0.02;
        if (d > b.d) b = { d, x, z };
      }
    // vom Dorfrand aus zur Mitte schauen
    if (b.d) Object.assign(c.goal, { x: b.x, z: b.z, d: 44, e: 0.72, a: Math.atan2(b.x, b.z) });
  };
  const go = (n) => {
    i = n;
    done = false;
    seen = null;
    known = new Map(W.items.map((o) => [o.id, JSON.stringify(o)]));
    draw();
  };
  const stop = () => {
    clearInterval(tick);
    i = -1;
    store.set('guide', 1);
    draw();
  };
  const check = () => {
    const s = STEPS[i];
    if (!s || done) return;
    mark(s.at());
    if (s.end || c.busy() || !s.ok()) return;
    done = true;
    c.snd.clack(5, 1.4);
    el.classList.add('good');
    draw();
    setTimeout(() => {
      el.classList.remove('good');
      if (i >= 0) go(i + 1);
    }, 900);
  };
  let mehr = null; // Knopf auf der Karte mit Neuigkeiten
  el.onclick = (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'mehr' || a === 'gut') {
      el.hidden = true;
      c.layout();
      store.set('neues', STAND);
      if (a === 'mehr') mehr();
    }
    if (a === 'end') stop();
    if (a === 'next') go(i + 1);
  };
  return {
    // Nach einem Update: die Neuigkeiten auf einer Karte, bis sie jemand wegklickt. false, wenn es nichts Neues gibt
    neues(zeig) {
      const l = seit(store.get('neues')),
        [n] = l;
      if (!n) return false;
      mehr = zeig;
      el.innerHTML = `<small>Winkelhag ${n.v === 'neu' ? VERSION : n.v}</small><b>${txt('Das ist neu')}</b><ul>${n.l.map(([t, p]) => `<li><strong>${txt(t)}</strong> ${txt(p)}</li>`).join('')}</ul><button data-a="gut">${txt('Alles klar')}</button><button data-a="mehr">${txt('Mehr Neues')}</button>`;
      el.hidden = false;
      c.layout();
      return true;
    },
    // wer neu anfängt, kennt nichts Altes
    frisch: () => store.set('neues', STAND),
    start() {
      clearInterval(tick);
      tick = setInterval(check, 350);
      c.hint('');
      meadow();
      go(0);
    },
    stop,
    get on() {
      return i >= 0;
    },
    seen: () => !!store.get('guide'),
  };
}
