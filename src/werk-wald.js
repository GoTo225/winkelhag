// Köhlerei und Wagnerei
import { G, Frame, wallMap, rectSides, boxMap, K, M } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, noise } from './util.js';
import * as P from './parts.js';
import { mini } from './props.js';
import { WL } from './shade.js';
import { wing, roof, creeper, dormer, tools, toPath, rough } from './build2.js';
import { hausplatz, anfang, bar, klotz, halle, plaetze, streu, kram, boden, stamm, stammlager, bretter, haufen, leiter, werkbank, FRISCH, RINDE, STIRN } from './werk-teile.js';
import { local0, zaunrund, hackklotz } from './werk-wasser.js';
const { PAL, IRON } = P,
  KOHLE = hex(0x26221f),
  g0 = (m, u, o, v = 0) => {
    const a = m.at(u, v, o),
      b = m.at(u, v, o + 1);
    return new Frame(a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2]));
  };
// ---------- Köhlerei ----------
// Meiler: Holzkranz unten, darüber Erde und Rasensoden, oben und an den Seiten Rauch. lang: Halbmesser entlang x
// fertig: 1 brennt, kleiner: noch im Bau, man sieht die Scheite stehen
function meiler(g, f, R, lang, H, r, fertig, gy) {
  const mk = g.mk,
    P1 = (a, t, o = 0) => {
      // t: 0 Fuß, 1 Spitze. Runder Kegel, bei lang in die Breite gezogen
      const q = 1 - Math.pow(t, 1.75),
        si = Math.sin(a),
        x = si * (R * q + o) + lang * clamp(si * 1.6, -1, 1) * (0.55 + 0.45 * q);
      return [x, t * H + o * 0.6, Math.cos(a) * (R * q + o)];
    },
    L = TAU * R + lang * 4,
    boden = (x, z) => ((p) => gy(p[0], p[2]) - f.y)(f.p(x, 0, z));
  // Scheite rundum, unten sichtbar
  const n = Math.round(L / 0.2),
    bis = fertig < 1 ? 0.42 : 0.17;
  for (let i = 0; i < n; i++) {
    const a = ((i + r.r(-0.2, 0.2)) / n) * TAU,
      p = P1(a, 0, r.r(-0.05, 0.05)),
      q = P1(a, bis + r.r(0, 0.05), 0.02);
    p[1] = boden(p[0], p[2]) - 0.1;
    bar(g, f.p(...p), f.p(...q), r.r(0.13, 0.19), vary(r, i % 4 ? r.p(RINDE) : STIRN, 0.15), r.r(0.1, 0.15));
  }
  // Mantel aus Soden: Reihen von unten nach oben, bei einem halben Meiler nur hinten
  const zeilen = Math.max(5, Math.round((H * 1.5) / 0.27)),
    erde = r.p([hex(0x6b5640), hex(0x5e4d3a), hex(0x75603f)]),
    ph = r() * 40,
    gras = r.p([hex(0x5c6b34), hex(0x4f5f30), hex(0x66703a)]);
  for (let j = 0; j < zeilen; j++) {
    const t0 = lerp(0.13, 0.985, j / zeilen),
      t1 = lerp(0.13, 0.985, (j + 1) / zeilen),
      k = Math.max(6, Math.round((L * (1 - Math.pow(t0, 1.75))) / 0.38)),
      o = (j % 2) * 0.5;
    for (let i = 0; i < k; i++) {
      const a = ((i + o) / k) * TAU,
        b = ((i + o + 1) / k) * TAU,
        m = (a + b) / 2;
      if (fertig < 1 && (t0 > 0.72 || Math.cos(m) > 0.3 - t0 * 0.6)) continue;
      const d = 0.05 + r() * 0.05,
        n1 = noise(Math.sin(m) * 2.2 + ph, Math.cos(m) * 2.2 + t0 * 3 + ph),
        c = vary(r, mixc(mixc(erde, gras, clamp((n1 - 0.42) * 5) * (1 - t0 * 0.6)), hex(0x2f2822), clamp(t0 * 1.6 - 0.75) * 0.8), 0.13),
        e = 0.008;
      g.mk = M.stone;
      g.hex8([f.p(...P1(a, t0, -0.12)), f.p(...P1(b, t0, -0.12)), f.p(...P1(b, t1, -0.12)), f.p(...P1(a, t1, -0.12)), f.p(...P1(a + e, t0 - 0.012, d)), f.p(...P1(b - e, t0 - 0.012, d)), f.p(...P1(b - e, t1, d * 0.8)), f.p(...P1(a + e, t1, d * 0.8))], c, 0, 1);
      if (r.is(0.22) && t0 < 0.6) g.leaf(f.p(...P1(m, t0, 0.1)), 0.24, [Math.sin(m), 0.6, Math.cos(m)], vary(r, gras, 0.2), K.solid);
    }
  }
  g.mk = mk;
  if (fertig < 1) {
    // innen: stehende Scheite in zwei Lagen um den Schacht
    for (const [y, h, q] of [[0, H * 0.52, 0.86], [H * 0.5, H * 0.42, 0.56]]) {
      const N = Math.round((L * q) / 0.17);
      for (let i = 0; i < N; i++) {
        const a = (i / N) * TAU;
        if (Math.cos(a) < -0.25) continue;
        for (const s of y ? [1] : [1, 0.82]) {
          const p = P1(a, 0, 0),
            k = q * s;
          bar(g, f.p(p[0] * k, y + 0.03, p[2] * k), f.p(p[0] * k * 0.84, y + h * r.r(0.9, 1.04), p[2] * k * 0.84), r.r(0.12, 0.17), vary(r, r.is(0.35) ? STIRN : r.p(RINDE), 0.15), 0.12);
        }
      }
    }
    for (let i = 0; i < 3; i++) g.tube(f.p(Math.sin(i * 2.1) * 0.12, H * 0.5, Math.cos(i * 2.1) * 0.12), f.p(Math.sin(i * 2.1) * 0.1, H * 1.18, Math.cos(i * 2.1) * 0.1), 0.045, vary(r, RINDE[1], 0.1), 5);
  } else {
    // Öffnung oben, Rauchlöcher mit Glut
    const q = f.p(0, H - 0.04, 0),
      e = new Frame(q[0], q[1], q[2]);
    for (let i = 0; i < 9; i++) rough(g, ...e.p(Math.sin(i * 0.7) * 0.24, 0.02, Math.cos(i * 0.7) * 0.24), 0.2, hex(0x3a302a), r, 0.7);
    g.cyl(e, 0, 0.0, 0, 0.2, 0.18, 0.1, 8, hex(0x120d0a));
    g.box(e, 0, 0.08, 0, 0.18, 0.03, 0.18, hex(0xff6a18), K.fire);
    g.out.smoke.push(e.p(0, 0.2, 0));
    if (lang) for (const s of [-1, 1]) g.out.smoke.push(f.p(s * lang * 0.8, H * 0.95, 0));
    const N = 3 + r.i(3);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU + r.r(-0.3, 0.3),
        p = P1(a, 0.4, 0.09),
        v = f.p(...p),
        k = new Frame(v[0], v[1], v[2], f.r + a);
      g.sphere(v, 0.1, 0.09, 0.1, hex(0x15100d), 0, 6, 4);
      g.box(k, 0, -0.03, 0.05, 0.08, 0.06, 0.06, hex(0xff5a12), K.fire);
      if (i < 3) g.out.smoke.push(k.p(0, 0.05, 0.08));
    }
    g.out.fire.push([...f.p(0, H, 0), 1]);
    g.out.lamps.push([f.x, f.z, R + 2.2, f.y + H * 0.6]);
  }
  return H;
}
// Köhlerhütte: 0 Kegel aus Stangen, 1 Nurdach, 2 Blockhütte. Tür nach +z
function huette(g, f, s, art, st, r) {
  const mk = g.mk;
  if (art === 0) {
    const R = 1.25 * s,
      H = 2.7 * s,
      n = Math.round(R * 17),
      rinde = r.is(0.6);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        tuer = Math.cos(a) > 0.87;
      const p = [Math.sin(a) * R, -0.35, Math.cos(a) * R],
        k = tuer ? 0.52 : 0,
        q = [Math.sin(a + 0.15) * -0.16, H * r.r(1.02, 1.12), Math.cos(a + 0.15) * -0.16],
        z = (t) => [0, 1, 2].map((j) => lerp(p[j], q[j], t));
      g.tube(f.p(...z(k)), f.p(...z(1)), 0.065, vary(r, r.p(RINDE), 0.16), 5);
    }
    // Deckung aus Rinde oder Soden
    const zl = Math.round(H / 0.42);
    for (let j = 0; j < zl; j++) {
      const t0 = j / zl,
        t1 = Math.min(0.93, (j + 1.25) / zl),
        k = Math.max(5, Math.round((R * (1 - t0) * TAU) / 0.45));
      for (let i = 0; i < k; i++) {
        const a = ((i + (j % 2) * 0.5) / k) * TAU,
          b = a + (TAU / k) * 1.02,
          m = Math.cos((a + b) / 2);
        if ((m > 0.8 && t0 < 0.5) || r.is(0.06)) continue;
        const q = (x, t, o) => f.p(Math.sin(x) * (R * (1 - t) + 0.07 + o), H * 1.03 * t, Math.cos(x) * (R * (1 - t) + 0.07 + o)),
          o = r() * 0.03;
        g.mk = M.wood;
        g.hex8([q(a, t0, -0.02), q(b, t0, -0.02), q(b, t1, -0.02), q(a, t1, -0.02), q(a, t0 - 0.02, 0.06 + o), q(b, t0 - 0.02, 0.06 + o), q(b, t1, 0.02), q(a, t1, 0.02)], vary(r, rinde ? r.p(RINDE) : r.p([hex(0x5c6b34), hex(0x4a3b2c), hex(0x4f5f30)]), 0.16), 0, 1);
      }
    }
    // Eingang mit Fell
    for (const x of [-0.42, 0.42]) bar(g, f.p(x * s, 0, R + 0.12), f.p(x * s * 0.8, 1.5 * s, R * 0.52 + 0.12), 0.11, vary(r, PAL.timber[1], 0.1));
    bar(g, f.p(-0.5 * s, 1.48 * s, R * 0.53 + 0.12), f.p(0.5 * s, 1.48 * s, R * 0.53 + 0.12), 0.11, vary(r, PAL.timber[1], 0.1));
    const D1 = (x, y) => f.p(x, y, lerp(R + 0.02, R * 0.52, y / (1.5 * s)));
    g.quad(D1(-0.4 * s, 0.02), D1(0.4 * s, 0.02), D1(0.32 * s, 1.46 * s), D1(-0.32 * s, 1.46 * s), P.DARK);
    g.mk = mk;
    return H;
  }
  if (art === 1) {
    // Nurdach bis zum Boden
    const L = 2.9 * s,
      D = 1.25 * s,
      F = f.sub(0, 0, 0, Math.PI / 2),
      RF = roof(g, F, { L, D, y: 0.15, p: 1.75, ov: 0.12, ox: 0.25, kind: r.p(['stroh', 'schindel', 'stroh']), col: r.p([...PAL.stroh.slice(1, 4)]), mat: 'holz', pc: st.wc, tc: st.tc, seed: r.i(1e6), winr: 0, sag: 0.12 });
    const m = wallMap(f, -D, L / 2, D, L / 2, 0.02);
    P.door(g, m, D, r, { paint: st.pt, frame: st.tc, arch: false, w: 0.72, h: 1.4, step: false });
    for (const s1 of [-1, 1]) bar(g, f.p(s1 * (D + 0.12), -0.1, L / 2 + 0.22), f.p(-s1 * 0.22, RF.ridge + 0.3, L / 2 + 0.22), 0.13, vary(r, st.tc, 0.1));
    g.mk = mk;
    return RF.ridge;
  }
  // Blockhütte aus Rundstämmen
  const w = 2.9 * s,
    d = 2.4 * s,
    h = 1.75 * s,
    k = Math.round(h / 0.23);
  for (let i = 0; i < k; i++) {
    const y = 0.11 + i * 0.23;
    for (const e of [-1, 1]) {
      stamm(g, f.p(-w / 2 - 0.2, y, e * (d / 2)), f.p(w / 2 + 0.2, y, e * (d / 2)), 0.125, r, 7);
      stamm(g, f.p(e * (w / 2), y + 0.11, -d / 2 - 0.2), f.p(e * (w / 2), y + 0.11, d / 2 + 0.2), 0.12, r, 7);
    }
  }
  const m = wallMap(f, -w / 2, d / 2 + 0.1, w / 2, d / 2 + 0.1, 0.02);
  P.door(g, m, w * 0.33, r, { paint: st.pt, frame: st.tc, arch: false, w: 0.78, h: 1.5, step: false });
  P.win(g, m, w * 0.75, 0.75, 0.5, 0.5, r, { frame: st.tc });
  const rk = r.p(['stroh', 'schindel']);
  const RF = roof(g, f, { L: w, D: d / 2, y: h + 0.12, p: 0.95, ov: 0.5, ox: 0.4, kind: rk, col: r.p(PAL[rk]), mat: 'holz', pc: st.wc, tc: st.tc, seed: r.i(1e6), winr: 0, sag: 0.12 });
  const x = -w * 0.3;
  P.stack(g, f, x, h * 0.9, -d * 0.2, RF.ridge - h * 0.9 + 0.35, 0.42, 0.42, r, PAL.stone[1]);
  g.mk = mk;
  return RF.ridge + 0.4;
}
// Klafter: Scheite zwischen zwei Pfosten
function klafter(g, f, L, H, r) {
  for (const s of [-1, 1]) {
    klotz(g, f, s * L * 0.5, -0.1, 0, 0.1, H + 0.3, 0.1, vary(r, RINDE[1], 0.12));
    bar(g, f.p(s * (L * 0.5 + 0.45), 0, 0), f.p(s * L * 0.5, H * 0.75, 0), 0.075, vary(r, RINDE[1], 0.12));
  }
  for (const z of [-0.3, 0.3]) klotz(g, f, 0, 0, z, L, 0.09, 0.1, vary(r, RINDE[2], 0.12));
  const R = 0.105,
    n = Math.max(2, Math.floor((L - 0.1) / (R * 2.02)));
  for (let j = 0; j < Math.floor((H - 0.1) / (R * 1.78)); j++)
    for (let i = 0; i < n - (j % 2); i++) {
      if (j * R * 1.78 > H * 0.75 && r.is(0.25)) continue;
      const x = (i - (n - 1 - (j % 2)) / 2) * R * 2.02,
        y = 0.09 + R + j * R * 1.78,
        a = 0.45 + r() * 0.06;
      g.tube(f.p(x, y, -a), f.p(x, y, a), R * r.r(0.85, 1.02), vary(r, r.p(RINDE), 0.16), 5);
      for (const s of [-1, 1]) {
        const p = (k) => f.p(x + Math.cos(k * 1.571) * R * 0.92, y + Math.sin(k * 1.571) * R * 0.92, s * (a + 0.004)),
          v = f.p(0, 0, s),
          o = f.p(0, 0, 0);
        g.quad(p(0), p(s), p(2), p(s < 0 ? 1 : 3), vary(r, STIRN, 0.16), 0, null, 0.3, [v[0] - o[0], 0, v[2] - o[2]]);
      }
    }
}
const kohlsack = (g, f, r) => {
  mini.sack(g, f, r);
  g.sphere(f.p(0, 0.58, 0), 0.11, 0.07, 0.11, KOHLE, 0, 6, 4);
};
function kohlhaufen(g, f, R, r) {
  haufen(g, f, R, R * 0.6, KOHLE, r, Math.round(40 * R), 0.17);
  bar(g, f.p(R * 0.6, 0.1, 0.1), f.p(R * 1.1, 1.3, -0.15), 0.045, vary(r, PAL.wood[0], 0.1));
  g.hx(boxMap(f), R * 0.45, R * 0.75, 0.0, 0.3, 0.04, 0.08, IRON);
}
export function koehler(it, ctx) {
  // Waldboden: alles steht einzeln auf dem Gelände, kein Sockel
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 41, ...a),
    q = R(1),
    near = toPath(it, ctx),
    s = near ? near.s : 0,
    w = s % 2 ? it.d : it.w,
    d = s % 2 ? it.w : it.d,
    F0 = new Frame(it.x, 0, it.z, (it.rot || 0) + (s * Math.PI) / 2),
    st = { wc: q.p(PAL.wood), tc: q.p(PAL.timber), pt: q.p(PAL.paint), lt: PAL.stone[1], sc: PAL.stone[q.i(5)] },
    r = R(20),
    pl = plaetze(w, d),
    on = (x, z, rot = 0, tief = 0) => {
      const p = F0.p(x, 0, z);
      return new Frame(p[0], Math.max(ctx.h(p[0], p[2]) - tief, WL + 0.1), p[2], F0.r + rot);
    };
  let form = it.form || q.p(['rund', 'lang', 'zwei', 'rund', 'zwei']);
  const kl = Math.min(w, d);
  // schwarzer Boden rund um den Meiler
  const fleck = (x, z, a, c) => {
    const n = 22,
      up = [0, 1, 0],
      P1 = (i, k) => {
        const t = (i / n) * TAU,
          o = k * a * (0.88 + 0.14 * Math.sin(t * 3 + a) + 0.08 * Math.sin(t * 7)),
          X = clamp(x + Math.sin(t) * o, -w / 2 - 0.2, w / 2 + 0.2),
          Z = clamp(z + Math.cos(t) * o, -d / 2 - 0.2, d / 2 + 0.2),
          p = F0.p(X, 0, Z);
        return [p[0], ctx.h(p[0], p[2]) + 0.045 - k * 0.012, p[2]];
      };
    for (let i = 0; i < n; i++) for (const [a0, a1, k] of [[0, 0.62, 0], [0.62, 0.84, 0.35], [0.84, 1, 0.7]]) g.quad(P1(i, a0), P1(i + 1, a0), P1(i + 1, a1), P1(i, a1), vary(r, mixc(c, hex(0x94866a), k), 0.1), 0, null, 0.3, up);
  };
  const hs0 = clamp(kl / 6.6, 0.76, 1.15);
  let hs = hs0; // Größe der Hütte
  const h = clamp(it.h || 2, 1, 4),
    hut = q.i(3),
    sg = q.p([-1, 1]),
    // zwei Meiler nur, wenn daneben noch die Hütte Platz hat
    a2 = kl > 6.4 ? Math.min(kl * 0.26, 2.4, (Math.max(w, d) - 3.3 * hs - 0.4) / 2) : Math.min(kl * 0.27, (Math.max(w, d) - 3.2 * hs - 1.4) / 3.72);
  if (form === 'zwei' && a2 < 0.95) form = 'rund';
  if (form === 'lang' && Math.max(w, d) < 2 * clamp(kl * 0.24, 0.95, 1.9) + 3.3 * hs + 1.9) form = 'rund';
  let top = 2;
  const mei = (x, z, a, lang, fertig, k, rot = 0) => {
    const H = a * (0.72 + h * 0.13),
      // tiefste Stelle unterm Rand zählt nicht: die Scheite reichen bis zum Boden
      f = on(x, z, rot);
    fleck(x, z, a + lang * 0.7 + 0.75, hex(0x4a4744));
    meiler(g, f, a, lang, H, R(30 + k), fertig, ctx.h);
    const [bx, bz] = rot ? [a, a + lang] : [a + lang, a];
    pl.eck(x - bx - 0.15, x + bx + 0.15, z - bz - 0.15, z + bz + 0.15);
    // Leiter lehnt am Mantel
    if (H > 1.1) {
      const t = R(40 + k).r(-0.7, 0.7) + (fertig < 1 ? Math.PI : 0),
        u = [Math.sin(t), Math.cos(t)],
        b = f.p(u[0] * (a + 0.45) + (lang ? 0 : 0), 0, u[1] * (a + 0.45)),
        e = f.p(u[0] * a * 0.42, H * 0.96, u[1] * a * 0.42);
      b[1] = ctx.h(b[0], b[2]);
      leiter(g, b, e, r);
    }
    top = Math.max(top, f.y - ctx.y0 + H);
  };
  const quer = w >= d;
  let hx, hz;
  if (form === 'lang') {
    const a = clamp(kl * 0.24, 0.95, 1.9),
      lang = clamp((Math.max(w, d) - 2 * a - (quer ? 3.4 : 1)) / 2, 0.7, 3.4);
    if (quer) {
      mei(sg * (w / 2 - a - lang - 0.5), -d / 2 + a + 0.5, a, lang, 1, 0);
      hx = -sg * (w / 2 - 1.55 * hs - 0.1);
      hz = -d / 2 + 1.5 * hs + 0.2;
    } else {
      mei(sg * (w / 2 - a - 0.45), -d / 2 + a + lang + 0.4, a, lang, 1, 0, Math.PI / 2);
      hx = -sg * (w / 2 - 1.55 * hs);
      hz = -d / 2 + 1.5 * hs + 0.2;
    }
  } else if (form === 'zwei') {
    const b = a2 * 0.84,
      a = a2,
      // in tiefen Höfen steht der zweite schräg davor, sonst daneben
      v = kl > 6.4 ? d - a - b - 0.9 : 0,
      e = a + b + 0.5,
      k = Math.sqrt(Math.max(0, e * e - v * v));
    mei(sg * (w / 2 - a - 0.4), -d / 2 + a + 0.5, a, 0, 1, 0);
    if (quer) mei(sg * (w / 2 - a - 0.4 - Math.max(k, 0.3)), v ? d / 2 - b - 0.4 : Math.min(d / 2 - b - 0.45, -d / 2 + a + 1), b, 0, 0.5, 1);
    else mei(sg * (w / 2 - b - 0.4), -d / 2 + a + 0.5 + e, b, 0, 0.5, 1);
    hx = -sg * (w / 2 - 1.55 * hs);
    hz = -d / 2 + 1.5 * hs + 0.2;
  } else {
    const a = clamp(Math.min(kl * 0.32, (Math.max(w, d) - 3.5 * hs - 0.5) / 2), 0.95, 2.6);
    mei(sg * Math.max(0, w / 2 - a - 0.3), Math.min(0, -d / 2 + a + 0.35 + (quer ? kl * 0.04 : 0)), a, 0, 1, 0);
    hx = -sg * (w / 2 - 1.5 * hs);
    hz = quer ? Math.min(-d / 2 + 1.6 * hs + kl * 0.1, d / 2 - 1.6 * hs - 0.7) : d / 2 - 1.75 * hs;
    if (pl.frei(hx, hz, 1.2 * hs) === false) hz = d / 2 - 1.5 * hs - 0.5;
  }
  // Hütte
  const art = it.hut ?? hut;
  let ha,
    hb,
    gut = false;
  // passt sie nicht, wird sie kleiner oder rückt an eine freie Stelle
  for (const k of [1, 0.86, 0.72]) {
    hs = hs0 * k;
    ha = [1.4, 1.35, 1.6][art] * hs;
    hb = [1.4, 1.6, 1.4][art] * hs;
    if ((gut = pl.frei(hx, hz, ha * 0.92, hb * 0.92))) break;
    const p = pl.such(R(50), ha, hb);
    if (p) [hx, hz] = p;
    if ((gut = !!p)) break;
  }
  if (gut) {
    pl.eck(hx - ha, hx + ha, hz - hb, hz + hb + 0.7);
    // am Hang gilt die höchste Ecke, darunter Steine
    let y = -1e9,
      lo = 1e9;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) {
      const p = F0.p(hx + a * ha * 0.85, 0, hz + b * hb * 0.85),
        k = ctx.h(p[0], p[2]);
      y = Math.max(y, k);
      lo = Math.min(lo, k);
    }
    const f = on(hx, hz, -Math.sign(hx) * r.r(-0.1, 0.25));
    f.y = Math.max(y, WL + 0.2) + 0.02;
    if (art === 0) f.y = lerp(lo, y, 0.4);
    else if (y - lo > 0.12)
      for (const m of rectSides(f, ha * 0.92, hb * 0.92, 0)) P.stone(g, m, m.L, lo - y - 0.3, 0.02, [], st.sc, r, { t: 0.35 });
    hausplatz(it, f, ha * 1.7, hb * 1.7);
    top = Math.max(top, f.y - ctx.y0 + huette(g, f, hs, art, st, R(51)));
    if (art === 2) g.out.smoke.push(f.p(-2.9 * hs * 0.3, 2.75 * hs + 0.55, -2.4 * hs * 0.2));
    const t = f.p(ha * 0.75, 0, hb + 0.3);
    if (ctx.h(t[0], t[2]) > WL) {
      const e = new Frame(t[0], ctx.h(t[0], t[2]), t[2], f.r);
      klotz(g, e, 0, -0.1, 0, 0.1, 1.9, 0.1, vary(r, st.tc, 0.1));
      P.lantern(g, { at: (u, v, o) => e.p(u, v, o + 0.05) }, 0, 1.45, r);
    }
  }
  // Holz, Kohle, Säcke, Karren
  const B = [-w / 2 + 0.1, w / 2 - 0.1, -d / 2 + 0.1, d / 2 - 0.1],
    um = (a, fn) => [a, (f, e) => {
      const p = [f.x, f.z];
      f.y = Math.max(ctx.h(...p), WL + 0.1);
      fn(f, e);
    }],
    l = [
      um(1.0, (f) => klafter(g, f, 1.5, r.r(0.9, 1.35), r)),
      um(0.65, (f) => kohlhaufen(g, f, 0.58, r)),
      um(0.6, (f) => { for (const [x, z] of [[-0.28, 0], [0.28, 0.1], [0, -0.36]]) kohlsack(g, f.sub(x, 0, z, r() * 6), r); }),
      um(0.72, (f) => hackklotz(g, f, r)),
      um(1.0, (f) => klafter(g, f, 1.6, r.r(0.8, 1.2), r)),
      um(0.36, (f) => mini.barrel(g, f, r)),
      um(1.05, (f) => kohlkarre(g, f, r)),
      um(0.8, (f) => { stamm(g, f.p(-0.75, 0.2, 0), f.p(0.75, 0.2, 0), 0.2, r, 8); }),
      um(0.95, (f) => stammlager(g, f, 1.75, 1.1, r, 2)),
      um(0.55, (f) => feuer(g, f, r)),
    ];
  streu(g, F0, pl, r, l, clamp(Math.round((w * d) / 7), 3, 16), B);
  fleck(hx * 0.4, hz * 0.4, Math.min(w, d) * 0.36, hex(0x7f735f));
  g.out.door = F0.p(0, 0, d / 2 + 0.7);
  g.out.door[1] = ctx.h(g.out.door[0], g.out.door[2]);
  g.out.top = ctx.y0 + top + 0.6;
  return g;
}
function feuer(g, f, r) {
  for (let i = 0; i < 9; i++) rough(g, ...f.p(Math.sin(i * 0.7) * 0.38, 0, Math.cos(i * 0.7) * 0.38), 0.24, PAL.stone[i % 5], r);
  for (let i = 0; i < 4; i++) g.tube(f.p(Math.sin(i * 1.57) * 0.3, 0.04, Math.cos(i * 1.57) * 0.3), f.p(-Math.sin(i * 1.57) * 0.05, 0.26, 0), 0.05, vary(r, RINDE[i], 0.12), 5);
  for (let i = 0; i < 8; i++) g.leaf(f.p(r.r(-0.13, 0.13), 0.14 + r() * 0.26, r.r(-0.13, 0.13)), 0.24, [0, 1, 0], r.p([hex(0xffa028), hex(0xff6a12), hex(0xffd45a)]), K.fire);
  // Dreibein mit Topf
  for (let i = 0; i < 3; i++) g.tube(f.p(Math.sin(i * 2.09) * 0.5, 0, Math.cos(i * 2.09) * 0.5), f.p(0, 1.25, 0), 0.025, PAL.wood[1], 4);
  g.tube(f.p(0, 1.2, 0), f.p(0, 0.75, 0), 0.012, IRON, 3);
  g.sphere(f.p(0, 0.62, 0), 0.17, 0.15, 0.17, IRON, 0, 8, 5);
  g.out.fire.push(f.p(0, 0.35, 0));
  g.out.lamps.push([f.x, f.z, 4, f.y + 0.4]);
}
function kohlkarre(g, f, r) {
  const c = r.p(PAL.wood);
  for (const s of [-1, 1]) {
    mini.wheel(g, f.sub(s * 0.6, 0, 0, Math.PI / 2), r, 0.4);
    bar(g, f.p(s * 0.4, 0.5, -0.7), f.p(s * 0.34, 0.6, 1.5), 0.08, vary(r, c, 0.12));
    for (let i = 0; i < 6; i++) bar(g, f.p(s * 0.42, 0.52, -0.62 + i * 0.24), f.p(s * 0.52, 0.98, -0.62 + i * 0.24), 0.05, vary(r, c, 0.14));
    bar(g, f.p(s * 0.52, 0.96, -0.72), f.p(s * 0.52, 0.96, 0.68), 0.06, vary(r, c, 0.12));
  }
  klotz(g, f, 0, 0.5, 0, 0.84, 0.05, 1.35, vary(r, c, 0.12));
  g.tube(f.p(-0.68, 0.4, 0), f.p(0.68, 0.4, 0), 0.04, IRON, 5);
  klotz(g, f, 0, 0, 1.25, 0.06, 0.58, 0.06, vary(r, c, 0.1));
  haufen(g, f.sub(0, 0.52, 0), 0.4, 0.5, KOHLE, r, 22, 0.16);
}
// ---------- Wagnerei und Zimmerei ----------
// Wagen im Bau. fertig: 0 nur Gestell, 1 mit Kasten, 2 mit Plane
function wagen(g, f, r, fertig, st) {
  const c = r.p(FRISCH),
    h = () => vary(r, c, 0.1),
    R = 0.52;
  const rad = [[-0.95, -1], [-0.95, 1], [0.95, 1], [0.95, -1]];
  rad.forEach(([x, s], i) => {
    if (fertig < 1 && i > 1) return;
    mini.wheel(g, f.sub(x, 0, s * 0.72, 0), r, R);
  });
  for (const x of [-0.95, 0.95]) {
    klotz(g, f, x, R - 0.07, 0, 0.14, 0.14, 1.5, h());
    klotz(g, f, x, R + 0.07, 0, 0.12, 0.16, 1.05, h());
  }
  // vorn noch auf Böcken
  if (fertig < 1) for (const s of [-1, 1]) for (const e of [-1, 1]) bar(g, f.p(0.95 + e * 0.28, 0, s * 0.5), f.p(0.95, R - 0.06, s * 0.42), 0.09, vary(r, st.tc, 0.12));
  for (const s of [-1, 1]) klotz(g, f, 0, R + 0.22, s * 0.36, 2.5, 0.12, 0.11, h());
  bar(g, f.p(1.2, R + 0.05, 0), f.p(2.55, R - 0.18, 0), 0.09, h());
  bar(g, f.p(2.2, R - 0.12, -0.4), f.p(2.2, R - 0.12, 0.4), 0.07, h());
  const n = fertig ? 9 : 4;
  for (let i = 0; i < n; i++) klotz(g, f, -1.15 + i * 0.285, R + 0.34, 0, 0.27, 0.05, 1.1, h());
  if (fertig) {
    for (const s of [-1, 1]) {
      for (const x of [-1.2, -0.4, 0.4, 1.2]) bar(g, f.p(x, R + 0.36, s * 0.53), f.p(x, R + 0.98, s * 0.66), 0.075, h());
      for (const [y, z] of [[0.5, 0.57], [0.78, 0.63]]) bar(g, f.p(-1.25, R + y, s * z), f.p(1.25, R + y, s * z), 0.045, h(), 0.2);
    }
    for (const x of fertig > 1 ? [-1.24, 1.24] : [-1.24]) klotz(g, f, x, R + 0.4, 0, 0.05, 0.46, 1.1, h());
  }
  if (fertig > 1) {
    // Bügel und Plane, vorn offen
    const p = (t, x) => f.p(x, R + 0.95 + Math.sin(t * Math.PI) * 1.0, -Math.cos(t * Math.PI) * 0.66);
    for (const x of [-1.2, -0.4, 0.4, 1.2]) for (let i = 0; i < 7; i++) g.tube(p(i / 7, x), p((i + 1) / 7, x), 0.025, h(), 4);
    const pc = r.p([hex(0xe8dcc0), hex(0xd9c9a4), hex(0xc9b48c)]);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) g.quad(p(i / 7, -1.22 + j * 0.42), p((i + 1) / 7, -1.22 + j * 0.42), p((i + 1) / 7, -0.8 + j * 0.42), p(i / 7, -0.8 + j * 0.42), vary(r, pc, 0.04), K.cloth);
  }
}
// Räder am Stapel oder an der Wand
function raeder(g, f, r, n = 4) {
  for (let i = 0; i < n; i++) {
    const R = r.r(0.4, 0.58),
      e = f.sub(-0.3 + r.r(-0.1, 0.1), 0, i * 0.15 - 0.2),
      t = new Frame(e.x, e.y, e.z, e.r),
      p = t.p.bind(t);
    t.p = (x, y, z) => p(x, y, z - y * 0.16);
    mini.wheel(g, t, r, R);
  }
}
// Radbock: Nabe liegt, Speichen ragen heraus
function nabe(g, f, r, st) {
  for (let i = 0; i < 3; i++) bar(g, f.p(Math.sin(i * 2.09) * 0.42, 0, Math.cos(i * 2.09) * 0.42), f.p(Math.sin(i * 2.09) * 0.22, 0.6, Math.cos(i * 2.09) * 0.22), 0.09, vary(r, st.tc, 0.12));
  g.cyl(f, 0, 0.56, 0, 0.34, 0.34, 0.08, 10, vary(r, st.wc, 0.1));
  g.cyl(f, 0, 0.64, 0, 0.12, 0.1, 0.26, 9, vary(r, FRISCH[0], 0.1));
  const n = 10,
    k = 5 + r.i(6);
  for (let i = 0; i < k; i++) {
    const a = (i / n) * TAU;
    bar(g, f.p(Math.sin(a) * 0.1, 0.77, Math.cos(a) * 0.1), f.p(Math.sin(a) * 0.55, 0.77, Math.cos(a) * 0.55), 0.055, vary(r, FRISCH[2], 0.1));
  }
}
// Fachwerkrahmen, probeweise aufgestellt oder auf Böcken liegend
function abbund(g, f, L, H, r, liegt) {
  const y = liegt ? 0.55 : 0.1,
    m = liegt ? (u, v) => f.p(u, y, v - H / 2) : (u, v) => f.p(u, y + v, 0),
    c = () => vary(r, FRISCH[r.i(3)], 0.12),
    n = Math.max(2, Math.round(L / 1.2)),
    b = (a, e, w = 0.16) => bar(g, m(...a), m(...e), w, c());
  b([-L / 2 - 0.1, 0], [L / 2 + 0.1, 0], 0.19);
  b([-L / 2 - 0.1, H], [L / 2 + 0.1, H], 0.19);
  for (let i = 0; i <= n; i++) {
    const u = lerp(-L / 2 + 0.05, L / 2 - 0.05, i / n);
    b([u, 0], [u, H]);
    if (i < n) {
      const v = u + L / n;
      if (i % 3 === 0) b([u, 0.1], [v, H - 0.1], 0.12);
      else if (i % 3 === 1) b([u, H * 0.55], [v, H * 0.55], 0.12);
      else if (r.is(0.5)) b([u, H - 0.1], [v, 0.1], 0.12);
    }
  }
  if (liegt) for (const x of [-L * 0.34, L * 0.34]) for (const z of [-H * 0.36, H * 0.36]) for (const s of [-1, 1]) bar(g, f.p(x + s * 0.25, 0, z), f.p(x, y - 0.08, z), 0.08, vary(r, PAL.timber[1], 0.12));
  else {
    // Giebeldreieck obenauf und Streben am Boden
    const G1 = H + L * 0.42;
    b([-L / 2 - 0.25, H - 0.05], [0.04, G1], 0.15);
    b([L / 2 + 0.25, H - 0.05], [-0.04, G1], 0.15);
    b([-L * 0.25, H + L * 0.2], [L * 0.25, H + L * 0.2], 0.12);
    b([0, H], [0, G1 - 0.1], 0.12);
    for (const x of [-L * 0.42, L * 0.42]) for (const s of [-1, 1]) bar(g, f.p(x, 0, s * 1.0), f.p(x, H * 0.72, s * 0.05), 0.1, vary(r, FRISCH[1], 0.12));
    // Richtbäumchen
    const t = f.p(0, y + G1, 0);
    g.tube(t, [t[0], t[1] + 0.6, t[2]], 0.025, RINDE[0], 4);
    for (let i = 0; i < 3; i++) g.puff([t[0], t[1] + 0.35 + i * 0.17, t[2]], 0.24 - i * 0.06, 14, hex(0x3f6a2c), 0.14);
    for (let i = 0; i < 6; i++) g.leaf([t[0] + r.r(-0.2, 0.2), t[1] + r.r(0.3, 0.7), t[2] + r.r(-0.2, 0.2)], 0.14, [0, 1, 0], r.p(P.FLOWERS), K.cloth);
    return y + G1;
  }
  return 1;
}
export function wagner(it, ctx) {
  const A = anfang(it, ctx, 43, { roofs: ['schindel', 'ziegel', 'stroh', 'schindel', 'schiefer'], stone: 0.3 }, it.d > it.w * 1.3 ? 1 : 0),
    { g, R, q, st, F, w, d, y0 } = A,
    n = clamp(it.h || 1, 1, 3),
    r = R(20),
    sg = q.p([-1, 1]),
    zimmer = it.was ? it.was === 'zimmer' : q.is(0.45),
    seite = w > d * 1.4 && w > 8;
  const hw = seite ? clamp(w * 0.56, 4, 10) : Math.min(w, 12),
    hd = seite ? clamp(d * 0.72, 3, 6.5) : clamp(d * 0.52, 2.9, 6),
    HF = F.sub(seite ? (-sg * (w - hw)) / 2 : 0, 0, -d / 2 + hd / 2),
    [hx, hz] = local0(F, HF),
    pl = plaetze(w, d),
    H = 2.95;
  let form = it.form || q.p(['halle', 'halb', 'giebel', 'halb', 'halle']);
  if (n > 1 && form === 'halle') form = 'halb';
  if (form === 'halb' && hw < 4.6) form = 'halle';
  if (form === 'giebel' && (hw > 7.5 || hd < 3.4)) form = 'halb';
  boden(g, F, -w / 2, w / 2, -d / 2, d / 2, 'erde', st, R(5));
  boden(g, F, hx - hw / 2, hx + hw / 2, hz - hd / 2, hz + hd / 2, 'bohlen', st, R(6));
  pl.eck(hx - hw / 2, hx + hw / 2, hz - hd / 2, hz + hd / 2);
  hausplatz(it, HF, hw, hd);
  let RF,
    ox = 0, // Mitte und Breite der offenen Werkstatt
    ow = hw;
  const S = rectSides(HF, hw / 2, hd / 2, 0),
    mt = st.stone ? 'stein' : q.p(['fach', 'fach', 'holz', 'putz']),
    p = clamp(q.r(0.95, 1.35), 0.8, 1.35),
    stube = (kf, kw, kd, y1, tuer, zu) =>
      rectSides(kf, kw / 2 - 0.02, kd / 2 - 0.02, 0).forEach((m, s) => {
        const t = R(14, s);
        if (mt === 'stein') P.stone(g, m, m.L, 0, y1, [], st.sc, t);
        else if (mt === 'holz') P.boards(g, m, m.L, 0, y1, [], st.wc, t);
        else P.plaster(g, m, m.L, 0, y1, [], st.pc, t);
        const k = Math.max(1, Math.round(m.L / 1.5)),
          tr = s === 0 && tuer;
        if (mt === 'fach') P.timber(g, m, m.L, y1, [...Array(k)].map(() => ({ w: m.L / k, blank: true, sill: 0.9 })), st.tc, t, st.bs, tr ? { u: m.L / 2, w: 1.05, h: 1.95 } : null);
        if (tr) P.door(g, m, m.L / 2, t, { paint: st.pt, frame: st.tc, arch: mt === 'stein', stoneC: st.lt, h: 1.95, w: 0.95, porch: t.p([0, 2]) });
        else if (s !== zu && !ctx.hit(...m.at(m.L / 2, 1.3, 0.6))) P.win(g, m, m.L / 2, 1, 0.78, 1, t, { frame: mt === 'stein' ? st.lt : st.tc, sh: mt === 'stein' ? 0.075 : 0, paint: st.shut ? st.pt : null, box: st.box });
      });
  if (form === 'halb') {
    const kw = clamp(hw * 0.4, 2.2, 4.2);
    stube(HF.sub((-sg * (hw - kw)) / 2, 0, 0), kw, hd, H - 0.16, true, sg > 0 ? 1 : 3);
    ow = hw - kw;
    ox = (sg * kw) / 2;
  } else if (form === 'giebel') {
    // hinten Stube, vorn offene Werkstatt unter dem Giebel
    const kd = hd * 0.42;
    stube(HF.sub(0, 0, -hd / 2 + kd / 2), hw, kd, H - 0.16, false, 0);
  }
  if (n > 1 || form === 'giebel') {
    const g1 = form === 'giebel',
      ho = HF.sub(0, 0, 0, g1 ? Math.PI / 2 : 0),
      [a, b] = g1 ? [hd, hw] : [hw, hd];
    if (n > 1) {
      // Ständerwerk unten, Stockwerke darüber
      const nx = Math.max(1, Math.round(hw / 2.7)),
        nz = Math.max(1, Math.round(hd / 3));
      staenderwerk(g, HF, hw, hd, H, nx, nz, st, q);
      for (let x = -hw / 2 + 0.35; x < hw / 2; x += 0.7) klotz(g, HF, x, H - 0.12, 0, 0.13, 0.15, hd + 0.55, vary(q, st.tc, 0.14));
      g.box(HF, 0, H + 0.01, 0, hw, 0.06, hd, st.wc);
      const wg = wing(g, ho, { L: a + 0.36, D: b + 0.36, n: n - 1, fh: 2.45, y: H + 0.05, st, R: (...e) => R(10, ...e), ctx, mats: ['fach'], roof: { p, hip: q.p([0, 0.5, 1]), sag: q.r(0, 0.12) } });
      RF = wg.RF;
      if (!g1 && hw > 5 && q.is(0.6)) dormer(g, HF, RF, q.r(-0.25, 0.25) * hw, 1, hd / 2, st, R(12), ctx);
    } else RF = halle(g, ho, { L: a, D: b, H, st, R, p: p * 1.05, hip: q.p([0, 0.5]), seed: it.seed, mat: q.p(['fach', 'holz']), zu: [0, 0, 0, 0] });
  } else RF = halle(g, HF, { L: hw, D: hd, H, st, R, zu: [0, 0, form === 'halle' ? q.p([1, 2, 1]) : q.p([1, 2]), 0], p, hip: q.p([0, 0, 0.5, 1]), seed: it.seed, sag: q.r(0, 0.14), mat: mt === 'fach' && q.is(0.5) ? 'fach' : 'holz' });
  if (n > 1 && form !== 'giebel') {
    const m = wallMap(HF, hw / 2, -hd / 2, -hw / 2, -hd / 2, 0);
    P.boards(g, m, hw, 0, H - 0.2, [], st.wc, R(13));
  }
  if (form !== 'halle') {
    const m = S[2];
    P.wallStack(g, m, m.L * (form === 'giebel' ? 0.3 : sg > 0 ? 0.82 : 0.18), 0, 2, RF.ridge + 0.6, R(15), st.sc);
    g.out.smoke.push(m.at(m.L * (form === 'giebel' ? 0.3 : sg > 0 ? 0.82 : 0.18), RF.ridge + 0.95, 0.3));
  }
  // Werkstatt innen: Werkbank, Werkzeug, Räder, Stück in Arbeit
  const iz = form === 'giebel' ? -hd / 2 + hd * 0.42 : -hd / 2,
    bk = wallMap(HF, ox - ow / 2, iz + 0.04, ox + ow / 2, iz + 0.04, 0),
    vor = -iz + hd / 2;
  werkbank(g, HF.sub(ox - ow * 0.18, 0.08, iz + 0.45), Math.min(2.2, ow * 0.55), r, st);
  tools(g, bk, ow * 0.32, 2.1, r, Math.min(1.8, ow * 0.5));
  raeder(g, HF.sub(ox + ow * 0.34, 0.08, iz + 0.45), r, 3 + r.i(3));
  if (vor > 2.7) (zimmer ? (f) => bretter(g, f, Math.min(2.4, ow * 0.6), 0.7, 0.4, r) : (f) => nabe(g, f, r, st))(HF.sub(ox + (zimmer ? 0 : -ow * 0.12), 0.08, iz + vor * 0.62));
  if (!zimmer && ow > 4 && vor > 2.7) nabe(g, HF.sub(ox + ow * 0.2, 0.08, iz + vor * 0.7), r, st);
  // Räder und Hölzer an der Vorderseite
  const vm = S[0],
    uk = form === 'halb' ? (sg > 0 ? hw * 0.2 : hw * 0.8) : null;
  if (uk !== null) {
    const kw = hw - ow;
    for (const s of [-1, 1]) {
      const u = uk + s * (kw / 2 - 0.42);
      if (Math.abs(u - uk) > 0.95) {
        const e = g0(vm, u, 0.18, 0.05);
        mini.wheel(g, e, r, r.r(0.36, 0.46));
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    const u = sg > 0 ? hw - 0.22 - i * 0.15 : 0.22 + i * 0.15;
    bar(g, vm.at(u, 0.05, 0.42), vm.at(u, 2.6 - i * 0.14, 0.05), 0.13, vary(r, FRISCH[i % 3], 0.1), 0.04);
  }
  P.lantern(g, vm, clamp(form === 'halb' ? uk + sg * 0.95 : hw * 0.02 + 0.14, 0.14, hw - 0.14), 1.6, r);
  // Zunftzeichen: Rad am Balken
  {
    const u = sg > 0 ? hw - 0.5 : 0.5,
      a = vm.at(u, H - 0.35, 0),
      b = vm.at(u, H - 0.35, 0.95);
    g.tube(a, b, 0.03, IRON, 4);
    g.tube(vm.at(u, H - 0.75, 0), vm.at(u, H - 0.35, 0.5), 0.022, IRON, 4);
    const c = vm.at(u, H - 0.98, 0.7),
      e = new Frame(c[0], c[1], c[2], HF.r + Math.PI / 2);
    if (zimmer) {
      // Winkel und Axt
      const m = boxMap(e);
      g.hx(m, -0.22, 0.22, 0.05, 0.13, -0.025, 0.025, P.GOLD);
      g.hx(m, -0.22, -0.14, 0.05, 0.5, -0.025, 0.025, P.GOLD);
      g.beam(m, -0.02, 0.18, 0.2, 0.5, 0.04, -0.02, 0.02, PAL.wood[0]);
      g.hq(m, 0.06, 0.26, 0.1, 0.24, 0.42, 0.56, -0.02, 0.02, hex(0x9aa0a6));
    } else mini.wheel(g, e, r, 0.28);
    g.tube(e.p(0, 0.54, 0), e.p(0, 0.64, 0), 0.014, IRON, 3);
  }
  // Hof
  const B = seite ? [sg > 0 ? hx + hw / 2 + 0.1 : -w / 2 + 0.1, sg > 0 ? w / 2 - 0.1 : hx - hw / 2 - 0.1, -d / 2 + 0.1, d / 2 - 0.1] : [-w / 2 + 0.1, w / 2 - 0.1, hz + hd / 2 + 0.1, d / 2 - 0.1],
    bw = B[1] - B[0],
    bd = B[3] - B[2];
  if (uk !== null) {
    const x = hx + (-sg * (hw - (hw - ow))) / 2;
    pl.eck(x - 0.6, x + 0.6, hz + hd / 2, hz + hd / 2 + 1.1);
  }
  let top = RF.ridge;
  const t = R(23),
    setz = (a, b, fn, tief) => {
      const p = pl.such(t, a, b, B, 40);
      if (p) fn(F.sub(p[0], 0.03, p[1], tief || 0));
      return !!p;
    };
  if (zimmer) {
    const L = clamp(bw * 0.52, 2.2, 4.6),
      steht = bd > 2.6 && q.is(0.65);
    if (steht) setz(L / 2 + 0.3, 1.1, (f) => (top = Math.max(top, abbund(g, f, L, 2.3, t, false))));
    if (bd > 2.2) setz(L / 2 + 0.15, 0.95, (f) => abbund(g, f, L, 1.6, t, true));
    if (bw > 5 && bd > 4.5) setz(L / 2 + 0.15, 1.1, (f) => abbund(g, f, L, 1.9, t, true));
  } else {
    const N = bw * bd > 42 ? 3 : bw * bd > 24 ? 2 : 1;
    for (let i = 0; i < N; i++) {
      const k = (q.i(3) + i) % 3;
      setz(1.95, 1.0, (f) => wagen(g, f.sub(-0.55, 0, 0), t, k, st), 0) || setz(1.0, 1.95, (f) => wagen(g, f.sub(0, 0, 0.55, Math.PI / 2), t, k, st), 0);
    }
  }
  const l = [
    [0.55, (f) => raeder(g, f, r, 4)],
    [1.05, (f) => bretter(g, f, 1.95, 0.8, r.r(0.4, 1), r)],
    [0.6, (f) => nabe(g, f, r, st)],
    [0.95, (f) => stammlager(g, f, 1.75, 1.15, r, 2)],
    [0.72, (f) => hackklotz(g, f, r)],
    [0.55, (f) => haufen(g, f, 0.5, 0.35, FRISCH[2], r, 30, 0.1)],
    kram.fass(g),
    kram.kiste(g),
    kram.topf(g),
  ];
  streu(g, F, pl, r, l.slice(zimmer ? 1 : 0), clamp(Math.round((bw * bd) / 5), 2, 12), B);
  if (q.is(0.4) && bw > 4) zaunrund(g, F, w, d, seite ? d : d - hd, q.p([1, 4, 4]), st, r, -1, 2.6);
  if (q.is(0.4)) creeper(g, S[2], hw * 0.4, 2, () => 2.6, r);
  g.out.top = y0 + top + 0.5;
  return g;
}
function staenderwerk(g, F, w, d, H, nx, nz, st, q) {
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++) {
      if (i && i < nx && j && j < nz) continue;
      const x = lerp(-w / 2 + 0.14, w / 2 - 0.14, i / nx),
        z = lerp(-d / 2 + 0.14, d / 2 - 0.14, j / nz);
      klotz(g, F, x, 0, z, 0.24, H - 0.2, 0.24, vary(q, st.tc, 0.12));
      for (const [dx, ok] of [[1, i < nx], [-1, i > 0]]) if (ok && (!j || j === nz)) bar(g, F.p(x + dx * 0.1, H - 0.95, z), F.p(x + dx * 0.72, H - 0.24, z), 0.12, vary(q, st.tc, 0.12));
    }
  for (const s of [-1, 1]) {
    klotz(g, F, 0, H - 0.24, s * (d / 2 - 0.14), w, 0.24, 0.24, vary(q, st.tc, 0.1));
    klotz(g, F, s * (w / 2 - 0.14), H - 0.24, 0, 0.24, 0.24, d, vary(q, st.tc, 0.1));
  }
}
