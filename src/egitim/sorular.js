// Bulmaca ve test sorularının üretimi. Doğru cevaplar HER ZAMAN teori.js'ten gelir.
import {
  AKORLAR, TUM_NOTALAR, akorKur, akoruTani, eksikNota, majorMinor, aralikSorusu, aralikCiftleri,
  akorNotalari, notayiAyir, finalSorusu,
} from './teori.js';

/** Metinden tohum üretip yinelenebilir rastgele sayı üreteci döner (mulberry32). */
export function tohumluRng(metin) {
  let h = 1779033703;
  for (const c of String(metin)) h = Math.imul(h ^ c.charCodeAt(0), 3432918353) << 13 | h >>> 19;
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates; özgün diziyi bozmaz. */
export function karistir(dizi, rng = Math.random) {
  const kopya = [...dizi];
  for (let i = kopya.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [kopya[i], kopya[j]] = [kopya[j], kopya[i]];
  }
  return kopya;
}

export const notaSorulari = (notalar) => notalar.map((nota) => ({
  id: `nota-${nota}`, tur: 'nota-adi', nota, portre: [nota], dogru: notayiAyir(nota).harf,
}));

export const aralikSorulariUret = (ciftler) => ciftler.map(([n1, n2]) => ({
  ...aralikSorusu(n1, n2), id: `aralik-${n1}-${n2}`, portre: [n1, n2],
}));

/** Her akor için seçilen soru türleri; eksik-nota her indeks için ayrı soru olur. */
export function akorSorulari(akorlar, turler) {
  const sorular = [];
  for (const ad of akorlar) {
    const notalar = akorNotalari(ad);
    if (turler.includes('akor-kur')) sorular.push({ ...akorKur(ad), id: `akor-kur-${ad}`, portre: [] });
    if (turler.includes('akor-tani')) sorular.push({ ...akoruTani(ad), id: `akor-tani-${ad}`, portre: notalar });
    if (turler.includes('major-minor')) sorular.push({ ...majorMinor(ad), id: `major-minor-${ad}`, portre: notalar });
    if (turler.includes('eksik-nota')) {
      AKORLAR[ad].notalar.forEach((_, i) => {
        // Eksik nota portrede çizilmez; çizilirse cevap ekranda görünür.
        const portre = notalar.filter((_, j) => j !== i);
        sorular.push({ ...eksikNota(ad, i), id: `eksik-nota-${ad}-${i}`, portre, eksikIndeks: i });
      });
    }
  }
  return sorular;
}

export const finalKapisi = () => ({ ...finalSorusu(), id: 'final', portre: [] });

const UCLULER = aralikCiftleri().filter(([a, b]) => aralikSorusu(a, b).dogru === 'uclu');
const BESLILER = aralikCiftleri().filter(([a, b]) => aralikSorusu(a, b).dogru === 'besli');
export const TUM_ARALIKLAR = { uclu: UCLULER, besli: BESLILER };

// ---- 30 soruluk "Kendini sına" testi ----

// Bölüm (a): 13 notanın hepsi + sol anahtarı çizgi notalarından 7 tane daha (20 soru).
const TEST_NOTALARI = [...TUM_NOTALAR, 'E4', 'G4', 'B4', 'D5', 'F5', 'F4', 'A4'];
// Bölüm (b): 2 aralık + 4 akor adı + 4 majör/minör.
const TEST_ARALIKLARI = [['E4', 'G4'], ['D4', 'A4']];
const TEST_AKOR_ADLARI = ['G', 'Dm', 'F', 'Em'];
const TEST_MAJOR_MINOR = ['C', 'Am', 'F', 'Em'];

/** Test soruları sabit bir kümedir; her çözümde aynı zorlukta olsun diye yalnız sırası (tohuma göre) değişir. */
export function testSorulari() {
  const notalar = TEST_NOTALARI.map((nota, i) => ({ ...notaSorulari([nota])[0], id: `t-nota-${i + 1}`, bolum: 'a' }));
  const bolumB = [
    ...aralikSorulariUret(TEST_ARALIKLARI),
    ...akorSorulari(TEST_AKOR_ADLARI, ['akor-tani']),
    ...akorSorulari(TEST_MAJOR_MINOR, ['major-minor']),
  ].map((s, i) => ({ ...s, id: `t-b-${i + 1}`, bolum: 'b' }));
  return [...notalar, ...bolumB];
}

/** Bölümler kendi içinde karışır; (a) önce, (b) sonra gelir. Aynı tur+kod hep aynı sırayı verir. */
export function testSirasi(tur, kod) {
  const rng = tohumluRng(`${tur}-${kod}`);
  const tum = testSorulari();
  return [...karistir(tum.filter((s) => s.bolum === 'a'), rng), ...karistir(tum.filter((s) => s.bolum === 'b'), rng)];
}
