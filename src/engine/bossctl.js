import { createRig } from './puppet.js';
import { make } from './attacks.js';

/**
 * Runs a boss definition (see src/bosses/*.js): phases, weighted attack
 * selection, beat-scheduled attack generators, phase transitions, damage.
 *
 * Attack generators receive a context `A` and `yield <beats>` to wait; the
 * wait is scheduled against the beat grid (accumulated from the attack's
 * start beat) so patterns never drift off the music.
 */
export class BossController {
  constructor(def, F) {
    this.def = def;
    this.F = F;
    this.id = def.id;
    this.maxHp = def.maxHp;
    this.hp = def.maxHp;
    this.x = def.x ?? 1450;
    this.y = F.ground;
    this.baseY = F.ground;
    this.puppet = createRig(def.id, def.rig || {});
    this.puppet.bpm = def.bpm;
    this.phaseIndex = 0;
    this.state = 'idle';       // idle | attack | phase | dead
    this.stateTime = 0;
    this.gen = null;
    this.waitUntil = 0;
    this.attackStart = 0;
    this.currentAttack = null;
    this.lastAttack = null;
    this.cooldownUntil = 0;
    this.hitFlash = 0;
    this.invuln = false;
    this.move = null;          // {x0, x1, t0, t1, arc}
    this.rng = F.rng.fork('boss:' + def.id);
    this.clip = 'bossIdle';
    this.clipUntil = 0;
    this.hits = 0;
    this.deathTime = 0;
    this.facingLeft = true;
    this.phaseFlashDone = false;
  }

  get phase() { return this.def.phases[this.phaseIndex]; }
  get hpRatio() { return Math.max(0, this.hp / this.maxHp); }

  hitbox() {
    const hw = (this.def.hurt?.w ?? 240) / 2, h = this.def.hurt?.h ?? 460;
    return { x: this.x - hw, y: this.y - h, w: hw * 2, h };
  }

  setClip(name, beats = 0) {
    this.clip = name;
    this.clipUntil = beats > 0 ? this.F.t + beats * this.F.beat.beatLen : Infinity;
    this.puppet.setClip(name, this.F.t);
  }

  /** Move the boss to x over `beats`; arc>0 makes it a jump. */
  moveTo(x, beats, arc = 0) {
    const t = this.F.t;
    this.move = { x0: this.x, x1: x, t0: t, t1: t + beats * this.F.beat.beatLen, arc };
  }

  instrumentPos() { return this.puppet.bonePos('instrument'); }
  headPos() { return this.puppet.bonePos('head'); }

  damage(amount, onBeat) {
    if (this.state === 'dead' || this.state === 'phase' || this.invuln) return false;
    this.hp -= amount;
    this.hits++;
    this.hitFlash = 0.08;
    if (this.hp <= 0) { this.hp = 0; this.die(); }
    return true;
  }

  die() {
    this.state = 'dead';
    this.stateTime = 0;
    this.gen = null;
    this.move = null;
    this.setClip('bossDeath');
    this.deathTime = this.F.t;
  }

  _startAttack() {
    const list = this.phase.attacks;
    let pool = list.filter((a) => a !== this.lastAttack);
    if (!pool.length) pool = list;
    let total = pool.reduce((s, a) => s + (a.weight || 1), 0);
    let r = this.rng.next() * total;
    let chosen = pool[pool.length - 1];
    for (const a of pool) { r -= a.weight || 1; if (r <= 0) { chosen = a; break; } }
    this.lastAttack = chosen;
    this.currentAttack = chosen.name;
    this.state = 'attack';
    this.stateTime = 0;
    this.attackStart = this.F.t;
    this.waitUntil = this.F.t;
    const A = this._context();
    this.gen = chosen.run(A);
  }

  _context() {
    const F = this.F;
    const boss = this;
    return {
      F, boss, make, rng: this.rng, beat: F.beat, get t() { return F.t; },
      get player() { return F.player; }, ground: F.ground, arenaL: F.arenaL, arenaR: F.arenaR,
      spawn: (h) => { F.hazards.push(h); return h; },
      beatLen: F.beat.beatLen,
      dirToPlayer: () => (F.player.x < boss.x ? -1 : 1),
      phaseIndex: this.phaseIndex,
    };
  }

  update(dt, F) {
    this.stateTime += dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    const t = F.t;

    if (this.state === 'dead') {
      this.puppet.tint = null;
      this._updatePuppet(F);
      return;
    }

    // Phase change check
    const ph = this.phase;
    if (this.state !== 'phase' && this.phaseIndex < this.def.phases.length - 1 && this.hpRatio <= ph.until) {
      this.state = 'phase';
      this.stateTime = 0;
      this.gen = null;
      this.move = null;
      this.currentAttack = null;
      F.onPhaseTransitionStart(this);
      this.setClip('bossWindup');
    }

    if (this.state === 'phase') {
      if (this.stateTime >= 1.6) {
        this.phaseIndex++;
        this.state = 'idle';
        this.stateTime = 0;
        this.cooldownUntil = t + F.beat.beatLen;
        this.setClip('bossIdle');
        F.onPhaseTransitionEnd(this);
      }
      this._updatePuppet(F);
      return;
    }

    // Movement
    if (this.move) {
      const m = this.move;
      const k = m.t1 > m.t0 ? Math.min(1, (t - m.t0) / (m.t1 - m.t0)) : 1;
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      this.x = m.x0 + (m.x1 - m.x0) * e;
      this.y = this.baseY - Math.sin(k * Math.PI) * m.arc;
      if (k >= 1) { this.move = null; this.y = this.baseY; if (m.arc) { F.cam.shake(10, 0.2, t); F.particles.emit('dust', this.x, this.y, { count: 14, spread: Math.PI, speedMin: 100, speedMax: 400 }); } }
    }

    if (this.state === 'idle') {
      if (t >= this.cooldownUntil && F.state === 'fight') this._startAttack();
    }
    if (this.state === 'attack' && this.gen) {
      // resume generator when its wait elapsed
      let guard = 0;
      while (t >= this.waitUntil && guard++ < 20) {
        const r = this.gen.next();
        if (r.done) {
          this.gen = null;
          this.state = 'idle';
          this.stateTime = 0;
          const cd = this.lastAttack.cooldown ?? 1;
          this.cooldownUntil = this.waitUntil + cd * F.beat.beatLen;
          if (this.clipUntil === Infinity) this.setClip('bossIdle');
          break;
        }
        const beats = typeof r.value === 'number' ? r.value : 0;
        this.waitUntil += beats * F.beat.beatLen;
        if (beats <= 0) break;   // yield 0 = next frame
      }
    }
    if (this.clipUntil !== Infinity && t >= this.clipUntil) { this.setClip('bossIdle'); }
    this._updatePuppet(F);
  }

  _updatePuppet(F) {
    const p = this.puppet;
    p.x = this.x;
    p.y = this.y;
    this.facingLeft = F.player.x < this.x;
    p.mirror = this.facingLeft;
    p.tint = this.hitFlash > 0 ? 'rgba(255,255,255,0.75)' : null;
    if (this.state === 'dead') p.setClip('bossDeath', this.deathTime);
    p.update(F.t, F.beat.phase(F.t));
  }

  render(ctx, F) {
    // shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    const lift = Math.max(0, this.baseY - this.y);
    ctx.beginPath(); ctx.ellipse(this.x, this.baseY + 6, 140 * (1 - lift / 800), 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    const alpha = this.state === 'dead' ? Math.max(0, 1 - Math.max(0, this.stateTime - 1.2) / 1.2) : 1;
    this.puppet.render(ctx, F.assets, { alpha });
  }
}
