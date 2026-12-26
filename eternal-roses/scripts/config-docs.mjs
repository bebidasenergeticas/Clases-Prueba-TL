// npm run docs → docs/CONFIGURACION.md a partir del esquema, para que nunca se desactualice.
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { root } from './single-file.mjs';

const server = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom', define: { __GIFT_PAGE__: 'false' } });
const { schema, configKeys } = await server.ssrLoadModule('/src/config/schema.ts');
const { bouquetConfig } = await server.ssrLoadModule('/src/config/bouquetConfig.ts');
const TITLES = { flores: 'Flores', envoltorio: 'Envoltorio', escena: 'Escena', dedicatoria: 'Dedicatoria', efectos: 'Efectos' };
const cell = (v) => String(v).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const accepts = (f) => ({
  number: () => `de ${f.min} a ${f.max}, paso ${f.step}`,
  color: () => 'color `#RRGGBB`',
  choice: () => Object.entries(f.options).map(([k, v]) => `\`${k}\` (${v})`).join(', '),
  toggle: () => '`true` o `false`',
  text: () => `texto de hasta ${f.max} caracteres`,
  date: () => 'fecha `AAAA-MM-DD`, o vacío',
  colorMap: () => 'objeto `{ "número de flor": "#RRGGBB" }`; la primera es `0`',
})[f.kind]();

const lines = [
  '# Referencia de configuración', '',
  '<!-- Generado con `npm run docs`. No lo edites a mano. -->', '',
  'Toda la apariencia de un ramo cabe en un objeto. Puedes usarlo en un archivo JSON (Exportar → Proyecto → Abrir archivo JSON), en la consola (`eternalRoses.change({ … })`) o desde código (`engine.setConfig({ … })`).',
  '', 'Sólo hace falta escribir lo que cambia: lo demás toma el valor predeterminado. Los valores fuera de rango se ajustan y los campos desconocidos se ignoran.', '',
];
for (const [group, title] of Object.entries(TITLES)) {
  lines.push(`## ${title}`, '', '| Campo | En el estudio | Acepta | Predeterminado |', '|---|---|---|---|');
  for (const k of configKeys) {
    const f = schema[k];
    if (f.group !== group) continue;
    const d = bouquetConfig[k];
    lines.push(`| \`${k}\` | ${cell(f.label)} | ${cell(accepts(f))} | ${d === '' ? 'vacío' : `\`${cell(typeof d === 'object' ? JSON.stringify(d) : d)}\``} |`);
  }
  lines.push('');
}
writeFileSync(`${root}docs/CONFIGURACION.md`, lines.join('\n'));
console.log(`docs/CONFIGURACION.md: ${configKeys.length} campos`);
await server.close();
