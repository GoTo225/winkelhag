// Tiefe und Schmuck der Hauswände: Gesimse, Sockel, Stürze, Erker, Nischen, Knaggen, Anker, Portale, Rinnen, Ranken, Eiszapfen.
// Jedes Haus bekommt aus Zufallszahl, Größe und Werkstoff einen Stand (0 schlicht, 1 bürgerlich, 2 reich), der alle Teile bestimmt.
// Alles sitzt auf der fertigen Wand aus house.js und hat eigenen Zufall, die Wand selbst bleibt, wie sie ist.
import { Frame, K, M, REG, TEILWERK, phase } from './geo.js';
import { hex, vary, rng, lerp, clamp, TAU, mixc, hyp } from './util.js';
import * as P from './parts.js';
import { cloth } from './build2.js';
const { PAL, IRON, stoneC, FLOWERS, LEAF } = P;
const EIS = hex(0xcfe4f2),
  KUPFER = hex(0x5f9484),
  KUPFERBRAUN = hex(0x7a4c34),
  BLEI = hex(0x5c6266),
  NEST = hex(0x7a6148),
  SEIL = hex(0xbfa878),
  LEINEN = [hex(0xeee6d2), hex(0xe5dcc4), hex(0xc9d3d8), hex(0xb8574a), hex(0x4f6f86)];
// Stand und Vorlieben des Hauses, einmal je Haus
export function stand(X, n, R, barn, schlicht) {
  const q = R(120),
    w = q() + (n > 2 ? 0.2 : n < 2 ? -0.28 : 0) + ({ stein: 0.08, holz: -0.22 }[X.mat] || 0),
    r = barn ? 0 : w < 0.3 ? 0 : w < 0.74 || schlicht ? 1 : 2;
  return {
    r,
    sockel: q.p([0.5, 0.62, 0.74]),
    prof: q.i(3), // Profil der Gesimse
    sturz: q.i(4), // 0 Keilsteine, 1 Verdachung, 2 beides im Wechsel, 3 ruhig
    anker: q.i(2),
    eisen: q.is(0.5),
    knagge: q.i(3),
    rose: r > 0 && !X.inf && !X.orn && q.is(r > 1 ? 0.7 : 0.4), // Fächerrosetten unter den Fenstern
    ark: r > 1 && q.is(0.5), // Blendbögen im Erdgeschoss
    lisene: r > 1 && X.mat === 'putz' && q.is(0.6),
    vorhang: q.is(0.7) ? vary(q, q.p(LEINEN), 0.08) : null,
    rinne: r > 0 && X.rk !== 'stroh' && q.is(0.5) ? q.p([BLEI, KUPFERBRAUN, X.tc]) : null,
    ranke: q.p([0, 0, 1, 2, 3]), // Rosen, Wein, Waldrebe
    luke: n > 1 && X.mat !== 'putz' && q.is(0.28),
    nische: r > 0 && q.is(r > 1 ? 0.75 : 0.35),
    uhr: X.mat === 'putz' && q.is(0.3),
    waesche: q.is(0.3),
    bank: q.is(r ? 0.6 : 0.3),
    portal: r > 1 ? 1 + q.i(2) : 0,
    lt: mixc(X.sc, PAL.plaster[3], 0.36),
    mot: null, // das eine große Motiv, siehe motiv()
    weg: [], // Abstand jeder Seite zum nächsten Weg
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
    if (F.luke && !F.hat.luke && k === n - 1 && k && m0 !== 'fach' && !(F.mot?.s === s && F.mot.art !== 'turm') && b.w > 1.3 && frei(b.u, 1, 1.2, 2.6, 1.2)) {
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
// Steht am Ende e der Wand s ein Nachbar? Dort bleibt ein Streifen für die Fuge frei, siehe fuge.js
const RAND = 0.36;
export const nachbar = (PL, s, e) => [...PL.rel, ...PL.close].some((r) => r.s === [[1, 0], [2, 3], [0, 1], [3, 2]][s][e]);
// Reihenfolge der Vorlieben, nur aus Haus und Zufallszahl
function wunsch(F, X, q) {
  const W = [
    { kleb: 4, zwerch: 3, laube: 0.6, erker: 0.8 },
    { erker: 4, laube: 1.8, kleb: 2.4, zwerch: 3, turm: X.mat === 'stein' ? 2 : 1 },
    { erker: 4, laube: 2, turm: 4, zwerch: 1.4 },
  ][F.r];
  return Object.entries(W)
    .map(([a, w]) => [a, q() ** (1 / w)])
    .sort((a, b) => b[1] - a[1]);
}
// Das eine große Motiv des Hauses. Geprüft wird vor dem Bau, damit Fenster und Schmuck Platz lassen.
// turm: Treppenturm vom Boden bis über die Traufe, laube: Galerie auf Pfosten oder Bogengang, erker: Standerker, reich mit Turmhelm,
// kleb: Dach über dem Erdgeschoss, zwerch: Giebel, der die Traufe durchbricht
export function motiv(F, { X, n, R, S0, PL, ctx, um, door, avoid, dach }) {
  const q = R(131),
    // in engen Gassen bleibt vor dem Motiv noch Luft bis zum Haus gegenüber
    weit = (s, us, o) => us.every((u) => [1, lv.at(-1).y + 1].every((v) => !ctx.hit(...S0[s].at(u, v, o)))),
    lv = PL.lv,
    J0 = (k) => lv[k].hw - PL.L / 2, // Auskragung in Stockwerk k
    frei = (s, us, w, v0, v1, o) => us.every((u) => [v0, (v0 + v1) / 2, v1 - 0.4].every((v) => [0.4, o].every((e) => um[s].frei(u, w, v, v + 0.4, e)))),
    boden = (s, us, o, t = 0.45) => us.every((u) => um[s].boden(u, o, t) && !um[s].belegt(u, 0.2) && ctx.free(...[S0[s].at(u, 0, o)].flatMap((p) => [p[0], p[2]]), 0)),
    G = {
      turm(s) {
        const L = S0[s].L;
        if (n < 2 || L < 4.2) return;
        for (const u of q.is(0.5) ? [1.2, L - 1.2, L / 2] : [L - 1.2, 1.2, L / 2]) {
          if (door?.s === s && Math.abs(door.u - u) < 2) continue;
          if (!weit(s, [u - 0.8, u + 0.8], 3) || !frei(s, [u - 0.9, u, u + 0.9], 0.3, 0.3, PL.eave + 1, 1.35 + J0(n - 1) * 0.4) || !boden(s, [u - 0.8, u, u + 0.8], 1.3, 0.8) || !boden(s, [u - 1, u, u + 1], 0.6, 0.8)) continue;
          avoid.push({ s, u, w: 2.3 });
          return { u, w: 2.3, k0: 0 };
        }
      },
      laube(s) {
        const L = S0[s].L;
        if (n < 2 || L < 3.6 || X.mat === 'holz') return;
        const D = 1.05,
          j = J0(1),
          ok = (u) => weit(s, [u], D + j + 1.7) && frei(s, [u], 0.3, lv[1].y - 0.5, lv[1].y + 2.1, D + j);
        // Ragt am Ende der Nachbar vor, hört die Laube davor auf
        let [a, b] = [nachbar(PL, s, 0) ? RAND : 0, L - (nachbar(PL, s, 1) ? RAND : 0)];
        while (a < 1.3 && !ok(a + 0.25)) a += 0.3;
        while (b > L - 1.3 && !ok(b - 0.25)) b -= 0.3;
        if (b - a < 3) return;
        const us = [0.25, (b - a) * 0.3, (b - a) * 0.5, (b - a) * 0.7, b - a - 0.25].map((u) => u + a);
        if (!us.every(ok)) return;
        const po = us.every((u) => um[s].boden(u, D + j - 0.1, 0.6) && ctx.free(...[S0[s].at(u, 0, D + j)].flatMap((p) => [p[0], p[2]]), 0.35));
        return { a, b, D: po ? D : 0.8, po, k0: 1, stein: po && X.gm === 'stein' && X.mat !== 'fach' };
      },
      erker(s) {
        const L = S0[s].L,
          k0 = n > 2 && (F.r > 1 || q.is(0.5)) ? (X.mid ? 2 : 1) : n - 1;
        if (n < 2 || L < 3.2) return;
        const nb = Math.max(1, Math.round(L / (X.mat === 'fach' ? 1.55 : 1.9))),
          i0 = q.i(nb);
        for (let j = 0; j < nb; j++) {
          const i = (i0 + j) % nb,
            u = ((i + 0.5) * L) / nb;
          if (u < 1.02 || u > L - 1.02 || (k0 === 1 && door?.s === s && Math.abs(door.u - u) < 1.1 && lv[1].y < 2.7)) continue;
          if (!weit(s, [u], 2.2 + J0(n - 1)) || !frei(s, [u - 0.9, u, u + 0.9], 0.2, lv[k0].y, PL.eave, 1 + J0(n - 1))) continue;
          return { i, u, w: 2, k0, hoch: F.r > 1 || (F.r === 1 && q.is(0.3)), o: q.i(6) };
        }
      },
      kleb(s) {
        const L = S0[s].L,
          us = [0.3, L * 0.5, L - 0.3];
        if (n < 2 || X.jet || !frei(s, us, 0.3, lv[0].h - 0.4, lv[0].h + 0.3, 0.9)) return;
        return { k0: 0 };
      },
      zwerch(s) {
        // Neben einem bündigen Haus gleicher Traufe sitzt schon die Gaube auf der Fuge
        if (PL.close.some((c) => c.s >= 0 && c.s < 2 && !c.O.box && Math.abs(c.O.y0 + c.O.eave - PL.y0 - PL.eave) <= 0.75)) return;
        const u = S0[s].L / 2;
        if (s % 2 || !dach || PL.H < 2.9 || PL.hw < 2.1 || !frei(s, [u - 1, u, u + 1], 0.3, PL.eave - 0.4, PL.eave + 1, 0.7)) return;
        return { k0: 9 };
      },
    },
    // Nachbarn haben verschiedene Klassen (join.js), damit zwei gleiche Motive nie nebeneinander stehen
    klasse = [['erker'], ['laube', 'zwerch'], ['turm', 'kleb']],
    alle = wunsch(F, X, q),
    nur = (l) => alle.filter(([a]) => l.some((k) => klasse[k].includes(a))),
    kand = PL.naht?.length ? [...nur([PL.kl]), ...nur([0, 1, 2].filter((k) => k !== PL.kl && !PL.naht.some((O) => O.kl === k)))] : alle;
  // Zuerst die Seite zur Straße, dann die Türseite, dann der Rest
  const S = [0, 1, 2, 3].filter((s) => F.sch[s]).sort((a, b) => F.weg[a] - F.weg[b] || (b === door?.s) - (a === door?.s));
  for (const s of S)
    for (const [art] of kand) {
      const o = G[art](s);
      if (o) return (F.mot = { art, s, ...o });
    }
}
// Treppenturm, steht vor der Wand, die Fenster steigen mit der Treppe
export function turm(g, m, F, c) {
  const { X, H, R, lead, tief, rc, rk } = c,
    q = R(132),
    r0 = g.r,
    mk = g.mk,
    st = X.gm === 'stein' || X.mat === 'stein',
    zi = X.st > 2 && X.mat === 'stein',
    p = m.at(F.mot.u, 0, 0.28),
    n = m.at(F.mot.u, 0, 1.28),
    A = Math.atan2(n[0] - p[0], n[2] - p[2]),
    f = new Frame(p[0], p[1], p[2], A),
    r = 1.05,
    U = TAU * r,
    T = { L: U, round: 1, at: (u, v, o) => f.p(Math.sin(u / r) * (r + o), v, Math.cos(u / r) * (r + o)) },
    top = H + q.r(0.75, 1.3),
    fr = mixc(X.sc, PAL.plaster[3], 0.3),
    ops = [];
  g.r = R(133);
  const N = Math.max(3, Math.round(top / 1.45));
  for (let i = 0; i < N; i++) ops.push({ u: ((((i % 3) - 1) * 0.62 * r + U) % U) || 0.001, v: 0.95 + ((top - 2.1) * i) / (N - 1), w: 0.44, h: 0.85 });
  g.same = 0;
  if (X.mat === 'stein' && !zi) P.mauer(g, T, U, 0, top, [], X.sc, q, { st: X.st, seg: 0.5, bc: X.bc });
  else P.plaster(g, T, U, 0, top, [], zi ? X.bc : X.mat === 'stein' ? X.sc : X.pc, q, 0.42, 0.2, X.sc, zi ? 0 : 0.7, zi ? M.verband : M.putz);
  const ring = (v, h, o, c) => {
    g.mk = M.stone;
    for (let i = 0; i < 14; i++) g.hq(T, (U * i) / 14, (U * (i + 1)) / 14, (U * i) / 14, (U * (i + 1)) / 14, v, v + h, -0.05, o, stoneC(q, c, 0.5), 0, o * 0.8, 0.008, 1);
    g.mk = mk;
  };
  ring(-tief, tief + 0.34, 0.17, X.sc);
  ring(0.34, 0.12, 0.2, fr);
  for (let v = 2.75; v < top - 0.9; v += 2.6) ring(v, 0.13, 0.14, fr);
  ring(top - 0.2, 0.2, 0.2, fr);
  for (const o of ops) P.win(g, T, o.u, o.v, o.w, o.h, q, { kind: X.mat === 'fach' ? 'rect' : 'arch', frame: X.mat === 'fach' ? X.tc : fr, lead });
  if (X.mat === 'fach') {
    g.mk = M.wood;
    for (let i = 0; i < 8; i++) {
      const u = ((i + 0.5) / 8) * U;
      g.hx(T, u - 0.08, u + 0.08, 2.8, top - 0.1, -0.02, X.to, vary(q, X.tc, 0.1));
      if (i % 2) g.beam(T, u, 3, u + U / 8, 4.2, 0.13, -0.02, X.to - 0.02, vary(q, X.tc, 0.1));
    }
    g.mk = mk;
  }
  P.coneRoof(g, f, top, r + 0.36, q.r(2.5, 3.3), rk === 'stroh' ? 'schindel' : rk, rk === 'stroh' ? PAL.schindel[1] : rc, q, { flag: q.is(0.5) ? X.pt : null });
  g.r = r0;
  g.mk = mk;
}
// Laube: Galerie vor dem ersten Stock. m: Wand dieses Stockwerks, tief: so weit reichen die Pfosten hinab
export function laube(g, m, F, { X, R, h, y, jet, h0, ops, q = R(134), rk, rc, door, dach }) {
  const { D, po, stein } = F.mot,
    L = m.L,
    r0 = g.r,
    mk = g.mk,
    c = () => vary(q, X.tc, 0.12),
    N = Math.max(2, Math.round(L / 1.75)),
    P0 = [...Array(N + 1)].map((_, i) => clamp((L * i) / N, 0.1, L - 0.1)),
    lt = F.lt,
    s = () => stoneC(q, lt, 0.5);
  g.r = R(135);
  // Pfosten weichen der Tür aus
  if (door !== null) P0.forEach((u, i) => i && i < N && Math.abs(u - door) < 0.8 && (P0[i] = door + (u < door ? -0.85 : 0.85)));
  if (stein) {
    // Bogengang aus Stein, darauf eine offene Terrasse
    g.mk = M.stone;
    const sp = (i) => (P0[i + 1] - P0[i]) / 2 - 0.17;
    P0.forEach((u, i) => {
      const a = i ? u - 0.17 : u - 0.1,
        b = i < N ? u + 0.17 : u + 0.1;
      for (let v = -y - 0.9, j = 0; v < -0.75; v += 0.42, j++) g.brick(m, a, b, v, Math.min(-0.72, v + 0.41), D - 0.36, D, j < 3 ? stoneC(q, X.sc, 0.7) : s());
      g.hq(m, a - 0.05, b + 0.05, a - 0.05, b + 0.05, h0(u), h0(u) + 0.34, D - 0.42, D + 0.07, s(), 0, D + 0.03, 0.01);
      g.hx(m, a - 0.05, b + 0.05, -0.86, -0.72, D - 0.41, D + 0.06, s());
    });
    for (let i = 0; i < N; i++) {
      const [u, r] = [(P0[i] + P0[i + 1]) / 2, sp(i)],
        fl = Math.min(1, 0.5 / r); // gedrückter Bogen
      for (let j = 0; j < 9; j++) {
        const e = (t) => [u + Math.cos(t) * r, -0.74 + Math.sin(t) * r * fl],
          [A, B] = [e((Math.PI * j) / 9), e((Math.PI * (j + 1)) / 9)];
        g.hex8([m.at(B[0], B[1], D - 0.34), m.at(A[0], A[1], D - 0.34), m.at(A[0], -0.02, D - 0.34), m.at(B[0], -0.02, D - 0.34), m.at(B[0], B[1], D - 0.02), m.at(A[0], A[1], D - 0.02), m.at(A[0], -0.02, D - 0.02), m.at(B[0], -0.02, D - 0.02)], s());
      }
    }
    g.hx(m, 0, L, -0.06, 0.06, -0.05, D + 0.12, s());
    for (let i = 0, n = Math.round(L / 0.27); i <= n; i++) {
      const u = lerp(0.1, L - 0.1, i / n);
      g.hq(m, u - 0.05, u + 0.05, u - 0.07, u + 0.07, 0.06, 0.4, D - 0.16, D - 0.04, s(), 0, D - 0.02);
      g.hq(m, u - 0.07, u + 0.07, u - 0.045, u + 0.045, 0.4, 0.72, D - 0.18, D - 0.02, s(), 0, D - 0.04);
    }
    g.hx(m, -0.02, L + 0.02, 0.72, 0.86, D - 0.22, D + 0.06, s());
    for (const u of [0.1, L - 0.1]) {
      g.hx(m, u - 0.12, u + 0.12, 0.06, 0.98, D - 0.24, D + 0.04, s());
      g.sphere(m.at(u, 1.09, D - 0.1), 0.13, 0.13, 0.13, lt, 0, 8, 6);
      for (let o = 0.15; o < D - 0.2; o += 0.27) g.hx(m, u - 0.05, u + 0.05, 0.06, 0.72, o - 0.05, o + 0.05, s());
      g.hx(m, u - 0.1, u + 0.1, 0.72, 0.86, 0, D, s());
    }
  } else {
    g.mk = M.wood;
    const ho = h - (dach ? 0.98 : 0.62), // Unterkante des Dachs vorn
      f = D - 0.13;
    for (let i = 0, n = Math.round(L / 0.6); i <= n; i++) {
      const u = lerp(0.12, L - 0.12, i / n);
      g.hx(m, u - 0.065, u + 0.065, -0.2, -0.02, -0.1, D + 0.05, c());
    }
    for (let i = 0; i < 4; i++) g.hx(m, 0, L, -0.02, 0.05 + q() * 0.012, (D * i) / 4 + 0.006, (D * (i + 1)) / 4 - 0.006, vary(q, PAL.wood[1], 0.12));
    g.hx(m, 0, L, -0.16, 0.0, D - 0.05, D + 0.03, c());
    P0.forEach((u, i) => {
      if (po) {
        g.hx(m, u - 0.085, u + 0.085, h0(u) + 0.2, -0.2, f - 0.085, f + 0.085, c());
        g.mk = M.stone;
        g.hq(m, u - 0.16, u + 0.16, u - 0.12, u + 0.12, h0(u) - 0.5, h0(u) + 0.22, f - 0.15, f + 0.17, stoneC(q, X.sc, 0.5), 0, f + 0.13);
        g.mk = M.wood;
        for (const e of [-1, 1]) if ((e < 0 ? i : i < N) && Math.abs(P0[i + e] - u) > 0.9) g.beam(m, u + e * 0.04, -0.75, u + e * 0.48, -0.17, 0.11, f - 0.05, f + 0.05, c());
      } else {
        // Knaggen bis an die Wand darunter
        const W = { at: (o, v, x) => m.at(u + x, v, o) };
        g.beam(W, -jet - 0.02, -0.95, D - 0.12, -0.17, 0.14, -0.07, 0.07, c());
        g.hx(m, u - 0.075, u + 0.075, -1.05, -0.1, -jet - 0.03, -jet + 0.1, c());
      }
      g.hx(m, u - 0.065, u + 0.065, 0.02, ho + 0.02, f - 0.065, f + 0.065, c());
      for (const e of [-1, 1]) if (e < 0 ? i : i < N) g.beam(m, u + e * 0.03, ho - 0.42, u + e * 0.36, ho - 0.06, 0.09, f - 0.04, f + 0.04, c());
    });
    for (const [a, b] of [[0.16, 0.24], [0.88, 0.98]]) g.hx(m, 0.05, L - 0.05, a, b, f - 0.05, f + 0.05, c());
    // Brüstung: Stäbe, Bretter mit Ausschnitt oder Kreuze
    const art = q.i(3);
    for (let i = 0; i < N; i++) {
      const [a, b] = [P0[i] + 0.07, P0[i + 1] - 0.07];
      if (art === 2) {
        g.beam(m, a, 0.24, b, 0.88, 0.08, f - 0.03, f + 0.03, c());
        g.beam(m, a, 0.88, b, 0.24, 0.08, f - 0.032, f + 0.028, c());
      } else
        for (let j = 0, n = Math.max(3, Math.round((b - a) / (art ? 0.19 : 0.24))); j < n; j++) {
          const u = lerp(a, b, (j + 0.5) / n),
            w = art ? 0.078 : 0.032;
          g.hq(m, u - w, u + w, u - w * (art ? 0.75 : 1), u + w * (art ? 0.75 : 1), 0.22, 0.9, f - 0.02, f + 0.02, art ? vary(q, mixc(X.pt, X.tc, 0.35), 0.1) : c());
        }
    }
    for (const u of [0.06, L - 0.06]) for (const v of [0.2, 0.93]) g.hx(m, u - 0.035, u + 0.035, v - 0.04, v + 0.04, 0, f, c());
    // Pultdach
    g.hx(m, 0, L, ho, ho + 0.12, f - 0.07, f + 0.07, c());
    pult(g, m, -0.12, L + 0.12, ho + 0.02, h - (dach ? 0.5 : 0.12), D + 0.24, q, rk, rc, X);
    // Blumenkästen und Wäsche
    for (let i = 0; i < N; i++) if (q.is(0.5)) kasten(g, m, (P0[i] + P0[i + 1]) / 2, 0.98, f + 0.1, Math.min(1, P0[i + 1] - P0[i] - 0.4), q);
  }
  g.r = r0;
  g.mk = mk;
}
// Pultdach an der Wand: außen Höhe v0 bei o, an der Wand v1
function pult(g, m, a, b, v0, v1, o, q, rk, rc, X) {
  const mk = g.mk,
    S = hyp(o, v1 - v0),
    s = (v1 - v0) / S,
    c = o / S,
    k = rk === 'stroh' ? 'schindel' : rk;
  P.tiles(g, { at: (u, v, w) => m.at(a + u, v0 + v * s + w * c, o - v * c + w * s) }, S, () => [0, b - a], k, rk === 'stroh' ? PAL.schindel[1] : rc, q);
  g.mk = M.wood;
  for (const u of [a + 0.05, b - 0.05]) g.beam({ at: (x, v, w) => m.at(u + w, v, x) }, o - 0.03, v0 - 0.03, 0, v1 - 0.04, 0.1, -0.035, 0.035, X.tc);
  for (let i = 1, n = Math.round((b - a) / 0.8); i < n; i++) {
    const u = lerp(a, b, i / n);
    g.beam({ at: (x, v, w) => m.at(u + w, v, x) }, o - 0.05, v0 - 0.05, 0, v1 - 0.06, 0.08, -0.035, 0.035, X.tc);
  }
  g.mk = mk;
}
// Blumenkasten am Geländer
function kasten(g, m, u, v, o, w, q) {
  if (w < 0.4) return;
  const mk = g.mk,
    a = m.at(0, 0, 0),
    b = m.at(0, 0, 1),
    n = [b[0] - a[0], 0.6, b[2] - a[2]],
    c = q.p(FLOWERS);
  g.mk = M.wood;
  g.hx(m, u - w / 2, u + w / 2, v - 0.2, v - 0.02, o - 0.05, o + 0.12, PAL.wood[1]);
  g.mk = 0;
  for (let i = 0, N = Math.round(w * 14); i < N; i++) blatt(g, m.at(u + q.r(-0.5, 0.5) * w, v + q.r(-0.12, 0.12), o + q.r(0, 0.2)), 0.16, n, vary(q, LEAF, 0.2), K.leaf, q(), 0, q);
  for (let i = 0, N = Math.round(w * 11); i < N; i++) blatt(g, m.at(u + q.r(-0.5, 0.5) * w, v + q.r(-0.1, 0.16), o + q.r(0.05, 0.24)), 0.12, n, vary(q, c, 0.12), K.cloth, q(), REG.saison, q);
  g.mk = mk;
}
// Klebdach zwischen Erdgeschoss und erstem Stock
export function kleb(g, m, h, F, { X, R, rk, rc, rand }) {
  const q = R(136),
    mk = g.mk,
    r0 = g.r,
    a = rand[0] ? RAND : -0.25,
    b = m.L + (rand[1] ? -RAND : 0.25);
  g.r = R(137);
  pult(g, m, a, b, h - 0.18, h + 0.42, 0.92, q, rk, rc, X);
  g.mk = M.wood;
  g.hx(m, a, b, h + 0.38, h + 0.48, -0.02, 0.12, X.tc);
  for (let i = 0, n = Math.round(m.L / 1.6); i <= n; i++) {
    const u = lerp(Math.max(a, 0) + 0.15, Math.min(b, m.L) - 0.15, i / n),
      W = { at: (o, v, x) => m.at(u + x, v, o) };
    g.beam(W, 0, h - 0.95, 0.68, h - 0.16, 0.11, -0.055, 0.055, vary(q, X.tc, 0.1));
    g.hx(m, u - 0.06, u + 0.06, h - 1.02, h - 0.1, -0.02, X.to + 0.02, vary(q, X.tc, 0.1));
  }
  g.r = r0;
  g.mk = mk;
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
  const FE = ops.filter((o) => o.fe),
    // Fensterpaare tragen einen gemeinsamen Sturz
    paar = (o) => FE.find((p) => p !== o && p.w < 0.5 && o.w < 0.5 && Math.abs(p.u - o.u) < 0.9);
  FE.forEach((o0, i) => {
    let o = o0;
    const p = paar(o);
    if (p && p.u < o.u) return;
    if (p) o = { ...o, u: (o.u + p.u) / 2, w: p.u - o.u + p.w, kiste: o.kiste || p.kiste };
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
    if (k && schau && !o.kiste && q.is(0.1)) {
      decke(g, m, o, q);
      o0.voll = 1;
      if (p) p.voll = 1;
    }
    else if (!o.kiste && q.is(0.15)) {
      auf(g, m, o0, q, F.hat);
      o0.voll = 1;
    }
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
      const wt = g.wt;
      g.wt = TEILWERK.haut;
      g.brick(m, u - w / 2, u + w / 2, v, v + z, -0.02, ziegel ? q.r(0.035, 0.07) : stein ? q.r(0.12, 0.17) : q.r(0.03, 0.05), ziegel ? vary(q, X.bc, 0.24) : stoneC(q, X.sc, 1));
      g.wt = wt;
    }
  }
  // Maueranker: eine ruhige Reihe in Höhe der Balkenlage
  if ((stein || glatt) && schau && !jet && F.eisen && k === n - 2 && !F.lisene) {
    let u = 0;
    const O = ziegel || glatt ? 0.012 : 0.1,
      B = Z.map((o) => ({ ...o, w: o.w + (o.la ? o.w : 0.3) }));
    const l = bays.slice(0, -1).map((b) => (u += b.w)).filter((u) => leer(B, L, u, 0.36, h - 0.85, h - 0.25));
    if (l.length > 1) for (const u of l) anker(g, m, u, h - 0.56, O, F.anker);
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
    } else if (k && schau && glatt && !F.hat.uhr && b.w > 1.3) {
      // ein ruhiges Zeichen je Haus: große Sonnenuhr oder blindes Fenster
      F.hat.uhr = 1;
      F.uhr ? sonnenuhr(g, m, b.u, h * 0.55, q, X, c.ctx?.werk) : blende(g, m, b.u, q, X, lt);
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
            g.hq(m, x - 0.017, x + 0.017, x - 0.017, x + 0.017, y - 0.017, y + 0.017, X.to, X.to + 0.045, c2[0], 0, X.to + 0.045, 0, 1);
          }
    if (F.rose && f && !f.kiste && !(dr && Math.abs(dr.u - b.u) < 1.1)) {
      const si = b.sill - 0.09 - w * 0.5,
        c = (u + e) / 2,
        R = Math.min(b.w / 2 - w * 0.6, si - w * 0.95),
        N = 7;
      for (let j = 0; j < N; j++) g.arc(m, c, w * 0.95, R * 0.24, R * (j % 2 ? 1 : 0.92), (Math.PI * (j + 0.06)) / N, (Math.PI * (j + 0.94)) / N, 1, -0.02, X.to + (j % 2 ? 0.02 : 0), vary(q, c2[j % 2], 0.08));
      g.arc(m, c, w * 0.95, 0.01, R * 0.22, 0, Math.PI, 3, -0.02, X.to + 0.045, X.pt);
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
  if (art) {
    B(-0.2, -0.25, 0.2, 0.25, 0.06);
    B(0.2, -0.25, -0.2, 0.25, 0.06);
  } else {
    B(0, -0.32, 0, 0.32, 0.07);
    for (const y of [-0.32, 0.32]) B(-0.09, y, 0.09, y, 0.06);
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
// Blindes Fenster: flache Nische mit Gewände und gemaltem Feld
function blende(g, m, u, q, X, lt) {
  const mk = g.mk,
    c = () => stoneC(q, lt, 0.4),
    [a, b, v, w] = [u - 0.42, u + 0.42, 0.8, 1.95];
  g.mk = M.stone;
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) g.brick(m, e < 0 ? a - (i % 2 ? 0.16 : 0.26) : b, e < 0 ? a : b + (i % 2 ? 0.16 : 0.26), lerp(v, w, i / 4), lerp(v, w, (i + 1) / 4), -0.02, 0.12, c());
  g.brick(m, a - 0.26, b + 0.26, w, w + 0.2, -0.02, 0.16, c());
  g.brick(m, a - 0.24, b + 0.24, v - 0.14, v, -0.02, 0.2, c());
  g.mk = M.wood;
  const p = vary(q, X.pt, 0.1);
  for (let i = 0; i < 4; i++) g.hx(m, lerp(a, b, i / 4) + 0.006, lerp(a, b, (i + 1) / 4) - 0.006, v, w, -0.02, 0.03 + q() * 0.01, vary(q, p, 0.1));
  for (const y of [v + 0.2, w - 0.3]) g.hx(m, a + 0.03, b - 0.03, y, y + 0.1, 0.03, 0.06, p.map((x) => x * 0.7));
  g.mk = mk;
}
// werk: an der Krämerbrücke geht ein Uhrwerk, sonst wandert der Schatten über die untere Hälfte
function sonnenuhr(g, m, u, v, q, X, werk) {
  const c = mixc(PAL.plaster[3], X.pc, 0.2),
    d = mixc(X.pt, IRON, 0.3),
    mk = g.mk;
  g.mk = M.stone;
  g.arc(m, u, v, 0.43, 0.52, 0, TAU, 14, -0.02, 0.05, () => vary(q, mixc(X.sc, c, 0.4), 0.08));
  g.mk = 0;
  g.arc(m, u, v, 0.01, 0.43, 0, TAU, 12, -0.02, 0.02, c);
  for (let i = 0; i < (werk ? 12 : 7); i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    g.beam(m, u + Math.cos(a) * 0.2, v + Math.sin(a) * 0.2, u + Math.cos(a) * 0.38, v + Math.sin(a) * 0.38, 0.025, 0, 0.03, d);
  }
  if (werk) for (const [a, l, w] of [[q() * TAU, 0.33, 0.028], [q() * TAU, 0.22, 0.042]]) g.beam(m, u - Math.cos(a) * 0.05, v - Math.sin(a) * 0.05, u + Math.cos(a) * l, v + Math.sin(a) * l, w, 0.02, 0.05, IRON);
  else g.tube(m.at(u, v + 0.22, 0.02), m.at(u, v - 0.1, 0.32), 0.014, IRON, 4);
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
function auf(g, m, o, q, hat) {
  const mk = g.mk,
    t = hat.katze ? q() * 0.8 : q(), // höchstens eine Katze je Haus
    f = vorn(m, o.u + q.r(-0.25, 0.25) * o.w, o.v + 0.012, 0.1);
  g.mk = 0;
  if (t < 0.5) {
    const N = [f.s, 0.6, f.c],
      b = q.p(FLOWERS);
    g.cyl(f, 0, 0, 0, 0.055, 0.08, 0.13, 7, vary(q, PAL.ziegel[q.i(3)], 0.12));
    for (let i = 0; i < 9; i++) blatt(g, f.p(q.r(-0.09, 0.09), 0.16 + q() * 0.14, q.r(-0.05, 0.08)), 0.12, N, vary(q, LEAF, 0.2), K.leaf, q(), 0, q);
    for (let i = 0; i < 4; i++) blatt(g, f.p(q.r(-0.09, 0.09), 0.24 + q() * 0.1, q.r(0, 0.09)), 0.1, N, b, K.cloth, q(), REG.saison, q);
  } else if (t < 0.8) {
    const c = vary(q, q.p([hex(0x8a7a64), hex(0x4f6f86), hex(0x9a5a3a)]), 0.1);
    g.cyl(f, 0, 0, 0, 0.05, 0.085, 0.09, 7, c);
    g.cyl(f, 0, 0.09, 0, 0.085, 0.045, 0.1, 7, c);
    g.cyl(f, 0, 0.19, 0, 0.045, 0.055, 0.04, 7, c);
  } else {
    hat.katze = 1;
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
export function erker(g, m, u, h, sl, r, { pc, tc, pt, rk, rc, lead, lt, stein, vorhang, bc, hoch }, unten = true, oben = true, q = 0) {
  const w = 1.95,
    d = 0.85,
    a = 0.4,
    mk = g.mk,
    top = oben ? h + (hoch ? 0.95 : -0.42) : h + 0.02,
    wand = bc ? M.verband : stein ? M.stone : M.putz,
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
  g.mk = wand;
  g.same = 1;
  lage(fuss, top, 1, 1, bc || pc);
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
  if (oben && hoch) lage(h - 0.32, h - 0.2, 1.05, 1.05, c);
  for (let i = 0; i < 3; i++) {
    const S = seite(i);
    g.mk = stein ? M.stone : M.wood;
    if (i === 1) for (const x of [0, S.L]) g.hx(S, x - 0.07, x + 0.07, fuss, top, -0.06, 0.05, stein ? stoneC(r, lt, 0.4) : vary(r, tc, 0.1));
    g.mk = mk;
    P.win(g, S, S.L / 2, sl + 0.02, i === 1 ? S.L - 0.24 : S.L - 0.3, Math.min(1.12, h - 0.42 - 0.18 - sl), r, { frame: c, lead, cols: i === 1 ? 2 : 1, vorhang });
    if (i === 1 && unten) g.bild(S, 0.1, S.L - 0.1, fuss + 0.04, sl - 0.15, 0.012, M.zier + q, pc);
  }
  if (oben) {
    // Haube in Stufen: geschweiftes Kupfer oder Ziegel wie das Hausdach
    const kupfer = r.is(0.35),
      k = kupfer ? KUPFER : rk === 'stroh' ? PAL.schindel[1] : rc,
      H = hoch ? 2.5 : 1,
      pr = kupfer ? [[1.16, 0], [1.0, 0.1], [0.62, 0.22], [0.5, 0.4], [0.16, 0.62], [0.02, 0.85]] : [[1.2, 0], [1.02, 0.13], [0.84, 0.26], [0.64, 0.39], [0.42, 0.52], [0.04, 0.68]],
      N = hoch ? 9 : 5,
      an = (t) => {
        const x = t * 5,
          i = Math.min(4, x | 0);
        return [lerp(pr[i][0], pr[i + 1][0], x - i), lerp(pr[i][1], pr[i + 1][1], x - i) * H];
      };
    // Ein Turmhelm steht frei, seine Spitze liegt über der Mitte des Erkers statt an der Wand
    const helm = (v0, v1, f0, f1, c) => {
      if (!hoch) return lage(v0, v1, f0, f1, c);
      const E = (f, v) => [[-1, -0.35], [1, -0.35], [0.55, 1], [-0.55, 1]].map(([x, z]) => m.at(u + (x * w * f) / 2, v, d * 0.35 + (z > 0 ? d * 0.65 : -0.75) * f)),
        A = E(f0, v0),
        B = E(f1, v1);
      g.hex8([A[0], A[1], B[1], B[0], A[3], A[2], B[2], B[3]], c);
    };
    if (hoch) {
      // Rückseite des Turms über dem Dach
      g.mk = wand;
      g.same = 1;
      g.hx(m, u - w / 2, u + w / 2, h - 0.3, top, -0.55, 0, bc || pc);
      g.same = 0;
    }
    g.mk = kupfer ? M.box : M.tile;
    for (let i = 0; i < N; i++) {
      const [a, b] = [an(i / N), an((i + 1) / N)];
      helm(top + a[1] - (kupfer ? 0 : 0.035), top + b[1] + 0.01, a[0], b[0] * (kupfer ? 1 : 1.03), vary(r, k, kupfer ? 0.05 : 0.14));
    }
    if (hoch) {
      g.mk = 0;
      const p = m.at(u, top + pr[5][1] * H, d * 0.35);
      g.tube(p, [p[0], p[1] + 0.55, p[2]], 0.02, IRON, 4);
      g.sphere([p[0], p[1] + 0.2, p[2]], 0.07, 0.07, 0.07, P.GOLD, 0, 7, 5);
    }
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
export function traufe(g, F, { m, s, L, ov, at, R, H, frei, belegt, boden, rk, lv, tief, rand }) {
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
        if (rand[u < L / 2 ? 0 : 1] || !ok(u) || belegt(u, 0.35) || !boden(u, 0.25, 0.8) || !frei(u, 0.2, 0.2, H - 0.8, 0.3)) continue;
        const v = at(u) - 0.16,
          c = vary(q, F.rinne, 0.05),
          O = 0.19;
        g.tube(m.at(u, v, ov + 0.03), m.at(u, v - 0.42, O), 0.05, c, 6);
        // unter jeder Auskragung knickt das Rohr zur Wand zurück
        let o = O,
          e = v - 0.4;
        const schelle = (a, b) => {
          for (let y = a + 0.5; y < b - 0.2; y += 1.35) g.hx(m, u - 0.075, u + 0.075, y, y + 0.05, o - O, o + 0.065, IRON);
        };
        for (let k = lv.length - 1; k > 0; k--) {
          const d = tief(k) - tief(k - 1);
          if (d < 0.05) continue;
          const y = lv[k].y - 0.12;
          g.tube(m.at(u, e, o), m.at(u, y, o), 0.05, c, 6);
          schelle(y, e);
          g.tube(m.at(u, y + 0.03, o), m.at(u, y - d * 0.8, o - d), 0.05, c, 6);
          o -= d;
          e = y - d * 0.8 + 0.03;
        }
        g.tube(m.at(u, e, o), m.at(u, 0.28, o), 0.05, c, 6);
        g.tube(m.at(u, 0.3, o), m.at(u, 0.14, o + 0.2), 0.055, c, 6);
        schelle(0.2, e);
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
