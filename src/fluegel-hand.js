// Griffe für die Flügel eines Hauses: Wand herausziehen, zurückschieben, Ecke für die Breite, Pfeil für die Stockwerke
import * as T from '../vendor/three.webgpu.js';
import { Frame } from './geo.js';
import { clamp, hyp, local } from './util.js';
import { PLAY } from './terrain.js';
import { fluegel, wand, breit, ort, KURZ, LANG, schmal } from './fluegel.js';
const cm = (v) => Math.round(v * 100) / 100,
  m1 = (v) => (Math.round(v * 10) / 10).toLocaleString('de-DE'),
  von = (it, s) => fluegel(it).find((f) => f.s === s),
  // Weltpunkt -> [längs der Wand s, nach außen]
  wandort = (it, s, p) => {
    const [a, b] = local(it, p.x, p.z);
    return [[a, b], [-b, a], [-a, -b], [b, -a]][s];
  },
  // Flügel auf Seite s ersetzen, f = null nimmt ihn weg. Immer eine neue Liste, die alte gehört dem Rückgängig
  setze = (it, alt, s, f) => {
    const l = (alt.fluegel || []).filter((q) => q?.s !== s);
    if (f) l.push({ s, l: cm(f.l), b: cm(f.b), ...(cm(f.k) && { k: cm(f.k) }), ...(f.h < it.h && { h: f.h }) });
    if (l.length) it.fluegel = l.sort((a, b) => a.s - b.s);
    else delete it.fluegel;
  },
  // Einrasten: v auf den nächsten der Werte, wenn er nah genug ist
  rast = (v, l, r) => l.reduce((b, q) => (Math.abs(q - v) < Math.abs(b - v) || b === v ? (Math.abs(q - v) < r ? q : b) : b), v),
  platz = (it, f) => {
    const p = ((q) => new Frame(it.x, 0, it.z, it.rot || 0).p(q[0], 0, q[1]))(ort(f.s, f.u, f.t1));
    return hyp(p[0], p[2]) < PLAY;
  };
// Was beim Ziehen neben der Maus steht
export const flMass = (it, what) => {
  const f = von(it, +what.at(-1));
  return f ? `Flügel ${m1(f.b)} × ${m1(f.l)} m${it.t === 'barn' ? '' : ' · ' + (f.h === 1 ? '1 Stockwerk' : f.h + ' Stockwerke')}` : 'Kein Flügel';
};
// Wand s um dt herausziehen (oder den Flügel dort weiter), du seitlich
export function ziehen(it, alt, s, du, dt, snap = true) {
  const f = von(alt, s),
    W = wand(it, s),
    andere = fluegel(alt).filter((q) => q.s !== s),
    l = (f?.l || 0) + dt;
  if (l < 0.7) return setze(it, alt, s, null);
  const b = f?.b ?? clamp(W * 0.48, Math.min(schmal(it) + 0.6, W), Math.min(4.4, breit(it, s))),
    r = (W - b) / 2,
    u = clamp((f?.u || 0) + du, -r, r),
    n = { s, b, h: f?.h ?? it.h };
  n.l = clamp(snap ? rast(l, andere.map((q) => q.l), 0.3) : l, KURZ, LANG);
  n.k = r < 0.05 ? 0 : (snap ? rast(u, [-r, 0, r], Math.min(0.75, r * 0.45)) : u) / r;
  const vor = it.fluegel;
  setze(it, alt, s, n);
  if (!platz(it, von(it, s))) vor ? (it.fluegel = vor) : delete it.fluegel;
}
// Ecke des Flügels: Breite und Länge. Er bleibt, wo er sitzt: in der Mitte oder bündig am Ende der Wand
export function ecke(it, alt, s, du, dt, snap = true) {
  const f = von(alt, s),
    W = wand(it, s),
    K = Math.abs(f.k),
    sg = f.k > 0 ? -1 : 1,
    max = breit(it, s),
    andere = fluegel(alt).filter((q) => q.s !== s);
  let b = (2 * (sg * (f.u + (sg * f.b) / 2 + du) + (K * W) / 2)) / (1 + K);
  if (snap) b = rast(b, [max, ...andere.map((q) => q.b)], 0.3);
  setze(it, alt, s, { ...f, b: clamp(b, Math.min(schmal(it), W), max), l: clamp(f.l + dt, KURZ, LANG) });
}
export function fluegelGriffe(add, it, { W, S, cam }) {
  const v = new T.Vector3(),
    F = () => new Frame(it.x, W.J?.get(it.id)?.y0 ?? W.T.h(it.x, it.z), it.z, it.rot || 0),
    auf = (s, u, t, y) => ((q) => F().p(q[0], y, q[1]))(ort(s, u, t)),
    tief = (s) => (s % 2 ? it.w : it.d) / 2,
    schirm = (p) => (v.set(...p).project(cam), [v.x * innerWidth, -v.y * innerHeight]);
  for (const s of [0, 1, 2, 3]) {
    const da = von(it, s),
      what = 'fluegel' + s,
      weg = (p, p0, z) => ((a, b) => [a[0] - b[0], a[1] - b[1]])(wandort(z, s, p), wandort(z, s, p0)),
      h = add(
        'zug',
        'zug',
        da ? 'Flügel länger oder kürzer' : 'Wand herausziehen',
        () => {
          const f = von(it, s),
            u = f?.u || 0,
            t = f?.t1 ?? tief(s),
            p = auf(s, u, t + 0.15, 1.35),
            [a, b] = [schirm(p), schirm(auf(s, u, t + 1.15, 1.35))];
          // der Pfeil zeigt dorthin, wohin die Wand wächst
          h.b.firstChild.style.rotate = Math.round((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI) + 'deg';
          return p;
        },
        (e, { s: alt, p, p0 }) => {
          if (p && p0) ziehen(it, alt, s, ...weg(p, p0, alt), S.snapping());
        },
        { what, weak: !da, start: () => {}, // nach dem Loslassen kommen die Griffe des Flügels dazu
          tip: da ? 'Flügel länger ziehen oder zur Seite schieben. Ganz hineingeschoben verschwindet er.' : 'Wand herausziehen: Hier wächst ein Flügel. Seitlich ziehen verschiebt ihn.' },
      );
    if (!da) continue;
    add(
      'dot',
      '',
      'Größe des Flügels ändern',
      () => {
        const f = von(it, s);
        return f && auf(s, f.u + ((f.k > 0 ? -1 : 1) * f.b) / 2, f.t1, 0.4);
      },
      (e, { s: alt, p, p0 }) => {
        if (p && p0) ecke(it, alt, s, ...weg(p, p0, alt), S.snapping());
      },
      { what },
    );
    if (it.h > 1)
      add(
        '',
        'high',
        'Höhe des Flügels ändern',
        () => {
          const f = von(it, s),
            q = W.J?.get(it.id)?.fluegel?.find((q) => q.it.id === it.id + (s + 1) / 8);
          return f && auf(s, f.u, f.t1 - Math.min(1, f.l / 2), (q?.ridge ?? f.h * 2.6 + 2) + 0.9);
        },
        (e, { s: alt, dy }) => {
          const f = von(alt, s);
          setze(it, alt, s, { ...f, h: clamp(Math.round(f.h + dy / 42), 1, it.h) });
        },
        { what },
      );
  }
}
