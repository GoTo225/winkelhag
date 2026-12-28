// Writes schrift/winkelhag.gif, the moving name in the README: node tools/logo.mjs
// Draws src/namenszug.js in a hidden browser and packs the frames as a GIF, without any package
import { writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { ROOT, open } from './browser.mjs';
const B = 800,
  BILDER = 98; // je 8 Hundertstel Sekunden, zusammen eine Runde
const p = await open({ root: ROOT }),
  teile = [];
let H = 0;
for (let i = 0; i < BILDER; i += 7) {
  const r = await p.run(
    async (von, bis, n, B) => {
      const [{ namenszug }, { zeichne, leinwand }] = await Promise.all([import('/src/namenszug.js'), import('/src/faden-name.js')]),
        b = (window.__logo ??= namenszug()),
        c = document.createElement('canvas'),
        [x, y, w, h] = b.kasten;
      c.width = B;
      c.height = Math.round((B * h) / w);
      const g = c.getContext('2d');
      const roh = [];
      for (let i = von; i < bis; i++) {
        zeichne(c, { kasten: b.kasten, male: (z) => (g.save(), g.setTransform(1, 0, 0, 1, 0, 0), (g.fillStyle = '#f4ead3'), g.fillRect(0, 0, c.width, c.height), g.restore(), b.runde(z, i / n)) });
        const d = g.getImageData(0, 0, c.width, c.height).data,
          o = new Uint8Array((d.length / 4) * 3);
        for (let k = 0, j = 0; k < d.length; k += 4) (o[j++] = d[k]), (o[j++] = d[k + 1]), (o[j++] = d[k + 2]);
        roh.push(o);
      }
      // packed, because the browser does not hand over many megabytes at once
      const z = new Uint8Array(await new Response(new Blob(roh).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
      let s = '';
      for (let k = 0; k < z.length; k += 8192) s += String.fromCharCode(...z.subarray(k, k + 8192));
      return [c.height, btoa(s)];
    },
    i,
    Math.min(BILDER, i + 7),
    BILDER,
    B,
  );
  H = r[0];
  const roh = gunzipSync(Buffer.from(r[1], 'base64'));
  for (let k = 0; k < roh.length; k += B * H * 3) teile.push(roh.subarray(k, k + B * H * 3));
}
await Promise.race([p.close(), new Promise((r) => setTimeout(r, 3000))]);
// Farben: die häufigsten, die sich genug unterscheiden. 255 heißt: wie im Bild davor
const zahl = new Map();
for (const t of teile.filter((_, i) => i % 7 === 0)) for (let k = 0; k < t.length; k += 3) { const f = ((t[k] >> 2) << 12) | ((t[k + 1] >> 2) << 6) | (t[k + 2] >> 2); zahl.set(f, (zahl.get(f) || 0) + 1); }
const farben = [],
  weite = (a, b) => 3 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 2 * (a[2] - b[2]) ** 2;
for (const [f] of [...zahl].sort((a, b) => b[1] - a[1])) {
  const c = [(f >> 12) * 4 + 2, ((f >> 6) & 63) * 4 + 2, (f & 63) * 4 + 2];
  if (farben.every((q) => weite(q, c) > 700)) farben.push(c);
  if (farben.length === 255) break;
}
farben[farben.findIndex((c) => weite(c, [0xf4, 0xea, 0xd3]) < 700)] = [0xf4, 0xea, 0xd3];
const nah = new Map(),
  nummer = (r, g, b) => {
    const s = ((r >> 1) << 14) | ((g >> 1) << 7) | (b >> 1);
    let n = nah.get(s);
    if (n === undefined) {
      let m = 1e9;
      farben.forEach((c, i) => { const w = weite(c, [r, g, b]); if (w < m) (m = w), (n = i); });
      nah.set(s, n);
    }
    return n;
  };
const lzw = (d) => {
  const o = [];
  let satz = 0, n = 0, br = 9, w = new Map(), nr = 258, v = d[0];
  const raus = (c) => { satz |= c << n; n += br; while (n >= 8) { o.push(satz & 255); satz >>>= 8; n -= 8; } };
  raus(256);
  for (let i = 1; i < d.length; i++) {
    const k = (v << 8) | d[i], q = w.get(k);
    if (q !== undefined) { v = q; continue; }
    raus(v);
    if (nr < 4096) { if (nr === 1 << br && br < 12) br++; w.set(k, nr++); } else { raus(256); w = new Map(); nr = 258; br = 9; }
    v = d[i];
  }
  raus(v); raus(257); if (n) o.push(satz & 255);
  const s = [8];
  for (let i = 0; i < o.length; i += 255) { const t = o.slice(i, i + 255); s.push(t.length); for (const x of t) s.push(x); }
  s.push(0);
  return Buffer.from(s);
};
const w2 = (v) => [v & 255, v >> 8],
  aus = [Buffer.from([...Buffer.from('GIF89a'), ...w2(B), ...w2(H), 0xf7, 0, 0, ...Array.from({ length: 256 }, (_, i) => farben[i] || [0, 0, 0]).flat(), 0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0])];
let vor;
for (const t of teile) {
  const d = new Uint8Array(B * H);
  for (let i = 0; i < d.length; i++) d[i] = nummer(t[i * 3], t[i * 3 + 1], t[i * 3 + 2]);
  const z = vor ? d.map((v, i) => (v === vor[i] ? 255 : v)) : d;
  vor = d;
  aus.push(Buffer.from([0x21, 0xf9, 4, 0x05, ...w2(8), 255, 0, 0x2c, 0, 0, 0, 0, ...w2(B), ...w2(H), 0]), lzw(z));
}
aus.push(Buffer.from([0x3b]));
writeFileSync(new URL('../schrift/winkelhag.gif', import.meta.url), Buffer.concat(aus));
console.log(`winkelhag.gif ${B} × ${H}, ${teile.length} pictures, ${farben.length} colors, ${(Buffer.concat(aus).length / 1e6).toFixed(1)} MB`);
process.exit();
