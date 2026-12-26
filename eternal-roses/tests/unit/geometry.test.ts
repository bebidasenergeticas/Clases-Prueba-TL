import { describe, expect, it } from 'vitest';
import { bouquetConfig } from '../../src/config/bouquetConfig';
import { validateConfig } from '../../src/config/schema';
import { layoutBouquet, leafClash, worstOverlap } from '../../src/engine/BouquetGenerator';
import { getSpecies, listSpecies, registerSpecies } from '../../src/engine/species';
import { meshPatches } from '../../src/engine/PatchMesher';
import { buildRibbon } from '../../src/engine/RibbonGenerator';
import type { SurfacePatch } from '../../src/engine/SurfacePatch';
import { buildWrapper } from '../../src/engine/WrapperGenerator';
import { Rng } from '../../src/utils/rng';

const make = (id: string, petals: number, seed = 1): SurfacePatch[] => getSpecies(id).build({ petals, nu: 11, nv: 13, rng: new Rng(seed) });
const petalsOf = (s: SurfacePatch[]): SurfacePatch[] => s.filter((p) => p.part === 0);
const finite = (s: SurfacePatch[]): boolean => s.every((p) => p.keys.every((k) => k.every(Number.isFinite)));
/** Radio y altura máximos en un estado de apertura. */
const extent = (s: SurfacePatch[], key: 0 | 1 | 2): { r: number; y: number } => {
  let r = 0;
  let y = 0;
  for (const p of petalsOf(s)) {
    const k = p.keys[key];
    for (let i = 0; i < k.length; i += 3) {
      r = Math.max(r, Math.hypot(k[i]!, k[i + 2]!));
      y = Math.max(y, k[i + 1]!);
    }
  }
  return { r, y };
};

describe('rosa', () => {
  it('tiene exactamente los pétalos pedidos, de 30 a 60', () => {
    for (const n of [30, 42, 60]) expect(petalsOf(make('rose', n))).toHaveLength(n);
  });

  it('no produce puntos inválidos en ningún estado', () => {
    for (let seed = 1; seed < 6; seed++) expect(finite(make('rose', 45, seed))).toBe(true);
  });

  it('se abre: al florecer gana anchura', () => {
    const r = make('rose', 42);
    expect(extent(r, 2).r).toBeGreaterThan(extent(r, 0).r * 1.8);
    expect(extent(r, 1).r).toBeGreaterThan(extent(r, 0).r);
  });

  it('sus pétalos son curvos, no planos', () => {
    // Distancia del centro del pétalo al plano que pasa por tres de sus esquinas.
    for (const p of petalsOf(make('rose', 42)).slice(-12)) {
      const k = p.keys[1];
      const at = (i: number, j: number): number[] => [0, 1, 2].map((c) => k[(j * p.nu + i) * 3 + c]!);
      const [a, b, c, m] = [at(0, 4), at(p.nu - 1, 4), at((p.nu - 1) / 2, p.nv - 1), at((p.nu - 1) / 2, 7)] as [number[], number[], number[], number[]];
      const u = b.map((x, i) => x - a[i]!);
      const v = c.map((x, i) => x - a[i]!);
      const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
      const d = Math.abs(n.reduce((s, x, i) => s + x * (m[i]! - a[i]!), 0)) / Math.hypot(...n);
      expect(d).toBeGreaterThan(0.02);
    }
  });

  it('la misma semilla da la misma rosa; otra semilla, otra rosa', () => {
    expect(make('rose', 40, 7)[3]!.keys[2]).toEqual(make('rose', 40, 7)[3]!.keys[2]);
    expect(make('rose', 40, 7)[3]!.keys[2]).not.toEqual(make('rose', 40, 8)[3]!.keys[2]);
  });
});

describe('tulipán', () => {
  it('tiene seis pétalos en copa: más alto que ancho', () => {
    const t = make('tulip', 6);
    expect(petalsOf(t)).toHaveLength(6);
    expect(finite(t)).toBe(true);
    const e = extent(t, 1);
    expect(e.y).toBeGreaterThan(e.r);
  });
});

describe('especies nuevas', () => {
  it('se registran sin tocar el motor ni el esquema', () => {
    registerSpecies({ ...getSpecies('rose'), id: 'peony', label: 'Peonía' });
    expect(listSpecies().map((s) => s.id)).toContain('peony');
    expect(validateConfig({ flowerType: 'peony' }).config.flowerType).toBe('peony');
  });
});

describe('malla y gemas', () => {
  const g = meshPatches(make('rose', 30), { gemSpacing: 0.06, bakeAO: true });

  it('cada gema cae sobre un pétalo y tiene una orientación utilizable', () => {
    expect(g.gemCount).toBeGreaterThan(2000);
    const pos = g.mesh.getAttribute('p1');
    const gem = g.gems!.getAttribute('p1');
    const step = Math.max(1, Math.floor(gem.count / 60));
    for (let i = 0; i < gem.count; i += step) {
      let best = Infinity;
      for (let j = 0; j < pos.count; j++) best = Math.min(best, Math.hypot(pos.getX(j) - gem.getX(i), pos.getY(j) - gem.getY(i), pos.getZ(j) - gem.getZ(i)));
      expect(best * g.quant).toBeLessThan(0.14);
    }
    const n = g.gems!.getAttribute('n1');
    // Se interpola entre vértices y el sombreador la normaliza: basta con que no se anule.
    for (let i = 0; i < n.count; i += step) expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i))).toBeGreaterThan(0.6);
  });

  it('la oclusión oscurece el corazón más que los pétalos exteriores', () => {
    const uv = g.mesh.getAttribute('p2');
    const n0 = g.mesh.getAttribute('n0');
    const mean = (test: (order: number) => boolean): number => {
      let s = 0;
      let c = 0;
      for (let i = 0; i < uv.count; i++) if (test(uv.getW(i))) { s += n0.getW(i); c++; }
      return s / c;
    };
    expect(mean((o) => o < 0.3)).toBeLessThan(mean((o) => o > 0.8));
  });
});

describe('ramo', () => {
  const layout = (n: number, extra: object = {}): ReturnType<typeof layoutBouquet> =>
    layoutBouquet(validateConfig({ flowerCount: n, ...extra }).config, getSpecies('rose'), 8, 3);

  it('admite de 1 a 100 flores sin puntos inválidos', () => {
    for (const n of [1, 2, 3, 5, 12, 24, 50, 100]) {
      const l = layout(n);
      expect(l.flowers).toHaveLength(n);
      expect(l.stems).toHaveLength(n);
      const all = [...l.flowers, ...l.leaves].flatMap((f) => [...f.pos, ...f.quat, f.scale]);
      expect(all.every(Number.isFinite), `${n} flores`).toBe(true);
    }
  });

  it('las flores se tocan como en un ramo real, pero ninguna se mete en otra', () => {
    for (const n of [5, 12, 24, 50, 100]) for (const seed of [1, 7, 2027]) expect(worstOverlap(layout(n, { seed }).flowers), `${n}/${seed}`).toBeLessThan(0.46);
  });

  it('las hojas se acomodan entre las rosas sin atravesarlas', () => {
    for (const n of [5, 12, 24, 50, 100]) {
      const l = layout(n, { leafAmount: 0.8 });
      const clash = l.leaves.map((x) => leafClash(x.pos, x.quat, x.scale, l.flowers));
      expect(Math.max(...clash), `${n} flores`).toBeLessThan(0.45);
      expect(clash.reduce((a, b) => a + b, 0) / clash.length, `${n} flores, media`).toBeLessThan(0.16);
      // Y sigue habiendo follaje.
      expect(l.leaves.length).toBeGreaterThan(n);
    }
  });

  it('los tallos convergen en el amarre y llegan a su flor', () => {
    const l = layout(24);
    l.stems.forEach((s, i) => {
      const tie = s.points[1]!;
      expect(Math.hypot(tie[0], tie[2])).toBeLessThanOrEqual(l.neck);
      expect(tie[1]).toBeCloseTo(0);
      const end = s.points.at(-1)!;
      const f = l.flowers[i]!.pos;
      expect(Math.hypot(end[0] - f[0], end[1] - f[1], end[2] - f[2])).toBeLessThan(0.2);
    });
  });

  it('se ve lleno desde cualquier lado', () => {
    // Ningún sector de 90° se queda sin flores.
    for (const n of [12, 24, 60]) {
      const count = [0, 0, 0, 0];
      for (const f of layout(n).flowers) count[Math.floor(((Math.atan2(f.center[2], f.center[0]) + Math.PI) / (2 * Math.PI)) * 4) % 4]!++;
      expect(Math.min(...count)).toBeGreaterThanOrEqual(Math.floor(n / 8));
    }
  });

  it('es reproducible', () => {
    expect(layout(24)).toEqual(layout(24));
    expect(layout(24)).not.toEqual(layout(24, { seed: 9 }));
  });

  it('papel y moño salen completos en todos los tamaños', () => {
    for (const layers of [1, 3, 5]) {
      const w = buildWrapper({ seed: bouquetConfig.seed, neck: 0.25, height: 1.8, angle: 0.6, layers, skirt: 0.9, nu: 61, nv: 21 });
      expect(finite(w)).toBe(true);
      expect(w.length).toBe(layers + Math.min(layers, 2));
    }
    for (const size of [0.6, 1, 1.6]) expect(finite(buildRibbon({ seed: 1, neck: 0.25, size, drape: () => 0.3, nu: 9, nv: 30 }))).toBe(true);
  });
});
