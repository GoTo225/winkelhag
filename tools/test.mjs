// Plays the game like a person and checks the result.
//   node tools/test.mjs                 everything
//   node tools/test.mjs tools saves     only these tests
//   node tools/test.mjs tools --group Hafen     one menu, by its German name
//   --village   also start from a copy of the player's own maps
//   --jobs 2    browsers at the same time    --out DIR   pictures    --root DIR   another working copy
import { spawn } from 'node:child_process';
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
    await ok(name + ': same after reload', async () => a === (await p.items()));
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

// Places to try a tool that needs water: a grid over the whole picture
const COAST = [240, 340, 440, 540, 640].flatMap((y) => [420, 720, 1020].map((x) => [x, y]));

// Detail mode: put a part on the building the way a player does. Takes the first part of this kind of place from the menu,
// moves the mouse over the picture until the preview fits, and clicks. Returns how many parts the building has then
const attach = async (p, ort, nr = 0) => {
  const [g, k] = await p.run(
    (ort, nr) => {
      const t = [...__g.det.bilder.keys()].filter((t) => t.ort === ort)[nr];
      return [[...document.querySelectorAll('#teile .gr button')].findIndex((_, i) => (document.querySelector(`#teile [data-g="${i}"]`).click(), !!document.querySelector(`#teile [data-k="${t.k}"]`))), t.k];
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
      if ((await parts(p)) > n) return k;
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

// Each test: options for the browser, then (page, ok). ok(what, passed, detail) notes a result.
// passed may be a function: it is asked again for a few seconds, because a busy computer answers late
const TESTS = {
  // Decorating buildings from close by. Reads the catalogs, so new parts are covered without a change here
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
          ];
        for (const o of l) W.add(o);
        W.sync();
      });
      await p.until(() => __g.ready(), 'the buildings stand', 60);
      const built = () => p.run(() => __g.W.items.map((i) => __g.W.M.get(i.id)?.mesh?.geometry.id).join());
      const shell = await built();
      // entry by double click, one part of each kind of place
      await twice(p, ...(await spot(p, 0, 2.5, 0)));
      await ok('double click opens the detail mode', await p.run(() => __g.det.on && __g.det.it.x === 0 && !document.querySelector('#teile').hidden));
      const put = [];
      for (const ort of ['wand', 'dach', 'first', 'boden']) {
        if (!(await p.run((o) => [...__g.det.bilder.keys()].some((t) => t.ort === o), ort))) continue;
        const k = await attach(p, ort);
        await ok('a part can be placed: ' + ort, k !== false);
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
      }
      await p.key('Escape');
      await p.key('Escape');
      await ok('Escape leads back', async () => await p.run(() => !__g.det.on && !document.body.classList.contains('detail')));
      await ok('no building was rebuilt', shell === (await built()));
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
      const gap = await p.run((id) => {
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
      await ok('parts follow a larger house', gap.every((v) => Math.abs(v) < 0.45), gap);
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
      await p.wait(900);
      const b = await under(900, 520);
      await ok('right drag keeps the ground under the mouse', away(d) > 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1, [a, b]);
      for (const [n, x, y] of [['left', 3, 450], ['right', 1596, 450], ['top', 800, 3], ['bottom', 800, 896]]) {
        d = await diff(async () => (await p.move(x, y), await p.wait(900), await p.move(800, 450)));
        await ok(`${n} edge moves the map`, away(d) > 0.3, d);
      }
      await p.tool('Wege');
      await p.click(700, 300, 'right');
      await ok('right click puts the tool away', (await p.run(() => document.querySelector('#bar [aria-pressed=true]').textContent.trim())) === 'Auswählen');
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
          rows.push([what, !!r, detail]);
        });
        await wait(300);
      } catch (e) {
        rows.push(['ran to the end', false, e.message]);
        await p?.shot('failed').catch(() => {});
      } finally {
        if (p?.errors.length) rows.push(['no errors in the browser', false, [...new Set(p.errors)].slice(0, 5).join('\n        ')]);
        await p?.close();
      }
      report(name, rows, t0);
    }
  };
await Promise.all(Array.from({ length: jobs }, worker));
console.log(failed ? `\n${failed} checks FAILED` : '\nEverything passed', '\nPictures:', out);
process.exit(failed ? 1 : 0);
