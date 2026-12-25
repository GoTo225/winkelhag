// Übergang zu WebGPU: was noch nicht umgestellt ist, steht hier und nur hier. Eintrag löschen, wenn es läuft.
import * as T from 'three';
import { Fn, exp, renderGroup, texture, uniform, vec3, vec4 } from 'three/tsl';
export const AUS = {
  post: 1, // Nachbearbeitung (PICTURE)
  fx: 1, // Dachkarte (COMPUTE)
  lod: 1, // Fernansichten (COMPUTE)
  bildchen: 1, // Vorschaubilder
};
// Alles mit altem GLSL ausblenden: ShaderMaterial, patch() und eigenes onBeforeCompile
export function verstecken(scene) {
  scene.traverse((o) => {
    const m = [o.material].flat()[0];
    if (m && (m.isShaderMaterial || m.userData.alt || Object.hasOwn(m, 'onBeforeCompile'))) o.layers.disableAll();
  });
}
// Bild ohne alles, nur mit einer groben Tonkurve
export class RohPost {
  constructor(R) {
    this.r = R;
    this.main = new T.RenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
    this.main.depthTexture = new T.DepthTexture(4, 4);
    this.k = uniform(1).setGroup(renderGroup);
    const m = new T.NodeMaterial(),
      t = texture(this.main.texture);
    m.fragmentNode = Fn(() => {
      const c = exp(t.rgb.mul(-1.1)).oneMinus();
      return vec4(c.pow(vec3(1 / 2.2)), 1);
    })();
    this.q = new T.QuadMesh(m);
  }
  size(w, h) {
    this.main.setSize(w, h);
    this.w = w;
    this.h = h;
  }
  render(sc, cam, { sky }) {
    sc.background ??= new T.Color();
    sc.background.copy(sky.hor);
    this.r.setRenderTarget(this.main);
    this.r.render(sc, cam);
    this.r.setRenderTarget(null);
    this.q.render(this.r);
  }
}
