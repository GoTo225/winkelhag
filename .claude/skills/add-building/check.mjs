// Checks one building type in the real game. No packages needed: drives the installed Chrome or Edge directly.
//   node .claude/skills/add-building/check.mjs '{"t":"kapelle","w":5,"d":7,"h":2}' [--out DIR] [--port 4870] [--webgl]
// Prints a report, writes pictures, exits with 1 if a check fails.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d),
  root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..'),
  item = JSON.parse(process.argv[2]),
  port = +arg('--port', 4870),
  webgl = process.argv.includes('--webgl'),
  out = resolve(arg('--out', join(tmpdir(), 'winkelhag-check', item.t))),
  exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  bad = [];
if (!exe) throw new Error('Chrome or Edge not found');
mkdirSync(out, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'winkelhag-profile-')), // never the player's own profile
  server = spawn(process.execPath, [join(root, 'server.mjs'), '--no-open'], { env: { ...process.env, PORT: port }, stdio: 'ignore' }),
  browser = spawn(exe, ['--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-port=0', '--window-size=1600,900', '--force_high_performance_gpu', '--enable-gpu', '--ignore-gpu-blocklist', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
let ws, quit;
try {
  const file = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !existsSync(file); i++) await wait(100);
  await wait(200);
  const dev = `http://127.0.0.1:${readFileSync(file, 'utf8').split('\n')[0]}`,
    page = (await (await fetch(dev + '/json')).json()).find((t) => t.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, x) => ((ws.onopen = r), (ws.onerror = x)));
  let id = 0;
  const open = new Map();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) {
      open.get(m.id)(m);
      open.delete(m.id);
    } else if (m.method === 'Runtime.exceptionThrown') bad.push('page error: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 400));
    else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) {
      const s = m.params.args.map((a) => a.value ?? a.description).join(' ');
      if (/Ohne Übersetzung|Bau|Rohbau|Bildchen/.test(s) || m.params.type === 'error') bad.push(s.slice(0, 400));
    }
  };
  const cdp = (method, params = {}) =>
      new Promise((r, x) => {
        open.set(++id, (m) => (m.error ? x(new Error(method + ': ' + m.error.message)) : r(m.result)));
        ws.send(JSON.stringify({ id, method, params }));
      }),
    run = async (f, ...a) => {
      const r = await cdp('Runtime.evaluate', { expression: `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    until = async (f, what, s = 60) => {
      for (const end = Date.now() + s * 1000; Date.now() < end; await wait(150)) if (await run(f).catch(() => false)) return;
      throw new Error('timed out: ' + what);
    },
    shot = async (name) => writeFileSync(join(out, name + '.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64')),
    look = (v, e) =>
      run(
        (v, e) => {
          Object.assign(__g.goal, v);
          Object.assign(__g.view, v);
          Object.assign(__g.E, e);
        },
        v,
        e,
      );
  quit = () => cdp('Browser.close').catch(() => {});
  await cdp('Runtime.enable');
  await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${port}/?lang=en&sprachtest${webgl ? '#webgl' : '#neu'}` });
  await until(() => window.__g?.ready(), 'game did not load', 120);

  // 1. Plan alone: same seed twice, valid numbers, size, light version
  const plan = await run(async (item) => {
    const { BUILD, NAMES, HOCH } = await import('./src/extra.js'),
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
    return { rows, name: NAMES[item.t], solid: !!FOOT[item.t], small: KLEIN[item.t], hoch: HOCH[item.t]?.(item) };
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

  // 2. In the world. The interface is hidden for the pictures
  await run(() => {
    __g.auto = false;
    const s = document.createElement('style');
    s.textContent = 'body.bare > *:not(canvas):not(script) { visibility: hidden !important }';
    document.head.append(s);
    document.body.classList.add('bare');
  });
  const size = Math.max(item.w || 0, item.d || 0, (item.r || 0) * 2, 4),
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
    await look({ x: 0, z: 0, d: size * 3.2, a, e: 0.45 }, { t });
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
  await look({ x: 0, z: 0, d: size * 3.4, a: 0.5, e: 0.45 }, { t: 15.5 });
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
    await until(`() => { const s = [...__g.W.sites.values()][0]; return !s || (s.S && s.t > s.T * ${part}); }`, 'building site', 30);
    await shot(n);
  }
  await until(() => ![...__g.W.sites.values()].some((s) => !s.done), 'site did not finish', 40);
  await wait(3500);
  if ((await sum()) !== direct) bad.push('building after the site differs from the one built directly');

  // 4. Side panel in English: reports missing translations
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
  for (const e of (await run(() => __g.W.errors)) || []) bad.push('build error: ' + e);
  console.log('Backend:', await run(() => (__g.R.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2')), '\nPictures:', out);
} catch (e) {
  bad.push(e.message);
} finally {
  const gone = new Promise((r) => browser.once('exit', r));
  quit?.(); // lets the browser end its helper processes, a plain kill leaves them holding the profile
  await Promise.race([gone, wait(5000)]);
  ws?.close();
  browser.kill();
  server.kill();
  await wait(500);
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  } catch {
    console.log('Temporary profile left at', profile);
  }
}
console.log(bad.length ? 'FAILED\n- ' + [...new Set(bad)].join('\n- ') : 'PASSED');
process.exit(bad.length ? 1 : 0);
