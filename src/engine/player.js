import { createRig } from './puppet.js';
import { circleCircle } from './attacks.js';
import { PINK, GOLD } from './attacks.js';

const GRAVITY = 3400;
const JUMP_V = -1420;
const JUMP_CUT = -520;
const RUN = 560;
const DASH_SPEED = 1500;
const DASH_TIME = 0.2;
const DASH_CD = 0.45;
const SHOT_INTERVAL = 0.11;
const INVULN = 1.4;
const HURT_FRAMES = 0.45;

/** Striker. Run, variable jump, dash (i-frames), hold-to-shoot, parry, super. */
export class Player {
  constructor(F) {
    this.F = F;
    this.x = 380;
    this.y = F.ground;
    this.vx = 0; this.vy = 0;
    this.onGround = true;
    this.facing = 1;
    this.hp = 3;
    this.cards = 0;
    this.invulnUntil = 0;
    this.dashUntil = 0;
    this.dashCdUntil = 0;
    this.dashDir = 1;
    this.airDashUsed = false;
    this.shotTimer = 0;
    this.hurtUntil = 0;
    this.superUntil = 0;
    this.dead = false;
    this.deathTime = 0;
    this.hitFlash = 0;
    this.judgeFlash = 0;
    this.hurtR = 44;
    this.hurtY = 70;      // hurt-circle centre above the feet
    this.puppet = createRig('striker', { height: 260, scale: 0.56, hat: true, instrument: { w: 170, h: 60, pivot: [0.15, 0.5], x: 10, y: 10, rot: -0.2 } });
    this.controlsLocked = false;
    this.landedAt = -1;
  }

  get invulnerable() { return this.F.t < this.invulnUntil || this.F.t < this.dashUntil || this.F.t < this.superUntil || this.F.game.admin.invincible; }
  get dashing() { return this.F.t < this.dashUntil; }
  get hurtCircle() { return { x: this.x, y: this.y - this.hurtY, r: this.hurtR }; }

  update(dt, F, input) {
    const t = F.t;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.judgeFlash > 0) this.judgeFlash -= dt * 1.5;
    const p = this.puppet;
    if (this.dead) {
      p.setClip('death', this.deathTime);
      this._sync(F);
      return;
    }
    const locked = this.controlsLocked || t < this.hurtUntil || t < this.superUntil;
    const ax = locked ? 0 : input.axisX();
    const up = !locked && input.down('up');

    // ---- dash ----
    if (!locked && input.pressed('dash') && t >= this.dashCdUntil && (this.onGround || !this.airDashUsed)) {
      this.dashUntil = t + DASH_TIME;
      this.dashCdUntil = t + DASH_TIME + DASH_CD;
      this.dashDir = ax !== 0 ? ax : this.facing;
      this.facing = this.dashDir;
      if (!this.onGround) this.airDashUsed = true;
      F.audio.playSfx('dash');
      F.particles.emit('dust', this.x, this.y, { count: 8, dir: Math.PI / 2 - this.dashDir * 1.2, spread: 0.8 });
    }
    if (this.dashing) {
      this.vx = this.dashDir * DASH_SPEED;
      this.vy = Math.min(this.vy, 0) * 0.2;
      if (Math.floor(t * 40) !== Math.floor((t - dt) * 40)) F.particles.emit('smoke', this.x, this.y - 60, { count: 1, sizeMin: 14, sizeMax: 20, color: '#F3E9D2' });
    } else {
      // ---- run ----
      const target = ax * RUN;
      const accel = this.onGround ? 14 : 8;
      this.vx += (target - this.vx) * Math.min(1, dt * accel);
      if (ax !== 0) this.facing = ax;
      // ---- jump / parry ----
      if (!locked && input.pressed('jump')) {
        if (this.onGround) {
          this.vy = JUMP_V;
          this.onGround = false;
          F.audio.playSfx('jump');
          F.particles.emit('dust', this.x, this.y, { count: 6, spread: Math.PI, speedMin: 60, speedMax: 200 });
        } else {
          this._tryParry(F);
        }
      }
      if (!locked && input.released('jump') && this.vy < JUMP_CUT) this.vy = JUMP_CUT;
      this.vy += GRAVITY * dt;
    }

    // ---- integrate ----
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y >= F.ground) {
      if (!this.onGround) {
        this.landedAt = t;
        F.particles.emit('dust', this.x, this.y, { count: 5, spread: Math.PI, speedMin: 40, speedMax: 160 });
      }
      this.y = F.ground; this.vy = 0; this.onGround = true; this.airDashUsed = false;
    } else this.onGround = false;
    this.x = Math.max(F.arenaL, Math.min(F.arenaR, this.x));

    // ---- shoot ----
    const shooting = !locked && input.down('shoot') && !this.dashing;
    this.shotTimer -= dt;
    if (shooting && this.shotTimer <= 0) {
      this.shotTimer = SHOT_INTERVAL;
      this._fire(F, up);
    }
    // ---- super ----
    if (!locked && input.pressed('super') && this.cards >= 3) this._super(F);

    // ---- clip ----
    if (t < this.superUntil) p.setClip('shoot', t, { kick: 0.25 });
    else if (t < this.hurtUntil) p.setClip('hit', this.hurtUntil - HURT_FRAMES);
    else if (this.dashing) p.setClip('dash', t);
    else if (!this.onGround) p.setClip(this.vy < 0 ? 'jump' : 'fall', t);
    else if (shooting) p.setClip('shoot', t, { moving: Math.abs(this.vx) > 40 });
    else if (Math.abs(this.vx) > 40 && ax !== 0) p.setClip('run', t);
    else p.setClip('idle', t);
    if (t >= this.hurtUntil && !(t < this.superUntil)) p.face = shooting ? 'shout' : 'neutral';
    this._sync(F);
  }

  _sync(F) {
    const p = this.puppet;
    p.x = this.x; p.y = this.y;
    p.mirror = this.facing < 0;
    const blink = F.t < this.invulnUntil && !this.dashing && Math.floor(F.t * 20) % 2 === 0;
    p.tint = this.hitFlash > 0 ? 'rgba(255,80,80,0.6)' : blink ? 'rgba(255,255,255,0.35)' : null;
    p.update(F.t, F.beat.phase(F.t));
  }

  _fire(F, up) {
    const onBeat = F.beat.isOnBeat(90, F.t);
    const from = this.puppet.bonePos('instrument');
    const dirX = up ? (Math.abs(this.vx) > 40 ? this.facing * 0.7 : 0) : this.facing;
    const dirY = up ? (Math.abs(this.vx) > 40 ? -0.7 : -1) : 0;
    const speed = 1500;
    F.shots.push({ x: from.x + this.facing * 30, y: from.y - 6, vx: dirX * speed, vy: dirY * speed, r: onBeat ? 22 : 16, dmg: onBeat ? 9 : 6, onBeat, age: 0, alive: true, rot: 0 });
    F.stats.shots++;
    F.audio.playSfx(onBeat ? 'shoot_beat' : 'shoot', { vol: 0.5 });
    F.particles.emit('note', from.x + this.facing * 40, from.y - 10, { count: onBeat ? 2 : 1, dir: -Math.PI / 2 + this.facing * 0.5, spread: 1, sizeMin: 6, sizeMax: 12, pink: onBeat });
  }

  _tryParry(F) {
    const c = { x: this.x, y: this.y - this.hurtY, r: this.hurtR + 34 };
    for (const h of F.hazards) {
      if (!h.alive || !h.parryable) continue;
      if (h.hits(c.x, c.y, c.r)) {
        const onBeat = F.beat.isOnBeat(90, F.t);
        h.onParry(F);
        this.vy = -1050;
        this.airDashUsed = false;
        this.invulnUntil = Math.max(this.invulnUntil, F.t + 0.25);
        this.cards = Math.min(3, this.cards + (onBeat ? 1 : 0.5));
        F.stats.parries++;
        if (onBeat) { F.stats.onBeatParries++; this.judgeFlash = 1; }
        F.audio.playSfx('parry');
        F.cam.shake(6, 0.15, F.t);
        F.hud.popup(F.game.i18n.t('hud.parry'), this.x, this.y - 200, F.t, PINK);
        F.particles.emit('confetti', this.x, this.y - 100, { count: 14 });
        F.hitstop = 0.06;
        return true;
      }
    }
    return false;
  }

  _super(F) {
    this.cards = 0;
    this.superUntil = F.t + 1.0;
    F.stats.supers++;
    F.audio.playSfx('super');
    F.cam.shake(24, 0.6, F.t);
    F.postfx.paletteFlash('#F3E9D2', 0.9, 0.5, F.t);
    F.hitstop = 0.12;
    for (const h of F.hazards) { if (h.alive) { h.alive = false; F.particles.emit('note', h.x || this.x, h.y || this.y - 100, { count: 3, pink: true }); } }
    F.superBlast = { t0: F.t, x: this.x, y: this.y - 80, dir: this.facing };
    F.boss.damage(140, true);
    F.stats.hits += 4; F.stats.onBeatHits += 4;
    F.particles.emit('note', this.x, this.y - 100, { count: 30, spread: Math.PI * 2, speedMin: 200, speedMax: 700, sizeMin: 14, sizeMax: 30 });
  }

  /** Apply a hit. Returns true if damage taken. */
  hurt(F) {
    if (this.dead || this.invulnerable) return false;
    this.hp--;
    F.stats.damageTaken++;
    this.hitFlash = 0.15;
    this.invulnUntil = F.t + INVULN;
    this.hurtUntil = F.t + HURT_FRAMES;
    this.vx = -this.facing * 300;
    this.vy = Math.min(this.vy, -400);
    this.onGround = false;
    F.audio.playSfx('hit');
    F.cam.shake(16, 0.3, F.t);
    F.hitstop = 0.08;
    F.particles.emit('inkSplat', this.x, this.y - 80, { count: 3, sizeMin: 18, sizeMax: 30 });
    F.particles.emit('spark', this.x, this.y - 80, { count: 8, color: '#F3E9D2' });
    if (this.hp <= 0) { this.dead = true; this.deathTime = F.t; F.audio.playSfx('death'); }
    return true;
  }

  render(ctx, F) {
    // shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    const lift = Math.max(0, F.ground - this.y);
    ctx.beginPath(); ctx.ellipse(this.x, F.ground + 4, 60 * Math.max(0.3, 1 - lift / 700), 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (this.dashing) {
      // ghost trail
      for (let i = 1; i <= 3; i++) {
        this.puppet.x = this.x - this.dashDir * i * 30;
        this.puppet.render(ctx, F.assets, { alpha: 0.18 * (4 - i) / 3 });
      }
      this.puppet.x = this.x;
    }
    this.puppet.render(ctx, F.assets);
  }
}

/** Player shots: update, collide with boss, render. */
export function updateShots(dt, F) {
  const box = F.boss.hitbox();
  for (const s of F.shots) {
    s.age += dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.rot += dt * 10;
    if (s.x < -100 || s.x > 2100 || s.y < -200 || s.age > 2) s.alive = false;
    if (s.alive && F.boss.state !== 'dead' && s.x > box.x && s.x < box.x + box.w && s.y > box.y && s.y < box.y + box.h) {
      s.alive = false;
      if (F.boss.damage(s.dmg * (s.onBeat ? 1.5 : 1), s.onBeat)) {
        F.stats.hits++;
        if (s.onBeat) F.stats.onBeatHits++;
        F.audio.playSfx('boss_hit', { vol: 0.35 });
        F.particles.emit('spark', s.x, s.y, { count: s.onBeat ? 8 : 4, color: s.onBeat ? PINK : GOLD, dir: Math.atan2(s.vy, -s.vx), spread: 1.5 });
      }
    }
  }
  F.shots = F.shots.filter((s) => s.alive);
}

export function renderShots(ctx, F) {
  for (const s of F.shots) {
    ctx.save();
    ctx.translate(s.x, s.y);
    if (F.assets.has('fx_note_shot')) {
      const id = s.onBeat ? 'fx_note_shot_beat' : 'fx_note_shot';
      const dir = s.vx < 0 ? -1 : 1;
      const k = s.onBeat ? 0.5 : 0.4;
      F.assets.draw(ctx, id, 0, 0, { pivot: [0.5, 0.5], rot: Math.sin(s.rot) * 0.3 - (s.onBeat ? 0.7 : 0) * dir, scale: k, flip: dir < 0 });
      if (s.onBeat) F.assets.draw(ctx, id, 0, 0, { pivot: [0.5, 0.5], rot: Math.sin(s.rot) * 0.3 - 0.7 * dir, scale: k, flip: dir < 0, tint: 'rgba(233,90,150,0.75)' });
      ctx.restore(); continue;
    }
    ctx.rotate(Math.sin(s.rot) * 0.35);
    ctx.font = `bold ${s.r * 2.6}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = '#16130F';
    ctx.strokeText('♪', 0, 0);
    ctx.fillStyle = s.onBeat ? PINK : '#F3E9D2';
    ctx.fillText('♪', 0, 0);
    ctx.restore();
  }
}
