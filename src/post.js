// Bild: Szene in HDR, Umgebungsschatten, Leuchten, Tiefenunschärfe, Farbstimmung. Alles in TSL, läuft auf WebGPU und WebGL 2
import * as T from '../vendor/three.webgpu.js';
import { laden } from './sieb.js';
import {
  Fn,
  If,
  Loop,
  uniform,
  texture,
  screenUV,
  screenCoordinate,
  positionGeometry,
  float,
  int,
  vec2,
  vec3,
  vec4,
  ivec2,
  abs,
  clamp,
  cos,
  cross,
  dot,
  exp,
  floor,
  fract,
  length,
  max,
  min,
  mix,
  normalize,
  pow,
  sin,
  smoothstep,
  sqrt,
  step,
} from '../vendor/three.tsl.js';
const GA = 2.399963; // Goldener Winkel
// Streumuster je Bildpunkt, verteilt sich gleichmäßig über 4 mal 4 Punkte
const rausch = () => fract(fract(dot(floor(screenCoordinate.xy).add(0.5), vec2(0.06711056, 0.00583715))).mul(52.9829189));
const DUNST = 0.8; // so viel der Luft liegt im Schnitt in der Sonne
export class Post {
  constructor(r) {
    this.r = r;
    const o = { type: T.HalfFloatType, depthBuffer: false };
    // Auf WebGPU fasst mische() die vier Proben selbst zusammen, sonst macht es der Treiber
    const roh = (this.roh = r.backend.isWebGPUBackend === true && !!r.backend.device && typeof r.backend.get === 'function');
    this.main = new T.RenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, storeMultisampledColorBuffer: roh, resolveColorBuffer: !roh });
    this.main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    // Abstand zur Kamera in Metern: einmal aus der vierfachen Tiefe gelesen, danach billig
    this.z = new T.RenderTarget(4, 4, { type: T.FloatType, format: T.RedFormat, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    this.z2 = this.z.clone(); // halb so fein, für die weit gestreuten Proben
    this.ao = new T.RenderTarget(4, 4, { format: T.RedFormat, depthBuffer: false });
    this.ray = this.ao.clone();
    this.sk = this.z.clone(); // Schattenkarte grob, für die Strahlen fein genug und viel schneller zu lesen
    this.sk.setSize(1024, 1024);
    this.ao2 = new T.RenderTarget(4, 4, { format: T.RGFormat, depthBuffer: false });
    this.b = [0, 1, 2, 3, 4].map(() => new T.RenderTarget(4, 4, o));
    this.q = new T.QuadMesh();
    const u = (this.u = {
      nf: uniform(new T.Vector2(0.8, 1500)), // nah, fern
      iP: uniform(new T.Vector2(1, 1)), // Bildrand bei Abstand 1
      P: uniform(1),
      sz: uniform(new T.Vector2(4, 4)),
      s2: uniform(new T.Vector2(4, 4)),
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
      fp: uniform(new T.Vector3()), // Detailmodus: Mitte des Gebäudes im Kameraraum, ab wo alles zurücktritt und wie sehr
      fr: uniform(new T.Vector2(1, 2)),
      fk: uniform(0),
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
    this.mZ2 = M('tiefe halb', () => vec4(tz.load(ivec2(screenCoordinate.xy).mul(2).add(1)).r, 0, 0, 1));
    Object.assign(this, { zAt, vp, M, mAO: {}, mBl: [] });
    this.wA = (k) =>
      M('schatten weich', () => {
        const s = vec2(0).toVar(),
          w = float(0).toVar(),
          v = screenUV,
          ta = texture(this.ao.texture),
          tr = texture(this.ray.texture),
          px = vec2(2).div(u.sz).toConst(),
          c = zAt(v).toConst(),
          kf = float(2.5).div(c.mul(0.03).add(1)).toConst();
        for (let j = -2; j < 2; j++)
          for (let i = -2; i < 2; i++) {
            const q = v.add(vec2(i + 0.5, j + 0.5).mul(px)).toConst(),
              g = max(0.001, float(1).sub(abs(zAt(q).sub(c)).mul(kf))).toConst();
            s.addAssign(vec2(ta.sample(q).level(0).r, k ? tr.sample(q).level(0).r : 0).mul(g));
            w.addAssign(g);
          }
        return vec4(s.div(w), 0, 1);
      });
    // Leuchten: je Stufe halb so groß
    this.mDn = this.b.map((_, k) => {
      const src = k ? this.b[k - 1] : this.main,
        t = texture(src.texture);
      return M('leuchten ' + k, () => {
        const c = vec3(0).toVar(),
          px = vec2(1.4)
            .div(vec2(t.size(int(0))))
            .toConst();
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) c.addAssign(min(t.sample(screenUV.add(vec2(i, j).mul(px))).level(0).rgb, vec3(24)).mul(((i ? 1 : 2) * (j ? 1 : 2)) / 16));
        return vec4(c, 1);
      });
    });
    const tm = texture(this.main.texture),
      tb = this.b.map((b) => texture(b.texture)),
      t2 = texture(this.ao2.texture);
    this.bildM = (roh) =>
      M('bild', () => {
        const v = screenUV,
          d = zAt(v).toConst(),
          cA = tm.sample(v).level(0).toConst(),
          c = cA.rgb.toVar(),
          A = vec2(1, 0).toVar();
        If(u.ao.greaterThan(0), () => {
          A.assign(t2.sample(v).level(0).rg);
        });
        const co = roh
          ? cA.a
          : clamp(abs(d.sub(u.foc)).sub(u.foc.mul(0.26)).div(u.foc.mul(0.95)), 0, 1)
              .mul(u.dof)
              .mul(d.greaterThan(1200).select(0.5, 1));
        If(co.greaterThan(0.01), () => {
          const s = c.toVar(),
            w = float(1).toVar(),
            far = (roh ? co.sub(0.21) : d.sub(u.foc.mul(0.2))).toConst();
          const r = vec2(co.mul(0.0085).div(u.asp), co.mul(0.0085)).toConst();
          for (let i = 0; i < 20; i++) {
            const k = Math.sqrt((i + 0.5) / 20),
              q = v.add(vec2(Math.cos(i * GA) * k, Math.sin(i * GA) * k).mul(r)).toConst(),
              x = tm.sample(q).level(0).toConst(),
              // Vorderes blutet nicht in den weichen Grund. Auf WebGPU steht die Unschärfe im Alpha, das spart das Lesen der Tiefe
              ww = (roh ? x.a.lessThan(far) : zAt(q).lessThan(far)).select(0.25, 1).toConst();
            s.addAssign(min(x.rgb, vec3(10)).mul(ww));
            w.addAssign(ww);
          }
          c.assign(s.div(w));
        });
        c.mulAssign(mix(vec3(1), mix(u.lo.mul(1.3).add(0.17), vec3(1), A.x), exp(d.mul(-0.006))));
        c.addAssign(u.rc.mul(A.y).mul(u.ray));
        const b = tb.reduce((s, t, i) => s.add(t.sample(v).level(0).rgb.mul([0.12, 0.24, 0.28, 0.22, 0.16][i])), vec3(0)).toConst();
        c.addAssign(
          max(b.sub(mix(0.62, 0.12, u.night)), 0)
            .mul(mix(0.32, 0.62, u.night))
            .mul(u.bl),
        );
        c.assign(
          mix(c, b, 0.05)
            .mul(mix(1, 1.3, u.night))
            .mul(0.86),
        );
        c.assign(clamp(c.mul(c.mul(2.51).add(0.03)).div(c.mul(c.mul(2.43).add(0.59)).add(0.14)), 0, 1));
        const l = dot(c, vec3(0.3, 0.59, 0.11)).toConst();
        c.assign(mix(vec3(l), c, 1.04));
        c.assign(mix(c, c.mul(c).mul(float(3).sub(c.mul(2))), 0.16));
        c.addAssign(u.lo.mul(0.24).mul(smoothstep(0, 0.42, l).oneMinus()));
        c.mulAssign(mix(vec3(1), u.hi, smoothstep(0.12, 0.75, l)));
        If(u.fk.greaterThan(0), () => {
          const g = dot(c, vec3(0.3, 0.59, 0.11)).toConst(),
            w = smoothstep(u.fr.x, u.fr.y, length(vp(v, d).sub(u.fp))).mul(u.fk).toConst();
          c.assign(mix(c, mix(vec3(g), c, 0.42).mul(0.66).add(vec3(0.03, 0.035, 0.045)), w));
        });
        const q = v.sub(0.5).mul(vec2(0.95, 1.05)).toConst();
        c.mulAssign(float(1).sub(dot(q, q).mul(0.36)));
        c.assign(
          mix(
            c.mul(12.92),
            pow(max(c, vec3(0)), vec3(1 / 2.4))
              .mul(1.055)
              .sub(0.055),
            step(vec3(0.0031308), c),
          ),
        );
        const g = fract(sin(dot(screenCoordinate.xy.add(u.tm), vec2(12.9898, 78.233))).mul(43758.5453)).sub(0.5);
        return vec4(c.add(g.mul(0.014)), 1);
      });
  }
  // Vier Proben je Bildpunkt zusammenfassen, helle gedämpft: so bleiben Kanten vor hellem Himmel und Lampen fein gestuft.
  // Gibt zugleich den Abstand in Metern aus. Roh in WGSL, weil TSL Farbtexturen mit mehreren Proben nicht lesen kann
  // Greift dafür in das Innere von three. Fehlt dort etwas, sagt mische() nein und einfach() übernimmt
  mische(cam) {
    const B = this.r.backend,
      d = B.device,
      f = B.get(this.main.texture),
      ziel = B.get(this.z.texture)?.texture,
      tief = B.get(this.main.depthTexture)?.texture;
    if (!f?.msaaTexture || !f.texture || !ziel || !tief || f.msaaTexture.sampleCount !== 4 || tief.sampleCount !== 4) return false;
    if (this.offen) return true;
    const G = (this.G ??= (() => {
      d.pushErrorScope('validation');
      const module = d.createShaderModule({
        code: `@group(0)@binding(0) var c:texture_multisampled_2d<f32>;@group(0)@binding(1) var t:texture_depth_multisampled_2d;@group(0)@binding(2) var<uniform> n:array<vec4f,2>;
struct A{@location(0) c:vec4f,@location(1) z:f32}
@vertex fn v(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.);}
// Unschärfe (Alpha) je Probe: an scharfen Kanten vor weichem Grund stuft sie fein ab statt hart umzuschalten
@fragment fn f(@builtin(position) p:vec4f)->A{let q=vec2i(p.xy);var s=vec4f(0.);var co=0.;var z0=0.;
for(var i=0;i<4;i++){let x=textureLoad(c,q,i).rgb;let w=1./(1.+max(x.r,max(x.g,x.b)));s+=vec4f(x*w,w);
let z=n[0].x*n[0].y/(n[0].y-textureLoad(t,q,i)*(n[0].y-n[0].x));if(i==0){z0=z;}co+=clamp((abs(z-n[1].x)-n[1].x*.26)/(n[1].x*.95),0.,1.)*select(1.,.5,z>1200.);}
return A(vec4f(s.rgb/s.w,co*.25*n[1].y),z0);}`,
      });
      const wie = { layout: 'auto', vertex: { module }, fragment: { module, targets: [{ format: 'rgba16float' }, { format: 'r32float' }] } };
      if (laden.an) {
        // hinter dem Ladebild nebenher, die Bilder bis dahin sieht niemand
        this.offen = true;
        laden.an(
          d.createRenderPipelineAsync(wie).then(
            (p) => ((this.G.p = p), (this.offen = false)),
            (e) => ((this.offen = false), this.einfach(e.message)),
          ),
        );
      }
      const g = {
        p: laden.an ? null : d.createRenderPipeline(wie),
        b: d.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }),
      };
      d.popErrorScope().then((e) => e && this.einfach(e.message));
      return g;
    })());
    if (this.offen) return true;
    if (G.t !== f.msaaTexture) {
      G.t = f.msaaTexture;
      G.g = d.createBindGroup({
        layout: G.p.getBindGroupLayout(0),
        entries: [f.msaaTexture, tief].map((x, binding) => ({ binding, resource: x.createView() })).concat({ binding: 2, resource: { buffer: G.b } }),
      });
      G.a = [f.texture, ziel].map((x) => ({ view: x.createView(), loadOp: 'clear', storeOp: 'store' }));
    }
    d.queue.writeBuffer(G.b, 0, new Float32Array([cam.near, cam.far, 0, 0, this.u.foc.value, this.u.dof.value, 0, 0]));
    const e = d.createCommandEncoder(),
      p = e.beginRenderPass({ label: 'mischen', colorAttachments: G.a });
    p.setPipeline(G.p);
    p.setBindGroup(0, G.g);
    p.draw(3);
    p.end();
    d.queue.submit([e.finish()]);
    return true;
  }
  // Der übliche Weg: der Treiber fasst die Proben zusammen
  einfach(warum) {
    if (!this.roh) return;
    console.info('Kanten werden einfach geglättet:', warum);
    this.roh = false;
    this.main.dispose();
    this.main.storeMultisampledColorBuffer = false;
    this.main.resolveColorBuffer = true;
    this.mFi = null;
  }
  // Sonnenstrahlen: zehn Schritte vom Auge bis zum Bildpunkt, tS = Schattenkarte.
  // WebGL kann die Karte nicht roh lesen, dort ist tS null: gleichmäßiger Dunst statt Strahlen
  rayF(tS) {
    const { u, zAt, vp } = this,
      v = screenUV,
      z = zAt(v).toConst(),
      p = vp(v, z).toConst(),
      a = rausch().toConst(),
      ry = float(0).toVar(),
      o = u.iV.mul(vec4(0, 0, 0, 1)).xyz.toConst(),
      e = u.iV.mul(vec4(p.mul(min(1, float(150).div(max(z, 1)))), 0)).xyz.toConst(),
      ts = tS && vec2(tS.size(int(0))).toConst();
    Loop(10, ({ i }) => {
      const w = o.add(e.mul(float(i).add(a).div(10))).toConst(),
        l = float(tS ? 1 : DUNST).toVar();
      if (tS) {
        const c = u.SM.mul(vec4(w, 1)).xyz.toConst();
        If(max(abs(c.x.sub(0.5)), abs(c.y.sub(0.5))).lessThan(0.49), () => {
          l.assign(step(c.z.sub(0.002), tS.load(ivec2(vec2(c.x, c.y.oneMinus()).mul(ts))).r));
        });
      }
      ry.addAssign(
        exp(max(w.y, 0).mul(-0.1))
          .mul(smoothstep(-4, 1, w.y))
          .mul(l),
      );
    });
    return vec4(
      clamp(
        ry
          .mul(0.1)
          .mul(min(length(e), 150))
          .mul(u.sh),
        0,
        1,
      ),
      0,
      0,
      1,
    );
  }
  // Umgebungsschatten mit n Proben auf einer Spirale, innen eng, außen weit
  aoF(n) {
    const { u, vp } = this,
      tz = texture(this.z2.texture),
      g = ivec2(screenCoordinate.xy).toConst(),
      top = ivec2(u.s2).sub(1).toConst(),
      // Punkt im Raum genau in der Mitte des gelesenen Bildpunkts, sonst verdunkeln sich schräge Flächen selbst
      at = (c) => vp(vec2(c).add(0.5).div(u.s2), tz.load(c).r).toConst(),
      z = tz.load(g).r.toConst(),
      occ = float(0).toVar();
    If(z.lessThan(1470), () => {
      const p = at(g),
        nb = (x, y) => at(clamp(g.add(ivec2(x, y)), ivec2(0), top).toConst()),
        r = nb(1, 0).sub(p).toConst(),
        l = p.sub(nb(-1, 0)).toConst(),
        t = nb(0, -1).sub(p).toConst(),
        b = p.sub(nb(0, 1)).toConst(),
        N = normalize(cross(abs(r.z).lessThan(abs(l.z)).select(r, l), abs(t.z).lessThan(abs(b.z)).select(t, b))).toConst(),
        ps = u.P.mul(0.5).div(max(z, 0.1)).toConst(),
        bias = z.mul(0.0012).add(0.03).toConst(),
        a = rausch().mul(6.283).toConst(),
        d = vec2(cos(a), sin(a)).toConst();
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n,
          C = Math.cos((i + 1) * GA),
          D = Math.sin((i + 1) * GA),
          R = min(ps.mul((k < 0.5 ? 0.55 : 1.7) * Math.sqrt(k)), 0.16).mul(u.s2.y),
          c = clamp(
            g.add(
              ivec2(
                floor(
                  vec2(d.x.mul(C).sub(d.y.mul(D)), d.y.mul(C).add(d.x.mul(D)).negate())
                    .mul(R)
                    .add(0.5),
                ),
              ),
            ),
            ivec2(0),
            top,
          ).toConst(),
          s = at(c).sub(p).toConst(),
          l2 = dot(s, s).toConst();
        occ.addAssign(
          max(dot(s, N).sub(bias), 0)
            .div(l2.add(0.12))
            .mul(smoothstep(0.8, 3.2, sqrt(l2)).oneMinus()),
        );
      }
    });
    return vec4(clamp(float(1).sub(occ.mul(1.75 / n)), 0, 1), 0, 0, 1);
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
    this.z2.setSize(a, b);
    this.ao.setSize(a, b);
    this.ray.setSize(a, b);
    this.u.s2.value.set(a, b);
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
  render(sc, cam, { foc, dof, night, ao = true, aoN = 14, t = 0, sky = null, rays = 0, feld = null }) {
    const r = this.r,
      u = this.u,
      e = cam.projectionMatrixInverse.elements;
    r.setRenderTarget(this.main);
    r.render(sc, cam);
    u.nf.value.set(cam.near, cam.far);
    u.foc.value = foc;
    u.dof.value = dof;
    u.fk.value = feld?.k || 0;
    if (feld) {
      u.fp.value.copy(feld.p);
      u.fr.value.set(feld.a, feld.b);
    }
    u.iP.value.set(e[0], e[5]);
    u.P.value = cam.projectionMatrix.elements[5];
    if (this.roh) {
      let ok = false,
        warum = 'three hat sich geändert';
      try {
        r.initRenderTarget(this.z);
        ok = this.mische(cam);
      } catch (e) {
        warum = e.message;
      }
      if (!ok) {
        this.einfach(warum);
        r.setRenderTarget(this.main);
        r.render(sc, cam);
      }
    }
    if (!this.roh) this.pass(this.mZ, this.z);
    const S = sky?.l.shadow,
      D = S?.map?.depthTexture,
      gpu = r.backend.isWebGPUBackend === true,
      k = ao && rays && (D || !gpu) ? rays : 0;
    u.ao.value = +ao;
    u.ray.value = k;
    if (ao) {
      if (k) {
        u.iV.value.copy(cam.matrixWorld);
      }
      if (k && gpu) {
        this.tS ??= texture(D);
        this.tS.value = D;
        u.SM.value.copy(S.matrix);
        this.pass((this.mSk ??= this.M('strahlen karte', () => vec4(this.tS.load(ivec2(floor(screenUV.mul(vec2(this.tS.size(int(0))))))).r, 0, 0, 1))), this.sk);
      }
      if (k) this.pass((this.mRay ??= this.M('strahlen', () => this.rayF(gpu ? texture(this.sk.texture) : null))), this.ray);
      this.pass(this.mZ2, this.z2);
      this.pass((this.mAO[aoN] ??= this.M('schatten', () => this.aoF(aoN))), this.ao);
      this.pass((this.mBl[k ? 1 : 0] ??= this.wA(!!k)), this.ao2);
    }
    this.b.forEach((b, i) => this.pass(this.mDn[i], b));
    if (sky) {
      u.lo.value.copy(sky.lo);
      u.hi.value.copy(sky.hi);
      u.rc.value.copy(sky.lc).multiplyScalar(0.2 * (1 - night * 0.6));
    }
    u.night.value = night;
    u.asp.value = this.w / this.h;
    u.tm.value = t % 7;
    // Das Bild ist schon fertig umgerechnet, ohne diese Zeile käme ein weiterer Durchgang dazu
    const cs = r.outputColorSpace;
    r.outputColorSpace = T.ColorManagement.workingColorSpace;
    this.pass((this.mFi ??= this.bildM(this.roh)), null);
    r.outputColorSpace = cs;
  }
}
