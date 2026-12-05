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
  return { oturumlar: veri.oturumlar ?? [], testler: veri.testler ?? [], cevaplar: veri.cevaplar ?? [], teori: veri.teori ?? [], kullanim: veri.kullanim ?? [] };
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

export const oturumSatirlari = ({ oturumlar }) => sirala(oturumlar, 'katilimci_kodu', 'tarih').map((o) => ({
  katilimci_kodu: o.katilimci_kodu, tarih: o.tarih, mod: o.mod, dogruluk_orani: o.dogruluk_orani,
  ortalama_tepki_ms: o.ortalama_tepki_ms, sure_sn: o.sure_sn, harcanan_token: o.harcanan_token,
}));

export const teoriSatirlari = ({ teori = [] }) => sirala(teori, 'katilimci_kodu', 'tarih').map((k) => ({
  katilimci_kodu: k.katilimci_kodu, konu_id: k.konu_id, ilk_deneme_dogru: k.ilk_deneme_dogru, toplam: k.toplam, tarih: k.tarih,
}));

/** Katılımcı başına toplam kullanım (dakika, bir ondalık) ve bitirilen konu sayısı. */
export function kullanimOzeti({ kullanim = [], teori = [] }) {
  const kodlar = [...new Set([...kullanim, ...teori].map((s) => s.katilimci_kodu))].sort();
  const dk = (kod, bolum) => Math.round(kullanim.filter((u) => u.katilimci_kodu === kod && u.bolum === bolum)
    .reduce((t, u) => t + u.sure_sn, 0) / 6) / 10;
  return kodlar.map((kod) => ({
    katilimci_kodu: kod,
    theory_dk: dk(kod, 'theory'),
    game_dk: dk(kod, 'game'),
    bitirilen_konu: new Set(teori.filter((k) => k.katilimci_kodu === kod).map((k) => k.konu_id)).size,
  }));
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
  testler: ['katilimci_kodu', 'test_turu', 'tarih', 'dogru', 'toplam', 'yuzde', 'ortalama_sure_ms'],
  cevaplar: ['katilimci_kodu', 'test_turu', 'soru_no', 'dogru', 'sure_ms'],
  oturumlar: ['katilimci_kodu', 'tarih', 'mod', 'dogruluk_orani', 'ortalama_tepki_ms', 'sure_sn', 'harcanan_token'],
  teori: ['katilimci_kodu', 'konu_id', 'ilk_deneme_dogru', 'toplam', 'tarih'],
  kullanim: ['katilimci_kodu', 'theory_dk', 'game_dk', 'bitirilen_konu'],
};

/** Tablolar: sütunlar ve satırlar. */
export function tablolar(veri) {
  return {
    testler: { sutunlar: SUTUNLAR.testler, satirlar: testOzetleri(veri) },
    cevaplar: { sutunlar: SUTUNLAR.cevaplar, satirlar: cevapSatirlari(veri) },
    oturumlar: { sutunlar: SUTUNLAR.oturumlar, satirlar: oturumSatirlari(veri) },
    teori: { sutunlar: SUTUNLAR.teori, satirlar: teoriSatirlari(veri) },
    kullanim: { sutunlar: SUTUNLAR.kullanim, satirlar: kullanimOzeti(veri) },
  };
}
