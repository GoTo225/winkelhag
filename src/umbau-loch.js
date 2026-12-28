// Öffnungen im Gebäude: Durchgänge, Bogengänge, Nischen, Loggien, große Fenster und Türen, wirklich in die Wand geschnitten.
// it.um.off = [{ k, s, p, n, v?, g?, rd? }]: Kennung aus umbau-loch-teile.js, Zufallszahl, Stelle und Flächenrichtung vom
// Gebäude aus (Ursprung Mitte des Dings auf Höhe c.y0, gedreht mit it.rot), Spielart, Größe, Halbmesser einer runden Wand.
// p liegt unten in der Mitte der Öffnung. Was bis zum Boden reicht, richtet seine Höhe selbst nach der Wiese davor.
// Arbeitet nur am fertigen Modell und kennt keine Bauart. Findet eine Öffnung keinen Platz mehr, sucht sie den nächsten,
// sonst bleibt sie gespeichert und kommt wieder, sobald es passt. Was gebaut wurde, steht in g.out.loch.
//   umbau-loch-schnitt.js schneidet, umbau-loch-teile.js baut das Innere, umbau-loch-hand.js ist die Bedienung
import { G, Frame, M, UNTER } from './geo.js';
import { clamp, hyp, rng, mixc, lerp, FOOT } from './util.js';
import { PAL, masonry } from './parts.js';
import { look } from './join.js';
import { TEILE, FREI } from './extra.js';
import { WL } from './shade.js';
import { platz, stellen, strahl, plus, dot, hin } from './zutat-ort.js';
import { raum, koerper, lage, kasten, schneide, fuege } from './umbau-loch-schnitt.js';
import { LOCH, LOECHER, umriss, form } from './umbau-loch-teile.js';
export { LOCH, LOECHER };
// Mauern und Burgen bestehen aus eigenen Teilen, die sich nach allem anderen richten: dort gibt es das bewusst nicht
// Fels, Pilz und Heuhaufen haben keine Wand, in der ein Rahmen sitzen könnte
const AUS = { einsiedel: 1, pilzhaus: 1, heuschober: 1 };
export const geht = (it) => !!it && FOOT[it.t] === 1 && !TEILE[it.t] && !FREI[it.t] && !AUS[it.t];
const HOEHE = 40;
// Maße einer Öffnung
export function mass(z) {
  const t = LOCH.get(z.k),
    A = t.werte[clamp(z.v | 0, 0, t.werte.length - 1)],
    g = clamp(z.g || 1, 0.5, 2);
  return { t, A, g, w: A.w * g, h: A.h * g, tief: A.durch ? 0 : A.d * (0.6 + 0.4 * g), rand: A.rand ?? 0.26, unten: !!A.unten, durch: !!A.durch };
}
// ---------- Strahlen auf rohe Vierecke ----------
// Ausschnitt von g als Fläche für zutat-ort.js: nur ein Streifen quer zur Wand, das hält es schnell. P, N, R fehlen: alles
const NAH = 3; // so weit neben dem Streifen (w / 2 + 1.7) kann noch ein Fensterladen oder Spalier dazugehören
export function flaechen(g, P, N, R) {
  const [Q, A, NN] = g.D,
    n = g.n,
    L = new Int32Array(n),
    px = P ? P[0] : 0,
    pz = P ? P[2] : 0,
    nx = P ? N[0] : 0,
    nz = P ? N[2] : 0;
  let k = 0,
    x0 = 1e9,
    y0 = 1e9,
    z0 = 1e9,
    x1 = -1e9,
    y1 = -1e9,
    z1 = -1e9,
    nah = null;
  const nimm = (q, o) => {
      L[k++] = q;
      for (let i = o; i < o + 12; i += 3) {
        const x = Q[i],
          y = Q[i + 1],
          z = Q[i + 2];
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
        z0 = Math.min(z0, z);
        z1 = Math.max(z1, z);
      }
    },
    d = px * nz - pz * nx;
  if (!P) {
    for (let q = 0; q < n; q++) if (A[q * 16 + 3] < 2) nimm(q, q * 12);
  } else {
    // Nebenbei: welche Körper reichen in den weiteren Streifen, in dem umgebaut wird
    const R2 = R + NAH,
      { K, m } = koerper(g),
      N2 = new Uint32Array(m * 2);
    let j = 0;
    for (let b = 0; b < m; b++) {
      const e = K[b * 2 + 1],
        fest = A[K[b * 2] * 16 + 3] < 2;
      let nahe = false;
      for (let q = K[b * 2], o = q * 12; q < e; q++, o += 12) {
        const u0 = Q[o] * nz - Q[o + 2] * nx - d,
          u1 = Q[o + 3] * nz - Q[o + 5] * nx - d,
          u2 = Q[o + 6] * nz - Q[o + 8] * nx - d,
          u3 = Q[o + 9] * nz - Q[o + 11] * nx - d,
          a = Math.min(Math.min(u0, u1), Math.min(u2, u3)),
          c = Math.max(Math.max(u0, u1), Math.max(u2, u3));
        if (a > R2 || c < -R2) continue;
        nahe = true;
        if (fest && a <= R && c >= -R) nimm(q, o);
      }
      if (nahe) {
        N2[j * 2] = K[b * 2];
        N2[j++ * 2 + 1] = e;
      }
    }
    nah = { K: N2, m: j, P, N };
  }
  return { roh: { P: Q, N: NN, L, z: 6 }, nah, boundingBox: { min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } }, userData: { n: k } };
}
// Szene wie in zutat-ort.js. h: Bodenhöhe, F: Ursprung des Gebäudes
// out: Nebensachen des Modells, daraus zählen vorhandene Öffnungen und was davor steht
export const szeneVon = (K, h, F, out) => {
  const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const { boundingBox: { min: a, max: c } } of K) [a.x, a.y, a.z].forEach((v, i) => (b[i] = Math.min(b[i], v))), [c.x, c.y, c.z].forEach((v, i) => (b[i + 3] = Math.max(b[i + 3], v)));
  return { W: { T: { h } }, K, b, F, loch: out?.loch, obst: out?.obst, treppe: out?.treppe };
};
// ---------- Platz ----------
const quer = (n) => [n[2], 0, -n[0]],
  // höchste und tiefste Wiese vor der Wand
  wiese = (S, p, n, w) => {
    const l = [-0.42, 0, 0.42].map((k) => {
      const q = plus(plus(p, quer(n), k * w), n, 0.4);
      return S.W.T.h(q[0], q[2]);
    });
    return [Math.min(...l), Math.max(...l)];
  };
// Woran es zuletzt lag, für den Hinweis am Zeiger
export const woran = { g: '' };
const nein = (g) => ((woran.g = g), null);
// S.treu: eine schon gesetzte Öffnung, da zählt nur, was sie wirklich unmöglich macht
// Steht rund um die Öffnung wirklich Wand, auch für den Rahmen? s: Platz aus platz()
function traegt(S, s, w, h, rand, unten) {
  const um = s.n.map((v) => -v),
    U = quer(s.n),
    da = (u, v, vor) => {
      const t = s.rund ? s.rund - Math.sqrt(Math.max(0, s.rund ** 2 - u * u)) : 0,
        k = strahl(S, plus(plus([s.p[0], s.p[1] + v, s.p[2]], U, u), s.n, vor - t), um, vor + 0.5);
      if (k && v < h) vors.push(vor - k.t);
      return !!k && dot(k.n, s.n) > 0.3 && k.n[1] < 0.45; // eine Dachschräge trägt keinen Rahmen
    },
    vors = [];
  for (const u of [-1, 1]) {
    let k = 0;
    for (const v of unten ? [0.3, 0.5, 0.75, 1] : [0, 0.3, 0.6, 1]) k += da(u * (w / 2 + rand * 0.85), h * v, v > 0.9 ? 0.35 : 0.8);
    if (k < (S.treu ? 2 : 3)) return 'eng';
  }
  // Dicke Steine stehen vor der Wand: der Rahmen setzt auf ihnen auf, nicht dahinter
  vors.sort((a, b) => a - b);
  s.vor = clamp(vors[Math.floor(vors.length * 0.6)] || 0, 0, 0.24);
  // oben darf sie weder ins Dach noch in einen vorkragenden Stock schneiden
  // Hängt eine Traufe davor, steckte der Bogen in ihren Schindeln
  for (const u of [-0.8, 0, 0.8]) {
    const o = strahl(S, plus(plus([s.p[0], s.p[1] + h * 0.5, s.p[2]], U, (u * w) / 2), s.n, 0.27), [0, 1, 0], h * 0.5 + rand, false);
    if (o && Math.abs(o.n[1]) > 0.3 && Math.abs(o.n[1]) < 0.97) return 'hoch';
  }
  let k = 0;
  for (const u of [-0.8, -0.4, 0, 0.4, 0.8]) {
    k += da((u * w) / 2, h + rand * 0.8, 0.35);
    const q = plus(plus([s.p[0], s.p[1] + h + rand * 0.6, s.p[2]], U, (u * w) / 2), s.n, 0.32);
    if (strahl(S, plus(q, s.n, 0), um, 0.03, false)) k--;
  }
  return k > (S.treu ? 1 : 3) ? '' : 'hoch';
}
// Passt die Öffnung z an die Stelle P mit Richtung N? Liefert alles, was der Bau braucht, oder null.
// In niedrigen Häusern wird sie bis auf drei Viertel kleiner
export function passt(S, z, P, N, rd = 0) {
  for (const [k, b] of [[1, 1], [0.92, 1], [0.84, 0.94], [0.77, 0.88]]) {
    if (k < 1 && mass(z).h * k < (mass(z).unten ? 1.75 : 0.7)) break;
    const o = probe(S, z, P, N, rd, k, b);
    if (o) return o;
    if (woran.g !== 'hoch' && woran.g !== 'eng') break;
  }
  return null;
}
function probe(S, z, P, N, rd, kh, kw) {
  const { A, tief, rand, unten, durch, ...ms } = mass(z),
    kreis = A.form === 'kreis',
    h = ms.h * (kreis ? kw : kh),
    w = ms.w * kw;
  let p = [...P],
    b = null;
  // Fensterluft unter der Wiese gibt es nicht
  if (unten) {
    b = wiese(S, p, N, w);
    p[1] = b[1] + 0.06;
  }
  const m = { frei: 1, x0: -w / 2 - rand, x1: w / 2 + rand, y0: unten ? 0.05 : kreis ? -0.1 : -0.12, y1: h + rand, z0: 0, z1: 0.3 },
    s = platz(S, 'wand', m, p, N, 0, rd);
  if (!s) return nein('platz');
  p = [...s.p];
  if (s.rund && w > s.rund * 1.45) return nein('eng');
  const s1 = { ...s, p: unten ? [p[0], b[1] + 0.06, p[2]] : p },
    t1 = traegt(S, s1, w, h, rand, unten);
  if (t1) return nein(t1);
  if (s1.vor > 0.05) p = plus(p, s.n, s1.vor - 0.02);
  if (unten) {
    b = wiese(S, p, s.n, w);
    if (b[1] - b[0] > 0.42 || b[0] < WL + 0.12) return nein('hang'); // quer zu steil oder im Wasser
    p[1] = b[1] + 0.06;
  } else {
    const [, o] = wiese(S, p, s.n, w);
    if (p[1] < o + (A.hoch || 0.25)) return nein('hoch');
  }
  const n = s.n,
    U = quer(n),
    um = [-n[0], 0, -n[2]],
    im = (u, v, t) => plus(plus([p[0], p[1] + v, p[2]], U, u), n, -t),
    dach = (u, v, t) => !!strahl(S, im(u, v, t), [0, 1, 0], 60, false);
  let D = tief,
    st = 0,
    sag = s.rund ? s.rund - Math.sqrt(Math.max(0.01, s.rund ** 2 - (w / 2 + rand) ** 2)) : 0,
    s2 = null;
  if (durch) {
    // Wo ist das Haus zu Ende? Unter freiem Himmel, im Hof oder ganz auf der anderen Seite
    let t = 0.9;
    while (t < HOEHE && dach(0, h * 0.6, t)) t += 0.45;
    if (t >= HOEHE) return nein('drueben');
    const l = [];
    for (const u of [-0.44, 0, 0.44]) for (const v of [0.3, 0.75]) {
      const k = strahl(S, im(u * w, h * v, t + 0.6), n, t + 0.6);
      if (k) l.push(t + 0.6 - k.t);
    }
    if (l.length < 5) return nein('drueben');
    l.sort((a, c) => a - c);
    D = l[l.length >> 1];
    if (D < 1.1 || D > 26) return nein('tief');
    let q = im(0, 0, D);
    const c = wiese(S, q, um, w);
    if (c[1] - c[0] > 0.42 || c[0] < WL + 0.12) return nein('hang');
    const dy = c[1] + 0.06 - p[1];
    if (Math.abs(dy) > 0.25 + D * 0.17) return nein('hang');
    q[1] = c[1] + 0.06;
    s2 = platz(S, 'wand', m, q, um, 0, s.rund ? rd || s.rund : 0);
    if (!s2 || dot(s2.n, um) < 0.93) return nein('drueben');
    const s3 = { ...s2, p: [s2.p[0], q[1], s2.p[2]] },
      t2 = traegt(S, s3, w, h, rand, true);
    if (t2) return nein(t2);
    if (s3.vor > 0.05) s2.p = plus(s2.p, s2.n, s3.vor - 0.02);
    // schief stehende Wand: bis zur tiefsten Ecke, die nähere schaut als Gewände heraus
    D = dot([p[0] - s2.p[0], 0, p[2] - s2.p[2]], n) || D;
    if (D < 1.1) return nein('tief');
    const x = hyp(s2.n[0] * U[0] + s2.n[2] * U[2]) * (w / 2 + rand);
    sag = Math.max(sag, s2.rund ? s2.rund - Math.sqrt(Math.max(0.01, s2.rund ** 2 - (w / 2 + rand) ** 2)) : 0, x);
    st = -dy / D;
    for (let i = 1; i < 6; i++) {
      const e = im(0, 0, (D * i) / 6);
      if (S.W.T.h(e[0], e[2]) > e[1] + (dy * i) / 6 + 0.35) return nein('hang'); // ein Buckel mitten im Haus
      if (!dach(0, h + 0.12, (D * i) / 6)) return nein('hoch');
    }
  } else {
    // tief genug? Hinten muss noch Haus sein, seitlich und oben auch
    let k = strahl(S, im(0, h * 0.6, HOEHE), n, HOEHE);
    k = k ? HOEHE - k.t : 0;
    if (k < D + 0.3) D = k - 0.3;
    if (D < tief * 0.55) return nein('tief');
    for (const u of [-1, 1]) for (const v of [0.15, 0.95]) {
      const o = im((u * w) / 2, h * v, D);
      if (!strahl(S, o, um, 60, false)) return nein('eng');
      if (D > 0.5 && !strahl(S, im((u * w) / 2, h, D), [0, 1, 0], 60, false)) return nein('hoch');
    }
  }
  // Steht ein Anbau halb vor der Mündung, führt der Durchgang in seine Wand
  if (durch)
    for (const [t, d] of [[-0.15, n], [D + 0.15, um]]) {
      let k = 0;
      for (const u of [-0.42, -0.2, 0, 0.2, 0.42]) k += !!strahl(S, im(u * w, h * 0.45, t), d, 2.2, false);
      if (k > 1) return nein('drueben');
    }
  // Nicht hinter eine Freitreppe oder einen Vorbau: davor muss man stehen können
  // Steht dort die Haustür mit ihrer Treppe, kommen beide weg
  const tr = S.treppe,
    [tu, tw] = tr ? [(tr[2] - p[0]) * U[0] + (tr[4] - p[2]) * U[2], (tr[2] - p[0]) * n[0] + (tr[4] - p[2]) * n[2]] : [];
  if (unten && !(tr && Math.abs(tu) < w / 2 + 0.4 && (Math.abs(tw) < 0.8 || (durch && Math.abs(tw + D) < 0.8))))
    for (const [t, d, e] of durch ? [[-2, um, sag], [D + 2, n, sag]] : [[-2, um, sag]]) {
      let k = 0;
      for (const u of [-0.5, -0.25, 0, 0.25, 0.5]) for (const v of [0.2, 0.36, 0.6]) k += !!strahl(S, im(u * w, h * v + (t > 0 ? st * -D : 0), t), d, 1.6 - e);
      if (k > (S.treu ? 3 : 2)) return nein('eng');
    }
  // Ein Durchgang bleibt frei: kein Gestell und kein Trog vor den Mündungen
  if (durch && !S.treu)
    for (const [x, y, q] of S.obst || []) {
      if (q < 0.45) continue;
      const a = Math.abs((x - p[0]) * U[0] + (y - p[2]) * U[2]),
        b = (x - p[0]) * n[0] + (y - p[2]) * n[2];
      if (a < w * 0.3 + q && ((b > 0.4 && b < 1.6 + q) || (b < -D - 0.4 && b > -D - 1.6 - q))) return nein('eng');
    }
  // Nicht in eine Öffnung hinein, die schon da ist, auch nicht um die Ecke herum
  for (const l of S.loch || []) {
    const c = Math.cos(l.r),
      e = Math.sin(l.r);
    for (let t = 0; ; t = Math.min(D, t + 0.3)) {
      for (const u of [-1, -0.5, 0, 0.5, 1]) for (const v of [0, 0.5, 1]) {
        const q = im(u * (w / 2 + rand + 0.1), lerp(-0.05, h + 0.12, v), t),
          a = (q[0] - l.x) * c - (q[2] - l.z) * e,
          b = (q[0] - l.x) * e + (q[2] - l.z) * c;
        if (Math.abs(a) < l.w / 2 + 0.38 && b < 0.3 && b > -l.D - (l.durch ? 0.3 : 0.12) && q[1] > l.y - 0.2 && q[1] < l.y + l.h + 0.12) return nein('eng');
      }
      if (t >= D) break;
    }
  }
  return { f: new Frame(p[0], p[1], p[2], Math.atan2(n[0], n[2])), n, p, w, h, D, st, sag, rand, rund: s.rund || 0, durch };
}
// Stelle einer gespeicherten Öffnung in der Welt
export const wo = (F, z) => [F.p(z.p[0], z.p[1], z.p[2]), hin(F, z.n)];
function sitz(g, z, h, F) {
  const [P, N] = wo(F, z),
    { w } = mass(z);
  if (hyp(N[0], N[2]) < 0.5) return null;
  const K = flaechen(g, P, N, w / 2 + 1.7);
  const S = szeneVon([K], h, F, g.out);
  let o = passt(S, z, P, N, z.rd);
  // Hat das Haus dort nur Tür oder Zierrat umgestellt, etwa für einen neuen Weg, bleibt sie, wo der Spieler sie wollte
  if (!o) (S.treu = 1), (o = passt(S, z, P, N, z.rd));
  if (o) {
    // sitzt sie wie gespeichert, gilt die Vorauswahl auch für den Schnitt
    if (dot(o.n, N) > 0.9998 && Math.abs((o.p[0] - P[0]) * N[2] - (o.p[2] - P[2]) * N[0]) < 0.3) o.nah = K.nah;
    return o;
  }
  return suche(szeneVon([flaechen(g)], h, F, g.out), z, P, N);
}
// Die nächste gute Stelle im Umkreis von R, in ungefähr derselben Richtung
export function suche(...a) {
  const g = sucht(...a);
  for (;;) {
    const { done, value } = g.next();
    if (done) return value;
  }
}
// Dasselbe in Schritten, für die Vorschau
export function* sucht(S, z, P, N, R = 5, max = 24, schritt = 0.6) {
  let k = 0;
  const l = stellen(S, 'wand', P, R, schritt);
  yield;
  for (const [, p, n] of l) {
    if (dot(n, N) < 0.3) continue;
    const o = passt(S, z, p, n);
    if (o) return o;
    if (++k > max) return null;
    yield;
  }
  return null;
}
// ---------- Farben und Stoffe ----------
const DECKE = { [M.tile]: 'ziegel', [M.biber]: 'ziegel', [M.spitz]: 'ziegel', [M.pfanne]: 'ziegel', [M.schiefer]: 'schiefer', [M.schuppe]: 'schiefer' };
// Was an der Wand rund um die Stelle am meisten vorkommt
export function stoff(g, it, o) {
  const [P, A, N, , W] = g.D,
    E = {},
    s = Math.max(1, Math.floor(g.n / 3000)),
    ton = (v) => Math.round(Math.sqrt(v < 0 ? 0 : v > 1 ? 1 : v) * 7),
    [ox, oy, oz] = o.p;
  for (let q = 0; q < g.n; q += s) {
    if (A[q * 16 + 3] >= 1) continue;
    const m = W[q] & 255,
      k = m === M.wood ? 'tc' : m === M.putz || m === M.feld ? 'pc' : m === M.stone || m === M.bruch || m === M.quader ? 'sc' : m >= M.verband && m < M.bruch ? 'bc' : m === M.stuelp ? 'wc' : DECKE[m];
    if (!k) continue;
    const i = q * 12,
      x = P[i],
      y = P[i + 1],
      z = P[i + 2],
      ax = P[i + 3] - x,
      ay = P[i + 4] - y,
      az = P[i + 5] - z,
      bx = P[i + 9] - x,
      by = P[i + 10] - y,
      bz = P[i + 11] - z,
      nah = (x - ox) ** 2 + (z - oz) ** 2 < 16 && Math.abs(y - oy - 1) < 3.5 ? 5 : 1,
      F = Math.sqrt((ay * bz - az * by) ** 2 + (az * bx - ax * bz) ** 2 + (ax * by - ay * bx) ** 2) * nah,
      c = q * 6 + 3,
      t = (ton(N[c]) * 9 + ton(N[c + 1])) * 9 + ton(N[c + 2]);
    let l = E[k];
    if (!l) l = E[k] = new Map();
    let e = l.get(t);
    if (!e) l.set(t, (e = [0, 0, 0, 0]));
    e[0] += F;
    e[1] += N[c] * F;
    e[2] += N[c + 1] * F;
    e[3] += N[c + 2] * F;
  }
  const best = (w) => {
      const l = [...(E[w]?.entries() || [])].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
      if (!l.length) return null;
      const e = l.reduce((a, b) => (b[0] > a[0] ? b : a));
      return { f: l.reduce((a, b) => a + b[0], 0), c: e.slice(1).map((v) => v / e[0]) };
    },
    r = rng(it.seed, 91),
    st = { pt: r.p(PAL.paint), wc: r.p(PAL.wood) };
  let wand = null;
  for (const w of ['tc', 'pc', 'sc', 'bc', 'wc']) {
    const b = best(w);
    if (!b) continue;
    st[w] = b.c;
    if (w !== 'tc' && (!wand || b.f > wand.f)) wand = { f: b.f, w };
  }
  const d = ['ziegel', 'schiefer'].map((k) => [k, best(k)]).filter((e) => e[1]).sort((a, b) => b[1].f - a[1].f)[0];
  if (d) (st.rk = d[0]), (st.rc = d[1].c);
  if (it.t === 'house' || it.t === 'barn') st.pt = look(it).pt;
  st.wand = wand?.w || 'pc'; // woraus die Wand meist besteht
  st.sc ??= r.p(PAL.stone);
  st.tc ??= r.p(PAL.timber);
  st.pc ??= r.p(PAL.plaster);
  if (!st.rc) (st.rk = 'schindel'), (st.rc = r.p(PAL.schindel));
  st.lt = mixc(st.sc, PAL.plaster[3], 0.3);
  return st;
}
// ---------- Bau ----------
// Fenster, Türen und ihre Rahmen, die die Öffnung berührt, verschwinden ganz, nicht nur zur Hälfte. Dahinter wird
// zugemauert, wo keine Wand war. Liefert das Flickwerk, noch ungeschnitten. zone: Umriss mit Rand
// schraeg: Aufruf für ein Fenster oder eine Tür auf einer anderen Wandfläche, etwa an einer vieleckigen Mühle
function schliessen(g, r, weg, zone, S, sd, { L: LA, K, B, m: mz }, schraeg = false) {
  const [P, A, N, Z, W] = g.D,
    { f } = r,
    [a0, a1, b0, b1] = zone,
    L = [], // Teile von Fenstern und Türen: [u0, u1, v0, v1, von, bis, Glas]
    L2 = [], // Zierrat, L3 Laub daran
    L3 = [],
    H = []; // Wandflächen
  for (let j = 0; j < mz; j++) {
    const o = j * 6;
    if (B[o] > a1 + 9 || B[o + 1] < a0 - 9 || B[o + 4] > 5 || B[o + 5] < -5) continue;
    const a = K[j * 2] * 16,
      kw = A[a + 3],
      [u, , w] = r.hin(A[a], A[a + 1], A[a + 2]),
      ende = K[j * 2 + 1];
    if (u < a0 - 9 || u > a1 + 9 || w < -5 || w > 5) continue;
    const tief = w < -1 || w > 2;
    for (let q = K[j * 2], e; q < ende; q = e) {
      const ph = (Z[q] >> 3) & 3;
      for (e = q + 1; e < ende && ((Z[e] >> 3) & 3) === ph; ) e++;
      // Zierrat auch: ein halbes Spalier oder eine Laterne ohne Dach sieht nach Fehler aus
      if (tief && (ph || kw >= 1)) continue;
      if ((ph === 2 && kw < 7) || (kw >= 1 && kw < 2 && !W[q])) {
        if (u < a0 - 3.5 || u > a1 + 3.5) continue;
        const k = kasten(LA, q, e);
        if (k[5] - k[4] < 1.4 && k[4] > -0.4 && k[5] < 1.5 && k[1] - k[0] < 2.6 && k[3] - k[2] < 3) (kw < 2 ? L2 : L3).push([...k.slice(0, 4), q, e, false]);
      } else if (ph === 1 || (kw >= 1 && kw < 2)) {
        const k = kasten(LA, q, e);
        if (k[4] > -0.95 && k[5] < 1.7 && k[1] - k[0] < 3.4 && k[3] - k[2] < 3.6) L.push([...k.slice(0, 4), q, e, kw >= 1 && kw < 2]);
      } else if (!ph && kw < 1)
        for (let i = q; i < e; i++) {
          const l = i * 6;
          if (LA[l + 4] < -0.6 || LA[l + 5] > 0.35 || LA[l] > a1 + 3 || LA[l + 1] < a0 - 3 || LA[l + 2] > b1 + 2 || LA[l + 3] < b0 - 1) continue;
          if (Math.abs(N[l] * f.s + N[l + 2] * f.c) < 0.8) continue;
          H.push([LA[l], LA[l + 1], LA[l + 2], LA[l + 3], (LA[l + 4] + LA[l + 5]) / 2, W[i] & 255, [N[l + 3], N[l + 4], N[l + 5]], i]);
        }
    }
  }
  // Was sich berührt, gehört zusammen
  const trifft = (a, b, m) => a[0] < b[1] + m && a[1] > b[0] - m && a[2] < b[3] + m && a[3] > b[2] - m,
    gruppen = (L, m) => {
      const o = [],
        frei = new Set(L);
      for (const l of L) {
        if (!frei.has(l) || !trifft(l, zone, -0.04)) continue;
        const T = [l];
        frei.delete(l);
        for (let i = 0; i < T.length; i++) for (const k of frei) if (trifft(T[i], k, m)) T.push(k), frei.delete(k);
        for (const l of T) weg.fill(1, l[4], l[5]);
        o.push(T);
      }
      return o;
    };
  for (const T of gruppen(L2, 0.03))
    for (const l of L3) {
      const [u, v] = [(l[0] + l[1]) / 2, (l[2] + l[3]) / 2];
      if (T.some((k) => u > k[0] - 0.12 && u < k[1] + 0.12 && v > k[2] - 0.12 && v < k[3] + 0.12)) weg.fill(1, l[4], l[5]);
    }
  const G0 = gruppen(L, 0.015),
    b = new G(sd);
  if (!G0.length) return b;
  // Farbe und Tiefe der Wand gleich neben dem Kasten k: das Obergeschoss darüber ist oft anders gestrichen
  const wand = (k) => {
    for (const m of [0.25, 1, 9]) {
      const farbe = new Map();
      const stoffe = new Map();
      for (const [p0, p1, q0, q1, t, mk, c] of H) {
        if (!mk || mk === M.box || t < -0.22) continue;
        // Balken im Fachwerk sind auch Holz, zählen aber nicht als Wand
        const F = (mk === M.wood ? 0.4 : 1) * (Math.min(p1, k[1] + m) - Math.max(p0, k[0] - m)) * (Math.min(q1, k[3] + (m < 9 ? 0 : m)) - Math.max(q0, k[2] - (m < 9 ? 0 : m)));
        if (F <= 0 || p1 < k[0] - m || p0 > k[1] + m) continue;
        stoffe.set(mk, (stoffe.get(mk) || 0) + F);
        const n = ((Math.round(c[0] * 100) * 128 + Math.round(c[1] * 100)) * 128 + Math.round(c[2] * 100)) * 256 + mk,
          e = farbe.get(n) || { m: mk, f: 0, c, t: 0 };
        e.f += F;
        e.t += t * F;
        farbe.set(n, e);
      }
      // erst der Stoff, dann seine häufigste Farbe: Bretter haben jedes eine eigene
      let mk = 0,
        e = null;
      for (const [k, F] of stoffe) if (!mk || F > stoffe.get(mk)) mk = k;
      for (const o of farbe.values()) if (o.m === mk && (!e || o.f > e.f)) e = o;
      if (e && (stoffe.get(mk) > 0.3 || m === 9)) return e;
    }
    return null;
  };
  // Wohin schaut die größte Fläche einer Gruppe? Liefert ihren Platz, wenn sie schräg zur Öffnung steht
  const eben = (T) => {
    const E = new Map();
    for (const l of T)
      for (let q = l[4]; q < l[5]; q++) {
        const n = N[q * 6] * f.s + N[q * 6 + 2] * f.c,
          i = q * 12;
        if (Math.abs(N[q * 6 + 1]) > 0.3 || n < 0.3) continue;
        const a = Math.atan2(N[q * 6] * f.c - N[q * 6 + 2] * f.s, n),
          k = Math.round(a * 12),
          F = hyp(P[i + 3] - P[i], P[i + 5] - P[i + 2]) * Math.abs(P[i + 10] - P[i + 1]) + hyp(P[i + 9] - P[i], P[i + 11] - P[i + 2]) * Math.abs(P[i + 4] - P[i + 1]);
        let e = E.get(k);
        if (!e) E.set(k, (e = [0, 0, 0, 0]));
        e[0] += F;
        e[1] += a * F;
        e[2] += ((P[i] + P[i + 6]) / 2) * F;
        e[3] += ((P[i + 2] + P[i + 8]) / 2) * F;
      }
    let b = null;
    for (const e of E.values()) if (!b || e[0] > b[0]) b = e;
    return b && b[0] > 0 && Math.abs(b[1] / b[0]) > 0.2 ? [b[2] / b[0], b[3] / b[0], b[1] / b[0]] : null;
  };
  for (const T of G0) {
    const s = !schraeg && eben(T);
    if (s) {
      const q = raum(new Frame(s[0], f.y, s[1], f.r + s[2]), 0),
        l2 = lage(g, q, 2),
        z = T.map((l) => kasten(l2.L, l[4], l[5])).reduce((a, k) => [Math.min(a[0], k[0]), Math.max(a[1], k[1]), Math.min(a[2], k[2]), Math.max(a[3], k[3])], [1e9, -1e9, 1e9, -1e9]);
      b.add(schliessen(g, q, weg, z, S, sd + 5, l2, true));
      continue;
    }
    // die Freitreppe geht mit ihrer Haustür
    const tr = g.out?.treppe;
    if (tr) {
      const [u, v, w] = r.hin(...tr.slice(2));
      if (Math.abs(w) < 1 && T.some((l) => u > l[0] - 0.1 && u < l[1] + 0.1 && v > l[2] - 0.6 && v < l[3])) weg.fill(1, tr[0], tr[1]);
    }
    const huelle = (T) => T.reduce((a, l) => [Math.min(a[0], l[0]), Math.max(a[1], l[1]), Math.min(a[2], l[2]), Math.max(a[3], l[3])], [1e9, -1e9, 1e9, -1e9]),
      F = (k) => (k[1] - k[0]) * (k[3] - k[2]),
      K = huelle(schraeg ? T.filter((l) => l[3] > 0.15) : T), // Trittstufen ragen über die Tür hinaus
      G1 = huelle(T.filter((l) => l[6])),
      gl = F(G1) > F(K) * 0.12 && G1[0] < G1[1] && G1[2] - K[2] < 0.55, // die Scheibe einer Tür zählt nicht
      k = gl ? G1 : K;
    // was auf dem Sims stand oder am Rahmen hing
    for (const l of [...L2, ...L3]) {
      const [u, v] = [(l[0] + l[1]) / 2, (l[2] + l[3]) / 2];
      if (l[1] - l[0] < 0.9 && l[3] - l[2] < 0.9 && u > K[0] - 0.05 && u < K[1] + 0.05 && v > K[2] - 0.1 && v < K[3] + 0.1) weg.fill(1, l[4], l[5]);
    }
    // auf den Putz gemalte Umrandung: ohne ihr Fenster ein leerer Rahmen
    const e = wand(!schraeg && K[3] > b1 && K[2] < b1 ? [K[0], K[1], b1 - 0.2, K[3]] : K);
    if (e)
      for (const h of H) if (h[4] > e.t / e.f + 0.008 && h[4] < 0.2 && h[0] > K[0] - 0.35 && h[1] < K[1] + 0.35 && h[2] > K[2] - 0.35 && h[3] < K[3] + 0.35 && (h[5] === M.putz || !h[5])) (weg[h[7]] = 1), (h[4] = 9);
    const m = gl ? -0.1 : 0.1, // die Scheibe ist etwas kleiner als ihr Loch, der Rahmen etwas größer
      [x0, x1, y0, y1] = [k[0] + m, k[1] - m, k[2] + m, k[3] - m];
    let fehlt = 0;
    // dicht genug für einen schmalen Streifen, der neben dem neuen Rahmen übrig bleibt
    if (x1 - x0 < 0.05 || y1 - y0 < 0.05) continue;
    const nu = Math.ceil((x1 - x0) / 0.12);
    for (let i = 0.02; i < 1 && fehlt < 2; i += 0.96 / nu) for (const j of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const u = lerp(x0, x1, i),
        v = lerp(y0, y1, j);
      if (!schraeg && u > a0 + 0.2 && u < a1 - 0.2 && v > b0 + 0.2 && v < b1 - 0.2) continue;
      fehlt += !H.some((h) => (h[5] || h[4] > -0.04) && h[0] < u + 0.02 && h[1] > u - 0.02 && h[2] < v + 0.02 && h[3] > v - 0.02 && h[4] < 0.3 && h[4] > -0.22);
    }
    if (fehlt < 2) continue;
    const t = e ? Math.min(0, e.t / e.f) - 0.02 : -0.05;
    if (!e || e.m === M.stone) masonry(b, { L: x1 - x0, at: (u, v, d) => r.at(x0 + u, y0 + v, d - 0.02) }, x1 - x0, 0, y1 - y0, S.sc, rng(sd, 9), { t: 0.14 });
    else if (e.m === M.wood || e.m === M.stuelp) {
      // Bretter wie nebenan
      const z = Math.max(1, Math.round((x1 - x0) / 0.3)),
        R = rng(sd, 8);
      b.qk = e.m;
      for (let i = 0; i < z; i++) {
        const [p, q] = [lerp(x0, x1, i / z), lerp(x0, x1, (i + 1) / z)],
          f = 0.92 + R() * 0.16;
        b.quad(r.at(p, y0, t), r.at(q, y0, t), r.at(q, y1, t), r.at(p, y1, t), e.c.map((v) => v * f), 0, null, b.house());
      }
      b.qk = 0;
    } else {
      b.qk = e.m === M.feld || e.m === M.feld + 1 ? M.putz : e.m;
      b.quad(r.at(x0, y0, t), r.at(x1, y0, t), r.at(x1, y1, t), r.at(x0, y1, t), e.c, 0, null, b.house());
      b.qk = 0;
    }
  }
  return b;
}
// Schneidet eine Öffnung an ihrem Platz o. Liefert {weg, neu, b}: weggeschnittene Vierecke, Reststücke, das neue Innere
export function schnitt(g, it, z, o, S, ruhig) {
  const { t, A } = mass(z),
    r = raum(o.f, o.st),
    { w, h, D, rand, durch } = o,
    fo = form(A.form, w, h),
    P = umriss(fo, A.unten ? -0.14 : 0),
    frei = [-w / 2 - rand, w / 2 + rand, A.unten ? -0.3 : -0.22, h + rand],
    opt = { durch, weg: new Uint8Array(g.n) },
    F0 = [schliessen(g, r, opt.weg, frei, S, z.s, (opt.wo = lage(g, r, 0, o.nah)))];
  if (durch) {
    const r2 = raum(new Frame(...r.at(0, 0, -D), o.f.r + Math.PI), -o.st);
    F0.push(schliessen(g, r2, opt.weg, [-frei[1], -frei[0], frei[2], frei[3]], S, z.s + 1, lage(g, r2, 1, o.nah)));
  }
  const { weg, neu, zahl } = schneide(g, r, P, durch ? -D - 0.5 : -D, 0.5, frei, opt),
    b = new G(z.s);
  b.hw = g.hw;
  b.fm = g.fm;
  for (const k of F0) {
    if (!k.n) continue;
    const e = schneide(k, r, P, durch ? -D - 0.5 : -D, 0.5, frei, { durch });
    fuege(k, e.weg, e.neu);
    neu.add(k);
  }
  t.bau({ g: b, m: { at: r.at, L: w }, r: rng(z.s, 1), R: (...k) => rng(z.s, ...k), S, A, v: z.v || 0, w, h, D, st: o.st, sag: o.sag, F: fo, P, it, still: ruhig });
  // Hinter der Wandflucht schneit es nicht hinein
  const B = b.D[0];
  for (let q = 0; q < b.n; q++) {
    const a = q * 12,
      m = (i) => (B[a + i] + B[a + i + 3] + B[a + i + 6] + B[a + i + 9]) / 4;
    if (r.hin(m(0), m(1), m(2))[2] < -0.3) b.D[3][q] |= UNTER;
  }
  return { weg, neu, b, zahl, r, frei };
}
// Nebensachen des Baus, die an der Stelle hingen: Lichter, Sitzplätze, Hindernisse, bewegte Schilder
function raeumen(out, { r, frei: [a0, a1, b0, b1] }, o) {
  const drin = (x, y, z, m = 0) => {
      const [u, v, w] = r.hin(x, y ?? r.f.y + 1, z);
      return u > a0 - m && u < a1 + m && v > b0 - 0.2 && v < b1 && w < 1.5 && w > (o.durch ? -o.D - 1.5 : -o.D);
    },
    sieb = (k, f) => out[k]?.length && (out[k] = out[k].filter((e) => !f(e)));
  sieb('lamps', (e) => drin(e[0], e[3], e[1]));
  sieb('obst', (e) => drin(e[0], e[3], e[1], o.durch ? e[2] * 0.6 : 0));
  sieb('seats', (e) => drin(e.x, e.y, e.z));
  sieb('fire', (e) => drin(e[0], e[1], e[2]));
  sieb('anim', (a) => drin(...a.p));
  if (Array.isArray(out.fen))
    sieb('fen', (e) => {
      if (!Array.isArray(e) || !e[0]?.at) return false;
      const q = e[0].at(e[1], e[2] + (e[4] || 0) / 2, 0);
      return drin(...q, 0.2);
    });
}
export function nach(g, it, c) {
  const L = it.um.off;
  if (!L?.length || !geht(it)) return;
  const F = new Frame(it.x, c.y0, it.z, it.rot || 0);
  let S = null;
  L.forEach((z, i) => {
    const t = LOCH.get(z.k);
    if (!t) return; // aus einer neueren Fassung: bleibt gespeichert
    const o = sitz(g, z, c.h, F);
    if (!o) return;
    S ??= stoff(g, it, o);
    const e = schnitt(g, it, z, o, S, !!c.lo);
    fuege(g, e.weg, e.neu, e.b);
    raeumen(g.out, e, o);
    for (const k of ['lamps', 'smoke', 'fire', 'anim', 'obst', 'seats']) if (e.b.out[k]?.length) (g.out[k] ??= []).push(...e.b.out[k]);
    const { x, y, z: fz, r } = o.f;
    (g.out.loch ??= []).push({ i, k: z.k, x, y, z: fz, r, w: o.w, h: o.h, D: o.D, st: o.st, durch: o.durch, n: o.n });
  });
}
for (const t of LOECHER) t.abbild = () => abbild(t);
// ---------- Speichern und Umbauen ----------
const r3 = (v) => Math.round(v * 1000) / 1000 || 0;
// Eintrag für it.um.off, gemessen vom Gebäude aus
export function merken(F, z, o) {
  const a = o.p[0] - F.x,
    b = o.p[2] - F.z,
    { rd, ...q } = z;
  void rd;
  return { ...q, p: [r3(a * F.c - b * F.s), r3(o.p[1] - F.y), r3(a * F.s + b * F.c)], n: [r3(o.n[0] * F.c - o.n[2] * F.s), 0, r3(o.n[0] * F.s + o.n[2] * F.c)], ...(o.rund ? { rd: o.rund } : {}) };
}
// Bild für die Leiste: ein Stück Haus mit der Öffnung darin
export function abbild(t) {
  const A = t.werte[0],
    g = new G(4),
    f = new Frame(),
    B = A.w / 2 + 0.7,
    H = A.h + (A.unten ? 0.75 : 1.3),
    T = A.durch ? 2.4 : 2,
    st = { sc: PAL.stone[0], tc: PAL.timber[1], pc: PAL.plaster[0], bc: PAL.stone[0], wc: PAL.wood[1], pt: PAL.paint[0], rk: 'ziegel', rc: PAL.ziegel[0], lt: mixc(PAL.stone[0], PAL.plaster[3], 0.3), wand: 'pc' },
    y = A.unten ? 0.06 : 0.55;
  g.qk = M.putz;
  for (const [a, b] of [[[-B, 0], [B, 0]], [[B, 0], [B, -T]], [[B, -T], [-B, -T]], [[-B, -T], [-B, 0]]]) g.quad(f.p(a[0], 0, a[1]), f.p(b[0], 0, b[1]), f.p(b[0], H, b[1]), f.p(a[0], H, a[1]), st.pc, 0, [0, H / 2, -T / 2]);
  g.quad(f.p(-B, H, 0), f.p(B, H, 0), f.p(B, H, -T), f.p(-B, H, -T), st.tc, 0, [0, 0, -T / 2]);
  g.qk = 0;
  for (const v of [H - 0.12]) g.box(f, 0, v, -T / 2, B * 2 + 0.2, 0.2, T + 0.2, st.tc);
  const o = { f: new Frame(0, y, 0, 0), n: [0, 0, 1], p: [0, y, 0], w: A.w, h: A.h, D: A.durch ? T : Math.min(A.d, T - 0.3), st: 0, sag: 0, rand: A.rand ?? 0.26, rund: 0, durch: !!A.durch },
    e = schnitt(g, { seed: 3, t: 'house' }, { k: t.k, s: 5, v: 0 }, o, st, false);
  fuege(g, e.weg, e.neu, e.b);
  return g;
}
