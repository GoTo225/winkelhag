// Bild: Szene in HDR, Umgebungsschatten, Leuchten, Tiefenunschärfe, Farbstimmung. Alles in TSL, läuft auf WebGPU und WebGL 2
import * as T from 'three';
import { Fn, If, Loop, Break, uniform, texture, screenUV, screenCoordinate, positionGeometry, float, int, vec2, vec3, vec4, ivec2, abs, clamp, cos, cross, dot, exp, fract, length, max, min, mix, normalize, pow, sin, smoothstep, sqrt, step } from 'three/tsl';
const GA = 2.399963; // Goldener Winkel
export class Post {
  constructor(r) {
    this.r = r;
    const o = { type: T.HalfFloatType, depthBuffer: false };
    this.main = new T.RenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, storeMultisampledColorBuffer: false });
    this.main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    // Abstand zur Kamera in Metern: einmal aus der vierfachen Tiefe gelesen, danach billig
    this.z = new T.RenderTarget(4, 4, { type: T.FloatType, format: T.RedFormat, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    this.ao = new T.RenderTarget(4, 4, { format: T.RGFormat, depthBuffer: false });
    this.ao2 = this.ao.clone();
    this.b = [0, 1, 2, 3, 4].map(() => new T.RenderTarget(4, 4, o));
    this.q = new T.QuadMesh();
    const u = (this.u = {
      nf: uniform(new T.Vector2(0.8, 1500)), // nah, fern
      iP: uniform(new T.Vector2(1, 1)), // Bildrand bei Abstand 1
      P: uniform(1),
      sz: uniform(new T.Vector2(4, 4)),
      n: uniform(14),
      sh: uniform(0.011),
      SM: uniform(new T.Matrix4()),
      iV: uniform(new T.Matrix4()),
      foc: uniform(50),
      dof: uniform(1),
      night: uniform(0),
      asp: uniform(1),
      bl: uniform(1),
      ao: uniform(1),
      ray: uniform(0),
      lo: uniform(new T.Color()),
      hi: uniform(new T.Color()),
      rc: uniform(new T.Color()),
      tm: uniform(0),
    });
    const M = (name, f) => {
      const m = new T.NodeMaterial();
      m.name = name;
      m.vertexNode = vec4(positionGeometry.xy, 0, 1);
      m.fragmentNode = Fn(f)();
      m.depthTest = m.depthWrite = false;
      m.fog = false;
      return m;
    };
    const tz = texture(this.z.texture),
      zAt = (q) => tz.load(ivec2(clamp(q.mul(u.sz), vec2(0), u.sz.sub(1)))).r, // q = Bildkoordinate, 0 oben
      vp = (q, z) => vec3(vec2(q.x.mul(2).sub(1), q.y.mul(-2).add(1)).mul(u.iP), -1).mul(z);
    this.mZ = M('tiefe', () => {
      const d = texture(this.main.depthTexture).load(ivec2(screenCoordinate.xy)).r,
        n = u.nf.x,
        f = u.nf.y;
      return vec4(n.mul(f).div(f.sub(d.mul(f.sub(n)))), 0, 0, 1);
    });
    this.zAt = zAt;
    this.vp = vp;
    this.M = M;
    this.mAO = [M('schatten', () => this.aoF(null)), null];
    const ta = texture(this.ao.texture);
    this.mBl = M('schatten weich', () => {
      const s = vec2(0).toVar(),
        w = float(0).toVar(),
        v = screenUV,
        px = vec2(2).div(u.sz).toConst(),
        c = zAt(v).toConst(),
        kf = float(2.5).div(c.mul(0.03).add(1)).toConst();
      for (let j = -2; j < 2; j++)
        for (let i = -2; i < 2; i++) {
          const q = v.add(vec2(i + 0.5, j + 0.5).mul(px)).toConst(),
            k = max(0.001, float(1).sub(abs(zAt(q).sub(c)).mul(kf))).toConst();
          s.addAssign(ta.sample(q).level(0).rg.mul(k));
          w.addAssign(k);
        }
      return vec4(s.div(w), 0, 1);
    });
    // Leuchten: je Stufe halb so groß
    this.mDn = this.b.map((_, k) => {
      const src = k ? this.b[k - 1] : this.main,
        t = texture(src.texture);
      return M('leuchten ' + k, () => {
        const c = vec3(0).toVar(),
          px = vec2(1.4).div(vec2(t.size(int(0)))).toConst();
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++)
            c.addAssign(
              min(t.sample(screenUV.add(vec2(i, j).mul(px))).level(0).rgb, vec3(24)).mul(((i ? 1 : 2) * (j ? 1 : 2)) / 16),
            );
        return vec4(c, 1);
      });
    });
    const tm = texture(this.main.texture),
      tb = this.b.map((b) => texture(b.texture)),
      t2 = texture(this.ao2.texture);
    this.mFi = M('bild', () => {
      const v = screenUV,
        d = zAt(v).toConst(),
        c = tm.sample(v).level(0).rgb.toVar(),
        A = vec2(1, 0).toVar();
      If(u.ao.greaterThan(0), () => {
        A.assign(t2.sample(v).level(0).rg);
      });
      const co = clamp(abs(d.sub(u.foc)).sub(u.foc.mul(0.26)).div(u.foc.mul(0.95)), 0, 1).mul(u.dof).mul(d.greaterThan(1200).select(0.5, 1)).toConst();
      If(co.greaterThan(0.01), () => {
        const s = c.toVar(),
          w = float(1).toVar(),
          far = d.sub(u.foc.mul(0.2)).toConst();
        Loop(20, ({ i }) => {
          const k = float(i),
            a = k.mul(GA),
            r = sqrt(k.add(0.5).div(20)).mul(co).mul(0.0085),
            q = v.add(vec2(cos(a).div(u.asp), sin(a)).mul(r)).toConst(),
            ww = zAt(q).lessThan(far).select(0.25, 1).toConst();
          s.addAssign(min(tm.sample(q).level(0).rgb, vec3(10)).mul(ww));
          w.addAssign(ww);
        });
        c.assign(s.div(w));
      });
      c.mulAssign(mix(vec3(1), mix(u.lo.mul(1.3).add(0.17), vec3(1), A.x), exp(d.mul(-0.006))));
      c.addAssign(u.rc.mul(A.y).mul(u.ray));
      const b = tb.reduce((s, t, i) => s.add(t.sample(v).level(0).rgb.mul([0.12, 0.24, 0.28, 0.22, 0.16][i])), vec3(0)).toConst();
      c.addAssign(max(b.sub(mix(0.62, 0.12, u.night)), 0).mul(mix(0.32, 0.62, u.night)).mul(u.bl));
      c.assign(mix(c, b, 0.05).mul(mix(1, 1.3, u.night)).mul(0.86));
      c.assign(clamp(c.mul(c.mul(2.51).add(0.03)).div(c.mul(c.mul(2.43).add(0.59)).add(0.14)), 0, 1));
      const l = dot(c, vec3(0.3, 0.59, 0.11)).toConst();
      c.assign(mix(vec3(l), c, 1.04));
      c.assign(mix(c, c.mul(c).mul(float(3).sub(c.mul(2))), 0.16));
      c.addAssign(u.lo.mul(0.24).mul(smoothstep(0, 0.42, l).oneMinus()));
      c.mulAssign(mix(vec3(1), u.hi, smoothstep(0.12, 0.75, l)));
      const q = v.sub(0.5).mul(vec2(0.95, 1.05)).toConst();
      c.mulAssign(float(1).sub(dot(q, q).mul(0.36)));
      c.assign(mix(c.mul(12.92), pow(max(c, vec3(0)), vec3(1 / 2.4)).mul(1.055).sub(0.055), step(vec3(0.0031308), c)));
      const g = fract(sin(dot(screenCoordinate.xy.add(u.tm), vec2(12.9898, 78.233))).mul(43758.5453)).sub(0.5);
      return vec4(c.add(g.mul(0.014)), 1);
    });
  }
  // Umgebungsschatten in x, Sonnenstrahlen in y (tS = Schattenkarte oder null)
  aoF(tS) {
    const { u, zAt, vp } = this,
      v = screenUV,
      z = zAt(v).toConst(),
      p = vp(v, z).toConst(),
      a = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).toVar(),
      ry = float(0).toVar(),
      occ = float(0).toVar();
    if (tS) {
      const o = u.iV.mul(vec4(0, 0, 0, 1)).xyz.toConst(),
        e = u.iV.mul(vec4(p.mul(min(1, float(150).div(max(z, 1)))), 0)).xyz.toConst(),
        ts = vec2(tS.size(int(0))).toConst();
      Loop(10, ({ i }) => {
        const w = o.add(e.mul(float(i).add(a).div(10))).toConst(),
          c = u.SM.mul(vec4(w, 1)).xyz.toConst(),
          l = float(1).toVar();
        If(max(abs(c.x.sub(0.5)), abs(c.y.sub(0.5))).lessThan(0.49), () => {
          l.assign(step(c.z.sub(0.002), tS.load(ivec2(vec2(c.x, c.y.oneMinus()).mul(ts))).r));
        });
        ry.addAssign(exp(max(w.y, 0).mul(-0.1)).mul(smoothstep(-4, 1, w.y)).mul(l));
      });
      ry.assign(clamp(ry.mul(0.1).mul(min(length(e), 150)).mul(u.sh), 0, 1));
    }
    If(z.lessThan(1470), () => {
      const px = vec2(2).div(u.sz).toConst(),
        nb = (x, y) => {
          const q = v.add(vec2(x, y).mul(px)).toConst();
          return vp(q, zAt(q)).toConst();
        },
        r = nb(1, 0).sub(p).toConst(),
        l = p.sub(nb(-1, 0)).toConst(),
        t = nb(0, -1).sub(p).toConst(),
        b = p.sub(nb(0, 1)).toConst(),
        n = normalize(cross(abs(r.z).lessThan(abs(l.z)).select(r, l), abs(t.z).lessThan(abs(b.z)).select(t, b))).toConst(),
        ps = u.P.mul(0.5).div(max(z, 0.1)).toConst(),
        ax = u.sz.y.div(u.sz.x).toConst(),
        bias = z.mul(0.0012).add(0.03).toConst();
      a.mulAssign(6.283);
      Loop(14, ({ i }) => {
        const k = float(i).add(0.5).div(u.n).toConst();
        If(k.greaterThan(1), () => {
          Break();
        });
        const R = k.lessThan(0.5).select(0.55, 1.7).mul(sqrt(k)).mul(ps);
        a.addAssign(GA);
        const q = v.add(vec2(cos(a).mul(ax), sin(a).negate()).mul(min(R, 0.16))).toConst(),
          s = vp(q, zAt(q)).sub(p).toConst(),
          l2 = dot(s, s).toConst();
        occ.addAssign(max(dot(s, n).sub(bias), 0).div(l2.add(0.12)).mul(smoothstep(0.8, 3.2, sqrt(l2)).oneMinus()));
      });
    });
    return vec4(clamp(float(1).sub(occ.mul(1.75).div(u.n)), 0, 1), ry, 0, 1);
  }
  size(w, h, s) {
    if (this.main.samples !== s) {
      this.main.samples = s;
      this.mZ.needsUpdate = true;
    }
    this.main.dispose();
    this.main.setSize(w, h);
    this.z.setSize(w, h);
    const a = w >> 1,
      b = h >> 1;
    this.ao.setSize(a, b);
    this.ao2.setSize(a, b);
    this.b.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
    this.u.sz.value.set(w, h);
    this.w = w;
    this.h = h;
  }
  pass(m, t) {
    this.q.material = m;
    this.r.setRenderTarget(t);
    this.r.render(this.q, this.q.camera);
  }
  render(sc, cam, { foc, dof, night, ao = true, aoN = 14, t = 0, sky = null, rays = 0 }) {
    const r = this.r,
      u = this.u,
      e = cam.projectionMatrixInverse.elements;
    r.setRenderTarget(this.main);
    r.render(sc, cam);
    u.nf.value.set(cam.near, cam.far);
    u.iP.value.set(e[0], e[5]);
    u.P.value = cam.projectionMatrix.elements[5];
    this.pass(this.mZ, this.z);
    const S = sky?.l.shadow,
      D = S?.map?.depthTexture,
      k = ao && rays && D && r.backend.isWebGPUBackend ? rays : 0; // WebGL kann die Schattenkarte nicht roh lesen
    u.ao.value = +ao;
    u.ray.value = k;
    if (ao) {
      u.n.value = aoN;
      if (k) {
        this.tS ??= texture(D);
        this.tS.value = D;
        this.mAO[1] ??= this.M('schatten und strahlen', () => this.aoF(this.tS));
        u.SM.value.copy(S.matrix);
        u.iV.value.copy(cam.matrixWorld);
      }
      this.pass(this.mAO[k ? 1 : 0], this.ao);
      this.pass(this.mBl, this.ao2);
    }
    this.b.forEach((b, i) => this.pass(this.mDn[i], b));
    if (sky) {
      u.lo.value.copy(sky.lo);
      u.hi.value.copy(sky.hi);
      u.rc.value.copy(sky.lc).multiplyScalar(0.2 * (1 - night * 0.6));
    }
    u.foc.value = foc;
    u.dof.value = dof;
    u.night.value = night;
    u.asp.value = this.w / this.h;
    u.tm.value = t % 7;
    // Das Bild ist schon fertig umgerechnet, ohne diese Zeile käme ein weiterer Durchgang dazu
    const cs = r.outputColorSpace;
    r.outputColorSpace = T.ColorManagement.workingColorSpace;
    this.pass(this.mFi, null);
    r.outputColorSpace = cs;
  }
}
