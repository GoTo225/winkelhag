// Sprache der Oberfläche. Deutsch ist die Quelle und zugleich der Schlüssel, en.js das Wörterbuch.
// Übersetzt wird erst beim Anzeigen: hint, ask, chips, Leisten, Griffe und Maße. Logik und Speicherdaten bleiben deutsch.
// Gewählt wird die Sprache ganz vorn in index.html. ?sprachtest in der Adresse meldet, was im Wörterbuch fehlt.
import { WORTE } from './en.js';
export const EN = document.documentElement.lang === 'en',
  LOKAL = !EN ? 'de-DE' : /^en\b/i.test(navigator.language) ? navigator.language : 'en-US'; // für Datum, Uhrzeit, Zahlen
const test = new URLSearchParams(location.search).has('sprachtest'),
  schon = new Set(), // was hier herauskam, geht unverändert durch (hint(txt(...)))
  fehlt = new Set();
if (test) window.__sprache = { schon, fehlt };
const melde = (s) => {
  if (!test || fehlt.has(s) || schon.has(s) || !/[a-zäöüß]/i.test(s)) return;
  fehlt.add(s);
  console.warn('Ohne Übersetzung:', s);
};
// p füllt {name} in Sätzen. wo: Zusammenhang für Wörter mit mehreren Bedeutungen, Schlüssel „wo: Wort“
export const txt = (s, p, wo) => {
  if (!s) return s;
  let r = s;
  if (EN) {
    r = (wo ? WORTE[`${wo}: ${s}`] : null) ?? WORTE[s];
    if (r === undefined) melde((r = s));
  }
  if (p) r = r.replace(/\{(\w+)\}/g, (m, k) => p[k] ?? m);
  if (test) schon.add(r);
  return r;
};
// Maße neben der Maus: jedes Stück zwischen Kommas ist ein eigener Eintrag, Zahlen stehen darin als #
const zahl = (z) => (+(z.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(z) ? z.replace(/\./g, '').replace(',', '.') : z)).toLocaleString(LOKAL, { maximumFractionDigits: 2 });
export const masse = (s) => {
  if (!EN || !s) return s;
  const r = s
    .split(/(, | · )/)
    .map((q, i) => {
      if (i % 2 || WORTE[q]) return i % 2 ? q : txt(q);
      const z = [];
      return txt(q.replace(/\d+(?:[.,]\d+)*/g, (m) => (z.push(zahl(m)), '#'))).replace(/#/g, () => z.shift());
    })
    .join('');
  if (test) schon.add(r);
  return r;
};
// Uhrzeit im Dorf aus Minuten seit Mitternacht
const uhrEN = EN && new Intl.DateTimeFormat(LOKAL, { hour: 'numeric', minute: '2-digit' });
export const uhr = (m) => (EN ? uhrEN.format(new Date(2000, 0, 1, 0, m)) : `${(m / 60) | 0}:${String(m % 60).padStart(2, '0')}`);
// Andere Sprache wählen. Danach lädt das Spiel neu
export const wechsleSprache = () => {
  const u = new URL(location.href),
    l = EN ? 'de' : 'en';
  u.searchParams.delete('lang');
  try {
    sessionStorage.removeItem('winkelhag.sprache');
    localStorage.setItem('winkelhag.sprache', JSON.stringify(l));
  } catch {
    u.searchParams.set('lang', l);
  }
  history.replaceState(null, '', u);
  location.reload();
};
// Feste Beschriftungen aus index.html, einmal beim Start
if (EN) for (const e of document.querySelectorAll('[aria-label], [title]')) for (const a of ['aria-label', 'title']) if (e.hasAttribute(a)) e.setAttribute(a, txt(e.getAttribute(a)));
