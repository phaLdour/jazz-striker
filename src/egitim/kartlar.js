// 7 günlük plandaki soru gruplarının kart listesi (cevap anahtarı belgesi bundan üretilir). DOM'suz.
import { GUN_PLANI, SON_GUN } from './plan.js';
import { cevir } from './dil.js';

/** Plandaki her soru grubu bir karttır; 7. günün final kapısı ayrı kart olur. Oyun öğesi yoktur. */
export function kartListesi() {
  const kartlar = [];
  for (let gun = 1; gun <= SON_GUN; gun++) {
    const { gruplar, final } = GUN_PLANI[gun];
    gruplar.forEach((sorular, i) => kartlar.push({ id: `g${gun}-k${i + 1}`, gun, no: i + 1, sorular }));
    if (final) kartlar.push({ id: `g${gun}-final`, gun, no: gruplar.length + 1, sorular: [final] });
  }
  return kartlar;
}

/** "Gün 3 · Kart 2" */
export const kartBasligi = (kart, ayar) => `${cevir(ayar.dil, 'gun', { gun: kart.gun })} · ${cevir(ayar.dil, 'kartAdi', { no: kart.no })}`;

/** "Nota adı, Aralık (11 soru)": kartın içindeki soru türleri ve sayısı. */
export function kartOzeti(kart, ayar) {
  const turler = [...new Set(kart.sorular.map((s) => s.tur))].map((tur) => cevir(ayar.dil, `tur.${tur}`));
  return cevir(ayar.dil, 'kartOzeti', { turler: turler.join(', '), sayi: kart.sorular.length });
}
