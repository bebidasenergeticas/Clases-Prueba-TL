import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { enfoque } from '../kit/enfoque'
import { useTienda } from '../estado/tienda'
import { PASO } from '../kit/ciudad'
import { U, fueraDelReflejo, hash, suave } from './ambiente'

/** Haces de luz sobre la plaza en turno: aparecen al atardecer y señalan dónde ocurre la acción. */
export function Haces() {
  const { malla, fuerza } = useMemo(() => {
    const fuerza = { value: 0 }
    const uno = (x: number, z: number, xb: number, zb: number, r: number) => {
      const H = 13, g = new THREE.CylinderGeometry(0.22, r, H, 40, 1, true); g.translate(0, H / 2, 0)
      const p = g.attributes.position   // inclina el haz: arriba en (x,z), abajo en (xb,zb)
      for (let i = 0; i < p.count; i++) { const t = p.getY(i) / H; p.setX(i, p.getX(i) + xb + (x - xb) * t); p.setZ(i, p.getZ(i) + zb + (z - zb) * t) }
      g.computeVertexNormals(); return g
    }
    const g = mergeGeometries([uno(-7, 5.5, -2.4, 2.4, 2.5), uno(7, 5.5, 2.4, 2.4, 2.5), uno(0, 7, 0, 2.2, 2.5)])!
    const m = new THREE.ShaderMaterial({
      uniforms: { ...U, uF: fuerza }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `varying vec3 vN, vV; varying float vY; varying vec3 vW;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -mv.xyz; vY = position.y / 13.; vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vN, vV, vW; varying float vY; uniform float uF, uTiempo;
        void main(){
          float b = pow(abs(dot(normalize(vN), normalize(vV))), 3.4);               // orilla que se desvanece: el cono no tiene borde
          float v = pow(vY, 1.5) * smoothstep(1., .8, vY) * 1.0 + .07 * smoothstep(0., .25, vY) * (1. - vY);
          float bruma = .82 + .18 * sin(vW.x * .7 + uTiempo * .21) * sin(vW.y * .55 - uTiempo * .17 + vW.z * .4);
          gl_FragColor = vec4(vec3(.95, .97, 1.) * b * v * bruma * uF, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    const malla = new THREE.Mesh(g, m); malla.renderOrder = 8; malla.frustumCulled = false; fueraDelReflejo.add(malla)
    return { malla, fuerza }
  }, [])
  useFrame(() => {
    // se apaga durante el traslado y vuelve a encenderse en la estación siguiente
    const p = enfoque.punto, r = Math.hypot(p.x, p.z), i = Math.min(7, Math.round(enfoque.dia))
    fuerza.value = suave(6.3, 7, enfoque.dia) * suave(0.42, 0.12, Math.abs(enfoque.dia - i)) * 0.13 * (r > 8 ? 1 : 0)
    malla.visible = fuerza.value > 0.002
    if (malla.visible) { const a = i * PASO; malla.position.set(Math.sin(a) * 24, 0, Math.cos(a) * 24); malla.rotation.y = a }
  })
  return <primitive object={malla} />
}

/** Polvo en suspensión: da escala de miniatura. Se repite en una caja alrededor del punto de interés, sin saltos. */
export function Polvo() {
  const pts = useMemo(() => {
    const N = 240, p = new Float32Array(N * 3), s = new Float32Array(N)
    for (let i = 0; i < N; i++) { p[i * 3] = hash(i); p[i * 3 + 1] = hash(i + 900); p[i * 3 + 2] = hash(i + 1800); s[i] = hash(i + 2700) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1))
    const m = new THREE.ShaderMaterial({
      uniforms: { ...U, uCentro: { value: enfoque.punto } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float s; uniform vec3 uCentro; uniform float uTiempo, uPx; varying float vA;
        void main(){
          vec3 C = vec3(26., 11., 26.), v = position * C;
          v += vec3(sin(uTiempo * .11 + s * 40.) * .8 + uTiempo * .05, uTiempo * (.03 + s * .05), cos(uTiempo * .09 + s * 70.) * .8);
          v = mod(v - uCentro, C) - C * .5; vec3 b = abs(v) / (C * .5);
          vA = smoothstep(1., .7, max(b.x, max(b.y, b.z))) * (.35 + .65 * s) * (.6 + .4 * sin(uTiempo * .7 + s * 90.));
          vec4 mv = viewMatrix * vec4(v + uCentro + vec3(0., 2.5, 0.), 1.);
          gl_PointSize = (.03 + .035 * s) * projectionMatrix[1][1] * uPx * .5 / -mv.z; gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying float vA; uniform float uNoche;
        void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = exp(-d * d * 4.) * vA * mix(.06, .24, uNoche);
          gl_FragColor = vec4(mix(vec3(1., .97, .9), vec3(.6, .78, 1.), uNoche) * a, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 9; fueraDelReflejo.add(o); return o
  }, [])
  return <primitive object={pts} />
}

const BEZIER = `vec3 curva(float a, float t){
  vec3 A = vec3(sin(a) * 19., 5.2, cos(a) * 19.), B = vec3(sin(a + .16) * 12.5, 12.5, cos(a + .16) * 12.5), C = vec3(sin(a + .3) * 4.4, 11.6, cos(a + .3) * 4.4), D = vec3(sin(a + .3) * .9, 6.6, cos(a + .3) * .9);
  float u = 1. - t; return A * u*u*u + B * 3. * u*u*t + C * 3. * u*t*t + D * t*t*t; }`

/** De noche, cada estación entrega sus datos al núcleo: una curva por estación y paquetes que la recorren. */
export function Flujos() {
  const g = useMemo(() => {
    const vis = { value: 0 }, SEG = 48
    const pos: number[] = [], ix: number[] = []
    for (let k = 0; k < 8; k++) for (let j = 0; j <= SEG; j++) for (const l of [-1, 1]) {
      const b = pos.length / 3; pos.push(k * PASO, j / SEG, l)
      if (j < SEG && l < 0) ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
    }
    const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gl.setIndex(ix)
    const base = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uV: vis } }
    const lineas = new THREE.Mesh(gl, new THREE.ShaderMaterial({
      ...base, side: THREE.DoubleSide,
      vertexShader: `varying float vT, vL, vK; ${BEZIER}
        void main(){ vT = position.y; vL = position.z; vK = position.x;
          vec3 c = curva(position.x, vT), d = curva(position.x, min(vT + .01, 1.)) - curva(position.x, max(vT - .01, 0.));
          vec4 mv = viewMatrix * vec4(c, 1.); vec3 dv = mat3(viewMatrix) * d; vec2 n = normalize(vec2(-dv.y, dv.x) + 1e-5);
          mv.xy += n * vL * .085; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vT, vL, vK; uniform float uV, uTiempo, uAditivo;
        void main(){ float eje = exp(-vL * vL * 7.); float av = smoothstep(0., .03, uV * 1.05 - vT);
          float s = fract(vT * 1.6 - uTiempo * .28 + vK * .37), cola = pow(s, 7.) * smoothstep(1., .97, s);
          vec3 c = mix(vec3(.05, .32, 1.1), vec3(.05, .85, .62), mod(floor(vK / .7854 + .5), 2.) * .55);
          gl_FragColor = vec4(c * eje * av * (.16 + 1.5 * cola) * smoothstep(0., .06, vT) * smoothstep(1., .9, vT) * uAditivo, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }))
    const N = 8 * 26, p = new Float32Array(N * 3), s = new Float32Array(N)
    for (let i = 0; i < N; i++) { p[i * 3] = (i % 8) * PASO; p[i * 3 + 1] = (Math.floor(i / 8) + hash(i) * 0.7) / 26; p[i * 3 + 2] = hash(i + 500); s[i] = hash(i + 999) }
    const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(p, 3)); gp.setAttribute('s', new THREE.BufferAttribute(s, 1))
    const puntos = new THREE.Points(gp, new THREE.ShaderMaterial({
      ...base,
      vertexShader: `attribute float s; uniform float uTiempo, uV, uPx; varying float vA, vS; ${BEZIER}
        void main(){ float t = fract(position.y + uTiempo * .085); vec3 c = curva(position.x, t);
          float w = (.10 + .32 * s) * sin(3.1416 * t), f = uTiempo * (.5 + s) + position.z * 6.2832 + t * 9.;
          c += vec3(cos(f), sin(f * 1.1), sin(f)) * w; vS = s;
          vA = smoothstep(0., .06, t) * smoothstep(1., .92, t) * smoothstep(0., .03, uV * 1.05 - t);
          vec4 mv = viewMatrix * vec4(c, 1.); gl_PointSize = (.13 + .16 * s * s) * projectionMatrix[1][1] * uPx * .5 / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA, vS; uniform float uAditivo;
        void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = mix(.7, 1., uAditivo) * (exp(-d * d * 9.) + .28 * exp(-d * d * 2.6)) * smoothstep(1., .7, d) * vA;
          gl_FragColor = vec4(mix(vec3(.22, .58, 1.7), vec3(.9, 1.2, 1.7), step(.72, vS)) * a, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }))
    const g = new THREE.Group(); g.add(lineas, puntos)
    for (const o of [lineas, puntos]) { o.frustumCulled = false; o.renderOrder = 7 }
    return Object.assign(g, { vis })
  }, [])
  useFrame(() => { g.vis.value = suave(7.4, 7.98, enfoque.dia); g.visible = g.vis.value > 0.001 })
  return <primitive object={g} />
}

export function Volumen() {
  const ligera = useTienda((s) => s.calidadReal === 'ligera')
  return <>{!ligera && <Haces />}{!ligera && <Polvo />}<Flujos /></>
}
