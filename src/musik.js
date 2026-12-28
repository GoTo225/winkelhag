// Musik: Laute, Harfe, Blockflöte und Fidel, alles gerechnet. Ruhige Stücke in Kirchentonarten, dazwischen lange Stille.
// Kein Glockenspiel, kein Glitzern: jeder Ton klingt nach Holz, Darm oder Atem. audio.js ruft weiter() und leiht sich zupf() und floete()
// Gezupfte Saite (Karplus-Strong): ein Rauschstoß läuft durch eine Schleife und verliert dabei Höhen.
// hell: Fingernagel oder Kuppe, lang: Nachklang in Sekunden
export function saite(c, f, hell = 0.4, lang = 3) {
  const sr = c.sampleRate,
    n = Math.ceil(sr * lang),
    b = c.createBuffer(1, n, sr),
    d = b.getChannelData(0),
    P = sr / f - 0.5, // der Tiefpass der Schleife verzögert um eine halbe Probe
    N = Math.floor(P),
    fr = P - N,
    L = new Float32Array(N + 2),
    zu = 0.001 ** (1 / (f * lang * 0.9));
  // Anriss: weiches Rauschen, an einem Fünftel der Länge gezupft
  let lp = 0,
    s = 7 + Math.round(f * 13);
  for (let i = 0; i < L.length; i++) {
    s = (s * 16807) % 2147483647;
    lp += (s / 1073741823 - 1 - lp) * hell;
    L[i] = lp;
  }
  const q = Math.max(1, Math.round(N / 5)),
    A = L.map((v, i) => v - 0.8 * L[(i - q + L.length) % L.length]);
  let m = 0;
  for (const v of A) m += v / A.length;
  L.set(A.map((v) => v - m));
  let k = 0,
    alt = 0,
    mx = 0;
  for (let i = 0; i < n; i++) {
    const a = L[(k + 1) % L.length],
      e = L[(k + 2) % L.length],
      v = e + (a - e) * fr;
    L[k] = (v * 0.5 + alt * 0.5) * zu;
    alt = v;
    k = (k + 1) % L.length;
    d[i] = v;
    if (Math.abs(v) > mx) mx = Math.abs(v);
  }
  const an = sr * 0.004,
    aus = n * 0.25;
  for (let i = 0; i < n; i++) d[i] *= (Math.min(1, i / an) * Math.min(1, (n - i) / aus)) / mx;
  return b;
}
// Tonleitern auf ihrem Grundton: dorisch, mixolydisch, äolisch
const LEITER = [
    [0, 2, 3, 5, 7, 9, 10],
    [0, 2, 4, 5, 7, 9, 10],
    [0, 2, 3, 5, 7, 8, 10],
  ],
  // Bassgänge in Stufen, je Takt eine. Offener Halbschluss in der Mitte, Heimkehr am Ende
  GANG = [
    [
      [0, 0, 6, 4, 0, 3, 4, 0],
      [0, 6, 0, 4, 2, 3, 6, 0],
      [0, 3, 0, 4, 5, 3, 4, 0],
    ],
    [
      [0, 6, 3, 0, 0, 6, 4, 0],
      [0, 3, 0, 6, 3, 0, 6, 0],
    ],
    [
      [0, 6, 5, 4, 0, 3, 6, 0],
      [0, 3, 6, 2, 5, 3, 4, 0],
    ],
  ];
export class Musik {
  // aus: wohin die Musik klingt, hall: Eingang des Halls. zufall nur für Prüfungen
  constructor(c, aus, hall, zufall = Math.random) {
    this.c = c;
    this.r = zufall;
    this.S = new Map();
    this.st = null;
    // Korpus: Luft und Decke eines kleinen Instruments, oben weich
    const e = (this.ein = c.createGain()),
      K = [
        ['peaking', 118, 1.6, 4],
        ['peaking', 235, 1.8, 3.5],
        ['peaking', 520, 1.2, 1.5],
        ['lowpass', 2700, 0.5, 0],
      ].map(([t, f, q, g]) => {
        const b = c.createBiquadFilter();
        b.type = t;
        b.frequency.value = f;
        b.Q.value = q;
        b.gain.value = g;
        return b;
      });
    K.reduce((a, b) => (a.connect(b), b), e).connect(aus);
    const h = c.createGain();
    h.gain.value = 0.3;
    K[3].connect(h).connect(hall);
    this.trocken = aus;
    this.hall = hall;
  }
  R(a, b) {
    return a + this.r() * (b - a);
  }
  // Jede Tonhöhe wird einmal gerechnet und behalten
  saite(f, art) {
    const k = art * 4096 + Math.round(12 * Math.log2(f / 55));
    let b = this.S.get(k);
    if (!b) this.S.set(k, (b = saite(this.c, 55 * 2 ** (Math.round(12 * Math.log2(f / 55)) / 12), [0.24, 0.17, 0.2][art], [2.8, 3.8, 0.7][art])));
    return b;
  }
  // Ein Zupfer. art: 0 Laute (Kuppe), 1 Harfe (länger, dunkler), 2 kurz gedämpft
  zupf(f, t, v, art = 0, ziel = this.ein) {
    const b = this.saite(f, art),
      s = this.c.createBufferSource(),
      g = this.c.createGain();
    s.buffer = b;
    s.playbackRate.value = f / (55 * 2 ** (Math.round(12 * Math.log2(f / 55)) / 12)); // liegt fast immer genau auf dem Halbton
    g.gain.value = v;
    s.connect(g).connect(ziel);
    s.start(t);
  }
  // Blockflöte: fast ein Sinus, etwas Atem, das Beben kommt erst spät
  floete(f, t, l, v, ziel = this.ein) {
    const { c } = this,
      a = c.createGain(),
      w = c.createOscillator(),
      wg = c.createGain();
    a.gain.setValueAtTime(0, t);
    a.gain.linearRampToValueAtTime(v, t + 0.07);
    a.gain.setValueAtTime(v, t + Math.max(0.08, l - 0.12));
    a.gain.linearRampToValueAtTime(0, t + l);
    w.frequency.value = 4.6;
    wg.gain.setValueAtTime(0, t);
    wg.gain.linearRampToValueAtTime(l > 0.7 ? f * 0.0035 : 0, t + l * 0.8);
    w.connect(wg);
    w.start(t);
    w.stop(t + l);
    for (const [m, g] of [
      [1, 1],
      [2, 0.07],
      [3, 0.09],
    ]) {
      const o = c.createOscillator(),
        k = c.createGain();
      o.frequency.setValueAtTime(f * m * 0.985, t);
      o.frequency.linearRampToValueAtTime(f * m, t + 0.06);
      wg.connect(o.frequency);
      k.gain.value = g;
      o.connect(k).connect(a);
      o.start(t);
      o.stop(t + l + 0.02);
    }
    if (this.rauschen) {
      const s = c.createBufferSource(),
        b = c.createBiquadFilter(),
        k = c.createGain();
      s.buffer = this.rauschen;
      s.loop = true;
      b.type = 'bandpass';
      b.frequency.value = f * 2;
      b.Q.value = 1.5;
      k.gain.value = 0.05;
      s.connect(b).connect(k).connect(a);
      s.start(t, this.r());
      s.stop(t + l + 0.02);
    }
    a.connect(ziel);
  }
  // Fidel als Halteton: Grundton und Quinte, sehr leise, der Bogen atmet
  bordun(f, t, l, v) {
    const { c } = this,
      a = c.createGain(),
      b = c.createBiquadFilter();
    b.type = 'lowpass';
    b.frequency.value = 520;
    b.Q.value = 0.3;
    a.gain.setValueAtTime(0, t);
    a.gain.linearRampToValueAtTime(v, t + Math.min(3, l * 0.3));
    for (let u = 3; u + 3 < l; u += 2.6) a.gain.linearRampToValueAtTime(v * this.R(0.6, 1), t + u);
    a.gain.linearRampToValueAtTime(0, t + l);
    for (const [m, g] of [
      [1, 1],
      [1.0025, 0.6],
      [1.5, 0.5],
    ]) {
      const o = c.createOscillator(),
        k = c.createGain();
      o.type = 'sawtooth';
      o.frequency.value = f * m;
      k.gain.value = g;
      o.connect(k).connect(b);
      o.start(t);
      o.stop(t + l + 0.05);
    }
    b.connect(a).connect(this.ein);
  }
  ton(T, s) {
    return T.grund * 2 ** (Math.floor(s / 7) + T.leiter[((s % 7) + 7) % 7] / 12);
  }
  // Ein Stück: zwei Teile zu acht Takten, A A B A. Die Melodie geht in Schritten und landet auf schweren Zeiten im Akkord
  stueck(nacht) {
    const w = (n) => Math.floor(this.r() * n),
      m = nacht ? [0, 2][w(2)] : w(3),
      drei = this.r() < 0.6,
      z = drei ? 3 : 4,
      gang = GANG[m],
      teil = (bass, hoch) => {
        // Rhythmen je Takt: Länge in Schlägen
        const muster = drei
            ? [[2, 1], [1, 1, 1], [1.5, 0.5, 1], [3], [2, 1]]
            : [[2, 2], [2, 1, 1], [1.5, 0.5, 2], [3, 1], [1, 1, 2]],
          a = [muster[w(muster.length)], muster[w(muster.length)]],
          L = [];
        let s = hoch + [0, 2, 4][w(3)];
        bass.forEach((b, i) => {
          const halb = i === 3,
            ende = i === 7,
            rh = halb || ende ? [z] : a[i % 2],
            T = [];
          let u = 0;
          rh.forEach((l, j) => {
            if (ende) s = 7 * Math.round(s / 7) || 0;
            else if (halb) s = [1, 4, 8].reduce((p, q) => (Math.abs(q - s) < Math.abs(p - s) ? q : p));
            else if (!j) {
              // nächster Ton des Dreiklangs über dem Bass
              const k = [0, 2, 4, 7, 9].map((q) => b - (b > 3 ? 7 : 0) + q).filter((q) => q > -2 && q < 10);
              const ziel = s + [-2, -1, 1, 2][w(4)];
              s = k.reduce((p, q) => (Math.abs(q - ziel) < Math.abs(p - ziel) ? q : p), k[0]);
            } else s = Math.max(-1, Math.min(9, s + [-1, 1, -1, 1, -2][w(5)]));
            T.push([u, s, l]);
            u += l;
          });
          L.push({ b, T });
        });
        return L;
      },
      A = teil(gang[w(gang.length)], 0),
      B = teil(gang[w(gang.length)], 3),
      art = w(4);
    return {
      leiter: LEITER[m],
      grund: [146.83, 130.81, 164.81, 110, 123.47][w(5)] * (nacht ? 0.8909 : 1),
      z,
      schlag: 60 / this.R(48, 60) / (drei ? 1.15 : 1),
      takte: [...A, ...A, ...B, ...A],
      harfe: art === 1,
      fl: !nacht && art >= 2, // nachts nur Saiten
      bo: art === 0 || art === 3,
      seed: this.r(),
    };
  }
  // Regelmäßig rufen, plant eine halbe Sekunde voraus. laut 0 bis 1, still: jetzt nichts Neues anfangen
  weiter(t, nacht = false, still = false) {
    if (!this.st) {
      if (still || t < (this.ab ?? (this.ab = t + this.R(3, 8)))) return;
      this.st = Object.assign(this.stueck(nacht), { i: 0, t: t + 4 });
      this.vor = this.toene(this.st);
      const { st } = this,
        l = st.takte.length * st.z * st.schlag;
      if (st.bo) this.bordun(st.grund / (st.grund > 140 ? 2 : 1), st.t + st.z * st.schlag * 8, l * 0.72, 0.011);
    }
    const { st } = this;
    // Saiten bis zum ersten Ton auf Vorrat, je Aufruf eine, sonst stockt das Bild
    if (this.vor?.length) this.saite(...this.vor.pop());
    while (st && st.i < st.takte.length && st.t < t + 0.6) {
      this.takt(st, st.takte[st.i], st.i, Math.max(st.t, t));
      st.t += st.z * st.schlag * (st.i % 8 === 7 ? 1.12 : 1); // am Ende jeder Zeile Luft holen
      st.i++;
    }
    if (st.i >= st.takte.length && t > st.t) {
      this.st = null;
      this.ab = t + this.R(14, 38);
    }
  }
  toene(T) {
    const m = new Map(),
      art = T.harfe ? 1 : 0,
      dazu = (f) => m.set(Math.round(12 * Math.log2(f / 55)), [f, art]);
    for (const { b, T: M } of T.takte) {
      const be = b > 3 ? b - 7 : b;
      for (const q of [0, 4, 7, 11]) dazu(this.ton(T, be + q) / 2);
      if (T.grund <= 150) for (const q of [4, 7]) dazu(this.ton(T, be + q));
      for (const [, s] of M) dazu(this.ton(T, s));
    }
    return [...m.values()];
  }
  takt(T, { b, T: M }, i, t) {
    const s = T.schlag,
      zeile = (i / 8) | 0,
      ende = i % 8 === 7,
      hu = () => this.R(-0.012, 0.018),
      be = b > 3 ? b - 7 : b, // Bass nah am Grundton halten
      art = T.harfe ? 1 : 0,
      sg = T.fl && zeile % 2 === 1; // jede zweite Zeile singt die Flöte
    // Begleitung: Bass, dann Quinte und Oktave, in leeren Klängen ohne Terz
    this.zupf(this.ton(T, be) / 2, t + Math.max(0, hu()), 0.13, art);
    const muster = T.z === 3 ? [[1, 4], [2, 7]] : [[1, 4], [2, 7], [3, 4]];
    if (!ende) for (const [u, q] of muster) if (i % 2 || u !== 2 || T.seed > 0.5) this.zupf(this.ton(T, be + q) / (T.grund > 150 ? 2 : 1), t + u * s + Math.max(0, hu()), 0.05 * this.R(0.8, 1.1), art);
    if (ende) [4, 7, 11].forEach((q, j) => this.zupf(this.ton(T, be + q) / 2, t + 0.05 + j * 0.055, 0.06, art));
    for (const [u, st, l] of M) {
      const f = this.ton(T, st),
        z = t + u * s + Math.max(0, hu()),
        v = (u ? 0.085 : 0.11) * this.R(0.88, 1.08);
      if (sg) this.floete(f * 2, z + 0.02, l * s * 0.94, 0.016 * (u ? 0.9 : 1));
      this.zupf(f, z, sg ? v * 0.45 : v, art);
      // selten ein Vorschlag von oben, wie ihn Lautenisten spielen
      if (!sg && l >= 2 && this.r() < 0.16) this.zupf(this.ton(T, st + 1), z - 0.07, v * 0.45, 2);
    }
  }
}
// Hall einer kleinen Stube aus Holz und Stein: kurz und ohne scharfe Höhen
export function hallraum(c, sek = 1.7) {
  const v = c.createConvolver(),
    b = c.createBuffer(2, c.sampleRate * sek, c.sampleRate);
  for (let k = 0; k < 2; k++) {
    const x = b.getChannelData(k);
    let y = 0;
    for (let i = 0; i < x.length; i++) {
      const u = i / x.length;
      y += (Math.random() * 2 - 1 - y) * (0.5 - 0.38 * u); // nach hinten immer dunkler
      x[i] = y * (1 - u) ** 3.2;
    }
  }
  v.buffer = b;
  return v;
}
