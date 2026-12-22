import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { U, fueraDelReflejo } from './ambiente'

export const Y_MESA = -2.75   // la mesa del estudio sobre la que descansa el disco

const CIELO = /* glsl */ `
uniform vec3 uCenit, uMedio, uHorizonte, uHalo, uSol; uniform float uHaloF;
vec3 cielo(vec3 d){
  float h = max(d.y, 0.);
  vec3 c = mix(uHorizonte, uMedio, smoothstep(0., .28, h));
  c = mix(c, uCenit, smoothstep(.2, .85, h));
  vec2 s = normalize(uSol.xz + 1e-5), v = normalize(d.xz + 1e-5);
  float lado = .5 + .5 * dot(s, v);
  return mix(c, uHalo, uHaloF * pow(lado, 4.5) * exp(-h * 5.));
}`

/** Domo degradado + mesa infinita (ciclorama). La mesa oculta el foso del núcleo y recoge la sombra del disco. */
export function Cielo() {
  const [domo, mesa, gDomo, gMesa] = useMemo(() => {
    const fin = `gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;`
    const domo = new THREE.ShaderMaterial({
      uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false,
      vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
      fragmentShader: `varying vec3 vD; ${CIELO} void main(){ vec3 c = cielo(normalize(vD)); ${fin} }`,
    })
    const mesa = new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: `varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragmentShader: `varying vec3 vP; ${CIELO} uniform vec3 uSuelo; uniform float uNoche, uError;
      void main(){
float r = length(vP.xz);
        vec3 v = normalize(vP - cameraPosition), d = vec3(v.x, 0., v.z);
        vec3 c = uSuelo;
        // sombra de contacto y sombra proyectada del disco
        float contacto = exp(-max(r - 33.2, 0.) / 1.5) * .62 + exp(-max(r - 34., 0.) / 6.) * .26;
        vec2 o = -normalize(uSol.xz + 1e-5) * min(2.75 / max(uSol.y, .12) * sqrt(max(1. - uSol.y * uSol.y, 0.)), 13.);
        float prof = 1. - smoothstep(33.8, 38.6, length(vP.xz - o));
        c *= 1. - max(contacto, prof * .5 * (1. - uNoche)) ;
        c *= mix(vec3(1.), vec3(.9, .96, 1.06), max(contacto, prof) * .8);                    // sombra apenas azul
        // la mesa es una superficie satinada: refleja el canto del disco, calculado exacto (rayo contra cilindro) y más borroso al alejarse
        vec3 rd = vec3(v.x, -v.y, v.z);
        float A = dot(rd.xz, rd.xz), B = dot(vP.xz, rd.xz), D = B * B - A * (r * r - 35.8 * 35.8), t = (-B - sqrt(max(D, 0.))) / A;
        vec3 R = cielo(rd); float h = vP.y + t * rd.y, bl = .035 + t * .05;
        if (D > 0. && t > 0.) {
          float s1 = smoothstep(-.5 - bl, -.5 + bl, h), s2 = smoothstep(-.05 - bl, -.05 + bl, h);
          float az = smoothstep(-.84 - bl, -.80 + bl, h) * (1. - smoothstep(-.62 - bl, -.58 + bl, h));
          vec3 canto = mix(vec3(.035, .042, .055) * (.3 + uSuelo), mix(uHorizonte, uCenit, .35) * .85, s1);
          R = mix(canto, R, s2 * .8); R += vec3(.05, .35, 1.5) * az * (1. - s1) * (.55 + .9 * uNoche);
        }
        float F = .045 + .75 * pow(1. - max(-v.y, 0.), 4.);
        c = mix(c, R, F * smoothstep(0., .5, r - 33.));
        // el filo azul del disco baña la mesa
        c += vec3(.02, .17, .62) * (exp(-abs(r - 36.) / 1.5) * .22 + exp(-max(r - 36., 0.) / 6.) * .08) * (.12 + .88 * uNoche);
        c = mix(c, cielo(normalize(d)), smoothstep(38., 118., r));
        ${fin}
      }`,
    })
    const gMesa = new THREE.RingGeometry(20, 125, 96, 1); gMesa.rotateX(-Math.PI / 2)
    return [domo, mesa, new THREE.SphereGeometry(10, 32, 24), gMesa] as const
  }, [])
  const g = useRef<THREE.Group>(null)
  useEffect(() => { const o = g.current!; fueraDelReflejo.add(o); return () => { fueraDelReflejo.delete(o) } }, [])
  return (
    <group ref={g}>
      <mesh geometry={gDomo} material={domo} renderOrder={-100} frustumCulled={false} />
      <mesh geometry={gMesa} material={mesa} position-y={Y_MESA} />
    </group>
  )
}
