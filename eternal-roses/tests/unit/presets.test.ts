import { describe, expect, it } from 'vitest';
import { bouquetConfig } from '../../src/config/bouquetConfig';
import { validateConfig } from '../../src/config/schema';
import { applyPreset, PERSONAL_KEYS, presetConfig, PRESETS } from '../../src/presets/presets';
import { PresetStore } from '../../src/presets/PresetStore';

const memory = (): { getItem(k: string): string | null; setItem(k: string, v: string): void } => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
};

describe('presets', () => {
  it('están los once que se pidieron', () => {
    expect(PRESETS.map((p) => p.label)).toEqual([
      'Eternal Love', 'Pink Romance', 'White Elegance', 'Midnight Luxury', 'Blue Infinity', 'Royal Purple',
      'Rose Gold', 'Christmas Love', 'Diamond Garden', 'Original Tulips', "Valentine's Day",
    ]);
  });

  it('todos sus valores son válidos y ninguno se parece a otro', () => {
    for (const p of PRESETS) {
      const { config, rejected } = validateConfig(p.config);
      expect(rejected, p.id).toEqual([]);
      for (const [k, v] of Object.entries(p.config)) expect(config[k as keyof typeof config], `${p.id}.${k}`).toEqual(v);
    }
    expect(new Set(PRESETS.map((p) => JSON.stringify(presetConfig(p.id)))).size).toBe(PRESETS.length);
  });

  it('cambian el estilo pero respetan lo que la persona escribió', () => {
    const mine = validateConfig({ recipient: 'Lucía', dedication: 'Mi carta.', sender: 'Tomás', showMusic: true, flowerCount: 3 }).config;
    for (const p of PRESETS) {
      const c = applyPreset(mine, p.config);
      for (const k of PERSONAL_KEYS) expect(c[k], `${p.id}.${k}`).toEqual(mine[k]);
      expect(c.flowerCount).toBe(p.config.flowerCount ?? bouquetConfig.flowerCount);
    }
  });

  it('sugieren otra dedicatoria sólo mientras nadie haya escrito la suya', () => {
    const c = applyPreset(bouquetConfig, PRESETS[1]!.config);
    expect(c.dedication).toBe(PRESETS[1]!.config.dedication);
    expect(applyPreset(c, PRESETS[2]!.config).dedication).toBe(PRESETS[2]!.config.dedication);
  });

  it('no arrastran ajustes del preset anterior', () => {
    const a = applyPreset(applyPreset(bouquetConfig, PRESETS[10]!.config), PRESETS[0]!.config);
    expect(a).toEqual(applyPreset(bouquetConfig, PRESETS[0]!.config));
  });
});

describe('presets propios', () => {
  const look = validateConfig({ flowerCount: 11, primaryColor: '#123456' }).config;

  it('se guardan y sobreviven a recargar la página', () => {
    const s = memory();
    new PresetStore(s).save('  Aniversario ', look);
    const again = new PresetStore(s).list();
    expect(again).toHaveLength(1);
    expect(again[0]!.label).toBe('Aniversario');
    expect(applyPreset(bouquetConfig, again[0]!.config).flowerCount).toBe(11);
  });

  it('nunca guardan nombres, mensajes ni fechas', () => {
    const s = memory();
    const store = new PresetStore(s);
    store.save('Uno', validateConfig({ ...look, recipient: 'Lucía', dedication: 'Mi carta.', sender: 'Tomás', date: '2027-02-14' }).config);
    expect(JSON.stringify(store.export()) + s.getItem('eternal-roses:presets')).not.toMatch(/Lucía|carta|Tomás|2027/);
    store.import({ presets: [{ label: 'Dos', config: { recipient: 'Lucía', flowerCount: 4 } }] });
    expect(store.list()[0]!.config).toEqual({ flowerCount: 4 });
  });

  it('se exportan e importan, y guardar con el mismo nombre reemplaza', () => {
    const a = new PresetStore(memory());
    a.save('Uno', look);
    a.save('Uno', { ...look, flowerCount: 5 });
    a.save('Dos', look);
    const file = JSON.parse(JSON.stringify(a.export()));
    const b = new PresetStore(memory());
    expect(b.import(file)).toBe(2);
    expect(b.list().map((p) => p.label).sort()).toEqual(['Dos', 'Uno']);
    b.remove(b.list()[0]!.id);
    expect(b.list()).toHaveLength(1);
  });

  it('siguen funcionando si el navegador bloquea el almacenamiento', () => {
    const s = new PresetStore({ getItem: () => null, setItem: () => { throw new Error('lleno'); } });
    s.save('Uno', look);
    expect(s.list()).toHaveLength(1);
    expect(s.persistent).toBe(false);
    expect(new PresetStore({ getItem: () => '{roto', setItem: () => undefined }).list()).toEqual([]);
    expect(s.import({ presets: [{ label: 5 }, null, 'x'] })).toBe(0);
  });
});
