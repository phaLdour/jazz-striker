import { RNG, noise1 } from './rng.js';
import { W, H } from './canvas.js';

/**
 * Post-processing pass drawn AFTER the scene: the scene canvas is composited
 * onto the visible canvas with a subtle gate weave, then warm tint, vignette,
 * seeded film grain and an optional palette flash are layered on top.
 * All variation is a function of `t` (grain tiles are pre-generated from a
 * seed and cycled deterministically).
 */
export class PostFX {
  constructor(seed = 'grain') {
    this.enabled = true;
    this.grainAmount = 0.16;
    this.vignette = 0.55;
    this.tint = 0.10;
    this.weave = 2.0;
    this.flash = { color: '#F3E9D2', alpha: 0, until: 0, dur: 0.3 };
    this.tiles = [];
    const rng = new RNG(seed);
    for (let i = 0; i < 6; i++) this.tiles.push(makeGrainTile(rng, 256));
    this.vignetteCanvas = makeVignette();
  }
  /** Palette flash (phase change, super). */
  paletteFlash(color = '#F3E9D2', alpha = 0.8, dur = 0.35, t = 0) {
    this.flash = { color, alpha, until: t + dur, dur };
  }
  apply(ctx, sceneCanvas, t) {
    if (!this.enabled) { ctx.drawImage(sceneCanvas, 0, 0); return; }
    // gate weave: tiny slow wobble of the whole frame
    // integer offsets keep this a plain blit (no resampling)
    const wx = Math.round(noise1(t * 1.7, 101) * this.weave);
    const wy = Math.round(noise1(t * 1.3, 202) * this.weave * 1.5);
    ctx.save();
    if (wx || wy) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
    ctx.drawImage(sceneCanvas, wx, wy);
    ctx.restore();
    // warm tint
    if (this.tint > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = this.tint;
      ctx.fillStyle = '#E0A860';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    // vignette
    if (this.vignette > 0) {
      ctx.save();
      ctx.globalAlpha = this.vignette;
      ctx.drawImage(this.vignetteCanvas, 0, 0);
      ctx.restore();
    }
    // grain (deterministic tile cycling by frame time)
    if (this.grainAmount > 0) {
      const fi = Math.floor(t * 24);
      const tile = this.tiles[fi % this.tiles.length];
      const ox = (fi * 97) % 256, oy = (fi * 53) % 256;
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = this.grainAmount;
      const pat = ctx.createPattern(tile, 'repeat');
      ctx.translate(-ox, -oy);
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, W + 256, H + 256);
      ctx.restore();
    }
    // palette flash
    const f = this.flash;
    if (f && t < f.until) {
      const k = (f.until - t) / f.dur;
      ctx.save();
      ctx.globalAlpha = f.alpha * k;
      ctx.fillStyle = f.color;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }
}

function makeGrainTile(rng, size) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < size * size; i++) {
    const v = 96 + Math.floor(rng.next() * 64) + (rng.next() < 0.02 ? 60 : 0);
    d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v; d[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

function makeVignette() {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;   // full-res so the per-frame draw is a plain blit
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(c.width / 2, c.height / 2, c.height * 0.35, c.width / 2, c.height / 2, c.width * 0.72);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(10,5,0,1)');
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}
