// Baupläne im Nebenfaden: Häuser, Mauern und Gerüste rechnet faden-welt.js, hier wird nur verschickt und eingesetzt.
// Drüben steht eine Kopie der Welt (Dinge, Gelände), die mit jedem Abgleich nachgezogen wird. Bis sie bereit ist, bei Fehlern
// und für alles, was drüben nicht geht (freie Dinge, eigene Bewegungen), baut world.js selbst, das Ergebnis ist dasselbe.
import { FREI } from './extra.js';
import { STUFE } from './mass.js';
import { PLATZ, aufPlatz } from './square.js';
import { netz, alsKarte } from './geo.js';
import { kenn } from './util.js';
import { join } from './land.js';
import { seite } from './site.js';
import { auspacken } from './harbor-parts.js';
const HIER = { jetty: 1 }; // fragt nach Schiffen
const MAX = 3; // so viele Aufträge sind unterwegs
export class Faden {
  constructor(W) {
    this.W = W;
    this.nr = 0;
    this.bereit = false;
    this.auf = new Map(); // unterwegs
    this.da = []; // zurück, noch nicht eingesetzt
    this.bilder = new Map(); // Menübilder unterwegs
    this.nein = new Map(); // geht drüben nicht: Kennung, Zufallszahl
    this.zahl = { gebaut: 0, nein: 0, fremd: 0, alt: 0, gleich: 0 };
    this.neu();
    this.w = new Worker(new URL('./faden-welt.js?gross=' + STUFE + '&lang=' + document.documentElement.lang, import.meta.url), { type: 'module' });
    this.w.onmessage = ({ data: d }) => {
      if (d.bereit) {
        this.bereit = true;
        this.lage(); // das große Paket jetzt, nicht erst beim ersten Ziehen
      } else if (d.fehler) this.aus(d.fehler);
      else if (d.bild) {
        const g = d.netz ? netz(d.netz) : null;
        if (g) g.userData.um = d.um; // wo am Haus der Umbau sitzt
        this.bilder.get(d.bild)?.(g);
        this.bilder.delete(d.bild);
      }
      else if (d.boden) this.boden(d.boden);
      else this.da.push(d);
    };
    this.w.onerror = (e) => this.aus(e.message);
  }
  neu() {
    this.j = new Map(); // Dinge, wie sie drüben stehen
    this.gv = this.gs = this.tt = this.bodenZ = this.bodenT = 0;
    this.lageNr = this.bodenF = -1;
    this.bodenS ??= 0;
    this.steht = false;
    this.pl = new Map();
  }
  // Nebenfaden weg: alles wieder selbst bauen
  aus(e) {
    console.warn('Nebenfaden', e);
    this.w.terminate();
    this.W.faden = null;
    this.W.fadenAus = String(e); // für die Prüfungen: das Spiel läuft weiter, aber es stockt
    for (const r of this.bilder.values()) r(null);
    this.bilder.clear();
    for (const q of this.W.queue) q.an = 0;
    for (const a of this.auf.values()) if (a.n) this.selbst(a);
  }
  // Baut der Nebenfaden diesen Auftrag?
  // Bewegte Teile lassen sich nicht herüberreichen. Steht so ein Bau schon, prüft der Nebenfaden trotzdem, ob ein Neubau etwas ändert
  kann({ it, versuche = 0 }) {
    return this.bereit && !FREI[it.t] && !HIER[it.t] && (this.nein.get(it.id) !== it.seed || (versuche < 3 && !!this.W.M.get(it.id)?.ab)) && performance.now() > this.tt;
  }
  // Kann drüben auch der Boden entstehen? Nicht, solange die Wiese selbst sich ändert
  steht0() {
    return this.bereit && this.gv === this.W.T.gv && performance.now() > this.tt;
  }
  // Ziel des Bodens von drüben. Hat hier inzwischen mold gerechnet, gilt das
  boden({ nr, st, z, h, mv }) {
    const { T } = this.W,
      [i0, j0, i1, j1] = z || [],
      n = i1 - i0 + 1;
    this.bodenZ = st;
    if (nr !== this.W.bodenNr) return void (this.bodenZ = 0);
    if (z) for (let j = j0; j <= j1; j++) T.Z.set(h.subarray((j - j0) * n, (j - j0 + 1) * n), j * T.grid.N + i0);
    T.mv = join(T.mv, mv);
  }
  // Ist der Boden von drüben genau der zu dem, was jetzt dasteht?
  bodenDa() {
    const { W } = this;
    if (!W.bodenOffenSeit || !this.bodenGut || !this.bodenZ || this.bodenZ !== this.bodenS || this.bodenF !== W.bodenNr) return false;
    let n = 0;
    for (const it of W.items) {
      if (it.t === 'tree' || it.t === 'flower') continue;
      if (this.j.get(it.id) !== kenn(it)) return false;
      n++;
    }
    return n === this.j.size;
  }
  // Wie lange fehlt er schon? Fragt einmal nach, falls der letzte Stand noch gar nicht drüben ist
  bodenFehlt() {
    const t = performance.now();
    if (!this.bodenT) {
      this.bodenT = t;
      this.lage();
    }
    return t - this.bodenT;
  }
  get voll() {
    return this.auf.size >= MAX;
  }
  // Modell für ein Menübild: it ist ein fertiges Ding, name ein Eintrag mit eigenem Bild. null: bitte selbst bauen
  bild(m) {
    if (!this.bereit) return null;
    return new Promise((r) => {
      const nr = 'b' + ++this.nr;
      this.bilder.set(nr, r);
      this.w.postMessage({ bild: { nr, ...m } });
    });
  }
  // Welt drüben auf Stand bringen
  lage() {
    const { W } = this,
      { T } = W;
    this.steht = false;
    if (!this.bereit) return;
    if (this.gv !== T.gv) {
      // wird gerade gegraben, lohnt sich das Nachziehen nicht
      const t = performance.now(),
        eben = this.gs && this.gs !== T.gv;
      this.gs = T.gv;
      if (eben && W.hand) return void (this.tt = t + 500);
    }
    const dinge = [],
      ids = [],
      j = new Map();
    for (const it of W.items) {
      if (it.t === 'tree' || it.t === 'flower') continue;
      const s = kenn(it);
      if (this.j.get(it.id) !== s) dinge.push(it.zu ? { ...it, zu: undefined } : it);
      j.set(it.id, s);
      ids.push(it.id);
      if (it.t === 'platz') aufPlatz(it.x, it.z, 0, W); // Umriss festhalten, beide sehen denselben
    }
    this.j = j;
    const m = { dinge, ids, tv: W.tv, pv: W.pv, lite: [...W.lite.keys()], draft: [...W.draft], platz: [], boden: W.bodenOffen && { nr: W.bodenNr, st: ++this.bodenS } },
      weg = [];
    for (const [id, c] of PLATZ.cache)
      if (this.pl.get(id) !== c) {
        this.pl.set(id, c);
        m.platz.push([id, c]);
      }
    if (this.gv !== T.gv) {
      this.gv = T.gv;
      m.G = T.G.slice();
      m.H = T.H.slice();
      weg.push(m.G.buffer, m.H.buffer);
    } else if (T.hx) {
      const [i0, j0, i1, j1] = T.zone([T.hx[0] - 1, T.hx[1] - 1, T.hx[2] + 1, T.hx[3] + 1]),
        n = i1 - i0 + 1,
        h = new Float32Array(n * (j1 - j0 + 1)),
        { N } = T.grid;
      for (let k = j0; k <= j1; k++) h.set(T.H.subarray(k * N + i0, k * N + i1 + 1), (k - j0) * n);
      m.h = { z: [i0, j0, i1, j1], h };
      weg.push(h.buffer);
    }
    T.hx = null;
    // Der Boden von drüben gilt nur, wenn beide beim ersten ausgelassenen mold gleich standen
    if (m.boden && this.bodenF !== W.bodenNr) {
      this.bodenF = W.bodenNr;
      this.bodenGut = this.lageNr === W.bodenNr;
    }
    this.lageNr = W.bodenNr;
    this.w.postMessage({ lage: m }, weg);
    this.steht = true;
  }
  schick(q) {
    if (!this.steht) this.lage();
    if (!this.steht) return false;
    const v = this.W.vorab(q);
    q.alt = v.alt && this.W.M.get(q.it.id);
    q.an = ++this.nr;
    this.auf.set(q.an, { q });
    this.w.postMessage({ bau: { nr: q.an, id: q.it.id, nb: q.nb.map((o) => o.id), vb: q.vb, ab: this.W.abVon(q.it), ...v } });
    return true;
  }
  geruest(nr, n, s, S, m, umgebung, nachbarn) {
    const a = { n, s, S, m, umgebung };
    if (!this.steht) this.lage();
    if (!this.steht) return this.selbst(a);
    this.auf.set('g' + nr, a);
    this.w.postMessage({ geruest: { nr, at: s.at, nachbarn } });
  }
  selbst({ n, s, S, m, umgebung }) {
    if (this.W.M.get(s.id) === n && n.bau === s) this.W.extras(n, s, S, m, umgebung());
  }
  // Fertiges einsetzen, je Bild nur ein wenig
  nehmen(budget) {
    const t0 = performance.now(),
      { W } = this;
    for (let k = 0; this.da.length && (!k || performance.now() - t0 < budget); k++) {
      const d = this.da.shift(),
        a = this.auf.get(d.nr);
      this.auf.delete(d.nr);
      if (!a) continue;
      if (a.n) {
        if (d.nein) this.selbst(a);
        else if (W.M.get(a.s.id) === a.n && a.n.bau === a.s) {
          Object.assign(a.S, d.S);
          for (const g of a.S.sides) if (g.at === undefined) g.at = seite(a.S, g.s).at;
          W.aufbau(a.n, a.s, a.S, a.m, d.netz && netz(d.netz), d.aS);
        }
        continue;
      }
      const { q } = a,
        i = W.queue.indexOf(q);
      if (i < 0) {
        this.zahl.alt++;
        k--;
        continue;
      }
      if (d.gleich) {
        if (d.sig === q.sig + (q.J?.key ?? '') && W.gleich(q, d.ab)) {
          W.queue.splice(i, 1);
          this.zahl.gleich++;
        } else {
          q.an = 0;
          q.versuche = (q.versuche || 0) + 1;
          q.hier = q.versuche > 2 && !W.hand;
        }
        continue;
      }
      if (d.nein) {
        this.nein.set(q.it.id, q.it.seed);
        this.zahl.nein++;
        q.an = 0;
        // andere Umgebung als hier: noch einmal fragen. Sonst steht die Antwort fest
        q.versuche = d.ab && d.sig !== q.sig + (q.J?.key ?? '') ? (q.versuche || 0) + 1 : 3;
        if (q.versuche === 3 && d.ab && W.gleich(q, d.ab)) {
          W.queue.splice(i, 1);
          this.zahl.gleich++;
        }
        continue;
      }
      // Drüben sah die Umgebung anders aus: in der Hand egal, dann kommt es gleich noch einmal, sonst lieber selbst
      if (d.sig !== q.sig + (q.J?.key ?? '')) {
        this.zahl.fremd++;
        this.letzt = [q.sig + (q.J?.key ?? ''), d.sig];
        if (!W.hand) {
          q.an = 0;
          q.versuche = (q.versuche || 0) + 1;
          q.hier = q.versuche > 2; // erst noch einmal fragen, selbst bauen hält das Bild an
          continue;
        }
        q.key = '?';
      }
      W.queue.splice(i, 1);
      this.zahl.gebaut++;
      for (const f of d.out.fen || []) if (f[0]?.e) f[0] = alsKarte(f[0]); // Fenster, siehe house.js
      auspacken(d.out);
      q.neu = d.neu;
      q.aS = d.aS;
      W.make(q, d);
    }
  }
}
