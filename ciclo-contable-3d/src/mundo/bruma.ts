import * as THREE from 'three'
import { Effect, EffectAttribute } from 'postprocessing'
import { enfoque } from '../kit/enfoque'
import { U, amb, refSol } from './ambiente'
import { RANGO_SOMBRA } from './optica'

const BLANCO = new THREE.Color('#ffffff')

/**
 * Luz visible en el aire: recorre cada rayo de cámara y pregunta al mapa de sombra del sol qué tramos están iluminados.
 * Los haces entre edificios y árboles son, por tanto, los reales. Se calcula a media resolución con tramado 4×4 y se suaviza.
 */
export class Bruma extends Effect {
  private rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })
  private esc = new THREE.Scene()
  private camQ = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private mat: THREE.ShaderMaterial
  private malla: THREE.Mesh
  constructor(private camara: THREE.Camera, pasos: number) {
    super('Bruma', /* glsl */ `uniform sampler2D tBruma; uniform vec2 uTx;
      void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor){
        // promedio exacto de 4×4 muestras: cancela el tramado por completo
        vec2 e = floor(uv / uTx + .5); vec3 b = vec3(0.);
        for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) b += texture2D(tBruma, (e + vec2(x, y) * 2. - 1.) * uTx).rgb;
        outputColor = vec4(inputColor.rgb + b * .25, inputColor.a);
      }`, { attributes: EffectAttribute.DEPTH, uniforms: new Map<string, THREE.Uniform>([['tBruma', new THREE.Uniform(null)], ['uTx', new THREE.Uniform(new THREE.Vector2())]]) })
    this.uniforms.get('tBruma')!.value = this.rt.texture
    this.mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: {
        tProf: { value: null }, tSombra: { value: null }, uInvVP: { value: new THREE.Matrix4() }, uSombraM: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() },
        uColor: { value: new THREE.Color() }, uEjeX: { value: new THREE.Vector3() }, uEjeY: { value: new THREE.Vector3() }, uFuerza: { value: 0 }, uDist: { value: 20 }, uSol: U.uSol, uTiempo: U.uTiempo,
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: /* glsl */ `precision highp sampler2DShadow;
        varying vec2 vUv; uniform highp sampler2D tProf; uniform sampler2DShadow tSombra; uniform mat4 uInvVP, uSombraM; uniform vec3 uCam, uColor, uSol, uEjeX, uEjeY; uniform float uFuerza, uTiempo, uDist;
        void main(){
          float z = texture2D(tProf, vUv).r;
          vec4 h = uInvVP * vec4(vec3(vUv, z) * 2. - 1., 1.); vec3 P = h.xyz / h.w, d = P - uCam; float L = length(d); d /= L;
          // solo el aire de la ciudad: de y = −1 a y = 12
          float ta = (12. - uCam.y) / d.y, tb = (-1. - uCam.y) / d.y, t0 = max(min(ta, tb), 1.), t1 = min(max(ta, tb), min(L, 95.));
          vec3 s = vec3(0.);
          if (t1 > t0) {
            ivec2 q = ivec2(gl_FragCoord.xy) & 3; int bx = q.x ^ q.y, by = q.y;
            float bay = (float(((bx & 1) << 3) | ((by & 1) << 2) | (bx & 2) | ((by & 2) >> 1)) + .5) / 16.;
            const int N = ${pasos}; float dt = (t1 - t0) / float(N), a = 0.;
            for (int i = 0; i < N; i++) {
              float t = t0 + (float(i) + bay) * dt; vec3 p = uCam + d * t;
              vec4 c = uSombraM * vec4(p, 1.); vec3 u = c.xyz / c.w; u.z -= .15 / ${RANGO_SOMBRA}.;
              vec2 m = abs(u.xy - .5) * 2.; float dentro = 1. - smoothstep(.82, 1., max(m.x, m.y));
              float luz = mix(.4, texture(tSombra, u), dentro);
              // el sol entra en haces paralelos (como entre nubes o ventanales): el dibujo vive en el plano perpendicular a la luz
              vec2 k = vec2(dot(p, uEjeX), dot(p, uEjeY));
              float f = sin(k.y * 1.55 + 1.7 * sin(k.x * .23 + uTiempo * .021)) * .6 + sin(k.x * .83 + 1.3 * sin(k.y * .61 - uTiempo * .017) + 2.) * .4;
              float humo = .10 + 1.25 * smoothstep(.12, .85, f);
              float r = length(p.xz);
              a += luz * luz * exp(-max(p.y, 0.) * .17) * humo * (1. - smoothstep(34., 44., r)) * exp(-max(t - uDist, 0.) * .03) * mix(.22, 1., smoothstep(uDist * .75, uDist * 1.15, t)) * dt   // el aire se nota detrás del sujeto, no encima: sus colores contables quedan intactos
              ;
            }
            float mu = dot(d, uSol), g = .62, fase = (1. - g * g) / pow(1. + g * g - 2. * g * mu, 1.5);
            s = uColor * a * (.10 + .90 * fase * .6) * uFuerza;
          }
          gl_FragColor = vec4(s, 1.);
        }`,
    })
    this.malla = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.malla.frustumCulled = false; this.esc.add(this.malla)
  }
  override setDepthTexture(t: THREE.Texture) { this.mat.uniforms.tProf.value = t }
  override setSize(w: number, h: number) { this.rt.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)); this.uniforms.get('uTx')!.value.set(1 / this.rt.width, 1 / this.rt.height) }
  override update(gl: THREE.WebGLRenderer) {
    const u = this.mat.uniforms, luz = refSol.luz, mapa = luz?.shadow.map?.depthTexture ?? null, c = this.camara as THREE.PerspectiveCamera
    u.tSombra.value = mapa; u.uFuerza.value = mapa ? amb.vol * 0.0115 : 0
    if (luz) { u.uSombraM.value.copy(luz.shadow.matrix); u.uColor.value.copy(luz.color).lerp(BLANCO, 0.55).multiplyScalar(luz.intensity) }
    u.uEjeX.value.set(0, 1, 0).cross(amb.dirSol).normalize(); u.uEjeY.value.copy(amb.dirSol).cross(u.uEjeX.value)
    u.uInvVP.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); u.uCam.value.setFromMatrixPosition(c.matrixWorld)
    u.uDist.value = u.uCam.value.distanceTo(enfoque.punto)
    gl.setRenderTarget(this.rt); gl.render(this.esc, this.camQ)
  }
  override dispose() { super.dispose(); this.rt.dispose(); this.mat.dispose(); this.malla.geometry.dispose() }
}
