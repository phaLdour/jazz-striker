// Sol anahtarı portresi her zaman kodla çizilir (yapay zekâ görseli yok). Konumlar teori.js'ten gelir.
import { portreKonumu } from './teori.js';

const ADIM_PX = 12; // bir diyatonik adım; iki çizgi arası 2 adım
const KALIN = 3;

/**
 * Notaları portrede çizer; adlarını ASLA yazmaz, önce sorulsun diye.
 * Varsayılan üst üste (akor gibi); yanYana: true ise soldan sağa sırayla (nota dizisi).
 */
export function portreCiz(tuval, notalar, { yanYana = false } = {}) {
  const c = tuval.getContext('2d');
  const { width: genislik, height: yukseklik } = tuval;
  const altCizgiY = yukseklik / 2 + 4 * ADIM_PX; // 5 çizgi dikeyde ortalansın
  const yAdim = (adim) => altCizgiY - adim * ADIM_PX;

  // Parşömen üstünde: krem zemin, mürekkep çizgi (tasarımda saf beyaz/siyah yok).
  c.fillStyle = '#F3E9D2';
  c.fillRect(0, 0, genislik, yukseklik);
  c.strokeStyle = c.fillStyle = '#16130F';
  c.lineWidth = KALIN;
  for (let adim = 0; adim <= 8; adim += 2) cizgi(c, 20, genislik - 20, yAdim(adim));

  c.font = `${ADIM_PX * 11}px serif`;
  c.textBaseline = 'alphabetic';
  c.fillText('𝄞', 24, yAdim(-2.5));

  notalar.forEach((nota, i) => {
    const x = yanYana && notalar.length > 1
      ? genislik * (0.38 + (0.5 * i) / (notalar.length - 1))
      : genislik * 0.6;
    const { adim } = portreKonumu(nota);
    // Ek çizgiler: portrenin dışındaki her çift adım için kısa çizgi.
    for (let ek = -2; ek >= adim; ek -= 2) cizgi(c, x - 22, x + 22, yAdim(ek));
    for (let ek = 10; ek <= adim; ek += 2) cizgi(c, x - 22, x + 22, yAdim(ek));
    c.beginPath();
    c.ellipse(x, yAdim(adim), ADIM_PX * 1.25, ADIM_PX * 0.9, -0.35, 0, Math.PI * 2);
    c.fill();
  });
}

function cizgi(c, x1, x2, y) {
  c.beginPath();
  c.moveTo(x1, y);
  c.lineTo(x2, y);
  c.stroke();
}
