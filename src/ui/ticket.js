import { W, H } from '../engine/canvas.js';
import { text, C } from './deco.js';
import { roundRect } from '../engine/assets.js';

/** Grade from fight stats. */
export function computeGrade(stats) {
  const onBeatPct = stats.hits ? (stats.onBeatHits / stats.hits) * 100 : 0;
  const score = stats.hpLeft * 30 + Math.min(stats.parries, 10) * 3 + onBeatPct * 0.3 + Math.max(0, 150 - stats.time) / 150 * 20;
  const grade = score >= 125 ? 'S' : score >= 95 ? 'A' : score >= 65 ? 'B' : 'C';
  return { grade, score, onBeatPct };
}

/** Ticket-stub results card. k = 0..1 slide-in animation. */
export function drawTicket(ctx, game, stats, grade, t, k = 1, isNewBest = false) {
  const { i18n } = game;
  const w = 900, h = 520;
  const x = W / 2 - w / 2, y = H / 2 - h / 2 + (1 - k) * (1 - k) * 600;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(-0.03 + Math.sin(t * 0.8) * 0.005);
  ctx.translate(-w / 2, -h / 2);
  // paper
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, 12, 14, w, h, 18); ctx.fill();
  ctx.fillStyle = C.paper;
  roundRect(ctx, 0, 0, w, h, 18); ctx.fill();
  // perforation
  ctx.setLineDash([10, 12]); ctx.strokeStyle = '#7A6A4A'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(w - 240, 20); ctx.lineTo(w - 240, h - 20); ctx.stroke();
  ctx.setLineDash([]);
  // punched holes along the edges
  ctx.fillStyle = '#1B1710';
  for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.arc(0, 30 + i * (h - 60) / 11, 9, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(w, 30 + i * (h - 60) / 11, 9, 0, Math.PI * 2); ctx.fill(); }
  // border
  ctx.strokeStyle = C.burg; ctx.lineWidth = 4; roundRect(ctx, 16, 16, w - 32, h - 32, 12); ctx.stroke();
  // header
  text(ctx, i18n.t('results.title'), 50, 70, { size: 40, color: C.burg, font: i18n.displayFont });
  text(ctx, i18n.t(`boss.${stats.bossId}.name`), 50, 120, { size: 32, color: C.ink, font: i18n.displayFont });
  text(ctx, i18n.t(`boss.${stats.bossId}.stage`), 50, 158, { size: 22, color: '#5A4A32', font: i18n.font, weight: 'normal' });
  // stats rows
  const rows = [
    [i18n.t('results.time'), formatTime(stats.time)],
    [i18n.t('results.parries'), String(stats.parries)],
    [i18n.t('results.onBeat'), Math.round(grade.onBeatPct) + '%'],
    [i18n.t('results.hp'), '♪'.repeat(stats.hpLeft) + '·'.repeat(3 - stats.hpLeft)],
  ];
  rows.forEach(([label, val], i) => {
    const ry = 225 + i * 58;
    const reveal = Math.min(1, Math.max(0, (k * 4 - i * 0.6)));
    text(ctx, label, 60, ry, { size: 28, color: C.ink, font: i18n.font, weight: 'normal', alpha: reveal });
    text(ctx, val, 600, ry, { size: 30, color: C.burg, font: i18n.font, align: 'right', alpha: reveal });
    ctx.save(); ctx.globalAlpha = reveal * 0.4; ctx.strokeStyle = '#7A6A4A'; ctx.setLineDash([2, 6]);
    ctx.beginPath(); ctx.moveTo(60, ry + 24); ctx.lineTo(600, ry + 24); ctx.stroke(); ctx.restore();
  });
  // stub: grade stamp
  const gx = w - 120, gy = h / 2;
  text(ctx, i18n.t('results.stub'), gx, 70, { size: 20, color: '#5A4A32', align: 'center', font: i18n.font, weight: 'normal' });
  text(ctx, i18n.t('results.grade'), gx, 120, { size: 26, color: C.ink, align: 'center', font: i18n.font });
  const stampK = Math.min(1, Math.max(0, (k - 0.75) * 4));
  if (stampK > 0) {
    ctx.save();
    ctx.translate(gx, gy + 20);
    ctx.rotate(-0.25);
    ctx.scale(1 + (1 - stampK) * 2, 1 + (1 - stampK) * 2);
    ctx.globalAlpha = stampK;
    const col = grade.grade === 'S' ? C.pink : grade.grade === 'A' ? C.gold : grade.grade === 'B' ? C.teal : C.burg;
    ctx.strokeStyle = col; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, 0, 80, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 66, 0, Math.PI * 2); ctx.stroke();
    text(ctx, grade.grade, 0, 4, { size: 110, color: col, align: 'center', font: i18n.displayFont });
    ctx.restore();
  }
  if (isNewBest && stampK >= 1) text(ctx, i18n.t('results.newBest'), gx, gy + 140, { size: 22, color: C.pink, align: 'center', font: i18n.displayFont, alpha: 0.6 + Math.sin(t * 8) * 0.4 });
  ctx.restore();
}

export function formatTime(s) {
  const m = Math.floor(s / 60), r = s - m * 60;
  return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`;
}
