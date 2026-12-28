// Karte als Link: alles steckt gepackt hinter dem # der Adresse. Kein Server sieht die Karte.
// Aufbau: #karte=1<Größe>.<gepackter Inhalt>. Darin: Länge des Textes, Text (JSON), dann die Höhen, erst alle unteren, dann alle oberen Bytes.
// Von den Höhen steht nur da, was jemand am Boden geändert hat. Den Rest rechnet grund in karten.js auf jedem Computer gleich aus.
// Ändert sich dort oder in base (terrain.js) etwas, braucht der Link eine neue Nummer, sonst liegen alte Karten schief
const VOR = '#karte=',
  FORM = /^#karte=1([0-2])\.([\w-]+)$/,
  SEITE = [289, 577, 865],
  VOLL = 24e6; // so viel darf ein Link entpackt höchstens sein
const durch = async (b, strom) => {
  const l = [],
    r = new Blob([b]).stream().pipeThrough(strom).getReader();
  let n = 0;
  for (let q; !(q = await r.read()).done; ) {
    l.push(q.value);
    if ((n += q.value.length) > VOLL) throw Error('Link zu groß');
  }
  return new Uint8Array(await new Blob(l).arrayBuffer());
};
const b64 = (b) => {
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s);
};
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const stufen = (g) => Int16Array.from(g, (v) => Math.round(v * 400)); // wie in der Ablage
// Eine Änderung D geht meist weiter wie nebenan: gemerkt wird nur, was davon abweicht
const nebenan = (D, i, N) => {
  const x = i % N;
  return (x ? D[i - 1] : 0) + (i >= N ? D[i - N] : 0) - (x && i >= N ? D[i - N - 1] : 0);
};
// Texte aus fremden Links landen auch in der Oberfläche. Echte Karten enthalten in ihren Dingen nur einfache Wörter
// oder, bei Angedocktem, einen Anschluss als JSON (an.q und an.a). Dann muss auch dessen Inhalt sauber sein
const gemerkt = (v) => {
  try {
    const o = JSON.parse(v);
    return !!o && typeof o === 'object' && sauber(o);
  } catch {
    return false;
  }
};
const sauber = (v) => (typeof v === 'string' ? !/[<>"'&`]/.test(v) || (/^[[{]/.test(v) && gemerkt(v)) : !v || typeof v !== 'object' || Object.entries(v).every(([k, w]) => sauber(k) && sauber(w)));
// Riesige Maße oder Mengen legten das Spiel bei jedem Start lahm, denn die Karte wird gesichert
const MASS = { x: 500, z: 500, w: 200, d: 200, r: 200, h: 200, s: 50 };
const passt = (l) => Array.isArray(l) && l.length < 20000 && l.every((o) => o && typeof o === 'object' && Object.entries(MASS).every(([k, m]) => o[k] == null || typeof o[k] !== 'number' || Math.abs(o[k]) <= m) && (!Array.isArray(o.pts) || (o.pts.length < 3000 && o.pts.every((p) => Array.isArray(p) && p.slice(0, 2).every((v) => Math.abs(v) <= 500)))));
export const istLink = (h) => h.startsWith(VOR);
export const groesse = (h) => +(FORM.exec(h)?.[1] ?? -1);
// d: Inhalt wie in der Ablage, i: Name, Ansicht, Kartencode. grund(seed): unberührter Boden der Karte in der Größe, die gerade offen ist
export async function alsLink(d, i, grund) {
  const H = new Int16Array(bytes(d.h).buffer),
    n = H.length,
    N = Math.sqrt(n),
    w = i.karte && i.karte.art !== 'dorf' ? i.karte.seed : null,
    B = stufen(grund(w)),
    D = H.map((v, k) => v - B[k]),
    text = new TextEncoder().encode(JSON.stringify({ name: i.name, view: i.view, karte: i.karte, w, items: d.items })),
    a = 4 + text.length,
    b = new Uint8Array(a + n * 2);
  if (B.length !== n) throw Error('andere Größe');
  new DataView(b.buffer).setUint32(0, text.length);
  b.set(text, 4);
  for (let k = 0; k < n; k++) {
    const r = ((D[k] - nebenan(D, k, N)) << 16) >> 16,
      z = (r << 1) ^ (r >> 31);
    b[a + k] = z;
    b[a + n + k] = z >> 8;
  }
  const p = b64(await durch(b, new CompressionStream('deflate-raw'))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${location.origin}${location.pathname}${VOR}1${SEITE.indexOf(N)}.${p}`;
}
// Gegenstück: { name, view, karte, items, h }. Wirft, wenn etwas nicht stimmt
export async function ausLink(h, grund) {
  const [, gr, p] = FORM.exec(h),
    N = SEITE[gr],
    n = N * N,
    b = await durch(bytes(p.replace(/-/g, '+').replace(/_/g, '/')), new DecompressionStream('deflate-raw')),
    a = 4 + new DataView(b.buffer).getUint32(0);
  if (b.length !== a + n * 2) throw Error('Link unvollständig');
  const d = JSON.parse(new TextDecoder().decode(b.subarray(4, a))),
    B = stufen(grund(Number.isFinite(d.w) ? d.w : null)),
    D = new Int16Array(n);
  if (B.length !== n) throw Error('andere Größe');
  if (!sauber(d.items) || !passt(d.items) || !sauber(d.karte)) throw Error('Link enthält Fremdes');
  for (let k = 0; k < n; k++) {
    const z = b[a + k] | (b[a + n + k] << 8);
    D[k] = ((z >>> 1) ^ -(z & 1)) + nebenan(D, k, N);
  }
  return { name: d.name, view: d.view, karte: d.karte, items: d.items, h: b64(new Uint8Array(D.map((v, k) => v + B[k]).buffer)) };
}
