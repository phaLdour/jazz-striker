// Sahne görselleri: Gemini sprite'ları (assets/egitim) DOM öğeleri ve CSS sınıflarıyla oynatılır.
// Mantık macera.js'te; burası yalnız görünüşü günceller (sınıf, konum).
import { SOKAK_GENISLIK } from './macera.js';

/** Kart masasında aynı anda görünen kart sayısı (ekran tasarımındaki 6 kart yuvası). */
export const SAYFA_BASINA_KART = 6;

const ANIMLER = ['bekleme', 'yurume', 'trompet', 'basari', 'yanlis'];
const zamanlayicilar = new WeakMap();

function animYap(el, ad) {
  for (const a of ANIMLER) el.classList.toggle(`anim-${a}`, a === ad);
}

/**
 * Kısa tepki animasyonu, sonra beklemeye döner. Clefi için ad 'konus': ağız açılıp kapanır.
 * Aynı öğeye yeni tepki gelirse eskisinin zamanlayıcısı iptal edilir.
 */
export function tepki(el, ad, ms = 900) {
  if (!el) return;
  clearTimeout(zamanlayicilar.get(el));
  if (ad === 'konus') {
    el.classList.add('clefi-konusuyor');
    zamanlayicilar.set(el, setTimeout(() => el.classList.remove('clefi-konusuyor'), ms));
    return;
  }
  animYap(el, ad);
  zamanlayicilar.set(el, setTimeout(() => animYap(el, 'bekleme'), ms));
}

/**
 * Sokakta oyuncunun konumu, yönü (scaleX ile aynalama) ve yürüme/bekleme animasyonu. Her karede çağrılır:
 * yalnız değişen değerleri yazar (gereksiz stil yazımı/animasyon baştan başlaması olmaz).
 */
export function oyuncuGuncelle(oyuncu, oyuncuX, yon, yuruyor) {
  if (!oyuncu) return;
  const sol = `${((100 * oyuncuX) / SOKAK_GENISLIK).toFixed(3)}%`;
  if (oyuncu.style.left !== sol) oyuncu.style.left = sol;
  const y = yon < 0 ? '-1' : '1';
  if (oyuncu.style.getPropertyValue('--yon') !== y) oyuncu.style.setProperty('--yon', y);
  const ad = yuruyor ? 'yurume' : 'bekleme';
  if (!oyuncu.classList.contains(`anim-${ad}`)) {
    clearTimeout(zamanlayicilar.get(oyuncu));
    animYap(oyuncu, ad);
  }
}

/** Sokak: oyuncunun konumu/yönü ve dört bar kapısının durumu (açılan kapı açık çizilir, altın yuva yanar). */
export function sokakSahnesi({ oyuncuX, yon, yakin, acilanlar, ad, yuruyor = false }) {
  oyuncuGuncelle(document.getElementById('oyuncu'), oyuncuX, yon, yuruyor);
  for (const kapi of document.querySelectorAll('#sokakKapilar .sokak-kapi')) {
    const no = Number(kapi.dataset.no);
    const acik = acilanlar.includes(no);
    kapi.querySelector('.kapi-adi').textContent = ad(no);
    kapi.querySelector('.kapi').className = `kapi kapi-${acik ? 2 : 0}`;
    kapi.querySelector('.yuva').className = `yuva yuva-${acik ? 1 : 0}`;
    kapi.classList.toggle('yakin', yakin === no);
  }
}

/**
 * Bar kapısı: çözülen kilit sayısı kadar altın yuva; yanlış cevapta sıradaki yuva bir an kırmızı yanar.
 * Kapı yarıdan fazlası çözülünce aralanır, hepsi çözülünce açılır.
 */
export function barSahnesi(durum) {
  const kapi = document.getElementById('barKapi');
  const asama = durum.acik ? 2 : durum.cozulen * 2 >= durum.toplam && durum.cozulen > 0 ? 1 : 0;
  kapi.className = `kapi kapi-${asama}`;
  const kutu = document.getElementById('barYuvalar');
  const oncekiYanlis = Number(kutu.dataset.yanlis ?? durum.yanlis);
  kutu.dataset.yanlis = String(durum.yanlis);
  const yeniYanlis = durum.yanlis > oncekiYanlis;
  kutu.replaceChildren(...Array.from({ length: durum.toplam }, (_, i) => {
    const yuva = document.createElement('span');
    const tur = i < durum.cozulen ? 1 : yeniYanlis && i === durum.cozulen ? 2 : 0;
    yuva.className = `yuva yuva-${tur}`;
    return yuva;
  }));
  if (yeniYanlis) setTimeout(() => { const y = kutu.children[durum.cozulen]; if (y) y.className = 'yuva yuva-0'; }, 900);
}

/** Yeni bir kapıya girerken yanlış sayacı sıfırlansın (önceki kapının değeri karışmasın). */
export function barSahnesiSifirla() {
  delete document.getElementById('barYuvalar').dataset.yanlis;
}
