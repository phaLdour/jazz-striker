import { W, H } from '../engine/canvas.js';
import { text, C, panel, menuList } from '../ui/deco.js';
import { hashNoise } from '../engine/rng.js';
import { roundRect } from '../engine/assets.js';

/** Death screen: film-burn, progress meter with phase markers, boss taunt. */
export class DeathScene {
  enter({ bossId, progress = 0, phase = 0, phases = [], mode = 'story', rushIndex = 0 } = {}) {
    this.bossId = bossId; this.progress = progress; this.phase = phase; this.phases = phases; this.mode = mode; this.rushIndex = rushIndex;
    this.t0 = this.game.loop.t;
    this.sel = 0;
    this.game.beat.clearListeners();
  }
  update(dt, t) {
    const g = this.game, inp = g.input;
    if (g.scenes.busy || t - this.t0 < 1.0) return;
    if (inp.pressed('down') || inp.pressed('up')) { this.sel = 1 - this.sel; g.audio.playSfx('ui_move'); }
    if (inp.pressed('confirm')) {
      g.audio.playSfx('ui_confirm');
      if (this.sel === 0) g.scenes.go('intro', { bossId: this.bossId, mode: this.mode, rushIndex: this.rushIndex }, { type: 'iris', dur: 0.7 });
      else g.scenes.go('map', { mode: this.mode }, { type: 'iris', dur: 0.7 });
    }
    if (inp.pressed('back')) { g.audio.playSfx('ui_back'); g.scenes.go('map', { mode: this.mode }, { type: 'iris', dur: 0.7 }); }
  }
  render(ctx, t) {
    const g = this.game;
    const e = t - this.t0;
    // "film" still: dark burgundy frame
    ctx.fillStyle = '#2B0F14'; ctx.fillRect(0, 0, W, H);
    // film burn: growing holes with orange rims, positions seeded
    const burnK = Math.min(1, e / 1.4);
    for (let i = 0; i < 7; i++) {
      const bx = hashNoise(i, 31) * W, by = hashNoise(i, 32) * H;
      const start = hashNoise(i, 33) * 0.5;
      const k = Math.max(0, (burnK - start) / (1 - start));
      if (k <= 0) continue;
      const r = k * k * (400 + hashNoise(i, 34) * 500);
      const g1 = ctx.createRadialGradient(bx, by, Math.max(0, r - 60), bx, by, r + 30);
      g1.addColorStop(0, '#0A0605'); g1.addColorStop(0.6, '#0A0605'); g1.addColorStop(0.75, '#FF8A2A'); g1.addColorStop(0.9, '#5A1A08'); g1.addColorStop(1, 'rgba(90,26,8,0)');
      ctx.fillStyle = g1;
      ctx.beginPath(); ctx.arc(bx, by, r + 30, 0, Math.PI * 2); ctx.fill();
    }
    // flicker
    if (hashNoise(Math.floor(t * 24), 35) > 0.85) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, 0, W, H); }
    const inK = Math.min(1, Math.max(0, (e - 0.6) / 0.5));
    ctx.save(); ctx.globalAlpha = inK;
    text(ctx, g.i18n.t('death.title'), W / 2, 200, { size: 96, color: C.cream, align: 'center', font: g.i18n.displayFont, stroke: C.ink, strokeWidth: 12 });
    // boss taunt with portrait
    if (g.assets.has(`por_${this.bossId}_smile`)) {
      ctx.fillStyle = C.gold; ctx.fillRect(W / 2 - 600 - 124, 560 - 254, 248, 248);
      g.assets.draw(ctx, `por_${this.bossId}_smile`, W / 2 - 600, 554, { fit: [236, 236], pivot: [0.5, 1] });
    } else g.assets.draw(ctx, `por_${this.bossId}_smile`, W / 2 - 600, 560, { w: 220, h: 300, pivot: [0.5, 1], flip: true });
    panel(ctx, W / 2 - 440, 330, 900, 120, { fill: 'rgba(22,19,15,0.8)' });
    text(ctx, '"' + g.i18n.t(`boss.${this.bossId}.taunt`) + '"', W / 2 + 10, 390, { size: 32, color: C.gold, align: 'center', font: g.i18n.font, weight: 'italic' });
    // progress bar with phase markers and a Striker marker
    const bx = W / 2 - 340, by = 560, bw = 780, bh = 26;
    text(ctx, g.i18n.t('death.progress'), bx, by - 34, { size: 24, color: C.cream, font: g.i18n.font });
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; roundRect(ctx, bx, by, bw, bh, 13); ctx.fill();
    const pk = Math.min(1, Math.max(0, (e - 1.0) / 0.9));
    const fillW = bw * this.progress * pk;
    ctx.fillStyle = C.gold; roundRect(ctx, bx, by, Math.max(26, fillW), bh, 13); ctx.fill();
    ctx.strokeStyle = C.cream; ctx.lineWidth = 3; roundRect(ctx, bx, by, bw, bh, 13); ctx.stroke();
    // phase markers
    this.phases.forEach((p, i) => {
      if (i === this.phases.length - 1) return;
      const mx = bx + bw * (1 - p.until);
      ctx.fillStyle = C.burg; ctx.strokeStyle = C.cream; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(mx, by + bh / 2, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.cream; ctx.font = 'bold 16px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 2), mx, by + bh / 2 + 1);
    });
    // striker head marker
    const sx = bx + fillW;
    g.assets.draw(ctx, 'ui_marker_striker', sx, by + bh + 8, { w: 56, h: 56, fit: [56, 56], pivot: [0.5, 0] });
    // boss flag at the end
    ctx.fillStyle = C.burg; ctx.beginPath(); ctx.moveTo(bx + bw, by - 60); ctx.lineTo(bx + bw + 50, by - 45); ctx.lineTo(bx + bw, by - 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.cream; ctx.fillRect(bx + bw - 2, by - 62, 4, 62);
    text(ctx, `${Math.round(this.progress * 100)}%`, bx + bw + 20, by + bh / 2, { size: 26, color: C.cream });
    menuList(ctx, [g.i18n.t('death.retry'), g.i18n.t('death.map')], this.sel, W / 2, 760, t, { gap: 70, size: 40, font: g.i18n.displayFont });
    text(ctx, g.i18n.t('death.hint'), W / 2, H - 50, { size: 20, color: C.cream, align: 'center', alpha: 0.5, font: g.i18n.font, weight: 'normal' });
    ctx.restore();
  }
}
