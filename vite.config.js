import { defineConfig } from 'vite';
import { cpSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Copies the runtime `assets/` folder (manifest + images + audio) next to the
// built page so the game can fetch `assets/manifest.json` at runtime.
function copyAssets() {
  return {
    name: 'copy-assets',
    closeBundle() {
      const src = resolve(__dirname, 'assets');
      const dst = resolve(__dirname, 'dist/assets');
      if (existsSync(src)) cpSync(src, dst, { recursive: true });
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [copyAssets()],
  server: { port: 5173 },
  preview: { port: 4173 },
  build: { target: 'es2020', sourcemap: false, assetsDir: 'static' },
});
