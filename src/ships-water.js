// Wasser aus Sicht der Schiffe: Wo ist Platz? Wo kann man anlegen? Welcher Weg führt von hier nach dort?
import * as Hafen from './harbor.js';
import { WL } from './shade.js';
import { hyp, clamp, lerp, sample, FOOT, TAU } from './util.js';
import { ART, breite } from './ships-model.js';
import { MEHR } from './mass.js';
export const RAND = 64 + MEHR; // weiter hinaus fährt kein Schiff
export const wrap = (a) => a - TAU * Math.round(a / TAU);
// Abstand zweier Strecken in der Ebene
const pd = (x, z, a, b, c, d) => {
  const e = c - a,
    f = d - b,
    t = clamp(((x - a) * e + (z - b) * f) / (e * e + f * f || 1));
  return hyp(x - a - e * t, z - b - f * t);
};
const sd = (p, q) => {
  const [a, b, c, d] = p,
    [e, f, g, h] = q,
    s = (x, z, u, v, m, n) => (m - x) * (v - z) - (n - z) * (u - x);
  if (s(a, b, c, d, e, f) * s(a, b, c, d, g, h) < 0 && s(e, f, g, h, a, b) * s(e, f, g, h, c, d) < 0) return 0;
  return Math.min(pd(a, b, e, f, g, h), pd(c, d, e, f, g, h), pd(e, f, a, b, c, d), pd(g, h, a, b, c, d));
};
// Schiff als Kapsel: [x, z, x, z, Halbmesser]
export const kapsel = (x, z, a, L, B) => {
  const e = Math.max(0, L / 2 - B * 0.35),
    s = Math.sin(a) * e,
    c = Math.cos(a) * e;
  return [x - s, z - c, x + s, z + c, B / 2];
};
// Alles, was im Wasser steht, außer Schiffen. tore: hier ist die Brücke offen (nur für Boote ohne Mast)
export function sperren(W, tore = []) {
  const l = [];
  for (const it of W.items) {
    const kopf = it.t === 'jetty' && W.M?.get(it.id)?.out.kopf;
    if (kopf) l.push(kopf);
    if (it.t === 'jetty' && it.pts?.length > 1) for (let i = 1; i < it.pts.length; i++) l.push([it.pts[i - 1][0], it.pts[i - 1][1], it.pts[i][0], it.pts[i][1], it.w / 2 + 0.2]);
    else if (FOOT[it.t] && W.T.h(it.x, it.z) < WL) l.push([it.x, it.z, it.x, it.z, it.r || Math.max(it.w, it.d) / 2]);
  }
  for (const p of [...W.paths, ...(W.stege || [])])
    for (const [a, b] of p.pts.br || [])
      for (let i = a; i < b; i += 3) {
        const u = p.pts[i],
          v = p.pts[Math.min(b, i + 3)];
        if (u && v && !tore.some((t) => t.id === p.id && Math.abs(((u.x + v.x) / 2 - t.x) * t.nz - ((u.z + v.z) / 2 - t.z) * t.nx) < t.w / 2)) l.push([u.x, u.z, v.x, v.z, p.w / 2 + 0.15]);
      }
  for (const o of Hafen.sperre?.(W) || []) l.push([o.x, o.z, o.x, o.z, o.r]);
  return l;
}
// Liegeplätze: {x, z Mitte an der Kante, a Richtung der Kante, nx, nz zum Wasser, len, y Höhe des Bodens, id}
export function plaetze(W) {
  const l = [],
    frei = (x, z) => W.T.h(x, z) < WL - 0.3;
  for (const b of Hafen.berths?.(W) || []) {
    const a = b.rot || 0;
    let [nx, nz] = [Math.cos(a), -Math.sin(a)];
    // side +1: der Kai liegt auf der +x-Seite, das Wasser also gegenüber
    const d = (s) => W.T.h(b.x + nx * s * 1.6, b.z + nz * s * 1.6);
    const s = -b.side || (d(1) <= d(-1) ? 1 : -1);
    nx *= s;
    nz *= s;
    l.push({ x: b.x, z: b.z, a, nx, nz, len: b.len || 8, y: b.y ?? WL + 0.8, id: b.id, it: parseInt(b.id) });
  }
  for (const it of W.items) {
    if (it.t !== 'jetty' || !(it.pts?.length > 1) || l.some((b) => b.it === it.id)) continue;
    const s = sample(it.pts, 0.5),
      wet = s.map((q) => frei(q.x, q.z)),
      y = WL + 0.72;
    // gerade Stücke im tiefen Wasser suchen
    for (let i = s.length - 1; i > 2; ) {
      let j = i;
      while (j > 0 && wet[j - 1] && s[j - 1].tx * s[i].tx + s[j - 1].tz * s[i].tz > 0.97 && (i - j) * 0.5 < 16) j--;
      const len = (i - j) * 0.5;
      if (wet[i] && len > 1.8) {
        const m = s[(i + j) >> 1],
          a = Math.atan2(s[i].x - s[j].x, s[i].z - s[j].z);
        for (const k of [-1, 1]) {
          const nx = Math.cos(a) * k,
            nz = -Math.sin(a) * k;
          l.push({ x: m.x + (nx * it.w) / 2, z: m.z + (nz * it.w) / 2, a, nx, nz, len, y, id: it.id + ':' + i + k, it: it.id });
        }
      }
      i = Math.min(j, i - 1);
    }
  }
  return l;
}
const PL = [
  [0, 1],
  [1, 0],
  [-1, 0],
  [0.55, 0.9],
  [-0.55, 0.9],
  [0.9, 0.35],
  [-0.9, 0.35],
];
// Umgebung für viele Prüfungen hintereinander. self: das Schiff selbst zählt nicht
export function lage(W, self, andere = [], tore) {
  const H = [...sperren(W, tore), ...andere],
    tief = (x, z, t) => x * x + z * z < RAND * RAND && W.T.h(x, z) < WL - t;
  const passt = (x, z, a, L, B, luft = 0.1) => {
    const t = L < 5 ? 0.24 : 0.36,
      s = Math.sin(a),
      c = Math.cos(a);
    for (const [u, v] of PL)
      for (const e of v ? [-1, 1] : [0]) {
        const f = (u * L) / 2,
          g = (e * v * B) / 2;
        if (!tief(x + s * f + c * g, z + c * f - s * g, t)) return false;
      }
    const k = kapsel(x, z, a, L, B);
    for (const h of H) if (sd(k, h) < h[4] + k[4] + luft) return false;
    return true;
  };
  return { W, self, H, tief, passt, B: null };
}
// Art, die zu dieser Länge passt
export const artFuer = (L, wahl) => {
  const l = wahl ? [wahl] : [];
  for (const k of [...l, ...(L < 4.5 ? ['boot'] : L < 6.4 ? ['fischer'] : L < 9 ? ['kahn'] : L < 13 ? ['kogge'] : ['karavelle']), 'fischer', 'boot']) if (L >= ART[k].L[0] - 0.01) return k;
  return 'boot';
};
const DA = [0, 0.26, -0.26, 0.52, -0.52, 0.79, -0.79, 1.05, -1.05, 1.31, -1.31, 1.57];
// Nächster Platz zu einem Wunsch. Rückgabe {x, z, a, L, k, B, b: Liegeplatz} oder null
export function platz(E, w, { snap = true, weit = 15, fest = false } = {}) {
  let best = null;
  const put = (x, z, a, L, k, c, b) => {
    if (!best || c < best.c) best = { x, z, a, L, k, B: breite(k, L), c, b };
  };
  for (const s of [1, 0.86, 0.72, 0.58, 0.45, 0.34]) {
    const L = Math.max(2.9, w.L * s),
      k = s === 1 ? w.k : artFuer(L, w.k),
      B = breite(k, L),
      p0 = (1 - s) * 14;
    if (best && best.c < p0 - 4.5) break; // lieber etwas kleiner und dafür längsseits
    // längsseits an Kai und Steg
    if (snap)
      for (const b of (E.B ??= plaetze(E.W))) {
        const dx = w.x - b.x,
          dz = w.z - b.z,
          u = dx * Math.sin(b.a) + dz * Math.cos(b.a),
          v = dx * b.nx + dz * b.nz;
        if (Math.abs(u) > b.len / 2 + L * 0.45 || v < -2 || v > B / 2 + 2.8) continue;
        const da = wrap(w.a - b.a),
          fl = Math.abs(da) > Math.PI / 2,
          a = fl ? b.a + Math.PI : b.a,
          m = Math.max(0, (b.len - L * 0.7) / 2),
          o = B / 2 + 0.34;
        for (const q of [u, u + 1.2, u - 1.2, u + 2.6, u - 2.6, 0]) {
          const e = clamp(q, -m, m),
            x = b.x + Math.sin(b.a) * e + b.nx * o,
            z = b.z + Math.cos(b.a) * e + b.nz * o;
          if (!E.passt(x, z, a, L, B, 0.06)) continue;
          put(x, z, a, L, k, p0 + Math.abs(e - u) * 0.3 - (k === w.k ? 4.5 : 1), b); // die gewählte Art bleibt
          break;
        }
      }
    if (fest) {
      if (E.passt(w.x, w.z, w.a, L, B)) put(w.x, w.z, w.a, L, k, p0);
      continue;
    }
    for (let r = 0; r < weit; r += 0.7) {
      if (best && p0 + r > best.c) break;
      const n = r ? Math.ceil(r * 4) : 1;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * TAU + w.a,
          x = w.x + Math.sin(t) * r,
          z = w.z + Math.cos(t) * r;
        if (!E.tief(x, z, 0.36)) continue;
        for (const d of DA) {
          const c = p0 + r + Math.abs(d) * 1.6;
          if (best && c >= best.c) break;
          if (E.passt(x, z, w.a + d, L, B)) {
            put(x, z, w.a + d, L, k, c);
            break;
          }
        }
      }
    }
  }
  return best;
}
// ---------- Seekarte: freier Abstand je Feld, für Routen ----------
const C = 0.8,
  N = 166 + Math.round((MEHR * 2) / C),
  O = (-N * C) / 2;
export class Karte {
  constructor(W) {
    this.W = W;
    this.f = new Float32Array(N * N);
    this.g = new Float32Array(N * N);
    this.v = new Int32Array(N * N);
    this.hp = [];
  }
  build(E) {
    const f = this.f,
      dia = C * Math.SQRT2;
    for (let j = 0, k = 0; j < N; j++)
      for (let i = 0; i < N; i++, k++) {
        const x = O + (i + 0.5) * C,
          z = O + (j + 0.5) * C;
        f[k] = i && j && i < N - 1 && j < N - 1 && E.tief(x, z, 0.36) ? 99 : 0;
      }
    for (const h of E.H) {
      const r = h[4] + 0.2,
        q = (v) => clamp(Math.floor((v - O) / C), 0, N - 1);
      for (let j = q(Math.min(h[1], h[3]) - r); j <= q(Math.max(h[1], h[3]) + r); j++)
        for (let i = q(Math.min(h[0], h[2]) - r); i <= q(Math.max(h[0], h[2]) + r); i++) if (pd(O + (i + 0.5) * C, O + (j + 0.5) * C, ...h) < r) f[j * N + i] = 0;
    }
    for (let k = N + 1; k < N * N - 1; k++) if (f[k]) f[k] = Math.min(f[k], f[k - 1] + C, f[k - N] + C, f[k - N - 1] + dia, f[k - N + 1] + dia);
    for (let k = N * N - N - 2; k > 0; k--) if (f[k]) f[k] = Math.min(f[k], f[k + 1] + C, f[k + N] + C, f[k + N + 1] + dia, f[k + N - 1] + dia);
  }
  k(x, z) {
    return clamp(Math.floor((z - O) / C), 0, N - 1) * N + clamp(Math.floor((x - O) / C), 0, N - 1);
  }
  luft(x, z) {
    return this.f[this.k(x, z)];
  }
  p(k) {
    return [O + ((k % N) + 0.5) * C, O + (((k / N) | 0) + 0.5) * C];
  }
  // Nächstes Feld mit genug Luft
  nah(x, z, need, weit = 18) {
    let b = null,
      bd = weit;
    const f = this.f;
    if (this.luft(x, z) >= need) return [x, z];
    const q = (v) => clamp(Math.floor((v - O) / C), 0, N - 1),
      [i0, i1, j0, j1] = [q(x - weit), q(x + weit), q(z - weit), q(z + weit)];
    for (let j = j0; j <= j1; j++)
      for (let i = i0, k = j * N + i0; i <= i1; i++, k++)
        if (f[k] >= need) {
          const p = this.p(k),
            d = hyp(p[0] - x, p[1] - z);
          if (d < bd) {
            bd = d;
            b = p;
          }
        }
    return b;
  }
  frei(a, b, need) {
    const l = hyp(b[0] - a[0], b[1] - a[1]);
    for (let s = 0; s <= l; s += C * 0.6) if (this.luft(lerp(a[0], b[0], s / (l || 1)), lerp(a[1], b[1], s / (l || 1))) < need) return false;
    return true;
  }
  // Weg von a nach b, enge Stellen kosten, Land ist tabu
  weg(a, b, need) {
    const { f, g, v, hp } = this,
      s = this.k(...a),
      e = this.k(...b),
      ex = e % N,
      ez = (e / N) | 0,
      H = (k) => hyp((k % N) - ex, ((k / N) | 0) - ez);
    g.fill(1e9);
    hp.length = 0;
    g[s] = 0;
    v[s] = -1;
    const push = (c, k) => {
      let i = hp.length;
      hp.push([c, k]);
      while (i && hp[(i - 1) >> 1][0] > c) {
        hp[i] = hp[(i - 1) >> 1];
        i = (i - 1) >> 1;
      }
      hp[i] = [c, k];
    };
    push(H(s), s);
    while (hp.length) {
      const [c, k] = hp[0],
        l = hp.pop();
      if (hp.length) {
        let i = 0;
        for (;;) {
          let j = i * 2 + 1;
          if (j >= hp.length) break;
          if (j + 1 < hp.length && hp[j + 1][0] < hp[j][0]) j++;
          if (hp[j][0] >= l[0]) break;
          hp[i] = hp[j];
          i = j;
        }
        hp[i] = l;
      }
      if (k === e) break;
      if (c - H(k) > g[k] + 1e-3) continue;
      for (const [d, w] of [[1, 1], [-1, 1], [N, 1], [-N, 1], [N + 1, 1.414], [N - 1, 1.414], [-N + 1, 1.414], [-N - 1, 1.414]]) {
        const n = k + d;
        if (n < 0 || n >= N * N || (f[n] <= 0 && n !== e)) continue;
        const q = g[k] + w * (1 + 7 * Math.max(0, need - f[n]) + 0.6 * Math.max(0, need + 1.6 - f[n]));
        if (q < g[n] - 1e-4) {
          g[n] = q;
          v[n] = k;
          push(q + H(n), n);
        }
      }
    }
    if (g[e] > 1e8) return null;
    const o = [];
    for (let k = e; k >= 0; k = v[k]) o.push(this.p(k));
    o.reverse();
    o[0] = a;
    o[o.length - 1] = b;
    return o;
  }
  // Ganze Route durch alle Punkte, gleichmäßig und rund. Rückgabe [[x, z], ...] im Abstand von etwa einem Meter
  route(pts, need, rund) {
    const l = [];
    for (const p of pts) {
      const q = this.nah(p[0], p[1], need) || this.nah(p[0], p[1], need * 0.6);
      if (q && (!l.length || hyp(q[0] - l.at(-1)[0], q[1] - l.at(-1)[1]) > 0.8)) l.push(q);
    }
    if (l.length < 2) return null;
    if (rund) l.push(l[0]);
    let o = [l[0]];
    for (let i = 1; i < l.length; i++) {
      const a = o.at(-1),
        w = this.frei(a, l[i], need) ? [a, l[i]] : this.weg(a, l[i], need);
      if (w) o.push(...w.slice(1));
    }
    if (o.length < 2) return null;
    const eng = () => {
      const r = [o[0]];
      let rest = 0;
      for (let i = 1; i < o.length; i++) {
        const [a, b] = [o[i - 1], o[i]],
          d = hyp(b[0] - a[0], b[1] - a[1]);
        for (let s = 1 - rest; s <= d; s += 1) r.push([lerp(a[0], b[0], s / d), lerp(a[1], b[1], s / d)]);
        rest = (rest + d) % 1;
      }
      if (hyp(r.at(-1)[0] - o.at(-1)[0], r.at(-1)[1] - o.at(-1)[1]) > 0.4) r.push(o.at(-1));
      o = r;
    };
    eng();
    // glätten, aber nicht an Land
    for (let n = 0; n < 60; n++)
      for (let i = rund ? 0 : 1; i < o.length - 1; i++) {
        const a = o[i ? i - 1 : o.length - 2],
          b = o[i + 1],
          q = [(o[i][0] * 2 + a[0] + b[0]) / 4, (o[i][1] * 2 + a[1] + b[1]) / 4],
          lu = this.luft(...q);
        if (lu >= need || lu >= this.luft(...o[i])) o[i] = q;
        if (rund && !i) o[o.length - 1] = o[0];
      }
    eng();
    return o;
  }
}
