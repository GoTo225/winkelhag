// Leben an den Hauswänden: ab und zu geht ein Fenster auf, jemand schaut heraus oder schüttelt ein Tuch aus.
// Schwalben fliegen im Sommer zu ihren Nestern unter dem Dach. Eine einzige Geometrie für alle, siehe rig.js.
import { Cast, Rig } from './rig.js';
import { figure, BONES, pose, stand, greif, Q, QN } from './figure.js';
import { hyp, rng, hex, clamp, TAU } from './util.js';
import { PAL } from './parts.js';
import { K } from './geo.js';
import { U } from './shade.js';
const LEUTE = ['magd', 'alt', 'kleid', 'hemd', 'kind', 'dame'],
  FERN = 34,
  JE = 13, // auf so viele Fenster in der Nähe kommt höchstens ein Mensch
  TUCH = [hex(0xeee6d2), hex(0xb8574a), hex(0x7f9aa8)],
  weich = (x) => x * x * (3 - 2 * x);
// Offenes Fenster: dunkler Raum, zwei Flügel mit Glas, ein Tuch. Alles in Einheitsgröße, die Knochen strecken es
function fenster(s) {
  const g = new Rig(s),
    q = rng(s, 3),
    dunkel = [0.03, 0.02, 0.012];
  g.on(0).quad([-0.5, 0, 0], [0.5, 0, 0], [0.5, 1, 0], [-0.5, 1, 0], dunkel, K.glow);
  for (const e of [1, -1]) {
    g.on(e > 0 ? 1 : 2);
    const h = PAL.timber[q.i(3)],
      B = (x0, x1, y0, y1, z = 0.022) => {
        const p = (x, y, z) => [e * x, y, z];
        g.hex8([p(x0, y0, -z), p(x1, y0, -z), p(x1, y1, -z), p(x0, y1, -z), p(x0, y0, z), p(x1, y0, z), p(x1, y1, z), p(x0, y1, z)], h);
      };
    B(0, 0.12, 0, 1);
    B(0.88, 1, 0, 1);
    B(0.12, 0.88, 0, 0.06);
    B(0.12, 0.88, 0.94, 1);
    B(0.12, 0.88, 0.48, 0.52, 0.012);
    g.quad([e * 0.1, 0.04, 0], [e * 0.9, 0.04, 0], [e * 0.9, 0.96, 0], [e * 0.1, 0.96, 0], [0.07, 0.1, 0.11]);
  }
  g.on(3);
  const c = TUCH[1 + (s % 2)];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    // heller Lappen mit farbigem Saum, einfarbig und lang sah er aus wie eine Hose
    const p = (a, b) => [(a / 4 - 0.5) * 0.44, -b * 0.08, Math.sin(a * 1.6 + b) * 0.02];
    g.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), j === 3 || i % 3 === 0 ? c : TUCH[0], K.cloth);
  }
  return g;
}
// Nur was über die Bank schaut: Hüfte, Beine, Rock und Umhang fallen weg, vom Rumpf das unterste Stück,
// damit nichts unter dem Fenster aus der Wand schaut
function oben(g) {
  g.fill();
  const D = g.D,
    w = [12, 16, 6, 1, 1],
    B = [];
  let n = 0;
  for (let q = 0; q < g.n; q++) {
    const b = g.B[q * 4];
    if (!b || b > 6 || (b === 1 && Math.max(D[0][q * 12 + 1], D[0][q * 12 + 4], D[0][q * 12 + 7], D[0][q * 12 + 10]) < 0.12)) continue;
    if (b === 1) for (let i = 1; i < 12; i += 3) D[0][q * 12 + i] = Math.max(D[0][q * 12 + i], 0.2);
    D.forEach((o, i) => o.copyWithin(n * w[i], q * w[i], (q + 1) * w[i]));
    B.push(b, b, b, b);
    n++;
  }
  g.n = n;
  g.B = B;
  return g;
}
function schwalbe(s) {
  const g = new Rig(s),
    o = hex(0x232a3c),
    u = hex(0xe6dccb);
  g.on(0).loft([[-0.1, 0.004, 0.004], [-0.05, 0.022, 0.02], [0.03, 0.03, 0.028], [0.075, 0.018, 0.018], [0.11, 0.003, 0.003]], 6, (j) => (i) => (i > 1 && i < 5 ? u : o), 0, 1);
  for (const e of [-1, 1]) g.quad([0, 0, -0.08], [e * 0.018, 0, -0.08], [e * 0.045, 0, -0.2], [e * 0.028, 0, -0.14], o);
  for (const e of [-1, 1]) g.on(e < 0 ? 1 : 2).quad([0, 0, 0.045], [e * 0.13, 0.01, 0.035], [e * 0.24, 0, -0.07], [0, 0, -0.03], o);
  return g;
}
export const FASSADE = {
  life(W, scene) {
    const C = new Cast(scene),
      L = LEUTE.map((k, i) => {
        const f = figure(8200 + i * 13, k);
        return { ...f, b: C.add(oben(f.g), BONES), w: C.add(fenster(60 + i), 4), q: new Float32Array(QN), s: k === 'kind' ? f.s ?? 0.72 : 0.96, on: null, t: 2 + i * 7 + Math.random() * 6, k };
      }),
      V = [...Array(6)].map((_, i) => ({ b: C.add(schwalbe(90 + i), 3), on: null, u: i * 0.31, i }));
    C.build();
    C.mesh.visible = false;
    let F = [],
      N = [],
      lebt = false,
      such = 0,
      pause = 0; // bis der nächste erscheinen darf
    const weg = (f) => {
      if (!f.on) return;
      f.on = null;
      C.hide(f.b, BONES);
      C.hide(f.w, 4);
    };
    const nah = () => {
      const e = U.uEye.value;
      F = [];
      N = [];
      for (const n of W.M.values()) {
        const o = n.out;
        if (!n.mesh || (!o.fen && !o.nest) || n.grow !== null || W.sites.has(n.mesh.userData.id) || hyp(n.x - e.x, n.z - e.z) > FERN) continue;
        for (const f of o.fen || []) if (Array.isArray(f) && f[4] > 0.85 && f[3] > 0.72 && !f[8]?.arch && !f[8]?.kiste && !f[8]?.voll) F.push([n, f]);
        for (const p of o.nest || []) N.push([n, p]);
      }
    };
    const da = (n) => W.M.get(n.mesh?.userData.id) === n;
    return {
      C,
      L,
      F: () => F,
      build() {
        nah();
      },
      tick(t, dt, env) {
        if ((such -= dt) < 0) {
          such = 2.5;
          nah();
        }
        const e = U.uEye.value,
          tag = env.night < 0.55 && env.rain < 0.35;
        let an = false;
        pause -= dt;
        // in einem Weiler mit wenigen Fenstern höchstens einer und viel seltener
        const N1 = F.length,
          max = Math.max(1, (N1 / JE) | 0);
        for (const f of L) {
          f.t -= dt;
          if (!f.on) {
            if (f.t > 0 || pause > 0 || !tag || !N1) continue;
            f.t = 3 + Math.random() * 6;
            if (L.reduce((s, o) => s + !!o.on, 0) >= max || (N1 < JE && Math.random() > (N1 / JE) * 0.15)) continue;
            // ein Fenster, das zur Kamera schaut und an dem noch niemand steht
            const [n, w] = F[(Math.random() * F.length) | 0],
              p = w[0].at(w[1], w[2], 0),
              z = w[0].at(w[1], w[2], 1);
            if (!da(n) || (z[0] - p[0]) * (e.x - p[0]) + (z[2] - p[2]) * (e.z - p[2]) < 0 || w === f.zul || (f.k === 'dame' && w[4] < 1.1) || L.some((o) => o.on && (o.on.n === n || hyp(o.on.p[0] - p[0], o.on.p[2] - p[2]) < 4))) continue;
            f.zul = w; // beim nächsten Mal ein anderes Fenster
            pause = 4 + Math.random() * 7;
            f.on = { n, w, p, a: Math.atan2(z[0] - p[0], z[2] - p[2]), z: 0, bis: 9 + Math.random() * 14, tuch: f.k !== 'kind' && Math.random() < 0.4, o: Math.random() * 9 };
          }
          const o = f.on;
          if (!da(o.n)) {
            weg(f);
            f.t = 4;
            continue;
          }
          an = true;
          o.bis -= dt;
          o.z = clamp(o.z + (o.bis > 0 && tag ? dt : -dt) * 0.9);
          if (o.z <= 0) {
            weg(f);
            f.t = 5 + Math.random() * 16;
            continue;
          }
          const [m, u, v, w, h, deep] = o.w,
            k = weich(clamp(o.z * 1.6)),
            r = weich(clamp(o.z * 1.6 - 0.6)), // erst die Flügel, dann der Mensch
            A = (x, y, z) => m.at(u + x, v + y, z),
            p = A(0, 0.01, -deep + 0.058);
          C.set(f.w, p[0], p[1], p[2], o.a);
          strecke(C, f.w, w, h);
          for (const s of [-1, 1]) {
            const g = A(s * (w / 2 - 0.02), 0.02, -deep + 0.075),
              b = f.w + (s < 0 ? 1 : 2);
            C.set(b, g[0], g[1], g[2], o.a + s * k * 1.5);
            strecke(C, b, w / 2 - 0.02, h - 0.04);
          }
          // Der Oberkörper lehnt sich hinaus, die Hände liegen auf der Bank oder halten das Tuch davor, damit es frei hängt
          const y = f.k === 'kind' ? -0.46 : -0.86,
            P = A(Math.sin(t * 0.3 + o.o) * 0.04, y, -deep - 0.36 + r * 0.33),
            q = stand(f.q),
            tu = o.tuch && o.bis > 1 && (t + o.o) % 7 < 3.6 ? 1 : 0;
          f.x = P[0];
          f.y = P[1];
          f.z = P[2];
          f.a = o.a;
          q[Q.tp] = 0.3 * r;
          q[Q.ny] = Math.sin(t * 0.55 + o.o) * 0.75 * (1 - tu);
          q[Q.np] = 0.12 * Math.sin(t * 0.37 + o.o);
          const sc = tu * Math.sin(t * 13) * 0.09;
          q[Q.lx] = -0.17;
          q[Q.rx] = 0.17;
          q[Q.ly] = q[Q.ry] = 0.06 + tu * 0.14 + sc;
          q[Q.lz] = q[Q.rz] = 0.27 + tu * 0.1;
          if (r < 0.03) C.hide(f.b, BONES);
          else {
            pose(C, f, q);
            for (const e of [-1, 1]) greif(C, f.b, f.s, e, A(e * Math.min(0.17, w / 2 - 0.2), 0.1 + tu * 0.14 + sc * 0.5, -deep * 0.5 + r * 0.12 + tu * (0.27 + deep * 0.5)), 1);
          }
          if (tu && r > 0.9) {
            const [a, b] = [C.pt(f.b + 4, 0, -0.25, 0.01, []), C.pt(f.b + 6, 0, -0.25, 0.01, [])];
            C.set(f.w + 3, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, o.a, -0.3 - sc * 3);
          } else C.hide(f.w + 3);
        }
        // Schwalben: Schleife hinaus, zurück ans Nest, kurz sitzen
        const warm = tag && env.warm && N.length > 0;
        for (const f of V) {
          if (f.on && (!da(f.on[0]) || (f.u > 1 && !warm))) (f.on = null), C.hide(f.b, 3);
          if (!f.on || f.u > 1) {
            if (!warm || Math.random() > dt * 0.5 * (1 + N.length)) {
              if (f.on) an = true;
              continue;
            }
            f.on = N[(Math.random() * N.length) | 0];
            f.u = 0;
            f.d = 9 + Math.random() * 5;
            f.r = 5 + Math.random() * 6;
            f.h = 1 + Math.random() * 3.5;
            f.s = Math.random() < 0.5 ? -1 : 1;
          }
          an = true;
          f.u += dt / f.d;
          const [, n] = f.on,
            ort = (x) => {
              const a = clamp(x) * TAU,
                w = Math.sin(a / 2),
                vo = (1 - Math.cos(a)) * 0.5 * f.r + 0.06,
                se = Math.sin(a) * f.r * 0.7 * f.s + Math.sin(a * 2) * 1.2 * w,
                S = Math.sin(n[3]),
                c = Math.cos(n[3]);
              return [n[0] + S * vo + c * se, n[1] - 0.02 + w * f.h * Math.sin(a * 1.5 + f.i) * 0.5 + w * f.h * 0.5, n[2] + c * vo - S * se];
            },
            p = ort(f.u),
            z = ort(f.u + 0.012),
            fl = f.u > 0.97 || f.u < 0.02 ? 0 : 1,
            a = fl ? Math.atan2(z[0] - p[0], z[2] - p[2]) : n[3] + Math.PI,
            d = hyp(z[0] - p[0], z[2] - p[2]) || 1,
            gl = Math.sin(t * 1.3 + f.i * 2) > 0.2 ? 0.25 : 1; // mal schlagen, mal gleiten
          C.set(f.b, p[0], p[1], p[2], a, fl ? -Math.atan2(z[1] - p[1], d) : -0.9, fl * Math.sin(t * 0.9 + f.i) * 0.5, 1.15);
          for (const s of [1, 2]) C.sub(f.b + s, f.b, 0, 0.012, 0, fl ? 0 : (s < 2 ? -1 : 1) * 1.2, 0, (s < 2 ? -1 : 1) * fl * gl * Math.sin(t * 26 + f.i) * 0.7);
        }
        if (an || lebt) C.flush();
        C.mesh.visible = lebt = an;
      },
    };
  },
};
// Knochen b in seiner eigenen Breite und Höhe strecken
function strecke(C, b, w, h) {
  const M = C.M,
    o = b * 12;
  for (let i = 0; i < 12; i += 4) {
    M[o + i] *= w;
    M[o + i + 1] *= h;
  }
}
