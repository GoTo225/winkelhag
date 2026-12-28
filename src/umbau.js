// Umbauten: Eingriffe ins Gebäude selbst, anders als die angesetzten Teile aus zutat.js.
// Gespeichert am Ding, alles freiwillig: it.um = {
//   off: [{ k, s, p, n, v?, g?, ... }]   Öffnungen: Durchgänge, Torbögen, Lauben (umbau-loch.js)
//   fl: { ... }                          Oberflächen von Wand, Dach und Holz (umbau-flaeche.js)
//   ei: { Schlüssel: Wert }              eigene Umbauten dieser Bauart (umbau-art.js)
// }
// buildAny ruft vor() vor dem Bauplan und nach() auf das fertige Modell, im Hauptfaden wie im Nebenfaden. Gleiche Eingabe,
// gleiches Ergebnis. Ohne it.um geschieht nichts, alte Karten bleiben, wie sie sind.
import * as LOCH from './umbau-loch.js';
import * as FLAECHE from './umbau-flaeche.js';
import * as ART from './umbau-art.js';
// Bewegtes aus einem Umbau wird erst im Hauptfaden zum Netz, und Ganze aus Teilen geben ihre Umbauten an die Teile weiter
export const { regung, teile, male, platz, anders } = ART;
// Darf das Ding vor dem Bauplan verändern. Liefert das Ding, nach dem gebaut wird, nie das Original geändert
export const vor = (it, c) => (it.um ? ART.vor(it, c) : it);
export function nach(g, it, c) {
  if (!it.um) return g;
  ART.nach(g, it, c);
  return c.roh0 ? g : rest(g, it, c);
}
// Der zweite Teil allein: die Vorschau der Oberflächen malt denselben Rohling (c.roh0) immer wieder neu an
export function rest(g, it, c) {
  FLAECHE.nach(g, it, c); // vor den Löchern: deren Laibung hat ihren eigenen Stoff
  LOCH.nach(g, it, c);
  return g;
}
