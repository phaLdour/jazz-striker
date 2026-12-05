// TheoryEDU: tüm müzik teorisinin TEK kaynağı. Başka hiçbir dosya teori bilgisi uydurmaz.

export const NOTA_HARFLERI = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const NOTA_ADLARI = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };

// Boomwhacker benzeri gökkuşağı renkleri; renk tek ipucu olmasın diye arayüz adı da yazar.
export const NOTA_RENKLERI = {
  C: '#e53935', D: '#fb8c00', E: '#fdd835', F: '#43a047',
  G: '#1e88e5', A: '#5e35b1', B: '#d81b8f',
};

// Yalnızca beyaz tuşlar: harfin do'dan uzaklığı (yarım ses).
const YARIM_SES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "E4" → { harf: 'E', oktav: 4 }; geçersiz girdi hata fırlatır. */
export function notayiAyir(nota) {
  const eslesme = /^([A-G])(\d)$/.exec(nota);
  if (!eslesme) throw new Error(`Geçersiz nota: ${nota}`);
  return { harf: eslesme[1], oktav: Number(eslesme[2]) };
}

/** "Do (C)" biçimi; sistem 'harf' ya da 'solfej' ise yalnız o gösterilir. */
export function notaAdi(harf, sistem = 'ikisi') {
  if (sistem === 'harf') return harf;
  if (sistem === 'solfej') return NOTA_ADLARI[harf];
  return `${NOTA_ADLARI[harf]} (${harf})`;
}

/** Diyatonik sıra numarası (C0 = 0); aralık ve portre hesabının temeli. */
function diyatonikSira({ harf, oktav }) {
  return oktav * 7 + NOTA_HARFLERI.indexOf(harf);
}

/**
 * Sol anahtarında portre konumu. adim 0 = alt çizgi (Mi4), 8 = üst çizgi (Fa5);
 * çift adım çizgi, tek adım aralık. Dışarıdaki çift adımlar ek çizgidir.
 */
export function portreKonumu(nota) {
  const adim = diyatonikSira(notayiAyir(nota)) - diyatonikSira({ harf: 'E', oktav: 4 });
  let ekCizgi = null;
  if (adim <= -2 && adim % 2 === 0) ekCizgi = 'alt';
  if (adim >= 10 && adim % 2 === 0) ekCizgi = 'ust';
  return { adim, cizgiMi: adim >= 0 && adim <= 8 && adim % 2 === 0, ekCizgi };
}

/**
 * Eşit tempere frekans; La4 = 440 Hz. Diyez/bemol de olur ("F#4", "Bb3", "C♯4", "E♭4"): ±1 yarım ses.
 * (notayiAyir bilerek yalnız beyaz tuş kabul eder; ses motoru siyah tuşları da çalabilir.)
 */
export function frekans(nota) {
  const eslesme = /^([A-G])(#|b|♯|♭)?(\d)$/.exec(String(nota));
  if (!eslesme) throw new Error(`Geçersiz nota: ${nota}`);
  const [, harf, isaret, oktavMetni] = eslesme;
  const oktav = Number(oktavMetni);
  const degisim = isaret === '#' || isaret === '♯' ? 1 : isaret ? -1 : 0;
  const midi = 12 * (oktav + 1) + YARIM_SES[harf] + degisim;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** İki nota arası: 2 basamak = 'uclu', 4 basamak = 'besli', diğerleri null (bu sürümde sorulmaz). */
export function aralikTuru(nota1, nota2) {
  const fark = Math.abs(diyatonikSira(notayiAyir(nota1)) - diyatonikSira(notayiAyir(nota2)));
  return { 2: 'uclu', 4: 'besli' }[fark] ?? null;
}

export const AKORLAR = {
  C: { notalar: ['C', 'E', 'G'], karakter: 'major' },
  F: { notalar: ['F', 'A', 'C'], karakter: 'major' },
  G: { notalar: ['G', 'B', 'D'], karakter: 'major' },
  Am: { notalar: ['A', 'C', 'E'], karakter: 'minor' },
  Dm: { notalar: ['D', 'F', 'A'], karakter: 'minor' },
  Em: { notalar: ['E', 'G', 'B'], karakter: 'minor' },
};

export const FINAL_YURUYUSU = ['C', 'F', 'G']; // I–IV–V

function akorBul(ad) {
  const akor = AKORLAR[ad];
  if (!akor) throw new Error(`Bilinmeyen akor: ${ad}`);
  return akor;
}

// Bulmaca üreticileri: her biri { tur, ..., dogru } döner; doğru cevap hep buradan gelir.
export const akorKur = (ad) => ({ tur: 'akor-kur', akor: ad, dogru: [...akorBul(ad).notalar] });
export const akoruTani = (ad) => ({ tur: 'akor-tani', notalar: [...akorBul(ad).notalar], dogru: ad });
export const majorMinor = (ad) => ({ tur: 'major-minor', akor: ad, dogru: akorBul(ad).karakter });

export function eksikNota(ad, eksikIndeks) {
  const notalar = [...akorBul(ad).notalar];
  const dogru = notalar[eksikIndeks];
  if (dogru === undefined) throw new Error(`Geçersiz indeks: ${eksikIndeks}`);
  notalar[eksikIndeks] = null;
  return { tur: 'eksik-nota', akor: ad, notalar, dogru };
}

export const aralikSorusu = (nota1, nota2) => ({ tur: 'aralik', nota1, nota2, dogru: aralikTuru(nota1, nota2) });

export const finalSorusu = () => ({
  tur: 'final',
  dogru: FINAL_YURUYUSU.map((ad) => ({ akor: ad, notalar: [...AKORLAR[ad].notalar] })),
});

// ---- Portre yeri, akor oktavları ve nota grupları (öğretme sırası için tek kaynak) ----

/** Portre üzerinde "alttan kaçıncı çizgi/aralık" bilgisi; açıklamalar buradan üretilir. */
export function portreYeri(nota) {
  const { adim, ekCizgi } = portreKonumu(nota);
  if (ekCizgi) return { tur: 'ek-cizgi', yon: ekCizgi };
  if (adim >= 0 && adim <= 8) return adim % 2 === 0 ? { tur: 'cizgi', sayi: adim / 2 + 1 } : { tur: 'aralik', sayi: (adim + 1) / 2 };
  return { tur: 'dis-aralik', yon: adim < 0 ? 'alt' : 'ust' };
}

/** Akorun portrede gösterilen notaları: kökten başlayıp yukarı doğru, 4. oktavda. */
export function akorNotalari(ad) {
  const harfler = akorBul(ad).notalar;
  let oktav = 4;
  return harfler.map((harf, i) => {
    if (i > 0 && NOTA_HARFLERI.indexOf(harf) <= NOTA_HARFLERI.indexOf(harfler[i - 1])) oktav += 1;
    return `${harf}${oktav}`;
  });
}

export const CIZGI_NOTALARI = ['E4', 'G4', 'B4', 'D5', 'F5'];
export const ARALIK_NOTALARI = ['F4', 'A4', 'C5', 'E5'];
export const EK_CIZGI_NOTALARI = ['C4', 'A5'];
export const TUM_NOTALAR = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5'];

/**
 * C4–C5 arasında yukarı yönlü üçlü ve beşli çiftleri.
 * Si–Fa azaltılmış beşli olduğu için dışarıda bırakılır; böylece "beşli" cevabı tartışmasız kalır.
 */
export function aralikCiftleri() {
  const ciftler = [];
  const notalar = TUM_NOTALAR.slice(0, 8);
  for (const alt of notalar) {
    for (const ust of notalar) {
      const tur = aralikTuru(alt, ust);
      const azaltilmis = notayiAyir(alt).harf === 'B' && notayiAyir(ust).harf === 'F';
      if (tur && !azaltilmis && frekans(ust) > frekans(alt)) ciftler.push([alt, ust]);
    }
  }
  return ciftler;
}

// ---- Gam ve sıralı çalma (kapı bulmacaları: nota dizisi → akor → gam → üst seviye) ----

/** Majör gamlar: kökten başlayarak sırayla yedi nota (yalnız beyaz tuş; bu sürümde Do majör). */
export const GAMLAR = { C: ['C', 'D', 'E', 'F', 'G', 'A', 'B'] };

function gamBul(ad) {
  const gam = GAMLAR[ad];
  if (!gam) throw new Error(`Bilinmeyen gam: ${ad}`);
  return gam;
}

/** Portredeki notaları soldan sağa sırayla çal; sıra önemli. */
export function notaDizisiSorusu(notalar) {
  if (!Array.isArray(notalar) || notalar.length < 2) throw new Error('Nota dizisi en az iki nota ister');
  return { tur: 'nota-dizisi', notalar: [...notalar], dogru: notalar.map((n) => notayiAyir(n).harf) };
}

/** Gamı kökten başlayıp sırayla çal; sıra önemli. */
export const gamCal = (ad) => ({ tur: 'gam-cal', gam: ad, dogru: [...gamBul(ad)] });

/**
 * Gamın `basamak`. (1–7) notasından başlayıp birer harf atlayarak üç nota (1-3-5) hangi akoru yapar?
 * Cevap akor tablosundan bulunur; tabloda olmayan üçlü (Si-Re-Fa) sorulmaz.
 */
export function gamAkoru(ad, basamak) {
  const gam = gamBul(ad);
  if (!Number.isInteger(basamak) || basamak < 1 || basamak > 7) throw new Error(`Geçersiz basamak: ${basamak}`);
  const notalar = [0, 2, 4].map((k) => gam[(basamak - 1 + k) % 7]);
  const dogru = Object.keys(AKORLAR).find((akor) => AKORLAR[akor].notalar.join() === notalar.join());
  if (!dogru) throw new Error(`Bu basamağın akoru tabloda yok: ${basamak}`);
  return { tur: 'gam-akor', gam: ad, basamak, notalar, dogru };
}
