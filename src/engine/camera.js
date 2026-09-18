import { noise1 } from './rng.js';
import { W, H } from './canvas.js';

/** Camera with deterministic shake (noise over t) and zoom for cinematics. */
export class Camera {
  constructor() {
    this.x = 0;           // world offset (scene scrolls by -x)
    this.y = 0;
    this.zoom = 1;
    this.targetZoom = 1;
    this.zoomSpeed = 4;
    this.focusX = W / 2;  // zoom focal point
    this.focusY = H / 2;
    this.shakeAmt = 0;
    this.shakeUntil = 0;
    this.shakeDur = 0.3;
    this.ox = 0; this.oy = 0;
  }
  shake(amount = 12, dur = 0.3, t = 0) {
    this.shakeAmt = Math.max(this.shakeAmt, amount);
    this.shakeUntil = Math.max(this.shakeUntil, t + dur);
    this.shakeDur = dur;
  }
  update(dt, t) {
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * this.zoomSpeed);
    const left = this.shakeUntil - t;
    if (left > 0) {
      const k = Math.min(1, left / this.shakeDur);
      this.ox = noise1(t * 40, 11) * this.shakeAmt * k;
      this.oy = noise1(t * 40, 23) * this.shakeAmt * k;
    } else { this.ox = 0; this.oy = 0; this.shakeAmt = 0; }
  }
  apply(ctx) {
    if (Math.abs(this.zoom - 1) > 0.002) {
      ctx.translate(this.focusX, this.focusY);
      ctx.scale(this.zoom, this.zoom);
      ctx.translate(-this.focusX, -this.focusY);
      ctx.translate(-this.x + this.ox, -this.y + this.oy);
    } else {
      // integer translate keeps every drawImage a plain blit
      ctx.translate(Math.round(-this.x + this.ox), Math.round(-this.y + this.oy));
    }
  }
}
