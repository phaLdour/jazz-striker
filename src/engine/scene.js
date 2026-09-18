import { W, H } from './canvas.js';

/**
 * Scene manager with transitions (iris wipe / fade).
 * A scene is an object with optional enter(params), exit(), update(dt, t),
 * render(ctx, t). `go()` plays the OUT half on the current scene, swaps,
 * then the IN half on the new scene.
 */
export class SceneManager {
  constructor(game) {
    this.game = game;
    this.scenes = {};
    this.current = null;
    this.currentName = null;
    this.transition = null;   // {type, dur, elapsed, to, params, switched}
  }
  register(name, scene) { this.scenes[name] = scene; scene.game = this.game; scene.name = name; return this; }

  /** Jump immediately (no transition). */
  set(name, params = {}) {
    if (this.current && this.current.exit) this.current.exit();
    this.current = this.scenes[name];
    this.currentName = name;
    if (!this.current) throw new Error('no scene ' + name);
    if (this.current.enter) this.current.enter(params);
  }

  go(name, params = {}, { type = 'iris', dur = 0.7 } = {}) {
    if (!this.current) { this.set(name, params); return; }
    this.transition = { type, dur, elapsed: 0, to: name, params, switched: false };
  }

  get busy() { return !!this.transition; }

  update(dt, t) {
    const tr = this.transition;
    if (tr) {
      tr.elapsed += dt;
      if (!tr.switched && tr.elapsed >= tr.dur / 2) {
        tr.switched = true;
        this.set(tr.to, tr.params);
      }
      if (tr.elapsed >= tr.dur) this.transition = null;
      // The outgoing scene freezes during the out-half; the new one runs during in-half.
      if (tr.switched && this.current && this.current.update) this.current.update(dt, t);
      return;
    }
    if (this.current && this.current.update) this.current.update(dt, t);
  }

  render(ctx, t) {
    if (this.current && this.current.render) this.current.render(ctx, t);
    const tr = this.transition;
    if (!tr) return;
    const half = tr.dur / 2;
    // k: 1 = fully covered
    const k = tr.elapsed < half ? tr.elapsed / half : 1 - (tr.elapsed - half) / half;
    drawTransitionMask(ctx, tr.type, Math.max(0, Math.min(1, k)));
  }
}

export function drawTransitionMask(ctx, type, k) {
  ctx.save();
  if (type === 'fade') {
    ctx.globalAlpha = k;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
  } else {
    // iris: black everywhere except a shrinking circle in the centre
    const maxR = Math.hypot(W, H) / 2 + 20;
    const ease = 1 - Math.pow(1 - k, 2);
    const r = maxR * (1 - ease);
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.arc(W / 2, H / 2, Math.max(0, r), 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    if (r > 0 && r < maxR) {
      ctx.strokeStyle = '#C9A227';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.restore();
}
