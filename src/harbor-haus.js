// Baupläne der einzelnen Bauten am Hafen: Leuchtturm, Speicher am Kai, Kran, Bootswerft
import * as T from '../vendor/three.webgpu.js';
import { Fn, abs, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, dot, mat3, max, modelWorldMatrix, normalGeometry, normalize, positionGeometry, pow, sin, smoothstep, varyingProperty, vec3, vec4 } from '../vendor/three.tsl.js';
import { WL, U } from './shade.js';
import { rng, vary, lerp, clamp, TAU, mixc, hex } from './util.js';
import { roundMap, wallMap, phase } from './geo.js';
import { house } from './house.js';
import { single } from './join.js';
import { boden, slip } from './harbor-ground.js';
import { farbe, brocken, NASS } from './harbor-build.js';
import * as H from './harbor-parts.js';
const { P, PAL, IRON, mini, G, Frame, K, M, bar, ROPE, holz, steinig } = H;
// ---------- Leuchtturm ----------
export function leuchtturm(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 55, ...a),
    r = R(1),
    mat = it.mat || 'rot',
    sc = PAL.stone[R(3).i(5)],
    lt = mixc(sc, PAL.plaster[3], 0.35),
    rot = R(4).p([hex(0xb5402f), hex(0xa8382c), hex(0x35557a), hex(0x2f6d63)]),
    bc = PAL.brick[R(5).i(5)],
    y0 = ctx.pic ? 0 : Math.max(WL + 0.72, boden(it.x, it.z)),
    f = new Frame(it.x, y0, it.z, it.rot || 0),
    r0 = it.r,
    r1 = r0 * 0.66,
    HH = Math.max(2, it.h) * 2.15,
    bh = 0.9,
    m = roundMap(f, r0, r1, HH, bh),
    n = 18,
    q = (v) => lerp(r0, r1, v / HH);
  // Sockel aus Quadern, davor Felsen im Wasser
  P.masonry(g, roundMap(f, r0 + 0.32, r0 + 0.22, bh + 0.7, -0.7), TAU * (r0 + 0.32), 0, bh + 0.7, sc, r, { row: 0.36, len: 0.7, seg: 0.6 });
  steinig(g, () => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        b = ((i + 0.97) / n) * TAU,
        p = [];
      for (const v of [bh - 0.02, bh + 0.14]) for (const [t, d] of [[a, r0 - 0.3], [b, r0 - 0.3], [b, r0 + 0.36], [a, r0 + 0.36]]) p.push(f.p(Math.sin(t) * d, v, Math.cos(t) * d));
      g.hex8(p, vary(r, lt, 0.1));
    }
    for (let i = 0; i < 26; i++) {
      const e = R(6, i),
        a = (i / 26) * TAU + e.r(-0.1, 0.1),
        d = r0 + e.r(0.7, 2.2),
        x = it.x + Math.sin(a) * d,
        z = it.z + Math.cos(a) * d,
        gy = ctx.pic ? -0.5 : boden(x, z);
      if (gy < y0 - 0.25 && gy < WL + 0.6) brocken(g, x, gy + 0.12, z, e.r(0.6, 1.15), mixc(P.stoneC(e, sc, 0.8), NASS[e.i(3)], gy < WL ? 0.5 : 0.1), e);
    }
  });
  // Tür zum Land, Fenster wendeln sich hinauf
  const du = m.L * 0.5,
    ops = [];
  for (let i = 0; 1.7 + i * 1.75 < HH - 1.2; i++) ops.push({ u: (du + (i + 1) * m.L * 0.29) % m.L, v: 1.7 + i * 1.75, w: 0.5, h: 0.95, arch: true });
  if (mat === 'stein') P.masonry(g, m, m.L, 0.12, HH, sc, R(7), { op: [...ops, { u: du, v: 0.02, w: 0.95, h: 1.85, arch: true }], row: 0.38, len: 0.7, seg: 0.6, rough: 0.6 });
  else {
    const N = 22,
      stufe = Math.max(4, Math.round(HH / 1.15)),
      mk = g.mk;
    g.same = 1;
    g.mk = mat === 'ziegel' ? M.verband : M.putz;
    for (let k = 0; k < stufe; k++) {
      const a = lerp(0.12, HH, k / stufe),
        b = lerp(0.12, HH, (k + 1) / stufe),
        c = mat === 'ziegel' ? bc : mat === 'rot' && (stufe - k) % 2 ? rot : PAL.plaster[3];
      for (let i = 0; i < N; i++) {
        const x = (i / N) * TAU,
          z = ((i + 1) / N) * TAU;
        g.hex8([[x, a, -0.25], [z, a, -0.25], [z, b, -0.25], [x, b, -0.25], [x, a, 0], [z, a, 0], [z, b, 0], [x, b, 0]].map(([t, v, o]) => f.p(Math.sin(t) * (q(v) + o), bh + v, Math.cos(t) * (q(v) + o))), c);
      }
    }
    g.mk = mk;
    g.same = 0;
    if (mat !== 'rot') for (const v of [HH * 0.36, HH * 0.7]) g.cyl(f, 0, bh + v, 0, q(v) + 0.09, q(v) + 0.08, 0.16, 20, lt);
  }
  phase((g) => {
    const deep = mat === 'stein' ? 0.12 : 0;
    for (const o of ops) P.win(g, m, o.u, o.v, o.w, o.h, r, { kind: 'arch', frame: lt, sh: 0.075, deep });
    P.door(g, m, du, r, { w: 0.95, h: 1.85, paint: mat === 'rot' ? rot : R(8).p(PAL.paint), frame: lt, stoneC: lt, step: false, deep });
    P.lantern(g, m, du + 0.85, 1.6, r);
    const e = f.sub(0, 0, 0, Math.PI);
    steinig(g, () => {
      for (let i = 0; i < 5; i++) g.box(e, 0, -0.75, r0 + 0.5 + i * 0.3, 1.5 - i * 0.02, 0.75 + bh - 0.05 - i * 0.2, 0.34, vary(r, lt, 0.1));
    });
  }, 1)(g);
  // Umgang auf Konsolen
  const yt = bh + HH,
    RG = r1 + 0.6,
    rl = r1 * 0.66,
    hl = 1.25,
    ring = (t, d, v) => f.p(Math.sin(t) * d, yt + v, Math.cos(t) * d);
  steinig(g, () => {
    for (let i = 0; i < 12; i++) {
      const a = f.sub(0, yt - 0.45, 0, (i / 12) * TAU);
      g.hex8([[-0.09, 0, r1 - 0.1], [0.09, 0, r1 - 0.1], [0.09, 0.42, r1 - 0.1], [-0.09, 0.42, r1 - 0.1], [-0.09, 0.2, r1 + 0.12], [0.09, 0.2, r1 + 0.12], [0.09, 0.42, r1 + 0.6], [-0.09, 0.42, r1 + 0.6]].map((p) => a.p(...p)), vary(r, lt, 0.1));
    }
    g.cyl(f, 0, yt - 0.04, 0, r1 + 0.66, r1 + 0.7, 0.14, 20, vary(r, lt, 0.06));
  });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      b = a + TAU / n;
    g.tube(ring(a, RG, 0.08), ring(a, RG, 0.92), 0.022, IRON, 4);
    g.tube(ring(a, RG, 0.5), ring(b, RG, 0.5), 0.018, IRON, 4);
    g.tube(ring(a, RG, 0.92), ring(b, RG, 0.92), 0.032, IRON, 4);
  }
  // Laternenhaus
  g.cyl(f, 0, yt + 0.1, 0, rl + 0.05, rl + 0.05, 0.42, 12, mat === 'rot' ? rot : lt);
  // das Feuer brennt jede Nacht: kein Zufall über 0,86, das hieße dunkles Fenster
  const zu = g.r;
  g.r = () => Math.min(zu(), 0.8);
  g.cyl(f, 0, yt + 0.52, 0, rl, rl, hl, 12, hex(0xffe2a0), K.glow, false);
  g.r = zu;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    g.tube(ring(a, rl + 0.02, 0.5), ring(a, rl + 0.02, 0.52 + hl), 0.03, IRON, 4);
    g.tube(ring(a, rl + 0.02, 0.52 + hl / 2), ring(a + TAU / 12, rl + 0.02, 0.52 + hl / 2), 0.02, IRON, 3);
  }
  const yd = yt + 0.52 + hl,
    dc = mat === 'rot' ? rot : R(9).p([hex(0x4f7a6e), PAL.schiefer[0], rot]);
  g.cyl(f, 0, yd, 0, rl + 0.24, rl + 0.2, 0.09, 14, IRON);
  let p0 = [rl + 0.2, 0.09];
  for (let k = 1; k <= 5; k++) {
    const t = (k / 5) * Math.PI * 0.5,
      p1 = [(rl + 0.2) * Math.cos(t) + 0.03, 0.09 + Math.sin(t) * rl * 0.95];
    g.cyl(f, 0, yd + p0[1], 0, p0[0], p1[0], p1[1] - p0[1], 14, vary(r, dc, 0.05), 0, false);
    p0 = p1;
  }
  g.sphere(f.p(0, yd + p0[1] + 0.12, 0), 0.13, 0.13, 0.13, P.GOLD, 0, 8, 6);
  P.vane(g, f, 0, yd + p0[1] + 0.2, 0, r);
  g.out.top = y0 + yd + p0[1] + 1.2;
  g.out.lamps.push([it.x, it.z, 7, y0 + 3]);
  if (!ctx.pic) g.out.anim.push({ k: 'teil', g: strahlG(), m: strahlM(), p: [it.x, y0 + yt + 0.52 + hl / 2, it.z], r: 0, f: licht(it.seed) });
  const d = f.p(0, 0, -(r0 + 2.3));
  g.out.door = [d[0], d[1], d[2]];
  return g;
}
// Zwei Lichtkegel, die sich drehen. Nur bei Nacht zu sehen
let sM = null;
const strahlG = () => {
  const l = [],
    q = [],
    n = 10,
    L = 46,
    p = (t, z, s) => {
      const R = 0.28 + z * 0.085;
      return [Math.cos(t) * R, Math.sin(t) * R * 0.8 - z * 0.035, s * z];
    };
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const [A, B, C, D] = [p((i / n) * TAU, 0.3, s), p(((i + 1) / n) * TAU, 0.3, s), p(((i + 1) / n) * TAU, L, s), p((i / n) * TAU, L, s)];
      l.push(...A, ...B, ...C, ...A, ...C, ...D);
      q.push(0, 0, 1, 0, 1, 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(l, 3));
  g.setAttribute('q', new T.Float32BufferAttribute(q, 1));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
};
const strahlM = () => {
  if (sM) return sM;
  const vq = varyingProperty('float', 'vq'),
    vf = varyingProperty('float', 'vf'),
    vw = varyingProperty('vec3', 'vw');
  sM = new T.NodeMaterial();
  Object.assign(sM, { name: 'strahl', transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, forceSinglePass: true });
  sM.vertexNode = Fn(() => {
    const w = modelWorldMatrix.mul(vec4(positionGeometry, 1)).toConst();
    vq.assign(attribute('q', 'float'));
    vw.assign(w.xyz);
    vf.assign(abs(dot(normalize(mat3(modelWorldMatrix).mul(normalGeometry)), normalize(cameraPosition.sub(w.xyz)))));
    return cameraProjectionMatrix.mul(cameraViewMatrix).mul(w);
  })();
  sM.fragmentNode = Fn(() => {
    const d = pow(max(vq.oneMinus(), 0), 1.9).mul(smoothstep(0, 0.02, vq)),
      m = sin(vw.x.mul(0.35).add(vw.z.mul(0.27)).add(U.uTime.mul(0.25))).mul(0.15).add(0.85);
    return vec4(vec3(1, 0.83, 0.5).mul(d).mul(pow(max(vf, 0), 1.7)).mul(m).mul(0.6).mul(U.uNight), 1);
  })();
  return sM;
};
const licht = (seed) => (me, t, dt, e) => {
  const p = me.userData.p;
  me.castShadow = me.receiveShadow = false;
  me.renderOrder = 4;
  me.visible = U.uNight.value > 0.03;
  me.rotation.y = t * 0.42 + (seed % 7);
  me.position.set(p.x + e.x, p.y + e.y, p.z + e.z);
};
// ---------- Speicher am Kai ----------
// Schlichtes Lagerhaus hinter dem Kai: ein Haus mit Giebel zum Wasser, davor Tor, Luken und Kranbalken
export function speicher(it, ctx) {
  const R = (...a) => rng(it.seed, 58, ...a),
    mat = it.mat || 'ziegel',
    mauer = mat === 'stein' || mat === 'ziegel',
    sd = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => it.seed + i * 977).find((q) => !rng(q, 42).is(0.45)) ?? it.seed, // ohne Eckturm
    h = { ...it, seed: sd, t: 'house', mat: mauer ? 'stein' : mat, hip: 0, pitch: R(2).r(1.15, 1.45), roof: it.roof || R(3).p(['ziegel', 'ziegel', 'ziegel', 'schiefer', 'schindel']) },
    PL = single(h, ctx.y0),
    X = PL.s,
    f = new Frame(it.x, ctx.y0, it.z, it.rot || 0);
  if (mauer) X.st = mat === 'ziegel' ? R(4).p([3, 4]) : R(4).i(3);
  X.gab = mauer ? R(6).p([1, 1, 6, 0]) : R(6).p([0, 2, 5]);
  X.box = false;
  // In der Mitte der Front bleiben die Fenster weg
  const streif = (x, z) => {
      const dx = x - f.x,
        dz = z - f.z;
      return Math.abs(dx * f.c - dz * f.s) < 0.95 && dx * f.s + dz * f.c > 0;
    },
    hof = [-0.3, 0.3].map((u) => (([x, , z]) => ({ x, z }))(f.p(u, 0, -it.d / 2 - 1))), // die Haustür liegt hinten
    g = house(h, { ...ctx, J: PL, near: () => true, paths: [{ w: 1, pts: hof }], hit: (x, y, z) => streif(x, z) || ctx.hit(x, y, z), street: () => false }),
    r = R(8),
    vor = (k) => PL.lv[k].hw - PL.L / 2,
    m = wallMap(f, -it.w / 2, it.d / 2, it.w / 2, it.d / 2, 0),
    u0 = it.w / 2,
    tc = X.tc,
    lu = mixc(X.pt, X.wc, 0.25);
  g.cut = g.nrm = g.piv = null;
  g.part = '';
  phase((g) => {
    P.door(g, m, u0, r, { w: 1.7, h: 2.2, paint: lu, frame: tc, arch: mauer, stoneC: mixc(X.sc, PAL.plaster[3], 0.3), step: false });
    P.lantern(g, m, u0 + 1.3, 1.8, r);
    // Luke mit zwei Flügeln
    const luke = (o, v, b, ho) => {
      const n = { at: (u, a, d) => m.at(u, a, o + 0.1 + d) };
      holz(g, () => {
        for (const e of [-1, 1]) {
          g.hx(n, u0 + (e > 0 ? 0.01 : -b), u0 + (e > 0 ? b : -0.01), v, v + ho, -0.1, 0.04, vary(r, lu, 0.1));
          g.hx(n, u0 + e * (b + 0.07) - 0.07, u0 + e * (b + 0.07) + 0.07, v, v + ho, -0.1, 0.09, tc);
        }
        for (const y of [0.28, ho - 0.36]) g.hx(n, u0 - b + 0.05, u0 + b - 0.05, v + y, v + y + 0.09, 0.04, 0.08, tc);
        g.hx(n, u0 - b - 0.2, u0 + b + 0.2, v + ho, v + ho + 0.14, -0.1, 0.12, tc);
        g.hx(n, u0 - b - 0.18, u0 + b + 0.18, v - 0.13, v, -0.1, 0.24, tc);
      });
    };
    for (let k = 1; k < it.h; k++) luke(vor(k), X.fh * k + X.fg + 0.12, 0.62, 1.5);
    // Kranbalken im Giebel mit Haube, Rolle und Last
    const vv = X.fh * it.h + X.fg + Math.min((it.w / 2) * PL.p * 0.46, 2.4),
      o0 = vor(it.h - 1),
      ov = 1.4,
      p = (x, y, z) => f.p(x, y, it.d / 2 + o0 + z);
    luke(o0, vv - 1.5, 0.42, 1.2);
    holz(g, () => {
      bar(g, p(0, vv, -0.9), p(0, vv, ov), 0.19, 0.23, tc);
      bar(g, p(0, vv - 0.75, 0.02), p(0, vv - 0.08, ov * 0.7), 0.12, 0.13, tc);
      bar(g, p(-0.42, vv + 0.05, ov * 0.8), p(0.42, vv + 0.05, ov * 0.8), 0.09, 0.5, tc);
    });
    P.gableRoof(g, f.sub(0, 0, it.d / 2 + o0 + ov / 2 - 0.05, -Math.PI / 2), { L: ov + 0.35, D: 0.42, y: vv + 0.32, p: 0.95, ov: 0.24, ox: 0.1, kind: X.rk === 'stroh' ? 'schindel' : X.rk, col: X.rc, mat: 'holz', pc: X.wc, tc, seed: it.seed + 1, winr: 0 });
    g.arc({ at: (u, v, d) => p(d, vv - 0.24 + v, ov - 0.14 + u) }, 0, 0, 0.02, 0.15, 0, TAU, 9, -0.05, 0.05, IRON);
    const t = p(0.02, vv - 0.4, ov - 0.02),
      F = new Frame(t[0], ctx.y0 + lerp(2.4, vv - 2, R(10).r(0.2, 0.9)), t[2], f.r + 0.3),
      ob = g.out.obst?.length;
    g.tube(t, F.p(0, 0.95, 0), 0.02, ROPE, 4);
    (R(10, 1).is(0.5) ? mini.crate : mini.sack)(g, F, r);
    if (ob !== undefined) g.out.obst.length = ob;
    for (const x of [-0.24, 0.24]) g.tube(F.p(x, 0.05, x), F.p(0, 0.95, 0), 0.013, ROPE, 3);
  }, 2)(g);
  const d = f.p(0, 0, it.d / 2 + 0.7);
  g.out.door = [d[0], d[1], d[2]];
  g.out.tore = [{ p: f.p(0, 0, it.d / 2), a: f.r, w: 1.7, h: 2.2, arch: mauer }];
  return g;
}
// ---------- Kran allein ----------
export function hafenkran(it, ctx) {
  const g = new G(it.seed),
    r = rng(it.seed, 5),
    y = ctx.pic ? 0 : Math.max(boden(it.x, it.z), WL + 0.3),
    f = new Frame(it.x, y, it.z, it.rot || 0);
  H.kran(g, f, it.seed, { pic: ctx.pic, big: it.gr || 1 });
  for (let i = 0; i < 3; i++) {
    const q = f.sub(-1.7 + i * 1.7, 0.02, -1.6 - (i % 2) * 0.3, r.r(-0.4, 0.4));
    if (!ctx.pic && (!ctx.free(q.x, q.z, 0.3) || Math.abs(boden(q.x, q.z) - y) > 0.3)) continue;
    r.is(0.5) ? mini.crate(g, q, r) : mini.barrel(g, q, r);
  }
  return g;
}
// ---------- Bootswerft ----------
export function werft(it, ctx) {
  const g = new G(it.seed),
    R = (...a) => rng(it.seed, 59, ...a),
    r = R(1),
    f = new Frame(it.x, 0, it.z, it.rot || 0),
    w = it.w,
    d = it.d,
    st = farbe({ ...it, mat: 'holz' }, R),
    fw = hex(0xc9a066), // frisches Holz
    hoehe = (v) => slip(it, v),
    at = (x, v, y = 0) => f.p(x, hoehe(v) + y, v),
    xb = -w * 0.12; // Mitte des Bootes
  // Bohlen quer, darauf zwei Gleitbahnen
  holz(g, () => {
    for (let v = -d / 2 + 0.1, i = 0; v < d / 2 - 0.1; i++) {
      const q = R(2, i),
        e = v + q.r(0.24, 0.34),
        a = xb - 1.9 + q.r(-0.12, 0.12),
        b = xb + 1.9 + q.r(-0.12, 0.12),
        p = [];
      for (const y of [-0.05, 0.02 + q() * 0.02]) p.push(at(a, v + 0.01, y), at(b, v + 0.01, y), at(b, e - 0.01, y), at(a, e - 0.01, y));
      if (!q.is(0.06)) g.hex8(p, vary(q, hoehe(v) < WL + 0.1 ? mixc(st.wc, NASS[0], 0.6) : st.wc, 0.18));
      v = e;
    }
    for (const x of [-0.75, 0.75]) for (let v = -d / 2 + 0.5; v < d / 2 - 0.3; v += 1) bar(g, at(xb + x, v, 0.1), at(xb + x, Math.min(d / 2, v + 1.02), 0.1), 0.22, 0.2, vary(r, st.tc, 0.08));
  });
  // Boot auf Kielpallen, mit dem Heck zum Wasser
  const v0 = -d * 0.1,
    nei = Math.atan2(hoehe(v0 + 2.6) - hoehe(v0 - 2.6), 5.2),
    by = hoehe(v0) + 0.62,
    cn = Math.cos(nei),
    sn = Math.sin(nei),
    bf = { p: (x, y, z) => f.p(xb - x, by + y * cn - z * sn, v0 - z * cn - y * sn) },
    rl = clamp(d * 0.29, 2.4, 4),
    B = Math.min(1.35, w * 0.2),
    stand = it.bau ?? 0.55,
    S = H.rumpf(g, bf, r, { L: rl, B, H: B * 1.02, auf: [clamp(stand + 0.25), clamp(stand - 0.12)], c: fw, c2: stand > 0.9 ? r.p(H.STREIF) : fw });
  holz(g, () => {
    for (let i = 0; i < 5; i++) {
      const z = lerp(-rl * 0.82, rl * 0.6, i / 4),
        a = bf.p(0, -0.14, z),
        y = hoehe(v0 - z) + 0.05;
      g.box(new Frame(a[0], 0, a[2], f.r), 0, y, 0, 0.7, a[1] - y, 0.26, vary(r, st.tc, 0.14));
    }
    // Stützen an beiden Seiten
    for (const e of [-1, 1])
      for (const t of [-0.6, 0, 0.55]) bar(g, at(xb - e * (B + 0.85), v0 - t * rl, 0.03), S.at(t, 0.72, e, 0.05), 0.09, 0.09, vary(r, PAL.wood[2], 0.12));
    // Gerüst an der offenen Seite
    const x = xb + B + 0.75;
    for (const t of [-0.45, 0.4]) {
      const v = v0 - t * rl;
      for (const o of [-0.22, 0.22]) bar(g, at(x + o * 1.4, v), at(x + o * 0.4, v, 0.86), 0.06, 0.06, vary(r, PAL.wood[0], 0.1));
      g.box(new Frame(...at(x, v, 0.82), f.r), 0, 0, 0, 0.6, 0.06, 0.12, PAL.wood[0]);
    }
    for (const o of [-0.13, 0.13]) bar(g, at(x + o, v0 - 0.62 * rl, 0.93), at(x + o, v0 + 0.6 * rl, 0.93), 0.24, 0.05, vary(r, fw, 0.12));
  });
  // Dach über dem Landende
  const sf = f.sub(xb, hoehe(-d / 2 + 1.6), -d / 2 + 2.3, Math.PI / 2),
    sl = 4.2,
    sb = Math.min(w * 0.36, 2.5),
    sh = 2.9,
    xs = [-sl / 2 + 0.1, 0, sl / 2 - 0.1],
    ro = it.roof || R(5).p(['schindel', 'ziegel', 'schindel', 'stroh']);
  holz(g, () => {
    for (const x of xs) {
      for (const z of [-sb, sb]) {
        const p = sf.p(x, 0, z),
          b = (ctx.pic ? sf.y : boden(p[0], p[2])) - 0.2;
        g.box(new Frame(p[0], b, p[2], sf.r), 0, 0, 0, 0.18, sf.y + sh - b, 0.18, vary(r, st.tc, 0.1));
        for (const e of [-1, 1]) if (Math.abs(x + e * 0.8) < sl / 2) bar(g, sf.p(x, sh - 0.85, z), sf.p(x + e * 0.75, sh - 0.08, z), 0.09, 0.1, st.tc);
        bar(g, sf.p(x, sh - 0.8, z), sf.p(x, sh - 0.08, z * 0.68), 0.09, 0.1, st.tc);
      }
      bar(g, sf.p(x, sh + 0.02, -sb - 0.1), sf.p(x, sh + 0.02, sb + 0.1), 0.15, 0.17, st.tc);
    }
    for (const z of [-sb, sb]) bar(g, sf.p(-sl / 2 - 0.2, sh, z), sf.p(sl / 2 + 0.2, sh, z), 0.17, 0.18, st.tc);
  });
  P.gableRoof(g, sf, { L: sl, D: sb, y: sh + 0.05, p: 0.85, ov: 0.45, ox: 0.4, kind: ro, col: R(6).p(PAL[ro]), mat: 'holz', pc: st.wc, tc: st.tc, seed: it.seed, winr: 0, gw: false, sag: 0.08 });
  // Drumherum: Holzlager, Werkbank, Teerkessel
  const obst = (g.out.obst ??= []),
    platz = (g.out.platz = []);
  phase((g) => {
    const bo = (x, v) => {
        const p = f.p(x, 0, v);
        return new Frame(p[0], ctx.pic ? hoehe(v) : boden(p[0], p[2]), p[2], f.r);
      },
      trocken = (F) => F.y > WL + 0.12,
      A = bo(w / 2 - 0.9, -d * 0.12);
    if (trocken(A)) {
      const B = A.sub(0, 0, 0, Math.PI / 2);
      holz(g, () => {
        for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) g.tube(B.p(-1.7 + r() * 0.2, 0.17 + j * 0.28, -0.5 + (i + j / 2) * 0.33), B.p(1.7 + r() * 0.2, 0.17 + j * 0.28, -0.5 + (i + j / 2) * 0.33), 0.165, vary(r, PAL.wood[r.i(2)], 0.16), 7);
      });
      obst.push([A.x, A.z, 1.3, A.y]);
    }
    const W0 = bo(w / 2 - 1.1, -d / 2 + 0.9);
    holz(g, () => {
      g.box(W0, 0, 0.78, 0, 1.7, 0.1, 0.62, vary(r, PAL.wood[2], 0.1));
      for (const x of [-0.7, 0.7]) for (const z of [-0.22, 0.22]) g.box(W0, x, 0, z, 0.1, 0.78, 0.1, st.tc);
      g.box(W0, -0.3, 0.88, 0, 0.5, 0.05, 0.12, fw);
      g.box(W0, 0.35, 0.88, 0.05, 0.14, 0.12, 0.3, PAL.wood[1]);
    });
    obst.push([W0.x, W0.z, 0.9, W0.y]);
    const T0 = bo(-w / 2 + 0.7, -d * 0.04);
    if (trocken(T0)) {
      for (let i = 0; i < 7; i++) ((a) => steinig(g, () => brocken(g, T0.x + Math.sin(a) * 0.42, T0.y + 0.05, T0.z + Math.cos(a) * 0.42, 0.3, P.stoneC(r, PAL.stone[1], 0.6), r)))((i / 7) * TAU);
      g.sphere(T0.p(0, 0.42, 0), 0.33, 0.27, 0.33, IRON, 0, 9, 6);
      g.cyl(T0, 0, 0.6, 0, 0.27, 0.27, 0.05, 9, H.TEER);
      g.sphere(T0.p(0, 0.08, 0), 0.3, 0.1, 0.3, hex(0xff8a3a), K.glow, 7, 4);
      mini.barrel(g, T0.sub(-0.1, 0, -1.1), r);
      obst.push([T0.x, T0.z, 0.6, T0.y]);
      const p = T0.p(0.8, 0, 0.3);
      platz.push({ k: 'stand', x: p[0], z: p[2], a: f.r - Math.PI / 2 });
    }
    H.waren(g, bo(-w / 2 + 0.8, -d / 2 + 1.4).sub(0, 0, 0, Math.PI / 2), R(12), 0.3);
    H.laterne(g, sf.sub(sl / 2 - 0.1, 0, -sb - 0.02, Math.PI), r, 2.3);
    for (const [x, v, a] of [[xb + B + 1.4, v0 - 0.6, -Math.PI / 2], [xb - B - 1.2, v0 + 1.1, Math.PI / 2]]) {
      const p = f.p(x, 0, v);
      platz.push({ k: 'holz', x: p[0], z: p[2], a: f.r + a });
    }
  }, 2)(g);
  g.out.top = hoehe(-d / 2) + 5.2;
  return g;
}
