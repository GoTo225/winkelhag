// Baut ein Haus mit Flügeln: erst das Haus, dann jeden Flügel in denselben Bauplan. Fenster, Balken und Gauben weichen
// einander aus wie bei verbundenen Häusern (join.js), doch es gibt nur eine Haustür, und kurze Flügel haben keinen Kamin.
import { G } from './geo.js';
import { hyp } from './util.js';
import { joins, solid, loc } from './join.js';
import { teile, fluegel } from './fluegel.js';
export function mitFluegeln(it, ctx, haus) {
  const T = teile(it);
  let H = ctx.J;
  if (H?.fluegel?.length !== T.length) H = joins([{ ...it, id: 0 }], () => ctx.y0).get(0);
  const P = [H, ...(H.fluegel || [])],
    g = new (ctx.G || G)(it.seed),
    out = g.out;
  // die Tür geht dorthin, wo der nächste Weg vorbeikommt, im Zweifel ins Haus
  let vorn = 0,
    b = 8;
  P.forEach((p, i) => {
    for (const w of ctx.paths)
      for (const q of w.pts) {
        const [x, z] = loc(p, q.x, q.z),
          d = hyp(Math.max(0, Math.abs(x) - p.L / 2), Math.max(0, Math.abs(z) - p.D / 2));
        if (d < b - 0.4) (b = d), (vorn = i);
      }
  });
  const F = fluegel(it),
    voll = [0, 1, 2, 3].map((s) => F.some((f) => f.s === s)),
    bau = (i) => {
      const p = P[i],
        andere = P.filter((o) => o !== p),
        c = {
          ...ctx,
          G: function () {
            return g;
          },
          J: p,
          y0: p.y0,
          wet: !i && ctx.wet,
          // eine Scheune hat in jedem Flügel ein Tor
          bau: { tuer: i === vorn || it.t === 'barn', kamin: !i || F[i - 1].l > 4.2, voll: [0, 1, 2, 3].map((s) => !i && voll[p.swap ? (s + 1) % 4 : s]) },
          hit: (x, y, z) => ctx.hit(x, y, z) || andere.some((o) => solid(o, x, y, z, 0.05)),
          free: (x, z, m = 0.15, self) => ctx.free(x, z, m, self) && !andere.some((o) => solid(o, x, o.y0, z, m + 0.15)),
        };
      c.open = (x, z) => c.free(x, z, 0.3);
      c.near = (q) => !c.free(q[0], q[2], 0.8);
      haus(i ? p.it : it, c);
      const d = out.door,
        top = out.top;
      out.door = null;
      return [d, top];
    },
    R = P.map((_, i) => bau(i));
  out.door = R[vorn][0] || R.find((r) => r[0])?.[0] || null;
  out.top = Math.max(...R.map((r) => r[1]));
  return g;
}
