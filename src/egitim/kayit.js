// Test kaydı: config/supabase_egitim.sql şemasına uygun satırlar. Yalnız katılımcı kodu gider, kişisel veri yok.
// Adres ve anahtar VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY ortam değişkenlerinden gelir (kullanıcı tanımlar).

/** Cihazdaki kopyanın anahtarı; ön test bir kez çözülsün diye main.js de bunu okur. */
export const testAnahtari = (testTuru, katilimciKodu) => `theoryedu-test-${testTuru}-${katilimciKodu}`;

/** egitim_testler satırı ve test_id'ye bağlanacak egitim_test_cevaplari satırları. */
export function testSatirlari({ katilimciKodu, testTuru, cevaplar }) {
  return {
    test: { katilimci_kodu: katilimciKodu, test_turu: testTuru },
    cevaplar: (testId) => cevaplar.map(({ soruNo, dogru, sureMs }) => ({
      test_id: testId, soru_no: soruNo, dogru, sure_ms: sureMs,
    })),
  };
}

/**
 * Önce cihaza yazar (bağlantı koparsa veri kaybolmasın), sonra Supabase'e gönderir.
 * Ayar yoksa ya da gönderim başarısızsa false döner; akış durmaz.
 */
export async function testKaydet(kayit, ortam = import.meta.env ?? {}) {
  localStorage.setItem(testAnahtari(kayit.testTuru, kayit.katilimciKodu), JSON.stringify(kayit));
  const { VITE_SUPABASE_URL: adres, VITE_SUPABASE_ANON_KEY: anahtar } = ortam;
  if (!adres || !anahtar) return false;
  const gonder = (tablo, govde) => fetch(`${adres}/rest/v1/${tablo}`, {
    method: 'POST',
    // return=minimal: anon rolün okuma izni yok (RLS), satırı geri okuyamaz; kimliği istemci üretir.
    headers: { apikey: anahtar, Authorization: `Bearer ${anahtar}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(govde),
  });
  try {
    const satirlar = testSatirlari(kayit);
    const id = globalThis.crypto.randomUUID();
    const testYaniti = await gonder('egitim_testler', { id, ...satirlar.test });
    if (!testYaniti.ok) return false;
    return (await gonder('egitim_test_cevaplari', satirlar.cevaplar(id))).ok;
  } catch {
    return false;
  }
}

