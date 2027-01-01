import { FOOT } from './util.js';
// Ablage der Dörfer in IndexedDB. Tabelle info: Name, Bildchen, Stand. Tabelle dorf: Inhalt.
// Jedes Dorf hat eine Standnummer: wer auf einem alten Stand sitzt, überschreibt nichts Neueres.
const rq = (r) =>
  new Promise((a, b) => {
    r.onsuccess = () => a(r.result);
    r.onerror = () => b(r.error);
  });
const fin = (t) =>
  new Promise((a, b) => {
    t.oncomplete = () => a();
    t.onerror = t.onabort = () => b(t.error || Error('abgebrochen'));
  });
const err = (name) => Object.assign(Error(name), { name });
export class Saves {
  constructor() {
    this.db = null;
    this.blocked = false; // kein Speicher: alles nur in diesem Fenster
    this.mem = { info: new Map(), dorf: new Map(), meta: new Map() };
    this.held = null;
    this.onlost = () => {};
    this.onda = () => {};
    this.onask = async () => {};
    try {
      this.ch = new BroadcastChannel('winkelhag');
      this.ch.onmessage = async ({ data }) => {
        if (data.a !== 'gib' || this.held?.id !== data.id) return;
        await this.onask(data.id);
        this.release();
        this.ch.postMessage({ a: 'frei', id: data.id });
      };
    } catch {}
  }
  async init() {
    try {
      this.db = await new Promise((a, b) => {
        // lieber lange warten: wer zu früh aufgibt, zeigt ein Zufallsdorf statt des eigenen
        const t = setTimeout(() => b(err('Zeit')), 20000),
          r = indexedDB.open('winkelhag', 1);
        r.onupgradeneeded = () => {
          for (const n of ['info', 'dorf', 'meta']) r.result.createObjectStore(n, { keyPath: 'id' });
        };
        r.onsuccess = () => {
          clearTimeout(t);
          a(r.result);
          if (this.blocked) this.spaet(r.result);
        };
        r.onerror = () => {
          clearTimeout(t);
          b(r.error);
        };
      });
      this.db.onversionchange = () => this.db.close();
    } catch {
      this.blocked = true;
    }
    return !this.blocked;
  }
  // Die Ablage antwortet doch noch: was bis dahin nur im Fenster lag, kommt hinein
  async spaet(db) {
    try {
      const t = db.transaction(['info', 'dorf', 'meta'], 'readwrite');
      for (const n of ['info', 'dorf', 'meta']) for (const v of this.mem[n].values()) t.objectStore(n).put(v);
      this.db = db; // ab jetzt warten neue Zugriffe auf diese Buchung
      await fin(t);
      db.onversionchange = () => db.close();
      this.blocked = false;
      this.onda();
    } catch {
      this.db = null;
    }
  }
  async one(store, id) {
    return this.db ? rq(this.db.transaction(store).objectStore(store).get(id)) : this.mem[store].get(id);
  }
  async alles() {
    const l = this.db ? await rq(this.db.transaction('info').objectStore('info').getAll()) : [...this.mem.info.values()];
    return l.sort((a, b) => b.changed - a.changed);
  }
  // Karten. Spielstände (art 'stand', von = Karte) liegen in derselben Tabelle
  async list() {
    return (await this.alles()).filter((i) => i.art !== 'stand');
  }
  async staende(von) {
    return (await this.alles()).filter((i) => i.art === 'stand' && (!von || i.von === von));
  }
  // rev = Stand, auf dem dieses Fenster aufbaut. Gibt den neuen Stand zurück
  async put(info, data, rev) {
    const make = (old) => {
      if (old && old.rev !== rev) throw err('Stand');
      return { ...old, ...info, name: old?.name ?? info.name, rev: rev + 1, changed: Date.now() };
    };
    if (!this.db) {
      this.mem.info.set(info.id, make(this.mem.info.get(info.id)));
      this.mem.dorf.set(info.id, { ...structuredClone(data), id: info.id });
      return rev + 1;
    }
    const t = this.db.transaction(['info', 'dorf'], 'readwrite'),
      done = fin(t);
    done.catch(() => {});
    const i = t.objectStore('info'),
      old = await rq(i.get(info.id));
    try {
      i.put(make(old));
      t.objectStore('dorf').put({ ...data, id: info.id });
    } catch (e) {
      t.abort();
      throw e;
    }
    await done;
    return rev + 1;
  }
  // nur Name oder Bildchen ändern, der Stand bleibt
  async patch(id, p) {
    if (!this.db) {
      const o = this.mem.info.get(id);
      if (o) Object.assign(o, p);
      return;
    }
    const t = this.db.transaction('info', 'readwrite'),
      done = fin(t);
    done.catch(() => {});
    const s = t.objectStore('info'),
      o = await rq(s.get(id));
    if (o) s.put({ ...o, ...p });
    await done;
  }
  async del(id) {
    if (!this.db) {
      this.mem.info.delete(id);
      this.mem.dorf.delete(id);
      return;
    }
    const t = this.db.transaction(['info', 'dorf'], 'readwrite');
    t.objectStore('info').delete(id);
    t.objectStore('dorf').delete(id);
    await fin(t);
  }
  async meta(id, v) {
    if (v === undefined) return (await this.one('meta', id))?.v;
    if (!this.db) return void this.mem.meta.set(id, { id, v });
    const t = this.db.transaction('meta', 'readwrite');
    t.objectStore('meta').put({ id, v });
    await fin(t);
  }
  // ---------- ein Dorf gehört immer nur einem Fenster ----------
  release() {
    this.held?.free();
    this.held = null;
  }
  async lock(id, steal) {
    if (!navigator.locks) return true;
    return new Promise((res) => {
      const me = { id };
      navigator.locks
        .request('winkelhag-' + id, steal ? { steal: true } : { ifAvailable: true }, (l) => {
          if (!l) return res(false);
          const p = new Promise((r) => (me.free = r));
          this.release();
          this.held = me;
          res(true);
          return p;
        })
        .catch(() => {
          if (this.held === me) {
            this.held = null;
            this.onlost(id);
          }
          res(false);
        });
    });
  }
  // beim Neuladen gibt das alte Fenster die Sperre erst einen Moment später frei
  async claim(id, wait = 0) {
    if (this.held?.id === id) return true;
    for (const t0 = performance.now(); ; ) {
      if (await this.lock(id)) return true;
      if (performance.now() - t0 >= wait) return false;
      await new Promise((r) => setTimeout(r, 80));
    }
  }
  // anderes Fenster bitten, zu sichern und loszulassen. Antwortet es nicht, wird übernommen
  async take(id) {
    if (this.ch)
      await new Promise((r) => {
        const t = setTimeout(r, 1500),
          f = ({ data }) => {
            if (data.a !== 'frei' || data.id !== id) return;
            clearTimeout(t);
            this.ch.removeEventListener('message', f);
            r();
          };
        this.ch.addEventListener('message', f);
        this.ch.postMessage({ a: 'gib', id });
      });
    return (await this.claim(id, 300)) || this.lock(id, true);
  }
  async busy() {
    try {
      const q = await navigator.locks.query();
      return new Set(q.held.map((l) => l.name.replace('winkelhag-', '')).filter((id) => id !== this.held?.id));
    } catch {
      return new Set();
    }
  }
}
// Ist das wirklich ein Dorf? Gibt Dinge zurück, wirft bei Schäden. soft: nimmt nur die lesbaren
const num = (v) => typeof v === 'number' && Number.isFinite(v);
export function checkItems(l, soft) {
  if (!Array.isArray(l)) throw err('Schaden');
  const ids = new Set();
  let id = 1;
  const good = (o) =>
    o &&
    typeof o === 'object' &&
    typeof o.t === 'string' &&
    (o.pts ? Array.isArray(o.pts) && o.pts.length && o.pts.every((p) => Array.isArray(p) && num(p[0]) && num(p[1])) : num(o.x) && num(o.z)) &&
    !((o.t === 'path' || o.t === 'wall') && !o.pts) &&
    ['w', 'd', 'r', 'h', 's', 'rot', 'seed', 'id'].every((k) => o[k] == null || num(o[k])) &&
    // Grundriss mit Breite braucht auch Tiefe und Richtung, ein Haus ohne Maße gibt es nicht
    (o.pts || o.w == null || (num(o.d) && num(o.rot))) &&
    (!FOOT[o.t] || (num(o.h) && (num(o.w) || num(o.r))));
  const g = l.filter(good);
  if (g.length < l.length && !soft) throw err('Schaden');
  // Verzierungen: Kaputtes fällt weg. Unbekannte Teile bleiben stehen, vielleicht kennt sie eine neuere Fassung
  const punkt = (p) => Array.isArray(p) && p.length === 3 && p.every(num);
  for (const o of g) {
    if (o.t === 'church') for (const k of ['qh', 'qx', 'cl', 'vr']) if (o[k] !== undefined && !num(o[k])) delete o[k];
    if (o.t === 'fest') {
      if (o.out !== undefined && !(Array.isArray(o.out) && o.out.length > 2 && o.out.every((p) => Array.isArray(p) && num(p[0]) && num(p[1]) && (p[2] === undefined || num(p[2]))))) delete o.out;
      if (o.iv !== undefined && !(Array.isArray(o.iv) && num(o.iv[0]) && num(o.iv[1]))) delete o.iv;
      for (const k of ['ig', 'kh']) if (o[k] !== undefined && !(num(o[k]) && o[k] > 0)) delete o[k];
    }
    if (o.t === 'fort') for (const p of o.pts) if (p[5] !== undefined && !num(p[5])) p.length = 5;
    if (o.fluegel !== undefined) {
      const f = Array.isArray(o.fluegel) ? o.fluegel.filter((f) => f && num(f.s) && num(f.l) && num(f.b) && ['k', 'h'].every((k) => f[k] == null || num(f[k]))) : [];
      if (f.length) o.fluegel = f;
      else delete o.fluegel;
    }
    if (o.um !== undefined) {
      // Umbauten: kaputte Öffnungen fallen weg, Unbekanntes aus einer neueren Fassung bleibt
      if (!o.um || typeof o.um !== 'object' || Array.isArray(o.um)) delete o.um;
      else if (o.um.off !== undefined) {
        const { off, ...rest } = o.um,
          l = Array.isArray(off) ? off.filter((z) => z && typeof z.k === 'string' && num(z.s) && punkt(z.p) && punkt(z.n) && ['v', 'g', 'rd'].every((k) => z[k] == null || num(z[k]))) : [];
        o.um = l.length ? { ...o.um, off: l } : rest;
        if (!Object.keys(o.um).length) delete o.um;
      }
    }
    if (o.zu !== undefined) {
      const z = Array.isArray(o.zu) ? o.zu.filter((z) => z && typeof z.k === 'string' && num(z.s) && punkt(z.p) && punkt(z.n) && ['v', 'g', 'a'].every((k) => z[k] == null || num(z[k]))) : [];
      if (z.length) o.zu = z;
      else delete o.zu;
    }
  }
  // Eigene Umbauten: je Schlüssel eine Zahl oder Zahl und Seite. Oberflächen: Liste von Einträgen
  for (const o of g)
    if (o.um !== undefined) {
      const u = o.um && typeof o.um === 'object' && !Array.isArray(o.um) ? o.um : {};
      if (u.ei !== undefined) {
        const l = u.ei && typeof u.ei === 'object' && !Array.isArray(u.ei) ? Object.entries(u.ei).filter(([, v]) => num(v) || (Array.isArray(v) && v.length === 2 && v.every(num))) : [];
        if (l.length) u.ei = Object.fromEntries(l);
        else delete u.ei;
      }
      if (u.fl !== undefined) {
        const l = Array.isArray(u.fl?.l) ? u.fl.l.filter((e) => e && typeof e.o === 'string' && ['m', 'c'].every((k) => e[k] == null || typeof e[k] === 'string') && (e.p == null) === (e.n == null) && (e.p == null || (punkt(e.p) && punkt(e.n))) && ['a', 'r'].every((k) => e[k] == null || num(e[k]))) : [];
        if (l.length) u.fl = { ...u.fl, l };
        else delete u.fl;
      }
      if (Object.keys(u).length) o.um = u;
      else delete o.um;
    }
  for (const o of g) if (o.id != null) id = Math.max(id, o.id + 1);
  for (const o of g) {
    if (o.id == null || ids.has(o.id)) o.id = id++;
    ids.add(o.id);
  }
  return g;
}
