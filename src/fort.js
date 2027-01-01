// Stadtmauern und Befestigungen: Linie ziehen, Ring aus dem Dorf ziehen, nachträglich ändern, Leben auf dem Wehrgang.
// Grundriss in fort-plan.js, Baupläne der Teile in fort-bau.js, Leben in fort-leben.js.
import { seaAt } from './sea.js';
import { clamp, hyp, rng, lerp, half, FOOT, noise } from './util.js';
import { Frame } from './geo.js';
import { WL } from './shade.js';
import { PLAY } from './terrain.js';
import { MEHR } from './mass.js';
import { wallEnd } from './snap.js';
import { PAL } from './parts.js';
import { ARTEN, layout, corners, side, segD, isRing, hoch } from './fort-plan.js';
import { fortw, fortt, fortg } from './fort-bau.js';
import { forta, fortb } from './fort-anbau.js';
import { forth } from './fort-hof.js';
import { leben } from './fort-leben.js';
const BAU = { fortw, fortt, fortg, forta, fortb, forth };
// Mauerart fürs nächste Mal, der Mauerring nimmt die zuletzt benutzte
const KEYS = Object.keys(ARTEN);
let zuletzt = 'bunt';
const setArt = (it, k, h) => {
  delete it.dk;
  delete it.tt;
  delete it.tk;
  if (k === 'bunt') delete it.art;
  else it.art = k;
  Object.assign(it, ARTEN[k].o, h ? { h } : null);
};
const len = (P) => P.reduce((s, p, i) => (i ? s + hyp(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0),
  bauten = (W) => W.items.filter((i) => FOOT[i.t]),
  ecken = (b) => {
    if (b.r) return [...Array(8)].map((_, i) => [b.x + Math.cos(i * 0.785) * b.r, b.z + Math.sin(i * 0.785) * b.r]);
    const f = new Frame(b.x, 0, b.z, b.rot || 0),
      [u, v] = half(b);
    return [[-u, -v], [u, -v], [u, v], [-u, v]].map((q) => {
      const p = f.p(q[0], 0, q[1]);
      return [p[0], p[2]];
    });
  };
// Ecken aus der gezogenen Spur. Was hinter der Maus liegt, bleibt, wie es ist
function knoten(raw) {
  const o = [raw[0]];
  let a = 0;
  for (let i = 1; i < raw.length; i++) {
    let m = raw[i - 1][2] ? 9 : 1.15,
      k = raw[i - 1][2] ? i - 1 : -1;
    if (k < 0) for (let j = a + 1; j < i; j++) {
      const d = segD(raw[a], raw[i], raw[j][0], raw[j][1]);
      if (d > m && hyp(raw[j][0] - raw[a][0], raw[j][1] - raw[a][1]) > 3.8) {
        m = d;
        k = j;
      }
    }
    if (k > a) {
      o.push(raw[k]);
      a = k;
    }
  }
  const l = raw.at(-1);
  if (o.length < 2 || hyp(l[0] - o.at(-1)[0], l[1] - o.at(-1)[1]) > 2.4) o.push(l);
  return o.map((p) => [+p[0].toFixed(2), +p[1].toFixed(2), 1]);
}
// Welche Seite schaut nach draußen? Weg von den Häusern, sonst nach außen im Bogen, sonst zur Kamera
function aussen(W, P, cam) {
  let s = 0;
  const l = P.length - 1;
  for (const b of bauten(W))
    for (let i = 0; i < l; i++) {
      const d = segD(P[i], P[i + 1], b.x, b.z);
      if (d < 22) s -= Math.sign((b.z - P[i][1]) * (P[i + 1][0] - P[i][0]) - (b.x - P[i][0]) * (P[i + 1][1] - P[i][1])) / (4 + d);
    }
  if (Math.abs(s) > 0.02) return s > 0 ? 1 : -1;
  const [a, b] = [P[0], P[l]],
    c = P.reduce((q, p) => q + (p[1] - a[1]) * (b[0] - a[0]) - (p[0] - a[0]) * (b[1] - a[1]), 0);
  if (Math.abs(c) > 20) return c > 0 ? 1 : -1;
  return Math.sin(cam) * -(b[1] - a[1]) + Math.cos(cam) * (b[0] - a[0]) > 0 ? 1 : -1;
}
// Ein Ring um das Dorf. Kürzester Abstand vom Mittelpunkt in N Richtungen
const N = 96,
  DIR = [...Array(N)].map((_, i) => [Math.cos((i / N) * 2 * Math.PI), Math.sin((i / N) * 2 * Math.PI)]);
function huelle(p) {
  p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (l) => {
    const h = [];
    for (const q of l) {
      while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop();
      h.push(q);
    }
    h.pop();
    return h;
  };
  return [...half(p), ...half(p.reverse())];
}
const strahl = (H, p0) =>
  DIR.map(([dx, dz]) => {
    let m = 0;
    for (let i = 0; i < H.length; i++) {
      const a = H[i],
        b = H[(i + 1) % H.length],
        ex = b[0] - a[0],
        ez = b[1] - a[1],
        D = dx * ez - dz * ex;
      if (Math.abs(D) < 1e-9) continue;
      const ax = a[0] - p0.x,
        az = a[1] - p0.z,
        t = (ax * ez - az * ex) / D,
        u = (ax * dz - az * dx) / D;
      if (t > 0 && u >= -1e-6 && u <= 1.000001) m = Math.max(m, t);
    }
    return m;
  });
const glatt = (r, k) => r.map((_, i) => {
  let s = 0;
  for (let j = -k; j <= k; j++) s += r[(i + j + N) % N];
  return s / (2 * k + 1);
});
const weit = (r, k) => r.map((_, i) => {
  let m = 0;
  for (let j = -k; j <= k; j++) m = Math.max(m, r[(i + j + N) % N]);
  return m;
});
function ringZiel(W, ter, p0, D, seed, pad) {
  const all = bauten(W),
    in_ = new Set(all.filter((b) => hyp(b.x - p0.x, b.z - p0.z) < D)),
    R0 = in_.size ? Math.min(D * 0.55, 14) : D;
  let r, inn;
  for (let k = 0; k < 5; k++) {
    const P = [...in_].flatMap(ecken);
    for (const [x, z] of DIR) P.push([p0.x + x * R0, p0.z + z * R0]);
    inn = strahl(huelle(P), p0).map((v) => v + (in_.size ? pad : 0));
    r = glatt(weit(inn, 2), 3).map((v, i) => v + (0.3 + 1.1 * noise(DIR[i][0] * 1.6 + (seed % 97), DIR[i][1] * 1.6)) * Math.min(1, D / 12));
    // Häuser auf der Mauer kommen mit hinein
    let neu = false;
    for (const b of all) {
      if (in_.has(b)) continue;
      const dx = b.x - p0.x,
        dz = b.z - p0.z,
        a = ((Math.atan2(dz, dx) / (2 * Math.PI)) * N + N) % N,
        R = b.r || hyp(b.w, b.d) / 2;
      if (hyp(dx, dz) - R < r[Math.floor(a)] + 1.6) in_.add(b), (neu = true);
    }
    if (!neu) break;
  }
  // nicht mitten durchs Wasser, wenn es davor noch trocken ist
  const h = (i, v) => ter.h(p0.x + DIR[i][0] * v, p0.z + DIR[i][1] * v);
  const o = r.map((v, i) => {
    v = Math.min(v, grenze(p0, DIR[i]));
    if (h(i, v) > WL + 0.25 && h(i, v + 1.6) > WL) return v;
    for (let q = v; q > Math.max(inn[i] - pad * 0.45, 3); q -= 0.5) if (h(i, q) > WL + 0.25 && h(i, q + 1.6) > WL + 0.05) return q;
    return v;
  });
  return { r: glatt(o, 1), n: in_.size };
}
const grenze = (p, d) => {
  const R = PLAY - 2.5,
    b = p.x * d[0] + p.z * d[1];
  return -b + Math.sqrt(Math.max(0, b * b - p.x * p.x - p.z * p.z + R * R));
};
// Ecken in gleichem Abstand auf den Ring setzen
function ringPts(W, ter, p0, r, a) {
  const P = r.map((v, i) => [p0.x + DIR[i][0] * v, p0.z + DIR[i][1] * v]),
    S = [0];
  P.forEach((p, i) => S.push(S[i] + hyp(P[(i + 1) % N][0] - p[0], P[(i + 1) % N][1] - p[1])));
  const L = S[N],
    n = Math.max(5, L / 14.5);
  if (!a.n || Math.abs(n - a.n) > 0.65) a.n = Math.round(n);
  const at = (s) => {
    s = ((s % L) + L) % L;
    let i = 0;
    while (S[i + 1] < s) i++;
    const t = (s - S[i]) / (S[i + 1] - S[i] || 1),
      p = P[i],
      q = P[(i + 1) % N];
    return [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
  };
  const o = [],
    B = bauten(W).flatMap(ecken),
    r_ = rng(a.it.seed, 77);
  for (let k = 0; k < a.n; k++) {
    const s = ((k + r_.r(-0.14, 0.14)) * L) / a.n;
    let best = null;
    for (const d of [0, 1.5, -1.5, 3, -3, 4.5, -4.5]) {
      const p = at(s + d),
        c = Math.abs(d) * 0.2 + (W.pathNear(p[0], p[1], 3.2) ? 5 : 0) + (ter.h(p[0], p[1]) < WL + 0.3 ? 3 : 0);
      if (!best || c < best.c) best = { c, p };
    }
    o.push(best.p);
  }
  // Sehnen, die einem Haus zu nahe kommen, wölben sich nach außen
  for (let k = 0; k < 3; k++)
    o.forEach((p, i) => {
      const q = o[(i + 1) % o.length];
      let m = 2.3;
      for (const b of B) m = Math.min(m, segD(p, q, b[0], b[1]) * (inRing(b, p, q, p0) ? 1 : -1));
      if (m > 2.29) return;
      for (const e of [p, q]) {
        const l = hyp(e[0] - p0.x, e[1] - p0.z) || 1,
          d = Math.min(1.6, 2.4 - m);
        if (l > 60 + MEHR) continue;
        e[0] += ((e[0] - p0.x) / l) * d;
        e[1] += ((e[1] - p0.z) / l) * d;
      }
    });
  // am Meer bleibt der Ring auf dem Trockenen
  for (const p of o)
    for (let i = 0; i < 40 && seaAt(p[0], p[1]) > -2.5; i++) {
      p[0] += (p0.x - p[0]) * 0.04;
      p[1] += (p0.z - p[1]) * 0.04;
    }
  const Q = o.map((p) => [+p[0].toFixed(2), +p[1].toFixed(2), 1]);
  Q.push([...Q[0]]);
  return Q;
}
const inRing = (b, p, q, c) => {
  const s = (x, z) => Math.sign((q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]));
  return s(b[0], b[1]) === s(c.x, c.z);
};
// Reihenfolge der Baustelle: vom größten Tor in beide Richtungen, sonst an der Linie entlang
function folge(W, it) {
  const l = [...W.virt.values()].filter((p) => p.of === it.id),
    ring = isRing(it.pts),
    L = len(it.pts),
    tor = l.filter((p) => p.t === 'fortg' && !p.low).sort((a, b) => b.w - a.w)[0],
    d = (p) => {
      const v = Math.abs(p.s - (tor?.s ?? 0));
      return (ring ? Math.min(v, L - v) : p.s) + (p.low ? 6 : 0);
    };
  return l.sort((a, b) => d(a) - d(b)).map((p) => p.id);
}
const hoehe = (v) => clamp(Math.round(v * 4) / 4, 2, 9);
const grund = (t) => ({ ...t.o, seed: (Math.random() * 1e6) | 0 });
const kinds = (S, c, h) => {
  FORT.c = c;
  const { W, ter, snd, hint, view } = c,
    // Anschluss an Mauern, Türme und Festungen
    fang = (p, self) => {
      let b = null;
      const t = (x, z, r) => {
        const d = hyp(x - p.x, z - p.z);
        if (d < r && (!b || d < b.d)) b = { d, x, z };
      };
      for (const q of W.items) {
        if (q === self) continue;
        if (q.t === 'fort') q.pts.forEach((s) => t(s[0], s[1], 2.4));
        if (q.t === 'wall' && (q.kind || 'mauer') === 'mauer') for (const s of [q.pts[0], q.pts.at(-1)]) t(s[0], s[1], 2);
        if (q.t === 'tower' || q.t === 'keep') t(q.x, q.z, (q.r || q.w / 2) + 1.4);
      }
      // auf die Linie einer anderen Stadtmauer oder an eine Hauswand
      if (!b)
        for (const q of W.items) {
          if (q === self || q.t !== 'fort') continue;
          q.pts.forEach((s, i) => {
            const a = q.pts[i - 1];
            if (!a) return;
            const l = (s[0] - a[0]) ** 2 + (s[1] - a[1]) ** 2 || 1,
              k = clamp(((p.x - a[0]) * (s[0] - a[0]) + (p.z - a[1]) * (s[1] - a[1])) / l);
            t(lerp(a[0], s[0], k), lerp(a[1], s[1], k), 2);
          });
        }
      return b || wallEnd(W, p) || p;
    },
    show = (a, e, full) => {
      if (!a.on) {
        a.on = true;
        W.add(a.it);
        W.lite.set(a.it.id, Infinity);
      }
      W.sync(a.it, full);
      S.dim(text(a), e);
    },
    text = (a) => ARTEN[a.it.art || 'bunt'].n + ', ' + MASS(a.it),
    base = {
      wheel(d, a, e) {
        a.h = a.it.h = hoehe(a.it.h + d * 0.5);
        if (a.on) show(a, e, false);
        else S.dim(String(a.it.h).replace('.', ',') + ' m hoch', e);
      },
      right(a, e) {
        zuletzt = KEYS[(KEYS.indexOf(a.it.art || 'bunt') + 1) % KEYS.length];
        setArt(a.it, zuletzt, a.h);
        if (a.on) show(a, e, false);
        else S.dim(ARTEN[zuletzt].n, e);
      },
    },
    fertig = (a) => {
      const it = a.it;
      W.lite.delete(it.id);
      W.sync(it);
      W.lite.delete(it.id);
      const l = folge(W, it);
      W.site(l, clamp(7 / l.length, 0.06, 0.45));
      snd.clack(7);
      c.save();
      c.select(it);
    };
  return {
    mauerzug: {
      ...base,
      hover(p, t, ov) {
        const s = fang(p);
        ov.ring(s === p ? 'ghost' : 'dock', s.x, s.z, 1.5);
      },
      start(p, t) {
        const s = fang(p),
          it = { ...grund(t), pts: [[s.x, s.z, 1]] };
        zuletzt = t.art || 'bunt';
        return { it, on: false, raw: [[s.x, s.z]] };
      },
      drag(e, p, a) {
        const f = a.raw[0];
        if (hyp(p.x, p.z) > PLAY + 1) return;
        if (e.shiftKey) {
          // gerade Stücke
          a.sq ??= a.raw.length;
          a.raw.length = a.sq;
          a.raw.at(-1)[2] = 1;
        } else {
          a.sq = null;
          // zurückgezogen: die Mauer wird wieder kürzer
          for (let i = 1; i < a.raw.length - 5; i++)
            if (hyp(a.raw[i][0] - p.x, a.raw[i][1] - p.z) < 1.5 && !(hyp(f[0] - p.x, f[1] - p.z) < 4)) {
              a.raw.length = i + 1;
              break;
            }
          const l = a.raw.at(-1);
          if (hyp(p.x - l[0], p.z - l[1]) < 0.7) return;
        }
        a.raw.push([p.x, p.z]);
        if (!a.on && len(a.raw) < 3) return;
        const P = knoten(a.raw),
          L = len(P),
          zu = L > 20 && hyp(P.at(-1)[0] - P[0][0], P.at(-1)[1] - P[0][1]) < 5;
        if (zu) {
          P.pop();
          while (P.length > 3 && hyp(P.at(-1)[0] - P[0][0], P.at(-1)[1] - P[0][1]) < 6) P.pop();
          P.push([...P[0]]);
          if (!a.zu) snd.glanz?.(4) ?? snd.clack(5);
        }
        a.zu = zu;
        a.it.pts = P;
        delete a.it.si;
        const si = isRing(P) ? 0 : aussen(W, P, view.a);
        if (si < 0) a.it.si = -1;
        show(a, e, false);
      },
      end(a, e) {
        if (!a.on) {
          c.revert();
          return hint('Halte die Maustaste gedrückt und zieh die Mauer entlang. Nah am Anfang schließt sie sich von selbst.');
        }
        const P = a.it.pts;
        if (!isRing(P)) {
          const l = P.at(-1),
            s = fang({ x: l[0], z: l[1] }, a.it);
          l[0] = +s.x.toFixed(2);
          l[1] = +s.z.toFixed(2);
        }
        fertig(a, e);
      },
    },
    mauerring: {
      ...base,
      hover(p, t, ov) {
        ov.ring('ghost', p.x, p.z, 3);
        const n = bauten(W).filter((b) => hyp(b.x - p.x, b.z - p.z) < 14);
        for (const b of n) ov.shape('dock', b, 0.3);
      },
      start(p, t) {
        const it = { ...grund(t), pts: [] };
        setArt(it, zuletzt);
        return { it, on: false, p0: p };
      },
      drag(e, p, a) {
        a.e = e;
        const D = hyp(p.x - a.p0.x, p.z - a.p0.z);
        if (!a.on && D < 3) return;
        a.D = clamp(D, 6, 56 + MEHR);
        a.ziel = null;
        if (!a.lauf) {
          a.lauf = true;
          a.r = Array(N).fill(4);
          const f = () => {
            if (S.act !== a) return;
            schritt(a);
            requestAnimationFrame(f);
          };
          f();
        }
      },
      end(a, e) {
        if (!a.on) {
          // einfacher Klick: das Dorf ringsum bekommt seine Mauer
          const g = [];
          const B = bauten(W);
          let l = B.filter((b) => hyp(b.x - a.p0.x, b.z - a.p0.z) < 14);
          while (l.length) {
            g.push(...l);
            l = B.filter((b) => !g.includes(b) && g.some((q) => hyp(q.x - b.x, q.z - b.z) < 11));
          }
          if (!g.length) {
            c.revert();
            return hint('Drück mitten im Dorf und zieh nach außen. Die Mauer legt sich um alle Häuser, die du erreichst.');
          }
          a.D = clamp(Math.max(...g.map((b) => hyp(b.x - a.p0.x, b.z - a.p0.z))) + 1, 6, 56 + MEHR);
          a.on = true;
          W.add(a.it);
        }
        const Z = ringZiel(W, ter, a.p0, a.D, a.it.seed, pad(a.it));
        a.it.pts = ringPts(W, ter, a.p0, Z.r, a);
        fertig(a, e);
      },
    },
  };
  function pad(it) {
    return 3.3 + (it.d === 3 ? 0.7 : 0) + (it.art === 'haus' ? 2.2 : 0);
  }
  // je Bild ein Stück zum Ziel, so legt sich der Ring weich um die Häuser
  function schritt(a) {
    a.ziel ??= ringZiel(W, ter, a.p0, a.D, a.it.seed, pad(a.it));
    let m = 0;
    a.r = a.r.map((v, i) => {
      const d = a.ziel.r[i] - v;
      m = Math.max(m, Math.abs(d));
      return v + d * 0.24;
    });
    if (m < 0.08 && a.on) return;
    a.it.pts = ringPts(W, ter, a.p0, a.r, a);
    show(a, a.e, false);
    if (a.ziel.n) S.dim(text(a) + ' · ' + (a.ziel.n === 1 ? '1 Haus' : a.ziel.n + ' Häuser'), a.e);
  }
};
const m1 = (v) => (Math.round(v * 10) / 10).toLocaleString('de-DE'),
  MASS = (it, was) => (was === 'h' ? '' : Math.round(len(it.pts)) + ' m lang, ') + m1(it.h) + ' m hoch';
const TURM = { rund: 'Rund', eck: 'Eckig', halb: 'Schale', acht: 'Achteck', warte: 'Warte', bastion: 'Bastion', rondell: 'Rondell' };
// Angeklickter Turm: aus einem Zwischenturm wird beim Ändern ein fester Punkt
function turmPunkt(it, t) {
  if (t.s0 !== undefined && it.pts[t.s0]) return t.s0;
  const [e, k] = String(t.pk).split('.'),
    { P, shut } = corners(it.pts),
    i = +e,
    find = (p) => {
      const k = it.pts.findIndex((q) => q[0] === p[0] && q[1] === p[1]);
      return k < 0 ? (P.indexOf(p) ? it.pts.length - 1 : 0) : k; // Ende am Ufer gekürzt
    };
  if (k === undefined) return (t.s0 = find(P[i]));
  const n = shut && i === P.length - 1 ? it.pts.length - 2 : find(P[i]),
    dh = it.pts[n][5];
  it.pts.splice(n + 1, 0, [t.x, t.z, 1, t.ty, ...(dh ? [0, dh] : [])]);
  return (t.s0 = n + 1);
}
// Angeklicktes Mauerstück: Nummern seiner beiden Eckpunkte in it.pts
function stueck(it, q) {
  const { P, shut } = corners(it.pts),
    i = +String(q.id).split(':w')[1]?.split('.')[0],
    a = P[i],
    b = P[(i + 1) % P.length];
  if (!a || !b || (!shut && i > P.length - 2)) return null;
  const n = (p) => it.pts.findIndex((q) => q[0] === p[0] && q[1] === p[1]);
  return n(a) < 0 || n(b) < 0 ? null : [n(a), n(b)];
}
let zug = null; // laufender Griff an einem Turm
const setz = (it, i, k, v) => {
  const p = it.pts[i],
    ring = isRing(it.pts);
  while (p.length < k) p.push(p.length === 2 ? 1 : 0);
  p[k] = v;
  if (ring && !i) it.pts[it.pts.length - 1] = [...p];
};
// Bilder für die Werkzeuge
const bild = (o) => (ctx) => {
  const it = { t: 'fort', id: 0, seed: 14, ...o };
  let g = null;
  for (const p of layout(it, o.weg ? [{ w: 3, pts: o.weg }] : [], [])) {
    const q = BAU[p.t]({ ...p, tr: 0 }, ctx);
    g = g ? g.add(q) : q;
  }
  return g;
};
const RING = [[-10, 6, 1, 'rund'], [9, 7, 1, 'eck'], [10, -8, 1, 'rund'], [-9, -8, 1, 'halb'], [-10, 6, 1, 'rund']],
  STUECK = [[-6, 2.5, 1], [6, -1.5, 1]];
export const FORT = {
  build: BAU,
  names: { fort: 'Stadtmauer' },
  menu: {
    stadt: [
      { name: 'Mauerring', kind: 'mauerring', o: { t: 'fort', h: 4.5, d: 2 }, bild: bild({ pts: RING, h: 4.5, d: 2, td: 'ohne', weg: [{ x: 0, z: 0, y: 0 }, { x: 0.5, z: 20, y: 0 }] }), demo: 'M0 0C30 10 60 20 90 26' },
      ...KEYS.map((k) => ({ name: ARTEN[k].n, kind: 'mauerzug', art: k, o: { t: 'fort', ...(k === 'bunt' ? null : { art: k }), ...ARTEN[k].o }, bild: bild({ ...ARTEN[k].o, art: k === 'bunt' ? undefined : k, pts: STUECK, td: 'ohne', seed: k.charCodeAt(0) * 7 + k.length }) })),
    ],
  },
  kinds,
  parts: { fort: (it, W) => layout(it, W.paths, W.items, '', W.geo) },
  measure: { fort: MASS },
  panel: {
    fort: (it, { chips, sw }) => {
      const holz = (it.st || ARTEN[it.art]?.st) === 'palisade';
      chips('art', KEYS.map((k) => [k === 'bunt' ? null : k, k === 'bunt' ? 'Bunt gemischt' : ARTEN[k].n]), 'Mauerart');
      if (!holz) {
        chips('d', [[1, 'Schlank'], [2, 'Fest'], [3, 'Mächtig']], 'Dicke');
        chips('tt', [[null, 'Bunt'], ...Object.entries(TURM), ['ohne', 'Keine']], 'Türme');
      }
      chips('td', [['viel', 'Dicht'], [null, 'Normal'], ['wenig', 'Weit'], ['ohne', 'Nur Ecken']], 'Abstand');
      if (!holz) {
        chips('tk', [[null, 'Bunt'], ['kegel', 'Dächer'], ['zinnen', 'Zinnen']], 'Turmspitzen');
        chips('dk', [[null, 'Bunt'], ['offen', 'Offen'], ['dach', 'Satteldach'], ['pult', 'Pultdach'], ['fach', 'Fachwerk'], ['hurde', 'Holzgang']], 'Wehrgang');
        chips('zf', [[null, 'Zufall'], [1, 'Gerade'], [2, 'Dächlein'], [3, 'Schwalbe'], [4, 'Rund']], 'Zinnen');
      }
      chips('mo', [[null, 'Ohne'], [1, 'Wasser']], 'Graben');
      if (!holz) {
        if (it.art !== 'zwei') chips('zw', [[null, 'Ohne'], [1, 'Vormauer']], 'Davor');
        if (it.art !== 'back') chips('st', [[null, 'Stein'], ['ziegel', 'Backstein']], 'Baustoff');
        chips('rk', [[null, 'Zufall'], ['ziegel', 'Ziegel'], ['schiefer', 'Schiefer'], ['schindel', 'Schindel']], 'Dächer');
        if (it.rk) sw('rc', PAL[it.rk], 'Dachfarbe');
        sw('sc', PAL.stone, 'Steinfarbe');
      }
      chips('dreh', [[null, 'Hier'], [1, 'Drüben']], 'Außenseite');
    },
  },
  handles: {
    fort: (add, it, { W, ter, S }) => {
      // Das angeklickte Mauerstück lässt sich herausschieben und für sich höher ziehen
      const w = () => {
          const k = W.klick?.of === it.id ? W.klick : W.teil,
            q = k && W.virt.get(k.id);
          return q && q.of === it.id && q.t === 'fortw' && !q.low ? stueck(it, q) : null;
        },
        mitte = (d, y) => {
          const l = w();
          if (!l) return null;
          const [a, b] = l.map((i) => it.pts[i]),
            L = hyp(b[0] - a[0], b[1] - a[1]) || 1,
            { P, shut } = corners(it.pts),
            si = side(it, P, shut),
            x = (a[0] + b[0]) / 2 - ((b[1] - a[1]) / L) * si * d,
            z = (a[1] + b[1]) / 2 + ((b[0] - a[0]) / L) * si * d;
          return [x, Math.max(ter.h(x, z), WL) + y, z];
        };
      let st = null;
      const h = add('zug', 'zug', 'Mauerstück verschieben', () => {
        const p = mitte(1.6, 1.4);
        if (!p) return null;
        const [a, b] = [S.schirm(p), S.schirm(mitte(2.6, 1.4))];
        h.b.firstChild.style.rotate = Math.round((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI) + 'deg';
        return p;
      }, (e, { s, p, p0 }) => {
        if (!p || !p0) return;
        if (st?.s !== s) st = { s, l: w() };
        if (!st.l) return;
        const [i, j] = st.l,
          [a, b] = [s.pts[i], s.pts[j]],
          L = hyp(b[0] - a[0], b[1] - a[1]) || 1,
          n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L],
          t = (p.x - p0.x) * n[0] + (p.z - p0.z) * n[1],
          P = structuredClone(s.pts),
          neu = (q) => [+(q[0] + n[0] * t).toFixed(2), +(q[1] + n[1] * t).toFixed(2), ...q.slice(2)];
        if ([a, b].some((q) => hyp(...neu(q)) > PLAY && hyp(...neu(q)) > hyp(q[0], q[1]))) return;
        P[i] = neu(a);
        P[j] = neu(b);
        if (isRing(s.pts)) for (const k of [i, j]) if (!k) P[P.length - 1] = [...P[0]];
        // die Stücke daneben brauchen Platz für ihre Türme
        const m = isRing(P) ? P.length - 1 : P.length,
          kurz = (k, o) => !isRing(P) && (k < 0 || k >= m) ? false : hyp(P[(k + m) % m][0] - P[o][0], P[(k + m) % m][1] - P[o][1]) < 4;
        if (kurz(i - 1, i) || kurz(j + 1, j)) return;
        it.pts = P;
      }, { tip: 'Dieses Mauerstück nach außen oder innen schieben. Die Mauer daneben geht mit.' });
      add('', 'high', 'Nur dieses Mauerstück höher oder niedriger', () => {
        const l = w();
        return l && mitte(0, hoch(it, it.pts[l[0]]) + 2.2);
      }, (e, { s, dy }) => {
        if (st?.s !== s) st = { s, l: w() };
        if (!st.l) return;
        const dh = hoehe(hoch(s, s.pts[st.l[0]]) + dy / 34) - it.h;
        setz(it, st.l[0], 5, dh);
      }, { what: 'h', tip: 'Nur dieses Mauerstück höher oder niedriger ziehen' });
      const t = () => {
          const k = W.klick?.of === it.id ? W.klick : W.teil,
            q = k && W.virt.get(k.id);
          return q && q.of === it.id && q.t === 'fortt' && !q.low ? q : null;
        },
        oben = (q, d) => [q.x, (W.M.get(q.id)?.out.mitte?.y ?? ter.h(q.x, q.z) + it.h) + d, q.z];
      add('', 'high', 'Höhe der Mauer ändern', () => {
        const k = (it.pts.length / 2) | 0,
          a = it.pts[k - 1],
          b = it.pts[k],
          x = lerp(a[0], b[0], 0.62),
          z = lerp(a[1], b[1], 0.62);
        return [x, Math.max(ter.h(x, z), WL) + it.h + 2, z];
      }, (e, { s, dy }) => (it.h = hoehe(s.h + dy / 34)), { what: 'h' });
      add('', 'dice', 'Turm wechseln: klicken. Höhe des Turms: ziehen', () => t() && oben(t(), 0.8), (e, { s, dy }) => {
        const q = t();
        if (!q) return;
        if (zug?.s !== s) {
          const i = turmPunkt(it, q);
          zug = { s, i, h: it.pts[i][4] || 0 };
        }
        const i = zug.i;
        setz(it, i, 4, clamp(Math.round((zug.h + dy / 34) * 4) / 4, -1.5, 7));
        W.teil = [...W.virt.values()].find((v) => v.of === it.id && v.t === 'fortt' && hyp(v.x - it.pts[i][0], v.z - it.pts[i][1]) < 0.3) || q;
        W.teil.s0 = i;
      }, {
        tap: () => FORT.tausch(W, it, t()),
      });
    },
  },
  // nächste Turmform für den angeklickten Turm
  tausch(W, it, q) {
    if (!q) return;
    FORT.c?.mark();
    const l = [...Object.keys(TURM), 'weg'],
      n = l[(l.indexOf(q.ty) + 1) % l.length],
      i = turmPunkt(it, q);
    setz(it, i, 3, n);
    W.sync(it);
    W.teil = [...W.virt.values()].find((v) => v.of === it.id && v.t === 'fortt' && hyp(v.x - it.pts[i][0], v.z - it.pts[i][1]) < 0.3) || null;
    FORT.c?.save();
  },
  life: leben,
};
