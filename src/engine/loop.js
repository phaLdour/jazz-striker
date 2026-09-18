/**
 * Fixed-cap variable-step game loop with a monotonic *game time* `t` that
 * only advances while the loop is running. Supports pausing and single-frame
 * stepping (admin frame stepper).
 */
export class Loop {
  constructor(update, render) {
    this.update = update;
    this.render = render;
    this.t = 0;          // game seconds
    this.dt = 0;
    this.frame = 0;
    this.paused = false; // frame-stepper pause
    this._stepOnce = false;
    this._last = 0;
    this._raf = 0;
    this.maxDt = 1 / 12;
    this.speed = 1;
  }
  start() {
    this._last = performance.now();
    const tick = (now) => {
      this._raf = requestAnimationFrame(tick);
      let dt = (now - this._last) / 1000;
      this._last = now;
      if (dt > this.maxDt) dt = this.maxDt;
      if (dt < 0) dt = 0;
      if (this.paused) {
        if (!this._stepOnce) { this.render(this.t, 0); return; }
        this._stepOnce = false;
        dt = 1 / 60;
      }
      dt *= this.speed;
      this.dt = dt;
      this.t += dt;
      this.frame++;
      this.update(dt, this.t);
      this.render(this.t, dt);
    };
    this._raf = requestAnimationFrame(tick);
  }
  step() { this._stepOnce = true; }
  stop() { cancelAnimationFrame(this._raf); }
}
