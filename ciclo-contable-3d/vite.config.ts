import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Un solo archivo HTML autosuficiente: abre con doble clic y se publica tal cual como Artifact.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  assetsInclude: ['**/*.glb', '**/*.bin'],
  build: { target: 'es2022', assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 20_000 },
})
