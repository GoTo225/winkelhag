// Griffe an der Festung: Ecken einfügen und wegnehmen, ein Mauerstück schieben oder höher ziehen, die obere Burg versetzen, den Bergfried strecken.
// Gemerkt wird an der Festung: out Umriss [[u, v, dh?]] in eigenen Koordinaten (dh so viel höher ist das Stück bis zur nächsten Ecke),
// iv Versatz der oberen Ebenen [u, v], ig ihre Größe (1 wie gewürfelt), kh Stockwerke des Bergfrieds
import { clamp, hyp } from './util.js';
import { PLAY } from './terrain.js';
import { ebenen, area, lokal, segD } from './castle-plan.js';
import { formOf } from './land.js';
import { txt } from './sprache.js';
const f2 = (v) => +v.toFixed(2),
  MIN = 4; // kürzer wird keine Mauer
const quer = (a, b, c, d) => {
  const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0;
};
// Umriss in Weltkoordinaten, mit den Höhen der Stücke
export const umriss = (it) => ebenen(it)[0].P.map((p, i) => [p[0], p[1], it.out?.[i]?.[2] || 0]);
// Neuen Umriss setzen, wenn er taugt: keine Mauer zu kurz, keine kreuzt eine andere, alles auf der Karte
export function setze(it, P, n0 = 0) {
  const m = P.length;
  if (m < 4 || Math.abs(area(P)) < 60) return false;
  for (let i = 0; i < m; i++) {
    const a = P[i],
      b = P[(i + 1) % m];
    if (hyp(a[0], a[1]) > PLAY - 1 || hyp(a[0] - b[0], a[1] - b[1]) < MIN) return false;
    for (let j = i + 2; j < m; j++) if ((j + 1) % m !== i && quer(a, b, P[j], P[(j + 1) % m])) return false;
  }
  const alt = it.out;
  it.out = P.map((p) => [...lokal(it, p[0], p[1]).map(f2), ...(p[2] ? [p[2]] : [])]);
  // die oberen Ebenen müssen noch hineinpassen
  if (ebenen(it).length < n0) {
    if (alt) it.out = alt;
    else delete it.out;
    return false;
  }
  return true;
}
// Was beim Ziehen neben der Maus steht
export const buMass = (it, what) => (what === 'bergfried' ? txt('Bergfried {n} Stockwerke', { n: it.kh }) : what?.startsWith('mauer') ? txt('Mauer {m} m höher', { m: (it.out?.[+what.slice(5)]?.[2] || 0).toLocaleString('de-DE') }) : null);
export function burgGriffe(add, it, { W, ter, gp, S, cam, c }) {
  const L = () => ebenen(it),
    y0 = () => formOf(it.id)?.y.fuss ?? ter.h(it.x, it.z),
    hs = [],
    neu = (...a) => (hs.push(add(...a)), hs.at(-1)),
    // Zahl der Ecken hat sich geändert: Griffe neu aufstellen
    fertig = () => {
      W.sync(it);
      W.teil = W.klick = null;
      c().snd.clack(2);
      c().save();
      c().select(it);
    },
    weg = (i) => {
      const P = umriss(it);
      if (P.length <= 4) return c().hint(txt('So wenige Ecken braucht die Mauer.'));
      P.splice(i, 1);
      c().mark();
      if (!setze(it, P)) return c().hint(txt('Ohne diese Ecke bleibt zu wenig Platz.'));
      fertig();
    };
  // Griffe der oberen Burg nur, wenn sie angeklickt ist, sonst die der äußeren Mauer. Alle zugleich wären zu viele
  const teil = () => {
      const k = W.klick?.of === it.id ? W.klick : W.teil;
      return k && W.virt.get(k.id);
    },
    oben = () => teil()?.of === it.id && teil().stufe >= 1 && L().length > 1,
    nurOben = (f) => () => (oben() ? f() : null);
  let tipp = [-1, 0];
  umriss(it).forEach((_, i, alle) => {
    neu(
      'dot',
      '',
      'Ecke verschieben',
      () => (oben() ? null : ((q) => q && gp([q[0], 0, q[1]]))(L()[0].P[i])),
      (e, { p, s }) => {
        if (p) setze(it, umriss(s).map((q, j) => (j === i ? [p.x, p.z, q[2]] : q)), ebenen(s).length);
      },
      {
        fix: true,
        tip: 'Ecke verschieben. Doppelklick entfernt sie.',
        drop: () => weg(i),
        tap: () => {
          const n = performance.now();
          if (tipp[0] === i && n - tipp[1] < 450) return weg(i);
          tipp = [i, n];
        },
      },
    );
    let da = false;
    const teilen = (s, q) => {
        const P = umriss(s),
          a = P[i],
          b = P[(i + 1) % P.length];
        P.splice(i + 1, 0, [...(q || [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), a[2]]);
        return P;
      },
      h = neu(
        'dot plus',
        'plus',
        'Ecke einfügen',
        () => {
          if (oben()) return null;
          const P = L()[0].P,
            a = P[i],
            b = P[(i + 1) % P.length];
          if (da) return P.length > alle.length ? gp([P[i + 1][0], 0, P[i + 1][1]]) : null;
          return a && b && hyp(a[0] - b[0], a[1] - b[1]) > 2 * MIN ? gp([(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]) : null;
        },
        (e, { p, s }) => {
          if (p) setze(it, teilen(s, [p.x, p.z]), ebenen(s).length);
        },
        {
          weak: true,
          start: () => {
            da = true;
            for (const q of hs) q.off = q !== h;
          },
          tap: () => {
            c().mark();
            if (setze(it, teilen(it))) fertig();
          },
        },
      );
  });
  // Das angeklickte Stück der äußeren Mauer, auch wenn sein Turm oder sein Fuß getroffen wurde
  const kante = () => {
    const q = teil();
    if (!q || q.of !== it.id || (q.t !== 'fortw' && q.t !== 'festm') || !q.pts) return null;
    const a = q.pts[0],
      b = q.pts.at(-1),
      m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      P = L()[0].P;
    const d = P.map((p, i) => segD(p, P[(i + 1) % P.length], ...m)),
      i = d.indexOf(Math.min(...d));
    return d[i] < 1.2 ? i : null;
  };
  let griff = null; // die Kante bleibt beim Ziehen dieselbe
  const k = () => griff ?? kante(),
    vor = (d, y) => {
      const e = L()[0].E[k()];
      return e && [(e.a[0] + e.b[0]) / 2 + e.nx * d, y, (e.a[1] + e.b[1]) / 2 + e.nz * d];
    },
    merke = () => (griff = kante()),
    krone = () => y0() + L()[0].h;
  const pf = neu(
    'zug',
    'zug',
    'Mauerstück verschieben',
    () => {
      const p = vor(1.8, krone() + 0.6);
      if (!p) return null;
      const [a, b] = [S.schirm(p), S.schirm(vor(2.8, krone() + 0.6))];
      pf.b.firstChild.style.rotate = Math.round((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI) + 'deg';
      return p;
    },
    (e, { p, p0, s }) => {
      if (!p || !p0 || griff === null) return;
      const E = ebenen(s)[0].E[griff],
        t = (p.x - p0.x) * E.nx + (p.z - p0.z) * E.nz,
        P = umriss(s),
        j = (griff + 1) % P.length;
      for (const q of [griff, j]) P[q] = [P[q][0] + E.nx * t, P[q][1] + E.nz * t, P[q][2]];
      setze(it, P, ebenen(s).length);
    },
    { start: merke, tip: 'Dieses Mauerstück nach außen oder innen schieben. Die Mauer daneben geht mit.' },
  );
  const ho = neu(
    '',
    'high',
    'Nur dieses Mauerstück höher oder niedriger',
    () => vor(0, krone() + 5.6 + (it.out?.[k()]?.[2] || 0)),
    (e, { s, dy }) => {
      if (griff === null) return;
      ho.what = 'mauer' + griff;
      const P = umriss(s);
      P[griff][2] = clamp(Math.round((P[griff][2] + dy / 34) * 4) / 4, -1.25, 5);
      setze(it, P);
    },
    { start: merke, tip: 'Nur dieses Mauerstück höher oder niedriger ziehen' },
  );
  if (L().length > 1) {
    neu(
      '',
      'move',
      'Obere Burg verschieben',
      nurOben(() => {
        // auf einer Ecke vor der Kamera, in der Mitte sitzt schon der Griff für die ganze Festung
        const e = L()[1];
        if (!e) return null;
        const q = e.P.reduce((a, b) => (hyp(b[0] - cam.position.x, b[1] - cam.position.z) < hyp(a[0] - cam.position.x, a[1] - cam.position.z) ? b : a));
        return [q[0], y0() + e.h + 3, q[1]];
      }),
      (e, { p, p0, s }) => {
        if (!p || !p0) return;
        const a = lokal(s, p.x, p.z),
          b = lokal(s, p0.x, p0.z),
          v = s.iv || [0, 0],
          alt = it.iv;
        it.iv = [f2(v[0] + a[0] - b[0]), f2(v[1] + a[1] - b[1])];
        if (!passt(it, s)) alt ? (it.iv = alt) : delete it.iv;
      },
      { tip: 'Obere Burg im Hof verschieben' },
    );
    neu(
      'dot wide',
      '',
      'Obere Burg größer oder kleiner',
      nurOben(() => {
        const e = L()[1];
        if (!e) return null;
        const p = e.P.reduce((a, b) => (b[0] > a[0] ? b : a));
        return [p[0], y0() + e.h + 0.4, p[1]];
      }),
      (e, { p, p0, s }) => {
        if (!p || !p0) return;
        const m = ebenen(s)[1].c,
          alt = it.ig,
          r = hyp(p.x - m[0], p.z - m[1]) / Math.max(1, hyp(p0.x - m[0], p0.z - m[1]));
        it.ig = f2(clamp((s.ig ?? 1) * r, 0.5, 1.5));
        if (!passt(it, s)) alt ? (it.ig = alt) : delete it.ig;
      },
    );
  }
  const fried = () => [...W.virt.values()].find((v) => v.of === it.id && v.kern);
  neu(
    '',
    'high',
    'Bergfried höher oder niedriger',
    () => {
      const v = fried(),
        o = v && W.M.get(v.id)?.out;
      return v && [v.x, (o?.top ?? y0() + L().at(-1).h + v.h * 2.7) + 1, v.z];
    },
    (e, { s, dy }) => {
      it.kh = clamp(Math.round((s.kh ?? start) + dy / 42), 2, 8);
    },
    { what: 'bergfried', start: () => (start = fried()?.h ?? 4) },
  );
  let start = 4;
}
// Die oberen Ebenen dürfen beim Schieben nicht verschwinden und nicht an der Mauer zerquetscht werden
function passt(it, s) {
  const a = ebenen(s),
    b = ebenen(it);
  return b.length >= a.length && b.every((e, k) => !k || Math.abs(area(e.P)) > Math.min(95, Math.abs(area(a[k].P)) * 0.98) || (it.ig ?? 1) < (s.ig ?? 1));
}
