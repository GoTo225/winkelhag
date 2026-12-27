// Fotomodus: Unschärfe, Blickwinkel, Uhrzeit, Format, Bild sichern
import * as T from '../vendor/three.webgpu.js';
import { txt, uhr } from './sprache.js';
const $ = (s) => document.querySelector(s);
const FMT = [
  ['Fenster', 0],
  ['16:9', 16 / 9],
  ['4:3', 4 / 3],
  ['1:1', 1],
  ['9:16', 9 / 16],
];
export function photo(c) {
  const { R, cam, post, E } = c,
    el = $('#photo'),
    fr = $('#frame'),
    P = { on: false, dof: 1, at: null, fov: 34, fmt: 0 },
    d = new T.Vector3(),
    q = new T.Vector3();
  let t0 = 0,
    fov0 = 34,
    from = null;
  const rad = Math.PI / 180;
  // Ausschnitt im Fenster
  const rect = () => {
    const a = FMT[P.fmt][1] || innerWidth / innerHeight,
      h = Math.min(innerHeight, innerWidth / a);
    return { w: h * a, h, a };
  };
  const frame = () => {
    const r = rect();
    fr.hidden = !P.on || !P.fmt;
    fr.style.width = r.w + 'px';
    fr.style.height = r.h + 'px';
  };
  const lens = (f, a) => {
    cam.fov = f;
    if (a) cam.aspect = a;
    cam.updateProjectionMatrix();
  };
  const clock = () => {
    const m = Math.round(E.t * 60) % 1440;
    el.querySelector('#p-t').textContent = uhr(m);
  };
  const draw = () => {
    el.innerHTML = `<label><span>${txt('Unschärfe')}</span><input type="range" id="p-dof" min="0" max="2.5" step=".05" value="${P.dof}"></label>
<label><span>${txt('Blickwinkel')}</span><input type="range" id="p-fov" min="12" max="75" step="1" value="${P.fov}"></label>
<label><span>${txt('Uhrzeit')} <b id="p-t"></b></span><input type="range" id="p-time" min="0" max="24" step=".05" value="${E.t}"></label>
<div class="fm" role="group" aria-label="${txt('Format')}">${FMT.map(([n], i) => `<button data-f="${i}" aria-pressed="${i === P.fmt}">${txt(n)}</button>`).join('')}</div>
<div class="go"><button data-a="save" title="${txt('Bild sichern (Eingabe)')}">${c.ic('save')}${txt('Bild sichern')}</button><button data-a="x" title="${txt('Zurück (Escape)')}">${txt('Zurück')}</button></div>`;
    clock();
  };
  P.open = () => {
    if (P.on) return;
    c.stop();
    from = document.activeElement;
    P.on = true;
    P.at = null;
    t0 = E.t;
    fov0 = cam.fov;
    P.fov = Math.round(fov0);
    document.body.classList.add('photo');
    el.hidden = false;
    draw();
    frame();
    c.hint(document.body.classList.contains('touch') ? 'Tipp ins Bild, um dort scharf zu stellen.' : 'Klick ins Bild, um dort scharf zu stellen. Escape beendet den Fotomodus.');
    el.querySelector('input').focus({ preventScroll: true });
  };
  P.close = () => {
    if (!P.on) return;
    P.on = false;
    E.t = t0;
    lens(fov0);
    el.hidden = true;
    document.body.classList.remove('photo');
    frame();
    c.envUI();
    from?.focus?.({ preventScroll: true });
  };
  P.focus = (e) => {
    const h = c.pick(e);
    if (!h) return;
    P.at = new T.Vector3(h.x, h.y, h.z);
    c.snd.clack(1, 1.6);
  };
  // Abstand der Schärfe entlang der Blickrichtung
  P.foc = (def) => {
    if (!P.on || !P.at) return def;
    cam.getWorldDirection(d);
    return Math.max(2, q.copy(P.at).sub(cam.position).dot(d));
  };
  P.save = () => {
    const r = rect(),
      max = Math.min(3840, R.backend.device?.limits.maxTextureDimension2D ?? R.backend.gl?.getParameter(R.backend.gl.MAX_TEXTURE_SIZE) ?? 4096),
      k = Math.min(max / Math.max(r.w, r.h), 2160 / Math.min(r.w, r.h)),
      w = Math.round(r.w * k),
      h = Math.round(r.h * k),
      a = cam.aspect;
    R.setPixelRatio(1);
    R.setSize(w, h, false);
    post.size(w, h, 4);
    lens((Math.atan(Math.tan((P.fov * rad) / 2) * (r.h / innerHeight)) * 2) / rad, r.a);
    c.render();
    c.cv.toBlob((b) => {
      if (!b) return c.hint('Das Bild ließ sich nicht sichern.');
      const l = document.createElement('a');
      l.href = URL.createObjectURL(b);
      l.download = `${c.name()}.png`;
      l.click();
      setTimeout(() => URL.revokeObjectURL(l.href), 5e3);
      c.hint('Bild gesichert.');
    });
    lens(P.fov, a);
    c.resize();
  };
  el.oninput = (e) => {
    const v = +e.target.value;
    if (e.target.id === 'p-dof') P.dof = v;
    if (e.target.id === 'p-fov') lens((P.fov = v));
    if (e.target.id === 'p-time') {
      E.t = v;
      clock();
    }
  };
  el.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.a === 'x') return P.close();
    if (b.dataset.a === 'save') return P.save();
    P.fmt = +b.dataset.f;
    el.querySelectorAll('[data-f]').forEach((x, i) => x.setAttribute('aria-pressed', i === P.fmt));
    frame();
  };
  addEventListener('resize', () => P.on && frame());
  return P;
}
