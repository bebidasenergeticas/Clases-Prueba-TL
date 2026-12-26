import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: { target: 'es2021', chunkSizeWarningLimit: 2000 },
  server: { port: 5199, strictPort: true },
});
