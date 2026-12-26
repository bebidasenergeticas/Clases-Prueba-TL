import { defineConfig } from 'vite';
// @ts-expect-error módulo JS sin tipos
import { giftTemplate, slimShaders } from './scripts/single-file.mjs';

export default defineConfig({
  base: './',
  plugins: [slimShaders(), giftTemplate()],
  define: { __GIFT_PAGE__: 'true' },
  build: { target: 'es2021', chunkSizeWarningLimit: 2000 },
  server: { port: 5199, strictPort: true },
});
