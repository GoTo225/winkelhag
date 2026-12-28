// Eigene Bereiche des Spiels, jeder in seiner Datei: Befestigungen, Hafen, Schiffe, Meer.
// Ein Bereich ist ein Objekt mit:
//   build   {art: (it, ctx) => G}          Bauplan je Art von Ding
//   names   {art: 'Name'}                  Überschrift im Feld rechts
//   menu    {burg: [...], hafen: [...]}    Werkzeuge je Gruppe, wie in TOOLS in main.js; bild(freeCtx) => G malt das Werkzeugbild
//   kinds   (S, c, h) => {kind: {hover(p, t, ov, e) => Bau oder nichts, start(p, t, e) => act, drag(e, p, act), wheel(d, act, e), right(act, e), end(act, e)}}
//           start gibt {it, on: false, ...}. Vor start läuft mark(), end ruft c.save() oder c.revert(). h = Helfer aus input.js
//   panel   {art: (it, {chips, sw}) => {}} Auswahl im Feld rechts
//   handles {art: (add, it, {W, ter, gp, clamp, cam}) => {}} zusätzliche Griffe
//   measure {art: (it, was) => 'Text'}     Maß neben der Maus
//   parts   {art: (it, W) => [Ding]}       zerlegt ein Ding in Teile mit eigenem Modell. Jedes Teil hat id und of (id des Ganzen)
//   paint   {art: (it, {c1, c2, line, poly, dot}) => {}} Bodenmasken: Pflaster, Erde
//   offen   {art: 1 | 2}                   1: die Wiese bleibt stehen, 2: dazu kein Rohbau, beim Ziehen gleich fertig, gebaut wird in einer Welle
//   hoch    {art: (it) => Meter}          ungefähre Höhe, bevor etwas gebaut ist
//   flach   {art: true}                    Höfe und Gärten: kein Griff für die Höhe
//   frei    {art: {form(it) => Kennung, setz(mesh, it, g, W), plan(it, g, n) => S, ort(it) => {x, z, rot, w, d}}}
//           Dinge, die sich frei bewegen: der Bauplan steht um den Ursprung, setz stellt das Modell an seinen Ort.
//           Neu gebaut wird nur, wenn sich form ändert. plan: Baustelle mit eigenem Zeitplan S.aS und Werkzeug S.ex
//   verbund {art: Regel | [Regeln] | false} was ein Bau mit seinen Nachbarn macht: Stege, Bögen, Zäune. Siehe verbund.js
//   nachbarn [Regel, ...]                  was zwei verschiedene Gruppen von Bauten verbindet: Waren, Mauern, Wege. Siehe verbund.js
//   gruppen [Regel, ...]                   was mehrere Bauten gemeinsam haben, siehe verbund-hof.js
//   life    (W, scene, life) => ({build(), tick(t, dt, env)})  Bewegtes
import { FORT } from './fort.js';
import { CASTLE } from './castle.js';
import { SQUARE } from './square.js';
import { HARBOR } from './harbor.js';
import { SHIPS } from './ships.js';
import { SPEICHER } from './speicher.js';
import { FASSADE } from './fassade-leben.js';
import { WERK } from './werk.js';
import { HOF } from './hof.js';
import { RATHAUS } from './rathaus.js';
import { KAPELLEN } from './kapelle.js';
import { ZIERDE } from './zierde.js';
import { UMLAND } from './umland.js';
import { GILDE } from './gilde.js';
import { GELEHRT } from './gelehrt.js';
import { WEITE } from './weite.js';
import { WUNDER } from './wunder.js';
import { VERBUENDE } from './verbund-regeln.js';
export const EXTRA = [SQUARE, FORT, CASTLE, HARBOR, SPEICHER, SHIPS, FASSADE, WERK, HOF, RATHAUS, KAPELLEN, ZIERDE, UMLAND, GILDE, GELEHRT, WEITE, WUNDER, VERBUENDE];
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
  FLACH = all('flach'), // ohne Griff für die Höhe
  OFFEN = all('offen'),
  FREI = all('frei'),
  VERBUND = all('verbund'),
  NACHBARN = EXTRA.flatMap((e) => e.nachbarn || []).map((r) => ({ rang: 2, ...r })),
  GRUPPEN = EXTRA.flatMap((e) => e.gruppen || []),
  menu = (g) => EXTRA.flatMap((e) => e.menu?.[g] || []),
  MENUE = EXTRA.flatMap((e) => Object.values(e.menu || {}).flat()), // alle Werkzeuge, für den Nebenfaden
  kinds = (S, c, h) => Object.assign({}, ...EXTRA.map((e) => e.kinds?.(S, c, h))),
  life = (...a) => EXTRA.map((e) => e.life?.(...a)).filter(Boolean);
