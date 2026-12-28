// Welche Bauten sich wie verbinden. Neue Arten tragen ihre Regel im eigenen Bereich ein, wie es geht steht in verbund.js.
// false heißt: bleibt absichtlich für sich, mit Grund.
import { leben } from './verbund-leben.js';
import { baumRegel, stelzRegel, pilzRegel, bruecke, wehrgang, stadt, kreuzgang, hof, wimpel, blumenband, irrlicht, steinreihe, hecken, gleis, tuecher } from './verbund-boden.js';
import { baumHaus, baumTurm, baumHoch, baumMauer } from './verbund-haus.js';
import { NACHBARSCHAFT } from './verbund-nachbar.js';
import { WAREN } from './verbund-waren.js';
import { brunnenhof } from './verbund-hof.js';
const STADT = ['rathaus', 'zunfthaus', 'uhrturm', 'badehaus', 'kornhaus', 'schule', 'baecker', 'brauer', 'glashuette', 'seiler', 'giesser', 'muenze', 'apotheke', 'bibliothek', 'theater', 'toepfer', 'wagner', 'zoll', 'speicher'],
  FROMM = ['kapelle', 'rundkap', 'stabkirche', 'friedhof', 'spital'],
  HOF = ['hofbau', 'backhaus', 'kelter', 'heuschober', 'taubenturm', 'gutshof', 'stallkoppel', 'huehnerhof', 'schweinestall', 'almhaus', 'darre', 'forsthaus', 'raeucherei'],
  FEST = ['turnier', 'gauklerlager', 'falknerei'],
  GARTEN = ['imkerei', 'bauerngarten', 'obstwiese'],
  TURM = ['alchemie', 'sternwarte'],
  WALD = ['hexenhaus', 'einsiedel'],
  BERG = ['mine', 'bruch'],
  TUCH = ['faerber', 'gerber'];
const alle = (l, regel, mit = []) => Object.fromEntries(l.map((t) => [t, { ...regel, mit: [...l, ...mit] }]));
export const VERBUENDE = {
  life: leben,
  nachbarn: [...NACHBARSCHAFT, ...WAREN],
  gruppen: [brunnenhof],
  verbund: {
    baumhaus: [baumRegel, baumHaus, baumTurm, baumHoch, baumMauer],
    stelzenhaus: stelzRegel,
    pilzhaus: pilzRegel,
    steinkreis: steinreihe,
    irrgarten: hecken,
    wacht: wehrgang,
    ...alle(STADT, stadt, ['house', 'inn']),
    ...alle(FROMM, kreuzgang, ['church', 'abbey']),
    ...alle(HOF, hof, ['barn', 'house', 'imkerei']),
    ...alle(FEST, wimpel, ['theater', 'market']),
    ...alle(GARTEN, blumenband, ['house']),
    ...alle(TURM, bruecke, ['uhrturm', 'bibliothek']),
    ...alle(WALD, irrlicht, ['pilzhaus', 'baumhaus']),
    ...alle(BERG, gleis),
    ...alle(TUCH, tuecher, ['house']),
    // Wasser und Rauch brauchen Platz um sich
    wmuehle: false,
    saege: false,
    koehler: false,
    gradier: false,
    // an der Hafenkante verbindet schon der Kai
    kai: false,
    mole: false,
    anleger: false,
    werft: false,
    hafenkran: false,
    leuchtturm: false,
    aqua: false,
  },
};
