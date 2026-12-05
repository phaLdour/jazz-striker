// TheoryEDU giriş akışı: katılımcı kodu → onay → ön test → grup ekranı (grup ayar dosyasından).
import katilimcilar from '../../config/katilimcilar.json';
import { testSirasi } from './sorular.js';
import { siraliGirisMi, soruMetni, secenekler, cevapDogruMu, girisTuru, puanHesapla, dogruCevapEtiketi } from './testAkisi.js';
import { NOTA_HARFLERI, NOTA_RENKLERI, frekans } from './teori.js';
import { kartBasligi, kalanSaniye, kartlarAcikMi, sureMetni, kartSureAnahtari, kotaMetni, clefiAdimi } from './kartlar.js';
import { kullanilanSureOku, sureyiArtir, kartTokenAnahtari, tokeniArtir } from './kartlar.js';
import { clefiCevap } from './clefi.js';
import { sadelestir, motoruHazirla } from './yapayZeka.js';
import { kotaNedeni } from './ogretmenMotoru.js';
import { portreCiz } from './portre.js';
import { tercihOku, tercihYaz } from './tercih.js';
import { piyanoTuslari, tusSirasi, tusBasildi, piyanoCiz, ilkDersAdimlari, dersSonrakiSira, sesCal, piyanoSecimTuslari, siyahTusMu, piyanoCanlandir, sesAyarla } from './piyano.js';
import { testKaydet } from './kayit.js';
import { kodGecerliMi, onTestCozulduMu, sonTestAcikMi, grupMesaji, ilerlemeMetni } from './giris.js';
import {
  notaEtiketi, cevir, ayarOku, ayarYaz, VARSAYILAN_AYAR, dilSecimi, acilisBolumu, karsilastirmaSatirlari, emojiHtml,
} from './dil.js';
import {
  kapiSorulari, kapiBaslat, kapiCevapla, yakinBar, barOynanabilirMi, acilanBarlariOku, barAc,
  yuruyusBaslat, yuruyusBas, yuruyusBirak, yuruyusIlerle, yuruyorMu,
} from './macera.js';
import marka from '../../config/marka.json';
import { sokakSahnesi, oyuncuGuncelle, barSahnesi, barSahnesiSifirla, tepki, SAYFA_BASINA_KART } from './sahne.js';
import { KONULAR } from './teori/index.js';
import { dersBaslat, ileri as dersIleri, cevapla as dersCevapla, simdikiKart, simdikiSoru, harfi } from './teori/ders.js';
import { ilerlemeOku, konuBitir, acikMi, tekrarHavuzu } from './teori/ilerleme.js';
import { sekilCiz } from './teori/sekil.js';
import { soruSesi, secenekSesi, sesleriCal, sesleriDurdur, sesVarMi, sesKanali } from './sesler.js';

const $ = (kimlik) => document.getElementById(kimlik);
// Dil ve nota adı sistemi kayıtlı ayardan; yoksa Türkçe solfej. Tüm metinler buradan çevrilir.
let ayar = ayarOku(localStorage) ?? VARSAYILAN_AYAR;
let kod = null;

// Marka adı tek yerden (config/marka.json) gelir; HTML'de elle yazılmaz.
document.title = `${marka.uygulamaAdi} — ${marka.altBaslik}`;
$('uygulamaAdi').textContent = marka.uygulamaAdi;
$('altBaslik').textContent = marka.altBaslik;

let simdikiBolum = null;
let oncekiBolum = null; // Ayarlar'dan Geri ile dönülecek ekran
// Theory dersi durumu; goster() açılışta teoriZamanlayicilariTemizle() çağırır, tanım bundan önce olmalı (TDZ).
let teori = null; // { konu, durum, gorunum: 'kart' | 'soru' | 'dogru' | 'yanlis', geriKart, oge }
let teoriZamanlayicilari = [];
let sayac = null; // goster() açılışta sayaciDurdur() çağırır; tanım bundan önce olmalı (TDZ hatası)
function goster(bolum) {
  if (bolum !== 'ayarlar' && bolum !== simdikiBolum) oncekiBolum = bolum;
  simdikiBolum = bolum;
  for (const kimlik of ['dil', 'sistem', 'giris', 'onay', 'test', 'hazir', 'sokak', 'bar', 'ders', 'kartlar', 'kart', 'teoriDers', 'sonuc', 'ayarlar']) $(kimlik).hidden = kimlik !== bolum;
  // Test sırasında ayar değişirse süre ölçümü ve soru sırası bozulur; düğme yalnız test dışında görünür.
  $('ayarlarDugme').hidden = bolum === 'test';
  document.body.dataset.bolum = bolum; // tema: bölüme özel üst öğeler (logo yalnız giriş ekranında)
  if (bolum !== 'kart' && bolum !== 'teoriDers') sayaciDurdur(); // 15 dakika yalnız çalışma ekranındayken (kart / Theory dersi) akar
  if (bolum !== 'teoriDers') teoriZamanlayicilariTemizle();
}

/** Statik metinler data-metin anahtarından, seçili dilde yazılır; dil değişince yeniden çağrılır. */
function metinleriYaz() {
  document.documentElement.lang = ayar.dil;
  for (const oge of document.querySelectorAll('[data-metin]')) oge.textContent = cevir(ayar.dil, oge.dataset.metin);
}

// Dil ekranı (görev 13): bayraklar Twemoji görseli; dil adları her dilde kendi yazımıyla kalır.
// Dil kartları: yuvarlak bayrak madalyonun içine, dil adı alttaki kutunun ortasına oturur (yerler tema.css'te).
$('dilTr').innerHTML = '<img class="bayrak" src="../assets/egitim/bayrak_tr.svg" alt="" draggable="false"><span class="dil-adi">Türkçe</span>';
$('dilEn').innerHTML = '<img class="bayrak" src="../assets/egitim/bayrak_gb.svg" alt="" draggable="false"><span class="dil-adi">English</span>';

function ayariKaydet(yeniAyar) {
  ayar = yeniAyar;
  ayarYaz(localStorage, ayar);
  metinleriYaz();
  goster('giris');
}

function dilSec(dil) {
  const { ayar: yeniAyar, sistemSorulsun } = dilSecimi(dil);
  if (!sistemSorulsun) return ayariKaydet(yeniAyar);
  ayar = yeniAyar;
  metinleriYaz();
  karsilastirmaGoster();
  goster('sistem');
}

// Harf ve solfej satırları aynı renklerle; renk tek ipucu olmasın diye her rozette ad yazar (görev 14).
function karsilastirmaGoster() {
  $('karsilastirma').replaceChildren(...karsilastirmaSatirlari().map(({ notalar }) => {
    const satir = document.createElement('div');
    satir.className = 'nota-satiri';
    satir.replaceChildren(...notalar.map(({ etiket, renk }) => {
      const rozet = document.createElement('span');
      rozet.className = 'nota-rozet';
      rozet.style.setProperty('--renk', renk);
      rozet.textContent = etiket;
      return rozet;
    }));
    return satir;
  }));
}

$('dilTr').addEventListener('click', () => dilSec('tr'));
$('dilEn').addEventListener('click', () => dilSec('en'));
$('sistemHarf').addEventListener('click', () => ayariKaydet({ ...ayar, sistem: 'harf' }));
$('sistemSolfej').addEventListener('click', () => ayariKaydet({ ...ayar, sistem: 'solfej' }));
// Ayarlar: dil ve nota sistemi ayarda; ses, animasyon ve yazı boyutu görünüm tercihinde. Değişiklik anında uygulanır.
let tercih = tercihOku(localStorage);
function tercihUygula() {
  sesAyarla(tercih.ses);
  document.body.dataset.hareket = tercih.hareket ? 'normal' : 'az';
  $('sahne').dataset.yazi = tercih.yazi;
}
tercihUygula();
function ayarlariYaz() {
  $('ayarDil').innerHTML = `${emojiHtml(ayar.dil === 'tr' ? '🇹🇷' : '🇬🇧')}${cevir(ayar.dil, 'dilAdi')}`;
  $('ayarSistem').textContent = cevir(ayar.dil, ayar.sistem === 'harf' ? 'sistemHarf' : 'sistemSolfej');
  $('ayarSistem').disabled = ayar.dil === 'en'; // İngilizcede nota adı hep harf
  $('ayarSes').textContent = cevir(ayar.dil, tercih.ses ? 'acik' : 'kapali');
  $('ayarHareket').textContent = cevir(ayar.dil, tercih.hareket ? 'acik' : 'kapali');
  $('ayarYazi').textContent = cevir(ayar.dil, tercih.yazi === 'buyuk' ? 'yaziBuyuk' : 'yaziNormal');
}
function ayarDegistir(yeni) {
  ayar = yeni;
  ayarYaz(localStorage, ayar);
  metinleriYaz();
  ayarlariYaz();
}
function tercihDegistir(degisen) {
  tercih = { ...tercih, ...degisen };
  tercihYaz(localStorage, tercih);
  tercihUygula();
  ayarlariYaz();
}
$('ayarlarDugme').addEventListener('click', () => { ayarlariYaz(); goster('ayarlar'); });
// İngilizce hep harf; Türkçeye dönünce nota sistemi satırından istenirse değiştirilir.
$('ayarDil').addEventListener('click', () => ayarDegistir(ayar.dil === 'tr' ? { dil: 'en', sistem: 'harf' } : { dil: 'tr', sistem: 'solfej' }));
$('ayarSistem').addEventListener('click', () => ayarDegistir({ ...ayar, sistem: ayar.sistem === 'harf' ? 'solfej' : 'harf' }));
$('ayarSes').addEventListener('click', () => tercihDegistir({ ses: !tercih.ses }));
$('ayarHareket').addEventListener('click', () => tercihDegistir({ hareket: !tercih.hareket }));
$('ayarYazi').addEventListener('click', () => tercihDegistir({ yazi: tercih.yazi === 'buyuk' ? 'normal' : 'buyuk' }));
// Geri: ayarlardan önceki ekran; o ekran dil değişince yeniden yazılsın diye hazır/kart listesi tazelenir.
$('ayarGeri').addEventListener('click', () => {
  const hedef = oncekiBolum ?? 'giris';
  if (hedef === 'hazir') return hazirGoster();
  if (hedef === 'kartlar') return kartlariGoster();
  if (hedef === 'sokak') return sokagiGoster();
  if (hedef === 'teoriDers' && teori) { goster('teoriDers'); sayaciBaslat(); return teoriEkrani(); }
  goster(hedef);
});

metinleriYaz();
goster(acilisBolumu(ayarOku(localStorage)));

$('devam').addEventListener('click', () => {
  const giris = kodGecerliMi($('kod').value, katilimcilar);
  if (!giris) {
    $('hata').textContent = cevir(ayar.dil, 'kodHata');
    return;
  }
  kod = giris.kod;
  $('hata').textContent = '';
  // Ön testi çözmüş katılımcı (geri dönen) onayı zaten vermiştir: doğrudan ana sayfaya.
  if (onTestCozulduMu(localStorage, kod)) return hazirGoster();
  // Paylaşılan bilgisayarda önceki kişinin işareti kalmasın: her yeni kişi onayı kendisi verir.
  $('kabul').checked = false;
  $('basla').disabled = true;
  goster('onay');
});

$('kabul').addEventListener('change', (olay) => { $('basla').disabled = !olay.target.checked; });

$('basla').addEventListener('click', () => {
  if (onTestCozulduMu(localStorage, kod)) hazirGoster();
  else testiBaslat('on');
});
$('sonTestBasla').addEventListener('click', () => testiBaslat('son'));

function testiBaslat(tur) {
  const sorular = testSirasi(tur, kod);
  const kayitlar = [];
  goster('test');

  const soruyuGoster = () => {
    const soru = sorular[kayitlar.length];
    const baslangic = performance.now();
    $('ilerleme').textContent = ilerlemeMetni(kayitlar.length + 1, sorular.length, ayar);
    $('ilerlemeDolgu').style.width = `${(98 * kayitlar.length) / sorular.length}%`;
    $('soruMetni').textContent = soruMetni(soru, ayar);
    portreCiz($('portre'), soru.portre); // portre yalnız nota başı çizer, adı yazmaz: ayar gerekmez
    $('secenekler').replaceChildren(...secenekler(soru, ayar).map(({ deger, etiket }) => {
      const dugme = document.createElement('button');
      dugme.textContent = etiket;
      dugme.addEventListener('click', () => {
        const sureMs = Math.round(performance.now() - baslangic);
        kayitlar.push({ soruNo: kayitlar.length + 1, soruId: soru.id, dogru: cevapDogruMu(soru, deger), sureMs });
        if (kayitlar.length < sorular.length) soruyuGoster();
        else testiBitir(tur, kayitlar);
      });
      return dugme;
    }));
  };
  soruyuGoster();
}

function testiBitir(tur, kayitlar) {
  const kayit = { katilimciKodu: kod, testTuru: tur, tarih: new Date().toISOString(), cevaplar: kayitlar };
  // Cihaza yazma eşzamanlı başlar; Supabase gönderimi katılımcıyı bekletmez.
  testKaydet(kayit);
  if (tur === 'on') return hazirGoster();
  // Son test puanlanır ve gösterilir; ön test bilerek puansızdı.
  goster('sonuc');
  $('sonuc').dataset.tur = 'bitti';
  $('sonucMetni').textContent = cevir(ayar.dil, 'sonTestBitti');
  $('sonucPuan').textContent = cevir(ayar.dil, 'puan', puanHesapla(kayitlar));
  $('sonucDon').hidden = true;
}

// Puan gösterilmez: ön test geri bildirimi öğrenmeyi etkileyip deneyi bozmasın.
function hazirGoster() {
  goster('hazir');
  // Ana sayfa: A grubu (TheoryEDU) Theory ve Game'i görür. B grubu (video) uygulamada yalnız ön/son testi çözer;
  // konuları uygulama dışında, araştırmacının verdiği videolardan çalışır.
  const aGrubu = katilimcilar[kod] === 'A';
  $('grupMetni').textContent = aGrubu ? grupMesaji('A', ayar) : `${grupMesaji('B', ayar)} ${cevir(ayar.dil, 'bGrubuNot')}`;
  $('kartlaraGec').hidden = !aGrubu;
  $('maceraGec').hidden = !aGrubu;
  // son test yalnız ?son=1 bağlantısıyla ve bir kez çözülür.
  $('sonTestBasla').hidden = !sonTestAcikMi(location.search) || onTestCozulduMu(localStorage, kod, 'son');
  $('sonTestBasla').textContent = cevir(ayar.dil, 'sonTest');
}

// İlk ders (görev 14): her adımda tuş renklenip adı yazar, portrede yeri görünür ve ses çalar.
const dersAdimlari = ilkDersAdimlari();
let dersSira = 0;
// Piyano çizimi animasyon döngüsünden gelir; burada yalnız durum tutulur.
const dersPiyano = { tuslar: [], basili: null, basmaZamani: -1e9 };

function dersAdiminiGoster() {
  const adim = dersAdimlari[dersSira];
  Object.assign(dersPiyano, { tuslar: piyanoTuslari(adim.harf, ayar), basili: null, basmaZamani: -1e9 });
  piyanoCiz($('piyano'), dersPiyano.tuslar);
  piyanoCanlandir($('piyano'), () => dersPiyano);
  $('piyanoDurum').textContent = '';
  portreCiz($('dersPortre'), [adim.nota]);
  sesCal(adim.frekans);
}

$('derseGec').addEventListener('click', () => {
  goster('ders');
  dersSira = 0;
  $('dersBaslik').textContent = cevir(ayar.dil, 'dersBaslik');
  $('dersAciklama').textContent = cevir(ayar.dil, 'dersAciklama');
  $('dersDinle').textContent = cevir(ayar.dil, 'dinle');
  $('dersSonraki').textContent = cevir(ayar.dil, 'sonraki');
  dersAdiminiGoster();
});
// Dokunma/tıklama: basılan tuş parlar, adı yazar, sesi çalar; durum metni ekran okuyucuya da duyurulur.
$('piyano').addEventListener('pointerdown', (olay) => {
  const tuval = $('piyano');
  const kutu = tuval.getBoundingClientRect();
  const x = (olay.clientX - kutu.left) * (tuval.width / kutu.width);
  if (siyahTusMu(x, (olay.clientY - kutu.top) * (tuval.height / kutu.height), tuval.width, tuval.height)) return;
  const sonuc = tusBasildi(tusSirasi(x, tuval.width), ayar, dersAdimlari[dersSira].harf);
  if (!sonuc) return;
  olay.preventDefault();
  Object.assign(dersPiyano, { tuslar: piyanoTuslari(dersAdimlari[dersSira].harf, ayar, sonuc.harf), basili: sonuc.harf, basmaZamani: performance.now() });
  piyanoCiz(tuval, dersPiyano.tuslar);
  sesCal(sonuc.frekans);
  $('piyanoDurum').textContent = sonuc.hedefMi ? `${sonuc.etiket} · ${cevir(ayar.dil, 'dogru')}` : sonuc.etiket;
});
$('dersDinle').addEventListener('click', () => sesCal(dersAdimlari[dersSira].frekans));
$('dersSonraki').addEventListener('click', () => {
  const sonraki = dersSonrakiSira(dersSira, dersAdimlari.length);
  // Son notadan (Si) sonra ders biter; grup ekranına dönülür, çalışma oradan başlar.
  if (sonraki === null) return kartlariGoster();
  dersSira = sonraki;
  dersAdiminiGoster();
});

// ---- A grubu macerası (madde 2, parça 1): merkez sokak, 1. bar kapısı. Görseller geçici düz şekiller ----
let oyuncuX = 180;
let oyuncuYonu = 1;
let yuruyus = yuruyusBaslat(oyuncuX);

function sokagiGoster(mesaj = '') {
  goster('sokak');
  $('sokakBaslik').textContent = cevir(ayar.dil, 'sokak');
  $('sokakGir').textContent = cevir(ayar.dil, 'gir');
  $('sokakCikis').textContent = cevir(ayar.dil, 'kapat');
  $('sokakDurum').textContent = mesaj || cevir(ayar.dil, 'yurume');
  sokakSahnesi({ oyuncuX, yon: oyuncuYonu, yakin: yakinBar(oyuncuX), acilanlar: acilanBarlariOku(localStorage, kod), ad: (no) => cevir(ayar.dil, 'barAdi', { no }), yuruyor: yuruyorMu(yuruyus) });
}

// Yürüyüş: ◀ ▶ / ok tuşu basılıyken requestAnimationFrame ile sürekli (piksel/sn hızında), kısa dokunuşta bir adım.
// Mantık macera.js'te (yuruyus*); burada yalnız girdi + kare döngüsü + çizim var.
let yuruyusKaresi = 0;
let sonKareZamani = 0;
let sonYakin = yakinBar(oyuncuX);

function yuruyusKaresiCiz(zaman) {
  yuruyusKaresi = 0;
  if ($('sokak').hidden) { yuruyus = { ...yuruyus, basili: false, hedef: null }; return void oyuncuGuncelle($('oyuncu'), oyuncuX, oyuncuYonu, false); }
  const dt = Math.min(0.1, Math.max(0, (zaman - sonKareZamani) / 1000)); // sekme arkaya düşünce sıçramasın
  sonKareZamani = zaman;
  yuruyus = yuruyusIlerle(yuruyus, dt);
  oyuncuX = yuruyus.x;
  oyuncuYonu = yuruyus.yon;
  const yuruyor = yuruyorMu(yuruyus);
  oyuncuGuncelle($('oyuncu'), oyuncuX, oyuncuYonu, yuruyor);
  const yakin = yakinBar(oyuncuX);
  if (yakin !== sonYakin) { sonYakin = yakin; sokagiGoster(); }
  if (yuruyus.basili || yuruyus.hedef !== null) yuruyusKaresi = requestAnimationFrame(yuruyusKaresiCiz);
}

function yuruyusDongusu() {
  if (yuruyusKaresi) return;
  sonKareZamani = performance.now();
  yuruyusKaresi = requestAnimationFrame(yuruyusKaresiCiz);
}

function yurumeyeBasla(yon) {
  if ($('sokak').hidden) return;
  yuruyus = yuruyusBas({ ...yuruyus, x: oyuncuX }, yon, performance.now());
  oyuncuYonu = yuruyus.yon;
  oyuncuGuncelle($('oyuncu'), oyuncuX, oyuncuYonu, yuruyorMu(yuruyus)); // beklemeden: yön + yürüme hemen
  yuruyusDongusu();
}

function yurumeyiBirak(yon) {
  if (!yuruyus.basili || (yon !== undefined && yuruyus.yon !== yon)) return;
  yuruyus = yuruyusBirak(yuruyus, performance.now());
  yuruyusDongusu();
}

/** Klavyeyle (Enter/Boşluk) düğmeye basılınca gelen click: tek adım. */
function sokakta(yon) {
  yurumeyeBasla(yon);
  yurumeyiBirak(yon);
}

function yonDugmesi(dugme, yon) {
  dugme.style.touchAction = 'none';
  dugme.addEventListener('pointerdown', (olay) => {
    if (olay.button !== 0 && olay.pointerType === 'mouse') return;
    olay.preventDefault();
    try { dugme.setPointerCapture(olay.pointerId); } catch { /* yakalanamadı */ }
    yurumeyeBasla(yon);
  });
  for (const tur of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) dugme.addEventListener(tur, () => yurumeyiBirak(yon));
  dugme.addEventListener('contextmenu', (olay) => olay.preventDefault());
  // İşaretçi tıklaması pointer olaylarıyla işlendi; yalnız klavye etkinleştirmesi (detail 0) adım atar.
  dugme.addEventListener('click', (olay) => { if (olay.detail === 0) sokakta(yon); });
}

function bariAc() {
  const no = yakinBar(oyuncuX);
  if (no === null) return;
  const bar = cevir(ayar.dil, 'barAdi', { no });
  if (!barOynanabilirMi(no)) return sokagiGoster(cevir(ayar.dil, 'yakinda'));
  if (acilanBarlariOku(localStorage, kod).includes(no)) return sokagiGoster(cevir(ayar.dil, 'barlarAcik'));
  kapiyiGoster(no, bar);
}

function kapiyiGoster(no, bar) {
  goster('bar');
  let durum = kapiBaslat(kapiSorulari(no, kod));
  $('bar').dataset.bar = String(no);
  barSahnesiSifirla();
  $('barBaslik').textContent = cevir(ayar.dil, 'kapiAcik', { bar });
  $('barSokak').textContent = cevir(ayar.dil, 'sokagaDon');
  const soruyuGoster = (geri = '') => {
    barSahnesi(durum);
    $('barGeriBildirim').textContent = geri;
    // Her kilitte giriş alanları sıfırlanır; soru türü hangisini isterse o açılır.
    $('barSecenekler').replaceChildren();
    $('barPiyanoDugmeleri').replaceChildren();
    for (const kimlik of ['barPiyano', 'barKontrol', 'barTemizle', 'barCevapCal']) $(kimlik).hidden = true;
    $('barSira').textContent = '';
    if (durum.acik) {
      barAc(localStorage, kod, no);
      $('barSoru').textContent = '';
      $('barIlerleme').textContent = '';
      $('barPortre').hidden = true; // son kilidin portresi açık kapının üstünde kalmasın
      return void ($('barGeriBildirim').textContent = cevir(ayar.dil, 'barAcildi', { bar }));
    }
    const soru = durum.kuyruk[0];
    $('barIlerleme').textContent = cevir(ayar.dil, 'kilit', { n: durum.cozulen + 1, toplam: durum.toplam });
    $('barSoru').textContent = soruMetni(soru, ayar);
    cevapCalKur($('barCevapCal'), soru, 'bar');
    $('barPortre').hidden = soru.portre.length === 0;
    portreCiz($('barPortre'), soru.portre, { yanYana: siraliGirisMi(soru) });
    const cevapla = (cevap) => {
      const dogru = cevapDogruMu(soru, cevap);
      durum = kapiCevapla(durum, dogru);
      tepki($('barKarakter'), durum.acik ? 'trompet' : dogru ? 'basari' : 'yanlis', durum.acik ? 2400 : 900);
      soruyuGoster(dogru ? cevir(ayar.dil, 'dogru') : `${cevir(ayar.dil, 'yanlis')} ${cevir(ayar.dil, 'kapiYanlis')}`);
    };
    if (girisTuru(soru) === 'secim') {
      $('barSecenekler').replaceChildren(...secenekler(soru, ayar).map(({ deger, etiket }) => {
        const dugme = document.createElement('button');
        dugme.textContent = etiket;
        dugme.addEventListener('click', () => { secimSesi(soru, deger, 'bar'); cevapla(deger); });
        return dugme;
      }));
    } else {
      $('barPiyano').dataset.kilit = '0';
      piyanoCevabi(soru, { tuval: $('barPiyano'), dugmeler: $('barPiyanoDugmeleri'), kontrol: $('barKontrol'), temizle: $('barTemizle'), sira: $('barSira') }, cevapla);
    }
  };
  soruyuGoster();
}

$('maceraGec').addEventListener('click', () => sokagiGoster());
yonDugmesi($('sokakSol'), -1);
yonDugmesi($('sokakSag'), 1);
$('sokakGir').addEventListener('click', bariAc);
$('sokakCikis').addEventListener('click', hazirGoster);
$('kartlarCikis').addEventListener('click', hazirGoster);
// Paylaşılan bilgisayar: katılımcı işini bitirince çıkar, sıradaki kişi kendi koduyla girer.
// Her kişinin ilerlemesi kendi koduyla ayrı tutulduğundan çıkışta hiçbir kayıt silinmez.
$('cikis').addEventListener('click', () => {
  kod = null;
  $('kod').value = '';
  $('hata').textContent = '';
  goster('giris');
  $('kod').focus();
});
$('barSokak').addEventListener('click', () => sokagiGoster());
$('onayGeri').addEventListener('click', () => goster('giris'));
document.addEventListener('keydown', (olay) => {
  if ($('sokak').hidden) return;
  if (olay.code === 'ArrowLeft' || olay.code === 'ArrowRight') {
    olay.preventDefault();
    const yon = olay.code === 'ArrowLeft' ? -1 : 1;
    // Tuş tekrarı yok sayılır: basılı kaldıkça kare döngüsü yürütür, keyup'ta durur.
    basiliOklar.add(yon);
    if (!olay.repeat || !yuruyus.basili || yuruyus.yon !== yon) yurumeyeBasla(yon);
  }
  else if (olay.code === 'Enter') bariAc();
});
const basiliOklar = new Set();
document.addEventListener('keyup', (olay) => {
  if (olay.code !== 'ArrowLeft' && olay.code !== 'ArrowRight') return;
  const yon = olay.code === 'ArrowLeft' ? -1 : 1;
  basiliOklar.delete(yon);
  yurumeyiBirak(yon);
  // Öbür ok hâlâ basılıysa o yöne devam.
  if (basiliOklar.size && !yuruyus.basili) yurumeyeBasla([...basiliOklar][0]);
});
window.addEventListener('blur', () => { basiliOklar.clear(); yurumeyiBirak(); });

// ---- B grubu: klasik nota kartları (oyun yok, günde 15 dakika sayaç; içerik plan.js'ten A ile aynı) ----
const bugun = () => new Date().toISOString().slice(0, 10);
const sureBellegi = new Map();
const kullanilanSure = () => {
  const anahtar = kartSureAnahtari(kod, bugun());
  return Math.max(kullanilanSureOku(localStorage, anahtar), sureBellegi.get(anahtar) ?? 0);
};

function sayaciDurdur() {
  clearInterval(sayac);
  sayac = null;
}

const tokenBellegi = new Map();
const kullanilanToken = () => {
  const anahtar = kartTokenAnahtari(kod, bugun());
  return Math.max(kullanilanSureOku(localStorage, anahtar), tokenBellegi.get(anahtar) ?? 0);
};
const kotaDurumu = () => kotaNedeni({ token: kullanilanToken(), saniye: kullanilanSure() });

// Günlük kota ekranı: süre ya da yapay zekâ hakkından hangisi önce dolduysa onun nedeni yazılır.
function kotaDoldu(neden = kotaDurumu() ?? 'sure') {
  goster('sonuc');
  $('sonuc').dataset.tur = 'kota';
  $('sonucMetni').textContent = kotaMetni(neden, ayar);
  $('sonucPuan').textContent = cevir(ayar.dil, 'kotaNeden');
  $('sonucDon').hidden = true;
}

function sayaciBaslat() {
  sayaciDurdur();
  const yaz = () => {
    const metin = cevir(ayar.dil, 'kalanSure', { sure: sureMetni(kalanSaniye(kullanilanSure())) });
    $('kartSayac').textContent = metin;
    $('teoriSayac').textContent = metin;
  };
  yaz();
  sayac = setInterval(() => {
    if (!kartlarAcikMi(sureyiArtir(localStorage, kartSureAnahtari(kod, bugun()), sureBellegi))) return kotaDoldu();
    yaz();
  }, 1000);
}

$('kartlaraGec').addEventListener('click', kartlariGoster);
$('sonucDon').addEventListener('click', kartlariGoster);

function kartlariGoster() {
  if (kotaDurumu()) return kotaDoldu();
  goster('kartlar');
  $('kartlarSayac').textContent = cevir(ayar.dil, 'kalanSure', { sure: sureMetni(kalanSaniye(kullanilanSure())) });
  kartSayfasiGoster();
}

// Masa (Theory konu listesi): ilk ders + müfredat sırasıyla konular; 6 kart yuvasına sayfa sayfa.
// Bitenlerde ✔ ve ilk deneme puanı, kilitlilerde 🔒 (tıklanamaz). Eski günlük kart listesi masada gösterilmez.
let kartSayfasi = 0;
function kartSayfasiGoster() {
  const ilerleme = ilerlemeOku(localStorage, kod);
  const hepsi = [{ ilkDers: true }, ...KONULAR];
  const sayfaSayisi = Math.ceil(hepsi.length / SAYFA_BASINA_KART);
  kartSayfasi = Math.min(Math.max(kartSayfasi, 0), sayfaSayisi - 1);
  $('kartListesi').replaceChildren(...hepsi.slice(kartSayfasi * SAYFA_BASINA_KART, (kartSayfasi + 1) * SAYFA_BASINA_KART).map((konu) => {
    const dugme = document.createElement('button');
    const baslik = document.createElement('b');
    const ozet = document.createElement('span');
    ozet.className = 'konu-ozet';
    if (konu.ilkDers) {
      baslik.textContent = cevir(ayar.dil, 'ilkDersKart');
      ozet.textContent = cevir(ayar.dil, 'ilkDersOzet');
      dugme.append(baslik, ozet);
      dugme.addEventListener('click', () => $('derseGec').click());
      return dugme;
    }
    baslik.textContent = cevir(ayar.dil, konu.baslik);
    ozet.textContent = cevir(ayar.dil, konu.ozet);
    const durum = document.createElement('span');
    durum.className = 'konu-durum';
    const kayit = ilerleme.bitenler[konu.id];
    const acik = acikMi(KONULAR, ilerleme, konu.id);
    if (kayit) {
      dugme.dataset.durum = 'bitti';
      durum.textContent = `✔ ${cevir(ayar.dil, 'teoriUi.puan', { dogru: kayit.ilkDenemeDogru, toplam: kayit.toplam })}`;
    } else if (!acik) {
      dugme.dataset.durum = 'kilitli';
      dugme.disabled = true;
      dugme.title = cevir(ayar.dil, 'teoriUi.kilitNot');
      durum.innerHTML = `${emojiHtml('🔒')}${cevir(ayar.dil, 'teoriUi.kilitli')}`;
    }
    dugme.append(baslik, ozet, durum);
    dugme.dataset.konu = konu.id;
    if (acik) dugme.addEventListener('click', () => konuyuAc(konu));
    return dugme;
  }));
  $('kartOnceki').disabled = kartSayfasi === 0;
  $('kartSonraki').disabled = kartSayfasi >= sayfaSayisi - 1;
}
$('kartOnceki').addEventListener('click', () => { kartSayfasi -= 1; kartSayfasiGoster(); });
$('kartSonraki').addEventListener('click', () => { kartSayfasi += 1; kartSayfasiGoster(); });

/** Nota düğmesi: renk yalnız süs, ad her düğmede yazılı (renk tek ipucu olmasın). */
function notaDugmesi(harf, tikla) {
  const dugme = document.createElement('button');
  dugme.textContent = notaEtiketi(harf, ayar);
  dugme.style.background = NOTA_RENKLERI[harf];
  dugme.style.textShadow = '0 0 3px #000, 0 0 3px #000';
  dugme.setAttribute('aria-pressed', 'false');
  dugme.addEventListener('click', () => tikla(dugme));
  return dugme;
}

/** Cevap için piyano tuvali: tuşa dokunmak notayı işaretler/kaldırır, sesi çalar. */
function piyanoTuvali(tuval, secili, degisti) {
  const durum = { tuslar: [], basili: null, basmaZamani: -1e9 };
  const ciz = () => {
    durum.tuslar = piyanoSecimTuslari(secili, ayar);
    piyanoCiz(tuval, durum.tuslar);
  };
  piyanoCanlandir(tuval, () => durum);
  tuval.hidden = false;
  tuval.onpointerdown = (olay) => {
    if (tuval.dataset.kilit === '1') return;
    const kutu = tuval.getBoundingClientRect();
    const x = (olay.clientX - kutu.left) * (tuval.width / kutu.width);
    if (siyahTusMu(x, (olay.clientY - kutu.top) * (tuval.height / kutu.height), tuval.width, tuval.height)) return;
    const sonuc = tusBasildi(tusSirasi(x, tuval.width), ayar);
    if (!sonuc) return;
    olay.preventDefault();
    sesCal(sonuc.frekans);
    Object.assign(durum, { basili: sonuc.harf, basmaZamani: performance.now() });
    degisti(sonuc.harf);
  };
  tuval.dataset.kilit = '0';
  ciz();
  return ciz;
}

/**
 * Piyano ile cevaplanan bütün türler için ortak giriş (kart ve bar kapısı aynı kodu kullanır):
 * eksik-nota tek tuş; akor-kur/final notaları işaretler (final'de akor akor); nota-dizisi/gam sırayla çalınır.
 */
function piyanoCevabi(soru, { tuval, dugmeler, kontrol, temizle, sira }, cevapla) {
  if (soru.tur === 'eksik-nota') {
    dugmeler.replaceChildren(...NOTA_HARFLERI.map((harf) => notaDugmesi(harf, () => cevapla(harf))));
    piyanoTuvali(tuval, [], cevapla);
    return;
  }
  let ciz = () => {};
  if (siraliGirisMi(soru)) {
    // Sıralı: her basış sona eklenir (soru uzunluğu kadar); Temizle baştan başlatır.
    const calinan = [];
    const yaz = () => {
      sira.textContent = calinan.length
        ? cevir(ayar.dil, 'siraniz', { dizi: calinan.map((h) => notaEtiketi(h, ayar)).join(' – ') })
        : cevir(ayar.dil, 'siraBos');
      kontrol.disabled = calinan.length === 0;
    };
    const ekle = (harf) => {
      if (calinan.length >= soru.dogru.length) return;
      calinan.push(harf);
      yaz();
      ciz();
    };
    dugmeler.replaceChildren(...NOTA_HARFLERI.map((harf) => notaDugmesi(harf, () => { sesCal(frekans(`${harf}4`)); ekle(harf); })));
    ciz = piyanoTuvali(tuval, calinan, ekle);
    temizle.textContent = cevir(ayar.dil, 'temizle');
    temizle.hidden = false;
    temizle.disabled = false;
    temizle.onclick = () => { calinan.length = 0; yaz(); ciz(); };
    kontrol.textContent = cevir(ayar.dil, 'kontrol');
    kontrol.hidden = false;
    kontrol.onclick = () => cevapla([...calinan]);
    yaz();
    return;
  }
  // akor-kur ve final: notalar işaretlenir; final'de her akor "sonraki akor" ile sıraya eklenir.
  const secili = new Set();
  const akorlar = [];
  const toplamAkor = soru.tur === 'final' ? soru.dogru.length : 1;
  const isaretle = (harf) => {
    const dugme = [...dugmeler.children][NOTA_HARFLERI.indexOf(harf)];
    if (secili.delete(harf)) dugme.setAttribute('aria-pressed', 'false');
    else { secili.add(harf); dugme.setAttribute('aria-pressed', 'true'); }
    ciz();
  };
  dugmeler.replaceChildren(...NOTA_HARFLERI.map((harf) => notaDugmesi(harf, () => isaretle(harf))));
  ciz = piyanoTuvali(tuval, secili, isaretle);
  const kontrolYaz = () => { kontrol.textContent = cevir(ayar.dil, akorlar.length + 1 < toplamAkor ? 'sonrakiAkor' : 'kontrol'); };
  kontrolYaz();
  kontrol.hidden = false;
  kontrol.disabled = false;
  kontrol.onclick = () => {
    akorlar.push([...secili]);
    secili.clear();
    for (const d of dugmeler.children) d.setAttribute('aria-pressed', 'false');
    ciz();
    if (akorlar.length < toplamAkor) return kontrolYaz();
    cevapla(soru.tur === 'final' ? akorlar : akorlar[0]);
  };
}

// Clefi: kurallı cevap anında gelir; model yüklüyse yalnız sadeleştirir ve harcanan token günlük hakka yazılır.
let clefiSoru = null;
let clefiTakilma = 0;
motoruHazirla();

async function clefiyeSor() {
  const adim = clefiAdimi($('clefiSoru').value, Boolean(clefiSoru), clefiTakilma);
  if (!adim) return;
  clefiTakilma = adim.takilma;
  const cevap = clefiCevap(adim.metin, { soru: clefiSoru, takilma: adim.seviye, ayar });
  $('clefiSoru').value = '';
  $('clefiYanit').textContent = cevap.metin;
  tepki(document.querySelector('#clefi .clefi-poz'), 'konus', 1800);
  if (cevap.tur === 'konu-disi') return;
  const { metin: sade, token } = await sadelestir(cevap.metin, ayar.dil);
  $('clefiYanit').textContent = sade;
  tokeniArtir(localStorage, kartTokenAnahtari(kod, bugun()), tokenBellegi, token);
  if (kotaDurumu() === 'token') kotaDoldu('token');
}
$('clefiGonder').addEventListener('click', clefiyeSor);
$('clefiSoru').addEventListener('keydown', (olay) => { if (olay.code === 'Enter') clefiyeSor(); });

function kartiAc(kart) {
  goster('kart');
  sayaciBaslat();
  $('clefiGonder').textContent = cevir(ayar.dil, 'clefiGonder');
  $('clefiSoru').placeholder = cevir(ayar.dil, 'clefiSor');
  $('clefiYanit').textContent = cevir(ayar.dil, 'clefiMerhaba');
  clefiSoru = null;
  clefiTakilma = 0;
  $('kartBaslik').textContent = kartBasligi(kart, ayar);
  let sira = 0;
  let dogruSayisi = 0;

  const soruyuGoster = () => {
    const soru = kart.sorular[sira];
    clefiSoru = soru;
    clefiTakilma = 0;
    $('kartIlerleme').textContent = cevir(ayar.dil, 'ilerleme', { n: sira + 1, toplam: kart.sorular.length });
    $('kartSoru').textContent = soruMetni(soru, ayar);
    $('kartGeriBildirim').textContent = '';
    $('kartIleri').hidden = true;
    $('kartKontrol').hidden = true;
    $('kartSecenekler').replaceChildren();
    $('kartPiyanoDugmeleri').replaceChildren();
    $('kartPiyano').hidden = true;
    $('kartTemizle').hidden = true;
    $('kartSira').textContent = '';
    portreCiz($('kartPortre'), soru.portre, { yanYana: siraliGirisMi(soru) });

    // Anında geri bildirim: doğru/yanlış + yanlışsa doğru cevap; giriş düğmeleri kilitlenir.
    const cevapla = (cevap) => {
      const dogru = cevapDogruMu(soru, cevap);
      if (dogru) dogruSayisi++;
      $('kartPiyano').dataset.kilit = '1';
      for (const d of document.querySelectorAll('#kartSecenekler button, #kartPiyanoDugmeleri button, #kartKontrol, #kartTemizle')) d.disabled = true;
      $('kartGeriBildirim').textContent = dogru
        ? cevir(ayar.dil, 'dogru')
        : `${cevir(ayar.dil, 'yanlis')} ${cevir(ayar.dil, 'dogruCevap', { cevap: dogruCevapEtiketi(soru, ayar) })}`;
      $('kartIleri').hidden = false;
      $('kartIleri').textContent = cevir(ayar.dil, 'sonraki');
    };

    if (girisTuru(soru) === 'secim') {
      $('kartSecenekler').replaceChildren(...secenekler(soru, ayar).map(({ deger, etiket }) => {
        const dugme = document.createElement('button');
        dugme.textContent = etiket;
        dugme.addEventListener('click', () => cevapla(deger));
        return dugme;
      }));
    } else {
      piyanoCevabi(soru, { tuval: $('kartPiyano'), dugmeler: $('kartPiyanoDugmeleri'), kontrol: $('kartKontrol'), temizle: $('kartTemizle'), sira: $('kartSira') }, cevapla);
    }
  };

  $('kartIleri').onclick = () => {
    sira++;
    if (sira < kart.sorular.length) return soruyuGoster();
    goster('sonuc'); // kart ekranından çıkınca sayaç kendiliğinden durur
    $('sonuc').dataset.tur = 'bitti';
    $('sonucMetni').textContent = cevir(ayar.dil, 'kartBitti', { dogru: dogruSayisi, toplam: kart.sorular.length });
    $('sonucPuan').textContent = '';
    $('sonucDon').textContent = cevir(ayar.dil, 'kartlaraDon');
    $('sonucDon').hidden = false;
  };
  soruyuGoster();
}

// ---- Sesle öğretim (sesler.js): "Doğru cevabı çal" düğmesi + seçilen cevabın sesi.
// YALNIZ Theory dersi ('teori') ve bar kapıları ('bar'). ÖN/SON TEST (testiBaslat) bunları BİLEREK hiç çağırmaz:
// ses cevabı ele verir ve deneyi bozar (tests/sesler.test.js bunu denetler). Ayarlarda ses kapalıysa sesCal çalmaz.
function cevapCalDugmesi(kimlik, yerlestir) {
  const dugme = document.createElement('button');
  dugme.id = kimlik;
  dugme.type = 'button';
  dugme.className = 'dugme kucuk ses-cevap';
  dugme.hidden = true;
  yerlestir(dugme);
  return dugme;
}
cevapCalDugmesi('teoriCevapCal', (d) => $('teoriDinle').before(d));
cevapCalDugmesi('barCevapCal', (d) => $('barSecenekler').before(d));

/** Düğmeyi sorunun doğru cevap sesine bağlar; sesi çıkarılamayan soruda düğme gizli kalır. */
function cevapCalKur(dugme, soru, baglam) {
  const ses = soruSesi(soru, baglam);
  dugme.textContent = cevir(ayar.dil, 'cevabiCal');
  dugme.hidden = !sesVarMi(ses);
  dugme.onclick = () => sesleriCal(ses);
}
/** Seçilen cevabın sesi (sesi olmayan seçenekte yalnız önceki çalma kesilir). */
const secimSesi = (soru, deger, baglam) => sesleriCal(secenekSesi(soru, deger, baglam));

// ---- Theory dersi (#teoriDers): kartlar → kontroller → bitti. Akış ders.js'te (saf), burası yalnız ekranı çizer. ----
function teoriZamanlayicilariTemizle() {
  for (const z of teoriZamanlayicilari) clearTimeout(z);
  teoriZamanlayicilari = [];
}
const teoriSonra = (ms, is) => { teoriZamanlayicilari.push(setTimeout(is, ms)); };

/** cal adımlarını ses saatinde, `at` zamanlarında çalar (v: gürlük). Süre (sn) döner. */
function calOyna(cal) {
  if (!Array.isArray(cal) || !cal.length) return 0;
  let son = 0;
  sesleriDurdur(); // "Dinle" ile "Doğru cevabı çal" üst üste binmesin: aynı kanal, yeni çalma öncekini keser
  for (const adim of cal) {
    try { sesCal(frekans(adim.n), adim.d ?? 0.5, adim.v ?? 1, adim.at ?? 0, sesKanali); } catch { /* bilinmeyen nota: sessiz geç */ }
    son = Math.max(son, (adim.at ?? 0) + (adim.d ?? 0.5));
  }
  return son;
}

function konuyuAc(konu) {
  if (kotaDurumu()) return kotaDoldu();
  const havuz = tekrarHavuzu(KONULAR, ilerlemeOku(localStorage, kod));
  teori = { konu, durum: dersBaslat(konu, { tekrarHavuzu: havuz }), gorunum: 'kart', geriKart: null, oge: null };
  goster('teoriDers');
  sayaciBaslat();
  teoriEkrani({ sesli: true });
}

const teoriKarakter = () => $('teoriKarakter');

/** Kontrol sorusunun şekli: verildiyse o; nota/akor/dizi için (portreGoster ya da nota türü) portre; yoksa null. */
function soruSekli(kontrol) {
  if (kontrol.sekil) return kontrol.sekil;
  if (kontrol.tur === 'nota') return { k: 'porte', anahtar: 'sol', notalar: [{ n: kontrol.nota }] };
  if ((kontrol.tur === 'akor' || kontrol.tur === 'dizi') && kontrol.portreGoster) {
    return { k: 'porte', anahtar: 'sol', notalar: kontrol.notalar.map((n) => ({ n })), yanYana: kontrol.tur === 'dizi' };
  }
  return null;
}

/** Piyano girişine uyarlama: mevcut piyanoCevabi bar/kart soru türlerini tanır. */
function piyanoSorusu(kontrol) {
  if (kontrol.tur === 'nota') return { tur: 'eksik-nota' };
  if (kontrol.tur === 'dizi') return { tur: 'nota-dizisi', dogru: kontrol.notalar.map(harfi) };
  return { tur: 'akor-kur', dogru: kontrol.notalar.map(harfi) };
}

function teoriGirisleriniSifirla() {
  $('teoriSecenekler').replaceChildren();
  $('teoriPiyanoDugmeleri').replaceChildren();
  $('teoriPiyano').hidden = true;
  $('teoriSira').textContent = '';
  $('teoriGeriBildirim').textContent = '';
  $('teoriGeriBildirim').dataset.tur = '';
  for (const k of ['teoriDinle', 'teoriCevapCal', 'teoriTemizle', 'teoriKontrol', 'teoriTekrar', 'teoriIleri']) { $(k).hidden = true; $(k).disabled = false; }
}

function sekliGoster(sekil) {
  $('teoriSekil').hidden = !sekil;
  if (sekil) sekilCiz($('teoriSekil'), sekil, ayar);
}

function metinYaz(anahtarlar, { soru = false } = {}) {
  $('teoriMetin').dataset.soru = soru ? '1' : '0';
  $('teoriMetin').replaceChildren(...anahtarlar.map((a) => {
    const p = document.createElement('p');
    p.textContent = cevir(ayar.dil, a);
    return p;
  }));
}

/** Ekranı teori durumuna göre baştan kurar. sesli: kart/dinle sorusunun sesi kendiliğinden çalsın. */
function teoriEkrani({ sesli = false } = {}) {
  if (!teori) return;
  teoriZamanlayicilariTemizle();
  const { konu, durum } = teori;
  teoriGirisleriniSifirla();
  $('teoriBaslik').textContent = cevir(ayar.dil, konu.baslik);
  $('teoriDinle').textContent = cevir(ayar.dil, 'teoriUi.dinle');
  $('teoriIleri').textContent = cevir(ayar.dil, 'teoriUi.ileri');
  $('teoriTekrar').textContent = cevir(ayar.dil, 'teoriUi.tekrarDene');
  $('teoriDers').dataset.asama = teori.gorunum;
  $('teoriSekil').style.visibility = '';
  $('teoriMetin').style.visibility = '';

  if (durum.asama === 'bitti') return teoriBitti();

  if (teori.gorunum === 'kart') {
    const kart = simdikiKart(konu, durum);
    $('teoriIlerleme').textContent = cevir(ayar.dil, 'teoriUi.anlatim', { n: durum.kartSira + 1, toplam: durum.kartSayisi });
    sekliGoster(kart.sekil);
    metinYaz(kart.metin);
    $('teoriIleri').hidden = false;
    if (kart.cal?.length) {
      $('teoriDinle').hidden = false;
      $('teoriDinle').onclick = () => calOyna(kart.cal);
      if (kart.sesOnce && sesli) {
        // Ses önce: metin ve şekil 2.4 sn sonra (önce kulak, sonra sembol)
        $('teoriSekil').style.visibility = 'hidden';
        $('teoriMetin').style.visibility = 'hidden';
        $('teoriGeriBildirim').textContent = cevir(ayar.dil, 'teoriUi.dinleyin');
        calOyna(kart.cal);
        teoriSonra(2400, () => {
          $('teoriSekil').style.visibility = '';
          $('teoriMetin').style.visibility = '';
          $('teoriGeriBildirim').textContent = '';
        });
      } else if (sesli) teoriSonra(250, () => calOyna(kart.cal));
    }
    $('teoriIleri').onclick = () => {
      teori.durum = dersIleri(teori.durum);
      teori.gorunum = teori.durum.asama === 'kart' ? 'kart' : 'soru';
      teoriEkrani({ sesli: true });
    };
    return;
  }

  const oge = teori.gorunum === 'soru' ? simdikiSoru(durum) : teori.oge;
  const kontrol = oge.kontrol;
  const ust = cevir(ayar.dil, 'teoriUi.soru', { n: Math.min(durum.cozulen + 1, durum.toplam), toplam: durum.toplam });
  $('teoriIlerleme').textContent = oge.kaynak === 'tekrar' ? `${ust} · ${cevir(ayar.dil, 'teoriUi.tekrarSoru')}` : ust;

  if (teori.gorunum === 'yanlis') {
    // Düzeltme: neden cümlesi + ilgili kartın şekli yeniden; "Tekrar dene" soruyu kuyruktan getirir.
    const geri = teori.geriKart;
    sekliGoster(geri?.sekil ?? soruSekli(kontrol));
    metinYaz(geri ? geri.metin : []);
    $('teoriGeriBildirim').textContent = `${cevir(ayar.dil, 'teoriUi.yanlis')} ${cevir(ayar.dil, kontrol.neden)}`;
    $('teoriGeriBildirim').dataset.tur = 'yanlis';
    if (geri?.cal?.length) { $('teoriDinle').hidden = false; $('teoriDinle').onclick = () => calOyna(geri.cal); }
    cevapCalKur($('teoriCevapCal'), kontrol, 'teori');
    $('teoriTekrar').hidden = false;
    $('teoriTekrar').onclick = () => { teori.gorunum = 'soru'; teoriEkrani({ sesli: true }); };
    return;
  }

  sekliGoster(soruSekli(kontrol));
  metinYaz([kontrol.soru], { soru: true });
  cevapCalKur($('teoriCevapCal'), kontrol, 'teori');
  if (kontrol.cal?.length) {
    $('teoriDinle').hidden = false;
    $('teoriDinle').onclick = () => calOyna(kontrol.cal);
    if (sesli && teori.gorunum === 'soru' && kontrol.tur === 'dinle') teoriSonra(300, () => calOyna(kontrol.cal));
  }

  if (teori.gorunum === 'dogru') {
    $('teoriGeriBildirim').textContent = cevir(ayar.dil, 'teoriUi.dogru');
    $('teoriGeriBildirim').dataset.tur = 'dogru';
    $('teoriIleri').hidden = false;
    $('teoriIleri').onclick = () => { teori.gorunum = 'soru'; teoriEkrani({ sesli: true }); };
    return;
  }

  const cevapla = (cevap) => {
    const sonuc = dersCevapla(teori.durum, cevap);
    teori.durum = sonuc.durum;
    teori.oge = sonuc.oge;
    teori.geriKart = sonuc.geriKart;
    teori.gorunum = sonuc.dogru ? 'dogru' : 'yanlis';
    tepki(teoriKarakter(), sonuc.dogru ? 'basari' : 'yanlis', 900);
    if (sonuc.dogru && teori.durum.asama === 'bitti') {
      konuBitir(localStorage, kod, teori.konu.id, teori.durum.ilkDenemeDogru, teori.durum.toplam);
    }
    teoriEkrani();
  };

  if (kontrol.tur === 'secim' || kontrol.tur === 'dinle') {
    $('teoriSecenekler').replaceChildren(...kontrol.secenekler.map((anahtar, i) => {
      const dugme = document.createElement('button');
      dugme.textContent = cevir(ayar.dil, anahtar);
      dugme.addEventListener('click', () => { secimSesi(kontrol, i, 'teori'); cevapla(i); });
      return dugme;
    }));
  } else {
    $('teoriPiyano').dataset.kilit = '0';
    piyanoCevabi(piyanoSorusu(kontrol), {
      tuval: $('teoriPiyano'), dugmeler: $('teoriPiyanoDugmeleri'), kontrol: $('teoriKontrol'), temizle: $('teoriTemizle'), sira: $('teoriSira'),
    }, cevapla);
  }
}

function teoriBitti() {
  const { durum } = teori;
  $('teoriDers').dataset.asama = 'bitti';
  $('teoriIlerleme').textContent = cevir(ayar.dil, 'teoriUi.konuBitti');
  sekliGoster(null);
  $('teoriMetin').dataset.soru = '1';
  const satir1 = document.createElement('p');
  satir1.className = 'teori-bitti';
  satir1.textContent = cevir(ayar.dil, 'teoriUi.konuBitti');
  const satir2 = document.createElement('p');
  satir2.textContent = cevir(ayar.dil, 'teoriUi.sonuc', { dogru: durum.ilkDenemeDogru, toplam: durum.toplam });
  $('teoriMetin').replaceChildren(satir1, satir2);
  tepki(teoriKarakter(), 'trompet', 2400);
  $('teoriIleri').hidden = false;
  $('teoriIleri').textContent = cevir(ayar.dil, 'teoriUi.konuListesi');
  $('teoriIleri').onclick = teoriListeyeDon;
}

function teoriListeyeDon() {
  teori = null;
  kartlariGoster();
}
$('teoriListe').addEventListener('click', teoriListeyeDon);
// Yazı tipleri geç yüklenirse şekil yazıları doğru fontla yeniden çizilsin.
document.fonts?.ready.then(() => { if (teori && !$('teoriDers').hidden) teoriEkrani(); });
// Yalnız geliştirme sunucusunda (vite dev): otomatik ekran testleri şu anki soruyu okuyabilsin. Derlemede yer almaz.
if (import.meta.env?.DEV) globalThis.__teoriDurumu = () => teori && { asama: teori.durum.asama, soru: simdikiSoru(teori.durum)?.kontrol ?? null };
