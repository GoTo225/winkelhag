// Erste Schritte: kleine Aufgaben, die merken, wenn sie erledigt sind
import { inside, hyp } from './util.js';
import { streetAt } from './snap.js';
const $ = (s) => document.querySelector(s);
export function guide(c) {
  const { W, E, store } = c,
    el = $('#guide');
  let i = -1,
    tick = 0,
    known = new Map(),
    done = false;
  const touch = () => document.body.classList.contains('touch');
  // Was seit Beginn des Schritts neu ist oder sich geändert hat
  const fresh = () => W.items.filter((o) => known.get(o.id) !== JSON.stringify(o));
  const through = () => W.paths.some((p) => W.items.some((h) => h.t === 'house' && p.pts.some((q) => inside(h, q.x, q.z, -0.8))));
  const tool = (id) => `#bar button[data-i="${c.TOOLS.findIndex((t) => t.id === id)}"]`;
  const STEPS = [
    {
      t: 'Zieh einen Weg',
      p: () => `Nimm unten „Wege“ und zieh mit ${touch() ? 'dem Finger' : 'gedrückter Maustaste'} über die Wiese.`,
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
    if (s) $(s)?.classList.add('look');
  };
  const draw = () => {
    const s = STEPS[i];
    el.hidden = !s;
    c.layout();
    if (!s) return mark(null);
    el.innerHTML = `<small>${s.end ? 'Erste Schritte' : `Schritt ${i + 1} von ${STEPS.length - 1}`}</small><b>${s.t}</b><p>${s.p()}</p><div class="dots" aria-hidden="true">${STEPS.slice(0, -1)
      .map((_, k) => `<i${k < i || done ? ' class="on"' : ''}></i>`)
      .join('')}</div><button data-a="${s.end ? 'end' : 'next'}">${s.end ? 'Losbauen' : 'Weiter'}</button>${s.end ? '' : '<button data-a="end">Überspringen</button>'}`;
    c.layout();
  };
  const go = (n) => {
    i = n;
    done = false;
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
  el.onclick = (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'end') stop();
    if (a === 'next') go(i + 1);
  };
  return {
    start() {
      clearInterval(tick);
      tick = setInterval(check, 350);
      go(0);
    },
    stop,
    get on() {
      return i >= 0;
    },
    seen: () => !!store.get('guide'),
  };
}
