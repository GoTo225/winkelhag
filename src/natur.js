// Natur, alles gerechnet: Bach, Ufer, Brunnen, Wind, Laub, Vögel, Grillen. Keine Musik.
// Wasser klingt durch Luftblasen: jede ist ein kurzer Ton, der ausklingt und dabei etwas steigt. Kleine sind hoch, große tief.
// Aus langen Vorräten spielt lage() immer neue Ausschnitte in wechselndem Tempo übereinander, so wiederholt sich nichts
const R = (a, b) => a + Math.random() * (b - a);
// Eine Blase mit Halbmesser r (Meter) in d ab Probe i. Ton 3/r Hz, Dämpfung nach van den Doel
export function blase(d, sr, i, r, g, steigt = 0.1) {
  const b = 0.13 / r + 0.0072 * r ** -1.5,
    n = Math.min(d.length - i, Math.ceil((sr * 5.5) / b)),
    k = Math.exp(-b / sr),
    an = Math.min(n, sr * 0.0012);
  let ph = 0,
    e = g,
    w = (Math.PI * 2 * 3) / r / sr;
  const dw = (w * steigt * b) / sr;
  for (let j = 0; j < n; j++) {
    d[i + j] += Math.sin(ph) * e * (j < an ? j / an : 1);
    ph += w;
    w += dw;
    e *= k;
  }
}
// Vorrat an Wasser, Stück für Stück gefüllt (füll), damit kein Bild darauf wartet
export class Vorrat {
  constructor(c, art, sek) {
    Object.assign(this, { sr: c.sampleRate, art, b: c.createBuffer(1, Math.ceil(c.sampleRate * sek), c.sampleRate), t: 0, sek, y: 0, dicht: 1 });
    this.d = this.b.getChannelData(0);
  }
  get fertig() {
    return this.t >= this.sek - 0.4;
  }
  fuell(sek = 0.5) {
    const { d, sr, art } = this,
      bis = Math.min(this.sek - 0.3, this.t + sek);
    while (this.t < bis) {
      // Es gluckst in Schüben: die Dichte wandert
      this.dicht = Math.min(1.9, Math.max(0.25, this.dicht + R(-0.09, 0.09)));
      if (art === 'gluck') {
        // größere Blasen, gern mehrere kurz hintereinander, jede etwas kleiner
        this.t += (-Math.log(1 - Math.random()) / 17) * (2.1 - this.dicht);
        let r = 0.0021 + 0.0048 * Math.random() ** 2.6,
          t = this.t;
        for (let k = 1 + ((Math.random() * 3.4) | 0); k-- && t < bis; ) {
          blase(d, sr, (t * sr) | 0, r, 0.26 * Math.random() ** 1.8 * (r / 0.007) ** 0.5 + 0.006, R(0, 0.06));
          t += R(0.025, 0.09);
          r *= R(0.8, 1.02);
        }
      } else if (art === 'riesel') {
        // viele kleine, leise: das helle Rieseln über Steine
        this.t += -Math.log(1 - Math.random()) / (230 * this.dicht);
        blase(d, sr, (this.t * sr) | 0, 0.0009 + 0.0022 * Math.random() ** 1.7, 0.16 * Math.random() ** 2.6 + 0.008, R(0, 0.04));
      } else {
        // Tropfen im Brunnen: erst der Aufschlag, dann die Blase
        this.t += -Math.log(1 - Math.random()) / (26 * this.dicht);
        const i = (this.t * sr) | 0,
          g = 0.16 * Math.random() ** 1.6 + 0.01;
        for (let j = 0; j < sr * 0.004 && i + j < d.length; j++) d[i + j] += (Math.random() - 0.5) * g * 0.5 * Math.exp(-j / (sr * 0.0011));
        blase(d, sr, i + ((sr * R(0.004, 0.02)) | 0), 0.0011 + 0.0026 * Math.random() ** 1.5, g, R(0.01, 0.1));
      }
    }
    if (this.t >= this.sek - 0.4) this.t = this.sek;
  }
}
// Rauschen, das wie Wasser oder Wind gefärbt ist: rosa, lang genug, dass die Naht nie auffällt
export function rauschen(c, sek, rosa = true) {
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * sek), c.sampleRate),
    d = b.getChannelData(0);
  let p = 0,
    q = 0,
    s = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    if (!rosa) {
      d[i] = w;
      continue;
    }
    p = 0.99765 * p + w * 0.099046;
    q = 0.963 * q + w * 0.2965164;
    s = 0.57 * s + w * 1.0526913;
    d[i] = (p + q + s + w * 0.1848) * 0.16;
  }
  // Anfang und Ende ineinander blenden
  const n = Math.min(d.length >> 2, c.sampleRate);
  for (let i = 0; i < n; i++) {
    const k = i / n;
    d[i] = d[i] * Math.sqrt(k) + d[d.length - n + i] * Math.sqrt(1 - k);
  }
  return [b, sek - n / c.sampleRate];
}
// Spielt endlos wechselnde Ausschnitte eines Vorrats: [Puffer, nutzbare Sekunden]. Rufen, so oft es geht
export class Lage {
  constructor(c, ziel, { tempo = [0.9, 1.12], dauer = [5, 11], laut = [0.6, 1] } = {}) {
    Object.assign(this, { c, tempo, dauer, laut, t: 0 });
    this.g = c.createGain();
    this.g.gain.value = 0;
    this.g.connect(ziel);
  }
  weiter(t, puffer, sek) {
    if (this.t > t + 0.6) return;
    const { c } = this,
      l = Math.min(R(...this.dauer), sek * 0.6),
      v = R(...this.tempo),
      s = c.createBufferSource(),
      g = c.createGain(),
      a = Math.max(t, this.t),
      bl = Math.min(2.2, l * 0.35);
    s.buffer = puffer;
    s.playbackRate.value = v;
    const h = R(...this.laut);
    g.gain.setValueAtTime(0, a);
    g.gain.linearRampToValueAtTime(h, a + bl);
    g.gain.linearRampToValueAtTime(h * R(0.75, 1.15), a + l - bl);
    g.gain.linearRampToValueAtTime(0, a + l);
    s.connect(g).connect(this.g);
    s.start(a, R(0, Math.max(0, sek - l * v)), l * v);
    this.t = a + l - bl;
  }
}
// ---------- Vögel ----------
// Jede Strophe ist eine Liste von Lauten: [Beginn, Länge, Hz am Anfang, in der Mitte, am Ende, Lautstärke, Beben in Hz je Sekunde]
const ART = {
  // flötend, tief und gelassen
  amsel() {
    const L = [];
    let t = 0,
      f = R(1500, 2100);
    for (let i = 0, n = 3 + ((Math.random() * 4) | 0); i < n; i++) {
      const l = R(0.12, 0.34);
      L.push([t, l, f * R(0.94, 1.02), f * R(0.98, 1.1), f * R(0.92, 1.06), R(0.7, 1), Math.random() < 0.25 ? 28 : 0]);
      t += l + R(0.03, 0.1);
      f = Math.min(2700, Math.max(1350, f * R(0.78, 1.28)));
    }
    for (let i = 0, n = Math.random() * 4; i < n; i++, t += 0.05) L.push([t, 0.045, R(3200, 4600), R(4000, 5200), R(2800, 4000), 0.22, 0]); // das Zwitschern am Ende
    return L;
  },
  // zwei Töne im Wechsel, ein paar Mal
  meise() {
    const h = R(4300, 5000),
      u = h * R(0.72, 0.8),
      s = R(0.27, 0.34),
      L = [];
    for (let i = 0, n = 3 + ((Math.random() * 4) | 0); i < n; i++) L.push([i * s, 0.1, h * 0.98, h, h * 0.97, 0.6, 0], [i * s + s * 0.45, 0.12, u * 1.03, u, u * 0.98, 0.75, 0]);
    return L;
  },
  // kurzes Tschilpen
  spatz() {
    const L = [];
    let t = 0;
    for (let i = 0, n = 2 + ((Math.random() * 6) | 0); i < n; i++) {
      L.push([t, R(0.05, 0.08), R(2600, 3100), R(3900, 4700), R(2500, 3000), R(0.45, 0.8), 0]);
      t += R(0.18, 0.5);
    }
    return L;
  },
  // schneller Lauf nach unten mit Schnörkel
  fink() {
    const L = [];
    let t = 0,
      f = R(4600, 5300);
    for (let i = 0; i < 9; i++) {
      L.push([t, 0.06, f, f * 0.86, f * 0.72, 0.35 + i * 0.05, 0]);
      t += 0.105 - i * 0.003;
      f *= 0.945;
    }
    L.push([t + 0.02, 0.09, 2500, 3900, 3300, 0.8, 0], [t + 0.12, 0.13, 3700, 3000, 2300, 0.7, 0]);
    return L;
  },
  // Ringeltaube: dunkel, fünfsilbig
  taube() {
    const f = R(410, 470);
    return [
      [0, 0.28, f, f * 1.03, f * 0.98, 0.8, 0],
      [0.38, 0.62, f * 1.04, f * 1.08, f, 1, 0],
      [1.1, 0.5, f, f * 1.02, f * 0.96, 0.85, 0],
      [1.78, 0.24, f, f * 1.01, f * 0.97, 0.6, 0],
      [2.1, 0.26, f * 0.99, f, f * 0.95, 0.55, 0],
    ];
  },
  // nachts, selten, aus dem Wald
  kauz() {
    const f = R(640, 720);
    return [
      [0, 0.7, f * 0.96, f * 1.02, f * 0.92, 0.8, 0],
      [2.4, 0.18, f * 0.95, f, f * 0.96, 0.4, 0],
      [2.8, 1.3, f, f * 1.04, f * 0.88, 0.9, 13],
    ];
  },
};
export const VOEGEL = Object.keys(ART);
export function vogel(c, art, t, g, ziel, hall) {
  let ende = 0;
  for (const [a, l, f0, f1, f2, v, beben] of ART[art]()) {
    const o = c.createOscillator(),
      e = c.createGain(),
      u = t + a;
    o.frequency.setValueAtTime(f0, u);
    o.frequency.linearRampToValueAtTime(f1, u + l * 0.45);
    o.frequency.linearRampToValueAtTime(f2, u + l);
    e.gain.setValueAtTime(0, u);
    e.gain.linearRampToValueAtTime(g * v, u + Math.min(0.03, l * 0.3));
    e.gain.setValueAtTime(g * v, u + l * 0.55);
    e.gain.linearRampToValueAtTime(0, u + l);
    if (beben) {
      const w = c.createOscillator(),
        k = c.createGain();
      w.frequency.value = beben;
      k.gain.value = f1 * 0.03;
      w.connect(k).connect(o.frequency);
      w.start(u);
      w.stop(u + l);
    }
    o.connect(e).connect(ziel);
    if (hall) e.connect(hall);
    o.start(u);
    o.stop(u + l + 0.02);
    ende = Math.max(ende, a + l);
  }
  return ende;
}
// Eine Grille zirpt in kurzen Stößen aus drei bis vier Flügelschlägen, jede in ihrem eigenen Takt
export function grille(c, t, g, ziel, { f = 4200, n = 4, takt = 0.62, stoesse = 6 } = {}) {
  const o = c.createOscillator(),
    e = c.createGain();
  o.frequency.value = f;
  e.gain.setValueAtTime(0, t);
  let u = t;
  for (let i = 0; i < stoesse; i++) {
    for (let k = 0; k < n; k++) {
      const a = u + k * 0.034;
      e.gain.setValueAtTime(0, a);
      e.gain.linearRampToValueAtTime(g * (0.6 + 0.4 * (k / n)), a + 0.008);
      e.gain.linearRampToValueAtTime(0, a + 0.024);
    }
    u += takt * R(0.94, 1.08);
  }
  o.connect(e).connect(ziel);
  o.start(t);
  o.stop(u + 0.05);
  return u - t;
}
// Hall im Freien: wenig, dunkel, von Waldrand und Hauswänden
export function weite(c, sek = 1.5) {
  const v = c.createConvolver(),
    b = c.createBuffer(2, c.sampleRate * sek, c.sampleRate);
  for (let k = 0; k < 2; k++) {
    const x = b.getChannelData(k);
    let y = 0;
    for (let i = c.sampleRate * 0.018; i < x.length; i++) {
      const u = i / x.length;
      y += (Math.random() * 2 - 1 - y) * (0.4 - 0.3 * u);
      x[i | 0] = y * (1 - u) ** 3;
    }
  }
  v.buffer = b;
  return v;
}
