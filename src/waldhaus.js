// Häuser im Grünen: Einsiedelei am Felsen, Baumhaus, Hexenhaus
import { G, rectSides, roundMap } from './geo.js';
import { toPath, herbBed, creeper } from './build2.js';
import { kante, stamm, krone } from './nature.js';
import { mini } from './props.js';
import * as B from './kapelle-teile.js';
const { P, PAL, IRON, GOLD, M, K, Frame, rng, lerp, clamp, hyp, TAU, vary, mixc, hex, wallMap, boxMap } = B;
const FELS = [hex(0x8f8b78), hex(0x9a9078), hex(0x7f8580)],
  GRAS = [hex(0x5c7a32), hex(0x6b8a3a), hex(0x7c8f45)];
// Brett mit einem Bund Kräuter neben dem anderen
function kraeuter(g, m, u0, u1, v, o, r, n = Math.max(2, Math.round((u1 - u0) / 0.27))) {
  g.tube(m.at(u0, v, o), m.at(u1, v, o), 0.022, PAL.wood[1], 4);
  for (let i = 0; i < n; i++) if (!r.is(0.12)) B.bund(g, m.at(lerp(u0, u1, (i + 0.5) / n) + r.r(-0.04, 0.04), v, o), r, r.r(0.3, 0.45));
}
function kuerbis(g, f, x, z, s, r) {
  const c = vary(r, r.p([hex(0xd9782a), hex(0xe08f30), hex(0xc9632a)]), 0.08);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    g.sphere(f.p(x + Math.sin(a) * 0.1 * s, 0.14 * s, z + Math.cos(a) * 0.1 * s), 0.1 * s, 0.14 * s, 0.1 * s, i % 2 ? c : c.map((v) => v * 0.9), 0, 6, 5);
  }
  g.tube(f.p(x, 0.24 * s, z), f.p(x + 0.05 * s, 0.36 * s, z), 0.025 * s, hex(0x5f6a34), 4);
}
// Kessel über dem Feuer, der Sud leuchtet
function kessel(g, f, r, sud = hex(0x5fe06a)) {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    kante(g, f.sub(Math.sin(a) * 0.46, 0, Math.cos(a) * 0.46, a), r, [0, 0.05, 0], [0.18, 0.15, 0.13], 7, vary(r, FELS[r.i(3)], 0.12), 0.2, 1);
  }
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4;
    g.tube(f.p(Math.sin(a) * 0.62, -0.1, Math.cos(a) * 0.62), f.p(-Math.sin(a) * 0.05, 1.75, -Math.cos(a) * 0.05), 0.04, vary(r, PAL.wood[1], 0.15), 5);
    g.tube(f.p(Math.sin(a + 1) * 0.3, 0.06, Math.cos(a + 1) * 0.3), f.p(-Math.sin(a + 1) * 0.2, 0.12, -Math.cos(a + 1) * 0.2), 0.05, vary(r, hex(0x4a3426), 0.2), 5);
  }
  g.tube(f.p(0, 1.68, 0), f.p(0, 0.98, 0), 0.014, IRON, 3);
  for (const [y, a, b, h] of [[0.42, 0.14, 0.28, 0.1], [0.52, 0.28, 0.33, 0.13], [0.65, 0.33, 0.27, 0.16], [0.81, 0.3, 0.31, 0.05]]) g.cyl(f, 0, y, 0, a, b, h, 11, IRON, 0, y < 0.5);
  g.arc({ at: (u, v, o) => f.p(u, v, o) }, 0, 0.84, 0.27, 0.295, 0, Math.PI, 8, -0.012, 0.012, IRON);
  const n1 = g.n;
  g.cyl(f, 0, 0.8, 0, 0.27, 0.27, 0.03, 11, sud, K.fire);
  B.ruhig(g, n1);
  for (let i = 0; i < 5; i++) g.sphere(f.p(r.r(-0.17, 0.17), 0.84, r.r(-0.17, 0.17)), 0.045, 0.045, 0.045, mixc(sud, [1, 1, 1], 0.3), K.fire, 5, 4);
  for (let i = 0; i < 12; i++) {
    const v = r();
    g.leaf(f.p(r.r(-0.18, 0.18), 0.12 + v * 0.26, r.r(-0.18, 0.18)), 0.2, [0, 1, 0], B.FLAMME[i % 2], K.fire);
  }
  const p = f.p(0, 0, 0);
  g.out.lamps.push([p[0], p[2], 3, p[1] + 0.4]);
  g.out.smoke.push(f.p(0, 1, 0));
}
function besen(g, m, u, r) {
  g.tube(m.at(u, 0.42, 0.28), m.at(u + 0.12, 1.55, 0.1), 0.02, PAL.wood[2], 5);
  g.tube(m.at(u + 0.01, 0.42, 0.275), m.at(u + 0.02, 0.5, 0.265), 0.05, B.SEIL, 6);
  for (let i = 0; i < 12; i++) g.tube(m.at(u, 0.45, 0.28), m.at(u + r.r(-0.12, 0.1), 0.01, 0.3 + r.r(-0.09, 0.09)), 0.012, vary(r, hex(0xa8864a), 0.2), 3);
}
// ---------- Einsiedelei ----------
export function einsiedelei(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 31, ...a),
    near = toPath(it, ctx),
    { F, a, b } = B.richte(it, ctx, near ? near.s : 0),
    q = R(1),
    sd = R(2).is(0.5) ? 1 : -1, // Seite, auf der der Fels liegt
    bo = it.bo || R(3).p(a < 4.2 ? ['hoehle', 'gras', 'lehne'] : ['gras', 'lehne', 'hoehle', 'gras', 'lehne']),
    mat = it.mat || R(4).p(['feld', 'holz', 'feld', 'fach']),
    st = B.aussehen(it, R, ['stroh', 'schindel', 'stroh']),
    lo = ctx.ymin - ctx.y0 - 0.5,
    h = 1 + ((it.h || 2) - 2) * 0.13,
    fc = R(5).p(FELS),
    X = (x) => x * sd, // gespiegelt denken: Fels rechts
    // Felsgruppe aus gestuften Blöcken, der höchste in der Mitte
    fels = (x, z, w, hh, d, n = 5, key = 0) => {
      const r = R(6, key);
      for (let i = 0; i < n; i++) {
        const e = i ? r.r(0.45, 0.72) : 0,
          t = i * 2.4 + r() * 1.2,
          k = i ? r.r(0.42, 0.62) : n > 1 ? 0.68 : 1,
          hi = (hh - lo) * (i ? r.r(0.42, 0.88) : 1);
        kante(g, F.sub(X(x + Math.sin(t) * w * e), lo, z + Math.cos(t) * d * e, r() * TAU * (n > 1 && Math.abs(w - d) < 0.7 ? 1 : 0.05)), r, [0, hi * 0.5, 0], [w * k, hi * 0.62, d * k], 13, vary(r, fc, 0.09), 0.85, 2);
      }
    },
    // Gras, Blumen und Farn dort, wo der Fels oben flach genug ist
    oben = (n0, x, z, w, d, n, r) => {
      const hit = B.treffer(g, n0, g.n);
      for (let i = 0; i < n; i++) {
        const p = F.p(X(x + r.r(-w, w)), 0, z + r.r(-d, d)),
          q = hit([p[0], F.y + 30, p[2]], [0, -1, 0]);
        if (!q || q[1] < F.y + 0.5) continue;
        const c = r.p(GRAS);
        for (let j = 0; j < 7; j++) g.leaf([q[0] + r.r(-0.2, 0.2), q[1] + 0.03, q[2] + r.r(-0.2, 0.2)], r.r(0.16, 0.3), [0, 1, 0], vary(r, c, 0.25));
        B.halme(g, q, r, 3, r.r(0.2, 0.34), c);
        if (r.is(0.35)) g.leaf([q[0], q[1] + 0.2, q[2]], 0.13, [0, 1, 0], r.p(P.FLOWERS), K.cloth);
      }
      return hit;
    };
  g.fm = { rs: R(7).i(3), rp: 0, sd: it.seed };
  let front, tu, tw, kf;
  const fh = (2.7 + Math.min(a, b) * 0.2) * h;
  if (bo === 'hoehle') {
    // Der Fels ist das Haus: vorn eine gemauerte Stirn mit runder Tür
    const w = clamp(a * 0.44, 2, 3.4),
      H = 2.05 * h,
      z1 = b / 2 - Math.min(1.35, b * 0.3);
    const n0 = g.n;
    fels(0, z1 - b * 0.36, a * 0.44, fh * 1.1, b * 0.36, 6, 1);
    for (const [k, y, e] of [[-1, 0.86, 2], [1, 1.05, 3]]) fels(k * (w / 2 + 0.55), z1 - 0.42, 0.75 + a * 0.06, H * 1.2 * y, 0.85, 2, e);
    fels(R(8).r(-0.4, 0.4), z1 - 0.62, w * 0.66, H * 1.55, 0.66, 1, 4);
    const hit = oben(n0, 0, z1 - b * 0.3, a * 0.45, b * 0.36, 46, R(13));
    const m = wallMap(F, X(-w / 2) * sd, z1, X(w / 2) * sd, z1, 0);
    P.stone(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.08) }, w, lo, 0.2, [], st.sc, R(9), { t: 0.5 });
    if (mat === 'holz') P.boards(g, m, w, 0, H, [], st.wc, R(10));
    else P.mauer(g, m, w, 0, H, [], st.sc, R(10), { st: 2 });
    // Steinbogen über allem
    for (let i = 0; i < 11; i++) g.arc({ at: (u, v, o) => m.at(u, v, o) }, w / 2, H * 0.42, w * 0.5 - 0.02, w * 0.5 + 0.26, Math.PI * (1 - (i + 1) / 11), Math.PI * (1 - i / 11), 1, -0.3, 0.26, P.stoneC(q, st.lt, 0.7));
    tw = 0.95;
    tu = w * 0.36;
    front = m;
    P.win(g, m, w * 0.76, H * 0.42, 0.52, 0.52, R(11), { kind: 'round', frame: st.lt, mull: 1 });
    // kleines Vordach auf krummen Stützen
    const e = F.sub(X((tu - w / 2) * sd), 0, z1 + 0.5, Math.PI / 2);
    P.gableRoof(g, e, { L: 1.15, D: 0.78, y: 2.12 * h, p: 0.95, ov: 0.2, ox: 0.16, kind: st.rk, col: st.rc, gable: 3, mat: 'holz', pc: st.wc, tc: st.tc, seed: it.seed + 1, winr: 0 });
    for (const k of [-1, 1]) {
      g.tube(e.p(-0.42, -0.4, k * 0.72), e.p(-0.4, 1.1, k * 0.66), 0.07, st.tc, 6);
      g.tube(e.p(-0.4, 1.1, k * 0.66), e.p(-0.42, 2.2 * h, k * 0.74), 0.06, st.tc, 6);
      g.tube(e.p(-0.4, 1.5, k * 0.68), e.p(-0.4, 2.12 * h, k * 0.25), 0.04, st.tc, 4);
    }
    B.haenger(g, e.p(-0.4, 2.2 * h, 0), 0.1, q, 3);
    kraeuter(g, m, w * 0.6, w - 0.12, H * 0.42 + 0.95, 0.22, R(12));
    const ko = F.p(X(a * 0.1), 0, z1 - b * 0.36),
      kq = hit([ko[0], F.y + 30, ko[2]], [0, -1, 0]);
    kf = [X(a * 0.1), kq ? kq[1] - F.y - 0.25 : fh * 0.8, z1 - b * 0.36];
    P.chimney(g, F, kf[0], kf[1], kf[2], 0.95, R(15), st.sc);
    // Ranken hängen über die Stirn
    for (let i = 0; i < 7; i++) {
      const r = R(16, i),
        u = r.r(0.2, w - 0.2),
        l = r.r(0.3, 0.85);
      if (Math.abs(u - tu) < 0.75) continue;
      for (let v = 0; v < l; v += 0.08) g.leaf(m.at(u + r.r(-0.05, 0.05), H + 0.35 - v, 0.3), 0.15, [F.p(0, 0, 1)[0] - F.x, 0.4, F.p(0, 0, 1)[2] - F.z], vary(r, hex(0x4f7a30), 0.25));
    }
  } else {
    // Haus neben oder unter dem Fels
    const w = clamp(a * (bo === 'lehne' ? 0.56 : 0.58), 2.2, 6.5),
      d = clamp(b * 0.62, 2.1, 4.2),
      hx = -a / 2 + w / 2 + 0.25,
      hz = b / 2 - d / 2 - Math.min(0.75, b * 0.12),
      H = (bo === 'lehne' ? 1.95 : 2.1) * h,
      f = F.sub(X(hx), 0, hz),
      S = rectSides(f, w / 2, d / 2, 0),
      rx = hx + w / 2; // hier beginnt der Fels
    const n0 = g.n,
      fx = (rx + a / 2) / 2;
    fels(fx + 0.05, -b * 0.08, (a / 2 - rx) / 2 + 0.55, fh * 1.25, b * 0.4, 7, 1);
    fels(rx + 0.35, hz - d / 2 - 0.1, a * 0.18, fh, Math.max(0.6, (hz - d / 2 + b / 2) * 0.85), 2, 2);
    if (b > 4.6) fels(hx - w * 0.12, -b / 2 + 0.62, w * 0.42, fh * (bo === 'lehne' ? 1.1 : 0.62), 0.8, 3, 3);
    fels(a / 2 - 0.55, b * 0.3, 0.62, 0.95, 0.6, 2, 4);
    const hit = oben(n0, fx - 0.4, -b * 0.12, (a / 2 - rx) / 2 + 1.2, b * 0.38, 42, R(13));
    if (a > 5.5 && R(17).is(0.75)) {
      // Birke oder Kiefer wächst oben aus dem Fels
      const eo = F.p(X(fx + 0.1), 0, -b * 0.1),
        eq = hit([eo[0], F.y + 30, eo[2]], [0, -1, 0]),
        e = new Frame(eo[0], (eq ? eq[1] : F.y + fh) - 0.05, eo[2], F.r),
        r = R(18),
        t = stamm(g, e, r, 1.2, 0.1, r.is(0.5) ? hex(0xd8d2c0) : hex(0x7a5238), { k: 2, sp: 0.5, ri: 0.4, lx: X(0.3) });
      krone(g, r, e.p(t[0], 1.75, t[2]), [0.85, 0.72, 0.8], { b: 4, amp: 0.4, n: 300, s: 0.34, p: r.is(0.5) ? B.LAUB.linde : B.LAUB.eibe });
    }
    B.sockel(g, S, st.sc, R(9), lo, 0.24);
    tw = 0.95;
    tu = sd > 0 ? w * 0.34 : w * 0.66;
    front = S[0];
    const fu = w > 2.7 ? (sd > 0 ? w * 0.74 : w * 0.26) : null,
      stein = mat === 'feld';
    const back = bo === 'lehne' ? H + (d + 0.3) * 0.62 : H;
    S.forEach((m, s) => {
      const n = Math.max(1, Math.round(m.L / 1.6)),
        bw = m.L / n;
      B.wand(g, m, 0, H, [], st, mat, R(10, s));
      if (mat === 'fach') P.timber(g, m, m.L, H, [...Array(n)].map(() => ({ w: bw, blank: true, sill: 0.85 })), st.tc, R(12, s), R(12).i(4), s === 0 ? { u: tu, w: tw + 0.2, h: 1.85 } : null);
      if (bo === 'lehne' && s) {
        // Seiten unter dem Pultdach, hinten hoch
        const hh = (t) => lerp(H, back - 0.1, t),
          at = (u, v, o) => m.at(u, v, o);
        if (s === 2) P.boards(g, m, m.L, H, back - 0.12, [], st.wc, R(19, s));
        else P.boards(g, { L: m.L, at }, m.L, H - 0.04, H, [], st.wc, R(19, s), { lim: (u) => hh(s === 1 ? u / m.L : 1 - u / m.L) });
      }
      if (mat === 'holz') for (const u of [0, m.L]) {
        g.mk = M.wood;
        g.hx(m, u - 0.09, u + 0.09, 0.1, H, -0.09, 0.12, st.tc);
        g.mk = M.box;
      }
    });
    const wo = { frame: stein ? st.lt : st.tc, sh: stein ? 0.075 : 0, kind: stein ? 'arch' : 'rect', paint: st.pt, box: true };
    if (fu) P.win(g, front, fu, 0.85, clamp(w * 0.17, 0.6, 0.95), 0.72, R(20), wo);
    const aus = S[sd > 0 ? 3 : 1];
    if (d > 2.4 && !ctx.hit(...aus.at(d / 2, 1, 0.6))) P.win(g, aus, d * 0.5, 0.85, 0.62, 0.66, R(21), { ...wo, box: false });
    if (bo === 'gras') {
      // Grasdach: dick, grün, mit Blumen
      const gc = R(22).p(GRAS),
        ry = R(23).r(0.72, 0.98),
        gruen = !it.roof || it.roof === 'stroh',
        RF = P.gableRoof(g, f, { L: w, D: d / 2, y: H, p: ry, ov: 0.34, ox: 0.26, kind: gruen ? 'stroh' : it.roof, col: gruen && !it.rc ? gc : st.rc, gable: stein ? 3 : 0, mat: stein ? 'holz' : mat === 'fach' ? 'fach' : 'holz', pc: stein ? st.wc : mat === 'fach' ? st.pc : st.wc, tc: st.tc, hip: 0, sag: 0.1, seed: it.seed, winr: 0 });
      if (gruen) {
        const r = R(24),
          n = Math.round(w * d * 60);
        for (let i = 0; i < n; i++) {
          const x = r.r(-w / 2 - 0.2, w / 2 + 0.2),
            z = r.r(-1, 1) * (d / 2 + 0.28),
            y = H + (d / 2 - Math.abs(z)) * ry + 0.2;
          g.leaf(f.p(x, y, z), r.r(0.15, 0.27), [0, 1, 0], vary(r, gc, 0.28));
          if (r.is(0.05)) g.leaf(f.p(x, y + 0.14, z), 0.14, [0, 1, 0.2], r.p(P.FLOWERS), K.cloth);
        }
      }
      P.chimney(g, f, X(w * 0.24), H + d * 0.2, -d * 0.18, RF.ridge - H - d * 0.2 + 0.75, R(15), st.sc);
      for (const k of [-1, 1]) if (k !== sd) B.kreuz(g, f, k * (w / 2 + 0.2), RF.ridge - 0.02, 0, 0.8, st.tc, 0.08);
    } else {
      const L = w + 0.5,
        run = d + 0.42,
        ri = back - H + 0.16,
        sl = hyp(run, ri);
      P.tiles(g, { at: (u, v, o) => f.p(u - L / 2, H - 0.16 + (ri * v) / sl + (o * run) / sl, d / 2 + 0.42 - (run * v) / sl + (o * ri) / sl) }, sl, () => [0, L], st.rk, st.rc, R(25));
      g.mk = M.wood;
      for (let i = 0; i <= Math.round(w / 0.6); i++) {
        const x = lerp(-w / 2 + 0.05, w / 2 - 0.05, i / Math.round(w / 0.6));
        g.tube(f.p(x, H - 0.2, d / 2 + 0.36), f.p(x, H + 0.02, d / 2 - 0.1), 0.045, st.tc, 4);
      }
      g.mk = M.box;
      P.chimney(g, f, X(w * 0.3), H + 0.4, -d * 0.12, back - H + 0.35, R(15), st.sc);
      // Moos und Farn auf dem Dach
      const r = R(24);
      for (let i = 0; i < w * 9; i++) {
        const t = r() ** 0.6;
        g.leaf(f.p(r.r(-w / 2, w / 2), lerp(H - 0.05, back + 0.05, t) + 0.12, lerp(d / 2 + 0.3, -d / 2, t)), 0.2, [0, 1, 0.5], vary(r, B.MOOS, 0.25));
      }
    }
    kraeuter(g, front, fu ? Math.min(tu, fu) + (fu && sd > 0 ? 0.62 : 0.4) : 0.2, fu ? Math.max(tu, fu) - (sd > 0 ? 0.35 : 0.62) : 0.7, H - 0.42, 0.2, R(26));
    B.haenger(g, front.at(tu + (sd > 0 ? -0.72 : 0.72), H - 0.3, 0.24), 0.04, q, 3);
    if (stein || mat === 'fach') creeper(g, aus, d * 0.16, 0.9, () => H, R(27));
  }
  const tp = B.treppe(g, ctx, front, tu, tw, -0.02, 0.1, ctx.y0, st.lt, R(45));
  P.door(g, front, tu, R(28), { step: !tp, w: tw, h: bo === 'hoehle' ? Math.min(1.95, 1.9 * h) : Math.min(1.75, 1.66 * h), paint: st.pt, frame: st.tc, arch: true, stoneC: st.lt });
  g.out.door = front.at(tu, 0, 1);
  // ---------- Garten ----------
  const v = R(30),
    hd = b / 2,
    hw = a / 2;
  B.stell(g, ctx, F, X(-hw * 0.55), hd + 0.75, v.r(-0.06, 0.06), (e) => herbBed(g, e, clamp(a * 0.32, 1.2, 2.4), 0.95, v, st), 0.6);
  B.stell(g, ctx, F, X(hw * 0.55), hd + 0.55, v.r(-0.2, 0.2), (e) => e.steil || B.stammbank(g, e, v, 1.5), 0.5);
  if (v.is(0.7)) B.stell(g, ctx, F, X(-hw - 0.6), v.r(-0.2, 0.4) * hd, (-sd * Math.PI) / 2, (e) => mini.logs(g, e, v), 0.5);
  if (v.is(0.6)) B.stell(g, ctx, F, X(hw + 0.35), hd + 0.9, v.r(-0.4, 0.4), (e) => {
    // Bildstock
    g.box(e, 0, -0.3, 0, 0.16, 1.55, 0.16, vary(v, st.tc, 0.1));
    g.box(e, 0, 1.25, 0, 0.42, 0.05, 0.3, st.wc);
    g.box(e, 0, 1.3, -0.12, 0.4, 0.42, 0.04, st.pt);
    B.kerze(g, e.p(0.08, 1.3, 0.04), 0.13, v);
    B.kreuz(g, e, -0.06, 1.32, 0, 0.5, GOLD);
    for (const k of [-1, 1]) g.beam(boxMap(e), 0, 1.98, k * 0.36, 1.66, 0.05, -0.2, 0.2, PAL.schindel[1]);
  }, 0.35);
  for (let i = 0; i < 5; i++) B.stell(g, ctx, F, v.r(-1.1, 1.1) * hw, hd + v.r(0.3, 1.2), v() * TAU, (e) => (i < 2 ? mini.pot(g, e, v) : [0, 1, 2].forEach((j) => B.pilz(g, e, j * 0.13 - 0.1, 0, (j % 2) * 0.12, v.r(0.8, 1.5), v.p([hex(0xb0673a), hex(0xc0392b)]), v))), 0.3);
  g.out.top = ctx.y0 + fh * 1.3 + 0.6;
  return g;
}
// ---------- Baumhaus ----------
// Wo die Plattformen eines Baumhauses sind, ohne es zu bauen: F Rahmen, d = [{ x, z in F, y Höhe über F.y, r }]. Auch für verbund-baum.js
export function baumLage(it, ctx) {
  const R = (...a) => rng(it.seed, 33, ...a),
    r0 = it.r,
    near = ctx.nearPath(it.x, it.z),
    F = new Frame(it.x, ctx.y0, it.z, near ? Math.atan2(near.x - it.x, near.z - it.z) : it.rot || 0),
    bo = it.bo || R(2).p(r0 > 2.7 ? ['paar', 'stock', 'paar', 'einer'] : r0 > 2 ? ['stock', 'einer'] : ['einer']),
    HP = 1.75 + (it.h || 3) * 0.42, // Höhe der Plattform
    rp = bo === 'paar' ? clamp(r0 * 0.4, 1.12, 1.8) : clamp(r0 * 0.7, 1.12, 2.8);
  // aus: Seite, auf der weiter oben der Ausguck sitzt
  return { F, bo, HP, aus: bo === 'stock' ? (R(1).is(0.5) ? 1.67 : -1.67) + F.r : null, d: bo === 'paar' ? [{ x: -r0 * 0.62, z: 0.1, y: HP, r: rp }, { x: r0 * 0.62, z: -0.15, y: HP + R(1).r(0.3, 0.8), r: rp * 0.94 }] : [{ x: 0, z: 0, y: HP, r: rp }] };
}
const LB = { eiche: B.LAUB.eiche, linde: B.LAUB.linde, alt: B.LAUB.alt };
export function baumhaus(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 33, ...a),
    r0 = it.r,
    { F, bo, HP } = baumLage(it, ctx),
    q = R(1),
    st = B.aussehen(it, R, ['stroh', 'schindel', 'schindel', 'ziegel']),
    // Stege zu den Nachbarn: Winkel im Haus, halbe Breite der Lücke im Geländer, p Nummer der Plattform
    stege = (ctx.verbund || []).map((v) => ({ ...v, a: v.w - F.r })),
    zu = (p) => stege.filter((s) => (s.p || 0) === p).map((s) => [s.a, s.b]),
    fern = (a, b) => Math.abs(((((a - b) % TAU) + TAU * 1.5) % TAU) - Math.PI),
    au = it.au || R(3).p(['wendel', 'wendel', 'leiter']),
    lb = LB[it.lb] || R(4).p([B.LAUB.eiche, B.LAUB.linde, B.LAUB.alt, B.LAUB.eiche]),
    bark = R(5).p([hex(0x6b4f38), hex(0x5d4a3c), hex(0x7a5a40)]);
  g.fm = { rs: R(6).i(3), rp: 0, sd: it.seed };
  let nl = 0;
  const licht = (p, l, r, s) => B.haenger(g, p, l, r, nl++ < 6 ? 2.6 : 0, s);
  // Ein Baum mit Stamm bis über das Dach. Wurzeln greifen in den Boden
  const baum = (f, w, H, RK, r, n) => {
    const y = ctx.h(f.x, f.z) - f.y,
      e = f.sub(0, y, 0),
      h = H - y;
    const t = stamm(g, e, r, h, w, bark, { k: 5, sp: RK * 0.62, ri: RK * 0.5, lx: r.r(-0.15, 0.15), lz: r.r(-0.25, 0), fl: 0.75 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + r.r(-0.3, 0.3),
        l = w * r.r(2.2, 3.3),
        p = (k, y2) => {
          const c = e.p(Math.sin(a + k * 0.16) * l * k, 0, Math.cos(a + k * 0.16) * l * k);
          return [c[0], ctx.h(c[0], c[2]) + y2, c[2]];
        };
      g.tube(p(0.25, w * 0.55), p(0.62, w * 0.16), w * 0.26, vary(r, bark, 0.1), 6);
      g.tube(p(0.62, w * 0.16), p(1, -0.1), w * 0.17, vary(r, bark, 0.1), 5);
    }
    const kr = (x, y2, z, a, b, nn, s = 0.52) => krone(g, r, f.p(x, y2 + H, z), [a, b, a * 0.96], { b: 6, amp: 0.4, n: nn, s, p: lb });
    kr(0, RK * 0.62, RK * 0.06, RK * 0.92, RK * 0.72, Math.round(n * 0.58));
    for (let i = 0; i < 3; i++) {
      const a = Math.PI + (i - 1) * 1.55 + r.r(-0.25, 0.25), // Nebenäste hinten und seitlich, vorn bleibt das Haus frei
        k = RK * r.r(0.62, 0.78);
      g.tube(e.p(t[0] * 0.8, h * 0.82, t[2] * 0.8), f.p(Math.sin(a) * k * 0.85, H + RK * 0.02, Math.cos(a) * k * 0.85), w * 0.3, vary(r, bark, 0.08), 6);
      kr(Math.sin(a) * k, RK * r.r(0.02, 0.24), Math.cos(a) * k, RK * r.r(0.42, 0.55), RK * r.r(0.34, 0.42), Math.round(n * 0.16), 0.4);
    }
    return f;
  };
  // Runde Plattform aus Bohlen auf Streben, lueck = Winkel, an denen das Geländer offen ist
  const deck = (f, y, rp, w, r, lueck = [], tz = 0) => {
    const n = 12,
      p = (i, k = rp) => [Math.sin((i / n) * TAU) * k, Math.cos((i / n) * TAU) * k];
    g.mk = M.wood;
    // Bohlen längs, am Rand rund geschnitten
    const m = Math.round((2 * rp) / 0.24);
    for (let i = 0; i < m; i++) {
      const x0 = -rp + (i / m) * 2 * rp + 0.008,
        x1 = -rp + ((i + 1) / m) * 2 * rp - 0.008,
        zz = (x) => Math.sqrt(Math.max(0.01, rp * rp - x * x)) + r.r(-0.02, 0.05),
        a = zz(x0),
        b = zz(x1),
        c = vary(r, st.wc, 0.16),
        P8 = (y2) => [f.p(x0, y2, -a), f.p(x1, y2, -b), f.p(x1, y2, b), f.p(x0, y2, a)];
      g.hex8([...P8(y - 0.07), ...P8(y)], c);
    }
    for (let i = 0; i < n; i++) g.tube(f.p(p(i, rp - 0.12)[0], y - 0.13, p(i, rp - 0.12)[1]), f.p(p(i + 1, rp - 0.12)[0], y - 0.13, p(i + 1, rp - 0.12)[1]), 0.07, vary(r, st.tc, 0.1), 5);
    // Streben vom Stamm
    for (let i = 0; i < 6; i++) {
      const [x, z] = p(i * 2 + 1, 1);
      g.tube(f.p(x * w * 0.7, y - 0.35 - rp * 0.62, tz + z * w * 0.7), f.p(x * (rp - 0.15), y - 0.12, z * (rp - 0.15)), 0.075, vary(r, st.tc, 0.12), 5);
      g.tube(f.p(x * w * 0.7, y - 0.2, tz + z * w * 0.7), f.p(x * (rp - 0.1), y - 0.16, z * (rp - 0.1)), 0.08, vary(r, st.tc, 0.12), 5);
    }
    g.mk = M.box;
    // Geländer aus krummen Ästen, dazwischen Seile
    const N = Math.max(8, Math.round((TAU * rp) / 0.62)),
      offen = (a) => lueck.some(([b, e]) => Math.abs(((a - b + 9.42478) % TAU) - Math.PI) < e),
      at = (i) => [Math.sin((i / N) * TAU) * (rp - 0.07), Math.cos((i / N) * TAU) * (rp - 0.07)];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU,
        [x, z] = at(i),
        [x2, z2] = at(i + 1);
      if (!offen(a)) {
        g.tube(f.p(x, y - 0.12, z), f.p(x + r.r(-0.03, 0.03), y + 0.95, z + r.r(-0.03, 0.03)), 0.042, vary(r, st.tc, 0.15), 5);
        if (r.is(0.1)) g.sphere(f.p(x, y + 0.98, z), 0.06, 0.06, 0.06, st.wc, 0, 6, 4);
      }
      if (offen(a) || offen(((i + 1) / N) * TAU) || offen(((i + 0.5) / N) * TAU)) continue;
      g.tube(f.p(x, y + 0.92, z), f.p(x2, y + 0.92, z2), 0.036, vary(r, st.tc, 0.12), 5);
      g.tube(f.p(x, y + 0.12, z), f.p(x2, y + 0.86, z2), 0.018, B.SEIL, 3);
      g.tube(f.p(x, y + 0.86, z), f.p(x2, y + 0.12, z2), 0.018, B.SEIL, 3);
    }
  };
  // Hütte auf der Plattform: e Mitte, vorn +z
  const huette = (e, y, w, d, r, key) => {
    const H = 1.72,
      S = rectSides(e, w / 2, d / 2, y),
      mat = r.p(['holz', 'holz', 'fach', 'putz']);
    S.forEach((m, s) => {
      B.wand(g, m, 0, H, [], st, mat, R(20, key, s));
      if (mat === 'fach') P.timber(g, m, m.L, H, [{ w: m.L / 2, blank: true, sill: 0.7 }, { w: m.L / 2, blank: true, sill: 0.7 }], st.tc, R(21, key, s), r.i(4));
      g.mk = M.wood;
      for (const u of [0, m.L]) g.hx(m, u - 0.075, u + 0.075, -0.02, H, -0.07, 0.1, st.tc);
      g.hx(m, -0.05, m.L + 0.05, -0.05, 0.12, -0.05, 0.1, st.tc);
      g.mk = M.box;
      if (s === 0) P.door(g, m, m.L * (w > 1.6 ? 0.34 : 0.5), R(22, key), { w: 0.74, h: 1.52, paint: st.pt, frame: st.tc, arch: false, stoneC: st.tc, step: false });
      if (s === 0 && w > 1.6) P.win(g, m, m.L * 0.76, 0.66, 0.46, 0.52, R(23, key), { kind: 'round', frame: st.tc, mull: 1 });
      if (s % 2 && d > 1.1) P.win(g, m, m.L / 2, 0.62, 0.5, 0.6, R(24, key, s), { frame: st.tc, paint: r.is(0.6) ? st.pt : null, box: true });
    });
    const RF = P.gableRoof(g, e, { L: w, D: d / 2, y: y + H, p: r.r(1.05, 1.45), ov: 0.27, ox: 0.24, kind: st.rk, col: st.rc, gable: mat === 'fach' ? 0 : 3, mat: mat === 'fach' ? 'fach' : 'holz', pc: mat === 'fach' ? st.pc : st.wc, tc: st.tc, hip: r.p([0, 0.4, 0]), sag: 0.07, seed: it.seed + key, winr: 0 });
    if (key === 1) {
      // krummes Ofenrohr mit Hut
      const x = w * 0.26,
        z = -d * 0.16,
        q = [e.p(x, y + H + 0.1, z), e.p(x, RF.ridge + 0.12, z), e.p(x + 0.12, RF.ridge + 0.34, z), e.p(x + 0.12, RF.ridge + 0.62, z)];
      for (let i = 0; i < 3; i++) g.tube(q[i], q[i + 1], 0.085, IRON, 7);
      g.cyl(e, x + 0.12, RF.ridge + 0.62, z, 0.17, 0.02, 0.12, 8, IRON, 0, false);
      g.cyl(e, x, RF.ridge - 0.1, z, 0.12, 0.12, 0.06, 8, IRON);
      g.out.smoke.push([q[3][0], q[3][1] + 0.1, q[3][2]]);
    }
    kraeuter(g, S[0], w * 0.52, w - 0.08, H - 0.1, 0.24, R(26, key));
    return RF.ridge;
  };
  // Wendeltreppe um den Stamm, endet bei Winkel a1
  const wendel = (f, y0, y1, ri, ra, a1, r) => {
    const n = Math.round((y1 - y0) / 0.24),
      da = Math.min(0.36, 5.2 / n);
    let v = null;
    for (let i = 0; i < n; i++) {
      const a = a1 - (n - i) * da,
        y = y0 + ((i + 1) / n) * (y1 - y0),
        e = f.sub(0, y, 0, a);
      g.mk = M.wood;
      g.hex8([e.p(-0.1, -0.075, ri), e.p(0.1, -0.075, ri), e.p(0.2, -0.075, ra), e.p(-0.2, -0.075, ra), e.p(-0.1, 0, ri), e.p(0.1, 0, ri), e.p(0.2, 0, ra), e.p(-0.2, 0, ra)], vary(r, st.wc, 0.16));
      // Pfosten bis in den Boden, weiter oben Streben zur Plattform
      if (i % 3 === 1) for (const k of [ri + 0.06, ra - 0.1]) {
        const c = e.p(0, 0, k);
        g.tube([c[0], ctx.h(c[0], c[2]) - 0.2, c[2]], e.p(0, -0.06, k), 0.05, vary(r, st.tc, 0.1), 5);
      }
      g.mk = M.box;
      const o = e.p(0, 0.85, ra - 0.05);
      if (i % 2 === 0 || i === n - 1) {
        g.tube(e.p(0, -0.05, ra - 0.05), o, 0.032, vary(r, st.tc, 0.12), 4);
        if (v) g.tube(v, o, 0.03, st.tc, 4);
        v = o;
      }
    }
    return a1 - n * da;
  };
  const leiter = (p, o, r) => {
    const d = [o[0] - p[0], o[1] - p[1], o[2] - p[2]],
      l = hyp(d[0], d[2]) || 1,
      s = [(d[2] / l) * 0.24, 0, (-d[0] / l) * 0.24],
      n = Math.round(hyp(...d) / 0.3);
    for (const k of [-1, 1]) g.tube([p[0] + s[0] * k, p[1] - 0.2, p[2] + s[2] * k], [o[0] + s[0] * k + d[0] * 0.12, o[1] + d[1] * 0.12, o[2] + s[2] * k + d[2] * 0.12], 0.04, st.tc, 5);
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 0.3),
        c = [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
      g.tube([c[0] - s[0], c[1], c[2] - s[2]], [c[0] + s[0], c[1], c[2] + s[2]], 0.028, vary(r, st.wc, 0.15), 4);
    }
  };
  const aufgang = (f, y, w, rp, r) => {
    // endet an der Plattform links vorn
    if (au === 'wendel' && y < 5.2) {
      const y0 = ctx.h(f.x, f.z) - f.y;
      // Setzt über der Treppe ein Steg an, kommt sie an einer freieren Stelle oben an
      const S = zu(0),
        n = Math.round((y - y0) / 0.24),
        da = Math.min(0.36, 5.2 / n),
        platz = (a1) => Math.min(9, ...S.map(([a]) => Math.min(fern(a, a1 + 0.2), ...[0, 1, 2, 3, 4].map((k) => fern(a, a1 - k * da)))));
      let a1 = -0.62;
      if (platz(a1) < 0.62) for (let k = 1; k < 16; k++) for (const s of [-1, 1]) if (platz(-0.62 + s * k * 0.2) > platz(a1) + 0.05 && platz(a1) < 0.75) a1 = -0.62 + s * k * 0.2;
      return wendel(f, y0, y, rp + 0.02, rp + 0.78, a1, r), [[a1 + 0.2, 0.34]];
    }
    let la = 0;
    const S = zu(0),
      eng = (a) => Math.min(9, ...S.map(([b]) => fern(a, b)));
    if (eng(0) < 0.6) for (let k = 1; k < 16; k++) for (const s of [-1, 1]) if (eng(s * k * 0.2) > eng(la) && eng(la) < 0.7) la = s * k * 0.2;
    const lf = la ? f.sub(0, 0, 0, la) : f,
      o = lf.p(0, y, rp - 0.02),
      p = lf.p(0, 0, rp + 0.75);
    p[1] = ctx.h(p[0], p[2]);
    leiter(p, o, r);
    return [[la, 0.32]];
  };
  let top;
  if (bo === 'paar') {
    // zwei Bäume, dazwischen eine Hängebrücke
    const X0 = r0 * 0.62,
      rp = clamp(r0 * 0.4, 1.12, 1.8),
      w = 0.27 + r0 * 0.045,
      A = F.sub(-X0, 0, 0.1),
      C = F.sub(X0, 0, -0.15),
      yb = HP + q.r(0.3, 0.8),
      RK = r0 * 0.62,
      li = aufgang(A, HP, w, rp, R(7)),
      hw = clamp(rp * 1.12, 1.2, 1.95),
      hd = clamp(rp * 1.55 - w * 0.75 - 0.5, 0.95, 1.5);
    // der Stamm steht hinten, davor ist Platz für die Hütte
    const tz = -rp * 0.55,
      hz = tz + w * 0.75 + hd / 2;
    baum(A.sub(0, 0, tz), w, HP + 2.6 + hd * 0.5, RK, R(8), 1700);
    baum(C.sub(0, 0, tz), w * 0.92, yb + 2.5 + hd * 0.4, RK * 0.92, R(9), 1500);
    deck(A, HP, rp, w, R(10), [...li, [Math.PI / 2, 0.36], ...zu(0)], tz);
    deck(C, yb, rp * 0.94, w, R(11), [[-Math.PI / 2, 0.38], ...zu(1)], tz);
    huette(A.sub(-0.12, 0, hz), HP, hw, hd, R(12), 1);
    if (r0 > 3.4) huette(C.sub(0.12, 0, hz), yb, hw * 0.86, hd * 0.92, R(13), 2);
    else {
      // offenes Dach auf vier Stützen, darunter Kissen und Tisch
      const e = C.sub(0, 0, rp * 0.22);
      for (const x of [-0.62, 0.62]) for (const z of [-0.5, 0.5]) g.tube(e.p(x * rp, yb, z * rp), e.p(x * rp * 0.94, yb + 1.75, z * rp), 0.05, st.tc, 5);
      P.gableRoof(g, e, { L: rp * 1.3, D: rp * 0.55, y: yb + 1.7, p: 1.15, ov: 0.2, ox: 0.18, kind: st.rk, col: st.rc, gable: 3, mat: 'holz', pc: st.wc, tc: st.tc, seed: it.seed + 5, winr: 0, sag: 0.06 });
      mini.table(g, e.sub(rp * 0.5, yb, 0.2), R(14));
      licht(e.p(0, yb + 1.72, 0), 0.2, q);
    }
    // Brücke: Bretter an zwei Seilen, hängt durch
    const p0 = [-X0 + rp - 0.08, HP, 0.1],
      p1 = [X0 - rp * 0.94 + 0.08, yb, -0.15],
      n = Math.max(4, Math.round((p1[0] - p0[0]) / 0.2)),
      bq = (t, y, z) => F.p(lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t) - 0.36 * 4 * t * (1 - t) * clamp((p1[0] - p0[0]) / 2.4, 0.4, 1.3) + y, lerp(p0[2], p1[2], t) + z),
      r = R(15);
    for (let i = 0; i < n; i++) {
      const t0 = (i + 0.1) / n,
        t1 = (i + 0.86) / n,
        w2 = 0.42 + r.r(-0.03, 0.03);
      g.mk = M.wood;
      g.hex8([bq(t0, -0.05, -w2), bq(t1, -0.05, -w2), bq(t1, -0.05, w2), bq(t0, -0.05, w2), bq(t0, 0, -w2), bq(t1, 0, -w2), bq(t1, 0, w2), bq(t0, 0, w2)], vary(r, st.wc, 0.2));
      g.mk = M.box;
      for (const z of [-0.42, 0.42]) {
        g.tube(bq(i / n, 0.72, z * 1.05), bq((i + 1) / n, 0.72, z * 1.05), 0.026, B.SEIL, 4);
        g.tube(bq(i / n, -0.05, z), bq((i + 1) / n, -0.05, z), 0.024, B.SEIL, 3);
        if (i % 2) g.tube(bq((i + 0.5) / n, 0, z), bq((i + 0.5) / n, 0.72, z * 1.05), 0.014, B.SEIL, 3);
      }
    }
    for (const t of [0.25, 0.75]) licht(bq(t, -0.06, t < 0.5 ? 0.4 : -0.4), 0.12, q, 0.85);
    top = Math.max(HP, yb) + 3.6 + RK * 1.4;
  } else {
    const w = 0.32 + r0 * 0.075,
      rp = clamp(r0 * 0.7, 1.12, 2.8),
      tz = -rp * 0.55,
      hw = clamp(rp * 1.12, 1.2, 2.7),
      hd = clamp(rp * 1.55 - w * 0.75 - 0.6, 0.85, 2.1),
      zwei = bo === 'stock',
      RK = r0 * (zwei ? 0.95 : 0.98),
      HT = HP + 2.7 + hd * 0.55 + (zwei ? 1.3 : 0),
      li = aufgang(F, HP, w, rp, R(7));
    baum(F.sub(0, 0, tz), w, HT, RK, R(8), clamp(Math.round(700 + r0 * 660), 1700, 3000));
    deck(F, HP, rp, w, R(10), [...li, ...zu(0)], tz);
    huette(F.sub(0, 0, tz + w * 0.75 + hd / 2), HP, hw, hd, R(12), 1);
    if (zwei) {
      // Ausguck weiter oben an der Seite
      const s = q.is(0.5) ? 1 : -1,
        r2 = clamp(rp * 0.52, 0.72, 1.15),
        e = F.sub(s * (rp * 0.72 + r2 * 0.35), 0, -rp * 0.1),
        y2 = HP + 2.55;
      deck(e, y2, r2, 0.12, R(11), [[s > 0 ? -1.9 : 1.9, 0.6]]);
      // Stützen auf die untere Plattform und an den Stamm
      for (const z of [-0.6, 0.6]) g.tube(F.p(s * rp * 0.55, HP, z * rp * 0.5), e.p(0, y2 - 0.12, z * r2), 0.07, st.tc, 5);
      g.tube(F.p(0, HP + 0.9, tz), e.p(s * r2 * 0.6, y2 - 0.12, 0), 0.08, st.tc, 5);
      for (let i = 0; i < 4; i++) g.tube(e.p(Math.sin(i * 1.571 + 0.785) * r2 * 0.8, y2, Math.cos(i * 1.571 + 0.785) * r2 * 0.8), e.p(Math.sin(i * 1.571 + 0.785) * r2 * 0.72, y2 + 1.7, Math.cos(i * 1.571 + 0.785) * r2 * 0.72), 0.045, st.tc, 5);
      P.coneRoof(g, e, y2 + 1.62, r2 + 0.12, r2 * 1.35, st.rk, st.rc, R(13), { fl: 0.08 });
      licht(e.p(0, y2 + 1.7, 0), 0.25, q);
      leiter(F.p(s * rp * 0.35, HP, rp * 0.72), e.p(-s * r2 * 0.55, y2, r2 * 0.62), R(14));
      g.tube(e.p(0, y2 + 1.62 + r2 * 1.35, 0), e.p(0, y2 + 2.1 + r2 * 1.35, 0), 0.02, IRON, 4);
    }
    // Schaukel am Ast, wenn dort kein Steg ansetzt
    if (!stege.some((s) => fern(s.a, 1.33) < 0.85)) {
    const s = 1, // links endet die Treppe
      sx = s * (rp + 0.42),
      sz = rp * 0.25,
      yy = HP + 0.3;
    g.tube(F.p(0, HP + 0.6, tz), F.p(sx * 1.22, yy + 0.35, sz), 0.085, vary(q, bark, 0.08), 6);
    krone(g, R(16), F.p(sx * 1.32, yy + 0.5, sz), [0.55, 0.42, 0.55], { b: 3, amp: 0.3, n: 130, s: 0.34, p: lb });
    const gp = F.p(sx * 1.08, 0, sz),
      gy = ctx.h(gp[0], gp[2]) - F.y + 0.48;
    for (const z of [-0.23, 0.23]) g.tube(F.p(sx * 1.08, yy + 0.3, sz), F.p(sx * 1.08, gy, sz + z), 0.016, B.SEIL, 3);
    g.mk = M.wood;
    g.box(F, sx * 1.08, gy - 0.02, sz, 0.24, 0.05, 0.6, st.wc);
    g.mk = M.box;
    }
    top = HT + RK * 1.45;
  }
  // Laternen in den Zweigen und Kleines am Boden
  const v = R(17),
    kl = bo === 'paar' ? r0 * 0.62 : r0 * 0.66;
  for (let i = 0; i < 4; i++) {
    const a = 0.5 + i * 1.75 + v.r(-0.2, 0.2);
    if (bo === 'paar') licht(F.p((i % 2 ? 1 : -1) * r0 * 0.62 + Math.sin(a) * 0.9, HP - 0.15, Math.cos(a) * 0.9), v.r(0.15, 0.5), v, 0.9);
    else licht(F.p(Math.sin(a) * (kl - 0.1), HP - 0.15, Math.cos(a) * (kl - 0.1)), v.r(0.12, 0.5), v, 0.9);
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + v.r(-0.2, 0.2),
      k = v.p(['pilz', 'busch', 'pilz', 'kiste', 'fass', 'halm', 'holz']);
    B.stell(g, ctx, F, Math.sin(a) * r0 * v.r(0.75, 0.98), Math.cos(a) * r0 * v.r(0.75, 0.98), a, (e) => {
      if (Math.abs(Math.sin(a / 2)) < 0.35) return;
      if (k === 'pilz') for (let j = 0; j < 4; j++) B.pilz(g, e, v.r(-0.25, 0.25), 0, v.r(-0.25, 0.25), v.r(0.8, 1.7), v.p([hex(0xc0392b), hex(0xb0673a)]), v);
      else if (k === 'halm') for (let j = 0; j < 5; j++) B.halme(g, e.p(v.r(-0.3, 0.3), 0, v.r(-0.3, 0.3)), v, 5, 0.4);
      else mini[{ busch: 'bush', kiste: 'crate', fass: 'barrel', holz: 'logs' }[k]](g, e, v);
    }, 0.1);
  }
  g.out.door = F.p(0, 0, r0 + 0.5);
  g.out.top = ctx.y0 + top;
  return g;
}
// ---------- Hexenhaus ----------
export function hexenhaus(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 35, ...a),
    near = toPath(it, ctx),
    { F, a, b } = B.richte(it, ctx, near ? near.s : 0),
    q = R(1),
    qu = Math.min(a, b),
    bo = it.bo || R(2).p(a / b > 1.6 || b / a > 1.6 ? ['kate', 'stelzen'] : qu < 3 ? ['hut', 'stelzen'] : ['hut', 'kate', 'turm', 'stelzen', 'hut']),
    mat = it.mat || R(3).p(bo === 'hut' ? ['putz', 'feld', 'putz'] : ['fach', 'putz', 'holz', 'fach', 'feld']),
    st = B.aussehen(it, R, ['schindel', 'stroh', 'schindel', 'ziegel']),
    lo = ctx.ymin - ctx.y0 - 0.5,
    sw = R(4).is(0.5) ? 1 : -1, // Seite, zu der sich alles neigt
    H = 1.75 + (it.h || 1) * 0.34,
    yb = bo === 'stelzen' ? 1.15 + (it.h || 1) * 0.22 : 0.12,
    hell = R(5).is(0.4) ? hex(0x86a86a) : st.pt;
  Object.assign(st, { pt: hell });
  g.fm = { rs: R(6).i(3), rp: 0, sd: it.seed };
  // je höher, desto schiefer, und ein wenig verdreht
  const f = B.biege(F, (x, y, z) => {
    const t = Math.max(0, y - yb),
      s = sw * (0.05 * t + 0.022 * t * t * 0.6 * Math.sin(t * 0.5 + 0.6)),
      w = 1 + 0.035 * Math.sin(t * 1.7);
    return [x * w + s, y + x * 0.028 * sw * Math.min(1, t), z * w + 0.018 * t];
  });
  let front,
    tu,
    top,
    fw = a,
    fd = b;
  const fen = (m, u, v, w, h, r, o = {}) => !ctx.hit(...m.at(u, 1.4, 0.6)) && P.win(g, m, u, v, w, h, r, { frame: mat === 'feld' ? st.lt : st.tc, sh: mat === 'feld' ? 0.075 : 0, paint: r.is(0.5) ? st.pt : null, box: r.is(0.5), ...o });
  // krummer Kamin: Steine übereinander, jeder etwas versetzt
  const kamin = (x, y, z, h, r) => {
    const k = B.biege(f.sub(x, y, z), (X, Y, Z) => [X - sw * 0.34 * Math.sin((Y / h) * 2.7) * 0.8, Y, Z + 0.12 * Math.sin((Y / h) * 4)]),
      n = Math.round(h / 0.24);
    g.mk = M.stone;
    for (let i = 0; i < n; i++) {
      const w = lerp(0.62, 0.44, i / n),
        y0 = (i / n) * h;
      for (const e of [-1, 1]) for (const l of [-1, 1]) g.box(k, (e * w) / 4, y0, (l * w) / 4, w / 2 - 0.012 + r.r(-0.015, 0.03), h / n - 0.012, w / 2 - 0.012 + r.r(-0.015, 0.03), P.stoneC(r, st.sc, 0.8));
    }
    g.box(k, 0, h, 0, 0.62, 0.1, 0.62, vary(r, st.lt, 0.08));
    for (const e of [-1, 1]) g.box(k, e * 0.2, h + 0.1, 0, 0.1, 0.2, 0.4, P.stoneC(r, st.sc, 0.6));
    g.box(k, 0, h + 0.3, 0, 0.66, 0.07, 0.56, vary(r, st.lt, 0.08));
    g.mk = M.box;
    g.out.smoke.push(k.p(0, h + 0.5, 0));
  };
  if (bo === 'hut') {
    // runder Bau unter einem riesigen, umgeknickten Spitzhut
    const r1 = qu / 2 - 0.28,
      n = 10,
      Ra = r1 / Math.cos(Math.PI / n),
      c = (i) => [Math.sin(((i - 0.5) / n) * TAU) * Ra, Math.cos(((i - 0.5) / n) * TAU) * Ra],
      S = [...Array(n)].map((_, i) => wallMap(f, ...c(i), ...c(i + 1), 0));
    B.sockel(g, S, st.sc, R(7), lo, 0.24);
    S.forEach((m, i) => {
      B.wand(g, m, 0, H, [], st, mat, R(8, i));
      g.mk = M.wood;
      if (mat !== 'feld') g.hx(m, -0.07, 0.07, 0.1, H, -0.05, 0.11, vary(q, st.tc, 0.1));
      g.hx(m, -0.05, m.L + 0.05, H - 0.16, H, -0.05, 0.13, vary(q, st.tc, 0.1));
      g.mk = M.box;
      if (i && i % 2 === 0 && i !== 5) fen(m, m.L / 2, 0.85, clamp(m.L * 0.55, 0.42, 0.7), 0.72, R(9, i), { kind: i === 4 ? 'round' : 'arch', h: 0.6 });
    });
    front = S[0];
    tu = front.L / 2;
    const HH = r1 * 2.1 + 1.5,
      W = r1 + 0.62,
      hut = B.biege(f, (x, y, z) => {
        const t = clamp((y - H) / HH);
        return [x + sw * HH * 0.36 * t ** 2.6, y - HH * 0.13 * t ** 3.4, z + 0.12 * HH * t ** 2.2];
      });
    // Krempe und geschweifter Kegel in einem Zug
    const pr = (t) => W * ((1 - t) ** 1.45 * 0.93 + 0.07 * (1 - t)) + 0.05,
      sl = hyp(W, HH);
    P.tiles(g, { at: (u, v, o) => {
      const t = clamp(v / sl),
        k = (pr(t) + o * 0.8) / W,
        an = u / W;
      return hut.p(Math.sin(an) * W * k, H - 0.22 + HH * t + o * 0.6, Math.cos(an) * W * k);
    } }, sl, () => [0, TAU * W], st.rk, st.rc, R(10), true);
    // geflicktes Band um den Hut
    const bt = 0.2;
    for (let i = 0; i < 18; i++) {
      const p = (j, t) => {
        const an = ((i + j) / 18) * TAU;
        return hut.p(Math.sin(an) * (pr(t) + 0.13), H - 0.22 + HH * t + 0.1, Math.cos(an) * (pr(t) + 0.13));
      };
      g.quad(p(0, bt), p(1, bt), p(1, bt + 0.05), p(0, bt + 0.05), vary(q, st.pt, 0.12), K.solid);
    }
    const sp = hut.p(0, H - 0.22 + HH, 0);
    g.sphere([sp[0], sp[1] + 0.05, sp[2]], 0.09, 0.09, 0.09, GOLD, 0, 7, 5);
    // Gaube wie ein Auge
    const gy = H + HH * 0.16,
      gz = pr(0.2) - 0.24,
      e = hut.sub(0, 0, gz, 0),
      wm = wallMap(e, -0.42, 0.42, 0.42, 0.42, gy);
    P.boards(g, wm, 0.84, -0.3, 0.62, [], st.wc, R(11));
    P.win(g, wm, 0.42, 0.06, 0.46, 0.46, R(12), { kind: 'round', frame: st.tc, mull: 1 });
    P.gableRoof(g, e.sub(0, 0, -0.2, -Math.PI / 2), { L: 1.35, D: 0.44, y: gy + 0.55, p: 1.25, ov: 0.16, ox: 0.12, kind: st.rk, col: st.rc, gable: 0, mat: 'holz', pc: st.wc, tc: st.tc, seed: it.seed + 3, winr: 0 });
    kamin(-sw * r1 * 0.52, H + HH * 0.22, -r1 * 0.3, HH * 0.5, R(13));
    fw = fd = 2 * r1;
    top = H + HH;
  } else {
    // Haus mit First entlang der langen Seite, oben steht es über
    const tr = bo === 'turm' ? clamp(qu * 0.24, 0.75, 1.15) : 0,
      w = a - 0.5 - tr * 0.9,
      d = b - 0.5 - (bo === 'stelzen' ? 0.5 : 0),
      hx = -sw * tr * 0.45,
      hz = bo === 'stelzen' ? -0.25 : 0,
      e = f.sub(hx, yb - 0.12, hz),
      S = rectSides(e, w / 2, d / 2, 0),
      laengs = w >= d,
      wo = bo !== 'stelzen';
    if (wo) B.sockel(g, S, st.sc, R(7), lo, 0.24);
    else {
      // krumme Pfähle, dazwischen Vorräte, darüber der Boden
      const r = R(14);
      for (const x of [-1, 0, 1]) for (const z of [-1, 1]) {
        const p = [x * (w / 2 - 0.12), z * (d / 2 - 0.12)],
          k = [r.r(-0.3, 0.3), r.r(-0.2, 0.2)],
          c = F.p(hx + p[0] + k[0], 0, hz + p[1] + k[1]),
          y = ctx.h(c[0], c[2]) - F.y;
        g.tube(F.p(hx + p[0] + k[0] * 1.5, y - 0.3, hz + p[1] + k[1] * 1.5), F.p(hx + p[0] - k[0] * 0.5, lerp(y, yb, 0.55), hz + p[1] - k[1] * 0.4), 0.13, vary(r, st.tc, 0.12), 6);
        g.tube(F.p(hx + p[0] - k[0] * 0.5, lerp(y, yb, 0.55), hz + p[1] - k[1] * 0.4), F.p(hx + p[0], yb - 0.05, hz + p[1]), 0.11, vary(r, st.tc, 0.12), 6);
        g.tube(F.p(hx + p[0] - k[0] * 0.5, lerp(y, yb, 0.5), hz + p[1]), F.p(hx + p[0] * 0.55, yb - 0.1, hz + p[1]), 0.05, st.tc, 4);
      }
      g.mk = M.wood;
      g.box(F, hx, yb - 0.2, hz + 0.3, w + 0.3, 0.12, d + 0.75, vary(r, st.tc, 0.08));
      for (let i = 0, k = Math.round(w / 0.25); i < k; i++) g.box(F, hx - w / 2 - 0.12 + ((i + 0.5) * (w + 0.24)) / k, yb - 0.08, hz + d / 2 + 0.32, (w + 0.24) / k - 0.015, 0.07, 0.78, vary(r, st.wc, 0.16));
      g.mk = M.box;
      for (const x of [-0.3, 0.1, 0.34]) B.stell(g, ctx, F, hx + x * w, hz, r() * 3, (k) => mini[r.p(['barrel', 'sack', 'crate', 'logs'])](g, k, r), -9);
    }
    front = S[0];
    tu = front.L * (front.L > 2.6 ? (sw > 0 ? 0.32 : 0.68) : 0.5);
    S.forEach((m, s) => {
      const n = Math.max(1, Math.round(m.L / 1.35)),
        bw = m.L / n,
        us = [...Array(n)].map((_, i) => (i + 0.5) * bw).filter((u) => !(s === 0 && Math.abs(u - tu) < 0.95));
      B.wand(g, m, 0, H, [], st, mat, R(8, s));
      if (mat === 'fach') P.timber(g, m, m.L, H, [...Array(n)].map((_, i) => ({ w: bw, blank: !us.includes((i + 0.5) * bw), sill: 0.8 })), st.tc, R(16, s), R(16).i(4), s === 0 ? { u: tu, w: 1.1, h: 1.85 } : null);
      else {
        g.mk = M.wood;
        if (mat !== 'feld') for (const u of [0, m.L]) g.hx(m, u - 0.08, u + 0.08, 0, H, -0.08, 0.12, vary(q, st.tc, 0.1));
        g.hx(m, -0.1, m.L + 0.1, H - 0.17, H, -0.05, 0.13, vary(q, st.tc, 0.1));
        g.mk = M.box;
      }
      us.forEach((u, i) => R(17, s, i).is(0.85) && fen(m, u, 0.82, clamp(bw * 0.42, 0.42, 0.72), R(18, s, i).r(0.6, 0.8), R(19, s, i), R(17, s, i, 1).is(0.2) && mat !== 'fach' ? { kind: 'round', h: 0.5 } : {}));
    });
    // steiles, durchhängendes Dach, die Spitze kippt zur Seite
    const D = Math.min(w, d) / 2,
      L = Math.max(w, d),
      p = R(20).r(1.75, 2.25),
      yr = D * p,
      dach = B.biege(laengs ? e : e.sub(0, 0, 0, Math.PI / 2), (x, y, z) => {
        const t = clamp((y - H) / yr);
        return [x + sw * 0.12 * yr * t * t, y - 0.12 * yr * t * t * (1 - ((2 * x) / L) ** 2) * 0.8, z + 0.1 * yr * t * t];
      });
    P.gableRoof(g, dach, { L, D, y: H, p, ov: 0.42, ox: 0.38, kind: st.rk, col: st.rc, gable: mat === 'fach' ? 0 : 3, mat: mat === 'fach' ? 'fach' : 'holz', pc: mat === 'fach' ? st.pc : st.wc, tc: st.tc, hip: R(21).p([0.35, 0.5, 0]), sag: 0, seed: it.seed, winr: 0, style: R(16).i(4) });
    top = yb + H + yr;
    // rundes Fenster hoch im Giebel, leuchtet spät
    for (const s of [1, 3]) {
      const x = s === 1 ? 1 : -1,
        m = wallMap(dach, (x * L) / 2, x * D, (x * L) / 2, -x * D, H);
      if (yr > 1.5) P.win(g, m, D, yr * 0.24, 0.42, 0.42, R(22, s), { kind: 'round', frame: st.tc, mull: 1 });
    }
    // Dachfenster auf der Vorderseite, wenn die Traufe vorn liegt
    if (laengs && L > 3.2) {
      const x = tu - front.L / 2 + (sw > 0 ? 1 : -1) * Math.min(1.35, L * 0.27),
        gy = H + 0.34,
        k = dach.sub(clamp(x, -L / 2 + 0.7, L / 2 - 0.7), 0, D * 0.8, 0),
        wm = wallMap(k, -0.44, 0.06, 0.44, 0.06, gy);
      P.boards(g, wm, 0.88, -0.35, 0.66, [], st.wc, R(23));
      P.win(g, wm, 0.44, 0.05, 0.48, 0.52, R(24), { frame: st.tc, paint: st.pt });
      P.gableRoof(g, k.sub(0, 0, -0.42, -Math.PI / 2), { L: 1.2, D: 0.46, y: gy + 0.62, p: 1.5, ov: 0.16, ox: 0.14, kind: st.rk, col: st.rc, gable: 0, mat: 'holz', pc: st.wc, tc: st.tc, seed: it.seed + 3, winr: 0 });
    }
    const kx = laengs ? sw * -L * 0.27 : D * 0.25;
    kamin(hx + (laengs ? kx : 0.3 * sw * D), yb + H + yr * 0.35, hz + (laengs ? -D * 0.3 : -L * 0.2), yr * 0.65 + 0.75, R(13));
    if (tr) {
      // Türmchen an der Ecke mit eigenem Spitzhut
      const tf = f.sub(sw * (a / 2 - tr - 0.05), 0, b / 2 - tr - 0.12),
        m = roundMap(tf, tr, tr, 1),
        ht = H + yr * 0.42;
      B.sockel(g, [m], st.sc, R(25), lo, 0.24);
      if (mat === 'feld') P.mauer(g, m, m.L, 0, ht, [], st.sc, R(26), { st: 2, seg: 0.5 });
      else P.plaster(g, m, m.L, 0, ht, [], st.pc, R(26), 0.45);
      for (let i = 0; i < 3; i++) P.win(g, m, m.L * [0.03, 0.18, 0.86][i] , i === 0 ? 0.95 : ht * 0.55, 0.42, 0.66, R(27, i), { kind: 'arch', frame: st.lt, sh: 0.075, mull: 1 });
      g.cyl(tf, 0, ht - 0.12, 0, tr + 0.06, tr + 0.12, 0.14, 14, st.tc);
      const hh = tr * 3.4,
        hf = B.biege(tf, (x, y, z) => {
          const t = clamp((y - ht) / hh);
          return [x + sw * hh * 0.24 * t ** 2.4, y - hh * 0.06 * t ** 3, z];
        });
      P.coneRoof(g, hf, ht - 0.05, tr + 0.36, hh, st.rk, st.rc, R(28), { fl: 0.14 });
      const sp = hf.p(0, ht + hh, 0);
      g.sphere([sp[0], sp[1] + 0.05, sp[2]], 0.07, 0.07, 0.07, GOLD, 0, 6, 5);
      top = Math.max(top, ht + hh);
    }
    if (!wo) {
      // Treppe zur Veranda, Geländer aus Ästen
      const x = hx + tu - front.L / 2,
        z0 = hz + d / 2 + 0.7,
        boden = (z) => ((p) => ctx.h(p[0], p[2]) - F.y)(F.p(x, 0, z)),
        r = R(29);
      let n = 0;
      // so viele Stufen, bis die Wiese erreicht ist
      while (n < 18 && yb - (n + 1) * 0.21 > boden(z0 + 0.14 + n * 0.23) + 0.05) n++;
      n = Math.max(1, n);
      const ze = z0 + n * 0.23,
        ye = yb - n * 0.21;
      g.mk = M.wood;
      for (let i = 0; i < n; i++) g.box(F, x + r.r(-0.03, 0.03), yb - (i + 1) * 0.21 - 0.03, z0 + 0.14 + i * 0.23, 0.95, 0.07, 0.28, vary(r, st.wc, 0.18));
      g.mk = M.box;
      for (const k of [-0.45, 0.45]) {
        g.tube(F.p(x + k, yb - 0.1, z0), F.p(x + k, Math.min(ye - 0.15, boden(ze) - 0.1), ze + 0.12), 0.055, st.tc, 5);
        g.tube(F.p(x + k, boden(ze - 0.1) - 0.2, ze - 0.1), F.p(x + k, ye + 0.92, ze - 0.1), 0.04, st.tc, 5);
        g.tube(F.p(x + k, ye + 0.9, ze - 0.1), F.p(x + k, yb + 0.86, z0 - 0.05), 0.035, st.tc, 5);
      }
      for (let u = -w / 2 - 0.08; u <= w / 2 + 0.1; u += (w + 0.16) / Math.max(3, Math.round(w / 0.5))) {
        if (Math.abs(hx + u - x) < 0.5) continue;
        g.tube(F.p(hx + u, yb - 0.1, z0 - 0.06), F.p(hx + u + r.r(-0.05, 0.05), yb + 0.86, z0 - 0.06), 0.036, vary(r, st.tc, 0.15), 5);
      }
      for (const [u0, u1] of [[-w / 2 - 0.12, x - hx - 0.45], [x - hx + 0.45, w / 2 + 0.12]]) if (u1 > u0 + 0.1) {
        g.tube(F.p(hx + u0, yb + 0.86, z0 - 0.06), F.p(hx + u1, yb + 0.82, z0 - 0.06), 0.036, st.tc, 5);
        g.tube(F.p(hx + u0, yb + 0.42, z0 - 0.06), F.p(hx + u1, yb + 0.46, z0 - 0.06), 0.022, B.SEIL, 4);
      }
    }
  }
  // ---------- Tür, Kräuter, Besen ----------
  const tp = bo !== 'stelzen' && B.treppe(g, ctx, front, tu, 0.9, -0.02, 0.1, ctx.y0 + (bo === 'hut' ? 0 : yb - 0.12), st.lt, R(45));
  P.door(g, front, tu, R(30), { w: clamp(front.L * 0.6, 0.78, 0.95), h: Math.min(1.7, H - 0.52), paint: st.pt, frame: mat === 'feld' ? st.lt : st.tc, arch: true, stoneC: mat === 'feld' ? st.lt : st.tc, porch: 0, step: bo !== 'stelzen' && !tp });
  const v = R(31);
  if (bo === 'hut') {
    for (const k of [1, 9]) {
      const m = wallMap(f, Math.sin(((k - 0.5) / 10) * TAU) * (fw / 2 + 0.22), Math.cos(((k - 0.5) / 10) * TAU) * (fw / 2 + 0.22), Math.sin(((k + 0.5) / 10) * TAU) * (fw / 2 + 0.22), Math.cos(((k + 0.5) / 10) * TAU) * (fw / 2 + 0.22), 0);
      kraeuter(g, m, 0.05, m.L - 0.05, H - 0.18, 0, v);
    }
    B.haenger(g, front.at(tu + 0.62, H - 0.15, 0.32), 0.05, v, 3);
    besen(g, front, front.L + 0.1, v);
  } else {
    const l = front.L,
      s = tu < l / 2;
    kraeuter(g, front, s ? tu + 0.68 : 0.12, s ? l - 0.12 : tu - 0.68, H - 0.62, 0.15, v);
    B.haenger(g, front.at(s ? 0.14 : l - 0.14, H - 0.42, 0.22), 0.02, v, 3);
    if (l > 2.4) besen(g, front, tu + (s ? 0.75 : -0.8), v);
  }
  g.out.door = F.p(tu - front.L / 2, 0, b / 2 + 1);
  // ---------- Vor dem Haus ----------
  const hw = a / 2,
    hd = b / 2;
  if (v.is(0.85)) B.stell(g, ctx, F, sw * (hw * 0.62), hd + 1.15, v() * 6, (e) => kessel(g, e, v, v.p([hex(0x5fe06a), hex(0x5fe06a), hex(0xb06cff), hex(0x4ad8d0)])), 0.7);
  B.stell(g, ctx, F, -sw * (hw + 0.75), 0, Math.PI / 2, (e) => herbBed(g, e, clamp(b * 0.42, 1.1, 2.2), 0.9, v, st), 0.6);
  // schiefer Zaun, Kürbisse, Pilze
  for (let i = 0; i < 9; i++) {
    const t = i / 8,
      x = -sw * lerp(hw * 0.35, hw + 0.9, t);
    B.stell(g, ctx, F, x, hd + 0.95 + 0.2 * Math.sin(t * 4), v.r(-0.2, 0.2), (e) => {
      const m = boxMap(B.neig(e, v.r(-0.16, 0.16), v.r(-0.1, 0.1)));
      g.mk = M.wood;
      g.hx(m, -0.06, 0.06, -0.25, v.r(0.62, 0.95), -0.02, 0.02, vary(v, st.wc, 0.2));
      if (i < 8) for (const y of [0.25, 0.52]) g.hx(m, -0.14, 0.32, y, y + 0.05, -0.045, -0.02, vary(v, st.tc, 0.15));
      g.mk = M.box;
    }, 0.12);
  }
  for (let i = 0; i < 3; i++) B.stell(g, ctx, F, -sw * v.r(0.4, 1) * hw, hd + 0.5, 0, (e) => kuerbis(g, e, 0, 0, v.r(0.75, 1.5), v), 0.2);
  for (let i = 0; i < 5; i++) {
    const s = v.is(0.5) ? 1 : -1;
    B.stell(g, ctx, F, s * (hw + v.r(0.15, 0.6)), v.r(-1, 1) * hd, 0, (e) => {
      for (let j = 0; j < 3; j++) B.pilz(g, e, v.r(-0.2, 0.2), 0, v.r(-0.2, 0.2), v.r(0.9, 1.9), v.p([hex(0xc0392b), hex(0x8a5fb0), hex(0xb0673a)]), v);
    }, 0.15);
  }
  if (v.is(0.7)) B.stell(g, ctx, F, -sw * (hw + 0.7), hd * 0.8, v.r(-1, 1), (e) => {
    // Rabe auf einem krummen Pfahl mit Schild
    g.tube(e.p(0, -0.3, 0), e.p(0.07, 0.8, 0), 0.055, st.tc, 5);
    g.tube(e.p(0.07, 0.8, 0), e.p(-0.03, 1.5, 0), 0.045, st.tc, 5);
    g.hq(boxMap(e), -0.36, 0.3, -0.33, 0.34, 0.95, 1.2, 0.04, 0.08, st.wc);
    B.rabe(g, e.sub(-0.03, 1.49, 0, 0.6), v, 1.1);
  }, 0.3);
  g.out.top = ctx.y0 + top + 0.5;
  return g;
}
