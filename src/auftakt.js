// Ladebild: läuft vor allem anderen an. main.js blendet es aus und ruft ende()
const c = document.querySelector('#name'),
  ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches,
  dichte = Math.min(devicePixelRatio || 1, 1.5);
let w;
c.width = Math.round(c.clientWidth * dichte);
c.height = Math.round(c.clientHeight * dichte);
try {
  w = new Worker(new URL('./faden-name.js', import.meta.url), { type: 'module' });
  const o = c.transferControlToOffscreen();
  w.postMessage({ c: o, ruhig }, [o]);
} catch {
  // ohne Leinwand im Nebenfaden steht der Namenszug still da
  w?.terminate();
  const n = c.cloneNode();
  c.replaceWith(n);
  Promise.all([import('./namenszug.js'), import('./faden-name.js')]).then(([a, b]) => b.zeichne(n, a.namenszug()));
}
export const ende = () =>
  setTimeout(() => {
    w?.terminate();
    document.querySelector('#name')?.remove();
  }, 1200);
