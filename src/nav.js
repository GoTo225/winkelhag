// Wegenetz als Raster: wo kann man gehen, fahren, rudern? Dazu eine Wegsuche, die sich über mehrere Bilder verteilt.
import { rectSides, Frame } from './geo.js';
import { WL } from './shade.js';
import { gestaut } from './land.js';
import { tore, SEICHT } from './durchfahrt.js';
import { hyp, clamp, half, FOOT, KLEIN, inside, sample } from './util.js';
import { MEHR, FACH } from './mass.js';
import { umkreis } from './fluegel.js';
export const CS = 0.5,
  NN = 268 + MEHR * 4,
  O = (-NN * CS) / 2;
const R2 = Math.SQRT2,
  // feste Sperren um Einzelstücke: Radius
  DR = { well: 1.35, fountain: 2.45, lamp: 0.35, fire: 1.05, hay: 1.1, scare: 0.35, sign: 0.4, shrine: 0.85 };
export const ci = (v) => clamp(((v - O) / CS) | 0, 0, NN - 1),
  cc = (i) => O + (i + 0.5) * CS;
// Durchgänge durch Gebäude (umbau-loch.js) sind Wege mit eigener Höhe
const gaenge = (W) =>
  [...W.M.values()].flatMap((n) =>
    (n.out?.loch || [])
      .filter((l) => l.durch)
      .map((l) => {
        const pts = [],
          L = l.D + 2.2,
          m = Math.ceil(L / 0.4);
        for (let i = 0; i <= m; i++) {
          const s = (i * L) / m,
            w = 1.1 - s,
            x = l.x + l.n[0] * w,
            z = l.z + l.n[2] * w;
          pts.push({ x, z, y: w > 0.3 || w < -l.D - 0.3 ? W.T.h(x, z) : l.y + l.st * w, tx: -l.n[0], tz: -l.n[2], s });
        }
        pts.br = [[0, pts.length - 1]]; // eigene Höhe wie auf einer Brücke
        return { id: 'gang', gang: 1, w: l.w + 0.2, pts };
      }),
  );
export class Nav {
  // plan: nur zum Rechnen eines neuen Plans, ohne die Felder der Wegsuche
  constructor(W, plan) {
    const n = NN * NN;
    this.W = W;
    this.c = new Uint8Array(n); // 0 gesperrt, sonst Kosten
    this.solid = new Uint8Array(n);
    this.pi = new Int16Array(n); // Weg
    this.pk = new Int16Array(n);
    this.pd = new Float32Array(n);
    this.d = new Uint8Array(n); // Abstand zum nächsten Hindernis in Zellen mal 3
    this.wd = new Uint8Array(n); // dasselbe fürs Wasser: Abstand zum Ufer
    this.comp = new Int16Array(n);
    this.wcomp = new Int16Array(n);
    this.heap = new Int32Array(plan ? n : n * 2);
    if (!plan) {
      this.gs = new Float32Array(n);
      this.from = new Int32Array(n);
      this.st = new Int32Array(n);
      this.hk = new Float32Array(n * 2);
    }
    this.gen = 0;
    this.Q = [];
    this.cache = new WeakMap();
    this.v = 0;
    this.csize = [];
    this.wsize = [];
    this.tore = []; // Durchfahrten unter Brücken
    this.wgr = []; // so viel Wasser hängt über Durchfahrten zusammen
  }
  // Umriss eines Baus auf Körperhöhe aus seiner Geometrie lesen
  shape(n) {
    let l = this.cache.get(n);
    if (l) return l;
    l = [];
    const a = n.mesh?.geometry?.attributes?.position;
    if (a?.array instanceof Float32Array && !a.isInterleavedBufferAttribute) {
      const p = a.array,
        m = new Map(),
        h = this.W.T;
      let lk = -1,
        ly = 0;
      for (let i = 0; i < p.length; i += 6) {
        const x = p[i],
          z = p[i + 2],
          k = ci(z) * NN + ci(x);
        if (k !== lk) {
          lk = k;
          ly = h.h(x, z);
        }
        const y = p[i + 1] - ly;
        if (y > 0.4 && y < 1.75) m.set(k, (m.get(k) || 0) + 1);
      }
      for (const [k, c] of m) if (c > 2) l.push(k);
    }
    this.cache.set(n, l);
    return l;
  }
  // Der neue Plan entsteht in Häppchen auf einem zweiten Satz Felder, nach jedem yield darf ein neues Bild kommen.
  // Bis zum Tausch gilt für alle der alte Plan vollständig
  *plan() {
    const N = (this.neu ??= new Nav(this.W, true));
    N.cache = this.cache;
    yield* N.build();
    return N;
  }
  tausch() {
    const N = this.neu;
    for (const k of ['c', 'solid', 'pi', 'pk', 'pd', 'd', 'wd', 'comp', 'wcomp', 'csize', 'wsize', 'lines', 'brk', 'fields', 'tore', 'wgr', 'road']) [this[k], N[k]] = [N[k], this[k]];
    this.alt = null;
    this.v++;
    this.Q = this.Q.filter((q) => (q.cb(null), false));
    this.job = null;
  }
  *build() {
    const W = this.W,
      H = W.T,
      { c, solid, pi, pk, pd } = this,
      n = NN * NN;
    solid.fill(0);
    pi.fill(-1);
    pd.fill(99);
    const box = (x0, z0, x1, z1, f) => {
      const a = ci(x0),
        b = ci(x1),
        d = ci(z1);
      for (let j = ci(z0); j <= d; j++) for (let i = a; i <= b; i++) f(j * NN + i, cc(i), cc(j));
    };
    // Boden und Wasser
    const tv = W.tv + W.lv;
    if (this.tv !== tv) {
      const e = (this.hh ??= new Float32Array(n)),
        g = (this.g0 ??= new Uint8Array(n)),
        w = (this.w0 ??= new Uint8Array(n));
      this.tv = NaN; // erst am Ende gültig, der Umbau kann unterwegs abbrechen
      for (let j = 0, k = 0; j < NN; j++) {
        if (j % 40 === 39) yield;
        for (let i = 0; i < NN; i++, k++) e[k] = H.h(cc(i), cc(j));
      }
      for (let j = 1; j < NN - 1; j++) {
        if (j % 40 === 39) yield;
        for (let i = 1; i < NN - 1; i++) {
          const k = j * NN + i,
            r = cc(i) ** 2 + cc(j) ** 2;
          g[k] = r > (65 + MEHR) ** 2 || e[k] < WL + 0.1 || Math.abs(e[k + 1] - e[k - 1]) + Math.abs(e[k + NN] - e[k - NN]) > 1.7 ? 0 : 26;
          w[k] = e[k] < WL - 0.42 && r < (63 + MEHR) ** 2 && !gestaut(cc(i), cc(j)) ? 200 : 0;
        }
      }
      this.tv = tv;
    }
    yield;
    c.set(this.g0);
    this.wd.set(this.w0);
    // Wege, auf Brücken mit eigener Höhe
    // eigene Kopie: bis zum nächsten Bau gelten die alten Wege
    const ways = [...W.paths, ...(W.stege || []), ...gaenge(W)]; // Stege im Hafen zählen wie Brücken
    this.lines = ways.map((p) => p.pts);
    for (const [q, p] of ways.entries()) {
      const w = p.w / 2;
      p.pts.forEach((s, k) =>
        box(s.x - w, s.z - w, s.x + w, s.z + w, (e, x, z) => {
          const d = hyp(x - s.x, z - s.z);
          if (d < w - 0.05 && d < pd[e]) {
            pd[e] = d;
            pi[e] = q;
            pk[e] = k;
          }
        }),
      );
      if (FACH > 1) yield;
    }
    this.brk = ways.map((p) => {
      const b = new Uint8Array(p.pts.length);
      for (const [a, e] of p.pts.br || []) b.fill(1, a, e + 1);
      return b;
    });
    for (let k = 0; k < n; k++)
      if (pi[k] >= 0) {
        const p = ways[pi[k]],
          b = this.brk[pi[k]][pk[k]];
        if (hyp(cc(k % NN), cc((k / NN) | 0)) < 66 + MEHR) c[k] = b && pd[k] > p.w / 2 - 0.3 ? 0 : 10;
      }
    yield;
    const core = (k, m) => pi[k] >= 0 && pd[k] < ways[pi[k]].w / 2 - m;
    // Gebäude, Mauern, Felder, Einzelstücke, Bäume
    this.fields = [];
    for (const it of W.all) {
      yield;
      const m = W.M.get(it.id);
      if (FOOT[it.t]) {
        const r = umkreis(it),
          pass = it.t === 'house' || it.t === 'barn' || it.t === 'keep';
        box(it.x - r - 1, it.z - r - 1, it.x + r + 1, it.z + r + 1, (k, x, z) => {
          if (inside(it, x, z, 0.34) && !((pass || ways[pi[k]]?.gang) && core(k, 0.25))) solid[k] = 1;
        });
      }
      if (m && (FOOT[it.t] || KLEIN[it.t] || it.t === 'wall')) for (const k of this.shape(m)) if (!core(k, it.t === 'wall' ? 0.3 : ways[pi[k]]?.gang ? 0.32 : 0.55)) solid[k] = 1;
      if (it.t === 'wall' && it.pts.length > 1) {
        const w = it.kind === 'mauer' || !it.kind ? 0.75 : 0.55;
        for (const s of sample(it.pts, 0.4))
          box(s.x - w, s.z - w, s.x + w, s.z + w, (k, x, z) => {
            if (hyp(x - s.x, z - s.z) < w && !core(k, 0.3)) solid[k] = 1;
          });
      } else if (it.t === 'deco' && it.k !== 'boat') {
        const f = new Frame(it.x, 0, it.z, it.rot || 0),
          b = { stall: [2, 1.15], cart: [1.8, 0.8], bees: [1.25, 0.5] }[it.k],
          R = DR[it.k] || 0.8;
        box(it.x - 3, it.z - 3, it.x + 3, it.z + 3, (k, x, z) => {
          if (b) {
            const dx = x - it.x,
              dz = z - it.z,
              u = dx * f.c - dz * f.s,
              v = dx * f.s + dz * f.c;
            if (Math.abs(u) < b[0] + 0.1 && Math.abs(v) < b[1] + 0.1) solid[k] = 1;
          } else if (hyp(x - it.x, z - it.z) < R + 0.15) solid[k] = 1;
        });
        if (it.k === 'fire')
          for (const a of [0.5, 2.4, 4.4]) {
            const q = f.sub(0, 0, 0, a).p(0, 0, 1.5);
            box(q[0] - 0.5, q[2] - 0.5, q[0] + 0.5, q[2] + 0.5, (k) => (solid[k] = 1));
          }
      } else if (it.t === 'deco')
        box(it.x - 2, it.z - 2, it.x + 2, it.z + 2, (k, x, z) => {
          if (hyp(x - it.x, z - it.z) < 1.9) this.wd[k] = 0;
        });
      else if (it.t === 'field') {
        const al = it.w >= it.d,
          L = al ? it.w : it.d,
          B = al ? it.d : it.w,
          f = new Frame(it.x, 0, it.z, it.rot + (al ? 0 : Math.PI / 2)),
          r = hyp(it.w, it.d) / 2 + 0.6,
          gates = [];
        // Lücke im Flechtzaun wie in props.js
        for (const s of rectSides(f, L / 2 + 0.25, B / 2 + 0.25, 0)) {
          let u = 0;
          while (u <= s.L * 0.4) u += 1.4;
          if (u < s.L - 0.3) gates.push({ a: s.at(u + 0.65, 0, -0.9), b: s.at(u + 0.65, 0, 0.8) });
        }
        box(it.x - r, it.z - r, it.x + r, it.z + r, (k, x, z) => {
          if (!inside(it, x, z, 0.55) || pi[k] >= 0) return;
          if (inside(it, x, z, -0.1)) c[k] = c[k] && 90;
          else if (!gates.some((g) => hyp((g.a[0] + g.b[0]) / 2 - x, (g.a[2] + g.b[2]) / 2 - z) < 0.55)) solid[k] = 1;
        });
        this.fields.push({ it, gates });
      }
    }
    yield;
    let zahl = 0;
    for (const t of W.nat.vis || []) {
      if (++zahl % 250 === 0) yield;
      const R = (t.k === 'busch' ? 0.65 : t.k === 'fels' ? 0.85 : 0.42) * t.s;
      box(t.x - R, t.z - R, t.x + R, t.z + R, (k, x, z) => {
        if (hyp(t.x - x, t.z - z) < R + 0.1) solid[k] = 1;
      });
    }
    // was die Bauten selbst um sich herum abgestellt haben
    for (const m of [...W.M.values(), ...W.verbund.M.values(), ...W.zu.da])
      for (const [x, z, r] of m.out?.obst || [])
        box(x - r, z - r, x + r, z + r, (k, a, b) => {
          if (hyp(a - x, b - z) < r) {
            solid[k] = 1;
            if (m.out.dam) this.wd[k] = 0;
          }
        });
    // hochgezogene Zugbrücken
    for (const [x, z, r] of W.sperre || [])
      box(x - r, z - r, x + r, z + r, (k, a, b) => {
        if (hyp(a - x, b - z) < r) solid[k] = 1;
      });
    yield;
    for (const p of W.paths) {
      const m = W.M.get(p.id);
      for (const [x, z] of m?.out?.lamps || []) {
        const k = ci(z) * NN + ci(x);
        if (!core(k, 0.4)) solid[k] = 1;
      }
    }
    yield;
    for (let k = 0; k < n; k++) if (solid[k]) c[k] = 0;
    // Brücken sperren das Wasser für Boote
    for (let k = 0; k < n; k++) if (pi[k] >= 0) this.wd[k] = 0;
    if (FACH > 1) yield;
    yield* this.dist(this.d, c);
    yield;
    yield* this.dist(this.wd, this.wd);
    yield;
    // dicht an Wänden etwas teurer, damit man nicht an Fassaden schrammt
    for (let k = 0; k < n; k++) if (c[k] && this.d[k] <= 3) c[k] += 6;
    yield* this.label(this.comp, this.csize, c, 0);
    yield;
    yield* this.label(this.wcomp, this.wsize, this.wd, SEICHT - 1);
    yield;
    this.tore = yield* tore(W, this);
    const up = this.wsize.map((_, i) => i),
      root = (i) => (up[i] === i ? i : root(up[i]));
    for (const t of this.tore) up[root(this.wcomp[this.k(...t.e[0])])] = root(this.wcomp[this.k(...t.e[1])]);
    const s = this.wsize.map(() => 0);
    this.wsize.forEach((q, i) => (s[root(i)] += q));
    this.wgr = up.map((_, i) => s[root(i)]);
  }
  // Freie Sicht übers Wasser?
  wfrei(x, z, X, Z) {
    const d = hyp(X - x, Z - z),
      n = Math.ceil(d / 0.4);
    for (let i = 1; i <= n; i++) if (this.wd[this.k(x + ((X - x) * i) / n, z + ((Z - z) * i) / n)] < SEICHT) return false;
    return true;
  }
  // Nächste befahrbare Zelle, falls ein Boot etwas zu dicht ans Ufer getrieben ist. -1: keine
  wnah(x, z) {
    let b = this.k(x, z),
      bd = 9;
    if (this.wcomp[b] >= 0) return b;
    b = -1;
    for (let u = -2; u <= 2; u += CS)
      for (let v = -2; v <= 2; v += CS) {
        const k = this.k(x + u, z + v),
          d = hyp(u, v);
        if (this.wcomp[k] >= 0 && d < bd) {
          bd = d;
          b = k;
        }
      }
    return b;
  }
  // Weg übers Wasser als kurze Liste von Punkten [x, z], ohne den Start. null: kein Weg
  wasserweg(x, z, X, Z) {
    if (this.wfrei(x, z, X, Z)) return [[X, Z]];
    const s = this.wnah(x, z),
      e = this.k(X, Z),
      { wd, wcomp } = this;
    if (s < 0 || wcomp[s] !== wcomp[e]) return null;
    // vom Ziel her fluten, dann dem kürzesten Weg folgen und Ecken abschneiden
    const v = (this.wv ??= new Int32Array(NN * NN)).fill(-1),
      q = (this.wq ??= new Int32Array(NN * NN));
    let n = 1;
    q[0] = v[e] = e;
    for (let i = 0; i < n && v[s] < 0; i++)
      for (const d of [1, -1, NN, -NN]) {
        const f = q[i] + d;
        if (v[f] >= 0 || wd[f] < SEICHT) continue;
        v[f] = q[i];
        q[n++] = f;
      }
    if (v[s] < 0) return null;
    const l = [];
    let a = [x, z],
      b = null;
    for (let k = s; ; k = v[k]) {
      const p = k === e ? [X, Z] : [cc(k % NN), cc((k / NN) | 0)];
      if (b && !this.wfrei(...a, ...p)) l.push((a = b));
      b = p;
      if (k === e) break;
    }
    l.push(b);
    return l;
  }
  *dist(d, src) {
    const n = NN * NN;
    for (let k = 0; k < n; k++) d[k] = src[k] ? 200 : 0;
    for (let k = NN + 1; k < n; k++) {
      if (k % 80000 === 0) yield;
      let v = d[k];
      if (!v) continue;
      let u = d[k - 1] + 3;
      if (u < v) v = u;
      if ((u = d[k - NN] + 3) < v) v = u;
      if ((u = d[k - NN - 1] + 4) < v) v = u;
      if ((u = d[k - NN + 1] + 4) < v) v = u;
      d[k] = v;
    }
    for (let k = n - NN - 2; k >= 0; k--) {
      if (k % 80000 === 0) yield;
      let v = d[k];
      if (!v) continue;
      let u = d[k + 1] + 3;
      if (u < v) v = u;
      if ((u = d[k + NN] + 3) < v) v = u;
      if ((u = d[k + NN + 1] + 4) < v) v = u;
      if ((u = d[k + NN - 1] + 4) < v) v = u;
      d[k] = v;
    }
  }
  // zusammenhängende Flächen nummerieren
  *label(a, size, v, lim) {
    a.fill(-1);
    size.length = 0;
    const st = this.heap,
      N2 = NN * NN;
    let z = 0;
    for (let k = 0; k < N2; k++) {
      if (a[k] >= 0 || v[k] <= lim) continue;
      let n = 0,
        s = 1;
      const id = size.length;
      st[0] = k;
      a[k] = id;
      while (s) {
        const e = st[--s];
        n++;
        if (++z % 60000 === 0) yield;
        for (let o = 0; o < 4; o++) {
          const f = e + (o === 0 ? 1 : o === 1 ? -1 : o === 2 ? NN : -NN);
          if (f >= 0 && f < N2 && a[f] < 0 && v[f] > lim) {
            a[f] = id;
            st[s++] = f;
          }
        }
      }
      size.push(n);
    }
  }
  k(x, z) {
    return ci(z) * NN + ci(x);
  }
  free(x, z) {
    return this.c[ci(z) * NN + ci(x)] > 0;
  }
  // Fläche nachträglich sperren, etwa unter einem Stapel. test(x, z) sagt, ob die Zelle dazugehört
  sperr(x, z, r, test) {
    for (let j = ci(z - r); j <= ci(z + r); j++) for (let i = ci(x - r); i <= ci(x + r); i++) if (test(cc(i), cc(j))) this.c[j * NN + i] = 0;
  }
  // Der Plan wird erst neu, wenn kurz Ruhe ist. Eine abgerissene oder verschobene Brücke trägt aber sofort niemanden mehr:
  // ihre Zellen sperren und merken. Liefert true, wenn eine fehlt
  pruef() {
    const W = this.W,
      heute = [...W.paths, ...(W.stege || []), ...gaenge(W)],
      eck = (p) => [p[0], p[p.length >> 1], p[p.length - 1]],
      gleich = (a, b) => a === b || (a.length === b.length && eck(a).every((s, i) => hyp(s.x - eck(b)[i].x, s.z - eck(b)[i].z) + Math.abs(s.y - eck(b)[i].y) < 0.02));
    let weg = false;
    this.alt = null;
    this.lines?.forEach((l, q) => {
      if (!l.length || !this.brk[q].includes(1) || heute.some((p) => gleich(p.pts, l))) return;
      (this.alt ??= new Map()).set(q, heute);
      l.forEach((s, i) => {
        if (!this.brk[q][i]) return;
        for (let j = ci(s.z - 2.5); j <= ci(s.z + 2.5); j++)
          for (let e = ci(s.x - 2.5); e <= ci(s.x + 2.5); e++) {
            const k = j * NN + e;
            if (this.pi[k] === q && this.pk[k] === i && this.c[k] && this.jetzt(heute, cc(e), cc(j)) === null) {
              this.c[k] = 0;
              weg = true;
            }
          }
      });
    });
    return weg;
  }
  // Höhe der Brücke, die jetzt hier steht, sonst null
  jetzt(ways, x, z) {
    let y = null,
      b = 1e9;
    for (const p of ways)
      for (const [a, e] of p.pts.br || [])
        for (let i = a; i <= e; i++) {
          const s = p.pts[i],
            d = hyp(x - s.x, z - s.z);
          if (d < p.w / 2 + 0.2 && d < b) {
            b = d;
            y = s.y + 0.045;
          }
        }
    return y;
  }
  // stand hier eine Brücke, die es nicht mehr gibt?
  fehlt(x, z) {
    const k = this.k(x, z),
      q = this.pi[k];
    return !!this.alt?.has(q) && !!this.brk[q][this.pk[k]] && this.jetzt(this.alt.get(q), x, z) === null;
  }
  // Höhe unter den Füßen: Brücke oder Boden
  y(x, z) {
    const k = ci(z) * NN + ci(x),
      q = this.pi[k];
    if (q >= 0) {
      const p = this.lines[q],
        br = this.brk[q];
      if (p && br[this.pk[k]] && this.alt?.has(q)) return this.jetzt(this.alt.get(q), x, z) ?? this.W.T.h(x, z);
      if (p && br[this.pk[k]]) {
        let i = this.pk[k],
          b = 1e9;
        for (let j = Math.max(0, i - 2); j <= Math.min(p.length - 1, i + 2); j++) {
          const e = (p[j].x - x) ** 2 + (p[j].z - z) ** 2;
          if (e < b) {
            b = e;
            i = j;
          }
        }
        const s = p[i],
          u = (x - s.x) * s.tx + (z - s.z) * s.tz,
          o = p[clamp(i + (u > 0 ? 1 : -1), 0, p.length - 1)],
          l = Math.abs(o.s - s.s) || 1;
        return s.y + (o.y - s.y) * clamp(Math.abs(u) / l) + 0.045;
      }
    }
    return this.W.T.h(x, z);
  }
  // nächste freie Zelle
  near(x, z, R = 8, comp = -1) {
    const i0 = ci(x),
      j0 = ci(z);
    let best = null,
      bd = 1e9;
    for (let r = 0; r <= R; r++) {
      if (best && r * CS > bd + 0.5) break;
      for (let j = -r; j <= r; j++)
        for (let i = -r; i <= r; i += Math.abs(j) === r ? 1 : 2 * r || 1) {
          const a = i0 + i,
            b = j0 + j;
          if (a < 0 || b < 0 || a >= NN || b >= NN) continue;
          const k = b * NN + a;
          if (!this.c[k] || (comp >= 0 && this.comp[k] !== comp)) continue;
          const d = hyp(cc(a) - x, cc(b) - z);
          if (d < bd) {
            bd = d;
            best = [cc(a), cc(b), k];
          }
        }
    }
    return best;
  }
  los(x0, z0, x1, z1, lim) {
    const l = hyp(x1 - x0, z1 - z0),
      n = Math.ceil(l / 0.24);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        v = this.c[ci(z0 + (z1 - z0) * t) * NN + ci(x0 + (x1 - x0) * t)];
      if (!v || v > lim) return false;
    }
    return true;
  }
  // Weg anfragen: cb(Liste von Punkten oder null)
  ask(x0, z0, x1, z1, cb) {
    const a = this.near(x0, z0, 4),
      b = a && this.near(x1, z1, 5, this.comp[a[2]]);
    if (!b || hyp(b[0] - x1, b[1] - z1) > 2.2) return cb(null);
    this.Q.push({ a: a[2], b: b[2], x0, z0, x1: b[0], z1: b[1], cb });
  }
  tick(ms) {
    const t0 = performance.now();
    while (this.job || this.Q.length) {
      if (!this.job) {
        const q = (this.job = this.Q.shift());
        this.gen++;
        this.hn = 0;
        this.gs[q.a] = 0;
        this.from[q.a] = -1;
        this.st[q.a] = this.gen;
        q.bx = q.b % NN;
        q.bz = (q.b / NN) | 0;
        q.n = 0;
        this.push(q.a, 0);
      }
      const r = this.run(260);
      if (r !== undefined) {
        const q = this.job;
        this.job = null;
        q.cb(r);
      }
      if (performance.now() - t0 > ms) return;
    }
  }
  push(k, f) {
    let i = this.hn++;
    const { heap: h, hk } = this;
    while (i) {
      const p = (i - 1) >> 1;
      if (hk[p] <= f) break;
      h[i] = h[p];
      hk[i] = hk[p];
      i = p;
    }
    h[i] = k;
    hk[i] = f;
  }
  pop() {
    const { heap: h, hk } = this,
      r = h[0],
      n = --this.hn,
      k = h[n],
      f = hk[n];
    let i = 0;
    for (;;) {
      let c = 2 * i + 1;
      if (c >= n) break;
      if (c + 1 < n && hk[c + 1] < hk[c]) c++;
      if (hk[c] >= f) break;
      h[i] = h[c];
      hk[i] = hk[c];
      i = c;
    }
    h[i] = k;
    hk[i] = f;
    return r;
  }
  run(cnt) {
    const q = this.job,
      { c, gs, from, st, gen } = this;
    while (cnt--) {
      if (!this.hn || this.hn > NN * NN * 2 - 9 || ++q.n > 60000 * FACH) return null;
      const k = this.pop();
      if (k === q.b) return this.line(q);
      if (st[k] < 0) continue;
      const x = k % NN,
        z = (k / NN) | 0,
        g = gs[k];
      if (st[k] === gen + 1e8) continue;
      st[k] = gen + 1e8;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          if (!i && !j) continue;
          const X = x + i,
            Z = z + j;
          if (X < 0 || Z < 0 || X >= NN || Z >= NN) continue;
          const e = Z * NN + X;
          if (!c[e] || st[e] === gen + 1e8) continue;
          if (i && j && (!c[z * NN + X] || !c[Z * NN + x])) continue;
          const v = g + c[e] * (i && j ? R2 : 1);
          if (st[e] === gen && gs[e] <= v) continue;
          st[e] = gen;
          gs[e] = v;
          from[e] = k;
          const dx = Math.abs(X - q.bx),
            dz = Math.abs(Z - q.bz);
          this.push(e, v + (Math.max(dx, dz) + 0.41 * Math.min(dx, dz)) * 11.5);
        }
    }
  }
  line(q) {
    const l = [];
    for (let k = q.b; k >= 0; k = this.from[k]) l.push(k);
    l.reverse();
    // Zug straffen, ohne über Teureres abzukürzen
    const o = [[q.x0, q.z0]];
    let i = 0;
    while (i < l.length - 1) {
      let j = i + 1,
        lim = 0,
        best = j;
      for (; j < Math.min(l.length, i + 40); j++) {
        lim = Math.max(lim, this.c[l[j]]);
        if (j === i + 1 || this.los(cc(l[i] % NN), cc((l[i] / NN) | 0), cc(l[j] % NN), cc((l[j] / NN) | 0), Math.max(lim, 16))) best = j;
        else if (j > best + 6) break;
      }
      i = best;
      o.push([cc(l[i] % NN), cc((l[i] / NN) | 0)]);
    }
    return o;
  }
}
