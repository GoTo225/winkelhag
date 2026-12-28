// Klang: Natur aus natur.js, dazu Stimmen, Tiere, Handwerk und Glocke, alles erzeugt. Keine Musik.
// Alles mit einem Ort in der Welt geht durch bei(x, z, ...): es kommt von dort, wo es im Bild ist, und wird mit der Entfernung dumpfer
import { Vorrat, Lage, rauschen, vogel, grille, weite } from './natur.js';
const hyp = Math.hypot,
  cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  R = (a, b) => a + Math.random() * (b - a),
  // Zufall, der am Ort hängt: an einer Stelle gluckst der Bach, ein Stück weiter rieselt er nur
  ort01 = (x, z) => {
    const q = Math.sin(Math.floor(x / 6) * 127.1 + Math.floor(z / 6) * 311.7) * 43758.5453;
    return q - Math.floor(q);
  };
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
    this.ziel = m;
    this.rosa = rauschen(c, 15);
    const filter = (type, f, q, ziel) => {
        const k = c.createBiquadFilter();
        k.type = type;
        k.frequency.value = f;
        k.Q.value = q;
        k.connect(ziel);
        return k;
      };
    // Zwei Stellen am Wasser und ein Brunnen klingen zugleich, jede aus mehreren Schichten
    this.wasser = [0, 1].map(() => {
      const o = raum();
      return Object.assign(o, {
        gluck: new Lage(c, o.ein, { tempo: [0.78, 1.15] }),
        riesel: new Lage(c, o.ein, { tempo: [0.85, 1.2] }),
        bett: new Lage(c, filter('bandpass', 1300, 0.4, o.ein), { dauer: [6, 13], laut: [0.75, 1] }),
        welle: new Lage(c, filter('bandpass', 520, 0.6, o.ein), { dauer: [2.6, 5.5], laut: [0.25, 1], tempo: [0.7, 1] }),
      });
    });
    this.brunnen = raum();
    this.brunnen.tropf = new Lage(c, this.brunnen.ein);
    this.schauer = new Lage(c, m, { tempo: [1.1, 1.7], dauer: [4, 8] }); // Tropfen ringsum, nur im Regen
    this.wf = filter('lowpass', 420, 0.5, filter('highpass', 170, 0.4, m));
    this.wind = new Lage(c, this.wf, { dauer: [7, 14], laut: [0.8, 1] });
    this.lf = filter('bandpass', 3200, 0.35, m);
    this.laub = new Lage(c, this.lf, { dauer: [5, 10], laut: [0.6, 1], tempo: [0.9, 1.3] });
    this.vorrat = { gluck: new Vorrat(c, 'gluck', 19), riesel: new Vorrat(c, 'riesel', 13), tropf: new Vorrat(c, 'tropf', 11) };
    this.boe = 0.3;
    this.boeZ = 0.3;
    this.boeT = 0;
    this.saenger = [];
    this.zirper = [];
    this.kauzT = c.currentTime + R(20, 60);
    this.rain = loop(wh, 5200, 0.3, 'highpass');
    this.crowd = loop(b, 520, 1.3, 'bandpass');
    this.near = { w: 0, p: 0, m: 0, b: 0, f: 0 };
    this.na = this.nv = c.currentTime + 2;
    const v = (this.rev = weite(c));
    const vg = c.createGain();
    vg.gain.value = 0.22;
    v.connect(vg).connect(m);
    this.on = true;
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
  // Beim Ziehen tippt leise Holz auf Holz, größer klingt höher
  perle(f, g = 0.05) {
    if (this.on) this.puff(this.c.currentTime, 0.05, cl(f * 1.1, 420, 1900), 5, g * 1.6, null, 0.1, 0.002);
  }
  // Schluss: drei Schläge mit dem Holzhammer, bei Wasser dazu ein Rauschen
  glanz(n = 4, nass = false) {
    if (!this.on) return;
    const t = this.c.currentTime + 0.05;
    for (let i = 0; i < cl(n, 2, 3); i++) this.puff(t + i * 0.09, 0.07, [620, 780, 930][i], 4, 0.09, null, 0.2, 0.002);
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
  }
  // Radierer: ein kurzer weicher Strich, hin heller, her dunkler. k: wie kräftig
  reibt(x, z, k = 0.5) {
    if (!this.on) return;
    this.strich = !this.strich;
    const f = (this.strich ? 1250 : 820) * R(0.85, 1.2),
      t = this.c.currentTime;
    this.bei(x, z, () => {
      this.puff(t, R(0.09, 0.15), f, 0.9, 0.75 * k * R(0.7, 1.1), f * (this.strich ? 1.35 : 0.75), 0.06, 0.035);
      this.puff(t, 0.12, R(260, 340), 0.8, 0.55 * k, 220, 0.04, 0.04);
    }, 0.4);
  }
  // Etwas ist wegradiert und zerbröselt: Laub raschelt, Holz klappert, Stein kullert. gross 0 bis 1.3
  weg(x, z, art, gross = 0.3, warte = 0) {
    if (!this.on) return;
    const t = this.c.currentTime + 0.01 + warte,
      now = this.c.currentTime;
    // viele auf einmal: höchstens fünf auf eine Zehntelsekunde, sonst wird es ein Knall
    this.weg_ = (this.weg_ || []).filter((q) => q > now - 0.1);
    if (this.weg_.length > 4) return;
    this.weg_.push(now);
    const v = (0.45 + 0.55 * cl(gross)) / (1 + this.weg_.length * 0.25),
      n = Math.round(R(2, 3.6) + gross * 4);
    this.bei(x, z, () => {
      if (art === 'laub' || art === 'stroh') {
        for (let i = 0; i < 3; i++) this.puff(t + i * R(0.04, 0.09), R(0.09, 0.2), R(2100, 4200), 0.8, 0.75 * v, R(1500, 2600), 0.1, 0.02);
        if (art === 'laub') this.puff(t, 0.06, R(420, 620), 3, 0.75 * v, 330, 0.15, 0.003);
        return;
      }
      this.puff(t, 0.16 + gross * 0.18, R(240, 330), 0.7, 1.3 * v, 150, 0.15, 0.012);
      const [lo, hi, q] = art === 'holz' ? [520, 1150, 5] : art === 'boden' ? [260, 520, 1.6] : [900, 2100, 3.2];
      for (let i = 0, u = t + 0.02; i < n; i++) {
        this.puff(u, R(0.035, 0.07), R(lo, hi), q, (art === 'holz' ? 2.4 : 1.2) * v * (1 - (i / n) * 0.7), R(lo, hi) * 0.8, 0.14, 0.002);
        u += R(0.025, 0.075) * (1 + i * 0.12);
      }
      this.puff(t + 0.05, 0.3 + gross * 0.35, R(1300, 1900), 0.5, 0.25 * v, 800, 0.1, 0.08); // es rieselt nach
    }, 1.2 + warte);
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
    this.natur(env, view, hoch, t);
    // Regen: nah prasselt er, von oben bleibt ein weiches Rauschen
    this.rain.gain.setTargetAtTime(env.rain * (0.034 - 0.012 * hoch), t, 0.6);
    this.rain.f.setTargetAtTime(4200 - 1900 * hoch, t, 0.6);
    if (life?.W.crew?.noise.length) this.build(life.W.crew.noise, view, t);
    if (life?.nav?.wd) this.around(env, time, cam, view, life, t);
  }
  natur(env, view, hoch, t) {
    const N = this.near,
      V = this.vorrat,
      [rosa, rl] = this.rosa,
      leer = Object.values(V).find((v) => !v.fertig),
      an = (l, g, puffer, sek, traege = 1.1) => {
        l.g.gain.setTargetAtTime(g, t, traege);
        if (g > 0.0005 && (puffer.b ? puffer.fertig : true)) l.weiter(t, puffer.b || puffer, sek ?? puffer.sek - 0.5);
      };
    leer?.fuell(0.3);
    // Böen kommen und gehen ohne Takt, das Laub folgt ihnen
    if (t > this.boeT) {
      this.boeT = t + R(2.5, 9);
      this.boeZ = Math.random() ** 1.6 * (0.55 + env.wind * 0.6);
    }
    this.boe += (this.boeZ - this.boe) * 0.045;
    const B = this.boe;
    an(this.wind, (0.07 + 0.3 * B + env.wind * 0.12) * (0.55 + 0.75 * hoch), rosa, rl);
    this.wf.frequency.setTargetAtTime(330 + 520 * B + 160 * hoch, t, 0.9);
    an(this.laub, N.b * (0.02 + 0.2 * B) * (env.cold ? 0.25 : 1) * (1 - 0.7 * hoch), rosa, rl);
    this.lf.frequency.setTargetAtTime(2400 + 1700 * B, t, 0.9);
    an(this.schauer, env.rain * cl(1 - hoch * 2.6) * 0.5, V.tropf);
    // Wasser
    const eis = env.cold ? 0.4 : 1;
    for (const o of this.wasser) {
      const { v = 0, fluss = 0, eigen = 0.5 } = o;
      an(o.gluck, v * fluss * (0.1 + 0.6 * eigen) * eis, V.gluck);
      an(o.riesel, v * fluss * (1.5 - 0.6 * eigen) * eis, V.riesel);
      an(o.bett, v * (fluss ? 0.2 + 0.12 * (1 - eigen) : 0.04) * eis, rosa, rl);
      an(o.welle, v * (fluss ? 0.02 : 0.34) * eis, rosa, rl);
    }
    an(this.brunnen.tropf, (this.brunnen.v || 0) * (env.cold ? 0 : 0.8), V.tropf);
    this.voegel(env, view, hoch, t);
  }
  // Ein paar Vögel sitzen in den Bäumen ringsum. Jeder singt eine Weile seine Strophe, schweigt lange und sucht sich dann einen neuen Platz
  voegel(env, view, hoch, t) {
    const N = this.near,
      nacht = env.night > 0.5,
      frueh = env.t > 4.5 && env.t < 8.5 ? 1.6 : env.t > 17 && env.t < 21 ? 1.2 : 0.8,
      S = this.saenger;
    if (nacht || env.rain > 0.3) S.length = 0;
    else if (this.baeume?.length) {
      while (S.length < 5) S.push({ t: t + R(0.5, 12), n: 0 });
      for (const v of S) {
        if (t < v.t) continue;
        if (!v.n || hyp(v.x - view.x, v.z - view.z) > 45) {
          const b = this.baeume[(Math.random() * this.baeume.length) | 0];
          Object.assign(v, { x: b[0], z: b[1], n: 2 + ((Math.random() * 6) | 0), art: ['amsel', 'amsel', 'meise', 'spatz', 'spatz', 'fink', 'taube'][(Math.random() * 7) | 0], g: R(0.5, 1) });
          if (v.art === 'taube') v.n = Math.min(v.n, 3);
        }
        const d = hyp(v.x - view.x, v.z - view.z),
          g = 0.05 * v.g * (1 / (1 + (d / 20) ** 2)) * (1 - 0.85 * hoch) * (0.4 + 0.6 * N.b) * (v.art === 'taube' ? 1.5 : 1);
        let l = 1;
        if (g > 0.0008) this.bei(v.x, v.z, () => (l = vogel(this.c, v.art, t + 0.02, g, this.ziel, this.rev)), 4);
        v.t = t + l + (--v.n ? R(1.6, 6.5) : R(14, 48) / frueh);
      }
    }
    if (nacht && !env.rain && t > this.kauzT) {
      this.kauzT = t + R(45, 130);
      const b = this.baeume?.[0];
      if (b && N.b > 0.15) this.bei(b[0] + R(-20, 20), b[1] + R(-20, 20), () => vogel(this.c, 'kauz', t, 0.012 * (1 - 0.7 * hoch), this.ziel, this.rev), 6);
    }
    // Grillen: jede an ihrem Fleck, mit eigener Stimme und eigenem Takt
    const Z = this.zirper;
    if (!nacht || env.cold || env.rain > 0.2) return void (Z.length = 0);
    while (Z.length < (env.season === 1 ? 5 : 2)) Z.push({ x: view.x + R(-22, 22), z: view.z + R(-22, 22), t: t + R(0, 4), f: R(3700, 4600), n: 3 + ((Math.random() * 2) | 0), takt: R(0.48, 0.85) });
    for (const [i, g] of Z.entries()) {
      const d = hyp(g.x - view.x, g.z - view.z);
      if (d > 34) {
        Z.splice(i, 1);
        break;
      }
      if (t < g.t) continue;
      const v = (0.008 * N.f * (1 - 0.9 * hoch)) / (1 + (d / 11) ** 2);
      let l = 2;
      const st = 3 + ((Math.random() * 7) | 0);
      if (v > 0.0003) this.bei(g.x, g.z, () => (l = grille(this.c, t + 0.02, v, this.ziel, { f: g.f, n: g.n, takt: g.takt, stoesse: st })), 5);
      g.t = t + l + (Math.random() < 0.3 ? R(3, 11) : R(0.3, 1.2));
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
    else for (let i = 0; i < 4; i++) this.knock(1, t + i * 0.13, v * (0.6 + i * 0.12)); // Richtfest: alle klopfen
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
      this.gewaesser(life, nav, x, z, up);
      this.umsicht(life, x, z);
      let n = 0;
      for (const p of life.people.L) if (p.st !== 'heim' && hyp(p.x - x, p.z - z) < 13) n += p.moving ? 0.5 : 1;
      N.p = up * cl((n - 2) / 16);
      const c = life.fest.c;
      N.m = c && env.fest ? cl(1.15 - hyp(c.x - x, c.z - z) / 45) * cl(1.3 - view.d / 95) : 0;
    }
    // Gemurmel schwillt unregelmäßig an und ab
    this.crowd.gain.setTargetAtTime(N.p * (0.05 + 0.03 * Math.sin(t * 1.7) * Math.sin(t * 0.63)), t, 0.25);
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
  }
  // Wo ist das nächste Wasser, ist es ein Bach oder ein stilles Ufer, und gibt es eine zweite Stelle in anderer Richtung?
  gewaesser(life, nav, x, z, up) {
    const P = [];
    for (let i = 0; i < 64; i++) {
      const a = i * 2.4,
        q = Math.sqrt(i / 64) * 21,
        X = x + Math.sin(a) * q,
        Z = z + Math.cos(a) * q;
      if (nav.wd[nav.k(X, Z)] > 2) P.push([q, X, Z]);
    }
    const A = P[0],
      B = A && P.find((p) => hyp(p[1] - A[1], p[2] - A[2]) > 11);
    [A, B].forEach((p, i) => {
      const o = this.wasser[i];
      if (!p) return void (o.v = 0);
      const [q, X, Z] = p;
      let f = 0;
      for (const r of life.W.items) {
        if (r.t !== 'river') continue;
        for (let k = 1; k < r.pts.length && !f; k++) {
          const [ax, az] = r.pts[k - 1],
            dx = r.pts[k][0] - ax,
            dz = r.pts[k][1] - az,
            u = cl(((X - ax) * dx + (Z - az) * dz) / (dx * dx + dz * dz || 1));
          if (hyp(ax + dx * u - X, az + dz * u - Z) < (r.w || 5) / 2 + 2) f = 1;
        }
      }
      o.v = (up / (1 + (q / 7) ** 2)) * (i ? 0.7 : 1);
      o.fluss = f;
      o.eigen = ort01(X, Z);
      this.stelle(o, X, Z, 0.7);
    });
    let n = 1e9,
      b = null;
    for (const i of life.W.items)
      if ((i.t === 'deco' && i.k === 'fountain') || i.t === 'zBrunnen') {
        const q = hyp(i.x - x, i.z - z);
        if (q < n) (n = q), (b = i);
      }
    this.brunnen.v = b && n < 20 ? up / (1 + (n / 4) ** 2) : 0;
    if (this.brunnen.v) this.stelle(this.brunnen, b.x, b.z, 0.5);
    this.near.w = this.wasser[0].v || 0;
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
    b.frequency.exponentialRampToValueAtTime(to || f, t + l);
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
    else if (k === 'hund') for (let i = 0, n = 1 + Math.random() * 3; i < n; i++) (this.cry(t + i * R(0.24, 0.4), 0.13, [260 * q, 420 * q, 210 * q], [600, 850], [1300, 1100], 0.25 * v), this.puff(t + i * 0.3, 0.06, 1200, 2, 0.02 * v));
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
      Z = (this.z ??= { i: 0, n: 0, L: [] });
    for (let k = Math.min(W.length, 400); k-- && Z.i < W.length; ) {
      const t = W[Z.i++],
        d = hyp(t.x - x, t.z - z);
      if (d > 26) continue;
      Z.n += 1 - d / 26;
      if (Z.L.length < 12 || Math.random() < 0.1) Z.L[Z.L.length < 12 ? Z.L.length : (Math.random() * 12) | 0] = [t.x, t.z];
    }
    if (Z.i < W.length) return;
    this.near.b = cl(Z.n / 7);
    this.baeume = Z.L;
    // je mehr Häuser um den Blick stehen, desto weniger Wiese ist da
    let h = 0;
    for (const i of life.W.items)
      if (i.t === 'tree' && i.x !== undefined) {
        const d = hyp(i.x - x, i.z - z);
        if (d < 26) (this.near.b = cl(this.near.b + (1 - d / 26) / 7)), this.baeume.push([i.x, i.z]);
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
}
