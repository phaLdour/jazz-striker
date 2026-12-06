// Tarayıcıda çalışan küçük model (WebLLM). Yalnız kurallı açıklamayı sadeleştirir; bilgi eklemez.
// WebGPU yoksa ya da model yüklenemezse kurallı metin olduğu gibi kullanılır; uygulama durmaz.

// Okul telefonları için küçük model (indirme tahmini ~400 MB); karar günlüğüne bak.
export const MODEL_KIMLIGI = 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC';

let motor = null;
let yukleniyor = null;

export { webgpuVarMi } from './webgpu.js';
import { webgpuVarMi } from './webgpu.js';

/**
 * Modeli bir kez yükler (ilk seferde indirir, sonra tarayıcı önbelleğinden). ilerleme(0–1) indirme durumunu bildirir.
 * Hata olursa kurallı modda kalınır; dönen söz true (model hazır) ya da false verir, hiç hata fırlatmaz.
 */
export function motoruHazirla(ilerleme) {
  if (!webgpuVarMi()) return Promise.resolve(false);
  if (yukleniyor) return yukleniyor;
  yukleniyor = import('@mlc-ai/web-llm')
    .then(({ CreateMLCEngine }) => CreateMLCEngine(MODEL_KIMLIGI, {
      initProgressCallback: (rapor) => { try { ilerleme?.(rapor.progress, rapor.text); } catch { /* arayüz hatası yüklemeyi durdurmasın */ } },
    }))
    .then((hazir) => { motor = hazir; return true; })
    .catch(() => { motor = null; yukleniyor = null; return false; });
  return yukleniyor;
}

export const motorHazirMi = () => motor !== null;

// Nota adları, akor sembolleri ve sayılar: sadeleştirilmiş metinde birebir kalmalı.
// Tek harf (C…B) yalnız ardından küçük harfli sözcük gelmiyorsa korunur; İngilizce "A chord" makalesi sayılmaz.
// JS'te \b yalnız ASCII harf tanır ("Mişli" içinde "Mi" sözcük sayılırdı); sınır bu yüzden \p{L} ile çizilir.
const KORUNAN = /(?<![\p{L}\d])(?:Do|Re|Mi|Fa|Sol|La|Si|Am|Dm|Em|\d+|[A-G](?!\s+\p{Ll}))(?![\p{L}\d])/gu;

/**
 * Model bir nota adını, akoru ya da sayıyı düşürür, değiştirir ya da KENDİNDEN EKLERSE sade metin reddedilir.
 * (Örn. "Kök nota: Do." metnine "Do, Re, Mi, Fa" eklemek yanlış bilgi üretir.)
 */
export function sadeMetinGuvenliMi(orijinal, sade) {
  if (!sade || sade.length > orijinal.length * 2) return false;
  const korunanlar = new Set(orijinal.match(KORUNAN) ?? []);
  const sadedekiler = new Set(sade.match(KORUNAN) ?? []);
  return [...korunanlar].every((parca) => sadedekiler.has(parca)) && [...sadedekiler].every((parca) => korunanlar.has(parca));
}

/**
 * Metni sadeleştirir; harcanan token'ı döner (kota için). Model yoksa { metin, token: 0 }.
 * @param {{ sohbet?: (istem: object) => Promise<any> }} [enjekte] testte motor yerine geçer
 */
export async function sadelestir(metin, dil, enjekte = {}) {
  // Küçük model Türkçede bozuk cümle kurabiliyor; Türkçede her zaman kurallı metin kullanılır.
  if (dil !== 'en') return { metin, token: 0 };
  const sohbet = enjekte.sohbet ?? (motor && ((istem) => motor.chat.completions.create(istem)));
  if (!sohbet) return { metin, token: 0 };
  try {
    const yanit = await sohbet({
      temperature: 0, max_tokens: 90,
      messages: [
        { role: 'system', content: `Rewrite the text more simply for a 12-year-old, in ${dil === 'en' ? 'English' : 'Turkish'}. Keep every note name, chord name and number exactly. Do not add facts. At most 2 sentences.` },
        { role: 'user', content: metin },
      ],
    });
    const sade = yanit.choices?.[0]?.message?.content?.trim();
    const token = yanit.usage?.total_tokens ?? 0;
    return { metin: sadeMetinGuvenliMi(metin, sade) ? sade : metin, token };
  } catch {
    return { metin, token: 0 };
  }
}
