// Detailmodus, gemeinsame Bausteine der Teile. Kataloge: zutat-wand.js, zutat-dach.js, zutat-boden.js.
// Ein Teil entsteht immer für sich um den Ursprung und wird danach vergrößert, gedreht und ans Gebäude gehängt.
// So sieht es überall gleich aus, auch wenn das Haus wandert, und kein anderer Zufall des Hauses verrutscht.
import { G, Frame, K, M, boxMap, wallMap, roundMap, rectSides } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp } from './util.js';
import * as P from './parts.js';
import * as B2 from './build2.js';
import * as Z from './zierde-teile.js';
import * as HO from './hof-teile.js';
import { mini } from './props.js';
import { bogen, biege } from './zutat-rund.js';
export { G, Frame, K, M, boxMap, wallMap, roundMap, rectSides, hex, vary, rng, lerp, clamp, TAU, mixc, hyp, P, B2, Z, HO, mini };
export const { PAL, IRON, GOLD, DARK, LEAF, FLOWERS, stoneC } = P;
export const { TUCH, LEINEN, SEIL, GRUEN, TON, mal, gross, balken, ast, dreh, busch, holz, steinig } = Z;
export const NACHT = [0.012, 0.01, 0.009],
  LICHT = hex(0xffc868),
  ROT = hex(0xc23b2e),
  WEISS = hex(0xf2ece0),
  KUPFER = [hex(0x5f9a86), hex(0xb4633a), hex(0x6fa48c)],
  WINDDIR = 0.65; // dahin zeigen Fahnen, wie in build2.js
const VIEL = [99, 99, 99, 99];
// Farben des Gebäudes, was fehlt, wird passend gewürfelt. k2, c2: Dachdeckung für kleine Dächer, dort liegt kein Stroh
function stoff(st = {}, r) {
  const q = (l) => l[r.i(l.length)],
    s = { sc: q(PAL.stone), tc: q(PAL.timber), wc: q(PAL.wood), pc: q(PAL.plaster), pt: q(PAL.paint), pt2: q(PAL.paint), bc: q(PAL.brick), rk: 'schindel', rc: q(PAL.schindel), fa: q(TUCH), fb: q(TUCH), bl: q(FLOWERS), bl2: q(FLOWERS) };
  for (const k in st) if (st[k] !== undefined && st[k] !== null) s[k] = st[k];
  s.lt = st.lt || mixc(s.sc, PAL.plaster[3], 0.3);
  const stroh = s.rk === 'stroh';
  s.k2 = stroh ? 'schindel' : s.rk;
  s.c2 = stroh ? PAL.schindel[1] : s.rc;
  return s;
}
// Eintrag im Katalog.
//   mass [Breite, Höhe, Unterkante]: Unterkante zählt vom getroffenen Punkt, 0 heißt, das Teil steht darauf
//   arten [[Name, Wert], ...] der Wert kommt als z.a an
//   bau(z): g, f, m (Fläche: u quer, v hoch, o nach außen), r, R(n) eigener Zufall je Merkmal, S Farben, a, v, neig,
//           h(x, z) Boden, tief (Abstand zum Boden davor), frei [links, rechts, oben, unten], wind (Richtung der Fahnen), still,
//           rund (Halbmesser einer runden Wand, sonst 0)
export const zutat = (k, name, gruppe, ort, mass, arten, bau, gr = [0.6, 1.6], hoch = 0) => ({
  k,
  name,
  gruppe,
  ort,
  arten: arten.map((a) => a[0]),
  gr,
  b: mass[0],
  h: mass[1],
  u: mass[2] || 0,
  bau(g, f, r, o = {}) {
    // hoch: so weit ragt das Teil über die Dachfläche. Dicht unter dem First wird es kleiner, damit es hinten nicht herausschaut
    const oben = Array.isArray(o.frei) ? o.frei[2] : o.frei?.o,
      eng = hoch && oben < 5.8 ? clamp((oben * Math.sin(o.neig ?? 0.8)) / (hoch * (o.g || 1)), 0.5, 1) : 1,
      s = clamp(o.g || 1, 0.3, 4) * eng,
      sd = (r() * 1e6) | 0,
      L = new G(sd),
      R = (...n) => rng(sd, ...n),
      v = (((o.v | 0) % arten.length) + arten.length) % arten.length,
      F = new Frame(),
      fr = Array.isArray(o.frei) ? o.frei : o.frei ? [o.frei.l, o.frei.r, o.frei.o, o.frei.u] : VIEL;
    // Dachziegel und Muster wie am Haus
    L.sd = g.sd;
    L.fm = g.fm;
    L.hw = g.hw;
    L.st = Math.max(g.st, 2);
    const rund = ort === 'wand' && o.rund ? o.rund / s : 0,
      B = rund && bogen(rund),
      boden = o.h
        ? (x, y) => {
            const q = B ? B.p(x, y) : [x, y];
            return o.h(q[0] * s, q[1] * s) / s;
          }
        : () => (o.y0u ? -o.y0u / s : 0);
    bau({
      g: L,
      f: F,
      m: { ...boxMap(F), L: mass[0] },
      r: R(1),
      R,
      sd,
      S: stoff(o.st, R(2)),
      a: arten[v][1],
      v,
      neig: clamp(o.neig ?? 0.8, 0, 1.4),
      h: boden,
      tief: ort === 'wand' && o.h ? Math.max(-boden(0, 0.6), ...[-0.5, 0.5].map((x) => -boden(x, 0.6) - 0.7)) : o.y0u !== undefined ? o.y0u / s : null, // ein Sims oder Vordach darunter ist kein Boden
      frei: VIEL.map((x, i) => (fr[i] ?? x) / s),
      wind: WINDDIR - f.r,
      still: !!(o.lo || o.pic || o.still),
      lo: !!o.lo,
      allein: !!o.allein, // Tür oben an einer Treppe: nichts daneben stellen
      rund,
    });
    if (B) biege(L, B);
    haenge(g, L, f, s);
  },
});
// Fertiges Teil b um den Ursprung in den Rahmen f stellen, s mal so groß
function haenge(g, b, f, s) {
  const [P0, A, N] = b.D,
    n = b.n,
    [c, k] = [f.c * s, f.s * s],
    ort = (a, i) => {
      const x = a[i],
        z = a[i + 2];
      a[i] = f.x + x * c + z * k;
      a[i + 1] = f.y + a[i + 1] * s;
      a[i + 2] = f.z - x * k + z * c;
    };
  for (let i = 0; i < n * 12; i += 3) ort(P0, i);
  for (let i = 0; i < n * 16; i += 4) ort(A, i);
  for (let i = 0; i < n * 6; i += 6) {
    const x = N[i];
    N[i] = x * f.c + N[i + 2] * f.s;
    N[i + 2] = N[i + 2] * f.c - x * f.s;
  }
  // Laternen brennen jede Nacht, nur Fenster (sie haben einen Werkstoff) sind auch einmal dunkel
  for (let i = 0; i < n; i++) if (!b.D[4][i] && A[i * 16 + 3] >= 1 && A[i * 16 + 3] < 2) for (let j = 3; j < 16; j += 4) A[i * 16 + j] = 1.2;
  g.add(b);
  const p = (x, y, z) => f.p(x * s, y * s, z * s),
    o = g.out,
    q = b.out;
  for (const [x, z, R, y = 1] of q.lamps) {
    const e = p(x, y, z);
    o.lamps.push([e[0], e[2], R * clamp(s, 0.7, 1.4), e[1]]);
  }
  for (const e of q.smoke) o.smoke.push(p(...e));
  for (const e of q.fire) o.fire.push([...p(...e), ...e.slice(3)]);
  for (const a of q.anim) {
    const e = p(...a.p);
    o.anim.push({
      ...a,
      p: e,
      r: a.r + f.r,
      s: (a.s || 1) * s,
      f: (me, t, dt, v) => {
        me.rotation.y = a.r;
        a.f(me, t, dt, v);
        me.rotation.y += f.r;
        me.position.set(e[0] + v.x, e[1] + v.y, e[2] + v.z);
      },
    });
  }
}
// Bewegtes Stück: bau(g, Rahmen), tun(Netz, Zeit) setzt rotation. Im Bildchen und beim Ziehen steht es still
export function regt(z, p, bau, tun) {
  if (z.still) return bau(z.g, z.f.sub(...p));
  const w = new G(z.sd);
  bau(w, new Frame());
  const q = w.geometry();
  q.userData.tief = -99;
  z.g.out.anim.push({ k: 'teil', g: q, p, r: 0, f: tun });
}
// ---------- Kleine Helfer ----------
export const vor = (m, o) => ({ ...m, at: (u, v, w) => m.at(u, v, w + o) });
export const ab = (m, a, b = 0, c = 0) => ({ ...m, at: (u, v, w) => m.at(u + a, v + b, w + c) });
// Querschnitt: u läuft nach außen, v hoch, o zur Seite
export const quer = (m, u = 0) => ({ at: (o, v, x) => m.at(u + x, v, o) });
export const lampe = (g, p, R = 3) => g.out.lamps.push([p[0], p[2], R, p[1]]);
export const H = (g, m, ...a) => holz(g, () => g.hx(m, ...a));
export const ST = (g, m, ...a) => steinig(g, () => g.hx(m, ...a));
// Dunkle oder farbige Platte hinter Rahmen: schließt den Spalt zu Steinen, Fachwerk und runden Wänden
export const grund = (g, m, w, v0, v1, c = NACHT, o1 = 0.03, u = 0) => {
  const k = g.mk;
  g.mk = 0;
  g.hx(m, u - w / 2, u + w / 2, v0, v1, -0.14 - (w * w) / 9, o1, c);
  g.mk = k;
};
// Fenster mit Laibung, sitzt fest in jeder Wand. v = Unterkante
export function fenster(z, u, v, w, h, o = {}) {
  const { g, m, r, S } = z,
    kind = o.kind || 'rect',
    stein = o.stein ?? kind !== 'rect',
    c = o.frame || (stein ? S.lt : S.tc);
  if (kind === 'round') g.cyl({ p: (x, y, q) => m.at(u + x, v + q, y - 0.3) }, 0, 0, 0, w / 2 + 0.12, w / 2 + 0.12, 0.33, 12, c);
  else grund(g, m, w + (stein ? 0.3 : 0.1), v - 0.06, kind === 'rect' ? v + h + 0.06 : v + h - w * 0.45, c, 0.03, u);
  P.win(g, vor(o.m || m, 0.02), u, v, w, h, r, { lead: M.raute, ...o, frame: c, sh: stein && kind === 'rect' ? 0.075 : undefined });
}
// Glas, das nachts leuchtet: Vieleck als Liste von Vierecken in der Fläche m
export function scheibe(g, m, l, o, c = P.GLASS, lead = M.klar, w = 0.3) {
  const k = g.qk;
  g.qk = lead;
  for (const q of l) g.quad(...q.map(([a, b]) => m.at(a, b, o)), c, K.glow, null, w);
  g.qk = k;
}
export const eckig = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
// Kleines Satteldach, First entlang x von f. k: Maßstab der Ziegel
export function giebeldach(z, f, o, k = 0.62) {
  const { g, S } = z,
    q = { ...o };
  for (const e of ['L', 'D', 'y', 'ov', 'ox']) q[e] = (q[e] ?? { ov: 0.14, ox: 0.12, y: 0 }[e]) / k;
  const e = gross(f, k),
    pt = g.part,
    RF = P.gableRoof(g, e, { p: 1, kind: S.k2, col: S.c2, mat: 'putz', pc: S.pc, tc: S.tc, seed: z.sd, winr: 0, wob: 0.02, ...q });
  g.part = pt;
  return { at: (x, y) => RF.at(x / k, y / k) * k, ridge: RF.ridge * k };
}
// Pultdach an der Wand: innen Höhe v1, außen bei o Höhe v0
export function pult(z, u0, u1, v0, v1, o, { kind = z.S.k2, col = z.S.c2, k = 0.62, m = z.m, luft = 0.07 } = {}) {
  const { g, r, S } = z,
    l = hyp(o, v1 - v0),
    s = (v1 - v0) / l,
    c = o / l,
    G0 = g.gross;
  g.gross = k;
  P.tiles(g, { at: (u, v, w) => m.at(u0 + u, v0 + v * s + w * c + luft, o - v * c + w * s) }, l, () => [0, u1 - u0], kind, col, r);
  g.gross = G0;
  holz(g, () => {
    for (const u of [u0 + 0.04, u1 - 0.04]) g.beam(quer(m, u), o - 0.02, v0 - 0.02, -0.05, v1 + 0.03, 0.09, -0.035, 0.035, vary(r, S.tc, 0.1));
  });
}
// Runder Bogen aus Holz oder Stein als Streifen zwischen zwei Punktreihen
export function bogenlinie(g, m, P0, w, o0, o1, c) {
  for (let i = 0; i < P0.length - 1; i++) g.beam(m, ...P0[i], ...P0[i + 1], w, o0, o1, typeof c === 'function' ? c() : c);
}
// Strebe schräg von der Wand nach außen
export const buege = (g, m, u, v0, v1, o, c, w = 0.09) =>
  holz(g, () => {
    g.beam(quer(m, u), 0, v0, o, v1, w, -w / 2, w / 2, c);
    g.hx(m, u - w * 0.6, u + w * 0.6, v0 - 0.12, v1 + 0.04, -0.12, 0.09, c);
  });
// Laub auf einer Fläche. at(i) liefert [u, v, Dichte]
export function laub(g, m, u, v, s, n, c, r, { b = 0.12, o = 0.09, bl = null, blp = 0.2, gr = [0.14, 0.24] } = {}) {
  const p = m.at(u, v, 0),
    q = m.at(u, v, 1),
    N = [q[0] - p[0], 0.4, q[2] - p[2]];
  for (let i = 0; i < n; i++) g.leaf(m.at(u + r.r(-s, s), v + r.r(-b, b), o + r() * 0.12), r.r(...gr), N, vary(r, c, 0.28));
  if (bl && r.is(blp)) {
    const e = m.at(u + r.r(-s, s), v + r.r(-b, b), o + 0.16);
    g.leaf(e, 0.15, N, vary(r, bl, 0.12), K.cloth);
    g.leaf(e, 0.11, N, vary(r, mal(bl, 0.75), 0.1), K.cloth);
  }
}
// Laterne, deren Licht auch das Umfeld färbt. m: Fläche, an der sie hängt
export function hlaterne(g, p, r, s = 1, R = 3.2, c = IRON) {
  const f = new Frame(p[0], p[1], p[2]),
    a = 0.085 * s;
  g.box(f, 0, 0, 0, a * 1.9, 0.24 * s, a * 1.9, LICHT, K.glow);
  g.box(f, 0, -0.03 * s, 0, a * 2.5, 0.035 * s, a * 2.5, c);
  for (const x of [-1, 1]) for (const y of [-1, 1]) g.box(f, x * a, 0, y * a, 0.022 * s, 0.25 * s, 0.022 * s, c);
  g.cyl(f, 0, 0.24 * s, 0, a * 1.9, a * 0.4, 0.12 * s, 4, c, 0, false);
  g.cyl(f, 0, 0.35 * s, 0, a * 0.4, 0.01, 0.06 * s, 4, c, 0, false);
  if (R) g.out.lamps.push([f.x, f.z, R, f.y]);
}
// Alles ab Viereck n schwingt um p
export const schwing = (g, n, p, len, s = 1) => {
  const [D, A] = g.D;
  // Leuchten und Schaukeln teilen sich ein Feld: Laternen leuchten lieber und hängen still
  for (let i = n; i < g.n; i++) if (A[i * 16 + 3] >= 1 && A[i * 16 + 3] < 2) return;
  for (let i = n * 4; i < g.n * 4; i++) {
    A.set([p[0], p[1], p[2], 6 + 0.97 * clamp(((p[1] - D[i * 3 + 1]) / len) * s)], i * 4);
    g.D[3][i >> 2] &= ~1;
  }
};
// Rahmen am Boden unter (x, y): auf schiefem Grund etwas eingesunken. R: halbe Breite
export function auf(z, x, y, a = 0, R = 0.3) {
  const l = [z.h(x, y), z.h(x - R, y), z.h(x + R, y), z.h(x, y - R), z.h(x, y + R)],
    t = Math.min(...l);
  return z.f.sub(x, lerp(t, l.reduce((p, q) => p + q) / 5, 0.4), y, a);
}
// Schwelle einer Tür: nah am Boden rückt sie auf Trittstufenhöhe, weiter oben bleibt sie, wo man hinzeigt
export const schwelle = (z, max = 1.7, stufe = 0.16) => (z.tief !== null && z.tief < max ? stufe - z.tief : 0);
// Wo steht die Tür? Rahmen und Fläche mit der Schwelle bei v = 0. unten: die Tür liegt am Boden
export function tuerort(z, max = 1.7) {
  const v = schwelle(z, max);
  z.m = ab(z.m, 0, v);
  z.f = z.f.sub(0, v, 0);
  z.unten = z.tief === null || z.tief < max;
  const h = z.h;
  z.h = (x, y) => h(x, y) - v;
  return z;
}
// Stufen vor einer Schwelle bei v = 0, hinab bis zum Boden. art: 0 gerade, 1 halbrund. Liefert die Tiefe
export function stufen(z, w, o0 = 0.1, { art = 0, c = z.S.lt, T = 0.3, max = 14, v0 = 0 } = {}) {
  const { g, m, r } = z,
    tief = (o) => Math.min(z.h(-w / 2, o), z.h(0, o), z.h(w / 2, o));
  let n = 1;
  while (n < max && v0 - n * 0.17 > z.h(0, o0 + n * T) + 0.05) n++;
  for (let i = 0; i < n; i++) {
    const v = v0 - i * 0.17,
      o = o0 + (i + 1) * T,
      un = Math.min(tief(o), v - 0.17) - 0.25;
    if (art) {
      const R = w / 2 + 0.1 + i * T,
        N = 7;
      steinig(g, () => {
        for (let j = 0; j < N; j++) {
          const p = (t, q) => m.at(-Math.cos((t / N) * Math.PI) * q, 0, 0.02 + Math.sin((t / N) * Math.PI) * q * (o / R)),
            y = m.at(0, 0, 0)[1],
            e = (t, q, h) => ((k) => [k[0], y + h, k[2]])(p(t, q)),
            c1 = stoneC(r, c, 0.45);
          g.hex8([e(j, 0.01, un), e(j + 1, 0.01, un), e(j + 1, 0.01, v), e(j, 0.01, v), e(j, R, un), e(j + 1, R, un), e(j + 1, R, v), e(j, R, v)], c1);
        }
      });
    } else
      for (let x = -w / 2 - (i ? 0.05 * i : 0), b = -x; x < b - 0.02; ) {
        let e = x + r.r(0.55, 0.95);
        if (b - e < 0.35) e = b;
        g.brick(m, x + 0.005, e - 0.005, un, v - r() * 0.01, i ? o - T - 0.03 : -0.2, o + r() * 0.02, stoneC(r, c, 0.5));
        x = e;
      }
  }
  return o0 + n * T;
}
// Korb voll Obst, nur die obere Lage wird gebaut. R: Halbmesser
export function obst(g, e, R, h, r, c) {
  const k = hex(0xb98d50);
  g.cyl(e, 0, 0, 0, R * 0.76, R, h, 9, vary(r, k, 0.12));
  g.cyl(e, 0, h - 0.03, 0, R * 1.05, R * 1.05, 0.04, 9, mal(k, 0.78), 0, false);
  for (let j = 0; j < 8; j++) {
    const t = Math.sqrt((j + 0.3) / 8) * R * 0.78;
    g.sphere(e.p(Math.sin(j * 2.4) * t, h + (j < 3 ? R * 0.2 : R * 0.04), Math.cos(j * 2.4) * t), R * 0.32, R * 0.3, R * 0.32, vary(r, c, 0.2), 0, 5, 3);
  }
}
// ---------- Tiere ----------
const FELL = [[hex(0xc47a3a), hex(0xf2ebdf)], [hex(0x26221f), hex(0x26221f)], [hex(0x8b8278), hex(0xe8e2d8)], [hex(0xefe7da), hex(0xf6f1e8)], [hex(0x6b5138), hex(0xd8c4a0)]];
// Katze: 'schlaf' eingerollt, 'sitz', 'lieg' auf dem First. c: Fell 0 bis 4
export function katze(g, f, r, pose, c = r.i(5)) {
  const [a, w] = FELL[c],
    st = (i) => (c === 1 || c === 3 ? a : i % 2 ? mal(a, 0.72) : a),
    kopf = (e, zu) => {
      g.sphere(e.p(0, 0, 0), 0.075, 0.066, 0.07, a, 0, 9, 6);
      g.sphere(e.p(0, -0.018, 0.058), 0.034, 0.025, 0.024, w, 0, 6, 4);
      g.sphere(e.p(0, -0.004, 0.078), 0.009, 0.008, 0.008, hex(0xc77a72), 0, 4, 3);
      for (const s of [-1, 1]) {
        g.cyl(e, s * 0.045, 0.036, -0.005, 0.03, 0.002, 0.07, 4, st(1), 0, false);
        if (zu) g.box(e, s * 0.03, 0.006, 0.064, 0.026, 0.006, 0.012, DARK);
        else g.sphere(e.p(s * 0.03, 0.012, 0.06), 0.013, 0.015, 0.01, hex(0x9ab03a), 0, 5, 4);
      }
    };
  if (pose === 'schlaf') {
    const l = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8,
        q = -0.5 + t * 4.4;
      l.push([Math.sin(q) * 0.13, 0.085 - t * 0.02, Math.cos(q) * 0.12, lerp(0.075, 0.1, Math.sin(t * Math.PI)) * (t > 0.85 ? 0.75 : 1), lerp(0.065, 0.09, Math.sin(t * Math.PI))]);
    }
    ast(g, f, l, 8, (i) => st(i));
    g.sphere(f.p(0, 0.05, 0), 0.11, 0.05, 0.1, mal(a, 0.8), 0, 7, 4);
    const s = [];
    for (let i = 0; i <= 6; i++) s.push([Math.sin(3.7 + i * 0.42) * 0.21, 0.035, Math.cos(3.7 + i * 0.42) * 0.2, i === 6 ? 0.012 : 0.026]);
    ast(g, f, s, 5, (i) => st(i + 1));
    kopf(f.sub(-0.09, 0.085, 0.17, -0.7), 1);
  } else if (pose === 'lieg') {
    ast(g, f, [[-0.24, 0.07, 0, 0.05], [-0.16, 0.09, 0, 0.085], [0, 0.085, 0, 0.08], [0.13, 0.09, 0, 0.08], [0.22, 0.11, 0, 0.05]], 8, (i) => st(i));
    for (const [x, s] of [[-0.12, 1], [-0.12, -1], [0.16, 1], [0.16, -1]]) ast(g, f, [[x, 0.09, s * 0.06, 0.036], [x + 0.03, -0.04, s * 0.13, 0.026], [x + 0.06, -0.11, s * 0.16, 0.024]], 5, w);
    kopf(f.sub(0.29, 0.15, 0.02, 1.1), r.is(0.5));
    const n = g.n,
      p = f.p(-0.25, 0.08, 0.03);
    ast(g, f, [[-0.24, 0.07, 0.02, 0.028], [-0.3, -0.02, 0.1, 0.024], [-0.31, -0.16, 0.13, 0.022], [-0.27, -0.27, 0.13, 0.012]], 5, (i) => st(i));
    schwing(g, n, p, 0.5, 0.7);
  } else {
    dreh(g, f, [[0.09, 0], [0.105, 0.06], [0.085, 0.17], [0.055, 0.25], [0.03, 0.29]], 9, (i) => st(i), { qz: 1.1 });
    g.sphere(f.p(0, 0.15, 0.06), 0.05, 0.09, 0.04, w, 0, 6, 5);
    for (const s of [-1, 1]) ast(g, f, [[s * 0.038, 0.17, 0.07, 0.026], [s * 0.038, 0.02, 0.105, 0.02], [s * 0.038, 0.012, 0.13, 0.022, 0.014]], 5, w);
    kopf(f.sub(0, 0.33, 0.045, r.r(-0.6, 0.6)), 0);
    const n = g.n;
    ast(g, f, [[0.05, 0.025, -0.09, 0.024], [0.15, 0.022, -0.07, 0.022], [0.2, 0.024, 0.03, 0.02], [0.16, 0.035, 0.1, 0.01]], 5, (i) => st(i));
  }
}
// Huhn. art: henne, hahn, kueken. pickt: Kopf am Boden
export function huhn(g, f0, r, art = 'henne', pickt = r.is(0.4)) {
  const s = art === 'kueken' ? 0.5 : art === 'hahn' ? 1.25 : 1.08,
    f = gross(f0, s),
    c = art === 'kueken' ? hex(0xf0cf5a) : art === 'hahn' ? r.p([hex(0xb5562a), hex(0x3a2a24)]) : r.p([hex(0xc98f4e), hex(0xf0e8da), hex(0x7a4022), hex(0x3a3432), hex(0xb56a34)]),
    k = art === 'hahn' ? hex(0xd9923a) : c,
    sw = art === 'hahn' ? hex(0x1f5a48) : mal(c, 0.62),
    e = pickt ? [[0, 0.24, 0.09], [0, 0.13, 0.19], [0, 0.07, 0.21]] : [[0, 0.24, 0.08], [0, 0.34, 0.115], [0, 0.395, 0.13]];
  for (const x of [-0.035, 0.035]) {
    g.tube(f.p(x, 0.13, 0), f.p(x, 0.005, 0.01), 0.009 * s, hex(0xd99a30), 3);
    if (art !== 'kueken') for (const a of [-0.03, 0, 0.03]) g.tube(f.p(x, 0.008, 0.01), f.p(x + a, 0.006, 0.055), 0.006 * s, hex(0xd99a30), 3);
  }
  ast(g, f, [[0, 0.25, -0.18, 0.025, 0.035], [0, 0.2, -0.11, 0.075, 0.09], [0, 0.18, 0, 0.095, 0.1], [0, 0.21, 0.08, 0.06, 0.075], [0, 0.24, 0.12, 0.02]], art === 'kueken' ? 5 : 6, () => vary(r, c, 0.05));
  ast(g, f, [[...e[0], 0.05], [...e[1], 0.034], [...e[2], 0.036]], 5, k);
  const h = e[2];
  g.sphere(f.p(h[0], h[1] + 0.012, h[2] + 0.008), 0.038 * s, 0.038 * s, 0.042 * s, k, 0, 6, 4);
  const z = pickt ? [0, -0.04, 0.03] : [0, -0.004, 0.055];
  ast(g, f, [[h[0], h[1] + 0.01, h[2] + 0.035, 0.014], [h[0] + z[0], h[1] + z[1] + 0.004, h[2] + z[2] + 0.02, 0.003]], 4, hex(0xe0a030));
  if (art !== 'kueken') {
    const q = art === 'hahn' ? 1.7 : 1;
    for (let i = 0; i < 3; i++) g.sphere(f.p(0, h[1] + 0.045 + (i === 1 ? 0.012 : 0) * q, h[2] - 0.02 + i * 0.022), 0.008 * s, 0.02 * q * s, 0.014 * s, ROT, 0, 4, 3);
    g.sphere(f.p(0, h[1] - 0.035, h[2] + 0.04), 0.009 * s, 0.02 * s, 0.011 * s, ROT, 0, 4, 2);
    for (let i = 0, n = art === 'hahn' ? 7 : 3; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.018,
        l = art === 'hahn' ? 0.26 : 0.12;
      ast(g, f, [[x, 0.23, -0.14, 0.012, 0.02], [x * 1.6, 0.25 + l * 0.8, -0.2 - i * 0.008, 0.012, 0.026], [x * 2.2, 0.22 + l * (art === 'hahn' ? 0.75 : 1), -0.24 - l * 0.35 - i * 0.01, 0.004, 0.008]], 4, vary(r, sw, 0.2));
    }
  }
  for (const x of [-1, 1]) {
    g.sphere(f.p(x * 0.09, 0.2, -0.03), 0.02 * s, 0.06 * s, 0.1 * s, mal(c, 0.82), 0, 5, 3);
    g.sphere(f.p(h[0] + x * 0.034, h[1] + 0.02, h[2] + 0.02), 0.006 * s, 0.008 * s, 0.008 * s, DARK, 0, 4, 2);
  }
}
