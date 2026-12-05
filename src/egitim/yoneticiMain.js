// Yönetici sayfası arayüzü: PIN → veritabanı fonksiyonu → tablolar + CSV indirme.
import { yoneticiVerisiGetir, tablolar, csvUret } from './yonetici.js';
import marka from '../../config/marka.json';
import katilimcilar from '../../config/katilimcilar.json';

const $ = (kimlik) => document.getElementById(kimlik);
document.title = `${marka.uygulamaAdi} — Yönetici`;
$('uygulamaAdi').textContent = `${marka.uygulamaAdi} · Yönetici`;
const BASLIKLAR = { gelisim: 'Katılımcı gelişimi (A = TheoryEDU, B = video)', testler: 'Ön/son testler', cevaplar: 'Test cevapları' };

function tabloCiz(ad, { sutunlar, satirlar }) {
  const bolum = document.createElement('section');
  const baslik = document.createElement('h2');
  baslik.textContent = `${BASLIKLAR[ad]} (${satirlar.length})`;
  const indir = document.createElement('button');
  indir.textContent = 'CSV indir';
  indir.addEventListener('click', () => {
    const baglanti = document.createElement('a');
    baglanti.href = URL.createObjectURL(new Blob([csvUret(sutunlar, satirlar)], { type: 'text/csv;charset=utf-8' }));
    baglanti.download = `theoryedu-${ad}.csv`;
    baglanti.click();
    URL.revokeObjectURL(baglanti.href);
  });
  const kap = document.createElement('div');
  kap.className = 'tablo-kap';
  const tablo = document.createElement('table');
  const ust = tablo.createTHead().insertRow();
  for (const s of sutunlar) ust.appendChild(Object.assign(document.createElement('th'), { textContent: s }));
  const alt = tablo.createTBody();
  for (const satir of satirlar) {
    const tr = alt.insertRow();
    for (const s of sutunlar) tr.insertCell().textContent = satir[s] ?? '';
  }
  kap.appendChild(tablo);
  bolum.append(baslik, indir, kap);
  return bolum;
}

$('pinForm').addEventListener('submit', async (olay) => {
  olay.preventDefault();
  $('hata').textContent = '';
  try {
    const veri = await yoneticiVerisiGetir($('pin').value);
    $('pin').value = '';
    $('giris').hidden = true;
    $('sonuclar').replaceChildren(...Object.entries(tablolar(veri, katilimcilar)).map(([ad, t]) => tabloCiz(ad, t)));
  } catch (hata) {
    $('hata').textContent = hata.message;
  }
});
