// Griffe an der Kirche: Seitenwand herausziehen gibt ein Querhaus, das Ende herausziehen einen längeren Chor.
// Gemerkt wird an der Kirche: qh wie weit die Arme vor die Wand treten (0 keine), qx wo sie sitzen (Anteil am Schiff),
// cl Länge des Chors, vr wo vorn ist. Der Umriss w mal d schließt alles ein, so müssen Nachbarn und Wege nichts Neues kennen
import { Frame } from './geo.js';
import { clamp, hyp, local } from './util.js';
import { PLAY } from './terrain.js';
const cm = (v) => Math.round(v * 100) / 100,
  m1 = (v) => (Math.round(v * 10) / 10).toLocaleString('de-DE'),
  ARM = 12,
  LANG = 16,
  dreh = (it, vr) => it.rot + (it.d > it.w ? Math.PI / 2 : 0) + (vr ? Math.PI : 0);
// Schiff, Querhaus und Chor als einzelne Rechtecke, damit in den Ecken dazwischen Wiese bleibt
export function kirchTeile(it, z) {
  if (!z || (it.qh === undefined && it.cl === undefined)) return [it];
  const rot = dreh(it, z.vr),
    f = new Frame(it.x, 0, it.z, rot),
    L = Math.max(it.w, it.d),
    D = Math.min(it.w, it.d),
    S = D - 2 * z.qh,
    kx = -L / 2 + z.vorn + z.nl / 2 + z.kx * z.nl,
    q = (x, w, d) => ((p) => ({ x: p[0], z: p[2], w, d, rot }))(f.p(x, 0, 0));
  return [q(-z.cl / 2, L - z.cl, S), q(L / 2 - z.cl / 2 - 0.3, z.cl + 0.6, Math.min(S, 2 * z.cl0)), ...(z.qh > 0 ? [q(kx, z.kw, D)] : [])];
}
// Was beim Ziehen neben der Maus steht
export const kiMass = (it, what) => (what === 'kirchchor' ? `Chor ${m1(it.cl || 0)} m lang` : it.qh ? `Querhaus ${m1(it.qh)} m weit` : 'Kein Querhaus');
export function kirchGriffe(add, it, { W, S, cam }) {
  const zug = () => W.M.get(it.id)?.out.zug,
    F = () => ((z) => new Frame(it.x, W.T.h(it.x, it.z), it.z, dreh(it, it.vr ?? z.vr)))(zug()),
    lang = () => Math.max(it.w, it.d),
    kurz = () => Math.min(it.w, it.d),
    quer = () => (it.d > it.w ? 'w' : 'd'),
    // Pfeil auf dem Bildschirm in Zugrichtung
    pfeil = (h, a, b) => {
      const [p, q] = [a, b].map((v) => S.schirm(v));
      h().b.firstChild.style.rotate = Math.round((Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI) + 'deg';
      return a;
    },
    // Beim ersten Griff festhalten, was bis eben gewürfelt war. Sonst sähe die Kirche mit neuer Größe auf einmal anders aus
    fest = (z) => {
      for (const k of ['bo', 'ts', 'ch', 'vr']) it[k] ??= z[k];
    };
  let z0 = null;
  const start = () => (z0 = structuredClone(zug()));
  for (const s of [1, -1]) {
    const h = add(
      'zug',
      'zug',
      'Querhaus herausziehen',
      () => {
        const z = zug();
        if (!z) return null;
        // Es wächst auf beiden Seiten gleich: der Pfeil auf der abgewandten Seite wäre nur im Weg
        const f = F(),
          zuKam = local({ x: it.x, z: it.z, rot: f.r }, cam.position.x, cam.position.z)[1];
        if ((zuKam < 0 ? -1 : 1) !== s && !h.hier) return null;
        const x = -lang() / 2 + z.vorn + z.nl / 2 + z.kx * z.nl;
        return pfeil(() => h, f.p(x, 1.5, s * (kurz() / 2 + 0.2)), f.p(x, 1.5, s * (kurz() / 2 + 1.2)));
      },
      (e, { s: alt, p, p0 }) => {
        if (!p || !p0 || !z0) return;
        const o = { x: alt.x, z: alt.z, rot: dreh(alt, z0.vr) },
          a = local(o, p.x, p.z),
          b = local(o, p0.x, p0.z),
          [D, L] = [Math.min(alt.w, alt.d), Math.max(alt.w, alt.d)];
        let v = z0.qh + s * (a[1] - b[1]);
        v = v < 0.7 ? 0 : clamp(v, 1, Math.min(ARM, z0.qh + (L - 0.2 - D) / 2));
        if (v < 1) v = 0;
        fest(z0);
        it.qh = cm(v);
        it[quer()] = cm(D + 2 * (v - z0.qh));
        // zur Seite wandert es am Schiff entlang, nah am alten Platz bleibt es dort
        const dx = a[0] - b[0];
        if (Math.abs(dx) > 0.8 || alt.qx !== undefined) it.qx = cm(clamp(z0.kx + (Math.abs(dx) > 0.8 ? dx : 0) / z0.nl, ...z0.kl));
        else delete it.qx;
      },
      { what: 'kirchquer', weak: !(it.qh ?? zug()?.qh), start: () => ((h.hier = true), start()), tip: 'Seitenwand herausziehen: Hier wächst ein Querhaus. Seitlich ziehen verschiebt es.' },
    );
  }
  const h = add(
    'zug',
    'zug',
    'Chor länger oder kürzer',
    () => (zug() ? pfeil(() => h, F().p(lang() / 2 + 0.2, 1.5, 0), F().p(lang() / 2 + 1.2, 1.5, 0)) : null),
    (e, { s: alt, p, p0 }) => {
      if (!p || !p0 || !z0) return;
      const o = { x: alt.x, z: alt.z, rot: dreh(alt, z0.vr) },
        L = Math.max(alt.w, alt.d),
        v = clamp(z0.cl + local(o, p.x, p.z)[0] - local(o, p0.x, p0.z)[0], z0.cl0, LANG),
        dl = v - z0.cl,
        m = new Frame(alt.x, 0, alt.z, o.rot).p(dl / 2, 0, 0);
      if (L + dl < Math.min(alt.w, alt.d) + 0.2 || hyp(m[0], m[2]) > PLAY) return;
      fest(z0);
      it.cl = cm(v);
      it[quer() === 'd' ? 'w' : 'd'] = cm(L + dl);
      [it.x, it.z] = [m[0], m[2]]; // die Front bleibt, wo sie ist
    },
    { what: 'kirchchor', start, tip: 'Chor länger oder kürzer ziehen. Die Front bleibt stehen.' },
  );
}
