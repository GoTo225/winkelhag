// Detailmodus: Teile, die zu bestimmten Bauarten gehören. Ihre Kataloge nennen bei jedem Teil die Bauarten (eigen() in zutat-zunft.js),
// AUCH nennt die übrigen. Die Leiste zeigt sie in der Karte „Passend dazu“. In den gewöhnlichen Karten steht alles für alle.
import { FUER, ZUNFT } from './zutat-zunft.js';
import { LEBEN } from './zutat-leben.js';
import { RITTER } from './zutat-ritter.js';
import { MEHR } from './zutat-mehr.js';
export { ZUNFT, LEBEN, RITTER, MEHR };
const AUCH = {
  fensterplausch: 'house backhaus',
  leseecke: 'house bibliothek irrgarten seiler zPavillon zLaube zSitz',
  kinderkram: 'house schule zLeine',
  hundespiel: 'house zLampe zLeine deco gutshof',
  wasserspiel: 'taubenturm aqua irrgarten zBrunnen zZieh zWasch zBlumen zTauben',
  baumbank: 'taubenturm imkerei obstwiese zLinde zTauben',
  picknick: 'zLinde zPavillon zLaube zSitz deco',
  lichterkette: 'zMai zLampe',
  erntedank: 'zMai gutshof barn',
  wichtel: 'pilzhaus baumhaus deco',
  schlitten: 'zHolz',
  altglocke: 'kapelle',
  steinmetz: 'friedhof',
  hexenkram: 'steinkreis',
  sage: 'steinkreis',
  baumspass: 'seiler',
  kruege: 'toepfer',
  muehlstein: 'bruch',
  gaertnern: 'imkerei',
  kornwaage: 'darre',
  stallzeug: 'almhaus',
  salz: 'almhaus',
  fangkram: 'raeucherei',
  angler: 'raeucherei',
  moerser: 'gradier',
  trophaee: 'falknerei',
  topfbrett: 'zBrunnen',
  fuettern: 'zBrunnen',
  badezeug: 'zZieh zLeine',
  garn: 'zWasch',
  spielmann: 'zLinde zPavillon zLager',
  gaukler: 'zMai',
  schlaefer: 'zLager',
  saegebock: 'zLager',
  lanzen: 'zBanner',
  uebung: 'zBanner',
  wache: 'zBanner zLampe',
  fernware: 'zStand',
  ernte: 'zStand',
  kohle: 'zOfen zHolz',
  stammtisch: 'zSitz',
  honig: 'zBlumen',
  ausrufer: 'zLampe',
};
const NACH = {}; // Bauart -> Teile
for (const t of [...ZUNFT, ...LEBEN, ...RITTER, ...MEHR]) for (const b of new Set([...(FUER[t.k] || []), ...(AUCH[t.k]?.split(' ') || [])])) (NACH[b] ??= []).push(t);
export const eigene = (it) => NACH[it.t] || [];
