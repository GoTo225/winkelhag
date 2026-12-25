// Der Zauber beim Bauen: Funken unter der Maus, Töne, die mit dem Bau steigen, ein Glanz am Ende.
// Und die Geisterhand: sie macht jedes neue Werkzeug einmal vor.
import { WL } from './shade.js';
import { hyp, clamp, sample } from './util.js';
import { seaAt } from './sea.js';
// fünf Töne über drei Oktaven, klingt in jeder Reihenfolge gut
const SCALE = [0, 2, 4, 7, 9].flatMap((_, i, a) => a.map((n) => n + i * 12)).slice(0, 15),
  ton = (i) => 261.6 * 2 ** (SCALE[clamp(i, 0, 14)] / 12),
  long = (pts) => pts.reduce((s, p, i) => (i ? s + hyp(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
// Wie weit ist der Bau? 0 bis etwa 14
const grow = (a) => {
  const it = a.it || a.road;
  if (a.my?.size) return a.my.size;
  if (!it) return 0;
  if (it.pts) return long(it.pts) / 5;
  return (it.r ? it.r * 1.4 : ((it.w || 0) + (it.d || 0)) / 3) + Math.abs(it.h || 0);
};
const OFF = { arm: 1, del: 1, move: 1, land: 1, spray: 1 };
export function magic({ W, ter, life, snd, inp, cur, view }) {
  const fx = life.fx,
    R = Math.random;
  let last = null,
    n = 0,
    p0 = null,
    left = 0;
  const big = () => clamp(view.d / 26, 1, 3); // von weit oben sonst nicht zu sehen
  const y = (x, z) => Math.max(ter.h(x, z), WL);
  // Glanz läuft einmal über das fertige Stück
  const shine = (a) => {
    const it = a.it || a.road;
    if (!it || !W.get(it.id)) return;
    if (it.t === 'sea') {
      // die Flut kommt: Gischt springt die ganze Küste entlang
      const l = sample(it.pts, 1.2);
      l.forEach((q, i) => {
        const x = q.x + (R() - 0.5) * 3,
          z = q.z + (R() - 0.5) * 3,
          w = 0.25 + i * 0.016;
        if (seaAt(x, z) > -1 && R() < 0.55) fx.splash(x, z, 3, w);
        if (R() < 0.6) fx.star(x, WL + 0.3 + R(), z, w + R() * 0.5, 0.17 * big());
      });
    } else if (it.pts) sample(it.pts, 0.9).forEach((q, i) => R() < 0.7 && fx.star(q.x + (R() - 0.5) * (it.w || 1), y(q.x, q.z) + 0.2 + R() * (it.h || 0.6), q.z + (R() - 0.5) * (it.w || 1), i * 0.018, 0.16 * big()));
    else if (it.r)
      for (let i = 0; i < 40; i++) {
        const g = (i / 40) * 6.283,
          x = it.x + Math.cos(g) * it.r,
          z = it.z + Math.sin(g) * it.r;
        fx.star(x, y(x, z) + 0.2, z, i * 0.014, 0.16 * big());
      }
    snd.glanz?.(clamp(Math.round(n), 2, 8), it.t === 'sea' || it.t === 'river' || it.t === 'lake');
  };
  const hand = makeHand(cur, inp);
  return {
    tick(dt) {
      const a = inp.act,
        on = a && a.on && !a.cam && !OFF[a.kind];
      hand.tick(a);
      if (last && last !== a) {
        shine(last);
        last = null;
      }
      if (!on) return;
      if (!last) {
        n = left = 0;
        p0 = null;
      }
      last = a;
      const g = grow(a) | 0;
      if (g !== n) {
        if (Math.abs(g - n) < 3 || !n) snd.perle?.(ton(g), g > n ? 0.05 : 0.028);
        n = g;
      }
      const p = inp.ptr && inp.ground(inp.ptr);
      if (!p) return;
      // Funken folgen der Maus, je schneller desto mehr
      if (p0) left = Math.min(6, left + hyp(p.x - p0.x, p.z - p0.z) * 2.4);
      p0 = { x: p.x, z: p.z };
      for (; left >= 1; left--) fx.star(p.x + (R() - 0.5) * 1.1, y(p.x, p.z) + 0.15 + R() * 0.7, p.z + (R() - 0.5) * 1.1, R() * 0.12, 0.14 * big());
    },
    hand,
  };
}
// ---------- Geisterhand ----------
// Bahn je Werkzeug in Bildpunkten um die Mitte
const WEG = {
  line: 'M-150 26C-90-34-30 46 40 0S120-20 150 10',
  box: 'M-80-50L80 50',
  row: 'M-150 10C-60-30 60 40 150-6',
  round: 'M0 0L74 30',
  lake: 'M0 0L90 30',
  hill: 'M0 50L0-60',
  bridge: 'M-90 0L90 0',
  spot: null,
  land: null,
  spray: null,
};
const HAND = '<path d="M9 21c-2-3-5-6-5-8 0-1 2-1.500 3 0l2 2V5c0-2 3-2 3 0v6l6 1.500c2 .5 2.500 2 2 4L19 21z"/>';
function makeHand(cur, inp) {
  let seen = {},
    kind = null,
    t0 = 0,
    el = null;
  try {
    seen = JSON.parse(localStorage.getItem('winkelhag.hand')) || {};
  } catch {}
  const off = () => {
    el?.remove();
    el = null;
  };
  return {
    // Werkzeug gewählt: einmal vormachen
    show(t) {
      off();
      kind = t && (t.demo ? t.name : t.kind);
      const d = t?.demo || (t && WEG[t.kind] === undefined ? WEG.line : WEG[t?.kind]);
      if (!d || seen[kind] || document.body.classList.contains('touch')) return;
      t0 = performance.now();
      el = document.createElement('div');
      el.id = 'hand';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = `<svg viewBox="-190 -110 380 220"><path class="a" pathLength="100" d="${d}"/><g style="offset-path:path('${d}')"><circle r="13"/><g transform="translate(-10 -4) scale(1.7)">${HAND}</g></g></svg>`;
      document.body.append(el);
    },
    tick(a) {
      if (!el) return;
      if (a?.on && !a.cam) {
        seen[kind] = 1;
        try {
          localStorage.setItem('winkelhag.hand', JSON.stringify(seen));
        } catch {}
        off();
      } else el.classList.toggle('weg', !!a || performance.now() - t0 > 9000);
    },
    off,
  };
}
