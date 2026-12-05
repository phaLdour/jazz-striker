// Theory dersinin akışı: saf durum makinesi (DOM yok, test edilebilir). Önce GÖSTER (kartlar), sonra SOR (kontroller).
// Yanlış cevap kuyruğun sonuna döner; konu yalnız bütün sorular doğru yapılınca biter.
// Puan "ilk denemede doğru" sayısıdır: tekrar denemeyle gelen doğru konuyu bitirir ama puana girmez.

/** @typedef {import('./sema.js').Konu} Konu */
/** @typedef {import('./sema.js').Kontrol} Kontrol */
/**
 * @typedef {{ no: number, kontrol: Kontrol, kaynak: 'konu' | 'tekrar', konuId: string, kartlar: any[] }} KuyrukOgesi
 * kartlar: sorunun ait olduğu konunun kartları (tekrar sorusunun `geri` kartı kendi konusundan gelir).
 */
/**
 * @typedef {{
 *   konuId: string, asama: 'kart' | 'kontrol' | 'bitti', kartSira: number, kartSayisi: number,
 *   kuyruk: KuyrukOgesi[], toplam: number, denenen: number[], ilkDenemeDogru: number, cozulen: number,
 * }} DersDurumu
 */

/** Kontrol aşamasına karışan tekrar sorusu sayısı (havuz yeterliyse). */
export const TEKRAR_SAYISI = 2;

/** "E4", "e", "Mi"… değil: yalnız harf düzeyi; "F#4" → "F#". Piyano cevabı harf, veri bilimsel adla gelir. */
export const harfi = (nota) => {
  const govde = String(nota ?? '').replace(/-?\d+$/, '');
  return govde.charAt(0).toUpperCase() + govde.slice(1);
};

const harfKumesi = (dizi) => [...new Set(dizi.map(harfi))].sort().join();

/**
 * Cevap doğru mu? secim/dinle: seçenek indeksi; nota: tek harf; akor: küme (sıra önemsiz, harf düzeyinde);
 * dizi: sıralı harfler. Bozuk cevap yanlış sayılır, hata fırlatmaz.
 */
export function cevapDogruMu(kontrol, cevap) {
  switch (kontrol?.tur) {
    case 'secim':
    case 'dinle':
      return Number.isInteger(cevap) && cevap === kontrol.cevap;
    case 'nota':
      return typeof cevap === 'string' && harfi(cevap) === harfi(kontrol.nota);
    case 'akor':
      return Array.isArray(cevap) && cevap.length === kontrol.notalar.length && harfKumesi(cevap) === harfKumesi(kontrol.notalar)
        && new Set(cevap.map(harfi)).size === cevap.length;
    case 'dizi':
      return Array.isArray(cevap) && cevap.map(harfi).join() === kontrol.notalar.map(harfi).join();
    default:
      return false;
  }
}

/**
 * Havuzdan en çok `adet` tekrar sorusu seçer (bu konunun kendi soruları hariç). Havuz öğesi ya
 * `{ konuId, kontrol, kartlar }` ya da düz Kontrol olabilir. `rastgele` testte sabitlenir.
 */
export function tekrarSec(havuz, konuId, adet = TEKRAR_SAYISI, rastgele = Math.random) {
  const adaylar = (Array.isArray(havuz) ? havuz : [])
    .map((o) => (o && o.kontrol ? o : { kontrol: o, konuId: null, kartlar: null }))
    .filter((o) => o.kontrol && o.konuId !== konuId);
  // Fisher–Yates; rastgele() [0,1) dışına çıkarsa sınırda tutulur.
  for (let i = adaylar.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.max(0, Math.floor(rastgele() * (i + 1))));
    [adaylar[i], adaylar[j]] = [adaylar[j], adaylar[i]];
  }
  return adaylar.slice(0, Math.max(0, adet));
}

/**
 * Dersi başlatır. Kontrol kuyruğu: konunun soruları sırayla, araya en çok 2 tekrar sorusu (biri ortada, biri sonda).
 * @param {Konu} konu
 * @param {{ tekrarHavuzu?: any[], rastgele?: () => number, tekrarSayisi?: number }} [secenek]
 * @returns {DersDurumu}
 */
export function dersBaslat(konu, { tekrarHavuzu = [], rastgele = Math.random, tekrarSayisi = TEKRAR_SAYISI } = {}) {
  if (!konu || !Array.isArray(konu.kartlar) || !Array.isArray(konu.kontroller)) throw new TypeError('dersBaslat: geçerli konu gerekli');
  const kendi = konu.kontroller.map((kontrol) => ({ kontrol, kaynak: 'konu', konuId: konu.id, kartlar: konu.kartlar }));
  const tekrarlar = tekrarSec(tekrarHavuzu, konu.id, tekrarSayisi, rastgele)
    .map((o) => ({ kontrol: o.kontrol, kaynak: 'tekrar', konuId: o.konuId, kartlar: o.kartlar ?? null }));
  const dizilim = [...kendi];
  if (tekrarlar[0]) dizilim.splice(Math.ceil(kendi.length / 2), 0, tekrarlar[0]);
  if (tekrarlar[1]) dizilim.push(tekrarlar[1]);
  const kuyruk = dizilim.map((o, no) => ({ no, ...o }));
  return {
    konuId: konu.id,
    asama: konu.kartlar.length ? 'kart' : kuyruk.length ? 'kontrol' : 'bitti',
    kartSira: 0,
    kartSayisi: konu.kartlar.length,
    kuyruk,
    toplam: kuyruk.length,
    denenen: [],
    ilkDenemeDogru: 0,
    cozulen: 0,
  };
}

/** Kart aşamasında bir sonraki karta geçer; son karttan sonra kontrol aşaması başlar. Diğer aşamalarda değişmez. */
export function ileri(durum) {
  if (durum.asama !== 'kart') return durum;
  const kartSira = durum.kartSira + 1;
  if (kartSira < durum.kartSayisi) return { ...durum, kartSira };
  return { ...durum, kartSira: durum.kartSayisi - 1, asama: durum.kuyruk.length ? 'kontrol' : 'bitti' };
}

/** Şu anki kart (kart aşamasında) — konudan okunur. */
export const simdikiKart = (konu, durum) => (durum.asama === 'kart' ? konu.kartlar[durum.kartSira] ?? null : null);

/** Şu anki soru (kontrol aşamasında kuyruğun başı). */
export const simdikiSoru = (durum) => (durum.asama === 'kontrol' ? durum.kuyruk[0] ?? null : null);

/**
 * Kuyruğun başındaki soruyu cevaplar.
 * Doğru: soru kuyruktan çıkar (ilk denemeyse puana eklenir); kuyruk boşalınca 'bitti'.
 * Yanlış: soru kuyruğun SONUNA gider; `neden` (düzeltme) ve `geriKart` (yeniden gösterilecek kart) döner.
 * @returns {{ durum: DersDurumu, dogru: boolean, neden: string | null, geriKart: any | null, oge: KuyrukOgesi | null }}
 */
export function cevapla(durum, cevap) {
  const oge = simdikiSoru(durum);
  if (!oge) return { durum, dogru: false, neden: null, geriKart: null, oge: null };
  const dogru = cevapDogruMu(oge.kontrol, cevap);
  const ilkDeneme = !durum.denenen.includes(oge.no);
  const denenen = ilkDeneme ? [...durum.denenen, oge.no] : durum.denenen;
  const [, ...kalan] = durum.kuyruk;
  if (dogru) {
    const yeni = {
      ...durum,
      denenen,
      kuyruk: kalan,
      cozulen: durum.cozulen + 1,
      ilkDenemeDogru: durum.ilkDenemeDogru + (ilkDeneme ? 1 : 0),
      asama: kalan.length ? 'kontrol' : 'bitti',
    };
    return { durum: yeni, dogru: true, neden: null, geriKart: null, oge };
  }
  const geriKart = oge.kartlar?.[oge.kontrol.geri] ?? null;
  return { durum: { ...durum, denenen, kuyruk: [...kalan, oge] }, dogru: false, neden: oge.kontrol.neden, geriKart, oge };
}

/** Bitti ekranının sonucu: ilk denemede doğru / toplam soru. */
export const dersSonucu = (durum) => ({ ilkDenemeDogru: durum.ilkDenemeDogru, toplam: durum.toplam, bitti: durum.asama === 'bitti' });
