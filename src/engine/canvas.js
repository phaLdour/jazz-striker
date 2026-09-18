export const W = 1920;
export const H = 1080;

/**
 * Sets up the logical 1920x1080 canvas, letterboxed into the window,
 * and an offscreen scene canvas the game renders into (PostFX then
 * composites it onto the visible canvas).
 */
export function createCanvas(el) {
  const canvas = el || document.getElementById('game');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = true;

  const scene = document.createElement('canvas');
  scene.width = W;
  scene.height = H;
  const sceneCtx = scene.getContext('2d', { alpha: false });
  sceneCtx.imageSmoothingEnabled = true;

  function resize() {
    const ww = window.innerWidth, wh = window.innerHeight;
    const s = Math.min(ww / W, wh / H);
    canvas.style.width = Math.floor(W * s) + 'px';
    canvas.style.height = Math.floor(H * s) + 'px';
  }
  window.addEventListener('resize', resize);
  resize();
  canvas.focus();
  return { canvas, ctx, scene, sceneCtx, resize };
}
