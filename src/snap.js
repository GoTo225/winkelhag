// Einrasten: Häuser bündig an Nachbarn, Straßen, Stadtmauern und Türme setzen. Rechnet nur, ändert nichts.
import { hyp, half, FOOT, sample, local } from './util.js';
import { Frame } from './geo.js';
import { ARTEN, STARK, corners, side, segD } from './fort-plan.js';
import { podest } from './fort-verbund.js';
const Q = Math.PI / 2,
  REACH = 1.7, // so nah muss eine Kante sein
  ZUG = 1.1, // danach zieht ein Nachbar noch sanft an, je näher desto mehr. Jeder Abstand bleibt erreichbar
  STREET = 0.55; // Abstand Hauswand zu Wegrand
const wrap = (a, m = Math.PI * 2) => a - Math.round(a / m) * m;
const boxy = (o) => (FOOT[o.t] && o.w) || o.t === 'field';
const wallHalf = (o) => ((o.h || 2) >= 3.4 ? 0.42 : 0.22);
const lines = new Map();
const wallPts = (o) => {
  const k = JSON.stringify(o.pts),
    c = lines.get(o.id);
  if (c?.k === k) return c.p;
  const e = o.t === 'fort' && corners(o.pts),
    p = o.pts.length > 1 ? sample(e ? [...e.P, ...(e.shut ? [e.P[0]] : [])].map((q) => [q[0], q[1], 1]) : o.pts, 0.5) : [];
  lines.set(o.id, { k, p });
  return p;
};
const towns = (W, skip) => W.items.filter((o) => ((o.t === 'wall' && (o.kind || 'mauer') === 'mauer') || (o.t === 'fort' && o.pts.length > 1)) && !skip(o));
// Stadtmauer: so weit reicht sie auf der Seite dieser Stelle, zur Stadt hin samt Wehrgang
const fortRand = (W, o, x, z) => {
  const { P, shut } = corners(o.pts),
    L = shut ? [...P, P[0]] : P,
    th = STARK[o.d] || STARK[2];
  if (L.length < 2) return th;
  let b = { d: 1e9 };
  for (let i = 1; i < L.length; i++) {
    const d = segD(L[i - 1], L[i], x, z);
    if (d < b.d) b = { d, p: L[i - 1], q: L[i] };
  }
  const { p, q } = b;
  if (((x - p[0]) * -(q[1] - p[1]) + (z - p[1]) * (q[0] - p[0])) * side(o, P, shut) > 0) return th;
  let w = null;
  for (const v of W.virt.values())
    if (v.t === 'fortw' && v.of === o.id && !v.low) {
      const d = segD(v.pts[0], v.pts[1], x, z);
      if (d < (w ? w.d : 12)) w = { d, v };
    }
  return th + (w ? podest(w.v) : ARTEN[o.art]?.st === 'palisade' ? 0.3 : 0.62);
};
// Abstand eines Grundrisses oder Punktes zum Haus o
const gapTo = (o, x, z, a = 0, b = 0) => {
  const [cx, cz] = local(o, x, z),
    [hx, hz] = half(o);
  return Math.max(Math.abs(cx) - hx - a, Math.abs(cz) - hz - b);
};
// Richtung zur Straße: Vorderseite schaut zum Weg
export function streetAt(W, p, reach = 9) {
  let b = null;
  for (const q of W.paths)
    for (const s of q.pts) {
      const d = hyp(s.x - p.x, s.z - p.z) - q.w / 2;
      if (d < (b ? b.d : reach)) {
        const n = (p.x - s.x) * -s.tz + (p.z - s.z) * s.tx > 0 ? -1 : 1;
        b = { d, r: Math.atan2(-s.tz * n, s.tx * n) };
      }
    }
  return b;
}
const houseAt = (W, p, reach, skip, a = 0, b = 0) => {
  let m = null;
  for (const o of W.items) {
    if (!boxy(o) || skip(o)) continue;
    const d = gapTo(o, p.x, p.z, a, b);
    if (d < (m ? m.d : reach)) m = { d, o };
  }
  return m;
};
const wallAt = (W, p, reach, skip) => {
  let m = null;
  for (const o of towns(W, skip))
    for (const s of wallPts(o)) {
      const d = hyp(s.x - p.x, s.z - p.z);
      if (d < (m ? m.d : reach)) {
        const n = (p.x - s.x) * -s.tz + (p.z - s.z) * s.tx > 0 ? 1 : -1;
        m = { d, r: Math.atan2(-s.tz * n, s.tx * n) };
      }
    }
  return m;
};
const never = () => false;
// Ausrichtung für etwas Neues: Nachbar, Straße, Stadtmauer, sonst zur Kamera
export function align(W, p, view, skip = never, size = 2.4) {
  const st = streetAt(W, p),
    h = houseAt(W, p, 4 + size, skip);
  if (h) {
    if (!st) return h.o.rot || 0;
    // eine der vier Richtungen des Nachbarn, die zur Straße schaut. Biegt die Straße stark ab, zählt die Straße
    const k = Math.round(wrap(st.r - (h.o.rot || 0)) / Q),
      r = (h.o.rot || 0) + k * Q;
    return Math.abs(wrap(st.r - r)) < 0.3 ? r : st.r;
  }
  if (st) return st.r;
  return wallAt(W, p, 7, skip)?.r ?? view.a;
}
// Kanten in der Nähe von it. box = [x0,x1,z0,z1] im Rahmen von it, side: welche Kanten sich bewegen dürfen
function best(W, it, box, sides, skip, zug = 0) {
  const [x0, x1, z0, z1] = box,
    r = { x: null, z: null },
    put = (side, at, w, mark, reach = REACH) => {
      if (!sides.includes(side)) return;
      const a = side[0],
        d = at - { x0, x1, z0, z1 }[side],
        s = Math.abs(d) * w;
      if (s < reach && (!r[a] || s < r[a].s)) r[a] = { s, d, side, at, mark };
      else if (zug && w === 1 && reach === REACH && s < reach + zug && !r[a]) {
        // weich: am inneren Rand ganz heran, am äußeren gar nicht
        const k = (reach + zug - s) / zug;
        r[a] = { s, d: d * k * k, side, at: at - d * (1 - k * k), mark: null };
      }
    },
    ov = (a0, a1, b0, b1, m) => a0 - m < b1 && a1 + m > b0;
  const flush = (cx, cz, hx, hz, w = 1) => {
    const X = [cx - hx, cx + hx],
      Z = [cz - hz, cz + hz];
    // steckt schon drin: auf dem kürzesten Weg hinausschieben, solange die Mitte draußen ist
    if (ov(z0, z1, ...Z, -0.01) && ov(x0, x1, ...X, -0.01)) {
      const l = [
        ['x1', X[0], x1 - X[0], Z, x1 - x0],
        ['x0', X[1], X[1] - x0, Z, x1 - x0],
        ['z1', Z[0], z1 - Z[0], X, z1 - z0],
        ['z0', Z[1], Z[1] - z0, X, z1 - z0],
      ]
        .filter((q) => sides.includes(q[0]) && q[2] > 0)
        .sort((a, b) => a[2] - b[2])[0];
      if (l) put(l[0], l[1], 0.5 * w, l[3], Math.max(REACH, l[4] * 0.55) / 2);
      return [X, Z];
    }
    if (ov(z0, z1, ...Z, 0.4)) {
      put('x1', X[0], w, Z);
      put('x0', X[1], w, Z);
    }
    if (ov(x0, x1, ...X, 0.4)) {
      put('z1', Z[0], w, X);
      put('z0', Z[1], w, X);
    }
    return [X, Z];
  };
  for (const o of W.items) {
    if (skip(o) || !(FOOT[o.t] || o.t === 'field')) continue;
    const [cx, cz] = local(it, o.x, o.z);
    if (hyp(cx, cz) > 40) continue;
    let [hx, hz] = half(o);
    if (o.r) {
      flush(cx, cz, hx * 0.88, hz * 0.88, 1);
      continue;
    }
    const df = (o.rot || 0) - (it.rot || 0),
      k = Math.round(df / Q);
    if (Math.abs(df - k * Q) > 0.03) continue;
    if (k & 1) [hx, hz] = [hz, hx];
    const [X, Z] = flush(cx, cz, hx, hz, 1);
    // Vorderkanten in eine Flucht, wenn die Häuser Seite an Seite stehen. Hintere Kante nur, wenn sie fast passt
    const f = ((k % 4) + 4) % 4,
      sx = Math.max(X[0] - x1, x0 - X[1]),
      sz = Math.max(Z[0] - z1, z0 - Z[1]);
    const in2 = sx < 0 && sz < 0;
    if (sx < REACH && (sx > -REACH || (in2 && sx > sz))) {
      put('z1', Z[1], f === 0 ? 0.62 : 1.5);
      put('z0', Z[0], f === 2 ? 0.62 : 1.5);
    }
    if (sz < REACH && (sz > -REACH || (in2 && sz > sx))) {
      put('x1', X[1], f === 1 ? 0.62 : 1.5);
      put('x0', X[0], f === 3 ? 0.62 : 1.5);
    }
  }
  // Wegränder und Stadtmauern: parallele Linien vor einer Kante
  const line = (pts, off, w) => {
    let a = [1e9, -1e9],
      b = [1e9, -1e9],
      ra = [1e9, -1e9],
      rb = [1e9, -1e9];
    const c = Math.cos(it.rot || 0),
      s = Math.sin(it.rot || 0);
    for (const q of pts) {
      const dx = q.x - it.x,
        dz = q.z - it.z,
        lx = dx * c - dz * s,
        lz = dx * s + dz * c,
        tx = Math.abs(q.tx * c - q.tz * s);
      if (tx > 0.9 && lx > x0 - 0.3 && lx < x1 + 0.3) {
        a = [Math.min(a[0], lz), Math.max(a[1], lz)];
        ra = [Math.min(ra[0], lx), Math.max(ra[1], lx)];
      } else if (tx < 0.42 && lz > z0 - 0.3 && lz < z1 + 0.3) {
        b = [Math.min(b[0], lx), Math.max(b[1], lx)];
        rb = [Math.min(rb[0], lz), Math.max(rb[1], lz)];
      }
    }
    if (a[0] < 1e9) {
      if (a[0] > (z0 + z1) / 2) put('z1', a[0] - off, w, ra);
      if (a[1] < (z0 + z1) / 2) put('z0', a[1] + off, w, ra);
    }
    if (b[0] < 1e9) {
      if (b[0] > (x0 + x1) / 2) put('x1', b[0] - off, w, rb);
      if (b[1] < (x0 + x1) / 2) put('x0', b[1] + off, w, rb);
    }
  };
  for (const p of W.paths) if (!skip(p.it)) line(p.pts, p.w / 2 + STREET, 0.9);
  for (const o of towns(W, skip)) line(wallPts(o), o.t === 'fort' ? fortRand(W, o, it.x, it.z) : wallHalf(o), 0.9);
  return r;
}
// gemeinsame Kante als Strecke in der Welt, für die Vorschau
const edges = (it, box, r) => {
  const f = new Frame(it.x, 0, it.z, it.rot || 0),
    [x0, x1, z0, z1] = box,
    o = [];
  for (const k of ['x', 'z']) {
    const c = r[k];
    if (!c?.mark) continue;
    const lo = Math.max(c.mark[0], k === 'x' ? z0 : x0),
      hi = Math.min(c.mark[1], k === 'x' ? z1 : x1);
    if (hi - lo < 0.3) continue;
    const p = (v) => {
      const q = k === 'x' ? f.p(c.at, 0, v) : f.p(v, 0, c.at);
      return [q[0], q[2]];
    };
    o.push([p(lo), p(hi)]);
  }
  return o;
};
const boxOf = (it) => {
  const [a, b] = half(it);
  return [-a, a, -b, b];
};
// ganzes Gebäude verschieben. turn: darf sich auch drehen, um anzudocken. Ändert it, gibt die gemeinsamen Kanten zurück
export function dock(W, it, skip = never, turn = true) {
  if (it.r && !it.w) {
    // Turm: genau auf die Stadtmauer
    const m = it.t === 'tower' && towns(W, skip).flatMap(wallPts).reduce((m, s) => {
      const d = hyp(s.x - it.x, s.z - it.z);
      return d < m.d ? { d, s } : m;
    }, { d: 1.6 });
    if (m?.s) Object.assign(it, { x: m.s.x, z: m.s.z });
    return [];
  }
  if (!it.w) return [];
  const [a, b] = half(it);
  if (turn) {
    const m = Math.min(a, b),
      h = houseAt(W, it, REACH, skip, m, m),
      near = (r, lim) => {
        const t = r + Math.round((it.rot - r) / Q) * Q;
        if (Math.abs(wrap(it.rot - t)) < lim) it.rot += wrap(t - it.rot);
      };
    if (h && h.d > -Math.min(...half(h.o)) - m) near(h.o.rot || 0, 0.8);
    else {
      const st = streetAt(W, it, b + 2.4) || wallAt(W, it, b + 1.8, skip);
      if (st) near(st.r, 0.6);
    }
  }
  const box = boxOf(it),
    r = best(W, it, box, ['x0', 'x1', 'z0', 'z1'], skip, turn ? ZUG : 0),
    f = new Frame(it.x, 0, it.z, it.rot || 0);
  // Straße biegt ab: Ecke an Ecke statt Lücke
  if (!r.x && !r.z) {
    const c = f.p(0, 0, b),
      my = [-a, a].map((u) => f.p(u, 0, b));
    let m = null;
    for (const o of W.items) {
      if (!boxy(o) || skip(o) || o.t !== it.t) continue;
      const dr = Math.abs(wrap((o.rot || 0) - (it.rot || 0)));
      if (dr > 0.65 || hyp(o.x - c[0], o.z - c[2]) > 24) continue;
      const g = new Frame(o.x, 0, o.z, o.rot || 0),
        [u, v] = half(o);
      [1, -1].forEach((s, i) => {
        const q = g.p(s * u, 0, v),
          d = hyp(q[0] - my[i][0], q[2] - my[i][2]);
        if (d < (m ? m.d : 1.5)) m = { d, x: q[0] - my[i][0], z: q[2] - my[i][2] };
      });
    }
    if (m) {
      it.x += m.x;
      it.z += m.z;
    }
    return [];
  }
  const p = f.p(r.x?.d || 0, 0, r.z?.d || 0);
  it.x = p[0];
  it.z = p[2];
  const nb = boxOf(it);
  for (const k of ['x', 'z'])
    if (r[k]) {
      r[k].at -= r[k].d;
      const o = r[k === 'x' ? 'z' : 'x']?.d || 0;
      if (r[k].mark) r[k].mark = r[k].mark.map((v) => v - o);
    }
  return edges(it, nb, r);
}
// Ecke oder Kante ziehen: p im Rahmen f0 = {x,z,rot}, fest steht der Ursprung. Gibt [lx, lz, Kanten]
export function stretch(W, f0, lx, lz, skip = never) {
  const box = [Math.min(0, lx), Math.max(0, lx), Math.min(0, lz), Math.max(0, lz)],
    r = best(W, f0, box, [lx < 0 ? 'x0' : 'x1', lz < 0 ? 'z0' : 'z1'], skip),
    x = lx + (r.x?.d || 0),
    z = lz + (r.z?.d || 0);
  // nicht über den festen Punkt springen
  if (x * lx < 0) r.x = null;
  if (z * lz < 0) r.z = null;
  const X = r.x ? x : lx,
    Z = r.z ? z : lz;
  return [X, Z, edges(f0, [Math.min(0, X), Math.max(0, X), Math.min(0, Z), Math.max(0, Z)], r)];
}
// Startpunkt eines aufgezogenen Hauses an Kanten der Umgebung setzen
export function corner(W, p, rot, skip = never) {
  const f0 = { x: p.x, z: p.z, rot },
    r = best(W, f0, [0, 0, 0, 0], ['x0', 'x1', 'z0', 'z1'], skip),
    q = new Frame(p.x, 0, p.z, rot).p(r.x?.d || 0, 0, r.z?.d || 0);
  return { ...p, x: q[0], z: q[2] };
}
// Mauerende an Turm oder Hauswand
export function wallEnd(W, p) {
  let b = null;
  for (const o of W.items) {
    if (!FOOT[o.t]) continue;
    if (o.r) {
      const d = hyp(o.x - p.x, o.z - p.z);
      if (d < o.r + 1 && (!b || d - o.r < b.d)) b = { d: d - o.r, x: o.x, z: o.z };
      continue;
    }
    const [x, z] = local(o, p.x, p.z),
      [hx, hz] = half(o),
      d = Math.max(Math.abs(x) - hx, Math.abs(z) - hz);
    if (Math.abs(d) > 1.3 || (b && d > b.d)) continue;
    const side = Math.abs(x) - hx > Math.abs(z) - hz,
      q = new Frame(o.x, 0, o.z, o.rot || 0).p(side ? Math.sign(x) * (hx - 0.1) : x, 0, side ? z : Math.sign(z) * (hz - 0.1));
    b = { d, x: q[0], z: q[2] };
  }
  return b;
}
