// Griffe an der Auswahl: verschieben, drehen, Größe, Höhe, Punkte von Linien
import * as T from '../vendor/three.webgpu.js';
import { WL } from './shade.js';
import { PLAY } from './terrain.js';
import { topOf } from './world.js';
import { Frame } from './geo.js';
import { clamp, hyp, lerp, FOOT, half, local, sample } from './util.js';
import { LAND } from './land.js';
import { txt } from './sprache.js';
import { GRIFFE, FREI, FLACH } from './extra.js';
import { stretch } from './snap.js';
import { halten } from './zutat-ort.js';
import { greifbar, festigen, punktZiehen } from './harbor-rast.js';
import { fluegelGriffe } from './fluegel-hand.js';
import { fluegel } from './fluegel.js';
import { kirchGriffe } from './kirche-hand.js';
// Ding um dx, dz verschieben, s = Zustand vor dem Ziehen
export const shift = (it, s, dx, dz) => {
  if (it.pts) it.pts = s.pts.map((q) => [q[0] + dx, q[1] + dz, ...q.slice(2)]);
  else {
    it.x = s.x + dx;
    it.z = s.z + dz;
  }
};
export const isClosed = (it) => it.pts.length > 2 && hyp(it.pts[0][0] - it.pts.at(-1)[0], it.pts[0][1] - it.pts.at(-1)[1]) < 0.1;
export function makeHandles(c, S) {
  const { cam, W, ter, snd, MIN } = c,
    H = document.querySelector('#handles'),
    pv = new T.Vector3();
  let hs = [],
    voll = 0; // so lange dauert ein voller Abgleich hier etwa, in ms
  function build() {
    H.innerHTML = '';
    hs = [];
    const it = c.sel;
    if (!it || c.detail.on) return;
    const many = c.group.length > 1;
    // drag(e, {s, p0, p, dy}) ändert it. o.tap: kurzer Klick, o.end: nach dem Loslassen
    const add = (cls, icon, label, pos, drag, o = {}) => {
      const b = document.createElement('button');
      b.className = cls;
      b.innerHTML = icon ? c.ic(icon) : '';
      b.title = txt(o.tip || label);
      b.tabIndex = -1;
      b.setAttribute('aria-label', txt(label));
      H.append(b);
      const h = { b, pos, ...o };
      hs.push(h);
      b.onpointerdown = (e) => {
        if (e.button === 2 && o.drop) return o.drop();
        if (e.button || S.hd || S.act) return;
        e.preventDefault();
        e.stopPropagation();
        b.setPointerCapture(e.pointerId);
        c.mark();
        const s = structuredClone(it),
          p0 = S.ground(e),
          x0 = e.clientX,
          y0 = e.clientY,
          dead = e.pointerType === 'touch' ? 8 : 3;
        let last = 0,
          on = false;
        const stop = () => {
          b.onpointermove = b.onpointerup = b.onpointercancel = b.onlostpointercapture = null;
          S.hd = null;
          S.dim(null);
          S.docks = [];
        };
        S.hd = {
          cancel() {
            stop();
            c.revert();
          },
        };
        b.onpointermove = (m) => {
          if (!on && hyp(m.clientX - x0, m.clientY - y0) < dead) return;
          if (!on) o.start?.();
          on = W.hand = true;
          S.docks = [];
          drag(m, { s, p0, p: S.ground(m), dy: y0 - m.clientY, dx: m.clientX - x0 });
          halten(it, s);
          S.dim(S.measure(it, o.what), m);
          const n = performance.now(),
            full = n - last > Math.max(140, voll * 8); // auf langsamen Rechnern seltener, damit das Ziehen flüssig bleibt
          W.sync(it, full && 'zug');
          if (full) {
            last = performance.now();
            voll = lerp(voll, last - n, 0.5);
          }
          if (!FOOT[it.t] && !it.pts) W.nat.sync(W, W.now);
        };
        b.onpointerup = (u) => {
          stop();
          if (!on) {
            c.save();
            o.tap?.(u);
            if (o.first) S.tipp(u, it);
            return;
          }
          W.sync(it);
          c.selUI();
          snd.clack(4);
          c.save();
          if (o.start) build();
        };
        b.onpointercancel = () => S.hd?.cancel();
      };
      b.oncontextmenu = (e) => e.preventDefault();
      return h;
    };
    // was sich frei bewegt, wird dort angefasst, wo es gerade ist
    const at = () => FREI[it.t]?.ort(it) || it,
      y = () => Math.max(ter.h(at().x, at().z), FREI[it.t] ? WL + 1 : -99),
      F = () => new Frame(at().x, 0, at().z, at().rot || 0),
      gp = (p) => [p[0], Math.max(ter.h(p[0], p[2]), WL) + 0.4, p[2]];
    const mover = (pos) => {
      let st;
      add(
        'big',
        'move',
        'Verschieben',
        pos,
        (e, { p, p0 }) => {
          st ??= S.grab();
          if (p && p0) S.move(st, p.x - p0.x, p.z - p0.z);
        },
        { first: true },
      ).b.addEventListener('pointerdown', () => (st = null));
    };
    if (many) {
      const m = () => (it.pts ? it.pts[it.pts.length >> 1] : [it.x, it.z]);
      mover(() => {
        const [x, z] = m();
        return [x, ter.h(x, z) + 0.6, z];
      });
      return;
    }
    S.schirm = (p) => (pv.set(...p).project(cam), [pv.x * innerWidth, -pv.y * innerHeight]);
    GRIFFE[it.t]?.(add, it, { W, ter, gp, clamp, cam, S });
    if (it.pts) {
      const kai = greifbar(it);
      if (kai && festigen(it)) W.sync(it);
      let zug = null; // Merker für einen Zug am Ufer
      // ein neuer Punkt teilt ein Stück Stadtmauer: beide Hälften bleiben so hoch, wie es war
      const erbe = (a) => (it.t === 'fort' && a[5] ? [1, null, 0, a[5]] : []);
      const closed = isClosed(it),
        n = it.pts.length,
        drop = (i) => {
          if (it.pts.length <= (closed ? 4 : 2)) return c.hint('So wenige Punkte braucht die Linie. Mit Entf verschwindet sie ganz.');
          c.mark();
          const s = structuredClone(it);
          it.pts.splice(i, 1);
          if (closed && !i) it.pts[it.pts.length - 1] = [...it.pts[0]];
          halten(it, s);
          W.sync(it);
          snd.clack(2, 0.6);
          c.save();
          build();
        };
      // zwischen zwei Punkten, damit kein Punkt verdeckt ist
      const m = () => {
        const k = it.pts.length >> 1,
          [a, b] = [it.pts[k - 1], it.pts[k]];
        return [a[0] * 0.7 + b[0] * 0.3, a[1] * 0.7 + b[1] * 0.3];
      };
      const put = (i, p) => {
        const k = it.pts[i].slice(2);
        it.pts[i] = [p.x, p.z, ...k];
        if (closed && i === 0) it.pts[it.pts.length - 1] = [p.x, p.z, ...k];
      };
      let tapT = 0,
        tapI = -1;
      it.pts.forEach((_, i) => {
        if (closed && i === n - 1) return;
        add(
          'dot',
          '',
          'Punkt verschieben',
          () => ((q) => q && gp([q[0], 0, q[1]]))(kai && i === n - 1 ? it.pts.at(-1) : it.pts[i]),
          (e, { p, s }) => {
            if (!p) return;
            if (kai) {
              festigen(s);
              Object.assign(it, { fest: 1, k: s.k });
              punktZiehen(W, it, s, Math.min(i, s.pts.length - 1), p, S.snapping(), (zug ??= {}));
            } else put(i, p);
          },
          {
            ...(kai && { start: () => (zug = null) }),
            fix: true,
            tip: 'Punkt verschieben. Doppelklick entfernt ihn.',
            drop: () => drop(i),
            tap: () => {
              const now = performance.now();
              if (tapI === i && now - tapT < 450) return drop(i);
              tapT = now;
              tapI = i;
            },
          },
        );
      });
      // Breite des Flusses am Ufer ziehen
      if (it.t === 'river') {
        const mid = () => {
          const l = sample(it.pts, 1);
          return l[(l.length * 0.4) | 0];
        };
        add(
          'dot wide',
          '',
          'Breite ändern',
          () => {
            const q = mid();
            return gp([q.x - (q.tz * it.w) / 2, 0, q.z + (q.tx * it.w) / 2]);
          },
          (e, { p }) => {
            if (!p) return;
            const q = mid();
            it.w = clamp(2 * hyp(p.x - q.x, p.z - q.z), 1.8, 16);
          },
          { what: 'w', tip: 'Breite ändern' },
        );
      }
      // Brücken höher oder flacher ziehen
      if (it.t === 'path')
        (W.paths.find((q) => q.id === it.id)?.pts.br || []).forEach((_, i) =>
          add(
            '',
            'high',
            'Brücke höher oder flacher',
            () => {
              const l = W.paths.find((q) => q.id === it.id)?.pts,
                b = l?.br[i];
              if (!b) return null;
              const q = l[(b[0] + b[1]) >> 1];
              return [q.x, q.y + 1.6, q.z];
            },
            (e, { s, dy }) => (it.arch = clamp((s.arch ?? 1) + dy / 60, 0, 5)),
            { what: 'arch' },
          ),
        );
      if (it.t === 'wall')
        add(
          '',
          'high',
          'Höhe ändern',
          () => {
            const p = m();
            return [p[0], ter.h(p[0], p[1]) + it.h + 1.6, p[1]];
          },
          (e, { s, dy }) => (it.h = clamp(s.h + dy / 38, 0.7, 8)),
          { what: 'h' },
        );
      mover(() => {
        const p = m();
        return [p[0], ter.h(p[0], p[1]) + (it.h || 0) * 0.5 + 0.6, p[1]];
      });
      for (let i = 0; i < n - 1; i++) {
        let made = false;
        const self = add(
          'dot plus',
          'plus',
          'Punkt einfügen',
          () => {
            const a = it.pts[i],
              b = it.pts[made ? i + 2 : i + 1];
            if (made) return it.pts[i + 1] && gp([it.pts[i + 1][0], 0, it.pts[i + 1][1]]);
            return a && b && gp([(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]);
          },
          (e, { p }) => {
            if (p) it.pts[i + 1] = [p.x, p.z, ...erbe(it.pts[i])];
          },
          {
            weak: true,
            start: () => {
              const a = it.pts[i],
                b = it.pts[i + 1];
              it.pts.splice(i + 1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ...erbe(a)]);
              made = true;
              for (const h of hs) h.off = h !== self;
            },
            tap: () => {
              const a = it.pts[i],
                b = it.pts[i + 1];
              c.mark();
              it.pts.splice(i + 1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ...erbe(a)]);
              W.sync(it);
              snd.clack(2);
              c.save();
              build();
            },
          },
        );
      }
      return;
    }
    mover(() => [at().x, y() + 0.6, at().z]);
    if (FOOT[it.t] && it.t !== 'barn' && !FLACH[it.t])
      add(
        '',
        'high',
        'Höhe ändern',
        () => {
          const n = W.M.get(it.id);
          if (n?.out.first) return n.out.first;
          return [it.x, (n?.out.top ?? y() + topOf(it)) + 1, it.z];
        },
        (e, { s, dy }) => (it.h = clamp(Math.round(s.h + dy / 42), 1, it.t === 'tower' ? 8 : it.t === 'church' ? 7 : 6)),
        { what: 'h' },
      );
    if (it.t === 'church') {
      const o = () => W.M.get(it.id)?.out || {};
      kirchGriffe(add, it, { W, S, cam });
      add('', 'high', 'Turm höher oder niedriger', () => o().turm, (e, { s, dy }) => (it.th = clamp((s.th ?? 1) + dy / 260, 0.45, 2.4)), { what: 'th' });
      // Fensterecke: seitlich breiter, nach oben höher
      add('dot wide', '', 'Fenster größer oder kleiner', () => o().fen, (e, { s, dx, dy }) => {
        it.fw = clamp((s.fw ?? 1) + (dx || 0) / 110, 0.4, 2.6);
        it.fh = clamp((s.fh ?? 0.92) + dy / 200, 0.3, 1);
      }, { what: 'fen', tip: 'Fenster: seitlich breiter, nach oben höher' });
    }
    if (it.t === 'hill')
      add(
        '',
        'high',
        'Höhe ändern',
        () => [it.x, Math.max(y(), WL) + 2.4, it.z],
        (e, { s, dy }) => (it.h = clamp(s.h + (dy * cam.position.distanceTo(pv.set(it.x, 0, it.z))) / 1500, -5, 12)),
        { what: 'h' },
      );
    if (it.t === 'tree')
      add(
        '',
        'high',
        'Größe ändern',
        () => [it.x, y() + 5 * it.s, it.z],
        (e, { s, dy }) => (it.s = clamp(s.s + dy / 150, 0.4, 2.2)),
      );
    if (!LAND[it.t] && it.t !== 'flower' && it.t !== 'tree' && it.t !== 'tower' && it.t !== 'mill')
      add(
        '',
        'rot',
        'Drehen',
        () => {
          const h = it.w ? half(it) : [1.4, 1.4];
          return gp(F().p(0, 0, h[1] + 2.4 + (fluegel(it).find((f) => !f.s)?.l || 0)));
        },
        (e, { p }) => {
          if (p) {
            let a = Math.atan2(p.x - it.x, p.z - it.z);
            if (e.shiftKey) a = (Math.round(a / (Math.PI / 12)) * Math.PI) / 12;
            it.rot = a;
          }
        },
        { what: 'rot', tip: 'Drehen. Mit Umschalt in festen Schritten.' },
      );
    if (it.r)
      add(
        'dot',
        '',
        'Größe ändern',
        () => gp([it.x + it.r, 0, it.z]),
        (e, { p, s }) => {
          if (p) it.r = clamp(hyp(p.x - it.x, p.z - it.z), ...({ flower: [1, 9], lake: [2.5, 24], platz: [2.5, 22], hill: [3, 30], fest: [6, 32], schloss: [7, 29] }[it.t] || [1.2, 4.5]));
          // eine umgeformte Festung wächst als Ganzes mit
          if (p && it.t === 'fest' && s.out) {
            const k = it.r / s.r;
            it.out = s.out.map((q) => [+(q[0] * k).toFixed(2), +(q[1] * k).toFixed(2), ...q.slice(2)]);
            if (s.iv) it.iv = s.iv.map((v) => +(v * k).toFixed(2));
          }
        },
      );
    if (it.t === 'house' || it.t === 'barn') fluegelGriffe(add, it, { W, S, cam });
    if (it.w && !FREI[it.t])
      for (const [a, b] of [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
      ])
        add(
          'dot',
          '',
          'Größe ändern',
          () => gp(F().p((a * it.w) / 2, 0, (b * it.d) / 2)),
          (e, { s, p }) => {
            if (!p) return;
            const f = new Frame(s.x, 0, s.z, s.rot || 0),
              o = f.p((-a * s.w) / 2, 0, (-b * s.d) / 2),
              f0 = { x: o[0], z: o[2], rot: s.rot || 0 };
            let [lx, lz] = local(f0, p.x, p.z);
            const min = MIN[it.t] || 2.6;
            // die Seite bleibt, wo sie ist, auch wenn der Zeiger über die Gegenseite hinausgeht
            lx = a * clamp(a * lx, min, 22);
            lz = b * clamp(b * lz, min, 22);
            if (S.snapping()) [lx, lz, S.docks] = stretch(W, f0, lx, lz, (q) => q === it);
            const w = clamp(Math.abs(lx), min, 22),
              d = clamp(Math.abs(lz), min, 22),
              m = new Frame(o[0], 0, o[2], s.rot || 0).p((a * w) / 2, 0, (b * d) / 2);
            if (hyp(m[0], m[2]) < PLAY) Object.assign(it, { w, d, x: m[0], z: m[2] });
          },
        );
  }
  // an die richtige Stelle im Bild setzen und auseinanderschieben, was sich überdeckt
  function place() {
    if (!hs.length) return;
    const min = document.body.classList.contains('touch') ? 46 : 26,
      l = [];
    for (const h of hs) {
      const p = h.off ? null : h.pos();
      if (!p) {
        h.b.hidden = true;
        continue;
      }
      pv.set(...p).project(cam);
      h.hide = pv.z > 1;
      h.x = (pv.x * 0.5 + 0.5) * innerWidth;
      h.y = (0.5 - pv.y * 0.5) * innerHeight;
      if (h.what === 'h') h.y = clamp(h.y, 92, innerHeight); // hohe Bauten ragen aus dem Bild
      if (!h.hide) l.push(h);
      else h.b.hidden = true;
    }
    if (!S.hd) {
      const rank = (h) => (h.first ? 0 : h.fix ? 1 : h.weak ? 3 : 2),
        ok = [];
      l.sort((a, b) => rank(a) - rank(b));
      const m = l[0];
      for (const h of l) {
        let n = 0;
        for (; n < 14; n++) {
          const q = ok.find((o) => hyp(o.x - h.x, o.y - h.y) < min);
          if (!q) break;
          if (h.weak) {
            h.hide = true;
            break;
          }
          if (h.fix) break;
          let dx = h.x - m.x,
            dy = h.y - m.y;
          const d = hyp(dx, dy);
          if (d < 2) [dx, dy] = [0, -1];
          else {
            dx /= d;
            dy /= d;
          }
          h.x += dx * 9;
          h.y += dy * 9;
        }
        if (!h.hide) ok.push(h);
      }
    }
    for (const h of l) {
      h.b.hidden = h.hide;
      h.b.style.transform = `translate(${h.x}px,${h.y}px)`;
    }
  }
  return { build, place };
}
