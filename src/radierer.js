// Der Radierer: ein weicher runder Fleck unter der Maus. Er zeigt vorher, was weg wäre, und reibt es dann weg.
// Ein Klick nimmt genau das Markierte. Ziehen reibt: Kleines geht sofort, Großes erst nach kurzem Reiben oder Halten.
// Von Wegen und Mauern geht nur das Stück unter dem Fleck, mit Umschalt das Ganze.
// Ein Zug ist ein Schritt für Rückgängig: input.js ruft mark() vor druck() und revert() nach abbruch(), los() sichert.
import * as T from '../vendor/three.webgpu.js';
import { entlasse } from './geo.js';
import { WL } from './shade.js';
import { reibMat, fleckMat, FLECK, fleckNetz } from './radierer-shade.js';
import { LAND } from './land.js';
import { TEILE, FREI } from './extra.js';
import { segD } from './fort-plan.js';
import { teile } from './radierer-linie.js';
import { txt } from './sprache.js';
import { FOOT, KLEIN, clamp, half, hyp, inside, lerp, sample, TAU } from './util.js';
const RN = Math.random,
  M0 = new T.Matrix4(),
  M1 = new T.Matrix4(),
  V = new T.Vector3(),
  KREIDE = [0.93, 0.86, 0.74],
  boden = (it) => LAND[it.t] || it.t === 'platz';
// ---------- Linien ----------
// Weg oder Mauer, aus der sich ein Stück radieren lässt. Verziertes und Brücken mit Häusern hängen am Ganzen
export const teilbar = (it) => (it.t === 'path' || it.t === 'wall') && it.pts?.length > 1 && !it.ba && !it.zu?.length && !it.um;
// Sekunden Reiben, bis etwas nachgibt
export const zaeh = (it, stk) => {
  if (stk) return stk.br ? 0.35 : 0;
  if (it.t === 'tree' || it.t === 'flower' || it.t === 'deco' || KLEIN[it.t] === 1) return 0;
  if (TEILE[it.t]) return 1.2;
  if (it.pts || FREI[it.t]) return 0.3;
  if (KLEIN[it.t] || it.t === 'field') return 0.2;
  const [a, b] = half(it);
  return clamp(0.4 + (a * b * 4) / 120, 0.45, 0.9);
};
export function radierer(c) {
  const { W, ter, cam, view, scene, life, snd, size, R } = c,
    fx = life.fx,
    ruhig = matchMedia('(prefers-reduced-motion: reduce)'),
    marken = new Map(), // Nummer -> Markierung
    geht = [], // was gerade zerfällt
    frei = [], // unbenutzte Schraffuren und Umrisse
    vorrat = [],
    mat = reibMat(),
    fleck = new T.Mesh(fleckNetz(), fleckMat()),
    tafel = document.createElement('div'),
    linien = new WeakMap(), // Punkte einer Mauer -> Stellen auf ihr
    F = { x: 0, z: 0, hoch: null, da: 0, druck: 0, vx: 0, vz: 0, px: null, pz: null }; // Ort und Verformung des Flecks
  let griff = { t: 0, k: '', it: null, y: null },
    rast = null, // hier wurde gerade geklickt: was dahinter steht, wird nicht gleich markiert, sonst trifft es ein Doppelklick
    synT = 0,
    tonT = 0,
    krT = 0,
    lauf = 0,
    gesagt = false,
    probe = null,
    vorlage = null,
    ov = null;
  fleck.frustumCulled = false;
  fleck.renderOrder = 9;
  fleck.raycast = () => {};
  scene.add(fleck);
  tafel.id = 'radn';
  tafel.setAttribute('aria-hidden', 'true');
  document.body.append(tafel);
  const ruht = (e) => rast && performance.now() - rast[2] < 450 && hyp(e.clientX - rast[0], e.clientY - rast[1]) < 8;
  const an = () => c.tool.id === 'weg-damit' && !c.photo.on && !c.detail.on,
    r = () => size['weg-damit'],
    y0 = (x, z) => Math.max(ter.h(x, z), WL);
  // ---------- Was liegt unter dem Fleck? ----------
  const stellen = (it) => {
    if (it.t === 'path') return W.paths.find((p) => p.id === it.id)?.pts || [];
    let l = linien.get(it.pts);
    if (!l) linien.set(it.pts, (l = sample(it.pts, 0.5)));
    return l;
  };
  // Das Stück einer Linie unter dem Fleck, der von a nach b gewandert ist. Brücken gehen im Ganzen. eng: nur, wenn der Fleck die Mitte trifft
  const stueck = (it, a, b, eng) => {
    const w = (it.t === 'path' ? it.w : it.th || 0.6) / 2,
      R0 = r();
    if (!it.pts.some((p, i) => i && segD(it.pts[i - 1], p, b.x, b.z) < R0 + w + 14)) return null; // weit weg
    const l = stellen(it);
    let d = 1e9;
    for (const q of l) d = Math.min(d, segD([a.x, a.z], [b.x, b.z], q.x, q.z));
    if (d > Math.max(R0 * 0.75, eng ? 0 : w + 0.15)) return null;
    const R1 = hyp(Math.max(R0, 0.8), Math.min(d, w)),
      drin = l.map((q) => segD([a.x, a.z], [b.x, b.z], q.x, q.z) < R1);
    let br = false;
    for (const [u, v] of l.br || [])
      if (drin.slice(u, v + 1).some(Boolean)) {
        drin.fill(true, u, v + 1);
        br = true;
      }
    const p = l.filter((_, i) => drin[i]);
    if (!p.length) return null;
    // Kreis um das Stück für die Schraffur
    const m = p[p.length >> 1],
      cx = br ? (Math.min(...p.map((q) => q.x)) + Math.max(...p.map((q) => q.x))) / 2 : lerp(m.x, b.x, 0.5),
      // ein Weg endet rund: damit die Lücke so breit wird wie die Markierung, hört seine Linie früher auf
      kappe = it.t === 'path' ? w + 0.2 : 0,
      cz = br ? (Math.min(...p.map((q) => q.z)) + Math.max(...p.map((q) => q.z))) / 2 : lerp(m.z, b.z, 0.5);
    return { br, p, w, weg: (q) => segD([a.x, a.z], [b.x, b.z], q.x, q.z) < R1 + kappe || (br && p.some((o) => hyp(o.x - q.x, o.z - q.z) < 0.6)), k: [cx, cz, br ? Math.max(...p.map((q) => hyp(q.x - cx, q.z - cz))) + w : R1 + 0.2] };
  };
  // Mitte des Flecks: auf dem Dach, wenn dort eins ist, sonst am Boden
  const mitte = (e) => {
    const g = c.inp.ground(e);
    if (griff.y !== null) {
      const { origin: o, direction: d } = c.inp.aim(e).ray,
        t = (griff.y - o.y) / d.y;
      if (t > 0 && t < 900) {
        const x = o.x + d.x * t,
          z = o.z + d.z * t;
        if (!g || t < hyp(g.x - o.x, g.z - o.z, y0(g.x, g.z) - o.y)) return { x, z, hoch: griff.y - y0(x, z) > 0.5 ? griff.y : null };
      }
    }
    return g && !g.out ? { x: g.x, z: g.z, hoch: null } : null;
  };
  // Der Strahl gegen alle Bauten ist das Teuerste, darum höchstens alle 60 ms und nur, wenn sich etwas bewegt hat
  const fasse = (e, jetzt, zug) => {
    const k = [e.clientX, e.clientY, view.x.toFixed(2), view.z.toFixed(2), view.d.toFixed(1), view.a.toFixed(3), view.e.toFixed(3), W.items.length].join(),
      t = performance.now();
    if (!jetzt && (k === griff.k || t - griff.t < (zug ? 45 : 60))) return;
    const ray = c.inp.aim(e),
      h = W.pick(ray),
      y = h ? ray.ray.origin.y + ray.ray.direction.y * h.d : null;
    griff = { t, k, it: h?.it || null, y };
    if (h) return;
    const g = c.inp.ground(e);
    if (!g || g.out) return;
    griff.it = W.items.find((i) => i.t === 'flower' && hyp(i.x - g.x, i.z - g.z) < i.r * 0.6) || null;
    if (!griff.it && !zug) griff.land = c.inp.pickLand(e, true);
  };
  // alles unter dem Fleck: Ding -> Stück oder null fürs Ganze
  const unter = (e, m, ganz, zug) => {
    const o = new Map(),
      p = griff.it && W.get(griff.it.id) === griff.it ? griff.it : null,
      R0 = r();
    if (p && !(boden(p) && zug)) {
      const s = teilbar(p) && !ganz && stueck(p, m, m);
      if (!teilbar(p) || ganz) o.set(p, null);
      else if (s) o.set(p, s);
    }
    for (const it of W.items) {
      if (o.has(it) || boden(it) || TEILE[it.t]) continue;
      if (it.pts) {
        if (!teilbar(it)) continue;
        const s = stueck(it, m, m, !!p);
        if (s) o.set(it, ganz ? null : s);
      } else if (it.x !== undefined && (hyp(it.x - m.x, it.z - m.z) < R0 || (!p && FOOT[it.t] && inside(it, m.x, m.z)))) o.set(it, null);
    }
    if (!o.size && !zug && griff.land && W.get(griff.land.id)) o.set(griff.land, null);
    return o;
  };
  // Modelle eines Dings: Teile, Räder, Anbauten der Stadtmauer
  const bauten = (it) => {
    const l = [];
    if (TEILE[it.t]) for (const v of W.virt.values()) v.of === it.id && l.push(v.id);
    else l.push(it.id);
    if (FOOT[it.t]) for (const v of W.virt.values()) v.hid === it.id && l.push(v.id);
    return l.map((id) => [id, W.M.get(id)]).filter((q) => q[1]);
  };
  const netze = (n) => [n.mesh, n.ex, ...n.anim.map((a) => a[0])].filter(Boolean);
  // ---------- Markieren ----------
  const NS = 'http://www.w3.org/2000/svg';
  const umriss = () => {
    let u = vorrat.pop();
    if (!u) {
      if (!vorlage) {
        vorlage = document.createElementNS(NS, 'defs');
        vorlage.innerHTML = '<pattern id="radschraff" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#fff1d81c"/><rect width="7" height="12" fill="#fff1d870"/><rect x="8.600" width="2.200" height="12" fill="#a8301cb0"/></pattern>';
        ov.svg.append(vorlage);
      }
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'rad');
      g.innerHTML = '<path class="f"/><path class="u"/><path class="o"/>';
      ov.svg.append(g);
      u = { g, k: ov.dazu({ setAttribute: (a, d) => [...g.children].forEach((e) => e.setAttribute(a, d)) }) };
    }
    u.g.style.display = '';
    return u;
  };
  const markiere = (it, s) => {
    let m = marken.get(it.id);
    if (!m) marken.set(it.id, (m = { it, stark: 0, fort: 0, L: [], ziel: true, u: marken.size < 48 ? umriss() : null, reg: new T.Vector4(0, 0, 0, 0) }));
    m.it = it;
    m.s = s;
    m.ziel = true;
    if (s) m.reg.set(...s.k, 1);
    else m.reg.w = 0;
    return m;
  };
  const schraffur = (quelle, m) => {
    const e = frei.pop() || new T.Mesh(quelle.geometry, mat);
    e.geometry = quelle.geometry;
    e.matrixAutoUpdate = false;
    e.renderOrder = 4;
    e.frustumCulled = false;
    e.raycast = () => {};
    e.userData = { rad: m, quelle };
    scene.add(e);
    return e;
  };
  const ablegen = (e) => {
    e.removeFromParent();
    e.userData = { rad: null };
    if (frei.length >= 60) return entlasse(e, true);
    e.geometry = probe.geometry;
    frei.push(e);
  };
  const loesche = (id, m) => {
    m.L.forEach(ablegen);
    if (m.u) {
      m.u.g.style.display = 'none';
      vorrat.push(m.u);
    }
    marken.delete(id);
  };
  // Stimmen die Schraffuren noch mit den Modellen überein? Baustellen und Aufploppendes haben noch keine feste Form
  const angleichen = (m) => {
    const q = m.tot ? m.tot.netze : bauten(m.it).flatMap(([, n]) => (n.roh ? [] : netze(n))).filter((o) => o.material === W.mat && o.geometry.attributes.aP);
    if (m.L.length !== q.length || m.L.some((e, i) => e.userData.quelle !== q[i] || e.geometry !== q[i].geometry)) {
      m.L.forEach(ablegen);
      m.L = q.map((o) => schraffur(o, m));
    }
    V.set(m.it.x ?? m.reg.x, 0, m.it.z ?? m.reg.y);
    V.y = y0(V.x, V.z);
    V.project(cam);
    m.ax = V.x * innerWidth * 0.5;
    m.ay = V.y * innerHeight * 0.5;
    for (const e of m.L) {
      e.matrix.copy(e.userData.quelle.matrixWorld);
      e.matrixWorldNeedsUpdate = true;
      e.visible = m.stark > 0.01;
    }
  };
  // ---------- Verformen ----------
  // Stauchen um den Fuß: k Höhe, b Breite, s Schräge
  const presse = (it, l, k, b, s) => {
    const x = it.x ?? l.mx,
      z = it.z ?? l.mz,
      y = y0(x, z);
    M1.set(b, s, 0, x - b * x - s * y, 0, k, 0, y - k * y, 0, 0, b, z - b * z, 0, 0, 0, 1);
    for (const o of l.netze) {
      if (!o.userData.fest) {
        o.updateMatrix();
        o.userData.fest = { m: o.matrix.clone(), y: o.position.y };
        o.matrixAutoUpdate = false;
        o.position.y += 1e-4; // weit.js zeichnet nur Ruhendes gemeinsam
      }
      o.matrix.multiplyMatrices(M1, o.userData.fest.m);
      o.matrixWorldNeedsUpdate = true;
    }
  };
  const loslassen = (netze) => {
    for (const o of netze)
      if (o.userData.fest) {
        o.matrix.copy(o.userData.fest.m);
        o.position.y = o.userData.fest.y;
        o.matrixAutoUpdate = o.matrixWorldNeedsUpdate = true;
        delete o.userData.fest;
      }
  };
  // ---------- Krümel ----------
  // Krümel aus dem Modell selbst, darum in seinen Farben. um: nur um diese Stelle
  const kruemel = (it, N, n, um) => {
    const L = N.filter((o) => o.geometry.attributes.color && o.geometry.attributes.position.count > 3);
    if (!L.length) return;
    const art = fx.stuff(it)[0];
    for (let i = 0; i < n; i++) {
      const o = L[i % L.length],
        A = o.geometry.attributes,
        k = (RN() * A.position.count) | 0;
      V.fromBufferAttribute(A.position, k).applyMatrix4(o.matrixWorld);
      if (um) V.set(um.x + (RN() - 0.5) * r(), um.hoch ?? y0(um.x, um.z) + 0.2, um.z + (RN() - 0.5) * r());
      const w = RN() * TAU,
        v = 0.4 + RN() * 0.9,
        holz = art === 2 || (art !== 5 && RN() < 0.35);
      fx.put(art === 3 && RN() < 0.6 ? 3 : art === 5 ? 5 : holz ? 2 : 1, V.x, V.y + 0.05, V.z, Math.cos(w) * v, 0.8 + RN() * 1.3, Math.sin(w) * v, 0.9 + RN() * 0.9, (holz ? 0.1 : 0.075) * (0.6 + RN() * 0.9), [A.color.getX(k), A.color.getY(k), A.color.getZ(k)], RN() * 0.12);
    }
  };
  const wolke = (it, warte) => {
    const R1 = fx.rim(it, 0.7);
    for (const [x, z, nx, nz] of R1) if (RN() < 16 / R1.length) fx.dust(x, z, nx, nz, 0.42, warte + RN() * 0.1, undefined, 0.42);
  };
  // ---------- Weg damit ----------
  const weg = (it, s, m, warte = 0) => {
    const nr = W.items.indexOf(it);
    if (nr < 0) return false;
    fx.plants?.delete(it.id); // sonst staubt es doppelt
    fx.seen.delete(it.id);
    // ab jetzt eigenständig: unter der Nummer kann schon der Rest der Linie markiert werden
    const mk = markiere(it, s);
    mk.fort = 1;
    mk.stark = Math.max(mk.stark, 0.6);
    marken.delete(it.id);
    marken.set('weg' + lauf++, mk);
    if (s) {
      const l = teile(it.pts, s.weg);
      mk.rest = true;
      if (!l) return false;
      W.items.splice(nr, 1, ...l.map((pts, i) => ({ ...structuredClone(it), id: i ? W.id++ : it.id, pts })));
      for (let i = 0; i < Math.min(16, 3 + s.p.length * 1.5); i++) {
        const q = s.p[(RN() * s.p.length) | 0],
          e = (RN() * 2 - 1) * s.w;
        fx.bit(it, q.x - q.tz * e, (q.y ?? y0(q.x, q.z)) + 0.1 + RN() * (it.h || 0) * 0.7, q.z + q.tx * e, q.tz * 0.3, q.tx * 0.3, RN() * 0.06);
        if (i % 3 === 0) fx.dust(q.x, q.z, RN() - 0.5, RN() - 0.5, 0.3, 0, undefined, 0.3);
      }
    } else {
      W.del(it);
      const B = bauten(it);
      if (it.t === 'tree') W.nat.faellt(it, W.now + warte, ruhig.matches ? 0.12 : 0.3);
      const N = B.flatMap(([, n]) => netze(n));
      if (N.length) {
        const b = N.reduce((b, o) => b.expandByObject(o), new T.Box3()),
          g = { it, B, netze: N, t: -warte, T: ruhig.matches ? 0.14 : clamp(0.24 + zaeh(it) * 0.16, 0.24, 0.42), mx: (b.min.x + b.max.x) / 2, mz: (b.min.z + b.max.z) / 2 };
        for (const [id] of B) {
          W.M.delete(id);
          W.sites.delete(id);
        }
        W.queue = W.queue.filter((q) => !B.some(([id]) => id === q.it.id));
        W.dirty = true;
        mk.tot = g;
        geht.push(g);
        kruemel(it, N, clamp(8 + zaeh(it) * 45, 8, 46));
        if (it.pts || it.x !== undefined) wolke(it, warte + g.T * 0.6);
      } else {
        mk.rest = true;
        if (it.t === 'tree' && it.k !== 'fels') fx.leaves(it, 14);
        else if (it.t === 'flower') fx.plant(it);
        else if (it.t === 'tree') for (let i = 0; i < 9; i++) fx.bit({ t: 'ruin' }, it.x, y0(it.x, it.z) + 0.3, it.z, RN() - 0.5, RN() - 0.5, warte);
      }
    }
    const p = s ? s.p[s.p.length >> 1] : it.pts && it.t !== 'sea' ? { x: it.pts[0][0], z: it.pts[0][1] } : it.x !== undefined ? it : m;
    snd.weg?.(p?.x ?? view.x, p?.z ?? view.z, boden(it) ? 'boden' : { 2: 'holz', 3: 'stroh', 5: 'laub' }[it.t === 'tree' ? (it.k === 'fels' ? 1 : 5) : it.t === 'flower' ? 5 : fx.stuff(it)[0]] || 'stein', clamp(s ? 0.15 : zaeh(it) + 0.1), warte);
    griff.k = '';
    griff.it = null;
    return true;
  };
  const abgleich = (a, ms) => {
    a.offen = false;
    synT = ms;
    W.sync();
  };
  // ---------- Hand ----------
  const D = {
    // Drücken: von jetzt an gilt, was markiert war
    druck(e, a) {
      fasse(e, true);
      const m = mitte(e);
      Object.assign(a, { e, x: e.clientX, y: e.clientY, spur: [], m, n: 0, max: 0, bewegt: false, ganz: e.shiftKey, wahl: m && !ruht(e) ? unter(e, m, e.shiftKey) : new Map() });
      F.druck = Math.max(F.druck, 0.6);
    },
    zieh(e, a) {
      if (!a.bewegt && hyp(e.clientX - a.x, e.clientY - a.y) > (e.pointerType === 'touch' ? 10 : 6)) a.bewegt = true;
      a.ganz = e.shiftKey;
      if (e !== a.spur.at(-1)) a.spur.push(e);
      a.e = e;
    },
    los(e, a) {
      if (!a.bewegt) {
        const m = a.m || { x: 0, z: 0 },
          l = [...a.wahl].filter(([it]) => W.get(it.id) === it);
        // von der Mitte nach außen, kurz nacheinander
        for (const [it, s] of l) if (weg(it, s, m, it.x === undefined || boden(it) ? 0 : Math.min(0.22, (hyp(it.x - m.x, it.z - m.z) / Math.max(3, r())) * 0.16))) a.n++, (a.offen = true);
      } else if (!a.n && a.max > 0.12 && !gesagt) {
        gesagt = true;
        c.hint('Große Bauten gehen erst nach kurzem Reiben. Ein einfacher Klick nimmt sie sofort weg.');
      }
      for (const k of marken.values()) if (!k.tot && !k.rest) k.fort = 0;
      if (!a.bewegt && a.n) rast = [e.clientX, e.clientY, performance.now()];
      if (a.offen) abgleich(a, performance.now());
      c.save();
    },
    // Esc: alles zurück, danach ruft input.js revert()
    abbruch() {
      for (const g of geht.splice(0)) fertig(g);
      for (const [id, m] of marken) loesche(id, m);
      W.nat.stehen();
      griff.k = '';
      griff.it = null;
    },
    // Fleckgröße mit dem Rad, solange gedrückt ist
    rad(d) {
      size['weg-damit'] = clamp(r() + d * 0.5, 0.5, 8);
      const s = document.querySelector('#size');
      if (s) s.value = r();
    },
    marken,
    geht,
    fleck,
    F,
    // nicht im Wasser spiegeln
    get dinge() {
      return [fleck, ...[...marken.values()].flatMap((m) => m.L)];
    },
    tick,
    male,
  };
  const fertig = (g) => {
    for (const [, n] of g.B) W.drop(n);
    for (const [id, m] of marken) if (m.tot === g) loesche(id, m);
  };
  // Reiben: was jetzt unter dem Fleck liegt und alles, worüber er seit dem letzten Bild gewandert ist
  function reibe(a, m, ziele, dt, ms) {
    const alt = a.m || m,
      weit = hyp(m.x - alt.x, m.z - alt.z),
      darf = (it) => a.bewegt || a.wahl.has(it),
      w = (it, s) => {
        if (!weg(it, s, m)) return;
        a.n++;
        a.offen = true;
      };
    if (a.bewegt && (weit > 0.05 || a.spur.length > 1)) {
      // überstrichenes Kleines, auch bei schneller Hand
      const R0 = r();
      for (const it of [...W.items]) {
        if (boden(it) || TEILE[it.t]) continue;
        if (it.pts) {
          if (ziele.has(it) || !teilbar(it) || a.ganz) continue;
          const s = stueck(it, alt, m, true);
          if (s && !zaeh(it, s)) w(it, s);
        } else if (!zaeh(it) && it.x !== undefined && segD([alt.x, alt.z], [m.x, m.z], it.x, it.z) < R0) w(it, null);
      }
      // Kronen, über die die Maus fuhr, auch wenn ihr Fuß woanders steht
      for (const e of a.spur.slice(-5)) {
        const t = W.baum(c.inp.aim(e));
        if (t && (!griff.it || griff.it.t === 'tree' || griff.y === null)) W.get(t.id) && w(W.get(t.id), null);
      }
    }
    let p = 0;
    for (const [it, s] of ziele) {
      if (!darf(it) || W.get(it.id) !== it) continue;
      const z = zaeh(it, s);
      if (!z) {
        // was bewegt überstrichen wird, reißt keine Lücke zwischen zwei Bildern
        w(it, s && a.bewegt && !s.br ? stueck(it, alt, m) || s : s);
        continue;
      }
      const k = markiere(it, s);
      k.fort = Math.min(1, k.fort + (dt * (weit > 0.02 ? 1.6 : 1)) / z);
      k.reibt = ms;
      p = Math.max(p, k.fort);
      a.max = Math.max(a.max, k.fort);
      if (k.fort >= 1) w(it, s);
      else if (ms > krT) {
        krT = ms + 70;
        kruemel(it, bauten(it).flatMap(([, n]) => netze(n)), 2, m);
      }
    }
    // Reibgeräusch und Radierkrümel
    if (ms > tonT && (weit > 0.03 || p > 0)) {
      tonT = ms + 85 + RN() * 60;
      snd.reibt?.(m.x, m.z, clamp(weit * 2.2 + p * 0.8, 0.25, 1));
      const y = m.hoch ?? y0(m.x, m.z);
      for (let i = 0; i < 2; i++) {
        const w = RN() * TAU;
        fx.put(1, m.x + Math.cos(w) * r() * 0.7, y + 0.1, m.z + Math.sin(w) * r() * 0.7, Math.cos(w) * 0.5, 0.7 + RN() * 0.5, Math.sin(w) * 0.5, 0.9, 0.05, KREIDE);
      }
    }
    a.m = m;
    a.spur.length = 0;
    return p;
  }
  function tick(ms, dt, still) {
    // Beim Laden einmal unsichtbar mitzeichnen, sonst ruckelt der erste Griff zum Radierer
    if (!probe) {
      if (!W.steine) return;
      probe = new T.Mesh(W.steine[0].geometry, mat);
      probe.frustumCulled = false;
      probe.raycast = () => {};
      probe.userData.rad = null;
      scene.add(probe);
    }
    probe.visible = fx.vor;
    const a = c.inp.act?.kind === 'del' ? c.inp.act : null,
      e = a ? a.e : c.inp.ptr,
      wach = !still && an() && e && (a || (!c.inp.act && !c.inp.hd));
    let m = null,
      fort = 0;
    for (const k of marken.values()) k.ziel = false;
    if (wach) {
      fasse(e, false, !!a);
      m = mitte(e);
      if (m) {
        let l = unter(e, m, a ? a.ganz : c.inp.keys.has('shift'), a?.bewegt);
        if (a && !a.bewegt) l = new Map([...a.wahl].filter(([it]) => W.get(it.id) === it));
        else if (!a && ruht(e)) l = new Map();
        for (const [it, s] of l) markiere(it, s);
        if (a) fort = reibe(a, m, l, dt, ms);
        benenne(l, e);
      }
      if (a?.offen && ms - synT > 140) abgleich(a, ms);
    }
    if (!m) benenne(null);
    // Markierungen kommen und gehen weich
    for (const [id, k] of marken) {
      if (k.rest) k.stark -= dt * 5;
      else if (k.tot) k.stark = Math.min(1, k.stark + dt * 14);
      else {
        k.stark = clamp(k.stark + (k.ziel ? dt * 9 : -dt * 6));
        // angerieben und losgelassen: es erholt sich
        if (k.fort && k.reibt !== ms) k.fort = Math.max(0, k.fort - dt * 2.2);
        const N = bauten(k.it).flatMap(([, n]) => netze(n));
        if (k.fort > 0 && !k.s && !ruhig.matches && !k.it.pts) presse(k.it, { netze: N, mx: 0, mz: 0 }, 1 - 0.07 * k.fort, 1 + 0.018 * k.fort, Math.sin(ms * 0.045) * 0.012 * k.fort);
        else loslassen(N);
      }
      if (k.stark <= 0) loesche(id, k);
      else angleichen(k);
    }
    // was zerfällt, sackt mit einem Reiben zusammen
    for (let i = geht.length - 1; i >= 0; i--) {
      const g = geht[i];
      g.t += dt;
      const u = clamp(g.t / g.T);
      if (!ruhig.matches && g.t > 0) {
        const q = u < 0.25 ? 0.12 * (u / 0.25) : 0.12 + 0.86 * ((u - 0.25) / 0.75) ** 2;
        presse(g.it, g, 1 - q, 1 + 0.05 * Math.sin(u * Math.PI), Math.sin(u * 15) * 0.05 * (1 - u));
      }
      if (u >= 1) {
        geht.splice(i, 1);
        fertig(g);
      }
    }
    // Der Fleck: weich in Druck und Zug
    F.da = clamp(F.da + (m ? dt * 9 : -dt * 9));
    F.druck = lerp(F.druck, a ? 1 : 0, 1 - Math.exp(-dt * 16));
    if (m) {
      const vx = F.px === null ? 0 : (m.x - F.px) / Math.max(dt, 0.004),
        vz = F.px === null ? 0 : (m.z - F.pz) / Math.max(dt, 0.004),
        q = 1 - Math.exp(-dt * 14);
      F.vx = lerp(F.vx, vx, q);
      F.vz = lerp(F.vz, vz, q);
      Object.assign(F, { x: m.x, z: m.z, px: m.x, pz: m.z, hoch: m.hoch });
    } else F.px = null;
    fleck.visible = F.da > 0.01 || fx.vor;
    if (fleck.visible) {
      const v = hyp(F.vx, F.vz),
        s = ruhig.matches ? 0 : Math.min(0.24, v / (60 * Math.max(1, r()))) * (0.35 + 0.65 * F.druck);
      FLECK.uOrt.value.set(F.x, F.z, r() * (1 - 0.07 * F.druck), F.hoch ?? -99);
      FLECK.uZug.value.set(v ? F.vx / v : 1, v ? F.vz / v : 0, s, view.a);
      FLECK.uWie.value.set(F.da, F.druck, fort, ms / 1000);
    }
    FLECK.uPx.value = R.domElement.height / innerHeight;
  }
  // ---------- Schild und Umrisse ----------
  let text = '';
  function benenne(l, e) {
    const n = l?.size || 0;
    if (n) {
      const [it, s] = l.entries().next().value,
        q = n > 1 ? txt('{n} Dinge', { n }) : s?.br ? txt('Brücke') : s ? txt('{name}, ein Stück', { name: txt(c.titel(it)) }) : txt(c.titel(it));
      if (q !== text) tafel.textContent = text = q;
      const o = e.pointerType === 'touch' ? 92 : 52;
      tafel.style.transform = `translate(${clamp(e.clientX, 80, innerWidth - 80).toFixed(1)}px,${Math.max(8, e.clientY - o).toFixed(1)}px) translateX(-50%)`;
    }
    tafel.classList.toggle('an', !!n);
  }
  // Krone als Hülle
  const krone = (it) => {
    const o = W.nat.own.find((t) => t.id === it.id),
      b = o && W.nat.g[o.k].boundingBox;
    if (!b) return null;
    const x = ((b.max.x - b.min.x) / 2) * it.s,
      z = ((b.max.z - b.min.z) / 2) * it.s,
      hh = ((b.max.y - b.min.y) / 2) * it.s,
      my = o.y + ((b.max.y + b.min.y) / 2) * it.s,
      l = [[it.x, y0(it.x, it.z), it.z]];
    for (const v of [-0.8, -0.3, 0.3, 0.75, 1]) for (let i = 0; i < 10; i++) l.push([it.x + Math.cos((i / 10) * TAU) * x * Math.sqrt(1 - v * v), my + hh * v, it.z + Math.sin((i / 10) * TAU) * z * Math.sqrt(1 - v * v)]);
    return l;
  };
  function male(o) {
    ov = o;
    for (const k of marken.values()) {
      if (!k.u) continue;
      const { it, u, s } = k,
        voll = !!s || !k.L.length || it.t === 'field'; // ohne Modell trägt der Umriss die Schraffur
      u.g.style.opacity = k.tot ? clamp(1 - k.tot.t / k.tot.T) : clamp(k.stark);
      u.g.classList.toggle('voll', voll && !k.tot);
      if (k.rest) {
        ov.p[u.k].d = ov.p[u.k].last; // bleibt beim Verblassen stehen
        continue;
      }
      const rand = 0.15 + (1 - k.stark) * 0.7;
      if (s) {
        // jedes zusammenhängende Stück ein Band
        const w = s.w + rand * 0.6,
          h = (p) => (p.y !== undefined ? Math.max(p.y, y0(p.x, p.z)) + 0.12 : y0(p.x, p.z) + 0.12),
          seite = (q, e) => q.map((p) => [p.x - p.tz * w * e, h(p), p.z + p.tx * w * e]);
        for (let i = 0, j; i < s.p.length; i = j) {
          for (j = i + 1; j < s.p.length && s.p[j].s - s.p[j - 1].s < 0.9; ) j++;
          const q = s.p.slice(i, j);
          if (q.length > 1) ov.line(u.k, [...seite(q, 1), ...seite(q, -1).reverse()], true);
        }
      } else if (it.t === 'tree') {
        const l = krone(it);
        l ? ov.huelle(u.k, l) : ov.shape(u.k, it, rand);
      } else ov.shape(u.k, it, rand);
    }
  }
  return D;
}
