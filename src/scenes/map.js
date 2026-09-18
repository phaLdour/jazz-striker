import { W, H } from '../engine/canvas.js';
import { text, C, panel } from '../ui/deco.js';
import { hashNoise } from '../engine/rng.js';
import stagesData from '../data/stages.json';

const ORDER = stagesData.order;

/** Night-city level select with 5 club markers, keyboard navigation. */
export class MapScene {
  enter({ mode = 'story', selected = null } = {}) {
    const g = this.game;
    this.mode = mode;
    // default selection: first uncleared unlocked stage
    if (selected !== null) this.sel = selected;
    else {
      this.sel = 0;
      for (let i = 0; i < ORDER.length; i++) if (g.save.isUnlocked(ORDER, i) && !g.save.boss(ORDER[i]).cleared) { this.sel = i; break; }
      if (this.mode === 'rush') this.sel = 0;
    }
    this.enterT = g.loop.t;
    g.beat.clearListeners();
    g.beat.setBpm(110, g.loop.t);
  }
  _unlocked(i) { return this.mode === 'rush' ? true : this.game.save.isUnlocked(ORDER, i); }
  update(dt, t) {
    const g = this.game, inp = g.input;
    g.beat.update(t);
    if (g.scenes.busy) return;
    if (this.mode !== 'rush') {
      if (inp.pressed('right') || inp.pressed('down')) { this.sel = (this.sel + 1) % ORDER.length; g.audio.playSfx('ui_move'); }
      if (inp.pressed('left') || inp.pressed('up')) { this.sel = (this.sel + ORDER.length - 1) % ORDER.length; g.audio.playSfx('ui_move'); }
    }
    if (inp.pressed('confirm')) {
      if (this._unlocked(this.sel)) {
        g.audio.playSfx('ui_confirm');
        const bossId = ORDER[this.sel];
        if (this.mode === 'rush') g.scenes.go('intro', { bossId, mode: 'rush', rushIndex: 0 });
        else g.scenes.go('story', { chapter: { boss: bossId, part: 'intro' }, next: { scene: 'intro', params: { bossId, mode: 'story' } } });
      } else g.audio.playSfx('ui_back');
    }
    if (inp.pressed('back')) { g.audio.playSfx('ui_back'); g.scenes.go('menu', { selected: this.mode === 'rush' ? 1 : 0 }, { type: 'fade', dur: 0.5 }); }
  }
  render(ctx, t) {
    const g = this.game, a = g.assets;
    const bg = a.get('bg_map', W, H);
    ctx.drawImage(bg.img, 0, 0, W, H);
    if (bg.placeholder) {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#0A0E1C'); grad.addColorStop(1, '#1E1410');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
      // procedural city blocks + streets
      ctx.strokeStyle = 'rgba(201,162,39,0.18)'; ctx.lineWidth = 6;
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(i * 240 - 60, 0); ctx.lineTo(i * 240 + 100, H); ctx.stroke(); }
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, i * 200 + 40); ctx.lineTo(W, i * 200 - 60); ctx.stroke(); }
      // window lights
      for (let i = 0; i < 260; i++) {
        const x = hashNoise(i, 21) * W, y = hashNoise(i, 22) * H;
        const on = hashNoise(i + Math.floor(t * 0.7), 23) > 0.3;
        if (on) { ctx.fillStyle = 'rgba(255,220,140,0.35)'; ctx.fillRect(x, y, 6, 8); }
      }
      // river
      ctx.fillStyle = 'rgba(47,111,115,0.35)';
      ctx.beginPath(); ctx.moveTo(0, 820); ctx.bezierCurveTo(500, 700, 1200, 1000, W, 860); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    }
    // route
    ctx.save();
    ctx.strokeStyle = 'rgba(243,233,210,0.5)'; ctx.lineWidth = 5; ctx.setLineDash([16, 14]); ctx.lineDashOffset = -t * 40;
    ctx.beginPath();
    ORDER.forEach((id, i) => { const [x, y] = stagesData.stages[id].mapPos; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke();
    ctx.restore();
    // markers
    ORDER.forEach((id, i) => {
      const [x, y] = stagesData.stages[id].mapPos;
      const unlocked = this._unlocked(i);
      const cleared = g.save.boss(id).cleared;
      const sel = i === this.sel;
      const pulse = sel ? 1 + g.beat.pulse(t, 3) * 0.15 : 1;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(pulse, pulse);
      if (sel) { ctx.fillStyle = 'rgba(201,162,39,0.25)'; ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.fill(); }
      const mid = `ui_marker_${id}`;
      if (a.has(mid)) a.draw(ctx, mid, 0, 0, { pivot: [0.5, 0.5], alpha: unlocked ? 1 : 0.4, fit: [100, 100] });
      else {
        ctx.fillStyle = unlocked ? (cleared ? C.teal : C.burg) : '#333';
        ctx.strokeStyle = C.gold; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(-30, -10); ctx.arc(0, -16, 30, Math.PI * 0.8, Math.PI * 2.2); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = C.cream; ctx.beginPath(); ctx.arc(0, -16, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.ink; ctx.font = 'bold 18px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), 0, -15);
      }
      ctx.restore();
      text(ctx, g.i18n.t(`boss.${id}.name`), x, y + 60, { size: sel ? 30 : 24, color: unlocked ? C.cream : '#777', align: 'center', font: g.i18n.displayFont, stroke: C.ink, strokeWidth: 6 });
      if (!unlocked) text(ctx, g.i18n.t('map.locked'), x, y + 90, { size: 18, color: '#999', align: 'center', font: g.i18n.font });
      else if (cleared) text(ctx, g.i18n.t('map.best', { grade: g.save.boss(id).bestGrade || '-' }), x, y + 90, { size: 18, color: C.gold, align: 'center', font: g.i18n.font });
    });
    // title + info panel
    text(ctx, g.i18n.t(this.mode === 'rush' ? 'map.rushTitle' : 'map.title'), W / 2, 70, { size: 54, color: C.gold, align: 'center', font: g.i18n.displayFont, stroke: C.ink, strokeWidth: 8 });
    const id = ORDER[this.sel];
    panel(ctx, W - 620, H - 250, 580, 200);
    text(ctx, g.i18n.t('map.stage', { n: this.sel + 1 }) + ' - ' + g.i18n.t(`boss.${id}.name`), W - 330, H - 205, { size: 32, color: C.gold, align: 'center', font: g.i18n.displayFont });
    text(ctx, g.i18n.t(`boss.${id}.stage`), W - 330, H - 160, { size: 24, color: C.cream, align: 'center', font: g.i18n.font, weight: 'normal' });
    text(ctx, `${stagesData.stages[id].bpm} BPM`, W - 330, H - 125, { size: 22, color: C.rose, align: 'center' });
    text(ctx, this.mode === 'rush' ? g.i18n.t('map.rushHint') : g.i18n.t('map.select'), W - 330, H - 85, { size: 20, color: C.cream, align: 'center', alpha: 0.6, font: g.i18n.font, weight: 'normal' });
    // portrait of the selected boss
    if (a.has(stagesData.stages[id].portrait)) {
      ctx.save(); ctx.globalAlpha = this._unlocked(this.sel) ? 1 : 0.35;
      ctx.fillStyle = C.gold; ctx.fillRect(160 - 134, H - 60 - 268 - 6, 268, 268);
      a.draw(ctx, stagesData.stages[id].portrait, 160, H - 66, { fit: [256, 256], pivot: [0.5, 1] });
      ctx.restore();
    } else a.draw(ctx, stagesData.stages[id].portrait, 160, H - 60, { w: 220, h: 300, pivot: [0.5, 1], flip: true, alpha: this._unlocked(this.sel) ? 1 : 0.35 });
  }
}
