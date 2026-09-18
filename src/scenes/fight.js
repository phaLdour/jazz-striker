import { W, H } from '../engine/canvas.js';
import { Player, updateShots, renderShots } from '../engine/player.js';
import { BossController } from '../engine/bossctl.js';
import { Particles } from '../engine/particles.js';
import { Parallax, stageLayers } from '../engine/parallax.js';
import { Camera } from '../engine/camera.js';
import { Hud } from '../ui/hud.js';
import { BOSSES } from '../bosses/index.js';
import { RNG, noise1, hashNoise } from '../engine/rng.js';
import { text, C } from '../ui/deco.js';
import { circleRect } from '../engine/attacks.js';
import stagesData from '../data/stages.json';

const INTRO_TIME = 2.2;

/**
 * The fight. This object doubles as the "F" context handed to the player,
 * boss controller and hazards.
 */
export class FightScene {
  constructor() {
    this.arenaL = 120;
    this.arenaR = W - 120;
  }
  enter({ bossId = 'axeman', mode = 'story', rushIndex = 0 } = {}) {
    const g = this.game;
    this.bossId = bossId;
    this.mode = mode;
    this.rushIndex = rushIndex;
    this.def = BOSSES[bossId];
    this.stage = stagesData.stages[bossId];
    this.ground = this.stage.ground;
    this.t = g.loop.t;
    this.beat = g.beat;
    this.audio = g.audio;
    this.assets = g.assets;
    this.postfx = g.postfx;
    this.rng = new RNG('fight:' + bossId + ':' + g.save.boss(bossId).attempts);
    this.cam = new Camera();
    this.particles = new Particles('fx:' + bossId);
    this.parallax = new Parallax(stageLayers(bossId, { ground: this.ground, layers: this.stage.layers, bottom: this.stage.bgBottom }));
    this.hud = new Hud(g);
    this.hazards = [];
    this.shots = [];
    this.player = new Player(this);
    this.boss = new BossController(this.def, this);
    this.state = 'intro';
    this.stateTime = 0;
    this.hitstop = 0;
    this.phaseBanner = 0;
    this.superBlast = null;
    this.paused = false;
    this.stats = { bossId, startT: this.t, time: 0, parries: 0, onBeatParries: 0, hits: 0, onBeatHits: 0, shots: 0, supers: 0, damageTaken: 0, hpLeft: 3 };
    this.player.controlsLocked = true;
    g.save.markAttempt(bossId);
    g.beat.clearListeners();
    g.beat.setBpm(this.def.bpm, this.t);
    g.beat.onBeat((i) => this._onBeat(i));
    g.audio.playMusic(this.stage.music, g.beat, this.t);
    this.beatFlash = 0;
  }
  exit() {
    this.game.audio.stopMusic();
    this.game.beat.clearListeners();
    this.game.loop.paused = false;
  }

  _onBeat(i) {
    this.audio.tick(i % 4 === 0);
    this.beatFlash = 1;
    if (this.state === 'fight' && i % 2 === 0) {
      this.particles.emit('note', this.boss.x + (this.rng.next() - 0.5) * 100, this.boss.y - 420, { count: 1, sizeMin: 8, sizeMax: 14, lifeMin: 1, lifeMax: 1.6 });
    }
  }

  onPhaseTransitionStart(boss) {
    for (const h of this.hazards) if (h.alive) { h.alive = false; }
    this.hazards.length = 0;
    this.postfx.paletteFlash(this.stage.flash, 0.85, 0.5, this.t);
    this.cam.targetZoom = 1.28;
    this.cam.focusX = boss.x; this.cam.focusY = boss.y - 250;
    this.cam.shake(10, 0.4, this.t);
    this.phaseBanner = 1.4;
    this.audio.playSfx('phase');
    this.player.invulnUntil = Math.max(this.player.invulnUntil, this.t + 1.8);
    this.particles.emit('confetti', boss.x, boss.y - 300, { count: 30, speedMin: 200, speedMax: 700 });
  }
  onPhaseTransitionEnd() {
    this.cam.targetZoom = 1;
    this.cam.focusX = W / 2; this.cam.focusY = H / 2;
  }

  update(dt, t) {
    const g = this.game, input = g.input;
    this.t = t;
    // pause
    if (input.pressed('pause') && (this.state === 'fight' || this.state === 'intro')) {
      this.paused = !this.paused;
      if (this.paused) this.audio.pauseMusic(); else this.audio.resumeMusic();
    }
    if (this.paused) {
      if (input.pressed('back') && !input.pressed('pause')) { /* Esc toggles */ }
      if (input.pressed('shoot')) { this.paused = false; g.scenes.go('map', { mode: this.mode }, { type: 'iris' }); }
      return;
    }
    if (this.hitstop > 0) { this.hitstop -= dt; this.beat.update(t); return; }
    this.stateTime += dt;
    if (this.phaseBanner > 0) this.phaseBanner -= dt;
    if (this.beatFlash > 0) this.beatFlash -= dt * 4;
    this.cam.update(dt, t);
    if (this.state !== 'win' && this.boss.state !== 'phase') this.cam.x += ((this.player.x - W / 2) * 0.06 - this.cam.x) * Math.min(1, dt * 3);

    switch (this.state) {
      case 'intro':
        if (this.stateTime >= INTRO_TIME) { this.state = 'fight'; this.stateTime = 0; this.player.controlsLocked = false; }
        this.player.update(dt, this, input);
        this.boss.update(dt, this);
        break;
      case 'fight':
        this.stats.time = t - this.stats.startT - INTRO_TIME;
        this.player.update(dt, this, input);
        this.boss.update(dt, this);
        this._updateHazards(dt);
        updateShots(dt, this);
        this._collide();
        if (this.boss.state === 'dead') { this._win(); }
        else if (this.player.dead) { this.state = 'dead'; this.stateTime = 0; this.cam.targetZoom = 1.2; this.cam.focusX = this.player.x; this.cam.focusY = this.player.y - 100; }
        break;
      case 'win':
        this.player.update(dt, this, input);
        this.boss.update(dt, this);
        this._updateHazards(dt);
        if (Math.floor(t * 8) !== Math.floor((t - dt) * 8)) this.particles.emit('confetti', this.rng.range(200, W - 200), -20, { count: 6, dir: Math.PI / 2, spread: 0.5, speedMin: 100, speedMax: 300, lifeMin: 2, lifeMax: 3 });
        if (this.stateTime > 2.8) {
          this.state = 'done';
          g.scenes.go('results', { stats: this.stats, mode: this.mode, rushIndex: this.rushIndex }, { type: 'fade', dur: 0.8 });
        }
        break;
      case 'dead':
        this.player.update(dt, this, input);
        this.boss.update(dt, this);
        this._updateHazards(dt);
        if (this.stateTime > 1.8) {
          this.state = 'done';
          g.scenes.go('death', { bossId: this.bossId, progress: 1 - this.boss.hpRatio, phase: this.boss.phaseIndex, mode: this.mode, rushIndex: this.rushIndex, phases: this.def.phases }, { type: 'fade', dur: 0.9 });
        }
        break;
    }
    this.particles.update(dt);
    this.beat.update(t);
    this.audio.update(t, this.beat);
  }

  _win() {
    this.state = 'win';
    this.stateTime = 0;
    this.stats.hpLeft = this.player.hp;
    this.stats.time = this.t - this.stats.startT - INTRO_TIME;
    for (const h of this.hazards) h.alive = false;
    this.player.controlsLocked = true;
    this.player.invulnUntil = Infinity;
    this.cam.targetZoom = 1.18; this.cam.focusX = this.boss.x; this.cam.focusY = this.boss.y - 220;
    this.postfx.paletteFlash('#F3E9D2', 0.9, 0.6, this.t);
    this.audio.playSfx('win');
    this.hud.popup(this.game.i18n.t('hud.knockout'), W / 2, H / 2 - 100, this.t, C.gold);
    this.particles.emit('inkSplat', this.boss.x, this.boss.y - 250, { count: 6, sizeMin: 30, sizeMax: 60 });
  }

  _updateHazards(dt) {
    for (const h of this.hazards) if (h.alive) h.update(dt, this);
    this.hazards = this.hazards.filter((h) => h.alive);
  }

  _collide() {
    const p = this.player;
    if (p.dead) return;
    const c = p.hurtCircle;
    // hazards
    for (const h of this.hazards) {
      if (!h.alive) continue;
      if (h.hits(c.x, c.y, c.r)) {
        if (p.hurt(this)) { if (h.onHit) h.onHit(this); break; }
      }
    }
    // boss body contact
    if (this.boss.state !== 'dead' && this.boss.state !== 'phase') {
      const b = this.boss.hitbox();
      const shrink = 40;
      if (circleRect(c.x, c.y, c.r * 0.8, b.x + shrink, b.y + shrink, b.w - shrink * 2, b.h - shrink)) p.hurt(this);
    }
  }

  render(ctx, t) {
    const g = this.game;
    // sky
    ctx.fillStyle = this.stage.skyColor;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    this.cam.apply(ctx);
    this.parallax.render(ctx, this.assets, this.cam, t, this.beat);
    this._ambient(ctx, t);
    // ground line
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(-200, this.ground, W + 400, 6);
    // beat pulse on the floor
    ctx.save();
    ctx.globalAlpha = 0.18 * this.beat.pulse(t, 3);
    ctx.fillStyle = C.gold;
    ctx.fillRect(-200, this.ground - 8, W + 400, 8);
    ctx.restore();

    this.boss.render(ctx, this);
    for (const h of this.hazards) if (h.alive) h.render(ctx, t, this);
    this.player.render(ctx, this);
    renderShots(ctx, this);
    if (this.superBlast) this._renderSuper(ctx, t);
    this.particles.render(ctx);
    if (g.admin.debug) this.hud.renderDebug(ctx, this);
    ctx.restore();

    this.hud.render(ctx, t, this);
    if (this.paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H);
      text(ctx, g.i18n.t('hud.paused'), W / 2, H / 2 - 40, { size: 80, color: C.gold, align: 'center', font: g.i18n.displayFont, stroke: C.ink });
      text(ctx, g.i18n.t('common.controls'), W / 2, H / 2 + 50, { size: 24, color: C.cream, align: 'center', font: g.i18n.font, weight: 'normal' });
      text(ctx, g.i18n.t('hud.pauseHint'), W / 2, H / 2 + 100, { size: 22, color: C.cream, align: 'center', alpha: 0.7, font: g.i18n.font });
    }
  }

  _renderSuper(ctx, t) {
    const s = this.superBlast;
    const k = (t - s.t0) / 0.9;
    if (k > 1) { this.superBlast = null; return; }
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(s.dir, 1);
    ctx.globalAlpha = 1 - k;
    const L = 2400 * Math.min(1, k * 3);
    const spread = 0.5;
    const grad = ctx.createLinearGradient(0, 0, L, 0);
    grad.addColorStop(0, '#FFFFFF'); grad.addColorStop(0.4, C.gold); grad.addColorStop(1, 'rgba(201,162,39,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L, -L * spread); ctx.lineTo(L, L * spread); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const rr = (i / 8 + k) % 1 * L;
      ctx.strokeStyle = C.cream; ctx.lineWidth = 8; ctx.globalAlpha = (1 - k) * (1 - i / 8);
      ctx.beginPath(); ctx.arc(0, 0, rr, -spread, spread); ctx.stroke();
    }
    ctx.restore();
  }

  /** Stage-specific ambient FX, deterministic in t. */
  _ambient(ctx, t) {
    ctx.save();
    switch (this.bossId) {
      case 'axeman': { // rain
        ctx.strokeStyle = 'rgba(200,220,255,0.28)'; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 90; i++) {
          const sp = 900 + hashNoise(i, 1) * 500;
          const x = ((hashNoise(i, 2) * (W + 400)) - 200 + t * 120) % (W + 400) - 200;
          const y = ((hashNoise(i, 3) * H) + t * sp) % (H + 100) - 50;
          ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 28);
        }
        ctx.stroke();
        // neon sign flicker
        const flick = hashNoise(Math.floor(t * 10), 9) > 0.1 ? 1 : 0.3;
        if (!this.stage.layers) text(ctx, 'AXE', 1500, 240, { size: 120, color: `rgba(255,60,90,${0.85 * flick})`, align: 'center', font: 'Impact, "Arial Black", sans-serif', shadow: `rgba(255,60,90,${0.25 * flick})`, shadowDx: 0, shadowDy: 0 });
        break;
      }
      case 'guitarist': { // lightning flashes in the sky
        const f = hashNoise(Math.floor(t * 6), 4);
        if (f > 0.92) { ctx.fillStyle = `rgba(200,225,255,${(f - 0.92) * 4})`; ctx.fillRect(-200, 0, W + 400, this.ground); }
        break;
      }
      case 'drummer': { // spinning stage lights
        for (let i = 0; i < 3; i++) {
          const a = t * 0.8 + i * 2.1;
          ctx.fillStyle = `rgba(255,220,120,0.06)`;
          ctx.beginPath(); ctx.moveTo(W / 2, -50); ctx.lineTo(W / 2 + Math.cos(a) * 1400 - 200, this.ground); ctx.lineTo(W / 2 + Math.cos(a) * 1400 + 200, this.ground); ctx.closePath(); ctx.fill();
        }
        break;
      }
      case 'bassist': { // fog bands
        for (let i = 0; i < 4; i++) {
          const y = this.ground - 40 - i * 70;
          const x = noise1(t * 0.2 + i, 7) * 200;
          ctx.fillStyle = `rgba(200,215,220,${0.08 - i * 0.015})`;
          ctx.beginPath(); ctx.ellipse(W / 2 + x, y, 1300, 60 + i * 20, 0, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'vocalist': { // sweeping spotlights
        for (let i = 0; i < 2; i++) {
          const a = Math.sin(t * 0.5 + i * 3) * 500;
          ctx.fillStyle = 'rgba(255,240,200,0.07)';
          ctx.beginPath(); ctx.moveTo(400 + i * 1100, -50); ctx.lineTo(W / 2 + a - 220, this.ground); ctx.lineTo(W / 2 + a + 220, this.ground); ctx.closePath(); ctx.fill();
        }
        break;
      }
    }
    ctx.restore();
  }
}
