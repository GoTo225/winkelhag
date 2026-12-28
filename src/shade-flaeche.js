// Neue Oberflächen aus dem Detailmodus (umbau-flaeche.js), gemalt wie alles in shade.js: Mauerverbände, Putz mit Malerei,
// Schindeln, Dachdeckungen, geschnitztes Holz. Die Nummern stehen in F, sie liegen über denen von M in geo.js.
// hoehe() liefert für eine Stelle (Meter entlang der Wand, Meter hoch) Relief und Kennung des Steins, farbton() malt daraus.
// Entlang der Wand wiederholt sich jedes Muster nach 8 Metern: runde Türme setzen ihre Streifen sonst sichtbar versetzt an.
import { Fn, If, Loop, abs, atan, array, cos, dot, float, floor, fract, int, length, max, min, mix, mod, select, sin, smoothstep, sqrt, step, vec2, vec3, vec4 } from '../vendor/three.tsl.js';
import { FL as F } from './geo.js';
const TAU = Math.PI * 2,
  f2 = (x, y) => vec2(x, y);
export function flaechen({ h21, h22, vn, ed, uSeason }) {
  // Zufall je Zelle, waagerecht alle n Zellen gleich
  const hp = (x, y, n) => h21(f2(mod(x, n), y.add(3)));
  // Unregelmäßige Steine: x Abstand zur Fuge, y Zufall, z Abstand zur Mitte
  const zelle = /*@__PURE__*/ Fn(
    ([q, s, n]) => {
      const g = q.mul(s).toConst(),
        i = floor(g).toConst(),
        f = g.sub(i).toConst(),
        a = float(9).toVar(),
        b = float(9).toVar(),
        id = float(0).toVar();
      Loop({ start: int(-1), end: int(2), type: 'int', name: 'y', condition: '<' }, ({ y }) => {
        Loop({ start: int(-1), end: int(2), type: 'int', name: 'x', condition: '<' }, ({ x }) => {
          const o = vec2(float(x), float(y)).toConst(),
            c = i.add(o).toConst(),
            h = h22(f2(mod(c.x, n).add(31), c.y.add(31))).toConst(),
            d = o.add(0.2).add(h.mul(0.6)).sub(f).toConst(),
            l = dot(d, d).toConst();
          If(l.lessThan(a), () => {
            b.assign(a);
            a.assign(l);
            id.assign(h.x);
          }).Else(() => {
            b.assign(min(b, l));
          });
        });
      });
      return vec3(sqrt(b).sub(sqrt(a)), id, sqrt(a));
    },
    { q: 'vec2', s: 'vec2', n: 'float', return: 'vec3' },
  );
  // x Höhe in Metern, y Zufall des Steins, z 1 = Fuge, w Beiwert (dunkler Kopf, Moos, Stab ...)
  const hoehe = /*@__PURE__*/ Fn(
    ([m, q]) => {
      const h = float(0).toVar(),
        id = float(0.5).toVar(),
        fu = float(0).toVar(),
        s = float(0).toVar();
      const raute = (x, y, px, py) => abs(fract(x.div(px)).sub(0.5)).add(abs(fract(y.div(py)).sub(0.5)));
      If(m.lessThan(F.rauten + 0.5), () => {
        // Läufer und Binder im Wechsel, dunkel gebrannte Steine bilden Rauten
        const r = floor(q.y.div(0.0833)).toConst(),
          y = q.y.sub(r.mul(0.0833)).toConst(),
          ve = mod(r, 2).mul(0.5).toConst(),
          u = q.x.div(0.4).add(ve).toConst(),
          i = floor(u).toConst(),
          f = u.sub(i).toConst(),
          k = step(0.66, f).toConst(),
          w = mix(0.264, 0.136, k).toConst(),
          x = f.sub(k.mul(0.66)).mul(0.4).toConst(),
          d = min(min(x, w.sub(x)), min(y, float(0.0833).sub(y))).toConst(),
          a = raute(i.add(mix(0.33, 0.83, k)).sub(ve).mul(0.4), r.add(0.5).mul(0.0833), 1.6, 2).toConst();
        id.assign(hp(i.mul(2).add(k), r, 40));
        s.assign(max(step(abs(a.sub(0.5)), 0.065), step(a, 0.08)));
        fu.assign(smoothstep(0.003, 0.011, d).oneMinus());
        h.assign(smoothstep(0.002, 0.013, d).mul(id.mul(0.007).add(0.012)));
      })
        .ElseIf(m.lessThan(F.graete + 0.5), () => {
          // Fischgrat: drei Zellen lang, abwechselnd liegend und stehend
          const Z = (8 * Math.SQRT1_2) / 60,
            g = f2(q.x.sub(q.y), q.x.add(q.y)).mul(Math.SQRT1_2 / Z).toConst(),
            i = floor(g).toConst(),
            f = g.sub(i).toConst(),
            k = mod(i.x.sub(i.y), 6).toConst(),
            l = k.lessThan(2.5).toConst(),
            a = select(l, f2(f.x.add(k), f.y), f2(f.y.add(5).sub(k), f.x)).toConst(),
            e = select(l, i.sub(f2(k, 0)), i.sub(f2(-0.5, float(5).sub(k)))).toConst(),
            d = min(min(a.x, float(3).sub(a.x)), min(a.y, a.y.oneMinus())).mul(Z).toConst();
          // ein Schritt um 8 m verschiebt beide Achsen um 60 Zellen
          id.assign(h21(f2(mod(e.x, 60), e.y.sub(e.x).add(mod(e.x, 60)).add(11))));
          fu.assign(smoothstep(0.003, 0.012, d).oneMinus());
          h.assign(smoothstep(0.002, 0.014, d).mul(id.mul(0.009).add(0.012)));
        })
        .ElseIf(m.lessThan(F.feldstein + 0.5), () => {
          const z = zelle(q, vec2(2.5, 3.1), 20).toConst();
          id.assign(z.y);
          fu.assign(smoothstep(0.05, 0.16, z.x).oneMinus());
          h.assign(smoothstep(-0.05, 0.62, z.x).mul(0.055).add(vn(q.mul(9)).mul(0.006)));
        })
        .ElseIf(m.lessThan(F.quader + 0.5), () => {
          const r = floor(q.y.div(0.42)).toConst(),
            y = q.y.sub(r.mul(0.42)).toConst(),
            u = q.x.div(0.8).add(mod(r, 2).mul(0.5)).toConst(),
            i = floor(u).toConst(),
            x = u.sub(i).mul(0.8).toConst(),
            d = min(min(x, float(0.8).sub(x)), min(y, float(0.42).sub(y))).toConst();
          id.assign(hp(i, r, 10));
          fu.assign(smoothstep(0.002, 0.008, d).oneMinus());
          s.assign(smoothstep(0.03, 0.036, d).oneMinus()); // Fase
          h.assign(d.div(0.034).clamp().mul(0.026).add(sin(q.x.sub(q.y).mul(260)).mul(0.0007).mul(s.oneMinus())));
        })
        .ElseIf(m.lessThan(F.kamm + 0.5), () => {
          // Kammputz: Wellen, mit der Zahnkelle gezogen
          const a = q.y.add(sin(q.x.mul(TAU / 1.6)).mul(0.07)).add(sin(q.x.mul(TAU / 0.8).add(1)).mul(0.025)).toConst(),
            w = abs(fract(a.div(0.034)).sub(0.5)).mul(2).toConst();
          fu.assign(smoothstep(0.3, 0.05, w).mul(0.7));
          h.assign(w.mul(0.009).add(vn(q.mul(5)).mul(0.006)));
        })
        .ElseIf(m.lessThan(F.lehm + 0.5), () => {
          // Kalk auf Lehm, in Flecken abgeplatzt
          const t = vn(q.mul(1.05).add(9)).mul(0.6).add(vn(q.mul(3.7)).mul(0.27)).add(vn(q.mul(13)).mul(0.13)).toConst();
          s.assign(smoothstep(0.385, 0.4, t).oneMinus());
          id.assign(vn(q.mul(vec2(3, 8))));
          fu.assign(smoothstep(0.4, 0.43, t).oneMinus().mul(s.oneMinus())); // Rand
          h.assign(mix(id.mul(0.014).add(0.014), vn(q.mul(vec2(26, 60))).mul(0.006), s));
        })
        .ElseIf(m.lessThan(F.schindel + 0.5), () => {
          const r = floor(q.y.div(0.17)).toConst(),
            u = q.x.div(0.16).add(h21(f2(r, 5)).mul(0.5)).add(mod(r, 2).mul(0.5)).toConst(),
            i = floor(u).toConst(),
            f = u.sub(i).toConst();
          id.assign(hp(i, r, 50));
          const y = q.y.div(0.17).sub(r).sub(id.mul(0.09)).toConst(),
            d = min(f, f.oneMinus()).mul(0.16).toConst();
          s.assign(smoothstep(0.72, 0.98, y).add(step(y, 0)));
          fu.assign(smoothstep(0.002, 0.007, d).oneMinus());
          h.assign(y.oneMinus().mul(0.024).add(id.mul(0.007)).sub(fu.mul(0.014)).sub(step(y, 0).mul(0.02)));
        })
        .ElseIf(m.lessThan(F.schuppen + 0.5), () => {
          // runde Schieferschuppen, helle bilden Rauten
          const g = q.div(vec2(0.2, 0.15)).toConst(),
            r = floor(g.y).toVar(),
            y = g.y.sub(r).toVar(),
            u = g.x.add(mod(r, 2).mul(0.5)).toVar(),
            x = fract(u).sub(0.5).toVar(),
            o = sqrt(max(0, x.mul(x).mul(4).oneMinus())).oneMinus().mul(0.6).toConst();
          If(y.lessThan(o), () => {
            r.subAssign(1);
            y.addAssign(1);
            u.assign(g.x.add(mod(r, 2).mul(0.5)));
            x.assign(fract(u).sub(0.5));
          });
          const i = floor(u).toConst(),
            o2 = sqrt(max(0, x.mul(x).mul(4).oneMinus())).oneMinus().mul(0.6).toConst(),
            a = raute(i.add(0.5).sub(mod(r, 2).mul(0.5)).mul(0.2), r.mul(0.15), 1.6, 2.1).toConst();
          id.assign(hp(i, r, 40));
          s.assign(step(abs(a.sub(0.5)), 0.075));
          fu.assign(smoothstep(0.86, 1.05, y.sub(o2)).mul(0.6).add(smoothstep(0.44, 0.5, abs(x)).mul(0.7)).clamp());
          h.assign(float(1.6).sub(y).mul(0.013).add(id.mul(0.004)));
        })
        .ElseIf(m.lessThan(F.flecht + 0.5), () => {
          // Ruten, abwechselnd vor und hinter den Stäben
          const r = floor(q.y.div(0.052)).toConst(),
            y = fract(q.y.div(0.052)).mul(2).sub(1).toConst(),
            u = q.x.div(0.4).toConst(),
            z = cos(u.add(mod(r, 2)).mul(Math.PI)).toConst(),
            ru = sqrt(y.mul(y).oneMinus().max(0)).toConst(),
            st = fract(u.add(0.5)).sub(0.5).mul(0.4).div(0.028).toConst(),
            sh = sqrt(st.mul(st).oneMinus().max(0)).mul(0.02).add(0.006).toConst(),
            rh = ru.mul(0.02).add(z.mul(0.02)).toConst();
          s.assign(step(rh, sh).mul(step(abs(st), 1)));
          id.assign(mix(h21(f2(r, 7)), hp(floor(u.add(0.5)), float(1), 20), s));
          h.assign(max(rh, mix(-0.03, sh, step(abs(st), 1))));
          fu.assign(smoothstep(0.55, 0.1, ru).mul(s.oneMinus()));
        })
        .ElseIf(m.lessThan(F.moos + 0.5), () => {
          const z = zelle(q, vec2(3.75, 5), 30).toConst();
          id.assign(z.y);
          fu.assign(smoothstep(0.05, 0.14, z.x).oneMinus());
          const n = vn(q.mul(1.3)).mul(0.6).add(vn(q.mul(5.3)).mul(0.28)).add(vn(q.mul(19)).mul(0.12)).toConst();
          s.assign(smoothstep(0.47, 0.6, n.add(fu.mul(0.14))));
          h.assign(smoothstep(0.03, 0.3, z.x).mul(id.mul(0.02).add(0.016)).add(s.mul(vn(q.mul(31)).mul(0.02).add(0.012))));
        })
        .ElseIf(m.lessThan(F.schach + 0.5), () => {
          // Schachbrett aus Feuerstein und hellem Quader
          const g = q.div(0.4).toConst(),
            i = floor(g).toConst(),
            f = g.sub(i).toConst(),
            d = min(min(f.x, f.x.oneMinus()), min(f.y, f.y.oneMinus())).mul(0.4).toConst();
          s.assign(mod(i.x.add(i.y), 2));
          id.assign(hp(i.x, i.y, 20));
          fu.assign(smoothstep(0.003, 0.01, d).oneMinus());
          If(s.greaterThan(0.5), () => {
            const z = zelle(q, vec2(8.75, 10), 70).toConst();
            id.assign(z.y);
            fu.assign(max(fu, smoothstep(0.03, 0.14, z.x).oneMinus().mul(0.8)));
            h.assign(smoothstep(0, 0.5, z.x).mul(0.02));
          }).Else(() => {
            h.assign(smoothstep(0, 0.012, d).mul(0.016));
          });
        })
        .ElseIf(m.lessThan(F.leisten + 0.5), () => {
          // stehende Bretter, Leisten über den Fugen
          const u = q.x.div(0.25).toConst(),
            i = floor(u.add(0.5)).toConst(),
            d = abs(u.sub(i)).mul(0.25).toConst();
          s.assign(step(d, 0.03));
          id.assign(hp(floor(u), s.mul(9), 32));
          fu.assign(smoothstep(0.03, 0.034, d).mul(smoothstep(0.05, 0.036, d)));
          h.assign(s.mul(0.024).add(vn(q.mul(vec2(55, 3))).mul(0.006)));
        })
        .ElseIf(m.lessThan(F.band + 7.5), () => {
          // glatter Kalkputz, darauf wird gemalt
          h.assign(vn(q.mul(vec2(1.7, 3.3))).mul(0.022).add(vn(q.mul(vec2(6, 13))).mul(0.004)));
        })
        .ElseIf(m.lessThan(F.stroh + 0.5), () => {
          const y = q.y.add(vn(q.mul(vec2(5, 1))).mul(0.09)).div(0.3).toConst(),
            r = floor(y).toConst();
          s.assign(y.sub(r));
          id.assign(vn(f2(q.x.mul(48), r.mul(7).add(q.y.mul(1.2)))));
          fu.assign(smoothstep(0.8, 1, s));
          h.assign(s.oneMinus().mul(0.045).add(id.mul(0.02)));
        })
        .ElseIf(m.lessThan(F.kupfer + 0.5), () => {
          const u = q.x.div(0.5).toConst(),
            i = floor(u).toConst(),
            d = abs(u.sub(i).sub(0.5)).mul(0.5).sub(0.25).abs().toConst(),
            y = q.y.div(0.9).add(hp(i, float(2), 16)).toConst();
          id.assign(hp(i, floor(y), 16));
          s.assign(smoothstep(0.012, 0.02, d).oneMinus());
          const z = min(fract(y), fract(y).oneMinus()).mul(0.9).toConst();
          fu.assign(smoothstep(0.02, 0.028, d).oneMinus().mul(smoothstep(0.012, 0.018, d)).add(smoothstep(0.004, 0.012, z).oneMinus().mul(0.6)).clamp());
          h.assign(smoothstep(0.008, 0.022, d).oneMinus().mul(0.03).add(smoothstep(0, 0.012, z).mul(0.004)).add(vn(q.mul(2.5)).mul(0.012)));
        })
        .ElseIf(m.lessThan(F.platten + 0.5), () => {
          const r = floor(q.y.div(0.22)).toConst(),
            u = q.x.div(0.5).add(h21(f2(r, 3))).toConst(),
            i = floor(u).toConst(),
            f = u.sub(i).toConst();
          id.assign(hp(i, r, 16));
          const y = q.y.div(0.22).sub(r).sub(id.mul(0.1)).sub(vn(q.mul(7)).mul(0.08)).toConst(),
            d = min(f, f.oneMinus()).mul(0.5).toConst();
          s.assign(smoothstep(0.75, 1, y).add(step(y, 0)).clamp());
          fu.assign(smoothstep(0.004, 0.012, d).oneMinus());
          h.assign(y.oneMinus().mul(0.04).add(id.mul(0.014)).add(vn(q.mul(6)).mul(0.008)).sub(fu.mul(0.02)));
        })
        .Else(() => {
          // Gras
          id.assign(vn(q.mul(vec2(23, 9))));
          s.assign(vn(q.mul(1.1)));
          h.assign(vn(q.mul(2.3)).mul(0.07).add(id.mul(0.04)));
        });
      return vec4(h, id, fu, s);
    },
    { m: 'float', q: 'vec2', return: 'vec4' },
  );
  const AKZENT = array([vec3(0.5, 0.29, 0.07), vec3(0.32, 0.065, 0.045), vec3(0.13, 0.22, 0.34), vec3(0.13, 0.24, 0.11), vec3(0.17, 0.1, 0.055), vec3(0.09, 0.1, 0.12), vec3(0.76, 0.71, 0.6), vec3(0.2, 0.09, 0.22)]);
  const akzent = (a) => AKZENT.element(int(mod(a, 8).add(0.5)));
  // Malerei auf Putz. x Ranke, Rahmen; y Blüte, zweite Farbe
  const malerei = /*@__PURE__*/ Fn(
    ([m, q, ub, px]) => {
      const k = float(0).toVar(),
        k2 = float(0).toVar(),
        w = px.mul(0.7).add(0.002).toConst();
      If(m.lessThan(F.ranken + 7.5), () => {
        // eingerollte Ranken, jede zweite gespiegelt, dazwischen ein geschwungener Stiel
        const i = floor(q).toConst(),
          sg = mod(i.x.add(i.y), 2).mul(2).sub(1).toConst(),
          p = q.sub(i).sub(0.5).mul(vec2(sg, 1)).toConst(),
          r = length(p).toConst(),
          t = atan(p.y, p.x).toConst(),
          arm = abs(fract(r.div(0.15).sub(t.div(TAU))).sub(0.5)).mul(0.15).toConst(),
          st = abs(q.y.sub(floor(q.y.add(0.5))).sub(sin(q.x.mul(Math.PI)).mul(0.055))).toConst();
        k.assign(max(ed(arm.sub(0.011), w).mul(step(0.1, r)).mul(step(r, 0.415)), ed(st.sub(0.013), w)));
        // Blätter außen an der Spirale, die Spitze weist nach außen
        const n = fract(t.mul(9 / TAU).add(r.mul(1.6))).sub(0.5).mul((TAU * 0.4) / 9).toConst(),
          bl = length(vec2(n.mul(r.sub(0.36).mul(9).add(1)), r.sub(0.43).mul(0.62))).sub(0.034).toConst();
        k.assign(max(k, ed(bl, w).mul(step(0.4, r))));
        k2.assign(ed(r.sub(cos(t.mul(6)).mul(0.022).add(0.068)), w));
        k.mulAssign(k2.oneMinus());
        k.assign(max(k, ed(r.sub(0.022), w)));
      })
        .ElseIf(m.lessThan(F.wappen + 7.5), () => {
          // Rautennetz, darin Lilien und Rosen
          const g = q.div(0.8).toConst(),
            f = fract(g).sub(0.5).toConst(),
            a = abs(f.x).add(abs(f.y)).toConst(),
            in_ = step(a, 0.5).toConst(),
            p = mix(sign_(f).mul(-0.5).add(f), f, in_).mul(0.8).toConst(),
            v = p.div(0.15).toConst(),
            r = length(v).toConst(),
            t = atan(v.x, v.y).toConst();
          k.assign(ed(abs(a.sub(0.5)).mul(0.56).sub(0.008), w));
          k.assign(max(k, ed(abs(abs(a.sub(0.5)).mul(0.56).sub(0.028)).sub(0.003), w)));
          const b = abs(v.x).toConst(),
            blatt = b.sub(smoothstep(-0.1, 0.35, v.y).mul(smoothstep(0.35, 1.05, v.y).oneMinus()).mul(0.24)).toConst(), // Mittelblatt
            seite = length(vec2(b.sub(0.44), v.y.sub(0.12).sub(b.sub(0.25).mul(0.5)))).sub(0.3).toConst(),
            aus = length(vec2(b.sub(0.62), v.y.add(0.05))).sub(0.22).toConst(),
            band = max(abs(v.y.add(0.2)).sub(0.06), b.sub(0.36)).toConst(),
            fuss = max(max(b.sub(v.y.mul(-0.34)), v.y.add(0.2)), v.y.negate().sub(0.85)).toConst(),
            lilie = min(min(max(blatt, abs(v.y.sub(0.4)).sub(0.62)), max(seite, aus.negate())), min(band, fuss)).toConst(),
            rose = r.sub(abs(cos(t.mul(2.5))).mul(0.3).add(0.55)).toConst();
          k2.assign(ed(mix(rose, lilie, in_).mul(0.15), w));
          k2.mulAssign(mix(ed(r.sub(0.2).mul(0.15), w).oneMinus(), 1, in_));
        })
        .Else(() => {
          // Ornamentband, zweifarbig aus dem Putz gekratzt. ub.y läuft von 0 bis 1 über die Höhe
          const y = ub.y.sub(0.5).mul(ub.x).toConst(),
            H = ub.x.mul(0.5).toConst(),
            P = 0.5,
            u = q.x.div(P).toConst(),
            i = floor(u).toConst(),
            p = vec2(u.sub(i).sub(0.5).mul(P), y).toConst(),
            R = min(H.mul(0.66), 0.2).toConst(),
            r = length(p).div(R).toConst(),
            t = atan(p.x, p.y).toConst(),
            e = w.div(R).toConst(),
            ab = abs(y).toConst();
          k.assign(ed(H.sub(ab).sub(0.02), w).add(ed(abs(H.sub(ab).sub(0.045)).sub(0.006), w)).clamp());
          const ros = max(ed(r.sub(abs(cos(t.mul(3))).mul(0.42).add(0.3)), e).mul(ed(r.sub(0.16), e).oneMinus()), ed(abs(r.sub(0.92)).sub(0.07), e)).toConst(),
            z = abs(p.x).div(R).add(abs(p.y).div(R)).toConst(),
            rau = max(ed(abs(z.sub(0.86)).sub(0.1), e), ed(z.sub(0.42), e)).toConst();
          k2.assign(mix(ros, rau, mod(i, 2)));
          // Ranken zwischen den Feldern
          const zw = vec2(fract(u.add(0.5)).sub(0.5).mul(P), y).toConst();
          k2.assign(max(k2, ed(length(vec2(abs(zw.x).sub(0.02), zw.y.mul(0.5))).sub(0.018), w).mul(step(ab, H.sub(0.06)))));
          k.assign(max(k, k2));
        });
      return vec2(k, k2);
    },
    { m: 'float', q: 'vec2', ub: 'vec2', px: 'float', return: 'vec2' },
  );
  const grau = (c) => dot(c, vec3(0.3, 0.6, 0.1));
  // c Farbe der Fläche, o aus hoehe(), hoch Höhe über dem Boden, ub Höhe und Lage im Zierband
  const farbton = /*@__PURE__*/ Fn(
    ([m, c_, q, o, ub, px, hoch]) => {
      const c = c_.toVar(),
        id = o.y,
        fu = o.z,
        s = o.w,
        nah = smoothstep(0.012, 0.05, px).oneMinus().toConst(), // Fugen und Striche
        mit = smoothstep(0.07, 0.3, px).oneMinus().mul(0.85).add(0.15).toConst(), // Ton je Stein
        n = vn(q.mul(0.9).add(5)).toConst(),
        nf = vn(q.mul(vec2(4, 9))).toConst(),
        ton = (a, b) => c.mulAssign(mix(1, id.mul(b).add(a), mit)),
        fuge = (f, k) => c.assign(mix(c, f, fu.mul(mix(0.16, k, nah))));
      If(m.lessThan(F.graete + 0.5), () => {
        ton(0.78, 0.44);
        c.assign(mix(c, c.mul(vec3(1.3, 1.1, 0.8)), step(id, 0.12).mul(0.6).mul(mit)));
        If(m.lessThan(F.rauten + 0.5), () => {
          c.assign(mix(c, vec3(grau(c)).mul(vec3(0.42, 0.44, 0.52)), s.mul(0.86)));
        }).Else(() => {
          c.assign(mix(c, c.mul(vec3(0.62, 0.56, 0.62)), step(0.8, id).mul(0.75).mul(mit)));
        });
        fuge(mix(vec3(0.46, 0.41, 0.33), c, 0.25), 0.85);
      })
        .ElseIf(m.lessThan(F.feldstein + 0.5), () => {
          // rund gewaschene Steine, jeder aus anderem Gestein
          const a = fract(id.mul(7.7)).toConst();
          c.assign(mix(c, grau(c).mul(select(a.lessThan(0.25), vec3(1.15, 0.92, 0.8), select(a.lessThan(0.5), vec3(0.78, 0.84, 0.94), select(a.lessThan(0.7), vec3(0.9, 0.98, 0.8), vec3(1.25, 1.18, 1))))), mit.mul(0.62)));
          ton(0.66, 0.6);
          c.mulAssign(vn(q.mul(37)).mul(0.24).mul(nah).add(0.9));
          fuge(grau(c_).mul(vec3(1.12, 1.02, 0.86)), 0.8);
        })
        .ElseIf(m.lessThan(F.quader + 0.5), () => {
          ton(0.88, 0.22);
          c.mulAssign(n.mul(0.16).add(0.92));
          c.mulAssign(mix(1, nf.mul(0.12).add(0.95), nah));
          c.mulAssign(s.mul(0.1).mul(nah).add(1));
          fuge(c.mul(0.42), 0.8);
        })
        .ElseIf(m.lessThan(F.kamm + 0.5), () => {
          c.mulAssign(n.mul(0.2).add(0.9));
          fuge(c.mul(0.72), 0.7);
        })
        .ElseIf(m.lessThan(F.lehm + 0.5), () => {
          c.mulAssign(n.mul(0.18).add(0.88).add(id.mul(0.08)));
          const le = vec3(0.4, 0.26, 0.14).mul(id.mul(0.4).add(0.72)).toVar();
          // Strohhäcksel
          le.assign(mix(le, vec3(0.6, 0.46, 0.22), step(0.8, vn(q.mul(vec2(31, 88)))).mul(0.6).mul(nah)));
          c.assign(mix(c, le, s.mul(mix(0.8, 0.94, nah))));
          fuge(c.mul(1.12), 0.8);
        })
        .ElseIf(m.lessThan(F.schindel + 0.5), () => {
          ton(0.68, 0.6);
          c.assign(mix(c, vec3(grau(c)).mul(vec3(1.02, 1.02, 1.05)), n.mul(0.55)));
          c.mulAssign(mix(1, vn(q.mul(vec2(75, 4))).mul(0.4).add(0.8), nah));
          c.mulAssign(s.clamp().mul(mix(0.12, 0.5, nah)).oneMinus());
          fuge(c.mul(0.3), 0.8);
        })
        .ElseIf(m.lessThan(F.schuppen + 0.5), () => {
          ton(0.76, 0.44);
          c.assign(mix(c, c.mul(vec3(1.05, 0.96, 1.12)), step(0.6, id).mul(mit)));
          c.assign(mix(c, c.mul(1.5).add(0.09), s.mul(0.72)));
          c.mulAssign(fu.mul(mix(0.18, 0.58, nah)).oneMinus());
        })
        .ElseIf(m.lessThan(F.flecht + 0.5), () => {
          ton(0.62, 0.72);
          c.mulAssign(mix(1, vn(q.mul(vec2(9, 90))).mul(0.4).add(0.8), nah));
          c.assign(mix(c, c.mul(vec3(0.6, 0.56, 0.52)), s.mul(mix(0.4, 0.8, nah))));
          fuge(c.mul(0.22), 0.9);
        })
        .ElseIf(m.lessThan(F.moos + 0.5), () => {
          ton(0.7, 0.55);
          c.mulAssign(vn(q.mul(vec2(23, 29))).mul(0.22).mul(nah).add(0.9));
          fuge(c_.mul(vec3(0.46, 0.44, 0.36)), 0.85);
          c.assign(mix(c, mix(vec3(0.1, 0.15, 0.03), vec3(0.24, 0.3, 0.07), vn(q.mul(13)).mul(0.7).add(id.mul(0.2))), s.mul(0.9)));
        })
        .ElseIf(m.lessThan(F.schach + 0.5), () => {
          const fl = mix(vec3(0.13, 0.14, 0.17), vec3(0.36, 0.36, 0.36), id.mul(id)).toConst();
          ton(0.88, 0.22);
          c.mulAssign(n.mul(0.14).add(0.93));
          c.assign(mix(c, mix(vec3(0.21, 0.215, 0.23), fl, mit), s.mul(0.9)));
          fuge(c_.mul(0.72), 0.75);
        })
        .ElseIf(m.lessThan(F.leisten + 0.5), () => {
          ton(0.76, 0.46);
          c.mulAssign(mix(1, vn(q.mul(vec2(80, 3.1))).mul(0.45).add(0.77), nah));
          c.mulAssign(s.mul(0.1).add(1));
          fuge(c.mul(0.3), 0.85);
        })
        .ElseIf(m.lessThan(F.band + 7.5), () => {
          c.mulAssign(n.mul(0.17).add(0.91).add(nf.mul(0.05)));
          If(m.greaterThan(F.ranken - 0.5), () => {
            const a = mod(m.sub(F.ranken), 8).toConst(),
              t = malerei(m, q, ub, px).toConst(),
              fd = smoothstep(0.02, 0.09, px).mul(0.72).oneMinus().toConst(),
              alt = smoothstep(0.2, 0.42, vn(q.mul(2.7)).mul(0.5).add(vn(q.mul(17)).mul(0.5))).mul(0.45).add(0.55).toConst(), // verblichen
              e = akzent(a).toConst();
            If(m.lessThan(F.band - 0.5), () => {
              c.assign(mix(c, e, t.x.mul(0.8).mul(fd).mul(alt)));
              c.assign(mix(c, akzent(a.add(select(a.equal(1), 7, 1))).mul(1.1), t.y.mul(0.8).mul(fd).mul(alt)));
            }).Else(() => {
              const g = mix(e, c, 0.1).mul(nf.mul(0.2).add(0.9)).toConst();
              c.assign(mix(mix(g, c, 0.3), mix(g, c, t.x), fd));
            });
          });
        })
        .ElseIf(m.lessThan(F.stroh + 0.5), () => {
          c.mulAssign(mix(1, id.mul(0.75).add(0.6), nah.mul(0.7).add(0.3)));
          c.assign(mix(c, vec3(grau(c)).mul(vec3(0.98, 1, 1.02)), n.mul(0.5)));
          c.mulAssign(fu.mul(mix(0.22, 0.45, nah)).oneMinus());
          c.assign(mix(c, vec3(0.16, 0.2, 0.07), smoothstep(0.62, 0.8, vn(q.mul(1.3).add(40))).mul(0.45)));
        })
        .ElseIf(m.lessThan(F.kupfer + 0.5), () => {
          // Grünspan läuft in Bahnen herab, unter den Falzen bleibt das Metall braun
          const g = vn(q.mul(vec2(1.4, 0.6))).mul(0.55).add(vn(q.mul(vec2(9, 1.1))).mul(0.3)).add(id.mul(0.2)).toConst();
          c.assign(mix(vec3(0.27, 0.14, 0.075).mul(id.mul(0.5).add(0.8)), c.mul(id.mul(0.24).add(0.9)), smoothstep(0.3, 0.52, g)));
          c.mulAssign(s.mul(0.16).add(1));
          fuge(c.mul(0.4), 0.75);
        })
        .ElseIf(m.lessThan(F.platten + 0.5), () => {
          ton(0.66, 0.62);
          c.mulAssign(vn(q.mul(vec2(17, 23))).mul(0.26).mul(nah).add(0.88));
          c.assign(mix(c, mix(vec3(0.42, 0.42, 0.3), vec3(0.45, 0.36, 0.14), step(0.6, id)), smoothstep(0.62, 0.7, vn(q.mul(6.1)).mul(0.6).add(n.mul(0.4))).mul(0.5)));
          c.mulAssign(s.mul(mix(0.14, 0.5, nah)).oneMinus());
          fuge(c.mul(0.35), 0.8);
        })
        .Else(() => {
          // Gras: im Herbst fahl, im Winter braun
          c.mulAssign(id.mul(0.62).add(0.66));
          c.assign(mix(c, c.mul(vec3(1.35, 1.18, 0.7)), smoothstep(0.45, 0.8, s)));
          c.assign(mix(c, vec3(grau(c)).mul(vec3(1.5, 1.2, 0.62)), uSeason.z.mul(0.5).add(uSeason.w.mul(0.75))));
          c.assign(mix(c, select(id.greaterThan(0.86), vec3(0.75, 0.68, 0.3), vec3(0.72, 0.7, 0.66)), step(0.9, vn(q.mul(vec2(13, 15)).add(60))).mul(uSeason.x.add(uSeason.y.mul(0.7))).mul(nah).mul(0.8)));
        });
      // unten Spritzwasser, dunkler und wärmer
      return c.mul(mix(vec3(0.8, 0.77, 0.7), vec3(1), smoothstep(-0.1, 1.1, hoch.add(nf.mul(0.5)))));
    },
    { m: 'float', c: 'vec3', q: 'vec2', o: 'vec4', ub: 'vec2', px: 'float', hoch: 'float', return: 'vec3' },
  );
  // ---------- Holz ----------
  // q längs und quer auf dem Balken in Metern, l seine Größe. x Schnitzerei oder Malerei, y Blüten, z Rand
  const zier = /*@__PURE__*/ Fn(
    ([m, q, l, px]) => {
      const B = l.y.mul(0.5).toConst(),
        n = max(1, floor(l.x.div(l.y.mul(1.7).max(0.16)).add(0.5))).toConst(),
        P = l.x.div(n).toConst(),
        u = q.x.div(P).toConst(),
        i = floor(u).toConst(),
        p = vec2(u.sub(i).sub(0.5).mul(P), q.y.sub(B)).toConst(),
        w = px.mul(0.7).add(0.0012).toConst(),
        k = float(0).toVar(),
        k2 = float(0).toVar(),
        rand = min(min(q.y, l.y.sub(q.y)), min(q.x, l.x.sub(q.x))).toConst(),
        r = ed(abs(rand.sub(min(0.022, B.mul(0.3)))).sub(0.004), w).toConst();
      If(l.y.greaterThan(0.085), () => {
        If(m.lessThan(F.schnitz + 0.5), () => {
          // Kerbschnitt: Sechsstern im Kreis, dazwischen Rauten
          const R = min(B.mul(0.62), P.mul(0.34)).toConst(),
            v = p.div(R).toConst(),
            a = mod(atan(v.x, v.y).add(TAU / 12), TAU / 6).sub(TAU / 12).toConst(),
            ra = length(v).toConst(),
            z = vec2(cos(a), sin(a)).mul(ra).toConst(),
            e = w.div(R).toConst();
          k.assign(ed(max(length(z.sub(vec2(0.45, 0.62))), length(z.sub(vec2(0.45, -0.62)))).sub(0.76), e));
          k.assign(max(k, ed(abs(ra.sub(1.08)).sub(0.08), e)));
          const g = vec2(fract(u.add(0.5)).sub(0.5).mul(P), p.y).toConst();
          k.assign(max(k, ed(abs(g.x).mul(1.7).add(abs(g.y)).sub(R.mul(0.42)), w)));
        }).Else(() => {
          // Bauernmalerei: Stiel in Wellen, Blätter und Blüten
          const A = B.mul(0.36).toConst(),
            x = u.mul(Math.PI).toConst(),
            y = q.y.sub(B).toConst(),
            sg = mod(i, 2).mul(2).sub(1).toConst(),
            st = y.sub(cos(x).mul(A)).toConst();
          k.assign(ed(abs(st).sub(B.mul(0.07).max(0.004)), w));
          const b = vec2(p.x, p.y.sub(sg.mul(A).mul(0.75))).toConst(),
            d = length(b).toConst(),
            R = min(B.mul(0.36), P.mul(0.2)).toConst(),
            t = atan(b.x, b.y).toConst();
          k2.assign(ed(d.sub(abs(cos(t.mul(2.5))).mul(0.45).add(0.6).mul(R)), w));
          const f = vec2(abs(p.x).sub(P.mul(0.27)), p.y.add(sg.mul(A).mul(0.5))).toConst();
          k.assign(max(k, ed(length(vec2(f.x.mul(0.55).add(f.y.mul(0.35)), f.y.sub(f.x.mul(0.4)))).sub(R.mul(0.42)), w)));
          k.mulAssign(k2.oneMinus());
          k.assign(max(k, ed(d.sub(R.mul(0.24)), w)));
        });
      });
      return vec3(k, k2, r);
    },
    { m: 'float', q: 'vec2', l: 'vec2', px: 'float', return: 'vec3' },
  );
  const holzton = /*@__PURE__*/ Fn(
    ([m, c, q, l, id, px]) => {
      const d = c.toVar(),
        fd = smoothstep(0.012, 0.05, px).mul(0.75).oneMinus().toConst();
      If(m.lessThan(F.alt + 0.5).and(m.greaterThan(F.alt - 0.5)), () => {
        // verwittert: silbrig, in den Rissen dunkel
        const g = vn(vec2(q.x.mul(1.3).add(id.mul(70)), q.y.mul(38))).mul(0.6).add(vn(vec2(q.x.mul(4).add(id.mul(31)), q.y.mul(120))).mul(0.4)).toConst();
        d.assign(mix(d, vec3(grau(d)).mul(vec3(1.02, 1.04, 1.1)), 0.6));
        d.mulAssign(mix(1, smoothstep(0.24, 0.5, g).mul(0.72).add(0.44), fd));
        d.mulAssign(vn(vec2(q.x.mul(1.1), id.mul(40))).mul(0.3).add(0.86));
      }).Else(() => {
        const z = zier(m, q, l, px).toConst();
        If(m.lessThan(F.schnitz + 0.5), () => {
          d.mulAssign(1.08);
          d.mulAssign(max(z.x, z.z).mul(0.62).mul(fd).oneMinus());
        }).Else(() => {
          const a = m.sub(F.bemalt).toConst(),
            ab = smoothstep(0.24, 0.4, vn(q.mul(vec2(14, 40)).add(id.mul(60)))).toConst(); // abgegriffen
          d.assign(mix(d, akzent(a), z.x.add(z.z.mul(0.7)).clamp().mul(0.88).mul(fd).mul(ab)));
          d.assign(mix(d, akzent(a.add(select(a.equal(6), 3, 6))), z.y.mul(0.9).mul(fd).mul(ab)));
        });
      });
      return d;
    },
    { m: 'float', c: 'vec3', q: 'vec2', l: 'vec2', id: 'float', px: 'float', return: 'vec3' },
  );
  return { hoehe, farbton, zier, holzton };
}
const sign_ = (v) => vec2(select(v.x.lessThan(0), -1, 1), select(v.y.lessThan(0), -1, 1));
