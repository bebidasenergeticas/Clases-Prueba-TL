import { describe, expect, it } from 'vitest';
import { bouquetConfig } from '../../src/config/bouquetConfig';
import { decodeShare, encodeShare } from '../../src/config/codec';
import { configKeys, diffConfig, parseValue, schema, validateConfig } from '../../src/config/schema';

describe('esquema', () => {
  it('describe todos los campos de la configuración, y ninguno de más', () => {
    expect([...configKeys].sort()).toEqual(Object.keys(bouquetConfig).sort());
  });

  it('acepta sus propios valores predeterminados sin cambiarlos', () => {
    const { config, rejected } = validateConfig(bouquetConfig);
    expect(rejected).toEqual([]);
    expect(config).toEqual(bouquetConfig);
  });

  it('ajusta los números a su rango y a su paso', () => {
    expect(parseValue('flowerCount', 5000)).toBe(100);
    expect(parseValue('flowerCount', -3)).toBe(1);
    expect(parseValue('flowerCount', 12.4)).toBe(12);
    expect(parseValue('openness', '0.333')).toBe(0.33);
    for (const bad of [NaN, Infinity, 'abc', null, {}, []]) expect(parseValue('flowerCount', bad)).toBeUndefined();
  });

  it('normaliza colores y rechaza lo que no es un color', () => {
    expect(parseValue('primaryColor', '#abc')).toBe('#AABBCC');
    expect(parseValue('primaryColor', ' #c1121f ')).toBe('#C1121F');
    for (const bad of ['red', '#12', 'url(x)', '#GGGGGG', 5]) expect(parseValue('primaryColor', bad)).toBeUndefined();
  });

  it('limpia el texto: sin caracteres de control ni inversores de dirección', () => {
    expect(parseValue('recipient', 'Ana\u202e\u0000 María\nLuz')).toBe('Ana María Luz');
    expect(parseValue('dedication', 'uno\r\ndos')).toBe('uno\ndos');
    // Cuenta caracteres reales, no unidades UTF-16: un emoji no se parte.
    expect([...(parseValue('recipient', '🌹'.repeat(80)) as string)]).toHaveLength(60);
  });

  it('sólo acepta fechas que existen', () => {
    expect(parseValue('date', '2028-02-29')).toBe('2028-02-29');
    expect(parseValue('date', '')).toBe('');
    for (const bad of ['2027-02-29', '14/02/2027', '2027-13-01']) expect(parseValue('date', bad)).toBeUndefined();
  });

  it('ignora campos desconocidos y opciones inventadas, y los reporta', () => {
    const { config, rejected } = validateConfig({ flowerCount: 7, renderMode: 'hologram', constructor: 1, __proto__x: 1 });
    expect(config.flowerCount).toBe(7);
    expect(config.renderMode).toBe(bouquetConfig.renderMode);
    expect(rejected).toEqual(['renderMode', 'constructor', '__proto__x']);
  });

  it('soporta entradas absurdas sin lanzar errores', () => {
    for (const x of [null, undefined, 3, 'x', [], () => 1]) expect(validateConfig(x).config).toEqual(bouquetConfig);
  });

  it('diffConfig guarda sólo lo que cambió', () => {
    expect(diffConfig(bouquetConfig)).toEqual({});
    expect(diffConfig({ ...bouquetConfig, flowerCount: 9, flowerColors: { 2: '#FFFFFF' } })).toEqual({ flowerCount: 9, flowerColors: { 2: '#FFFFFF' } });
  });

  it('cada número tiene un rango que contiene su valor inicial', () => {
    for (const k of configKeys) {
      const f = schema[k];
      if (f.kind !== 'number') continue;
      expect(f.min).toBeLessThan(f.max);
      expect(bouquetConfig[k]).toBeGreaterThanOrEqual(f.min);
      expect(bouquetConfig[k]).toBeLessThanOrEqual(f.max);
    }
  });
});

describe('enlaces', () => {
  const full = validateConfig({
    recipient: 'Zoë & «Íñigo»', dedication: 'Te quiero 🌹 <b>siempre</b> "así" #100%\n¿Vienes?', sender: 'Andrés',
    flowerCount: 33, flowerColors: { 0: '#FFFFFF', 12: '#123456' }, date: '2027-02-14', renderMode: 'stardust',
  }).config;

  it('van y vuelven sin perder nada, con acentos, emojis y símbolos', () => {
    const hash = encodeShare(full);
    expect(hash).toMatch(/^g=1\.[A-Za-z0-9_-]+$/);
    expect(decodeShare(`#${hash}`)?.config).toEqual(full);
  });

  it('caben en cualquier mensajería incluso con el texto más largo', () => {
    const long = validateConfig({ ...full, dedication: Array.from({ length: 420 }, (_, i) => String.fromCharCode(97 + ((i * 7919) % 26))).join('') }).config;
    expect(encodeShare(long).length).toBeLessThan(1800);
  });

  it('no incluyen referencias a archivos de música locales', () => {
    const c = validateConfig({ ...full, showMusic: true, musicSource: 'file' }).config;
    expect(decodeShare(encodeShare(c))?.config.musicSource).toBe('musicbox');
  });

  it('rechazan enlaces cortados, alterados o ajenos', () => {
    const hash = encodeShare(full);
    for (const bad of ['', '#', '#seccion', '#g=1.', `#${hash.slice(0, 24)}`, '#g=1.%%%%', `#g=2.${hash.slice(4)}`, `#g=1.${'A'.repeat(20000)}`]) {
      expect(decodeShare(bad)).toBeNull();
    }
  });
});
