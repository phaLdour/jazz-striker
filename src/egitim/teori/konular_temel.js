// TheoryEDU — temel teori konuları (sıra 1–12) ve TR/EN metinleri.
// Kaynak: Jazz Striker eğitim müfredatı (data/curriculum.js + strings.tr.json), yetişkin öğrenciye uyarlandı
// ve uygulamalı soru türleriyle (nota, dizi, dinle) geliştirildi. Biçim: docs/TEORI_SPEC.md.
// Bağımsız modül: hiçbir şey içe aktarmaz.

const TR = {};
const EN = {};

/** Metin anahtarını TR/EN karşılıklarıyla kaydeder ve anahtarı döner. */
function m(anahtar, tr, en) {
  if (anahtar in TR && (TR[anahtar] !== tr || EN[anahtar] !== en)) {
    throw new Error(`Metin anahtarı iki farklı metinle tanımlandı: ${anahtar}`);
  }
  TR[anahtar] = tr;
  EN[anahtar] = en;
  return anahtar;
}

// ---------------------------------------------------------------- ortak seçenekler
const SAYI = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 16].map((s) => [s, m(`teori.sayi.${s}`, String(s), String(s))]));
const VURUS = {
  yarim: m('teori.vurus.yarim', 'yarım vuruş', 'half a beat'),
  1: m('teori.vurus.1', '1 vuruş', '1 beat'),
  15: m('teori.vurus.15', '1,5 vuruş (bir buçuk)', '1.5 beats (one and a half)'),
  2: m('teori.vurus.2', '2 vuruş', '2 beats'),
  3: m('teori.vurus.3', '3 vuruş', '3 beats'),
  4: m('teori.vurus.4', '4 vuruş', '4 beats'),
};
const CIZGI = Object.fromEntries([1, 2, 3, 4, 5].map((s) => [s, m(`teori.cizgi.${s}`, `${s}. çizgi`, `line ${s}`)]));
const ARALIKYERI = Object.fromEntries([1, 2, 3, 4].map((s) => [s, m(`teori.aralikYeri.${s}`, `${s}. aralık`, `space ${s}`)]));
const SES = {
  1: m('teori.ses.1', 'Birinci ses', 'The first sound'),
  2: m('teori.ses.2', 'İkinci ses', 'The second sound'),
};
const VURUSNO = Object.fromEntries([1, 2, 3, 4].map((s) => [s, m(`teori.vurusNo.${s}`, `${s}. vuruş`, `beat ${s}`)]));
const ARALIKADI = {
  2: m('teori.aralikAdi.2', '2’li', '2nd'),
  3: m('teori.aralikAdi.3', '3’lü', '3rd'),
  4: m('teori.aralikAdi.4', '4’lü', '4th'),
  5: m('teori.aralikAdi.5', '5’li', '5th'),
  6: m('teori.aralikAdi.6', '6’lı', '6th'),
  7: m('teori.aralikAdi.7', '7’li', '7th'),
  8: m('teori.aralikAdi.8', '8’li (oktav)', '8th (octave)'),
};
const ANAHTARADI = {
  sol: m('teori.anahtarAdi.sol', 'Sol anahtarı', 'Treble (G) clef'),
  fa: m('teori.anahtarAdi.fa', 'Fa anahtarı', 'Bass (F) clef'),
};

// ---------------------------------------------------------------- ses yardımcıları
// Tempo: 1 vuruş = 0,5 sn (120 BPM). Tık sesi kısa ve pes (C4), çalınan ses Sol (G4).
const VURUS_SN = 0.5;
const tik = (vurus) => ({ n: 'C4', at: vurus * VURUS_SN, d: 0.05, v: 0.25 });
const tikler = (adet) => Array.from({ length: adet }, (_, i) => tik(i));
/** vurus: başlangıç vuruşu, sure: vuruş cinsinden süre; ses vuruşun sonundan biraz önce kesilir. */
const ses = (vurus, sure, n = 'G4', v) => {
  const adim = { n, at: vurus * VURUS_SN, d: Math.max(0.08, sure * VURUS_SN - 0.05) };
  if (v != null) adim.v = v;
  return adim;
};
/** Arka arkaya çalınan notalar (her biri 0,55 sn). */
const sirayla = (notalar, ara = 0.55, d = 0.5) => notalar.map((n, i) => ({ n, at: +(i * ara).toFixed(2), d }));

// ================================================================ 1. PORTE
const porte = {
  id: 'porte',
  unite: 'okuma',
  sira: 1,
  baslik: m('teori.porte.baslik', 'Porte', 'The Staff'),
  ozet: m('teori.porte.ozet', 'Beş çizgi, dört aralık: notaların yazıldığı yer.', 'Five lines, four spaces: where notes are written.'),
  kartlar: [
    {
      metin: [
        m('teori.porte.k1a', 'Porte, üst üste çizilmiş beş yatay çizgidir. Notalar bu çizgilerin üzerine yazılır.',
          'The staff is five horizontal lines stacked on top of each other. Notes are written on it.'),
        m('teori.porte.k1b', 'Çizgiler her zaman alttan yukarı sayılır: en alttaki 1. çizgi, en üstteki 5. çizgidir.',
          'Lines are always counted from the bottom up: the lowest is line 1, the highest is line 5.'),
      ],
      sekil: { k: 'porte', say: true },
      cal: null,
    },
    {
      metin: [
        m('teori.porte.k2a', 'Beş çizginin arasında dört aralık kalır. Aralıklar da alttan yukarı sayılır.',
          'Between the five lines there are four spaces. Spaces are also counted from the bottom up.'),
        m('teori.porte.k2b', '1. aralık, 1. ve 2. çizginin arasındaki boşluktur.',
          'Space 1 is the gap between line 1 and line 2.'),
      ],
      sekil: { k: 'porte', araliklar: true },
      cal: null,
    },
    {
      metin: [
        m('teori.porte.k3a', 'Bir nota ya bir çizginin tam üstünde durur (çizgi ortasından geçer) ya da bir aralığın içinde.',
          'A note sits either on a line (the line runs through its middle) or in a space between two lines.'),
        m('teori.porte.k3b', 'Soldaki nota 1. çizgide, sağdaki nota 1. aralıkta duruyor.',
          'The note on the left is on line 1; the note on the right is in space 1.'),
      ],
      sekil: { k: 'porte', notalar: [{ n: 'E4' }, { n: 'F4' }], yanYana: true },
      cal: null,
    },
    {
      metin: [
        m('teori.porte.k4a', 'Nota portede yukarı çıktıkça ses incelir (tizleşir), aşağı indikçe kalınlaşır (pesleşir).',
          'The higher a note sits on the staff, the higher its pitch; the lower it sits, the lower its pitch.'),
        m('teori.porte.k4b', 'Dinle: aşağıdan yukarı üç nota, her biri bir öncekinden daha tiz.',
          'Listen: three notes going up, each one higher than the last.'),
      ],
      sekil: { k: 'porte', notalar: [{ n: 'E4' }, { n: 'G4' }, { n: 'B4' }] },
      cal: sirayla(['E4', 'G4', 'B4']),
      sesOnce: true,
    },
  ],
  kontroller: [
    {
      tur: 'secim', soru: m('teori.porte.s1', 'Portede kaç çizgi vardır?', 'How many lines does the staff have?'),
      secenekler: [SAYI[4], SAYI[5], SAYI[6], SAYI[7]], cevap: 1, geri: 0,
      neden: m('teori.porte.n1', 'Doğrusu 5: porte beş çizgiden oluşur ve çizgiler alttan yukarı sayılır.',
        'The answer is 5: the staff has five lines, counted from the bottom up.'),
    },
    {
      tur: 'secim', soru: m('teori.porte.s2', 'Portede kaç aralık vardır?', 'How many spaces does the staff have?'),
      secenekler: [SAYI[3], SAYI[4], SAYI[5], SAYI[8]], cevap: 1, geri: 1,
      neden: m('teori.porte.n2', 'Doğrusu 4: beş çizginin arasında dört aralık kalır, çizgi sayısının bir eksiği.',
        'The answer is 4: five lines leave four spaces between them, one fewer than the lines.'),
    },
    {
      tur: 'secim', soru: m('teori.porte.s3', 'Bu nota alttan sayınca kaçıncı çizgide?', 'Counting from the bottom, which line is this note on?'),
      sekil: { k: 'porte', notalar: [{ n: 'B4' }] },
      secenekler: [CIZGI[1], CIZGI[2], CIZGI[3], CIZGI[4]], cevap: 2, geri: 0,
      neden: m('teori.porte.n3', 'Doğrusu 3. çizgi: alttan 1, 2, 3 diye say; nota tam ortadaki çizginin üstünde.',
        'It is line 3: count 1, 2, 3 from the bottom; the note sits on the middle line.'),
    },
    {
      tur: 'dinle', soru: m('teori.porte.s4', 'Dinle: hangi ses daha tiz (ince)?', 'Listen: which sound is higher?'),
      cal: sirayla(['E4', 'B4'], 0.8, 0.6),
      secenekler: [SES[1], SES[2]], cevap: 1, geri: 3,
      neden: m('teori.porte.n4', 'Doğrusu ikinci ses: daha tizdi, bu yüzden portede daha yukarıda yazılır.',
        'The second sound: it was higher, so it is written higher on the staff.'),
    },
    {
      tur: 'secim', soru: m('teori.porte.s5', 'Bu iki notadan hangisi daha tiz duyulur?', 'Which of these two notes sounds higher?'),
      sekil: { k: 'porte', notalar: [{ n: 'A4' }, { n: 'F4' }], yanYana: true },
      secenekler: [m('teori.porte.soldaki', 'Soldaki nota', 'The note on the left'), m('teori.porte.sagdaki', 'Sağdaki nota', 'The note on the right')],
      cevap: 0, geri: 3,
      neden: m('teori.porte.n5', 'Doğrusu soldaki nota: portede daha yukarıda duruyor, yukarıdaki nota daha tizdir.',
        'The note on the left: it sits higher on the staff, and higher notes sound higher.'),
    },
  ],
  tekrar: [
    {
      tur: 'secim', soru: m('teori.porte.t1', 'Bu nota portenin neresinde duruyor?', 'Where on the staff is this note?'),
      sekil: { k: 'porte', notalar: [{ n: 'A4' }] },
      secenekler: [ARALIKYERI[1], ARALIKYERI[2], CIZGI[2], CIZGI[3]], cevap: 1, geri: 2,
      neden: m('teori.porte.tn1', 'Doğrusu 2. aralık: nota 2. ve 3. çizginin arasındaki boşlukta.',
        'It is space 2: the note sits in the gap between line 2 and line 3.'),
    },
  ],
};

// ================================================================ 2. ANAHTAR
const anahtar = {
  id: 'anahtar',
  unite: 'okuma',
  sira: 2,
  baslik: m('teori.anahtar.baslik', 'Anahtarlar', 'Clefs'),
  ozet: m('teori.anahtar.ozet', 'Sol ve fa anahtarı: porteye nota adlarını veren işaret.', 'Treble and bass clef: the sign that names the lines.'),
  kartlar: [
    {
      metin: [
        m('teori.anahtar.k1a', 'Porte tek başına hangi sesleri gösterdiğini söylemez; bunu satır başındaki ANAHTAR söyler.',
          'A staff on its own does not say which pitches it shows; the CLEF at the start of the line does.'),
        m('teori.anahtar.k1b', 'Anahtar bir çizgiye bir nota adı verir; diğer notalar o çizgiden sayılarak bulunur.',
          'A clef gives one line a note name; every other note is found by counting from that line.'),
      ],
      sekil: { k: 'porte', anahtar: 'sol' },
      cal: null,
    },
    {
      metin: [
        m('teori.anahtar.k2a', 'Sol anahtarının kıvrımı 2. çizgiyi sarar: o çizgideki nota Sol’dür.',
          'The curl of the treble clef wraps around line 2: the note on that line is G (Sol).'),
        m('teori.anahtar.k2b', 'Sol anahtarı tiz sesler içindir: şarkı, keman, flüt, piyanoda sağ el. Dinle: Sol.',
          'The treble clef is for higher sounds: voice, violin, flute, the piano’s right hand. Listen: G.'),
      ],
      sekil: { k: 'anahtar', tur: 'sol', isaretCizgi: 2 },
      cal: [{ n: 'G4', at: 0, d: 0.8 }],
    },
    {
      metin: [
        m('teori.anahtar.k3a', 'Sol’ün hemen üstündeki aralık La, hemen altındaki aralık Fa’dır.',
          'The space just above G is A (La); the space just below it is F (Fa).'),
        m('teori.anahtar.k3b', 'Çizgiden aralığa ya da aralıktan çizgiye her geçiş bir nota ilerlemektir. Dinle: Fa, Sol, La.',
          'Each step from line to space or space to line is one note. Listen: F, G, A.'),
      ],
      sekil: { k: 'porte', anahtar: 'sol', notalar: [{ n: 'F4', etiket: true }, { n: 'G4', etiket: true }, { n: 'A4', etiket: true }] },
      cal: sirayla(['F4', 'G4', 'A4']),
    },
    {
      metin: [
        m('teori.anahtar.k4a', 'Fa anahtarının iki noktası 4. çizgiyi arasına alır: o çizgideki nota Fa’dır.',
          'The two dots of the bass clef sit either side of line 4: the note on that line is F (Fa).'),
        m('teori.anahtar.k4b', 'Fa anahtarı kalın sesler içindir: bas gitar, çello, piyanoda sol el. Dinle: Fa.',
          'The bass clef is for lower sounds: bass guitar, cello, the piano’s left hand. Listen: F.'),
      ],
      sekil: { k: 'anahtar', tur: 'fa', isaretCizgi: 4 },
      cal: [{ n: 'F3', at: 0, d: 0.8 }],
    },
  ],
  kontroller: [
    {
      tur: 'secim', soru: m('teori.anahtar.s1', 'Sol anahtarı hangi çizgiyi Sol olarak işaretler?', 'Which line does the treble clef mark as G?'),
      secenekler: [CIZGI[1], CIZGI[2], CIZGI[3], CIZGI[4]], cevap: 1, geri: 1,
      neden: m('teori.anahtar.n1', 'Doğrusu 2. çizgi: sol anahtarının kıvrımı bu çizgiyi sarar, o çizgi Sol’dür.',
        'Line 2: the curl of the treble clef wraps around it, so that line is G.'),
    },
    {
      tur: 'secim', soru: m('teori.anahtar.s2', 'Fa anahtarında Fa notası hangi çizgidedir?', 'In the bass clef, which line is F?'),
      secenekler: [CIZGI[1], CIZGI[2], CIZGI[3], CIZGI[4]], cevap: 3, geri: 3,
      neden: m('teori.anahtar.n2', 'Doğrusu 4. çizgi: fa anahtarının iki noktası bu çizginin altında ve üstündedir.',
        'Line 4: the two dots of the bass clef sit just above and below it.'),
    },
    {
      tur: 'nota', soru: m('teori.anahtar.s3', 'Sol anahtarında 2. çizgideki bu nota hangisi? Piyanoda bas.', 'In the treble clef, which note is this on line 2? Play it on the piano.'),
      nota: 'G4', geri: 1,
      neden: m('teori.anahtar.n3', 'Doğrusu Sol (G): sol anahtarı 2. çizgiyi Sol olarak işaretler.',
        'It is G (Sol): the treble clef marks line 2 as G.'),
    },
    {
      tur: 'nota', soru: m('teori.anahtar.s4', 'Bu nota Sol çizgisinin hemen üstündeki aralıkta. Piyanoda bas.', 'This note is in the space just above the G line. Play it on the piano.'),
      nota: 'A4', geri: 2,
      neden: m('teori.anahtar.n4', 'Doğrusu La (A): 2. çizgi Sol, onun hemen üstündeki aralık La’dır.',
        'It is A (La): line 2 is G, and the space just above it is A.'),
    },
    {
      tur: 'secim', soru: m('teori.anahtar.s5', 'Kalın sesli bir çello partisi çoğunlukla hangi anahtarla yazılır?', 'A low cello part is usually written in which clef?'),
      secenekler: [ANAHTARADI.sol, ANAHTARADI.fa], cevap: 1, geri: 3,
      neden: m('teori.anahtar.n5', 'Doğrusu fa anahtarı: kalın (pes) sesler fa anahtarıyla yazılır.',
        'The bass clef: low sounds are written in the bass clef.'),
    },
  ],
  tekrar: [
    {
      tur: 'secim', soru: m('teori.anahtar.t1', 'Hangi anahtar 4. çizgiyi Fa olarak işaretler?', 'Which clef marks line 4 as F?'),
      secenekler: [ANAHTARADI.sol, ANAHTARADI.fa], cevap: 1, geri: 3,
      neden: m('teori.anahtar.tn1', 'Doğrusu fa anahtarı: iki noktası 4. çizgiyi arasına alır, o çizgi Fa’dır.',
        'The bass clef: its two dots frame line 4, and that line is F.'),
    },
    {
      tur: 'nota', soru: m('teori.anahtar.t2', 'Sol çizgisinin hemen altındaki aralıkta duran notayı piyanoda bas.', 'Play the note in the space just below the G line.'),
      nota: 'F4', geri: 2,
      neden: m('teori.anahtar.tn2', 'Doğrusu Fa (F): Sol çizgisinin hemen altındaki aralık Fa’dır.',
        'It is F (Fa): the space just below the G line is F.'),
    },
  ],
};

// ================================================================ 3. NOTALAR
const notalar = {
  id: 'notalar',
  unite: 'okuma',
  sira: 3,
  baslik: m('teori.notalar.baslik', 'Portede Nota Adları', 'Note Names on the Staff'),
  ozet: m('teori.notalar.ozet', 'Yedi nota adı ve sol anahtarında her birinin yeri.', 'The seven note names and where each sits in the treble clef.'),
  kartlar: [
    {
      metin: [
        m('teori.notalar.k1a', 'Yedi nota adı vardır: Do Re Mi Fa Sol La Si. Harfle yazılışları: C D E F G A B.',
          'There are seven note names: C D E F G A B (in solfège: Do Re Mi Fa Sol La Si).'),
        m('teori.notalar.k1b', 'Si’den sonra yine Do gelir, bir kat yukarıda. Dinle: Do’dan Do’ya sekiz basamak.',
          'After B comes C again, one level higher. Listen: eight steps from C up to C.'),
      ],
      sekil: { k: 'merdiven', kok: 'C' },
      cal: sirayla(['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'], 0.35, 0.3),
      sesOnce: true,
    },
    {
      metin: [
        m('teori.notalar.k2a', 'Sol anahtarında çizgiler alttan yukarı: Mi, Sol, Si, Re, Fa.',
          'In the treble clef the lines, bottom to top, are: E, G, B, D, F.'),
        m('teori.notalar.k2b', 'Aralıklar alttan yukarı: Fa, La, Do, Mi.',
          'The spaces, bottom to top, are: F, A, C, E.'),
      ],
      sekil: { k: 'harita', anahtar: 'sol' },
      cal: null,
    },
    {
      metin: [
        m('teori.notalar.k3a', 'Çizgiden hemen üstteki aralığa çıkmak bir nota ilerlemektir: Mi → Fa → Sol → La → Si.',
          'Moving from a line to the space just above is one note up: E → F → G → A → B.'),
        m('teori.notalar.k3b', 'Bir notayı tanımazsan en alt çizgiden (Mi) başlayıp yukarı say. Dinle.',
          'If you do not recognise a note, start from the bottom line (E) and count up. Listen.'),
      ],
      sekil: { k: 'porte', anahtar: 'sol', notalar: ['E4', 'F4', 'G4', 'A4', 'B4'].map((n) => ({ n, etiket: true })) },
      cal: sirayla(['E4', 'F4', 'G4', 'A4', 'B4'], 0.45, 0.4),
    },
    {
      metin: [
        m('teori.notalar.k4a', 'Do, portenin altında kısa bir EK ÇİZGİ üstünde durur. Ek çizgi, porte bitince yer açar.',
          'Middle C sits below the staff on a short LEDGER LINE, added when the staff runs out of room.'),
        m('teori.notalar.k4b', 'Re ise ek çizginin hemen üstünde, 1. çizginin altında asılı durur. Dinle: Do, Re.',
          'D hangs just above the ledger line, just below line 1. Listen: C, D.'),
      ],
      sekil: { k: 'porte', anahtar: 'sol', ekCizgi: true, notalar: [{ n: 'C4', etiket: true }, { n: 'D4', etiket: true }] },
      cal: sirayla(['C4', 'D4'], 0.6, 0.5),
    },
  ],
  kontroller: [
    {
      tur: 'nota', soru: m('teori.notalar.s1', 'Bu nota hangisi? Piyanoda bas.', 'Which note is this? Play it on the piano.'),
      nota: 'E4', geri: 1,
      neden: m('teori.notalar.n1', 'Doğrusu Mi (E): sol anahtarında en alt çizgi Mi’dir; saymaya buradan başla.',
        'It is E (Mi): the bottom line of the treble clef is E; start counting from there.'),
    },
    {
      tur: 'nota', soru: m('teori.notalar.s2', 'Bu nota hangisi? Piyanoda bas.', 'Which note is this? Play it on the piano.'),
      nota: 'B4', geri: 2,
      neden: m('teori.notalar.n2', 'Doğrusu Si (B): orta (3.) çizgi Si’dir; Mi, Fa, Sol, La, Si diye yukarı say.',
        'It is B (Si): the middle (3rd) line is B; count up E, F, G, A, B.'),
    },
    {
      tur: 'nota', soru: m('teori.notalar.s3', 'Bu nota hangisi? Piyanoda bas.', 'Which note is this? Play it on the piano.'),
      nota: 'C4', geri: 3,
      neden: m('teori.notalar.n3', 'Doğrusu Do (C): portenin altındaki ek çizgide duran nota Do’dur.',
        'It is C (Do): the note on the ledger line below the staff is C.'),
    },
    {
      tur: 'nota', soru: m('teori.notalar.s4', 'Bu nota hangisi? Piyanoda bas.', 'Which note is this? Play it on the piano.'),
      nota: 'F4', geri: 2,
      neden: m('teori.notalar.n4', 'Doğrusu Fa (F): en alt çizgi Mi, hemen üstündeki 1. aralık Fa’dır.',
        'It is F (Fa): the bottom line is E, and space 1 just above it is F.'),
    },
    {
      tur: 'dizi', soru: m('teori.notalar.s5', 'Portedeki notaları soldan sağa sırayla piyanoda çal.', 'Play the notes on the staff in order, left to right.'),
      notalar: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4'], portreGoster: true, geri: 0,
      neden: m('teori.notalar.n5', 'Doğru sıra Do Re Mi Fa Sol La Si: her nota bir öncekinden bir basamak yukarıdadır.',
        'The right order is C D E F G A B: each note is one step above the one before.'),
    },
  ],
  tekrar: [
    {
      tur: 'nota', soru: m('teori.notalar.t1', 'Bu nota hangisi? Piyanoda bas.', 'Which note is this? Play it on the piano.'),
      nota: 'A4', geri: 1,
      neden: m('teori.notalar.tn1', 'Doğrusu La (A): 2. aralık La’dır (aralıklar alttan: Fa, La, Do, Mi).',
        'It is A (La): space 2 is A (spaces from the bottom: F, A, C, E).'),
    },
    {
      tur: 'nota', soru: m('teori.notalar.t2', 'Bu nota hangisi? Piyanoda bas.', 'Which note is this? Play it on the piano.'),
      nota: 'D4', geri: 3,
      neden: m('teori.notalar.tn2', 'Doğrusu Re (D): ek çizgideki Do’nun hemen üstünde, 1. çizginin altında durur.',
        'It is D (Re): it sits just above the ledger-line C, just below line 1.'),
    },
  ],
};

// ================================================================ 4. DEĞERLER
const degerler = {
  id: 'degerler',
  unite: 'ritim',
  sira: 4,
  baslik: m('teori.degerler.baslik', 'Nota Değerleri', 'Note Values'),
  ozet: m('teori.degerler.ozet', 'Birlik, ikilik, dörtlük, sekizlik: bir nota kaç vuruş sürer?', 'Whole, half, quarter, eighth: how many beats a note lasts.'),
  kartlar: [
    {
      metin: [
        m('teori.degerler.k1a', 'Notanın şekli ne kadar süreceğini söyler. Süreyi vuruşla, yani düzenli bir tıkırtıyla ölçeriz.',
          'A note’s shape tells you how long it lasts. We measure length in beats, a steady pulse.'),
        m('teori.degerler.k1b', 'Birlik 4 vuruş, ikilik 2 vuruş, dörtlük 1 vuruş sürer. Dinle: uzun, daha kısa, en kısa.',
          'A whole note lasts 4 beats, a half 2, a quarter 1. Listen: long, shorter, shortest.'),
      ],
      sekil: { k: 'degerler', idler: ['birlik', 'ikilik', 'dortluk'] },
      cal: [ses(0, 4), ses(4.5, 2), ses(7, 1)],
      sesOnce: true,
    },
    {
      metin: [
        m('teori.degerler.k2a', 'İçi boş kafa uzun sürer: sapsız olan birlik (4 vuruş), saplı olan ikiliktir (2 vuruş).',
          'A hollow head is long: without a stem it is a whole note (4 beats), with a stem a half (2).'),
        m('teori.degerler.k2b', 'İçi dolu, saplı kafa dörtlüktür (1 vuruş). Sayma işinin temeli dörtlüktür.',
          'A filled head with a stem is a quarter note (1 beat). Counting is built on the quarter.'),
      ],
      sekil: { k: 'degerler', idler: ['birlik', 'ikilik', 'dortluk'] },
      cal: null,
    },
    {
      metin: [
        m('teori.degerler.k3a', 'Her değer ikiye bölünür: 1 birlik = 2 ikilik = 4 dörtlük = 8 sekizlik.',
          'Each value splits in two: 1 whole = 2 halves = 4 quarters = 8 eighths.'),
        m('teori.degerler.k3b', 'Yani bir birliğin yerine dört dörtlük geçer: süre aynıdır, yalnız parçalara bölünmüştür.',
          'So four quarters fill the time of one whole note: same length, just cut into pieces.'),
      ],
      sekil: { k: 'bolunme' },
      cal: null,
    },
    {
      metin: [
        m('teori.degerler.k4a', 'Sekizlik yarım vuruştur: iki sekizlik bir dörtlük eder. Sekizliğin sapında bir bayrak vardır.',
          'An eighth note is half a beat: two eighths make a quarter. An eighth has one flag on its stem.'),
        m('teori.degerler.k4b', 'Yan yana iki sekizliğin bayrakları tek çubukla birleşir. Dinle: bir dörtlük, iki sekizlik.',
          'Two eighths side by side share one beam. Listen: one quarter, then two eighths.'),
      ],
      sekil: { k: 'degerler', idler: ['dortluk', 'sekizlik', 'sekizlik'] },
      cal: [...tikler(2), ses(0, 1), ses(1, 0.5), ses(1.5, 0.5)],
    },
  ],
  kontroller: [
    {
      tur: 'secim', soru: m('teori.degerler.s1', 'Dörtlük nota kaç vuruş sürer?', 'How many beats does a quarter note last?'),
      secenekler: [VURUS.yarim, VURUS[1], VURUS[2], VURUS[4]], cevap: 1, geri: 1,
      neden: m('teori.degerler.n1', 'Doğrusu 1 vuruş: dörtlük bir vuruştur, saymanın temelidir.',
        '1 beat: the quarter note is one beat, the basis of counting.'),
    },
    {
      tur: 'secim', soru: m('teori.degerler.s2', 'Bir birlik notanın yerine kaç dörtlük geçer?', 'How many quarter notes fill the time of one whole note?'),
      secenekler: [SAYI[2], SAYI[3], SAYI[4], SAYI[8]], cevap: 2, geri: 2,
      neden: m('teori.degerler.n2', 'Doğrusu 4: birlik 4 vuruş, dörtlük 1 vuruş sürer; dört dörtlük bir birlik eder.',
        '4: a whole note is 4 beats and a quarter is 1, so four quarters make a whole.'),
    },
    {
      tur: 'secim', soru: m('teori.degerler.s3', 'İçi boş kafalı ve saplı nota kaç vuruş sürer?', 'A note with a hollow head and a stem lasts how many beats?'),
      secenekler: [VURUS[1], VURUS[2], VURUS[4]], cevap: 1, geri: 1,
      neden: m('teori.degerler.n3', 'Doğrusu 2 vuruş: içi boş ve saplı nota ikiliktir.',
        '2 beats: a hollow head with a stem is a half note.'),
    },
    {
      tur: 'dinle', soru: m('teori.degerler.s4', 'Dinle: tıkırtılar vuruşu veriyor. Uzun ses kaç vuruş sürdü?', 'Listen: the clicks are the beat. How many beats did the long sound last?'),
      cal: [...tikler(4), ses(0, 2)],
      secenekler: [VURUS[1], VURUS[2], VURUS[4]], cevap: 1, geri: 0,
      neden: m('teori.degerler.n4', 'Doğrusu 2 vuruş: ses iki tıkırtı boyunca sürdü, yani bir ikilikti.',
        '2 beats: the sound lasted for two clicks, so it was a half note.'),
    },
    {
      tur: 'dinle', soru: m('teori.degerler.s5', 'Dinle: bir vuruşun içinde ne duydun?', 'Listen: what did you hear within one beat?'),
      cal: [...tikler(2), ses(0, 0.5), ses(0.5, 0.5)],
      secenekler: [
        m('teori.degerler.d1', 'Bir dörtlük (tek ses)', 'One quarter note (one sound)'),
        m('teori.degerler.d2', 'İki sekizlik (iki hızlı ses)', 'Two eighth notes (two quick sounds)'),
      ],
      cevap: 1, geri: 3,
      neden: m('teori.degerler.n5', 'Doğrusu iki sekizlik: bir vuruşa iki ses sığdı; sekizlik yarım vuruştur.',
        'Two eighths: two sounds fit in one beat, because an eighth is half a beat.'),
    },
  ],
  tekrar: [
    {
      tur: 'secim', soru: m('teori.degerler.t1', 'Bir ikilik nota kaç dörtlük eder?', 'One half note equals how many quarter notes?'),
      secenekler: [SAYI[2], SAYI[3], SAYI[4], SAYI[8]], cevap: 0, geri: 2,
      neden: m('teori.degerler.tn1', 'Doğrusu 2: ikilik 2 vuruş, dörtlük 1 vuruştur.',
        '2: a half note is 2 beats and a quarter is 1.'),
    },
  ],
};

// ================================================================ 5. NOKTA
const nokta = {
  id: 'nokta',
  unite: 'ritim',
  sira: 5,
  baslik: m('teori.nokta.baslik', 'Noktalı Notalar', 'Dotted Notes'),
  ozet: m('teori.nokta.ozet', 'Nota yanındaki nokta, notayı kendi yarısı kadar uzatır.', 'A dot adds half of the note’s own value.'),
  kartlar: [
    {
      metin: [
        m('teori.nokta.k1a', 'Notanın sağındaki küçük NOKTA, notayı kendi süresinin yarısı kadar uzatır.',
          'A small DOT to the right of a note lengthens it by half of its own value.'),
        m('teori.nokta.k1b', 'İkilik 2 vuruştur; noktalı ikilik 2 + 1 = 3 vuruş sürer. Dinle: ikilik, sonra noktalı ikilik.',
          'A half note is 2 beats; a dotted half is 2 + 1 = 3. Listen: a half, then a dotted half.'),
      ],
      sekil: { k: 'nokta', id: 'ikilik' },
      cal: [ses(0, 2), ses(3, 3)],
      sesOnce: true,
    },
    {
      metin: [
        m('teori.nokta.k2a', 'Sayarak dene: BİR - iki - üç. Noktalı ikilik üç vuruş boyunca kesilmeden sürer.',
          'Count along: ONE - two - three. A dotted half lasts three beats without a break.'),
        m('teori.nokta.k2b', 'Tıkırtıları dinle: ses üçüncü tıkırtının sonuna kadar sürüyor.',
          'Listen to the clicks: the sound holds until the end of the third click.'),
      ],
      sekil: { k: 'nokta', id: 'ikilik' },
      cal: [...tikler(3), ses(0, 3)],
    },
    {
      metin: [
        m('teori.nokta.k3a', 'Noktalı dörtlük 1 + yarım = 1,5 vuruş sürer (dörtlüğün yarısı bir sekizliktir).',
          'A dotted quarter lasts 1 + ½ = 1.5 beats (half a quarter is an eighth).'),
        m('teori.nokta.k3b', 'Yanına çoğunlukla bir sekizlik gelir; ikisi birlikte 2 vuruş eder. Dinle: uzun-kısa, uzun-kısa.',
          'It is usually followed by an eighth; together they make 2 beats. Listen: long-short, long-short.'),
      ],
      sekil: { k: 'nokta', id: 'dortluk' },
      cal: [ses(0, 1.5), ses(1.5, 0.5, 'A4'), ses(2, 1.5), ses(3.5, 0.5, 'A4')],
    },
  ],
  kontroller: [
    {
      tur: 'secim', soru: m('teori.nokta.s1', 'Noktalı ikilik nota kaç vuruş sürer?', 'How many beats does a dotted half note last?'),
      secenekler: [VURUS[2], VURUS[3], VURUS[4], VURUS[1]], cevap: 1, geri: 0,
      neden: m('teori.nokta.n1', 'Doğrusu 3 vuruş: ikilik 2 vuruş, nokta yarısını (1 vuruş) ekler.',
        '3 beats: a half note is 2 beats, and the dot adds half of that (1 beat).'),
    },
    {
      tur: 'secim', soru: m('teori.nokta.s2', 'Noktalı dörtlük nota kaç vuruş sürer?', 'How many beats does a dotted quarter note last?'),
      secenekler: [VURUS[1], VURUS[15], VURUS[2]], cevap: 1, geri: 2,
      neden: m('teori.nokta.n2', 'Doğrusu 1,5 vuruş: dörtlük 1 vuruş, nokta yarım vuruş ekler.',
        '1.5 beats: a quarter is 1 beat, and the dot adds half a beat.'),
    },
    {
      tur: 'secim', soru: m('teori.nokta.s3', 'Nokta bir notaya ne ekler?', 'What does a dot add to a note?'),
      secenekler: [
        m('teori.nokta.a1', 'Notanın kendi süresinin yarısını', 'Half of the note’s own length'),
        m('teori.nokta.a2', 'Notanın kendi süresinin tamamını', 'The whole of the note’s own length'),
        m('teori.nokta.a3', 'Her zaman 1 vuruş', 'Always 1 beat'),
      ],
      cevap: 0, geri: 0,
      neden: m('teori.nokta.n3', 'Doğrusu kendi süresinin yarısı: bu yüzden ikiliğe 1 vuruş, dörtlüğe yarım vuruş eklenir.',
        'Half of its own length: that is why a half note gains 1 beat and a quarter gains half a beat.'),
    },
    {
      tur: 'dinle', soru: m('teori.nokta.s4', 'Dinle ve tıkırtıları say. Uzun ses hangisiydi?', 'Listen and count the clicks. Which long note was it?'),
      cal: [...tikler(4), ses(0, 3)],
      secenekler: [
        m('teori.nokta.b1', 'İkilik (2 vuruş)', 'Half note (2 beats)'),
        m('teori.nokta.b2', 'Noktalı ikilik (3 vuruş)', 'Dotted half (3 beats)'),
        m('teori.nokta.b3', 'Birlik (4 vuruş)', 'Whole note (4 beats)'),
      ],
      cevap: 1, geri: 1,
      neden: m('teori.nokta.n4', 'Doğrusu noktalı ikilik: ses üç tıkırtı sürdü ve dördüncüde bitmişti.',
        'A dotted half: the sound lasted three clicks and had stopped by the fourth.'),
    },
  ],
  tekrar: [
    {
      tur: 'secim', soru: m('teori.nokta.t1', 'Noktalı ikiliğin süresini doldurmak için kaç dörtlük gerekir?', 'How many quarter notes fill the time of a dotted half?'),
      secenekler: [SAYI[2], SAYI[3], SAYI[4]], cevap: 1, geri: 0,
      neden: m('teori.nokta.tn1', 'Doğrusu 3: noktalı ikilik 3 vuruştur, her dörtlük 1 vuruş.',
        '3: a dotted half is 3 beats, and each quarter is 1.'),
    },
  ],
};

// ================================================================ 6. ONALTILIK
const onaltilik = {
  id: 'onaltilik',
  unite: 'ritim',
  sira: 6,
  baslik: m('teori.onaltilik.baslik', 'Onaltılık Nota', 'Sixteenth Notes'),
  ozet: m('teori.onaltilik.ozet', 'Sekizliğin yarısı: bir vuruşa dört onaltılık sığar.', 'Half an eighth: four sixteenths fit in one beat.'),
  kartlar: [
    {
      metin: [
        m('teori.onaltilik.k1a', 'Bölmeye devam edilebilir: bir sekizliğin yarısı ONALTILIK notadır.',
          'You can keep dividing: half of an eighth note is a SIXTEENTH note.'),
        m('teori.onaltilik.k1b', '1 birlik = 4 dörtlük = 8 sekizlik = 16 onaltılık. Her satır aynı süreyi daha küçük parçalara böler.',
          '1 whole = 4 quarters = 8 eighths = 16 sixteenths. Each row cuts the same time into smaller pieces.'),
      ],
      sekil: { k: 'bolunme', derin: true },
      cal: null,
    },
    {
      metin: [
        m('teori.onaltilik.k2a', 'Onaltılığın sapında iki bayrak vardır; yan yana gelince iki çubukla birleşir.',
          'A sixteenth has two flags on its stem; side by side, they join with two beams.'),
        m('teori.onaltilik.k2b', 'Bir vuruşa dört onaltılık sığar: vuruşu dört eşit, hızlı parçaya bölersin. Dinle.',
          'Four sixteenths fit in one beat: you split the beat into four quick, equal parts. Listen.'),
      ],
      sekil: { k: 'degerler', idler: ['onaltilik', 'onaltilik', 'onaltilik', 'onaltilik'] },
      cal: [tik(0), tik(1), ses(0, 0.25), ses(0.25, 0.25), ses(0.5, 0.25), ses(0.75, 0.25)],
    },
    {
      metin: [
        m('teori.onaltilik.k3a', 'Dinle: üç vuruş; önce bir dörtlük, sonra iki sekizlik, sonra dört onaltılık.',
          'Listen: three beats; first one quarter, then two eighths, then four sixteenths.'),
        m('teori.onaltilik.k3b', 'Notalar küçüldükçe sesler sıklaşır, ama vuruşun hızı hiç değişmez.',
          'As the notes get smaller the sounds get denser, but the beat itself never speeds up.'),
      ],
      sekil: { k: 'degerler', idler: ['dortluk', 'sekizlik', 'sekizlik', 'onaltilik', 'onaltilik', 'onaltilik', 'onaltilik'] },
      cal: [...tikler(3), ses(0, 1), ses(1, 0.5), ses(1.5, 0.5),
        ses(2, 0.25), ses(2.25, 0.25), ses(2.5, 0.25), ses(2.75, 0.25)],
      sesOnce: true,
    },
  ],
  kontroller: [
    {
      tur: 'secim', soru: m('teori.onaltilik.s1', 'Bir vuruşa kaç onaltılık sığar?', 'How many sixteenth notes fit in one beat?'),
      secenekler: [SAYI[2], SAYI[3], SAYI[4], SAYI[8]], cevap: 2, geri: 1,
      neden: m('teori.onaltilik.n1', 'Doğrusu 4: sekizlik yarım vuruş, onaltılık onun yarısı; bir vuruşa dört tane sığar.',
        '4: an eighth is half a beat and a sixteenth is half of that, so four fit in a beat.'),
    },
    {
      tur: 'secim', soru: m('teori.onaltilik.s2', 'Bir birlik nota kaç onaltılığa bölünür?', 'A whole note divides into how many sixteenths?'),
      secenekler: [SAYI[4], SAYI[8], SAYI[16], SAYI[2]], cevap: 2, geri: 0,
      neden: m('teori.onaltilik.n2', 'Doğrusu 16: birlik 4 vuruştur, her vuruşta 4 onaltılık var; 4 × 4 = 16.',
        '16: a whole note is 4 beats, with 4 sixteenths in each beat; 4 × 4 = 16.'),
    },
    {
      tur: 'secim', soru: m('teori.onaltilik.s3', 'Kaç onaltılık bir sekizlik eder?', 'How many sixteenths make one eighth note?'),
      secenekler: [SAYI[1], SAYI[2], SAYI[4]], cevap: 1, geri: 0,
      neden: m('teori.onaltilik.n3', 'Doğrusu 2: onaltılık, sekizliğin yarısıdır.',
        '2: a sixteenth is half of an eighth.'),
    },
    {
      tur: 'dinle', soru: m('teori.onaltilik.s4', 'Dinle: bir vuruşta ne duydun?', 'Listen: what did you hear in one beat?'),
      cal: [tik(0), tik(1), ses(0, 0.25), ses(0.25, 0.25), ses(0.5, 0.25), ses(0.75, 0.25)],
      secenekler: [
        m('teori.onaltilik.d1', 'İki sekizlik (iki ses)', 'Two eighths (two sounds)'),
        m('teori.onaltilik.d2', 'Dört onaltılık (dört hızlı ses)', 'Four sixteenths (four quick sounds)'),
      ],
      cevap: 1, geri: 2,
      neden: m('teori.onaltilik.n4', 'Doğrusu dört onaltılık: bir vuruşta dört hızlı ses vardı. İki sekizlikte iki ses olurdu.',
        'Four sixteenths: there were four quick sounds in one beat. Two eighths would be two sounds.'),
    },
    {
      tur: 'dinle', soru: m('teori.onaltilik.s5', 'Dinle: bu vuruşta ne duydun?', 'Listen: what did you hear in this beat?'),
      cal: [tik(0), tik(1), ses(0, 0.5), ses(0.5, 0.5)],
      secenekler: ['teori.onaltilik.d1', 'teori.onaltilik.d2'],
      cevap: 0, geri: 2,
      neden: m('teori.onaltilik.n5', 'Doğrusu iki sekizlik: vuruşta iki ses vardı. Dört onaltılık dört ses olurdu.',
        'Two eighths: there were two sounds in the beat. Four sixteenths would be four sounds.'),
    },
  ],
  tekrar: [
    {
      tur: 'secim', soru: m('teori.onaltilik.t1', 'Dört onaltılık nota toplam kaç vuruş sürer?', 'Four sixteenth notes last how many beats in total?'),
      secenekler: [VURUS.yarim, VURUS[1], VURUS[2], VURUS[4]], cevap: 1, geri: 1,
      neden: m('teori.onaltilik.tn1', 'Doğrusu 1 vuruş: bir vuruş dört onaltılığa bölünür.',
        '1 beat: one beat divides into four sixteenths.'),
    },
  ],
};

// ================================================================ 7. SUSKU
const susku = {
  id: 'susku',
  unite: 'ritim',
  sira: 7,
  baslik: m('teori.susku.baslik', 'Suskular', 'Rests'),
  ozet: m('teori.susku.ozet', 'Yazılı sessizlik: çalmazsın ama saymaya devam edersin.', 'Written silence: you stop playing but keep counting.'),
  kartlar: [
    {
      metin: [
        m('teori.susku.k1a', 'Müzikte sessizlik de yazılır. Sessizliği gösteren işarete SUSKU denir.',
          'Silence is written down too. A sign that marks silence is called a REST.'),
        m('teori.susku.k1b', 'Susku “burada çalma ama vuruşu saymaya devam et” demektir. Dinle: ses, boşluk, ses, boşluk.',
          'A rest means “don’t play here, but keep counting.” Listen: sound, gap, sound, gap.'),
      ],
      sekil: { k: 'susku', idler: ['dortluk'] },
      cal: [...tikler(4), ses(0, 1), ses(2, 1)],
      sesOnce: true,
    },
    {
      metin: [
        m('teori.susku.k2a', 'Her değerin bir suskusu vardır: dörtlük susku 1, ikilik susku 2, birlik susku 4 vuruş.',
          'Each value has its own rest: a quarter rest is 1 beat, a half rest 2, a whole rest 4.'),
        m('teori.susku.k2b', 'Susarken vuruşu içinden saymayı sürdürürsün; müzik durmaz, yalnız ses durur.',
          'While resting you keep counting inside; the music does not stop, only the sound does.'),
      ],
      sekil: { k: 'susku', idler: ['dortluk', 'ikilik', 'birlik'] },
      cal: null,
    },
    {
      metin: [
        m('teori.susku.k3a', 'İkilik susku bir çizginin ÜSTÜNE oturan küçük bir kutudur; birlik susku çizginin ALTINA asılır.',
          'A half rest is a small block sitting ON a line; a whole rest hangs BELOW a line.'),
        m('teori.susku.k3b', 'İkisi kolayca karışır: kutunun çizgiye nereden yapıştığına bak.',
          'They are easy to mix up: look at which side of the line the block is attached to.'),
      ],
      sekil: { k: 'susku', idler: ['ikilik', 'birlik'] },
      cal: null,
    },
  ],
  kontroller: [
    {
      tur: 'secim', soru: m('teori.susku.s1', 'Dörtlük susku kaç vuruş sürer?', 'How many beats does a quarter rest last?'),
      secenekler: [VURUS.yarim, VURUS[1], VURUS[2], VURUS[4]], cevap: 1, geri: 1,
      neden: m('teori.susku.n1', 'Doğrusu 1 vuruş: dörtlük susku, dörtlük nota kadar sürer.',
        '1 beat: a quarter rest lasts as long as a quarter note.'),
    },
    {
      tur: 'secim', soru: m('teori.susku.s2', 'Çizginin altına asılan susku hangisidir?', 'Which rest hangs below a line?'),
      secenekler: [
        m('teori.susku.a1', 'İkilik susku', 'Half rest'),
        m('teori.susku.a2', 'Birlik susku', 'Whole rest'),
        m('teori.susku.a3', 'Dörtlük susku', 'Quarter rest'),
      ],
      cevap: 1, geri: 2,
      neden: m('teori.susku.n2', 'Doğrusu birlik susku: çizginin altına asılır. İkilik susku ise çizginin üstüne oturur.',
        'The whole rest: it hangs below the line. The half rest sits on top of it.'),
    },
    {
      tur: 'secim', soru: m('teori.susku.s3', 'Suskuyu görünce ne yaparsın?', 'What do you do when you see a rest?'),
      secenekler: [
        m('teori.susku.b1', 'Çalmam ama vuruşu saymaya devam ederim', 'I stop playing but keep counting'),
        m('teori.susku.b2', 'Çalmam ve saymayı da bırakırım', 'I stop playing and stop counting'),
        m('teori.susku.b3', 'Daha yumuşak çalarım', 'I play more softly'),
      ],
      cevap: 0, geri: 0,
      neden: m('teori.susku.n3', 'Doğrusu: çalmazsın ama saymayı sürdürürsün; susku da vuruş kaplar.',
        'You stop playing but keep counting: a rest still takes up beats.'),
    },
    {
      tur: 'dinle', soru: m('teori.susku.s4', 'Dinle: dört vuruşun hangisinde susku vardı?', 'Listen: on which of the four beats was there a rest?'),
      cal: [...tikler(4), ses(0, 1), ses(1, 1), ses(3, 1)],
      secenekler: [VURUSNO[1], VURUSNO[2], VURUSNO[3], VURUSNO[4]], cevap: 2, geri: 0,
      neden: m('teori.susku.n4', 'Doğrusu 3. vuruş: o vuruşta yalnız tıkırtı vardı, ses yoktu.',
        'Beat 3: on that beat there was only the click, no sound.'),
    },
  ],
  tekrar: [
    {
      tur: 'secim', soru: m('teori.susku.t1', 'Hangi susku iki vuruş boyunca susar?', 'Which rest is silent for two beats?'),
      secenekler: ['teori.susku.a3', 'teori.susku.a1', 'teori.susku.a2'], cevap: 1, geri: 1,
      neden: m('teori.susku.tn1', 'Doğrusu ikilik susku: 2 vuruş susar. Dörtlük susku 1, birlik susku 4 vuruştur.',
        'The half rest: 2 beats. A quarter rest is 1 beat and a whole rest is 4.'),
    },
  ],
};

// ================================================================ 8. BAĞ
const bag = {
  id: 'bag',
  unite: 'ritim',
  sira: 8,
  baslik: m('teori.bag.baslik', 'Bağ ve Legato', 'Ties and Slurs'),
  ozet: m('teori.bag.ozet', 'Aynı notayı birleştiren yay süreleri toplar.', 'An arc joining the same note adds the lengths together.'),
  kartlar: [
    {
      metin: [
        m('teori.bag.k1a', 'BAĞ, aynı yükseklikteki iki notayı birleştiren küçük bir yaydır.',
          'A TIE is a small arc joining two notes of the same pitch.'),
        m('teori.bag.k1b', 'Nota bir kez çalınır ve iki notanın toplam süresi kadar uzatılır. Dinle: tek, uzun bir ses.',
          'The note is played once and held for both lengths added together. Listen: one long sound.'),
      ],
      sekil: { k: 'bag' },
      cal: [...tikler(2), ses(0, 2)],
    },
    {
      metin: [
        m('teori.bag.k2a', 'Dörtlük + bağ + dörtlük = 2 vuruş boyunca tek ses.',
          'Quarter + tie + quarter = one sound lasting 2 beats.'),
        m('teori.bag.k2b', 'Bağ, ölçüleri ayıran dikey çizginin üstünden de geçer; ses öbür tarafa taşar.',
          'A tie can also cross the vertical bar line between bars; the sound carries over.'),
      ],
      sekil: { k: 'bag', olcuCizgisi: true },
      cal: null,
    },
    {
      metin: [
        m('teori.bag.k3a', 'Bağa benzeyen ama FARKLI notaları birleştiren yaya LEGATO denir: “kesmeden, bağlayarak çal”.',
          'An arc that looks like a tie but joins DIFFERENT notes is a SLUR (legato): “play smoothly, unbroken”.'),
        m('teori.bag.k3b', 'Kural: aynı nota → bağ (bir kez çal); farklı notalar → legato (hepsini çal, araya boşluk koyma).',
          'Rule: same note → tie (play once); different notes → slur (play each, with no gaps).'),
      ],
      sekil: { k: 'bag', legato: true },
      cal: [{ n: 'E4', at: 0, d: 0.52 }, { n: 'G4', at: 0.5, d: 0.5 }],
    },
  ],
  kontroller: [
    {
      tur: 'secim', soru: m('teori.bag.s1', 'Dörtlük + bağ + dörtlük kaç vuruş sürer?', 'Quarter + tie + quarter lasts how many beats?'),
      secenekler: [VURUS[1], VURUS[2], VURUS[3], VURUS[4]], cevap: 1, geri: 1,
      neden: m('teori.bag.n1', 'Doğrusu 2 vuruş: bağ süreleri toplar, 1 + 1 = 2, tek ses.',
        '2 beats: a tie adds the lengths, 1 + 1 = 2, as one sound.'),
    },
    {
      tur: 'secim', soru: m('teori.bag.s2', 'Bağlı iki notayı kaç kez çalarsın?', 'How many times do you play two tied notes?'),
      secenekler: [SAYI[1], SAYI[2], SAYI[4]], cevap: 0, geri: 0,
      neden: m('teori.bag.n2', 'Doğrusu 1 kez: ikinci notayı yeniden çalmazsın, yalnız sesi uzatırsın.',
        'Once: you do not play the second note again, you just hold the sound.'),
    },
    {
      tur: 'secim', soru: m('teori.bag.s3', 'Yay farklı yükseklikteki iki notayı birleştiriyorsa adı nedir?', 'If an arc joins two notes of different pitch, what is it?'),
      secenekler: [
        m('teori.bag.a1', 'Bağ', 'A tie'),
        m('teori.bag.a2', 'Legato', 'A slur (legato)'),
        m('teori.bag.a3', 'Susku', 'A rest'),
      ],
      cevap: 1, geri: 2,
      neden: m('teori.bag.n3', 'Doğrusu legato: farklı notaları bağlar. Bağ yalnız aynı notayı birleştirir.',
        'A slur (legato): it connects different notes. A tie only joins the same note.'),
    },
    {
      tur: 'dinle', soru: m('teori.bag.s4', 'Dinle: iki dörtlük çalındı. Bağlı mıydı, ayrı mı?', 'Listen: two quarter notes were played. Tied or separate?'),
      cal: [...tikler(2), ses(0, 1), ses(1, 1)],
      secenekler: [
        m('teori.bag.d1', 'Bağlı (tek uzun ses)', 'Tied (one long sound)'),
        m('teori.bag.d2', 'Ayrı (iki ses)', 'Separate (two sounds)'),
      ],
      cevap: 1, geri: 0,
      neden: m('teori.bag.n4', 'Doğrusu ayrı: iki ayrı ses duydun. Bağlı olsaydı nota bir kez çalınıp uzatılırdı.',
        'Separate: you heard two sounds. If tied, the note would be played once and held.'),
    },
  ],
  tekrar: [
    {
      tur: 'dinle', soru: m('teori.bag.t1', 'Dinle: iki dörtlük yazılıydı. Bağlı mı çalındı, ayrı mı?', 'Listen: two quarter notes were written. Were they played tied or separate?'),
      cal: [...tikler(2), ses(0, 2)],
      secenekler: ['teori.bag.d1', 'teori.bag.d2'], cevap: 0, geri: 0,
      neden: m('teori.bag.tn1', 'Doğrusu bağlı: tek bir ses iki vuruş boyunca sürdü.',
        'Tied: a single sound lasted for two beats.'),
    },
  ],
};

// ================================================================ 9. ÖLÇÜ
// Güçlü vuruş Sol (G4) ve gür, zayıf vuruşlar Mi (E4) ve hafif.
const guclu = (vurus) => ({ n: 'G4', at: vurus * VURUS_SN, d: 0.3, v: 0.55 });
const zayif = (vurus) => ({ n: 'E4', at: vurus * VURUS_SN, d: 0.3, v: 0.18 });
const olcuSesi = (ust, olcuSayisi = 2) => Array.from({ length: ust * olcuSayisi }, (_, i) => (i % ust === 0 ? guclu(i) : zayif(i)));

const olcu = {
  id: 'olcu',
  unite: 'ritim',
  sira: 9,
  baslik: m('teori.olcu.baslik', 'Ölçü ve Ölçü Sayısı', 'Bars and Time Signatures'),
  ozet: m('teori.olcu.ozet', '4/4, 3/4, 2/4: vuruşları gruplara ayırmak ve saymak.', '4/4, 3/4, 2/4: grouping beats and counting them.'),
  kartlar: [
    {
      metin: [
        m('teori.olcu.k1a', 'Vuruşlar gruplara ayrılır. İki ölçü çizgisi arasındaki gruba ÖLÇÜ denir.',
          'Beats are grouped. The group between two bar lines is called a BAR (or measure).'),
        m('teori.olcu.k1b', 'Her ölçünün ilk vuruşu en güçlüsüdür; buna güçlü vuruş denir.',
          'The first beat of every bar is the strongest; it is called the downbeat.'),
      ],
      sekil: { k: 'olcu', ust: 4, alt: 4 },
      cal: olcuSesi(4),
    },
    {
      metin: [
        m('teori.olcu.k2a', 'Anahtarın yanındaki iki sayıya ölçü sayısı denir. ÜSTTEKİ sayı: bir ölçüde kaç vuruş var.',
          'The two numbers after the clef are the time signature. The TOP number: beats in each bar.'),
        m('teori.olcu.k2b', 'ALTTAKİ sayı: vuruşun hangi nota olduğu. 4 yazıyorsa vuruş dörtlük notadır.',
          'The BOTTOM number: which note gets one beat. A 4 means the beat is a quarter note.'),
      ],
      sekil: { k: 'olcu', ust: 4, alt: 4 },
      cal: null,
    },
    {
      metin: [
        m('teori.olcu.k3a', '3/4 üçer sayılır, vals gibi: BİR-iki-üç, BİR-iki-üç.',
          '3/4 is counted in threes, like a waltz: ONE-two-three, ONE-two-three.'),
        m('teori.olcu.k3b', 'Dinle: güçlü vuruş her üç vuruşta bir geliyor.',
          'Listen: the strong beat comes every three beats.'),
      ],
      sekil: { k: 'olcu', ust: 3, alt: 4 },
      cal: olcuSesi(3),
    },
    {
      metin: [
        m('teori.olcu.k4a', '2/4 ikişer sayılır, marş gibi. 4/4 dörder sayılır ve en yaygın ölçüdür.',
          '2/4 is counted in twos, like a march. 4/4 is counted in fours and is the most common.'),
        m('teori.olcu.k4b', 'Dinle: güçlü vuruş her iki vuruşta bir geliyor.',
          'Listen: the strong beat comes every two beats.'),
      ],
      sekil: { k: 'olcu', ust: 2, alt: 4 },
      cal: olcuSesi(2, 3),
    },
  ],
  kontroller: [
    {
      tur: 'secim', soru: m('teori.olcu.s1', '3/4 ölçüde bir ölçüde kaç vuruş vardır?', 'How many beats are in each bar of 3/4?'),
      secenekler: [SAYI[2], SAYI[3], SAYI[4], SAYI[6]], cevap: 1, geri: 1,
      neden: m('teori.olcu.n1', 'Doğrusu 3: üstteki sayı bir ölçüdeki vuruş sayısıdır.',
        '3: the top number is the number of beats in a bar.'),
    },
    {
      tur: 'secim', soru: m('teori.olcu.s2', 'Ölçü sayısının ALTTAKİ sayısı neyi söyler?', 'What does the BOTTOM number of a time signature tell you?'),
      secenekler: [
        m('teori.olcu.a1', 'Bir ölçüde kaç vuruş olduğunu', 'How many beats are in a bar'),
        m('teori.olcu.a2', 'Vuruşun hangi nota olduğunu', 'Which note gets one beat'),
        m('teori.olcu.a3', 'Parçanın ne kadar hızlı olduğunu', 'How fast the piece is'),
      ],
      cevap: 1, geri: 1,
      neden: m('teori.olcu.n2', 'Doğrusu vuruşun hangi nota olduğu: 4 yazıyorsa vuruş dörtlüktür.',
        'Which note gets the beat: a 4 means the beat is a quarter note.'),
    },
    {
      tur: 'dinle', soru: m('teori.olcu.s3', 'Dinle: kaçar sayılıyor? Güçlü vuruşa dikkat et.', 'Listen: what is it counted in? Follow the strong beat.'),
      cal: olcuSesi(3),
      secenekler: [
        m('teori.olcu.b2', 'İkişer (2/4)', 'In twos (2/4)'),
        m('teori.olcu.b3', 'Üçer (3/4)', 'In threes (3/4)'),
        m('teori.olcu.b4', 'Dörder (4/4)', 'In fours (4/4)'),
      ],
      cevap: 1, geri: 2,
      neden: m('teori.olcu.n3', 'Doğrusu üçer (3/4): güçlü vuruş her üç vuruşta bir geliyordu.',
        'In threes (3/4): the strong beat came every three beats.'),
    },
    {
      tur: 'dinle', soru: m('teori.olcu.s4', 'Dinle: bu kaçar sayılıyor?', 'Listen: what is this counted in?'),
      cal: olcuSesi(2, 3),
      secenekler: ['teori.olcu.b2', 'teori.olcu.b3', 'teori.olcu.b4'], cevap: 0, geri: 3,
      neden: m('teori.olcu.n4', 'Doğrusu ikişer (2/4): güçlü vuruş her iki vuruşta bir geliyordu.',
        'In twos (2/4): the strong beat came every two beats.'),
    },
    {
      tur: 'secim', soru: m('teori.olcu.s5', '4/4 ölçüde bir ölçüyü tek başına hangi nota doldurur?', 'In 4/4, which single note fills a whole bar?'),
      secenekler: [
        m('teori.olcu.c1', 'İkilik', 'A half note'),
        m('teori.olcu.c2', 'Birlik', 'A whole note'),
        m('teori.olcu.c3', 'Noktalı ikilik', 'A dotted half note'),
      ],
      cevap: 1, geri: 1,
      neden: m('teori.olcu.n5', 'Doğrusu birlik: 4/4’te bir ölçü 4 vuruştur, birlik de 4 vuruş sürer.',
        'A whole note: a bar of 4/4 has 4 beats, and a whole note lasts 4 beats.'),
    },
  ],
  tekrar: [
    {
      tur: 'secim', soru: m('teori.olcu.t1', '3/4 ölçüde bir ölçüyü tek başına hangi nota doldurur?', 'In 3/4, which single note fills a whole bar?'),
      secenekler: ['teori.olcu.c1', 'teori.olcu.c3', 'teori.olcu.c2'], cevap: 1, geri: 2,
      neden: m('teori.olcu.tn1', 'Doğrusu noktalı ikilik: 3 vuruş sürer, 3/4’lük bir ölçüyü tam doldurur.',
        'A dotted half: it lasts 3 beats, exactly one bar of 3/4.'),
    },
    {
      tur: 'dinle', soru: m('teori.olcu.t2', 'Dinle: kaç vuruşta bir güçlü vuruş geliyor?', 'Listen: how often does the strong beat come?'),
      cal: olcuSesi(4),
      secenekler: ['teori.olcu.b2', 'teori.olcu.b3', 'teori.olcu.b4'], cevap: 2, geri: 3,
      neden: m('teori.olcu.tn2', 'Doğrusu dörder (4/4): güçlü vuruş her dört vuruşta bir geliyordu.',
        'In fours (4/4): the strong beat came every four beats.'),
    },
  ],
};

// ================================================================ 10. ARALIK
// Yalnız sayı adları (2'li … 8'li); büyük/küçük/tam niteliği ileri konularda.
const aralik = {
  id: 'aralik',
  unite: 'aralik',
  sira: 10,
  baslik: m('teori.aralik.baslik', 'Aralıklar', 'Intervals'),
  ozet: m('teori.aralik.ozet', 'İki nota arasındaki uzaklık: 2’li, 3’lü … 8’li (oktav).', 'The distance between two notes: 2nd, 3rd … 8th (octave).'),
  kartlar: [
    {
      metin: [
        m('teori.aralik.k1a', 'İki nota arasındaki uzaklığa ARALIK denir. Sayarken iki uçtaki notayı da sayarız.',
          'The distance between two notes is an INTERVAL. When counting, include both end notes.'),
        m('teori.aralik.k1b', 'Do’dan Mi’ye: Do-Re-Mi, üç nota. Buna 3’lü denir. Dinle.',
          'C to E: C-D-E, three notes. This is called a 3rd. Listen.'),
      ],
      sekil: { k: 'aralik', den: 'C4', ye: 'E4', ad: ARALIKADI[3] },
      cal: sirayla(['C4', 'E4'], 0.6),
      sesOnce: true,
    },
    {
      metin: [
        m('teori.aralik.k2a', 'Do’dan say: Do-Re 2’li, Do-Mi 3’lü, Do-Fa 4’lü, Do-Sol 5’li, Do-La 6’lı, Do-Si 7’li.',
          'Count from C: C-D a 2nd, C-E a 3rd, C-F a 4th, C-G a 5th, C-A a 6th, C-B a 7th.'),
        m('teori.aralik.k2b', 'Komşu iki nota (Do-Re, Mi-Fa…) her zaman 2’lidir. Aralık adı yalnız basamak sayısıdır.',
          'Two neighbouring notes (C-D, E-F…) are always a 2nd. The name is just the count of steps.'),
      ],
      sekil: { k: 'merdiven', kok: 'C' },
      cal: null,
    },
    {
      metin: [
        m('teori.aralik.k3a', 'Do-Sol 5’lidir: Do-Re-Mi-Fa-Sol, beş nota. 5’li geniş ve sağlam duyulur.',
          'C-G is a 5th: C-D-E-F-G, five notes. A 5th sounds open and solid.'),
        m('teori.aralik.k3b', 'Aralık her notadan sayılabilir: Re-La da 5’lidir (Re-Mi-Fa-Sol-La). Dinle: Do, Sol.',
          'You can count from any note: D-A is also a 5th (D-E-F-G-A). Listen: C, G.'),
      ],
      sekil: { k: 'aralik', den: 'C4', ye: 'G4', ad: ARALIKADI[5] },
      cal: sirayla(['C4', 'G4'], 0.6),
    },
    {
      metin: [
        m('teori.aralik.k4a', 'Do’dan bir üstteki Do’ya 8’li ya da OKTAV denir.',
          'From C to the next C up is an 8th, also called an OCTAVE.'),
        m('teori.aralik.k4b', 'Oktavın iki notası aynı adı taşır; biri ötekinin tiz hâli gibi duyulur. Dinle.',
          'Both notes of an octave share a name; one sounds like a higher copy of the other. Listen.'),
      ],
      sekil: { k: 'aralik', den: 'C4', ye: 'C5', ad: ARALIKADI[8] },
      cal: [{ n: 'C4', at: 0, d: 0.5 }, { n: 'C5', at: 0.6, d: 0.5 }, { n: 'C4', at: 1.4, d: 0.8 }, { n: 'C5', at: 1.4, d: 0.8 }],
    },
  ],
  kontroller: [
    {
      tur: 'secim', soru: m('teori.aralik.s1', 'Do’dan Mi’ye kaçlı aralık vardır?', 'What interval is C up to E?'),
      secenekler: [ARALIKADI[2], ARALIKADI[3], ARALIKADI[5], ARALIKADI[8]], cevap: 1, geri: 0,
      neden: m('teori.aralik.n1', 'Doğrusu 3’lü: Do-Re-Mi, üç nota. İki uçtaki notayı da saymayı unutma.',
        'A 3rd: C-D-E, three notes. Remember to count both end notes.'),
    },
    {
      tur: 'secim', soru: m('teori.aralik.s2', 'Do’dan Sol’e kaçlı aralık vardır?', 'What interval is C up to G?'),
      secenekler: [ARALIKADI[3], ARALIKADI[4], ARALIKADI[5], ARALIKADI[6]], cevap: 2, geri: 2,
      neden: m('teori.aralik.n2', 'Doğrusu 5’li: Do-Re-Mi-Fa-Sol, beş nota.',
        'A 5th: C-D-E-F-G, five notes.'),
    },
    {
      tur: 'dinle', soru: m('teori.aralik.s3', 'Dinle: Do’dan sonra gelen sesle arasında hangi aralık var?', 'Listen: what interval is there from C to the next sound?'),
      cal: sirayla(['C4', 'G4'], 0.6),
      secenekler: [ARALIKADI[2], ARALIKADI[3], ARALIKADI[5], ARALIKADI[8]], cevap: 2, geri: 2,
      neden: m('teori.aralik.n3', 'Doğrusu 5’li: Do’dan sonra Sol çalındı; Do-Re-Mi-Fa-Sol, beş nota.',
        'A 5th: after C came G; C-D-E-F-G, five notes.'),
    },
    {
      tur: 'dizi', soru: m('teori.aralik.s4', 'Do’dan 5’li çal: önce Do, sonra beş nota yukarıdaki notayı bas.', 'Play a 5th from C: first C, then the note five notes up.'),
      notalar: ['C4', 'G4'], portreGoster: false, geri: 2,
      neden: m('teori.aralik.n4', 'Doğrusu Do sonra Sol: Do-Re-Mi-Fa-Sol diye sayınca beşinci nota Sol’dür.',
        'C then G: counting C-D-E-F-G, the fifth note is G.'),
    },
    {
      tur: 'dizi', soru: m('teori.aralik.s5', 'Re’den 5’li çal: önce Re, sonra beş nota yukarıdaki notayı bas.', 'Play a 5th from D: first D, then the note five notes up.'),
      notalar: ['D4', 'A4'], portreGoster: false, geri: 2,
      neden: m('teori.aralik.n5', 'Doğrusu Re sonra La: Re-Mi-Fa-Sol-La diye sayınca beşinci nota La’dır.',
        'D then A: counting D-E-F-G-A, the fifth note is A.'),
    },
  ],
  tekrar: [
    {
      tur: 'dinle', soru: m('teori.aralik.t1', 'Dinle: bu iki ses arasındaki aralık kaçlı?', 'Listen: what interval is between these two sounds?'),
      cal: sirayla(['F4', 'C5'], 0.6),
      secenekler: [ARALIKADI[2], ARALIKADI[3], ARALIKADI[5], ARALIKADI[8]], cevap: 2, geri: 2,
      neden: m('teori.aralik.tn1', 'Doğrusu 5’li: Fa’dan Do’ya Fa-Sol-La-Si-Do, beş nota.',
        'A 5th: from F up to C is F-G-A-B-C, five notes.'),
    },
    {
      tur: 'secim', soru: m('teori.aralik.t2', 'Mi’den La’ya kaçlı aralık vardır?', 'What interval is E up to A?'),
      secenekler: [ARALIKADI[3], ARALIKADI[4], ARALIKADI[5], ARALIKADI[6]], cevap: 1, geri: 1,
      neden: m('teori.aralik.tn2', 'Doğrusu 4’lü: Mi-Fa-Sol-La, dört nota.',
        'A 4th: E-F-G-A, four notes.'),
    },
  ],
};

// ================================================================ 11. DİYEZ / BEMOL / NATÜREL
const diyez = {
  id: 'diyez',
  unite: 'okuma',
  sira: 11,
  baslik: m('teori.diyez.baslik', 'Diyez, Bemol, Natürel', 'Sharps, Flats, Naturals'),
  ozet: m('teori.diyez.ozet', 'Yarım ton ve notayı tizleştiren, pesleştiren, eski hâline döndüren işaretler.', 'Half steps, and the signs that raise, lower or restore a note.'),
  kartlar: [
    {
      metin: [
        m('teori.diyez.k1a', 'Piyanoda beyaz tuşlar yedi notadır; aralarındaki siyah tuşlar ara seslerdir.',
          'On the piano the white keys are the seven notes; the black keys between them are in-between pitches.'),
        m('teori.diyez.k1b', 'Yan yana iki tuş (beyaz ya da siyah) arasındaki en küçük uzaklığa YARIM TON denir.',
          'The smallest distance between two neighbouring keys (white or black) is a HALF STEP.'),
      ],
      sekil: { k: 'klavye' },
      cal: null,
    },
    {
      metin: [
        m('teori.diyez.k2a', 'DİYEZ (♯) notayı yarım ton tizleştirir: piyanoda hemen sağdaki tuşa geçersin.',
          'A SHARP (♯) raises a note by a half step: on the piano you move to the very next key on the right.'),
        m('teori.diyez.k2b', 'İşaret notanın SOLUNA yazılır ama “Do diyez” diye okunur. Dinle: Do, sonra Do diyez.',
          'The sign is written to the LEFT of the note but read “C sharp”. Listen: C, then C sharp.'),
      ],
      sekil: { k: 'isaret', tur: 'diyez', n: 'C4' },
      cal: sirayla(['C4', 'C#4'], 0.7, 0.6),
    },
    {
      metin: [
        m('teori.diyez.k3a', 'BEMOL (♭) notayı yarım ton pesleştirir: hemen soldaki tuşa geçersin.',
          'A FLAT (♭) lowers a note by a half step: you move to the very next key on the left.'),
        m('teori.diyez.k3b', 'Küçük bir “b” harfine benzer. Dinle: Mi, sonra Mi bemol.',
          'It looks like a small letter “b”. Listen: E, then E flat.'),
      ],
      sekil: { k: 'isaret', tur: 'bemol', n: 'E4' },
      cal: sirayla(['E4', 'Eb4'], 0.7, 0.6),
    },
    {
      metin: [
        m('teori.diyez.k4a', 'NATÜREL (♮) işareti diyezi ya da bemolü iptal eder; nota eski hâline döner.',
          'A NATURAL (♮) cancels a sharp or flat; the note goes back to normal.'),
        m('teori.diyez.k4b', 'Örneğin Fa diyezden sonra natürelli Fa, yeniden beyaz tuştaki Fa’dır. Dinle.',
          'For example, after F sharp, an F with a natural is the white-key F again. Listen.'),
      ],
      sekil: { k: 'isaret', tur: 'natürel', n: 'F4' },
      cal: sirayla(['F#4', 'F4'], 0.7, 0.6),
    },
    {
      metin: [
        m('teori.diyez.k5a', 'Mi-Fa ve Si-Do arasında siyah tuş yoktur: bu komşular zaten yarım ton uzaktadır.',
          'There is no black key between E-F or B-C: these neighbours are already a half step apart.'),
        m('teori.diyez.k5b', 'Öteki komşu beyaz tuşların (Do-Re, Re-Mi…) arası bir tam ton, yani iki yarım tondur.',
          'The other neighbouring white keys (C-D, D-E…) are a whole step apart, that is two half steps.'),
      ],
      sekil: { k: 'klavye', yarimTonlar: true },
      cal: sirayla(['E4', 'F4', 'B4', 'C5'], 0.55, 0.5),
    },
  ],
  kontroller: [
    {
      tur: 'secim', soru: m('teori.diyez.s1', 'Diyez bir notaya ne yapar?', 'What does a sharp do to a note?'),
      secenekler: [
        m('teori.diyez.a1', 'Yarım ton tizleştirir', 'Raises it by a half step'),
        m('teori.diyez.a2', 'Yarım ton pesleştirir', 'Lowers it by a half step'),
        m('teori.diyez.a3', 'Süresini iki katına çıkarır', 'Doubles its length'),
      ],
      cevap: 0, geri: 1,
      neden: m('teori.diyez.n1', 'Doğrusu yarım ton tizleştirir: piyanoda hemen sağdaki tuşa geçersin.',
        'It raises it by a half step: on the piano you move one key to the right.'),
    },
    {
      tur: 'secim', soru: m('teori.diyez.s2', 'Notanın solundaki bu işaretin adı ne?', 'What is the sign to the left of this note called?'),
      sekil: { k: 'isaret', tur: 'bemol', n: 'B4' },
      secenekler: [
        m('teori.diyez.i1', 'Diyez', 'Sharp'),
        m('teori.diyez.i2', 'Bemol', 'Flat'),
        m('teori.diyez.i3', 'Natürel', 'Natural'),
      ],
      cevap: 1, geri: 2,
      neden: m('teori.diyez.n2', 'Doğrusu bemol: küçük bir “b” gibidir ve notayı yarım ton pesleştirir.',
        'A flat: it looks like a small “b” and lowers the note by a half step.'),
    },
    {
      tur: 'secim', soru: m('teori.diyez.s3', 'Hangi iki nota arasında siyah tuş YOKTUR?', 'Between which two notes is there NO black key?'),
      secenekler: [
        m('teori.diyez.p1', 'Do - Re', 'C - D'),
        m('teori.diyez.p2', 'Mi - Fa', 'E - F'),
        m('teori.diyez.p3', 'Fa - Sol', 'F - G'),
        m('teori.diyez.p4', 'La - Si', 'A - B'),
      ],
      cevap: 1, geri: 4,
      neden: m('teori.diyez.n3', 'Doğrusu Mi - Fa (Si - Do da öyle): aralarında zaten yarım ton var, siyah tuşa yer yok.',
        'E - F (and B - C): they are already a half step apart, so there is no black key.'),
    },
    {
      tur: 'dinle', soru: m('teori.diyez.s4', 'Dinle: ikinci ses birinciye göre ne oldu?', 'Listen: what happened to the second sound compared to the first?'),
      cal: sirayla(['C4', 'C#4'], 0.7, 0.6),
      secenekler: [
        m('teori.diyez.r1', 'Yarım ton tizleşti', 'It went up a half step'),
        m('teori.diyez.r2', 'Yarım ton pesleşti', 'It went down a half step'),
        m('teori.diyez.r3', 'Hiç değişmedi', 'It did not change'),
      ],
      cevap: 0, geri: 1,
      neden: m('teori.diyez.n4', 'Doğrusu yarım ton tizleşti: Do’dan sonra Do diyez çalındı.',
        'It went up a half step: C was followed by C sharp.'),
    },
    {
      tur: 'secim', soru: m('teori.diyez.s5', 'Mi’yi yarım ton tizleştirirsen piyanoda hangi tuşa varırsın?', 'If you raise E by a half step, which piano key do you land on?'),
      secenekler: [
        m('teori.diyez.e1', 'Fa’nın beyaz tuşuna', 'The white key F'),
        m('teori.diyez.e2', 'Mi ile Fa arasındaki siyah tuşa', 'The black key between E and F'),
        m('teori.diyez.e3', 'Re’nin beyaz tuşuna', 'The white key D'),
      ],
      cevap: 0, geri: 4,
      neden: m('teori.diyez.n5', 'Doğrusu Fa’nın tuşu: Mi ile Fa arasında siyah tuş yok, ikisi zaten yarım ton komşu.',
        'The F key: there is no black key between E and F; they are already a half step apart.'),
    },
  ],
  tekrar: [
    {
      tur: 'secim', soru: m('teori.diyez.t1', 'Natürel işareti ne yapar?', 'What does a natural sign do?'),
      secenekler: [
        m('teori.diyez.t1a', 'Diyezi ya da bemolü iptal eder', 'Cancels a sharp or flat'),
        m('teori.diyez.t1b', 'Notayı yarım ton tizleştirir', 'Raises the note a half step'),
        m('teori.diyez.t1c', 'Notayı susturur', 'Silences the note'),
      ],
      cevap: 0, geri: 3,
      neden: m('teori.diyez.tn1', 'Doğrusu diyezi ya da bemolü iptal eder: nota beyaz tuştaki hâline döner.',
        'It cancels a sharp or flat: the note returns to its normal (white-key) form.'),
    },
  ],
};

// ================================================================ 12. NÜANS
// Ses gücü için cal adımında `v` (0..1) kullanılır; motor bunu desteklemezse yalnız sıra/süre kalır.
const nuans = {
  id: 'nuans',
  unite: 'okuma',
  sira: 12,
  baslik: m('teori.nuans.baslik', 'Nüanslar (Gürlük)', 'Dynamics'),
  ozet: m('teori.nuans.ozet', 'p, mf, f ve crescendo: ne kadar güçlü çalınacağı.', 'p, mf, f and crescendo: how loudly to play.'),
  kartlar: [
    {
      metin: [
        m('teori.nuans.k1a', 'NÜANS, müziğin ne kadar gür (güçlü) ya da yumuşak çalınacağını söyler.',
          'DYNAMICS tell you how loud or soft the music should be played.'),
        m('teori.nuans.k1b', 'Aynı nota yumuşak ya da güçlü çalınınca bambaşka duyulur. Dinle: önce yumuşak, sonra güçlü.',
          'The same note sounds very different played softly or loudly. Listen: soft first, then loud.'),
      ],
      sekil: { k: 'nuans', isaretler: ['p', 'f'] },
      cal: [{ n: 'G4', at: 0, d: 0.7, v: 0.1 }, { n: 'G4', at: 1.0, d: 0.7, v: 0.55 }],
      sesOnce: true,
    },
    {
      metin: [
        m('teori.nuans.k2a', 'p (piano) yumuşak, mf (mezzo forte) orta güçlü, f (forte) güçlü demektir.',
          'p (piano) means soft, mf (mezzo forte) moderately loud, f (forte) loud.'),
        m('teori.nuans.k2b', 'Uçlarda pp çok yumuşak, ff çok güçlüdür. Terimler İtalyancadır.',
          'At the extremes, pp is very soft and ff very loud. The terms are Italian.'),
      ],
      sekil: { k: 'nuans', isaretler: ['p', 'mf', 'f'] },
      cal: [{ n: 'G4', at: 0, d: 0.6, v: 0.1 }, { n: 'G4', at: 0.8, d: 0.6, v: 0.3 }, { n: 'G4', at: 1.6, d: 0.6, v: 0.55 }],
    },
    {
      metin: [
        m('teori.nuans.k3a', 'Gittikçe güçlenmeye CRESCENDO denir; açılan bir çatalla (<) yazılır.',
          'Getting gradually louder is a CRESCENDO; it is written as an opening hairpin (<).'),
        m('teori.nuans.k3b', 'Dinle: dört ses, her biri bir öncekinden daha güçlü.',
          'Listen: four sounds, each louder than the one before.'),
      ],
      sekil: { k: 'nuans', catal: 'crescendo' },
      cal: [0.08, 0.18, 0.32, 0.5].map((v, i) => ({ n: 'G4', at: i * 0.4, d: 0.32, v })),
    },
    {
      metin: [
        m('teori.nuans.k4a', 'Gittikçe yumuşamaya DECRESCENDO (diminuendo) denir; kapanan bir çatalla (>) yazılır.',
          'Getting gradually softer is a DECRESCENDO (diminuendo); it is written as a closing hairpin (>).'),
        m('teori.nuans.k4b', 'Nüans hızı ya da süreyi değiştirmez, yalnız sesin gücünü değiştirir. Dinle.',
          'Dynamics do not change speed or length, only how strong the sound is. Listen.'),
      ],
      sekil: { k: 'nuans', catal: 'decrescendo' },
      cal: [0.5, 0.32, 0.18, 0.08].map((v, i) => ({ n: 'G4', at: i * 0.4, d: 0.32, v })),
    },
  ],
  kontroller: [
    {
      tur: 'secim', soru: m('teori.nuans.s1', 'f işareti ne demektir?', 'What does the marking f mean?'),
      secenekler: [
        m('teori.nuans.a1', 'Yumuşak çal', 'Play softly'),
        m('teori.nuans.a2', 'Güçlü çal', 'Play loudly'),
        m('teori.nuans.a3', 'Hızlı çal', 'Play fast'),
      ],
      cevap: 1, geri: 1,
      neden: m('teori.nuans.n1', 'Doğrusu güçlü çal: f, forte demektir. Yumuşak olan p’dir (piano).',
        'Play loudly: f stands for forte. Soft is p (piano).'),
    },
    {
      tur: 'dinle', soru: m('teori.nuans.s2', 'Dinle: hangi ses daha güçlüydü?', 'Listen: which sound was louder?'),
      cal: [{ n: 'G4', at: 0, d: 0.7, v: 0.55 }, { n: 'G4', at: 1.0, d: 0.7, v: 0.1 }],
      secenekler: [SES[1], SES[2]], cevap: 0, geri: 0,
      neden: m('teori.nuans.n2', 'Doğrusu birinci ses: o forte (f), ikincisi piano (p) çalındı.',
        'The first sound: it was forte (f), the second was piano (p).'),
    },
    {
      tur: 'secim', soru: m('teori.nuans.s3', 'Crescendo ne demektir?', 'What does crescendo mean?'),
      secenekler: [
        m('teori.nuans.c1', 'Gittikçe güçlenerek', 'Gradually getting louder'),
        m('teori.nuans.c2', 'Gittikçe yavaşlayarak', 'Gradually slowing down'),
        m('teori.nuans.c3', 'Hep aynı güçte', 'Staying at the same loudness'),
      ],
      cevap: 0, geri: 2,
      neden: m('teori.nuans.n3', 'Doğrusu gittikçe güçlenerek. Gittikçe yumuşamak ise decrescendo’dur.',
        'Gradually getting louder. Getting gradually softer is decrescendo.'),
    },
    {
      tur: 'dinle', soru: m('teori.nuans.s4', 'Dinle: bu dört ses için hangi işaret yazılır?', 'Listen: which marking fits these four sounds?'),
      cal: [0.5, 0.32, 0.18, 0.08].map((v, i) => ({ n: 'G4', at: i * 0.4, d: 0.32, v })),
      secenekler: [
        m('teori.nuans.d1', 'Crescendo (<)', 'Crescendo (<)'),
        m('teori.nuans.d2', 'Decrescendo (>)', 'Decrescendo (>)'),
        m('teori.nuans.d3', 'Baştan sona f', 'f throughout'),
      ],
      cevap: 1, geri: 3,
      neden: m('teori.nuans.n4', 'Doğrusu decrescendo (>): sesler gittikçe yumuşadı.',
        'Decrescendo (>): the sounds got gradually softer.'),
    },
    {
      tur: 'secim', soru: m('teori.nuans.s5', 'Hangisi en yumuşaktan en güçlüye doğru sıralanmıştır?', 'Which is ordered from softest to loudest?'),
      secenekler: [
        m('teori.nuans.e1', 'p – mf – f', 'p – mf – f'),
        m('teori.nuans.e2', 'f – mf – p', 'f – mf – p'),
        m('teori.nuans.e3', 'mf – p – f', 'mf – p – f'),
      ],
      cevap: 0, geri: 1,
      neden: m('teori.nuans.n5', 'Doğrusu p – mf – f: yumuşak, orta güçlü, güçlü.',
        'p – mf – f: soft, moderately loud, loud.'),
    },
  ],
  tekrar: [
    {
      tur: 'dinle', soru: m('teori.nuans.t1', 'Dinle: hangi ses p (yumuşak) çalındı?', 'Listen: which sound was played p (soft)?'),
      cal: [{ n: 'G4', at: 0, d: 0.7, v: 0.1 }, { n: 'G4', at: 1.0, d: 0.7, v: 0.55 }],
      secenekler: [SES[1], SES[2]], cevap: 0, geri: 0,
      neden: m('teori.nuans.tn1', 'Doğrusu birinci ses: önce yumuşak (p), sonra güçlü (f) çalındı.',
        'The first sound: soft (p) came first, then loud (f).'),
    },
  ],
};

export const TEMEL_KONULAR = [
  porte, anahtar, notalar, degerler, nokta, onaltilik, susku, bag, olcu, aralik, diyez, nuans,
];

export const TEMEL_METINLER = { tr: TR, en: EN };
