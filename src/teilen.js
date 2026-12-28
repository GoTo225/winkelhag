import { urbild } from './urbild.js';
// Karte als Link: alles steckt gepackt hinter dem # der Adresse. Kein Server sieht die Karte.
// Aufbau: #karte=1<Größe>.<gepackter Inhalt>e. Darin: Prüfsumme, Länge des Textes, Text (JSON), dann der Boden.
// Stammt die Karte aus einem Kartencode, stehen nur die Unterschiede zu ihrem Urbild da (urbild.js), denn das entsteht überall gleich.
// Ändert sich, was ein Kartencode erzeugt, oder base (terrain.js), braucht der Link eine neue Nummer, sonst gehen alte nicht mehr auf
const VOR = '#karte=',
  FORM = /^#karte=1([0-2])\.([\w-]+)e$/, // das e: Messenger lassen - und _ am Ende eines Links weg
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
const summe = (b) => {
  let h = 2166136261;
  for (const v of b) h = Math.imul(h ^ v, 16777619);
  return h >>> 0;
};
// Daran zeigt sich, ob ein Urbild noch dasselbe ist. Auf Dezimeter, denn die letzten Stellen rechnet nicht jeder Browser gleich
const kennung = (l) => summe(new TextEncoder().encode(l.map((o) => [o.t, o.k, o.seed, ...(o.pts?.flat() ?? [o.x, o.z]).map((v) => Math.round(v * 10))]).join()));
// Dinge gegen das Urbild: n: die nächsten n sind gleich, -n: die nächsten n fehlen, [Änderungen]: am nächsten, sonst ein eigenes Ding.
// v: um so viel sind die Nummern verschoben, denn eine neue Karte zählt nach der vorigen weiter
const alsListe = (items, ur) => {
  const name = (o) => o.seed + o.t,
    nach = new Map(ur.map((o) => [name(o), o.id])),
    q = items.find((o) => nach.has(name(o))),
    v = q ? q.id - nach.get(name(q)) : 0,
    platz = new Map(ur.map((o, i) => [o.id + v, i])),
    l = [],
    zahl = (n) => (l.at(-1) * n > 0 ? (l[l.length - 1] += n) : l.push(n));
  let i = 0; // so weit im Urbild
  for (const o of items) {
    const k = platz.get(o.id),
      s = JSON.stringify(o),
      u = k >= i && { ...ur[k], id: o.id },
      neu = u && Object.fromEntries(Object.entries(o).filter(([a, w]) => JSON.stringify(w) !== JSON.stringify(u[a])));
    // Weggefallene Werte und andere Reihenfolgen kann eine Änderung nicht ausdrücken, dann steht das Ding ganz da
    if (!u || JSON.stringify({ ...u, ...neu }) !== s) {
      l.push(o);
      continue;
    }
    if (k > i) zahl(i - k);
    i = k + 1;
    if (Object.keys(neu).length) l.push([neu]);
    else zahl(1);
  }
  return { v, l, gleich: !!q };
};
const ausListe = ({ v, l }, ur) => {
  const r = [];
  let i = 0;
  const u = () => {
    if (i >= ur.length) throw Error('Link passt nicht');
    return { ...ur[i], id: ur[i++].id + v };
  };
  for (const e of l)
    if (typeof e !== 'number') r.push(Array.isArray(e) ? { ...u(), ...e[0] } : e);
    else if (e < 0) i -= e;
    else for (let n = 0; n < e; n++) r.push(u());
  return r;
};
// Boden: abwechselnd, wie viele Punkte so weitergehen wie nebenan und wie viele nicht. Danach, um wie viel sie abweichen
const alsBoden = (D, N) => {
  const lauf = [0],
    wert = [];
  D.forEach((v, k) => {
    const r = ((v - nebenan(D, k, N)) << 16) >> 16;
    if (!r === !(lauf.length % 2)) lauf.push(0);
    lauf[lauf.length - 1]++;
    if (r) wert.push((r << 1) ^ (r >> 31));
  });
  // Zahlen zu 7 Bit, das achte sagt, dass noch etwas kommt
  return [...lauf, ...wert].flatMap((z) => (z < 128 ? z : z < 16384 ? [z | 128, z >> 7] : [z | 128, (z >> 7) | 128, z >> 14]));
};
const ausBoden = (b, n, N) => {
  let a = 0;
  const zahl = () => {
      for (let z = 0, s = 0; ; s += 7) {
        if (a >= b.length || s > 21) throw Error('Link unvollständig');
        z |= (b[a] & 127) << s;
        if (b[a++] < 128) return z;
      }
    },
    lauf = [];
  for (let k = 0; k < n; k += lauf.at(-1)) lauf.push(zahl());
  const D = new Int16Array(n);
  let k = 0;
  lauf.forEach((m, i) => {
    for (const e = Math.min(n, k + m); k < e; k++) {
      const z = i % 2 ? zahl() : 0;
      D[k] = ((z >>> 1) ^ -(z & 1)) + nebenan(D, k, N);
    }
  });
  if (a !== b.length) throw Error('Link unvollständig');
  return D;
};
const rund = (v) => Object.fromEntries(Object.entries(v).map(([k, z]) => [k, typeof z === 'number' ? Math.round(z * 1000) / 1000 : z])); // nur für die Ansicht
// Ohne Kartencode bleibt das Dorf, mit dem jeder anfängt (boot in villages.js). Die Größe muss stimmen, sonst rechnet sich ein fremder Link tot
const quelle = (k, gr) => (!k ? { art: 'dorf', gr, seed: 7 } : k.gr === gr ? k : null);
// d: Inhalt wie in der Ablage, i: Name, Ansicht, Kartencode. roh: Boden der leeren Wiese in der Größe, die gerade offen ist
export async function alsLink(d, i, roh) {
  const H = new Int16Array(bytes(d.h).buffer),
    N = Math.sqrt(H.length),
    gr = SEITE.indexOf(N),
    k = quelle(i.karte, gr);
  // Ohne Urbild wird der Link nur länger
  let u = k && (await urbild(k).catch((e) => console.warn(e.message)));
  const l = alsListe(d.items, u?.items ?? []);
  if (!l.gleich && !i.karte) u = null;
  const B = stufen(u?.G ?? roh);
  if (B.length !== H.length) throw Error('andere Größe');
  const text = new TextEncoder().encode(JSON.stringify({ name: i.name, view: i.view && rund(i.view), karte: i.karte, u: u ? kennung(u.items) : undefined, v: l.v, l: l.l })),
    boden = alsBoden(H.map((v, k) => v - B[k]), N),
    b = new Uint8Array(8 + text.length + boden.length),
    s = new DataView(b.buffer);
  b.set(text, 8);
  b.set(boden, 8 + text.length);
  s.setUint32(4, text.length);
  s.setUint32(0, summe(b.subarray(4)));
  const p = b64(await durch(b, new CompressionStream('deflate-raw'))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${location.origin}${location.pathname}${VOR}1${gr}.${p}e`;
}
// Gegenstück: { name, view, karte, items, h }. Wirft, wenn etwas nicht stimmt
export async function ausLink(h, roh) {
  const [, gr, p] = FORM.exec(h),
    N = SEITE[gr],
    b = await durch(bytes(p.replace(/-/g, '+').replace(/_/g, '/')), new DecompressionStream('deflate-raw')),
    s = new DataView(b.buffer);
  if (s.getUint32(0) !== summe(b.subarray(4))) throw Error('Link unvollständig');
  const a = 8 + s.getUint32(4),
    d = JSON.parse(new TextDecoder().decode(b.subarray(8, a)));
  if (!Array.isArray(d.l) || !Number.isInteger(d.v) || !sauber(d.l) || !sauber(d.karte)) throw Error('Link enthält Fremdes');
  const k = d.u !== undefined && quelle(d.karte, +gr),
    u = k && (await urbild(k));
  if (u ? kennung(u.items) !== d.u : k === null) throw Error('Kartencode ergibt etwas anderes');
  const items = ausListe(d, u ? u.items : []),
    B = stufen(u ? u.G : roh);
  if (!passt(items)) throw Error('Link enthält Fremdes');
  if (B.length !== N * N) throw Error('andere Größe');
  return { name: d.name, view: d.view, karte: d.karte, items, h: b64(new Uint8Array(ausBoden(b.subarray(a), N * N, N).map((v, k) => v + B[k]).buffer)) };
}
