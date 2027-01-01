// Aussortieren auf der Grafikkarte: Rechenschritte prüfen jede Instanz und schreiben die sichtbaren dicht hintereinander in Puffer,
// gezeichnet wird mit indirekten Aufrufen. Nur WebGPU, unter WebGL 2 nimmt jeder seinen einfachen Weg.
// Eine Sicht ist eine Kamera (Bild, Schatten, Spiegel) mit eigenen Zählern. Je Stufe ein Zug: dieselbe Instanz darf zwischen mehreren wählen.
//   const s = new Sicht('bild'), z = s.zug(geo, 5000, ['iA', 'iB']);      z.geo zeichnen, attribute('iA', 'vec4') lesen
//   s.schritt(Fn(() => { If(s.sieht(ort, radius), () => z.an(vec4(..), vec4(..))) }), anzahl, 'Name');
//   je Bild: s.auf(cam); s.rechne(R);
import * as T from '../vendor/three.webgpu.js';
import { Fn, If, abs, atomicAdd, atomicStore, instanceIndex, int, storage, uint, uniform, vec4 } from '../vendor/three.tsl.js';
const MAX = 64; // Züge je Sicht
// main.js setzt an, solange das Ladebild steht: nimmt ein Promise und wartet mit dem Zeigen darauf.
// Übersetzt die Grafikkarte ein Programm, auf das ein Bild wartet, zeigt der Browser so lange gar nichts Neues, auch das Ladebild steht
export const laden = { an: null };
export class Sicht {
  constructor(name) {
    this.name = name;
    this.n = 0;
    // je Zug fünf Zahlen: Ecken, Instanzen, erste Ecke, Grundwert, erste Instanz. Darf auch von außen beschrieben werden
    this.args = new T.IndirectStorageBufferAttribute(MAX * 5, 1);
    this.zahl = storage(this.args, 'uint', MAX * 5).toAtomic();
    this.vp = uniform(new T.Matrix4());
    this.auge = uniform(new T.Vector3());
    this.rand = uniform(new T.Vector2()); // so viel ragt eine Kugel mit Radius 1 über den Bildrand
    this.leer = Fn(() => {
      atomicStore(this.zahl.element(instanceIndex.mul(5).add(1)), uint(0));
    })().compute(MAX);
    this.leer.name = 'Sieb ' + name;
    this.knoten = [this.leer];
  }
  auf(cam) {
    const P = cam.projectionMatrix.elements;
    this.vp.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert());
    this.auge.value.setFromMatrixPosition(cam.matrixWorld);
    if (cam.isOrthographicCamera) this.rand.value.set(P[0], P[5]);
    else this.rand.value.set(Math.hypot(P[0], P[8] + 1), Math.hypot(P[5], P[9] + 1));
  }
  // Kugel im Bild? Nahe und ferne Ebene zählen nicht
  sieht(p, r) {
    const c = this.vp.mul(vec4(p, 1)).toConst(),
      m = this.rand.mul(r).add(c.w).toConst();
    return abs(c.x).lessThan(m.x).and(abs(c.y).lessThan(m.y));
  }
  // Ein Zug: Geometrie mit den Puffern der sichtbaren Instanzen. platz = so viele gehen höchstens
  zug(geo, platz, namen) {
    const i = this.n++,
      g = new T.InstancedBufferGeometry(),
      A = this.args.array;
    if (i >= MAX) throw Error('Sieb voll: ' + this.name);
    for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    g.setIndex(geo.index);
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e4);
    g.instanceCount = 1; // die echte Zahl kennt nur die Grafikkarte
    const puf = namen.map((k) => {
      const a = new T.StorageInstancedBufferAttribute(platz, 4);
      g.setAttribute(k, a);
      return storage(a, 'vec4', platz);
    });
    A[i * 5] = geo.index.count;
    g.setIndirect(this.args, i * 20);
    this.args.needsUpdate = true;
    return {
      geo: g,
      nr: i,
      an: (...d) => {
        const n = atomicAdd(this.zahl.element(int(i * 5 + 1)), uint(1)).toConst();
        If(n.lessThan(uint(platz)), () => {
          d.forEach((v, j) => puf[j].element(n).assign(v));
        });
      },
    };
  }
  schritt(f, anzahl, name) {
    const k = f().compute(anzahl);
    k.name = name;
    this.knoten.push(k);
    return k;
  }
  rechne(R) {
    if (!this.n || this.offen) return;
    // hinter dem Ladebild entstehen die Programme nebenher, bis dahin ist nichts zu sehen
    if (this.offen === undefined && laden.an) {
      this.offen = true;
      const f = () => (this.offen = false);
      return void laden.an(R.compileComputeAsync(this.knoten).then(f, f));
    }
    this.offen = false;
    R.compute(this.knoten);
  }
  // Nur zum Messen: Instanzen und Dreiecke je Zug
  async liste(R) {
    const A = new Uint32Array(await R.getArrayBufferAsync(this.args));
    return Array.from({ length: this.n }, (_, i) => ({ inst: A[i * 5 + 1], tris: (A[i * 5] / 3) * A[i * 5 + 1] }));
  }
}
