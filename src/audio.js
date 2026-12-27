// Klang: Wind, Vögel, Grillen, Regen, Wasser, Stimmen, Tiere, Glocke, leise Harfe und Tanzmusik, alles erzeugt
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
    const loop = (buf, f, q, ty) => {
      const s = c.createBufferSource();
      s.buffer = buf;
      s.loop = true;
      const k = c.createBiquadFilter();
      k.type = ty;
      k.frequency.value = f;
      k.Q.value = q;
      const g = c.createGain();
      g.gain.value = 0;
      s.connect(k).connect(g).connect(m);
      s.start();
      return g;
    };
    this.wind = loop(b, 420, 0.4, 'lowpass');
    this.rain = loop(wh, 5200, 0.3, 'highpass');
    this.water = loop(wh, 950, 0.7, 'bandpass');
    this.deep = loop(b, 260, 0.9, 'bandpass');
    this.crowd = loop(b, 520, 1.3, 'bandpass');
    this.near = { w: 0, p: 0, m: 0 };
    this.na = this.nv = c.currentTime + 2;
    const v = (this.rev = c.createConvolver()),
      ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate);
    for (let k = 0; k < 2; k++) {
      const x = ir.getChannelData(k);
      for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3;
    }
    v.buffer = ir;
    const vg = c.createGain();
    vg.gain.value = 0.35;
    v.connect(vg).connect(m);
    this.on = true;
    this.nb = this.nm = c.currentTime + 1;
    this.step = 0;
  }
  stop() {
    this.on = false;
    this.m?.gain.setTargetAtTime(0, this.c.currentTime, 0.2);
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
    a.connect(this.m);
    if (rev) {
      const r = c.createGain();
      r.gain.value = rev;
      a.connect(r).connect(this.rev);
    }
    o.start(t);
    o.stop(t + l + 0.05);
  }
  // ein Ton wie eine Perle auf Glas, steigt beim Ziehen
  perle(f, g = 0.05) {
    if (!this.on) return;
    const t = this.c.currentTime;
    this.tone(f, t, 0.7, g, 'sine', f, 0.6);
    this.tone(f * 3, t, 0.25, g * 0.18, 'sine', f * 3, 0.5);
  }
  // Schluss: kleiner Lauf nach oben, bei Wasser dazu ein Rauschen
  glanz(n = 4, nass = false) {
    if (!this.on) return;
    const t = this.c.currentTime + 0.05;
    for (let i = 0; i < n; i++) this.tone(523.3 * 2 ** ([0, 4, 7, 12, 16, 19, 24, 28][i] / 12), t + i * 0.055, 0.9, 0.035, 'sine', 0, 0.8);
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
    this.tone([392, 440, 523, 587, 659][(Math.random() * 5) | 0], c.currentTime + 0.05, 0.5, 0.05, 'triangle');
  }
  tick(env, time, cam, view, life) {
    if (!this.on) return;
    const c = this.c,
      t = c.currentTime;
    this.wind.gain.setTargetAtTime(0.05 + 0.05 * Math.sin(t * 0.23) + env.wind * 0.05, t, 0.8);
    this.rain.gain.setTargetAtTime(env.rain * 0.05, t, 0.6);
    if (life?.W.crew?.noise.length) this.build(life.W.crew.noise, view, t);
    if (life?.nav?.wd) this.around(env, time, cam, view, life, t);
    if (t > this.nb) {
      this.nb = t + (env.night > 0.5 ? 0.5 + Math.random() * 0.9 : 1.2 + Math.random() * 4);
      if (env.night > 0.5) {
        if (env.warm) for (let i = 0; i < 4; i++) this.tone(4300, t + i * 0.05, 0.035, 0.012, 'sine', 4300, 0.1);
      } else if (!env.rain && env.birds) {
        const f = 2300 + Math.random() * 1900,
          n = (2 + Math.random() * 5) | 0;
        for (let i = 0; i < n; i++)
          this.tone(f * (1 + Math.random() * 0.25), t + i * (0.09 + Math.random() * 0.05), 0.09, 0.022, 'sine', f * (0.8 + Math.random() * 0.5), 0.8);
      }
    }
    if (t > this.nm && this.near.m < 0.12) {
      const S = env.night > 0.5 ? [220, 261.6, 293.7, 329.6, 392, 440] : [293.7, 329.6, 392, 440, 493.9, 587.3, 659.3],
        k = this.step++;
      this.nm = t + (k % 8 === 7 ? 2.8 : 0.42 * (1 + (Math.random() < 0.35)));
      if (k % 16 < 11) {
        const f = S[((Math.sin(k * 1.7 + Math.floor(k / 16) * 2.1) * 0.5 + 0.5) * S.length) | 0];
        this.tone(f, t, 2.4, 0.035, 'triangle', f * 0.999, 0.9);
        if (k % 8 === 0) this.tone(S[(k / 8) % 2 ? 2 : 0] / 2, t, 4.5, 0.045, 'sine', undefined, 0.9);
      }
    }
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
      this.knock(k, u, v);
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
      [1, 1.25, 1.5, 2].forEach((m, i) => this.tone(f * m, t + i * 0.075, 0.9, 0.032 * v, 'triangle', undefined, 0.7));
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
      up = cl(1.25 - view.d / 46) ** 2;
    this.k = (this.k || 0) + 1;
    if (this.k % 5 === 0) {
      let w = 99;
      for (let i = 0; i < 40; i++) {
        const a = i * 2.4,
          q = Math.sqrt(i / 40) * 15,
          X = x + Math.sin(a) * q,
          Z = z + Math.cos(a) * q;
        if (nav.wd[nav.k(X, Z)] > 2) w = Math.min(w, q);
      }
      for (const i of life.W.items) if ((i.t === 'deco' && i.k === 'fountain') || i.t === 'zBrunnen') w = Math.min(w, hyp(i.x - x, i.z - z) + 2);
      N.w = w > 15 ? 0 : up / (1 + (w / 5) ** 2);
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
      this.voice(t, N.p);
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
    if (N.m > 0.02) this.dance(time, t, N.m);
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
    s.connect(b).connect(a).connect(this.m);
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
    a.connect(this.m);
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
    if (this.on) this.beast({ beasts: { pool: { [k]: [{ on: true, x: 0, z: 0 }] } }, wheels: { cars: [] } }, 0, 0, 0.8, this.c.currentTime, { night: 0 });
  }
  beast(life, x, z, up, t, env) {
    const L = [];
    for (const k in life.beasts.pool)
      for (const b of life.beasts.pool[k]) {
        if (!b.on) continue;
        const d = hyp(b.x - x, b.z - z);
        if (d < 24) L.push([k, (1 - d / 24) ** 1.5 * up]);
      }
    for (const c of life.wheels.cars) if (c.on && hyp(c.x - x, c.z - z) < 20) L.push([c.k.pull, (1 - hyp(c.x - x, c.z - z) / 20) * up]);
    if (!L.length) return;
    const [k, v] = L[(Math.random() * L.length) | 0],
      q = R(0.88, 1.14);
    if (v < 0.03 || (env.night > 0.7 && !/hund|katze|schaf/.test(k)) || (env.night > 0.7 && Math.random() < 0.7)) return;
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
  // Glocke: volle Stunde ein Schlag, morgens, mittags und abends geläutet
  bell(env, life, x, z, t) {
    const h = Math.floor(env.t),
      o = this.hr,
      e = this.ht;
    this.hr = h;
    this.ht = env.t;
    if (o === undefined || h === o || (h - o + 24) % 24 !== 1 || (env.t - e + 24) % 24 > 0.12) return;
    let v = 0;
    for (const i of life.W.items) if (i.t === 'church') v = Math.max(v, 1 / (1 + (hyp(i.x - x, i.z - z) / 32) ** 2));
    if (!v || h > 22 || h < 5) return;
    const n = h === 6 || h === 12 || h === 18 ? 4 : 1;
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
        [0, 2, 4, 5, 7, 9, 11],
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
        this.tone(f * 4, u, s * (i ? 1.1 : 1.5), 0.021 * v, 'sine', undefined, 0.5);
        this.tone(f * 8, u, s, 0.004 * v, 'sine', undefined, 0.4);
        if (!i) this.puff(u, 0.05, f * 4, 3, 0.006 * v);
        if (Math.random() < 0.12) this.tone(note(d + 1) * 4, u - 0.03, 0.05, 0.012 * v, 'sine', undefined, 0.3);
      }
      if (lute) this.tone(f * 2, u, 0.55, 0.036 * v, 'triangle', f * 1.998, 0.35);
    }
    const r = T.bass[((b / 2) | 0) % 8];
    if (b % 2 === 0) this.tone(note(r) / 2, at, 0.6, 0.065 * v, 'triangle', undefined, 0.3);
    else for (const q of [0, 2, 4]) this.tone(note(r + q), at + q * 0.007, 0.32, 0.017 * v, 'triangle', undefined, 0.3);
    // Trommel und Schellen
    if (sec > 0 || T.seed > 0.4) {
      this.tone(b % 2 ? 125 : 88, at, 0.2, (b % 2 ? 0.05 : 0.1) * v, 'sine', b % 2 ? 90 : 50, 0.2);
      if (sub === 3 ? Math.random() < 0.7 : b % 4 === 3) this.tone(130, at + s * (sub - 1), 0.1, 0.035 * v, 'sine', 95, 0.2);
      if (b % 2 || Math.random() < 0.3) this.puff(at, 0.09, 6800, 1.5, 0.014 * v, 6000, 0.2);
    }
    if (last) for (const q of [0, 2, 4, 7]) this.tone(note(q), at + q * 0.012, 1.6, 0.03 * v, 'triangle', undefined, 0.6);
  }
}
