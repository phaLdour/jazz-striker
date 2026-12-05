// Theory bölümünün veri sözleşmesi (docs/TEORI_SPEC.md) ve doğrulayıcısı.
// İçerik dosyaları (konular_temel.js, konular_ileri.js) bu biçime uyar; motor ve ekran yalnız bunu okur.

/**
 * @typedef {{ n: string, at: number, d: number }} CalAdimi
 *   n: bilimsel nota adı ("C4" orta Do; "F#4", "Bb4" da olur), at/d saniye.
 */
/**
 * @typedef {{ k: string, [alan: string]: any }} Sekil
 *   k: SEKIL_TURLERI'nden biri; alanlar türe göre (spec tablosu).
 */
/**
 * @typedef {{ metin: string[], sekil: Sekil | null, cal: CalAdimi[] | null, sesOnce?: boolean }} Kart
 */
/**
 * @typedef {{
 *   tur: 'secim' | 'nota' | 'akor' | 'dizi' | 'dinle',
 *   soru: string, geri: number, neden: string,
 *   secenekler?: string[], cevap?: number, nota?: string, notalar?: string[],
 *   portreGoster?: boolean, sekil?: Sekil, cal?: CalAdimi[]
 * }} Kontrol
 */
/**
 * @typedef {{
 *   id: string, unite: string, sira: number, baslik: string, ozet: string,
 *   kartlar: Kart[], kontroller: Kontrol[], tekrar: Kontrol[]
 * }} Konu
 */
/** @typedef {{ tr: Record<string, string>, en: Record<string, string> }} TeoriMetinleri */

export const UNITELER = ['okuma', 'ritim', 'aralik', 'gam', 'akor', 'ileri'];
export const KONTROL_TURLERI = ['secim', 'nota', 'akor', 'dizi', 'dinle'];
export const SEKIL_TURLERI = [
  'porte', 'anahtar', 'harita', 'degerler', 'bolunme', 'nokta', 'susku', 'bag', 'olcu',
  'aralik', 'merdiven', 'klavye', 'isaret', 'nuans', 'gam', 'akor', 'yuruyus', 'ton',
];
/** Piyano tek oktav: piyanoyla cevaplanan türlerde notalar bu yedi taneden biri olmalı. */
export const PIYANO_NOTALARI = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4'];
export const METIN_SINIRI = 110;

/** "F#4", "Bb3", "C4" gibi bilimsel nota adı mı? (ses ve şekil için; piyano sınırı ayrı denetlenir) */
export const notaAdiGecerliMi = (n) => typeof n === 'string' && /^[A-G](#|b)?[0-8]$/.test(n);

const metinMi = (x) => typeof x === 'string' && x.length > 0;

/**
 * Konuyu sözleşmeye göre denetler; hata cümlelerinin listesini döner (boş liste = geçerli).
 * metinler verilirse her metin anahtarının TR ve EN karşılığı olduğu ve kart satırlarının ≤ 110 karakter olduğu da denetlenir.
 * @param {Konu} konu
 * @param {TeoriMetinleri} [metinler]
 * @returns {string[]}
 */
export function konuDogrula(konu, metinler) {
  const hatalar = [];
  const ad = konu?.id ?? '?';
  const hata = (yer, mesaj) => hatalar.push(`${ad} ${yer}: ${mesaj}`);
  if (!konu || typeof konu !== 'object') return ['konu nesne değil'];

  if (!metinMi(konu.id) || konu.id !== konu.id.toLowerCase()) hata('id', 'küçük harfli benzersiz kimlik gerekli');
  if (!UNITELER.includes(konu.unite)) hata('unite', `bilinmeyen ünite "${konu.unite}"`);
  if (!Number.isInteger(konu.sira) || konu.sira < 1) hata('sira', '1 ya da üstü tam sayı olmalı');

  // Metin anahtarlarını topla; sonunda TR ve EN'de var mı diye bakılır.
  const anahtarlar = new Map(); // anahtar → yer
  const anahtarEkle = (anahtar, yer, { sinir = false } = {}) => {
    if (!metinMi(anahtar)) return hata(yer, 'metin anahtarı boş');
    anahtarlar.set(anahtar, { yer, sinir });
  };
  anahtarEkle(konu.baslik, 'baslik');
  anahtarEkle(konu.ozet, 'ozet');

  const kartlar = Array.isArray(konu.kartlar) ? konu.kartlar : [];
  if (!Array.isArray(konu.kartlar) || kartlar.length < 1) hata('kartlar', 'en az bir anlatım kartı gerekli');
  kartlar.forEach((kart, i) => {
    const yer = `kart ${i}`;
    if (!Array.isArray(kart?.metin) || kart.metin.length < 1 || kart.metin.length > 2) hata(yer, 'metin 1–2 satırlık dizi olmalı');
    else kart.metin.forEach((m, j) => anahtarEkle(m, `${yer} metin ${j}`, { sinir: true }));
    if (kart?.sekil != null) sekilDogrula(kart.sekil, `${yer} sekil`, hata, anahtarEkle);
    if (kart?.cal != null) calDogrula(kart.cal, `${yer} cal`, hata);
    if (kart?.sesOnce && !(Array.isArray(kart.cal) && kart.cal.length)) hata(yer, 'sesOnce kartında cal olmalı');
  });

  const kontrolDenetle = (kontrol, yer) => {
    if (!kontrol || typeof kontrol !== 'object') return hata(yer, 'kontrol nesne değil');
    if (!KONTROL_TURLERI.includes(kontrol.tur)) return hata(yer, `bilinmeyen tür "${kontrol.tur}"`);
    anahtarEkle(kontrol.soru, `${yer} soru`);
    anahtarEkle(kontrol.neden, `${yer} neden`);
    if (!Number.isInteger(kontrol.geri) || kontrol.geri < 0 || kontrol.geri >= kartlar.length) {
      hata(yer, `geri (${kontrol.geri}) kart sınırının dışında (0–${kartlar.length - 1})`);
    }
    if (kontrol.tur === 'secim' || kontrol.tur === 'dinle') {
      const sec = kontrol.secenekler;
      if (!Array.isArray(sec) || sec.length < 2) hata(yer, 'en az iki seçenek gerekli');
      else {
        sec.forEach((s, j) => anahtarEkle(s, `${yer} secenek ${j}`));
        if (!Number.isInteger(kontrol.cevap) || kontrol.cevap < 0 || kontrol.cevap >= sec.length) hata(yer, `cevap (${kontrol.cevap}) geçerli seçenek indeksi değil`);
        if (new Set(sec).size !== sec.length) hata(yer, 'aynı seçenek iki kez var');
      }
    }
    if (kontrol.tur === 'dinle' && !(Array.isArray(kontrol.cal) && kontrol.cal.length)) hata(yer, 'dinle sorusunda cal gerekli');
    if (kontrol.cal != null) calDogrula(kontrol.cal, `${yer} cal`, hata);
    if (kontrol.sekil != null) sekilDogrula(kontrol.sekil, `${yer} sekil`, hata, anahtarEkle);
    if (kontrol.tur === 'nota' && !PIYANO_NOTALARI.includes(kontrol.nota)) hata(yer, `nota "${kontrol.nota}" C4–B4 içinde değil`);
    if (kontrol.tur === 'akor' || kontrol.tur === 'dizi') {
      const n = kontrol.notalar;
      if (!Array.isArray(n) || n.length < 2) hata(yer, 'en az iki nota gerekli');
      else {
        for (const nota of n) if (!PIYANO_NOTALARI.includes(nota)) hata(yer, `nota "${nota}" C4–B4 içinde değil`);
        if (kontrol.tur === 'akor' && new Set(n.map((x) => x[0])).size !== n.length) hata(yer, 'akorda aynı harf iki kez var');
      }
    }
  };

  const kontroller = Array.isArray(konu.kontroller) ? konu.kontroller : [];
  if (!Array.isArray(konu.kontroller) || kontroller.length < 1) hata('kontroller', 'en az bir soru gerekli');
  kontroller.forEach((k, i) => kontrolDenetle(k, `kontrol ${i}`));
  if (konu.tekrar != null && !Array.isArray(konu.tekrar)) hata('tekrar', 'dizi olmalı');
  (Array.isArray(konu.tekrar) ? konu.tekrar : []).forEach((k, i) => kontrolDenetle(k, `tekrar ${i}`));

  if (metinler) {
    for (const [anahtar, { yer, sinir }] of anahtarlar) {
      for (const dil of ['tr', 'en']) {
        const metin = metinler[dil]?.[anahtar];
        if (!metinMi(metin)) hata(yer, `"${anahtar}" ${dil.toUpperCase()} metni yok`);
        else if (sinir && metin.length > METIN_SINIRI) hata(yer, `"${anahtar}" ${dil.toUpperCase()} ${metin.length} karakter (en çok ${METIN_SINIRI})`);
      }
    }
  }
  return hatalar;
}

function calDogrula(cal, yer, hata) {
  if (!Array.isArray(cal) || cal.length < 1) return hata(yer, 'boş olmayan dizi olmalı');
  cal.forEach((adim, i) => {
    if (!notaAdiGecerliMi(adim?.n)) hata(`${yer} ${i}`, `nota adı geçersiz "${adim?.n}"`);
    if (!(Number.isFinite(adim?.at) && adim.at >= 0)) hata(`${yer} ${i}`, 'at ≥ 0 sayı olmalı');
    if (!(Number.isFinite(adim?.d) && adim.d > 0)) hata(`${yer} ${i}`, 'd > 0 sayı olmalı');
  });
}

/** Şekil türü bilinir mi ve nota alanları okunur mu (çizimde sessizce yanlış nota çıkmasın). */
function sekilDogrula(sekil, yer, hata, anahtarEkle) {
  if (!sekil || typeof sekil !== 'object') return hata(yer, 'şekil nesne değil');
  if (!SEKIL_TURLERI.includes(sekil.k)) return hata(yer, `bilinmeyen şekil türü "${sekil.k}"`);
  const notaDenetle = (n, alan) => { if (!notaAdiGecerliMi(n)) hata(yer, `${alan} nota adı geçersiz "${n}"`); };
  if (sekil.k === 'porte') {
    for (const [i, nota] of (sekil.notalar ?? []).entries()) {
      notaDenetle(typeof nota === 'string' ? nota : nota?.n, `notalar ${i}`);
      // etiket metin anahtarıysa (true değilse) çevirisi de olmalı
      if (typeof nota?.etiket === 'string' && nota.etiket.includes('.')) anahtarEkle(nota.etiket, `${yer} etiket ${i}`);
    }
  }
  if (sekil.k === 'aralik') { notaDenetle(sekil.den, 'den'); notaDenetle(sekil.ye, 'ye'); }
  if (sekil.k === 'isaret' && sekil.n != null) notaDenetle(sekil.n, 'n');
  if ((sekil.k === 'anahtar' || sekil.k === 'harita') && sekil.tur != null && !['sol', 'fa'].includes(sekil.tur)) hata(yer, `anahtar türü "${sekil.tur}"`);
  if (sekil.k === 'akor' && !metinMi(sekil.ad)) hata(yer, 'akor adı gerekli');
  if (sekil.k === 'yuruyus' && !(Array.isArray(sekil.akorlar) && sekil.akorlar.length)) hata(yer, 'akorlar gerekli');
}
