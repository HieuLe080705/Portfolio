import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// `vite build` makes dist/ for hosting. `--mode single` makes one HTML file that opens with a double click
// (it still needs the img folder, film.mp4 and the CV next to it).
export default defineConfig(({ mode }) => mode === 'single'
  ? { base: './', plugins: [viteSingleFile()], build: { outDir: 'dist', emptyOutDir: false, copyPublicDir: false, chunkSizeWarningLimit: 4000 } }
  : { base: './', build: { outDir: 'dist', chunkSizeWarningLimit: 1500 } });
