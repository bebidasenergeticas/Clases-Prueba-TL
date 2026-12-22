import * as THREE from 'three'

/**
 * Mapa de entorno de estudio fotográfico, sin archivos: paneles de luz emisivos filtrados con PMREM.
 * Se generan dos (día y noche) una sola vez y se mezclan por escalones durante el anochecer.
 */
function estudio(noche: boolean) {
  const s = new THREE.Scene(), g = new THREE.PlaneGeometry(1, 1)
  const panel = (color: string, i: number, w: number, h: number, az: number, el: number, dist = 12) => {
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(i), side: THREE.DoubleSide }))
    const a = az * Math.PI / 180, e = el * Math.PI / 180
    m.position.set(Math.sin(a) * Math.cos(e) * dist, Math.sin(e) * dist, Math.cos(a) * Math.cos(e) * dist)
    m.scale.set(w, h, 1); m.lookAt(0, 0, 0); s.add(m)
  }
  // caja de degradado: techo claro, muros medios, piso que devuelve luz
  const cupula = new THREE.SphereGeometry(20, 32, 24), col = new Float32Array(cupula.attributes.position.count * 3)
  const arriba = new THREE.Color(noche ? '#0C2038' : '#9FC1F0'), medio = new THREE.Color(noche ? '#16304C' : '#7E97B8'), abajo = new THREE.Color(noche ? '#080D17' : '#6B6660')
  const c = new THREE.Color()
  for (let i = 0; i < cupula.attributes.position.count; i++) {
    const y = cupula.attributes.position.getY(i) / 20
    c.copy(medio).lerp(y > 0 ? arriba : abajo, Math.min(1, Math.abs(y) * 1.6)); c.toArray(col, i * 3)
  }
  cupula.setAttribute('color', new THREE.BufferAttribute(col, 3))
  s.add(new THREE.Mesh(cupula, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })))
  // ventanal: paños separados por manguetes, la firma de un estudio real en cromo, laca y vidrio
  const ventanal = (color: string, i: number, ancho: number, alto: number, cols: number, filas: number, az: number, el: number) => {
    const aw = ancho / cols, ah = alto / filas, rad = Math.PI / 180, gradoX = Math.atan2(aw, 12) / rad, gradoY = Math.atan2(ah, 12) / rad
    for (let x = 0; x < cols; x++) for (let y = 0; y < filas; y++) panel(color, i * (0.8 + 0.25 * (y / filas)), aw * 0.88, ah * 0.9, az + (x - (cols - 1) / 2) * gradoX / Math.cos(el * rad), el + (y - (filas - 1) / 2) * gradoY)
  }
  if (!noche) {
    ventanal('#FFF3E0', 10, 11, 9, 3, 3, -58, 36)   // ventanal principal, cálido, del lado del sol
    panel('#EAF3FF', 5, 2.4, 15, 70, 24)            // tira vertical fría
    panel('#FFFFFF', 7, 19, 1.7, 180, 34)           // contraluz horizontal: dibuja cantos metálicos
    panel('#CFE2FF', 3, 1.8, 11, 118, 22)
    panel('#FFFFFF', 2.2, 9, 9, 10, 86)             // difusor cenital
    panel('#0C1016', 1, 5, 17, 32, 8)               // banderas negras: contraste
    panel('#0C1016', 1, 4, 17, -104, 10)
    panel('#0C1016', 1, 3, 17, 150, 6)
  } else {
    ventanal('#93C2FF', 4.2, 10, 6, 3, 2, -60, 44)
    panel('#2A80FF', 4.2, 1.6, 16, 74, 22)
    panel('#C7DBFF', 5, 19, 1.1, 180, 28)
    panel('#FFC27A', 4, 12, 1.2, -122, 5)           // última línea cálida en el horizonte
    panel('#3E7DFF', 2.4, 1.2, 12, 120, 18)
    panel('#04070D', 1, 6, 17, 28, 8)
  }
  return s
}

export class Entorno {
  private dia: THREE.WebGLCubeRenderTarget
  private noche: THREE.WebGLCubeRenderTarget
  private mezcla: THREE.WebGLCubeRenderTarget
  private caja: THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial>
  private cam: THREE.CubeCamera
  private paso = -1
  constructor(private gl: THREE.WebGLRenderer) {
    const p = new THREE.PMREMGenerator(gl)
    const tm = gl.toneMapping; gl.toneMapping = THREE.NoToneMapping
    const genera = (n: boolean) => {
      const s = estudio(n), t = p.fromScene(s, 0.012, 0.1, 60) as unknown as THREE.WebGLCubeRenderTarget
      s.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose() } })
      return t
    }
    this.dia = genera(false); this.noche = genera(true); p.dispose(); gl.toneMapping = tm
    const a = this.dia.texture
    this.mezcla = new THREE.WebGLCubeRenderTarget(this.dia.width, {
      magFilter: a.magFilter, minFilter: a.minFilter, generateMipmaps: false, type: a.type, format: a.format as THREE.PixelFormat, colorSpace: a.colorSpace as THREE.ColorSpace, depthBuffer: false,
    })
    this.mezcla.texture.mapping = a.mapping
    a.mipmaps!.forEach((m) => this.mezcla.texture.mipmaps!.push({ ...(m as object) } as never))
    ;(this.mezcla.texture as unknown as { isPMREMTexture: boolean }).isPMREMTexture = true
    this.caja = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5), new THREE.ShaderMaterial({
      uniforms: { a: { value: a }, b: { value: this.noche.texture }, k: { value: 0 }, lod: { value: 0 } },
      side: THREE.BackSide, blending: THREE.NoBlending, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec3 vD; uniform samplerCube a, b; uniform float k, lod;
        void main(){ vec3 d = normalize(vD); gl_FragColor = vec4(mix(textureLod(a, d, lod).rgb, textureLod(b, d, lod).rgb, k), 1.); }`,
    }))
    this.cam = new THREE.CubeCamera(1, 10, this.mezcla)
  }
  /** Textura para scene.environment. Solo vuelve a mezclar cuando cambia el escalón (1/16). */
  textura(noche: number) {
    const e = Math.round(THREE.MathUtils.clamp(noche, 0, 1) * 16)
    if (e === 0) return this.dia.texture
    if (e === 16) return this.noche.texture
    if (e !== this.paso) {
      this.paso = e
      const m = this.caja.material, cam = this.cam as THREE.CubeCamera & { activeMipmapLevel: number }, n = this.mezcla.texture.mipmaps!.length
      m.uniforms.k.value = e / 16
      const auto = this.gl.autoClear; this.gl.autoClear = false
      for (let l = 0; l < n; l++) {
        const t = this.mezcla.width >> l
        m.uniforms.lod.value = l; cam.activeMipmapLevel = l
        this.mezcla.viewport.set(0, 0, t, t)
        cam.update(this.gl, this.caja as unknown as THREE.Scene)
      }
      this.mezcla.viewport.set(0, 0, this.mezcla.width, this.mezcla.width)
      this.gl.autoClear = auto
    }
    return this.mezcla.texture
  }
  liberar() { this.dia.dispose(); this.noche.dispose(); this.mezcla.dispose(); this.caja.geometry.dispose(); this.caja.material.dispose() }
}
