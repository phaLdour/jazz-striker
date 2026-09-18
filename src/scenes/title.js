import { W, H } from '../engine/canvas.js';
import { text, C, sunburst, spotlight } from '../ui/deco.js';
import { Particles } from '../engine/particles.js';

/** Title: logo (per-language image), "Press any key", club exterior background. */
export class TitleScene {
  enter() {
    this.particles = new Particles('title');
    this.entered = this.game.loop.t;
    this.game.beat.setBpm(104, this.game.loop.t);
    this.game.beat.clearListeners();
  }
  update(dt, t) {
    const g = this.game;
    g.beat.update(t);
    if (Math.floor(t * 3) !== Math.floor((t - dt) * 3)) this.particles.emit('note', 300 + ((t * 137) % 1300), H - 100, { count: 1, sizeMin: 10, sizeMax: 22, lifeMin: 2, lifeMax: 3.5, speedMin: 60, speedMax: 140 });
    this.particles.update(dt);
    if (g.input.anyPressed && t - this.entered > 0.3 && !g.scenes.busy) {
      g.audio.playSfx('ui_confirm');
      g.scenes.go('menu', {}, { type: 'iris', dur: 0.8 });
    }
  }
  render(ctx, t) {
    const g = this.game;
    const a = g.assets;
    // background: club exterior at night
    const bg = a.get('bg_title', W, H);
    ctx.drawImage(bg.img, 0, 0, W, H);
    if (bg.placeholder) {
      // dress the placeholder up a little: night gradient + skyline silhouette
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, 'rgba(10,12,30,0.9)'); grad.addColorStop(1, 'rgba(40,20,20,0.9)');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#0B0A08';
      for (let i = 0; i < 14; i++) { const bw = 90 + (i * 37) % 120, bh = 200 + (i * 91) % 400; ctx.fillRect(i * 140 - 40, H - bh, bw, bh); }
    }
    spotlight(ctx, 300, W / 2, H * 0.7, t, { phase: 0 });
    spotlight(ctx, W - 300, W / 2, H * 0.7, t, { phase: 2 });
    const lx = bg.placeholder ? W / 2 : 720;
    sunburst(ctx, lx, 330, 700, t, { rays: 32 });
    this.particles.render(ctx);
    // logo
    const logoId = `ui_logo_${g.i18n.lang}`;
    const pulse = 1 + g.beat.pulse(t, 4) * 0.03;
    if (a.has(logoId)) a.draw(ctx, logoId, lx, 330, { pivot: [0.5, 0.5], scale: pulse });
    else {
      ctx.save();
      ctx.translate(lx, 330); ctx.scale(pulse, pulse); ctx.rotate(-0.03);
      text(ctx, g.i18n.t('game.title'), 0, 0, { size: 150, color: C.gold, align: 'center', font: g.i18n.displayFont, stroke: C.ink, strokeWidth: 16, shadow: 'rgba(0,0,0,0.6)', shadowDx: 8, shadowDy: 10 });
      text(ctx, g.i18n.t('game.subtitle'), 0, 120, { size: 34, color: C.cream, align: 'center', font: g.i18n.font, weight: 'italic', stroke: C.ink, strokeWidth: 6 });
      ctx.restore();
    }
    const blink = Math.sin(t * 4) > -0.2;
    if (blink) text(ctx, g.i18n.t('title.press'), lx, H - 200, { size: 44, color: C.cream, align: 'center', font: g.i18n.displayFont, stroke: C.ink, strokeWidth: 8 });
    text(ctx, g.i18n.t('title.copyright'), W / 2, H - 60, { size: 20, color: C.cream, align: 'center', alpha: 0.5, font: g.i18n.font, weight: 'normal' });
  }
}
