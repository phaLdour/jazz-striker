/**
 * Generic attack primitives (hazards). Bosses are data + pattern generators
 * that spawn these. Each hazard implements:
 *   update(dt, F)          F = fight context {t, beat, ground, player, particles, cam, audio, assets, arenaL, arenaR, rng}
 *   render(ctx, t, F)
 *   hits(cx, cy, r)        circle test against the player's hurt-circle
 *   alive, parryable, onParry(F)
 * If an `image` id is given AND present in the manifest it is drawn; otherwise
 * a procedural vector fallback is drawn so the game is playable with no art.
 */
import { noise1, hashNoise } from './rng.js';
import { W, H } from './canvas.js';

const TAU = Math.PI * 2;
export const PINK = '#FF6FB1';
export const INK = '#16130F';
export const CREAM = '#F3E9D2';
export const GOLD = '#C9A227';
export const TEAL = '#2F6F73';
export const BURG = '#6B1F2A';

export function circleRect(cx, cy, r, x, y, w, h) {
  const nx = Math.max(x, Math.min(cx, x + w));
  const ny = Math.max(y, Math.min(cy, y + h));
  const dx = cx - nx, dy = cy - ny;
  return dx * dx + dy * dy <= r * r;
}
export function circleCircle(ax, ay, ar, bx, by, br) {
  const dx = ax - bx, dy = ay - by, r = ar + br;
  return dx * dx + dy * dy <= r * r;
}

function drawOutlined(ctx, fill, fn) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  fn();
  ctx.stroke();
  ctx.fillStyle = fill;
  fn();
  ctx.fill();
}

/* ------------------------------------------------------------------ */
export class Projectile {
  constructor(o) {
    Object.assign(this, {
      x: 0, y: 0, vx: -500, vy: 0, r: 26, gravity: 0, life: 6, age: 0,
      parryable: false, image: null, color: GOLD, homing: 0, spin: 3,
      bounceGround: false, wave: 0, waveFreq: 4, kind: 'note', damage: 1,
    }, o);
    this.alive = true;
    this.baseY = this.y;
  }
  update(dt, F) {
    this.age += dt;
    if (this.homing && F.player) {
      const dx = F.player.x - this.x, dy = (F.player.y - 60) - this.y;
      const len = Math.hypot(dx, dy) || 1;
      const sp = Math.hypot(this.vx, this.vy);
      this.vx += (dx / len) * this.homing * dt * sp;
      this.vy += (dy / len) * this.homing * dt * sp;
      const s2 = Math.hypot(this.vx, this.vy) || 1;
      this.vx *= sp / s2; this.vy *= sp / s2;
    }
    this.vy += this.gravity * dt;
    this.x += this.vx * dt;
    if (this.wave) {
      this.baseY += this.vy * dt;
      this.y = this.baseY + Math.sin(this.age * this.waveFreq) * this.wave;
    } else {
      this.y += this.vy * dt;
    }
    if (this.bounceGround && this.y + this.r > F.ground) { this.y = F.ground - this.r; this.vy = -Math.abs(this.vy) * 0.8; }
    if (this.age > this.life || this.x < -300 || this.x > W + 300 || this.y > H + 300 || this.y < -600) this.alive = false;
  }
  hits(cx, cy, r) { return circleCircle(cx, cy, r, this.x, this.y, this.r * 0.85); }
  onParry(F) {
    this.alive = false;
    F.particles.emit('spark', this.x, this.y, { count: 12, color: PINK, speedMin: 200, speedMax: 500 });
    F.particles.emit('note', this.x, this.y, { count: 4, pink: true });
  }
  render(ctx, t, F) {
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.image && F.assets.has(this.image)) {
      F.assets.draw(ctx, this.image, 0, 0, { rot: this.age * this.spin, pivot: [0.5, 0.5] });
      ctx.restore();
      return;
    }
    const col = this.parryable ? PINK : this.color;
    ctx.rotate(Math.sin(this.age * this.spin) * 0.35);
    if (this.kind === 'note') {
      // procedural music note
      const r = this.r;
      drawOutlined(ctx, col, () => { ctx.beginPath(); ctx.ellipse(-r * 0.25, r * 0.4, r * 0.55, r * 0.4, -0.4, 0, TAU); });
      ctx.lineWidth = Math.max(4, r * 0.28);
      ctx.strokeStyle = INK;
      ctx.beginPath(); ctx.moveTo(r * 0.25, r * 0.3); ctx.lineTo(r * 0.25, -r * 0.9); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, r * 0.16);
      ctx.beginPath(); ctx.moveTo(r * 0.25, r * 0.3); ctx.lineTo(r * 0.25, -r * 0.9); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = Math.max(4, r * 0.28);
      ctx.beginPath(); ctx.moveTo(r * 0.25, -r * 0.9); ctx.quadraticCurveTo(r * 0.9, -r * 0.7, r * 0.7, -r * 0.1); ctx.stroke();
    } else if (this.kind === 'disc') {
      drawOutlined(ctx, col, () => { ctx.beginPath(); ctx.ellipse(0, 0, this.r, this.r * 0.35, this.age * this.spin, 0, TAU); });
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, this.r * 0.15, 0, TAU); ctx.fill();
    } else if (this.kind === 'bullet') {
      ctx.rotate(Math.atan2(this.vy, this.vx));
      drawOutlined(ctx, col, () => { ctx.beginPath(); ctx.ellipse(0, 0, this.r * 1.4, this.r * 0.55, 0, 0, TAU); });
    } else if (this.kind === 'blob') {
      const r = this.r * (1 + Math.sin(this.age * 8) * 0.08);
      drawOutlined(ctx, col, () => { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); });
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.3, r * 0.25, 0, TAU); ctx.fill();
    } else {
      drawOutlined(ctx, col, () => { ctx.beginPath(); ctx.arc(0, 0, this.r, 0, TAU); });
    }
    if (this.parryable) {
      ctx.globalAlpha *= 0.5 + F.beat.pulse(t) * 0.5;
      ctx.strokeStyle = PINK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, this.r * 1.35 + F.beat.pulse(t) * 6, 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/** Two shockwaves travelling outward along the ground from `x`. */
export class GroundSlam {
  constructor(o) {
    Object.assign(this, { x: 0, speed: 700, height: 110, width: 70, dirs: [-1, 1], age: 0, life: 4, color: GOLD, parryable: false, image: null }, o);
    this.waves = this.dirs.map((d) => ({ x: this.x, d }));
    this.alive = true;
    this.spawned = false;
  }
  update(dt, F) {
    if (!this.spawned) {
      this.spawned = true;
      F.cam.shake(18, 0.35, F.t);
      F.audio.playSfx('slam');
      F.particles.emit('dust', this.x, F.ground, { count: 24, spread: Math.PI, speedMin: 100, speedMax: 500 });
    }
    this.age += dt;
    for (const w of this.waves) w.x += w.d * this.speed * dt;
    this.waves = this.waves.filter((w) => w.x > -200 && w.x < W + 200);
    if (!this.waves.length || this.age > this.life) this.alive = false;
  }
  hits(cx, cy, r) {
    return this.waves.some((w) => circleRect(cx, cy, r, w.x - this.width / 2, this.groundY - this.height, this.width, this.height));
  }
  onParry() {}
  render(ctx, t, F) {
    this.groundY = F.ground;
    for (const w of this.waves) {
      ctx.save();
      ctx.translate(w.x, F.ground);
      ctx.scale(w.d, 1);
      const h = this.height * (1 + Math.sin(t * 30) * 0.06);
      drawOutlined(ctx, this.color, () => {
        ctx.beginPath();
        ctx.moveTo(-this.width * 0.8, 0);
        ctx.quadraticCurveTo(-this.width * 0.3, -h * 1.1, this.width * 0.5, -h);
        ctx.quadraticCurveTo(this.width * 0.9, -h * 0.5, this.width * 0.6, 0);
        ctx.closePath();
      });
      ctx.restore();
      if (hashNoise(Math.floor(t * 30) + Math.floor(w.x), 5) < 0.5) F.particles.emit('dust', w.x, F.ground, { count: 1, spread: 1, speedMin: 50, speedMax: 150 });
    }
  }
}

/* ------------------------------------------------------------------ */
/** Vertical bolt: telegraph column, then a lethal strike (lightning / spotlight). */
export class VerticalBolt {
  constructor(o) {
    Object.assign(this, { x: 0, telegraph: 0.6, strike: 0.25, width: 90, age: 0, color: GOLD, style: 'lightning', top: 0, parryable: false }, o);
    this.alive = true;
    this.struck = false;
  }
  get active() { return this.age >= this.telegraph && this.age < this.telegraph + this.strike; }
  update(dt, F) {
    this.age += dt;
    if (!this.struck && this.age >= this.telegraph) {
      this.struck = true;
      F.audio.playSfx('bolt');
      F.cam.shake(8, 0.15, F.t);
      F.particles.emit('spark', this.x, F.ground, { count: 16, color: this.color, spread: Math.PI, speedMin: 200, speedMax: 700 });
    }
    if (this.age > this.telegraph + this.strike + 0.15) this.alive = false;
  }
  hits(cx, cy, r) { return this.active && Math.abs(cx - this.x) < this.width / 2 + r * 0.6; }
  onParry() {}
  render(ctx, t, F) {
    const g = F.ground;
    ctx.save();
    if (this.age < this.telegraph) {
      const k = this.age / this.telegraph;
      ctx.globalAlpha = 0.25 + k * 0.4;
      ctx.fillStyle = this.color;
      const w = this.width * (0.3 + k * 0.7);
      ctx.fillRect(this.x - w / 2, this.top, w, g - this.top);
      // ground marker
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = this.color; ctx.lineWidth = 4;
      ctx.setLineDash([12, 10]); ctx.lineDashOffset = -t * 120;
      ctx.beginPath(); ctx.ellipse(this.x, g, this.width * 0.7, 14, 0, 0, TAU); ctx.stroke();
    } else if (this.active) {
      const k = (this.age - this.telegraph) / this.strike;
      ctx.globalAlpha = 1 - k * 0.5;
      if (this.style === 'spotlight') {
        const grad = ctx.createLinearGradient(0, this.top, 0, g);
        grad.addColorStop(0, 'rgba(255,255,255,0.9)');
        grad.addColorStop(1, this.color);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(this.x - this.width * 0.25, this.top);
        ctx.lineTo(this.x + this.width * 0.25, this.top);
        ctx.lineTo(this.x + this.width / 2, g);
        ctx.lineTo(this.x - this.width / 2, g);
        ctx.closePath(); ctx.fill();
      } else {
        const seg = 12, fi = Math.floor(t * 40);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const [lw, col] of [[this.width * 0.5, this.color], [this.width * 0.18, '#FFFFFF']]) {
          ctx.strokeStyle = col; ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(this.x, this.top);
          for (let i = 1; i <= seg; i++) {
            const yy = this.top + (g - this.top) * (i / seg);
            const jx = i === seg ? 0 : (hashNoise(fi * 31 + i, Math.floor(this.x)) - 0.5) * this.width * 1.2;
            ctx.lineTo(this.x + jx, yy);
          }
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.ellipse(this.x, g, this.width * (0.8 + k), 18, 0, 0, TAU); ctx.fill();
    } else {
      ctx.globalAlpha = 0.4 * (1 - (this.age - this.telegraph - this.strike) / 0.15);
      ctx.fillStyle = '#fff';
      ctx.fillRect(this.x - this.width * 0.1, this.top, this.width * 0.2, g - this.top);
    }
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/** Expanding ring with an optional safe gap (angle, halfWidth). */
export class Ring {
  constructor(o) {
    Object.assign(this, { x: 0, y: 0, r: 20, speed: 420, thickness: 34, maxR: 1400, gapAngle: null, gapWidth: 0.5, color: TEAL, parryable: false, age: 0 }, o);
    this.alive = true;
  }
  update(dt, F) { this.age += dt; this.r += this.speed * dt; if (this.r > this.maxR) this.alive = false; }
  hits(cx, cy, r) {
    const d = Math.hypot(cx - this.x, cy - this.y);
    if (Math.abs(d - this.r) > this.thickness / 2 + r * 0.7) return false;
    if (this.gapAngle !== null) {
      let a = Math.atan2(cy - this.y, cx - this.x) - this.gapAngle;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(a) < this.gapWidth) return false;
    }
    return true;
  }
  onParry(F) { this.alive = false; F.particles.emit('spark', F.player.x, F.player.y - 60, { count: 10, color: PINK }); }
  render(ctx, t, F) {
    ctx.save();
    ctx.translate(this.x, this.y);
    const col = this.parryable ? PINK : this.color;
    const wob = 1 + Math.sin(t * 20) * 0.02;
    const drawArc = (r, lw, c) => {
      ctx.strokeStyle = c; ctx.lineWidth = lw;
      ctx.beginPath();
      if (this.gapAngle !== null) ctx.arc(0, 0, r * wob, this.gapAngle + this.gapWidth, this.gapAngle - this.gapWidth + TAU);
      else ctx.arc(0, 0, r * wob, 0, TAU);
      ctx.stroke();
    };
    drawArc(this.r, this.thickness + 8, INK);
    drawArc(this.r, this.thickness, col);
    drawArc(this.r, this.thickness * 0.3, 'rgba(255,255,255,0.5)');
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/** Cone blast from an origin: telegraph then active. */
export class Cone {
  constructor(o) {
    Object.assign(this, { x: 0, y: 0, angle: Math.PI, spread: 0.6, length: 900, telegraph: 0.7, duration: 0.6, age: 0, color: BURG, parryable: false, follow: null }, o);
    this.alive = true;
    this.fired = false;
  }
  get active() { return this.age >= this.telegraph && this.age < this.telegraph + this.duration; }
  update(dt, F) {
    this.age += dt;
    if (this.follow) { const p = this.follow(); this.x = p.x; this.y = p.y; }
    if (!this.fired && this.age >= this.telegraph) { this.fired = true; F.audio.playSfx('mouth'); F.cam.shake(10, 0.3, F.t); }
    if (this.age > this.telegraph + this.duration) this.alive = false;
  }
  hits(cx, cy, r) {
    if (!this.active) return false;
    const dx = cx - this.x, dy = cy - this.y;
    const d = Math.hypot(dx, dy);
    if (d - r > this.length) return false;
    let a = Math.atan2(dy, dx) - this.angle;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    const extra = d > 1 ? Math.asin(Math.min(1, r / d)) : Math.PI;
    return Math.abs(a) < this.spread / 2 + extra;
  }
  onParry() {}
  render(ctx, t, F) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    const L = this.length;
    if (this.age < this.telegraph) {
      const k = this.age / this.telegraph;
      ctx.globalAlpha = 0.18 + 0.3 * k;
      ctx.fillStyle = this.color;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, L * (0.5 + 0.5 * k), -this.spread / 2, this.spread / 2); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = this.color; ctx.lineWidth = 4; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -t * 200;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, L, -this.spread / 2, this.spread / 2); ctx.closePath(); ctx.stroke();
    } else if (this.active) {
      const k = (this.age - this.telegraph) / this.duration;
      ctx.globalAlpha = 0.85 * (1 - k * 0.4);
      const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, L);
      grad.addColorStop(0, '#FFFFFF'); grad.addColorStop(0.3, this.color); grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, L, -this.spread / 2, this.spread / 2); ctx.closePath(); ctx.fill();
      // sound-wave arcs
      ctx.strokeStyle = CREAM; ctx.lineWidth = 6;
      for (let i = 0; i < 6; i++) {
        const rr = ((t * 900 + i * L / 6) % L);
        ctx.globalAlpha = 0.8 * (1 - rr / L);
        ctx.beginPath(); ctx.arc(0, 0, rr, -this.spread / 2, this.spread / 2); ctx.stroke();
      }
    }
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/** Wave travelling across a lane (ground floor wave, rolling drumsticks, air lane). */
export class LaneWave {
  constructor(o) {
    Object.assign(this, { x: W + 200, y: null, height: 120, width: 140, dir: -1, speed: 520, color: TEAL, style: 'wave', parryable: false, age: 0 }, o);
    this.alive = true;
  }
  update(dt, F) {
    this.age += dt;
    if (this.y === null) this.y = F.ground;
    this.x += this.dir * this.speed * dt;
    if (this.x < -400 || this.x > W + 400) this.alive = false;
  }
  hits(cx, cy, r) { return this.y !== null && circleRect(cx, cy, r, this.x - this.width / 2, this.y - this.height, this.width, this.height); }
  onParry(F) { this.alive = false; }
  render(ctx, t, F) {
    if (this.y === null) this.y = F.ground;
    ctx.save();
    ctx.translate(this.x, this.y);
    const col = this.parryable ? PINK : this.color;
    if (this.style === 'sticks') {
      // two rolling drumsticks
      ctx.rotate(-this.dir * t * 12);
      drawOutlined(ctx, col, () => { ctx.beginPath(); ctx.roundRect(-this.width / 2, -this.height * 0.15, this.width, this.height * 0.3, 12); });
      ctx.rotate(Math.PI / 2);
      drawOutlined(ctx, col, () => { ctx.beginPath(); ctx.roundRect(-this.width / 2, -this.height * 0.15, this.width, this.height * 0.3, 12); });
    } else {
      const h = this.height, w = this.width;
      drawOutlined(ctx, col, () => {
        ctx.beginPath();
        ctx.moveTo(-w, 0);
        for (let i = 0; i <= 12; i++) {
          const xx = -w + (2 * w) * (i / 12);
          const env = Math.sin((i / 12) * Math.PI);
          const yy = -h * env * (0.7 + 0.3 * Math.sin(t * 25 + i * 1.7));
          ctx.lineTo(xx, yy);
        }
        ctx.lineTo(w, 0); ctx.closePath();
      });
    }
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/**
 * Vocalist's giant mouth: a ground-level hazard travelling left<->right.
 * It damages the player on overlap UNLESS the pass-through window is open —
 * the mouth periodically yawns wide (glowing) on the beat cycle; the player
 * must time their crossing to that window.
 */
export class TravelingMouth {
  constructor(o) {
    Object.assign(this, {
      x: W - 300, dir: -1, speed: 260, width: 380, height: 300, cycleBeats: 2,
      openStart: 0.45, openEnd: 0.95, life: 12, age: 0, color: BURG, bounce: true, parryable: false,
    }, o);
    this.alive = true;
    this.open = 0; // 0..1 how far open
    this.window = false;
  }
  update(dt, F) {
    this.age += dt;
    this.x += this.dir * this.speed * dt;
    const L = F.arenaL + this.width / 2, R = F.arenaR - this.width / 2;
    if (this.bounce) {
      if (this.x < L) { this.x = L; this.dir = 1; }
      if (this.x > R) { this.x = R; this.dir = -1; }
    }
    const cyc = (F.beat.beats() / this.cycleBeats) % 1;
    const wasOpen = this.window;
    this.window = cyc >= this.openStart && cyc < this.openEnd;
    if (this.window && !wasOpen) F.audio.playSfx('mouth', { vol: 0.5 });
    const target = this.window ? 1 : 0.15 + Math.abs(Math.sin(F.t * 9)) * 0.12;
    this.open += (target - this.open) * Math.min(1, dt * 14);
    // frame sheet (8 frames, closed -> open -> closed): 1-based frames 4-6 are the glowing
    // pass-through window. Lips chatter (0/1) while closed, snap open (2,3) just before the
    // window, glow (4/5) inside it, and close (3,2,1) after.
    const chatter = Math.floor(F.t * 7) % 2;
    let f;
    if (this.window) {
      const k = (cyc - this.openStart) / Math.max(1e-3, this.openEnd - this.openStart);
      f = k < 0.12 || k > 0.88 ? 3 : 4 + (Math.floor(F.t * 10) % 2);
    } else {
      const pre = (this.openStart - cyc + 1) % 1;       // time until the window opens (cycles)
      const post = (cyc - this.openEnd + 1) % 1;        // time since it closed
      if (pre < 0.06) f = 2; else if (post < 0.05) f = 2; else if (post < 0.1) f = 1; else f = chatter;
    }
    this.frame = f;
    if (this.age > this.life || (!this.bounce && (this.x < -400 || this.x > W + 400))) this.alive = false;
  }
  hits(cx, cy, r) {
    if (this.window) return false;
    return circleRect(cx, cy, r, this.x - this.width / 2, this.gy - this.height, this.width, this.height);
  }
  onParry() {}
  render(ctx, t, F) {
    this.gy = F.ground;
    ctx.save();
    ctx.translate(this.x, F.ground);
    const w = this.width, h = this.height;
    if (F.assets.has('vocalist_mouth_sheet')) {
      // hand-picked frame sheet: frame index follows how far open the mouth is
      const f = this.frame || 0;
      if (f >= 3) {
        // pass-through glow spilling on the floor
        ctx.save();
        ctx.globalAlpha = 0.35 + F.beat.pulse(t) * 0.3;
        const g = ctx.createRadialGradient(0, -h * 0.45, 20, 0, -h * 0.45, w * 0.9);
        g.addColorStop(0, '#FFE9A0'); g.addColorStop(1, 'rgba(255,233,160,0)');
        ctx.fillStyle = g;
        ctx.fillRect(-w, -h * 1.5, w * 2, h * 1.7);
        ctx.restore();
      }
      F.assets.draw(ctx, 'vocalist_mouth_sheet', 0, 6, { frame: f, flip: this.dir < 0, fit: [w * 1.15, h * 1.35], pivot: [0.5, 1] });
      ctx.restore();
      return;
    }
    const gap = h * (0.12 + this.open * 0.75);
    // glow when window open
    if (this.open > 0.5) {
      ctx.save();
      ctx.globalAlpha = (this.open - 0.5) * 2 * (0.6 + F.beat.pulse(t) * 0.4);
      const g = ctx.createRadialGradient(0, -h / 2, 20, 0, -h / 2, w * 0.8);
      g.addColorStop(0, '#FFF3B0'); g.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-w, -h * 1.4, w * 2, h * 1.6);
      ctx.restore();
    }
    // lips outline
    const lipTop = -h, lipBot = 0;
    const midY = -h / 2;
    drawOutlined(ctx, this.color, () => {
      ctx.beginPath();
      ctx.moveTo(-w / 2, midY);
      ctx.quadraticCurveTo(-w / 4, lipTop, 0, lipTop + 20);
      ctx.quadraticCurveTo(w / 4, lipTop, w / 2, midY);
      ctx.quadraticCurveTo(w / 4, lipBot, 0, lipBot - 8);
      ctx.quadraticCurveTo(-w / 4, lipBot, -w / 2, midY);
      ctx.closePath();
    });
    // mouth interior (throat)
    ctx.fillStyle = this.window ? '#FFE9A0' : '#2A0A10';
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 30, midY);
    ctx.quadraticCurveTo(0, midY - gap / 2 - 10, w / 2 - 30, midY);
    ctx.quadraticCurveTo(0, midY + gap / 2 + 10, -w / 2 + 30, midY);
    ctx.closePath(); ctx.fill();
    // teeth
    ctx.fillStyle = CREAM; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const tx = -w / 2 + 50 + (w - 100) * (i / (n - 1));
      const tw = 28, th = 26 + Math.sin(i * 1.3) * 6;
      const env = Math.sin((i / (n - 1)) * Math.PI) * gap / 2;
      ctx.beginPath(); ctx.rect(tx - tw / 2, midY - env - 4, tw, th); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.rect(tx - tw / 2, midY + env - th + 4, tw, th); ctx.fill(); ctx.stroke();
    }
    // window indicator ring above the mouth
    const cyc = (F.beat.beats() / this.cycleBeats) % 1;
    ctx.save();
    ctx.translate(0, -h - 60);
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.stroke();
    ctx.strokeStyle = this.window ? '#FFE9A0' : PINK; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, 30, -Math.PI / 2, -Math.PI / 2 + cyc * TAU); ctx.stroke();
    ctx.fillStyle = this.window ? '#FFE9A0' : 'rgba(255,255,255,0.15)';
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/** Convenience factory used by boss pattern generators. */
export const make = {
  projectile: (o) => new Projectile(o),
  groundSlam: (o) => new GroundSlam(o),
  verticalBolt: (o) => new VerticalBolt(o),
  ring: (o) => new Ring(o),
  cone: (o) => new Cone(o),
  laneWave: (o) => new LaneWave(o),
  travelingMouth: (o) => new TravelingMouth(o),
};
