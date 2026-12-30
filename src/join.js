// Verbundene Häuser: Baupläne, wer an wen anschließt und welche Teile im Nachbarn verschwinden.
// Ein Haus wächst bis zu 1,2 m auf seinen Nachbarn zu (P.gx, P.gz), so entstehen geschlossene Zeilen.
import { Frame } from './geo.js';
import { rng, hyp, hex, mixc, sample, clamp, kenn } from './util.js';
import { PAL } from './parts.js';
import { dachform } from './dach.js';
import { podest } from './fort-verbund.js';
import { teile } from './fluegel.js';
const pick = (it, k, l, r) => (it[k] ? l[(it[k] - 1) % l.length] : r.p(l));
const WEDGE = 4.8,
  REACH = 1.25,
  MINP = 0.62;
// Aussehen eines Hauses aus Zufallszahl und Wünschen. it.ls = [seed, Spielart]: die Spielart, die sich am besten von
// den Nachbarn abhebt. Sie wird einmal gewählt (stamp) und bleibt, auch wenn Nachbarn kommen oder gehen.
export function look(it, v = it.ls?.[0] === it.seed ? it.ls[1] : 0) {
  const barn = it.t === 'barn',
    n = barn ? 1 : it.h,
    sd = (it.seed + v * 104729) | 0,
    R = (...a) => rng(sd, ...a),
    r = R(1);
  const mat = it.mat || (barn ? r.p(['holz', 'holz', 'stein']) : r.p(['fach', 'fach', 'fach', 'fach', 'stein', 'stein', 'putz', 'putz', 'putz', 'holz']));
  r();
  const gm = barn
    ? mat
    : mat === 'stein'
      ? 'stein'
      : mat === 'fach'
        ? r.p(['stein', 'stein', 'fach', 'fach', 'putz'])
        : mat === 'putz'
          ? r.p(['stein', 'putz', 'putz'])
          : r.p(['stein', 'holz']);
  const rk =
    it.roof ||
    (barn
      ? r.p(['stroh', 'ziegel', 'schindel'])
      : r.p(n > 2 ? ['ziegel', 'ziegel', 'schiefer', 'schindel', 'schindel'] : ['ziegel', 'ziegel', 'schiefer', 'schiefer', 'stroh', 'schindel', 'schiefer']));
  const q = R(40),
    fach = mat === 'fach',
    T = R(4),
    W = R(70),
    B = R(8),
    tk = T.p(TIMP),
    // Gefach: 0 Putz, 1 bis 5 Ziegel im Verband (siehe geo.js), 6 Bruchstein
    inf = fach ? W.p([0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 3, 5, 6]) : 0,
    // Mauer: 0 Bruchstein, 1 Quader, 2 Feldsteine, 3 Ziegel, 4 Ziegel mit Steinlagen
    st = barn ? W.p([0, 2]) : W.p([0, 0, 1, 2, 2, 3, 4]),
    bc = W.p(PAL.brick),
    s = {
      mat,
      gm,
      rk,
      pc: it.wc ? pick(it, 'wc', PAL.plaster, R(2)) : R(2).p(fach ? WFACH : WPUTZ),
      rc: it.rc ? pick(it, 'rc', PAL[rk], R(3)) : R(3).p([...PAL[rk], ...(MORE[rk] || [])]),
      tc: TIM[tk],
      tk,
      sc: R(5).p(STONE),
      wc: R(6).p(WOODC),
      pt: PAL.paint[R(7).i(7)],
      bs: B.i(12), // Muster der geschlossenen Felder
      bu: 0, // dasselbe oben
      bl: B.p([0, 0, 1, 2, 3, 4, 5, 6, 7]), // Muster unter den Fenstern
      tw: B.p([0.14, 0.16, 0.17, 0.19, 0.22]),
      inf,
      st,
      bc,
      rim: fach && !inf && W.is(0.5) ? W.p([1, 1, 2]) : 0, // gemalter Begleitstrich in den Gefachen
      orn: 0,
      band: W.p([0, 0, 0, 1, 2, 3, 4, 5, 6]), // geschnitzte oder gemalte Balken zwischen den Stockwerken
      two: W.is(0.35), // Erdgeschoss in eigenem Ton
      sur: W.p([0, 0, 1, 2]), // Putzhaus: gemalte Fensterrahmen, Eckquader
      clad: W.p([0, 0, 0, 1, 2, 3]), // Giebel verkleidet: Bretter, Schindeln, Schiefer
      jk: W.i(4), // Balkenköpfe
      jet: mat === 'fach' || mat === 'putz' ? R(9).p([0, 0.32, 0.42, 0.5]) : 0,
      shut: R(10).is(0.55),
      sf: R(12).p([0, 0, 1, 1, 2, 3, 4, 4, 5, 6, 7, 7, 7]), // Form der Läden
      box: R(11).is(0.5),
      wt: R(49).i(6), // Fenster: 0 normal, 1 Paare, 2 Bänder, 3 hoch, 4 klein, 5 gemischt
      ld: R(51).i(6),
      fh: barn ? 3.4 : W.p([2.46, 2.52, 2.6, 2.7]),
      fg: barn ? 0 : W.p([0.06, 0.15, 0.3]),
      rs: R(13).i(5), // Form der Ziegel
      rp: R(14).p([0, 0, 0, 1, 2, 3, 4]), // Muster im Dach
      js: it.seed,
      mid: fach && gm === 'stein' && n > 2 && R(64).is(0.5), // unten Stein, darüber Ziegel, oben Fachwerk
    };
  s.bu = B.is(0.4) ? B.i(12) : s.bs;
  s.fc = B.p([null, null, null, PAL.plaster[3], PAL.wood[2], mixc(s.pt, s.tc, 0.4)]); // Farbe der Fensterrahmen
  if (inf && inf < 6) s.tc = TIM[(s.tk = W.p([0, 2, 5, 7, 7, 5]))]; // Ziegel brauchen dunkles oder silbernes Holz
  if (fach && !inf) s.orn = W.p([0, 0, 0, 0, 1, 1, 2, 3, 4, 5, 6]);
  if (inf) s.tw = Math.max(s.tw, 0.19);
  s.to = inf ? 0.13 : 0.1; // so weit steht das Holz vor dem Gefach
  if (s.jet && Math.min(it.w, it.d) < 4.7) s.jet = 0.32; // kleine Häuser kragen wenig aus
  if (s.jet && it.h > 2 && rng(s.js, 25).is(0.4)) s.jet = Math.min(s.jet, 0.34); // zwei Auskragungen übereinander
  s.p = it.pitch || (barn ? q.r(0.85, 1.05) : rk === 'stroh' ? q.r(1.1, 1.4) : q.r(0.95, 1.5));
  s.hip = it.hip != null ? it.hip : q.p([0, 0, 0, 0.5, 0.5, 1]);
  s.sag = q.is(0.6) ? q.r(0.05, 0.22) : 0;
  // Dachform: Durchhang, Wellen, Aufschiebling an der Traufe, First aus der Mitte
  const df = R(63);
  s.sag = Math.max(s.sag, 0.1) * df.r(1.1, 1.8);
  s.wob = df.p([0.1, 0.15, 0.19, 0.23]);
  s.kick = rk !== 'stroh' && df.is(0.42) ? df.r(0.14, 0.32) : 0;
  s.dz = df.is(0.5) ? df.p([-1, 1]) * df.r(0.06, 0.17) : 0;
  s.q = q;
  const t = R(62);
  s.gab = s.hip ? 0 : fach ? t.p([0, 2, 2, 3, 4, 5, 5]) : barn || mat === 'holz' ? t.p([0, 3, 3, 4, 5]) : rk === 'stroh' ? t.p([0, 3]) : t.p([1, 1, 6, 6, 0, 4]);
  return s;
}
// Farben, die nur der Zufall nimmt. Die Felder in der Auswahl bleiben PAL.
const TIM = [...PAL.timber, hex(0x7c7466), hex(0x6a2f26), hex(0x2c2826), hex(0x8f6a35), hex(0x4a5a52)],
  TIMP = [0, 0, 1, 1, 2, 2, 3, 4, 5, 5, 6, 7, 7, 8, 9],
  P0 = PAL.plaster,
  LIME = [P0[0], P0[3], P0[7], hex(0xe6d3a6), hex(0xefe3cf), hex(0xddd8c8), hex(0xe9c9a4)],
  CALM = [P0[1], P0[4], P0[5], hex(0xd9b38c), hex(0xc9cdb4), hex(0xd8b3a0), hex(0xc8c2ae)],
  BOLD = [P0[2], P0[6], hex(0xc9a24e), hex(0x9db0a0), hex(0xb9705a), hex(0x8fa3b0)],
  WFACH = [...LIME, ...LIME, ...LIME, ...CALM, ...CALM, ...BOLD],
  WPUTZ = [...LIME, ...CALM, ...CALM, ...BOLD],
  STONE = [...PAL.stone, hex(0xa99a86), hex(0x8d8f8c), hex(0xc0ab88), hex(0x9c8f7c)],
  WOODC = [...PAL.wood, hex(0x6d6a62), hex(0x7a4438), hex(0x5d6b5c)],
  MORE = {
    ziegel: [hex(0xb0634a), hex(0x94493a), hex(0x8f6552)],
    schiefer: [hex(0x55606b), hex(0x6d7478), hex(0x53636a)],
    schindel: [hex(0x7f7a70), hex(0x86694c), hex(0x5f5a52)],
  };
const sq = (c) => c.map((x) => Math.sqrt(Math.max(0, x))),
  far = (a, b) => {
    const [p, q] = [sq(a), sq(b)];
    return hyp(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  },
  near = (a, b, t) => clamp(1 - far(a, b) / t),
  sat = (c) => {
    const p = sq(c);
    return Math.max(...p) - Math.min(...p);
  },
  // was man von weitem als Wandfarbe sieht
  skin = (s) => (s.mat === 'stein' ? (s.st > 2 ? s.bc : s.sc) : s.mat === 'holz' ? s.wc : s.inf ? (s.inf > 5 ? s.sc : s.bc) : s.pc);
function like(a, b, x, y) {
  const m = a.mat === b.mat,
    fach = m && a.mat === 'fach';
  let k = 0.26 * near(skin(a), skin(b), 0.3) + 0.16 * near(a.rc, b.rc, 0.2) * (a.rk === b.rk ? 1 : 0.7);
  k += m ? (fach ? 0.05 + 0.08 * (a.bs === b.bs) + 0.05 * (a.bl === b.bl) + 0.08 * near(a.tc, b.tc, 0.12) + 0.04 * (a.inf === b.inf) : 0.12 + (a.mat === 'stein' ? 0.12 * (a.st === b.st) : 0.08 * (a.sur === b.sur))) : 0;
  k += 0.07 * (a.gab === b.gab && a.hip === b.hip) + 0.03 * (Math.abs(a.p - b.p) < 0.12);
  k += 0.06 * (a.wt === b.wt) + 0.03 * (a.ld === b.ld) + 0.04 * (a.shut && b.shut ? near(a.pt, b.pt, 0.15) : +(a.shut === b.shut) * 0.4);
  k += a.gm === b.gm ? 0.05 + (a.gm === 'stein' ? 0.04 * (a.st === b.st) : 0) : 0;
  k += 0.03 * (Math.abs(a.fh - b.fh) < 0.05) + 0.03 * (x.h === y.h);
  return clamp(k * 1.04);
}
// Wie ähnlich sind sich zwei Häuser? 0 = deutlich verschieden, 1 = Geschwister. it.ls zählt mit, wenn es gesetzt ist.
export const kin = (a, b) => (a.t !== b.t ? 0 : like(look(a), look(b), a, b));
// Neue Häuser suchen sich einmal eine Spielart, die zu den schon stehenden Nachbarn passt und sich doch abhebt
export function stamp(items) {
  const H = items.filter((i) => (i.t === 'house' || i.t === 'barn') && i.w),
    ok = (i) => i.ls?.[0] === i.seed;
  if (H.every(ok)) return;
  const L = new Map(),
    lk = (i) => L.get(i) ?? (L.set(i, look(i)), L.get(i)),
    rad = (i) => hyp(i.w, i.d) / 2;
  for (const it of H.filter((i) => !ok(i)).sort((a, b) => a.id - b.id)) {
    const nb = H.filter((o) => ok(o) && hyp(o.x - it.x, o.z - it.z) < rad(o) + rad(it) + 7)
      .map((o) => ({ o, d: hyp(o.x - it.x, o.z - it.z) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 4);
    let best = null;
    for (let v = 0; v < (nb.length ? 36 : 1); v++) {
      const s = look(it, v);
      let c = v * 0.0012,
        m = 0;
      nb.forEach(({ o, d }) => {
        const e = lk(o),
          w = d < (Math.min(o.w, o.d) + Math.min(it.w, it.d)) * 0.5 + 2.2 ? 1 : 0.55,
          k = w * like(s, e, it, o);
        m = Math.max(m, k);
        // nie zwei kräftige Farben nebeneinander
        c += k * 0.25 + (w === 1 ? 1.5 * Math.max(0, sat(skin(s)) + sat(skin(e)) - 0.42) : 0);
      });
      c += m;
      if (!best || c < best.c) best = { c, v, s };
    }
    it.ls = [it.seed, best.v];
    L.set(it, best.s);
  }
}
// Ein Flügel, der im rechten Winkel oder tief im älteren Haus steckt, gehört zu ihm und sieht aus wie er.
// Schräg überlappende Ecken gibt es dagegen in jeder gebogenen Häuserzeile.
const wing = (p, o, d) => d > 2 || (d > 0.35 && Math.abs(Math.sin(2 * (p.f.r - o.f.r))) < 0.06);
function inherit(it, s, o, po) {
  if (!it.mat && po.t === it.t) {
    s.mat = o.mat;
    s.gm = o.gm;
  }
  if (!it.wc) s.pc = o.pc;
  if (!it.roof) {
    s.rk = o.rk;
    s.rc = it.rc ? PAL[o.rk][(it.rc - 1) % PAL[o.rk].length] : o.rc;
  } else if (!it.rc && it.roof === o.rk) s.rc = o.rc;
  for (const k of ['tc', 'tk', 'sc', 'wc', 'pt', 'bs', 'bu', 'bl', 'tw', 'inf', 'st', 'bc', 'rim', 'orn', 'band', 'two', 'sur', 'jk', 'shut', 'sf', 'fc', 'box', 'fh', 'fg', 'rs', 'ld', 'js', 'mid', 'to']) s[k] = o[k];
  s.jet = s.mat === 'fach' || s.mat === 'putz' ? o.jet : 0;
  if (!it.pitch) s.p = o.p;
}
// Maße: Stockwerke, Traufe, First
function plan(it, s, y0, flip = false) {
  const swap = it.d > it.w !== flip,
    L = swap ? it.d : it.w,
    D = swap ? it.w : it.d,
    barn = it.t === 'barn',
    n = barn ? 1 : it.h,
    fh = s.fh,
    lv = [],
    more = rng(s.js, 25).is(0.4);
  let y = 0,
    hw = L / 2,
    hd = D / 2;
  for (let k = 0; k < n; k++) {
    const h = k ? fh : fh + s.fg;
    lv.push({ y, h, hw, hd });
    y += h;
    if (k < n - 1 && s.jet && (k === 0 || more)) {
      hw += s.jet;
      hd += s.jet;
    }
  }
  const st = s.rk === 'stroh',
    P = { it, s, swap, L, D, barn, n, fh, lv, y0, eave: y, hw, hd, ov: st ? 0.6 : 0.45, ox: (s.gab === 1 || s.gab === 6) && !st ? 0.03 : st ? 0.45 : 0.38 };
  P.f = new Frame(it.x, y0, it.z, (it.rot || 0) + (swap ? Math.PI / 2 : 0));
  P.hips = [s.hip, s.hip];
  P.gx = [0, 0]; // Wachstum an den Giebelseiten (+x, -x), ab Erdgeschosswand
  P.gz = [0, 0]; // an den Traufseiten (+z, -z)
  P.ext = [0, 0];
  P.rel = [];
  P.close = [];
  P.side = [];
  P.tight = [0, 0, 0, 0]; // +x, -x, +z, -z: Wand an Wand, dort kragt nichts aus
  P.setP = (p) => {
    P.p = p;
    P.W = P.hd + P.ov;
    P.H = p * P.W;
    P.up = 0.13 * p; // Luft über der Außenkante der Mauerkrone
    P.ye = P.eave + P.up - p * P.ov + 0.05 + (st ? 0 : 0.045 * P.H * Math.sin((Math.PI * P.ov) / P.W));
    P.ridge = P.ye + P.H;
    P.F = null;
  };
  // An- und Schleppdächer brauchen ein gerades, mittiges Dach
  P.form = () =>
    (P.F ??= dachform({
      W: P.W,
      H: P.H,
      X: P.hw + P.ox,
      ov: P.ov,
      sag: s.sag * Math.min(1, L / 8),
      wob: s.wob * (barn ? 1.2 : 1),
      kick: P.gz[0] || P.gz[1] || P.side.length || P.ruhig ? 0 : s.kick,
      dz: P.gz[0] || P.gz[1] || P.side.length || P.ruhig || [1, 2, 6].includes(s.gab) ? 0 : s.dz * P.W,
      seed: it.seed,
    }));
  P.setP(s.p);
  return P;
}
export const loc = (P, x, z) => {
  const f = P.f,
    a = x - f.x,
    b = z - f.z;
  return [a * f.c - b * f.s, a * f.s + b * f.c];
};
export const hipE = (P, h) => (h === 1 ? P.W * 0.85 : P.W * 0.42);
export const APR = 0.5;
// Dach- und Außenkante auf einer Seite, i: 0 = plus, 1 = minus
export const endX = (P, i) => Math.max(P.hw, P.L / 2 + P.gx[i]);
export const endZ = (P, i) => Math.max(P.hd, P.D / 2 + P.gz[i]);
// Dachhöhe (Welt) über einem Punkt in Hauskoordinaten
export function roofY(P, lx, lz) {
  if (P.box) return P.y0 + P.eave;
  const i = lz > 0 ? 0 : 1;
  if (P.gz[i] && Math.abs(lz) > P.hd) return P.y0 + P.eave + 0.05 - (Math.abs(lz) - P.hd) * APR;
  const F = P.form();
  let [t, zz] = F.tz(lz);
  const j = lx > 0 ? 0 : 1,
    h = P.hips[j];
  if (h) {
    const th = h === 1 ? 0 : 0.58,
      e = th + ((1 - th) * (endX(P, j) + P.ox - Math.abs(lx))) / hipE(P, h);
    if (e < t) {
      t = e;
      zz = clamp((lz - F.dz * t) / (P.W * (1 - t) || 1), -1, 1);
    }
  }
  if (t < 0) return -1e9;
  return P.y0 + P.ye + P.H * t - (P.s.rk === 'stroh' ? 0 : 0.045 * P.H * Math.sin(Math.PI * t)) + F.dy(lx, t, zz);
}
function within(P, lx, lz, y, m, d) {
  if (P.r) return hyp(lx, lz) < P.r + m && y + d < P.y0 + P.eave;
  const l = y - P.y0 < P.lv[0].h + 0.06 ? P.lv[0] : P.lv[P.lv.length - 1],
    ex = P.gx[lx > 0 ? 0 : 1],
    ez = P.gz[lz > 0 ? 0 : 1];
  if (Math.abs(lx) > (P.tight?.[lx > 0 ? 0 : 1] ? P.L / 2 : Math.max(l.hw, ex && P.L / 2 + ex)) + m || Math.abs(lz) > (P.tight?.[lz > 0 ? 2 : 3] ? P.D / 2 : Math.max(l.hd, ez && P.D / 2 + ez)) + m) return false;
  return y + d < roofY(P, lx, lz);
}
// Liegt ein Punkt im Haus? m = Rand nach außen, d = Tiefe unter dem Dach
export function solid(P, x, y, z, m = 0, d = 0) {
  const [lx, lz] = loc(P, x, z);
  return within(P, lx, lz, y, m, d);
}
// Eindringtiefe zweier Rechtecke (negativ: Abstand)
function depth(a, b) {
  let m = 1e9;
  const dx = b.f.x - a.f.x,
    dz = b.f.z - a.f.z;
  for (const f of [a.f, b.f])
    for (const [ux, uz] of [
      [f.c, -f.s],
      [f.s, f.c],
    ]) {
      const e = (P) => (P.r ? P.r : Math.abs(ux * P.f.c - uz * P.f.s) * (P.L / 2) + Math.abs(ux * P.f.s + uz * P.f.c) * (P.D / 2));
      m = Math.min(m, e(a) + e(b) - Math.abs(dx * ux + dz * uz));
    }
  return m;
}
// Welche Giebelenden von A stecken in B (samt Wachstum)?
const ends = (A, B) =>
  [0, 1].filter((i) => {
    const q = A.f.p((i ? -1 : 1) * (A.L / 2 + (A.gx[i] ? A.gx[i] + 0.05 : 0)), 0, 0),
      [x, z] = loc(B, q[0], q[2]);
    return Math.abs(x) < B.L / 2 && Math.abs(z) < B.D / 2;
  });
// Abstand von einer Wandstelle zum Nachbarn in Richtung n; nur wenn dessen Wand gegenüber liegt
function gapTo(O, x, z, nx, nz) {
  if (O.line) {
    let b = 9;
    for (const q of O.line) {
      const dx = q.x - x,
        dz = q.z - z,
        t = dx * nx + dz * nz;
      if (t > -0.6 && Math.abs(dx * nz - dz * nx) < 0.4) b = Math.min(b, t - O.T);
    }
    return b;
  }
  const [px, pz] = loc(O, x, z),
    vx = nx * O.f.c - nz * O.f.s,
    vz = nx * O.f.s + nz * O.f.c;
  if (O.r) {
    const b = px * vx + pz * vz,
      c = px * px + pz * pz - O.r * O.r,
      q = b * b - c;
    return q > O.r * O.r * 0.3 ? -b - Math.sqrt(q) + 0.12 : 9;
  }
  let t0 = -1e9,
    t1 = 1e9,
    dot = 0;
  for (const [p, v, h] of [
    [px, vx, O.L / 2],
    [pz, vz, O.D / 2],
  ]) {
    if (Math.abs(v) < 1e-5) {
      if (Math.abs(p) > h) return 9;
      continue;
    }
    const a = (-h * Math.sign(v) - p) / v,
      b = (h * Math.sign(v) - p) / v;
    if (a > t0) {
      t0 = a;
      dot = Math.abs(v);
    }
    t1 = Math.min(t1, b);
  }
  return t1 > t0 && dot > 0.8 ? t0 : 9;
}
// Lücke zum Nachbarn schließen: A wächst auf der zugewandten Seite
function grow(A, O) {
  let done = false;
  for (let s = 0; s < 4; s++) {
    const gz = s < 2,
      i = s % 2,
      e = i ? -1 : 1,
      len = gz ? A.L : A.D,
      n = gz ? [A.f.s * e, A.f.c * e] : [A.f.c * e, -A.f.s * e];
    let g = 0,
      c = 0,
      lo = 9;
    const N = 8,
      ds = [];
    for (let k = 0; k <= N; k++) {
      const t = (k / N - 0.5) * (len - 0.1),
        q = gz ? A.f.p(t, 0, (e * A.D) / 2) : A.f.p((e * A.L) / 2, 0, t),
        d = gapTo(O, q[0], q[2], n[0], n[1]);
      ds.push(d);
    }
    // Ecke an Ecke (Häuser in der Kurve): der Keil dahinter wird ganz geschlossen
    const max = !O.line && !O.r && Math.min(...ds) < 0.4 ? (gz ? clamp((A.eave - 1) / APR, REACH, WEDGE) : WEDGE) : REACH;
    for (const d of ds) {
      if (d < -0.5 || d > max) continue;
      c++;
      lo = Math.min(lo, d);
      g = Math.max(g, d);
    }
    if ((c / (N + 1)) * len < (O.line ? len * 0.6 : 0.7) || g < 0.015) continue;
    const a = gz ? A.gz : A.gx;
    a[i] = Math.max(a[i], g + 0.06);
    done = true;
  }
  return done;
}
const other = (b, y0) => {
  const r = b.t === 'tower' || b.t === 'mill' ? b.r : 0,
    H = { tower: b.h * 2.6 - 0.2, keep: Math.max(2, b.h) * 2.7, church: 2.6 + b.h * 0.9, mill: b.h * 2.5, inn: b.h * 2.6, abbey: b.h * 2.6, smithy: 2.6 }[b.t],
    zi = b.t === 'church' && b.mat === 'ziegel';
  return {
    it: b,
    box: true,
    // Mauerwerk für die Naht, gewürfelt wie im Bau selbst
    s: { gm: 'stein', mat: 'stein', st: zi ? 3 : 0, bc: zi ? pick(b, 'wc', PAL.brick, rng(b.seed, 41)) : PAL.brick[0], sc: PAL.stone[rng(b.seed, ['inn', 'abbey', 'smithy'].includes(b.t) ? 101 : 1).i(5)] },
    r,
    y0,
    f: new Frame(b.x, y0, b.z, b.rot || 0),
    L: r ? 2 * r : b.w,
    D: r ? 2 * r : b.d,
    hw: r || b.w / 2,
    hd: r || b.d / 2,
    eave: H,
    ridge: H,
    ov: 0,
    ox: 0,
    gx: [0, 0],
    gz: [0, 0],
    side: [],
    hips: [0, 0],
    lv: [{ y: 0, h: H, hw: b.w / 2, hd: b.d / 2 }],
  };
};
// Enden, deren Ecken nur wenig (bis 0,6 m) aus dem Nachbarn ragen: die verschwinden ganz
const tips = (A, B) =>
  [0, 1].filter((i) =>
    [-1, 1].every((k) => {
      const q = A.f.p((i ? -1 : 1) * endX(A, i), 0, k * A.hd),
        [x, z] = loc(B, q[0], q[2]);
      return Math.abs(x) < B.hw + 0.6 && Math.abs(z) < B.hd + 0.6;
    }),
  );
// Auf welcher Seite steht der Nachbar bündig?
const seite = (A, B) => {
    const [x, z] = loc(A, B.f.x, B.f.z);
    return Math.abs(x) - A.L / 2 > Math.abs(z) - A.D / 2 ? (x > 0 ? 0 : 1) : z > 0 ? 2 : 3;
  },
  snug = (A, B) => (A.tight[seite(A, B)] = 1);
// Giebel an Giebel mit wenig Unterschied im First: dort steht eine Brandmauer, der Ortgang endet an ihr (fuge.js)
export const firstnah = (A, O) => Math.abs(A.y0 + A.ridge - O.y0 - O.ridge) <= 2.2;
const brandig = (A, O, s) => {
  if (!firstnah(A, O) || A.hips[s] || A.gx[s] > 0.3) return false;
  const e = O.close.find((c) => c.O === A) || O.rel.find((c) => c.O === A);
  return !!e && e.s >= 0 && e.s < 2 && !O.hips[e.s] && O.gx[e.s] < 0.3;
};
// Berührt A mit einer Wand den Nachbarn O? s wie P.tight, a..b = gemeinsames Stück längs der Wand
export function kontakt(A, O) {
  let m = null;
  for (let s = 0; s < 4; s++) {
    const gz = s > 1,
      e = s % 2 ? -1 : 1,
      h = (gz ? A.L : A.D) / 2;
    let a = null,
      b = 0;
    for (let k = 0, n = Math.ceil((2 * h) / 0.2); k <= n; k++) {
      const u = -h + (2 * h * k) / n,
        q = gz ? A.f.p(u, 0, e * (A.D / 2 + 0.1)) : A.f.p(e * (A.L / 2 + 0.1), 0, u),
        [x, z] = loc(O, q[0], q[2]);
      if (O.r ? hyp(x, z) < O.r : Math.abs(x) < O.L / 2 + 0.01 && Math.abs(z) < O.D / 2 + 0.01) ((a ??= u), (b = u));
    }
    if (a !== null && (!m || b - a > m.b - m.a)) m = { s, a, b };
  }
  return m;
}
// Stößt A mit dem Giebel stumpf vor die Traufwand von O (oder vor ein festes Bauwerk)? Dann wächst dort ein Quergiebel. Gibt das Ende
const stoss = (A, O, d) => {
  if (O.r || d > 0.08 || d < -0.3 || Math.abs(Math.sin(2 * (A.f.r - O.f.r))) > 0.06) return -1;
  if (!O.box && Math.abs(Math.sin(A.f.r - O.f.r)) < 0.7) return -1;
  const k = kontakt(A, O);
  return k && k.s < 2 && k.b - k.a > A.D * 0.62 ? k.s : -1;
};
// Außenkante im Grundriss samt Wachstum, m = Rand
export const grund = (P, x, z, m = 0) => {
  const [a, b] = loc(P, x, z);
  return P.r ? hyp(a, b) < P.r + m : a < P.L / 2 + P.gx[0] + m && a > -P.L / 2 - P.gx[1] - m && b < P.D / 2 + P.gz[0] + m && b > -P.D / 2 - P.gz[1] - m;
};
const need = (X, O) => (O.y0 + O.ridge - 0.04 - X.y0 - X.eave - 0.05) / X.hd;
export function joins(items, y0of, virt) {
  const H = items.filter((i) => (i.t === 'house' || i.t === 'barn') && i.w).sort((a, b) => a.id - b.id).flatMap((i) => (i.fluegel ? [i, ...teile(i)] : [i])), // Flügel gleich hinter ihrem Haus
    Q = items.filter((i) => ['tower', 'keep', 'church', 'mill'].includes(i.t)).map((b) => other(b, 0)),
    // nur für die Naht: an ihnen wächst und verschwindet nichts
    Q2 = items.filter((i) => ['inn', 'abbey', 'smithy'].includes(i.t)).map((b) => other(b, 0)),
    W = items
      .filter((i) => i.t === 'wall' && (i.kind || 'mauer') === 'mauer' && i.pts.length > 1 && i.h > 1.9)
      .map((i) => ({ it: i, line: sample(i.pts, 0.35), T: i.h >= 3.4 ? 0.42 : 0.22 })),
    // Stadtmauern in Stücken. Zur Stadt hin steht der Wehrgang etwas vor
    F = [...(virt?.values() || [])].filter((p) => p.t === 'fortw' && !p.low && p.gm === undefined).map((p) => ({ it: p, line: null, p: podest(p) })),
    P = [],
    RA = new Map(),
    rad = (i) => {
      let r = RA.get(i);
      if (r === undefined) RA.set(i, (r = i.w ? hyp(i.w, i.d) / 2 : i.r));
      return r;
    },
    pairs = [],
    out = new Map();
  H.forEach((it, i) => {
    const nb = [],
      zu = it.haus === undefined ? null : P.find((q) => q.it.id === it.haus), // Haus dieses Flügels
      quer = !!zu && it.d <= it.w; // sein First läuft immer vom Haus weg
    let p = plan(it, look(it), 0, quer);
    for (let j = 0; j < i; j++) {
      const O = P[j];
      if (Math.abs(it.x - O.it.x) > 40) continue; // weiter reicht kein Haus
      if (zu && O.it.haus === it.haus) continue; // Flügel treffen sich im Haus
      if (hyp(it.x - O.it.x, it.z - O.it.z) > rad(it) + rad(O.it) + REACH) continue;
      const d = depth(p, O);
      if (d > -REACH) nb.push({ O, d });
    }
    let y = zu ? zu.y0 : y0of(it);
    const po = (zu && nb.find((n) => n.O === zu)) || nb.find((n) => n.d > 0.08) || nb[0];
    if (po) {
      const s = p.s,
        part = po.d > 0.08,
        o = po.O,
        dy = y - o.y0;
      if (wing(p, o, po.d)) inherit(it, s, o.s, o.it);
      if (part ? dy < 0.6 && dy > -1.7 : Math.abs(dy) < 0.3) y = o.y0;
      let flip = quer;
      if (!zu && part && Math.max(it.w, it.d) / Math.min(it.w, it.d) < 1.9) {
        // kurzer Anbau quer zum Haus: Giebel nach außen
        const b = plan(it, s, 0, true);
        if (ends(p, o).length !== 1 && ends(b, o).length === 1 && Math.abs(Math.cos(p.f.r - o.f.r)) > 0.75) flip = true;
      }
      p = plan(it, s, y, flip);
    } else p.y0 = p.f.y = y;
    P.push(p);
    for (const { O, d } of nb) pairs.push([p, O, d]);
  });
  const lim = [];
  const relate = (A, B, d) => {
    const sn = Math.abs(Math.sin(A.f.r - B.f.r)),
      de = A.y0 + A.eave - B.y0 - B.eave,
      ok = (X, O) => O.box || need(X, O) > MINP;
    let less, e;
    if (B.box) less = A;
    else if (Math.abs(de) > 0.7) less = de > 0 ? B : A;
    else {
      const a1 = ends(A, B).length === 1 && sn > 0.4,
        b1 = ends(B, A).length === 1 && sn > 0.4,
        dr = A.y0 + A.ridge - B.y0 - B.ridge,
        a2 = a1 || stoss(A, B, d) >= 0,
        b2 = b1 || stoss(B, A, d) >= 0;
      less = a2 && !b2 ? A : b2 && !a2 ? B : Math.abs(dr) > 0.05 ? (dr > 0 ? B : A) : A;
      if (!ok(less, less === A ? B : A)) less = less === A ? B : A;
    }
    const top = less === A ? B : A,
      st = stoss(less, top, d);
    // angedockter Giebel: ein Stück in den Nachbarn hinein, damit die Dächer ineinander laufen
    if (st >= 0 && ok(less, top)) less.gx[st] = Math.max(less.gx[st], 0.15);
    const gr = grow(less, top) || (st >= 0 && less.gx[st] > 0);
    const kr = B.box ? 0 : A.hw - A.L / 2 + B.hw - B.L / 2 + 0.12; // so viel ragen beide Obergeschosse zusammen vor
    if (d <= 0.08 && !gr) {
      if (d > -Math.max(0.95, kr)) {
        A.close.push({ O: B, s: B.box ? -1 : seite(A, B) });
        if (!B.box) B.close.push({ O: A, s: seite(B, A) });
        if (!B.box && d > -Math.max(0.4, kr) && Math.abs(Math.sin(2 * (A.f.r - B.f.r))) < 0.3) (snug(A, B), snug(B, A));
      }
      return;
    }
    const flat = Math.abs(Math.cos(A.f.r - B.f.r)) > 0.97;
    e = ends(less, top);
    const reihe = !top.box && !wing(A, B, d); // nebeneinander in einer Zeile, nicht Haus und Flügel
    less.rel.push({ O: top, less: true, s: reihe ? seite(less, top) : -1, flat, in: e, tip: sn > 0.12 && sn < 0.99 ? tips(less, top) : [] });
    if (top.box) return;
    top.rel.push({ O: less, less: false, s: reihe ? seite(top, less) : -1, flat });
    if (e.length === 1 && sn > 0.4 && ok(less, top)) lim.push([less, top, e[0]]);
  };
  for (const [A, B, d] of pairs) relate(A, B, d);
  for (const A of P) {
    for (const O of Q)
      if (hyp(A.it.x - O.it.x, A.it.z - O.it.z) < rad(A.it) + rad(O.it) + REACH) {
        if (!O.y0) O.y0 = O.f.y = y0of(O.it);
        const d = depth(A, O);
        if (d > -REACH) relate(A, O, d);
      }
    const nah = rad(A.it) + 1.7;
    for (const O of W) if (O.line.some((q) => Math.abs(q.x - A.it.x) < nah && Math.abs(q.z - A.it.z) < nah && hyp(q.x - A.it.x, q.z - A.it.z) < nah)) (grow(A, O), (A.stadt ??= []).push(O));
    for (const O of F) {
      const w = O.it,
        [a, b] = w.pts,
        r = nah + 1.4,
        { x, z } = A.it;
      if (Math.min(a[0], b[0]) > x + r || Math.max(a[0], b[0]) < x - r || Math.min(a[1], b[1]) > z + r || Math.max(a[1], b[1]) < z - r) continue;
      O.line ??= sample(w.pts, 0.35);
      if (!O.line.some((q) => Math.abs(q.x - x) < r && Math.abs(q.z - z) < r)) continue;
      const l = hyp(b[0] - a[0], b[1] - a[1]);
      if (w.an?.some((q) => q?.id === (A.it.haus ?? A.it.id))) continue; // die Mauer endet in diesem Haus
      const v = ((A.it.x - a[0]) * -(b[1] - a[1]) + (A.it.z - a[1]) * (b[0] - a[0])) / l;
      const L = { ...O, T: w.th + (v * w.si < 0 ? O.p : 0) };
      if (grow(A, L)) (A.stadt ??= []).push(L);
    }
    for (const i of [0, 1]) if (A.gx[i]) A.hips[i] = 0;
    // Wand an Wand: kein Walm zum gleich hohen oder höheren Nachbarn, die Giebel stehen aneinander
    for (const { O, s } of A.close.concat(A.rel)) if (s >= 0 && s < 2 && A.hips[s] && O.y0 + O.ridge > A.y0 + A.eave && lang(A, O, s)) A.hips[s] = 0;
  }
  // gleich hohe Traufen in einer Zeile: ein durchgehender First, zwei Häuser unter einem Dach
  for (const A of P)
    for (const { O, s } of A.close)
      if (s >= 0 && s < 2 && A.it.id < O.it.id && A.tight[s] && !A.barn && !O.barn && !A.it.pitch && !O.it.pitch && Math.abs(A.y0 + A.eave - O.y0 - O.eave) < 0.75 && Math.abs(A.D - O.D) < 0.8 && Math.abs(Math.sin(A.f.r - O.f.r)) < 0.1) {
        const p = (A.p + O.p) / 2;
        A.setP(p);
        O.setP(p);
      }
  ecktürme(P);
  for (const [X, , e] of lim) X.hips[e] = 0;
  for (let k = 0; k < 3; k++)
    for (const [X, O] of lim) {
      const p = Math.max(MINP, need(X, O));
      if (p < X.p) X.setP(p);
    }
  for (const [X, O, e] of lim) {
    const s = e ? -1 : 1,
      ax = [X.f.c * s, -X.f.s * s],
      dz = ax[0] * O.f.s + ax[1] * O.f.c,
      x1 = endX(X, e);
    let t = 0;
    for (const z of [-X.W, 0, X.W]) {
      const q = X.f.p(s * x1, 0, z);
      t = Math.max(t, -loc(O, q[0], q[2])[1] / dz);
    }
    X.ext[e] = Math.max(X.ext[e], Math.min(12, t + 0.1));
    const far = X.f.p(-s * X.hw, 0, 0),
      c = X.f.p(s * x1, 0, 0),
      [cx, cz] = loc(O, c[0], c[2]);
    O.ruhig = true;
    X.side.push({ O, e, s: Math.sign(loc(O, far[0], far[2])[1]) || 1 });
    // Wo der Flügel ansetzt, braucht das Hauptdach einen Giebel statt eines Walms
    const lx = cx - (cz / dz) * (ax[0] * O.f.c - ax[1] * O.f.s),
      i = lx > 0 ? 0 : 1,
      hp = O.hips[i];
    if (hp && Math.abs(lx) + X.hd * 0.6 > endX(O, i) + O.ox - hipE(O, hp)) O.hips[i] = 0;
  }
  for (const p of P) {
    p.F = null;
    p.naht = [...new Set(p.rel.concat(p.close).map((r) => r.O))];
    for (const O of Q2)
      if (hyp(p.it.x - O.it.x, p.it.z - O.it.z) < rad(p.it) + rad(O.it) + 0.4 && depth(p, O) > -0.35) {
        if (!O.y0) O.y0 = O.f.y = y0of(O.it);
        p.naht.push(O);
      }
  }
  // Klasse der Fassade: jedes Haus nimmt die erste, die kein älterer Nachbar hat
  for (const p of P) {
    const z = p.it.seed % 3;
    p.kl = [z, (z + 1) % 3, (z + 2) % 3].find((k) => !p.naht.some((O) => O.kl === k && (O.eck || (!O.box && O.it.id < p.it.id)))) ?? z;
  }
  for (const p of P) p.sig = [p.kl, p.y0, p.p, p.ruhig, p.swap, p.hips, p.gx, p.gz, p.ext, p.tight, p.s.fh, p.s.js, Object.values(p.s).filter((v) => typeof v !== 'function')].join();
  const KN = new Map(), // jedes Haus nur einmal beschreiben, viele haben mehrere Nachbarn
    kn = (i) => KN.get(i) ?? (KN.set(i, kenn(i)), KN.get(i));
  for (const p of P) {
    p.key = p.sig + p.rel.concat(p.close, p.naht.slice(new Set(p.rel.concat(p.close).map((r) => r.O)).size).map((O) => ({ O }))).map((r) => kn(r.O.it) + (r.O.sig || '')).join();
    out.set(p.it.id, p);
  }
  // ein Haus mit Flügeln wird neu gebaut, wenn sich an einem davon etwas ändert
  for (const p of P)
    if (p.it.haus !== undefined) {
      const H0 = out.get(p.it.haus);
      (H0.fluegel ??= []).push(p);
      H0.key += p.key;
    }
  out.fugen = fugen(P);
  return out;
}
const lang = (A, O, s) => {
  const k = kontakt(A, O);
  return k?.s === s && k.b - k.a > A.D * 0.5;
};
// Zufall eines Hauspaars, von beiden Seiten gleich
export const paar = (a, b, ...k) => rng(Math.min(a.seed, b.seed), Math.max(a.seed, b.seed), ...k);
const ecken = (P) => [-1, 1].flatMap((i) => [-1, 1].map((k) => P.f.p((i * P.L) / 2, 0, (k * P.D) / 2)));
// Zwei Häuser, die sich nur an der Ecke berühren, verbindet oft ein runder Treppenturm. Er steht in beiden Plänen,
// so weichen Fenster und Dächer ihm aus
function ecktürme(P) {
  for (const A of P)
    for (const { O } of [...A.close]) {
      if (O.box || O.it.id < A.it.id || A.barn || O.barn) continue;
      const k = kontakt(A, O);
      if (k && k.b - k.a > 0.9) continue;
      let m = null;
      for (const p of ecken(A))
        for (const q of ecken(O)) {
          const d = hyp(p[0] - q[0], p[2] - q[2]);
          if (d < (m ? m.d : 1)) m = { d, x: (p[0] + q[0]) / 2, z: (p[2] + q[2]) / 2 };
        }
      const q = paar(A.it, O.it, 71);
      if (!m || !q.is(0.8)) continue;
      const hoch = Math.min(A.n, O.n) > 1,
        r = hoch ? 1.3 : 1.2,
        y0 = Math.min(A.y0, O.y0),
        h = hoch ? Math.min(A.y0 + A.eave, O.y0 + O.eave) - y0 + q.r(1.7, 2.5) : 2.3,
        s = q.is(0.5) ? A.s : O.s,
        T = { ...other({ t: 'eck', id: A.it.id + ':' + O.it.id, x: m.x, z: m.z, r, h, seed: A.it.seed }, y0), r, L: 2 * r, D: 2 * r, hw: r, hd: r, eave: h, ridge: h, s: { ...s, gm: 'stein', mat: 'stein' }, eck: [A, O], kl: 2 };
      A.close.push({ O: T, s: -1 });
      O.close.push({ O: T, s: -1 });
    }
}
// Alle Paare mit gemeinsamer Fuge, für fuge.js
function fugen(P) {
  const l = [],
    S = new Set();
  for (const A of P)
    for (const O of A.naht) {
      const k = O.box ? A.it.id + '-' + O.it.id : Math.min(A.it.id, O.it.id) + '-' + Math.max(A.it.id, O.it.id);
      if (S.has(k)) continue;
      S.add(k);
      l.push({ k, A, O });
    }
  for (const A of P) for (const O of A.stadt || []) l.push({ k: A.it.id + '-' + O.it.id, A, O: { ...O, box: true, y0: 0, eave: O.it.h, s: { sc: PAL.stone[0] } } });
  return l;
}
export const single = (it, y0 = 0) => plan(it, look(it), y0);
// Gehört der Dachüberstand von P bei x, y, z dem Nachbarn O an der Seite s?
const weg = (P, l, O, s, x, y, z) => within(O, ...loc(O, x, z), y, 0.9, -0.15) || (s < 2 && !O.box && ((l === P.close && Math.abs(P.y0 + P.eave - O.y0 - O.eave) < 1.2) || brandig(P, O, s)) && grund(O, x, z, 0.9));
// Ziegel, die über die gemeinsame Wand reichen, enden genau an ihr: gibt x im Haus zurück, höchstens bis zur Wand
export function kante(P) {
  const E = [0, 1].map((e) => (P.ext[e] ? [] : [P.rel, P.close].flatMap((l) => l.filter((r) => r.s === e || r.in?.includes(e)).map((r) => [l, r]))));
  if (!E[0].length && !E[1].length) return null;
  return (x, z, y) => {
    const e = x > 0 ? 0 : 1,
      k = endX(P, e) + 0.04;
    if (Math.abs(x) <= k) return x;
    const s = e ? -1 : 1,
      p = P.f.p(s * (k + 0.02), y, z);
    for (const [l, { O, s: a, in: inn }] of E[e]) if ((a === e && weg(P, l, O, a, p[0], p[1], p[2])) || (inn?.includes(e) && !(P.gx[e] && O.eave + O.y0 < P.eave + P.y0 + 0.7))) return s * k;
    return x;
  };
}
// Schnittregel: g.part = '' (Wand, Zubehör) | 'roof' | 'end0' | 'end1' (Ortgang, Giebel) | 'xtd0' | 'xtd1' (Dach im Nachbarn), g.nrm = Außenrichtung der Wand
export function cutter(P, g) {
  if (!P.rel.length && !P.close.length && !P.gz[0] && !P.gz[1]) return null;
  // Weit weg: ein Wandteil um x, z mit Umkreis r, das kein verbundenes Haus berühren kann. Spart das Abtasten in trim
  const nah = P.rel.map(({ O, tip }) => {
    const m = tip?.length ? 1.15 : 0.35;
    if (O.r) return [O, O.r + m, O.r + m];
    const w = (k) => Math.max(...O.lv.map((l) => l[k]));
    return [O, Math.max(w('hw'), O.L / 2 + Math.max(0, ...O.gx)) + m, Math.max(w('hd'), O.D / 2 + Math.max(0, ...O.gz)) + m];
  });
  // Steht an der Naht eine Brandmauer, deckt kein Ortgang des Nachbarn unsere Ziegel: sie laufen bis zur Wand
  const brand = new Set(P.rel.filter((r) => r.s >= 0 && r.s < 2 && brandig(P, r.O, r.s)).map((r) => r.O));
  const cut = (x, y, z, yt) => {
    const part = g.part,
      n = g.nrm,
      rf = part !== '',
      xt = part[0] === 'x',
      ei = part.length === 4 && part !== 'roof' ? +part[3] : -1;
    let px = 0,
      pz = 0;
    if (rf) {
      [px, pz] = loc(P, x, z);
      if (part !== 'apr' && P.gz[pz > 0 ? 0 : 1] && Math.abs(pz) > P.hd + 0.06) return true;
    }
    // Dachüberstand zur Seite eines höheren Nachbarn in der Zeile fällt ganz weg, sonst blieben Reste vor dessen Wand
    if (rf)
      for (const l of [P.rel, P.close])
        for (const { O, s } of l)
          if (s >= 0 && (s < 2 ? (s ? -px : px) > endX(P, s) + 0.03 : (s > 2 ? -pz : pz) > endZ(P, s - 2) + 0.03) && weg(P, l, O, s, x, y, z)) return true;
    for (const { O, less, flat, in: inn, tip } of P.rel) {
      if (tip?.length) {
        const [ax] = loc(P, x, z),
          i = ax > 0 ? 0 : 1;
        if (tip.includes(i) && Math.abs(ax) > Math.abs(loc(P, O.f.x, O.f.z)[0]) && within(O, ...loc(O, x, z), yt, 1.05, -0.4)) return true;
      }
      // Ortgang und Überstand eines Endes, das im Nachbarn steckt
      if (rf && !xt && inn && Math.abs(px) > endX(P, px > 0 ? 0 : 1) + 0.02 && inn.includes(px > 0 ? 0 : 1) && !(P.gx[px > 0 ? 0 : 1] && O.eave + O.y0 < P.eave + P.y0 + 0.7)) return true;
      const k = n ? (less ? -0.25 : 0.25) : 0,
        [lx, lz] = loc(O, x + (n ? n[0] * k : 0), z + (n ? n[1] * k : 0)),
        // hinter dem First endet das Dach eines Flügels, dort zählt nur das Hauptdach
        gone = !less && rf && O.side.some((s) => s.O === P && pz * s.s < 0.12),
        d = !rf ? -0.1 : O.box ? 0 : ei >= 0 && !xt ? -0.3 : less && flat ? -0.16 : 0.14;
      if (!gone && within(O, lx, lz, rf ? y : yt, less && rf && flat && !O.box && !brand.has(O) ? O.ox + 0.05 : -0.04, d)) return true;
      if (!rf) continue;
      for (const s of P.side) {
        if (s.O !== O) continue;
        const ax = Math.abs(lx),
          az = Math.abs(lz),
          hw = endX(O, lx > 0 ? 0 : 1),
          own = s.e ? px < 0 : px > 0;
        if (own && ax < hw + 0.65 && az < O.hd + 0.75 && lz * s.s < -0.02) return true;
        const inn = ax < hw - 0.02 && lz * s.s < O.hd;
        if (ei === s.e && (xt ? !inn : inn)) return true;
        if (az < O.hd && ax >= hw - 0.05 && ax < hw + 0.7 && Math.abs(pz) > P.hd - 0.02) return true;
      }
    }
    if (rf)
      for (const { O } of P.close) {
        if (O.box || Math.abs(P.y0 + P.eave - O.y0 - O.eave) > 1.2) {
          if (solid(O, x, y, z, 0.02, 0.05)) return true;
          continue;
        }
        const [ax, az] = loc(O, x, z);
        if (Math.max(Math.abs(ax) - O.hw, Math.abs(az) - O.hd) < Math.max(Math.abs(px) - P.hw, Math.abs(pz) - P.hd) + 0.04) return true;
      }
    return false;
  };
  cut.weit = (x, z, r) => {
    if (g.part !== '') return false;
    for (const [O, a, b] of nah) {
      const [lx, lz] = loc(O, x, z);
      if (Math.abs(lx) < a + r && Math.abs(lz) < b + r) return false;
    }
    return true;
  };
  return cut;
}
// Ist ein Wandstück (Fenster, Tür) frei von verbundenen und ganz nahen Häusern?
export function clearAt(P, m, u, v, w, h, o = 0.6) {
  for (const { O } of P.rel)
    for (const a of [-0.5, 0, 0.5])
      for (const b of [0, 0.5, 1])
        for (const e of [0.12, o]) {
          const p = m.at(u + a * w, v + b * h, e);
          if (solid(O, p[0], p[1], p[2], 0.08, 0)) return false;
        }
  for (const { O } of P.close)
    for (const a of [-0.5, 0, 0.5]) {
      const p = m.at(u + a * w, v + h / 2, 0.66);
      if (solid(O, p[0], p[1], p[2], 0.02, 0)) return false;
    }
  return true;
}
// Winkelhaus: aus dem aufgezogenen Rechteck werden Haupthaus und Flügel (Maße im Raster von p0 aus)
export function ell(p0, rot, lx, lz, it, wing) {
  const w = Math.min(22, Math.max(5.6, Math.abs(lx))),
    d = Math.min(22, Math.max(5.6, Math.abs(lz))),
    sx = lx < 0 ? -1 : 1,
    sz = lz < 0 ? -1 : 1,
    a = Math.min(5.4, Math.max(3.4, d * 0.52)),
    b = Math.min(4.8, Math.max(3.2, w * 0.46)),
    z0 = a * 0.3,
    f = new Frame(p0.x, 0, p0.z, rot),
    m = f.p((sx * w) / 2, 0, (sz * a) / 2),
    n = f.p(sx * (w - b / 2), 0, (sz * (z0 + d)) / 2);
  Object.assign(it, { x: m[0], z: m[2], w, d: a, rot });
  Object.assign(wing, { x: n[0], z: n[2], w: b, d: d - z0, rot, h: it.h });
}
