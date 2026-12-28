// Feder: Wege aus Strecken und Bögen, dazu der Umriss, den eine runde Feder darauf hinterlässt
const { cos, sin, hypot, sign, abs, PI, max } = Math;
export class Weg {
 constructor() { this.p = []; }
 pt(x, y, tx, ty, eck) { const l = hypot(tx, ty) || 1; this.p.push({ x, y, tx: tx / l, ty: ty / l, eck }); return this; }
 M(x, y) { this.x = x; this.y = y; return this; }
 L(x, y) { const [a, b] = [this.x, this.y]; this.pt(a, b, x - a, y - b, 1).pt(x, y, x - a, y - b, 1); this.x = x; this.y = y; return this; }
 C(a, b, c, d, x, y, n = 7) {
   const [u, v] = [this.x, this.y];
   for (let i = 0; i <= n; i++) {
     const t = i / n, s = 1 - t, X = s * s * s * u + 3 * s * s * t * a + 3 * s * t * t * c + t * t * t * x, Y = s * s * s * v + 3 * s * s * t * b + 3 * s * t * t * d + t * t * t * y;
     let dx = s * s * (a - u) + 2 * s * t * (c - a) + t * t * (x - c), dy = s * s * (b - v) + 2 * s * t * (d - b) + t * t * (y - d);
     if (hypot(dx, dy) < 1e-6) (dx = i ? x - a : c - u), (dy = i ? y - b : d - v);
     this.pt(X, Y, dx, dy);
   }
   this.x = x; this.y = y; return this;
 }
 // Bogen einer Superellipse, Winkel in Grad gegen den Uhrzeiger
 A(cx, cy, rx, ry, g0, g1, e = 2.3) {
   const n = Math.ceil(abs(g1 - g0) / 15), f = (g) => { const a = (g * PI) / 180, c = cos(a), s = sin(a); return [cx + rx * sign(c) * abs(c) ** (2 / e), cy + ry * sign(s) * abs(s) ** (2 / e)]; };
   for (let i = 0; i <= n; i++) {
     const g = g0 + ((g1 - g0) * i) / n, [x, y] = f(g), q = 0.05 * sign(g1 - g0), [a, b] = f(g - q), [c, d] = f(g + q);
     this.pt(x, y, c - a, d - b); this.x = x; this.y = y;
   }
   return this;
 }
}
const flaeche = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p.x * q.y - q.x * p.y; }, 0);
const dreh = (l) => l.reverse();
const richte = (l, plus = true) => (flaeche(l) > 0 === plus ? l : dreh(l));
// feder: {a, b, w} oder Funktion von t (0 bis 1 entlang des Wegs)
export function zug(weg, feder, zu = false) {
 const P = weg.p, s = [0];
 for (let i = 1; i < P.length; i++) s.push(s[i - 1] + hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y));
 const L = s.at(-1) || 1, l = [], r = [];
 P.forEach((p, i) => {
   const { a, b, w = 0 } = typeof feder === 'function' ? feder(s[i] / L) : feder, n = [-p.ty, p.tx], u = n[0] * cos(w) + n[1] * sin(w), v = -n[0] * sin(w) + n[1] * cos(w), k = hypot(a * u, b * v) || 1, X = (a * a * u) / k, Y = (b * b * v) / k, dx = X * cos(w) - Y * sin(w), dy = X * sin(w) + Y * cos(w);
   l.push({ ...p, x: p.x + dx, y: p.y + dy }); r.push({ ...p, x: p.x - dx, y: p.y - dy });
 });
 if (zu) { l.pop(); r.pop(); const [o, i] = abs(flaeche(l)) > abs(flaeche(r)) ? [l, r] : [r, l]; return [richte(o), richte(i, false)]; }
 l[0].eck = l.at(-1).eck = r[0].eck = r.at(-1).eck = 1;
 return [richte([...l, ...r.reverse()])];
}
export const eckig = (l) => [richte(l.map(([x, y]) => ({ x, y, tx: 0, ty: 0, eck: 1 })))];
// Umriss als Folge [x, y, auf der Kurve?]. Zwischen zwei Punkten mit bekannter Richtung liegt der Stützpunkt im Schnitt der Tangenten
export function kurve(l) {
 const o = [];
 l.forEach((p, i) => {
   const q = l[(i + 1) % l.length];
   if (hypot(q.x - p.x, q.y - p.y) < 0.4) return;
   o.push([p.x, p.y, 1]);
   if (p.eck && q.eck) return;
   const d = p.tx * q.ty - p.ty * q.tx;
   if (abs(d) < 0.02) return;
   const t = ((q.x - p.x) * q.ty - (q.y - p.y) * q.tx) / d, x = p.x + p.tx * t, y = p.y + p.ty * t, D = hypot(q.x - p.x, q.y - p.y);
   if (hypot(x - (p.x + q.x) / 2, y - (p.y + q.y) / 2) < D * 0.9) o.push([x, y, 0]);
 });
 return o;
}
export const svg = (K, f = 1) => K.map((l) => { const c = kurve(l); let s = ''; for (let i = 0; i < c.length; i++) { const [x, y, a] = c[i], z = (v) => +v.toFixed(1); if (!i) s += `M${z(x)} ${z(f * y)}`; else if (a) s += `L${z(x)} ${z(f * y)}`; else { const q = c[(i + 1) % c.length]; s += `Q${z(x)} ${z(f * y)} ${z(q[0])} ${z(f * q[1])}`; i++; } } return s + 'Z'; }).join('');
