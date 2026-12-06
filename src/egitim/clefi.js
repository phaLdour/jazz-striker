// Clefi: kurallı açıklama ve ipucu. Bilgi teori.js'ten hesaplanır; yapay zekâ en fazla cümleyi sadeleştirir.
import { AKORLAR, TUM_NOTALAR, portreYeri, notayiAyir, akorNotalari, frekans } from './teori.js';
import { cevir, notaEtiketi } from './dil.js';
import { akorEtiketi, gamEtiketi } from './testAkisi.js';

const harf = (nota) => notayiAyir(nota).harf;
const dizi = (notalar, ayar) => notalar.map((n) => notaEtiketi(harf(n), ayar)).join(' – ');

/** Portrede iki nota arasındaki (iki uç dahil) notalar, alttan üste. */
function aradakiNotalar(n1, n2) {
  const [a, b] = [TUM_NOTALAR.indexOf(n1), TUM_NOTALAR.indexOf(n2)].sort((x, y) => x - y);
  return TUM_NOTALAR.slice(a, b + 1);
}

function notaYeri(nota, ayar) {
  const yer = portreYeri(nota);
  const anahtar = yer.tur === 'cizgi' || yer.tur === 'aralik' ? `yer.${yer.tur}` : `yer.${yer.tur}.${yer.yon}`;
  return cevir(ayar.dil, anahtar, { sayi: yer.sayi });
}

/** Kök ile ortadaki nota arası yarım ses; majör/minör ayrımının dayanağı (frekans oranından). */
export function kokOrtaYarimSes(akor) {
  const [kok, orta] = akorNotalari(akor);
  return Math.round(12 * Math.log2(frekans(orta) / frekans(kok)));
}

const akorDegiskenleri = (akor, ayar) => ({
  akor: akorEtiketi(akor, ayar), notalar: AKORLAR[akor].notalar.map((h) => notaEtiketi(h, ayar)).join(' – '),
  kok: notaEtiketi(AKORLAR[akor].notalar[0], ayar), yarim: kokOrtaYarimSes(akor),
});

// Tür başına: ipucu (cevabı söylemez) ve açıklama (doğru cevapla, yanlıştan sonra ya da 3. takılmada).
/** @type {Record<import('./testAkisi.js').SoruTuru, { ipucu: Function, aciklama: Function }>} */
const KURALLAR = {
  'nota-adi': {
    ipucu: (s, seviye, ayar) => (seviye === 1 ? notaYeri(s.nota, ayar)
      : `${notaYeri(s.nota, ayar)} ${cevir(ayar.dil, 'ipucu.nota', { alt: notaEtiketi('E', ayar) })}`),
    aciklama: (s, ayar) => cevir(ayar.dil, 'aciklama.nota', { yer: notaYeri(s.nota, ayar), ad: notaEtiketi(s.dogru, ayar) }),
  },
  aralik: {
    ipucu: (s, _, ayar) => cevir(ayar.dil, 'ipucu.aralik'),
    aciklama: (s, ayar) => {
      const notalar = aradakiNotalar(s.nota1, s.nota2);
      return cevir(ayar.dil, 'aciklama.aralik', { dizi: dizi(notalar, ayar), sayi: notalar.length, cevap: cevir(ayar.dil, s.dogru).toLocaleLowerCase(ayar.dil) });
    },
  },
  'akor-tani': {
    ipucu: (s, _, ayar) => cevir(ayar.dil, 'ipucu.akor', akorDegiskenleri(s.dogru, ayar)),
    aciklama: (s, ayar) => cevir(ayar.dil, 'aciklama.akor', akorDegiskenleri(s.dogru, ayar)),
  },
  'akor-kur': {
    ipucu: (s, _, ayar) => cevir(ayar.dil, 'ipucu.akor', akorDegiskenleri(s.akor, ayar)),
    aciklama: (s, ayar) => cevir(ayar.dil, 'aciklama.akor', akorDegiskenleri(s.akor, ayar)),
  },
  'eksik-nota': {
    ipucu: (s, _, ayar) => cevir(ayar.dil, 'ipucu.akor', akorDegiskenleri(s.akor, ayar)),
    aciklama: (s, ayar) => cevir(ayar.dil, 'aciklama.akor', akorDegiskenleri(s.akor, ayar)),
  },
  'major-minor': {
    ipucu: (s, _, ayar) => cevir(ayar.dil, 'ipucu.karakter', akorDegiskenleri(s.akor, ayar)),
    aciklama: (s, ayar) => cevir(ayar.dil, 'aciklama.karakter', {
      ...akorDegiskenleri(s.akor, ayar), cevap: cevir(ayar.dil, s.dogru).toLocaleLowerCase(ayar.dil),
    }),
  },
  'nota-dizisi': {
    ipucu: (s, _, ayar) => cevir(ayar.dil, 'ipucu.dizi'),
    aciklama: (s, ayar) => dizi(s.notalar, ayar),
  },
  'gam-cal': {
    ipucu: (s, _, ayar) => cevir(ayar.dil, 'ipucu.gam'),
    aciklama: (s, ayar) => cevir(ayar.dil, 'aciklama.gam', { gam: gamEtiketi(s.gam, ayar), notalar: s.dogru.map((h) => notaEtiketi(h, ayar)).join(' – ') }),
  },
  'gam-akor': {
    ipucu: (s, _, ayar) => cevir(ayar.dil, 'ipucu.gamAkor', { basamak: s.basamak }),
    aciklama: (s, ayar) => cevir(ayar.dil, 'aciklama.akor', akorDegiskenleri(s.dogru, ayar)),
  },
  final: {
    ipucu: (s, _, ayar) => cevir(ayar.dil, 'ipucu.akor', akorDegiskenleri(s.dogru[0].akor, ayar)),
    aciklama: (s, ayar) => cevir(ayar.dil, 'aciklama.final', {
      dizi: s.dogru.map((a) => `${akorEtiketi(a.akor, ayar)}: ${a.notalar.map((h) => notaEtiketi(h, ayar)).join('-')}`).join(' → '),
    }),
  },
};

/** Yanlış cevaptan sonra gösterilen kısa açıklama (doğru cevap teori.js'ten). */
export const aciklama = (soru, ayar) => KURALLAR[soru.tur].aciklama(soru, ayar);

/**
 * Takılma sayısına göre yardım: 1–2 ipucu (cevabı söylemez), 3 ve sonrası adım adım çözüm.
 * Nota sorusunda adım adım: alt çizgiden notaya kadar sayma.
 */
export function ipucu(soru, takilma, ayar) {
  if (takilma >= 3) {
    if (soru.tur !== 'nota-adi') return aciklama(soru, ayar);
    // Sayma hep alt çizgiden (Mi4) başlar; Do4/Re4 gibi aşağıdaki notalarda dizi aşağı doğru gider.
    const yol = aradakiNotalar('E4', soru.nota);
    if (soru.nota !== 'E4' && yol[0] === soru.nota) yol.reverse();
    return cevir(ayar.dil, 'adim.nota', { dizi: dizi(yol, ayar), ad: notaEtiketi(soru.dogru, ayar) });
  }
  return KURALLAR[soru.tur].ipucu(soru, takilma, ayar);
}

// Konu filtresi modelden ÖNCE çalışır: konu dışı soru modele hiç gitmez.
// Tek heceli nota adları (do, mi, la…) ve time/day/key/line gibi gündelik sözcükler bilerek yok:
// "Hava güzel mi?" ya da "what do you think" filtreyi delmesin. Nota adı soran "Do notası" yine "notası"yla geçer.
const KONU_KELIMELERI = new Set([
  'nota', 'notalar', 'notası', 'notanın', 'notayı', 'note', 'notes', 'akor', 'akoru', 'akorlar', 'chord', 'chords',
  'aralık', 'interval', 'üçlü', 'third', 'beşli', 'fifth', 'majör', 'major', 'minör', 'minor',
  'portre', 'porte', 'staff', 'çizgi', 'anahtar', 'anahtarı', 'clef', 'diyez', 'bemol',
  'piyano', 'piano', 'tuş', 'bulmaca', 'puzzle', 'kapı', 'door', 'kilit', 'lock', 'şifre', 'ipucu', 'hint', 'takıldım', 'stuck',
  'ayar', 'ayarlar', 'settings', 'dil', 'language', 'kota', 'quota', 'süre', 'ilerleme', 'progress',
]);
const AKOR_SEMBOLU = /(?:^|[^\p{L}])(Am|Dm|Em|C|F|G)(?![\p{L}])/u;
// Küçük harfle yazılan akorlar ("am akoru", "c akoru") ve adıyla yazılanlar ("la minör", "C major").
// Küçük harfli sembol yalnız ardından akor/chord gelirse sayılır: "I am stuck" akor sorusu değildir.
const KUCUK_AKOR = /(?:^|[^\p{L}])(am|dm|em|[cfg])\s+(?:akor|chord)/iu;
const AKOR_ADI = [
  [/\bla\s+min[öo]r|\ba\s+minor/iu, 'Am'], [/\bre\s+min[öo]r|\bd\s+minor/iu, 'Dm'], [/\bmi\s+min[öo]r|\be\s+minor/iu, 'Em'],
  [/\bdo\s+maj[öo]r|\bc\s+major/iu, 'C'], [/\bfa\s+maj[öo]r|\bf\s+major/iu, 'F'], [/\bsol\s+maj[öo]r|\bg\s+major/iu, 'G'],
];

/** Metinde sorulan akoru bulur (Am, am, "la minör", "C major"…); yoksa null. */
export function akorBulMetin(metin) {
  const buyuk = AKOR_SEMBOLU.exec(metin)?.[1];
  if (buyuk) return buyuk;
  const kucuk = KUCUK_AKOR.exec(metin);
  if (kucuk) return kucuk[1].length === 2 ? kucuk[1][0].toUpperCase() + 'm' : kucuk[1].toUpperCase();
  return AKOR_ADI.find(([kalip]) => kalip.test(metin))?.[1] ?? null;
}

export function konuIcindeMi(metin) {
  if (akorBulMetin(metin)) return true;
  return metin.toLocaleLowerCase('tr').split(/[^\p{L}]+/u).some((kelime) => KONU_KELIMELERI.has(kelime));
}

/**
 * Serbest soruya cevap türü ve metni. Sıra: konu filtresi → uygulama bilgisi → akor tablosu → açık bulmacaya ipucu.
 * @returns {{ tur: 'konu-disi' | 'bilgi' | 'ipucu', metin: string }}
 */
export function clefiCevap(soruMetni, { soru = null, takilma = 1, ayar }) {
  if (!konuIcindeMi(soruMetni)) return { tur: 'konu-disi', metin: cevir(ayar.dil, 'konuDisi', { emoji: '🎵' }) };
  const kucuk = soruMetni.toLocaleLowerCase('tr');
  if (/ayar|settings|dil|language/.test(kucuk)) return { tur: 'bilgi', metin: cevir(ayar.dil, 'clefiAyar') };
  const akor = akorBulMetin(soruMetni);
  // Sorulan akor açık bulmacanın cevabıysa notalarını söylemek cevabı verir: o zaman ipucu.
  const cevabiVerir = soru && (soru.akor === akor || soru.dogru === akor);
  if (akor && !cevabiVerir) return { tur: 'bilgi', metin: cevir(ayar.dil, 'aciklama.akor', akorDegiskenleri(akor, ayar)) };
  if (soru) return { tur: 'ipucu', metin: ipucu(soru, takilma, ayar) };
  return { tur: 'bilgi', metin: cevir(ayar.dil, 'clefiGenel') };
}

/**
 * Theory sorusu için ipucu (cevabı hemen söylemez): 1. ve 2. takılmada ilgili anlatım kartının satırları,
 * 3. takılmadan sonra sorunun düzeltme cümlesi (çözüm). Bilgi içerik dosyasından gelir; uydurulmaz.
 */
export function teoriIpucu(oge, takilma, dil) {
  const kart = oge?.kartlar?.[oge.kontrol?.geri];
  const satirlar = Array.isArray(kart?.metin) ? kart.metin : [];
  if (takilma >= 3 || !satirlar.length) return cevir(dil, 'clefi.cozum', { metin: cevir(dil, oge.kontrol.neden) });
  return cevir(dil, 'clefi.hatirla', { metin: cevir(dil, satirlar[Math.min(takilma, satirlar.length) - 1]) });
}
