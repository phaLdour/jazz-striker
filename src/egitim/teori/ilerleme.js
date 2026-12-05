// Theory konularının tamamlanma kaydı (profil anahtarı başına, yalnız cihazda; uygulama tek 'yerel' profil kullanır). localStorage kapalı/bozuk olsa da uygulama çökmez:
// okunamayan kayıt boş sayılır, yazılamayan kayıt yalnız bu oturumun belleğinde kalır.

/** @typedef {{ ilkDenemeDogru: number, toplam: number, tarih: string }} KonuKaydi */
/** @typedef {{ bitenler: Record<string, KonuKaydi> }} Ilerleme */

export const ilerlemeAnahtari = (kod) => `theoryedu-teori-${kod}`;
const bellek = new Map(); // depoya yazılamayan kayıtlar (kod anahtarıyla) burada kalır

const bos = () => ({ bitenler: {} });

/** Kayıt geçerli mi: sayılar sonlu ve 0 ≤ doğru ≤ toplam. Geçersiz konu kaydı atlanır. */
function kayitTemizle(ham) {
  if (!ham || typeof ham !== 'object' || Array.isArray(ham)) return bos();
  const bitenler = {};
  const kaynak = ham.bitenler && typeof ham.bitenler === 'object' && !Array.isArray(ham.bitenler) ? ham.bitenler : {};
  for (const [id, k] of Object.entries(kaynak)) {
    const dogru = Number(k?.ilkDenemeDogru);
    const toplam = Number(k?.toplam);
    if (Number.isInteger(dogru) && Number.isInteger(toplam) && dogru >= 0 && toplam >= dogru) {
      bitenler[id] = { ilkDenemeDogru: dogru, toplam, tarih: typeof k.tarih === 'string' ? k.tarih : '' };
    }
  }
  return { bitenler };
}

/** @returns {Ilerleme} */
export function ilerlemeOku(depo, kod) {
  const anahtar = ilerlemeAnahtari(kod);
  // Bellek yalnız depoya yazılamamış kayıtlar içindir; depo çalışıyorsa doğruluk kaynağı depodur.
  if (bellek.has(anahtar)) return kayitTemizle(bellek.get(anahtar));
  try {
    const ham = depo?.getItem(anahtar);
    if (ham != null) return kayitTemizle(JSON.parse(ham));
  } catch { /* bozuk JSON ya da depo kapalı: boş kayıt */ }
  return bos();
}

/**
 * Konuyu bitmiş işaretler. Aynı konu yeniden bitirilirse en iyi ilk deneme puanı kalır.
 * @returns {Ilerleme} güncel ilerleme
 */
export function konuBitir(depo, kod, konuId, ilkDenemeDogru, toplam, tarih = new Date().toISOString()) {
  const ilerleme = ilerlemeOku(depo, kod);
  const dogru = Math.max(0, Math.floor(Number(ilkDenemeDogru) || 0));
  const top = Math.max(dogru, Math.floor(Number(toplam) || 0));
  const eski = ilerleme.bitenler[konuId];
  if (!eski || dogru / Math.max(1, top) > eski.ilkDenemeDogru / Math.max(1, eski.toplam)) {
    ilerleme.bitenler[konuId] = { ilkDenemeDogru: dogru, toplam: top, tarih };
  }
  const anahtar = ilerlemeAnahtari(kod);
  try {
    if (!depo) throw new Error('depo yok');
    depo.setItem(anahtar, JSON.stringify(ilerleme));
    bellek.delete(anahtar);
  } catch {
    bellek.set(anahtar, ilerleme); // gizli sekme / dolu depo: bu oturumun belleğinde kalır
  }
  return ilerleme;
}

export const bittiMi = (ilerleme, konuId) => Boolean(ilerleme?.bitenler?.[konuId]);

const sirali = (konular) => [...konular].sort((a, b) => a.sira - b.sira);

/** İlk konu hep açık; diğer her konu, müfredatta kendinden önceki konu bitince açılır. Bitmiş konu hep açık kalır. */
export function acikMi(konular, ilerleme, konuId) {
  const liste = sirali(konular);
  const i = liste.findIndex((k) => k.id === konuId);
  if (i < 0) return false;
  if (i === 0 || bittiMi(ilerleme, konuId)) return true;
  return bittiMi(ilerleme, liste[i - 1].id);
}

/** Bitmiş konuların `tekrar` soruları (aralıklı tekrar havuzu); her öğe kendi konusunun kartlarını taşır. */
export function tekrarHavuzu(konular, ilerleme) {
  return sirali(konular)
    .filter((k) => bittiMi(ilerleme, k.id))
    .flatMap((k) => (Array.isArray(k.tekrar) ? k.tekrar : []).map((kontrol) => ({ konuId: k.id, kontrol, kartlar: k.kartlar })));
}
