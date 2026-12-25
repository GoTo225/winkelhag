// three frischt jedes Objekt mit TSL-Werkstoff in jedem Bild ganz auf. Häuser, Bäume, Gras und Blumen ändern sich aber kaum:
// ihre Werte gelten für den ganzen Durchgang. Darum frischt je Shader nur das erste Objekt auf, die übrigen erst, wenn sich
// Geometrie, Lage, Werkstoff oder eine Textur auf der Grafikkarte geändert hat.
// Greift in R._nodes.needsRefresh ein, eine innere Methode von three 0.188. Fehlt etwas davon, bleibt alles beim Alten.
// Nur für Werkstoffe ohne eigene Werte je Objekt, also nicht für Baustellen (jeBau in shade.js).
import * as T from 'three';
const ART = T.RenderObjectRefreshType,
  FEST = /^(piece|gras|blume|staude)/,
  LAGE = [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14];
export const ruhe = { an: true, da: false, voll: 0, alle: 0, tex: 0 }; // an = false frischt wieder alles auf, tex zählt neue Texturen
export function ruhig(R) {
  const N = R._nodes,
    B = R.backend,
    alt = N?.needsRefresh;
  if (!B?.isWebGPUBackend || typeof alt !== 'function' || alt.length !== 1 || typeof N.getNodeFrameForRender !== 'function' || typeof R._attributes?.disposeVersion !== 'number' || ART?.FULL === undefined || ART.NONE === undefined) return;
  const O = new WeakMap(), // je Renderobjekt der letzte Stand
    S = new WeakMap(), // je Shader: Durchgang und Texturen
    F = new WeakMap(); // Werkstoff ist ruhig
  // Texturen dieses Shaders, wie sie auf der Grafikkarte liegen. Neu angelegte zählen als geändert
  const texturen = (ro, s) => {
    let i = 0,
      neu = false;
    for (const g of ro.getBindings())
      for (const b of g.bindings) {
        if (!b.isSampledTexture) continue;
        const t = B.get(b.texture).texture;
        if (s.t[i] !== t) {
          s.t[i] = t;
          neu = true;
        }
        i++;
      }
    return neu;
  };
  const stand = (ro) => {
    const o = ro.object,
      g = o.geometry,
      A = g.attributes,
      m = ro.material,
      e = o.matrixWorld.elements;
    let z = O.get(ro),
      neu = !z;
    if (neu) O.set(ro, (z = { a: [], v: [], e: new Float64Array(16), m: -1, n: -1, d: -1 }));
    let i = 0;
    const pruef = (a) => {
      const v = a ? (a.isInterleavedBufferAttribute ? a.data.version : a.version) : 0;
      if (z.a[i] !== a || z.v[i] !== v) {
        z.a[i] = a;
        z.v[i] = v;
        neu = true;
      }
      i++;
    };
    for (const k in A) pruef(A[k]);
    pruef(g.index);
    pruef(g.indirect?.geteilt ? null : g.indirect);
    pruef(o.instanceMatrix);
    for (const k of LAGE)
      if (z.e[k] !== e[k]) {
        z.e[k] = e[k];
        neu = true;
      }
    // Freigegebene Puffer können geteilt sein, dann müssen sie neu entstehen
    if (z.d !== R._attributes.disposeVersion) {
      z.d = R._attributes.disposeVersion;
      neu = true;
    }
    if (z.m !== m.version) {
      z.m = m.version;
      neu = true;
    }
    return { z, neu };
  };
  N.needsRefresh = function (ro) {
    ruhe.alle++;
    const m = ro.material;
    let f = F.get(m);
    if (f === undefined) F.set(m, (f = FEST.test(m.name)));
    if (!ruhe.an || !f) {
      ruhe.voll++;
      return alt.call(this, ro);
    }
    const w = ro.getMonitor(),
      id = this.getNodeFrameForRender(ro).renderId;
    let s = S.get(w);
    if (!s) S.set(w, (s = { id: -1, n: 0, t: [], ro: null, z: null }));
    const { z, neu } = stand(ro);
    // das erste je Durchgang bringt die gemeinsamen Werte und Texturen auf Stand
    if (s.id !== id) {
      s.id = id;
      s.ro = ro;
      s.z = z;
      ruhe.voll++;
      return alt.call(this, ro);
    }
    // die Bindungen des ersten sind jetzt frisch: hat sich dort eine Textur geändert?
    if (s.ro) {
      if (texturen(s.ro, s)) {
        s.n++;
        ruhe.tex++;
      }
      s.z.n = s.n;
      s.ro = null;
    }
    if (neu || z.n !== s.n) {
      z.n = s.n;
      ruhe.voll++;
      return alt.call(this, ro);
    }
    return ART.NONE;
  };
  ruhe.da = true;
}
