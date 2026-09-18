import { W, H } from '../engine/canvas.js';
import { text, C, panel } from './deco.js';
import { roundRect } from '../engine/assets.js';

/** In-fight HUD: HP notes, card meter, beat indicator, boss name plate, admin flags. */
export class Hud {
  constructor(game) {
    this.game = game;
    this.popups = [];    // {text, x, y, t0, color}
  }
  popup(str, x, y, t, color = C.gold) { this.popups.push({ str, x, y, t0: t, color }); if (this.popups.length > 8) this.popups.shift(); }

  render(ctx, t, F) {
    const { assets, beat, i18n } = this.game;
    const player = F.player;
    // --- HP notes (top-left) ---
    for (let i = 0; i < 3; i++) {
      const full = i < player.hp;
      const id = full ? 'ui_note_full' : 'ui_note_empty';
      const x = 70 + i * 70, y = 78;
      const bump = full && player.hitFlash > 0 ? Math.sin(t * 30) * 4 : 0;
      if (assets.has(id)) assets.draw(ctx, id, x, y + bump, { pivot: [0.5, 0.5] });
      else drawNoteIcon(ctx, x, y + bump, 26, full ? C.gold : 'rgba(255,255,255,0.18)', full);
    }
    // --- card meter (below HP) ---
    for (let i = 0; i < 3; i++) {
      const x = 62 + i * 46, y = 140;
      const filled = player.cards >= i + 1;
      const half = !filled && player.cards > i;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.15);
      ctx.fillStyle = C.ink;
      roundRect(ctx, -14, -20, 28, 40, 4); ctx.fill();
      ctx.fillStyle = filled ? C.pink : half ? 'rgba(255,111,177,0.45)' : 'rgba(255,255,255,0.12)';
      roundRect(ctx, -11, -17, 22, 34, 3); ctx.fill();
      if (filled) {
        ctx.fillStyle = C.cream;
        ctx.font = 'bold 18px Georgia';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('♠', 0, 1);
      }
      ctx.restore();
    }
    if (player.cards >= 3) {
      text(ctx, i18n.t('hud.solo'), 62, 190, { size: 22, color: C.pink, alpha: 0.7 + beat.pulse(t) * 0.3, font: i18n.font, shadow: true });
    }
    // --- beat indicator (bottom-centre) ---
    this.renderBeat(ctx, t, beat, player);
    // --- popups ---
    this.popups = this.popups.filter((p) => t - p.t0 < 0.8);
    for (const p of this.popups) {
      const k = (t - p.t0) / 0.8;
      text(ctx, p.str, p.x, p.y - k * 60, { size: 30 + (1 - k) * 8, color: p.color, align: 'center', alpha: 1 - k * k, stroke: C.ink, font: i18n.displayFont });
    }
    // --- boss name plate (intro) ---
    if (F.state === 'intro') {
      const k = Math.min(1, F.stateTime / 0.4);
      const slide = (1 - k) * (1 - k) * 400;
      const cx = W / 2, cy = 180;
      panel(ctx, cx - 380 + slide, cy - 60, 760, 120, { alpha: k });
      text(ctx, i18n.t(`boss.${F.bossId}.name`), cx + slide, cy - 14, { size: 54, color: C.gold, align: 'center', font: i18n.displayFont, alpha: k, shadow: true });
      text(ctx, i18n.t(`boss.${F.bossId}.title`), cx + slide, cy + 34, { size: 24, color: C.cream, align: 'center', font: i18n.font, alpha: k });
    }
    if (F.phaseBanner > 0) {
      const k = Math.min(1, F.phaseBanner);
      text(ctx, i18n.t('hud.phase', { n: F.boss.phaseIndex + 1 }), W / 2, H / 2 - 200, { size: 70 * (1.2 - 0.2 * k), color: C.cream, align: 'center', font: i18n.displayFont, stroke: C.burg, strokeWidth: 10, alpha: k });
    }
    // --- admin flags ---
    const admin = this.game.admin;
    let ay = 40;
    if (admin.invincible) { text(ctx, i18n.t('hud.invincible'), W - 40, ay, { size: 22, color: C.pink, align: 'right', font: i18n.font }); ay += 30; }
    if (this.game.loop.paused) { text(ctx, i18n.t(admin.frameStep ? 'hud.frameStep' : 'hud.paused'), W - 40, ay, { size: 22, color: C.gold, align: 'right', font: i18n.font }); ay += 30; }
  }

  renderBeat(ctx, t, beat, player) {
    const cx = W / 2, cy = H - 60;
    const ph = beat.phase(t);
    ctx.save();
    // the line
    ctx.strokeStyle = 'rgba(243,233,210,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 220, cy); ctx.lineTo(cx + 220, cy); ctx.stroke();
    // approaching rings: one per upcoming beat, converging on the target
    for (let i = 0; i < 2; i++) {
      const k = (ph + i) / 2;          // 0 (far) .. 1 (hit)
      const r = 26 + (1 - k) * 80;
      ctx.globalAlpha = 0.25 + k * 0.6;
      ctx.strokeStyle = C.cream; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const pulse = beat.pulse(t, 5);
    const onBeat = beat.isOnBeat(90, t);
    ctx.fillStyle = onBeat ? C.pink : C.gold;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cx, cy, 22 + pulse * 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // downbeat marker
    if (beat.isDownbeat) { ctx.fillStyle = C.cream; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill(); }
    // player's recent judgement flash
    if (player.judgeFlash > 0) {
      ctx.globalAlpha = player.judgeFlash;
      text(ctx, this.game.i18n.t('hud.onBeat'), cx, cy - 70, { size: 26, color: C.pink, align: 'center', font: this.game.i18n.displayFont, stroke: C.ink });
    }
    ctx.restore();
  }

  renderDebug(ctx, F) {
    ctx.save();
    ctx.strokeStyle = '#0f0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(F.player.x, F.player.y - F.player.hurtY, F.player.hurtR, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#f00';
    const b = F.boss.hitbox();
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#fff'; ctx.font = '18px monospace';
    ctx.fillText(`boss hp ${F.boss.hp.toFixed(0)}/${F.boss.maxHp} phase ${F.boss.phaseIndex + 1} attack ${F.boss.currentAttack || '-'} hazards ${F.hazards.length}`, 20, H - 20);
    ctx.restore();
  }
}

export function drawNoteIcon(ctx, x, y, r, color, full) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(-r * 0.25, r * 0.4, r * 0.55, r * 0.4, -0.4, 0, Math.PI * 2); ctx.stroke(); ctx.fill();
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(r * 0.25, r * 0.3); ctx.lineTo(r * 0.25, -r * 0.9); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(r * 0.25, r * 0.3); ctx.lineTo(r * 0.25, -r * 0.9); ctx.stroke();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(r * 0.25, -r * 0.9); ctx.quadraticCurveTo(r * 0.9, -r * 0.7, r * 0.7, -r * 0.1); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(r * 0.25, -r * 0.9); ctx.quadraticCurveTo(r * 0.9, -r * 0.7, r * 0.7, -r * 0.1); ctx.stroke();
  ctx.restore();
}
