// Checks one building type in the real game and takes twelve pictures.
//   node tools/building.mjs '{"t":"kapelle","w":5,"d":7,"h":2}' [--webgl] [--out DIR]
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { open, wait } from './browser.mjs';

const item = JSON.parse(process.argv[2]),
  webgl = process.argv.includes('--webgl'),
  out = resolve(process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : join(tmpdir(), 'winkelhag-building', item.t)),
  bad = [];
let p;
try {
  p = await open({ lang: 'en', out, path: '?sprachtest' + (webgl ? '#webgl' : '#neu'), ready: webgl ? 240 : 120 });
  const { run, until, shot, look } = p;

  // 1. Plan alone: same seed twice, valid numbers, size, light version
  const plan = await run(async (item) => {
    const { BUILD, NAMES, HOCH, VERBUND } = await import('./src/extra.js'),
      { freeCtx } = await import('./src/world.js'),
      { FOOT, KLEIN, LEICHT } = await import('./src/util.js'),
      make = (seed, lo) => {
        const t = performance.now(),
          g = BUILD[item.t]({ x: 0, z: 0, rot: 0, ...item, id: 1, seed }, { ...freeCtx, G: freeCtx.G, bs: [], ws: [], lo }),
          geo = g.geometry(),
          p = geo.attributes.position.array;
        let h = 0,
          nan = false;
        for (const v of p) {
          h = (Math.imul(h, 31) + Math.round(v * 1000)) | 0;
          nan ||= !Number.isFinite(v);
        }
        const b = geo.boundingBox,
          r = { h, nan, tris: (geo.index?.count ?? p.length / 3) / 3, ms: performance.now() - t, top: g.out.top, hi: b.max.y, wide: Math.max(-b.min.x, b.max.x) * 2, deep: Math.max(-b.min.z, b.max.z) * 2 };
        geo.dispose();
        return r;
      };
    if (!BUILD[item.t]) return { missing: true };
    make(1);
    const rows = [];
    for (let s = 1; s <= 12; s++) {
      const a = make(s),
        b = make(s);
      rows.push({ seed: s, ...a, same: a.h === b.h, ms: Math.min(a.ms, b.ms), lo: LEICHT[item.t] ? make(s, true).tris : null });
    }
    return { rows, name: NAMES[item.t], solid: !!FOOT[item.t], small: KLEIN[item.t], hoch: HOCH[item.t]?.(item), verbund: item.t in VERBUND ? [VERBUND[item.t]].flat().map((r) => r && { nah: r.nah || 0, weite: r.weite, self: !r.mit || r.mit.includes(item.t) }) : null };
  }, item);
  if (plan.missing) throw new Error(`BUILD has no "${item.t}": is the area listed in EXTRA in src/extra.js?`);
  const { rows } = plan;
  console.table(rows.map((r) => ({ seed: r.seed, triangles: r.tris, light: r.lo, ms: +r.ms.toFixed(1), top: r.top?.toFixed(1), highest: r.hi.toFixed(1), 'w x d': r.wide.toFixed(1) + ' x ' + r.deep.toFixed(1) })));
  if (rows.some((r) => !r.same)) bad.push('same seed gives different geometry: something uses Math.random or state outside the plan');
  if (rows.some((r) => r.nan)) bad.push('geometry contains NaN or Infinity');
  if (new Set(rows.map((r) => r.h)).size < rows.length) bad.push('different seeds give identical geometry');
  if (rows.some((r) => r.top === undefined)) bad.push('g.out.top is not set');
  if (!plan.name) bad.push('no entry in names');
  if (!plan.solid && !plan.small) bad.push('neither in FOOT nor in KLEIN: neighbors will build through it');
  if (plan.hoch === undefined) bad.push('no entry in hoch');
  if (plan.solid && !plan.verbund) bad.push('no connection to neighbors of its kind: add a rule to verbund, or false if it should stay alone on purpose');

  // 2. In the world. The interface is hidden for the pictures
  await run(() => {
    __g.auto = false;
    const s = document.createElement('style');
    s.textContent = 'body.bare > *:not(canvas):not(script) { visibility: hidden !important }';
    document.head.append(s);
    document.body.classList.add('bare');
  });
  const size = Math.max(item.w || 0, item.d || 0, (item.r || 0) * 2, 4),
    tall = Math.max(size, Math.max(...rows.map((r) => r.top || 0)) * 0.75), // high towers need more distance
    scene = async (list) => {
      await run((l) => {
        const W = __g.W;
        W.items = [];
        for (const i of l) W.add(i);
        W.sync();
      }, list);
      await until(() => !__g.W.queue.length && !__g.ter.mv, 'scene did not settle');
      await wait(1500);
    },
    gap = size + 5,
    at = (x, z, seed, o = {}) => ({ ...item, x, z, rot: 0, seed, ...o });
  await scene([0, 1, 2, 3, 4, 5, 6, 7].map((i) => at(((i % 4) - 1.5) * gap, (i > 3 ? 1 : -1) * gap * 0.55, i + 1)));
  await look({ x: 0, z: 0, d: gap * 4.4, a: 0.35, e: 0.55 }, { t: 15.5, season: 1 });
  await wait(1200);
  await shot('1-variants');
  await scene([at(0, 0, 3)]);
  for (const [n, a, t] of [['2-front', 0.5, 15.5], ['3-back', 3.6, 10], ['4-night', 0.5, 22]]) {
    await look({ x: 0, z: 0, d: tall * 3.2, a, e: 0.45 }, { t });
    await wait(1200);
    await shot(n);
  }
  await look({ d: 220, a: 0.5, e: 0.7 }, { t: 15.5 });
  await wait(800);
  await look({ x: 0, z: 0, d: size * 11, a: 0.5, e: 0.6 }, {});
  await wait(1200);
  await shot('5-far');
  const w = item.w || item.r * 2,
    d = item.d || item.r * 2;
  await scene([
    { t: 'hill', x: 24, z: 2, r: 16, h: 6, seed: 4 },
    { t: 'river', w: 6, pts: [[-55, -20], [0, -22], [55, -18]], seed: 5 },
    { t: 'path', w: 3, cob: 1, pts: [[-40, d / 2 + 3], [0, d / 2 + 3], [40, d / 2 + 3]], seed: 6 },
    { t: 'house', x: -w / 2 - 3.1, z: 0, w: 6, d: 6, h: 2, rot: 0, seed: 7 },
    { t: 'house', x: w / 2 + 3.1, z: 0, w: 6, d: 6, h: 2, rot: 0, seed: 8 },
    at(0, 0, 3),
    at(24 - 8, -6, 4, { rot: 0.5 }),
    at(-14, -18, 5),
  ]);
  await look({ x: 3, z: -4, d: size * 3 + 34, a: 0.4, e: 0.6 }, { t: 15.5 });
  await wait(1200);
  await shot('6-neighbors');

  // 3. Building site, then the finished building must equal the one built directly
  await scene([at(0, 0, 3)]);
  const sum = () =>
      run(() => {
        const p = __g.W.M.get(__g.W.items[0].id).mesh.geometry.attributes.position.array;
        let h = 0;
        for (const v of p) h = (Math.imul(h, 31) + Math.round(v * 1000)) | 0;
        return h;
      }),
    direct = await sum();
  await look({ x: 0, z: 0, d: tall * 3.4, a: 0.5, e: 0.45 }, { t: 15.5 });
  await run(() => {
    const W = __g.W,
      it = W.items[0];
    W.del(it);
    W.sync();
    delete it.id;
    W.add(it);
    W.site([it.id]);
  });
  for (const [n, part] of [['7-site-early', 0.3], ['8-site-late', 0.75]]) {
    await until((part) => ((s) => !s || (s.S && s.t > s.T * part))([...__g.W.sites.values()][0]), 'building site', 30, part);
    await shot(n);
  }
  await until(() => ![...__g.W.sites.values()].some((s) => !s.done), 'site did not finish', 40);
  await wait(3500);
  if ((await sum()) !== direct) bad.push('building after the site differs from the one built directly');

  // 4. What it puts between itself and its neighbors: three pairs further and further apart, then one beside a house
  const gaps = [2, 5, 8],
    wide = size + 18, // no links from row to row
    pairs = gaps.map((g, i) => [at(-w / 2 - g / 2, (i - 1.5) * wide, 3 + i), at(w / 2 + g / 2, (i - 1.5) * wide, 13 + i)]);
  await scene([...pairs.flat(), at(-w / 2 - 2, 1.5 * wide, 6), { t: 'house', x: 5, z: 1.5 * wide, w: 6, d: 7, h: 2, rot: 0, seed: 7 }]);
  await look({ x: 0, z: 0, d: wide * 3.1, a: 0.9, e: 0.7 }, { t: 15.5 });
  await wait(1500);
  await shot('10-connections');
  const links = await run((wide) => __g.W.verbund.L.map((l) => [Math.round(l.a.z / wide + 1.5), l.a.t, l.b.t, !!__g.W.verbund.M.get(l.k)?.mesh]), wide);
  console.log('Connections:', plan.verbund?.[0] === false ? 'none on purpose' : gaps.map((g, i) => `${g} m ${links.some((l) => l[0] === i) ? 'yes' : 'no'}`).join(', ') + ', house ' + (links.some((l) => l[0] === 3) ? 'yes' : 'no'));
  if (plan.verbund?.some((r) => r && r.self) && !links.length) bad.push('has a rule in verbund, but no connection appears at 2, 5 or 8 m');
  if (links.some((l) => !l[3])) bad.push('a connection was planned but not built: ' + links.filter((l) => !l[3]).map((l) => l.slice(1, 3).join(' + ')).join(', '));
  // At a town wall: in its line, leaning on the inside, on the outside
  const step = size + 7;
  await scene([
    { t: 'fort', h: 4.5, d: 2, pts: [[-step * 1.6, 0], [step * 1.6, 0]], seed: 14 },
    at(-step, 0, 3), at(0, -d / 2 - 1.6, 4), at(step, d / 2 + 1.6, 5),
  ]);
  await look({ x: 0, z: 0, d: step * 2.7, a: 0.35, e: 0.55 }, { t: 15.5 });
  await wait(1500);
  await shot('11-wall');
  await look({ x: 0, z: 0, d: step * 2.7, a: 0.35 + Math.PI, e: 0.55 }, { t: 15.5 });
  await shot('11-wall-back');
  await scene([at(0, 0, 3)]);
  await look({ x: 0, z: 0, d: tall * 3.4, a: 0.5, e: 0.45 }, { t: 15.5 });

  // 5. Side panel in English: reports missing translations
  await run(() => {
    document.body.classList.remove('bare');
  });
  if (
    !(await run((t) => {
      const g = __g.TOOLS.find((g) => g.list?.some((e) => e.o?.t === t));
      if (g) __g.setTool(g);
      __g.select(__g.W.items[0]);
      return !!g;
    }, item.t))
  )
    bad.push('no tool in any menu builds this type');
  await wait(3500);
  await shot('9-panel');
  for (const t of await run(() => [...window.__sprache.fehlt])) bad.push('no English for: ' + t);
  for (const e of (await run(() => __g.W.errors)) || []) bad.push('build error: ' + e);
  console.log('Backend:', await run(() => (__g.R.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2')), '\nPictures:', out);
} catch (e) {
  bad.push(e.message);
} finally {
  if (p) bad.push(...p.errors);
  await p?.close();
}
console.log(bad.length ? 'FAILED\n- ' + [...new Set(bad)].join('\n- ') : 'PASSED');
process.exit(bad.length ? 1 : 0);
