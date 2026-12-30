// Eigene Umbauten: welche Bauart welche Karte hat. Eintrag: { k: Schlüssel im Spielstand, bleibt für immer, name, arten: [[Name, Baustein, Werte]],
// sonst: Baustein für Häuser, an denen der eigentliche keinen Platz findet, seite: Seite wählbar, kopf: ersetzt den oberen Abschluss, oben(it, Tast): Höhe über dem Boden, an(Teil), max: für Ganze aus Teilen,
// alt: wird nicht mehr angeboten, steht aber in alten Karten weiter, wenn(it): nur dafür wird er angeboten }
import * as W from './umbau-art-wand.js';
import * as D from './umbau-art-dach.js';
import { hof, ring, floss, torwache } from './umbau-art-hof.js';
// Einer mit nur einer Ausführung oder mit mehreren
const u = (k, name, fn, o = {}, x = {}) => ({ k, name, arten: Array.isArray(o) ? o.map(([n, q]) => [n, fn, q]) : [['', fn, o]], seite: 1, ...x }),
  d = (k, name, fn, o, x) => u(k, name, fn, o, { seite: 0, ...x });
// Höhe der Traufe eines runden Turms: dort wird er schlagartig breiter oder schmaler
const traufe = (it, T) => {
    const H = T.oben - T.F.y,
      q = (y) => T.rund(y, 0, 0, 10).mitte;
    let b = q(H * 0.3);
    for (let y = H * 0.38; y < H * 0.95; y += 0.12) {
      const v = q(y);
      if (v > b + 0.2 && q(y + 0.14) > b + 0.12) return y - 0.02;
      if (v < b - 0.28) return y - 0.1;
      b += (v - b) * 0.2;
    }
    return undefined;
  },
  turm = (it) => it.h * 2.6,
  licht = (it) => it.h * 2.1 + 1.25,
  // Auf halber Höhe, so weit unter der Traufe, dass ein Dach darunter passt
  halb = (f, v) => (it, T) => {
    const y = f(it, T);
    return y === undefined ? undefined : y * v;
  },
  anteil = (v) => (it, T) => (T.oben - T.F.y) * v,
  kopf = (oben, l, name = 'Turmhelm') => d('helm', name, D.helm, l, { kopf: 1, oben }),
  T = (...a) => (p) => a.includes(p.t),
  K = (t, ...k) => (p) => p.t === t && k.includes(p.k),
  K1 = (...k) => (it) => k.includes(it.k);
export const LISTE = {
  // ---------- Wohnen ----------
  house: [
    u('giebel', 'Schaugiebel', W.giebelhaus, [['Treppengiebel', { art: 'treppe' }], ['Geschwungen', { art: 'volute' }], ['Fachwerk', { art: 'fach', w: 1.6 }]]),
    u('galerie', 'Holzgalerie', W.galerie, [['Mit Blumen', { art: 0 }], ['Kreuze', { art: 1 }], ['Mit Wäsche', { art: 0, wasche: 1 }]]),
    u('tuermchen', 'Ecktürmchen', W.ecktuermchen, [['Spitz', {}], ['Zwiebel', { helm: 'zwiebel' }]]),
    u('kueche', 'Sommerküche', W.anbau, [['Mit Tisch', { was: 'tische', rauch: 1 }], ['Mit Werkbank', { was: 'werkbank' }]]),
    d('altan', 'Dachterrasse', D.terrasse, [['Mit Garten', { was: 'blumen' }], ['Mit Sonnensegel', { was: 'buecher', zelt: 1 }]]),
  ],
  barn: [
    u('kran', 'Heukran', W.kran, { last: 'heu', hoch: 4.6 }),
    u('remise', 'Offene Remise', W.anbau, [['Mit Heu', { was: 'heu', art: 'erde', b: 4.6 }], ['Mit Pferd', { was: 'pferd', art: 'erde', b: 4.6 }]]),
    d('luke', 'Heugaube', D.windengaube, { last: 'heu' }),
    u('tenne', 'Dreschplatz', hof, { was: 'mehl', art: 'bohlen', b: 4.6 }),
  ],
  inn: [
    u('laube', 'Biergarten unter Hopfen', W.weinlaube, [['Hopfen', { art: 'hopfen', b: 6, t: 3.2 }], ['Wein', { art: 'wein', b: 6, t: 3.2 }]]),
    u('tanz', 'Tanzboden', hof, { was: 'tanz', art: 'bohlen', b: 5, t: 4.4, rand: 1 }),
    u('fass', 'Stube im Riesenfass', W.fasshaus),
    u('galerie', 'Gästegalerie', W.galerie, [['Kreuze', { art: 1, b: 6 }], ['Mit Wäsche', { art: 0, b: 6, wasche: 1 }]]),
    d('krug', 'Goldener Krug', D.firstzeichen, { zeichen: 'krug' }),
  ],
  // ---------- Kirche und Kloster ----------
  church: [
    u('rosette', 'Rosettenfenster', W.rosette, { R: 1.7 }),
    d('streben', 'Strebebögen', W.strebebogen, [['Hoch', { hoch: 4.9 }], ['Breit', { hoch: 4.4, t: 2.7 }]]),
    u('kreuzgang', 'Kreuzgang', W.kreuzgang, { b: 8 }),
    u('apsis', 'Kapellenkranz', W.apsis, { R: 2 }),
    d('reiter', 'Dachreiter', D.dachreiter, [['Spitz', { T: 1.35, helm: 'spitz' }], ['Zwiebel', { T: 1.35, helm: 'zwiebel' }], ['Laterne', { T: 1.4, helm: 'welsch' }]]),
  ],
  abbey: [
    u('kreuzgang', 'Äußerer Kreuzgang', W.kreuzgang, { b: 7.5 }),
    u('kraeuter', 'Klostergarten', hof, { was: 'kraeuter', b: 5, t: 3.4, rand: 2 }),
    u('rosette', 'Rosettenfenster', W.rosette, { R: 1.4 }),
    u('scrip', 'Schreibstube', W.erker, { zeichen: 'buch' }),
    d('reiter', 'Glockentürmchen', D.dachreiter, [['Spitz', { T: 1.25, helm: 'spitz' }], ['Zwiebel', { T: 1.25, helm: 'zwiebel' }]]),
  ],
  kapelle: [
    u('apsis', 'Altarraum', W.apsis, { R: 1.35, h: 2.6 }),
    u('kerzen', 'Kerzenlaube', W.anbau, { was: 'kerzen', b: 2.6, t: 2, h: 2.4 }),
    u('rosette', 'Rosettenfenster', W.rosette, { R: 0.95 }),
  ],
  rundkap: [
    u('apsis', 'Chorkapelle', W.apsis, { R: 1.25, h: 2.5 }),
    kopf(traufe, [['Sternenkuppel', { art: 'kuppelgold' }], ['Zwiebel', { art: 'zwiebel' }], ['Laterne', { art: 'laterne' }]], 'Neue Kuppel'),
    d('saeulen', 'Laternenkranz', ring, { was: 'laternen', mehr: 1 }),
  ],
  stabkirche: [
    u('laufgang', 'Laubengang', W.weinlaube, { art: 'rosen', was: 'kerzen', b: 3.6, t: 2.2 }),
    u('treppe', 'Glockenstiege', W.treppenturm, { R: 0.9 }),
    u('runen', 'Runensteine', hof, { was: 'steine', art: 'erde', b: 3.6, t: 2.8 }),
  ],
  friedhof: [
    d('hecke', 'Rosenhecke', ring, { was: 'rosen', mehr: 0.5 }),
    d('lichter', 'Lichterkranz', ring, { was: 'laternen', mehr: 0.6 }),
    u('engel', 'Andachtsstätte', hof, { was: 'schrein', b: 3, t: 2.6 }),
  ],
  steinkreis: [
    d('ring', 'Äußerer Ring', ring, { was: 'steine', mehr: 1.2 }),
    d('beete', 'Heilige Blüten', ring, { was: 'beet', mehr: 0.9 }),
    d('lichter', 'Mittsommerlichter', ring, { was: 'laternen', mehr: 1.3 }),
  ],
  einsiedel: [
    u('garten', 'Kräutergarten', hof, { was: 'kraeuter', art: 'erde', b: 3.8, t: 2.6 }),
    u('schrein', 'Waldschrein', hof, { was: 'schrein', b: 3, t: 2.6 }),
    u('bienen', 'Bienenstand', W.anbau, { was: 'bienen', b: 3, t: 2, h: 2.3, art: 'erde' }),
  ],
  // ---------- Türme und Mauern ----------
  keep: [
    d('hurde', 'Hurden', W.hurde, [['Bretter', { hoch: 0.72 }], ['Offen', { hoch: 0.72, art: 1 }]]),
    u('bruecke', 'Zugbrücke', W.zugbruecke),
    u('tuermchen', 'Erkertürmchen', W.ecktuermchen, [['Zinnen', { helm: 'zinnen', n: 4, hoch: 5.6, R: 0.85 }], ['Spitz', { helm: 'kegel', n: 4, hoch: 5.6, R: 0.85 }]]),
    u('hof', 'Waffenhof', hof, { was: 'ritter', art: 'erde', b: 4.4 }),
    u('treppe', 'Wendeltreppe', W.treppenturm, { R: 1.15 }),
  ],
  tower: [
    kopf(turm, [['Zwiebel', { art: 'zwiebel' }], ['Laterne', { art: 'laterne' }], ['Vier Türmchen', { art: 'krone' }], ['Garten', { art: 'garten' }], ['Leuchtfeuer', { art: 'feuer' }]]),
    d('hurde', 'Hurden', W.hurde, [['Mit Dach', {}], ['Offen', { dach: 0, art: 1 }]], { oben: halb(turm, 0.7) }),
    u('bruecke', 'Zugbrücke', W.zugbruecke, { b: 2.7 }),
    d('wendel', 'Außentreppe rundum', W.wendel, { was: 'treppe', runden: 0.95 }, { oben: halb(turm, 0.56) }),
    u('steg', 'Hängebrücke', W.haengebruecke, {}, { oben: halb(turm, 0.5) }),
  ],
  ruin: [
    u('dach', 'Notdach', W.anbau, [['Mit Lager', { was: 'waren', art: 'bohlen' }], ['Mit Schlafplatz', { was: 'schlafen', art: 'bohlen' }]]),
    u('wein', 'Rosenlaube', W.weinlaube, { art: 'rosen', was: 'buecher', b: 3.4, t: 2.4 }),
    u('bau', 'Steinmetzhof', hof, { was: 'steine', art: 'erde' }),
  ],
  wall: [
    u('kanzel', 'Wachplatz', hof, { was: 'wache', b: 3, t: 2.2 }, { wenn: (it) => !['zaun', 'hecke'].includes(it.kind) }),
    u('laube', 'Rosenlaube', W.weinlaube, { art: 'rosen', was: 'buecher', b: 3.2, t: 2 }),
    u('beet', 'Mauergarten', hof, { was: 'gemuese', art: 'erde', b: 4, t: 1.9 }),
  ],
  fort: [
    d('hurde', 'Hurden an den Türmen', W.hurde, [['Mit Dach', { hoch: 0.62 }], ['Offen', { hoch: 0.62, dach: 0, art: 1 }]], { an: T('fortt'), max: 4 }),
    kopf(traufe, [['Zwiebel', { art: 'zwiebel' }], ['Vier Türmchen', { art: 'krone' }], ['Garten', { art: 'garten' }], ['Leuchtfeuer', { art: 'feuer' }]], 'Turmhelme'),
    d('bruecke', 'Zugbrücke am Tor', W.torzug, {}, { an: T('fortg'), max: 1 }),
    d('wache', 'Wachplatz am Tor', torwache, {}, { an: T('fortg'), max: 1 }),
  ],
  fest: [
    kopf(traufe, [['Zwiebel', { art: 'zwiebel' }], ['Vier Türmchen', { art: 'krone' }], ['Leuchtfeuer', { art: 'feuer' }]], 'Turmhelme'),
    d('gatter', 'Fallgatter mit Wache', (z) => torwache(z) && W.fallgatter(z), {}, { an: T('fortg'), max: 1 }),
    u('tuermchen', 'Türmchen am Palas', W.ecktuermchen, { helm: 'kegel', n: 4, hoch: 5.6, R: 0.85 }, { an: T('keep') }),
    u('hof', 'Turnierübung im Hof', hof, { was: 'ritter', art: 'erde', b: 3.8, t: 3 }, { an: T('keep') }),
  ],
  schloss: [
    kopf(traufe, [['Zwiebel', { art: 'zwiebel' }], ['Laterne', { art: 'laterne' }], ['Sternenkuppel', { art: 'kuppelgold' }]], 'Turmhelme'),
    u('altan', 'Schlossterrasse', W.portikus, { b: 4.4, h: 3.2, zeichen: 'krone' }, { an: T('schlossf'), max: 1 }),
    u('garten', 'Rosengarten', hof, { was: 'blumen', b: 5, t: 2.6, rand: 2 }, { an: T('schlossf'), max: 2 }),
    d('krone', 'Krone auf dem Dach', D.firstzeichen, { zeichen: 'krone' }, { an: T('schlossf'), max: 1 }),
  ],
  terr: [
    u('laube', 'Laube an der Mauer', W.weinlaube, [['Rosen', { art: 'rosen', was: 'buecher', b: 3.6, t: 2.2 }], ['Wein', { art: 'wein', was: 'tische', b: 3.6, t: 2.4 }]], { an: T('festm'), max: 2 }),
    u('becken', 'Wasserbecken', hof, { was: 'wasserbecken', b: 3.6, t: 2 }, { an: T('festm'), max: 1 }),
    u('beete', 'Hangbeete', hof, { was: 'gemuese', art: 'erde', b: 4, t: 1.8 }, { an: T('festm'), max: 3 }),
  ],
  moat: [
    u('platz', 'Angelplatz', hof, { was: 'fische', art: 'bohlen', b: 2.8, t: 2 }, { an: T('festk'), max: 3 }),
    u('blumen', 'Blühendes Ufer', hof, { was: 'blumen', art: 'erde', b: 3.4, t: 1.6 }, { an: T('festk'), max: 6 }),
  ],
  wacht: [
    d('steg', 'Hängebrücke zum Ausguck', W.haengebruecke, {}, { oben: anteil(0.42) }),
    u('lager', 'Wachlager', hof, { was: 'wache', art: 'erde', b: 3, t: 2.3 }),
    u('ziel', 'Schießstand', hof, { was: 'schuetzen', art: 'erde', b: 3.4, t: 3 }),
  ],
  zoll: [
    u('stube', 'Zollstube', W.anbau, { was: 'zoll', b: 3.6, t: 2.4, schild: 'waage' }),
    u('lager', 'Pfandlager', hof, { was: 'waren', b: 3.8, t: 2.6, rand: 1 }),
    u('tuermchen', 'Ecktürmchen', W.ecktuermchen, { n: 2, hoch: 3.2 }),
  ],
  // ---------- Stadt ----------
  market: [
    u('staende', 'Budengasse', hof, { was: 'markt', b: 6, t: 2.8 }),
    u('tanz', 'Festboden', hof, { was: 'tanz', art: 'bohlen', b: 4.6, t: 4 }),
    d('uhr', 'Markttürmchen', D.dachreiter, [['Mit Uhr', { T: 1.5, uhr: 1, h: 2, helm: 'welsch' }], ['Mit Glocke', { T: 1.35, helm: 'zelt' }]]),
    u('laube', 'Weinausschank', W.anbau, { was: 'faesser', b: 3.8, schild: 'krug' }),
  ],
  rathaus: [
    u('treppe', 'Freitreppe mit Laube', W.hochlaube, [['Maßwerk', { art: 2 }], ['Docken', { art: 0 }], ['Eisen', { art: 1 }]]),
    u('spiel', 'Glockenspiel', W.glockenspiel),
    u('giebel', 'Prunkgiebel', W.giebelhaus, [['Geschwungen', { art: 'volute', w: 2, uhr: 0 }], ['Treppen', { art: 'treppe', w: 2 }]], { sonst: [D.dachreiter, { T: 1.4, helm: 'welsch' }] }),
    u('tuermchen', 'Ratstürmchen', W.ecktuermchen, [['Zwiebel', { helm: 'zwiebel', hoch: 4 }], ['Spitz', { hoch: 4 }]]),
    d('waage', 'Goldene Waage', D.firstzeichen, { zeichen: 'waage' }),
  ],
  zunfthaus: [
    u('erker', 'Zunfterker', W.erker, [['Schere', { zeichen: 'schere', b: 2.2 }], ['Hammer', { zeichen: 'hammer', b: 2.2 }], ['Stiefel', { zeichen: 'stiefel', b: 2.2 }], ['Fisch', { zeichen: 'fisch', b: 2.2 }]]),
    u('laden', 'Meisterladen', W.schaufenster, [['Tuch', { ware: 'tuch', schild: 'schere' }], ['Gold', { ware: 'gold', schild: 'krone' }]]),
    u('kran', 'Speicherkran', W.kran, { last: 'kiste' }),
    d('altan', 'Dachgarten der Zunft', D.terrasse, { was: 'blumen' }),
  ],
  uhrturm: [
    u('spiel', 'Figurenlauf', W.glockenspiel, { b: 2.3 }),
    u('treppe', 'Türmerstiege', W.treppenturm, { R: 1, mehr: 0.6 }),
    d('hurde', 'Türmergang', W.hurde, { art: 0, tief: 0.85, dach: 1, hoch: 0.46 }),
  ],
  badehaus: [
    u('wannen', 'Zuber im Freien', hof, { was: 'wannen', art: 'bohlen', b: 5, t: 3, rand: 1 }),
    d('dunst', 'Dampfhaube', D.dunsthaube, { L: 2.8 }),
    u('becken', 'Kaltbecken', hof, { was: 'wasserbecken', b: 4, t: 2.8 }),
    u('saeulen', 'Säulenvorhalle', W.portikus, { zeichen: 'zuber' }),
  ],
  kornhaus: [
    u('kran', 'Kornkran', W.kran, { last: 'sack', hoch: 5.6 }),
    d('luke', 'Windengaube', D.windengaube, { last: 'sack' }, { sonst: [W.kran, { last: 'sack', hoch: 4 }] }),
    u('rampe', 'Wiegeplatz', W.anbau, { was: 'mehl', b: 4.6, schild: 'aehre' }),
    d('aehre', 'Goldene Ähre', D.firstzeichen, { zeichen: 'aehre' }),
  ],
  schule: [
    u('hof', 'Unterricht im Freien', hof, { was: 'schule', b: 4.4, t: 3.4 }),
    d('glocke', 'Schulglocke', D.dachreiter, { T: 1.2, h: 1.9, helm: 'zelt', stein: 0 }),
    u('buch', 'Lesestube', W.erker, { zeichen: 'buch' }),
    d('stern', 'Sterngucker', D.terrasse, { was: 'fernrohr' }),
  ],
  baecker: [
    u('ofen', 'Backofen im Hof', W.ofen, { R: 1.3 }),
    u('erker', 'Brezelerker', W.erker, { zeichen: 'brezel' }),
    u('laden', 'Offenes Schaufenster', W.schaufenster, { ware: 'brote', schild: 'brezel' }),
    u('stube', 'Frühstückslaube', W.weinlaube, { art: 'rosen', b: 3.8, t: 2.4 }),
    d('brezel', 'Riesenbrezel', D.firstzeichen, { zeichen: 'brezel', s: 3.6 }),
  ],
  brauer: [
    u('kessel', 'Kupferkessel', W.kesselhaus, [['Einer', {}], ['Zwei', { n: 2, R: 0.85 }]]),
    u('fass', 'Schankfass', W.fasshaus, { R: 1.6 }),
    u('lager', 'Fasslager', W.anbau, { was: 'faesser', b: 4.8, schild: 'krug' }),
    d('dunst', 'Sudhaube', D.dunsthaube, { L: 2.6, n: 2 }, { sonst: [W.schlot, { mehr: 2 }] }),
    u('hopfen', 'Hopfenlaube', W.weinlaube, { art: 'hopfen', b: 4.6 }),
  ],
  glashuette: [
    u('ofen', 'Glasofen im Freien', W.ofen, { R: 1.35, ware: 'glas' }),
    u('markt', 'Glasmarkt', hof, { was: 'markt', b: 5.4, t: 2.8 }),
    d('lichter', 'Laternenkranz', ring, { was: 'laternen', mehr: 1 }),
    u('tisch', 'Schleiftische', W.anbau, { was: 'glas', b: 4.4 }),
  ],
  seiler: [
    u('kran', 'Seilwinde', W.kran, { last: 'kiste', hoch: 4.2, haus: 0 }),
    u('bahn', 'Färbergestell', hof, { was: 'tuch', art: 'erde', b: 4.8, t: 2.6 }, { alt: 1 }),
    u('netze', 'Netzwerkstatt', W.anbau, { was: 'netze', b: 4.4 }),
  ],
  giesser: [
    u('ofen', 'Schmelzofen', W.anbau, { was: 'esse', b: 4.8, rauch: 1 }),
    d('spiel', 'Probeglocken', D.dachreiter, { T: 1.6, h: 2.2, helm: 'zelt', stein: 0, glocken: 4 }),
    u('erz', 'Erzlager', hof, { was: 'erz', art: 'erde', b: 4.4, t: 3 }),
    u('schlot', 'Hoher Schlot', W.schlot, { b: 1.6, mehr: 3, feuer: 1 }),
  ],
  muenze: [
    u('praegung', 'Prägestätte', W.anbau, { was: 'muenzen', b: 4.2, schild: 'krone', zu: 1 }),
    u('laden', 'Wechselstube', W.schaufenster, { ware: 'gold', schild: 'waage' }),
    u('tuermchen', 'Wachtürmchen', W.ecktuermchen, { helm: 'zinnen', n: 4, hoch: 3.6 }, { sonst: [W.treppenturm, { R: 0.95 }] }),
    d('krone', 'Goldene Krone', D.firstzeichen, { zeichen: 'krone' }),
  ],
  apotheke: [
    u('garten', 'Heilkräutergarten', hof, { was: 'kraeuter', b: 4.8, t: 3.2, rand: 2 }),
    u('laden', 'Tränkefenster', W.schaufenster, { ware: 'glas', schild: 'schluessel' }),
    d('glas', 'Gewächshaus im Dach', D.glasdach, { was: 'blumen' }),
    u('erker', 'Mixstube', W.erker, { zeichen: 'flasche', rund: 1 }),
  ],
  bibliothek: [
    u('erker', 'Leseerker', W.erker, { zeichen: 'buch', b: 2.4, rund: 1 }),
    u('laube', 'Lesegarten', W.weinlaube, { art: 'rosen', was: 'buecher', b: 4.2 }),
    d('stern', 'Sternenaltan', D.terrasse, { was: 'himmel' }, { sonst: [hof, { was: 'himmel', b: 3, t: 2.8 }] }),
    u('laden', 'Bücherfenster', W.schaufenster, { ware: 'buecher', schild: 'buch' }),
    u('saeulen', 'Säulenvorhalle', W.portikus, { zeichen: 'buch' }),
  ],
  sternwarte: [
    kopf(anteil(0.66), [['Offene Kuppel', { art: 'stern' }], ['Sternenkuppel', { art: 'kuppelgold' }]], 'Neue Kuppel'),
    u('hof', 'Himmelsringe', hof, { was: 'himmel', b: 3.4, t: 3 }),
    u('fern', 'Fernrohrplatz', hof, { was: 'fernrohr', b: 3.4, t: 3, rand: 2 }),
  ],
  alchemie: [
    u('labor', 'Hexenküche im Freien', W.anbau, { was: 'glas', b: 3.4, t: 2.4 }),
    u('kessel', 'Brodelnder Kessel', W.kesselhaus, { R: 0.8 }),
    d('wendel', 'Schwindeltreppe', W.wendel, { was: 'treppe', runden: 0.8 }, { oben: anteil(0.3) }),
    u('ringe', 'Himmelsringe', hof, { was: 'himmel', b: 3, t: 2.8 }),
  ],
  spital: [
    u('garten', 'Heilgarten', hof, { was: 'kraeuter', b: 5, t: 3.2, rand: 1 }),
    u('gang', 'Wandelgang', W.kreuzgang, { b: 7, garten: 0 }),
    u('betten', 'Luftkurhalle', W.anbau, { was: 'schlafen', b: 4.8, art: 'bohlen' }),
    d('glocke', 'Spitalglocke', D.dachreiter, { T: 1.3, helm: 'zwiebel' }),
  ],
  theater: [
    u('buehne', 'Wanderbühne', hof, { was: 'buehne', art: 'bohlen', b: 5, t: 3.4 }),
    u('gaukler', 'Gauklerplatz', hof, { was: 'gaukler', b: 4, t: 3 }),
    d('krone', 'Goldener Stern', D.firstzeichen, { zeichen: 'stern' }),
    u('loge', 'Fürstenloge', W.erker, { zeichen: 'krone', b: 2.4, hoch: 1, mat: 'holz' }),
  ],
  // ---------- Handwerk ----------
  smithy: [
    u('esse', 'Offene Esse', W.anbau, { was: 'esse', b: 4.6, rauch: 1, schild: 'hammer' }),
    u('platz', 'Großer Ambossplatz', hof, { was: 'amboss', b: 4.8, t: 3.6 }),
    u('schlot', 'Feuerschlot', W.schlot, { b: 1.5, mehr: 2, feuer: 1 }),
    u('waffen', 'Waffenprobe', hof, { was: 'ritter', art: 'erde', b: 4.2, t: 3.2 }, { alt: 1 }),
  ],
  mill: [
    { k: 'fluegel', name: 'Flügel', seite: 0, bild: 'fluegel', arten: [['Gitter', fluegel, 'gitter'], ['Dreieckssegel', fluegel, 'dreieck'], ['Lamellen', fluegel, 'lamellen'], ['Sechs Flügel', fluegel, 'sechs']] },
    d('umgang', 'Müllergang', gang, [['Docken', { dach: 0, art: 0, tief: 1.15 }], ['Kreuze', { dach: 0, art: 1, tief: 1.15 }]], { oben: (it) => (it.h * 2.5 + 1) * 0.42 }),
    u('kammer', 'Mehlkammer', flugfrei(W.anbau), { was: 'mehl', b: 3.4, t: 2.4, schild: 'aehre' }),
    u('kran', 'Sackkran', flugfrei(W.kran), { last: 'sack', hoch: 4.4, haus: 0, l: 1.6 }),
  ],
  wmuehle: [
    u('rad', 'Zweites Wasserrad', W.wasserrad, [['Groß', {}], ['Klein', { R: 1.25 }]]),
    u('kammer', 'Mehllager', W.anbau, { was: 'mehl', b: 4.2, schild: 'aehre' }),
    u('kran', 'Sackaufzug', W.kran, { last: 'sack', hoch: 4.8 }),
    u('teich', 'Mühlteich', hof, { was: 'wasserbecken', b: 4.4, t: 3 }),
  ],
  saege: [
    u('lager', 'Stammlager', hof, { was: 'staemme', art: 'erde', b: 5, t: 3.4 }),
    u('dach', 'Bretterdach', W.anbau, { was: 'bretter', b: 4.8, t: 3.1, art: 'bohlen' }),
    u('kran', 'Stammkran', W.kran, { last: 'stamm', haus: 0, hoch: 4, l: 2.2 }),
    u('rad', 'Wasserrad', W.wasserrad, { R: 1.4 }),
  ],
  toepfer: [
    u('ofen', 'Brennofen', W.ofen, { R: 1.2, ware: 'holz' }),
    u('laden', 'Topfladen', W.schaufenster, { ware: 'toepfe' }),
    u('dreh', 'Drehscheibe im Freien', W.anbau, { was: 'toepfe', b: 3.8 }),
  ],
  faerber: [
    u('tuch', 'Tuchgestelle', hof, { was: 'tuch', b: 5, t: 3 }),
    u('kuepen', 'Farbküpen', W.anbau, { was: 'bottiche', b: 4.6, art: 'ziegel' }),
    u('laden', 'Tuchladen', W.schaufenster, { ware: 'tuch', schild: 'schere' }),
    u('galerie', 'Trockengalerie', W.galerie, { art: 1, wasche: 1 }),
  ],
  gerber: [
    u('rahmen', 'Spannrahmen', hof, { was: 'haeute', art: 'erde', b: 4.6, t: 2.8 }),
    u('gruben', 'Lohgruben', W.anbau, { was: 'bottiche', b: 4.4, art: 'bohlen' }),
    u('kran', 'Fellwinde', W.kran, { last: 'haeute', haus: 0, hoch: 4.4 }),
  ],
  koehler: [
    u('holz', 'Holzplatz', hof, { was: 'holz', art: 'erde', b: 4.4, t: 3 }),
    u('huette', 'Schlafdach', W.anbau, { was: 'schlafen', b: 3, t: 2.4, h: 2.3, art: 'erde' }),
    u('feuer', 'Köhlerfeuer', hof, { was: 'hexe', art: 'erde', b: 3.4, t: 3 }, { alt: 1 }),
  ],
  wagner: [
    u('werk', 'Offene Werkstatt', W.anbau, { was: 'werkbank', b: 4.6, art: 'bohlen' }),
    u('holz', 'Holzlager', W.anbau, { was: 'bretter', b: 4.4, art: 'erde' }),
    u('pferd', 'Anspannplatz', hof, { was: 'pferd', art: 'stein', b: 4.2, t: 2.8 }),
  ],
  // ---------- Hafen ----------
  speicher: [
    u('kran', 'Lastkran', W.kran, [['Kranhaus', { last: 'kiste', hoch: 5.6 }], ['Freier Balken', { last: 'fass', hoch: 5.6, haus: 0 }]]),
    d('luke', 'Gaube mit Winde', D.windengaube, { last: 'fass' }),
    u('tor', 'Tor zum Wasser', W.wassertor, { was: 'waren' }),
    u('rampe', 'Ladedach', W.anbau, { was: 'waren', b: 4.6, art: 'bohlen' }),
    d('schiff', 'Kaufmannstürmchen', D.dachreiter, { T: 1.3, helm: 'welsch' }),
  ],
  fleet: [
    d('markt', 'Schwimmender Markt', floss, { was: 'markt', b: 3.3, t: 2.3 }),
    d('fische', 'Fischerfloß', floss, { was: 'fische' }),
    d('waren', 'Warenfloß', floss, { was: 'waren', t: 2.1 }),
  ],
  leuchtturm: [
    kopf(licht, [['Offenes Feuer', { art: 'feuer' }], ['Laterne', { art: 'laterne' }]], 'Leuchtfeuer'),
    u('boot', 'Bootsschuppen', W.anbau, { was: 'boot', b: 4.2, t: 2.6, art: 'bohlen' }),
    d('wendel', 'Außentreppe rundum', W.wendel, { was: 'treppe', runden: 0.9 }, { oben: halb(licht, 0.55) }),
    u('netze', 'Netzplatz', hof, { was: 'netze', art: 'bohlen', b: 3.4, t: 2.6 }),
  ],
  werft: [
    u('boot', 'Boot auf Kiel', hof, { was: 'boot', art: 'bohlen', b: 5, t: 3 }),
    u('kran', 'Mastkran', W.kran, { last: 'stamm', hoch: 4.4, l: 2.2 }),
    u('segel', 'Segelboden', W.anbau, { was: 'tuch', b: 4.8, t: 3, art: 'bohlen' }),
    u('holz', 'Plankenlager', hof, { was: 'bretter', art: 'erde', b: 4.6 }),
  ],
  kai: [
    u('waren', 'Stapelplatz', hof, { was: 'waren', art: 'bohlen', b: 3.6, t: 2.2 }),
    u('fische', 'Fischgestell', hof, { was: 'fische', art: 'bohlen', b: 3, t: 2 }),
    u('dach', 'Hafengarten', hof, { was: 'blumen', b: 3.4, t: 1.8 }),
  ],
  anleger: [
    u('netze', 'Netzplatz', hof, { was: 'netze', art: 'bohlen', b: 3, t: 2.2 }),
    u('fische', 'Fischgestell', hof, { was: 'fische', art: 'bohlen', b: 3, t: 2 }),
  ],
  mole: [
    u('waren', 'Stapelplatz', hof, { was: 'waren', b: 3.2, t: 2.2 }),
    u('feuer', 'Feuerwache', hof, { was: 'wache', b: 3, t: 2.2 }),
  ],
  jetty: [
    u('fische', 'Fischgestell', hof, { was: 'fische', art: 'bohlen', b: 3, t: 2 }),
    u('boot', 'Boot an Land', hof, { was: 'boot', art: 'erde', b: 4, t: 2.4 }),
  ],
  hafenkran: [
    u('waren', 'Stapelplatz', hof, { was: 'waren', b: 3.8, t: 2.6 }),
    u('dach', 'Kranwärterdach', W.anbau, { was: 'werkbank', b: 2.8, t: 2.2, h: 2.4 }),
  ],
  // ---------- Hof ----------
  gutshof: [
    u('kran', 'Heukran', W.kran, { last: 'heu', hoch: 4.4 }, { an: K('hofbau', 'scheune') }),
    u('laube', 'Hoflaube', W.weinlaube, { art: 'wein', b: 3.4, t: 2.2 }, { an: T('house') }),
    d('giebel', 'Gutsherrengiebel', W.giebelhaus, { art: 'treppe', w: 1.4 }, { an: T('house'), sonst: [D.dachreiter, { T: 1.1, h: 1.6, helm: 'zelt', stein: 0 }] }),
    d('luke', 'Heugaube', D.windengaube, { last: 'heu', b: 1.4 }, { an: K('hofbau', 'stall') }),
  ],
  stallkoppel: [
    u('schmied', 'Hufschmied', W.anbau, { was: 'amboss', b: 3.4, t: 2.4, schild: 'hammer' }, { an: K('hofbau', 'stall') }),
    u('heu', 'Heudach', W.anbau, { was: 'heu', b: 3.2, t: 2.2, art: 'erde' }, { an: K('hofbau', 'stall') }),
    d('luke', 'Heugaube', D.windengaube, { last: 'heu', b: 1.4 }, { an: K('hofbau', 'stall') }),
  ],
  huehnerhof: [
    d('reiter', 'Hahnentürmchen', D.dachreiter, { T: 0.9, h: 1.4, helm: 'zwiebel', stein: 0 }, { an: K('hofbau', 'huehnerhaus') }),
    u('futter', 'Futterplatz', hof, { was: 'tiere', art: 'erde', b: 2.6, t: 1.9 }, { an: K('hofbau', 'huehnerhaus') }),
  ],
  schweinestall: [
    u('trog', 'Futterdach', W.anbau, { was: 'tiere', b: 2.8, t: 1.9, h: 2.1, art: 'erde' }, { an: K('hofbau', 'schweinehaus') }),
    u('kuerbis', 'Kürbisacker', hof, { was: 'kuerbis', art: 'erde', b: 3.2, t: 1.9 }, { an: K('hofbau', 'schweinehaus') }),
  ],
  obstwiese: [
    u('presse', 'Mostpresse', hof, { was: 'apfel', art: 'erde', b: 3.6, t: 2.6 }, { an: T('obstgarten') }),
    u('bienen', 'Bienenstand', hof, { was: 'bienen', art: 'erde', b: 3, t: 2 }, { an: T('obstgarten') }),
  ],
  bauerngarten: [
    u('laube', 'Gartenlaube', W.weinlaube, [['Rosen', { art: 'rosen', was: 'tische', b: 3.2, t: 2.2 }], ['Wein', { art: 'wein', was: 'tische', b: 3.2, t: 2.2 }]], { an: T('gartenbeet') }),
    u('kuerbis', 'Kürbisbeet', hof, { was: 'kuerbis', art: 'erde', b: 3.4, t: 2 }, { an: T('gartenbeet') }),
  ],
  taubenturm: [
    kopf(traufe, [['Zwiebel', { art: 'zwiebel' }], ['Laterne', { art: 'laterne' }], ['Sternenkuppel', { art: 'kuppelgold' }]], 'Neue Haube'),
    d('umgang', 'Taubensteg', W.hurde, { dach: 0, art: 0, tief: 0.7 }, { oben: halb(traufe, 0.62) }),
    d('beet', 'Blumenring', ring, { was: 'beet', mehr: 0.7 }),
  ],
  backhaus: [
    u('ofen', 'Steinofen', W.ofen, { R: 1.05 }, { alt: 1 }),
    u('brote', 'Brotregal', W.anbau, { was: 'brote', b: 3, t: 2.1, h: 2.4 }),
    u('holz', 'Holzdach', W.anbau, { was: 'holz', b: 3.2, t: 2.2, h: 2.4 }),
  ],
  kelter: [
    u('wein', 'Weinlaube', W.weinlaube, { art: 'wein', was: 'faesser', b: 4.4 }),
    u('fass', 'Probierfass', W.fasshaus, { R: 1.35 }),
    u('presse', 'Zweite Presse', W.anbau, { was: 'apfel', b: 3.8 }),
    d('traube', 'Goldene Traube', D.firstzeichen, { zeichen: 'traube', s: 2.8 }),
  ],
  heuschober: [
    u('kran', 'Heukran', W.kran, { last: 'heu', haus: 0, hoch: 3.6, l: 1.6 }),
    u('dach', 'Heudach', W.anbau, { was: 'heu', b: 3.4, t: 2.3, h: 2.3, art: 'erde' }),
    u('pferd', 'Tränke', hof, { was: 'pferd', art: 'erde', b: 3.6, t: 2.4 }),
  ],
  // ---------- Wald, Berg und Weite ----------
  baumhaus: [
    d('rutsche', 'Rutsche rundum', W.wendel, { was: 'rutsche', runden: 0.9, breit: 0.85 }, { oben: (it) => 1.2 + it.h * 0.82 }),
    u('steg', 'Hängebrücke', W.haengebruecke, { l: 3.8 }, { oben: (it) => 1.2 + it.h * 0.82 }),
    d('wendel', 'Wendeltreppe', W.wendel, { was: 'treppe', runden: 0.75 }, { oben: (it) => 1.2 + it.h * 0.82 }),
    d('lichter', 'Lichterkranz', ring, { was: 'wimpel', mehr: 0.9 }),
    u('feuer', 'Lagerplatz', hof, { was: 'hexe', art: 'erde', b: 3.4, t: 2.8 }, { alt: 1 }),
  ],
  hexenhaus: [
    u('kessel', 'Kesselplatz', hof, { was: 'hexe', art: 'erde', b: 3.6, t: 3 }),
    u('labor', 'Tränkedach', W.anbau, { was: 'glas', b: 3, t: 2.1, h: 2.3 }),
    u('turm', 'Hexentürmchen', W.ecktuermchen, { n: 1, hoch: 2.6 }, { sonst: [W.treppenturm, { R: 0.75, mehr: 2 }] }),
    u('pilze', 'Pilzgarten', hof, { was: 'pilze', art: 'erde', b: 3, t: 2.4 }),
  ],
  pilzhaus: [
    d('rutsche', 'Rutsche rundum', W.wendel, { was: 'rutsche', runden: 0.65, breit: 0.75 }, { oben: anteil(0.4) }),
    u('pilze', 'Pilzgarten', hof, { was: 'pilze', art: 'erde', b: 3.2, t: 2.4 }),
    d('lichter', 'Lichterkranz', ring, { was: 'laternen', mehr: 0.7 }),
  ],
  stelzenhaus: [
    u('boot', 'Bootsplatz', hof, { was: 'boot', art: 'bohlen', b: 4, t: 2.4 }),
    u('steg', 'Hängebrücke', W.haengebruecke, {}, { oben: anteil(0.42) }),
    u('fische', 'Fischgestell', hof, { was: 'fische', art: 'bohlen', b: 3.2, t: 2.2 }),
  ],
  mine: [
    u('erz', 'Erzhalde', hof, { was: 'erz', art: 'erde', b: 4.2, t: 2.8 }),
    u('esse', 'Bergschmiede', W.anbau, { was: 'esse', b: 4.2, rauch: 1, schild: 'hammer' }),
    u('muenz', 'Schatzkammer', W.anbau, { was: 'muenzen', b: 3.6, zu: 1 }, { alt: 1 }),
  ],
  bruch: [
    u('metz', 'Steinmetzhütte', W.anbau, { was: 'steine', b: 4, art: 'erde' }),
    u('lager', 'Quaderlager', hof, { was: 'steine', art: 'erde', b: 4.4, t: 3 }),
  ],
  aqua: [
    u('becken', 'Brunnenhaus', hof, { was: 'brunnen', b: 3.4, t: 3.2 }),
    u('waschen', 'Waschbecken', hof, { was: 'wasserbecken', b: 3.8, t: 2.4, seiten: [2, 0, 3, 1] }),
    u('garten', 'Bewässerter Garten', hof, { was: 'gemuese', art: 'erde', b: 4.4, t: 2.2 }),
  ],
  imkerei: [
    u('stand', 'Bienenhaus', W.anbau, { was: 'bienen', b: 4, t: 2.2, art: 'erde' }),
    u('kerzen', 'Kerzenladen', W.schaufenster, { ware: 'kerzen', b: 2.6 }),
    u('blumen', 'Bienenweide', hof, { was: 'blumen', art: 'erde', b: 4.6, t: 2.4 }),
  ],
  darre: [
    d('dunst', 'Rauchhauben', D.dunsthaube, [['Zwei', { n: 2, L: 2 }], ['Lang', { n: 1, L: 4 }]], { sonst: [W.schlot, { mehr: 2 }] }),
    u('hopfen', 'Hopfenlaube', W.weinlaube, { art: 'hopfen', was: 'faesser' }),
    u('sack', 'Malzkran', W.kran, { last: 'sack', hoch: 4.4 }),
  ],
  almhaus: [
    u('galerie', 'Blumengalerie', W.galerie, [['Bretter', { art: 2, b: 6, dach: 0 }], ['Stäbe', { art: 0, b: 6, dach: 0 }]], { sonst: [W.weinlaube, { art: 'rosen', b: 3.4, t: 2.2 }] }),
    u('kaese', 'Käsekeller', W.anbau, { was: 'kaese', b: 3.8, h: 2.4 }),
    u('laden', 'Käsefenster', W.schaufenster, { ware: 'kaese', b: 2.6 }, { sonst: [hof, { was: 'markt', b: 3, t: 2.4 }] }),
    u('brunnen', 'Almbrunnen', hof, { was: 'brunnen', b: 3.4, t: 3 }),
  ],
  raeucherei: [
    u('fische', 'Fischgestelle', W.anbau, { was: 'fische', b: 4, t: 2.4, art: 'bohlen' }),
    u('ofen', 'Räucherofen', W.ofen, { R: 1.1, ware: 'holz' }),
    u('schlot', 'Zweiter Rauchfang', W.schlot, { feuer: 1 }),
  ],
  gradier: [
    u('wannen', 'Solebad', hof, { was: 'wannen', art: 'bohlen', b: 4.8, t: 2.8, rand: 1 }),
    u('halle', 'Wandelhalle', W.anbau, { was: 'buecher', b: 4.8, t: 2.6 }),
    u('salz', 'Salzlager', W.anbau, { was: 'waren', b: 4, art: 'bohlen' }),
  ],
  forsthaus: [
    u('ziel', 'Bogenstand', hof, { was: 'schuetzen', art: 'erde', b: 3.8, t: 3.4 }),
    u('holz', 'Holzschopf', W.anbau, { was: 'holz', b: 4, art: 'erde' }),
    u('steg', 'Ausguck im Baum', W.haengebruecke, { l: 3.6 }, { oben: () => 3.4 }),
    u('galerie', 'Jägergalerie', W.galerie, { art: 1 }),
  ],
  falknerei: [
    u('stangen', 'Falkenhof', hof, { was: 'vogel', art: 'erde', b: 4.2, t: 2.6 }),
    u('dach', 'Falkenkammer', W.anbau, { was: 'vogel', b: 3.8, art: 'bohlen' }),
    d('altan', 'Flugterrasse', D.terrasse, { was: 'vogel', art: 1 }),
  ],
  // ---------- Fest und Zierde ----------
  irrgarten: [
    u('tempel', 'Gartenkabinett', hof, { was: 'brunnen', b: 3.6, t: 3.4, rand: 2 }),
    u('blumen', 'Blütenparterre', hof, { was: 'blumen', b: 5, t: 2.2 }),
    u('lese', 'Rosenlaube', W.weinlaube, { art: 'rosen', was: 'buecher', b: 3.6, t: 2.2 }),
  ],
  turnier: [
    u('ritter', 'Übungsplatz', hof, { was: 'ritter', art: 'erde', b: 4.6, t: 3 }),
    u('pferd', 'Sattelplatz', hof, { was: 'pferd', art: 'erde', b: 4, t: 2.6 }),
    u('ziel', 'Bogenschießen', hof, { was: 'schuetzen', art: 'erde', b: 4, t: 3.4 }),
  ],
  gauklerlager: [
    u('buehne', 'Freilichtbühne', hof, { was: 'buehne', art: 'bohlen', b: 4.8, t: 3.2 }),
    u('gaukler', 'Feuerplatz', hof, { was: 'gaukler', art: 'erde', b: 4, t: 3 }),
    u('tanz', 'Tanzboden', hof, { was: 'tanz', art: 'bohlen', b: 4.6, t: 4 }),
  ],
  zBrunnen: [d('stufen', 'Stufenring', ring, { was: 'stufen' }), d('baenke', 'Bänke ringsum', ring, { was: 'baenke' }), d('dach', 'Brunnenpavillon', ring, [['Aus Holz', { was: 'dach', min: 1.2 }], ['Mit Kuppel', { was: 'kuppel', min: 1.2 }]])],
  zZieh: [d('dach', 'Brunnenhaus', ring, { was: 'dach', min: 1.1 }, { alt: 1 }), d('beet', 'Blumenring', ring, { was: 'beet' }), d('stufen', 'Steinstufen', ring, { was: 'stufen' })],
  zDenkmal: [d('stufen', 'Ehrenstufen', ring, { was: 'stufen' }), d('kuppel', 'Ehrentempel', ring, { was: 'kuppel', min: 1.2 }), d('hecke', 'Rosenkranz', ring, { was: 'rosen' })],
  zWasch: [u('leinen', 'Trockenplatz', hof, { was: 'tuch', art: 'erde', b: 3.8, t: 2.4 }), d('dach', 'Waschdach', ring, { was: 'dach', min: 1.4 })],
  zLinde: [d('baenke', 'Lindenbänke', ring, { was: 'baenke', min: 1.3, mehr: 0.6 }), d('lichter', 'Lampions', ring, { was: 'laternen', min: 1.6 }), d('tanz', 'Wimpelkranz', ring, { was: 'wimpel', min: 1.8 })],
  zMai: [d('wimpel', 'Wimpelkranz', ring, { was: 'wimpel', min: 1.4 }), d('beet', 'Blumenkranz', ring, { was: 'beet' }), u('tanz', 'Tanzboden', hof, { was: 'tanz', art: 'bohlen', b: 4.2, t: 3.8 })],
  zBuehne: [u('gaukler', 'Gaukler davor', hof, { was: 'gaukler', art: 'erde', b: 3.6, t: 2.6 }), d('lichter', 'Lampenkranz', ring, { was: 'laternen', mehr: 0.8 })],
  zLager: [d('steine', 'Steinkranz', ring, { was: 'steine', min: 1.2 }, { alt: 1 }), d('wimpel', 'Wimpel', ring, { was: 'wimpel', min: 1.4 }), u('wache', 'Wachfeuer', hof, { was: 'wache', art: 'erde', b: 2.8, t: 2 })],
  zBanner: [d('beet', 'Blumenbeet', ring, { was: 'beet', min: 0.6 }), u('wache', 'Ehrenwache', hof, { was: 'wache', b: 2.8, t: 2 })],
  zStand: [u('waren', 'Warenlager', hof, { was: 'waren', art: 'bohlen', b: 3, t: 2 }), u('stand', 'Nachbarstand', hof, { was: 'markt', art: 'erde', b: 3, t: 2.4 })],
  zOfen: [d('dach', 'Ofendach', ring, { was: 'dach', min: 1.3 }, { alt: 1 }), u('brote', 'Brottische', hof, { was: 'brote', b: 3, t: 2.2 }), u('holz', 'Holzvorrat', hof, { was: 'holz', art: 'erde', b: 3, t: 2.2 })],
  zPavillon: [d('stufen', 'Freitreppe ringsum', ring, { was: 'stufen' }), d('spitze', 'Dachschmuck', D.spitze, [['Krone', {}], ['Engel', { was: 'engel' }], ['Eule', { was: 'vogel' }], ['Laterne', { was: 'laterne' }]]), d('hecke', 'Rosenhecke', ring, { was: 'rosen' })],
  zLaube: [d('beet', 'Blumenring', ring, { was: 'beet' }), d('spitze', 'Dachschmuck', D.spitze, [['Krone', { s: 0.8 }], ['Eule', { was: 'vogel', s: 0.8 }]]), d('hecke', 'Kleine Hecke', ring, { was: 'hecke' })],
  zSitz: [d('dach', 'Sonnendach', ring, { was: 'dach', min: 1.2 }), d('hecke', 'Rosennische', ring, { was: 'rosen', min: 0.7 })],
  zBlumen: [d('hecke', 'Buchshecke', ring, { was: 'hecke', mehr: 0.6 }), d('baenke', 'Bänke ringsum', ring, { was: 'baenke' })],
  zLampe: [d('beet', 'Blumenbeet', ring, { was: 'beet', min: 0.6, mehr: 0.6 }), d('baenke', 'Bänke ringsum', ring, { was: 'baenke' })],
  zTauben: [d('beet', 'Blumenring', ring, { was: 'beet', min: 0.7 }), d('baenke', 'Bänke ringsum', ring, { was: 'baenke', min: 0.8 })],
  zHolz: [d('dach', 'Holzdach', ring, { was: 'dach', min: 1.3 }), u('hacken', 'Hackplatz', hof, { was: 'holz', art: 'erde', b: 3, t: 2.4 })],
  zLeine: [u('kuepen', 'Waschzuber', hof, { was: 'bottiche', art: 'bohlen', b: 3, t: 2.2 }), d('beet', 'Blumenring', ring, { was: 'beet', min: 0.8 })],
  deco: [
    d('beet', 'Blumenring', ring, { was: 'beet', min: 0.7, mehr: 0.8 }, { wenn: K1('well', 'fountain', 'lamp', 'sign', 'shrine', 'scare') }),
    d('baenke', 'Bänke ringsum', ring, { was: 'baenke', min: 0.7 }, { wenn: K1('well', 'fountain', 'lamp', 'fire', 'shrine') }),
    d('dach', 'Schutzdach', ring, { was: 'dach', min: 1.2 }, { wenn: K1('cart', 'hay', 'bees', 'boat', 'shrine') }),
  ],
};
// Turmhelme an Burgen gehen an die runden Türme
for (const [t, p, n] of [['fort', 'fortt', 5], ['fest', 'fortt', 5], ['schloss', 'schlosst', 9]]) Object.assign(LISTE[t].find((e) => e.k === 'helm'), { an: T(p), max: n });
// Windmühle: nur die Flügel bekommen ein neues Aussehen, gebaut werden sie in world.js
function fluegel(z, art) {
  z.fluegel = art;
  return true;
}
// Müllergang: die Flügel werden so gekürzt, dass sie über das Geländer streichen
function gang(z, o) {
  if (!W.hurde(z, o)) return false;
  z.frei = z.F.y + z.oben + 1.2;
  // das alte Geländer stünde sonst mitten auf dem breiteren Gang
  const y = z.F.y + z.oben;
  z.weg((x, v, u) => v > y + 0.12 && v < y + 1.08 && Math.hypot(x - z.F.x, u - z.F.z) > z.it.r + 0.3);
  return true;
}
// Nichts darf den Flügeln im Weg stehen: sonst kommt die nächste Seite dran
function flugfrei(fn) {
  return (z, o) => {
    const { g, T, sails: a } = z,
      n = g.n,
      B = T.B.length,
      wo = z.wo;
    for (const s of wo ? [wo] : [3, 4, 2, 1]) {
      z.wo = s;
      g.n = n;
      T.B.length = B;
      T.boden.length = 0;
      for (const k of ['smoke', 'lamps', 'fire', 'anim']) g.out[k].length = 0;
      if (fn(z, o) && !(a && streift(g, a))) return !!g.n;
    }
    g.n = 0;
    return false;
  };
}
function streift(g, a) {
  const [s, c] = [Math.sin(a.r), Math.cos(a.r)];
  for (let i = 0; i < g.n * 12; i += 3) {
    const [x, y, z] = [0, 1, 2].map((j) => g.D[0][i + j] - a.p[j]),
      vor = x * s + z * c;
    if (vor > -0.35 && vor < 0.5 + 0.2 * a.R && Math.hypot(x * c - z * s, y) < a.R + 0.3) return true;
  }
  return false;
}
