// Clefi arayüzü: isteğe bağlı yardımcı asistan. Varsayılan kapalı; kullanıcı Ayarlar'dan çağırır.
// Yapay zekâ modülü (yapayZeka.js) yalnız Clefi açıldığında dinamik import ile yüklenir; açılışta hiçbir şey indirilmez.
// Bilgi her zaman kurallı kaynaktan (clefi.js, içerik dosyaları) gelir; model yalnız cümleyi sadeleştirir.
import { cevir } from './dil.js';
import { ipucu, clefiCevap, teoriIpucu } from './clefi.js';
import { webgpuHazirMi } from './webgpu.js';

const GORUNDUGU_BOLUMLER = ['teoriDers', 'bar'];
let ayarlar = null; // { sahne, ayarAl, tercihAl, tercihDegistir, soruAl, cal }
let yz = null; // yüklenince yapayZeka.js modülü
let sonSoru = null;
let takilma = 0;
let yazmaSirasi = 0;

const el = (etiket, ozellik = {}, ...cocuk) => {
  const e = document.createElement(etiket);
  for (const [k, v] of Object.entries(ozellik)) {
    if (k === 'sinif') e.className = v; else if (k === 'metin') e.textContent = v; else e.setAttribute(k, v);
  }
  e.append(...cocuk);
  return e;
};
const t = (anahtar, d) => cevir(ayarlar.ayarAl().dil, anahtar, d);
const poz = (oge, n) => { oge.dataset.poz = String(n); };

/** Modeli yükler (ilk seferde indirir). Modül yalnız burada içe aktarılır. */
async function modeliYukle(ilerleme) {
  try {
    yz ??= await import('./yapayZeka.js');
    return await yz.motoruHazirla(ilerleme);
  } catch { return false; }
}

/** Model hazırsa metni sadeleştirir; değilse olduğu gibi döner. */
async function sadeYaz(metin) {
  if (!yz?.motorHazirMi?.()) return metin;
  try { return (await yz.sadelestir(metin, ayarlar.ayarAl().dil)).metin; } catch { return metin; }
}

// ---------- DOM ----------
let dugme; let balon; let balonMetin; let balonKarakter; let onay; let gelis;

function kur() {
  dugme = el('button', { id: 'clefiDugme', sinif: 'clefi-dugme', type: 'button', hidden: '' }, el('span', { sinif: 'clefi-karakter', 'data-poz': '0', 'aria-hidden': 'true' }));
  balonKarakter = el('span', { sinif: 'clefi-karakter', 'data-poz': '2', 'aria-hidden': 'true' });
  balonMetin = el('p', { id: 'clefiBalonMetin', 'aria-live': 'polite' });
  const ipucuDugme = el('button', { id: 'clefiIpucu', sinif: 'dugme kucuk', type: 'button' });
  const giris = el('input', { id: 'clefiGiris', type: 'text', maxlength: '120', autocomplete: 'off' });
  const gonder = el('button', { id: 'clefiGonder', sinif: 'dugme kucuk', type: 'submit' });
  const form = el('form', { sinif: 'clefi-form' }, giris, gonder);
  const kapat = el('button', { id: 'clefiKapat', sinif: 'clefi-x', type: 'button', 'aria-label': 'Kapat', metin: '✕' });
  balon = el('div', { id: 'clefiBalon', sinif: 'clefi-balon', role: 'dialog', hidden: '' },
    balonKarakter, el('div', { sinif: 'clefi-icerik' }, balonMetin, el('div', { sinif: 'clefi-eylem' }, ipucuDugme), form), kapat);

  onay = el('div', { id: 'clefiOnay', sinif: 'clefi-perde', hidden: '' }, el('div', { sinif: 'clefi-kart' },
    el('span', { sinif: 'clefi-karakter', 'data-poz': '1', 'aria-hidden': 'true' }),
    el('h2', { id: 'clefiOnayBaslik' }), el('p', { id: 'clefiOnayMetin' }),
    el('div', { id: 'clefiYukle', sinif: 'clefi-yukle', hidden: '' }, el('i', { id: 'clefiYukleDolgu' })),
    el('p', { id: 'clefiYukleMetin', sinif: 'clefi-yukle-metin', 'aria-live': 'polite' }),
    el('div', { sinif: 'clefi-eylem' }, el('button', { id: 'clefiEvet', sinif: 'dugme kucuk', type: 'button' }), el('button', { id: 'clefiHayir', sinif: 'dugme kucuk', type: 'button' }))));

  gelis = el('div', { id: 'clefiGelis', sinif: 'clefi-perde clefi-gelis', hidden: '' },
    el('div', { sinif: 'clefi-notalar', 'aria-hidden': 'true' }, ...'♪♫♬♩✦♪✦♫'.split('').map((n, i) => el('span', { style: `--i:${i}`, metin: n }))),
    el('div', { sinif: 'clefi-sahne' },
      el('span', { id: 'clefiGelisKarakter', sinif: 'clefi-karakter', 'data-poz': '1', 'aria-hidden': 'true' }),
      el('div', { sinif: 'clefi-konusma' }, el('h2', { id: 'clefiGelisBaslik' }), el('p', { id: 'clefiGelisMetin' }),
        el('button', { id: 'clefiTamam', sinif: 'dugme kucuk', type: 'button' }))));

  ayarlar.sahne.append(dugme, balon, onay, gelis);

  dugme.addEventListener('click', () => (balon.hidden ? balonuAc() : balonuKapat()));
  kapat.addEventListener('click', balonuKapat);
  ipucuDugme.addEventListener('click', ipucuVer);
  form.addEventListener('submit', (olay) => {
    olay.preventDefault();
    const soru = giris.value.trim();
    if (!soru) return;
    giris.value = '';
    const baglam = ayarlar.soruAl();
    const cevap = clefiCevap(soru, { soru: baglam?.tur === 'bar' ? baglam.soru : null, takilma: Math.max(1, takilma), ayar: ayarlar.ayarAl() });
    if (cevap.tur === 'ipucu' && baglam?.tur === 'bar') takilma += 1;
    konus(cevap.metin, cevap.tur === 'konu-disi' ? 1 : 3);
  });
  document.getElementById('clefiTamam').addEventListener('click', () => { gelis.hidden = true; clefiGorunurluk(document.body.dataset.bolum); });
}

function metinleriYaz() {
  dugme.setAttribute('aria-label', t('clefi.dugme'));
  dugme.title = t('clefi.dugme');
  document.getElementById('clefiIpucu').textContent = t('clefi.ipucuIste');
  document.getElementById('clefiGiris').placeholder = t('clefi.sorYer');
  document.getElementById('clefiGiris').setAttribute('aria-label', t('clefi.sorYer'));
  document.getElementById('clefiGonder').textContent = t('clefi.gonder');
}

/** Balona yazar; model hazırsa sadeleştirilmiş hâli kısa bir "düşünüyorum"dan sonra gelir. */
async function konus(metin, pozNo = 3) {
  const sira = ++yazmaSirasi;
  poz(balonKarakter, 2);
  balonMetin.textContent = yz?.motorHazirMi?.() && ayarlar.ayarAl().dil === 'en' ? t('clefi.dusunuyor') : metin;
  const son = await sadeYaz(metin);
  if (sira !== yazmaSirasi) return; // bu arada yeni bir soru geldi
  balonMetin.textContent = son;
  poz(balonKarakter, pozNo);
}

function ipucuVer() {
  const baglam = ayarlar.soruAl();
  if (!baglam) return konus(t('clefi.soruYok'), 0);
  if (baglam.anahtar !== sonSoru) { sonSoru = baglam.anahtar; takilma = 0; }
  takilma += 1;
  const metin = baglam.tur === 'teori' ? teoriIpucu(baglam.oge, takilma, ayarlar.ayarAl().dil) : ipucu(baglam.soru, takilma, ayarlar.ayarAl());
  return konus(metin, takilma >= 3 ? 1 : 3);
}

function balonuAc() {
  metinleriYaz();
  balon.hidden = false;
  poz(balonKarakter, 0);
  const baglam = ayarlar.soruAl();
  document.getElementById('clefiIpucu').hidden = !baglam;
  balonMetin.textContent = baglam ? t('clefi.selam') : t('clefi.soruYok');
}
function balonuKapat() { balon.hidden = true; yazmaSirasi += 1; }

// ---------- açma / kapama ----------
function gelisGoster() {
  document.getElementById('clefiGelisBaslik').textContent = t('clefi.gelisBaslik');
  document.getElementById('clefiGelisMetin').textContent = t('clefi.gelisMetin');
  document.getElementById('clefiTamam').textContent = t('clefi.tamam');
  const karakter = document.getElementById('clefiGelisKarakter');
  poz(karakter, 1);
  gelis.hidden = false;
  gelis.classList.remove('oynat');
  void gelis.offsetWidth; // animasyonu baştan başlat
  gelis.classList.add('oynat');
  setTimeout(() => poz(karakter, 3), 900);
  ayarlar.cal?.();
  setTimeout(() => document.getElementById('clefiTamam').focus(), 1300);
}

function clefiyiAc() {
  ayarlar.tercihDegistir({ clefi: true });
  onay.hidden = true;
  gelisGoster();
}

/** Ayarlar'daki düğme: kapalıysa onay ekranı (cihaz destekliyorsa indirme), açıksa kapatır. Ayarlar'a yazılacak notu döner. */
export async function clefiAyarTiklandi() {
  if (ayarlar.tercihAl().clefi) {
    ayarlar.tercihDegistir({ clefi: false });
    balonuKapat();
    return t('clefi.kapatildi');
  }
  // Model yalnız İngilizce arayüzde kullanılır (sadeleştirme); Türkçede Clefi kurallı çalışır, hiçbir şey indirilmez.
  const model = ayarlar.ayarAl().dil === 'en' && await webgpuHazirMi();
  document.getElementById('clefiOnayBaslik').textContent = t('clefi.onayBaslik');
  document.getElementById('clefiOnayMetin').textContent = t(model ? 'clefi.onayMetin' : 'clefi.onayKuralli');
  document.getElementById('clefiYukle').hidden = true;
  document.getElementById('clefiYukleMetin').textContent = '';
  const evet = document.getElementById('clefiEvet');
  const hayir = document.getElementById('clefiHayir');
  evet.textContent = t(model ? 'clefi.indir' : 'clefi.cagirKisa');
  hayir.textContent = t('clefi.vazgec');
  evet.disabled = false;
  onay.hidden = false;
  evet.focus();
  hayir.onclick = () => { onay.hidden = true; };
  evet.onclick = async () => {
    if (!model) return clefiyiAc();
    evet.disabled = true;
    let geldi = false; // kullanıcı beklemeden çağırdıysa indirme arka planda sürer
    let hareket = false;
    const dolgu = document.getElementById('clefiYukleDolgu');
    const metin = document.getElementById('clefiYukleMetin');
    const yaz = (oran, rapor = '') => {
      const yuzde = Math.round(Math.max(0, Math.min(1, oran || 0)) * 100);
      const mb = /(\d+)\s*MB/i.exec(rapor)?.[1];
      if (yuzde > 0 || (mb && mb !== '0')) hareket = true;
      dolgu.style.width = `${yuzde}%`;
      const ilerleme = mb ? t('clefi.yukleniyorMb', { yuzde, mb }) : t('clefi.yukleniyor', { yuzde });
      if (!geldi) metin.textContent = ilerleme;
      const not = document.getElementById('clefiAyarNot');
      if (geldi && not) not.textContent = t('clefi.arkaPlan', { yuzde });
    };
    document.getElementById('clefiYukle').hidden = false;
    yaz(0);
    // Model büyük: ilk parça inene kadar yüzde 0'da kalabilir. Kullanıcı beklemek zorunda değil.
    hayir.textContent = t('clefi.beklemeden');
    hayir.onclick = () => { geldi = true; clefiyiAc(); };
    setTimeout(() => { if (!hareket && !geldi) metin.textContent = t('clefi.yavas'); }, 30000);
    const hazir = await modeliYukle(yaz);
    const not = document.getElementById('clefiAyarNot');
    if (geldi) { if (not) not.textContent = t(hazir ? 'clefi.hazir' : 'clefi.hata'); return; }
    if (!hazir) {
      metin.textContent = t('clefi.hata');
      setTimeout(clefiyiAc, 1800);
      return;
    }
    clefiyiAc();
  };
  return '';
}

/** goster() her ekran değişiminde çağırır: düğme yalnız Theory dersinde ve bar kapısında, Clefi açıksa görünür. */
export function clefiGorunurluk(bolum) {
  if (!dugme) return;
  const gorunsun = Boolean(ayarlar.tercihAl().clefi) && GORUNDUGU_BOLUMLER.includes(bolum);
  dugme.hidden = !gorunsun;
  if (!gorunsun) balonuKapat();
  if (gorunsun) metinleriYaz();
}

/** Bir kez çağrılır. Clefi önceden açıksa model arka planda (önbellekten) hazırlanır. */
export function clefiKur(secenekler) {
  ayarlar = secenekler;
  kur();
  if (ayarlar.tercihAl().clefi && ayarlar.ayarAl().dil === 'en') webgpuHazirMi().then((var_) => var_ && modeliYukle());
}
