// Stadtmauer und Gebäude: wo eine Mauer an einem Bauwerk endet, wer sich an sie lehnt, wo sich zwei Mauern treffen.
// Rechnet nur mit Grundriss, Höhe und Seiten, kennt also auch Bauwerke, die es noch nicht gibt. Nichts davon wird gespeichert,
// es folgt aus der Lage. Gezeichnet wird in fort-anbau.js.
import { hyp, FOOT, half, clamp } from './util.js';
import { Frame } from './geo.js';
import { WL } from './shade.js';
import { single, roofY, loc } from './join.js';
import { eckpunkte, umkreis } from './fluegel.js';
// ---------- Grundrisse ----------
// Ecken eines Bauwerks im Umlauf, runde als { r }
export function umriss(b) {
  if (b.poly) return b;
  if (b.r) return { x: b.x, z: b.z, r: b.r };
  const f = new Frame(b.x, 0, b.z, b.rot || 0),
    [u, v] = half(b);
  if (b.fluegel) return { x: b.x, z: b.z, um: 1, poly: eckpunkte(b).map(([a, c]) => ((p) => [p[0], p[2]])(f.p(a, 0, c))) }; // um: Ecken im Umlauf, darf einspringen
  return { x: b.x, z: b.z, poly: [[-u, v], [u, v], [u, -v], [-u, -v]].map(([a, c]) => ((p) => [p[0], p[2]])(f.p(a, 0, c))) };
}
// Eine Gerade durch einen Grundriss: [Eintritt, Austritt] längs t samt Wandrichtung dort, null: daneben
export function durch(U, x, z, tx, tz) {
  if (U.r) {
    const a = U.x - x,
      b = U.z - z,
      m = a * tx + b * tz,
      q = U.r * U.r - (a * tz - b * tx) ** 2;
    if (q <= 0) return null;
    const w = Math.sqrt(q),
      n = (u) => [(x + tx * u - U.x) / U.r, (z + tz * u - U.z) / U.r];
    return { a: m - w, b: m + w, na: n(m - w), nb: n(m + w) };
  }
  let o = null;
  const P = U.poly;
  for (let i = 0; i < P.length; i++) {
    const p = P[i],
      q = P[(i + 1) % P.length],
      ex = q[0] - p[0],
      ez = q[1] - p[1],
      D = tx * ez - tz * ex;
    if (Math.abs(D) < 1e-7) continue;
    const u = ((p[0] - x) * ez - (p[1] - z) * ex) / D,
      s = ((p[0] - x) * tz - (p[1] - z) * tx) / D;
    if (s < 0 || s > 1) continue;
    const l = hyp(ex, ez),
      k = U.um ? 1 : (U.x - p[0]) * -ez + (U.z - p[1]) * ex > 0 ? -1 : 1,
      n = [(-ez / l) * k, (ex / l) * k];
    o ??= { a: u, b: u, na: n, nb: n };
    if (u < o.a) (o.a = u), (o.na = n);
    if (u > o.b) (o.b = u), (o.nb = n);
  }
  return o && o.b - o.a > 1e-4 ? o : null;
}
const huelle = (p) => {
  p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const h = (l) => {
    const o = [];
    for (const q of l) {
      while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (q[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (q[0] - o.at(-2)[0]) <= 0) o.pop();
      o.push(q);
    }
    o.pop();
    return o;
  };
  return [...h(p), ...h(p.reverse())];
};
const BURG = new Set(['fortw', 'fortt', 'fortg', 'festm']);
// Alles, woran eine Mauer enden kann: jedes Bauwerk einzeln, eine Burg als Ganzes. virt: Teile zusammengesetzter Dinge
export function bauwerke(items, virt) {
  const o = [],
    B = new Map();
  for (const b of [...items, ...virt]) {
    if (b.of !== undefined && BURG.has(b.t) && !b.terr) (B.get(b.of) || B.set(b.of, []).get(b.of)).push(b);
    else if (FOOT[b.t] && b.x !== undefined && (b.w || b.r)) o.push({ b, U: null, id: b.id, x: b.x, z: b.z, R: b.fluegel ? umkreis(b) : b.r || hyp(b.w, b.d) / 2, kern: b.fluegel?.length ? umriss({ ...b, fluegel: null }) : null }); // kern: das Haus ohne Flügel
  }
  for (const [id, l] of B) {
    const P = huelle(l.flatMap((p) => p.pts || [[p.x, p.z]])),
      x = P.reduce((s, p) => s + p[0], 0) / P.length,
      z = P.reduce((s, p) => s + p[1], 0) / P.length;
    if (P.length < 3) continue;
    // was im Hof steht, gehört zur Burg
    for (let i = o.length - 1; i >= 0; i--) if (o[i].b.of === id) o.splice(i, 1);
    o.push({ b: { t: 'burg', id }, U: { x, z, poly: P }, id, x, z, R: Math.max(...P.map((p) => hyp(p[0] - x, p[1] - z))) });
  }
  for (const q of o) q.U ??= umriss(q.b);
  return o;
}
// Trägt das Bauwerk eine Tür zum Wehrgang? Höhe der Wand über einer Stelle, -1e9: unbekannt oder zu niedrig
const HAUS = { house: 1, barn: 1 };
export function wandhoehe(b, y0, x, z) {
  if (HAUS[b.t]) {
    const P = single(b, y0);
    return roofY(P, ...loc(P, x, z));
  }
  return b.t === 'tower' ? y0 + b.h * 2.6 : b.t === 'keep' ? y0 + Math.max(2, b.h) * 2.7 : -1e9;
}
// ---------- Schnitte ----------
export const PODEST = { bogen: 0.62, holz: 0.55 }; // so weit ragt der Wehrgang zur Stadt über
// Wo trennt ein Bauwerk die Mauer? E: Kanten aus layout, geo: { h(x, z), base(b) }
// art: tuer = Pforte in die Hauswand, turm = Endturm davor, null in a oder b: dort geht die Mauer nicht weiter
export function schnitte(E, th, H, bau, geo) {
  const o = E.map(() => []);
  if (!geo) return o;
  for (const q of bau)
    for (const e of E) {
      const mx = q.x - e.a[0],
        mz = q.z - e.a[1],
        u = mx * e.tx + mz * e.tz,
        d = Math.abs(mx * e.tz - mz * e.tx);
      if (d > q.R || u < -q.R - 0.1 || u > e.L + q.R + 0.1) continue;
      const l = [0, th, -th, -th - 0.62].map((v) => durch(q.U, e.a[0] + e.nx * v, e.a[1] + e.nz * v, e.tx, e.tz)),
        m = l[0];
      if (!m || !l[1] || !l[2]) continue; // streift nur: die Mauer läuft durch
      const f = l.filter(Boolean),
        a = Math.max(...f.map((v) => v.a)),
        b = Math.min(...f.map((v) => v.b));
      if (b - a < 0.8 || b < 0.05 || a > e.L - 0.05) continue;
      const at = (v) => [e.a[0] + e.tx * v, e.a[1] + e.tz * v],
        hier = a > 0.05,
        dort = b < e.L - 0.05;
      let art = q.b.t === 'tower' || q.b.t === 'keep' ? 'tuer' : 'turm';
      // Pforte und Schale kennen nur das Haus selbst: wo die Mauer auf einen Flügel trifft, steht ein Turm davor
      const k0 = q.kern && durch(q.kern, ...e.a, e.tx, e.tz);
      if (q.kern && !(k0 && Math.abs(k0.a - m.a) + Math.abs(k0.b - m.b) < 0.1));
      else if (HAUS[q.b.t] || art === 'tuer') {
        const y0 = geo.base(q.b),
          ok = (v, s) => {
            const p = at(v + s * 0.35);
            return wandhoehe(q.b, y0, ...p) > Math.max(geo.h(...at(v - s * 0.4)), WL + 0.3) + (e.h ?? H) + 1.85;
          };
        if ((!hier || ok(m.a, 1)) && (!dort || ok(m.b, -1))) art = 'tuer';
        // das Haus ist zu niedrig: die Mauer geht darüber hinweg, es lehnt auf beiden Seiten an ihr
        // Endet sie aber in ihm, schließt ein Turm sie ab
        else if (HAUS[q.b.t] && hier && dort) continue;
        else art = 'turm';
      }
      o[e.i].push({ a, b, hier, dort, art, id: q.id, t: q.b.t, pa: at(m.a), pb: at(m.b), na: m.na, nb: m.nb });
    }
  for (const l of o) {
    l.sort((p, q) => p.a - q.a);
    for (let i = 1; i < l.length; i++)
      if (l[i].a < l[i - 1].b + 0.5) {
        // zwei Bauwerke hintereinander: dazwischen steht keine Mauer
        if (l[i].b > l[i - 1].b) Object.assign(l[i - 1], { b: l[i].b, dort: l[i].dort, pb: l[i].pb, nb: l[i].nb, id2: l[i].id, art2: l[i].art, t2: l[i].t });
        l.splice(i--, 1);
      }
  }
  return o;
}
// Ein offenes Ende kurz vor einem Bauwerk oder einer Mauer wird bis hinein verlängert
export function strecken(P, k, bau, mauern) {
  const p = k ? P.at(-1) : P[0],
    q = k ? P.at(-2) : P[1],
    l = hyp(p[0] - q[0], p[1] - q[1]) || 1,
    tx = (p[0] - q[0]) / l,
    tz = (p[1] - q[1]) / l;
  let b = null;
  const neu = (s, tief) => {
    if (s > -0.6 && s < 1.7 && (!b || s < b.s)) b = { s, tief };
  };
  for (const o of bau) {
    if (hyp(o.x - p[0], o.z - p[1]) > o.R + 2) continue;
    const m = durch(o.U, p[0], p[1], tx, tz);
    if (m && m.b > 0) neu(m.a, Math.min(1.6, m.b - m.a));
  }
  for (const L of mauern)
    for (let i = 1; i < L.P.length; i++) {
      const x = kreuz(p[0] - tx * 1.6, p[1] - tz * 1.6, p[0] + tx * (L.th + 1.8), p[1] + tz * (L.th + 1.8), L.P[i - 1], L.P[i]);
      if (x) neu(x.s * (L.th + 3.4) - 1.6, 0);
    }
  if (!b || (b.s <= 0 && b.tief)) return;
  const n = [p[0] + tx * (b.s + b.tief), p[1] + tz * (b.s + b.tief), ...p.slice(2)];
  k ? (P[P.length - 1] = n) : (P[0] = n);
}
// Schnittpunkt zweier Strecken: s, t in 0..1
export function kreuz(ax, az, bx, bz, p, q) {
  const dx = bx - ax,
    dz = bz - az,
    ex = q[0] - p[0],
    ez = q[1] - p[1],
    D = dx * ez - dz * ex;
  if (Math.abs(D) < 1e-6) return null;
  const s = ((p[0] - ax) * ez - (p[1] - az) * ex) / D,
    t = ((p[0] - ax) * dz - (p[1] - az) * dx) / D;
  return s < 0 || s > 1 || t < 0 || t > 1 ? null : { s, t, x: ax + dx * s, z: az + dz * s, sn: Math.abs(D) / (hyp(dx, dz) * hyp(ex, ez) || 1) };
}
// ---------- Höhen eines Mauerstücks ----------
// Die Mauer folgt dem Hang in ganzen Stufen: runs [{ a, b, y Wehrgang, lo tiefster Boden }], arches: Bögen im Wasser
export function laeufe(it, h) {
  const [A, B] = it.pts,
    L = hyp(B[0] - A[0], B[1] - A[1]),
    dx = (B[0] - A[0]) / L,
    dz = (B[1] - A[1]) / L,
    nx = -dz * it.si,
    nz = dx * it.si,
    th = it.th,
    D = 2 * th,
    gr = (u, o) => h(A[0] + dx * u + nx * (th + o), A[1] + dz * u + nz * (th + o)),
    N = Math.max(1, Math.round(L / 2.1)),
    runs = [],
    arches = [],
    bay = [...Array(N)].map((_, i) => {
      const u = ((i + 0.5) * L) / N,
        l = [gr(u, 0.3), gr(u, -th), gr(u, -D - 0.3), gr((i * L) / N, -th), gr(((i + 1) * L) / N, -th)];
      return { lo: Math.min(...l), g: l.reduce((a, b) => a + b) / 5, wet: Math.min(l[0], l[1], l[2]) < WL - 0.2 };
    });
  let lev = null;
  bay.forEach((b, i) => {
    const t = Math.max(b.g, WL + 0.3);
    if (lev === null) lev = Math.round(t * 5) / 5;
    else if (Math.abs(t - lev) > 0.42) lev += Math.round((t - lev) / 0.5) * 0.5 || Math.sign(t - lev) * 0.5;
    const q = runs.at(-1);
    if (q && Math.abs(q.y - lev - it.h) < 0.01) {
      q.b = ((i + 1) * L) / N;
      q.lo = Math.min(q.lo, b.lo);
    } else runs.push({ a: (i * L) / N, b: ((i + 1) * L) / N, y: lev + it.h, lo: b.lo });
  });
  // Wasser: zusammenhängende nasse Stücke bekommen Bögen
  for (let i = 0; i < N; ) {
    if (!bay[i].wet) {
      i++;
      continue;
    }
    let j = i;
    while (j < N && bay[j].wet) j++;
    const a = (i * L) / N,
      b = (j * L) / N,
      n = Math.max(1, Math.round((b - a) / 3.1)),
      s = (b - a) / n;
    for (let k = 0; k < n; k++) arches.push({ u: a + (k + 0.5) * s, w: Math.min(2.5, s - 0.75) });
    i = j;
  }
  return { L, dx, dz, nx, nz, runs, arches, gr };
}
// Breite des Podests auf der Stadtseite, wie in fortw
export const podest = (it) => (it.st === 'palisade' ? Math.max(0, 1.47 - 2 * it.th) : it.low || it.h < 3 ? 0 : PODEST[it.inn] || 0);
// ---------- Körper der Mauer für die Gebäude daneben ----------
// Bauwerke fragen damit über ctx.hit, wo kein Fenster hingehört, und world.js nimmt heraus, was in Mauer oder Wehrgang ragt
export function koerper(it, h) {
  const { L, dx, dz, nx, nz, runs } = laeufe(it, h),
    [A] = it.pts,
    o0 = -it.th - podest(it),
    luft = it.low ? 1.1 : it.st === 'palisade' ? 0.5 : it.dk === 'offen' ? 2.1 : 3.4,
    top = (u) => (runs.find((r) => u <= r.b) || runs.at(-1)).y + (it.st === 'palisade' ? 0 : luft);
  return {
    x: A[0] + (dx * L) / 2,
    z: A[1] + (dz * L) / 2,
    R: L / 2 + 2,
    in(x, y, z, m = 0, mu = 0) {
      const a = x - A[0],
        b = z - A[1],
        u = a * dx + b * dz,
        o = a * nx + b * nz;
      return u > -mu && u < L + mu && o > o0 - m && o < it.th + m && y < top(clamp(u, 0, L));
    },
  };
}
// Schildmauer vor einem Haus: davor sind keine Fenster und Türen
export function schirm(it) {
  const vor = (x, z, m) => (l) => (x - l.x) * l.nx + (z - l.z) * l.nz > it.th * 0.4 - m;
  return { x: it.x, z: it.z, R: it.w + it.d, in: (x, y, z, m = 0) => it.li[it.in ? 'every' : 'some'](vor(x, z, m)) && y < it.yk + (it.kr ? 0.9 : 0.1) && y > -99 };
}
// Nimmt aus einem fertigen Bauplan alle kleinen Teile, die in einem der Körper liegen
export function raus(g, K) {
  const [P, A, N, S, W] = g.D,
    n = g.n;
  let k = 0,
    k0 = 0;
  for (let q = 0; q < n; ) {
    const a = q * 16,
      x = A[a],
      y = A[a + 1],
      z = A[a + 2],
      w = A[a + 3];
    let e = q + 1;
    while (e < n && A[e * 16 + 3] === w && A[e * 16] === x && A[e * 16 + 1] === y && A[e * 16 + 2] === z) e++;
    let weg = false;
    for (const b of K)
      if (Math.abs(x - b.x) < b.R && Math.abs(z - b.z) < b.R && b.in(x, y, z, -0.04)) {
        // große Teile bleiben: sie reichen weit in das Bauwerk hinein
        let r = 0;
        for (let i = q * 12; i < e * 12; i += 3) r = Math.max(r, (P[i] - x) ** 2 + (P[i + 1] - y) ** 2 + (P[i + 2] - z) ** 2);
        if ((weg = r < 1.3)) break;
      }
    if (!weg) {
      if (k !== q) {
        P.copyWithin(k * 12, q * 12, e * 12);
        A.copyWithin(k * 16, q * 16, e * 16);
        N.copyWithin(k * 6, q * 6, e * 6);
        S.copyWithin(k, q, e);
        W.copyWithin(k, q, e);
      }
      k += e - q;
    } else k0 += e - q;
    q = e;
  }
  g.n = k;
  if (k0) g.out.lamps = g.out.lamps.filter((l) => !K.some((b) => b.in(l[0], l[3], l[1], -0.04)));
  return k0;
}
// ---------- Wer lehnt sich an? ----------
// Bauwerke, die mit einer Seite längs an einem Mauerstück stehen: { q, sg +1 außen, -1 Stadt, d Abstand zur Mauer, u0, u1, n Wandrichtung }
export function anlehnen(w, bau) {
  const [A, B] = w.pts,
    L = hyp(B[0] - A[0], B[1] - A[1]),
    tx = (B[0] - A[0]) / L,
    tz = (B[1] - A[1]) / L,
    nx = -tz * w.si,
    nz = tx * w.si,
    o = [];
  for (const q of bau) {
    if (q.b.t === 'burg') continue;
    // steht ein Flügel zwischen Haus und Mauer, lehnt dort nichts
    if (q.kern && ((f) => f(q.U) < f(q.kern) - 0.05)((U) => Math.min(...U.poly.map((p) => Math.abs((p[0] - A[0]) * nx + (p[1] - A[1]) * nz))))) continue;
    const mx = q.x - A[0],
      mz = q.z - A[1],
      u = mx * tx + mz * tz,
      v = mx * nx + mz * nz,
      sg = v > 0 ? 1 : -1,
      rand = sg > 0 ? w.th : w.th + podest(w);
    if (Math.abs(v) > q.R + rand + 3 || u < -q.R || u > L + q.R) continue;
    let u0, u1, d;
    if (q.U.r) {
      d = Math.abs(v) - q.U.r - rand;
      u0 = u - 0.8;
      u1 = u + 0.8;
    } else {
      // die nächste Seite muss fast längs der Mauer liegen
      const P = q.U.poly.map((p) => [(p[0] - A[0]) * tx + (p[1] - A[1]) * tz, ((p[0] - A[0]) * nx + (p[1] - A[1]) * nz) * sg]).sort((a, b) => a[1] - b[1]);
      if (Math.abs(P[0][1] - P[1][1]) > 0.17 * Math.abs(P[0][0] - P[1][0])) continue;
      d = (P[0][1] + P[1][1]) / 2 - rand;
      u0 = Math.min(P[0][0], P[1][0]);
      u1 = Math.max(P[0][0], P[1][0]);
    }
    const a = Math.max(u0, 0),
      b = Math.min(u1, L);
    if (d < -rand * 1.6 || d > 2.6 || b - a < 1.2) continue;
    o.push({ q, sg, d, u0, u1, a, b });
  }
  return o;
}
