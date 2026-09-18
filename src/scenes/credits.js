import { W, H } from '../engine/canvas.js';
import { text, C, backdrop, spotlight } from '../ui/deco.js';
import { createRig } from '../engine/puppet.js';
import { BOSSES, BOSS_ORDER } from '../bosses/index.js';

/** Scrolling credits with the whole cast idling on the beat. */
export class CreditsScene {
  enter() {
    const g = this.game;
    this.t0 = g.loop.t;
    g.beat.clearListeners();
    g.beat.setBpm(120, this.t0);
    this.cast = [createRig('striker', { scale: 0.5, height: 170 })];
    for (const id of BOSS_ORDER) this.cast.push(createRig(id, { ...(BOSSES[id].rig || {}), scale: (BOSSES[id].rig?.scale || 1) * 0.42, height: (BOSSES[id].rig?.height || 450) * 0.55 }));
    this.cast.forEach((p, i) => { p.x = 200 + i * 300; p.y = H - 120; p.setClip(i === 0 ? 'idle' : 'bossIdle', this.t0); });
  }
  update(dt, t) {
    const g = this.game;
    g.beat.update(t);
    const ph = g.beat.phase(t);
    for (const p of this.cast) p.update(t, ph);
    if (g.scenes.busy) return;
    if ((g.input.pressed('confirm') || g.input.pressed('back')) && t - this.t0 > 0.5) { g.audio.playSfx('ui_back'); g.scenes.go('menu', { selected: 3 }, { type: 'fade', dur: 0.6 }); }
  }
  render(ctx, t) {
    const g = this.game;
    backdrop(ctx, t, '#0F0D0A');
    for (let i = 0; i < 3; i++) spotlight(ctx, 300 + i * 660, 400 + i * 560, H, t, { alpha: 0.12, phase: i });
    const lines = ['credits.title', '', 'credits.line1', 'credits.line2', 'credits.line3', 'credits.line4', '', 'credits.line5'];
    const scroll = (t - this.t0) * 40;
    lines.forEach((k, i) => {
      const y = 700 - scroll + i * 70;
      if (y < -50 || y > H) return;
      const str = k ? g.i18n.t(k) : '';
      const title = k === 'credits.title';
      text(ctx, str, W / 2, y, { size: title ? 70 : 34, color: title ? C.gold : C.cream, align: 'center', font: title ? g.i18n.displayFont : g.i18n.font, stroke: C.ink, strokeWidth: 6, weight: title ? 'bold' : 'normal' });
    });
    ctx.fillStyle = '#0A0806'; ctx.fillRect(0, H - 120, W, 120);
    ctx.fillStyle = 'rgba(201,162,39,0.3)'; ctx.fillRect(0, H - 122, W, 3);
    for (const p of this.cast) p.render(ctx, g.assets);
    text(ctx, g.i18n.t('common.back') + ': Enter / Esc', W / 2, H - 30, { size: 20, color: C.cream, align: 'center', alpha: 0.5, font: g.i18n.font, weight: 'normal' });
  }
}
