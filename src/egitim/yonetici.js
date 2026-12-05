// Yönetici sayfasının DOM'suz kuralları: PIN'li veri çekme, özet tablolar, CSV.
// PIN istemci koduna GÖMÜLMEZ: kullanıcı yazar, kontrol veritabanındaki egitim_yonetici_verisi(pin)
// fonksiyonunda (config/ klasöründeki egitim şeması) özetle yapılır.

/** Yönetici verisini PIN ile çeker. Ayar yoksa, PIN boşsa ya da yanıt hatalıysa Error fırlatır. */
export async function yoneticiVerisiGetir(pin, ortam = import.meta.env ?? {}, getir = fetch) {
  const { VITE_SUPABASE_URL: adres, VITE_SUPABASE_ANON_KEY: anahtar } = ortam;
  if (!adres || !anahtar) throw new Error('Veritabanı ayarı yok');
  if (!String(pin ?? '').trim()) throw new Error('PIN boş');
  const yanit = await getir(`${adres}/rest/v1/rpc/egitim_yonetici_verisi`, {
    method: 'POST',
    headers: { apikey: anahtar, Authorization: `Bearer ${anahtar}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin: String(pin) }),
  });
  if (!yanit.ok) throw new Error(yanit.status === 400 ? 'PIN hatalı' : `Sunucu hatası (${yanit.status})`);
  const veri = await yanit.json();
  return { testler: veri.testler ?? [], cevaplar: veri.cevaplar ?? [] };
}

const sirala = (dizi, ...alanlar) => [...dizi].sort((a, b) => {
  for (const alan of alanlar) {
    if (a[alan] < b[alan]) return -1;
    if (a[alan] > b[alan]) return 1;
  }
  return 0;
});

/** Her test için: katılımcı, tür (ön/son), tarih, doğru/toplam, yüzde, ortalama süre (ms). */
export function testOzetleri({ testler, cevaplar }) {
  return sirala(testler, 'katilimci_kodu', 'tarih').map((t) => {
    const buTest = cevaplar.filter((c) => c.test_id === t.id);
    const dogru = buTest.filter((c) => c.dogru).length;
    const toplamMs = buTest.reduce((s, c) => s + c.sure_ms, 0);
    return {
      katilimci_kodu: t.katilimci_kodu,
      test_turu: t.test_turu,
      tarih: t.tarih,
      dogru,
      toplam: buTest.length,
      yuzde: buTest.length ? Math.round((dogru / buTest.length) * 100) : 0,
      ortalama_sure_ms: buTest.length ? Math.round(toplamMs / buTest.length) : 0,
    };
  });
}

/** Tek tek cevaplar, test bilgisiyle birlikte (CSV'de soru düzeyinde analiz için). */
export function cevapSatirlari({ testler, cevaplar }) {
  const testBul = new Map(testler.map((t) => [t.id, t]));
  return sirala(cevaplar, 'test_id', 'soru_no').filter((c) => testBul.has(c.test_id)).map((c) => ({
    katilimci_kodu: testBul.get(c.test_id).katilimci_kodu,
    test_turu: testBul.get(c.test_id).test_turu,
    soru_no: c.soru_no,
    dogru: c.dogru ? 1 : 0,
    sure_ms: c.sure_ms,
  }));
}

/**
 * Katılımcı başına gelişim: grup (A = TheoryEDU, B = video), ön ve son test yüzdesi ve farkı.
 * Testi eksik olanın eksik alanı boş kalır; fark yalnız iki test de varsa hesaplanır.
 */
export function gelisimSatirlari(veri, gruplar = {}) {
  const ozet = testOzetleri(veri);
  const kodlar = [...new Set(ozet.map((o) => o.katilimci_kodu))].sort();
  return kodlar.map((kod) => {
    const on = ozet.find((o) => o.katilimci_kodu === kod && o.test_turu === 'on');
    const son = ozet.find((o) => o.katilimci_kodu === kod && o.test_turu === 'son');
    return {
      katilimci_kodu: kod,
      grup: gruplar[kod] ?? '',
      on_yuzde: on ? on.yuzde : '',
      son_yuzde: son ? son.yuzde : '',
      gelisim: on && son ? son.yuzde - on.yuzde : '',
    };
  });
}

// Excel'de formül gibi çalışmasın diye = + - @ ile başlayan metne ' eklenir (sayılar dokunulmaz).
function csvHucre(deger) {
  let metin = deger === null || deger === undefined ? '' : String(deger);
  if (typeof deger === 'string' && /^[=+\-@]/.test(metin)) metin = `'${metin}`;
  return /[",;\r\n]/.test(metin) ? `"${metin.replaceAll('"', '""')}"` : metin;
}

/** Başlık, verilen sütun listesinden gelir; satır yoksa da başlık satırı çıkar. Başta BOM (Excel Türkçe karakter). */
export function csvUret(sutunlar, satirlar) {
  const govde = satirlar.map((s) => sutunlar.map((sutun) => csvHucre(s[sutun])).join(','));
  return `﻿${[sutunlar.join(','), ...govde].join('\r\n')}\r\n`;
}

export const SUTUNLAR = {
  gelisim: ['katilimci_kodu', 'grup', 'on_yuzde', 'son_yuzde', 'gelisim'],
  testler: ['katilimci_kodu', 'test_turu', 'tarih', 'dogru', 'toplam', 'yuzde', 'ortalama_sure_ms'],
  cevaplar: ['katilimci_kodu', 'test_turu', 'soru_no', 'dogru', 'sure_ms'],
};

/** Tablolar: katılımcı gelişimi, test özetleri ve tek tek cevaplar. */
export function tablolar(veri, gruplar = {}) {
  return {
    gelisim: { sutunlar: SUTUNLAR.gelisim, satirlar: gelisimSatirlari(veri, gruplar) },
    testler: { sutunlar: SUTUNLAR.testler, satirlar: testOzetleri(veri) },
    cevaplar: { sutunlar: SUTUNLAR.cevaplar, satirlar: cevapSatirlari(veri) },
  };
}
