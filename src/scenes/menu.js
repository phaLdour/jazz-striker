import { W, H } from '../engine/canvas.js';
import { text, C, panel, menuList, backdrop, spotlight } from '../ui/deco.js';
import { createHumanoidRig } from '../engine/puppet.js';

/** Main menu: Story / Boss Rush / Options / Credits in art-deco panels. */
export class MenuScene {
  enter({ selected = 0 } = {}) {
    this.sel = selected;
    this.items = ['menu.story', 'menu.rush', 'menu.options', 'menu.credits'];
    this.striker = createHumanoidRig('striker', { scale: 0.9 });
    this.striker.x = 1450; this.striker.y = H - 160;
    this.striker.setClip('idle', this.game.loop.t);
    this.game.beat.clearListeners();
  }
  update(dt, t) {
    const g = this.game, inp = g.input;
    g.beat.update(t);
    if (g.scenes.busy) return;
    if (inp.pressed('down')) { this.sel = (this.sel + 1) % this.items.length; g.audio.playSfx('ui_move'); }
    if (inp.pressed('up')) { this.sel = (this.sel + this.items.length - 1) % this.items.length; g.audio.playSfx('ui_move'); }
    const ph = g.beat.phase(t);
    this.striker.setClip(this.sel === 1 ? 'shoot' : 'idle', this.striker.clipStart || t, { moving: false });
    this.striker.update(t, ph);
    if (inp.pressed('confirm')) {
      g.audio.playSfx('ui_confirm');
      switch (this.sel) {
        case 0:
          if (!g.save.data.introSeen) g.scenes.go('story', { chapter: 'intro', next: { scene: 'map', params: { mode: 'story' } } });
          else g.scenes.go('map', { mode: 'story' });
          break;
        case 1: g.scenes.go('map', { mode: 'rush' }); break;
        case 2: g.scenes.go('options', {}, { type: 'fade', dur: 0.5 }); break;
        case 3: g.scenes.go('credits', {}, { type: 'fade', dur: 0.6 }); break;
      }
    }
    if (inp.pressed('back')) { g.audio.playSfx('ui_back'); g.scenes.go('title', {}, { type: 'fade', dur: 0.5 }); }
  }
  render(ctx, t) {
    const g = this.game;
    backdrop(ctx, t);
    spotlight(ctx, 500, 640, H, t, { alpha: 0.12 });
    spotlight(ctx, W - 300, 1450, H, t, { alpha: 0.2, phase: 1.5 });
    // stage floor
    ctx.fillStyle = '#0C0A07'; ctx.fillRect(0, H - 160, W, 160);
    ctx.fillStyle = 'rgba(201,162,39,0.25)'; ctx.fillRect(0, H - 162, W, 3);
    this.striker.render(ctx, g.assets);
    panel(ctx, 340, 200, 600, 560);
    text(ctx, g.i18n.t('game.title'), 640, 280, { size: 64, color: C.gold, align: 'center', font: g.i18n.displayFont, stroke: C.ink, strokeWidth: 8 });
    ctx.save(); ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(420, 330); ctx.lineTo(860, 330); ctx.stroke(); ctx.restore();
    menuList(ctx, this.items.map((k) => g.i18n.t(k)), this.sel, 640, 420, t, { gap: 78, size: 42, font: g.i18n.displayFont });
    text(ctx, g.i18n.t('menu.hint'), 640, 720, { size: 20, color: C.cream, align: 'center', alpha: 0.5, font: g.i18n.font, weight: 'normal' });
    text(ctx, g.i18n.t('common.controls'), W / 2, H - 40, { size: 20, color: C.cream, align: 'center', alpha: 0.45, font: g.i18n.font, weight: 'normal' });
  }
}
