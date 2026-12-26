// npm run build → dist/ (web) y eternal-roses.html (un solo archivo, sin internet)
import { copyFileSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';
import { buildGift, giftTemplate, root, singleFile } from './single-file.mjs';

const kb = (s) => `${Math.round(s.length / 1024)} KB (${Math.round(gzipSync(s).length / 1024)} KB comprimido)`;

rmSync(`${root}dist`, { recursive: true, force: true });
await build({ root, logLevel: 'warn' });
mkdirSync(`${root}dist`, { recursive: true });

// La página de regalo que abren los enlaces: ligera y sin editor.
const gift = await buildGift();
writeFileSync(`${root}dist/gift.html`, gift);
// Evita que GitHub Pages procese los archivos con Jekyll.
writeFileSync(`${root}dist/.nojekyll`, '');

const studio = await singleFile('index.html', 'src/main.ts', { plugins: [giftTemplate()], define: { __GIFT_PAGE__: 'false' } });
writeFileSync(`${root}eternal-roses.html`, studio);
copyFileSync(`${root}eternal-roses.html`, `${root}dist/eternal-roses.html`);

console.log(`dist/index.html          estudio para publicar (${statSync(`${root}dist/index.html`).size} bytes + recursos)`);
console.log(`dist/gift.html           regalo: ${kb(gift)}`);
console.log(`eternal-roses.html       todo en un archivo: ${kb(studio)}`);
