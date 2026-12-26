import type { Rng } from '../utils/rng';
import type { SurfacePatch } from './SurfacePatch';

export interface FlowerBuildParams {
  /** Número de pétalos pedido por el usuario. */
  petals: number;
  /** Resolución de la rejilla de cada pétalo. */
  nu: number;
  nv: number;
  rng: Rng;
}

/**
 * Contrato de una especie. Para agregar una flor nueva basta con implementar
 * `build` (devolver superficies en unidades donde la flor abierta mide ~1 de
 * radio, con el eje en +Y y el cáliz en el origen) y registrarla.
 */
export interface FlowerSpecies {
  id: string;
  label: string;
  petalRange: [number, number];
  defaultPetals: number;
  /** Radio que ocupa la flor abierta, para la distribución del ramo. */
  footprint: number;
  /** Altura del centro visual sobre el cáliz. */
  center: number;
  /** Patrón de color: 0 = degradado de rosa, 1 = flama de tulipán. */
  pattern: number;
  /** Tipo de hoja que la acompaña. */
  leaf: 'rose' | 'tulip';
  build(params: FlowerBuildParams): SurfacePatch[];
}

const registry = new Map<string, FlowerSpecies>();

/** Nombres visibles de cada especie; el esquema y la interfaz leen de aquí. */
export const speciesLabels: Record<string, string> = {};

export function registerSpecies(s: FlowerSpecies): void {
  speciesLabels[s.id] = s.label;
  registry.set(s.id, s);
}

export function getSpecies(id: string): FlowerSpecies {
  const s = registry.get(id) ?? registry.values().next().value;
  if (!s) throw new Error('No hay especies registradas');
  return s;
}

export const listSpecies = (): FlowerSpecies[] => [...registry.values()];
