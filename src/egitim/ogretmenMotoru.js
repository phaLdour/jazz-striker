// Öğretme kuralları (DOM'suz). Günlük süre/kota sınırı yok: öğrenen istediği kadar çalışır.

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
