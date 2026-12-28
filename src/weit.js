// Große Karten von weitem: ruhende Bauwerke einer Zelle liegen zusätzlich in einem gemeinsamen Mesh, denn jeder einzelne
// Zeichenaufruf kostet den Hauptfaden etwa 20 µs. Es enthält nur die Flächen, die lod.js auf diesen Abstand ohnehin noch zeichnet,
// darum sieht man den Wechsel nicht. Die Bauwerke selbst bleiben, wie sie sind. Je Bild: vor() tauscht, nach() tauscht zurück.
import * as T from '../vendor/three.webgpu.js';
import { entlasse } from './geo.js';
import { SIZE, STUFE } from './mass.js';
import { WL } from './shade.js';
import { sea } from './sea.js';
const ZELLE = 48,
  GROB = STUFE === 2 ? 150 : 120, // mm: kleinere Flächen fehlen im gemeinsamen Mesh
  LANG = 70, // längere Mauern und Wege bleiben einzeln
  W8 = 8, // Raster für den Abstand zum Wasser in Metern
  RN = SIZE / W8,
  NAMEN = ['position', 'normal', 'color', 'aP'];
export class Weit {
  constructor(scene, mat, lod, ter) {
    Object.assign(this, { scene, mat, lod, ter });
    this.Z = new Map(); // Zelle: { L: [[Mesh, Geometrie]], m: Mesh, an }
    this.weg = [];
    this.be = lod.R.backend;
    this.offen = [];
    this.nr = 0; // Stand des Wasserrasters
  }
  taugt(o) {
    const g = o.geometry,
      l = g?.userData.lod;
    return o.isMesh && !o.isInstancedMesh && o.material === this.mat && o.visible && !o.children.length && !o.position.x && !o.position.y && !o.position.z && !o.rotation.y && l?.ok && l.cnt && !g.userData.weit && !g.userData.gone;
  }
  // Im Leerlauf: Zellen suchen, deren Bauwerke sich geändert haben, und je Aufruf eine davon neu bauen
  ruhe(ms) {
    if (this.werk) {
      const t0 = performance.now();
      let z;
      do z = this.werk.next();
      while (!z.done && performance.now() - t0 < 2.5);
      if (z.done) this.werk = null;
      return;
    }
    if (!this.offen.length) {
      if (ms < (this.next || 0)) return;
      this.next = ms + 1500;
      const N = new Map();
      for (const o of this.scene.children) {
        if (!this.taugt(o)) continue;
        const b = o.geometry.boundingBox;
        if (Math.max(b.max.x - b.min.x, b.max.z - b.min.z) > LANG) continue;
        const k = Math.floor((b.min.x + b.max.x) / 2 / ZELLE) + '|' + Math.floor((b.min.z + b.max.z) / 2 / ZELLE);
        N.get(k)?.push(o) ?? N.set(k, [o]);
      }
      for (const k of this.Z.keys()) if (!N.has(k)) this.los(k);
      for (const [k, L] of N) {
        const z = this.Z.get(k);
        if (!z || z.L.length !== L.length || L.some((o, i) => z.L[i][0] !== o || z.L[i][1] !== o.geometry)) this.offen.push([k, L]);
      }
      this.wasser();
      return;
    }
    const [k, L] = this.offen.pop();
    this.los(k);
    if (L.length > 1 && L.every((o) => o.parent === this.scene && this.taugt(o))) this.werk = this.baue(k, L);
  }
  los(k) {
    const z = this.Z.get(k);
    if (!z) return;
    this.Z.delete(k);
    entlasse(z.m);
  }
  // In Häppchen, nach jedem yield darf ein neues Bild kommen. Wird unterwegs eines der Bauwerke angefasst, gilt es nicht mehr
  *baue(k, L) {
    const vorher = L.map((o) => o.geometry),
      gilt = () => L.every((o, i) => o.parent === this.scene && o.geometry === vorher[i]);
    const M = 4096,
      h = new Uint32Array(M + 1),
      Q = L.map((o) => {
        const g = o.geometry,
          f = g.userData.grob || 1,
          c = g.userData.lod.cnt;
        let n = 0;
        while (n < c.length && c[n] / f >= GROB) n++;
        for (let i = 0; i < n; i++) h[M - Math.min(M - 1, (c[i] / f) | 0)]++;
        return { g, c, f, n };
      }),
      n = Q.reduce((a, q) => a + q.n, 0);
    if (!n) return;
    for (let i = 1; i <= M; i++) h[i] += h[i - 1];
    const g = new T.BufferGeometry(),
      A = NAMEN.map((a) => {
        const { array: s, itemSize: w, normalized } = L[0].geometry.attributes[a],
          b = new T.BufferAttribute(new s.constructor(n * 4 * w), w, normalized);
        g.setAttribute(a, b);
        return b;
      }),
      cnt = new Uint16Array(n),
      I = new Uint32Array(n * 6);
    for (const q of Q) {
      const S = NAMEN.map((a) => q.g.attributes[a].array),
        J = q.g.index.array;
      for (let i = 0; i < q.n; i++) {
        if (i % 1500 === 1499) {
          yield;
          if (!gilt()) return;
        }
        const v = Math.min(M - 1, (q.c[i] / q.f) | 0),
          p = h[M - 1 - v]++,
          e = J[i * 6];
        cnt[p] = v;
        for (let a = 0; a < 4; a++) {
          const w = A[a].itemSize,
            D = A[a].array,
            s = S[a];
          for (let j = 0, d = p * 4 * w, u = e * w; j < 4 * w; j++) D[d + j] = s[u + j];
        }
      }
    }
    yield;
    if (!gilt()) return;
    for (let i = 0; i < n; i++) {
      const o = i * 6,
        a = i * 4;
      I[o] = I[o + 3] = a;
      I[o + 1] = a + 1;
      I[o + 2] = I[o + 4] = a + 2;
      I[o + 5] = a + 3;
    }
    g.setIndex(new T.BufferAttribute(I, 1));
    g.boundingBox = L.reduce((b, o) => b.union(o.geometry.boundingBox), new T.Box3());
    g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere());
    Object.assign(g.userData, { n, weit: true, lod: { g, ok: true, cnt, b: 0 } });
    const m = new T.Mesh(g, this.mat);
    m.castShadow = m.receiveShadow = true;
    m.visible = false;
    m.raycast = () => {};
    this.lod.add(m);
    this.scene.add(m);
    this.Z.set(k, { L: L.map((o) => [o, o.geometry]), m });
  }
  // Nach der Wahl der Kamera, vor Spiegel und Bild
  vor(cam) {
    const e = this.lod.eye.setFromMatrixPosition(cam.matrixWorld);
    for (const [k, z] of this.Z) {
      if (!z.L.every(([o, g]) => o.parent === this.scene && o.geometry === g && o.material === this.mat && o.visible && !o.position.x && !o.position.y && !o.position.z)) {
        this.los(k); // hier wird gebaut oder gezogen
        continue;
      }
      if (z.m.geometry.boundingBox.distanceToPoint(e) * this.lod.px * this.lod.k * 1000 < GROB) continue;
      z.m.visible = true;
      this.weg.push(z.m);
      for (const [o] of z.L) o.visible = false;
    }
  }
  nach() {
    for (const m of this.weg) {
      m.visible = false;
      // Liegt alles auf der Grafikkarte, braucht es niemand mehr im Hauptspeicher
      const { attributes: A, index: I, userData: u } = m.geometry,
        L = [...Object.values(A), I];
      if (u.oben || !L.every((a) => this.be.get(a)?.buffer)) continue;
      u.oben = true;
      for (const a of L) a.array = new a.array.constructor(0);
    }
    for (const z of this.Z.values()) for (const [o] of z.L) o.visible = true;
    this.weg.length = 0;
  }
  // Abstand zum nächsten Wasser, je Feld in Metern
  wasser() {
    const { H, N } = { H: this.ter.H, N: SIZE * 2 + 1 },
      A = new Float32Array(RN * RN).fill(1e4),
      s = W8 * 2;
    for (let j = 0; j < RN; j++)
      for (let i = 0; i < RN; i++) {
        if (sea.on && (!i || !j || i === RN - 1 || j === RN - 1)) A[j * RN + i] = 0;
        for (let v = 0; v <= s && A[j * RN + i]; v += 2) for (let u = 0; u <= s; u += 2) if (H[(j * s + v) * N + i * s + u] < WL) A[j * RN + i] = 0;
      }
    // zweimal darüber, hin und zurück
    const zieh = (a, i, j, w) => {
      if (i >= 0 && j >= 0 && i < RN && j < RN) A[a] = Math.min(A[a], A[j * RN + i] + w);
    };
    for (const d of [1, -1])
      for (let q = 0; q < RN * RN; q++) {
        const a = d > 0 ? q : RN * RN - 1 - q,
          i = a % RN,
          j = (a / RN) | 0;
        zieh(a, i - d, j, W8);
        zieh(a, i, j - d, W8);
        zieh(a, i - d, j - d, W8 * 1.4);
        zieh(a, i + d, j - d, W8 * 1.4);
      }
    if (this.A?.every((v, i) => v === A[i])) return;
    this.A = A;
    this.nr++;
  }
  // Was sich im Wasser der Höhe WL nicht spiegeln kann, weil es zu weit weg steht. Von weit oben ist das fast alles
  trocken(cam) {
    if (!this.A) return [];
    const e = this.lod.eye.setFromMatrixPosition(cam.matrixWorld),
      E = Math.max(0.5, e.y - WL),
      q = (v) => Math.min(RN - 1, Math.max(0, Math.floor((v + SIZE / 2) / W8)));
    return this.scene.children.filter((o) => {
      const g = o.geometry,
        b = g?.boundingBox;
      if (!o.visible || o.material !== this.mat || o.isInstancedMesh || !b || o.position.x || o.position.z) return false;
      let w = g.userData.wasser;
      if (w?.[0] !== this.nr) {
        w = g.userData.wasser = [this.nr, 1e4];
        for (let j = q(b.min.z), a = q(b.max.z); j <= a; j++) for (let i = q(b.min.x), c = q(b.max.x); i <= c; i++) w[1] = Math.min(w[1], this.A[j * RN + i]);
      }
      const h = Math.max(0, b.max.y - WL),
        D = Math.hypot(Math.max(Math.abs(b.min.x - e.x), Math.abs(b.max.x - e.x)), Math.max(Math.abs(b.min.z - e.z), Math.abs(b.max.z - e.z)));
      return w[1] - 2 * W8 > (h * D) / (E + h);
    });
  }
}
