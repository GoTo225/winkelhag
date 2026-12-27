// Linien: Wege (mit Brücken, Stufen, Laternen) und Mauern, Palisaden, Zäune, Hecken (mit Toren, wo Wege kreuzen)
import { imGraben, klettern } from './land.js';
import { wegbau } from './castle-bau.js';
import { brueckenlauf, umbau } from './umland-bruecke.js';
import { kreuz } from './fort-verbund.js';
import { boegen, oeffnung } from './durchfahrt.js';
import { G, Frame, K, roundMap, boxMap, wallMap } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp, sample, smooth, inside } from './util.js';
import * as P from './parts.js';
import { mini, DECO } from './props.js';
import { WL } from './shade.js';
const { PAL, IRON } = P;
export const curve = (pts, ys, st) => {
  const n = pts.length,
    L = pts[n - 1].s;
  return {
    L,
    at: (u, v, o) => {
      let i = clamp(Math.floor(u / st), 0, n - 2);
      while (i < n - 2 && pts[i + 1].s < u) i++;
      const a = pts[i],
        b = pts[i + 1],
        t = (u - a.s) / (b.s - a.s || 1),
        tx = lerp(a.tx, b.tx, clamp(t)),
        tz = lerp(a.tz, b.tz, clamp(t)),
        l = hyp(tx, tz) || 1;
      return [lerp(a.x, b.x, t) - (tz / l) * o, lerp(ys[i], ys[i + 1], t) + v, lerp(a.z, b.z, t) + (tx / l) * o];
    },
  };
};
// Höhe des Wegs inkl. Brücken: wird auch von den Leuten benutzt
export function pathHeights(it, h) {
  const p = sample(it.pts, 0.5),
    gy = p.map((q) => h(q.x, q.z)),
    gb = p.map((q) => imGraben(q.x, q.z) < 0.7),
    wet = gy.map((y, i) => gb[i] || y < WL + 0.12),
    br = [];
  let i = 0;
  while (i < p.length) {
    if (!wet[i]) {
      i++;
      continue;
    }
    let j = i;
    while (j < p.length - 1 && (wet[j + 1] || wet[Math.min(p.length - 1, j + 3)])) j++;
    const a = Math.max(0, i - 4),
      b = Math.min(p.length - 1, j + 4);
    if (b > a + 2) {
      br.push([a, b]);
      if (gb.slice(i, j + 1).filter(Boolean).length > (j - i) * 0.6) br.at(-1).zug = true; // Zugbrücke: flach und aus Holz
    }
    i = j + 5;
  }
  // Brücke von Hand: ein Bogen von Ende zu Ende, auch über ein trockenes Tal
  if (it.bridge && p.length > 5) br.splice(0, br.length, [1, p.length - 2]);
  const ys = [...gy];
  for (const g of br) {
    const [a, b] = g;
    if (it.ba && !g.zug) {
      brueckenlauf(it, p, g, gy, ys);
      continue;
    }
    const l = p[b].s - p[a].s,
      ya = Math.max(gy[a], WL + 0.35),
      yb = Math.max(gy[b], WL + 0.35),
      ar = br.find((q) => q[0] === a).zug ? 0.12 : Math.min(1.7, 0.35 + l * 0.085) * (it.arch ?? 1);
    for (let k = a; k <= b; k++) {
      const t = (k - a) / (b - a);
      ys[k] = lerp(ya, yb, t) + Math.sin(Math.PI * t) * ar;
    }
  }
  // Rampen, Treppen und Zugbrücken gehen vor
  const st = klettern(it, p, gy, ys);
  for (let k = br.length - 1; k >= 0 && st.length; k--) if (st.some((q) => q[0] < br[k][1] && q[1] > br[k][0])) br.splice(k, 1);
  br.push(...st);
  br.sort((a, b) => a[0] - b[0]);
  p.forEach((q, k) => (q.y = ys[k]));
  p.br = br;
  p.gy = gy;
  return p;
}
export function path(it, ctx) {
  const g = new G(it.seed),
    r = rng(it.seed, 1),
    p = ctx.self,
    m = curve(
      p,
      p.map((q) => q.y),
      0.5,
    ),
    W = it.w,
    sc = PAL.stone[r.i(5)],
    lt = mixc(sc, PAL.plaster[3], 0.2),
    wood = W < 1.7,
    tc = PAL.timber[r.i(5)];
  for (const seg of p.br) {
    const { 0: a, 1: b, zug, art } = seg;
    if (seg.ra) {
      umbau(g, m, p, seg, it, ctx);
      continue;
    }
    if (art) {
      wegbau(g, m, p, a, b, art, it, ctx);
      continue;
    }
    const s0 = p[a].s,
      s1 = p[b].s,
      L = s1 - s0,
      hw = W / 2 + 0.15;
    if (wood || zug) {
      for (let u = s0; u < s1; u += 0.26) g.hx(m, u + 0.012, u + 0.248, -0.1, 0.03 + r() * 0.03, -hw, hw, vary(r, PAL.wood[r.i(4)], 0.15));
      // in der Mitte reicht ein Pfostenpaar nicht bis ins Wasser, dort fahren Boote durch. Streben tragen es
      const N = Math.ceil((L - 0.3) / 1.7),
        mi = !zug && N > 3 ? N >> 1 : -1;
      for (let k = 0; k < N; k++) {
        const u = s0 + 0.3 + k * 1.7;
        for (const e of [-1, 1]) {
          const q = m.at(u, 0, e * hw);
          g.hx(m, u - 0.07, u + 0.07, k === mi ? -0.3 : Math.min(-3, ctx.h(q[0], q[2]) - q[1] - 0.6), 1.05, e * hw - 0.07, e * hw + 0.07, vary(r, tc, 0.12));
          if (k !== mi) continue;
          g.hx(m, u - 1.7, u + 1.7, -0.24, -0.1, e * hw - 0.06, e * hw + 0.06, vary(r, tc, 0.12));
          for (const d of [-1, 1]) g.tube(m.at(u + d * 1.68, -0.72, e * hw), m.at(u + d * 1.02, -0.2, e * hw), 0.055, vary(r, tc, 0.12), 5);
        }
      }
      if (mi > 0) {
        const u = s0 + 0.3 + mi * 1.7;
        oeffnung(g, m, u - 1.6, u + 1.6, hw, (v) => m.at(v, 0, 0)[1] - (Math.abs(v - u) > 1 ? 0.5 : 0.26));
      }
      for (const e of [-1, 1])
        for (const y of [0.5, 0.95])
          for (let u = s0 + 0.3; u < s1 - 1.7; u += 1.7) g.hx(m, u, u + 1.7, y, y + 0.08, e * hw - 0.03, e * hw + 0.03, vary(r, tc, 0.12));
      continue;
    }
    const n = boegen(L, 6.5),
      al = L / n;
    for (let k = 0; k < n; k++) {
      const mi = s0 + (k + 0.5) * al,
        w = al * 0.41;
      oeffnung(g, m, mi - w, mi + w, hw, (u) => {
        const q = m.at(u, 0, 0),
          spr = Math.max(WL - 0.25, ctx.h(q[0], q[2]) - 0.3, q[1] - al * 0.75);
        return Math.min(q[1] - 0.32, spr + Math.sqrt(Math.max(0, 1 - ((u - mi) / (al * 0.43)) ** 2)) * Math.max(0.3, q[1] - spr - 0.4));
      });
    }
    for (let u = s0; u < s1 - 0.05; u += 0.3) {
      const w = Math.min(0.3, s1 - u),
        c = u + w / 2 - s0,
        t = ((c / al) % 1) * 2 - 1,
        q = m.at(u + w / 2, 0, 0),
        pier = Math.abs(t) > 0.84,
        top = q[1],
        gd = ctx.h(q[0], q[2]),
        spr = Math.max(WL - 0.25, gd - 0.3, top - al * 0.75), // Kämpfer: hohe Brücken stehen auf Pfeilern
        bot = pier ? Math.min(top - 1, gd - 0.8, WL - 0.6) : Math.min(top - 0.32, spr + Math.sqrt(1 - (t / 0.86) ** 2) * Math.max(0.3, top - spr - 0.4)),
        d = bot - top;
      for (const e of [-1, 1]) {
        let v = d;
        while (v < -0.02) {
          const h = Math.min(0.32, -v);
          g.brick(
            e > 0 ? m : m,
            u + 0.008,
            u + w - 0.008,
            v + 0.008,
            v + h - 0.006,
            e > 0 ? hw - 0.4 : -hw + 0.4,
            e * (hw + 0.03 + r() * 0.05),
            vary(r, v === d && !pier ? lt : sc, 0.2),
          );
          v += 0.32;
        }
      }
      g.hx(
        m,
        u,
        u + w,
        d,
        -0.03,
        -hw + 0.05,
        hw - 0.05,
        sc.map((x) => x * 0.5),
      );
      for (let o = -hw + 0.2; o < hw - 0.2; o += 0.42)
        g.hx(m, u + 0.015, u + w - 0.015, -0.05, 0.03 + r() * 0.03, o, Math.min(hw - 0.2, o + 0.4), vary(r, lt, 0.2));
      for (const e of [-1, 1]) {
        g.hx(m, u + 0.006, u + w - 0.006, 0, 0.62 + r() * 0.03, e * hw - 0.13, e * hw + 0.13, vary(r, sc, 0.18));
      }
    }
    for (let u = s0; u < s1 - 0.1; u += 0.75)
      for (const e of [-1, 1]) g.hx(m, u + 0.01, Math.min(s1, u + 0.74), 0.62, 0.78, e * hw - 0.19, e * hw + 0.19, vary(r, lt, 0.15));
    for (let k = 0; k <= n; k++)
      for (const e of [-1, 1]) {
        const u = clamp(s0 + k * al, s0 + 0.2, s1 - 0.2);
        const f = m.at(u, 0, e * hw);
        g.hx(m, u - 0.24, u + 0.24, Math.min(-3, ctx.h(f[0], f[2]) - f[1] - 0.6), 1.0, e * hw - 0.24, e * hw + 0.26, vary(r, sc, 0.12));
        g.hx(m, u - 0.3, u + 0.3, 1, 1.13, e * hw - 0.3, e * hw + 0.32, vary(r, lt, 0.1));
        if ((k === 0 || k === n) && W > 2.2) {
          const q = m.at(u, 1.13, e * hw);
          g.box(new Frame(...q), 0, 0, 0, 0.2, 0.28, 0.2, hex(0xffc868), K.glow);
          g.cyl(new Frame(...q), 0, 0.28, 0, 0.2, 0.02, 0.16, 4, IRON, 0, false);
          ctx && g.out.lamps.push([q[0], q[2], 4]);
        }
      }
  }
  const inBr = (s) => p.br.some(([a, b]) => s > p[a].s - 0.3 && s < p[b].s + 0.3);
  // Randsteine, Stufen, Laternen
  for (const e of [-1, 1])
    for (let u = 0.2; u < m.L; u += r.r(0.45, 1.5)) {
      if (inBr(u)) continue;
      const o = e * (W / 2 + r.r(-0.06, 0.16)),
        q = m.at(u, 0, o);
      if (!ctx.free(q[0], q[2], -0.4, it.id)) continue;
      const s = r.r(0.1, 0.24) * (it.cob === 0 ? 0.8 : 1);
      g.sphere([q[0], ctx.h(q[0], q[2]) + s * 0.15, q[2]], s * 1.2, s * 0.7, s, vary(r, PAL.stone[r.i(5)], 0.2), 0, 6, 4);
    }
  for (let i = 1; i < p.length - 1; i++) {
    const sl = (p[i + 1].y - p[i - 1].y) / (p[i + 1].s - p[i - 1].s);
    if (Math.abs(sl) < 0.36 || inBr(p[i].s)) continue;
    const y = Math.max(p[i].y, (p[i + 1].y + p[i].y) / 2, (p[i - 1].y + p[i].y) / 2) - p[i].y;
    g.brick(
      {
        ...m,
        at: (u, v, o) => {
          const a = m.at(p[i].s, 0, 0);
          const b = m.at(u, 0, o);
          return [b[0], a[1] + v, b[2]];
        },
      },
      p[i].s - 0.27,
      p[i].s + 0.27,
      -0.5,
      y + 0.06,
      -W / 2,
      W / 2,
      vary(r, lt, 0.14),
    );
  }
  if (W >= 2.2 && it.cob !== 0)
    for (let u = 5, e = 1; u < m.L - 3; u += 13, e = -e) {
      if (inBr(u)) continue;
      const q = m.at(u, 0, e * (W / 2 + 0.45)),
        b = m.at(u, 0, 0);
      if (ctx.free(q[0], q[2], 0.1))
        DECO.lamp(g, new Frame(q[0], ctx.h(q[0], q[2]), q[2], Math.atan2(b[0] - q[0], b[2] - q[2]) - Math.PI / 2), rng(it.seed, 5));
    }
  return g;
}
// Offene Mauerenden wachsen bis zum nächsten Gebäude oder zur nächsten Mauer (höchstens 1,7 m)
function dock(it, ctx) {
  const pts = it.pts.map((p) => [...p]),
    done = [false, false],
    near = ctx.ws || [];
  for (const e of [0, 1]) {
    const a = e ? pts.at(-1) : pts[0],
      b = e ? pts.at(-2) : pts[1],
      dir = Math.atan2(a[0] - b[0], a[1] - b[1]);
    let best = null;
    for (const da of [0, 0.35, -0.35, 0.8, -0.8, 1.3, -1.3])
      for (let t = 0; t <= 1.7 && (!best || t + Math.abs(da) * 0.4 < best.c); t += 0.12) {
        const x = a[0] + Math.sin(dir + da) * t,
          z = a[1] + Math.cos(dir + da) * t,
          bd = (ctx.bs || []).some((o) => inside(o, x, z, 0)),
          wl = !bd && near.some((w) => (w.it.kind || 'mauer') !== 'hecke' && w.pts.some((q) => hyp(q.x - x, q.z - z) < 0.42));
        if (bd || wl) {
          const u = t + (bd ? 0.3 : 0.2);
          best = { c: t + Math.abs(da) * 0.4, p: [a[0] + Math.sin(dir + da) * u, a[1] + Math.cos(dir + da) * u], t, bd };
        }
      }
    if (!best) continue;
    done[e] = true;
    if (best.t > 0.05) e ? pts.push(best.p) : pts.unshift(best.p);
  }
  return [pts, done];
}
// Ring: Naht dorthin drehen, wo kein Weg kreuzt
function turn(pts, ctx) {
  const P = pts.slice(0, -1),
    d = P.map((p) => Math.min(6, ...ctx.paths.flatMap((w) => w.pts.map((q) => hyp(q.x - p[0], q.z - p[1])))));
  if (!P.length || d[0] > 4.5) return pts;
  const i = d.indexOf(Math.max(...d)),
    o = [...P.slice(i), ...P.slice(0, i)];
  return [...o, [...o[0]]];
}
export function wall(it0, ctx) {
  const shut = hyp(it0.pts[0][0] - it0.pts.at(-1)[0], it0.pts[0][1] - it0.pts.at(-1)[1]) < 0.1,
    [dp, docked] = shut ? [turn(it0.pts, ctx), [false, false]] : dock(it0, ctx),
    it = { ...it0, pts: dp },
    g = new G(it.seed),
    r = rng(it.seed, 1),
    k = it.kind || 'mauer',
    closed = hyp(it.pts[0][0] - it.pts.at(-1)[0], it.pts[0][1] - it.pts.at(-1)[1]) < 0.1,
    p = sample(it.pts, 0.5),
    raw = p.map((q) => Math.max(ctx.h(q.x, q.z), WL - 0.1)),
    ys = raw.map((_, i) => {
      let s = 0,
        n = 0;
      for (let j = -3; j <= 3; j++) {
        const q = raw[clamp(i + j, 0, raw.length - 1)];
        s += q;
        n++;
      }
      return s / n;
    }),
    m = curve(p, ys, 0.5),
    H = it.h || 2,
    sc = PAL.stone[r.i(5)],
    lt = mixc(sc, PAL.plaster[3], 0.25);
  // Kreuzungen mit Wegen und Wasser
  const op = [];
  for (const w of ctx.paths) {
    let last = -9;
    w.pts.forEach((q, j) => {
      const n = w.pts[j + 1];
      if (!n) return;
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i],
          b = p[i + 1],
          d = (b.x - a.x) * (n.z - q.z) - (b.z - a.z) * (n.x - q.x);
        if (Math.abs(d) < 1e-6) continue;
        const t = ((q.x - a.x) * (n.z - q.z) - (q.z - a.z) * (n.x - q.x)) / d,
          s = ((q.x - a.x) * (b.z - a.z) - (q.z - a.z) * (b.x - a.x)) / d;
        if (t >= 0 && t < 1 && s >= 0 && s < 1) {
          const u = lerp(a.s, b.s, t);
          if (Math.abs(u - last) > 2) {
            const sn = Math.abs(a.tx * q.tz - a.tz * q.tx);
            op.push({ u, w: clamp((w.w + 0.5) / Math.max(0.55, sn), 1.5, 5), dy: q.y - m.at(u, 0, 0)[1] });
            last = u;
          }
        }
      }
    });
  }
  const gate = op.filter((o, i) => op.findIndex((q) => Math.abs(q.u - o.u) < 2.5) === i),
    wet = [];
  for (let u = 1.5; u < m.L - 1; u += 2.8) {
    const q = m.at(u, 0, 0);
    if (ctx.h(q[0], q[2]) < WL - 0.25) wet.push({ u, v: -0.6, w: 1.7, h: 1.7, arch: true });
  }
  const cut = (u, pad = 0) => gate.some((o) => Math.abs(o.u - u) < o.w / 2 + pad),
    blocked = (u) => {
      const q = m.at(u, 0.8, 0);
      return ctx.hit(q[0], q[1], q[2]);
    };
  // Zwei einfache Mauern kreuzen sich: die höhere, sonst die ältere stellt dort ein Türmchen oder einen Pfosten
  const kreuze = [];
  if (k === 'mauer')
    for (const w of ctx.ws || []) {
      const o = w.it,
        h = o.h || 2;
      if (o.t !== 'wall' || (o.kind || 'mauer') !== 'mauer' || h > H || (h === H && o.id < it.id)) continue;
      for (let j = 2; j < w.pts.length - 2; j++)
        for (let i = 2; i < p.length - 3; i++) {
          const [a, b, c, d] = [p[i], p[i + 1], w.pts[j], w.pts[j + 1]];
          if (Math.abs(a.x - c.x) > 1.5 || Math.abs(a.z - c.z) > 1.5) continue;
          const x = kreuz(a.x, a.z, b.x, b.z, [c.x, c.z], [d.x, d.z]);
          if (x && !kreuze.some((q) => Math.abs(q.u - lerp(a.s, b.s, x.s)) < 1)) kreuze.push({ u: lerp(a.s, b.s, x.s), h });
        }
    }
  if (k === 'mauer') {
    const big = H >= 3.4,
      T = big ? 0.42 : 0.22,
      ops = [...wet],
      pfosten = (u) => {
        g.hx(m, u - 0.34, u + 0.34, -0.8, H + 0.45, -T - 0.16, T + 0.16, vary(r, lt, 0.1));
        for (let v = 0; v < H + 0.3; v += 0.36)
          for (const e of [-1, 1]) g.brick(m, u - 0.36, u + 0.36, v, v + 0.34, e * T, e * (T + 0.2), vary(r, sc, 0.16));
        g.hx(m, u - 0.44, u + 0.44, H + 0.45, H + 0.6, -T - 0.26, T + 0.26, vary(r, lt, 0.1));
        const q = m.at(u, H + 0.75, 0);
        g.sphere([q[0], q[1] + 0.06, q[2]], 0.24, 0.24, 0.24, vary(r, lt, 0.1), 0, 8, 6);
      };
    for (const o of gate) {
      const gh = Math.min(3.1, o.w * 0.55 + 1.7) + Math.max(0, o.dy);
      o.tall = H >= 2.7;
      o.gh = gh;
      ops.push(o.tall ? { u: o.u, v: -1, w: o.w, h: Math.min(gh, H - 0.45) + 1, arch: true } : { u: o.u, v: -2, w: o.w, h: H + 3 });
    }
    P.stone(g, m, m.L, -0.9, H, ops, sc, r, { t: T, both: true, seg: 0.7, len: 0.5, row: 0.3 });
    for (const o of gate) {
      const R = o.w / 2;
      if (o.tall) {
        const top = Math.min(o.gh, H - 0.45),
          sp = top - R;
        for (const e of [-1, 1]) {
          g.arc(m, o.u, sp, R, R + 0.36, 0, Math.PI, 11, e * (T - 0.2), e * (T + 0.14), () => vary(r, lt, 0.15));
          for (const s of [-1, 1])
            for (let v = -0.5, i = 0; v < sp - 0.1; v += 0.4, i++)
              g.brick(
                m,
                o.u + s * R + (s < 0 ? -(i % 2 ? 0.28 : 0.44) : 0),
                o.u + s * R + (s > 0 ? (i % 2 ? 0.28 : 0.44) : 0),
                v,
                Math.min(sp, v + 0.39),
                e * (T - 0.1),
                e * (T + 0.13),
                vary(r, lt, 0.15),
              );
        }
        if (big) {
          gatehouse(g, m, o, H, T, r, sc, lt, it, ctx);
        }
        for (const s of [-1, 1]) {
          const u = o.u + s * (R + 0.45);
          for (const e of [-1, 1]) P.lantern(g, { at: (a, v, q) => m.at(a, v, e * (T + q)) }, u, 1.7, r);
        }
        // offene Torflügel
        for (const s of [-1, 1]) {
          const M = { at: (a, v, q) => m.at(o.u + s * (R - 0.08 + q * -1), v, T + a) };
          P.boards(g, M, R * 0.95, -0.1, Math.max(1.2, sp + R * 0.5), [], PAL.wood[1], r);
          for (const v of [0.4, 1.6]) g.hx(M, 0.02, R * 0.9, v, v + 0.1, 0.03, 0.07, IRON);
        }
      } else
        for (const s of [-1, 1]) pfosten(o.u + s * (R + 0.2));
    }
    if (!big) for (const q of kreuze) if (!cut(q.u, 0.5)) pfosten(q.u);
    let ivyBad = () => false;
    const solid = (a, b) => !cut((a + b) / 2, H >= 2.7 ? -99 : 0.05);
    if (big) {
      const form = rng(it.seed, 40).i(4),
        st = stairs(g, m, it, ctx, { H, T, sc, lt, cut, blocked, closed }),
        hole = (u, e) => st.some((s) => s.e === e && u > s.a && u < s.b);
      ivyBad = (e, a, b) => st.some((s) => s.e === e && b > s.lo && a < s.hi);
      for (let u = 0; u < m.L; u += 0.6) {
        const b = Math.min(m.L, u + 0.6);
        g.hx(m, u, b, H, H + 0.12, -T - 0.2, T + 0.2, vary(r, lt, 0.12));
        for (const e of [-1, 1]) {
          if (hole((u + b) / 2, e)) continue;
          g.hx(m, u + 0.02, b - 0.02, H + 0.12, H + 0.42, e * (T + 0.02), e * (T + 0.2), vary(r, sc, 0.15));
        }
      }
      for (let u = 0.25; u < m.L - 0.5; u += 1.1)
        for (const e of [-1, 1]) {
          if (hole(u + 0.3, e)) continue;
          g.hx(m, u, u + 0.6, H + 0.42, H + 1.02, e * (T - 0.02), e * (T + 0.2), vary(r, sc, 0.16));
          P.merlon(g, m, u, 0.6, H + 1.02, Math.min(e * T, e * (T + 0.19)), Math.max(e * T, e * (T + 0.19)), vary(r, lt, 0.12), form);
        }
      for (let u = 1; u < m.L - 1; u += 3.3)
        if (!cut(u, 1))
          for (const e of [-1, 1]) {
            const q = m.at(u, 1.5, e * (T + 0.6));
            if (!ctx.hit(...q) && !st.some((s) => s.e === e && u > s.lo - 0.4 && u < s.hi + 0.4))
              P.win(g, { at: (a, v, o) => m.at(a, v, e * (T + o)) }, u, H * 0.52, 0.4, 0.75, r, { kind: 'slit', frame: lt, lit: 0.97 });
          }
      // Türmchen an Enden und scharfen Ecken
      const pts = [];
      if (!closed) {
        if (!docked[0]) pts.push(0);
        if (!docked[1]) pts.push(m.L);
      }
      for (let i = 3; i < p.length - 3; i++) {
        const a = p[i - 3],
          b = p[i + 3],
          c = a.tx * b.tx + a.tz * b.tz;
        if (c < 0.72 && !pts.some((u) => Math.abs(u - p[i].s) < 6)) pts.push(p[i].s);
      }
      if (closed && !cut(0, 3)) pts.push(0);
      for (const q of kreuze) if (q.h >= 3.4 && !pts.some((u) => Math.abs(u - q.u) < 2.5)) pts.push(q.u);
      for (const u of pts) {
        if (cut(u, 2) || blocked(u) || st.some((s) => u > s.lo - 1.4 && u < s.hi + 1.4)) continue;
        const kd = (rng(it.seed, 41).i(4) + (rng(it.seed, u | 0, 42).is(0.3) ? 1 : 0)) % 4;
        if (kd === 3) {
          wallTower(g, m, u, H, it, ctx, sc, lt);
          continue;
        }
        const q = m.at(u, 0, 0),
          f = new Frame(q[0], q[1], q[2]),
          R = 1.25,
          h = H + 1.5 + ((u * 7) % 3) * 0.5,
          rm = P.polyMap(f, R * 1.08, R, h, 0, kd === 2 ? 8 : 0),
          t = rng(it.seed, u | 0);
        P.stone(g, rm, rm.L, -1.4, h, [], sc, t, { seg: 0.8, row: 0.3 });
        for (let i = 0; i < 4; i++) P.win(g, rm, ((i + 0.5) * rm.L) / 4, h - 1.6, 0.4, 0.85, t, { kind: 'slit', frame: lt });
        if (it.seed % 2) {
          const b = roundMap(f, R + 0.1, R + 0.1, 1, h);
          P.battle(g, b, b.L, 0.3, t, sc, { w: 0.45, gap: 0.35, h: 0.5, t: 0.3, form });
          P.banner(g, f, 0, h, 0, PAL.paint[it.seed % 7], 2.4, 1);
        } else P.coneRoof(g, f, h - 0.05, R + 0.45, t.r(2, 3.2), 'ziegel', PAL.ziegel[it.seed % 5], t, { poly: kd === 2 ? 8 : 0, fl: t.p([0.1, 0.28]), flag: t.is(0.3) ? PAL.paint[it.seed % 7] : null });
      }
    } else
      for (let u = 0; u < m.L - 0.05;) {
        const w = Math.min(r.r(0.4, 0.75), m.L - u);
        if (solid(u, u + w) && !(H < 2.7 && cut(u + w / 2, 0.1)))
          g.hq(m, u + 0.01, u + w - 0.01, u + 0.01, u + w - 0.01, H, H + 0.14 + r() * 0.05, -T - 0.1, T + 0.1, vary(r, lt, 0.18));
        u += w;
      }
    for (let u = 1.2, i = 0; u < m.L - 1; u += 4.2, i++) {
      const q = rng(it.seed, i, 8);
      if (!q.is(0.4) || cut(u, 1.4)) continue;
      const a = u - 1,
        L = Math.min(2.6, m.L - a),
        e = q.is(0.5) ? 1 : -1;
      if (big && ivyBad(e, a, a + L)) continue;
      P.ivy(g, { at: (x, v, o) => m.at(a + (e > 0 ? x : L - x), v, e * (T + o)) }, L, H * 0.95, q, q.is(0.3));
    }
  } else if (k === 'palisade') {
    for (let u = 0; u < m.L; u += 0.3) {
      if (cut(u, 0.05) || ctx.hit(...m.at(u, 0.8, 0))) continue;
      const q = m.at(u, -0.6, r.r(-0.04, 0.04)),
        h = H * r.r(0.92, 1.08) + 0.6,
        f = new Frame(...q),
        c = vary(r, PAL.wood[r.i(4)], 0.2);
      g.cyl(f, 0, 0, 0, 0.16, 0.14, h, 6, c, 0, false);
      g.cyl(f, 0, h, 0, 0.14, 0.01, 0.32, 6, mixc(c, PAL.plaster[1], 0.3), 0, false);
    }
    for (const v of [H * 0.3, H * 0.75])
      for (let u = 0; u < m.L - 0.1; u += 0.8)
        if (!cut(u + 0.4, 0.3)) g.hx(m, u, Math.min(m.L, u + 0.8), v, v + 0.12, 0.13, 0.22, vary(r, PAL.timber[1], 0.15));
    for (const o of gate) {
      for (const s of [-1, 1]) {
        const q = m.at(o.u + s * (o.w / 2 + 0.15), -0.8, 0),
          f = new Frame(...q);
        g.cyl(f, 0, 0, 0, 0.24, 0.21, H + 2.4, 8, PAL.timber[1]);
        P.lantern(g, m, o.u + s * (o.w / 2 + 0.15), 1.7, r);
      }
      g.hx(m, o.u - o.w / 2 - 0.6, o.u + o.w / 2 + 0.6, H + 1, H + 1.25, -0.14, 0.14, PAL.timber[0]);
      for (let i = 0; i < 4; i++) {
        const u = o.u - o.w * 0.36 + i * o.w * 0.24;
        g.sphere(m.at(u, H + 0.85, 0.16), 0.16, 0.19, 0.05, PAL.paint[(it.seed + i) % 7], 0, 7, 5);
      }
    }
  } else if (k === 'zaun') {
    const st = r.i(3);
    for (let u = 0; u < m.L; u += st === 0 ? 1.6 : 0.42) {
      if (cut(u, 0.1) || blocked(u)) continue;
      if (st === 0) {
        g.hx(m, u - 0.06, u + 0.06, -0.4, 1.1, -0.06, 0.06, vary(r, PAL.wood[1], 0.2));
        if (u + 1.6 <= m.L && !cut(u + 0.8, 0.75) && !cut(u + 1.6, 0.1))
          for (const v of [0.35, 0.62, 0.88])
            g.beam(m, u - 0.1, v + r.r(-0.04, 0.04), u + 1.7, v + r.r(-0.04, 0.04), 0.09, -0.03, 0.03, vary(r, PAL.wood[3], 0.2));
      } else {
        const h = 1 + 0.06 * Math.sin(u * 5) + r() * 0.07,
          c = st === 1 ? PAL.plaster[3] : PAL.wood[2];
        g.hq(m, u - 0.09, u + 0.09, u - 0.09, u + 0.09, -0.1, h, -0.025, 0.025, vary(r, c, 0.12));
        g.hq(m, u - 0.09, u + 0.09, u - 0.01, u + 0.01, h, h + 0.14, -0.025, 0.025, vary(r, c, 0.12));
        if (u + 0.42 <= m.L && !cut(u + 0.42, 0.1)) for (const v of [0.3, 0.78]) g.hx(m, u, u + 0.42, v, v + 0.07, -0.06, -0.025, vary(r, c, 0.12));
      }
    }
    for (const o of gate)
      for (const s of [-1, 1]) g.hx(m, o.u + s * (o.w / 2 + 0.1) - 0.1, o.u + s * (o.w / 2 + 0.1) + 0.1, -0.4, 1.45, -0.1, 0.1, PAL.timber[1]);
  } else {
    const c = [hex(0x3f6b22), hex(0x557a2c), hex(0x35602a)][r.i(3)],
      h = Math.min(H, 2.2),
      fl = r.is(0.4);
    for (let u = 0.2; u < m.L; u += 0.36) {
      if (cut(u, 0.4) || blocked(u)) continue;
      for (let v = 0.3; v < h; v += 0.42) g.puff(m.at(u, v, 0), 0.4, 15, c, 0.24, 0.95);
      if (fl)
        for (let i = 0; i < 3; i++)
          g.leaf(m.at(u + r.r(-0.3, 0.3), r.r(0.3, h), r.is(0.5) ? 0.44 : -0.44), 0.15, [0, 1, 0], P.FLOWERS[it.seed % 5], K.cloth);
    }
    for (const o of gate) {
      for (let i = 0; i < 13; i++) {
        const a = (i / 12) * Math.PI,
          R = o.w / 2 + 0.35;
        g.puff(m.at(o.u + Math.cos(a) * R, h * 0.75 + Math.sin(a) * R * 0.95, 0), 0.36, 20, c, 0.22);
        if (i % 2)
          for (let j = 0; j < 4; j++)
            g.leaf(
              m.at(o.u + Math.cos(a) * R + r.r(-0.2, 0.2), h * 0.75 + Math.sin(a) * R * 0.95 + r.r(-0.2, 0.2), r.is(0.5) ? 0.36 : -0.36),
              0.17,
              [0, 1, 0],
              P.FLOWERS[(it.seed + 1) % 5],
              K.cloth,
            );
      }
    }
  }
  return g;
}
// Treppe an der Innenseite hinauf zum Wehrgang
function stairs(g, m, it, ctx, { H, T, sc, lt, cut, blocked, closed }) {
  const out = [],
    q = rng(it.seed, 43),
    n = m.L > 34 ? 2 : m.L > 11 ? 1 : 0,
    step = 0.27,
    rise = 0.235,
    N = Math.ceil((H + 0.12) / rise),
    len = N * step;
  // innen: bei Ringen die Seite des Mittelpunkts, sonst dort, wo Häuser stehen
  let cx = 0,
    cz = 0;
  const l = closed ? it.pts.map((p) => ({ x: p[0], z: p[1] })) : (ctx.bs || []).length ? ctx.bs : [{ x: 0, z: 0 }];
  for (const b of l) {
    cx += b.x / l.length;
    cz += b.z / l.length;
  }
  const W0 = T + 0.2,
    W1 = T + 1.25;
  for (let k = 0; k < n; k++)
    for (let i = 0; i < 14; i++) {
      const u = lerp(2.6, m.L - 2.6 - len, clamp((k + 0.5) / n + (q() - 0.5) * (i / 14) * 1.2)),
        d = q.is(0.5) ? 1 : -1,
        c = m.at(u + len / 2, 0, 0),
        c1 = m.at(u + len / 2, 0, 1),
        e = (cx - c[0]) * (c1[0] - c[0]) + (cz - c[2]) * (c1[2] - c[2]) > 0 ? 1 : -1;
      if (u < 2.4 || u + len > m.L - 2.4 || out.some((s) => Math.abs(s.lo - u) < 12)) continue;
      const a = m.at(u, 0, 0),
        b = m.at(u + len, 0, 0),
        L = hyp(b[0] - a[0], b[2] - a[2]);
      if (L < len * 0.985) continue;
      let ok = true;
      for (let j = -2; j <= 9 && ok; j++) {
        const v = u + (len * j) / 7;
        if (cut(v, 0.9) || blocked(v)) ok = false;
        for (const w of [W0 + 0.3, W1 + 0.3]) {
          const p = m.at(v, 0, e * w);
          if (ctx.h(p[0], p[2]) < WL + 0.1 || !(ctx.free0 || ctx.free)(p[0], p[2], 0.05, it.id) || Math.abs(ctx.h(p[0], p[2]) - p[1]) > 1.2) ok = false;
        }
      }
      if (!ok) continue;
      const at = (j) => (d > 0 ? u + j * step : u + len - j * step);
      for (let j = 0; j < N; j++) {
        const x0 = Math.min(at(j), at(j + 1)),
          v = (j + 1) * rise;
        g.brick(m, x0 + 0.005, x0 + step - 0.005, v - rise * 1.02, v, ...(e > 0 ? [W0 - 0.1, W1 + 0.04] : [-W1 - 0.04, -W0 + 0.1]), vary(q, lt, 0.14));
        g.hx(m, x0 + 0.004, x0 + step - 0.004, v - rise - 0.34, v - rise, e * (W0 - 0.1), e * (W1 - 0.01), vary(q, sc, 0.1));
      }
      // Wange im Verband
      for (let w = -1.2, row = 0; w < N * rise - 0.5; w += 0.31, row++) {
        const j0 = clamp(Math.ceil((w + 0.31 + 0.3) / rise), 0, N);
        for (let x = j0 * step - (row % 2 ? 0.28 : 0); x < len - 0.02; ) {
          const y = Math.min(len, x + q.r(0.4, 0.7)),
            xa = Math.max(x, j0 * step - 0.02);
          if (y - xa > 0.04) g.brick(m, d > 0 ? u + xa + 0.006 : u + len - y + 0.006, d > 0 ? u + y - 0.006 : u + len - xa - 0.006, w, w + 0.3, e * (W0 - 0.1), e * (W1 + 0.01 + q() * 0.04), vary(q, sc, 0.18));
          x = y;
        }
      }
      // Handlauf
      for (let j = 1; j < N; j += 4) g.hx(m, at(j + 0.5) - 0.05, at(j + 0.5) + 0.05, (j + 1) * rise - 0.05, (j + 1) * rise + 0.85, e * W1 - 0.1, e * W1, PAL.timber[1]);
      g.beam(m, at(0.8), 2 * rise + 0.62, at(N - 0.2), N * rise + 0.85, 0.09, e * W1 - 0.1, e * W1, PAL.timber[1]);
      // Absatz oben
      const t0 = Math.min(at(N), at(N) + d * 1.1),
        t1 = t0 + 1.1;
      g.hx(m, t0, t1, H - 0.02, H + 0.12, e * (W0 - 0.2), e * W1, vary(q, PAL.wood[0], 0.1));
      for (const x of [t0 + 0.1, t1 - 0.1]) {
        g.tube(m.at(x, H - 1.1, e * W0), m.at(x, H - 0.02, e * (W1 - 0.15)), 0.06, PAL.timber[1], 4);
        g.hx(m, x - 0.05, x + 0.05, H + 0.1, H + 1, e * W1 - 0.1, e * W1, PAL.timber[1]);
      }
      g.hx(m, t0, t1, H + 0.9, H + 0.99, e * W1 - 0.1, e * W1, PAL.timber[1]);
      out.push({ e, lo: Math.min(u, t0), hi: Math.max(u + len, t1), a: t0 - 0.35, b: t1 + 0.35 });
      break;
    }
  return out;
}
// Viereckiger Mauerturm mit Fachwerkstube oder Walmdach
function wallTower(g, m, u, H, it, ctx, sc, lt) {
  const t = rng(it.seed, u | 0, 44),
    a = m.at(clamp(u - 0.3, 0, m.L), 0, 0),
    b = m.at(clamp(u + 0.3, 0, m.L), 0, 0),
    f = new Frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, -Math.atan2(b[2] - a[2], b[0] - a[0])),
    w = 1.3,
    h = H + t.p([0.9, 1.4, 2]),
    tc = PAL.timber[t.i(5)],
    pc = PAL.plaster[t.i(8)],
    S = (w, y) => [wallMap(f, -w, w, w, w, y), wallMap(f, w, w, w, -w, y), wallMap(f, w, -w, -w, -w, y), wallMap(f, -w, -w, -w, w, y)];
  for (const s of S(w, 0)) {
    P.stone(g, s, s.L, -1.4, h, [], sc, t, { row: 0.32 });
    for (const x of [0, s.L]) for (let v = -0.4, i = 0; v < h - 0.2; v += 0.42, i++) g.brick(s, x ? x - (i % 2 ? 0.45 : 0.28) : -0.1, x ? x + 0.1 : i % 2 ? 0.28 : 0.45, v, v + 0.41, -0.05, 0.12, vary(t, lt, 0.1));
    P.win(g, s, s.L / 2, h - 1.5, 0.4, 0.8, t, { kind: 'slit', frame: lt });
  }
  const w2 = w + 0.28;
  for (const s of S(w2, h)) {
    for (let x = 0.2; x < s.L; x += 0.55) g.hx(s, x - 0.07, x + 0.07, -0.25, 0, -0.5, 0.03, tc);
    P.plaster(g, s, s.L, 0, 1.75, [], pc, t);
    P.timber(g, s, s.L, 1.75, [0, 1].map((i) => ({ w: s.L / 2, blank: i === 1, sill: 0.62 })), tc, t, it.seed % 8);
    P.win(g, s, s.L * 0.25, 0.68, 0.6, 0.72, t, { frame: tc });
  }
  const rk = t.p(['ziegel', 'ziegel', 'schindel', 'schiefer']);
  P.gableRoof(g, f, { L: 2 * w2, D: w2, y: h + 1.75, p: t.r(1.1, 1.6), ov: 0.4, ox: 0.35, kind: rk, col: PAL[rk][it.seed % 5], mat: 'fach', pc, tc, seed: it.seed, hip: t.p([1, 1, 0.5, 0]), winr: 0 });
}
// Torbau aus zwei Rundtürmen mit Wehrgang dazwischen
function twinGate(g, m, o, H, T, it, sc, lt, q) {
  const pt = PAL.paint[q.i(7)],
    rk = q.p(['ziegel', 'schiefer']),
    rc = PAL[rk][q.i(5)],
    form = q.i(4),
    poly = q.p([0, 0, 8]),
    cone = q.is(0.65),
    R = 1.35;
  for (const s of [-1, 1]) {
    const p = m.at(o.u + s * (o.w / 2 + R + 0.12), 0, 0),
      f = new Frame(p[0], p[1], p[2]),
      h = H + 2.1 + (s > 0 ? q.p([0, 0.6]) : 0),
      rm = P.polyMap(f, R * 1.06, R, h, 0, poly);
    P.stone(g, rm, rm.L, -1.4, h, [], sc, q, { seg: 0.8, row: 0.3 });
    for (let i = 0; i < 6; i++) P.win(g, rm, ((i + 0.5) * rm.L) / 6, i % 2 ? h - 1.6 : H * 0.45, 0.4, 0.85, q, { kind: 'slit', frame: lt });
    if (cone) P.coneRoof(g, f, h - 0.05, R + 0.45, R * 2.3, rk, rc, q, { poly, flag: pt });
    else {
      const b = P.polyMap(f, R + 0.1, R + 0.1, 1, h, poly);
      P.battle(g, b, b.L, 0.3, q, sc, { w: 0.45, gap: 0.35, h: 0.5, t: 0.3, form });
      P.banner(g, f, 0, h, 0, pt, 2.6, 1.2);
    }
  }
  // Wappentuch und Fallgatter
  const w = o.w / 2 - 0.1,
    top = Math.min(o.gh, H - 0.45);
  for (const e of [-1, 1]) {
    P.drape(g, { at: (x, v, q) => m.at(x, v, e * q) }, o.u, H - 0.02, 0.85, 1.15, pt, q, T + 0.24);
  }
  for (let i = 0; i <= 6; i++) {
    const x = o.u - w + (2 * w * i) / 6,
      a = (x - o.u) / (o.w / 2),
      hi = top - o.w / 2 + Math.sqrt(Math.max(0, 1 - a * a)) * (o.w / 2);
    g.hx(m, x - 0.035, x + 0.035, top - 0.75, Math.max(top - 0.7, hi), -0.05, 0.05, IRON);
  }
  g.hx(m, o.u - w * 0.9, o.u + w * 0.9, top - 0.6, top - 0.53, -0.06, 0.06, IRON);
}
function gatehouse(g, m, o, H, T, r, sc, lt, it, ctx) {
  const gq = rng(it.seed, o.u | 0, 45);
  if (gq.is(0.45)) return twinGate(g, m, o, H, T, it, sc, lt, gq);
  const q = rng(it.seed, o.u | 0, 4),
    a = m.at(o.u - 0.3, 0, 0),
    b = m.at(o.u + 0.3, 0, 0),
    f = new Frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, -Math.atan2(b[2] - a[2], b[0] - a[0])),
    w = o.w / 2 + 0.9,
    d = 1.25,
    h = 2.3,
    tc = PAL.timber[q.i(5)],
    pc = PAL.plaster[q.i(8)],
    sd = [wallMap(f, -w, d, w, d, H), wallMap(f, w, d, w, -d, H), wallMap(f, w, -d, -w, -d, H), wallMap(f, -w, -d, -w, d, H)],
    k = q.is(0.6),
    bs = q.i(8);
  sd.forEach((s, i) => {
    for (let u = 0.2; u < s.L; u += 0.6) g.hx(s, u - 0.08, u + 0.08, -0.3, 0, -0.5, 0.03, vary(q, tc, 0.1));
    const n = Math.max(1, Math.round(s.L / 1.6)),
      bays = [...Array(n)].map((_, j) => ({ w: s.L / n, u: ((j + 0.5) * s.L) / n, blank: i % 2 === 1, sill: 0.8 }));
    if (k) {
      P.plaster(g, s, s.L, 0, h, [], pc, q);
      P.timber(g, s, s.L, h, bays, tc, q, bs);
    } else P.stone(g, s, s.L, 0, h, [], sc, q);
    for (const b of bays) if (!b.blank) P.win(g, s, b.u, 0.85, 0.65, 0.95, q, { kind: k ? 'rect' : 'arch', frame: k ? tc : lt });
  });
  const rk = q.p(['ziegel', 'schiefer', 'schindel']);
  P.gableRoof(g, f, {
    L: 2 * w,
    D: d,
    y: H + h,
    p: 1.25,
    kind: rk,
    col: PAL[rk][q.i(5)],
    mat: k ? 'fach' : 'stein',
    pc: k ? pc : sc,
    tc,
    seed: it.seed,
    hip: q.p([0, 0, 0.5, 1]),
    gable: k ? q.p([0, 2, 3]) : 1,
    ox: k ? 0.4 : 0.03,
    style: bs,
  });
  P.banner(g, f, -w * 0.5, H + h + 1.3, 0, PAL.paint[q.i(7)], 1.8, 1);
}
