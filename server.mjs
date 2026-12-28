// Kleiner Server nur für diesen Rechner. Öffnet das Spiel in einem eigenen Fenster mit eigenem Browserprofil,
// damit die schnelle Grafikkarte genutzt wird. Fenster zu = Server aus.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, normalize, extname, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
const de = /^de/i.test(Intl.DateTimeFormat().resolvedOptions().locale); // Sprache der Meldungen im schwarzen Fenster
const R = dirname(fileURLToPath(import.meta.url)),
  port = +process.env.PORT || 4517,
  M = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff': 'font/woff', '.svg': 'image/svg+xml' };
const open = () => {
  if (process.argv.includes('--no-open')) return;
  const b = [
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    ].find(existsSync),
    u = `http://127.0.0.1:${port}/`;
  b
    ? spawn(
        b,
        [
          `--app=${u}`,
          '--window-size=1600,950',
          `--user-data-dir=${join(process.env.LOCALAPPDATA || R, 'Winkelhag')}`,
          '--no-first-run',
          '--no-default-browser-check',
          '--force_high_performance_gpu',
        ],
        { stdio: 'ignore' },
      ).on('exit', () => process.exit())
    : console.log((de ? 'Bitte im Browser öffnen: ' : 'Please open in your browser: ') + u);
};
http
  .createServer(async (q, s) => {
    const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^[\\/]+/, '') || 'index.html',
      f = join(R, p);
    if (!f.startsWith(R + sep) || !M[extname(f)]) {
      s.writeHead(404).end();
      return;
    }
    try {
      const d = await readFile(f);
      s.writeHead(200, { 'content-type': M[extname(f)], 'cache-control': 'no-cache' }).end(d);
    } catch {
      s.writeHead(404).end();
    }
  })
  .on('error', (e) => {
    if (e.code === 'EADDRINUSE') open();
    else throw e;
  })
  .listen(port, '127.0.0.1', () => {
    console.log(de ? `Winkelhag läuft: http://127.0.0.1:${port}/  (Fenster schließen beendet den Server)` : `Winkelhag is running: http://127.0.0.1:${port}/  (closing this window stops the server)`);
    open();
  });
