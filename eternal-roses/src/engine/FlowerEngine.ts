import { Color, Group, Scene, Vector2, Vector3, Vector4, WebGLRenderer } from 'three';
import { cinematicAt, sceneAt, spinTime, type CinematicState, type SceneId } from '../animation/Timeline';
import type { BouquetConfig } from '../config/bouquetConfig';
import { schema, validateConfig, type Affects, type ConfigKey } from '../config/schema';
import type { SceneUniforms } from '../materials/BotanicalMaterial';
import { METALS, RIBBON_FINISHES, WEAVES, WRAPPER_FINISHES, type Finish } from '../materials/finishes';
import { KIND } from '../shaders';
import { hexToLinear, jitterLinear, mixHex, type RGB } from '../utils/color';
import { clamp, lerp } from '../utils/math';
import { Rng } from '../utils/rng';
import { BotanicalPart, type InstanceColors, type RenderStyle } from './BotanicalPart';
import { layoutBouquet, type BouquetLayout, type Placement } from './BouquetGenerator';
import { CameraRig, type FrameRegion } from './CameraRig';
import { buildFillerFloret, buildRoseLeaf, buildTulipLeaf } from './LeafGenerator';
import { ParticleSystem } from './ParticleSystem';
import { meshPatches, patchBound, type BotanicalGeometry } from './PatchMesher';
import { PostPipeline } from './PostPipeline';
import { detectTier, FrameGovernor, lowerTier, QUALITY, type QualitySettings, type QualityTier } from './QualityManager';
import { buildRibbon } from './RibbonGenerator';
import { getSpecies } from './species';
import { buildStem } from './StemGenerator';
import { StudioLights } from './StudioLights';
import type { SurfacePatch } from './SurfacePatch';
import { buildWrapper, skirtRadius } from './WrapperGenerator';

export interface EngineOptions {
  canvas: HTMLCanvasElement;
  config?: Partial<BouquetConfig>;
  /** Fuerza un nivel y desactiva el ajuste automático. */
  quality?: QualityTier;
  /** Conserva el último cuadro para poder leerlo (sólo pruebas). */
  preserveDrawingBuffer?: boolean;
}

export interface EngineEvents {
  frame: (engine: FlowerEngine) => void;
  scene: (id: SceneId) => void;
  finished: () => void;
  quality: (tier: QualityTier) => void;
  contextlost: () => void;
  rebuilt: () => void;
}

const REBUILD_ORDER: Affects[] = ['quality', 'flowers', 'layout', 'wrapper', 'ribbon', 'colors'];

/**
 * Motor del ramo. No conoce la interfaz: recibe un lienzo y una configuración,
 * y expone reproducción, encuadre, selección y captura.
 *
 * ```ts
 * const engine = new FlowerEngine({ canvas, config: { flowerCount: 12 } });
 * engine.start();
 * engine.setConfig({ primaryColor: '#FFFFFF' });
 * ```
 */
export class FlowerEngine {
  readonly renderer: WebGLRenderer;
  readonly rig = new CameraRig();
  config: BouquetConfig;
  layout!: BouquetLayout;
  state: CinematicState = cinematicAt(0);
  /** Segundos de secuencia (ya multiplicados por la velocidad). */
  time = 0;
  playing = false;
  /** Energía musical 0..1: hace latir los destellos. */
  pulse = 0;

  private readonly scene = new Scene();
  private readonly lights = new StudioLights();
  private readonly post: PostPipeline;
  private readonly particles: ParticleSystem;
  private readonly parts: Record<'flowers' | 'leaves' | 'stems' | 'filler' | 'wrapper' | 'ribbon' | 'drift', BotanicalPart>;
  private readonly shared: SceneUniforms;
  private readonly governor = new FrameGovernor();
  private readonly listeners: { [K in keyof EngineEvents]: Set<EngineEvents[K]> } = {
    frame: new Set(), scene: new Set(), finished: new Set(), quality: new Set(), contextlost: new Set(), rebuilt: new Set(),
  };
  private readonly dirty = new Set<Affects>();
  private quality: QualitySettings;
  private readonly fixedTier: boolean;
  private flowerGeos: BotanicalGeometry[] = [];
  private spin = 0;
  /** Bucle continuo y cuadro suelto: pueden coexistir sin estorbarse. */
  private raf = 0;
  private once = 0;
  /** Cuadros pendientes de dibujar mientras está en pausa. */
  private stale = 2;
  private last = 0;
  private cssWidth = 1;
  private cssHeight = 1;
  private capturing = false;
  private currentScene: SceneId = 'void';
  private ended = false;
  private disposed = false;
  private readonly onVisibility = (): void => {
    if (document.hidden) this.halt();
    else if (this.running) this.resume();
  };
  private running = false;

  constructor(opt: EngineOptions) {
    this.config = validateConfig(opt.config ?? {}).config;
    this.renderer = new WebGLRenderer({
      canvas: opt.canvas,
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: opt.preserveDrawingBuffer ?? false,
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.autoClear = true;
    this.renderer.info.autoReset = false;
    this.fixedTier = !!opt.quality;
    this.quality = { ...QUALITY[opt.quality ?? this.wantedTier()] };

    this.shared = {
      uTime: { value: 0 },
      uSway: { value: 0.012 },
      uDome: { value: new Vector4(0, 0, 0, 2.5) },
      uPattern: { value: 0 },
      uMetalMode: { value: 0 },
      uMetalColor: { value: new Color() },
      uGemSize: { value: 0.03 },
      uPixelScale: { value: 1000 },
      uSparkle: { value: 0.8 },
      uPulse: { value: 0 },
      ...this.lights.uniforms,
    };
    const flags = this.flags();
    const part = (kind: (typeof KIND)[keyof typeof KIND], instanced: boolean, order = 0): BotanicalPart =>
      new BotanicalPart(kind, this.shared, { ...flags, instanced }, order);
    this.parts = {
      flowers: part(KIND.FLOWER, true),
      leaves: part(KIND.FOLIAGE, true),
      stems: part(KIND.STEM, false),
      filler: part(KIND.FILLER, true),
      wrapper: part(KIND.WRAPPER, false, 2),
      ribbon: part(KIND.RIBBON, false, 3),
      drift: part(KIND.DRIFT, true, 4),
    };
    const { flowers, leaves, stems, filler, wrapper, ribbon, drift } = this.parts;
    this.bouquet.add(flowers.group, leaves.group, stems.group, filler.group, wrapper.group, ribbon.group);
    this.scene.add(this.bouquet, drift.group);
    this.particles = new ParticleSystem(
      { uTime: this.shared.uTime, uPixelScale: this.shared.uPixelScale, uPulse: this.shared.uPulse },
      this.renderer.capabilities.maxTextureSize ? this.maxPointSize() : 64,
    );
    this.scene.add(this.particles.group);
    this.post = new PostPipeline(this.renderer, this.scene, this.rig.camera);

    for (const a of REBUILD_ORDER) this.dirty.add(a);
    opt.canvas.addEventListener('webglcontextlost', this.onLost);
    opt.canvas.addEventListener('webglcontextrestored', this.onRestored);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.onVisibility);
  }

  private readonly bouquet = new Group();
  private readonly onLost = (e: Event): void => {
    e.preventDefault();
    this.halt();
    this.emit('contextlost');
  };
  private readonly onRestored = (): void => {
    if (this.running) this.resume();
    else this.requestFrame();
  };

  private maxPointSize(): number {
    const gl = this.renderer.getContext();
    const range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array;
    return range[1] ?? 64;
  }

  // ───────────────────────── eventos ─────────────────────────

  on<K extends keyof EngineEvents>(event: K, fn: EngineEvents[K]): () => void {
    this.listeners[event].add(fn);
    return () => this.listeners[event].delete(fn);
  }

  private emit<K extends keyof EngineEvents>(event: K, ...args: Parameters<EngineEvents[K]>): void {
    for (const fn of this.listeners[event]) (fn as (...a: Parameters<EngineEvents[K]>) => void)(...args);
  }

  // ───────────────────────── configuración ─────────────────────────

  /** Aplica cambios parciales. Sólo se rehace lo que el esquema indica. */
  setConfig(patch: Partial<BouquetConfig>): void {
    const next = validateConfig(patch, this.config).config;
    for (const key of Object.keys(patch) as ConfigKey[]) {
      if (!Object.hasOwn(schema, key)) continue;
      if (JSON.stringify(next[key]) !== JSON.stringify(this.config[key])) this.dirty.add(schema[key].affects);
    }
    this.config = next;
    if (this.dirty.has('quality') && !this.fixedTier) this.setTier(this.wantedTier());
    this.requestFrame();
  }

  private wantedTier(): QualityTier {
    return this.config.quality === 'auto' ? detectTier() : (this.config.quality as QualityTier);
  }

  get tier(): QualityTier {
    return this.quality.tier;
  }

  private setTier(tier: QualityTier): void {
    if (tier === this.quality.tier) return;
    this.quality = { ...QUALITY[tier] };
    this.governor.reset();
    this.dirty.add('flowers');
    this.emit('quality', tier);
  }

  private flags(): { softShadow: boolean; coverage: boolean } {
    return { softShadow: this.quality.softShadow, coverage: this.quality.samples > 0 };
  }

  // ───────────────────────── construcción ─────────────────────────

  private get usesGems(): boolean {
    const c = this.config;
    return c.renderMode === 'stardust' || (c.renderMode === 'diamond' && c.diamondStyle === 'gems');
  }

  /** Paso entre gemas en unidades del mundo. */
  private get gemStep(): number {
    // Los ramos enormes usan gemas algo mayores para contener el total.
    const crowd = Math.max(1, Math.sqrt(this.config.flowerCount / 30));
    return (this.quality.gemSpacing * Math.min(crowd, 1.6)) / this.config.gemDensity;
  }

  private rebuild(): void {
    const d = this.dirty;
    if (d.has('flowers')) d.add('layout');
    if (d.has('layout')) {
      d.add('wrapper');
      d.add('ribbon');
      d.add('colors');
    }
    const heavy = d.has('flowers') || d.has('layout') || d.has('wrapper') || d.has('ribbon');
    if (d.has('flowers') || d.has('quality')) {
      for (const [name, p] of Object.entries(this.parts)) {
        p.setFlags({ ...this.flags(), instanced: name === 'flowers' || name === 'leaves' || name === 'filler' || name === 'drift' });
      }
      this.lights.setShadowSize(this.quality.shadowSize);
      this.post.configure(this.quality.samples, this.quality.bloomScale);
    }
    if (d.has('flowers')) this.buildFlowers();
    if (d.has('layout')) this.buildLayout();
    if (d.has('wrapper')) this.buildWrapper();
    if (d.has('ribbon')) this.buildRibbon();
    if (d.has('colors') && !d.has('layout')) this.parts.flowers.setColors(this.flowerColors());
    if (d.has('colors') && !d.has('layout')) this.parts.drift.setColors(this.driftColors());
    this.applyUniforms();
    d.clear();
    if (heavy) this.emit('rebuilt');
  }

  private mesh(patches: SurfacePatch[], worldScale: number, bakeAO: boolean, quant?: number, phase?: (i: number) => number): BotanicalGeometry {
    return meshPatches(patches, {
      gemSpacing: this.gemStep / worldScale,
      bakeAO,
      quant,
      phase,
      seed: this.config.seed,
    });
  }

  private buildFlowers(): void {
    const c = this.config;
    const species = getSpecies(c.flowerType);
    const q = this.quality;
    const rng = new Rng(c.seed ^ 0x51ab);
    const count = Math.min(q.variants, c.flowerCount);
    const petals = clamp(c.petalsPerFlower, species.petalRange[0], species.petalRange[1]);
    const sets = Array.from({ length: count }, (_, i) => species.build({ petals, nu: q.nu, nv: q.nv, rng: rng.fork(i) }));
    // Todas las variantes comparten cuantización porque comparten material.
    const quant = Math.max(...sets.map(patchBound));
    this.parts.flowers.setInstances([], [], this.flowerColors(), false);
    this.flowerGeos.forEach((g) => g.dispose());
    this.flowerGeos = sets.map((s) => this.mesh(s, 0.5 * c.flowerSize, true, quant));
    this.shared.uPattern.value = species.pattern;
  }

  private buildLayout(): void {
    const c = this.config;
    const species = getSpecies(c.flowerType);
    // Más flores que variantes generadas (al subir la cantidad): se completan.
    if (this.flowerGeos.length < Math.min(this.quality.variants, c.flowerCount)) this.buildFlowers();
    const leafVariants = 3;
    const l = layoutBouquet(c, species, this.flowerGeos.length, leafVariants);
    this.layout = l;
    this.parts.flowers.setInstances(this.flowerGeos, l.flowers, this.flowerColors(), false);

    const rng = new Rng(c.seed ^ 0x1eaf);
    const leafSets = Array.from({ length: leafVariants }, () => [
      species.leaf === 'tulip' ? buildTulipLeaf(rng, this.quality.nv) : buildRoseLeaf(rng, this.quality.nv),
    ]);
    const leafQuant = Math.max(...leafSets.map(patchBound));
    const leafScale = l.leaves.length ? l.leaves.reduce((s, p) => s + p.scale, 0) / l.leaves.length : 1;
    this.parts.leaves.setInstances(leafSets.map((s) => this.mesh(s, leafScale, false, leafQuant)), l.leaves, this.solidColors(l.leaves), true);

    const stemPatches: SurfacePatch[] = [];
    const phases: number[] = [];
    for (const s of [...l.stems, ...l.floretStems]) {
      const detail = s.radius < 0.012 ? 6 : 14;
      for (const p of buildStem(s, rng, detail)) {
        stemPatches.push(p);
        phases.push(s.phase);
      }
    }
    this.parts.stems.setSolid(this.mesh(stemPatches, 1, false, undefined, (i) => phases[i]!));
    this.parts.stems.uniforms.uColorC.value.setRGB(0.026 * Math.sqrt(c.flowerSize), 0, 0);

    const floret = buildFillerFloret(rng);
    this.parts.filler.setInstances(l.florets.length ? [this.mesh(floret, 0.09, false)] : [], l.florets, this.solidColors(l.florets), true);

    this.buildDrift();
    this.shared.uDome.value.set(0, l.dome.y, 0, l.dome.radius);
    this.rig.bounds = l.bounds;
    const mid = (l.bounds.top + l.bounds.bottom) / 2;
    this.lights.setBounds(mid, Math.hypot(l.bounds.top - mid, l.bounds.radius) * 1.06);
    this.particles.setLayout(l, c.seed);
  }

  private buildDrift(): void {
    const c = this.config;
    const rng = new Rng(c.seed ^ 0xd21f);
    // Los pétalos sueltos son pétalos exteriores de una flor del propio ramo.
    const species = getSpecies(c.flowerType);
    const sample = species.build({ petals: species.petalRange[0], nu: 7, nv: 8, rng: rng.fork(1) });
    const outer = sample.filter((p) => p.part === 0).slice(-3);
    const sets = outer.map((p) => [recenter(p)]);
    const quant = Math.max(...sets.map(patchBound));
    const count = Math.round(70 * Math.min(1, this.quality.particles + 0.25));
    const places: Placement[] = Array.from({ length: count }, (_, i) => ({
      pos: [rng.next(), rng.next(), rng.next()],
      quat: [0, 0, 0, 1],
      scale: rng.range(0.15, 0.3) * Math.sqrt(c.flowerSize),
      variant: i % sets.length,
      phase: rng.next(),
      order: rng.next(),
    }));
    this.driftPlaces = places;
    this.parts.drift.setInstances(sets.map((s) => this.mesh(s, 0.24, false, quant)), places, this.driftColors(), true);
    const { top, bottom, radius } = this.layout.bounds;
    const h = top - bottom;
    this.parts.drift.uniforms.uDriftBox.value.set(radius * 1.12, radius * 2.5, h * 1.75, bottom - h * 0.35);
  }
  private driftPlaces: Placement[] = [];

  private buildWrapper(): void {
    const c = this.config;
    const l = this.layout;
    const fine = this.quality.nv >= 17 ? 1 : 0.7;
    this.parts.wrapper.setSolid(
      this.mesh(
        buildWrapper({
          seed: c.seed,
          neck: l.neck,
          height: l.wrapper.height,
          angle: l.wrapper.angle,
          layers: c.wrapperLayers,
          skirt: l.wrapper.skirt,
          nu: Math.round(150 * fine) | 1,
          nv: Math.round(40 * fine),
        }),
        1,
        false,
      ),
    );
  }

  private buildRibbon(): void {
    const c = this.config;
    const fine = this.quality.nv >= 17 ? 1 : 0.7;
    this.parts.ribbon.setSolid(
      this.mesh(
        buildRibbon({
          seed: c.seed,
          neck: this.layout.neck,
          size: c.ribbonSize,
          drape: (depth) => (c.showWrapper ? skirtRadius(this.layout.neck, depth / this.layout.wrapper.skirt) : this.layout.neck),
          nu: 13,
          nv: Math.round(56 * fine),
        }),
        1,
        false,
      ),
    );
    this.layout.bounds.bottom = -Math.max(l0(this.layout), c.showRibbon ? 1.4 * c.ribbonSize : 0);
  }

  // ───────────────────────── color ─────────────────────────

  private flowerColors(): InstanceColors {
    const c = this.config;
    const n = c.flowerCount;
    const a = new Float32Array(n * 4);
    const b = new Float32Array(n * 4);
    const e = new Float32Array(n * 4);
    const rng = new Rng(c.seed ^ 0xc010);
    for (let i = 0; i < n; i++) {
      const own = c.flowerColors[String(i)];
      const f = this.layout?.flowers[i];
      const hue = rng.spread(0.17) * c.colorVariation;
      const light = rng.spread(0.42) * c.colorVariation;
      const tone = (hex: string): RGB => jitterLinear(hexToLinear(hex), hue, light);
      // Una flor con color propio deriva su profundidad y su canto de él.
      a.set([...tone(own ?? c.primaryColor), f?.phase ?? 0], i * 4);
      b.set([...tone(own ? mixHex(own, '#120006', 0.45) : c.secondaryColor), f?.openOffset ?? 0], i * 4);
      e.set([...tone(own ? mixHex(own, '#FFFFFF', 0.5) : c.petalEdgeColor), f?.order ?? 0], i * 4);
    }
    return { a, b, c: e };
  }

  private driftColors(): InstanceColors {
    const c = this.config;
    const n = this.driftPlaces.length;
    const fill = (hex: string, w: (p: Placement) => number): Float32Array => {
      const rgb = hexToLinear(hex);
      const out = new Float32Array(n * 4);
      this.driftPlaces.forEach((p, i) => out.set([...jitterLinear(rgb, 0, (p.phase - 0.5) * 0.3), w(p)], i * 4));
      return out;
    };
    return { a: fill(c.primaryColor, (p) => p.phase), b: fill(c.secondaryColor, () => 0), c: fill(c.petalEdgeColor, (p) => p.order) };
  }

  /** Follaje: el color real llega por uniformes; aquí sólo fase y turno. */
  private solidColors(places: Placement[]): InstanceColors {
    const a = new Float32Array(places.length * 4).fill(1);
    const b = new Float32Array(places.length * 4).fill(1);
    const c = new Float32Array(places.length * 4).fill(1);
    places.forEach((p, i) => {
      a[i * 4 + 3] = p.phase;
      b[i * 4 + 3] = 0;
      c[i * 4 + 3] = p.order;
    });
    return { a, b, c };
  }

  private applyUniforms(): void {
    const c = this.config;
    const s = this.shared;
    const set = (target: { value: Color }, hex: string, k = 1): void => {
      const [r, g, b] = hexToLinear(hex);
      target.value.setRGB(r * k, g * k, b * k);
    };
    const mosaic = c.renderMode === 'diamond' && c.diamondStyle === 'mosaic';
    const style: RenderStyle = c.renderMode === 'stardust' ? 'stardust' : this.usesGems ? 'gems' : 'surface';
    for (const p of Object.values(this.parts)) p.setStyle(style);
    this.post.setMosaic(mosaic, this.quality.samples, this.quality.bloomScale);

    s.uMetalMode.value = c.renderMode === 'sculpture' ? 1 : 0;
    if (c.sculptureMetal === 'tinted') set(s.uMetalColor, mixHex(c.primaryColor, '#FFFFFF', 0.25));
    else set(s.uMetalColor, METALS[c.sculptureMetal]!.color);
    s.uGemSize.value = this.gemStep;
    s.uSparkle.value = c.sparkle * (c.showGlints ? 1 : 0.35);

    const li = c.lightIntensity;
    set(this.lights.uniforms.uKeyColor, c.lightColor, 0.92 * li);
    set(this.lights.uniforms.uRimColor, c.rimColor, 0.85 * li);
    set(this.lights.uniforms.uFillColor, mixHex(c.lightColor, '#AFC4E8', 0.55), 0.24 * li);

    const { flowers, leaves, stems, filler, wrapper, ribbon, drift } = this.parts;
    for (const p of [flowers, leaves, drift]) {
      set(p.uniforms.uColorA, c.leafColor);
      set(p.uniforms.uColorB, mixHex(c.leafColor, '#050B06', 0.45));
    }
    // Las hojas toman el color del uniforme multiplicado por la instancia blanca.
    this.tint(leaves, c.leafColor, mixHex(c.leafColor, '#050B06', 0.45));
    this.tint(filler, c.fillerColor, mixHex(c.fillerColor, '#6B7A3C', 0.35));
    set(stems.uniforms.uColorA, c.stemColor, 1.35);
    set(stems.uniforms.uColorB, mixHex(c.stemColor, '#050B06', 0.35));

    set(wrapper.uniforms.uColorA, c.wrapperColor);
    set(wrapper.uniforms.uTrimColor, c.wrapperTrimColor);
    const paper = WRAPPER_FINISHES[c.wrapperMaterial]!;
    setFinish(wrapper, paper.cloth);
    wrapper.uniforms.uTrim.value = c.wrapperTrim;
    wrapper.uniforms.uWeave.value = WEAVES[c.wrapperTexture]!.value;
    const veil = c.wrapperMaterial === 'organza' ? 0.42 : 0;
    wrapper.uniforms.uAlpha.value = 1 - Math.min(0.9, c.wrapperTransparency + veil * (1 - c.wrapperTransparency));
    wrapper.uniforms.uOpen.value = lerp(0.15, 1, c.wrapperOpenness);
    wrapper.group.visible = c.showWrapper;

    set(ribbon.uniforms.uColorA, c.ribbonColor);
    setFinish(ribbon, RIBBON_FINISHES[c.ribbonMaterial]!.cloth);
    ribbon.group.visible = c.showRibbon;
    drift.group.visible = c.showFloatingPetals;

    const f = this.post.final.uniforms;
    set(f.uBgA as { value: Color }, c.backgroundColor);
    set(f.uBgB as { value: Color }, c.backgroundGlow);
    f.uBgGradient!.value = c.backgroundGradient;
    set(f.uLightTint as { value: Color }, mixHex(c.lightColor, c.rimColor, 0.6));

    const m = this.particles.motes.uniforms;
    m.uSize!.value = c.particleSize;
    set(m.uColor as { value: Color }, c.particleColor);
    set(this.particles.hearts.uniforms.uColor as { value: Color }, mixHex(c.particleColor, c.primaryColor, 0.4), 1.5);
    set(this.particles.stars.uniforms.uColor as { value: Color }, mixHex(c.particleColor, '#FFFFFF', 0.7), 0.9);
    set(this.particles.constellations.uniforms.uColor as { value: Color }, mixHex(c.particleColor, '#FFFFFF', 0.4), 1.6);
    this.particles.show({ motes: c.showParticles, hearts: c.showHearts, stars: c.showStars, constellations: c.showConstellations });
  }

  private tint(part: BotanicalPart, a: string, b: string): void {
    const n = part === this.parts.leaves ? this.layout.leaves : this.layout.florets;
    const base = this.solidColors(n);
    const ca = hexToLinear(a);
    const cb = hexToLinear(b);
    for (let i = 0; i < n.length; i++) {
      for (let k = 0; k < 3; k++) {
        (base.a as Float32Array)[i * 4 + k] = ca[k]!;
        (base.b as Float32Array)[i * 4 + k] = cb[k]!;
      }
    }
    part.setColors(base);
  }

  // ───────────────────────── reproducción ─────────────────────────

  get duration(): number {
    return this.config.animationDuration;
  }

  /** Avance de la secuencia, 0..1 (1 = exhibición continua). */
  get progress(): number {
    return clamp(this.time / this.duration, 0, 1);
  }

  /** Segundos transcurridos desde que empezó la dedicatoria. */
  get wordsTime(): number {
    return Math.max(0, this.time - 0.9 * this.duration);
  }

  start(): void {
    this.running = true;
    this.playing = true;
    this.resume();
  }

  play(): void {
    this.playing = true;
    if (!this.running) this.start();
  }

  pause(): void {
    this.playing = false;
  }

  /** Detiene el bucle por completo (otra vista ocupa la pantalla). */
  stop(): void {
    this.playing = false;
    this.running = false;
    this.halt();
  }

  restart(): void {
    this.seek(0);
    this.rig.resetUser();
    this.play();
  }

  /** Salta a un instante de la secuencia en segundos. */
  seek(seconds: number): void {
    this.time = Math.max(0, seconds);
    this.spin = this.config.rotationSpeed * spinTime(this.time, this.duration);
    this.ended = this.time >= this.duration;
    this.requestFrame();
  }

  private resume(): void {
    if (this.raf || this.disposed || document.hidden) return;
    this.last = 0;
    this.governor.reset();
    const loop = (now: number): void => {
      this.raf = requestAnimationFrame(loop);
      const dt = this.last ? now - this.last : 16;
      this.last = now;
      if (this.capturing) return;
      // En pausa sólo se dibuja si algo cambió: la batería lo agradece.
      if (!this.playing && !this.stale && !this.rig.moving) return;
      this.stale = Math.max(0, this.stale - 1);
      this.advance(Math.min(dt, 100) / 1000);
      this.render();
      if (!this.fixedTier && this.config.quality === 'auto') this.govern(dt);
    };
    this.raf = requestAnimationFrame(loop);
  }

  private halt(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** Dibuja una vez aunque el bucle esté detenido. */
  private requestFrame(): void {
    this.stale = 2;
    if (this.raf || this.once || this.disposed || this.capturing || typeof requestAnimationFrame === 'undefined') return;
    this.once = requestAnimationFrame(() => {
      this.once = 0;
      if (!this.raf && !this.capturing) this.render();
    });
  }

  private govern(ms: number): void {
    const act = this.governor.sample(ms);
    if (act === 'resize') this.applySize();
    else if (act === 'downgrade') {
      const next = lowerTier(this.quality.tier);
      if (next) this.setTier(next);
    }
  }

  /** Avanza el reloj. Se usa también al exportar video, cuadro por cuadro. */
  advance(dt: number): void {
    const step = this.playing ? dt * this.config.animationSpeed : 0;
    const before = spinTime(this.time, this.duration);
    this.time += step;
    this.spin += this.config.rotationSpeed * (spinTime(this.time, this.duration) - before);
    this.frameDt = dt;
    if (!this.ended && this.time >= this.duration) {
      this.ended = true;
      this.emit('finished');
    }
    const id = sceneAt(this.progress);
    if (id !== this.currentScene) {
      this.currentScene = id;
      this.emit('scene', id);
    }
  }
  private frameDt = 0;

  // ───────────────────────── render ─────────────────────────

  resize(cssWidth: number, cssHeight: number): void {
    this.cssWidth = Math.max(1, cssWidth);
    this.cssHeight = Math.max(1, cssHeight);
    this.applySize();
    this.requestFrame();
  }

  setRegion(region: FrameRegion): void {
    this.rig.region = region;
  }

  private applySize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, this.quality.maxPixelRatio) * this.governor.scale;
    this.setPixelSize(Math.round(this.cssWidth * dpr), Math.round(this.cssHeight * dpr));
  }

  private setPixelSize(w: number, h: number): void {
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.post.setSize(w, h);
  }

  render(transparent = false): void {
    if (this.disposed) return;
    if (this.dirty.size) this.rebuild();
    const c = this.config;
    const size = this.renderer.getSize(this.tmpSize);
    const aspect = size.x / size.y;
    const s = (this.state = cinematicAt(this.progress));
    const u = this.shared;
    u.uTime.value = this.time;
    u.uPulse.value = this.pulse;
    u.uPixelScale.value = this.rig.pixelScale(size.y);

    this.rig.update(this.frameDt, this.time, aspect, s, { angle: c.cameraAngle, elevation: c.cameraElevation, zoom: c.zoom });
    this.frameDt = 0;
    this.lights.aim(this.rig.azimuth, this.time, this.rig.camera.matrixWorldInverse);

    this.bouquet.rotation.y =
      c.rotationMode === 'turn' ? turnAngle(this.spin) : c.rotationMode === 'sway' ? 0.62 * Math.sin(this.spin * 2.4) : 0;
    this.bouquet.updateMatrixWorld(true);

    const { flowers, leaves, stems, filler, wrapper, ribbon, drift } = this.parts;
    const grow = (p: BotanicalPart, g: number): void => {
      p.uniforms.uGrow.value = g;
    };
    grow(stems, s.stems);
    grow(leaves, s.leaves);
    grow(filler, s.leaves * s.flowers);
    grow(flowers, s.flowers);
    grow(wrapper, s.wrapper);
    grow(ribbon, s.ribbon);
    grow(drift, s.drift);
    flowers.uniforms.uOpen.value = c.openness;
    flowers.uniforms.uBloom.value = s.bloom;
    wrapper.uniforms.uBloom.value = s.unfold;
    drift.uniforms.uSwirl.value = s.swirl;
    wrapper.group.visible = c.showWrapper && s.wrapper > 0;
    ribbon.group.visible = c.showRibbon && s.ribbon > 0;
    drift.group.visible = c.showFloatingPetals && s.drift > 0;

    const m = this.particles.motes.uniforms;
    m.uConverge!.value = s.converge;
    m.uAmount!.value = c.particleCount * this.quality.particles * s.motes;
    m.uBouquet!.value = this.bouquet.matrixWorld;
    for (const f of [this.particles.hearts, this.particles.constellations]) f.uniforms.uShow!.value = s.figures;
    this.particles.stars.uniforms.uShow!.value = s.motes;
    this.particles.face(this.rig.azimuth);

    const f = this.post.final.uniforms;
    f.uTime!.value = this.time;
    f.uAspect!.value = aspect;
    (f.uFocus!.value as Vector2).set(this.rig.focus.x, this.rig.focus.y);
    f.uRays!.value = c.lightRays * s.rays;
    f.uBgGradient!.value = c.backgroundGradient * s.rays;
    f.uFade!.value = s.fade;
    f.uTransparent!.value = transparent ? 1 : 0;
    const g = this.post.mosaic.uniforms;
    // Celdas cuadradas: ~150 a lo alto del ramo, sea cual sea el encuadre.
    const cells = Math.round(clamp(168 * c.gemDensity, 80, size.y / 3));
    (g.uGrid!.value as Vector2).set(Math.round(cells * aspect), cells);
    (g.uNearFar!.value as Vector2).set(this.rig.camera.near, this.rig.camera.far);
    g.uTime!.value = this.time;

    this.renderer.info.reset();
    if (!transparent || this.capturing) {
      this.particles.group.visible = false;
      drift.group.visible = false;
      for (const p of Object.values(this.parts)) p.shadowPass(true);
      this.lights.renderShadow(this.renderer, this.scene, this.quality.shadowEvery, this.capturing);
      for (const p of Object.values(this.parts)) p.shadowPass(false);
      this.particles.group.visible = true;
      drift.group.visible = c.showFloatingPetals && s.drift > 0;
    }
    this.post.render(c.bloomIntensity * (1 + 0.5 * this.pulse));
    this.emit('frame', this);
  }
  private readonly tmpSize = new Vector2();

  /**
   * Render fuera de pantalla a un tamaño exacto. `draw` recibe el lienzo WebGL
   * recién dibujado (debe copiarlo de inmediato). Restaura todo al terminar.
   */
  async capture(
    opt: { width: number; height: number; transparent?: boolean; region?: FrameRegion },
    draw: (canvas: HTMLCanvasElement, render: () => void) => void | Promise<void>,
  ): Promise<void> {
    this.capturing = true;
    const region = this.rig.region;
    try {
      if (opt.region) this.rig.region = opt.region;
      this.setPixelSize(opt.width, opt.height);
      const render = (): void => this.render(opt.transparent ?? false);
      render();
      await draw(this.renderer.domElement, render);
    } finally {
      this.rig.region = region;
      this.capturing = false;
      this.applySize();
      this.requestFrame();
    }
  }

  /** Lado máximo de imagen que admite la GPU. */
  get maxSize(): number {
    const gl = this.renderer.getContext();
    return Math.min(this.renderer.capabilities.maxTextureSize, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number);
  }

  /** Flor bajo el puntero (coordenadas 0..1 desde arriba a la izquierda), o -1. */
  pick(x: number, y: number): number {
    if (!this.layout) return -1;
    const cam = this.rig.camera;
    const dir = new Vector3(x * 2 - 1, 1 - y * 2, 0.5).applyMatrix4(cam.projectionMatrixInverse).applyMatrix4(cam.matrixWorld).sub(cam.position).normalize();
    const c = new Vector3();
    let best = -1;
    let near = Infinity;
    this.layout.flowers.forEach((f, i) => {
      c.set(...f.center).applyMatrix4(this.bouquet.matrixWorld).sub(cam.position);
      const along = c.dot(dir);
      const miss = c.lengthSq() - along * along;
      const hit = along - Math.sqrt(Math.max(0, f.radius ** 2 - miss));
      if (miss < f.radius ** 2 * 0.9 && hit < near) {
        near = hit;
        best = i;
      }
    });
    return best;
  }

  get stats(): { gems: number; triangles: number; calls: number; tier: QualityTier; scale: number } {
    let gems = 0;
    let triangles = 0;
    for (const p of Object.values(this.parts)) {
      gems += p.gemCount;
      triangles += p.triangles;
    }
    return { gems, triangles, calls: this.renderer.info.render.calls, tier: this.quality.tier, scale: this.governor.scale };
  }

  dispose(): void {
    this.disposed = true;
    this.halt();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onLost);
    document.removeEventListener('visibilitychange', this.onVisibility);
    for (const p of Object.values(this.parts)) p.dispose();
    this.flowerGeos.forEach((g) => g.dispose());
    this.particles.dispose();
    this.lights.dispose();
    this.post.dispose();
    this.renderer.dispose();
  }
}

/** Vuelta completa que se demora en el frente, donde están la V y el moño. */
const turnAngle = (a: number): number => a - 0.62 * Math.sin(a);

const l0 = (l: BouquetLayout): number => l.wrapper.skirt;

function setFinish(part: BotanicalPart, f: Finish): void {
  part.uniforms.uCloth.value.set(f[0], f[1], f[2], f[3]);
}

/** Lleva un pétalo suelto a su propio centro para que voltee sobre sí mismo. */
function recenter(p: SurfacePatch): SurfacePatch {
  const keys = p.keys.map((k) => {
    const c = [0, 0, 0];
    for (let i = 0; i < k.length; i++) c[i % 3]! += k[i]! / (k.length / 3);
    return k.map((x, i) => x - c[i % 3]!);
  }) as SurfacePatch['keys'];
  return { ...p, keys };
}
