// A grubu bulmaca-macera (madde 2, parça 1–2): merkez sokak, bar kapıları ve kapı bulmacası.
// Mantık saf fonksiyonlardır (sınanır); çizim geçici düz geometrik şekillerdir.
import { ODALAR } from './plan.js';
import { notaSorulari, aralikSorulariUret, akorSorulari, finalKapisi } from './sorular.js';
import { notaDizisiSorusu, gamCal, gamAkoru } from './teori.js';

export const BAR_SAYISI = ODALAR.length;
/** Parça 2: dört bar da oynanır. */
export const OYNANABILIR_BARLAR = [1, 2, 3, 4];
export const SOKAK_GENISLIK = 360;
const BAR_X = [45, 135, 225, 315];
const GIRIS_MESAFESI = 30;

export const barOynanabilirMi = (no) => OYNANABILIR_BARLAR.includes(no);

const dizi = (notalar) => ({ ...notaDizisiSorusu(notalar), id: `dizi-${notalar.join('-')}`, portre: notalar });
const gamAkorSorusu = (gam, basamak) => ({ ...gamAkoru(gam, basamak), id: `gam-akor-${gam}-${basamak}`, portre: [] });

/**
 * Kapıların zorluğu adım adım artar; her kapı bir öncekinin üstüne kurar:
 * 1 notalar → 2 nota dizisi + aralık → 3 akor → 4 gam ve üst seviye (gamdan akor, I–IV–V yürüyüşü).
 * Kilitler kolaydan zora sabit sırada gelir; yanlış bilinen kilit sona döner.
 */
export const KAPILAR = {
  1: notaSorulari(['E4', 'G4', 'B4', 'A4']),
  2: [dizi(['C4', 'E4', 'G4']), dizi(['D4', 'F4', 'A4']), ...aralikSorulariUret([['C4', 'E4'], ['C4', 'G4']])],
  3: [...akorSorulari(['C', 'F'], ['akor-kur']), ...akorSorulari(['G'], ['akor-tani']), ...akorSorulari(['Am'], ['major-minor'])],
  4: [{ ...gamCal('C'), id: 'gam-C', portre: [] }, gamAkorSorusu('C', 6), gamAkorSorusu('C', 4), finalKapisi()],
};

/** Barın kapı bulmacası (kod ileride kişiye özel sıra için tutulur; şimdilik herkes aynı sırayı görür). */
export function kapiSorulari(barNo, _kod) {
  const sorular = KAPILAR[barNo];
  if (!sorular) throw new Error(`Bilinmeyen bar: ${barNo}`);
  return [...sorular];
}

/** Kapı durumu: kuyruktaki sorular sırayla sorulur; yanlış soru kuyruğun sonuna döner, hepsi doğru bilinince kapı açılır. */
export function kapiBaslat(sorular) {
  return { kuyruk: [...sorular], toplam: sorular.length, cozulen: 0, yanlis: 0, acik: sorular.length === 0 };
}

export function kapiCevapla(durum, dogruMu) {
  if (durum.acik) return durum;
  const [ilk, ...geri] = durum.kuyruk;
  const kuyruk = dogruMu ? geri : [...geri, ilk];
  return {
    ...durum, kuyruk, cozulen: durum.cozulen + (dogruMu ? 1 : 0), yanlis: durum.yanlis + (dogruMu ? 0 : 1), acik: kuyruk.length === 0,
  };
}

/** Sokakta yürüme: sınırlar içinde kalır. */
export const yuru = (x, yon) => Math.min(SOKAK_GENISLIK - 10, Math.max(10, x + yon * 10));

/** Oyuncunun yanındaki bar (1–4) ya da null. */
export function yakinBar(x) {
  const i = BAR_X.findIndex((bx) => Math.abs(bx - x) <= GIRIS_MESAFESI / 2);
  return i === -1 ? null : i + 1;
}

const ANAHTAR = (kod) => `theoryedu-macera-${kod}`;

/** Açılan barlar cihazda tutulur; bozuk kayıt boş sayılır. */
export function acilanBarlariOku(depo, kod) {
  try {
    const liste = JSON.parse(depo.getItem(ANAHTAR(kod)) ?? '[]');
    return Array.isArray(liste) ? liste.filter((n) => Number.isInteger(n) && n >= 1 && n <= BAR_SAYISI) : [];
  } catch { return []; }
}

export function barAc(depo, kod, barNo) {
  // Geçersiz bar numarası (1–4 dışı) kaydedilmez.
  if (!Number.isInteger(barNo) || barNo < 1 || barNo > BAR_SAYISI) return acilanBarlariOku(depo, kod);
  const liste = [...new Set([...acilanBarlariOku(depo, kod), barNo])].sort();
  // Gizli sekme / kota dolu: yazılamazsa oyun durmaz, açılan bar bu oturumda geçerli kalır.
  try { depo.setItem(ANAHTAR(kod), JSON.stringify(liste)); } catch { /* cihaza yazılamadı */ }
  return liste;
}

/** Çizim: geçici görsel; yalnız düz şekiller. */
export function sokakCiz(tuval, oyuncuX, acilanlar) {
  const c = tuval.getContext('2d');
  c.fillStyle = '#1b1030'; c.fillRect(0, 0, tuval.width, tuval.height);
  c.fillStyle = '#2b1a4a'; c.fillRect(0, 170, tuval.width, 90);
  BAR_X.forEach((bx, i) => {
    const acik = acilanlar.includes(i + 1);
    c.fillStyle = barOynanabilirMi(i + 1) ? '#ff4fa3' : '#4a3a6a';
    c.fillRect(bx - 20, 90, 40, 80);
    c.fillStyle = acik ? '#2ee6d6' : '#120a22';
    c.fillRect(bx - 7, 130, 14, 40);
    c.fillStyle = '#f5e9d0'; c.font = '14px system-ui'; c.textAlign = 'center';
    c.fillText(String(i + 1), bx, 112);
  });
  c.fillStyle = '#f5e9d0'; c.fillRect(oyuncuX - 6, 190, 12, 28);
}

export function barCiz(tuval, durum) {
  const c = tuval.getContext('2d');
  c.fillStyle = '#1b1030'; c.fillRect(0, 0, tuval.width, tuval.height);
  c.fillStyle = '#ff4fa3'; c.fillRect(110, 40, 140, 190);
  c.fillStyle = durum.acik ? '#2ee6d6' : '#120a22'; c.fillRect(135, 70, 90, 160);
  // Kilit: çözülen sayısı kadar dolu nokta.
  for (let i = 0; i < durum.toplam; i++) {
    c.fillStyle = i < durum.cozulen ? '#2ee6d6' : '#4a3a6a';
    c.beginPath(); c.arc(180 + (i - (durum.toplam - 1) / 2) * 24, 55, 8, 0, Math.PI * 2); c.fill();
  }
}
