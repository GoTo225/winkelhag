import * as T from '../vendor/three.webgpu.js';
import { renderGroup, texture, uniform } from '../vendor/three.tsl.js';
import { U, SIZE, WL } from './shade.js';
import { fbm, clamp, lerp, smooth, hyp } from './util.js';
import { changed, shape, join } from './land.js';
import { sea, seaAt, shore } from './sea.js';
import { boden, wasser } from './boden.js';
import { stauden, sieve, waehle } from './plants.js';
import { Wiese } from './gras.js';
import { press } from './harbor-ground.js';
import { BILD, FACH, FERN, MEHR, N, PLAY, STUFE } from './mass.js';
export { N, PLAY };
const S = SIZE / (N - 1),
  FR = new T.Frustum(),
  M4 = new T.Matrix4(),
  BX = new T.Box3(),
  BS = new T.Sphere();
export const base = (x, z) => {
  const r = hyp(x, z),
    e = smooth(56 + MEHR, 92 + MEHR, r);
  const y = 0.35 + (fbm(x * 0.022 + 40, z * 0.022 + 11) - 0.42) * 4.2 * (1 - e * 0.4) + (fbm(x * 0.09 + 5, z * 0.09) - 0.5) * 0.5;
  // die Berge ringsum
  return e ? y + e * (5 + fbm(x * 0.017 + 3, z * 0.017 + 80) * 15) + smooth(90 + MEHR, 260 + MEHR, r) * fbm(x * 0.008, z * 0.008 + 7) * 34 : y;
};
// Gitter in Kacheln zerlegen, je Kachel Index in mehreren Feinheiten. Der Rand bleibt immer fein, darum gibt es keine Risse.
// Gezeichnet wird über geometry.groups: nur sichtbare Kacheln, ferne gröber. Der Index liegt erst nach Feinheit, dann nach Kachel,
// so werden Nachbarn gleicher Feinheit zu einem Aufruf.
function tiles(g, V, n, levels, skip = () => false) {
  const T_ = [],
    c = (V - 1) / n,
    // je Feinheit genug Platz: innen Vierecke, am Rand Fächer aus Dreiecken
    IX = levels.map((s) => new (V * V > 65535 ? Uint32Array : Uint16Array)(n * n * ((c / s) ** 2 * 6 + (s > 1 ? 12 * (c + c / s) : 0)))),
    NR = levels.map(() => 0),
    P = g.attributes.position.array;
  for (let J = 0; J < n; J++)
    for (let I = 0; I < n; I++) {
      const at = (i, j) => (J * c + j) * V + I * c + i,
        lv = [];
      for (const [k, s] of levels.entries()) {
        const ix = IX[k],
          start = NR[k],
          m = s === 1 ? 0 : s,
          quad = (a, b, d, e) => {
            if (skip(a, b, d, e)) return;
            dreieck(a, d, b);
            dreieck(b, d, e);
          };
        let o = start;
        const dreieck = (a, b, d) => {
          ix[o++] = a;
          ix[o++] = b;
          ix[o++] = d;
        };
        for (let j = m; j < c - m; j += s) for (let i = m; i < c - m; i += s) quad(at(i, j), at(i + s, j), at(i, j + s), at(i + s, j + s));
        if (m)
          for (let e = 0; e < 4; e++) {
            const p = (u, v) => (e === 0 ? at(u, v) : e === 1 ? at(c - v, u) : e === 2 ? at(c - u, c - v) : at(v, c - u)),
              q = (u) => clamp(Math.round(u / s) * s, s, c - s);
            for (let u = 0; u < c; u++) {
              const a = q(u),
                b = q(u + 1);
              dreieck(p(u, 0), p(a, s), p(u + 1, 0));
              if (a !== b) dreieck(p(u + 1, 0), p(a, s), p(b, s));
            }
          }
        NR[k] = o;
        lv.push([start, o - start]);
      }
      if (!lv[0][1]) continue;
      const a = at(0, 0) * 3,
        b = at(c, c) * 3;
      T_.push({ lv, box: new T.Box3(new T.Vector3(P[a], -4, P[a + 2]), new T.Vector3(P[b], 16, P[b + 2])), at });
    }
  let vor = 0;
  const alle = new IX[0].constructor(NR.reduce((a, b) => a + b));
  IX.forEach((l, k) => {
    for (const t of T_) t.lv[k][0] += vor;
    alle.set(l.subarray(0, NR[k]), vor);
    vor += NR[k];
  });
  g.setIndex(new T.BufferAttribute(alle, 1));
  const fit = (t) => {
    let lo = 1e9,
      hi = -1e9;
    for (let j = 0; j <= c; j++)
      for (let i = 0; i <= c; i++) {
        const y = P[t.at(i, j) * 3 + 1];
        if (y < lo) lo = y;
        if (y > hi) hi = y;
      }
    t.box.min.y = lo;
    t.box.max.y = hi;
  };
  return { list: T_, fit };
}
const KACHEL = 256;
// Leinwand und Textur für eine Bodenmaske
function maske(n) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const t = new T.CanvasTexture(c);
  t.flipY = false;
  t.generateMipmaps = false;
  t.minFilter = T.LinearFilter;
  t.colorSpace = T.NoColorSpace;
  return [c.getContext('2d'), t];
}
export class Terrain {
  constructor(scene, R) {
    this.R = R;
    this.H = new Float32Array(N * N); // was man sieht
    this.G = new Float32Array(N * N); // Wiese ohne Flüsse, Seen und Hügel, das wird gespeichert
    this.Z = new Float32Array(N * N); // Ziel, dahin gleitet H
    this.Y = new Float32Array(N * N); // Ziel ohne Kais und Molen, siehe harbor-ground.js
    this.grid = { N, S, SIZE };
    this.feats = new Map();
    this.offen = new Set(); // Kacheln, deren Pflanzen noch zu prüfen sind, siehe sieve
    this.mv = null;
    this.reset();
    const g = new T.BufferGeometry(),
      p = new Float32Array(N * N * 3);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const k = (j * N + i) * 3;
        p[k] = i * S - SIZE / 2;
        p[k + 2] = j * S - SIZE / 2;
      }
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N * N * 3), 3));
    this.tl = tiles(g, N, 8 * FACH, [1, 2, 4]);
    this.tex = new T.DataTexture(this.H, N, N, T.RedFormat, T.FloatType);
    this.tex.minFilter = this.tex.magFilter = T.LinearFilter;
    U.uHt.value = this.tex;
    // Masken: M1 = Weg, Hausgrund, Lampenlicht. M2 = Pflaster, Acker, Blumen
    [this.c1, this.t1] = maske(BILD);
    [this.c2, this.t2] = maske(BILD);
    [this.c3, this.t3] = maske(BILD);
    [this.c4, this.t4] = maske(BILD);
    U.uGr.value = this.t4;
    this.t3.minFilter = this.t3.magFilter = T.NearestFilter;
    U.uM3.value = this.t3;
    U.uM1.value = this.t1;
    U.uM2.value = this.t2;
    const mat = boden();
    this.mesh = new T.Mesh(g, [mat]);
    this.mesh.renderOrder = 1; // nach den Häusern, spart verdeckte Bildpunkte
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    // ferne Hügel
    const fs = FERN / 6, // Felder je Seite
      o = new T.PlaneGeometry(FERN, FERN, fs, fs).rotateX(-Math.PI / 2),
      op = o.attributes.position;
    this.fb = new Float64Array(op.count); // Höhe ohne Meer
    for (let i = 0; i < op.count; i++) {
      const x = op.getX(i),
        z = op.getZ(i),
        r = Math.max(Math.abs(x), Math.abs(z)) - MEHR;
      op.setY(i, r < 65 ? -9 : (this.fb[i] = base(x, z)) - (r < 71 ? 2.5 : r < 77 ? 0.12 : 0)); // schräg unter den Rand, sonst klafft eine Lücke
    }
    this.fy = Float32Array.from({ length: op.count }, (_, i) => op.getY(i)); // ohne Meer
    this.fz = this.fy.slice();
    o.computeVertexNormals();
    this.tf = tiles(o, fs + 1, fs / 15, [1], (...q) => q.every((i) => Math.max(Math.abs(op.getX(i)), Math.abs(op.getZ(i))) < 71 + MEHR) || q.some((i) => op.getY(i) < -8.9));
    this.tf.list.forEach(this.tf.fit);
    const om = (this.far = new T.Mesh(o, [mat]));
    om.renderOrder = 1;
    om.frustumCulled = false;
    om.receiveShadow = false;
    scene.add(om);
    this.water(scene);
    this.grass(scene, R);
    this.update();
  }
  reset() {
    if (!this.roh) {
      this.roh = new Float32Array(N * N);
      const A = this.roh,
        s = STUFE ? 2 : 1; // große Karten: jeden zweiten Punkt rechnen, dazwischen mitteln
      for (let j = 0; j < N; j += s) for (let i = 0; i < N; i += s) A[j * N + i] = base(i * S - SIZE / 2, j * S - SIZE / 2);
      if (s > 1) {
        for (let j = 0; j < N; j += 2) for (let i = 1, a = j * N + 1; i < N; i += 2, a += 2) A[a] = (A[a - 1] + A[a + 1]) / 2;
        for (let j = 1; j < N; j += 2) for (let i = 0, a = j * N; i < N; i++, a++) A[a] = (A[a - N] + A[a + N]) / 2;
      }
    }
    this.G.set(this.roh);
    this.gv = (this.gv || 0) + 1; // Stand der Wiese, für faden.js
    this.gk = null;
    this.feats.clear();
    this.mv = null;
    this.hoch = null;
    this.Y.set(this.G);
    this.Z.set(this.G);
    this.H.set(this.G);
  }
  // Wiese für Rückgängig. Solange niemand gräbt, teilen sich alle Schritte dasselbe Feld
  kopie() {
    return (this.gk ??= this.G.slice());
  }
  zone(b) {
    const c = (v) => clamp(Math.round((v + SIZE / 2) / S), 0, N - 1);
    return [c(b[0]), c(b[1]), c(b[2]), c(b[3])];
  }
  // Wiese aus einem Speicherstand. soft: hingleiten statt springen
  load(h, soft) {
    this.G.set(h);
    this.gv++;
    this.gk = null;
    this.feats.clear();
    this.all = true;
    if (!soft) this.mv = null;
  }
  // Flüsse, Seen und Hügel haben sich geändert: neues Ziel bestimmen. now: sofort dort sein
  mold(items, now, fertig) {
    let [d, f] = changed(items, this.feats);
    this.feats = f;
    if (this.all) d = [-99 - MEHR, -99 - MEHR, 99 + MEHR, 99 + MEHR];
    this.all = false;
    if (d) shape(this.G, this.Y, f, this.zone(d), { N, S, SIZE });
    d = press(this, items, d, fertig && !d);
    if (d) this.mv = join(this.mv, d);
    if (now && this.mv) {
      this.H.set(this.Z);
      this.distant(0);
      const [a, b, c, e] = this.mv;
      this.mv = null;
      this.update(a, b, c, e);
    }
    return d;
  }
  // Bodenmasken auf die Grafikkarte bringen. b: nur dieses Stück [x0, y0, x1, y1] in Bildpunkten, in Kacheln über ein kleines Bild
  laden(b) {
    const L = [[this.c1, this.t1], [this.c2, this.t2], [this.c3, this.t3], [this.c4, this.t4]];
    if (!b) return L.forEach((q) => (q[1].needsUpdate = true));
    for (const [c, t] of L)
      for (let y = b[1]; y < b[3]; y += KACHEL)
        for (let x = b[0]; x < b[2]; x += KACHEL) {
          const w = Math.min(KACHEL, b[2] - x),
            h = Math.min(KACHEL, b[3] - y),
            [k, u] = (this.kachel ??= maske(KACHEL));
          k.globalCompositeOperation = 'copy';
          k.drawImage(c.canvas, x, y, w, h, 0, 0, w, h);
          u.needsUpdate = true;
          this.R.copyTextureToTexture(u, t, new T.Box2(new T.Vector2(0, 0), new T.Vector2(w, h)), new T.Vector2(x, y));
        }
  }
  // Fernsicht ans Meer anpassen und hingleiten
  distant(dt) {
    const g = this.far.geometry,
      p = g.attributes.position,
      A = p.array;
    if (this.snr !== sea.nr) {
      this.snr = sea.nr;
      this.fm_ = true;
      for (let i = 0; i < p.count; i++) {
        const x = A[i * 3],
          z = A[i * 3 + 2],
          r = Math.max(Math.abs(x), Math.abs(z)) - MEHR;
        this.fz[i] = r < 65 || !sea.on ? this.fy[i] : shore(this.fb[i], x, z) - (r < 71 ? 2.5 : r < 77 ? 0.12 : 0);
      }
      this.wmesh.scale.setScalar(sea.on ? (FERN - 48) / (SIZE - 2) : 1);
      this.wmesh.updateMatrixWorld();
    }
    if (!this.fm_) return;
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 7);
    let m = 0;
    for (let i = 0; i < p.count; i++) {
      const v = this.fz[i] - A[i * 3 + 1];
      m = Math.max(m, Math.abs(v));
      A[i * 3 + 1] += dt ? v * k : v;
    }
    if (!dt || m < 0.02) {
      A.forEach((_, i) => i % 3 === 1 && (A[i] = this.fz[(i / 3) | 0]));
      this.fm_ = false;
    }
    this.fn_ = (this.fn_ || 0) + 1;
    if (!this.fm_ || this.fn_ % 4 === 0) {
      g.computeVertexNormals();
      this.tf.list.forEach(this.tf.fit);
    }
    p.needsUpdate = true;
  }
  // je Bild ein Stück zum Ziel. 0 Ruhe, 1 unterwegs, 2 angekommen
  flow(dt) {
    this.distant(dt);
    if (!this.mv) return 0;
    const [i0, j0, i1, j1] = this.zone(this.mv),
      k = 1 - Math.exp(-Math.min(dt, 0.05) * 8),
      { H, Z } = this,
      [a, b, c, e] = this.mv;
    if (STUFE) {
      const an = this.gleite(i0, j0, i1, j1, k);
      if (!an) this.mv = null;
      this.moved = [a, b, c, e];
      return this.mv ? 1 : 2;
    }
    let m = 0;
    for (let j = j0; j <= j1; j++)
      for (let q = j * N + i0, r = j * N + i1; q <= r; q++) {
        const v = Z[q] - H[q];
        if (v > m) m = v;
        else if (-v > m) m = -v;
        H[q] += v * k;
      }
    if (m < 0.012) {
      for (let j = j0; j <= j1; j++) for (let q = j * N + i0, r = j * N + i1; q <= r; q++) H[q] = Z[q];
      this.mv = null;
    }
    this.update(a, b, c, e);
    this.moved = [a, b, c, e];
    return this.mv ? 1 : 2;
  }
  // Große Karten: nur die Kacheln anfassen, in denen noch etwas gleitet. false: alles angekommen
  gleite(i0, j0, i1, j1, k) {
    const { H, Z } = this,
      c = ((N - 1) / 8 / FACH) | 0,
      L = [];
    let m = 0;
    for (let J = (j0 / c) | 0; J * c <= j1; J++)
      for (let I = (i0 / c) | 0; I * c <= i1; I++) {
        const b = [Math.max(i0, I * c), Math.max(j0, J * c), Math.min(i1, I * c + c - 1), Math.min(j1, J * c + c - 1)];
        let o = 0;
        for (let j = b[1]; j <= b[3]; j++)
          for (let q = j * N + b[0], r = j * N + b[2]; q <= r; q++) {
            const v = Z[q] - H[q];
            if (v > o) o = v;
            else if (-v > o) o = -v;
            H[q] += v * k;
          }
        if (o) L.push(b);
        if (o > m) m = o;
      }
    const an = m >= 0.012;
    if (!an) for (const b of L) for (let j = b[1]; j <= b[3]; j++) for (let q = j * N + b[0], r = j * N + b[2]; q <= r; q++) H[q] = Z[q];
    // nebeneinander liegende Kacheln in einem Zug
    const X = (i) => i * S - SIZE / 2;
    for (let i = 0; i < L.length; i++) {
      const b = L[i];
      while (L[i + 1]?.[1] === b[1] && L[i + 1][0] === b[2] + 1) b[2] = L[++i][2];
      this.update(X(b[0]), X(b[1]), X(b[2]), X(b[3]));
    }
    return an;
  }
  // Ist im Umkreis noch etwas unterwegs?
  unruhig(b, m = 0) {
    if (!this.mv) return false;
    const [i0, j0, i1, j1] = this.zone([b[0] - m, b[1] - m, b[2] + m, b[3] + m]);
    for (let j = j0; j <= j1; j++) for (let q = j * N + i0, r = j * N + i1; q <= r; q++) if (this.H[q] !== this.Z[q]) return true;
    return false;
  }
  // Höhe, zu der das Gelände gerade erst hingleitet
  hz(x, z) {
    return this.h(x, z, this.Z);
  }
  h(x, z, H = this.H) {
    const u = clamp((x + SIZE / 2) / S, 0, N - 1.001),
      v = clamp((z + SIZE / 2) / S, 0, N - 1.001),
      i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      a = j * N + i;
    return lerp(lerp(H[a], H[a + 1], f), lerp(H[a + N], H[a + N + 1], f), g);
  }
  update(x0 = -99 - MEHR, z0 = -99 - MEHR, x1 = 99 + MEHR, z1 = 99 + MEHR) {
    const g = this.mesh.geometry,
      p = g.attributes.position.array,
      n = g.attributes.normal.array,
      H = this.H,
      ci = (v) => clamp(Math.round((v + SIZE / 2) / S), 0, N - 1);
    const i0 = ci(x0 - 1),
      i1 = ci(x1 + 1),
      j0 = ci(z0 - 1),
      j1 = ci(z1 + 1);
    let wet = false;
    this.hx = join(this.hx, [x0, z0, x1, z1]); // was faden.js nachreichen muss
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const a = j * N + i,
          k = a * 3;
        p[k + 1] = H[a];
        const dx = (H[j * N + Math.min(N - 1, i + 1)] - H[j * N + Math.max(0, i - 1)]) / (2 * S),
          dz = (H[Math.min(N - 1, j + 1) * N + i] - H[Math.max(0, j - 1) * N + i]) / (2 * S),
          l = STUFE ? Math.sqrt(dx * dx + 1 + dz * dz) : hyp(dx, 1, dz);
        n[k] = -dx / l;
        n[k + 1] = 1 / l;
        n[k + 2] = -dz / l;
      }
    for (let a = 0; a < H.length; a += 3)
      if (H[a] < WL) {
        wet = true;
        break;
      }
    for (const t of this.tl.list) if (t.box.max.x >= x0 - 1 && t.box.min.x <= x1 + 1 && t.box.max.z >= z0 - 1 && t.box.min.z <= z1 + 1) this.tl.fit(t);
    this.wet = wet;
    this.neu = true;
    this.wmesh.visible = wet;
    if (STUFE) this.sieb = join(this.sieb, [x0 - 1, z0 - 1, x1 + 1, z1 + 1]);
    for (const a of [g.attributes.position, g.attributes.normal]) {
      a.addUpdateRange(j0 * N * 3, (j1 - j0 + 1) * N * 3); // nur die geänderten Zeilen hochladen
      a.needsUpdate = true;
    }
    this.tex.needsUpdate = true;
  }
  brush(x, z, r, mode, amt, ref) {
    this.gv++;
    this.gk = null;
    const c = (v) => clamp(Math.round((v + SIZE / 2) / S), 0, N - 1);
    for (let j = c(z - r); j <= c(z + r); j++)
      for (let i = c(x - r); i <= c(x + r); i++) {
        const X = i * S - SIZE / 2,
          Z = j * S - SIZE / 2,
          d = hyp(X - x, Z - z) / r;
        if (d >= 1 || hyp(X, Z) > PLAY + 6) continue;
        const f = (1 - d * d) ** 2,
          a = j * N + i,
          H = this.G;
        if (mode === 'up') H[a] = Math.min(14, H[a] + amt * f);
        else if (mode === 'down') H[a] = Math.max(-3, H[a] - amt * f);
        else if (mode === 'flat') H[a] = lerp(H[a], ref, clamp(f * amt * 2));
        else if (mode === 'dig') {
          const t = WL - 1.15 + 1.0 * d * d;
          if (H[a] > t) H[a] = lerp(H[a], t, clamp(smooth(1, 0.45, d) * amt));
        }
      }
    let b = [x - r, z - r, x + r, z + r];
    shape(this.G, this.Y, this.feats, this.zone(b), { N, S, SIZE });
    b = press(this, null, b);
    const [i0, j0, i1, j1] = this.zone(b);
    for (let j = j0; j <= j1; j++) for (let q = j * N + i0, e = j * N + i1; q <= e; q++) this.H[q] = this.Z[q];
    this.update(...b);
  }
  water(scene) {
    this.refl = new T.RenderTarget(768, 432, { type: T.HalfFloatType });
    this.refl2 = new T.RenderTarget(768, 432, { type: T.HalfFloatType }); // für gestaute Burggräben
    const u = (v) => uniform(v).setGroup(renderGroup);
    this.wu = {
      uR: texture(this.refl.texture),
      uRM: u(new T.Matrix4()),
      uR2: texture(this.refl2.texture),
      uRM2: u(new T.Matrix4()),
      uY2: u(WL),
      uSun: u(new T.Vector3()),
      uSunC: u(new T.Color()),
      uSky: u(new T.Color()),
      fogColor: u(new T.Color()),
      fogDensity: u(0.004),
    };
    this.wmesh = new T.Mesh(new T.PlaneGeometry(SIZE - 2, SIZE - 2).rotateX(-Math.PI / 2), wasser(this.wu));
    this.wmesh.position.y = WL;
    this.wmesh.renderOrder = 2;
    scene.add(this.wmesh);
  }
  grass(scene, R) {
    this.chunks = [];
    this.wiese = new Wiese(this, scene, R);
    stauden(this, scene);
  }
  // Welche Wasserhöhen spiegeln sich? this.hoch: der nächste gestaute Graben im Bild
  spiegel(cam) {
    FR.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, M4.copy(cam.matrixWorld).invert()));
    this.hoch = null;
    let k = Infinity;
    for (const m of this.stau?.children || []) {
      BS.copy(m.geometry.boundingSphere).translate(m.position);
      const d = BS.distanceToPoint(cam.position);
      if (d < k && FR.intersectsSphere(BS)) {
        k = d;
        this.hoch = m.position.y;
      }
    }
    const l = this.wmesh.visible ? [WL] : [];
    if (this.hoch !== null) l.push(this.hoch);
    return l.length ? l : null;
  }
  // Sichtbare Kacheln und Grasdichte; q = Grasmenge, wl = Wasserhöhen, die sich spiegeln
  lod(cam, q, wl = null, near = 70) {
    FR.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, M4.copy(cam.matrixWorld).invert()));
    this.lake = false; // Wasser im Bild?
    for (const [m, l] of [
      [this.mesh, this.tl.list],
      [this.far, this.tf.list],
    ]) {
      const g = m.geometry;
      g.clearGroups();
      const lauf = []; // je Feinheit die letzte Gruppe
      for (const t of l) {
        if (FR.intersectsBox(t.box)) this.lake ||= t.box.min.y < WL;
        else {
          if (wl === null) continue;
          BX.copy(t.box);
          BX.min.y = 2 * wl[0] - t.box.max.y;
          BX.max.y = 2 * wl.at(-1) - t.box.min.y;
          if (!FR.intersectsBox(BX)) continue;
        }
        // Ufer bleiben länger fein, sonst franst die Wasserlinie aus
        const d = t.box.distanceToPoint(cam.position) / (t.box.min.y < WL + 0.1 ? 2.5 : 1);
        const w = d < near ? 0 : d < near * 1.8 ? 1 : 2,
          k = t.lv[w] ? w : 0,
          [a, n] = t.lv[k],
          v = lauf[k];
        if (v && v.start + v.count === a) v.count += n;
        else {
          g.addGroup(a, n, 0);
          lauf[k] = g.groups.at(-1);
        }
      }
    }
    const wt = U.uWald.value?.nr,
      now = performance.now();
    if (((this.neu || wt !== this.wnr) && now > (this.nx || 0)) || this.offen.size) {
      this.neu = false;
      this.wnr = wt;
      this.nx = now + 250;
      sieve(this);
    }
    // Große Karten: welche Kacheln der kleinen Pflanzen (36 m) sind im Bild?
    const K = [];
    if (STUFE && this.wiese.sicht)
      this.chunks
        .find((m) => m.userData.felder)
        .userData.felder.forEach(({ b }, i) => {
          BX.min.set(b[0] - 3, -5, b[1] - 3);
          BX.max.set(b[2] + 3, 20, b[3] + 3);
          if (FR.intersectsBox(BX)) K.push([i, BX.distanceToPoint(cam.position)]);
        });
    for (const m of this.chunks) {
      const u = m.userData;
      if (!u.far) continue;
      if (u.sieb) {
        m.visible = u.n > 0 && (!u.wet || this.wet);
        u.zahl.value = m.visible ? u.n : 0;
        u.menge.value = q < 1 ? q * 0.85 : 1;
        if (STUFE) waehle(u, m.visible ? K : [], u.menge.value);
        else u.schritt.count = Math.max(64, u.zahl.value);
        continue;
      }
      const d = hyp(cam.position.x - u.cx, cam.position.y, cam.position.z - u.cz);
      m.geometry.instanceCount = Math.ceil(u.n * Math.max(u.fix, (q < 1 ? q * 0.85 : 1) * clamp(1.5 - d / u.far)));
      m.visible = m.geometry.instanceCount > 0 && (!u.wet || this.wet);
    }
    this.wiese.tick(cam, q);
  }
}
