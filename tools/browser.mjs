// Drives the installed Chrome or Edge for tests. No packages needed.
// The browser gets a throwaway profile, and the game files are handed to it directly at the game's own address.
// So a running game, its port and the player's maps are never touched, and many tests can run side by side.
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'),
  HOME = 'http://127.0.0.1:4517/',
  PLAYER = join(process.env.LOCALAPPDATA || '', 'Winkelhag'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff': 'font/woff', '.svg': 'image/svg+xml' },
  EXE = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'],
  KEYS = { Escape: 27, Enter: 13, F11: 122, ' ': 32 };

// before: script that runs in the page ahead of the game, such as a counter around the graphics device
// root: folder with the game. path: added to the address, such as '?seed=82#neu'. village: start from a copy of the player's maps
export async function open({ root = ROOT, path = '', lang = 'de', out = null, village = false, size = [1600, 900], guide = false, ready = 120, flags = [], before = '', show = false } = {}) {
  const exe = EXE.find(existsSync);
  if (!exe) throw new Error('Chrome or Edge not found');
  const profile = mkdtempSync(join(tmpdir(), 'winkelhag-test-')),
    errors = [],
    calls = new Map(),
    once = new Map(),
    many = new Map();
  if (village)
    for (const d of ['Local Storage', 'IndexedDB']) {
      const from = join(PLAYER, 'Default', d);
      if (existsSync(from)) cpSync(from, join(profile, 'Default', d), { recursive: true });
    }
  const child = spawn(
    exe,
    [...(show ? [] : ['--headless=new']), `--user-data-dir=${profile}`, '--remote-debugging-port=0', `--window-size=${size}`, `--lang=${lang}`, '--force_high_performance_gpu', '--enable-gpu', '--ignore-gpu-blocklist', '--no-first-run', '--no-default-browser-check', ...flags, 'about:blank'],
    { stdio: 'ignore' },
  );
  let ws,
    port,
    id = 0;
  const cdp = (method, params = {}, seconds = 120) =>
      new Promise((r, x) => {
        const n = ++id,
          t = setTimeout(() => (calls.delete(n), x(new Error(`the browser did not answer ${method} within ${seconds} s`))), seconds * 1000);
        calls.set(n, (m) => (clearTimeout(t), m.error ? x(new Error(method + ': ' + m.error.message)) : r(m.result)));
        ws.send(JSON.stringify({ id, method, params }));
      }),
    event = (name, ms) =>
      new Promise((r) => {
        const t = setTimeout(() => r(false), ms);
        once.set(name, () => (clearTimeout(t), r(true)));
      }),
    // Runs f in the page. Arguments and result must be plain data
    run = async (f, ...a) => {
      const r = await cdp('Runtime.evaluate', { expression: `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    until = async (f, what, seconds = 30, ...a) => {
      for (const end = Date.now() + seconds * 1000; Date.now() < end; await wait(100)) if (await run(f, ...a).catch(() => false)) return;
      throw new Error('timed out: ' + what);
    },
    loaded = () => until(() => window.__g?.ready(), 'game did not become ready', ready);
  const close = async () => {
    const gone = new Promise((r) => child.once('exit', r));
    if (ws?.readyState === 1) cdp('Browser.close').catch(() => {});
    if (child.exitCode === null && !(await Promise.race([gone.then(() => 1), wait(4000)]))) {
      // with its helper processes, they would keep the profile open
      if (process.platform === 'win32') spawnSync('taskkill', ['/PID', child.pid, '/T', '/F'], { stdio: 'ignore' });
      else child.kill();
    }
    ws?.close();
    await wait(300);
    // the browser lets go of its files a little after it has ended
    for (let i = 0; i < 6 && existsSync(profile); i++)
      try {
        rmSync(profile, { recursive: true, force: true });
      } catch {
        await wait(500);
      }
    if (existsSync(profile))
      process.on('exit', () => {
        try {
          rmSync(profile, { recursive: true, force: true });
        } catch {
          if (existsSync(profile)) console.log('Could not delete the temporary profile', profile);
        }
      });
  };
  try {
    const file = join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 200 && !existsSync(file); i++) await wait(100);
    await wait(200);
    port = readFileSync(file, 'utf8').split('\n')[0];
    const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
    await new Promise((r, x) => ((ws.onopen = r), (ws.onerror = () => x(new Error('no connection to the browser')))));
  } catch (e) {
    await close();
    throw e;
  }
  ws.onmessage = ({ data }) => {
    const { id, method, params: p, ...m } = JSON.parse(data);
    if (id) {
      calls.get(id)?.(m);
      calls.delete(id);
    } else if (method === 'Fetch.requestPaused') serve(p);
    else if (method === 'Runtime.exceptionThrown') errors.push((p.exceptionDetails.exception?.description || p.exceptionDetails.text).slice(0, 500));
    else if (method === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push('console: ' + p.args.map((a) => a.value ?? a.description).join(' ').slice(0, 500));
    else if (method === 'Inspector.targetCrashed') errors.push('the page crashed');
    else if (many.has(method)) many.get(method)(p);
    else if (once.has(method)) {
      once.get(method)(p);
      once.delete(method);
    }
  };
  const serve = ({ requestId, request }) => {
    const f = join(root, decodeURIComponent(new URL(request.url).pathname).slice(1) || 'index.html'),
      ok = TYPES[extname(f)] && existsSync(f) && statSync(f).isFile();
    cdp('Fetch.fulfillRequest', { requestId, responseCode: ok ? 200 : 404, responseHeaders: [{ name: 'content-type', value: TYPES[extname(f)] || 'text/plain' }], body: ok ? readFileSync(f).toString('base64') : '' }).catch(() => {});
  };
  // ---------- Mouse and keys ----------
  let at = [800, 450],
    held = 0;
  const BIT = { left: 1, right: 2, middle: 4 },
    mouse = (type, x, y, o = {}) => cdp('Input.dispatchMouseEvent', { type, x, y, buttons: held, ...o }),
    move = async (x, y, steps = 1) => {
      const [a, b] = at;
      for (let i = 1; i <= steps; i++) await mouse('mouseMoved', a + ((x - a) * i) / steps, b + ((y - b) * i) / steps, { button: Object.keys(BIT).find((k) => held & BIT[k]) || 'none' }); // without the button the page loses hold of what it drags
      at = [x, y];
    },
    down = (button = 'left') => {
      held |= BIT[button];
      return mouse('mousePressed', ...at, { button, clickCount: 1 });
    },
    up = (button = 'left') => {
      held &= ~BIT[button];
      return mouse('mouseReleased', ...at, { button, clickCount: 1 });
    },
    click = async (x, y, button) => {
      await move(x, y);
      await down(button);
      await up(button);
    },
    wheel = (d) => mouse('mouseWheel', ...at, { deltaX: 0, deltaY: d }),
    drag = async (points, steps = 12, button) => {
      await move(...points[0]);
      await down(button);
      for (const p of points.slice(1)) await move(...p, steps);
      await up(button);
      await wait(400);
    },
    key = async (k) => {
      const l = k.split('+'),
        c = l.pop(),
        modifiers = (l.includes('Alt') ? 1 : 0) | (l.includes('Control') ? 2 : 0) | (l.includes('Shift') ? 8 : 0),
        o = { key: c, code: c.length === 1 ? 'Key' + c.toUpperCase() : c, windowsVirtualKeyCode: KEYS[c] || c.toUpperCase().charCodeAt(0), modifiers };
      await cdp('Input.dispatchKeyEvent', { type: 'keyDown', ...o, ...(c.length === 1 && !modifiers ? { text: c } : {}) });
      await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...o });
    },
    // Clicks the first visible element that matches. text: exact label or a RegExp source between slashes
    press = async (selector, text = null, seconds = 8) => {
      let q;
      const end = Date.now() + seconds * 1000;
      while (
        !(q = await run(
          async (s, t) => {
            const re = t && (t[0] === '/' ? new RegExp(t.slice(1, -1), 'i') : null),
              e = [...document.querySelectorAll(s)].find((e) => e.offsetParent !== null && (!t || (re ? re.test(e.textContent) : e.textContent.trim() === t)));
            if (!e) return null;
            e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            // a menu may still be sliding in: only click what stands still, otherwise the neighbor gets the click
            const r = e.getBoundingClientRect();
            await new Promise((f) => setTimeout(f, 60));
            await new Promise((f) => requestAnimationFrame(f));
            const q = e.getBoundingClientRect();
            if (!e.isConnected || Math.hypot(q.x - r.x, q.y - r.y) > 0.5 || Math.abs(q.width - r.width) > 0.5) return null;
            return [q.x + q.width / 2, q.y + q.height / 2];
          },
          selector,
          text,
        ))
      ) {
        if (Date.now() > end) throw new Error(`nothing to click: ${selector} ${text || ''}`);
        await wait(100);
      }
      await click(...q);
      await wait(150);
    },
    fill = (selector, value) =>
      run(
        (s, v) => {
          const e = document.querySelector(s);
          e.value = v;
          e.dispatchEvent(new Event('input', { bubbles: true }));
        },
        selector,
        value,
      ),
    // Does f and waits for the game, also when f makes the page reload
    reloads = async (f, ms = 4000) => {
      const e = event('Page.loadEventFired', ms);
      await f();
      const did = await e;
      await loaded();
      await wait(600);
      return did;
    };
  // Does f, waits until the map with this name is open, and tells whether the page was loaded anew (maps of another size)
  let maps = 0;
  const visit = async (f, name) => {
    await run(() => void (window.__before = 1));
    await f();
    await until((n) => document.title.startsWith(n) && window.__g?.ready() && !document.querySelector('dialog[open]'), `map "${name}" did not open`, ready, name);
    await wait(600);
    return !(await run(() => window.__before));
  };
  const newMap = async (code, name = 'Map ' + ++maps) => {
    await key('n');
    await until(() => !!document.querySelector('dialog[open] #kseed'), 'dialog for a new map');
    await fill('#kseed', code);
    await fill('#kname', name);
    await wait(300);
    const shown = await run(() => document.querySelector('#kcode').textContent);
    await visit(() => press('#ok'), name);
    return shown;
  };
  const page = {
    visit, newMap, port,
    root, errors, cdp, run, until, loaded, close, move, down, up, click, wheel, drag, key, press, fill, reloads, wait,
    // Records what the browser and its graphics process do. The returned function stops and gives the trace events
    trace: async (categories) => {
      const l = [];
      many.set('Tracing.dataCollected', (d) => l.push(...d.value));
      await cdp('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { recordMode: 'recordUntilFull', includedCategories: categories } });
      return async () => {
        const done = new Promise((r) => once.set('Tracing.tracingComplete', r));
        await cdp('Tracing.end');
        await done;
        many.delete('Tracing.dataCollected');
        return l;
      };
    },
    tool: async (group, name) => {
      await press('#bar button', group);
      if (name) await press('#sub button', name);
    },
    go: (path) => reloads(() => cdp('Page.navigate', { url: HOME + path }), 60000),
    reload: () => reloads(() => cdp('Page.reload'), 60000),
    // Map content without anything that may differ between two runs
    items: () => run(() => JSON.stringify(__g.W.items)),
    count: () => run(() => __g.W.items.reduce((o, i) => ((o[i.t] = (o[i.t] || 0) + 1), o), {})),
    hint: () => run(() => document.querySelector('#hint').textContent),
    look: (v, e = {}) =>
      run(
        (v, e) => {
          Object.assign(__g.goal, v);
          Object.assign(__g.view, v);
          Object.assign(__g.E, e);
        },
        v,
        e,
      ),
    size: (width, height) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }),
    shot: async (name) => {
      if (!out) return;
      mkdirSync(out, { recursive: true });
      writeFileSync(join(out, name + '.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    },
    // A quiet map: flat meadow without items, camera from above
    meadow: async (d = 75) => {
      await newMap('wiese-normal-ohne-7');
      await page.look({ x: 0, z: 0, d, a: 0, e: 0.95 }, { t: 15 });
      await wait(500);
    },
  };
  try {
    await cdp('Page.enable');
    await cdp('Runtime.enable');
    await cdp('Inspector.enable');
    await cdp('Browser.grantPermissions', { permissions: ['automaticFullscreen'] }).catch(() => {}); // without a screen nobody can agree
    await cdp('Fetch.enable', { patterns: [{ urlPattern: HOME + '*' }] });
    await page.size(...size);
    if (!village)
      await cdp('Page.addScriptToEvaluateOnNewDocument', {
        source: `try{localStorage['winkelhag.sprache']??='"${lang}"';${guide ? '' : "localStorage['winkelhag.guide']??='true';localStorage['winkelhag.neues']??='\"99.0.0\"'"}}catch{}`,
      });
    if (before) await cdp('Page.addScriptToEvaluateOnNewDocument', { source: before });
    // on a busy computer a fresh browser sometimes never answers its first page: ask once more
    await cdp('Page.navigate', { url: HOME + path }, 20).catch(async (e) => {
      console.log('Opening the page again:', e.message);
      await cdp('Page.stopLoading', {}, 5).catch(() => {});
      await cdp('Page.navigate', { url: HOME + path }, 30);
    });
    await loaded();
    await wait(600);
  } catch (e) {
    await close();
    throw e;
  }
  return page;
}
