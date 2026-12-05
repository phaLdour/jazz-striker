// Theory bölümünün tek giriş noktası: temel + ileri konular sırayla, metinleri tek sözlükte.
// İçerik dosyaları hiçbir şey içe aktarmaz; dil.js bu dosyadan metinleri alır (döngü yok).
import { TEMEL_KONULAR, TEMEL_METINLER } from './konular_temel.js';
import { ILERI_KONULAR, ILERI_METINLER } from './konular_ileri.js';

/** @type {import('./sema.js').Konu[]} */
export const KONULAR = [...TEMEL_KONULAR, ...ILERI_KONULAR].sort((a, b) => a.sira - b.sira);

/** @type {import('./sema.js').TeoriMetinleri} */
export const TEORI_METINLERI = {
  tr: { ...TEMEL_METINLER.tr, ...ILERI_METINLER.tr },
  en: { ...TEMEL_METINLER.en, ...ILERI_METINLER.en },
};
