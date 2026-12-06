// Görünüm tercihleri (ses, animasyon, yazı boyutu). Dil ve nota sistemi dil.js'teki ayarda kalır.
const ANAHTAR = 'theoryedu-tercih';
// clefi: isteğe bağlı yardımcı asistan; varsayılan kapalı, kullanıcı Ayarlar'dan çağırır.
export const VARSAYILAN_TERCIH = Object.freeze({ ses: true, hareket: true, yazi: 'normal', clefi: false });

/** Kayıtlı tercihi okur; bozuk ya da eksik alan varsayılana döner. */
export function tercihOku(depo) {
  try {
    const t = JSON.parse(depo.getItem(ANAHTAR) ?? '{}');
    if (!t || typeof t !== 'object' || Array.isArray(t)) return { ...VARSAYILAN_TERCIH };
    return {
      ses: typeof t.ses === 'boolean' ? t.ses : VARSAYILAN_TERCIH.ses,
      hareket: typeof t.hareket === 'boolean' ? t.hareket : VARSAYILAN_TERCIH.hareket,
      yazi: ['normal', 'buyuk'].includes(t.yazi) ? t.yazi : VARSAYILAN_TERCIH.yazi,
      clefi: typeof t.clefi === 'boolean' ? t.clefi : VARSAYILAN_TERCIH.clefi,
    };
  } catch { return { ...VARSAYILAN_TERCIH }; }
}

/** Yazar; depo kapalıysa (gizli sekme) tercih yalnız bu oturumda geçerli kalır. */
export function tercihYaz(depo, tercih) {
  try { depo.setItem(ANAHTAR, JSON.stringify(tercih)); } catch { /* yazılamadı */ }
}
