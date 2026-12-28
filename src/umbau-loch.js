// Öffnungen im Gebäude: Durchgänge, Bogengänge, Nischen, Loggien, große Fenster und Türen, wirklich in die Wand geschnitten.
// it.um.off = [{ k, s, p, n, v?, g?, rd? }]: Kennung aus umbau-loch-teile.js, Zufallszahl, Stelle und Flächenrichtung vom
// Gebäude aus (Ursprung Mitte des Dings auf Höhe c.y0, gedreht mit it.rot), Spielart, Größe, Halbmesser einer runden Wand.
// p liegt unten in der Mitte der Öffnung. Was bis zum Boden reicht, richtet seine Höhe selbst nach der Wiese davor.
// Arbeitet nur am fertigen Modell und kennt keine Bauart. Findet eine Öffnung keinen Platz mehr, sucht sie den nächsten,
// sonst bleibt sie gespeichert und kommt wieder, sobald es passt. Was gebaut wurde, steht in g.out.loch.
//   umbau-loch-schnitt.js schneidet, umbau-loch-teile.js baut das Innere, umbau-loch-hand.js ist die Bedienung
import { G, Frame, M } from './geo.js';
import { clamp, hyp, rng, mixc, lerp, FOOT } from './util.js';
import { PAL, masonry } from './parts.js';
import { look } from './join.js';
import { TEILE, FREI } from './extra.js';
import { WL } from './shade.js';
import { platz, stellen, strahl, plus, dot, hin } from './zutat-ort.js';
import { raum, schneide, fuege } from './umbau-loch-schnitt.js';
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
export function flaechen(g, P, N, R) {
  const [Q, A, NN] = g.D,
    n = g.n,
    L = new Int32Array(n);
  let k = 0;
  for (let q = 0; q < n; q++) {
    if (A[q * 16 + 3] >= 2) continue;
    if (P) {
      let a = 1e9,
        b = -1e9;
      for (let i = q * 12; i < q * 12 + 12; i += 3) {
        const u = (Q[i] - P[0]) * N[2] - (Q[i + 2] - P[2]) * N[0];
        if (u < a) a = u;
        if (u > b) b = u;
      }
      if (a > R || b < -R) continue;
    }
    L[k++] = q;
  }
  const p = new Float32Array(k * 12),
    a = new Int16Array(k * 16),
    m = new Float32Array(k * 16),
    b = { min: { x: 1e9, y: 1e9, z: 1e9 }, max: { x: -1e9, y: -1e9, z: -1e9 } };
  for (let i = 0; i < k; i++) {
    const q = L[i];
    for (let j = 0; j < 12; j += 3) {
      const x = (p[i * 12 + j] = Q[q * 12 + j]),
        y = (p[i * 12 + j + 1] = Q[q * 12 + j + 1]),
        z = (p[i * 12 + j + 2] = Q[q * 12 + j + 2]);
      if (x < b.min.x) b.min.x = x;
      if (x > b.max.x) b.max.x = x;
      if (y < b.min.y) b.min.y = y;
      if (y > b.max.y) b.max.y = y;
      if (z < b.min.z) b.min.z = z;
      if (z > b.max.z) b.max.z = z;
    }
    for (let j = 0; j < 3; j++) m[i * 16 + j] = NN[q * 6 + j];
  }
  return { attributes: { position: { array: p }, aP: { array: a }, normal: { array: m } }, boundingBox: b, userData: { n: k } };
}
// Szene wie in zutat-ort.js. h: Bodenhöhe, F: Ursprung des Gebäudes
// out: Nebensachen des Modells, daraus zählen vorhandene Öffnungen und was davor steht
export const szeneVon = (K, h, F, out) => {
  const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const { boundingBox: { min: a, max: c } } of K) [a.x, a.y, a.z].forEach((v, i) => (b[i] = Math.min(b[i], v))), [c.x, c.y, c.z].forEach((v, i) => (b[i + 3] = Math.max(b[i + 3], v)));
  return { W: { T: { h } }, K, b, F, loch: out?.loch, obst: out?.obst };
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
    if (k < 3) return 'eng';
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
  return k > 3 ? '' : 'hoch';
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
  // Ein Durchgang bleibt frei: kein Gestell und kein Trog vor den Mündungen
  if (durch)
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
  let o = passt(szeneVon([flaechen(g, P, N, w / 2 + 1.7)], h, F, g.out), z, P, N, z.rd);
  if (o) return o;
  return suche(szeneVon([flaechen(g)], h, F, g.out), z, P, N);
}
// Die nächste gute Stelle im Umkreis von R, in ungefähr derselben Richtung
export function suche(S, z, P, N, R = 5, max = 24, schritt = 0.6) {
  let k = 0;
  for (const [, p, n] of stellen(S, 'wand', P, R, schritt)) {
    if (dot(n, N) < 0.3) continue;
    const o = passt(S, z, p, n);
    if (o) return o;
    if (++k > max) return null;
  }
  return null;
}
// ---------- Farben und Stoffe ----------
const DECKE = { [M.tile]: 'ziegel', [M.biber]: 'ziegel', [M.spitz]: 'ziegel', [M.pfanne]: 'ziegel', [M.schiefer]: 'schiefer', [M.schuppe]: 'schiefer' };
// Was an der Wand rund um die Stelle am meisten vorkommt
export function stoff(g, it, o) {
  const [P, A, N, S, W] = g.D,
    E = {},
    s = Math.max(1, Math.floor(g.n / 3000));
  for (let q = 0; q < g.n; q += s) {
    if (A[q * 16 + 3] >= 1) continue;
    const m = W[q] & 255,
      k = m === M.wood ? 'tc' : m === M.putz || m === M.feld ? 'pc' : m === M.stone || m === M.bruch || m === M.quader ? 'sc' : m >= M.verband && m < M.bruch ? 'bc' : m === M.stuelp ? 'wc' : DECKE[m];
    if (!k) continue;
    const i = q * 12,
      a = [P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]],
      b = [P[i + 9] - P[i], P[i + 10] - P[i + 1], P[i + 11] - P[i + 2]],
      nah = hyp(P[i] - o.p[0], P[i + 2] - o.p[2]) < 4 && Math.abs(P[i + 1] - o.p[1] - 1) < 3.5 ? 5 : 1,
      F = hyp(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) * nah,
      c = [N[q * 6 + 3], N[q * 6 + 4], N[q * 6 + 5]],
      t = c.reduce((a, v) => a * 9 + Math.round(Math.sqrt(clamp(v, 0, 1)) * 7), 0),
      e = ((E[k] ??= {})[t] ??= [0, 0, 0, 0]);
    e[0] += F;
    for (let j = 0; j < 3; j++) e[j + 1] += c[j] * F;
  }
  const best = (w) => {
      const l = Object.values(E[w] || {});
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
function schliessen(g, r, weg, zone, S, sd) {
  const [P, A, N, Z, W] = g.D,
    { f } = r,
    [a0, a1, b0, b1] = zone,
    L = [], // Teile von Fenstern und Türen: [u0, u1, v0, v1, von, bis, Glas]
    L2 = [], // Zierrat, L3 Laub daran
    L3 = [],
    H = []; // Wandflächen
  const kasten = (q, e) => {
    const k = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    for (let i = q * 12; i < e * 12; i += 3) {
      const [u, v, w] = r.hin(P[i], P[i + 1], P[i + 2]);
      if (u < k[0]) k[0] = u;
      if (u > k[1]) k[1] = u;
      if (v < k[2]) k[2] = v;
      if (v > k[3]) k[3] = v;
      if (w < k[4]) k[4] = w;
      if (w > k[5]) k[5] = w;
    }
    return k;
  };
  for (let q = 0, e; q < g.n; q = e) {
    const kw = A[q * 16 + 3],
      x = A[q * 16],
      y = A[q * 16 + 1],
      z = A[q * 16 + 2],
      ph = (Z[q] >> 3) & 3;
    for (e = q + 1; e < g.n && A[e * 16 + 3] === kw && A[e * 16] === x && A[e * 16 + 1] === y && A[e * 16 + 2] === z && ((Z[e] >> 3) & 3) === ph; ) e++;
    const [u, , w] = r.hin(x, y, z);
    if (u < a0 - 9 || u > a1 + 9 || w < -5 || w > 5) continue;
    const tief = w < -1 || w > 2;
    // Zierrat auch: ein halbes Spalier oder eine Laterne ohne Dach sieht nach Fehler aus
    if (tief && (ph || kw >= 1)) continue;
    if ((ph === 2 && kw < 7) || (kw >= 1 && kw < 2 && !W[q])) {
      if (u < a0 - 3.5 || u > a1 + 3.5) continue;
      const k = kasten(q, e);
      if (k[5] - k[4] < 1.4 && k[4] > -0.4 && k[5] < 1.5 && k[1] - k[0] < 2.6 && k[3] - k[2] < 3) (kw < 2 ? L2 : L3).push([...k.slice(0, 4), q, e, false]);
    } else if (ph === 1 || (kw >= 1 && kw < 2)) {
      const k = kasten(q, e);
      if (k[4] > -0.95 && k[5] < 1.7 && k[1] - k[0] < 3.4 && k[3] - k[2] < 3.6) L.push([...k.slice(0, 4), q, e, kw >= 1 && kw < 2]);
    } else if (!ph && kw < 1)
      for (let i = q; i < e; i++) {
        if (Math.abs(N[i * 6] * f.s + N[i * 6 + 2] * f.c) < 0.8) continue;
        const t = (P[i * 12] - f.x) * f.s + (P[i * 12 + 2] - f.z) * f.c;
        if (t < -0.8 || t > 0.6) continue;
        const k = kasten(i, i + 1);
        if (k[4] < -0.6 || k[5] > 0.35 || k[0] > a1 + 3 || k[1] < a0 - 3 || k[2] > b1 + 2 || k[3] < b0 - 1) continue;
        const m = W[i] & 255;
        H.push([...k.slice(0, 4), (k[4] + k[5]) / 2, m, [N[i * 6 + 3], N[i * 6 + 4], N[i * 6 + 5]]]);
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
  let stein = 0;
  const farbe = new Map();
  for (const [p0, p1, q0, q1, t, m, c] of H) {
    if (!m || m === M.wood || m === M.box || t < -0.22) continue;
    if (m === M.stone) stein += (p1 - p0) * (q1 - q0);
    const n = m + '|' + c.map((v) => v.toFixed(2)),
      e = farbe.get(n) || { m, f: 0, c, t: 0 },
      F = (p1 - p0) * (q1 - q0);
    e.f += F;
    e.t += t * F;
    farbe.set(n, e);
  }
  const e = [...farbe.values()].sort((x, y) => y.f - x.f)[0],
    t = e ? Math.min(0, e.t / e.f) - 0.02 : -0.05;
  for (const T of G0) {
    const huelle = (T) => T.reduce((a, l) => [Math.min(a[0], l[0]), Math.max(a[1], l[1]), Math.min(a[2], l[2]), Math.max(a[3], l[3])], [1e9, -1e9, 1e9, -1e9]),
      F = (k) => (k[1] - k[0]) * (k[3] - k[2]),
      K = huelle(T),
      G1 = huelle(T.filter((l) => l[6])),
      gl = F(G1) > F(K) * 0.12 && G1[0] < G1[1] && G1[2] - K[2] < 0.55, // die Scheibe einer Tür zählt nicht
      k = gl ? G1 : K;
    // was auf dem Sims stand oder am Rahmen hing
    for (const l of [...L2, ...L3]) {
      const [u, v] = [(l[0] + l[1]) / 2, (l[2] + l[3]) / 2];
      if (l[1] - l[0] < 0.9 && l[3] - l[2] < 0.9 && u > K[0] - 0.05 && u < K[1] + 0.05 && v > K[2] - 0.1 && v < K[3] + 0.1) weg.fill(1, l[4], l[5]);
    }
    const m = gl ? -0.1 : 0.1, // die Scheibe ist etwas kleiner als ihr Loch, der Rahmen etwas größer
      [x0, x1, y0, y1] = [k[0] + m, k[1] - m, k[2] + m, k[3] - m];
    let fehlt = 0;
    // dicht genug für einen schmalen Streifen, der neben dem neuen Rahmen übrig bleibt
    if (x1 - x0 < 0.05 || y1 - y0 < 0.05) continue;
    const nu = Math.ceil((x1 - x0) / 0.12);
    for (let i = 0.02; i < 1; i += 0.96 / nu) for (const j of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const u = lerp(x0, x1, i),
        v = lerp(y0, y1, j);
      if (u > a0 + 0.2 && u < a1 - 0.2 && v > b0 + 0.2 && v < b1 - 0.2) continue;
      fehlt += !H.some((h) => (h[5] || h[4] > -0.04) && h[0] < u + 0.02 && h[1] > u - 0.02 && h[2] < v + 0.02 && h[3] > v - 0.02 && h[4] < 0.3 && h[4] > -0.22);
    }
    if (fehlt < 2) continue;
    if (!e || stein > e.f) masonry(b, { L: x1 - x0, at: (u, v, d) => r.at(x0 + u, y0 + v, d - 0.02) }, x1 - x0, 0, y1 - y0, S.sc, rng(sd, 9), { t: 0.14 });
    else {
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
    F0 = [schliessen(g, r, opt.weg, frei, S, z.s)];
  if (durch) F0.push(schliessen(g, raum(new Frame(...r.at(0, 0, -D), o.f.r + Math.PI), -o.st), opt.weg, [-frei[1], -frei[0], frei[2], frei[3]], S, z.s + 1));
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
