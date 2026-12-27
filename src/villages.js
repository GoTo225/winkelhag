// Dörfer: Dialog mit Bildchen, automatisches Sichern des offenen Dorfs, Dateien, zwei Fenster
import { Saves } from './saves.js';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const NAMES =
  'Erlenbach Krähenmoos Tannengrund Mühlwinkel Steinfurt Rabenstein Birkenau Lindenhag Fuchsloh Weidenbruck Hagedorn Eichgrund Rosenfurt Silberbach Moosach Hirschwang Apfelhain Winterlinde Sonnfeld Dachsberg Ottermühl Finkenstein Haselbrück Kleewinkel'.split(
    ' ',
  );
const when = (t) => {
  const d = new Date(t),
    h = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }),
    day = (x) => new Date(x).setHours(0, 0, 0, 0),
    n = Math.round((day(Date.now()) - day(t)) / 864e5);
  return n < 1 ? `Heute, ${h}` : n === 1 ? `Gestern, ${h}` : d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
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
  const remember = () => {
    try {
      sessionStorage.setItem('winkelhag.offen', cur.id);
    } catch {}
    store.set('offen', cur.id);
  };
  const banner = (text, btn, f) => {
    note.hidden = !text;
    if (!text) return;
    note.innerHTML = `<span>${esc(text)}</span>${btn ? `<button>${esc(btn)}</button>` : ''}`;
    if (btn) note.querySelector('button').onclick = f;
  };
  const lost = () => {
    cur.own = false;
    banner('Dieses Dorf wird in einem anderen Fenster gebaut. Hier wird nichts mehr gesichert.', 'Hier weiterbauen', takeOver);
  };
  S.onda = () => hint('Der Speicher ist wieder da. Deine Dörfer findest du im Menü Dörfer.', 9000);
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
    return f.length ? f[(Math.random() * f.length) | 0] : freeName('Dorf');
  };
  // ---------- Sichern ----------
  const full = (e) => {
    if (performance.now() - warned < 6e4 && warned) return;
    warned = performance.now();
    hint(
      e?.name === 'QuotaExceededError'
        ? 'Der Speicher ist voll. Lösch alte Dörfer oder sicher dieses als Datei.'
        : 'Automatisch sichern geht gerade nicht. Sicher dein Dorf im Menü Dörfer als Datei.',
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
        me.rev = await S.put({ id: me.id, name: me.name, thumb: me.thumb, view: { ...c.view }, n: c.count() }, c.pack(), me.rev);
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
  // neues Dorf: seed = Zufallsdorf, null = leere Wiese, state = Inhalt aus Datei oder Kopie
  const fresh = async ({ name, seed = null, state = null, view }) => {
    if (!(await leave())) return false;
    const id = uid();
    name = await freeName(name);
    await S.lock(id);
    c.show(state, seed, view);
    start({ id, name });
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
    if (!part || !JSON.parse(part.i).length) return ask('Das geht leider nicht', t, 'Gut', () => {}, null);
    ask('Das geht leider nicht', t + ' Die lesbaren Teile kannst du als neues Dorf öffnen.', 'Als neues Dorf öffnen', () =>
      fresh({ name: i.name + ' gerettet', state: part }),
    );
  };
  const openId = async (id, how = 'ask') => {
    if (id === cur.id && cur.own) return box.close();
    const i = await S.one('info', id);
    if (!i) return hint('Dieses Dorf gibt es nicht mehr.');
    if (how === 'ask' && (await S.busy()).has(id))
      return ask(
        'Schon offen',
        `${esc(i.name)} ist in einem anderen Fenster offen. Dort wird dann nicht weiter gesichert.`,
        'Hier weiterbauen',
        () => openId(id, 'take'),
      );
    if (!(await leave())) return;
    if (how === 'take') await S.take(id);
    const d = await S.one('dorf', id);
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
    start({ id, name: i.name, rev: (await S.one('info', id)).rev, thumb: i.thumb });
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
    if (await fresh({ name: n || 'Dorf', state: s, view: d.view })) hint('Dorf geöffnet: ' + cur.name);
  };
  addEventListener('dragover', (e) => e.preventDefault());
  addEventListener('drop', (e) => {
    e.preventDefault();
    if (e.dataTransfer?.files[0]) readFile(e.dataTransfer.files[0]);
  });
  // ---------- Dialog ----------
  let ren = null;
  const draw = async () => {
    const l = await S.list(),
      busy = await S.busy();
    if (!l.some((i) => i.id === cur.id)) l.unshift({ id: cur.id, name: cur.name, thumb: cur.thumb, changed: 0 });
    const t = (a, k, n) => `<button data-a="${a}" title="${n}" aria-label="${n}">${ic(k)}</button>`;
    box.innerHTML = `<div class="hd"><h2>Dörfer</h2>${t('x', 'x', 'Schließen')}</div>
<div class="new"><button data-a="empty">${ic('new')}Leere Wiese</button><button data-a="rand">${ic('dice')}Zufallsdorf</button><button data-a="load">${ic('load')}Datei öffnen</button></div>
${S.blocked ? '<p class="warn">Dein Browser lässt hier kein Sichern zu. Sicher dein Dorf als Datei, bevor du das Fenster schließt.</p>' : ''}
<ul>${l
      .map((i) => {
        const on = i.id === cur.id,
          n = esc(i.name);
        return `<li data-id="${esc(i.id)}"${on ? ' class="on"' : ''}><button class="pic" data-a="open" aria-label="${n} öffnen">${i.thumb ? `<img src="${esc(i.thumb)}" alt="">` : '<span></span>'}</button>
${ren === i.id ? `<form><input type="text" maxlength="40" value="${n}" aria-label="Name"><button data-a="ok">Fertig</button></form>` : `<b>${n}</b>`}
<small>${on ? 'Gerade offen' : busy.has(i.id) ? 'In anderem Fenster offen' : when(i.changed)}</small>
<div class="tl">${t('ren', 'pen', 'Umbenennen')}${t('dup', 'copy', 'Kopie anlegen')}${t('save', 'save', 'Als Datei sichern')}${t('del', 'del', 'Löschen')}</div></li>`;
      })
      .join('')}</ul>`;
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
    if (id === cur.id) return { d: c.pack(), i: { name: cur.name, view: { ...c.view }, thumb: cur.thumb } };
    return { d: await S.one('dorf', id), i: await S.one('info', id) };
  };
  box.onclick = async (e) => {
    if (e.target === box) return box.close();
    const b = e.target.closest('button');
    if (!b) return;
    const a = b.dataset.a,
      id = b.closest('li')?.dataset.id;
    if (a === 'x') return box.close();
    if (a === 'empty') return fresh({});
    if (a === 'rand') return fresh({ seed: (Math.random() * 1e6) | 0 });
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
      return file(i.name, { ...raw, name: i.name, view: i.view });
    }
    if (a === 'dup') {
      const { d, i } = await contents(id);
      if (!d) return;
      try {
        // Beschädigtes wird Zeichen für Zeichen mitkopiert, nichts geht verloren
        const { id: _, ...raw } = d;
        await S.put({ id: uid(), name: await freeName('Kopie von ' + i.name), thumb: i.thumb, view: i.view, n: raw.items?.length || 0 }, raw, 0);
      } catch (x) {
        warned = 0;
        full(x);
      }
      return draw();
    }
    if (a === 'del') {
      if ((await S.busy()).has(id)) return hint('Dieses Dorf ist in einem anderen Fenster offen. Schließ es dort zuerst.');
      const n = b.closest('li').querySelector('b')?.textContent || 'Dieses Dorf';
      ask(`${esc(n)} löschen?`, 'Das Dorf ist dann für immer weg.', 'Löschen', async () => {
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
          if (cur.id === i.id) return;
          break;
        }
        await fresh({});
      });
    }
  };
  const open = async () => {
    c.settle();
    ren = null;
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
        await S.put({ id, name: 'Mein Dorf', thumb: '', view: store.get('view') || undefined, n: old.items?.length || 0 }, old, 0);
        await S.meta('alt', id);
        store.set('offen', id);
      }
    } catch (e) {
      full(e);
    }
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
          c.show(c.unpack(d), null, viewOf(i), true);
          start({ id: i.id, name: i.name, rev: i.rev, thumb: i.thumb, own });
          if (own) remember();
          else {
            lost();
            c.after(() =>
              ask(
                'Schon offen',
                `${esc(i.name)} ist schon in einem anderen Fenster offen.`,
                'Hier weiterbauen',
                takeOver,
                () => open(),
                'Anderes Dorf',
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
          start({ id: uid(), name: 'Mein Dorf' });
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
    open,
    dirt,
    flush,
    fresh,
    blank: () => fresh({}),
    get id() {
      return cur.id;
    },
    get name() {
      return cur.name;
    },
    saves: S,
  };
}
