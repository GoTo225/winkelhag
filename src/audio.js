// Klang: Wind, Vögel, Grillen, Regen, Wasser, Stimmen, Tiere, Glocke und Tanzmusik, alles erzeugt. Die ruhige Musik steht in musik.js.
// Alles mit einem Ort in der Welt geht durch bei(x, z, ...): es kommt von dort, wo es im Bild ist, und wird mit der Entfernung dumpfer
import { Musik, hallraum } from './musik.js';
const hyp = Math.hypot,
  cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  R = (a, b) => a + Math.random() * (b - a),
  BEAT = 0.5;
export class Sound {
  constructor() {
    this.on = false;
    this.t = 0;
  }
  // Hinter dem Ladebild alles anlegen, angehalten und stumm: beim ersten Klick stand das Bild dafür bis zu einer Sekunde
  vor() {
    if (this.c) return;
    this.start();
    this.on = false;
    this.m.gain.cancelScheduledValues(0);
    this.m.gain.value = 0;
    this.c.suspend();
  }
  start() {
    if (this.c) {
      this.c.resume();
      this.on = true;
      this.m.gain.setTargetAtTime(0.6, this.c.currentTime, 0.4);
      return;
    }
    const c = (this.c = new AudioContext()),
      m = (this.m = c.createGain());
    m.gain.value = 0;
    m.gain.setTargetAtTime(0.6, c.currentTime, 1.2);
    m.connect(c.destination);
    const b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate),
      d = b.getChannelData(0);
    let p = 0;
    for (let i = 0; i < d.length; i++) {
      p = p * 0.97 + (Math.random() * 2 - 1) * 0.03;
      d[i] = p * 6;
    }
    this.buf = b;
    const wh = (this.white = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)),
      e = wh.getChannelData(0);
    for (let i = 0; i < e.length; i++) e[i] = Math.random() * 2 - 1;
    const loop = (buf, f, q, ty, ort) => {
      const s = c.createBufferSource();
      s.buffer = buf;
      s.loop = true;
      const k = c.createBiquadFilter();
      k.type = ty;
      k.frequency.value = f;
      k.Q.value = q;
      const g = c.createGain();
      g.gain.value = 0;
      s.connect(k).connect(g).connect(ort ? ort.ein : m);
      s.start();
      g.f = k.frequency;
      return g;
    };
    // Ein paar Orte im Raum, reihum vergeben: erst dumpfer, dann nach links oder rechts
    const raum = () => {
      const ein = c.createGain(),
        lp = c.createBiquadFilter(),
        pan = c.createStereoPanner();
      lp.type = 'lowpass';
      lp.frequency.value = 16000;
      lp.Q.value = 0.3;
      ein.connect(lp).connect(pan).connect(m);
      return { ein, lp, pan, bis: 0 };
    };
    this.orte = Array.from({ length: 10 }, raum);
    this.ufer = raum(); // Wasser und Kapelle haben ihren eigenen, der wandert mit
    this.kapelle = raum();
    this.ziel = m;
    this.wind = loop(b, 420, 0.4, 'lowpass');
    this.rain = loop(wh, 5200, 0.3, 'highpass');
    this.water = loop(wh, 950, 0.7, 'bandpass', this.ufer);
    this.deep = loop(b, 260, 0.9, 'bandpass', this.ufer);
    this.crowd = loop(b, 520, 1.3, 'bandpass');
    this.laub = loop(wh, 2600, 0.4, 'bandpass'); // Rauschen in den Kronen, nur nah an Bäumen
    this.near = { w: 0, p: 0, m: 0, b: 0, f: 0 };
    this.na = this.nv = c.currentTime + 2;
    const v = (this.rev = hallraum(c));
    const vg = c.createGain();
    vg.gain.value = 0.35;
    v.connect(vg).connect(m);
    this.on = true;
    this.nb = c.currentTime + 1;
    this.musik = new Musik(c, m, v);
    this.musik.rauschen = wh;
  }
  stop() {
    this.on = false;
    this.m?.gain.setTargetAtTime(0, this.c.currentTime, 0.2);
  }
  // Wo ist (x, z) im Bild, und wie weit weg? fn spielt seine Töne dann von dort
  bei(x, z, fn, nach = 3) {
    const t = this.c.currentTime;
    if (!this.cam) return fn();
    const o = this.orte.reduce((a, b) => (b.bis < a.bis ? b : a));
    this.stelle(o, x, z, o.bis > t ? 0.05 : 0);
    o.bis = t + nach;
    this.ziel = o.ein;
    fn();
    this.ziel = this.m;
  }
  stelle(o, x, z, weich = 0) {
    const E = this.cam.matrixWorld.elements,
      P = this.cam.position,
      dx = x - P.x,
      dz = z - P.z,
      n = hyp(E[0], E[2]) || 1,
      d = hyp(dx, P.y - 1, dz),
      seite = cl(((dx * E[0] + dz * E[2]) / n / Math.max(d, 6)) * 1.3, -0.75, 0.75),
      hz = 700 + 15000 / (1 + (Math.max(0, d - 14) / 26) ** 2),
      t = this.c.currentTime;
    if (weich) {
      o.pan.pan.setTargetAtTime(seite, t, weich);
      o.lp.frequency.setTargetAtTime(hz, t, weich);
    } else {
      o.pan.pan.cancelScheduledValues(t);
      o.pan.pan.setValueAtTime(seite, t);
      o.lp.frequency.cancelScheduledValues(t);
      o.lp.frequency.setValueAtTime(hz, t);
    }
    return [seite, hz];
  }
  tone(f, t, l, g, ty = 'sine', to = f, rev = 0.4) {
    to = to || f;
    const c = this.c,
      o = c.createOscillator(),
      a = c.createGain();
    o.type = ty;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(to, t + l * 0.8);
    a.gain.setValueAtTime(0, t);
    a.gain.linearRampToValueAtTime(g, t + 0.012);
    a.gain.exponentialRampToValueAtTime(0.0001, t + l);
    o.connect(a);
    a.connect(this.ziel);
    if (rev) {
      const r = c.createGain();
      r.gain.value = rev;
      a.connect(r).connect(this.rev);
    }
    o.start(t);
    o.stop(t + l + 0.05);
  }
  // Beim Ziehen steigt eine leise gezupfte Saite mit
  perle(f, g = 0.05) {
    if (this.on) this.musik.zupf(f / 2, this.c.currentTime, g * 1.5, 2);
  }
  // Schluss: ein leerer Lautenklang, bei Wasser dazu ein Rauschen
  glanz(n = 4, nass = false) {
    if (!this.on) return;
    const t = this.c.currentTime + 0.05;
    [146.8, 220, 293.7, 440].slice(0, cl(n, 2, 4)).forEach((f, i) => this.musik.zupf(f, t + i * 0.04, 0.07 - i * 0.01, 0));
    if (nass) {
      this.puff(t, 2.6, 420, 0.6, 0.12, 1300, 0.4, 0.8);
      this.puff(t + 1.1, 2.4, 1500, 0.5, 0.06, 500, 0.4, 0.6);
    }
  }
  // Klackern beim Bauen
  clack(n = 5, hi = 1) {
    if (!this.on) return;
    const c = this.c;
    for (let i = 0; i < n; i++) {
      const t = c.currentTime + i * 0.045 * (1 + Math.random() * 0.5),
        s = c.createBufferSource(),
        f = c.createBiquadFilter(),
        g = c.createGain();
      s.buffer = this.white;
      f.type = 'bandpass';
      f.frequency.value = (700 + Math.random() * 1500) * hi;
      f.Q.value = 5;
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      s.connect(f).connect(g).connect(this.m);
      s.start(t, Math.random());
      s.stop(t + 0.09);
    }
    this.musik.zupf([146.8, 174.6, 196, 220, 261.6][(Math.random() * 5) | 0], c.currentTime + 0.05, 0.07, 2);
  }
  tick(env, time, cam, view, life) {
    if (!this.on) return;
    const c = this.c,
      t = c.currentTime;
    this.cam = cam;
    this.view = view;
    // hoch: 0 mitten im Dorf, 1 ganz oben. Oben weht der Wind freier, das Dorf wird leise und dumpf
    const hoch = cl((view.d - 16) / 110),
      N = this.near;
    this.wind.gain.setTargetAtTime((0.045 + 0.04 * Math.sin(t * 0.23) + env.wind * 0.05) * (0.7 + 0.25 * hoch), t, 0.8);
    this.wind.f.setTargetAtTime(330 + 330 * hoch + env.wind * 120, t, 0.8);
    this.laub.gain.setTargetAtTime(N.b * (0.004 + 0.0025 * Math.sin(t * 0.37) + env.wind * 0.006) * (env.cold ? 0.3 : 1), t, 0.9);
    // Regen: nah prasselt er, von oben bleibt ein weiches Rauschen
    this.rain.gain.setTargetAtTime(env.rain * (0.046 - 0.02 * hoch), t, 0.6);
    this.rain.f.setTargetAtTime(5200 - 2400 * hoch, t, 0.6);
    if (env.rain > 0.3 && hoch < 0.35)
      for (let i = 0; i < 3; i++) if (Math.random() < env.rain) this.puff(t + R(0, 0.1), 0.03, R(900, 2600), 4, 0.011 * (1 - hoch * 2.8), 700, 0.1, 0.002);
    if (life?.W.crew?.noise.length) this.build(life.W.crew.noise, view, t);
    if (life?.nav?.wd) this.around(env, time, cam, view, life, t);
    if (t > this.nb) {
      const nacht = env.night > 0.5;
      this.nb = t + (nacht ? 0.5 + Math.random() * 0.9 : (1.2 + Math.random() * 4) / (0.35 + N.b));
      if (nacht) {
        // Grillen in Wiese und Feld
        const v = N.f * (1 - 0.85 * hoch);
        if (env.warm && !env.rain && v > 0.05) this.bei(view.x + R(-14, 14), view.z + R(-14, 14), () => { for (let i = 0; i < 4; i++) this.tone(3900, t + i * 0.05, 0.035, 0.011 * v, 'sine', 3900, 0.1); }, 1);
      } else if (!env.rain && env.birds) {
        // Vögel sitzen in Bäumen. Ist keiner da, zwitschert es selten und fern
        const b = this.baum && Math.random() < 0.5 + N.b ? this.baum : [view.x + R(-40, 40), view.z + R(-40, 40)],
          v = (0.25 + 0.75 * N.b) * (1 - 0.8 * hoch),
          f = 2000 + Math.random() * 1500,
          n = (2 + Math.random() * 4) | 0;
        this.bei(b[0], b[1], () => { for (let i = 0; i < n; i++) this.tone(f * (1 + Math.random() * 0.2), t + i * (0.1 + Math.random() * 0.06), 0.09, 0.019 * v, 'sine', f * (0.8 + Math.random() * 0.45), 0.5); }, 2);
      }
    }
    // Spielt auf dem Fest die Kapelle, schweigt die Laute
    this.musik.weiter(t, env.night > 0.5, N.m > 0.1);
  }
  // ---------- Baustelle ----------
  // Viele Baustellen teilen sich wenige Schläge, damit es nie lärmt
  build(L, view, t) {
    const l = L.splice(0);
    let u = Math.max(t, this.nh || 0),
      n = 0;
    for (const [k, x, z, w] of l.sort((a, b) => b[0] - a[0])) {
      const v = w * cl(1.3 - hyp(x - view.x, z - view.z) / 48) * cl(1.35 - view.d / 95) * R(0.7, 1);
      if (v < 0.05 || (k !== 6 && (n > 1 || u > t + 0.2))) continue;
      this.bei(x, z, () => this.knock(k, u, v));
      u += R(0.06, 0.13);
      n++;
    }
    this.nh = u;
  }
  knock(k, t, v) {
    const q = R(0.88, 1.14);
    if (k === 0) {
      this.tone(92 * q, t, 0.17, 0.09 * v, 'sine', 52, 0.2);
      this.puff(t, 0.12, 320 * q, 0.8, 0.05 * v, 200, 0.1);
    } else if (k === 1) {
      this.tone(245 * q, t, 0.075, 0.05 * v, 'triangle', 165, 0.25);
      this.puff(t, 0.045, 1700 * q, 3, 0.05 * v, 1100, 0.2, 0.003);
    } else if (k === 2) {
      this.puff(t, 0.05, 3000 * q, 7, 0.05 * v, 2600, 0.3, 0.002);
      this.tone(1250 * q, t, 0.06, 0.008 * v, 'triangle', 1100, 0.3);
    } else if (k === 3) for (let i = 0; i < 2; i++) this.puff(t + i * 0.3, 0.24, (i ? 1700 : 2300) * q, 1.4, 0.014 * v, (i ? 2300 : 1600) * q, 0.1, 0.07);
    else if (k === 4) {
      this.puff(t, 0.05, 2100 * q, 6, 0.04 * v, 1500, 0.15, 0.002);
      this.tone(560 * q, t, 0.05, 0.016 * v, 'triangle', 480, 0.2);
    } else if (k === 5)
      for (let i = 0; i < 3; i++) {
        this.tone(R(150, 260), t + i * R(0.05, 0.09), 0.08, 0.03 * v * (1 - i * 0.25), 'triangle', 120, 0.25);
        this.puff(t + i * 0.07, 0.06, R(600, 1200), 2.5, 0.03 * v, 500, 0.2);
      }
    else if (k === 7)
      // Schiffsglocke, zwei Schläge
      for (const i of [0, 0.42]) for (const [m, a] of [[1, 1], [2.76, 0.35], [5.4, 0.16]]) this.tone(690 * m, t + i, 1.5 / m, 0.03 * v * a, 'sine', undefined, 0.7);
    else if (k === 8) this.tone(105 * q, t, 0.5, 0.012 * v, 'sawtooth', 150 * q, 0.3);
    else {
      const f = [392, 440, 349][(Math.random() * 3) | 0];
      [0.5, 0.75, 1].forEach((m, i) => this.musik.zupf(f * m, t + i * 0.06, 0.08 * v, 0, this.ziel)); // Richtfest: ein Akkord ohne Terz
    }
  }
  // ---------- was in der Nähe der Kamera zu hören ist ----------
  around(env, time, cam, view, life, t) {
    const N = this.near,
      nav = life.nav,
      P = cam.position,
      // gehört wird zwischen Kamera und Blickpunkt, von hoch oben fast nichts
      x = P.x * 0.45 + view.x * 0.55,
      z = P.z * 0.45 + view.z * 0.55,
      up = cl(1.25 - view.d / 60) ** 2;
    this.k = (this.k || 0) + 1;
    if (this.k % 5 === 0) {
      let w = 99,
        wx = x,
        wz = z;
      for (let i = 0; i < 40; i++) {
        const a = i * 2.4,
          q = Math.sqrt(i / 40) * 15,
          X = x + Math.sin(a) * q,
          Z = z + Math.cos(a) * q;
        if (nav.wd[nav.k(X, Z)] > 2 && q < w) (w = q), (wx = X), (wz = Z);
      }
      for (const i of life.W.items) if ((i.t === 'deco' && i.k === 'fountain') || i.t === 'zBrunnen') {
        const q = hyp(i.x - x, i.z - z) + 2;
        if (q < w) (w = q), (wx = i.x), (wz = i.z);
      }
      N.w = w > 15 ? 0 : up / (1 + (w / 5) ** 2);
      if (N.w) this.stelle(this.ufer, wx, wz, 0.5);
      this.umsicht(life, x, z);
      let n = 0;
      for (const p of life.people.L) if (p.st !== 'heim' && hyp(p.x - x, p.z - z) < 13) n += p.moving ? 0.5 : 1;
      N.p = up * cl((n - 2) / 16);
      const c = life.fest.c;
      N.m = c && env.fest ? cl(1.15 - hyp(c.x - x, c.z - z) / 45) * cl(1.3 - view.d / 95) : 0;
      this.water.gain.setTargetAtTime(N.w * (env.snowfall > 0.5 ? 0.012 : 0.022), t, 0.7);
      this.deep.gain.setTargetAtTime(N.w * 0.05, t, 0.7);
    }
    // Gemurmel schwillt unregelmäßig an und ab
    this.crowd.gain.setTargetAtTime(N.p * (0.05 + 0.03 * Math.sin(t * 1.7) * Math.sin(t * 0.63)), t, 0.25);
    if (N.w > 0.15 && Math.random() < N.w * 0.5) {
      const f = R(380, 1150);
      this.tone(f, t + Math.random() * 0.1, R(0.04, 0.09), 0.012 * N.w, 'sine', f * R(1.2, 1.7), 0.2);
    }
    if (N.p > 0.05 && t > this.nv) {
      this.nv = t + R(0.25, 2.2) / (0.4 + N.p);
      const L = life.people.L.filter((p) => p.st !== 'heim' && hyp(p.x - x, p.z - z) < 13),
        p = L[(Math.random() * L.length) | 0];
      if (p) this.bei(p.x, p.z, () => this.voice(t, N.p));
    }
    if (t > this.na) {
      this.na = t + R(1.4, 6);
      this.beast(life, x, z, up, t, env);
    }
    this.bell(env, life, x, z, t);
    if (life.fest.pop) {
      for (let i = 0; i < Math.min(3, life.fest.pop); i++) this.boom(t + R(0.15, 0.4) + i * 0.12);
      life.fest.pop = 0;
    }
    if (N.m > 0.02) {
      const { c } = life.fest;
      this.stelle(this.kapelle, c.x, c.z, 0.4);
      this.ziel = this.kapelle.ein;
      this.dance(time, t, N.m);
      this.ziel = this.m;
    }
    else this.bt = null;
  }
  // Geräusch: Rauschen durch ein Band
  puff(t, l, f, q, g, to = f, rev = 0.3, at = 0.01) {
    const c = this.c,
      s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      a = c.createGain();
    s.buffer = this.white;
    b.type = 'bandpass';
    b.Q.value = q;
    b.frequency.setValueAtTime(f, t);
    b.frequency.exponentialRampToValueAtTime(to, t + l);
    a.gain.setValueAtTime(0, t);
    a.gain.linearRampToValueAtTime(g, t + at);
    a.gain.exponentialRampToValueAtTime(0.0001, t + l);
    s.connect(b).connect(a).connect(this.ziel);
    if (rev) {
      const r = c.createGain();
      r.gain.value = rev;
      a.connect(r).connect(this.rev);
    }
    s.start(t, Math.random());
    s.stop(t + l + 0.05);
  }
  // Laut mit zwei Formanten: f Grundton über die Zeit, F1/F2 Mundform, vib Zittern
  cry(t, l, fs, F1, F2, g, vib = 0, rate = 9, rough = 0) {
    const c = this.c,
      o = c.createOscillator(),
      a = c.createGain(),
      end = c.createGain();
    o.type = 'sawtooth';
    fs.forEach((f, i) => (i ? o.frequency.linearRampToValueAtTime(f, t + (l * i) / (fs.length - 1)) : o.frequency.setValueAtTime(f, t)));
    if (vib) {
      const v = c.createOscillator(),
        k = c.createGain();
      v.type = rough ? 'square' : 'sine';
      v.frequency.value = rate;
      k.gain.value = vib;
      v.connect(k).connect(o.frequency);
      v.start(t);
      v.stop(t + l);
    }
    for (const [F, q, m] of [
      [F1, 5, 1],
      [F2, 7, 0.55],
    ]) {
      const b = c.createBiquadFilter(),
        h = c.createGain();
      b.type = 'bandpass';
      b.frequency.setValueAtTime(F[0], t);
      b.frequency.linearRampToValueAtTime(F[1], t + l * 0.7);
      b.Q.value = q;
      h.gain.value = m;
      o.connect(b).connect(h).connect(a);
    }
    a.gain.setValueAtTime(0, t);
    a.gain.linearRampToValueAtTime(g, t + l * 0.18);
    a.gain.setValueAtTime(g, t + l * 0.6);
    a.gain.linearRampToValueAtTime(0, t + l);
    end.gain.value = 0.3;
    a.connect(this.ziel);
    a.connect(end).connect(this.rev);
    o.start(t);
    o.stop(t + l + 0.02);
  }
  // ein paar Silben aus der Menge, nie zu verstehen
  voice(t, v) {
    const f = Math.random() < 0.5 ? R(105, 150) : R(190, 270),
      n = (2 + Math.random() * 5) | 0;
    let u = t;
    if (Math.random() < 0.12) {
      // Lachen
      for (let i = 0; i < 4 + n / 2; i++) this.cry(t + i * 0.15, 0.1, [f * (1.5 - i * 0.05), f * (1.3 - i * 0.05)], [700, 650], [1250, 1200], 0.03 * v);
      return;
    }
    for (let i = 0; i < n; i++) {
      const l = R(0.09, 0.2),
        a = R(320, 720),
        b = R(900, 1900),
        p = f * (1 + 0.16 * Math.sin(i * 1.3) - i * 0.02);
      this.cry(u, l, [p, p * R(0.9, 1.08)], [a, a * R(0.8, 1.2)], [b, b * R(0.85, 1.15)], 0.028 * v);
      u += l * R(0.9, 1.4);
    }
  }
  // ein bestimmtes Tier antwortet
  pet(k) {
    if (this.on) this.beast({ beasts: { pool: { [k]: [{ on: true, x: 0, z: 0, nah: true }] } }, wheels: { cars: [] } }, 0, 0, 0.8, this.c.currentTime, { night: 0 });
  }
  beast(life, x, z, up, t, env) {
    const L = [];
    for (const k in life.beasts.pool)
      for (const b of life.beasts.pool[k]) {
        if (!b.on) continue;
        const d = hyp(b.x - x, b.z - z);
        if (d < 24) L.push([k, (1 - d / 24) ** 1.5 * up, b]);
      }
    for (const c of life.wheels.cars) if (c.on && hyp(c.x - x, c.z - z) < 20) L.push([c.k.pull, (1 - hyp(c.x - x, c.z - z) / 20) * up, c]);
    if (!L.length) return;
    const [k, v, wer] = L[(Math.random() * L.length) | 0];
    if (v < 0.03 || (env.night > 0.7 && !/hund|katze|schaf/.test(k)) || (env.night > 0.7 && Math.random() < 0.7)) return;
    if (wer.nah) this.ruf(k, v, t);
    else this.bei(wer.x, wer.z, () => this.ruf(k, v, t));
  }
  ruf(k, v, t) {
    const q = R(0.88, 1.14);
    if (k === 'schaf') this.cry(t, R(0.5, 0.9), [330 * q, 345 * q, 300 * q], [620, 800], [1500, 1300], 0.07 * v, 26, 8.5);
    else if (k === 'ziege') this.cry(t, R(0.4, 0.7), [430 * q, 460 * q, 390 * q], [800, 900], [1900, 1600], 0.06 * v, 45, 11);
    else if (k === 'kuh' || k === 'ochse') this.cry(t, R(1.1, 1.8), [118 * q, 150 * q, 142 * q, 105 * q], [260, 560], [700, 1000], 0.13 * v, 3, 5);
    else if (k === 'schwein') for (let i = 0, n = 1 + Math.random() * 3; i < n; i++) this.cry(t + i * R(0.2, 0.3), R(0.1, 0.2), [95 * q, 120 * q, 90 * q], [420, 520], [1100, 950], 0.1 * v, 30, 34, 1);
    else if (k === 'hund') for (let i = 0, n = 1 + Math.random() * 3; i < n; i++) (this.cry(t + i * R(0.24, 0.4), 0.13, [260 * q, 420 * q, 210 * q], [600, 850], [1300, 1100], 0.11 * v), this.puff(t + i * 0.3, 0.06, 1200, 2, 0.02 * v));
    else if (k === 'katze') this.cry(t, R(0.45, 0.8), [520 * q, 720 * q, 560 * q], [700, 1250], [2100, 1500], 0.045 * v, 6, 6);
    else if (k === 'huhn') {
      const n = 3 + ((Math.random() * 4) | 0);
      for (let i = 0; i < n; i++) {
        const e = i === n - 1 && Math.random() < 0.5;
        this.cry(t + i * R(0.16, 0.24), e ? 0.32 : 0.07, e ? [430 * q, 620 * q, 480 * q] : [390 * q, 330 * q], [900, 1000], [1900, 1700], 0.05 * v);
      }
    } else if (k === 'ente') for (let i = 0, n = 2 + Math.random() * 4; i < n; i++) this.cry(t + i * 0.21, 0.13, [250 * q, 215 * q], [950, 850], [1700, 1500], 0.07 * v * (1 - i * 0.12), 14, 40, 1);
    else if (k === 'schwan') this.cry(t, 0.35, [330 * q, 390 * q, 340 * q], [700, 800], [1400, 1500], 0.035 * v);
    else if (k === 'pferd') {
      if (Math.random() < 0.5) this.puff(t, 0.5, 420, 1.2, 0.05 * v, 260);
      else this.cry(t, 1.1, [720 * q, 900 * q, 700 * q, 420 * q], [900, 700], [1900, 1300], 0.045 * v, 45, 12);
    }
  }
  // Bäume und Wiese rund um den Blick, in kleinen Happen: je Aufruf ein Stück der Liste
  umsicht(life, x, z) {
    const W = life.W.nat?.wood || [],
      Z = (this.z ??= { i: 0, n: 0, l: null, d: 1e9 });
    for (let k = Math.min(W.length, 400); k-- && Z.i < W.length; ) {
      const t = W[Z.i++],
        d = hyp(t.x - x, t.z - z);
      if (d > 26) continue;
      Z.n += 1 - d / 26;
      if (Math.random() * 6 < 1 || !Z.l) Z.l = [t.x, t.z];
    }
    if (Z.i < W.length) return;
    this.near.b = cl(Z.n / 7);
    this.baum = Z.l;
    // je mehr Häuser um den Blick stehen, desto weniger Wiese ist da
    let h = 0;
    for (const i of life.W.items)
      if (i.t === 'tree' && i.x !== undefined) {
        const d = hyp(i.x - x, i.z - z);
        if (d < 26) (this.near.b = cl(this.near.b + (1 - d / 26) / 7)), (this.baum ??= [i.x, i.z]);
      } else if ((i.w || i.r) && i.t !== 'field' && hyp(i.x - x, i.z - z) < 16) h++;
    this.near.f = 1 - cl(h / 7) * 0.85;
    this.z = null;
  }
  // Glocke: volle Stunde ein Schlag, morgens, mittags und abends geläutet
  bell(env, life, x, z, t) {
    const h = Math.floor(env.t),
      o = this.hr,
      e = this.ht;
    this.hr = h;
    this.ht = env.t;
    if (o === undefined || h === o || (h - o + 24) % 24 !== 1 || (env.t - e + 24) % 24 > 0.12) return;
    let v = 0,
      wo = null;
    for (const i of life.W.items) {
      if (i.t !== 'church') continue;
      const q = 1 / (1 + (hyp(i.x - x, i.z - z) / 32) ** 2);
      if (q > v) (v = q), (wo = i);
    }
    v *= 1 - 0.55 * cl((this.view.d - 16) / 110);
    if (!v || h > 22 || h < 5) return;
    this.bei(wo.x, wo.z, () => this.laeuten(h === 6 || h === 12 || h === 18 ? 4 : 1, v, t), 10);
  }
  laeuten(n, v, t) {
    for (let i = 0; i < n; i++) {
      const u = t + i * 1.55 + R(0, 0.05),
        f = i % 2 ? 293 : 261;
      // Teiltöne einer Glocke: Unterton, Grundton, kleine Terz, Quint, Oktave
      for (const [m, g, l] of [
        [0.5, 0.5, 5],
        [1, 0.6, 3.6],
        [1.19, 0.42, 2.8],
        [1.5, 0.2, 2],
        [2, 0.42, 2.2],
        [2.52, 0.14, 1.2],
        [3.01, 0.1, 0.8],
      ])
        this.tone(f * m * R(0.999, 1.001), u, l, 0.055 * g * v, 'sine', undefined, 0.6);
      this.puff(u, 0.05, 2600, 2, 0.012 * v);
    }
  }
  boom(t) {
    const g = this.near.m || 0.2;
    this.tone(R(85, 120), t, 0.55, 0.11 * g, 'sine', 38, 0.8);
    this.puff(t, 0.5, 500, 0.6, 0.06 * g, 140, 0.7);
    if (Math.random() < 0.6) for (let i = 0; i < 14; i++) this.puff(t + 0.5 + Math.random() * 0.9, 0.03, R(2500, 5500), 3, 0.014 * g, 2500, 0.4);
  }
  // Tanzmusik im Takt der Tänzer. Jedes Stück hat eigene Tonart, Takte und Besetzung, die Melodie wächst aus Motiven
  dance(time, t, v) {
    const off = t - time;
    if (!this.bt) {
      this.bt = Math.ceil((time + 0.1) / BEAT);
      this.tune = null;
    }
    while (this.bt * BEAT + off < t + 0.32) {
      if (!this.tune || this.bt >= this.tune.end) this.tune = this.compose(this.bt);
      const T = this.tune,
        b = this.bt - T.at,
        at = Math.max(t, this.bt * BEAT + off);
      if (b >= 0) this.beat(T, b, at, v);
      this.bt++;
    }
  }
  compose(at) {
    const scale = [
        [0, 2, 3, 5, 7, 9, 10],
        [0, 2, 4, 5, 7, 9, 10],
        [0, 2, 3, 5, 7, 8, 10],
      ][(Math.random() * 3) | 0],
      sub = Math.random() < 0.55 ? 3 : 2,
      motif = () => {
        let d = [0, 2, 4][(Math.random() * 3) | 0];
        const m = [];
        for (let i = 0; i < 4 * sub; i++) {
          const strong = i % sub === 0;
          if (!strong && Math.random() < (sub === 3 ? 0.36 : 0.3)) m.push(null);
          else {
            m.push(d);
            d += [-1, 1, -1, 1, 2, -2, 0, -3, 3][(Math.random() * 9) | 0];
            d = cl(d, -2, 9);
          }
        }
        return m;
      },
      part = () => {
        const a = motif(),
          b = motif(),
          e = motif();
        e[2 * sub] = 0;
        for (let i = 2 * sub + 1; i < 4 * sub; i++) e[i] = null;
        return [a, b, a, e];
      },
      A = part(),
      B = part(),
      bars = Math.random() < 0.5 ? [A, A, B, B, A] : [A, B, A, B, B, A],
      n = bars.length * 16;
    return { at, end: at + n + 4 + ((Math.random() * 6) | 0), n, scale, sub, bars, root: [146.8, 164.8, 174.6, 196, 130.8][(Math.random() * 5) | 0], bass: [0, 0, 3, 4, 0, 6, 4, 0].map((d) => (Math.random() < 0.8 ? d : 0)), seed: Math.random() };
  }
  beat(T, b, at, v) {
    if (b >= T.n) return;
    const { sub, scale } = T,
      note = (d) => T.root * 2 ** (Math.floor(d / 7) + scale[((d % 7) + 7) % 7] / 12),
      sec = (b / 16) | 0,
      bar = ((b % 16) / 4) | 0,
      m = T.bars[sec][bar],
      s = BEAT / sub,
      // Besetzung wechselt von Teil zu Teil
      flute = (sec + ((T.seed * 3) | 0)) % 3 !== 0,
      lute = sec % 2 === 0 || !flute,
      last = b === T.n - 1;
    for (let i = 0; i < sub; i++) {
      const d = m[(b % 4) * sub + i],
        u = at + i * s + R(0, 0.012);
      if (d === null || d === undefined) continue;
      const f = note(d);
      if (flute) {
        this.musik.floete(f * 2, u, s * (i ? 0.95 : 1.2), 0.03 * v, this.ziel);
      }
      if (lute) this.musik.zupf(f * (flute ? 1 : 2), u, 0.1 * v, 0, this.ziel);
    }
    const r = T.bass[((b / 2) | 0) % 8];
    if (b % 2 === 0) this.musik.zupf(note(r) / 2, at, 0.17 * v, 0, this.ziel);
    else for (const q of [0, 4]) this.musik.zupf(note(r + q), at + q * 0.007, 0.055 * v, 2, this.ziel);
    // Trommel und Schellen
    if (sec > 0 || T.seed > 0.4) {
      this.tone(b % 2 ? 125 : 88, at, 0.2, (b % 2 ? 0.05 : 0.1) * v, 'sine', b % 2 ? 90 : 50, 0.2);
      if (sub === 3 ? Math.random() < 0.7 : b % 4 === 3) this.tone(130, at + s * (sub - 1), 0.1, 0.035 * v, 'sine', 95, 0.2);
      if (b % 2 || Math.random() < 0.3) this.puff(at, 0.09, 6800, 1.5, 0.014 * v, 6000, 0.2);
    }
    if (last) for (const q of [0, 4, 7]) this.musik.zupf(note(q), at + q * 0.012, 0.09 * v, 0, this.ziel);
  }
}
