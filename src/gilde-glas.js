// Glashütte: großer Ziegelkegel oder achteckige Holzhalle über dem Ofen, ringsum offene Werkstatt, Regale voll bunter Gläser
import * as Q from './gilde-teile.js';
const { hex, vary, lerp, clamp, TAU, mixc, P, B2, T, K, M, PAL, IRON, GOLD, DARK, wallMap, stoneC, holz, stein, Frame, klotz, bar, G } = Q;
export const GLAS = { kegel: 'Kegel', acht: 'Achteck', zwei: 'Zwei Kegel' };
const FARBE = [hex(0x2f6fd0), hex(0x2f9a5c), hex(0xe0902a), hex(0xc4304a), hex(0x3fb0b0), hex(0x8a4fc0), hex(0xd8e8d8), hex(0xe8c840)],
  FLASCHE = [
    [[0.09, 0], [0.1, 0.16], [0.03, 0.26], [0.035, 0.36]],
    [[0.06, 0], [0.12, 0.1], [0.05, 0.2], [0.04, 0.3], [0.07, 0.34]],
    [[0.07, 0], [0.02, 0.04], [0.02, 0.14], [0.085, 0.2], [0.075, 0.32]],
    [[0.05, 0], [0.13, 0.12], [0.12, 0.2], [0.03, 0.28], [0.03, 0.34]],
    [[0.08, 0], [0.09, 0.24], [0.1, 0.26]],
  ];
// Ein Glas, abends schimmert jedes dritte
export function glas(g, f, x, y, z, s, r, i = r.i(5), c = r.p(FARBE)) {
  const F = FLASCHE[i],
    n = 6,
    hell = mixc(c, [1, 1, 1], 0.45),
    k = r.is(0.35) ? K.glow : K.solid;
  g.piv = f.p(x, y + 0.15 * s, z);
  for (let j = 0; j < F.length - 1; j++)
    for (let e = 0; e < n; e++) {
      const q = (a, l) => f.p(x + Math.sin((a / n) * TAU) * F[l][0] * s, y + F[l][1] * s, z + Math.cos((a / n) * TAU) * F[l][0] * s);
      g.quad(q(e, j), q(e + 1, j), q(e + 1, j + 1), q(e, j + 1), e === 1 || j === F.length - 2 ? hell : vary(r, c, 0.12), k, null, 0.3);
    }
  g.piv = null;
}
// Regal voller Gläser, Länge entlang x, schaut nach +z
export function glasregal(g, f, L, H, r, st, { dach = 0 } = {}) {
  const n = Math.max(2, Math.round(H / 0.5)),
    t = 0.42;
  holz(g, () => {
    for (const x of [-L / 2, L / 2]) for (const z of [-t / 2, t / 2]) g.box(f, x, 0, z, 0.08, H + (z < 0 ? 0.12 : 0), 0.08, vary(r, st.tc, 0.1));
    g.box(f, 0, 0.1, -t / 2 - 0.02, L, H - 0.1, 0.03, mixc(st.wc, DARK, 0.4));
    for (let i = 0; i <= n; i++) g.box(f, 0, 0.18 + (i * (H - 0.22)) / n, 0, L + 0.06, 0.045, t + 0.05, vary(r, st.wc, 0.12));
    if (dach) g.hex8([[-1, 0, 1], [1, 0, 1], [1, 0.3, -1], [-1, 0.3, -1], [-1, 0.06, 1], [1, 0.06, 1], [1, 0.36, -1], [-1, 0.36, -1]].map(([x, y, z]) => f.p(x * (L / 2 + 0.2), H + y, z * (t / 2 + 0.25))), vary(r, PAL.schindel[1], 0.1));
  });
  if (g.lo) return;
  for (let i = 0; i < n; i++) {
    const y = 0.225 + (i * (H - 0.22)) / n,
      s = Math.min(1.15, ((H - 0.22) / n - 0.06) / 0.37),
      k = r.is(0.5) ? r.i(5) : null;
    for (let x = -L / 2 + 0.15; x < L / 2 - 0.08; x += r.r(0.21, 0.29)) if (r.is(0.92)) glas(g, f, x, y, r.r(-0.05, 0.1), s, r, k ?? r.i(5));
  }
}
// Glasbläser: dreht die Pfeife, die glühende Blase wächst und schrumpft
function blaeser(O, f, r) {
  const { g } = O;
  if (g.lo) return;
  Q.phase(() => Q.person(g, f, r, { re: [0.1, 1.32, 0.34], li: [-0.05, 1.12, 0.62], art: 'schurze', beug: 0.05 }), 2)(g);
  const a = [0.03, 1.5, 0.14],
    b = [-0.12, 0.62, 1.42],
    d = b.map((v, i) => v - a[i]),
    c = r.p(FARBE);
  Q.phase(() => g.tube(f.p(...a), f.p(...b), 0.02, hex(0x6a6a70), 5), 2)(g);
  const p = f.p(b[0] + d[0] * 0.08, b[1] + d[1] * 0.08, b[2] + d[2] * 0.08);
  Q.teil(O, new Frame(p[0], p[1], p[2], f.r), (w, e) => {
    w.sphere(e.p(0, 0, 0), 0.15, 0.16, 0.15, hex(0xff8a2a), K.fire, 9, 7);
    w.sphere(e.p(0.03, 0.05, 0.07), 0.1, 0.1, 0.1, mixc(c, hex(0xffd45a), 0.55), K.fire, 7, 5);
  }, (me, t) => {
    const k = 0.72 + 0.4 * (0.5 + 0.5 * Math.sin(t * 0.55 + f.x));
    me.scale.set(k, 0.7 + 0.35 * k, k);
    me.rotation.y = t * 2.2;
  });
}
// Ziegelkegel mit glühenden Bögen. Liefert die Höhe
function kegel(O, f, R, H, r, { n = 5, dreh = 0, glut = () => true } = {}) {
  const { g, st } = O,
    c = mixc(st.bc, hex(0xa8553a), 0.25),
    bw = clamp((TAU * R) / n * 0.42, 0.62, 1.25),
    bh = clamp(R * 0.62, 1.15, 1.9),
    op = [...Array(n)].map((_, i) => ({ a: dreh + (i / n) * TAU, w: bw, v: 0.35, h: bh })).filter((_, i) => glut(i));
  const pr = [[R, 0], [R * 1.0, H * 0.12], [R * 0.9, H * 0.3], [R * 0.68, H * 0.52], [R * 0.47, H * 0.74], [R * 0.35, H * 0.92], [R * 0.33, H]];
  Q.ringe(g, f, Q.profil(pr, clamp(H / 30, 0.27, 0.42)), clamp(R * 0.2, 0.42, 0.72), c, r, { op, russ: 0.75 });
  // Glut im Inneren, von außen durch die Bögen zu sehen
  g.cyl(f, 0, 0.1, 0, R * 0.78, R * 0.7, bh + 0.4, 12, hex(0x7a2408), K.fire, false);
  for (const o of op) {
    const e = f.sub(0, 0, 0, o.a),
      m = wallMap(e, -1, R * 0.99 - 0.02, 1, R * 0.99 - 0.02, 0),
      A = P.mkArch(o.w),
      sp = o.v + o.h - A.rise,
      k = () => stoneC(r, st.lt, 0.5);
    A.ring(g, m, 1, sp, 0.24, -0.28, 0.2, k);
    stein(g, () => {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.hx(m, 1 + s * (o.w / 2 + 0.12) - 0.12, 1 + s * (o.w / 2 + 0.12) + 0.12, lerp(0, sp, i / 3) + 0.006, lerp(0, sp, (i + 1) / 3) - 0.006, -0.28, 0.17 + r() * 0.03, k());
      g.hx(m, 1 - o.w / 2 - 0.3, 1 + o.w / 2 + 0.3, o.v - 0.14, o.v, -0.28, 0.42, k());
    });
    g.quad(m.at(1 - o.w / 2, o.v + 0.02, -0.24), m.at(1 + o.w / 2, o.v + 0.02, -0.24), m.at(1 + o.w / 2, o.v + o.h * 0.42, -0.24), m.at(1 - o.w / 2, o.v + o.h * 0.42, -0.24), hex(0xff6a18), K.fire);
    Q.flammen(g, m.at(1, o.v + 0.08, -0.16), o.w * 0.3, o.h * 0.4, Math.round(8 * o.w + 4), r, 0.26);
    // Häfen mit Glasschmelze
    if (!g.lo) for (const x of [-0.24, 0.24]) g.cyl(e, x * o.w, o.v, R * 0.86, 0.13, 0.16, 0.24, 7, hex(0xd8b89a));
    const p = m.at(1, 0.9, 1.1);
    g.out.lamps.push([p[0], p[2], 5, p[1]]);
    g.out.fire.push([...m.at(1, o.v + 0.35, 0.05), 0]);
  }
  // Eisenbänder, oben ein Kranz
  const an = (t) => {
    const y = t * H;
    for (let i = 0; i < pr.length - 1; i++) if (y <= pr[i + 1][1]) return lerp(pr[i][0], pr[i + 1][0], (y - pr[i][1]) / (pr[i + 1][1] - pr[i][1]));
    return pr.at(-1)[0];
  };
  for (const t of [0.42, 0.63, 0.84]) g.cyl(f, 0, t * H, 0, an(t) + 0.05, an(t) + 0.03, 0.09, 20, IRON, 0, false);
  stein(g, () => {
    for (let i = 0, k = 10; i < k; i++) {
      const e = f.sub(0, 0, 0, (i / k) * TAU);
      g.box(e, 0, H - 0.05, R * 0.33 - 0.04, (TAU * R * 0.36) / k - 0.02, 0.22, 0.3, stoneC(r, mixc(st.lt, DARK, 0.35), 0.4));
    }
  });
  g.cyl(f, 0, H - 0.25, 0, R * 0.26, R * 0.26, 0.05, 9, hex(0x8a2c0a), K.fire);
  g.out.smoke.push(f.p(0, H + 0.2, 0));
  if (R > 1.7) g.out.smoke.push(f.p(R * 0.12, H + 0.15, R * 0.1));
  const p = f.p(0, H, 0);
  g.out.lamps.push([p[0], p[2], 3, p[1]]);
  return { H, an };
}
// Ständer im Vieleck, darüber ein Balkenkranz
function kranz(O, F, N, R, H, r, { ohne = () => 0, teil = 1 } = {}) {
  const { g, st } = O,
    ec = (i, q = R / Math.cos(Math.PI / N)) => [Math.sin(((i + 0.5) * TAU) / N) * q, Math.cos(((i + 0.5) * TAU) / N) * q];
  for (let i = 0; i < N; i++) {
    const [x, z] = ec(i),
      [x2, z2] = ec(i + 1),
      a = ((i + 0.5) * TAU) / N;
    if (!ohne(i)) {
      const e = F.sub(x, 0, z, a);
      klotz(g, e, 0, 0.28, 0, 0.22, H - 0.3, 0.22, vary(r, st.tc, 0.12));
      stein(g, () => g.box(e, 0, -0.1, 0, 0.42, 0.42, 0.42, stoneC(r, st.lt, 0.5)));
      if (!g.lo) for (const [bx, bz] of [[x2 - x, z2 - z], ((q) => [q[0] - x, q[1] - z])(ec(i - 1))]) {
        const l = Math.hypot(bx, bz);
        bar(g, F.p(x + (bx / l) * 0.08, H - 0.95, z + (bz / l) * 0.08), F.p(x + (bx / l) * 0.75, H - 0.15, z + (bz / l) * 0.75), 0.12, vary(r, st.tc, 0.12));
      }
    }
    bar(g, F.p(x, H - 0.1, z), F.p(x2, H - 0.1, z2), 0.2, vary(r, st.tc, 0.1), 0.24);
  }
  void teil;
  return ec;
}
// Schürstelle eines runden Ofens in der Holzhalle
function rundofen(O, f, R, r) {
  const { g, st } = O,
    c = mixc(st.bc, hex(0xa8553a), 0.25);
  Q.ringe(g, f, Q.profil([[R, 0], [R * 1.02, R * 0.7], [R * 0.86, R * 1.05], [R * 0.5, R * 1.36], [R * 0.3, R * 1.42]], 0.27), 0.42, c, r, { op: [] });
  for (let i = 0; i < 4; i++) {
    const m = wallMap(f.sub(0, 0, 0, (i * TAU) / 4), -1, R + 0.1, 1, R + 0.1, 0);
    Q.glutloch(g, m, 1, 0.75, Math.min(0.8, R * 0.62), 0.72, r, st.lt, { R: 5, bank: 1 });
  }
  g.cyl(f, 0, R * 1.4, 0, R * 0.28, R * 0.28, 0.06, 9, hex(0xff6a18), K.fire);
  Q.flammen(g, f.p(0, R * 1.42, 0), R * 0.2, 0.5, 10, r, 0.3);
  g.out.smoke.push(f.p(0, R * 1.6, 0));
}
export function glashuette(it, ctx) {
  const O = Q.beginn(it, ctx, 743, { roofs: ['schindel', 'schindel', 'ziegel', 'stroh', 'schiefer'], mats: ['holz'] }),
    { g, R, L, D, F, st, q } = O,
    n = clamp(it.h || 2, 1, 4),
    r = R(3),
    hv = R(50),
    kl = Math.min(L, D),
    lang = Math.max(L, D) > kl * 1.45,
    form = it.bo || Q.reihum(it, lang ? ['zwei', 'zwei', 'kegel'] : ['kegel', 'acht']),
    pl = Q.plaetze(L, D);
  let top = 6;
  Q.grund(O, 'dunkel');
  Q.hausplatz(it, F, L, D);
  // F2: x läuft mit der langen Seite
  const quer = L >= D,
    E = quer ? F : F.sub(0, 0, 0, -Math.PI / 2),
    [A, B] = quer ? [L, D] : [D, L],
    sperr = (x, z, a, b) => ((p, w) => pl.eck(p[0] - w[0], p[0] + w[0], p[1] - w[1], p[1] + w[1]))(quer ? [x, z] : [-z, x], quer ? [a, b] : [b, a]);
  if (form === 'acht') {
    // Zwei Dächer übereinander, dazwischen glühende Luken
    const N = 8,
      RR = Math.min(kl / 2 - 0.45, 8),
      H = 2.7 + n * 0.12,
      ri = RR * 0.5,
      y1 = H + (RR - ri) * 0.62,
      lh = clamp(RR * 0.24, 0.65, 1.3) + n * 0.12,
      y2 = y1 + lh,
      C = E.sub(clamp(A / 2 - RR - 0.45, 0, 99) * q.p([-1, 1]), 0, 0),
      [cx, cz] = [C.x - F.x, C.z - F.z],
      loc = [cx * F.c - cz * F.s, cx * F.s + cz * F.c];
    kranz(O, C, N, RR, H, r);
    kranz(O, C, N, ri, y2, R(4));
    Q.schirm(O, C, N, RR + 0.42, H - 0.12, ri + 0.02, y1, R(5));
    Q.schirm(O, C, N, ri + 0.5, y2 - 0.12, RR * 0.13, y2 + ri * 1.35, R(6));
    // Lamellen im Aufbau, dahinter Glut
    const lw = 2 * ri * Math.tan(Math.PI / N);
    for (let i = 0; i < N; i++) {
      const m = wallMap(C.sub(0, 0, 0, (i * TAU) / N), -lw / 2, ri, lw / 2, ri, y1);
      g.quad(m.at(0, 0, -0.2), m.at(lw, 0, -0.2), m.at(lw, lh, -0.2), m.at(0, lh, -0.2), mixc(DARK, hex(0x6a2a10), 0.6));
      Q.schein(g, m, 0.12, lw - 0.12, 0.1, lh - 0.3, -0.19, hex(0xe88a38));
      holz(g, () => {
        g.hx(m, 0, lw, -0.08, 0.1, -0.12, 0.05, st.tc);
        for (let k = 1, z = Math.max(1, Math.round(lw / 0.5)); k < z; k++) g.hx(m, (lw * k) / z - 0.04, (lw * k) / z + 0.04, 0.08, lh - 0.15, -0.1, 0, st.tc);
      });
    }
    // Rauchhaube
    const yt = y2 + ri * 1.35;
    g.cyl(C, 0, yt - 0.15, 0, RR * 0.16, RR * 0.14, 0.5, 8, mixc(st.wc, DARK, 0.3), 0, false);
    Q.schirm(O, C, N, RR * 0.26, yt + 0.42, 0.02, yt + 0.42 + RR * 0.26, R(7));
    g.out.smoke.push(C.p(RR * 0.15, yt + 0.4, 0), C.p(-RR * 0.12, yt + 0.4, RR * 0.1));
    top = yt + 1 + RR * 0.26;
    const or = clamp(RR * 0.3, 0.75, 1.75);
    rundofen(O, C.sub(0, 0.06, 0), or, R(8));
    pl.kreis(loc[0], loc[1], or + 0.5);
    // Regale zwischen den Ständern, hinten Bretterwand
    const sl = 2 * RR * Math.tan(Math.PI / N);
    for (let i = 0; i < N; i++) {
      const e = C.sub(0, 0, 0, (i * TAU) / N),
        a = e.r - F.r,
        vornS = Math.cos(a) > 0.6;
      if (vornS || (i % 2 && R(9, i).is(0.35))) continue;
      const f = e.sub(0, 0.06, RR - 0.32, 0);
      if (i % 2 || R(10, i).is(0.5)) glasregal(g, f, sl * 0.78, 1.7, R(11, i), st);
      else T.wand(g, wallMap(e, -sl / 2, RR - 0.05, sl / 2, RR - 0.05, 0), sl, 0.05, 1.25, 'holz', [], st, R(12, i));
    }
    for (const a of RR > 2.6 ? [0.5, 2.6, -1.3] : [0.5]) {
      const d = or + (RR - or) * 0.62;
      blaeser(O, F.sub(loc[0] + Math.sin(a) * d, 0.06, loc[1] + Math.cos(a) * d, a + 1.75), R(13, a * 10));
    }
  } else {
    // Kegel mit angebauter offener Halle
    const zwei = form === 'zwei' && A > B * 1.15 && A > 7.5,
      KR = zwei ? clamp(B * 0.26, 1.1, 3) : clamp(kl * (kl < 7.5 ? 0.25 : 0.235), 1.15, 4),
      KH = KR * (R(4).r(2.9, 3.35) - (KR > 3 ? 0.35 : 0)) + n * 0.9 - (zwei ? 0.6 : 0),
      sx = q.p([-1, 1]),
      H = 2.75,
      N = 8,
      vorn = (C) => (i) => Math.cos(C.r + (i * TAU) / N - F.r) > 0.9;
    const einer = (C, kr, kh, nr, ab) => {
      const z = kegel(O, C.sub(0, 0.04, 0), kr, kh, R(nr), { n: kr > 1.9 ? 6 : 5, dreh: F.r - C.r + 0.0 });
      top = Math.max(top, kh + 0.6);
      return z.an(ab / kh) + 0.02;
    };
    if (!zwei) {
      const RR = Math.min(kl / 2 - 0.45, KR + 3.4),
        cx = clamp(A / 2 - RR - 0.45, 0, 99) * sx,
        C = E.sub(cx, 0, 0),
        an = H + (RR - KR) * 0.66,
        ri = einer(C, KR, KH, 14, an);
      kranz(O, C, N, RR, H, r);
      Q.schirm(O, C, N, RR + 0.42, H - 0.12, ri - 0.05, an + (KR - ri) * 0.4, R(5), { weg: vorn(C) }); // vorn offen, damit man in die Glut sieht
      sperr(cx, 0, KR + 0.6, KR + 0.6);
      const sl = 2 * RR * Math.tan(Math.PI / N);
      for (let i = 0; i < N; i++) {
        const e = C.sub(0, 0, 0, (i * TAU) / N);
        if (Math.cos(e.r - F.r) > 0.6 || R(9, i).is(0.25)) continue;
        glasregal(g, e.sub(0, 0.06, RR - 0.36), sl * 0.78, 1.75, R(11, i), st);
      }
      const p = [C.x - F.x, C.z - F.z],
        loc = [p[0] * F.c - p[1] * F.s, p[0] * F.s + p[1] * F.c];
      for (const a of RR - KR > 1.5 ? [0.55, -0.6, 2.4] : [0.52]) blaeser(O, F.sub(loc[0] + Math.sin(a) * lerp(KR, RR, 0.72), 0.06, loc[1] + Math.cos(a) * lerp(KR, RR, 0.72), a + 1.7), R(13, a * 10));
    } else {
      // Zwei ungleiche Kegel an den Enden, dazwischen die Halle
      const k2 = KR * 0.78,
        xa = -sx * (A / 2 - KR - 0.3),
        xb = sx * (A / 2 - k2 - 0.3),
        x0 = xa + sx * KR * 0.72,
        x1 = xb - sx * k2 * 0.72,
        hl = Math.abs(x1 - x0),
        hd = Math.min(B - 0.9, 7);
      const vz = quer ? -(B - 0.9 - hd) / 2 : 0;
      einer(E.sub(xa, 0, vz), KR, KH, 14, 1);
      einer(E.sub(xb, 0, vz), k2, KH * 0.74, 15, 1);
      sperr(xa, vz, KR + 0.5, KR + 0.5);
      sperr(xb, vz, k2 + 0.5, k2 + 0.5);
      const HF = E.sub((x0 + x1) / 2, 0, vz),
        HH = Q.halle(O, HF, hl, hd, H + 0.25, { p: clamp(5.5 / hd, 0.7, 1.2), feld: 2.7, ohne: (s, i) => s % 2 === 1 && i > 0, winr: 0 });
      top = Math.max(top, HH.ridge);
      for (const s of [-1, 1]) {
        const m = wallMap(HF, s > 0 ? hl / 2 : -hl / 2, 0, s > 0 ? hl / 2 : -hl / 2, 1);
        void m;
      }
      // Regalwand hinten, Bläser vorn
      const hinten = quer ? -1 : q.p([-1, 1]),
        k = Math.max(1, Math.floor(hl / 2.3));
      for (let i = 0; i < k; i++) glasregal(g, HF.sub(((i + 0.5) / k - 0.5) * hl, 0.06, hinten * (hd / 2 - 0.5), hinten < 0 ? 0 : Math.PI), (hl / k) * 0.8, 1.85, R(11, i), st);
      sperr((x0 + x1) / 2, vz + hinten * (hd / 2 - 0.4), hl / 2, 0.5);
      for (let i = 0; i < Math.min(3, k); i++) blaeser(O, HF.sub(((i + 0.5) / Math.min(3, k) - 0.5) * hl * 0.8, 0.06, -hinten * hd * 0.12, hinten < 0 ? 0.5 + i : 2.6 + i), R(13, i));
    }
  }
  // Hof: Regale mit Ware, Holz, Sand, Kisten mit Scherben
  const kisten = (f, r) => {
    Q.mini.crate(g, f, Q.rng(3));
    g.box(f, 0, 0.36, 0, 0.42, 0.06, 0.42, hex(0xc9b26a));
    for (let i = 0; i < 4; i++) glas(g, f, r.r(-0.13, 0.13), 0.4, r.r(-0.13, 0.13), 0.8, r);
  };
  Q.phase(() => {
    if (Math.min(L, D) > 6) {
      const s = pl.such(hv, 0.85, 0.4, [-L / 2, L / 2, D * 0.2, D / 2]);
      if (s) glasregal(g, F.sub(s[0], 0.05, s[1] - 0.1), 1.5, 1.45, hv, st, { dach: 1 });
    }
    const h = pl.such(hv, 0.8, 0.35);
    if (h) Q.holzstoss(g, F.sub(h[0], 0.05, h[1], h[1] < 0 ? Math.PI : 0), 1.5, 0.9, hv);
    Q.fuelle(O, pl, hv, Q.misch([
      [0.45, kisten],
      [0.45, kisten],
      [0.6, (f, r) => { g.cyl(f, 0, 0, 0, 0.55, 0.06, 0.42, 9, hex(0xdccb9a)); g.tube(f.p(0.1, 0.25, 0.1), f.p(0.45, 1.05, 0.3), 0.022, PAL.wood[1], 4); }],
      [0.36, (f, r) => Q.fass(g, f, r)],
      [0.4, (f, r) => { g.cyl(f, 0, 0, 0, 0.3, 0.33, 0.45, 10, PAL.wood[1], 0, false); g.cyl(f, 0, 0.38, 0, 0.3, 0.3, 0.03, 10, hex(0x2f6f78)); }],
      [0.42, (f, r) => { for (let i = 0; i < 7; i++) g.sphere(f.p(r.r(-0.28, 0.28), 0.09, r.r(-0.28, 0.28)), 0.12, 0.1, 0.12, vary(r, r.p(FARBE), 0.15), 0, 5, 3); }],
    ], hv), clamp(Math.round((L * D) / 14), 3, 26));
    if (!g.lo) for (const e of L > 7 ? [-1, 1] : [1]) if (pl.frei(e * (L / 2 - 0.3), D / 2 - 0.3, 0.2)) Q.standlampe(g, F.sub(e * (L / 2 - 0.3), 0.03, D / 2 - 0.3, e > 0 ? Math.PI : 0), hv);
  }, 2)(g);
  Q.hofstufen(O, 0, 1.6, R(51));
  void B2; void M; void GOLD; void Frame; void G;
  g.out.top = O.y0 + top;
  return g;
}
