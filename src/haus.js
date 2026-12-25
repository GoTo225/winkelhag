// Alle fertigen Bauwerke in gemeinsamen Puffern. Je Sicht (Bild, Spiegel, Schatten) prüft ein Rechenschritt jede Fläche:
// zugewandt, im Bild und groß genug? Die übrigen stehen dicht im Index, gezeichnet wird je Bauwerk ein indirekter Aufruf, vorn zuerst.
// Was gezogen wird, wächst oder sich bewegt, zeichnet weiter sein eigenes Mesh. Ohne WebGPU bleibt alles beim Alten.
import * as T from 'three';
import { Fn, If, atomicAdd, atomicStore, dot, float, instanceIndex, length, max, storage, uint, uniform, vec3 } from 'three/tsl';
import { Sicht } from './sieb.js';
const BLOCK = 1 << 17, // Flächen je Block
  PLATZ = 512, // Bauwerke je Block, Platz 0 bleibt leer
  EBENE = 5, // nur die Sonne sieht die Schattenmeshes
  F = [
    ['position', 3],
    ['normal', 4],
    ['color', 4],
    ['aP', 4],
  ],
  SP = new T.Sphere();
class Block {
  constructor(H, n, g) {
    this.n = n;
    this.H = H;
    this.top = 0; // bis hier ist etwas belegt
    this.frei = [[0, n]];
    this.orte = new Array(PLATZ).fill(null);
    this.att = {};
    for (const [k, w] of F) {
      const q = g.attributes[k];
      this.att[k] = new T.BufferAttribute(new q.array.constructor(n * 4 * w), w, q.normalized);
    }
    // je Fläche: Mitte und Radius; Normale; Größe in mm, 4096 = von beiden Seiten zu sehen, darüber der Platz
    this.ort = new T.StorageBufferAttribute(new Float32Array(n * 4), 4);
    this.art = new T.StorageBufferAttribute(new Uint32Array(n * 2), 2);
    this.sicht = Object.fromEntries(H.namen.map((k) => [k, this.neu(k)]));
  }
  neu(name) {
    const { n, H } = this,
      s = H.sicht[name],
      ix = new T.StorageBufferAttribute(new Uint32Array(n * 6), 1),
      args = new T.IndirectStorageBufferAttribute(PLATZ * 5, 1),
      // je Platz: erster Index, nötige mm je Meter Abstand, feste mm, bis zu dieser Nähe alles (unter 0: gar nicht)
      tab = new T.StorageBufferAttribute(new Float32Array(PLATZ * 4).fill(-1), 4),
      g = new T.BufferGeometry();
    for (const [k] of F) g.setAttribute(k, this.att[k]);
    g.setIndex(ix);
    g.setIndirect(args, []);
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e4);
    const m = new T.Mesh(g, H.mat);
    m.name = 'Häuser ' + name;
    m.frustumCulled = m.matrixAutoUpdate = false;
    m.receiveShadow = true;
    m.renderOrder = -5; // zuerst, sonst wird viel verdeckte Wiese gemalt
    m.raycast = () => {};
    m.userData.haus = true;
    H.scene.add(m);
    const A = storage(this.ort, 'vec4', n).toReadOnly(),
      B = storage(this.art, 'uvec2', n).toReadOnly(),
      C = storage(tab, 'vec4', PLATZ).toReadOnly(),
      I = storage(ix, 'uint', n * 6),
      Z = storage(args, 'uint', PLATZ * 5).toAtomic(),
      leer = Fn(() => {
        atomicStore(Z.element(instanceIndex.mul(5)), uint(0));
      })().compute(PLATZ),
      sieb = Fn(() => {
        const b = B.element(instanceIndex).toConst(),
          platz = b.y.shiftRight(16).toConst(),
          t = C.element(platz).toConst();
        If(t.w.greaterThanEqual(0), () => {
          const a = A.element(instanceIndex).toConst(),
            zu = s.fern ? s.dir : s.auge.sub(a.xyz).toConst(),
            d = s.fern ? float(0) : max(length(zu).sub(a.w), 0).toConst(),
            nn = vec3(b.x.bitAnd(1023).toFloat(), b.x.shiftRight(10).bitAnd(1023).toFloat(), b.x.shiftRight(20).toFloat()).div(511).sub(1),
            mm = b.y.bitAnd(4095).toFloat();
          If(
            b.y
              .bitAnd(4096)
              .notEqual(0)
              .or(dot(nn, zu).greaterThan(s.fern ? float(-0.02) : a.w.mul(-0.03)))
              .and(d.lessThan(t.w).or(mm.greaterThanEqual(max(d.mul(t.y).add(t.z), 1))))
              .and(s.sieht(a.xyz, a.w)),
            () => {
              const o = uint(t.x).add(atomicAdd(Z.element(platz.mul(5)), uint(6))).toConst(),
                v = instanceIndex.mul(4).toConst();
              [0, 1, 2, 0, 2, 3].forEach((e, i) => I.element(o.add(i)).assign(v.add(e)));
            },
          );
        });
      })().computeKernel([64]);
    leer.name = sieb.name = 'Häuser ' + name;
    return { m, g, args, tab, leer, sieb, da: false };
  }
  // zusammenhängenden Platz suchen
  nimm(n) {
    const p = this.orte.indexOf(null, 1);
    if (p < 0) return null;
    for (const f of this.frei)
      if (f[1] >= n) {
        const a = f[0];
        f[0] += n;
        f[1] -= n;
        if (!f[1]) this.frei.splice(this.frei.indexOf(f), 1);
        this.top = Math.max(this.top, a + n);
        return { b: this, p, a, n };
      }
    return null;
  }
  gib({ p, a, n }) {
    this.orte[p] = null;
    this.frei.push([a, n]);
    this.frei.sort((x, y) => x[0] - y[0]);
    for (let i = this.frei.length - 1; i > 0; i--) {
      const x = this.frei[i - 1],
        y = this.frei[i];
      if (x[0] + x[1] === y[0]) {
        x[1] += y[1];
        this.frei.splice(i, 1);
      }
    }
    const l = this.frei.at(-1);
    this.top = l && l[0] + l[1] === this.n ? l[0] : this.n;
  }
}
export class Haus {
  constructor(R, scene, mat, lod) {
    Object.assign(this, { R, scene, mat, lod });
    this.namen = ['bild', 'spiegel', 'schatten'];
    this.blocks = [];
    this.liste = new Map(); // Mesh → Ort im Block
    this.an = false; // Schalter: bringt auf Intel nichts, darum aus
    // Stellvertreter: das Mesh bleibt für Klicks und Dachkarte in der Szene, wird aber nicht gezeichnet
    this.still = new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide });
    this.sicht = {};
    for (const k of this.namen) {
      const s = (this.sicht[k] = new Sicht(k));
      s.fern = k === 'schatten';
      s.dir = uniform(new T.Vector3(0, 1, 0));
      s.fr = new T.Frustum();
    }
  }
  ok(m) {
    const p = m.position,
      r = m.rotation;
    return m.parent === this.scene && m.visible && !m.userData.bau && !m.children.length && !p.x && !p.y && !p.z && !r.x && !r.y && !r.z;
  }
  // Einmal je Bild: fertige Meshes aufnehmen, bewegte wieder selbst zeichnen lassen
  sync(M) {
    if (!this.R.backend.isWebGPUBackend) return;
    let neu = 2; // je Bild nur wenige, das hält die Bilder kurz
    for (const [m, o] of this.liste) {
      if (m.geometry.userData.gone || m.geometry !== o.g) {
        o.b.gib(o);
        this.liste.delete(m);
        if (m.material === this.still) m.material = this.mat;
        continue;
      }
      const da = this.an && (m.material === this.still || m.material === this.mat) && this.ok(m) && o.b.sicht.bild.da;
      if (da !== o.da) {
        o.da = da;
        if (da) m.material = this.still;
        else if (m.material === this.still) m.material = this.mat;
      }
    }
    if (!this.an) return;
    for (const n of M.values()) {
      const m = n.mesh;
      if (!neu) break;
      if (!m || this.liste.has(m) || m.material !== this.mat || !m.geometry.userData.lod?.mm || m.geometry.userData.gone || !this.ok(m)) continue;
      this.rein(m);
      neu--;
    }
  }
  rein(m) {
    const g = m.geometry,
      n = g.userData.n,
      l = g.userData.lod;
    let o = null;
    for (const b of this.blocks) if ((o = b.nimm(n))) break;
    if (!o) {
      const b = new Block(this, Math.max(BLOCK, n), g);
      this.blocks.push(b);
      o = b.nimm(n);
    }
    const b = o.b;
    o.g = g;
    o.da = false;
    b.orte[o.p] = o;
    this.liste.set(m, o);
    g.dispose(); // eigene Puffer auf der Grafikkarte freigeben
    for (const [k, w] of F) {
      const q = b.att[k],
        a = g.attributes[k];
      q.array.set(a.array, o.a * 4 * w);
      a.array = q.array.subarray(o.a * 4 * w, (o.a + n) * 4 * w); // nichts doppelt halten
      q.addUpdateRange(o.a * 4 * w, n * 4 * w);
      q.needsUpdate = true;
    }
    const P = g.attributes.position.array,
      W = g.attributes.aP.array,
      A = b.ort.array,
      B = b.art.array;
    for (let i = 0, e; i < n; i = e) {
      for (e = i + 1; e < n && W[e * 16 + 3] === W[i * 16 + 3]; e++);
      for (let q = i; q < e; q++) {
        const c = q * 12,
          x = (P[c] + P[c + 3] + P[c + 6] + P[c + 9]) / 4,
          y = (P[c + 1] + P[c + 4] + P[c + 7] + P[c + 10]) / 4,
          z = (P[c + 2] + P[c + 5] + P[c + 8] + P[c + 11]) / 4,
          // Normale aus den Diagonalen, gilt auch für Dreiecke
          ax = P[c + 6] - P[c],
          ay = P[c + 7] - P[c + 1],
          az = P[c + 8] - P[c + 2],
          bx = P[c + 9] - P[c + 3],
          by = P[c + 10] - P[c + 4],
          bz = P[c + 11] - P[c + 5];
        let r = 0,
          u = ay * bz - az * by,
          v = az * bx - ax * bz,
          w = ax * by - ay * bx,
          krumm = 0;
        const L = Math.hypot(u, v, w) || 1;
        u /= L;
        v /= L;
        w /= L;
        for (let k = 0; k < 12; k += 3) {
          const dx = P[c + k] - x,
            dy = P[c + k + 1] - y,
            dz = P[c + k + 2] - z;
          r = Math.max(r, Math.hypot(dx, dy, dz));
          krumm = Math.max(krumm, Math.abs(dx * u + dy * v + dz * w));
        }
        const art = (W[q * 16 + 3] / 32767) * 8, // ab 1,5 bewegt es sich im Wind
          weich = art >= 1.5,
          zwei = weich || e - i < 4 || l.back[q] || krumm > r * 0.02 || L < 1e-7,
          k = (o.a + q) * 4,
          h = (o.a + q) * 2,
          s = (t) => Math.round((t + 1) * 511);
        A[k] = x;
        A[k + 1] = y;
        A[k + 2] = z;
        A[k + 3] = r + (weich ? 0.4 : 0.01);
        B[h] = (s(u) | (s(v) << 10) | (s(w) << 20)) >>> 0;
        B[h + 1] = (Math.min(4095, l.mm[q]) | (zwei ? 4096 : 0) | (o.p << 16)) >>> 0;
      }
    }
    b.ort.addUpdateRange(o.a * 4, n * 4);
    b.art.addUpdateRange(o.a * 2, n * 2);
    b.ort.needsUpdate = b.art.needsUpdate = true;
    for (const k of this.namen) {
      const { args } = b.sicht[k];
      args.array.set([0, 1, o.a * 6, 0, 0], o.p * 5);
      args.addUpdateRange(o.p * 5, 5);
      args.needsUpdate = true;
    }
  }
  // Eine Sicht aussortieren, direkt vor ihrem Durchgang. s: Meter je Bildpunkt und Meter Abstand, beim Schatten Meter je Texel
  rechne(name, cam, px, k) {
    if (!this.blocks.length) return;
    const s = this.sicht[name];
    if (cam.matrixWorldAutoUpdate) cam.updateMatrixWorld();
    s.auf(cam);
    s.fr.setFromProjectionMatrix(s.vp.value, this.R.coordinateSystem);
    if (s.fern) s.dir.value.setFromMatrixColumn(cam.matrixWorld, 2);
    for (const b of this.blocks) {
      const v = b.sicht[name],
        t = v.tab.array,
        zug = [];
      // Der Index entsteht beim ersten Zeichnen, vorher darf kein Rechenschritt daran
      if (!v.da) continue;
      for (let p = 1; p < PLATZ; p++) {
        const o = b.orte[p],
          i = p * 4;
        t[i + 3] = -1;
        if (!o?.da) continue;
        SP.copy(o.g.boundingSphere);
        if (!s.fr.intersectsSphere(SP)) continue;
        const l = o.g.userData.lod,
          f = k * (o.g.userData.grob || 1) * px * 1000;
        t[i] = o.a * 6;
        t[i + 1] = s.fern ? 0 : f;
        t[i + 2] = s.fern ? f : 0;
        t[i + 3] = !k ? 1e9 : s.fern ? (px < l.b * 0.6 ? 1e9 : 0) : (l.b * 0.6) / px;
        zug.push([s.fern ? 0 : SP.center.distanceToSquared(s.auge.value), p * 20]);
      }
      zug.sort((x, y) => x[0] - y[0]);
      v.g.indirectOffset = zug.map((z) => z[1]);
      v.tab.needsUpdate = true;
      if (!zug.length) continue;
      this.R.compute(v.leer);
      this.R.compute(v.sieb, [Math.ceil(b.top / 64), 1, 1]);
    }
  }
  // Welche Sicht gerade gezeichnet wird. Neue Blöcke zeigen sich einmal leer, damit ihre Puffer entstehen
  nur(name) {
    for (const b of this.blocks)
      for (const k of this.namen) {
        const v = b.sicht[k];
        if (!v.da && name === 'bild') {
          v.m.visible = true;
          v.m.layers.set(0);
          v.g.indirectOffset = [];
          v.m.onAfterRender = () => {
            v.da = true;
            v.m.onAfterRender = () => {};
            if (k === 'schatten') {
              v.m.layers.set(EBENE);
              v.m.castShadow = true;
            }
          };
        } else if (v.da) v.m.visible = k === name || k === 'schatten';
        else v.m.visible = false;
      }
  }
  sonne(l) {
    l.shadow.camera.layers.enable(EBENE);
    l.updateMatrixWorld();
    l.target.updateMatrixWorld();
    l.shadow.updateMatrices(l);
    return l.shadow.camera;
  }
  // Zum Messen
  async zahl(name) {
    let q = 0;
    for (const b of this.blocks) {
      const v = b.sicht[name];
      if (!v.da) continue;
      const a = new Uint32Array(await this.R.getArrayBufferAsync(v.args));
      for (const o of v.g.indirectOffset) q += a[o / 4] / 6;
    }
    return q;
  }
}
