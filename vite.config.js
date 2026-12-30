import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
// `npm run build` is for Vercel. `vite build --mode onefile` packs everything into one HTML file.
export default defineConfig(({ mode }) => mode === 'onefile'
  ? { base: './', publicDir: false, build: { outDir: 'dist-onefile' }, plugins: [react(), viteSingleFile()] }
  : { base: '/', plugins: [react()] })
