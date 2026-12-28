// Malt den wachsenden Namenszug im Ladebild. Eigener Faden, denn der Hauptfaden ist beim Laden ganz beschäftigt
import { namenszug } from './namenszug.js';
const wege = new Map();
export const leinwand = (g) => ({
  an(x, y, w = 0, a = 1, b = 1) {
    g.save();
    g.translate(x, y);
    if (w) g.rotate((w * Math.PI) / 180);
    if (a !== 1 || b !== 1) g.scale(a, b);
  },
  aus: () => g.restore(),
  f(d, fuell, strich, dick, sicht = 1) {
    let p = wege.get(d);
    if (!p) {
      if (wege.size > 3000) wege.clear(); // wachsende Ranken sind jedes Bild neu
      wege.set(d, (p = new Path2D(d)));
    }
    g.globalAlpha = sicht;
    if (strich) {
      g.strokeStyle = strich;
      g.lineWidth = dick;
    }
    // Rand halb unter die Füllung, wie bei SVG umgekehrt: erst füllen, dann nachziehen
    if (fuell) {
      g.fillStyle = fuell;
      g.fill(p);
    }
    if (strich) g.stroke(p);
  },
});
export function zeichne(c, bild, t) {
  const g = c.getContext('2d'),
    [x, y, w] = bild.kasten,
    k = c.width / w;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, c.width, c.height);
  g.setTransform(k, 0, 0, k, -x * k, -y * k);
  g.lineJoin = g.lineCap = 'round';
  bild.male(leinwand(g), t);
}
if (typeof document === 'undefined')
  onmessage = ({ data: { c, ruhig } }) => {
    const bild = namenszug();
    if (ruhig) return zeichne(c, bild);
    let t = 0,
      vor;
    const lauf = (ms) => {
      // übersetzt die Grafikkarte gerade Programme, steht das Bild. Danach geht es dort weiter, statt zu springen
      t += Math.min(ms - (vor ?? ms), 50) / 1000;
      vor = ms;
      zeichne(c, bild, t);
      requestAnimationFrame(lauf);
    };
    requestAnimationFrame(lauf);
  };
