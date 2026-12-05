// Soru metni, seçenekler ve cevap kontrolü. Doğru cevap hep sorunun teori.js'ten gelen `dogru` alanıdır.
import { AKORLAR, NOTA_HARFLERI } from './teori.js';
import { cevir, notaEtiketi, akorEtiketi as dilliAkorEtiketi, VARSAYILAN_AYAR } from './dil.js';

/** @typedef {'nota-adi' | 'aralik' | 'akor-tani' | 'major-minor' | 'eksik-nota' | 'akor-kur' | 'final' | 'nota-dizisi' | 'gam-cal' | 'gam-akor'} SoruTuru */
/** @typedef {'secim' | 'piyano'} GirisTuru */

/** "Fa majör (F)"; kök ve karakter teori.js'teki akor tablosundan okunur. */
export function akorEtiketi(ad, ayar = VARSAYILAN_AYAR) {
  const { notalar, karakter } = AKORLAR[ad];
  return dilliAkorEtiketi(ad, karakter, notalar[0], ayar);
}

/** "Do majör gamı" / "C major scale". */
export const gamEtiketi = (ad, ayar = VARSAYILAN_AYAR) => cevir(ayar.dil, 'gamEtiketi', { kok: notaEtiketi(ad, ayar) });

/** Sıralı girişte (nota dizisi, gam) basılan notalar sırasıyla tutulur. */
export const siraliGirisMi = (soru) => soru.tur === 'nota-dizisi' || soru.tur === 'gam-cal';

const notaDizisi = (harfler, ayar) => harfler.map((h) => (h ? notaEtiketi(h, ayar) : '?')).join(' – ');
const ikiSecenek = (a, b) => (ayar) => [a, b].map((deger) => ({ deger, etiket: cevir(ayar.dil, deger) }));

// Her tür kapalı kümede: cevap nasıl girilir, metne hangi değişkenler girer, seçenekler neler.
/** @type {Record<SoruTuru, { giris: GirisTuru, degiskenler?: (soru: any, ayar: any) => object, secenekler?: (ayar: any) => { deger: string, etiket: string }[] }>} */
const SORU_TURLERI = {
  'nota-adi': {
    giris: 'secim',
    secenekler: (ayar) => NOTA_HARFLERI.map((harf) => ({ deger: harf, etiket: notaEtiketi(harf, ayar) })),
  },
  aralik: { giris: 'secim', secenekler: ikiSecenek('uclu', 'besli') },
  'akor-tani': {
    giris: 'secim',
    secenekler: (ayar) => Object.keys(AKORLAR).map((ad) => ({ deger: ad, etiket: akorEtiketi(ad, ayar) })),
  },
  'major-minor': { giris: 'secim', secenekler: ikiSecenek('major', 'minor') },
  'eksik-nota': { giris: 'piyano', degiskenler: (soru, ayar) => ({ notalar: notaDizisi(soru.notalar, ayar) }) },
  'akor-kur': { giris: 'piyano', degiskenler: (soru, ayar) => ({ akor: akorEtiketi(soru.akor, ayar) }) },
  'nota-dizisi': { giris: 'piyano' },
  'gam-cal': { giris: 'piyano', degiskenler: (soru, ayar) => ({ gam: gamEtiketi(soru.gam, ayar) }) },
  'gam-akor': {
    giris: 'secim',
    degiskenler: (soru, ayar) => ({ gam: gamEtiketi(soru.gam, ayar), basamak: soru.basamak, notalar: notaDizisi(soru.notalar, ayar) }),
    secenekler: (ayar) => Object.keys(AKORLAR).map((ad) => ({ deger: ad, etiket: akorEtiketi(ad, ayar) })),
  },
  final: {
    giris: 'piyano',
    degiskenler: (soru, ayar) => ({ akorlar: soru.dogru.map((a) => akorEtiketi(a.akor, ayar)).join(' → ') }),
  },
};

function turBilgisi(soru) {
  const bilgi = SORU_TURLERI[soru.tur];
  if (!bilgi) throw new Error(`Bilinmeyen soru türü: ${soru.tur}`);
  return bilgi;
}

export const girisTuru = (soru) => turBilgisi(soru).giris;

export function soruMetni(soru, ayar = VARSAYILAN_AYAR) {
  const { degiskenler } = turBilgisi(soru);
  return cevir(ayar.dil, `soru.${soru.tur}`, degiskenler ? degiskenler(soru, ayar) : {});
}

/** Seçmeli türlerin seçenekleri; piyano ile cevaplanan türde hata verir (yanlış arayüz kurulmasın). */
export function secenekler(soru, ayar = VARSAYILAN_AYAR) {
  const { secenekler: uret } = turBilgisi(soru);
  if (!uret) throw new Error(`Seçeneksiz tür: ${soru.tur}`);
  return uret(ayar);
}

const ayniKume = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

/**
 * Akor kurmada sıra önemsiz (aynı notalar yeter), final yürüyüşünde akor sırası önemli.
 * Diğer türlerde cevap tek değerdir.
 */
export function cevapDogruMu(soru, cevap) {
  if (soru.tur === 'akor-kur') return Array.isArray(cevap) && ayniKume(cevap, soru.dogru);
  if (siraliGirisMi(soru)) return Array.isArray(cevap) && cevap.join() === soru.dogru.join();
  if (soru.tur === 'final') {
    return Array.isArray(cevap) && cevap.length === soru.dogru.length
      && soru.dogru.every((akor, i) => Array.isArray(cevap[i]) && ayniKume(cevap[i], akor.notalar));
  }
  return soru.dogru === cevap;
}

/** Son test puanı: doğru sayısı, toplam ve yüzde (boş kayıtta 0). */
export function puanHesapla(kayitlar) {
  const dogru = kayitlar.filter((k) => k.dogru).length;
  return { dogru, toplam: kayitlar.length, yuzde: kayitlar.length ? Math.round((dogru / kayitlar.length) * 100) : 0 };
}

/** Doğru cevabın okunur hali (geri bildirimde "Doğru cevap: …"). */
export function dogruCevapEtiketi(soru, ayar = VARSAYILAN_AYAR) {
  if (soru.tur === 'akor-kur' || siraliGirisMi(soru)) return notaDizisi(soru.dogru, ayar);
  if (soru.tur === 'final') return soru.dogru.map((a) => notaDizisi(a.notalar, ayar)).join(' → ');
  if (soru.tur === 'eksik-nota') return notaEtiketi(soru.dogru, ayar);
  return secenekler(soru, ayar).find((s) => s.deger === soru.dogru).etiket;
}
