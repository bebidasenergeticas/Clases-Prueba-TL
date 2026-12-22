import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { MAT } from '../kit/materiales'
import { PASO, R_CANAL, R_DISCO } from '../kit/ciudad'
import { enfoque } from '../kit/enfoque'
import { conDetalle } from '../kit/superficie'
import { U, aperturaIris, fueraDelReflejo } from './ambiente'
import { Y_MESA } from './Cielo'
import { Y_CALLE, losa } from './geometrias'

export const R_IRIS = 5.2
const R_IN = R_CANAL - 0.62, R_EX = R_CANAL + 0.62   // bordes de la canaleta

const anillo = (a: number, b: number, y = 0, seg = 192, radial = 1) => {
  const g = new THREE.RingGeometry(a, b, seg, radial); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); g.deleteAttribute('uv'); return g
}
const torno = (p: [number, number][], seg = 192) => {
  // perfil de abajo hacia arriba; cada tramo con sus propios vértices: aristas definidas, sin sombreado inflado
  const t = p.slice(1).map((b, i) => new THREE.LatheGeometry([new THREE.Vector2(...p[i]), new THREE.Vector2(...b)], seg))
  const g = mergeGeometries(t)!; g.deleteAttribute('uv'); return g
}

const FRENTE = R_IN - 0.46      // el frente de cada plaza sigue la curva del canal

/**
 * Piso: un solo material con losetas biseladas, tono, brillo e inclinación propios de cada pieza, desgaste, caminos e
 * incrustaciones metálicas, todo calculado en el sombreador (nítido a cualquier distancia y sin texturas).
 */
function materialPiso() {
  const m = conDetalle(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, metalness: 0 }), { canal: 'r', escala: 0.7, relieve: 0.0007, tono: 0.035, rugosidad: 0.2, manchas: 0.05 })
  const detalle = m.onBeforeCompile
  m.onBeforeCompile = (s, gl) => {
    detalle.call(m, s, gl)
    Object.assign(s.uniforms, U)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPm; varying vec4 vRef; uniform mat4 uRefM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPm = (modelMatrix * vec4(position, 1.)).xyz; vRef = uRefM * vec4(vPm, 1.);')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        varying vec3 vPm; varying vec4 vRef; uniform sampler2D uRef; uniform float uRefF, uNoche, uDia, uTiempo, uIris, uError;
        float gBrillo, gMetal; vec3 gLuz, gInc;
        float cob(float d, float a){ return clamp(.5 - d / a, 0., 1.); }                       // cobertura de un borde
        float lin(float d, float w, float a){ return clamp((w - abs(d)) / a + .5, 0., 1.) * min(1., 2. * w / a); }
        float caja(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
        float h1(vec2 p){ p = floor(p); vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        // junta biselada: x = línea de la junta, y = inclinación del canto (hacia la junta)
        vec2 jun(float x, float p, float a){
          float t = (fract(x / p + .5) - .5) * p, b = abs(t);
          return vec2(lin(t, .013, a), -sign(t) * smoothstep(.052, .016, b) * clamp(.07 / a - .7, 0., 1.));
        }
        #define TONO(v) (h1((v) + 50.5))`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
      {
        vec2 p = vPm.xz, gx = dFdx(p), gy = dFdy(p);
        float r = length(p), th = atan(p.x, p.y);
        float i = floor(th / ${PASO.toFixed(8)} + .5), a = i * ${PASO.toFixed(8)};
        vec2 ex = vec2(cos(a), -sin(a)), ez = vec2(sin(a), cos(a)), er = p / max(r, 1e-3), et = vec2(er.y, -er.x);
        vec2 l = vec2(dot(p, ex), dot(p, ez) - 24.);                                            // marco local de la estación
        vec2 w = vec2(abs(dot(gx, ex)) + abs(dot(gy, ex)), abs(dot(gx, ez)) + abs(dot(gy, ez))) + 1e-4;
        float wr = abs(dot(gx, er)) + abs(dot(gy, er)) + 1e-4, wt = abs(dot(gx, et)) + abs(dot(gy, et)) + 1e-4, wm = max(w.x, w.y);
        float est = mod(i + 8., 8.), jt; vec2 j1, j2, inc; float t0;

        // --- banqueta general: losas de concreto pulido en arcos concéntricos
        float an = floor(r / 1.5), cuerda = an * 1.5 + .75, nseg = floor(cuerda * 6.2832 / 2.6 / 8. + .5) * 8., at = r * 6.2832 / nseg;
        float xs = th * r + mod(an, 2.) * at * .5;
        j1 = jun(r, 1.5, wr); j2 = jun(xs, at, wt);
        t0 = TONO(vec2(floor(xs / at + .5) + (th < -3.1 ? nseg : 0.), r / 1.5 + .5));
        jt = max(j1.x, j2.x); inc = er * j1.y + et * j2.y;
        vec3 c = vec3(.330, .345, .365) * (.86 + .26 * t0);
        gBrillo = .50 + .16 * (fract(t0 * 7.3) - .5); gMetal = 0.; gLuz = vec3(0.);

        // --- andador radial de piedra oscura
        float dm = th - (i + (th > a ? .5 : -.5)) * ${PASO.toFixed(8)}, lat = r * sin(dm);
        float cam = cob(abs(lat) - 1.08, wt) * step(13., r) * step(r, 28.7);
        j1 = jun(r, .75, wr); j2 = jun(lat + mod(floor(r / .75 + .5), 2.) * .36, .72, wt);
        t0 = TONO(vec2(floor((lat + mod(floor(r / .75 + .5), 2.) * .36) / .72 + .5) + i * 9., r / .75 + .5));
        c = mix(c, vec3(.105, .118, .138) * (.72 + .56 * t0), cam); jt = mix(jt, max(j1.x, j2.x), cam); inc = mix(inc, er * j1.y + et * j2.y, cam);
        gBrillo = mix(gBrillo, .40 + .2 * (fract(t0 * 5.1) - .5), cam);
        float filete = lin(abs(lat) - 1.08, .03, wt) * step(13., r) * step(r, 28.7);

        // --- plaza de la estación: porcelanato claro; el despiece cuenta la etapa
        vec2 q = l - vec2(0., -1.4);
        float dp = max(caja(l - vec2(0., -1.45), vec2(7.15, 6.95), .5), r - ${FRENTE.toFixed(2)}), pl = cob(dp, wm);
        if (est < .5) { j1 = jun(q.x, 1.4, w.x); j2 = jun(q.y, 1.4, w.y); t0 = TONO(q / 1.4 + .5); inc = mix(inc, ex * j1.y + ez * j2.y, pl); }                                   // tienda: loseta cuadrada
        else if (est < 1.5) { j1 = jun(q.y, .7, w.y); j2 = jun(q.x + 1.4 * mod(floor(q.y / .7 + .5), 2.), 2.8, w.x); t0 = TONO(vec2((q.x + 1.4 * mod(floor(q.y / .7 + .5), 2.)) / 2.8 + .5, q.y / .7 + .5)); inc = mix(inc, ez * j1.y + ex * j2.y, pl); }  // análisis: renglones
        else if (est < 2.5) { j1 = jun(q.y, 1.4, w.y); j2 = jun(q.x, 3.5, w.x); t0 = TONO(vec2(q.x / 3.5 + .5, q.y / 1.4 + .5)); inc = mix(inc, ez * j1.y + ex * j2.y, pl); }         // diario: dos páginas
        else if (est < 3.5) { vec2 s = abs(q); float k = max(s.x, s.y), e = s.x > s.y ? w.x : w.y; vec2 n = s.x > s.y ? ex * sign(q.x) : ez * sign(q.y); j1 = jun(k, 1.3, e); j2 = vec2(lin((s.x - s.y) * .707, .013, wm), 0.); t0 = TONO(vec2(k / 1.3 + .5, s.x > s.y ? 3. + sign(q.x) : 8. + sign(q.y))); inc = mix(inc, n * j1.y, pl); }  // mayor: losas concéntricas
        else if (est < 4.5) { vec2 s = l - vec2(0., 1.75); float k = length(s); vec2 n = (ex * s.x + ez * s.y) / max(k, .01); float g = atan(s.x, s.y) / 6.2832 * 16.; j1 = jun(k, 1.3, wm); j2 = jun(g * k * .3927, k * .3927, wm); t0 = TONO(vec2(k / 1.3 + .5, floor(g + .5))); inc = mix(inc, n * j1.y + vec2(n.y, -n.x) * j2.y, pl); }     // balanza: círculos
        else if (est < 5.5) { vec2 s = vec2(q.x + q.y, q.x - q.y) * .7071; j1 = jun(s.x, 1.2, wm); j2 = jun(s.y, 1.2, wm); t0 = TONO(s / 1.2 + .5); inc = mix(inc, (ex + ez) * .7071 * j1.y + (ex - ez) * .7071 * j2.y, pl); }                                                       // ajustes: diagonal de taller
        else if (est < 6.5) { j1 = jun(q.x, 1., w.x); j2 = jun(q.y + 1.4 * mod(floor(q.x + .5), 2.), 2.8, w.y); t0 = TONO(vec2(q.x + .5, (q.y + 1.4 * mod(floor(q.x + .5), 2.)) / 2.8 + .5)); inc = mix(inc, ex * j1.y + ez * j2.y, pl); }                                                 // estados: columnas
        else { float f = mod(floor(q.y / 1.4 + .5), 2.) * 1.4; j1 = jun(q.y, 1.4, w.y); j2 = jun(q.x + f, 2.8, w.x); t0 = TONO(vec2((q.x + f) / 2.8 + .5, q.y / 1.4 + .5)); inc = mix(inc, ez * j1.y + ex * j2.y, pl); }                                                          // cierre: sillares
        c = mix(c, vec3(.655, .650, .640) * (.93 + .12 * t0), pl); jt = mix(jt, max(j1.x, j2.x), pl);
        gBrillo = mix(gBrillo, .30 + .16 * (fract(t0 * 9.7) - .5), pl);
        filete = mix(filete, lin(dp + .2, .024, wm), pl);
        // cuántos puntos metálicos hay en la esquina = número de estación
        vec2 n = l - vec2(-6.2, 3.75); float k = clamp(floor(n.x / .3 + .5), 0., est);
        filete = max(filete, cob(length(n - vec2(k * .3, 0.)) - .07, wm));

        // --- corona oscura del canal, orilla del disco y plaza central
        float cor = max(cob(abs(r - ${R_CANAL.toFixed(2)}) - .98, wr) * (1. - pl), cob(35.2 - r, wr));
        c = mix(c, vec3(.060, .068, .080), cor); gBrillo = mix(gBrillo, .34, cor); inc *= 1. - cor; jt *= 1. - cor;
        float cen = cob(r - 13., wr), rad = 32., sr = floor((r - .2) / 1.5);
        float xr = th / 6.2832 * rad + mod(sr, 2.) * .5;
        j1 = jun(r - .2, 1.5, wr); j2 = jun(xr * r * 6.2832 / rad, r * 6.2832 / rad, wt); t0 = TONO(vec2(mod(floor(xr + .5) + rad, rad), sr));
        c = mix(c, vec3(.165, .180, .205) * (.80 + .4 * t0), cen); jt = mix(jt, max(j1.x, j2.x), cen); inc = mix(inc, er * j1.y + et * j2.y, cen);
        gBrillo = mix(gBrillo, .27 + .14 * (fract(t0 * 6.1) - .5), cen);
        filete = max(filete * (1. - cen), max(lin(r - 12.7, .04, wr), lin(r - 7.7, .025, wr))); filete = max(filete, lin(r - 35.2, .03, wr));
        filete *= 1. - cor * step(r, 31.);

        // --- desgaste: tránsito, polvo en juntas y manchas anchas que rompen la uniformidad
        float man = uDet > .5 ? texture2D(tDet, p * .021).r * .6 + texture2D(tDet, p.yx * .083 + .3).r * .4 : .5;
        c *= 1. + (man - .5) * .34; gBrillo += (man - .5) * .30;
        jt *= .82 + .36 * man; c *= 1. - .62 * jt; gBrillo = mix(gBrillo, .85, jt);
        c = mix(c, vec3(.56, .58, .61), filete); gMetal = filete * .95; gBrillo = mix(gBrillo, .26, filete); inc *= 1. - filete;
        gInc = vec3(inc.x, 0., inc.y) * .55;
        // cada pieza quedó asentada con una inclinación mínima distinta: el reflejo se quiebra de loseta en loseta
        gInc += (1. - cor) * vec3(fract(t0 * 13.7) - .5, 0., fract(t0 * 31.1) - .5) * .012;

        // --- oclusión al pie del edificio, de los cantos y del iris
        float de = caja(l - vec2(0., -5.), vec2(4.9, 2.9), .3);
        c *= mix(.42, 1., smoothstep(-.6, 1.3, de)) * mix(.80, 1., smoothstep(0., 4.2, de));
        c *= 1. - .34 * smoothstep(.55, 0., dp) * (1. - pl) * (1. - cen) * step(vPm.y, -.03);
        c *= mix(.62, 1., smoothstep(.0, .45, abs(r - ${R_CANAL.toFixed(2)}) - .62));

        // --- noche: charcos de luz de faroles, resplandor de fachadas, guías del andador y baño azul del canal
        gBrillo = clamp(gBrillo * mix(1., .72, uNoche), .06, 1.);
        vec2 fa = vec2(abs(lat) - 1.35, r - 22.4); float farol = exp(-dot(fa, fa) / 3.0) + .35 * exp(-dot(fa, fa) / 14.);
        float fach = exp(-max(l.y + 2., 0.) / 1.5) * smoothstep(5.6, 3.2, abs(l.x)) * step(-2.6, l.y);
        gLuz += c * uNoche * (vec3(1., .70, .38) * (farol * 2.4 + fach * .9));
        float guia = cob(length(vec2(lat, (fract(r / 1.5) - .5) * 1.5)) - .05, wt) * step(13.4, r) * step(r, 28.);
        gLuz += guia * vec3(.12, .42, 1.3) * (.1 + 1.6 * uNoche);
        float av = mod(th + .2 + 6.2832, 6.2832), cab = uDia * .7854 + .32 + smoothstep(7., 8., uDia) * .2, enc = 1. - smoothstep(cab - .04, cab, av);
        float dc = max(abs(r - ${R_CANAL.toFixed(2)}) - .62, 0.);
        gLuz += (c * vec3(.06, .40, 1.2) * exp(-dc * 1.4) * (.8 + 2.2 * uNoche) + vec3(.004, .035, .13) * exp(-dc * .55) * uNoche) * enc;
        gLuz += c * vec3(.12, .5, 1.3) * exp(-(r - 5.2) * .6) * uIris * 2.6 * cen;
        gLuz += c * vec3(1., .05, .06) * uError * .2 * exp(-dot(l, l) / 60.);
        diffuseColor.rgb = c;
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gBrillo;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(gInc, 0.)).xyz);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gLuz;')
      // reflejo plano de la ciudad: sustituye al entorno donde hay algo que reflejar
      .replace('#include <lights_fragment_maps>', /* glsl */ `#include <lights_fragment_maps>
        if (uRefF > 0. && vPm.y > -.08) {
          vec2 uvR = vRef.xy / vRef.w + gInc.xz * .22; float rg = clamp(gBrillo * 1.5, .15, 1.), lod = 1.0 + rg * 2.2; vec4 rf = vec4(0.);
          float fi = interleavedGradientNoise(gl_FragCoord.xy) * 6.2832;
          for (int k = 0; k < 6; k++) { float g = float(k) * 2.39996 + fi, d = sqrt((float(k) + .5) / 6.); rf += textureLod(uRef, uvR + vec2(cos(g) * .008, sin(g) * .026) * d * rg, lod); }
          rf /= 6.; radiance = mix(radiance, radiance * (1. - rf.a) + rf.rgb * 1.35, uRefF);
        }`)
  }
  const clave = m.customProgramCacheKey; m.customProgramCacheKey = () => 'piso-' + clave.call(m)
  return m
}

/** Canal luminoso: celdas de vidrio que se encienden hasta donde va el recorrido y pulsos que avanzan en el sentido del ciclo. */
function materialCanal() {
  return new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragmentShader: /* glsl */ `varying vec3 vP; uniform float uDia, uTiempo, uNoche, uError; uniform vec3 uHorizonte;
      void main(){
        float r = length(vP.xz), th = atan(vP.x, vP.z), u = (r - ${R_CANAL.toFixed(2)}) / .5;
        float av = mod(th + .2 + 6.2832, 6.2832);                                        // recorrido medido desde un poco antes de la estación 1
        float cab = uDia * .7854 + .32 + smoothstep(7., 8., uDia) * .2;
        float N = 160., x = av / 6.2832 * N, celda = (floor(x) + .5) / N * 6.2832;
        float enc = clamp((cab - celda) / .10, 0., 1.); enc = enc * enc * (3. - 2. * enc);
        float cresta = exp(-pow((cab - celda) / .09, 2.)) * step(uDia, 7.95);              // el tramo que se está encendiendo brilla más
        float fx = fwidth(vP.x) + fwidth(vP.z);
        float sep = smoothstep(.0, .06 + fx * .6, abs(fract(x) - .5) < .5 ? .5 - abs(fract(x) - .5) : 0.);
        float eje = exp(-u * u * 9.), cuerpo = smoothstep(1.02, .55, abs(u));
        float s = av / 6.2832 * 24. - uTiempo * .55, f = fract(s);                         // cometas: cabeza nítida, cola larga
        float pulso = pow(f, 5.) * smoothstep(1., .965, f);
        float s2 = av / 6.2832 * 72. - uTiempo * 1.1 + sin(av * 8.) * .6, puntos = pow(.5 + .5 * sin(s2 * 6.2832), 18.) * exp(-pow((abs(u) - .62) / .12, 2.));
        vec3 apagado = mix(vec3(.030, .042, .060), uHorizonte * .16, pow(1. - abs(u), 2.) * .5) * (.7 + .3 * sep);
        vec3 azul = vec3(.012, .19, .95);
        vec3 on = azul * (.55 + .55 * eje) * cuerpo * (.55 + .45 * sep);
        on += (vec3(.16, .55, 1.5) * eje + azul * .6 * cuerpo) * pulso * (1.3 + .7 * uNoche);
        on += vec3(.35, .75, 1.5) * puntos * .55;
        on += vec3(.25, .6, 1.5) * cresta * (.35 + .65 * eje);
        on = mix(on, vec3(1.1, .05, .07) * (.4 + eje + pulso), uError * .94);
        vec3 c = mix(apagado, on * (1. + .12 * uNoche), enc);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

/** Iris de 8 hojas (una por estación). Teselado deslizante exacto: cada hoja corre sobre el canto de su vecina, sin traslaparse. */
function geometriaHoja() {
  const L = 11.2, f = new THREE.Shape(), a = PASO
  f.moveTo(0, 0); f.lineTo(L, 0); f.absarc(0, 0, L, 0, a, false); f.lineTo(0, 0)
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelOffset: -0.028, bevelSegments: 1, curveSegments: 6 })
  g.rotateX(-Math.PI / 2)   // ángulo positivo → −z; todas las hojas giran igual, así que solo importa la simetría
  g.deleteAttribute('uv'); return g
}

export function Disco() {
  const o = useMemo(() => {
    const plaza = () => {
      const c: [number, number][] = [[-7.15, 15.6], [7.15, 15.6]], a0 = Math.asin(7.15 / FRENTE), N = 14
      for (let i = 0; i <= N; i++) { const a = a0 * (1 - (2 * i) / N); c.push([Math.sin(a) * FRENTE, Math.cos(a) * FRENTE]) }
      const g = losa(c, -Y_CALLE, 0.5); g.translate(0, Y_CALLE, 0); g.deleteAttribute('uv'); return g
    }
    const indexa = (g: THREE.BufferGeometry) => { if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); return g }
    const piso = mergeGeometries([
      anillo(12.9, R_IN - 0.1, Y_CALLE), anillo(R_EX + 0.1, R_DISCO - 0.14, Y_CALLE), anillo(R_IRIS + 0.35, 12.97, 0),
      torno([[13, Y_CALLE], [13, -0.03], [12.97, 0]]),
      ...Array.from({ length: 8 }, (_, i) => indexa(plaza()).rotateY(i * PASO)),
    ])!
    // cuerpo torneado
    const acero = mergeGeometries([
      torno([[R_DISCO - 0.1, -0.5], [R_DISCO, -0.42], [R_DISCO, -0.1], [R_DISCO - 0.06, 0], [R_DISCO - 0.14, Y_CALLE]]),
      torno([[R_IN, -0.3], [R_IN, 0.012], [R_IN - 0.03, 0.03], [R_IN - 0.1, 0.03], [R_IN - 0.14, Y_CALLE]]),
      torno([[R_EX + 0.14, Y_CALLE], [R_EX + 0.1, 0.03], [R_EX + 0.03, 0.03], [R_EX, 0.012], [R_EX, -0.3]]),
      torno([[R_IRIS + 0.38, 0], [R_IRIS + 0.3, 0.06], [R_IRIS + 0.05, 0.06], [R_IRIS, 0.03], [R_IRIS, -0.3]]),
      torno([[R_DISCO - 0.44, -0.98], [R_DISCO - 0.44, -0.9], [R_DISCO - 0.62, -0.84]]),
    ])!
    const grafito = torno([[R_DISCO - 0.62, -0.84], [R_DISCO - 0.62, -0.58], [R_DISCO - 0.1, -0.5]])
    const grafito2 = torno([[R_DISCO - 2.8, Y_MESA], [R_DISCO - 2.6, -2.5], [R_DISCO - 1.5, -2.3], [R_DISCO - 0.6, -1.5], [R_DISCO - 0.44, -0.98]])
    const filo = torno([[R_DISCO - 0.6, -0.82], [R_DISCO - 0.6, -0.6]])
    const canal = anillo(R_IN - 0.02, R_EX + 0.02, -0.14, 256)
    const foso = new THREE.CylinderGeometry(R_IRIS + 0.02, R_IRIS + 0.02, 12, 64, 1, false); foso.translate(0, -6.02, 0)
    const g = foso.toNonIndexed(); foso.dispose()
    // quita la tapa superior del foso
    const keep: number[] = [], pos = g.attributes.position
    for (let i = 0; i < pos.count; i += 3) if (!(pos.getY(i) > -0.1 && pos.getY(i + 1) > -0.1 && pos.getY(i + 2) > -0.1)) keep.push(i, i + 1, i + 2)
    const fosoG = new THREE.BufferGeometry()
    fosoG.setAttribute('position', new THREE.Float32BufferAttribute(keep.flatMap((i) => [pos.getX(i), pos.getY(i), pos.getZ(i)]), 3)); g.dispose()
    const matFoso = new THREE.ShaderMaterial({
      uniforms: U, side: THREE.BackSide,
      vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec3 vP; uniform float uIris, uTiempo;
        void main(){
          float y = -vP.y, th = atan(vP.x, vP.z);
          vec3 c = vec3(.018, .028, .048) + vec3(.02, .13, .5) * exp(-y * .32) * uIris * .7;
          float an = exp(-pow((fract(y / 1.6 - uTiempo * .12) - .5) * 1.6 / .035, 2.)) * exp(-y * .16);
          float nerv = smoothstep(.46, .5, abs(fract(th / 6.2832 * 24.) - .5));
          c += vec3(.12, .5, 1.7) * an * uIris * (1. - nerv * .8); c *= 1. - .5 * nerv;
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    const iris = new THREE.InstancedMesh(geometriaHoja(), MAT.acero, 8)
    iris.receiveShadow = true; iris.frustumCulled = false
    return { piso, matPiso: materialPiso(), acero, grafito, grafito2, filo, canal, matCanal: materialCanal(), fosoG, matFoso, iris, m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Vector3(), e: new THREE.Vector3(1, 1, 1), y: new THREE.Vector3(0, 1, 0), ap: -1 }
  }, [])

  useFrame(() => {
    const ap = aperturaIris(enfoque.dia)
    if (ap === o.ap) return
    o.ap = ap
    // Hoja k ocupa [θk, θk+45°] y se desplaza hacia θk − 67.5°: el movimiento relativo entre vecinas es paralelo a su canto común.
    const d = ap * (R_IRIS + 0.35) / Math.sin((112.5 * Math.PI) / 180)
    for (let k = 0; k < 8; k++) {
      const th = k * PASO, u = th - (67.5 * Math.PI) / 180
      o.q.setFromAxisAngle(o.y, th)
      o.iris.setMatrixAt(k, o.m.compose(o.p.set(Math.cos(u) * d, -0.13 - ap * 0.02, -Math.sin(u) * d), o.q, o.e))
    }
    o.iris.instanceMatrix.needsUpdate = true
  })

  const g = useRef<THREE.Group>(null)
  useEffect(() => { const x = g.current!; fueraDelReflejo.add(x); return () => { fueraDelReflejo.delete(x) } }, [])
  return (
    <group ref={g}>
      <mesh geometry={o.piso} material={o.matPiso} receiveShadow />
      <mesh geometry={o.acero} material={MAT.acero} receiveShadow />
      <mesh geometry={o.grafito} material={MAT.grafito} />
      <mesh geometry={o.grafito2} material={MAT.grafito} />
      <mesh geometry={o.filo} material={MAT.luzAzul} />
      <mesh geometry={o.canal} material={o.matCanal} />
      <mesh geometry={o.fosoG} material={o.matFoso} />
      <primitive object={o.iris} />
    </group>
  )
}
