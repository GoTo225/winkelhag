// Tiefe und Schmuck der Hauswände: Gesimse, Sockel, Stürze, Erker, Nischen, Knaggen, Anker, Portale, Rinnen, Ranken, Eiszapfen.
// Jedes Haus bekommt aus Zufallszahl, Größe und Werkstoff einen Stand (0 schlicht, 1 bürgerlich, 2 reich), der alle Teile bestimmt.
// Alles sitzt auf der fertigen Wand aus house.js und hat eigenen Zufall, die Wand selbst bleibt, wie sie ist.
import { Frame, K, M, REG, phase } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp } from './util.js';
import * as P from './parts.js';
import { cloth } from './build2.js';
const { PAL, IRON, stoneC, FLOWERS, LEAF } = P;
const EIS = hex(0xcfe4f2),
  KUPFER = hex(0x5f9484),
  BLEI = hex(0x5c6266),
  NEST = hex(0x7a6148),
  SEIL = hex(0xbfa878),
  LEINEN = [hex(0xeee6d2), hex(0xe5dcc4), hex(0xc9d3d8), hex(0xb8574a), hex(0x4f6f86)];
// Stand und Vorlieben des Hauses, einmal je Haus
export function stand(X, n, R, barn) {
  const q = R(120),
    w = q() + (n > 2 ? 0.2 : n < 2 ? -0.28 : 0) + ({ stein: 0.08, holz: -0.22 }[X.mat] || 0),
    r = barn ? 0 : w < 0.3 ? 0 : w < 0.74 ? 1 : 2;
  return {
    r,
    sockel: q.p([0.5, 0.62, 0.74]),
    prof: q.i(3), // Profil der Gesimse
    sturz: q.i(4), // 0 Keilsteine, 1 Verdachung, 2 beides im Wechsel, 3 ruhig
    anker: q.i(4),
    knagge: q.i(3),
    rose: r > 0 && !X.inf && !X.orn && q.is(r > 1 ? 0.7 : 0.4), // Fächerrosetten unter den Fenstern
    ark: r > 1 && q.is(0.5), // Blendbögen im Erdgeschoss
    lisene: r > 1 && X.mat === 'putz' && q.is(0.6),
    vorhang: q.is(0.7) ? vary(q, q.p(LEINEN), 0.08) : null,
    rinne: r > 0 && X.rk !== 'stroh' && q.is(0.5) ? q.p([KUPFER, BLEI, X.tc]) : null,
    ranke: q.p([0, 0, 1, 2, 3]), // Rosen, Wein, Waldrebe
    luke: n > 1 && X.mat !== 'putz' && q.is(0.28),
    nische: r > 0 && q.is(r > 1 ? 0.75 : 0.35),
    uhr: X.mat === 'putz' && q.is(0.3),
    waesche: q.is(0.3),
    bank: q.is(r ? 0.6 : 0.3),
    portal: r > 1 ? 1 + q.i(2) : 0,
    lt: mixc(X.sc, PAL.plaster[3], 0.36),
    erk: r && n > 1 ? { l: r > 1 && n > 2 && q.is(0.45), p: q.is(r > 1 ? 0.75 : 0.3), t: q() } : null,
    sch: [], // Schauseiten: dort liegt der Schmuck
    hat: {},
    alt: [], // Öffnungen des Stockwerks darunter
  };
}
// Freie Strecken zwischen den Öffnungen im Band v0..v1
function luecken(Z, v0, v1, L, m = 0.05) {
  let l = [[0, L]];
  for (const o of Z)
    if (o.v < v1 && o.v + o.h > v0)
      l = l.flatMap(([a, b]) => [[a, Math.min(b, o.u - o.w / 2 - m)], [Math.max(a, o.u + o.w / 2 + m), b]].filter(([c, d]) => d - c > 0.08));
  return l;
}
const leer = (Z, L, u, w, v0, v1) => u - w / 2 > 0 && u + w / 2 < L && !Z.some((o) => Math.abs(o.u - u) < (o.w + w) / 2 && o.v < v1 && o.v + o.h > v0);
// Vor dem Mauern: Öffnungen für Nische und Ladeluke in blinden Feldern. Liefert, was danach gezeichnet wird
export function planen(g, F, c) {
  const { m, k, s, n, h, m0, bays, ops, frei } = c,
    late = [];
  if (!F.sch[s]) return late;
  const q = c.R(123, k, s);
  for (const b of bays) {
    if (!b.blank || !frei(b.u, 1.2, 0.2, 2.1) || !leer(ops, m.L, b.u, 1.15, 0, h)) continue;
    if (F.luke && !F.hat.luke && k === n - 1 && k && m0 !== 'fach' && b.w > 1.3 && frei(b.u, 1, 1.2, 2.6, 1.2)) {
      F.hat.luke = 1;
      ops.push({ u: b.u, v: 0.3, w: 0.9, h: 1.45 });
      late.push(() => luke(g, m, b.u, q, c.X));
      b.voll = 1;
    } else if (F.nische && !F.hat.nische && (m0 === 'stein' || m0 === 'putz') && b.w > 1.1 && q.is(k ? 0.8 : 0.4)) {
      F.hat.nische = 1;
      const v = k ? 0.75 : 1.0;
      ops.push({ u: b.u, v, w: 0.62, h: 1.25, arch: true });
      late.push(() => nische(g, m, b.u, v, q, F, c.X));
      b.voll = 1;
    }
  }
  return late;
}
// Schmuck einer fertigen Wand
export function wand(g, F, c) {
  const { m, k, s, n, h, y, m0, ops, occ, bays, X, ctx, frei, tight, dr, jet, sw, wear } = c,
    L = m.L,
    r0 = g.r,
    hn = g.hn,
    mk = g.mk,
    q = c.R(121, k, s),
    ziegel = m0 === 'stein' && (X.st > 2 || c.mid),
    stein = m0 === 'stein',
    glatt = m0 === 'putz',
    schau = F.sch[s],
    gross = occ.filter((o) => o.w === 1.8 || o.w === 2).map((o) => ({ u: o.u, v: o.v - y - 0.1, w: o.w, h: 9 })), // Erker, Balkon
    Z = ops.map((o) => ({ ...o, v: o.v ?? 0 })).concat(gross),
    lt = F.lt,
    col = () => stoneC(q, lt, 0.5),
    eck = (u) => (u < 0.01 ? !tight[0] : u > L - 0.01 ? !tight[1] : false),
    // Klotz: Mitte u, halbe Breite w, Tiefe unten und oben
    klotz = (u, w, v0, v1, o1, o2, c, bev = 0) => g.hq(m, u - w, u + w, u - w, u + w, v0, v1, -0.02, o1, c, 0, o2, bev, 1);
  g.r = c.R(122, k, s);
  // Steinleiste über eine Strecke, an freien Ecken herumgezogen. o2: Tiefe oben
  const leiste = (a, b, v0, v1, o1, o2 = o1, f = col, len = 1.4) => {
    const N = Math.max(1, Math.round((b - a) / len));
    g.mk = M.stone;
    for (let i = 0; i < N; i++) {
      let p = lerp(a, b, i / N) + 0.005,
        z = lerp(a, b, (i + 1) / N) - 0.005;
      if (!i && eck(a)) p -= o1 * 0.97;
      if (i === N - 1 && eck(b)) z += o1 * 0.97;
      g.hq(m, p, z, p, z, v0, v1, -0.03, o1, f(), 0, o2, 0.012, 1);
    }
    g.mk = mk;
  };
  // Sockel in Stufen
  if (!k && m0 !== 'holz' && m0 !== 'fach' && (F.r || q.is(0.45)))
    for (const [a, b] of luecken(Z, 0.2, F.sockel, L, 0.3)) {
      leiste(a, b, 0.2, F.sockel - 0.1, 0.15, 0.15, () => stoneC(q, X.sc, 0.7), 0.85);
      leiste(a, b, F.sockel - 0.1, F.sockel, 0.17, 0.06);
    }
  // Gesims über dem Stockwerk
  const oben = k === n - 1;
  if ((stein || glatt) && !oben && !jet && (F.r || q.is(0.3))) {
    const O = stein ? 0.06 : 0;
    for (const [a, b] of luecken(gross, h - 0.3, h, L, 0)) {
      if (F.prof < 2) leiste(a, b, h - 0.2, h - 0.09, 0.08 + O, 0.12 + O);
      leiste(a, b, h - 0.09, h + 0.03, 0.17 + O, 0.13 + O);
      if (F.prof === 1 && F.r > 1 && schau) zahn(g, m, a, b, h - 0.3, h - 0.2, 0.08 + O, lt, q);
    }
  }
  // Traufe oder Giebelfuß
  if ((stein || glatt) && oben && F.r && (s % 2 || (schau && ops.every((o) => o.v + o.h < h - 0.7)))) {
    const v = s % 2 ? h - 0.02 : h - 0.36,
      O = stein ? 0.06 : 0;
    for (const [a, b] of luecken(gross, v - 0.2, v, L, 0)) {
      leiste(a, b, v - 0.1, v, 0.13 + O, 0.1 + O);
      if (schau) zahn(g, m, a, b, v - 0.24, v - 0.1, 0.07 + O, ziegel ? X.bc : lt, q);
    }
  }
  // Fenster
  const FE = ops.filter((o) => o.fe);
  FE.forEach((o, i) => {
    const T = o.v + o.h,
      art = F.sturz === 2 ? (i + k) % 2 : F.sturz;
    if ((stein || (glatt && (sw || F.r))) && !o.arch && art === 0 && T + 0.27 < h) {
      // Keilsteine
      const N = o.w > 0.9 ? 7 : 5,
        W = o.w / 2 + 0.16,
        f = (t, e) => o.u + (t * 2 - 1) * (W + e);
      g.mk = M.stone;
      for (let j = 0; j < N; j++) {
        const [a, b] = [j / N, (j + 1) / N],
          mi = j === N >> 1;
        g.hq(m, f(a, 0) + 0.006, f(b, 0) - 0.006, f(a, 0.12) + 0.006, f(b, 0.12) - 0.006, T - 0.005, T + (mi ? 0.28 : 0.23), -0.02, mi ? 0.17 : 0.135, ziegel && j % 2 ? vary(q, X.bc, 0.16) : col(), 0, undefined, 0.012, 1);
      }
      g.mk = mk;
    } else if (F.r && art === 1 && T + 0.38 < h && (F.r > 1 || schau)) {
      // Verdachung auf kleinen Konsolen
      const holz = m0 === 'fach' || m0 === 'holz',
        w = o.w / 2 + 0.2,
        cl = holz ? vary(q, X.tc, 0.1) : col(),
        v = T + (holz ? 0.13 : 0.23);
      g.mk = holz ? M.wood : M.stone;
      for (const e of [-1, 1]) klotz(o.u + e * (w - 0.07), 0.05, v - 0.13, v, 0.08, 0.19, cl);
      klotz(o.u, w + 0.05, v, v + 0.1, 0.26, 0.17, cl);
      if (F.r > 1 && !holz && T + 0.62 < h) g.hq(m, o.u - w, o.u + w, o.u - 0.03, o.u + 0.03, v + 0.1, v + 0.3, -0.02, 0.15, col(), 0, 0.12, 0, 1);
      g.mk = mk;
    }
    // Konsolen unter der Fensterbank
    if (F.r && !o.kiste && (stein || sw || F.r > 1)) {
      const st = stein || glatt;
      g.mk = st ? M.stone : M.wood;
      for (const e of [-1, 1]) klotz(o.u + e * o.w * 0.36, 0.05, o.v - 0.27, o.v - 0.13, 0.05, 0.16, st ? lt : X.tc);
      g.mk = mk;
    }
    // Bettzeug lüftet auf der Fensterbank
    if (k && schau && !o.kiste && q.is(0.1)) decke(g, m, o, q);
    else if (!o.kiste && q.is(0.15)) auf(g, m, o, q);
  });
  if (m0 === 'fach') fach(g, F, c, Z, q, schau, FE);
  // Knaggen unter dem vorkragenden Stockwerk
  if (k && jet && F.r) {
    let u = 0;
    const l = [0.1, ...bays.map((b) => (u += b.w))];
    l[l.length - 1] = L - 0.1;
    const st = F.r > 1 || schau ? 1 : 2;
    l.forEach((u, i) => {
      if (i % st || !leer(F.alt[s] || [], L + 1, u + 0.5, 0.2, c.hu - 0.75, c.hu) || !frei(u, 0.2, -0.7, 0, 0.3)) return;
      knagge(g, m, u, jet, F.knagge, q, X);
    });
  }
  F.alt[s] = ops.map((o) => ({ ...o, u: o.u + 0.5, w: o.w + 0.16 }));
  // Lisenen
  if (glatt && F.lisene && !sw) {
    let u = 0;
    const B = 0.075;
    g.mk = M.stone;
    for (const x of [0, ...bays.map((b) => (u += b.w))]) {
      const e = clamp(x, 0.13, L - 0.13);
      if (!leer(Z.map((o) => ({ ...o, u: o.u + 0.5, w: o.w + 0.35 })), L + 1, e + 0.5, 0.22, 0.6, h)) continue;
      const v0 = k ? 0.05 : F.sockel;
      klotz(e, 0.11, v0, h - 0.2, B, B, col());
      klotz(e, 0.15, v0, v0 + 0.12, B + 0.05, B + 0.05, col(), 0.01);
      klotz(e, 0.15, h - 0.32, h - 0.2, B + 0.04, B + 0.06, col(), 0.01);
    }
    g.mk = mk;
  }
  // Blendbögen im Erdgeschoss
  if (!k && F.ark && schau && (stein || glatt))
    for (const b of bays) {
      const r = Math.min(b.w * 0.41, 0.86),
        sp = h - 0.34 - r - 0.17;
      if (b.u - r < 0.12 || b.u + r > L - 0.12 || sp < 0.9 || !leer(dr ? [{ u: dr.u, v: 0, w: 1.7, h: 9 }] : [], L, b.u, r * 2 + 0.34, 0, h) || !frei(b.u, 2 * r, 0.3, h - 0.3)) continue;
      if (Z.some((o) => o.v < sp && Math.abs(Math.abs(o.u - b.u) - r) < o.w / 2 + 0.22)) continue;
      const O = stein ? 0.15 : 0.1;
      g.mk = M.stone;
      g.arc(m, b.u, sp, r, r + 0.17, 0, Math.PI, 9, -0.02, O, () => (ziegel && q.is(0.5) ? vary(q, X.bc, 0.14) : col()));
      for (const e of [-1, 1]) {
        const x = b.u + e * (r + 0.085);
        klotz(x, 0.085, F.sockel, sp - 0.1, O, O, col());
        klotz(x, 0.12, sp - 0.1, sp, O + 0.02, O + 0.05, col());
      }
      g.mk = mk;
    }
  // Einzelne Steine stehen vor
  if (stein || (glatt && wear > 0.7)) {
    const N = Math.round(L * (ziegel ? 1.5 : stein ? 1.1 : 0.4) * (schau ? 1 : 0.6));
    for (let i = 0; i < N; i++) {
      const w = ziegel ? q.r(0.2, 0.26) : q.r(0.22, 0.46),
        z = ziegel ? 0.085 : q.r(0.15, 0.25),
        u = q.r(0.4, L - 0.4),
        v = q.r(k ? 0.15 : 0.8, h - 0.5);
      if (!leer(Z, L, u, w + 0.5, v - 0.3, v + z + 0.3)) continue;
      g.brick(m, u - w / 2, u + w / 2, v, v + z, -0.02, ziegel ? q.r(0.035, 0.07) : stein ? q.r(0.12, 0.17) : q.r(0.03, 0.05), ziegel ? vary(q, X.bc, 0.24) : stoneC(q, X.sc, 1));
    }
  }
  // Maueranker
  if ((stein || glatt) && n > 1 && (F.r || q.is(0.4))) {
    let u = 0;
    const O = ziegel || glatt ? 0.012 : 0.1,
      B = Z.map((o) => ({ ...o, w: o.w + (o.la ? o.w : 0.5) }));
    bays.slice(0, -1).forEach((b, i) => {
      u += b.w;
      if ((i % 2 && !schau) || F.lisene || !leer(B, L, u, 0.24, k ? 0.2 : h - 0.95, k ? 0.85 : h - 0.35)) return;
      anker(g, m, u, k ? 0.52 : h - 0.65, O, F.anker);
    });
  }
  // Strebepfeiler an ruhigen Steinwänden
  if (!k && stein && n > 1 && !schau && F.r && q.is(0.45)) {
    let u = 0;
    for (const b of bays.slice(0, -1)) {
      u += b.w;
      if (!leer(Z, L, u, 0.7, 0, h) || c.belegt(u, 0.9) || !c.boden(u, 0.9, 0.9)) continue;
      P.pier(g, m, u, 0.5, h * q.r(0.72, 0.92), mixc(X.sc, lt, 0.4), q, 0.52, ctx.ymin - ctx.y0 - 0.4);
      c.sperr(u, 1);
    }
  }
  // Ruhige Felder
  for (const b of bays) {
    if (!b.blank || b.voll || !leer(Z, L, b.u, 0.9, 0.3, 2) || !frei(b.u, 0.9, 0.3, 2)) continue;
    if (!k && F.ranke && !F.hat.ranke && b.w > 1.2 && !c.belegt(b.u, 0.5) && c.boden(b.u, 0.4, 0.5)) {
      F.hat.ranke = 1;
      spalier(g, m, b.u, Math.min(b.w * 0.8, 1.35), jet ? h - 0.35 : h - 0.15, q, F.ranke);
      c.sperr(b.u, 1.3);
    } else if (k && F.uhr && !F.hat.uhr && schau && glatt) {
      F.hat.uhr = 1;
      sonnenuhr(g, m, b.u, h * 0.55, q, X);
    } else if (!k && (m0 === 'holz' || m0 === 'fach' || !F.r) && !F.hat.leiter && b.w > 1.4 && q.is(0.25)) {
      F.hat.leiter = 1;
      leiter(g, m, b.u, Math.min(1.7, b.w), q);
    } else if (k && F.waesche && !F.hat.waesche && !schau && b.w > 1.3) {
      F.hat.waesche = 1;
      gestell(g, m, b.u, 1.3, q, X);
    }
  }
  g.r = r0;
  g.hn = hn;
  g.mk = mk;
}
// Zahnschnitt: Reihe kleiner Klötze
function zahn(g, m, a, b, v0, v1, o, c, q) {
  const N = Math.max(2, Math.round((b - a) / 0.3)),
    mk = g.mk;
  g.mk = M.stone;
  for (let i = 0; i < N; i++) {
    const u = lerp(a, b, (i + 0.5) / N);
    g.hq(m, u - 0.07, u + 0.07, u - 0.07, u + 0.07, v0, v1, -0.02, o * 0.7, vary(q, c, 0.12), 0, o + 0.03, 0, 1);
  }
  g.mk = mk;
}
// Fachwerk: Rosetten und Holznägel
function fach(g, F, { m, h, bays, X, dr }, Z, q, schau, fe) {
  if (!schau) return;
  const w = X.tw,
    mk = g.mk,
    c2 = [mixc(X.tc, PAL.wood[2], 0.4), mixc(X.tc, PAL.plaster[3], 0.35)];
  let u = 0;
  g.mk = M.wood;
  bays.forEach((b, i) => {
    const e = u + b.w,
      f = fe.find((o) => Math.abs(o.u - b.u) < 0.5);
    // Nägel an den Knoten
    if (i)
      for (const v of [w * 0.5, h - w * 0.5, ...(b.blank ? [] : [b.sill - 0.09])])
        for (const d of [-0.035, 0.04])
          if (leer(Z, 99, u, 0.1, v, v + 0.05)) {
            const [x, y] = [u + d, v + d * 0.5];
            g.hq(m, x - 0.017, x + 0.017, x - 0.017, x + 0.017, y - 0.017, y + 0.017, 0.05, 0.1, c2[0], 0, 0.1, 0, 1);
          }
    if (F.rose && f && !f.kiste && !(dr && Math.abs(dr.u - b.u) < 1.1)) {
      const si = b.sill - 0.09 - w * 0.5,
        c = (u + e) / 2,
        R = Math.min(b.w / 2 - w * 0.6, si - w * 0.95),
        N = 7;
      for (let j = 0; j < N; j++) g.arc(m, c, w * 0.95, R * 0.24, R * (j % 2 ? 1 : 0.92), (Math.PI * (j + 0.06)) / N, (Math.PI * (j + 0.94)) / N, 1, -0.02, j % 2 ? 0.075 : 0.055, vary(q, c2[j % 2], 0.08));
      g.arc(m, c, w * 0.95, 0.01, R * 0.22, 0, Math.PI, 3, -0.02, 0.095, X.pt);
    }
    u = e;
  });
  g.mk = mk;
}
// Geschnitzte Konsole unter der Auskragung. m: Wand oben, v = 0 ist deren Fuß
function knagge(g, m, u, jet, art, q, X) {
  const c = vary(q, X.tc, 0.12),
    j = jet + 0.02,
    mk = g.mk,
    S = [
      [[-0.66, -0.4, 0.05, 0.12], [-0.4, -0.14, 0.12, j], [-0.14, 0, j, j]],
      [[-0.6, -0.5, 0.1, 0.12], [-0.5, -0.3, 0.05, 0.14], [-0.3, -0.18, 0.18, 0.2], [-0.18, 0, j * 0.8, j]],
      [[-0.75, -0.3, 0.03, 0.17], [-0.3, 0, 0.2, j]],
    ][art];
  g.mk = M.wood;
  for (const [a, b, o, p] of S) g.hq(m, u - 0.08, u + 0.08, u - 0.08, u + 0.08, a, b, -jet - 0.04, -jet + o, c, 0, -jet + p);
  if (art === 1) g.hq(m, u - 0.05, u + 0.05, u - 0.05, u + 0.05, -0.47, -0.33, -jet, -jet + 0.12, X.pt, 0, -jet + 0.17);
  g.mk = mk;
}
// Maueranker aus Eisen
function anker(g, m, u, v, o, art) {
  const B = (a, b, c, d, w = 0.045) => g.beam(m, u + a, v + b, u + c, v + d, w, o - 0.02, o + 0.04, IRON),
    mk = g.mk;
  g.mk = 0;
  if (art === 0) {
    B(-0.15, -0.2, 0.15, 0.2);
    B(0.15, -0.2, -0.15, 0.2);
  } else if (art === 1) {
    g.arc(m, u, v + 0.11, 0.075, 0.12, -0.3, Math.PI * 1.45, 5, o - 0.02, o + 0.04, IRON);
    g.arc(m, u, v - 0.09, 0.075, 0.12, -Math.PI * 1.3, Math.PI * 0.45, 5, o - 0.02, o + 0.04, IRON);
  } else if (art === 2) {
    B(0, -0.24, 0, 0.26);
    B(0, 0.04, -0.13, 0.22);
    B(0, 0.04, 0.13, 0.22);
  } else {
    B(0, -0.27, 0, 0.27, 0.05);
    B(-0.07, 0, 0.07, 0, 0.07);
  }
  g.mk = mk;
}
// Rahmen, der auf der Wand steht und nach außen schaut
const vorn = (m, u, v, o, r = 0) => {
  const p = m.at(u, v, o),
    a = m.at(u, v, o + 1);
  return new Frame(p[0], p[1], p[2], Math.atan2(a[0] - p[0], a[2] - p[2]) + r);
};
// Nische mit Figur
function nische(g, m, u, v, q, F, X) {
  const w = 0.62,
    A = P.mkArch(w),
    s = v + 1.25 - A.rise,
    mk = g.mk,
    c = F.lt;
  g.mk = M.stone;
  g.hx(m, u - w / 2 - 0.03, u + w / 2 + 0.03, v - 0.03, v + 1.28, -0.3, -0.2, mixc(X.sc, X.pt, 0.28).map((x) => x * 0.62));
  A.ring(g, m, u, s, 0.14, -0.22, 0.13, () => stoneC(q, c, 0.5));
  for (const e of [-1, 1]) g.hx(m, u + e * (w / 2 + 0.07) - 0.07, u + e * (w / 2 + 0.07) + 0.07, v, s, -0.22, 0.11, c);
  g.hq(m, u - 0.32, u + 0.32, u - 0.46, u + 0.46, v - 0.24, v, -0.2, 0.08, stoneC(q, c, 0.4), 0, 0.22);
  // Figur: Gewand, Schultern, Kopf, Schein, Stab
  const f = vorn(m, u, v, 0.02),
    k = mixc(c, q.p([X.pt, PAL.plaster[3], hex(0x9a7a4a)]), 0.5);
  g.mk = 0;
  g.cyl(f, 0, 0, -0.02, 0.17, 0.11, 0.55, 7, k);
  g.cyl(f, 0, 0.5, -0.02, 0.15, 0.09, 0.2, 7, mixc(k, c, 0.5));
  g.sphere(f.p(0, 0.79, -0.02), 0.085, 0.1, 0.085, c, 0, 7, 5);
  if (q.is(0.6)) g.arc(m, u, v + 0.8, 0.12, 0.155, 0, TAU, 8, -0.09, -0.07, P.GOLD);
  g.tube(f.p(0.15, 0.03, 0.1), f.p(0.15, 0.85, 0.06), 0.014, X.tc, 4);
  g.mk = mk;
}
// Ladeluke mit Kranbalken, die Last schwingt im Wind
function luke(g, m, u, q, X) {
  const mk = g.mk,
    v = 0.3,
    c = vary(q, X.wc, 0.1),
    holz = () => vary(q, X.tc, 0.1),
    b = v + 1.72;
  g.mk = 0;
  g.hx(m, u - 0.47, u + 0.47, v - 0.02, v + 1.47, -0.2, -0.15, [0.012, 0.01, 0.009]);
  g.mk = M.wood;
  for (let i = 0; i < 4; i++) g.hx(m, u - 0.44 + i * 0.22 + 0.006, u - 0.22 + i * 0.22 - 0.006, v, v + 1.44, -0.16, -0.1 + q() * 0.012, vary(q, c, 0.12));
  for (const y of [0.22, 1.1]) g.hx(m, u - 0.42, u + 0.42, v + y, v + y + 0.1, -0.12, -0.065, c.map((x) => x * 0.7));
  for (const e of [-1, 1]) g.hx(m, u + e * 0.52 - 0.075, u + e * 0.52 + 0.075, v - 0.05, v + 1.5, -0.1, 0.11, holz());
  g.hx(m, u - 0.68, u + 0.68, v + 1.45, v + 1.62, -0.1, 0.14, holz());
  g.hx(m, u - 0.62, u + 0.62, v - 0.13, v, -0.1, 0.24, holz());
  g.hx(m, u - 0.07, u + 0.07, b, b + 0.15, -0.1, 1.02, holz());
  g.beam({ at: (o, y, x) => m.at(u + x, y, o) }, 0.05, v + 1.35, 0.55, b + 0.02, 0.09, -0.05, 0.05, X.tc);
  g.mk = 0;
  g.cyl(vorn(m, u, b - 0.13, 0.88), 0, 0, 0, 0.06, 0.06, 0.12, 7, IRON);
  const H = m.at(u, b - 0.1, 0.88),
    a = g.n,
    len = q.r(1.0, 1.9),
    Q = vorn(m, u, b - 0.1 - len, 0.88, q() * 3);
  g.tube(H, Q.p(0, 0.02, 0), 0.014, SEIL, 3);
  if (q.is(0.5)) {
    g.cyl(Q, 0, -0.42, 0, 0.2, 0.24, 0.24, 8, hex(0xb59a6a));
    g.cyl(Q, 0, -0.18, 0, 0.24, 0.07, 0.17, 8, hex(0xc4aa7a));
  } else P.cask(g, Q.sub(0, -0.8, 0), q);
  schwing(g, a, H, len + 0.8);
  g.mk = mk;
}
// Alles ab Viereck a schwingt um den Punkt h
export function schwing(g, a, h, len, s = 1) {
  const [D, A] = g.D;
  for (let i = a * 4; i < g.n * 4; i++) A.set([h[0], h[1], h[2], 6 + 0.97 * clamp(((h[1] - D[i * 3 + 1]) / len) * s)], i * 4);
}
// Kletterpflanze am Spalier: 1 Rosen, 2 Wein, 3 Waldrebe. Die oberen Blätter fallen zuerst und kommen im Frühling zuletzt wieder
function spalier(g, m, u, w, h, q, art) {
  const mk = g.mk,
    c = vary(q, PAL.wood[2], 0.1),
    n = Math.max(3, Math.round(w / 0.3));
  g.mk = M.wood;
  for (let i = 0; i < n; i++) {
    const x = u + ((i / (n - 1)) * 2 - 1) * (w / 2 - 0.03);
    g.hx(m, x - 0.018, x + 0.018, 0.05, h, 0.1, 0.13, c);
  }
  for (let v = 0.35; v < h; v += 0.42) g.hx(m, u - w / 2, u + w / 2, v - 0.016, v + 0.016, 0.12, 0.15, c);
  g.mk = 0;
  const a = m.at(u, 0, 0),
    N = m.at(u, 0, 1).map((x, i) => x - a[i]),
    G = [0, LEAF, hex(0x5f7f2e), hex(0x4a7440)][art],
    B = [0, q.p(FLOWERS), 0, hex(0x7a5cc0)][art];
  N[1] = 0.35;
  for (let st = 0; st < 2; st++) {
    let x = u + (st ? 0.25 : -0.25) * w,
      p = m.at(x, 0, 0.16);
    for (let v = 0.16; v < h; v += 0.16) {
      x = clamp(x + q.r(-0.15, 0.15), u - w * 0.4, u + w * 0.4);
      const z = m.at(x, v, 0.15);
      if (v < h * 0.6) g.tube(p, z, 0.022 * (1 - v / h) + 0.006, PAL.wood[1], 3);
      p = z;
      const sp = w * 0.3 * (0.6 + 0.4 * Math.sin((v / h) * 3)),
        z0 = (1 - v / h) * 0.9;
      for (let i = 0; i < 6; i++) blatt(g, m.at(clamp(x + q.r(-sp, sp), u - w / 2 - 0.08, u + w / 2 + 0.08), v + q.r(-0.08, 0.1), 0.15 + q() * 0.12), q.r(0.15, 0.25), N, vary(q, G, 0.28), K.leaf, clamp(z0 + q() * 0.1), 0, q);
      if (B && q.is(0.62)) blatt(g, m.at(x + q.r(-sp, sp), v, 0.27), art === 1 ? 0.16 : 0.13, N, vary(q, B, 0.12), K.cloth, q(), REG.saison, q);
      if (art === 2 && v > 0.7 && q.is(0.3)) for (let i = 0; i < 3; i++) g.sphere(m.at(x + q.r(-0.04, 0.04), v - i * 0.055, 0.24), 0.045 - i * 0.008, 0.04, 0.045 - i * 0.008, hex(0x4c2f5a), 0, 5, 3);
    }
  }
  g.mk = mk;
}
// Blatt oder Blüte mit vorgegebenem Zufallsteil w. reg: REG.saison heißt nur in der warmen Zeit
export function blatt(g, c, s, n, col, k, w, reg, r) {
  const a = r() * TAU,
    b = (r() - 0.5) * 2,
    X = [Math.cos(a) * s, b * s * 0.5, Math.sin(a) * s],
    Y = [-Math.sin(a) * s * 0.35 + n[0] * s * 0.3, s * 0.6, Math.cos(a) * s * 0.35 + n[2] * s * 0.3],
    e = (i, j) => [c[0] + X[0] * i + Y[0] * j, c[1] + X[1] * i + Y[1] * j, c[2] + X[2] * i + Y[2] * j];
  g.qk = reg;
  g.quad(e(-0.5, 0), e(0, -0.5), e(0.5, 0), e(0, 0.5), col, k, null, w * 0.98, n);
  g.qk = 0;
}
function sonnenuhr(g, m, u, v, q, X) {
  const c = mixc(PAL.plaster[3], X.pc, 0.2),
    d = mixc(X.pt, IRON, 0.3),
    mk = g.mk;
  g.mk = M.stone;
  g.arc(m, u, v, 0.43, 0.52, 0, TAU, 14, -0.02, 0.05, () => vary(q, mixc(X.sc, c, 0.4), 0.08));
  g.mk = 0;
  g.arc(m, u, v, 0.01, 0.43, 0, TAU, 12, -0.02, 0.02, c);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    g.beam(m, u + Math.cos(a) * 0.2, v + Math.sin(a) * 0.2, u + Math.cos(a) * 0.38, v + Math.sin(a) * 0.38, 0.025, 0, 0.03, d);
  }
  g.tube(m.at(u, v + 0.22, 0.02), m.at(u, v - 0.1, 0.32), 0.014, IRON, 4);
  g.mk = mk;
}
function leiter(g, m, u, w, q) {
  const c = vary(q, PAL.wood[2], 0.12),
    mk = g.mk,
    v = q.r(1.35, 1.6);
  g.mk = M.wood;
  for (const y of [0, 0.36]) g.hx(m, u - w / 2, u + w / 2, v + y - 0.025, v + y + 0.025, 0.12, 0.17, c);
  for (let i = 0; i < 6; i++) {
    const x = u - w / 2 + (w * (i + 0.5)) / 6;
    g.hx(m, x - 0.018, x + 0.018, v, v + 0.36, 0.13, 0.16, c);
  }
  g.mk = 0;
  for (const e of [-0.33, 0.33]) g.hx(m, u + e * w - 0.02, u + e * w + 0.02, v - 0.07, v - 0.03, -0.02, 0.2, IRON);
  g.mk = mk;
}
// Decke über der Fensterbank
function decke(g, m, o, q) {
  const w = o.w * 0.8,
    c = vary(q, q.p(LEINEN), 0.08),
    d = vary(q, q.p(LEINEN), 0.08),
    H = q.r(0.45, 0.7),
    p = m.at(o.u, o.v + 0.02, 0.22);
  cloth(g, (a, b) => m.at(o.u + (a - 0.5) * w, o.v + 0.035 - Math.max(0, b - 0.25) * H, b < 0.26 ? -0.05 + b * 1.1 : 0.225 + b * 0.02), 4, 4, (i) => (i % 2 ? c : d), p, (a, b) => clamp(b - 0.3) * 0.5);
}
// Was auf der Fensterbank steht: Topf, Krug oder eine Katze, deren Schwanz schwingt
function auf(g, m, o, q) {
  const mk = g.mk,
    t = q(),
    f = vorn(m, o.u + q.r(-0.25, 0.25) * o.w, o.v + 0.012, 0.1);
  g.mk = 0;
  if (t < 0.5) {
    const N = [f.s, 0.6, f.c],
      b = q.p(FLOWERS);
    g.cyl(f, 0, 0, 0, 0.055, 0.08, 0.13, 7, vary(q, PAL.ziegel[q.i(3)], 0.12));
    for (let i = 0; i < 9; i++) blatt(g, f.p(q.r(-0.09, 0.09), 0.16 + q() * 0.14, q.r(-0.05, 0.08)), 0.12, N, vary(q, LEAF, 0.2), K.leaf, q(), 0, q);
    for (let i = 0; i < 4; i++) blatt(g, f.p(q.r(-0.09, 0.09), 0.24 + q() * 0.1, q.r(0, 0.09)), 0.1, N, b, K.cloth, q(), REG.saison, q);
  } else if (t < 0.68) {
    const c = vary(q, q.p([hex(0x8a7a64), hex(0x4f6f86), hex(0x9a5a3a)]), 0.1);
    g.cyl(f, 0, 0, 0, 0.05, 0.085, 0.09, 7, c);
    g.cyl(f, 0, 0.09, 0, 0.085, 0.045, 0.1, 7, c);
    g.cyl(f, 0, 0.19, 0, 0.045, 0.055, 0.04, 7, c);
  } else {
    const c = q.p([hex(0xb8752e), hex(0x2d2a2a), hex(0x8d8578), hex(0xe4dccd), hex(0x6a5a48)]),
      e = f.sub(0, 0, 0, q.p([1.2, -1.2, 0.4]));
    g.sphere(e.p(0, 0.09, -0.02), 0.085, 0.1, 0.085, c, 0, 7, 5);
    g.sphere(e.p(0, 0.23, 0.05), 0.062, 0.058, 0.06, c, 0, 7, 5);
    for (const s of [-1, 1]) {
      g.cyl(e, s * 0.036, 0.265, 0.045, 0.025, 0.003, 0.055, 4, c, 0, false);
      g.tube(e.p(s * 0.04, 0.13, 0.05), e.p(s * 0.04, 0.0, 0.08), 0.022, c, 4);
    }
    const n = g.n,
      h = f.p(0.02, 0.04, 0.09);
    g.tube(h, f.p(0.05, -0.12, 0.12), 0.02, c, 4);
    g.tube(f.p(0.05, -0.12, 0.12), f.p(0.02, -0.26, 0.13), 0.018, c, 4);
    schwing(g, n, h, 0.5, 0.8);
  }
  g.mk = mk;
}
// Wäsche auf zwei Auslegern
function gestell(g, m, u, w, q, X) {
  const v = 1.75;
  for (const e of [-1, 1]) g.tube(m.at(u + (e * w) / 2, v - 0.1, 0), m.at(u + (e * w) / 2, v, 0.62), 0.022, X.tc, 4);
  for (const o of [0.32, 0.6]) {
    g.tube(m.at(u - w / 2, v - 0.03, o), m.at(u + w / 2, v - 0.03, o), 0.008, SEIL, 3);
    for (let x = u - w / 2 + 0.08; x < u + w / 2 - 0.25; ) {
      const l = q.r(0.24, 0.42),
        H = q.r(0.35, 0.7),
        a = x,
        c = vary(q, q.p(LEINEN), 0.08);
      cloth(g, (s, t) => m.at(a + s * l, v - 0.03 - t * H, o), 2, 3, () => c, m.at(a + l / 2, v, o), (s, t) => t * 0.7);
      x += l + 0.07;
    }
  }
}
// Erker mit drei Seiten. unten: Konsole, oben: Haube. Mehrere Stockwerke übereinander werden ein Standerker
export function erker(g, m, u, h, sl, r, { pc, tc, pt, rk, rc, lead, lt, stein, vorhang }, unten = true, oben = true, q = 0) {
  const w = 1.7,
    d = 0.62,
    a = 0.4,
    mk = g.mk,
    top = oben ? h - 0.42 : h + 0.02,
    fuss = unten ? sl - 0.5 : 0,
    pts = [[u - w / 2, 0], [u - w / 2 + a, d], [u + w / 2 - a, d], [u + w / 2, 0]],
    ring = (f, v) => [m.at(u + (pts[0][0] - u) * f, v, -0.05), m.at(u + (pts[3][0] - u) * f, v, -0.05), m.at(u + (pts[2][0] - u) * f, v, d * f), m.at(u + (pts[1][0] - u) * f, v, d * f)],
    // Grundriss um f verkleinert, zwischen zwei Höhen
    lage = (v0, v1, f0, f1, c) => {
      const A = ring(f0, v0),
        B = ring(f1, v1);
      g.hex8([A[0], A[1], B[1], B[0], A[3], A[2], B[2], B[3]], c);
    },
    seite = (i) => {
      const [p, z] = [pts[i], pts[i + 1]],
        L = hyp(z[0] - p[0], z[1] - p[1]),
        x = (z[0] - p[0]) / L,
        y = (z[1] - p[1]) / L;
      return { L, at: (U, v, o) => m.at(p[0] + x * U - y * o, v, p[1] + y * U + x * o) };
    },
    c = stein ? lt : tc;
  g.mk = stein ? M.stone : M.putz;
  g.same = 1;
  lage(fuss, top, 1, 1, pc);
  g.same = 0;
  g.mk = stein ? M.stone : M.wood;
  if (unten) {
    // Konsole verjüngt sich zur Wand hin
    lage(fuss - 0.12, fuss, 1.08, 1.08, c);
    lage(fuss - 0.3, fuss - 0.12, 0.72, 1, mixc(c, pc, 0.25));
    lage(fuss - 0.4, fuss - 0.3, 0.8, 0.8, c);
    lage(fuss - 0.72, fuss - 0.4, 0.22, 0.68, mixc(c, pc, 0.25));
    g.sphere(m.at(u, fuss - 0.74, 0.08), 0.08, 0.09, 0.08, pt, 0, 6, 4);
  } else lage(0, 0.14, 1.05, 1.05, c);
  lage(sl - 0.13, sl - 0.04, 1.09, 1.05, c);
  lage(top - 0.13, top, 1.03, 1.07, c);
  for (let i = 0; i < 3; i++) {
    const S = seite(i);
    g.mk = stein ? M.stone : M.wood;
    if (i === 1) for (const x of [0, S.L]) g.hx(S, x - 0.07, x + 0.07, fuss, top, -0.06, 0.05, stein ? stoneC(r, lt, 0.4) : vary(r, tc, 0.1));
    g.mk = mk;
    P.win(g, S, S.L / 2, sl + 0.02, i === 1 ? S.L - 0.24 : S.L - 0.3, Math.min(1.12, top - 0.18 - sl), r, { frame: c, lead, cols: i === 1 ? 2 : 1, vorhang });
    if (i === 1 && unten) g.bild(S, 0.1, S.L - 0.1, fuss + 0.04, sl - 0.15, 0.012, M.zier + q, pc);
  }
  if (oben) {
    // Haube in Stufen: geschweiftes Kupfer oder Ziegel wie das Hausdach
    const kupfer = r.is(0.35),
      k = kupfer ? KUPFER : rk === 'stroh' ? PAL.schindel[1] : rc,
      pr = kupfer ? [[1.16, 0], [1.0, 0.1], [0.62, 0.22], [0.5, 0.4], [0.16, 0.62], [0.02, 0.85]] : [[1.2, 0], [1.02, 0.13], [0.84, 0.26], [0.64, 0.39], [0.42, 0.52], [0.04, 0.68]];
    g.mk = kupfer ? M.box : M.tile;
    for (let i = 0; i < 5; i++) lage(top + pr[i][1] - (kupfer ? 0 : 0.035), top + pr[i + 1][1] + 0.01, pr[i][0], pr[i + 1][0] * (kupfer ? 1 : 1.03), vary(r, k, kupfer ? 0.05 : 0.14));
  }
  g.mk = mk;
}
// Eingang: Portal und Beischlag
export function tuer(g, F, c) {
  const { m, u, R, X, sd, belegt, boden, sperr, m0, porch, frei } = c,
    q = R(125),
    r0 = g.r,
    mk = g.mk,
    holz = m0 === 'holz' || m0 === 'fach',
    lt = F.lt;
  g.r = R(126);
  if (F.portal && !porch && frei(u, 2.1, 0, 2.6)) {
    const cl = () => (holz ? vary(q, X.tc, 0.1) : stoneC(q, lt, 0.4)),
      O = m0 === 'stein' ? 0.1 : 0.03,
      H = 2.3;
    g.mk = holz ? M.wood : M.stone;
    for (const e of [-1, 1]) {
      const x = u + e * 0.99;
      for (const [w, a, b, o] of [[0.14, 0, 0.3, 0.2], [0.1, 0.3, H - 0.16, 0.13], [0.14, H - 0.16, H, 0.21]]) g.hq(m, x - w, x + w, x - w, x + w, a, b, -0.02, O + o, cl(), 0, O + o, 0.012, 1);
    }
    g.hx(m, u - 1.16, u + 1.16, H, H + 0.16, -0.02, O + 0.19, cl());
    if (F.portal === 1) g.hq(m, u - 1.16, u + 1.16, u - 0.05, u + 0.05, H + 0.16, H + 0.55, -0.02, O + 0.16, cl(), 0, O + 0.1);
    else {
      g.arc(m, u, H + 0.14, 0.01, 0.42, 0, Math.PI, 7, -0.02, O + 0.1, () => (q.is(0.5) ? X.pt : cl()));
      g.arc(m, u, H + 0.14, 0.42, 0.52, 0, Math.PI, 9, -0.02, O + 0.16, cl);
    }
    g.mk = 0;
    for (const e of [-1, 1]) g.sphere(m.at(u + e * 1.05, H + 0.25, O + 0.08), 0.09, 0.1, 0.09, lt, 0, 7, 5);
  }
  // Sitzbank neben der Tür, reiche Häuser mit Wange aus Stein
  if (F.bank) {
    const x = u - sd * 1.72;
    if (x > 0.6 && x < m.L - 0.6 && !belegt(x, 0.6) && boden(x, 0.35, 0.3) && frei(x, 1, 0.1, 1)) {
      const s = holz || !F.r ? 0 : 1,
        cl = () => (s ? stoneC(q, lt, 0.5) : vary(q, PAL.wood[1], 0.12)),
        v = c.h(x, 0.35);
      g.mk = s ? M.stone : M.wood;
      g.hx(m, x - 0.5, x + 0.5, v + 0.4, v + 0.48, 0.1, 0.5, cl());
      for (const e of [-1, 1]) g.hx(m, x + e * 0.36 - 0.06, x + e * 0.36 + 0.06, v - 0.25, v + 0.41, 0.12, 0.44, cl());
      if (s) {
        const z = x - sd * 0.58,
          W = { at: (o, y, x) => m.at(z + x, y, o) };
        g.hx(W, 0.08, 0.54, v - 0.3, v + 1.05, -0.07, 0.07, cl());
        g.arc(W, 0.31, v + 1.05, 0.01, 0.23, 0, Math.PI, 5, -0.08, 0.08, cl);
        g.arc(W, 0.31, v + 0.95, 0.07, 0.13, 0, TAU, 6, -0.1, 0.1, X.pt);
      } else g.hx(m, x - 0.5, x + 0.5, v + 0.72, v + 0.82, 0.1, 0.14, cl());
      sperr(x, 1.5);
    }
  }
  g.r = r0;
  g.mk = mk;
}
// Traufe: Rinne mit Fallrohr, Schwalbennester, im Winter Eiszapfen. at(u): Höhe der Dachkante, H: Höhe der Wand
export function traufe(g, F, { m, s, L, ov, at, R, H, frei, belegt, boden, rk }) {
  const q = R(127, s),
    r0 = g.r,
    mk = g.mk,
    ok = (u) => frei(u, 0.3, H - 0.7, H - 0.3, ov + 0.1);
  g.r = R(128, s);
  g.mk = 0;
  if (F.rinne) {
    const N = Math.ceil(L / 1.1),
      p = (u, a) => m.at(u, at(u) - 0.1 + Math.sin(a) * 0.075, ov + 0.05 + Math.cos(a) * 0.075);
    for (let i = 0; i < N; i++) {
      const [a, b] = [(L * i) / N, (L * (i + 1)) / N],
        c = vary(q, F.rinne, 0.05);
      if (!ok((a + b) / 2)) continue;
      for (let j = 0; j < 4; j++) {
        const [t, z] = [Math.PI + (j * Math.PI) / 4, Math.PI + ((j + 1) * Math.PI) / 4];
        g.quad(p(a, t), p(b, t), p(b, z), p(a, z), c);
      }
    }
    // Fallrohr an einer freien Ecke
    const e = q.is(0.5) ? 0.16 : L - 0.16;
    if (F.sch[s] || q.is(0.5))
      for (const u of [e, L - e]) {
        if (!ok(u) || belegt(u, 0.35) || !boden(u, 0.25, 0.8) || !frei(u, 0.2, 0.2, H - 0.8, 0.3)) continue;
        const v = at(u) - 0.16,
          c = vary(q, F.rinne, 0.05),
          O = 0.24;
        g.tube(m.at(u, v, ov + 0.03), m.at(u, v - 0.42, O), 0.05, c, 6);
        g.tube(m.at(u, v - 0.4, O), m.at(u, 0.28, O), 0.05, c, 6);
        g.tube(m.at(u, 0.3, O), m.at(u, 0.14, O + 0.2), 0.055, c, 6);
        for (let y = 0.7; y < v - 0.6; y += 1.35) g.hx(m, u - 0.075, u + 0.075, y, y + 0.05, 0, O + 0.065, IRON);
        break;
      }
  }
  // Eiszapfen in Gruppen
  g.qk = REG.saison;
  for (let u = q.r(0.1, 0.6); u < L - 0.1; u += q.is(0.3) ? q.r(0.6, 1.3) : q.r(0.13, 0.3)) {
    if (!ok(u)) continue;
    const l = q.r(0.12, 0.3) + (q.is(0.2) ? 0.22 : 0),
      b = 0.018 + l * 0.05,
      v = at(u) - (rk === 'stroh' ? 0.12 : 0.04),
      o = ov + (F.rinne ? 0.1 : -0.02),
      P3 = [0, 1, 2].map((i) => m.at(u + Math.cos(i * 2.1) * b, v, o + Math.sin(i * 2.1) * b)),
      t = m.at(u, v - l, o),
      w = q() * 0.98;
    g.piv = m.at(u, v, o);
    for (let i = 0; i < 3; i++) g.quad(P3[i], P3[(i + 1) % 3], t, t, EIS, 0, null, w);
    g.piv = null;
  }
  g.qk = 0;
  // Schwalbennester unter dem Dach
  if (q.is(0.4)) {
    const u = q.r(0.6, L - 0.6),
      v = H - 0.22;
    for (let i = 0; i < 1 + q.i(3); i++) {
      const x = u + i * 0.27;
      if (x > L - 0.3 || !frei(x, 0.3, v - 0.3, v, 0.3)) break;
      const o = vorn(m, x, v - 0.07, 0.19);
      g.sphere(m.at(x, v - 0.12, 0.1), 0.11, 0.1, 0.11, vary(q, NEST, 0.12), 0, 7, 5);
      g.sphere(o.p(0, 0, 0), 0.035, 0.028, 0.035, [0.01, 0.008, 0.006], 0, 5, 3);
      (g.out.nest ??= []).push([o.x, o.y, o.z, o.r]);
    }
  }
  g.r = r0;
  g.mk = mk;
}
// Auf der Baustelle kommt der Schmuck zuletzt, Gesimse und Sockel wachsen mit der Mauer
nische = phase(nische, 2);
luke = phase(luke, 2);
anker = phase(anker, 2);
spalier = phase(spalier, 2);
sonnenuhr = phase(sonnenuhr, 2);
leiter = phase(leiter, 2);
decke = phase(decke, 2);
auf = phase(auf, 2);
gestell = phase(gestell, 2);
tuer = phase(tuer, 1);
traufe = phase(traufe, 2);
