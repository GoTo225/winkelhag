import * as T from 'three';
import { renderGroup, texture, uniform } from 'three/tsl';
import { U, SIZE, WL } from './shade.js';
import { fbm, clamp, lerp, smooth, hyp, rng, TAU } from './util.js';
import { changed, shape, join } from './land.js';
import { sea, seaAt, shore } from './sea.js';
import { boden, wasser } from './boden.js';
import { stauden, sieve } from './plants.js';
import { grasMat, blumenMat } from './gras.js';
import { press } from './harbor-ground.js';
export const N = 289,
  PLAY = 60;
const S = SIZE / (N - 1),
  FR = new T.Frustum(),
  M4 = new T.Matrix4(),
  BX = new T.Box3();
export const base = (x, z) => {
  const r = hyp(x, z),
    e = smooth(56, 92, r);
  return (
    0.35 +
    (fbm(x * 0.022 + 40, z * 0.022 + 11) - 0.42) * 4.2 * (1 - e * 0.4) +
    (fbm(x * 0.09 + 5, z * 0.09) - 0.5) * 0.5 +
    e * (5 + fbm(x * 0.017 + 3, z * 0.017 + 80) * 15) +
    smooth(90, 260, r) * fbm(x * 0.008, z * 0.008 + 7) * 34
  );
};
// Gitter in Kacheln zerlegen, je Kachel Index in mehreren Feinheiten. Der Rand bleibt immer fein, darum gibt es keine Risse.
// Gezeichnet wird über geometry.groups: nur sichtbare Kacheln, ferne gröber.
function tiles(g, V, n, levels, skip = () => false) {
  const ix = [],
    T_ = [],
    c = (V - 1) / n,
    P = g.attributes.position.array;
  for (let J = 0; J < n; J++)
    for (let I = 0; I < n; I++) {
      const at = (i, j) => (J * c + j) * V + I * c + i,
        lv = [];
      for (const s of levels) {
        const start = ix.length,
          m = s === 1 ? 0 : s,
          quad = (a, b, d, e) => !skip(a, b, d, e) && ix.push(a, d, b, b, d, e);
        for (let j = m; j < c - m; j += s) for (let i = m; i < c - m; i += s) quad(at(i, j), at(i + s, j), at(i, j + s), at(i + s, j + s));
        if (m)
          for (let e = 0; e < 4; e++) {
            const o = (u, v) => (e === 0 ? at(u, v) : e === 1 ? at(c - v, u) : e === 2 ? at(c - u, c - v) : at(v, c - u)),
              q = (u) => clamp(Math.round(u / s) * s, s, c - s);
            for (let u = 0; u < c; u++) {
              const a = q(u),
                b = q(u + 1);
              ix.push(o(u, 0), o(a, s), o(u + 1, 0));
              if (a !== b) ix.push(o(u + 1, 0), o(a, s), o(b, s));
            }
          }
        lv.push([start, ix.length - start]);
      }
      if (!lv[0][1]) continue;
      const a = at(0, 0) * 3,
        b = at(c, c) * 3;
      T_.push({ lv, box: new T.Box3(new T.Vector3(P[a], -4, P[a + 2]), new T.Vector3(P[b], 16, P[b + 2])), at });
    }
  g.setIndex(ix);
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
export class Terrain {
  constructor(scene) {
    this.H = new Float32Array(N * N); // was man sieht
    this.G = new Float32Array(N * N); // Wiese ohne Flüsse, Seen und Hügel, das wird gespeichert
    this.Z = new Float32Array(N * N); // Ziel, dahin gleitet H
    this.Y = new Float32Array(N * N); // Ziel ohne Kais und Molen, siehe harbor-ground.js
    this.grid = { N, S, SIZE };
    this.feats = new Map();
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
    this.tl = tiles(g, N, 8, [1, 2, 4]);
    this.tex = new T.DataTexture(this.H, N, N, T.RedFormat, T.FloatType);
    this.tex.minFilter = this.tex.magFilter = T.LinearFilter;
    U.uHt.value = this.tex;
    // Masken: M1 = Weg, Hausgrund, Lampenlicht. M2 = Pflaster, Acker, Blumen
    const cv = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 1024;
      const t = new T.CanvasTexture(c);
      t.flipY = false;
      t.generateMipmaps = false;
      t.minFilter = T.LinearFilter;
      t.colorSpace = T.NoColorSpace;
      return [c.getContext('2d'), t];
    };
    [this.c1, this.t1] = cv();
    [this.c2, this.t2] = cv();
    [this.c3, this.t3] = cv();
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
    const o = new T.PlaneGeometry(900, 900, 150, 150).rotateX(-Math.PI / 2),
      op = o.attributes.position;
    for (let i = 0; i < op.count; i++) {
      const x = op.getX(i),
        z = op.getZ(i),
        r = Math.max(Math.abs(x), Math.abs(z));
      op.setY(i, r < 65 ? -9 : base(x, z) - (r < 71 ? 2.5 : r < 77 ? 0.12 : 0)); // schräg unter den Rand, sonst klafft eine Lücke
    }
    this.fy = Float32Array.from({ length: op.count }, (_, i) => op.getY(i)); // ohne Meer
    this.fz = this.fy.slice();
    o.computeVertexNormals();
    this.tf = tiles(o, 151, 10, [1], (...q) => q.every((i) => Math.max(Math.abs(op.getX(i)), Math.abs(op.getZ(i))) < 71) || q.some((i) => op.getY(i) < -8.9));
    this.tf.list.forEach(this.tf.fit);
    const om = (this.far = new T.Mesh(o, [mat]));
    om.renderOrder = 1;
    om.frustumCulled = false;
    om.receiveShadow = false;
    scene.add(om);
    this.water(scene);
    this.grass(scene);
    this.update();
  }
  reset() {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) this.G[j * N + i] = base(i * S - SIZE / 2, j * S - SIZE / 2);
    this.feats.clear();
    this.mv = null;
    this.Y.set(this.G);
    this.Z.set(this.G);
    this.H.set(this.G);
  }
  zone(b) {
    const c = (v) => clamp(Math.round((v + SIZE / 2) / S), 0, N - 1);
    return [c(b[0]), c(b[1]), c(b[2]), c(b[3])];
  }
  // Wiese aus einem Speicherstand. soft: hingleiten statt springen
  load(h, soft) {
    this.G.set(h);
    this.feats.clear();
    this.all = true;
    if (!soft) this.mv = null;
  }
  // Flüsse, Seen und Hügel haben sich geändert: neues Ziel bestimmen. now: sofort dort sein
  mold(items, now) {
    let [d, f] = changed(items, this.feats);
    this.feats = f;
    if (this.all) d = [-99, -99, 99, 99];
    this.all = false;
    if (d) shape(this.G, this.Y, f, this.zone(d), { N, S, SIZE });
    d = press(this, items, d);
    if (d) this.mv = join(this.mv, d);
    if (now && this.mv) {
      this.H.set(this.Z);
      this.distant(0);
      const [a, b, c, e] = this.mv;
      this.mv = null;
      this.update(a, b, c, e);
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
          r = Math.max(Math.abs(x), Math.abs(z));
        this.fz[i] = r < 65 || !sea.on ? this.fy[i] : shore(base(x, z), x, z) - (r < 71 ? 2.5 : r < 77 ? 0.12 : 0);
      }
      this.wmesh.scale.setScalar(sea.on ? 6 : 1);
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
  update(x0 = -99, z0 = -99, x1 = 99, z1 = 99) {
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
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const a = j * N + i,
          k = a * 3;
        p[k + 1] = H[a];
        const dx = (H[j * N + Math.min(N - 1, i + 1)] - H[j * N + Math.max(0, i - 1)]) / (2 * S),
          dz = (H[Math.min(N - 1, j + 1) * N + i] - H[Math.max(0, j - 1) * N + i]) / (2 * S),
          l = hyp(dx, 1, dz);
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
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    this.tex.needsUpdate = true;
  }
  brush(x, z, r, mode, amt, ref) {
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
    const u = (v) => uniform(v).setGroup(renderGroup);
    this.wu = {
      uR: texture(this.refl.texture),
      uRM: u(new T.Matrix4()),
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
  grass(scene) {
    this.chunks = [];
    const r = rng(5),
      C = 8,
      cs = SIZE / C,
      per = 3000;
    const mk = (tri, cnt, mat, cond) => {
      for (let j = 0; j < C; j++)
        for (let i = 0; i < C; i++) {
          const x0 = i * cs - SIZE / 2,
            z0 = j * cs - SIZE / 2,
            cx = x0 + cs / 2,
            cz = z0 + cs / 2;
          const a = [];
          for (let k = 0; k < cnt; k++) {
            const x = x0 + r() * cs,
              z = z0 + r() * cs;
            if (cond && !cond(x, z)) continue;
            a.push(x, z, r(), r());
          }
          const g = new T.InstancedBufferGeometry();
          g.setAttribute('position', tri.attributes.position);
          g.setAttribute('normal', tri.attributes.normal);
          g.setIndex(tri.index);
          g.setAttribute('iP', new T.InstancedBufferAttribute(new Float32Array(a), 4));
          g.instanceCount = a.length / 4;
          g.boundingSphere = new T.Sphere(new T.Vector3(cx, 2, cz), cs * 0.8 + 4);
          const m = new T.Mesh(g, mat);
          m.receiveShadow = true;
          m.renderOrder = 0.5;
          m.userData = { n: a.length / 4, cx, cz };
          scene.add(m);
          this.chunks.push(m);
        }
    };
    const P = [],
      I = [];
    for (let b = 0; b < 6; b++) {
      const a = r() * TAU,
        R = r() * 0.17,
        x = Math.cos(a) * R,
        z = Math.sin(a) * R,
        t = r() * TAU,
        w = 0.031,
        h = 0.65 + r() * 0.6,
        lx = Math.cos(a) * 0.22,
        lz = Math.sin(a) * 0.22,
        n = P.length / 3;
      P.push(x - Math.cos(t) * w, 0, z - Math.sin(t) * w, x + Math.cos(t) * w, 0, z + Math.sin(t) * w, x + lx, h, z + lz);
      I.push(n, n + 1, n + 2);
    }
    const bl = new T.BufferGeometry();
    bl.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    bl.setAttribute(
      'normal',
      new T.Float32BufferAttribute(
        P.map((_, i) => (i % 3 === 1 ? 1 : 0)),
        3,
      ),
    );
    bl.setIndex(I);
    this.gm = grasMat();
    mk(bl, per, this.gm);
    // Blumen: Stängel und fünf Blütenblätter
    const FP = [],
      FN = [],
      FI = [];
    const tri = (a, b, c, k) => {
      const n = FP.length / 3;
      FP.push(...a, ...b, ...c);
      for (let i = 0; i < 3; i++) FN.push(k, 1, 0);
      FI.push(n, n + 1, n + 2);
    };
    tri([-0.012, 0, 0], [0.012, 0, 0], [0, 1, 0], 0);
    // runde, flache Blütenblätter, die einander überlappen
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU,
        q = (o, R, y) => [Math.cos(a + o) * R, y, Math.sin(a + o) * R];
      tri([0, 1.01, 0], q(-0.54, 0.09, 1.03), q(0, 0.125, 1.035), 1);
      tri([0, 1.01, 0], q(0, 0.125, 1.035), q(0.54, 0.09, 1.03), 1);
    }
    tri([-0.03, 1.045, -0.02], [0.03, 1.045, -0.02], [0, 1.05, 0.035], 2);
    const fl = new T.BufferGeometry();
    fl.setAttribute('position', new T.Float32BufferAttribute(FP, 3));
    fl.setAttribute('normal', new T.Float32BufferAttribute(FN, 3));
    fl.setIndex(FI);
    this.fm = blumenMat();
    mk(fl, 650, this.fm);
    stauden(this, scene);
  }
  // Sichtbare Kacheln und Grasdichte; q = Grasmenge, wl = Wasserhöhe, wenn gespiegelt wird
  lod(cam, q, wl = null, near = 70) {
    FR.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, M4.copy(cam.matrixWorld).invert()));
    this.lake = false; // Wasser im Bild?
    for (const [m, l] of [
      [this.mesh, this.tl.list],
      [this.far, this.tf.list],
    ]) {
      const g = m.geometry;
      g.clearGroups();
      for (const t of l) {
        if (FR.intersectsBox(t.box)) this.lake ||= t.box.min.y < WL;
        else {
          if (wl === null) continue;
          BX.copy(t.box);
          BX.min.y = 2 * wl - t.box.max.y;
          BX.max.y = 2 * wl - t.box.min.y;
          if (!FR.intersectsBox(BX)) continue;
        }
        // Ufer bleiben länger fein, sonst franst die Wasserlinie aus
        const d = t.box.distanceToPoint(cam.position) / (t.box.min.y < WL + 0.1 ? 2.5 : 1);
        g.addGroup(...(t.lv[d < near ? 0 : d < near * 1.8 ? 1 : 2] || t.lv[0]), 0);
      }
    }
    const wt = U.uWald.value?.nr,
      now = performance.now();
    if ((this.neu || wt !== this.wnr) && now > (this.nx || 0)) {
      this.neu = false;
      this.wnr = wt;
      this.nx = now + 250;
      sieve(this);
    }
    cam = cam.position;
    for (const m of this.chunks) {
      const d = hyp(cam.x - m.userData.cx, cam.y, cam.z - m.userData.cz);
      m.geometry.instanceCount = Math.ceil(m.userData.n * q * (m.material === this.fm && q < 1 ? 0.75 : 1) * clamp(1.35 - d / 115, 0.2, 1));
      if (m.userData.far) {
        m.geometry.instanceCount = Math.ceil(m.userData.n * Math.max(m.userData.fix, (q < 1 ? q * 0.85 : 1) * clamp(1.5 - d / m.userData.far)));
        m.visible = m.geometry.instanceCount > 0 && (!m.userData.wet || this.wet);
      }
    }
  }
}
