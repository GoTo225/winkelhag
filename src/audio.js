// Klang: Wind, Vögel, Grillen, Regen, Bach und leise Harfe, alles erzeugt
export class Sound {
  constructor() {
    this.on = false;
    this.t = 0;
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
  tick(env) {
    if (!this.on) return;
    const c = this.c,
      t = c.currentTime;
    this.wind.gain.setTargetAtTime(0.05 + 0.05 * Math.sin(t * 0.23) + env.wind * 0.05, t, 0.8);
    this.rain.gain.setTargetAtTime(env.rain * 0.05, t, 0.6);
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
    if (t > this.nm) {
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
}
