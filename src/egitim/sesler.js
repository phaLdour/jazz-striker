// Sesle öğretim: "Doğru cevabı çal" düğmesi ve seçilen cevabın sesi.
// Üst kısım SAF: sorudan hangi notaların hangi sırayla çalınacağını çıkarır (frekans değil, nota adı).
// Alt kısım (sesleriCal) çalma tarafıdır; piyano.js'teki sesCal'ı kullanır.
//
// ÖN TEST / SON TEST: bu sesler orada YOKTUR (ses cevabı ele verir, deneyi bozar).
// baglam === 'test' ya da test sorusu (`bolum` alanı olan soru) → her zaman boş ses döner.
import { AKORLAR, GAMLAR, akorNotalari, notayiAyir } from './teori.js';
import { sesCal } from './piyano.js';

/** @typedef {{ notalar: string[], at: number, sure: number, v?: number, arpej?: number }} SesAdimi */
/** @typedef {{ adimlar: SesAdimi[] }} Ses */

/** Ses çalınabilen bağlamlar: Theory dersi ve Game (bar kapıları). Test bilerek yok. */
export const SESLI_BAGLAMLAR = Object.freeze(['teori', 'bar']);
export const sesliBaglamMi = (baglam) => SESLI_BAGLAMLAR.includes(baglam);

const bos = () => ({ adimlar: [] });
const ses = (adimlar) => ({ adimlar: adimlar.filter(Boolean) });
/** Test sorusu mu? testSorulari() her soruya `bolum` ('a' | 'b') koyar; derslerde ve barlarda bu alan yok. */
const testSorusuMu = (soru) => Boolean(soru && (soru.bolum || /^t-/.test(String(soru.id ?? ''))));
const sessizMi = (soru, baglam) => !soru || !sesliBaglamMi(baglam) || testSorusuMu(soru);

// ---- Nota yardımcıları (saf) ----
const KROMATIK = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const HARF_YARIM = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const HARFLER = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

function midi(nota) {
  const e = /^([A-G])(#|b|♯|♭)?(-?\d)$/.exec(String(nota));
  if (!e) throw new Error(`Geçersiz nota: ${nota}`);
  const degisim = e[2] === '#' || e[2] === '♯' ? 1 : e[2] ? -1 : 0;
  return 12 * (Number(e[3]) + 1) + HARF_YARIM[e[1]] + degisim;
}
const mididen = (m) => `${KROMATIK[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;

/** Notayı n yarım ses kaydırır (diyezli adla): yarimSes('A4', 4) → 'C#5'. */
export const yarimSes = (nota, n) => mididen(midi(nota) + n);

/** Beyaz tuşlarda n basamak yukarı: diyatonikYukari('C4', 2) → 'E4' (üçlü), 4 → 'G4' (beşli). */
export function diyatonikYukari(nota, n) {
  const { harf, oktav } = notayiAyir(nota);
  const sira = oktav * 7 + HARFLER.indexOf(harf) + n;
  return `${HARFLER[((sira % 7) + 7) % 7]}${Math.floor(sira / 7)}`;
}

/** Kök üzerinde üçlü akor: majör 4+3, minör 3+4 yarım ses. */
export const ucluAkor = (kok, karakter) => [kok, yarimSes(kok, karakter === 'minor' ? 3 : 4), yarimSes(kok, 7)];

/** Adım kalıbından gam: 'TTYTTTY' → kökten 8 nota. */
export function kaliptanGam(kok, kalip) {
  const notalar = [kok];
  for (const adim of kalip) notalar.push(yarimSes(notalar[notalar.length - 1], adim === 'T' ? 2 : 1));
  return notalar;
}

// ---- Ses kalıpları (saf) ----
const TEK_SURE = 0.9;
const SIRA_ARA = 0.45;
const SIRA_SURE = 0.4;
const AKOR_SURE = 1.4;
const ARPEJ = 0.07; // hafif arpej: notalar 70 ms arayla girer, sonra birlikte tınlar

export const tekNota = (nota, v) => ses([{ notalar: [nota], at: 0, sure: TEK_SURE, ...(v ? { v } : {}) }]);
export const sirali = (notalar, ara = SIRA_ARA, sure = SIRA_SURE) => ses(notalar.map((n, i) => ({ notalar: [n], at: +(i * ara).toFixed(3), sure })));
export const akorSesi = (notalar, at = 0) => ses([{ notalar: [...notalar], at, sure: AKOR_SURE, arpej: ARPEJ }]);
/** Aralık: iki nota önce sırayla, sonra birlikte. */
export const aralikSesi = (alt, ust) => ses([
  { notalar: [alt], at: 0, sure: 0.5 },
  { notalar: [ust], at: 0.55, sure: 0.5 },
  { notalar: [alt, ust], at: 1.2, sure: 1.1 },
]);
/** Akor yürüyüşü: akorlar birer saniye arayla. */
export const yuruyus = (akorlar, ara = 1) => ses(akorlar.map((notalar, i) => ({ notalar: [...notalar], at: i * ara, sure: 0.9, arpej: 0.04 })));
/** Konu verisindeki `cal` adımları ({ n, at, d, v }) → ses adımları; nota adı ve zamanlar korunur. */
export const caldan = (cal) => ses((cal ?? []).map((a) => ({ notalar: [a.n], at: a.at ?? 0, sure: a.d ?? 0.5, ...(a.v != null ? { v: a.v } : {}) })));
const ardArda = (...sesler) => {
  let t = 0;
  const adimlar = [];
  for (const s of sesler) {
    for (const a of s.adimlar) adimlar.push({ ...a, at: +(a.at + t).toFixed(3) });
    t = Math.max(t, ...adimlar.map((a) => a.at + a.sure)) + 0.15;
  }
  return ses(adimlar);
};

// ---- Theory konularında seçmeli soruların sesleri (soru metin anahtarı → seçenek başına ses; null = sessiz) ----
const AK = (ad) => akorNotalari(ad); // AKORLAR'daki akor, portredeki gibi kökten yukarı (Am = A4 C5 E5)
const G7 = ['G4', 'B4', 'D5', 'F5'];
const DM7 = ['D4', 'F4', 'A4', 'C5'];
const CMAJ7 = ['C4', 'E4', 'G4', 'B4'];
const EM7 = ['E4', 'G4', 'B4', 'D5'];
const AM7 = ['A4', 'C5', 'E5', 'G5'];
const gurlukDizisi = (gurluklar) => ses(gurluklar.map((v, i) => ({ notalar: ['G4'], at: i * 0.4, sure: 0.32, v })));
const kontroldenSes = (i) => (k) => (Array.isArray(k.cal) && k.cal[i] ? caldan([{ ...k.cal[i], at: 0 }]) : null);

/** @type {Record<string, (kontrol: any) => (Ses | null)[]>} */
const TEORI_SECENEK_SESLERI = {
  'teori.porte.s3': () => ['E4', 'G4', 'B4', 'D5'].map((n) => tekNota(n)),
  'teori.porte.s4': (k) => [kontroldenSes(0)(k), kontroldenSes(1)(k)],
  'teori.porte.s5': () => [tekNota('A4'), tekNota('F4')],
  'teori.porte.t1': () => ['F4', 'A4', 'G4', 'B4'].map((n) => tekNota(n)),
  'teori.anahtar.s1': () => ['E4', 'G4', 'B4', 'D5'].map((n) => tekNota(n)),
  'teori.anahtar.s2': () => ['G2', 'B2', 'D3', 'F3'].map((n) => tekNota(n)),
  'teori.aralik.s1': () => ['D4', 'E4', 'G4', 'C5'].map((n) => aralikSesi('C4', n)),
  'teori.aralik.s2': () => ['E4', 'F4', 'G4', 'A4'].map((n) => aralikSesi('C4', n)),
  'teori.aralik.s3': () => ['D4', 'E4', 'G4', 'C5'].map((n) => aralikSesi('C4', n)),
  'teori.aralik.t1': () => ['G4', 'A4', 'C5', 'F5'].map((n) => aralikSesi('F4', n)),
  'teori.aralik.t2': () => ['G4', 'A4', 'B4', 'C5'].map((n) => aralikSesi('E4', n)),
  'teori.diyez.s1': () => [sirali(['C4', 'C#4']), sirali(['C4', 'B3']), null],
  'teori.diyez.s2': () => [sirali(['B4', 'C5']), sirali(['B4', 'A#4']), tekNota('B4')],
  'teori.diyez.s3': () => [['C4', 'D4'], ['E4', 'F4'], ['F4', 'G4'], ['A4', 'B4']].map((c) => sirali(c)),
  'teori.diyez.s4': () => [sirali(['C4', 'C#4']), sirali(['C4', 'B3']), sirali(['C4', 'C4'])],
  'teori.diyez.s5': () => [sirali(['E4', 'F4']), null, sirali(['E4', 'D4'])],
  'teori.nuans.s1': () => [tekNota('G4', 0.12), tekNota('G4', 0.6), sirali(['G4', 'G4', 'G4', 'G4'], 0.14, 0.1)],
  'teori.nuans.s2': (k) => [kontroldenSes(0)(k), kontroldenSes(1)(k)],
  'teori.nuans.s3': () => [gurlukDizisi([0.08, 0.18, 0.32, 0.5]), null, gurlukDizisi([0.3, 0.3, 0.3, 0.3])],
  'teori.nuans.s4': () => [gurlukDizisi([0.08, 0.18, 0.32, 0.5]), gurlukDizisi([0.5, 0.32, 0.18, 0.08]), gurlukDizisi([0.55, 0.55, 0.55, 0.55])],
  'teori.nuans.s5': () => [gurlukDizisi([0.1, 0.3, 0.6]), gurlukDizisi([0.6, 0.3, 0.1]), gurlukDizisi([0.3, 0.1, 0.6])],
  'teori.nuans.t1': (k) => [kontroldenSes(0)(k), kontroldenSes(1)(k)],
  'teori.tonlar.s1': () => ['F4', 'F#4', 'G4'].map((n) => sirali(['E4', n])),
  'teori.tonlar.s2': () => [sirali(['C4', 'C#4']), sirali(['C4', 'D4'])],
  'teori.tonlar.s3': () => [sirali(['E4', 'F4']), sirali(['E4', 'F#4'])],
  'teori.tonlar.s4': () => [sirali(['F4', 'F#4']), sirali(['F4', 'G4'])],
  'teori.tonlar.s5': () => [tekNota('F#4'), tekNota('F4'), tekNota('E4')],
  'teori.tonlar.t1': () => [sirali(['C4', 'D4']), sirali(['B4', 'C5']), sirali(['G4', 'A4'])],
  'teori.majorgam.s1': () => ['TTYTTTY', 'TYTTYTT', 'TTTYTTY'].map((k) => sirali(kaliptanGam('C4', k))),
  'teori.majorgam.s3': () => [['D4', 'E4', 'A4', 'B4'], ['E4', 'F4', 'B4', 'C5'], ['C4', 'D4', 'G4', 'A4']].map((c) => sirali(c)),
  'teori.majorgam.s4': () => [null, sirali(kaliptanGam('C4', 'TTYTTTY')), null],
  'teori.majorgam.t1': () => [tekNota('F4'), tekNota('A4'), tekNota('G4')],
  'teori.araliknitelik.s1': () => [3, 4, 5].map((n) => aralikSesi('C4', yarimSes('C4', n))),
  'teori.araliknitelik.s2': () => [aralikSesi('E4', 'G#4'), aralikSesi('E4', 'G4'), aralikSesi('E4', 'B4')],
  'teori.araliknitelik.s3': () => [aralikSesi('C4', 'E4'), aralikSesi('C4', 'D#4')],
  'teori.araliknitelik.s4': () => [aralikSesi('A3', 'C#4'), aralikSesi('A3', 'C4')],
  'teori.araliknitelik.t1': () => [5, 7, 12].map((n) => aralikSesi('C4', yarimSes('C4', n))),
  'teori.araliknitelik.t2': () => [7, 8, 12].map((n) => aralikSesi('C4', yarimSes('C4', n))),
  'teori.majorakor.s4': () => [3, 4, 7].map((n) => aralikSesi('C4', yarimSes('C4', n))),
  'teori.majorakor.t1': () => [akorSesi(AK('G')), akorSesi(['G4', 'A#4', 'D5']), akorSesi(['G4', 'A4', 'B4'])],
  'teori.minorakor.s4': () => [akorSesi(ucluAkor('A3', 'major')), akorSesi(ucluAkor('A3', 'minor'))],
  'teori.minorakor.s5': () => [akorSesi(ucluAkor('F3', 'major')), akorSesi(ucluAkor('F3', 'minor'))],
  'teori.minorakor.t1': () => [akorSesi(ucluAkor('D4', 'major')), akorSesi(ucluAkor('D4', 'minor'))],
  'teori.minorakor.t2': () => [aralikSesi('A4', 'C5'), aralikSesi('A4', 'C#5')],
  'teori.minorgam.s1': () => ['TTYTTTY', 'TYTTYTT', 'TYTTTYT'].map((k) => sirali(kaliptanGam('A3', k))),
  'teori.minorgam.s2': () => ['Am', 'Dm', 'Em'].map((ad) => akorSesi(AK(ad))),
  'teori.minorgam.s3': () => [sirali(kaliptanGam('A3', 'TTYTTTY')), sirali(kaliptanGam('A3', 'TYTTYTT'))],
  'teori.minorgam.s4': () => [sirali(kaliptanGam('C4', 'TTYTTTY')), sirali(kaliptanGam('C4', 'TYTTYTT'))],
  'teori.minorgam.t1': () => [sirali(kaliptanGam('A3', 'TYTTYTT')), null],
  'teori.gamakorlari.s1': () => ['F', 'G', 'Dm'].map((ad) => akorSesi(AK(ad))),
  'teori.gamakorlari.s2': () => [akorSesi(AK('Em')), akorSesi(ucluAkor('A4', 'major')), akorSesi(AK('Am'))],
  'teori.gamakorlari.s5': () => [['C', 'F', 'G'], ['Dm', 'Em', 'Am'], ['C', 'G', 'Am']].map((l) => yuruyus(l.map(AK))),
  'teori.kadans.s3': () => [['C', 'F'], ['G', 'C'], ['F', 'G']].map((l) => yuruyus(l.map(AK))),
  'teori.kadans.t1': () => [['C', 'F', 'G', 'C'], ['C', 'G', 'F', 'C'], ['C', 'Dm', 'Em', 'C']].map((l) => yuruyus(l.map(AK))),
  'teori.yedili.s4': () => ['C', 'F', 'Am'].map((ad) => yuruyus([G7, AK(ad)])),
  'teori.yedili.t1': () => [CMAJ7, ['C4', 'E4', 'G4', 'A#4'], ['C4', 'D#4', 'G4', 'A#4']].map((n) => akorSesi(n)),
  'teori.iivi.s2': () => [[DM7, G7, CMAJ7], [EM7, AM7, DM7], [G7, DM7, CMAJ7]].map((l) => yuruyus(l)),
  'teori.iivi.s3': () => [['C4', 'E4'], ['D4', 'F4'], ['G4', 'B4']].map(([a, b]) => aralikSesi(a, b)),
  'teori.iivi.t1': () => [DM7, CMAJ7, G7].map((n) => akorSesi(n)),
  'teori.donanim.s1': () => ['F#4', 'A#4', 'C#5'].map((n) => tekNota(n)),
  'teori.donanim.s2': () => [tekNota('F#4'), tekNota('A#4'), null],
  'teori.donanim.s3': () => ['F#4', 'F4', 'G4'].map((n) => tekNota(n)),
  'teori.donanim.s5': () => [sirali(['F#4', 'C#5']), tekNota('F#4'), sirali(['A#4', 'D#5'])],
};

/** Şekilden ses (tabloda olmayan seçmeli sorular için): portedeki notalar, işaret, aralık, akor. */
function sekildenSes(sekil) {
  if (!sekil) return null;
  try {
    if (sekil.k === 'porte' && sekil.notalar?.length) {
      const notalar = sekil.notalar.map((n) => n.n);
      return notalar.length === 1 ? tekNota(notalar[0]) : sirali(notalar);
    }
    if (sekil.k === 'aralik' && sekil.den && sekil.ye) return aralikSesi(sekil.den, sekil.ye);
    if (sekil.k === 'akor' && AKORLAR[sekil.ad]) return akorSesi(AK(sekil.ad));
    if (sekil.k === 'isaret' && sekil.n) {
      const kayma = { diyez: 1, bemol: -1 }[sekil.tur] ?? 0;
      return sirali([sekil.n, yarimSes(sekil.n, kayma)]);
    }
  } catch { /* bilinmeyen nota: sessiz */ }
  return null;
}

const teoriSecenekleri = (kontrol) => {
  const uret = TEORI_SECENEK_SESLERI[kontrol?.soru];
  if (!uret) return null;
  try { return uret(kontrol); } catch { return null; }
};

// ---- Bar (Game) soruları: teori.js üreticilerinden gelen { tur, ..., dogru } ----
const notaOktavi = (nota) => (nota ? notayiAyir(nota).oktav : 4);

function barSoruSesi(soru) {
  switch (soru.tur) {
    case 'nota-adi': return tekNota(soru.nota ?? soru.portre?.[0] ?? `${soru.dogru}4`);
    case 'aralik': return aralikSesi(soru.nota1, soru.nota2);
    case 'akor-tani':
    case 'gam-akor': return akorSesi(AK(soru.dogru));
    case 'major-minor':
    case 'akor-kur':
    case 'eksik-nota': return akorSesi(AK(soru.akor));
    case 'nota-dizisi': return sirali(soru.notalar);
    case 'gam-cal': return sirali(GAMLAR[soru.gam].map((h, i, d) => `${h}${i > 0 && HARFLER.indexOf(h) < HARFLER.indexOf(d[0]) ? 5 : 4}`));
    case 'final': return yuruyus(soru.dogru.map((a) => AK(a.akor)));
    default: return null;
  }
}

function barSecenekSesi(soru, deger) {
  switch (soru.tur) {
    case 'nota-adi': return HARFLER.includes(deger) ? tekNota(`${deger}${notaOktavi(soru.nota)}`) : null;
    case 'aralik': {
      const adim = { uclu: 2, besli: 4 }[deger];
      return adim ? aralikSesi(soru.nota1, diyatonikYukari(soru.nota1, adim)) : null;
    }
    case 'akor-tani':
    case 'gam-akor': return AKORLAR[deger] ? akorSesi(AK(deger)) : null;
    case 'major-minor': return deger === 'major' || deger === 'minor' ? akorSesi(ucluAkor(AK(soru.akor)[0], deger)) : null;
    default: return null; // piyano ile cevaplanan türler: tuşun kendi sesi var
  }
}

const THEORY_TURLERI = ['secim', 'dinle', 'nota', 'akor', 'dizi'];

/**
 * Sorunun DOĞRU cevabının sesi. Theory kontrolü (secim/dinle/nota/akor/dizi) ya da bar sorusu olabilir.
 * baglam: 'teori' | 'bar' — 'test' (ön/son test) ya da test sorusu için HER ZAMAN boş döner.
 * @returns {Ses}
 */
export function soruSesi(soru, baglam = 'teori') {
  if (sessizMi(soru, baglam)) return bos();
  try {
    if (THEORY_TURLERI.includes(soru.tur)) {
      if (Array.isArray(soru.cal) && soru.cal.length) return caldan(soru.cal); // sorunun kendi sesi
      if (soru.tur === 'nota') return tekNota(soru.nota);
      if (soru.tur === 'akor') return akorSesi(soru.notalar);
      if (soru.tur === 'dizi') return sirali(soru.notalar);
      const tablo = teoriSecenekleri(soru);
      return tablo?.[soru.cevap] ?? sekildenSes(soru.sekil) ?? bos();
    }
    return barSoruSesi(soru) ?? bos();
  } catch { return bos(); }
}

/**
 * Kullanıcının seçtiği seçeneğin sesi (cevap verdiği anda). deger: theory'de seçenek indeksi, barda seçenek değeri.
 * Sesi çıkarılamayan seçenekte (sayı, tanım…) boş döner; hata fırlatmaz. Test bağlamında hep boş.
 * @returns {Ses}
 */
export function secenekSesi(soru, deger, baglam = 'teori') {
  if (sessizMi(soru, baglam)) return bos();
  try {
    if (THEORY_TURLERI.includes(soru.tur)) {
      if (soru.tur !== 'secim' && soru.tur !== 'dinle') return bos();
      const tablo = teoriSecenekleri(soru);
      if (tablo) return tablo[deger] ?? bos();
      // Tabloda yok: yalnız doğru seçenek, sorunun şekli/sesinden çalınabilir (dinle sorusunun sesini yeniden çalma).
      if (deger === soru.cevap && soru.tur === 'secim') return sekildenSes(soru.sekil) ?? bos();
      return bos();
    }
    return barSecenekSesi(soru, deger) ?? bos();
  } catch { return bos(); }
}

/** Ses adımlarındaki notalar, adım sırasıyla (tekrarlar korunur); testler için. */
export const sesNotalari = (s) => (s?.adimlar ?? []).flatMap((a) => a.notalar);
export const sesVarMi = (s) => (s?.adimlar?.length ?? 0) > 0;

// ---- Çalma (tarayıcı): tek kanal; yeni çalma öncekini keser. Ayarlarda ses kapalıysa sesCal zaten çalmaz. ----
const kanal = new Set();
/** Ders kartlarının "Dinle" sesi de aynı kanaldan çalsın diye dışa açık (üst üste binmesin). */
export const sesKanali = kanal;

/** Kanalda çalan/sıradaki tüm sesleri hemen susturur. */
export function sesleriDurdur() {
  for (const kaynak of kanal) {
    try { kaynak.stop(); } catch { /* zaten durmuş */ }
    try { kaynak.disconnect(); } catch { /* bağlı değil */ }
  }
  kanal.clear();
}

/** Ses nesnesini çalar; önceki çalmayı keser. Çalınan nota sayısını döner (ses kapalı/yoksa 0). */
export function sesleriCal(s) {
  sesleriDurdur();
  let calan = 0;
  for (const adim of s?.adimlar ?? []) {
    adim.notalar.forEach((nota, i) => {
      try {
        const hz = 440 * Math.pow(2, (midi(nota) - 69) / 12);
        const gecikme = adim.at + (adim.arpej ?? 0) * i;
        const sure = Math.max(0.1, adim.sure - (adim.arpej ?? 0) * i);
        // Akorda notalar toplanınca patlamasın: gürlük nota sayısına bölünür.
        const gurluk = (adim.v ?? 1) / Math.max(1, Math.sqrt(adim.notalar.length));
        if (sesCal(hz, sure, gurluk, gecikme, kanal)) calan += 1;
      } catch { /* bilinmeyen nota: sessiz geç */ }
    });
  }
  return calan;
}
