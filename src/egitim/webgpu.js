// Tarayıcı WebGPU destekliyor mu? (Clefi'nin yapay zekâ modeli için gerekli.) Ayrı dosya: kontrol için yapay zekâ modülünü yüklemek gerekmesin.
export const webgpuVarMi = (ortam = globalThis.navigator) => Boolean(ortam && 'gpu' in ortam);

/** Gerçekten kullanılabilir bir grafik bağdaştırıcısı var mı? ('gpu' alanı olup bağdaştırıcı vermeyen tarayıcılar da var.) */
export async function webgpuHazirMi(ortam = globalThis.navigator) {
  try { return Boolean(ortam?.gpu && await ortam.gpu.requestAdapter()); } catch { return false; }
}
