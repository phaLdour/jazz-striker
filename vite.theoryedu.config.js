import { defineConfig } from 'vite';
import { cpSync, existsSync, writeFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';

// Yalnız TheoryEDU yayını (tek sayfa, sunucusuz): oyunun kendisi bu derlemeye girmez.
// Yalnız kodun çalışma anında yol ile istediği dosyalar kopyalanır (main.js bayraklar, dil.js yerel Twemoji).
// CSS/HTML'nin andığı görseller ve fontlar Vite tarafından zaten hash'li olarak dist/static'e gider; ham/ hiç gitmez.
const CALISMA_ANI_VARLIKLARI = ['bayrak_tr.svg', 'bayrak_gb.svg', 'emoji'];
function varliklariKopyala() {
  return {
    name: 'egitim-varliklari',
    closeBundle() {
      for (const ad of CALISMA_ANI_VARLIKLARI) {
        const kaynak = resolve(__dirname, 'assets/egitim', ad);
        if (existsSync(kaynak)) cpSync(kaynak, resolve(__dirname, 'dist/assets/egitim', ad), { recursive: true });
      }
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
    rollupOptions: { input: { egitim: resolve(__dirname, 'egitim/index.html') } },
  },
});
