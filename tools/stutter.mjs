// Finds stutters: plays the same scene in two versions by turns, compares the frames and names the causes.
//   node tools/stutter.mjs --base ../old-copy          this copy against another one
//   node tools/stutter.mjs                             this copy only, causes included
//   --show                                             in a visible window, exactly as players see it (screen unlocked)
//   --seed 57   --map dorf-gross-82   --rounds 3   --only drag-castle,build-castle
import { resolve } from 'node:path';
import { cpus } from 'node:os';
import { execFileSync } from 'node:child_process';
import { ROOT, open } from './browser.mjs';

const opt = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d),
  base = opt('--base'),
  rounds = +opt('--rounds', base ? 3 : 1),
  only = opt('--only')?.split(','),
  show = process.argv.includes('--show'),
  versions = base ? [['base', resolve(base)], ['new', ROOT]] : [['new', ROOT]];

// Something else on the graphics card or processor makes every number worthless, so say it first
const busy = () => {
  const l = [],
    [a, b] = [cpus(), (Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500), cpus())],
    sum = (c, k) => c.reduce((n, x) => n + (k ? x.times[k] : Object.values(x.times).reduce((p, q) => p + q)), 0),
    load = 1 - (sum(b, 'idle') - sum(a, 'idle')) / (sum(b) - sum(a));
  if (load > 0.25) l.push(`processor ${Math.round(load * 100)} % busy`);
  try {
    const g = +execFileSync('nvidia-smi', ['--query-gpu=utilization.gpu', '--format=csv,noheader,nounits'], { encoding: 'utf8' }).split('\n')[0];
    if (g > 20) l.push(`graphics card ${g} % busy`);
  } catch {}
  return l.join(', ');
};

const drag = (from, to) => async (p) => {
    await p.move(...from);
    await p.down();
    for (let i = 1; i <= 40; i++) await p.move(from[0] + ((to[0] - from[0]) * i) / 40, from[1] + ((to[1] - from[1]) * i) / 40), await p.wait(16);
  },
  SCENES = [
    ['rest', async () => {}, 2500],
    ['drag-house', async (p) => (await p.tool('Häuser', 'Haus'), p.mark(), await drag([600, 400], [720, 470])(p)), 0],
    ['build-house', (p) => p.up(), 3500],
    ['drag-row', async (p) => (await p.tool('Häuser', 'Fachwerkzeile'), p.mark(), await drag([500, 560], [1000, 600])(p)), 0],
    ['build-row', (p) => p.up(), 4500],
    ['drag-castle', async (p) => (await p.tool('Burg', 'Schloss'), p.mark(), await drag([800, 300], [950, 380])(p)), 0],
    ['build-castle', (p) => p.up(), 5500],
  ];

// Inclusive time per function while the given frame ran
const causes = (profile, from, to) => {
  const node = new Map(profile.nodes.map((n) => [n.id, n])),
    up = new Map(profile.nodes.flatMap((n) => (n.children || []).map((c) => [c, n.id]))),
    time = new Map();
  let t = 0;
  profile.samples.forEach((s, i) => {
    const d = profile.timeDeltas[i] / 1000;
    t += d;
    if (t < from || t > to) return;
    const seen = new Set();
    for (let q = s; q; q = up.get(q)) {
      const { functionName: f, url, lineNumber } = node.get(q).callFrame,
        name = `${f || 'anonymous'} ${url.split('/').pop()}:${lineNumber + 1}`;
      if (!url && !/gc|garbage/i.test(f)) continue;
      if (/three\.|^frame /.test(name) || seen.has(name)) continue;
      seen.add(name);
      time.set(name, (time.get(name) || 0) + d);
    }
  });
  return [...time].filter((e) => e[1] > 3).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([n, v]) => `${n} ${v.toFixed(0)}`).join(', ');
};

const all = {};
const play = async (name, root, round) => {
  // Without a real window Windows sometimes takes 500 ms to accept a finished picture, even from an empty page. The flag avoids it
  const p = await open({ root, show, flags: show ? [] : ['--disable-direct-composition'], path: opt('--map') ? '' : `?seed=${opt('--seed', 57)}#neu` });
  try {
    if (opt('--map')) await p.newMap(opt('--map'));
    await p.look({ x: 38, z: 30, d: 48, a: 0.7, e: 0.6 });
    // Pictures for the menus and distant views are made in the first quiet minute after loading
    await p.wait(8000);
    await p.until(() => __g.TOOLS.every((t) => (t.list || []).every((e) => e.icon || e.img)), 'menu pictures', 60).catch(() => {});
    await p.run(() => {
      window.__f = [];
      let t = performance.now();
      requestAnimationFrame(function g() {
        const n = performance.now();
        __f.push([n, n - t]);
        t = n;
        requestAnimationFrame(g);
      });
    });
    await p.cdp('Profiler.enable');
    await p.cdp('Profiler.setSamplingInterval', { interval: 500 });
    for (const [scene, act, ms] of SCENES) {
      await p.wait(500);
      await p.cdp('Profiler.start');
      const zero = await p.run(() => ((__f.length = 0), performance.now()));
      let start = zero;
      p.mark = () => void (start = p.run(() => performance.now())); // choosing the tool does not count
      await act(p);
      await p.wait(ms);
      const frames = (await p.run(() => __f)).filter((f) => f[0] - f[1] > zero + 30);
      start = await start;
      const { profile } = await p.cdp('Profiler.stop'),
        used = frames.filter((f) => f[0] - f[1] >= start);
      if (only && !only.includes(scene)) continue;
      const a = ((all[scene] ??= {})[name] ??= { d: [], slow: [] });
      a.d.push(...used.map((f) => f[1]));
      for (const f of used.toSorted((x, y) => y[1] - x[1]).slice(0, 3)) if (f[1] > 25) a.slow.push([f[1], causes(profile, f[0] - f[1] - zero, f[0] - zero)]);
    }
    const lost = await p.run(() => __g.W.fadenAus || (!__g.W.faden && 'not started'));
    if (lost) console.log(`${name}: the worker is gone, everything is built on the main thread. ${lost}`);
    if (p.errors.length) console.log(name, 'errors:', p.errors.slice(0, 3).join('\n'));
  } finally {
    await p.close();
  }
};
const before = busy();
if (before) console.log(`WARNING: ${before}. Close other work and repeat, these numbers only show large differences.\n`);
for (let r = 0; r < rounds; r++) for (const [n, root] of r % 2 ? versions.toReversed() : versions) await play(n, root, r);
const q = (l, f) => l[Math.min(l.length - 1, Math.floor(l.length * f))];
console.table(
  Object.entries(all).flatMap(([scene, v]) =>
    Object.entries(v).map(([version, { d }]) => {
      d.sort((a, b) => a - b);
      return { scene, version, frames: d.length, median: +q(d, 0.5).toFixed(1), '95%': +q(d, 0.95).toFixed(0), '99%': +q(d, 0.99).toFixed(0), longest: +d.at(-1).toFixed(0), '% over 25 ms': +((d.filter((x) => x > 25).length / d.length) * 100).toFixed(1), '% over 50 ms': +((d.filter((x) => x > 50).length / d.length) * 100).toFixed(1) };
    }),
  ),
);
console.log('Longest frames and what ran in them (ms, functions contain each other):');
for (const [scene, v] of Object.entries(all)) for (const s of v.new.slow.sort((a, b) => b[0] - a[0]).slice(0, 3)) console.log(`${scene}  ${s[0].toFixed(0)} ms: ${s[1] || 'nothing of the game: graphics card or other programs'}`);
