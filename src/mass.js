// Größe der Karte. Steht beim Laden der Seite fest, eine Karte anderer Größe öffnet das Spiel darum einmal neu.
// Regel: Was früher fest „r Meter von der Mitte“ hieß, heißt jetzt r + MEHR. Bei STUFE 0 ist MEHR 0 und alles wie immer.
const lies = () => {
  try {
    const u = new URLSearchParams(location.search).get('gross');
    if (u !== null) return +u;
    return +(sessionStorage.getItem('winkelhag.gross') ?? localStorage.getItem('winkelhag.gross') ?? 0);
  } catch {
    return 0;
  }
};
const s = lies();
export const STUFE = s === 1 || s === 2 ? s : 0, // 0 normal, 1 groß, 2 riesig
  FACH = STUFE + 1, // so viel länger ist eine Seite
  SIZE = 144 * FACH, // Meter je Seite
  MEHR = SIZE / 2 - 72, // 0, 72 oder 144 m mehr Radius
  N = 288 * FACH + 1, // Höhenpunkte je Seite, Abstand immer 0,5 m
  PLAY = 60 + MEHR, // bis hier darf gebaut werden
  WEIT = 460 + 2 * MEHR, // Meter je Seite für Baumkronen und Küste, reicht bis in die Hügel
  FERN = 900 + 180 * STUFE, // Meter je Seite für das Gelände der Ferne
  BILD = STUFE ? 2048 : 1024; // Bildpunkte je Seite der Bodenmasken (Wege, Pflaster, Licht)
export const stufeVon = (n) => [289, 577, 865].findIndex((k) => k * k === n); // aus der Zahl der Höhen, -1: passt nicht
