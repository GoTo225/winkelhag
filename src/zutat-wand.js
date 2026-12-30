// Detailmodus, Katalog der Wand: Öffnungen und Vorbauten aus zutat-tuer.js, Schmuck aus zutat-schmuck.js,
// dazu die gezogene Treppe aus zutat-treppenzug.js
import { OEFFNUNGEN } from './zutat-tuer.js';
import { SCHMUCK } from './zutat-schmuck.js';
import { treppenzug } from './zutat-treppenzug.js';
export const WAND = [...OEFFNUNGEN.flatMap((t) => (t.k === 'aussentreppe' ? [t, treppenzug(OEFFNUNGEN.find((q) => q.k === 'hintertuer'))] : [t])), ...SCHMUCK];
