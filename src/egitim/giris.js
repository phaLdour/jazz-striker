// Giriş ekranının DOM'suz kuralları; main.js yalnız bunları çağırır, böylece testle sınanır.
import { testAnahtari } from './kayit.js';
import { cevir } from './dil.js';

/**
 * Girilen kodu düzeltip listede arar. Boşluk ve küçük harf hoş görülür;
 * "_" ile başlayan anahtarlar (ayar dosyasındaki not satırı) kod sayılmaz.
 * Geçerliyse { kod, grup }, değilse null döner.
 */
export function kodGecerliMi(girilen, katilimcilar) {
  const kod = String(girilen ?? '').trim().toUpperCase();
  if (!kod || kod.startsWith('_') || !Object.hasOwn(katilimcilar, kod)) return null;
  return { kod, grup: katilimcilar[kod] };
}

/** Test bir kez çözülür (varsayılan ön test): cihazda kaydı varsa yeniden başlatılmaz. */
export const onTestCozulduMu = (depo, kod, tur = 'on') => depo.getItem(testAnahtari(tur, kod)) !== null;

/** Son test yalnız bağlantıya ?son=1 eklenince açılır; katılımcı erken kendi başına başlatamasın. */
export const sonTestAcikMi = (arama) => new URLSearchParams(arama).get('son') === '1';

/** Ön test sonrası grup ekranı: "Oyun grubu: Ön test tamam." Puan bilerek yok (deneyi etkilemesin). */
export const grupMesaji = (grup, ayar) => `${cevir(ayar.dil, `grup${grup}`)}: ${cevir(ayar.dil, 'onTestBitti')}`;

/** İlerleme satırı "Soru 3 / 30"; n sıfırdan değil birden sayılır. */
export const ilerlemeMetni = (n, toplam, ayar) => cevir(ayar.dil, 'ilerleme', { n, toplam });
