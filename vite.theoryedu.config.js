import { defineConfig } from 'vite';
import { cpSync, existsSync, writeFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';

// Yalnız TheoryEDU (eğitim + yönetici) yayını: oyunun kendisi bu derlemeye girmez.
function varliklariKopyala() {
  return {
    name: 'egitim-varliklari',
    closeBundle() {
      const kaynak = resolve(__dirname, 'assets/egitim');
      if (existsSync(kaynak)) cpSync(kaynak, resolve(__dirname, 'dist/assets/egitim'), { recursive: true });
    },
  };
}
function modulListesi() {
  return {
    name: 'modul-listesi',
    generateBundle() {
      if (!process.env.MODUL_LISTESI) return;
      const ids = [...this.getModuleIds()].filter((id) => id.startsWith(__dirname) && !id.includes('node_modules'));
      writeFileSync(process.env.MODUL_LISTESI, ids.map((id) => relative(__dirname, id)).join('\n'));
    },
  };
}

export default defineConfig({
  base: '/',
  publicDir: false,
  plugins: [varliklariKopyala(), modulListesi()],
  build: {
    target: 'es2020', sourcemap: false, assetsDir: 'static',
    rollupOptions: { input: { egitim: resolve(__dirname, 'egitim/index.html'), yonetici: resolve(__dirname, 'egitim/yonetici.html') } },
  },
});
