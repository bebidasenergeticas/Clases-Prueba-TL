import { describe, expect, it, vi } from 'vitest';
import { openStorage, unpack } from '../../src/utils/storage';

/** localStorage de mentira; en Node no hay IndexedDB, así que se prueba el respaldo. */
function fakeLocal(start: Record<string, string> = {}, full = false) {
  const m = new Map(Object.entries(start));
  return {
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { if (full && !k.endsWith('test')) throw new Error('lleno'); m.set(k, v); },
    removeItem: (k: string) => void m.delete(k),
  };
}

describe('memoria del navegador', () => {
  it('distingue una entrada con sello de un texto cualquiera', () => {
    expect(unpack('{"t":5,"v":"hola"}')).toEqual({ t: 5, v: 'hola' });
    expect(unpack('{"flowerCount":7}')).toEqual({ t: 0, v: '{"flowerCount":7}' });
    expect(unpack('{roto')).toEqual({ t: 0, v: '{roto' });
  });

  it('guarda y recupera sin IndexedDB', async () => {
    vi.stubGlobal('localStorage', fakeLocal({ 'eternal-roses:a': 'viejo', ajeno: 'x' }));
    const s = (await openStorage())!;
    expect(s.getItem('eternal-roses:a')).toBe('viejo');
    expect(s.getItem('ajeno')).toBeNull();
    s.setItem('eternal-roses:a', 'nuevo');
    expect((await openStorage())!.getItem('eternal-roses:a')).toBe('nuevo');
    vi.unstubAllGlobals();
  });

  it('avisa si no hay dónde guardar', async () => {
    vi.stubGlobal('localStorage', undefined);
    expect(await openStorage()).toBeNull();
    vi.stubGlobal('localStorage', fakeLocal({}, true));
    const s = (await openStorage())!;
    expect(() => s.setItem('eternal-roses:a', 'x')).toThrow();
    vi.unstubAllGlobals();
  });
});
