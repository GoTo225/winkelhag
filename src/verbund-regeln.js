// Welche Bauten sich wie verbinden. Neue Arten tragen ihre Regel im eigenen Bereich ein, siehe verbund.js
import { baumRegel } from './verbund-baum.js';
import { leben } from './verbund-leben.js';
export const VERBUENDE = {
  life: leben,
  verbund: {
    baumhaus: baumRegel,
  },
};
