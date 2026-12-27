// Eigene Bereiche des Spiels, jeder in seiner Datei: Befestigungen, Hafen, Schiffe, Meer.
// Ein Bereich ist ein Objekt mit:
//   build   {art: (it, ctx) => G}          Bauplan je Art von Ding
//   names   {art: 'Name'}                  Überschrift im Feld rechts
//   menu    {burg: [...], hafen: [...]}    Werkzeuge je Gruppe, wie in TOOLS in main.js; bild(freeCtx) => G malt das Werkzeugbild
//   kinds   (S, c, h) => {kind: {hover(p, t, ov, e), start(p, t, e) => act, drag(e, p, act), wheel(d, act, e), right(act, e), end(act, e)}}
//           start gibt {it, on: false, ...}. Vor start läuft mark(), end ruft c.save() oder c.revert(). h = Helfer aus input.js
//   panel   {art: (it, {chips, sw}) => {}} Auswahl im Feld rechts
//   handles {art: (add, it, {W, ter, gp, clamp, cam}) => {}} zusätzliche Griffe
//   measure {art: (it, was) => 'Text'}     Maß neben der Maus
//   parts   {art: (it, W) => [Ding]}       zerlegt ein Ding in Teile mit eigenem Modell. Jedes Teil hat id und of (id des Ganzen)
//   paint   {art: (it, {c1, c2, line, poly, dot}) => {}} Bodenmasken: Pflaster, Erde
//   hoch    {art: (it) => Meter}          ungefähre Höhe, bevor etwas gebaut ist
//   frei    {art: {form(it) => Kennung, setz(mesh, it, g, W), plan(it, g, n) => S, ort(it) => {x, z, rot, w, d}}}
//           Dinge, die sich frei bewegen: der Bauplan steht um den Ursprung, setz stellt das Modell an seinen Ort.
//           Neu gebaut wird nur, wenn sich form ändert. plan: Baustelle mit eigenem Zeitplan S.aS und Werkzeug S.ex
//   life    (W, scene, life) => ({build(), tick(t, dt, env)})  Bewegtes
import { FORT } from './fort.js';
import { CASTLE } from './castle.js';
import { SQUARE } from './square.js';
import { HARBOR } from './harbor.js';
import { SHIPS } from './ships.js';
import { SPEICHER } from './speicher.js';
import { FASSADE } from './fassade-leben.js';
import { WERK } from './werk.js';
import { UMLAND } from './umland.js';
export const EXTRA = [SQUARE, FORT, CASTLE, HARBOR, SPEICHER, SHIPS, FASSADE, WERK, UMLAND];
const all = (k) => Object.assign({}, ...EXTRA.map((e) => e[k]));
export const BUILD = all('build'),
  NAMES = all('names'),
  // zwei Bereiche dürfen dieselbe Art ergänzen, etwa Pflaster und Brücken am Weg
  PANEL = EXTRA.reduce((o, e) => {
    for (const [k, f] of Object.entries(e.panel || {})) o[k] = ((g) => (g ? (...a) => (g(...a), f(...a)) : f))(o[k]);
    return o;
  }, {}),
  GRIFFE = all('handles'),
  MASS = all('measure'),
  TEILE = all('parts'),
  MALEN = all('paint'),
  HOCH = all('hoch'),
  FREI = all('frei'),
  menu = (g) => EXTRA.flatMap((e) => e.menu?.[g] || []),
  kinds = (S, c, h) => Object.assign({}, ...EXTRA.map((e) => e.kinds?.(S, c, h))),
  life = (...a) => EXTRA.map((e) => e.life?.(...a)).filter(Boolean);
