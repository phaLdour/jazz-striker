// A ve B grubunda AYNI çalışan öğretme kuralları (tek fark oyun olsun diye).

export const GUNLUK_TOKEN_SINIRI = 200000;
export const GUNLUK_SANIYE_SINIRI = 15 * 60;

/** Yeni notalar: son 20 cevapta en az %90 doğruluk gerekir. */
export function yeniNotalarAcilsinMi(sonCevaplar) {
  const son = sonCevaplar.slice(-20);
  if (son.length < 20) return false;
  return son.filter(Boolean).length / 20 >= 0.9;
}

/** Basit Leitner: yanlış → ertesi gün, doğru → 2 gün, tekrar doğru → 4 gün. */
export function sonrakiTekrar(kutu, dogruMu) {
  if (!dogruMu) return { kutu: 0, gun: 1 };
  return kutu === 0 ? { kutu: 1, gun: 2 } : { kutu: 2, gun: 4 };
}

/** Günlük kota; hangisi önce dolduysa nedenini döner, dolmadıysa null. */
export function kotaNedeni({ token, saniye }) {
  if (token >= GUNLUK_TOKEN_SINIRI) return 'token';
  if (saniye >= GUNLUK_SANIYE_SINIRI) return 'sure';
  return null;
}
