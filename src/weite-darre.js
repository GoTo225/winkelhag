// Hopfendarre: Türme mit weißen, drehbaren Hauben an einer Scheune, daneben ein Hopfengarten an hohen Stangen
import { zelt, lean } from './build2.js';
import { leiter } from './werk-teile.js';
import { grund, waende, dach, kleinkram, laternenpfahl, beweglich, PAL, IRON, DARK, LEAF, OBEN, WEISS, GLUT, Frame, wallMap, rectSides, boxMap, roundMap, K, M, P, mini, WL, hex, vary, rng, lerp, clamp, TAU, mixc, hyp, bar, klotz } from './weite-teile.js';
export const DARRE = [['rund', 'Runder Turm'], ['zwilling', 'Zwei Türme'], ['eckig', 'Eckiger Turm'], ['reihe', 'Turmreihe'], ['allein', 'Hoher Turm']];
const DOLDE = hex(0xa9c05a),
  SACK = hex(0xc9b283);
// Weiße Haube: schiefer Kegel mit offener Seite und Windbrett, dreht sich nach dem Wind
function haube(g, ctx, f, y, s, r, ph) {
  const bau = (w, F) => {
    const n = 12,
      o = (a, v) => {
        // nach hinten geneigt, vorn offen
        const R = lerp(0.5, 0.1, v) * s;
        return F.p(Math.sin(a) * R, v * 1.55 * s, Math.cos(a) * R - v * 0.2 * s);
      },
      innen = F.p(0, 0.6 * s, -0.05);
    w.cyl(F, 0, -0.32 * s, 0, 0.46 * s, 0.5 * s, 0.34 * s, n, vary(r, WEISS, 0.03));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU,
        vorn = i === 0 || i === n - 1;
      if (!vorn) w.quad(o(a, 0), o(b, 0), o(b, 0.5), o(a, 0.5), vary(r, WEISS, 0.05), 0, innen);
      w.quad(o(a, vorn ? 0.72 : 0.5), o(b, vorn ? 0.72 : 0.5), o(b, 1), o(a, 1), vary(r, WEISS, 0.05), 0, innen);
    }
    // Dunkel in der Öffnung, Rahmen, Kappe
    w.quad(o(-0.52, 0), o(0.52, 0), o(0.52, 0.74), o(-0.52, 0.74), DARK, 0, F.p(0, 0.3 * s, -1), 0.3);
    for (const e of [-0.55, 0.55]) w.tube(o(e, 0), o(e, 0.74), 0.035 * s, WEISS, 4);
    w.sphere(F.p(0, 1.57 * s, -0.2 * s), 0.13 * s, 0.09 * s, 0.13 * s, WEISS, 0, 7, 4);
    // Windbrett nach vorn, daran ein Zeichen aus Blech
    klotz(w, F, 0, 0.05 * s, 0.85 * s, 0.045, 0.09, 1.0 * s, WEISS);
    w.hex8([[-0.02, 0.0, 1.05], [0.02, 0.0, 1.05], [0.02, 0.05, 1.5], [-0.02, 0.05, 1.5], [-0.02, 0.3, 1.05], [0.02, 0.3, 1.05], [0.02, 0.42, 1.5], [-0.02, 0.42, 1.5]].map((p) => F.p(p[0], p[1] * s, p[2] * s)), IRON);
  };
  beweglich(g, ctx, f.sub(0, y, 0, 0.65 - f.r), bau, (me, t) => (me.rotation.y = 0.65 + 0.75 * Math.sin(t * 0.11 + ph) + 0.16 * Math.sin(t * 0.53 + ph * 2) + 0.04 * Math.sin(t * 1.9)), 3 + ph);
}
// Ein Turm: art rund, eckig oder acht. Gibt die Höhe der Spitze zurück
function turm(A, ctx, f, Rk, H, art, r, ph, { tuer = false, bc, st }) {
  const { g, lo } = A,
    n = art === 'acht' ? 8 : 0,
    stein = st.stone ? st.sc : bc,
    dH = Rk * (art === 'eckig' ? 2.15 : 2.0) + 0.5,
    s = clamp(Rk * 0.78, 0.85, 1.4);
  if (art === 'eckig') {
    const S = rectSides(f, Rk, Rk, 0);
    S.forEach((m, i) => {
      if (lo) return g.hx(m, 0, m.L, -f.fall - 0.4, H, -0.2, 0, stein);
      P.mauer(g, m, m.L, -f.fall - 0.4, H, [], stein, r, { st: st.stone ? 0 : 1, row: 0.3, len: 0.55 });
      for (const [u, e] of [[0, 1], [m.L, -1]]) P.quoins(g, m, u, e, 0, H, st.lt, r, { w: [0.22, 0.34] });
      // Zierband und Schlitze
      g.hx(m, -0.08, m.L + 0.08, H - 0.22, H - 0.02, -0.05, 0.12, vary(r, st.lt, 0.08));
      if (i !== 2) P.win(g, m, m.L / 2, H * 0.55, 0.42, 0.62, r, { kind: 'arch', frame: st.lt });
    });
    if (lo) g.quad(f.p(-Rk, H, Rk), f.p(Rk, H, Rk), f.p(0, H + dH, 0), f.p(0, H + dH, 0), st.rc);
    zelt(g, f, Rk + 0.24, H - 0.04, dH, st, r, 1, 0.1);
  } else {
    const m = P.polyMap(f, Rk * 1.03, Rk * 0.96, H, 0, n);
    if (lo) g.cyl(f, 0, -f.fall - 0.4, 0, Rk, Rk, H + f.fall + 0.4, n || 12, stein);
    else {
      P.masonry(g, m, m.L, -f.fall - 0.4, H, stein, r, { row: st.stone ? 0.36 : 0.24, len: st.stone ? 0.6 : 0.46, seg: 0.7, tint: st.stone ? 1 : 0.35 });
      const k = P.polyMap(f, Rk, Rk, 1, 0, n),
        N = n * 2 || 14;
      for (let i = 0; i < N; i++) g.brick(k, (i / N) * k.L + 0.01, ((i + 1) / N) * k.L - 0.01, H - 0.2, H, -0.05, 0.12, P.stoneC(r, st.lt, 0.4));
      for (const a of [0.0, 0.33, 0.68]) if (!(tuer && !a && H < 3)) P.win(g, wallMap(f.sub(0, 0, 0, a * TAU + (n ? TAU / 16 : 0)), -0.5, Rk * 0.985 * (n ? 1 : 1), 0.5, Rk * 0.985, 0), 0.5, H * 0.6, 0.4, 0.6, r, { kind: 'arch', frame: st.lt });
    }
    P.coneRoof(g, f, H - 0.06, Rk * 1.17, dH, st.rk, st.rc, r, { poly: n, fl: 0.09 });
  }
  // Feuerloch unten, die Glut trocknet den Hopfen
  haube(g, ctx, f, H + dH - 0.42 * s, s, r, ph);
  if (!lo) g.out.smoke.push(f.p(0, H + dH + 0.9 * s, 0));
  return f.y + H + dH + 1.2 * s;
}
function feuerloch(g, m, u, r, st) {
  P.mkArch(0.7).ring(g, m, u, 0.42, 0.2, -0.05, 0.14, () => P.stoneC(r, st.lt, 0.5));
  g.hx(m, u - 0.35, u + 0.35, 0.02, 0.7, -0.02, 0.055, DARK);
  const p = m.at(u, 0.16, 0.12);
  for (let i = 0; i < 6; i++) g.leaf(m.at(u + r.r(-0.2, 0.2), 0.16 + r() * 0.22, 0.12), 0.2, OBEN, r.p([GLUT, hex(0xffb038), hex(0xff5a12)]), K.fire);
  g.out.fire.push([...p, 0]);
  g.out.lamps.push([p[0], p[2], 2.4, p[1] + 0.2]);
}
// Langer Hopfensack
function hopfensack(g, f, r, l = 1.7) {
  const c = vary(r, SACK, 0.1);
  g.cyl(f, 0, 0, 0, 0.24, 0.3, l * 0.3, 8, c, 0, false);
  g.cyl(f, 0, l * 0.3, 0, 0.3, 0.27, l * 0.55, 8, c, 0, false);
  g.cyl(f, 0, l * 0.85, 0, 0.27, 0.12, l * 0.12, 8, c);
  for (const x of [-0.12, 0.12]) g.sphere(f.p(x, l * 0.97, 0), 0.07, 0.09, 0.06, c, 0, 5, 4);
}
// Reihen hoher Stangen mit Seilen, daran windet sich der Hopfen hinauf
function hopfengarten(A, r, x0, x1, z0, z1) {
  const { g, F0, H, lo, d } = A,
    bx = x1 - x0,
    bz = z1 - z0;
  if (bx < 0.6 || bz < 0.6) return 0;
  const nx = Math.min(5, Math.max(1, Math.round(bx / 1.15))),
    nz = Math.min(5, Math.max(2, Math.round(bz / 1.5))),
    h = clamp(3.1 + Math.min(bx, bz) * 0.22, 3.2, 4.7),
    tc = PAL.timber[r.i(5)],
    voll = Math.min(1, 26 / (nx * nz)),
    K2 = [];
  for (let i = 0; i < nx; i++) {
    const x = lerp(x0, x1, nx > 1 ? 0.06 + (0.88 * i) / (nx - 1) : 0.5),
      kopf = [];
    for (let j = 0; j < nz; j++) {
      const z = lerp(z0 + 0.15, z1 - 0.15, j / (nz - 1)),
        y = H(x, z);
      if (y < WL + 0.1) {
        kopf.push(null);
        continue;
      }
      const e = j === 0 ? -0.35 : j === nz - 1 ? 0.35 : r.r(-0.05, 0.05),
        a = F0.p(x, y - 0.3, z),
        b = F0.p(x + r.r(-0.05, 0.05), y + h, z + e);
      g.tube(a, b, 0.055, vary(r, tc, 0.14), 6);
      kopf.push([b, a, x, z, y, e]);
      g.out.obst.push([a[0], a[2], 0.3]);
      if (lo) {
        g.cyl(new Frame(a[0], y, a[2]), 0, 0.4, 0, 0.32, 0.22, h - 0.5, 5, LEAF);
        continue;
      }
      // Ranke: Blätter um die Stange, oben dichter, dazwischen helle Dolden
      const n = Math.round((h / 0.12) * lerp(0.6, 1, voll)),
        ph = r() * 6;
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n,
          w = ph + k * 1.9,
          R = lerp(0.12, 0.34, Math.sin(t * Math.PI * 0.62)) * r.r(0.75, 1.15),
          p = [lerp(a[0], b[0], t) + Math.sin(w) * R, y + 0.12 + t * (h - 0.05), lerp(a[2], b[2], t) + Math.cos(w) * R];
        g.leaf(p, r.r(0.34, 0.5), [Math.sin(w) * 0.8, 0.5, Math.cos(w) * 0.8], vary(r, k % 3 ? hex(0x5d8a30) : hex(0x79a03c), 0.18));
        if (t > 0.35 && k % 2) g.leaf([p[0] + Math.sin(w) * 0.1, p[1] - 0.12, p[2] + Math.cos(w) * 0.1], 0.2, OBEN, vary(r, DOLDE, 0.12), K.cloth);
      }
    }
    // Draht oben von Stange zu Stange, daran hängen Ranken herunter
    for (let j = 0; j < nz - 1; j++) {
      const p = kopf[j]?.[0],
        q = kopf[j + 1]?.[0];
      if (!p || !q) continue;
      g.tube(p, q, 0.014, hex(0x8a7a5a), 3);
      if (lo) continue;
      const m = 5;
      for (let k = 1; k < m; k++) {
        const e = [0, 1, 2].map((v) => lerp(p[v], q[v], k / m)),
          l = r.r(0.25, 0.8);
        for (let v = 0; v < 3; v++) g.leaf([e[0], e[1] - (v * l) / 3, e[2]], r.r(0.26, 0.4), OBEN, vary(r, hex(0x6b9636), 0.18), K.cloth);
        if (k % 2) g.leaf([e[0], e[1] - l, e[2]], 0.2, OBEN, vary(r, DOLDE, 0.12), K.cloth);
      }
    }
    K2.push(kopf);
  }
  for (let i = 0; i < K2.length - 1; i++) for (const j of [0, nz - 1]) if (K2[i][j] && K2[i + 1][j]) g.tube(K2[i][j][0], K2[i + 1][j][0], 0.014, hex(0x8a7a5a), 3);
  // Abspannung nach außen
  for (const k of K2) for (const j of [0, nz - 1]) if (k[j]) {
    const [b, , x, z, , e] = k[j],
      s = Math.sign(e),
      zz = clamp(z + s * 0.9, -d / 2, d / 2);
    if (Math.abs(zz - z) > 0.3) g.tube(b, F0.p(x, H(x, zz), zz), 0.012, hex(0x8a7a5a), 3);
  }
  A.kahl((x0 + x1) / 2, (z0 + z1) / 2, bx, bz, 'rgb(90,150,0)');
  return Math.max(...K2.flat().map((k) => (k ? k[0][1] : 0)));
}
export function darre(it, ctx) {
  const A = grund(it, ctx, 742, ['ziegel', 'ziegel', 'schindel', 'schiefer']),
    { g, R, st, w, d, lo, pl } = A,
    q = R(1),
    r = R(20),
    bc = R(2).p(PAL.brick),
    neben = w > 6.4 && w > d * 0.72,
    gross = it.form === 'reihe' ? 8.4 : 9.5,
    sg = q.p([-1, 1]),
    // Haus und Garten teilen sich den Platz
    bw = neben ? clamp(w * 0.6, 4.2, gross) : Math.min(w, gross),
    bd = neben ? Math.min(d, 7) : clamp(d * 0.58, 3.4, 7),
    cx = neben ? sg * (w / 2 - bw / 2) : 0,
    cz = neben ? clamp(-d * 0.06, -(d - bd) / 2, 0) : d / 2 - bd / 2,
    mat = it.mat === 'fach' ? 'fach' : st.stone ? 'stein' : q.p(['ziegel', 'holz', 'fach']),
    h = 2.6 + (bw > 6 ? 0.35 : 0);
  let form = it.form || R(3).p(['rund', 'zwilling', 'eckig', 'reihe', 'allein']);
  if (form === 'zwilling' && bw < 6) form = 'rund';
  if (form === 'reihe' && bw < 5.4) form = 'eckig';
  if (form === 'rund' && bw < 4.6) form = 'allein';
  let y1 = 0,
    tm = null;
  const o = { bc, st },
    scheune = (x, z, a, b, { quer = false, tu = null, seite = 0, frei = [[], [], [], []], hh = h } = {}) => {
      const f = A.haus(x, z, a, b),
        u = tu ?? a / 2,
        F2 = frei.map((l) => [...l]);
      F2[seite].push([u, 1.6]);
      const S = waende(g, f, a, b, hh, st, R, { mat, fen: 0.65, frei: F2, laden: st.shut ? st.pt : null, hit: ctx.hit });
      const df = quer ? f.sub(0, 0, 0, Math.PI / 2) : f,
        RF = dach(g, df, quer ? b : a, quer ? a : b, hh, st, R, { p: b < 3.4 && a > 6 ? 1 : 1.12, hip: q.p([0, 0, 0.5]), gable: q.p([0, 2, 3]), mat: mat === 'holz' ? 'holz' : 'putz', pc: mat === 'holz' ? st.wc : mat === 'stein' ? st.sc : mat === 'ziegel' ? bc : st.pc });
      A.platz(f, a, b);
      pl.eck(x - a / 2 - 0.35, x + a / 2 + 0.35, z - b / 2 - 0.35, z + b / 2 + 1);
      A.tuer(S[seite], u, r, { w: 1.3, h: 2.05, arch: mat !== 'holz' && mat !== 'fach' });
      if (!lo) P.lantern(g, S[seite], clamp(u + 1.05, 0.2, S[seite].L - 0.15), 1.5, r);
      y1 = Math.max(y1, f.y + RF.ridge);
      return { f, S, RF, df };
    },
    kran = (df, l, ridge) => {
      // Ladebalken mit Hopfensack am Giebel
      if (lo) return;
      const X = l / 2,
        p = df.p(X + 0.95, ridge - 0.75, 0);
      klotz(g, df, X + 0.4, ridge - 0.72, 0, 1.3, 0.13, 0.13, vary(r, st.tc, 0.1));
      const e = new Frame(p[0], p[1] - 2.0, p[2], df.r),
        i = g.P.length / 3;
      g.tube([p[0], p[1], p[2]], e.p(0, 1.55, 0), 0.016, SACK, 4);
      if (e.y > ctx.h(p[0], p[2]) + 0.4) hopfensack(g, e, r, 1.5);
      return i;
    },
    stell = (x, z, Rk, art, H, ph, extra = {}) => {
      const f = A.haus(x, z, Rk * 2, Rk * 2, { stein: false, ueber: 0.12 });
      pl.eck(x - Rk - 0.25, x + Rk + 0.25, z - Rk - 0.25, z + Rk + 0.6);
      y1 = Math.max(y1, turm(A, ctx, f, Rk, H, art, r, ph, { ...o, ...extra }));
      return f;
    };
  if (form === 'allein') {
    const Rk = clamp(Math.min(bw, bd) * 0.3, 1.15, 1.9),
      H = 4.3 + Rk * 0.9,
      art = R(4).p(['acht', 'rund', 'acht']),
      x = cx + sg * Math.min(bw / 2 - Rk - 0.3, 0.8),
      z = cz - bd / 2 + Rk + 0.4,
      f = stell(x, z, Rk, art, H, 1, { tuer: true });
    A.platz(f, Rk * 2, Rk * 2);
    tm = wallMap(f.sub(0, 0, 0, 0), -0.8, Rk * (art === 'acht' ? 0.985 : 0.99), 0.8, Rk * (art === 'acht' ? 0.985 : 0.99), 0);
    A.tuer(tm, 0.8, r, { w: 0.95, h: 1.9 });
    // Anbau mit Pultdach auf der freien Seite
    const la = clamp(bw - Rk * 2 - 0.9, 0, 3.4);
    if (la > 1.1) {
      const lx = x - sg * (Rk + la / 2 - 0.25),
        b = Math.min(Rk * 1.7, bd - 0.6),
        e = A.haus(lx, z, la, b),
        S = waende(g, e, la, b, 1.95, st, R, { mat: 'holz', fen: 0.7, nur: sg > 0 ? [1, 0, 1, 1] : [1, 1, 1, 0] }),
        m = wallMap(e, (sg * la) / 2, (-sg * b) / 2, (sg * la) / 2, (sg * b) / 2, 0),
        mm = { at: (u, v, k) => m.at(u, v, -k) };
      pl.eck(lx - la / 2 - 0.3, lx + la / 2 + 0.3, z - b / 2 - 0.3, z + b / 2 + 0.6);
      // Dach fällt vom Turm nach außen
      const M2 = { L: b, at: (u, v, k) => e.p(sg * (la / 2 - k), v, sg * (b / 2 - u)) };
      if (lo) g.quad(M2.at(0, 3.1, 0), M2.at(b, 3.1, 0), M2.at(b, 1.9, la), M2.at(0, 1.9, la), st.rc);
      else {
        lean(g, sg > 0 ? { at: (u, v, k) => e.p(la / 2 - k, v, b / 2 - (b - u)) } : { at: (u, v, k) => e.p(-la / 2 + k, v, b / 2 - u) }, -0.25, b + 0.25, 3.15, 1.86, la + 0.4, st, r);
        for (const s of [0, 2]) {
          const w2 = S[s],
            hoch = (u) => lerp(1.93, 2.98, (s === 0) === sg > 0 ? u / la : 1 - u / la);
          g.quad(w2.at(0, 1.93, 0), w2.at(la, 1.93, 0), w2.at(la, hoch(la), 0), w2.at(0, hoch(0), 0), st.wc, 0, e.p(0, 1, 0));
        }
        feuerloch(g, S[0], la / 2, r, st);
      }
    } else if (!lo) feuerloch(g, wallMap(f.sub(0, 0, 0, sg * -1.35), -0.6, Rk, 0.6, Rk, 0), 0.6, r, st);
    // Außentreppe als Leiter zur Luke, Sack am Balken
    if (!lo) {
      const lf = f.sub(0, 0, 0, sg * 0.75),
        lm = wallMap(lf, -0.6, Rk * 0.99, 0.6, Rk * 0.99, 0);
      P.door(g, lm, 0.6, r, { w: 0.75, h: 1.25, v: H * 0.55, arch: false, step: false, paint: st.wc, frame: st.tc });
      const p = lm.at(0.6, 0, 1.15);
      leiter(g, [p[0], ctx.h(p[0], p[2]), p[2]], lm.at(0.6, H * 0.55, 0.16), r, 0.45);
      klotz(g, lf, 0, H * 0.55 + 1.5, Rk + 0.35, 0.12, 0.12, 1.0, vary(r, st.tc, 0.1));
    }
  } else if (form === 'rund' || form === 'eckig') {
    const Rk = clamp(Math.min(bw * 0.24, bd * 0.36), 0.95, 1.85),
      a = bw - Rk * 2 + 0.1,
      b = clamp(bd * 0.72, 2.7, 5.4),
      ts = form === 'eckig' ? -1 : R(4).p([-1, 1]),
      H = h + 0.7 + Rk * 0.4,
      quer = form === 'eckig',
      x = cx - (ts * (bw - a)) / 2,
      z = cz - bd / 2 + b / 2 + 0.3;
    const E = scheune(x, z, a, b, { quer, tu: a / 2 });
    kran(E.df, quer ? -b : a * -ts, E.RF.ridge);
    const tx = cx + ts * (bw / 2 - Rk),
      tz = z + clamp((bd - b) / 2 - 0.2, 0, 1.1),
      f = stell(tx, tz, Rk, form === 'rund' ? 'rund' : 'eckig', H, 2);
    if (!lo) feuerloch(g, wallMap(f, -0.6, Rk * 1.0, 0.6, Rk * 1.0, 0), 0.6, r, st);
  } else if (form === 'zwilling') {
    // Zwei Türme rahmen die Scheune
    const Rk = clamp(Math.min(bw * 0.165, bd * 0.32), 0.95, 1.6),
      a = bw - Rk * 4 + 0.4,
      b = clamp(bd * 0.7, 2.7, 5),
      z = cz - bd / 2 + b / 2 + 0.3,
      art = R(4).p(['rund', 'rund', 'acht']);
    scheune(cx, z, a, b, { quer: true });
    for (const e of [-1, 1]) {
      const f = stell(cx + e * (bw / 2 - Rk), z + 0.25, Rk, art, h + 0.6 + (e > 0 ? 0.35 : 0), 2 + e);
      if (!lo && e > 0) feuerloch(g, wallMap(f, -0.6, Rk * 1.0, 0.6, Rk * 1.0, 0), 0.6, r, st);
    }
  } else {
    // Reihe eckiger Türme vor einer langen Scheune
    const n = bw > 7.8 && bd > 3.6 ? 3 : 2,
      Rk = clamp(Math.min((bw - 2.1) / n / 2.12, bd * 0.24), 0.8, 1.45),
      b = clamp(bd - Rk * 2 - 0.7, 1.7, 4.2),
      z = cz - bd / 2 + b / 2 + 0.25,
      a = bw - 0.3,
      ts = neben ? sg : q.p([-1, 1]),
      tu = a / 2 - ts * (a / 2 - 0.95);
    scheune(cx, z, a, b, { tu, frei: [[[a / 2 + ts * 0.9, a - 1.9]], [], [], []], hh: h - 0.1 });
    for (let i = 0; i < n; i++) {
      const f = stell(cx + ts * (a / 2 - Rk - i * Rk * 2.12), z + b / 2 + Rk - 0.1, Rk, 'eckig', h + 0.95 + (i % 2) * 0.45, i + 1);
      if (!lo) feuerloch(g, wallMap(f, -0.6, Rk, 0.6, Rk, 0), 0.6, r, st);
    }
  }
  // Hopfengarten auf dem Rest
  const gr = R(30);
  let hy;
  if (neben) {
    const x0 = -sg * (w / 2 - 0.35),
      x1 = cx - sg * (bw / 2 + 0.75);
    hy = hopfengarten(A, gr, Math.min(x0, x1), Math.max(x0, x1), -d / 2 + 0.5, d / 2 - 0.5);
    pl.eck(Math.min(x0, x1) - 0.4, Math.max(x0, x1) + 0.3, -d / 2, d / 2);
  } else {
    const z1 = cz - bd / 2 - 0.35;
    hy = z1 + d / 2 > 1.2 ? hopfengarten(A, gr, -w / 2 + 0.4, w / 2 - 0.4, -d / 2 + (d < 7 ? 0.25 : 0.5), z1 - (d < 7 ? 0.1 : 0.5)) : 0;
    pl.eck(-w / 2, w / 2, -d / 2, z1);
  }
  if (!lo) {
    // Säcke, Körbe voller Dolden, Karren
    const k = R(40),
      n = clamp(Math.round(bw * bd * 0.09), 1, 6);
    for (let i = 0; i < n; i++) A.stell(k, 0.42, 0.42, (f) => {
      if (i % 2) {
        g.cyl(f, 0, 0, 0, 0.3, 0.4, 0.42, 10, vary(k, hex(0xb98d50), 0.12));
        for (let j = 0; j < 22; j++) g.sphere(f.p(Math.sin(j * 2.4) * 0.33 * Math.sqrt(j / 22), 0.46 + 0.1 * (1 - j / 22), Math.cos(j * 2.4) * 0.33 * Math.sqrt(j / 22)), 0.07, 0.06, 0.07, vary(k, DOLDE, 0.16), 0, 4, 3);
      } else hopfensack(g, f, k, k.r(1.3, 1.8));
    });
    kleinkram(A, g, k, clamp(Math.round(bw * bd * 0.05), 1, 4), ['barrel', 'crate', 'bench', 'sack']);
  }
  const p = g.out.door;
  A.pfad([[(p[0] - A.F0.x) * A.F0.c - (p[2] - A.F0.z) * A.F0.s, (p[0] - A.F0.x) * A.F0.s + (p[2] - A.F0.z) * A.F0.c], [cx, d / 2 + 0.2]], 1.1);
  g.out.top = Math.max(y1, hy || 0);
  return g;
}
