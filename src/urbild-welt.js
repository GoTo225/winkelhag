// Nebenfaden zu urbild.js: erzeugt eine Karte ohne Bild und schickt { items, G }
self.document = { documentElement: { lang: 'de' }, querySelectorAll: () => [] };
self.matchMedia = () => ({ matches: false });
const auftrag = new Promise((r) => (onmessage = (e) => r(e.data)));
try {
  // Zuerst alle Bauwerke: sie tragen ihre Maße ein, und danach richtet sich das Zufallsdorf
  await import('./world.js');
  const [{ Terrain }, { N, SIZE }, { anlegen }, { village }] = await Promise.all(['terrain', 'mass', 'karten', 'gen'].map((n) => import(`./${n}.js`))),
    karte = await auftrag,
    feld = () => new Float32Array(N * N),
    // Gelände ohne Bild: gezeichnet wird nichts, die Ferne spielt keine Rolle
    T = Object.assign(Object.create(Terrain.prototype), { H: feld(), G: feld(), Z: feld(), Y: feld(), grid: { N, S: SIZE / (N - 1), SIZE }, feats: new Map(), mv: null, update() {}, distant() {} }),
    W = {
      T,
      items: [],
      add(o) {
        o.id = this.items.length + 1;
        this.items.push(o);
        return o;
      },
    };
  T.reset();
  if (karte.art === 'dorf') village(W, karte.seed);
  else anlegen(W, karte);
  // ls (Farben der Häuser, stamp in join.js) fehlt mit Absicht: es darf sich ändern und steht darum im Link
  postMessage({ items: W.items, G: T.G });
} catch (e) {
  postMessage({ fehler: String(e?.message || e) });
}
