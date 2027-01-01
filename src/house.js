// Gebäude. Alles hängt von Form, Zufallszahl und Umgebung (ctx) ab.
import { G, Frame, wallMap, roundMap, rectSides, boxMap, K, M, phase } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp, local } from './util.js';
import * as P from './parts.js';
import { mini } from './props.js';
import * as J from './join.js';
import * as FA from './fassade.js';
import * as ET from './eckturm.js';
import { nahte, stufen, kehle } from './naht.js';
import { mitFluegeln } from './fluegel-bau.js';
const { PAL, IRON, GOLD } = P;
const pick = (it, k, l, r) => (it[k] ? l[(it[k] - 1) % l.length] : r.p(l));
const w2 = (m, u, v, o) => m.at(u, v, o);
// Wo Wege die Wände kreuzen: Durchfahrt. Endet der Weg am Haus: Tür.
function access(ctx, f, L, D, off) {
  const F = { x: f.x, z: f.z, rot: f.r },
    hw = L / 2,
    hd = D / 2,
    pass = [];
  let best = null;
  // Ein Weg, der auf einen Durchgang des Spielers führt (umbau-loch.js), gehört dem: keine Haustür, keine zweite Durchfahrt
  const gang = (off || []).filter((o) => o.k === 'durchgang'),
    dort = (p) => {
      let b = null,
        was = null;
      const cr = [];
      for (const w of p.pts) {
        const [x, z] = local(F, w.x, w.z),
          q = [clamp(x, -hw, hw), clamp(z, -hd, hd)],
          d = hyp(x - q[0], z - q[1]);
        if (was && !d !== !was[2]) cr.push([(x + was[0]) / 2, (z + was[1]) / 2]);
        if (!b || d < b[2]) b = [...q, d];
        was = [x, z, d];
      }
      return b && gang.some(({ p: a, n }) => (cr.length ? cr : [b]).every(([x, z]) => Math.abs((x - a[0]) * n[2] - (z - a[2]) * n[0]) < 1.2));
    };
  const side = (x, z) => {
    const a = [hd - z, hw - x, hd + z, hw + x].map(Math.abs),
      s = a.indexOf(Math.min(...a));
    return [s, s === 0 ? x + hw : s === 1 ? hd - z : s === 2 ? hw - x : z + hd];
  };
  for (const p of ctx.paths) {
    if (gang.length && dort(p)) continue;
    const cr = [];
    let was = null;
    for (const q of p.pts) {
      const [x, z] = local(F, q.x, q.z),
        ins = Math.abs(x) < hw && Math.abs(z) < hd;
      if (was !== null && ins !== was[0]) cr.push(side((x + was[1]) / 2, (z + was[2]) / 2));
      was = [ins, x, z];
      const dx = Math.max(0, Math.abs(x) - hw),
        dz = Math.max(0, Math.abs(z) - hd),
        d = hyp(dx, dz);
      if (!best || d < best.d - 0.01) {
        const s = side(clamp(x, -hw, hw), clamp(z, -hd, hd));
        best = { d, s: s[0], u: s[1] };
      }
    }
    const ends = [p.pts[0], p.pts.at(-1)].some((q) => {
      const [x, z] = local(F, q.x, q.z);
      return Math.abs(x) < hw && Math.abs(z) < hd;
    });
    if (cr.length >= 2 && !ends) {
      for (const c of cr.slice(0, 2)) pass.push({ s: c[0], u: c[1], w: Math.min(p.w + 0.5, 3.4) });
    } else if (cr.length) best = { d: 0, s: cr[0][0], u: cr[0][1] };
  }
  return { pass, door: best && best.d < 8 ? best : null };
}
function around(g, it, ctx, sides, r, avoid, y0) {
  // Kleinkram an den Wänden
  const kinds = ['barrel', 'crate', 'sack', 'logs', 'bench', 'pot', 'bush', 'bush', 'pot', 'barrel'];
  sides.forEach((m, s) => {
    const n = Math.floor(m.L / 2.2);
    for (let i = 0; i < n; i++) {
      const q = rng(it.seed, s, i, 9);
      if (!q.is(0.42)) continue;
      const u = q.r(0.5, m.L - 0.5);
      if (avoid.some((a) => a.s === s && Math.abs(a.u - u) < a.w / 2 + 0.75)) continue;
      const p = m.at(u, 0, 0.5 + q() * 0.15),
        a = m.at(u, 0, 0);
      if (!ctx.free(p[0], p[2])) continue;
      const gy = ctx.h(p[0], p[2]);
      if (gy < -0.3 || Math.abs(gy - y0) > 1.3) continue;
      const f = new Frame(p[0], gy, p[2], Math.atan2(p[0] - a[0], p[2] - a[2])),
        k = q.p(kinds);
      mini[k](g, f, q);
      if (q.is(0.4) && k !== 'logs' && k !== 'bench') mini[q.p(kinds.slice(0, 3))](g, f.sub(0.68, 0, 0.05, q()), q);
    }
  });
}
// Erdgeschoss im Putz oft in einem zweiten Ton
const gcol = (X) => (X.two && X.mat !== 'fach' ? mixc(X.pc, X.jk % 2 ? X.sc : X.pt, X.jk % 2 ? 0.6 : 0.28) : X.pc);
// Zierband auf einem Balken, lange Stücke geteilt
function band(g, m, v0, v1, o, k, c) {
  const n = Math.ceil(m.L / 2.5);
  const weg = (u) => {
    const p = m.at(u, (v0 + v1) / 2, o - 0.06);
    return g.cut(p[0], p[1], p[2], p[1]);
  };
  for (let i = 0; i < n; i++) {
    let a = (m.L * i) / n,
      b = (m.L * (i + 1)) / n;
    // endet dort, wo der Balken im Nachbarn verschwindet
    if (g.cut) {
      while (a < b && weg(a + 0.03)) a += 0.06;
      while (b > a && weg(b - 0.03)) b -= 0.06;
    }
    if (b - a > 0.08) g.bild(m, a, b, v0, v1, o, M.fries + k - 1, c);
  }
}
// Gemalter Rahmen um ein Fenster im Putz
function rahmen(g, m, u, v, w, h, c) {
  const b = 0.17;
  g.mk = 0;
  for (const [a, e, y0, y1] of [[-w / 2 - b, -w / 2, v - b, v + h + b], [w / 2, w / 2 + b, v - b, v + h + b], [-w / 2, w / 2, v - b, v], [-w / 2, w / 2, v + h, v + h + b]]) g.bild(m, Math.max(0, u + a), Math.min(m.L, u + e), y0, y1, 0.014, 0, c);
  g.mk = M.box;
}
function foundation(g, sides, ymin, y0, c, r, skip = [], ops = []) {
  const d = y0 - ymin + 0.5;
  for (const [s, m] of sides.entries())
    if (!skip[s])
      P.stone(g, { ...m, at: (u, v, o) => m.at(u, v, o + 0.1) }, m.L + 0, -d, 0.22, ops[s] || [], c, r, { t: 0.4, row: 0.34, len: 0.62, seg: m.round ? 0.9 : 9 });
}
export const house = (it, ctx) => (it.fluegel?.length ? mitFluegeln(it, ctx, haus) : haus(it, ctx));
// ctx.bau sagt bei einem Haus mit Flügeln, was dieser Teil bekommt, siehe fluegel-bau.js
function haus(it, ctx) {
  const g = new (ctx.G || G)(it.seed),
    S = it.seed,
    R = (...a) => rng(S, ...a),
    r = R(1),
    PL = ctx.J || J.single(it, ctx.y0),
    { L, D } = PL,
    barn = it.t === 'barn',
    f = PL.f,
    n = barn ? 1 : it.h;
  const acc = access(ctx, f, L, D, it.um?.off);
  let { mat, gm, rk, pc, rc, tc, sc, wc, pt, bs, jet, shut, box, inf, st, bc } = PL.s;
  const X = PL.s;
  g.hw = R(90)();
  g.fm = barn ? null : { rs: X.rs, rp: X.rp, sd: S };
  if (acc.pass.length && gm !== 'stein') gm = 'stein';
  const matC = (m) => (m === 'stein' ? sc : m === 'holz' ? wc : pc),
    fh = X.fh,
    // zugewachsene Seiten: 0 vorn, 1 rechts, 2 hinten, 3 links
    gs = [PL.gz[0], PL.gx[0], PL.gz[1], PL.gx[1]],
    side = (m) => {
      const a = m.at(1, 0, 0),
        b = m.at(1, 0, 1);
      return [b[0] - a[0], b[2] - a[2]];
    },
    frei = (s, u, w = 1.3, v = 0, hh = 2.1) => !gs[s] && J.clearAt(PL, S0[s], u, v, w, hh);
  g.cut = J.cutter(PL, g);
  let y = 0,
    hw = L / 2,
    hd = D / 2;
  const S0 = rectSides(f, hw, hd, 0);
  joinWalls(g, PL, ctx, S0, { gm, mat, pc, sc, tc, wc, pt, rk, rc, gc: gcol(X), X }, R);
  const fs = PL.swap ? 3 : 0, // Vorderseite des Hauses
    reihe = PL.tight.some(Boolean) || PL.rel.length > 0;
  const ohne = ctx.bau && !ctx.bau.tuer;
  let door = acc.pass.length || ohne ? null : acc.door,
    dr = R(13);
  if (!acc.pass.length && !door && !ohne) door = { s: fs, u: S0[fs].L * dr.r(0.3, 0.7) };
  if (door) {
    const l = S0[door.s].L;
    // neben den Flügeln einer Scheune muss das ganze Tor Platz haben, sonst steht es halb im Flügel
    const weit = barn && ctx.bau,
      rand = weit ? 1.6 : 0.95;
    door = { ...door, u: clamp(door.u, rand, l - rand) };
    const good = (s, u) => (weit ? S0[s].L > 3.1 && frei(s, u, 2.9, 0, 2.4) && [-1.4, 0, 1.4].every((d) => !ctx.hit(...S0[s].at(u + d, 1, 0.5))) : frei(s, u) && !ctx.hit(...S0[s].at(u, 1, 0.7)));
    if (!good(door.s, door.u)) {
      let b = null;
      for (let k = 0; k < 4; k++)
        for (const t of [0.5, 0.25, 0.75, 0.12, 0.88]) {
          const s = (door.s + k) % 4,
            u = clamp(S0[s].L * t, rand, S0[s].L - rand),
            c = k * 3 + (k ? Math.abs(t - 0.5) : Math.abs(u - door.u) / 5);
          if ((!b || c < b.c) && good(s, u)) b = { c, s, u };
        }
      door = b && { s: b.s, u: b.u };
    }
  }
  // Türen gehen nie ins Wasser: dann auf die trockene Seite
  const dry = (k) => {
      const q = S0[k],
        p = q.at(q.L / 2, 0, 1.3);
      return ctx.h(p[0], p[2]) > -0.45;
    },
    open = (k) => {
      const q = S0[k];
      return frei(k, q.L / 2) && dry(k) && !ctx.hit(...q.at(q.L / 2, 1, 0.7));
    };
  if (door && !dry(door.s)) {
    const k = [1, 3, 2].map((i) => (door.s + i) % 4).find(open);
    if (k !== undefined) door = { s: k, u: S0[k].L * 0.5 };
  }
  const avoid = [...acc.pass];
  gs.forEach((v, s) => v && avoid.push({ s, u: S0[s].L / 2, w: 99 }));
  if (door) avoid.push({ s: door.s, u: door.u, w: barn ? 2.8 : 1.3 });
  const wheel =
    ctx.wet && !barn
      ? S0.findIndex((m, s) => {
          if (gs[s] || (door && door.s === s) || ctx.bau?.voll[s]) return false;
          const p = m.at(m.L / 2, 0, 1.3);
          return ctx.h(p[0], p[2]) < -0.65;
        })
      : -1;
  const dp = door && !barn ? { u: door.u, v: -0.02, w: 1.05, h: 1.97, arch: gm !== 'fach' && R(18).is(0.75) } : null;
  foundation(
    g,
    S0,
    ctx.ymin,
    ctx.y0,
    sc,
    R(12),
    gs,
    S0.map((_, s) => (dp && door.s === s ? [{ ...dp, h: 0.6, arch: false }] : [])),
  );
  // Kamin außen am Giebel
  let ks = null;
  const kq = R(53);
  if (!barn && !jet && n < 4 && kq.is(0.5))
    for (const s of kq.is(0.5) ? [1, 3] : [3, 1]) {
      const i = s === 1 ? 0 : 1,
        m = S0[s],
        e = kq.p([-1, 1]),
        u = m.L / 2 + e * clamp(m.L * 0.24, 0.95, m.L / 2 - 0.62);
      if (ks || gs[s] || PL.ext[i] || PL.hips[i] || PL.s.gab === 1 || PL.s.gab === 6 || s === wheel || door?.s === s || acc.pass.some((a) => a.s === s) || m.L < 3.1) continue;
      const p = m.at(u, 0, 0.75);
      if (!ctx.free(p[0], p[2], 0.1) || ctx.h(p[0], p[2]) < -0.4 || [0.5, 2.5, fh * n, fh * n + 2].some((v) => ctx.hit(...m.at(u, v, 0.7))) || !frei(s, u, 1.2, 0, fh * n)) continue;
      ks = { s, u, m };
      avoid.push({ s, u, w: 1.3 });
    }
  // Schmuck: Schauseiten sind die Türseite und alles, was zu einem Weg schaut
  const F = FA.stand(X, n, R, barn, ctx.schlicht);
  S0.forEach((m, s) => {
    const p = m.at(m.L / 2, 0, 1.5),
      w = ctx.nearPath(p[0], p[2]);
    F.weg[s] = w ? Math.round(w.d * 2) : 99;
    F.sch[s] = !barn && !gs[s] && (door?.s === s || (w && w.d < w.p.w / 2 + 5.5));
  });
  let ecken = []; // Ecktürmchen, siehe eckturm.js
  const umfeld = (m, s) => {
    const p = (u, o) => m.at(u, 0, o);
    return {
      frei: (u, w, v0, v1, o = 0.4) => !gs[s] && !ET.imWeg(ecken, PL, m, u, w, v0, v1) && J.clearAt(PL, m, u, v0, w, v1 - v0, o) && !ctx.hit(...m.at(u, (v0 + v1) / 2, o)),
      belegt: (u, w) => avoid.some((a) => a.s === s && Math.abs(a.u - u) < (a.w + w) / 2) || !ctx.free(p(u, 0.75)[0], p(u, 0.75)[2]),
      h: (u, o) => ctx.h(p(u, o)[0], p(u, o)[2]) - ctx.y0,
      boden: (u, o, t) => {
        const h = ctx.h(p(u, o)[0], p(u, o)[2]);
        return h > -0.4 && Math.abs(h - ctx.y0) < t;
      },
      sperr: (u, w) => avoid.push({ s, u, w }),
    };
  };
  if (!barn) FA.motiv(F, { X, n, R, S0, PL, ctx, um: S0.map(umfeld), door, avoid, dach: PL.hips.every((h) => h !== 1) });
  const mot = F.mot || {},
    // Punkt frei von Nachbarn?
    roofFree = (x, z, y0, m = 0.1) => {
      const p = f.p(x, 0, z);
      return ![...PL.rel, ...PL.close].some(({ O }) => J.solid(O, p[0], ctx.y0 + y0, p[2], m, 0));
    },
    auf = (s, u, w) => mot.s === s && mot.u !== undefined && Math.abs(mot.u - u) < (mot.w + w) / 2;
  const LD = [M.raute, M.raute, M.raute, M.blei, 0, M.klar][X.ld],
    gc = gcol(X),
    fc = X.fc || tc,
    lt = mixc(sc, PAL.plaster[3], 0.35),
    sw = mat === 'putz' && R(54).is(0.55), // Steingewände im Putz
    wear = R(56).p([0.3, 0.8, 1, 1.6]);
  // Ecktürmchen: reiche Häuser haben von selbst eins, andere durch den Umbau. Erst der Platz, damit Fenster, Gauben und Rohre ihm ausweichen
  const tc4 = R(43),
    ecke = [tc4.is(0.5) ? 1 : -1, tc4.is(0.5) ? 1 : -1],
    eckfrei = (cx, cz) => {
      if (gs[cx > 0 ? 1 : 3] || gs[cz > 0 ? 0 : 2] || !roofFree(cx * PL.hw, cz * PL.hd, fh * (n - 1) - 1, 1.1)) return null;
      const t = ET.lage(PL, cx, cz),
        hits = (y, o) => [-1, 0, 1].some((a) => ctx.hit(...f.p(t.x + cx * o * (a < 0 ? 1.3 : a ? 0 : 1), y, t.z + cz * o * (a > 0 ? 1.3 : a ? 0 : 1))));
      if (!roofFree(t.x, t.z, t.y - t.tief * 0.7, t.R * 0.6) || hits(t.y + 0.4, t.R * 0.85) || hits(t.y + t.H, t.R * 0.85) || hits(t.y - t.tief * 0.6, 0.6)) return null;
      // was am Haus schon feststeht: Kamin, großer Erker oder Treppenturm, auf niedrigen Häusern auch Tür und Durchfahrt
      for (let s = 0; s < 4; s++) {
        const l = S0[s].L,
          u = ET.anSeite(t, s, l),
          nah = (v, w) => Math.abs(v - u) < t.R + w;
        if (u === null) continue;
        if ((ks?.s === s && nah(ks.u, 1)) || (mot.s === s && (mot.art === 'turm' ? nah(mot.u, 1.45) : mot.art === 'erker' && nah(mot.u, 1.15)))) return null;
        if (mot.s === s && mot.art === 'laube' && n < 4) return null;
        if (n < 3 && ((door?.s === s && nah(door.u, n > 1 ? 0.5 : 0.35)) || acc.pass.some((a) => a.s === s && nah(a.u, a.w / 2 - 0.1)))) return null;
      }
      return t;
    };
  if (n >= 3 && mot.art !== 'turm' && !mot.hoch && R(42).is(0.45) && !gs[ecke[0] > 0 ? 1 : 3] && !gs[ecke[1] > 0 ? 0 : 2] && roofFree(ecke[0] * PL.hw, ecke[1] * PL.hd, fh * (n - 1) - 1, 1.1)) {
    // Passt es an seiner Ecke nicht, nimmt es die nächste
    const t = [[1, 1], [-1, 1], [1, -1], [-1, -1]].reduce((t, [a, b]) => t || eckfrei(ecke[0] * a, ecke[1] * b), null);
    if (t) ecken.push(t);
  }
  const eigen = ecken.length;
  if (it.t === 'house' && it.um?.ei?.tuermchen) {
    const w = it.um.ei.tuermchen,
      wo = Array.isArray(w) && w[1] >= 1 && w[1] <= 4 ? w[1] - 1 : -1,
      e = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
    // Ecken von vorn gesehen, die Form des Hauses kann quer dazu liegen
    for (const i of wo < 0 ? [0, 1, 2, 3] : [[0, 1], [0, 2], [2, 3], [1, 3]][wo]) {
      const [a, b] = PL.swap ? [-e[i][1], e[i][0]] : e[i];
      if (ecken.length - eigen > 1 || ecken.some((t) => t.cx === a && t.cz === b)) continue;
      const t = eckfrei(a, b);
      if (t) ecken.push(t);
    }
    g.out.eck = { l: ecken.slice(eigen), X, lead: LD, rk, rc };
  }
  // Abstand einer Stelle im Haus zum nächsten Türmchen
  const zumTurm = (x, z) => Math.min(99, ...ecken.map((t) => hyp(x - t.x, z - t.z) - t.R));
  const occ = S0.map(() => []),
    wt0 = X.wt;
  for (let k = 0; k < n; k++) {
    const mid = k === 1 && X.mid,
      m0 = mid ? 'stein' : k ? mat : gm,
      h = k ? fh : fh + X.fg,
      wt = wt0 === 5 ? R(49, k).i(5) : wt0,
      sd = rectSides(f, hw, hd, y),
      // bündig zum Nachbarn: der Überstand fällt an dieser Seite weg, alles andere bleibt am Platz
      T = PL.tight,
      ov = [T[0] && hw - L / 2, T[1] && hw - L / 2, T[2] && hd - D / 2, T[3] && hd - D / 2],
      cl = [[1, 0], [2, 3], [0, 1], [3, 2]].map((a, s) => [ov[a[0]], ov[a[1]], ov[[2, 0, 3, 1][s]]]);
    cl.forEach(([a, b, o], s) => {
      if (!a && !b && !o) return;
      const m = sd[s];
      sd[s] = { ...m, L: m.L - a - b, at: (u, v, w) => m.at(u + a, v, w - o) };
    });
    if (k && jet)
      for (const [i, m] of sd.entries()) {
        // Balkenköpfe: schlicht, hell bemalt, mit Rundung oder weit gesetzt auf Knaggen
        const jk = X.jk,
          sp = [0.62, 0.62, 0.52, 1.1][jk];
        for (let x = 0.25, u; x < m.L + cl[i][0]; x += sp) {
          if ((u = x - cl[i][0]) < 0.08) continue;
          const col = vary(R(k, (x * 9) | 0), tc, 0.12);
          g.hx(m, u - 0.07, u + 0.07, -0.2, 0.0, -0.4, 0.02, col);
          if (jk === 1) g.bild(m, u - 0.055, u + 0.055, -0.175, -0.025, 0.026, M.laden + 6, pt);
          else if (jk === 2) g.hx(m, u - 0.065, u + 0.065, -0.14, -0.02, 0, 0.09, col);
          else if (jk === 3) for (const [a, b, c] of [[-0.5, -0.36, 0.1], [-0.36, -0.2, 0.17]]) g.hx(m, u - 0.06, u + 0.06, a, b, -jet - 0.02, c - jet + 0.02, col);
        }
        if (X.band) band(g, m, k ? 0.02 : 0, X.tw - 0.01, 0.082, X.band, tc);
      }
    else if (k && X.band && mat !== 'stein' && mat !== 'holz') for (const m of sd) band(g, m, 0.02, X.tw - 0.01, 0.082, X.band, mat === 'fach' ? tc : mixc(pc, tc, 0.75));
    sd.forEach((m, s) => {
      if (gs[s] && [L, D][1 - (s % 2)] / 2 + gs[s] > (s % 2 ? hw : hd) + 0.05) return;
      g.nrm = side(m);
      g.wid = k * 8 + s;
      const q = R(20, k, s),
        op = k
          ? []
          : acc.pass
              .filter((a) => a.s === s)
              .map((a) => ({
                u: clamp(a.u, a.w / 2 + 0.2, m.L - a.w / 2 - 0.2),
                v: -0.9,
                w: Math.min(a.w, m.L - 0.5),
                h: h - 0.35 + 0.9,
                arch: true,
              }));
      const [ca, cb] = cl[s],
        full = m.L + ca + cb,
        nb = Math.max(1, Math.round(full / (m0 === 'fach' ? 1.55 : 1.9))),
        bays = [];
      for (let i = 0; i < nb; i++) {
        const b = R(21, k ? 1 : 0, s, i),
          bk = R(22, k, s, i),
          w0 = full / nb,
          w = w0 - (i ? 0 : ca) - (i < nb - 1 ? 0 : cb),
          u = (i + 0.5) * w0 - ca,
          c = m.at(u, 1.2, 0.7);
        let blank =
          !b.is(k ? 0.72 : 0.55) || ctx.hit(c[0], c[1], c[2]) || !J.clearAt(PL, m, u, 0.8, 0.95, 1.2) || (!k && avoid.some((a) => a.s === s && Math.abs(a.u - u) < a.w / 2 + 0.75)) || (k && ks?.s === s && Math.abs(ks.u - u) < 1.15) || barn;
        if (ecken.length && ET.imWeg(ecken, PL, m, u, 0.8, 0.8, 2.15, 0.2)) blank = true;
        if (k === 0 && s === wheel) blank = true;
        if (ca + cb && Math.min(u, m.L - u) < 0.52) blank = true;
        // Laibung und Scheibe dürfen nirgends im Nachbarn stecken, sonst bliebe ein Loch
        if (g.cut && !blank)
          for (const a of [-0.6, 0, 0.6])
            for (const v of [0.95, 2.1])
              for (const o of [0.05, -0.2]) {
                const p = m.at(u + a, v, o);
                blank ||= g.cut(p[0], p[1], p[2], p[1]);
              }
        bays.push({ w, u, blank, sill: 0.92, r: bk });
      }
      const seg = PL.rel.length ? 0.9 : 9,
        dr = !k && dp && door.s === s ? dp : null,
        stein = m0 === 'stein' || (m0 === 'putz' && sw),
        sur = m0 === 'putz' && !sw ? X.sur : 0,
        hw0 = Math.min(h - 1.32, R(55, k, s).r(0.95, 1.15) + (wt === 3 ? 0.18 : wt === 4 ? -0.24 : 0)),
        deep = m0 === 'stein' ? 0.2 : m0 === 'holz' ? 0.11 : 0.18,
        ops = dr ? [...op, dr] : [...op],
        late = [];
      // Efeu und Wandschmuck lassen dem Türmchen Platz
      for (const t of ecken) {
        const u = ET.anSeite(t, s, m.L);
        if (u !== null && y + h > t.y - t.tief) occ[s].push({ u, v: Math.max(y, t.y - t.tief), w: 2 * t.R + 0.5, h: 9 });
      }
      const um = umfeld(m, s),
        ei = mot.art === 'erker' && mot.s === s && k >= mot.k0 && bays[mot.i] ? mot.i : -9;
      if (ei >= 0) bays[ei].blank = false;
      if (mot.s === s && mot.art === 'turm') {
        for (const b of bays) if (Math.abs(b.u - mot.u) < b.w / 2 + 0.95) b.blank = b.voll = true;
        occ[s].push({ u: mot.u, v: y, w: 2, h });
      }
      if (mot.s === s && mot.art === 'laube' && k === 1) occ[s].push({ u: m.L / 2, v: y - 0.3, w: m.L + 1, h: h + 0.3 });
      // Erst planen, dann mauern: die Wand bleibt hinter Fenstern offen
      for (const [bi, b] of bays.entries()) {
        if (b.blank) continue;
        const t = b.r,
          dbl = m0 !== 'stein' && b.w > 1.3 && t.is(0.35),
          ww = (dbl ? 1.05 : m0 === 'stein' ? 0.72 : 0.78) - (wt === 4 ? 0.14 : 0),
          sl = k ? b.sill : 1.0,
          duo = wt === 1 && b.w > 1.45 && !dbl && !(m0 === 'stein' && Math.min(b.u, m.L - b.u) < 1.16),
          band = wt === 2 && m0 !== 'stein' && b.w > 1.5 && Math.min(b.u, m.L - b.u) > 0.75,
          kd = m0 === 'stein' ? (t.is(0.6) ? 'arch' : 'rect') : 'rect';
        if (bi === ei) {
          late.push(() => FA.erker(g, m, b.u, h, sl, t, { pc: matC(mat) === sc ? mixc(sc, PAL.plaster[3], 0.12) : matC(mat), tc, pt, rk, rc, lead: LD, lt: mixc(sc, PAL.plaster[3], 0.24), stein: mat === 'stein' || (mat === 'putz' && sw), vorhang: F.vorhang, bc: mat === 'stein' && st > 2 ? bc : inf && inf < 6 ? bc : null, hoch: mot.hoch }, k === mot.k0, k === n - 1, mot.o));
          occ[s].push({ u: b.u, v: y, w: 1.8, h });
          continue;
        }
        // Erker, Balkon
        if (k && k === n - 1 && n > 1 && t.is(0.12) && !mot.art && !occ[s].some((o) => o.w === 1.8) && b.w > 1.3 && m.L > 3 && !(ecken.length && ET.imWeg(ecken, PL, m, b.u, 1.6, 0, h, 0.2))) {
          late.push(() => oriel(g, m, b.u, 1.3, h - 0.42, sl, t, { pc: matC(mat) === sc ? mixc(sc, PAL.plaster[3], 0.4) : matC(mat), tc, rk, rc, sc, lead: LD }));
          occ[s].push({ u: b.u, v: y, w: 1.8, h });
          continue;
        }
        if (k && t.is(0.07) && !mot.art && b.w > 1.4 && m0 !== 'stein' && !(ecken.length && ET.imWeg(ecken, PL, m, b.u, 1.9, 0, h, 0.2))) {
          late.push(() => balcony(g, m, b.u, t, tc, pt));
          occ[s].push({ u: b.u, v: y, w: 2, h });
          continue;
        }
        for (const e of duo ? [-0.36, 0.36] : [0]) {
          const w = duo ? 0.48 : band ? 1.2 : ww;
          const la = shut && !dbl && !duo && !band && !(ca + cb && Math.min(b.u, m.L - b.u) < w * 1.05) && !(Math.abs(bi - ei) === 1 && b.w < 2.1) && !(ecken.length && ET.imWeg(ecken, PL, m, b.u, w * 2.1, 0.9, 2, 0.05)),
            op = { u: b.u + e, v: sl, w, h: hw0, arch: kd === 'arch', fe: 1, la };
          ops.push(op);
          if (um.frei(b.u + e, w, sl, sl + hw0)) (g.out.fen ??= []).push([m, b.u + e, sl, w, hw0, deep, la, k, op]);
          // gemalter Rahmen im Putz
          if (sur) late.push(() => rahmen(g, m, b.u + e, sl, w, hw0, sur > 1 ? mixc(X.pt, pc, 0.35) : lt));
          late.push(() => {
            op.kiste = box && t.is(0.6);
            P.win(g, m, b.u + e, sl, w, hw0, t, {
              sh: stein ? 0.075 : 0,
              deep,
              lead: LD,
              kind: kd,
              vor: stein ? 0 : m0 === 'fach' ? 0.07 : 0.03,
              cols: band ? 4 : dbl ? 3 : 2,
              frame: stein ? lt : fc,
              sf: X.sf,
              paint: la ? pt : null,
              box: op.kiste,
              vorhang: F.vorhang && R(129, k, s, bi).is(0.65) ? F.vorhang : null,
            });
          });
        }
        occ[s].push({ u: b.u, v: y + sl, w: ww * 2, h: hw0 });
      }
      late.push(...FA.planen(g, F, { m, k, s, n, h, m0, bays, ops, X, R, frei: um.frei }));
      if (m0 === 'stein') P.mauer(g, m, m.L, 0, h, ops, sc, q, { seg, st: op.length ? 0 : mid ? 3 : st, bc });
      else if (m0 === 'holz') P.boards(g, m, m.L, 0, h, ops, wc, q);
      else if (m0 === 'fach') P.plaster(g, m, m.L, 0, h, ops, inf ? (inf > 5 ? sc : bc) : pc, q, 9, 0.25, sc, 0, inf ? (inf > 5 ? M.bruch : M.verband) : M.putz);
      else P.plaster(g, m, m.L, 0, h, ops, k ? pc : gc, q, 9, 0.25, sc, (k ? 0.35 : 1) * wear);
      if (m0 === 'stein' || (sw && m0 === 'putz' && wear > 0.5))
        for (const u of [0, m.L]) P.quoins(g, m, u, u ? -1 : 1, 0, h, mixc(sc, PAL.plaster[3], 0.12), q, { o0: -0.05, o1: m0 === 'putz' ? 0.05 : 0.11, ops });
      if (m0 === 'fach') P.timber(g, m, m.L, h, bays, tc, R(23, k ? 1 : 0), k ? X.bu : bs, dr, X);
      if (m0 === 'putz' && !sw && X.sur)
        for (const e of [0, 1]) if (!ops.some((o) => (e ? m.L - o.u : o.u) - o.w / 2 < 0.6)) g.bild(m, e ? m.L - 0.42 : 0, e ? m.L : 0.42, k ? 0 : 0.22, h - 0.14, 0.012, M.quader + e, k ? pc : gc);
      if (m0 === 'holz') for (const u of [0, m.L]) g.hx(m, u - 0.11, u + 0.11, 0, h, -0.05, 0.1, tc);
      if (m0 === 'putz') {
        g.hx(m, -0.05, m.L + 0.05, h - 0.14, h, -0.05, 0.07, vary(q, sc, 0.1));
      }
      {
        // Übergänge: Nachbar und Stockwerk darunter greifen in die Wand
        const zu = ops.map((o) => ({ ...o, w: o === dr ? 1.5 : o.w * (shut ? 1.95 : 1.1) })).concat(occ[s].filter((o) => o.v === y && o.w > 1.7).map((o) => ({ u: o.u, v: 0, w: 1.2, h })));
        nahte(g, PL, m, { k, s, y, h, m0, ops: zu, tc, X: mid ? { ...X, st: 3 } : X });
        if (!op.length && k && !jet && k < 3 && (k === 1 ? gm === 'stein' : X.mid) && m0 !== 'holz' && (mid || m0 !== 'stein')) {
          const z = R(71, k, s);
          if (R(71, k).is(0.7)) stufen(g, m, { h, ops: zu, art: k === 2 || st > 2 ? 'ziegel' : 'stein', c: k === 2 || st > 2 ? bc : sc, m0, q: z });
        }
      }
      for (const o of op) {
        const R0 = o.w / 2,
          sp = o.v + o.h - R0;
        g.arc(m, o.u, sp, R0, R0 + 0.34, 0, Math.PI, 11, -0.33, 0.14, () => vary(q, mixc(sc, PAL.stone[2], 0.5), 0.16));
        for (const e of [-1, 1])
          for (let v = -0.6, i = 0; v < sp - 0.1; v += 0.4, i++)
            g.brick(
              m,
              e < 0 ? o.u - R0 - (i % 2 ? 0.3 : 0.42) : o.u + R0,
              e < 0 ? o.u - R0 : o.u + R0 + (i % 2 ? 0.3 : 0.42),
              v,
              Math.min(sp, v + 0.39),
              -0.33,
              0.14,
              vary(q, sc, 0.16),
            );
        occ[s].push({ u: o.u, v: 0, w: o.w + 0.8, h: h });
      }
      for (const f of late) f();
      if (mot.s === s && mot.art === 'laube' && k === 1) {
        // von a bis b in Maßen der Erdgeschosswand
        const v = jet - (cl[s][0] || 0),
          l = mot.a > 0 ? mot.a + v : 0,
          z = mot.b < S0[s].L ? mot.b + v : m.L;
        FA.laube(g, { ...m, L: z - l, at: (u, w, o) => m.at(u + l, w, o) }, F, { X, R, h, y, jet, h0: (u) => (mot.po ? Math.floor(um.h(u + l, mot.D) * 10) / 10 - y : -y), rk, rc, door: door?.s === s ? door.u + v - l : null, dach: n === 2 && s % 2 === 0 });
      }
      if (mot.s === s && mot.art === 'kleb' && !k) FA.kleb(g, m, h, F, { X, R, rk, rc, rand: [0, 1].map((e) => FA.nachbar(PL, s, e)) });
      FA.wand(g, F, { ...um, m, k, s, n, h, y, m0, ops, occ: occ[s], bays, X, R, ctx, tight: cl[s], dr, jet, sw, wear, mid, hu: k > 1 ? fh : fh + X.fg });
      for (const o of ops) if (!o.fe && o !== dr && !op.includes(o)) occ[s].push({ u: o.u, v: y + o.v, w: 1.1, h: o.h });
    });
    if (k === 0 && acc.pass.length) {
      const m = boxMap(f);
      for (let x = -hw + 0.4; x < hw - 0.2; x += 0.7) g.box(f, x, h - 0.25, 0, 0.18, 0.22, D - 0.4, vary(R(24), tc, 0.15));
      g.box(f, 0, h - 0.05, 0, L - 0.3, 0.06, D - 0.3, wc);
    }
    y += h;
    if (PL.lv[k + 1]) ({ hw, hd } = PL.lv[k + 1]);
  }
  g.nrm = null;
  if (mot.art === 'turm') FA.turm(g, S0[mot.s], F, { X, H: y, R, lead: LD, tief: ctx.y0 - ctx.ymin + 0.5, rc, rk });
  if (door && !barn) {
    const m = S0[door.s],
      q = R(14),
      lb = mot.s === door.s && (mot.art === 'laube' || mot.art === 'kleb'),
      pz = lb ? (q(), 0) : q.is(jet || n > 1 ? 0.45 : 0.6) && !(n === 1 && rk === 'stroh') ? R(68).p([1, 2, 3]) : 0;
    P.door(g, m, door.u, q, {
      paint: R(15).is(0.5) ? pt : wc,
      frame: tc,
      leaf: [0, 0, 0, M.laden + 4, M.laden + 4, M.laden + 6][R(17).i(6)],
      year: pz !== 3 && R(19).is(0.4) ? 1380 + R(19, 1).i(330) : 0,
      arch: dp.arch,
      deep: gm === 'holz' ? 0.13 : 0.19,
      stoneC: mixc(sc, PAL.plaster[3], 0.25),
      porch: pz,
      roofC: rk === 'schindel' ? rc : PAL.schindel[q.i(5)],
      h: 1.95,
    });
    const sd = door.u > m.L / 2 ? -1 : 1;
    P.lantern(g, m, door.u + sd * 0.95, 1.65, q);
    FA.tuer(g, F, { ...umfeld(m, door.s), m, u: door.u, R, X, sd, m0: gm, porch: pz });
    occ[door.s].push({ u: door.u, v: 0, w: 1.7, h: 2.6 });
    if (ctx.street(...[m.at(door.u, 0, 1)].flatMap((a) => [a[0], a[2]])) && n > 1) trade(g, m, door.u, sd, R(16), { tc, wc, pt, lb, voll: (u) => auf(door.s, u, 1.9) && mot.k0 < 2 }, ctx);
  }
  hillside(g, PL, S0, ctx, door, gs, frei, avoid, { sc, tc, wc, pt }, R);
  if (barn && door) {
    const s = door ? door.s : 0,
      m = S0[s],
      u = clamp(door.u, 1.6, m.L - 1.6);
    const st = g.st;
    g.st = 1; // Bauphase der Fenster und Türen, daran erkennt auch umbau-loch.js das Tor
    if (!acc.pass.length)
      for (const e of [-1, 1]) {
        const a = e < 0 ? u - 1.35 : u,
          b = a + 1.35;
        P.boards(g, { at: (x, v, o) => m.at(a + x, v, o + 0.06) }, 1.35, 0, 2.7, [], pt, R(30, e + 1), { tuer: true });
        for (const v of [0.15, 1.3, 2.5]) g.hx(m, a + 0.04, b - 0.04, v, v + 0.14, 0.1, 0.16, PAL.plaster[3]);
        g.beam(m, e < 0 ? a + 0.1 : b - 0.1, 0.25, e < 0 ? b - 0.1 : a + 0.1, 1.3, 0.13, 0.1, 0.15, PAL.plaster[3]);
        g.beam(m, e < 0 ? a + 0.1 : b - 0.1, 1.45, e < 0 ? b - 0.1 : a + 0.1, 2.5, 0.13, 0.1, 0.15, PAL.plaster[3]);
      }
    g.st = st;
    const q = m.at(clamp(u + 2.4, 0, m.L - 0.2), 0, 1.2);
    if (ctx.free(q[0], q[2])) mini.hay(g, new Frame(q[0], ctx.h(q[0], q[2]), q[2]), R(31));
  }
  // Dach
  const q = PL.s.q,
    hip = Math.max(...PL.hips),
    gab = PL.s.gab;
  g.part = 'roof';
  g.nah = kehle(PL);
  const RF = P.gableRoof(g, f, {
    L: 2 * hw,
    D: hd,
    y,
    p: PL.p,
    ov: PL.ov,
    ox: PL.ox,
    up: PL.up,
    kind: rk,
    col: rc,
    hip: PL.hips,
    F: PL.form(),
    mat: mat,
    pc: matC(mat),
    tc,
    seed: S,
    style: bs,
    gable: gab,
    X,
    add: [0, 1].map((i) => J.endX(PL, i) - hw),
    ext: PL.ext,
    kante: J.kante(PL),
    clear: (m, u, v, w, h) => J.clearAt(PL, m, u, v, w, h),
  });
  aprons(g, PL, R);
  g.nah = null;
  g.part = '';
  // Fußpfette schließt die Luft unter dem Aufschiebling
  if (RF.F.kick > 0.1 || RF.F.A > 0.05)
    for (const s of [1, -1]) {
      if (PL.gz[s > 0 ? 0 : 1]) continue;
      const m = wallMap(f, -s * hw, s * hd, s * hw, s * hd, y),
        N = Math.ceil(hw);
      for (let i = 0; i < N; i++) {
        const [a, b] = [(2 * hw * i) / N, (2 * hw * (i + 1)) / N],
          h = (u) => RF.at(s * (u - hw) * 0.98, s * hd) - y - 0.13;
        if (Math.min(h(a), h(b)) > 0.02) g.hex8([m.at(a, -0.04, -0.2), m.at(b, -0.04, -0.2), m.at(b, h(b), -0.2), m.at(a, h(a), -0.2), m.at(a, -0.04, 0.03), m.at(b, -0.04, 0.03), m.at(b, h(b), 0.03), m.at(a, h(a), 0.03)], tc);
      }
    }
  g.cut = null;
  const onRoof = (x, z) => y && f.p(x, RF.at(x, z), z);
  if (!barn) {
    if (ks) {
      P.wallStack(g, ks.m, ks.u, Math.min(0, ctx.ymin - ctx.y0) - 0.4, y - 0.2, RF.ridge + 0.25, R(57), sc);
      occ[ks.s].push({ u: ks.u, v: -1, w: 1.6, h: 99 });
    }
    const nc = ctx.bau?.kamin === false ? 0 : (L > 7 && q.is(0.5) ? 2 : 1) - (ks && R(58).is(0.8) ? 1 : 0);
    for (let i = 0; i < nc; i++) {
      let x = (i ? -1 : 1) * hw * q.r(0.35, 0.72);
      const z = q.r(-0.3, 0.3) * hd;
      for (let j = 0; j < 8 && zumTurm(x, z) < 0.85; j++) x -= Math.sign(x) * 0.2;
      const yb = RF.at(x, z) - 0.5,
        cs = [q.r(0.35, 0.85), q.is(0.2) ? PAL.ziegel[q.i(3)] : sc];
      if (roofFree(x, z, yb, 0.4) && !PL.side.some((o) => Math.abs((o.e ? -hw : hw) - x) < 2.8)) P.chimney(g, f, x, yb, z, RF.ridge - yb + cs[0], R(48, i), cs[1]);
    }
  }
  // Gauben
  const nd = hd > 1.7 && hip !== 1 ? Math.max(0, Math.floor((2 * hw - 1.6) / 2.5)) : 0,
    dk = q.i(4),
    dt = R(47).i(6),
    dm = mat === 'stein' ? pc : matC(mat),
    dkind = { kind: rk, col: rc, mat: 'putz', pc: dm, tc, seed: S };
  // Neben einem Ecktürmchen rückt das Zwerchhaus zur Seite
  const zwfrei = (x, w, sg) => ecken.every((t) => t.cz !== sg || Math.abs(x * sg - t.x) > w + t.R + 0.45);
  if ((dt === 5 || mot.art === 'zwerch') && !barn && RF.H > (mot.art === 'zwerch' ? 2.9 : 3.1) && hw > (mot.art === 'zwerch' ? 2.1 : 2.2) && hip !== 1) {
    // Zwerchhaus: Giebel über der Fassade, bricht durch die Traufe
    const zw = mot.art === 'zwerch',
      sg = zw ? (mot.s ? -1 : 1) : R(47, 1).is(0.5) ? 1 : -1,
      w = Math.min(zw ? 1.6 : 1.35, hw * (zw ? 0.48 : 0.42)),
      vo = PL.ov + (rk === 'stroh' ? 0.3 : 0.16), // steht auf Kragbalken vor Traufe und Rinne, sonst liefen Ziegel vor seinen Fenstern durch
      // bei einem niedrigen Haus neben die Tür, deren Vordach ragte sonst hinein
      tx = n === 1 && door && door.s === (sg > 0 ? 0 : 2) ? door.u - L / 2 : 99,
      rx = hw - w - 0.25,
      x = [R(47, 2).r(-0.35, 0.35) * hw, tx - w - 0.85, tx + w + 0.85].find((v, i) => (!i || Math.abs(v) < rx) && Math.abs(v - tx) > w + 0.8 && (!ecken.length || zwfrei(v, w, sg))) ?? (ecken.length ? [-0.3, 0.3, -0.6, 0.6, -1, 1].map((v) => v * rx).find((v) => zwfrei(v, w, sg)) : undefined) ?? (tx > 0 ? -rx : rx),
      ff = f.sub(0, 0, 0, sg > 0 ? 0 : Math.PI),
      hh = Math.min(1.55, RF.H - w * 1.15 - 0.75);
    if ((!ecken.length || zwfrei(x, w, sg)) && [-1, 0, 1].every((a) => [0.2, 0.9, 1.15].every((b) => roofFree((x + a * w) * sg, b * hd * sg, y + 0.3))) && !gs[sg > 0 ? 0 : 2]) {
      const m = wallMap(ff, x - w, hd + vo, x + w, hd + vo, y - 0.12 - vo);
      const hz = hh + 0.12 + vo; // von den Kragbalken bis unter den Giebel
      for (let i = 0; i < 5; i++) g.hx(m, lerp(0.08, 2 * w - 0.08, i / 4) - 0.07, lerp(0.08, 2 * w - 0.08, i / 4) + 0.07, -0.22, -0.02, -vo - 0.2, 0.06, tc);
      if (mat === 'stein') P.mauer(g, m, 2 * w, 0, hz, [], sc, R(47, 3), { t: hd * 0.6, st, bc });
      else if (mat === 'holz') (P.boards(g, m, 2 * w, 0, hz, [], wc, R(47, 3)), P.plaster(g, m, 2 * w, 0, hz - 0.12, [], wc.map((c) => c * 0.8), R(1), 9, hd * 0.6));
      else if (mat === 'fach' && inf) P.plaster(g, m, 2 * w, 0, hz, [], inf > 5 ? sc : bc, R(1), 9, hd * 0.6, sc, 0, inf > 5 ? M.bruch : M.verband);
      else P.plaster(g, m, 2 * w, 0, hz, [], pc, R(1), 9, hd * 0.6);
      if (mat === 'fach') P.timber(g, m, 2 * w, hz, [{ w: 2 * w, blank: false, sill: 0.45 }], tc, R(47, 4), bs, null, X);
      for (const e of w > 1.1 ? [-0.42, 0.42] : [0]) P.win(g, m, w + e, hz - 1.0, 0.62, 0.85, R(47, 5), { frame: mat === 'stein' ? mixc(sc, PAL.plaster[3], 0.35) : tc, kind: mat === 'stein' ? 'arch' : 'rect' });
      P.gableRoof(g, ff.sub(x, 0, hd * 0.5 + vo / 2, Math.PI / 2), { ...dkind, L: hd + vo, D: w, y: y + hh, p: 1.15, ov: 0.25, ox: 0.28, mat, pc: matC(mat), winr: 0, ends: [0, 1], style: bs, X: { ...X, clad: 0 }, gable: gab === 1 || gab === 6 ? 0 : gab });
      g.hx(m, -0.06, 2 * w + 0.06, hz - 0.1, hz + 0.1, -0.12, 0.13, tc); // Balken unter dem Giebel
    }
  } else if (dk && !barn)
    for (const sg of [1, -1])
      for (let i = 0; i < nd; i++) {
        const t = R(41, i, sg + 1);
        if (!t.is(dk === 1 ? 0.8 : 0.4)) continue;
        const v = R(41, i, sg + 1, 2),
          gr = v.p([0.86, 1, 1, 1.18]), // jede Gaube etwas anders groß, hoch und versetzt
          x = ((i + 0.5) / nd - 0.5) * (2 * hw - 1.6) + v.r(-1, 1) * (dt === 2 ? 0.1 : 0.42) * Math.min(1, (hw - 1) / 2),
          ff = f.sub(0, 0, 0, sg > 0 ? 0 : Math.PI);
        const z = hd * v.r(0.6, 0.78),
          yb = RF.at(x * sg, z) - 0.05,
          shed = dt === 1 || dt === 2 || (rk === 'stroh' && dt !== 0),
          hh = (shed ? 0.86 : 1.0) * (gr > 1 ? 1.08 : 1),
          w = (dt === 2 ? 0.95 : 0.62) * gr;
        if ((mot.art === 'turm' || mot.hoch) && mot.s === (sg > 0 ? 0 : 2) && Math.abs(x + hw - (hw - L / 2) - mot.u) < 1.3 + w) continue;
        if (zumTurm(x * sg, z * sg) < w + 0.4) continue;
        if (ctx.hit(...ff.p(x, yb + 1, z + 0.4)) || [-1, 0, 1].some((a) => [z - 0.6, z + 0.5].some((b) => !roofFree((x + a * 0.85) * sg, b * sg, yb - 0.1)))) continue;
        const m = wallMap(ff, x - w, z, x + w, z, yb);
        P.plaster(g, m, 2 * w, -0.3, hh, [], dm, t, 9, 0.9);
        for (const e of dt === 2 ? [-0.42, 0.42] : [0]) P.win(g, m, w + e, 0.16, 0.7, 0.54, t, { frame: tc, lead: LD });
        g.hx(m, -0.05, 0.09, -0.2, hh, -0.4, 0.06, tc);
        g.hx(m, 2 * w - 0.09, 2 * w + 0.05, -0.2, hh, -0.4, 0.06, tc);
        if (shed) {
          // Schleppgaube
          const sl = 0.3,
            len = (hh + 0.1) / Math.max(0.45, PL.p - sl) + 0.3,
            S1 = len + 0.35,
            c = hyp(1, sl);
          P.tiles(
            g,
            { at: (u, v, o) => ff.p(x - w - 0.16 + u, yb + hh - 0.07 + v * sl + o / c, z + 0.32 - v + (o * sl) / c) },
            Math.min(S1, z + 0.32),
            () => [0, 2 * w + 0.32],
            rk,
            rc,
            t,
          );
          g.hx(m, -0.1, 2 * w + 0.1, hh - 0.12, hh - 0.02, -0.05, 0.12, tc);
        } else
          P.gableRoof(g, ff.sub(x, 0, z - 0.62, Math.PI / 2), {
            ...dkind,
            L: 1.3,
            D: w,
            y: yb + hh,
            p: 0.95,
            ov: 0.2,
            ox: 0.22,
            hip: dt === 3 ? [0.5, 0] : 0,
            seed: S + i,
            wob: 0.12,
            winr: 0,
            ends: [0, 1],
          });
      }
  // Wetterfahne oder Fahne auf dem First
  const rt = R(46);
  if (!barn && n > 1 && rt.is(0.22) && !gs[1] && !PL.ext[0] && !PL.hips[0] && gab !== 1 && gab !== 6 && gab !== 5) P.vane(g, f, hw * 0.92, RF.top(hw * 0.92) + 0.1, RF.F.dz, rt);
  else if (!barn && n > 2 && rt.is(0.3) && !gs[3] && !PL.ext[1]) P.banner(g, f, -hw * (PL.hips[1] ? 0.3 : 0.85), RF.top(-hw * (PL.hips[1] ? 0.3 : 0.85)) - 0.1, RF.F.dz, pt, 1.9, 1.1);
  // Ecktürmchen an reichen Häusern. Die des Umbaus baut umbau-art-wand.js an die Stellen aus g.out.eck
  for (const t of ecken.slice(0, eigen)) ET.eckturm(g, t, X, R(138), { rk, rc, lead: LD, flag: R(139).is(0.5) ? pt : null });
  // Anbau
  let anbau = null;
  if (!barn && R(44).is(n === 1 ? 0.55 : 0.38) && L > 4) {
    const t = R(45),
      s = [2, 0, 1, 3].find((s) => s !== door?.s && !(reihe && s === fs) && s !== wheel && !(n < 3 && ecken.some((t) => ET.anSeite(t, s, 1) !== null)) && [0.15, 0.5, 0.85].every((t) => frei(s, S0[s].L * t, 1, 0, 2)) && [0.15, 0.85].every((t) => {
        const p = S0[s].at(S0[s].L * t, 0, 1.5);
        return Math.abs(ctx.y0 - ctx.h(p[0], p[2])) < 1.05;
      }) && !acc.pass.some((a) => a.s === s) && !ctx.near(S0[s].at(S0[s].L / 2, 0, 1.4)));
    if (s !== undefined) {
      const m = S0[s],
        // niedrige Häuser: das Hauptdach läuft über dem Anbau einfach weiter hinab
        lang = n === 1 && s % 2 === 0,
        w = Math.min(m.L - 0.6, t.r(2.2, 3.6) * (lang ? 1.35 : 1)),
        dp = 1.5,
        u0 = t.r(0.3, m.L - w - 0.3),
        a = u0,
        b = u0 + w,
        h = lang ? 1.5 : 1.75;
      const c = m.at(a, 0, dp),
        d0 = m.at(b, 0, dp),
        ff = new Frame();
      const mk = (p, q) => {
        const l = hyp(q[0] - p[0], q[2] - p[2]);
        return wallMap(ff, p[0], p[2], q[0], q[2], ctx.y0);
      };
      const am = t.p(['stein', 'holz']),
        W = [mk(c, d0), mk(d0, m.at(b, 0, 0)), mk(m.at(a, 0, 0), c)];
      W.forEach((x, i) =>
        am === 'stein'
          ? P.stone(g, x, x.L, -1.2, h, [], sc, R(46, i))
          : (P.stone(g, x, x.L, -1.2, 0.2, [], sc, R(46, i)), P.boards(g, x, x.L, 0.2, h, [], wc, R(46, i))),
      );
      P.win(g, W[0], W[0].L * 0.5, 0.75, 0.6, 0.6, t, { frame: tc });
      const run = dp + 0.45,
        rise = lang ? (RF.at(0, (s ? -1 : 1) * (hd + 0.12)) - h + 0.2 + 0.05) / 1.1 : 1.05,
        in0 = lang ? 0.12 : 0,
        sl = hyp(run - in0, rise),
        M = {
          at: (u, v, o) =>
            m.at(a - 0.25 + u, h - 0.2 + ((rise * v) / sl) * 1.1 + (o * run) / sl + (lang ? RF.F.dy((s ? -1 : 1) * (a - 0.25 + u - m.L / 2), 0.1, s ? -1 : 1) * (v / sl) : 0), run - ((run - in0) * v) / sl + (o * rise) / sl),
        };
      P.tiles(g, M, sl, () => [0, w + 0.5], rk, rc, t);
      for (const x of W.slice(1))
        for (let i = 0; i < 4; i++) {
          const u = ((i + 0.5) * x.L) / 4,
            q = x === W[1] ? 1 - (i + 0.5) / 4 : (i + 0.5) / 4;
          g.hx(x, u - x.L / 8, u + x.L / 8, h, h + (x === W[1] ? (i + 0.4) / 4 : 1 - (i + 0.6) / 4) * rise * 0.8, -0.18, 0, am === 'stein' ? sc : wc);
        }
      avoid.push({ s, u: (a + b) / 2, w: w + 0.5 });
      if (lang) anbau = avoid.at(-1);
    }
  }
  // Traufen: Rinne, Nester, Eiszapfen
  for (const s of [0, 2]) {
    if (gs[s]) continue;
    const m = rectSides(f, hw, hd, 0)[s],
      um = umfeld(m, s),
      e = s ? -1 : 1;
    FA.traufe(g, F, { ...um, m, s, L: 2 * hw, ov: PL.ov, H: y, R, rk, lv: PL.lv, rand: [0, 1].map((e) => FA.nachbar(PL, s, e)), tief: (k) => PL.lv[k].hd, at: (u) => RF.at(e * (u - hw), e * (hd + PL.ov)), frei: (u, ...a) => !((mot.art === 'turm' || mot.art === 'erker') && mot.s === s && Math.abs(u - (hw - L / 2) - mot.u) < 1.35) && !(mot.art === 'laube' && n === 2 && mot.s === s) && !(mot.art === 'zwerch' && mot.s === s && Math.abs(u - hw) < hw * 0.9) && !(anbau && anbau.s === s && Math.abs(anbau.u - u) < anbau.w / 2 + 0.3) && !ecken.some((t) => t.cz === e && Math.abs(e * (u - hw) - t.x) < t.R + 0.2) && um.frei(u, ...a) });
  }
  if (wheel >= 0) {
    const m = S0[wheel],
      c = m.at(m.L / 2, 0, 0.75),
      o = m.at(m.L / 2, 0, 0);
    g.out.anim.push({ k: 'wheel', p: [c[0], -0.5 + 1.25, c[2]], r: Math.atan2(c[0] - o[0], c[2] - o[2]), R: 1.75 });
    g.tube([o[0], 0.75, o[2]], m.at(m.L / 2, 0.75 - ctx.y0, 1.3), 0.13, tc, 7);
  }
  for (let s = 0; s < 4; s++) {
    const q = R(50, s);
    if (!q.is(gm === 'stein' ? 0.34 : 0.2) || (barn && q.is(0.6)) || gs[s]) continue;
    const p = S0[s].at(S0[s].L / 2, 1, 0.6);
    if (ctx.hit(...p) || !frei(s, S0[s].L * 0.15) || !frei(s, S0[s].L * 0.85)) continue;
    P.ivy(
      g,
      { ...S0[s], at: (u, v, o) => S0[s].at(u, v, o + (v > fh + 0.1 ? hw - L / 2 : 0)) },
      S0[s].L,
      Math.min(y, fh * 2) * 0.95,
      q,
      q.is(0.35),
      occ[s],
    );
  }
  around(g, it, ctx, S0, r, avoid, ctx.y0);
  g.out.door = door && S0[door.s].at(door.u, 0, 1);
  g.out.top = ctx.y0 + RF.ridge;
  return g;
}
// Am Hang: Kellertür oder Kellerfenster im hohen Sockel, Stufen zur Haustür
function hillside(g, PL, S0, ctx, door, gs, frei, avoid, { sc, tc, wc, pt }, R) {
  const lt = mixc(sc, PAL.plaster[3], 0.25),
    fall = (m, u, o = 0.45) => {
      const p = m.at(u, 0, o);
      return ctx.y0 - Math.max(ctx.h(p[0], p[2]), -0.45);
    };
  if (door) {
    const m = S0[door.s],
      d = fall(m, door.u, 0.9),
      q = R(66);
    if (d > 0.42) {
      const w = PL.barn ? 2.8 : 1.5,
        n = Math.ceil(d / 0.2),
        far = 0.75 + n * 0.29,
        ok = (u, o) => {
          const p = m.at(u, 0.2, o);
          return !ctx.hit(...p) && ctx.h(p[0], p[2]) > -0.4;
        },
        out = ok(door.u, far) && ok(door.u, far * 0.6) && (n < 9 || PL.barn),
        sd = door.u > m.L / 2 ? -1 : 1,
        M = out ? { at: (a, v, o) => m.at(door.u + o, v, 0.72 + a) } : { at: (a, v, o) => m.at(door.u + sd * (w / 2 + a), v, 0.52 + o) },
        hw = out ? w / 2 : 0.45;
      const q0 = g.n;
      // Podest, dann Stufen nach vorn oder an der Wand entlang
      for (let v = -d - 0.7; v < -0.16; v += 0.32)
        for (let u = -w / 2; u < w / 2 - 0.01; u += w / 3) g.brick({ at: (a, b, o) => m.at(door.u + a, b, o) }, u + 0.006, u + w / 3 - 0.006, v, Math.min(-0.14, v + 0.31), 0, out ? 0.74 : 0.97, vary(q, sc, 0.16));
      g.hx(m, door.u - w / 2 - 0.05, door.u + w / 2 + 0.05, -0.15, -0.03, 0, out ? 0.79 : 1.02, vary(q, lt, 0.1));
      for (let i = 0; i < n; i++) {
        const v = -0.03 - (i + 1) * (d / n);
        g.brick(M, i * 0.29, (i + 1) * 0.29 + 0.02, v - 0.17, v, -hw, hw, vary(q, lt, 0.13));
        g.hx(M, i * 0.29, (i + 1) * 0.29, -d - 0.9, v - 0.16, -hw + 0.05, hw - 0.05, vary(q, sc, 0.14));
      }
      if (d > 0.9) {
        // Geländer
        const e0 = out ? [-1, 1] : [1];
        for (const e of e0) {
          for (const i of [0, n * 0.5, n - 0.5]) {
            const v = -0.03 - (i + 0.5) * (d / n);
            g.hx(M, i * 0.29 + 0.05, i * 0.29 + 0.13, v - 0.1, v + 0.85, e * hw - 0.09, e * hw - 0.01, tc);
          }
          g.beam(M, 0.02, 0.78, n * 0.29, -d + 0.78, 0.08, e * hw - 0.09, e * hw - 0.01, tc);
        }
      }
      g.out.treppe = [q0, g.n, ...m.at(door.u, 1, 0)]; // umbau-loch.js nimmt sie mit der Tür weg
      avoid.push({ s: door.s, u: door.u + (out ? 0 : (sd * far) / 2), w: out ? w : far + w });
    }
  }
  for (let s = 0; s < 4; s++) {
    if (gs[s]) continue;
    const m = S0[s],
      q = R(67, s);
    let b = null;
    for (const t of [0.25, 0.5, 0.75, 0.38, 0.62]) {
      const u = m.L * t,
        d = fall(m, u);
      if (avoid.some((a) => a.s === s && Math.abs(a.u - u) < a.w / 2 + 0.75) || !frei(s, u, 1.2, -d, 1)) continue;
      if (!b || d > b.d + 0.12) b = { u, d };
    }
    if (!b || b.d < 0.72) continue;
    const F = { ...m, at: (u, v, o) => m.at(u, v, o + 0.12) };
    if (b.d > 1.35 && b.u > 0.9 && b.u < m.L - 0.9) {
      const h = Math.min(1.75, b.d - 0.1);
      P.door(g, F, b.u, q, { w: 0.9, h, paint: q.is(0.5) ? wc : pt, frame: tc, stoneC: lt, arch: true, v: -b.d + 0.04, step: false });
      const p = m.at(b.u + 0.95, 0, 0.6);
      if (ctx.free(p[0], p[2])) mini.barrel(g, new Frame(p[0], ctx.h(p[0], p[2]), p[2]), q);
      avoid.push({ s, u: b.u, w: 1.6 });
    } else P.win(g, F, b.u, -b.d * 0.5 - 0.12, 0.5, 0.42, q, { kind: 'arch', frame: lt });
  }
}
// Wände des Zwischenstücks zum Nachbarn: Durchgang, Pforte oder schmale Front, oben Fachwerk oder Stein wie das Haus
function joinWalls(g, PL, ctx, S0, c, R) {
  const f = PL.f,
    { gx, gz, lv } = PL,
    low = ctx.y0 - ctx.ymin + 0.5;
  const face = (m, l, k, i, front, top, hi = -1) => {
    if (m.L < 0.03) return;
    const a = m.at(0, 0, 0),
      b = m.at(0, 0, 1),
      q = R(61, k, i, front),
      t = R(63, i),
      mt = k ? c.mat : c.gm,
      w = m.L - 0.12,
      h = Math.min(l.h, top - l.y),
      hs = Math.min(l.h, top + m.L * J.APR - l.y);
    g.nrm = [b[0] - a[0], b[2] - a[2]];
    const kind = front < 2 && !k && m.L > 0.82 ? t.p(['bogen', 'bogen', 'pforte', '']) : '',
      op = kind === 'bogen' ? [{ u: m.L / 2, v: -3, w: w - 0.16, h: Math.min(2.25, h - 0.3) + 3, arch: true }] : [];
    if (!k) {
      const F = { ...m, at: (u, v, o) => m.at(u, v, o + 0.1) };
      P.stone(g, F, m.L, -low, 0.22, op, c.sc, q, { t: 0.4, row: 0.34, len: 0.62, seg: 0.9 });
    }
    if (h > 0.1) {
      if (mt === 'stein' || kind === 'bogen') P.mauer(g, m, m.L, 0, h, op, c.sc, q, { seg: 0.9, st: op.length ? 0 : c.X.st, bc: c.X.bc });
      else if (mt === 'holz') P.boards(g, m, m.L, 0, h, [], c.wc, q);
      else if (mt === 'fach' && c.X.inf) P.plaster(g, m, m.L, 0, h, [], c.X.inf > 5 ? c.sc : c.X.bc, R(64), 0.9, 0.25, c.sc, 0, c.X.inf > 5 ? M.bruch : M.verband);
      else P.plaster(g, m, m.L, 0, h, [], k ? c.pc : c.gc, R(64), 0.9);
      if (mt === 'fach' && kind !== 'bogen') {
        const n = Math.max(1, Math.round(m.L / 1.5));
        P.timber(g, m, m.L, h, [...Array(n)].map(() => ({ w: m.L / n, blank: true })), c.tc, q, m.L < 0.7 ? 2 : k ? c.X.bu : c.X.bs, null, c.X);
      }
    }
    if (front < 2 && !op.length) nahte(g, PL, m, { k, s: 10 + i * 2 + front, y: l.y, h, m0: mt, ops: [], tc: c.tc, X: c.X });
    // schräger Abschluss unter dem Schleppdach
    if (hi >= 0 && hs > h + 0.02) g.hq(m, 0, m.L, hi ? m.L - 0.02 : 0, hi ? m.L : 0.02, h, hs, -0.2, 0, mt === 'stein' ? c.sc : mt === 'holz' ? c.wc : c.pc);
    if (kind === 'bogen') {
      const r0 = (w - 0.16) / 2,
        sp = Math.min(2.25, h - 0.3) - r0;
      g.arc(m, m.L / 2, sp, r0, r0 + 0.2, 0, Math.PI, 7, -0.3, 0.12, () => vary(q, mixc(c.sc, PAL.plaster[3], 0.3), 0.15));
    } else if (kind === 'pforte')
      P.door(g, m, m.L / 2, q, { w: 0.66, h: Math.min(1.85, h - 0.25), paint: c.pt, frame: c.tc, stoneC: mixc(c.sc, PAL.plaster[3], 0.25), arch: true });
    else if (m.L > 0.75 && front < 2 && h > 1.9 && q.is(0.7)) P.win(g, m, m.L / 2, 1.05, 0.36, 0.7, q, { kind: mt === 'stein' ? 'slit' : 'rect', frame: c.tc });
    g.nrm = null;
  };
  lv.forEach((l, k) => {
    for (const i of [0, 1]) {
      const X = PL.L / 2 + gx[i];
      if (gx[i] && X > l.hw + 0.02) {
        face(i ? wallMap(f, -X, l.hd, -l.hw, l.hd, l.y) : wallMap(f, l.hw, l.hd, X, l.hd, l.y), l, k, i, 0, 99);
        face(i ? wallMap(f, -l.hw, -l.hd, -X, -l.hd, l.y) : wallMap(f, X, -l.hd, l.hw, -l.hd, l.y), l, k, i, 1, 99);
        face(i ? wallMap(f, -X, -l.hd, -X, l.hd, l.y) : wallMap(f, X, l.hd, X, -l.hd, l.y), l, k, i, 2, 99);
      }
      const Z = PL.D / 2 + gz[i];
      if (gz[i] && Z > l.hd + 0.02) {
        const x0 = -Math.max(l.hw, gx[1] && PL.L / 2 + gx[1]),
          x1 = Math.max(l.hw, gx[0] && PL.L / 2 + gx[0]),
          top = PL.eave - Math.max(0, Z - PL.hd) * J.APR;
        face(i ? wallMap(f, x1, -l.hd, x1, -Z, l.y) : wallMap(f, x1, Z, x1, l.hd, l.y), l, k, i + 2, i ? 0 : 1, top, i ? 0 : 1);
        face(i ? wallMap(f, x0, -Z, x0, -l.hd, l.y) : wallMap(f, x0, l.hd, x0, Z, l.y), l, k, i + 2, i ? 1 : 0, top, i ? 1 : 0);
        face(i ? wallMap(f, x1, -Z, x0, -Z, l.y) : wallMap(f, x0, Z, x1, Z, l.y), l, k, i + 2, 2, top + 0.02);
      }
    }
  });
}
// Schleppdächer über den zugewachsenen Traufseiten
function aprons(g, PL, R) {
  const F = PL.form();
  for (const i of [0, 1]) {
    const Z = J.endZ(PL, i),
      q0 = -0.2,
      q1 = Z - PL.hd + 0.32;
    if (!PL.gz[i] || Z < PL.hd + 0.05) continue;
    const s = i ? -1 : 1,
      x0 = -J.endX(PL, 1) - PL.ox,
      x1 = J.endX(PL, 0) + PL.ox,
      sl = hyp(1, J.APR),
      S = (q1 - q0) * sl;
    g.part = 'apr';
    P.tiles(
      g,
      {
        at: (u, v, o) => {
          const d = q1 - v / sl;
          const x = s > 0 ? x0 + u : x1 - u;
          return PL.f.p(x, PL.eave + 0.05 - d * J.APR + o / sl + F.dy(x, PL.ov / PL.W, s), s * (PL.hd + d + (o * J.APR) / sl));
        },
      },
      S,
      () => [0, x1 - x0],
      PL.s.rk,
      PL.s.rc,
      R(65, i),
    );
    g.part = 'roof';
  }
}
function oriel(g, m, u, w, h, sl, r, { pc, tc, rk, rc, sc, lead }) {
  const d = 0.55,
    M = (a, b) => ({ L: 1, at: (x, v, o) => m.at(a + x, v, b + o) });
  g.hx(m, u - w / 2, u + w / 2, sl - 0.45, h - 0.1, 0, d, pc);
  for (let i = 0; i < 3; i++)
    g.hx(
      m,
      u - w / 2 + i * 0.12 + 0.02,
      u + w / 2 - i * 0.12 - 0.02,
      sl - 0.45 - (i + 1) * 0.16,
      sl - 0.45 - i * 0.16,
      0,
      d - 0.02 - i * 0.16,
      vary(r, tc, 0.1),
    );
  const q = M(u - w / 2, d);
  for (const x of [0, w - 0.12]) g.hx(q, x - 0.02, x + 0.14, sl - 0.47, h - 0.1, -0.05, 0.05, tc);
  g.hx(q, -0.02, w + 0.02, sl - 0.2, sl - 0.06, -0.05, 0.06, tc);
  g.hx(q, -0.02, w + 0.02, h - 0.24, h - 0.1, -0.05, 0.06, tc);
  P.win(g, q, w / 2, sl, 0.85, 1.0, r, { frame: tc, lead });
  const S = 0.8;
  P.tiles(
    g,
    { at: (x, v, o) => m.at(u - w / 2 - 0.15 + x, h - 0.15 + v * 0.6 + o * 0.8, (d + 0.25) * (1 - v / S) + o * 0.6) },
    S,
    () => [0, w + 0.3],
    rk === 'stroh' ? 'schindel' : rk,
    rk === 'stroh' ? PAL.schindel[0] : rc,
    r,
  );
}
function balcony(g, m, u, r, tc, pt) {
  const w = 1.8,
    d = 0.75;
  g.hx(m, u - w / 2, u + w / 2, 0.02, 0.14, 0, d, vary(r, PAL.wood[0], 0.1));
  for (const e of [-0.75, 0.75]) g.tube(m.at(u + e, -0.6, 0.02), m.at(u + e, 0.05, d - 0.1), 0.055, tc, 4);
  for (const y of [0.55, 0.98]) g.hx(m, u - w / 2, u + w / 2, y, y + 0.07, d - 0.08, d, tc);
  for (let i = 0; i <= 8; i++) g.hx(m, u - w / 2 + (i * w) / 8 - 0.03, u - w / 2 + (i * w) / 8 + 0.03, 0.14, 1, d - 0.07, d - 0.02, tc);
  for (const e of [-1, 1]) g.hx(m, u + (e * w) / 2 - 0.04, u + (e * w) / 2 + 0.04, 0.98, 1.05, 0, d, tc);
  P.door(g, { at: (a, v, o) => m.at(a, v + 0.14, Math.min(o, 0.12)) }, u, r, { w: 0.85, h: 1.9, paint: pt, frame: tc, arch: false });
  for (const e of [-0.65, 0.65]) {
    const p = m.at(u + e, 0.14, d - 0.25);
    mini.pot(g, new Frame(p[0], p[1], p[2]), r);
  }
}
const TUCH = [hex(0x9a4a3a), hex(0xb98a3e), hex(0x5c7a56), hex(0x4f6f86), hex(0x8a7a64), hex(0x7a4a5a)],
  HELL = hex(0xe8dfc8);
// Gewerbe: Schild und Auslage
function trade(g, m, u, sd, r, { tc, wc, pt, lb, voll }, ctx) {
  const k = r.i(7),
    a0 = rng(r.i(1e6), 3);
  if (k === 0) return;
  const x = u - sd * 1.15,
    v = lb ? 2.3 : 2.62; // unter Laube und Klebdach hängt das Schild tiefer
  g.tube(m.at(x, v, 0), m.at(x, v, 0.95), 0.028, IRON, 4);
  g.tube(m.at(x, v - 0.35, 0), m.at(x, v, 0.55), 0.02, IRON, 4);
  const n0 = g.n,
    c = m.at(x, v - 0.62, 0.55),
    c1 = m.at(x, v - 0.62, 1.55),
    f = new Frame(c[0], c[1], c[2], Math.atan2(c1[0] - c[0], c1[2] - c[2]) + Math.PI / 2),
    bm = boxMap(f);
  for (const e of [-0.2, 0.2]) g.tube(f.p(e, 0.25, 0), f.p(e, 0.62, 0), 0.012, IRON, 3);
  g.hx(bm, -0.34, 0.34, -0.26, 0.28, -0.035, 0.035, vary(r, wc, 0.1));
  g.hx(bm, -0.38, 0.38, 0.26, 0.33, -0.05, 0.05, tc);
  for (const z of [-0.045, 0.045]) {
    const F = f.sub(0, 0, z),
      b = boxMap(F);
    if (k === 1) {
      g.sphere(F.p(0, 0, 0), 0.2, 0.1, 0.03, hex(0xd99a4a));
    } else if (k === 2) {
      g.hx(b, -0.2, 0.2, 0, 0.12, -0.02, 0.02, GOLD);
      g.hx(b, -0.05, 0.05, -0.16, 0, -0.02, 0.02, GOLD);
    } else if (k === 3) {
      g.hx(b, -0.12, 0.1, -0.16, 0.12, -0.02, 0.02, GOLD);
      g.hx(b, -0.12, 0.1, 0.1, 0.16, -0.025, 0.025, hex(0xf5f0e0));
      g.arc(b, 0.12, -0.02, 0.06, 0.1, -1.5, 1.5, 4, -0.015, 0.015, GOLD);
    } else if (k === 4) {
      g.arc(b, 0, 0, 0.06, 0.17, 0, TAU, 8, -0.02, 0.02, hex(0xc04a3a));
    } else if (k === 5) {
      g.cyl(F, 0, -0.16, 0, 0.06, 0.13, 0.14, 7, PAL.ziegel[2]);
      g.cyl(F, 0, -0.02, 0, 0.13, 0.05, 0.14, 7, PAL.ziegel[2]);
    } else {
      g.hx(b, -0.03, 0.03, -0.18, 0.18, -0.02, 0.02, hex(0x7fae4a));
      g.sphere(F.p(-0.09, 0.05, 0), 0.09, 0.05, 0.02, hex(0x7fae4a), 0, 6, 4);
      g.sphere(F.p(0.09, -0.03, 0), 0.09, 0.05, 0.02, hex(0x7fae4a), 0, 6, 4);
    }
  }
  FA.schwing(g, n0, m.at(x, v, 0.55), 1.1); // das Schild schaukelt im Wind
  if (a0.is(0.4)) return;
  const e = clamp(u + sd * 2.1, 0.9, m.L - 0.9);
  if (Math.abs(e - u) < 1.6) return;
  const p = m.at(e, 0, 0.85);
  if (!ctx.free(p[0], p[2])) return;
  const o = m.at(e, 0, 0),
    F = new Frame(p[0], ctx.h(p[0], p[2]), p[2], Math.atan2(p[0] - o[0], p[2] - o[2]));
  if (k === 3) {
    mini.table(g, F.sub(0, 0, 0.35), r);
    mini.barrel(g, F.sub(1.15, 0, -0.35), r);
  } else if (k === 2) {
    g.box(F, 0, 0, 0, 0.35, 0.5, 0.35, PAL.wood[1]);
    g.box(F, 0, 0.5, 0, 0.62, 0.17, 0.24, IRON);
    mini.wheel(g, F.sub(0.8, 0, -0.4, 0.2), r);
    g.box(F, -0.9, 0, -0.3, 0.7, 0.6, 0.6, PAL.stone[1]);
    g.box(F, -0.9, 0.6, -0.3, 0.45, 0.06, 0.4, hex(0xff7a1e), K.glow);
    g.out.lamps.push([F.x, F.z, 3]);
  } else {
    g.box(F, 0, 0.6, -0.2, 1.5, 0.07, 0.65, vary(r, wc, 0.1));
    for (const x of [-0.65, 0.65]) g.box(F, x, 0, -0.2, 0.08, 0.6, 0.5, tc);
    const col = [0, hex(0xcf9148), 0, 0, hex(0xb8483a), PAL.ziegel[2], hex(0x8bb356)][k];
    for (let i = 0; i < 9; i++) {
      const X = -0.6 + i * 0.15,
        Z = -0.2 + (i % 2 ? 0.14 : -0.14);
      k === 5
        ? g.cyl(F, X, 0.67, Z, 0.06, 0.09, 0.18, 7, vary(r, col, 0.15))
        : g.sphere(F.p(X, 0.73, Z), 0.09, 0.07, k === 1 ? 0.14 : 0.08, vary(r, k === 4 ? r.p(PAL.paint) : col, 0.15), 0, 6, 4);
    }
    if (lb || voll(e)) return; // unter Erker und Laube bleibt Luft
    // Markise: Tuch gestreift, einfarbig mit Saum oder mit breiten Bahnen, eigene Farbe
    const c1 = a0.is(0.35) ? pt : a0.p(TUCH),
      art = a0.i(4),
      wd = a0.r(0.8, 1.05),
      dp = a0.r(0.46, 0.62);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 2; j++) {
        const q = (a, b) => m.at(e - wd + (a * wd) / 4, 2.35 - b * 0.28 - (b > 1.5 && art === 2 ? 0.06 * (a % 2) : 0), 0.02 + b * dp);
        g.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), vary(a0, art === 0 ? (i % 2 ? c1 : HELL) : art === 1 ? (j ? HELL : c1) : art === 2 ? c1 : i % 4 < 2 ? c1 : HELL, 0.06), K.cloth);
      }
  }
}
// Zwiebelhaube: Radius und Höhe je Einheit
const ZWIEBEL = [
  [1.12, 0],
  [0.86, 0.14],
  [0.74, 0.34],
  [0.86, 0.55],
  [0.95, 0.78],
  [0.92, 1.0],
  [0.76, 1.22],
  [0.5, 1.44],
  [0.27, 1.68],
  [0.13, 1.98],
  [0.04, 2.3],
];
export function tower(it, ctx) {
  const g = new (ctx.G || G)(it.seed),
    R = (...a) => rng(it.seed, ...a),
    q = R(1),
    f = new Frame(it.x, ctx.y0, it.z, it.rot || 0),
    r0 = it.r,
    H = it.h * 2.6,
    bat = r0 * q.r(0.03, 0.12),
    sc = PAL.stone[q.i(5)],
    poly = [0, 0, 0, 8, 6][R(20).i(5)],
    form = R(21).i(4),
    m = P.polyMap(f, r0, r0 - bat, H, 0, poly),
    pt = PAL.paint[q.i(7)],
    tc = PAL.timber[q.i(5)],
    pc = pick(it, 'wc', PAL.plaster, R(2));
  const mat = it.mat || q.p(['stein', 'stein', 'stein', 'putz']);
  const top = it.top || q.p(['zinnen', 'kegel', 'kegel', 'stube', 'stube']);
  const rk = it.roof || q.p(['ziegel', 'schiefer', 'schindel', 'ziegel']),
    rc = pick(it, 'rc', PAL[rk], R(3));
  let du = 0;
  const near = ctx.nearPath(it.x, it.z);
  if (near && near.d < r0 + 8) {
    const [x, z] = local({ ...it }, near.x, near.z);
    du = ((Math.atan2(x, z) + TAU) % TAU) * r0;
  }
  foundation(g, [m], ctx.ymin, ctx.y0, sc, R(4));
  P.stone(g, m, m.L, 0, mat === 'putz' ? 1.1 : H, [], sc, R(5), { seg: 0.9, len: 0.52, t: 0.3 });
  if (mat === 'putz') P.plaster(g, { ...m, at: (u, v, o) => m.at(u, v, o - 0.02) }, m.L, 1.1, H, [], pc, R(5), 0.7);
  if (q.is(0.5))
    for (let k = 1; k < it.h; k += 2)
      for (let i = 0; i < Math.ceil(m.L / 0.6); i++) {
        const n = Math.ceil(m.L / 0.6);
        g.brick(m, (m.L * i) / n, (m.L * (i + 1)) / n, k * 2.6 - 0.1, k * 2.6 + 0.1, -0.1, 0.16, vary(q, mixc(sc, PAL.plaster[3], 0.2), 0.1));
      }
  P.door(g, m, du, R(6), { paint: pt, stoneC: mixc(sc, PAL.plaster[3], 0.2), h: 2, w: Math.min(1.1, r0 * 0.7) });
  P.lantern(g, m, du + 0.95, 1.7, q);
  const nw = Math.max(3, Math.round(m.L / 2.6));
  for (let k = 0; k < it.h; k++)
    for (let i = 0; i < nw; i++) {
      const t = R(7, k, i),
        u = ((i + (k % 2) * 0.5 + 0.5) / nw) * m.L,
        a = Math.abs(((u - du + m.L * 1.5) % m.L) - m.L / 2);
      if ((k === 0 && a < 1.7) || !t.is(0.6)) continue;
      const c = m.at(u, k * 2.6 + 1.3, 0.7);
      if (ctx.hit(...c)) continue;
      P.win(g, m, u, k * 2.6 + 0.95, 0.6, k < 1 ? 0.75 : 1.15, t, {
        kind: k < 1 || t.is(0.35) ? 'slit' : 'arch',
        frame: mixc(sc, PAL.plaster[3], 0.35),
        box: k > 0 && t.is(0.15),
      });
    }
  let y = H,
    rr = r0 - bat;
  // Strebepfeiler, Treppentürmchen
  const xt = R(22);
  if (xt.is(0.3) && it.h > 1)
    for (let i = 0; i < 4; i++) {
      const u = du + ((i + 0.5) / 4) * m.L;
      if (ctx.hit(...m.at(u, 1, 0.8))) continue;
      P.pier(g, m, u, 0.6, H * 0.45, mixc(sc, PAL.plaster[3], 0.12), xt, 0.85, -0.8);
    }
  else if (xt.is(0.4) && it.h > 2) {
    const a = du / r0 + (xt.is(0.5) ? 1.75 : -1.75),
      sf = f.sub(Math.sin(a) * (r0 + 0.1), 0, Math.cos(a) * (r0 + 0.1), a),
      sr = 0.62,
      sh = H - xt.r(0.4, 2.2),
      sm = roundMap(sf, sr, sr, sh);
    if (!ctx.hit(...sf.p(0, 1, sr + 0.3))) {
      P.stone(g, sm, sm.L, ctx.ymin - ctx.y0 - 0.4, sh, [], sc, xt, { seg: 0.7, len: 0.4, t: 0.2 });
      for (let v = 1.4; v < sh - 0.8; v += 1.5) P.win(g, sm, ((v * 7) % 3) * 0.3 - 0.3, v, 0.36, 0.7, xt, { kind: 'slit', frame: mixc(sc, PAL.plaster[3], 0.35) });
      P.coneRoof(g, sf, sh - 0.05, sr + 0.28, 1.7, rk, rc, xt);
    }
  }
  if (top === 'zinnen') {
    const t = P.polyMap(f, rr + 0.12, rr + 0.12, 1, H, poly);
    P.battle(g, t, t.L, 0.35, R(8), sc, { form });
    g.cyl(f, 0, H - 0.1, 0, rr, rr, 0.12, 16, PAL.wood[1]);
    const z = R(23).i(3);
    if (z === 1) {
      // Haube hinter den Zinnen
      const im = roundMap(f, rr * 0.62, rr * 0.62, 1, H);
      P.plaster(g, im, im.L, 0, 1.7, [], pc, R(24), 0.6);
      for (let i = 0; i < 8; i++) g.hx(im, (i / 8) * im.L - 0.06, (i / 8) * im.L + 0.06, 0, 1.7, -0.02, 0.05, tc);
      P.coneRoof(g, f, H + 1.65, rr * 0.62 + 0.35, rr * 1.5, rk, rc, R(9), { flag: pt });
    } else {
      if (z === 2) for (let i = 0; i < 6; i++) g.tube(f.p(Math.sin(i * 1.05) * rr * 0.75, H, Math.cos(i * 1.05) * rr * 0.75), f.p(0, H + 1.5, 0), 0.05, tc, 4);
      P.banner(g, f, 0, H, 0, pt, 3.4, 1.5);
      g.box(f, rr * 0.35, H, -rr * 0.3, 1, 0.9, 0.8, PAL.wood[0]);
    }
    y = H + 3;
  } else if (top === 'kegel') {
    P.coneRoof(g, f, H - 0.1, rr + 0.55, (rr + 0.5) * q.r(1.5, 2.5), rk, rc, R(9), { flag: q.is(0.6) ? pt : null, poly, fl: [0.12, 0.3, 0.02][R(23).i(3)] });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      g.tube(f.p(Math.sin(a) * rr, H - 0.5, Math.cos(a) * rr), f.p(Math.sin(a) * (rr + 0.42), H - 0.05, Math.cos(a) * (rr + 0.42)), 0.06, tc, 4);
    }
    y = H + (rr + 0.5) * 2;
  } else {
    const R1 = rr + 0.45,
      h = 2.4,
      t = P.polyMap(f, R1, R1, h, H, poly);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      g.tube(f.p(Math.sin(a) * rr, H - 0.8, Math.cos(a) * rr), f.p(Math.sin(a) * (R1 - 0.05), H, Math.cos(a) * (R1 - 0.05)), 0.08, tc, 4);
    }
    g.cyl(f, 0, H - 0.05, 0, R1 * (poly ? 0.93 : 1), R1 * (poly ? 0.93 : 1), 0.1, 18, tc);
    const n = Math.max(6, Math.round(t.L / 1.5));
    P.plaster(g, t, t.L, 0, h, [], pc, R(10), t.L / n / 2);
    const bays = [];
    for (let i = 0; i < n; i++) bays.push({ w: t.L / n, u: ((i + 0.5) * t.L) / n, blank: !R(11, i).is(0.6), sill: 0.85 });
    P.timber(g, t, t.L, h, bays, tc, R(12), q.i(4));
    for (let i = 0; i < n; i++) for (const v of [0, h - 0.16]) g.hx(t, (t.L * i) / n, (t.L * (i + 1)) / n, v, v + 0.16, -0.02, 0.09, tc);
    for (const b of bays) if (!b.blank) P.win(g, t, b.u, 0.9, 0.7, 1, R(13, (b.u * 9) | 0), { frame: tc, box: R(14, (b.u * 9) | 0).is(0.3) });
    const sr = q.r(1.3, 2),
      fg = q.is(0.5) ? pt : null;
    if (R(23).is(0.25) && !it.roof) P.dome(g, f, H + h - 0.05, ZWIEBEL.map(([a, b]) => [a * (R1 + 0.3), b * (R1 + 0.3)]), rc, R(9), poly || 14);
    else P.coneRoof(g, f, H + h - 0.08, R1 + 0.5, (R1 + 0.5) * sr, rk, rc, R(9), { flag: fg, poly, fl: [0.12, 0.28, 0.12][R(24).i(3)] });
    y = H + h + (R1 + 0.5) * 1.7;
  }
  if (R(15).is(0.5)) P.ivy(g, m, m.L, H * 0.7, R(16), false, [{ u: du, v: 0, w: 1.8, h: 2.6 }]);
  g.out.door = m.at(du, 0, 1);
  g.out.top = ctx.y0 + y;
  return g;
}
export function keep(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, ...a),
    q = R(1),
    f = new Frame(it.x, ctx.y0, it.z, it.rot),
    H = Math.max(2, it.h) * 2.7,
    hw = it.w / 2,
    hd = it.d / 2,
    sc = PAL.stone[q.i(5)],
    pt = PAL.paint[q.i(7)],
    S = rectSides(f, hw, hd, 0),
    acc = access(ctx, f, it.w, it.d, it.um?.off),
    rk = it.roof || q.p(['schiefer', 'ziegel']),
    rc = pick(it, 'rc', PAL[rk], R(3)),
    lt = mixc(sc, PAL.plaster[3], 0.3),
    form = R(20).i(4),
    cor = R(21).i(5), // Ecktürme: rund, achteckig, viereckig, ein dicker, nur vorn
    kw = R(28).is(0.55) ? 'gothic' : 'arch',
    hu = R(22).is(0.45) ? R(23).i(4) : -1;
  foundation(g, S, ctx.ymin, ctx.y0, sc, R(4));
  const door = acc.pass.length ? null : acc.door || { s: 0, u: it.w / 2 };
  if (door) door.u = clamp(door.u, 1.6, S[door.s].L - 1.6);
  S.forEach((m, s) => {
    const op = acc.pass
      .filter((a) => a.s === s)
      .map((a) => ({
        u: clamp(a.u, a.w / 2 + 0.5, m.L - a.w / 2 - 0.5),
        v: -0.9,
        w: Math.min(a.w, m.L - 1),
        h: Math.min(H - 1, 3.6) + 0.9,
        arch: true,
      }));
    P.stone(g, m, m.L, 0, H, op, sc, R(5, s), { len: 0.6, row: 0.32 });
    for (const o of op) {
      const r0 = o.w / 2,
        sp = o.v + o.h - r0;
      g.arc(m, o.u, sp, r0, r0 + 0.45, 0, Math.PI, 13, -0.35, 0.2, () => vary(q, lt, 0.14));
      for (let i = 0; i < 5; i++)
        g.hx(
          m,
          o.u - r0 + (o.w * (i + 0.5)) / 5 - 0.04,
          o.u - r0 + (o.w * (i + 0.5)) / 5 + 0.04,
          o.v + o.h - r0 - 0.4,
          o.v + o.h - 0.05,
          -0.2,
          -0.12,
          IRON,
        );
    }
    P.battle(g, m, m.L, H + 0.3, R(6, s), sc, { w: 0.75, h: 0.8, form });
    // Hurde: hölzerner Wehrgang außen
    if (hu === s && m.L > 5) {
      const a = m.L * 0.22,
        b = m.L * 0.78,
        t = R(24);
      for (let u = a; u < b - 0.05; u += 0.3) g.hx(m, u + 0.01, u + 0.29, H - 0.5, H + 0.55, 0.95, 1.02 + t() * 0.03, vary(t, PAL.wood[1], 0.18));
      g.hx(m, a, b, H - 0.62, H - 0.5, 0, 1.02, PAL.wood[0]);
      for (let u = a + 0.1; u <= b; u += (b - a - 0.2) / 4) {
        g.tube(m.at(u, H - 1.7, 0.05), m.at(u, H - 0.6, 0.9), 0.07, PAL.timber[1], 4);
        g.hx(m, u - 0.06, u + 0.06, H - 0.5, H + 1.5, 0.88, 1.0, PAL.timber[1]);
      }
      const S1 = 1.6;
      P.tiles(g, { at: (u, v, o) => m.at(a - 0.2 + u, H + 1.35 + v * 0.45 + o * 0.9, 1.3 - v * 0.9 + o * 0.45) }, S1, () => [0, b - a + 0.4], 'schindel', PAL.schindel[t.i(5)], t);
    }
    const nb = Math.max(1, Math.round(m.L / 2.6));
    for (let k = 0; k * 2.7 < H - 1.5; k++)
      for (let i = 0; i < nb; i++) {
        const t = R(7, k, s, i),
          u = ((i + 0.5) * m.L) / nb,
          c = m.at(u, k * 2.7 + 1.5, 0.7);
        if (
          !t.is(0.7) ||
          ctx.hit(...c) ||
          (k === 0 && ((door?.s === s && Math.abs(door.u - u) < 2) || op.some((o) => Math.abs(o.u - u) < o.w / 2 + 0.8)))
        )
          continue;
        P.win(g, m, u, k * 2.7 + 1, k ? 0.85 : 0.6, k ? 1.4 : 0.85, t, { kind: k ? kw : 'slit', frame: lt });
      }
    for (const b of [0.28, 0.72])
      if (m.L > 5 && q.is(0.5)) {
        P.drape(g, m, m.L * b, H - 1.1, 0.85, 2.5, pt, q, 0.16);
      }
  });
  g.box(f, 0, H - 0.1, 0, it.w - 0.3, 0.12, it.d - 0.3, PAL.stone[1]);
  if (door) P.door(g, S[door.s], door.u, q, { w: 1.7, h: 2.9, paint: PAL.wood[1], stoneC: lt });
  if (door) for (const e of [-1.5, 1.5]) P.lantern(g, S[door.s], door.u + e, 2, q);
  const tr0 = clamp(Math.min(it.w, it.d) * 0.16, 0.75, 1.5);
  let i = 0;
  for (const [a, b] of [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ]) {
    const big = cor === 3 && i === it.seed % 4,
      k = cor === 3 ? (big ? 1.5 : 0.8) : cor === 4 && b < 0 ? 0.75 : 1,
      poly = [0, 8, 4, 0, 0][cor],
      tr = tr0 * k,
      ff = f.sub(a * hw, 0, b * hd),
      h = H + [2.4, 1.4, 3.4, 1.8][(i + it.seed) % 4] + (big ? 2.4 : 0) - (k < 0.79 ? 1 : 0),
      m = P.polyMap(ff.sub(0, 0, 0, poly === 4 ? Math.PI / 4 : 0), tr * 1.08 * (poly === 4 ? 1.3 : 1), tr * (poly === 4 ? 1.3 : 1), h, 0, poly),
      t = R(8, i++);
    P.stone(g, m, m.L, ctx.ymin - ctx.y0 - 0.3, h, [], sc, t, { seg: 0.8, len: 0.5, row: 0.32 });
    for (let k = 1; k * 2.7 < h; k++) P.win(g, m, (poly === 4 ? Math.PI / 2 * (a > 0 ? 1 : 3) - 0 : Math.atan2(a, b)) * tr * 1.08 * (poly === 4 ? 1.3 : 1) + (t() - 0.5) * (poly === 4 ? 0.3 : 1), k * 2.7, 0.4, 1, t, { kind: 'slit', frame: lt });
    if (R(25).is(0.7) || (big && it.seed % 2)) {
      P.coneRoof(g, poly === 4 ? ff.sub(0, 0, 0, Math.PI / 4) : ff, h - 0.05, (tr + 0.4) * (poly === 4 ? 1.28 : 1), tr * [3.1, 2.2, 3.8][R(26).i(3)], rk, rc, t, { flag: t.is(0.6) ? pt : null, poly, fl: [0.12, 0.28][R(27).i(2)] });
    } else {
      const q4 = poly === 4 ? 1.3 : 1,
        b2 = P.polyMap(poly === 4 ? ff.sub(0, 0, 0, Math.PI / 4) : ff, tr * q4 + 0.1, tr * q4 + 0.1, 1, h, poly);
      P.battle(g, b2, b2.L, 0.3, t, sc, { w: 0.42, gap: 0.35, h: 0.5, t: 0.3, form });
      if (big) P.banner(g, ff, 0, h, 0, pt, 3, 1.5);
    }
  }
  if (Math.min(it.w, it.d) > 5) {
    const L = it.w > it.d ? it.w : it.d,
      D = it.w > it.d ? it.d : it.w,
      ff = f.sub(0, H, 0, it.w > it.d ? 0 : Math.PI / 2),
      W = L * 0.62,
      E = D * 0.5;
    rectSides(ff, W / 2, E / 2, 0).forEach((m, s) => {
      P.stone(g, m, m.L, 0, 1.7, [], sc, R(9, s));
      for (let u = 1; u < m.L - 0.5; u += 1.8) P.win(g, m, u, 0.5, 0.6, 0.9, q, { kind: 'arch', frame: lt });
    });
    P.gableRoof(g, ff, {
      L: W,
      D: E / 2,
      y: 1.7,
      p: 1.35,
      kind: rk,
      col: rc,
      mat: 'stein',
      pc: sc,
      tc: PAL.timber[0],
      seed: it.seed,
      hip: q.p([0, 0.5]),
    });
    P.chimney(g, ff, W * 0.3, 1.5, 0, E * 0.8 + 1.4, q, sc);
  } else P.banner(g, f, 0, H, 0, pt, 4, 1.8);
  g.out.door = door && S[door.s].at(door.u, 0, 1);
  g.out.top = ctx.y0 + H + 3;
  return g;
}
export function mill(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, ...a),
    q = R(1),
    f = new Frame(it.x, ctx.y0, it.z, it.rot || 0),
    H = it.h * 2.5 + 1,
    r0 = it.r,
    r1 = r0 * 0.66,
    poly = [0, 8, 0, 6][R(20).i(4)],
    m = P.polyMap(f, r0, r1, H, 0, poly),
    sc = PAL.stone[q.i(5)],
    pc = pick(it, 'wc', PAL.plaster, R(2)),
    tc = PAL.timber[q.i(5)],
    pt = PAL.paint[q.i(7)],
    mat = it.mat || q.p(['putz', 'holz', 'stein']),
    rk = it.roof || q.p(['schindel', 'stroh']),
    rc = pick(it, 'rc', PAL[rk], R(3));
  foundation(g, [m], ctx.ymin, ctx.y0, sc, R(4));
  const hb = mat === 'stein' ? H : 1.8;
  P.stone(g, m, m.L, 0, hb, [], sc, R(5), { seg: 0.8 });
  if (mat === 'putz') P.plaster(g, m, m.L, hb, H, [], pc, R(6), 0.7);
  if (mat === 'holz') {
    const n = Math.round(m.L / 0.3);
    for (let k = 0; k < Math.round((H - hb) / 0.42); k++) {
      const v = hb + k * 0.42;
      for (let i = 0; i < n; i++) {
        const a = ((i + (k % 2) * 0.5) / n) * m.L;
        g.hq(m, a, a + m.L / n - 0.01, a, a + m.L / n - 0.01, v - 0.07, v + 0.42, -0.1, 0.09 + q() * 0.03, vary(q, PAL.wood[3], 0.2), 0, 0.02);
      }
    }
  }
  let du = 0;
  const near = ctx.nearPath(it.x, it.z);
  if (near) {
    const [x, z] = local({ x: it.x, z: it.z, rot: it.rot || 0 }, near.x, near.z);
    du = ((Math.atan2(x, z) + TAU) % TAU) * r0;
  }
  P.door(g, m, du, q, { paint: pt, stoneC: mixc(sc, PAL.plaster[3], 0.3) });
  P.lantern(g, m, du + 1, 1.7, q);
  for (let k = 0; k < it.h; k++)
    for (let i = 0; i < 3; i++) {
      const u = du + (m.L * (i + 0.5 + k * 0.33)) / 3;
      if (k || (i !== 0 && i !== 2)) P.win(g, m, u, k * 2.5 + 1.1, 0.6, 0.8, R(7, k, i), { frame: tc, kind: 'rect', paint: q.is(0.4) ? pt : null });
    }
  // Galerie
  const gy = H * 0.42,
    gr = lerp(r0, r1, 0.42) + 1.1,
    gm = roundMap(f, gr, gr, 1, gy);
  if (it.h > 1) {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * gm.L,
        b = ((i + 1) / 18) * gm.L;
      g.hx(gm, a, b, 0, 0.1, -1.15, 0, vary(q, PAL.wood[0], 0.15));
      // offen, wo ein Steg vom Baumhaus ankommt
      const auf = (k) => ctx.verbund?.some((v) => Math.cos((k / 18) * TAU + f.r - v.w) > Math.cos(v.b));
      if (!auf(i)) g.hx(gm, a - 0.05, a + 0.05, 0.1, 1, -0.12, -0.02, tc);
      if (!auf(i) && !auf(i + 1) && !auf(i + 0.5)) g.hx(gm, a, b, 0.95, 1.04, -0.13, -0.01, tc);
      const s = (i / 18) * TAU;
      if (i % 2)
        g.tube(
          f.p(Math.sin(s) * (gr - 1.1), gy - 1, Math.cos(s) * (gr - 1.1)),
          f.p(Math.sin(s) * (gr - 0.15), gy, Math.cos(s) * (gr - 0.15)),
          0.06,
          tc,
          4,
        );
    }
  }
  const ca = ctx.wind,
    cf = f.sub(0, 0, 0, ca - (it.rot || 0));
  const cap = R(21).i(3);
  if (cap === 1) P.dome(g, f, H - 0.05, [[1.3, 0], [1.22, 0.3], [1.05, 0.62], [0.78, 0.92], [0.45, 1.14], [0.12, 1.28]].map(([a, b]) => [a * r1, b * r1 * 1.25]), rc, R(8), poly || 14);
  else if (cap === 2)
    P.gableRoof(g, cf.sub(0, 0, 0, Math.PI / 2), { L: r1 * 2.3, D: r1 * 1.05, y: H, p: 1.1, ov: 0.3, ox: 0.2, kind: rk, col: rc, mat: 'holz', pc: PAL.wood[1], tc, seed: it.seed, hip: [0, 1], winr: 0 });
  else P.coneRoof(g, f, H, r1 + 0.45, r1 * 1.7, rk, rc, R(8), { poly });
  g.box(cf, 0, H + 0.1, r1 * 0.55, 0.9, 0.9, r1 * 1.1, vary(q, PAL.wood[1], 0.1));
  const hub = cf.p(0, H + 0.55, r1 + 0.95);
  g.tube(cf.p(0, H + 0.55, 0), hub, 0.16, tc, 8);
  g.out.anim.push({ k: 'sails', p: hub, r: cf.r, R: Math.min(H * 0.86, 5.6), c: it.seed % 3 ? hex(0xe8dcc0) : pt });
  for (let i = 0; i < 4; i++) {
    const t = R(9, i),
      p = m.at(du + (i % 2 ? 1 : -1) * (1.6 + t() * 1.6), 0, 0.6);
    if (ctx.free(p[0], p[2])) mini[t.p(['sack', 'sack', 'barrel', 'crate'])](g, new Frame(p[0], ctx.h(p[0], p[2]), p[2], t() * 6), t);
  }
  g.out.door = m.at(du, 0, 1);
  g.out.top = ctx.y0 + H + r1 * 1.7;
  return g;
}
// Kleinkram kommt auf der Baustelle zuletzt
around = phase(around, 2);
trade = phase(trade, 2);
