// Das Fleet selbst: Kaimauern in den Lücken und an den Enden, Seitenfleete, hohe Stege von Speicher zu Speicher, Schuten.
import { WL } from './shade.js';
import { rng, vary, lerp, clamp, TAU, mixc, hex, hyp } from './util.js';
import { phase } from './geo.js';
import * as H from './harbor-parts.js';
import { kaimauer, linie, farbe } from './harbor-build.js';
import { natur, boden, auf } from './harbor-ground.js';
import { lauf, bloecke, arme, seiten, vorn, breit, hoeheY, FLACH, TIEFE } from './speicher-plan.js';
import { EG, OG, KUPFER } from './speicher-haus.js';
const { P, PAL, IRON, G, Frame, K, bar, ROPE, holz, mini } = H;
// Schute: flacher Kahn mit Ladung, schaukelt sacht
function schute(g, x, z, a, r) {
  const b = new G(r.i(1e6)),
    f = new Frame(),
    c = vary(r, PAL.wood[r.i(4)], 0.12),
    L = r.r(2.5, 3.1);
  H.rumpf(b, f, r, { L, B: 0.92, H: 0.75, spant: false, c, c2: r.p([...H.STREIF, H.TEER, c]) });
  holz(b, () => {
    for (let i = 0; i < 7; i++) b.box(f, -0.6 + i * 0.2, 0.18, -0.1, 0.18, 0.05, L * 1.35, vary(r, c, 0.14));
    for (const k of [-0.75, 0.6]) b.box(f, 0, 0.6, k * L, 1.5, 0.07, 0.3, vary(r, c, 0.1));
    bar(b, [0.45, 0.72, -L * 0.7], [0.62, 0.8, L * 0.6], 0.05, 0.05, PAL.wood[2]);
  });
  const n = 2 + r.i(4);
  for (let i = 0; i < n; i++) {
    const q = new Frame(r.r(-0.3, 0.3), 0.23, lerp(-L * 0.5, L * 0.45, (i + 0.5) / n), r() * TAU);
    r.p([mini.crate, mini.sack, mini.barrel, mini.sack])(b, q, r);
  }
  const ph = r() * 9,
    y = WL - 0.34;
  g.out.anim.push({
    k: 'teil',
    g: b,
    p: [x, y, z],
    r: a,
    f: (me, t, dt, e) => {
      me.position.set(x + e.x, y + 0.03 * Math.sin(t * 0.9 + ph) + e.y, z + e.z);
      me.rotation.set(0.012 * Math.sin(t * 0.7 + ph), a + 0.01 * Math.sin(t * 0.31 + ph), 0.03 * Math.sin(t * 1.1 + ph));
    },
  });
}
// Hoher Steg zwischen zwei Giebelfronten. art 2: überdacht
function hochsteg(g, A, B, y, art, r) {
  const l = hyp(B.x - A.x, B.z - A.z),
    f = new Frame((A.x + B.x) / 2, y, (A.z + B.z) / 2, Math.atan2(B.x - A.x, B.z - A.z)),
    tc = PAL.timber[r.i(5)],
    b = 0.62,
    z0 = -l / 2 - 0.25,
    z1 = l / 2 + 0.25,
    n = Math.max(6, Math.round(l / 0.26)),
    hb = (z) => 0.22 * Math.cos((z / l) * Math.PI); // leicht gewölbt
  holz(g, () => {
    for (let i = 0; i < n; i++) {
      const z = lerp(z0, z1, (i + 0.5) / n);
      g.box(f, 0, hb(z), z, b * 2 + r() * 0.08, 0.06, (z1 - z0) / n - 0.015, vary(r, PAL.wood[r.i(3)], 0.14));
    }
    for (const x of [-b, b]) {
      const N = 5;
      for (let i = 0; i < N; i++) {
        const [p, q] = [lerp(z0, z1, i / N), lerp(z0, z1, (i + 1) / N)];
        bar(g, f.p(x, hb(p) - 0.12, p), f.p(x, hb(q) - 0.12, q), 0.13, 0.2, vary(r, tc, 0.1));
        bar(g, f.p(x, hb(p) + 0.95, p), f.p(x, hb(q) + 0.95, q), 0.08, 0.08, vary(r, tc, 0.1));
        for (const z of i ? [p] : []) bar(g, f.p(x, hb(z), z), f.p(x, art === 2 ? 2.15 : hb(z) + 1, z), 0.09, 0.09, tc);
        bar(g, f.p(x, hb(p) + 0.05, p), f.p(x, hb(q) + 0.92, q), 0.05, 0.05, vary(r, tc, 0.14));
      }
      // Streben zur Wand
      for (const e of [-1, 1]) bar(g, f.p(x, -1.5, e * (l / 2 - 0.05)), f.p(x, -0.1, e * (l / 2 - 1.5)), 0.12, 0.13, tc);
    }
  });
  if (art === 2) {
    const o = f.sub(0, 0, 0, -Math.PI / 2);
    holz(g, () => {
      for (const x of [-b, b]) bar(g, f.p(x, 2.18, z0), f.p(x, 2.18, z1), 0.11, 0.12, tc);
    });
    const k = r.is(0.5);
    P.gableRoof(g, o, { L: l + 0.1, D: b, y: 2.22, p: 0.95, ov: 0.25, ox: 0, kind: k ? 'schiefer' : 'schindel', col: k ? KUPFER : PAL.schindel[r.i(5)], mat: 'holz', pc: PAL.wood[1], tc, seed: r.i(1e6), winr: 0, gw: false, ends: [0, 0] });
  } else {
    // Laterne in der Mitte
    P.lantern(g, { at: (u, v, o) => f.p(b - 0.05 + o * 0.4, v, u) }, 0, 0.75, r);
  }
}
export function fleet(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 86, ...a),
    F = lauf(it),
    y = hoeheY(it),
    o0 = vorn(it),
    r = R(1),
    st = farbe({ mat: it.km || R(2).p(['ziegel', 'stein', 'ziegel']) }, (...a) => R(3, ...a)),
    BL = bloecke(it, F.L),
    AR = arme(it, F),
    pk = (s, o) => ((p) => [p.x, p.z])(auf(F, s, o)),
    mauer = (pts, k, i, o = {}) => {
      const l = linie(pts, k);
      if (l.L > 0.4) kaimauer(g, l, { y, st, seed: (it.seed + i * 131) | 0, w: 0, ...o });
    },
    frei = (x, z, m = 0.4) => ctx.free?.(x, z, m, it.id) ?? true,
    ufer = it.ufer ? F.k : 1; // Land liegt bei o > 0, F.k rechnet auf() schon ein
  // Lücken zwischen den Blöcken
  for (const b of BL)
    for (const e of seiten(it)) {
      const a = Math.min(b.b, F.L),
        z = b.da ? b.b + b.w : F.L;
      if (z - a < 0.3) continue;
      const arm = AR.find((q) => q.b === b && b.e === e);
      if (arm) continue;
      const m = b.da && b.art !== 'bruecke' ? [(z - a) / 2] : [];
      mauer([pk(a - 0.2, e * o0), pk((a + z) / 2, e * o0), pk(z + 0.2, e * o0)], e * ufer, 10 + b.i * 2 + (e > 0 ? 1 : 0), { tritte: m, poller: b.da ? [0.5, z - a - 0.1] : [1] });
      if (!b.da) continue;
      phase((g) => {
        // Laterne und etwas Ware am Kai, der Rand bleibt frei
        const q = R(20, b.i, e),
          L = auf(F, a + 0.45, e * (o0 + 0.6)),
          W = auf(F, z - 0.7, e * (o0 + 3.2 + q() * 3));
        H.laterne(g, new Frame(L.x, y, L.z, Math.atan2(-L.nx * e, -L.nz * e)), q, 2.5, 1);
        if (b.art !== 'bruecke') {
          H.waren(g, new Frame(W.x, y, W.z, Math.atan2(W.nx, W.nz)), q, 0.7);
          const v = auf(F, a + 0.9, e * (o0 + 6));
          H.waren(g, new Frame(v.x, y, v.z, Math.atan2(v.nx, v.nz)), q, 0.4);
        }
        const s = auf(F, (a + z) / 2 + 0.8, e * (o0 + 1.3));
        (g.out.platz ??= []).push({ k: q.is(0.5) ? 'stand' : 'angeln', x: s.x, z: s.z, a: Math.atan2(-s.nx * e, -s.nz * e) });
      }, 2)(g);
    }
  // Seitenfleete: Wände erst hinter den Eckspeichern, am Ende geschlossen
  AR.forEach((q, i) => {
    const p = (v, s) => [q.x + q.dx * v + q.tx * s, q.z + q.dz * v + q.tz * s],
      a = q.l0 + 8.2,
      dreh = Math.sign(q.dx * q.tz - q.dz * q.tx) || 1; // liegt +t rechts oder links der Richtung
    for (const s of [-1, 1]) mauer([p(a, s * q.h), p((a + q.l) / 2, s * q.h), p(q.l, s * q.h)], -s * dreh * -1, 60 + i * 4 + s, { poller: [2, q.l - a - 1] });
    mauer([p(q.l, -q.h), p(q.l, 0), p(q.l, q.h)], dreh, 63 + i * 4, { tritte: [q.h] });
    phase((g) => {
      const k = R(30, i),
        c = p(q.l0 + 4 + k() * 3, (k.i(2) ? 1 : -1) * (q.h - 1.15));
      schute(g, c[0], c[1], Math.atan2(q.dx, q.dz) + (k.i(2) ? Math.PI : 0), k);
    }, 2)(g);
  });
  if (!it.ufer) {
    // Kopf: Mauer quer, außer das Fleet läuft in offenes Wasser
    for (const s of [0, F.L]) {
      const v = auf(F, s + (s ? 2 : -2), 0);
      if (natur(v.x, v.z) < WL - 0.15) continue;
      mauer([pk(s, -o0), pk(s, 0), pk(s, o0)], s ? -1 : 1, s ? 7 : 5, { tritte: [o0], poller: [1, o0 * 2 - 1] });
      phase((g) => {
        for (const e of [-1, 1]) {
          const p = auf(F, s + (s ? 0.6 : -0.6), e * (o0 - 0.4));
          H.laterne(g, new Frame(p.x, y, p.z, Math.atan2(p.tx, p.tz) + (s ? Math.PI : 0)), R(40, s ? 1 : 0, e), 2.6, 1);
        }
      }, 2)(g);
    }
    // Hohe Stege
    for (const [s, art] of it.hb || []) {
      if (s > F.L - 1) continue;
      hochsteg(g, auf(F, s, -o0 + 0.15), auf(F, s, o0 - 0.15), y + EG + OG * art - OG + 0.12, art, R(50, Math.round(s * 10)));
    }
    // Schuten vor den Speichern
    phase((g) => {
      for (let i = 0, s = 6; s < F.L - 4; i++, s += 11) {
        const k = R(60, i);
        if (!k.is(0.72)) continue;
        const u = s + k.r(-2, 2);
        if (BL.some((b) => b.da && Math.abs(b.m - u) < b.w / 2 + 3)) continue;
        const e = k.i(2) ? 1 : -1,
          p = auf(F, u, e * (o0 - 1.75));
        schute(g, p.x, p.z, Math.atan2(p.tx, p.tz) + (k.i(2) ? Math.PI : 0), k);
      }
    }, 2)(g);
  }
  // Hof hinter den Speichern: Fässer und Kisten an den Mauern der Gasse
  phase((g) => {
    for (const e of seiten(it))
      for (let i = 0, s = 5; s < F.L - 3; i++, s += 8.5) {
        const q = R(70, i, e),
          p = auf(F, s + q.r(-1.5, 1.5), e * (o0 + TIEFE + 0.7 + 2.8 + 0.75));
        if (AR.some((a) => a.b.e === e && Math.abs(a.b.m - s) < 5) || !q.is(0.55) || !frei(p.x, p.z) || Math.abs(boden(p.x, p.z) - y) > 0.4) continue;
        H.waren(g, new Frame(p.x, boden(p.x, p.z), p.z, Math.atan2(-p.nx * e, -p.nz * e)), q, 0.6);
      }
  }, 2)(g);
  g.out.bau = { hw: 0.4, H: 0.9, deck: y };
  g.out.top = y + 1;
  void [mixc, hex, clamp, IRON, K, ROPE, FLACH, breit, r];
  return g;
}
