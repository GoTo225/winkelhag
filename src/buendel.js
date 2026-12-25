// Fertige Häuser und Bäume stehen in aufgezeichneten Bündeln (GPURenderBundle), dann kostet ein Zeichenaufruf kaum noch Skriptzeit.
// Wie viel jeder Aufruf zeichnet, steht je Sicht in einem indirekten Puffer: Fernansicht und Aussortieren zeichnen nichts neu auf.
// Neu aufgezeichnet wird nur, wenn in einem Feld etwas dazukommt oder wegfällt. Was gezogen wird, wächst oder sich bewegt, bleibt draußen.
// three 0.188 führt Bündel erst am Ende des Durchgangs aus, dann lägen Häuser über Rauch und Wasser. Darum hier ein Eingriff in
// backend.addBundle: sofort ausführen. Fehlt etwas davon oder ruhe.js, bleibt alles beim Alten.
import * as T from 'three';
import { ruhe } from './ruhe.js';
const FELD = 36, // Meter je Feld
  MAX = 1024, // Plätze je Sicht
  EBENE = 5, // diese Ebene sieht nur die Sonne
  RUHE = 700, // ms ohne Änderung, bevor etwas ins Bündel kommt
  SICHT = ['bild', 'spiegel', 'schatten'],
  FR = new T.Frustum(),
  M4 = new T.Matrix4();
export class Buendel {
  constructor(R, scene, W, lod) {
    Object.assign(this, { R, scene, W, lod });
    this.an = false; // aus: auf Intel UHD hängt sich damit beim Laden die Grafikkarte auf (DEVICE_HUNG, 5 von 6 Läufen, ohne 0)
    this.feld = new Map(); // Ort → { bild, spiegel, schatten } Gruppen
    this.drin = new Map(); // Mesh → Eintrag
    this.wart = new Map(); // Mesh → seit wann unverändert
    this.frei = Array.from({ length: MAX }, (_, i) => MAX - 1 - i);
    this.still = new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide }); // das eigentliche Mesh bleibt für Klicks in der Szene
    this.args = {};
    this.tex = 0;
    this.neuZahl = 0; // zum Messen: so oft wurde ein Feld neu aufgezeichnet
  }
  start() {
    const B = this.R.backend;
    this.geht = !!(B.isWebGPUBackend && ruhe.da && typeof B.addBundle === 'function' && B.addBundle.length === 2 && typeof B.finishBundle === 'function');
    if (!this.geht) return;
    B.addBundle = function (ctx, bundle) {
      const d = this.get(ctx);
      d.currentPass.executeBundles([this.get(bundle).bundleGPU]);
      // danach ist im Durchgang nichts mehr gesetzt
      d.currentSets = { attributes: {}, bindingGroups: [], pipeline: null, index: null };
    };
    for (const k of SICHT) {
      const a = (this.args[k] = new T.IndirectStorageBufferAttribute(new Uint32Array(MAX * 5), 1));
      a.geteilt = true; // ruhe.js: ein neuer Stand hier macht kein Objekt unruhig, das erste je Durchgang lädt ihn hoch
    }
  }
  // Größe oder Güte geändert: Bündel halten alte Texturen fest
  alles() {
    for (const f of this.feld.values()) this.neu(f);
  }
  neu(f) {
    for (const k of SICHT) f[k].needsUpdate = true;
    this.neuZahl++;
  }
  fest(m) {
    const p = m.position,
      r = m.rotation;
    return m.parent === this.scene && !m.children.length && !m.userData.bau && !m.geometry.userData.gone && !p.x && !p.y && !p.z && !r.x && !r.y && !r.z && (m.isInstancedMesh || (m.visible && !!m.geometry.userData.lod?.ok));
  }
  ort(m) {
    if (m.isInstancedMesh) return m.castShadow ? 'baumschatten' : 'baum';
    const c = m.geometry.boundingSphere.center;
    return Math.floor(c.x / FELD) + '|' + Math.floor(c.z / FELD);
  }
  rein(m) {
    const p = this.frei.pop();
    if (p === undefined) return;
    const k0 = this.ort(m),
      e = { m, p, g: m.geometry, mat: m.material, im: m.instanceMatrix, s: {}, buf: null };
    e.att = [...Object.values(e.g.attributes), e.g.index, ...(e.im ? [e.im] : [])];
    let f = this.feld.get(k0);
    if (!f) {
      this.feld.set(k0, (f = {}));
      for (const k of SICHT) {
        const b = (f[k] = new T.BundleGroup());
        b.name = 'Bündel ' + k;
        b.static = true;
        b.matrixAutoUpdate = false;
        b.visible = k !== 'spiegel';
        this.scene.add(b);
      }
    }
    e.f = f;
    for (const k of SICHT) {
      if (k === 'schatten' ? !m.castShadow : m.isInstancedMesh && m.castShadow) continue;
      const g = new T.BufferGeometry();
      for (const a in e.g.attributes) g.setAttribute(a, e.g.attributes[a]);
      g.setIndex(e.g.index);
      g.boundingSphere = e.g.boundingSphere;
      g.setIndirect(this.args[k], p * 20);
      let s;
      if (m.isInstancedMesh) {
        s = new T.InstancedMesh(g, e.mat, 1);
        s.instanceMatrix = m.instanceMatrix;
        s.count = m.instanceMatrix.count;
      } else s = new T.Mesh(g, e.mat);
      s.frustumCulled = s.matrixAutoUpdate = false;
      s.receiveShadow = m.receiveShadow;
      s.raycast = () => {};
      if (k === 'schatten') {
        s.castShadow = true;
        s.layers.set(EBENE);
      }
      e.s[k] = s;
      f[k].add(s);
    }
    m.material = this.still;
    this.drin.set(m, e);
    this.wart.delete(m);
    return f;
  }
  raus(e) {
    for (const k in e.s) {
      const s = e.s[k];
      e.f[k].remove(s);
      // Hülle ohne ihre geteilten Daten freigeben, die gehören dem Mesh
      for (const a in s.geometry.attributes) s.geometry.deleteAttribute(a);
      s.geometry.setIndex(null);
      s.geometry.indirect = null;
      s.geometry.dispose();
    }
    for (const k of SICHT) if (this.args[k].array[e.p * 5 + 1]) (this.args[k].array[e.p * 5 + 1] = 0), (this.args[k].needsUpdate = true);
    this.frei.push(e.p);
    if (e.m.material === this.still) e.m.material = e.mat;
    this.drin.delete(e.m);
    return e.f;
  }
  // Einmal je Bild, vor dem Zeichnen
  sync(ms) {
    if (!this.geht) return;
    const S = new Set();
    if (ruhe.tex !== this.tex) {
      this.tex = ruhe.tex;
      for (const f of this.feld.values()) S.add(f);
    }
    // Aufgezeichnet sind bestimmte Puffer. Gibt jemand geteilte Daten frei, entstehen sie woanders neu
    const B = this.R.backend,
      frei = this.R._attributes.disposeVersion;
    for (const e of this.drin.values()) {
      if (e.buf && frei === this.weg) continue;
      const b = e.att.map((a) => (B.has(a) ? B.get(a).buffer : undefined));
      // ohne gemerkten Stand ist nach einer Freigabe unklar, welche Puffer die Aufzeichnung hält
      if (e.buf ? b.some((x, i) => x !== e.buf[i]) : frei !== this.weg) {
        S.add(e.f);
        e.buf = null;
      } else if (!b.includes(undefined)) e.buf = b;
    }
    this.weg = frei;
    const an = this.an && ruhe.an;
    for (const e of this.drin.values()) {
      const m = e.m;
      if (!an || m.material !== this.still || m.geometry !== e.g || m.instanceMatrix !== e.im || !this.fest(m)) S.add(this.raus(e));
    }
    if (an) {
      const da = new Set();
      let zahl = 0;
      const pruef = (m) => {
        if (!m || this.drin.has(m)) return;
        da.add(m);
        const w = this.wart.get(m);
        if (!this.fest(m) || !/^piece/.test(m.material.name)) return void this.wart.delete(m);
        if (!w || w.g !== m.geometry) return void this.wart.set(m, { g: m.geometry, t: ms });
        // wenige Felder je Bild, das hält die Bilder kurz
        if (ms - w.t < RUHE || zahl > 40) return;
        const f = this.rein(m);
        if (f) S.add(f);
        zahl++;
      };
      for (const n of this.W.M.values()) pruef(n.mesh);
      for (const l of [this.W.nat.draw, this.W.nat.cast]) for (const k in l) pruef(l[k]);
      for (const m of this.wart.keys()) if (!da.has(m)) this.wart.delete(m);
    }
    for (const f of S) this.neu(f);
  }
  sonne(l) {
    l.shadow.camera.layers.enable(EBENE);
    l.updateMatrixWorld();
    l.target.updateMatrixWorld();
    l.shadow.updateMatrices(l);
    return l.shadow.camera;
  }
  // Zahlen einer Sicht vor ihrem Durchgang schreiben
  zahlen(k, cam) {
    if (!this.drin.size) return;
    if (cam.matrixWorldAutoUpdate) cam.updateMatrixWorld();
    FR.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert()), this.R.coordinateSystem);
    const a = this.args[k],
      A = a.array;
    let neu = false;
    for (const e of this.drin.values()) {
      if (!e.s[k]) continue;
      const m = e.m,
        o = e.p * 5;
      let n, i;
      if (m.isInstancedMesh) {
        i = m.visible ? m.count : 0;
        n = Math.min(e.g.drawRange.count, e.g.index.count);
      } else {
        i = +FR.intersectsSphere(e.g.boundingSphere);
        n = i ? Math.min(e.g.index.count, k === 'schatten' ? this.lod.enough(e.g, this.lod.shadow) : this.lod.count(e.g, m, cam)) : A[o];
      }
      if (A[o] !== n || A[o + 1] !== i) {
        A[o] = n;
        A[o + 1] = i;
        neu = true;
      }
    }
    if (neu) a.needsUpdate = true;
  }
  spiegel(ja) {
    for (const f of this.feld.values()) {
      f.bild.visible = !ja;
      f.spiegel.visible = ja;
    }
  }
}
