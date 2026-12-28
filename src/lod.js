// Fernansicht: jedes Bauwerk wird einmal aus vielen Richtungen mit Flächennummern gerendert. Danach stehen die
// Flächen nach sichtbarer Größe sortiert im Index, und je Entfernung wird nur so viel davon gezeichnet, wie man sieht.
// Alle Ansichten eines Bauwerks liegen als Kacheln in einem Bild, ausgezählt wird mit Compute, gelesen ohne zu warten.
import * as T from '../vendor/three.webgpu.js';
import {
  Fn,
  If,
  Loop,
  atomicAdd,
  atomicLoad,
  atomicStore,
  attribute,
  float,
  globalId,
  instanceIndex,
  max,
  positionGeometry,
  storage,
  texture,
  textureLoad,
  uint,
  uniform,
  uniformArray,
  varying,
  vec2,
  vec3,
  vec4,
  vertexIndex,
} from '../vendor/three.tsl.js';
import { WL } from './shade.js';
import { STUFE } from './mass.js';
const BW = 2048, // Bild mit den Kacheln
  BH = 1024,
  RT = 1024, // größte Kachel
  MAX = 1 << 18, // so viele Flächen darf ein Bauwerk haben
  CNT = 1 << 20, // Zähler: Kacheln mal Flächen
  FINE = STUFE ? 0.032 : 0.016, // gröber heißt mehr Ansichten je Bild, darum auf großen Karten viermal so schnell fertig
  SIDE = 16, // so viele Ansichten prüft Runde 2
  ROUGH = STUFE ? 200 : 60, // mm: gröbste Stufe, gegen die auf Lücken geprüft wird
  KEPT = STUFE ? 260 : 150, // mm: so lange bleiben Flächen, ohne die eine Lücke auffiele
  VIEWS = [];
for (const [e, n, o] of [
  [0.09, 8, 0],
  [0.55, 8, 0.5],
  [1.05, 5, 0.2],
  [-0.35, 4, 0.5],
])
  for (let i = 0; i < n; i++) VIEWS.push([((i + o) / n) * Math.PI * 2, e]);
export class Lod {
  constructor(R) {
    this.R = R;

    this.jobs = [];
    this.da = []; // ausgezählt, wartet aufs Sortieren
    this.k = 0.5; // so viele Bildpunkte breit muss eine Fläche sein
    this.px = 0.001; // Bildpunkt in Metern je Meter Abstand
    this.shadow = 0.02; // Texel der Schattenkarte in Metern
    this.eye = new T.Vector3();
    this.cam = new T.OrthographicCamera(); // wird nicht benutzt, die Ansichten stecken im Material
    this.sc = new T.Scene();
    this.sc.matrixWorldAutoUpdate = false;
    const me = this;
    this.before = function (r, s, c, g) {
      if (!me.imSchatten) g.setDrawRange(0, me.count(g, this, c));
    };
    // Der Schattendurchlauf läuft mitten im ersten Zeichenaufruf des Bildes, darum danach zurückstellen
    this.beforeShadow = function (r, o, c, sc, g) {
      me.kept = g.drawRange.count;
      g.setDrawRange(0, me.enough(g, me.shadow));
      me.imSchatten = true; // three ruft gleich noch onBeforeRender mit der Sonnenkamera, die stünde viel zu weit weg
    };
    this.afterShadow = function (r, o, c, sc, g) {
      g.setDrawRange(0, me.kept);
      me.imSchatten = false;
    };
  }
  // Bild, Zähler und Rechenschritte entstehen erst beim ersten Bauwerk
  init() {
    this.gpu = !!this.R.backend.isWebGPUBackend; // erst nach R.init() bekannt
    const rt = () => {
        // WebGL 2 kann ganzzahlige Bilder hier nicht löschen, dort steht die Nummer als Kommazahl
        const t = new T.RenderTarget(BW, BH, {
          ...(this.gpu ? { type: T.UnsignedIntType, format: T.RedIntegerFormat } : { type: T.FloatType, format: T.RedFormat }),
          minFilter: T.NearestFilter,
          magFilter: T.NearestFilter,
          generateMipmaps: false,
        });
        if (this.gpu) t.depthTexture = new T.DepthTexture(BW, BH, T.FloatType);
        return t;
      },
      buf = (n) => new T.StorageBufferAttribute(new Uint32Array(n), 1),
      u = (this.u = {
        s: uniform(1, 'uint'),
        cols: uniform(1, 'uint'),
        first: uniform(0, 'uint'),
        tiles: uniform(1, 'uint'),
        n: uniform(1, 'uint'),
        step: uniform(1, 'uint'),
        far: uniform(0),
        fresh: uniform(1, 'uint'),
        low: uniform(WL),
        mid: uniform(new T.Vector3()),
        rad: uniform(1),
      });
    this.rt = [rt(), rt()];
    // je Fläche: Zähler je Kachel, Höchstwert aller Ansichten, Lückentreffer
    this.cnt = buf(CNT);
    this.top = buf(MAX);
    this.hole = buf(MAX);
    // Blickrichtungen: rechts, oben, zur Kamera
    const ax = [[], [], []];
    for (const [a, e] of VIEWS) {
      const s = Math.sin(a),
        c = Math.cos(a),
        S = Math.sin(e),
        C = Math.cos(e);
      ax[0].push(new T.Vector4(c, 0, -s));
      ax[1].push(new T.Vector4(-s * S, C, -c * S));
      ax[2].push(new T.Vector4(s * C, S, c * C));
    }
    const [ri, up, to] = ax.map((l) => uniformArray(l, 'vec4')),
      m = (this.mat = Object.assign(new T.NodeMaterial(), { name: 'fernansicht' })),
      i = instanceIndex.add(u.first),
      d = positionGeometry.sub(u.mid),
      // Flächennummer in 24 Bit, darüber die Helligkeit
      id = varying(
        vertexIndex
          .div(4)
          .add(1)
          .bitOr(
            uint(
              attribute('color', 'vec4')
                .rgb.dot(vec3(0.3, 0.6, 0.1))
                .sqrt()
                .saturate()
                .mul(255),
            ).shiftLeft(24),
          ),
        'vId',
      ).setInterpolation('flat'),
      y = varying(positionGeometry.y);
    m.side = T.DoubleSide;
    m.fog = false;
    m.vertexNode = Fn(() => {
      const t = vec2(instanceIndex.mod(u.cols), instanceIndex.div(u.cols)),
        p = vec2(d.dot(ri.element(i).xyz), d.dot(up.element(i).xyz))
          .div(u.rad)
          .mul(0.5)
          .add(0.5),
        q = t.add(p).mul(float(u.s)).div(vec2(BW, BH));
      return vec4(
        q.x.mul(2).sub(1),
        q.y.mul(-2).add(1),
        u.rad
          .add(1)
          .sub(d.dot(to.element(i).xyz))
          .div(u.rad.mul(2).add(2)),
        1,
      );
    })();
    m.fragmentNode = Fn(() => {
      y.lessThan(u.low).discard();
      return this.gpu ? id : float(id.bitAnd(0xffffff));
    })();
    this.me = new T.Mesh(new T.BufferGeometry(), m);
    this.me.frustumCulled = this.me.matrixAutoUpdate = false;
    this.sc.add(this.me);
    if (!this.gpu) return;
    const cnt = storage(this.cnt, 'uint', CNT).toAtomic(),
      [a, b] = this.rt.map((r) => texture(r.texture)),
      [za, zb] = this.rt.map((r) => texture(r.depthTexture)),
      // jeder Bildpunkt zählt für seine Fläche
      tally = (gap) =>
        Fn(() => {
          const p = globalId.xy,
            A = textureLoad(a, p).r.toVar(),
            q = A.bitAnd(0xffffff).toVar();
          If(q.greaterThan(0), () => {
            const t = p.y.div(u.s).mul(u.cols).add(p.x.div(u.s)),
              hit = () => void atomicAdd(cnt.element(t.mul(u.step).add(q.sub(1))), 1);
            if (!gap) return hit();
            // Lücke: ohne die Fläche sähe man weit dahinter, ins Leere oder auf etwas deutlich Helleres (dunkle Fugen stören aus der Nähe nicht)
            const B = textureLoad(b, p).r.toVar(),
              o = B.bitAnd(0xffffff).toVar();
            If(
              q.notEqual(o).and(
                o
                  .equal(0)
                  .or(textureLoad(zb, p).r.sub(textureLoad(za, p).r).greaterThan(u.far))
                  .or(float(B.shiftRight(24)).greaterThan(float(A.shiftRight(24)).mul(1.25)))
                  // von sehr weit oben fallen ganze Ziegelreihen weg, darunter liegen dunkle Bretter
                  .or(STUFE ? float(A.shiftRight(24)).greaterThan(float(B.shiftRight(24)).mul(1.6)) : false),
              ),
              hit,
            );
          });
        })().computeKernel([8, 8]),
      // Kacheln zusammenfassen und die Zähler leeren
      fold = (to, gap) =>
        Fn(() => {
          const i = instanceIndex,
            e = storage(to, 'uint', MAX).element(i),
            v = e.mul(uint(1).sub(u.fresh)).toVar();
          If(i.lessThan(u.n), () => {
            Loop({ start: uint(0), end: u.tiles, type: 'uint', condition: '<' }, ({ i: t }) => {
              const c = cnt.element(t.mul(u.step).add(i)),
                x = atomicLoad(c).toVar();
              v.assign(gap ? v.add(x) : max(v, x));
              atomicStore(c, 0);
            });
            e.assign(v);
          });
        })().computeKernel([64]);
    this.tally = [tally(false), tally(true)];
    this.fold = [fold(this.top, false), fold(this.hole, true)];
  }
  // Beim Laden alle Programme bestellen, sonst übersetzt sie die Grafikkarte erst im ersten Bild danach (Intel: über eine Sekunde).
  // geo: Steinchen aus W.warm. Gibt ein Promise zurück, vorher darf tick nicht laufen
  vor(geo) {
    this.init();
    const { R } = this;
    if (!this.gpu) return Promise.resolve();
    const old = R.getRenderTarget(),
      cc = R.getClearColor(new T.Color()),
      ca = R.getClearAlpha();
    R.setClearColor(0, 0);
    this.me.geometry = geo;
    this.me.count = 1;
    this.shot(geo, Infinity, this.rt[0]);
    R.setRenderTarget(old);
    R.setClearColor(cc, ca);
    return R.compileComputeAsync([...this.tally, ...this.fold]);
  }
  // Mesh anmelden: Reihenfolge wird im Leerlauf bestimmt
  add(mesh) {
    const g = mesh.geometry;
    if (!g.userData.n || !g.attributes.aP || mesh.userData.bau || mesh.onBeforeRender === this.before) return;
    mesh.onBeforeRender = this.before;
    mesh.onBeforeShadow = this.beforeShadow;
    mesh.onAfterShadow = this.afterShadow;
    if (g.userData.lod) return;
    this.jobs.push((g.userData.lod = { g, v: 0, end: VIEWS.length }));
    // schon wieder abgerissen: nicht mehr messen, sonst käme es noch einmal auf die Grafikkarte und bliebe dort
    g.addEventListener('dispose', () => (this.jobs = this.jobs.filter((o) => o.g !== g)));
  }
  scan(scene) {
    scene.traverse((o) => o.isMesh && !o.isInstancedMesh && this.add(o));
  }
  // Wie viele Indizes reichen, wenn ein Bildpunkt s Meter groß ist?
  enough(g, s, k = this.k) {
    const l = g.userData.lod;
    if (!l?.ok || s < l.b * 0.6 || !k) return Infinity;
    // ohne Lückensuche (WebGL 2) vorsichtiger weglassen
    const t = Math.max(1, k * (this.gpu ? 1 : 0.55) * (g.userData.grob || 1) * s * 1000),
      c = l.cnt;
    let a = 0,
      b = c.length;
    while (a < b) {
      const m = (a + b) >> 1;
      c[m] >= t ? (a = m + 1) : (b = m);
    }
    return (a || 1) * 6; // nie ganz leer, ein leerer Zeichenaufruf kostet genauso viel
  }
  count(g, m, c) {
    if (!g.userData.lod?.ok) return Infinity;
    const b = g.boundingBox,
      e = this.eye.setFromMatrixPosition(c.matrixWorld);
    if (m.position.x || m.position.z) e.sub(m.position);
    const x = Math.max(b.min.x - e.x, 0, e.x - b.max.x),
      y = Math.max(b.min.y - e.y, 0, e.y - b.max.y),
      z = Math.max(b.min.z - e.z, 0, e.z - b.max.z);
    return this.enough(g, Math.hypot(x, y, z) * this.px);
  }
  // Ein paar Ansichten rendern und auf der Grafikkarte auszählen; gelesen werden je Bauwerk nur zweimal die Zähler.
  // Runde 1 misst die sichtbare Größe. Runde 2 sucht Flächen, ohne die eine Lücke auffiele, die bleiben.
  tick(n = 3, gemach) {
    // Sortieren kostet je Bau einige Millisekunden, das bekommt sein eigenes Bild
    if (this.da.length) {
      const t0 = performance.now();
      do this.da.shift()();
      while (this.da.length && !gemach && performance.now() - t0 < 4);
      if (gemach) return;
    }
    // Große Karten: mehrere je Bild. Hunderte Häuser ungemessen in voller Feinheit zu zeichnen kostet weit mehr als das Messen
    if (STUFE && !gemach) for (let i = 0, t0 = performance.now(); i < 11 && performance.now() - t0 < 4; i++) this.eins(4);
    this.eins(n);
  }
  eins(n) {
    if (!this.jobs.length) return;
    this.jobs = this.jobs.filter((o) => !o.g.userData.gone);
    const j = this.jobs.find((o) => o.v < o.end);
    if (!j) return;
    if (!this.rt) this.init();
    const g = j.g,
      b = g.boundingSphere,
      N = g.userData.n,
      { R, u, rt } = this;
    if (N > MAX) return void (g.userData.gone = true);
    if (!j.b) {
      j.b = Math.max(FINE, (b.radius * 2) / RT);
      j.s = Math.min(RT, Math.ceil((b.radius * 2) / j.b));
    }
    const cols = Math.floor(BW / j.s),
      size = Math.min(cols * Math.floor(BH / j.s), Math.floor(CNT / N)),
      old = R.getRenderTarget(),
      ac = R.autoClear,
      cc = R.getClearColor(new T.Color()),
      ca = R.getClearAlpha();
    R.setClearColor(0, 0);
    R.autoClear = true;
    this.me.geometry = g;
    // three wirft das Programm weg, sobald das letzte Haus damit abgerissen ist. Ein Dreieck ohne Fläche hält es fest
    if (!this.halt) {
      const h = new T.BufferGeometry();
      for (const k of ['position', 'color']) {
        const { array: A, itemSize: n, normalized: z } = g.attributes[k];
        h.setAttribute(k, new T.BufferAttribute(new A.constructor(3 * n), n, z));
      }
      h.setIndex([0, 0, 0]);
      this.halt = new T.Mesh(h, this.mat);
      this.halt.frustumCulled = this.halt.matrixAutoUpdate = false;
      this.sc.add(this.halt);
    }
    u.low.value = g.userData.tief ?? WL; // drehende Teile messen von ihrer Achse aus
    u.mid.value.copy(b.center);
    u.rad.value = b.radius;
    u.s.value = j.s;
    u.cols.value = cols;
    u.n.value = u.step.value = N;
    u.far.value = 0.12 / (b.radius * 2 + 2);
    for (let left = Math.max(n, (n * 30000) / N) / (j.two ? 2 : 1); left > 0 && j.v < j.end;) {
      const t = Math.min(size, j.end - j.v, Math.ceil(left));
      u.first.value = j.v;
      u.tiles.value = this.me.count = t;
      u.fresh.value = j.v ? 0 : 1;
      this.shot(g, Infinity, rt[0]);
      if (j.two) this.shot(g, j.two, rt[1]);
      if (this.gpu) {
        const q = +!!j.two;
        R.compute(this.tally[q], [Math.ceil((Math.min(t, cols) * j.s) / 8), Math.ceil((Math.ceil(t / cols) * j.s) / 8), 1]);
        R.compute(this.fold[q], [Math.ceil(N / 64), 1, 1]);
      } else this.hand(j, t, cols);
      j.v += t;
      left -= t;
      if (!this.gpu) break;
    }
    if (this.gpu && j.v >= j.end)
      this.read(
        j,
        R.getArrayBufferAsync(j.two ? this.hole : this.top, null, 0, N * 4).then((d) => new Uint32Array(d)),
      );
    R.setRenderTarget(old);
    R.setClearColor(cc, ca);
    R.autoClear = ac;
  }
  shot(g, count, rt) {
    g.setDrawRange(0, count);
    this.R.setRenderTarget(rt);
    this.R.render(this.sc, this.cam);
  }
  // Ohne WebGPU gibt es kein Compute: Bild ohne Warten zurücklesen und hier auszählen, die Lückensuche entfällt
  hand(j, t, cols) {
    const n = j.g.userData.n,
      s = j.s,
      w = Math.min(t, cols) * s,
      h = Math.ceil(t / cols) * s,
      last = j.v + t >= j.end;
    j.sum ??= new Uint32Array(n);
    // Zeile 0 ist in WebGL unten
    const p = this.R.readRenderTargetPixelsAsync(this.rt[0], 0, BH - h, w, h).then((d) => {
      const c = new Uint32Array(n * t);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const q = d[y * w + x];
          if (q) c[(cols * (((h - 1 - y) / s) | 0) + ((x / s) | 0)) * n + q - 1]++;
        }
      for (let i = 0; i < c.length; i++) if (c[i] > j.sum[i % n]) j.sum[i % n] = c[i];
      return j.sum;
    });
    j.wait = Promise.all([j.wait, p]);
    if (last)
      this.read(
        j,
        j.wait.then(() => j.sum),
      );
  }
  read(j, get) {
    const g = j.g;
    get
      .then((a) => new Promise((r) => this.da.push(() => r(a))))
      .then((a) => {
        if (g.userData.gone) return;
        if (j.two) j.hole = a;
        else j.max = a;
        this.sort(j);
        j.ok = true;
        if (j.two || !this.gpu) {
          j.max = j.px = null;
          this.jobs = this.jobs.filter((o) => o !== j);
        } else {
          j.two = this.enough(g, ROUGH / 1000, 1) || 6;
          j.ok = false;
          j.v = 0;
          j.end = SIDE;
        }
      })
      .catch((e) => {
        console.warn('Fernansicht', e);
        g.userData.gone = true;
      });
  }
  sort(j) {
    const g = j.g;
    if (g.userData.gone || !g.index) return;
    const n = j.max.length,
      M = 4096,
      h = new Uint32Array(M + 1),
      P = g.attributes.position.array,
      A = g.attributes.aP.array,
      K = j.max,
      len = (a, b) => Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]);
    if (j.two) {
      for (let i = 0; i < n; i++) if (j.hole[i] > 2 + 1.2 * j.px[i]) K[i] = Math.max(K[i], KEPT * (STUFE ? g.userData.grob || 1 : 1));
      j.hole = j.px = null;
    } else {
      j.px = K.slice();
      // Maß in Millimetern: Hauptflächen eines Bauteils zählen nach Fläche, schmale Seiten nach sichtbarer Breite
      const bb = j.b * j.b,
        wd = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const o = i * 12;
        wd[i] = (K[i] * bb) / Math.max(len(o, o + 3), len(o + 3, o + 6), len(o + 6, o + 9), len(o + 9, o), 0.01);
      }
      for (let i = 0, e; i < n; i = e) {
        let best = wd[i];
        for (e = i + 1; e < n && A[e * 16 + 3] === A[i * 16 + 3]; e++) best = Math.max(best, wd[e]);
        for (let q = i; q < e; q++) K[q] = K[q] && Math.max(1, (wd[q] > best * 0.6 ? Math.sqrt(K[q] * bb) * 1.5 : wd[q]) * 1000);
      }
    }
    // stabil nach Größe sortieren (Zählsortierung)
    for (let i = 0; i < n; i++) h[M - Math.min(M - 1, K[i])]++;
    for (let i = 1; i <= M; i++) h[i] += h[i - 1];
    const I = g.index.array,
      c = new Uint16Array(n);
    for (let i = 0; i < n; i++) {
      const v = Math.min(M - 1, K[i]),
        p = h[M - 1 - v]++,
        a = i * 4,
        o = p * 6;
      c[p] = v;
      I[o] = I[o + 3] = a;
      I[o + 1] = a + 1;
      I[o + 2] = I[o + 4] = a + 2;
      I[o + 5] = a + 3;
    }
    g.index.needsUpdate = true;
    j.cnt = c;
  }
}
