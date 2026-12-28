// Eigene Umbauten, gemeinsame Grundlage: fertiges Haus abtasten, freie Stelle finden, Farben lesen, Bausteine.
// Alles hier läuft auch im Nebenfaden und liefert für gleiche Eingabe das Gleiche.
import { G, Frame, M, boxMap, wallMap, roundMap, rectSides } from './geo.js';
import { rng, clamp, hyp, lerp, mixc, hex, vary, local, TAU } from './util.js';
import { WL } from './shade.js';
import { look } from './join.js';
import * as P from './parts.js';
import * as RT from './rathaus-teile.js';
import { strahl } from './zutat-ort.js';
import { schwing, hlaterne } from './zutat-teile.js';
import { TUCH } from './zierde-teile.js';
import * as SCHMUCK from './zutat-schmuck.js';
import * as BODEN from './zutat-boden.js';
import * as TUER from './zutat-tuer.js';
const { PAL, stoneC } = P,
  KUPFER = [hex(0x5f9a86), hex(0x6fa48c), hex(0x4f8478)],
  TEIL = new Map([SCHMUCK, BODEN, TUER].flatMap((m) => Object.values(m).filter(Array.isArray).flat()).map((t) => [t.k, t]));
export { schwing, hlaterne };
// ---------- Farben ----------
const DECKE = { [M.tile]: 'ziegel', [M.biber]: 'ziegel', [M.spitz]: 'ziegel', [M.pfanne]: 'ziegel', [M.schiefer]: 'schiefer', [M.schuppe]: 'schiefer' };
// Aus den Vierecken gelesen: je Werkstoff die Farbe mit der meisten Fläche. Was fehlt, wird aus der Nummer des Hauses gewürfelt
export function stoff(g, it, von = it.t) {
  const E = {},
    [DP, , DM, , DW] = g.D,
    s = Math.max(1, Math.floor(g.n / 5000));
  for (let q = 0; q < g.n; q += s) {
    const k = DW[q] & 255,
      w = k === M.wood ? 'tc' : k === M.putz ? 'pc' : k === M.stone || (k >= M.bruch && k < M.fries) || (k >= M.quader && k < M.laden) ? 'sc' : k >= M.verband && k < M.bruch ? 'bc' : DECKE[k];
    if (!w) continue;
    const o = q * 12,
      a = [0, 1, 2].map((i) => DP[o + 3 + i] - DP[o + i]),
      b = [0, 1, 2].map((i) => DP[o + 9 + i] - DP[o + i]),
      F = hyp(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]),
      c = [DM[q * 6 + 3], DM[q * 6 + 4], DM[q * 6 + 5]],
      e = ((E[w] ??= {})[c.map((v) => Math.round(Math.sqrt(Math.max(0, v)) * 7)).join()] ??= [0, 0, 0, 0]);
    e[0] += F;
    for (let i = 0; i < 3; i++) e[i + 1] += c[i] * F;
  }
  const best = (w) => {
      const l = Object.values(E[w] || {});
      if (!l.length) return null;
      const e = l.reduce((a, b) => (b[0] > a[0] ? b : a));
      return { f: l.reduce((a, b) => a + b[0], 0), c: e.slice(1).map((v) => v / e[0]) };
    },
    R = (...n) => rng(it.seed | 0, 611, ...n),
    B = { tc: best('tc'), pc: best('pc'), sc: best('sc'), bc: best('bc') },
    F = (k) => B[k]?.f || 0,
    d = ['ziegel', 'schiefer'].map((k) => [k, best(k)]).filter((e) => e[1]).sort((a, b) => b[1].f - a[1].f)[0],
    st = {
      sc: B.sc?.c || R(1).p(PAL.stone),
      tc: B.tc?.c || R(2).p(PAL.timber),
      pc: B.pc?.c || R(3).p(PAL.plaster),
      bc: B.bc?.c || R(4).p(PAL.brick),
      wc: R(5).p(PAL.wood),
      pt: R(6).p(PAL.paint),
      pt2: R(7).p(PAL.paint),
      rk: d ? d[0] : 'schindel',
      rc: d ? d[1].c : R(8).p(PAL.schindel),
      ku: R(9).p(KUPFER),
      mat: F('bc') > F('sc') * 0.45 && F('bc') > F('pc') ? 'ziegel' : F('pc') > F('sc') ? (F('tc') > F('pc') * 0.16 ? 'fach' : 'putz') : F('sc') ? 'stein' : F('tc') ? 'holz' : 'stein',
    };
  if (it.roof && PAL[it.roof]) {
    st.rk = it.roof;
    if (it.roof === 'stroh' || it.roof === 'schindel' || it.rc) st.rc = PAL[it.roof][((it.rc || 1 + R(8).i(5)) - 1) % 5];
  }
  if (von === 'house' || von === 'barn') {
    const l = look(it);
    for (const k of ['rk', 'rc', 'tc', 'wc', 'sc', 'pc', 'pt']) if (l[k]) st[k] = l[k];
  }
  // dunkel gebeizte Balken dürfen nicht im Schwarz versinken
  st.lt = mixc(st.sc, PAL.plaster[3], 0.4);
  st.k2 = st.rk === 'stroh' ? 'schindel' : st.rk;
  st.c2 = st.rk === 'stroh' ? PAL.schindel[1] : st.rc;
  const f = R(10).i(TUCH.length);
  return Object.assign(st, {
    fa: TUCH[f],
    fb: TUCH[(f + 2) % TUCH.length],
    q0: R(11).i(3),
    zs: 3,
    bs: R(12).p([0, 1, 2, 4, 5]),
    lade: R(13).i(7),
    X: { bl: 1 + R(14).i(7), tw: 0.16, to: 0.06, inf: 0, orn: R(16).i(7), pc: st.pc, bc: st.bc, sc: st.sc, js: it.seed },
    gf: st.mat === 'fach' ? st.tc : st.lt,
    box: true,
    shut: false,
  });
}
// ---------- Abtasten ----------
// Rahmen des Dings: Ursprung Mitte am Boden, +z vorn. Linien: Mitte ihres längsten Stücks, x läuft mit
export function rahmen(it, c) {
  if (!it.pts) return new Frame(it.x, c.y0 || 0, it.z, it.rot || 0);
  let b = null;
  for (let i = 0; i < it.pts.length - 1; i++) {
    const [p, q] = [it.pts[i], it.pts[i + 1]],
      l = hyp(q[0] - p[0], q[1] - p[1]);
    if (!b || l > b.l + 0.01) b = { l, p, q };
  }
  const x = (b.p[0] + b.q[0]) / 2,
    z = (b.p[1] + b.q[1]) / 2;
  return Object.assign(new Frame(x, c.h(x, z), z, Math.atan2(-(b.q[1] - b.p[1]), b.q[0] - b.p[0])), { lang: b.l });
}
const DREH = [0, Math.PI / 2, Math.PI, -Math.PI / 2]; // vorn, rechts, hinten, links
export class Tast {
  constructor(g, it, c) {
    const n = g.n,
      P = g.D[0].subarray(0, n * 12),
      A = new Int16Array(n * 16),
      N = new Int8Array(n * 16),
      [, DA, DM] = g.D,
      F = (this.F = rahmen(it, c));
    let [x0, y0, z0, x1, y1, z1] = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    // e: Umriss im Rahmen des Dings
    const e = (this.e = [1e9, 1e9, -1e9, -1e9]);
    for (let q = 0; q < n; q++) {
      A[q * 16 + 3] = DA[q * 16 + 3] >= 2 ? 9000 : 0;
      for (let i = 0; i < 3; i++) N[q * 16 + i] = DM[q * 6 + i] * 127;
      const fest = !A[q * 16 + 3];
      for (let o = q * 12; o < q * 12 + 12; o += 3) {
        const [x, y, z] = [P[o], P[o + 1], P[o + 2]];
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
        if (!fest) continue;
        const u = (x - F.x) * F.c - (z - F.z) * F.s,
          v = (x - F.x) * F.s + (z - F.z) * F.c;
        if (u < e[0]) e[0] = u;
        if (u > e[2]) e[2] = u;
        if (v < e[1]) e[1] = v;
        if (v > e[3]) e[3] = v;
      }
    }
    this.S = { K: n ? [{ attributes: { position: { array: P }, normal: { array: N }, aP: { array: A } }, boundingBox: { min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } }, userData: { n } }] : [] };
    Object.assign(this, { it, c, oben: y1, unten: y0, B: [], tuer: null, mild: 0 });
    // runde Buntglasfenster: 16 leuchtende Vierecke mit gemeinsamer Mitte
    this.glas = () => {
      const m = new Map();
      for (let q = 0; q < n; q++) {
        if ((DA[q * 16 + 3] | 0) !== 1) continue;
        const k = [0, 1, 2].map((i) => DA[q * 16 + i].toFixed(2)).join();
        let o = m.get(k);
        if (!o) m.set(k, (o = { p: [...DA.subarray(q * 16, q * 16 + 3)], n: [...DM.subarray(q * 6, q * 6 + 3)], q: 0, R: 0 }));
        o.q++;
        for (let i = q * 12; i < q * 12 + 12; i += 3) o.R = Math.max(o.R, hyp(P[i] - o.p[0], P[i + 1] - o.p[1], P[i + 2] - o.p[2]));
      }
      return [...m.values()].filter((o) => o.q === 16);
    };
    const t = g.out.door;
    if (t) this.tuer = [(t[0] - F.x) * F.c - (t[2] - F.z) * F.s, (t[0] - F.x) * F.s + (t[2] - F.z) * F.c];
  }
  // Strahl in der Welt
  s(o, d, tm = 60, vorn = true) {
    return strahl(this.S, o, d, tm, vorn);
  }
  // Oberfläche über (x, z) im Rahmen f, von Höhe y nach unten: { y, n } oder null
  dach(f, x, z, y = this.oben + 1 - f.y) {
    const p = f.p(x, y, z),
      h = this.s(p, [0, -1, 0], 80);
    return h && { y: y - h.t, n: h.n };
  }
  // Boden der Wiese, Wasser zählt als Ebene
  grund(p) {
    return Math.max(this.c.h(p[0], p[2]), WL - 0.1);
  }
  // Steht ein Rechteck b mal t vor f frei? Andere Häuser, Wege, Mauern, Wasser und eigene Anbauten zählen. y0, y1: Höhe
  frei(f, b, t, y0 = 0, y1 = 2.5, { nass = false, weg = true, z0 = 0.35 } = {}) {
    const { c } = this,
      nx = Math.max(1, Math.ceil(b / 1.1)),
      nz = Math.max(1, Math.ceil((t - z0) / 1.1));
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const p = f.p(lerp(-b / 2, b / 2, i / nx), 0, lerp(z0, t, j / nz));
        if (c.hit(p[0], f.y + Math.max(0.6, y0 + 0.2), p[2])) return false;
        if (y0 < 2 && ((weg && !c.free(p[0], p[2], 0.1)) || (!nass && c.h(p[0], p[2]) < WL - 0.05))) return false;
        for (const q of this.B) {
          if (q.y1 < f.y + y0 || q.y0 > f.y + y1) continue;
          const x = (p[0] - q.f.x) * q.f.c - (p[2] - q.f.z) * q.f.s,
            z = (p[0] - q.f.x) * q.f.s + (p[2] - q.f.z) * q.f.c;
          if (Math.abs(x) < q.b / 2 + 0.05 && z > -0.2 && z < q.t + 0.05) return false;
        }
      }
    return true;
  }
  nimm(f, b, t, y0, y1) {
    // Wo ein Umbau auf dem Boden steht, wächst kein Gras und keine Blume, siehe male() in umbau-art.js
    if (y0 <= 0.01 && this.boden) this.boden.push([[-b / 2, 0], [b / 2, 0], [b / 2, t], [-b / 2, t]].map((q) => ((p) => [p[0], p[2]])(f.p(q[0] + Math.sign(q[0]) * 0.2, 0, q[1] + (q[1] ? 0.25 : 0)))));
    this.B.push({ f, b, t, y0: f.y + y0, y1: f.y + y1 });
  }
  // Freies Stück Wand, b breit, von v0 bis v1 über der Wiese, davor t Meter Platz.
  // seiten: gewünschte Seiten der Reihe nach, wo: vom Spieler gewählte Seite. Liefert { f, s, o, tief }: f auf der Wand, +z hinaus
  wand({ b, v0 = 0.6, v1 = 2.2, t = 2, seiten = [1, 3, 0, 2], wo, eben = 0.5, nass, mitte = 0.05, weg = true, tuer = true, hoch = 0, sammeln = null, last = 0 }) {
    // zweiter Anlauf in umbau-art.js: über Strebepfeiler, Gesimse und kleine Rücksprünge hinweg
    if (this.mild) eben += this.mild;
    const { F, e, c, it } = this,
      W = [e[2] - e[0], e[3] - e[1]],
      M0 = [(e[0] + e[2]) / 2, (e[1] + e[3]) / 2];
    let best = null;
    const S = wo ? [wo - 1] : seiten;
    if (it.r && !it.pts) {
      // rundum: 24 Richtungen
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU,
          s = ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4,
          k = S.indexOf(s);
        if (k < 0) continue;
        const d = F.sub(0, 0, 0, a),
          R = hyp(...W) / 2 + 1,
          g0 = this.grund(d.p(0, 0, it.r + 0.6)) - F.y,
          l = [];
        for (const v of [v0, (v0 + v1) / 2, v1]) {
          const p = d.p(0, g0 + v, R),
            q = d.p(0, 0, -1),
            w = [q[0] - d.x, 0, q[2] - d.z],
            h = this.s(p, w, R) || this.s(d.p(0.06, g0 + v + 0.07, R), w, R);
          if (h) l.push(R - h.t);
        }
        if (l.length < 3) continue;
        const o = Math.max(...l),
          sp = o - Math.min(...l);
        if (sp > eben + 0.5) continue;
        if (tuer && this.tuer && v0 < 2.2) {
          const da = Math.abs(((((Math.atan2(this.tuer[0], this.tuer[1]) - a) % TAU) + TAU * 1.5) % TAU) - Math.PI);
          if (da * it.r < b / 2 + 0.9) continue;
        }
        const f = d.sub(0, 0, o);
        f.y = F.y + g0;
        if (!this.frei(f, b, t, hoch || v0 > 2 ? v0 : 0, v1, { nass, weg })) continue;
        const da = Math.abs(((((a - DREH[s]) % TAU) + TAU * 1.5) % TAU) - Math.PI),
          w = k * 0.9 + sp * 1.5 + da * 0.7;
        if (!best || w < best.w - 1e-6) best = { w, f, s, o, a, tief: o - Math.sqrt(Math.max(0, o * o - (b / 2) ** 2)) + 0.3 + sp, rund: o };
      }
      return best;
    }
    for (const s of S) {
      const k = S.indexOf(s);
      if (best && best.w < k * 0.9) break;
      const quer = s % 2,
        L = W[quer],
        T = W[1 - quer] / 2,
        d = F.sub(M0[0], 0, M0[1], DREH[s]),
        nu = Math.max(1, Math.round((L - 0.3) / 0.35)),
        du = (L - 0.3) / nu,
        rows = v1 - v0 > 2.4 ? 5 : 3,
        q = d.p(0, 0, -1),
        dir = [q[0] - d.x, 0, q[2] - d.z],
        D = [];
      if (L < b * 0.8) continue;
      const g0 = this.grund(d.p(0, 0, T + 0.6)) - F.y;
      for (let i = 0; i <= nu; i++) {
        const u = -L / 2 + 0.15 + i * du,
          l = [];
        for (let j = 0; j < rows; j++) {
          const y = g0 + lerp(v0, v1, j / (rows - 1));
          let h = this.s(d.p(u, y, T + 1), dir, T + 1.2);
          // ein Strahl genau durch die Fuge zweier Steine ist noch kein Loch
          for (const [a, e] of [[0.07, 0.06], [-0.06, 0.09]]) if (!h || Math.abs(h.n[1]) > 0.6) h = this.s(d.p(u + a, y + e, T + 1), dir, T + 1.2) || h;
          l.push(h && Math.abs(h.n[1]) < (this.mild ? 0.95 : 0.6) ? T + 1 - h.t : null);
        }
        D.push({ u, l, a: l.includes(null) ? null : Math.min(...l), z: l.includes(null) ? null : Math.max(...l) });
      }
      const nb = Math.max(1, Math.round(b / du));
      for (let i = 0; i + nb <= nu; i++) {
        const l = D.slice(i, i + nb + 1);
        if (l.some((q) => q.a === null)) continue;
        const o = Math.max(...l.map((q) => q.z)),
          sp = o - Math.min(...l.map((q) => q.a));
        if (sp > eben) continue;
        const u = (l[0].u + l.at(-1).u) / 2,
          f = d.sub(u, 0, o);
        if (tuer && this.tuer && v0 < 2.2) {
          const x = local({ x: f.x, z: f.z, rot: f.r }, ...((p) => [p[0], p[2]])(F.p(this.tuer[0], 0, this.tuer[1])));
          if (Math.abs(x[0]) < b / 2 + 0.7 && x[1] > -1.5 && x[1] < t + 1) continue;
        }
        f.y = F.y + (it.pts ? this.grund(f.p(0, 0, 0.6)) - F.y : g0);
        let w = k * 0.9 + sp * 1.5 + Math.abs(u) * mitte + (T - o) * 0.12;
        // last: hier hängt etwas an einem Seil, darunter und darüber soll nichts im Weg sein
        if (last) {
          const ab = this.s(f.p(0, v0 + 0.3, last), [0, -1, 0], 30),
            auf = this.s(f.p(0, v1 - 0.4, last * 0.6), [0, 1, 0], 5, false);
          if (ab && f.y + v0 + 0.3 - ab.t > this.grund(f.p(0, 0, last)) + 1.3) w += 3;
          if (auf) w += 1.2;
        }
        if (best && w >= best.w - 1e-6 && !sammeln) continue;
        if (!this.frei(f, b, t, hoch || v0 > 2 ? v0 : 0, v1, { nass, weg })) continue;
        const z = { w, f, s, o, u, L, T, tief: sp + 0.25 };
        sammeln?.push(z);
        if (!best || w < best.w - 1e-6) best = z;
      }
    }
    return best;
  }
  // Freier Streifen neben dem Grundstück, wenn keine Wand Platz hat. Wie wand(), los: steht für sich
  rand({ b, t, seiten = [1, 3, 0, 2], wo, nass, weg = true }) {
    const { F, e } = this,
      W = [e[2] - e[0], e[3] - e[1]];
    for (const s of wo ? [wo - 1] : seiten) {
      const L = W[s % 2],
        T = W[1 - (s % 2)] / 2,
        d = F.sub((e[0] + e[2]) / 2, 0, (e[1] + e[3]) / 2, DREH[s]),
        m = Math.max(0, L / 2 - b / 2 + 0.6);
      for (let i = 0; i * 0.5 <= m; i++)
        for (const k of i ? [1, -1] : [1]) {
          const f = d.sub(i * 0.5 * k, 0, T + 0.12);
          f.y = this.grund(f.p(0, 0, t / 2));
          const l = [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([x, z]) => this.grund(f.p((x * b) / 2, 0, z * t)) - f.y);
          if (Math.max(...l) - Math.min(...l) > 1.5) continue;
          if (this.tuer) {
            const D = F.p(this.tuer[0], 0, this.tuer[1]),
              x = local({ x: f.x, z: f.z, rot: f.r }, D[0], D[2]);
            if (Math.abs(x[0]) < b / 2 + 0.5 && x[1] > -2.5) continue;
          }
          if (this.frei(f, b, t, 0, 2.5, { nass, weg, z0: 0.3 })) return { f, s, o: T, u: i * 0.5 * k, L, T, tief: 0, los: 1 };
        }
    }
    return null;
  }
  // Längster First: { f: Mitte auf dem First, x läuft mit ihm, L, y, neig }
  first() {
    if (this.fi !== undefined) return this.fi;
    const { F, e } = this,
      s = 0.32,
      nx = Math.max(2, Math.ceil((e[2] - e[0]) / s)),
      nz = Math.max(2, Math.ceil((e[3] - e[1]) / s)),
      H = [];
    let b = null;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) H.push(this.dach(F, e[0] + i * s, e[1] + j * s)?.y ?? -9);
    const at = (i, j) => (i < 0 || j < 0 || i > nx || j > nz ? -9 : H[i * (nz + 1) + j]);
    for (const ax of [0, 1]) {
      const [n, m] = ax ? [nz, nx] : [nx, nz],
        h = (i, j) => (ax ? at(j, i) : at(i, j));
      for (let j = 1; j < m; j++) {
        let von = -1;
        const l = [];
        for (let i = 0; i <= n + 1; i++) {
          const y = i <= n ? h(i, j) : -9,
            ab = i <= n ? [y - h(i, j - 2), y - h(i, j + 2)] : [],
            ok = i <= n && y > 1.5 && Math.min(...ab) > 0.12 && Math.max(...ab) < 2.6 && Math.abs(ab[0] - ab[1]) < 0.55 && y >= h(i, j - 1) - 0.02 && y >= h(i, j + 1) - 0.02 && (von < 0 || Math.abs(y - l.at(-1)) < 0.2);
          if (ok) {
            if (von < 0) von = i;
            l.push(y);
          } else if (von >= 0) {
            const L = (l.length - 1) * s,
              y = l.slice().sort((a, b) => a - b)[l.length >> 1],
              w = Math.min(L, 9) + y * 0.75;
            if (L > 1.1 && (!b || w > b.w + 0.01)) {
              const u = (ax ? e[1] : e[0]) + ((von + i - 1) / 2) * s,
                q = (ax ? e[0] : e[1]) + j * s;
              b = { w, L, y, x: ax ? q : u, z: ax ? u : q, ax };
            }
            von = -1;
            l.length = 0;
          }
        }
      }
    }
    if (!b) return (this.fi = null);
    // genau auf den Grat rücken und Neigung messen
    let f = F.sub(b.x, 0, b.z, b.ax ? Math.PI / 2 : 0),
      t = { y: -9 };
    for (let z = -0.35; z <= 0.36; z += 0.05) {
      const ys = [-0.3, 0, 0.3].map((k) => this.dach(f, k * Math.min(1, b.L / 2), z)?.y ?? -9),
        y = ys.sort((p, q) => p - q)[1];
      if (y > t.y + 0.004) t = { y, z };
    }
    f = f.sub(0, 0, t.z ?? 0);
    const ab = [1, -1].map((k) => (t.y - (this.dach(f, 0, k * 0.9)?.y ?? t.y - 0.9)) / 0.9),
      neig = Math.atan(clamp((ab[0] + ab[1]) / 2, 0.2, 2.6));
    return (this.fi = { f: Object.assign(f, { y: F.y + t.y }), L: b.L, y: t.y, neig });
  }
  // Freie Dachfläche b breit, h hoch in der Schräge. Liefert { f: Mitte der Unterkante, +z zur Traufe, neig, s }
  schraege({ b, h, seiten = [0, 1, 3, 2], wo, eben = 0.34 }) {
    const R = this.first();
    if (!R) return null;
    let best = null;
    const S = wo ? [wo - 1] : seiten;
    for (const k of [1, -1]) {
      const d = R.f.sub(0, 0, 0, k > 0 ? 0 : Math.PI),
        a = ((d.r - this.F.r) % TAU + TAU) % TAU,
        s = Math.round(a / (Math.PI / 2)) % 4,
        i = S.indexOf(s),
        tn = Math.tan(R.neig),
        cs = Math.cos(R.neig);
      if (i < 0) continue;
      for (let z = 0.3 + h * cs; z < 7; z += 0.3)
        for (let u = 0; u <= Math.max(0, R.L / 2 - b * 0.3); u += 0.4)
          for (const e of u ? [1, -1] : [1]) {
            let sp = 0,
              ok = true;
            for (const p of [-0.5, 0, 0.5])
              for (const q of [0, 0.5, 1]) {
                const zz = z - q * h * cs,
                  t = this.dach(d, u * e + p * b, zz);
                if (!t || t.n[1] < 0.2) ok = false;
                else sp = Math.max(sp, Math.abs(t.y + zz * tn));
              }
            if (!ok || sp > eben) continue;
            const f = d.sub(u * e, -z * tn, z);
            if (this.B.some((q) => q.y1 > f.y - 0.5 && hyp(q.f.x - f.x, q.f.z - f.z) < (q.b + b) / 2 + 0.3)) continue;
            if (this.c.hit(...f.p(0, 1, 0.6))) continue;
            const w = i * 0.6 + u * 0.12 + sp + z * 0.1;
            if (!best || w < best.w - 1e-6) best = { w, f, neig: R.neig, s, oben: z / cs, L: R.L };
          }
    }
    return best;
  }
  // Halbmesser des Baus in Höhe y: kleinster und größter ringsum, von der Mitte (x, z) aus
  rund(y, x = 0, z = 0, n = 12) {
    const { F, e } = this,
      R = hyp(e[2] - e[0], e[3] - e[1]) / 2 + 2,
      l = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.05,
        d = F.sub(x, 0, z, a),
        q = d.p(0, 0, -1),
        h = this.s(d.p(0, y, R), [q[0] - d.x, 0, q[2] - d.z], R);
      l.push(h ? R - h.t : 0);
    }
    l.sort((a, b) => a - b);
    return { min: l[0], max: l.at(-1), mitte: l[n >> 1] };
  }
}
// ---------- Teile eines Baus wegnehmen ----------
// ab(x, y, z) in der Welt: alles, dessen Mitte dort liegt, verschwindet, samt Rauch, Licht und Bewegtem
export function weg(g, ab, nurQuads = false) {
  const D = g.D,
    w = [12, 16, 6, 1, 1];
  let n = 0;
  for (let q = 0; q < g.n; q++) {
    const o = q * 12,
      m = (i) => (D[0][o + i] + D[0][o + 3 + i] + D[0][o + 6 + i] + D[0][o + 9 + i]) / 4;
    if (ab(m(0), m(1), m(2))) continue;
    if (n !== q) D.forEach((a, i) => a.copyWithin(n * w[i], q * w[i], (q + 1) * w[i]));
    n++;
  }
  g.n = n;
  if (nurQuads) return;
  const o = g.out;
  o.lamps = o.lamps.filter((l) => !ab(l[0], l[3] ?? -99, l[1]));
  o.smoke = o.smoke.filter((l) => !ab(...l));
  o.fire = o.fire.filter((l) => !ab(l[0], l[1], l[2]));
  o.anim = o.anim.filter((a) => !ab(...a.p));
}
// ---------- Bausteine ----------
// Was ein Umbau in die Hand bekommt, siehe umbau-art.js: z = { g, it, c, T, F, r, R, S, st, O, v, a, wo, sd, lo, pic }
export const neu = (sd, lo) => Object.assign(new G(sd), { lo: false, leicht: lo, grob: 1, fern: 0, dach: 0, zk: 1, st: 2 });
// Ein Teil aus dem Katalog des Detailmodus an f stellen, d: feste Bodenhöhe
export function stueck(z, k, v, f, { g = 1, s = 1, hoch } = {}) {
  const t = TEIL.get(k),
    i = typeof v === 'number' ? v : Math.max(0, t.arten.indexOf(v));
  t.bau(z.g, f, rng(z.sd, s, 71), { v: i, g, st: z.S, h: () => (hoch === undefined ? 0 : -hoch), y0u: hoch || 0, neig: 0.8, frei: [9, 9, 9, 9], still: true });
}
// Höchster und tiefster Boden unter einem Rechteck vor f, gemessen von f.y
export function hang(z, f, b, t, z0 = 0) {
  let [a, e] = [1e9, -1e9];
  for (let i = 0; i <= 4; i++)
    for (let j = 0; j <= 4; j++) {
      const p = f.p(lerp(-b / 2, b / 2, i / 4), 0, lerp(z0, t, j / 4)),
        h = z.T.grund(p) - f.y;
      a = Math.min(a, h);
      e = Math.max(e, h);
    }
  return [a, e];
}
// Fester Boden b mal t vor f auf einem Sockel. art: stein, bohlen, erde, ziegel. Liefert die Höhe der Oberkante über f.y
export function boden(z, f, b, t, { art = 'stein', z0 = -0.2, auf = 0.1, max = 9, rand = true } = {}) {
  const { g, S } = z,
    r = z.R(301, (b * 100) | 0, (t * 100) | 0),
    [lo, hi] = hang(z, f, b, t, Math.max(0, z0)),
    y = Math.min(hi + auf, max),
    k = art === 'bohlen' ? S.tc : S.lt;
  if (rand)
    for (const [m, L] of [
      [wallMap(f, -b / 2, t, b / 2, t, 0), b],
      [wallMap(f, b / 2, t, b / 2, z0, 0), t - z0],
      [wallMap(f, -b / 2, z0, -b / 2, t, 0), t - z0],
    ])
      for (let u = 0; u < L - 0.02; ) {
        let e = u + r.r(0.5, 0.95);
        if (L - e < 0.35) e = L;
        g.brick(m, u + 0.004, e - 0.004, lo - 0.35, y, -0.24, 0.02 + r() * 0.03, stoneC(r, S.lt, 0.5));
        u = e;
      }
  const n0 = g.mk,
    x0 = -b / 2 + 0.2,
    x1 = b / 2 - 0.2,
    z1 = t - 0.2;
  g.box(f, 0, y - 0.12, (z0 + t) / 2, b - 0.1, 0.06, t - z0 - 0.1, k.map((v) => v * 0.45));
  if (art === 'bohlen') {
    g.mk = M.wood;
    const n = Math.max(1, Math.round((x1 - x0 + 0.3) / 0.27));
    for (let i = 0; i < n; i++) g.hx(boxMap(f), lerp(x0 - 0.15, x1 + 0.15, i / n) + 0.008, lerp(x0 - 0.15, x1 + 0.15, (i + 1) / n) - 0.008, y - 0.07, y + r() * 0.012, z0, z1 + 0.15, vary(r, S.wc, 0.16));
  } else if (art === 'erde') g.quad(f.p(x0, y - 0.02, z1), f.p(x1, y - 0.02, z1), f.p(x1, y - 0.02, z0), f.p(x0, y - 0.02, z0), hex(0x7d6344));
  else {
    const c = art === 'ziegel' ? S.bc : mixc(S.lt, hex(0xa39274), 0.35),
      nz = Math.max(1, Math.round((z1 - z0) / 0.55));
    for (let j = 0; j < nz; j++)
      for (let x = x0, k = 0; x < x1 - 0.02; k++) {
        let e = x + (art === 'ziegel' ? 0.42 : r.r(0.45, 0.85));
        if (x1 - e < 0.25) e = x1;
        const p = (a, b) => f.p(a, y - 0.01 + r() * 0.008, lerp(z0, z1, b));
        g.quad(p(x + 0.012, (j + 0.98) / nz), p(e - 0.012, (j + 0.98) / nz), p(e - 0.012, (j + 0.02) / nz), p(x + 0.012, (j + 0.02) / nz), vary(r, c, 0.14), 0, null, null, [0, 1, 0]);
        x = e;
      }
  }
  g.mk = n0;
  return y;
}
// Einzelner Ständer mit Stein darunter
export function staender(z, f, x, zz, y0, y1, w = 0.2, c = z.S.tc) {
  const { g, S } = z;
  g.mk = M.stone;
  g.box(f, x, y0 - 0.1, zz, w + 0.16, 0.36, w + 0.16, stoneC(z.r, S.lt, 0.4));
  g.mk = M.wood;
  g.box(f, x, y0 + 0.24, zz, w, y1 - y0 - 0.24, w, vary(z.r, c, 0.08));
  g.mk = M.box;
}
// Geschwungenes Kopfband vom Ständer (x, y) zum Balken, e: Richtung
export function kopfband(z, m, u, v, e, l, w = 0.13, o0 = -0.07, o1 = 0.07) {
  let p = null;
  z.g.mk = M.wood;
  const c = vary(z.r, z.S.tc, 0.08);
  for (let k = 0; k <= 4; k++) {
    const a = (k / 4) * (Math.PI / 2),
      q = [u + e * (1 - Math.cos(a)) * l, v - (1 - Math.sin(a)) * l];
    if (p) z.g.beam(m, ...p, ...q, w, o0, o1, c);
    p = q;
  }
  z.g.mk = M.box;
}
// Ziegel auf einer geneigten Fläche
export function ziegel(z, m, S1, lim, k = 0.7, kind = z.S.k2, col = z.S.c2) {
  const G0 = z.g.gross;
  z.g.gross = k;
  P.tiles(z.g, m, S1, lim, kind, col, z.r);
  z.g.gross = G0;
}
// Pultdach vor der Wand: hinten bei o = zb Höhe vh, vorn bei o = t Höhe vl. b mit Überstand
export function pult(z, f, b, t, vh, vl, { ov = 0.35, ox = 0.22, kind, col, k = 0.7, sparren = true, zb = -0.15 } = {}) {
  const { g, S } = z,
    m = boxMap(f),
    run = t - zb,
    n = (vh - vl) / run,
    e = t + ov,
    ve = vl - n * ov,
    l = hyp(e - zb, vh - ve),
    s = (vh - ve) / l,
    q = (e - zb) / l;
  ziegel(z, { at: (u, v, w) => m.at(u - b / 2 - ox, ve + v * s + w * q + 0.09, e - v * q + w * s) }, l, () => [0, b + 2 * ox], k, kind, col);
  g.mk = M.wood;
  // Schalung von unten
  const p = (u, o, d = 0) => m.at(u, vh - (o - zb) * n + d, o);
  g.hex8([p(-b / 2 - ox + 0.04, zb), p(b / 2 + ox - 0.04, zb), p(b / 2 + ox - 0.04, e - 0.04), p(-b / 2 - ox + 0.04, e - 0.04), p(-b / 2 - ox + 0.04, zb, 0.07), p(b / 2 + ox - 0.04, zb, 0.07), p(b / 2 + ox - 0.04, e - 0.04, 0.07), p(-b / 2 - ox + 0.04, e - 0.04, 0.07)], S.wc);
  if (sparren) {
    const N = Math.max(1, Math.round(b / 0.8));
    for (let i = 0; i <= N; i++) {
      const u = lerp(-b / 2 + 0.06, b / 2 - 0.06, i / N);
      g.beam({ at: (o, v, x) => m.at(u + x, v, o) }, zb, vh - 0.06, e - 0.06, ve - 0.02, 0.12, -0.05, 0.05, vary(z.r, S.tc, 0.1));
    }
  }
  g.mk = M.box;
  return { n, y: (o) => vh - (o - zb) * n };
}
// Satteldach. f: Mitte, First entlang x. y: Traufe
export function sattel(z, f, L, D, y, { p = 1.1, k = 0.7, ov = 0.28, ox = 0.26, hip = 0, mat, kind = z.S.k2, col = z.S.c2, ends = [1, 1], nr = 1, gable = 5, gw = true } = {}) {
  const { g, S } = z,
    e = { x: f.x, y: f.y, z: f.z, r: f.r, p: (a, b, c) => f.p(a * k, b * k, c * k) },
    gr = g.gross,
    q = P.gableRoof(g, e, { L: L / k, D: D / k, y: y / k, p, ov: ov / k, ox: ox / k, hip, kind, col, mat: mat || (S.mat === 'fach' ? 'fach' : 'putz'), pc: S.pc, tc: S.tc, seed: z.sd + nr * 7, winr: 0, ends, gable, gw, style: S.bs, sag: 0.02 });
  g.gross = gr;
  return { ridge: q.ridge * k, at: (a, b) => q.at(a / k, b / k) * k };
}
export const kegel = (z, f, y, R, H, o = {}) => P.coneRoof(z.g, f, y, R, H, o.kind || z.S.k2, o.col || z.S.c2, z.r, o);
// Licht unter einem Dach
export const leuchte = (z, p, R = 3, s = 1) => hlaterne(z.g, p, z.r, s, R);
export const licht = (z, p, R = 3) => z.g.out.lamps.push([p[0], p[2], R, p[1]]);
// Leiter, Seil mit Haken und Last, die im Wind schwingt. last(g, Rahmen, r) hängt sie an
export function seil(z, p, l, last, k = 0.5) {
  const { g } = z,
    n = g.n,
    q = [p[0], p[1] - l, p[2]];
  g.tube(p, q, 0.022, hex(0xbfa878), 4);
  g.tube([q[0], q[1] + 0.02, q[2]], [q[0], q[1] - 0.16, q[2]], 0.03, P.IRON, 4);
  last?.(g, new Frame(q[0], q[1] - 0.16, q[2], z.F.r), z.r);
  schwing(g, n, p, l + 1, k);
}
// Kiste, Ballen, Fass, Sack, Stamm, Block, Korb: hängt mit der Oberkante an f
export const LAST = {
  heu: (g, f, r) => {
    g.mk = M.wood;
    g.box(f, 0, -0.62, 0, 0.85, 0.55, 0.6, vary(r, hex(0xd0a850), 0.1));
    for (let i = 0; i < 60; i++) g.leaf(f.p(r.r(-0.45, 0.45), r.r(-0.66, -0.04), r.r(-0.32, 0.32)), 0.2, [r.r(-1, 1), 0.5, r.r(-1, 1)], vary(r, hex(0xd9b45e), 0.2), 0);
    g.mk = M.box;
    for (const x of [-0.2, 0.2]) g.box(f, x, -0.64, 0, 0.04, 0.6, 0.64, hex(0xbfa878));
  },
  fass: (g, f, r) => {
    for (const x of [-0.3, 0.3]) g.tube(f.p(0, 0, 0), f.p(x, -0.42, 0), 0.018, hex(0xbfa878), 3);
    P.cask(g, { p: (x, y, z) => f.p((y - 0.38) * 1.05, -0.72 + x * 1.05, z * 1.05) }, r, vary(r, PAL.wood[0], 0.12));
  },
  sack: (g, f, r) => {
    for (const x of [-0.16, 0.16]) g.sphere(f.p(x, -0.42, 0), 0.24, 0.34, 0.22, vary(r, hex(0xcdb98a), 0.1), 0, 8, 6);
    g.cyl(f, 0, -0.16, 0, 0.12, 0.05, 0.16, 6, hex(0xbfa878));
  },
  kiste: (g, f, r) => {
    for (const x of [-0.3, 0.3]) for (const y of [-0.3, 0.3]) g.tube(f.p(0, 0, 0), f.p(x, -0.42, y), 0.014, hex(0xbfa878), 3);
    g.mk = M.wood;
    g.box(f, 0, -1.02, 0, 0.72, 0.6, 0.62, vary(r, PAL.wood[2], 0.08));
    for (const y of [-1.03, -0.5]) g.box(f, 0, y, 0, 0.8, 0.09, 0.7, vary(r, PAL.wood[0], 0.08));
    g.mk = M.box;
  },
  block: (g, f, r) => {
    for (const x of [-0.3, 0.3]) g.tube(f.p(0, 0, 0), f.p(x, -0.42, 0), 0.022, P.IRON, 3);
    g.mk = M.stone;
    g.box(f, 0, -0.98, 0, 0.85, 0.56, 0.6, stoneC(r, PAL.stone[2], 0.4));
    g.mk = M.box;
  },
  stamm: (g, f, r) => {
    for (const x of [-0.5, 0.5]) g.tube(f.p(0, 0, 0), f.p(x, -0.45, 0), 0.018, hex(0xbfa878), 3);
    for (const [y, q] of [[-0.62, -0.17], [-0.62, 0.17], [-0.36, 0]]) {
      g.qk = M.wood;
      g.tube(f.p(-1.1, y, q), f.p(1.1, y, q), 0.17, vary(r, PAL.wood[0], 0.12), 8);
      g.qk = 0;
      for (const e of [-1, 1]) g.sphere(f.p(e * 1.1, y, q), 0.02, 0.15, 0.15, hex(0xc9a873), 0, 6, 4);
    }
  },
  korb: (g, f, r) => {
    for (let i = 0; i < 3; i++) g.tube(f.p(0, 0, 0), f.p(Math.sin(i * 2.1) * 0.32, -0.5, Math.cos(i * 2.1) * 0.32), 0.014, hex(0xbfa878), 3);
    g.cyl(f, 0, -0.95, 0, 0.27, 0.38, 0.45, 10, vary(r, hex(0xb98d50), 0.1));
    for (let i = 0; i < 9; i++) g.sphere(f.p(Math.sin(i * 2.4) * 0.05 * i ** 0.7, -0.48 + 0.02 * (i % 3), Math.cos(i * 2.4) * 0.05 * i ** 0.7), 0.1, 0.09, 0.1, vary(r, r.p([hex(0xc7402e), hex(0xd9a03a), hex(0x86a83c)]), 0.1), 0, 6, 4);
  },
  haeute: (g, f, r) => {
    g.mk = M.wood;
    g.box(f, 0, -0.1, 0, 1.3, 0.07, 0.07, PAL.wood[0]);
    g.mk = M.box;
    for (const x of [-0.42, 0, 0.42]) g.quad(f.p(x - 0.19, -0.1, 0.05), f.p(x + 0.19, -0.1, 0.05), f.p(x + 0.14, -1.05, 0.05), f.p(x - 0.14, -1.05, 0.05), vary(r, hex(0xa8673a), 0.2), 2);
  },
};
export { G, Frame, M, boxMap, wallMap, roundMap, rectSides, rng, clamp, hyp, lerp, mixc, hex, vary, TAU, P, PAL, stoneC, RT, WL, TUCH };
