// Karten und Spielstände: Dialog mit Bildchen, automatisches Sichern der offenen Karte, Dateien, zwei Fenster
import { Saves } from './saves.js';
import { STUFE, stufeVon } from './mass.js';
import { code, KARTEN } from './karten.js';
import { alsLink, ausLink, groesse, istLink } from './teilen.js';
import { txt, EN, LOKAL } from './sprache.js';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const NAMES = (
  EN
    ? 'Alderbrook Crowmoor Firhollow Millbend Stonyford Ravenrock Birchfield Lindenholt Foxgrove Willowbridge Hawthorne Oakdale Roseford Silverbrook Mossbeck Deerleigh Orchard-Hill Winterlea Sunfield Badgerhill Otterby Finchwick Hazelbridge Cloverdale'
    : 'Erlenbach Krähenmoos Tannengrund Mühlwinkel Steinfurt Rabenstein Birkenau Lindenhag Fuchsloh Weidenbruck Hagedorn Eichgrund Rosenfurt Silberbach Moosach Hirschwang Apfelhain Winterlinde Sonnfeld Dachsberg Ottermühl Finkenstein Haselbrück Kleewinkel'
).split(' ');
const when = (t) => {
  const d = new Date(t),
    h = d.toLocaleTimeString(LOKAL, { hour: EN ? 'numeric' : '2-digit', minute: '2-digit' }),
    day = (x) => new Date(x).setHours(0, 0, 0, 0),
    n = Math.round((day(Date.now()) - day(t)) / 864e5);
  return n < 1 ? txt('Heute, {h}', { h }) : n === 1 ? txt('Gestern, {h}', { h }) : d.toLocaleDateString(LOKAL, { day: 'numeric', month: 'long', year: 'numeric' });
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export function villages(c) {
  const { store, hint, ask, ic } = c,
    S = new Saves(),
    box = $('#dorf'),
    note = $('#note');
  // cur.own: dieses Fenster darf sichern. cur.rev: Stand, auf dem es aufbaut
  let cur = { id: uid(), name: 'Winkelhag', rev: 0, own: true, thumb: '' },
    dirty = false,
    st = 0,
    thT = 0,
    thLast = -1e9,
    line = Promise.resolve(),
    warned = 0;
  const seq = (f) => (line = line.then(f, f));
  const title = () => (document.title = cur.name === 'Winkelhag' ? 'Winkelhag' : cur.name + ' · Winkelhag');
  // Wie groß ist die Karte in diesem Inhalt? Steckt in der Länge der Höhen (je 2 Byte, als Text 4 Zeichen für 3)
  const gross = (d) => (typeof d?.h === 'string' ? stufeVon(((d.h.length / 4) * 3 - (d.h.match(/=*$/)[0].length || 0)) / 2) : -1);
  // Karten anderer Größe brauchen ein frisch geladenes Spiel. auftrag: was danach zu tun ist
  const umzug = (gr, auftrag) => {
    try {
      sessionStorage.setItem('winkelhag.gross', gr);
      if (auftrag) sessionStorage.setItem('winkelhag.auftrag', JSON.stringify(auftrag));
      localStorage.setItem('winkelhag.gross', gr);
    } catch {
      return hint('Dafür braucht das Spiel Speicher im Browser, der ist gerade gesperrt.');
    }
    history.replaceState(null, '', location.pathname);
    weg = true;
    location.reload();
    return true;
  };
  let weg = false; // Seite lädt gleich neu, nichts mehr anfassen
  const remember = () => {
    try {
      sessionStorage.setItem('winkelhag.gross', STUFE);
      localStorage.setItem('winkelhag.gross', STUFE);
      sessionStorage.setItem('winkelhag.offen', cur.id);
    } catch {}
    store.set('offen', cur.id);
  };
  const banner = (text, btn, f) => {
    note.hidden = !text;
    if (!text) return;
    note.innerHTML = `<span>${esc(txt(text))}</span>${btn ? `<button>${esc(txt(btn))}</button>` : ''}`;
    if (btn) note.querySelector('button').onclick = f;
  };
  const lost = () => {
    cur.own = false;
    banner('Dieses Dorf wird in einem anderen Fenster gebaut. Hier wird nichts mehr gesichert.', 'Hier weiterbauen', takeOver);
  };
  S.onda = () => hint('Der Speicher ist wieder da. Deine Karten findest du im Menü Karten.', 9000);
  S.onlost = (id) => id === cur.id && lost();
  S.onask = async (id) => {
    if (id !== cur.id) return;
    c.settle();
    await flush();
    lost();
  };
  const freeName = async (want) => {
    const l = new Set((await S.list()).map((i) => i.name));
    if (want) {
      let n = want;
      for (let i = 2; l.has(n); i++) n = want + ' ' + i;
      return n;
    }
    const f = NAMES.filter((n) => !l.has(n));
    return f.length ? f[(Math.random() * f.length) | 0] : freeName(txt('Dorf'));
  };
  // ---------- Sichern ----------
  const full = (e) => {
    if (performance.now() - warned < 6e4 && warned) return;
    warned = performance.now();
    hint(
      e?.name === 'QuotaExceededError'
        ? 'Der Speicher ist voll. Lösch alte Karten oder Spielstände oder sicher diese Karte als Datei.'
        : 'Automatisch sichern geht gerade nicht. Sicher deine Karte im Menü Karten als Datei.',
      9000,
    );
  };
  const later = (ms = 900) => {
    clearTimeout(st);
    st = setTimeout(() => flush(), ms);
  };
  const dirt = () => {
    dirty = true;
    later();
  };
  const thumb = () => {
    const t = c.thumb();
    if (t) {
      cur.thumb = t;
      thLast = performance.now();
    }
    return t;
  };
  // Bildchen nachreichen, sobald alles steht
  const thumbLater = () => {
    clearTimeout(thT);
    const id = cur.id;
    thT = setTimeout(() => {
      if (cur.id !== id || !cur.own || !cur.rev) return;
      const me = cur,
        p = c.thumb(true);
      if (!p) return thumbLater();
      const z = (thLast = performance.now());
      p.then((t) => {
        if (cur !== me || thLast !== z) return; // inzwischen gewechselt oder frischeres Bild
        me.thumb = t;
        return S.patch(id, { thumb: t });
      }).catch(() => {});
    }, 2500);
  };
  // bild: das Dorf wird gleich verlassen, dann das Bildchen sofort. Sonst reicht thumbLater es nach, ohne das Bauen aufzuhalten
  const flush = (force, bild) =>
    seq(async () => {
      if ((!dirty && !force) || !cur.own) return cur.own;
      clearTimeout(st);
      const me = cur;
      dirty = false;
      if (bild && performance.now() - thLast > 8000) thumb();
      try {
        me.rev = await S.put({ id: me.id, ...(me.karte && { karte: me.karte }), name: me.name, thumb: me.thumb, view: { ...c.view }, n: c.count() }, c.pack(), me.rev);
        remember();
        if (S.blocked) full();
        if (performance.now() - thLast > 50) thumbLater();
        return true;
      } catch (e) {
        if (me === cur) {
          dirty = true;
          if (e.name === 'Stand') lost();
          else {
            full(e);
            later(20000);
          }
        }
        return false;
      }
    });
  addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      c.settle();
      flush(false, true);
    }
  });
  addEventListener('pagehide', () => {
    c.settle();
    flush(false, true);
  });
  // ---------- Wechseln ----------
  // Vor dem Wechsel muss das offene Dorf sicher liegen
  const leave = async () => {
    c.settle();
    if (await flush(false, true)) return true;
    if (!dirty || !cur.own) return true;
    return new Promise((r) =>
      ask(
        'Trotzdem wechseln?',
        'Dein jetziges Dorf ließ sich nicht sichern. Wenn du wechselst, gehen die letzten Änderungen verloren.',
        'Wechseln',
        () => r(true),
        () => r(false),
      ),
    );
  };
  const start = (o) => {
    clearTimeout(thT);
    cur = { rev: 0, own: true, thumb: '', ...o };
    dirty = false;
    thLast = -1e9;
    banner('');
    title();
  };
  // neue Karte: karte = Landschaft mit Seed, null = leere Wiese, state = Inhalt aus Datei oder Kopie
  const fresh = async ({ name, karte = null, state = null, view }) => {
    if (weg || !(await leave())) return false;
    if (karte && karte.gr !== STUFE) {
      if (S.blocked) hint('Karten anderer Größe gehen erst, wenn der Speicher wieder da ist.');
      else umzug(karte.gr, { name, karte });
      return false;
    }
    const id = uid();
    name = await freeName(name);
    await S.lock(id);
    c.show(state, state ? null : karte, view); // mit Inhalt sagt karte nur, woher er stammt
    start({ id, name, karte });
    box.close();
    await flush(true);
    thumbLater();
    return true;
  };
  const broken = (i, d) => {
    let part = null;
    try {
      part = c.unpack(d, true);
    } catch {}
    const t = 'Dieses Dorf ist beschädigt und lässt sich nicht öffnen. Es bleibt unverändert liegen.';
    if (!part || !JSON.parse(part.i).length) return ask('Das geht leider nicht', txt(t), 'Gut', () => {}, null);
    ask('Das geht leider nicht', txt(t) + ' ' + txt('Die lesbaren Teile kannst du als neues Dorf öffnen.'), 'Als neues Dorf öffnen', () =>
      fresh({ name: txt('{n} gerettet', { n: i.name }), state: part }),
    );
  };
  const openId = async (id, how = 'ask', auftrag) => {
    if (id === cur.id && cur.own) return box.close();
    const i = await S.one('info', id);
    if (!i) return hint('Dieses Dorf gibt es nicht mehr.');
    if (how === 'ask' && (await S.busy()).has(id))
      return ask(
        'Schon offen',
        txt('{n} ist in einem anderen Fenster offen. Dort wird dann nicht weiter gesichert.', { n: esc(i.name) }),
        'Hier weiterbauen',
        () => openId(id, 'take', auftrag),
      );
    if (!(await leave())) return;
    if (how === 'take') await S.take(id);
    const d = await S.one('dorf', id),
      gr = gross(d);
    if (gr >= 0 && gr !== STUFE) {
      if (S.blocked) return hint('Karten anderer Größe gehen erst, wenn der Speicher wieder da ist.');
      store.set('offen', id);
      try {
        sessionStorage.setItem('winkelhag.offen', id);
      } catch {}
      return umzug(gr, auftrag);
    }
    let s;
    try {
      s = c.unpack(d);
    } catch {
      if (how === 'take') await S.claim(cur.id, 300);
      return broken(i, d);
    }
    const before = { id: cur.id };
    if (!(await S.claim(id, 300)) && how !== 'take') return hint('Dieses Dorf ist in einem anderen Fenster offen.');
    try {
      c.show(s, null, viewOf(i));
    } catch (e) {
      // Inhalt passt nicht zur Welt: altes Dorf bleibt offen, nichts wird überschrieben
      console.error('Dorf', e);
      await S.claim(before.id, 300);
      return broken(i, d);
    }
    start({ id, name: i.name, rev: (await S.one('info', id)).rev, thumb: i.thumb, karte: i.karte });
    remember();
    box.close();
    thumbLater();
  };
  async function takeOver() {
    // hier Gebautes ohne Sicherung geht verloren, der gesicherte Stand zählt
    cur.own = false;
    dirty = false;
    await openId(cur.id, 'take');
  }
  const viewOf = (i) => {
    const v = store.get('view');
    return v?.id === i.id ? v : i.view;
  };
  // ---------- Dateien ----------
  const file = (name, d) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(d)], { type: 'application/json' }));
    a.download = `winkelhag ${name.replace(/[\\/:*?"<>|]/g, '')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
  };
  const importFile = () => {
    const f = document.createElement('input');
    f.type = 'file';
    f.accept = '.json,application/json';
    f.onchange = () => readFile(f.files[0]);
    f.click();
  };
  const readFile = async (f) => {
    if (!f) return;
    let d, s;
    try {
      d = JSON.parse(await f.text());
      s = c.unpack(d);
    } catch {
      return hint('Diese Datei ist kein Dorf aus Winkelhag oder sie ist beschädigt.');
    }
    const n = typeof d.name === 'string' && d.name.trim() ? d.name.trim().slice(0, 40) : f.name.replace(/\.json$/i, '').replace(/^winkelhag[ -]*/i, '').slice(0, 40);
    const karte = d.karte && typeof d.karte === 'object' ? d.karte : null;
    if (s.gr !== STUFE) {
      // andere Größe: erst ablegen, dann von dort öffnen
      try {
        if (S.blocked) throw 0;
        const id = uid();
        await S.put({ id, name: await freeName(n || txt('Dorf')), ...(karte && { karte }), thumb: '', view: d.view, n: d.items.length }, { v: 1, items: JSON.parse(s.i), h: d.h }, 0);
        return openId(id);
      } catch (e) {
        warned = 0;
        return full(e);
      }
    }
    if (await fresh({ name: n || txt('Dorf'), state: s, view: d.view })) hint(txt('Dorf geöffnet: {n}', { n: cur.name }));
  };
  // ---------- Link ----------
  const teilen = async (id) => {
    let u;
    try {
      const { d, i } = await contents(id),
        gr = gross(d);
      if (gr >= 0 && gr !== STUFE) return hint('Öffne diese Karte zuerst, dann kannst du sie teilen.');
      u = await alsLink(d, { ...i, name: zeig(i) }, c.grund);
    } catch (e) {
      console.warn('Link', e?.message);
      return hint('Der Link ließ sich nicht erstellen. Sicher die Karte als Datei und gib die weiter.');
    }
    try {
      await navigator.clipboard.writeText(u);
    } catch {
      ask('Karte teilen', txt('Kopier diesen Link und schick ihn weiter:') + `<input class="link" readonly value="${esc(u)}">`, 'Fertig', () => {}, null);
      return document.querySelector('.link')?.select();
    }
    hint(
      /^(localhost|127\.|\[::1)/.test(location.hostname)
        ? 'Link kopiert. Er führt zum Spiel auf diesem Computer und geht darum nur hier auf.'
        : u.length > 16000
          ? 'Link kopiert. Er ist lang, manche Messenger kürzen ihn. Dann hilft die Karte als Datei.'
          : 'Link kopiert. Wer ihn öffnet, bekommt eine eigene Kopie dieser Karte.',
      8000,
    );
  };
  // Inhalt eines Links für fresh und boot, null bei Schäden
  const lesen = async (h) => {
    try {
      const d = await ausLink(h, c.grund),
        k = d.karte;
      return {
        name: (typeof d.name === 'string' && d.name.trim().slice(0, 40)) || txt('Dorf'),
        state: c.unpack(d),
        view: d.view && typeof d.view === 'object' && Math.abs(d.view.x) <= 500 && Math.abs(d.view.z) <= 500 && d.view.d > 3 && d.view.d < 400 ? d.view : undefined,
        karte: k && Object.hasOwn(KARTEN, k.art) && k.gr === STUFE && Number.isInteger(k.wald) && Number.isFinite(k.seed) ? { art: k.art, gr: k.gr, wald: k.wald, seed: k.seed } : null,
      };
    } catch (e) {
      console.warn('Link', e?.message);
      hint('Dieser Link ist beschädigt oder unvollständig.', 9000);
      return null;
    }
  };
  // Die Adresse wieder kurz machen, sonst käme die Karte bei jedem Neuladen noch einmal
  const kurz = () => history.replaceState(null, '', location.pathname + location.search);
  addEventListener('hashchange', async () => {
    const h = location.hash;
    if (!istLink(h) || weg) return;
    kurz();
    const gr = groesse(h);
    if (gr >= 0 && gr !== STUFE) return void ((await leave()) && umzug(gr, { link: h }));
    const o = await lesen(h);
    if (o && (await fresh(o))) hint(txt('Geteilte Karte geöffnet: {n}. Sie gehört jetzt dir.', { n: cur.name }), 8000);
  });
  addEventListener('dragover', (e) => e.preventDefault());
  addEventListener('drop', (e) => {
    e.preventDefault();
    if (e.dataTransfer?.files[0]) readFile(e.dataTransfer.files[0]);
  });
  // ---------- Spielstände: feste Abbilder einer Karte ----------
  const AUTO = 'Vor dem letzten Laden', // liegt immer deutsch in der Ablage
    zeig = (i) => (i.auto ? txt(AUTO) : i.name);
  const ablegen = async (id, name, auto) => {
    const t = c.thumb();
    if (t) cur.thumb = t;
    if (auto) await S.del(id);
    await S.put({ id, art: 'stand', auto: !!auto, von: cur.id, name, thumb: cur.thumb, view: { ...c.view }, n: c.count() }, c.pack(), 0);
  };
  const sichern = async () => {
    c.settle();
    try {
      // die Karte selbst muss auch liegen, sonst hinge der Spielstand in der Luft
      if (!(await flush(!cur.rev)) && cur.own) return false;
      const l = (await S.staende(cur.id)).map((i) => i.name);
      const name = () => txt('Spielstand {n}', { n });
      let n = l.length + 1;
      while (l.includes(name())) n++;
      await ablegen('s' + uid(), name());
      if (S.blocked) full();
      else hint(txt('Spielstand {n} gesichert. Du findest ihn unter Spielstände.', { n }));
      return true;
    } catch (e) {
      warned = 0;
      full(e);
      return false;
    }
  };
  // Spielstand öffnen. Der jetzige Stand wird vorher beiseitegelegt, damit nichts verloren geht
  const laden = async (id) => {
    const i = await S.one('info', id),
      d = await S.one('dorf', id);
    let s;
    try {
      s = c.unpack(d);
    } catch {
      return ask('Das geht leider nicht', 'Dieser Spielstand ist beschädigt und lässt sich nicht öffnen.', 'Gut', () => {}, null);
    }
    if (i.von !== cur.id) {
      await openId(i.von, 'ask', { laden: id });
      if (weg) return;
      if (i.von !== cur.id) return;
    }
    if (!cur.own) return hint('Diese Karte ist in einem anderen Fenster offen. Bau erst hier weiter, dann kannst du laden.');
    c.settle();
    try {
      await ablegen('auto' + cur.id, AUTO, true);
    } catch (e) {
      warned = 0;
      return full(e);
    }
    c.show(s, null, i.view);
    box.close();
    dirty = true;
    await flush(true);
    thumbLater();
    hint(i.auto ? 'Du bist wieder dort, wo du vor dem Laden warst.' : txt('Geladen: {n}. Dein Stand von eben heißt jetzt „{auto}“.', { n: i.name, auto: txt(AUTO) }), 7000);
  };
  // ---------- Dialog ----------
  let ren = null,
    von = null; // zeigt die Spielstände dieser Karte
  const drawStaende = async () => {
    const l = await S.staende(von),
      k = von === cur.id ? cur : await S.one('info', von),
      t = (a, k, n) => `<button data-a="${a}" title="${n}" aria-label="${n}">${ic(k)}</button>`;
    box.innerHTML = `<div class="hd"><h2>${txt('Spielstände')}<small>${esc(k?.name || '')}</small></h2>${t('x', 'x', txt('Schließen'))}</div>
<div class="new">${von === cur.id ? `<button data-a="jetzt">${ic('save')}${txt('Jetzt sichern')}</button>` : ''}<button data-a="back">${ic('dorf')}${txt('Alle Karten')}</button></div>
${l.length ? '' : `<p>${txt('Noch keine Spielstände.')} ${txt(von === cur.id ? 'Mit „Jetzt sichern“ hältst du fest, wie deine Karte gerade aussieht. Später kommst du mit einem Klick dorthin zurück.' : 'Öffne die Karte, um einen anzulegen.')}</p>`}
<ul>${l
      .map((i) => {
        const n = esc(zeig(i));
        return `<li data-id="${esc(i.id)}"><button class="pic" data-a="lade" aria-label="${txt('{n} laden', { n })}">${i.thumb ? `<img src="${esc(i.thumb)}" alt="">` : '<span></span>'}</button>
${ren === i.id ? `<form><input type="text" maxlength="40" value="${n}" aria-label="${txt('Name')}"><button data-a="ok">${txt('Fertig')}</button></form>` : `<b>${n}</b>`}
<small>${when(i.changed)}</small><div class="tl">${t('lade', 'load', txt('Laden'))}${t('teil', 'teilen', txt('Link zum Teilen kopieren'))}${i.auto ? '' : t('ren', 'pen', txt('Umbenennen'))}${t('save', 'datei', txt('Als Datei sichern'))}${t('del', 'del', txt('Löschen'))}</div></li>`;
      })
      .join('')}</ul>`;
    feld();
  };
  const draw = async () => {
    if (von) return drawStaende();
    const l = await S.list(),
      busy = await S.busy(),
      zahl = {};
    for (const i of await S.staende()) zahl[i.von] = (zahl[i.von] || 0) + 1;
    if (!l.some((i) => i.id === cur.id)) l.unshift({ id: cur.id, name: cur.name, thumb: cur.thumb, changed: 0 });
    const t = (a, k, n) => `<button data-a="${a}" title="${n}" aria-label="${n}">${ic(k)}</button>`;
    box.innerHTML = `<div class="hd"><h2>${txt('Karten')}</h2>${t('x', 'x', txt('Schließen'))}</div>
<div class="new"><button data-a="neu">${ic('new')}${txt('Neue Karte')}</button><button data-a="load">${ic('load')}${txt('Datei öffnen')}</button><button data-a="teil">${ic('teilen')}${txt('Karte teilen')}</button></div>
${S.blocked ? `<p class="warn">${txt('Dein Browser lässt hier kein Sichern zu. Sicher dein Dorf als Datei, bevor du das Fenster schließt.')}</p>` : ''}
<ul>${l
      .map((i) => {
        const on = i.id === cur.id,
          n = esc(i.name);
        return `<li data-id="${esc(i.id)}"${on ? ' class="on"' : ''}><button class="pic" data-a="open" aria-label="${txt('{n} öffnen', { n })}">${i.thumb ? `<img src="${esc(i.thumb)}" alt="">` : '<span></span>'}</button>
${ren === i.id ? `<form><input type="text" maxlength="40" value="${n}" aria-label="${txt('Name')}"><button data-a="ok">${txt('Fertig')}</button></form>` : `<b>${n}</b>`}
<small>${on ? txt('Gerade offen') : busy.has(i.id) ? txt('In anderem Fenster offen') : when(i.changed)}${zahl[i.id] ? ` · ${txt(zahl[i.id] === 1 ? '{n} Spielstand' : '{n} Spielstände', { n: zahl[i.id] })}` : ''}</small>${i.karte?.art ? `<button class="code" data-a="code" title="${txt('Kartencode kopieren')}">${esc(code(i.karte))}</button>` : ''}
<div class="tl">${t('teil', 'teilen', txt('Link zum Teilen kopieren'))}${t('st', 'save', txt('Spielstände'))}${t('ren', 'pen', txt('Umbenennen'))}${t('dup', 'copy', txt('Kopie anlegen'))}${t('save', 'datei', txt('Als Datei sichern'))}${t('del', 'del', txt('Löschen'))}</div></li>`;
      })
      .join('')}</ul>`;
    feld();
  };
  // Eingabefeld beim Umbenennen
  const feld = () => {
    const inp = box.querySelector('form input');
    if (inp) {
      inp.focus();
      inp.select();
      box.querySelector('form').onsubmit = (e) => {
        e.preventDefault();
        rename(inp.value.trim());
      };
      inp.onkeydown = (e) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        ren = null;
        draw();
      };
    }
  };
  const rename = async (n) => {
    const id = ren;
    ren = null;
    if (n) {
      if (id === cur.id) {
        cur.name = n;
        title();
      }
      await S.patch(id, { name: n }).catch(full);
    }
    await draw();
    box.querySelector(`li[data-id="${id}"] [data-a=ren]`)?.focus();
  };
  const contents = async (id) => {
    if (id === cur.id) return { d: c.pack(), i: { name: cur.name, view: { ...c.view }, thumb: cur.thumb, karte: cur.karte } };
    return { d: await S.one('dorf', id), i: await S.one('info', id) };
  };
  box.onclick = async (e) => {
    if (e.target === box) return box.close();
    const b = e.target.closest('button');
    if (!b) return;
    const a = b.dataset.a,
      id = b.closest('li')?.dataset.id;
    if (a === 'x') return box.close();
    if (a === 'neu') {
      box.close();
      return c.neueKarte();
    }
    if (a === 'code') {
      const t = b.textContent;
      return navigator.clipboard?.writeText(t).then(
        () => hint(txt('Kartencode kopiert: {t}', { t })),
        () => hint(txt('Kartencode: {t}', { t })),
      );
    }
    if (a === 'st') {
      von = id;
      return draw();
    }
    if (a === 'back') {
      von = ren = null;
      return draw();
    }
    if (a === 'jetzt') {
      if (await sichern()) await draw();
      return;
    }
    if (a === 'teil') return teilen(id ?? cur.id);
    if (a === 'lade') return laden(id);
    if (von && a === 'del') {
      const n = b.closest('li').querySelector('b')?.textContent || txt('Spielstand');
      return ask(txt('{n} löschen?', { n: esc(n) }), 'Der Spielstand ist dann für immer weg. Die Karte bleibt.', 'Löschen', async () => {
        await S.del(id).catch(full);
        draw();
      });
    }
    if (a === 'load') return importFile();
    if (a === 'open') return openId(id);
    if (a === 'ren') {
      ren = id;
      return draw();
    }
    if (a === 'save') {
      const { d, i } = await contents(id);
      if (!d) return;
      const { id: _, ...raw } = d;
      return file(zeig(i), { ...raw, name: zeig(i), view: i.view, karte: i.karte });
    }
    if (a === 'dup') {
      const { d, i } = await contents(id);
      if (!d) return;
      try {
        // Beschädigtes wird Zeichen für Zeichen mitkopiert, nichts geht verloren
        const { id: _, ...raw } = d;
        await S.put({ id: uid(), name: await freeName(txt('Kopie von {n}', { n: i.name })), ...(i.karte && { karte: i.karte }), thumb: i.thumb, view: i.view, n: raw.items?.length || 0 }, raw, 0);
      } catch (x) {
        warned = 0;
        full(x);
      }
      return draw();
    }
    if (a === 'del') {
      if ((await S.busy()).has(id)) return hint('Dieses Dorf ist in einem anderen Fenster offen. Schließ es dort zuerst.');
      const n = b.closest('li').querySelector('b')?.textContent || txt('Dieses Dorf');
      const sta = await S.staende(id);
      ask(txt('{n} löschen?', { n: esc(n) }), sta.length ? txt(sta.length === 1 ? 'Die Karte und ihr Spielstand sind dann für immer weg.' : 'Die Karte und ihre {n} Spielstände sind dann für immer weg.', { n: sta.length }) : 'Die Karte ist dann für immer weg.', 'Löschen', async () => {
        for (const i of sta) await S.del(i.id).catch(full);
        if (id !== cur.id) {
          await S.del(id).catch(full);
          return draw();
        }
        // das offene Dorf: danach geht das nächste auf, sonst eine leere Wiese
        dirty = false;
        clearTimeout(st);
        await line;
        await S.del(id).catch(full);
        cur.own = false;
        const l = await S.list(),
          busy = await S.busy();
        for (const i of l) if (!busy.has(i.id)) {
          await openId(i.id);
          if (weg || cur.id === i.id) return;
          break;
        }
        await fresh({});
      });
    }
  };
  // wo: true zeigt gleich die Spielstände der offenen Karte
  const open = async (wo) => {
    c.settle();
    ren = null;
    von = wo === true ? cur.id : null;
    if (cur.rev || dirty) {
      thumb();
      if (dirty) await flush();
      else if (cur.own) await S.patch(cur.id, { thumb: cur.thumb }).catch(() => {});
    } else thumb();
    await draw();
    if (!box.open) box.showModal();
    box.querySelector('.new button').focus({ preventScroll: true });
  };
  // ---------- Start ----------
  // Gibt zurück: 'dorf' (etwas geladen), 'neu' (allererster Start) oder 'frei' (Adresse mit #neu)
  const boot = async (force) => {
    await S.init();
    let first = false;
    const old = store.get('dorf');
    try {
      // Dorf aus der ersten Fassung übernehmen. Das Original bleibt im alten Speicher liegen
      if (old && !S.blocked && !(await S.meta('alt'))) {
        const id = 'alt' + uid();
        await S.put({ id, name: txt('Mein Dorf'), thumb: '', view: store.get('view') || undefined, n: old.items?.length || 0 }, old, 0);
        await S.meta('alt', id);
        store.set('offen', id);
      }
    } catch (e) {
      full(e);
    }
    let auf = null;
    try {
      auf = JSON.parse(sessionStorage.getItem('winkelhag.auftrag'));
      sessionStorage.removeItem('winkelhag.auftrag');
    } catch {}
    if (auf?.karte?.gr === STUFE && !S.blocked) {
      const id = uid();
      await S.lock(id);
      c.show(null, auf.karte, null, true);
      start({ id, name: await freeName(auf.name), karte: auf.karte });
      await flush(true);
      c.after(thumbLater);
      return 'dorf';
    }
    // Geteilte Karte aus der Adresse: wird eine eigene Karte, alles andere bleibt liegen
    const link = auf?.link ?? (istLink(location.hash) ? location.hash : null);
    if (link) {
      kurz();
      const gr = groesse(link);
      if (gr >= 0 && gr !== STUFE && !auf?.link && umzug(gr, { link })) await new Promise(() => {});
      const o = await lesen(link);
      if (o)
        try {
          const id = uid();
          await S.lock(id);
          c.show(o.state, null, o.view, true);
          start({ id, name: await freeName(o.name), karte: o.karte });
          await flush(true);
          c.after(thumbLater);
          c.after(() => hint(txt('Geteilte Karte geöffnet: {n}. Sie gehört jetzt dir.', { n: cur.name }), 8000));
          return 'dorf';
        } catch (e) {
          console.error('Link', e);
          S.release();
        }
      c.after(() => hint('Dieser Link ist beschädigt oder unvollständig.', 9000));
    }
    if (auf?.laden) c.after(() => laden(auf.laden));
    if (!force) {
      let l = [];
      for (let n = 0; n < 3; n++)
        try {
          l = await S.list();
          break;
        } catch (e) {
          console.warn('Dörfer nicht lesbar', e?.message);
          await new Promise((r) => setTimeout(r, 300));
        }
      first = !l.length && !old;
      let want = null;
      try {
        want = sessionStorage.getItem('winkelhag.offen');
      } catch {}
      want ??= store.get('offen');
      const i = l.find((x) => x.id === want) || l[0];
      if (i) {
        const own = await S.claim(i.id, 900);
        let d;
        try {
          d = await S.one('dorf', i.id);
          const gr = gross(d);
          // falsche Größe geladen: einmal richtig neu, nie im Kreis
          if (gr >= 0 && gr !== STUFE && sessionStorage.getItem('winkelhag.runde') !== i.id) {
            sessionStorage.setItem('winkelhag.runde', i.id);
            sessionStorage.setItem('winkelhag.offen', i.id);
            umzug(gr, auf);
            await new Promise(() => {});
          }
          sessionStorage.removeItem('winkelhag.runde');
          c.show(c.unpack(d), null, viewOf(i), true);
          start({ id: i.id, name: i.name, rev: i.rev, thumb: i.thumb, karte: i.karte, own });
          if (own) remember();
          else {
            lost();
            c.after(() =>
              ask(
                'Schon offen',
                txt('{n} ist schon in einem anderen Fenster offen.', { n: esc(i.name) }),
                'Hier weiterbauen',
                takeOver,
                () => open(),
                'Andere Karte',
              ),
            );
          }
          thumbLater();
          return 'dorf';
        } catch (e) {
          console.warn('Dorf nicht lesbar', e.message);
          S.release();
          c.after(() => broken(i, d));
        }
      } else if (S.blocked && old) {
        try {
          c.show(c.unpack(old), null, store.get('view'), true);
          start({ id: uid(), name: txt('Mein Dorf') });
          c.after(() => full());
          return 'dorf';
        } catch {}
      }
    }
    // Start mit einem Zufallsdorf. Abgelegt wird es erst, wenn du daran baust
    c.show(null, 7, null, true);
    start({ id: uid(), name: 'Winkelhag' });
    if (!force) start({ id: uid(), name: await freeName('Winkelhag').catch(() => 'Winkelhag') });
    await S.lock(cur.id);
    return first ? 'neu' : 'frei';
  };
  return {
    boot,
    open: () => open(),
    staende: () => open(true),
    sichern,
    dirt,
    flush,
    fresh,
    blank: () => fresh({}),
    // Seite neu laden, etwa für eine andere Sprache. Vorher liegt die Karte sicher
    neuLaden: async (los) => {
      if (!(await leave())) return;
      const weiter = () => {
        if (cur.rev && location.hash === '#neu') history.replaceState(null, '', location.pathname + location.search);
        weg = true;
        los();
      };
      if (S.blocked && cur.rev) ask('Trotzdem neu laden?', 'Dein Browser lässt hier kein Sichern zu, dein jetziges Dorf geht dabei verloren.', 'Neu laden', weiter);
      else weiter();
    },
    get id() {
      return cur.id;
    },
    get name() {
      return cur.name;
    },
    saves: S,
  };
}
