// Bibliothek: Kuppelsaal, langer Lesesaal oder offene Büchergalerien. Hinter hohen Fenstern stehen die Bücher, abends brennt Licht
import * as T from './gelehrt-teile.js';
const { P, B, G, Frame, K, M, PAL, IRON, GOLD, TAU, vary, lerp, clamp, hex, wallMap, rectSides, holz, steinig, mini, bar, loch } = T;
export const BIBLIOTHEK = { kuppel: 'Kuppelsaal', saal: 'Lesesaal', galerie: 'Büchergalerie' };
const WARM = hex(0xd9b27a),
  KUPPELN = [T.PATINA, hex(0x6f7f8c), hex(0x6fa694), hex(0x8a5a48)];
// Tiefe Nische hinter einer Öffnung: Regale bis oben, davor Sprossen, unten ein Pult
function nische(g, m, k, r, st, { t = 0.62, spr = true } = {}) {
  const { u, v, w, h, A, s } = k,
    x0 = u - w / 2,
    x1 = u + w / 2,
    z = [-0.02, -t];
  for (const [a, e] of [[x0, 1], [x1, -1]]) g.quad(m.at(a, v, z[0]), m.at(a, v, z[1]), m.at(a, v + h, z[1]), m.at(a, v + h, z[0]), WARM, K.glow, m.at(a + e, v + h / 2, -t / 2).map((q, i) => 2 * m.at(a, v + h / 2, -t / 2)[i] - q), 0.3);
  g.quad(m.at(x0, v, z[0]), m.at(x1, v, z[0]), m.at(x1, v, z[1]), m.at(x0, v, z[1]), PAL.wood[1], 0, null, 0.3, [0, 1, 0]);
  T.buecher(g, m, x0, x1, v, v + h, -t, r);
  A.ring(g, m, u, v + s, 0.2, -0.26, 0.11, () => P.stoneC(r, st.lt, 0.5));
  if (!g.leicht) for (const e of [-1, 1]) P.quoins(g, m, u + (e * w) / 2, e, v, v + s, st.lt, r, { o0: -0.26, o1: 0.1, w: [0.18, 0.3], over: 0, h: 0.4 });
  g.brick(m, x0 - 0.25, x1 + 0.25, v - 0.15, v, -0.26, 0.2, st.lt);
  if (!spr) return;
  // Sprossen: innen im Bogen gekappt
  const n = w > 1.1 ? 3 : 2,
    q = h > 2.6 ? 4 : 3;
  for (let i = 1; i < n; i++) {
    const a = -w / 2 + (i * w) / n;
    g.hx(m, u + a - 0.025, u + a + 0.025, v, v + s + Math.sqrt(Math.max(0, (w / 2) ** 2 - a * a)), -0.16, -0.1, st.tc);
  }
  for (let i = 1; i <= q; i++) g.hx(m, x0, x1, v + (s * i) / q - 0.022, v + (s * i) / q + 0.022, -0.155, -0.105, st.tc);
}
// Karre voller Bücher
function karre(g, f, r) {
  holz(g, () => {
    g.box(f, 0, 0.5, 0, 1.2, 0.06, 0.6, vary(r, PAL.wood[0], 0.1));
    for (const e of [-1, 1]) {
      g.box(f, 0, 0.56, e * 0.3, 1.2, 0.16, 0.04, vary(r, PAL.wood[2], 0.1));
      bar(g, f.p(-0.5, 0.52, e * 0.24), f.p(-1.15, 0.72, e * 0.24), 0.055, PAL.wood[1]);
      g.box(f, -0.45, 0, e * 0.22, 0.07, 0.5, 0.07, PAL.wood[1]);
    }
  });
  for (const e of [-1, 1]) mini.wheel(g, f.sub(0.3, 0, e * 0.36), r, 0.3);
  for (const x of [-0.38, 0, 0.38]) T.stapel(g, f.sub(x, 0.56, 0, r.r(-0.3, 0.3)), r, 3 + r.i(4));
}
// Lesepult mit aufgeschlagenem Buch und Schemel
function pult(g, f, r, st) {
  holz(g, () => {
    g.box(f, 0, 0, 0, 0.5, 0.06, 0.4, st.tc);
    g.box(f, 0, 0.06, 0, 0.12, 0.9, 0.12, st.tc);
    g.hex8([[-0.36, 0.95, 0.2], [0.36, 0.95, 0.2], [0.36, 1.2, -0.2], [-0.36, 1.2, -0.2], [-0.36, 1, 0.2], [0.36, 1, 0.2], [0.36, 1.25, -0.2], [-0.36, 1.25, -0.2]].map((p) => f.p(...p)), vary(r, st.wc, 0.1));
  });
  const m = { p: (x, y, z) => f.p(x, 1.13 + y - z * 0.62, z) };
  T.aufgeschlagen(g, m, 0, 0, 0, 1);
}
// Himmels- oder Erdkugel im Gestell
function globus(g, f, r) {
  holz(g, () => {
    for (let i = 0; i < 3; i++) bar(g, f.p(Math.sin(i * 2.1) * 0.4, 0, Math.cos(i * 2.1) * 0.4), f.p(Math.sin(i * 2.1) * 0.12, 0.55, Math.cos(i * 2.1) * 0.12), 0.07, PAL.timber[1]);
  });
  const c = f.p(0, 1.05, 0);
  g.sphere(c, 0.4, 0.4, 0.4, hex(0x4f8398), 0, 11, 8);
  for (let i = 0; i < 11; i++) {
    const a = r() * TAU,
      b = r.r(-1, 1),
      n = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
    g.leaf(c.map((v, k) => v + n[k] * 0.405), r.r(0.18, 0.3), n, vary(r, hex(0xc9a860), 0.15), K.solid);
  }
  g.arc({ at: (u, v, o) => f.p(u, 1.05 + v, o) }, 0, 0, 0.46, 0.51, 0, TAU, 14, -0.025, 0.025, GOLD);
  g.cyl(f, 0, 0.52, 0, 0.1, 0.05, 0.1, 6, GOLD);
}
// Kiste, die am Seil hinauf und hinab fährt. p = Rolle, H = Hub
function aufzug(g, p, H, rot, r) {
  const k = new G(5),
    o = new Frame(),
    s = new G(6);
  holz(k, () => {
    k.box(o, 0, -0.62, 0, 0.66, 0.06, 0.5, PAL.wood[1]);
    for (const e of [-1, 1]) {
      k.box(o, 0, -0.58, e * 0.24, 0.66, 0.26, 0.04, PAL.wood[2]);
      k.box(o, e * 0.32, -0.58, 0, 0.04, 0.26, 0.46, PAL.wood[2]);
      for (const x of [-1, 1]) k.tube([x * 0.3, -0.34, e * 0.22], [0, 0, 0], 0.012, T.SEIL, 3);
    }
  });
  for (const x of [-0.15, 0.16]) T.stapel(k, o.sub(x, -0.56, 0, x), r, 5);
  s.tube([0, 0, 0], [0, -1, 0], 0.016, T.SEIL, 4);
  const tief = (t) => 0.5 + (H - 0.5) * clamp(0.5 + 0.75 * Math.sin(t * 0.32));
  T.teil(g, k, p, rot, (me, t, dt, v) => {
    me.position.y = p[1] + v.y - tief(t);
    me.rotation.y = rot + 0.12 * Math.sin(t * 0.7);
  });
  T.teil(g, s, p, rot, (me, t) => (me.scale.y = tief(t)));
}
// ---------- Kuppelsaal ----------
function kuppelsaal(A, it, ctx, mat) {
  const { g, R, st, F, w, d, y0 } = A,
    r = R(10),
    h = clamp(it.h || 2, 1, 4),
    n = 8,
    ra = clamp(Math.min(w * 0.4, d * 0.44), 2.2, 5.2),
    ab = d / 2 - ra - (d > 2 * ra + 1 ? 1.35 : 0.95),
    f = F.sub(0, 0, Math.max(-d / 2 + ra + 0.1, Math.min(ab, 0.4))),
    H = 2.9 + h * 0.62 + ra * 0.16,
    dc = R(11).p(KUPPELN),
    c = (i, q = ra) => [Math.sin(((i - 0.5) / n) * TAU) * (q / Math.cos(Math.PI / n)), Math.cos(((i - 0.5) / n) * TAU) * (q / Math.cos(Math.PI / n))],
    fl = w / 2 - ra - 0.2; // Länge der Seitenflügel
  for (let i = 0; i < n; i++) {
    const m = wallMap(f, ...c(i), ...c(i + 1), 0),
      q = R(12, i),
      zu = (fl > 1 && (i === 2 || i === 6)) || i === 0 || ctx.hit(...m.at(m.L / 2, 1.5, 0.7)),
      k = zu ? null : loch(m.L / 2, 0.7, clamp(m.L * 0.52, 0.75, 1.9), H - 1.25, 0);
    B.wand(g, m, 0, H, k ? [k] : [], st, mat, q);
    if (k) nische(g, m, k, q, st);
    // Eckpfeiler mit Kopf
    steinig(g, () => {
      const p = f.p(c(i)[0], 0, c(i)[1]),
        e = new Frame(p[0], p[1], p[2], f.r + ((i - 0.5) / n) * TAU);
      const N = g.leicht ? 2 : Math.round(H / 0.55);
      for (let j = 0; j < N; j++) g.box(e, 0, (j * H) / N, 0, j % 2 ? 0.42 : 0.5, H / N - 0.012, j % 2 ? 0.42 : 0.5, P.stoneC(q, st.lt, 0.4));
    });
    g.hx(m, -0.1, m.L + 0.1, H - 0.1, H + 0.12, -0.2, 0.22, vary(q, st.lt, 0.05));
    g.hx(m, -0.16, m.L + 0.16, H + 0.12, H + 0.26, -0.3, 0.34, vary(q, st.lt, 0.05));
    if (!g.leicht) for (let u = 0.2; u < m.L; u += 0.42) g.hx(m, u - 0.07, u + 0.07, H - 0.24, H - 0.1, 0, 0.18, st.lt);
    // Tambour mit runden Fenstern
    const t = wallMap(f, ...c(i, ra * 0.86), ...c(i + 1, ra * 0.86), H + 0.2);
    B.wand(g, t, 0, 1.25, [], st, mat === 'fach' ? 'putz' : mat, q);
    P.win(g, t, t.L / 2, 0.68, clamp(t.L * 0.36, 0.5, 0.95), 0, q, { kind: 'round', frame: st.lt });
    g.hx(t, -0.1, t.L + 0.1, 1.2, 1.38, -0.2, 0.17, st.lt);
    // Dächlein zwischen Mauer und Tambour
    const a = c(i, ra + 0.3),
      b = c(i + 1, ra + 0.3),
      a2 = c(i, ra * 0.86),
      b2 = c(i + 1, ra * 0.86);
    g.qk = M.tile;
    g.quad(f.p(a[0], H + 0.26, a[1]), f.p(b[0], H + 0.26, b[1]), f.p(b2[0], H + 0.48, b2[1]), f.p(a2[0], H + 0.48, a2[1]), vary(q, dc, 0.08));
    g.qk = 0;
  }
  const yk = H + 1.55,
    lr = clamp(ra * 0.17, 0.4, 0.8),
    ye = T.kuppel(g, f, yk, ra * 0.93, ra * R(13).r(0.78, 1.05), lr, dc, r, 24, 8, 8),
    top = T.laterne(g, f, ye, lr, clamp(ra * 0.28, 0.7, 1.2), st.lt, dc, r);
  T.licht(g, f.p(0, ye + 0.6, 0), 6);
  // Seitenflügel
  if (fl > 1)
    for (const e of [-1, 1]) {
      const D = clamp(ra * 1.15, 2.2, 5),
        ff = f.sub(e * (ra + fl / 2 - 0.1), 0, 0),
        hf = Math.min(H - 0.7, 2.9);
      T.haus(g, ff, { L: fl + 0.2, D, hs: [hf], ms: [mat], st, R: (...a) => R(14, e, ...a), ctx, zu: e > 0 ? [0, 0, 0, 1] : [0, 1, 0, 0], win: (s, k, i, u, b) => ({ kind: 'arch', w: Math.min(0.85, b * 0.5), h: hf - 1.4, v: 0.75, lead: M.blei }) });
      const RF = T.dach(g, ff, { hw: fl / 2 + 0.1, hd: D / 2, y: hf, st, p: 0.62, hip: e > 0 ? [1, 0] : [0, 1], ends: e > 0 ? [1, 0] : [0, 1], seed: it.seed + e, ov: 0.3, ox: 0.25, col: dc === KUPPELN[3] ? st.rc : st.rc });
      if (fl > 1.6) P.chimney(g, ff, e * fl * 0.18, RF.ridge - 0.5, -D * 0.2, 1.3, r, st.sc);
    }
  // Vorhalle mit Säulen und Giebel
  const m = wallMap(f, ...c(0), ...c(1), 0),
    pw = clamp(m.L * 1.05, 1.9, 3.6),
    vt = clamp(d / 2 - (Math.max(-d / 2 + ra + 0.1, Math.min(ab, 0.4)) + ra) - 0.35, 0.75, 1.5),
    ph = Math.min(H - 0.55, 3.1),
    pf = f.sub(0, 0, ra);
  T.eingang(g, ctx, m, m.L / 2, st, r, { hof: true, w: Math.min(1.5, m.L * 0.55), h: 2.35, licht: 0, y0 });
  for (const e of pw > 2.6 ? [-1, -0.36, 0.36, 1] : [-1, 1]) T.saeule(g, pf, e * (pw / 2 - 0.18), 0.02, vt - 0.2, 0.15, ph - 0.02, st.lt, r);
  steinig(g, () => {
    g.box(pf, 0, ph, vt / 2 - 0.05, pw + 0.2, 0.24, vt + 0.25, st.lt);
  });
  P.gableRoof(g, pf.sub(0, 0, vt / 2 - 0.05, Math.PI / 2 + Math.PI), { L: vt + 0.1, D: pw / 2 + 0.05, y: ph + 0.24, p: 0.6, ov: 0.18, ox: 0.12, kind: st.rk === 'stroh' ? 'schindel' : st.rk, col: st.rk === 'stroh' ? PAL.schindel[1] : st.rc, mat: 'putz', pc: st.lt, tc: st.tc, seed: 3, winr: 0, ends: [1, 1] });
  T.eule(g, pf, 0, ph + 0.26, vt + 0.06, clamp(pw * 0.16, 0.3, 0.5), GOLD, r);
  for (const e of [-1, 1]) B.haenger(g, pf.p(e * pw * 0.2, ph, vt * 0.5), 0.15, r, e > 0 ? 4 : 0, 0.9);
  return { top, tz: d / 2, tx: 0, f };
}
// ---------- Langer Lesesaal ----------
function lesesaal(A, it, ctx, mat) {
  const { g, R, st, F, w, d } = A,
    r = R(10),
    h = clamp(it.h || 2, 1, 4),
    quer = d > w * 1.25,
    f = F.sub(0, 0, -0.45, quer ? Math.PI / 2 : 0),
    L = (quer ? d - 1.3 : w - 0.8),
    D = (quer ? w - 0.8 : d - 1.3),
    H = 2.7 + h * 0.75,
    S = rectSides(f, L / 2, D / 2, 0),
    vs = quer ? 3 : 0; // Seite, die nach vorn zeigt
  S.forEach((m, s) => {
    const n = Math.max(1, Math.round((m.L - 0.4) / 2.1 / g.weit)),
      bw = m.L / n,
      q = R(11, s),
      ti = s === vs ? n >> 1 : -1,
      ks = [...Array(n)].map((_, i) => (i === ti || ctx.hit(...m.at((i + 0.5) * bw, 1.5, 0.7)) ? null : loch((i + 0.5) * bw, 0.75, clamp(bw * 0.56, 0.7, 1.35 * g.weit), H - 1.25, 0)));
    B.wand(g, m, 0, H, ks.filter(Boolean), st, mat, q);
    for (const k of ks) if (k) nische(g, m, k, q, st);
    if (!g.leicht || s === vs) for (let i = 0; i <= n; i++) P.pier(g, m, clamp(i * bw, 0.24, m.L - 0.24), 0.44, H - 0.15, st.lt, R(12, s, i), 0.4, -0.02);
    g.hx(m, -0.1, m.L + 0.1, H - 0.14, H + 0.06, -0.1, 0.2, st.lt);
    if (ti >= 0) {
      A.tu = (ti + 0.5) * bw;
      T.eingang(g, ctx, m, A.tu, st, r, { hof: true, w: 1.3, h: 2.3, porch: R(13).p([3, 2]), licht: 0, goth: 0 });
      P.lantern(g, m, A.tu - 0.98, 1.85, r);
      P.lantern(g, m, A.tu + 0.98, 1.85, r);
    }
  });
  const p = R(14).r(1.05, 1.35),
    gb = R(15).p([6, 1, 6]),
    RF = P.gableRoof(g, f, { L, D: D / 2, y: H + 0.04, p, ov: 0.4, ox: 0.04, kind: st.rk, col: st.rc, mat: mat === 'putz' || mat === 'fach' ? 'putz' : 'stein', pc: mat === 'putz' || mat === 'fach' ? st.pc : st.sc, tc: st.tc, winr: 0, gable: gb, seed: it.seed, X: { st: { feld: 2, stein: 1, ziegel: 3 }[mat] ?? 0, bc: st.bc, sc: st.lt, jk: 0, band: 1 } });
  // großes rundes Fenster in jedem Giebel
  for (const s of [1, 3]) {
    const R1 = clamp(D * 0.16, 0.4, 0.9);
    P.win(g, { ...S[s], at: (u, v, o) => S[s].at(u, v, o + 0.02) }, D / 2, H + R1 + 0.35, R1 * 2, 0, R(16, s), { kind: 'round', frame: st.lt });
  }
  // Oberlicht: gläserner Aufsatz auf dem First mit eigenem Dach
  const ol = L * 0.62,
    ob = clamp(D * 0.15, 0.5, 0.95),
    yb = RF.ridge - ob * p - 0.12,
    oh = ob * p + 0.75;
  g.box(f, 0, yb, 0, ol, oh, ob * 1.7, hex(0xf2c878), K.glow);
  rectSides(f, ol / 2, ob * 0.88, yb).forEach((m, s) => {
    const n = Math.max(2, Math.round(m.L / 0.5));
    holz(g, () => {
      for (let i = 0; i <= n; i++) g.hx(m, (i * m.L) / n - 0.035, (i * m.L) / n + 0.035, 0, oh, -0.05, 0.05, st.pt);
      for (const v of [oh - 0.05, oh - 0.72]) g.hx(m, -0.05, m.L + 0.05, v - 0.05, v + 0.05, -0.05, 0.06, st.pt);
    });
  });
  const RO = P.gableRoof(g, f, { L: ol, D: ob * 0.95, y: yb + oh, p: 1, ov: 0.22, ox: 0.25, kind: st.rk, col: st.rc, mat: 'holz', pc: st.wc, tc: st.tc, winr: 0, seed: it.seed + 1 });
  P.vane(g, f, ol / 2 + 0.1, RO.ridge + 0.1, 0, r);
  T.eule(g, f.sub((-L / 2 + 0.15), 0, 0, -Math.PI / 2), 0, RF.ridge + (gb === 1 ? 0.7 : 0.55), 0, 0.62, st.lt, r);
  const c = S[vs].at(A.tu, 0, 0);
  T.licht(g, F.p(0, 2, d / 2), 5);
  const tx = T.local({ x: F.x, z: F.z, rot: F.r }, c[0], c[2]);
  return { top: RO.ridge + 1.3, tx: tx[0], f };
}
// ---------- Offene Galerien ----------
function galerie(A, it, ctx, mat) {
  const { g, R, st, F, w, d } = A,
    r = R(10),
    n = clamp(it.h || 2, 1, 4),
    sg = R(11).is(0.5) ? 1 : -1,
    tr = clamp(Math.min(w, d) * 0.15, 0.85, 1.35), // Treppenturm
    L = w - 0.7 - tr,
    gt = clamp(d * 0.2, 1.1, 1.7), // Tiefe der Galerien
    D = d - gt - 0.9,
    f = F.sub(-sg * (tr / 2 + 0.05), 0, -d / 2 + D / 2 + 0.3),
    H0 = 2.9,
    H = 2.6,
    Y = (k) => (k ? H0 + H * (k - 1) : 0),
    zf = D / 2, // Hauswand
    art = R(12).i(3);
  T.haus(g, f, { L, D, hs: [H0, ...Array(n).fill(H)], ms: [mat], st, R, ctx, zu: [1, 0, 0, 0], win: (s, k, i) => R(13, s, k, i).is(0.75) && { kind: k && g.weit > 1.05 ? 'rect' : 'arch', lead: M.blei, h: 1.25 } });
  const m = rectSides(f, L / 2, D / 2, 0)[0],
    nb = Math.max(2, Math.round(L / 2 / g.weit)),
    bw = L / nb;
  // Erdgeschoss: Bögen, dahinter die Tür und Bücher hinter Glas
  const tu = (nb >> 1) * bw + bw / 2,
    ks = [...Array(nb)].map((_, i) => (i === nb >> 1 ? null : loch((i + 0.5) * bw, 0.55, clamp(bw * 0.62, 0.7, 1.3), 1.95, 0)));
  B.wand(g, m, 0, H0, ks.filter(Boolean), st, mat, R(14));
  for (const k of ks) if (k) nische(g, m, k, R(15, (k.u * 9) | 0), st, { t: 0.45 });
  T.eingang(g, ctx, m, tu, st, r, { hof: true, w: 1.2, h: 2.2, licht: 0 });
  const zp = zf + gt - 0.12,
    pm = wallMap(f, -L / 2, zp, L / 2, zp, 0),
    AB = P.mkArch(bw * 0.8, 0, bw * 0.1);
  for (let i = 0; i <= nb; i++) T.saeule(g, f, clamp(-L / 2 + i * bw, -L / 2 + 0.17, L / 2 - 0.17), 0.02, zp, 0.17, H0 - 0.55 - AB.rise + 0.02, st.lt, r);
  P.masonry(g, { ...pm, at: (u, v, o) => pm.at(u, v, o + 0.15) }, L, H0 - 0.55 - AB.rise, H0 - 0.06, st.sc, r, { t: 0.3, both: true, row: 0.32, op: [...Array(nb)].map((_, i) => ({ u: (i + 0.5) * bw, v: H0 - 0.55 - AB.rise, h: AB.rise, w: bw * 0.8, half: (v) => AB.half(v - (H0 - 0.55 - AB.rise)) })) });
  if (!g.leicht) for (let i = 0; i < nb; i++) AB.ring(g, pm, (i + 0.5) * bw, H0 - 0.55 - AB.rise, 0.15, -0.2, 0.2, () => P.stoneC(r, st.lt, 0.4));
  B.haenger(g, f.p(-L / 2 + tu, H0 - 0.05, zf + gt * 0.55), 0.3, r, 4);
  // Galerien
  for (let k = 1; k <= n; k++) {
    const y = Y(k),
      q = R(16, k),
      last = k === n;
    holz(g, () => {
      g.box(f, 0, y - 0.1, zf + gt / 2, L + 0.1, 0.14, gt + 0.15, vary(q, st.wc, 0.08));
      for (let i = 0; i <= nb * 2; i++) g.box(f, -L / 2 + 0.1 + (i * (L - 0.2)) / nb / 2, y - 0.22, zf + gt / 2, 0.1, 0.13, gt + 0.3, vary(q, st.tc, 0.1));
    });
    T.buecher(g, m, 0.1, L - 0.1, y + 0.1, y + H - 0.42, 0.24, q, K.glow);
    holz(g, () => {
      for (let i = 0; i <= nb; i++) {
        const u = clamp(i * bw, 0.08, L - 0.08);
        g.hx(m, u - 0.06, u + 0.06, y, y + H - 0.3, 0, 0.32, vary(q, st.tc, 0.1));
        const x = clamp(-L / 2 + i * bw, -L / 2 + 0.1, L / 2 - 0.1);
        g.box(f, x, y, zp, 0.16, H - 0.12, 0.16, vary(q, st.pt, 0.08));
        for (const e of [-1, 1]) if (i + e >= 0 && i + e <= nb) bar(g, f.p(x, y + H - 0.62, zp), f.p(x + e * 0.42, y + H - 0.18, zp), 0.09, vary(q, st.pt, 0.08));
      }
      g.hx(m, 0, L, y + H - 0.42, y + H - 0.3, 0, 0.34, st.tc);
      g.box(f, 0, y + H - 0.2, zp, L + 0.15, 0.17, 0.18, vary(q, st.tc, 0.1));
    });
    T.gelaender(g, T.hoeher(pm, 0), 0.1, L - 0.1, y + 0.02, st, q, art, 0.9);
    for (const e of [-1, 1]) T.gelaender(g, wallMap(f, (e * L) / 2 - e * 0.08, zf, (e * L) / 2 - e * 0.08, zp, 0), 0.02, gt - 0.15, y + 0.02, st, q, art, 0.9);
    // Leiter am Regal, Tisch mit Stapeln, Hängelampe
    const lx = q.r(-0.35, 0.35) * L;
    for (const e of [-0.2, 0.2]) bar(g, f.p(lx + e, y + 0.03, zf + 0.75), f.p(lx + e, y + H - 0.5, zf + 0.32), 0.05, PAL.wood[0]);
    for (let i = 1; i < 6; i++) g.tube(f.p(lx - 0.2, lerp(y, y + H - 0.5, i / 6), lerp(zf + 0.75, zf + 0.32, i / 6)), f.p(lx + 0.2, lerp(y, y + H - 0.5, i / 6), lerp(zf + 0.75, zf + 0.32, i / 6)), 0.018, PAL.wood[2], 4);
    for (let i = 0; i < 3; i++) T.stapel(g, f.sub(q.r(-0.42, 0.42) * L, y + 0.04, zp - 0.4, q() * 6), q, 3 + q.i(5));
    B.haenger(g, f.p(q.r(-0.25, 0.25) * L, y + H - 0.2, zf + gt * 0.6), 0.25, q, 3.2, 0.9);
    if (last && L > 4) P.drape(g, pm, bw * 0.5 + bw * (nb >> 1), y + 0.02, 0.8, 1.2, st.pt, q, 0.13);
  }
  const yt = Y(n + 1),
    // Dach reicht über die Galerie
    RF = P.gableRoof(g, f.sub(0, 0, gt / 2), { L, D: (D + gt) / 2, y: yt, p: R(17).r(0.95, 1.2), ov: 0.45, ox: 0.4, kind: st.rk, col: st.rc, hip: R(18).p([0.5, 1, 0]), mat: mat === 'fach' ? 'fach' : 'putz', pc: st.pc, tc: st.tc, style: st.bs, seed: it.seed, winr: 1 });
  // Kranbalken mit Aufzug
  const kx = sg * (L / 2 - Math.min(1, bw * 0.5)),
    kz = zf + gt + 0.62;
  holz(g, () => {
    bar(g, f.p(kx, yt - 0.02, zf), f.p(kx, yt - 0.02, kz + 0.2), 0.15, st.tc);
    bar(g, f.p(kx, yt - 0.75, zp), f.p(kx, yt - 0.1, kz - 0.05), 0.1, st.tc);
  });
  g.arc({ at: (u, v, o) => f.p(kx + o, yt - 0.18 + v, kz + u) }, 0, 0, 0, 0.12, 0, TAU, 8, -0.04, 0.04, IRON);
  if (!ctx.pic) aufzug(g, f.p(kx, yt - 0.26, kz), yt - 1.1, f.r, R(19));
  // Treppenturm mit spitzem Hut
  const tf = f.sub(sg * (L / 2 + tr * 0.55), 0, -D / 2 + D * 0.55),
    tm = T.roundMap(tf, tr, tr, 1),
    th = yt + 1.2;
  if (mat === 'putz' || mat === 'fach') P.plaster(g, tm, tm.L, -0.02, th, [], st.pc, r, 0.6);
  else P.mauer(g, tm, tm.L, -0.02, th, [], st.sc, r, { st: mat === 'feld' ? 2 : 1, seg: 0.6 });
  for (let k = 0; k < n + 2; k++) {
    const a = ((0.12 + k * 0.13) * sg + 1) % 1;
    P.win(g, tm, a * tm.L, 1.1 + k * 1.75, 0.42, 0.85, r, { kind: 'arch', frame: st.lt, mull: 0 });
  }
  for (const v of [0.5, th - 0.14]) for (let i = 0; i < 14; i++) g.hx(tm, (i / 14) * tm.L, ((i + 1) / 14) * tm.L, v - 0.1, v + 0.06, -0.05, 0.12, vary(r, st.lt, 0.06));
  const rh = tr * R(20).r(2.2, 3);
  P.coneRoof(g, tf, th, tr + 0.3, rh, st.rk === 'stroh' ? 'schindel' : st.rk, st.rk === 'stroh' ? PAL.schindel[1] : st.rc, r, { fl: 0.14, flag: st.pt });
  P.chimney(g, f, -sg * Math.max(0.5, L / 2 - (D + gt) / 2) * 0.6, RF.ridge - 1.2, gt / 2 - 0.55, 2.1, r, st.sc);
  return { top: Math.max(RF.ridge + 1, th + rh + 1.9), tx: T.local({ x: F.x, z: F.z, rot: F.r }, ...((p) => [p[0], p[2]])(m.at(tu, 0, 0)))[0], f };
}
export function bibliothek(it, ctx) {
  const A = T.anfang(it, ctx, 711, ['schiefer', 'ziegel', 'schiefer', 'schindel']),
    { g, R, st, F, w, d, y0 } = A,
    fo = it.bo || R(2).p(['kuppel', 'saal', 'galerie']),
    mat = it.mat || R(3).p(fo === 'saal' ? ['ziegel', 'stein', 'putz'] : ['putz', 'stein', 'putz', 'ziegel']),
    o = { kuppel: kuppelsaal, saal: lesesaal, galerie }[fo](A, it, ctx, mat),
    q = R(30);
  // Vorplatz: Platten, Karre, Pult, Globus, Bücherstapel auf der Bank
  T.platten(g, F, -w / 2 + 0.08, w / 2 - 0.08, d / 2 - 1.3, d / 2 - 0.06, st, q);
  if (d > 7) T.platten(g, F, -w / 2 + 0.08, w / 2 - 0.08, -d / 2 + 0.06, d / 2 - 1.3, st, q, 0.9, 0.035);
  const zv = d / 2 - 0.45,
    l = q.is(0.5) ? [karre, pult, globus] : [globus, karre, pult];
  let i = 0;
  for (const x of [-w * 0.36, w * 0.36, -w * 0.2, w * 0.2]) {
    if (i > 2 || Math.abs(x - o.tx) < 1.35 || (fo === 'galerie' && i > 1)) continue;
    l[i++](g, F.sub(x, 0.05, zv, q.r(-0.3, 0.3)), q, st);
  }
  T.treppe(g, ctx, wallMap(F, -w / 2, d / 2, w / 2, d / 2, 0), w / 2 + o.tx, 1.7, y0, st, q);
  g.out.door = F.p(o.tx, 0, d / 2 + 0.7);
  g.out.top = y0 + o.top;
  return g;
}
