// Empaqueta una página en un único HTML que funciona con doble clic (file://).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

export const root = fileURLToPath(new URL('..', import.meta.url));

/** Quita comentarios y sangría del GLSL: pesa menos y no cambia nada. */
export const slimShaders = () => ({
  name: 'slim-shaders',
  enforce: 'pre',
  load(id) {
    const [file, query] = id.split('?');
    if (query !== 'raw' || !/\.(glsl|vert|frag)$/.test(file)) return null;
    const src = readFileSync(file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/[^\n]*/g, '')
      .replace(/^[ \t]+/gm, '')
      .replace(/\n{2,}/g, '\n');
    return { code: `export default ${JSON.stringify(src)}`, moduleType: 'js' };
  },
});

/**
 * Un <script type="module"> no carga desde file:// en varios navegadores, así
 * que el código sale como un único script clásico, incrustado en la página.
 */
export async function singleFile(html, entry, { plugins = [], define = {} } = {}) {
  const result = await build({
    root,
    configFile: false,
    logLevel: 'warn',
    plugins: [slimShaders(), ...plugins],
    define: { 'import.meta.url': '""', ...define },
    build: {
      write: false,
      target: 'es2021',
      assetsInlineLimit: () => true,
      cssCodeSplit: false,
      chunkSizeWarningLimit: 5000,
      modulePreload: false,
      rolldownOptions: { input: `${root}${entry}`, output: { format: 'iife', codeSplitting: false } },
    },
  });
  const { output } = Array.isArray(result) ? result[0] : result;
  const code = output.filter((o) => o.type === 'chunk').map((o) => o.code).join('\n').replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
  const css = output.filter((o) => o.fileName.endsWith('.css')).map((o) => String(o.source)).join('\n');
  const page = readFileSync(`${root}${html}`, 'utf8')
    .replace('<!--styles-->', () => `<style>${css}</style>`)
    .replace(/<script type="module"[^>]*><\/script>/, () => `<script>${code}</script>`);
  if (/<script type="module"|<link rel="stylesheet"/.test(page)) throw new Error(`Quedaron referencias externas en ${html}`);
  return page;
}

let cached;
export const buildGift = () => (cached ??= singleFile('gift.html', 'src/gift.ts'));

/** Expone la plantilla del regalo, comprimida, como módulo del estudio. */
export function giftTemplate() {
  const id = 'virtual:gift-template';
  return {
    name: 'gift-template',
    resolveId: (s) => (s === id ? `\0${id}` : null),
    async load(s) {
      if (s !== `\0${id}`) return null;
      const packed = gzipSync(await buildGift(), { level: 9 }).toString('base64');
      return `export default ${JSON.stringify(packed)}`;
    },
  };
}
