import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { configKeys, validateConfig } from '../../src/config/schema';

const docs = new URL('../../docs/', import.meta.url);

describe('documentación', () => {
  it('la referencia incluye todos los campos (si falla: npm run docs)', () => {
    const text = readFileSync(new URL('CONFIGURACION.md', docs), 'utf8');
    for (const k of configKeys) expect(text, k).toContain(`| \`${k}\` |`);
  });

  it('los ejemplos se aceptan completos, sin ajustes ni rechazos', () => {
    const files = readdirSync(new URL('ejemplos/', docs));
    expect(files.length).toBeGreaterThan(2);
    for (const f of files) {
      const raw = JSON.parse(readFileSync(new URL(`ejemplos/${f}`, docs), 'utf8')).config;
      const { config, rejected } = validateConfig(raw);
      expect(rejected, f).toEqual([]);
      expect(config, f).toMatchObject(raw);
    }
  });
});
