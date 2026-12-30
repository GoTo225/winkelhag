// Detailmodus: die Treppe von Hand ziehen. Am Fuß der Wand drücken, an ihr entlang nach oben ziehen, auch um die Ecke. Die Vorschau
// ist genau der Eintrag, der beim Loslassen gespeichert wird. Gleitet die Maus nur, zeigt sich eine Treppe für einen einfachen Klick.
// hand() setzt sich vor die Methoden von detail.js und gibt weiter, was keine gezogene Treppe ist.
import * as T from '../vendor/three.webgpu.js';
import { WL } from './shade.js';
import { entlasse } from './geo.js';
import { clamp, hyp, FOOT, inside, sample } from './util.js';
import { baue, TEIL } from './zutat.js';
import { strahl, wandNah, hin, plus, doppelt } from './zutat-ort.js';
import { plan, linie, vorFenster, vortasten, lokal } from './treppenzug-weg.js';
const K = 'treppenzug',
  TUEREN = { haustuer: 1, doppeltuer: 1, hintertuer: 1, ladentuer: 1, torbogen: 1, scheunentor: 1 },
  WARUM = {
    wand: 'Die Treppe braucht eine Wand, an der sie hinaufgehen kann.',
    kurz: 'Zieh die Treppe noch etwas weiter.',
    tuer: 'Vor der Haustür ist kein Platz für eine Treppe.',
    traufe: 'Hier stößt man sich oben den Kopf.',
    weg: 'Hier steht etwas im Weg.',
    eng: 'Hier steht etwas im Weg.',
    nachbar: 'Hier ist das Nachbarhaus zu nah.',
    hang: 'Der Boden davor ist zu schief.',
    wasser: 'Im Wasser kann keine Treppe stehen.',
  },
  r3 = (v) => Math.round(v * 1000) / 1000 || 0;
export function hand(D, c, d) {
  const { W, ter, cam, snd } = c,
    alt = { ...D };
  let vor = null, // {z: fertiger Eintrag, s, mesh, key, nein, von: Treppe, an die sie anschließt}
    zug = null, // {fuss: {p, n, u, von}, s, war: Eintrag, der gerade geändert wird, teil: 'fuss' | 'ende'}
    letzt = '',
    ruht = null,
    gesagt = false,
    kosten = 15,
    zuletzt = 0;
  const aktiv = () => d.teil()?.k === K || !!zug,
    da = () => (W.zu.M.get(D.it?.id)?.L || []).filter((e) => e.s);
  const strahlVon = (e) => {
    const r = c.inp.aim(e).ray;
    return [r.origin.toArray(), r.direction.toArray()];
  };
  // Türen am Gebäude: [x, Schwelle, z] im Gebäude, Richtung. von: gehört zu einer gezogenen Treppe
  function tueren(S) {
    const F = S.F,
      l = [];
    for (const e of da()) {
      if (e.z === zug?.war) continue;
      if (TUEREN[e.z.k]) l.push({ p: [...lokal(F, e.s.p[0], e.s.p[2])], y: e.s.p[1] - F.y, n: lokal({ ...F, x: 0, z: 0 }, e.s.n[0], e.s.n[2]) });
      const pl = e.s.plan;
      if (pl && e.z.k === K) {
        const t = pl.T.at(-1),
          n = [t.n0[0], t.n0[1]];
        l.push({ p: [(t.in[0][0] + t.in.at(-1)[0]) / 2, (t.in[0][1] + t.in.at(-1)[1]) / 2], y: pl.y, n, von: e.z, r: pl.r });
      }
    }
    for (const q of W.M.get(D.it.id)?.out?.loch || []) if (q.h > 1.8 && q.w < 2.6) l.push({ p: [...lokal(F, q.x, q.z)], y: q.y - F.y, n: lokal({ ...F, x: 0, z: 0 }, q.n[0], q.n[2]) });
    return l;
  }
  // Fuß der Wand unter dem Zeiger
  function fussBei(e) {
    const S = d.szene(),
      F = S.F,
      [o, r] = strahlVon(e),
      g = c.inp.ground(e),
      h = strahl(S, o, r, 300),
      tg = g ? hyp(g.x - o[0], Math.max(ter.h(g.x, g.z), WL) - o[1], g.z - o[2]) : 1e9;
    let P, n;
    if (h && h.t < tg + 0.05) {
      P = plus(o, r, h.t);
      // Balken und Rahmen nicht mitzählen: die Wand ringsum
      const l = [];
      if (Math.abs(h.n[1]) < 0.5) l.push(h.n);
      for (const [u, v] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3], [0.2, 0.2], [-0.2, -0.2]]) {
        const q = strahl(S, plus([o[0] + r[2] * u, o[1] + v, o[2] - r[0] * u], r, 0), r, h.t + 1);
        if (q && Math.abs(q.n[1]) < 0.35) l.push(q.n);
      }
      if (!l.length) return null;
      n = l.reduce((b, a) => ((k) => (k > b[0] ? [k, a] : b))(l.filter((q) => q[0] * a[0] + q[2] * a[2] > 0.9).length), [0])[1];
    } else if (g) {
      const w = wandNah(S, [g.x, ter.h(g.x, g.z) + 0.6, g.z], 2);
      if (!w) return null;
      P = [g.x - w.n[0] * w.t, 0, g.z - w.n[2] * w.t];
      n = w.n;
    } else return null;
    const p = lokal(F, P[0], P[2]),
      m = lokal({ ...F, x: 0, z: 0 }, n[0], n[2]),
      y = ter.h(P[0] + n[0] * 0.6, P[2] + n[2] * 0.6) - F.y;
    // an einer Tür weiter oben beginnt sie auf einem Absatz
    for (const t of tueren(S)) if (t.y > y + 0.6 && P[1] - F.y > t.y - 0.6 && P[1] - F.y < t.y + 2.4 && hyp(t.p[0] - p[0], t.p[1] - p[1]) < 0.9) return { p: [t.p[0], t.y, t.p[1]], n: t.n, u: 1, von: t.von, r: t.r };
    return { p: [p[0], y, p[1]], n: m };
  }
  const roh = (f, w, h, z) => ({ ...z, p: f.p.map(r3), n: [r3(f.n[0]), 0, r3(f.n[1])], w: r3(w), h: r3(h), ...(f.u ? { u: 1 } : {}) });
  // Kein Platz am Nachbarhaus, an Mauern und an Bäumen
  function nachbar() {
    const it = D.it,
      R = 30,
      l = W.items.filter((o) => o !== it && FOOT[o.t] && hyp(o.x - it.x, o.z - it.z) < R + (o.r || hyp(o.w, o.d))),
      m = W.items.filter((o) => o !== it && o.t === 'wall' && o.pts?.length > 1).flatMap((o) => sample(o.pts, 0.5)),
      b = (W.nat.vis || []).filter((t) => t.k !== 'busch' && hyp(t.x - (it.x ?? it.pts[0][0]), t.z - (it.z ?? it.pts[0][1])) < R);
    return (x, z) => l.some((o) => inside(o, x, z, 0.1)) || m.some((q) => hyp(q.x - x, q.z - z) < 0.6) || b.some((t) => hyp(t.x - x, t.z - z) < 0.45 * t.s);
  }
  // Wohin zeigt der Zeiger, gemessen an den Wänden? {s, h}
  function ziel(e, f, L, war) {
    const S = d.szene(),
      F = S.F,
      [o, r] = strahlVon(e),
      t = strahl(S, o, r, 300),
      q = lokal(F, o[0], o[2]),
      v = lokal({ ...F, x: 0, z: 0 }, r[0], r[2]),
      l2 = v[0] * v[0] + v[1] * v[1] || 1e-9;
    let b = null;
    for (const a of L) {
      const k = clamp(((a.p[0] - q[0]) * v[0] + (a.p[1] - q[1]) * v[1]) / l2, 0, t ? t.t + 0.4 : 400),
        w = hyp(q[0] + v[0] * k - a.p[0], q[1] + v[1] * k - a.p[1]) + Math.abs(a.s - war) * 0.07;
      if (!b || w < b.w - 1e-6) b = { w, s: a.s, h: o[1] + r[1] * k - F.y, a };
    }
    return b;
  }
  // Raster einer Tür, eines Stockwerks und der Lücke zwischen zwei Fenstern
  function rasten(S, f, L, z, m) {
    const j = { w: z.s, h: z.h },
      nah = (s) => L.reduce((b, a) => (Math.abs(a.s - s) < Math.abs(b.s - s) ? a : b));
    for (const t of tueren(S)) {
      if (t.von || (f.u && hyp(t.p[0] - f.p[0], t.p[1] - f.p[2]) < 0.4)) continue;
      const a = L.filter((a) => hyp(a.p[0] - t.p[0], a.p[1] - t.p[1]) < 0.6 && Math.abs(a.s - z.s) < 1.3).sort((a, b) => hyp(a.p[0] - t.p[0], a.p[1] - t.p[1]) - hyp(b.p[0] - t.p[0], b.p[1] - t.p[1]))[0];
      if (a && z.h > t.y - 0.8 && z.h < t.y + 2.2 && t.y > f.p[1] + 0.5) return { w: a.s, h: t.y, o: 1 };
    }
    if (!c.inp.snapping()) return j;
    const G = m.K;
    let b = null;
    const hs = [0, ...G.fen.filter((w) => hyp(w.c[0] - nah(z.s).p[0], w.c[1] - nah(z.s).p[1]) < 4).map((w) => w.y0 - 0.95 - z.h)].filter((v, i) => !i || Math.abs(v) < 0.45);
    for (const ds of [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6, 0.8, -0.8])
      for (const dh of hs) {
        if ((z.s + ds) * z.s <= 0) continue;
        const a = nah(z.s + ds),
          w = vorFenster(G, a, z.h + dh) * 1.5 + Math.abs(ds) * 0.5 + (dh ? Math.abs(dh) * 0.3 : hs.length > 1 ? 0.25 : 0);
        if (!b || w < b.w - 1e-6) b = { w, s: a.s, h: z.h + dh };
      }
    return { w: b.s, h: b.h };
  }
  // Fertiger Eintrag zu einem Wunsch: gekürzt, gerundet und dann noch einmal genau so gerechnet, wie ihn später das Laden rechnet
  function fertig(S, z, o) {
    let pl = plan(S, z, o);
    if (!pl?.T) return { nein: pl?.nein || 'wand' };
    let n = z;
    for (let i = 0; i < 3; i++) {
      const q = { ...z, w: r3(pl.w), h: r3(pl.y) };
      if (Math.abs(q.w - z.w) > 0.7 || Math.abs(q.h - z.h) > 0.4) delete q.o; // die Tür wurde nicht erreicht
      n = q;
      const neu = plan(S, q, { nachbar: o.nachbar });
      if (!neu?.T) return { nein: 'kurz' };
      const gleich = Math.abs(neu.w - q.w) + Math.abs(neu.y - q.h) < 0.004;
      pl = neu;
      if (gleich) break;
    }
    const t = TEIL.get(K),
      s = t.sitz(S, n);
    return s ? { z: n, s } : { nein: 'kurz' };
  }
  // Steht am Fuß etwas im Weg, etwa die Haustür, beginnt die Treppe ein Stück weiter
  function versuche(S, z, o, L) {
    let r = fertig(S, z, o);
    if (r.z || z.u || !['tuer', 'weg', 'traufe', 'eng'].includes(r.nein)) return r;
    const e = Math.sign(z.w);
    for (const ds of [0.3, 0.6, 0.9, 1.2, 1.6, 2]) {
      if (Math.abs(z.w) - ds < 1.6) break;
      const a = L().reduce((b, a) => (Math.abs(a.s - e * ds) < Math.abs(b.s - e * ds) ? a : b)),
        q = fertig(S, { ...z, p: [r3(a.p[0]), z.p[1], r3(a.p[1])], n: [r3(a.n[0]), 0, r3(a.n[1])], w: r3(z.w - a.s) }, { ...o, w: {} });
      if (q.z) return q;
    }
    return r;
  }
  function zeige(e, jetzt) {
    const S = d.szene(),
      z0 = zug?.war || d.muster(),
      { dreh, a0, ...m } = z0;
    void dreh, a0;
    const j = [e.clientX, e.clientY, JSON.stringify(m), S.key, !!zug, c.inp.snapping(), cam.position.x.toFixed(2), cam.position.y.toFixed(2), cam.position.z.toFixed(2)].join('|'),
      t0 = performance.now();
    if (j === letzt || (!jetzt && t0 - zuletzt < kosten * 1.3)) return;
    letzt = j;
    let f = zug?.fuss;
    if (!f || zug.teil === 'fuss') {
      f = fussBei(e);
      if (!f) return stell(null, e), (zuletzt = performance.now());
    }
    let r;
    const o = { nachbar: nachbar() };
    const Lf = () => linie(S, roh(f, 0, f.p[1] + 1, m));
    if (zug?.teil === 'fuss') r = versuche(S, roh(f, zug.war.w, zug.war.h - zug.fuss.p[1] + f.p[1], ohne(m)), o, Lf);
    else if (!zug || !zug.an) {
      // nur ein Klick: eine schöne Treppe zur Seite mit mehr Platz
      const w = f.r ? [f.r] : zug?.seite ? [zug.seite] : [1, -1],
        l = w.map((q) => versuche(S, roh(f, q * 4.4, f.p[1] + 2.75, m), { ...o, w: {} }, Lf));
      r = l.filter((q) => q.z).sort((a, b) => b.z.h + Math.abs(b.z.w) * 0.3 - a.z.h - Math.abs(a.z.w) * 0.3)[0] || l[0];
      if (r.z && zug) zug.seite = Math.sign(r.z.w);
    } else {
      const M = {};
      if (!zug.L || zug.Lk !== S.key) (zug.L = linie(S, roh(f, 0, f.p[1] + 1, m))), (zug.Lk = S.key);
      const L = f.r ? zug.L.filter((a) => a.s * f.r > 0) : zug.L;
      if (!L.length) r = { nein: 'wand' };
      else {
        const q = ziel(e, f, L, zug.s);
        zug.s = q.s;
        if (Math.abs(q.s) < 1.35) r = { nein: 'kurz' };
        else {
          // zieht man nur zur Seite, steigt sie von selbst angenehm an
          if (q.h < f.p[1] + 0.9) q.h = f.p[1] + clamp((Math.abs(q.s) - 0.6) * 0.62, 0.8, 2.75);
          plan(S, roh(f, q.s, q.h, m), M);
          const x = rasten(S, f, L, q, M);
          r = versuche(S, { ...roh(f, x.w, x.h, ohne(m)), ...(x.o ? { o: 1 } : {}) }, o, () => L);
        }
      }
    }
    if (r.z && f.von) {
      r.von = f.von;
      r.z.x = 2;
    }
    stell(r, e);
    zuletzt = performance.now();
    D.zugVor.ms = zuletzt - t0;
    kosten = kosten * 0.6 + (zuletzt - t0) * 0.4;
  }
  const ohne = ({ o, u, x, w, h, p, n, ...z }) => (void [o, u, x, w, h, p, n], z);
  // Vorschau hinstellen oder wegnehmen
  function stell(r, e) {
    if (!r?.z) {
      if (vor?.mesh) entlasse(vor.mesh);
      vor = { nein: r?.nein || '' };
      if (zug?.war) zeig(zug.war, true);
      vor.nein ? c.inp.dim(WARUM[vor.nein], e) : c.inp.dim(null);
      return;
    }
    c.inp.dim(null);
    const key = JSON.stringify(r.z);
    if (vor?.key === key) return;
    const g = baue(d.szene(), TEIL.get(K), r.z, r.s, r.s.f, true),
      m = new T.Mesh(g.geometry(), W.mat);
    if (vor?.mesh) entlasse(vor.mesh);
    m.castShadow = m.receiveShadow = true;
    m.userData.bau = true; // lod.js soll sich nicht darum kümmern
    W.s.add(m);
    if (zug?.war) zeig(zug.war, false);
    vor = { ...r, mesh: m, key };
  }
  const zeig = (z, an) => {
    const e = d.eintrag(z);
    if (e?.mesh) e.mesh.visible = an;
    for (const [a] of e?.anim || []) a.visible = an;
  };
  function weg() {
    if (vor?.mesh) entlasse(vor.mesh);
    if (zug?.war) zeig(zug.war, true);
    vor = null;
    letzt = '';
  }
  D.zugVor = { get z() { return vor?.z; }, get nein() { return vor?.nein; }, ms: 0 }; // für Prüfungen
  function setze(e) {
    zeige(e, true);
    const { z, s, von } = vor || {},
      war = zug?.war;
    if (!z) {
      if (vor?.nein) snd.clack(1, 0.5);
      return false;
    }
    const it = D.it;
    if (it.zu?.some((o) => o !== war && o.k === K && doppelt(o, z) && Math.abs(o.w - z.w) < 0.5)) return snd.clack(1, 0.5), false; // steht schon da
    for (const [k, w] of [['g', 1], ['v', 0]]) if (z[k] === w) delete z[k];
    c.mark();
    let l = war ? it.zu.map((o) => (o === war ? z : o)) : [...(it.zu || []), z];
    if (von) l = l.map((o) => (o === von ? { ...o, x: (o.x | 0) | 1 } : o)); // dort geht es weiter: kein Geländer am Ende
    it.zu = l;
    zug = null;
    weg();
    ruht = [e.clientX, e.clientY];
    W.zu.sofort(it);
    const q = d.eintrag(z);
    staub(s);
    snd.clack(war ? 3 : 5, 0.9);
    if (!war) snd.perle(523.3 * 2 ** ([0, 2, 4, 7, 9][l.length % 5] / 12));
    c.save();
    if (war) D.sel = q ? z : null;
    else d.neu();
    c.selUI();
    return true;
  }
  const staub = (s) => {
    const F = d.szene().F,
      R = Math.random;
    for (const t of s.plan.T) {
      const p = F.p(t.aus[0][0], t.y, t.aus[0][1]),
        n = hin(F, [t.n0[0], 0, t.n0[1]]);
      c.life.fx.put(0, p[0], p[1] - R() * 0.3, p[2], n[0] * 0.4, 0.15 + R() * 0.3, n[2] * 0.4, 0.6 + R() * 0.4, 0.2 + R() * 0.16, [0.82, 0.76, 0.64], 0, 0.45);
    }
  };
  // ---------- Zeiger ----------
  D.druck = (e, touch) => {
    if (d.teil()?.k === K) {
      const f = fussBei(e);
      if (!f) return touch ? { kind: 'zutat', tz: 1, leer: 1 } : alt.druck(e, false);
      zug = { fuss: f, s: 0, x: e.clientX, y: e.clientY };
      return { kind: 'zutat', tz: 1, dead: touch ? 12 : 7, touch };
    }
    const a = alt.druck(e, touch);
    if (a?.z?.k === K) a.tz = 1;
    return a;
  };
  D.zieh = (e, a) => {
    if (!a.tz) return alt.zieh(e, a);
    if (a.leer || a.on) return;
    const [x, y] = a.z ? [a.x, a.y] : [zug.x, zug.y];
    if (hyp(e.clientX - x, e.clientY - y) < a.dead) return;
    a.on = true;
    if (!a.z) return void (zug.an = true);
    // eine Treppe, die schon steht: oben gefasst zieht man ihr Ende, sonst wandert sie ganz
    const s = d.eintrag(a.z)?.s,
      h = W.zu.treffer(c.inp.aim({ clientX: a.x, clientY: a.y }));
    d.waehle(null);
    if (!s) return void (a.leer = 1);
    const F = d.szene().F,
      t = s.plan.T,
      q = h ? lokal(F, h.p.x, h.p.z) : t.at(-1).in[0],
      nr = t.reduce((b, e, i) => ((k) => (k < b[0] ? [k, i] : b))(hyp(e.aus[0][0] - q[0], e.aus[0][1] - q[1]) + (h ? Math.abs(h.p.y - F.y - e.y) * 0.5 : 0)), [1e9, 0])[1],
      z = a.z,
      p = [z.p[0], s.plan.y0, z.p[2]];
    zug = { war: z, teil: nr > t.length * 0.45 ? 'ende' : 'fuss', an: true, s: z.w, fuss: { p, n: ((n) => [n[0], n[2]])(z.n), ...(z.u ? { u: 1 } : {}) } };
  };
  D.los = (e, a) => {
    if (!a.tz) return alt.los(e, a);
    c.inp.dim(null);
    if (a.leer) return weg();
    if (a.z && !a.on) return alt.los(e, a);
    const war = zug?.war;
    if (!setze(e)) {
      zug && (zug.teil = null);
      weg();
      zug = null;
      if (war) d.waehle(war);
    }
    if (a.touch) weg();
  };
  D.tipp = (e) => {
    if (!aktiv()) return alt.tipp(e);
    // neben das Gebäude geklickt
    if (vor?.nein) snd.clack(1, 0.5);
  };
  D.ab = () => {
    weg();
    zug = null;
    alt.ab();
  };
  D.nach = () => {
    weg();
    zug = null;
    alt.nach();
  };
  D.close = () => {
    weg();
    zug = null;
    alt.close();
  };
  D.nimm = (t, z) => {
    weg();
    zug = null;
    alt.nimm(t, z);
  };
  D.tick = (dt, once) => {
    alt.tick(dt, once);
    if (once || !D.on || !aktiv() || vor || c.inp.act) return;
    const S = d.szene(),
      [x, z] = D.mitte;
    if (S.K.length) vortasten(S, lokal(S.F, x, z));
  };
  D.passt = () => (aktiv() ? !!vor?.z && K : alt.passt());
  D.male = (ov) => {
    if (!aktiv()) {
      if (vor) weg();
      gesagt = false;
      return alt.male(ov);
    }
    if (!gesagt && !zug) {
      gesagt = true;
      c.hint(document.body.classList.contains('touch') ? 'Drück unten an die Wand und zieh die Treppe mit dem Finger hinauf, auch um die Ecke.' : 'Drück unten an die Wand und zieh die Treppe hinauf, auch um die Ecke. Mit Q und E drehst du dabei die Ansicht.', 7000);
    }
    const e = c.inp.ptr,
      a = c.inp.act;
    if (ruht && e && (zug || hyp(e.clientX - ruht[0], e.clientY - ruht[1]) > 14)) ruht = null;
    if (e && !ruht && (a?.tz ? !a.leer : !a && e.pointerType !== 'touch')) zeige(e);
    else if (vor && !a) weg();
    return vor?.nein ? 'not-allowed' : 'copy';
  };
}
