import { W, H } from '../engine/canvas.js';
import { text, C, backdrop } from '../ui/deco.js';

/** Boot: loads the manifest + all images while a vinyl record spins. */
export class BootScene {
  enter() {
    this.progress = 0;
    this.done = false;
    this.minTime = 1.2;
    this.elapsed = 0;
    this.lastId = '';
    const g = this.game;
    g.assets.loadManifest().then((m) => { g.audio.setManifest(m.audio || {}); return g.assets.loadAll((p, id) => { this.progress = p; if (id) this.lastId = id; }); }).then(() => { this.done = true; });
  }
  update(dt) {
    this.elapsed += dt;
    if (this.done && this.elapsed >= this.minTime && !this.game.scenes.busy) {
      this.game.scenes.go('title', {}, { type: 'fade', dur: 0.8 });
    }
  }
  render(ctx, t) {
    const g = this.game;
    backdrop(ctx, t, '#0E0C09');
    // vinyl record
    const cx = W / 2, cy = H / 2 - 40, r = 170;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 3.5);
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc(0, 0, r * 0.4 + i * (r * 0.06), 0, Math.PI * 2); ctx.stroke(); }
    // sheen
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, -0.3, 0.3); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, Math.PI - 0.3, Math.PI + 0.3); ctx.closePath(); ctx.fill();
    // label
    ctx.fillStyle = C.burg;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.gold; ctx.font = 'bold 22px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('JAZZ', 0, -14); ctx.fillText('STRIKER', 0, 14);
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // tone arm
    ctx.save();
    ctx.translate(cx + 260, cy - 200);
    ctx.rotate(0.55 + Math.sin(t * 2) * 0.01);
    ctx.strokeStyle = '#BFB8A6'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 300); ctx.stroke();
    ctx.fillStyle = '#BFB8A6'; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // progress
    const bw = 520, bx = W / 2 - bw / 2, by = H / 2 + 200;
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(bx, by, bw, 14);
    ctx.fillStyle = C.gold; ctx.fillRect(bx, by, bw * this.progress, 14);
    const dots = '.'.repeat(Math.floor(t * 2) % 4);
    text(ctx, `${g.i18n.t('boot.loading')}${dots}  ${Math.round(this.progress * 100)}%`, W / 2, by + 50, { size: 28, color: C.cream, align: 'center', font: g.i18n.font });
    text(ctx, g.i18n.t('boot.spinning'), W / 2, by + 90, { size: 20, color: C.cream, align: 'center', alpha: 0.5, font: g.i18n.font, weight: 'normal' });
    if (this.lastId) text(ctx, this.lastId, W / 2, by + 122, { size: 16, color: C.cream, align: 'center', alpha: 0.35, font: 'monospace' });
  }
}
