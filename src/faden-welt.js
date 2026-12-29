// Nebenfaden zu faden.js: hält eine Kopie der Welt und führt darin die Baupläne aus. Zeichnet nichts.
const P = new URLSearchParams(location.search);
self.document = { documentElement: { lang: P.get('lang') }, querySelectorAll: () => [] };
self.matchMedia = () => ({ matches: false });
const warten = [];
onmessage = (e) => warten.push(e);
try {
  // Eine Datei zuerst: gleichzeitig geladen, liefe die Reihenfolge im Ladekreis jedes Mal anders
  await import('./world.js');
  const [{ World, pids, fresh, buildAny, freeCtx }, { MENUE }, { Terrain }, { N, SIZE }, { PLATZ }, { pflege }, { tend }, { joins }, { plan, strecke, stages, quick, works }, { alsZahl, abdruck }, { zettel }] = await Promise.all(
    ['world', 'extra', 'terrain', 'mass', 'square', 'speicher-plan', 'harbor-plan', 'join', 'site', 'geo', 'harbor-parts', 'people'].map((n) => import(`./${n}.js`)),
  );
  // people steht nur dabei, weil es an Bänke und Fässer hängt, wo man sitzt und was im Weg steht
  // Gelände ohne Bild: Höhen kommen von drüben, das Ziel rechnet mold genauso selbst
  const feld = () => new Float32Array(N * N),
    T = Object.assign(Object.create(Terrain.prototype), { H: feld(), G: feld(), Z: feld(), Y: feld(), grid: { N, S: SIZE / (N - 1), SIZE }, feats: new Map(), mv: null }),
    W = Object.assign(Object.create(World.prototype), { T, items: [], M: new Map(), virt: new Map(), lite: new Map(), draft: new Set(), sites: new Map(), pv: new Map(), paths: [], tv: 0, still: true }),
    D = new Map(), // Dinge nach Kennung
    offen = new Map(); // Baustellen, deren Gerüst noch kommt
  PLATZ.welt(W);
  const memo = (f) => {
    const m = new Map();
    return { get: (id) => m.get(id) ?? (m.set(id, f(W.byId.get(id))), m.get(id)) };
  };
  let J;
  const lage = (m) => {
    for (const it of m.dinge) D.set(it.id, it);
    W.items = m.ids.map((id) => D.get(id));
    if (D.size > 2 * m.ids.length + 50) {
      D.clear();
      for (const it of W.items) D.set(it.id, it);
    }
    W.tv = m.tv;
    W.pv = m.pv;
    W.lite = new Map(m.lite.map((id) => [id, 0]));
    W.draft = new Set(m.draft);
    for (const [id, c] of m.platz) PLATZ.cache.set(id, c);
    if (m.G) {
      T.G.set(m.G);
      T.H.set(m.H);
      T.feats.clear();
      T.all = true;
    }
    if (m.h) {
      const [i0, j0, i1, j1] = m.h.z,
        n = i1 - i0 + 1;
      for (let j = j0; j <= j1; j++) T.H.set(m.h.h.subarray((j - j0) * n, (j - j0 + 1) * n), j * N + i0);
    }
    T.mold(W.items);
    if (m.boden && !T.mv) postMessage({ boden: m.boden });
    else if (m.boden) {
      const z = T.zone(T.mv),
        [i0, j0, i1, j1] = z,
        n = i1 - i0 + 1,
        h = new Float32Array(n * (j1 - j0 + 1));
      for (let j = j0; j <= j1; j++) h.set(T.Z.subarray(j * N + i0, j * N + i1 + 1), (j - j0) * n);
      postMessage({ boden: { ...m.boden, z, h, mv: T.mv } }, [h.buffer]);
    }
    T.mv = null;
    pflege(W);
    tend(W);
    W.byId = new Map(W.items.map((i) => [i.id, i]));
    J = memo(JSON.stringify);
    W.netze(J, null);
    W.J = joins(W.items, (i) => W.base(i), W.virt);
  };
  const bau = ({ nr, id, nb, vb, s, alt, ab }) => {
    const it = W.byId.get(id),
      q = { it, nb: nb.map((i) => W.byId.get(i)), vb };
    if (!it || q.nb.includes(undefined)) return postMessage({ nr, sig: '?' });
    const r = W.werk(q);
    if (!r) return postMessage({ nr, nein: true });
    const sig = J.get(id) + q.nb.map((o) => J.get(o.id)).join() + W.anhang(it, q.nb) + (W.draft.has(id) ? 'roh' : W.lite.has(it.of) || W.lite.has(id) ? 'leicht' : '') + (vb?.key || '') + (W.J.get(id)?.key ?? '');
    const bew = r.g.out.anim.some((a) => a.k === 'teil') && abdruck(r.g);
    if (bew && bew === ab) return postMessage({ nr, gleich: true, sig, ab: bew }); // sähe aus wie das, was dasteht
    r.g.out.anim = zettel(r.g.out.anim);
    if (r.g.out.anim.some((a) => a.k === 'teil')) return postMessage({ nr, nein: true, sig, ab: bew });
    for (const f of r.g.out.fen || [])
      if (f[0]?.at && !(f[0] = alsZahl(f[0]))) return postMessage({ nr, nein: true });
    const { g, c, bs } = r,
      n = g.n,
      o = {
        nr,
        sig,
        ab: bew || undefined,
        out: g.out,
        y0: c.y0,
        ymin: c.ymin,
        x: it.x,
        z: it.z,
        n,
      },
      weg = [];
    if (n) {
      o.netz = g.daten();
      o.netz.pid = pids(o.netz.P, o.netz.A, n);
      if (s) {
        const top = o.netz.b[4],
          S = plan(it, c.J, c, top);
        S.gy = c.h;
        if (S.pts) strecke(S, g.out.bau, top);
        o.aS = stages(g, S).array;
        offen.set(nr, { S, c, bs });
        if (offen.size > 300) offen.delete(offen.keys().next().value);
      } else if (alt) {
        const f = (o.neu = fresh(alt.pid, o.netz.pid, alt.new, alt.all));
        if (f) {
          const lo = Math.max(o.netz.b[1], o.netz.b[4] - 14);
          o.aS = quick(g, (q) => f.on[q], lo, Math.max(1, o.netz.b[4] - lo)).array;
        }
      }
      const { P, N, C, A, I, pid } = o.netz;
      weg.push(P.buffer, N.buffer, C.buffer, A.buffer, I.buffer, pid.buffer);
      if (o.aS) weg.push(o.aS.buffer);
      // die Rohdaten gehen mit, falls drüben doch noch etwas daraus zu rechnen ist
      o.D = g.D;
      weg.push(...g.D.map((a) => a.buffer));
    }
    postMessage(o, weg);
  };
  const geruest = ({ nr, at, nachbarn }) => {
    const b = offen.get(nr);
    offen.delete(nr);
    if (!b) return postMessage({ nr: 'g' + nr, nein: true });
    const { S, c, bs } = b,
      env = { ...W.env(c, bs, null), at, state: (id) => nachbarn[id] ?? 'roh' },
      { g } = works(S, true, env),
      { decks, sides = [], kranz, lager, bock, kran, ds, gerüst, lagers } = S,
      o = { nr: 'g' + nr, S: JSON.parse(JSON.stringify({ decks, sides, kranz, lager, bock, kran, ds, gerüst, lagers })) },
      weg = [];
    if (!g.empty) {
      o.netz = g.daten();
      o.aS = g.aS().array;
      const { P, N, C, A, I } = o.netz;
      weg.push(P.buffer, N.buffer, C.buffer, A.buffer, I.buffer, o.aS.buffer);
    }
    postMessage(o, weg);
  };
  const bild = async ({ nr, it, name, teil }) => {
    const Z = teil && (await import('./zutat.js')), // Teile zum Verschönern: erst laden, wenn das erste gebraucht wird
      e = name && MENUE.find((e) => e.name === name),
      g = teil ? Z.abbild(Z.TEIL.get(teil) || (await import('./umbau-loch.js')).LOCH.get(teil) || (await import('./umbau-flaeche.js')).MUSTER.get(teil)) : e ? e.bild({ ...freeCtx }) : it && buildAny(it, { ...freeCtx });
    if (!g?.daten || g.empty) return postMessage({ bild: nr });
    const o = g.daten();
    postMessage({ bild: nr, netz: o, um: g.out.um }, [o.P, o.N, o.C, o.A, o.I].map((a) => a.buffer));
  };
  const auf = ({ data: d }) => {
    try {
      if (d.bild) return void bild(d.bild).catch(() => postMessage({ bild: d.bild.nr }));
      if (d.lage) lage(d.lage);
      else if (d.bau) bau(d.bau);
      else if (d.geruest) geruest(d.geruest);
    } catch (e) {
      if (d.lage) return postMessage({ fehler: e.stack });
      console.error('Nebenfaden', e);
      postMessage({ nr: d.bau ? d.bau.nr : 'g' + d.geruest.nr, nein: true });
    }
  };
  onmessage = auf;
  warten.forEach(auf);
  postMessage({ bereit: true });
} catch (e) {
  postMessage({ fehler: e.stack || String(e) });
}
