// Cevap anahtarı: ön/son test ve 7 günlük planın tüm soruları, doğru cevaplarıyla tek tablo.
// Cevaplar sorunun teori.js'ten gelen `dogru` alanından okunur; elle yazılmış cevap yoktur.
import { testSorulari } from './sorular.js';
import { GUN_PLANI, SON_GUN } from './plan.js';
import { soruMetni, dogruCevapEtiketi } from './testAkisi.js';
import { notayiAyir } from './teori.js';
import { notaEtiketi } from './dil.js';

// Öğretmen kontrolü için okunur biçim: Türkçe, harf ve solfej birlikte ("Mi4 (E4)").
const AYAR = { dil: 'tr', sistem: 'solfej' };
const HARF_AYARI = { dil: 'tr', sistem: 'harf' };
const notaMetni = (nota) => {
  const { harf, oktav } = notayiAyir(nota);
  return `${notaEtiketi(harf, AYAR)}${oktav} (${nota})`;
};

const satir = (kaynak, soru) => ({
  kaynak,
  id: soru.id,
  tur: soru.tur,
  portre: (soru.portre ?? []).map(notaMetni).join(', ') || '—',
  soru: soruMetni(soru, AYAR),
  dogru: `${dogruCevapEtiketi(soru, AYAR)} / ${dogruCevapEtiketi(soru, HARF_AYARI)}`,
});

/** Test (30) + gün/kart bulmacaları; sıra: test, sonra gün 1…7. */
export function cevapAnahtariSatirlari() {
  const satirlar = testSorulari().map((s) => satir(`Test (${s.bolum})`, s));
  for (let gun = 1; gun <= SON_GUN; gun++) {
    const { gruplar, final } = GUN_PLANI[gun];
    gruplar.forEach((sorular, i) => sorular.forEach((s) => satirlar.push(satir(`Gün ${gun} · Kart ${i + 1}`, s))));
    if (final) satirlar.push(satir(`Gün ${gun} · Final`, final));
  }
  return satirlar;
}

const hucre = (metin) => String(metin).replaceAll('|', '/');

/** Markdown tablosu; docs/TheoryEDU_Cevap_Anahtari.md bununla üretilir. */
export function cevapAnahtariMarkdown(satirlar = cevapAnahtariSatirlari()) {
  const baslik = '| Kaynak | Soru no | Portredeki notalar | Soru | Doğru cevap (solfej / harf) |\n|---|---|---|---|---|';
  const govde = satirlar.map((s) => `| ${[s.kaynak, s.id, s.portre, s.soru, s.dogru].map(hucre).join(' | ')} |`);
  return [baslik, ...govde].join('\n');
}
