// Randloses Vollbild. Die Wahl wird gemerkt. Browser erlauben es erst nach einem Klick oder Tastendruck,
// darum geht es beim Start mit der ersten Eingabe wieder an.
export function vollbild({ E, hint, merken, zeig }) {
  const el = document.documentElement;
  let weg = false; // Seite wird gerade neu geladen oder geschlossen
  const an = async () => {
    if (document.fullscreenElement) return true;
    try {
      await el.requestFullscreen({ navigationUI: 'hide' });
    } catch {
      return false;
    }
    // Esc soll im Spiel nur das Werkzeug weglegen. Lange halten beendet das Vollbild trotzdem
    await navigator.keyboard?.lock?.(['Escape']).catch(() => {});
    return true;
  };
  const wechsel = async () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (!(await an())) hint('Vollbild geht hier nicht.');
  };
  addEventListener('beforeunload', () => (weg = true));
  addEventListener('pagehide', () => (weg = true));
  addEventListener('pageshow', () => (weg = false));
  document.addEventListener('fullscreenchange', () => {
    if (weg) return;
    E.voll = !!document.fullscreenElement;
    if (!E.voll) navigator.keyboard?.unlock?.();
    zeig(E.voll);
    merken();
  });
  addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'F11' && !(e.key === 'Enter' && e.altKey)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) wechsel();
    },
    true,
  );
  if (E.voll) {
    const los = (e) => {
      // Esc zählt für den Browser nicht als Eingabe, F11 schaltet selbst
      if (['Escape', 'F11', 'F5', 'Alt'].includes(e.key) || e.altKey || e.target.closest?.('#b-voll')) return;
      if (!navigator.userActivation || navigator.userActivation.isActive) {
        ['pointerdown', 'pointerup', 'keydown'].forEach((k) => removeEventListener(k, los, true));
        an();
      }
    };
    ['pointerdown', 'pointerup', 'keydown'].forEach((k) => addEventListener(k, los, true));
  }
  return { wechsel };
}
