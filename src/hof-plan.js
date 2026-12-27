// Bauernhof, Aufteilung: macht aus einem aufgezogenen Rechteck die Häuser, Zäune und Bäume eines Hofs. Nur Zahlen, keine Modelle
import { Frame } from './geo.js';
import { rng, clamp, hyp, inside, FOOT, TAU } from './util.js';
import { WL } from './shade.js';
const Q = Math.PI / 2,
  r2 = (v) => Math.round(v * 1000) / 1000;
// Rahmen mit der Vorderseite nach +z. v: Seite, die zum Weg schaut
const vorn = (it) => {
  const v = it.v || 0,
    F = new Frame(it.x, 0, it.z, (it.rot || 0) + v * Q);
  return { F, W: v % 2 ? it.d : it.w, D: v % 2 ? it.w : it.d };
};
const bauer = (it, F, W, D) => {
  const L = [],
    teil = (s, o, x, z, a = 0) => {
      const p = F.p(x, 0, z),
        n = { id: it.id + ':' + s, of: it.id, x: r2(p[0]), z: r2(p[2]), rot: r2(F.r + a), h: 1, seed: (it.seed * 7 + s.charCodeAt(0) * 131 + s.length * 17 + (s.charCodeAt(1) || 0) * 7) | 0, sd: it.seed, ...o };
      if (n.w) (n.w = r2(n.w)), (n.d = r2(n.d));
      L.push(n);
      return n;
    };
  return { L, teil, frei: (o) => teil('p', { w: W, d: D, ...o }, 0, 0) };
};
// Gemeinsames Aussehen aller Häuser eines Hofs
const kleid = (it) => {
  const r = rng(it.seed, 70),
    roof = it.roof || r.p(['ziegel', 'stroh', 'ziegel', 'schiefer', 'schindel']),
    rc = it.rc || 1 + r.i(5);
  return { roof, rc, wc: it.wc || 1 + r.i(8) };
};
export const hofForm = (it) => {
  const m = Math.min(it.w, it.d),
    a = it.w * it.d;
  if (it.form && (it.form === 'haken' || m >= 12)) return it.form === 'vier' && (m < 15.5 || a < 270) ? 'drei' : it.form;
  return m < 12 || a < 175 ? 'haken' : m < 16.5 || a < 320 ? 'drei' : 'vier';
};
const ART = { haken: 'Hakenhof', drei: 'Dreiseithof', vier: 'Vierseithof' };
export const hofName = (it) => ART[hofForm(it)];
export function gutshof(it) {
  const { F, W, D } = vorn(it),
    { L, teil, frei } = bauer(it, F, W, D),
    r = rng(it.seed, 71),
    s = r.is(0.5) ? 1 : -1, // Seite des Wohnhauses
    K = kleid(it),
    form = hofForm(it),
    G = 1, // Abstand der Häuser, Mauern schließen die Lücke
    hx = W / 2,
    hz = D / 2,
    mats = r.p([['stein', 'stein'], ['fach', 'stein'], ['fach', 'fach'], ['putz', 'stein'], ['putz', 'putz'], ['stein', 'ziegel']]),
    haus = { t: 'house', mat: it.mat || mats[0], h: clamp(it.h || 2, 1, 3), ...K },
    bau = (k, o) => ({ t: 'hofbau', k, ...K, ...o }),
    tier = it.tier || r.p(['kuh', 'pferd']),
    mau = [],
    dinge = [],
    H = 1.95;
  let tor, hof;
  if (form === 'haken') {
    // Wohnhaus hinten, Stallscheune an der Seite, vorn und drüben eine Mauer mit Tor
    const bh = clamp(D * 0.38, 3.8, 5.6),
      bs = clamp(W * 0.34, 3.6, 5.2),
      wh = W - bs - G,
      ls = D;
    teil('w', { ...haus, w: wh, d: bh }, s * (hx - wh / 2), -hz + bh / 2);
    teil('s', bau(ls > 9.5 ? 'scheune' : 'stall', { w: ls, d: bs, tier, form: ls > 9.5 ? 'remise' : undefined, spiegel: s > 0 ? 1 : 0 }), -s * (hx - bs / 2), 0, s * Q);
    const x0 = -s * (hx - bs),
      m = (x0 + s * hx) / 2,
      tw = clamp(Math.abs(s * hx - x0) - 2.6, 1.9, 2.6),
      niedrig = r.is(0.5) ? 1.15 : H,
      art = Math.abs(s * hx - x0) > 5.4 && niedrig > 1.5 ? r.p(['bogen', 'balken']) : 'pfeiler',
      rand = art === 'bogen' ? 0.85 : art === 'balken' ? 0.34 : 0.52;
    tor = [m, hz - 0.3, 0, tw, art];
    mau.push([x0, hz - 0.3, m - s * (tw / 2 + rand), hz - 0.3, niedrig], [m + s * (tw / 2 + rand), hz - 0.3, s * (hx - 0.18), hz - 0.3, niedrig], [s * (hx - 0.18), hz - 0.12, s * (hx - 0.18), -hz + bh, niedrig], [-s * (hx - bs), -hz + 0.2, s * (hx - wh), -hz + 0.2, H]);
    hof = [Math.min(x0, s * hx), -hz + bh, Math.max(x0, s * hx), hz];
  } else {
    const vier = form === 'vier',
      bs = clamp(W * 0.25, 3.7, 5.2), // Stall
      bh = clamp(W * 0.26, 4, 5.6), // Wohnhaus
      bb = clamp(D * 0.27, 4, 5.8), // Scheune hinten
      bv = vier ? clamp(D * 0.24, 3.6, 5) : 0;
    teil('b', bau('scheune', { w: W, d: bb, form: W > 12 ? r.p(['quer', 'remise']) : 'quer', spiegel: r.i(2) }), 0, -hz + bb / 2);
    const zl = -hz + bb + G; // hier beginnen die Seiten
    if (!vier) {
      const l = hz - zl;
      teil('w', { ...haus, w: l, d: bh }, s * (hx - bh / 2), zl + l / 2, -s * Q);
      teil('s', bau('stall', { w: l, d: bs, tier, form: r.p(['laube', 'fach', 'traufe']) }), -s * (hx - bs / 2), zl + l / 2, s * Q);
      const x0 = -s * (hx - bs),
        x1 = s * (hx - bh),
        br = Math.abs(x1 - x0),
        m = (x0 + x1) / 2,
        art = br > 4.6 ? r.p(['bogen', 'bogen', 'balken']) : 'pfeiler',
        tw = clamp(br - 2.2, 1.9, 2.8),
        rand = art === 'bogen' ? 0.85 : art === 'balken' ? 0.34 : 0.52;
      tor = [m, hz - 0.45, 0, tw, art];
      mau.push([x0, hz - 0.45, m - s * (tw / 2 + rand), hz - 0.45, H], [m + s * (tw / 2 + rand), hz - 0.45, x1, hz - 0.45, H]);
      hof = [Math.min(x0, x1), zl - G, Math.max(x0, x1), hz - 0.7];
    } else {
      const l = hz - bv - G - zl,
        ta = 4.5, // Platz für das Tor
        wl = (W - ta) * 0.56,
        wr = W - ta - wl,
        xt = s * (hx - wl - ta / 2);
      teil('w', { ...haus, w: wl, d: bv + 0.6 }, s * (hx - wl / 2), hz - bv / 2 - 0.3);
      teil('v', bau(wr > 5 ? 'stall' : 'schweinehaus', { w: wr, d: bv, tier, form: wr > 5 ? 'traufe' : 'sattel' }), -s * (hx - wr / 2), hz - bv / 2, Math.PI);
      const zs = zl + l / 2;
      teil('s', bau('stall', { w: l, d: bs, tier: tier === 'kuh' ? 'pferd' : 'kuh', form: r.p(['laube', 'fach']) }), -s * (hx - bs / 2), zs, s * Q);
      const bx = clamp(bs * 0.82, 3.2, 4.6);
      teil('h', bau(r.is(0.5) ? 'schweinehaus' : 'stall', { w: l - 0.6, d: bx, tier }), s * (hx - bx / 2), zs - 0.3, -s * Q);
      tor = [xt, hz - 0.5, 0, 2.75, 'bogen'];
      // Mauern an den Ecken außen
      for (const [e, t] of [[-s, wr], [s, wl]]) mau.push([e * (hx - 0.18), hz - (e === s ? bv + 0.6 : bv), e * (hx - 0.18), hz - bv - G - (e === s ? 0.6 : 0), H]);
      hof = [-hx + (s > 0 ? bs : bx), zl - G, hx - (s > 0 ? bx : bs), hz - bv - 0.6];
    }
    for (const e of [-1, 1]) mau.push([e * (hx - 0.18), zl, e * (hx - 0.18), zl - G, H]);
  }
  // Was im Hof steht: Mitte frei für den Wagen, Baum, Mist beim Stall, Wasser beim Haus
  const [x0, z0, x1, z1] = hof,
    w = x1 - x0,
    d = z1 - z0,
    mx = (x0 + x1) / 2,
    mz = (z0 + z1) / 2,
    X = (t) => (s > 0 ? x1 - t : x0 + t), // vom Wohnhaus aus
    Y = (t) => (s > 0 ? x0 + t : x1 - t), // vom Stall aus
    gross = w > 7 && d > 6.5;
  if (gross) {
    teil('t', { t: 'tree', k: r.p(['eiche', 'obst', 'eiche']), s: r2(r.r(1, 1.2)) }, mx + s * w * 0.24, mz);
    dinge.push(['rundbank', mx + s * w * 0.24, mz]);
    dinge.push(['mist', Y(2.1), z0 + 2, s > 0 ? 0 : 0], [r.p(['brunnen', 'traenke']), X(1.45), z1 - 2.7, r() * 0.4], ['wagen', Y(2.2), z1 - 2.6, r.r(-0.5, 0.5) + Q]);
    if (r.is(0.5) && w > 8) teil('d', { t: 'taubenturm', r: 1.05, h: 2, form: r.p(['rund', 'acht', 'stelze']), ...K }, X(2), z0 + 2.2);
    else dinge.push(['kannen', X(1.6), z0 + 1.2]);
  } else {
    dinge.push([w * d > 24 ? 'mist' : 'mistk', Y(w * d > 24 ? 1.9 : 1.4), z0 + (w * d > 24 ? 1.8 : 1.4)]);
    if (w * d > 20) teil('t', { t: 'tree', k: 'obst', s: r2(r.r(0.95, 1.15)) }, X(1.5), z1 - 2.1);
    if (d > 4.6) dinge.push(['traenke', X(1.1), z0 + (form === 'haken' ? 1.1 : d * 0.45), form === 'haken' ? Math.PI : s * -Q]);
  }
  const rest = [['holz', form === 'haken' ? X(1.4) : mx + 0.4, z0 + 0.6, 0], ['hack', mx - s * 0.9, z0 + 1.4, 1], ['karre', Y(1.3), mz + 0.5, r() * 6], ['fass', X(0.75), mz + 1.2, 0], ['topf', tor[0] - 1.9, tor[1] - 0.95, 0], ['topf', tor[0] + 1.9, tor[1] - 0.95, 0], ['heu', Y(1.3), z1 - 1.3, 0, 0.8]];
  for (const q of rest) if (r.is(0.62)) dinge.push(q);
  frei({ t: 'hofplatz', mau: mau.filter((m) => hyp(m[2] - m[0], m[3] - m[1]) > 0.2).map((m) => m.map(r2)), tor: tor.map((v) => (typeof v === 'number' ? r2(v) : v)), dinge: dinge.map((q) => q.map((v) => (typeof v === 'number' ? r2(v) : v))), leine: gross && r.is(0.5) ? [r2(mx - 2.2), r2(z1 - 0.9), r2(mx + 1.2), r2(z1 - 0.9)] : undefined, tier: 'huhn', innen: hof.map(r2), ...K });
  return L;
}
// Hofraum für das Bodenbild
export const hofraum = (it) => {
  const p = gutshof(it).find((q) => q.t === 'hofplatz'),
    F = new Frame(p.x, 0, p.z, p.rot),
    [x0, z0, x1, z1] = p.innen,
    [tx, tz, , tw] = p.tor,
    P = (l) => l.map(([x, z]) => ((q) => ({ x: q[0], z: q[2] }))(F.p(x, 0, z)));
  return [P([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]), P([[tx - tw / 2, z1 - 1], [tx + tw / 2, z1 - 1], [tx + tw / 2 + 0.1, tz + 1.3], [tx - tw / 2 - 0.1, tz + 1.3]])];
};
export function stallkoppel(it) {
  const { F, W, D } = vorn(it),
    { L, teil, frei } = bauer(it, F, W, D),
    r = rng(it.seed, 72),
    s = r.is(0.5) ? 1 : -1,
    K = kleid(it),
    tier = it.tier || ['pferd', 'kuh'][rng(it.seed, 73).i(2)],
    seite = it.lage ? it.lage === 'seite' : W > D * 1.45 || D < 8.2,
    hx = W / 2,
    hz = D / 2,
    dinge = [];
  let zaun, tor, innen, streu;
  if (seite) {
    const d = clamp(W * 0.32, 3.4, 5.2),
      w = clamp(D * r.r(0.72, 1), Math.min(D, 4.4), 13),
      zb = -hz + w / 2, // hinten bündig
      x = -s * (hx - d / 2),
      xf = -s * (hx - d);
    teil('s', { t: 'hofbau', k: 'stall', w, d, tier, form: it.bau, ...K, mat: it.mat }, x, zb, s * Q);
    zaun = [[xf, -hz + 0.1], [s * hx, -hz + 0.1], [s * hx, hz], [xf - s * 0.0, hz], [xf, zb + w / 2]];
    if (D - w < 0.4) zaun.pop();
    tor = [2, Math.abs(xf - s * hx) * 0.55, 2.2, r.p([0, 0, 0.7])];
    innen = [Math.min(xf, s * hx), -hz, Math.max(xf, s * hx), hz];
    streu = [xf + s * 0.7, zb, 0];
    const ix = (t) => xf + s * t,
      B = W - d;
    dinge.push(['trog', s * (hx - 1.5), -hz + 1, 0], ['raufe', ix(B * 0.6), hz - 1.5 > 1 ? hz * 0.45 : 0, r.r(-0.4, 0.4)]);
    if (D - w > 2.2) dinge.push(['mistk', x, zb + w / 2 + (D - w) / 2 + 0.1, 0]);
  } else {
    const d = clamp(D * 0.34, 3.4, 5.4),
      w = W < 7.5 ? W : clamp(W * r.r(0.66, 0.95), 5, 15),
      x = W - w < 2 ? 0 : s * ((W - w) / 2) * r.p([1, 1, 0]),
      zf = -hz + d,
      ww = W - w < 2 ? W : w;
    teil('s', { t: 'hofbau', k: 'stall', w: ww, d, tier, form: it.bau, ...K, mat: it.mat }, x, -hz + d / 2);
    const a = x - ww / 2,
      b = x + ww / 2,
      z = zf - 0.12;
    zaun = [[a, z], [-hx, z], [-hx, hz], [hx, hz], [hx, z], [b, z]].filter((p, i, l) => !i || hyp(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.25);
    const k = zaun.findIndex((p, i) => i && Math.abs(p[1] - hz) < 0.01 && Math.abs(zaun[i - 1][1] - hz) < 0.01) - 1;
    tor = [k, W * r.p([0.5, 0.3, 0.7]), Math.min(2.4, W * 0.4), r.p([0, 0, 0.8])];
    innen = [-hx, zf, hx, hz];
    dinge.push(['trog', s * (hx - 1.4), hz - 1.1, 0], ['raufe', -s * hx * 0.45, (zf + hz) / 2 + 0.6, r.r(-0.5, 0.5)]);
    // neben dem Stall: Mist, Heu, Karre
    const e = x > 0.1 ? -1 : 1,
      fr = W - ww;
    if (fr > 2.6) dinge.push(['mistk', e * (hx - fr * 0.45), -hz + 1.6], ['karre', e * (hx - fr * 0.4), zf - 1, r() * 6]);
  }
  const ho = rng(it.seed, 74);
  if (W * D > 110 && !it.kahl) teil('t', { t: 'tree', k: ho.p(['eiche', 'birke', 'obst', 'weide']), s: r2(ho.r(0.85, 1.05)) }, (innen[0] + innen[2]) / 2 + s * (innen[2] - innen[0]) * 0.33, (innen[1] + innen[3]) / 2 - (seite ? 0 : 0.4));
  frei({ t: 'koppel', zaun: zaun.map((p) => p.map(r2)), tor: tor.map(r2), art: it.zaun || rng(it.seed, 75).p(['riegel', 'kreuz', 'riegel', 'kreuz']), weiss: rng(it.seed, 76).is(0.3) ? 1 : 0, dinge: dinge.map((q) => q.map((v) => (typeof v === 'number' ? r2(v) : v))), tier, innen: innen.map(r2), streu });
  return L;
}
export function huehnerhof(it) {
  const { F, W, D } = vorn(it),
    { L, teil, frei } = bauer(it, F, W, D),
    r = rng(it.seed, 72),
    s = r.is(0.5) ? 1 : -1,
    K = kleid(it),
    hx = W / 2,
    hz = D / 2,
    form = it.bau || r.p(['stelze', 'stein', 'wagen', 'stelze']),
    w = clamp(W * 0.5, 2.1, form === 'stein' ? 4.2 : 3.6),
    d = clamp(D * 0.34, 1.7, 2.7),
    x = -s * (hx - w / 2 - 0.55) * (W - w < 2 ? 0 : 1),
    zh = -hz + d / 2 + 0.55,
    zf = zh + d / 2,
    dinge = [];
  teil('s', { t: 'hofbau', k: 'huehnerhaus', w, d, form, ...K }, x, zh);
  const ix = (t) => s * (hx - t);
  dinge.push(['futter', x + s * 0.4, Math.min(zf + 1.9, hz - 0.7), r.r(-0.3, 0.3)], ['wasser', x + s * 1.3, Math.min(zf + 1.5, hz - 0.8)]);
  if (W - w > 2.4) dinge.push(['stange', ix(1.3), zh + 0.3, r.r(-0.3, 0.3)]);
  if (W * D > 34) dinge.push(['huette', ix(1), hz - 1.4, r() * 6]);
  if (W * D > 46) {
    const b = rng(it.seed, 74);
    teil('t', { t: 'tree', k: b.p(['obst', 'obst', 'birke']), s: r2(b.r(0.85, 1.1)) }, ix(W * 0.3), hz * 0.25);
  }
  if (W * D > 60) dinge.push(['mistk', ix(1.5), -hz + 1.4], ['heu', x, hz - 1.4, 0, 0.7]);
  const zaun = [[-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz]];
  frei({ t: 'koppel', zaun, zu: 1, tor: [0, r2(W * r.p([0.5, 0.65, 0.35])), Math.min(1.2, W * 0.3), r.p([0, 0.8])].map(r2), art: it.zaun || rng(it.seed, 75).p(['flecht', 'latten', 'flecht']), zh: 1.05, dinge: dinge.map((q) => q.map((v) => (typeof v === 'number' ? r2(v) : v))), tier: 'huhn', innen: [-hx, -hz, hx, hz].map(r2), streu: [x, zf + 0.3, w * 0.7].map(r2) });
  return L;
}
export function schweinestall(it) {
  const { F, W, D } = vorn(it),
    { L, teil, frei } = bauer(it, F, W, D),
    r = rng(it.seed, 72),
    s = r.is(0.5) ? 1 : -1,
    K = kleid(it),
    hx = W / 2,
    hz = D / 2,
    d = clamp(D * 0.42, 2.4, 4.4),
    w = W < 6.5 ? W : W * r.p([1, 1, 0.72]),
    x = s * ((W - w) / 2),
    zf = -hz + d,
    z = zf - 0.12,
    a = x - w / 2,
    b = x + w / 2,
    dinge = [['pfuetze', -s * hx * 0.42, (zf + hz) / 2 + 0.35, r() * 6, clamp(Math.min(W, D - d) * 0.2, 0.55, 1.05)], ['futter', s * (hx - 1.1), hz - 0.6, 0], ['futter', s * hx * 0.35, zf + 1.4, r.r(-0.2, 0.2)]];
  teil('s', { t: 'hofbau', k: 'schweinehaus', w, d, form: it.bau, mat: it.mat, ...K }, x, -hz + d / 2);
  if (W - w > 1.8) dinge.push(['mistk', -s * (hx - (W - w) / 2), -hz + 1.4]);
  const zaun = [[a, z], [-hx, z], [-hx, hz], [hx, hz], [hx, z], [b, z]].filter((p, i, l) => !i || hyp(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.25),
    k = zaun.findIndex((p, i) => i && Math.abs(p[1] - hz) < 0.01 && Math.abs(zaun[i - 1][1] - hz) < 0.01) - 1,
    t = rng(it.seed, 74);
  if (W * (D - d) > 40) teil('t', { t: 'tree', k: 'eiche', s: r2(t.r(0.8, 1)) }, s * hx * 0.5, (zf + hz) / 2 + 0.4);
  frei({ t: 'koppel', zaun: zaun.map((p) => p.map(r2)), tor: [k, r2(W * r.p([0.5, 0.7, 0.3])), 1.2, r.p([0, 0, 0.7])], art: it.zaun || rng(it.seed, 75).p(['latten', 'riegel', 'flecht', 'latten']), zh: 0.95, dinge: dinge.map((q) => q.map((v) => (typeof v === 'number' ? r2(v) : v))), tier: 'schwein', innen: [-hx, zf, hx, hz].map(r2), streu: [x, zf + 0.2, w * 0.7].map(r2) });
  return L;
}
// Obstbäume aus nature.js: Sorten 0 und 1 tragen rot, 2 und 3 gelb
const FRUCHT = { apfel: [0, 1], birne: [2, 3] };
export function obstwiese(it, W0) {
  const { F, W, D } = vorn(it),
    { L, teil, frei } = bauer(it, F, W, D),
    r = rng(it.seed, 72),
    hx = W / 2,
    hz = D / 2,
    form = it.form || rng(it.seed, 73).p(W > 8 && D > 7 ? ['reihen', 'versetzt', 'allee'] : ['reihen', 'versetzt']),
    ab = clamp(3.1 + Math.min(W, D) * 0.03, 3.1, 3.9),
    m = 1.25,
    nx = Math.max(1, Math.round((W - 2 * m) / ab) + 1),
    nz = Math.max(1, Math.round((D - 2 * m) / ab) + 1),
    b = [],
    s = r.is(0.5) ? 1 : -1,
    haus = W * D > 62 && it.bienen !== 0,
    andere = W0 ? W0.items.filter((o) => o.id !== it.id && FOOT[o.t] && hyp(o.x - it.x, o.z - it.z) < hyp(W, D)) : [],
    arten = Object.keys(FRUCHT);
  let hp = null,
    n = 0;
  if (haus) hp = [r2(s * (hx - 1.9)), r2(-hz + 1.1), 0, r2(clamp(W * 0.2, 1.9, 3.2))];
  for (let j = 0; j < nz; j++) {
    const k = it.frucht && it.frucht !== 'mix' ? it.frucht : arten[(j + rng(it.seed, 78).i(2)) % 2];
    for (let i = 0; i < nx; i++) {
      n++;
      const q = rng(it.seed, 77, i, j),
        ve = form === 'versetzt' && j % 2 ? 0.5 : 0;
      if (ve && i === nx - 1 && nx > 1) continue;
      const x = (nx > 1 ? -hx + m + ((i + ve) * (W - 2 * m)) / (nx - 1) : 0) + q.r(-0.22, 0.22),
        z = (nz > 1 ? hz - m - (j * (D - 2 * m)) / (nz - 1) : 0) + q.r(-0.22, 0.22);
      if (form === 'allee' && Math.abs(x) < 1.35) continue;
      if (hp && hyp(x - hp[0], (z - hp[1]) * 0.8) < hp[3] / 2 + 1.5) continue;
      const p = F.p(x, 0, z);
      if (W0 && (W0.T.h(p[0], p[2]) < WL + 0.1 || W0.pathNear(p[0], p[2], 0.5) || andere.some((o) => inside(o, p[0], p[2], 0.8)))) continue;
      const g = r2(q.is(0.12) ? q.r(0.6, 0.75) : q.r(0.92, 1.18));
      b.push([r2(x), r2(z), g, k]);
      L.push({ id: it.id + ':t' + n, of: it.id, t: 'tree', k: 'obst', x: r2(p[0]), z: r2(p[2]), s: g, seed: FRUCHT[k][q.i(FRUCHT[k].length)] + 4 * q.i(150), gm: undefined });
    }
  }
  const dinge = [];
  if (W * D > 40) dinge.push([r.p(['wagen', 'tisch', 'karre']), form === 'allee' ? 0 : r2(-hx + m + ab / 2), form === 'allee' ? r2(-hz * 0.3) : r2(hz - m - ab / 2), form === 'allee' ? r2(Q) : r2(r() * 3)]);
  if (W * D > 90) dinge.push(['heu', r2(hx - m - ab / 2), r2(hz - m - ab / 2)], ['kiste', r2(-s * 0.9), r2(-hz + 0.9)]);
  const za = it.zaun !== undefined && it.zaun !== null ? it.zaun : rng(it.seed, 79).p(['', 'riegel', 'hecke', 'latten']);
  frei({ t: 'obstgarten', b, haus: hp || undefined, dinge, zaun: za ? [[-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz]].map((p) => p.map(r2)) : undefined, zaunart: za || undefined, tor: za && za !== 'hecke' ? [0, r2(W / 2), 2, 0.9] : undefined, fleiss: it.fleiss });
  return L;
}
export function garten(it) {
  const { F, W, D } = vorn(it);
  return [{ id: it.id + ':p', of: it.id, t: 'gartenbeet', x: it.x, z: it.z, rot: r2(F.r), w: r2(W), d: r2(D), h: 1, seed: it.seed, sd: it.seed, form: it.form, za: it.za }];
}
