// Theory kartlarının şekilleri: hepsi canvas 2D ile ELLE çizilir (müzik fontu yok; anahtarlar, suskular, bayraklar yol olarak).
// Kaynak model: Jazz Striker ui/teach.js FIGS (porte konumları, nota başı eğimi -0.35, sap yönü, ek çizgiler, anahtar çizimi).
// Renkler spec paletinden: zemin krem, çizgi mürekkep, vurgu altın, ikinci vurgu bordo; nota renkleri teori.js NOTA_RENKLERI.
// Nota ADI yalnız etiket istenince yazılır ve o zaman nota rengiyle boyanır (renk adın ipucu olmasın diye soru şekillerinde mürekkep).
import { NOTA_HARFLERI, NOTA_RENKLERI } from '../teori.js';
import { cevir, notaEtiketi } from '../dil.js';

export const KREM = '#F3E9D2';
export const MUREKKEP = '#16130F';
export const ALTIN = '#C9A227';
export const BORDO = '#6B1F2A';
const SOLUK = 'rgba(22,19,15,0.22)';
const ALTIN_ZEMIN = 'rgba(201,162,39,0.30)';
const FONT_BASLIK = '"Limelight", "Poller One", Impact, serif';
const FONT_GOVDE = '"Jazz Schoolbook", "Century Schoolbook", serif';

// ---------------------------------------------------------------- müzik hesabı (saf, test edilir)

const YARIM = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "F#4" → { harf:'F', deg:1, oktav:4 }; "Bb" (oktavsız) → oktav null. Geçersizse null. */
export function notaCoz(n) {
  const e = /^([A-G])(#|b|♯|♭|n)?(-?\d)?$/.exec(String(n ?? '').trim());
  if (!e) return null;
  const deg = e[2] === '#' || e[2] === '♯' ? 1 : e[2] === 'b' || e[2] === '♭' ? -1 : 0;
  return { harf: e[1], deg, oktav: e[3] == null ? null : Number(e[3]), naturel: e[2] === 'n' };
}

const diyatonik = (harf, oktav) => oktav * 7 + NOTA_HARFLERI.indexOf(harf);

/** Portre adımı: 0 = alt çizgi (sol anahtarında Mi4, fa anahtarında Sol2); çift = çizgi, tek = aralık. */
export function adimHesapla(n, anahtar = 'sol') {
  const nota = typeof n === 'string' ? notaCoz(n) : n;
  if (!nota || nota.oktav == null) return null;
  return anahtar === 'fa' ? diyatonik(nota.harf, nota.oktav) - diyatonik('G', 2) : diyatonik(nota.harf, nota.oktav) - diyatonik('E', 4);
}

const notaYaz = ({ harf, deg, oktav }) => `${harf}${deg > 0 ? '#'.repeat(deg) : 'b'.repeat(-deg)}${oktav ?? ''}`;
const yariSes = ({ harf, deg, oktav }) => 12 * oktav + YARIM[harf] + deg;

/** Harfleri sırayla ilerleterek, istenen yarım ses uzaklıklarına göre diyez/bemol ekleyerek nota dizisi yazar. */
function harfAdimlariylaYaz(kok, harfAdimlari, yarimSesler) {
  const k = notaCoz(kok);
  const baslangic = { harf: k.harf, deg: k.deg, oktav: k.oktav ?? 4 };
  const taban = yariSes(baslangic);
  return harfAdimlari.map((adim, i) => {
    const sira = NOTA_HARFLERI.indexOf(baslangic.harf) + adim;
    const harf = NOTA_HARFLERI[sira % 7];
    const oktav = baslangic.oktav + Math.floor(sira / 7);
    const deg = taban + yarimSesler[i] - (12 * oktav + YARIM[harf]);
    return notaYaz({ harf, deg, oktav });
  });
}

export const GAM_KALIPLARI = { 'majör': [2, 2, 1, 2, 2, 2, 1], 'minör': [2, 1, 2, 2, 1, 2, 2] };
const gamTuru = (tur) => (/min/i.test(String(tur ?? '')) ? 'minör' : 'majör');

/** Gamın 8 notası (kökten kökün oktavına), 4. oktavdan: gamNotalari('C') → C4…C5; gamNotalari('A','minör') → A4…A5. */
export function gamNotalari(kok, tur = 'majör') {
  const kalip = GAM_KALIPLARI[gamTuru(tur)];
  const yarimlar = [0];
  for (const a of kalip) yarimlar.push(yarimlar.at(-1) + a);
  return harfAdimlariylaYaz(kok, [0, 1, 2, 3, 4, 5, 6, 7], yarimlar);
}

/** Gamın adım etiketleri: 'T' (tam ton) / 'Y' (yarım ton). Do majör: T T Y T T T Y. */
export const gamAdimlari = (tur = 'majör') => GAM_KALIPLARI[gamTuru(tur)].map((a) => (a === 2 ? 'T' : 'Y'));

const AKOR_TURLERI = {
  '': { yarim: [0, 4, 7], ad: 'maj' },
  m: { yarim: [0, 3, 7], ad: 'm' },
  '°': { yarim: [0, 3, 6], ad: 'dim' },
  dim: { yarim: [0, 3, 6], ad: 'dim' },
  '+': { yarim: [0, 4, 8], ad: 'aug' },
  aug: { yarim: [0, 4, 8], ad: 'aug' },
  7: { yarim: [0, 4, 7, 10], ad: '7' },
  maj7: { yarim: [0, 4, 7, 11], ad: 'maj7' },
  m7: { yarim: [0, 3, 7, 10], ad: 'm7' },
  'ø7': { yarim: [0, 3, 6, 10], ad: 'm7b5' },
  m7b5: { yarim: [0, 3, 6, 10], ad: 'm7b5' },
};

/** "Am" → { kok:'A', tur:'m', ... }; bilinmeyen ad null. */
export function akorCoz(ad) {
  const e = /^([A-G])(#|b)?(.*)$/.exec(String(ad ?? '').trim());
  if (!e || !Object.hasOwn(AKOR_TURLERI, e[3])) return null;
  return { kok: `${e[1]}${e[2] ?? ''}`, ...AKOR_TURLERI[e[3]] };
}

/** Akorun notaları kökten yukarı, 4. oktavdan: akorNotalariYaz('G7') → G4 B4 D5 F5. */
export function akorNotalariYaz(ad, oktav = 4) {
  const akor = akorCoz(ad);
  if (!akor) return [];
  return harfAdimlariylaYaz(`${akor.kok}${oktav}`, akor.yarim.map((_, i) => 2 * i), akor.yarim);
}

// Donanım: majör ton → işaret sayısı (+ diyez, − bemol); minör ton aynı işaretli majörün 3 yarım ses altı.
const TON_SAYISI = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7 };
const MINOR_SAYISI = { A: 0, E: 1, B: 2, 'F#': 3, 'C#': 4, 'G#': 5, D: -1, G: -2, C: -3, F: -4, Bb: -5, Eb: -6 };
const DIYEZ_SIRASI = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const BEMOL_SIRASI = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];
// Sol anahtarında donanım konumları (adım): standart yazım yerleri.
const DIYEZ_ADIM = { F: 8, C: 5, G: 9, D: 6, A: 3, E: 7, B: 4 };
const BEMOL_ADIM = { B: 4, E: 7, A: 3, D: 6, G: 2, C: 5, F: 1 };

/** Tonun donanımı: tonIsaretleri('G') → ['F#']; tonIsaretleri('Dm') → ['Bb']; bilinmeyen ton []. */
export function tonIsaretleri(ad) {
  const s = String(ad ?? '');
  const minor = /m$/.test(s) && !/maj/.test(s);
  const kok = minor ? s.slice(0, -1) : s;
  const sayi = (minor ? MINOR_SAYISI : TON_SAYISI)[kok];
  if (sayi == null) return [];
  return sayi >= 0 ? DIYEZ_SIRASI.slice(0, sayi).map((h) => `${h}#`) : BEMOL_SIRASI.slice(0, -sayi).map((h) => `${h}b`);
}

// ---------------------------------------------------------------- metin yardımcıları

const IS = { 1: '♯', '-1': '♭', 0: '' };
/** Nota adı seçili sistemde, değiştirici işaretiyle: "Fa♯" / "F♯". */
export function notaEtiketiTam(n, ayar) {
  const nota = typeof n === 'string' ? notaCoz(n) : n;
  if (!nota) return String(n);
  return `${notaEtiketi(nota.harf, ayar)}${IS[Math.sign(nota.deg)] ?? ''}`;
}

/** Değer: metin anahtarıysa çevirisi, değilse kendisi (şekil alanlarında hem anahtar hem düz metin olabilir). */
function metin(ayar, deger, degiskenler) {
  if (deger == null) return '';
  const s = String(deger);
  const cevrilen = cevir(ayar.dil, s, degiskenler);
  return cevrilen;
}

const vurusYaz = (v) => ({ 0.25: '¼', 0.5: '½', 1.5: '1½', 0.75: '¾' }[v] ?? String(v));
function vurusMetni(ayar, v) {
  return cevir(ayar.dil, v === 1 ? 'sekil.vurus1' : 'sekil.vurusN', { n: vurusYaz(v) });
}

/** Akorun okunur adı: "Do majör" / "C major"; 7'liler "Sol7". */
export function akorAdiMetni(ad, ayar) {
  const akor = akorCoz(ad);
  if (!akor) return String(ad);
  return cevir(ayar.dil, `sekil.akor.${akor.ad}`, { kok: notaEtiketiTam(akor.kok, ayar) });
}

// ---------------------------------------------------------------- çizim ilkelleri

function yazi(c, s, x, y, { boy = 30, renk = MUREKKEP, hiza = 'center', font = 'govde', kalin = false, maxW, dikey = 'middle', italik = false } = {}) {
  c.save();
  c.font = `${italik ? 'italic ' : ''}${kalin ? 'bold ' : ''}${Math.round(boy)}px ${font === 'baslik' ? FONT_BASLIK : FONT_GOVDE}`;
  c.fillStyle = renk;
  c.textAlign = hiza;
  c.textBaseline = dikey;
  if (maxW) c.fillText(String(s), x, y, maxW); else c.fillText(String(s), x, y);
  c.restore();
}

function cizgi(c, x1, y1, x2, y2, { renk = MUREKKEP, kalin = 2, uc = 'butt' } = {}) {
  c.save();
  c.strokeStyle = renk; c.lineWidth = kalin; c.lineCap = uc;
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  c.restore();
}

function yuvarlakKutu(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/**
 * Beş çizgili porte. Geometri: cy = orta çizgi; y(adim) = cy + 2·ara − adim·ara/2 (adim 0 alt çizgi).
 * @returns {{ y: (adim:number)=>number, ara:number, x0:number, x1:number, cy:number }}
 */
function porte(c, x0, x1, cy, ara, { renk = MUREKKEP } = {}) {
  const kalin = Math.max(2, ara * 0.07);
  for (let i = 0; i < 5; i++) cizgi(c, x0, cy + (2 - i) * ara, x1, cy + (2 - i) * ara, { renk, kalin });
  return { y: (adim) => cy + 2 * ara - (adim * ara) / 2, ara, x0, x1, cy };
}

/** Elle çizilmiş Catmull-Rom eğrisi (anahtar çizimi için). */
function egri(c, noktalar) {
  c.beginPath();
  c.moveTo(noktalar[0][0], noktalar[0][1]);
  for (let i = 0; i < noktalar.length - 1; i++) {
    const p0 = noktalar[Math.max(0, i - 1)], p1 = noktalar[i], p2 = noktalar[i + 1], p3 = noktalar[Math.min(noktalar.length - 1, i + 2)];
    c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  c.stroke();
}

/**
 * Anahtar (font yok, elle). Sol anahtarı: sarmalın merkezi 2. çizgide (Sol4); fa anahtarı: baş noktası ve iki nokta 4. çizgide (Fa3).
 * x = anahtarın ortası. g: porte geometrisi.
 */
function anahtarCiz(c, tur, x, g, renk = MUREKKEP) {
  const a = g.ara;
  c.save();
  c.strokeStyle = renk; c.fillStyle = renk; c.lineCap = 'round'; c.lineJoin = 'round';
  if (tur === 'fa') {
    const fy = g.y(6); // 4. çizgi = Fa3
    c.beginPath(); c.arc(x - 0.38 * a, fy, 0.3 * a, 0, Math.PI * 2); c.fill();
    c.lineWidth = 0.2 * a;
    egri(c, [[x - 0.62 * a, fy - 0.1 * a], [x - 0.4 * a, fy - 0.62 * a], [x + 0.2 * a, fy - 0.85 * a], [x + 0.75 * a, fy - 0.35 * a],
      [x + 0.72 * a, fy + 0.55 * a], [x + 0.2 * a, fy + 1.45 * a], [x - 0.65 * a, fy + 2.2 * a]]);
    c.beginPath(); c.arc(x + 1.15 * a, fy - 0.5 * a, 0.14 * a, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(x + 1.15 * a, fy + 0.5 * a, 0.14 * a, 0, Math.PI * 2); c.fill();
  } else {
    const gy = g.y(2); // 2. çizgi = Sol4
    const p = (dx, dy) => [x + dx * a, gy + dy * a];
    c.lineWidth = 0.17 * a;
    // sarmal (Sol çizgisini sarar) → yukarı kıvrım → aşağı inen gövde → alt kanca
    egri(c, [p(0.12, 0.15), p(0.42, -0.08), p(0.3, -0.5), p(-0.2, -0.55), p(-0.72, -0.05), p(-0.6, 0.78), p(0.05, 1.12), p(0.78, 0.82),
      p(0.95, 0.05), p(0.45, -0.85), p(-0.25, -1.75), p(-0.42, -2.75), p(-0.05, -3.85), p(0.38, -3.55), p(0.32, -2.7), p(0.02, -1.6),
      p(0.1, 0.0), p(0.22, 1.6), p(0.12, 2.25), p(-0.28, 2.5), p(-0.55, 2.22)]);
    c.beginPath(); c.arc(x - 0.4 * a, gy + 2.1 * a, 0.22 * a, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

/** Değiştirici işaret (diyez/bemol/natürel), merkez (x,y), boy s. */
function isaretCiz(c, tur, x, y, s, renk = MUREKKEP) {
  c.save();
  c.strokeStyle = renk; c.fillStyle = renk; c.lineCap = 'butt';
  const ince = Math.max(2, s * 0.08), kalin = Math.max(3, s * 0.2);
  if (tur === 'bemol') {
    c.lineWidth = ince * 1.2;
    c.beginPath(); c.moveTo(x - s * 0.22, y - s * 1.15); c.lineTo(x - s * 0.22, y + s * 0.42); c.stroke();
    c.lineWidth = ince * 1.6;
    c.beginPath(); c.moveTo(x - s * 0.22, y - s * 0.05);
    c.bezierCurveTo(x + s * 0.45, y - s * 0.45, x + s * 0.55, y + s * 0.05, x - s * 0.22, y + s * 0.42); c.stroke();
  } else if (tur === 'naturel') {
    c.lineWidth = ince;
    c.beginPath(); c.moveTo(x - s * 0.25, y - s * 0.9); c.lineTo(x - s * 0.25, y + s * 0.42); c.stroke();
    c.beginPath(); c.moveTo(x + s * 0.25, y - s * 0.42); c.lineTo(x + s * 0.25, y + s * 0.9); c.stroke();
    c.lineWidth = kalin * 0.8;
    c.beginPath(); c.moveTo(x - s * 0.25, y - s * 0.22); c.lineTo(x + s * 0.25, y - s * 0.38); c.stroke();
    c.beginPath(); c.moveTo(x - s * 0.25, y + s * 0.38); c.lineTo(x + s * 0.25, y + s * 0.22); c.stroke();
  } else {
    c.lineWidth = ince;
    for (const dx of [-0.18, 0.18]) { c.beginPath(); c.moveTo(x + s * dx, y - s * 0.95 + dx * s * 0.3); c.lineTo(x + s * dx, y + s * 0.95 + dx * s * 0.3); c.stroke(); }
    c.lineWidth = kalin * 0.8;
    for (const dy of [-0.3, 0.3]) { c.beginPath(); c.moveTo(x - s * 0.42, y + s * dy + s * 0.12); c.lineTo(x + s * 0.42, y + s * dy - s * 0.12); c.stroke(); }
  }
  c.restore();
}

/** Nota başı: dolu (dörtlük ve kısası) ya da boş (ikilik, birlik). Eğim −0.35 (Jazz Striker). */
function basCiz(c, x, y, a, { acik = false, renk = MUREKKEP, birlik = false } = {}) {
  const rx = a * (birlik ? 0.72 : 0.62), ry = a * 0.46;
  c.save();
  c.fillStyle = renk;
  c.beginPath(); c.ellipse(x, y, rx, ry, birlik ? 0 : -0.35, 0, Math.PI * 2); c.fill();
  if (acik) {
    // Boş baş: iç oyuk, kenarlar kalın (el yazısı nota gibi)
    c.fillStyle = KREM;
    c.beginPath();
    if (birlik) c.ellipse(x, y, rx * 0.42, ry * 0.62, 0.9, 0, Math.PI * 2);
    else c.ellipse(x, y, rx * 0.72, ry * 0.42, -0.55, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
  return rx;
}

/** Ek çizgiler: portrenin altında/üstünde, notaya kadar her çift adımda kısa çizgi. */
function ekCizgiler(c, g, x, adim, renk = MUREKKEP) {
  const yar = g.ara * 0.95;
  const kalin = Math.max(2, g.ara * 0.07);
  for (let e = -2; e >= adim; e -= 2) cizgi(c, x - yar, g.y(e), x + yar, g.y(e), { renk, kalin });
  for (let e = 10; e <= adim; e += 2) cizgi(c, x - yar, g.y(e), x + yar, g.y(e), { renk, kalin });
}

const DEGERLER = {
  birlik: { vurus: 4, acik: true, sap: false, bayrak: 0 },
  ikilik: { vurus: 2, acik: true, sap: true, bayrak: 0 },
  dortluk: { vurus: 1, acik: false, sap: true, bayrak: 0 },
  sekizlik: { vurus: 0.5, acik: false, sap: true, bayrak: 1 },
  onaltilik: { vurus: 0.25, acik: false, sap: true, bayrak: 2 },
};
/** 'dörtlük', 'dortlukSusku', 'susku-dortluk' → 'dortluk'. */
export function degerKimligi(id) {
  const s = String(id ?? '').toLowerCase().replace(/ö/g, 'o').replace(/ı/g, 'i').replace(/ü/g, 'u').replace(/[-_ ]/g, '').replace('susku', '').replace('noktali', '');
  return Object.hasOwn(DEGERLER, s) ? s : null;
}

/**
 * Tek nota (değer) çizer: baş + sap + bayrak (+ nokta). sapYukari: null → adıma göre.
 * Sap uzunluğu 3.4 ara; bayraklar sap ucundan.
 */
function notaCiz(c, x, y, a, { deger = 'dortluk', renk = MUREKKEP, sapYukari = true, nokta = false, noktaCizgide = false, bayraksiz = false } = {}) {
  const d = DEGERLER[deger] ?? DEGERLER.dortluk;
  const rx = basCiz(c, x, y, a, { acik: d.acik, renk, birlik: deger === 'birlik' });
  let uc = null;
  if (d.sap) {
    const sx = sapYukari ? x + rx * 0.93 : x - rx * 0.93;
    const uy = sapYukari ? y - 3.4 * a : y + 3.4 * a;
    cizgi(c, sx, y + (sapYukari ? -0.1 : 0.1) * a, sx, uy, { renk, kalin: Math.max(2.5, a * 0.1) });
    uc = [sx, uy];
    if (!bayraksiz) {
      for (let b = 0; b < d.bayrak; b++) {
        const yon = sapYukari ? 1 : -1;
        const by = uy + yon * b * 0.85 * a;
        c.save();
        c.fillStyle = renk;
        c.beginPath();
        c.moveTo(sx, by);
        c.bezierCurveTo(sx + 0.1 * a, by + yon * 0.9 * a, sx + 1.15 * a, by + yon * 1.15 * a, sx + 0.8 * a, by + yon * 2.3 * a);
        c.bezierCurveTo(sx + 0.95 * a, by + yon * 1.45 * a, sx + 0.25 * a, by + yon * 1.25 * a, sx, by + yon * 0.85 * a);
        c.closePath(); c.fill();
        c.restore();
      }
    }
  }
  if (nokta) {
    c.save(); c.fillStyle = renk;
    c.beginPath(); c.arc(x + rx + 0.45 * a, y - (noktaCizgide ? 0.5 * a : 0), 0.16 * a, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  return { rx, uc };
}

/** Kiriş: iki sap ucunu kalın çizgiyle bağlar (sekizlik grupları). */
function kirisCiz(c, x1, y1, x2, y2, a, renk = MUREKKEP, kat = 1) {
  c.save(); c.fillStyle = renk;
  for (let k = 0; k < kat; k++) {
    const dy = k * 0.75 * a;
    c.beginPath();
    c.moveTo(x1, y1 + dy); c.lineTo(x2, y2 + dy); c.lineTo(x2, y2 + dy + 0.45 * a); c.lineTo(x1, y1 + dy + 0.45 * a);
    c.closePath(); c.fill();
  }
  c.restore();
}

/** Susku: g porte geometrisi; x orta. */
function suskuCiz(c, deger, x, g, renk = MUREKKEP) {
  const a = g.ara;
  c.save(); c.fillStyle = renk; c.strokeStyle = renk; c.lineCap = 'round'; c.lineJoin = 'round';
  if (deger === 'birlik') {
    c.fillRect(x - 0.6 * a, g.y(6), 1.2 * a, 0.5 * a); // 4. çizgiden aşağı sarkar
    cizgi(c, x - 0.95 * a, g.y(6), x + 0.95 * a, g.y(6), { renk, kalin: Math.max(2, a * 0.07) });
  } else if (deger === 'ikilik') {
    c.fillRect(x - 0.6 * a, g.y(4) - 0.5 * a, 1.2 * a, 0.5 * a); // orta çizginin üstüne oturur
    cizgi(c, x - 0.95 * a, g.y(4), x + 0.95 * a, g.y(4), { renk, kalin: Math.max(2, a * 0.07) });
  } else if (deger === 'dortluk') {
    const cy = g.cy;
    c.lineWidth = 0.16 * a;
    c.beginPath();
    c.moveTo(x - 0.25 * a, cy - 1.5 * a);
    c.lineTo(x + 0.35 * a, cy - 0.75 * a);
    c.lineTo(x - 0.15 * a, cy - 0.15 * a);
    c.lineTo(x + 0.35 * a, cy + 0.5 * a);
    c.stroke();
    c.lineWidth = 0.34 * a;
    c.beginPath(); c.moveTo(x + 0.25 * a, cy - 0.85 * a); c.lineTo(x - 0.05 * a, cy - 0.35 * a); c.stroke();
    c.lineWidth = 0.16 * a;
    c.beginPath(); c.moveTo(x + 0.35 * a, cy + 0.5 * a);
    c.bezierCurveTo(x - 0.35 * a, cy + 0.2 * a, x - 0.45 * a, cy + 0.9 * a, x + 0.05 * a, cy + 1.3 * a); c.stroke();
  } else {
    const kat = deger === 'onaltilik' ? 2 : 1;
    const ust = g.y(5) , alt = g.y(kat === 2 ? 0 : 1.5);
    c.lineWidth = 0.13 * a;
    c.beginPath(); c.moveTo(x + 0.45 * a, ust - 0.1 * a); c.lineTo(x - 0.05 * a - (kat - 1) * 0.25 * a, alt); c.stroke();
    for (let k = 0; k < kat; k++) {
      const by = ust + k * a;
      const bx = x + 0.45 * a - k * 0.25 * a;
      c.beginPath(); c.arc(bx - 0.65 * a, by + 0.05 * a, 0.22 * a, 0, Math.PI * 2); c.fill();
      c.lineWidth = 0.12 * a;
      c.beginPath(); c.moveTo(bx - 0.7 * a, by + 0.25 * a); c.quadraticCurveTo(bx - 0.25 * a, by + 0.35 * a, bx, by - 0.05 * a); c.stroke();
    }
  }
  c.restore();
}

/**
 * Portrede tek nota: ek çizgi, değiştirici, baş/sap ve isteğe bağlı etiket (portre altında, Jazz Striker kuralı: etiket çizgilerin üstüne yazılmaz).
 * Etiket varsa baş nota renginde; yoksa mürekkep.
 */
function portreNotasi(c, g, x, n, ayar, { anahtar = 'sol', etiket = null, deger = 'dortluk', renk = null, sapYok = false, etiketY = null, ekRenk = MUREKKEP, soluk = false } = {}) {
  const nota = typeof n === 'string' ? notaCoz(n) : n;
  if (!nota || nota.oktav == null) return null;
  const adim = adimHesapla(nota, anahtar);
  const y = g.y(adim);
  const boya = renk ?? (etiket ? NOTA_RENKLERI[nota.harf] : MUREKKEP);
  ekCizgiler(c, g, x, adim, ekRenk);
  if (nota.deg || nota.naturel) isaretCiz(c, nota.naturel ? 'naturel' : nota.deg > 0 ? 'diyez' : 'bemol', x - 1.45 * g.ara, y, g.ara * 0.95, soluk ? SOLUK : MUREKKEP);
  const orta = anahtar === 'fa' ? 4 : 4; // orta çizgi her iki anahtarda da adım 4
  if (sapYok) basCiz(c, x, y, g.ara, { renk: soluk ? SOLUK : boya });
  else notaCiz(c, x, y, g.ara, { deger, renk: soluk ? SOLUK : boya, sapYukari: adim < orta });
  // Renkli başa ince mürekkep kontur: sarı (Mi) krem üstünde de görünsün.
  if (etiket && !soluk) {
    c.save(); c.strokeStyle = MUREKKEP; c.lineWidth = 1.5;
    c.beginPath(); c.ellipse(x, y, g.ara * 0.62, g.ara * 0.46, -0.35, 0, Math.PI * 2); c.stroke(); c.restore();
  }
  if (etiket) {
    yazi(c, etiket, x, etiketY ?? g.y(-5), { boy: g.ara * 0.9, font: 'baslik', renk: BORDO });
  }
  return { x, y, adim };
}

// ---------------------------------------------------------------- şekiller

/** Ortak yerleşim: porte genişliği ve ara (çizgi aralığı) tuval boyutundan. */
function yerlesim(W, H, { ustBosluk = 2.6, altBosluk = 3.2 } = {}) {
  const ara = Math.min(H / (4 + ustBosluk + altBosluk), W / 18);
  const cy = (ustBosluk + 2) * ara + (H - (4 + ustBosluk + altBosluk) * ara) / 2;
  return { ara, cy, x0: W * 0.04, x1: W * 0.96 };
}

/** Karışıklığı gösteren ikili şekil: solda bağ (aynı nota), sağda legato (farklı notalar). */
function bagVeLegato(c, s, ayar, W, H) {
  const { ara, cy } = yerlesim(W / 2, H, { ustBosluk: 2.4, altBosluk: 3.4 });
  [['bag', 'A4', 'A4', ALTIN], ['legato', 'A4', 'C5', BORDO]].forEach(([tur, n1, n2, renk], i) => {
    const x0 = (W / 2) * i + W * 0.04, x1 = (W / 2) * (i + 1) - W * 0.04;
    const g = porte(c, x0, x1, cy, ara);
    const xa = x0 + (x1 - x0) * 0.3, xb = x0 + (x1 - x0) * 0.72;
    portreNotasi(c, g, xa, n1, ayar, { sapYok: true });
    portreNotasi(c, g, xb, n2, ayar, { sapYok: true });
    const y = g.y(adimHesapla(n1)) + 0.8 * ara;
    const y2 = g.y(adimHesapla(n2)) + 0.8 * ara;
    c.save(); c.strokeStyle = renk; c.lineWidth = ara * 0.18; c.lineCap = 'round';
    c.beginPath(); c.moveTo(xa + 0.2 * ara, y); c.bezierCurveTo(xa + ara, y + 1.6 * ara, xb - ara, y2 + 1.6 * ara, xb - 0.2 * ara, y2); c.stroke(); c.restore();
    if (!s.etiketsiz) yazi(c, cevir(ayar.dil, `sekil.${tur}Ad`), (x0 + x1) / 2, g.y(-5.6), { boy: ara * 0.85, font: 'baslik', renk: BORDO, maxW: x1 - x0 });
  });
  cizgi(c, W / 2, H * 0.1, W / 2, H * 0.9, { renk: SOLUK, kalin: 2 });
}

const SEKILLER = {
  /** 5 çizgi; çizgi/aralık numaraları; notalar (etiketli ise renkli + adı altta). */
  porte(c, s, ayar, W, H) {
    const notalar = (s.notalar ?? []).map((o) => (typeof o === 'string' ? { n: o } : o)).filter(Boolean);
    const numara = s.say || s.araliklar;
    const { ara, cy } = yerlesim(W, H, { ustBosluk: 2.2, altBosluk: 3.6 });
    const anahtar = s.anahtar === 'fa' ? 'fa' : s.anahtar === 'sol' ? 'sol' : notalar.length && s.anahtar !== false ? 'sol' : null;
    const x0 = W * (numara ? 0.2 : 0.06), x1 = W * (numara ? 0.8 : 0.94);
    const g = porte(c, x0, x1, cy, ara);
    if (anahtar) anahtarCiz(c, anahtar, x0 + 1.3 * ara, g);
    if (s.say) {
      for (let i = 0; i < 5; i++) yazi(c, i + 1, x0 - 0.8 * ara, g.y(2 * i), { boy: ara * 0.95, font: 'baslik', renk: BORDO });
      yazi(c, cevir(ayar.dil, 'sekil.cizgiler'), x0 - 1.8 * ara, cy, { boy: ara * 0.75, hiza: 'right', renk: BORDO, maxW: x0 - 2 * ara });
    }
    if (s.araliklar) {
      for (let i = 0; i < 4; i++) {
        c.save(); c.fillStyle = ALTIN_ZEMIN; c.fillRect(x0 + (anahtar ? 3 * ara : 0), g.y(2 * i + 2), x1 - x0 - (anahtar ? 3 * ara : 0), ara); c.restore();
        yazi(c, i + 1, x1 + 0.8 * ara, g.y(2 * i + 1), { boy: ara * 0.95, font: 'baslik', renk: '#7a5f10' });
      }
      yazi(c, cevir(ayar.dil, 'sekil.araliklar'), x1 + 1.8 * ara, cy, { boy: ara * 0.75, hiza: 'left', renk: '#7a5f10', maxW: W - x1 - 2 * ara });
    }
    if (s.ekCizgi && !notalar.length) notalar.push({ n: 'C4', etiket: true });
    const bas = x0 + (anahtar ? 4.2 * ara : 1.5 * ara);
    const son = x1 - 1.5 * ara;
    // Üst üste (akor) yalnız notalar 3'lü ve daha geniş aralıklarla dizilmişse; komşu notalar (2'li) ya da 4+ nota yan yana yazılır.
    const adimlar = notalar.map((o) => adimHesapla(o.n, anahtar ?? 'sol')).sort((a, b) => a - b);
    const akorGibi = notalar.length > 1 && notalar.length <= 4 && adimlar.every((a, i) => i === 0 || a - adimlar[i - 1] >= 2);
    const yanYana = s.yanYana === false ? false : Boolean(s.yanYana) || !akorGibi;
    notalar.forEach((o, i) => {
      // yan yana: aralık en çok 6 çizgi arası, grup ortalanır (iki nota portrenin iki ucuna savrulmasın)
      const adimX = notalar.length > 1 ? Math.min((son - bas) / (notalar.length - 1), 6 * ara) : 0;
      const x = yanYana && notalar.length > 1 ? (bas + son) / 2 + adimX * (i - (notalar.length - 1) / 2) : (bas + son) / 2;
      const etiket = o.etiket === true ? notaEtiketiTam(o.n, ayar) : typeof o.etiket === 'string' ? metin(ayar, o.etiket) : null;
      // Üst üste notalar: 2'li aralıkta komşu baş sağa kayar
      const kay = !yanYana && i > 0 && Math.abs(adimHesapla(o.n, anahtar ?? 'sol') - adimHesapla(notalar[i - 1].n, anahtar ?? 'sol')) === 1 ? 1.25 * ara : 0;
      portreNotasi(c, g, x + kay, o.n, ayar, {
        anahtar: anahtar ?? 'sol', etiket: yanYana ? etiket : null, deger: o.deger ? degerKimligi(o.deger) ?? 'dortluk' : 'dortluk',
        sapYok: !yanYana && notalar.length > 1, ekRenk: s.ekCizgi ? ALTIN : MUREKKEP,
      });
      if (s.ekCizgi) {
        const adim = adimHesapla(o.n, anahtar ?? 'sol');
        if (adim <= -2 || adim >= 10) {
          // vurgulanan ek çizgi: altın ve kalın
          for (let e = -2; e >= adim; e -= 2) cizgi(c, x + kay - 1.2 * ara, g.y(e), x + kay + 1.2 * ara, g.y(e), { renk: ALTIN, kalin: ara * 0.16 });
          for (let e = 10; e <= adim; e += 2) cizgi(c, x + kay - 1.2 * ara, g.y(e), x + kay + 1.2 * ara, g.y(e), { renk: ALTIN, kalin: ara * 0.16 });
          portreNotasi(c, g, x + kay, o.n, ayar, { anahtar: anahtar ?? 'sol', etiket: null, sapYok: true, renk: etiket ? NOTA_RENKLERI[notaCoz(o.n).harf] : MUREKKEP, ekRenk: ALTIN });
        }
      }
    });
    // Üst üste notaların adları tek satırda, alttan yukarı
    if (!yanYana && notalar.some((o) => o.etiket)) {
      const adlar = notalar.map((o) => (o.etiket === true ? notaEtiketiTam(o.n, ayar) : typeof o.etiket === 'string' ? metin(ayar, o.etiket) : '?'));
      yazi(c, adlar.join(' – '), (bas + son) / 2, g.y(-5), { boy: ara * 0.9, font: 'baslik', renk: BORDO });
    }
  },

  /** Anahtar ve işaret ettiği çizgi (altın). */
  anahtar(c, s, ayar, W, H) {
    const tur = s.tur === 'fa' ? 'fa' : 'sol';
    const { ara, cy } = yerlesim(W, H, { ustBosluk: 2.6, altBosluk: 3 });
    const x0 = W * 0.12, x1 = W * 0.88;
    const g = porte(c, x0, x1, cy, ara);
    const adim = tur === 'fa' ? 6 : 2;
    if (s.isaretCizgi !== false) cizgi(c, x0, g.y(adim), x1, g.y(adim), { renk: ALTIN, kalin: ara * 0.22 });
    anahtarCiz(c, tur, x0 + 1.6 * ara, g, MUREKKEP);
    const n = tur === 'fa' ? 'F3' : 'G4';
    const x = x0 + (x1 - x0) * 0.55;
    portreNotasi(c, g, x, n, ayar, { anahtar: tur, etiket: null, renk: NOTA_RENKLERI[n[0]] });
    if (s.isaretCizgi !== false) {
      const sira = tur === 'fa' ? 4 : 2;
      yazi(c, cevir(ayar.dil, 'sekil.anahtarCizgi', { ad: notaEtiketi(n[0], ayar), sira }), x + 2.2 * ara, g.y(adim) - 0.75 * ara,
        { boy: ara * 0.8, hiza: 'left', renk: BORDO, font: 'baslik', maxW: x1 - x - 2.4 * ara });
    }
    yazi(c, cevir(ayar.dil, tur === 'fa' ? 'sekil.faAnahtari' : 'sekil.solAnahtari'), W / 2, g.y(-5.5), { boy: ara * 0.95, font: 'baslik', renk: BORDO });
  },

  /** 7 notanın porte yerleri, adlarıyla (sol: Do4–Si4, fa: Do3–Si3). */
  harita(c, s, ayar, W, H) {
    const tur = (s.anahtar ?? s.tur) === 'fa' ? 'fa' : 'sol';
    const { ara, cy } = yerlesim(W, H, { ustBosluk: 2.4, altBosluk: 3.6 });
    const g = porte(c, W * 0.04, W * 0.96, cy, ara);
    anahtarCiz(c, tur, W * 0.04 + 1.4 * ara, g);
    const oktav = tur === 'fa' ? 3 : 4;
    const bas = W * 0.04 + 4.6 * ara, son = W * 0.96 - 1.4 * ara;
    NOTA_HARFLERI.forEach((h, i) => {
      const x = bas + ((son - bas) * i) / 6;
      portreNotasi(c, g, x, `${h}${oktav}`, ayar, { anahtar: tur, etiket: notaEtiketi(h, ayar), etiketY: g.y(-5.4) });
    });
  },

  /** Nota değerleri yan yana + kaç vuruş. */
  degerler(c, s, ayar, W, H) {
    const idler = (s.idler ?? ['birlik', 'ikilik', 'dortluk']).map(degerKimligi).filter(Boolean);
    const a = Math.min(H / 9, W / (idler.length * 4.2));
    const adim = W / idler.length;
    const y = H * 0.5;
    cizgi(c, W * 0.03, y, W * 0.97, y, { renk: SOLUK, kalin: 2 });
    idler.forEach((id, i) => {
      const x = adim * (i + 0.5);
      notaCiz(c, x - 0.3 * a, y, a, { deger: id });
      if (s.etiketsiz) return;
      yazi(c, cevir(ayar.dil, `sekil.deger.${id}`), x, y + 1.7 * a, { boy: Math.max(a * 0.8, H * 0.075), font: 'baslik', renk: BORDO, maxW: adim - 8 });
      yazi(c, vurusMetni(ayar, DEGERLER[id].vurus), x, y + 2.9 * a, { boy: Math.max(a * 0.75, H * 0.07), maxW: adim - 8 });
    });
  },

  /** 1 birlik = 2 ikilik = 4 dörtlük = 8 sekizlik (derin: + 16 onaltılık). */
  bolunme(c, s, ayar, W, H) {
    const satirlar = [['birlik', 1], ['ikilik', 2], ['dortluk', 4], ['sekizlik', 8]];
    if (s.derin) satirlar.push(['onaltilik', 16]);
    const sh = H / (satirlar.length + 0.2);
    const sol = W * 0.2, sag = W * 0.92, gen = sag - sol;
    satirlar.forEach(([id, n], r) => {
      const y = sh * (r + 0.6);
      yazi(c, cevir(ayar.dil, `sekil.deger.${id}`), sol - 16, y, { boy: Math.min(sh * 0.42, 34), hiza: 'right', font: 'baslik', renk: BORDO, maxW: sol - 24 });
      yazi(c, `×${n}`, sag + 12, y, { boy: Math.min(sh * 0.4, 32), hiza: 'left' });
      const kw = gen / n;
      for (let i = 0; i < n; i++) {
        c.save(); c.fillStyle = i % 2 ? 'rgba(201,162,39,0.25)' : 'rgba(201,162,39,0.45)';
        yuvarlakKutu(c, sol + i * kw + 2, y - sh * 0.42, kw - 4, sh * 0.84, 6); c.fill(); c.restore();
        const a = Math.min(sh / 5.2, kw / 2.2);
        if (n <= 8) notaCiz(c, sol + (i + 0.5) * kw - 0.25 * a, y + 1.2 * a, a, { deger: id });
      }
    });
  },

  /** Noktalı nota = değer + yarısı. */
  nokta(c, s, ayar, W, H) {
    const id = degerKimligi(s.id) ?? 'ikilik';
    const yarisi = { birlik: 'ikilik', ikilik: 'dortluk', dortluk: 'sekizlik', sekizlik: 'onaltilik' }[id] ?? 'dortluk';
    const a = Math.min(H / 8.5, W / 22);
    const y = H * 0.55;
    const xs = [W * 0.18, W * 0.38, W * 0.55, W * 0.72, W * 0.87];
    notaCiz(c, xs[0], y, a, { deger: id, nokta: true, renk: BORDO });
    yazi(c, '=', xs[1], y - a * 0.2, { boy: a * 1.8, font: 'baslik' });
    notaCiz(c, xs[2], y, a, { deger: id });
    yazi(c, '+', xs[3], y - a * 0.2, { boy: a * 1.8, font: 'baslik' });
    notaCiz(c, xs[4], y, a, { deger: yarisi });
    const v = DEGERLER[id].vurus;
    const boy = Math.max(a * 0.8, H * 0.075);
    yazi(c, vurusYaz(v * 1.5), xs[0], y + 2 * a, { boy: boy * 1.2, font: 'baslik', renk: BORDO });
    yazi(c, vurusYaz(v), xs[2], y + 2 * a, { boy: boy * 1.2, font: 'baslik' });
    yazi(c, vurusYaz(v / 2), xs[4], y + 2 * a, { boy: boy * 1.2, font: 'baslik' });
    yazi(c, cevir(ayar.dil, 'sekil.noktali', { ad: cevir(ayar.dil, `sekil.deger.${id}`) }), xs[0], H * 0.1, { boy, font: 'baslik', renk: BORDO, maxW: W * 0.34 });
    yazi(c, vurusMetni(ayar, v * 1.5), W * 0.55, H * 0.1, { boy, maxW: W * 0.5 });
  },

  /** Suskular + kaç vuruş susulur. */
  susku(c, s, ayar, W, H) {
    const idler = (s.idler ?? ['dortluk', 'ikilik', 'birlik']).map(degerKimligi).filter(Boolean);
    const { ara, cy } = yerlesim(W, H, { ustBosluk: 1.4, altBosluk: 4.2 });
    const g = porte(c, W * 0.03, W * 0.97, cy, ara, { renk: 'rgba(22,19,15,0.55)' });
    const adim = W / idler.length;
    idler.forEach((id, i) => {
      const x = adim * (i + 0.5);
      suskuCiz(c, id, x, g);
      if (s.etiketsiz) return;
      yazi(c, cevir(ayar.dil, 'sekil.susku', { ad: cevir(ayar.dil, `sekil.deger.${id}`) }), x, g.y(-3.8), { boy: ara * 0.85, font: 'baslik', renk: BORDO, maxW: adim - 8 });
      yazi(c, vurusMetni(ayar, DEGERLER[id].vurus), x, g.y(-6), { boy: ara * 0.8, maxW: adim - 8 });
    });
  },

  /** Bağ: aynı yükseklikte iki baş, tek yay; isteğe bağlı ölçü çizgisi arada. */
  bag(c, s, ayar, W, H) {
    if (s.legato) return bagVeLegato(c, s, ayar, W, H);
    const { ara, cy } = yerlesim(W, H, { ustBosluk: 2.4, altBosluk: 3.4 });
    const g = porte(c, W * 0.06, W * 0.94, cy, ara);
    anahtarCiz(c, 'sol', W * 0.06 + 1.3 * ara, g);
    const x1 = W * 0.36, x2 = W * 0.66;
    if (s.olcuCizgisi) cizgi(c, (x1 + x2) / 2, g.y(8), (x1 + x2) / 2, g.y(0), { kalin: Math.max(3, ara * 0.1) });
    cizgi(c, W * 0.94, g.y(8), W * 0.94, g.y(0), { kalin: Math.max(3, ara * 0.1) });
    portreNotasi(c, g, x1, 'A4', ayar);
    portreNotasi(c, g, x2, 'A4', ayar);
    const y = g.y(3) + 0.8 * ara;
    c.save(); c.strokeStyle = ALTIN; c.lineWidth = ara * 0.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x1 + 0.2 * ara, y); c.quadraticCurveTo((x1 + x2) / 2, y + 1.6 * ara, x2 - 0.2 * ara, y); c.stroke(); c.restore();
    if (!s.etiketsiz) {
      yazi(c, cevir(ayar.dil, 'sekil.bagToplam'), (x1 + x2) / 2, g.y(-5.6), { boy: ara * 0.95, font: 'baslik', renk: BORDO });
    }
  },

  /** Ölçü: donanım rakamları, bir ölçü nota ve altında sayma; ilk vuruş güçlü. */
  olcu(c, s, ayar, W, H) {
    const ust = Number(s.ust) || 4, alt = Number(s.alt) || 4;
    const { ara, cy } = yerlesim(W, H, { ustBosluk: 2, altBosluk: 4 });
    const x0 = W * 0.04, x1 = W * 0.96;
    const g = porte(c, x0, x1, cy, ara);
    anahtarCiz(c, 'sol', x0 + 1.3 * ara, g);
    yazi(c, ust, x0 + 3.6 * ara, g.y(6), { boy: ara * 2.2, font: 'baslik', kalin: true });
    yazi(c, alt, x0 + 3.6 * ara, g.y(2), { boy: ara * 2.2, font: 'baslik', kalin: true });
    cizgi(c, x1 - 0.3 * ara, g.y(8), x1 - 0.3 * ara, g.y(0), { kalin: ara * 0.3 });
    cizgi(c, x1 - 0.9 * ara, g.y(8), x1 - 0.9 * ara, g.y(0), { kalin: Math.max(2, ara * 0.08) });
    const deger = alt === 8 ? 'sekizlik' : alt === 2 ? 'ikilik' : 'dortluk';
    const bas = x0 + 5.6 * ara, son = x1 - 2 * ara;
    const adim = (son - bas) / ust;
    const kiris = alt === 8;
    const ucler = [];
    for (let i = 0; i < ust; i++) {
      const x = bas + adim * (i + 0.4);
      const renk = i === 0 ? BORDO : MUREKKEP;
      const { uc } = notaCiz(c, x, g.y(3), ara, { deger, renk, sapYukari: true, bayraksiz: kiris });
      ucler.push(uc);
      yazi(c, i + 1, x, g.y(-3.6), { boy: ara * (i === 0 ? 1.25 : 1), font: 'baslik', renk });
    }
    if (kiris) {
      const grup = ust % 3 === 0 ? 3 : 2;
      for (let i = 0; i + grup - 1 < ust; i += grup) kirisCiz(c, ucler[i][0], ucler[i][1], ucler[i + grup - 1][0], ucler[i + grup - 1][1], ara);
    }
    if (!s.etiketsiz) yazi(c, cevir(ayar.dil, 'sekil.guclu'), bas + adim * 0.4, g.y(-6), { boy: ara * 0.75, renk: BORDO, maxW: adim * 2 });
  },

  /** İki nota, aradaki basamaklar sayılır; köşeli ayraç ve adı. */
  aralik(c, s, ayar, W, H) {
    const den = notaCoz(s.den ?? 'C4'), ye = notaCoz(s.ye ?? 'E4');
    const { ara, cy } = yerlesim(W, H, { ustBosluk: 2.4, altBosluk: 3.8 });
    const x0 = W * 0.04, x1 = W * 0.8;
    const g = porte(c, x0, x1, cy, ara);
    anahtarCiz(c, 'sol', x0 + 1.3 * ara, g);
    const a1 = adimHesapla(den), a2 = adimHesapla(ye);
    const yon = a2 >= a1 ? 1 : -1;
    const sayi = Math.abs(a2 - a1) + 1;
    const bas = x0 + 4.6 * ara, son = x1 - 1.6 * ara;
    for (let k = 0; k < sayi; k++) {
      const x = sayi > 1 ? bas + ((son - bas) * k) / (sayi - 1) : bas;
      const uc = k === 0 || k === sayi - 1;
      const sira = NOTA_HARFLERI.indexOf(den.harf) + yon * k;
      const harf = NOTA_HARFLERI[((sira % 7) + 7) % 7];
      const oktav = den.oktav + Math.floor(sira / 7);
      const n = uc ? (k === 0 ? den : ye) : { harf, deg: 0, oktav };
      portreNotasi(c, g, x, n, ayar, { etiket: uc ? notaEtiketiTam(n, ayar) : null, soluk: !uc, sapYok: true, etiketY: g.y(-5.8) });
      yazi(c, k + 1, x, g.y(-3.3), { boy: ara * 0.8, font: 'baslik', renk: uc ? BORDO : 'rgba(22,19,15,0.55)' });
    }
    // köşeli ayraç: ölçüm, ölçüm gibi çizilir
    const bx = x1 + 0.8 * ara, y1 = g.y(a1), y2 = g.y(a2);
    c.save(); c.strokeStyle = ALTIN; c.lineWidth = ara * 0.14;
    c.beginPath(); c.moveTo(bx - 0.5 * ara, y1); c.lineTo(bx, y1); c.lineTo(bx, y2); c.lineTo(bx - 0.5 * ara, y2); c.stroke(); c.restore();
    const ad = s.ad ? metin(ayar, s.ad) : cevir(ayar.dil, `sekil.aralikAd.${Math.min(sayi, 8)}`);
    yazi(c, ad, bx + 0.5 * ara, (y1 + y2) / 2, { boy: ara * 1.1, hiza: 'left', font: 'baslik', renk: BORDO, maxW: W - bx - ara });
  },

  /** 1–8 basamaklı merdiven: notalar renkli basamaklar (8. basamak kökün tizi). */
  merdiven(c, s, ayar, W, H) {
    const kok = notaCoz(s.kok ?? 'C')?.harf ?? 'C';
    const bas = NOTA_HARFLERI.indexOf(kok);
    const liste = Array.from({ length: 8 }, (_, i) => NOTA_HARFLERI[(bas + i) % 7]);
    const adim = (W * 0.9) / 8;
    const x0 = W * 0.05;
    const alt = H * 0.9, yukselis = (H * 0.62) / 7, bh = Math.min(H * 0.2, 80);
    liste.forEach((h, i) => {
      const x = x0 + adim * i, y = alt - yukselis * i;
      c.save(); c.fillStyle = NOTA_RENKLERI[h]; c.strokeStyle = MUREKKEP; c.lineWidth = 3;
      yuvarlakKutu(c, x + 5, y - bh, adim - 10, bh, 8); c.fill(); c.stroke(); c.restore();
      // ad koyu zeminde krem, açık zeminde (Mi sarısı) mürekkep
      const acikZemin = h === 'E' || h === 'D';
      yazi(c, notaEtiketi(h, ayar), x + adim / 2, y - bh * 0.6, { boy: Math.min(bh * 0.42, adim * 0.36), font: 'baslik', renk: acikZemin ? MUREKKEP : KREM, maxW: adim - 16 });
      yazi(c, i + 1, x + adim / 2, y - bh * 0.22, { boy: Math.min(bh * 0.3, 28), kalin: true, renk: acikZemin ? MUREKKEP : KREM });
    });
  },

  /** Piyano: işaretli tuşlar renkli; boşluklar/yarım tonlar: Mi–Fa ve Si–Do arasında siyah tuş yok. */
  klavye(c, s, ayar, W, H) {
    const sekiz = s.bosluklar || s.yarimTonlar || s.sekiz;
    const harfler = sekiz ? [...NOTA_HARFLERI, 'C'] : [...NOTA_HARFLERI];
    const kw = Math.min((W * 0.92) / harfler.length, 150);
    const x0 = (W - kw * harfler.length) / 2;
    const yaziVar = s.bosluklar || s.yarimTonlar;
    const kh = H * (yaziVar ? 0.78 : 0.9), y0 = H * 0.04;
    const isaret = (s.isaret ?? []).map((n) => notaCoz(n)).filter(Boolean);
    const beyazIsaretli = (h, i) => isaret.some((n) => n.deg === 0 && n.harf === h && (i < 7 || n.oktav === 5 || (n.oktav == null && false)));
    harfler.forEach((h, i) => {
      const x = x0 + i * kw;
      const isaretli = beyazIsaretli(h, i);
      c.save(); c.fillStyle = isaretli ? NOTA_RENKLERI[h] : KREM; c.strokeStyle = MUREKKEP; c.lineWidth = 3;
      yuvarlakKutu(c, x + 2, y0, kw - 4, kh, 6); c.fill(); c.stroke(); c.restore();
      const acikZemin = !isaretli || h === 'E' || h === 'D';
      yazi(c, notaEtiketi(h, ayar), x + kw / 2, y0 + kh - Math.min(kw * 0.3, 34), { boy: Math.min(kw * 0.34, 36), font: 'baslik', renk: acikZemin ? MUREKKEP : KREM, maxW: kw - 8 });
    });
    // siyah tuşlar: Do-Re, Re-Mi, Fa-Sol, Sol-La, La-Si arasında (Mi-Fa ve Si-Do arasında yok)
    const siyahlar = [[0, 'C', 'D'], [1, 'D', 'E'], [3, 'F', 'G'], [4, 'G', 'A'], [5, 'A', 'B']];
    for (const [i, alt, ust] of siyahlar) {
      const x = x0 + (i + 1) * kw - kw * 0.3;
      const isaretli = isaret.some((n) => (n.deg === 1 && n.harf === alt) || (n.deg === -1 && n.harf === ust));
      c.save(); c.fillStyle = isaretli ? ALTIN : MUREKKEP; c.strokeStyle = '#000'; c.lineWidth = 2;
      yuvarlakKutu(c, x, y0, kw * 0.6, kh * 0.6, 4); c.fill(); c.stroke(); c.restore();
      if (s.siyahEtiket) {
        const boy = Math.min(kw * 0.25, 32);
        const r = isaretli ? MUREKKEP : KREM;
        yazi(c, `${notaEtiketi(alt, ayar)}♯`, x + kw * 0.3, y0 + kh * 0.36, { boy, renk: r, kalin: true, maxW: kw * 0.58 });
        yazi(c, `${notaEtiketi(ust, ayar)}♭`, x + kw * 0.3, y0 + kh * 0.36 + boy * 1.15, { boy, renk: r, kalin: true, maxW: kw * 0.58 });
      }
    }
    if (yaziVar) {
      c.save(); c.strokeStyle = BORDO; c.lineWidth = 5;
      for (const i of [2, 6]) {
        const x = x0 + (i + 1) * kw;
        c.beginPath(); c.arc(x, y0 + kh * 0.3, kw * 0.36, 0, Math.PI * 2); c.stroke();
      }
      c.restore();
      if (s.yarimTonlar) {
        for (const i of [2, 6]) yazi(c, cevir(ayar.dil, 'sekil.Y'), x0 + (i + 1) * kw, y0 + kh * 0.3, { boy: kw * 0.3, font: 'baslik', renk: BORDO });
      }
      yazi(c, cevir(ayar.dil, 'sekil.siyahYok'), W / 2, y0 + kh + (H - y0 - kh) / 2, { boy: Math.min(H * 0.075, 32), renk: BORDO, maxW: W * 0.96 });
    }
  },

  /** Değiştirici işaret: notanın önce yalın, sonra işaretli hali; sağda küçük klavyede tuşun gittiği yer. */
  isaret(c, s, ayar, W, H) {
    const tur = String(s.tur ?? 'diyez').replace('ü', 'u');
    const temel = notaCoz(s.n ?? 'F4') ?? notaCoz('F4');
    const yalin = { harf: temel.harf, deg: 0, oktav: temel.oktav ?? 4 };
    const deg = tur === 'bemol' ? -1 : tur === 'naturel' ? 0 : 1;
    const { ara, cy } = yerlesim(W * 0.58, H, { ustBosluk: 2.4, altBosluk: 3.8 });
    const x0 = W * 0.03, x1 = W * 0.55;
    const g = porte(c, x0, x1, cy, ara);
    anahtarCiz(c, 'sol', x0 + 1.3 * ara, g);
    const xa = x0 + (x1 - x0) * 0.45, xb = x0 + (x1 - x0) * 0.82;
    const once = tur === 'naturel' ? { ...yalin, deg: 1 } : yalin;
    const sonra = tur === 'naturel' ? { ...yalin, naturel: true } : { ...yalin, deg };
    portreNotasi(c, g, xa, once, ayar, { sapYok: true });
    portreNotasi(c, g, xb, sonra, ayar, { sapYok: true, renk: BORDO });
    cizgi(c, xa + 1.2 * ara, g.y(-3), xb - 2.4 * ara, g.y(-3), { kalin: 3 });
    c.save(); c.fillStyle = MUREKKEP; c.beginPath();
    c.moveTo(xb - 2.1 * ara, g.y(-3)); c.lineTo(xb - 2.6 * ara, g.y(-3) - 0.35 * ara); c.lineTo(xb - 2.6 * ara, g.y(-3) + 0.35 * ara); c.fill(); c.restore();
    yazi(c, notaEtiketiTam(once, ayar), xa, g.y(-5.6), { boy: ara * 0.9, font: 'baslik' });
    yazi(c, tur === 'naturel' ? notaEtiketi(yalin.harf, ayar) : notaEtiketiTam(sonra, ayar), xb, g.y(-5.6), { boy: ara * 0.9, font: 'baslik', renk: BORDO });
    // küçük klavye (sağ)
    const kx0 = W * 0.6, kgen = W * 0.38, kw = kgen / 7, kh = H * 0.56, ky = H * 0.08;
    const hedefYari = YARIM[yalin.harf] + (tur === 'naturel' ? 0 : deg);
    const kaynakYari = YARIM[yalin.harf] + (tur === 'naturel' ? 1 : 0);
    const merkez = (yari) => {
      const y = ((yari % 12) + 12) % 12;
      const beyaz = Object.entries(YARIM).find(([, v]) => v === y);
      if (beyaz) return { x: kx0 + (NOTA_HARFLERI.indexOf(beyaz[0]) + 0.5) * kw, y: ky + kh * 0.82, siyah: false };
      const sol = NOTA_HARFLERI.indexOf(Object.entries(YARIM).find(([, v]) => v === y - 1)[0]);
      return { x: kx0 + (sol + 1) * kw, y: ky + kh * 0.35, siyah: true };
    };
    const hedef = merkez(hedefYari), kaynak = merkez(kaynakYari);
    NOTA_HARFLERI.forEach((h, i) => {
      c.save();
      const vurgulu = !hedef.siyah && Math.abs(hedef.x - (kx0 + (i + 0.5) * kw)) < 1;
      c.fillStyle = vurgulu ? ALTIN : KREM; c.strokeStyle = MUREKKEP; c.lineWidth = 2.5;
      yuvarlakKutu(c, kx0 + i * kw + 1.5, ky, kw - 3, kh, 4); c.fill(); c.stroke(); c.restore();
    });
    for (const i of [0, 1, 3, 4, 5]) {
      const x = kx0 + (i + 1) * kw;
      const vurgulu = hedef.siyah && Math.abs(hedef.x - x) < 1;
      c.save(); c.fillStyle = vurgulu ? ALTIN : MUREKKEP; c.strokeStyle = '#000'; c.lineWidth = 2;
      yuvarlakKutu(c, x - kw * 0.3, ky, kw * 0.6, kh * 0.6, 3); c.fill(); c.stroke(); c.restore();
    }
    // ok: kaynak tuştan hedefe
    c.save(); c.strokeStyle = BORDO; c.fillStyle = BORDO; c.lineWidth = 6;
    const oy = ky + kh + H * 0.09;
    const yon = Math.sign(hedef.x - kaynak.x) || 1;
    c.beginPath(); c.moveTo(kaynak.x, oy); c.lineTo(hedef.x - yon * 14, oy); c.stroke();
    c.beginPath(); c.moveTo(hedef.x + yon * 4, oy); c.lineTo(hedef.x - yon * 18, oy - 14); c.lineTo(hedef.x - yon * 18, oy + 14); c.fill();
    c.beginPath(); c.arc(kaynak.x, oy, 8, 0, Math.PI * 2); c.fill();
    c.restore();
    yazi(c, cevir(ayar.dil, `sekil.${tur}`), kx0 + kgen / 2, H * 0.92, { boy: Math.min(H * 0.075, 32), renk: BORDO, maxW: kgen + W * 0.02 });
  },

  /** Gürlük: harfler ve yükseklik çubukları; çatal: crescendo/decrescendo. */
  nuans(c, s, ayar, W, H) {
    if (s.catal) {
      const azalan = /^(decresc|azalan|dim|>)/.test(String(s.catal));
      const cy = H * 0.42, x1 = W * 0.2, x2 = W * 0.8;
      c.save(); c.strokeStyle = MUREKKEP; c.lineWidth = 6; c.lineCap = 'round';
      const [dar, genis] = azalan ? [x2, x1] : [x1, x2];
      c.beginPath(); c.moveTo(dar, cy); c.lineTo(genis, cy - H * 0.13); c.stroke();
      c.beginPath(); c.moveTo(dar, cy); c.lineTo(genis, cy + H * 0.13); c.stroke();
      c.restore();
      yazi(c, azalan ? 'f' : 'p', x1 - W * 0.07, cy, { boy: H * 0.2, italik: true, kalin: true, renk: BORDO });
      yazi(c, azalan ? 'p' : 'f', x2 + W * 0.07, cy, { boy: H * 0.2, italik: true, kalin: true, renk: BORDO });
      yazi(c, cevir(ayar.dil, azalan ? 'sekil.decresc' : 'sekil.cresc'), W / 2, H * 0.82, { boy: Math.min(H * 0.085, 34), font: 'baslik', renk: BORDO, maxW: W * 0.9 });
      return;
    }
    const isaretler = s.isaretler ?? ['p', 'mf', 'f'];
    const guc = { pp: 0.18, p: 0.32, mp: 0.48, mf: 0.62, f: 0.82, ff: 1 };
    const adim = (W * 0.92) / isaretler.length;
    const taban = H * 0.62;
    isaretler.forEach((m, i) => {
      const x = W * 0.04 + adim * (i + 0.5);
      const h = (H * 0.5) * (guc[m] ?? 0.5);
      c.save(); c.fillStyle = `rgba(201,162,39,${0.35 + 0.65 * (guc[m] ?? 0.5)})`; c.strokeStyle = MUREKKEP; c.lineWidth = 2;
      yuvarlakKutu(c, x - Math.min(adim * 0.22, 40), taban - h, Math.min(adim * 0.44, 80), h, 6); c.fill(); c.stroke(); c.restore();
      yazi(c, m, x, taban + H * 0.1, { boy: H * 0.13, italik: true, kalin: true, renk: BORDO });
      yazi(c, cevir(ayar.dil, `sekil.nuans.${m}`), x, taban + H * 0.27, { boy: Math.min(H * 0.07, 28), maxW: adim - 8 });
    });
  },

  /** Gam: 8 nota, adları altta, T/Y adımları üstte (Y vurgulu). */
  gam(c, s, ayar, W, H) {
    const tur = gamTuru(s.tur);
    const notalar = gamNotalari(s.kok ?? 'C', tur);
    const adimlar = gamAdimlari(tur);
    const { ara, cy } = yerlesim(W, H, { ustBosluk: 3.4, altBosluk: 3.6 });
    const x0 = W * 0.03, x1 = W * 0.97;
    const g = porte(c, x0, x1, cy, ara);
    anahtarCiz(c, 'sol', x0 + 1.3 * ara, g);
    const bas = x0 + 4.8 * ara, son = x1 - 1.2 * ara;
    const xs = notalar.map((_, i) => bas + ((son - bas) * i) / 7);
    notalar.forEach((n, i) => portreNotasi(c, g, xs[i], n, ayar, { etiket: notaEtiketiTam(n, ayar), sapYok: true, etiketY: g.y(-5.4) }));
    if (s.adimlar !== false) {
      const enUst = Math.max(...notalar.map((n) => adimHesapla(n)));
      const ty = Math.min(g.y(Math.max(10, enUst + 2.6)), g.y(10.4));
      adimlar.forEach((t, i) => {
        const x = (xs[i] + xs[i + 1]) / 2;
        const yarim = t === 'Y';
        const w = ara * 1.3, h = ara * 1.1;
        c.save(); c.fillStyle = yarim ? ALTIN : 'rgba(22,19,15,0.08)'; c.strokeStyle = yarim ? BORDO : 'rgba(22,19,15,0.45)'; c.lineWidth = 2.5;
        yuvarlakKutu(c, x - w / 2, ty - h / 2, w, h, 6); c.fill(); c.stroke(); c.restore();
        yazi(c, cevir(ayar.dil, `sekil.${t}`), x, ty + 1, { boy: ara * 0.85, font: 'baslik', renk: yarim ? BORDO : MUREKKEP });
      });
    }
  },

  /** Akor: üst üste 3–4 nota, adı üstte, basamak numaraları (1-3-5-7) yanda, nota adları sağda. */
  akor(c, s, ayar, W, H) {
    const notalar = akorNotalariYaz(s.ad);
    const { ara, cy } = yerlesim(W, H, { ustBosluk: 2.8, altBosluk: 2.6 });
    const x0 = W * 0.04, x1 = W * 0.6;
    const g = porte(c, x0, x1, cy, ara);
    anahtarCiz(c, 'sol', x0 + 1.3 * ara, g);
    const x = x0 + (x1 - x0) * 0.6;
    const basamak = ['1', '3', '5', '7'];
    notalar.forEach((n, i) => {
      portreNotasi(c, g, x, n, ayar, { sapYok: true, renk: s.renkli === false ? MUREKKEP : NOTA_RENKLERI[n[0]] });
      c.save(); c.strokeStyle = MUREKKEP; c.lineWidth = 1.5;
      c.beginPath(); c.ellipse(x, g.y(adimHesapla(n)), ara * 0.62, ara * 0.46, -0.35, 0, Math.PI * 2); c.stroke(); c.restore();
      if (s.basamaklar !== false) yazi(c, basamak[i], x + 1.6 * ara, g.y(adimHesapla(n)), { boy: ara * 0.95, font: 'baslik', renk: BORDO });
    });
    yazi(c, s.ad, W * 0.8, H * 0.2, { boy: Math.min(H * 0.2, 80), font: 'baslik', renk: BORDO });
    yazi(c, akorAdiMetni(s.ad, ayar), W * 0.8, H * 0.42, { boy: Math.min(H * 0.085, 36), font: 'baslik', maxW: W * 0.38 });
    const satirlar = [...notalar].map((n, i) => `${basamak[i]}: ${notaEtiketiTam(n, ayar)}`);
    const boy = Math.min(H * 0.075, 32);
    satirlar.forEach((t, i) => yazi(c, t, W * 0.8, H * 0.56 + i * boy * 1.25, { boy, maxW: W * 0.38 }));
  },

  /** Akor yürüyüşü (kadans): akorlar sırayla, adları üstte, dereceleri altta. */
  yuruyus(c, s, ayar, W, H) {
    const akorlar = s.akorlar ?? ['C', 'F', 'G', 'C'];
    const { ara, cy } = yerlesim(W, H, { ustBosluk: 3.4, altBosluk: 3.4 });
    const x0 = W * 0.03, x1 = W * 0.97;
    const g = porte(c, x0, x1, cy, ara);
    anahtarCiz(c, 'sol', x0 + 1.3 * ara, g);
    const bas = x0 + 4 * ara, son = x1;
    const adim = (son - bas) / akorlar.length;
    akorlar.forEach((ad, i) => {
      const x = bas + adim * (i + 0.5);
      // akor, portre ortasına yakın kalsın: kök Sol'dan yüksekse bir oktav aşağı
      for (const n of akorNotalariYaz(ad, 4)) portreNotasi(c, g, x, n, ayar, { sapYok: true });
      if (i > 0) cizgi(c, bas + adim * i, g.y(8), bas + adim * i, g.y(0), { kalin: Math.max(2, ara * 0.08) });
      yazi(c, ad, x, g.y(13), { boy: ara * 1.15, font: 'baslik', renk: BORDO });
      const derece = s.dereceler?.[i];
      if (derece) yazi(c, derece, x, g.y(-5.2), { boy: ara * 1.1, font: 'baslik', kalin: false });
    });
    cizgi(c, x1 - 0.3 * ara, g.y(8), x1 - 0.3 * ara, g.y(0), { kalin: ara * 0.3 });
  },

  /** Ton ve donanımı: anahtardan hemen sonra diyez/bemoller, sağda tonun adı ve işaretli notalar. */
  ton(c, s, ayar, W, H) {
    const isaretler = Array.isArray(s.isaretler) ? s.isaretler : tonIsaretleri(s.ad);
    const { ara, cy } = yerlesim(W, H, { ustBosluk: 2.6, altBosluk: 2.8 });
    const x0 = W * 0.04, x1 = W * 0.58;
    const g = porte(c, x0, x1, cy, ara);
    anahtarCiz(c, 'sol', x0 + 1.3 * ara, g);
    isaretler.forEach((ad, i) => {
      const n = notaCoz(ad);
      if (!n) return;
      const diyez = n.deg > 0;
      const adim = (diyez ? DIYEZ_ADIM : BEMOL_ADIM)[n.harf];
      isaretCiz(c, diyez ? 'diyez' : 'bemol', x0 + 3.6 * ara + i * 1.1 * ara, g.y(adim), ara * 1.0, BORDO);
    });
    const ad = String(s.ad ?? 'C');
    const minor = /m$/.test(ad);
    const kok = minor ? ad.slice(0, -1) : ad;
    yazi(c, cevir(ayar.dil, minor ? 'sekil.minorTon' : 'sekil.majorTon', { kok: notaEtiketiTam(kok, ayar) }), W * 0.79, H * 0.3,
      { boy: Math.min(H * 0.1, 40), font: 'baslik', renk: BORDO, maxW: W * 0.4 });
    yazi(c, isaretler.length ? isaretler.map((n) => notaEtiketiTam(n, ayar)).join(', ') : cevir(ayar.dil, 'sekil.isaretsiz'), W * 0.79, H * 0.52,
      { boy: Math.min(H * 0.085, 34), maxW: W * 0.4 });
  },
};

export const CIZILEN_TURLER = Object.keys(SEKILLER);

/**
 * Şekli tuvale çizer. Zemin krem; bilinmeyen tür çökmez, adını yazar (müfredattaki yazım hatası dersi durdurmasın).
 * @param {HTMLCanvasElement} tuval
 * @param {import('./sema.js').Sekil | null} sekil
 * @param {{ dil: 'tr'|'en', sistem: 'harf'|'solfej' }} ayar
 */
export function sekilCiz(tuval, sekil, ayar) {
  const c = tuval.getContext('2d');
  const W = tuval.width, H = tuval.height;
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = KREM;
  c.fillRect(0, 0, W, H);
  c.restore();
  if (!sekil) return;
  const ciz = SEKILLER[sekil.k];
  c.save();
  try {
    if (ciz) ciz(c, sekil, ayar, W, H);
    else yazi(c, sekil.k, W / 2, H / 2, { boy: 32, renk: BORDO });
  } finally {
    c.restore();
  }
}
