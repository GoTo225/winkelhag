// Bauernhof, kleine Teile: Wände mit Öffnungen, Stall- und Scheunentore, Zäune, Hofmauern, Misthaufen, Tröge, Werkzeug, Tauben.
import { Frame, wallMap, boxMap, K, M } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp } from './util.js';
import * as P from './parts.js';
import { mini } from './props.js';
import { style, at, sfr, swing, roof } from './build2.js';
import { bar, seil, holz, steinig } from './harbor-parts.js';
const { PAL, IRON, DARK, LEAF } = P;
export const HEU = hex(0xd0a850),
  STROH = hex(0xdcb964),
  MIST = hex(0x4b3522),
  WASSER = hex(0x3b7a84),
  WEISS = hex(0xefe8da),
  FELL = [hex(0x6b4226), hex(0x8a8177), hex(0x3d2a1e), hex(0xb08a58), hex(0xcfc4b4)],
  KUH = [hex(0x7a4326), hex(0xe9e0d0), hex(0xa5683a), hex(0x3a2f2b)];
export { bar, seil, holz, steinig, at, sfr };
// Kleine Kugel aus wenigen Flächen: Beere, Rose, Frucht
export function kugel(g, p, rx, ry, rz, c, k = 0, n = 5) {
  const w = g.r() * 0.98,
    R = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU + w * 6;
    R.push([p[0] + Math.sin(a) * rx, p[1], p[2] + Math.cos(a) * rz]);
  }
  const o = [p[0], p[1] + ry, p[2]],
    u = [p[0], p[1] - ry, p[2]];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU + w * 6;
    g.quad(R[i], u, R[i + 1], o, c, k, null, w, [Math.sin(a) * 0.86, 0.5, Math.cos(a) * 0.86]);
  }
}
// Rundlicher Stein am Boden, unten offen
export function kiesel(g, p, rx, ry, rz, c, n = 6, k0 = 0) {
  const w = g.r() * 0.98,
    ph = w * 6,
    q = (i, k, y) => {
      const a = ((i % n) / n) * TAU + ph;
      return [p[0] + Math.sin(a) * rx * k, p[1] + y * ry, p[2] + Math.cos(a) * rz * k];
    },
    m = [p[0], p[1] - ry, p[2]];
  for (let i = 0; i < n; i++) {
    g.quad(q(i, 0.92, -0.8), q(i + 1, 0.92, -0.8), q(i + 1, 1, 0.2), q(i, 1, 0.2), c, k0, m, w);
    g.quad(q(i, 1, 0.2), q(i + 1, 1, 0.2), q(i + 1, 0.58, 0.88), q(i, 0.58, 0.88), c, k0, m, w);
  }
  for (let i = 1; i < n - 1; i += 2) g.quad(q(0, 0.58, 0.88), q(i, 0.58, 0.88), q(i + 1, 0.58, 0.88), q(i + 2, 0.58, 0.88), c, k0, m, w);
}
// Bodenhöhe des Hauses: auch in der Mitte darf keine Wiese durch das Pflaster schauen
export function sohle(it, ctx) {
  const F = new Frame(it.x, 0, it.z, it.rot || 0);
  let y = ctx.y0;
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) {
    const p = F.p((i / 6 - 0.5) * it.w, 0, (j / 6 - 0.5) * it.d);
    y = Math.max(y, ctx.h(p[0], p[2]) + 0.05);
  }
  return Math.min(y, ctx.y0 + 0.5);
}
// Dach: auf großen Häusern etwas größere Ziegel, beim Ziehen (g.out.lo) nur glatte Streifen
export function hofdach(g, f, o) {
  const { L, D, y, p, ov = 0.45, ox = 0.4, hip = 0 } = o,
    W = D + ov,
    H = p * W,
    S = hyp(W, H);
  if (!g.out.lo) return roof(g, f, o, clamp(Math.sqrt(((L + 2 * ox) * S * 2) / 85), 1, 1.3));
  const m = boxMap(f),
    yt = y - p * ov + 0.05,
    X = L / 2 + ox,
    n = Math.max(2, Math.round(S / 0.8)),
    h = [hip].flat().map((k) => (k ? (k === 1 ? 0.85 : 0.42) * W : 0)),
    [h0, h1] = [h[0], h[1] ?? h[0]],
    r = rng(o.seed, 3),
    k0 = g.qk;
  g.qk = M.tile;
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n,
      c = vary(r, o.col, 0.1),
      P4 = (x0, x1, x2, x3, z0, z1, z2, z3) => g.quad(m.at(x0, yt + a * H, z0), m.at(x1, yt + a * H, z1), m.at(x2, yt + b * H, z2), m.at(x3, yt + b * H, z3), c);
    for (const s of [1, -1]) {
      const e = (t, q) => s * (X - (q * s > 0 ? h0 : h1) * t) * q;
      P4(e(a, -1), e(a, 1), e(b, 1), e(b, -1), s * W * (1 - a), s * W * (1 - a), s * W * (1 - b), s * W * (1 - b));
      const k = s > 0 ? h0 : h1;
      if (k) P4(s * (X - k * a), s * (X - k * a), s * (X - k * b), s * (X - k * b), s * W * (1 - a), -s * W * (1 - a), -s * W * (1 - b), s * W * (1 - b));
    }
  }
  g.qk = 0;
  for (const s of [1, -1]) if (!(s > 0 ? h0 : h1)) g.quad(m.at((s * L) / 2, yt, -W), m.at((s * L) / 2, yt, W), m.at((s * L) / 2, yt + H, 0.01), m.at((s * L) / 2, yt + H, -0.01), o.pc);
  g.qk = k0;
  return { re: Math.max(0, L / 2 - Math.max(h0, h1)), ridge: yt + H, H, at: (x, z) => yt + H * (1 - Math.abs(z) / W) };
}
// Wo der Boden vor einer Tür abfällt, führt eine Rampe hinauf: vor Ställen aus Bohlen mit Trittleisten,
// vor dem Scheunentor aus Erde zwischen Bruchstein. T: Türen, o0: Vorderkante des Bodens
export function rampe(g, m, T, ctx, st, r, o0 = 0) {
  const y = m.at(0, 0, 0)[1];
  for (const { u, w } of T || []) {
    const fall = (o, e = 0) => ((p) => y - ctx.h(p[0], p[2]))(m.at(u + e, 0, o0 + o));
    if (fall(0.5) < 0.38) continue;
    const breit = w > 1.8,
      B = w / 2 + (breit ? 0.3 : 0.06),
      k = breit ? 0.5 : 0.72,
      lm = breit ? 4 : 3;
    let l = 0.8;
    while (l < lm && fall(l) > l * k) l += 0.1;
    const t = fall(l) - 0.04, // Höhe, die sie überwindet
      hang = t > l * 1.05, // zu steil: endet auf einem Absatz aus Stein
      T1 = hang ? l * 1.05 : t,
      p = (e, q, dy = 0) => m.at(u + e * B, 0.03 - T1 * q + dy, o0 + 0.03 + l * q),
      boden = (v) => [v[0], Math.min(v[1] - 0.05, ctx.h(v[0], v[2]) - 0.3), v[2]];
    // Tiere und Leute gehen darum herum
    for (let o = 0.5; o < l; o += 0.8) ((v) => (g.out.obst ??= []).push([v[0], v[2], B]))(m.at(u, 0, o0 + o));
    if (breit) {
      const N = 5;
      for (let j = 0; j < N; j++) for (const [e, f] of [[-1, -0.3], [-0.3, 0.35], [0.35, 1]])
        g.quad(p(e, j / N), p(f, j / N), p(f, (j + 1) / N), p(e, (j + 1) / N), vary(r, hex(0xb0905f), 0.1), 0, null, null, [0, 1, 0]);
      steinig(g, () => {
        for (const e of [-1, 1]) for (let j = 0; j < N; j++) {
          const a = p(e, j / N), b = p(e, (j + 1) / N);
          g.quad(boden(a), boden(b), b, a, vary(r, st.sc, 0.14), 0, m.at(u, -1, o0 + l / 2));
          for (const q of [0.25, 0.75]) kiesel(g, p(e, (j + q) / N, -0.03), r.r(0.22, 0.28), r.r(0.13, 0.18), r.r(0.22, 0.3), P.stoneC(r, st.sc, 0.6));
        }
      });
    } else holz(g, () => {
      // Bohlen längs, darunter zwei Wangen und Pfosten
      for (let i = 0; i < 4; i++) {
        const e = -0.75 + i * 0.5;
        bar(g, p(e, 0), p(e, 1), (B * 2) / 4 - 0.02, 0.07, vary(r, PAL.wood[1], 0.16));
      }
      if (!g.out.lo) for (let q = 0.3 / l; q < 0.97; q += 0.36 / l) bar(g, p(-0.92, q, 0.055), p(0.92, q, 0.055), 0.07, 0.05, vary(r, PAL.wood[0], 0.12));
      for (const e of [-0.86, 0.86]) {
        bar(g, p(e, 0, -0.11), p(e, 1, -0.11), 0.09, 0.14, vary(r, st.tc, 0.1));
        for (const q of l > 1.8 ? [0.35, 0.7] : [0.45]) {
          const a = p(e, q, -0.14), b = boden(a);
          if (a[1] - b[1] > 0.45) bar(g, b, a, 0.12, 0.12, vary(r, st.tc, 0.1));
        }
      }
    });
    if (hang) steinig(g, () => {
      const a = p(0, 1);
      g.box(new Frame(a[0], 0, a[2], 0), 0, boden(a)[1], 0, B * 2 + 0.2, a[1] - boden(a)[1] - 0.05, 0.7, P.stoneC(r, st.sc, 0.5));
    });
  }
}
// Heu und Stroh: ein dünner, leicht geknickter Halm an p, N zeigt vom Haufen weg
export function heu(g, p, N, r0, c = HEU, l = 0) {
  if (g.out.lo) return;
  const r = g.r;
  l ||= r.r(0.22, 0.42);
  const a = r() * TAU,
    t = [Math.cos(a), r.r(-0.5, 0.35), Math.sin(a)],
    k = (t[0] * N[0] + t[1] * N[1] + t[2] * N[2]) * 0.8,
    d = t.map((v, i) => v - N[i] * k + N[i] * 0.22),
    w = 0.014 + r() * 0.012,
    s = [d[1] * N[2] - d[2] * N[1], d[2] * N[0] - d[0] * N[2], d[0] * N[1] - d[1] * N[0]].map((v) => v * w),
    q = (e, f) => p.map((v, i) => v + d[i] * l * e + s[i] * f);
  g.quad(q(-0.5, -1), q(-0.5, 1), q(0.5, 0.6), q(0.5, -0.6), vary(r, c, 0.16), 0, null, null, [N[0], Math.max(0.35, N[1]) + 0.3, N[2]]);
}
// Aussehen eines Hofgebäudes. sd: gemeinsamer Zufall aller Häuser eines Hofs
export function stil(it, roofs = ['ziegel', 'stroh', 'schindel', 'ziegel', 'schiefer'], stone = 0.6) {
  const s = it.sd ?? it.seed,
    R = (...a) => rng(s, 7, ...a),
    st = style(it, R, { roofs, stone });
  st.ms = R(120).p([0, 0, 1, 2, 2]); // Bruchstein, Quader, Feldsteine
  st.bc = R(121).p(PAL.brick);
  st.fm = { rs: R(122).i(5), rp: R(123).p([0, 0, 0, 1, 2, 3, 4]), sd: s };
  st.gb = R(124).p([0, 3, 5, 2, 0, 3]);
  st.tor = R(125).p([st.pt, mixc(st.pt, st.wc, 0.5), st.wc, PAL.wood[2]]);
  st.hell = R(126).is(0.45) ? mixc(WEISS, st.tc, 0.2) : st.tc; // Leisten auf Toren
  return st;
}
// Stück einer Wand ab u0
export const stueck = (m, u0, L) => ({ ...m, L, round: 0, at: (u, v, o) => m.at(u0 + u, v, o) });
// Dunkler Raum hinter einer Öffnung
export const dunkel = (g, m, u, v, w, h, t = 0.7) => g.hx(m, u - w / 2 - 0.45, u + w / 2 + 0.45, v - 0.1, v + h + 0.4, -t - 0.06, -t, DARK.map((x) => x * 0.8));
// Holzrahmen um eine eckige Öffnung
export function rahmen(g, m, { u, v, w, h }, st, r, { t = 0.14, o = 0.1, unten = false } = {}) {
  holz(g, () => {
    for (const e of [-1, 1]) g.hx(m, u + e * (w / 2 + t / 2) - t / 2, u + e * (w / 2 + t / 2) + t / 2, v, v + h, -0.24, o, vary(r, st.tc, 0.12));
    g.hx(m, u - w / 2 - t * 1.6, u + w / 2 + t * 1.6, v + h, v + h + t * 1.25, -0.24, o + 0.03, vary(r, st.tc, 0.12));
    if (unten) g.hx(m, u - w / 2 - t * 1.4, u + w / 2 + t * 1.4, v - t * 0.8, v, -0.24, o + 0.05, vary(r, st.tc, 0.12));
  });
}
// Gewände und Bogen aus Stein
export function steinbogen(g, m, { u, v, w, h }, st, r) {
  const A = P.mkArch(w),
    sp = v + h - A.rise,
    c = () => P.stoneC(r, st.lt, 0.5);
  A.ring(g, m, u, sp, 0.27, -0.3, 0.13, c);
  for (const e of [-1, 1]) P.quoins(g, m, u + (e * w) / 2, e, v, sp, st.lt, r, { o0: -0.3, o1: 0.12, w: [0.24, 0.38], over: 0, h: 0.38 });
}
// Wand mit Öffnungen ops {u, v, w, h, arch} und Fenstern. Baut nur, was vor der Hand liegt: Wand, Ecken, Rahmen, Fenster
export function wand(g, m, h, st, r, { mat = 'stein', ops = [], fen = 0, sp = 1.8, sill = 1, gr = [0.6, 0.62], ecken = true, frei = () => true, laden = null, box = 0, rand = true } = {}) {
  r = rng(r.i(1e9)); // eigener Zufall, damit die leichte Fassung denselben Hof ergibt
  const L = m.L,
    lie = ops.map((o) => (o.v < 0.12 ? { ...o, v: -0.3, h: o.h + o.v + 0.3 } : o)),
    F = [],
    leer = (u, w) => ops.every((o) => Math.abs(o.u - u) > (o.w + w) / 2 + 0.3) && u > w / 2 + 0.35 && u < L - w / 2 - 0.35 && frei(u);
  if (g.out.lo) {
    // beim Ziehen nur gemaltes Mauerwerk
    g.same = 1;
    P.plaster(g, m, L, 0, h, lie, mat === 'holz' ? st.wc : mat === 'ziegel' ? st.bc : mat === 'stein' ? st.sc : st.pc, r, 9, 0.2, st.sc, 0, mat === 'holz' ? M.wood : mat === 'ziegel' ? M.verband : mat === 'stein' ? M.bruch : M.putz);
    g.same = 0;
  } else if (mat === 'fach') {
    P.plaster(g, m, L, 0, h, lie, st.pc, r);
    // Balken in Stücken zwischen den Toren
    const tor = ops.filter((o) => o.v < 0.12).sort((a, b) => a.u - b.u);
    let u0 = 0;
    for (const o of [...tor, null]) {
      const u1 = o ? o.u - o.w / 2 : L,
        l = u1 - u0;
      if (l > 0.28) {
        const n = Math.max(1, Math.round(l / 1.45)),
          bays = [...Array(n)].map((_, i) => {
            const u = u0 + ((i + 0.5) * l) / n,
              b = { w: l / n, blank: true, sill };
            if (fen && l / n > gr[0] + 0.5 && r.is(fen) && leer(u, gr[0])) {
              b.blank = false;
              F.push(u);
            }
            return b;
          });
        if (l < 0.75) holz(g, () => g.hx(m, u0, u1, 0, h, -0.05, 0.08, vary(r, st.tc, 0.1)));
        else P.timber(g, stueck(m, u0, l), l, h, bays, st.tc, r, st.bs);
      }
      if (o)
        holz(g, () => {
          g.hx(m, u1 - 0.05, u1 + o.w + 0.05, h - 0.17, h, -0.05, 0.085, vary(r, st.tc, 0.12));
          if (h - o.v - o.h > 0.55) for (const e of [-0.25, 0.25]) g.hx(m, o.u + e * o.w - 0.07, o.u + e * o.w + 0.07, o.v + o.h + 0.1, h - 0.1, -0.05, 0.06, vary(r, st.tc, 0.12));
        });
      if (o) u0 = u1 + o.w;
    }
    P.stone(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.04) }, L, 0, 0.3, lie, st.sc, r, { row: 0.25 });
  } else {
    if (fen) {
      const n = Math.max(1, Math.round(L / sp));
      for (let i = 0; i < n; i++) if (r.is(fen) && leer(((i + 0.5) * L) / n, gr[0])) F.push(((i + 0.5) * L) / n);
    }
    if (mat === 'holz') {
      P.boards(g, m, L, 0.02, h, lie, st.wc, r);
      holz(g, () => {
        if (ecken) for (const u of [0, L]) g.hx(m, u - 0.12, u + 0.12, 0, h, -0.08, 0.12, vary(r, st.tc, 0.1));
        g.hx(m, 0, L, h - 0.16, h, -0.05, 0.11, vary(r, st.tc, 0.1));
      });
    } else {
      if (mat === 'putz') {
        P.plaster(g, m, L, 0, h, lie, st.pc, r);
        P.stone(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.03) }, L, 0, 0.5, lie, st.sc, r, { row: 0.25 });
      } else P.mauer(g, m, L, 0, h, lie, st.sc, r, { st: mat === 'ziegel' ? 3 : st.ms, bc: st.bc });
      if (ecken && (mat !== 'putz' || st.quoin)) for (const e of [1, -1]) P.quoins(g, m, e > 0 ? 0 : L, e, 0, h, st.lt, r, { ops });
    }
  }
  if (rand)
    for (const o of ops)
      if (o.arch) steinbogen(g, m, o, st, r);
      else rahmen(g, m, o, st, r, { unten: o.v > 0.12 });
  const stein = mat === 'stein' || mat === 'ziegel' || mat === 'putz';
  if (!g.out.lo) for (const u of F) P.win(g, m, u, sill, gr[0] * r.r(0.92, 1.1), gr[1] * r.r(0.92, 1.12), r, { frame: stein ? st.lt : st.tc, kind: stein && r.is(0.4) ? 'arch' : 'rect', sh: stein ? 0.075 : 0, paint: laden, box: r.is(box) });
}
// Türflügel aus Brettern: F steht an der Angel, der Flügel läuft nach dir (1 rechts, -1 links)
export function fluegel(g, F, dir, w, h, r, c, leiste, z = 1) {
  const m = boxMap(F),
    n = Math.max(2, Math.round(w / 0.22)),
    X = (a, b) => (dir > 0 ? [a, b] : [-b, -a]);
  holz(g, () => {
    for (let i = 0; i < n; i++) g.hx(m, ...X((i * w) / n + 0.006, ((i + 1) * w) / n - 0.006), 0.02 + r() * 0.02, h - r() * 0.025, -0.03, 0.025 + r() * 0.012, vary(r, c, 0.15));
    for (const y of h > 1.5 ? [0.14, h * 0.5, h - 0.24] : [0.12, h - 0.22]) g.hx(m, ...X(0.03, w - 0.03), y, y + 0.13, -0.05, 0.065, vary(r, leiste, 0.1));
    const q = h > 1.5 ? [[0.27, h * 0.5], [h * 0.5 + 0.13, h - 0.24]] : [[0.25, h - 0.22]];
    for (const [a, b] of z ? q : []) {
      const [x0, x1] = X(0.1, w - 0.1);
      g.beam(m, dir > 0 ? x0 : x1, a, dir > 0 ? x1 : x0, b, 0.11, -0.045, 0.055, vary(r, leiste, 0.1));
    }
  });
  for (const y of [0.2, h - 0.17]) g.hx(m, ...X(-0.03, w * 0.55), y - 0.028, y + 0.028, 0.06, 0.082, IRON);
}
// Flügel am Rand einer Öffnung; a: Winkel nach außen, 0 zu, 2.4 fast an der Wand
export const angel = (m, u, v, dir, a, o = 0.07) => at(m, u, o, v).sub(0, 0, 0, -dir * a);
// Kopf eines Pferds oder einer Kuh, der aus der Box schaut. F: Boden der Box, +z nach draußen
export function kopf(g, F, r, art, y = 1.55) {
  const pf = art === 'pferd',
    c = vary(r, r.p(pf ? FELL : KUH), 0.1),
    d = c.map((v) => v * 0.6),
    s = r.r(-0.35, 0.35),
    E = F.sub(0, y, 0.12, s),
    b = E.p(0, 0, 0);
  g.tube(F.p(0, y - 0.75, -0.62), F.p(0, y - 0.3, -0.25), pf ? 0.23 : 0.26, c, 8);
  g.tube(F.p(0, y - 0.38, -0.32), b, pf ? 0.17 : 0.2, c, 8);
  g.sphere(b, 0.14, 0.15, 0.17, c, 0, 8, 6);
  if (pf) {
    g.tube(E.p(0, 0, 0.05), E.p(0, -0.24, 0.36), 0.095, c, 8);
    g.sphere(E.p(0, -0.26, 0.38), 0.088, 0.085, 0.1, d, 0, 7, 5);
    if (r.is(0.55)) g.sphere(E.p(0, -0.05, 0.2), 0.035, 0.12, 0.07, WEISS, 0, 6, 4);
    for (const e of [-1, 1]) {
      g.tube(E.p(e * 0.07, 0.1, -0.04), E.p(e * 0.09, 0.27, -0.03), 0.032, c, 4);
      g.sphere(E.p(e * 0.115, 0.03, 0.12), 0.018, 0.026, 0.026, DARK, 0, 5, 4);
    }
    const mc = r.p([hex(0x2a1c14), hex(0xe9dfc9), d]);
    for (let i = 0; i < 9; i++) g.sphere(F.p(r.r(-0.03, 0.03), y - 0.5 + i * 0.08, -0.62 + i * 0.075), 0.045, 0.09, 0.07, vary(r, mc, 0.15), 0, 5, 4);
    g.tube(E.p(-0.1, -0.12, 0.2), E.p(0.1, -0.12, 0.2), 0.016, hex(0x4a2e1c), 4);
  } else {
    g.tube(E.p(0, -0.02, 0.05), E.p(0, -0.16, 0.34), 0.115, c, 8);
    g.sphere(E.p(0, -0.18, 0.37), 0.115, 0.09, 0.08, hex(0xd9a593), 0, 8, 5);
    if (r.is(0.6)) g.sphere(E.p(0, 0, 0.17), 0.06, 0.12, 0.08, WEISS, 0, 6, 4);
    for (const e of [-1, 1]) {
      g.sphere(E.p(e * 0.22, 0.04, -0.02), 0.1, 0.045, 0.05, c, 0, 6, 4);
      g.tube(E.p(e * 0.09, 0.1, -0.02), E.p(e * 0.2, 0.2, 0), 0.032, WEISS, 5);
      g.tube(E.p(e * 0.2, 0.2, 0), E.p(e * 0.2, 0.32, 0.04), 0.02, WEISS, 5);
      g.sphere(E.p(e * 0.12, 0, 0.16), 0.02, 0.026, 0.026, DARK, 0, 5, 4);
    }
  }
}
// Boxentür: unten zu, oben offen mit Tierkopf, oder ganz geschlossen
export function boxentuer(g, m, o, st, r, art, auf = r.is(0.65)) {
  const { u, w } = o,
    h = o.h - 0.04,
    hu = Math.min(1.18, h * 0.55),
    dir = r.is(0.5) ? 1 : -1;
  fluegel(g, angel(m, u - (dir * w) / 2 + dir * 0.02, 0.04, dir, 0, -0.06), dir, w - 0.04, hu, r, st.tor, st.hell);
  if (auf) {
    fluegel(g, angel(m, u - (dir * w) / 2, hu + 0.08, dir, -2.5 - r() * 0.4, 0.13), dir, w - 0.06, h - hu - 0.08 - (o.arch ? w * 0.28 : 0), r, st.tor, st.hell);
    dunkel(g, m, u, 0, w, o.h, 0.95);
    if (r.is(0.75)) kopf(g, at(m, u, -0.12), r, art);
    else for (let i = 0; i < 22; i++) heu(g, m.at(u + r.r(-0.4, 0.4) * w, hu + 0.04 + r() * 0.16, r.r(-0.2, 0.08)), [0, 1, 0.3], r);
  } else if (o.arch) {
    dunkel(g, m, u, 0, w, o.h, 0.14);
    fluegel(g, angel(m, u - (dir * w) / 2 + dir * 0.02, hu + 0.07, dir, 0, -0.07), dir, w - 0.04, h - hu - 0.07 - w * 0.3, r, st.tor, st.hell);
  } else {
    dunkel(g, m, u, 0, w, o.h, 0.2);
    fluegel(g, angel(m, u - (dir * w) / 2 + dir * 0.02, hu + 0.07, dir, 0, -0.06), dir, w - 0.04, h - hu - 0.07, r, st.tor, st.hell);
  }
}
// Scheunentor mit zwei Flügeln, auf: Winkel. Dahinter liegt Heu
export function scheunentor(g, m, o, st, r, auf = r.p([0, 1.9, 2.2, 2.4]), voll = true) {
  const { u, w } = o,
    h = o.arch ? o.h - w * 0.2 : o.h - 0.03;
  dunkel(g, m, u, 0, w, o.h, auf ? 2.1 : 0.2);
  for (const e of [-1, 1]) fluegel(g, angel(m, u + (e * w) / 2 - e * 0.02, 0.05, -e, auf ? -auf - r() * 0.3 : 0, auf ? 0.15 : -0.05), -e, w / 2 - 0.03, h - 0.06, r, st.tor, st.hell);
  if (!auf || !voll) return;
  // Heuberg im Dunkeln
  const F = at(m, u, -1.15);
  g.cyl(F, 0, 0, 0, w * 0.52, w * 0.3, h * 0.45, 9, HEU.map((v) => v * 0.8));
  for (let i = 0; i < 150; i++) {
    const a = r.r(-1.7, 1.7),
      t = r();
    heu(g, F.p(Math.sin(a) * w * lerp(0.54, 0.3, t), t * h * 0.5, Math.cos(a) * w * lerp(0.54, 0.3, t)), [Math.sin(a) * 0.6, 0.7, Math.cos(a) * 0.6], r);
  }
  streu(g, m, u, w, r);
}
// Halme auf der Schwelle
export function streu(g, m, u, w, r, n = 16) {
  for (let i = 0; i < n * 2; i++) heu(g, m.at(u + r.r(-0.6, 0.6) * w, 0.035, r.r(-0.1, 0.9)), [0, 1, 0], r, STROH);
}
// Luke zum Heuboden mit Kranbalken und Seil
export function heuluke(g, m, u, v, st, r, { w = 0.95, h = 1.05, kran = true } = {}) {
  const o = { u, v, w, h };
  g.hx(m, u - w / 2, u + w / 2, v, v + h, -0.1, 0.02, DARK);
  rahmen(g, m, o, st, r, { t: 0.12, o: 0.12, unten: true });
  const A = m.at(u, v, 0),
    B = m.at(u, v, 1),
    N = [B[0] - A[0], 0.6, B[2] - A[2]];
  g.sphere(m.at(u, v + h * 0.12, -0.02), w * 0.42, h * 0.3, w * 0.2, HEU.map((x) => x * 0.8), 0, 9, 6);
  for (let i = 0; i < 60; i++) heu(g, m.at(u + r.r(-0.44, 0.44) * w, v + 0.05 + r() ** 1.6 * h * 0.5, 0.08 + r() * 0.1), N, r);
  for (let i = 0; i < 14; i++) heu(g, m.at(u + r.r(-0.4, 0.4) * w, v - r() * 0.32, 0.19), N, r);
  for (const e of [-1, 1]) fluegel(g, angel(m, u + (e * w) / 2, v, -e, -2.6 - r() * 0.3, 0.13), -e, w / 2, h, r, st.tor, st.hell, 0);
  if (!kran) return;
  holz(g, () => {
    g.hx(m, u - 0.08, u + 0.08, v + h + 0.28, v + h + 0.44, -0.2, 0.95, vary(r, st.tc, 0.1));
    bar(g, m.at(u, v + h + 0.02, 0.1), m.at(u, v + h + 0.3, 0.6), 0.08, 0.08, vary(r, st.tc, 0.1));
  });
  const p = m.at(u, v + h + 0.2, 0.84);
  g.arc({ at: (a, b, c) => { const q = at(m, u, 0.84 + a, v + h + 0.17 + b); return q.p(c, 0, 0); } }, 0, 0, 0.03, 0.09, 0, TAU, 8, -0.03, 0.03, PAL.wood[1]);
  g.tube(p, [p[0], p[1] - h - 0.5, p[2]], 0.017, hex(0xbfa878), 4);
  g.arc({ at: (a, b, c) => { const q = at(m, u, 0.84, v - 0.38 + b); return q.p(a, 0, c); } }, 0, 0, 0.05, 0.08, -2.6, 1.2, 6, -0.015, 0.015, IRON);
}
// ---------- Zäune und Mauern ----------
// Linie a-b über dem Boden: at(u, hoch, quer)
export function bodenlinie(a, b, h) {
  const L = hyp(b[0] - a[0], b[1] - a[1]),
    tx = (b[0] - a[0]) / L,
    tz = (b[1] - a[1]) / L,
    n = Math.max(1, Math.ceil(L / 0.8)),
    ys = [...Array(n + 1)].map((_, i) => h(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)));
  return {
    L,
    at: (u, v, o) => {
      const t = clamp((u / L) * n, 0, n),
        i = Math.min(n - 1, t | 0);
      return [a[0] + tx * u - tz * o, lerp(ys[i], ys[i + 1], t - i) + v, a[1] + tz * u + tx * o];
    },
  };
}
// Zaun entlang fertiger Punkte [x, z]. art: riegel, kreuz, flecht, latten. tor: [Seite, Mitte, Breite, Winkel]
export function zaun(g, pts, ctx, r, { art = 'riegel', h = 1.15, tor = null, zu = true, c = PAL.wood[r.i(4)], dicht = 0.5 } = {}) {
  const ob = (g.out.obst ??= []),
    N = zu ? pts.length : pts.length - 1,
    step = { riegel: 1.9, kreuz: 2, flecht: 1.25, latten: 1.7 }[art],
    ph = () => h + 0.1 + r() * 0.1;
  holz(g, () => {
    for (let s = 0; s < N; s++) {
      const a = pts[s],
        b = pts[(s + 1) % pts.length],
        m = bodenlinie(a, b, ctx.h),
        teile = tor?.[0] === s ? [[0, tor[1] - tor[2] / 2], [tor[1] + tor[2] / 2, m.L]] : [[0, m.L]];
      for (const [u0, u1] of teile) {
        const l = u1 - u0;
        if (l < 0.15) continue;
        const n = Math.max(1, Math.round(l / step));
        for (let i = 0; i < n; i++) {
          const p = u0 + (l * i) / n,
            q = u0 + (l * (i + 1)) / n,
            A = m.at(p, 0, 0),
            B = m.at(q, 0, 0),
            ok = (e) => ctx.open(e[0], e[2]) && e[1] > -0.35;
          if (!ok(A)) continue;
          const post = (e, w = 0.13) => g.box(new Frame(e[0], e[1], e[2], r() * 0.6), 0, -0.35, 0, w, ph() + 0.35, w, vary(r, c, 0.18));
          post(A, art === 'flecht' ? 0.1 : 0.14);
          if (i === n - 1 && (!zu || teile.length > 1)) post(B, 0.16);
          if (!ok(B) || !ctx.open((A[0] + B[0]) / 2, (A[2] + B[2]) / 2)) continue;
          for (let k = 0; k < l / n; k += 0.5) {
            const e = m.at(p + k, 0, 0);
            ob.push([e[0], e[2], 0.33]);
          }
          const R = (v0, v1, w = 0.05, o = 0, t = 0.12) => bar(g, m.at(p - 0.06, v0, o), m.at(q + 0.06, v1, o), w, t, vary(r, c, 0.2));
          if (art === 'riegel') for (const v of [0.36, 0.7, 1.02]) R(v * h + r.r(-0.04, 0.04), v * h + r.r(-0.04, 0.04), 0.055, 0.08);
          else if (art === 'kreuz') {
            R(h * 0.97, h * 0.97 + r.r(-0.03, 0.03), 0.06, 0.08);
            R(0.16, h * 0.86, 0.045, 0.07, 0.1);
            R(h * 0.86, 0.16, 0.045, 0.02, 0.1);
          } else if (art === 'latten') {
            for (const v of [0.28, 0.72]) R(v * h, v * h, 0.05, 0.05, 0.09);
            const k = Math.max(2, Math.round((q - p) / 0.24));
            for (let j = 0; j < k; j++) {
              const u = p + ((j + 0.5) * (q - p)) / k,
                t = h * r.r(0.92, 1.04),
                f = vary(r, c, 0.2);
              g.hq(m, u - 0.055, u + 0.055, u - 0.05, u + 0.05, 0.08, t - 0.08, 0.085, 0.12, f);
              g.hq(m, u - 0.05, u + 0.05, u - 0.005, u + 0.005, t - 0.08, t + 0.03, 0.085, 0.12, f);
            }
          } else {
            // Flechtwerk: Ruten laufen abwechselnd vor und hinter den Stäben
            const k = Math.round((h * 0.88) / (g.out.lo ? 0.3 : 0.155)),
              j = g.out.lo ? 1 : 3;
            for (let y = 0; y < k; y++) {
              const f = vary(r, y % 3 ? c : PAL.wood[3], 0.22),
                v = 0.09 + (y * h * 0.86) / k;
              for (let e = 0; e < j; e++) {
                const w = (t) => ((y + i) % 2 ? 1 : -1) * 0.055 * Math.sin(t * Math.PI);
                bar(g, m.at(lerp(p, q, e / j), v, w(e / j)), m.at(lerp(p, q, (e + 1) / j), v + r.r(-0.012, 0.012), w((e + 1) / j)), 0.04, 0.075, f);
              }
            }
            const M2 = m.at((p + q) / 2, 0, 0);
            g.box(new Frame(M2[0], M2[1], M2[2]), 0, -0.2, 0, 0.055, h + 0.2 + r() * 0.12, 0.055, vary(r, c, 0.2));
          }
        }
      }
      if (tor?.[0] === s) {
        // Gatter, einen Spalt offen
        const [, u, w, auf = 0] = tor,
          p = m.at(u - w / 2 + 0.08, 0.08, 0),
          q = m.at(u, 0, 1),
          e = m.at(u, 0, 0),
          F = new Frame(p[0], p[1], p[2], Math.atan2(q[0] - e[0], q[2] - e[2]) + auf),
          B = boxMap(F),
          l = w - 0.16;
        for (const v of [0.12, 0.45, 0.78, h - 0.05]) g.hx(B, 0, l, v, v + 0.1, -0.03, 0.03, vary(r, c, 0.18));
        for (const x of [0.04, l / 2, l - 0.04]) g.hx(B, x - 0.045, x + 0.045, 0.05, h + 0.08, -0.045, 0.045, vary(r, c, 0.18));
        g.beam(B, 0.08, 0.16, l - 0.08, h - 0.02, 0.09, 0.03, 0.06, vary(r, c, 0.15));
        if (!auf) for (let k = -w / 2; k < w / 2; k += 0.5) ob.push([...((z) => [z[0], z[2]])(m.at(u + k + 0.2, 0, 0)), 0.3]);
      }
    }
  });
}
// Hofmauer von a nach b, folgt dem Boden, oben Ziegel
export function hofmauer(g, a, b, ctx, st, r, h = 2, t = 0.36) {
  const m = bodenlinie(a, b, ctx.h),
    L = m.L;
  if (L < 0.25) return;
  const ob = (g.out.obst ??= []);
  for (let u = 0; u <= L; u += 0.5) ob.push([...((p) => [p[0], p[2]])(m.at(u, 0, 0)), 0.4]);
  const W = { at: (u, v, o) => m.at(u, v, o + t / 2) };
  P.masonry(g, W, L, -0.7, h, st.sc, r, { t, both: true, len: 0.62, row: 0.34, seg: 2.5 });
  const n = Math.max(1, Math.round(L / 0.36));
  holz(g, () => {
    g.mk = M.tile;
    for (const e of [-1, 1])
      for (let i = 0; i < n; i++) {
        const p = (i * L) / n,
          q = ((i + 1) * L) / n,
          c = vary(r, st.rk === 'stroh' ? PAL.ziegel[0] : st.rc, 0.2),
          y = r() * 0.02,
          Q = (u, v, o) => m.at(u, v, o * e);
        g.hex8([Q(p + 0.01, h + 0.02, t / 2 + 0.13), Q(q - 0.01, h + 0.02, t / 2 + 0.13), Q(q - 0.01, h + 0.26, 0), Q(p + 0.01, h + 0.26, 0), Q(p + 0.01, h + 0.07 + y, t / 2 + 0.15), Q(q - 0.01, h + 0.07 + y, t / 2 + 0.15), Q(q - 0.01, h + 0.33, 0), Q(p + 0.01, h + 0.33, 0)], c);
      }
  });
}
// Tor im Hof: bogen (Stein mit Dächlein), balken (Holz mit Dach), pfeiler. F Mitte, +z nach draußen
export function hoftor(g, F, st, r, { w = 2.7, art = 'bogen', jahr = 1600 } = {}) {
  const ob = (g.out.obst ??= []),
    sp = (x) => ob.push([...((p) => [p[0], p[2]])(F.p(x, 0, 0)), 0.5]);
  const dach = (L, D, y, p = 0.85) => P.gableRoof(g, F, { L, D, y, p, ov: 0.22, ox: 0.16, kind: st.rk, col: st.rc, tc: st.tc, pc: st.sc, mat: 'stein', seed: r.i(1e6), winr: 0, gable: st.gb === 3 ? 3 : 0 });
  if (art === 'bogen') {
    const W = w + 1.7,
      hh = w / 2 + 1.75,
      H = hh + 0.62,
      t = 0.7,
      m = wallMap(F, -W / 2, t / 2, W / 2, t / 2),
      b = wallMap(F, W / 2, -t / 2, -W / 2, -t / 2),
      A = P.mkArch(w);
    P.stone(g, m, W, -0.8, H, [{ u: W / 2, v: -0.9, w, h: hh + 0.9, arch: true }], st.sc, r, { t, both: true, len: 0.6 });
    for (const k of [m, b]) {
      A.ring(g, k, W / 2, hh - A.rise, 0.34, -t / 2 - 0.01, 0.14, () => P.stoneC(r, st.lt, 0.5));
      for (const e of [-1, 1]) P.quoins(g, k, W / 2 + (e * w) / 2, e, -0.2, hh - A.rise, st.lt, r, { o0: -t / 2 - 0.01, o1: 0.13, over: 0, w: [0.3, 0.46] });
    }
    // Schlussstein mit Jahreszahl
    g.brick(m, W / 2 - 0.2, W / 2 + 0.2, hh - 0.06, hh + 0.42, 0, 0.2, st.lt);
    g.hx(m, W / 2 - 0.42, W / 2 + 0.42, hh + 0.36, hh + 0.6, 0, 0.13, st.lt);
    [...String(jahr)].forEach((z, i) => g.bild(m, W / 2 - 0.34 + i * 0.175, W / 2 - 0.19 + i * 0.175, hh + 0.39, hh + 0.57, 0.14, M.ziffer + +z, st.tc));
    dach(W + 0.1, t / 2, H);
    for (const e of [-1, 1]) {
      const l = w / 2 - 0.05;
      fluegel(g, F.sub((e * w) / 2 - e * 0.02, 0.06, -t / 2 - 0.06, -e * (Math.PI - 1.75 - r() * 0.3)), e, l, 2.05, r, st.tor, st.hell);
      sp(e * (w / 2 + 0.45));
      sp(e * (w / 2 + 0.1));
      for (let k = 0.3; k < l; k += 0.4) ob.push([...((p) => [p[0], p[2]])(F.p((e * w) / 2 + e * k * 0.2, 0, -0.4 - k)), 0.3]);
    }
    P.lantern(g, m, W / 2 - w / 2 - 0.42, 1.75, r);
    return H + 1;
  }
  if (art === 'balken') {
    const H = 2.75;
    holz(g, () => {
      for (const e of [-1, 1]) {
        g.box(F, e * (w / 2 + 0.17), -0.6, 0, 0.3, H + 0.6, 0.3, vary(r, st.tc, 0.1));
        bar(g, F.p(e * (w / 2 + 0.1), H - 0.75, 0), F.p(e * (w / 2 - 0.6), H - 0.02, 0), 0.13, 0.13, vary(r, st.tc, 0.1));
        for (const z of [-1, 1]) bar(g, F.p(e * (w / 2 + 0.17), H - 0.6, z * 0.12), F.p(e * (w / 2 + 0.17), H + 0.02, z * 0.62), 0.11, 0.11, vary(r, st.tc, 0.1));
        sp(e * (w / 2 + 0.2));
      }
      g.box(F, 0, H - 0.1, 0, w + 1.1, 0.26, 0.26, vary(r, st.tc, 0.1));
      for (const z of [-0.6, 0.6]) g.box(F, 0, H + 0.02, z, w + 1.1, 0.13, 0.13, vary(r, st.tc, 0.1));
    });
    dach(w + 1.1, 0.68, H + 0.1, 0.8);
    for (const e of [-1, 1]) fluegel(g, F.sub((e * w) / 2, 0.06, -0.2, -e * (Math.PI - 1.7 - r() * 0.4)), e, w / 2 - 0.05, 1.75, r, st.tor, st.hell);
    P.lantern(g, wallMap(F, -w / 2, 0.15, w / 2, 0.15), w * 0.5, 1.95, r);
    return H + 1.2;
  }
  for (const e of [-1, 1]) {
    const x = e * (w / 2 + 0.26);
    P.stack(g, F, x, -0.5, 0, 2.55, 0.52, 0.52, r, st.lt);
    steinig(g, () => {
      g.box(F, x, 2.05, 0, 0.7, 0.13, 0.7, P.stoneC(r, st.lt, 0.4));
      if (st.ms) g.sphere(F.p(x, 2.38, 0), 0.22, 0.22, 0.22, st.lt, 0, 9, 7);
      else g.cyl(F, x, 2.18, 0, 0.36, 0.02, 0.5, 4, st.lt);
    });
    sp(x);
    fluegel(g, F.sub((e * w) / 2, 0.06, -0.1, -e * (Math.PI - 1.6 - r() * 0.5)), e, w / 2 - 0.05, 1.35, r, st.tor, st.hell);
  }
  return 2.9;
}
// ---------- Kleinkram ----------
// Misthaufen: dampfend braun mit Stroh, auf zwei Seiten Bretter, Mistgabel und Karre
export function misthaufen(g, f, r, s = 1) {
  const e = sfr(f, s);
  (g.out.obst ??= []).push([f.x, f.z, 1.35 * s]);
  const q = (i, j) => {
    const a = (i / 12) * TAU,
      R = [1.35, 1.15, 0.8, 0.35, 0][j] * (1 + 0.1 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5));
    return e.p(Math.sin(a) * R, [-0.15, 0.38, 0.72, 0.95, 1][j], Math.cos(a) * R * 0.85);
  };
  for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) g.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), vary(r, MIST, 0.2), 0, e.p(0, 0.2, 0));
  for (let i = 0; i < 170; i++) {
    const a = r() * TAU,
      t = r(),
      R = lerp(1.38, 0.1, t);
    heu(g, e.p(Math.sin(a) * R, 0.07 + Math.sin(t * 1.5) * 0.98, Math.cos(a) * R * 0.86), [Math.sin(a) * 0.6, 0.8, Math.cos(a) * 0.6], r, r.is(0.6) ? HEU : r.is(0.6) ? hex(0x8a6838) : MIST, r.r(0.2, 0.4) * s);
  }
  holz(g, () => {
    for (const [x0, z0, x1, z1] of [[-1.5, -1.3, 1.5, -1.3], [-1.55, -1.3, -1.55, 0.9]]) {
      for (let k = 0; k < 3; k++) bar(g, e.p(x0, 0.12 + k * 0.23, z0), e.p(x1, 0.12 + k * 0.23, z1), 0.06, 0.2, vary(r, PAL.wood[3], 0.2));
      for (const t of [0, 0.5, 1]) g.box(e, lerp(x0, x1, t), -0.25, lerp(z0, z1, t), 0.12, 1.15, 0.12, vary(r, PAL.wood[1], 0.15));
    }
  });
  gabel(g, e.sub(0.25, 0.8, 0.2, 0.4), r);
}
// Runder Heuhaufen
export function heuhaufen(g, f, r) {
  const P = [[0.95, 0], [0.92, 0.35], [0.76, 0.75], [0.5, 1.1], [0.2, 1.36], [0, 1.42]],
    b = r.r(0.92, 1.1),
    q = (i, j) => {
      const a = (i / 11) * TAU,
        R = P[j][0] * b * (1 + 0.07 * Math.sin(a * 3 + b * 9));
      return f.p(Math.sin(a) * R, P[j][1] - (j ? 0 : 0.12), Math.cos(a) * R);
    };
  for (let j = 0; j < 5; j++) for (let i = 0; i < 11; i++) g.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), vary(r, HEU, 0.08).map((v) => v * 0.78), 0, f.p(0, 0.3, 0));
  for (let i = 0; i < 230; i++) {
    const a = r() * 11,
      j = Math.min(4, (r() ** 0.8 * 5) | 0),
      t = r(),
      A = q(a, j),
      B = q(a, j + 1),
      p = A.map((v, k) => lerp(v, B[k], t)),
      n = [p[0] - f.x, 0.5 + j * 0.2, p[2] - f.z];
    heu(g, p, n, r);
  }
  for (let i = 0; i < 26; i++) {
    const a = r() * TAU, R = r.r(0.95, 1.35);
    heu(g, f.p(Math.sin(a) * R, 0.035, Math.cos(a) * R), [0, 1, 0], r);
  }
}
export function gabel(g, f, r) {
  g.tube(f.p(0, -0.1, 0), f.p(0.28, 1.25, -0.1), 0.024, vary(r, PAL.wood[2], 0.1), 5);
  for (const x of [-0.1, 0, 0.1]) g.tube(f.p(x - 0.05, -0.32, 0.02), f.p(x * 0.8, -0.06, 0), 0.011, IRON, 3);
  g.tube(f.p(-0.09, -0.07, 0), f.p(0.09, -0.06, 0), 0.013, IRON, 3);
}
export function eimer(g, f, r, voll = r.i(3)) {
  g.cyl(f, 0, 0, 0, 0.13, 0.17, 0.27, 9, vary(r, PAL.wood[r.i(3)], 0.12), 0, false);
  g.cyl(f, 0, 0.0, 0, 0.12, 0.155, 0.23, 9, voll === 1 ? WASSER : voll === 2 ? WEISS : DARK);
  for (const [y, R] of [[0.05, 0.143], [0.2, 0.166]]) g.cyl(f, 0, y, 0, R, R + 0.004, 0.028, 9, IRON, 0, false);
  for (let i = 0; i < 4; i++) {
    const a = (t) => f.p(Math.cos((t / 4) * Math.PI) * 0.165, 0.26 + Math.sin((t / 4) * Math.PI) * 0.15, 0.02);
    g.tube(a(i), a(i + 1), 0.009, IRON, 3);
  }
}
// Viehtränke: ausgehöhlter Stamm oder Steintrog, daneben oft eine Pumpe
export function traenke(g, f, r, pumpe = r.is(0.6), art = r.i(2)) {
  (g.out.obst ??= []).push([...((p) => [p[0], p[2]])(f.p(-0.5, 0, 0)), 0.5], [...((p) => [p[0], p[2]])(f.p(0.5, 0, 0)), 0.5]);
  if (art) {
    const c = vary(r, PAL.wood[1], 0.1);
    g.tube(f.p(-0.95, 0.42, 0), f.p(0.95, 0.42, 0), 0.32, c, 9);
    for (const x of [-0.96, 0.96]) g.arc({ at: (u, v, o) => f.p(x + o, 0.42 + v, u) }, 0, 0, 0, 0.31, 0, TAU, 9, -0.01, 0.01, hex(0xc9a873));
    g.box(f, 0, 0.62, 0, 1.6, 0.14, 0.36, c.map((v) => v * 0.6));
    g.box(f, 0, 0.7, 0, 1.5, 0.075, 0.28, WASSER);
    holz(g, () => {
      for (const x of [-0.6, 0.6]) for (const z of [-1, 1]) bar(g, f.p(x, -0.1, z * 0.34), f.p(x, 0.42, z * 0.14), 0.12, 0.12, vary(r, PAL.wood[3], 0.12));
    });
  } else {
    const c = PAL.stone[r.i(5)];
    steinig(g, () => {
      for (const x of [-0.88, 0.88]) g.box(f, x, -0.1, 0, 0.17, 0.62, 0.62, P.stoneC(r, c, 0.5));
      for (const z of [-0.25, 0.25]) for (const x of [-0.4, 0.4]) g.box(f, x, -0.1, z, 0.79, 0.6 + r() * 0.02, 0.15, P.stoneC(r, c, 0.5));
      g.box(f, 0, -0.1, 0, 1.6, 0.3, 0.4, c.map((v) => v * 0.5));
    });
    g.box(f, 0, 0.38, 0, 1.6, 0.05, 0.36, WASSER);
  }
  if (pumpe) {
    holz(g, () => {
      g.box(f, 1.25, -0.2, 0, 0.22, 1.75, 0.22, vary(r, PAL.timber[1], 0.1));
      g.box(f, 1.25, 1.5, 0, 0.3, 0.09, 0.3, PAL.timber[2]);
      bar(g, f.p(1.25, 1.35, 0.1), f.p(1.62, 1.72, 0.14), 0.05, 0.07, PAL.wood[2]);
      bar(g, f.p(1.62, 1.72, 0.14), f.p(1.86, 0.95, 0.14), 0.05, 0.05, PAL.wood[2]);
    });
    g.tube(f.p(1.2, 0.95, 0), f.p(0.72, 0.86, 0), 0.055, IRON, 6);
  }
}
// Heuraufe auf Kreuzbeinen
export function raufe(g, f, r) {
  (g.out.obst ??= []).push([f.x, f.z, 0.85]);
  holz(g, () => {
    for (const x of [-0.8, 0.8]) for (const e of [-1, 1]) bar(g, f.p(x, -0.1, -e * 0.38), f.p(x, 1.15, e * 0.42), 0.09, 0.09, vary(r, PAL.wood[1], 0.14));
    for (const e of [-1, 1]) {
      bar(g, f.p(-0.95, 1.12, e * 0.41), f.p(0.95, 1.12, e * 0.41), 0.08, 0.08, vary(r, PAL.wood[1], 0.14));
      for (let i = 0; i < 8; i++) bar(g, f.p(-0.7 + i * 0.2, 0.52, e * 0.03), f.p(-0.7 + i * 0.2, 1.12, e * 0.4), 0.04, 0.04, vary(r, PAL.wood[2], 0.14));
    }
  });
  g.sphere(f.p(0, 1.0, 0), 0.78, 0.36, 0.33, HEU.map((v) => v * 0.8), 0, 10, 6);
  for (let i = 0; i < 150; i++) {
    const a = r() * TAU,
      y = r.r(-0.5, 1),
      q = Math.sqrt(1 - y * y);
    heu(g, f.p(Math.sin(a) * q * 0.8, 1.0 + y * 0.38, Math.cos(a) * q * 0.35), [Math.sin(a) * f.c * q, y * 0.5 + 0.5, Math.cos(a) * q], r);
  }
}
export function schubkarre(g, f, r, voll = r.i(3)) {
  (g.out.obst ??= []).push([f.x, f.z, 0.7]);
  const c = PAL.wood[r.i(3)];
  holz(g, () => {
    for (const e of [-1, 1]) {
      bar(g, f.p(e * 0.33, 0.56, -0.95), f.p(e * 0.14, 0.32, 0.75), 0.06, 0.07, vary(r, c, 0.12));
      g.box(f, e * 0.27, -0.02, -0.4, 0.06, 0.45, 0.06, vary(r, c, 0.12));
      g.hex8([[-0.02, 0.42, -0.45], [0.02, 0.42, -0.45], [0.02, 0.36, 0.38], [-0.02, 0.36, 0.38], [-0.02, 0.74, -0.55], [0.02, 0.74, -0.55], [0.02, 0.66, 0.5], [-0.02, 0.66, 0.5]].map((p) => f.p(p[0] + e * (p[1] > 0.6 ? 0.38 : 0.28), p[1], p[2])), vary(r, c, 0.14));
    }
    g.box(f, 0, 0.36, -0.03, 0.54, 0.05, 0.85, vary(r, c, 0.14));
    g.hex8([[-0.27, 0.36, 0.38], [0.27, 0.36, 0.38], [0.38, 0.72, 0.52], [-0.38, 0.72, 0.52], [-0.27, 0.36, 0.42], [0.27, 0.36, 0.42], [0.38, 0.72, 0.56], [-0.38, 0.72, 0.56]].map((p) => f.p(...p)), vary(r, c, 0.14));
  });
  mini.wheel(g, f.sub(0, 0, 0.78, Math.PI / 2), r, 0.25);
  if (voll) {
    const c = voll > 1 ? HEU : hex(0x7a5a34);
    g.sphere(f.p(0, 0.66, 0), 0.33, 0.24, 0.42, c.map((v) => v * 0.75), 0, 9, 6);
    for (let i = 0; i < 60; i++) {
      const a = r() * TAU, y = r();
      heu(g, f.p(Math.sin(a) * 0.34 * Math.sqrt(1 - y * y), 0.68 + y * 0.25, Math.cos(a) * 0.43 * Math.sqrt(1 - y * y)), [Math.sin(a) * 0.4, 1, Math.cos(a) * 0.4], r, c);
    }
  }
}
// Leiter von unten a nach oben b
export function sprossen(g, a, b, r, w = 0.42) {
  const l = hyp(b[0] - a[0], b[2] - a[2]) || 1,
    x = [(-(b[2] - a[2]) / l) * w * 0.5, ((b[0] - a[0]) / l) * w * 0.5],
    n = Math.round(hyp(l, b[1] - a[1]) / 0.3),
    c = vary(r, PAL.wood[2], 0.12);
  holz(g, () => {
    for (const e of [-1, 1]) bar(g, [a[0] + e * x[0], a[1], a[2] + e * x[1]], [b[0] + e * x[0] * 0.8, b[1], b[2] + e * x[1] * 0.8], 0.055, 0.07, vary(r, c, 0.1));
    for (let i = 1; i < n; i++) {
      const t = i / n,
        k = lerp(1, 0.8, t) * 1.1,
        p = [0, 1, 2].map((j) => lerp(a[j], b[j], t));
      bar(g, [p[0] - x[0] * k, p[1], p[2] - x[1] * k], [p[0] + x[0] * k, p[1], p[2] + x[1] * k], 0.04, 0.04, vary(r, c, 0.14));
    }
  });
}
// Weidenkorb mit Früchten in einer Farbe
export function obstkorb(g, f, r, c = null, s = 1) {
  const e = sfr(f, s);
  g.cyl(e, 0, 0, 0, 0.19, 0.26, 0.26, 10, vary(r, hex(0xb98d50), 0.12));
  g.cyl(e, 0, 0.23, 0, 0.275, 0.275, 0.05, 10, vary(r, hex(0x94703c), 0.1), 0, false);
  for (let i = 0; i < 4; i++) {
    const a = (t) => e.p(Math.cos((t / 4) * Math.PI) * 0.25, 0.25 + Math.sin((t / 4) * Math.PI) * 0.26, 0);
    g.tube(a(i), a(i + 1), 0.016 * s, hex(0x94703c), 4);
  }
  if (c) for (let j = 0; j < 12; j++) g.sphere(e.p(Math.sin(j * 2.4) * 0.2 * Math.sqrt(j / 12), 0.29 + (j < 4 ? 0.045 : 0), Math.cos(j * 2.4) * 0.2 * Math.sqrt(j / 12)), 0.068 * s, 0.064 * s, 0.068 * s, vary(r, c, 0.2), 0, 6, 4);
}
// Sitzende Taube
export function taube(g, p, a, r) {
  const f = new Frame(p[0], p[1], p[2], a),
    c = vary(r, r.p([WEISS, WEISS, hex(0xaeb4bd), hex(0x8d95a3)]), 0.07);
  g.sphere(f.p(0, 0.1, 0), 0.07, 0.075, 0.12, c, 0, 7, 5);
  g.sphere(f.p(0, 0.2, 0.09), 0.045, 0.05, 0.05, c.map((v) => v * 0.92), 0, 6, 4);
  g.quad(f.p(-0.03, 0.1, -0.08), f.p(0.03, 0.1, -0.08), f.p(0.045, 0.07, -0.24), f.p(-0.045, 0.07, -0.24), c.map((v) => v * 0.75), 0, null, null, [0, 1, 0]);
  for (const e of [-1, 1]) g.sphere(f.p(e * 0.06, 0.11, -0.02), 0.02, 0.05, 0.1, c.map((v) => v * 0.85), 0, 5, 4);
  g.tube(f.p(0, 0.19, 0.13), f.p(0, 0.18, 0.17), 0.011, hex(0xd9a050), 3);
}
// Storchennest auf einem First oder Schornstein
export function storchennest(g, p, r) {
  const f = new Frame(p[0], p[1], p[2], r() * TAU);
  g.cyl(f, 0, -0.1, 0, 0.4, 0.62, 0.35, 11, hex(0x5a4630));
  for (let i = 0; i < 30; i++) {
    const a = r() * TAU,
      R = r.r(0.42, 0.62),
      y = r() * 0.32 - 0.05;
    g.tube(f.p(Math.sin(a) * R, y, Math.cos(a) * R), f.p(Math.sin(a + 0.9) * (R + 0.08), y + r.r(-0.05, 0.1), Math.cos(a + 0.9) * (R + 0.08)), 0.016, vary(r, hex(0x7a6242), 0.25), 3);
  }
  const s = (e) => {
    for (const x of [-0.05, 0.05]) g.tube(e.p(x, 0.18, 0), e.p(x, 0.66, 0), 0.014, hex(0xc8452e), 4);
    g.sphere(e.p(0, 0.78, -0.02), 0.13, 0.13, 0.24, WEISS, 0, 8, 6);
    g.sphere(e.p(0, 0.78, -0.24), 0.09, 0.08, 0.16, hex(0x26221f), 0, 6, 4);
    g.tube(e.p(0, 0.84, 0.16), e.p(0, 1.16, 0.24), 0.045, WEISS, 6);
    g.sphere(e.p(0, 1.2, 0.26), 0.058, 0.055, 0.07, WEISS, 0, 6, 5);
    g.tube(e.p(0, 1.19, 0.3), e.p(0, 1.12, 0.58), 0.016, hex(0xc8452e), 4);
  };
  s(f.sub(0.12, 0, 0));
  if (r.is(0.4)) s(sfr(f.sub(-0.2, 0.05, 0.1, 2.2), 0.6));
}
// Milchbank, Hackklotz, Werkzeug an der Wand
export function hackklotz(g, f, r) {
  (g.out.obst ??= []).push([f.x, f.z, 0.45]);
  g.cyl(f, 0, -0.05, 0, 0.3, 0.27, 0.55, 9, vary(r, PAL.wood[1], 0.1));
  g.cyl(f, 0, 0.5, 0, 0.255, 0.255, 0.012, 9, hex(0xcfae7a));
  g.tube(f.p(0.05, 0.6, 0), f.p(0.5, 0.98, 0.1), 0.022, PAL.wood[2], 5);
  g.hex8([[-0.06, 0.5, -0.02], [0.02, 0.5, -0.02], [0.12, 0.72, -0.02], [-0.02, 0.72, -0.02], [-0.06, 0.5, 0.02], [0.02, 0.5, 0.02], [0.12, 0.72, 0.02], [-0.02, 0.72, 0.02]].map((p) => f.p(...p)), hex(0x868c92));
  for (let i = 0; i < 6; i++) g.tube(f.p(r.r(-0.6, 0.6), 0.05, 0.3 + r() * 0.35), f.p(r.r(-0.6, 0.6), 0.07, 0.3 + r() * 0.35), 0.05, vary(r, hex(0xcfae7a), 0.15), 5);
}
export function wandwerkzeug(g, m, u, v, r) {
  holz(g, () => g.hx(m, u - 0.65, u + 0.65, v, v + 0.09, 0.02, 0.1, PAL.timber[1]));
  for (const x of [-0.45, -0.1, 0.25, 0.52].slice(0, 2 + r.i(3))) {
    const k = r.i(3),
      a = m.at(u + x, v + 0.12, 0.15),
      b = m.at(u + x + r.r(-0.06, 0.06), v - 1.15, 0.16);
    g.tube(a, b, 0.02, vary(r, PAL.wood[2], 0.12), 4);
    if (k === 0) for (const e of [-0.07, 0, 0.07]) g.tube(m.at(u + x + e, v + 0.4, 0.16), m.at(u + x + e * 0.7, v + 0.12, 0.15), 0.01, IRON, 3);
    else if (k === 1) {
      g.beam(m, u + x - 0.18, v + 0.15, u + x + 0.18, v + 0.15, 0.05, 0.13, 0.18, PAL.wood[1]);
      for (let e = -3; e < 4; e++) g.tube(m.at(u + x + e * 0.05, v + 0.15, 0.16), m.at(u + x + e * 0.05, v + 0.15, 0.26), 0.008, IRON, 3);
    } else g.arc(m, u + x + 0.2, v + 0.02, 0.2, 0.25, 1.2, 3.1, 5, 0.14, 0.16, hex(0x9aa0a6));
  }
}
// Seil, an dem etwas pendelt: baut f() und lässt alles daran schwingen
export function pendelt(g, p, len, f, s = 0.8) {
  const i = g.P.length / 3;
  f();
  swing(g, i, p, len, s);
}
// Rundbank um einen Stamm
export function rundbank(g, f, r, R = 0.95) {
  const c = PAL.wood[r.i(3)],
    n = 6,
    e = (i, q, y) => f.p(Math.sin((i / n) * TAU) * q, y, Math.cos((i / n) * TAU) * q);
  holz(g, () => {
    for (let i = 0; i < n; i++) {
      for (const [a, b] of [[R - 0.22, R - 0.02], [R + 0.01, R + 0.2]]) g.hex8([e(i, a, 0.42), e(i + 1, a, 0.42), e(i + 1, b, 0.42), e(i, b, 0.42), e(i, a, 0.48), e(i + 1, a, 0.48), e(i + 1, b, 0.48), e(i, b, 0.48)], vary(r, c, 0.13));
      const p = e(i, R, 0);
      g.box(new Frame(p[0], p[1], p[2], f.r + (i / n) * TAU), 0, -0.2, 0, 0.09, 0.63, 0.34, vary(r, c, 0.13));
      const s = f.r + ((i + 0.5) / n) * TAU,
        q = [f.x + Math.sin(s) * R * 0.9, f.z + Math.cos(s) * R * 0.9];
      if (i % 2) (g.out.seats ??= []).push({ x: q[0], y: f.y + 0.48, z: q[1], a: s, t: false });
    }
  });
  (g.out.obst ??= []).push([f.x, f.z, R + 0.15]);
}
export { LEAF, IRON, PAL, DARK };
