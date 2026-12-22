import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, N8AO, SMAA } from '@react-three/postprocessing'
import { BloomEffect, DepthOfFieldEffect, Effect, KernelSize } from 'postprocessing'
import { useCallback, useEffect, useMemo } from 'react'
import { useTienda } from '../estado/tienda'
import { enfoque } from '../kit/enfoque'
import { U, amb, suave } from './ambiente'
import { PELICULA } from './optica'
import { Bruma } from './bruma'

/** Revelado: viñeta de lente, curva de película (la misma que usa el renderer en «ligera») y grano fino, fijo por cuadro. */
class Revelado extends Effect {
  constructor(grano: boolean) {
    super('Revelado', /* glsl */ `#include <tonemapping_pars_fragment>
      ${THREE.ShaderChunk.tonemapping_pars_fragment.includes('vec3 curvaPelicula') ? '' : PELICULA}
      uniform float uVin, uT;
      float hs(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
        vec2 q = (uv - .5) * vec2(min(aspect / 1.6, 1.15), 1.); float v = 1. - uVin * smoothstep(.12, .62, dot(q, q) * 1.6);
        vec3 c = curvaPelicula(max(inputColor.rgb, 0.) * v);
        ${grano ? `vec2 px = floor(uv * resolution); float k = floor(mod(uT * 24., 512.));
        float g = hs(vec3(px, k)) + hs(vec3(px + 57.3, k + 11.)) - 1.; float y = sqrt(dot(c, vec3(.2126, .7152, .0722)));
        c *= 1. + g * .055 * (1. - y * .75);` : ''}
        outputColor = vec4(c, inputColor.a);
      }`, { uniforms: new Map<string, THREE.Uniform>([['uVin', new THREE.Uniform(0.3)], ['uT', new THREE.Uniform(0)]]) })
  }
}

export function Efectos() {
  const calidad = useTienda((s) => s.calidadReal), gl = useThree((s) => s.gl)
  useMemo(() => { gl.toneMapping = THREE.CustomToneMapping }, [gl])
  if (calidad === 'ligera') return <SinCompositor />
  return <Compositor key={calidad} alta={calidad === 'alta'} />
}

function SinCompositor() {
  useFrame(({ gl }) => { if (gl.toneMapping !== THREE.CustomToneMapping) gl.toneMapping = THREE.CustomToneMapping })
  return null
}

function Compositor({ alta }: { alta: boolean }) {
  const camera = useThree((s) => s.camera)
  const fx = useMemo(() => {
    const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 1.5, luminanceSmoothing: 0.6, intensity: 0.5, radius: 0.7, levels: alta ? 7 : 5 })
    // umbral por canal máximo: el azul puro tiene poca luminancia y, sin esto, el canal nunca brillaría
    const lm = bloom.luminanceMaterial
    lm.fragmentShader = lm.fragmentShader.replace(/float l\s*=\s*luminance\(texel\.rgb\);/, 'float l=max(texel.r,max(texel.g,texel.b));')
    const revelado = new Revelado(alta), bruma = new Bruma(camera, alta ? 24 : 12)
    let dof: DepthOfFieldEffect | null = null
    const nitido = { value: 9 }, cielo = { value: 0 }
    if (alta) {
      dof = new DepthOfFieldEffect(camera, { focusDistance: 25, focusRange: 26, bokehScale: 4.2, resolutionScale: 0.5 })
      dof.blurPass.kernelSize = KernelSize.SMALL
      // zona nítida alrededor del sujeto; delante y detrás, desenfoque de lente macro
      const c = dof.cocMaterial
      c.uniforms.uNitido = nitido as THREE.IUniform; c.uniforms.uCielo = cielo as THREE.IUniform
      c.fragmentShader = c.fragmentShader.replace('uniform float focusRange;', 'uniform float focusRange;uniform float uNitido,uCielo;')
        .replace('smoothstep(0.0,focusRange,abs(signedDistance))', 'smoothstep(uNitido,uNitido+focusRange,abs(signedDistance))*(1.-uCielo*smoothstep(88.,112.,distance))')   // de noche el fondo liso queda nítido para no borrar los flujos de luz que pasan frente a él
    }
    return { bloom, revelado, bruma, dof, nitido, cielo }
  }, [alta, camera])
  useEffect(() => () => { fx.bloom.dispose(); fx.revelado.dispose(); fx.bruma.dispose(); fx.dof?.dispose() }, [fx])

  useFrame(({ gl }) => {
    if (gl.toneMapping !== THREE.NoToneMapping) gl.toneMapping = THREE.NoToneMapping
    fx.bloom.intensity = 0.3 + amb.noche * 0.4
    fx.revelado.uniforms.get('uVin')!.value = 0.3 + amb.noche * 0.12
    fx.revelado.uniforms.get('uT')!.value = U.uTiempo.value
    if (fx.dof) {
      const d = camera.position.distanceTo(enfoque.punto)
      fx.dof.cocMaterial.focusDistance = d
      fx.cielo.value = suave(7.4, 7.8, enfoque.dia)
      fx.nitido.value = 3.6 + d * 0.06 + Math.max(0, d - 30) * 0.35
      fx.dof.cocMaterial.focusRange = 11 + Math.max(0, d - 26) * 0.9      // en las aéreas casi todo queda nítido
    }
  }, 0)

  // Haces, polvo y vidrio no participan en la oclusión: la detección automática dejaría recuadros visibles.
  const sinTransparencia = useCallback((p: unknown) => { if (p) (p as { configuration: { transparencyAware: boolean } }).configuration.transparencyAware = false }, [])
  return (
    <EffectComposer multisampling={0} renderPriority={1}>
      {alta ? <N8AO ref={sinTransparencia as never} aoRadius={1.5} distanceFalloff={0.7} intensity={2.2} quality="medium" halfRes depthAwareUpsampling color="#0A1428" /> : <></>}
      {fx.dof ? <primitive object={fx.dof} dispose={null} /> : <></>}
      <primitive object={fx.bruma} dispose={null} />
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.revelado} dispose={null} />
      <SMAA />
    </EffectComposer>
  )
}
