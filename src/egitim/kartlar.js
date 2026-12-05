// B grubu (kontrol) klasik kart sayfasının DOM'suz kuralları. İçerik A grubuyla AYNI plandan (plan.js) gelir.
import { GUN_PLANI, SON_GUN } from './plan.js';
import { GUNLUK_SANIYE_SINIRI } from './ogretmenMotoru.js';
import { cevir } from './dil.js';

/** Plandaki her soru grubu bir karttır; 7. günün final kapısı ayrı kart olur. Oyun öğesi yoktur. */
export function kartListesi() {
  const kartlar = [];
  for (let gun = 1; gun <= SON_GUN; gun++) {
    const { gruplar, final } = GUN_PLANI[gun];
    gruplar.forEach((sorular, i) => kartlar.push({ id: `g${gun}-k${i + 1}`, gun, no: i + 1, sorular }));
    if (final) kartlar.push({ id: `g${gun}-final`, gun, no: gruplar.length + 1, sorular: [final] });
  }
  return kartlar;
}

/** "Gün 3 · Kart 2" */
export const kartBasligi = (kart, ayar) => `${cevir(ayar.dil, 'gun', { gun: kart.gun })} · ${cevir(ayar.dil, 'kartAdi', { no: kart.no })}`;

/** "Nota adı, Aralık (11 soru)": kartın içindeki soru türleri ve sayısı. */
export function kartOzeti(kart, ayar) {
  const turler = [...new Set(kart.sorular.map((s) => s.tur))].map((tur) => cevir(ayar.dil, `tur.${tur}`));
  return cevir(ayar.dil, 'kartOzeti', { turler: turler.join(', '), sayi: kart.sorular.length });
}

/** Günlük 15 dakikadan kalan saniye; negatif ya da bozuk kullanım 0 sayılır, sınırı aşmaz. */
export function kalanSaniye(kullanilanSn) {
  const kullanilan = Number.isFinite(kullanilanSn) ? Math.max(0, Math.floor(kullanilanSn)) : 0;
  return Math.max(0, GUNLUK_SANIYE_SINIRI - kullanilan);
}

/** Kartlar kota dolana kadar açıktır: 899 sn kullanıldıysa açık, 900 sn ve üstü kapalı. */
export const kartlarAcikMi = (kullanilanSn) => kalanSaniye(kullanilanSn) > 0;

/** 905 → "15:05" */
export function sureMetni(saniye) {
  const sn = Math.max(0, Math.floor(saniye));
  return `${String(Math.floor(sn / 60)).padStart(2, '0')}:${String(sn % 60).padStart(2, '0')}`;
}

/** Günlük sayaç cihazda bu anahtarda tutulur; tarih "2026-12-12" biçimindedir. */
export const kartSureAnahtari = (kod, tarih) => `theoryedu-kart-sure-${kod}-${tarih}`;

/** Kayıtlı kullanım (sn); okunamayan, bozuk ya da negatif kayıt 0 sayılır. */
export function kullanilanSureOku(depo, anahtar) {
  try {
    const sn = Number(depo.getItem(anahtar));
    return Number.isFinite(sn) && sn > 0 ? Math.floor(sn) : 0;
  } catch {
    return 0;
  }
}

/**
 * Sayaç bir saniye ilerler: yeni değer bellekte (Map) her zaman tutulur, depoya yazılamazsa
 * (gizli sekme, kota dolu) sayaç yine ilerler. Dönen değer: güncel kullanım (sn).
 */
export function sureyiArtir(depo, anahtar, bellek) {
  const yeni = Math.max(kullanilanSureOku(depo, anahtar), bellek.get(anahtar) ?? 0) + 1;
  bellek.set(anahtar, yeni);
  try {
    depo.setItem(anahtar, String(yeni));
  } catch {
    // depo yazılamadı: bellekteki değer geçerli kalır
  }
  return yeni;
}

/** Günlük yapay zekâ (token) sayacı cihazda bu anahtarda tutulur. */
export const kartTokenAnahtari = (kod, tarih) => `theoryedu-kart-token-${kod}-${tarih}`;

/** Token sayacı artar; depo yazılamazsa bellekteki değer geçerli kalır. Negatif/bozuk artış 0 sayılır. Dönen: güncel kullanım. */
export function tokeniArtir(depo, anahtar, bellek, eklenen) {
  const ek = Number.isFinite(eklenen) && eklenen > 0 ? Math.floor(eklenen) : 0;
  const yeni = Math.max(kullanilanSureOku(depo, anahtar), bellek.get(anahtar) ?? 0) + ek;
  bellek.set(anahtar, yeni);
  try {
    depo.setItem(anahtar, String(yeni));
  } catch {
    // depo yazılamadı: bellekteki değer geçerli kalır
  }
  return yeni;
}

/** Günlük kota ekranının metni: başlık + nedene göre cümle ("token" ise yapay zekâ hakkı, diğer her şey süre). */
export const kotaMetni = (neden, ayar) => `${cevir(ayar.dil, 'kotaBaslik')} ${cevir(ayar.dil, neden === 'token' ? 'kotaToken' : 'kotaSure')}`;

/**
 * Clefi'ye gönderilecek adım (DOM'suz karar): boş/boşluk metin → null (gönderilmez).
 * Açık kart sorusu varken her gönderim takılma sayısını 1 artırır; ipucu seviyesi en az 1'dir.
 */
export function clefiAdimi(metin, soruAcik, takilma) {
  const temiz = String(metin ?? '').trim();
  if (!temiz) return null;
  const yeni = soruAcik ? takilma + 1 : takilma;
  return { metin: temiz, takilma: yeni, seviye: Math.max(1, yeni) };
}
