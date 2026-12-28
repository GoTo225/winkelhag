// Baukasten: jedes Bauteil (Stein, Balken, Ziegel) ist ein eigener kleiner Körper in einer gemeinsamen Geometrie.
import * as T from '../vendor/three.webgpu.js';
import { hyp, lerp, TAU, vary, rng } from './util.js';
export const K = { solid: 0, glow: 1, cloth: 2, leaf: 3, fire: 4 };
// Stoff mit eigenem Angelpunkt (cen) weht wie eine Fahne: fest am Angelpunkt, weiter weg immer stärker.
// Stoff ohne Angelpunkt und Stoffkörper flattern nur leicht (SOFT).
// Art 5 = Stoff mit eigenem Gewicht je Ecke (Zufallsteil 0 fest bis .97 frei), 6 = schwingt am Angelpunkt.
export const SOFT = 7;
// Werkstoff je Viereck (Farbe.a, siehe shade.js): 0 glatt, sonst weiche Kanten und eigene Malerei
// Ab 32 malt der Shader Muster: feld Gefach mit Begleitstrich (feld + 1 abgeplatzt), zier + 0..5 Ornamente, verband + 0..4 Ziegel
// (Läufer, Fischgrat, Flecht, schräg, Zickzack), bruch Steine, fries + 0..6 Zierbänder, quader gemalte Ecksteine links und rechts,
// laden + 0..6 Fensterläden, ziffer + 0..9, schuppe Wandschindeln, schiefer, stuelp waagerechte Bretter
export const M = { box: 1, stone: 2, wood: 3, putz: 4, tile: 5, biber: 6, spitz: 7, pfanne: 8, raute: 20, blei: 21, klar: 22, feld: 32, zier: 40, verband: 48, bruch: 53, fries: 56, quader: 64, laden: 68, ziffer: 76, schuppe: 88, schiefer: 89, stuelp: 90, tuch: 1024 };
// Oberflächen aus dem Detailmodus, gemalt in shade-flaeche.js: Wände, vier Dachdeckungen, glasierte Ziegel, Holz.
// ranken, wappen, band und bemalt haben je acht Farben. Auf runden Wänden kommt RUND dazu
export const FL = { rauten: 100, graete: 101, feldstein: 102, quader: 103, kamm: 104, lehm: 105, schindel: 106, schuppen: 107, flecht: 108, moos: 109, schach: 110, leisten: 111, kalk: 112, ranken: 113, wappen: 121, band: 129, stroh: 137, kupfer: 138, platten: 139, gras: 140, glasur: 141, schnitz: 142, alt: 143, bemalt: 144, RUND: 100 };
// Dazu im Werkstoff, siehe regung() in shade.js: Laden links und rechts schwingen um ihren Angelpunkt, saison = Eis nur bei Schnee, Blüten nur in der warmen Zeit
export const REG = { links: 256, rechts: 512, saison: 768 };
// Merkmal in D[3]: liegt unter einem Dach, dort bleibt kein Schnee liegen
export const UNTER = 64;
// Wozu ein Viereck gehört (g.wt, steht in D[3] ab Bit 8), damit umbau-flaeche.js es neu bemalen kann. wand: glatte Mauer, mortel und
// brett: Rückwand hinter Steinen und Brettern, 2 und 5 cm tiefer. haut: was davor sitzt, narbe: Steine in Löchern im Putz.
// dach: Unterlage der Ziegel. VORN: Außenseite eines Körpers, TIEF: liegt 13 cm tiefer als gewöhnlich
export const TEILWERK = { wand: 1, mortel: 2, brett: 3, haut: 4, balken: 5, narbe: 6, dach: 7, ziegel: 8, first: 9, kante: 10, tuer: 11, laden: 12, RUND: 16, VORN: 0x2000, TIEF: 0x4000 };
// Alles, was f erzeugt, gehört zu Teilwerk w
export const teilwerk = (g, w, f) => {
  const o = g.wt;
  g.wt = w;
  const x = f();
  g.wt = o;
  return x;
};
// Bauphase der Teile, die f erzeugt: 1 Fenster und Türen, 2 Schmuck und Kleinkram, 3 Kamin. Danach ordnet site.js den Bau
export const phase = (f, s) =>
  function (g, ...a) {
    const o = g.st;
    g.st = Math.max(o, s);
    const x = f(g, ...a);
    g.st = o;
    return x;
  };
export class Frame {
  constructor(x = 0, y = 0, z = 0, r = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.r = r;
    this.c = Math.cos(r);
    this.s = Math.sin(r);
  }
  p(x, y, z) {
    return [this.x + x * this.c + z * this.s, this.y + y, this.z - x * this.s + z * this.c];
  }
  sub(x, y, z, r = 0) {
    const q = this.p(x, y, z);
    return new Frame(q[0], q[1], q[2], this.r + r);
  }
}
// Flächen: at(u,v,o) = entlang, hoch, nach außen
export const wallMap = (f, x0, z0, x1, z1, y = 0) => {
  const L = hyp(x1 - x0, z1 - z0),
    dx = (x1 - x0) / L,
    dz = (z1 - z0) / L;
  return { L, at: (u, v, o) => f.p(x0 + dx * u - dz * o, y + v, z0 + dz * u + dx * o) };
};
export const roundMap = (f, r0, r1, H, y = 0) => {
  const L = TAU * r0;
  return {
    L,
    round: 1,
    at: (u, v, o) => {
      const a = u / r0,
        r = lerp(r0, r1, v / H) + o;
      return f.p(Math.sin(a) * r, y + v, Math.cos(a) * r);
    },
  };
};
export const rectSides = (f, hw, hd, y) => [
  wallMap(f, -hw, hd, hw, hd, y),
  wallMap(f, hw, hd, hw, -hd, y),
  wallMap(f, hw, -hd, -hw, -hd, y),
  wallMap(f, -hw, -hd, -hw, hd, y),
];
// Ebene Fläche als Zahlen und zurück, Funktionen kommen nicht durch den Nebenfaden. null: nicht eben
export const alsZahl = ({ at, ...m }) => {
  const p = at(0, 0, 0),
    e = [at(1, 0, 0), at(0, 1, 0), at(0, 0, 1)].map((q) => q.map((v, i) => v - p[i])),
    n = { ...m, p, e };
  return at(3, 2, 1).every((v, i) => Math.abs(v - alsKarte(n).at(3, 2, 1)[i]) < 1e-4) ? n : null;
};
export const alsKarte = ({ p, e, ...m }) => ({ ...m, at: (u, v, o) => p.map((k, i) => k + e[0][i] * u + e[1][i] * v + e[2][i] * o) });
export const boxMap = (f) => ({ at: (u, v, o) => f.p(u, v, o) });
const F = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [1, 2, 6, 5],
  [2, 3, 7, 6],
  [3, 0, 4, 7],
];
// Zeitplan je Ecke für die Baustelle. Gerechnet wird in 16 Bit, übergeben als Float: three macht aus ganzen 16 Bit Zahlen
// beim Hochladen 32 Bit, hält das danach für ein neues Eckenformat und setzt das Programm noch einmal zusammen
export const takt = (o, k) => new T.BufferAttribute(new Float32Array(o), k);
export class G {
  constructor(seed = 1) {
    // je Viereck 34 Zahlen: 4 Ecken, 4 mal Angelpunkt mit Art + Zufall, Normale, Farbe; S: 1 leicht flatternder Stoff, 2 gedreht, 4 Dach, 8 und 16 Bauphase, 32 Giebel, ab 256 Teilwerk
    this.D = [new Float32Array(12 * 512), new Float32Array(16 * 512), new Float32Array(6 * 512), new Uint16Array(512), new Uint16Array(512)];
    this.n = 0;
    this.sd = seed;
    this.soft = 0;
    this.mk = M.box; // Werkstoff der Körper
    this.qk = 0; // Werkstoff loser Vierecke
    this.r = rng(seed, 77);
    this.hw = rng(seed, 78)(); // eigener Zufall des Hauses für Muster, siehe house()
    this.hn = 0;
    // Schnittregel verbundener Häuser, siehe join.js
    this.cut = null;
    this.part = '';
    this.st = this.wt = this.vo = 0;
    this.nrm = null;
    // alles hier anlegen: spätere neue Felder machen den Bau spürbar langsamer
    this.piv = this.fm = this.nah = null;
    this.krumm = this.same = this.in = this.h8 = this.wid = 0;
    this.out = { smoke: [], lamps: [], anim: [], fire: [] };
  }
  // Zufallsteil, der für das ganze Haus gleich ist (256 Stufen), damit Muster über Wandstücke hinweg laufen.
  // Das letzte Bit wechselt, sonst hielte lod.js benachbarte Stücke für einen Körper.
  house() {
    this.hn ^= 1;
    return (((this.hw * 256) | 0) / 256) * 0.98 + this.hn * 0.0006;
  }
  // Gemalte Fläche dicht vor der Wand
  bild(m, u0, u1, v0, v1, o, mark, col) {
    const q = this.qk;
    this.qk = mark;
    this.quad(m.at(u0, v0, o), m.at(u1, v0, o), m.at(u1, v1, o), m.at(u0, v1, o), col, 0, null, this.house());
    this.qk = q;
  }
  quad(a, b, c, d, col, k = 0, cen = null, w = null, nrm = null) {
    if (this.cut && !this.in) {
      const y = (a[1] + b[1] + c[1] + d[1]) / 4;
      if (this.cut((a[0] + b[0] + c[0] + d[0]) / 4, y, (a[2] + b[2] + c[2] + d[2]) / 4, y)) {
        if (w === null) this.r();
        return;
      }
    }
    let x = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]),
      y = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]),
      z = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
    if (x * x + y * y + z * z < 1e-12) {
      x = (c[1] - b[1]) * (d[2] - b[2]) - (c[2] - b[2]) * (d[1] - b[1]);
      y = (c[2] - b[2]) * (d[0] - b[0]) - (c[0] - b[0]) * (d[2] - b[2]);
      z = (c[0] - b[0]) * (d[1] - b[1]) - (c[1] - b[1]) * (d[0] - b[0]);
    }
    const l = hyp(x, y, z);
    if (l < 1e-9) return;
    x /= l;
    y /= l;
    z /= l;
    let flip = false,
      soft = 0;
    if (cen) {
      const mx = (a[0] + b[0] + c[0] + d[0]) / 4 - cen[0],
        my = (a[1] + b[1] + c[1] + d[1]) / 4 - cen[1],
        mz = (a[2] + b[2] + c[2] + d[2]) / 4 - cen[2];
      if (mx * x + my * y + mz * z < 0) {
        flip = true;
        x = -x;
        y = -y;
        z = -z;
      }
    } else {
      cen = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
      soft = +(k === K.cloth);
    }
    if (nrm) [x, y, z] = nrm;
    if (w === null) w = this.r() * 0.98;
    if (this.piv) cen = this.piv;
    const q = this.n++;
    if (q >= this.D[3].length)
      this.D = this.D.map((o) => {
        const n = new o.constructor(o.length * 2);
        n.set(o);
        return n;
      });
    if (flip) {
      const t = b;
      b = d;
      d = t;
    }
    // ausgeschrieben, weil diese Stelle je Haus zehntausendmal läuft
    const D = this.D,
      P = D[0],
      A = D[1],
      N = D[2],
      S = D[3],
      W = D[4],
      cx = cen[0],
      cy = cen[1],
      cz = cen[2],
      kw = k + w;
    let o = q * 12;
    P[o] = a[0];
    P[o + 1] = a[1];
    P[o + 2] = a[2];
    P[o + 3] = b[0];
    P[o + 4] = b[1];
    P[o + 5] = b[2];
    P[o + 6] = c[0];
    P[o + 7] = c[1];
    P[o + 8] = c[2];
    P[o + 9] = d[0];
    P[o + 10] = d[1];
    P[o + 11] = d[2];
    o = q * 16;
    for (const e = o + 16; o < e; o += 4) {
      A[o] = cx;
      A[o + 1] = cy;
      A[o + 2] = cz;
      A[o + 3] = kw;
    }
    o = q * 6;
    N[o++] = x;
    N[o++] = y;
    N[o++] = z;
    N[o++] = col[0];
    N[o++] = col[1];
    N[o++] = col[2];
    S[q] = this.soft | soft | (flip ? 2 : 0) | (this.st << 3) | (this.part ? (this.part[0] === 'e' ? 36 : 4) : 0) | (this.wt << 8) | this.vo;
    W[q] = k === K.solid ? (this.h8 ? this.mk : this.qk) : this.qk;
  }
  // Teile eines anderen Bauplans anhängen
  add(b) {
    const w = [12, 16, 6, 1, 1],
      N = this.n + b.n;
    // auf Vorrat wachsen: wer viele Teile anhängt, kopierte sonst jedes Mal alles
    if (N > this.D[3].length) {
      const z = Math.max(512, N, this.D[3].length * 2);
      this.D = this.D.map((o, i) => {
        const n = new o.constructor(z * w[i]);
        n.set(o.subarray(0, this.n * w[i]));
        return n;
      });
    }
    this.D.forEach((o, i) => o.set(b.D[i].subarray(0, b.n * w[i]), this.n * w[i]));
    this.n += b.n;
    return this;
  }
  // Zugriff wie auf einfache Listen: P, N, C je Ecke 3, A je Ecke 4 Zahlen, I = Index. A lässt sich mit splice überschreiben.
  get P() {
    return this.D[0].subarray(0, this.n * 12);
  }
  get A() {
    const a = this.D[1].subarray(0, this.n * 16);
    a.splice = (i, c, ...v) => {
      a.set(v, i);
      this.D[3][i >> 4] &= ~1;
    };
    return a;
  }
  get N() {
    return this.per(0);
  }
  get C() {
    return this.per(3);
  }
  per(k) {
    const a = new Float32Array(this.n * 12),
      M = this.D[2];
    for (let i = 0; i < a.length; i++) a[i] = M[((i / 12) | 0) * 6 + k + (i % 3)];
    return a;
  }
  get I() {
    const a = new Uint32Array(this.n * 6);
    for (let q = 0; q < this.n; q++) a.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6);
    return a;
  }
  // Lange Teile genau abschneiden, kurze ganz oder gar nicht
  trim(p, col, k, from, w = null) {
    const l = hyp(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]),
      n = l > 0.5 ? Math.ceil(l / 0.2) : 1,
      yt = Math.max(p[0][1], p[2][1], p[3][1], p[7][1]),
      yu = Math.max(p[1][1], p[2][1], p[6][1]);
    let a = -1;
    const P0 = this.piv;
    w ??= this.same ? this.house() : this.r() * 0.98;
    this.in = 1;
    // Summen der Ecken an beiden Enden
    const [p0, p1, p2, p3, p4, p5, p6, p7] = p,
      L = [p0[0] + p3[0] + p4[0] + p7[0], p0[1] + p3[1] + p4[1] + p7[1], p0[2] + p3[2] + p4[2] + p7[2]],
      H = [p1[0] + p2[0] + p5[0] + p6[0], p1[1] + p2[1] + p5[1] + p6[1], p1[2] + p2[2] + p5[2] + p6[2]];
    const mix = (i, j, t) => [lerp(p[i][0], p[j][0], t), lerp(p[i][1], p[j][1], t), lerp(p[i][2], p[j][2], t)];
    const gone = (t) => {
        const m = (j) => (L[j] * (1 - t) + H[j] * t) / 4;
        return this.cut(m(0), m(1), m(2), lerp(yt, yu, t));
      },
      // Schnittkante zwischen einer freien und einer verdeckten Stelle genau suchen, sonst klafft dort ein Spalt
      edge = (f, c) => {
        for (let i = 0; i < 4; i++) {
          const t = (f + c) / 2;
          gone(t) ? (c = t) : (f = t);
        }
        return c;
      };
    for (let i = 0; i <= n; i++) {
      const off = i === n || gone((i + 0.5) / n);
      if (!off && a < 0) a = i;
      if (off && a >= 0) {
        const s = a ? edge((a + 0.5) / n, (a - 0.5) / n) : 0,
          e = i < n ? edge((i - 0.5) / n, (i + 0.5) / n) : 1;
        // Reststücke behalten den Drehpunkt des ganzen Teils
        this.piv = P0 || [0, 1, 2].map((j) => p.reduce((t, q) => t + q[j] / 8, 0));
        this.hex8(s === 0 && e === 1 ? p : [mix(0, 1, s), mix(0, 1, e), mix(3, 2, e), mix(3, 2, s), mix(4, 5, s), mix(4, 5, e), mix(7, 6, e), mix(7, 6, s)], col, k, s > 0 || e < 1 ? 0 : from, w);
        a = -1;
      }
    }
    this.piv = P0;
    this.in = 0;
  }
  hex8(p, col, k = 0, from = 0, w = null) {
    const c = [0, 0, 0],
      in0 = this.in;
    for (const q of p) {
      c[0] += q[0] / 8;
      c[1] += q[1] / 8;
      c[2] += q[2] / 8;
    }
    if (this.cut && !in0) {
      let r = 0;
      for (const q of p) r = Math.max(r, (q[0] - c[0]) ** 2 + (q[2] - c[2]) ** 2);
      if (!this.cut.weit?.(c[0], c[2], Math.sqrt(r))) return this.trim(p, col, k, from, w);
      this.in = 1;
    }
    w ??= this.same ? this.house() : this.r() * 0.98;
    this.soft = +(k === K.cloth);
    this.h8 = 1;
    for (let i = from; i < 6; i++) {
      const f = F[i];
      this.vo = i === 1 ? 0x2000 : 0;
      this.quad(p[f[0]], p[f[1]], p[f[2]], p[f[3]], col, k, c, w);
    }
    this.soft = this.h8 = this.vo = 0;
    this.in = in0;
  }
  // Trapez auf einer Fläche: unten a0..b0, oben a1..b1
  hq(m, a0, b0, a1, b1, v0, v1, o0, o1, col, k = 0, o2 = o1, bev = 0, from = 0) {
    this.hex8(
      [
        m.at(a0, v0, o0),
        m.at(b0, v0, o0),
        m.at(b1, v1, o0),
        m.at(a1, v1, o0),
        m.at(a0 + bev, v0 + bev, o1),
        m.at(b0 - bev, v0 + bev, o1),
        m.at(b1 - bev, v1 - bev, o2),
        m.at(a1 + bev, v1 - bev, o2),
      ],
      col,
      k,
      from,
    );
  }
  hx(m, u0, u1, v0, v1, o0, o1, col, k = 0) {
    this.hq(m, u0, u1, u0, u1, v0, v1, o0, o1, col, k);
  }
  brick(m, u0, u1, v0, v1, o0, o1, col) {
    const k = this.mk;
    this.mk = M.stone;
    this.hq(m, u0, u1, u0, u1, v0, v1, o0, o1, col, 0, o1, Math.min(0.03, (v1 - v0) * 0.16), 1);
    this.mk = k;
  }
  beam(m, ua, va, ub, vb, w, o0, o1, col) {
    const l = hyp(ub - ua, vb - va) || 1,
      x = ((-(vb - va) / l) * w) / 2,
      y = (((ub - ua) / l) * w) / 2;
    const q = (o) => [m.at(ua - x, va - y, o), m.at(ub - x, vb - y, o), m.at(ub + x, vb + y, o), m.at(ua + x, va + y, o)];
    const k = this.mk;
    if (k === M.box) this.mk = M.wood;
    this.hex8([...q(o0), ...q(o1)], col);
    this.mk = k;
  }
  arc(m, uc, vc, r0, r1, a0, a1, n, o0, o1, col, k = 0) {
    for (let i = 0; i < n; i++) {
      const a = lerp(a0, a1, i / n) + 0.012,
        b = lerp(a0, a1, (i + 1) / n) - 0.012,
        f = (t, r, o) => m.at(uc + Math.cos(t) * r, vc + Math.sin(t) * r, o);
      this.hex8(
        [f(a, r0, o0), f(b, r0, o0), f(b, r1, o0), f(a, r1, o0), f(a, r0, o1), f(b, r0, o1), f(b, r1, o1), f(a, r1, o1)],
        typeof col === 'function' ? col() : col,
        k,
      );
    }
  }
  box(f, x, y, z, sx, sy, sz, col, k = 0) {
    const m = boxMap(f);
    this.hx(m, x - sx / 2, x + sx / 2, y, y + sy, z - sz / 2, z + sz / 2, col, k);
  }
  // Drehkörper
  cyl(f, x, y, z, r0, r1, h, n, col, k = 0, cap = true) {
    this.soft = +(k === K.cloth);
    const c = f.p(x, y + h / 2, z),
      w = this.r() * 0.98,
      q = (a, r, v) => f.p(x + Math.sin(a) * r, y + v, z + Math.cos(a) * r);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU;
      this.quad(q(a, r0, 0), q(b, r0, 0), q(b, r1, h), q(a, r1, h), col, k, c, w);
      if (cap && r1 > 0.01) this.quad(f.p(x, y + h, z), q(a, r1, h), q((a + b) / 2, r1, h), q(b, r1, h), col, k, c, w);
    }
    this.soft = 0;
  }
  tube(a, b, r, col, n = 5) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = hyp(...d) || 1;
    d.forEach((_, i) => (d[i] /= l));
    let u = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const X = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]],
      lx = hyp(...X);
    X.forEach((_, i) => (X[i] /= lx));
    const Y = [d[1] * X[2] - d[2] * X[1], d[2] * X[0] - d[0] * X[2], d[0] * X[1] - d[1] * X[0]],
      c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      w = this.r() * 0.98;
    const q = (e, t) => [0, 1, 2].map((i) => e[i] + (X[i] * Math.cos(t) + Y[i] * Math.sin(t)) * r);
    for (let i = 0; i < n; i++) {
      const s = (i / n) * TAU,
        t = ((i + 1) / n) * TAU;
      this.quad(q(a, s), q(a, t), q(b, t), q(b, s), col, 0, c, w);
    }
  }
  leaf(c, s, n, col, k = K.leaf) {
    const r = this.r,
      a = r() * TAU,
      b = (r() - 0.5) * 2,
      X = [Math.cos(a) * s, b * s * 0.5, Math.sin(a) * s],
      Y = [-Math.sin(a) * s * 0.35 + n[0] * s * 0.3, s * 0.6, Math.cos(a) * s * 0.35 + n[2] * s * 0.3],
      e = (i, j) => [c[0] + X[0] * i + Y[0] * j, c[1] + X[1] * i + Y[1] * j, c[2] + X[2] * i + Y[2] * j];
    this.quad(e(-0.5, 0), e(0, -0.5), e(0.5, 0), e(0, 0.5), col, k, null, null, n);
  }
  // Laubkugel: viele Blättchen, Normalen von der Mitte weg
  puff(c, rad, n, col, s = 0.35, fl = 0.85, k = K.leaf) {
    const r = this.r;
    for (let i = 0; i < n; i++) {
      const y = r() * 2 - 1,
        a = r() * TAU,
        q = Math.sqrt(1 - y * y),
        d = [Math.cos(a) * q, y, Math.sin(a) * q],
        R = rad * (0.72 + 0.32 * r()),
        sh = 0.62 + 0.38 * (y * 0.5 + 0.5);
      const h = hyp(d[0], d[1] + 0.35, d[2]);
      this.leaf(
        [c[0] + d[0] * R, c[1] + d[1] * R * fl, c[2] + d[2] * R],
        s * r.r(0.7, 1.3),
        [d[0] / h, (d[1] + 0.35) / h, d[2] / h],
        vary(r, [col[0] * sh, col[1] * sh, col[2] * sh], 0.2),
        k,
      );
    }
  }
  sphere(c, rx, ry, rz, col, k = 0, n = 8, m = 6) {
    this.soft = +(k === K.cloth);
    const w = this.r() * 0.98,
      q = (i, j) => {
        const a = (i / n) * TAU,
          b = (j / m) * Math.PI;
        return [c[0] + Math.sin(b) * Math.cos(a) * rx, c[1] + Math.cos(b) * ry, c[2] + Math.sin(b) * Math.sin(a) * rz];
      };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) this.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), col, k, c, w);
    this.soft = 0;
  }
  get empty() {
    return !this.n;
  }
  // 32 Byte je Ecke. aP = (Angelpunkt - Ecke) / 16, (Art + Zufall) / 8; zurückrechnen mit pivot()
  geometry() {
    return netz(this.daten());
  }
  // Nur die Zahlen, ohne three: so kommen sie auch aus dem Nebenfaden (faden.js)
  daten() {
    const n = this.n,
      [DP, DA, DM, DS, DW] = this.D,
      P = DP.slice(0, n * 12),
      N = new Int8Array(n * 16),
      C = new Uint16Array(n * 16),
      A = new Int16Array(n * 16),
      I = new (n * 4 > 65535 ? Uint32Array : Uint16Array)(n * 6),
      H = T.DataUtils.toHalfFloat,
      l = 32767 / 16,
      cl = (v) => (v > 32767 ? 32767 : v < -32767 ? -32767 : v);
    let x0 = 1e9,
      y0 = 1e9,
      z0 = 1e9,
      x1 = -1e9,
      y1 = -1e9,
      z1 = -1e9;
    for (let q = 0; q < n; q++) {
      const o = q * 6,
        kn = DS[q] & UNTER ? 64 : 127, // halbe Länge heißt: unter Dach, siehe unter in shade.js
        nx = DM[o] * kn,
        ny = DM[o + 1] * kn,
        nz = DM[o + 2] * kn,
        r = H(DM[o + 3]),
        v = H(DM[o + 4]),
        b = H(DM[o + 5]),
        one = H((DS[q] & 2 ? -1 : 1) * (1 + DW[q]));
      for (let i = 0; i < 4; i++) {
        const e = q * 16 + i * 4,
          t = q * 12 + i * 3,
          x = P[t],
          y = P[t + 1],
          z = P[t + 2];
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
        N[e] = nx;
        N[e + 1] = ny;
        N[e + 2] = nz;
        C[e] = r;
        C[e + 1] = v;
        C[e + 2] = b;
        C[e + 3] = one;
        A[e] = cl((DA[e] - x) * l);
        A[e + 1] = cl((DA[e + 1] - y) * l);
        A[e + 2] = cl((DA[e + 2] - z) * l);
        A[e + 3] = Math.ceil(((DS[q] & 1 ? DA[e + 3] - K.cloth + SOFT : DA[e + 3]) * 32767) / 8);
      }
      const a = q * 4,
        i = q * 6;
      I[i] = I[i + 3] = a;
      I[i + 1] = a + 1;
      I[i + 2] = I[i + 4] = a + 2;
      I[i + 5] = a + 3;
    }
    return { n, P, N, C, A, I, b: [x0, y0, z0, x1, y1, z1] };
  }
}
// Fingerabdruck eines Baus: gleiche Zahl heißt gleiches Modell samt bewegten Teilen. So sagt der Nebenfaden, dass ein Neubau nichts ändert
export function abdruck(g) {
  let h = 2166136261;
  const zahlen = (a, n) => {
      const u = new Uint32Array(a.buffer, a.byteOffset, (n * a.BYTES_PER_ELEMENT) >> 2);
      // k statt h: eine Zahl außerhalb der Funktion legt der Browser bei jedem Schritt neu an, das wäre zehnmal so langsam
      let k = h | 0;
      for (let i = 0, e = u.length; i < e; i++) k = Math.imul(k ^ u[i], 16777619) ^ (k >>> 15);
      h = k;
    },
    netz = (g) => (zahlen(g.D[0], g.n * 12), zahlen(g.D[1], g.n * 16), zahlen(g.D[2], g.n * 6), zahlen(g.D[3], g.n), zahlen(g.D[4], g.n));
  netz(g);
  for (const a of g.out.anim) {
    if (a.g?.D) netz(a.g);
    zahlen(new Float32Array([...(a.p || []), a.r || 0, a.s || 0, a.g?.n || 0]), (a.p?.length || 0) + 3);
  }
  return g.n + ':' + g.out.anim.length + ':' + (h >>> 0);
}
// Netz, das nie wiederkommt, aus der Szene nehmen. three merkt sich jedes je gezeichnete Netz samt seinen Feldern im Hauptspeicher,
// bis es dieses Ereignis bekommt: Geometrie freigeben allein leert nur die Grafikkarte. Das letzte Netz je Werkstoff und Eckenformat
// bleibt gemerkt, bis das nächste geht, sonst würfe three mit ihm das Programm weg und müsste es beim nächsten Bau neu übersetzen
const letztes = new WeakMap();
export function entlasse(m, geteilt = false) {
  m.removeFromParent();
  if (!geteilt) m.geometry.dispose();
  let l = letztes.get(m.material);
  if (!l) letztes.set(m.material, (l = new Map()));
  const k = Object.keys(m.geometry.attributes).join() + m.castShadow,
    a = l.get(k);
  if (a === m) return;
  l.set(k, m);
  a?.dispatchEvent({ type: 'dispose' });
}
export function netz({ n, P, N, C, A, I, b }) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(P, 3));
  g.setAttribute('normal', new T.BufferAttribute(N, 4, true));
  // dieselben Bytes als echte halbe Zahlen, sonst liest WebGPU sie als ganze
  g.setAttribute('color', new T.BufferAttribute(self.Float16Array ? new Float16Array(C.buffer, C.byteOffset, C.length) : Float32Array.from(C, T.DataUtils.fromHalfFloat), 4));
  g.setAttribute('aP', new T.BufferAttribute(A, 4, true));
  g.setIndex(new T.BufferAttribute(I, 1));
  g.boundingBox = new T.Box3(new T.Vector3(b[0], b[1], b[2]), new T.Vector3(b[3], b[4], b[5]));
  const s = (g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere()));
  s.radius += 0.4;
  g.userData.n = n;
  return g;
}
// Angelpunkt der Ecke v einer fertigen Geometrie
export const pivot = (g, v) => {
  const P = g.attributes.position.array,
    A = g.attributes.aP.array;
  return [0, 1, 2].map((i) => P[v * 3 + i] + (A[v * 4 + i] * 16) / 32767);
};
