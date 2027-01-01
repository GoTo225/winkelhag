// Plays the game like a person and checks the result.
//   node tools/test.mjs                 everything
//   node tools/test.mjs tools saves     only these tests
//   node tools/test.mjs tools --group Hafen     one menu, by its German name
//   --village   also start from a copy of the player's own maps
//   --jobs 2    browsers at the same time    --out DIR   pictures    --root DIR   another working copy
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { ROOT, open, wait } from './browser.mjs';

const args = process.argv.slice(2),
  opt = (n, d) => {
    const i = args.indexOf(n);
    return i < 0 ? d : args.splice(i, 2)[1];
  },
  flag = (n) => args.includes(n) && !!args.splice(args.indexOf(n), 1),
  jobs = +opt('--jobs', 2),
  root = resolve(opt('--root', ROOT)),
  out = resolve(opt('--out', join(tmpdir(), 'winkelhag-test-pictures'))),
  group = opt('--group'),
  village = flag('--village');

const same = async (p, ok, name) => {
    const a = await p.items();
    await p.wait(1500); // saving happens shortly after the last change
    await p.reload();
    let b;
    await ok(name + ': same after reload', async () => a === (b = await p.items()), () => {
      const [x, y] = [a, b].map((t) => JSON.parse(t).map((i) => JSON.stringify(i)));
      return JSON.stringify({ gone: x.filter((i) => !y.includes(i)).slice(0, 3), came: y.filter((i) => !x.includes(i)).slice(0, 3), items: [x.length, y.length] });
    });
  },
  undoRedo = async (p, ok, name, n = 1) => {
    const a = await p.items();
    for (let i = 0; i < n; i++) await p.key('Control+z'), await p.wait(500);
    const b = await p.items();
    for (let i = 0; i < n; i++) await p.key('Control+y'), await p.wait(500);
    await ok(name + ': undo changes, redo restores', async () => a !== b && a === (await p.items()));
  },
  putAway = async (p) => {
    await p.key('Escape');
    await p.key('Escape');
  },
  // Terrain and items as one number, without ids
  sum = (p) =>
    p.run(() => {
      let h = 7;
      for (const v of __g.ter.G) h = (Math.imul(h, 31) + Math.round(v * 400)) | 0;
      for (const c of JSON.stringify(__g.W.items.map(({ id, ...o }) => o))) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
      return [__g.W.items.length, __g.ter.G.length, h].join();
    });

// Copies the link of a map the way a player does and returns the part after the address
const link = async (p, selector) => {
  await p.run(() => {
    window.__link = null;
    navigator.clipboard.writeText = async (t) => void (window.__link = t);
  });
  await p.press('#b-dorf');
  await p.press(selector);
  await p.until(() => !!window.__link, 'link', 10);
  await p.key('Escape');
  return p.run(() => window.__link.slice(window.__link.indexOf('#')));
};

// Places to try a tool that needs water: a grid over the whole picture
const COAST = [240, 340, 440, 540, 640].flatMap((y) => [420, 720, 1020].map((x) => [x, y]));

// Detail mode: put a part on the building the way a player does. Takes the first part of this kind of place from the menu,
// moves the mouse over the picture until the preview fits, and clicks. Returns how many parts the building has then
const attach = async (p, ort, nr = 0) => {
  const [g, k] = await p.run(
    (ort, nr) => {
      const t = [...__g.det.bilder.keys()].filter((t) => t.ort === ort)[nr];
      return [[...document.querySelectorAll('#teile .gr [data-g]')].map((b) => b.dataset.g).find((i) => i !== 'eigen' && (document.querySelector(`#teile [data-g="${i}"]`).click(), !!document.querySelector(`#teile [data-k="${t.k}"]`))), t.k];
    },
    ort,
    nr,
  );
  await p.press(`#teile [data-g="${g}"]`);
  await p.press(`#teile [data-k="${k}"]`);
  const n = await parts(p),
    b = await p.run(() => {
      const V = __g.inp.V,
        q = __g.det.raum(),
        [a, c] = [q.slice(0, 3), q.slice(3)],
        l = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new V(i & 1 ? a[0] : c[0], i & 2 ? a[1] : c[1], i & 4 ? a[2] : c[2]).project(__g.cam)).map((v) => [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight]);
      return [Math.min(...l.map((p) => p[0])), Math.min(...l.map((p) => p[1])), Math.max(...l.map((p) => p[0])), Math.min(document.querySelector('#teile').getBoundingClientRect().top - 12, Math.max(...l.map((p) => p[1])))];
    });
  for (const v of ort === 'boden' ? [0.97, 0.88, 0.8] : ort === 'wand' ? [0.62, 0.5, 0.75] : [0.3, 0.2, 0.42])
    for (const u of [0.5, 0.35, 0.65, 0.25, 0.75, 0.12, 0.9]) {
      const x = b[0] + (b[2] - b[0]) * u,
        y = Math.max(80, b[1]) + (b[3] - Math.max(80, b[1])) * v;
      if (await p.run((x, y) => document.elementFromPoint(x, y)?.id !== 'c', x, y)) continue;
      await p.move(x, y);
      await p.wait(90);
      if ((await p.run(() => __g.det.passt())) !== k) continue;
      await p.click(x, y);
      await p.wait(250);
      if ((await parts(p)) > n) return (attach.at = [x, y]), k;
    }
  return false;
};
const parts = (p) => p.run(() => __g.det.it?.zu?.length || 0),
  // What stands there: every part with its place and the size of its model, or how many found no place
  seated = (p) =>
    p.run(() => {
      const E = [...__g.W.zu.M.values()].sort((a, b) => a.id - b.id);
      return JSON.stringify(E.map((e) => [e.id, e.mesh?.geometry.userData.n, e.L.map((q) => q.s && [q.z.k, ...q.s.p.map((v) => v.toFixed(2)), q.s.f.r.toFixed(2)])]));
    }),
  twice = async (p, x, y) => {
    await p.move(x, y);
    await Promise.all([p.down(), p.up(), p.down(), p.up()]); // without waiting in between, a busy computer would be too slow for a double click
    await p.until(() => __g.det.on, 'detail mode opens on a double click', 5);
    await p.wait(1500); // the camera glides closer
  },
  spot = (p, x, y, z) =>
    p.run(
      (x, y, z) => {
        const v = new __g.inp.V(x, __g.ter.h(x, z) + y, z).project(__g.cam);
        return [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight];
      },
      x,
      y,
      z,
    );

// Counts what lives on the graphics card and in workers. Runs in the page ahead of the game
const COUNTER = `{
  const live = (window.__live = { gpu: 0, workers: [] });
  if (window.GPUDevice)
    for (const [P, make, size] of [[GPUBuffer, 'createBuffer', (d) => d.size], [GPUTexture, 'createTexture', () => 0]]) {
      const create = GPUDevice.prototype[make], destroy = P.prototype.destroy, S = new WeakMap();
      GPUDevice.prototype[make] = function (d) { const o = create.call(this, d); S.set(o, size(d)); live.gpu += size(d); return o; };
      P.prototype.destroy = function () { live.gpu -= S.get(this) || 0; S.delete(this); return destroy.call(this); };
    }
  window.Worker = class extends Worker {
    constructor(u, o) { super(u, o); live.workers.push((this.u = String(u))); }
    terminate() { const i = live.workers.indexOf(this.u); if (i >= 0) live.workers.splice(i, 1); super.terminate(); }
  };
}`,
  // What the game holds on to. gone: buildings that were removed, but that three.js still remembers, with the megabytes of their arrays
  held = (p) =>
    p.run(() => {
      const gone = new Set();
      let bytes = 0;
      for (const { object: o } of __g.R._objects._renderObjects) {
        let r = o;
        while (r.parent) r = r.parent;
        if (r.isScene || gone.has(o)) continue;
        gone.add(o);
        for (const a of Object.values(o.geometry.attributes)) bytes += a.array?.byteLength || 0;
      }
      return { gone: gone.size, mb: bytes / 1048576, gpu: __live.gpu / 1048576, geometries: __g.R.info.memory.geometries, workers: __live.workers };
    });

// Each test: options for the browser, then (page, ok). ok(what, passed, detail) notes a result.
// passed may be a function: it is asked again for a few seconds, because a busy computer answers late
// Helpers for tests that shape one building with its handles
function shaper(p, ok) {
  const put = async (it) => {
      await p.run((it) => {
        const { W } = __g;
        W.items = [];
        W.sync();
        W.add(it);
        W.sync();
        __g.vil.dirt();
        __g.setTool(__g.TOOLS[0]);
        __g.select(W.items[0]);
      }, it);
      await rest();
    },
    rest = async () => {
      await p.until(() => !__g.W.queue.length && !__g.W.T.mv, 'everything stands', 60);
      await p.wait(900);
    },
    item = () => p.run(() => __g.W.items[0]),
    pull = async (name, dx, dy) => {
      const a = await p.run((n) => {
        const r = [...document.querySelectorAll(`#handles button[title^="${n}"]`)].map((b) => b.getBoundingClientRect()).filter((r) => r.width).sort((a, b) => b.y - a.y)[0];
        return r && [r.x + r.width / 2, r.y + r.height / 2];
      }, name);
      if (!a) return ok('handle: ' + name, false);
      await p.move(...a);
      await p.down();
      for (let i = 1; i <= 12; i++) await p.move(a[0] + (dx * i) / 12, a[1] + (dy * i) / 12), await p.wait(30);
      await p.wait(300);
      await p.up();
      await rest();
    };
  return { put, rest, item, pull };
}
const TESTS = {
  // Decorating buildings from close by. Reads the catalogs, so new parts are covered without a change here
  // What the player is offered suits the thing: no front door for a maypole, no plaster color for bare stone
  offers: [
    {},
    async (p, ok) => {
      await p.meadow(60);
      await p.run(() => {
        const { W } = __g;
        for (const o of [
          { t: 'house', x: 0, z: 0, w: 6, d: 7, h: 2, rot: 0, seed: 12, mat: 'putz' },
          { t: 'keep', x: 16, z: 0, w: 7, d: 7, h: 3, rot: 0, seed: 5 },
          { t: 'zMai', x: -14, z: 0, r: 1.6, h: 1, rot: 0, seed: 3 },
          { t: 'steinkreis', x: 0, z: 18, r: 4, h: 1, rot: 0, seed: 3 },
          { t: 'koehler', x: 18, z: 18, w: 8, d: 7, h: 1, rot: 0, seed: 3 },
          { t: 'wall', kind: 'zaun', h: 1, pts: [[-20, -14], [-6, -14]], seed: 2 },
        ])
          W.add(o);
        W.sync();
      });
      await p.until(() => __g.ready(), 'the buildings stand', 60);
      const at = (t) =>
          p.run((t) => {
            __g.det.close();
            __g.select(__g.W.items.find((i) => i.t === t));
            return [...document.querySelectorAll('#sel .opts small')].map((e) => e.textContent).join();
          }, t),
        tabs = (t) =>
          p.run((t) => {
            __g.det.open(__g.W.items.find((i) => i.t === t));
            return [...document.querySelectorAll('#teile .gr button')].map((e) => e.textContent).join();
          }, t);
      const h = await at('house'),
        k = await at('keep'),
        m = await at('koehler');
      await ok('a plastered house has a plaster color', h.includes('Putzfarbe'), h);
      await ok('bare stone has none', k.includes('Dach') && !k.includes('Putzfarbe'), k);
      await ok('a charcoal kiln has neither roof nor plaster to choose', !/Dach|Putzfarbe/.test(m), m);
      const H = await tabs('house');
      await ok('a house can have everything', ['Türen und Tore', 'Fenster', 'Dach', 'Öffnungen', 'Oberflächen'].every((n) => H.includes(n)), H);
      for (const t of ['zMai', 'steinkreis', 'wall']) {
        await at(t);
        const l = await tabs(t);
        await ok(`${t}: no doors, windows, roofs or openings`, /Garten/.test(l) && !/Türen|Fenster|Dach|Öffnungen|Wandschmuck/.test(l), l);
      }
      await p.run(() => __g.det.close());
      // every type still has something to put on it, and hidden conversions stay buildable
      const bare = await p.run(async () => {
        const [{ LISTE }, { passend }, { KATALOG }] = await Promise.all(['umbau-art-liste', 'passend', 'zutat'].map((f) => import(`/src/${f}.js`)));
        return Object.entries(LISTE).filter(([t, l]) => !KATALOG.some((q) => passend({ t }, q)) || l.filter((e) => !e.alt).length < 2).map(([t]) => t);
      });
      await ok('every type is offered parts and two conversions', !bare.length, bare.join());
    },
  ],
  // conversions of a building type: the card with its name in the detail mode
  conversions: [
    {},
    async (p, ok) => {
      await p.meadow(60);
      const list = await p.run(async () => {
        const [{ LISTE }, { verzierbar }, { MENUE, BUILD }, { buildAny, freeCtx }] = await Promise.all(['umbau-art-liste', 'zutat', 'extra', 'world'].map((f) => import(`/src/${f}.js`))),
          types = [...new Set([...MENUE.map((e) => e.o?.t).filter(Boolean), 'house', 'church', 'tower', 'mill', 'wall', 'keep', 'barn'])].filter((t) => verzierbar({ t }) && !['tree', 'path'].includes(t)),
          sum = (g) => {
            let h = g.n;
            for (let i = 0; i < g.n * 12; i++) h = (Math.imul(h, 31) + Math.round(g.D[0][i] * 1000)) | 0;
            return h;
          };
        // every kind of the main types, twice: finite numbers, same result, and the original item stays as it was
        const bad = [];
        for (const it of [{ t: 'house', w: 6, d: 7, h: 2 }, { t: 'church', w: 7, d: 12, h: 3 }, { t: 'tower', r: 2.2, h: 3, top: 'kegel' }, { t: 'mill', r: 2.4, h: 3 }, { t: 'barn', w: 7, d: 9, h: 2 }])
          for (const e of LISTE[it.t])
            for (let a = 1; a <= e.arten.length; a++) {
              const q = { ...it, x: 3, z: -4, rot: 0.6, seed: 12, um: { ei: { [e.k]: a } } },
                was = JSON.stringify(q),
                [m, n] = [0, 1].map(() => buildAny(q, { ...freeCtx, pruef: 1 }));
              if (!m.out.um.ok.length || sum(m) !== sum(n) || JSON.stringify(q) !== was || [...m.D[0].slice(0, m.n * 12)].some((v) => !Number.isFinite(v))) bad.push(`${it.t} ${e.k} ${a}`);
              await new Promise((r) => setTimeout(r));
            }
        return { few: types.filter((t) => (LISTE[t] || []).length < 2), twice: Object.entries(LISTE).filter(([, l]) => new Set(l.map((e) => e.k)).size < l.length).map(([t]) => t), count: types.length, bad };
      });
      await ok('every type that can be decorated has at least two conversions of its own', list.count > 80 && !list.few.length, list.few.join(', ') || list.count);
      await ok('keys are unique within a type', !list.twice.length, list.twice.join(', '));
      await ok('conversions build the same every time', !list.bad.length, list.bad.join(', '));
      await p.run(() => {
        const { W } = __g;
        W.add({ t: 'church', x: 0, z: 0, w: 7, d: 12, h: 3, rot: 0, seed: 12 });
        W.add({ t: 'house', x: 22, z: 0, w: 6, d: 7, h: 2, rot: 0, seed: 3 });
        W.sync();
      });
      await p.until(() => __g.ready(), 'the buildings stand', 60);
      const um = () => p.run(() => JSON.stringify(__g.W.items.find((i) => i.t === 'church').um?.ei ?? null)),
        other = () => p.run(() => __g.W.M.get(__g.W.items.find((i) => i.t === 'house').id).mesh.geometry.id),
        house = await other(),
        still = () => p.until(() => __g.ready(), 'the conversion stands', 60),
        tile = (k) => p.run((k) => ((b) => [b.x + b.width / 2, b.y + b.height / 2])(document.querySelector(`[data-u="${k}"]`).getBoundingClientRect()), k);
      await p.run(() => __g.det.open(__g.W.items.find((i) => i.t === 'church')));
      await p.press('#teile [data-g="eigen"]');
      await ok('the card shows pictures', async () => p.run(() => [...document.querySelectorAll('#teile [data-u]')].every((b) => b.querySelector('img')) && document.querySelectorAll('#teile [data-u]').length > 2));
      await p.shot('card');
      const steps = await p.run(() => __g.steps[0]);
      await p.move(...(await tile('streben')));
      await ok('resting on a picture tries it out', async () => (await um()) === '{"streben":1}');
      await p.move(800, 300);
      await ok('leaving puts it back without a step', async () => (await um()) === 'null' && (await p.run(() => __g.steps[0])) === steps);
      await p.click(...(await tile('kreuzgang')));
      await ok('a click converts', async () => (await um()) === '{"kreuzgang":1}');
      await still();
      await ok('the building has it', async () => p.run(() => __g.W.M.get(__g.det.it.id).out.um.ok.join() === 'kreuzgang'));
      await p.press('#sel [data-us="4"]');
      await ok('its side can be chosen', async () => (await um()) === '{"kreuzgang":[1,4]}');
      await p.click(...(await tile('reiter')));
      await p.press('#sel [data-uv="1"]');
      await ok('its kind can be chosen', async () => (await um()) === '{"kreuzgang":[1,4],"reiter":2}');
      await still();
      await p.shot('church');
      await undoRedo(p, ok, 'conversions', 2);
      await p.click(...(await tile('kreuzgang')));
      await p.key('Delete');
      await ok('Delete takes it back', async () => (await um()) === '{"reiter":2}');
      await still();
      await ok('no other building was rebuilt', (await other()) === house);
      await p.key('Escape');
      await p.key('Escape');
      await same(p, ok, 'conversions');
      // main thread and worker build the same
      await p.until(() => __g.ready() && __g.W.faden?.bereit, 'the church stands after reload', 60);
      const [a, b] = await p.run(async () => {
        const { buildAny, freeCtx } = await import('/src/world.js'),
          it = { ...__g.W.items.find((i) => i.t === 'church'), x: 0, z: 0 },
          [m, n] = [buildAny(it, { ...freeCtx }).geometry(), await __g.W.faden.bild({ it })],
          s = (g) => [...g.attributes.position.array].reduce((h, v) => (Math.imul(h, 31) + Math.round(v * 1000)) | 0, 7);
        return [s(m), s(n)];
      });
      await ok('page and worker build the same', a === b, [a, b]);
    },
  ],
  // Parts that belong to a kind of building: every kind has at least three, and the bar shows them in a tab of their own
  'own-parts': [
    {},
    async (p, ok) => {
      await p.meadow(60);
      const few = await p.run(async () => {
        const { eigene } = await import('./src/zutat-eigen.js'),
          { verzierbar, KATALOG } = await import('./src/zutat.js'),
          { NAMES } = await import('./src/extra.js');
        window.__eigen = eigene;
        const own = ['house', 'barn', 'inn', 'church', 'abbey', 'keep', 'tower', 'ruin', 'wall', 'mill', 'smithy', 'market', ...Object.keys(NAMES)],
          pieces = ['hofbau', 'hofplatz', 'koppel', 'gartenbeet', 'obstgarten']; // of a farm, decorated as a whole
        return { few: own.filter((t) => !pieces.includes(t) && verzierbar({ t }) && eigene({ t }).length < 3), twice: KATALOG.length - new Set(KATALOG.map((t) => t.k)).size, knights: eigene({ t: 'keep' }).length, all: KATALOG.length };
      });
      await ok('every kind of building has at least three parts of its own', !few.few.length, few.few);
      await ok('a castle has at least twenty', few.knights >= 20, few.knights);
      await ok('no key appears twice', !few.twice, few.twice);
      await p.run(() => {
        __g.W.add({ t: 'baecker', x: 0, z: 0, w: 8, d: 6, h: 2, rot: 0, seed: 5 });
        __g.W.add({ t: 'keep', x: 30, z: 0, w: 9, d: 9, h: 3, rot: 0, seed: 6 });
        __g.W.sync();
      });
      await p.until(() => __g.ready(), 'the buildings stand', 60);
      const tab = () => p.run(() => [...document.querySelectorAll('#teile [data-k]')].map((b) => b.dataset.k)),
        want = (i) => p.run((i) => __eigen(__g.W.items[i]).map((t) => t.k), i),
        open = async (i) => {
          await p.run((i) => __g.det.open(__g.W.items[i]), i);
          await p.until(() => __g.det.on, 'the detail mode', 20);
        };
      await open(0);
      await p.press('#teile [data-g="dazu"]');
      const a = await tab();
      await ok('the tab holds what suits the bakery', a.length >= 3 && JSON.stringify(a) === JSON.stringify(await want(0)), a);
      await p.press(`#teile [data-k="${a[0]}"]`);
      await ok('choosing a part stays in the tab', await p.run(() => document.querySelector('#teile [data-g="dazu"]').ariaSelected === 'true'));
      await p.run(() => __g.det.close());
      await open(1);
      const b = await tab();
      await ok('the open tab follows to the next building', JSON.stringify(b) === JSON.stringify(await want(1)) && b[0] !== a[0], b);
    },
  ],
  details: [
    {},
    async (p, ok) => {
      await p.meadow(60);
      await p.run(() => {
        const { W } = __g,
          l = [
            { t: 'house', x: 0, z: 0, w: 7, d: 5.5, h: 2, rot: 0.5, seed: 11 },
            { t: 'house', x: 20, z: 0, w: 6, d: 5, h: 2, rot: 0, seed: 21 },
            { t: 'house', x: 26, z: 0, w: 6, d: 5, h: 2, rot: 0, seed: 22 },
            { t: 'tower', x: -14, z: 0, r: 2, h: 3, top: 'kegel', seed: 4 },
            { t: 'fest', x: 0, z: -34, r: 12, lv: 1, rot: 0, seed: 9 },
            { t: 'fort', h: 4.5, d: 2, pts: [[-16, 16], [16, 18]], seed: 3 },
            { t: 'baumhaus', x: 26, z: 18, r: 2.4, h: 3, rot: 0, seed: 3 },
            { t: 'baumhaus', x: 38, z: 18, r: 2.4, h: 3, rot: 0, seed: 8 },
          ];
        for (const o of l) W.add(o);
        W.sync();
      });
      await p.until(() => __g.ready(), 'the buildings stand', 60);
      // every building with its neighbors' links, gap fillers and town wall pieces
      const built = () => p.run(() => Object.fromEntries(['W', 'verbund', 'fuge', 'btw'].flatMap((k) => [...(k === 'W' ? __g.W : __g.W[k]).M].map(([id, m]) => [k + ' ' + id, m.mesh?.geometry.id ?? 0]))));
      // what buildings add to each other comes a moment after them
      let shell = await built();
      for (let i = 0; i < 20; i++) {
        await p.wait(1000);
        const next = await built();
        if (JSON.stringify(next) === JSON.stringify(shell)) break;
        shell = next;
      }
      // entry by double click, one part of each kind of place
      await twice(p, ...(await spot(p, 0, 2.5, 0)));
      await ok('double click opens the detail mode', await p.run(() => __g.det.on && __g.det.it.x === 0 && !document.querySelector('#teile').hidden));
      const put = [];
      for (const ort of ['wand', 'dach', 'first', 'boden']) {
        if (!(await p.run((o) => [...__g.det.bilder.keys()].some((t) => t.ort === o), ort))) continue;
        const k = await attach(p, ort);
        await ok('a part can be placed: ' + ort, k !== false);
        const n = await parts(p);
        if (k) await p.click(...attach.at);
        await p.wait(250);
        await ok('a second click adds nothing: ' + ort, (await parts(p)) === n);
        if (k) put.push(k);
        await p.key('Escape');
      }
      await ok('every part is one step', (await p.run(() => __g.steps[0])) === put.length, await p.run(() => __g.steps));
      await ok('all placed parts are seated', async () => (await p.run(() => __g.W.zu.M.get(__g.det.it.id).L.filter((e) => e.s && (e.mesh || e.anim?.length)).length)) === put.length);
      await undoRedo(p, ok, 'parts', 2);
      await ok('undo stays in the detail mode', await p.run(() => __g.det.on));
      // choose, change, copy, remove
      const at = await p.run(() => {
        const L = __g.W.zu.M.get(__g.det.it.id).L,
          l = [];
        for (let y = 90; y < innerHeight - 190; y += 14) for (let x = 200; x < innerWidth - 270; x += 14) {
          const z = __g.det.teilBei({ clientX: x, clientY: y }); // only where no wall hides it
          if (z) l.push([x, y, L.findIndex((e) => e.z === z)]);
        }
        const n = l.map((q) => q[2]).sort((a, b) => l.filter((r) => r[2] === b).length - l.filter((r) => r[2] === a).length)[0],
          m = l.filter((q) => q[2] === n);
        return m[m.length >> 1];
      });
      await p.click(at[0], at[1]);
      await ok('a click selects a placed part', async () => await p.run(() => !!__g.det.sel));
      if (await p.run(() => !!__g.det.sel)) {
        const j = () => p.run(() => JSON.stringify(__g.det.sel)),
          a = await j();
        await p.press('#sel [data-d="wurf"]');
        await ok('reroll changes the part', a !== (await j()));
        if (await p.run(() => document.querySelectorAll('#sel [data-v]').length > 1)) {
          await p.press('#sel [data-v="1"]');
          await ok('variant is saved', (await p.run(() => __g.det.sel.v)) === 1);
        }
        const n = await parts(p);
        await p.key('Delete');
        await ok('Delete removes it', (await parts(p)) === n - 1);
        await p.key('Control+z');
        await ok('undo brings it back', async () => (await parts(p)) === n);
        // older villages hold parts stacked in one place, only one of them can be seen
        await p.run((n) => {
          const { it } = __g.det;
          window.kept = it.zu;
          it.zu = [...it.zu, { ...it.zu[0], s: 77 }];
          __g.det.nach();
          __g.det.waehle(it.zu[n]);
        }, n);
        await p.key('Delete');
        await ok('stacked parts go together', async () => (await parts(p)) === n - 1, [n, await parts(p)]);
        // the last part of a building has to disappear from the picture as well
        await p.run(() => {
          const { it } = __g.det;
          it.zu = window.kept.slice(0, 1);
          __g.det.nach();
          __g.det.waehle(it.zu[0]);
        });
        await p.key('Delete');
        await ok('the last part disappears', async () => await p.run(() => !__g.det.it.zu && !__g.W.zu.M.get(__g.det.it.id)?.L.length && !__g.W.s.children.some((m) => m.userData.zu)));
        await p.run(() => {
          __g.det.it.zu = window.kept;
          __g.det.nach();
        });
      }
      await p.key('Escape');
      await p.key('Escape');
      await ok('Escape leads back', async () => await p.run(() => !__g.det.on && !document.body.classList.contains('detail')));
      const after = await built(),
        moved = [...new Set([...Object.keys(shell), ...Object.keys(after)])].filter((k) => shell[k] !== after[k]);
      await ok('no building was rebuilt', !moved.length, moved.map((k) => `${k}: ${shell[k]} > ${after[k]}`).join('; '));
      // other buildings: joined houses, tower, fort, wall
      const again = async (x, z, name, orte, y = 2.2) => {
        await p.key('Escape');
        await p.look({ x, z, d: 44, a: 0, e: 0.6 });
        await p.wait(700);
        await twice(p, ...(await spot(p, x, y, z)));
        for (const o of orte) await ok(`${name}: ${o}`, (await attach(p, o)) !== false);
        await p.shot(name.replace(' ', '-'));
        if (await p.run(() => __g.det.on)) await p.press('#teile [data-a="fertig"]');
      };
      await again(20, 2.5, 'joined house', ['wand', 'dach']);
      await again(-14, 0, 'round tower', ['wand', 'boden']);
      await again(0, 17, 'town wall', ['wand'], 2);
      const f = await p.run(() => {
        const v = [...__g.W.virt.values()].filter((q) => q.r && __g.W.get(q.of)?.t === 'fest' && __g.W.M.get(q.id)?.mesh);
        const q = v.sort((a, b) => b.z - a.z)[0];
        return q && [q.x, q.z];
      });
      if (f) await again(f[0], f[1], 'castle', ['wand'], 3);
      await p.until(() => __g.ready() && ![...__g.W.zu.M.values()].some((e) => e.einzeln), 'parts are one model again', 20);
      const a = await seated(p);
      await ok('all parts found their place', !a.includes('null'), a);
      await same(p, ok, 'details');
      await p.until(() => __g.ready(), 'parts stand after reload', 20);
      const c = await seated(p);
      // heights are stored in steps of a few millimetres
      const numbers = (s) => JSON.parse(s).map((e) => [e[1], e[2].map((q) => q?.slice(1).map(Number))]).flat(4);
      await ok('details stand the same after reload', numbers(a).length === numbers(c).length && numbers(a).every((v, i) => Math.abs(v - numbers(c)[i]) < 0.03), [a, c]);
      // a larger house: the parts sit on the new walls
      const wide = await p.run(() => {
        const { W } = __g,
          it = W.items.find((i) => i.x === 0 && i.t === 'house');
        it.w += 2.4;
        it.h = 3;
        W.sync(it);
        return it.id;
      });
      await p.until(() => __g.ready() && __g.W.hand === false, 'the larger house stands', 30);
      await p.wait(400);
      const gaps = () => p.run((id) => {
        const { W, inp } = __g,
          E = W.zu.M.get(id),
          V = inp.V;
        return E.L.map((e) => {
          if (!e.s) return e.z.k + ' lost';
          if (e.s.erde || e.t.ort === 'first') return 0;
          const n = new V(...e.s.n),
            rc = inp.aim({ clientX: 1, clientY: 1 });
          rc.ray.origin.set(...e.s.p).addScaledVector(n, 1);
          rc.ray.direction.copy(n).negate();
          const m = W.M.get(id).mesh;
          m.geometry.setDrawRange(0, Infinity);
          const h = rc.intersectObject(m, false)[0];
          return h ? +(h.distance - 1).toFixed(2) : e.z.k + ' in the air';
        });
      }, wide);
      const gap = await gaps(),
        fits = gap.every((v) => Math.abs(v) < 0.45);
      // on failure also tell what is built there and whether the parts find their place later
      const more = fits ? '' : await p.run((id) => { const { W } = __g, m = W.M.get(id); return JSON.stringify([W.queue.length, W.zu.offen, !!W.zu.job, m.grow, !!m.roh, W.get(id).w, W.get(id).zu.map((z) => z.k), W.faden?.zahl]); }, wide);
      if (!fits) await p.wait(2500);
      await ok('parts follow a larger house', fits, fits ? '' : [gap, 'later', await gaps(), more].join(' | '));
      // moving takes them along
      const b = await seated(p);
      await p.run((id) => {
        const { W } = __g,
          it = W.items.find((i) => i.id === id);
        it.x += 3;
        W.sync(it);
      }, wide);
      await p.until(() => __g.ready(), 'the moved house stands', 30);
      await ok('parts move with the house', async () => b !== (await seated(p)));
      await p.key('Escape');
      await p.shot('details');
    },
  ],
  // Surfaces: preview at the pointer, one side, whole building, color alone, dice, and castles made of many pieces
  surfaces: [
    {},
    async (p, ok) => {
      // Plans alone: every material on very different buildings
      const plans = await p.run(async () => {
        const [{ buildAny, freeCtx }, F, { TEILWERK }] = await Promise.all(['world', 'umbau-flaeche', 'geo'].map((f) => import(`./src/${f}.js`))),
          c = { ...freeCtx, bs: [], ws: [] },
          bad = [];
        for (const o of [{ t: 'house', w: 7, d: 6, h: 2, mat: 'fach' }, { t: 'house', w: 7, d: 6, h: 2, mat: 'stein' }, { t: 'barn', w: 9, d: 7, h: 1 }, { t: 'tower', r: 2, h: 3, top: 'kegel' }, { t: 'church', w: 7, d: 13, h: 2 }, { t: 'mill', r: 2.4, h: 3 }, { t: 'rathaus', w: 11, d: 9, h: 3 }, { t: 'baumhaus', r: 2.4, h: 3 }]) {
          const it = { x: 3, z: 5, rot: 0.3, id: 1, seed: 2, ...o };
          for (const k in F.STOFFE) {
            const make = () => buildAny({ ...it, um: { fl: { l: F.gruppen[F.STOFFE[k].o].map((o) => ({ o, m: k })) } } }, c),
              [a, b] = [make(), make()];
            if ([a, b].some((g) => g.D.slice(0, 3).some((D, i) => D.subarray(0, g.n * [12, 16, 6][i]).some((v) => !Number.isFinite(v))))) bad.push(`${o.t} ${k}: NaN`);
            if (a.n !== b.n || a.D[0].subarray(0, a.n * 12).some((v, i) => v !== b.D[0][i])) bad.push(`${o.t} ${k}: same input, different result`);
          }
          const g = buildAny(it, c);
          if (!g.D[3].subarray(0, g.n).some((v) => ((v >> 8) & 15) === TEILWERK.dach)) bad.push(o.t + ': no roof found');
        }
        return bad;
      });
      await ok('every material builds, always the same', !plans.length, plans);
      await p.meadow(60);
      await p.run(() => {
        const { W } = __g;
        W.add({ t: 'house', x: 0, z: 0, w: 7, d: 7, h: 2, rot: 0, seed: 61, mat: 'fach', roof: 'ziegel' });
        W.add({ t: 'fest', x: 0, z: -40, r: 12, lv: 1, rot: 0, seed: 9 });
        W.sync();
      });
      await p.until(() => __g.ready(), 'the buildings stand', 60);
      await p.wait(1500);
      const um = () => p.run(() => __g.W.items[0].um?.fl?.l || []),
        open = async (i, view) => {
          await p.run((i) => __g.det.open(__g.W.items[i]), i);
          await p.until(() => __g.det.on, 'detail mode opens', 8);
          await p.look(view);
          await p.wait(1500);
          await p.press('#teile [data-g]', 'Oberflächen');
        },
        // a place on the picture whose preview meets the condition
        find = async (test) => {
          for (let y = 160; y < 700; y += 45)
            for (let x = 500; x < 1100; x += 60) {
              await p.move(x, y);
              await p.wait(40);
              if (await p.run((t) => ((z) => !!z && new Function('s', 'return ' + t)(z.s))(__g.det.flaeche.ziel), test)) return [x, y];
            }
          throw new Error('no place for ' + test);
        };
      await open(0, { x: 0, z: 0, d: 18, a: 0.1, e: 0.3 });
      await p.press('#teile [data-fl=quader]');
      const front = await find('s.n[2] > 0.9');
      await p.wait(400);
      await ok('preview before the click, nothing stored', async () => !(await um()).length && (await p.run(() => __g.det.flaeche.vorschau)) === 1);
      const count = () => p.run(() => __g.W.M.get(__g.W.items[0].id).mesh.geometry.userData.n),
        n0 = await count();
      await p.shot('surfaces-preview');
      await p.click(...front);
      await p.until(() => __g.ready() && !__g.det.flaeche.vorschau, 'the new wall stands', 20);
      await ok('nothing pops up again after the preview', await p.run(() => __g.W.M.get(__g.W.items[0].id).grow === null));
      await ok('a click changes one side', async () => ((l) => l.length === 1 && l[0].m === 'quader' && l[0].p)(await um()) && n0 !== (await count()));
      await undoRedo(p, ok, 'one side');
      await p.press('#sel [data-c=ocker]');
      await p.press('#teile [data-fl=farbe]');
      await p.click(...front);
      await p.wait(800);
      await ok('color alone keeps the material', async () => ((l) => l.length === 1 && l[0].m === 'quader' && l[0].c === 'ocker')(await um()));
      await p.press('#teile [data-fl=ranken]');
      await p.press('#sel [data-z="1"]');
      await p.click(...front);
      await p.wait(800);
      await ok('the switch takes the whole building', async () => ((l) => l.length === 1 && l[0].o === 'wand' && !l[0].p)(await um()));
      await p.press('#teile [data-fl=weg]');
      await p.press('#sel [data-z="0"]');
      await p.click(...front);
      await p.wait(800);
      await ok('one side goes back alone', async () => ((l) => l.length === 2 && l[1].x === 1)(await um()));
      await p.press('#teile [data-rt=dach]');
      await p.press('#teile [data-fl=stroh]');
      await p.click(...(await find('s.o === "dach"')));
      await p.wait(800);
      await p.press('#teile [data-rt=holz]');
      await p.press('#teile [data-fl=bemalt]');
      await p.click(...(await find('s.o === "balken"')));
      await p.wait(800);
      await ok('roof and beams', async () => ((l) => l.some((e) => e.m === 'stroh') && l.some((e) => e.o === 'balken'))(await um()));
      await p.press('#sel button', 'Überrasch mich');
      await p.wait(1500);
      await ok('the dice dress the whole building', async () => ((l) => l.length > 3 && l.every((e) => !e.p))(await um()));
      await p.shot('surfaces');
      await undoRedo(p, ok, 'dice');
      await p.key('Escape');
      await p.key('Escape');
      await p.until(() => !__g.det.on, 'detail mode closes', 5);
      // a castle: one side of one tower, all other pieces stay
      await open(1, { x: 0, z: -40, d: 34, a: 0.4, e: 0.5 });
      await p.press('#teile [data-rt=wand]');
      await p.press('#teile [data-fl=rauten]');
      const pieces = () => p.run(() => Object.fromEntries([...__g.W.virt.values()].filter((v) => v.of === __g.W.items[1].id).map((v) => [v.id, __g.W.M.get(v.id)?.mesh?.geometry.id ?? 0]))),
        castle = await find('s.p[1] > 1');
      await p.wait(600);
      const a = await pieces();
      await p.click(...castle);
      await p.until(() => __g.ready() && !__g.det.flaeche.vorschau, 'the castle stands again', 40);
      const b = await pieces(),
        changed = Object.keys(a).filter((k) => a[k] !== b[k]).length;
      await ok('a castle rebuilds only the pieces nearby', changed > 0 && changed < Object.keys(a).length * 0.6, [changed, Object.keys(a).length]);
      await p.shot('surfaces-castle');
      await p.key('Escape');
      await p.key('Escape');
      await ok('no errors', !(await p.run(() => __g.W.errors))?.length);
      await same(p, ok, 'surfaces');
    },
  ],
  // Every tool of every menu, read from the game, so new ones are covered without a change here
  tools: [
    {},
    async (p, ok) => {
      const groups = await p.run(() => __g.TOOLS.filter((g) => g.list?.length).map((g, i) => ({ i: __g.TOOLS.indexOf(g), name: g.name, list: g.list.map((t) => t.name) })));
      let built = 0;
      for (const g of groups.filter((g) => !group || g.name === group)) {
        await p.meadow(70);
        const dead = [];
        let coast = false;
        for (let t = 0; t < g.list.length; t++) {
          await p.run((i) => __g.setTool(__g.TOOLS[i]), g.i);
          await p.press(`#sub button[data-i="${t}"]`);
          const before = await p.items(),
            ground = await sum(p),
            x = 380 + (t % 5) * 200,
            y = 230 + (Math.floor(t / 5) % 4) * 105;
          await p.drag([[x, y], [x + 50, y + 25], [x + 110, y + 50]], 5);
          if (before === (await p.items()) && ground === (await sum(p))) {
            // some tools need water, a shore or more room: try a few places on a coast
            if (!coast) await p.newMap('kueste-normal-ohne-7'), await p.look({ x: 0, z: 0, d: 150, a: 0, e: 1.2 }, { t: 15 }), await p.wait(500);
            coast = true;
            await p.run((i) => __g.setTool(__g.TOOLS[i]), g.i);
            await p.press(`#sub button[data-i="${t}"]`);
            const a = (await p.items()) + (await sum(p));
            let done = false;
            for (const [x, y] of COAST) {
              await p.drag([[x, y], [x + 60, y + 50], [x + 130, y + 12]], 6);
              if ((done = a !== (await p.items()) + (await sum(p)))) break;
            }
            if (!done) dead.push(g.list[t]);
          }
          built++;
        }
        await putAway(p);
        await p.until(() => !__g.W.queue.length, 'building ' + g.name, 60);
        const errors = (await p.run(() => __g.W.errors)) || [];
        await ok(`${g.name}: ${g.list.length} tools build something`, !dead.length && !errors.length, [...new Set([...dead, ...errors])].join('; '));
        await p.shot('tools-' + g.i);
        await same(p, ok, g.name);
      }
      await ok('tools found', built > (group ? 0 : 40), built);
    },
  ],
  // Openings cut into finished buildings: passages, arcades, niches, windows, doors. Reads the catalog
  staircase: [
    {},
    async (p, ok) => {
      await p.meadow(60);
      await p.run(() => {
        const { W } = __g;
        for (const o of [
          { t: 'hill', x: -29, z: 0, r: 9, h: 3, seed: 2 },
          { t: 'house', x: 0, z: 0, w: 9, d: 6, h: 2, rot: 0.3, seed: 101, mat: 'fach' },
          { t: 'house', x: 18, z: 0, w: 9, d: 6, h: 3, rot: 0, seed: 116, mat: 'stein' },
          { t: 'house', x: 36, z: 0, w: 9, d: 6, h: 2, rot: 0, seed: 100, mat: 'stein' },
          { t: 'house', x: -20, z: 0, w: 9, d: 6, h: 2, rot: 0, seed: 118, mat: 'fach' },
          { t: 'tower', x: 0, z: 20, r: 2.2, h: 5, top: 'kegel', seed: 4 },
          { t: 'wall', pts: [[20, 24], [34, 24], [34, 38]], h: 6, d: 2, tt: 'acht', seed: 3 },
        ])
          W.add(o);
        W.sync();
      });
      await p.until(() => __g.ready(), 'buildings', 90);
      await p.wait(1500);
      // 1. path and steps for many wishes: same twice, no gap between the steps, on the wall, all kinds without NaN
      const r = await p.run(async () => {
        const [O, Z, { baue, TEIL }] = await Promise.all(['zutat-ort', 'treppenzug-weg', 'zutat'].map((f) => import(`./src/${f}.js`))),
          { W } = __g,
          T = TEIL.get('treppenzug'),
          bad = [],
          seen = { plans: 0, corner: 0, bend: 0, arc: 0 },
          far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
          foot = (S, x, z, dx, dz) => {
            const h = O.strahl(S, [x, S.F.y + 1.2, z], [dx, 0, dz], 20);
            if (!h) return null;
            const [px, pz] = Z.lokal(S.F, x + dx * h.t, z + dz * h.t),
              n = Z.lokal({ ...S.F, x: 0, z: 0 }, h.n[0], h.n[2]);
            return { p: [px, __g.ter.h(x + dx * (h.t - 0.5), z + dz * (h.t - 0.5)) - S.F.y, pz], n: [n[0], 0, n[1]] };
          };
        for (const it of W.items) {
          if (it.t === 'hill') continue;
          const S = O.szene(W, it),
            m = it.pts ? [it.pts[1][0], it.pts[1][1]] : [it.x, it.z];
          let n = 0;
          for (const a of it.pts ? [-1.57, -1.2] : [0.3, 1.3, 2.6, 3.6, 4.4, 5.6]) {
            const c = [Math.cos(a), Math.sin(a)],
              f = foot(S, m[0] + c[0] * 11, m[1] + c[1] * 11, -c[0], -c[1]);
            if (!f) continue;
            for (const w of [7, -7]) {
              const v = seen.plans % T.arten.length,
                z = { k: 'treppenzug', s: 5, ...f, w, h: f.p[1] + 2.8, v },
                q = Z.plan(S, z, {});
              if (!q.T) continue;
              n++;
              seen.plans++;
              if (Math.sign(q.w) !== Math.sign(w)) bad.push(it.t + ' wrong direction');
              const again = Z.plan(S, z, {});
              if (JSON.stringify(q.T.map((t) => [t.in, t.aus, t.y])) !== JSON.stringify(again.T.map((t) => [t.in, t.aus, t.y]))) bad.push(it.t + ' differs the second time');
              q.T.forEach((t, i) => {
                if (t.eben && t.e?.k === 'k') seen.corner++;
                else if (t.e?.k === 'k') seen.bend++;
                const o = q.T[i + 1];
                if (o && far(t.aus.at(-1), o.aus[0]) > 0.05) bad.push(`${it.t} ${it.seed} gap ${far(t.aus.at(-1), o.aus[0]).toFixed(2)}`);
                if (o && (o.y - t.y < -0.01 || o.y - t.y > 0.24)) bad.push(`${it.t} ${it.seed} step ${(o.y - t.y).toFixed(2)}`);
              });
              if (it.t === 'tower' && q.P.some((e) => e.k === 'b')) seen.arc++;
              const s = T.sitz(S, z),
                g = s && baue(S, T, z, s, s.f, true).geometry();
              if (!g || ![...g.attributes.position.array].every(Number.isFinite)) bad.push(it.t + ' kind ' + v + ' broken');
            }
          }
          if (!n) bad.push(it.t + ' ' + it.seed + ' takes no staircase');
        }
        return { bad, seen };
      });
      await ok('steps join without gaps on every building', !r.bad.length && r.seen.plans > 25, JSON.stringify(r).slice(0, 900));
      await ok('corners get landings, towers wind', r.seen.corner > 0 && r.seen.arc > 0, r.seen);
      // 2. drawn by hand around the corner
      const id = await p.run(() => ((it) => (__g.det.open(it), it.id))(__g.W.items.find((i) => i.seed === 100))),
        zu = () => p.run((id) => JSON.stringify(__g.W.byId.get(id).zu || []), id),
        at = (x, y, z) => p.run((x, y, z) => ((v) => [((v.x + 1) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2])(__g.cam.position.clone().set(x, __g.ter.h(x, z) + y, z).project(__g.cam)), x, y, z);
      await p.until(() => __g.det.on, 'detail mode', 8);
      await p.look({ x: 36, z: 0, d: 27, a: 0.7, e: 0.3 });
      await p.wait(1200);
      await p.press('#teile [data-g]', 'Treppen und Vorbauten');
      await p.press('#teile [data-k=treppenzug]');
      await p.move(...(await at(38, 0.3, 3)));
      await p.wait(600);
      await p.down();
      for (const [x, y, z] of [[39.3, 0.8, 3], [40.5, 1.3, 2], [40.5, 2, 0], [40.5, 2.5, -1]]) await p.move(...(await at(x, y, z)), 4), await p.wait(350);
      const shown = await p.run(() => JSON.stringify(__g.det.zugVor.z));
      await p.shot('staircase-drag');
      await p.up();
      await p.wait(700);
      const list = JSON.parse(await zu());
      await ok('releasing builds exactly what was shown', list.length === 1 && JSON.stringify(list[0]) === shown && list[0].w > 3, JSON.stringify([shown, list]));
      await undoRedo(p, ok, 'staircase');
      await p.key('Escape');
      await p.press('#teile [data-a="fertig"]');
      await p.shot('staircase');
      // 3. moves with the building, is walked on, survives a reload
      const lauf = () => p.run((id) => ((e) => e && [e.s?.plan?.w.toFixed(2), e.s?.plan?.T.length, e.out?.lauf?.[0].map((v) => +v.toFixed(2))])(__g.W.zu.M.get(id)?.L[0]), id),
        a = await lauf();
      await same(p, ok, 'staircase');
      await p.until(() => __g.ready(), 'loaded', 60);
      await p.wait(1500);
      const c = await lauf();
      await ok('it stands the same after loading', a && JSON.stringify(a) === JSON.stringify(c), JSON.stringify([a, c]));
      await p.run((id) => ((it) => ((it.x += 3), __g.W.sync()))(__g.W.byId.get(id)), id);
      await p.until(() => __g.ready(), 'moved', 60);
      await p.wait(1500);
      const b = await lauf();
      await ok('moving the building takes the staircase along', b && c[0] === b[0] && c[1] === b[1] && Math.abs(b[2][0] - c[2][0] - 3) < 0.1, JSON.stringify([c, b]));
      // 4. somebody is on it: a figure well above the ground right at the steps
      const met = await p.until(
        (id) => {
          const l = __g.W.zu.M.get(id).L[0].out.lauf;
          return __g.life.extra.some((e) => e.wo?.().some((f) => l.some((q) => q[1] > l[0][1] + 0.6 && Math.hypot(q[0] - f[0], q[1] - f[1], q[2] - f[2]) < 0.6)));
        },
        'somebody on the staircase',
        60,
        id,
      ).then(() => 1, () => 0);
      await ok('villagers use it', met);
    },
  ],
  openings: [
    {},
    async (p, ok) => {
      // 1. every kind of every entry on three of eleven buildings: repeatable, no NaN, nothing open to the empty inside
      const keys = await p.run(async () => (await import('./src/umbau-loch.js')).LOECHER.map((t) => t.k)),
        r = { bad: new Set(keys).size < keys.length ? ['key used twice'] : [], cut: 0 };
      // one call per entry, the last one for pairs: a single one would take too long to answer
      const part = async (key) => {
        const [{ buildAny, freeCtx }, L, { Frame }, { strahl }, { MENUE }] = await Promise.all(['world', 'umbau-loch', 'geo', 'zutat-ort', 'extra'].map((f) => import(`./src/${f}.js`))),
          bad = [],
          menu = (t) => {
            const e = MENUE.find((e) => e.o?.t === t);
            return { h: 1, w: e.w, d: e.d, seed: 7, ...e.o };
          },
          houses = [
            { t: 'house', w: 10, d: 6, h: 3, seed: 14 },
            { t: 'barn', w: 9, d: 6, h: 1, seed: 7 },
            menu('gradier'),
            { t: 'house', w: 10, d: 6, h: 3, seed: 13 },
            { t: 'tower', r: 3, h: 4, top: 'kegel', seed: 4 },
            menu('forsthaus'),
            { t: 'speicher', w: 8, d: 9, h: 3, seed: 7 },
            { t: 'keep', w: 9, d: 9, h: 4, seed: 7 },
            menu('raeucherei'),
            { t: 'house', w: 10, d: 6, h: 2, seed: 12 },
            { t: 'house', w: 9, d: 6, h: 2, seed: 18 },
          ].map((o) => ({ x: 0, z: 0, rot: 0, id: 1, ...o })),
          F = new Frame(0, freeCtx.y0, 0, 0),
          scene = (g) => L.szeneVon([L.flaechen(g)], freeCtx.h, F, g.out),
          base = houses.map((it) => ({ it, S: scene(buildAny(it, { ...freeCtx })) })),
          make = (it, off) => buildAny({ ...it, um: { off } }, { ...freeCtx }),
          sum = (g) => {
            let h = g.n;
            for (const D of [g.P, g.A, g.N]) for (const q of D) (h = (Math.imul(h, 31) + Math.round(q * 1000)) | 0), Number.isFinite(q) || (h = NaN);
            return h;
          },
          // look in from outside at many angles: every ray ends on something inside the opening
          leaks = (T, l) => {
            const f = new Frame(l.x, l.y, l.z, l.r);
            let k = 0;
            for (let i = 0; i < 90; i++) {
              const u = (((i * 0.618) % 1) - 0.5) * l.w * 0.8,
                y = l.h * (0.08 + 0.6 * ((i * 0.382) % 1)),
                d = [(((i * 0.271) % 1) - 0.5) * 1.6, (((i * 0.733) % 1) - 0.5) * 0.9, -1],
                n = Math.hypot(...d),
                e = f.p(u, y, 0.02),
                q = f.p(u + d[0], y + d[1], 0.02 - 1),
                h = strahl(T, e, [0, 1, 2].map((j) => (q[j] - e[j]) / n), 40, false),
                w = h ? 0.02 - h.t / n : -99,
                side = h ? Math.abs(u + (d[0] * h.t) / n) > l.w / 2 + 0.25 : true;
              if (l.durch ? w > -l.D && side : w < -l.D - 0.12 || side) k++;
            }
            return k;
          };
        // and the wall around it is closed: nowhere deeper than before
        const around = (S, T, l) => {
          const f = new Frame(l.x, l.y, l.z, l.r),
            deep = (S, u, y) => {
              const e = f.p(u, y, 1.2),
                h = strahl(S, e, l.n.map((v) => -v), 40, false);
              return !h || h.t > 2.1;
            };
          let k = 0;
          for (let u = l.w / 2 + 0.3; u < l.w / 2 + 2; u += 0.15)
            for (const s of [-u, u]) for (let y = 0.25; y < l.h + 0.8; y += 0.6) k += deep(T, s, y) && !deep(S, s, y);
          return k;
        };
        let cut = 0,
          turn = L.LOECHER.findIndex((t) => t.k === key);
        const place = (S, t, v, N = [0, 0, 1]) => L.suche(S, { k: t.k, v }, [N[0] * S.b[3], L.mass({ k: t.k, v }).unten ? 0.2 : t.k === 'loggia' ? 3 : 1, N[2] * S.b[5]], N, 5, 30);
        for (const t of L.LOECHER.filter((t) => t.k === key))
          for (const v of t.arten.keys()) {
            turn++;
            for (let i = 0, n = 0; i < base.length && n < 3; i++) {
              const { it, S } = base[(turn + i) % base.length],
                o = place(S, t, v);
              if (!o) continue;
              n++;
              const z = L.merken(F, { k: t.k, v, s: 5 }, o),
                at = `${t.k} ${v} on ${it.t} ${it.seed}`,
                a = make(it, [z]),
                h = sum(a),
                l = a.out.loch?.[0];
              if (Number.isNaN(h)) bad.push(at + ': NaN');
              if (n === 1 && h !== sum(make(it, [z]))) bad.push(at + ': differs between two runs');
              if (!l) {
                bad.push(at + ': lost its place');
                continue;
              }
              cut++;
              const T = scene(a),
                k = leaks(T, l),
                m = around(S, T, l);
              if (k) bad.push(`${at}: ${k} rays leave the opening`);
              if (m > 1) bad.push(`${at}: ${m} holes in the wall beside it`);
            }
          }
        // a second opening keeps out of the first, around the corner too
        let pairs = 0;
        for (const { it, S } of key ? [] : base) {
          const o = place(S, L.LOCH.get('durchgang'), 0);
          if (!o) continue;
          const z = L.merken(F, { k: 'durchgang', v: 0, s: 5 }, o),
            T = scene(make(it, [z]));
          for (const k of ['brunnenloch', 'mauernische', 'tuerloch'])
            for (const N of [[1, 0, 0], [-1, 0, 0], [0, 0, 1]]) {
              const o = place(T, L.LOCH.get(k), 0, N);
              if (!o) continue;
              const a = make(it, [z, L.merken(F, { k, v: 0, s: 6 }, o)]);
              pairs++;
              if (a.out.loch.length < 2) bad.push(`${k} beside a passage on ${it.t}: lost its place`);
              for (const l of a.out.loch) if (leaks(scene(a), l)) bad.push(`${k} beside a passage on ${it.t}: ${l.k} is open`);
            }
        }
        if (!key && pairs < 12) bad.push(`only ${pairs} pairs found a place`);
        return { bad, cut };
      };
      for (const k of [...keys, null]) {
        const e = await p.run(part, k);
        r.bad.push(...e.bad);
        r.cut += e.cut;
      }
      await ok(`${r.cut} openings are repeatable and closed inside`, !r.bad.length, r.bad.slice(0, 12).join('; '));
      // 2. by hand: a passage through a house, its undo, another kind, moving, removing
      await p.meadow(60);
      await p.run(() => {
        __g.W.add({ t: 'house', x: 0, z: 0, w: 8, d: 6, h: 2, rot: 0, seed: 13 });
        __g.W.add({ t: 'house', x: 20, z: 0, w: 8, d: 6, h: 2, rot: 0, seed: 12 });
        __g.W.sync();
      });
      await p.until(() => __g.ready(), 'the house stands', 60);
      await twice(p, ...(await spot(p, 0, 2.5, 0)));
      const off = () => p.run(() => JSON.stringify(__g.det.it?.um?.off || [])),
        there = (n) => p.until((n) => __g.ready() && (__g.W.M.get(__g.det.it.id).out.loch || []).length === n, `${n} openings stand`, 20, n);
      await p.press('#teile [data-loch]');
      await p.press('#teile [data-o="durchgang"]');
      let q = await spot(p, 0.4, 1.2, 3);
      await p.move(...q);
      await p.until(() => __g.det.passt() === 'durchgang', 'the preview finds a place', 10);
      await ok('the preview changes nothing', (await off()) === '[]');
      await p.shot('openings-preview');
      await p.click(...q);
      await there(1);
      await ok('a click cuts one passage in one step', (await p.run(() => [__g.steps[0], __g.det.it.um.off.length].join())) === '1,1');
      const one = await off();
      await p.key('Control+z');
      await there(0);
      await ok('undo closes the wall', await p.run(() => __g.det.on && !__g.det.it.um));
      await p.key('Control+y');
      await there(1);
      await ok('redo cuts it again', (await off()) === one);
      const mouth = () =>
        p.run(() => {
          const l = __g.W.M.get(__g.det.it.id).out.loch[0];
          return [l.x, 1.2, l.z];
        });
      await p.key('Escape');
      await p.move(...(q = await spot(p, ...(await mouth()))));
      await p.wait(300);
      await p.click(...q);
      await ok('a click selects the opening', async () => await p.run(() => !!__g.det.loch.sel));
      await p.press('#sel [data-v="1"]');
      await there(1);
      await ok('another kind is saved', JSON.parse(await off())[0].v === 1);
      const before = await mouth();
      await p.drag([q, await spot(p, before[0] - 1.3, 1.2, 3)]);
      await there(1);
      await ok('dragging moves it', async () => Math.abs((await mouth())[0] - before[0]) > 0.4, [before, await mouth()]);
      // people can walk through
      await ok('the passage is part of the ways', async () =>
        p.run(() => {
          const l = __g.W.M.get(__g.det.it.id).out.loch[0],
            N = __g.life.nav,
            c = [1.5, -l.D / 2, -l.D - 1.5].map((w) => N.comp[N.k(l.x + l.n[0] * w, l.z + l.n[2] * w)]);
          return c[0] >= 0 && c.every((v) => v === c[0]);
        }),
      );
      // survives saving, and a larger house keeps it
      await same(p, ok, 'openings');
      await p.until(() => __g.ready(), 'the house stands after reload', 30);
      const kept = await p.run(() => {
        const it = __g.W.items.find((i) => i.um);
        it.w += 1.5;
        __g.W.sync(it);
        return it.id;
      });
      await ok('a larger house keeps the opening', async () => p.run((id) => __g.ready() && __g.W.M.get(id).out.loch?.length === 1, kept));
      // 3. removing by key
      await p.look({ x: 0, z: 0, d: 40, a: 0, e: 0.6 });
      await p.wait(700);
      await twice(p, ...(await spot(p, 0, 2.5, 0)));
      await p.move(...(q = await spot(p, ...(await mouth()))));
      await p.wait(300);
      await p.click(...q);
      await p.key('Delete');
      await ok('Delete walls it up', async () => await p.run(() => __g.det.on && !__g.det.it.um));
      await there(0);
      await p.shot('openings');
      // 4. a path to or through a passage uses it, no door and no second archway; stairs on a slope go with their door
      const w = await p.run(async () => {
        const { buildAny, freeCtx } = await import('./src/world.js');
        const it = { id: 1, t: 'house', x: 0, z: 0, rot: 0, w: 10, d: 6, h: 2, seed: 13, um: { off: [{ k: 'durchgang', v: 0, s: 5, p: [-1.5, 0.1, 3], n: [0, 0, 1] }] } },
          path = (...l) => {
            const pts = [];
            for (let i = 1; i < l.length; i++) for (let k = 0; k < 20; k++) pts.push({ x: l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * k) / 20, z: l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * k) / 20, y: 0 });
            return { w: 1.8, pts: [...pts, { x: l.at(-1)[0], z: l.at(-1)[1], y: 0 }] };
          },
          x = (paths) => buildAny(it, { ...freeCtx, paths }).out.loch?.map((l) => l.x.toFixed(1) + ' ' + l.w.toFixed(1)).join(),
          hill = (x, z) => 2 - Math.max(0, Math.min(3, z) - 2),
          steps = (off) => {
            const o = { ...it, um: { off } };
            if (!off) delete o.um;
            return !!buildAny(o, { ...freeCtx, h: hill, y0: 2, ymin: 0.5 }).out.treppe;
          };
        const d = buildAny({ ...it, um: undefined }, { ...freeCtx, h: hill, y0: 2, ymin: 0.5 }).out.door;
        return { a: x([]), b: x([path([-6, -11], [-1.3, -3.7])]), c: x([path([-1.5, 12], [-1.5, -12])]), before: steps(null), after: d && steps([{ k: 'mauernische', v: 0, s: 5, p: [d[0], -0.9, 3], n: [0, 0, 1] }]) };
      });
      await ok('paths to and through a passage leave it where it is', w.a && w.a === w.b && w.a === w.c, JSON.stringify(w));
      await ok('the stairs of a front door go with it', w.before && !w.after, JSON.stringify(w));
    },
  ],
  // Openings, surfaces and own conversions on the same building: they get along, copy, save and survive damage
  together: [
    {},
    async (p, ok) => {
      const plans = await p.run(async () => {
        const [{ buildAny, freeCtx }, L, { Frame }, { STOFFE }, { LISTE }, { checkItems }] = await Promise.all(['world', 'umbau-loch', 'geo', 'umbau-flaeche', 'umbau-art-liste', 'saves'].map((f) => import(`./src/${f}.js`))),
          bad = [],
          F = new Frame(0, freeCtx.y0, 0, 0),
          walls = Object.keys(STOFFE).filter((k) => STOFFE[k].o === 'wand'),
          sum = (g) => g.D[0].subarray(0, g.n * 12).reduce((h, v) => (Math.imul(h, 31) + Math.round(v * 1000)) | 0, g.n);
        let i = 0,
          cut = 0,
          all = 0;
        for (const it of [{ t: 'house', w: 10, d: 6, h: 3, seed: 14 }, { t: 'barn', w: 9, d: 7, h: 1, seed: 7 }, { t: 'church', w: 7, d: 13, h: 3, seed: 12 }, { t: 'speicher', w: 8, d: 9, h: 3, seed: 7 }, { t: 'rathaus', w: 9, d: 9, h: 3, seed: 5 }])
          for (const e of LISTE[it.t]) {
            const o = { x: 0, z: 0, rot: 0, id: 1, ...it, um: { ei: { [e.k]: 1 }, fl: { l: [{ o: 'wand', m: walls[i++ % walls.length] }, { o: 'dach', m: 'biber', c: 'smal' }] } } },
              g = buildAny(o, { ...freeCtx }),
              S = L.szeneVon([L.flaechen(g)], freeCtx.h, F, g.out),
              t = L.LOECHER[i % L.LOECHER.length],
              q = L.suche(S, { k: t.k, v: 0 }, [S.b[3], 0.3, 0], [1, 0, 0], 5, 30) || L.suche(S, { k: t.k, v: 0 }, [0, 0.3, S.b[5]], [0, 0, 1], 5, 30);
            all++;
            if (q) o.um.off = [L.merken(F, { k: t.k, v: 0, s: 5 }, q)];
            const [a, b] = [0, 1].map(() => buildAny(JSON.parse(JSON.stringify(o)), { ...freeCtx }));
            if (sum(a) !== sum(b) || a.D[0].subarray(0, a.n * 12).some((v) => !Number.isFinite(v))) bad.push(`${it.t} ${e.k} ${t.k}`);
            if (q && a.out.loch?.length) cut++;
            await new Promise((r) => setTimeout(r));
          }
        const broken = [{ fl: {} }, { fl: { l: 5 } }, { fl: { l: [null, { o: 3 }, { o: 'wand', p: [1] }] } }, { ei: [] }, { off: 'x' }, 7, null];
        return { bad, cut, all, left: checkItems(broken.map((um) => ({ t: 'house', x: 0, z: 0, w: 6, d: 7, h: 2, rot: 0, seed: 3, um }))).filter((o) => o.um).length };
      });
      await ok('all three build together, always the same', !plans.bad.length, plans.bad);
      await ok('openings still find their place', plans.cut > plans.all * 0.4, `${plans.cut} of ${plans.all}`);
      await ok('damaged changes are dropped, the house stays', plans.left === 0, plans.left);
      await p.meadow(60);
      await p.run(() => {
        __g.W.add({ t: 'house', x: 0, z: 0, w: 10, d: 6, h: 3, rot: 0, seed: 14 });
        __g.W.sync();
      });
      const stand = () => p.until(() => __g.ready(), 'the building stands', 60),
        um = () => p.run(() => __g.W.items[0].um || {}),
        front = () => spot(p, 0.4, 1.2, 3);
      await stand();
      await twice(p, ...(await spot(p, 0, 2.5, 0)));
      // one tab at a time: each click opens its own bar and closes the others
      const bar = () => p.run(() => [document.querySelectorAll('#teile [role="tab"][data-g][aria-selected="true"], #teile [data-loch][aria-selected="true"]').length, !!document.querySelector('#teile [data-u]'), !!document.querySelector('#teile [data-fl]'), !!document.querySelector('#teile [data-o]')].join());
      for (const [sel, text, want] of [['[data-g="eigen"]', '', '1,true,false,false'], ['[data-loch]', '', '1,false,false,true'], ['[data-g]', 'Oberflächen', '1,false,true,false'], ['[data-loch]', '', '1,false,false,true'], ['[data-g="eigen"]', '', '1,true,false,false'], ['[data-g]', 'Oberflächen', '1,false,true,false']]) {
        await p.press('#teile ' + sel, ...(text ? [text] : []));
        await ok('tab ' + (text || sel), async () => (await bar()) === want, await bar());
      }
      await p.press('#teile [data-fl="feldstein"]');
      await p.move(...(await front()));
      await p.wait(400);
      await p.click(...(await front()));
      await ok('surface', async () => (await um()).fl?.l.length > 0);
      await stand();
      await p.press('#teile [data-loch]');
      await p.press('#teile [data-o="durchgang"]');
      await p.move(...(await front()));
      await p.until(() => __g.det.passt() === 'durchgang', 'a place for the passage', 12);
      await p.click(...(await front()));
      await ok('opening', async () => (await um()).off?.length === 1);
      await stand();
      await p.press('#teile [data-g="eigen"]');
      const k = await p.run(() => [...document.querySelectorAll('#teile [data-u]')].at(-1).dataset.u);
      await p.press(`#teile [data-u="${k}"]`);
      await ok('conversion', async () => !!(await um()).ei?.[k]);
      await stand();
      await ok('none of them pushed another out', async () => p.run((k) => ((o) => o.loch?.length === 1 && o.um.ok.includes(k))(__g.W.M.get(__g.W.items[0].id).out), k));
      await p.shot('together');
      await p.press('#sel [data-d="fertig"], #teile [data-a="fertig"]');
      await p.run(() => __g.select(__g.W.items[0]));
      await p.wait(400);
      await p.press('#sel button', 'Kopie');
      await p.until(() => __g.W.items.length === 2 && __g.ready(), 'the copy stands', 60);
      await ok('a copy keeps everything', await p.run(() => ((a, b) => JSON.stringify(a.um) === JSON.stringify(b.um) && a.seed === b.seed && a.um !== b.um && __g.W.M.get(b.id).out.loch?.length === 1)(...__g.W.items)));
      await same(p, ok, 'all three');
      await stand();
      await p.look({ x: 5, z: 0, d: 34, a: 0.4, e: 0.45 });
      await p.wait(900);
      await p.shot('copies');
    },
  ],
  // Sound: follows zoom, place and direction. Reads the values the sound engine sets, nothing is recorded
  sound: [
    {},
    async (p, ok) => {
      await p.meadow(60);
      await p.click(800, 450); // browsers only allow sound after a click
      await p.run(() => {
        __g.auto = false;
        __g.W.add({ t: 'church', x: 0, z: -14, w: 7, d: 12, h: 3, rot: 0, seed: 12 });
        for (let i = 0; i < 9; i++) __g.W.add({ t: 'tree', k: 'eiche', x: -34 + (i % 3) * 4, z: 30 + ((i / 3) | 0) * 4, s: 1 });
        __g.W.sync();
      });
      await p.until(() => __g.ready(), 'the church stands', 60);
      await ok('sound runs after the first click', async () => p.run(() => __g.snd.on && __g.snd.c.state === 'running'));
      const at = async (x, z, d) => {
          await p.look({ x, z, d, a: 0, e: 0.6 });
          await p.wait(2600);
          return p.run(() => ({ wind: __g.snd.wind.g.gain.value, leaves: __g.snd.near.b, meadow: __g.snd.near.f }));
        },
        near = await at(0, 20, 18),
        far = await at(0, 20, 150),
        wood = await at(-30, 34, 18);
      await ok('more wind from high up', far.wind > near.wind, [near.wind, far.wind]);
      await ok('trees are heard where they stand', wood.leaves > near.leaves + 0.3, [near.leaves, wood.leaves]);
      const side = await p.run(async () => {
        const s = __g.snd,
          o = s.orte[0],
          w = () => new Promise((r) => setTimeout(r, 120)),
          r = [];
        for (const [x, a] of [[-52, 0], [-8, 0], [-52, Math.PI]]) {
          Object.assign(__g.goal, { x: -30, z: 34, d: 40, a });
          Object.assign(__g.view, __g.goal);
          await w();
          await w();
          r.push(+s.stelle(o, x, 34)[0].toFixed(2));
        }
        return [...r, s.stelle(o, -30, 34)[1], s.stelle(o, -30, -160)[1]];
      });
      await ok('left is left, right is right, and turning swaps them', side[0] < -0.2 && side[1] > 0.2 && side[2] > 0.2, side);
      await ok('far away is dull', side[4] < side[3] / 2, side);
      // a brook: heard on its bank, gone in the meadow, different at every stretch, and never the same twice
      await p.run(() => {
        __g.W.add({ t: 'river', w: 5, pts: [[-60, 20], [-20, 22], [20, 20], [60, 22]], seed: 5 });
        __g.W.sync();
      });
      await p.until(() => __g.ready() && Object.values(__g.snd.vorrat).every((v) => v.fertig), 'water is prepared', 60);
      const brook = async (x, z) => {
          await p.look({ x, z, d: 16, a: 0, e: 0.6 });
          await p.wait(1500);
          return p.run(() => (({ v = 0, fluss, eigen }) => ({ v, fluss, eigen }))(__g.snd.wasser[0]));
        },
        bank = await brook(0, 18),
        down = await brook(-16, 19),
        dry = await brook(0, -20);
      await ok('the brook is heard on its bank only', bank.v > 0.4 && bank.fluss === 1 && dry.v < 0.05, [bank, dry]);
      await ok('it sounds different further down', Math.abs(bank.eigen - down.eigen) > 0.02, [bank.eigen, down.eigen]);
      const m = await p.run(async () => {
        const { Vorrat } = await import('/src/natur.js');
        const check = ({ d, sr }) => {
          let top = 0,
            bad = 0;
          for (const v of d) Number.isFinite(v) ? (top = Math.max(top, Math.abs(v))) : bad++;
          // loudness in steps of a tenth of a second: no rhythm may stand out
          const e = [];
          for (let i = sr; i < d.length - sr; i += sr / 10) {
            let q = 0;
            for (let k = 0; k < sr / 10; k += 3) q += d[(i + k) | 0] ** 2;
            e.push(Math.sqrt(q));
          }
          const mean = e.reduce((a, b) => a + b) / e.length,
            x = e.map((v) => v - mean),
            c0 = x.reduce((a, b) => a + b * b, 0);
          let beat = 0;
          for (let l = 5; l < e.length / 2; l++) beat = Math.max(beat, x.slice(l).reduce((a, b, i) => a + b * x[i], 0) / c0);
          return { top, bad, beat };
        };
        // Water is random and about one trickle in 250 comes close to a beat by chance. A real rhythm would be in every new one as well
        return Object.values(__g.snd.vorrat).map((v) => {
          const q = check(v);
          if (q.beat < 0.6) return q;
          const again = [0, 1].map(() => {
            const n = new Vorrat(v.b && { sampleRate: v.sr, createBuffer: (_, l) => ((d) => ({ getChannelData: () => d }))(new Float32Array(l)) }, v.art, v.sek);
            while (!n.fertig) n.fuell(2);
            return check(n).beat;
          });
          return { ...q, beat: [q.beat, ...again].sort((a, b) => a - b)[1] };
        });
      });
      await ok('building sounds play', !(await p.run(() => { try { const s = __g.snd; s.perle(600); s.glanz(4, true); for (let i = 1; i < 7; i++) s.clack(i, 1); return ''; } catch (e) { return e.message; } })));
      await ok('water never clips', m.every((q) => !q.bad && q.top > 0.05 && q.top < 1.2), m);
      await ok('water has no rhythm', m.every((q) => q.beat < 0.6), m.map((q) => q.beat));
      await p.key('m');
      await p.wait(900);
      await ok('sound off is silent', async () => p.run(() => !__g.snd.on && __g.snd.m.gain.value < 0.02));
    },
  ],
  // Building and removing again must not leave anything behind
  memory: [
    { before: COUNTER },
    async (p, ok) => {
      await ok('the workers of the loading screen are gone', async () => !(await held(p)).workers.some((u) => /faden-name|urbild/.test(u)), (await held(p)).workers.join());
      await p.meadow(60);
      const still = () => p.until(() => __g.ready() && [...__g.W.sites.values()].every((s) => s.done), 'everything stands', 60),
        // a street with a church and a mill, changed once and removed, through the undo history like a player's
        round = async () => {
          await p.run(() => {
            const { W } = __g;
            for (let i = 0; i < 4; i++) W.add({ t: 'house', x: i * 6 - 9, z: 0, w: 6, d: 7, h: 2, rot: 0, seed: 3 + i });
            W.add({ t: 'church', x: 0, z: 18, w: 7, d: 12, h: 3, rot: 0, seed: 12 });
            W.add({ t: 'mill', x: 16, z: 16, r: 2.4, h: 3, rot: 0, seed: 5 });
            W.sync();
          });
          await still();
          await p.wait(400);
          await p.run(() => {
            for (const i of __g.W.items) i.h++;
            __g.W.sync();
          });
          await still();
          await p.wait(400);
          await p.run(() => {
            __g.W.items = [];
            __g.W.sync();
          });
          await still();
          await p.wait(400);
        };
      // dust, chimneys and menu pictures finish a little later: wait until the number of models stands still
      const calm = async () => {
        for (let n = -1, i = 0; i < 12; i++) {
          const m = await p.run(() => __g.R.info.memory.geometries);
          if (m === n) break;
          n = m;
          await p.wait(1200);
        }
        return held(p);
      };
      await round();
      await round();
      const a = await calm();
      for (let i = 0; i < 4; i++) await round();
      const b = await calm(),
        n = JSON.stringify([a, b].map(({ workers, ...o }) => o));
      await ok('three.js forgets removed buildings', b.gone <= a.gone + 3 && b.mb < a.mb + 4, n);
      await ok('the graphics card gets its memory back', b.gpu < a.gpu + 4 && b.geometries <= a.geometries + 3, n);
    },
  ],
  // A quay in the hand is built by the worker, and so is the ground below it. The result must be the same as built directly
  quayGoods: [
    {},
    async (p, ok) => {
      await p.meadow(120);
      const id = await p.run(() => {
        const q = (x, z, seed) => ({ t: 'kai', fest: 1, k: 1, w: 4.6, mat: 'stein', leb: 3, sp: 0, seed, pts: [[x - 14, z], [x - 5, z + 1], [x + 5, z], [x + 14, z + 2]] }),
          k = q(0, 0, 7);
        __g.W.add(k);
        __g.W.add(q(29, 3, 8));
        __g.W.sync();
        return k.id;
      });
      const done = () => p.until((id) => __g.ready() && !__g.W.queue.length && !__g.W.bodenOffen && !__g.W.T.mv && __g.W.M.has(id), 'the quay stands', 60, id),
        look = () => p.run((id) => { const m = __g.W.M.get(id); return { corners: m.mesh.geometry.attributes.position.count, parts: m.anim.length, built: __g.W.faden.zahl.gebaut, ground: __g.W.faden.zahl.boden || 0 }; }, id);
      await done();
      const a = await look();
      await p.look({ x: 0, z: 0, d: 45, a: 0, e: 0.9 });
      await p.run((id) => { __g.setTool(__g.TOOLS[0]); __g.select(__g.W.get(id)); }, id);
      await p.wait(600);
      const at = await p.run((id) => {
        const q = __g.W.get(id).pts[1], b = document.querySelectorAll('.dot'), v = __g.cam.position.clone().set(q[0], 0.4, q[1]).project(__g.cam), x = ((v.x + 1) / 2) * innerWidth, y = ((1 - v.y) / 2) * innerHeight;
        const l = [...b].map((e) => e.getBoundingClientRect()).map((r) => [r.x + r.width / 2, r.y + r.height / 2]).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y));
        return l[0] || [x, y];
      }, id);
      await p.move(...at);
      await p.down();
      let least = 1e9, parts = 1e9;
      for (let i = 1; i <= 40; i++) {
        await p.move(at[0] + i, at[1] + i * 1.2);
        await p.wait(20);
        const l = await look();
        least = Math.min(least, l.corners);
        parts = Math.min(parts, l.parts);
      }
      const b = await look();
      await p.shot('in the hand');
      await p.up();
      await done();
      await p.wait(600);
      await done();
      const moved = await p.run((id) => __g.W.get(id).pts[1], id),
        c = await look(),
        r = await p.run(async (id) => {
          const { abdruck } = await import('./src/geo.js'),
            { W } = __g, { T } = W, m = W.M.get(id), z = T.Z.slice();
          const g = W.werk({ it: W.get(id), nb: m.nb, vb: m.vb }).g;
          T.all = true;
          T.mold(W.items);
          let off = 0;
          for (let i = 0; i < z.length; i++) if (z[i] !== T.Z[i]) off++;
          return { model: abdruck(g) === m.ab, parts: m.anim.length, off };
        }, id);
      await ok('the quay followed the mouse', Math.hypot(moved[0] + 5, moved[1] - 1) > 0.5 && b.built > a.built, JSON.stringify([moved, a, b]));
      await ok('goods and cranes stay in the hand', least > a.corners * 0.7 && parts > 0 && a.parts > 0, JSON.stringify([a, least, parts]));
      await ok('the finished ground is taken over, not computed twice', c.ground > a.ground, JSON.stringify([a, c]));
      await ok('model and ground are the same as built directly', r.model && !r.off, JSON.stringify(r));
    },
  ],
  // While a quay is pulled, the pairs of buildings are remembered. The connections must be the same as looked up anew
  keptPairs: [
    {},
    async (p, ok) => {
      await p.newMap('dorf-gross-82');
      const r = await p.run(async () => {
        const { W } = __g, V = W.verbund, twin = new V.constructor(W), s = V.sync, plain = (L) => JSON.stringify(L.map((c) => [c.k, c.gap, c.a.id, c.b?.id, c.c?.id, c.L.weg, c.L.key])),
          b = W.items.filter((i) => i.t === 'house').sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0],
          k = { t: 'kai', fest: 1, k: 1, w: 4.6, mat: 'stein', leb: 3, sp: 0, seed: 7, pts: [[b.x - 30, b.z + 9], [b.x - 10, b.z + 10], [b.x + 10, b.z + 9], [b.x + 30, b.z + 10]] },
          out = { steps: 0, kept: 0, wrong: 0, links: 0, most: 0, t: [[], []] };
        W.add(k);
        W.sync();
        twin.sync(null);
        s.call(V, null);
        V.sync = function (...a) {
          let t = performance.now();
          s.apply(this, a);
          out.t[0].push(performance.now() - t);
          if (this.still) out.kept++;
          twin.kand = null;
          t = performance.now();
          twin.sync(...a);
          out.t[1].push(performance.now() - t);
          out.steps++;
          out.links = Math.max(out.links, this.L.length);
          if (plain(this.L) !== plain(twin.L)) out.wrong++;
        };
        for (let i = 0; i < 40; i++) {
          k.pts[1 + (i % 2)][1] += Math.sin(i) * 2;
          // every now and then a house moves too
          if (i % 9 === 8) (b.x += 1.5), W.sync(b, false);
          W.sync(k, i % 8 === 7);
          await new Promise((f) => requestAnimationFrame(f));
        }
        delete V.sync;
        const m = (l) => +l.sort((a, b) => a - b)[l.length >> 1].toFixed(1);
        out.t = out.t.map(m);
        return out;
      });
      console.log('        connections while pulling: ' + r.t.join(' ms instead of ') + ' ms');
      await ok('pairs are remembered while a quay is pulled', r.kept > r.steps / 2 && r.kept < r.steps, JSON.stringify(r));
      await ok('the same connections as looked up anew', r.links > 5 && !r.wrong, JSON.stringify(r));
    },
  ],
  // While the graphics process compiles a program that a picture waits for, the browser shows nothing new and the loading picture stands still.
  // So everything needed for the first picture has to be ordered in the background
  loading: [
    {},
    async (p, ok) => {
      await p.cdp('Page.addScriptToEvaluateOnNewDocument', {
        source: `if (window.GPUDevice) { window.__block = []; window.__async = 0;
          for (const n of ['createRenderPipeline', 'createComputePipeline']) { const f = GPUDevice.prototype[n], g = GPUDevice.prototype[n + 'Async'];
            GPUDevice.prototype[n] = function (d) { if (!document.querySelector('#load')?.classList.contains('off')) __block.push(d.label || n); return f.call(this, d); };
            GPUDevice.prototype[n + 'Async'] = function (d) { __async++; return g.call(this, d); }; } }`,
      });
      await p.reload();
      const r = await p.run(() => ({ block: window.__block, async: window.__async, post: __g.post.roh, grass: __g.ter.wiese.sicht?.offen }));
      await ok('no graphics program holds up the loading picture', r.async > 50 && !r.block.length, JSON.stringify(r));
      await ok('edges and grass work after loading', r.post === true && r.grass === false, JSON.stringify(r));
      await p.shot('loading-done');
    },
  ],
  // In the hand, roofs and connections are looked up in frames of their own. After letting go everything must be as if looked up anew
  pulledQuay: [
    {},
    async (p, ok) => {
      await p.newMap('dorf-gross-82');
      for (const what of ['quay', 'town wall']) {
      const r = await p.run(async (what) => {
        const { W } = __g, V = W.verbund, plain = (L) => JSON.stringify(L.map((c) => [c.k, c.gap, c.a.id, c.b?.id, c.c?.id, c.L.weg, c.L.key])),
          roofs = () => JSON.stringify([...W.J].map(([id, q]) => [id, q.key])),
          b = W.items.filter((i) => i.t === 'house').sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0],
          k = { t: 'kai', fest: 1, k: 1, w: 4.6, mat: 'stein', leb: 3, sp: 0, seed: 7, pts: [[b.x - 30, b.z + 9], [b.x - 10, b.z + 10], [b.x + 10, b.z + 9], [b.x + 30, b.z + 10]] },
          ring = [[b.x - 24, b.z - 20], [b.x - 23, b.z + 21], [b.x + 24, b.z + 22], [b.x + 25, b.z - 19]].map((q) => [...q, 1]),
          out = { frames: 0, looks: 0, links: 0, changed: 0, wrong: 0, roofs: 0 }, s = V.sync;
        if (what !== 'quay') for (const n of Object.keys(k)) delete k[n];
        if (what !== 'quay') Object.assign(k, { t: 'fort', h: 4.5, d: 2, seed: 7, pts: [...ring, [...ring[0]]] });
        W.add(k);
        W.sync();
        let last = plain(V.L);
        for (let round = 0; round < 4; round++) {
          const d = Object.getOwnPropertyDescriptor(W, 'hand');
          Object.defineProperty(W, 'hand', { configurable: true, get: () => true, set() {} });
          V.sync = function (...a) { out.looks++; return s.apply(this, a); };
          for (let i = 0; i < 24; i++) {
            k.pts[1 + (round % 2)][1] += round % 2 ? -0.35 : 0.35;
            k.pts[2][0] += Math.sin(i + round) * 0.8;
            out.frames++;
            W.sync(k, i % 8 === 7 && 'zug');
            await new Promise((f) => requestAnimationFrame(f));
          }
          delete V.sync;
          Object.defineProperty(W, 'hand', { ...d, value: false });
          W.sync(k);
          for (let i = 0; i < 400 && (W.bodenOffen || W.queue.length); i++) await new Promise((f) => setTimeout(f, 50));
          const now = plain(V.L), j = roofs();
          if (now !== last) out.changed++;
          last = now;
          W.tv++; // everything anew
          W.sync();
          out.links = Math.max(out.links, V.L.length);
          if (plain(V.L) !== now) out.wrong++;
          if (roofs() !== j) out.roofs++;
        }
        W.items = W.items.filter((i) => i !== k);
        W.sync();
        return out;
      }, what);
      await ok('looked up now and then while it is pulled: ' + what, r.looks >= 8 && r.looks < r.frames * 0.7, JSON.stringify(r));
      await ok('after letting go the same connections and roofs as looked up anew: ' + what, r.links > 5 && !r.wrong && !r.roofs, JSON.stringify(r));
      }
    },
  ],
  // A house pulled by a handle is rebuilt in the worker, and its shadow moves with it in every frame. Otherwise the picture stutters and
  // the roof goes dark for single frames. After letting go everything must be as if looked up anew
  pulledHouse: [
    {},
    async (p, ok) => {
      await p.newMap('dorf-gross-82');
      const at = await p.run(() => {
        const b = __g.W.items.filter((i) => i.t === 'house').sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
        window.__id = b.id;
        __g.setTool(__g.TOOLS[0]);
        __g.select(b);
        return [b.x, b.z, b.rot || 0];
      });
      await p.look({ x: at[0], z: at[1], d: 34, a: at[2] + 0.4, e: 0.7 }, { t: 15 });
      await p.until(() => !__g.W.queue.length, 'the village stands', 60);
      await p.wait(1500);
      for (const [name, grip, du, dv] of [['wing', 'Wand herausziehen', 40, 90], ['house', 'Verschieben', 120, 50]]) {
        await p.run(() => {
          const { W, sky } = __g, sh = sky.l.shadow, make = W.make, o = (window.__o = { frames: 0, shadows: 0, here: 0, worker: 0, pops: 0 });
          let v = false, neu = false;
          W.make = function (j, f) {
            make.call(this, j, f);
            if (j.it.id !== __id || !W.hand) return;
            f ? o.worker++ : o.here++;
          };
          Object.defineProperty(sh, 'needsUpdate', { configurable: true, get: () => v, set: (q) => { v = q; if (q) neu = true; } });
          requestAnimationFrame(function g() {
            if (W.hand) o.frames++, neu && o.shadows++, W.M.get(__id)?.gm && o.pops++;
            neu = false;
            if (!o.end) return requestAnimationFrame(g);
            delete W.make;
            Object.defineProperty(sh, 'needsUpdate', { configurable: true, enumerable: true, writable: true, value: true });
          });
        });
        const a = await p.run((g) => {
          const r = [...document.querySelectorAll(`#handles button[title^="${g}"]`)].map((b) => b.getBoundingClientRect()).filter((r) => r.width).sort((a, b) => b.y - a.y)[0];
          return [r.x + r.width / 2, r.y + r.height / 2];
        }, grip);
        await p.move(...a);
        await p.down();
        for (let i = 1; i <= 60; i++) {
          await p.move(a[0] + (du * i) / 60, a[1] + dv * Math.sin((i / 60) * 2.2));
          await p.wait(16);
        }
        const r = await p.run(() => __o);
        await p.up();
        await p.run(() => void (__o.end = 1));
        await ok(`${name}: rebuilt in the worker, not in the frame`, r.worker > 3 && r.here <= 1, JSON.stringify(r));
        await ok(`${name}: the shadow moves along in every frame`, r.frames > 8 && r.shadows >= r.frames - 2, JSON.stringify(r));
        if (name === 'wing') await ok('the wing follows the hand without popping up', !r.pops, JSON.stringify(r));
        await p.until(() => !__g.W.queue.length && !__g.W.T.mv && !__g.W.bodenOffen, 'everything stands', 60);
        await p.wait(700);
        const d = await p.run(async () => {
          const { W } = __g, state = () => {
            const n = W.M.get(__id), g = n.mesh.geometry.attributes.position.array;
            let h = 7;
            for (const v of g) h = (Math.imul(h, 31) + Math.round(v * 1000)) | 0;
            return JSON.stringify([h, n.mesh.position.toArray().map((v) => +v.toFixed(3)), [...W.J].map(([id, q]) => [id, q.key]), W.verbund.L.map((c) => [c.k, c.gap, c.L.weg, c.L.key])]);
          }, before = state();
          W.M.get(__id).key = '?';
          W.tv++;
          W.sync();
          for (let i = 0; i < 400 && W.queue.length; i++) await new Promise((f) => setTimeout(f, 50));
          return before === state() ? '' : before.slice(0, 80) + ' / ' + state().slice(0, 80);
        });
        await ok(`${name}: after letting go everything as if looked up anew`, !d, d);
        await p.run(() => __g.select(__g.W.items.find((i) => i.id === __id)));
        await p.wait(600);
      }
    },
  ],
  // While a hand pulls something, only the ground around it is painted. It must show the same as painting everything
  groundMask: [
    {},
    async (p, ok) => {
      await p.meadow(120);
      const id = await p.run(() => {
        const { W } = __g, k = { t: 'kai', fest: 1, k: 1, w: 4.6, mat: 'stein', leb: 3, sp: 0, seed: 7, pts: [[-14, 0], [-5, 1], [5, 0], [14, 2]] };
        W.add(k);
        W.add({ t: 'path', w: 2.4, cob: 1, seed: 6, pts: [[-30, 9], [0, 6], [30, 9]] });
        for (let i = 0; i < 4; i++) W.add({ t: 'house', x: i * 12 - 18, z: 16, w: 6, d: 7, h: 2, rot: 0, seed: 3 + i });
        W.sync();
        return k.id;
      });
      await p.until(() => __g.ready() && !__g.W.maskDirty && [...__g.W.sites.values()].every((s) => s.done), 'everything stands', 60);
      const r = await p.run(async (id) => {
        const { W } = __g, { T } = W, // read from a copy: a canvas that is read often is drawn by another part of Chrome, with other edges
          all = () => [T.c1, T.c2, T.c3, T.c4].map(({ canvas: c }) => {
            const k = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }).getContext('2d', { willReadFrequently: true });
            k.drawImage(c, 0, 0);
            return k.getImageData(0, 0, c.width, c.height).data;
          }),
          frame = () => new Promise((f) => requestAnimationFrame(f)),
          diff = (a, b) => a.map((x, k) => { let n = 0; for (let i = 0; i < x.length; i++) if (Math.abs(x[i] - b[k][i]) > 2) n++; return n; }),
          P = W.paint, areas = [], it = W.get(id), a = all();
        W.paint = function (...q) { P.apply(this, q); areas.push(this.malRest); };
        const hand = Object.getOwnPropertyDescriptor(W, 'hand');
        Object.defineProperty(W, 'hand', { configurable: true, get: () => true, set() {} });
        for (let i = 0; i < 12; i++) {
          it.pts[1] = [-5 + i * 0.4, 1 - i * 0.3];
          W.sync(it, false);
          for (let k = 0; k < 8; k++) await frame();
        }
        W.paint(false);
        const pulled = areas.slice();
        // the hand stays down but rests: now everything is painted
        for (let k = 0; k < 200 && W.malRest; k++) await frame();
        const rested = !W.malRest && areas.at(-1) === false;
        W.paint(false);
        const again = all();
        Object.defineProperty(W, 'hand', { ...hand, value: false });
        W.paint();
        const whole = all(), most = again.map((x, k) => x.reduce((m, v, i) => Math.max(m, Math.abs(v - whole[k][i])), 0));
        W.paint = P;
        return { moved: diff(a, whole), off: diff(again, whole), most, pulled: pulled.length, parts: pulled.filter(Boolean).length, rested, rest: W.malRest };
      }, id);
      await ok('only a part is painted while a hand pulls', r.pulled > 2 && r.parts > r.pulled * 0.7 && !r.rest, JSON.stringify(r));
      await ok('the ground looks as if all of it was painted', r.moved.some((v) => v > 0) && r.off.every((v) => v < 200) && r.most.every((v) => v < 32), JSON.stringify(r)); // smoothed edges at the border of the part
      await ok('everything is painted when the hand rests', r.rested, JSON.stringify(r));
      await ok('no errors of the graphics card', !p.errors.length, p.errors.slice(0, 2).join());
    },
  ],
  // Warehouses have winches that move. The worker sends them back as a note, the result must be the same as built directly
  winches: [
    {},
    async (p, ok) => {
      await p.meadow(120);
      await p.run(() => {
        const { W } = __g;
        for (let i = 0; i < 14; i++) W.add({ t: 'speicher', x: -42 + (i % 7) * 13, z: i < 7 ? -12 : 14, w: 6, d: 9, h: 2 + (i % 3), mat: i % 2 ? 'ziegel' : 'fach', rot: 0.2, seed: 21 + i * 5 });
        W.sync();
      });
      await p.until(() => __g.ready() && [...__g.W.sites.values()].every((s) => s.done), 'the warehouses stand', 60);
      // once more, now that they stand: this is what happens next to a moved building
      await p.run(() => { const { W } = __g; W.faden.zahl.nein = 0; for (const i of W.items) if (i.t === 'speicher') i.seed++; W.sync(); });
      await p.until(() => __g.ready(), 'the warehouses are rebuilt', 60);
      await p.wait(500);
      const r = await p.run(async () => {
        const { abdruck } = await import('./src/geo.js'), { W } = __g, bad = [];
        let parts = 0;
        for (const it of W.items.filter((i) => i.t === 'speicher')) {
          const m = W.M.get(it.id), g = W.werk({ it, nb: m.nb, vb: m.vb }).g;
          parts += m.anim.length;
          const at = (l) => l.map((q) => q.map((v) => v.toFixed(3)).join()).join(';');
          if (g.out.anim.length !== m.anim.length || (m.anim.length && abdruck(g) !== m.ab)) bad.push([it.id, g.out.anim.length, m.anim.length, m.ab]);
          else if (at(g.out.anim.map((q) => [q.p[0], q.p[2], (q.g.n * 4)])) !== at(m.anim.map(([q]) => [q.userData.p.x, q.userData.p.z, q.geometry.attributes.position.count]))) bad.push([it.id, 'parts differ']);
        }
        return { bad, parts, refused: W.faden.zahl.nein, errors: W.errors || [] };
      });
      await p.shot('warehouses');
      await ok('warehouses come from the worker', r.parts > 0 && !r.refused && !r.errors.length, JSON.stringify(r));
      await ok('they are the same as built directly, winches included', !r.bad.length, JSON.stringify(r));
    },
  ],
  // Stalls between a market hall and its neighbours, on the left half of the map as well
  stalls: [
    {},
    async (p, ok) => {
      await p.meadow(120);
      const n = await p.run(() => {
        const { W } = __g;
        for (let i = 0; i < 12; i++) {
          const x = -46 + (i % 4) * 11,
            z = -36 + ((i / 4) | 0) * 26;
          W.add({ t: 'market', x, z, w: 6, d: 5, h: 1, rot: 0, seed: 11 + i * 7 });
          W.add({ t: 'house', x, z: z + 11, w: 6, d: 6, h: 1, rot: 0, seed: 5 + i });
        }
        W.sync();
        return W.items.length;
      });
      await p.until(() => __g.ready() && !__g.W.verbund.offen, 'the market stands', 60);
      const r = await p.run(() => ({ rows: __g.W.verbund.L.filter((c) => c.R?.n === 'markt' && c.L?.art === 'reihe').length, errors: __g.W.errors || [] }));
      await ok('rows of stalls stand without errors', n > 20 && r.rows > 0 && !r.errors.length, JSON.stringify(r));
    },
  ],
  // Warehouses have moving parts and are built on the main thread: next to a dragged house they wait for the hand to rest.
  // Quays come from the worker (f), only a build on the main thread would stop the picture
  harborDrag: [
    {},
    async (p, ok) => {
      await p.newMap('kueste-normal-ohne-7');
      await p.look({ x: -14, z: -4, d: 78, a: 1.6, e: 1.1 }, { t: 12 });
      const screen = (l) =>
          p.run((q) => q.map(([x, z]) => {
              const v = __g.cam.position.clone().set(x, Math.max(__g.ter.h(x, z), -0.6), z).project(__g.cam);
              return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
            }), l),
        shore = await p.run(async () => (await import('/src/harbor-rast.js')).uferzug(__g.W, -14, -4).l.filter((q) => Math.abs(q.s) < 12).map((q) => [q.x, q.z]));
      await p.tool('Hafen', 'Hafen');
      await p.drag(await screen(shore.filter((_, i) => i % 4 === 0 || i === shore.length - 1)));
      await p.key('Escape');
      await p.until(() => __g.ready() && __g.W.items.some((i) => i.t === 'kai') && [...__g.W.sites.values()].every((s) => s.done), 'the harbor stands', 60);
      await p.wait(1500);
      // along the quay, on the land side and close enough to be its neighbour
      const way = await p.run(() => {
        const { W } = __g,
          it = W.items.find((i) => i.t === 'kai'),
          [a, b] = [it.pts[0], it.pts.at(-1)].map((q) => (Array.isArray(q) ? q : [q.x, q.z])),
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
          land = (s) => __g.ter.h((a[0] + b[0]) / 2 + n[0] * s * 9, (a[1] + b[1]) / 2 + n[1] * s * 9),
          s = land(1) > land(-1) ? 9 : -9;
        window.__quay = it.id;
        window.__held = [];
        window.__again = [];
        const make = W.make;
        W.make = function (j, f) {
          if (j.it.id === __quay) __held.push(!f && !!W.hand && !(performance.now() - W.ruckT >= 200));
          const before = !f && !j.act && this.M.get(j.it.id)?.mesh?.geometry.attributes.position.array,
            r = make.call(this, j, f),
            after = this.M.get(j.it.id)?.mesh?.geometry.attributes.position.array;
          if (before && after) __again.push([j.it.t, before.length === after.length && before.every((v, i) => v === after[i])]);
          return r;
        };
        return [...Array(12)].map((_, i) => [a[0] + ((b[0] - a[0]) * (i + 2)) / 15 + n[0] * s, a[1] + ((b[1] - a[1]) * (i + 2)) / 15 + n[1] * s]);
      });
      await p.tool('Häuser', 'Haus');
      await p.drag(await screen(way));
      await p.until(() => __g.ready(), 'the house stands', 40);
      const r = await p.run(() => {
        const m = __g.W.M.get(__quay);
        // what stands there must look like a quay built for this neighbourhood
        const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]),
          g = __g.W.werk({ it: __g.W.byId.get(__quay), nb: m.nb, vb: m.vb }).g.geometry(),
          equal = ['position', 'color', 'aP'].every((k) => same(g.attributes[k].array, m.mesh.geometry.attributes[k].array));
        return { held: __held, near: m.nb.some((o) => o.t === 'house'), equal, again: __again };
      });
      await ok('the quay knows its new neighbour', r.near && r.equal, r);
      await ok('nothing is built again only to look the same', !r.again.some((a) => a[1]), JSON.stringify(r));
      await ok('it is not rebuilt on the main thread while the hand moves', !r.held.includes(true), r.held);
    },
  ],
  // Whoever stands on a bridge that is removed goes to the bank at once, also while the player keeps building
  air: [
    {},
    async (p, ok) => {
      await p.meadow(70);
      await p.run(() => {
        const { W } = __g;
        W.add({ t: 'river', w: 7, pts: [[-60, 0], [-20, 1], [20, -1], [60, 0]], seed: 5 });
        W.add({ t: 'path', w: 2.4, kind: 'stone', pts: [[0, -24], [0, -8], [0, 8], [0, 24]], seed: 2 });
        for (let i = 0; i < 6; i++) W.add({ t: 'house', x: (i % 2 ? 9 : -9), z: [-26, -18, 18][i >> 1], w: 5, d: 6, h: 1, rot: 0, seed: 3 + i });
        W.sync();
        __g.life.settle();
      });
      await p.until(() => __g.ready() && !__g.life.need && !__g.life.werk && __g.life.people.L.filter((q) => q.st !== 'heim').length > 2, 'people walk', 60);
      const n = await p.run(() => {
        const { nav, people } = __g.life,
          Z = [];
        for (let z = -8; z < 8; z += 0.4) if (nav.free(0, z) && nav.y(0, z) - __g.ter.h(0, z) > 0.8) Z.push(z);
        const L = Z.length ? people.L.filter((q) => q.st !== 'heim').slice(0, 5) : [];
        L.forEach((q, i) => ((q.x = 0), (q.z = Z[(Z.length * (i + 0.5) / L.length) | 0]), (q.y = nav.y(0, q.z)), people.free(q), (q.path = null), (q.st = 'neu')));
        return L.length;
      });
      await ok('people stand on the bridge', n > 2, n);
      await p.run(() => {
        __g.W.items = __g.W.items.filter((i) => i.t !== 'path');
        __g.W.sync();
        let k = 0;
        window.__bau = setInterval(() => (__g.W.add({ t: 'house', x: 30 + (k % 5) * 6, z: 20 + ((k / 5) | 0) * 8, w: 4, d: 5, h: 1, rot: 0, seed: ++k }), __g.W.sync(), __g.life.settle()), 200);
      });
      await p.wait(1800);
      const up = await p.run(() => (clearInterval(window.__bau), __g.life.people.L.filter((q) => q.st !== 'heim' && (q.satz || __g.life.nav.fehlt(q.x, q.z) || (q.st !== 'tuer' && q.st !== 'tu' && q.y - __g.ter.h(q.x, q.z) > 0.5))).map((q) => [q.st, q.x, q.y, q.z])));
      await ok('nobody is left where the bridge was', !up.length, up);
    },
  ],
  edit: [
    {},
    async (p, ok) => {
      await p.meadow(50);
      await p.tool('Häuser', 'Haus');
      await p.drag([[700, 380], [860, 480]]);
      await putAway(p);
      await p.run(() => __g.select(__g.W.items.find((i) => i.t === 'house')));
      await p.wait(500);
      const h = await p.run(() => {
        const r = document.querySelector('#handles button[title="Höhe ändern"]').getBoundingClientRect();
        return [r.x + r.width / 2, r.y + r.height / 2, __g.sel.h];
      });
      await p.drag([[h[0], h[1]], [h[0], h[1] - 110]]);
      await ok('height handle adds floors', async () => (await p.run(() => __g.sel.h)) > h[2]);
      const r = await p.run(() => __g.sel.rot || 0);
      await p.key(',');
      await ok('comma rotates', async () => r !== (await p.run(() => __g.sel.rot || 0)));
      let a = await p.items();
      await p.press('#sel button[data-a="dice"]');
      await ok('reroll changes the building', async () => a !== (await p.items()));
      a = await p.items();
      await p.press('#sel button', 'Kopie');
      await p.click(450, 300);
      await p.wait(600);
      await ok('copy adds one', async () => (await p.count()).house === 2);
      await p.key('Control+z');
      await p.wait(400);
      if (a !== (await p.items())) await p.key('Control+z'), await p.wait(400);
      await ok('undo removes the copy', async () => a === (await p.items()));
      await putAway(p);
      await p.run(() => __g.select(__g.W.items.find((i) => i.t === 'house')));
      await p.wait(300);
      await p.press('#sel button[data-a="del"]');
      await ok('remove', async () => !(await p.count()).house);
      await undoRedo(p, ok, 'remove');
      await p.key('Control+z');
      await same(p, ok, 'edited map');
    },
  ],
  // Wings: pull a wall out, shift, widen, lower, push back in. One gesture is one step, the preview is the result
  wings: [
    {},
    async (p, ok) => {
      await p.meadow(40);
      await p.run(() => {
        __g.W.add({ t: 'house', x: 0, z: 0, w: 8, d: 5, h: 2, rot: 0, seed: 5 });
        __g.W.sync();
        __g.vil.dirt();
      });
      // saving rounds the ground to 2.5 mm, so shapes are compared on ground that has been saved once
      await p.wait(1500);
      await p.reload();
      await p.run(() => __g.select(__g.W.items[0]));
      await p.look({ x: 0, z: 2, d: 34, a: 0.4, e: 0.8 });
      await p.until(() => __g.ready() && !__g.W.T.mv && !!__g.W.M.get(__g.W.items[0].id)?.mesh, 'the house stands');
      await p.wait(600);
      const plain = await p.items(),
        steps = () => p.run(() => __g.steps[0]),
        wing = (s = 0) => p.run((s) => __g.W.items[0].fluegel?.find((f) => f.s === s) || null, s),
        shape = async () => {
          await p.until(() => !__g.W.queue.length && !!__g.W.M.get(__g.W.items[0].id)?.mesh, 'the house stands');
          return p.run(() => {
            const g = __g.W.M.get(__g.W.items[0].id).mesh.geometry;
            let h = 7;
            for (const v of g.attributes.position.array) h = (Math.imul(h, 31) + Math.round(v * 1000)) | 0;
            return h;
          });
        },
        old = await shape(),
        // the lowest handle with this name on the screen belongs to the wall in front
        grip = (name) =>
          p.run((name) => {
            const l = [...document.querySelectorAll(`#handles button[title^="${name}"]`)].map((b) => b.getBoundingClientRect()).filter((r) => r.width);
            const r = l.sort((a, b) => b.y - a.y)[0];
            return r && [r.x + r.width / 2, r.y + r.height / 2];
          }, name),
        // hold a handle and move it u metres along the wall and t metres away from it
        pull = async (name, u, t, held) => {
          const a = await grip(name),
            o = await spot(p, 0, 0, 2.5),
            q = await spot(p, u, 0, 2.5 + t);
          await p.move(...a);
          await p.down();
          for (let i = 1; i <= 12; i++) {
            await p.move(a[0] + ((q[0] - o[0]) * i) / 12, a[1] + ((q[1] - o[1]) * i) / 12);
            await p.wait(30);
          }
          await p.wait(300);
          await held?.();
          await p.up();
          await p.wait(900);
        };
      let n = await steps(),
        seen;
      await pull('Wand herausziehen', 0.2, 4, async () => {
        seen = await shape();
        await ok('the size stands beside the mouse', () => p.run(() => /Flügel .* m/.test(document.body.innerText)));
      });
      let f = await wing();
      await ok('pulling a wall grows a wing', !!f && f.l > 3 && f.l < 5, f);
      await ok('near the middle it snaps to the middle', !!f && !f.k, f);
      await ok('the preview is the result', async () => seen === (await shape()));
      await ok('one gesture is one step', (await steps()) === n + 1, [n, await steps()]);
      await p.shot('wing');
      await ok('the wing is part of the house', () => p.run(async () => (await import('/src/util.js')).inside(__g.W.items[0], 0, 5)));
      await undoRedo(p, ok, 'wing');
      await p.run(() => __g.select(__g.W.items[0]));
      await p.wait(500);
      await pull('Flügel länger ziehen', 1.9, 0);
      await ok('sideways it snaps flush with the end of the wall', async () => (f = await wing())?.k === 1, f);
      const b = f.b;
      await pull('Größe des Flügels ändern', -0.8, 0);
      await ok('the corner widens it and it stays flush', async () => (f = await wing()).b > b + 0.3 && f.k === 1, f);
      const h = await grip('Höhe des Flügels ändern');
      await p.drag([h, [h[0], h[1] + 50]]);
      await ok('its height goes down to one floor', async () => (await wing()).h === 1, await wing());
      await p.shot('wing-low');
      const before = await p.items();
      await p.key(',');
      await ok('turning keeps the wing', async () => before !== (await p.items()) && (await wing()).h === 1);
      await p.key('Control+z');
      await p.wait(500);
      const a = await sum(p),
        look = await shape(),
        l = await link(p, '#dorf .new [data-a=teil]');
      await same(p, ok, 'house with a wing');
      await ok('it looks the same after reload', async () => look === (await shape()));
      await p.go('?frisch' + l);
      await ok('a link keeps the wing', async () => a === (await sum(p)));
      await p.look({ x: 0, z: 2, d: 34, a: 0.4, e: 0.8 });
      await p.run(() => __g.select(__g.W.items[0]));
      await p.wait(800);
      await pull('Flügel länger ziehen', 0, -5);
      await ok('pushed in, the wing is gone', async () => !(await p.run(() => 'fluegel' in __g.W.items[0])));
      await ok('and the house is the old one', async () => old === (await shape()));
      await ok('the item too', async () => JSON.stringify(JSON.parse(plain).map(({ id, ...o }) => o)) === JSON.stringify(JSON.parse(await p.items()).map(({ id, ...o }) => o)));
      // damaged entries from a foreign map fall away, the house stays
      const bad = await p.run(async () => {
        const { checkItems } = await import('/src/saves.js'),
          H = { t: 'house', x: 0, z: 0, w: 8, d: 5, h: 2, rot: 0, seed: 5 };
        return checkItems(JSON.parse(JSON.stringify([{ ...H, fluegel: 'x' }, { ...H, fluegel: [null, { s: 0, l: 'a', b: 3 }] }, { ...H, fluegel: [{ s: 1, l: 3, b: 3 }, { s: 2 }] }]))).map((o) => o.fluegel?.length || 0).join();
      });
      await ok('damaged wings fall away, the house stays', bad === '0,0,1', bad);
    },
  ],
  // Church: side wall and choir are pulled out. Town wall: one stretch is pushed out and raised on its own
  shapes: [
    {},
    async (p, ok) => {
      await p.meadow(60);
      const { put, rest, item, pull } = shaper(p, ok);
      await p.look({ x: 0, z: 0, d: 48, a: 0.5, e: 0.7 }, { t: 12 });
      for (const o of [{ bo: 'saal', ts: 'west', ch: 'eck', d: 6 }, { bo: 'schiff', ts: 'zwei', ch: 'rund', d: 9 }]) {
        await put({ t: 'church', x: 0, z: 0, w: 18, h: 3, rot: 0, seed: 11, ...o });
        await pull('Seitenwand', 25, 70);
        const a = await item();
        await ok(o.bo + ': the side wall gives a transept', a.qh > 1 && Math.abs(a.d - o.d - 2 * a.qh) < 0.05, JSON.stringify(a));
        await pull('Chor', 90, -25);
        const b = await item();
        await ok(o.bo + ': the choir grows and the front stays', b.cl > 3 && b.w > 18.5 && Math.abs(b.x - b.w / 2 - (a.x - a.w / 2)) < 0.05, JSON.stringify(b));
        await p.shot('church-' + o.bo);
        await undoRedo(p, ok, 'choir');
        await same(p, ok, 'church ' + o.bo);
        await p.run(() => __g.select(__g.W.items[0]));
        await p.look({ x: 0, z: 0, d: 48, a: 0.5, e: 0.7 }, { t: 12 });
        await p.wait(500);
        await pull('Seitenwand', -30, -110);
        await ok(o.bo + ': pushed in, the transept is gone', async () => (await item()).qh === 0, JSON.stringify(await item()));
        await p.press('#sel [data-k=bo]', 'Kreuz');
        await rest();
        await ok(o.bo + ': choosing the cross brings a transept back', () => p.run(() => __g.W.M.get(__g.W.items[0].id).out.zug.qh > 0.4));
      }
      await p.look({ x: 0, z: 0, d: 62, a: 0.3, e: 0.75 }, { t: 12 });
      await put({ t: 'fort', h: 4.5, d: 2, seed: 14, pts: [[-14, 9, 1], [13, 10, 1], [14, -11, 1], [-13, -10, 1], [-14, 9, 1]] });
      const stretch = () => p.run(() => {
        const { W } = __g;
        W.teil = [...W.virt.values()].find((v) => v.t === 'fortw' && v.id.includes(':w0.'));
        __g.select(W.items[0]);
      });
      await stretch();
      await p.wait(400);
      await pull('Dieses Mauerstück', -15, 60);
      const w = await item();
      await ok('a stretch of town wall moves out, the ring stays closed', w.pts[0][1] > 10 && w.pts[1][1] > 11 && w.pts[2][1] === -11 && JSON.stringify(w.pts[0]) === JSON.stringify(w.pts.at(-1)), JSON.stringify(w.pts));
      await stretch();
      await p.wait(400);
      await pull('Nur dieses', 0, -100);
      const h = await p.run(() => [...__g.W.virt.values()].filter((v) => v.t === 'fortw' && !v.low).map((v) => [v.id.split(':')[1], v.h]));
      await ok('only this stretch is higher', h.every(([id, h]) => (id.startsWith('w0.') ? h > 6 : h === 4.5)), JSON.stringify(h));
      await p.shot('wall-stretch');
      await undoRedo(p, ok, 'stretch');
      await same(p, ok, 'town wall');
    },
  ],
  // Barn: wings with gates. Castle: corners, one stretch of wall, upper castle and keep
  shapesYard: [
    {},
    async (p, ok) => {
      await p.meadow(60);
      const { put, rest, item, pull } = shaper(p, ok);
      await p.look({ x: 0, z: 0, d: 34, a: 0.4, e: 0.6 }, { t: 12 });
      await put({ t: 'barn', h: 1, x: 0, z: 0, w: 9, d: 6.5, rot: 0, seed: 47 });
      await pull('Wand herausziehen', 20, 90);
      const b = await item();
      await ok('barn: the wall gives a wing wide enough for a gate', b.fluegel?.length === 1 && b.fluegel[0].l > 2 && b.fluegel[0].b >= 3.6, JSON.stringify(b));
      await p.shot('barn');
      await undoRedo(p, ok, 'wing of a barn');
      await same(p, ok, 'barn with a wing');
      await p.look({ x: 0, z: 0, d: 74, a: 0.4, e: 0.75 }, { t: 12 });
      await put({ t: 'fest', x: 0, z: 0, r: 17, rot: 0.3, ga: 0, seed: 21 });
      const teil = (k) => p.run((k) => {
          const { W } = __g;
          W.teil = [...W.virt.values()].find((v) => v.t === 'festm' && v.id.endsWith(':0.' + k));
          __g.select(W.items[0]);
        }, k),
        plan = () => p.run(async () => {
          const { ebenen } = await import('/src/castle-plan.js'), { W } = __g, L = ebenen(W.items[0]);
          return { n: L[0].P.length, ebenen: L.length, c: L[1].c, a: L[1].P.length, kern: [...W.virt.values()].find((v) => v.kern)?.h, tief: L[0].P };
        });
      const v = await plan();
      await pull('Ecke einfügen', 0, 45);
      const e = await plan();
      await ok('castle: a corner is added', e.n === v.n + 1 && e.ebenen === v.ebenen, JSON.stringify([v.n, e.n]));
      await teil(0);
      await p.wait(400);
      await pull('Dieses Mauerstück', 30, 60);
      const m = await plan();
      await ok('castle: a stretch of wall moves with both its corners', m.tief.filter((q, i) => Math.hypot(q[0] - e.tief[i][0], q[1] - e.tief[i][1]) > 0.4).length === 2, JSON.stringify([e.tief, m.tief]));
      await teil(0);
      await p.wait(400);
      await pull('Nur dieses', 0, -90);
      const h = await p.run(() => [...__g.W.virt.values()].filter((v) => v.t === 'fortw' && v.stufe < 1).map((v) => v.h));
      await ok('castle: only this stretch is higher', Math.max(...h) > 5 && h.filter((x) => x === 3.4).length >= h.length / 2, JSON.stringify(h));
      await p.run(() => {
        const { W } = __g;
        W.teil = [...W.virt.values()].find((v) => v.t === 'festm' && v.id.includes(':1.'));
        __g.select(W.items[0]);
      });
      await p.wait(400);
      await pull('Obere Burg im', 40, 10);
      const o = await plan();
      await ok('castle: the upper castle moves and keeps its levels', Math.hypot(o.c[0] - m.c[0], o.c[1] - m.c[1]) > 0.5 && o.ebenen === v.ebenen, JSON.stringify([m.c, o.c]));
      await p.look({ x: 0, z: 0, d: 110, a: 0.4, e: 0.6 });
      await p.wait(500);
      await pull('Bergfried', 0, 90);
      await ok('castle: the keep is lower', async () => (await plan()).kern < v.kern, JSON.stringify([v.kern, await plan()]));
      await p.shot('castle');
      const g = await item();
      await pull('Größe ändern', 40, 0);
      const G = await item();
      await ok('castle: the size handle scales the reshaped outline', G.r > g.r && Math.abs(G.out[0][0] / g.out[0][0] - G.r / g.r) < 0.02, JSON.stringify([g.r, G.r, g.out[0], G.out[0]]));
      await undoRedo(p, ok, 'keep');
      await same(p, ok, 'castle');
      const bad = await p.run(async (o) => {
        const { checkItems } = await import('/src/saves.js');
        return checkItems([{ ...o, out: [[1, 'x']], iv: 3, ig: 'a', kh: null }]).map((i) => ['out', 'iv', 'ig', 'kh'].filter((k) => k in i).join())[0];
      }, await item());
      await ok('damaged shapes are dropped, the castle stays', bad === '', bad);
    },
  ],
  // News: once after an update as a card, always in the help, never for someone who starts fresh
  news: [
    {},
    async (p, ok) => {
      const card = () => p.run(() => (document.querySelector('#guide').hidden ? '' : document.querySelector('#guide').textContent)),
        seen = (v) => p.run((v) => (v ? localStorage.setItem('winkelhag.neues', JSON.stringify(v)) : localStorage.removeItem('winkelhag.neues')), v);
      await ok('nothing new, no card', (await card()) === '', await card());
      await seen('1.0.0');
      await p.reload();
      await ok('after an update the card shows the news', (await card()).includes('Das ist neu'), await card());
      await p.shot('news-card');
      await p.size(390, 800);
      await p.wait(600);
      await p.shot('news-card-390');
      await p.size(1600, 900);
      await p.press('#guide [data-a=mehr]');
      const n = await p.run(() => [document.querySelectorAll('#help[open] h4').length, document.querySelectorAll('#help dt').length]);
      await ok('the button opens the news of all versions', n[0] > 3 && n[1] > n[0], JSON.stringify(n));
      await p.shot('news');
      await p.press('#ok');
      await p.reload();
      await ok('once seen, it stays away', (await card()) === '', await card());
      await p.key('h');
      await p.press('#neues');
      await ok('the help leads to the news and back', () => p.run(() => document.querySelector('#help h2').textContent === 'Was ist neu?'));
      await p.press('#no');
      await p.wait(200);
      await ok('back in the help', () => p.run(() => !!document.querySelector('#help[open] #neues')));
    },
  ],
  // The eraser: marks exactly what goes, a click takes it, a drag rubs, one drag is one step
  eraser: [
    {},
    async (p, ok) => {
      const set = async (items, d = 60) => {
          await p.meadow(d);
          await p.run((l) => {
            for (const it of l) __g.W.add(it);
            __g.W.sync();
          }, items);
          await p.until(() => __g.ready() && !__g.W.T.mv, 'things stand');
          await p.key('x');
          await p.fill('#size', 1);
          await p.wait(300);
        },
        at = (x, z, y = 0) => spot(p, x, y, z),
        marked = () => p.run(() => [...__g.rad.marken.values()].filter((m) => m.ziel).map((m) => m.it.id).sort((a, b) => a - b).join()),
        ids = () => p.run(() => __g.W.items.map((i) => i.id).join()),
        steps = () => p.run(() => __g.steps[0]),
        away = async () => (await p.move(...(await at(0, 24))), await p.wait(500)),
        clean = () => p.run(() => !__g.rad.marken.size && !__g.rad.geht.length),
        house = { id: 1, t: 'house', x: 0, z: 0, w: 7, d: 6, h: 2, rot: 0, seed: 11 },
        tree = (id, x, z) => ({ id, t: 'tree', k: 'busch', x, z, s: 1, seed: 5 });

      await set([house, { ...house, id: 2, x: 14, seed: 12 }, tree(3, -9, 2), tree(4, -11, 2), tree(5, -10, 4), tree(6, -16, 2)]);
      await away();
      await ok('nothing is marked on the meadow', (await marked()) === '' && (await clean()));
      const roof = await at(0, 0, 4);
      await p.move(...roof);
      await ok('hover marks the house and nothing else', async () => (await marked()) === '1');
      await ok('its name stands beside the mouse', () => p.run(() => document.querySelector('#radn.an')?.textContent === 'Haus'));
      await p.wait(400);
      await ok('the marking lies on the model', () => p.run(() => [...__g.rad.marken.values()][0].L.some((e) => e.visible && e.parent)));
      await p.shot('hover-house');
      await away();
      await ok('the marking goes with the mouse', clean);
      await p.fill('#size', 3);
      await p.move(...(await at(-10, 2.6)));
      await ok('a large eraser marks what it covers', async () => (await marked()) === '3,4,5');
      await ok('and counts it', () => p.run(() => document.querySelector('#radn.an')?.textContent === '3 Dinge'));
      await p.shot('hover-several');
      let was = await p.items(),
        n = await steps();
      await p.click(...(await at(-10, 2.6)));
      await ok('a click takes exactly the marked', async () => (await ids()) === '1,2,6');
      await ok('a click is one step', (await steps()) === n + 1);
      await p.key('Control+z');
      await ok('undo restores exactly', async () => was === (await p.items()));

      // a big building: safe from a twitch, gone after a rub, quick with a click
      await p.fill('#size', 1);
      await away();
      n = await steps();
      const [l, r] = [await at(-6, 0, 3), await at(7, 0, 3)];
      await p.move(...l);
      await p.down();
      await p.move(...r, 3);
      await p.move(...(await at(4, 12)), 2);
      await p.up();
      await p.wait(300);
      await ok('a twitch across a house leaves it', (await ids()) === '1,2,3,4,5,6' && (await steps()) === n);
      await ok('and it springs back', () => p.run(() => { const m = __g.W.M.get(1).mesh; return m.matrixAutoUpdate && !m.position.y; }));
      await p.move(...roof);
      await p.down();
      for (let i = 0; i < 60 && (await ids()).startsWith('1,'); i++) {
        await p.move(roof[0] + (i % 2 ? 22 : -22), roof[1] + (i % 3) * 3, 2);
        if (i === 2) await p.shot('rubbing');
      }
      await p.up();
      await ok('rubbing removes it', (await ids()) === '2,3,4,5,6', await ids());
      await ok('nothing is left of it', clean);
      await p.key('Control+z');
      await p.wait(500);
      await p.move(...(await at(14, 0, 4)));
      await p.wait(200);
      await p.down();
      await p.up();
      await ok('a click removes a house at once', async () => (await ids()) === '1,3,4,5,6');
      await p.key('Control+z');
      await ok('back again', async () => was === (await p.items()));

      // one drag over a row of bushes, fast enough to jump over them between two pictures
      const row = Array.from({ length: 9 }, (_, i) => tree(i + 1, -16 + i * 4, 0));
      await set([...row, { ...house, id: 20, z: -12 }]);
      was = await p.items();
      n = await steps();
      await p.move(...(await at(-19, 0)));
      await p.down();
      await p.move(...(await at(19, 0)), 4);
      await p.wait(200);
      await p.shot('drag');
      await p.up();
      await ok('a drag takes everything it passes', async () => (await ids()) === '20', await ids());
      await ok('a drag is one step', (await steps()) === n + 1, [n, await steps()]);
      await p.key('Control+z');
      await ok('one undo brings all back', async () => was === (await p.items()));
      await p.move(...(await at(-19, 0)));
      await p.down();
      await p.move(...(await at(3, 0)), 6);
      await p.wait(200);
      const left = (await ids()).split(',').length;
      await p.key('Escape');
      await ok('Escape during a drag brings everything back', async () => left < 10 && was === (await p.items()) && (await steps()) === n, left);
      await p.move(...(await at(19, 0)), 4);
      await p.up();
      await p.wait(300);
      await ok('and the rest of that drag does nothing', was === (await p.items()));

      // lines: only the piece under the eraser, the rest does not move
      const path = { id: 1, t: 'path', w: 2, cob: 1, seed: 3, pts: [[-22, 4], [-14, -2], [-5, 3], [6, -3], [15, 4], [23, 0]] },
        ring = Array.from({ length: 13 }, (_, i) => [Math.round(Math.sin((i / 12) * Math.PI * 2) * 80) / 10, Math.round(-160 - Math.cos((i / 12) * Math.PI * 2) * 80) / 10]);
      await set([path, { id: 2, t: 'wall', kind: 'mauer', h: 1.3, seed: 4, pts: ring }], 75);
      was = await p.items();
      const mid = await p.run(() => {
        const l = __g.W.paths[0].pts, q = l[l.length >> 1];
        return [q.x, q.z];
      });
      await p.move(...(await at(...mid)));
      await ok('a path shows the piece that goes', () => p.run(() => document.querySelector('#radn.an')?.textContent === 'Weg, ein Stück'));
      await p.wait(300);
      await p.shot('hover-path');
      await p.click(...(await at(...mid)));
      const off = await p.run(async (path) => {
        const { sample } = await import('/src/util.js'),
          o = sample(path.pts, 0.2),
          l = __g.W.items.filter((i) => i.t === 'path');
        return [l.length, Math.max(...l.flatMap((i) => sample(i.pts, 0.5).map((q) => Math.min(...o.map((s) => Math.hypot(s.x - q.x, s.z - q.z))))))];
      }, path);
      await ok('a click opens a gap in the path, the rest stays in place', off[0] === 2 && off[1] < 0.35, off);
      await ok('the gap is as wide as it was marked', () => p.run((m) => Math.min(...__g.W.paths.flatMap((l) => l.pts.map((q) => Math.hypot(q.x - m[0], q.z - m[1])))) - 1 > 0.9, mid));
      await p.move(...(await at(0, -8, 0.6)));
      await p.wait(300);
      await p.shot('hover-wall');
      await p.click(...(await at(0, -8, 0.6)));
      await ok('a ring of wall gets one gap and stays one wall', async () => p.run(() => { const l = __g.W.items.filter((i) => i.t === 'wall'), q = l[0]?.pts; return l.length === 1 && Math.hypot(q[0][0] - q.at(-1)[0], q[0][1] - q.at(-1)[1]) > 1; }));
      await p.wait(1200);
      await p.shot('gaps');
      await same(p, ok, 'erased lines');
      await p.key('x');
      const q = await at(-14, 0);
      await p.move(...q);
      await p.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16, modifiers: 8 });
      await p.wait(300);
      const whole = await p.run(() => [...__g.rad.marken.values()].filter((m) => m.ziel && !m.s).length);
      for (const type of ['mousePressed', 'mouseReleased']) await p.cdp('Input.dispatchMouseEvent', { type, x: q[0], y: q[1], button: 'left', buttons: +(type === 'mousePressed'), clickCount: 1, modifiers: 8 });
      await p.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16 });
      await ok('with Shift the whole path goes', async () => whole === 1 && (await p.count()).path === 1, [whole, JSON.stringify(await p.count())]);

      // the ground: a click takes a hill, a drag across it never does
      await set([{ id: 1, t: 'hill', x: 0, z: 0, r: 9, h: 3, seed: 2 }, tree(2, 12, 6)]);
      await p.drag([await at(-6, 1), await at(4, 2)], 8);
      await ok('dragging over a hill leaves it', (await ids()) === '1,2');
      await p.move(...(await at(0, 0)));
      await p.wait(200);
      await p.click(...(await at(0, 0)));
      await ok('a click takes the hill', async () => (await ids()) === '2');
      await p.key('Control+z');
      await p.wait(300);

      // every kind of building of a village: marked, removed and brought back without an error or a leftover
      await p.run((n) => void __g.newVillage(n), 82);
      await p.wait(500);
      await p.loaded();
      await p.key('x');
      was = await p.items();
      const kinds = await p.run(async () => {
        const seen = new Set(), bad = [], W = __g.W, wait = (ms) => new Promise((r) => setTimeout(r, ms));
        for (const it of [...W.items]) {
          if (seen.has(it.t) || ['river', 'lake', 'sea', 'hill', 'platz'].includes(it.t)) continue;
          seen.add(it.t);
          const [x, z] = it.pts ? it.pts[it.pts.length >> 1] : [it.x, it.z];
          Object.assign(__g.view, { x, z, d: 45 }), Object.assign(__g.goal, { x, z, d: 45 });
          const n = W.items.length, act = {}, e = { clientX: innerWidth / 2, clientY: innerHeight / 2, shiftKey: true };
          await wait(60);
          act.wahl = null;
          __g.rad.druck(e, act);
          act.wahl = new Map([[it, null]]);
          __g.rad.los(e, act);
          if (W.items.length !== n - 1 || W.items.includes(it)) bad.push(it.t);
          await wait(550);
          if ([...W.M.values()].some((m) => m.mesh?.userData.id === it.id)) bad.push(it.t + ' left behind');
        }
        return [seen.size, bad.join()];
      });
      await ok('every kind of thing can be erased', kinds[0] > 8 && !kinds[1], kinds);
    },
  ],
  // What near buildings of a kind put between them, read from the game's own table, so new rules are covered without a change here
  connections: [
    {},
    async (p, ok) => {
      await p.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); // shorter building sites
      await p.meadow(85);
      const types = await p.run(async () => {
          const { VERBUND } = await import('./src/extra.js'),
            seen = new Map(),
            find = (t) => __g.TOOLS.flatMap((g, i) => (g.list || []).map((e, j) => ({ e, i, j }))).find(({ e }) => e.o?.t === t && (e.kind !== 'line' || e.w));
          return Object.entries(VERBUND).flatMap(([t, r]) => {
            const R = [r].flat()[0];
            if (!R) return [];
            const m = R.mit || [t],
              a = find(t),
              b = find(m.includes(t) ? t : m[0]);
            if (!a || !b) return []; // parts of a farm have no tool of their own
            const first = !seen.has(R.bau);
            seen.set(R.bau, t);
            const half = ({ e }) => (e.r || e.w / 2) || 3;
            return [{ t, first, a: [a.i, a.j], b: [b.i, b.j], x: half(a), y: half(b), gap: Math.min(R.weite * 0.7, Math.max(6, (R.nah || 0) + 2)) }];
          });
        }),
        // the mouse may have scrolled the map while it rested at the edge
        clear = async () => {
          await p.run(() => ((__g.W.items = []), __g.W.sync()));
          await p.look({ x: 0, z: 0, d: 85, a: 0, e: 0.95 }, { t: 15 });
        },
        screen = (x, z) =>
          p.run((x, z) => {
            let [u, v] = [800, 450];
            const g = (u, v) => ((q) => [q.x, q.z])(__g.inp.ground({ clientX: u, clientY: v }));
            for (let i = 0; i < 12; i++) {
              const a = g(u, v), b = g(u + 4, v), c = g(u, v + 4),
                m = [(b[0] - a[0]) / 4, (c[0] - a[0]) / 4, (b[1] - a[1]) / 4, (c[1] - a[1]) / 4],
                d = m[0] * m[3] - m[1] * m[2],
                [e, f] = [x - a[0], z - a[1]];
              u += (e * m[3] - f * m[1]) / d;
              v += (f * m[0] - e * m[2]) / d;
            }
            return [u, v];
          }, x, z),
        put = async ([i, j], x) => {
          await p.run((i) => __g.setTool(__g.TOOLS[i]), i);
          await p.press(`#sub button[data-i="${j}"]`);
          await p.click(...(await screen(x, 2)));
          await p.wait(150);
        },
        // Connected, pulled apart with the mouse, undone. The second building stands at x, z
        apart = async (name, x, z = 2) => {
          await p.until(() => !__g.W.queue.length && [...__g.W.sites.values()].every((s) => s.done), name + ' building sites', 60);
          await ok(name + ': connection appears', async () => (await built()) > 0, await links());
          const before = await p.items(),
            base = await screen(x, z),
            // a spot where the mouse really meets the second building
            s = await p.run(([x, y]) => {
              for (let r = 0; r < 160; r += 8)
                for (let a = 0; a < 6.3; a += 0.5) {
                  const e = { clientX: x + Math.sin(a) * r, clientY: y - Math.cos(a) * r };
                  if (__g.inp.pick(e) === __g.W.items[1]) return [e.clientX, e.clientY];
                }
              return [x, y];
            }, base),
            f = await screen(x + 4, z - 36),
            far = [s[0] + f[0] - base[0], Math.max(90, s[1] + f[1] - base[1])];
          await p.drag([s, [(s[0] + far[0]) / 2, (s[1] + far[1]) / 2], far], 10);
          await ok(name + ': gone after pulling away', async () => before !== (await p.items()) && !(await links()) && !(await built()));
          await p.key('Escape');
          await p.key('Control+z');
          await ok(name + ': back after undo', async () => before === (await p.items()) && (await built()) > 0);
        },
        still = (n) => p.until(() => !__g.W.T.mv, n + ': ground at rest', 20), // heights only count once the ground has settled
        links = () => p.run(() => __g.W.verbund.L.length),
        built = () => p.run(() => [...__g.W.verbund.M.values()].filter((m) => m.mesh).length),
        silent = [];
      await ok('connected types found', types.length > 20, types.length);
      for (const t of types) {
        await clear();
        const mid = (t.x + t.y + t.gap) / 2,
          xb = mid;
        await put(t.a, -mid);
        await put(t.b, xb);
        await putAway(p);
        await still(t.t);
        if (!t.first) {
          // a piece counts once it has left the hand, which can take a few frames on a busy computer
          for (let i = 0; i < 20 && !(await links()); i++) await p.wait(200);
          if (!(await links())) silent.push(t.t + ' ' + (await p.run(() => JSON.stringify([__g.W.items.map((i) => [i.t, i.x, i.z, i.w, i.d]), [...__g.W.draft], [...__g.W.verbund.C.values()].map((c) => [c.gap, !!c.R, c.L === null])]))));
          continue;
        }
        await apart(t.t, xb);
      }
      // A tree house also reaches out to ordinary buildings. Over the bridge there is a way for people
      for (const [name, x, z, l] of [
        ['tree house and house', 5, 2, [{ t: 'baumhaus', x: -3.5, z: 2, r: 2.6, h: 3, seed: 4 }, { t: 'house', x: 5, z: 2, w: 6, d: 6, h: 2, rot: 0, seed: 12 }]],
        ['tree house and town wall', 1, 8, [{ t: 'fort', pts: [[-14, 1], [14, 1]], h: 4, d: 2, dk: 'offen', seed: 3 }, { t: 'baumhaus', x: 1, z: 8, r: 2.4, h: 3, seed: 9 }]],
        ['tree house and town wall, other side', 1, -6, [{ t: 'fort', pts: [[-14, 1], [14, 1]], h: 4, d: 2, dk: 'offen', seed: 3 }, { t: 'baumhaus', x: 1, z: -6, r: 2.4, h: 3, seed: 9 }]],
      ]) {
        await clear();
        await p.run((l) => (l.forEach((i) => __g.W.add(i)), __g.W.sync()), l);
        await still(name);
        await apart(name, x, z);
        await ok(name + ': people can cross', () => p.run(() => [...__g.W.verbund.M.values()].some((m) => m.out?.lauf)));
      }
      await ok('all other types connect', !silent.length, silent.join());
      const ways = () => p.run(() => __g.W.verbund.L.map((l) => l.L.weg)),
        a = await (await still('end'), ways());
      await same(p, ok, 'connections');
      await still('reload');
      const b = await ways(),
        flat = (l) => l.flat(2),
        off = Math.max(...flat(a).map((v, i) => Math.abs(v - flat(b)[i])));
      await ok('same connections after reload', a.length > 0 && flat(a).length === flat(b).length && off < 0.03, off);
      // Buildings that have stood for a while keep their triangles in another order, see lod.js. A connection built then must look the same
      const sizes = () => p.run(() => [...__g.W.verbund.M].map(([k, m]) => k + ' ' + (m.mesh?.geometry.attributes.position.count || 0)).sort().join()),
        first = await sizes();
      await p.run(() => {
        for (const n of __g.W.M.values()) {
          const I = n.mesh?.geometry.index?.array;
          if (I) for (let a = 0, b = I.length - 6; a < b; a += 6, b -= 6) for (let i = 0; i < 6; i++) [I[a + i], I[b + i]] = [I[b + i], I[a + i]];
        }
        for (const m of __g.W.verbund.M.values()) m.key = '';
        __g.W.verbund.offen = true;
      });
      await p.wait(800);
      await ok('same connections beside buildings at rest', first === (await sizes()), first + ' / ' + (await sizes()));
      // Neighbors of different kinds: every rule in NACHBARN connects at least one of its pairs, nine pairs at a time
      const pairs = await p.run(async () => {
        const { NACHBARN } = await import('./src/extra.js'),
          tools = __g.TOOLS.flatMap((g) => g.list || []),
          find = (t) => ((e) => e && (e.r || e.w) && { ...e.o, ...(e.r ? { r: e.r } : { w: e.w, d: e.d, rot: 0 }), h: e.o.h || e.h || 2, t })(tools.find((e) => e.o?.t === t && e.kind !== 'line'));
        return NACHBARN.filter((R) => R.zu).map((R) => {
          const l = R.von.flatMap((a) => R.zu.map((b) => [find(a), find(b)])).filter(([a, b]) => a && b && R.n !== 'hang');
          return { n: R.n, l: l.filter((_, i) => i % Math.ceil(l.length / 3) === 0), gap: Math.min(R.weite * 0.7, Math.max(6.6, R.nah || 0)) };
        }).filter((R) => R.l.length);
      });
      await ok('neighbor rules found', pairs.length > 25, pairs.length);
      const lone = new Set(pairs.map((R) => R.n)),
        all = Math.max(...pairs.map((R) => R.l.length));
      for (let round = 0; round < all && lone.size; round++) {
        const list = pairs.filter((R) => lone.has(R.n) && R.l[round]);
        for (let i = 0; i < list.length; i += 9) {
          const part = list.slice(i, i + 9);
          await clear();
          const seen = await (await p.run((part) => {
            const half = (o) => o.r || o.w / 2;
            part.forEach(({ l: [a, b], gap }, k) => {
              const [x, z] = [((k % 3) - 1) * 40, (Math.floor(k / 3) - 1) * 40];
              __g.W.add({ ...a, x: x - half(a) - gap / 2, z, seed: 5 + k }), __g.W.add({ ...b, x: x + half(b) + gap / 2, z, seed: 25 + k });
            });
            __g.W.sync();
          }, part.map((R) => ({ l: R.l[round], gap: R.gap }))), await still('neighbors'), await p.until(() => !__g.W.queue.length && !__g.W.verbund.offen, 'neighbors', 60), p.run(() => __g.W.verbund.L.map((c) => [c.R.n, c.a.x, c.a.z])));
          part.forEach((R, k) => seen.some(([n, x, z]) => n === R.n && Math.abs(x - ((k % 3) - 1) * 40) < 20 && Math.abs(z - (Math.floor(k / 3) - 1) * 40) < 20) && lone.delete(R.n));
        }
      }
      await ok('every neighbor rule connects', !lone.size, [...lone].join());
      // Three houses around a free spot share a yard. The preview shows it before the third one stands
      const yard = [[-8, 2, 15, 1.57], [0, -6, 17, 0]].map(([x, z, seed, rot]) => ({ t: 'house', x, z, w: 6, d: 6, h: 2, rot, seed }));
      await clear();
      await p.run((l) => (l.forEach((i) => __g.W.add(i)), __g.W.sync()), yard);
      await still('yard');
      const before = await p.items();
      const preview = () => p.run(() => JSON.stringify(__g.W.verbund.ahnung({ id: __g.W.items[2]?.id, t: 'house', x: 8, z: 2, w: 6, d: 6, h: 2, rot: -1.57, seed: 16 }))),
        promised = await preview();
      await ok('preview of a yard', promised.length > 200);
      await p.run(() => __g.setTool(__g.TOOLS.find((g) => g.list?.some((e) => e.o?.t === 'house'))));
      await p.press('#sub button[data-i="0"]');
      await p.move(...(await screen(9, 4)));
      await p.move(...(await screen(8, 2)));
      await ok('preview under the mouse', () => p.run(() => document.querySelector('#ov .band')?.getAttribute('d')?.length > 20));
      await ok('the preview changes nothing', before === (await p.items()) && !(await links()));
      await putAway(p);
      await p.run(() => (__g.W.add({ t: 'house', x: 8, z: 2, w: 6, d: 6, h: 2, rot: -1.57, seed: 16 }), __g.W.sync()));
      await ok('yard between three houses', () => p.run(() => __g.W.verbund.L.some((c) => c.R.n === 'hof' && __g.W.verbund.M.get(c.k)?.mesh)));
      await ok('the preview kept its promise', promised === (await preview()));
      await ok('one connection where a yard is', async () => (await links()) === 1, await links());
      // The older links between two houses show in the preview as well, and only where they come
      await clear();
      const rows = [0, 1, 2, 3, 4, 5].map((i) => ({ x: ((i % 3) - 1) * 36, z: i < 3 ? -14 : 14, gap: 1.6 + i * 0.7, seed: 40 + i }));
      await p.run((l) => (l.forEach((o) => __g.W.add({ t: 'house', x: o.x - 3 - o.gap / 2, z: o.z, w: 6, d: 6, h: 2, rot: 0, seed: o.seed })), __g.W.sync()), rows);
      await still('houses');
      await p.until(() => !__g.W.queue.length, 'houses', 60);
      const shown = await p.run((l) => l.map((o) => __g.W.btw.ahnung({ t: 'house', x: o.x + 3 + o.gap / 2, z: o.z, w: 6, d: 6, h: 2, rot: 0, seed: o.seed + 20 }).length > 0), rows);
      await p.run((l) => (l.forEach((o) => __g.W.add({ t: 'house', x: o.x + 3 + o.gap / 2, z: o.z, w: 6, d: 6, h: 2, rot: 0, seed: o.seed + 20 })), __g.W.sync()), rows);
      await ok('preview between two houses comes true', shown.some(Boolean) && (await p.until((l, s) => ((M) => l.every((o, i) => s[i] === [...M.keys()].some((k) => ((q) => q && q[0] !== q[1] && q.every((id) => ((b) => b && Math.abs(b.x - o.x) < 12 && Math.abs(b.z - o.z) < 8)(__g.W.get(+id))))(/^\d+:\d+$/.test(k) && k.split(':')))))(__g.W.btw.M), 'links between houses', 40, rows, shown).then(() => true, () => false)), shown.join());
      await ok('no building errors', !(await p.run(() => __g.W.errors))?.length, await p.run(() => __g.W.errors));
      await p.shot('connections');
    },
  ],
  // Quays: the wall stands on the drawn line, follows the shore and joins its neighbors without a gap
  quay: [
    {},
    async (p, ok) => {
      await p.newMap('kueste-normal-ohne-7', 'Test quay');
      await p.look({ x: -14, z: -4, d: 78, a: 1.6, e: 1.1 }, { t: 12 });
      // The free shore as the player sees it, before anything stands there
      const shore = await p.run(async () => {
          const { uferzug } = await import('/src/harbor-rast.js');
          return uferzug(__g.W, -14, -4).l;
        }),
        at = async (...l) => {
          await p.move(700, 250); // the toolbar lies at the edge, where the view scrolls
          await p.wait(600);
          return p.run((q) => q.map(({ x, z }) => {
              const v = __g.cam.position.clone().set(x, Math.max(__g.ter.h(x, z), -0.6), z).project(__g.cam);
              return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
            }), l.map((s) => shore.reduce((m, q) => (Math.abs(q.s - s) < Math.abs(m.s - s) ? q : m))));
        },
        put = async (name, ...l) => {
          await p.tool('Hafen', name);
          await p.drag(await at(...l));
          await putAway(p);
          await p.wait(600);
        },
        // smallest distance between the ends of the last piece and all others
        gap = () =>
          p.run(async () => {
            const { kante } = await import('/src/harbor-ground.js'),
              l = __g.W.items.filter((i) => i.t === 'kai' || i.ufer).map((i) => kante(i).pts),
              n = l.pop();
            return l.length ? Math.min(...l.flatMap((q) => [q[0], q.at(-1)]).flatMap((a) => [n[0], n.at(-1)].map((b) => Math.hypot(a.x - b.x, a.z - b.z)))) : 99;
          }),
        clear = async (n) => {
          for (let i = 0; i < n; i++) await p.key('Control+z'), await p.wait(500);
        },
        joined = async (name) => ((g) => ok(name, g < 0.05, 'gap ' + g.toFixed(2) + ' m'))(await gap());
      await put('Kai', -14, -7, 0, 2);
      await ok('a quay as long as drawn', async () => Math.abs((await p.run(() => __g.W.items.filter((i) => i.t === 'kai').at(-1).pts.length)) - 5) < 2);
      await put('Kai', 5, 12, 20);
      await joined('a quay begun near another joins it');
      await clear(1);
      await put('Kai', 22, 12, 0, -8);
      await joined('a quay drawn into another ends at it');
      await clear(1);
      await put('Kai', -4, -4);
      await joined('a click on a quay continues it');
      await clear(1);
      await put('Speicherstadt', 5, 14, 26);
      await joined('warehouses join a quay');
      await clear(2);
      await put('Speicherstadt', -26, -14, 0);
      await put('Kai', 22, 12, 0, -8);
      await joined('a quay joins warehouses');
      await p.shot('quay');
      await clear(1);
      // the end handle makes it longer along the shore, and the wall stays on the line
      await clear(1);
      await put('Kai', -14, -7, 0);
      await p.run(() => __g.W.items.find((i) => i.t === 'kai').id);
      const [mid] = await at(-7);
      await p.until(() => !__g.W.queue.length && ![...__g.W.sites.values()].some((s) => !s.done), 'quay is built');
      await p.click(mid[0], mid[1] + 9);
      await p.wait(600);
      const long = () => p.run(async () => (await import('/src/harbor-ground.js')).kante(__g.W.items.find((i) => i.t === 'kai')).L),
        a = await long(),
        d = await p.run(() => {
          const l = [...document.querySelectorAll('#handles .dot:not(.plus)')].map((b) => b.getBoundingClientRect()).map((r) => [r.x + r.width / 2, r.y + r.height / 2]);
          return l.at(-1);
        });
      const [to] = await at(16);
      await p.drag([d, to]);
      await p.wait(600);
      await ok('the end handle follows the shore', async () => (await long()) > a + 8, a.toFixed(1) + ' m to ' + (await long()).toFixed(1) + ' m');
      await ok('the wall stands on the line', async () =>
        p.run(async () => {
          const { kante } = await import('/src/harbor-ground.js'),
            it = __g.W.items.find((i) => i.t === 'kai'),
            F = kante(it);
          return it.pts.every(([x, z]) => Math.min(...F.pts.map((q) => Math.hypot(q.x - x, q.z - z))) < 0.5);
        }),
      );
      await same(p, ok, 'quay');
    },
  ],
  // Gulls: the wings of a sitting gull lie against its body, it stands on a post, and it flies off when the post is gone
  gulls: [
    {},
    async (p, ok) => {
      await p.meadow(60);
      const id = await p.run(() => {
        const k = { t: 'kai', fest: 1, k: 1, w: 4.6, mat: 'stein', leb: 0, sp: 0, seed: 7, pts: [[-14, 0], [-5, 1], [5, 0], [14, 2]] };
        __g.W.add(k);
        __g.W.sync();
        return k.id;
      });
      // the gulls are the instanced meshes with 14 places: body, two wings
      await p.until(() => {
        const l = [];
        __g.scene.traverse((o) => o.isInstancedMesh && o.instanceMatrix.count === 14 && o.count > 0 && l.push(o));
        window.__gulls = l;
        return l.length >= 3;
      }, 'gulls at the quay', 60);
      await p.run(() => {
        // per gull: where it is, how long it has been still, and how far its wings reach sideways and below the body
        const P = __g.cam.position.clone(),
          M = __gulls[0].matrix.clone(),
          B = M.clone(),
          was = [];
        window.__look = () =>
          Array.from({ length: __gulls[0].count }, (_, i) => {
            __gulls[0].getMatrixAt(i, B);
            const at = B.elements.slice(12, 15),
              o = (was[i] ??= { at, t: 0 });
            if (Math.hypot(...at.map((v, j) => v - o.at[j])) > 0.005) was[i] = { at, t: performance.now() };
            B.invert();
            let side = 0,
              below = 0;
            for (const w of __gulls.slice(1, 3)) {
              w.getMatrixAt(i, M);
              M.premultiply(B);
              const a = w.geometry.attributes.position;
              for (let j = 0; j < a.count; j++) P.fromBufferAttribute(a, j).applyMatrix4(M), (side = Math.max(side, Math.abs(P.x))), (below = Math.max(below, -P.y));
            }
            return { at, still: performance.now() - was[i].t, side, below };
          });
        window.__sits = () => __look().filter((g) => g.still > 1500 && g.at[1] < 3);
      });
      await p.until(() => __sits().length > 0, 'a gull sits down', 120);
      const [g] = await p.run(() => __sits());
      await ok('a sitting gull has its wings against the body', g.side < 0.2 && g.below < 0.14, `they reach ${g.side.toFixed(2)} m to the side and ${g.below.toFixed(2)} m down`);
      await ok('a flying gull has its wings open', () => p.run(() => __look().some((g) => g.still < 200 && g.at[1] > 3 && g.side > 0.5)));
      const post = await p.run((id, at) => (__g.W.M.get(id).out.sitz || []).map((s) => [Math.hypot(s[0] - at[0], s[2] - at[2]), at[1] - s[1]]).sort((a, b) => a[0] - b[0])[0], id, g.at);
      await ok('it stands on top of a post', post && post[0] < 0.05 && Math.abs(post[1] - 0.14) < 0.03, JSON.stringify(post));
      await p.look({ x: g.at[0], z: g.at[2], d: 6, a: 0.8, e: 0.4 });
      await p.wait(500);
      await p.shot('gull');
      await p.run((id) => {
        __g.W.del({ id });
        __g.W.add({ t: 'kai', fest: 1, k: 1, w: 4.6, mat: 'stein', leb: 0, sp: 0, seed: 7, pts: [[-14, 20], [-5, 21], [5, 20], [14, 22]] });
        __g.W.sync();
      }, id);
      await ok('it flies off when its post is gone', async () => {
        await p.wait(3000);
        return p.run((at) => !__look().some((g) => Math.hypot(g.at[0] - at[0], g.at[2] - at[2]) < 0.1), g.at);
      });
    },
  ],
  // Shadows or surfaces that jump back and forth from frame to frame while something is dragged
  flicker: [
    {},
    async (p, ok) => {
      await p.newMap('dorf-gross-82');
      await p.until(() => __g.ready() && __g.ter.lake, 'village by the water', 90);
      await p.look({ x: 0, z: 0, d: 90, a: 0.7, e: 0.6 }, { t: 15 });
      await p.wait(8000); // resting houses are merged by then, which changes what the reflection leaves out
      // Share of the picture that is brighter or darker than both the frame before and after, in most frames
      const watch = () => p.run(() => new Promise((done) => {
          const W = 160, H = 90, k = new OffscreenCanvas(W, H), x = k.getContext('2d', { willReadFrequently: true }), L = [], M = new Uint8Array(W * H);
          requestAnimationFrame(function g() {
            x.drawImage(document.querySelector('canvas'), 0, 0, W, H);
            const d = x.getImageData(0, 0, W, H).data;
            L.push(Float32Array.from(M, (_, i) => d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11));
            const [a, b, c] = L.slice(-3);
            if (c) M.forEach((_, i) => { const u = b[i] - a[i], v = b[i] - c[i]; if (u * v > 0 && Math.min(Math.abs(u), Math.abs(v)) > 6) M[i]++; });
            if (L.length < 40) return requestAnimationFrame(g);
            done((M.filter((v) => v > 25).length / M.length) * 100);
          });
        }));
      for (const [group, name] of [['Burg', 'Schloss'], ['Häuser', 'Haus']]) {
        await p.tool(group, name);
        await p.move(800, 300);
        await p.down();
        await p.move(880, 350);
        const r = watch();
        for (let i = 0; i < 40; i++) await p.move(880 + i * 1.5, 350 + i * 0.6), await p.wait(16);
        const share = await r;
        await ok('steady picture while dragging: ' + name, share < 0.3, share.toFixed(2) + ' % of the picture flickers');
        await p.up();
        await p.key('Escape');
        await p.key('Control+z');
        await p.wait(1500);
      }
    },
  ],
  surroundings: [
    {},
    async (p, ok) => {
      await p.meadow(100);
      await p.tool('Land', 'Fluss');
      await p.drag([[480, 350], [800, 372], [1120, 345]]);
      await p.tool('Wege', 'Pflasterstraße');
      await p.drag([[800, 640], [803, 470], [800, 372], [790, 200]]);
      await p.tool('Stadtmauer', 'Stadtmauer');
      await p.drag([[520, 520], [800, 535], [1080, 515]]);
      await p.tool('Häuser', 'Fachwerkzeile');
      await p.drag([[840, 440], [1040, 435]]);
      await putAway(p);
      await undoRedo(p, ok, 'four steps', 4);
      await p.wait(9000);
      const c = await p.count();
      await ok('river, road, wall and houses', c.river && c.path && c.fort && c.house > 1, JSON.stringify(c));
      await ok('houses in a row connect', await p.run(() => __g.W.items.filter((i) => i.t === 'house').some((i) => __g.W.J.get(i.id)?.key)));
      await ok('no building errors', !(await p.run(() => __g.W.errors))?.length);
      await p.look({ d: 60, a: 0.4, e: 0.5 });
      await p.wait(1000);
      await p.shot('surroundings');
      await same(p, ok, 'connected village');
    },
  ],
  // Town walls join with buildings and with each other, only from where things stand
  walls: [
    {},
    async (p, ok) => {
      // the parts that join, as text. Parts of buildings are only there while they touch
      const parts = () =>
          p.run(() => {
            const v = [...__g.W.virt.values()].filter((q) => q.of),
              n = (t) => v.filter((q) => q.t === t).length;
            return { shield: n('fortb'), lean: n('forta'), doors: v.reduce((s, q) => s + (q.an || []).filter(Boolean).length, 0), bridge: v.filter((q) => q.br).length, cross: v.filter((q) => q.nb).length, walls: n('fortw') };
          }),
        at = (z, x = 0) =>
          p.run((x, z) => {
            const h = __g.W.items.find((i) => i.t === 'house'),
              q = (x, y, z) => {
                const v = __g.cam.position.clone().set(x, y, z).project(__g.cam);
                return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
              },
              y = __g.W.T.h(h.x, h.z);
            return [q(h.x, y + 1.5, h.z), q(x, y + 1.5, z)];
          }, x, z),
        calm = () => p.until(() => !__g.W.queue.length && !__g.ter.mv && ![...__g.W.sites.values()].some((s) => !s.done), 'everything is built'),
        haul = async (z, x) => {
          await p.key('Escape');
          await p.key('Escape');
          const [a, b] = await at(z, x);
          await p.drag([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b]);
          await p.wait(600);
        };
      await p.meadow(48);
      await p.tool('Stadtmauer', 'Stadtmauer');
      await p.drag([[330, 430], [800, 430], [1270, 430]]);
      await p.tool('Häuser', 'Haus');
      await p.drag([[720, 620], [860, 720]]);
      await putAway(p);
      await p.run(() => (__g.W.items.find((i) => i.t === 'house').h = 3) && __g.W.sync());
      await calm();
      const wz = await p.run(() => __g.W.items.find((i) => i.t === 'fort').pts[0][1]),
        far = await p.items();
      await ok('a wall away from the house stands alone', async () => ((q) => !q.shield && !q.lean && !q.doors)(await parts()), JSON.stringify(await parts()));
      const hd = await p.run(() => __g.W.items.find((i) => i.t === 'house').d / 2);
      await haul(wz + hd + 1.9);
      await ok('a house beside the wall leans on it', async () => (await parts()).lean > 0, JSON.stringify(await parts()));
      await calm();
      await p.look({ d: 34, a: 0.4, e: 0.5 });
      await p.wait(1500);
      await p.shot('walls-lean');
      await p.look({ d: 48, a: 0, e: 0.95 });
      await p.wait(900);
      await haul(wz);
      await ok('a house in the line becomes part of the wall', async () => ((q) => q.shield === 1 && q.doors === 2)(await parts()), JSON.stringify(await parts()));
      await calm();
      await ok('the wall stops at the house', async () =>
        p.run(() => {
          const h = __g.W.items.find((i) => i.t === 'house');
          return ![...__g.W.virt.values()].some((q) => q.t === 'fortw' && Math.min(q.pts[0][0], q.pts[1][0]) < h.x && Math.max(q.pts[0][0], q.pts[1][0]) > h.x);
        }),
      );
      await p.look({ d: 34, a: 0.4, e: 0.5 });
      await p.wait(1500);
      await p.shot('walls-in-line');
      await p.look({ d: 48, a: 0, e: 0.95 });
      await p.wait(900);
      await ok('nothing of it is saved', !/fort[abtgw]"|"hid"/.test(await p.items()));
      // the same parts built in the worker and by the page itself
      const shape = () => p.run(() => [...__g.W.M].filter(([id]) => __g.W.byId.get(id)).map(([id, m]) => id + ':' + m.mesh.geometry.userData.n).sort().join()),
        again = async (own) => {
          await p.run((own) => {
            const W = __g.W;
            window.__f ??= W.faden;
            W.faden = own ? null : window.__f;
            for (const m of W.M.values()) m.key = '';
            W.sync();
          }, own);
          await calm();
          return shape();
        },
        before = await parts(),
        one = await again(false),
        two = await again(true);
      await ok('worker and page build the same', one === two && /:b/.test(one), one + ' / ' + two);
      await p.run(() => void (__g.W.faden = window.__f));
      await undoRedo(p, ok, 'house on the wall');
      await same(p, ok, 'joined wall');
      await calm();
      await ok('the same joints after loading', async () => JSON.stringify(before) === JSON.stringify(await parts()), JSON.stringify(await parts()));
      await p.look({ x: 0, z: 0, d: 48, a: 0, e: 0.95 }, { t: 15 });
      await p.wait(900);
      await haul(wz + 12);
      await ok('pulled away, the wall closes again', async () => ((q) => !q.shield && !q.lean && !q.doors)(await parts()), JSON.stringify(await parts()));
      // a second wall across the first
      await p.tool('Stadtmauer', 'Stadtmauer');
      await p.drag([[560, 250], [560, 430], [560, 640]]);
      await putAway(p);
      await ok('two crossing walls share one tower', async () => (await parts()).cross === 1, JSON.stringify(await parts()));
      await calm();
      await p.look({ d: 40, a: 0.4, e: 0.6 });
      await p.wait(1500);
      await p.shot('walls-cross');
      await undoRedo(p, ok, 'crossing wall');
      await ok('no building errors', !(await p.run(() => __g.W.errors))?.length);
    },
  ],
  mouse: [
    {},
    async (p, ok) => {
      await p.meadow(60);
      const goal = () => p.run(() => ['x', 'z', 'a', 'e'].map((k) => __g.goal[k])),
        diff = async (f) => {
          const a = await goal();
          await f();
          return (await goal()).map((v, i) => v - a[i]);
        },
        away = (d) => Math.hypot(d[0], d[1]);
      await p.move(800, 450);
      let d = await diff(() => p.drag([[800, 450], [900, 480]], 5, 'middle'));
      await ok('wheel button rotates and tilts', Math.abs(d[2]) > 0.1 && Math.abs(d[3]) > 0.02 && away(d) < 0.01, d);
      const under = (x, y) => p.run((x, y) => ((q) => [q.x, q.z])(__g.inp.ground({ clientX: x, clientY: y })), x, y),
        a = await under(700, 400);
      d = await diff(() => p.drag([[700, 400], [900, 520]], 8, 'right'));
      // the view glides after the mouse, which takes longer on a busy computer
      let b;
      await ok('right drag keeps the ground under the mouse', async () => ((b = await under(900, 520)), away(d) > 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1));
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) >= 1) console.log('        ground under the mouse:', a, b);
      for (const [n, x, y] of [['left', 3, 450], ['right', 1596, 450], ['top', 800, 3], ['bottom', 800, 896]]) {
        d = await diff(async () => (await p.move(x, y), await p.wait(900), await p.move(800, 450)));
        await ok(`${n} edge moves the map`, away(d) > 0.3, d);
      }
      await p.tool('Wege');
      await p.click(700, 300, 'right');
      await ok('right click puts the tool away', (await p.run(() => document.querySelector('#bar [aria-pressed=true]').textContent.trim())) === 'Auswählen');
      // Fields are mostly bare ground: a click between the plants counts as well, and something in front of them wins
      for (const crop of ['kuerbis', 'sonne', 'wein']) {
        await p.meadow(45);
        await p.run((crop) => {
          __g.W.add({ t: 'field', crop, x: 0, z: 0, w: 10, d: 8, rot: 0.3, seed: 5 });
          __g.W.add({ t: 'house', x: 0, z: 9, w: 6, d: 5, h: 1, rot: 0, seed: 3 });
          __g.W.sync();
        }, crop);
        await p.until(() => __g.ready(), crop);
        const spots = await p.run(() => {
            const at = (x, y, z) => ((v) => [(v.x + 1) * innerWidth / 2, (1 - v.y) * innerHeight / 2])(__g.cam.position.clone().set(x, y, z).project(__g.cam));
            return { field: [-3.3, -1.1, 1.1, 3.3].flatMap((x) => [-2.5, 0, 2].map((z) => at(x, __g.ter.h(x, z), z))), house: at(0, __g.ter.h(0, 9) + 2.5, 9) };
          }),
          hit = async ([x, y]) => {
            await p.key('Escape');
            await p.click(x, y);
            return p.run(() => document.querySelector('#sel').hidden ? '' : __g.inp && (__g.W.items.find((i) => i.id === __g.sel?.id) || {}).t);
          },
          got = [];
        for (const q of spots.field) got.push(await hit(q));
        await ok(crop + ' field: every click selects it', got.every((t) => t === 'field'), got.join());
        await ok(crop + ' field: the house beside it stays its own', (await hit(spots.house)) === 'house');
      }
    },
  ],
  saves: [
    {},
    async (p, ok) => {
      await p.meadow();
      await p.tool('Häuser', 'Haus');
      await p.drag([[600, 400], [720, 480]]);
      await p.wait(1500);
      const A = await p.items();
      await p.key('Control+s');
      await p.wait(1000);
      await ok('saving is confirmed', async () => /gesichert/.test(await p.hint()));
      await p.drag([[900, 400], [1020, 480]]);
      await p.wait(1500);
      const B = await p.items();
      await ok('second house', A !== B);
      await p.press('#b-save');
      await p.wait(500);
      await p.reloads(() => p.press('#dorf li [data-a=lade]'), 1500);
      await ok('loading restores the saved state', async () => A === (await p.items()));
      await p.press('#b-save');
      await p.wait(500);
      await p.shot('saves');
      await p.reloads(() => p.run(() => [...document.querySelectorAll('#dorf li')].find((l) => /Vor dem/.test(l.textContent)).querySelector('[data-a=lade]').click()), 1500);
      await ok('the state before loading is kept', async () => B === (await p.items()));
      await same(p, ok, 'after loading twice');
    },
  ],
  share: [
    {},
    async (p, ok) => {
      await p.newMap('fluss-normal-viele-3', 'River <b>');
      await p.run(() => {
        const G = __g.ter.G.slice();
        for (let i = 40000; i < 40060; i++) G[i] += 3.5;
        __g.ter.load(G);
        __g.W.tv++;
        __g.W.sync();
        __g.vil.dirt();
      });
      await p.wait(1500);
      const a = await sum(p),
        l = await link(p, '#dorf .new [data-a=teil]');
      await ok('link is short enough', l.length < 500, l.length + ' characters');
      await p.shot('share');
      const maps = () => p.run(async () => (await __g.vil.saves.list()).length),
        n = await maps();
      await p.go('?frisch' + l);
      await ok('opening the link gives the same map', a === (await sum(p)), (await sum(p)) + ' / ' + a);
      await ok('as a new map, address short again', (await maps()) === n + 1 && !(await p.run(() => location.hash)));
      await p.reload();
      await ok('stays after reload, no second copy', a === (await sum(p)) && (await maps()) === n + 1);
    },
  ],
  // into the running game, damaged links and links with bad intentions
  shareRunning: [
    {},
    async (p, ok) => {
      await p.newMap('fluss-normal-viele-3', 'River');
      await p.run(() => {
        const G = __g.ter.G.slice();
        for (let i = 40000; i < 40060; i++) G[i] += 3.5;
        __g.ter.load(G);
        __g.W.tv++;
        __g.W.sync();
        __g.vil.dirt();
      });
      await p.wait(1500);
      const a = await sum(p),
        l = await link(p, '#dorf .new [data-a=teil]');
      await p.newMap('wiese-normal-ohne-7', 'Empty');
      await p.run((l) => void (location.hash = l), l);
      await ok('works in a running game', async () => a === (await sum(p)));
      const b = await p.items();
      await p.until(() => /Geteilte/.test(document.querySelector('#hint').textContent), 'message of the shared map');
      await p.run((l) => void (location.hash = l.slice(0, -40)), l);
      await ok('damaged link: message, map untouched', async () => /beschädigt/.test(await p.hint()) && b === (await p.items()));
      const open = await p.run(async (l) => {
        const { ausLink } = await import('/src/teilen.js'),
          a = l.indexOf('.') + 1,
          bad = [];
        for (let i = a; i < l.length; i++) bad.push(l.slice(0, i), l.slice(0, i) + 'e', l.slice(0, i) + (l[i] === 'A' ? 'B' : 'A') + l.slice(i + 1));
        const right = JSON.stringify(await ausLink(l, __g.ter.roh));
        let n = 0;
        for (const x of bad)
          try {
            // the last bits of the last character mean nothing, so the right map may come out
            if (JSON.stringify(await ausLink(x, __g.ter.roh)) !== right) n++;
          } catch {}
        return n;
      }, l);
      await ok('cut off anywhere or with one wrong character it never opens wrongly', open === 0, open + ' opened');
      // text from a stranger never reaches the page
      const evil = await p.run(async () => {
        const { alsLink } = await import('/src/teilen.js'),
          G = __g.ter.G,
          u = new Uint8Array(Int16Array.from(G, (v) => Math.round(v * 400)).buffer);
        let s = '';
        for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
        const x = await alsLink({ h: btoa(s), items: [{ t: '<img src=x onerror=alert(1)>', x: 0, z: 0, id: 1 }] }, { name: 'x' }, __g.ter.roh);
        return x.slice(x.indexOf('#'));
      });
      await p.run((l) => void (location.hash = l), evil);
      await p.wait(1500);
      await ok('markup inside a link is refused', b === (await p.items()));
      // docked buildings remember their joint as JSON text: allowed, but nothing may hide in it
      const joint = await p.run(async () => {
        const { alsLink, ausLink } = await import('/src/teilen.js'),
          n = __g.ter.G.length,
          h = btoa(String.fromCharCode(0).repeat(n * 2)),
          roh = new Float32Array(n),
          r = [];
        for (const [q, w] of [['{"t":"speicher","x":1}', 5], ['{"t":"<img src=x>"}', 5], ['["\\u003cimg\\u003e"]', 5], ['{"t":"speicher"}', 1e9]])
          try {
            const l = await alsLink({ h, items: [{ t: 'speicher', x: 0, z: 0, w, an: { q } }] }, { name: 'x' }, roh);
            await ausLink(l.slice(l.indexOf('#')), roh);
            r.push(1);
          } catch {
            r.push(0);
          }
        return r.join('');
      });
      await ok('joints pass, markup in them and giant sizes do not', joint === '1000', joint);
      // the same when it hides in a change to a generated item, and a map code may not ask for another size
      const changed = await p.run(async () => {
        const { alsLink, ausLink } = await import('/src/teilen.js'),
          { urbild } = await import('/src/urbild.js'),
          karte = { art: 'fluss', gr: 0, wald: 2, seed: 3 },
          u = await urbild(karte),
          b = new Uint8Array(Int16Array.from(u.G, (v) => Math.round(v * 400)).buffer),
          r = [];
        let h = '';
        for (let i = 0; i < b.length; i += 8192) h += String.fromCharCode(...b.subarray(i, i + 8192));
        for (const [k, gr] of [['eiche', 0], ['<img src=x>', 0], ['eiche', 1e6]])
          try {
            const l = await alsLink({ h: btoa(h), items: u.items.map((o, i) => (i === 40 ? { ...o, k } : o)) }, { name: 'x', karte: { ...karte, gr } }, __g.ter.roh),
              d = await ausLink(l.slice(l.indexOf('#')), __g.ter.roh);
            r.push(d.items.length === u.items.length && l.length < 500 ? 1 : 2);
          } catch {
            r.push(0);
          }
        return r.join('');
      });
      // 2: the link of the odd size is written without the map code and opens as plain items
      await ok('markup in a changed item is refused, a wrong size creates nothing', changed === '102', changed);
      // Links live forever. When this fails, a map code creates something new: give the link a new version number and keep the old way
      const OLD = {
        'fluss-normal-viele-3': '#karte=10.HcvNDYJAEIbhvdjId54QGP506vBmPGyygyGiJrsLqIQOrMCbpdiJpRi4vO_pMZ_2Z4x5T7jai0Kw1xDdzTcgDK2OkAl3SEp4rn1AOOGK4CBbJlhImtQEXV7xTDhbH3Vh1kcImq4PAYSTX31QdZCcMNrOQRbQQzjLs7Io65QwQLjeETrIgYvyOH9fmz8e',
        start: '#karte=10.ZY5NSgRBDEbHhRfJOg5JKklV6hzuml4MTAvCqODo-NP0DbyNK5dzEq8i9qB06SaEx_eS7-PzeLFanb2PcLu5GaDC5bB_2N7dXwHC4Xp4gjrCM1RCeJ3nC1RZWyjCFqorwgYqrSMhDN-LTQiPUJmUjcyJEA6zt4PaMWM3wm4PtVMuLorUTz2y_OIUlI1O-Id5FC5_mEWooi4Ri6gFlkbNljxaNcIlectUi7oj5_ag5iJtUKhIBDY5yazmyLyEJQphNF0shxIma2Ay--dmYSJHmT_ronh45FMfSd5Px7fzLwe',
      };
      const river = a;
      for (const [name, l] of Object.entries(OLD)) {
        await p.run((l) => void (location.hash = l), l);
        await p.until((n) => __g.W.items.length === n && __g.ready(), 'old link ' + name, 40, name === 'start' ? 279 : 245);
        await ok('an old link still opens: ' + name, name === 'start' || (await sum(p)).startsWith(river.split(',').slice(0, 2).join()));
      }
      // the second lock: even if text of a stranger reached the page, the browser would not run it
      const ran = await p.run(async () => {
        await new Promise((r) => setTimeout(r, 50)); // the remote control itself may run text until its first pause
        window.__ran = 0;
        const d = document.createElement('div');
        d.innerHTML = '<img src="x:" onerror="window.__ran++"><iframe srcdoc="<script>parent.__ran++</script>"></iframe><a href="javascript:window.__ran++">x</a>';
        document.body.append(d);
        d.querySelector('a').click();
        const q = document.createElement('script');
        q.textContent = 'window.__ran++';
        document.body.append(q);
        try {
          new Function('window.__ran++')();
        } catch {}
        await new Promise((r) => setTimeout(r, 800));
        d.remove();
        return window.__ran;
      });
      await ok('the page runs no foreign script', ran === 0, ran);
      // a file is another way in: an unknown type never becomes markup
      await p.run(() => {
        __g.W.add({ t: '<img src=x onerror=alert(1)>', x: 0, z: 0, id: 99 });
        __g.select?.(__g.W.items.at(-1));
      });
      await ok('an unknown type is shown as plain text', !(await p.run(() => document.querySelector('#sel img[src=x]'))));
    },
  ],
  // everything a player changes on a generated map arrives exactly, although the link only holds the changes
  shareExact: [
    {},
    async (p, ok) => {
      // Packs and unpacks the open map: characters of the link, and whether items (with ids and order) and ground are the same
      const trip = () =>
        p.run(async () => {
          const { alsLink, ausLink } = await import('/src/teilen.js'),
            u = new Uint8Array(Int16Array.from(__g.ter.G, (v) => Math.round(v * 400)).buffer),
            karte = (await __g.vil.saves.one('info', __g.vil.id))?.karte;
          let s = '';
          for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
          const h = btoa(s),
            items = __g.W.items,
            l = await alsLink({ items, h }, { name: 'x', karte }, __g.ter.roh),
            d = await ausLink(l.slice(l.indexOf('#')), __g.ter.roh);
          return [l.length - l.indexOf('#'), JSON.stringify(items) === JSON.stringify(d.items), h === d.h];
        });
      let [n, a, b] = await trip();
      await ok('the village everyone starts with is a short link', a && b && n < 400, n + ' characters');
      await p.newMap('dorf-normal-82', 'Village');
      await p.wait(1500);
      [n, a, b] = await trip();
      await ok('so is an untouched random village', a && b && n < 400, n + ' characters');
      await p.newMap('fluss-normal-viele-3', 'Exact');
      const docked = await p.run(async () => {
        const { TEIL } = await import('/src/zutat.js'),
          W = __g.W,
          teil = [...TEIL].find(([, t]) => t.ort === 'wand')[0],
          trees = W.items.filter((i) => i.t === 'tree');
        W.del(trees[3]);
        W.del(trees[4]);
        trees[7].x += 0.123456789;
        delete trees[8].s;
        W.items.push(W.items.splice(W.items.indexOf(trees[9]), 1)[0]);
        const o = W.items.find((i) => i.t === 'river').pts[4];
        W.add({ t: 'fleet', w: 7, h: 3, pts: [[o[0] + 16, o[1] - 20], [o[0] + 17.3, o[1] + 1 / 3], [o[0] + 16, o[1] + 20]], seed: 11 });
        W.add({
          t: 'house', x: -30.1, z: 1 / 7, rot: 0.3, w: 10, d: 6, h: 2, seed: 13,
          zu: [{ k: teil, s: 4, p: [1.234, 1.5, 3], n: [0, 0, 1], g: 1.1 }],
          um: { ei: { eck: 1 }, off: [{ k: 'durchgang', v: 0, s: 5, p: [-1.5, 0.1, 3], n: [0, 0, 1] }], fl: { l: [{ o: 'dach', m: 'biber', c: 'smal' }] } },
        });
        for (let i = 0; i < 6; i++) __g.ter.brush(-20, 25, 7, i % 2 ? 'up' : 'dig', 0.7);
        W.tv++;
        W.sync();
        __g.vil.dirt();
        return W.items.filter((i) => i.an?.q && i.t === 'speicher').length;
      });
      await p.wait(2000);
      await ok('storehouses stand docked to the canal', docked > 2, docked);
      [n, a, b] = await trip();
      await ok('changed items, docked buildings, parts, conversions, openings, order and ground are exact', a && b, `${n} characters, items ${a}, ground ${b}`);
      const before = await sum(p),
        l = await link(p, '#dorf .new [data-a=teil]');
      await ok('and only the changes are in the link', l.length < 6000, l.length + ' characters');
      await p.newMap('wiese-normal-ohne-7', 'Empty');
      await p.run((l) => void (location.hash = l), l);
      await p.until(() => __g.W.items.length > 200 && __g.ready(), 'shared map');
      await ok('opened in the game it is the same map', before === (await sum(p)), (await sum(p)) + ' / ' + before);
      await p.shot('exact');
      await same(p, ok, 'shared map');
    },
  ],
  // another size reloads by itself
  shareLarge: [
    {},
    async (p, ok) => {
      await p.newMap('dorf-gross-82', 'Big');
      const a = await sum(p),
        l = await link(p, '#dorf li.on [data-a=teil]');
      await p.newMap('wiese-normal-ohne-7', 'Small');
      await p.run((l) => void (location.hash = l), l);
      await p.until(() => __g.ter.G.length === 332929 && __g.ready(), 'large map', 150);
      await ok('large map by link', a === (await sum(p)), (await sum(p)) + ' / ' + a + ', ' + l.length + ' characters');
      await p.run(() => (sessionStorage.clear(), localStorage.setItem('winkelhag.gross', 0)));
      await p.go('?fresh' + l);
      await p.until(() => __g.ter.G.length === 332929 && __g.ready(), 'large map from outside', 150);
      await ok('also when the game was closed', a === (await sum(p)));
    },
  ],
  maps: [
    {},
    async (p, ok) => {
      const code = 'halbinsel-normal-viele-4711';
      await ok('code is shown', (await p.newMap(code, 'One')).includes(code));
      const a = await sum(p);
      await p.newMap('peninsula-normal-many-4711', 'Two');
      await ok('same code, same map, in both languages', a === (await sum(p)), a);
      const word = await p.newMap('Some words', 'Word');
      await ok('any word becomes a code', /-\d+$/.test(word), word);
      await p.newMap('fluss-gross-wenige-99', 'Wide');
      const w = await sum(p);
      await ok('large map', w.split(',')[1] === '332929', w);
      await p.key('Control+s');
      await p.wait(1000);
      const go = async (name) => {
        await p.press('#b-dorf');
        await p.wait(500);
        return p.visit(() => p.run((n) => [...document.querySelectorAll('#dorf li')].find((l) => l.querySelector('b')?.textContent === n).querySelector('.pic').click(), name), name);
      };
      await ok('switching to another size reloads', await go('Two'));
      await ok('normal map unchanged', a === (await sum(p)));
      await ok('and back', (await go('Wide')) && w === (await sum(p)));
      await ok('stays after reload', (await p.reload(), w === (await sum(p))));
    },
  ],
  villages: [
    {},
    async (p, ok) => {
      for (const seed of [82, 57, 101]) {
        await p.run((s) => void __g.newVillage(s), seed);
        await p.wait(500);
        await p.loaded();
        await p.wait(3000);
        const n = JSON.parse(await p.items()).length,
          errors = await p.run(() => __g.W.errors);
        await ok(`random village ${seed}`, n > 100 && !errors?.length, `${n} items ${errors || ''}`);
        await p.shot('village-' + seed);
        await same(p, ok, 'village ' + seed);
      }
      await p.newMap('dorf-gross-82', 'Big');
      await p.wait(3000);
      await ok('large random village', JSON.parse(await p.items()).length > 500 && !(await p.run(() => __g.W.errors))?.length);
      await p.look({ x: 0, z: 0, d: 190, e: 0.8 });
      await p.wait(4000);
      await p.shot('village-large');
    },
  ],
  english: [
    { lang: 'en', path: '?sprachtest', guide: true },
    async (p, ok) => {
      await ok('starts in the browser language', (await p.run(() => document.documentElement.lang)) === 'en');
      const version = readFileSync(join(root, 'src/version.js'), 'utf8').match(/VERSION = '([\d.]+)'/)[1];
      await p.key('h');
      await ok('help shows the version', () => p.run((v) => document.querySelector('#help[open] h2')?.textContent.includes(v), version));
      await p.shot('help');
      await p.key('Escape');
      await p.key('h');
      await p.press('#neues');
      await p.wait(300);
      await p.shot('english-news');
      await p.key('Escape');
      const groups = await p.run(() => __g.TOOLS.length);
      for (let i = 0; i < groups; i++) await p.run((i) => __g.setTool(__g.TOOLS[i]), i), await p.wait(200);
      await p.run((n) => void __g.newVillage(n), 82);
      await p.wait(500);
      await p.loaded();
      // side panel for every kind of thing in the village
      await p.run(async () => {
        const seen = new Set();
        for (const i of __g.W.items)
          if (!seen.has(i.t)) {
            seen.add(i.t);
            __g.select(i);
            await new Promise((r) => setTimeout(r, 60));
          }
        __g.select(null);
      });
      // decorating: every group and part
      await p.meadow(60);
      await p.run(() => {
        __g.W.add({ t: 'house', x: 0, z: 0, w: 7, d: 5.5, h: 2, rot: 0, seed: 11 });
        __g.W.sync();
      });
      await p.until(() => __g.ready(), 'house');
      await p.run(async () => {
        __g.select(__g.W.items[0]);
        __g.det.open(__g.W.items[0]);
        for (const t of [...__g.det.bilder.keys()]) {
          __g.det.nimm(t);
          await new Promise((r) => setTimeout(r, 40));
        }
      });
      await p.shot('english-parts');
      await p.run(() => __g.det.close());
      for (const b of ['#b-help', '#b-new', '#b-save', '#b-dorf']) {
        await p.press(b);
        await p.wait(400);
        await p.shot('english' + b.slice(2));
        await p.key('Escape');
        await p.wait(200);
      }
      const missing = await p.run(() => [...window.__sprache.fehlt]);
      await ok('every text is translated', !missing.length, missing.join(' | '));
    },
  ],
  layout: [
    {},
    async (p, ok) => {
      for (const [w, h] of [[1600, 900], [1280, 720], [900, 700], [390, 780]]) {
        await p.size(w, h);
        await p.wait(300);
        const wrong = await p.run(async () => {
          const l = [];
          for (const g of __g.TOOLS) {
            __g.setTool(g);
            await new Promise((r) => setTimeout(r, 60));
            for (const s of ['#top', '#sys', '#bar', '#sub', '#env']) {
              const e = document.querySelector(s),
                r = e.getBoundingClientRect();
              if (e.offsetParent && r.width && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)) l.push(`${s} with ${g.name}`);
            }
          }
          return l;
        });
        await ok(`nothing outside the window at ${w} x ${h}`, !wrong.length, wrong.slice(0, 4).join(', '));
        await p.shot('layout-' + w);
      }
      // the bar with the parts
      await p.meadow(60);
      await p.run(() => {
        __g.W.add({ t: 'house', x: 0, z: 0, w: 7, d: 5.5, h: 2, rot: 0, seed: 11 });
        __g.W.sync();
      });
      await p.until(() => __g.ready(), 'house');
      await p.run(() => (__g.select(__g.W.items[0]), __g.det.open(__g.W.items[0])));
      for (const [w, h] of [[1600, 900], [1280, 720], [390, 780]]) {
        await p.size(w, h);
        await p.wait(300);
        const r = await p.run(() => {
          const r = document.querySelector('#teile').getBoundingClientRect();
          return [r.left, r.top, innerWidth - r.right, innerHeight - r.bottom, r.width].map(Math.round);
        });
        await ok(`parts fit the window at ${w} x ${h}`, r[4] > 0 && r.slice(0, 4).every((v) => v >= 0), r.join(' '));
        await p.shot('layout-parts-' + w);
      }
      await p.run(() => __g.det.close());
      await p.size(1600, 900);
      const empty = () => p.run(() => [...document.querySelectorAll('#sub button:not(.sn) .ic')].filter((e) => !e.innerHTML).length);
      const n = await p.run(() => __g.TOOLS.length),
        bare = [];
      for (let i = 0; i < n; i++) {
        await p.run((i) => __g.setTool(__g.TOOLS[i]), i);
        for (const end = Date.now() + 40000; (await empty()) && Date.now() < end; ) await p.wait(200);
        if (await empty()) bare.push(i);
      }
      await ok('every tool has a picture', !bare.length, 'groups ' + bare);
    },
  ],
  fullscreen: [
    {},
    async (p, ok) => {
      const on = () => p.run(() => !!document.fullscreenElement);
      await p.press('#b-voll');
      await p.wait(800);
      await ok('button turns it on', on);
      await p.tool('Häuser');
      await p.key('Escape');
      await p.wait(300);
      await ok('Escape stays in the game', await on());
      await p.press('#b-voll');
      await p.wait(800);
      await ok('button turns it off', async () => !(await on()));
    },
  ],
  webgl: [
    { path: '#webgl', ready: 240 },
    async (p, ok) => {
      await ok('uses WebGL 2', await p.run(() => !__g.R.backend.isWebGPUBackend));
      await p.run((n) => void __g.newVillage(n), 82);
      await p.wait(500);
      await p.loaded();
      await p.tool('Häuser', 'Haus');
      const n = JSON.parse(await p.items()).length;
      await p.look({ x: 40, z: 30, d: 50, e: 0.9 });
      await p.drag([[700, 400], [800, 470]]);
      await p.wait(3000);
      await ok('building works', JSON.parse(await p.items()).length !== n && !(await p.run(() => __g.W.errors))?.length);
      await p.shot('webgl');
    },
  ],
  village: [
    { village: true, ready: 240 },
    async (p, ok) => {
      const a = await p.items();
      await ok('the player\'s map opens', JSON.parse(a).length > 0 && !(await p.run(() => __g.W.errors))?.length, JSON.parse(a).length + ' items');
      await p.wait(5000);
      await p.shot('own-map');
      await p.reload();
      await ok('same after reload', a === (await p.items()));
      const id = await p.run(() => document.title.replace(' · Winkelhag', ''));
      await p.key('Control+s');
      await p.wait(1500);
      await p.newMap('kueste-normal-wenige-5', 'Test coast');
      await p.press('#b-dorf');
      await p.wait(600);
      await p.visit(() => p.run((n) => [...document.querySelectorAll('#dorf li')].find((l) => l.querySelector('b')?.textContent === n).querySelector('.pic').click(), id), id);
      await ok('same after visiting another map', a === (await p.items()));
    },
  ],
};

// ---------- Without a browser ----------
const check = (text) =>
    new Promise((r) => {
      const c = spawn(process.execPath, ['--input-type=module', '--check'], { stdio: ['pipe', 'ignore', 'pipe'] });
      let e = '';
      c.stderr.on('data', (d) => (e += d));
      c.on('exit', (code) => r(code ? e.match(/\w*Error.*/)?.[0] || 'not valid' : ''));
      c.stdin.end(text);
    }),
  files = async () => {
    const bad = [],
      todo = ['src', 'tools'].flatMap((d) => (existsSync(join(root, d)) ? readdirSync(join(root, d)) : []).filter((f) => /\.m?js$/.test(f)).map((f) => d + '/' + f)),
      one = async () => {
        for (let f; (f = todo.shift()); ) {
          const text = readFileSync(join(root, f), 'utf8'),
            e = await check(text);
          if (e) bad.push(`${f}: ${e}`);
          if (f.startsWith('src') && /https?:\/\/(?!127\.0\.0\.1|www\.w3\.org)/.test(text.replace(/^\s*\/\/.*$/gm, ''))) bad.push(`${f}: loads something from the internet`);
        }
      };
    await Promise.all(Array.from({ length: 8 }, one));
    return bad;
  };

const names = args.length ? args : ['files', ...Object.keys(TESTS).filter((n) => n !== 'village'), ...(village ? ['village'] : [])],
  unknown = names.filter((n) => n !== 'files' && !TESTS[n]);
if (unknown.length) {
  console.log('Unknown:', unknown.join(', '), '\nTests: files,', Object.keys(TESTS).join(', '));
  process.exit(2);
}
let failed = 0;
const report = (name, rows, t0) => {
  const bad = rows.filter((r) => !r[1]);
  failed += bad.length;
  console.log(`${bad.length ? 'FAILED' : 'passed'}  ${name}  (${rows.length} checks, ${Math.round((Date.now() - t0) / 1000)} s)`);
  for (const [what, , detail] of bad) console.log(`        ${what}${detail !== undefined && detail !== '' ? ': ' + String(detail).slice(0, 600) : ''}`);
};
if (names.includes('files')) {
  const t0 = Date.now(),
    bad = await files();
  // the policy in index.html names every inline script by its hash
  // a number that went wrong makes a stroke vanish without an error
  for (const f of ['winkelhag.svg', 'winkelhag-klein.svg']) if (readFileSync(join(root, 'schrift', f), 'utf8').includes('NaN')) bad.push(`schrift/${f}: broken stroke`);
  // the own typeface has every character of the interface
  const drawn = readFileSync(join(root, 'tools/schrift.mjs'), 'utf8');
  for (const f of readdirSync(join(root, 'src')).filter((f) => /^(en|main|villages|karten|detail)\.js$/.test(f)))
    for (const c of new Set(readFileSync(join(root, 'src', f), 'utf8').replace(/^\s*\/\/.*$/gm, '').match(/[^\x00-\x7f]/g))) if (!drawn.includes(c)) bad.push(`${f}: the typeface has no "${c}"`);
  const page = readFileSync(join(root, 'index.html'), 'utf8').replaceAll('\r\n', '\n');
  for (const [, code] of page.matchAll(/<script(?: type="importmap")?>([^]*?)<\/script>/g)) {
    const h = 'sha256-' + createHash('sha256').update(code).digest('base64');
    if (!page.includes(`'${h}'`)) bad.push(`index.html: an inline script changed, its policy needs '${h}'`);
  }
  report('files', [['every module is valid and works offline', !bad.length, bad.join('\n        ')]], t0);
}
const todo = names.filter((n) => n !== 'files'),
  worker = async () => {
    for (let name; (name = todo.shift()); ) {
      const [o, test] = TESTS[name],
        rows = [],
        t0 = Date.now();
      let p;
      try {
        p = await open({ root, out: join(out, name), ...o });
        await test(p, async (what, passed, detail) => {
          let r = passed;
          if (typeof passed === 'function') for (const end = Date.now() + 8000; !(r = await passed()) && Date.now() < end; ) await wait(150);
          rows.push([what, !!r, !r && typeof detail === 'function' ? detail() : detail]);
        });
        await wait(300);
      } catch (e) {
        rows.push(['ran to the end', false, e.message]);
        await p?.shot('failed').catch(() => {});
      } finally {
        // without its worker the game still works, so nobody would notice, but it stutters
        const lost = await p?.run(() => globalThis.__g?.W.fadenAus).catch(() => null);
        if (lost) rows.push(['the worker is alive', false, lost]);
        if (p?.errors.length) rows.push(['no errors in the browser', false, [...new Set(p.errors)].slice(0, 5).join('\n        ')]);
        await p?.close();
      }
      report(name, rows, t0);
    }
  };
await Promise.all(Array.from({ length: jobs }, worker));
console.log(failed ? `\n${failed} checks FAILED` : '\nEverything passed', '\nPictures:', out);
process.exit(failed ? 1 : 0);
