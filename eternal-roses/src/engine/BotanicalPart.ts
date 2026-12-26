import {
  BufferGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Points,
  type Material,
} from 'three';
import {
  createPartMaterials,
  createPartUniforms,
  type MaterialFlags,
  type PartMaterials,
  type PartUniforms,
  type SceneUniforms,
} from '../materials/BotanicalMaterial';
import type { Kind } from '../shaders';
import type { Placement } from './BouquetGenerator';
import type { BotanicalGeometry } from './PatchMesher';

export type RenderStyle = 'gems' | 'surface' | 'stardust';

export interface InstanceColors {
  a: ArrayLike<number>;
  b: ArrayLike<number>;
  c: ArrayLike<number>;
}

interface Item {
  mesh: Mesh;
  gems: Points | null;
  colorA: InstancedBufferAttribute | null;
  colorB: InstancedBufferAttribute | null;
  colorC: InstancedBufferAttribute | null;
  /** Índice global de cada instancia (para recolorear). */
  ids: number[];
}

/**
 * Una pieza del ramo (todas las flores, todas las hojas, el papel...). Reúne
 * sus superficies y sus gemas, y sabe mostrarse en cada estilo de render.
 */
export class BotanicalPart {
  readonly group = new Group();
  readonly uniforms: PartUniforms = createPartUniforms();
  private materials: PartMaterials;
  private items: Item[] = [];
  private sources: BotanicalGeometry[] = [];
  private style: RenderStyle = 'gems';
  private inShadow = false;
  gemCount = 0;
  triangles = 0;

  constructor(
    private readonly kind: Kind,
    private readonly scene: SceneUniforms,
    private flags: MaterialFlags,
    renderOrder = 0,
  ) {
    this.materials = createPartMaterials(kind, scene, this.uniforms, flags);
    this.group.renderOrder = renderOrder;
  }

  setFlags(flags: MaterialFlags): void {
    if (JSON.stringify(flags) === JSON.stringify(this.flags)) return;
    this.flags = flags;
    this.materials.dispose();
    this.materials = createPartMaterials(this.kind, this.scene, this.uniforms, flags);
    this.applyMaterials();
  }

  /** Pieza única (papel, moño, tallos). */
  setSolid(geo: BotanicalGeometry | null): void {
    this.clear();
    if (!geo) return;
    this.sources = [geo];
    this.uniforms.uQuant.value = geo.quant;
    this.add(geo.mesh, geo.gems, [], null, null, null);
    this.gemCount = geo.gemCount;
    this.triangles = geo.mesh.index!.count / 3;
    this.applyMaterials();
  }

  /** Variantes repetidas por instancias. Toma posesión de `geos` si `own`. */
  setInstances(geos: BotanicalGeometry[], placements: Placement[], colors: InstanceColors, own: boolean): void {
    this.clear();
    if (own) this.sources = geos;
    if (!placements.length || !geos.length) return;
    this.uniforms.uQuant.value = geos[0]!.quant;
    geos.forEach((geo, variant) => {
      const ids: number[] = [];
      placements.forEach((p, i) => {
        if (p.variant % geos.length === variant) ids.push(i);
      });
      if (!ids.length) return;
      const pos = new Float32Array(ids.length * 4);
      const quat = new Float32Array(ids.length * 4);
      ids.forEach((id, k) => {
        const p = placements[id]!;
        pos.set([...p.pos, p.scale], k * 4);
        quat.set(p.quat, k * 4);
      });
      const attr = (): InstancedBufferAttribute => new InstancedBufferAttribute(new Float32Array(ids.length * 4), 4);
      const shared = {
        iPos: new InstancedBufferAttribute(pos, 4),
        iQuat: new InstancedBufferAttribute(quat, 4),
        iColorA: attr(),
        iColorB: attr(),
        iColorC: attr(),
      };
      const wrap = (src: BufferGeometry): InstancedBufferGeometry => {
        const g = new InstancedBufferGeometry();
        for (const [name, a] of Object.entries(src.attributes)) g.setAttribute(name, a);
        for (const [name, a] of Object.entries(shared)) g.setAttribute(name, a);
        g.setIndex(src.index);
        g.instanceCount = ids.length;
        return g;
      };
      this.add(wrap(geo.mesh), geo.gems ? wrap(geo.gems) : null, ids, shared.iColorA, shared.iColorB, shared.iColorC);
      this.gemCount += geo.gemCount * ids.length;
      this.triangles += (geo.mesh.index!.count / 3) * ids.length;
    });
    this.setColors(colors);
    this.applyMaterials();
  }

  setColors({ a, b, c }: InstanceColors): void {
    for (const it of this.items) {
      if (!it.colorA || !it.colorB || !it.colorC) continue;
      it.ids.forEach((id, k) => {
        for (let q = 0; q < 4; q++) {
          it.colorA!.array[k * 4 + q] = a[id * 4 + q]!;
          it.colorB!.array[k * 4 + q] = b[id * 4 + q]!;
          it.colorC!.array[k * 4 + q] = c[id * 4 + q]!;
        }
      });
      it.colorA.needsUpdate = it.colorB.needsUpdate = it.colorC.needsUpdate = true;
    }
  }

  private add(
    mesh: BufferGeometry,
    gems: BufferGeometry | null,
    ids: number[],
    colorA: InstancedBufferAttribute | null,
    colorB: InstancedBufferAttribute | null,
    colorC: InstancedBufferAttribute | null,
  ): void {
    const m = new Mesh(mesh);
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    m.renderOrder = this.group.renderOrder;
    this.group.add(m);
    let p: Points | null = null;
    if (gems) {
      p = new Points(gems);
      p.frustumCulled = false;
      p.matrixAutoUpdate = false;
      p.renderOrder = this.group.renderOrder + 0.5;
      this.group.add(p);
    }
    this.items.push({ mesh: m, gems: p, colorA, colorB, colorC, ids });
  }

  setStyle(style: RenderStyle): void {
    this.style = style;
    this.applyMaterials();
  }

  /** Alterna entre el pase de sombra y el normal sin duplicar la escena. */
  shadowPass(on: boolean): void {
    this.inShadow = on;
    this.applyMaterials();
  }

  private applyMaterials(): void {
    const m = this.materials;
    const { style, inShadow } = this;
    // En polvo de estrellas la superficie sólo escribe profundidad.
    m.shadow.colorWrite = inShadow;
    let surface: Material = m.surface;
    if (inShadow || style === 'stardust') surface = m.shadow;
    else if (style === 'gems') surface = m.backing;
    for (const it of this.items) {
      it.mesh.material = surface;
      if (it.gems) {
        it.gems.visible = !inShadow && style !== 'surface';
        it.gems.material = style === 'stardust' ? m.stardust : m.gem;
      }
    }
  }

  private clear(): void {
    for (const it of this.items) {
      this.group.remove(it.mesh);
      it.mesh.geometry.dispose();
      if (it.gems) {
        this.group.remove(it.gems);
        it.gems.geometry.dispose();
      }
    }
    this.items = [];
    for (const s of this.sources) s.dispose();
    this.sources = [];
    this.gemCount = 0;
    this.triangles = 0;
  }

  dispose(): void {
    this.clear();
    this.materials.dispose();
  }
}
