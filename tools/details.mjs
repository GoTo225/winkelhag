// Checks every part of the detail mode and photographs all kinds. Reads the catalogues, so new parts are included.
//   node tools/details.mjs [wand|dach|first|boden|<part>,<part> ...] [--night] [--check] [--out DIR]
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { open, wait } from './browser.mjs';

const args = process.argv.slice(2),
  o = args.indexOf('--out'),
  out = resolve(o >= 0 ? args.splice(o, 2)[1] : join(tmpdir(), 'winkelhag-details')),
  night = args.includes('--night'),
  only = args.filter((a) => !a.startsWith('--')).flatMap((a) => a.split(',')),
  GOAL = { triangles: 1500, ms: 2 }, // above it: listed
  LIMIT = { triangles: 3800, ms: 4 }, // above it: failed
  bad = [];
let p;
try {
  p = await open({ lang: 'en', out, path: '?sprachtest#neu' });
  const { run, until, shot, look } = p;
  // 1. Numbers: every part, every kind, several seeds, on flat ground and on a slope
  const rows = await run(
    async (only, LIMIT) => {
      const [A, B, C, { G, Frame }, { rng }, { M }, { txt }] = await Promise.all(['zutat-wand', 'zutat-dach', 'zutat-boden', 'geo', 'util', 'geo', 'sprache'].map((f) => import(`./src/${f}.js`))),
        all = [A.WAND, B.DACH, C.BODEN].flat(),
        L = (window.__details = { list: all.filter((t) => !only.length || only.includes(t.k) || only.includes(t.ort)) }),
        st = { sc: [0.55, 0.5, 0.42], tc: [0.16, 0.09, 0.05], wc: [0.3, 0.18, 0.09], pc: [0.86, 0.78, 0.62], pt: [0.1, 0.3, 0.33], rk: 'ziegel', rc: [0.52, 0.17, 0.09] };
      L.make = (t, v, s, x = {}, f = new Frame()) => {
        const g = new G(s),
          w = t.ort === 'wand' ? -(x.y0u ?? 0.4) : 0;
        t.bau(g, f, rng(s, 1), { v, g: 1, neig: 0.85, st, frei: [4, 4, 4, 4], h: (a, b) => w - (x.slope || 0) * (a + b), y0u: -w, lo: false, ...x });
        return g;
      };
      const sum = (g) => {
          let h = g.n,
            nan = false;
          for (const D of [g.P, g.A, g.N, g.C, g.D[3].subarray(0, g.n), g.D[4].subarray(0, g.n)]) for (const q of D) (h = (Math.imul(h, 31) + Math.round(q * 1000)) | 0), (nan ||= !Number.isFinite(q));
          for (const e of g.out.anim) for (const q of (e.g.isBufferGeometry ? e.g : e.g.geometry()).attributes.position.array) (h = (Math.imul(h, 31) + Math.round(q * 1000)) | 0), (nan ||= !Number.isFinite(q));
          for (const l of [...g.out.lamps, ...g.out.smoke, ...g.out.fire, ...g.out.anim.map((a) => a.p)]) for (const q of l) nan ||= !Number.isFinite(q);
          return { h, nan };
        },
        keys = new Set(),
        rows = [];
      for (const t of all) {
        const e = [];
        if (keys.has(t.k)) e.push('key used twice');
        keys.add(t.k);
        for (const k of ['k', 'name', 'gruppe', 'ort', 'arten', 'gr', 'b', 'h', 'bau']) if (!t[k]) e.push('field missing: ' + k);
        if (!['wand', 'dach', 'first', 'boden'].includes(t.ort)) e.push('unknown ort ' + t.ort);
        if (new Set(t.arten).size < t.arten.length) e.push('two kinds share a name');
        for (const s of [t.name, t.gruppe, ...t.arten]) txt(s);
        if (!L.list.includes(t)) continue;
        let tris = 0,
          ms = 0;
        const seen = new Set();
        t.arten.forEach((name, v) => {
          let best = 1e9;
          try {
            for (const s of [1, 2, 3]) {
              const at = (x) => {
                  const b = performance.now(),
                    g = L.make(t, v, s, x);
                  best = Math.min(best, performance.now() - b);
                  return g;
                },
                a = at(),
                b = [0, 0, 0, 0].map(() => at()).at(-1), // warm, as in a running game
                c = at({ slope: 0.3, y0u: 3, neig: 1.15 }),
                d = at({ neig: 0.45, frei: [0.4, 0.4, 0.4, 0.4], st: { rk: 'stroh' }, g: 1.4 });
              const [p, q, r, u] = [a, b, c, d].map(sum);
              if (p.h !== q.h) e.push(name + ': same input, different result');
              if ([p, r, u].some((x) => x.nan)) e.push(name + ': NaN or Infinity');
              if (!a.n) e.push(name + ': empty');
              seen.add(p.h);
              tris = Math.max(tris, a.n * 2);
              if (a.n * 2 > LIMIT.triangles) e.push(`${name}: ${a.n * 2} triangles`);
              for (const g of [a, b, c, d]) for (const m of g.out.anim) m.g.dispose?.();
            }
          } catch (x) {
            e.push(name + ': ' + x.message);
          }
          // another busy program must not look like a slow part
          for (let i = 0; i < 40 && best > LIMIT.ms * 0.6; i++) {
            const b = performance.now(),
              g = L.make(t, v, 1 + (i % 3));
            best = Math.min(best, performance.now() - b);
            for (const m of g.out.anim) m.g.dispose?.();
          }
          ms = Math.max(ms, best);
        });
        if (seen.size < t.arten.length * 2) e.push('some seeds look exactly the same');
        if (ms > LIMIT.ms) e.push(ms.toFixed(1) + ' ms');
        rows.push({ part: t.k, name: t.name, group: t.gruppe, place: t.ort, kinds: t.arten.length, triangles: tris, ms: +ms.toFixed(2), e });
      }
      return rows;
    },
    only,
    LIMIT,
  );
  console.table(rows.map(({ e, ...r }) => r));
  console.log(rows.length, 'parts,', rows.reduce((s, r) => s + r.kinds, 0), 'kinds');
  const heavy = rows.filter((r) => r.triangles > GOAL.triangles || r.ms > GOAL.ms);
  if (heavy.length) console.log(`heavier than ${GOAL.triangles} triangles or ${GOAL.ms} ms: ` + heavy.map((r) => `${r.part} (${r.triangles}, ${r.ms})`).join(', '));
  for (const r of rows) for (const e of new Set(r.e)) bad.push(r.part + ': ' + e);
  if (!rows.length) bad.push('no part matches ' + only);
  for (const t of await run(() => [...window.__sprache.fehlt])) bad.push('no English for: ' + t);

  // 2. Pictures: every kind on its own stand, 7 columns, 4 rows. Walls are plaster, roofs tiles
  if (!args.includes('--check')) {
    await run(() => {
      __g.auto = false;
      const s = document.createElement('style');
      s.textContent = 'body.bare > *:not(canvas):not(script):not(.tag) { visibility: hidden !important } .tag { position: fixed; z-index: 9; transform: translateX(-50%); font: 12px sans-serif; color: #fff; background: #000a; padding: 1px 5px; border-radius: 3px; white-space: nowrap }';
      document.head.append(s);
      document.body.classList.add('bare');
      __g.W.items = [];
      __g.W.sync();
    });
    await until(() => !__g.W.queue.length && !__g.ter.mv, 'scene did not settle');
    const pages = await run(() => {
      const L = window.__details;
      L.cells = L.list.flatMap((t) => t.arten.map((a, v) => ({ t, v, a })));
      return Math.ceil(L.cells.length / 28);
    });
    for (let i = 0; i < pages; i++) {
      await run(async (i) => {
        const [T, { G, Frame, M }, P] = await Promise.all([import('./vendor/three.webgpu.js'), import('./src/geo.js'), import('./src/parts.js')]),
          L = window.__details,
          W = __g.W,
          S = 3.3,
          y0 = W.T.h(0, 0);
        for (const m of L.old || []) (m.removeFromParent(), m.geometry.dispose());
        document.querySelectorAll('.tag').forEach((e) => e.remove());
        W.M.delete('details');
        L.old = [];
        const n = { mesh: null, anim: [], out: { lamps: [], smoke: [], fire: [], anim: [] } },
          put = (g, x, y, z, k) => {
            if (!g.n) return;
            const m = new T.Mesh(g.geometry(), W.mat);
            m.geometry.userData.tief = -99; // else everything below the water level is left out, these heights are not world heights
            m.position.set(x, y, z);
            m.scale.setScalar(k);
            m.castShadow = m.receiveShadow = true;
            W.s.add(m);
            L.old.push(m);
            return m;
          };
        L.cells.slice(i * 28, i * 28 + 28).forEach(({ t, v, a }, j) => {
          const x = ((j % 7) - 3) * S,
            y = y0 + (3 - ((j / 7) | 0)) * S + 0.7,
            b = new G(3),
            q = 0.85,
            g = L.make(t, v, 2 + v),
            box = new T.Box3();
          for (let e = 0; e < g.n * 12; e += 3) box.expandByPoint(new T.Vector3(...g.P.subarray(e, e + 3)));
          for (const e of g.out.anim) {
            const c = e.g.isBufferGeometry ? e.g : (e.g = e.g.geometry());
            c.computeBoundingBox();
            box.union(c.boundingBox.clone().translate(new T.Vector3(...e.p)));
          }
          const w = Math.max(box.max.x, -box.min.x) * 2,
            u = t.ort === 'wand' ? Math.max(box.min.y, -3) : Math.max(box.min.y, t.ort === 'boden' ? 0 : -0.6),
            k = Math.min(1.5, 2.95 / w, 2.5 / Math.max(0.6, box.max.y - u)),
            oy = y - u * k,
            half = 1.6 / k,
            low = t.ort === 'first' ? 1.2 : 2,
            f = new Frame();
          if (t.ort === 'wand') {
            b.mk = M.putz;
            b.box(f, 0, Math.min(u, -0.4) - 0.12 / k, -0.25, half * 2, 3 / k, 0.5, [0.8, 0.72, 0.58]);
            b.mk = 0;
          } else if (t.ort === 'boden') b.box(f, 0, -0.3, 0, half * 2, 0.3, 2.6 / k, [0.2, 0.3, 0.1]);
          else {
            const s = Math.sin(q),
              c = Math.cos(q),
              roof = () => P.tiles(b, { at: (p, e, o) => [p - half, e * s + o * c - (t.ort === 'first' ? low / k : 1) * s, (-e * c + o * s + (t.ort === 'first' ? low / k : 1) * c)] }, t.ort === 'first' ? low / k : 3 / k, () => [0, half * 2], 'ziegel', P.PAL.ziegel[1], b.r);
            roof();
            if (t.ort === 'first') b.hex8([[-half, -low / k * s, -low / k * c], [half, -low / k * s, -low / k * c], [half, -0.05, -0.02], [-half, -0.05, -0.02], [-half, -low / k * s, low / k * c - 0.1], [half, -low / k * s, low / k * c - 0.1], [half, -0.05, 0.02], [-half, -0.05, 0.02]], [0.5, 0.2, 0.1]);
          }
          put(b, x, oy, 0, k);
          put(g, x, oy, 0, k);
          for (const e of g.out.anim) {
            const m = put({ n: 1, geometry: () => e.g }, x + e.p[0] * k, oy + e.p[1] * k, e.p[2] * k, k * (e.s || 1));
            m.rotation.order = 'YXZ';
            m.rotation.y = e.r;
            e.f(m, 3, 0, { x: 0, y: 0, z: 0 });
            m.position.set(x + e.p[0] * k, oy + e.p[1] * k, e.p[2] * k);
          }
          for (const [lx, lz, R, ly] of g.out.lamps) n.out.lamps.push([x + lx * k, lz * k, R * k, oy + ly * k]);
          const tag = document.createElement('div');
          tag.className = 'tag';
          tag.textContent = `${t.k}: ${a}`;
          document.body.append(tag);
          tag.dataset.p = [x, y - 0.35];
        });
        W.M.set('details', n);
        W.dirty = true;
        W.maskDirty = true;
      }, i);
      await look({ x: 0, z: 0, d: 23.5, a: 0.12, e: 0.16 }, { t: night ? 22 : 14.5, season: 1 });
      // the view normally rests on the ground, here it stays at the middle of the stands
      await run(() => {
        const y = __g.W.T.h(0, 0) + 6.6;
        Object.defineProperty(__g.view, 'y', { configurable: true, get: () => y, set() {} });
      });
      await wait(900);
      await run(() => {
        const c = __g.cam;
        for (const e of document.querySelectorAll('.tag')) {
          const [x, y] = e.dataset.p.split(',').map(Number);
          const v = c.position.clone().set(x, y, 0.4).project(c);
          e.style.left = ((v.x + 1) / 2) * innerWidth + 'px';
          e.style.top = ((1 - v.y) / 2) * innerHeight + 'px';
        }
      });
      await shot(`${night ? 'night' : 'day'}-${String(i + 1).padStart(2, '0')}`);
    }
    console.log('Pictures:', out);
  }
} catch (e) {
  bad.push(e.stack || e.message);
} finally {
  if (p) bad.push(...p.errors);
  await p?.close();
}
console.log(bad.length ? 'FAILED\n- ' + [...new Set(bad)].join('\n- ') : 'PASSED');
process.exit(bad.length ? 1 : 0);
