// İlk ders (görev 14): 7 tuşlu piyano, Do'dan Si'ye. Renk, frekans ve ad teori.js'ten gelir.
// Renk asla tek ipucu değil: renklenen tuşun üstüne adı da yazılır (renk körü kullanıcılar için).
import { NOTA_HARFLERI, NOTA_RENKLERI, frekans } from './teori.js';
import { notaEtiketi } from './dil.js';

// Sönük tuş krem (tasarım: saf beyaz yok), kontur mürekkep rengi.
export const BEYAZ = '#F3E9D2';
const MUREKKEP = '#16130F';

// Siyah tuşlar gerçek piyanodaki gibi: Do-Re, Re-Mi, Fa-Sol, Sol-La, La-Si arasında (Mi-Fa ve Si-Do arasında yok).
// Ders yalnız beyaz tuşları öğretir; siyahlar beyazların yerini tanıtmak için çizilir, basılınca nota seçilmez.
export const SIYAH_TUS_SINIRLARI = [1, 2, 4, 5, 6]; // siyah tuşun ortası, bu sıradaki beyaz tuşun sol kenarında
const SIYAH_EN = 0.6; // beyaz tuş genişliğine oranla
const SIYAH_BOY = 0.6; // tuval yüksekliğine oranla (etiketler 0.8'de, üst üste binmez)

/** (x, y) bir siyah tuşun üstündeyse true. Tuval koordinatlarıyla çalışır; beyaz tuş sayısı varsayılan 7. */
export function siyahTusMu(x, y, genislik, yukseklik, tusSayisi = NOTA_HARFLERI.length) {
  if (![x, y, genislik, yukseklik].every(Number.isFinite) || y < 0 || y >= yukseklik * SIYAH_BOY) return false;
  const beyaz = genislik / tusSayisi;
  return SIYAH_TUS_SINIRLARI.some((i) => Math.abs(x - i * beyaz) < (beyaz * SIYAH_EN) / 2);
}

/** Öğretilen tuş ve basılan tuş kendi renginde ve etiketli; diğerleri beyaz ve etiketsiz. */
export function piyanoTuslari(aktifHarf, ayar, basiliHarf = null) {
  return NOTA_HARFLERI.map((harf) => (harf === aktifHarf || harf === basiliHarf
    ? { harf, aktif: true, renk: NOTA_RENKLERI[harf], etiket: notaEtiketi(harf, ayar) }
    : { harf, aktif: false, renk: BEYAZ, etiket: '' }));
}

/** Kartlarda cevap girişi: işaretli tüm tuşlar kendi renginde ve etiketli; gerisi beyaz. */
export function piyanoSecimTuslari(seciliHarfler, ayar) {
  const secili = new Set(seciliHarfler);
  return NOTA_HARFLERI.map((harf) => (secili.has(harf)
    ? { harf, aktif: true, renk: NOTA_RENKLERI[harf], etiket: notaEtiketi(harf, ayar) }
    : { harf, aktif: false, renk: BEYAZ, etiket: '' }));
}

/** Tuval içindeki yatay konumdan (x, tuval genişliği) tuşun sırası; tuval dışı ya da geçersiz değer null. */
export function tusSirasi(x, genislik, tusSayisi = NOTA_HARFLERI.length) {
  if (!Number.isFinite(x) || !(genislik > 0) || x < 0 || x >= genislik) return null;
  return Math.floor((x / genislik) * tusSayisi);
}

/** Basılan tuşun geri bildirimi: ses frekansı, seçili sisteme göre ad ve öğretilen tuşa denk gelip gelmediği. */
export function tusBasildi(sira, ayar, hedefHarf = null) {
  const harf = NOTA_HARFLERI[sira];
  if (!harf) return null;
  return { harf, etiket: notaEtiketi(harf, ayar), frekans: frekans(`${harf}4`), hedefMi: harf === hedefHarf };
}

/** Dersin 7 adımı Do4'ten Si4'e: tuş, portredeki nota ve ses aynı kaynaktan. */
export const ilkDersAdimlari = () => NOTA_HARFLERI.map((harf) => ({ harf, nota: `${harf}4`, frekans: frekans(`${harf}4`) }));

/** Sonraki adımın sırası; son adımdan sonra null (ders biter). */
export const dersSonrakiSira = (sira, toplam) => (sira + 1 < toplam ? sira + 1 : null);

/** Nefes alır gibi parlama: 0.35–1 arası, ~1.4 sn'de bir tur (görsel üretmeden kodla animasyon). */
export function parlamaDegeri(ms, turMs = 1400) {
  if (!Number.isFinite(ms)) return 1;
  return 0.35 + 0.65 * (0.5 + 0.5 * Math.sin((ms / turMs) * Math.PI * 2));
}

/** Basılan tuşun parlaması: basınca 1, 300 ms içinde 0'a söner. */
export function basmaGucu(gecenMs, sureMs = 300) {
  if (!Number.isFinite(gecenMs) || gecenMs < 0 || gecenMs >= sureMs) return 0;
  return 1 - gecenMs / sureMs;
}

/** Tuval başına tek animasyon döngüsü; tuval gizliyken çizmez. Hareket azaltma ayarı açıksa parlama sabit kalır. */
const canliTuvaller = new Map();
export function piyanoCanlandir(tuval, durumVer) {
  const yeni = !canliTuvaller.size;
  canliTuvaller.set(tuval, durumVer);
  if (!yeni || typeof requestAnimationFrame !== 'function') return;
  const azHareket = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches || globalThis.document?.body?.dataset.hareket === 'az';
  const kare = (zaman) => {
    for (const [t, ver] of canliTuvaller) {
      if (!t.isConnected) { canliTuvaller.delete(t); continue; }
      if (t.offsetParent === null) continue;
      const d = ver();
      piyanoCiz(t, d.tuslar, {
        parlama: azHareket() ? 1 : parlamaDegeri(zaman),
        basili: d.basili ?? null,
        basma: azHareket() ? 0 : basmaGucu(zaman - (d.basmaZamani ?? -1e9)),
      });
    }
    if (canliTuvaller.size) requestAnimationFrame(kare);
  };
  requestAnimationFrame(kare);
}

export function piyanoCiz(tuval, tuslar, { parlama = 1, basili = null, basma = 0 } = {}) {
  const c = tuval.getContext('2d');
  const genislik = tuval.width / tuslar.length;
  const yukseklik = tuval.height;
  c.fillStyle = '#120a22';
  c.fillRect(0, 0, tuval.width, yukseklik);
  c.textAlign = 'center';
  c.textBaseline = 'middle';

  // Önce sönük tuşlar, sonra yananlar: parlama halesi komşu tuşların altında kalmasın.
  const sira = tuslar.map((tus, i) => [tus, i]).sort(([a], [b]) => Number(a.aktif) - Number(b.aktif));
  sira.forEach(([tus, i]) => {
    const x = i * genislik;
    // Parlama kodla canlanır: öğretilen tuş nefes alır gibi yanıp söner, basılan tuş kısa bir an parlar ve aşağı iner.
    const basiliMi = tus.harf === basili && basma > 0;
    const in_ = basiliMi ? Math.round(3 * basma) : 0;
    c.shadowColor = tus.renk;
    c.shadowBlur = tus.aktif ? 6 + 22 * parlama + (basiliMi ? 18 * basma : 0) : 0;
    c.fillStyle = tus.renk;
    // Yanan tuşta iki kat çizim: hale belirginleşir.
    for (let k = tus.aktif ? 2 : 1; k > 0; k -= 1) c.fillRect(x + 2, 2 + in_, genislik - 4, yukseklik - 4 - in_);
    c.shadowBlur = 0;
    if (basiliMi) {
      c.fillStyle = `rgba(255,255,255,${(0.35 * basma).toFixed(3)})`;
      c.fillRect(x + 2, 2 + in_, genislik - 4, yukseklik - 4 - in_);
    }
    c.strokeStyle = MUREKKEP;
    c.lineWidth = 2;
    c.strokeRect(x + 2, 2, genislik - 4, yukseklik - 4);
  });

  // Siyah tuşlar beyazların üstüne: hangi beyazın Do, hangisinin Fa olduğu bu desenden okunur.
  if (tuslar.length === NOTA_HARFLERI.length) {
    for (const i of SIYAH_TUS_SINIRLARI) {
      const en = genislik * SIYAH_EN;
      c.fillStyle = MUREKKEP;
      c.fillRect(i * genislik - en / 2, 2, en, yukseklik * SIYAH_BOY);
      c.strokeStyle = '#000000';
      c.lineWidth = 2;
      c.strokeRect(i * genislik - en / 2, 2, en, yukseklik * SIYAH_BOY);
    }
  }

  tuslar.forEach((tus, i) => {
    if (!tus.etiket) return;
    // Beyaz yazı + siyah kontur: yedi rengin hepsinde okunur.
    c.font = `bold ${Math.round(genislik * 0.38)}px system-ui, sans-serif`;
    c.lineWidth = 4;
    c.lineJoin = 'round'; // M gibi harflerde kontur sivri çıkmasın
    c.strokeText(tus.etiket, (i + 0.5) * genislik, yukseklik * 0.8);
    c.fillStyle = '#ffffff';
    c.fillText(tus.etiket, (i + 0.5) * genislik, yukseklik * 0.8);
  });
}

let sesBaglami = null;

/** Notayı kısa bir tonla çalar. Tarayıcıda ses yoksa false döner; ders yine sürer. */
let sesAcikMi = true;
/** Ayarlardaki Ses anahtarı: kapalıyken hiçbir nota çalmaz. */
export function sesAyarla(acik) { sesAcikMi = Boolean(acik); }

/**
 * gurluk: 0–1 ses gücü (cal adımlarındaki `v`; nüans konusu buna dayanır). Verilmezse 1 (eski davranış).
 * gecikmeSn: ses saatinde ileri tarihli başlangıç (gösterim dizileri titremesiz çalsın).
 * kanal: verilirse osilatör bu kümeye eklenir; sahibi hepsini durdurabilir (yeni çalma öncekini keser).
 */
export function sesCal(hz, sureSn = 0.8, gurluk = 1, gecikmeSn = 0, kanal = null) {
  if (!sesAcikMi) return false;
  const Baglam = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Baglam) return false;
  sesBaglami ??= new Baglam();
  const osilator = sesBaglami.createOscillator();
  const kazanc = sesBaglami.createGain();
  const simdi = sesBaglami.currentTime + (Number.isFinite(gecikmeSn) && gecikmeSn > 0 ? gecikmeSn : 0);
  const guc = Number.isFinite(gurluk) ? Math.min(1, Math.max(0.02, gurluk)) : 1;
  osilator.type = 'triangle';
  osilator.frequency.value = hz;
  kazanc.gain.setValueAtTime(0.3 * guc, simdi);
  kazanc.gain.exponentialRampToValueAtTime(0.001, simdi + sureSn);
  osilator.connect(kazanc).connect(sesBaglami.destination);
  osilator.start(simdi);
  osilator.stop(simdi + sureSn);
  // kanal (Set): kesilebilir çalma (sesler.js) — biten osilatör kümeden çıkar.
  if (kanal) { kanal.add(osilator); osilator.onended = () => kanal.delete(osilator); }
  return true;
}
