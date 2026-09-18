import { W, H } from './canvas.js';

/**
 * 5-layer parallax background. Each layer: {id, depth, y, w, h, pulse, alpha}.
 *  - depth 0 = fixed sky, 1 = moves with the world, >1 = foreground.
 *  - `pulse` scales the layer very slightly on the beat (breathing club).
 * Layers are drawn bottom-aligned at `y` and tiled horizontally.
 */
export class Parallax {
  constructor(layers) {
    this.layers = layers;
  }
  render(ctx, assets, cam, t, beat) {
    const pulse = beat ? beat.pulse(t, 3) : 0;
    for (const L of this.layers) {
      const a = assets.get(L.id, L.w || W, L.h || H);
      const w = L.w || a.w, h = L.h || a.h;
      // Beat pulse = a small vertical bob scaled by depth (translate-only: a
      // scaled full-screen drawImage is very expensive on CPU rasterizers).
      const bob = -pulse * (L.pulse || 0) * 6;
      // `screen` layers (art stages) state their parallax factor on screen: 1 = moves with the
      // world, <1 = far, >1 = foreground. The camera transform already scrolls the world by -cam.x.
      const depth = L.screen ? (L.depth ?? 1) - 1 : (L.depth ?? 1);
      const offX = (L.x || 0) - cam.x * depth + (L.scrollX || 0) * t;
      const baseY = Math.round((L.y ?? H) - cam.y * depth * 0.3 + bob);
      ctx.save();
      if (L.alpha !== undefined) ctx.globalAlpha *= L.alpha;
      if (L.tile === false) {
        ctx.drawImage(a.img, Math.round(offX), baseY - h, w, h);
      } else {
        const tileW = w;
        let start = Math.round(((offX % tileW) + tileW) % tileW - tileW);
        for (let x = start; x < W + tileW; x += tileW) {
          if (x + w <= 0 || x >= W) continue;
          ctx.drawImage(a.img, x, baseY - h, w, h);
        }
      }
      ctx.restore();
    }
  }
}

/** Build the standard 5 layers for a stage from its id. */
export function stageLayers(stageId, opts = {}) {
  const ground = opts.ground || 880;
  if (opts.layers) {
    // Art stage: layers listed in stages.json (ids bg_<stage>_0..3), 2048x1152 sheets
    // bottom-aligned at `bottom`, drawn once (no tiling), screen-space parallax factors.
    const bottom = opts.bottom ?? H;
    return opts.layers.map((L) => ({ x: -64, y: bottom, w: 2048, h: 1152, tile: false, screen: true, pulse: 0, ...L }));
  }
  return [
    { id: `bg_${stageId}_0`, depth: 0.0, y: H, w: W, h: H, pulse: 0 },                 // sky / far wall
    { id: `bg_${stageId}_1`, depth: 0.15, y: ground + 40, w: 2400, h: 620, pulse: 0.4 }, // far skyline
    { id: `bg_${stageId}_2`, depth: 0.35, y: ground + 30, w: 2200, h: 460, pulse: 0.8 }, // mid set
    { id: `bg_${stageId}_3`, depth: 0.7, y: ground + 20, w: 2000, h: 300, pulse: 1.2 },  // near set
    { id: `bg_${stageId}_4`, depth: 1.0, y: H, w: 2400, h: H - ground + 8, pulse: 0 },   // stage floor
  ];
}
