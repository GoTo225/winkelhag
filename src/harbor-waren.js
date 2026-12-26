// Arbeit im Hafen: Träger bringen Ware vom Schiff auf den Kai, in den Speicher und zurück. Alles hier ist reines Leben, nichts davon wird gespeichert.
// Ein Hof gehört zu einem Liegeplatz: ein Stapel an Land, ein Stapel an Bord, ein Tor, vielleicht Kran und Karre.
// Jeder Arbeiter ist ein kleines Programm (function*), das je Bild einen Schritt weiterläuft. Fällt sein Hof weg, wird das Programm verworfen.
import { U } from './shade.js';
import { Frame, boxMap } from './geo.js';
import { rng, clamp, lerp, hyp, hex, vary, TAU } from './util.js';
import { Rig, Cast } from './rig.js';
import { figure, pose, stand, gait, greif, Q, QN, BONES } from './figure.js';
import { stueck, STAPEL, MASS, ARTEN } from './ware.js';
import { kante, lot, kaiY } from './harbor-ground.js';
import { kaiW } from './harbor-build.js';
import { plaetze, wrap } from './ships-water.js';
const RN = Math.random,
  rr = (a, b) => a + RN() * (b - a),
  sanft = (t) => ((t = clamp(t)), t * t * (3 - 2 * t)),
  pick = (l) => l[(RN() * l.length) | 0],
  ANZ = 12, // Arbeiter im ganzen Hafen
  KLEID = ['hemd', 'bauer', 'hemd', 'schmied', 'hemd', 'bauer', 'alt', 'hemd', 'magd', 'bauer', 'hemd', 'schmied'],
  LADE = { saecke: 'sack', wolle: 'sack', kisten: 'kiste', faesser: 'fass', fisch: 'korb' },
  NB = BONES + ARTEN.length,
  // Tragen: Lage am Rumpf [x, y, z, ry, rx] und wo die Hände greifen (links, rechts, im Raum des Stücks)
  TRAGE = {
    sack: { m: [0.235, 0.5, -0.03, 0.08, 0.1], g: [null, [0.1, -0.06, 0.25]] },
    arm: { m: [0, 0.03, 0.31, Math.PI / 2, 0], g: [[0, -0.09, -0.2], [0, -0.09, 0.2]] },
    korb: { m: [0, 0.0, 0.32, 0, 0], g: [[-0.23, 0.04, 0], [0.23, 0.04, 0]] },
    kiste: { m: [0, 0.13, 0.38, 0, 0], g: [[-0.41, -0.15, -0.14], [0.41, -0.15, -0.14]] },
    fass: { m: [0, 0.12, 0.36, 0, 0], g: [[-0.24, -0.1, 0.02], [0.24, -0.1, 0.02]] },
  },
  AB = { sack: 0.54, korb: 0.45, kiste: 0.56, fass: 0.52 }, // Abstand zum Stück beim Greifen
  PAAR = 0.62; // halber Abstand zweier Träger
const tmp = new Float32Array(12),
  A3 = [0, 0, 0],
  B3 = [0, 0, 0];
// Knochen o zwischen a (12 Zahlen) und sich selbst mischen, bleibt eine saubere Drehung
function mische(M, o, a, k) {
  o *= 12;
  for (let i = 0; i < 12; i++) M[o + i] = a[i] + (M[o + i] - a[i]) * k;
  let x = M[o],
    y = M[o + 4],
    z = M[o + 8],
    l = hyp(x, y, z) || 1;
  M[o] = x /= l;
  M[o + 4] = y /= l;
  M[o + 8] = z /= l;
  let u = M[o + 1],
    v = M[o + 5],
    w = M[o + 9];
  const d = u * x + v * y + w * z;
  u -= d * x;
  v -= d * y;
  w -= d * z;
  l = hyp(u, v, w) || 1;
  M[o + 1] = u /= l;
  M[o + 5] = v /= l;
  M[o + 9] = w /= l;
  M[o + 2] = y * w - z * v;
  M[o + 6] = z * u - x * w;
  M[o + 10] = x * v - y * u;
}
export function waren(W, scene, life) {
  let C = null,
    bau = null, // Figuren entstehen über mehrere Bilder verteilt
    L = [],
    figs = [],
    stapelRigs = [],
    karren = [],
    tritte = [],
    tore = [],
    katzen = [],
    hoefe = [],
    t = 0,
    dt = 0,
    env = {},
    spawn = 0,
    bild = 0,
    fern = false,
    rest = 0,
    takt = 0, // Sekunden bis zur nächsten Durchsicht der Höfe
    erst = true;
  const nav = life.nav,
    deck = new Map(); // Schiff → Stapel an Bord, fährt mit
  // ---------- Figuren und Dinge ----------
  function* baue() {
    C = new Cast(scene);
    const tool = (n, f) => {
      const g = new Rig(7 + C.n);
      f(g);
      return C.add(g, n);
    };
    for (let i = 0; i < ANZ; i++) {
      const f = figure(i * 41 + 1203, KLEID[i]),
        r = rng(i, 77);
      ARTEN.forEach((k, j) => {
        f.g.on(BONES + j);
        stueck(f.g, k, r);
      });
      figs.push({ i, b: C.add(f.g, NB), s: f.s, q: stand(new Float32Array(QN)), tq: stand(new Float32Array(QN)), v0: f.old ? 0.85 : rr(1, 1.2), o: RN() * 60, frei: true, x: 0, y: 0, z: 0, a: 0, ph: RN(), sc: 0 });
      yield;
    }
    for (const [k, n] of [['sack', 5], ['kiste', 5], ['fass', 4], ['korb', 4]])
      for (let i = 0; i < n; i++) {
        const r = rng(i, 5, k.length),
          m = STAPEL[k].length;
        stapelRigs.push({ k, m, frei: true, b: tool(m, (g) => STAPEL[k].forEach((_, j) => stueck(g.on(j), k, r))) });
        if (i % 2) yield;
      }
    for (let i = 0; i < 2; i++) {
      const b = tool(5, (g) => {
        const c = hex(0x8d6a46),
          r = rng(i, 8),
          z = new Frame();
        g.on(0);
        for (const e of [-1, 1]) {
          g.tube([e * 0.25, 0.68, -0.02], [e * 0.2, 0.42, 0.42], 0.024, c, 6);
          g.tube([e * 0.2, 0.42, 0.42], [e * 0.13, 0.27, 1.32], 0.026, c, 6);
          g.tube([e * 0.2, 0.42, 0.42], [e * 0.23, 0, 0.36], 0.024, c, 5);
        }
        for (let j = 0; j < 5; j++) g.box(z, 0, 0.42 - j * 0.026, 0.44 + j * 0.16, 0.5 - j * 0.03, 0.03, 0.15, vary(r, c, 0.2));
        g.box(z, 0, 0.36, 1.12, 0.34, 0.26, 0.03, vary(r, c, 0.2));
        g.on(1);
        const m = boxMap({ p: (x, y, z) => [z, y, x] });
        g.arc(m, 0, 0, 0.19, 0.25, 0, TAU, 12, -0.03, 0.03, () => vary(r, c, 0.15));
        for (let j = 0; j < 3; j++) {
          const a = (j * Math.PI) / 3;
          g.tube([0, Math.cos(a) * 0.2, Math.sin(a) * 0.2], [0, -Math.cos(a) * 0.2, -Math.sin(a) * 0.2], 0.018, c, 4);
        }
        g.tube([-0.13, 0, 0], [0.13, 0, 0], 0.022, hex(0x3c3b3d), 5);
        for (let j = 0; j < 3; j++) stueck(g.on(2 + j), 'sack', r);
      });
      karren.push({ b, frei: true });
    }
    for (let i = 0; i < 6; i++)
      tritte.push(
        tool(1, (g) => {
          const z = new Frame(),
            c = hex(0x9b7b55);
          g.box(z, 0, 0, 0, 0.5, 0.05, 0.3, c);
          g.box(z, 0, -0.04, 0, 0.46, 0.04, 0.26, c.map((v) => v * 0.7));
          for (const x of [-0.2, 0.2]) for (const y of [-0.12, 0.12]) g.box(z, x, -0.34, y, 0.05, 0.34, 0.05, c.map((v) => v * 0.8));
        }),
      );
    // offenes Tor: dunkler Durchgang, zwei Flügel
    for (let i = 0; i < 4; i++)
      tore.push({
        b: tool(3, (g) => {
          const n = 10,
            d = hex(0x17110c),
            h = (x) => 0.7 + 0.3 * Math.sqrt(Math.max(0, 1 - (x * 2) ** 2));
          g.on(0);
          for (let j = 0; j < n; j++) {
            const a = j / n - 0.5,
              b = (j + 1) / n - 0.5;
            g.quad([a, 0, 0], [b, 0, 0], [b, h(b), 0], [a, h(a), 0], d);
          }
          const c = hex(0x7a5a3c),
            r = rng(i, 4),
            z = new Frame();
          for (const e of [-1, 1]) {
            g.on(e < 0 ? 1 : 2);
            for (let j = 0; j < 4; j++) g.box(z, e * (0.0625 + j * 0.125) * -1, 0, 0, 0.12, lerp(0.7, 0.97, (j + 0.5) / 4), 0.045, vary(r, c, 0.16));
            for (const y of [0.16, 0.55]) g.box(z, e * -0.24, y, 0.028, 0.44, 0.03, 0.02, hex(0x3c3b3d));
          }
        }),
      });
    for (let i = 0; i < 2; i++) {
      // Katze: 0 Leib mit Beinen (sitzt), 1 Kopf, 2 Schwanz, 3 liegender Leib
      const c = [hex(0xd08a3e), hex(0x4a4744)][i],
        w = hex(0xf0e8da),
        r = rng(i, 6);
      katzen.push({
        i,
        frei: true,
        k: 0,
        b: tool(5, (g) => {
          g.on(0);
          g.loft([[0, 0.085, 0.11, -0.03], [0.1, 0.08, 0.095, -0.015], [0.2, 0.055, 0.06, 0.02], [0.25, 0.035, 0.04, 0.035]], 8, c);
          for (const e of [-1, 1]) g.tube([e * 0.035, 0.17, 0.05], [e * 0.035, 0, 0.09], 0.02, vary(r, c, 0.05), 5);
          g.sphere([0, 0.13, 0.055], 0.045, 0.07, 0.03, w, 0, 6, 4);
          g.on(1);
          g.sphere([0, 0, 0], 0.058, 0.052, 0.056, c, 0, 8, 6);
          g.sphere([0, -0.015, 0.045], 0.026, 0.02, 0.022, w, 0, 6, 4);
          for (const e of [-1, 1]) {
            g.loft([[0.03, 0.024, 0.012, 0, e * 0.034], [0.085, 0.003, 0.003, 0, e * 0.04]], 4, c);
            g.sphere([e * 0.022, 0.008, 0.05], 0.009, 0.011, 0.008, hex(0x2d3a1c), 0, 5, 4);
          }
          g.on(2);
          g.tube([0, 0, 0], [0.05, 0.02, -0.1], 0.02, c, 5);
          g.tube([0.05, 0.02, -0.1], [0.13, 0.02, -0.1], 0.018, c, 5);
          g.sphere([0.14, 0.02, -0.1], 0.02, 0.018, 0.018, w, 0, 5, 4);
          g.on(3);
          g.loft([[-0.17, 0.05, 0.05, 0.05], [-0.1, 0.085, 0.07, 0.065], [0.05, 0.078, 0.065, 0.06], [0.15, 0.05, 0.045, 0.06]], 8, c, 0, 1);
          for (const e of [-1, 1]) g.tube([e * 0.045, 0.02, 0.1], [e * 0.05, 0.018, 0.22], 0.018, w, 5);
          g.on(4); // Schüssel mit Milch
          g.cyl(new Frame(), 0, 0, 0, 0.05, 0.08, 0.045, 9, hex(0xb0764a));
        }),
      });
    }
    yield;
    C.build();
    for (const r of [...figs, ...stapelRigs]) r.F = C.F.find((f) => f.b === r.b);
  }
  // ---------- Boden ----------
  // auf dem Kai zählt das Pflaster, sonst das Wegenetz
  const hoch = (B, x, z) => {
    if (B?.F) {
      const q = lot(B.F, x, z);
      if (q.o > -0.3 && q.o < B.kw && q.s > -0.2 && q.s < B.F.L + 0.2) return B.ky + 0.025;
    }
    const y = nav.y(x, z);
    // an der Kante des Anlegers zählt der Steg, nicht der Grund daneben
    return B?.steh && y < B.steh - 0.8 ? B.steh : y;
  };
  // ---------- Stapel ----------
  const nimmRig = (k) => {
    const r = stapelRigs.find((q) => q.frei && q.k === k);
    if (r) r.frei = false;
    return r;
  };
  const gibRig = (l) => {
    if (!l?.rig) return;
    C.hide(l.rig.b, l.rig.m);
    l.rig.F.still = false;
    l.rig.frei = true;
    l.rig = null;
  };
  // Stapel an Land in einer Reihe: Mitte x, z, die Vorderseite zeigt nach a
  const reihe = (B, k, x, z, a, n) => {
    const rig = nimmRig(k);
    if (!rig) return null;
    const c = Math.cos(a),
      s = Math.sin(a),
      y = hoch(B, x, z),
      l = { k, n, max: rig.m, rig, x, z, a, y, wer: null, neu: true };
    l.ort = (i) => {
      const [u, h] = STAPEL[k][i],
        w = ((i * 37) % 11) / 11 - 0.5;
      return { x: x + c * u + s * w * 0.04, y: y + h, z: z - s * u + c * w * 0.04, a: a + Math.PI + w * 0.1 };
    };
    l.platz = (i, seit = 0) => {
      const u = STAPEL[k][i][0] + seit,
        d = AB[k];
      return { x: x + c * u + s * d, z: z - s * u + c * d, a: a + Math.PI };
    };
    return l;
  };
  const zeigStapel = (l) => {
    if (!l?.rig || !(l.neu || l.st)) return;
    l.neu = false;
    l.rig.F.still = false;
    for (let i = 0; i < l.rig.m; i++) {
      if (i >= l.n) {
        C.hide(l.rig.b + i);
        continue;
      }
      const o = l.ort(i);
      C.set(l.rig.b + i, o.x, o.y, o.z, o.a, 0, l.st ? (l.roll ?? 0) : 0);
    }
  };
  // Rechteck vor und um einen Stapel frei? b halbe Breite, h hinten, v vorn
  const freiR = (x, z, a, b, h, v) => {
    const c = Math.cos(a),
      s = Math.sin(a);
    for (let u = -b; u <= b + 0.01; u += b / Math.ceil(b / 0.4)) for (let w = -h; w <= v + 0.01; w += 0.4) if (!nav.free(x + c * u + s * w, z - s * u + c * w)) return false;
    return true;
  };
  const sperrR = (x, z, a, b, d) =>
    nav.sperr(x, z, hyp(b, d) + 0.5, (X, Z) => {
      const e = X - x,
        f = Z - z,
        c = Math.cos(a),
        s = Math.sin(a);
      return Math.abs(e * c - f * s) < b + 0.1 && Math.abs(e * s + f * c) < d + 0.08;
    });
  // Platz suchen: rund um x, z, möglichst nah und nicht weit vom Ziel
  const suche = (B, x, z, r0, R, b, h, v, comp, ziel) => {
    let best = null;
    for (let r = r0; r <= R; r += 0.5) {
      if (best && r > best.w + 0.6) break;
      for (let i = 0; i < 16; i++) {
        const w = (i / 16) * TAU,
          X = x + Math.sin(w) * r,
          Z = z + Math.cos(w) * r,
          k = nav.k(X, Z);
        if (!nav.c[k] || nav.comp[k] !== comp) continue;
        const m = r + (ziel ? hyp(X - ziel.x, Z - ziel.z) * 0.35 : 0);
        if (best && m > best.w) continue;
        if (B.meide.some((q) => hyp(X - q[0], Z - q[1]) < q[2] + b * 0.6)) continue;
        const y = nav.y(X, Z);
        for (let j = 0; j < 8; j++) {
          const a = B.a + (j * Math.PI) / 4;
          if (!freiR(X, Z, a, b, h, v)) continue;
          if (Math.abs(nav.y(X + Math.sin(a) * v, Z + Math.cos(a) * v) - y) > 0.18 || Math.abs(nav.y(X - Math.sin(a) * h, Z - Math.cos(a) * h) - y) > 0.18) continue;
          best = { x: X, z: Z, a, w: m };
          break;
        }
      }
    }
    return best;
  };
  // ---------- Deck ----------
  // Wo an Bord gestapelt wird, in Maßen des Schiffs: z Reihe, y Boden der Ware, s Standort der Träger, max Stück
  const decks = (st) => {
    const L = st.Lq,
      H = st.H,
      yd = st.deck;
    if (st.L <= 5.5 || !H) return null;
    if (st.k === 'kogge') return { p: L * 0.14, y: yd + 0.2, s: L * 0.14 + 0.92, a: 0, tritt: 1, max: 9 };
    if (st.k === 'karavelle') return { p: L * 0.12, y: yd + 0.2, s: L * 0.12 + 0.97, a: 0, tritt: 1, max: 9 };
    if (st.k === 'kahn') return { raum: 1, s: L * 0.05, max: 9 };
    if (st.k === 'lang') {
      const n = Math.round(L * 0.62);
      let b = null;
      for (let i = 1; i < n; i += 2) {
        const q = lerp(-0.62, 0.62, i / (n - 1));
        if (q < -0.02 && (b === null || Math.abs(q + 0.12) < Math.abs(b + 0.12))) b = q;
      }
      return b === null ? null : { p: (b * L) / 2, y: yd + 0.26, s: (b * L) / 2 - 0.6, a: Math.PI, max: 4 };
    }
    if (st.k === 'fischer') return { p: -0.1 * L, y: 0.36, s: -0.1 * L + 0.56, a: 0, max: 2 };
    return null; // Fähren tragen Leute, Boote sind zu klein
  };
  const deckVon = (st, k0) => {
    let l = deck.get(st.id);
    const d = decks(st);
    if (!d) return null;
    if (l && l.lq === st.Lq && l.kk === st.k) return l;
    if (l) gibRig(l);
    let k = LADE[st.out?.st?.la] || k0 || pick(['sack', 'sack', 'korb', 'kiste']);
    if (st.k === 'fischer') k = 'korb';
    const rig = d.raum ? null : nimmRig(k);
    if (!d.raum && !rig) return null;
    const max = Math.min(d.max, STAPEL[k].length, st.k === 'lang' ? { sack: 4, korb: 3, kiste: 2, fass: 4 }[k] : 9);
    l = { k, max, n: d.raum ? 5 : Math.max(1, Math.round(max * rr(0.4, 1))), rig, st, d, wer: null, lq: st.Lq, kk: st.k, schiff: true };
    // Ort im Schiff
    const eng = st.k === 'fischer' ? 0.8 : 1;
    l.lokal = (i) => {
      if (d.raum) return [l.seite * st.H.B * 0.16, st.deck + 0.02, d.s];
      const [u, h] = STAPEL[k][st.k === 'fischer' ? i + 1 : i];
      return [u * eng, d.y + h, d.p];
    };
    l.ort = (i) => {
      const p = life.ships.pt(st, l.lokal(i));
      return { x: p[0], y: p[1], z: p[2], a: st.a + (d.raum ? Math.PI / 2 : d.a ? 0 : Math.PI) };
    };
    l.platzL = (i) => {
      if (d.raum) return [l.seite * (st.H.B * 0.34 + 0.24), st.deck, d.s, (-l.seite * Math.PI) / 2];
      const u = l.lokal(i)[0],
        hw = st.H.hw((d.s * 2) / st.H.L, st.deck + 0.1) - 0.32;
      return [clamp(u, -hw, hw), st.deck, d.s, d.a ? 0 : Math.PI];
    };
    deck.set(st.id, l);
    return l;
  };
  // ---------- Höfe ----------
  const fest = (st) => st && st.mesh && !st.trocken && st.b && (st.st === 'liegt' || st.st === 'warte') && W.ready(st.id) && !W.draft.has(st.id);
  const aufloesen = (B) => {
    for (const w of figs) if (w.B === B) weg(w);
    gibRig(B.pile);
    if (B.kran) {
      gibRig(B.kran.land);
      gibRig(B.kran.bord);
      B.kran.K.soll = null;
      B.kran.K.voll = true;
    }
    gibRig(B.kiste);
    if (B.karre) {
      C.hide(B.karre.b, 5);
      B.karre.frei = true;
    }
    if (B.tor) {
      C.hide(B.tor.b, 3);
      B.tor.frei = true;
    }
    if (B.katze) {
      C.hide(B.katze.b, 5);
      B.katze.frei = true;
    }
    if (B.st) {
      B.st.lade = B.st.halt = null;
    }
    B.tot = true;
  };
  const torZu = (B) => {
    // nächstes offenes Speichertor
    let b = null;
    for (const it of W.items) {
      if (it.t !== 'speicher' || !W.ready(it.id)) continue;
      const m = W.M.get(it.id);
      for (const q of m?.out?.tore || []) {
        const x = q.p[0] + Math.sin(q.a) * 0.75,
          z = q.p[2] + Math.cos(q.a) * 0.75,
          d = hyp(x - B.x, z - B.z);
        if (d > 34 || (b && d >= b.d)) continue;
        const e = nav.near(x, z, 2);
        if (!e || nav.comp[e[2]] !== B.comp || hyp(e[0] - x, e[1] - z) > 0.8) continue;
        b = { ...q, id: it.id, x, z, y: q.p[1], d, q };
      }
    }
    return b;
  };
  // Fingerabdruck von allem, was ein Hof braucht
  const sigil = (B) => {
    const it = W.get(B.kai);
    return it && W.ready(B.kai) ? it.t + it.pts?.join() + it.w + it.hoch + '|' + (B.haus ? !!W.M.get(B.haus.id) && W.ready(B.haus.id) : '') : '';
  };
  const anlegen = (b) => {
    const it = W.get(b.it);
    if (!it || !W.ready(b.it) || it.leb === 0) return null;
    const B = { id: b.id, b, kai: b.it, x: b.x - b.nx * 1.4, z: b.z - b.nz * 1.4, a: Math.atan2(b.nx, b.nz), meide: [], ein: RN() < 0.6, pause: 0, leb: it.leb ?? 2 };
    if (it.t === 'kai') {
      B.F = kante(it);
      B.ky = kaiY(it);
      B.kw = kaiW(it);
    }
    const e = nav.near(B.x, B.z, 6);
    if (!e || nav.csize[nav.comp[e[2]]] < 60) return null;
    B.comp = nav.comp[e[2]];
    [B.x, B.z] = e;
    if (!B.F) B.steh = nav.y(B.x, B.z);
    B.haus = torZu(B);
    return B;
  };
  // Stapel, Karre, Katze verteilen. Braucht: B.st gesetzt, falls ein Schiff da ist
  const einrichten = (B, k) => {
    const { haus } = B,
      a = B.fuss || [B.x, 0, B.z];
    B.meide = [[a[0], a[2], 0.75]];
    if (haus) B.meide.push([haus.x, haus.z, 1.3]);
    const anleger = !B.F;
    const p = suche(B, a[0], a[2], 1.6, anleger ? 17 : 8, 1.15, 0.45, 1.25, B.comp, haus);
    if (!p) return false;
    B.pile = reihe(B, k, p.x, p.z, p.a, 0);
    if (!B.pile) return false;
    B.pile.n = Math.round(B.pile.max * rr(0.3, 0.8));
    sperrR(p.x, p.z, p.a, 1.05, 0.33);
    B.meide.push([p.x + Math.sin(p.a) * 0.8, p.z + Math.cos(p.a) * 0.8, 1]);
    // Kiste für die Katze
    const q = suche(B, p.x, p.z, 1.6, 6, 0.4, 0.4, 0.8, B.comp, null),
      kz = katzen.find((c) => c.frei);
    if (q && kz && (B.kiste = reihe(B, 'kiste', q.x, q.z, q.a, 1))) {
      // einzelne Kiste, mittig
      const y = B.kiste.y + 0.21;
      B.kiste.ort = () => ({ x: q.x, y, z: q.z, a: q.a });
      B.katze = kz;
      Object.assign(kz, { frei: false, k: 0, m: pick(['sitzt', 'liegt']), t: rr(6, 20), a: q.a + rr(-0.6, 0.6), kopf: 0 });
      sperrR(q.x, q.z, q.a, 0.4, 0.25);
    }
    if (haus && k === 'sack' && haus.d > 5) {
      const kr = karren.find((c) => c.frei),
        s = kr && suche(B, p.x, p.z, 1.8, 8, 1.1, 1.1, 1.1, B.comp, null);
      if (s) {
        kr.frei = false;
        B.karre = karre(B, kr, s);
        sperrR(s.x, s.z, s.a, 0.3, 0.75);
      }
    }
    if (haus) {
      const to = tore.find((c) => c.frei !== false);
      if (to && !hoefe.some((h) => h.tor?.key === haus.id + ':' + haus.a)) {
        to.frei = false;
        to.auf = 0;
        to.key = haus.id + ':' + haus.a;
        B.tor = to;
      }
    }
    return true;
  };
  // Karre: Ursprung am Boden unter den Griffen, davor Ladefläche und Rad
  const karre = (B, r, s) => {
    const c = Math.cos(s.a),
      n = Math.sin(s.a),
      l = Object.assign(r, { k: 'sack', n: 0, max: 3, wer: null, x: s.x - n * 0.7, z: s.z - c * 0.7, a: s.a, hx: s.x - n * 0.7, hz: s.z - c * 0.7, ha: s.a, y: 0, roll: 0, kipp: 0, karre: true });
    l.y = hoch(B, l.x, l.z);
    const SL = [[0.6, 0.55], [0.6, 0.93], [0.83, 0.74]]; // hoch, vorn
    l.ort = (i) => {
      const p = C.pt(l.b, 0, SL[i][0], SL[i][1], [0, 0, 0]);
      return { x: p[0], y: p[1], z: p[2], a: l.a + Math.PI / 2 };
    };
    l.platz = (i) => {
      const S = Math.sin(l.a),
        K = Math.cos(l.a),
        v = SL[i][1];
      for (const e of [1, -1]) {
        const x = l.x + S * v + K * 0.62 * e,
          z = l.z + K * v - S * 0.62 * e;
        if (nav.free(x, z) || e < 0) return { x, z, a: l.a - (e * Math.PI) / 2 };
      }
    };
    l.griff = () => ({ x: l.x - Math.sin(l.a) * 0.14, z: l.z - Math.cos(l.a) * 0.14, a: l.a });
    l.zeig = () => {
      C.set(l.b, l.x, l.y + 0.01, l.z, l.a, l.kipp);
      C.sub(l.b + 1, l.b, 0, 0.25, 1.32, 0, l.roll);
      for (let i = 0; i < 3; i++) i < l.n ? C.sub(l.b + 2 + i, l.b, 0, SL[i][0], SL[i][1], Math.PI / 2) : C.hide(l.b + 2 + i);
    };
    return l;
  };
  // Schiff macht fest oder legt ab
  const schiffAn = (B, st) => {
    const D = deckVon(st, B.pile?.k);
    if (!D) return;
    st.mesh.updateMatrixWorld();
    const b = st.b,
      e = b.nx * Math.cos(st.a) - b.nz * Math.sin(st.a) > 0 ? -1 : 1;
    D.seite = e;
    B.st = st;
    B.D = D;
    st.lade = { z: D.d.s, v: 0 };
    // Fuß des Stegs dorthin, wo nichts steht, mit Abstand zum Kran
    const V = [0, 0, 0],
      K = W.M.get(b.it)?.out?.krane || [];
    for (const [v, m] of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.6, -2.6].map((v) => [v, 2.1]).concat([[0, 0], [0.8, 0], [-0.8, 0]])) {
      st.lade.v = v;
      const f = life.ships.gang(st, V),
        i = [f[0] - b.nx * 0.45, f[2] - b.nz * 0.45];
      if (K.some((q) => hyp(q.x - f[0], q.z - f[2]) < m)) continue;
      if (nav.free(i[0], i[1]) && nav.comp[nav.k(i[0], i[1])] === B.comp) {
        B.fuss = [f[0], f[1], f[2]];
        B.vor = i;
        if (B.pile) {
          B.ein = D.n > D.max / 2;
          B.pause = 0;
          const p = B.pile;
          // passt die Ware nicht zusammen und ist der Kai leer, wechselt der Stapel die Sorte
          if (p.k !== D.k && !p.n) sorte(B, D.k);
        }
        return;
      }
    }
    B.st = B.D = null;
    st.lade = null;
  };
  const schiffAb = (B) => {
    if (B.st) {
      B.st.halt = null;
      if (!fest(B.st) || B.st.b?.id !== B.id) B.st.lade = null;
    }
    B.st = B.D = B.steg = null;
    if (B.kran) kranAb(B);
  };
  const sorte = (B, k) => {
    const p = B.pile,
      n = reihe(B, k, p.x, p.z, p.a, 0);
    if (!n) return;
    gibRig(p);
    B.pile = n;
  };
  // ---------- Kran ----------
  // Der Haken fährt auf einem Kreis. Die Plätze an Deck und auf dem Kai liegen darum auf diesem Bogen
  const bogen = (B, K, k, liste, n, st) => {
    const rig = nimmRig(k);
    if (!rig) return null;
    const l = { k, n, max: liste.length, rig, wer: null, neu: true, st, w: liste, K };
    l.ort = (i) => {
      const q = liste[i],
        a = K.r + q.a;
      if (!st) return { x: K.x + Math.sin(a) * K.R, y: q.y + q.h, z: K.z + Math.cos(a) * K.R, a: a + Math.PI };
      const p = life.ships.pt(st, q.p);
      return { x: p[0], y: p[1], z: p[2], a: st.a + q.d };
    };
    l.platz = (i, seit = 0) => {
      const q = liste[i],
        a = K.r + q.a,
        d = K.R + AB[k];
      return { x: K.x + Math.sin(a) * d + Math.cos(a) * seit, z: K.z + Math.cos(a) * d - Math.sin(a) * seit, a: a + Math.PI };
    };
    return l;
  };
  const kranAn = (B) => {
    const st = B.st;
    B.kranVersuch = st; // die Suche nach Platz ist teuer: je Schiff nur einmal
    if (!st || B.kran || !(st.L > 6.5) || !B.haus) return;
    const m = W.M.get(B.kai);
    let l = m?.out?.krane || [];
    for (const it of W.items) if (it.t === 'hafenkran' && W.ready(it.id) && hyp(it.x - B.x, it.z - B.z) < 14) l = l.concat(W.M.get(it.id)?.out?.krane || []);
    for (const K of l) {
      if (K.k < 0.85 || K.soll || hoefe.some((h) => h.kran?.K === K)) continue;
      const h = MASS[K.art].h,
        br = (MASS[K.art].b + 0.08) / K.R;
      // Bogen auf dem Kai: außen herum müssen die Träger stehen können
      let land = null;
      for (const a0 of [1.75, -1.75, 2, -2, 1.5, -1.5, 2.3, -2.3, 2.6, -2.6, 1.25, -1.25]) {
        const n = K.art === 'kiste' ? 2 : 3,
          w = [...Array(n)].map((_, i) => a0 + (i - (n - 1) / 2) * br);
        if (!w.every((a) => [-0.25, 0.25, AB[K.art], 1.1].every((d) => [-0.25, 0.25].every((e) => nav.free(K.x + Math.sin(K.r + a) * (K.R + d) + Math.cos(K.r + a) * e, K.z + Math.cos(K.r + a) * (K.R + d) - Math.sin(K.r + a) * e))))) continue;
        const c = K.r + a0,
          x = K.x + Math.sin(c) * K.R,
          z = K.z + Math.cos(c) * K.R;
        if (nav.comp[nav.k(x, z)] !== B.comp || hyp(x - B.fuss[0], z - B.fuss[2]) < 1.5) continue;
        land = w.map((a) => ({ a, h: h / 2, y: hoch(B, K.x + Math.sin(K.r + a) * K.R, K.z + Math.cos(K.r + a) * K.R) }));
        if (K.art !== 'fass') for (const q of land.slice()) land.push({ ...q, h: h * 1.5 + 0.005 });
        break;
      }
      if (!land) continue;
      // Bogen über dem Deck: nur wo nichts steht
      const e = st.mesh.matrixWorld.clone().invert().elements,
        ok = [];
      const P = st.mesh.geometry.attributes.position,
        lok = (a) => {
          const x = K.x + Math.sin(K.r + a) * K.R,
            y = st.b.y,
            z = K.z + Math.cos(K.r + a) * K.R;
          return [e[0] * x + e[4] * y + e[8] * z + e[12], st.deck, e[2] * x + e[6] * y + e[10] * z + e[14]];
        };
      const kand = [];
      for (let a = -1; a <= 1; a += 0.06) {
        const p = lok(a),
          q = (p[2] * 2) / st.H.L;
        if (Math.abs(q) > 0.62 || Math.abs(p[0]) > st.H.hw(q, st.deck + 0.1) - 0.45 || hyp(p[0] - 0, p[2] - B.D.d.s) < 1.1 || (B.D.d.p && Math.abs(p[2] - B.D.d.p) < 0.9)) continue;
        kand.push({ a, p, zu: 0 });
      }
      if (!kand.length) continue;
      for (let i = 0; i < P.count; i++) {
        const y = P.getY(i);
        if (y < st.deck + 0.12 || y > st.deck + 2.2) continue;
        const x = P.getX(i),
          z = P.getZ(i);
        for (const q of kand) if (!q.zu && (x - q.p[0]) ** 2 + (z - q.p[2]) ** 2 < 0.2) q.zu = 1;
      }
      for (const q of kand)
        if (!q.zu && (!ok.length || Math.abs(q.a - ok.at(-1).a) > br) && ok.length < 2) {
          q.p[1] = st.deck + 0.03 + h / 2;
          q.d = K.r + q.a - st.a;
          ok.push(q);
        }
      if (!ok.length) continue;
      const lager = bogen(B, K, K.art, land, Math.round(land.length * rr(0.2, 0.6)), null);
      if (!lager) return;
      const bord = bogen(B, K, K.art, ok, ok.length, st);
      if (!bord) return gibRig(lager);
      B.kran = { K, land: lager, bord, ein: true, prog: null, pause: 0 };
      K.voll = false;
      K.soll = { a: K.a, y: K.oben };
      for (const q of land) nav.sperr(K.x + Math.sin(K.r + q.a) * K.R, K.z + Math.cos(K.r + q.a) * K.R, 0.6, (x, z) => hyp(x - K.x - Math.sin(K.r + q.a) * K.R, z - K.z - Math.cos(K.r + q.a) * K.R) < 0.36);
      return;
    }
  };
  const kranAb = (B) => {
    const k = B.kran;
    for (const w of figs) if (w.rad === k.K) weg(w);
    gibRig(k.bord);
    gibRig(k.land);
    k.K.soll = null;
    k.K.voll = true;
    B.kran = null;
    for (const h of hoefe) h.kranVersuch = null; // jetzt ist er für andere frei
  };
  function* kranfahrt(B) {
    const k = B.kran,
      K = k.K,
      hin = function* (a, y, eps = 0.05) {
        K.soll = { a, y };
        let n = 0;
        while ((Math.abs(K.a - a) > eps * 0.35 || Math.abs(K.u - y) > eps) && (n += dt) < 25) yield;
      },
      winkel = (l, i) => {
        const o = l.ort(i);
        return wrap(Math.atan2(o.x - K.x, o.z - K.z) - K.r);
      },
      // unter den Haken: Höhe des Bodens der Ware
      boden = (l, i) => l.ort(i).y - MASS[K.art].h / 2;
    while (true) {
      K.voll = false;
      yield* hin(K.a, K.oben - 0.15);
      yield* warte(rr(5, 16));
      while (!offen(B) || env.rain > 0.3) yield* warte(2);
      const von = k.ein ? k.bord : k.land,
        nach = k.ein ? k.land : k.bord;
      if (!von.n || nach.n >= nach.max) {
        k.ein = !k.ein;
        yield* warte(rr(4, 12));
        continue;
      }
      k.faehrt = true;
      while (von.wer) yield;
      von.wer = K;
      const oben = Math.min(K.oben, Math.max(boden(k.bord, 0) + 1.7, K.y + 2));
      let i = von.n - 1;
      yield* hin(K.a, oben);
      yield* hin(winkel(von, i), oben);
      yield* hin(winkel(von, i), boden(von, i), 0.03);
      yield* warte(0.9); // anschlagen
      von.n--;
      von.neu = true;
      K.voll = true;
      yield* warte(0.4);
      yield* hin(winkel(von, i), oben);
      von.wer = null;
      while (nach.wer) yield;
      nach.wer = K;
      i = nach.n;
      yield* hin(winkel(nach, i), oben);
      yield* hin(winkel(nach, i), boden(nach, i), 0.02);
      yield* warte(0.3);
      nach.n++;
      nach.neu = true;
      K.voll = false;
      W.crew.sound(5, K.x, K.z, 0.4);
      yield* warte(0.8);
      yield* hin(K.a, oben);
      nach.wer = null;
      k.faehrt = false;
    }
  }
  // ---------- Bewegung ----------
  function* warte(s) {
    for (let e = 0; e < s; e += dt) yield;
  }
  const dreh = (w, a, k = 7) => {
    const d = wrap(a - w.a);
    w.a += clamp(d, -dt * k, dt * k);
    return Math.abs(d) < 0.06;
  };
  function* drehe(w, a, k) {
    while (!dreh(w, a, k)) yield;
  }
  // Ist der Weg voraus versperrt? Liefert 0 frei, 1 steht jemand, 2 geht jemand
  const imWeg = (w, x, z, r = 0.55) => {
    const P = life.people;
    for (const p of P.L) {
      if (p.st === 'heim' || p.st === 'tuer') continue;
      const a = p.x - x,
        b = p.z - z;
      if (a * a + b * b < r * r) return p.moving > 0.2 ? 2 : 1;
    }
    for (const p of figs) {
      if (p === w || p.frei || p.drin || p.schiff || p.rad || p === w.mit || p.sc < 0.5) continue;
      const a = p.x - x,
        b = p.z - z;
      if (a * a + b * b < r * r) return p.v > 0.2 ? 2 : 1;
    }
    for (const c of P.cars || []) if ((c.x - x) ** 2 + (c.z - z) ** 2 < 3) return 2;
    return 0;
  };
  function* weg_(w, x0, z0, x1, z1) {
    if (hyp(x1 - x0, z1 - z0) < 9 && nav.los(x0, z0, x1, z1, 40)) return [[x0, z0], [x1, z1]];
    for (let n = 0; n < 3; n++) {
      let r;
      nav.ask(x0, z0, x1, z1, (l) => (r = l));
      for (let e = 0; r === undefined && e < 6; e += dt) yield;
      if (r) {
        // krumme Enden glätten: die letzte Zelle liegt nur in der Nähe
        const l = r.slice(0, -1);
        l.push([x1, z1]);
        return l.length > 1 ? l : [[x0, z0], [x1, z1]];
      }
      yield* warte(0.4);
    }
    return null;
  }
  // Auf einem Weg entlang. setz(d, v) stellt den Läufer, vor: so weit ragt die Last voraus
  function* bahn(w, l, { tempo = 1, vor = 0.75, d0 = 0, auslauf = 0, setz = null } = {}) {
    const S = [0];
    for (let i = 1; i < l.length; i++) S.push(S[i - 1] + hyp(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
    const L = S.at(-1) - auslauf,
      am = (d, o) => {
        let i = 1;
        while (i < l.length - 1 && S[i] < d) i++;
        const k = S[i] - S[i - 1] || 1,
          u = d > S.at(-1) ? 1 + (d - S.at(-1)) / k : (d - S[i - 1]) / k;
        o[0] = lerp(l[i - 1][0], l[i][0], u);
        o[1] = lerp(l[i - 1][1], l[i][1], u);
        return o;
      },
      a = [0, 0],
      b = [0, 0],
      c = [0, 0],
      // gerundete Ecken
      ort = (d, o) => {
        am(Math.max(0, d - 0.3), a);
        am(Math.min(S.at(-1), d + 0.3), b);
        am(clamp(d, 0, S.at(-1)), o);
        const r = clamp(Math.min(d, S.at(-1) - d) / 0.3);
        const X = (a[0] + b[0]) / 2,
          Y = (a[1] + b[1]) / 2;
        // an engen Ecken weniger runden, sonst streift er sie
        rund = clamp(rund + (nav.free(X, Y) ? dt : -dt * 2) * 1.2);
        o[0] = lerp(o[0], X, r * 0.6 * rund);
        o[1] = lerp(o[1], Y, r * 0.6 * rund);
        return o;
      };
    let d = d0,
      v = 0,
      steht = 0,
      durch = 0,
      rund = 1,
      blick = 0,
      quer = 0,
      off = 0,
      zv = nav.v;
    const p = [0, 0];
    while (d < L - 0.004) {
      if (zv !== nav.v) {
        // umgebaut: steht jetzt etwas im Weg, wird neu gesucht
        zv = nav.v;
        for (let e = d; e < L; e += 0.4) if (!nav.free(...am(e, c)) && e > 0.6 && e < L - 1.2) return false;
      }
      let ziel = w.v0 * tempo;
      if (durch > 0) durch -= dt;
      else {
        ort(Math.min(L, d + vor), c);
        // steht er frei, reicht ein Blick voraus alle paar Bilder
        if ((blick -= dt) < 0 || quer) quer = L - d > 0.5 ? imWeg(w, c[0], c[1]) : 0;
        if (blick < 0) blick = 0.08;
        const q = quer;
        if (q) {
          steht += dt;
          ziel = 0;
          if (steht > (q > 1 ? 2.6 : 1)) {
            durch = 1.8;
            steht = 0;
          }
        } else steht = Math.max(0, steht - dt * 2);
      }
      w.wartet = v < 0.1 && ziel === 0;
      ziel = Math.min(ziel, 0.18 + (L - d) * 1.6);
      v += clamp(ziel - v, -dt * 4, dt * 1.8);
      d = Math.min(L, d + v * dt);
      ort(d, p);
      ort(Math.min(S.at(-1), d + 0.45), c);
      const h = hyp(c[0] - p[0], c[1] - p[1]) > 0.05 ? Math.atan2(c[0] - p[0], c[1] - p[1]) : w.a;
      // rechts gehen, zum Ausweichen weiter
      const o = setz ? 0 : Math.min(1, d, L - d) * (durch > 0 ? 0.5 : 0.16),
        nx = -Math.cos(h) * o,
        nz = Math.sin(h) * o;
      off = lerp(off, nav.free(p[0] + nx * 1.5, p[1] + nz * 1.5) ? 1 : 0, Math.min(1, dt * 3));
      if (setz) setz(ort, d, v);
      else {
        w.x = p[0] + nx * off;
        w.z = p[1] + nz * off;
        w.v = v;
        dreh(w, h, 5);
      }
      yield;
    }
    w.v = 0;
    w.wartet = false;
    return true;
  }
  function* geh(w, x, z, o) {
    if (w.drin) yield* hinaus(w);
    for (let n = 0; n < 4; n++) {
      if (hyp(x - w.x, z - w.z) < 0.05) return true;
      const l = yield* weg_(w, w.x, w.z, x, z);
      if (!l) return false;
      if (hyp(l[1][0] - w.x, l[1][1] - w.z) > 0.3) yield* drehe(w, Math.atan2(l[1][0] - w.x, l[1][1] - w.z), o?.dr);
      if (yield* bahn(w, l, o)) return true;
    }
    return false;
  }
  // gerade, ohne auf das Raster zu achten: nur für Tor und Steg
  function* gerade(w, x, z, v = 0.9) {
    while (true) {
      const a = x - w.x,
        b = z - w.z,
        d = hyp(a, b);
      if (d < 0.02) break;
      const m = Math.min(d, v * dt);
      dreh(w, Math.atan2(a, b), 7);
      w.x += (a / d) * m;
      w.z += (b / d) * m;
      w.v = v;
      yield;
    }
    w.v = 0;
  }
  // ---------- Heben und Absetzen ----------
  const traegt = (w, k, art) => {
    w.last = k;
    w.art = art;
  };
  function* sperre(w, l) {
    for (let e = 0; l.wer && l.wer !== w; e += dt) {
      if (e > 25) return false;
      w.g = e > 3 ? 'schau' : null;
      yield;
    }
    w.g = null;
    l.wer = w;
    return true;
  }
  const los = (w, l) => {
    if (l.wer === w) l.wer = null;
  };
  function* hinzu(w, l, i) {
    if (l.schiff) {
      const p = l.platzL(i);
      yield* anDeck(w, p[0], p[1], p[2]);
      while (!dreh(w, w.schiff.a + p[3])) yield;
      return true;
    }
    const p = l.platz(i);
    // quer durch die Ware geht es nie: der Standplatz liegt davor
    if (!(yield* geh(w, p.x, p.z))) return false;
    yield* drehe(w, p.a);
    return true;
  }
  const buecke = (w, y) => clamp((0.95 - (y - w.y)) / 0.65, 0, 1.32);
  // Stück von einem Stapel nehmen. art: wie es danach getragen wird
  function* heb(w, l, art = l.k) {
    if (!(yield* sperre(w, l))) return false;
    if (l.n < 1 || !(yield* hinzu(w, l, l.n - 1)) || l.n < 1) return los(w, l), false;
    const i = l.n - 1,
      T1 = art === 'roll' ? 0.5 : 0.7;
    w.ziel = l;
    w.zi = i;
    w.bk1 = l.schiff && l.d.raum ? 0.75 : buecke(w, l.ort(i).y);
    traegt(w, l.k, art);
    w.lu = 0;
    w.zeigLast = false;
    for (let e = 0; e < T1; e += dt) {
      w.bk = sanft(e / T1) * w.bk1;
      w.gk = sanft((e / T1 - 0.3) / 0.7);
      yield;
    }
    if (!l.d?.raum) l.n--;
    l.neu = true;
    w.zeigLast = true;
    w.rolle = 0;
    const T2 = art === 'roll' ? 0.8 : art === 'sack' ? 1.05 : 0.85;
    for (let e = 0; e < T2; e += dt) {
      w.lu = sanft(e / T2);
      w.bk = (1 - w.lu) * w.bk1;
      yield;
    }
    w.lu = 1;
    w.bk = 0;
    w.ziel = null;
    los(w, l);
    return true;
  }
  function* setzAb(w, l) {
    if (!(yield* sperre(w, l))) return false;
    if (l.n >= l.max || !(yield* hinzu(w, l, l.n)) || l.n >= l.max) return los(w, l), false;
    const i = l.n;
    w.rolle = 0;
    w.ziel = l;
    w.zi = i;
    w.bk1 = l.schiff && l.d.raum ? 0.75 : buecke(w, l.ort(i).y);
    const T2 = w.art === 'roll' ? 0.8 : 0.95;
    for (let e = 0; e < T2; e += dt) {
      w.lu = 1 - sanft(e / T2);
      w.bk = (1 - w.lu) * w.bk1;
      yield;
    }
    if (!l.d?.raum) l.n++;
    l.neu = true;
    w.last = null;
    w.ziel = null;
    const hart = w.bk1;
    if (RN() < 0.5 && !w.schiff) staub(w);
    for (let e = 0; e < 0.45; e += dt) {
      w.bk = (1 - sanft(e / 0.45)) * hart;
      yield;
    }
    w.bk = w.gk = 0;
    los(w, l);
    return true;
  }
  const staub = (w) => {
    if (life.fx.calm?.matches || env.rain > 0.1) return;
    const s = Math.sin(w.a) * 0.55,
      c = Math.cos(w.a) * 0.55;
    for (let i = 0; i < 3; i++) life.fx.put(2, w.x + s + rr(-0.2, 0.2), w.y + 0.08, w.z + c + rr(-0.2, 0.2), rr(-0.3, 0.3), rr(0.1, 0.3), rr(-0.3, 0.3), 0.7, rr(0.03, 0.05), [0.78, 0.7, 0.56]);
  };
  // ---------- An Bord ----------
  function* anDeck(w, x, y, z, v = 0.85) {
    while (true) {
      const a = x - w.lx,
        b = z - w.lz,
        d = hyp(a, b);
      if (d < 0.02) break;
      const m = Math.min(d, v * dt);
      w.lx += (a / d) * m;
      w.lz += (b / d) * m;
      w.ly += clamp(y - w.ly, -dt * 1.6, dt * 1.6);
      dreh(w, w.schiff.a + Math.atan2(a, b), 7);
      w.v = v;
      yield;
    }
    w.ly = y;
    w.v = 0;
  }
  // Punkte innen an der Bordwand: Kante, Tritt, Deck
  const stufen = (B) => {
    const st = B.st,
      D = B.D,
      z = st.lade.z,
      H = st.H,
      q = (z * 2) / H.L,
      r = H.p(D.seite, q, 1, -0.12),
      e = D.seite,
      in_ = H.hw(q, st.deck + 0.1) - 0.34;
    return { r: [r[0], r[1] + 0.06, r[2]], t: [r[0] - e * 0.36, lerp(r[1], st.deck, 0.5), z], d: [e * Math.min(in_, Math.abs(r[0]) - 0.66), st.deck, z] };
  };
  // Steg: immer nur einer, die anderen warten davor
  function* anBord(w) {
    const { B } = w;
    if (!B.vor || !(yield* geh(w, B.vor[0] + rr(-0.1, 0.1), B.vor[1]))) return false;
    for (let e = 0; B.steg || (B.st?.P && B.st.wait < 3.5) || !B.st || B.anBord >= 2; e += dt) {
      if (e > 18 || !B.st) return false;
      dreh(w, B.a, 4);
      w.g = e > 2 ? w.g || pick(['wisch', 'schau', 'huefte']) : null;
      yield;
    }
    w.g = null;
    const st = B.st;
    B.steg = w;
    yield* gerade(w, B.fuss[0], B.fuss[2]);
    if (B.st !== st) return false;
    w.schiff = st;
    B.anBord++;
    const V = [0, 0, 0];
    for (let u = 0; u < 1; ) {
      const F = life.ships.gang(st, V),
        d = hyp(V[0] - F[0], V[1] - F[1], V[2] - F[2]);
      u = Math.min(1, u + (0.75 * dt) / Math.max(0.3, d));
      w.steg = [lerp(F[0], V[0], u), lerp(F[1], V[1], u) + 0.03, lerp(F[2], V[2], u)];
      dreh(w, Math.atan2(V[0] - F[0], V[2] - F[2]));
      w.v = 0.75;
      yield;
    }
    const s = stufen(B);
    w.steg = null;
    [w.lx, w.ly, w.lz] = s.r;
    if (B.D.d.tritt) yield* anDeck(w, ...s.t, 0.6);
    if (!B.D.d.raum) yield* anDeck(w, ...s.d, 0.7);
    B.steg = null;
    return true;
  }
  function* vonBord(w) {
    const { B } = w,
      s = stufen(B);
    if (!B.D.d.raum) yield* anDeck(w, ...s.d);
    while (B.steg && B.steg !== w) yield;
    B.steg = w;
    if (B.D.d.tritt) yield* anDeck(w, ...s.t, 0.6);
    yield* anDeck(w, ...s.r, 0.7);
    const V = [0, 0, 0];
    for (let u = 1; u > 0; ) {
      const F = life.ships.gang(w.schiff, V),
        d = hyp(V[0] - F[0], V[1] - F[1], V[2] - F[2]);
      u = Math.max(0, u - (0.75 * dt) / Math.max(0.3, d));
      w.steg = [lerp(F[0], V[0], u), lerp(F[1], V[1], u) + 0.03, lerp(F[2], V[2], u)];
      dreh(w, Math.atan2(F[0] - V[0], F[2] - V[2]));
      w.v = 0.75;
      yield;
    }
    w.x = w.steg[0];
    w.z = w.steg[2];
    w.steg = null;
    w.schiff = null;
    B.anBord--;
    yield* gerade(w, B.vor[0], B.vor[1]);
    B.steg = null;
    return true;
  }
  // ---------- Tor ----------
  const innen = (h) => [h.p[0] - Math.sin(h.a) * 1.3, h.p[2] - Math.cos(h.a) * 1.3];
  function* hinein(w, tempo) {
    const h = w.B.haus;
    if (w.drin) return true;
    if (!(yield* geh(w, h.x, h.z, tempo))) return false;
    yield* gerade(w, ...innen(h));
    w.drin = true;
    return true;
  }
  function* hinaus(w) {
    const h = w.B.haus;
    if (!w.drin) return;
    [w.x, w.z] = innen(h);
    w.a = h.a;
    w.y = h.y;
    for (let n = 0; n < 8 && imWeg(w, h.x, h.z, 0.7); n++) yield* warte(0.5);
    w.drin = false;
    yield* gerade(w, h.x, h.z);
  }
  // ---------- Fuhren ----------
  const offen = (B) => B.want > 0;
  const HAUS = { haus: true };
  // Verfügbares und Platz, abzüglich dessen, was schon unterwegs ist
  const da = (l) => {
    let n = l.n;
    for (const w of figs) if (w.job?.[0] === l && w.job[2]) n -= w.job[2];
    return l.d?.raum ? 5 : n;
  };
  const luft = (l) => {
    let n = l.max - l.n;
    for (const w of figs) if (w.job?.[1] === l && w.job[3]) n -= w.job[3];
    return l.d?.raum ? 5 : n;
  };
  function waehle(B) {
    const { D, pile: P, haus: H, kran: K } = B,
      l = [];
    if (B.st && D && D.k === P.k && !(B.st.P && B.st.wait < 9)) {
      if (B.ein && da(D) > 0 && luft(P) > 0) l.push([D, P, 3]);
      if (!B.ein && da(P) > 0 && luft(D) > 0) l.push([P, D, 3]);
    }
    if (H) {
      const passt = !D || D.k === P.k;
      if ((B.ein || !passt) && da(P) > 0) l.push([P, HAUS, 2]);
      if (!B.ein && passt && luft(P) > 0) l.push([HAUS, P, 2]);
      if (K) {
        if (K.ein && da(K.land) > 0) l.push([K.land, HAUS, 2]);
        if (!K.ein && luft(K.land) > 0) l.push([HAUS, K.land, 1.5]);
      }
    }
    if (!l.length) return null;
    let s = RN() * l.reduce((a, q) => a + q[2], 0);
    return l.find((q) => (s -= q[2]) < 0) || l[0];
  }
  function* fuhre(w, von, nach) {
    const { B } = w,
      k = von.k || nach.k,
      zuSchiff = von.schiff || nach.schiff,
      art = k === 'fass' && !zuSchiff ? 'roll' : k;
    w.job = [von, nach, 1, 1];
    if (von.haus) {
      if (!(yield* hinein(w))) return false;
      yield* warte(rr(1.5, 5));
      if (nach.n >= nach.max) return true;
      traegt(w, k, art);
      w.lu = w.gk = 1;
      w.zeigLast = true;
      yield* hinaus(w);
    } else {
      if (von.schiff && !(yield* anBord(w))) return false;
      const ok = yield* heb(w, von, art);
      w.job[2] = 0;
      if (von.schiff) yield* vonBord(w);
      if (!ok) return false;
    }
    w.job[2] = 0;
    let gut;
    if (nach.haus) {
      if ((gut = yield* hinein(w))) w.last = null;
    } else {
      gut = !nach.schiff || (yield* anBord(w));
      if (gut) {
        gut = yield* setzAb(w, nach);
        if (nach.schiff) yield* vonBord(w);
      }
    }
    w.job[3] = 0;
    if (!gut) yield* retten(w);
    return true;
  }
  // Ziel fort oder voll: zurück auf einen Stapel, ins Haus, notfalls bleibt es bei dem Träger bis er geht
  function* retten(w) {
    if (!w.last) return;
    const { B } = w;
    w.job = null;
    for (const l of [B.pile, B.kran?.land]) if (l && l.k === w.last && luft(l) > 0 && (yield* setzAb(w, l))) return;
    if (B.haus && (yield* hinein(w))) {
      w.last = null;
      return;
    }
    weg(w);
    yield;
  }
  // Eine Kiste zu zweit
  function* zuZweit(w, von, nach) {
    const { B } = w,
      p = (B.paar = { a: w, b: null, da: 0, fertig: false, von, nach, v: 0, lu: 0 });
    w.job = [von, nach, 1, 1];
    if (von.haus) {
      if (!(yield* hinein(w))) return (B.paar = null), false;
    } else {
      if (!(yield* sperre(w, von))) return (B.paar = null), false;
      if (von.n < 1) return los(w, von), (B.paar = null), false;
      p.i = von.n - 1;
      p.s = von.platz(p.i);
      const s = von.platz(p.i, PAAR);
      if (!(yield* geh(w, s.x, s.z))) return los(w, von), (B.paar = null), false;
      yield* drehe(w, s.a + Math.PI / 2);
    }
    // auf den zweiten warten, winken
    for (let e = 0; p.da < 1; e += dt) {
      if (e > 14) {
        // keiner kommt: allein
        p.fertig = true;
        B.paar = null;
        w.g = null;
        los(w, von);
        return yield* fuhre(w, von, nach);
      }
      if (!w.drin) w.g = e > 1 && e % 5 < 2.2 ? 'wink' : e > 3 ? 'huefte' : null;
      yield;
    }
    w.g = null;
    B.paar = null; // ab hier gehört p den beiden
    const m = p.b;
    w.mit = m;
    m.mit = w;
    w.paar = m.paar = p;
    let l;
    if (von.haus) {
      yield* warte(rr(0.8, 2));
      const h = B.haus,
        q = innen(h);
      Object.assign(p, { x: q[0], z: q[1], w: h.a, lu: 1 });
      l = [q, [h.x, h.z]];
      w.drin = m.drin = false;
      w.gk = m.gk = 1;
      p.zeig = true;
    } else {
      // gemeinsam heben: erst greifen, dann hoch und vom Stapel weg
      Object.assign(p, { x: p.s.x, z: p.s.z, w: Math.atan2(m.x - w.x, m.z - w.z), l: von });
      const by = buecke(w, von.ort(p.i).y);
      for (let e = 0; e < 0.7; e += dt) {
        w.bk = m.bk = sanft(e / 0.7) * by;
        w.gk = m.gk = sanft(e / 0.7 - 0.2);
        yield;
      }
      if (von.n > p.i) von.n = p.i;
      von.neu = true;
      p.zeig = true;
      w.gk = m.gk = 1;
      for (let e = 0; e < 1.1; e += dt) {
        p.lu = sanft(e / 1.1);
        w.bk = m.bk = (1 - p.lu) * by;
        yield;
      }
      p.lu = 1;
      w.bk = m.bk = 0;
      los(w, von);
      l = [[p.x, p.z]];
    }
    w.job[2] = 0;
    // Weg der Kiste
    let z, ziel;
    if (nach.haus) {
      const h = B.haus;
      z = [h.x, h.z];
    } else {
      while (nach.wer) yield;
      nach.wer = w;
      p.i = Math.min(nach.n, nach.max - 1);
      ziel = nach.platz(p.i);
      // etwas davor ankommen, dann drehen
      z = [ziel.x - Math.sin(ziel.a) * 0.1, ziel.z - Math.cos(ziel.a) * 0.1];
    }
    const r = yield* weg_(w, l.at(-1)[0], l.at(-1)[1], z[0], z[1]);
    if (!r) {
      weg(w);
      weg(m);
      yield;
      return false;
    }
    l = l.concat(r.slice(1));
    if (nach.haus) l.push(innen(B.haus));
    // vorn geht m, also erst in Fahrtrichtung drehen
    const kurs = Math.atan2(l[1][0] - l[0][0], l[1][1] - l[0][1]);
    if (!von.haus) while (Math.abs(wrap(kurs - p.w)) > 0.05) {
      p.w += clamp(wrap(kurs - p.w), -dt * 1.5, dt * 1.5);
      p.v = 0.4;
      yield;
    }
    const a = [0, 0],
      b = [0, 0];
    const ok = yield* bahn(w, l, {
      tempo: 0.82,
      vor: 1.35,
      setz: (ort, d, v) => {
        ort(Math.max(0, d - PAAR), a);
        ort(d + PAAR, b);
        ort(d, a);
        p.x = a[0];
        p.z = a[1];
        const e = hyp(b[0] - a[0], b[1] - a[1]) > 0.1 ? Math.atan2(b[0] - a[0], b[1] - a[1]) : p.w;
        p.w += clamp(wrap(e - p.w), -dt * 2.2, dt * 2.2);
        p.v = v;
      },
    });
    p.v = 0;
    if (!ok) {
      weg(w);
      weg(m);
      yield;
      return false;
    }
    if (nach.haus) {
      w.drin = m.drin = true;
    } else {
      // längs zum Stapel drehen, die nähere Seite
      let e = ziel.a + Math.PI / 2;
      if (Math.abs(wrap(e - p.w)) > Math.PI / 2) e += Math.PI;
      while (Math.abs(wrap(e - p.w)) > 0.03) {
        p.w += clamp(wrap(e - p.w), -dt * 1.5, dt * 1.5);
        p.v = 0.35;
        yield;
      }
      p.v = 0;
      const x0 = p.x,
        z0 = p.z;
      for (let e = 0; e < 0.4; e += dt) {
        p.x = lerp(x0, ziel.x, sanft(e / 0.4));
        p.z = lerp(z0, ziel.z, sanft(e / 0.4));
        yield;
      }
      p.l = nach;
      const by = buecke(w, nach.ort(p.i).y);
      for (let e = 0; e < 1.1; e += dt) {
        p.lu = 1 - sanft(e / 1.1);
        w.bk = m.bk = (1 - p.lu) * by;
        yield;
      }
      nach.n = p.i + 1;
      nach.neu = true;
      p.zeig = false;
      for (let e = 0; e < 0.45; e += dt) {
        w.bk = m.bk = (1 - sanft(e / 0.45)) * by;
        yield;
      }
      los(w, nach);
    }
    p.zeig = false;
    p.fertig = true;
    w.bk = m.bk = w.gk = m.gk = 0;
    w.mit = m.mit = w.paar = m.paar = null;
    w.job[3] = 0;
    return true;
  }
  function* helfe(w, p) {
    const { von } = p;
    p.b = w;
    if (von.haus) {
      if (!(yield* hinein(w))) return void (p.b = null);
    } else {
      while (!p.s && !p.fertig) yield;
      if (p.fertig) return;
      const s = von.platz(p.i, -PAAR);
      if (!(yield* geh(w, s.x, s.z))) return void (p.b = null);
      if (p.fertig) return;
      yield* drehe(w, s.a - Math.PI / 2);
    }
    if (p.fertig) return;
    p.da = 1;
    while (!p.fertig) yield;
  }
  // Drei Säcke auf die Karre und ab damit
  function* schiebe(w, laden) {
    const { B } = w,
      K = B.karre,
      P = B.pile;
    if (!(yield* sperre(w, K))) return false;
    w.job = laden ? [P, HAUS, 3, 0] : [HAUS, P, 0, 3];
    const umladen = function* (von, nach) {
      for (let i = 0; i < 3 && von.n && nach.n < nach.max; i++) {
        if (!(yield* heb(w, von, 'arm'))) break;
        von === K && (K.wer = w);
        if (!(yield* setzAb(w, nach))) {
          yield* retten(w);
          break;
        }
        K.wer = w;
        if (w.job) w.job[laden ? 2 : 3]--;
      }
    };
    const zuGriff = function* () {
      const g = K.griff();
      if (!(yield* geh(w, g.x, g.z))) return false;
      yield* drehe(w, g.a);
      w.karre = K;
      w.gk = 0;
      for (let e = 0; e < 0.5; e += dt) {
        w.bk = Math.sin((e / 0.5) * Math.PI) * 0.25;
        w.gk = sanft(e / 0.35);
        K.kipp = -0.07 * sanft(e / 0.5);
        yield;
      }
      w.bk = 0;
      w.gk = 1;
      return true;
    };
    const lauf = function* () {
      const h = B.haus;
      if (!(yield* geh(w, h.x, h.z, { tempo: 0.85, vor: 1.9, dr: 1.6 }))) return false;
      yield* gerade(w, ...innen(h), 0.7);
      w.drin = true;
      yield* warte(rr(2.5, 6));
      K.n = laden ? 0 : 3;
      yield* hinaus(w);
      const g = { x: K.hx - Math.sin(K.ha) * 0.14, z: K.hz - Math.cos(K.ha) * 0.14 };
      if (!(yield* geh(w, g.x, g.z, { tempo: 0.9, vor: 1.9, dr: 1.6 }))) return false;
      yield* drehe(w, K.ha, 1.6);
      for (let e = 0; e < 0.4; e += dt) {
        K.kipp = -0.07 * (1 - sanft(e / 0.4));
        w.gk = 1 - sanft(e / 0.4);
        yield;
      }
      K.kipp = 0;
      w.karre = null;
      Object.assign(K, { x: K.hx, z: K.hz, a: K.ha });
      return true;
    };
    if (laden) yield* umladen(P, K);
    w.job = laden ? null : w.job;
    if (!laden || K.n) {
      if (!(yield* zuGriff()) || !(yield* lauf())) {
        weg(w);
        yield;
        return false;
      }
    }
    if (!laden) yield* umladen(K, P);
    los(w, K);
    return true;
  }
  // ---------- Kleine Pausen ----------
  function* geste(w, g, s) {
    w.g = g;
    w.gt = 0;
    yield* warte(s);
    w.g = null;
  }
  function* pause(w) {
    const { B } = w,
      c = B.katze,
      r = RN();
    if (c && !c.wer && c.k > 0.9 && r < 0.22) {
      // die Katze kraulen
      const o = B.kiste.ort(0);
      c.wer = w;
      const x = o.x + Math.sin(o.a) * 0.62,
        z = o.z + Math.cos(o.a) * 0.62;
      if (nav.free(x, z) && (yield* geh(w, x, z))) {
        yield* drehe(w, o.a + Math.PI);
        w.katze = c;
        w.bk1 = 0.35;
        for (let e = 0, T = rr(3, 6); e < T; e += dt) {
          w.bk = 0.42 * sanft(e / 0.6) * sanft((T - e) / 0.6);
          w.gk = sanft(e / 0.7) * sanft((T - e) / 0.7);
          c.froh = 1;
          yield;
        }
        w.katze = null;
        w.bk = w.gk = 0;
        c.froh = 0;
      }
      c.wer = null;
      return;
    }
    // Schwatz mit einem, der auch gerade nichts tut
    const m = figs.find((q) => q !== w && q.B === B && q.ruht && !q.schwatz && hyp(q.x - w.x, q.z - w.z) < 5);
    if (m && r < 0.6) {
      w.schwatz = m;
      m.schwatz = w;
      for (let e = 0, T = rr(4, 9); e < T && m.ruht && m.schwatz === w; e += dt) {
        dreh(w, Math.atan2(m.x - w.x, m.z - w.z), 4);
        dreh(m, Math.atan2(w.x - m.x, w.z - m.z), 4);
        w.g = Math.sin(e * 1.1 + w.o) > 0 ? 'rede' : 'huefte';
        m.g = w.g === 'rede' ? 'huefte' : 'rede';
        yield;
      }
      w.schwatz = null;
      if (m.schwatz === w) m.schwatz = null;
      w.g = null;
      if (m.g === 'rede') m.g = null;
      return;
    }
    if (r > 0.75) yield* drehe(w, B.a + rr(-0.6, 0.6), 4);
    yield* geste(w, r > 0.75 ? pick(['schau', 'huefte']) : pick(['wisch', 'wisch', 'streck', 'huefte']), rr(1.8, 4));
  }
  // ---------- Der Arbeitstag ----------
  function* tag(w) {
    const { B } = w;
    if (w.drin) {
      yield* warte(rr(0, 2));
    }
    while (true) {
      w.job = null;
      w.ruht = false;
      if (w.rang >= B.want) break;
      const p = B.paar;
      if (p && !p.b && p.a !== w) {
        yield* helfe(w, p);
        continue;
      }
      const j = waehle(B);
      if (j) {
        B.pause = 0;
        const [von, nach] = j,
          k = von.k || nach.k,
          haus = von.haus || nach.haus,
          K = B.karre;
        let ok;
        if (haus && k === 'sack' && K && !K.wer && ((nach.haus && von === B.pile && da(von) >= 3) || (von.haus && nach === B.pile && luft(nach) >= 3)) && RN() < 0.6) ok = yield* schiebe(w, !!nach.haus);
        else if (haus && k === 'kiste' && B.want > 1) {
          if (B.paar) {
            yield* warte(0.5);
            continue;
          }
          ok = yield* zuZweit(w, von, nach);
        } else ok = yield* fuhre(w, von, nach);
        w.job = null;
        if (!ok) yield* warte(rr(0.5, 1.5));
        else if (!w.drin && !w.last && RN() < 0.3) yield* pause(w);
      } else {
        // nichts zu tun: warten, schauen, reden. Bleibt es dabei, dreht sich die Richtung um
        if (w.drin) {
          yield* warte(rr(2, 5));
        } else {
          w.ruht = true;
          if (RN() < 0.5 && !w.schwatz) {
            const q = nav.near(B.pile.x + rr(-3.5, 3.5), B.pile.z + rr(-3.5, 3.5), 2, B.comp);
            if (q && !imWeg(w, q[0], q[1], 0.8)) yield* geh(w, q[0], q[1], { tempo: 0.7 });
          }
          if (w.schwatz) while (w.schwatz) yield;
          else yield* pause(w);
        }
      }
    }
    // Feierabend
    if (B.haus) {
      if (yield* hinein(w)) {
        frei(w);
        return;
      }
    } else if (B.heim && (yield* geh(w, B.heim.e[0], B.heim.e[1]))) {
      yield* gerade(w, B.heim.x + B.heim.nx * 0.9, B.heim.z + B.heim.nz * 0.9);
      frei(w);
      return;
    }
    weg(w);
    yield;
  }
  const frei = (w) => {
    C.hide(w.b, NB);
    Object.assign(w, { frei: true, B: null, prog: null, sc: 0 });
  };
  // alles loslassen, was er hält, und verschwinden lassen
  const weg = (w) => {
    if (w.frei || w.aus) return;
    const { B } = w;
    w.aus = true;
    w.prog = null;
    if (!B) return;
    for (const l of [B.pile, B.D, B.kran?.land, B.kran?.bord, B.karre]) if (l?.wer === w) l.wer = null;
    if (B.katze?.wer === w) {
      B.katze.wer = null;
      B.katze.froh = 0;
    }
    if (B.steg === w) B.steg = null;
    if (w.schiff) B.anBord = Math.max(0, B.anBord - 1);
    if (B.paar && (B.paar.a === w || B.paar.b === w)) {
      B.paar.fertig = true;
      B.paar = null;
    }
    if (w.karre) {
      Object.assign(w.karre, { x: w.karre.hx, z: w.karre.hz, a: w.karre.ha, kipp: 0 });
      w.karre.y = hoch(B, w.karre.x, w.karre.z);
      w.karre = null;
    }
    if (w.schwatz) {
      if (w.schwatz.schwatz === w) w.schwatz.schwatz = null;
      w.schwatz = null;
    }
    w.job = null;
    const m = w.mit;
    if (m) {
      if (w.paar) w.paar.fertig = true;
      w.mit = null;
      m.mit = null;
      weg(m);
    }
  };
  const stelleEin = (B, rang, sofort) => {
    const w = figs.find((q) => q.frei);
    if (!w) return;
    Object.assign(w, { frei: false, aus: false, B, rang, drin: false, schiff: null, steg: null, last: null, lu: 1, gk: 0, bk: 0, g: null, mit: null, paar: null, karre: null, katze: null, schwatz: null, job: null, rad: null, ruht: false, v: 0, rw: false, sc: 0, neu: true, ziel: null });
    if (rang === 'rad') {
      w.rad = B.kran.K;
      return;
    }
    if (!sofort && B.haus) {
      w.drin = true;
      w.sc = 1;
      [w.x, w.z] = innen(B.haus);
      w.a = B.haus.a;
      w.y = B.haus.y;
    } else if (!sofort && B.heim) {
      w.x = B.heim.x + B.heim.nx * 0.6;
      w.z = B.heim.z + B.heim.nz * 0.6;
      w.y = B.heim.y;
      w.a = Math.atan2(-B.heim.nx, -B.heim.nz);
      const h = B.heim;
      w.prog = (function* () {
        yield* gerade(w, h.e[0], h.e[1]);
        yield* tag(w);
      })();
      return;
    } else {
      const q = nav.near(B.pile.x + Math.sin(B.pile.a) * 1.6 + rr(-2, 2), B.pile.z + Math.cos(B.pile.a) * 1.6 + rr(-2, 2), 6, B.comp);
      if (!q) return frei(w);
      w.x = q[0];
      w.z = q[1];
      w.y = hoch(B, w.x, w.z);
      w.a = RN() * TAU;
    }
    w.prog = tag(w);
  };
  // ---------- Zeichnen ----------
  const GRIFF = [0, 0, 0];
  function zeig(w) {
    const { B, s } = w,
      q = stand(w.tq),
      c = t + w.o;
    if (w.schiff) {
      const p = w.steg || life.ships.pt(w.schiff, [w.lx, w.ly, w.lz], A3);
      w.x = p[0];
      w.y = p[1];
      w.z = p[2];
    } else if (w.rad) {
      const K = w.rad,
        a = K.r + K.a;
      w.x = K.x + (1.02 * Math.cos(a) - 0.25 * Math.sin(a)) * K.k;
      w.z = K.z + (-1.02 * Math.sin(a) - 0.25 * Math.cos(a)) * K.k;
      w.y = K.yr + (1.2 - 0.91) * K.k;
      w.a = a;
      w.v = Math.min(1.4, Math.abs(K.w));
      w.rw = K.w < 0;
      if (w.v < 0.06) {
        w.v = 0;
        w.g = Math.sin(c * 0.4) > 0.75 ? 'wisch' : 'halt';
      } else w.g = 'halt';
    } else if (!w.drin) {
      if (w.paar?.zeig || w.paar?.l) {
        const p = w.paar,
          e = w === p.a ? -1 : 1;
        w.x = p.x + Math.sin(p.w) * PAAR * e;
        w.z = p.z + Math.cos(p.w) * PAAR * e;
        w.a = p.w + (e > 0 ? Math.PI : 0);
        w.v = p.v;
        w.rw = e > 0;
      }
      if (w.neu || (w.x - w.hx) ** 2 + (w.z - w.hz) ** 2 > 0.002) {
        w.hy = hoch(B, w.x, w.z);
        w.hx = w.x;
        w.hz = w.z;
      }
      const y = w.hy;
      w.y = w.neu || Math.abs(y - w.y) > 1.2 ? y : lerp(w.y, y, 1 - Math.exp(-dt * 12));
    }
    if (w.drin && !w.paar) {
      if (!w.fort) C.hide(w.b, NB);
      w.fort = true;
      w.neu = true;
      return;
    }
    w.fort = false;
    const k = w.last,
      art = w.art,
      geht = w.v > 0.04,
      schwer = k && k !== 'korb';
    if (geht) {
      const am = lerp(0.17, 0.31, clamp(w.v / 1.25)) * (schwer || w.paar?.zeig ? 0.88 : 1);
      w.ph = (w.ph + (w.v * dt) / (4 * am * s)) % 1;
      gait(q, w.ph, 0, w.rw ? -1 : 1, am, 0.08);
      const e = Math.cos(w.ph * TAU) * am;
      q[Q.lz] = 0.05 - e;
      q[Q.rz] = 0.05 + e;
      q[Q.ty] = -e * 0.35;
      if (schwer) q[Q.hy] -= 0.012;
    }
    q[Q.ny] = Math.sin(c * 0.43) * 0.35;
    if (k) {
      if (art === 'sack') {
        q[Q.tp] = 0.14;
        q[Q.tr] = -0.05;
        q[Q.nr] = 0.16;
        q[Q.ny] *= 0.3;
        q[Q.rx] = 0.28;
        q[Q.ry] = 0.46;
        q[Q.rz] = 0.22;
      } else if (art === 'roll') {
        q[Q.hy] -= 0.1;
        q[Q.hz] = -0.08;
        q[Q.tp] = 0.86;
        q[Q.np] = -0.55;
        q[Q.ny] *= 0.4;
      } else {
        q[Q.tp] = art === 'korb' ? -0.03 : -0.1;
        q[Q.hz] = 0.02;
        q[Q.lz] = q[Q.rz] = 0.3;
        q[Q.ly] = q[Q.ry] = 0;
      }
    } else if (w.karre) {
      q[Q.tp] = 0.16;
      q[Q.lx] = -0.24;
      q[Q.rx] = 0.24;
      q[Q.ly] = q[Q.ry] = -0.1;
      q[Q.lz] = q[Q.rz] = 0.14;
    } else if (w.paar?.zeig) {
      q[Q.tp] = 0.1;
      q[Q.lz] = q[Q.rz] = 0.3;
      if (w.rw && Math.sin(c * 1.3) > 0.55) q[Q.ny] = 0.9; // über die Schulter schauen
    }
    if (w.g && !k) gebaerde(w, q, c);
    if (w.bk > 0.001) {
      const b = w.bk;
      q[Q.hy] = lerp(q[Q.hy], 0.46, b);
      q[Q.hz] -= 0.05 * b;
      q[Q.tp] = lerp(q[Q.tp], 0.92, b);
      q[Q.np] = -0.4 * b;
      q[Q.ny] *= 1 - b;
      q[Q.az] += 0.1 * b;
      q[Q.bz] -= 0.05 * b;
      q[Q.lz] = lerp(q[Q.lz], 0.34, b);
      q[Q.rz] = lerp(q[Q.rz], 0.34, b);
    }
    const m = w.neu ? 1 : 1 - Math.exp(-dt * 14);
    w.neu = false;
    for (let i = 0; i < QN; i++) w.q[i] += (q[i] - w.q[i]) * m;
    pose(C, { b: w.b, x: w.x, y: w.y, z: w.z, a: w.a, s: s * Math.max(0.01, w.sc) }, w.q, env.cold);
    zeigLast(w, k, art);
  }
  const lastB = (w, k) => w.b + BONES + ARTEN.indexOf(k);
  const fasse = (w, b, g, e, k) => {
    C.pt(b, g[0], g[1], g[2], GRIFF);
    greif(C, w.b, w.s, e, GRIFF, k);
  };
  function zeigLast(w, k, art) {
    for (let j = 0; j < ARTEN.length; j++) if (ARTEN[j] !== k && !(w.paar && ARTEN[j] === 'kiste') && C.M[(w.b + BONES + j) * 12 + 7]) C.hide(w.b + BONES + j);
    if (w.sc < 1) {
      C.hide(w.b + BONES, ARTEN.length);
      return;
    }
    const M = C.M;
    if (k) {
      const b = lastB(w, k),
        roll = art === 'roll',
        T = TRAGE[roll ? 'fass' : art];
      if (roll) {
        // liegt quer vor den Füßen und rollt genau so weit, wie er geht
        w.rolle = (w.rolle || 0) + (w.v * dt) / 0.25;
        const x = w.x + Math.sin(w.a) * 0.56,
          z = w.z + Math.cos(w.a) * 0.56;
        C.set(b, x, hoch(w.B, x, z) + 0.25, z, w.a, w.rolle, Math.PI / 2);
      } else C.sub(b, w.b + 1, ...T.m.slice(0, 3), T.m[3], T.m[4], 0, 1 / w.s);
      if (w.lu < 1 && w.ziel) {
        const o = w.ziel.ort(w.zi);
        tmp.set(M.subarray(b * 12, b * 12 + 12));
        // die Seite nehmen, die näher liegt, sonst dreht sich das Stück einmal um sich selbst
        const kehr = art !== 'roll' && Math.abs(wrap(o.a - w.a - T.m[3])) > Math.PI / 2;
        C.set(b, o.x, o.y, o.z, o.a + (kehr ? Math.PI : 0));
        const v = tmp.slice(),
          h = M.slice(b * 12, b * 12 + 12);
        M.set(v, b * 12);
        // im Bogen, damit nichts durch den Rand gezogen wird
        mische(M, b, h, w.lu);
        M[b * 12 + 7] += Math.sin(w.lu * Math.PI) * 0.1;
      }
      if (roll) {
        const S = Math.sin(w.a),
          K = Math.cos(w.a),
          x = M[b * 12 + 3],
          y = M[b * 12 + 7],
          z = M[b * 12 + 11];
        for (const e of [-1, 1]) {
          const u = Math.sin(w.ph * TAU * 2 + (e > 0 ? 0 : Math.PI)) * 0.05 * (w.v > 0.05 ? 1 : 0),
            v = lerp(0.24, 0.19, w.lu),
            r = lerp(0.3, 0.2, w.lu);
          A3[0] = x + K * v * e - S * (0.13 - u);
          A3[1] = y + r;
          A3[2] = z - S * v * e - K * (0.13 - u);
          greif(C, w.b, w.s, e, A3, w.gk);
        }
      } else {
        const g = T.g,
          zwei = w.lu < 0.75; // beim Heben hilft die linke Hand
        if (art === 'kiste') for (const e of [-1, 1]) fasse(w, b, [0.41 * e, lerp(0.14, -0.15, w.lu), -0.14], e, w.gk); // unten fassen sie weiter oben an
        else if (g[0]) fasse(w, b, g[0], -1, w.gk);
        else if (zwei) fasse(w, b, [-0.17, -0.04, 0.02], -1, w.gk * clamp((0.75 - w.lu) * 4));
        if (art !== 'kiste') fasse(w, b, art === 'sack' && w.lu < 0.4 ? [0.17, -0.04, 0.02] : g[1], 1, w.gk);
      }
      if (!w.zeigLast) C.hide(b);
    } else if (w.karre) {
      const l = w.karre;
      for (const e of [-1, 1]) fasse(w, l.b, [e * 0.25, 0.675, 0.0], e, w.gk);
    } else if (w.katze) {
      const o = w.B.kiste.ort(0),
        u = Math.sin(t * 4) * 0.06;
      A3[0] = o.x + Math.sin(o.a) * u;
      A3[1] = o.y + 0.21 + (w.katze.m === 'liegt' ? 0.16 : 0.3);
      A3[2] = o.z + Math.cos(o.a) * u;
      greif(C, w.b, w.s, 1, A3, w.gk);
    }
    if (w.paar && w === w.paar.a) {
      // Kiste zwischen den beiden, danach die Hände von beiden daran
      const p = w.paar,
        b = lastB(w, 'kiste');
      if (!p.zeig && !p.l) return C.hide(b);
      const m = p.b,
        y = (w.y + m.y) / 2 + 0.96 * Math.min(w.s, m.s) + (p.v > 0.05 ? Math.sin(w.ph * TAU * 2) * 0.008 : 0);
      C.set(b, p.x, y, p.z, p.w - Math.PI / 2);
      if (p.lu < 1 && p.l) {
        const o = p.l.ort(p.i),
          v = M.slice(b * 12, b * 12 + 12),
          d = Math.abs(wrap(o.a - (p.w - Math.PI / 2))) > Math.PI / 2;
        C.set(b, o.x, o.y, o.z, o.a + (d ? Math.PI : 0));
        const h = M.slice(b * 12, b * 12 + 12);
        M.set(v, b * 12);
        mische(M, b, h, p.lu);
      }
      w.kb = b;
    }
  }
  // beide Hände der zwei Träger, wenn beide stehen
  const paarHand = (w) => {
    const p = w.paar;
    if (!p?.a || !(p.zeig || p.l) || w.sc < 1 || p.a.sc < 1) return;
    const b = lastB(p.a, 'kiste'),
      e = w === p.a ? -1 : 1; // a steht am hinteren Ende: örtlich -x
    for (const h of [-1, 1]) fasse(w, b, [e * 0.41, lerp(0.14, -0.15, p.lu), h * e * 0.17], h, w.gk);
    if (!p.zeig && w === p.a) C.hide(b);
  };
  function gebaerde(w, q, c) {
    w.gt = (w.gt || 0) + dt;
    if (w.g === 'wisch') {
      // Stirn wischen, mit dem Handrücken von links nach rechts
      const u = Math.sin(clamp((w.gt - 0.3) / 1.2) * Math.PI * 1.5);
      q[Q.rx] = 0.04 + u * 0.07;
      q[Q.ry] = 0.57;
      q[Q.rz] = 0.15;
      q[Q.np] = -0.12;
      q[Q.ny] = 0;
    } else if (w.g === 'streck') {
      // Hände ins Kreuz, nach hinten lehnen
      q[Q.lx] = -0.13;
      q[Q.rx] = 0.13;
      q[Q.ly] = q[Q.ry] = 0.04;
      q[Q.lz] = q[Q.rz] = -0.15;
      q[Q.tp] = -0.24;
      q[Q.np] = -0.2;
      q[Q.hz] = 0.05;
    } else if (w.g === 'schau') {
      q[Q.rx] = 0.1;
      q[Q.ry] = 0.61;
      q[Q.rz] = 0.17;
      q[Q.ny] = Math.sin(c * 0.7) * 0.7;
    } else if (w.g === 'huefte') {
      q[Q.lx] = -0.2;
      q[Q.rx] = 0.2;
      q[Q.ly] = q[Q.ry] = 0.03;
      q[Q.lz] = q[Q.rz] = 0.07;
      q[Q.hx] = 0.03;
    } else if (w.g === 'wink') {
      q[Q.rx] = 0.3 + Math.sin(c * 9) * 0.09;
      q[Q.ry] = 0.74;
      q[Q.rz] = 0.1;
      q[Q.ny] = 0;
    } else if (w.g === 'rede') {
      q[Q.rx] = 0.2 + Math.sin(c * 2.3) * 0.08;
      q[Q.ry] = 0.18 + Math.sin(c * 3.1) * 0.08;
      q[Q.rz] = 0.28;
      q[Q.np] = Math.sin(c * 2.7) * 0.08;
      q[Q.ny] = 0;
    } else if (w.g === 'halt') {
      q[Q.lx] = -0.2;
      q[Q.rx] = 0.2;
      q[Q.ly] = q[Q.ry] = 0.2;
      q[Q.lz] = q[Q.rz] = 0.32;
      q[Q.tp] = w.v > 0.05 ? 0.12 : 0.02;
      q[Q.ny] = 0;
    }
  }
  function zeigKatze(B) {
    const c = B.katze;
    c.k = clamp(c.k + dt * (B.want > 0 && env.rain < 0.2 ? 0.8 : -1.5));
    if (c.k <= 0) return void C.hide(c.b, 5);
    c.t -= dt;
    if (c.t < 0 && !c.froh) {
      c.m = c.m === 'liegt' ? 'sitzt' : 'liegt';
      c.t = rr(10, 30);
    }
    c.la = (c.la ?? 0) + clamp((c.m === 'liegt' ? 1 : 0) - (c.la ?? 0), -dt * 1.6, dt * 1.6);
    const o = B.kiste.ort(0),
      s = 1.25 * sanft(c.k),
      y = o.y + 0.22,
      u = c.la;
    // Kopf folgt dem, der vorbeikommt
    let m = null,
      md = 9;
    for (const w of figs) {
      if (w.B !== B || w.drin || w.schiff) continue;
      const d = (w.x - o.x) ** 2 + (w.z - o.z) ** 2;
      if (d < md) [md, m] = [d, w];
    }
    const z = m && !(u > 0.5 && !c.froh && Math.sin(t * 0.2 + c.i) > 0) ? clamp(wrap(Math.atan2(m.x - o.x, m.z - o.z) - c.a), -1.1, 1.1) : u > 0.5 ? 0.5 : Math.sin(t * 0.3) * 0.4;
    c.kopf = lerp(c.kopf, z, Math.min(1, dt * 3));
    if (u < 0.5) {
      C.set(c.b, o.x, y, o.z, c.a, 0, 0, s, s * (1 - u * 0.6));
      C.hide(c.b + 3);
    } else {
      C.set(c.b + 3, o.x, y, o.z, c.a, 0, 0, s, s * (0.7 + 0.3 * u + Math.sin(t * 1.8) * 0.015));
      C.hide(c.b);
    }
    const S = Math.sin(c.a),
      K = Math.cos(c.a),
      kz = lerp(0.055, 0.17, u) * s,
      ky = lerp(0.28, 0.12, u) * s;
    C.set(c.b + 1, o.x + S * kz, y + ky, o.z + K * kz, c.a + c.kopf, u > 0.5 ? 0.2 : c.froh ? -0.3 : 0, 0, s);
    const w = Math.sin(t * (c.froh ? 3 : 1.1) + c.i) * 0.35;
    C.set(c.b + 2, o.x - S * 0.13 * s, y + 0.02 * s, o.z - K * 0.13 * s, c.a + w * 0.6, c.froh ? 0.9 : 0, 0, s);
    C.hide(c.b + 4);
  }
  const zeigTor = (B) => {
    const T = B.tor,
      h = B.haus,
      auf = clamp(T.auf + dt * (B.want > 0 || figs.some((w) => w.B === B) ? 0.9 : -0.7));
    if (auf === T.auf && !T.neu) return;
    T.auf = auf;
    if (!auf) return C.hide(T.b, 3);
    const u = sanft(auf) * 1.75,
      S = Math.sin(h.a),
      K = Math.cos(h.a),
      o = 0.17,
      b = h.w - 0.03,
      H = h.h - 0.02;
    // dunkler Durchgang, breite über die Größe von x
    const M = C.M;
    C.set(T.b, h.p[0] + S * o, h.y + 0.04, h.p[2] + K * o, h.a, 0, 0, 1, H);
    for (const i of [0, 4, 8]) M[T.b * 12 + i] *= b;
    for (const e of [-1, 1]) {
      const n = T.b + (e < 0 ? 1 : 2);
      C.set(n, h.p[0] + S * (o + 0.05) + K * (b / 2) * e, h.y + 0.05, h.p[2] + K * (o + 0.05) - S * (b / 2) * e, h.a + e * u, 0, 0, 1, H);
      for (const i of [0, 4, 8]) M[n * 12 + i] *= b;
    }
  };
  // ---------- Anschluss ----------
  const verteile = () => {
    // Wie viele wo? Bei Nacht, Fest und starkem Regen keiner, bei leichtem Regen wenige
    const h = env.t ?? 12,
      nass = Math.max(env.rain || 0, (env.snowfall || 0) * 0.7),
      ruh = env.fest || U.uNight.value > 0.35 || h < 6.4 || h > 19.3 || nass > 0.75;
    let rest = ANZ - hoefe.filter((B) => B.kran).length;
    for (const B of hoefe) {
      const voll = [0, 2, 4, 5][B.leb] ?? 4;
      let n = B.st && B.haus ? voll : B.st ? Math.min(voll, 3) : B.haus ? 2 : 1;
      if (nass > 0.25) n = 1;
      B.want = ruh ? 0 : Math.min(n, rest);
      rest -= B.want;
    }
  };
  const pruefe = () => {
    // Welche Schiffe liegen gerade an welchem Hof?
    const F = life.ships;
    for (const B of hoefe) {
      if (B.st && (!fest(B.st) || B.st.b?.id !== B.id || F.M.get(B.st.id) !== B.st)) schiffAb(B);
      if (!B.st)
        for (const st of F.M.values())
          if (fest(st) && st.b.id === B.id && !hoefe.some((h) => h.st === st)) {
            schiffAn(B, st);
            if (B.st) break;
          }
      if (B.st && B.pile && !B.kran && B.kranVersuch !== B.st) kranAn(B);
    }
    for (const [id, l] of deck)
      if (F.M.get(id) !== l.st || !W.get(id)) {
        gibRig(l);
        deck.delete(id);
        for (const B of hoefe) if (B.D === l) schiffAb(B);
      }
  };
  return {
    // nach jedem Umbau des Wegenetzes
    build() {
      const F = life.ships;
      if (!F) return;
      const orte = new Map(plaetze(W).map((b) => [b.id, b])),
        soll = new Set();
      for (const st of F.M.values()) {
        if (st.trocken || !st.da) continue;
        if (st.P) for (const e of st.en || []) e?.b && soll.add(e.b.id);
        else if (st.b) soll.add(st.b.id);
      }
      // Kai mit Speicher, aber ohne Schiff: auch dort wird gearbeitet
      for (const b of orte.values()) {
        const it = W.get(b.it);
        if (it?.t === 'kai' && !hoefe.some((h) => h.kai === b.it && soll.has(h.id)) && ![...soll].some((i) => parseInt(i) === b.it) && W.items.some((q) => q.t === 'speicher' && hyp(q.x - b.x, q.z - b.z) < 14)) soll.add(b.id);
      }
      F.docks = soll;
      if (!soll.size && !hoefe.length) return;
      if (!C) {
        bau ??= baue();
        return;
      }
      if (bau) return;
      takt = 0;
      this.neu(orte, soll);
    },
    neu(orte, soll) {
      const alt = hoefe,
        F = life.ships;
      hoefe = [];
      for (const B of alt) {
        // Hof bleibt, wenn sein Kai, sein Tor und seine Plätze noch stimmen
        const b = orte.get(B.id),
          ok = b && soll.has(B.id) && sigil(B) === B.sig && hyp(b.x - B.b.x, b.z - B.b.z) < 0.05 && B.karte.every(([x, z]) => nav.free(x, z)) && (!B.haus || nav.near(B.haus.x, B.haus.z, 1));
        if (!ok) {
          aufloesen(B);
          continue;
        }
        const e = nav.near(B.x, B.z, 4);
        if (!e) {
          aufloesen(B);
          continue;
        }
        B.comp = nav.comp[e[2]];
        B.kranVersuch = null;
        const p = B.pile;
        sperrR(p.x, p.z, p.a, 1.05, 0.33);
        if (B.kiste) sperrR(B.kiste.x, B.kiste.z, B.kiste.a, 0.4, 0.25);
        if (B.karre) sperrR(B.karre.sx, B.karre.sz, B.karre.ha, 0.3, 0.75);
        if (B.kran) for (const q of B.kran.land.w) ((x, z) => nav.sperr(x, z, 0.6, (a, c) => hyp(a - x, c - z) < 0.36))(B.kran.K.x + Math.sin(B.kran.K.r + q.a) * B.kran.K.R, B.kran.K.z + Math.cos(B.kran.K.r + q.a) * B.kran.K.R);
        hoefe.push(B);
      }
      for (const id of soll) {
        if (hoefe.length >= 6) break;
        const b = orte.get(id);
        if (!b || hoefe.some((h) => h.id === id)) continue;
        const B = anlegen(b);
        if (!B) continue;
        const st = [...F.M.values()].find((s) => fest(s) && s.b.id === id && !hoefe.some((h) => h.st === s));
        B.anBord = 0;
        if (st) schiffAn(B, st);
        if (!B.haus && !B.st && !B.D) {
          // ohne Schiff und Speicher lohnt nur, wo später eines anlegt
          if (![...F.M.values()].some((s) => s.P && s.en?.some((e) => e?.b.id === id))) continue;
        }
        const fern = [...F.M.values()].find((s) => s.P && s.en?.some((e) => e?.b.id === id) && decks(s)),
          k = B.D?.k || (fern && LADE[fern.out?.st?.la]) || pick(['sack', 'sack', 'kiste', 'korb', 'fass']);
        if (!einrichten(B, k)) {
          aufloesen(B);
          continue;
        }
        if (B.D) B.ein = B.D.n > B.D.max / 2;
        if (!B.haus) {
          // Feierabend in einem Haus der Nähe
          let q = null;
          for (const d of life.people.doors) {
            const l = hyp(d.x - B.x, d.z - B.z);
            if (l < 45 && nav.c[d.e[2]] && nav.comp[d.e[2]] === B.comp && (!q || l < q.l)) q = { ...d, l };
          }
          B.heim = q;
        }
        if (B.karre) [B.karre.sx, B.karre.sz] = [B.karre.x + Math.sin(B.karre.ha) * 0.7, B.karre.z + Math.cos(B.karre.ha) * 0.7];
        B.sig = sigil(B);
        // Zellen, die frei bleiben müssen, damit der Hof bestehen kann
        const p = B.pile;
        B.karte = [[p.x, p.z], ...[0, p.max - 1].map((i) => ((o) => [o.x, o.z])(p.platz(Math.min(i, p.max - 1))))];
        if (B.kiste) B.karte.push([B.kiste.x, B.kiste.z]);
        hoefe.push(B);
        if (B.st) kranAn(B);
      }
    },
    tick(t_, dt_, env_) {
      t = t_;
      dt = Math.min(dt_, 0.1);
      env = env_;
      // Ist kein Hof in der Nähe der Kamera, reicht jedes zweite Bild mit doppeltem Schritt
      if (fern && !rest) {
        rest = dt;
        return;
      }
      dt = Math.min(dt + rest, 0.12);
      rest = 0;
      if (bau) {
        if (!bau.next().done) return;
        bau = null;
        life.need = performance.now(); // Figuren sind da: Wege und Plätze einmal frisch verteilen
        return;
      }
      if (!C) return;
      if (!hoefe.length && figs.every((w) => w.frei) && !deck.size) {
        C.mesh.visible = false;
        life.people.mehr = null;
        return;
      }
      C.mesh.visible = true;
      // Ob Kai, Speicher, Schiff und Kran noch da sind, reicht ein paarmal je Sekunde
      takt -= dt;
      const sicht = takt < 0;
      if (sicht) {
        takt = 0.12;
        for (const B of hoefe.slice())
          if (sigil(B) !== B.sig) {
            aufloesen(B);
            hoefe.splice(hoefe.indexOf(B), 1);
          }
        pruefe();
        verteile();
        for (const B of hoefe) {
          const K = B.kran?.K;
          if (K && !(W.M.get(B.kai)?.out?.krane?.includes(K) || W.items.some((i) => i.t === 'hafenkran' && W.M.get(i.id)?.out?.krane?.includes(K)))) kranAb(B);
        }
      }
      // Leute einstellen, nach dem Laden stehen sie gleich da
      spawn -= dt;
      if (spawn < 0) {
        spawn = erst ? 0 : 0.9;
        let neu = 0;
        for (const B of hoefe) {
          for (let i = 0; i < B.want; i++)
            if (!figs.some((w) => w.B === B && w.rang === i && !w.aus)) {
              stelleEin(B, i, erst);
              neu++;
              if (!erst) break;
            }
          const K = B.kran;
          if (K && B.want && !figs.some((w) => w.rad === K.K)) stelleEin(B, 'rad');
        }
        erst = erst && !neu;
      }
      for (const B of hoefe) {
        if (B.st) B.st.halt = B.anBord > 0 || !!B.steg;
        if (B.kran) {
          B.kran.prog ??= kranfahrt(B);
          B.kran.prog.next();
        }
        // alles erledigt: nach einer Weile geht es andersherum
        if (B.want && !figs.some((w) => w.B === B && w.job)) {
          B.pause += dt;
          if (B.pause > 9) {
            B.pause = 0;
            B.ein = !B.ein;
          }
        }
      }
      // Wer weit weg ist, rückt nur jedes zweite Bild weiter, dafür doppelt so weit. Außerhalb des Bilds jedes vierte
      const db = dt,
        cam = life.cam;
      bild = (bild + 1) & 3;
      for (const B of hoefe) B.nah = !cam || (B.x - cam.position.x) ** 2 + (B.z - cam.position.z) ** 2 + cam.position.y ** 2 < 700;
      fern = hoefe.every((B) => !B.nah);
      const K = cam?.matrixWorld.elements,
        [cx, cy, cz] = cam ? cam.position : [0, 0, 0];
      figs.forEach((w, i) => {
        w.du = w.frei ? 0 : (w.dran ? 0 : w.du || 0) + db;
        w.dran = true;
        if (w.frei || !cam || w.neu || fern) return;
        const v = w.paar?.a || w, // zwei an einer Kiste gehen im selben Takt
          x = v.x - cx,
          y = v.y - cy,
          z = v.z - cz,
          d = hyp(x, y, z),
          n = d > 4 && x * K[8] + y * K[9] + z * K[10] > -0.7 * d ? 3 : d < 16 && (v.v > 0.04 || v.last || v.paar || v.schiff || v.bk > 0) ? 0 : 1; // wer nur steht, braucht auch nicht jedes
        w.dran = (((v === w ? i : figs.indexOf(v)) ^ bild) & n) === 0;
      });
      for (const w of figs) {
        if (w.frei || !w.dran) continue;
        dt = w.du;
        // Schiff fort, während jemand an Bord ist
        if (w.schiff && !w.aus && w.B.st !== w.schiff) weg(w);
        if (w.rad && !w.aus && (!w.B.kran || (!w.B.want && !w.B.kran.faehrt))) weg(w);
        if (w.aus) {
          w.sc -= dt * 4;
          if (w.sc <= 0) {
            frei(w);
            continue;
          }
        } else {
          w.sc = Math.min(1, w.sc + dt * 3.5);
          if (w.prog?.next().done) {
            if (!w.frei && !w.aus) weg(w);
            if (w.frei) continue;
          }
        }
      }
      dt = db;
      const mehr = (life.people.mehr ??= []);
      mehr.length = 0;
      const halb = (B) => !fern && !B.nah && bild & 1;
      for (const B of hoefe) {
        if (halb(B)) continue;
        zeigStapel(B.pile);
        if (B.kiste) zeigStapel(B.kiste);
        if (B.kran) {
          zeigStapel(B.kran.land);
          zeigStapel(B.kran.bord);
        }
        if (B.karre) {
          const l = B.karre,
            w = figs.find((q) => q.karre === l);
          if (w) {
            l.x = w.x + Math.sin(w.a) * 0.14;
            l.z = w.z + Math.cos(w.a) * 0.14;
            l.a = w.a;
            l.y = w.y;
            l.roll += ((w.rw ? -1 : 1) * w.v * dt) / 0.25;
          }
          if (w?.drin) C.hide(l.b, 5);
          else l.zeig();
        }
        if (B.katze) zeigKatze(B);
        if (B.tor) zeigTor(B);
      }
      let s = 0;
      for (const [, l] of deck) {
        zeigStapel(l);
        const st = l.st;
        // Tritt hinter der Bordwand, solange das Schiff liegt
        if (l.d.tritt && st.lade && fest(st) && s < tritte.length && l.seite) {
          const z = st.lade.z,
            r = st.H.p(l.seite, (z * 2) / st.H.L, 1, -0.12),
            p = life.ships.pt(st, [r[0] - l.seite * 0.36, lerp(r[1], st.deck, 0.5) - 0.05, z], B3);
          C.set(tritte[s++], p[0], p[1], p[2], st.a + Math.PI / 2, 0, 0, 1, Math.max(0.3, (lerp(r[1], st.deck, 0.5) - st.deck) / 0.34));
        }
      }
      for (; s < tritte.length; s++) C.hide(tritte[s]);
      for (const w of figs)
        if (!w.frei && w.dran) {
          dt = w.du;
          zeig(w);
        }
      dt = db;
      for (const w of figs) {
        if (w.frei) continue;
        if (w.paar && w.dran) paarHand(w);
        if (!w.drin && !w.schiff && !w.rad) mehr.push(w);
      }
      for (const w of figs) {
        const fort = w.frei || w.fort;
        w.F.still = fort ? w.leer : !w.dran;
        w.leer = fort;
      }
      C.flush();
      for (const r of stapelRigs) r.F.still = true;
    },
    // für Prüfungen
    get stand() {
      return { hoefe, figs, deck, C };
    },
  };
}
